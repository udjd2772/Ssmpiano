'use strict';
// 매개변수로 기체 모형을 만든다. 정점 색이 음수면 유리·금속 광택
const Models={
 build(gl,d){
  const m=new Builder(),s=d.m,L=s.len,r=s.r,ry=s.ry,[body,acc]=s.col,glass=[.07,.14,.22],dark=[.11,.12,.15],metal=[.6,.62,.66];
  const tube=(secs,col,belly,x=0,y=0,n=14)=>{const ring=a=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2;return[x+Math.cos(t)*a[1],y+a[3]+Math.sin(t)*a[2],a[0]]});
   const nor=(a,i)=>{const t=i/n*Math.PI*2;return V.norm([Math.cos(t)/Math.max(a[1],.05),Math.sin(t)/Math.max(a[2],.05),0])};
   for(let k=0;k<secs.length-1;k++){const A=ring(secs[k]),B=ring(secs[k+1]);for(let i=0;i<n;i++){const j=(i+1)%n,c=belly&&i>=n/2?belly:col,na=nor(secs[k],i),nb=nor(secs[k],j),nc=nor(secs[k+1],i),nd=nor(secs[k+1],j);
     m.v(A[i],na,c);m.v(B[i],nc,c);m.v(B[j],nd,c);m.v(A[i],na,c);m.v(B[j],nd,c);m.v(A[j],nb,c)}}};
  const surf=(y,z,x0,span,cr,ct,sweep,dih,th,col,tip,sides=[-1,1])=>{for(const sd of sides){
   const sec=f=>{const x=sd*lerp(x0,span,f),c=lerp(cr,ct,f),zz=z+sweep*f,yy=y+dih*f,t=th*(1-.5*f);return[[x,yy,zz],[x,yy+t*.62,zz+c*.28],[x,yy+t*.3,zz+c*.68],[x,yy,zz+c],[x,yy-t*.22,zz+c*.55],[x,yy-t*.3,zz+c*.2]]};
   const F=[0,.3,.62,.86,1];for(let k=0;k<4;k++){const A=sec(F[k]),B=sec(F[k+1]),c=k===3&&tip?tip:col;for(let i=0;i<6;i++){const j=(i+1)%6;const q=i===2?[c[0]*.82,c[1]*.82,c[2]*.82]:c;sd>0?m.quad(A[i],A[j],B[j],B[i],q):m.quad(A[i],B[i],B[j],A[j],q)}}
   const E=sec(1);for(let i=1;i<5;i++)sd>0?m.tri(E[0],E[i+1],E[i],col):m.tri(E[0],E[i],E[i+1],col)}};
  const fin=(x,y,z,h,cr,ct,sweep,col,lean=0)=>{const b=[[x-.09,y,z+cr],[x+.09,y,z+cr],[x+.09,y,z],[x-.09,y,z]],t=[[x+lean-.04,y+h,z+sweep+ct],[x+lean+.04,y+h,z+sweep+ct],[x+lean+.04,y+h,z+sweep],[x+lean-.04,y+h,z+sweep]];m.hexa(b,t,col)};
  const wheel=(x,y,z,wr,ww)=>{const n=10;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,p=(t,sx,k=1)=>[x+sx*ww,y+Math.sin(t)*wr*k,z+Math.cos(t)*wr*k];m.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),dark);for(const sx of[-1,1]){const q=[x+sx*ww,y,z];sx>0?m.tri(q,p(b,sx),p(a,sx),dark):m.tri(q,p(a,sx),p(b,sx),dark);const c=[x+sx*ww*1.05,y,z],h=(t)=>[x+sx*ww*1.05,y+Math.sin(t)*wr*.45,z+Math.cos(t)*wr*.45];sx>0?m.tri(c,h(b),h(a),metal):m.tri(c,h(a),h(b),metal)}}};
  const strut=(a,b,w,col)=>{const c=p=>[[p[0]-w,p[1],p[2]+w],[p[0]+w,p[1],p[2]+w],[p[0]+w,p[1],p[2]-w],[p[0]-w,p[1],p[2]-w]];m.hexa(c(a),c(b),col||metal)};
  const bellyCol=[body[0]*.72,body[1]*.74,body[2]*.8];
  // 동체
  if(s.heli){
   tube([[-L*.36,.08,.08,-.2],[-L*.32,r*.7,ry*.65,-.1],[-L*.2,r,ry,0],[L*.02,r,ry,0],[L*.14,r*.55,ry*.55,.25],[L*.2,r*.22,ry*.24,.45],[L*.6,r*.12,ry*.14,.55]],body,bellyCol);
   tube([[-L*.345,r*.45,ry*.3,0],[-L*.27,r*.88,ry*.72,.1],[-L*.14,r*1.01,ry*.66,.2],[-L*.1,r*.9,ry*.6,.2]],glass);
   fin(0,.4,L*.52,1.6,1,.55,.6,acc);surf(.55,L*.45,.1,r*1.5,.7,.5,.2,0,.08,acc);
   for(const x of[-1,1]){strut([x*r*1.15,-d.gear+.06,-L*.27],[x*r*1.15,-d.gear+.06,L*.1],.07,dark);for(const z of[-L*.16,L*.02])strut([x*r*1.15,-d.gear+.1,z],[x*r*.55,-ry*.75,z],.06)}
  }else{
   const nose=s.needle?[[-L*.56,.03,.03,-ry*.1],[-L*.44,r*.32,ry*.32,-ry*.06],[-L*.3,r*.72,ry*.72,0]]:s.prop&&s.prop[0][0]===0?[[-L*.43,r*.35,ry*.35,0],[-L*.4,r*.72,ry*.7,0],[-L*.25,r*.98,ry*.95,0]]:[[-L*.5,r*.08,ry*.08,-ry*.12],[-L*.47,r*.55,ry*.52,-ry*.08],[-L*.42,r*.85,ry*.84,-ry*.02],[-L*.34,r,ry,0]];
   tube([...nose,[L*.04,r,ry,0],[L*.22,r*.78,ry*.76,ry*.12],[L*.38,r*.4,ry*.4,ry*.3],[L*.5,r*.08,ry*.1,ry*.42]],body,s.canopy==='airliner'?bellyCol:acc);
   if(s.canopy==='airliner'){tube([[-L*.455,r*.64,ry*.2,ry*.28],[-L*.425,r*.84,ry*.26,ry*.48],[-L*.405,r*.8,ry*.22,ry*.62]],glass);
    for(const x of[-1,1]){for(let z=-L*.32;z<L*.2;z+=Math.max(1,L/34))m.box(x*r*.995,ry*.16,z,.08,ry*.2,Math.max(.4,L/85),glass);m.box(x*r*1.004,-ry*.14,-L*.06,.05,ry*.14,L*.56,acc);m.box(x*r*1.002,-ry*.35,-L*.34,.05,ry*.8,L*.022,dark)}}
   else if(s.canopy==='bubble')tube([[-L*.2,r*.15,ry*.1,ry*.82],[-L*.13,r*.6,ry*.55,ry*.78],[-L*.03,r*.62,ry*.52,ry*.76],[L*.08,r*.2,ry*.16,ry*.8]],glass);
   else if(s.canopy==='cabin')tube([[-L*.2,r*.7,ry*.2,ry*.55],[-L*.11,r*.92,ry*.42,ry*.55],[L*.04,r*.9,ry*.4,ry*.55],[L*.12,r*.6,ry*.2,ry*.55]],glass);
   else{m.box(0,ry*.9,-L*.02,r*.8,.08,.9,dark);m.box(0,ry*.95,-L*.11,r*.7,.3,.05,glass);tube([[-.0,.22,.24,ry*1.3],[.35,.2,.22,ry*1.3]],[.45,.25,.12])}
   if(s.hump)tube([[-L*.43,r*.3,ry*.2,ry*.7],[-L*.36,r*.75,ry*.55,ry*.66],[-L*.2,r*.7,ry*.5,ry*.66],[-L*.08,r*.2,ry*.1,ry*.7]],body);
  }
  // 날개와 꼬리
  const w=s.wing;
  if(w){const th=Math.max(.12,w.cr*.09);surf(w.y,w.z,0,w.span,w.cr,w.ct,w.sweep,w.dih,th,body,acc);
   if(s.wing2){surf(s.wing2.y,s.wing2.z,0,w.span,w.cr,w.ct,w.sweep,w.dih,th,acc,body);for(const x of[-1,1])for(const z of[.25,1])strut([x*w.span*.68,w.y+.05,w.z+z],[x*w.span*.68,s.wing2.y,s.wing2.z+z],.045,dark)}
   if(w.y>0&&s.canopy==='cabin')for(const x of[-1,1])strut([x*r*.8,-ry*.55,w.z+w.cr*.5],[x*w.span*.45,w.y,w.z+w.cr*.5],.05,metal);
   m.box(-w.span,w.y+w.dih,w.z+w.sweep+w.ct*.3,.14,.14,.3,[1,.1,.1]);m.box(w.span,w.y+w.dih,w.z+w.sweep+w.ct*.3,.14,.14,.3,[.1,1,.3]);
   const tz=L*.32,hc=w.cr*.45+.2;
   if(s.tail==='conv'){surf(ry*.25,tz+L*.04,0,s.ht,hc,hc*.45,s.ht*.35,.1,.12,body,acc);fin(0,ry*.4,tz,s.fin,hc*1.45,hc*.55,s.fin*.55,acc)}
   else if(s.tail==='t'){fin(0,ry*.4,tz,s.fin,hc*1.4,hc*.75,s.fin*.55,acc);surf(ry*.4+s.fin,tz+s.fin*.55,0,s.ht,hc*.85,hc*.4,s.ht*.3,0,.1,body,acc)}
   else if(s.tail==='twin'){surf(0,tz+L*.05,r*.8,s.ht,hc*.7,hc*.25,s.ht*.5,0,.12,body,acc);for(const x of[-1,1])fin(x*r*.8,ry*.3,tz-L*.06,s.fin,hc*.7,hc*.3,s.fin*.6,acc,x*s.fin*.4)}
   else if(s.fin)fin(0,ry*.5,L*.24,s.fin,L*.2,L*.05,L*.16,acc);
  }
  // 엔진
  for(const[x,y,z,er]of s.pods||[]){const el=er*4.2;tube([[z-el*.5,er*.92,er*.92,0],[z-el*.42,er*1.08,er*1.08,0],[z+el*.15,er,er,0],[z+el*.45,er*.62,er*.62,0]],acc,null,x,y);
   tube([[z-el*.5,er*.9,er*.9,0],[z-el*.44,er*.8,er*.8,0]],metal,null,x,y);tube([[z-el*.46,er*.78,er*.78,0],[z-el*.45,.02,.02,0]],dark,null,x,y);tube([[z-el*.55,.02,.02,0],[z-el*.45,er*.26,er*.26,0]],metal,null,x,y);
   tube([[z+el*.45,er*.45,er*.45,0],[z+el*.6,er*.2,er*.2,0]],dark,null,x,y);strut([x,y+er*.8,z],[x*.95,w.y+w.dih*Math.abs(x)/w.span,z+el*.1],er*.12,body)}
  for(const[x,y,z,er]of s.nozzles||[])tube([[z,er,er,0],[z+.7,er*.85,er*.85,0],[z+.72,er*.6,er*.6,0]],dark,null,x,y);
  for(const[x,y,z,pr]of s.prop||[]){if(x){tube([[z+.15,.45,.5,0],[z+.8,.62,.68,0],[z+3.6,.45,.5,0],[z+5,.1,.1,0]],body,null,x,y)}tube([[z-.55,.03,.03,0],[z-.3,pr*.13,pr*.13,0],[z+.08,pr*.16,pr*.16,0]],acc,null,x,y)}
  if(s.needle&&s.nozzles){for(const x of[-1,1])tube([[-L*.12,.35,.45,0],[0,.5,.55,0],[L*.3,.35,.4,0]],body,null,x*r*.85,-ry*.2)}
  // 착륙 장치(별도 모형)
  const g=new Builder(),keep=m.d;
  const gy=-d.gear;
  if(!s.heli){m.d=g.d;
   if(s.floats){for(const x of[-1.5,1.5]){tube([[-L*.42,.05,.08,.15],[-L*.3,.32,.34,0],[L*.12,.36,.34,0],[L*.3,.1,.14,.1]],acc,null,x,gy+.34);for(const z of[-L*.2,L*.06])strut([x,gy+.6,z],[x*.35,-ry*.7,z],.06)}}
   else{const wr=clamp(d.gear*.17,.22,.75),big=L>25,mz=w?w.z+w.sweep*.25+w.cr*.55:0,mx=Math.max(r*1.25,w?w.span*.17:r*1.5);
    for(const x of[-1,1]){strut([x*mx,gy+wr,mz],[x*mx*.8,-ry*.6,mz],wr*.18);for(const dz of big?[-wr*1.1,wr*1.1]:[0])for(const dx of big?[-wr*.55,wr*.55]:[0])wheel(x*mx+dx,gy+wr,mz+dz,wr,wr*.34)}
    const nz=-L*.33;strut([0,gy+wr*.8,nz],[0,-ry*.7,nz],wr*.14);for(const dx of big?[-wr*.45,wr*.45]:[0])wheel(dx,gy+wr*.8,nz,wr*.8,wr*.28)}
   m.d=keep;
  }
  // 회전익
  let rotor=null,tail=null,prop=[];
  if(s.heli){const[x,y,z,R]=s.rotor[0];strut([x,ry*.8,z],[x,y,z],.14,dark);const rb=new Builder();for(let k=0;k<(L>12?5:3);k++){const a=k/(L>12?5:3)*6.283,c=Math.cos(a),n=Math.sin(a),p=(u,v)=>[c*u-n*v,0,n*u+c*v];rb.quad(p(.3,-.14*R/5),p(.3,.14*R/5),p(R,.12*R/5),p(R,-.12*R/5),[.16,.17,.19])}rotor={mesh:rb.upload(gl),pos:[x,y,z]};
   const tb=new Builder();for(let k=0;k<2;k++){const a=k*3.1416,c=Math.cos(a),n=Math.sin(a),p=(u,v)=>[0,c*u-n*v,n*u+c*v];tb.quad(p(0,-.08),p(0,.08),p(R*.19,.08),p(R*.19,-.08),[.2,.2,.2])}tail={mesh:tb.upload(gl),pos:[r*.2,1.1,L*.6]}}
  for(const[x,y,z,pr]of s.prop||[]){const pb=new Builder();for(let k=0;k<(x?4:2);k++){const a=k/(x?4:2)*6.283,c=Math.cos(a),n=Math.sin(a),p=(u,v)=>[c*u-n*v,n*u+c*v,0];pb.quad(p(.1,-.09),p(.1,.09),p(pr,.06),p(pr,-.06),dark);pb.quad(p(pr*.88,-.065),p(pr*.88,.065),p(pr,.061),p(pr,-.061),YEL)}prop.push({mesh:pb.upload(gl),pos:[x,y,z-.2],r:pr})}
  const disc=new Builder(),n=32;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283;disc.tri([0,0,0],[Math.cos(a),Math.sin(a),0],[Math.cos(b),Math.sin(b),0],[.3,.3,.32])}
  return{body:m.upload(gl),gear:g.d.length?g.upload(gl):null,rotor,tail,prop,disc:disc.upload(gl)};
 }
};
