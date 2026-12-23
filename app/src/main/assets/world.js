'use strict';
// 가상의 「하늘 군도」: 지형 함수와 공항
const AIRPORTS=[
 {id:'HNL',name:'한누리 국제',x:0,z:0,hdg:360,len:3200,wid:55,elev:12,city:260},
 {id:'BRM',name:'바람섬',x:9000,z:-7000,hdg:60,len:1400,wid:36,elev:35,city:50},
 {id:'SLB',name:'설봉 고원',x:-11000,z:-11000,hdg:130,len:1800,wid:40,elev:420,city:40},
 {id:'NSM',name:'남쪽항',x:5000,z:13000,hdg:270,len:2400,wid:45,elev:8,city:150},
 {id:'DSM',name:'등대섬',x:-13000,z:8000,hdg:20,len:900,wid:28,elev:20,city:14}
];
AIRPORTS.forEach(a=>{const r=a.hdg*Math.PI/180;a.dx=Math.sin(r);a.dz=-Math.cos(r)});
function hash2(x,z){let h=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),fx=x-i,fz=z-j,u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);return lerp(lerp(hash2(i,j),hash2(i+1,j),u),lerp(hash2(i,j+1),hash2(i+1,j+1),u),v)}
function fbm(x,z,o){let s=0,a=.5,f=1;for(let k=0;k<o;k++){s+=a*noise(x*f+k*17.3,z*f-k*9.1);f*=2.07;a*=.5}return s}
// 활주로 좌표: along(착륙 방향 거리), across(오른쪽 +)
function rwyLocal(a,x,z){const ex=x-a.x,ez=z-a.z;return{along:ex*a.dx+ez*a.dz,across:-ex*a.dz+ez*a.dx}}
function rawHeight(x,z){
 const land=fbm(x/7000+3.1,z/7000+1.7,4);
 let h=(land-.47)*520;
 if(h>0){const m=smooth(.5,.72,fbm(x/11000-5,z/11000+8,3));h=h*.45+m*Math.pow(1-Math.abs(fbm(x/2600,z/2600,5)*2-1),2.2)*1100*smooth(0,60,h)}
 h+=(fbm(x/420,z/420,3)-.5)*22;
 return h;
}
function height(x,z){
 let h=rawHeight(x,z);
 for(const a of AIRPORTS){
  if(Math.abs(x-a.x)>6500||Math.abs(z-a.z)>6500)continue;
  const l=rwyLocal(a,x,z),da=Math.max(0,Math.abs(l.along)-a.len/2-250),dc=Math.max(0,Math.abs(l.across)-520),d=Math.hypot(da,dc);
  // 평지
  h=lerp(a.elev,h,smooth(0,1300,d));
  // 진입로의 장애물 제거(3도 활공각 아래로)
  const out=Math.abs(l.along)-a.len/2,side=Math.abs(l.across);
  if(out>0&&out<6000&&side<900){const lim=a.elev+Math.max(0,out-200)*.022;if(h>lim)h=lerp(h,lim,1-smooth(400,900,side))}
 }
 return h;
}
const groundAt=(x,z)=>Math.max(0,height(x,z));
function onRunway(x,z){for(const a of AIRPORTS){const l=rwyLocal(a,x,z);if(Math.abs(l.along)<=a.len/2+60&&Math.abs(l.across)<=a.wid/2+4)return a}return null}
function nearAirport(x,z){let best=null,bd=1e12;for(const a of AIRPORTS){const d=Math.hypot(x-a.x,z-a.z);if(d<bd){bd=d;best=a}}return{a:best,d:bd}}
function terrainColor(x,z,h,slope){
 const n=noise(x/90,z/90)*.09-.045,f=noise(x/600,z/600);let c;
 if(h<2.5)c=[.80,.73,.52];
 else if(h<230){c=f<.42?[.36,.52,.22]:f<.62?[.45,.58,.25]:[.58,.56,.30];if(h<90&&noise(x/230+9,z/230)>.63)c=[.66,.58,.28]}
 else if(h<520)c=[.30,.40,.21];else if(h<720)c=[.44,.38,.30];else c=[.93,.95,.98];
 if(slope>.55&&h>3&&h<760)c=[.46,.41,.35];
 return[c[0]+n,c[1]+n,c[2]+n];
}
