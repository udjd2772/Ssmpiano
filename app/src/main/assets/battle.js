'use strict';
const Battle=(()=>{
const W=13,H=9,DAYS=20;
const TYPE={inf:{n:'보병',mv:3,rg:1,i:'步'},cav:{n:'기병',mv:5,rg:1,i:'騎'},arc:{n:'궁병',mv:3,rg:2,i:'弓'}};
const RIVER=new Set(['강릉','강하','시상','건업','광릉','영안','장사','여강','오','양양','수춘','평원','복양']);
const HILLY=new Set(['한중','자동','성도','영안','무도','천수','상용','건녕','홍농','상당','진양','회계','영릉','계양','무릉','남중']);
const cube=(x,y)=>{const q=x-(y-(y&1))/2;return[q,y,-q-y]};
const dist=(a,b)=>{const p=cube(a.x,a.y),q=cube(b.x,b.y);return Math.max(...p.map((v,i)=>Math.abs(v-q[i])))};
const nbr=(x,y)=>(y&1?[[1,0],[-1,0],[0,-1],[1,-1],[0,1],[1,1]]:[[1,0],[-1,0],[-1,-1],[0,-1],[-1,1],[0,1]]).map(([a,b])=>[x+a,y+b]).filter(([a,b])=>a>=0&&b>=0&&a<W&&b<H);
const sk=(u,k)=>u.off&&OFFICERS[u.off].skill===k;
const ab=(u,i)=>u.off?stat(u.off,i):40;
const nm=u=>u.off||'수비대';
function create(b){
 const r=rng(hash(b.to)),map=[];
 for(let y=0;y<H;y++){map.push([]);for(let x=0;x<W;x++){const v=r(),hill=HILLY.has(b.to);map[y].push(v<(hill?.17:.05)?'m':v<(hill?.35:.22)?'f':'p')}}
 if(RIVER.has(b.to))for(let y=0;y<H;y++){const x=5+(y>4?1:0);map[y][x]=(y===2||y===6)?'b':'r'}
 for(const[x,y]of[[9,3],[9,4],[9,5],[10,2],[10,6],[10,3],[10,5],[11,4],[11,3],[11,5]])map[y][x]='c';
 map[4][11]='k';
 for(let y=0;y<H;y++)for(const x of[0,1])if(map[y][x]!=='p')map[y][x]='p';
 const st={b,map,units:[],day:1,turn:'att',win:null,slain:[],msgs:[],fx:[],weather:'맑음',food:b.food};
 const ap=[[1,4],[1,2],[1,6],[0,3],[0,5],[0,1]],dp=[[11,4],[9,4],[10,2],[10,6],[9,3],[9,5]];
 const add=(list,side,pos)=>list.slice(0,6).forEach((u,i)=>st.units.push({...u,max:u.troops,side,x:pos[i][0],y:pos[i][1],morale:clamp(60+Math.round(u.train/4)+(u.off&&S.fac[side==='att'?b.atk:b.def]&&hasSkill(S.fac[side==='att'?b.atk:b.def].ruler,'인덕')?10:0),0,100),done:false,moved:false,conf:0,src:u}));
 add(b.att,'att',ap);add(b.dfn,'def',dp);
 return st;
}
const alive=(st,side)=>st.units.filter(u=>u.troops>0&&(!side||u.side===side));
const at=(st,x,y)=>alive(st).find(u=>u.x===x&&u.y===y);
function cost(st,u,x,y){const t=st.map[y][x];return t==='f'?2:t==='m'?(u.type==='cav'?4:3):t==='r'?(sk(u,'수군')?1:3):1}
function reach(st,u){
 const best={[u.x+','+u.y]:0},q=[[u.x,u.y]],mv=TYPE[u.type].mv;
 while(q.length){const[x,y]=q.shift();for(const[a,b]of nbr(x,y)){const o=at(st,a,b);if(o&&o.side!==u.side)continue;
  let c=best[x+','+y]+cost(st,u,a,b);const k=a+','+b;
  if(c>mv&&x===u.x&&y===u.y)c=mv;
  if(c<=mv&&(best[k]===undefined||c<best[k])){best[k]=c;q.push([a,b])}}}
 return Object.keys(best).map(k=>k.split(',').map(Number)).filter(([x,y])=>{const o=at(st,x,y);return!o||o===u});
}
const range=(st,u)=>TYPE[u.type].rg+(u.type==='arc'&&sk(u,'궁신')?1:0);
function power(st,u,atk){
 let p=(ab(u,0)*.65+ab(u,1)*.35+20)*(1+u.train/200)*(.6+u.morale/200);
 const t=st.map[u.y][u.x];
 if(atk){if(sk(u,'신장')||sk(u,'패왕'))p*=1.15;if(sk(u,'무쌍'))p*=1.25;if(sk(u,'분전'))p*=1+.35*(1-u.troops/u.max);if(u.type==='cav'){if(t==='p')p*=1.15;if(t==='f'||t==='m')p*=.75;if(sk(u,'기신'))p*=1.2}if(t==='r'&&!sk(u,'수군'))p*=.6}
 else{if(sk(u,'철벽'))p*=1.25;if(sk(u,'창신'))p*=1.1;if(t==='f')p*=1.2;if(t==='m')p*=1.35;if(t==='r'&&!sk(u,'수군'))p*=.7;if((t==='c'||t==='k')&&u.side==='def')p*=1.25+st.b.wall/900}
 return p;
}
const ADV={cav:'arc',arc:'inf',inf:'cav'};
function damage(st,a,d,rnd){const adv=ADV[a.type]===d.type?1.25:ADV[d.type]===a.type?.85:1;return Math.round(17*Math.sqrt(a.troops)*power(st,a,true)/power(st,d,false)*adv*(rnd?.85+Math.random()*.3:1))}
function hurt(st,u,d){d=Math.min(Math.round(d),Math.round(u.troops));u.troops-=d;st.fx.push({t:'dmg',x:u.x,y:u.y,v:d,dead:u.troops<u.max*.05});u.morale=Math.max(10,u.morale-Math.round(d/u.max*40));if(u.troops<u.max*.05){u.troops=0;st.msgs.push(`${nm(u)} 부대 궤멸!`)}return d}
function attack(st,a,d){
 st.fx.push({t:a.type==='arc'?'arrow':'clash',a:[a.x,a.y],d:[d.x,d.y]});
 const dmg=hurt(st,d,damage(st,a,d,true));let m=`${nm(a)}의 공격! ${nm(d)} -${dmg}`;
 if(d.troops>0&&!d.conf&&dist(a,d)<=range(st,d)){const c=hurt(st,a,damage(st,d,a,true)*.55);m+=` / 반격 -${c}`}
 a.done=true;st.msgs.push(m);check(st);
}
const PLOTS={fire:{n:'화공',rg:3},confuse:{n:'혼란',rg:3},cheer:{n:'격려',rg:0},duel:{n:'일기토',rg:1}};
function plotChance(st,a,d,k){
 let p=.45+(ab(a,2)-ab(d,2))/90+(sk(a,'신산')?.25:sk(a,'귀모')?.12:0);
 if(k==='fire'){if(st.weather==='비')return 0;if(st.map[d.y][d.x]==='r')return 0;if(st.map[d.y][d.x]==='f')p+=.2;if(st.weather==='강풍')p+=.1}
 if(k==='confuse'&&sk(a,'요술'))p+=.2;
 return clamp(p,.05,.95);
}
function plot(st,a,d,k){
 a.done=true;
 if(k==='cheer'){const v=Math.round(8+ab(a,4)/6);alive(st,a.side).filter(u=>dist(a,u)<=1).forEach(u=>{u.morale=Math.min(100,u.morale+v);u.conf=0});st.fx.push({t:'cheer',x:a.x,y:a.y});st.msgs.push(`${nm(a)}의 격려! 주변 아군 사기 +${v}`);return}
 if(Math.random()>plotChance(st,a,d,k)){st.fx.push({t:'fail',x:d.x,y:d.y});st.msgs.push(`${nm(a)}의 ${PLOTS[k].n} 실패!`);return}
 if(k==='fire'){st.fx.push({t:'fire',x:d.x,y:d.y});let v=300+ab(a,2)*14;if(sk(a,'화신'))v*=1.6;if(sk(a,'연환'))v*=1.4;if(st.map[d.y][d.x]==='f')v*=1.4;if(st.weather==='강풍')v*=1.3;const x=hurt(st,d,v);d.morale=Math.max(10,d.morale-12);st.msgs.push(`🔥 ${nm(a)}의 화공! ${nm(d)} -${x}`)}
 else{d.conf=2;st.fx.push({t:'confuse',x:d.x,y:d.y});st.msgs.push(`${nm(d)} 부대가 혼란에 빠졌습니다!`)}
 check(st);
}
function duel(st,a,d){
 a.done=true;if(!a.off||!d.off)return;
 const pw=u=>ab(u,1)*(sk(u,'무쌍')?1.15:sk(u,'신장')||sk(u,'창신')||sk(u,'호위')?1.07:1);
 if(pw(a)-pw(d)>12&&Math.random()<.7){st.msgs.push(`${nm(d)}: "상대할 가치도 없다!" (일기토 거절, 사기 -10)`);d.morale=Math.max(10,d.morale-10);return}
 let ha=100,hd=100,i=0;const rounds=[];while(ha>0&&hd>0&&i++<30){const x=pw(a)+Math.random()*40,y=pw(d)+Math.random()*40;if(x>y)hd-=8+(x-y)/3;else ha-=8+(y-x)/3;rounds.push([Math.max(0,ha),Math.max(0,hd)])}
 st.fx.push({t:'duel',a:a.off,d:d.off,rounds,win:ha>0&&hd>0?null:hd<=0?a.off:d.off});
 if(ha>0&&hd>0){st.msgs.push(`⚔ ${a.off} vs ${d.off}: ${i}합을 겨뤘으나 승부를 내지 못했습니다.`);return}
 const [win,lose]=hd<=0?[a,d]:[d,a];
 st.msgs.push(`⚔ ${a.off} vs ${d.off}: ${i}합 끝에 ${win.off}의 승리!`);
 win.morale=Math.min(100,win.morale+25);lose.morale=Math.max(10,lose.morale-35);hurt(st,lose,lose.troops*.3);
 if(Math.random()<.15){st.slain.push(lose.off);lose.troops=0;st.msgs.push(`${lose.off}이(가) 전사했습니다!`)}
 check(st);
}
function check(st){
 if(st.win)return;
 if(!alive(st,'att').length)st.win='def';else if(!alive(st,'def').length)st.win='att';
}
function moveUnit(st,u,x,y){if(u.x!==x||u.y!==y)st.fx.push({t:'move',u,from:[u.x,u.y],to:[x,y]});u.x=x;u.y=y;u.moved=true}
function aiUnit(st,u){
 if(u.done||u.troops<=0||st.win)return;
 if(u.conf){u.done=true;return}
 const foes=alive(st,u.side==='att'?'def':'att');if(!foes.length)return;
 const tiles=u.moved?[[u.x,u.y]]:reach(st,u),rg=range(st,u);
 const near=Math.min(...foes.map(f=>dist(u,f)));
 let best=null,bs=-1e9,tgt=null;
 for(const[x,y]of tiles){
  const p={x,y},t=st.map[y][x];let s=0,tg=null,tv=0;
  for(const f of foes)if(dist(p,f)<=rg){const ox=u.x,oy=u.y;u.x=x;u.y=y;const v=damage(st,u,f,false)+(damage(st,u,f,false)>=f.troops?2000:0);u.x=ox;u.y=oy;if(v>tv){tv=v;tg=f}}
  s+=tv;
  if(u.side==='att'){s-=Math.min(...foes.map(f=>dist(p,f)))*120+dist(p,{x:11,y:4})*(st.day>6?220:90);if(t==='k')s+=1e6}
  else{s-=(near<=6||st.day>12?Math.min(...foes.map(f=>dist(p,f)))*40:0)+dist(p,{x:11,y:4})*150;if(t==='c'||t==='k')s+=500}
  if(t==='r'&&!sk(u,'수군'))s-=400;
  if(s>bs){bs=s;best=[x,y];tgt=tg}
 }
 if(best)moveUnit(st,u,...best);
 if(st.map[u.y][u.x]==='k'&&u.side==='att'){st.win='att';st.msgs.push(`${nm(u)}이(가) 본성을 점령했습니다!`);return}
 if(ab(u,2)>=70&&Math.random()<.5){const f=foes.filter(f=>f.troops>0&&dist(u,f)<=3).sort((a,b)=>plotChance(st,u,b,'fire')-plotChance(st,u,a,'fire'))[0];if(f&&plotChance(st,u,f,'fire')>.5){plot(st,u,f,'fire');return}}
 if(tgt&&u.off&&tgt.off&&dist(u,tgt)===1&&ab(u,1)>ab(tgt,1)+8&&Math.random()<.3){duel(st,u,tgt);return}
 if(tgt&&tgt.troops>0)attack(st,u,tgt);else u.done=true;
}
function endSide(st){
 if(st.win)return;
 alive(st,st.turn).forEach(u=>{if(u.conf)u.conf--});
 st.turn=st.turn==='att'?'def':'att';
 if(st.turn==='att'){st.day++;
  const v=Math.random();st.weather=v<.7?'맑음':v<.85?'비':'강풍';
  st.food-=Math.round(alive(st,'att').reduce((s,u)=>s+u.troops,0)*.06);
  if(st.food<0){st.food=0;alive(st,'att').forEach(u=>u.morale=Math.max(10,u.morale-10))}
  if(st.day>DAYS){st.win='def';st.msgs.push('기한이 다하여 공격군이 물러납니다.')}
  alive(st,'def').forEach(u=>{const t=st.map[u.y][u.x];if(t==='c'||t==='k')u.morale=Math.min(100,u.morale+3)});
 }
 alive(st,st.turn).forEach(u=>{u.done=false;u.moved=false});
}
function runAI(st){for(const u of alive(st,st.turn))aiUnit(st,u);endSide(st)}
function result(st){
 st.units.forEach(u=>{u.src.troops=Math.max(0,Math.round(u.troops+(u.max-u.troops)*(u.side===st.win?.3:.1)));});
 return{win:st.win,slain:st.slain};
}
function simulate(b){const st=create(b);let n=0;while(!st.win&&n++<60)runAI(st);if(!st.win)st.win='def';return result(st)}
return{W,H,DAYS,TYPE,PLOTS,create,alive,at,reach,range,dist,attack,plot,plotChance,duel,aiUnit,endSide,runAI,result,simulate,moveUnit,check,nm,damage};
})();
