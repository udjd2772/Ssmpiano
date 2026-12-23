'use strict';
// 비행 물리. 기체 좌표: x 오른쪽, y 위, -z 앞
class Flight{
 constructor(type){this.type=type;this.d=PLANES[type];Object.assign(this,{pos:[0,100,0],vel:[0,0,0],q:[0,0,0,1],w:[0,0,0],throttle:0,n1:0,engine:1,starting:0,flaps:0,gearDown:true,gearAnim:1,brake:false,spoiler:false,reverse:false,trim:0,onGround:true,crashed:null,fuel:100,engineOk:true,assist:true,events:[],alpha:0,beta:0,g:1,stalled:false,time:0,ice:0,antiice:false,jam:false,stress:0,mach:0,wind:[0,0,0],tas:0,agl:0});
  this.ap={on:false,appr:false,hdg:0,alt:0,spd:0,integ:0}}
 get heli(){return this.d.eng==='heli'}
 place(x,y,z,hdg,speed,ground){this.q=Q.fromEuler(hdg,0,0);this.pos=[x,y,z];this.vel=Q.rot(this.q,[0,0,-speed]);this.onGround=ground;this.w=[0,0,0]}
 rho(){return 1.225*Math.exp(-Math.max(0,this.pos[1])/9000)}
 surface(){const h=height(this.pos[0],this.pos[2]);return Math.max(0,h)}
 startEngine(){if(this.engine||this.starting||this.d.eng==='none'||this.fuel<=0)return;this.starting=.001;this.events.push('start')}
 // input: pitch(당김 +), roll(오른쪽 +), yaw(오른쪽 +)
 step(dt,input,wind){
  if(this.crashed)return;this.time+=dt;const d=this.d;this.wind=wind;
  if(this.starting){this.starting+=dt;if(this.starting>({piston:2.5,turboprop:5,fan:7,jet:6,heli:6}[d.eng])){this.starting=0;this.engine=1;this.events.push('started')}}
  const rel=V.sub(this.vel,this.onGround&&V.len(this.vel)<1?V.mul(wind,.3):wind),V0=V.len(rel),b=Q.rot(Q.inv(this.q),rel),u=-b[2],e=Q.euler(this.q);
  this.tas=V0;this.mach=V0/Math.max(295,340-this.pos[1]*.004);this.agl=this.pos[1]-this.surface()-d.gear;
  if(this.ap.on&&!this.onGround)input=this.autopilot(input,e,dt);
  const running=this.engine&&this.engineOk&&this.fuel>0&&d.eng!=='none';
  const want=running?Math.max(this.throttle,d.eng==='heli'?0:.04):0;
  this.n1+=clamp(want-this.n1,-d.spool*dt,d.spool*dt*(d.eng==='fan'?.4+this.n1:1));
  if(running)this.fuel=Math.max(0,this.fuel-(.012+this.n1*(d.ab&&this.throttle>.95?.14:.03))*dt);
  this.gearAnim=clamp(this.gearAnim+(this.gearDown?1:-1)*dt/(d.mass>30000?6:3),0,1);
  // 착빙
  const wx=Weather.w,icing=wx.temp<3&&Weather.cloudAt(this.pos)>.05;
  this.ice=clamp(this.ice+dt*(this.antiice?-.05:icing?.008:wx.temp>3?-.02:-.001),0,1);
  if(this.heli){this.stepHeli(dt,input,rel,e,running);return}
  this.alpha=V0>3?Math.atan2(-b[1],Math.max(u,.1)):0;
  const beta=this.beta=V0>3?Math.atan2(b[0],Math.max(u,.1)):0,q=.5*this.rho()*V0*V0;
  const nf=d.flap[2],fl=nf?this.flaps/nf:0,al=this.alpha,as=d.cl[2]*(1-this.ice*.3),CLa=d.cl[1];
  let CL=d.cl[0]+CLa*al+d.flap[0]*fl;const over=Math.max(0,Math.abs(al)-as);
  if(over>0){const peak=d.cl[0]+CLa*as*Math.sign(al)+d.flap[0]*fl;CL=peak*Math.max(.35,1-over*3)}
  if(Math.abs(al)>1.2)CL*=.3;
  CL*=1-this.ice*.25;
  this.stalled=!this.onGround&&over>0&&V0>6;
  if(this.spoiler)CL*=this.onGround?.3:.75;
  // 지면 효과
  const span=(d.m.wing?d.m.wing.span:5)*2,ge=clamp(1-this.agl/span,0,1);CL*=1+ge*ge*.12;
  const wave=this.mach>.85?(d.eng==='jet'?.018:.09)*smooth(.85,1.05,this.mach)*(d.vne>400?.6:1):0;
  const CD=d.cd[0]*(1+this.ice*.8)+d.cd[1]*CL*CL*(1-ge*ge*.5)+d.flap[1]*fl+(d.retract?.022*this.gearAnim:0)+(this.spoiler?.055:0)+(over>0?Math.sin(Math.min(Math.abs(al),1.5))**2*.6:0)+Math.abs(beta)*.09+wave;
  const vd=V0>1?V.mul(b,1/V0):[0,0,-1],lift=V.norm(V.cross([1,0,0],vd));
  let F=V.add(V.mul(lift,q*d.S*CL),V.mul(vd,-q*d.S*CD));F[0]+=-q*d.S*beta*.9;
  let thr=d.T*this.n1*(running?1:0)*Math.pow(this.rho()/1.225,d.eng==='jet'?.55:.7);
  if(d.ab&&this.n1>.95)thr*=1.3;
  if(d.eng==='piston'||d.eng==='turboprop')thr*=clamp(1.12-V0/d.vmax,0,1);
  if(d.eng==='jet')thr*=1+clamp(this.mach-.5,0,1.5)*.5;
  if(this.reverse&&this.onGround)thr*=-.45;
  F[2]-=thr;
  const acc=V.mul(Q.rot(this.q,F),1/d.mass);
  this.g=this.onGround?1:Q.rot(Q.inv(this.q),acc)[1]/9.81;
  acc[1]-=9.81;this.vel=V.add(this.vel,V.mul(acc,dt));
  // 회전
  const eff=clamp(q/(.5*1.225*d.vref*d.vref),0,1.25)*(1-this.ice*.2),w=this.w,[rr,rp,ry]=d.rates;let tp,tr,ty;
  const torque=(d.eng==='piston'&&d.mass>700)?this.n1*clamp(1-V0/(d.vr*2.5),0,1):0;
  if(this.assist&&!this.onGround){
   // 보조 조종: 스틱 = 목표 뱅크와 상승각, 손을 놓으면 수평
   const fast=clamp(V0/d.vr,0,1),hard=d.gmax>=8,bankT=input.roll*(hard?1.35:1.05),pitchT=input.pitch*(input.pitch>0?(hard?.75:.42):(hard?.6:.32))+.015+this.trim*.12;
   tr=clamp((bankT-e.roll)*2.2,-rr,rr)*fast;
   const climb=clamp((pitchT-e.pitch)*1.6,-rp*.6,rp*.6),turn=V0>10?9.81*Math.tan(clamp(e.roll,-1.1,1.1))/V0:0;
   tp=climb*fast+turn*Math.sin(clamp(e.roll,-1.1,1.1));
   if(this.stalled||V0<d.vr*.8)tp=Math.min(tp,-.25);
   ty=-input.yaw*ry*.6-turn*Math.cos(e.roll)-beta*2;
   if(Math.abs(e.pitch)>1.25){tr=0;tp=-Math.sign(e.pitch)*rp*.6}
   const k=Math.min(1,dt*(2+4*eff));w[0]+=(tp*Math.min(1,eff*2.5)-w[0])*k;w[1]+=(ty*fast-w[1])*k;w[2]+=(-tr*Math.min(1,eff*2.5)-w[2])*k;
  }else{
   // 실제 조종: 조종면 → 각속도. 트림이 균형 받음각을 정한다
   tp=input.pitch*rp*eff-(al-(.025+this.trim*.16))*2.2*Math.min(1,eff*2);
   if(this.g>d.gmax)tp=Math.min(tp,0);
   tr=input.roll*rr*eff;
   ty=-input.yaw*ry*eff-beta*2.4*Math.min(1,eff*2)+input.roll*.07*eff+torque*.05;
   const k=Math.min(1,dt*(d.mass>50000?1.8:4));w[0]+=(tp-w[0])*k;w[1]+=(ty-w[1])*k;w[2]+=(-tr+beta*.3*eff+torque*.04-w[2])*k;
   // 스핀: 실속 상태에서 러더를 차면 회전
   if(this.stalled&&Math.abs(input.yaw)>.4){w[1]-=input.yaw*dt*2.4;w[2]-=input.yaw*dt*3}
  }
  if(this.stalled){w[0]-=dt*.7;w[2]+=Math.sin(this.time*5)*dt*.6}
  if(V0>10){const t=Weather.w.turb*dt*.5*clamp(80000/(d.mass+20000),.3,2);w[0]+=(noise3(this.time*3,1,2)-.5)*t;w[2]+=(noise3(this.time*3,5,9)-.5)*t*2}
  this.integrate(dt);
  this.limits(dt,V0);
  this.ground(dt,input);
 }
 integrate(dt){const wl=V.len(this.w);if(wl>1e-6)this.q=Q.norm(Q.mul(this.q,Q.axis(V.mul(this.w,1/wl),wl*dt)));this.pos=V.add(this.pos,V.mul(this.vel,dt))}
 // 운용 한계: 과속·과하중
 limits(dt,V0){
  const d=this.d,ias=V0*Math.sqrt(this.rho()/1.225);if(this.onGround)return;
  if(this.flaps&&ias>d.vfe*1.25&&!this.jam){this.stress+=dt;if(this.stress>4){this.jam=true;this.events.push('flapdamage')}}else this.stress=Math.max(0,this.stress-dt);
  if(!this.assist){if(ias>d.vne*1.12)this.crash('한계 속도를 넘어 기체가 분해되었습니다');else if(this.g>d.gmax*1.35||this.g<-d.gmax*.7)this.crash('과도한 하중으로 날개가 부러졌습니다')}
  else if(ias>d.vne){const k=1-Math.min(.5,(ias-d.vne)*.004)*dt*4;this.vel=V.mul(this.vel,k)}
 }
 stepHeli(dt,input,rel,e,running){
  const d=this.d,w=this.w,[rr,rp,ry]=d.rates,m=d.mass,up=Q.rot(this.q,[0,1,0]),pw=running?clamp(this.starting?0:1,0,1):0;
  this.rpm=clamp((this.rpm??(this.engine?1:0))+(running?dt*.2:-dt*.12),0,1);
  const ge=1+clamp(1-this.agl/8,0,1)*.12;let lift;
  if(this.assist){
   const vsT=(this.throttle-.5)*16;lift=clamp((9.81+(vsT-this.vel[1])*2.2)/Math.max(up[1],.4),0,19)*m;
   if(this.onGround&&this.throttle<.52)lift=0;
   const pT=input.pitch*.3,rT=input.roll*.45;w[0]+=(clamp((pT-e.pitch)*2.5,-rp,rp)-w[0])*Math.min(1,dt*5);w[2]+=(-clamp((rT-e.roll)*2.5,-rr,rr)-w[2])*Math.min(1,dt*5);
  }else{
   lift=this.throttle*2*m*9.81*ge*Math.pow(this.rho()/1.225,.8);
   w[0]+=(input.pitch*rp+(noise3(this.time,2,3)-.5)*.15-w[0])*Math.min(1,dt*2.5);w[2]+=(-input.roll*rr+(noise3(this.time,7,1)-.5)*.15-w[2])*Math.min(1,dt*2.5);
  }
  const spd=Math.hypot(rel[0],rel[2]);
  let ty=-input.yaw*ry;if(!this.assist&&!this.onGround)ty+=(this.throttle-.5)*.5*clamp(1-spd/30,0,1);
  if(this.assist&&spd>15&&!input.yaw)ty-=9.81*Math.tan(clamp(e.roll,-.8,.8))/Math.max(spd,15);
  w[1]+=(ty-w[1])*Math.min(1,dt*3);
  lift*=this.rpm*this.rpm;
  const b=Q.rot(Q.inv(this.q),rel),drag=[-b[0]*Math.abs(b[0])*1.2-b[0]*18,-b[1]*Math.abs(b[1])*4-b[1]*25,-b[2]*Math.abs(b[2])*.55-b[2]*6].map(v=>v*m/1300*(d.cd[0]/.5));
  const F=Q.rot(this.q,V.add(drag,[0,lift,0])),acc=V.mul(F,1/m);this.g=this.onGround?1:Q.rot(Q.inv(this.q),acc)[1]/9.81;
  if(this.onGround&&lift<m*9.81){w[0]=w[2]=0}
  acc[1]-=9.81;this.vel=V.add(this.vel,V.mul(acc,dt));this.stalled=false;this.alpha=0;this.beta=0;
  // 와류고리
  if(!this.onGround&&!this.assist&&this.vel[1]<-7&&spd<10){this.vel[1]-=dt*5;this.vrs=true}else this.vrs=false;
  this.integrate(dt);this.ground(dt,input);
 }
 ground(dt,input){
  const d=this.d,[x,y,z]=this.pos,h=height(x,z),water=h<0,surf=Math.max(0,h),gearH=!d.retract||this.gearAnim>.9?d.gear:d.gear*.5,agl=y-surf-gearH;
  if(agl>0){if(this.onGround&&(agl>.3||this.vel[1]>.6)){this.onGround=false;this.events.push('liftoff')}if(!this.onGround)return}
  const e=Q.euler(this.q),vs=this.vel[1],hs=Math.hypot(this.vel[0],this.vel[2]),rw=onRunway(x,z),float=!!d.float;
  const rough=Math.hypot(height(x+15,z)-h,height(x,z+15)-h)>4;
  if(!this.onGround){
   let why=null;
   if(water&&!float)why='바다에 추락했습니다';
   else if(vs<-d.crash*1.6)why=`강하율이 너무 큽니다 (${Math.round(-vs*197)} ft/min)`;
   else if(Math.abs(e.roll)>(this.heli?.22:.3))why=this.heli?'기울어진 채 닿아 로터가 지면을 쳤습니다':'날개가 지면에 닿았습니다';
   else if(e.pitch<-.14)why='기수부터 충돌했습니다';
   else if(e.pitch>.4)why='꼬리가 지면에 닿았습니다';
   else if(d.retract&&this.gearAnim<.9)why='착륙 장치를 내리지 않았습니다';
   else if(this.heli){if(hs>12)why='너무 빠르게 옆으로 접지했습니다';else if(rough)why='지형이 험해 전복되었습니다'}
   else if(!rw&&!water&&(!['light','trainer','biplane','aerobatic','glider'].includes(this.type)||hs>50||rough))why='지형에 충돌했습니다';
   if(why){this.crash(why);return}
   const f=Q.rot(this.q,[0,0,-1]),track=Math.abs(((Math.atan2(this.vel[0],-this.vel[2])-Math.atan2(f[0],-f[2]))*180/Math.PI+540)%360-180);
   if(!this.heli&&!float&&track>25&&hs>15){this.crash('옆으로 미끄러지며 접지해 착륙 장치가 부러졌습니다');return}
   this.events.push({type:'touchdown',vs:-vs,speed:hs,rw,water,x,z,hard:vs<-d.crash});this.onGround=true;
  }
  if(water&&!float){this.crash('바다에 빠졌습니다');return}
  if(!this.heli&&!rw&&!water&&hs>(d.mass<2000?45:25)){this.crash('활주로를 벗어나 고속으로 달렸습니다');return}
  this.pos[1]=surf+gearH;if(this.vel[1]<0)this.vel[1]=0;
  if(this.heli){const k=Math.max(0,1-dt*5);this.vel[0]*=k;this.vel[2]*=k;const lv=Math.max(0,1-dt*6);this.q=Q.fromEuler(e.hdg+(this.rpm>.7?input.yaw*30*dt:0),e.pitch*lv,e.roll*lv);this.w=[0,0,0];return}
  let hdg=e.hdg;
  const steer=clamp(input.yaw+input.roll*(this.assist?1:0),-1,1);
  hdg+=steer*clamp(hs/8,0,1)*clamp(1-hs/120,.12,1)*clamp(2600/(d.mass**.55+40),9,28)*dt;
  if(!this.assist&&d.eng==='piston')hdg-=this.n1*clamp(1-hs/d.vr,0,1)*clamp(hs/6,0,1)*3*dt;
  const r=hdg*Math.PI/180,fx=Math.sin(r),fz=-Math.cos(r);let along=this.vel[0]*fx+this.vel[2]*fz,side=-this.vel[0]*fz+this.vel[2]*fx;
  const slip=1-Weather.wet*.35-Weather.snowCover*.5;
  const mu=water?(.05+hs*.001):(rw?.02:.07)+Weather.snowCover*.02+(this.brake?.4*slip:0);
  along=Math.abs(along)<mu*9.81*dt?0:along-Math.sign(along)*mu*9.81*dt;side*=Math.max(0,1-dt*6*(water?.6:slip));
  this.vel[0]=fx*along-fz*side;this.vel[2]=fz*along+fx*side;
  const can=clamp((this.tas/d.vr-.75)*4,0,1);
  let pitch=e.pitch+(input.pitch>0?input.pitch*can*d.rates[1]*.45:-.2)*dt;
  this.q=Q.fromEuler(hdg,clamp(pitch,0,.22),e.roll*Math.max(0,1-dt*8));this.w=[0,0,0];
 }
 crash(why){this.crashed=why;this.vel=[0,0,0];this.events.push('crash')}
 // 자동 조종: 방위·고도·속도 유지, APPR은 활주로까지 자동 착륙
 autopilot(input,e,dt){
  const ap=this.ap,d=this.d,V0=Math.max(this.tas,1);let hdg=ap.hdg,vsT=clamp((ap.alt-this.pos[1])*.12,-14,d.eng==='jet'?30:d.eng==='fan'?12:6),bankLim=.45,spd=ap.spd;
  if(ap.appr){const a=ap.apt,l=rwyLocal(a,this.pos[0],this.pos[2]),dist=-a.len/2+320-l.along,h=this.pos[1]-a.elev-d.gear;
   const trk=(Math.atan2(this.vel[0],-this.vel[2])*180/Math.PI+360)%360;
   // 활주로 연장선으로 유도
   hdg=a.hdg-clamp(l.across*(dist>5000?.06:.12),-35,35);hdg=e.hdg+(((hdg-trk)+540)%360-180);
   const want=Math.max(0,dist*.0524);vsT=-Math.hypot(this.vel[0],this.vel[2])*.0524+clamp((want-h)*.12,-4,3);if(dist>0&&h<want-60)vsT=Math.max(vsT,0);
   spd=dist>7000?d.vapp*1.4:d.vapp*1.05;const flare=clamp(d.mass/6000,5,16);
   if(h<flare){vsT=-.9;bankLim=h<5?.02:.15;this.throttle=Math.max(0,this.throttle-dt*.4)}
   if(dist<12000&&!this.jam){this.flaps=dist<7000?d.flap[2]:Math.min(d.flap[2],2);if(dist<9000)this.gearDown=true}
  }
  if(this.heli){const dh=((hdg-e.hdg+540)%360)-180,fwd=-Q.rot(Q.inv(this.q),this.vel)[2];
   this.throttle=clamp(.5+vsT/16,0,1);return{roll:clamp(dh*.02,-.6,.6),pitch:clamp((fwd-spd)*.04,-1,1),yaw:clamp(dh*.02,-.5,.5)}}
  const dh=((hdg-e.hdg+540)%360)-180,bank=clamp(dh*.03,-bankLim,bankLim),pT=clamp(Math.asin(clamp(vsT/Math.max(V0,20),-.3,.45))+this.alpha,-.22,.4);
  if(!ap.appr||this.agl>clamp(d.mass/6000,5,16))this.throttle=clamp(this.throttle+((spd-V0)*.02+(spd-V0-(ap.last??(spd-V0)))*.8)*dt,0,.95);
  ap.last=spd-V0;
  if(this.assist){const hard=d.gmax>=8,x=pT-.015-this.trim*.12;return{roll:clamp(bank/(hard?1.35:1.05),-1,1),pitch:clamp(x/(x>0?(hard?.75:.42):(hard?.6:.32)),-1,1),yaw:0}}
  ap.integ=clamp(ap.integ+(pT-e.pitch)*dt*1.5,-.8,.8);
  return{roll:clamp((bank-e.roll)*2,-1,1),pitch:clamp((pT-e.pitch)*4-this.w[0]*1.5+ap.integ,-1,1),yaw:0};
 }
}
