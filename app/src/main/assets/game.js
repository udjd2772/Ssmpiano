'use strict';
const $=q=>document.querySelector(q);
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('sky-'+k));return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('sky-'+k,JSON.stringify(v))}catch(e){}}};
const opt=Object.assign({plane:'light',sky:'day',wx:'clear',airport:0,assist:true,tilt:false,quality:1.5},store.get('opt',{}));
const MISSIONS=[
 {id:'free',name:'자유 비행',desc:'활주로에서 출발해 마음대로 비행'},
 {id:'takeoff',name:'이륙 훈련',desc:'이륙해서 고도 1,000ft까지 올라가기'},
 {id:'landing',name:'착륙 훈련',desc:'활주로 6km 앞에서 시작. 부드럽게 착륙'},
 {id:'rings',name:'링 코스',desc:'하늘의 링 10개를 순서대로 통과'},
 {id:'engine',name:'비상 착륙',desc:'엔진 정지! 활공해서 활주로에 내리기'},
 {id:'tour',name:'섬 일주 배달',desc:'다른 공항으로 날아가 착륙'}
];
let G=null,last=0;
const keys={},stick={x:0,y:0,id:null};let rudder=0,tiltZero=null,tilt={x:0,y:0};
// ───── 시작 ─────
function start(mid){
 const a=AIRPORTS[opt.airport],f=new Flight(opt.plane),d=f.d;f.assist=opt.assist;
 let sky=opt.sky,wx=opt.wx;
 G={mid,f,apt:a,target:a,cam:0,t:0,paused:false,done:false,rings:null,next:0,msg:'',msgT:0,orbit:[0,.25],zoom:1,airborne:false,map:false};
 const thr=(al,ac,h)=>[a.x+a.dx*al-a.dz*ac,a.elev+h,a.z+a.dz*al+a.dx*ac];
 const ground=()=>{const p=thr(-a.len/2+70,0,d.gear);f.place(p[0],p[1],p[2],a.hdg,0,true);f.flaps=1;f.brake=true};
 const approach=(dist,spd)=>{const p=thr(-a.len/2+300-dist,0,dist*Math.tan(3*Math.PI/180)+d.gear);f.place(p[0],p[1],p[2],a.hdg,spd,false);f.flaps=2;f.throttle=opt.plane==='airliner'?.4:opt.plane==='light'?.35:.3;f.q=Q.fromEuler(a.hdg,.02,0)};
 if(mid==='landing'){approach(6000,d.vapp*1.08);say(`${a.name} 최종 진입. 계기의 분홍색 표시를 가운데로 맞추세요. 지면 가까이에서 살짝 기수를 들며 착륙합니다.`,9)}
 else if(mid==='engine'){const p=thr(-a.len/2-3500,0,opt.plane==='light'?650:1100);f.place(p[0],p[1],p[2],a.hdg,d.vapp*1.4,false);f.engineOk=false;f.gearDown=true;say('엔진이 멈췄습니다! 속도를 유지하며 활공해 활주로에 착륙하세요.',8)}
 else{ground();
  if(mid==='rings'){G.rings=makeRings(a);say('스로틀을 올리고 주차 브레이크를 푼 뒤 이륙해 링을 통과하세요.',8)}
  else if(mid==='tour'){const others=AIRPORTS.filter(x=>x!==a);G.target=others[Math.random()*others.length|0];say(`화물을 싣고 ${G.target.name} 공항까지 가서 착륙하세요.`,8)}
  else say(`${a.name} 활주로. 스로틀을 올리고 [브레이크]를 풀어 출발, ${Math.round(d.vr*1.944)}kt에서 조종간을 당기세요.`,9)}
 G.start=f.pos.slice();
 Render.setEnv(sky,wx);Render.reset();tiltZero=null;stick.x=stick.y=0;rudder=0;
 $('#menu').hidden=true;$('#hud').hidden=false;$('#result').hidden=true;$('#pausem').hidden=true;
 syncButtons();Sound.init();
}
function makeRings(a){
 const out=[],r=rng(5+opt.airport);let x=a.x+a.dx*(a.len/2+900),z=a.z+a.dz*(a.len/2+900),h=a.hdg,y=a.elev+160;
 const gap=opt.plane==='light'?900:opt.plane==='fighter'?1900:2200,turn=opt.plane==='light'?28:18;
 for(let i=0;i<10;i++){out.push({pos:[x,y,z],hdg:h,done:false});if(i>0)h+=(i<6?turn:-turn)+(r()-.5)*14;const rad=h*Math.PI/180;x+=Math.sin(rad)*gap;z-=Math.cos(rad)*gap;let top=0;for(let k=0;k<=8;k++)top=Math.max(top,height(x-Math.sin(rad)*gap*k/8,z+Math.cos(rad)*gap*k/8));y=clamp(Math.max(top+160,y+(r()-.42)*120),a.elev+150,1600)}
 return out;
}
function say(t,sec){G.msg=t;G.msgT=sec||4;$('#msg').textContent=t}
function finish(ok,title,lines,score){
 if(G.done)return;G.done=true;
 const k=G.mid+'-'+opt.plane,best=store.get(k,0);let note='';
 if(ok&&score!==undefined){if(score>best){store.set(k,score);note='<p>🏆 최고 기록 경신!</p>'}else note=`<p>최고 기록 ${best}점</p>`}
 Sound.play(ok?'win':'chime');
 const mine=G;setTimeout(()=>{if(G!==mine)return;G.paused=true;$('#result').hidden=false;$('#result .box').innerHTML=`<h2>${title}</h2>${lines.map(l=>`<p>${l}</p>`).join('')}${score!==undefined?`<h3>${score}점</h3>`:''}${note}<div class="row"><button data-a="retry">다시 하기</button>${ok&&!G.f.crashed?'<button data-a="cont">계속 비행</button>':''}<button data-a="menu">메뉴</button></div>`},ok?1200:900);
}
// ───── 입력 ─────
function input(){
 let pitch=-stick.y,roll=stick.x,yaw=rudder;
 if(opt.tilt){roll=clamp(tilt.x/25,-1,1);pitch=clamp(tilt.y/20,-1,1)}
 if(keys.ArrowUp)pitch=-1;if(keys.ArrowDown)pitch=1;if(keys.ArrowLeft)roll=-1;if(keys.ArrowRight)roll=1;if(keys.a)yaw=-1;if(keys.d)yaw=1;
 if(keys.w)G.f.throttle=Math.min(1,G.f.throttle+.012);if(keys.s)G.f.throttle=Math.max(0,G.f.throttle-.012);
 return{pitch,roll,yaw};
}
window.addEventListener('deviceorientation',e=>{if(e.beta===null)return;const ang=(screen.orientation&&screen.orientation.angle)||0,s=ang===270||ang===-90?-1:1;const raw={x:e.beta*s,y:-e.gamma*s};if(!tiltZero)tiltZero=raw;tilt={x:raw.x-tiltZero.x,y:tiltZero.y-raw.y}});
// ───── 진행 ─────
function update(dt){
 const f=G.f,in_=input();G.t+=dt;G.input=in_;
 const wx=Render.env.wx,g=(k)=>Math.sin(G.t*k)*Math.sin(G.t*k*.37+1.3);
 const agl=f.pos[1]-groundAt(f.pos[0],f.pos[2]),shear=clamp(agl/120,.35,1);
 const wind=[wx.wind*shear*.8+g(1.1)*wx.turb*4,g(2.3)*wx.turb*2.5*clamp(agl/60,0,1),wx.wind*shear*.3+g(1.7)*wx.turb*3];
 const n=Math.ceil(dt/(1/120));for(let i=0;i<n;i++)f.step(dt/n,in_,wind);
 if(!f.onGround&&agl>12)G.airborne=true;
 for(const ev of f.events.splice(0)){
  if(ev==='crash'){Sound.play('crash');$('#flash').className='on';setTimeout(()=>$('#flash').className='',700);finish(false,'✈ 추락',[f.crashed]);}
  else if(ev.type==='touchdown'){Sound.play('touch');if(G.airborne)G.td=ev}
 }
 if(!f.crashed&&!G.done){
  const kmh=V.len(f.vel);
  if(f.stalled){Sound.play('stall',700);say('⚠ 실속! 기수를 내리고 출력을 올리세요',1)}
  else if(!f.onGround&&f.d.retract&&!f.gearDown&&agl<150&&f.vel[1]<-1){Sound.play('warn',1200);say('⚠ 착륙 장치를 내리세요',1)}
  else if(!f.onGround&&f.vel[1]<-12&&agl<250){Sound.play('warn',900);say('⚠ 지면 접근! 당겨 올리세요',1)}
  if(G.mid==='takeoff'&&agl*3.281>1000){const l=rwyLocal(G.apt,f.pos[0],f.pos[2]),off=Math.abs(l.across);finish(true,'이륙 성공!',[`중심선에서 ${Math.round(off)}m`,`소요 ${Math.round(G.t)}초`],clamp(Math.round(100-off/8-Math.max(0,G.t-60)/3),10,100))}
  if(G.rings){const r=G.rings[G.next];if(r&&V.len(V.sub(f.pos,r.pos))<38){r.done=true;G.next++;Sound.play('ring');say(`링 ${G.next}/10 통과!`,2);if(G.next===10)finish(true,'링 코스 완주!',[`기록 ${G.t.toFixed(1)}초`],Math.max(10,Math.round(1000-G.t*3)))}}
  if(G.td&&f.onGround&&kmh<(f.type==='light'?8:15)){
   const t=G.td;G.td=null;
   if(G.mid==='landing'||G.mid==='engine'||G.mid==='tour'){
    const want=G.mid==='tour'?G.target:G.apt;
    if(t.rw!==want){if(G.mid==='tour')say(`여기는 목적지가 아닙니다. ${want.name}(으)로 가세요.`,6);else finish(false,'착륙 실패',['활주로 밖에 내렸습니다'])}
    else{const l=rwyLocal(want,t.x,t.z),touch=l.along+want.len/2,fpm=Math.round(t.vs*197),fwd=Math.abs(touch-350);
     const score=clamp(Math.round(100-Math.max(0,fpm-120)/8-Math.abs(l.across)*1.5-fwd/25-(t.hard?20:0)),1,100);
     finish(true,score>85?'🌟 완벽한 착륙!':score>60?'착륙 성공':'착륙은 했습니다…',[`접지 강하율 ${fpm} ft/min`,`중심선 편차 ${Math.abs(l.across).toFixed(1)} m`,`접지 지점: 활주로 시작에서 ${Math.round(touch)} m`],score)}
   }else{say(`착륙 완료 (강하율 ${Math.round(t.vs*197)} ft/min)`,5)}
  }
  if(!f.onGround&&G.td)G.td=null;
 }
 if(G.msgT>0){G.msgT-=dt;if(G.msgT<=0)$('#msg').textContent=''}
}
function camera(){
 const f=G.f,d=f.d,mode=['조종석','추적','둘러보기','관제탑'][G.cam];
 const up=[0,1,0];let pos,fw,u,fov=1.1,near=2;
 if(G.cam===0){pos=V.add(f.pos,Q.rot(f.q,d.eye));fw=Q.rot(f.q,V.norm([0,-.07,-1]));u=Q.rot(f.q,up);fov=.92;near=2.5}
 else{
  if(G.cam===1){const e=Q.euler(f.q),h=e.hdg*Math.PI/180,p=clamp(e.pitch,-1,1),dir=[Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)];pos=V.add(f.pos,V.mul(dir,-d.chase*G.zoom));pos[1]+=d.chase*.26*G.zoom;fw=V.norm(V.sub(V.add(f.pos,V.mul(dir,d.chase*.6)),pos))}
  else if(G.cam===2){const[a,b]=G.orbit,h=Q.euler(f.q).hdg*Math.PI/180+a,r=d.chase*1.2*G.zoom;pos=V.add(f.pos,[-Math.sin(h)*Math.cos(b)*r,Math.sin(b)*r,Math.cos(h)*Math.cos(b)*r]);fw=V.norm(V.sub(f.pos,pos))}
  else{const{a}=nearAirport(f.pos[0],f.pos[2]),off=a.wid/2+190;pos=[a.x+a.dx*230-a.dz*off,a.elev+42,a.z+a.dz*230+a.dx*off];fw=V.norm(V.sub(f.pos,pos));fov=clamp(2*Math.atan(d.chase*1.5/V.len(V.sub(f.pos,pos))),.06,1)}
  const g=groundAt(pos[0],pos[2])+2;if(pos[1]<g)pos[1]=g;u=up;
 }
 const r=V.norm(V.cross(fw,u));return{pos,f:fw,r,u:V.cross(r,fw),fov,near,mode};
}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000||.016);last=now;
 if(!G){ // 메뉴 배경: 공항 상공을 천천히 선회
  const t=now/1000*.05,a=AIRPORTS[opt.airport],pos=[a.x+Math.cos(t)*1700,a.elev+330,a.z+Math.sin(t)*1700],fw=V.norm(V.sub([a.x,a.elev,a.z],pos)),r=V.norm(V.cross(fw,[0,1,0]));
  Render.draw({cam:{pos,f:fw,r,u:V.cross(r,fw),fov:1},time:now/1000,quality:opt.quality});return}
 if(!G.paused)update(dt);
 const c=camera(),f=G.f;
 Render.draw({cam:c,time:G.t,quality:opt.quality,plane:G.cam===0?null:{type:f.type,q:f.q,pos:f.pos},prop:G.cam!==0&&f.d.prop,rings:G.rings,nextRing:G.next});
 HUD.draw(G,c);Sound.update(f,G.paused);
}
