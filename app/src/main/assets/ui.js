'use strict';
const HUD=(()=>{
const cv=$('#gauges'),g=cv.getContext('2d');let W,H,mapImg=null;
const txt=(t,x,y,s,c,al)=>{g.font=`bold ${s}px sans-serif`;g.textAlign=al||'center';g.fillStyle=c||'#fff';g.fillText(t,x,y)};
const box=(x,y,w,h,c)=>{g.fillStyle=c||'rgba(8,12,18,.6)';g.fillRect(x,y,w,h)};
const line=(a,b,c,d,col,w)=>{g.strokeStyle=col||'#fff';g.lineWidth=w||2;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
function tape(x,y,w,h,val,step,label,marks){
 box(x,y,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const px=h/(step*6);
 for(const[lo,hi,col]of marks||[]){const a=y+h/2-(hi-val)*px,b=y+h/2-(lo-val)*px;box(x+w-4,a,4,b-a,col)}
 for(let v=Math.floor((val-step*3)/step)*step;v<=val+step*3.5;v+=step){const yy=y+h/2-(v-val)*px;line(x,yy,x+6,yy,'#aab',1);txt(v,x+w/2+1,yy+4,10,'#cdd')}
 g.restore();box(x-2,y+h/2-11,w+2,22,'#000');g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(x-2,y+h/2-11,w+2,22);txt(Math.round(val),x+w/2-1,y+h/2+5,14,'#7f7');txt(label,x+w/2,y-4,10,'#ffd');
}
// 엔진 계기
function dial(x,y,r,v,label,col){g.strokeStyle='#445';g.lineWidth=4;g.beginPath();g.arc(x,y,r,2.4,7);g.stroke();g.strokeStyle=col||'#6e8';g.beginPath();g.arc(x,y,r,2.4,2.4+4.6*clamp(v,0,1));g.stroke();line(x,y,x+Math.cos(2.4+4.6*v)*r,y+Math.sin(2.4+4.6*v)*r,'#fff',2);txt(Math.round(v*100),x,y+r*.9,10);txt(label,x,y-r-3,9,'#ffd')}
function cockpit(f){
 const m=f.d.m,air=m.canopy==='airliner',open=m.canopy==='open',bubble=m.canopy==='bubble';
 const grad=g.createLinearGradient(0,H*.6,0,H);grad.addColorStop(0,'#2a2f36');grad.addColorStop(1,'#0e1013');g.fillStyle=grad;
 g.beginPath();g.moveTo(0,H);
 if(open){g.lineTo(0,H*.86);g.quadraticCurveTo(W*.3,H*.78,W*.5,H*.7);g.quadraticCurveTo(W*.7,H*.78,W,H*.86)}
 else{g.lineTo(0,H*.76);g.quadraticCurveTo(W*.18,H*.66,W*.5,H*(bubble?.66:.63));g.quadraticCurveTo(W*.82,H*.66,W,H*.76)}
 g.lineTo(W,H);g.fill();g.strokeStyle='#4a525c';g.lineWidth=3;g.stroke();
 if(air){for(const[a,b]of[[.04,.12],[.96,.88]])line(W*a,0,W*b,H*.7,'#191c21',15);line(W*.5,0,W*.5,H*.14,'#191c21',9);box(0,0,W,9,'#191c21')}
 else if(bubble){g.strokeStyle='#1d2127';g.lineWidth=11;g.beginPath();g.moveTo(-10,H*.8);g.quadraticCurveTo(W*.5,-H*.42,W+10,H*.8);g.stroke()}
 else if(!open){line(W*.02,0,W*.1,H*.74,'#191c21',13);line(W*.98,0,W*.9,H*.74,'#191c21',13);box(0,0,W,7,'#191c21')}
 else{g.strokeStyle='#6a4a2a';g.lineWidth=5;g.beginPath();g.moveTo(W*.36,H*.72);g.quadraticCurveTo(W*.5,H*.46,W*.64,H*.72);g.stroke();line(W*.12,0,W*.2,H*.5,'#4a3520',7);line(W*.88,0,W*.8,H*.5,'#4a3520',7)}
}
function draw(G,cam){
 const d_=window.devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;
 if(cv.width!==Math.round(W*d_)){cv.width=Math.round(W*d_);cv.height=Math.round(H*d_)}
 g.setTransform(d_,0,0,d_,0,0);g.clearRect(0,0,W,H);
 const f=G.f,d=f.d,e=Q.euler(f.q),rk=Math.sqrt(f.rho()/1.225),ias=f.tas*rk*1.944,alt=f.pos[1]*3.281,vs=f.vel[1]*196.85,agl=(f.pos[1]-groundAt(f.pos[0],f.pos[2])-d.gear)*3.281;
 if(G.cam===0){cockpit(f);const cx=W/2,cy=H*.355;line(cx-30,cy,cx-10,cy,'#6f6');line(cx+10,cy,cx+30,cy,'#6f6');line(cx,cy-3,cx,cy+3,'#6f6');
  // 속도 벡터 표시
  if(f.tas>15){const v=Q.rot(Q.inv(f.q),V.norm(f.vel)),t=Math.tan(cam.fov/2);if(v[2]<-.5){const x=W/2+v[0]/-v[2]/t*H/2,y=H/2-(v[1]/-v[2]+.07)/t*H/2;g.strokeStyle='#6f6';g.lineWidth=1.5;g.beginPath();g.arc(x,y,6,0,7);g.stroke();line(x-14,y,x-6,y,'#6f6',1.5);line(x+6,y,x+14,y,'#6f6',1.5)}}}
 const s=Math.min(H*.27,108),ax=W/2-24,ay=H-s/2-8;
 g.save();g.beginPath();g.rect(ax-s/2,ay-s/2,s,s);g.clip();g.translate(ax,ay);g.rotate(-e.roll);const pp=s;g.translate(0,e.pitch*pp);
 box(-s*3,-s*4,s*6,s*4,'#2f7fd0');box(-s*3,0,s*6,s*4,'#8a5a2c');line(-s*2,0,s*2,0);
 for(let p=-60;p<=60;p+=10){if(!p)continue;const y=-p*Math.PI/180*pp,w=s*.16;line(-w,y,w,y,'#fff',1);txt(Math.abs(p),w+10,y+3,9)}
 g.restore();line(ax-s*.34,ay,ax-s*.12,ay,'#ff0',3);line(ax+s*.12,ay,ax+s*.34,ay,'#ff0',3);line(ax,ay-2,ax,ay+2,'#ff0',4);
 g.strokeStyle='#cdd';g.lineWidth=2;g.strokeRect(ax-s/2,ay-s/2,s,s);
 // 옆미끄럼 구슬
 box(ax-24,ay+s/2-9,48,7,'#000a');g.fillStyle='#fff';g.beginPath();g.arc(ax+clamp(-f.beta*110,-20,20),ay+s/2-5.5,3.5,0,7);g.fill();
 const a=G.mid==='tour'?G.target:nearAirport(f.pos[0],f.pos[2]).a,l=rwyLocal(a,f.pos[0],f.pos[2]),dist=-a.len/2+320-l.along;
 if(dist>100&&dist<14000){const loc=Math.atan2(-l.across,dist)*180/Math.PI,gs=Math.atan2(f.pos[1]-d.gear-a.elev,dist)*180/Math.PI-3;
  if(Math.abs(loc)<30){const lx=ax+clamp(loc/3,-1,1)*s*.42,gy=ay+clamp(gs/1.2,-1,1)*s*.42;line(lx,ay-s*.45,lx,ay+s*.45,'#f4f',2);line(ax-s*.45,gy,ax+s*.45,gy,'#f4f',2);txt('ILS '+a.id,ax,ay-s/2-5,10,'#f8f')}}
 const marks=d.eng==='heli'?[]:[[0,d.vs*1.944,'#e33'],[d.vs*1.944,d.vfe*1.944,'#eee'],[d.vne*1.944,9999,'#e33']];
 tape(ax-s/2-50,ay-s/2,46,s,ias,10,'IAS kt',marks);tape(ax+s/2+6,ay-s/2,52,s,alt,100,'고도 ft');
 box(ax+s/2+60,ay-s/2,46,s);txt('승강',ax+s/2+83,ay-s/2+13,10,'#ffd');txt(Math.round(vs/10)*10,ax+s/2+83,ay+4,12,vs<-1000?'#f66':vs>100?'#7f7':'#fff');txt('fpm',ax+s/2+83,ay+18,9,'#aab');
 // 엔진 계기
 if(d.eng!=='none'&&W>620){const r=15,x=ax-s/2-80,y=H-60;box(x-23,y-32,46,d.eng==='heli'?62:88);dial(x,y-8,r,d.eng==='heli'?(f.rpm||0):f.n1,d.eng==='piston'?'RPM':d.eng==='heli'?'ROTOR':'N1',f.n1>.95&&d.ab?'#f80':'#6e8');if(d.eng!=='heli')dial(x,y+34,r*.85,f.fuel/100,'FUEL',f.fuel<15?'#f44':'#6ae')}
 // 방위
 const hw=Math.min(260,W*.3),hx=W/2-hw/2,hy=8;box(hx,hy,hw,24);g.save();g.beginPath();g.rect(hx,hy,hw,24);g.clip();
 for(let k=Math.floor((e.hdg-50)/10)*10;k<e.hdg+55;k+=10){const x=W/2+(k-e.hdg)*hw/90,n=(k+360)%360;line(x,hy,x,hy+5,'#aab',1);txt({0:'N',90:'E',180:'S',270:'W'}[n]||n/10,x,hy+18,11,n%90?'#cdd':'#ffd54a')}
 if(f.ap.on){const rel=((f.ap.hdg-e.hdg+540)%360)-180;box(W/2+clamp(rel*hw/90,-hw/2,hw/2)-3,hy,6,6,'#0ff')}
 g.restore();
 const tg=G.rings?G.rings[G.next]&&G.rings[G.next].pos:[a.x-a.dx*(a.len/2),a.elev,a.z-a.dz*(a.len/2)];
 if(tg){const brg=(Math.atan2(tg[0]-f.pos[0],-(tg[2]-f.pos[2]))*180/Math.PI+360)%360,rel=((brg-e.hdg+540)%360)-180,x=W/2+clamp(rel*hw/90,-hw/2+5,hw/2-5);g.fillStyle='#f4f';g.beginPath();g.moveTo(x,hy+24);g.lineTo(x-6,hy+32);g.lineTo(x+6,hy+32);g.fill()}
 line(W/2,hy,W/2,hy+24,'#ff0',2);txt(String(Math.round(e.hdg)%360).padStart(3,'0')+'°',W/2,hy+44,12,'#7f7');
 if(tg){const dd=Math.hypot(tg[0]-f.pos[0],tg[2]-f.pos[2]);txt(`${G.rings?'링 '+(G.next+1):a.name} ${(dd/1000).toFixed(1)}km${G.rings?` · 고도 ${tg[1]>f.pos[1]?'↑':'↓'}${Math.abs(Math.round((tg[1]-f.pos[1])*3.281))}ft`:''}`,W/2,hy+59,11,'#fbf')}
 // 바람 화살표
 const wd=f.wind,wsp=Math.hypot(wd[0],wd[2]),wx=W-132,wy=26;box(wx-20,wy-20,40,40,'rgba(8,12,18,.5)');
 if(wsp>.5){g.save();g.translate(wx,wy);g.rotate(Math.atan2(wd[0],-wd[2])-e.hdg*Math.PI/180);line(0,12,0,-12,'#8ef',3);line(0,-12,-6,-4,'#8ef',3);line(0,-12,6,-4,'#8ef',3);g.restore()}
 txt(`${Math.round(wsp*1.944)}kt`,wx,wy+33,11,'#8ef');
 txt(Weather.metar(),W-10,H<380?74:78,10,'#cde','right');
 const gs=Math.hypot(f.vel[0],f.vel[2])*1.944;
 const st=[d.eng==='none'?'무동력':!f.engine?(f.starting?'시동 중…':'엔진 꺼짐'):`출력 ${Math.round(f.throttle*100)}%`,d.flap[2]?`플랩 ${f.flaps}/${d.flap[2]}${f.jam?' (고장)':''}`:'',d.retract?`바퀴 ${f.gearAnim>.99?'내림':f.gearAnim<.01?'올림':'작동중'}`:'',Math.abs(f.trim)>.01?`트림 ${f.trim>0?'+':''}${Math.round(f.trim*100)}`:'',`GS ${Math.round(gs)}${f.mach>.4?' · M'+f.mach.toFixed(2):''}`,`G ${f.g.toFixed(1)}`,f.ice>.02?`착빙 ${Math.round(f.ice*100)}%`:'',f.brake?'브레이크':'',f.reverse?'역추진':'',f.spoiler?'스포일러':'',f.ap.on?(f.ap.appr?'자동 착륙':'자동조종'):'',agl<2500&&!f.onGround?`지면 ${Math.round(Math.max(0,agl))}ft`:''].filter(Boolean);
 st.forEach((t,i)=>txt(t,W-10,(H<380?90:96)+i*13.5,11,/자동|브레이크|역추진/.test(t)?'#7f7':/착빙|고장/.test(t)?'#fa6':'#fff','right'));
 if(G.map)drawMap(G,e);
}
function drawMap(G,e){
 const S=Math.min(W,H)*.82,R=18000;
 if(!mapImg){mapImg=document.createElement('canvas');mapImg.width=mapImg.height=180;const m=mapImg.getContext('2d'),im=m.createImageData(180,180);for(let j=0;j<180;j++)for(let i=0;i<180;i++){const x=(i/180*2-1)*R,z=(j/180*2-1)*R,h=height(x,z),c=h<0?[36,84,120]:terrainColor(x,z,h,0).map(v=>v*255),k=(j*180+i)*4;im.data.set([c[0],c[1],c[2],255],k)}m.putImageData(im,0,0)}
 const x0=W/2-S/2,y0=H/2-S/2,P=(x,z)=>[x0+(x/R+1)*S/2,y0+(z/R+1)*S/2];g.drawImage(mapImg,x0,y0,S,S);g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(x0,y0,S,S);
 for(const a of AIRPORTS){const[x,y]=P(a.x,a.z),hl=a.len/R*S*.8;line(x-a.dx*hl,y-a.dz*hl,x+a.dx*hl,y+a.dz*hl,'#fff',4);txt(a.name,x,y-10,12,G.mid==='tour'&&a===G.target?'#f4f':'#fff')}
 (G.rings||[]).forEach((r,i)=>{if(!r.done){const[x,y]=P(r.pos[0],r.pos[2]);g.strokeStyle=i===G.next?'#ff0':'#fa0';g.beginPath();g.arc(x,y,4,0,7);g.stroke()}});
 const[x,y]=P(clamp(G.f.pos[0],-R,R),clamp(G.f.pos[2],-R,R));g.save();g.translate(x,y);g.rotate(e.hdg*Math.PI/180);g.fillStyle='#ff3030';g.beginPath();g.moveTo(0,-11);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.fill();g.restore();
}
return{draw};
})();
// ───── 버튼 ─────
function syncButtons(){
 if(!G)return;const f=G.f,d=f.d,btn=a=>$(`#hud [data-a=${a}]`),set=(a,on,show,label)=>{const b=btn(a);b.classList.toggle('on',!!on);if(show!==undefined)b.hidden=!show;if(label)b.textContent=label};
 set('brake',f.brake,d.eng!=='heli');set('gear',f.gearDown&&d.retract,d.retract);set('fdn',f.flaps,d.flap[2]>0,`플랩▼ ${f.flaps}`);set('fup',false,d.flap[2]>0);
 set('spoiler',f.spoiler,d.eng!=='heli');set('reverse',f.reverse,!!d.reverse);set('start',!!f.starting,d.eng!=='none'&&!f.engine&&f.engineOk);set('antiice',f.antiice,Weather.w.temp<5);
 set('trimu',false,d.eng!=='heli');set('trimd',false,d.eng!=='heli');
 set('ap',f.ap.on);set('appr',f.ap.appr);set('map',G.map);
 $('#thr i').style.height=f.throttle*100+'%';$('#thr span').textContent=d.eng==='heli'?'콜렉티브':d.eng==='none'?'—':'출력';$('#stickbase').hidden=opt.tilt;
 if(!$('#appanel').hidden)apPanel();
}
function engageAP(){const f=G.f,e=Q.euler(f.q);Object.assign(f.ap,{on:true,appr:false,hdg:Math.round(e.hdg),alt:Math.round(f.pos[1]*3.281/100)*100/3.281,spd:clamp(V.len(f.vel),f.d.vapp*1.15,f.d.vne*.9),integ:0,last:undefined})}
function apPanel(){
 const a=G.f.ap,row=(k,label,v)=>`<div><span>${label}</span><button data-p="${k}-">−</button><b>${v}</b><button data-p="${k}+">+</button></div>`;
 $('#appanel').innerHTML=row('h','방위',String((Math.round(a.hdg)+360)%360).padStart(3,'0')+'°')+row('a','고도',Math.round(a.alt*3.281/100)*100+' ft')+row('s','속도',Math.round(a.spd*1.944)+' kt')+'<div><button data-p="off">자동조종 끄기</button></div>';
}
$('#appanel').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b||!G)return;const p=b.dataset.p,a=G.f.ap,s=p.endsWith('+')?1:-1;Sound.play('switch');
 if(p==='off'){a.on=a.appr=false;$('#appanel').hidden=true;Sound.play('apoff')}else{a.appr=false;if(p[0]==='h')a.hdg=(Math.round(a.hdg/5)*5+s*10+360)%360;if(p[0]==='a')a.alt=Math.max(100,a.alt+s*500/3.281);if(p[0]==='s')a.spd=clamp(a.spd+s*10/1.944,G.f.d.vapp,G.f.d.vne*.95)}syncButtons()});
