'use strict';
// 기체 20종. eng: piston|turboprop|jet|fan|heli|none
const WHITE=[.93,.94,.96],RED=[.82,.14,.1],BLUE=[.1,.27,.62],NAVY=[.08,.12,.26],GRAY=[.52,.56,.6],DGRAY=[.26,.28,.31],YEL=[.96,.74,.1],GRN=[.2,.42,.24],ORG=[.95,.45,.08],BLK=[.07,.07,.09],SILVER=[.74,.76,.8],TAN=[.55,.5,.36],SKY=[.45,.66,.86];
const CATS=['경량기','상업 · 수송','군용기','회전익'];
const PLANES={
 light:{cat:0,name:'종달새 C1',desc:'고익 경비행기 · 입문용',eng:'piston',mass:1100,S:16.2,T:3600,vmax:135,cl:[.28,4.8,.28],cd:[.032,.055],flap:[.6,.06,3],retract:false,rates:[1.7,1.1,.6],crash:4.5,gmax:4.4,
  m:{len:8.2,r:.7,ry:.85,wing:{y:.82,z:-.8,span:5.5,cr:1.55,ct:1.15,sweep:.15,dih:.18},tail:'conv',ht:1.9,fin:1.7,prop:[[0,0,-3.6,1.25]],canopy:'cabin',col:[WHITE,RED]}},
 trainer:{cat:0,name:'제비 T6',desc:'저익 훈련기 · 경쾌함',eng:'piston',mass:1250,S:15,T:4600,vmax:160,cl:[.24,4.9,.29],cd:[.03,.055],flap:[.6,.06,3],retract:true,rates:[2.2,1.3,.65],crash:4.5,gmax:6,
  m:{len:8.4,r:.62,ry:.78,wing:{y:-.45,z:-.9,span:5.2,cr:1.7,ct:.95,sweep:.3,dih:.45},tail:'conv',ht:1.8,fin:1.6,prop:[[0,0,-3.7,1.1]],canopy:'bubble',col:[YEL,BLK]}},
 sea:{cat:0,name:'물총새 S2',desc:'수상기 · 바다에 착륙 가능',eng:'piston',mass:1500,S:18,T:6000,vmax:140,cl:[.3,4.8,.29],cd:[.045,.055],flap:[.65,.07,3],retract:false,float:true,rates:[1.5,1,.6],crash:4.2,gmax:4,gear:2.5,
  m:{len:9,r:.72,ry:.88,wing:{y:.88,z:-1,span:6,cr:1.6,ct:1.25,sweep:.1,dih:.2},tail:'conv',ht:2,fin:1.8,prop:[[0,0,-4,1.25]],canopy:'cabin',floats:true,col:[SKY,WHITE]}},
 aerobatic:{cat:0,name:'나비 A3',desc:'곡예기 · 초당 한 바퀴 롤',eng:'piston',mass:800,S:11,T:4800,vmax:165,cl:[.1,5,.32],cd:[.035,.06],flap:[.35,.04,2],retract:false,rates:[5.2,2.4,1.1],crash:4,gmax:10,
  m:{len:6.6,r:.55,ry:.7,wing:{y:-.2,z:-.7,span:3.9,cr:1.6,ct:.8,sweep:.35,dih:0},tail:'conv',ht:1.5,fin:1.4,prop:[[0,0,-3,1.1]],canopy:'bubble',col:[RED,WHITE]}},
 biplane:{cat:0,name:'두루미 B1',desc:'복엽기 · 낭만의 저속 비행',eng:'piston',mass:950,S:24,T:3300,vmax:105,cl:[.3,4.3,.3],cd:[.055,.06],flap:[.2,.02,1],retract:false,rates:[1.9,1.2,.7],crash:4.5,gmax:5,
  m:{len:7,r:.6,ry:.72,wing:{y:-.4,z:-.9,span:4.3,cr:1.35,ct:1.2,sweep:.1,dih:.2},wing2:{y:1.35,z:-1.3},tail:'conv',ht:1.6,fin:1.3,prop:[[0,0,-3.1,1.15]],canopy:'open',col:[GRN,YEL]}},
 glider:{cat:0,name:'솔개 G1',desc:'글라이더 · 상승기류를 타라',eng:'none',mass:500,S:14,T:0,vmax:200,cl:[.45,5.4,.26],cd:[.012,.022],flap:[.35,.03,2],retract:false,rates:[1.1,1,.6],crash:3.8,gmax:5.3,gear:.9,
  m:{len:7.4,r:.36,ry:.5,wing:{y:.25,z:-.6,span:9,cr:.95,ct:.38,sweep:.15,dih:.5},tail:'t',ht:1.4,fin:1.3,canopy:'bubble',col:[WHITE,ORG]}},
 turboprop:{cat:1,name:'기러기 Q4',desc:'터보프롭 지역 여객기',eng:'turboprop',mass:22000,S:63,T:76000,vmax:260,cl:[.3,5,.27],cd:[.028,.042],flap:[.95,.08,4],retract:true,reverse:true,rates:[.8,.6,.3],crash:4,gmax:2.8,
  m:{len:27,r:1.4,ry:1.45,wing:{y:1.45,z:-2,span:13.5,cr:2.8,ct:1.6,sweep:.6,dih:0},tail:'t',ht:4.2,fin:4,prop:[[-4.2,1.1,-3.6,1.9],[4.2,1.1,-3.6,1.9]],nacelle:true,canopy:'airliner',col:[WHITE,GRN]}},
 bizjet:{cat:1,name:'해오라기 J8',desc:'비즈니스 제트 · 빠르고 우아함',eng:'fan',mass:16000,S:47,T:64000,cl:[.22,5,.27],cd:[.021,.045],flap:[.85,.07,3],retract:true,reverse:true,rates:[1.1,.8,.35],crash:4,gmax:3,
  m:{len:22,r:1.1,ry:1.15,wing:{y:-.7,z:-1,span:10,cr:3.4,ct:1.2,sweep:4,dih:.6},tail:'t',ht:3.6,fin:3.3,pods:[[-1.8,.4,5,.6],[1.8,.4,5,.6]],canopy:'airliner',col:[WHITE,NAVY]}},
 regional:{cat:1,name:'한누리 90',desc:'소형 제트 여객기',eng:'fan',mass:38000,S:88,T:140000,cl:[.22,5.1,.27],cd:[.022,.045],flap:[.95,.07,4],retract:true,reverse:true,rates:[.75,.55,.28],crash:3.8,gmax:2.5,
  m:{len:32,r:1.65,ry:1.65,wing:{y:-.95,z:-3,span:14,cr:5,ct:1.6,sweep:6,dih:1.1},tail:'conv',ht:5,fin:5.5,pods:[[-4.6,-1.8,-1.5,.9],[4.6,-1.8,-1.5,.9]],canopy:'airliner',col:[WHITE,RED]}},
 airliner:{cat:1,name:'한누리 200',desc:'중형 여객기 · 쌍발',eng:'fan',mass:64000,S:125,T:230000,cl:[.22,5.2,.27],cd:[.022,.045],flap:[1,.075,5],retract:true,reverse:true,rates:[.65,.48,.26],crash:3.8,gmax:2.5,
  m:{len:38,r:2,ry:2,wing:{y:-1.1,z:-4,span:18,cr:6.5,ct:1.8,sweep:8,dih:1.6},tail:'conv',ht:6.5,fin:7,pods:[[-6,-2.1,-1,1.1],[6,-2.1,-1,1.1]],canopy:'airliner',col:[WHITE,BLUE]}},
 jumbo:{cat:1,name:'한누리 400',desc:'초대형 4발 여객기',eng:'fan',mass:290000,S:525,T:1050000,cl:[.22,5,.27],cd:[.021,.045],flap:[1.05,.08,5],retract:true,reverse:true,rates:[.45,.36,.2],crash:3.5,gmax:2.5,
  m:{len:68,r:3.3,ry:3.5,wing:{y:-1.9,z:-9,span:32,cr:14,ct:3.6,sweep:18,dih:3},tail:'conv',ht:11,fin:12,pods:[[-11,-3.8,-4,1.6],[-20,-2.7,2,1.6],[11,-3.8,-4,1.6],[20,-2.7,2,1.6]],hump:true,canopy:'airliner',col:[WHITE,NAVY]}},
 sst:{cat:1,name:'유성 X1',desc:'초음속 여객기 · 마하 2',eng:'jet',mass:120000,S:358,T:620000,cl:[.02,3,.45],cd:[.012,.2],flap:[.35,.04,2],retract:true,reverse:true,rates:[1,.6,.25],crash:4,gmax:2.5,vne:640,
  m:{len:56,r:1.5,ry:1.6,wing:{y:-.8,z:-12,span:13,cr:30,ct:3,sweep:27,dih:0},tail:'none',fin:7.5,pods:[[-4.5,-1.6,12,1.1],[4.5,-1.6,12,1.1]],canopy:'airliner',needle:true,col:[WHITE,BLUE]}},
 cargo:{cat:1,name:'코끼리 C9',desc:'대형 수송기 · 단거리 이착륙',eng:'fan',mass:170000,S:353,T:720000,cl:[.35,5,.3],cd:[.028,.047],flap:[1.3,.11,5],retract:true,reverse:true,rates:[.55,.4,.24],crash:4.8,gmax:2.8,
  m:{len:50,r:3.2,ry:3.3,wing:{y:3.1,z:-7,span:26,cr:10,ct:3,sweep:11,dih:-1.2},tail:'t',ht:10,fin:9.5,pods:[[-8,1.3,-4,1.25],[-14,1.2,-1,1.25],[8,1.3,-4,1.25],[14,1.2,-1,1.25]],canopy:'airliner',col:[GRAY,DGRAY]}},
 warbird:{cat:2,name:'뇌조 P5',desc:'2차대전 프로펠러 전투기',eng:'piston',mass:4200,S:22,T:21000,vmax:250,cl:[.18,4.8,.3],cd:[.022,.062],flap:[.6,.06,3],retract:true,rates:[2.9,1.5,.7],crash:4.8,gmax:8,
  m:{len:10,r:.7,ry:.85,wing:{y:-.5,z:-1,span:5.8,cr:2.4,ct:1.1,sweep:.5,dih:.55},tail:'conv',ht:2.1,fin:1.8,prop:[[0,0,-4.5,1.7]],canopy:'bubble',col:[SILVER,RED]}},
 fighter:{cat:2,name:'송골매 F7',desc:'다목적 제트 전투기',eng:'jet',mass:11000,S:30,T:115000,ab:true,cl:[.08,4.2,.42],cd:[.021,.11],flap:[.55,.05,2],retract:true,rates:[3.4,1.7,.6],crash:5,gmax:9,vne:600,
  m:{len:15,r:.95,ry:.85,wing:{y:-.1,z:-1.5,span:5,cr:5.2,ct:1.1,sweep:3.6,dih:0},tail:'conv',ht:3,fin:3.1,nozzles:[[0,0,6.6,.42]],canopy:'bubble',needle:true,col:[GRAY,RED]}},
 stealth:{cat:2,name:'참매 F22',desc:'쌍발 스텔스 · 추력 편향',eng:'jet',mass:22000,S:78,T:300000,ab:true,cl:[.06,4,.55],cd:[.02,.1],flap:[.6,.06,2],retract:true,rates:[4,2.2,.8],crash:5,gmax:9,vne:680,
  m:{len:19,r:1.7,ry:.85,wing:{y:-.1,z:-2.5,span:6.8,cr:8,ct:1.4,sweep:5,dih:0},tail:'twin',ht:4,fin:3.4,nozzles:[[-.8,0,8.2,.45],[.8,0,8.2,.45]],canopy:'bubble',needle:true,col:[DGRAY,GRAY]}},
 delta:{cat:2,name:'수리 M2',desc:'삼각익 요격기 · 급상승',eng:'jet',mass:9800,S:42,T:98000,ab:true,cl:[.03,3.4,.55],cd:[.018,.14],flap:[.3,.04,2],retract:true,rates:[4,1.8,.6],crash:5,gmax:9,vne:660,
  m:{len:15,r:.8,ry:.85,wing:{y:-.3,z:-3,span:4.6,cr:8.5,ct:.7,sweep:7.4,dih:0},tail:'none',fin:3.2,nozzles:[[0,0,6.8,.45]],canopy:'bubble',needle:true,col:[SKY,NAVY]}},
 bomber:{cat:2,name:'흑조 B2',desc:'전익 폭격기',eng:'fan',mass:110000,S:478,T:320000,cl:[.15,3.8,.35],cd:[.012,.08],flap:[.45,.04,2],retract:true,rates:[.8,.6,.25],crash:4,gmax:2.8,
  m:{len:21,r:2.4,ry:1.2,wing:{y:0,z:-7,span:26,cr:13,ct:1.6,sweep:13,dih:0},tail:'none',fin:0,nozzles:[[-4,.4,5,.6],[4,.4,5,.6]],canopy:'airliner',col:[BLK,DGRAY]}},
 heli:{cat:3,name:'벌새 H1',desc:'경헬리콥터 · 제자리 비행',eng:'heli',mass:1300,S:8,T:26000,cl:[0,0,1],cd:[.5,0],flap:[0,0,0],retract:false,rates:[1.3,1.1,1.4],crash:4,gmax:3.5,gear:1.5,
  m:{len:8,r:.85,ry:.95,heli:true,rotor:[[0,1.7,-.2,5]],canopy:'bubble',col:[RED,WHITE]}},
 rescue:{cat:3,name:'고니 H7',desc:'대형 구조 헬리콥터',eng:'heli',mass:8000,S:26,T:160000,cl:[0,0,1],cd:[.6,0],flap:[0,0,0],retract:false,rates:[.9,.8,1],crash:4.2,gmax:3,gear:2.5,
  m:{len:17,r:1.4,ry:1.5,heli:true,rotor:[[0,2.7,-.5,8.5]],canopy:'cabin',col:[ORG,WHITE]}}
};
for(const[k,d]of Object.entries(PLANES)){
 const g=9.81,cl1=d.cl[0]+d.cl[1]*d.cl[2],vs=f=>Math.sqrt(2*d.mass*g/(1.225*d.S*(cl1+d.flap[0]*f)));
 const m=d.m,L=m.len;
 d.gear=d.gear||Math.max(m.ry*1.7,...(m.pods||[]).map(p=>-p[1]+p[3]+.7),...(m.prop||[]).map(p=>-p[1]+p[3]+.35));
 d.vs=vs(1);d.vr=d.eng==='heli'?0:Math.round(vs(.3)*1.18);d.vapp=d.eng==='heli'?25:Math.round(vs(1)*1.32);
 d.vref=d.eng==='heli'?30:Math.max(40,d.vr*1.9);
 d.vfe=d.vapp*1.6;d.vle=d.vapp*2;d.vne=d.vne||(d.eng==='jet'?560:d.eng==='fan'?330:d.eng==='turboprop'?190:d.eng==='heli'?85:d.vmax||120);
 d.cruise=Math.round(d.eng==='heli'?50:Math.min(d.vne*.7,Math.max(d.vr*2,(d.vmax||300)*.6)));
 d.spool={piston:1.6,turboprop:.7,fan:.32,jet:.6,heli:.8,none:1}[d.eng];
 d.eye=m.canopy==='airliner'?[0,m.ry*.45,-L*.43]:m.heli?[0,.35,-L*.18]:[0,m.ry*.85,-L*.07];
 d.chase=Math.max(15,Math.max(L,(m.wing?m.wing.span*2:L))*1.55);
}
