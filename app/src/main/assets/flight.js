'use strict';
// 비행 물리. 기체 좌표: x 오른쪽, y 위, -z 앞
const PLANES={
 light:{name:'종달새 C1',desc:'경비행기 · 느리고 안정적. 입문용',mass:1100,S:16.2,T:3600,vref:55,CL0:.28,CLa:4.8,stall:.28,CD0:.032,k:.055,flapCL:.55,flapCD:.05,gearCD:0,gear:1.7,retract:false,prop:true,roll:1.7,pitch:1.1,yaw:.6,vr:30,vapp:36,cruise:58,crash:4.5,eye:[0,.75,-.4],chase:17,sound:'prop'},
 airliner:{name:'한누리 200',desc:'중형 여객기 · 무겁고 관성이 큼',mass:62000,S:125,T:220000,vref:140,CL0:.22,CLa:5.2,stall:.27,CD0:.022,k:.045,flapCL:.9,flapCD:.07,gearCD:.02,gear:4.3,retract:true,roll:.6,pitch:.45,yaw:.25,vr:72,vapp:74,cruise:200,crash:3.8,eye:[0,1.4,-16],chase:65,sound:'jet'},
 fighter:{name:'송골매 F7',desc:'제트 전투기 · 빠르고 민첩함',mass:11000,S:30,T:115000,vref:180,CL0:.08,CLa:4.2,stall:.42,CD0:.021,k:.11,flapCL:.5,flapCD:.05,gearCD:.02,gear:2.2,retract:true,ab:true,roll:3.4,pitch:1.7,yaw:.6,vr:72,vapp:80,cruise:250,crash:5,eye:[0,1.05,-3.6],chase:27,sound:'jet'}
};
class Flight{
 constructor(type){this.type=type;this.d=PLANES[type];this.pos=[0,100,0];this.vel=[0,0,0];this.q=[0,0,0,1];this.w=[0,0,0];this.throttle=0;this.flaps=0;this.gearDown=true;this.gearAnim=1;this.brake=false;this.spoiler=false;this.onGround=true;this.crashed=null;this.fuel=100;this.engineOk=true;this.assist=true;this.events=[];this.ap={on:false,hdg:0,alt:0,spd:0};this.alpha=0;this.g=1;this.stalled=false;this.time=0}
 place(x,y,z,hdg,speed,ground){
  this.q=Q.fromEuler(hdg,0,0);this.pos=[x,y,z];this.vel=Q.rot(this.q,[0,0,-speed]);this.onGround=ground;this.w=[0,0,0];
 }
 rho(){return 1.225*Math.exp(-Math.max(0,this.pos[1])/9000)}
 // input: pitch(당김 +), roll(오른쪽 +), yaw(오른쪽 +)
 step(dt,input,wind){
  if(this.crashed)return;this.time+=dt;
  const d=this.d,rel=this.onGround?this.vel.slice():V.sub(this.vel,wind),V0=V.len(rel),b=Q.rot(Q.inv(this.q),rel),u=-b[2];
  const e=Q.euler(this.q);
  if(this.ap.on&&!this.onGround)input=this.autopilot(input,e);
  this.alpha=V0>3?Math.atan2(-b[1],Math.max(u,.1)):0;
  const beta=V0>3?Math.atan2(b[0],Math.max(u,.1)):0,q=.5*this.rho()*V0*V0;
  this.gearAnim=clamp(this.gearAnim+(this.gearDown?1:-1)*dt/2.5,0,1);
  // 양력계수: 실속각을 넘으면 급감
  const fl=this.flaps/2,al=this.alpha,as=d.stall;
  let CL=d.CL0+d.CLa*al+d.flapCL*fl;
  const over=Math.max(0,Math.abs(al)-as);
  if(over>0){const peak=d.CL0*1+d.CLa*as*Math.sign(al)+d.flapCL*fl;CL=peak*Math.max(.35,1-over*3.2)}
  if(Math.abs(al)>1.2)CL*=.3;
  this.stalled=!this.onGround&&over>0&&V0>8;
  if(this.spoiler)CL*=this.onGround?.3:.75;
  const CD=d.CD0+d.k*CL*CL+d.flapCD*fl+d.gearCD*this.gearAnim+(this.spoiler?.05:0)+Math.sin(Math.min(Math.abs(al),1.5))**2*.6*(over>0?1:0)+Math.abs(beta)*.08;
  // 힘(기체 좌표)
  const vd=V0>1?V.mul(b,1/V0):[0,0,-1],lift=V.norm(V.cross([1,0,0],vd));
  let F=V.add(V.mul(lift,q*d.S*CL),V.mul(vd,-q*d.S*CD));
  F[0]+=-q*d.S*beta*.9;
  let thr=this.engineOk&&this.fuel>0?this.throttle*d.T*Math.pow(this.rho()/1.225,.7):0;
  if(d.ab&&this.throttle>.95)thr*=1.25;
  if(d.prop)thr*=clamp(1.15-V0/130,0,1);
  F[2]-=thr;
  this.fuel=Math.max(0,this.fuel-this.throttle*dt*(d.ab&&this.throttle>.95?.12:.035));
  const acc=V.mul(Q.rot(this.q,F),1/d.mass);
  this.g=this.onGround?1:Q.rot(Q.inv(this.q),acc)[1]/9.81;
  acc[1]-=9.81;
  this.vel=V.add(this.vel,V.mul(acc,dt));
  // 회전
  const eff=clamp(q/(.5*1.225*d.vref*d.vref),0,1.25),w=this.w;
  let tp,tr,ty;
  if(this.assist&&!this.onGround){
   // 보조 조종: 스틱 = 목표 뱅크와 상승각, 손을 놓으면 수평
   const fast=clamp(V0/d.vr,0,1),bankT=input.roll*1.05,pitchT=input.pitch*(input.pitch>0?.42:.32)+.015;
   tr=clamp((bankT-e.roll)*2.2,-d.roll,d.roll)*fast;
   const climbRate=clamp((pitchT-e.pitch)*1.6,-d.pitch*.6,d.pitch*.6);
   const turn=V0>10?9.81*Math.tan(clamp(e.roll,-1.1,1.1))/V0:0;
   tp=climbRate*fast+turn*Math.sin(clamp(e.roll,-1.1,1.1));
   if(this.stalled||V0<d.vr*.8)tp=Math.min(tp,-.25);
   ty=-input.yaw*d.yaw*.6-turn*Math.cos(e.roll)-beta*2;
   if(Math.abs(e.pitch)>1.2){tr=0;tp=-Math.sign(e.pitch)*d.pitch*.6}
   const k=Math.min(1,dt*(2+4*eff));
   w[0]+=(tp*Math.min(1,eff*2.5)-w[0])*k;w[1]+=(ty*fast-w[1])*k;w[2]+=(-tr*Math.min(1,eff*2.5)-w[2])*k;
  }else{
   tp=input.pitch*d.pitch*eff-(al-.02)*2.2*Math.min(1,eff*2);
   if(this.g>8)tp=Math.min(tp,0);
   tr=input.roll*d.roll*eff;
   ty=-input.yaw*d.yaw*eff-beta*2.4*Math.min(1,eff*2);
   const k=Math.min(1,dt*4);
   w[0]+=(tp-w[0])*k;w[1]+=(ty-w[1])*k;w[2]+=(-tr+beta*.3*eff-w[2])*k;
  }
  if(this.stalled){w[0]-=dt*.7;w[2]+=Math.sin(this.time*5)*dt*.6}
  const wl=V.len(w);if(wl>1e-6)this.q=Q.norm(Q.mul(this.q,Q.axis(V.mul(w,1/wl),wl*dt)));
  this.pos=V.add(this.pos,V.mul(this.vel,dt));
  this.ground(dt,input);
 }
 ground(dt,input){
  const d=this.d,[x,y,z]=this.pos,h=height(x,z),surf=Math.max(0,h),gearH=this.gearAnim>.9?d.gear:d.gear*.45,agl=y-surf-gearH;
  // 건물·관제탑 근처의 단순 충돌은 지형 충돌로 처리
  if(agl>0){if(this.onGround&&(agl>.3||this.vel[1]>.6)){this.onGround=false;this.events.push('liftoff')}if(!this.onGround)return}
  const e=Q.euler(this.q),vs=this.vel[1],hs=Math.hypot(this.vel[0],this.vel[2]),rw=onRunway(x,z);
  if(!this.onGround){
   let why=null;
   if(h<0)why='바다에 추락했습니다';
   else if(vs<-d.crash*1.6)why=`강하율이 너무 큽니다 (${Math.round(-vs*197)} ft/min)`;
   else if(Math.abs(e.roll)>.3)why='날개가 지면에 닿았습니다';
   else if(e.pitch<-.12)why='기수부터 충돌했습니다';
   else if(e.pitch>.36)why='꼬리가 지면에 닿았습니다';
   else if(this.gearAnim<.9)why='착륙 장치를 내리지 않았습니다';
   else if(!rw&&(this.type!=='light'||hs>50||Math.hypot(height(x+15,z)-h,height(x,z+15)-h)>4))why='지형에 충돌했습니다';
   if(why){this.crash(why);return}
   const f=Q.rot(this.q,[0,0,-1]),track=Math.abs(((Math.atan2(this.vel[0],-this.vel[2])-Math.atan2(f[0],-f[2]))*180/Math.PI+540)%360-180);
   if(track>25&&hs>15){this.crash('옆으로 미끄러지며 접지해 착륙 장치가 부러졌습니다');return}
   this.events.push({type:'touchdown',vs:-vs,speed:hs,rw,x,z,hard:vs<-d.crash});
   this.onGround=true;
  }
  if(h<0){this.crash('바다에 빠졌습니다');return}
  if(!rw&&hs>(this.type==='light'?45:25)){this.crash('활주로를 벗어나 고속으로 달렸습니다');return}
  this.pos[1]=surf+gearH;if(this.vel[1]<0)this.vel[1]=0;
  // 구름 저항·제동·옆 미끄럼 방지
  let hdg=e.hdg;
  const steer=clamp(input.yaw+input.roll*(this.assist?1:0),-1,1);
  const rate=clamp(hs/8,0,1)*clamp(1-hs/120,.12,1)*(this.type==='airliner'?16:26);
  hdg+=steer*rate*dt;
  const r=hdg*Math.PI/180,fx=Math.sin(r),fz=-Math.cos(r);
  let along=this.vel[0]*fx+this.vel[2]*fz,side=-this.vel[0]*fz+this.vel[2]*fx;
  const mu=(rw?.02:.07)+(this.brake?(Render.env.wx.rain?.25:.38):0);
  along=Math.abs(along)<mu*9.81*dt?0:along-Math.sign(along)*mu*9.81*dt;
  side*=Math.max(0,1-dt*6);
  this.vel[0]=fx*along-fz*side;this.vel[2]=fz*along+fx*side;
  // 지상 자세: 속도가 충분해야 기수를 들 수 있다
  const can=clamp((along/d.vr-.75)*4,0,1);
  let pitch=e.pitch+(input.pitch>0?input.pitch*can*d.pitch*.45:-.2)*dt;
  pitch=clamp(pitch,0,.22);
  this.q=Q.fromEuler(hdg,pitch,e.roll*Math.max(0,1-dt*8));
  this.w=[0,0,0];
 }
 crash(why){this.crashed=why;this.vel=[0,0,0];this.events.push('crash')}
 autopilot(input,e){
  const ap=this.ap,V0=V.len(this.vel);
  const dh=((ap.hdg-e.hdg+540)%360)-180,bank=clamp(dh*.025,-.45,.45);
  const vsT=clamp((ap.alt-this.pos[1])*.12,-12,this.type==='light'?4:15),pitchT=clamp(Math.asin(clamp(vsT/Math.max(V0,20),-.3,.3))+this.alpha,-.2,.25);
  this.throttle=clamp(this.throttle+(ap.spd-V0)*.002+(V0<ap.spd*.85?.004:0),0,.95);
  return{roll:clamp(bank/1.05,-1,1),pitch:clamp((pitchT-.015)/(pitchT>.015?.42:.32),-1,1),yaw:0};
 }
}