const ACT={
 brake:f=>f.brake=!f.brake,
 gear:f=>{if(!f.d.retract)return;if(f.onGround&&f.gearDown)return say('지상에서는 바퀴를 올릴 수 없습니다',3);f.gearDown=!f.gearDown;Sound.play('gear')},
 fdn:f=>{if(f.jam)return say('플랩이 고장 났습니다',3);if(f.flaps<f.d.flap[2]){f.flaps++;G.flapT=1.2;Sound.play('flap')}},
 fup:f=>{if(f.jam)return;if(f.flaps>0){f.flaps--;G.flapT=1.2;Sound.play('flap')}},
 spoiler:f=>f.spoiler=!f.spoiler,
 reverse:f=>{f.reverse=!f.reverse;if(f.reverse&&!f.onGround)say('역추진은 접지 후에 작동합니다',3)},
 start:f=>{f.startEngine();say('엔진 시동…',3)},
 antiice:f=>f.antiice=!f.antiice,
 trimu:f=>{f.trim=clamp(f.trim+.08,-1,1)},trimd:f=>{f.trim=clamp(f.trim-.08,-1,1)},
 ap:f=>{if(f.onGround)return say('자동 조종은 이륙 후에 켤 수 있습니다',3);if(!f.ap.on){engageAP();say('자동 조종: 방위·고도·속도 유지',4);Sound.play('chime')}$('#appanel').hidden=!$('#appanel').hidden},
 appr:f=>{if(f.ap.appr){f.ap.on=f.ap.appr=false;Sound.play('apoff');return}
  if(f.onGround||f.d.eng==='none'||f.d.eng==='heli'||!f.engine)return say(f.onGround?'비행 중에만 쓸 수 있습니다':'이 상태에서는 자동 착륙을 쓸 수 없습니다',3);
  const a=G.mid==='tour'?G.target:nearAirport(f.pos[0],f.pos[2]).a,l=rwyLocal(a,f.pos[0],f.pos[2]),dist=-a.len/2+320-l.along;
  if(dist<1200||dist>16000||Math.abs(l.across)>Math.max(500,dist*.5))return say(`자동 착륙: ${a.name} 활주로 앞쪽 1.5~15km에서 활주로를 향해 비행할 때 켜세요`,5);
  engageAP();f.ap.appr=true;f.ap.apt=a;$('#appanel').hidden=true;say(`${a.name} 자동 착륙 시작`,4);Sound.play('chime')},
 view:()=>{G.cam=(G.cam+1)%5;say(['조종석','추적','둘러보기 (화면을 끌어 회전)','관제탑','날개'][G.cam]+' 시점',2)},
 map:()=>G.map=!G.map,
 pause:()=>{G.paused=true;$('#pausem').hidden=false}
};
$('#hud').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!G)return;const a=b.dataset.a;if(ACT[a]){Sound.play('switch');ACT[a](G.f);syncButtons()}});
function drag(el,fn,end){let id=null;const m=e=>{const r=el.getBoundingClientRect();fn((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
 el.addEventListener('pointerdown',e=>{id=e.pointerId;try{el.setPointerCapture(id)}catch(x){}Sound.init();m(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===id)m(e)});
 const up=e=>{if(e.pointerId===id){id=null;end&&end()}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
function knob(){$('#stick').style.transform=`translate(${stick.x*42}px,${stick.y*42}px)`;$('#rud i').style.left=(50+rudder*42)+'%'}
function apOff(){if(G&&G.f.ap.on){G.f.ap.on=G.f.ap.appr=false;$('#appanel').hidden=true;say('자동 조종 해제',2);Sound.play('apoff');syncButtons()}}
drag($('#stickbase'),(x,y)=>{stick.x=clamp((x-.5)*2.4,-1,1);stick.y=clamp((y-.5)*2.4,-1,1);if(Math.hypot(stick.x,stick.y)>.5)apOff();knob()},()=>{stick.x=stick.y=0;knob()});
drag($('#thr'),(x,y)=>{if(!G||G.f.d.eng==='none')return;apOff();G.f.throttle=clamp(1-(y-.06)/.88,0,1);syncButtons()});
drag($('#rud'),x=>{rudder=clamp((x-.5)*2.4,-1,1);knob()},()=>{rudder=0;knob()});
{const pts=new Map();let pinch=0;const v=$('#gauges');v.addEventListener('pointerdown',e=>pts.set(e.pointerId,[e.clientX,e.clientY]));
 v.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!G)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)G.zoom=clamp(G.zoom*pinch/d,.45,3);pinch=d}else if(G.cam===2){G.orbit[0]+=dx*.008;G.orbit[1]=clamp(G.orbit[1]+dy*.006,-.3,1.4)}});
 const up=e=>{pts.delete(e.pointerId);pinch=0};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)}
