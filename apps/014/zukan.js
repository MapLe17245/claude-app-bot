// ---------- ずかん（分割の第4歩：window.WZUKAN） ----------
// 本体（index.html）は (function(){...})() の中にあるので、本体の名前はここから直接見えない。
// そこで本体から「部品の入れ物 A」を受け取って、ずかんの関数を作って返す。
//   A.save / A.T ……… その時点の値を読む（getter）
//   A.setMode(v) / A.setOrder(cust,talk) / A.setGoal(g) ……… 本体の状態を書きかえる
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WZUKAN(A) が1回だけ呼ばれる。
window.WZUKAN=function(A){
'use strict';
const {$,hiki,toast,store,show,checkUnlocks,checkBadges,SPECIES,BADGES,UNLOCK,flOpen,VOICE,PERS,initAudio,voice,tone,pop,fanfare,
 makeDn,drawDino,drawBody,newProf,lenOf,N,TAU,startMake,setHelpBig,renamePanel}=A;

// 恐竜を 200×150 の絵の中に、しっぽ・頭・足まで収めて描く（小さい子は見やすく大きく。ただし大きい子よりは小さいまま）
function put(g,dn,o){g.clearRect(0,0,200,150);const b=window.WDINO.fitBox(dn,184,138,84);drawDino(g,dn,8+b.x,6+b.y,b.S,o||{})}
// はじめは軽い絵で出し、あとから1ぴきずつなめらかな絵に差しかえる（一度に作ると画面が固まるので順番に。ずかんを閉じたらやめる）
let hq=[],hqT=0;
function hqStep(){hqT=0;if($('zukan').classList.contains('hide')){hq=[];return}const q=hq.shift();
 if(q)try{const c=window.WDINO.cacheBody(q[0].p,2);if(c&&c._hi){q[0].cache=c;q[1]()}}catch(e){}
 if(hq.length)hqT=setTimeout(hqStep,40)}
function later(dn,draw){if(hq.length>=15)return;hq.push([dn,draw]);if(!hqT)hqT=setTimeout(hqStep,150)}

function openZukan(){
 hq=[];
 const save=A.save;
 A.setMode('zukan');const news=checkUnlocks().concat(checkBadges());if(news.length)store();
 const z=$('zukan');const nf=SPECIES.filter(s=>save.found[s.id]).length;
 const nb=BADGES.filter(b=>save.badges[b[0]]).length;
 const bh=BADGES.map(b=>{const on=save.badges[b[0]];const now=on&&save.title===b[1]+b[2];return '<div class="bd'+(on?'':' off')+(now?' now':'')+'"><i>'+(on?b[1]:'？')+'</i>'+(on?b[2]:'？？？')+'<br><span style="opacity:.7">'+b[3]+'</span></div>'}).join('');
 z.innerHTML='<button class="sbtn" id="zClose">✕ とじる</button><h2>📖 わたあめ恐竜ずかん</h2><div class="cnt">発見 '+nf+' / '+SPECIES.length+' 種 ・ うんだ恐竜 '+save.made+' '+hiki(save.made)+' ・ 🧾注文達成 '+(save.ordDone||0)+' 回</div><div class="zbar"><i style="width:'+Math.round(nf/SPECIES.length*100)+'%"></i><span>'+(nf>=SPECIES.length?'🎉 ぜんぶ発見！ ずかん完成':'あと '+(SPECIES.length-nf)+' 種で ずかん完成')+'</span></div><div class="grid" id="zg"></div>'+
  '<h2 style="margin-top:18px">🎖 称号 '+nb+' / '+BADGES.length+'</h2><div class="cnt">手に入れた称号をタップすると、タイトルに表示されるよ</div><div class="badges" id="zb">'+bh+'</div>';
 $('zb').querySelectorAll('.bd').forEach((el,i)=>{const b=BADGES[i];if(save.badges[b[0]]){el.style.cursor='pointer';el.style.pointerEvents='auto';el.addEventListener('click',e=>{e.stopPropagation();A.save.title=b[1]+b[2];store();pop(1.2);$('zb').querySelectorAll('.bd').forEach(x=>x.classList.remove('now'));el.classList.add('now')})}});
 const gz=$('zg');
 SPECIES.forEach(s=>{
  const c=save.found[s.id];const el=document.createElement('div');el.className='zc'+(c?' found':' lock');
  const cvs=document.createElement('canvas');cvs.width=400;cvs.height=300;el.appendChild(cvs);
  const info=document.createElement('div');info.innerHTML=c?('<b>'+s.n+'</b><small>'+c+hiki(c)+' うんだ'+(save.best&&save.best[s.id]?' ・ 最大 '+save.best[s.id]+'cm':'')+'<br>なき声「'+VOICE[s.id]+'」</small><span class="more">タップでくわしく ▶</span>'):'<b>？？？ <span class="rare">'+'★'.repeat(s.r)+'</span></b><small>ヒント：'+s.h+'</small><span class="more">影をタップで注文 ▶</span>';
  el.appendChild(info);gz.appendChild(el);
  if(c)el.addEventListener('click',e=>{e.stopPropagation();initAudio();voice({sp:s.id,f:{mean:.3}});openDetail(s)});
  // 絵は2倍の細かさで描く（スマホの画面でぼやけないように）。座標は今までどおり 200×150
  const g=cvs.getContext('2d');g.scale(2,2);
  let o=null;for(let i=save.dinos.length-1;i>=0;i--)if(save.dinos[i].sp===s.id){o=save.dinos[i];break}
  try{
   if(c&&o){const dn=makeDn(o),dr=()=>put(g,dn);dr();later(dn,dr)}
   // もう洞窟にいない種：お手本の形から、その種の恐竜を描く（足も顔もない「かたまり」だけだと、何の絵か分からなかった）
   else if(c){const p=shapeOf(s.id);delete p.cnt;const dn={p,f:window.WDINO.feats(p),sp:s.id};dn.cache=window.WDINO.cacheBody(p);put(g,dn)}
   else drawShadow(g,s.id,0);
  }catch(e){}
  if(!c){let tk=0;el.addEventListener('click',e=>{e.stopPropagation();initAudio();tk++;
   if(s.id==='cola'&&!flOpen(6)||s.id==='matcha'&&!flOpen(7)){toast('🔒 ひみつの味がいるみたい<br><span style="font-size:13px">'+UNLOCK[s.id==='cola'?6:7].hint+'</span>');tone(220,.12,'square',.08);return}
   if(tk===1){el.querySelector('.more').textContent='もう一度タップで注文 ▶';tone(330,.25,'triangle',.12,500);try{drawShadow(g,s.id,1)}catch(_){}return}
   A.save.order=s.id;A.setOrder('📖 ずかんの影','〜の形を、巻いてみて');store();fanfare();startMake();A.setGoal({id:s.id,p:shapeOf(s.id)});setHelpBig();
   toast('📖 影の注文をうけた！<br><span style="font-size:13px">金色の点線と同じ形に巻いてね</span>')})}
 });
 show('zukan');z.scrollTop=0;
 // お知らせは画面を開いてから出す（先に出すと、15枚の絵を作る間に時間がたち、show の「前の画面のお知らせを消す」で消えることがあった）
 if(news.length)toast(news.join('<br>'));
 // 誕生カードから来たときは、そのカードへもどる
 if(A.fromCard)$('zClose').textContent='◀ カードへ';
 $('zClose').onclick=e=>{e.stopPropagation();hq=[];if(A.fromCard&&A.backToCard())return;A.setMode('title');show('title')};
}
// 未発見の種の「影絵」（種類ごとのお手本の形）
function shapeOf(id){
 const p=newProf();const bump=(a,c,w)=>Math.exp(-Math.pow(Math.atan2(Math.sin(a-c),Math.cos(a-c))/w,2));
 const D=Math.PI/180;const multi=[0,1,2,3,4];
 for(let i=0;i<N;i++){const a=i/N*TAU;let r=.34+.03*Math.sin(3*a);
  switch(id){
   case 'chibi':r=.16+.02*Math.sin(3*a);break;
   case 'oomofu':r=.56+.04*Math.sin(3*a);break;
   case 'nobi':r=.3+.34*bump(a,270*D,.32);break;
   case 'pata':r=.26+.3*bump(a,0,.35)+.3*bump(a,Math.PI,.35);break;
   case 'gabu':r=.3+.3*bump(a,-15*D,.5);break;
   case 'shippo':r=.3+.32*bump(a,185*D,.4);break;
   case 'toge':r=.33+.15*(i%4<2?1:-1);break;
   // お手本どおりに巻けば、必ずその種と判定される形にしておくこと（dino.js の classify）。
   // ペタンコは「上の±30度がいちばん平均の.75倍未満」が条件。以前の形は上が厚く、点線どおりでもフツウになっていた
   case 'petan':{const t=Math.max(0,Math.min(1,(Math.abs(Math.cos(a))-.5)/.38));r=.22+.24*t*t*(3-2*t);break}
   // フツウは、まんまるすぎると「マンマル」になるので、少しいびつに
   case 'futsu':r=.32+.085*Math.sin(2*a+.6)+.03*Math.sin(3*a);break;
   case 'manmaru':r=.4;break;
   case 'king':r=.46+.18*(i%4<2?1:-1);break;
   case 'ginga':r=.42+.05*Math.sin(5*a);break;
   case 'niji':r=.36+.06*Math.sin(2*a+1);break;
  }
  p.r[i]=r;
  const col={cola:6,matcha:7,futsu:0,chibi:2,oomofu:5,nobi:1,pata:2,gabu:0,shippo:1,toge:4,petan:3,manmaru:0}[id];
  p.c[i]=(id==='niji'||id==='king'||id==='ginga')?multi[Math.floor(i/N*(id==='niji'?3:5))%5]:(col==null?0:col);
 }
 return p;
}
function drawShadow(g,id,reveal){
 const p=shapeOf(id);const S=40;g.clearRect(0,0,200,150);g.save();
 // ふちのくっきりした体の絵から影を作る。色は背景より明るい紫（黒い影は暗い背景にとけて、形のヒントが見えなかった）
 const D=window.WDINO,z=D.CC*S/D.CS;g.drawImage(D.cacheBody(p),100-z/2,72-z/2,z,z);
 g.globalCompositeOperation='source-atop';g.fillStyle=reveal?'rgba(20,8,30,.5)':'rgb(112,80,146)';g.fillRect(0,0,200,150);
 g.restore();
 g.fillStyle=reveal?'#ffe79a':'rgba(255,255,255,.85)';g.font='bold '+(reveal?30:36)+'px sans-serif';g.textAlign='center';g.fillText(reveal?'…ガオ？':'?',100,84);
}
function openDetail(s){
 hq=[];
 const save=A.save;
 const z=$('zukan');const top0=z.scrollTop;// もどったとき、見ていた所から続けられるように
 const list=[];save.dinos.forEach((o,i)=>{if(o.sp===s.id){try{const dn=makeDn(o);list.push({o,dn,len:lenOf(dn.f,o.g),i})}catch(e){}}});
 list.sort((a,b)=>b.len-a.len);
 z.innerHTML='<button class="sbtn" id="zClose">◀ ずかんへ</button><h2>'+s.n+'</h2><div class="cnt"><span class="rare">'+'★'.repeat(s.r)+'</span> ・ '+save.found[s.id]+hiki(save.found[s.id])+' うんだ ・なき声「'+VOICE[s.id]+'」</div>'+
  '<div class="zdesc">'+s.d+'<br>🏆 ベスト記録：全長 '+(save.best[s.id]||'—')+'cm（生まれたとき）</div>'+
  (list.length?'<div class="cnt">なかま '+list.length+' '+hiki(list.length)+'（大きい順・タップでなく）</div>':'<div class="cnt">いまは記録だけ（会えるのは、最近の40ぴきまで）</div>')+'<div class="grid" id="zg"></div>';
 const gz=$('zg');
 list.forEach((it,k)=>{
  const el=document.createElement('div');el.className='zc found'+(k===0?' best':'');
  const cvs=document.createElement('canvas');cvs.width=400;cvs.height=300;el.appendChild(cvs);
  const info=document.createElement('div');const g0=it.o.g||0;
  info.innerHTML='<b>'+(k===0?'👑 ':'')+(it.o.sh?'✨':'')+'<span class="nmx">'+it.o.name+'</span></b><small>全長 '+it.len+'cm ・ '+PERS[it.o.pers][0]+'<br>成長 '+'●'.repeat(Math.min(10,g0))+'○'.repeat(10-Math.min(10,g0))+'<br>「'+it.o.say+'」'+(it.o.par?'<br>🥚「'+it.o.par[0]+'」と「'+it.o.par[1]+'」の子':'')+'</small><button class="mini">✏️ 名前をかえる</button><div class="rp"></div>';
  el.appendChild(info);gz.appendChild(el);
  info.querySelector('.mini').addEventListener('click',e=>{e.stopPropagation();initAudio();pop(1.1);const rp=info.querySelector('.rp');rp.style.marginTop='4px';
   renamePanel(rp,it.dn.f.dom,n=>{it.o.name=n;info.querySelector('.nmx').textContent=n;rp.innerHTML='';const nw=checkBadges();store();if(nw.length)toast(nw.join('<br>'));voice(it.dn)})});
  info.querySelector('.rp').addEventListener('click',e=>e.stopPropagation());
  const g=cvs.getContext('2d');g.scale(2,2);
  const draw=(m)=>put(g,it.dn,{mouth:m,t:A.T});
  try{draw(0);later(it.dn,()=>draw(0))}catch(e){}
  el.addEventListener('click',e=>{e.stopPropagation();voice(it.dn);try{draw(1)}catch(_){}setTimeout(()=>{try{draw(0)}catch(_){}},600)});
 });
 z.scrollTop=0;
 $('zClose').onclick=e=>{e.stopPropagation();openZukan();z.scrollTop=top0};
}

return {openZukan,shapeOf,drawShadow,openDetail};
};
