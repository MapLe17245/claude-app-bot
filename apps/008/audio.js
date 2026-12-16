// ===== 音と振動（Web Audio API でその場で作る・外部ファイルなし） =====
// index.html から window.KabiAudio として使う
window.KabiAudio=(function(){
'use strict';
const A={muted:false};
let AC=null;
try{A.muted=localStorage.getItem('kabi008_mute')==='1';}catch(e){}

// スマホの振動で手ごたえ（対応端末のみ・ミュート中は振動もしない）
let lastBuzz=0;
function finePtrBuzz(){try{return window.matchMedia&&window.matchMedia('(pointer:fine)').matches;}catch(e){return false;}}
function buzz(p){
  if(A.muted)return;const now=performance.now();if(now-lastBuzz<90)return;lastBuzz=now;
  try{if(navigator.vibrate&&!finePtrBuzz())navigator.vibrate(p);}catch(e){}
}
function initAudio(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}
  if(AC&&AC.state==='suspended'){try{AC.resume();}catch(e){}}
}
function tone(f,d,type,v,slide,delay){
  if(!AC||A.muted)return;
  try{
    const t=AC.currentTime+(delay||0);
    const o=AC.createOscillator(),g=AC.createGain();
    o.type=type||'sine';
    o.frequency.setValueAtTime(f,t);
    if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(v||0.1,t+0.005);
    g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g);g.connect(AC.destination);
    o.start(t);o.stop(t+d+0.03);
  }catch(e){}
}
function noise(d,v,f){
  if(!AC||A.muted)return;
  try{
    const len=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,len,AC.sampleRate),a=b.getChannelData(0);
    for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*(1-i/len);
    const s=AC.createBufferSource();s.buffer=b;
    const fl=AC.createBiquadFilter();fl.type='highpass';fl.frequency.value=f||2000;
    const g=AC.createGain();g.gain.value=v||0.1;
    s.connect(fl);fl.connect(g);g.connect(AC.destination);s.start();
  }catch(e){}
}
const PENTA=[0,2,4,7,9];
let lastGrowSnd=0;
const sfx={
  // streak＝押さえ続けて伸びたマス数（ドレミソラ…と上がる）／fev＝フィーバー中
  grow(milk,streak,fev){
    const n=performance.now();if(n-lastGrowSnd<50)return;lastGrowSnd=n;
    const k=(streak||0)%15,semi=Math.floor(k/5)*12+PENTA[k%5];
    const f=196*Math.pow(2,semi/12)*(fev?2:1);
    if(fev){tone(f,0.07,'square',0.035,1.3);return;}
    tone(f,0.09,milk?'sine':'triangle',0.07,1.25);
    if(milk)tone(f*2,0.06,'sine',0.03,1.1,0.02);
  },
  eat(c){const m=Math.pow(2,Math.min(c-1,6)*2/12);tone(320*m,0.08,'square',0.07,0.5);tone(240*m,0.1,'square',0.07,0.5,0.09);tone(520*m,0.2,'sine',0.08,1.8,0.18);},
  freeze(){tone(1900,0.16,'sine',0.06,0.6);tone(2600,0.12,'triangle',0.04,0.7,0.05);},
  wither(){tone(140,0.35,'sawtooth',0.05,0.5);},
  nofood(){tone(110,0.12,'square',0.04,0.8);},
  open(){[523,659,784,1047].forEach((f,i)=>tone(f,0.18,'triangle',0.08,1,i*0.08));},
  clear(){[392,523,659,784,1047,1319].forEach((f,i)=>tone(f,0.22,'square',0.05,1,i*0.07));},
  over(){tone(500,1.0,'sawtooth',0.07,0.25);tone(90,0.6,'square',0.05,0.5,0.3);},
  scrub(){for(let k=0;k<4;k++)setTimeout(()=>{noise(0.13,0.06,1500+k*400);tone(180+k*30,0.08,'triangle',0.02,1.3);},k*140);},
  tick(s){if(s<=5){tone(1100+(5-s)*90,0.07,'square',0.045);tone(60,0.12,'sine',0.09,0.7);}else tone(900,0.05,'square',0.035);},
  last(){tone(660,0.09,'triangle',0.06);tone(990,0.14,'triangle',0.06,1,0.08);},
  ready(){tone(880,0.1,'sine',0.07,1.5);tone(1320,0.18,'sine',0.07,1,0.1);tone(1760,0.2,'triangle',0.04,1,0.2);},
  bomb(){tone(70,0.7,'sawtooth',0.1,0.4);tone(140,0.4,'square',0.06,0.3);for(let k=0;k<10;k++)tone(500+Math.random()*1600,0.12,'triangle',0.04,1.6,0.05+k*0.035);[523,784,1047,1568].forEach((f,i)=>tone(f,0.3,'square',0.035,1,0.15+i*0.06));},
  shake(){tone(55,0.9,'sawtooth',0.07,0.7);tone(42,0.7,'square',0.05,1,0.25);tone(70,0.3,'square',0.04,0.6,0.5);},
  wake(){tone(1500,0.12,'sine',0.04,0.7);},
  land(){tone(196,0.18,'sine',0.09,2.2);[392,523,659].forEach((f,i)=>tone(f,0.1,'triangle',0.045,1.3,0.06+i*0.05));},
  warn(){tone(1200,0.07,'square',0.035);tone(1200,0.07,'square',0.035,1,0.14);},
  spray(){noise(0.45,0.12,2500);tone(300,0.2,'sine',0.03,0.5,0.05);},
  sticker(){tone(1568,0.06,'square',0.04);tone(2093,0.1,'square',0.04,1,0.07);},
  bonus(){[784,988,1175,1568,1976].forEach((f,i)=>tone(f,0.12,'triangle',0.06,1,i*0.05));tone(2637,0.3,'sine',0.04,1,0.28);},
  copy(){tone(1046,0.08,'sine',0.05);tone(1568,0.12,'sine',0.05,1,0.08);},
  wrap(on){if(on){noise(0.12,0.035,4000);tone(700,0.08,'sine',0.025,0.7);}else tone(500,0.08,'sine',0.02,1.6);},
  scared(){tone(880,0.06,'square',0.025,1.3);tone(880,0.06,'square',0.025,1.3,0.08);},
  stamp(r){tone(90,0.25,'square',0.09,0.5);noise(0.12,0.08,800);
    if(r==='S')[1047,1319,1568,2093].forEach((f,i)=>tone(f,0.16,'triangle',0.06,1,0.08+i*0.06));
    else if(r==='A')[880,1175].forEach((f,i)=>tone(f,0.14,'triangle',0.05,1,0.08+i*0.07));},
  fever(){[523,659,784,988,1175,1319,1568,1976].forEach((f,i)=>tone(f,0.1,'square',0.04,1,i*0.035));tone(98,0.5,'sawtooth',0.06,2);tone(2093,0.4,'sine',0.04,1,0.3);},
  melt(){tone(1400,0.16,'sine',0.05,0.3);noise(0.12,0.05,3000);},
  rare(){[1319,1568,1976,2637].forEach((f,i)=>tone(f,0.1,'sine',0.05,1,i*0.05));tone(660,0.25,'triangle',0.04,1.5,0.2);},
  rareGet(){[523,659,784,1047,1319,1568,2093].forEach((f,i)=>tone(f,0.14,'square',0.045,1,i*0.045));tone(2637,0.5,'sine',0.05,1,0.32);tone(110,0.3,'sine',0.1,2,0);},
  mission(){[659,880,1175,1568].forEach((f,i)=>tone(f,0.13,'square',0.045,1,i*0.06));tone(1760,0.35,'triangle',0.05,1.2,0.26);},
  step(){for(let k=0;k<3;k++){tone(62,0.22,'sine',0.16,0.6,k*0.42);tone(45,0.14,'square',0.04,0.7,k*0.42);}},
  ventWarn(){tone(620,0.08,'sine',0.045,1.5);tone(620,0.08,'sine',0.045,1.5,0.16);tone(620,0.1,'sine',0.045,1.8,0.32);},
  gust(){noise(0.65,0.11,1100);tone(1100,0.5,'sine',0.03,0.35);tone(300,0.4,'triangle',0.03,0.6,0.05);},
  blackout(){tone(220,0.5,'sawtooth',0.05,0.3);tone(60,0.08,'square',0.06,1,0.05);tone(60,0.08,'square',0.05,1,0.2);noise(0.08,0.05,1500);},
  lightOn(){tone(60,0.05,'square',0.04);tone(880,0.12,'sine',0.05,1.4,0.08);tone(1320,0.15,'sine',0.04,1,0.16);},
  ceiling(){[523,659,784,1047,784,1047,1319,1568].forEach((f,i)=>tone(f,0.25,'triangle',0.07,1,i*0.1));tone(2093,0.8,'sine',0.05,1,0.85);}
};
// ===== BGM：プレイ中だけ小さく流れる「こそこそ増殖」の曲（その場で作る・ループ） =====
// mode 0=止める 1=ふつう 2=残りわずか（速い＋チクタク）。v=段ごとの調の変化
let bgmMode=0,bgmNext=0,bgmStep=0,bgmTimer=null,bgmVar=0;
const BGM_ROOT=[110,87.31,98,82.41];
const BGM_TR=[0,3,5,-2];
const BGM_PEN=[0,3,5,7,10,12,15];
const BGM_MASK=[1,0,1,1,0,1,0,1];
function bgmNote(dl,step){
  const bar=Math.floor(step/8)%4,s=step%8,tr=Math.pow(2,BGM_TR[bgmVar%4]/12),root=BGM_ROOT[bar]*tr;
  if(s===0||s===4){tone(root,0.25,'sine',0.045,0,dl);tone(root*2,0.16,'triangle',0.014,0,dl);} // 1オクターブ上を小さく重ねる（スマホの小さいスピーカーでも低音の動きが聞こえる）
  if(s===2||s===6)tone(root*1.5,0.1,'triangle',0.016,0,dl);
  const h=(((step%32)+1)*2654435761>>>0)%97;
  if(BGM_MASK[s]&&h%3!==0)tone(root*4*Math.pow(2,BGM_PEN[h%7]/12),0.14,'triangle',0.018,0,dl);
  if(bgmMode===2&&s%2===1)tone(2800,0.03,'square',0.006,0,dl);
}
function bgmPump(){
  if(!AC||A.muted||bgmMode===0||AC.state!=='running'||document.hidden)return;
  const now=AC.currentTime,dur=bgmMode===2?0.18:0.26;
  if(bgmNext<now)bgmNext=now+0.05;
  for(let k=0;k<8&&bgmNext<now+0.25;k++){bgmNote(bgmNext-now,bgmStep);bgmStep++;bgmNext+=dur;}
}
function bgmSet(m,v){
  m=m|0;
  if(m!==bgmMode){if(bgmMode===0){bgmStep=0;bgmNext=0;}bgmMode=m;}
  if(v!==undefined)bgmVar=Math.max(0,v|0);
  if(m>0&&!bgmTimer)bgmTimer=setInterval(()=>{try{bgmPump();}catch(e){}},60);
  else if(m===0&&bgmTimer){clearInterval(bgmTimer);bgmTimer=null;}
}
function setMuted(m){A.muted=!!m;try{localStorage.setItem('kabi008_mute',A.muted?'1':'0');}catch(e){}}
A.buzz=buzz;A.initAudio=initAudio;A.tone=tone;A.noise=noise;A.sfx=sfx;A.setMuted=setMuted;A.bgmSet=bgmSet;
return A;
})();