// ───── 메뉴 ─────
let catSel=null;
function menu(){
 G=null;Sound.update(null,{});$('#menu').hidden=false;$('#hud').hidden=true;$('#result').hidden=true;$('#pausem').hidden=true;
 const a=AIRPORTS[opt.airport],d=PLANES[opt.plane];if(catSel===null)catSel=d.cat;
 Weather.set(opt.wx,a.hdg);Render.setSky(opt.sky);
 const chips=(key,list)=>list.map(([v,l])=>`<button class="${opt[key]===v?'on':''}" data-o="${key}" data-v="${v}">${l}</button>`).join('');
 const spec=d.eng==='heli'?'수직 이착륙':`${d.eng==='none'?'무동력':({piston:'피스톤',turboprop:'터보프롭',fan:'터보팬',jet:'제트'})[d.eng]} · 이륙 ${kt(d.vr)}kt · 접근 ${kt(d.vapp)}kt`;
 $('#menu').innerHTML=`<h1>창공 <small>SKY ISLES 2</small></h1>
 <h3>기체 (${Object.keys(PLANES).length}종) · <em>${d.name}</em> ${d.mass>=10000?(d.mass/1000).toFixed(0)+'t':d.mass+'kg'} · ${spec}</h3>
 <div class="row">${CATS.map((c,i)=>`<button class="tab ${catSel===i?'on':''}" data-c="${i}">${c}</button>`).join('')}</div>
 <div class="row">${Object.entries(PLANES).filter(([,p])=>p.cat===catSel).map(([k,p])=>`<button class="card ${opt.plane===k?'on':''}" data-o="plane" data-v="${k}"><b>${p.name}</b><small>${p.desc}</small></button>`).join('')}</div>
 <h3>비행 시작</h3><div class="row">${MISSIONS.filter(m=>allowed(m.id,d)).map(m=>{const b=store.get(m.id+'-'+opt.plane,0);return`<button class="card go" data-m="${m.id}"><b>${m.name}</b><small>${m.desc}${b?` · 최고 ${b}`:''}</small></button>`}).join('')}</div>
 <h3>날씨 · <em>${Weather.metar()}</em></h3><div class="row">${chips('wx',Object.entries(WX).map(([k,v])=>[k,v.name]))}</div>
 <h3>시간</h3><div class="row">${chips('sky',Object.entries(Render.SKIES).map(([k,v])=>[k,v.name]))}</div>
 <h3>출발 공항</h3><div class="row">${chips('airport',AIRPORTS.map((a,i)=>[i,`${a.name} (${a.len}m)`]))}</div>
 <h3>조종</h3><div class="row">${chips('assist',[[true,'보조 조종 (쉬움)'],[false,'실제 조종 (현실적)']])}<span class="gap"></span>${chips('cold',[[false,'시동 걸린 상태'],[true,'시동부터']])}<span class="gap"></span>${chips('tilt',[[false,'화면 조종간'],[true,'기울기 조종']])}<span class="gap"></span>${chips('expo',[[1,'부드러운 감도'],[0,'직선 감도']])}</div>
 <h3>그래픽</h3><div class="row">${chips('gfx',[[0,'성능 우선'],[1,'균형'],[2,'최고 화질']])}</div>`;
}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Sound.play('click');
 if(b.dataset.m)return start(b.dataset.m);
 const y=$('#menu').scrollTop;
 if(b.dataset.c!==undefined)catSel=+b.dataset.c;else{const k=b.dataset.o;let v=b.dataset.v;v=v==='true'?true:v==='false'?false:isNaN(+v)?v:+v;opt[k]=v;store.set('opt2',opt)}
 menu();$('#menu').scrollTop=y});
