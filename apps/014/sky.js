// ---------- 洞窟の天窓と流れ星（分割の第9歩：window.WSKY） ----------
// 洞窟の天井にあいた天窓（夜は星空）と、夜にだけ流れる流れ星（タップで願いごと）。
// pud.js / boss.js と同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.W / A.H / A.caveBg / A.caveD / A.mode / A.night … その時点の値を読む（getter）
//   A.setLantern(v) / A.setDirty() / A.addFly(x,y,l) … 本体の状態を変える
// 流れ星の状態（shoot）と次に流れるまでの時間（cd）はこのファイルの中だけで持つ。
// 本体からは SKY.reset(cd) / stop() / soon() / x() / w() / hit(x,y) / drawWindow(g,NK) / holes(hole,NK) / draw(g,dt,NK) で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WSKY(A) が1回だけ呼ばれる。
window.WSKY=function(A){
'use strict';
const {etone,toast,pick,hash,WISH}=A;
let shoot=null,cd=6;
const w=()=>Math.min(A.W*.32,150);
const x=()=>{const b=A.caveBg;return b&&b.sky!=null?b.sky:A.W*.5};
function catchStar(){
 const s=shoot;shoot=null;cd=10+Math.random()*10;A.setLantern({x:s.x,y:s.y,t:1.6});
 [1047,1319,1568,2093,2637].forEach((f,i)=>etone(f,.6,'sine',.07,i*.08,true));
 const caveD=A.caveD;const sl=caveD.filter(d=>d.sleep);const lucky=caveD.length?pick(caveD):null;
 sl.forEach(d=>{d.heart=2.4});
 if(lucky){lucky.awake=3;lucky.vy=200;lucky.bub='🌠 '+pick(WISH);lucky.bt=3.2;lucky.bdl=0;if(lucky.o&&(lucky.o.g||0)<10){lucky.o.g=(lucky.o.g||0)+1;setTimeout(()=>{if(A.mode==='cave')toast('🌠 願いがとどいて「'+lucky.dn.name+'」が少し大きくなった！')},900)}}
 for(let i=0;i<6;i++)A.addFly(s.x+(Math.random()-.5)*30,s.y+20+Math.random()*20,14);
 const save=A.save;save.wish=(save.wish||0)+1;A.setDirty();
}
// 流れ星のタップ判定：当たったら願いごとまで済ませて true（指で追いかけやすいよう、少し広め）
function hit(px,py){if(shoot&&Math.hypot(px-shoot.x,py-shoot.y)<52){catchStar();return true}return false}
// 天窓（背景の一部。夜は星がまたたく）
function drawWindow(g,NK){
 const T=A.T,H=A.H,sx=x(),sw=w(),sh=H*.075;
 g.save();g.beginPath();g.ellipse(sx,0,sw/2,sh,0,0,Math.PI*2);g.clip();
 g.fillStyle='rgb('+Math.round(70-55*NK)+','+Math.round(60-45*NK)+','+Math.round(110-50*NK)+')';g.fillRect(sx-sw/2,0,sw,sh);
 if(NK>.05)for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,230,'+(NK*(.4+.6*Math.abs(Math.sin(T*1.7+i*2.1)))).toFixed(3)+')';g.fillRect(sx+(hash(i,7)-.5)*sw,hash(i,8)*sh*.9,1.6,1.6)}
 g.restore()}
// 暗さの幕にあける明かりの穴（天窓と流れ星）
function holes(hole,NK){hole(x(),0,w()*.75,.35+.3*NK);if(shoot)hole(shoot.x,shoot.y,70,.7)}
// 流れ星：夜だけ流れて、暗さの幕の上に描く
function draw(g,dt,NK){
 const H=A.H,W=A.W,T=A.T;
 if(A.night&&NK>.6&&!shoot&&A.caveD.length){cd-=dt;if(cd<=0){const dir=Math.random()<.5?1:-1;shoot={x:x()-dir*w()*.3,y:H*.03,vx:dir*(55+Math.random()*35),vy:38+Math.random()*20,l:4.2,tr:[]};etone(1760,.4,'sine',.04,0,true);etone(2349,.5,'sine',.03,.12,true)}}
 if(!A.night)shoot=null;
 if(!shoot)return;
 const s=shoot;s.l-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.tr.push({x:s.x,y:s.y});if(s.tr.length>22)s.tr.shift();
 const al=Math.min(1,s.l);
 for(let i=1;i<s.tr.length;i++){const a=s.tr[i-1],b=s.tr[i],q=i/s.tr.length;g.strokeStyle='rgba(255,'+Math.round(220+35*q)+','+Math.round(150+100*q)+','+(q*al*.85).toFixed(3)+')';g.lineWidth=q*5;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
 const tw=.7+.3*Math.sin(T*20);g.fillStyle='rgba(255,240,180,'+(al*.35).toFixed(3)+')';g.beginPath();g.arc(s.x,s.y,14*tw,0,Math.PI*2);g.fill();
 g.fillStyle='rgba(255,255,240,'+al.toFixed(3)+')';g.font='bold 18px sans-serif';g.textAlign='center';g.fillText('★',s.x,s.y+6);
 // 案内の文字：14px＋暗いふちどりで、暗い洞窟の上でも読めるように
 // 写真モードでは出さない（写真の題名の行に重なり、タップしても写真モードが終わるだけなので）
 if(s.l>2.4&&!A.photo){const a2=Math.min(1,(s.l-2.4)*1.2),L='🌠 流れ星！タップで願いごと';
  // 上のヒント帯（HTML）の裏に隠れないよう、帯の下はしより下に出す（高さは流れ星1つにつき1回だけ測る）
  if(s.ly==null){s.ly=H*.15;try{const m=document.getElementById('caveMsg');if(m&&m.offsetHeight)s.ly=Math.max(s.ly,m.getBoundingClientRect().bottom+22)}catch(e){}}
  g.save();g.font='bold 14px sans-serif';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='rgba(20,8,36,'+(a2*.85).toFixed(3)+')';g.strokeText(L,W/2,s.ly);g.fillStyle='rgba(255,240,180,'+a2.toFixed(3)+')';g.fillText(L,W/2,s.ly);g.restore()}
 if(s.l<=0||s.y>H*.6){shoot=null;cd=8+Math.random()*10}
}
return {reset:c=>{shoot=null;cd=c},stop:()=>{shoot=null},soon:()=>{cd=Math.min(cd,3+Math.random()*3)},x,w,hit,drawWindow,holes,draw};
};
