'use strict';
const $=q=>document.querySelector(q);
const img=(n,w)=>`<img src="${portrait(n,OFFICERS[n].st)}" ${w?`style="width:${w}px"`:''} alt="">`;
const fmt=v=>Math.round(v).toLocaleString('ko-KR');
function show(id){for(const s of['title','main','battle'])$('#'+s).hidden=s!==id}
// 버튼: data-a="동작" 을 위임 처리
let ACT={};
function bind(el,map){el.onclick=e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;Sound.play('click');if(el.id==='top'||el.id==='panel')stopAuto();const[a,...p]=t.dataset.a.split(':');map[a]&&map[a](...p,t)}}
function modal(html,map){$('#modal').hidden=false;$('#box').innerHTML=html;$('#box').scrollTop=0;bind($('#box'),{close:closeModal,...map})}
function closeModal(){$('#modal').hidden=true}
function alertBox(title,text,face,then){modal(`<h2>${title}</h2><div class="talk">${face?img(face):''}<div>${text}</div></div><div class="row"><button data-a="ok">확인</button></div>`,{ok:()=>{closeModal();then&&then()}})}
function confirmBox(text,yes){modal(`<div class="talk">${text}</div><div class="row"><button class="sub" data-a="close">아니오</button><button data-a="yes">예</button></div>`,{yes:()=>{closeModal();yes()}})}
// ───── 저장 ─────
const KEY='samguk-save-';
function save(slot){try{localStorage.setItem(KEY+slot,JSON.stringify(S));return true}catch(e){return false}}
function peek(slot){try{return JSON.parse(localStorage.getItem(KEY+slot))}catch(e){return null}}
function loadMenu(){const slots=['auto','1','2','3'];modal(`<h2>불러오기</h2>${slots.map(s=>{const d=peek(s);return`<div class="row" style="justify-content:space-between"><span>${s==='auto'?'자동 저장':'기록 '+s} · ${d?`${d.year}년 ${d.month}월 ${d.player}`:'비어 있음'}</span><button data-a="load:${s}" ${d?'':'disabled'}>불러오기</button></div>`}).join('')}<div class="row"><button class="sub" data-a="close">닫기</button></div>`,{load:s=>{S=peek(s);closeModal();enterMain()}})}
// ───── 타이틀 ─────
function title(){
 stopAuto();
 show('title');closeModal();
 $('#title').innerHTML=`<h1>삼국 천하</h1><div class="heroes">${['유비','관우','장비','조조','손권','제갈량','여포'].map(n=>img(n)).join('')}</div><p>고전 역사 전략 · 일곱 시대의 천하쟁패</p><div class="menu">${SCENARIOS.map((s,i)=>[s,i]).sort((a,b)=>a[0].year-b[0].year).map(([s,i])=>`<button class="card" data-a="sc:${i}"><b>${s.year}년 ${s.name}</b><small>${s.desc}</small></button>`).join('')}</div><div class="row"><button data-a="load">이어하기 / 불러오기</button><button class="sub" data-a="help">게임 방법</button></div>`;
 bind($('#title'),{sc:pickFaction,load:loadMenu,help});
}
function help(){modal(`<h2>게임 방법</h2><div style="line-height:1.9">· 목표: 46개 성을 모두 차지해 천하를 통일합니다.<br>· 지도에서 <b>내 성</b>을 누르면 명령을 내릴 수 있습니다. 장수 한 명은 한 달에 한 번 행동합니다.<br>· <b>자동 내정</b>은 남은 장수에게 일을 알아서 맡깁니다. <b>전체 내정</b>은 모든 성에 적용합니다.<br>· 군량은 매달 소비되며 7월에 크게 수확합니다.<br>· 인접한 성만 공격할 수 있습니다. 전투에서는 <b>본성(★)을 점령</b>하거나 적을 전멸시키면 승리하며, 20일을 버티면 수비측이 이깁니다.<br>· 병종: 기병▶궁병▶보병▶기병 순으로 강합니다. 화공은 숲·강풍에 강하고 비에는 불가합니다.</div><div class="row"><button data-a="close">닫기</button></div>`)}
function pickFaction(i){
 const sc=SCENARIOS[i];let diff=1;
 const draw=()=>modal(`<h2>${sc.year}년 ${sc.name}</h2><p>난이도 ${['쉬움','보통','어려움'].map((d,k)=>`<button class="${k===diff?'':'sub'}" data-a="diff:${k}">${d}</button>`).join(' ')}</p><h3>세력을 선택하십시오</h3><div class="menu">${sc.factions.map(f=>{const[id,ruler,color,body]=f.split('|'),cs=body.split(';'),no=cs.reduce((s,p)=>s+(p.split(':')[1]||'').split(',').filter(Boolean).length,0);return`<button class="sub" data-a="f:${id}" style="width:150px;border-color:${color};border-width:3px">${img(ruler,54)}<br><b>${id}</b><br><small>성 ${cs.length} · 장수 ${no}</small></button>`}).join('')}</div><div class="row"><button class="sub" data-a="close">뒤로</button></div>`,{diff:k=>{diff=+k;draw()},f:id=>{newGame(i,id,diff);closeModal();enterMain();alertBox(`${sc.year}년 ${sc.name}`,sc.desc,S.fac[id].ruler)}});
 draw();
}
// ───── 지도 ─────
const MW=1700,MH=1200;let terrain=null,view={x:0,y:0,z:.6},selected=null;
function enterMain(){
 show('main');if(!terrain)terrain=drawTerrain(MW,MH);
 selected=citiesOf(S.player)[0];resize();const c=CITIES[selected],cv=$('#map');view.z=Math.max(cv.clientWidth/1100,.55);view.x=cv.clientWidth/2-c.x*view.z;view.y=cv.clientHeight/2-c.y*view.z;refresh();
}
function resize(){for(const id of['map','field']){const c=$('#'+id),d=window.devicePixelRatio||1;if(c.clientWidth){c.width=c.clientWidth*d;c.height=c.clientHeight*d}}}
function drawMap(){
 const cv=$('#map'),g=cv.getContext('2d'),d=window.devicePixelRatio||1;
 view.x=clamp(view.x,cv.clientWidth-MW*view.z-60,60);view.y=clamp(view.y,cv.clientHeight-MH*view.z-60,60);
 g.setTransform(d,0,0,d,0,0);g.fillStyle='#1b120a';g.fillRect(0,0,cv.clientWidth,cv.clientHeight);g.translate(view.x,view.y);g.scale(view.z,view.z);g.drawImage(terrain,0,0);
 g.setLineDash([9,7]);g.lineWidth=4;g.strokeStyle='rgba(90,55,20,.65)';
 for(const n in CITIES)for(const a of CITIES[n].adj)if(n<a){g.beginPath();g.moveTo(CITIES[n].x,CITIES[n].y);g.lineTo(CITIES[a].x,CITIES[a].y);g.stroke()}
 g.setLineDash([]);
 for(const n in CITIES){const c=CITIES[n],C=S.city[n],F=S.fac[C.owner],col=F?F.color:'#8d8674',s=13+c.size*4,{x,y}=c;
  if(n===selected){g.strokeStyle='#fff6c8';g.lineWidth=5;g.beginPath();g.arc(x,y,s+17,0,7);g.stroke()}
  if(selected&&S.city[selected].owner===S.player&&CITIES[selected].adj.includes(n)&&C.owner!==S.player){g.strokeStyle='#e0301e';g.lineWidth=4;g.beginPath();g.arc(x,y,s+14,0,7);g.stroke()}
  g.fillStyle=col;g.strokeStyle='#221407';g.lineWidth=3;
  g.beginPath();g.rect(x-s,y-s*.45,s*2,s*1.1);g.fill();g.stroke();
  for(let i=0;i<4;i++){g.beginPath();g.rect(x-s+i*s*.57,y-s*.8,s*.32,s*.35);g.fill();g.stroke()}
  g.fillStyle='#2a1a0c';g.beginPath();g.moveTo(x-s*.25,y+s*.65);g.lineTo(x-s*.25,y+s*.2);g.arc(x,y+s*.2,s*.25,3.14,0);g.lineTo(x+s*.25,y+s*.65);g.fill();
  if(F){g.fillStyle='#3a2410';g.fillRect(x+s*.7,y-s*2.2,3,s*1.5);g.fillStyle=col;g.beginPath();g.rect(x+s*.7+3,y-s*2.2,s*1.3,s*.9);g.fill();g.lineWidth=2;g.stroke();g.fillStyle=col==='#dddddd'?'#222':'#fff';g.font=`bold ${s*.7}px serif`;g.textAlign='center';g.fillText(C.owner[0],x+s*1.38+3,y-s*1.5)}
  g.font='bold 22px serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#f4e6bc';g.strokeText(n,x,y+s+22);g.fillStyle='#23150a';g.fillText(n,x,y+s+22);
 }
}
function initMapInput(){
 const cv=$('#map'),pts=new Map();let moved=0,pinch=0;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!pts.size)moved=0;pts.set(e.pointerId,[e.offsetX,e.offsetY])};
 cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.offsetX-p[0],dy=e.offsetY-p[1];pts.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch){zoom(d/pinch,(a[0]+b[0])/2,(a[1]+b[1])/2)}pinch=d;moved=99}else{view.x+=dx;view.y+=dy;moved+=Math.abs(dx)+Math.abs(dy);drawMap()}};
 cv.onpointerup=cv.onpointercancel=e=>{if(!pts.delete(e.pointerId))return;pinch=0;if(moved<12&&!pts.size){const x=(e.offsetX-view.x)/view.z,y=(e.offsetY-view.y)/view.z;let best=null,bd=Math.max(45,28/view.z);for(const n in CITIES){const d=Math.hypot(CITIES[n].x-x,CITIES[n].y-y);if(d<bd){bd=d;best=n}}if(best){selected=best;refresh()}}};
 cv.onwheel=e=>zoom(e.deltaY<0?1.1:.9,e.offsetX,e.offsetY);
}
function zoom(f,cx,cy){const z=clamp(view.z*f,.4,1.8),k=z/view.z;view.x=cx-(cx-view.x)*k;view.y=cy-(cy-view.y)*k;view.z=z;drawMap()}
// ───── 상단/패널 ─────
function refresh(){
 const mine=citiesOf(S.player),sum=k=>mine.reduce((s,c)=>s+S.city[c][k],0);
 $('#top').innerHTML=`<b>${S.year}년 ${S.month}월</b><span>${S.player} · 성 ${mine.length}/46</span><span>金 ${fmt(sum('gold'))}</span><span>糧 ${fmt(sum('food'))}</span><span>兵 ${fmt(sum('troops'))}</span><span class="sp"></span><button class="sub" data-a="sound">${Sound.on?'🔊':'🔇'}</button><button class="sub" data-a="officers">장수</button><button class="sub" data-a="factions">세력</button><button class="sub" data-a="history">기록</button><button class="sub" data-a="menu">저장</button><button data-a="autoall">전체 내정</button><button data-a="autorun">⏩ 자동</button><button data-a="next">다음 달 ▶</button>`;
 bind($('#top'),{sound:()=>{Sound.toggle();refresh()},officers:officerList,factions:factionList,history:()=>modal(`<h2>역사 기록</h2><div style="line-height:1.8">${S.log.join('<br>')}</div><div class="row"><button data-a="close">닫기</button></div>`),menu:saveMenu,next:endTurn,autorun:autoMenu,autoall:()=>{const out=citiesOf(S.player).flatMap(autoManage);refresh();toast(out.length?[`${out.length}건의 내정을 처리했습니다.`,...out.slice(-4)]:['행동할 장수가 없습니다.'])}});
 panel();drawMap();
}
function toast(lines){const t=$('#toast');t.innerHTML=lines.slice(-6).map(l=>`<div>${l}</div>`).join('');clearTimeout(t.tm);t.tm=setTimeout(()=>t.innerHTML='',5000)}
function panel(){
 const P=$('#panel'),cn=selected,c=CITIES[cn],C=S.city[cn],mine=C.owner===S.player,F=S.fac[C.owner],offs=offsIn(cn,C.owner).filter(n=>C.owner);
 const st=(k,v)=>`<span>${k}<b>${v}</b></span>`;
 let h=`<h2>${cn} <small>${'★'.repeat(c.size)} · ${C.owner||'공백지'}${F&&!mine?` (군주 ${F.ruler}${isAlly(S.player,C.owner)?', 동맹':''})`:''}</small></h2><div class="stats">${st('금',fmt(C.gold))}${st('군량',fmt(C.food))}${st('병사',fmt(C.troops))}${st('훈련',C.train)}${st('농업',C.agri)}${st('상업',C.com)}${st('성벽',C.wall)}${st('치안',C.order)}${st('인구',fmt(C.pop))}${st('재야 소문',offsIn(cn,null).length?'있음':'없음')}</div>`;
 if(mine)h+=`<div class="cmds">${[['dev:agri','개간'],['dev:com','상업'],['dev:wall','축성'],['dev:order','순찰'],['dev:train','훈련'],['recruit','징병'],['search','탐색'],['hire','등용'],['reward','포상'],['trade','상인'],['move','이동·수송'],['plot','계략'],['diplo','외교'],['auto','자동 내정'],['war','⚔ 출진']].map(([a,l])=>`<button data-a="${a}">${l}</button>`).join('')}</div>`;
 h+=`<h3>장수 ${offs.length}명</h3><div class="faces">${offs.map(n=>`<div class="face ${S.off[n].acted?'done':''}" data-a="info:${n}">${img(n)}${n}</div>`).join('')||'없음'}</div>`;
 P.innerHTML=h;
 const need=fn=>(...a)=>{if(!offsIn(cn,S.player).some(n=>!S.off[n].acted))return alertBox('알림','이번 달에 행동할 수 있는 장수가 없습니다.');fn(...a)};
 const done=r=>{refresh();toast([r.msg]);Sound.play(r.ok?'coin':'fail')};
 const free=()=>offsIn(cn,S.player).filter(n=>!S.off[n].acted);
 bind(P,{info:officerInfo,
  dev:need(k=>pickOfficer(DEV[k].label,free(),DEV[k].st,n=>done(doDevelop(cn,k,n)))),
  recruit:need(()=>pickOfficer('징병 담당',free(),4,n=>slider('징병 인원',Math.min(20000,C.gold*10,Math.floor(C.pop*.1)),3000,v=>done(doRecruit(cn,v,n)),v=>`금 ${Math.round(v/10)} 소요`))),
  search:need(()=>pickOfficer('탐색',free(),4,n=>{const r=doSearch(cn,n);refresh();alertBox('탐색 결과',r.msg,r.found||n)})),
  hire:need(()=>{const t=[...offsIn(cn,null),...CITIES[cn].adj.concat(cn).flatMap(a=>S.city[a].owner&&S.city[a].owner!==S.player?offsIn(a,S.city[a].owner).filter(n=>S.fac[S.city[a].owner].ruler!==n&&S.off[n].loy<90):[])];
   if(!t.length)return alertBox('등용','등용할 만한 인물이 없습니다. 먼저 탐색해 보십시오.');
   pickOfficer('등용 대상',t,null,x=>pickOfficer(`${x}에게 보낼 사자`,free(),4,n=>{const r=tryHire(x,n,S.player,cn);S.off[n].acted=true;refresh();alertBox('등용',r.msg,x)}))}),
  reward:()=>{const l=offsIn(cn,S.player).filter(n=>n!==S.fac[S.player].ruler);if(!l.length)return;pickOfficer('포상 (금 100)',l.sort((a,b)=>S.off[a].loy-S.off[b].loy),null,n=>done(doReward(cn,n)))},
  trade:()=>modal(`<h2>상인</h2><div class="row"><button data-a="t:1">군량 2000 구입 (금 200)</button><button data-a="t:0">군량 3000 매각 (금 +200)</button><button class="sub" data-a="close">닫기</button></div>`,{t:b=>{closeModal();done(doTrade(cn,+b))}}),
  move:()=>moveDialog(cn),
  plot:need(()=>pickCity('계략 대상',c.adj.filter(a=>S.city[a].owner&&S.city[a].owner!==S.player),t=>modal(`<h2>${t} 계략 (금 200)</h2><div class="row"><button data-a="k:rumor">유언비어</button><button data-a="k:burn">방화</button><button data-a="k:split">이간</button><button class="sub" data-a="close">취소</button></div>`,{k:k=>pickOfficer('계략 담당',free(),2,n=>{const r=doPlot(k,t,cn,n);refresh();alertBox('계략',r.msg,n)})}))),
  diplo:need(()=>{const l=Object.keys(S.fac).filter(f=>f!==S.player);modal(`<h2>외교</h2><table><tr><th>세력</th><th>우호</th><th>성</th><th></th></tr>${l.map(f=>`<tr><td>${f}${isAlly(S.player,f)?' 🤝':''}</td><td>${S.fac[S.player].rel[f]||30}</td><td>${citiesOf(f).length}</td><td><button data-a="d:gift:${f}">친선 300</button> <button data-a="d:ally:${f}">동맹 500</button> <button data-a="d:surrender:${f}">항복권고 1000</button></td></tr>`).join('')}</table><div class="row"><button class="sub" data-a="close">닫기</button></div>`,{d:(k,f)=>pickOfficer('사자 선택',free(),3,n=>{const r=doDiplomacy(k,f,cn,n);refresh();alertBox('외교',r.msg,n)})})}),
  auto:()=>{const out=autoManage(cn);refresh();toast(out.length?out:['행동할 장수가 없습니다.'])},
  war:need(()=>pickCity('출진 목표',c.adj.filter(a=>S.city[a].owner!==S.player),t=>{const o=S.city[t].owner;const go=()=>warDialog(cn,t);if(isAlly(S.player,o))confirmBox(`${o}와(과)의 동맹을 파기하고 공격하시겠습니까?`,()=>{delete S.fac[S.player].ally[o];delete S.fac[o].ally[S.player];go()});else go()}))
 });
}
function pickCity(titleText,list,then){if(!list.length)return alertBox(titleText,'대상이 될 인접한 성이 없습니다.');modal(`<h2>${titleText}</h2><div class="menu">${list.map(a=>`<button data-a="c:${a}" style="width:170px">${a}<br><small>${S.city[a].owner||'공백지'} · 병 ${fmt(S.city[a].troops)} · 성벽 ${S.city[a].wall}</small></button>`).join('')}</div><div class="row"><button class="sub" data-a="close">취소</button></div>`,{c:a=>{closeModal();then(a)}})}
const HEAD=['통솔','무력','지력','정치','매력'];
function offRow(n,extra){const o=S.off[n];return`<td>${img(n)}</td><td>${n}<br><small>${OFFICERS[n].skill}</small></td>${[0,1,2,3,4].map(i=>`<td>${stat(n,i)}</td>`).join('')}<td>${o.fac?o.loy:'-'}</td>${extra||''}`}
const headRow=x=>`<tr><th></th><th>이름</th>${HEAD.map((h,i)=>`<th data-a="sort:${i}">${h}</th>`).join('')}<th>충성</th>${x||''}</tr>`;
function pickOfficer(titleText,list,key,then){
 if(key!==null&&key!==undefined)list=list.slice().sort((a,b)=>stat(b,key)-stat(a,key));
 modal(`<h2>${titleText}</h2><table>${headRow()}${list.map(n=>`<tr data-a="p:${n}">${offRow(n)}</tr>`).join('')}</table><div class="row"><button class="sub" data-a="close">취소</button></div>`,{p:n=>{closeModal();then(n)},sort:i=>pickOfficer(titleText,list,+i,then)});
}
function officerInfo(n){const o=S.off[n];modal(`<div class="talk">${img(n,110)}<div><h2>${n}</h2>${HEAD.map((h,i)=>`${h} ${stat(n,i)}`).join(' · ')}<br>특기: ${OFFICERS[n].skill?`${OFFICERS[n].skill} — ${SKILL_DESC[OFFICERS[n].skill]}`:'없음'}<br>소속 ${o.fac||'재야'} · ${o.city} · 충성 ${o.fac?o.loy:'-'}<br>지휘 가능 병력 ${fmt(maxTroops(n))}</div></div><div class="row"><button data-a="close">닫기</button></div>`)}
function officerList(sort){
 const l=offsOf(S.player).sort((a,b)=>stat(b,+sort||0)-stat(a,+sort||0));
 modal(`<h2>아군 장수 ${l.length}명</h2><table>${headRow('<th>위치</th>')}${l.map(n=>`<tr data-a="i:${n}">${offRow(n,`<td>${S.off[n].city}</td>`)}</tr>`).join('')}</table><div class="row"><button data-a="close">닫기</button></div>`,{sort:officerList,i:officerInfo});
}
function factionList(){const l=Object.keys(S.fac).sort((a,b)=>citiesOf(b).length-citiesOf(a).length);modal(`<h2>천하 정세</h2><table><tr><th>세력</th><th>군주</th><th>성</th><th>장수</th><th>병력</th></tr>${l.map(f=>`<tr><td style="color:${S.fac[f].color}">■ ${f}</td><td>${S.fac[f].ruler}</td><td>${citiesOf(f).length}</td><td>${offsOf(f).length}</td><td>${fmt(citiesOf(f).reduce((s,c)=>s+S.city[c].troops,0))}</td></tr>`).join('')}</table><div class="row"><button data-a="close">닫기</button></div>`)}
function saveMenu(){modal(`<h2>저장 / 메뉴</h2><div class="row">${[1,2,3].map(i=>`<button data-a="s:${i}">기록 ${i}에 저장</button>`).join('')}</div><div class="row"><button class="sub" data-a="load">불러오기</button><button class="sub" data-a="title">타이틀로</button><button class="sub" data-a="close">닫기</button></div>`,{s:i=>{closeModal();toast([save(i)?`기록 ${i}에 저장했습니다.`:'저장에 실패했습니다.'])},load:loadMenu,title:()=>{save('auto');title()}})}
function slider(label,max,def,then,note){
 max=Math.floor(max);if(max<=0)return alertBox(label,'자원이 부족합니다.');def=Math.min(def,max);
 modal(`<h2>${label}</h2><input type="range" id="sl" min="0" max="${max}" value="${def}" step="${max>500?100:1}"><p id="sv"></p><div class="row"><button class="sub" data-a="max">최대</button><button class="sub" data-a="close">취소</button><button data-a="ok">결정</button></div>`,{ok:()=>{closeModal();then(+$('#sl').value)},max:()=>{$('#sl').value=max;upd()}});
 const upd=()=>$('#sv').textContent=`${fmt($('#sl').value)} · ${note?note(+$('#sl').value):''}`;$('#sl').oninput=upd;upd();
}
function moveDialog(cn){
 const dests=CITIES[cn].adj.filter(a=>S.city[a].owner===S.player||!S.city[a].owner);
 pickCity('이동할 성',dests,to=>{const C=S.city[cn],l=offsIn(cn,S.player).filter(n=>!S.off[n].acted),sel=new Set();
  const empty=!S.city[to].owner;
  const draw=()=>{modal(`<h2>${cn} → ${to}</h2><div class="faces">${l.map(n=>`<div class="face" data-a="p:${n}" style="opacity:${sel.has(n)?1:.4}">${img(n)}${n}</div>`).join('')||'이동 가능한 장수 없음'}</div>${['troops:병사','gold:금','food:군량'].map(s=>{const[k,n]=s.split(':');return`<p>${n} <b id="v_${k}">0</b> / ${fmt(C[k])}</p><input type="range" id="m_${k}" min="0" max="${C[k]}" value="0">`}).join('')}<div class="row"><button class="sub" data-a="close">취소</button><button data-a="ok">이동</button></div>`,{p:(n,el)=>{sel.has(n)?sel.delete(n):sel.add(n);el.style.opacity=sel.has(n)?1:.4},ok:()=>{if(empty&&!sel.size)return;const v=k=>+$('#m_'+k).value;if(empty)S.city[to].owner=S.player;const r=doMove(cn,to,[...sel],v('troops'),v('gold'),v('food'));closeModal();refresh();toast([r.msg])}});
   for(const k of['troops','gold','food'])$('#m_'+k).oninput=e=>$('#v_'+k).textContent=fmt(e.target.value)};
  draw();});
}
function warDialog(cn,to){
 const C=S.city[cn],l=offsIn(cn,S.player).filter(n=>!S.off[n].acted).sort((a,b)=>stat(b,0)+stat(b,1)-stat(a,0)-stat(a,1)),sel=new Set(l.slice(0,3)),types={};l.forEach(n=>types[n]=bestType(n));let ratio=.8;
 const draw=()=>{const cap=[...sel].reduce((s,n)=>s+maxTroops(n),0),tr=Math.round(Math.min(C.troops*ratio,cap)),food=Math.round(Math.min(C.food,tr*2));
  modal(`<h2>⚔ ${cn} → ${to} 출진</h2><p>적 병력 ${fmt(S.city[to].troops)} · 성벽 ${S.city[to].wall}</p><table>${headRow('<th>병종</th>')}${l.map(n=>`<tr class="${sel.has(n)?'sel':''}" data-a="p:${n}">${offRow(n,`<td><button class="sub" data-a="ty:${n}">${Battle.TYPE[types[n]].n}</button></td>`)}</tr>`).join('')}</table><p>병력 <b>${fmt(tr)}</b> (성 보유 ${fmt(C.troops)}) · 군량 ${fmt(food)}</p><input type="range" id="rt" min="10" max="100" value="${ratio*100}"><div class="row">최대 6명<button class="sub" data-a="close">취소</button><button data-a="go" ${sel.size&&tr>=500?'':'disabled'}>출진!</button></div>`,
   {p:n=>{sel.has(n)?sel.delete(n):sel.size<6&&sel.add(n);draw()},ty:n=>{const o=['inf','cav','arc'];types[n]=o[(o.indexOf(types[n])+1)%3];draw()},sort:()=>{},go:()=>{closeModal();const b=prepareBattle(cn,to,[...sel],tr,types,food);startBattle(b,'att',()=>{refresh();autosave()})}});
  $('#rt').onchange=e=>{ratio=e.target.value/100;draw()}};
 draw();
}
function autosave(){save('auto')}
// ───── 자동 진행 ─────
const AUTO={on:false,timer:null,speed:1,pause:true,attack:false,months:0};
const SPEEDS=[['느리게',2500],['보통',1200],['빠르게',400]];
function autoMenu(){
 const opt=(k,label,desc)=>`<div class="row" style="justify-content:space-between"><span>${label}<br><small>${desc}</small></span><button class="${AUTO[k]?'':'sub'}" data-a="o:${k}">${AUTO[k]?'켜짐':'꺼짐'}</button></div>`;
 modal(`<h2>자동 진행</h2><p>내정을 자동으로 처리하며 달을 넘깁니다. 지도 위쪽의 <b>■ 멈춤</b>을 누르면 언제든 멈춥니다.</p>${opt('pause','위급하면 멈춤','적이 쳐들어오면 멈추고 직접 지휘합니다. 끄면 수비 전투도 자동 처리합니다.')}${opt('attack','자동 출정','유리할 때 아군이 스스로 공격하고 병력을 전선으로 옮깁니다.')}<div class="row"><span>속도</span>${SPEEDS.map((s,i)=>`<button class="${i===AUTO.speed?'':'sub'}" data-a="v:${i}">${s[0]}</button>`).join('')}</div><div class="row"><button class="sub" data-a="close">취소</button><button data-a="start">▶ 시작</button></div>`,
  {o:k=>{AUTO[k]=!AUTO[k];autoMenu()},v:i=>{AUTO.speed=+i;autoMenu()},start:()=>{closeModal();startAuto()}});
}
function startAuto(){AUTO.on=true;AUTO.months=0;autoBar();AUTO.timer=setTimeout(autoTick,600)}
function stopAuto(reason){
 if(!AUTO.on)return false;AUTO.on=false;clearTimeout(AUTO.timer);autoBar();
 toast([reason||`자동 진행을 멈췄습니다. (${AUTO.months}개월 진행)`]);return true;
}
function autoBar(){
 const el=$('#autobar');el.hidden=!AUTO.on;if(!AUTO.on)return;
 el.innerHTML=`<span>⏩ 자동 진행 <b>${AUTO.months}</b>개월</span><button class="sub" data-a="speed">${SPEEDS[AUTO.speed][0]}</button><button data-a="stop">■ 멈춤</button>`;
 bind(el,{stop:()=>stopAuto(),speed:()=>{AUTO.speed=(AUTO.speed+1)%3;clearTimeout(AUTO.timer);AUTO.timer=setTimeout(autoTick,SPEEDS[AUTO.speed][1]);autoBar()}});
}
function autoTick(){
 if(!AUTO.on)return;
 // 창이 열려 있으면 닫힐 때까지 기다린다
 if(!$('#modal').hidden){AUTO.timer=setTimeout(autoTick,500);return}
 if(AUTO.attack){aiTurn(S.player);const end=checkEnd();if(end){stopAuto();return ending(end)}}
 else citiesOf(S.player).forEach(autoManage);
 AUTO.months++;endTurn();
 if(AUTO.on){autoBar();AUTO.timer=setTimeout(autoTick,SPEEDS[AUTO.speed][1])}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto()});
