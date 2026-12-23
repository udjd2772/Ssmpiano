'use strict';
// 효과음: 음원 파일 없이 WebAudio로 합성
const Sound=(()=>{
let ac=null,out=null,noiseBuf=null,on=true;const last={};
try{on=localStorage.getItem('samguk-sound')!=='off'}catch(e){}
function init(){
 if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ac=new A();out=ac.createDynamicsCompressor();out.connect(ac.destination);
  noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume();return true;
}
function env(t,dur,vol,att){const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(att||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(out);return g}
function tone(f,dur,{type='sine',vol=.2,at=0,to,att}={}){const t=ac.currentTime+at,o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(env(t,dur,vol,att));o.start(t);o.stop(t+dur+.05)}
function noise(dur,f,{type='bandpass',vol=.3,at=0,q=1,to,att}={}){const t=ac.currentTime+at,s=ac.createBufferSource(),fl=ac.createBiquadFilter();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(to)fl.frequency.exponentialRampToValueAtTime(to,t+dur);s.connect(fl);fl.connect(env(t,dur,vol,att));s.start(t);s.stop(t+dur+.05)}
const drum=(at,v)=>{tone(120,.3,{at,to:45,vol:v||.6});noise(.08,300,{type:'lowpass',at,vol:.25})};
const brass=(f,at,dur)=>{for(const d of[1,1.006,2])tone(f*d,dur,{type:'sawtooth',at,vol:d===2?.03:.08,att:.05})};
const FX={
 click:()=>tone(880,.06,{type:'triangle',vol:.12,to:600}),
 coin:()=>{tone(988,.09,{type:'square',vol:.08});tone(1319,.22,{type:'square',vol:.08,at:.08})},
 fail:()=>tone(220,.25,{type:'sawtooth',vol:.1,to:110}),
 march:()=>{for(let i=0;i<3;i++)noise(.07,500,{type:'lowpass',at:i*.08,vol:.3})},
 clash:()=>{noise(.12,5200,{vol:.35,q:3});for(const f of[1870,2637,3520])tone(f*(.95+Math.random()*.1),.22,{type:'square',vol:.035});drum(0,.25)},
 arrow:()=>{for(let i=0;i<4;i++)noise(.2,3000,{at:i*.04,to:900,q:5,vol:.18});noise(.08,900,{at:.38,vol:.3})},
 fire:()=>{noise(.9,400,{type:'lowpass',to:1600,vol:.5,att:.15});for(let i=0;i<14;i++)noise(.03,2500+Math.random()*3000,{at:Math.random()*.8,vol:.15,q:6})},
 magic:()=>{for(let i=0;i<6;i++)tone(500+i*140,.35,{at:i*.06,vol:.08,to:900+i*120})},
 rout:()=>{drum(0);drum(.14,.4);noise(.5,900,{type:'lowpass',to:120,vol:.3})},
 drum:()=>{drum(0);drum(.18);drum(.3,.4)},
 gong:()=>{for(const[f,v]of[[98,.35],[147,.2],[233,.12],[311,.08]])tone(f,1.6,{vol:v,to:f*.97});noise(.5,1200,{vol:.15})},
 horn:()=>{brass(196,0,.35);brass(294,.3,.7);drum(0);drum(.3)},
 win:()=>{[392,523,659].forEach((f,i)=>brass(f,i*.14,.22));brass(784,.42,.8);drum(.42)},
 lose:()=>{[392,370,330].forEach((f,i)=>brass(f,i*.28,.3));brass(262,.84,1)}
};
function play(n){if(!on||!n||!FX[n]||!init())return;const now=performance.now();if(now-(last[n]||0)<60)return;last[n]=now;try{FX[n]()}catch(e){}}
function toggle(){on=!on;try{localStorage.setItem('samguk-sound',on?'on':'off')}catch(e){}if(on)play('coin')}
document.addEventListener('pointerdown',()=>{if(on)init()});
return{play,toggle,get on(){return on},names:Object.keys(FX),state:()=>ac&&ac.state};
})();
