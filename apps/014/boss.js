// ---------- 洞窟の主「ザラメ大王」（分割の第7歩：window.WBOSS） ----------
// 恐竜が2ひき以上いる昼の洞窟に、ときどき現れてわたあめをなめに来る。タップでくすぐって追いかえす。
// crystal.js / orgel.js と同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.W / A.H / A.caveD / A.parts / A.conf / A.photo / A.night / A.room … その時点の値を読む（getter）
//   A.setFood(v) / A.setDirty() … 本体の変数を書きかえる橋わたし
// 大王の状態（boss）と次に来るまでの時間（cd）はこのファイルの中だけで持つ。
// 本体からは B.b（今の大王 or null）/ reset(cd) / sleep() / hit(x,y) / tickle() / update(dt) / draw(g) / drawBub(g,dt) / size() で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WBOSS(A) が1回だけ呼ばれる。
window.WBOSS=function(A){
'use strict';
const {tone,noise,toast,store,checkBadges,pick,hash,spreadTgt,TAU}=A;
let boss=null,cd=20;
const TICKLE=['うひゃっ','く、くすぐったい！','や、やめい！','わはは！','そこは弱いんじゃ！','ひぃ〜っ','ぶわっはっは！'];
const size=()=>Math.min(A.W*.3,A.H*.17);

// c を省いたとき（奥の部屋へ移ったとき）：待ち時間は残すが、短すぎれば足す
// （現れたあとは待ち時間が0のままなので、奥の部屋から もどった瞬間に、また大王が来ていた）
function reset(c){boss=null;cd=c!=null?c:Math.max(cd,15)}
// 夜になったら帰っていく
function sleep(){if(boss&&boss.ph!=='out'){boss.ph='out';boss.t=0;boss.bub='ふぁ…わしもねるかの';boss.bt=2.5}}
function hit(x,y){if(!boss||boss.ph==='out')return false;const BS=size();return Math.hypot(x-boss.x,(y-boss.y)*.8)<BS*1.15}

function spawn(){
 const W=A.W,H=A.H,BS=size();const side=Math.random()<.5?1:-1;
 boss={side,x:side>0?W+BS*1.4:-BS*1.4,tx:side>0?W*.72:W*.28,y:H*.86-BS,ph:'in',t:0,hp:12,max:12,sh:0,bub:'ゴゴゴ… わしはザラメ大王じゃ',bt:3,lick:4,tong:0,look:0,hint:1};
 tone(55,1.6,'sawtooth',.25,40);noise(1.6,300,90,.35);tone(82,1.2,'square',.06,60,.3);
 toast('ゴゴゴ… <b>ザラメ大王</b>がわたあめを食べに来た！<br><span style="font-size:13px">大王をタップしてくすぐって追いかえそう</span>');
 A.caveD.forEach(d=>{d.bub=pick(['ひえ〜','でた！','食べないで〜','にげろ〜']);d.bt=1.8;d.vy=220;d.tgt=null})
}
function tickle(){
 if(!boss||boss.ph==='out')return;
 const W=A.W,H=A.H,caveD=A.caveD,save=A.save;
 boss.hp--;boss.sh=1;boss.bub=pick(TICKLE);boss.bt=1.1;boss.tong=0;boss.hint=0;
 // くすぐるほど声が高くなる（あと少しで帰る、が耳でわかる）
 const up=1+(1-boss.hp/boss.max)*.6;
 tone((500+Math.random()*300)*up,.09,'square',.08,900*up);tone((700+Math.random()*300)*up,.09,'square',.06,1100*up,.08);noise(.1,3000,5000,.1);
 const BS=size();for(let i=0;i<6;i++){const a=Math.random()*TAU,v=100+Math.random()*180;A.parts.push({x:boss.x+Math.cos(a)*BS*.5,y:boss.y+Math.sin(a)*BS*.4,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,l:1,c:5,star:1})}
 if(boss.hp<=0){boss.ph='out';boss.t=0;boss.bub='わっはっは！まいった！おみやげじゃ！';boss.bt=3;
  save.boss=(save.boss||0)+1;
  const food={x:Math.max(40,Math.min(W-40,boss.x-boss.side*BS*.9)),y:H*.84,t:9,big:1};A.setFood(food);
  spreadTgt(caveD,food.x);caveD.forEach(d=>{d.rest=0;d.boost=1});
  [523,659,784,1047,1319].forEach((f,i)=>tone(f,.22,'triangle',.18,null,i*.09));
  for(let i=0;i<60;i++)A.conf.push({x:Math.random()*W,y:-20-Math.random()*H*.3,vx:(Math.random()-.5)*60,vy:80+Math.random()*120,r:Math.random()*TAU,vr:(Math.random()-.5)*10,c:Math.random()<.5?5:3,w:5+Math.random()*5,l:5});
  const nw=checkBadges();store();toast('🍬 大王が<b>特大ざらめ</b>を置いていった！'+(nw.length?'<br>'+nw.join('<br>'):''));
 }
}
function update(dt){
 const W=A.W,caveD=A.caveD;
 if(!boss){if(caveD.length>=2&&!A.photo&&!A.night&&A.room===0){cd-=dt;if(cd<=0)spawn()}return}
 const BS=size();boss.t+=dt;boss.sh=Math.max(0,boss.sh-dt*3);
 // 立つ場所は、いまの画面の大きさから毎回決める（とちゅうで画面の向きを変えても、画面の外に立たないように）
 boss.tx=boss.side>0?W*.72:W*.28;boss.y=A.H*.86-BS;
 if(boss.ph==='in'){boss.x+=(boss.tx-boss.x)*Math.min(1,dt*1.2);if(Math.abs(boss.tx-boss.x)<3){boss.ph='stay';boss.t=0}}
 else if(boss.ph==='stay'){
  boss.x=boss.tx+Math.sin(boss.t*.8)*BS*.15;
  boss.lick-=dt;boss.tong=Math.max(0,boss.tong-dt*1.5);
  if(boss.lick<=0){boss.lick=3.5+Math.random()*2;boss.tong=1;
   let v=null,vd=1e9;for(const d of caveD){const dd=Math.abs(d.x-boss.x);if(dd<vd){vd=dd;v=d}}
   if(v&&vd<BS*1.9){const g0=(v.o&&v.o.g)||0;if(v.o&&g0>0){v.o.g=g0-1;A.setDirty()}v.bub=g0>0?'なめられた！ちょっと縮んだ…':'なめられた〜！';v.bt=2;v.vy=280;boss.bub='ペロリ。あまい！';boss.bt=1.5;noise(.3,900,400,.25);tone(300,.3,'sine',.15,150)}
   else{boss.bub=pick(['ペロ…とどかん','わたあめはどこじゃ','くんくん、あまいにおい']);boss.bt=1.6;noise(.25,900,500,.15)}}
  if(boss.t>18){boss.ph='out';boss.t=0;boss.bub='ふむ…また来るぞい';boss.bt=2.5;tone(60,.8,'sawtooth',.15,45)}
 }
 else{boss.x+=boss.side*dt*BS*(boss.t<1.2?0:1.6);if(boss.side>0?boss.x>W+BS*1.6:boss.x<-BS*1.6){boss=null;cd=35+Math.random()*30}}
}
function draw(g){
 if(!boss)return;const T=A.T,W=A.W,caveD=A.caveD;const BS=size();const x=boss.x+(boss.sh?(Math.random()-.5)*BS*.12*boss.sh:0),y=boss.y,bob=Math.sin(T*2)*BS*.03;
 const pct=1-boss.hp/boss.max;
 g.save();g.translate(x,y+bob);
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,BS*.95,BS*1.1,BS*.16,0,0,TAU);g.fill();
 // 体：ざらめのかたまり（くすぐられるほど赤くなる）
 const gr=g.createRadialGradient(-BS*.3,-BS*.4,BS*.1,0,0,BS*1.1);gr.addColorStop(0,'#fff1cc');gr.addColorStop(.6,'#e8b86a');gr.addColorStop(1,'#a86a2a');
 g.fillStyle=gr;g.beginPath();g.moveTo(-BS*1.05,BS*.95);g.quadraticCurveTo(-BS*1.2,-BS*.6,0,-BS*.95);g.quadraticCurveTo(BS*1.2,-BS*.6,BS*1.05,BS*.95);g.closePath();g.fill();
 // 結晶のつぶ
 for(let i=0;i<26;i++){const a=hash(i,5)*Math.PI+Math.PI,rr=hash(i,6)*.85;const px=Math.cos(a)*rr*BS,py=Math.sin(a)*rr*BS*.9+BS*.25;const s=BS*(.05+hash(i,8)*.07);const tw=.55+.45*Math.sin(T*3+i);
  g.fillStyle='rgba(255,252,240,'+tw+')';g.save();g.translate(px,py);g.rotate(hash(i,9)*3);g.fillRect(-s/2,-s/2,s,s);g.restore()}
 // 頭のトゲ結晶
 for(let i=-2;i<=2;i++){const bx=i*BS*.22,by=-BS*.8+Math.abs(i)*BS*.12;g.fillStyle=i%2?'#fff6dc':'#ffe2a8';g.beginPath();g.moveTo(bx-BS*.1,by+BS*.1);g.lineTo(bx,by-BS*.28);g.lineTo(bx+BS*.1,by+BS*.1);g.fill()}
 // 目
 let tx=0;if(caveD.length){let n=null,nd=1e9;for(const d of caveD){const dd=Math.abs(d.x-boss.x);if(dd<nd){nd=dd;n=d}}if(n)tx=Math.max(-1,Math.min(1,(n.x-boss.x)/BS))}
 const ey=-BS*.3,laugh=boss.ph==='out'&&boss.t<2||boss.sh>.3;
 for(const sd of [-1,1]){const ex=sd*BS*.32;
  if(laugh){g.strokeStyle='#3a1a08';g.lineWidth=BS*.05;g.lineCap='round';g.beginPath();g.arc(ex,ey+BS*.04,BS*.12,Math.PI*1.15,Math.PI*1.85);g.stroke()}
  else{g.fillStyle='#fff';g.beginPath();g.ellipse(ex,ey,BS*.15,BS*.17,0,0,TAU);g.fill();g.fillStyle='#2a1008';g.beginPath();g.arc(ex+tx*BS*.06,ey+BS*.03,BS*.075,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(ex+tx*BS*.06+BS*.025,ey,BS*.025,0,TAU);g.fill()}
  // まゆげ
  g.fillStyle='#fffaf0';g.save();g.translate(ex,ey-BS*.22);g.rotate(sd*.25);g.beginPath();g.ellipse(0,0,BS*.2,BS*.06,0,0,TAU);g.fill();g.restore();
  // ほっぺ（くすぐるほど赤く）
  if(pct>0){g.fillStyle='rgba(255,90,110,'+(pct*.55).toFixed(3)+')';g.beginPath();g.ellipse(sd*BS*.55,BS*.05,BS*.16,BS*.09,0,0,TAU);g.fill()}
 }
 // ひげ
 g.strokeStyle='#fffaf0';g.lineWidth=BS*.07;g.lineCap='round';for(const sd of [-1,1]){g.beginPath();g.moveTo(0,BS*.02);g.quadraticCurveTo(sd*BS*.3,-BS*.05,sd*BS*.45,BS*.12+Math.sin(T*3)*BS*.03);g.stroke()}
 // 口・舌
 g.fillStyle='#6a1828';g.beginPath();g.ellipse(0,BS*.2,BS*(.18+boss.tong*.06),BS*(laugh?.14:.07+boss.tong*.08),0,0,TAU);g.fill();
 if(boss.tong>0){g.fillStyle='#ff7aa8';g.beginPath();g.ellipse(-boss.side*BS*.1*boss.tong,BS*.3+BS*.2*boss.tong,BS*.12,BS*(.08+.22*boss.tong),0,0,TAU);g.fill()}
 g.restore();
 if(A.photo)return;// 写真には、操作の案内（指・ゲージ）を写さない
 // はじめのうちは「ここをタップ」の指がゆれる
 if(boss.hint&&boss.ph==='stay'){const k=(Math.sin(T*6)+1)/2;g.font='30px sans-serif';g.textAlign='center';g.globalAlpha=.85+.15*k;g.fillText('👆',x+BS*.15,y+BS*.75+k*8);g.globalAlpha=1}
 // くすぐりゲージ
 if(boss.ph!=='out'){const bw=Math.min(BS*1.8,200),bx=x-bw/2,by=y-BS*1.25;g.fillStyle='rgba(0,0,0,.5)';g.fillRect(bx-2,by-2,bw+4,12);g.fillStyle='#ff7ab8';g.fillRect(bx,by,bw*pct,8);g.fillStyle='#fff';g.font='bold 12px sans-serif';g.textAlign='center';g.fillText('くすぐりゲージ（タップ！）',Math.max(84,Math.min(W-84,x)),by-5)}
}
// 大王のふきだし（恐竜のふきだしと同じ段で描く）
function drawBub(g,dt){
 if(!boss||!(boss.bt>0))return;boss.bt-=dt;const BS=size(),W=A.W;g.font='bold 14px sans-serif';g.textAlign='center';const tx=boss.x,ty=boss.y-BS*1.45;const w=g.measureText(boss.bub).width+18;const bx=Math.max(4,Math.min(W-w-4,tx-w/2));g.globalAlpha=Math.max(0,Math.min(1,boss.bt*7));g.fillStyle='#fff3d0';g.beginPath();g.roundRect?g.roundRect(bx,ty-24,w,28,12):g.rect(bx,ty-24,w,28);g.fill();g.fillStyle='#6a3a08';g.fillText(boss.bub,bx+w/2,ty-5);g.globalAlpha=1
}
return {get b(){return boss},reset,sleep,hit,tickle,update,draw,drawBub,size};
};