// ───── 턴 진행 ─────
function endTurn(){
 if(!AUTO.on)Sound.play('drum');
 const queue=Object.keys(S.fac).filter(f=>f!==S.player).sort(()=>Math.random()-.5);
 const news=S.log.length?S.log[0]:'';
 const nextFaction=()=>{
  while(queue.length){const f=queue.shift(),p=aiTurn(f);if(p.length){const b=p[0];
    if(AUTO.on&&!AUTO.pause){applyBattleAuto(b);if(checkEnd()==='lose'){stopAuto();return ending('lose')}continue}
    stopAuto('적이 쳐들어와 자동 진행을 멈췄습니다.');
    Sound.play('horn');return alertBox('⚠ 적군 내습!',`${b.atk}군이 ${b.from}에서 <b>${b.to}</b>(으)로 쳐들어옵니다!<br>적 ${fmt(b.att.reduce((s,u)=>s+u.troops,0))} vs 아군 ${fmt(b.dfn.reduce((s,u)=>s+u.troops,0))}`,b.att[0].off,()=>startBattle(b,'def',()=>{if(checkEnd()==='lose')return ending('lose');nextFaction()}))}}
  const ev=monthEnd(),i=S.log.indexOf(news),fresh=S.log.slice(0,i<0?6:i).reverse();
  if(!S.city[selected]||S.city[selected].owner!==S.player)selected=citiesOf(S.player)[0]||selected;
  const end=checkEnd();if(end)return ending(end);
  refresh();autosave();
  if(ev.length&&!AUTO.on)alertBox(`${S.year}년 ${S.month}월 소식`,ev.join('<br>'));else toast(ev.length?ev:fresh.length?fresh:[`${S.year}년 ${S.month}월이 되었습니다.`]);
 };
 nextFaction();
}
function ending(kind){
 stopAuto();
 show('main');const r=S.fac[S.player]?S.fac[S.player].ruler:null;
 modal(`<h2>${kind==='unify'?'🏯 천하 통일':'패망'}</h2><div class="talk">${r?img(r,120):''}<div>${kind==='unify'?`${S.year}년, ${r}은(는) 마침내 천하를 하나로 만들었습니다. 오랜 난세가 끝나고 백성들은 태평성대를 노래합니다.`:`${S.year}년, ${S.player}의 깃발이 꺾였습니다. 그러나 역사는 다시 도전하는 자의 것입니다.`}</div></div><div class="row"><button data-a="t">타이틀로</button></div>`,{t:title});
}
// ───── 전투 화면 ─────
let BS=null;
function startBattle(b,side,after){
 const st=Battle.create(b);BS={st,b,side,after,sel:null,mode:null,auto:false,timer:null};
 show('battle');resize();Sound.play('horn');
 if(side==='def')enemyPhase();else drawBattle();
}
const HS=()=>{const c=$('#field');return Math.min(c.clientWidth/(Battle.W+.6)/Math.sqrt(3),c.clientHeight/(Battle.H*1.5+.6))};
function hexXY(x,y){const s=HS(),c=$('#field'),w=Math.sqrt(3)*s;const ox=(c.clientWidth-w*(Battle.W+.5))/2,oy=(c.clientHeight-s*(Battle.H*1.5+.5))/2;return[ox+w*(x+.5+(y&1)*.5),oy+s*(1+y*1.5)]}
function drawBattle(){
 const{st,sel}=BS,cv=$('#field'),g=cv.getContext('2d'),d=window.devicePixelRatio||1,s=HS();
 g.setTransform(d,0,0,d,0,0);g.fillStyle='#24180c';g.fillRect(0,0,cv.clientWidth,cv.clientHeight);
 const hex=(x,y,r)=>{g.beginPath();for(let i=0;i<6;i++){const a=Math.PI/180*(60*i-90);g[i?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a))}g.closePath()};
 const reach=sel&&!sel.moved&&!sel.done&&!BS.mode?Battle.reach(st,sel):[];
 const col={p:'#a7a25c',f:'#6f8a47',m:'#97805a',r:'#4f8796',b:'#4f8796',c:'#a89a82',k:'#b8a070'};
 for(let y=0;y<Battle.H;y++)for(let x=0;x<Battle.W;x++){const[px,py]=hexXY(x,y),t=st.map[y][x],r=rng(x*31+y*97);
  hex(px,py,s);g.fillStyle=col[t];g.fill();g.strokeStyle='#3d2f17';g.lineWidth=1;g.stroke();
  if(t==='p'){g.strokeStyle='#7d7d3c';for(let i=0;i<4;i++){const a=px+(r()-.5)*s,b=py+(r()-.5)*s;g.beginPath();g.moveTo(a-3,b-3);g.lineTo(a,b);g.lineTo(a+3,b-3);g.stroke()}}
  if(t==='f')for(let i=0;i<5;i++){const a=px+(r()-.5)*s,b=py+(r()-.5)*s;g.fillStyle='#3f5e2c';g.beginPath();g.moveTo(a,b-s*.3);g.lineTo(a+s*.18,b+s*.1);g.lineTo(a-s*.18,b+s*.1);g.fill()}
  if(t==='m'){g.fillStyle='#6b5636';g.beginPath();g.moveTo(px-s*.6,py+s*.4);g.lineTo(px-s*.1,py-s*.55);g.lineTo(px+s*.2,py);g.lineTo(px+s*.4,py-s*.25);g.lineTo(px+s*.7,py+s*.4);g.fill();g.fillStyle='#eee3c8';g.beginPath();g.moveTo(px-s*.25,py-s*.25);g.lineTo(px-s*.1,py-s*.55);g.lineTo(px+s*.05,py-s*.25);g.fill()}
  if(t==='r'||t==='b'){g.strokeStyle='#bfe0e0';for(let i=0;i<3;i++){const b=py+(i-1)*s*.4;g.beginPath();g.moveTo(px-s*.45,b);g.quadraticCurveTo(px-s*.2,b-5,px,b);g.quadraticCurveTo(px+s*.2,b+5,px+s*.45,b);g.stroke()}}
  if(t==='b'){g.fillStyle='#8a5c2c';g.fillRect(px-s*.86,py-s*.28,s*1.72,s*.56);g.strokeStyle='#3a2208';for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(px+i*s*.24,py-s*.28);g.lineTo(px+i*s*.24,py+s*.28);g.stroke()}}
  if(t==='c'||t==='k'){g.strokeStyle='#5d5040';g.lineWidth=3;hex(px,py,s*.82);g.stroke();g.lineWidth=1}
  if(t==='k'){g.fillStyle='#8a1f14';g.font=`${s}px serif`;g.textAlign='center';g.fillText('★',px,py+s*.35)}
  if(reach.some(v=>v[0]===x&&v[1]===y)){hex(px,py,s*.9);g.fillStyle='rgba(255,250,190,.4)';g.fill()}
 }
 const an=BS.anim;
 for(const u of Battle.alive(st)){let[px,py]=hexXY(u.x,u.y);
  if(an){const mv=an.list.findIndex((f,i)=>i>=an.i&&f.t==='move'&&f.u===u);if(mv>=0){const f=an.list[mv],A=hexXY(...f.from),B=hexXY(...f.to),p=mv===an.i?an.p:0;px=A[0]+(B[0]-A[0])*p;py=A[1]+(B[1]-A[1])*p-Math.abs(Math.sin(p*Math.PI*3))*s*.12}
   const cur=an.list[an.i];if(cur&&cur.t==='clash'&&cur.a[0]===u.x&&cur.a[1]===u.y){const B=hexXY(...cur.d),k=Math.sin(an.p*Math.PI)*.45;px+=(B[0]-px)*k;py+=(B[1]-py)*k}
   if(cur&&cur.t==='dmg'&&cur.x===u.x&&cur.y===u.y)px+=Math.sin(an.p*38)*s*.1*(1-an.p)}
  const F=S.fac[u.side==='att'?BS.b.atk:BS.b.def],mine=u.side===BS.side;
  g.globalAlpha=u.done&&u.side===st.turn&&!an?.6:1;
  hex(px,py,s*.84);g.fillStyle=F?F.color:'#777';g.fill();g.lineWidth=u===sel?4:2;g.strokeStyle=u===sel?'#fff':mine?'#ffe27a':'#d1281c';g.stroke();
  if(u.off){let im=BS.imgs||(BS.imgs={});if(!im[u.off]){im[u.off]=new Image();im[u.off].onload=()=>BS&&drawBattle();im[u.off].src=portrait(u.off,OFFICERS[u.off].st)}if(im[u.off].complete)g.drawImage(im[u.off],px-s*.45,py-s*.68,s*.9,s*1.08)}
  g.fillStyle='#000c';g.fillRect(px-s*.66,py+s*.25,s*1.32,s*.42);g.fillStyle='#fff';g.font=`bold ${Math.max(9,s*.34)}px sans-serif`;g.textAlign='center';g.fillText(`${Battle.TYPE[u.type].i} ${Math.round(u.troops)}`,px,py+s*.57);
  if(u.conf){g.font=`${s*.6}px sans-serif`;g.fillText('💫',px+s*.5,py-s*.4)}
  g.globalAlpha=1;
  g.fillStyle='#000a';g.fillRect(px-s*.55,py-s*.92,s*1.1,s*.13);g.fillStyle=u.morale>60?'#7ee06a':u.morale>35?'#f0c040':'#f05040';g.fillRect(px-s*.55,py-s*.92,s*1.1*u.morale/100,s*.13);
  if(BS.mode&&sel&&u.side!==sel.side&&Battle.dist(sel,u)<=Battle.PLOTS[BS.mode].rg){hex(px,py,s*.95);g.strokeStyle='#ff3020';g.lineWidth=4;g.stroke()}
  else if(!BS.mode&&sel&&!sel.done&&u.side!==sel.side&&Battle.dist(sel,u)<=Battle.range(st,sel)){g.font=`${s*.55}px sans-serif`;g.fillText('⚔',px+s*.55,py-s*.35)}
 }
 if(st.weather==='비'){g.strokeStyle='rgba(190,215,255,.45)';g.lineWidth=1;const t=performance.now()/4;for(let i=0;i<90;i++){const x=(i*97)%cv.clientWidth,y=(i*53+t)%cv.clientHeight;g.beginPath();g.moveTo(x,y);g.lineTo(x-4,y+11);g.stroke()}}
 if(st.weather==='강풍'){g.strokeStyle='rgba(255,255,220,.35)';g.lineWidth=2;const t=performance.now()/3;for(let i=0;i<22;i++){const x=(i*131+t)%cv.clientWidth,y=(i*67)%cv.clientHeight;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+20,y-5,x+42,y);g.stroke()}}
 if(an)drawFx(g,s,an.list[an.i],an.p);
 else sidePanel();
}
function drawFx(g,s,f,p){
 if(!f)return;g.save();g.textAlign='center';
 const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,Math.max(0,r),0,7);g.fill()};
 if(f.t==='dmg'){const[x,y]=hexXY(f.x,f.y);g.globalAlpha=Math.min(1,2-p*2);g.font=`bold ${s*(.75+.3*Math.max(0,.3-p))}px sans-serif`;g.lineWidth=4;g.strokeStyle='#300';g.strokeText('-'+f.v,x,y-s*p);g.fillStyle='#ffe25a';g.fillText('-'+f.v,x,y-s*p);if(f.dead){g.font=`bold ${s}px serif`;g.strokeText('潰',x,y+s*.3);g.fillStyle='#ff5040';g.fillText('潰',x,y+s*.3)}}
 if(f.t==='clash'){const A=hexXY(...f.a),B=hexXY(...f.d),x=(A[0]+B[0])/2,y=(A[1]+B[1])/2;if(p>.3){const k=(p-.3)/.7;g.globalAlpha=1-k;g.strokeStyle='#fff';g.lineWidth=3;for(let i=0;i<8;i++){const a=i*Math.PI/4+.3;g.beginPath();g.moveTo(x+Math.cos(a)*s*.2,y+Math.sin(a)*s*.2);g.lineTo(x+Math.cos(a)*s*(.4+k),y+Math.sin(a)*s*(.4+k));g.stroke()}g.strokeStyle='#ffd24a';g.lineWidth=5;g.beginPath();g.arc(B[0],B[1],s*.7,-2+k*3,-.6+k*3);g.stroke()}}
 if(f.t==='arrow'){const A=hexXY(...f.a),B=hexXY(...f.d);g.strokeStyle='#2a1808';g.lineWidth=2;for(let i=0;i<7;i++){const q=clamp(p*1.5-i*.07,0,1);if(q<=0||q>=1)continue;const at=v=>[A[0]+(B[0]-A[0])*v+(i-3)*s*.1,A[1]+(B[1]-A[1])*v-Math.sin(v*Math.PI)*s*1.4+(i%3)*s*.12];const a=at(q),b=at(Math.max(0,q-.08));g.beginPath();g.moveTo(...b);g.lineTo(...a);g.stroke();dot(a[0],a[1],2.5,'#eee')}}
 if(f.t==='fire'){const[x,y]=hexXY(f.x,f.y);g.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const r=rng(i*77+3),q=(p*1.6+r())%1,dx=(r()-.5)*s*1.7,sz=s*.34*(1-q)*(.5+r());dot(x+dx*(1-q*.5),y+s*.5-q*s*1.8,sz,`rgba(255,${Math.round(220-q*190)},30,${(1-q)*(p>.8?(1-p)*5:1)*.7})`)}}
 if(f.t==='confuse'){const[x,y]=hexXY(f.x,f.y);g.font=`${s*.6}px sans-serif`;g.fillStyle='#d9a8ff';for(let i=0;i<4;i++){const a=p*9+i*Math.PI/2;g.fillText('✦',x+Math.cos(a)*s*.8,y-s*.4+Math.sin(a)*s*.3)}}
 if(f.t==='cheer'){const[x,y]=hexXY(f.x,f.y);g.globalAlpha=1-p;g.strokeStyle='#ffe27a';g.lineWidth=5;for(const k of[0,.25,.5]){g.beginPath();g.arc(x,y,s*(.3+(p+k)*2),0,7);g.stroke()}g.font=`bold ${s}px serif`;g.fillStyle='#ffe27a';g.fillText('鼓',x,y-s*p)}
 if(f.t==='fail'){const[x,y]=hexXY(f.x,f.y);g.globalAlpha=1-p*p;g.font=`bold ${s*.65}px serif`;g.lineWidth=4;g.strokeStyle='#000';g.strokeText('실패!',x,y-s*p);g.fillStyle='#ddd';g.fillText('실패!',x,y-s*p)}
 g.restore();
}
// 연출 재생: 쌓인 이벤트를 차례로 보여준 뒤 done 호출
function play(done){
 const bs=BS,list=bs.st.fx.splice(0);if(!list.length){drawBattle();return done()}
 bs.busy=true;let i=0;
 const DUR={move:260,clash:330,arrow:480,dmg:520,fire:800,confuse:600,cheer:600,fail:450};
 const next=()=>{if(BS!==bs||bs.over)return;if(i>=list.length){bs.anim=null;bs.busy=false;drawBattle();return done()}
  const f=list[i];if(f.t==='duel'){i++;return duelScene(f,next)}
  Sound.play({move:'march',clash:'clash',arrow:'arrow',dmg:f.dead?'rout':null,fire:'fire',confuse:'magic',cheer:'drum',fail:'fail'}[f.t]);
  const t0=performance.now(),dur=DUR[f.t]*(bs.auto?.5:1);
  const tick=now=>{if(BS!==bs||bs.over)return;const p=clamp((now-t0)/dur,0,1);bs.anim={list,i,p};drawBattle();if(p<1)requestAnimationFrame(tick);else{i++;next()}};
  requestAnimationFrame(tick)};
 next();
}
function duelScene(f,done){
 const bs=BS,el=document.createElement('div');el.id='duel';
 const side=(n,k)=>`<div class="du ${k}">${img(n)}<b>${n}</b><div class="hp"><i></i></div></div>`;
 el.innerHTML=`<h2>일 기 토</h2><div class="vs">${side(f.a,'l')}<span>⚔</span>${side(f.d,'r')}</div><p></p>`;document.body.appendChild(el);Sound.play('gong');
 const bars=el.querySelectorAll('.hp i'),vs=el.querySelector('.vs');let k=0,ended=false;
 const end=()=>{if(ended)return;ended=true;el.remove();if(BS===bs)done()};
 const step=()=>{if(ended)return;if(BS!==bs)return end();
  if(k<f.rounds.length){const[a,d]=f.rounds[k++];bars[0].style.width=a+'%';bars[1].style.width=d+'%';vs.classList.remove('hit');void vs.offsetWidth;vs.classList.add('hit');Sound.play('clash');el.querySelector('p').textContent=`${k}합!`;setTimeout(step,bs.auto?120:Math.max(130,1600/f.rounds.length))}
  else{el.querySelector('p').textContent=f.win?`${f.win}의 승리!`:'승부를 가리지 못했다';if(f.win){el.querySelector(f.win===f.a?'.r':'.l').classList.add('lose');Sound.play('win')}setTimeout(end,bs.auto?500:1300)}};
 el.onclick=end;setTimeout(step,600);
}
function sidePanel(){
 const{st,sel,side,b}=BS,my=st.turn===side&&!st.win&&!BS.auto&&!BS.running&&!BS.busy;
 let h=`<h2>${b.to} 공방전</h2>${st.day}/${Battle.DAYS}일 · ${st.weather} · ${side==='att'?'공격':'수비'}<br>공 ${b.atk} ${fmt(Battle.alive(st,'att').reduce((s,u)=>s+u.troops,0))}<br>수 ${b.def||'수비대'} ${fmt(Battle.alive(st,'def').reduce((s,u)=>s+u.troops,0))}`;
 if(sel&&sel.troops>0){h+=`<h3>${Battle.nm(sel)} <small>${Battle.TYPE[sel.type].n}</small></h3>병 ${fmt(sel.troops)} · 사기 ${sel.morale}`;
  if(my&&sel.side===side&&!sel.done){const foe=u=>Battle.alive(st).some(e=>e.side!==side&&Battle.dist(u,e)<=Battle.PLOTS[u.m].rg);
   h+=`<div class="cmds">${['fire','confuse','cheer','duel'].map(m=>`<button data-a="m:${m}" ${m!=='cheer'&&(!sel.off||!foe({x:sel.x,y:sel.y,m}))?'disabled':''}>${BS.mode===m?'▶':''}${Battle.PLOTS[m].n}</button>`).join('')}<button class="sub" data-a="wait">대기</button></div>`}}
 h+=`<div class="cmds"><button data-a="end" ${my?'':'disabled'}>턴 종료</button><button class="sub" data-a="auto">${BS.auto?'자동 중지':'자동 전투'}</button><button class="sub" data-a="skip">결과 보기</button>${side==='att'?'<button class="sub" data-a="retreat">퇴각</button>':''}</div><div id="blog">${st.msgs.slice(-9).reverse().join('<br>')||'아군 부대를 눌러 이동한 뒤, 적을 눌러 공격하십시오. ★ 본성을 점령하면 승리합니다.'}</div>`;
 $('#bside').innerHTML=h;
 const busy=()=>BS.busy||BS.running;
 bind($('#bside'),{m:m=>{if(busy())return;if(m==='cheer'){Battle.plot(st,BS.sel,null,'cheer');BS.mode=null}else BS.mode=BS.mode===m?null:m;after()},wait:()=>{if(busy())return;BS.sel.done=true;BS.sel=null;BS.mode=null;after()},end:()=>{if(busy())return;Battle.endSide(st);BS.sel=null;BS.mode=null;enemyPhase()},auto:()=>{BS.auto=!BS.auto;BS.sel=null;BS.auto?autoStep():drawBattle()},skip:()=>{clearTimeout(BS.timer);BS.anim=null;document.querySelector('#duel')?.remove();let n=0;while(!st.win&&n++<60)Battle.runAI(st);if(!st.win)st.win='def';finish()},retreat:()=>confirmBox('퇴각하시겠습니까?',()=>{st.win='def';finish()})});
}
function after(){play(()=>{if(BS.st.win)return finish();if(BS.sel&&(BS.sel.done||BS.sel.troops<=0))BS.sel=null;drawBattle()})}
function enemyPhase(){
 const bs=BS,st=bs.st,q=Battle.alive(st,st.turn);bs.running=true;bs.sel=null;bs.mode=null;drawBattle();
 const step=()=>{if(BS!==bs||bs.over)return;if(st.win)return finish();const u=q.shift();
  if(!u){Battle.endSide(st);bs.running=false;if(st.win)return finish();if(bs.auto||st.turn!==bs.side)return enemyPhase();return drawBattle()}
  Battle.aiUnit(st,u);play(()=>{bs.timer=setTimeout(step,bs.auto?60:160)})};
 bs.timer=setTimeout(step,300);
}
function autoStep(){if(BS.running||BS.busy||BS.st.turn!==BS.side)return drawBattle();enemyPhase()}
function fieldTap(e){
 if(!BS||BS.auto||BS.busy||BS.running)return;const{st,side}=BS;if(st.turn!==side||st.win)return;
 let best=null,bd=HS();for(let y=0;y<Battle.H;y++)for(let x=0;x<Battle.W;x++){const[px,py]=hexXY(x,y),d=Math.hypot(px-e.offsetX,py-e.offsetY);if(d<bd){bd=d;best=[x,y]}}
 if(!best)return;const u=Battle.at(st,...best),sel=BS.sel;
 if(sel&&sel.side===side&&!sel.done){
  if(u&&u.side!==side){const d=Battle.dist(sel,u);
   if(BS.mode&&d<=Battle.PLOTS[BS.mode].rg){const m=BS.mode;BS.mode=null;if(m==='duel'){if(!u.off)return;Battle.duel(st,sel,u)}else Battle.plot(st,sel,u,m);return after()}
   if(!BS.mode&&d<=Battle.range(st,sel)){Battle.attack(st,sel,u);return after()}
  }else if(!u&&!sel.moved&&Battle.reach(st,sel).some(v=>v[0]===best[0]&&v[1]===best[1])){Battle.moveUnit(st,sel,...best);if(st.map[sel.y][sel.x]==='k'&&side==='att'){st.win='att';st.msgs.push('본성 점령!')}return after()}
 }
 BS.sel=u||null;BS.mode=null;drawBattle();
}
function finish(){
 const bs=BS;if(!bs||bs.over)return;bs.over=true;bs.anim=null;document.querySelector('#duel')?.remove();clearTimeout(bs.timer);const{st,b,side}=bs;
 const res=Battle.result(st),captives=applyBattle(b,res),won=res.win===side;
 Sound.play(won?'win':'lose');
 show('main');refresh();
 const done=()=>{BS=null;refresh();bs.after()};
 alertBox(won?'🎉 승리!':'패배…',`${res.win==='att'?`${b.atk}군이 ${b.to}을(를) 점령했습니다.`:`${b.def||'수비군'}이(가) ${b.to}을(를) 지켜냈습니다.`}<br>${st.msgs.slice(-3).join('<br>')}`,S.fac[S.player]&&S.fac[S.player].ruler,()=>{
  const q=captives.filter(n=>!S.off[n].dead);
  const next=()=>{const n=q.shift();if(!n)return done();
   if(b.atk!==S.player){if(Math.random()<.4&&S.fac[b.atk]){S.off[n].fac=b.atk;S.off[n].loy=65}return next()}
   modal(`<h2>포로 ${n}</h2><div class="talk">${img(n)}<div>"죽이든 살리든 마음대로 하시오."<br>${HEAD.map((h,i)=>`${h} ${stat(n,i)}`).join(' · ')}</div></div><div class="row"><button data-a="hire">등용</button><button class="sub" data-a="free">석방</button><button class="sub" data-a="kill">처형</button></div>`,{hire:()=>{if(Math.random()<.35+stat(S.fac[S.player].ruler,4)/250){Object.assign(S.off[n],{fac:S.player,loy:68,city:b.to});alertBox('등용',`${n}: "은혜에 보답하겠습니다."`,n,next)}else alertBox('등용',`${n}: "두 주인을 섬기지 않겠소." (재야로 남습니다)`,n,next)},free:()=>{closeModal();next()},kill:()=>{S.off[n].dead=true;log(`${n}이(가) 처형되었습니다.`);closeModal();next()}})};
  next();
 });
}
$('#field').onpointerup=fieldTap;initMapInput();
window.addEventListener('resize',()=>{resize();if(!$('#main').hidden)drawMap();if(!$('#battle').hidden&&BS)drawBattle()});
window.onBack=()=>{if(stopAuto())return true;if(!$('#modal').hidden){const c=$('#box [data-a=close]');if(c){closeModal();return true}return true}if(!$('#main').hidden){saveMenu();return true}if(!$('#battle').hidden)return true;return false};
title();
