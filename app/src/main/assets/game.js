'use strict';
const CITIES={},OFFICERS={};
CITY_SRC.split('\n').forEach(l=>{const[n,x,y,size,...adj]=l.split(',');CITIES[n]={name:n,x:+x,y:+y,size:+size,adj}});
OFF_SRC.split('\n').forEach(l=>{const[n,a,b,c,d,e,skill]=l.split(',');OFFICERS[n]={name:n,st:[+a,+b,+c,+d,+e],skill:skill||''}});
// 재야 장수: 등장 연도와 도시
const HIDDEN={제갈량:[207,'양양'],방통:[207,'강릉'],서서:[201,'신야'],강유:[222,'천수'],등애:[225,'신야'],종회:[240,'허창'],사마의:[208,'낙양'],육손:[204,'오'],여몽:[196,'여남'],정봉:[210,'여강'],서성:[198,'광릉'],마속:[210,'양양'],마량:[208,'양양'],왕평:[215,'한중'],관평:[200,'업'],관흥:[218,'강릉'],장포:[218,'성도'],주창:[200,'여남'],요화:[188,'양양'],조비:[204,'업'],조창:[205,'업'],만총:[192,'복양'],위연:[200,'장사'],황충:[190,'장사'],감녕:[190,'강주'],태사자:[190,'북해'],주유:[193,'여강'],노숙:[196,'광릉'],곽가:[194,'허창'],순욱:[189,'허창'],순유:[189,'장안'],정욱:[190,'복양'],서황:[189,'낙양'],전위:[190,'진류'],허저:[190,'초'],장료:[189,'진양'],우금:[190,'북해'],악진:[189,'업'],이전:[190,'복양'],조운:[189,'남피'],법정:[195,'장안'],손책:[193,'여강'],손권:[198,'오'],장소:[193,'하비'],장굉:[193,'광릉'],제갈근:[200,'오'],방덕:[190,'천수'],마초:[192,'서량'],능통:[203,'회계'],주태:[194,'수춘'],장흠:[194,'수춘'],여포:[189,'진양'],초선:[189,'낙양'],사마휘:[195,'양양'],화타:[188,'초'],조예:[222,'허창'],조진:[208,'허창'],조휴:[208,'초'],조식:[208,'업'],조충:[206,'업'],사마사:[227,'낙양'],사마소:[230,'낙양'],곽회:[212,'진양'],진태:[225,'허창'],학소:[210,'진양'],왕쌍:[222,'장안'],양수:[200,'낙양'],진림:[190,'광릉'],종요:[192,'장안'],화흠:[195,'평원'],유엽:[197,'수춘'],장기:[200,'장안'],이통:[196,'여남'],허유:[190,'업'],곽도:[191,'업'],순심:[191,'업'],원담:[196,'남피'],원희:[196,'계'],원상:[199,'업'],고간:[196,'진양'],전예:[194,'계'],염유:[195,'계'],손환:[216,'오'],주환:[205,'오'],주연:[203,'건업'],전종:[208,'회계'],반장:[200,'여강'],마충:[210,'건업'],보즐:[202,'광릉'],고옹:[198,'오'],우번:[194,'회계'],감택:[205,'회계'],제갈각:[222,'건업'],육항:[244,'오'],장완:[214,'영릉'],비의:[216,'성도'],동윤:[218,'강릉'],양의:[211,'양양'],등지:[212,'성도'],마대:[195,'서량'],장익:[214,'강주'],장억:[214,'강주'],진도:[201,'여남'],오의:[194,'성도'],오반:[200,'진류'],황권:[194,'강주'],맹달:[196,'상용'],이회:[214,'건녕'],유봉:[208,'신야'],관색:[222,'영릉'],곽준:[205,'강릉'],유기:[200,'양양'],한현:[200,'장사'],조범:[200,'계양'],유도:[200,'영릉'],금선:[200,'무릉'],황월영:[206,'양양'],손상향:[206,'오'],견희:[200,'업'],채문희:[208,'낙양'],마운록:[210,'서량'],왕이:[210,'천수'],조앙:[196,'진류'],하후패:[222,'장안'],하후상:[210,'낙양'],문앙:[255,'초'],제갈탄:[235,'수춘'],관구검:[232,'북평'],양호:[245,'북해'],두예:[248,'장안'],왕기:[235,'북해'],진궁:[190,'복양']};
const DIED={전위:197,진궁:198,여포:198,손책:200,태사자:206,곽가:207,주유:210,순욱:212,순유:214,감녕:222,능통:217,노숙:217,조조:220,유비:223,관우:220,장비:221,여몽:220,법정:220,황충:221,마초:222,손견:192,동탁:192,원소:202,원술:199,공손찬:199,유표:208,마등:212,도겸:194,장각:184,장보:184,장량:184,파재:184,하진:189,화웅:191,이각:198,곽사:197,안량:200,문추:200,전풍:200,저수:200,국의:199,손익:204,조앙:197,하후연:219,방덕:219,우금:221,악진:218,이전:214,정욱:220,서황:227,장료:222,조인:223,하후돈:220,전예:252,엄안:215,장임:214,방통:214,황개:215,정보:215,장흠:219,주태:225,원담:205,원희:207,원상:207,고간:206,허유:204,곽도:205,엄강:192,양수:219,진림:217,유기:209,한현:220,금선:210,유봉:220,진도:237,손환:234,화타:208,초선:200};
let S=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const stat=(n,i)=>clamp(OFFICERS[n].st[i]+(S&&S.off[n]?S.off[n].bonus[i]:0),1,100);
const hasSkill=(n,k)=>OFFICERS[n].skill===k;
function newGame(scIdx,player,diff){
 const sc=SCENARIOS[scIdx];
 S={sc:scIdx,year:sc.year,month:1,player,diff:diff||1,fac:{},city:{},off:{},log:[],flags:{},over:false};
 for(const n in CITIES){const s=CITIES[n].size;S.city[n]={owner:null,gold:300*s,food:4000*s,troops:1500*s,train:40,agri:200+s*100,com:200+s*100,wall:100+s*100,order:70,pop:60000*s,horse:0}}
 sc.factions.forEach(f=>{const[id,ruler,color,body]=f.split('|');S.fac[id]={id,ruler,color,ally:{},rel:{}};
  body.split(';').forEach(p=>{const[c,list]=p.split(':'),C=S.city[c];C.owner=id;const sz=CITIES[c].size;C.troops=3000+sz*3000;C.gold=600*sz;C.food=12000*sz;
   (list||'').split(',').filter(Boolean).forEach(o=>S.off[o]=mkOff(id,c,o===ruler?100:rand(72,96)))})});
 if(sc.id==='s190'){for(const a in S.fac)for(const b in S.fac)if(a!==b&&a!=='동탁'&&b!=='동탁'&&['원소','조조','유비','손견','공손찬','원술'].includes(a)&&['원소','조조','유비','손견','공손찬','원술'].includes(b))S.fac[a].ally[b]=10}
 if(sc.id==='s208'){S.fac.유비.ally.손권=24;S.fac.손권.ally.유비=24}
 spawnHidden();
 log(`${sc.year}년, 「${sc.name}」의 막이 오릅니다. ${player}의 천하 통일 대업이 시작됩니다.`);
}
function mkOff(f,city,loy){return{fac:f,city,loy,acted:false,dead:false,bonus:[0,0,0,0,0],merit:0}}
function spawnHidden(){
 for(const n in HIDDEN){if(!OFFICERS[n]||S.off[n]||(DIED[n]&&SCENARIOS[S.sc].year>=DIED[n]))continue;const[y,c]=HIDDEN[n];if(S.year>=y&&S.year<y+40&&!(y<SCENARIOS[S.sc].year-30))S.off[n]=mkOff(null,c,0)}
}
function log(t){S.log.unshift(`[${S.year}.${S.month}] ${t}`);if(S.log.length>200)S.log.pop()}
const offsIn=(c,f)=>Object.keys(S.off).filter(n=>{const o=S.off[n];return!o.dead&&o.city===c&&o.fac===f});
const offsOf=f=>Object.keys(S.off).filter(n=>S.off[n].fac===f&&!S.off[n].dead);
const citiesOf=f=>Object.keys(S.city).filter(c=>S.city[c].owner===f);
const isAlly=(a,b)=>!!(a&&b&&S.fac[a]&&S.fac[a].ally[b]>0);
const maxTroops=n=>5000+Math.round(stat(n,0)*60)+(S.fac[S.off[n].fac]&&S.fac[S.off[n].fac].ruler===n?3000:0);
function bestFor(list,i){return list.slice().sort((a,b)=>stat(b,i)-stat(a,i))[0]}
// ───── 내정 ─────
const DEV={agri:{label:'개간',st:3,cost:100,max:999},com:{label:'상업',st:3,cost:100,max:999},wall:{label:'축성',st:0,cost:100,max:999},order:{label:'순찰',st:1,cost:50,max:100},train:{label:'훈련',st:0,cost:0,max:100}};
function gain(off,i){const o=S.off[off];o.merit+=10;if(Math.random()<.08&&stat(off,i)<100){o.bonus[i]++;return` (${['통솔','무력','지력','정치','매력'][i]} +1)`}return''}
function doDevelop(cn,key,off){
 const C=S.city[cn],d=DEV[key];if(C.gold<d.cost)return{ok:false,msg:'금이 부족합니다.'};
 C.gold-=d.cost;S.off[off].acted=true;
 let v=Math.round((stat(off,d.st)/4+rand(3,9))*(hasSkill(off,'왕좌')?1.5:1));
 if(key==='order')v=Math.round(v/2)+3;
 if(key==='train')v=Math.max(5,Math.round(v*.8*Math.min(1,8000/Math.max(C.troops,1))));
 const before=C[key];C[key]=Math.min(d.max,C[key]+v);
 return{ok:true,msg:`${off}의 ${d.label}: ${before} → ${C[key]}${gain(off,d.st)}`};
}
function doRecruit(cn,n,off){
 const C=S.city[cn];n=Math.min(n,Math.floor(C.gold*10),Math.floor(C.pop*.1));
 if(n<100)return{ok:false,msg:'금 또는 인구가 부족합니다.'};
 const got=Math.round(n*(.75+stat(off,4)/300));
 C.gold-=Math.round(n/10);C.pop-=got;C.train=Math.round((C.train*C.troops+20*got)/(C.troops+got));C.troops+=got;C.order=Math.max(0,C.order-Math.round(n/500));S.off[off].acted=true;
 return{ok:true,msg:`${off}이(가) 병사 ${got}명을 모았습니다.${gain(off,4)}`};
}
function doSearch(cn,off){
 S.off[off].acted=true;const me=S.off[off].fac,C=S.city[cn];
 const hidden=offsIn(cn,null);
 if(hidden.length&&Math.random()<.35+stat(off,4)/200){const t=hidden[0],r=tryHire(t,off,me,cn);return{ok:true,msg:r.msg,found:t}}
 const roll=Math.random();
 if(roll<.25){const g=rand(100,400);C.gold+=g;return{ok:true,msg:`${off}이(가) 금 ${g}을 발견했습니다.`}}
 if(roll<.35){const f=rand(1000,4000);C.food+=f;return{ok:true,msg:`${off}이(가) 군량 ${f}을 확보했습니다.`}}
 if(roll<.40){const i=rand(0,4),names=['손자병법','청룡보도','육도삼략','춘추좌씨전','백옥 노리개'];S.off[off].bonus[i]+=3;return{ok:true,msg:`${off}이(가) 「${names[i]}」을(를) 얻었습니다! ${['통솔','무력','지력','정치','매력'][i]} +3`}}
 return{ok:true,msg:hidden.length?`${off}: 인재의 소문을 들었으나 만나지 못했습니다.`:`${off}: 아무것도 찾지 못했습니다.`};
}
function hireChance(target,recruiter,me){
 const t=S.off[target],ruler=S.fac[me].ruler;
 let p=.15+stat(recruiter,4)/250+stat(ruler,4)/250;
 if(hasSkill(ruler,'인덕'))p+=.15;
 if(t.fac)p=p-t.loy/100+.15;
 if(target==='제갈량')p=ruler==='유비'?p:p*.15;
 return clamp(p,t.fac&&t.loy>=95?0:.03,.95);
}
function tryHire(target,recruiter,me,cn){
 const t=S.off[target];if(t.fac&&S.fac[t.fac].ruler===target)return{ok:false,msg:'군주는 등용할 수 없습니다.'};
 if(Math.random()<hireChance(target,recruiter,me)){t.fac=me;t.city=cn;t.loy=rand(68,90);t.acted=true;log(`${target}이(가) ${me}군에 합류했습니다.`);return{ok:true,msg:`${target}: "이 한 몸, 주공께 맡기겠습니다." 등용 성공!`}}
 return{ok:false,msg:`${target}: "아직은 뜻이 없소." 등용 실패.`};
}
function doReward(cn,target){const C=S.city[cn];if(C.gold<100)return{ok:false,msg:'금이 부족합니다.'};C.gold-=100;const o=S.off[target];o.loy=Math.min(100,o.loy+rand(6,14));return{ok:true,msg:`${target}의 충성이 ${o.loy}이 되었습니다.`}}
function doTrade(cn,buy){const C=S.city[cn];if(buy){if(C.gold<200)return{ok:false,msg:'금이 부족합니다.'};C.gold-=200;C.food+=2000;return{ok:true,msg:'금 200으로 군량 2000을 샀습니다.'}}if(C.food<3000)return{ok:false,msg:'군량이 부족합니다.'};C.food-=3000;C.gold+=200;return{ok:true,msg:'군량 3000을 금 200에 팔았습니다.'}}
function doMove(from,to,names,troops,gold,food){
 const A=S.city[from],B=S.city[to];troops=clamp(troops,0,A.troops);gold=clamp(gold,0,A.gold);food=clamp(food,0,A.food);
 if(troops)B.train=Math.round((B.train*B.troops+A.train*troops)/(B.troops+troops));
 A.troops-=troops;B.troops+=troops;A.gold-=gold;B.gold+=gold;A.food-=food;B.food+=food;
 names.forEach(n=>{S.off[n].city=to;S.off[n].acted=true});
 return{ok:true,msg:`${from} → ${to}: 장수 ${names.length}명, 병 ${troops}, 금 ${gold}, 량 ${food} 이동`};
}
// ───── 외교·계략 ─────
function doDiplomacy(kind,target,cn,off){
 const me=S.off[off].fac,C=S.city[cn],F=S.fac[me],T=S.fac[target],cost={gift:300,ally:500,surrender:1000}[kind];
 if(C.gold<cost)return{ok:false,msg:`금 ${cost}이 필요합니다.`};
 C.gold-=cost;S.off[off].acted=true;const rel=F.rel[target]||30;
 if(kind==='gift'){F.rel[target]=T.rel[me]=Math.min(100,rel+10+Math.round(stat(off,3)/8));return{ok:true,msg:`${target}와(과)의 우호가 ${F.rel[target]}이 되었습니다.`}}
 const power=f=>citiesOf(f).reduce((s,c)=>s+S.city[c].troops,0)+1;
 if(kind==='ally'){const p=rel/120+stat(off,3)/300;if(Math.random()<p){F.ally[target]=T.ally[me]=12;log(`${me}와(과) ${target}이(가) 동맹을 맺었습니다.`);return{ok:true,msg:'동맹 성립! (12개월)'}}return{ok:false,msg:'동맹 제안이 거절되었습니다. 예물로 우호를 높여 보십시오.'}}
 if(citiesOf(target).length<=2&&power(me)>power(target)*5&&Math.random()<(stat(off,3)+stat(off,4))/300){
  citiesOf(target).forEach(c=>S.city[c].owner=me);offsOf(target).forEach(n=>{S.off[n].fac=me;S.off[n].loy=65});delete S.fac[target];log(`${target}세력이 ${me}에게 항복했습니다!`);return{ok:true,msg:`${target}이(가) 항복했습니다!`}}
 return{ok:false,msg:'"어찌 무릎을 꿇겠는가!" 권고가 거절되었습니다. (상대 성 2개 이하, 병력 5배 이상 필요)'};
}
function doPlot(kind,targetCity,cn,off){
 const C=S.city[cn],T=S.city[targetCity];if(C.gold<200)return{ok:false,msg:'금 200이 필요합니다.'};
 C.gold-=200;S.off[off].acted=true;
 const defs=offsIn(targetCity,T.owner),guard=defs.length?Math.max(...defs.map(n=>stat(n,2))):30;
 const p=clamp(.5+(stat(off,2)-guard)/100+(hasSkill(off,'신산')?.25:hasSkill(off,'귀모')?.12:0),.05,.95);
 if(Math.random()>p)return{ok:false,msg:'계략이 간파되었습니다.'};
 if(kind==='rumor'){const v=rand(12,25);T.order=Math.max(0,T.order-v);return{ok:true,msg:`유언비어 성공! ${targetCity}의 치안 -${v}`}}
 if(kind==='burn'){const v=Math.round(T.food*.25);T.food-=v;return{ok:true,msg:`방화 성공! ${targetCity}의 군량 ${v} 소실`}}
 const cand=defs.filter(n=>S.fac[T.owner].ruler!==n);if(!cand.length)return{ok:false,msg:'이간할 상대가 없습니다.'};
 const t=cand.sort((a,b)=>S.off[a].loy-S.off[b].loy)[0],v=rand(10,22);S.off[t].loy=Math.max(0,S.off[t].loy-v);return{ok:true,msg:`이간 성공! ${t}의 충성 -${v} (현재 ${S.off[t].loy})`};
}
// 자동 내정: 남은 장수에게 알맞은 일을 맡긴다
function autoManage(cn){
 const C=S.city[cn],f=C.owner,out=[];
 for(const n of offsIn(cn,f).filter(n=>!S.off[n].acted)){
  const low=offsIn(cn,f).find(m=>S.off[m].loy<70&&S.fac[f].ruler!==m);
  if(low&&C.gold>400)doReward(cn,low);
  let r;const front=CITIES[cn].adj.some(a=>S.city[a].owner!==f);
  if(C.order<70&&C.gold>=50)r=doDevelop(cn,'order',n);
  else if(front&&C.troops<12000&&C.gold>=500&&C.food>C.troops*2)r=doRecruit(cn,3000,n);
  else if(C.train<70&&C.troops>0)r=doDevelop(cn,'train',n);
  else if(offsIn(cn,null).length&&Math.random()<.5)r=doSearch(cn,n);
  else if(C.gold>=100)r=doDevelop(cn,front&&C.wall<400&&Math.random()<.4?'wall':C.agri<=C.com?'agri':'com',n);
  else r=doSearch(cn,n);
  if(r&&r.msg)out.push(r.msg);
 }
 return out;
}
// ───── 전쟁 ─────
function makeArmy(cn,names,total,type){
 const C=S.city[cn],units=[];let left=Math.min(total,C.troops);
 const cap=names.reduce((s,n)=>s+maxTroops(n),0),want=Math.min(left,cap);
 names.forEach(n=>{const t=Math.round(want*maxTroops(n)/cap);units.push({off:n,troops:t,type:type?type[n]||bestType(n):bestType(n),train:C.train})});
 C.troops-=units.reduce((s,u)=>s+u.troops,0);if(C.troops<0)C.troops=0;
 return units;
}
function bestType(n){const h=hash(n)%3;if(hasSkill(n,'기신')||hasSkill(n,'무쌍'))return'cav';if(hasSkill(n,'궁신'))return'arc';return['inf','cav','arc'][h]}
function defenders(cn){
 const C=S.city[cn],list=(C.owner?offsIn(cn,C.owner):[]).sort((a,b)=>stat(b,0)-stat(a,0)).slice(0,6);
 if(!list.length){const t=C.troops;C.troops=0;return[{off:null,troops:Math.max(t,500),type:'inf',train:C.train}]}
 return makeArmy(cn,list,C.troops);
}
function prepareBattle(from,to,names,troops,types,food){
 const A=S.city[from],atk=A.owner,def=S.city[to].owner;
 A.food-=Math.min(A.food,food);names.forEach(n=>S.off[n].acted=true);
 const b={from,to,atk,def,att:makeArmy(from,names,troops,types),dfn:defenders(to),food,wall:S.city[to].wall};
 log(`${atk}군이 ${from}에서 ${to}(${def||'공백지'})(으)로 출진했습니다.`);
 return b;
}
// 전투 결과 적용. result:{win:'att'|'def', att:units, dfn:units}
function applyBattle(b,res){
 const T=S.city[b.to],A=S.city[b.from],captives=[];
 const sum=u=>u.reduce((s,x)=>s+Math.max(0,Math.round(x.troops)),0);
 T.wall=Math.max(50,T.wall-rand(20,60));T.order=Math.max(20,T.order-rand(10,20));
 if(res.win==='att'){
  const home=CITIES[b.to].adj.filter(c=>S.city[c].owner===b.def&&b.def);
  const dlist=b.def?offsIn(b.to,b.def):[];T.owner=b.atk;
  dlist.forEach(n=>{const o=S.off[n],ruler=S.fac[b.def].ruler===n;const slain=res.slain&&res.slain.includes(n);if(slain){o.dead=true;return}
   if(Math.random()<(ruler?.25:.45)||(!home.length&&Math.random()<.7)){captives.push(n)}else if(home.length){o.city=home[0]}else{o.fac=null;o.loy=0}});
  b.att.forEach(u=>{if(!S.off[u.off].dead)S.off[u.off].city=b.to});
  T.troops=sum(b.att);T.train=b.att[0].train;
  const lootF=Math.round(b.food*.6);T.food+=lootF;
  log(`${b.atk}군이 ${b.to}을(를) 점령했습니다!`);
  captives.forEach(n=>{S.off[n].city=b.to;S.off[n].fac=null;S.off[n].loy=0;S.off[n].was=b.def});
 }else{
  T.troops=sum(b.dfn);
  if(A.owner===b.atk){A.troops+=sum(b.att);A.food+=Math.round(b.food*.3)}
  log(`${b.to} 공방전에서 ${b.def||'수비군'}이(가) ${b.atk}군을 격퇴했습니다.`);
 }
 (res.slain||[]).forEach(n=>{if(S.off[n]&&!S.off[n].dead){S.off[n].dead=true;log(`${n}이(가) 전사했습니다.`)}});
 if(b.def)checkFaction(b.def);checkFaction(b.atk);
 return captives;
}
function checkFaction(f){
 const F=S.fac[f];if(!F)return;
 if(!citiesOf(f).length){offsOf(f).forEach(n=>{S.off[n].fac=null;S.off[n].loy=0});delete S.fac[f];for(const k in S.fac)delete S.fac[k].ally[f];log(`${f}세력이 멸망했습니다.`);return}
 const R=S.off[F.ruler];
 if(!R||R.dead||R.fac!==f){const h=offsOf(f).sort((a,b)=>stat(b,4)+stat(b,0)-stat(a,4)-stat(a,0))[0];
  if(h){F.ruler=h;S.off[h].loy=100;log(`${h}이(가) ${f}세력의 뒤를 이었습니다.`)}else{citiesOf(f).forEach(c=>S.city[c].owner=null);delete S.fac[f];log(`${f}세력이 와해되었습니다.`)}}
}
// ───── AI ─────
function aiTurn(f){
 const pending=[];if(!S.fac[f])return pending;
 for(const cn of citiesOf(f)){
  const C=S.city[cn];
  const free=()=>offsIn(cn,f).filter(n=>!S.off[n].acted);
  // 후방에서 전선으로
  const enemyAdj=CITIES[cn].adj.filter(a=>S.city[a].owner!==f&&!isAlly(f,S.city[a].owner));
  if(!enemyAdj.length){
   const front=CITIES[cn].adj.find(a=>S.city[a].owner===f&&CITIES[a].adj.some(z=>S.city[z].owner!==f))||CITIES[cn].adj.find(a=>S.city[a].owner===f);
   if(front&&Math.random()<.4){const mv=free().slice(1);doMove(cn,front,mv,Math.max(0,C.troops-2000),Math.max(0,C.gold-500),Math.max(0,C.food-5000))}
  }else if(free().length){
   const tgt=enemyAdj.slice().sort((a,b)=>S.city[a].troops-S.city[b].troops)[0],T=S.city[tgt];
   const gen=free().sort((a,b)=>stat(b,0)+stat(b,1)-stat(a,0)-stat(a,1)).slice(0,5);
   const power=Math.min(C.troops*.85,gen.reduce((s,n)=>s+maxTroops(n),0));
   const need=(T.troops+T.wall*5+1500)*[1.8,1.45,1.2][S.diff];
   const peace=S.month+(S.year-SCENARIOS[S.sc].year)*12<=(T.owner===S.player?[10,6,3][S.diff]:2);
   if(!peace&&power>need&&power>4000&&C.food>power&&Math.random()<(T.owner?.35:.7)){
    const b=prepareBattle(cn,tgt,gen,Math.round(power),null,Math.round(Math.min(C.food*.6,power*2)));
    pending.push(b);if(b.def===S.player)return pending;
    applyBattleAuto(b);pending.pop();continue;
   }
  }
  autoManage(cn);
  // 인재 수색과 포로·재야 등용
  if(C.troops<8000&&C.gold>800){const o=offsIn(cn,f)[0];if(o){const n=Math.min(2500,C.gold*5);C.gold-=Math.round(n/10);C.troops+=n}}
 }
 return pending;
}
function applyBattleAuto(b){
 const res=Battle.simulate(b);const cap=applyBattle(b,res);
 cap.forEach(n=>{if(!S.fac[b.atk]||S.off[n].dead)return;const r=S.fac[b.atk].ruler;if(Math.random()<.35+stat(r,4)/300){S.off[n].fac=b.atk;S.off[n].loy=65}});
}
// ───── 월말 ─────
function monthEnd(){
 const ev=[];
 for(const cn in S.city){const C=S.city[cn];if(!C.owner){continue}
  const bonus=C.owner===S.player?1:[.9,1,1.2][S.diff];
  C.gold+=Math.round((C.com*.5+C.pop/1500)*(C.order/100)*bonus);
  C.food+=Math.round(C.agri*1.2*(C.order/100)*bonus);
  if(S.month===7){const h=Math.round(C.agri*14*(.6+C.order/250)*bonus);C.food+=h}
  const eat=Math.round(C.troops*.12);if(C.food>=eat)C.food-=eat;else{C.food=0;const d=Math.round(C.troops*.1);C.troops-=d;if(C.owner===S.player)ev.push(`${cn}: 군량 부족으로 병사 ${d}명이 이탈했습니다!`)}
  C.gold=Math.round(C.gold-Math.min(C.gold,offsIn(cn,C.owner).length*8));
  C.pop+=Math.round(C.pop*.004*(C.order-40)/60);
  if(Math.random()<.3)C.order=Math.max(0,C.order-rand(1,4));
  if(Math.random()<.006){const k=rand(0,3);let m;
   if(k===0){C.agri=Math.round(C.agri*.8);C.food=Math.round(C.food*.7);m=`${cn}에 메뚜기 떼가 덮쳤습니다!`}
   else if(k===1){C.troops=Math.round(C.troops*.85);C.pop=Math.round(C.pop*.92);m=`${cn}에 역병이 돌았습니다!`}
   else if(k===2){C.food+=8000;m=`${cn}에 풍년이 들었습니다!`}
   else{C.gold+=600;m=`${cn}의 호상이 금 600을 바쳤습니다.`}
   if(C.owner===S.player)ev.push(m)}
 }
 for(const n in S.off){const o=S.off[n];o.acted=false;if(!o.fac||o.dead||!S.fac[o.fac]||S.fac[o.fac].ruler===n)continue;
  if(Math.random()<.15)o.loy=Math.max(0,o.loy-1);
  if(o.loy<40&&Math.random()<.1){if(o.fac===S.player)ev.push(`${n}이(가) 불만을 품고 떠났습니다.`);o.fac=null;o.loy=0}}
 for(const k in S.fac){const F=S.fac[k];for(const a in F.ally){if(--F.ally[a]<=0)delete F.ally[a]}}
 S.month++;if(S.month>12){S.month=1;S.year++;spawnHidden();
  for(const n in S.off){const o=S.off[n];if(o.fac===null&&!o.dead&&Math.random()<.04){const fs=Object.keys(S.fac).filter(f=>f!==S.player);const f=fs[rand(0,fs.length-1)];const cs=f&&citiesOf(f);if(cs&&cs.length){o.fac=f;o.city=cs[rand(0,cs.length-1)];o.loy=75}}}}
 ev.push(...historyEvents());
 ev.forEach(log);return ev;
}
function historyEvents(){
 const out=[],once=(k,c,fn)=>{if(!S.flags[k]&&c){S.flags[k]=1;const m=fn();if(m)out.push(m)}};
 const has=(n,f)=>S.off[n]&&!S.off[n].dead&&S.off[n].fac===f;
 once('oath',has('유비',S.fac.유비&&'유비')&&has('관우','유비')&&has('장비','유비'),()=>{['관우','장비'].forEach(n=>S.off[n].loy=100);return'【도원결의】 "한날한시에 태어나지 못했으나, 한날한시에 죽기를 원하노라!"'});
 once('visit',S.year>=207&&S.fac.유비&&S.off.제갈량&&!S.off.제갈량.fac&&S.off.제갈량.city&&S.city[S.off.제갈량.city]&&citiesOf('유비').length>0,()=>{const c=citiesOf('유비')[0];Object.assign(S.off.제갈량,{fac:'유비',city:c,loy:100});return'【삼고초려】 와룡 제갈량이 마침내 초려를 나와 유비를 따릅니다!'});
 once('chaos',S.year>=189&&SCENARIOS[S.sc].year<189&&S.fac.한실&&has('동탁','한실'),()=>'【십상시의 난】 낙양이 혼란에 빠지고 동탁의 군세가 커집니다.');
 once('emperor',S.year>=196&&S.fac.조조&&S.city.허창.owner==='조조',()=>{citiesOf('조조').forEach(c=>{S.city[c].order=Math.min(100,S.city[c].order+15);S.city[c].gold+=500});return'【천자 봉대】 조조가 천자를 허창으로 모셨습니다. 조조 영내의 민심이 안정됩니다.'});
 once('chibi',S.year===208&&S.month===12&&S.fac.조조&&S.fac.손권&&isAlly('손권','유비'),()=>{citiesOf('조조').filter(c=>['강릉','양양','신야','강하'].includes(c)).forEach(c=>S.city[c].troops=Math.round(S.city[c].troops*.7));return'【적벽대전】 장강이 불타오릅니다! 남하한 조조군이 큰 피해를 입었습니다.'});
 once('chushi',S.year>=227&&S.fac.촉&&has('제갈량','촉'),()=>{citiesOf('촉').forEach(c=>{S.city[c].train=Math.min(100,S.city[c].train+20);S.city[c].order=Math.min(100,S.city[c].order+10)});return'【출사표】 "신 량이 아뢰옵니다. 선제께서 창업하신 뜻을 반도 이루지 못하시고…" 촉군의 사기가 드높아집니다.'});
 once('seal',S.year>=197&&S.fac.원술,()=>{citiesOf('원술').forEach(c=>S.city[c].order=Math.max(0,S.city[c].order-30));return'【참칭】 원술이 황제를 자칭하였습니다. 원술 영내의 민심이 크게 흔들립니다.'});
 once('wind',S.year>=208&&S.month===11&&S.fac.손권&&S.fac.조조,()=>'【동남풍】 장강에 때아닌 동남풍이 붑니다. 화공에 유리한 계절입니다.');
 return out;
}
function checkEnd(){
 if(!S.fac[S.player]||!citiesOf(S.player).length)return'lose';
 if(citiesOf(S.player).length===Object.keys(S.city).length)return'unify';
 return null;
}
