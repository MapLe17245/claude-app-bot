// ---------- オルゴール箱（分割の第5歩：window.WORGEL） ----------
// 水晶の間の左下にある箱。水晶の自由演奏を録音 → 恐竜がえんそう・洞窟のBGMにまざる。
// zukan.js と同じく、本体（index.html の (function(){...})()）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.W / A.H / A.mode / A.room / A.caveD ……… その時点の値を読む（getter）
//   A.setLantern(v) ……… 本体の状態を書きかえる
//   A.ringCr(k,demo) ……… 本体の水晶をならす
// 録音中の状態（rec）と演奏が終わる時刻（songEnd）はこのファイルの中だけで持つ。
// 本体からは reset() / busy() / recNote(k) などで触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WORGEL(A) が1回だけ呼ばれる。
window.WORGEL=function(A){
'use strict';
const {tone,etone,toast,store,checkBadges,pick,fanfare,CRN,TAU}=A;
let rec=null,songEnd=0;
const SONG_MAX=16,SONG_SEC=12;
const SONG_A=['ふわふわ','きらきら','ねむねむ','もぐもぐ','ぐるぐる','ひんやり','ぽかぽか','ざらざら','しゅわしゅわ','ゆらゆら'];
const SONG_B=['洞窟','水晶','わたあめ','ザラメ','しっぽ','おやつ','夜ふかし','天窓','キノコ','しずく'];
const SONG_C=['のワルツ','のうた','行進曲','の子守歌','ロック','のテーマ','音頭','のバラード','ポルカ','のおまじない'];
const inRoom=()=>A.mode==='cave'&&A.room===1;

// 部屋を出たら、演奏の残りの音もとりやめる（すぐもどると、前の演奏の続きが次の音とまざっていた）
let tok=0;
function reset(){rec=null;songEnd=0;tok++}
// 演奏中は壁画の判定やお手本を止める
function busy(){return songEnd>A.T}
function boxGeo(){const w=Math.min(A.W*.5,200),h=46;return {x:10,y:A.H-h-12,w,h}}
function inBox(x,y){const b=boxGeo();return x>b.x-4&&x<b.x+b.w+4&&y>b.y-22&&y<b.y+b.h+6}
function boxTap(x){
 const b=boxGeo();A.setLantern({x,y:b.y,t:.8});
 if(busy())return;
 if(x<b.x+b.w/2){ // 録音
  if(!rec){rec={st:0,n:[],t0:A.T};tone(880,.08,'square',.06);tone(880,.08,'square',.06,null,.14);
   toast('🎙 <b>録音中</b>…<br><span style="font-size:13px">水晶を好きにならしてね（'+SONG_MAX+'音まで）<br>もう一度おすと止まる</span>');}
  else finishRec();
 }else{ // 再生
  if(rec){finishRec();return}
  const save=A.save;
  if(!(save.song&&save.song.length)){A.noise(.12,400,200,.12);toast('📭 まだ曲がないよ<br><span style="font-size:13px">「● ろくおん」をおして水晶をならそう</span>');return}
  playSong();
 }
}
function recNote(k){if(!rec)return;const T=A.T;if(!rec.n.length)rec.st=T;rec.n.push([k,Math.round((T-rec.st)*100)/100]);if(rec.n.length>=SONG_MAX||T-rec.st>=SONG_SEC)finishRec()}
function finishRec(){
 const n=rec?rec.n:[];rec=null;
 if(n.length<3){tone(300,.15,'square',.05);toast('🎙 音が少なすぎたよ<br><span style="font-size:13px">3音以上ならしてね</span>');return}
 const save=A.save;
 save.song=n;save.songName=pick(SONG_A)+pick(SONG_B)+pick(SONG_C);
 const nw=checkBadges();store();
 toast('📼 録音できた！<br>曲名「<b>'+save.songName+'</b>」<br><span style="font-size:13px">恐竜たちがえんそうするよ。洞窟のBGMにもときどき流れる</span>'+(nw.length?'<br>'+nw.join('<br>'):''));
 const my=tok;setTimeout(()=>{if(my===tok&&!rec&&inRoom())playSong()},1400);
}
function playSong(){
 const save=A.save,s=save.song;if(!s||!s.length)return;
 const W=A.W,len=s[s.length-1][1],my=++tok;songEnd=A.T+len+1.4;
 const ds=A.caveD.slice().sort((a,b)=>a.x-b.x);
 s.forEach(([k,t],i)=>setTimeout(()=>{if(my!==tok||!inRoom())return;A.ringCr(k,1);
  const d=ds.length?ds[i%ds.length]:null;if(d){d.vy=200+Math.random()*80;d.mouth=1;d.awake=Math.max(d.awake||0,1.5);d.bub=i===0?'♪ '+A.save.songName:'♪';d.bt=i===0?2.4:.8;d.bdl=0;d.dir=d.x<W/2?1:-1}},t*1000));
 setTimeout(()=>{if(my!==tok||!inRoom())return;
  const ch=new Set(s.map(n=>n[0]));[...ch].slice(0,4).forEach((k,i)=>etone(CRN[k],1.8,'triangle',.04,i*.03,true));
  A.caveD.forEach(d=>{d.heart=1.8;d.vy=160+Math.random()*100});
  const sv=A.save;sv.songPlay=(sv.songPlay||0)+1;const nw=checkBadges();store();if(nw.length){toast(nw.join('<br>'));fanfare()}},len*1000+500);
}
function drawBox(g){
 const T=A.T,W=A.W,save=A.save;
 const b=boxGeo(),hw=b.w/2,R=g.roundRect?(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)}:(x,y,w,h)=>{g.beginPath();g.rect(x,y,w,h)};
 // 箱
 g.fillStyle='rgba(0,0,0,.35)';R(b.x+2,b.y+4,b.w,b.h,10);g.fill();
 g.fillStyle='#6a4428';R(b.x,b.y,b.w,b.h,10);g.fill();g.strokeStyle='#d6a868';g.lineWidth=2;g.stroke();
 g.fillStyle='#8a5a34';R(b.x+4,b.y+4,b.w-8,8,4);g.fill();
 // ぜんまい
 const ang=T*(songEnd>T?6:rec?3:.6);g.save();g.translate(b.x+b.w+2,b.y+b.h*.55);g.rotate(ang);g.fillStyle='#e8c070';g.fillRect(-2,-9,4,18);g.fillRect(-7,-2,14,4);g.restore();
 // 演奏中は箱から音符がふわっと出る
 if(songEnd>T){g.font='bold 15px sans-serif';g.textAlign='center';
  for(let i=0;i<3;i++){const q=((T*.7+i/3)%1);g.fillStyle='rgba(200,240,255,'+(.85*(1-q)).toFixed(3)+')';g.fillText(i%2?'♫':'♪',b.x+b.w*(.55+.3*Math.sin(i*2.1+T))+q*10,b.y-q*46)}}
 // 仕切り
 g.fillStyle='rgba(255,230,190,.35)';g.fillRect(b.x+hw-1,b.y+10,2,b.h-16);
 g.textAlign='center';g.font='bold 13px sans-serif';
 const recOn=!!rec,pulse=.5+.5*Math.sin(T*8);
 if(recOn){g.fillStyle='rgba(255,60,80,'+(.25+.25*pulse).toFixed(3)+')';R(b.x+4,b.y+14,hw-8,b.h-18,8);g.fill()}
 g.fillStyle=recOn?'#fff':'#ffd9c0';g.fillText(recOn?'■ とめる':'● ろくおん',b.x+hw/2,b.y+b.h*.62+2);
 if(recOn){g.fillStyle='#ff4a5e';g.beginPath();g.arc(b.x+12,b.y+8,3+pulse*2,0,TAU);g.fill()}
 const has=!!(save.song&&save.song.length),pl=songEnd>T;
 if(pl){g.fillStyle='rgba(120,220,255,'+(.2+.2*pulse).toFixed(3)+')';R(b.x+hw+4,b.y+14,hw-8,b.h-18,8);g.fill()}
 g.fillStyle=has?'#d8f2ff':'rgba(255,255,255,.35)';g.fillText(pl?'♪ えんそう中':'▶ きく',b.x+hw*1.5,b.y+b.h*.62+2);
 // ラベル（録音中は残り時間のバーも出す）
 g.font='bold 13px sans-serif';g.textAlign='left';
 const lab=recOn?'🎙 録音中 '+rec.n.length+'/'+SONG_MAX+(rec.n.length?'（あと'+Math.max(0,Math.ceil(SONG_SEC-(T-rec.st)))+'秒）':''):has?'♪ '+save.songName:'オルゴール箱：水晶の音を録音できる';
 {const mw=W-b.x-12;g.fillStyle='rgba(0,0,0,.6)';g.fillText(lab,b.x+3,b.y-7,mw);g.fillStyle=recOn?'#ffb0bc':'#ffe9b0';g.fillText(lab,b.x+2,b.y-8,mw)}
 if(recOn&&rec.n.length){const q=Math.min(1,(T-rec.st)/SONG_SEC);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(b.x+8,b.y+b.h-6,b.w-16,3);g.fillStyle='#ff8a9a';g.fillRect(b.x+8,b.y+b.h-6,(b.w-16)*(1-q),3)}
 if(recOn&&rec.n.length&&T-rec.st>=SONG_SEC)finishRec();
}
return {reset,busy,boxGeo,inBox,boxTap,recNote,drawBox};
};