for(const id of['#result','#pausem'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!G)return;const a=b.dataset.a;Sound.play('click');
 if(a==='retry')start(G.mid);else if(a==='menu')menu();else if(a==='resume'){G.paused=false;$('#pausem').hidden=true}else if(a==='cont'){G.paused=false;G.done=true;$('#result').hidden=true}else if(a==='sound')b.textContent=Sound.toggle()?'소리 켜짐':'소리 꺼짐';else if(a==='recal'){tiltZero=null;G.paused=false;$('#pausem').hidden=true}});
window.addEventListener('keydown',e=>{keys[e.key]=true;if(!G)return;const m={g:'gear',f:'fdn',r:'fup',b:'brake',v:'view',m:'map',p:'ap',l:'appr',e:'start'}[e.key];if(m){ACT[m](G.f);syncButtons()}});
window.addEventListener('keyup',e=>keys[e.key]=false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.paused)ACT.pause();if(document.hidden)Sound.update(null,{})});
window.onBack=()=>{if(!G)return false;if(G.map){G.map=false;syncButtons();return true}if(!$('#pausem').hidden){$('#pausem').hidden=true;G.paused=false}else if(!$('#result').hidden)menu();else ACT.pause();return true};
try{Render.init($('#view'));menu();requestAnimationFrame(frame)}catch(e){document.body.innerHTML='<p style="padding:20px">이 기기에서 3D 화면을 시작할 수 없습니다: '+e.message+'</p>';throw e}
