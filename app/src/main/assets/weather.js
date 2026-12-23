'use strict';
// 기상 모델: 구름, 시정, 바람(고도별·돌풍·난류·산악풍·열상승), 강수, 뇌우, 착빙
const NOISE=new Uint8Array(256*256*4);
{const r=rng(1234),a=new Uint8Array(65536);for(let i=0;i<65536;i++)a[i]=r()*256;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=(y*256+x)*4;NOISE[i]=a[y*256+x];NOISE[i+1]=a[((y-17)&255)*256+((x-37)&255)];NOISE[i+2]=a[((y+91)&255)*256+((x+53)&255)];NOISE[i+3]=255}}
// 셰이더의 noise3과 같은 값
function noise3(x,y,z){const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);let fx=x-ix,fy=y-iy,fz=z-iz;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);fz=fz*fz*(3-2*fz);
 const px=ix+37*iz,py=iy+17*iz,t=(a,b,c)=>NOISE[(((b&255)*256+(a&255))*4)+c]/255,s=c=>lerp(lerp(t(px,py,c),t(px+1,py,c),fx),lerp(t(px,py+1,c),t(px+1,py+1,c),fx),fy);return lerp(s(1),s(0),fz)}
const WX={
 clear:{name:'맑음',cover:.08,base:1400,top:2000,dens:.8,vis:45000,wind:3,gust:1,turb:.08,precip:0,snow:0,temp:21,qnh:1020,storm:0,cross:20,thermal:1},
 fair:{name:'구름 조금',cover:.42,base:1100,top:2300,dens:1,vis:32000,wind:5,gust:2,turb:.22,precip:0,snow:0,temp:19,qnh:1016,storm:0,cross:35,thermal:1},
 cloudy:{name:'흐림',cover:.72,base:900,top:2100,dens:.9,vis:18000,wind:7,gust:3,turb:.3,precip:0,snow:0,temp:14,qnh:1009,storm:0,cross:40,thermal:.2},
 fog:{name:'안개',cover:.55,base:500,top:900,dens:.6,vis:1600,wind:1,gust:0,turb:0,precip:0,snow:0,temp:9,qnh:1022,storm:0,cross:0,thermal:0},
 rain:{name:'비',cover:.86,base:650,top:2600,dens:1.3,vis:8000,wind:9,gust:4,turb:.45,precip:.65,snow:0,temp:13,qnh:1003,storm:0,cross:35,thermal:0},
 storm:{name:'뇌우',cover:.8,base:700,top:5200,dens:1.8,vis:5500,wind:14,gust:10,turb:1,precip:1,snow:0,temp:17,qnh:992,storm:1,cross:55,thermal:0},
 snow:{name:'눈',cover:.84,base:700,top:2200,dens:.9,vis:3800,wind:5,gust:2,turb:.25,precip:.7,snow:1,temp:-6,qnh:1011,storm:0,cross:25,thermal:0},
 windy:{name:'강풍',cover:.3,base:1300,top:2200,dens:1,vis:30000,wind:15,gust:8,turb:.8,precip:0,snow:0,temp:11,qnh:998,storm:0,cross:60,thermal:0},
 dynamic:{name:'변화하는 날씨'}
};
const Weather={
 w:{...WX.clear},key:'clear',t:0,dir:0,from:null,to:null,mix:0,wet:0,snowCover:0,flash:0,bolt:null,nextBolt:6,
 set(key,rwyHdg){
  if(!WX[key])key='fair';this.key=key;this.t=0;const p=key==='dynamic'?WX.fair:WX[key];this.w={...p};this.dir=(rwyHdg+p.cross)%360;this.rwy=rwyHdg;this.from=this.to=null;
  this.wet=p.precip&&!p.snow?1:0;this.snowCover=p.snow?.85:0;this.flash=0;this.bolt=null;
 },
 update(dt,cam){
  this.t+=dt;const w=this.w;
  if(this.key==='dynamic'){
   if(!this.to||this.mix>=1){const seq=['fair','cloudy','rain','storm','cloudy','fair','clear','windy'];this.i=((this.i??-1)+1)%seq.length;this.from={...w};this.to=WX[seq[this.i]];this.mix=0}
   this.mix+=dt/100;const k=smooth(0,1,this.mix);for(const f in this.to)if(typeof this.to[f]==='number')w[f]=lerp(this.from[f],this.to[f],k);
   w.name='변화 중: '+this.to.name;this.dir=(this.rwy+w.cross+360)%360;
  }
  this.wet=clamp(this.wet+dt*(w.precip>.1&&!w.snow?.05:-.008),0,1);this.snowCover=clamp(this.snowCover+dt*(w.precip>.1&&w.snow>.5?.01:w.temp>2?-.01:0),0,1);
  this.flash=Math.max(0,this.flash-dt*4);
  if(this.bolt&&(this.bolt.life-=dt)<=0)this.bolt=null;
  if(w.storm>.5&&cam){this.nextBolt-=dt;if(this.nextBolt<0){this.nextBolt=3+Math.random()*9;const a=Math.random()*6.28,d=700+Math.random()*7000,x=cam[0]+Math.cos(a)*d,z=cam[2]+Math.sin(a)*d,pts=[];let px=x,pz=z,y=w.base+100;const g=groundAt(x,z);
     while(y>g){pts.push([px,y,pz]);y-=60+Math.random()*60;px+=(Math.random()-.5)*90;pz+=(Math.random()-.5)*90}pts.push([px,g,pz]);this.bolt={pts,life:.28};this.flash=1;Sound.thunder(d)}}
 },
 // 바람(불어 가는 방향, m/s). agl: 지면 위 높이
 wind(p,agl){
  const w=this.w,t=this.t,alt=Math.max(0,p[1]);
  const prof=clamp(Math.log(1+Math.max(agl,2))/Math.log(300),.3,1)*(1+alt/4000),veer=this.dir+clamp(alt/1500,0,1)*20;
  const n=(a,b)=>noise3(a,b,.5)*2-1,gust=Math.max(0,n(t*.23,3.1)+n(t*.71,9.7)*.5)*w.gust,sp=w.wind*prof+gust,r=veer*Math.PI/180;
  let x=-Math.sin(r)*sp,y=0,z=Math.cos(r)*sp;
  // 난류
  const tb=w.turb*(agl<4?0:1)*(1+(this.cloudAt(p)>.05?1.2:0))*3.2;
  x+=n(t*1.3,p[0]*.004)*tb;y+=n(t*1.9,p[2]*.004+20)*tb*.8*clamp(agl/60,0,1);z+=n(t*1.1,p[1]*.006+40)*tb;
  // 산악풍: 오르막에서 상승기류
  if(agl<600&&sp>2){const gx=(height(p[0]+60,p[2])-height(p[0]-60,p[2]))/120,gz=(height(p[0],p[2]+60)-height(p[0],p[2]-60))/120;y+=clamp((x*gx+z*gz),-6,6)*(1-agl/600)}
  // 열상승기류(글라이더)
  y+=this.thermal(p,agl);
  // 뇌우 하강기류
  if(w.storm>.5&&alt<w.base+400){const c=noise3((p[0]+t*9)/2600,p[2]/2600,7.5);if(c>.68)y-=(c-.68)*38*clamp(agl/150,0,1)}
  return[x,y,z];
 },
 thermal(p,agl){
  const w=this.w;if(!w.thermal||agl<60||p[1]>w.base)return 0;
  const S=1400,i=Math.floor(p[0]/S),j=Math.floor(p[2]/S);if(hash2(i*7+3,j*5-1)<.45)return 0;
  const cx=(i+.25+hash2(i,j)*.5)*S,cz=(j+.25+hash2(j,i)*.5)*S;if(height(cx,cz)<3)return 0;
  const d=Math.hypot(p[0]-cx,p[2]-cz);return d<260?(1-(d/260)**2)*5.5*w.thermal*smooth(60,250,agl):0;
 },
 // 이 위치의 구름 밀도(0이면 구름 밖)
 cloudAt(p){
  const w=this.w,h=(p[1]-w.base)/(w.top-w.base);if(h<0||h>1||w.cover<.02)return 0;
  const x=(p[0]+this.t*w.wind*.8)/900,y=p[1]/600,z=p[2]/900;
  const n=noise3(x*.5,y*.5,z*.5)*.55+noise3(x*1.7,y*1.7,z*1.7)*.3+noise3(x*4.5,y*4.5,z*4.5)*.15;
  return clamp((n-(1-w.cover*.82-.1))*3.2,0,1)*smooth(0,.12,h)*smooth(1,.45,h);
 },
 visibility(p){return this.cloudAt(p)>.05?220:this.w.vis},
 metar(){const w=this.w,kt=Math.round(w.wind*1.944),g=Math.round((w.wind+w.gust)*1.944),vis=w.vis>=10000?'9999':String(Math.round(w.vis/100)*100).padStart(4,'0');
  const sky=w.cover<.15?'FEW':w.cover<.45?'SCT':w.cover<.75?'BKN':'OVC',wx=w.storm>.5?'+TSRA ':w.snow>.5?'SN ':w.precip>.2?'RA ':w.vis<3000?'FG ':'';
  return`${String(Math.round(this.dir/10)*10||360).padStart(3,'0')}${String(kt).padStart(2,'0')}${w.gust>2?'G'+g:''}KT ${vis} ${wx}${sky}${String(Math.round(w.base*3.281/100)).padStart(3,'0')}${w.storm>.5?'CB':''} ${w.temp<0?'M':''}${String(Math.abs(Math.round(w.temp))).padStart(2,'0')}°C Q${Math.round(w.qnh)}`}
};
