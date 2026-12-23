'use strict';
// 계기판·메뉴·터치 조작
const HUD=(()=>{
const cv=$('#gauges'),g=cv.getContext('2d');let W,H;
const txt=(t,x,y,s,c,al)=>{g.font=`bold ${s}px sans-serif`;g.textAlign=al||'center';g.fillStyle=c||'#fff';g.fillText(t,x,y)};
const box=(x,y,w,h,c)=>{g.fillStyle=c||'rgba(8,12,18,.62)';g.fillRect(x,y,w,h)};
const line=(a,b,c,d,col,w)=>{g.strokeStyle=col||'#fff';g.lineWidth=w||2;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
function tape(x,y,w,h,val,step,label){
 box(x,y,w,h);g.save();g.beginPath();g.rect(x,y,w,h);g.clip();const px=h/(step*6);
 for(let v=Math.floor((val-step*3)/step)*step;v<=val+step*3.5;v+=step){const yy=y+h/2-(v-val)*px;line(x,yy,x+6,yy,'#aab',1);txt(v,x+w/2+3,yy+4,10,'#cdd')}
 g.restore();box(x-2,y+h/2-11,w+4,22,'#000');g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(x-2,y+h/2-11,w+4,22);txt(Math.round(val),x+w/2,y+h/2+5,14,'#7f7');txt(label,x+w/2,y-4,10,'#ffd');
}
function draw(G,cam){
 const d=window.devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;
 if(cv.width!==Math.round(W*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 const f=G.f,e=Q.euler(f.q),spd=V.len(f.vel)*1.944,alt=f.pos[1]*3.281,vs=f.vel[1]*196.85,agl=(f.pos[1]-groundAt(f.pos[0],f.pos[2])-f.d.gear)*3.281;
 // 조종석 테두리
 if(G.cam===0){g.fillStyle='#15181d';g.beginPath();g.moveTo(0,H);g.lineTo(0,H*.8);g.quadraticCurveTo(W*.5,H*.6,W,H*.8);g.lineTo(W,H);g.fill();line(0,H*.8,0,H*.8,'#000');g.strokeStyle='#3a4048';g.lineWidth=4;g.beginPath();g.moveTo(0,H*.8);g.quadraticCurveTo(W*.5,H*.6,W,H*.8);g.stroke();line(W*.02,0,W*.09,H*.76,'#15181d',14);line(W*.98,0,W*.91,H*.76,'#15181d',14);box(0,0,W,6,'#15181d')}
 if(G.cam===0){const cx=W/2,cy=H*.36;line(cx-30,cy,cx-10,cy,'#6f6');line(cx+10,cy,cx+30,cy,'#6f6');line(cx,cy-3,cx,cy+3,'#6f6')}
 // 자세계
 const s=Math.min(H*.27,108),ax=W/2-24,ay=H-s/2-8;
 g.save();g.beginPath();g.rect(ax-s/2,ay-s/2,s,s);g.clip();g.translate(ax,ay);g.rotate(-e.roll);const pp=s/1.0;g.translate(0,e.pitch*pp);
 box(-s*2,-s*3,s*4,s*3,'#2f7fd0');box(-s*2,0,s*4,s*3,'#8a5a2c');line(-s*2,0,s*2,0);
 for(let p=-60;p<=60;p+=10){if(!p)continue;const y=-p*Math.PI/180*pp,w=s*.16;line(-w,y,w,y,'#fff',1);txt(Math.abs(p),w+10,y+3,9)}
 g.restore();line(ax-s*.34,ay,ax-s*.12,ay,'#ff0',3);line(ax+s*.12,ay,ax+s*.34,ay,'#ff0',3);line(ax,ay-2,ax,ay+2,'#ff0',4);
 g.strokeStyle='#cdd';g.lineWidth=2;g.strokeRect(ax-s/2,ay-s/2,s,s);
 // ILS 지시
 const a=G.mid==='tour'?G.target:nearAirport(f.pos[0],f.pos[2]).a,l=rwyLocal(a,f.pos[0],f.pos[2]),dist=-a.len/2+300-l.along;
 if(dist>100&&dist<12000){const loc=Math.atan2(-l.across,dist)*180/Math.PI,gs=Math.atan2(f.pos[1]-f.d.gear-a.elev,dist)*180/Math.PI-3;
  if(Math.abs(loc)<30){const lx=ax+clamp(loc/3,-1,1)*s*.42,gy=ay+clamp(gs/1.2,-1,1)*s*.42;line(lx,ay-s*.45,lx,ay+s*.45,'#f4f',2);line(ax-s*.45,gy,ax+s*.45,gy,'#f4f',2);txt('ILS '+a.id,ax,ay-s/2-5,10,'#f8f')}}
 tape(ax-s/2-52,ay-s/2,46,s,spd,10,'속도 kt');tape(ax+s/2+6,ay-s/2,56,s,alt,100,'고도 ft');
 box(ax+s/2+66,ay-s/2,50,s);txt('승강',ax+s/2+91,ay-s/2+13,10,'#ffd');txt(Math.round(vs/10)*10,ax+s/2+91,ay+4,12,vs<-1000?'#f66':'#fff');txt('fpm',ax+s/2+91,ay+18,9,'#aab');
 // 방위
 const hw=Math.min(280,W*.34),hx=W/2-hw/2,hy=8;box(hx,hy,hw,24);g.save();g.beginPath();g.rect(hx,hy,hw,24);g.clip();
 for(let k=Math.floor((e.hdg-50)/10)*10;k<e.hdg+55;k+=10){const x=W/2+(k-e.hdg)*hw/90,n=(k+360)%360;line(x,hy,x,hy+5,'#aab',1);txt({0:'N',90:'E',180:'S',270:'W'}[n]||n/10,x,hy+18,11,n%90?'#cdd':'#ffd54a')}
 const tg=G.rings?G.rings[G.next]&&G.rings[G.next].pos:[a.x-a.dx*(a.len/2),a.elev,a.z-a.dz*(a.len/2)];
 let brg=0;if(tg){brg=(Math.atan2(tg[0]-f.pos[0],-(tg[2]-f.pos[2]))*180/Math.PI+360)%360;const rel=((brg-e.hdg+540)%360)-180,x=W/2+clamp(rel*hw/90,-hw/2+5,hw/2-5);g.fillStyle='#f4f';g.beginPath();g.moveTo(x,hy+24);g.lineTo(x-6,hy+32);g.lineTo(x+6,hy+32);g.fill()}
 g.restore();line(W/2,hy,W/2,hy+24,'#ff0',2);txt(String(Math.round(e.hdg)%360).padStart(3,'0')+'°',W/2,hy+44,12,'#7f7');
 if(tg){const dd=Math.hypot(tg[0]-f.pos[0],tg[2]-f.pos[2]);txt(`${G.rings?'링 '+(G.next+1):a.name} ${(dd/1000).toFixed(1)}km${G.rings?` · 고도 ${tg[1]>f.pos[1]?'↑':'↓'}${Math.abs(Math.round((tg[1]-f.pos[1])*3.281))}ft`:''}`,W/2,hy+59,11,'#fbf')}
 // 상태
 const st=[`출력 ${Math.round(f.throttle*100)}%${f.engineOk?'':' (정지)'}`,`플랩 ${f.flaps}`,f.d.retract?`바퀴 ${f.gearAnim>.99?'내림':f.gearAnim<.01?'올림':'작동중'}`:'',`연료 ${Math.round(f.fuel)}%`,`G ${f.g.toFixed(1)}`,f.brake?'브레이크':'',f.spoiler?'스포일러':'',f.ap.on?'자동조종':'',agl<2500&&!f.onGround?`지면 ${Math.round(Math.max(0,agl))}ft`:''].filter(Boolean);
 st.forEach((t,i)=>txt(t,W-10,66+i*14,11,/자동|브레이크/.test(t)?'#7f7':'#fff','right'));
 if(G.map)drawMap(G,e);
}
let mapImg=null;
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
 if(!G)return;const f=G.f,set=(a,on,label)=>{const b=$(`#hud [data-a=${a}]`);b.classList.toggle('on',!!on);if(label)b.textContent=label};
 set('brake',f.brake);set('gear',f.gearDown&&f.d.retract);$('#hud [data-a=gear]').hidden=!f.d.retract;set('flaps',f.flaps,`플랩 ${f.flaps}`);set('spoiler',f.spoiler);set('ap',f.ap.on);set('map',G.map);
 $('#thr i').style.height=f.throttle*100+'%';$('#stickbase').hidden=opt.tilt;
}
const ACT={
 brake:f=>f.brake=!f.brake,
 gear:f=>{if(f.onGround&&f.gearDown)return say('지상에서는 바퀴를 올릴 수 없습니다',3);f.gearDown=!f.gearDown;Sound.play('gear')},
 flaps:f=>{f.flaps=(f.flaps+1)%3},
 spoiler:f=>f.spoiler=!f.spoiler,
 ap:f=>{if(f.onGround)return say('자동 조종은 이륙 후에 켤 수 있습니다',3);f.ap.on=!f.ap.on;if(f.ap.on){const e=Q.euler(f.q);Object.assign(f.ap,{hdg:e.hdg,alt:f.pos[1],spd:Math.max(V.len(f.vel),f.d.vapp*1.2)});say('자동 조종: 현재 방위·고도·속도 유지',4)}Sound.play('chime')},
 view:()=>{G.cam=(G.cam+1)%4;say(['조종석','추적','둘러보기 (화면을 끌어 회전)','관제탑'][G.cam]+' 시점',2)},
 map:()=>G.map=!G.map,
 pause:()=>{G.paused=true;$('#pausem').hidden=false}
};
$('#hud').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!G)return;const a=b.dataset.a;if(ACT[a]){Sound.play('click');ACT[a](G.f);syncButtons()}});
// 조종간
function drag(el,fn,end){let id=null;const m=e=>{const r=el.getBoundingClientRect();fn((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)};
 el.addEventListener('pointerdown',e=>{id=e.pointerId;try{el.setPointerCapture(id)}catch(x){}Sound.init();m(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===id)m(e)});
 const up=e=>{if(e.pointerId===id){id=null;end&&end()}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
function knob(){$('#stick').style.transform=`translate(${stick.x*42}px,${stick.y*42}px)`;$('#rud i').style.left=(50+rudder*42)+'%'}
drag($('#stickbase'),(x,y)=>{stick.x=clamp((x-.5)*2.4,-1,1);stick.y=clamp((y-.5)*2.4,-1,1);if(G&&G.f.ap.on&&Math.hypot(stick.x,stick.y)>.5){G.f.ap.on=false;say('자동 조종 해제',2);syncButtons()}knob()},()=>{stick.x=stick.y=0;knob()});
drag($('#thr'),(x,y)=>{if(!G)return;G.f.throttle=clamp(1-(y-.06)/.88,0,1);if(G.f.ap.on)G.f.ap.spd=G.f.d.vapp+G.f.throttle*(G.f.d.cruise-G.f.d.vapp);syncButtons()});
drag($('#rud'),x=>{rudder=clamp((x-.5)*2.4,-1,1);knob()},()=>{rudder=0;knob()});
{let p=null;const v=$('#gauges');v.addEventListener('pointerdown',e=>p=[e.clientX,e.clientY]);v.addEventListener('pointermove',e=>{if(!p||!G||G.cam!==2)return;G.orbit[0]+=(e.clientX-p[0])*.008;G.orbit[1]=clamp(G.orbit[1]+(e.clientY-p[1])*.006,-.3,1.4);p=[e.clientX,e.clientY]});window.addEventListener('pointerup',()=>p=null)}
// ───── 메뉴 ─────
function menu(){
 G=null;Sound.update(null);$('#menu').hidden=false;$('#hud').hidden=true;$('#result').hidden=true;$('#pausem').hidden=true;
 Render.setEnv(opt.sky,opt.wx);
 const chips=(key,list)=>list.map(([v,l])=>`<button class="${opt[key]===v?'on':''}" data-o="${key}" data-v="${v}">${l}</button>`).join('');
 $('#menu').innerHTML=`<h1>창공 SKY ISLES</h1>
 <h3>기체</h3><div class="row">${Object.entries(PLANES).map(([k,p])=>`<button class="card ${opt.plane===k?'on':''}" data-o="plane" data-v="${k}"><b>${p.name}</b><small>${p.desc}</small></button>`).join('')}</div>
 <h3>출발 공항</h3><div class="row">${chips('airport',AIRPORTS.map((a,i)=>[i,`${a.name} (${a.len}m)`]))}</div>
 <h3>시간 · 날씨</h3><div class="row">${chips('sky',Object.entries(Render.SKIES).map(([k,v])=>[k,v.name]))}<span class="gap"></span>${chips('wx',Object.entries(Render.WEATHER).map(([k,v])=>[k,v.name]))}</div>
 <h3>설정</h3><div class="row">${chips('assist',[[true,'보조 조종 (쉬움)'],[false,'실제 조종 (어려움)']])}<span class="gap"></span>${chips('tilt',[[false,'화면 조종간'],[true,'기울기 조종']])}<span class="gap"></span>${chips('quality',[[1,'화질 보통'],[1.5,'화질 높음']])}</div>
 <h3>비행 시작</h3><div class="row">${MISSIONS.map(m=>{const b=store.get(m.id+'-'+opt.plane,0);return`<button class="card go" data-m="${m.id}"><b>${m.name}</b><small>${m.desc}${b?`<br>최고 ${b}점`:''}</small></button>`}).join('')}</div>`;
}
$('#menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;Sound.play('click');
 if(b.dataset.m)return start(b.dataset.m);
 const k=b.dataset.o;let v=b.dataset.v;v=v==='true'?true:v==='false'?false:isNaN(+v)?v:+v;opt[k]=v;store.set('opt',opt);const y=$('#menu').scrollTop;menu();$('#menu').scrollTop=y});
for(const id of['#result','#pausem'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||!G)return;const a=b.dataset.a;Sound.play('click');
 if(a==='retry')start(G.mid);else if(a==='menu')menu();else if(a==='resume'){G.paused=false;$('#pausem').hidden=true}else if(a==='cont'){G.paused=false;G.done=true;$('#result').hidden=true}else if(a==='sound')b.textContent=Sound.toggle()?'소리 켜짐':'소리 꺼짐';else if(a==='recal'){tiltZero=null;G.paused=false;$('#pausem').hidden=true}});
window.addEventListener('keydown',e=>{keys[e.key]=true;if(!G)return;const m={g:'gear',f:'flaps',b:'brake',v:'view',m:'map',p:'ap'}[e.key];if(m){ACT[m](G.f);syncButtons()}});
window.addEventListener('keyup',e=>keys[e.key]=false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.paused)ACT.pause();if(document.hidden)Sound.update(null)});
window.onBack=()=>{if(!G)return false;if(G.map){G.map=false;syncButtons();return true}if(!$('#pausem').hidden){$('#pausem').hidden=true;G.paused=false}else if(!$('#result').hidden)menu();else ACT.pause();return true};
try{Render.init($('#view'));menu();requestAnimationFrame(frame)}catch(e){document.body.innerHTML='<p style="padding:20px">이 기기에서 3D 화면을 시작할 수 없습니다: '+e.message+'</p>';throw e}
