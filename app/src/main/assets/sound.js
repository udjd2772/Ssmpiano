'use strict';
const Sound=(()=>{
let ac=null,master,eng,eng2,engG,engF,wind,windG,rainG,on=true,last={};
function init(){
 if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ac=new A();master=ac.createGain();master.connect(ac.destination);
  const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const noise=(f,type)=>{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;fl.type=type;fl.frequency.value=f;g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(master);s.start();return[g,fl]};
  [windG,wind]=noise(700,'bandpass');[rainG]=noise(3500,'highpass');
  engF=ac.createBiquadFilter();engF.type='lowpass';engG=ac.createGain();engG.gain.value=0;engF.connect(engG);engG.connect(master);
  eng=ac.createOscillator();eng2=ac.createOscillator();eng.type='sawtooth';eng2.type='square';eng.connect(engF);eng2.connect(engF);eng.start();eng2.start()}
 if(ac.state==='suspended')ac.resume();return true;
}
function update(f,paused){
 if(!ac)return;const t=ac.currentTime,set=(p,v)=>p.setTargetAtTime(v,t,.1);
 if(!on||paused||!f||f.crashed){set(engG.gain,0);set(windG.gain,0);set(rainG.gain,0);return}
 const jet=f.d.sound==='jet',th=f.engineOk&&f.fuel>0?f.throttle:0,v=V.len(f.vel);
 set(eng.frequency,jet?55+th*120:38+th*75);set(eng2.frequency,jet?700+th*1500:19+th*38);set(engF.frequency,jet?300+th*2200:200+th*900);
 set(engG.gain,f.engineOk?(jet?.05:.09)+th*.07:0);set(windG.gain,clamp(v/250,0,1)*.22+(f.onGround&&v>5?.12:0));set(wind.frequency,f.onGround?160:350+v*5);set(rainG.gain,Render.env.wx.rain?.05:0);
}
function tone(f,dur,at,vol,type){const t=ac.currentTime+(at||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(vol||.15,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur)}
const FX={click:()=>tone(900,.05,0,.08),stall:()=>{tone(620,.18,0,.2,'square');tone(620,.18,.25,.2,'square')},warn:()=>{tone(950,.12,0,.18,'square');tone(700,.12,.14,.18,'square')},touch:()=>{tone(90,.25,0,.5);tone(2200,.18,0,.05,'sawtooth')},crash:()=>{for(let i=0;i<8;i++)tone(40+Math.random()*120,.7,i*.05,.3,'sawtooth')},ring:()=>{tone(784,.2,0,.2);tone(1175,.4,.1,.2)},win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.4,i*.13,.18,'triangle')),gear:()=>{tone(150,.5,0,.15,'sawtooth');tone(100,.3,.5,.2)},chime:()=>{tone(880,.5,0,.12);tone(660,.7,.3,.12)}};
function play(n,gap){if(!on||!init())return;const now=performance.now();if(now-(last[n]||0)<(gap||60))return;last[n]=now;FX[n]()}
return{init,play,update,toggle(){on=!on;return on},get on(){return on}};
})();
