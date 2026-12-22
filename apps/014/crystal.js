// ---------- 奥の部屋「水晶の間」（分割の第6歩：window.WCRYSTAL） ----------
// 7色の水晶の楽器と、上の壁画のメロディ（同じ順にならすと共鳴）。
// orgel.js と同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.W / A.H / A.mode / A.room / A.caveBg / A.caveD / A.parts / A.conf / A.night … その時点の値を読む（getter）
//   A.recNote(k) / A.orgBusy() … オルゴール箱（orgel.js）への橋わたし
// 壁画の並び（mural）・何音目まで合っているか（mplay）・共鳴の残り時間（resoT）・お手本の終わる時刻（mDemo）は
// このファイルの中だけで持つ。本体からは reset() / ensureMural() / resoT() / demo() で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WCRYSTAL(A) が1回だけ呼ばれる。
window.WCRYSTAL=function(A){
'use strict';
const {hiki,etone,noise,toast,store,checkBadges,pick,fanfare,addFly,rgb,FL,CRF,CRN,TAU}=A;
let mural=[],mplay=0,resoT=0,resoN=0,mDemo=0;
const inRoom=()=>A.mode==='cave'&&A.room===1;

// 部屋を出たら、お手本の残りの音もとりやめる（すぐもどると、前の壁画の音が続き、その間は正しくならしても数えられなかった）
let tok=0;
function stopDemo(){mDemo=0;tok++}
function reset(){resoT=0;mural=[];mplay=0;stopDemo()}
function ensureMural(){if(!mural.length)newMural()}
function muralGeo(){const W=A.W,H=A.H;return {x:W/2+(W<500?W*.06:0),y:Math.max(H*.215,W<360?172:158),w:Math.min(W*.6,240),h:46}}
function inMural(x,y){const m=muralGeo();return Math.abs(x-m.x)<m.w/2+6&&Math.abs(y-m.y)<m.h/2+6}
function crAt(x,y){const bg=A.caveBg;if(!bg||!bg.big)return -1;let b=-1,bd=1e9;for(const c of bg.big){const dx=Math.abs(x-c.x);if(dx<c.s*.8&&y>c.y-c.s*2.4&&y<c.y+c.s*.5&&dx<bd){bd=dx;b=c.i}}return b}
function newMural(){const n=Math.min(6,4+resoN);mural=[];for(let i=0;i<n;i++){let c;do{c=Math.floor(Math.random()*7)}while(i&&c===mural[i-1]);mural.push(c)}mplay=0}

function ringCr(k,demo){
 const bg=A.caveBg,c=bg&&bg.big&&bg.big[k];if(!c)return;c.lit=1;const f=CRN[k],T=A.T;
 etone(f*2,1.3,'sine',.09,0,true);etone(f*4,.5,'triangle',.02,.01,true);etone(f*6,.25,'sine',.012,.02,true);
 const parts=A.parts;for(let i=0;i<6;i++){const a=-Math.PI*Math.random(),v=60+Math.random()*90;parts.push({x:c.x,y:c.y-c.s*1.6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:.8,c:CRF[k],star:1})}
 if(demo)return;
 A.recNote(k);
 let n=null,nd=1e9;for(const d of A.caveD){const dd=Math.abs(d.x-c.x);if(dd<nd){nd=dd;n=d}}
 if(n&&nd<A.W*.3&&n.singAt==null){n.singAt=T+.3;n.note=f;n.final=0}
 if(resoT>0||mDemo>T||A.orgBusy())return;
 if(k===mural[mplay]){mplay++;if(mplay>=mural.length)resonate()}else mplay=k===mural[0]?1:0;
}
function playMural(){
 if(resoT>0||mDemo>A.T||A.orgBusy())return;mplay=0;const st=.42;mDemo=A.T+mural.length*st+.3;
 noise(.3,700,300,.1);const my=tok;
 mural.forEach((k,i)=>setTimeout(()=>{if(my===tok&&inRoom())ringCr(k,1)},300+i*st*1000));
}
function resonate(){
 const save=A.save;resoT=4.5;resoN++;save.reso=(save.reso||0)+1;
 for(let k=0;k<7;k++)setTimeout(()=>{const bg=A.caveBg;if(inRoom()&&bg&&bg.big){bg.big[k].lit=1;etone(CRN[k]*2,1,'sine',.05,0,true)}},200+k*110);
 setTimeout(()=>{if(!inRoom())return;const W=A.W,H=A.H;
  [262,330,392,523,659,784].forEach((f,i)=>etone(f,2.8,'triangle',.05,i*.02,true));etone(131,3,'sine',.12,0,true);
  const conf=A.conf;for(let i=0;i<70;i++)conf.push({x:Math.random()*W,y:-20-Math.random()*H*.3,vx:(Math.random()-.5)*60,vy:80+Math.random()*120,r:Math.random()*TAU,vr:(Math.random()-.5)*10,c:CRF[i%7],w:4+Math.random()*5,l:5});
  let grown=0;A.caveD.forEach((d,i)=>{d.awake=4;d.vy=240+Math.random()*120;d.heart=2.4;d.bub=pick(['キラキラ〜','きれい…','♪♪♪','ふしぎ！','共鳴だ！','からだがポカポカ']);d.bt=2.2;d.bdl=i*.05;if(d.o&&(d.o.g||0)<10){d.o.g=(d.o.g||0)+1;grown++}});
  const nt=!!A.night;
  if(nt){save.nreso=(save.nreso||0)+1;
   const parts=A.parts;for(let i=0;i<50;i++)parts.push({x:Math.random()*W,y:-10-Math.random()*H*.2,vx:(Math.random()-.5)*30,vy:60+Math.random()*160,l:2.4+Math.random(),c:CRF[i%7],star:1});
   [1047,1319,1568,2093,1568,1319,1047].forEach((f,i)=>etone(f,.6,'sine',.035,.8+i*.13,true));
   for(let i=0;i<10;i++)addFly(Math.random()*W,H*.2+Math.random()*H*.4,14)}
  newMural();const nw=checkBadges();store();fanfare();
  toast((nt?'🌌 夜の水晶が<b>星の共鳴</b>！<br><span style="font-size:13px">天井から星がふってきた…<br>':'💎 水晶が<b>共鳴</b>した！<br><span style="font-size:13px">')+(grown?'光をあびて '+grown+' '+hiki(grown)+'が少し大きくなった':'みんなうっとり…')+'<br>壁画の模様が変わった（こんどは'+mural.length+'音）</span>'+(nw.length?'<br>'+nw.join('<br>'):''));
 },1000);
}

function drawCrRoom(g,dt){
 resoT=Math.max(0,resoT-dt);
 const T=A.T,night=A.night,bg=A.caveBg;
 const m=muralGeo();
 g.fillStyle='#33365a';g.beginPath();g.roundRect?g.roundRect(m.x-m.w/2,m.y-m.h/2,m.w,m.h,8):g.rect(m.x-m.w/2,m.y-m.h/2,m.w,m.h);g.fill();
 g.strokeStyle=night?'rgba(255,220,130,'+(mDemo>T?.9:.45+.2*Math.sin(T*2))+')':'rgba(200,215,255,'+(mDemo>T?.8:.35)+')';g.lineWidth=2;g.stroke();
 g.fillStyle=night?'rgba(255,235,170,.9)':'rgba(225,230,255,.8)';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText(night?'🌌 星の壁画（タップでお手本）':'古い壁画（タップでお手本）',m.x,m.y-m.h/2+14,m.w-8);
 const n=mural.length,sp=m.w/(n+1);
 for(let i=0;i<n;i++){const x=m.x-m.w/2+sp*(i+1),y=m.y+8,on=i<mplay,b=on?1:.6+.1*Math.sin(T*2+i);
  g.fillStyle=rgb(FL[CRF[mural[i]]].c,b);g.beginPath();g.moveTo(x,y-10);g.lineTo(x+6,y);g.lineTo(x,y+8);g.lineTo(x-6,y);g.closePath();g.fill();
  if(on){g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke()}
  if(i<n-1){g.fillStyle='rgba(220,225,255,.35)';g.fillRect(x+9,y-1,sp-18,2)}}
 if(!bg||!bg.big)return;
 for(const c of bg.big){c.lit=Math.max(0,c.lit-dt*1.3);const col=FL[CRF[c.i]].c,l=Math.max(c.lit,resoT>0?.5+.5*Math.sin(T*8+c.i):0),tw=Math.min(1,.6+.12*Math.sin(T*1.8+c.i*1.3)+l*.4);
  if(resoT>0){const a=Math.min(1,resoT/2)*.35;const lg=g.createLinearGradient(0,0,0,c.y);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(1,rgb(col,1).replace('rgb','rgba').replace(')',','+a.toFixed(3)+')'));g.fillStyle=lg;g.fillRect(c.x-c.s*.35,0,c.s*.7,c.y)}
  g.fillStyle='#1c2240';g.beginPath();g.ellipse(c.x,c.y,c.s*.95,c.s*.26,0,0,TAU);g.fill();
  g.save();g.translate(c.x,c.y);const sc=1+c.lit*.1;g.scale(sc,sc);
  const sh=(ox,w,h,k)=>{g.fillStyle=rgb(col,tw*k);g.beginPath();g.moveTo(ox-w,0);g.lineTo(ox-w*.8,-h*.75);g.lineTo(ox,-h);g.lineTo(ox+w*.8,-h*.75);g.lineTo(ox+w,0);g.closePath();g.fill();
   g.fillStyle='rgba(255,255,255,'+(.22+l*.5).toFixed(3)+')';g.beginPath();g.moveTo(ox-w*.55,-h*.08);g.lineTo(ox-w*.45,-h*.7);g.lineTo(ox-w*.1,-h*.86);g.lineTo(ox-w*.15,-h*.08);g.closePath();g.fill()};
  sh(-c.s*.46,c.s*.22,c.s*1.15,.75);sh(c.s*.44,c.s*.2,c.s*.95,.75);sh(0,c.s*.32,c.s*2,1);
  g.restore();
  if(c.lit>.02){const q=1-c.lit;g.strokeStyle='rgba(255,255,255,'+(c.lit*.6).toFixed(3)+')';g.lineWidth=2;g.beginPath();g.ellipse(c.x,c.y-c.s,c.s*(1+q*1.8),c.s*(1.3+q*1.8),0,0,TAU);g.stroke();
   g.globalAlpha=c.lit;g.fillStyle='#fff';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText('♪',c.x+Math.sin(q*6)*6,c.y-c.s*2.3-q*26);g.globalAlpha=1}
 }
}

return {reset,stopDemo,ensureMural,muralGeo,inMural,crAt,ringCr,playMural,drawCrRoom,resoT:()=>resoT,demo:()=>mDemo>A.T};
};
