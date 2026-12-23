'use strict';
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// 장수 초상: 이름과 능력으로 결정되는 고유한 그림
const FEMALE=new Set(['초선','축융']);
const LOOK={관우:{skin:'#b5533c',beard:3,robe:'#2f6b3f',hat:'band'},장비:{skin:'#8d6247',beard:4,eye:'wide',robe:'#3a2a4a'},조조:{beard:2,hat:'crown',robe:'#24366b'},유비:{beard:1,hat:'crown',robe:'#2e6b4a'},손권:{beard:2,hat:'crown',robe:'#8a2f22',hair:'#5a2e4a'},제갈량:{beard:1,hat:'scholar',robe:'#dfe6e0',fan:true},여포:{hat:'plume',beard:0,robe:'#7a1f1f'},조운:{beard:0,hat:'helmet',robe:'#c9d4e0'},마초:{beard:0,hat:'plume',robe:'#b8b8b8'},황충:{beard:3,hair:'#ddd',robe:'#8a6a1f'},동탁:{beard:4,fat:true,hat:'crown'},장각:{hat:'turban',beard:3,robe:'#c9a227',hair:'#bbb'},하후돈:{patch:true,hat:'helmet',beard:2},맹획:{skin:'#a87048',hat:'feather',beard:4}};
const portraitCache={};
function portrait(name,stats){
 if(portraitCache[name])return portraitCache[name];
 const r=rng(hash(name)),L=LOOK[name]||{},pick=a=>a[r()*a.length|0];
 const war=stats?stats[1]:50, civil=stats?Math.max(stats[2],stats[3]):50, female=FEMALE.has(name);
 const skin=L.skin||pick(['#e8c39a','#d9a877','#f0d0ab','#c99368']);
 const hair=L.hair||(r()<.1?'#999':pick(['#1b1512','#2a1d14','#120f12']));
 const robe=L.robe||pick(['#6d2a2a','#2a3f6d','#2f5b3c','#5a3a68','#7a5a22','#3f4a4f']);
 const hat=L.hat||(female?'pin':war>civil?pick(['helmet','helmet','plume','band']):pick(['scholar','scholar','crown','band']));
 const beard=female?0:(L.beard!==undefined?L.beard:(r()<.2?0:1+(r()*(war>70?4:3)|0)));
 const w=L.fat?31:female?23:25+r()*4, bg=pick(['#b9a47a','#a8906a','#8f9a86','#9a8490']);
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><rect width="100" height="120" fill="${bg}"/><circle cx="50" cy="45" r="42" fill="#fff" opacity=".18"/>`;
 s+=`<path d="M6 120Q12 82 36 78L50 94 64 78Q88 82 94 120Z" fill="${robe}" stroke="#1a120c" stroke-width="2"/><path d="M36 78L50 104 64 78" fill="none" stroke="#e6d3a0" stroke-width="4"/>`;
 if(war>75&&!female)s+=`<path d="M8 110Q10 86 30 84L34 98ZM92 110Q90 86 70 84L66 98Z" fill="#8c7a50" stroke="#2a2014" stroke-width="2"/>`;
 if(female)s+=`<path d="M22 55Q18 15 50 16T78 55L82 92H66L62 50H38L34 92H18Z" fill="${hair}"/>`;
 s+=`<rect x="42" y="66" width="16" height="16" fill="${skin}"/><ellipse cx="50" cy="49" rx="${w}" ry="29" fill="${skin}" stroke="#3a2416" stroke-width="1.5"/>`;
 s+=`<path d="M${50-w} 46Q${50-w} 17 50 19T${50+w} 46Q${62} 28 50 31T${50-w} 46Z" fill="${hair}"/>`;
 const brow=war>80?5:r()*3-1, eh=L.eye==='wide'?4.5:female?3:2+r()*1.5;
 s+=`<path d="M34 ${42-brow/2}L46 ${43+brow/2}M66 ${42-brow/2}L54 ${43+brow/2}" stroke="${hair}" stroke-width="${war>70?3.2:1.8}" stroke-linecap="round"/>`;
 s+=`<g fill="#fff"><ellipse cx="40" cy="49" rx="5" ry="${eh}"/><ellipse cx="60" cy="49" rx="5" ry="${eh}"/></g><g fill="#20140c"><circle cx="40" cy="49" r="2.4"/><circle cx="60" cy="49" r="2.4"/></g>`;
 if(L.patch)s+=`<path d="M25 36L70 54" stroke="#111" stroke-width="2"/><ellipse cx="60" cy="49" rx="8" ry="6" fill="#111"/>`;
 s+=`<path d="M50 50L47 61H53" fill="none" stroke="#8a5a3c" stroke-width="1.6"/>`;
 s+=`<path d="M43 68Q50 ${female?72:70} 57 68" fill="none" stroke="${female?'#b03a3a':'#6a2a20'}" stroke-width="${female?3.5:2}"/>`;
 if(beard>=1)s+=`<path d="M50 64Q42 62 37 71M50 64Q58 62 63 71" fill="none" stroke="${hair}" stroke-width="2.5"/>`;
 if(beard===2)s+=`<path d="M44 74Q50 90 56 74Z" fill="${hair}"/>`;
 if(beard===3)s+=`<path d="M37 72Q40 92 50 114Q60 92 63 72Q50 80 37 72Z" fill="${hair}"/>`;
 if(beard===4)s+=`<path d="M${50-w} 52L22 66 30 68 26 80 37 78 36 90 46 84 50 96 54 84 64 90 63 78 74 80 70 68 78 66 ${50+w} 52Q64 74 50 73T${50-w} 52Z" fill="${hair}"/><path d="M44 70H56" stroke="#7a3025" stroke-width="3"/>`;
 const H={helmet:`<path d="M23 38Q24 8 50 8T77 38Q50 27 23 38Z" fill="#7d7f86" stroke="#222" stroke-width="2"/><path d="M50 8V0" stroke="#b02a20" stroke-width="7"/><path d="M23 38L19 62 28 56ZM77 38L81 62 72 56Z" fill="#7d7f86" stroke="#222"/><path d="M26 34Q50 23 74 34" stroke="#d8b24a" stroke-width="4" fill="none"/>`,
 plume:`<path d="M25 36Q28 12 50 12T75 36Q50 26 25 36Z" fill="#b89232" stroke="#222" stroke-width="2"/><path d="M42 14Q20 -6 4 26M58 14Q80 -6 96 26" fill="none" stroke="#a3201c" stroke-width="3.5"/>`,
 crown:`<path d="M34 24V8L42 16 50 5 58 16 66 8V24Z" fill="#d8b24a" stroke="#3a2a08" stroke-width="1.5"/><rect x="31" y="22" width="38" height="7" fill="#8a1f1a"/><circle cx="50" cy="18" r="3" fill="#3a9a8a"/>`,
 scholar:`<path d="M29 30L33 6H67L71 30Q50 22 29 30Z" fill="#2d3438" stroke="#111" stroke-width="2"/><path d="M43 8V25M57 8V25" stroke="#c9b06a" stroke-width="2"/>`,
 band:`<path d="M25 33Q50 20 75 33L74 40Q50 29 26 40Z" fill="${robe}" stroke="#111"/><circle cx="50" cy="15" r="9" fill="${hair}"/>`,
 turban:`<path d="M22 38Q18 8 50 8T78 38Q50 24 22 38Z" fill="#e0b92e" stroke="#6a5008" stroke-width="2"/><path d="M28 24Q50 34 72 18" stroke="#8a6a0c" stroke-width="2" fill="none"/>`,
 feather:`<path d="M30 28Q20 -2 34 4L40 24ZM46 24Q50 -8 56 24ZM62 24Q76 -4 72 28Z" fill="#c0461e"/><rect x="26" y="26" width="48" height="8" fill="#6a4a1a"/>`,
 pin:`<circle cx="34" cy="20" r="10" fill="${hair}"/><circle cx="66" cy="20" r="10" fill="${hair}"/><g fill="#e8c14a"><circle cx="50" cy="22" r="5"/><circle cx="31" cy="24" r="3"/><circle cx="69" cy="24" r="3"/></g>`};
 s+=H[hat]||'';
 if(L.fan)s+=`<path d="M66 120L76 92Q98 72 98 98Q90 110 66 120Z" fill="#f4f1e4" stroke="#555"/>`;
 s+=`<rect x="1.5" y="1.5" width="97" height="117" fill="none" stroke="#5a3d1a" stroke-width="3"/><rect x="5" y="5" width="90" height="110" fill="none" stroke="#d8b86a" stroke-width="1"/></svg>`;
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
