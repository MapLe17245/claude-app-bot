// ---------- 洞窟の「？」＝あそび発見リスト（分割の第13歩：window.WHELP） ----------
// まだの遊びを上へ、できた遊びは✅で下へ。前回から新しくできた遊びは光る。
// ほかの分割ファイルと同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save … その時点の保存データ（getter）
//   A.$ / A.store() / A.pop(v) / A.tone(...) … 本体の部品
// 本体からは HELP.render()（一覧を作り直す）と HELP.count()（タイトルに出す発見数の文）で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WHELP(A) が1回だけ呼ばれる。
window.WHELP=function(A){
'use strict';
const {$,store,pop,tone}=A;
// 「あそび発見」の数（タイトル用。一覧と同じ数え方）
function count(){try{const save=A.save;let n=0,d=0;document.querySelectorAll('#hList li[data-b]').forEach(li=>{n++;if(li.getAttribute('data-b').split(' ').some(b=>save.badges&&save.badges[b]))d++});return '🔍 あそび発見 '+d+' / '+n+(d<n?'（洞窟の？で見る）':' 🎉')}catch(e){return ''}}
function render(){
 try{const save=A.save,ul=$('hList');if(!ul)return;const items=[...ul.children];let n=0,d=0,fresh=0;
  if(!save.badges)save.badges={};
  // はじめて開いたとき（hSeen がまだない）は、できた遊びを「NEW」にしない
  const first=!Array.isArray(save.hSeen),seen=first?[]:save.hSeen,now=[];
  const basic=[],todo=[],done=[];
  for(const li of items){if(li.classList.contains('hsec')||li.classList.contains('hlock')){li.remove();continue}li.classList.remove('hlater','hsecret');const k=li.getAttribute('data-b');let tag=li.querySelector('.htag');if(tag)tag.remove();li.classList.remove('hdone','htodo','hfresh');
   if(!k){basic.push(li);continue}
   n++;const ok=k.split(' ').some(b=>!!save.badges[b]);
   tag=document.createElement('span');tag.className='htag';
   if(ok){d++;now.push(k);li.classList.add('hdone');tag.textContent='✅ できた';if(!first&&!seen.includes(k)){li.classList.add('hfresh');tag.textContent='✨ NEW できた！';fresh++}done.push(li)}
   else{li.classList.add('htodo');tag.textContent='まだ';todo.push(li)}
   li.insertBefore(tag,li.firstChild)}
  // 2段に分ける：「まず試す3つ」（恐竜タップ・ざらめまき・まだの遊び1つ）と、たたんだ「あとで見つかる遊び」
  // 「あとで」の中は、見つけた遊び＋次の2つだけ。残りのまだの遊びは「ひみつ」1行にまとめて、一覧を短く
  const todoL=todo.filter(li=>!(li===todo[0])),secret=todoL.slice(2);
  const all=basic.concat(todo.filter(li=>!secret.includes(li)),done),first3=[basic[0],basic[1],todo[0]||basic[2]].filter(Boolean),later=all.filter(li=>!first3.includes(li));
  secret.forEach(li=>{li.classList.add('hsecret');ul.appendChild(li)});
  const sec=(tx,cls)=>{const h=document.createElement('li');h.className='hsec '+(cls||'');h.innerHTML=tx;return h};
  ul.appendChild(sec('🌱 まず試す3つ'));first3.forEach(li=>ul.appendChild(li));
  const tg=sec('','htg');const setTg=()=>{tg.innerHTML=(ul.classList.contains('open')?'▼':'▶')+' あとで見つかる遊び（'+later.length+'）<small>'+(ul.classList.contains('open')?'タップでとじる':'タップで見る')+'</small>'};
  ul.classList.toggle('open',fresh>0);setTg();tg.onclick=e=>{e.stopPropagation();ul.classList.toggle('open');setTg();try{pop(1.2)}catch(_){}};
  ul.appendChild(tg);later.forEach(li=>{li.classList.add('hlater');ul.appendChild(li)});
  if(secret.length){const h=document.createElement('li');h.className='hlock hlater';h.innerHTML='🔒 <b>ひみつの遊び あと '+secret.length+'こ</b><br><small>ほかの遊びをすると、ここに出てくるよ</small>';ul.appendChild(h)}
  const p=$('hProg');if(p){const r=n?d/n:0;p.innerHTML='<div class="hpt">🔍 あそび発見 <b>'+d+'</b> / '+n+(d>=n?' 🎉 ぜんぶ見つけた！':fresh?' <span class="hnew">+'+fresh+' 発見！</span>':'')+'</div><div class="hpb"><i style="width:'+Math.round(r*100)+'%"></i></div>'}
  if(fresh){setTimeout(()=>{try{tone(1047,.12,'triangle',.08);tone(1568,.16,'triangle',.07,null,.1)}catch(_){}},120)}
  save.hSeen=now;store();
  ul.scrollTop=0;const hb=ul.parentNode;if(hb)hb.scrollTop=0;
 }catch(e){}
}
return {render,count};
};
