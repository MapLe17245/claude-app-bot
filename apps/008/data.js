// ===== ゲームのデータ（段の名前・色・ごちそう／カビの品種） =====
// index.html から window.KabiData として使う
window.KabiData=(function(){
'use strict';
const SHELF=['野菜室','チルド室','下の段','中の段','上の段','卵ポケット','ドアポケット','製氷室','冷凍庫','冷凍庫の奥','冷蔵庫の天井'];
const FOODS_ALL=['🧀','🍮','🥚','🍓','🍙','🥬','🍰','🥕','🍤','🍋','🍇','🥟'];
// 段ごとの個性
const TH_BASE={bg:'#e6f6f9',frame:'#c4dde3',wall:'#fbfeff',sh:'#a9cbd4',page:'#0f2a33',en:0,frz:4,snow:false,shake:false,foods:FOODS_ALL};
const THEMES=[
  {bg:'#eaf7df',frame:'#b9dca5',wall:'#fbfff5',sh:'#a6cf92',page:'#10301f',foods:['🥬','🥕','🍅','🥒','🍆','🌽','🥦']},
  {bg:'#e3f1fb',frame:'#b4d2e8',wall:'#fafdff',sh:'#9fbfd8',page:'#0f2433',foods:['🧀','🍮','🥓','🍖','🥛','🍤']},
  {bg:'#e9eef0',frame:'#bccbd1',wall:'#fdfefe',sh:'#a5b8bf',page:'#16242a',foods:['🍱','🥡','🍛','🥘','🍜','🍙']},
  {bg:'#fbe9ef',frame:'#e8bfcf',wall:'#fffafc',sh:'#d6a3b8',page:'#2b1420',foods:['🧁','🍰','🍮','🍩','🥧']},
  {bg:'#fdeee4',frame:'#efc4a6',wall:'#fffaf6',sh:'#dba98a',page:'#2d1a10',foods:['🍉','🍑','🍍','🥭','🍈','🍇']},
  {bg:'#fbf3df',frame:'#e6d3a8',wall:'#fffdf6',sh:'#d8c08a',page:'#2a2210',foods:['🥚','🍳','🍮','🧈']},
  {bg:'#f4ecf8',frame:'#d5c0e0',wall:'#fffbff',sh:'#bda4cc',page:'#22152b',shake:true,foods:['🧃','🍋','🧂','🍯','🥫']},
  {bg:'#d8eefc',frame:'#9cc8ea',wall:'#f4fbff',sh:'#85b5dc',page:'#0b2240',en:1,frz:6,snow:true,foods:['🧊','🍧','🍨']},
  {bg:'#cfe3f7',frame:'#8fb3d9',wall:'#eef7ff',sh:'#7da2c8',page:'#081a33',en:1,frz:6,snow:true,foods:['🍦','🥟','🍤','🍨']},
  {bg:'#c7dcf3',frame:'#829fc6',wall:'#e9f3ff',sh:'#6f92bb',page:'#06142a',en:1,frz:7,snow:true,shake:true,foods:['🍦','🥟','🍕','🍨']},
  {bg:'#f3f0dc',frame:'#d1cb98',wall:'#fffff4',sh:'#bdb67a',page:'#26260f',shake:true,foods:['👑','💎','🍰','🎂']}
];
// カビの品種（見た目と能力）：到達段で解放
const SKINS=[
  {n:'みどりカビ',need:0,cond:'',body:'#2e6a29',hi:'#4f9438',hiM:'#6fb54e',fuzz:'rgba(120,190,90,.35)',edge:'#1c4a1a',perk:'🌱 栄養の回復が少し速い',ps:'栄養回復が速い',regen:0.6},
  {n:'あおカビ',need:3,cond:'3段目で解放',body:'#22587a',hi:'#3d87ad',hiM:'#62a8cc',fuzz:'rgba(90,170,215,.35)',edge:'#123a52',perk:'❄ 寒さに強い：凍りがすぐ溶け、冷気に狙われにくい',ps:'寒さに強い',frz:0.45,cold:0.4},
  {n:'べにカビ',need:6,cond:'6段目で解放',body:'#8a2c55',hi:'#bd4f7d',hiM:'#d77aa0',fuzz:'rgba(230,120,170,.35)',edge:'#561634',perk:'💗 連続の受付が+4秒：フィーバーしやすい',ps:'連続受付+4秒',combo:12},
  {n:'くろカビ',need:9,cond:'9段目で解放',body:'#2b2b33',hi:'#55566a',hiM:'#7a7b92',fuzz:'rgba(150,150,180,.35)',edge:'#111116',perk:'🖤 栄養の上限+20：息切れしにくい',ps:'栄養の上限+20',nmax:60},
  {n:'きんカビ',need:12,cond:'天井クリアで解放',body:'#8a6a12',hi:'#c99d20',hiM:'#e2bf4c',fuzz:'rgba(245,215,100,.42)',edge:'#5a440a',perk:'👑 半額・金トマト・ミッションの点が2倍',ps:'ボーナス点2倍',gold:2}
];
// 結果画面の称号（到達段 → [称号, ひとこと]）
function titleOf(lv){
  return lv>=12?['伝説の冷蔵庫ヌシ','「もう冷蔵庫ごと私のもの」']:
         lv>=11?['冷蔵庫の支配者','「天井、見えた」']:
         lv>=8?['冷凍にも負けないカビ','「寒さ？ なにそれ」']:
         lv>=6?['ドアポケットの住人','「調味料と仲良くなった」']:
         lv>=4?['ベテランのカビ','「チーズの皮くらいなら余裕」']:
         lv>=3?['元気なカビ','「ちょっとずつ広がってきた」']:
         lv>=2?['若いカビ','「野菜室は卒業した」']:['生まれたてのカビ','「ふわふわ…まだ弱い…」'];
}
// バッジ（実績）：[アイコン, 名前, 条件(s=1プレイの記録), 未獲得時のヒント]
// ※ 並び順は localStorage のビット位置なので、追加は必ず末尾に
const BADGES=[
  ['🍽','食いしん坊',s=>s.maxCombo>=4,'4連続で食べる'],
  ['💥','爆発魔',s=>s.bombs>=3,'大爆発3回'],
  ['🏷','半額ハンター',s=>s.halfGot>=3,'半額3個'],
  ['🍅','金トマト捕獲',s=>s.rareGot>=1,'金トマトを捕まえる'],
  ['🌟','スピードスター',s=>s.sCount>=3,'S評価3回'],
  ['❄','冷気知らず',s=>s.frozenLost===0&&s.lv>=4,'凍らず4段目へ'],
  ['🧴','除菌よけ名人',s=>s.sprayLost===0&&s.lv>=5,'除菌されず5段目へ'],
  ['🦠','大増殖',s=>s.totalTiles>=300,'300マス増殖'],
  ['🥇','金トマト王',s=>s.rareGot>=3,'金トマト3個'],
  ['👑','天井制覇',s=>!!s.ceilingDone,'天井をクリア'],
  ['🎯','ミッション職人',s=>s.misDone>=4,'ミッション4回達成'],
  ['🌈','フィーバー職人',s=>s.feverCount>=3,'フィーバー3回'],
  ['🌬','冷風よけ名人',s=>s.ventHit===0&&s.lv>=7,'冷風に当たらず7段目へ'],
  ['😅','ヒヤリ名人',s=>s.nearMiss>=6,'ヒヤッ…セーフ 6回'],
  ['🔦','暗闇グルメ',s=>s.darkEat>=3,'停電中に3個食べる']
];
return {SHELF,FOODS_ALL,TH_BASE,THEMES,SKINS,titleOf,BADGES};
})();
