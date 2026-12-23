'use strict';
const $=q=>document.querySelector(q);
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('sky-'+k));return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem('sky-'+k,JSON.stringify(v))}catch(e){}}};
const opt=Object.assign({plane:'light',sky:'day',wx:'fair',airport:0,assist:true,tilt:false,gfx:1,cold:false,expo:1},store.get('opt2',{}));
if(!PLANES[opt.plane])opt.plane='light';
const MISSIONS=[
 {id:'free',name:'자유 비행',desc:'원하는 곳으로'},
 {id:'takeoff',name:'이륙 훈련',desc:'이륙 후 1,000ft 상승'},
 {id:'landing',name:'착륙 훈련',desc:'최종 진입에서 접지까지'},
 {id:'storm',name:'악천후 착륙',desc:'뇌우 속 측풍 착륙'},
 {id:'rings',name:'링 코스',desc:'링 10개 통과'},
 {id:'engine',name:'비상 착륙',desc:'엔진 정지! 활공 착륙'},
 {id:'tour',name:'섬 사이 운송',desc:'다른 공항까지 비행'}
];
const allowed=(m,d)=>d.eng==='none'?['free','landing','storm','rings','tour'].includes(m):d.eng==='heli'?['free','takeoff','landing','storm','rings','tour'].includes(m):true;
let G=null,last=0,slow=0;
const keys={},stick={x:0,y:0};let rudder=0,tiltZero=null,tilt={x:0,y:0};
function start(mid){
 const a=AIRPORTS[opt.airport],f=new Flight(opt.plane),d=f.d;f.assist=opt.assist;
 const heli=d.eng==='heli',glider=d.eng==='none',sea=!!d.float;
 G={mid,f,apt:a,target:a,cam:0,t:0,paused:false,done:false,rings:null,next:0,msg:'',msgT:0,orbit:[0,.25],zoom:1,airborne:false,map:false,spin:0,calls:{},flapT:0,shake:0,prevDist:0,wasMach:false};
 const thr=(al,ac,h)=>[a.x+a.dx*al-a.dz*ac,a.elev+h,a.z+a.dz*al+a.dx*ac];
 Weather.set(mid==='storm'?'storm':opt.wx,a.hdg);Render.setSky(opt.sky);
 const air=(p,hdg,spd)=>{f.place(p[0],p[1],p[2],hdg,spd,false);f.n1=f.throttle;f.gearDown=!d.retract;f.gearAnim=f.gearDown?1:0;if(heli)f.rpm=1};
 const ground=()=>{const p=thr(heli?0:-a.len/2+70,0,d.gear);f.place(p[0],p[1],p[2],a.hdg,0,true);f.brake=!heli;f.flaps=Math.min(1,d.flap[2]);if(heli){f.throttle=.45;f.rpm=1}
  if(opt.cold&&!glider){f.engine=0;f.flaps=0;f.throttle=0;f.rpm=0}else f.n1=heli?.45:0};
 const approach=dist=>{const p=thr(-a.len/2+320-dist,0,dist*(glider?.08:.0524)+d.gear);f.throttle=heli?.42:glider?0:d.eng==='fan'?.42:.38;air(p,a.hdg,heli?22:d.vapp*1.08);f.flaps=d.flap[2];f.gearDown=true;f.gearAnim=1};
 if(mid==='landing'||mid==='storm'){approach(heli?1800:6000);say(`${a.name} 최종 진입. ${heli?'속도를 줄이며 활주로에 내려앉으세요.':'분홍색 유도선을 가운데에 맞추고, 지면 가까이에서 살짝 기수를 드세요.'}`,9)}
 else if(mid==='engine'){const p=thr(-a.len/2-3500,0,d.mass<3000?700:d.mass<30000?1100:1500);f.throttle=0;air(p,a.hdg,d.vapp*1.45);f.engine=0;f.engineOk=false;say('엔진이 멈췄습니다! 속도를 유지하며 활공해 활주로에 착륙하세요. 바퀴와 플랩은 마지막에.',8)}
 else if(glider){air(thr(-a.len/2,0,800),a.hdg,d.vref*.6);say('글라이더는 엔진이 없습니다. 상승기류를 찾아 선회하며 고도를 얻으세요. (승강계가 + 이면 상승 중)',9)}
 else{ground();say(heli?'왼쪽 막대(콜렉티브)를 절반 위로 올리면 상승합니다. 조종간으로 전후좌우 이동.':opt.cold?'[시동] → 브레이크 해제 → 플랩 1 → 출력 최대. '+kt(d.vr)+'kt에서 당기세요.':`스로틀을 올리고 [브레이크]를 풀어 출발, ${kt(d.vr)}kt에서 조종간을 당기세요.`,9)}
 if(mid==='rings'){G.rings=makeRings(a,d)}
 if(mid==='tour'){const o=AIRPORTS.filter(x=>x!==a&&(d.mass<30000||x.len>=1800));G.target=o[Math.random()*o.length|0];say(`${G.target.name} 공항까지 가서 착륙하세요. 지도와 자동조종(접근)을 쓸 수 있습니다.`,9)}
 G.start=f.pos.slice();Render.reset();tiltZero=null;stick.x=stick.y=0;rudder=0;
 $('#menu').hidden=true;$('#hud').hidden=false;$('#result').hidden=true;$('#pausem').hidden=true;$('#appanel').hidden=true;
 knob();syncButtons();Sound.init();
}
const kt=v=>Math.round(v*1.944);
function makeRings(a,d){
 const out=[],r=rng(5+opt.airport);let x=a.x+a.dx*(a.len/2+900),z=a.z+a.dz*(a.len/2+900),h=a.hdg,y=a.elev+160;
 const gap=d.vr>60?2200:d.vr>40?1600:900,turn=d.vr>60?18:28;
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
function input(){
 let pitch=-stick.y,roll=stick.x,yaw=rudder;
 if(opt.tilt){roll=clamp(tilt.x/25,-1,1);pitch=clamp(tilt.y/20,-1,1)}
 const pad=navigator.getGamepads&&[...navigator.getGamepads()].find(p=>p);
 if(pad){const dz=v=>Math.abs(v)<.08?0:v;if(dz(pad.axes[0]))roll=pad.axes[0];if(dz(pad.axes[1]))pitch=pad.axes[1];if(dz(pad.axes[2]||0))yaw=pad.axes[2];
  if(pad.buttons[7]&&pad.buttons[7].value>.1)G.f.throttle=Math.min(1,G.f.throttle+pad.buttons[7].value*.012);if(pad.buttons[6]&&pad.buttons[6].value>.1)G.f.throttle=Math.max(0,G.f.throttle-pad.buttons[6].value*.012);$('#thr i').style.height=G.f.throttle*100+'%'}
 // 감도 곡선
 if(opt.expo){const c=v=>v*(.45+.55*Math.abs(v));pitch=c(pitch);roll=c(roll)}
 if(keys.ArrowUp)pitch=-1;if(keys.ArrowDown)pitch=1;if(keys.ArrowLeft)roll=-1;if(keys.ArrowRight)roll=1;if(keys.a)yaw=-1;if(keys.d)yaw=1;
 if(keys.w){G.f.throttle=Math.min(1,G.f.throttle+.012);syncButtons()}if(keys.s){G.f.throttle=Math.max(0,G.f.throttle-.012);syncButtons()}
 return{pitch,roll,yaw};
}
window.addEventListener('deviceorientation',e=>{if(e.beta===null)return;const ang=(screen.orientation&&screen.orientation.angle)||0,s=ang===270||ang===-90?-1:1;const raw={x:e.beta*s,y:-e.gamma*s};if(!tiltZero)tiltZero=raw;tilt={x:raw.x-tiltZero.x,y:tiltZero.y-raw.y}});
function update(dt){
 const f=G.f,d=f.d,in_=input();G.t+=dt;G.flapT=Math.max(0,G.flapT-dt);
 const agl0=f.pos[1]-groundAt(f.pos[0],f.pos[2]),wind=Weather.wind(f.pos,agl0);
 const n=Math.ceil(dt/(1/120)),apWas=f.ap.on;for(let i=0;i<n;i++)f.step(dt/n,in_,wind);
 G.spin+=dt*(d.eng==='heli'?(f.rpm||0)*40:f.n1*55+(f.engine?6:0));
 const agl=f.pos[1]-groundAt(f.pos[0],f.pos[2])-d.gear;
 if(!f.onGround&&agl>8)G.airborne=true;
 for(const ev of f.events.splice(0)){
  if(ev==='crash'){Sound.play('crash');$('#flash').className='on';setTimeout(()=>$('#flash').className='',700);finish(false,'✈ 추락',[f.crashed])}
  else if(ev==='flapdamage'){Sound.play('boom');say('플랩이 과속으로 파손되었습니다!',5)}
  else if(ev==='started'){say('시동 완료',3);syncButtons()}
  else if(ev.type==='touchdown'){ev.water?Sound.play('splash'):Sound.play('touch',400,clamp(.35+ev.vs/3,.3,1));G.shake=clamp(ev.vs/3,.15,1);if(G.airborne)G.td=ev;
   if(f.ap.on&&!d.float){f.ap.on=false;f.ap.appr=false;f.throttle=0;f.brake=true;f.spoiler=true;f.reverse=!!d.reverse;say('접지. 자동 조종 해제, 제동합니다.',4);Sound.play('apoff');syncButtons()}}
 }
 if(!f.crashed){
  const spd=V.len(f.vel);
  // 음성 고도 안내
  if(!f.onGround&&f.vel[1]<-.5&&G.airborne){const ft=agl*3.281;for(const c of[2500,1000,500,400,300,200,100,50,40,30,20,10])if(ft<c&&ft>c*.7&&!G.calls[c]){G.calls[c]=1;Sound.say(c===2500?'twenty five hundred':String(c));break}}
  if(agl>800)G.calls={};
  if(f.mach>1&&!G.wasMach){G.wasMach=true;Sound.play('boom');say('음속 돌파!',3)}else if(f.mach<.97)G.wasMach=false;
  if(!G.done){
   if(f.stalled){say('⚠ 실속! 기수를 내리고 출력을 올리세요',1)}
   else if(!f.onGround&&d.retract&&!f.gearDown&&agl<150&&f.vel[1]<-1){Sound.play('warn',1500);if(!G.calls.gear){G.calls.gear=1;Sound.say('too low, gear')}say('⚠ 착륙 장치를 내리세요',1)}
   else if(!f.onGround&&f.vel[1]<-Math.max(10,spd*.14)&&agl<Math.min(500,-f.vel[1]*9)){Sound.play('warn',900);if(!G.calls.pull||G.t-G.calls.pull>3){G.calls.pull=G.t;Sound.say('pull up')}say('⚠ 지면 접근! 당겨 올리세요',1)}
   else if(f.vrs)say('⚠ 와류고리! 앞으로 전진해 벗어나세요',1);
   else if(f.ice>.25&&!f.antiice)say('⚠ 착빙 중! [제빙]을 켜세요',1);
  }
  if(G.mid==='takeoff'&&!G.done&&agl*3.281>1000){const l=rwyLocal(G.apt,f.pos[0],f.pos[2]),off=Math.abs(l.across);finish(true,'이륙 성공!',[`중심선에서 ${Math.round(off)}m`,`소요 ${Math.round(G.t)}초`],clamp(Math.round(100-off/8-Math.max(0,G.t-90)/3),10,100))}
  if(G.rings&&!G.done){const r=G.rings[G.next];if(r&&V.len(V.sub(f.pos,r.pos))<42){r.done=true;G.next++;Sound.play('ring');say(`링 ${G.next}/10 통과!`,2);if(G.next===10)finish(true,'링 코스 완주!',[`기록 ${G.t.toFixed(1)}초`],Math.max(10,Math.round(1000-G.t*3)))}}
  if(G.td&&f.onGround&&spd<(d.mass<2000?4:8)){
   const t=G.td;G.td=null;
   if(['landing','storm','engine','tour'].includes(G.mid)&&!G.done){
    const want=G.mid==='tour'?G.target:G.apt;
    if(t.rw!==want){if(G.mid==='tour')say(`목적지가 아닙니다. ${want.name}(으)로 가세요.`,6);else finish(false,'착륙 실패',['활주로 밖에 내렸습니다'])}
    else{const l=rwyLocal(want,t.x,t.z),touch=l.along+want.len/2,fpm=Math.round(t.vs*197),fwd=d.eng==='heli'?0:Math.abs(touch-350);
     const score=clamp(Math.round(100-Math.max(0,fpm-120)/8-Math.abs(l.across)*1.5-fwd/25-(t.hard?20:0)),1,100);
     finish(true,score>85?'🌟 완벽한 착륙!':score>60?'착륙 성공':'착륙은 했습니다…',[`접지 강하율 ${fpm} ft/min`,`중심선 편차 ${Math.abs(l.across).toFixed(1)} m`,`접지 지점: 활주로 시작에서 ${Math.round(touch)} m`],score)}
   }else say(`착륙 완료 (강하율 ${Math.round(t.vs*197)} ft/min)`,5)
  }
  if(!f.onGround&&G.td&&agl>10)G.td=null;
  if(apWas&&!f.ap.on)syncButtons();
  if(f.ap.on&&f.ap.appr){$('#thr i').style.height=f.throttle*100+'%';syncButtons()}
 }
 G.shake=Math.max(0,G.shake-dt*1.6);
 if(G.msgT>0){G.msgT-=dt;if(G.msgT<=0)$('#msg').textContent=''}
}
function camera(){
 const f=G.f,d=f.d,mode=['조종석','추적','둘러보기','관제탑','날개'][G.cam];
 const up=[0,1,0];let pos,fw,u,fov=1.1,near=2;
 const sh=G.shake+(f.stalled?.25:0)+(f.onGround?clamp(V.len(f.vel)/120,0,.25):Weather.w.turb*.12+clamp((f.mach-.92)*3,0,.2)*(f.mach<1.05));
 const j=k=>(noise3(G.t*23,k,.5)-.5)*sh*.035;
 if(G.cam===0){pos=V.add(f.pos,Q.rot(f.q,d.eye));fw=Q.rot(f.q,V.norm([j(1),-.07+j(2),-1]));u=Q.rot(f.q,V.norm([j(3)*.5,1,0]));fov=.92;near=Math.max(.6,d.m.r*.6)}
 else if(G.cam===4){const sp=d.m.wing?d.m.wing.span:d.m.len*.4;pos=V.add(f.pos,Q.rot(f.q,[sp*.55+2,d.m.ry*1.6+1,d.m.len*.18]));fw=Q.rot(f.q,V.norm([-.55,-.2,-.8]));u=Q.rot(f.q,up);fov=1;near=1}
 else{
  if(G.cam===1){const e=Q.euler(f.q),h=e.hdg*Math.PI/180,p=clamp(e.pitch,-1,1),dir=[Math.sin(h)*Math.cos(p),Math.sin(p),-Math.cos(h)*Math.cos(p)];pos=V.add(f.pos,V.mul(dir,-d.chase*G.zoom));pos[1]+=d.chase*.24*G.zoom;fw=V.norm(V.add(V.sub(V.add(f.pos,V.mul(dir,d.chase*.6)),pos),[j(1)*9,j(2)*9,0]))}
  else if(G.cam===2){const[a,b]=G.orbit,h=Q.euler(f.q).hdg*Math.PI/180+a,r=d.chase*1.1*G.zoom;pos=V.add(f.pos,[-Math.sin(h)*Math.cos(b)*r,Math.sin(b)*r,Math.cos(h)*Math.cos(b)*r]);fw=V.norm(V.sub(f.pos,pos))}
  else{const{a}=nearAirport(f.pos[0],f.pos[2]),off=a.wid/2+190;pos=[a.x+a.dx*230-a.dz*off,a.elev+42,a.z+a.dz*230+a.dx*off];fw=V.norm(V.sub(f.pos,pos));fov=clamp(2*Math.atan(d.chase*1.2/V.len(V.sub(f.pos,pos))),.05,1)}
  const g=groundAt(pos[0],pos[2])+2;if(pos[1]<g)pos[1]=g;u=up;
 }
 const r=V.norm(V.cross(fw,u));return{pos,f:fw,r,u:V.cross(r,fw),fov,near,mode};
}
// 화면이 느리면 해상도를 낮춘다
function adapt(ms){slow=slow*.95+ms*.05;if(slow>42&&Render.scale>.55){Render.scale-=.1;slow=30}else if(slow<20&&Render.scale<1){Render.scale=Math.min(1,Render.scale+.05);slow=27}}
function frame(now){
 requestAnimationFrame(frame);const raw=now-last,dt=Math.min(.05,raw/1000||.016);last=now;if(raw<500)adapt(raw);
 if(!G){ // 메뉴: 선택한 기체를 천천히 돌려 보여준다
  const a=AIRPORTS[opt.airport],d=PLANES[opt.plane],t=now/1000*.18;
  const p=[a.x+a.dx*(-a.len/2+90),a.elev+d.gear,a.z+a.dz*(-a.len/2+90)],r0=Math.max(d.m.len,d.m.wing?d.m.wing.span*2:d.m.len)*1.15;
  const look=V.add(p,[0,d.m.ry,0]),pos=V.add(look,[Math.cos(t)*r0,r0*.22,Math.sin(t)*r0]),fw=V.norm(V.sub(look,pos)),r=V.norm(V.cross(fw,[0,1,0])),u=V.cross(r,fw);
  Weather.update(dt,null);
  // 메뉴에 가리지 않게 시선을 왼쪽으로 돌려 기체를 오른쪽에 둔다
  const f2=V.norm(V.sub(fw,V.mul(r,.34))),r2=V.norm(V.cross(f2,[0,1,0]));
  Render.draw({cam:{pos,f:f2,r:r2,u:V.cross(r2,f2),fov:.8,near:1},time:now/1000,quality:opt.gfx,plane:{type:opt.plane,q:Q.fromEuler(a.hdg,0,0),pos:p,gear:1,n1:.25,spin:now/1000*14}});return}
 if(!G.paused){update(dt);Weather.update(dt,G.f.pos)}
 const c=camera(),f=G.f,dist=V.len(V.sub(c.pos,f.pos));
 Render.draw({cam:c,time:G.t,quality:opt.gfx,plane:{type:f.type,q:f.q,pos:f.pos,gear:f.gearAnim,n1:f.d.eng==='heli'?(f.rpm||0):f.n1,spin:G.spin},rings:G.rings,nextRing:G.next,cockpit:G.cam===0,gforce:f.g,speed:f.tas,ice:f.ice,camVel:G.cam===3?[0,0,0]:f.vel});
 HUD.draw(G,c);
 Sound.update(f,{paused:G.paused,cockpit:G.cam===0,tower:G.cam===3,dist,closing:(dist-G.prevDist)/Math.max(dt,.01),flapMove:G.flapT>0});G.prevDist=dist;
}
