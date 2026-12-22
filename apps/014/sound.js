// わたあめ恐竜工房：音（効果音・なき声・消音・反響の土台）
// 画面の状態は持たない。共有する状態は WSND.S に入れて、本体からは S.AC などで読む。
// BGMの進行（どの画面で何を鳴らすか）は本体の bgmTick が持つ。
window.WSND=(function(){
'use strict';
const S={AC:null,master:null,humG:null,humO:null,humF:null,noiseBuf:null,muted:false,bgmBus:null,echoIn:null};
function wake(AC){try{const p=AC.resume();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
function initAudio(){
 // 電話や別のアプリで止められたあと（iPhone では interrupted）も、次のタップで音がもどるように
 if(S.AC){if(S.AC.state!=='running')wake(S.AC);return}
 try{
  const AC=new (window.AudioContext||window.webkitAudioContext)();S.AC=AC;
  const master=AC.createGain();master.gain.value=S.muted?0:.6;master.connect(AC.destination);S.master=master;
  const humO=AC.createOscillator();humO.type='sawtooth';humO.frequency.value=70;
  const humF=AC.createBiquadFilter();humF.type='lowpass';humF.frequency.value=380;
  const humG=AC.createGain();humG.gain.value=0;
  humO.connect(humF);humF.connect(humG);humG.connect(master);humO.start();
  S.humO=humO;S.humF=humF;S.humG=humG;
  const nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;S.noiseBuf=nb;
  // BGM用：洞窟の反響（ディレイ＋フィードバック）
  const bgmBus=AC.createGain();bgmBus.gain.value=0;bgmBus.connect(master);
  const echoIn=AC.createGain();echoIn.gain.value=1;
  const dl=AC.createDelay(1);dl.delayTime.value=.37;const fb=AC.createGain();fb.gain.value=.45;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;
  bgmBus.connect(dl);echoIn.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(master);
  S.bgmBus=bgmBus;S.echoIn=echoIn;
 }catch(e){S.AC=null}
}
// 反響つきの音（BGM・しずく用）
function etone(f,dur,type,vol,delay,toEcho){
 const AC=S.AC;if(!AC||S.muted||!S.bgmBus)return;
 try{const t=AC.currentTime+(delay||0);const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.015);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(toEcho?S.echoIn:S.bgmBus);if(toEcho)g.connect(S.master);o.start(t);o.stop(t+dur+.05)}catch(e){}
}
function tone(f,dur,type,vol,to,delay){
 const AC=S.AC;if(!AC||S.muted)return;
 try{const t=AC.currentTime+(delay||0);const o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g);g.connect(S.master);o.start(t);o.stop(t+dur+.05)}catch(e){}
}
function noise(dur,f1,f2,vol,delay){
 const AC=S.AC;if(!AC||S.muted||!S.noiseBuf)return;
 try{const t=AC.currentTime+(delay||0);const s=AC.createBufferSource();s.buffer=S.noiseBuf;const bf=AC.createBiquadFilter();bf.type='bandpass';bf.Q.value=3;bf.frequency.setValueAtTime(f1,t);bf.frequency.exponentialRampToValueAtTime(f2,t+dur);const g=AC.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);s.connect(bf);bf.connect(g);g.connect(S.master);s.start(t);s.stop(t+dur+.05)}catch(e){}
}
function roar(p){p=p||1;tone(220*p,.55,'sawtooth',.25,90*p);tone(330*p,.45,'square',.08,120*p,.03);noise(.6,1400*p,300*p,.35)}
// 種類ごとのなき声
const VOICE={chibi:'キュイッ',pata:'ピピピッ',manmaru:'ボヨヨーン',king:'ゴゴゴ…ガオォォ',toge:'シャーッ',niji:'ラ〜ラ〜ガオ',nobi:'ポォ〜〜ン',gabu:'ガブガブッ',shippo:'ペシッ ガオ',petan:'ペチャッ',oomofu:'ゴォォ…',futsu:'ガオッ',cola:'シュワッ…ケプッ',matcha:'ズズッ…ほぅ',ginga:'キラリラ〜ン☆'};
function voice(dn){
 const m=dn.f?dn.f.mean:.3,p=1.6-Math.min(.9,m*1.6);
 switch(dn.sp){
  case 'chibi':tone(1300,.14,'sine',.22,2300);tone(1700,.14,'sine',.18,2700,.13);break;
  case 'pata':for(let i=0;i<3;i++)tone(1600+i*200,.07,'triangle',.18,2400,i*.09);noise(.3,3000,5000,.08);break;
  case 'manmaru':tone(180,.5,'sine',.32,520);tone(520,.4,'sine',.15,200,.18);break;
  case 'king':roar(.55);tone(70,1.2,'sawtooth',.2,45,.1);roar(.5);noise(1.2,500,120,.25,.35);[0,.3,.6].forEach((d,i)=>tone(110,.5,'sawtooth',.06/(i+1),70,.5+d));break;
  case 'toge':noise(.5,5000,2500,.35);tone(900,.2,'square',.06,600);break;
  case 'niji':[523,659,784,988].forEach((f,i)=>tone(f,.18,'triangle',.16,null,i*.08));roar(1.4);break;
  case 'nobi':tone(330,.7,'triangle',.22,660);tone(495,.6,'sine',.1,990,.05);break;
  case 'gabu':for(let i=0;i<2;i++){tone(260,.12,'square',.15,120,i*.18);noise(.1,1200,500,.3,i*.18)}break;
  case 'shippo':noise(.08,4000,1500,.4);roar(p*1.1);break;
  case 'petan':tone(400,.15,'sine',.25,150);noise(.12,800,300,.25);break;
  case 'cola':noise(.45,7000,3500,.22);for(let i=0;i<6;i++)tone(1800+Math.random()*1600,.04,'sine',.08,null,i*.06);tone(120,.22,'sawtooth',.22,75,.5);noise(.15,500,250,.2,.5);break;
  case 'matcha':noise(.4,2500,900,.18);tone(240,.7,'sine',.22,180,.42);tone(360,.5,'sine',.06,270,.45);break;
  case 'ginga':[1568,1319,1760,2093,2637,3136].forEach((f,i)=>tone(f,.35,'sine',.12,null,i*.07));tone(196,1,'triangle',.18,392,.1);tone(294,1,'sine',.08,588,.15);break;
  default:roar(p);
 }
}
function pop(p){tone(500*(p||1),.12,'sine',.25,1200*(p||1))}
function fanfare(){[523,659,784,1047].forEach((f,i)=>tone(f,.25,'triangle',.2,null,i*.09))}
function setHum(v){if(!S.AC||!S.humG)return;try{S.humG.gain.setTargetAtTime(S.muted?0:v,S.AC.currentTime,.05)}catch(e){}}
// 巻く音の高さ（回す勢い・ざらめの残りで変わる）
function setHumPitch(f){if(!S.AC||!S.humO)return;try{S.humO.frequency.setTargetAtTime(f,S.AC.currentTime,.05)}catch(e){}}
// 消音ボタン（.mute）と、その設定の保存
const showMute=()=>document.querySelectorAll('.mute').forEach(x=>x.textContent=S.muted?'🔇':'🔊');
document.querySelectorAll('.mute').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();S.muted=!S.muted;showMute();if(S.master)S.master.gain.value=S.muted?0:.6;try{localStorage.setItem('wataDino014m',S.muted?'1':'0')}catch(_){}}));
try{if(localStorage.getItem('wataDino014m')==='1'){S.muted=true;showMute()}}catch(_){}
// 裏に回ったら音を止める
document.addEventListener('visibilitychange',()=>{try{const AC=S.AC;if(!AC)return;if(document.hidden){if(AC.state==='running')AC.suspend()}else if(AC.state!=='running')wake(AC)}catch(_){}});
return {S,initAudio,etone,tone,noise,roar,VOICE,voice,pop,fanfare,setHum,setHumPitch};
})();
