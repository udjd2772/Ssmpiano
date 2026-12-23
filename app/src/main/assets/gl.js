'use strict';
// 수학과 WebGL 도우미
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const Q={
 mul:(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
 norm:q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)},
 rot:(q,v)=>{const[x,y,z,w]=q,t=[2*(y*v[2]-z*v[1]),2*(z*v[0]-x*v[2]),2*(x*v[1]-y*v[0])];return[v[0]+w*t[0]+y*t[2]-z*t[1],v[1]+w*t[1]+z*t[0]-x*t[2],v[2]+w*t[2]+x*t[1]-y*t[0]]},
 inv:q=>[-q[0],-q[1],-q[2],q[3]],
 axis:(a,t)=>{const s=Math.sin(t/2);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(t/2)]},
 // 기수방위(도, 북=0 동=90), 피치, 롤(오른쪽 +) 라디안
 fromEuler:(hdg,pitch,roll)=>Q.mul(Q.mul(Q.axis([0,1,0],-hdg*Math.PI/180),Q.axis([1,0,0],pitch)),Q.axis([0,0,1],-roll)),
 euler:q=>{const f=Q.rot(q,[0,0,-1]),r=Q.rot(q,[1,0,0]),u=Q.rot(q,[0,1,0]);return{hdg:(Math.atan2(f[0],-f[2])*180/Math.PI+360)%360,pitch:Math.asin(Math.max(-1,Math.min(1,f[1]))),roll:Math.atan2(-r[1],u[1])}}
};
const M={
 persp:(fov,asp,n,f)=>{const t=1/Math.tan(fov/2);return[t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]},
 // 카메라 회전만(위치는 셰이더에서 뺌: 먼 거리에서도 떨림 없음)
 view:(r,u,f)=>[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,0,0,0,1],
 mul:(a,b)=>{const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[i*4+j]=a[j]*b[i*4]+a[4+j]*b[i*4+1]+a[8+j]*b[i*4+2]+a[12+j]*b[i*4+3];return o},
 model:(q,p)=>{const x=Q.rot(q,[1,0,0]),y=Q.rot(q,[0,1,0]),z=Q.rot(q,[0,0,1]);return[...x,0,...y,0,...z,0,...p,1]}
};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function compile(gl,vs,fs){
 const p=gl.createProgram();
 for(const[t,src]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,'#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'+fs]]){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)+src);gl.attachShader(p,s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},a={};
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}
 for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const n=gl.getActiveAttrib(p,i).name;a[n]=gl.getAttribLocation(p,n)}
 return{p,u,a};
}
// 정점: 위치3 법선3 색3
class Builder{
 constructor(){this.d=[]}
 v(p,n,c){this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2])}
 tri(a,b,c,col){const n=V.norm(V.cross(V.sub(b,a),V.sub(c,a)));this.v(a,n,col);this.v(b,n,col);this.v(c,n,col)}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 // 8개 꼭짓점 상자: 아래 4(b) 위 4(t), 반시계
 hexa(b,t,col){this.quad(t[0],t[1],t[2],t[3],col);this.quad(b[3],b[2],b[1],b[0],col);for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(b[i],b[j],t[j],t[i],col)}}
 box(x,y,z,w,h,d,col){const c=y0=>[[x-w/2,y0,z+d/2],[x+w/2,y0,z+d/2],[x+w/2,y0,z-d/2],[x-w/2,y0,z-d/2]];this.hexa(c(y),c(y+h),col)}
 upload(gl){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.d),gl.STATIC_DRAW);return{b,n:this.d.length/9}}
}
