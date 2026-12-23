'use strict';
const Render=(()=>{
let gl,cv,P={},levels=[],quadBuf,waterBuf,noiseTex,runwayMesh,cityMesh,lights,ringMesh,rainBuf,boltBuf,papiBuf,scene=null,half=null,depthExt=null,scale=1,planeCache={};
const SKIES={
 dawn:{name:'새벽',sun:[.95,.13,.25],sc:[1.15,.70,.42],amb:[.34,.36,.52],top:[.17,.30,.62],hor:[.98,.70,.55],night:0},
 day:{name:'한낮',sun:[.35,.75,.45],sc:[1.10,1.03,.92],amb:[.42,.50,.66],top:[.10,.36,.80],hor:[.68,.82,.96],night:0},
 dusk:{name:'노을',sun:[-.96,.08,.18],sc:[1.2,.52,.20],amb:[.32,.26,.42],top:[.11,.13,.42],hor:[1.0,.48,.24],night:.15},
 night:{name:'밤',sun:[-.3,.55,-.5],sc:[.20,.27,.44],amb:[.075,.095,.17],top:[.004,.01,.035],hor:[.035,.06,.13],night:1}
};
let sky=SKIES.day;
const HEAD='uniform mat4 vp;uniform vec3 cam;';
const NZ='uniform sampler2D nz;float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);vec2 uv=i.xy+vec2(37.0,17.0)*i.z+f.xy;vec2 rg=texture2D(nz,(uv+0.5)/256.0).rg;return mix(rg.y,rg.x,f.z);}float noise2(vec2 p){return texture2D(nz,p/256.0).r;}';
// 높이에 따라 옅어지는 안개
const FOG='uniform vec3 fogc,sun,sunc;uniform float fogd,flash;vec3 fogit(vec3 c,vec3 rel,float camy){float d=length(rel);float k=1.0/900.0;float a=exp(-max(camy,0.0)*k),b=exp(-max(camy+rel.y,0.0)*k);float avg=abs(rel.y)>1.0?(a-b)/(rel.y*k):a;float low=clamp(1.0-fogd/20000.0,0.0,1.0);float od=d/fogd*mix(1.0,clamp(avg*1.6,0.12,1.3),low);vec3 rd=rel/max(d,0.01);vec3 fc=fogc+sunc*pow(max(dot(rd,sun),0.0),8.0)*0.25*(1.0-low)+vec3(flash*0.35);return mix(c,fc,clamp(1.0-exp(-od*od*2.0),0.0,1.0));}';
const CLOUDF=NZ+'uniform float cover,cbase,ctop,drift;float cloudShape(vec3 p){float h=(p.y-cbase)/(ctop-cbase);if(h<0.0||h>1.0)return 0.0;vec3 q=vec3((p.x+drift)/900.0,p.y/600.0,p.z/900.0);float n=noise3(q*0.5)*0.55+noise3(q*1.7)*0.30+noise3(q*4.5)*0.15;return clamp((n-(1.0-cover*0.82-0.1))*3.2,0.0,1.0)*smoothstep(0.0,0.12,h)*smoothstep(1.0,0.45,h);}';
const SKYF='uniform vec3 top,hor;uniform float night,gray;vec3 skyColor(vec3 r){float y=max(r.y,0.0);vec3 c=mix(hor,top,pow(y,0.48));float s=max(dot(r,sun),0.0);c+=sunc*(pow(s,6.0)*0.18*(1.0-y*0.6)+pow(s,48.0)*0.25)*(1.0-gray);c=mix(c,vec3(dot(hor,vec3(0.33)))*mix(1.02,0.62,pow(y,0.5)),gray);return c+vec3(flash*0.4);}';
function init(canvas){
 cv=canvas;gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});
 if(!gl)throw new Error('WebGL을 사용할 수 없습니다');
 depthExt=gl.getExtension('WEBGL_depth_texture');
 noiseTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,NOISE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 P.mesh=compile(gl,HEAD+'uniform mat4 model;attribute vec3 pos,nor,col;varying vec3 vn,vc,rel,wp;void main(){vec4 w=model*vec4(pos,1.0);wp=w.xyz;rel=w.xyz-cam;vn=mat3(model[0].xyz,model[1].xyz,model[2].xyz)*nor;vc=col;gl_Position=vp*vec4(rel,1.0);}',
  CLOUDF+FOG+'uniform vec3 amb,cam;uniform float night,kind,emis,wet,snow,shadowK,alpha;varying vec3 vn,vc,rel,wp;void main(){vec3 n=normalize(vn),c=vc;float d=length(rel);float spec=0.0,gloss=40.0;'+
  'if(kind>0.5){vec2 p=mod(wp.xz,8192.0);float a=noise2(p/3.0),b=noise2(p/19.0+31.0),e=noise2(p/130.0+77.0);float near=clamp(1.0-d/1800.0,0.0,1.0);c*=0.86+0.22*e+(b-0.5)*0.22*clamp(1.0-d/7000.0,0.0,1.0)+(a-0.5)*0.3*near;float slope=1.0-n.y;float rock=smoothstep(0.2,0.42,slope+(b-0.5)*0.12)*step(3.0,wp.y);c=mix(c,vec3(0.40,0.36,0.32)*(0.75+0.5*a*near+0.25*b),rock*0.85);'+
  'if(wp.y>25.0&&wp.y<260.0&&slope<0.06){vec2 f=floor(mod(wp.xz,8192.0)/vec2(150.0,110.0));float h=noise2(f*7.3);c=mix(c,c*vec3(0.75+h*0.7,0.8+h*0.4,0.7),step(0.45,noise2(p/520.0))*0.6*clamp(1.0-d/9000.0,0.0,1.0));}'+
  'if(wp.y<3.5)c=mix(c,vec3(0.86,0.79,0.58)*(0.9+0.2*a),smoothstep(3.5,1.5,wp.y));c=mix(c,vec3(0.92,0.94,0.98),snow*smoothstep(0.62,0.9,n.y+(b-0.5)*0.3));}'+
  'if(kind<0.5&&kind>-0.5){c=mix(c,vec3(0.9,0.92,0.96),snow*0.45*step(0.9,n.y)*step(0.5,wp.y));}'+
  'if(kind>1.5){spec=0.55;gloss=60.0;if(c.b>c.r*2.0&&c.r<0.1){spec=1.4;gloss=220.0;vec3 rf=reflect(normalize(rel),n);c=mix(c,fogc,0.3*max(rf.y,0.0)+0.08);}}'+
  'float wetk=wet*step(-0.5,kind)*step(kind,1.5);c*=1.0-wetk*0.32;spec+=wetk*0.5*step(0.95,n.y);'+
  'float shade=1.0;if(shadowK>0.01&&wp.y<cbase){float t=(mix(cbase,ctop,0.3)-wp.y)/max(sun.y,0.08);shade=1.0-shadowK*cloudShape(wp+sun*t);}'+
  'float dif=max(dot(n,sun),0.0);vec3 o=c*(amb*(0.75+0.25*n.y)+sunc*dif*0.85*shade+vec3(flash*0.8));vec3 v=-rel/max(d,0.01);vec3 hv=normalize(v+sun);o+=sunc*spec*shade*pow(max(dot(n,hv),0.0),gloss)*step(0.0,dot(n,sun)+0.1);'+
  'if(kind>1.5)o+=fogc*pow(1.0-max(dot(n,v),0.0),4.0)*0.35;'+
  'if(kind<-0.5&&abs(n.y)<0.5){vec2 q=vec2(wp.x+wp.z,wp.y)/vec2(5.0,3.6);vec2 f=fract(q);float win=step(0.2,f.x)*step(0.3,f.y)*step(9.0,wp.y);o=mix(o,fogc*0.35+vec3(0.05,0.1,0.16),win*(1.0-night)*0.75);o+=vec3(1.0,0.78,0.4)*win*night*step(0.55,noise2(mod(floor(q),256.0)*3.7));}'+
  'o=mix(o,vc,emis);if(alpha<0.0){gl_FragColor=vec4(0.0,0.0,0.0,-alpha*clamp(1.0-d/fogd,0.0,1.0));return;}gl_FragColor=vec4(fogit(o,rel*(1.0-emis*0.7),cam.y),alpha);}');
 const FULL='attribute vec2 pos;uniform vec3 R,U,F;varying vec3 d;varying vec2 uv;void main(){d=F+R*pos.x+U*pos.y;uv=pos*0.5+0.5;gl_Position=vec4(pos,0.999999,1.0);}';
 P.sky=compile(gl,FULL,NZ+'uniform vec3 fogc,sun,sunc,cam;uniform float flash,cirrus,drift,time,fogd;'+SKYF+'varying vec3 d;void main(){vec3 r=normalize(d);vec3 c=skyColor(r);float s=max(dot(r,sun),0.0);float clear=1.0-gray;'+
  'c+=sunc*smoothstep(0.99985,0.99995,s)*4.0*clear;'+
  'if(night>0.5&&r.y>0.0){vec3 q=r*220.0;vec3 i=floor(q);float h=noise3(i*7.31);float st=step(0.80,h)*smoothstep(0.45,0.0,length(fract(q)-0.5));c+=vec3(st*(0.7+0.3*sin(time*3.0+h*40.0)))*clear*smoothstep(0.0,0.2,r.y);vec3 md=normalize(vec3(-0.3,0.55,-0.5));float m=smoothstep(0.99975,0.99988,dot(r,md));c=mix(c,vec3(0.9,0.93,1.0)*(0.75+0.25*noise3(r*400.0)),m*clear);c+=vec3(0.15,0.19,0.3)*pow(max(dot(r,md),0.0),300.0)*clear;}'+
  'if(r.y>0.03&&cirrus>0.01){vec2 p=(cam.xz+r.xz*(8500.0-cam.y)/r.y+vec2(drift*2.0,0.0))/2600.0;float n=noise3(vec3(p.x*0.6,p.y*3.0,2.0))*0.6+noise3(vec3(p.x*2.2,p.y*9.0,5.0))*0.28+noise3(vec3(p*14.0,9.0))*0.12;float a=smoothstep(0.52,0.82,n)*cirrus*smoothstep(0.03,0.2,r.y)*clear;c=mix(c,mix(hor,vec3(1.0),0.5)*(0.25+0.75*(1.0-night))+sunc*pow(s,4.0)*0.4,a*0.7);}'+
  'c=mix(c,fogc+vec3(flash*0.35),(1.0-clamp(fogd/22000.0,0.0,1.0))*(1.0-smoothstep(0.0,0.45,r.y)));'+
  'c=mix(c,fogc,smoothstep(0.02,-0.02,r.y));gl_FragColor=vec4(c,1.0);}'.replace('uniform','uniform'));
 P.water=compile(gl,HEAD+'attribute vec2 pos;varying vec3 rel;void main(){vec3 w=vec3(cam.x+pos.x,0.0,cam.z+pos.y);rel=w-cam;gl_Position=vp*vec4(rel,1.0);}',
  CLOUDF+FOG+SKYF+'uniform vec3 amb,cam;uniform float time,rough,rainK,shadowK;varying vec3 rel;float wave(vec2 p){float t=time;return noise2(p/7.0+vec2(t*0.9,t*0.3))*0.35+noise2(p/23.0-vec2(t*0.3,t*0.5))*0.9+noise2(p/81.0+vec2(-t*0.12,t*0.09))*1.6;}void main(){vec2 wp=mod(cam.xz+rel.xz,20736.0);float d=length(rel);float k=clamp(1.0-d/9000.0,0.06,1.0);float e=0.8;float h=wave(wp);vec3 n=normalize(vec3((h-wave(wp+vec2(e,0.0)))*rough*k,e,(h-wave(wp+vec2(0.0,e)))*rough*k));'+
  'if(rainK>0.0&&d<400.0){vec2 q=wp*1.3;vec2 i=floor(q),f=fract(q)-0.5;float ph=fract(time*1.4+noise2(i*3.1));float ring=smoothstep(0.05,0.0,abs(length(f)-ph*0.5))*(1.0-ph);n=normalize(n+vec3(f.x,0.0,f.y)*ring*rainK*3.0*(1.0-d/400.0));}'+
  'vec3 v=-rel/max(d,0.01);float fr=0.03+0.97*pow(1.0-clamp(dot(v,n),0.0,1.0),5.0);vec3 rf=reflect(-v,n);rf.y=abs(rf.y);vec3 sk=skyColor(rf);float shade=1.0;if(shadowK>0.01){float t=mix(cbase,ctop,0.3)/max(sun.y,0.08);shade=1.0-shadowK*cloudShape(vec3(cam.x+rel.x,0.0,cam.z+rel.z)+sun*t);}'+
  'vec3 deep=vec3(0.012,0.115,0.19)*(amb*1.4+sunc*0.55*shade);vec3 c=mix(deep,sk,clamp(fr,0.0,0.9));float sp=max(dot(rf,sun),0.0);c+=sunc*(pow(sp,400.0)*3.0+pow(sp,60.0)*0.25)*(1.0-gray)*shade;float foam=smoothstep(2.05,2.45,h)*clamp(rough-0.55,0.0,1.0)*k;c=mix(c,vec3(0.8,0.85,0.88)*(amb+sunc*0.5),foam);gl_FragColor=vec4(fogit(c,rel,cam.y),1.0);}');
 P.point=compile(gl,HEAD+'uniform float scale;attribute vec3 pos,col;attribute float size;varying vec3 vc,rel;void main(){rel=pos-cam;vc=col;gl_Position=vp*vec4(rel,1.0);gl_PointSize=clamp(size*scale/max(length(rel),1.0),2.0,22.0);}',
  'uniform float night,fogd;varying vec3 vc,rel;void main(){vec2 p=gl_PointCoord-0.5;float r=length(p)*2.0;float a=smoothstep(0.55,0.1,r)+(1.0-smoothstep(0.0,1.0,r))*0.55*night;a*=clamp(1.3-length(rel)/fogd,0.0,1.0);gl_FragColor=vec4(vc*(1.0+night*0.4),a);}');
 P.line=compile(gl,HEAD+'attribute vec3 pos;void main(){gl_Position=vp*vec4(pos-cam,1.0);}','uniform vec4 color;void main(){gl_FragColor=color;}');
 // 강수: 카메라 주변 상자 안에서 되풀이
 P.rain=compile(gl,HEAD+'uniform vec3 fall,streak;uniform float time,snowy;attribute vec4 a;varying float al;void main(){vec3 box=vec3(60.0,40.0,60.0);vec3 p=mod(a.xyz*box+fall*time-cam,box)-box*0.5;if(snowy>0.5)p+=vec3(sin(time*1.7+a.x*40.0),0.0,cos(time*1.3+a.z*40.0))*0.7;p+=streak*a.w;al=(1.0-a.w*0.8)*clamp(1.0-length(p)/32.0,0.0,1.0)*smoothstep(2.0,6.0,length(p));gl_Position=vp*vec4(p,1.0);gl_PointSize=clamp(90.0/max(length(p),1.0),1.5,9.0);}',
  'uniform float snowy;uniform vec3 tint;varying float al;void main(){float a=al;if(snowy>0.5){a*=smoothstep(0.5,0.15,length(gl_PointCoord-0.5))*1.8;}gl_FragColor=vec4(tint,a*0.6);}');
 // 입체 구름(광선 추적)
 const CLOUDPASS=steps=>CLOUDF+'uniform vec3 cam,sun,sunc,amb,fogc,F;uniform float flash,fogd,near,far,jit,dens;uniform sampler2D depthT;varying vec3 d;varying vec2 uv;void main(){vec3 r=normalize(d);float z=texture2D(depthT,uv).r;float scene=60000.0;if(z<0.99999){float nz_=z*2.0-1.0;scene=2.0*near*far/(far+near-nz_*(far-near))/max(dot(r,F),0.2);}'+
  'float t0,t1;if(abs(r.y)<1e-4)r.y=1e-4;float a=(cbase-cam.y)/r.y,b=(ctop-cam.y)/r.y;t0=max(min(a,b),0.0);t1=min(min(max(a,b),scene),24000.0);if(t1<=t0){gl_FragColor=vec4(0.0);return;}'+
  'float T=1.0;vec3 L=vec3(0.0);float dither=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453+jit);float t=t0;float base=max(35.0,min((t1-t0)/float('+steps+'),260.0));t+=base*dither;float cosv=dot(r,sun);float phase=0.7+0.9*pow(max(cosv,0.0),6.0)+0.25*pow(max(-cosv,0.0),2.0);float tw=0.0,dw=0.0;'+
  'for(int i=0;i<'+steps+';i++){if(t>t1||T<0.04)break;vec3 p=cam+r*t;float s=cloudShape(p);float st=base*(1.0+t/7000.0);if(s>0.005){float near_=clamp(1.0-t/2500.0,0.0,1.0);s*=1.0-near_*0.55*noise3(p/45.0);float sh=cloudShape(p+sun*130.0)+cloudShape(p+sun*380.0)*0.8;float h=(p.y-cbase)/(ctop-cbase);vec3 lit=sunc*exp(-sh*1.9*dens)*phase*0.82+amb*(0.55+0.85*h)*mix(1.0,0.55,clamp(dens-0.9,0.0,1.0))+vec3(flash*(0.6+noise3(p/700.0)));float od=1.0-exp(-s*st*0.012*dens);L+=T*od*lit;dw+=T*od*t;tw+=T*od;T*=1.0-od;}t+=st;}'+
  'float al=1.0-T;if(al<0.004){gl_FragColor=vec4(0.0);return;}vec3 c=L/al;float dist=dw/max(tw,0.001);float f=1.0-exp(-pow(dist/max(fogd*1.3,4000.0),2.0)*1.6);c=mix(c,fogc,clamp(f,0.0,0.95));gl_FragColor=vec4(c*al,al);}';
 P.clouds=[14,26,42].map(n=>compile(gl,FULL,CLOUDPASS(n)));
 // 마무리: 계단 현상 완화, 빛내림, 유리창 빗방울, 색 보정
 P.post=compile(gl,FULL,NZ+'uniform sampler2D sceneT,cloudT;uniform vec2 px,sunUV;uniform vec3 sunc;uniform float shafts,drops,time,flash,aspect,night,speed,frost,gforce,white;varying vec2 uv;vec3 samp(vec2 p){vec3 s=texture2D(sceneT,p).rgb;vec4 c=texture2D(cloudT,p);return s*(1.0-c.a)+c.rgb;}'+
  'void main(){vec2 u=uv;float dropm=0.0;if(drops>0.0){for(int i=0;i<2;i++){float sc=i==0?13.0:26.0;vec2 g=u*vec2(aspect,1.0)*sc;g-=normalize(u-vec2(0.5,0.15))*time*speed*(i==0?1.6:2.6);vec2 id=floor(g),f=fract(g)-0.5;float h=noise2(id*vec2(7.7,13.3));if(h>1.0-drops*0.55){vec2 o=(vec2(noise2(id*3.1),noise2(id*5.7))-0.5)*0.5;vec2 q=f-o;q.y*=1.0-speed*0.35;float m=smoothstep(0.24,0.12,length(q));u+=q*m*0.16;dropm=max(dropm,m*(0.4+1.6*smoothstep(0.02,0.18,length(q-vec2(-0.05,0.07)))*0.3+smoothstep(0.09,0.02,length(q-vec2(-0.06,0.07)))));}}}'+
  'vec3 c=samp(u);vec3 n1=samp(u+px*vec2(0.5,0.5)),n2=samp(u+px*vec2(-0.5,-0.5)),n3=samp(u+px*vec2(0.5,-0.5)),n4=samp(u+px*vec2(-0.5,0.5));c=c*0.4+(n1+n2+n3+n4)*0.15;'+
  'if(shafts>0.01){vec2 dv=(sunUV-u)/18.0;vec2 p=u;float acc=0.0,w=1.0;for(int i=0;i<18;i++){p+=dv;vec4 cl=texture2D(cloudT,p);vec3 s=texture2D(sceneT,p).rgb;acc+=smoothstep(0.75,1.3,max(s.r,s.g))*(1.0-cl.a)*w;w*=0.93;}float fall=clamp(1.0-length((u-sunUV)*vec2(aspect,1.0))*0.8,0.0,1.0);c+=sunc*acc*0.045*shafts*fall;}'+
  'c+=vec3(dropm*0.11);if(frost>0.0){float e=smoothstep(0.55-frost*0.3,0.8,length((uv-0.5)*vec2(1.25,1.0)));c=mix(c,vec3(0.82,0.88,0.95),e*frost*(0.6+0.4*noise2(uv*vec2(aspect,1.0)*90.0)));}'+
  'c=mix(c,vec3(0.85,0.87,0.9),white);c+=vec3(flash*0.18);c=c*c*(3.0-2.0*c)*0.35+c*0.65;float l=dot(c,vec3(0.3,0.59,0.11));c=mix(vec3(l),c,1.08);vec2 vg=uv-0.5;c*=1.0-dot(vg,vg)*0.35;c*=1.0-clamp((gforce-4.5)*0.22,0.0,0.92)*smoothstep(0.12,0.6,length(vg));c=mix(c,vec3(0.5,0.02,0.02),clamp((-gforce-1.2)*0.3,0.0,0.6));c+=(noise2(uv*640.0+time*37.0)-0.5)*0.012;gl_FragColor=vec4(c,1.0);}');
 quadBuf=buffer([-1,-1,1,-1,-1,1,1,1]);const S=65000;waterBuf=buffer([-S,-S,S,-S,-S,S,S,S]);
 const rr=rng(5),rd=[];for(let i=0;i<4500;i++){const x=rr(),y=rr(),z=rr();rd.push(x,y,z,0,x,y,z,1)}rainBuf=buffer(rd);boltBuf=gl.createBuffer();papiBuf=gl.createBuffer();
 for(let L=0;L<3;L++)levels.push({cell:40*Math.pow(3,L),N:96,key:'',mesh:null,buf:gl.createBuffer(),trees:L===0?gl.createBuffer():null,tn:0});
 buildAirports();buildRing();
}
function buffer(a){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return b}
function target(w,h,depth){
 const tex=(fmt,type,filter)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,fmt,type,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);const color=tex(gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
 let dt=null;if(depth){dt=tex(gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,gl.NEAREST);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,dt,0)}
 const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{fb,color,depth:dt,w,h,ok};
}
function free(t){if(!t)return;gl.deleteFramebuffer(t.fb);gl.deleteTexture(t.color);t.depth&&gl.deleteTexture(t.depth)}
// ───── 지형 ─────
function buildLevel(L,cx,cz,hole){
 const lv=levels[L],N=lv.N,c=lv.cell,x0=cx-N*c/2,z0=cz-N*c/2,M1=N+3,H=new Float32Array(M1*M1);
 for(let j=0;j<M1;j++)for(let i=0;i<M1;i++)H[j*M1+i]=height(x0+(i-1)*c,z0+(j-1)*c);
 const h=(i,j)=>H[(j+1)*M1+i+1],vert=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=x0+i*c,z=z0+j*c,y=h(i,j),n=V.norm([h(i-1,j)-h(i+1,j),2*c,h(i,j-1)-h(i,j+1)]),col=terrainColor(x,z,y,1-n[1]*n[1]);vert.push([x,Math.max(y,-30),z,n[0],n[1],n[2],col[0],col[1],col[2]])}
 const d=[],push=(a,drop)=>{d.push(a[0],a[1]-(drop||0),a[2],a[3],a[4],a[5],a[6],a[7],a[8])};
 const inHole=(i,j)=>hole&&x0+i*c>=hole[0]-1&&x0+(i+1)*c<=hole[2]+1&&z0+j*c>=hole[1]-1&&z0+(j+1)*c<=hole[3]+1;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(inHole(i,j))continue;const a=vert[j*(N+1)+i],b=vert[j*(N+1)+i+1],e=vert[(j+1)*(N+1)+i],f=vert[(j+1)*(N+1)+i+1];if(Math.max(a[1],b[1],e[1],f[1])<-2)continue;push(a);push(e);push(b);push(b);push(e);push(f)}
 const edge=(p,q)=>{const drop=c*1.5;push(p);push(q);push(p,drop);push(p,drop);push(q);push(q,drop)};
 for(let i=0;i<N;i++){edge(vert[i],vert[i+1]);edge(vert[N*(N+1)+i],vert[N*(N+1)+i+1]);edge(vert[i*(N+1)],vert[(i+1)*(N+1)]);edge(vert[i*(N+1)+N],vert[(i+1)*(N+1)+N])}
 gl.bindBuffer(gl.ARRAY_BUFFER,lv.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);lv.mesh={b:lv.buf,n:d.length/9};
 if(L===0){const t=new Builder(),step=28,R=1700;
  const cone=(px,y,pz,rad,h0,h1,col)=>{const k=[];for(let e=0;e<5;e++){const a=e*1.2566;k.push([px+Math.cos(a)*rad,y+h0,pz+Math.sin(a)*rad])}for(let e=0;e<5;e++){const a=k[e],b=k[(e+1)%5],mx=(a[0]+b[0])/2-px,mz=(a[2]+b[2])/2-pz,n=V.norm([mx,rad*.6,mz]),top=[px,y+h1,pz];t.v(a,n,col);t.v(top,n,[col[0]*1.45,col[1]*1.4,col[2]*1.2]);t.v(b,n,col)}};
  for(let z=Math.floor((cz-R)/step);z<(cz+R)/step;z++)for(let x=Math.floor((cx-R)/step);x<(cx+R)/step;x++){
   const px=(x+hash2(x,z))*step,pz=(z+hash2(z,x))*step;if(noise(px/380,pz/380)<.55||hash2(x+7,z-3)>.68)continue;
   const y=height(px,pz);if(y<6||y>560||nearClear(px,pz))continue;
   const s=4+hash2(x-5,z+9)*6,g=hash2(x,z+31),autumn=hash2(x+11,z+2)>.93;
   const col=autumn?[.34,.22,.08]:[.07+g*.07,.20+g*.1,.09+g*.03];
   if(hash2(x+3,z+17)>.45||y>300){cone(px,y,pz,s*.48,s*.2,s*1.25,col);cone(px,y,pz,s*.36,s*.75,s*1.85,col)}else{cone(px,y,pz,s*.62,s*.75,s*1.55,col);cone(px,y,pz,s*.62,s*.75,s*.3,col)}
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,lv.trees);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(t.d),gl.STATIC_DRAW);lv.tn=t.d.length/9;}
}
function nearClear(x,z){for(const a of AIRPORTS){if(Math.abs(x-a.x)>4000||Math.abs(z-a.z)>4000)continue;const l=rwyLocal(a,x,z);if(Math.abs(l.along)<a.len/2+700&&Math.abs(l.across)<420)return true}return false}
function updateTerrain(x,z){
 const want=levels.map(lv=>{const s=lv.cell*3;return[Math.round(x/s)*s,Math.round(z/s)*s]});
 for(let L=0;L<3;L++){const lv=levels[L],[cx,cz]=want[L];let hole=null;
  if(L){const p=levels[L-1],e=p.N*p.cell/2;if(p.cx===undefined)continue;hole=[p.cx-e,p.cz-e,p.cx+e,p.cz+e]}
  const key=cx+','+cz+','+(hole?hole.join():'');
  if(key!==lv.key){buildLevel(L,cx,cz,hole);lv.key=key;lv.cx=cx;lv.cz=cz;if(lv.built)return;lv.built=true}
 }
}
function buildAirports(){
 const g=new Builder(),b=new Builder(),pts=[];
 for(const a of AIRPORTS){
  const P3=(al,ac,h)=>[a.x+a.dx*al-a.dz*ac,a.elev+h,a.z+a.dz*al+a.dx*ac];
  const rect=(a0,a1,c0,c1,h,col)=>g.quad(P3(a0,c0,h),P3(a0,c1,h),P3(a1,c1,h),P3(a1,c0,h),col);
  const strip=(a0,a1,c0,c1,h,col)=>{const n=Math.max(1,Math.ceil((a1-a0)/100));for(let i=0;i<n;i++)rect(a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n,c0,c1,h,col)};
  const L=a.len/2,W=a.wid/2,white=[.92,.92,.9],r0=rng(a.len);
  strip(-L-70,L+70,-W-9,W+9,.25,[.62,.6,.55]);for(let i=0;i<Math.ceil(a.len/40);i++){const s=-L+i*a.len/Math.ceil(a.len/40),t=.15+r0()*.035;strip(s,s+a.len/Math.ceil(a.len/40),-W,W,.4,[t,t,t+.015])}
  for(const e of[-1,1])for(let k=0;k<7;k++){const s=e*(L-330-r0()*260),o=(r0()-.5)*7;rect(Math.min(s,s-e*35),Math.max(s,s-e*35),o-.4,o+.4,.47,[.07,.07,.07])}
  for(let s=-L+160;s<L-160;s+=60)rect(s,s+30,-.6,.6,.55,white);
  for(const e of[-1,1]){const t=(d0,d1,c0,c1)=>rect(Math.min(e*(L-d0),e*(L-d1)),Math.max(e*(L-d0),e*(L-d1)),c0,c1,.55,white);
   for(let k=2;k<W-2;k+=4){t(8,40,k,k+2);t(8,40,-k-2,-k)}t(300,345,W*.3,W*.55);t(300,345,-W*.55,-W*.3);t(150,172,W*.35,W*.5);t(150,172,-W*.5,-W*.35);t(450,472,W*.35,W*.5);t(450,472,-W*.5,-W*.35)}
  for(const e of[-1,1])strip(-L,L,e*(W-2)-.5,e*(W-2)+.5,.55,white);
  strip(-L*.7,L*.7,W+70,W+92,.3,[.3,.3,.31]);strip(-L*.7,L*.7,W+80.6,W+81.4,.4,[.9,.72,.1]);for(const s of[-L*.7,0,L*.7-22])rect(s,s+22,W,W+70,.3,[.3,.3,.31]);rect(-200,200,W+92,W+230,.3,[.44,.44,.45]);
  const bx=(al,ac,w,h,d,col,y0=0)=>{const c=y=>[P3(al-d/2,ac-w/2,y),P3(al-d/2,ac+w/2,y),P3(al+d/2,ac+w/2,y),P3(al+d/2,ac-w/2,y)];b.hexa(c(y0),c(y0+h),col)};
  bx(230,W+190,8,34,8,[.78,.77,.73]);bx(230,W+190,17,6,17,[.16,.36,.46],34);bx(230,W+190,19,1.5,19,[.7,.7,.68],40);bx(230,W+190,1,9,1,[.8,.2,.15],41);
  bx(-40,W+262,34,15,150,[.8,.78,.72]);bx(-40,W+262,38,1.5,154,[.35,.4,.46],15);for(let k=-90;k<=20;k+=36)bx(k,W+236,3.5,3.5,26,[.6,.62,.65],3);
  for(let k=0;k<4;k++){bx(-330+k*-52,W+170,44,11+k%2*3,40,[.55,.6,.66]);bx(-330+k*-52,W+170,34,3,42,[.45,.48,.52],11+k%2*3)}
  for(let k=0;k<3;k++)bx(300+k*26,W+200,16,9,16,[.85,.85,.86]);
  const r=rng(a.len*7+a.hdg);
  for(let i=0;i<a.city*1.6;i++){const al=(r()-.5)*a.len*1.6,ac=-(620+r()*r()*1700),p=P3(al,ac,0),y=height(p[0],p[2]);if(y<3)continue;
   const tall=a.city>100&&r()<.13,h=tall?45+r()*120:5+r()*15,w=13+r()*22,tone=.55+r()*.35,col=r()<.25?[tone,tone*.62,tone*.5]:r()<.12?[tone*.6,tone*.72,tone*.9]:[tone,tone,tone*(.95+r()*.15)];
   const d=w*(.6+r()*.8);b.box(p[0],y-4,p[2],w,h+4,d,col);if(tall){b.box(p[0],y+h,p[2],w*.6,h*.18,d*.6,col);b.box(p[0],y+h*1.18,p[2],1.2,h*.15,1.2,[.6,.6,.62]);pts.push([p[0],y+h*1.34,p[2],1,.15,.1,7,'n'])}else if(r()<.55){const c=[.55+r()*.15,.24,.16],x0=p[0]-w/2,x1=p[0]+w/2,z0=p[2]-d/2,z1=p[2]+d/2,ry=y+h+w*.25;b.quad([x0,y+h,z1],[x1,y+h,z1],[x1,ry,p[2]],[x0,ry,p[2]],c);b.quad([x1,y+h,z0],[x0,y+h,z0],[x0,ry,p[2]],[x1,ry,p[2]],c);b.tri([x1,y+h,z1],[x1,y+h,z0],[x1,ry,p[2]],col);b.tri([x0,y+h,z0],[x0,y+h,z1],[x0,ry,p[2]],col)}
   pts.push([p[0]+w*.7,y+4,p[2],1,.72,.36,4,'n']);if(i%3===0)pts.push([p[0],y+2,p[2]+d,1,.85,.6,4,'n'])}
  for(let s=-L;s<=L;s+=60)for(const e of[-1,1])pts.push([...P3(s,e*(W+1),1),1,.93,.7,9,'r']);
  for(let s=-L*.7;s<=L*.7;s+=40)pts.push([...P3(s,W+69,.8),.2,.45,1,6,'r']);
  for(let k=-W;k<=W;k+=4){pts.push([...P3(-L-3,k,1),.2,1,.4,9,'r']);pts.push([...P3(L+3,k,1),1,.2,.2,9,'r'])}
  for(let s=60;s<=700;s+=60){pts.push([...P3(-L-s,0,1.2),1,1,1,13,'r']);if(s===300)for(let k=-20;k<=20;k+=5)pts.push([...P3(-L-s,k,1.2),1,1,1,11,'r'])}
 }
 runwayMesh=g.upload(gl);cityMesh=b.upload(gl);
 const f=k=>{const a=[];pts.filter(p=>p[7]===k).forEach(p=>a.push(...p.slice(0,7)));return{b:buffer(a),n:a.length/7}};
 lights={rwy:f('r'),town:f('n')};
}
function buildRing(){const r=new Builder(),n=32;for(let i=0;i<n;i++){const a=i/n*6.2832,c=(i+1)/n*6.2832,p=(t,R,z)=>[Math.cos(t)*R,Math.sin(t)*R,z],col=i%4<2?[1,.75,.1]:[1,.95,.5];r.hexa([p(a,34,2),p(c,34,2),p(c,30,2),p(a,30,2)],[p(a,34,-2),p(c,34,-2),p(c,30,-2),p(a,30,-2)],col)}ringMesh=r.upload(gl)}
const planeModel=k=>planeCache[k]||(planeCache[k]=Models.build(gl,PLANES[k]));
function attrs(prog,buf,spec,stride){gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);for(const[n,size,off]of spec){const l=prog.a[n];if(l===undefined||l<0)continue;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4)}}
const IDENT=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
// sc: cam{pos,f,r,u,fov,near}, time, quality, plane{type,q,pos,gear,n1,rpm}, rings, cockpit, gforce, speed, ice
function draw(sc){
 const q=sc.quality||1,base=Math.min(window.devicePixelRatio||1,[1,1.35,1.8][q])*scale;
 const w=Math.max(2,Math.round(cv.clientWidth*base)),h=Math.max(2,Math.round(cv.clientHeight*base));
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 if(depthExt&&(!scene||scene.w!==w||scene.h!==h||scene.q!==q)){free(scene);free(half);scene=target(w,h,true);scene.q=q;const k=[.33,.45,.55][q];half=target(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)),false);if(!scene.ok){depthExt=null}}
 const s=sky,x=Weather.w,cam=sc.cam.pos,{r,u,f}=sc.cam,fov=sc.cam.fov,asp=w/h,t=Math.tan(fov/2),near=sc.cam.near||2,far=70000;
 const gray=clamp((x.cover-.45)*1.8,0,.92)+(x.vis<3000?.2:0),sun=V.norm(s.sun),dim=1-gray*.68-x.storm*.12,sunc=V.mul(s.sc,dim),amb=V.mul(s.amb,1-x.storm*.35+gray*.08);
 const lum=(s.hor[0]+s.hor[1]+s.hor[2])/3,gl_=lum*(.96-x.storm*.4),fogc=s.hor.map((v,i)=>lerp(v,gl_*(i===2?1.05:1),Math.min(1,gray*1.1)));
 const inCloud=Weather.cloudAt(cam),fogd=Math.max(250,lerp(x.vis,450,smooth(0,.35,inCloud)));
 const top=s.top,hor=s.hor,drift=Weather.t*x.wind*.8%200000,flash=Weather.flash*(Weather.flash>.6||Math.random()>.4?1:.2);
 const vp=M.mul(M.persp(fov,asp,near,far),M.view(r,u,f));
 updateTerrain(cam[0],cam[2]);
 gl.bindFramebuffer(gl.FRAMEBUFFER,depthExt?scene.fb:null);gl.viewport(0,0,w,h);
 gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,noiseTex);
 const vals={vp,cam,fogc,fogd,sun,sunc,amb,top,hor,gray,night:s.night,flash,time:sc.time%1000,cover:x.cover,cbase:x.base,ctop:x.top,drift,shadowK:clamp(x.cover*(1-gray)*.9+(x.cover>.3?.15:0),0,.65),wet:Weather.wet,snow:Weather.snowCover,
  rough:.45+clamp(x.wind/12,0,1.3),rainK:x.snow>.5?0:x.precip,cirrus:clamp(.75-x.cover*.6,0,1),near,far,dens:x.dens,F:f,R:V.mul(r,t*asp),U:V.mul(u,t)};
 const use=(pr,extra)=>{gl.useProgram(pr.p);for(const name in pr.u){const v=extra&&name in extra?extra[name]:vals[name];if(v===undefined)continue;const l=pr.u[name];
   if(name==='vp')gl.uniformMatrix4fv(l,false,v);else if(name==='nz')gl.uniform1i(l,0);else if(typeof v==='number')gl.uniform1f(l,v);else if(v.length===2)gl.uniform2fv(l,v);else if(v.length===3)gl.uniform3fv(l,v)}
  if(pr.u.nz)gl.uniform1i(pr.u.nz,0);return pr.u};
 // 불투명 물체 먼저, 하늘은 남는 곳만
 let um=use(P.mesh);gl.uniform1f(um.alpha,1);
 const mesh=(m,model,kind,emis)=>{if(!m||!m.n)return;gl.uniformMatrix4fv(um.model,false,model||IDENT);gl.uniform1f(um.kind,kind||0);gl.uniform1f(um.emis,emis||0);attrs(P.mesh,m.b,[['pos',3,0],['nor',3,3],['col',3,6]],9);gl.drawArrays(gl.TRIANGLES,0,m.n)};
 for(const lv of levels){mesh(lv.mesh,null,1);if(lv.trees)mesh({b:lv.trees,n:lv.tn},null,0)}
 gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-8);mesh(runwayMesh,null,0);gl.disable(gl.POLYGON_OFFSET_FILL);
 mesh(cityMesh,null,-1);
 const pl=sc.plane;let pm=null,model=null,rot=[];
 if(pl){pm=planeModel(pl.type);model=M.model(pl.q,pl.pos);
  const local=(m,pos,q)=>({m,mat:M.model(Q.mul(pl.q,q),V.add(pl.pos,Q.rot(pl.q,pos)))});
  for(const p of pm.prop)rot.push({...local(p.mesh,p.pos,Q.axis([0,0,1],pl.spin)),disc:p.r,pos:p.pos});
  if(pm.rotor){rot.push({...local(pm.rotor.mesh,pm.rotor.pos,Q.axis([0,1,0],pl.spin*.55)),disc:PLANES[pl.type].m.rotor[0][3],pos:pm.rotor.pos,flat:true});rot.push(local(pm.tail.mesh,pm.tail.pos,Q.axis([1,0,0],pl.spin)))}
  if(!sc.cockpit){mesh(pm.body,model,2);if(pm.gear&&pl.gear>.02){const d=PLANES[pl.type],gm=M.model(pl.q,V.add(pl.pos,Q.rot(pl.q,[0,(1-pl.gear)*d.gear*.6,0])));mesh(pm.gear,gm,2)}
   for(const p of rot)mesh(p.m,p.mat,2)}
  else if(pm.rotor)mesh(rot[0].m,rot[0].mat,0)}
 (sc.rings||[]).forEach((g,i)=>{if(!g.done)mesh(ringMesh,M.model(Q.fromEuler(g.hdg,0,0),g.pos),0,i===sc.nextRing?1:.45)});
 // 바다
 use(P.water);attrs(P.water,waterBuf,[['pos',2,0]],2);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.POLYGON_OFFSET_FILL);
 // 하늘
 gl.depthFunc(gl.LEQUAL);gl.depthMask(false);use(P.sky);attrs(P.sky,quadBuf,[['pos',2,0]],2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthFunc(gl.LESS);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 // 기체 그림자와 회전 원반
 um=use(P.mesh);
 if(pl&&pm){const gy=groundAt(pl.pos[0],pl.pos[2]),hgt=pl.pos[1]-gy;
  if(hgt<250&&s.night<.5){const off=[-sun[0]/Math.max(sun[1],.3),-sun[2]/Math.max(sun[1],.3)],sm=model.slice();sm[1]=sm[5]=sm[9]=0;sm[12]+=off[0]*hgt;sm[13]=gy+.55;sm[14]+=off[1]*hgt;
   gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-3,-12);gl.uniform1f(um.alpha,-.45*(1-gray*.6)*(1-hgt/250));mesh(pm.body,sm,0);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false)}
  if(!sc.cockpit||pm.rotor){gl.uniform1f(um.alpha,.16*Math.min(1,pl.n1*3));for(const p of rot){if(!p.disc||pl.n1<.05)continue;const R=p.disc,q2=p.flat?Q.axis([1,0,0],Math.PI/2):[0,0,0,1],m2=M.model(Q.mul(pl.q,q2),V.add(pl.pos,Q.rot(pl.q,p.pos)));for(let i=0;i<12;i++)if(i%4!==3)m2[i]*=R;mesh(pm.disc,m2,0,.5)}}
  if(!sc.cockpit&&PLANES[pl.type].ab&&pl.n1>.95){gl.blendFunc(gl.SRC_ALPHA,gl.ONE);for(const[nx,ny,nz,nr]of PLANES[pl.type].m.nozzles){const fl=2.6+Math.random()*.8;for(let k=0;k<3;k++){const b=new Builder(),R=nr*(.95-k*.22),len=fl*(1+k*.6);for(let e=0;e<10;e++){const a=e*.628,c=(e+1)*.628;b.tri([nx+Math.cos(a)*R,ny+Math.sin(a)*R,nz+.7],[nx+Math.cos(c)*R,ny+Math.sin(c)*R,nz+.7],[nx,ny,nz+.7+len],k<1?[1,.35,.05]:k<2?[1,.7,.2]:[.55,.7,1])}const tm=b.upload(gl);gl.uniform1f(um.alpha,.35);mesh(tm,model,0,1);gl.deleteBuffer(tm.b)}}gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
  gl.uniform1f(um.alpha,1)}
 // 등화
 {const dark=s.night>0||gray>.4;if(dark)gl.blendFunc(gl.SRC_ALPHA,gl.ONE);um=use(P.point);gl.uniform1f(um.scale,h*(dark?1.6:.7));gl.uniform1f(um.night,dark?Math.max(s.night,.4):0);
  const pts=(b,n)=>{attrs(P.point,b,[['pos',3,0],['col',3,3],['size',1,6]],7);gl.drawArrays(gl.POINTS,0,n)};
  pts(lights.rwy.b,lights.rwy.n);if(s.night)pts(lights.town.b,lights.town.n);
  const d=[];for(const a of AIRPORTS){const l=rwyLocal(a,cam[0],cam[2]),at=-a.len/2+320,dist=at-l.along;if(dist<50||dist>12000)continue;const ang=Math.atan2(cam[1]-a.elev,dist)*180/Math.PI;[2.5,2.83,3.17,3.5].forEach((lim,i)=>{const ac=-(a.wid/2+12+(3-i)*9),wh=ang>lim;d.push(a.x+a.dx*at-a.dz*ac,a.elev+1.5,a.z+a.dz*at+a.dx*ac,1,wh?1:.12,wh?1:.08,26)})}
  // 달리는 진입 섬광등
  for(const a of AIRPORTS){if(Math.hypot(cam[0]-a.x,cam[2]-a.z)>12000||!dark)continue;const k=Math.floor(sc.time*22)%12;const along=-a.len/2-700+k*60;d.push(a.x+a.dx*along,a.elev+2,a.z+a.dz*along,1,1,1,40)}
  // 항법등과 섬광등
  if(pl&&!sc.cockpit){const m=PLANES[pl.type].m,sp=m.wing?m.wing.span:2,add=(p,c,sz)=>{const wp=V.add(pl.pos,Q.rot(pl.q,p));d.push(...wp,...c,sz)};
   if(m.wing){const y=m.wing.y+m.wing.dih,z=m.wing.z+m.wing.sweep+m.wing.ct*.3;add([-sp,y+.1,z],[1,.1,.05],6);add([sp,y+.1,z],[.1,1,.3],6);if(sc.time%1.3<.07){add([-sp,y,z+.3],[1,1,1],22);add([sp,y,z+.3],[1,1,1],22)}}
   if(sc.time%1.1<.12)add([0,m.ry+.2,0],[1,.1,.05],14)}
  if(d.length){gl.bindBuffer(gl.ARRAY_BUFFER,papiBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);pts(papiBuf,d.length/7)}
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 if(Weather.bolt){const d=[],pts=Weather.bolt.pts;for(let i=0;i<pts.length-1;i++){d.push(...pts[i],...pts[i+1]);if(i%4===2){const p=pts[i];d.push(...p,p[0]+90,p[1]-110,p[2]+40)}}
  gl.bindBuffer(gl.ARRAY_BUFFER,boltBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);um=use(P.line);gl.uniform4f(um.color,.92,.94,1,1);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
  for(const o of[0,3,-3]){const off=o?new Float32Array(d.map((v,i)=>i%3===0?v+o:v)):null;if(off)gl.bufferData(gl.ARRAY_BUFFER,off,gl.DYNAMIC_DRAW);attrs(P.line,boltBuf,[['pos',3,0]],3);gl.drawArrays(gl.LINES,0,d.length/3)}
  const glow=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<4;k++){const a=pts[i],b=pts[i+1],t=k/4;glow.push(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,.06,.08,.17,110)}
  um=use(P.point);gl.uniform1f(um.scale,h*1.6);gl.uniform1f(um.night,1);gl.bindBuffer(gl.ARRAY_BUFFER,boltBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(glow),gl.DYNAMIC_DRAW);attrs(P.point,boltBuf,[['pos',3,0],['col',3,3],['size',1,6]],7);gl.drawArrays(gl.POINTS,0,glow.length/7);
  gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}
 // 구름(절반 해상도)
 if(depthExt){
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,half.fb);gl.viewport(0,0,half.w,half.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  if(x.cover>.02){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,scene.depth);const pr=P.clouds[q];um=use(pr,{jit:0,sunc:V.mul(s.sc,1-gray*.35),amb:V.mul(s.amb,1.15-x.storm*.5)});gl.uniform1i(um.depthT,1);attrs(pr,quadBuf,[['pos',2,0]],2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  // 합성
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,scene.color);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,half.color);
  const sz=V.dot(sun,f),sunUV=sz>.2?[.5+V.dot(sun,r)/sz/(t*asp)/2,.5+V.dot(sun,u)/sz/t/2]:[-9,-9];
  um=use(P.post,{px:[1/w,1/h],sunUV,shafts:sz>.2&&s.night<.5?smooth(.2,.6,sz)*(1-gray)*(sun[1]<.35?1.3:.55):0,drops:sc.cockpit&&x.snow<.5?x.precip:0,aspect:asp,speed:clamp((sc.speed||0)/90,0,1),frost:sc.cockpit?(sc.ice||0):0,gforce:sc.cockpit?(sc.gforce??1):1,white:smooth(.1,.8,inCloud)*.35,sunc:s.sc});
  gl.uniform1i(um.sceneT,1);gl.uniform1i(um.cloudT,2);attrs(P.post,quadBuf,[['pos',2,0]],2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.activeTexture(gl.TEXTURE0);
 }
 // 비·눈은 마지막에
 if(x.precip>.02&&cam[1]<x.base+200){gl.disable(gl.DEPTH_TEST);const snowy=x.snow>.5,wd=Weather.wind(cam,300),cv_=sc.camVel||[0,0,0],fall=[wd[0]*.5,snowy?-1.6:-11,wd[2]*.5],rv=V.sub(fall,cv_),sl=Math.min(3.5,V.len(rv)*(snowy?0:.035));
  um=use(P.rain,{vp:M.mul(M.persp(fov,asp,.5,200),M.view(r,u,f))});gl.uniform3fv(um.fall,fall);gl.uniform3fv(um.streak,snowy?[0,0,0]:V.mul(V.norm(rv),sl));gl.uniform1f(um.snowy,snowy?1:0);const c=s.night?.45:.85;gl.uniform3f(um.tint,snowy?1:c*.85,snowy?1:c*.92,snowy?1:c);
  attrs(P.rain,rainBuf,[['a',4,0]],4);const n=Math.floor(4500*Math.min(1,x.precip)*[.4,.7,1][q]);gl.drawArrays(snowy?gl.POINTS:gl.LINES,0,n*2);gl.enable(gl.DEPTH_TEST)}
 gl.disable(gl.BLEND);gl.depthMask(true);
}
return{init,draw,SKIES,setSky(k){sky=SKIES[k]},get volumetric(){return!!depthExt},get scale(){return scale},set scale(v){scale=v},reset(){levels.forEach(l=>{l.key='';l.built=false;l.cx=undefined})}};
})();
