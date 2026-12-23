'use strict';
// 효과음: 전부 실시간 합성
const Sound=(()=>{
let ac=null,master,cabin,nb,verb,on=true,last={},N={},thunderQ=0;
const P=(p,v,t=.08)=>p.setTargetAtTime(v,ac.currentTime,t);
function osc(type,f,to){const o=ac.createOscillator(),g=ac.createGain();if(typeof type==='string')o.type=type;else o.setPeriodicWave(type);o.frequency.value=f;g.gain.value=0;o.connect(g);g.connect(to||cabin);o.start();return{f:o.frequency,g:g.gain,node:g,o}}
function noiseSrc(type,freq,q,to){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;s.loopStart=Math.random();fl.type=type;fl.frequency.value=freq;fl.Q.value=q||1;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(to||cabin);s.start();return{f:fl.frequency,g:g.gain,node:g}}
function init(){
 if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ac=new A();
  const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);master=ac.createGain();master.gain.value=.9;master.connect(comp);
  cabin=ac.createBiquadFilter();cabin.type='lowpass';cabin.frequency.value=16000;cabin.connect(master);
  nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.6+b*3}
  // 잔향
  const ir=ac.createBuffer(2,ac.sampleRate*2.2,ac.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,3)}
  verb=ac.createConvolver();verb.buffer=ir;const vg=ac.createGain();vg.gain.value=.5;verb.connect(vg);vg.connect(master);
  // 피스톤 폭발음 파형
  const re=new Float32Array(32),im=new Float32Array(32);for(let k=1;k<32;k++){re[k]=Math.cos(k*.7)/Math.pow(k,.85);im[k]=Math.sin(k*1.9)/k}
  const pw=ac.createPeriodicWave(re,im);
  const eqf=ac.createBiquadFilter();eqf.type='lowpass';eqf.frequency.value=900;eqf.connect(cabin);N.engF=eqf.frequency;
  N.p1=osc(pw,30,eqf);N.p2=osc(pw,30.4,eqf);N.p3=osc('sine',15,eqf);
  N.exh=noiseSrc('bandpass',180,.8);N.blade=osc('sawtooth',60,eqf);
  N.fan1=osc('sine',900);N.fan2=osc('sine',1350);N.fan3=osc('triangle',220);N.buzz=osc('sawtooth',120,eqf);
  N.roar=noiseSrc('lowpass',500,.5);N.hiss=noiseSrc('bandpass',3200,.6);N.ab=noiseSrc('lowpass',140,.7);
  // 로터: 날개 통과 주기로 잡음을 끊는다
  N.rotor=noiseSrc('lowpass',320,1,cabin);const am=ac.createGain();am.gain.value=0;const lfo=ac.createOscillator();lfo.type='sawtooth';lfo.frequency.value=14;const lg=ac.createGain();lg.gain.value=0;lfo.connect(lg);const chop=ac.createGain();chop.gain.value=0;N.rotor.node.disconnect();N.rotor.node.connect(chop);chop.connect(cabin);lg.connect(chop.gain);lfo.start();N.chopF=lfo.frequency;N.chopD=lg.gain;N.chopB=chop.gain;N.thump=osc('sine',48);
  N.wind=noiseSrc('bandpass',600,.45);N.buffet=noiseSrc('lowpass',110,2);N.rain=noiseSrc('highpass',2600,.7);N.patter=noiseSrc('bandpass',900,1.2);N.roll=noiseSrc('lowpass',220,1);N.spray=noiseSrc('bandpass',1500,.5);N.motor=osc('sawtooth',310,cabin);N.start=osc('sawtooth',80,cabin);N.stall=osc('square',410,master);N.over=osc('square',880,master);
 }
 if(ac.state==='suspended')ac.resume();return true;
}
function update(f,st){
 if(!ac)return;
 if(!on||!f||st.paused||f.crashed){for(const k in N){const n=N[k];if(n&&n.g)P(n.g,0)}if(N.chopB){P(N.chopB,0);P(N.chopD,0)}return}
 const d=f.d,n=f.n1,v=f.tas,e=d.eng,inside=st.cockpit;
 const att=inside?1:st.tower?clamp(70/(st.dist||70),.06,1):clamp(1-st.dist/900,.45,1);
 // 도플러
 const dop=st.tower?clamp(343/(343+(st.closing||0)),.6,1.7):1;
 P(cabin.frequency,inside?(d.m.canopy==='open'?9000:2600):st.tower?clamp(12000-st.dist*8,900,12000):11000);
 const piston=e==='piston'||e==='turboprop',rpm=(e==='turboprop'?.55+n*.45:n),base=(e==='turboprop'?78:22+rpm*62)*dop*(d.mass>3000?.8:1),live=n>.02?1:0;
 P(N.engF,piston?500+n*1800:700);
 for(const[o,m,g]of[[N.p1,1,.16],[N.p2,1.012,.11],[N.p3,.5,.14]]){P(o.f,base*m);P(o.g,piston?live*att*g*(.45+n*.55):0)}
 P(N.blade.f,base*(e==='turboprop'?1.5:2.02));P(N.blade.g,piston?live*att*.035*n:0);
 P(N.exh.f,140+rpm*260);P(N.exh.g,piston?live*att*(.08+n*.2):0);
 const jet=e==='fan'||e==='jet';
 P(N.fan1.f,(380+n*1900)*dop);P(N.fan2.f,(570+n*2870)*dop);P(N.fan3.f,(90+n*330)*dop);
 const front=inside?.6:1;
 P(N.fan1.g,jet&&live?att*front*(.018+n*.014):e==='turboprop'&&live?att*.02:0);P(N.fan2.g,jet&&live?att*front*.008:0);P(N.fan3.g,jet&&live?att*.03*n:0);
 P(N.buzz.f,(70+n*90)*dop);P(N.buzz.g,e==='fan'&&n>.82?att*.04*(n-.82)*5:0);
 P(N.roar.f,160+n*(e==='jet'?1100:650));P(N.roar.g,jet&&live?att*(.08+n*n*(e==='jet'?.55:.4))*(inside?.6:1):0);
 P(N.hiss.g,jet&&live?att*n*.045:0);
 P(N.ab.g,d.ab&&n>.95?att*.9:0);
 const heli=e==='heli',rr=f.rpm??0;
 P(N.chopF,(d.mass>3000?18:13)*rr+.5);P(N.chopB,heli?att*rr*.35:0);P(N.chopD,heli?att*rr*.35:0);P(N.rotor.g,heli?.9+f.throttle*.6:0);P(N.thump.f,d.mass>3000?38:52);P(N.thump.g,heli?att*rr*.12:0);
 if(heli){P(N.fan1.f,1500*rr+200);P(N.fan1.g,att*.012*rr);P(N.roar.g,att*.06*rr)}
 // 바람·진동·지면
 const wv=clamp(v/220,0,1.2);
 P(N.wind.g,wv*(d.m.canopy==='open'&&inside?1.1:.5)*(inside?1:.6)+(f.gearAnim>.1&&d.retract&&!f.onGround?wv*.25:0)+(f.spoiler&&!f.onGround?wv*.4:0));P(N.wind.f,280+v*5);
 P(N.buffet.g,(f.stalled?.9:0)+(f.mach>.92&&f.mach<1.05?.3:0)+clamp((f.g-3)*.08,0,.4)+(f.onGround?0:Weather.w.turb*.15*wv)+(f.vrs?.8:0));
 const rk=Weather.w.snow>.5?0:Weather.w.precip;P(N.rain.g,rk*(inside?.14:.09));P(N.patter.g,inside?rk*(.08+wv*.3):0);
 P(N.roll.g,f.onGround&&v>2&&!d.float?clamp(v/60,0,1)*(.7+Math.random()*.5):0,.03);P(N.roll.f,120+v*3);
 P(N.spray.g,f.onGround&&d.float&&v>3?clamp(v/40,0,.6):0);
 const moving=d.retract&&f.gearAnim>.02&&f.gearAnim<.98;P(N.motor.g,moving||st.flapMove?.025*(inside?1:.5):0);P(N.motor.f,moving?260:340);
 P(N.start.g,f.starting?.05:0);P(N.start.f,f.starting?60+f.starting*(jet?110:e==='heli'?70:30)+(piston?Math.sin(f.starting*40)*40:0):60);
 P(N.stall.g,f.stalled&&inside!==null&&performance.now()%420<250?.07:0,.01);
 const ias=v*Math.sqrt(f.rho()/1.225);P(N.over.g,!f.onGround&&(ias>d.vne||f.flaps&&ias>d.vfe)&&performance.now()%200<100?.06:0,.01);
}
function burst(freq,dur,vol,type,at,q,to){const t=ac.currentTime+(at||0),s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;fl.type=type||'lowpass';fl.frequency.value=freq;fl.Q.value=q||1;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(to||master);s.start(t,Math.random(),dur+.1)}
function tone(f,dur,at,vol,type,to){const t=ac.currentTime+(at||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur)}
const FX={
 click:()=>{burst(3000,.03,.25,'bandpass');tone(900,.04,0,.05)},
 switch:()=>{burst(1800,.05,.5,'bandpass',0,3);burst(900,.05,.3,'bandpass',.06,3)},
 warn:()=>{tone(950,.12,0,.14,'square');tone(700,.12,.14,.14,'square')},
 touch:(k=1)=>{tone(75,.3,0,.6*k,'sine',40);burst(400,.3,.6*k);burst(2400,.35,.35*k,'bandpass',0,6);tone(2100,.22,.01,.03*k,'sawtooth',1500)},
 splash:()=>{burst(1400,1.2,.7,'bandpass');burst(300,.8,.6)},
 crash:()=>{for(let i=0;i<10;i++){burst(200+Math.random()*2500,.5+Math.random(),.6,'bandpass',i*.06);tone(30+Math.random()*90,.8,i*.04,.2,'sawtooth')}burst(120,2.5,1,'lowpass',0,1,verb)},
 gear:()=>{burst(250,.25,.6);tone(120,.3,0,.2,'sine',60)},
 flap:()=>burst(500,.12,.3),
 ring:()=>{tone(784,.3,0,.15);tone(1175,.5,.1,.15);tone(1568,.6,.2,.08)},
 win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.5,i*.13,.14,'triangle')),
 chime:()=>{tone(880,.8,0,.1);tone(660,1,.35,.1)},
 apoff:()=>{for(let i=0;i<3;i++)tone(1100,.1,i*.16,.12,'square')},
 boom:()=>{burst(150,1.5,1,'lowpass',0,1,verb);burst(150,.6,1)}
};
function play(n,gap,arg){if(!on||!init())return;const now=performance.now();if(now-(last[n]||0)<(gap||60))return;last[n]=now;FX[n](arg)}
function thunder(dist){if(!on||!ac)return;const delay=Math.min(6,dist/343),k=clamp(1.3-dist/8000,.25,1);
 if(dist<1500)burst(2500,.25,.9*k,'bandpass',delay,.5);for(let i=0;i<6;i++)burst(90+Math.random()*200,1.2+Math.random()*1.6,k*(.9-i*.1),'lowpass',delay+i*.22+Math.random()*.2,.7,i%2?verb:master)}
// 조종석 음성 안내
function say(t){if(!on)return;try{if(window.AndroidTTS)AndroidTTS.speak(t);else if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=1.15;speechSynthesis.speak(u)}}catch(e){}}
return{init,play,update,thunder,say,toggle(){on=!on;if(!on)update(null,{});return on},get on(){return on},state:()=>ac&&ac.state};
})();
