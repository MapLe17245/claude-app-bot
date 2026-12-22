// ---------- タイトルの「次のチャレンジ」（分割の第12歩：window.WCHAL） ----------
// まだ気づいていない遊び（称号）を1つだけ、タイトルに案内する。押すとその遊びの場所へ連れていく。
// ほかの分割ファイルと同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.night / A.DOOR_NEED … その時点の値を読む（getter。DOOR_NEED は本体で後から決まるので getter）
//   A.startMake() / A.startCave() / A.openZukan() / A.setNight(v) / A.goRoom(r) / A.doneTip(n) / A.doorOpen() / A.fe(k) … 本体の処理を呼ぶ
// 本体からは CHAL.render() で触る（タイトルを出すたびに呼ぶ）。ボタンのクリックはこのファイルで受ける。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WCHAL(A) が1回だけ呼ばれる。
window.WCHAL=function(A){
'use strict';
const {$,hiki,BADGES,SPECIES,checkBadges,store,toast,nFound,initAudio,pop,tone}=A;
const LIST=[
 ['b1',()=>'🍭 わたあめを巻いて、恐竜を1ぴき生もう','make'],
 ['b17',()=>'💧 洞窟の<b>水たまり</b>をタップすると占ってくれる','cave'],
 ['b15',()=>'✏️ 誕生カードで<b>名前をかえて</b>みよう','make'],
 ['b19',()=>'🌙 <b>夜の洞窟</b>で、ねている子をタップすると…','night'],
 ['b4',()=>'🧾 つくる画面の<b>注文</b>どおりの形を巻こう','make'],
 ['b30',()=>'🍥 巻きながら<b>味を何度もかえて</b>しま模様に','make'],
 ['b31',()=>'🌀 指をはなさず<b>連続20周</b>ぐるぐるしてみよう','make'],
 ['b32',()=>'🪞 <b>かがみ巻き</b>で左右に広げて<b>ツバサ型</b>を生もう','make'],
 ['b33',()=>'🤏 わたあめを<b>長おし</b>して指を動かすと、ぎゅっと<b>へこむ</b>','make'],
 ['b34',()=>'🔁 味をかえたあと、<b>同じ味をもう一度</b>おすと<b>こうご巻き</b>','make'],
 ['b16',()=>'📷 洞窟の<b>写真モード</b>で記念さつえい','cave'],
 ['b21',()=>'🌠 夜の天窓を流れる<b>流れ星</b>をつかまえよう','night'],
 ['b22',()=>A.doorOpen()?'🚪 洞窟の<b>右のとびら</b>から奥の部屋へ':'🚪 あと'+Math.max(1,A.DOOR_NEED-A.save.made)+hiki(Math.max(1,A.DOOR_NEED-A.save.made))+'生むと<b>洞窟のとびら</b>が開く','door'],
 ['b28',()=>A.save.made>=2?'🥚 洞窟で2ひきが<b>なかよし</b>になると…タマゴ？':'🥚 恐竜を2ひき生むと、洞窟で<b>なかよし</b>に…','cave2'],
 ['b10',()=>'🍬 洞窟に<b>ザラメ大王</b>が来たら、くすぐって追いかえせ','cave'],
 ['b23',()=>'💎 水晶の間で<b>壁画と同じ順</b>に水晶をならそう','room'],
 ['b25',()=>'🎙 水晶の間の<b>オルゴール箱</b>で作曲してみよう','room'],
 ['b7',()=>'🥤 ずかんを5種うめると<b>ひみつの味</b>が解放される','make'],
 ['b18',()=>'🎶 5ひき以上で<b>合唱</b>させてみよう','cave'],
 ['b20',()=>'🏮 夜の洞窟のすき間をタップして<b>ホタル</b>を30ぴき','night'],
 ['b27',()=>'🌌 <b>夜の水晶の間</b>で共鳴させると、星が…','nroom'],
 ['b9',()=>'🌱 ざらめをまいて、1ぴきを<b>最大まで育てよう</b>','cave'],
 ['b8',()=>'📏 ざらめを使い切って<b>170cm</b>の大物を','make'],
 ['b13',()=>'✨ たまに生まれる<b>キラキラ個体</b>をさがそう','make'],
 ['b14',()=>'🌌 5つの基本の味を<b>同じくらい</b>まぜると伝説が…','make']
];
// 行き先ごとの小さな札（どこへ連れていかれるか、押す前に分かるように）
const WHERE={make:'🍭 つくる へ',cave:'🕯️ どうくつ へ',night:'🌙 夜のどうくつ へ',room:'💎 水晶の間 へ',nroom:'🌌 夜の水晶の間 へ',zukan:'📖 ずかん へ'};
const FB={b32:'mir',b33:'sq',b34:'alt'};
let act='';
function render(){
 const el=$('chal');if(!el)return;
 const save=A.save;
 // 最初の3びきまでは出さない（初見の人は「つくる」→「どうくつ」の流れだけで迷わないように）
 if((save.made|0)<3){el.classList.add('hide');return}
 {const nw=checkBadges();if(nw.length){store();toast(nw.join('<br>'))}}
 const c=LIST.find(q=>!save.badges[q[0]]&&(!FB[q[0]]||A.fe(FB[q[0]])));
 let txt,a;
 if(c){txt=c[1]();a=c[2];if(a==='door')a=A.doorOpen()?'room':'make';if(a==='cave2')a=save.made>=2?'cave':'make'}
 else{const b=BADGES.find(q=>!save.badges[q[0]]);if(b){txt=b[1]+' <b>'+b[2]+'</b>：'+b[3];a='make'}else if(nFound()<SPECIES.length){txt='📖 ずかんの残りの種をさがそう';a='zukan'}else{el.classList.add('hide');return}}
 const nb=BADGES.filter(b=>save.badges[b[0]]).length;
 act=a;el.innerHTML='🎯 <b>次のチャレンジ</b>（称号 '+nb+'/'+BADGES.length+'）<br>'+txt+' <span class="chW">'+(WHERE[a]||'')+' ▶</span>';el.classList.remove('hide');
}
function go(){
 const a=act;
 if(a==='make')A.startMake();
 else if(a==='zukan')A.openZukan();
 else{A.startCave();
  if(a==='night'&&!A.night){A.setNight(1);A.doneTip(3)}
  if((a==='room'||a==='nroom')&&A.doorOpen())A.goRoom(1);
  if(a==='nroom'&&!A.night)A.setNight(1)}
}
{const el=$('chal');if(el)el.onclick=e=>{e.stopPropagation();initAudio();pop(1.25);tone(1320,.1,'triangle',.1,null,.07);try{go()}catch(_){}}}
return {render};
};
