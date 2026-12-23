'use strict';
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 장수 초상: 이름과 능력으로 결정되는 고유한 그림
const FEMALE=new Set(['초선','축융','황월영','손상향','견희','채문희','대교','소교','마운록','왕이']);
const LOOK={관우:{skin:'#b5533c',beard:3,robe:'#2f6b3f',hat:'band',weapon:'guandao',eye:'phoenix'},장비:{skin:'#8d6247',beard:4,eye:'wide',robe:'#3a2a4a',weapon:'serpent'},조조:{beard:2,hat:'crown',robe:'#24366b'},유비:{beard:1,hat:'crown',robe:'#2e6b4a',ears:true},손권:{beard:2,hat:'crown',robe:'#8a2f22',hair:'#5a2e4a',eyec:'#2a6a5a'},제갈량:{beard:1,hat:'scholar',robe:'#dfe6e0',fan:true},여포:{hat:'plume',beard:0,robe:'#7a1f1f',weapon:'halberd'},조운:{beard:0,hat:'helmet',robe:'#c9d4e0',weapon:'spear'},마초:{beard:0,hat:'plume',robe:'#b8b8b8',weapon:'spear'},황충:{beard:3,hair:'#ddd',robe:'#8a6a1f',weapon:'bow',old:true},동탁:{beard:4,fat:true,hat:'crown'},장각:{hat:'turban',beard:3,robe:'#c9a227',hair:'#bbb',old:true},하후돈:{patch:true,hat:'helmet',beard:2,weapon:'spear'},맹획:{skin:'#a87048',hat:'feather',beard:4},사마의:{hat:'scholar',beard:2,eye:'phoenix',robe:'#2b2442'},강유:{hat:'helmet',beard:0,weapon:'spear',robe:'#2f6b55'},허저:{fat:true,beard:4,weapon:'halberd'},전위:{beard:4,eye:'wide',weapon:'halberd'},태사자:{weapon:'bow'},하후연:{weapon:'bow'},감녕:{weapon:'bow',hat:'feather'},손상향:{weapon:'bow'},축융:{skin:'#b87a50'}};
const portraitCache={};
function shade(hex,k){const n=parseInt(hex.length===4?hex.replace(/[0-9a-f]/gi,'$&$&').slice(1):hex.slice(1),16);return'#'+[16,8,0].map(s=>{const v=(n>>s)&255;return Math.round(k<0?v*(1+k):v+(255-v)*k).toString(16).padStart(2,'0')}).join('')}
function portrait(name,stats){
 if(portraitCache[name])return portraitCache[name];
 const r=rng(hash(name)),L=LOOK[name]||{},pick=a=>a[r()*a.length|0];
 const war=stats?stats[1]:50,civil=stats?Math.max(stats[2],stats[3]):50,female=FEMALE.has(name);
 const skin=L.skin||(female?pick(['#f6d9bd','#f2cfae']):pick(['#e8c39a','#d9a877','#f0d0ab','#c99368','#e2b488']));
 const old=L.old||(!female&&!L.hair&&r()<.1);
 const hair=L.hair||(old?'#b9b4aa':pick(['#1b1512','#2a1d14','#141017','#33231a']));
 const robe=L.robe||(female?pick(['#a8456a','#5a6aa8','#3f8a7a','#8a4a9a']):pick(['#6d2a2a','#2a3f6d','#2f5b3c','#5a3a68','#7a5a22','#3f4a4f','#6a3a20','#205a5e']));
 const armored=war>68&&!female&&!L.fan;
 const hat=L.hat||(female?'pin':war>civil?pick(['helmet','helmet','plume','band']):pick(['scholar','scholar','crown','band']));
 const beard=female?0:(L.beard!==undefined?L.beard:(r()<.2?0:1+(r()*(war>70?4:3)|0)));
 const w=L.fat?31:female?22:24+r()*4,jaw=female?14:L.fat?26:14+r()*10+(war>75?3:0);
 const bg=pick([['#d9c48f','#8a7048'],['#c2cbb0','#5f7060'],['#cbb0bd','#6e4f66'],['#b7c4d4','#4a5c7a'],['#e0b98c','#8a4a30']]);
 const trim=pick(['#e8c86a','#d8d8d8','#e0a040']);
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" width="300" height="360"><defs>
<radialGradient id="bg" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient>
<radialGradient id="sk" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${shade(skin,.22)}"/><stop offset=".65" stop-color="${skin}"/><stop offset="1" stop-color="${shade(skin,-.3)}"/></radialGradient>
<linearGradient id="rb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(robe,.25)}"/><stop offset="1" stop-color="${shade(robe,-.45)}"/></linearGradient>
<linearGradient id="mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8e8ee"/><stop offset=".5" stop-color="#868a96"/><stop offset="1" stop-color="#3c3e48"/></linearGradient>
<linearGradient id="au" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".55" stop-color="#cf9f34"/><stop offset="1" stop-color="#7a5410"/></linearGradient></defs>
<rect width="100" height="120" fill="url(#bg)"/>`;
 // 배경: 달, 산, 구름
 s+=`<circle cx="${18+r()*64}" cy="${20+r()*14}" r="13" fill="#fff6d8" opacity=".35"/><path d="M0 84L18 58 30 74 46 52 64 80 80 60 100 82V120H0Z" fill="#000" opacity=".13"/><path d="M4 ${30+r()*20}q8-7 15 0q7-5 12 2M70 ${38+r()*20}q8-7 15 0q6-4 12 2" stroke="#fff" stroke-width="1.6" fill="none" opacity=".35"/>`;
 const W={guandao:`<path d="M84 120V20" stroke="#5a3418" stroke-width="4"/><path d="M84 26C70 20 74 2 92 0C86 8 98 14 92 26Z" fill="url(#mt)" stroke="#222"/><circle cx="84" cy="28" r="3.5" fill="#b02a20"/>`,
 serpent:`<path d="M85 120V26" stroke="#3a2a20" stroke-width="3.5"/><path d="M85 28Q76 22 85 17T85 8L87 0 90 9Q96 14 88 20T88 28Z" fill="url(#mt)" stroke="#222" stroke-width=".8"/><path d="M80 30h11l-3 8h-5Z" fill="#b02a20"/>`,
 halberd:`<path d="M85 120V16" stroke="#6a1a14" stroke-width="3.5"/><path d="M85 0L89 14 85 20 81 14Z" fill="url(#mt)" stroke="#222"/><path d="M87 16Q100 10 98 28Q94 20 87 24ZM83 16Q70 10 72 28Q76 20 83 24Z" fill="url(#mt)" stroke="#222"/>`,
 spear:`<path d="M85 120V18" stroke="#5a3418" stroke-width="3"/><path d="M85 0L90 14 85 22 80 14Z" fill="url(#mt)" stroke="#222"/><path d="M80 23q5 8 10 0l1 10q-6-4-12 0Z" fill="#c0301f"/>`,
 bow:`<path d="M80 6Q108 56 80 108" stroke="#7a3a12" stroke-width="4" fill="none"/><path d="M80 6V108" stroke="#eee" stroke-width=".8"/>`};
 if(L.weapon)s+=W[L.weapon];
 else if(war>80&&!female)s+=W[pick(['spear','spear','halberd','bow'])];
 if(female)s+=`<path d="M22 58Q16 13 50 14T78 58Q80 84 88 100L66 98 62 52H38L34 98 12 100Q20 84 22 58Z" fill="${hair}"/><path d="M26 56Q24 80 20 94M74 56Q76 80 80 94" stroke="${shade(hair,.3)}" stroke-width="1.2" fill="none"/>`;
 // 몸통
 s+=`<path d="M4 120Q9 83 36 77L50 92 64 77Q91 83 96 120Z" fill="url(#rb)" stroke="#1a120c" stroke-width="1.8"/>`;
 s+=`<path d="M14 120Q18 98 30 88M86 120Q82 98 70 88M27 120Q29 108 34 100M73 120Q71 108 66 100" stroke="#000" opacity=".28" stroke-width="1.6" fill="none"/>`;
 if(armored){
  let sc='';for(let row=0;row<4;row++)for(let k=0;k<7;k++){const x=29+k*6+(row%2)*3,y=94+row*6.5;sc+=`<path d="M${x} ${y}q3 7 6 0Z"/>`}
  s+=`<path d="M28 92L50 100 72 92 74 120H26Z" fill="#4a3c22"/><g fill="url(#au)" stroke="#3a2808" stroke-width=".5">${sc}</g>`;
  s+=`<path d="M5 108Q6 82 33 80L36 100Q22 96 5 108ZM95 108Q94 82 67 80L64 100Q78 96 95 108Z" fill="url(#mt)" stroke="#1a1a20" stroke-width="1.5"/><path d="M9 100Q18 88 33 86M91 100Q82 88 67 86" stroke="${trim}" stroke-width="2" fill="none"/><circle cx="21" cy="93" r="4.5" fill="url(#au)" stroke="#3a2808"/><circle cx="79" cy="93" r="4.5" fill="url(#au)" stroke="#3a2808"/>`;
 }else{
  for(let k=0;k<7;k++){const x=k<4?12+r()*20:68+r()*20,y=96+r()*18;s+=`<path d="M${x} ${y}q3-5 6 0q-3 5-6 0M${x+3} ${y-4}v8" stroke="${trim}" stroke-width=".8" fill="none" opacity=".75"/>`}
  s+=`<path d="M38 104L62 104 60 112H40Z" fill="url(#au)" stroke="#3a2808"/><circle cx="50" cy="108" r="3" fill="#2a8a74"/>`;
 }
 s+=`<path d="M36 77L50 98 64 77" fill="none" stroke="#f3ead2" stroke-width="4.5"/><path d="M33 78L50 103 67 78" fill="none" stroke="${trim}" stroke-width="1.6"/>`;
 // 얼굴
 s+=`<path d="M41 64h18v16q-9 9-18 0Z" fill="${shade(skin,-.18)}"/>`;
 const ew=L.ears?7:4;s+=`<ellipse cx="${50-w}" cy="52" rx="${ew-1}" ry="${ew+2}" fill="${skin}" stroke="${shade(skin,-.5)}"/><ellipse cx="${50+w}" cy="52" rx="${ew-1}" ry="${ew+2}" fill="${skin}" stroke="${shade(skin,-.5)}"/>`;
 s+=`<path d="M${50-w} 44C${50-w} 26 ${50-w*.55} 20 50 20S${50+w} 26 ${50+w} 44C${50+w} 60 ${50+jaw} 76 50 79C${50-jaw} 76 ${50-w} 60 ${50-w} 44Z" fill="url(#sk)" stroke="${shade(skin,-.55)}" stroke-width="1.2"/>`;
 s+=`<path d="M${50-w} 46Q${50-w-1} 18 50 19T${50+w} 46Q${66} 27 54 29L50 33 46 29Q34 27 ${50-w} 46Z" fill="${hair}"/>`;
 // 눈과 눈썹
 const kind=L.eye||(female?'soft':war>82?pick(['sharp','wide','sharp']):civil>82?pick(['soft','phoenix','soft']):pick(['sharp','soft','phoenix']));
 const brow=female?-1:war>80?5:r()*4-1.5,bw=female?1.1:war>70?3.4:2;
 s+=`<path d="M32 ${43-brow/2}Q39 ${39} 46.5 ${43+brow/2}M68 ${43-brow/2}Q61 39 53.5 ${43+brow/2}" stroke="${hair}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`;
 const eh={wide:4.6,sharp:2.6,phoenix:2,soft:3.1}[kind],tilt=kind==='phoenix'?2.4:kind==='sharp'?1.2:0,iris=L.eyec||'#2a1a10';
 for(const[cx,d]of[[40,1],[60,-1]]){const y=49,x0=cx-6.2*d,x1=cx+5.6*d;
  s+=`<path d="M${x0} ${y-tilt}Q${cx} ${y-eh*1.5} ${x1} ${y+.6}Q${cx} ${y+eh*1.1} ${x0} ${y-tilt}Z" fill="#fbf6ea"/><circle cx="${cx}" cy="${y-.3}" r="${Math.min(2.7,eh*.85+.5)}" fill="${iris}"/><circle cx="${cx+.9}" cy="${y-1.2}" r=".8" fill="#fff"/><path d="M${x0-1.2*d} ${y-tilt-.8}Q${cx} ${y-eh*1.6} ${x1} ${y+.6}" fill="none" stroke="#21140c" stroke-width="${female?1.8:1.5}" stroke-linecap="round"/><path d="M${x0+1.5*d} ${y+eh*.9}Q${cx} ${y+eh*1.3} ${x1-d} ${y+1.8}" fill="none" stroke="${shade(skin,-.35)}" stroke-width=".7"/>`}
 if(L.patch)s+=`<path d="M24 35L72 55" stroke="#111" stroke-width="2.2"/><ellipse cx="60" cy="49" rx="8" ry="6" fill="#15100c" stroke="#7a6a3a"/>`;
 s+=`<path d="M50.5 47Q50 56 46.5 60Q50 63 54 60.5" fill="none" stroke="${shade(skin,-.45)}" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="48.5" cy="55" rx="1.5" ry="4" fill="#fff" opacity=".18"/>`;
 if(female)s+=`<ellipse cx="35" cy="59" rx="5" ry="3" fill="#e0606a" opacity=".3"/><ellipse cx="65" cy="59" rx="5" ry="3" fill="#e0606a" opacity=".3"/><path d="M44 68Q47 65.5 50 67Q53 65.5 56 68Q50 73.5 44 68Z" fill="#b8303c"/><path d="M50 30l2 3-2 3-2-3Z" fill="#c8303c"/>`;
 else s+=`<path d="M43 68.5Q50 ${war>85?65.5:civil>80?71:69.5} 57 68.5" fill="none" stroke="#6a2a20" stroke-width="1.8" stroke-linecap="round"/><path d="M46 72q4 1.5 8 0" stroke="${shade(skin,-.3)}" fill="none"/>`;
 if(old)s+=`<path d="M37 33q13-3 26 0M39 37q11-2 22 0M32 54l5 2M68 54l-5 2M40 60q-4 5-3 9M60 60q4 5 3 9" stroke="${shade(skin,-.4)}" stroke-width=".8" fill="none"/>`;
 if(war>85&&!female&&r()<.45)s+=`<path d="M62 56l8 10M63 61l4-2" stroke="${shade(skin,-.45)}" stroke-width="1.1"/>`;
 // 수염
 const hl=shade(hair,.35);
 if(beard>=1)s+=`<path d="M50 63.5Q42 61 36 72Q43 66 50 66ZM50 63.5Q58 61 64 72Q57 66 50 66Z" fill="${hair}"/>`;
 if(beard===2)s+=`<path d="M44 74Q50 73 56 74Q54 86 50 92Q46 86 44 74Z" fill="${hair}"/><path d="M48 76l1 11M52 76l-1 11" stroke="${hl}" stroke-width=".6"/>`;
 if(beard===3){s+=`<path d="M37 71Q36 94 45 118Q48 108 50 116Q52 108 55 118Q64 94 63 71Q56 79 50 74Q44 79 37 71Z" fill="${hair}"/>`;for(const x of[42,46,50,54,58])s+=`<path d="M${x} 78Q${x+(x-50)*.3} 94 ${x-(x-50)*.2} 108" stroke="${hl}" stroke-width=".6" fill="none"/>`}
 if(beard===4)s+=`<path d="M${50-w} 50L21 66 30 68 24 80 36 79 34 92 45 85 50 98 55 85 66 92 64 79 76 80 70 68 79 66 ${50+w} 50Q65 73 50 72T${50-w} 50Z" fill="${hair}"/><path d="M26 68l9 3M74 68l-9 3M40 82l3-7M60 82l-3-7" stroke="${hl}" stroke-width=".7"/><path d="M43 70Q50 67 57 70Q50 76 43 70Z" fill="#7a3025"/>`;
 // 관모
 const H={helmet:`<path d="M23 39Q22 8 50 8T77 39Q50 27 23 39Z" fill="url(#mt)" stroke="#1c1c22" stroke-width="1.6"/><path d="M50 9V28" stroke="${trim}" stroke-width="3"/><path d="M23 39Q12 56 18 70L29 60ZM77 39Q88 56 82 70L71 60Z" fill="url(#mt)" stroke="#1c1c22" stroke-width="1.4"/><path d="M24 36Q50 23 76 36" stroke="url(#au)" stroke-width="5" fill="none"/><path d="M50 8Q44 -2 56 0Q52 4 54 8Z" fill="#c0301f"/><circle cx="50" cy="30" r="4" fill="#b02a20" stroke="${trim}" stroke-width="1.5"/>`,
 plume:`<path d="M40 16Q18 -6 2 30M60 16Q82 -6 98 30" fill="none" stroke="#a3201c" stroke-width="4" stroke-linecap="round"/><path d="M40 16Q18 -6 2 30M60 16Q82 -6 98 30" fill="none" stroke="#f0c060" stroke-width="1" stroke-dasharray="3 4"/><path d="M25 37Q26 11 50 11T75 37Q50 26 25 37Z" fill="url(#au)" stroke="#3a2808" stroke-width="1.5"/><path d="M42 14L50 4 58 14 50 24Z" fill="#a3201c" stroke="#3a2808"/>`,
 crown:`<path d="M33 25V7L42 16 50 3 58 16 67 7V25Z" fill="url(#au)" stroke="#3a2a08" stroke-width="1.3"/><rect x="29" y="22" width="42" height="8" rx="2" fill="#8a1f1a" stroke="${trim}"/><circle cx="50" cy="18" r="3.4" fill="#3aaa92" stroke="#fff6c0"/><path d="M29 26q-8 14-4 28M71 26q8 14 4 28" stroke="${trim}" stroke-width="1" fill="none"/><circle cx="25" cy="56" r="2.2" fill="#c0301f"/><circle cx="75" cy="56" r="2.2" fill="#c0301f"/>`,
 scholar:`<path d="M29 31L34 5H66L71 31Q50 21 29 31Z" fill="#2d3438" stroke="#0c0c0c" stroke-width="1.5"/><path d="M39 8L37 25M46 7V23M54 7V23M61 8L63 25" stroke="#c9b06a" stroke-width="1.3"/><rect x="45" y="24" width="10" height="6" fill="#4aa08a" stroke="#c9b06a"/>`,
 band:`<circle cx="50" cy="13" r="10" fill="${hair}"/><path d="M42 13h16" stroke="url(#au)" stroke-width="4"/><path d="M25 34Q50 19 75 34L74 41Q50 28 26 41Z" fill="url(#rb)" stroke="#111"/><path d="M74 36q14 2 16 18l-9-9" fill="url(#rb)" stroke="#111"/><circle cx="50" cy="28" r="3.5" fill="#3aaa92" stroke="${trim}"/>`,
 turban:`<path d="M22 39Q16 6 50 7T78 39Q50 23 22 39Z" fill="#e0b92e" stroke="#6a5008" stroke-width="1.8"/><path d="M26 28Q50 36 74 16M24 34Q40 14 66 10" stroke="#8a6a0c" stroke-width="1.6" fill="none"/>`,
 feather:`<path d="M30 28Q18 -4 35 3L41 24ZM45 24Q50 -10 57 24ZM61 24Q78 -6 72 28Z" fill="#c0461e" stroke="#5a1a08"/><path d="M33 8L38 22M51 2V20M71 6L66 22" stroke="#f0d060"/><rect x="25" y="25" width="50" height="9" fill="#6a4a1a" stroke="url(#au)" stroke-width="1.5"/>`,
 pin:`<ellipse cx="34" cy="19" rx="11" ry="12" fill="${hair}"/><ellipse cx="66" cy="19" rx="11" ry="12" fill="${hair}"/><path d="M27 17q7-7 14 0M59 17q7-7 14 0" stroke="${shade(hair,.4)}" fill="none"/><path d="M14 14L40 26M86 14L60 26" stroke="url(#au)" stroke-width="2"/><g fill="url(#au)" stroke="#7a5410"><circle cx="50" cy="21" r="5"/><circle cx="30" cy="25" r="3.5"/><circle cx="70" cy="25" r="3.5"/></g><circle cx="50" cy="21" r="2" fill="#d0305a"/><path d="M14 14v12M86 14v12" stroke="${trim}"/><circle cx="14" cy="28" r="2.5" fill="#3aaa92"/><circle cx="86" cy="28" r="2.5" fill="#3aaa92"/>`};
 s+=H[hat]||'';
 if(L.fan)s+=`<path d="M62 120L74 94Q76 78 96 84Q100 104 76 116Z" fill="#f7f4e8" stroke="#666"/><path d="M68 112L92 86M70 114L96 94M66 110L84 84" stroke="#aaa" stroke-width=".8"/><circle cx="70" cy="110" r="3" fill="url(#au)"/>`;
 s+=`<rect x="1.5" y="1.5" width="97" height="117" fill="none" stroke="#3f2a10" stroke-width="3"/><rect x="4.5" y="4.5" width="91" height="111" fill="none" stroke="url(#au)" stroke-width="1.4"/><path d="M4 16V4H16M84 4H96V16M96 104V116H84M16 116H4V104" fill="none" stroke="#ffe9a0" stroke-width="2.2"/></svg>`;
 return portraitCache[name]='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
}
// 대륙 지도 배경(한 번만 그림)
function drawTerrain(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),r=rng(7);
 const bg=g.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#cdb67f');bg.addColorStop(.5,'#c3b377');bg.addColorStop(1,'#a9ad74');g.fillStyle=bg;g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(90,70,30,.08)':'rgba(255,245,200,.09)';g.beginPath();g.arc(r()*w,r()*h,1+r()*7,0,7);g.fill()}
 const poly=(p)=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath()};
 // 바다
 g.fillStyle='#5f8791';poly([[1700,0],[1600,0],[1560,150],[1440,200],[1340,260],[1420,320],[1540,330],[1440,450],[1420,560],[1480,680],[1540,760],[1500,900],[1440,1000],[1330,1100],[1200,1200],[1700,1200]]);g.fill();g.strokeStyle='#38555e';g.lineWidth=5;g.stroke();
 g.strokeStyle='rgba(230,245,240,.35)';g.lineWidth=2;for(let i=0;i<220;i++){const x=1450+r()*250,y=r()*h;if(x<1540&&y<1000&&y>100)continue;g.beginPath();g.arc(x,y,8,3.6,5.8);g.stroke()}
 const river=(p,wd)=>{g.lineCap='round';g.lineJoin='round';for(const[col,lw]of[['#48707a',wd+5],['#6e9aa3',wd]]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length-1;i++)g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);g.lineTo(...p[p.length-1]);g.stroke()}};
 river([[200,200],[380,150],[560,170],[700,250],[720,380],[780,430],[900,420],[1040,400],[1150,330],[1260,300],[1380,320],[1520,300]],12);
 river([[150,720],[330,800],[460,850],[620,780],[740,820],[860,870],[950,830],[1040,800],[1180,730],[1300,680],[1420,680],[1500,700]],17);
 river([[560,540],[700,620],[800,700],[870,760],[940,815]],7);
 const mount=(x,y,s)=>{g.fillStyle='#8a7a52';poly([[x-s,y],[x,y-s*1.3],[x+s,y]]);g.fill();g.fillStyle='#6a5c3c';poly([[x,y-s*1.3],[x+s,y],[x+s*.15,y]]);g.fill();g.strokeStyle='#40351f';g.lineWidth=1.5;g.beginPath();g.moveTo(x-s,y);g.lineTo(x,y-s*1.3);g.lineTo(x+s,y);g.stroke();g.fillStyle='rgba(245,240,220,.6)';poly([[x-s*.25,y-s*.95],[x,y-s*1.3],[x+s*.25,y-s*.95],[x,y-s*1.05]]);g.fill()};
 const tree=(x,y)=>{g.fillStyle='#4f6b3a';g.beginPath();g.arc(x,y,6,0,7);g.arc(x+6,y+3,5,0,7);g.fill();g.fillStyle='#5a4020';g.fillRect(x+1,y+6,2,5)};
 const ranges=[[100,80,350,100,26],[880,120,80,260,30],[430,560,330,110,60],[150,450,200,250,40],[180,900,300,200,45],[660,620,160,80,18],[1250,850,160,220,30],[800,1080,500,100,25],[1350,80,200,60,14]];
 for(const[x,y,rw,rh,n]of ranges){const pts=[];for(let i=0;i<n;i++)pts.push([x+r()*rw,y+r()*rh,9+r()*15]);pts.sort((a,b)=>a[1]-b[1]).forEach(p=>mount(...p))}
 for(let i=0;i<420;i++){const x=r()*1420,y=520+r()*660;if(r()<.6)tree(x,y)}
 g.strokeStyle='#6a4a20';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.lineWidth=2;g.strokeRect(17,17,w-34,h-34);
 g.fillStyle='rgba(60,35,10,.35)';g.font='bold 56px serif';g.textAlign='center';for(const[t,x,y]of[['幽州',1200,90],['幷州',830,210],['凉州',200,140],['冀州',1170,310],['司隸',690,400],['益州',200,640],['荊州',700,880],['揚州',1200,960],['豫州',1040,720],['徐州',1420,480],['南蠻',300,1100]])g.fillText(t,x,y);
 return c;
}
