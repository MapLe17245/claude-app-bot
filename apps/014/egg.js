// ---------- 洞窟の「なかよしタマゴ」（分割の第10歩：window.WEGG） ----------
// あいさつした2ひきのあいだに、ときどきタマゴが生まれる。3回タップでかえり、2ひきの形をまぜた子どもが生まれる。
// sky.js / pud.js と同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.W / A.room / A.photo / A.mode / A.caveD / A.parts … その時点の値を読む（getter）
//   A.setLantern(v) / A.addOwn() … 本体の状態を変える
// タマゴ（egg）と次に産めるまでの時間（cd）はこのファイルの中だけで持つ。
// 本体からは EGG.reset(cd) / tick(dt) / ready() / lay(a,b) / tap(x,y) / glow(hole) / draw(g,dt) / label(g) で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WEGG(A) が1回だけ呼ばれる。
window.WEGG=function(A){
'use strict';
const {etone,tone,noise,toast,store,checkUnlocks,checkBadges,pick,rgb,feats,classify,serialize,makeDn,voice,fanfare,caveGround,FL,SPECIES,SPI,NICK,N,TAU}=A;
let egg=null,cd=8;
const eggY=()=>caveGround({lane:egg.lane});
function reset(c){egg=null;cd=c}
function tick(dt){cd-=dt}
// 産んでいいころあい（タマゴがなく、待ち時間が過ぎた）
function ready(){return !egg&&cd<=0}
function lay(a,b){
 const W=A.W,lane=(a.lane+b.lane)/2,x=Math.max(30,Math.min(W-30,(a.x+b.x)/2));
 egg={x,lane,a,b,t:0,taps:0,wob:0,s:Math.max(14,Math.min(W*.055,26)),ca:FL[a.dn.f.dom].c,cb:FL[b.dn.f.dom].c};
 a.bub='あっ…タマゴ！';b.bub='ぼくたちの？';a.bt=b.bt=2.4;b.bdl=.8;a.heart=b.heart=3;
 [523,659,784].forEach((f,i)=>etone(f,.5,'sine',.07,i*.12,true));noise(.2,2500,1200,.08,.35);
 setTimeout(()=>{if(A.mode==='cave'&&A.room===0&&egg&&!egg.taps)toast('🥚 なかよしの2ひきのあいだに<b>タマゴ</b>が！<br><span style="font-size:13px">タップしてあたためよう</span>')},900);
}
// タップ判定：当たったらあたためて true
function tap(x,y){
 if(A.room!==0||!egg||Math.hypot(x-egg.x,y-(eggY()-egg.s*1.2))>=egg.s*1.9)return false;
 egg.taps++;egg.wob=1;A.setLantern({x:egg.x,y:eggY()-egg.s,t:1});
 noise(.12,2200+egg.taps*600,900,.25);tone(500+egg.taps*180,.12,'triangle',.12,700+egg.taps*200);
 const parts=A.parts;
 for(let i=0;i<4;i++){const q=-Math.PI*Math.random(),v=60+Math.random()*80;parts.push({x:egg.x,y:eggY()-egg.s,vx:Math.cos(q)*v,vy:Math.sin(q)*v,l:.7,c:5,star:1})}
 if(egg.taps>=3)hatch();
 return true;
}
function hatch(){
 const E=egg,save=A.save,caveD=A.caveD,parts=A.parts;egg=null;cd=30+Math.random()*25;
 const PA=E.a.dn,PB=E.b.dn,ey=caveGround({lane:E.lane})-E.s;
 const p={r:[],c:[],L:[]},sh=Math.floor(Math.random()*N),mix=.3+Math.random()*.4,kk=.72+Math.random()*.12;
 for(let i=0;i<N;i++){p.r[i]=Math.max(.08,Math.min(1.05,(PA.p.r[i]*mix+PB.p.r[i]*(1-mix))*kk+(Math.random()-.5)*.02));const P=((i+sh)%N)<N/2?PA:PB;p.c[i]=P.p.c[i];
  // しま模様も親から受けつぐ（大きさに合わせて帯をのばす）
  const pb=P.p.L&&P.p.L[i];p.L[i]=pb&&pb.length?pb.map(x=>[x[0]*p.r[i]/Math.max(.05,P.p.r[i]),x[1]]):[]}
 const f=feats(p),sp=classify(f),isNew=!save.found[sp];
 const pers=Math.random()<.5?PA.pers:PB.pers,name=pick(['ちび','こ','ベビー','ちいさな'])+pick(NICK),say=pick(['パパ？ママ？','はじめまして！','ふわっ…うまれた！','おなかすいた〜','ここがおうち？']);
 const rec={p:serialize(p),sp,name,pers,say,kid:1,par:[PA.name,PB.name]};if(Math.random()<.08){rec.sh=1;save.shiny=(save.shiny||0)+1}
 save.dinos.push(rec);if(save.dinos.length>40)save.dinos.shift();
 save.found[sp]=(save.found[sp]||0)+1;save.kids=(save.kids||0)+1;
 // その種の記録がまだないときは、この子の全長を記録にする（ずかんに「全長 —cm」と出ていた）
 if(!save.best[sp])save.best[sp]=A.lenOf(f,0);
 try{const dn=makeDn(rec);caveD.push({dn,o:rec,gcd:6,heart:3,x:E.x,lane:E.lane,dir:Math.random()<.5?1:-1,sp:18+Math.random()*16,jy:0,vy:340,ph:0,bub:say,bt:2.8,bdl:.4,mouth:1,blinkT:2,tgt:null,rest:2.5});caveD.sort((q,r)=>q.lane-r.lane);A.addOwn();
  setTimeout(()=>{if(A.mode==='cave')voice(dn)},350)}catch(e){}
 [E.a,E.b].forEach((d,i)=>{d.heart=3;d.vy=220;d.bub=pick(['うまれた〜！','かわいい…','ようこそ！','ぼくに似てる？']);d.bt=2.4;d.bdl=1+i*.5;d.rest=3});
 noise(.3,3000,800,.35);[784,988,1175,1568].forEach((q,i)=>etone(q,.5,'triangle',.08,.15+i*.1,true));
 // カラの破片：2色のタマゴのかけらが左右に飛んで、くるくる回りながら落ちる
 for(let i=0;i<8;i++){const q=-Math.PI*(.15+.7*Math.random()),v=120+Math.random()*120;shells.push({x:E.x,y:ey,vx:Math.cos(q)*v,vy:Math.sin(q)*v,r:Math.random()*TAU,vr:(Math.random()-.5)*14,s:E.s*(.28+Math.random()*.18),c:i%2?E.ca:E.cb,l:1.4})}
 for(let i=0;i<24;i++){const q=Math.random()*TAU,v=80+Math.random()*200;parts.push({x:E.x,y:ey,vx:Math.cos(q)*v,vy:Math.sin(q)*v-80,l:1.3,c:i%2?PA.p.c[0]:PB.p.c[0],star:1})}
 for(let i=0;i<8;i++)parts.push({x:E.x+(Math.random()-.5)*E.s,y:ey,vx:(Math.random()-.5)*160,vy:-120-Math.random()*120,l:1,c:5,star:1});
 A.setLantern({x:E.x,y:ey,t:2.5});
 const nw=checkUnlocks().concat(checkBadges());store();
 toast('🥚 パカッ！ <b>'+name+'</b> がうまれた！<br><span style="font-size:13px">「'+PA.name+'」と「'+PB.name+'」の子ども<br>'+SPECIES[SPI[sp]].n+(isNew?' <b style="color:#e05000">NEW! 新種</b>':'')+(rec.sh?' ✨キラキラ':'')+'</span>'+(nw.length?'<br>'+nw.join('<br>'):''));
 if(isNew||nw.length)setTimeout(fanfare,400);
}
// カラの破片（タマゴがかえったあとに少しだけ残る）
let shells=[];
function drawShells(g,dt){
 if(!shells.length)return;
 for(const s of shells){s.l-=dt;s.vy+=520*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=s.vr*dt;
  g.save();g.globalAlpha=Math.max(0,Math.min(1,s.l*1.6));g.translate(s.x,s.y);g.rotate(s.r);
  g.fillStyle=rgb(s.c,1);g.strokeStyle='#4a1d4a';g.lineWidth=1.2;g.lineJoin='round';
  g.beginPath();g.moveTo(-s.s,0);g.lineTo(-s.s*.4,-s.s*.5);g.lineTo(0,-s.s*.1);g.lineTo(s.s*.5,-s.s*.55);g.lineTo(s.s,0);g.quadraticCurveTo(0,s.s*.9,-s.s,0);g.fill();g.stroke();g.restore()}
 shells=shells.filter(s=>s.l>0);
}
// 洞窟の暗さに、タマゴのまわりだけ明かりの穴をあける
function glow(hole){if(egg&&A.room===0)hole(egg.x,eggY()-egg.s,egg.s*4,.75+.15*Math.sin(A.T*3))}
function draw(g,dt){
 if(A.room!==0){shells=[];return}
 drawShells(g,dt);
 if(!egg)return;const E=egg,T=A.T;E.t+=dt;
 // 画面の向きを変えて横はばがせまくなっても、画面の外に残らないように（タップできなくなっていた）
 E.x=Math.max(30,Math.min(A.W-30,E.x));
 E.wob=Math.max(0,E.wob-dt*2.5);
 const s=E.s*Math.min(1,E.t*3)*(1+E.taps*.06),x=E.x,gy=eggY();
 const rot=Math.sin(T*(E.wob>0?28:3))*(E.wob*.35+(Math.sin(T*.9)>.6?.12:.03));
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x,gy,s*.8,s*.18,0,0,TAU);g.fill();
 g.save();g.translate(x,gy);g.rotate(rot);g.translate(0,-s*1.2);
 g.beginPath();g.ellipse(0,0,s*.85,s*1.15,0,0,TAU);g.save();g.clip();
 const gr=g.createLinearGradient(-s,-s,s,s);gr.addColorStop(0,rgb(E.ca,1));gr.addColorStop(1,rgb(E.cb,1));g.fillStyle=gr;g.fillRect(-s,-s*1.3,s*2,s*2.6);
 g.fillStyle='rgba(255,255,255,.45)';for(let i=-2;i<=2;i++){g.beginPath();g.ellipse(i*s*.5,-s*.1+i*s*.15,s*.12,s*1.4,.6,0,TAU);g.fill()}
 // 2回目のタップのあとは、ひびのすき間から光がもれる
 if(E.taps>=2){g.fillStyle='rgba(255,240,180,'+(.25+.2*Math.sin(T*10)).toFixed(3)+')';g.fillRect(-s,-s*.35,s*2,s*.5)}
 g.restore();
 // ふちどり（暗い洞窟でもタマゴの形がくっきり見える）
 g.strokeStyle='rgba(74,29,74,.85)';g.lineWidth=Math.max(1.2,s*.06);g.beginPath();g.ellipse(0,0,s*.85,s*1.15,0,0,TAU);g.stroke();
 g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(-s*.35,-s*.5,s*.15,s*.28,-.4,0,TAU);g.fill();
 if(E.taps>0){g.strokeStyle='#4a1d4a';g.lineWidth=Math.max(1.5,s*.07);g.lineJoin='round';g.beginPath();g.moveTo(-s*.8,-s*.05);
  const n=E.taps*2+1;for(let i=1;i<=n;i++)g.lineTo(-s*.8+s*1.6*i/n,(i%2?-s*.22:s*.08));g.stroke()}
 g.restore();
}
// 「🥚 タップ」「あと○回！」の札
function label(g){
 if(!egg||A.room!==0||A.photo)return;const W=A.W,a=.88+.12*Math.sin(A.T*4);/* いちばんうすい時も読めるように（.2 まで下がって、消えかけの文字に見えた） */g.globalAlpha=a;g.font='bold 14px sans-serif';g.textAlign='center';
 const t=egg.taps?'あと'+(3-egg.taps)+'回！':'🥚 タップ',tx=Math.max(48,Math.min(W-48,egg.x)),ty=eggY()-egg.s*2.7;
 g.lineWidth=3;g.lineJoin='round';g.strokeStyle='rgba(40,16,48,.85)';g.strokeText(t,tx,ty);g.fillStyle='#ffe79a';g.fillText(t,tx,ty);g.globalAlpha=1;
}
return {reset,tick,ready,lay,tap,glow,draw,label};
};
