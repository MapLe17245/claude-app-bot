// わたあめ恐竜工房：つくる画面の「案内」（新しい道具のお知らせ・注文帯のはじめての説明・味ボタンの案内）
// ＋注文わたあめ（注文の出しかた・注文帯の表示。だれの注文か ordCust/ordTalk はここで持つ）
// ＋味ボタン（renderFlavors・markFl。🔒ひみつの味・🔁こうご巻きの切りかえ）
// 本体（index.html）から A を渡す形：window.WMAKE(A) が {featNews, redoNews, ordTipHide, ordTipChk, flTipHide, flTipChk, newOrder, renderOrder, ordMaxR, renderFlavors, markFl, omen, omenFit, omenReset, setOrder, custLine, ordCust, reset, flTipDone} を返す。
// ＋「🥚 うまれそう…」の札（omen・omenFit。前の種類はここで持つ）
// A：$, FE（道具の表）, SPECIES, SPI, CUST, ORDER_TALK, FL, UNLOCK, PLAYFL, rgb, pick, flOpen, fe, fbox（味ボタンの箱）, store, toast, tone, pop, noise, initAudio, say2,
//    getter の save / mode / added / prof、getter＋setter の flavor / alt / prevFl / mkF / mkSp / mkSur / mkBubCD / fitHi、
//    updCol, feats, classify, mkLine, isShGoal, fitOf
window.WMAKE=function(A){
 'use strict';
 const $=A.$;
 let ordTipT=null,flTipT=null,flTipDone=false;

 // 新しい道具が使えるようになったら、1回だけお知らせ（お知らせはタップで消せる・数秒で消える）
 // 「まきもどす」だけは、巻く前は押しても何も起きない（うすく表示している）ので、少し巻いて指をはなし、押せるようになってから知らせる。
 // まだ知らせていない間は save.redoNew に覚えておく（知らせる前にふ化しても、次に巻いたときに出る）
 let redoWait=false,newsOn=false,newsT=null;
 const newsTx=f=>'🆕 新しい道具「'+f[1]+' '+f[2]+'」<br><span style="font-size:13px">'+f[3]+'</span>'+(f[4]?'<br><span style="font-size:13px;color:#b0306a">'+f[4]+'</span>':'');
 function glow(b,ms){b.classList.add('pulse');setTimeout(()=>b.classList.remove('pulse'),ms)}
 function featNews(){const save=A.save,FE=A.FE;const lv=save.made|0,seen=save.featSeen|0;let msg='';redoWait=false;newsOn=false;clearTimeout(newsT);
  if(lv>seen){
   for(const k in FE){const f=FE[k];if(f[0]>seen&&f[0]<=lv){if(k==='redo'){save.redoNew=1;continue}msg=newsTx(f);if(k==='mir')glow($('mirBtn'),2800)}}
   if(save.featSeen==null&&lv>FE.alt[0]){msg='';save.redoNew=0}
   save.featSeen=lv;A.store()}
  // 1回に知らせる道具は1つだけ
  redoWait=!!save.redoNew&&!msg;
  if(msg)setTimeout(()=>{if(A.mode==='make')A.toast(msg)},$('toast').classList.contains('on')?2800:500)}
 // 指をはなすたびに本体が呼ぶ。すぐ続きを巻きはじめた人のじゃまはせず、手を止めたときに出す
 function redoNews(){if(!redoWait)return;clearTimeout(newsT);
  if(A.undoN>0){redoWait=false;A.save.redoNew=0;A.store();return}
  if(A.added<.4)return;
  newsT=setTimeout(()=>{if(!redoWait||A.mode!=='make'||A.dragging||A.added<.4)return;
   redoWait=false;A.save.redoNew=0;A.store();newsOn=true;ordTop('');glow($('redoBtn'),4500);A.toast(newsTx(A.FE.redo))},450)}

 // 注文帯のはじめての説明（1回だけ）：「なぞの恐竜」と★の意味、どう合わせるか
 function ordTipHide(){const t=$('ordTip');if(t&&!t.classList.contains('hide')){t.classList.add('hide');clearTimeout(ordTipT)}}
 function ordTipChk(){ordTipHide();try{const save=A.save;if(!save.made||save.ordTip||$('order').classList.contains('hide')||ordCust==='📖 ずかんの影')return;
  const s=A.SPECIES[A.SPI[save.order]];if(!s)return;const unk=!save.found[s.id];const t=$('ordTip');
  t.innerHTML=(unk?'🧾 まだ見つけていない恐竜の注文だよ。<br>':'🧾 お客さんがほしい恐竜の注文だよ。<br>')+'下に書いてある形に巻けば<b>注文どおり</b>！<br><span>★はレア度・🔄で注文をかえられる</span>';
  save.ordTip=1;A.store();setTimeout(()=>{if(A.mode==='make'&&A.added<1.5){t.classList.remove('hide');clearTimeout(ordTipT);ordTipT=setTimeout(ordTipHide,8000)}},700)}catch(e){}}
 $('ordTip').addEventListener('click',e=>{e.stopPropagation();ordTipHide()});

 // 味ボタンのはじめての案内：2ひき目から、1つの味だけで巻いていたら一度だけ（最大2回まで）
 function flTipHide(){const t=$('flTip');if(t)t.classList.add('hide');A.fbox.classList.remove('hint');clearTimeout(flTipT)}
 function flTipChk(){try{const save=A.save;if(flTipDone||!save.made||save.flChg||(save.flTip|0)>=2||(save.stripe|0)>=2||A.added<1.1)return;
  if(!$('ordTip').classList.contains('hide'))return;flTipDone=true;save.flTip=(save.flTip|0)+1;A.store();
  const t=$('flTip');t.innerHTML='👇 下の<b>味ボタン</b>で、とちゅうで味をかえてみよう！<br><span>色がまざって、ちがう恐竜になるかも</span>';
  t.classList.remove('hide');A.fbox.classList.add('hint');A.tone(988,.08,'sine',.06);A.tone(1318,.1,'sine',.05,null,.07);flTipT=setTimeout(flTipHide,7000)}catch(e){}}
 $('flTip').addEventListener('click',e=>{e.stopPropagation();flTipHide()});

 // ---------- 注文わたあめ ----------
 // お客さん（CUST）と注文のセリフ（ORDER_TALK）は data.js。注文の状態（だれの注文か）はここで持つ
 let ordCust='',ordTalk='';
 // 注文のむずかしさ（★）の上限：はじめは★1〜2の簡単な注文から。ずかんがうまるほど★5まで出る
 function ordMaxR(){const save=A.save;const nf=Object.keys(save.found||{}).length;return (save.made|0)<3?2:nf<5?3:nf<8?4:5}
 function newOrder(){const save=A.save,SPECIES=A.SPECIES;
  const mr=ordMaxR();
  const ok=s=>s.id!=='futsu'&&s.r<=mr&&(s.id!=='cola'||A.flOpen(6))&&(s.id!=='matcha'||A.flOpen(7));
  const un=SPECIES.filter(s=>!save.found[s.id]&&ok(s));
  const pool=(un.length&&Math.random()<.7)?un:SPECIES.filter(ok);
  let s,k=0;do{s=A.pick(pool);k++}while(s.id===save.order&&pool.length>1&&k<20);
  save.order=s.id;ordCust=A.pick(A.CUST);ordTalk=A.pick(A.ORDER_TALK);A.store();
 }
 function renderOrder(){const save=A.save,SPECIES=A.SPECIES,SPI=A.SPI;
  if(!save.order||SPI[save.order]==null)newOrder();
  // 前に保存された注文がいまの上限より難しいとき（影の注文はのぞく）は、簡単な注文に出しなおす
  else if(ordCust!=='📖 ずかんの影'&&SPECIES[SPI[save.order]].r>ordMaxR())newOrder();
  if(!ordCust){ordCust=A.pick(A.CUST);ordTalk=A.pick(A.ORDER_TALK)}
  const s=SPECIES[SPI[save.order]];const known=save.found[s.id];
  // まだ見つけていない子は「なぞの恐竜」。ずかんの影から来たときは「影の恐竜」（ずかんで見た影のことだと分かるように）
  const isSh=ordCust==='📖 ずかんの影';const nm=known?s.n:isSh?'影の恐竜':'なぞの恐竜';
  const o=$('order');o.classList.toggle('sh',isSh);
  // 1行目：注文名と🔄、2行目：ヒント（途中で折れて見えないよう、はじめから2段に分ける）
  o.innerHTML=isSh?'<span class="nw">📖 <b>'+nm+'</b> の形を巻こう<span class="rf">🔄</span></span><span class="oh">金色の点線に合わせてね</span>'
   // まだ見つけていない子は名前のかわりに「お客さんの注文」とだけ出し、2行目の作り方を主役にする
   :'<span class="nw">🧾 '+(known?'注文：<b>'+nm+'</b>':'<b>お客さんの注文</b>')+' <span class="rare">'+'★'.repeat(s.r)+'</span><span class="rf">🔄 かえる</span></span><span class="oh">「'+s.h+'」</span>';
  o.title=ordCust+'「'+ordTalk.replace('〜',nm)+'」';
 }

 // ---------- 味ボタン ----------
 // えらんでいる味（flavor）・こうご巻き（alt）・前の味（prevFl）は本体が持つ。ここでは A の getter / setter で読み書きする
 function markFl(){const fl=A.flavor,alt=A.alt;A.fbox.querySelectorAll('.fl[data-i]').forEach(x=>{const id=+x.dataset.i;x.classList.toggle('on',id===fl);x.classList.toggle('alt',!!alt&&(id===alt.a||id===alt.b))})}
 function renderFlavors(){const fbox=A.fbox,FL=A.FL,UNLOCK=A.UNLOCK;
  fbox.innerHTML='';if(!A.flOpen(A.flavor))A.flavor=0;
  // まだ開いていない味は1つの🔒ボタンにまとめる。はじめの3びきまでは出さない（5味とふ化に集中できるように）
  const lockedFl=A.PLAYFL.filter(i=>!A.flOpen(i));let lockShown=false;const fl0=A.flavor,alt0=A.alt;
  A.PLAYFL.forEach((i,k)=>{const f=FL[i];const open=A.flOpen(i);
   if(!open){if(lockShown||(A.save.made||0)<3)return;lockShown=true;const b=document.createElement('button');b.className='fl lock';
    // 押す前から条件が見えるように、一番近い解放条件の進み（例：ずかん 3/5）を2行目に出す
    let pg='';try{let bt=-1;for(const j of lockedFl){const q=UNLOCK[j].prog&&UNLOCK[j].prog();if(q){const r=q[0]/q[1];if(r>bt){bt=r;pg=q[2]+' '+Math.min(q[0],q[1])+'/'+q[1]}}}}catch(e){}
    b.innerHTML='<span class="lk">🔒</span><small>ひみつ味'+(pg?'<em>'+pg+'</em>':'')+'</small>';b.title='ひみつの味：'+lockedFl.map(j=>UNLOCK[j].hint).join('／');
    b.addEventListener('click',e=>{e.stopPropagation();A.initAudio();A.toast('🔒 ひみつの味<br><span style="font-size:13px">'+lockedFl.map(j=>UNLOCK[j].hint).join('<br>')+'</span>');A.tone(220,.12,'square',.08)});
    fbox.appendChild(b);return}
   const b=document.createElement('button');b.dataset.i=i;
   b.className='fl'+(i===fl0?' on':'')+(UNLOCK[i]?(open?' secret':' lock'):'')+(alt0&&(i===alt0.a||i===alt0.b)?' alt':'');
   if(open){b.style.background='radial-gradient(circle at 35% 30%,#fff,'+A.rgb(f.c,1)+')';b.textContent=f.n}else b.innerHTML='<span class="lk">🔒</span><small>'+(UNLOCK[i].lab||'')+'</small>';
   b.addEventListener('click',e=>{e.stopPropagation();A.initAudio();const save=A.save,inMk=A.mode==='make';
    if(!A.flOpen(i)){A.toast('🔒 ひみつの味<br><span style="font-size:13px">'+UNLOCK[i].hint+'</span>');A.tone(220,.12,'square',.08);return}
    // 🔁こうご巻き：えらんでいる味をもう一度おすと、1周ごとに「前の味」と入れかわる
    if(i===A.flavor&&inMk&&A.fe('alt')){
     if(A.alt){A.alt=null;markFl();A.toast('🔁 こうご巻き OFF');A.tone(500,.1,'triangle',.1);A.tone(380,.12,'triangle',.1,null,.08);return}
     const pf=A.prevFl;
     if(pf!=null&&pf!==i&&A.flOpen(pf)){A.alt={a:i,b:pf};save.altTip=1;markFl();
      A.toast('🔁 こうご巻き ON！<br><span style="font-size:13px">1周ごとに「'+FL[i].n+'」と「'+FL[pf].n+'」が入れかわる</span>');
      [523,784,659,988].forEach((q,j)=>A.tone(q,.1,'triangle',.1,null,j*.06));A.say2('ぐるぐる回すと、しましまになるよ！');return}
     A.pop(1+k*.12);return}
    if(i!==A.flavor){A.prevFl=A.flavor;if(inMk&&!save.flChg){save.flChg=1;A.store()}flTipHide()}
    const wasAlt=!!A.alt;A.alt=null;A.flavor=i;markFl();A.pop(1+k*.12);if(UNLOCK[i])A.noise(.25,6000,3000,.1);
    if(inMk&&!wasAlt&&!save.altTip&&A.fe('alt')&&A.added>.8){save.altTip=1;A.store();setTimeout(()=>{if(A.mode==='make'&&!A.alt)A.toast('💡 同じ味をもう一度おすと<br>🔁 こうご巻き（1周ごとに味が入れかわる）')},700)}});
   fbox.appendChild(b)});
 }

 // ---------- 「🥚 うまれそう…」の札（形の予感） ----------
 // 巻いている形から種類をうらない、ふ化ボタンの上の札に出す。札の状態（前の種類・前の中身）はここで持つ
 // 本体の巻く状態は A の getter（prof / added）と getter＋setter（mkF / mkSp / mkSur / mkBubCD / fitHi）で読み書き
 let lastOmen='',lastOmenH='';
 // 巻いている間の注文は、下の札ではなく画面の上（ざらめメーターの下）の小さな札に出す（下の操作欄が詰まらないように）
 let topH='';
 const ordLine=s=>'🧾 お客さんの注文：<b>'+s.h+'</b>';
 function ordTop(h,ok){const e=$('ordTop');if(!e)return;const k=h?(ok?'1':'0')+h:'';if(k===topH)return;topH=k;e.innerHTML=h;e.classList.toggle('ok',!!ok);e.classList.toggle('hide',!h)}
 function omen(){const save=A.save,prof=A.prof;
  // 道具のお知らせが出ている間は、上の注文の札を休ませる（読むものを1つにする）
  if(newsOn&&!$('toast').classList.contains('on'))newsOn=false;
  if(!prof||A.added<1.5){
   // 巻きはじめたら、注文は下の帯から上の小さな札へ移す（下に、注文・味・ふ化・道具が詰まって見えないように）。
   // 帯の場所はあけたままにして、巻いている途中で下のボタンが動かないようにする
   const od=$('order'),os=A.SPECIES[A.SPI[save.order]],up=!!prof&&!!os&&A.added>=.4&&!od.classList.contains('hide')&&!A.isShGoal()&&$('ordTip').classList.contains('hide');
   ordTop(up&&!newsOn?ordLine(os):'');$('omen').textContent='';lastOmen='';lastOmenH='';od.classList.remove('slim','tuck');od.classList.toggle('ghost',up);return}
  $('order').classList.remove('ghost');
  // 「うまれそう…」の札が出ている間は、注文帯をしまって画面の上の小さな札（ordTop）にまとめる（下部が縦に詰まらず、わたあめが大きく見える）
  const ordShown=!$('order').classList.contains('hide');
  $('order').classList.add('slim','tuck');ordTipHide();
  A.updCol(prof);const mkF=A.feats(prof);A.mkF=mkF;const sp=A.classify(mkF);A.mkSp=sp;const known=save.found[sp];const s=A.SPECIES[A.SPI[sp]];
  const chg=!!lastOmen&&lastOmen!==sp;
  if(chg){A.mkSur=1;if(!known&&Math.random()<.7)A.say2(A.pick(['あれ？しらない形かも！','なんか…新しい気がする！','わ、わたし何になるの？']))}
  A.mkBubCD-=.4;if(A.mkBubCD<=0)A.say2(A.mkLine(sp));
  // 1行にまとめる（2段だと背が高くなり、なべの下半分を隠していた）
  let oh='<span class="oln"><span class="on">🥚 うまれそう</span><span class="onl"><span class="onm">'+(known?s.n:'？？？ 新種かも')+'</span><span class="rare">'+'★'.repeat(s.r)+'</span></span></span>';
  if(A.isShGoal()){const ft=A.fitOf();const bar='■'.repeat(Math.round(ft/20))+'□'.repeat(5-Math.round(ft/20));
   oh+='<span class="onx" style="color:#ffd040">🎯 点線ぴったり度 '+bar+' '+ft+'%</span>';
   const lv=ft>=85?3:ft>=70?2:ft>=50?1:0;
   if(lv>A.fitHi){A.fitHi=lv;[784,988,1175,1568].slice(0,lv+1).forEach((f,i)=>A.tone(f,.12,'triangle',.12,null,i*.07));if(lv>=2)A.say2(lv===3?'点線にぴったり！いまだ！':'いい感じに近づいてる！')}}
  // しまった注文帯のかわりに、画面の上へ「作り方」を1行。注文どおりの形になったら緑に光る
  const hit=ordShown&&sp===save.order,os=ordShown?A.SPECIES[A.SPI[save.order]]:null;
  // 影の注文のときは、上に金色の点線の説明が出ているので、下の札の中に出す（重ならないように）
  if(hit&&A.isShGoal()){ordTop('');oh+='<b class="onx" style="color:#7dffb0">🧾 注文どおりの形！</b>'}
  else if(hit)ordTop('✅ <b>注文どおりの形！</b> いまふ化すると大成功',true);
  else ordTop(os&&!A.isShGoal()&&!newsOn?ordLine(os):'');
  if(hit&&chg){A.tone(1047,.1,'triangle',.15);A.tone(1568,.18,'triangle',.15,null,.09)}
  if(chg){const o=$('omen');o.classList.remove('bump');void o.offsetWidth;o.classList.add('bump');if(!known){A.tone(1320,.1,'triangle',.15);A.tone(1760,.15,'triangle',.12,null,.08)}else A.tone(990,.08,'sine',.1)}
  // 新種の予感のときは札のふちがピンクに光って、ふ化したくなる気持ちを後押しする
  $('omen').classList.toggle('nw',!known);
  const ohs='<span class="otx">'+oh+'</span>';
  // ほかの所で札が空にされたとき（つくり直しなど）も、必ず書き直す
  if(ohs!==lastOmenH||!$('omen').querySelector('.otx')){lastOmenH=ohs;$('omen').innerHTML=ohs;omenFit()}
  lastOmen=sp;
 }
 // 名前と★は1行のまま。はみ出すときだけ文字を少しずつ小さくする（「チビモフサウル／ス」と途中で折れないように）
 function omenFit(){
  try{const om=$('omen'),ol=om.querySelector('.onl');if(!ol)return;ol.style.fontSize='';
   let fs=parseFloat(getComputedStyle(ol).fontSize)||22;
   // 札の右の内側（ふちの余白）より右へ出ていたら、1pxずつ小さく
   const over=()=>{const a=om.getBoundingClientRect(),b=ol.getBoundingClientRect();return b.right>a.right-8||b.left<a.left+4};
   for(let i=0;i<14&&over()&&fs>13;i++){fs-=1;ol.style.fontSize=fs+'px'}
  }catch(e){}
 }
 addEventListener('resize',()=>{if(lastOmenH)omenFit()});
 // （札の左の小さな恐竜は、上で巻いている形と見た目がちがい「どちらが生まれる姿？」と迷わせたのでやめた。札は名前と★だけ）
 // つくり直し（巻きはじめ・🧹まっさら）のとき：前の種類を忘れる
 function omenReset(){lastOmen='';ordTop('')}

 return {featNews,redoNews,ordTipHide,ordTipChk,flTipHide,flTipChk,newOrder,renderOrder,ordMaxR,renderFlavors,markFl,omen,omenFit,omenReset,
  setOrder(c,t){ordCust=c;ordTalk=t},
  // 🔄で注文をかえたときの、お客さんのひとこと（だれの注文かが分かるように）
  custLine(){try{const s=A.SPECIES[A.SPI[A.save.order]];if(!s||!ordCust||ordCust==='📖 ずかんの影')return '';
   const nm=A.save.found[s.id]?s.n:'こんな恐竜';return ordCust+'<br><span style="font-size:13px">「'+ordTalk.replace('〜',nm)+'」</span>'}catch(e){return ''}},
  get ordCust(){return ordCust},
  reset(){flTipDone=false},
  get flTipDone(){return flTipDone}};
};
