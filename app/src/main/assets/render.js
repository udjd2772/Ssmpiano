'use strict';
const Render=(()=>{
let gl,cv,P={},levels=[],sky,water,planeMesh={},staticMeshes=[],runwayMesh,lights,ringMesh,cloudBuf,rainBuf;
const SKIES={
 dawn:{name:'새벽',sun:[.95,.14,.25],sc:[1.0,.62,.38],amb:[.36,.36,.48],top:[.22,.34,.62],hor:[.96,.68,.52],night:0},
 day:{name:'한낮',sun:[.35,.8,.45],sc:[1.0,.96,.88],amb:[.45,.50,.60],top:[.18,.44,.82],hor:[.72,.83,.94],night:0},
 dusk:{name:'노을',sun:[-.95,.12,.18],sc:[1.0,.50,.22],amb:[.34,.28,.40],top:[.16,.20,.46],hor:[.98,.52,.28],night:.15},
 night:{name:'밤',sun:[-.3,.6,-.5],sc:[.20,.26,.40],amb:[.10,.12,.20],top:[.01,.015,.05],hor:[.05,.08,.16],night:1}
};
const WEATHER={clear:{name:'맑음',fog:26000,cloud:22,wind:2,turb:.1,gray:0,rain:0},cloudy:{name:'흐림',fog:15000,cloud:130,wind:5,turb:.35,gray:.55,rain:0},rain:{name:'비',fog:7000,cloud:150,wind:8,turb:.6,gray:.8,rain:1},windy:{name:'강풍',fog:20000,cloud:50,wind:13,turb:.9,gray:.2,rain:0}};
let env={sky:SKIES.day,wx:WEATHER.clear};
const HEAD='uniform mat4 vp;uniform vec3 cam;';
const FOG='uniform vec3 fogc;uniform float fogd;vec3 fogit(vec3 c,vec3 rel){float d=length(rel)/fogd;return mix(c,fogc,clamp(1.0-exp(-d*d*2.2),0.0,1.0));}';
const LIT='uniform vec3 sun,sunc,amb;vec3 lit(vec3 c,vec3 n){return c*(amb+sunc*max(dot(normalize(n),sun),0.0)*0.85);}';
function init(canvas){
 cv=canvas;gl=cv.getContext('webgl',{antialias:true,powerPreference:'high-performance'});
 if(!gl)throw new Error('WebGL을 사용할 수 없습니다');
 P.mesh=compile(gl,HEAD+'uniform mat4 model;attribute vec3 pos,nor,col;varying vec3 vn,vc,rel,wp;void main(){vec4 w=model*vec4(pos,1.0);wp=w.xyz;rel=w.xyz-cam;vn=mat3(model[0].xyz,model[1].xyz,model[2].xyz)*nor;vc=col;gl_Position=vp*vec4(rel,1.0);}',
  LIT+FOG+'uniform float night,detail,emis;varying vec3 vn,vc,rel,wp;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85);}void main(){vec3 c=vc;if(detail>0.5){vec2 q=floor(wp.xz/7.0);c*=0.93+0.14*h(mod(q,289.0))*clamp(1.0-length(rel)/2500.0,0.0,1.0)+0.02;}vec3 o=lit(c,vn);if(detail<-0.5&&abs(vn.y)<0.5){vec2 q=floor(vec2(wp.x+wp.z,wp.y)/vec2(5.0,4.0));vec2 f=fract(vec2(wp.x+wp.z,wp.y)/vec2(5.0,4.0));float win=step(0.25,f.x)*step(0.3,f.y);o=mix(o,o*0.55,win*(1.0-night));o+=vec3(1.0,0.8,0.42)*win*night*step(0.55,h(q));}o=mix(o,vc,emis);gl_FragColor=vec4(fogit(o,rel*(1.0-emis*0.7)),1.0);}');
 P.sky=compile(gl,'attribute vec2 pos;uniform vec3 R,U,F;varying vec3 d;void main(){d=F+R*pos.x+U*pos.y;gl_Position=vec4(pos,0.999999,1.0);}',
  'uniform vec3 top,hor,sun,sunc;uniform float night,gray;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 r=normalize(d);float t=pow(clamp(r.y,0.0,1.0),0.55);vec3 c=mix(hor,top,t);float s=max(dot(r,sun),0.0);c+=sunc*(pow(s,900.0)*2.0+pow(s,12.0)*0.28)*(1.0-gray);if(night>0.5&&r.y>0.0){vec3 q=floor(r*260.0);c+=vec3(step(0.996,h(q)))*r.y*(1.0-gray);}c=mix(c,vec3(dot(hor,vec3(0.33)))*mix(1.0,0.82,t),gray);gl_FragColor=vec4(c,1.0);}');
 P.water=compile(gl,HEAD+'attribute vec2 pos;varying vec3 rel;varying vec2 wp;void main(){vec3 w=vec3(cam.x+pos.x,0.0,cam.z+pos.y);wp=mod(w.xz,6283.18);rel=w-cam;gl_Position=vp*vec4(rel,1.0);}',
  FOG+'uniform vec3 sun,sunc,amb,hor,top;uniform float time,gray;varying vec3 rel;varying vec2 wp;void main(){float k=clamp(1.0-length(rel)/5000.0,0.0,1.0);vec3 n=normalize(vec3((sin(wp.x*0.11+time*1.3)+sin(wp.y*0.073-wp.x*0.031+time))*0.07*k,1.0,(cos(wp.y*0.097+time*1.1)+sin(wp.x*0.059+wp.y*0.141-time*0.8))*0.07*k));vec3 v=-normalize(rel);float fr=pow(1.0-max(dot(v,n),0.0),4.0);vec3 ref=reflect(-v,n);vec3 skyc=mix(hor,top,clamp(ref.y,0.0,1.0));vec3 base=vec3(0.03,0.22,0.34)*(amb+sunc*0.6);vec3 c=mix(base,skyc,0.12+0.75*fr)+sunc*pow(max(dot(ref,sun),0.0),90.0)*(1.0-gray);gl_FragColor=vec4(fogit(c,rel),1.0);}');
 P.point=compile(gl,HEAD+'uniform float scale,time;attribute vec3 pos,col;attribute float size;varying vec3 vc,rel;void main(){rel=pos-cam;vc=col;gl_Position=vp*vec4(rel,1.0);gl_PointSize=clamp(size*scale/max(length(rel),1.0),2.0,14.0);}',
  'varying vec3 vc,rel;void main(){vec2 p=gl_PointCoord-0.5;float a=smoothstep(0.5,0.1,length(p));gl_FragColor=vec4(vc,a);}');
 P.cloud=compile(gl,HEAD+'uniform vec3 R,U;uniform vec2 drift;attribute vec3 pos;attribute vec2 off;attribute float sz;varying vec2 q;varying vec3 rel;void main(){vec3 c=pos;c.xz=mod(pos.xz+drift-cam.xz+12000.0,24000.0)-12000.0+cam.xz;vec3 w=c+R*off.x*sz+U*off.y*sz*0.55;rel=w-cam;q=off;gl_Position=vp*vec4(rel,1.0);}',
  FOG+'uniform vec3 sunc,amb;uniform float gray,time;varying vec2 q;varying vec3 rel;float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*4375.85);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float d=length(q);float a=smoothstep(1.0,0.25,d+(n(q*3.0)-0.5)*0.7+(n(q*7.0)-0.5)*0.3);if(a<0.01)discard;vec3 c=mix(amb*1.15,amb+sunc*0.65,clamp(q.y*0.7+0.55,0.0,1.0))*(1.0-gray*0.3);a*=clamp(length(rel)/250.0,0.0,1.0);gl_FragColor=vec4(fogit(c,rel),a*(0.62+gray*0.25));}');
 sky=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const S=60000;water=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,water);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-S,-S,S,-S,-S,S,S,S]),gl.STATIC_DRAW);
 for(let L=0;L<3;L++)levels.push({cell:40*Math.pow(3,L),N:96,key:'',mesh:null,buf:gl.createBuffer(),trees:L===0?gl.createBuffer():null,tn:0});
 buildAirports();buildPlanes();
}
// ───── 지형: 겹겹의 격자(가까울수록 촘촘) ─────
function buildLevel(L,cx,cz,hole){
 const lv=levels[L],N=lv.N,c=lv.cell,x0=cx-N*c/2,z0=cz-N*c/2,M1=N+3,H=new Float32Array(M1*M1);
 for(let j=0;j<M1;j++)for(let i=0;i<M1;i++)H[j*M1+i]=height(x0+(i-1)*c,z0+(j-1)*c);
 const h=(i,j)=>H[(j+1)*M1+i+1],vert=[];
 for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=x0+i*c,z=z0+j*c,y=h(i,j),n=V.norm([h(i-1,j)-h(i+1,j),2*c,h(i,j-1)-h(i,j+1)]),col=terrainColor(x,z,y,1-n[1]*n[1]);vert.push([x,Math.max(y,-30),z,n[0],n[1],n[2],col[0],col[1],col[2]])}
 const d=[],push=(a,drop)=>{d.push(a[0],a[1]-(drop||0),a[2],a[3],a[4],a[5],a[6],a[7],a[8])};
 const inHole=(i,j)=>hole&&x0+i*c>=hole[0]-1&&x0+(i+1)*c<=hole[2]+1&&z0+j*c>=hole[1]-1&&z0+(j+1)*c<=hole[3]+1;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(inHole(i,j))continue;const a=vert[j*(N+1)+i],b=vert[j*(N+1)+i+1],e=vert[(j+1)*(N+1)+i],f=vert[(j+1)*(N+1)+i+1];if(Math.max(a[1],b[1],e[1],f[1])<-2)continue;push(a);push(e);push(b);push(b);push(e);push(f)}
 // 경계의 틈 가리개
 const edge=(p,q)=>{const drop=c*1.5;push(p);push(q);push(p,drop);push(p,drop);push(q);push(q,drop)};
 for(let i=0;i<N;i++){edge(vert[i],vert[i+1]);edge(vert[N*(N+1)+i],vert[N*(N+1)+i+1]);edge(vert[i*(N+1)],vert[(i+1)*(N+1)]);edge(vert[i*(N+1)+N],vert[(i+1)*(N+1)+N])}
 gl.bindBuffer(gl.ARRAY_BUFFER,lv.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);lv.mesh={b:lv.buf,n:d.length/9};
 if(L===0){const t=new Builder(),step=34,R=1600;
  for(let z=Math.floor((cz-R)/step);z<(cz+R)/step;z++)for(let x=Math.floor((cx-R)/step);x<(cx+R)/step;x++){
   const px=(x+hash2(x,z))*step,pz=(z+hash2(z,x))*step;if(noise(px/380,pz/380)<.57||hash2(x+7,z-3)>.62)continue;
   const y=height(px,pz);if(y<6||y>560||nearClear(px,pz))continue;
   const s=5+hash2(x-5,z+9)*7,g=hash2(x,z+31)*.1,col=[.11+g,.30+g,.14];
   const k=[[px-s*.45,y+1,pz+s*.3],[px+s*.45,y+1,pz+s*.3],[px,y+1,pz-s*.5]],top=[px,y+s*1.7,pz];
   for(let e=0;e<3;e++)t.tri(k[e],k[(e+1)%3],top,col);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,lv.trees);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(t.d),gl.STATIC_DRAW);lv.tn=t.d.length/9;}
}
function nearClear(x,z){for(const a of AIRPORTS){if(Math.abs(x-a.x)>4000||Math.abs(z-a.z)>4000)continue;const l=rwyLocal(a,x,z);if(Math.abs(l.along)<a.len/2+700&&Math.abs(l.across)<420)return true}return false}
function updateTerrain(x,z){
 // 한 프레임에 한 단계만 다시 만들어 끊김을 줄인다
 const want=levels.map(lv=>{const s=lv.cell*3;return[Math.round(x/s)*s,Math.round(z/s)*s]});
 for(let L=0;L<3;L++){const lv=levels[L],[cx,cz]=want[L];let hole=null;
  if(L){const p=levels[L-1],e=p.N*p.cell/2;if(p.cx===undefined)continue;hole=[p.cx-e,p.cz-e,p.cx+e,p.cz+e]}
  const key=cx+','+cz+','+(hole?hole.join():'');
  if(key!==lv.key){buildLevel(L,cx,cz,hole);lv.key=key;lv.cx=cx;lv.cz=cz;if(lv.built){return}lv.built=true}
 }
}
// ───── 공항·도시·등화 ─────
function buildAirports(){
 const g=new Builder(),b=new Builder(),pts=[];
 for(const a of AIRPORTS){
  const P3=(al,ac,h)=>[a.x+a.dx*al-a.dz*ac,a.elev+h,a.z+a.dz*al+a.dx*ac];
  const rect=(a0,a1,c0,c1,h,col)=>{g.quad(P3(a0,c0,h),P3(a0,c1,h),P3(a1,c1,h),P3(a1,c0,h),col)};
  const strip=(a0,a1,c0,c1,h,col)=>{const n=Math.max(1,Math.ceil((a1-a0)/100));for(let i=0;i<n;i++)rect(a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n,c0,c1,h,col)};
  const L=a.len/2,W=a.wid/2,white=[.92,.92,.9];
  strip(-L-70,L+70,-W-9,W+9,.25,[.68,.66,.6]);strip(-L,L,-W,W,.4,[.17,.17,.19]);
  for(let s=-L+160;s<L-160;s+=60)rect(s,s+30,-.6,.6,.55,white);
  for(const e of[-1,1]){const t=(d0,d1,c0,c1)=>rect(Math.min(e*(L-d0),e*(L-d1)),Math.max(e*(L-d0),e*(L-d1)),c0,c1,.55,white);
   for(let k=2;k<W-2;k+=4){t(8,40,k,k+2);t(8,40,-k-2,-k)}t(300,345,W*.3,W*.55);t(300,345,-W*.55,-W*.3);t(150,172,W*.35,W*.5);t(150,172,-W*.5,-W*.35);t(450,472,W*.35,W*.5);t(450,472,-W*.5,-W*.35)}
  for(const e of[-1,1])strip(-L,L,e*(W-2)-.5,e*(W-2)+.5,.55,white);
  // 유도로와 주기장
  strip(-L*.7,L*.7,W+70,W+92,.3,[.3,.3,.31]);for(const s of[-L*.7,0,L*.7-22])rect(s,s+22,W,W+70,.3,[.3,.3,.31]);rect(-200,200,W+92,W+230,.3,[.42,.42,.43]);
  // 관제탑·청사·격납고
  const bx=(al,ac,w,h,d,col)=>{const c=(y)=>[P3(al-d/2,ac-w/2,y),P3(al-d/2,ac+w/2,y),P3(al+d/2,ac+w/2,y),P3(al+d/2,ac-w/2,y)];b.hexa(c(0),c(h),col)};
  bx(230,W+190,9,34,9,[.75,.74,.7]);bx(230,W+190,16,6,16,[.2,.45,.55]);bx(-40,W+262,34,15,150,[.8,.78,.72]);
  for(let k=0;k<4;k++)bx(-330+k*-52,W+170,44,13+k%2*3,40,[.55,.6,.66]);
  // 도시
  const r=rng(a.len*7+a.hdg);
  for(let i=0;i<a.city;i++){const al=(r()-.5)*a.len*1.5,ac=-(620+r()*r()*1500),p=P3(al,ac,0),y=height(p[0],p[2]);if(y<3)continue;
   const tall=a.city>100&&r()<.14,h=tall?45+r()*110:6+r()*16,w=14+r()*22,tone=.55+r()*.35,col=r()<.25?[tone,tone*.62,tone*.5]:[tone,tone,tone*(.95+r()*.15)];
   b.box(p[0],y-4,p[2],w,h+4,w*(.6+r()*.8),col);if(!tall&&r()<.5)b.box(p[0],y+h,p[2],w*.7,3,w*.5,[.6,.28,.2]);pts.push([p[0],y+h+1,p[2],1,.75,.4,5,'n'])}
  // 활주로 등화
  for(let s=-L;s<=L;s+=60)for(const e of[-1,1])pts.push([...P3(s,e*(W+1),1),1,.93,.7,9,'r']);
  for(let k=-W;k<=W;k+=4){pts.push([...P3(-L-3,k,1),.2,1,.4,9,'r']);pts.push([...P3(L+3,k,1),1,.2,.2,9,'r'])}
  for(let s=60;s<=700;s+=60)pts.push([...P3(-L-s,0,1.2),1,1,1,14,'r']);
 }
 runwayMesh=g.upload(gl);staticMeshes=[b.upload(gl)];
 const f=k=>{const a=[];pts.filter(p=>p[7]===k).forEach(p=>a.push(...p.slice(0,7)));const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return{b:buf,n:a.length/7}};
 lights={rwy:f('r'),town:f('n')};
}
// ───── 기체 모형 ─────
function buildPlanes(){
 const make=fn=>{const m=new Builder();fn(m);return m.upload(gl)};
 const fus=(m,secs,col,belly)=>{const n=10,ring=s=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2;return[Math.cos(t)*s[1],s[3]+Math.sin(t)*s[2],s[0]]});
  for(let k=0;k<secs.length-1;k++){const A=ring(secs[k]),B=ring(secs[k+1]);for(let i=0;i<n;i++){const j=(i+1)%n;m.quad(A[i],B[i],B[j],A[j],belly&&i>=n/2?belly:col)}}};
 // 날개: 뿌리(x0,z, chord) 끝(x1)
 const wing=(m,y,z,span,cr,ct,sweep,dih,th,col,tip)=>{for(const s of[-1,1]){const pt=(x,dy,zz)=>[s*x,y+dy,zz];const mid=span*.86;
   const seg=(x0,x1,c)=>{const f0=x0/span,f1=x1/span,q=(x,f,h)=>{const ch=lerp(cr,ct,f),zz=z+sweep*f,d=dih*f;return[pt(x,d+h,zz),pt(x,d+h,zz+ch)]};const b0=q(x0,f0,0),b1=q(x1,f1,0),t0=q(x0,f0,th),t1=q(x1,f1,th);
    const B=[b0[1],b1[1],b1[0],b0[0]],T=[t0[1],t1[1],t1[0],t0[0]];if(s<0){B.reverse();T.reverse()}m.hexa(B,T,c)};
   seg(0,mid,col);seg(mid,span,tip||col)}};
 const fin=(m,y,z,h,cr,ct,sweep,col)=>{const b=[[-.08,y,z+cr],[.08,y,z+cr],[.08,y,z],[-.08,y,z]],t=[[-.04,y+h,z+sweep+ct],[.04,y+h,z+sweep+ct],[.04,y+h,z+sweep],[-.04,y+h,z+sweep]];m.hexa(b,t,col)};
 const red=[.85,.16,.12],white=[.93,.94,.96],blue=[.1,.28,.6],dark=[.12,.14,.18],gray=[.55,.58,.62];
 planeMesh.light=make(m=>{fus(m,[[-3.4,.15,.15,0],[-3,.55,.55,0],[-1.6,.65,.72,.05],[.2,.68,.85,.12],[1.6,.45,.55,.1],[4.6,.08,.12,.2]],white,red);
  fus(m,[[-1.5,.5,.2,.62],[-.7,.62,.3,.78],[.6,.6,.25,.82]],dark);wing(m,.82,-.7,5.5,1.55,1.15,.15,.18,.14,white,red);wing(m,.25,3.6,1.9,.95,.6,.25,0,.08,white,red);fin(m,.25,3.3,1.7,1.3,.6,.8,red);
  for(const s of[-1,1]){m.box(s*1.3,-1.45,.1,.18,.5,.55,dark);m.hexa([[s*.5-.05,-1.1,.25],[s*.5+.05,-1.1,.25],[s*.5+.05,-1.1,.05],[s*.5-.05,-1.1,.05]],[[s*.45-.05,-.4,.25],[s*.45+.05,-.4,.25],[s*.45+.05,-.4,.05],[s*.45-.05,-.4,.05]],gray);m.box(s*.95,-1.25,.15,.9,.08,.14,gray)}m.box(0,-1.45,-2.4,.16,.45,.45,dark);m.box(0,-1.05,-2.4,.08,.6,.08,gray)});
 planeMesh.airliner=make(m=>{fus(m,[[-18,.3,.3,-.2],[-16.5,1.3,1.3,-.1],[-13,2,2,0],[9,2,2,0],[15,1.1,1.2,.5],[19,.25,.35,1]],white,gray);
  fus(m,[[-16.2,1.2,.35,.75],[-14.8,1.75,.45,.95]],dark);for(const s of[-1,1])for(let z=-12;z<9;z+=1.1)m.box(s*1.98,.35,z,.1,.45,.5,dark);
  wing(m,-1.1,-4,18,6.5,1.8,8,1.6,.45,[.8,.82,.86],blue);wing(m,.5,13.5,6.5,3.2,1.2,3.4,.5,.2,[.8,.82,.86]);fin(m,1.5,11,7,5.2,2,4.2,blue);
  for(const s of[-1,1]){const e=new Builder();fus(e,[[-4,.95,.95,0],[-3.6,1.1,1.1,0],[-.5,.9,.9,0],[.3,.45,.45,0]],blue);for(let i=0;i<e.d.length;i+=9){m.d.push(e.d[i]+s*6,e.d[i+1]-2.1,e.d[i+2]+1.0,...e.d.slice(i+3,i+9))}
   m.box(s*3,-3.9,1,.9,.9,1.6,dark);m.box(s*3,-3.1,1,.2,1.6,.2,gray)}m.box(0,-3.9,-12,.6,.8,.8,dark);m.box(0,-3.1,-12,.18,1.6,.18,gray)});
 planeMesh.fighter=make(m=>{fus(m,[[-8,.04,.04,0],[-5.5,.45,.45,0],[-2,.85,.8,0],[3,1,.75,0],[6,.6,.6,0],[6.6,.5,.5,0]],gray,[.7,.72,.76]);
  fus(m,[[-4.6,.2,.1,.5],[-3.2,.45,.45,.75],[-1,.25,.2,.75]],[.15,.25,.35]);wing(m,-.1,-1.5,5,5.2,1.1,3.6,0,.16,gray,red);wing(m,0,4.3,3,2,.7,1.7,0,.1,gray);fin(m,.5,2.8,3.1,3,1.1,2.2,gray);
  fus(m,[[6.6,.38,.38,0],[7,.3,.3,0]],[.95,.45,.1]);for(const s of[-1,1]){m.box(s*1.4,-1.9,1,.3,.65,.65,dark);m.box(s*1.2,-1.3,1,.12,.8,.12,gray)}m.box(0,-1.9,-4,.25,.6,.6,dark);m.box(0,-1.35,-4,.1,.8,.1,gray)});
 const r=new Builder(),n=32;for(let i=0;i<n;i++){const a=i/n*6.2832,c=(i+1)/n*6.2832,p=(t,R,z)=>[Math.cos(t)*R,Math.sin(t)*R,z],col=i%4<2?[1,.75,.1]:[1,.95,.5];r.hexa([p(a,34,2),p(c,34,2),p(c,30,2),p(a,30,2)],[p(a,34,-2),p(c,34,-2),p(c,30,-2),p(a,30,-2)],col)}ringMesh=r.upload(gl);
}
function setEnv(sk,wx){
 env={sky:SKIES[sk],wx:WEATHER[wx]};
 const r=rng(99),d=[],base=wx==='rain'?700:1100;
 for(let i=0;i<env.wx.cloud;i++){const x=r()*24000-12000,z=r()*24000-12000,y=base+r()*450;
  for(let k=0;k<6;k++){const px=x+(r()-.5)*700,py=y+(r()-.3)*110,pz=z+(r()-.5)*700,s=150+r()*220;for(const o of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])d.push(px,py,pz,o[0],o[1],s)}}
 cloudBuf&&gl.deleteBuffer(cloudBuf.b);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);cloudBuf={b,n:d.length/6};
}
function attrs(prog,buf,spec,stride){
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);
 for(const[n,size,off]of spec){const l=prog.a[n];if(l===undefined)continue;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,gl.FLOAT,false,stride*4,off*4)}
}
// 착륙 안내등: 3도보다 높으면 흰색, 낮으면 빨간색이 늘어난다
let papiBuf=null;
function drawPapi(cam,um,h){
 const d=[];
 for(const a of AIRPORTS){const l=rwyLocal(a,cam[0],cam[2]),at=-a.len/2+320,dist=at-l.along;if(dist<50||dist>12000)continue;const ang=Math.atan2(cam[1]-a.elev,dist)*180/Math.PI;
  [2.5,2.83,3.17,3.5].forEach((lim,i)=>{const ac=-(a.wid/2+12+(3-i)*9),white=ang>lim;d.push(a.x+a.dx*at-a.dz*ac,a.elev+1.5,a.z+a.dz*at+a.dx*ac,1,white?1:.12,white?1:.08,26)})}
 if(!d.length)return;papiBuf=papiBuf||gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,papiBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);
 attrs(P.point,papiBuf,[['pos',3,0],['col',3,3],['size',1,6]],7);gl.drawArrays(gl.POINTS,0,d.length/7);
}
const IDENT=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function draw(sc){
 const dpr=Math.min(window.devicePixelRatio||1,sc.quality||1.5),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 gl.viewport(0,0,w,h);
 const s=env.sky,x=env.wx,cam=sc.cam.pos,{r,u,f}=sc.cam,fov=sc.cam.fov,asp=w/h,t=Math.tan(fov/2);
 const sun=V.norm(s.sun),sunc=V.mul(s.sc,1-x.gray*.6),g=(s.hor[0]+s.hor[1]+s.hor[2])/3,fogc=s.hor.map(v=>lerp(v,g*.93,x.gray));
 const vp=M.mul(M.persp(fov,asp,sc.cam.near||2,70000),M.view(r,u,f));
 updateTerrain(cam[0],cam[2]);
 gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.useProgram(P.sky.p);attrs(P.sky,sky,[['pos',2,0]],2);const U=P.sky.u;
 gl.uniform3fv(U.R,V.mul(r,t*asp));gl.uniform3fv(U.U,V.mul(u,t));gl.uniform3fv(U.F,f);gl.uniform3fv(U.top,s.top);gl.uniform3fv(U.hor,s.hor);gl.uniform3fv(U.sun,sun);gl.uniform3fv(U.sunc,sunc);gl.uniform1f(U.night,s.night);gl.uniform1f(U.gray,x.gray);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const common=pr=>{gl.useProgram(pr.p);const u=pr.u;u.vp&&gl.uniformMatrix4fv(u.vp,false,vp);u.cam&&gl.uniform3fv(u.cam,cam);u.fogc&&gl.uniform3fv(u.fogc,fogc);u.fogd&&gl.uniform1f(u.fogd,x.fog);u.sun&&gl.uniform3fv(u.sun,sun);u.sunc&&gl.uniform3fv(u.sunc,sunc);u.amb&&gl.uniform3fv(u.amb,s.amb);u.night&&gl.uniform1f(u.night,s.night);u.gray&&gl.uniform1f(u.gray,x.gray);u.time&&gl.uniform1f(u.time,sc.time%1000);return u};
 let um=common(P.water);gl.uniform3fv(um.hor,s.hor);gl.uniform3fv(um.top,s.top);attrs(P.water,water,[['pos',2,0]],2);
 gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.POLYGON_OFFSET_FILL);
 um=common(P.mesh);
 const mesh=(m,model,detail,emis)=>{if(!m||!m.n)return;gl.uniformMatrix4fv(um.model,false,model||IDENT);gl.uniform1f(um.detail,detail||0);gl.uniform1f(um.emis,emis||0);attrs(P.mesh,m.b,[['pos',3,0],['nor',3,3],['col',3,6]],9);gl.drawArrays(gl.TRIANGLES,0,m.n)};
 for(const lv of levels){mesh(lv.mesh,null,1);if(lv.trees)mesh({b:lv.trees,n:lv.tn})}
 gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-8);mesh(runwayMesh);gl.disable(gl.POLYGON_OFFSET_FILL);
 staticMeshes.forEach(m=>mesh(m,null,-1));
 if(sc.plane)mesh(planeMesh[sc.plane.type],M.model(sc.plane.q,sc.plane.pos));
 if(sc.prop){const pb=new Builder(),a=sc.time*40;for(const k of[0,Math.PI]){const c=Math.cos(a+k),n=Math.sin(a+k);pb.tri([0,0,-3.45],[c*1.25-n*.09,n*1.25+c*.09,-3.45],[c*1.25+n*.09,n*1.25-c*.09,-3.45],[.2,.2,.22])}const m=pb.upload(gl);mesh(m,M.model(sc.plane.q,sc.plane.pos),0,.4);gl.deleteBuffer(m.b)}
 (sc.rings||[]).forEach((g,i)=>{if(!g.done)mesh(ringMesh,M.model(Q.fromEuler(g.hdg,0,0),g.pos),0,i===sc.nextRing?1:.45)});
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 {um=common(P.point);gl.uniform1f(um.scale,h*(s.night||x.gray>.4?1.4:.7));for(const l of[lights.rwy,s.night?lights.town:null]){if(!l)continue;attrs(P.point,l.b,[['pos',3,0],['col',3,3],['size',1,6]],7);gl.drawArrays(gl.POINTS,0,l.n)}
  drawPapi(cam,um,h)}
 um=common(P.cloud);gl.uniform3fv(um.R,r);gl.uniform3fv(um.U,u);gl.uniform2f(um.drift,sc.time*x.wind%24000,0);attrs(P.cloud,cloudBuf.b,[['pos',3,0],['off',2,3],['sz',1,5]],6);gl.drawArrays(gl.TRIANGLES,0,cloudBuf.n);
 gl.depthMask(true);
}
return{init,draw,setEnv,SKIES,WEATHER,get env(){return env},reset(){levels.forEach(l=>{l.key='';l.built=false;l.cx=undefined})}};
})();
