'use strict';
// ===== 星（くしゃみの持ち主）=====
// range:くしゃみの届く距離 / delay:うつってから出るまで / rice:出す米つぶ / pitch:声の高さ
const TYPES = {
  futsu:   { name: 'ふつう星', say: 'ハクション!', range: 78, delay: 0.42, rice: 4, r: 17, col: '#ffd84d', shape: 'star', pitch: 300, desc: 'いちばん ふつうに くしゃみをする。ふつうが一番むずかしい。' },
  ojou:    { name: 'おじょう星', say: 'くちっ', range: 60, delay: 0.5, rice: 5, r: 15, col: '#ff9ecb', shape: 'flower', pitch: 620, desc: 'くしゃみを小さく見せるために 3年 けいこした。' },
  akachan: { name: 'あかちゃん星', say: 'ぷしっ', range: 52, delay: 0.24, rice: 3, r: 12, col: '#a8f0c0', shape: 'circle', pitch: 820, desc: '自分のくしゃみに 毎回びっくりしている。' },
  oyaji:   { name: 'おやじ星', say: 'ぶえっくしょーい!', range: 125, delay: 0.75, rice: 7, r: 22, col: '#ff9354', shape: 'ring', pitch: 130, desc: '3光年先まで聞こえる。出したあと必ず「ちくしょう」と言う。' },
  triple:  { name: 'さんれん星', say: 'ハッ!', range: 72, delay: 0.4, rice: 3, r: 17, col: '#7fd4ff', shape: 'star', pitch: 440, special: 'triple', desc: '1回で終わったことがない。3回目がいちばん大きい。' },
  neko:    { name: 'ねこ星', say: 'にゃくしょん!', range: 88, delay: 0.32, rice: 8, r: 16, col: '#d8c2a4', shape: 'cat', pitch: 700, special: 'flee', desc: '呼んでも来ない。呼ばないと ちょっと気にする。' },
  mask:    { name: 'マスク星', say: 'ぶはっくしょん!', range: 100, delay: 0.5, rice: 9, r: 18, col: '#b7c4ff', shape: 'circle', pitch: 260, special: 'mask', desc: 'マスクで連鎖を止めるマナーの星。みどりで はなせば 一発で外れる。' },
  robot:   { name: 'ロボ星', say: 'ハ・ク・シ・ョ・ン', range: 95, delay: 0.6, rice: 7, r: 17, col: '#9fb8c4', shape: 'robot', pitch: 220, desc: '鼻はない。くしゃみは 雰囲気で 実行している。' },
  tameru:  { name: 'ためる星', say: 'ハァーックション!!', range: 160, delay: 1.9, rice: 12, r: 21, col: '#e58bff', shape: 'drop', pitch: 170, desc: '「は…」が長い。まわりが先に身がまえてしまう。' },
  hikkomu: { name: 'ひっこむ星', say: 'でたーっ!', range: 110, delay: 0.95, rice: 14, r: 17, col: '#8fe0d0', shape: 'drop', pitch: 380, special: 'hikkomu', desc: '半分くらいの確率で ひっこむ。本人がいちばん くやしい。' },
  obake:   { name: 'おばけ星', say: 'ひゅ〜くしゅん', range: 62, delay: 0.55, rice: 7, r: 17, col: '#e6e9ff', shape: 'ghost', pitch: 540, special: 'ghost', desc: '壁も距離もすりぬけて、遠くの星に くしゃみをうつす。' },
  onpu:    { name: 'おんぷ星', say: 'ラックション♪', range: 90, delay: 0.36, rice: 8, r: 16, col: '#ffb3f5', shape: 'flower', pitch: 523, special: 'song', desc: 'くしゃみの音程が ぜったいに合っている。' },
  shacho:  { name: 'しゃちょう星', say: 'ハックショイッ!', range: 115, delay: 0.7, rice: 28, r: 21, col: '#ffcf33', shape: 'ring', pitch: 150, special: 'gold', desc: '米を28つぶも持ち歩いている。くしゃみは経費で落とす。' },
  futago:  { name: 'ふたご星', say: 'ハクション!', range: 84, delay: 0.45, rice: 4, r: 18, col: '#ffb0a0', shape: 'twin', pitch: 480, special: 'twin', desc: '左が先に くしゃみをして、右が まねをする。右は みとめていない。' },
  kafun:   { name: 'かふん星', say: 'ふぁっくしょん!', range: 80, delay: 0.4, rice: 5, r: 16, col: '#f2e23c', shape: 'sun', pitch: 350, special: 'pollen', desc: '花粉メーターが ぐんと たまる。だいたい この星のせい。' },
  hanabi:  { name: 'はなび星', say: 'たーまックション!', range: 118, delay: 0.62, rice: 8, r: 16, col: '#ff6f6f', shape: 'fuse', pitch: 280, special: 'rocket', desc: 'うつされると 遠くの星まで 飛んでいってから くしゃみをする。' },
  tsurare: { name: 'つられ星', say: 'へっくしゅ', range: 76, delay: 0.42, rice: 6, r: 17, col: '#ff7fb8', shape: 'heart', pitch: 560, special: 'pull', desc: 'くしゃみをすると、まわりの星が つられて よってくる。' },
  samugari:{ name: 'さむがり星', say: 'ぶるっくしょん!', range: 82, delay: 0.38, rice: 5, r: 17, col: '#a6e4ff', shape: 'snow', pitch: 410, special: 'cold', desc: '時間まで こおらせて のこり時間を 1秒 ふやす。マフラーは手編み。' },
  tissue:  { name: 'ティッシュ星', say: 'ちーんっ!', range: 86, delay: 0.5, rice: 6, r: 17, col: '#9ad6a0', shape: 'box', pitch: 330, special: 'clean', desc: 'まわりの じゃまものを ふきとって 米にする。のこり140枚。' },
  // 背景に うかんでいる どんぶり。出現表には のせない（大連鎖の時だけ おきる）
  donburi: { name: 'どんぶり惑星', say: 'ドンブラックショイ!!', range: 190, delay: 1.3, rice: 26, r: 19, col: '#e58aa8', shape: 'don', pitch: 88, special: 'far', desc: 'ずっと 背景だと 思われていた。12れんさ以上に なると こらえきれない。' }
};
// 連鎖の さいごの 1こが、出しおわって ぼそっと 言う ひとこと
const TAILS = {
  futsu: 'ふぅ… ふつう', ojou: '…おほほ', akachan: 'びっくりした', oyaji: 'ちくしょう…', triple: 'もう 出ない… はず', neko: '…見てた？', mask: 'しつれい',
  robot: 'くしゃみ 完了', tameru: 'ためて よかった', hikkomu: 'やっと 出た…', obake: '自分で びっくり', onpu: 'いい音だった♪', shacho: '経費で たのむ',
  futago: '今の きみだよ', kafun: 'ごめん、花粉', hanabi: 'きれいに 出た', tsurare: 'つられちゃった', samugari: 'さむい…', tissue: 'のこり 139枚'
};
// おにぎりが くしゃみした あと、のこっている 近くの星が かけてくれる ひとこと
const CARES = {
  futsu: 'おだいじに', ojou: 'おだいじに ですわ', akachan: 'だいじ だいじ', oyaji: 'かぜか？ はやく ねろ', triple: 'お・だ・いじに!', neko: 'おだいじ にゃ', mask: 'マスク いる？',
  robot: '平熱を かくにん', tameru: 'ためすぎは だめ', hikkomu: 'お、おだ… いいや', obake: 'とりついて ないよ', onpu: 'おだいじに〜♪', shacho: '有給を とりなさい',
  futago: 'おだいじに ×2', kafun: 'わたしの せい？', hanabi: 'たまや〜!', tsurare: 'つられそう…', samugari: 'あったかくしてね', tissue: '1枚 どうぞ'
};
// 声の 出しかたが とくべつな星（ない星は、体の形で きまる）。中身は audio.js の sneeze
const VOICES = { ojou: 'kuchi', akachan: 'pushi', onpu: 'song', mask: 'mogo', tameru: 'hold', samugari: 'buru', tissue: 'chin' };
Object.keys(TAILS).forEach(k => { TYPES[k].tail = TAILS[k]; });
Object.keys(CARES).forEach(k => { if (TYPES[k]) TYPES[k].care = CARES[k]; });
Object.keys(TYPES).forEach(k => { TYPES[k].id = k; });
const voiceOf = id => VOICES[id] || TYPES[id].shape;
// はなとも：おなじ しゅるいの星に なんども くしゃみを うつすと なかよくなり、かざりが ふえる（1:おにぎりの ピン 2:ハチマキ 3:金の ピン）。回数は Save.d.frn に のこる
const FRN = [20, 80, 250], FRN_RARE = [6, 25, 80]; // FRN_RARE：めったに 出ない しゃちょう星だけ
const frnNeed = id => id === 'shacho' ? FRN_RARE : FRN;
const frnLv = id => frnNeed(id).filter(n => (Save.d.frn[id] || 0) >= n).length;
const FAR_N = 12; // どんぶり惑星に うつる れんさ数
const VAC_N = 10, VAC_T = 2.6; // 大すいこみが おきる れんさ数と、つづく秒数
const RICE_UP = 0.06, RICE_MAX = 10; // 1れんさごとに 米が ふえる わりあいと、ふえるのが 止まる れんさ数（最大 1.6倍）
const BOSS_CAP = 0.35, BOSS_RIDE = 0.1, BOSS_STOP = 0.1; // 1つの連鎖で たまる ボスのムズムズの 上限（のりくしゃみ 1回ごとと、こうげきを 止めた時に すこし ふえる）

// ===== ボス =====
// intro:名のりの時の ひとこと（ないボスは いつもの文） / rage:本気の時に どうすればいいか / tip:負けたあとの ヒント
const BOSSES = {
  hana:   { name: '鼻づまり大王', say: 'ハァァックショォォン!!', col: '#ff8fa0', hp: 95, atk: 'suck', shout: 'ずびーっ', rage: '鼻ちょうちんの星は みどりで うつせ!', tip: '大王に よった星へ うつすと よくきく', after: '1万年ぶりに 鼻が通った!', desc: '鼻がつまって1万年。くしゃみが出せず こまっていた。' },
  kosho:  { name: 'こしょう将軍', say: 'ペッパァァーックション!!', col: '#c9a26b', hp: 140, atk: 'pepper', shout: 'ふりふりっ', rage: 'こしょうの雨! すきまへ にげろ!', tip: '黒い粉に ふれたら 早めに はなそう', after: '本当は ずっと ムズムズしてた', desc: 'こしょうをまくのに、自分は平気なふりをしていた。' },
  masuku: { name: 'マスク大臣', say: 'フゴォォックション!!', col: '#9db4ff', hp: 165, atk: 'mask', shout: 'つけなさい', masks: 3, rage: 'おにぎりにも マスク! みどりで はなせ', tip: 'マスクの星は みどりで はなすと うつる', after: 'すぅ〜…空気が おいしい', desc: 'マスクを3枚かさねている。みどりで はなすか、4れんさで 1枚はがれる。' },
  iga:    { name: 'いがぐり番長', say: 'イガァァックション!!', col: '#a9713f', hp: 210, atk: 'burr', shout: 'とんがるぜ', rage: 'つっこんでくる! 赤い線から よけろ!', tip: '赤い線が 出たら よこへ よけよう', after: 'とげが まるくなったぜ', desc: 'とがっているのは外側だけ。中身は あまい。' },
  akubi:  { name: '大あくびホール', say: 'ふぁ…ふぁ…ファァックション!!!', col: '#6b4fc4', hp: 260, atk: 'yawn', shout: 'ふぁ〜あ', intro: 'ねむった星も みどりで はなせば うつる!', rage: '夜になっても みどりで 星を おこせ!', tip: 'ねむった星も みどりで はなすと うつる', after: 'おはよう、宇宙!', desc: 'あくびも うつる。宇宙を ねむらせようとした張本人。' },
  moto:   { name: 'はじまりの鼻', say: 'ハ…ハァ…ビッグックショォン!!!', col: '#ffab94', hp: 330, atk: 'all', shout: 'フンッ', rage: 'ぜんぶの わざが はやくなる!', tip: '赤く光ったら くしゃみを 当てて 止めよう', after: '2回目が 出た…！', desc: '宇宙は この鼻の くしゃみから はじまった。2回目が ずっと出ていない。' }
};

// ボスの つよがり（ムズムズが 2割と 7割をこえた時に 言う）
const TALK = {
  hana:   ['くしゃみなど 1万年 出しておらぬ', 'は…いや、今のは あくびだ'],
  kosho:  ['わしは 平気だ。見よ この顔を', 'ム…ムズムズなど しておらん!'],
  masuku: ['エチケットを 守りなさい', '今のは ふがっと しただけです'],
  iga:    ['鼻じゃねえ、これも トゲだ', '奥のほうが…かゆいぜ…'],
  akubi:  ['ふぁ…きみも ねむくなる…', 'ふぁ…は…？ なんか ちがう…'],
  moto:   ['138億年 がまん しておる', 'く、来る…2回目が 来る…!']
};

// 恩返し：スッキリさせた 前のボスが、つぎの銀河の ボス戦に 1回だけ お礼の くしゃみを しに来る（s1：第2銀河、u0：裏の第1銀河）
// who:来るボス / re:それを見た いまのボスの ひとこと。第5銀河と はじまりの銀河では みんなで 来る
const ALLIES = {
  s1: { who: ['hana'], re: '大王!? は、鼻が 通っておる…' },
  s2: { who: ['kosho'], re: '将軍! マスクを しなさい!' },
  s3: { who: ['masuku'], re: '大臣…そんな 顔だったのか' },
  s4: { who: ['hana', 'kosho', 'masuku', 'iga'], re: 'ふぁ…？ みんな 起きてたの？' },
  u0: { who: ['akubi'], re: 'おぬし、ねむっておれ!' },
  u1: { who: ['hana'], re: '大王、声が でけえよ!' },
  u2: { who: ['hana', 'kosho', 'masuku', 'iga', 'akubi'], re: 'おお…みんな、よい くしゃみじゃ' }
};
const THANKS = { hana: '鼻が 通った お礼だ!', kosho: 'お礼の ひとふりだ!', masuku: '素顔で まいりました!', iga: 'かりは くしゃみで 返すぜ!', akubi: '目が さめたから てつだう!' };
const ALLY_AT = 1.7, ALLY_T = 3.2, ALLY_GAP = 1; // 出てきてから くしゃみまでの秒数、帰るまでの秒数、つぎの ボスが 来るまでの あいだ（みじかいと、背の低い画面で ふきだしどうしが 重なる）

// 米が 半分たまったころに、画面のはしから ボスが のぞきに来て 言うこと
const PEEK = {
  hana:   'だれだ… 鼻に ひびくのは',
  kosho:  'ふん、粉が たりんようだな',
  masuku: '飛まつが とんで いますね',
  iga:    'いい度胸じゃねえか',
  akubi:  'ふぁ… まだ 起きてるの？',
  moto:   'ん… 鼻が… いや、まだか'
};
const PEEK_T = 4.6; // のぞいている秒数

// ===== 団体さま（同じ星が 旗をたてて ぞろぞろ やってくる）=====
const TOURS = {
  futsu: 'ふつう星の 社員旅行', ojou: 'おじょう星の お茶会', akachan: 'あかちゃん星の おさんぽ', oyaji: 'おやじ星の 同窓会', neko: 'ねこ星の 集会',
  robot: 'ロボ星の 工場見学', obake: 'おばけ星の 肝だめし', onpu: 'おんぷ星の 合唱団', tsurare: 'つられ星の 行列', triple: 'さんれん星の 合宿', futago: 'ふたご星の 親せき一同'
};

// ===== はてなし銀河の おまつり（レベルごとに 出やすい星が かわる）=====
const FESTS = [
  { name: 'ねこの日', sub: 'ねこ星が よんでいないのに 集まった', id: 'neko', w: 14 },
  { name: 'はなび大会', sub: 'はなび星が あちこちへ 飛んでいく', id: 'hanabi', w: 13 },
  { name: '合唱コンクール', sub: 'おんぷ星が ずらり', id: 'onpu', w: 14 },
  { name: 'おやじの つどい', sub: 'とにかく 声が 大きい', id: 'oyaji', w: 12 },
  { name: '花粉シーズン', sub: '花粉メーターが すぐ たまる', id: 'kafun', w: 9 },
  { name: 'おばけやしき', sub: '遠くの星にも うつる', id: 'obake', w: 12 },
  { name: '株主総会', sub: 'しゃちょう星の 米を ねらえ', id: 'shacho', w: 4 },
  { name: 'ふたご大集合', sub: '1人で 2回 くしゃみする', id: 'futago', w: 13 },
  { name: 'マスク週間', sub: 'みどりで はなして ふきとばせ', id: 'mask', w: 10 }
];

// ===== 銀河（ステージ）=====
const STAGES = [
  { name: 'ごはん銀河', sub: 'まずは ふつうに くしゃみ', goal: 220, time: 75, n: 14, muzu: 1, boss: 'hana', view: 'gohan',
    types: { futsu: 6, ojou: 3, akachan: 4, oyaji: 2, kafun: 1.3, shacho: 0.3 }, foes: {}, bg: ['#1b1440', '#4a2a78', '#e58aa8'] },
  { name: 'こしょう星雲', sub: '黒い粉を 吸うと ムズムズが 早まる', goal: 300, time: 75, n: 14, muzu: 1.05, boss: 'kosho', gim: 'wind', view: 'kosho',
    types: { futsu: 4, ojou: 2, akachan: 3, oyaji: 2, triple: 3, neko: 2.5, futago: 3, kafun: 1, shacho: 0.4 }, foes: { pepper: 1.5 }, bg: ['#2a1a18', '#6b4426', '#e0b060'] },
  { name: 'マスク星団', sub: 'マスクの星も みどりで はなせば うつる', goal: 420, time: 80, n: 15, muzu: 1.1, boss: 'masuku', gim: 'nose', late: true, view: 'mask',
    types: { futsu: 4, akachan: 3, oyaji: 2, triple: 2, robot: 3, mask: 5, tissue: 2.5, samugari: 2, kafun: 0.8, shacho: 0.5 }, foes: { sparrow: 9 }, bg: ['#0d2140', '#1f5a86', '#9fe0e8'] },
  { name: 'いがぐり流星帯', sub: 'トゲは くしゃみで ふきとばせ', goal: 550, time: 85, n: 16, muzu: 1.15, boss: 'iga', gim: 'meteor', view: 'kuri',
    types: { futsu: 3, akachan: 3, oyaji: 2, triple: 2, tameru: 3, hikkomu: 2.5, hanabi: 3.5, tissue: 1.5, kafun: 0.8, shacho: 0.6 }, foes: { burr: 4, sparrow: 14 }, bg: ['#1c2412', '#4c6424', '#f0a040'] },
  { name: 'ねむりの銀河', sub: 'あくびに負けるな、さいごの大くしゃみ', goal: 680, time: 90, n: 17, muzu: 1.2, boss: 'akubi', gim: 'clock', view: 'nemuri',
    types: { futsu: 3, ojou: 2, oyaji: 2, obake: 4, onpu: 3.5, tsurare: 3.5, tameru: 1.5, mask: 1.5, hanabi: 1.5, samugari: 1, kafun: 1, shacho: 0.9 }, foes: { hole: 13, burr: 9, pepper: 4 }, bg: ['#080618', '#2a1a5c', '#6b52d8'] }
];
// ===== 裏銀河（ぜんぶクリアすると 開く）=====
const URA = [
  { name: '裏ごはん銀河', sub: '大王が さいしょから 本気', goal: 420, time: 75, n: 16, muzu: 1.2, boss: 'hana', gim: 'wind', rage: true, amb: 1, view: 'gohan',
    types: { futsu: 3, akachan: 3, oyaji: 2, triple: 2, neko: 2, futago: 2, mask: 2, hanabi: 2, kafun: 1, shacho: 0.6 }, foes: { pepper: 3, sparrow: 12 }, bg: ['#26081c', '#6a1f3c', '#ff9a6b'] },
  { name: '裏いがぐり星雲', sub: '番長と 流星と いがぐりと', goal: 550, time: 80, n: 17, muzu: 1.25, boss: 'iga', gim: 'meteor', rage: true, amb: 3, view: 'kuri',
    types: { futsu: 2, akachan: 3, oyaji: 2, tameru: 2, hikkomu: 2, hanabi: 3, tissue: 2, tsurare: 2, robot: 2, kafun: 1, shacho: 0.7 }, foes: { burr: 4.5, hole: 17 }, bg: ['#0a1c1c', '#1c5a50', '#ffd060'] },
  { name: 'はじまりの銀河', sub: '宇宙で さいしょの くしゃみの場所', goal: 690, time: 90, n: 18, muzu: 1.3, boss: 'moto', gim: 'nose', amb: 4, view: 'hana',
    types: { futsu: 3, ojou: 2, akachan: 2, oyaji: 2, obake: 3, onpu: 3, tsurare: 2, triple: 2, mask: 1.5, samugari: 1.5, hanabi: 2, kafun: 1.2, shacho: 1 }, foes: { sparrow: 12, burr: 11, pepper: 5 }, bg: ['#14040c', '#5a1838', '#ffb0a0'] }
];
// 銀河ちずの ★：クリアで1つ、この秒数いないで1つ、このれんさ数で1つ
const PARS = {
  s0: [75, 10], s1: [100, 12], s2: [115, 13], s3: [130, 14], s4: [145, 15],
  u0: [115, 14], u1: [135, 16], u2: [160, 18]
};
// 銀河ごとの しかけ
const GIMS = {
  wind:   ['しかけ：こしょう風', '風が 星を かたがわへ よせてくれる'],
  nose:   ['しかけ：鼻の穴トンネル', '片方に くしゃみすると もう片方から出る'],
  meteor: ['しかけ：流星の列', '流れる星の列に うつせば 大連鎖'],
  clock:  ['しかけ：目ざまし時計', 'くしゃみを当てると 全員おきて +4秒']
};

const endGoal = lv => 250 + lv * 64; // はてなし銀河の レベルごとの 目標
const ENDLESS = { name: 'はてなし銀河', sub: '5れんさ以上で 時間がふえる', goal: endGoal(0), time: 60, n: 15, muzu: 1, boss: null, view: 'matsuri',
  types: { futsu: 4, ojou: 2, akachan: 3, oyaji: 2, triple: 2, neko: 2, robot: 2, mask: 1, tameru: 1.5, hikkomu: 1.5, obake: 1.5, onpu: 2, futago: 1.5, kafun: 1.2, hanabi: 1.5, tsurare: 1.5, samugari: 1, tissue: 1, shacho: 0.6 },
  foes: {}, bg: ['#10203a', '#3a2a78', '#40b0a8'] };

const ONESHOT = { name: 'いっぱつ勝負', sub: 'くしゃみは 3回だけ。大連鎖をねらえ', goal: 400, time: 20, n: 18, muzu: 0.95, boss: null, view: 'gohan',
  types: { futsu: 6, ojou: 3, akachan: 4, oyaji: 1.5, triple: 2, robot: 1, onpu: 1, futago: 1.5, hanabi: 1.5, tsurare: 1.2, shacho: 0.4 },
  foes: {}, bg: ['#2a0f3a', '#7a2a58', '#ffb070'] };

// ===== 具（ごほうび。重ねて入れられる）=====
const PERKS = {
  ume:    { name: 'うめぼし', col: '#e2354a', desc: '自分のくしゃみが 15% 遠くへ' },
  sake:   { name: 'しゃけ', col: '#ff8a5c', desc: '星が出す米が 25% ふえる' },
  konbu:  { name: 'こんぶ', col: '#3d5a34', desc: '星と米を 遠くからも あつめられる' },
  tarako: { name: 'たらこ', col: '#ff7d92', desc: 'ゲージの みどりの所が 長くなる' },
  tuna:   { name: 'ツナマヨ', col: '#f3e0a0', desc: '星のくしゃみが 10% 遠くへ うつる' },
  okaka:  { name: 'おかか', col: '#a8704a', desc: '制限時間が 10秒 ふえる' },
  takana: { name: 'たかな', col: '#6fae3c', desc: 'ムズムズが ゆっくりで はなしやすい' },
  ebi:    { name: 'えびてん', col: '#ffb347', desc: '5れんさ以上で ボーナス米が ふる' },
  nori:   { name: 'まきのり', col: '#22332c', desc: '銀河ごとに1回 ダメージをふせぐ' }
};

// 2つそろうと 特別な効果
const COMBOS = {
  umeoka: { name: 'うめおかか', need: ['ume', 'okaka'], desc: 'くしゃみが さらに 20% 遠くへ' },
  bento:  { name: 'のりしゃけ弁当', need: ['sake', 'nori'], desc: '米が さらに 25% ふえる' },
  shibu:  { name: 'しぶい おとな', need: ['konbu', 'takana'], desc: 'あつめる範囲が さらに 30% 広い' },
  tara:   { name: 'たらマヨ', need: ['tarako', 'tuna'], desc: '星のくしゃみが さらに 15% 遠くへ' },
  ten:    { name: 'ごうか天むす', need: ['ebi', 'nori'], desc: '花粉メーターが 1.5倍 はやい' }
};

// ===== ごほうびバッジ =====
const BADGES = {
  first:  ['はじめての一発', '星に くしゃみを うつす'],
  c5:     ['せきこみ注意', '5れんさ する'],
  c10:    ['はやりの人', '10れんさ する'],
  c15:    ['ズルズル名人', '15れんさ する'],
  c20:    ['宇宙かぜ', '20れんさ する'],
  c28:    ['もう だれも止められない', '28れんさ する'],
  perf:   ['みどりの達人', '1回の遊びで 10回 みどりで はなす'],
  sad:    ['ひっこみ思案', '1回の遊びで 3回 ひっこむ'],
  fever:  ['花粉の日', '花粉警報を おこす'],
  fever3: ['花粉と ともだち', '1回の遊びで 花粉警報を 3回'],
  boss:   ['鼻づまり かいしょう', 'ボスを 1体 スッキリさせる'],
  fast:   ['早期はっしん', 'のこり70秒以上で ボスを スッキリさせる'],
  clear:  ['宇宙ぜんぶスッキリ', '5つの銀河を クリア'],
  gym:    ['体育館に入らない', '体育館級に なる'],
  lunch:  ['宇宙の昼ごはん', 'いちばん大きい級に なる'],
  combo:  ['具の けんきゅう家', '具の くみあわせを 完成させる'],
  bowl:   ['おかわり じゆう', '1回の遊びで 飛ぶ茶わんを 4つ'],
  one40:  ['いっぱつ屋', 'いっぱつ勝負で 合計40れんさ'],
  all:    ['ぜんいん スッキリ', 'いっぱつ勝負で 1回の くしゃみを 全員に うつす'],
  zukan:  ['くしゃみ博士', '図鑑に 20しゅるい とうろく'],
  row5:   ['みどりの 流れ', 'つづけて 5回 みどりで はなす'],
  nose:   ['鼻から 鼻へ', '全銀河クリア後か はてなし銀河：鼻の穴トンネルを 1回の遊びで 6回 使う'],
  day:    ['きょうも ムズムズ', '「きょうの星空」を さいごまで 遊ぶ'],
  ura:    ['はじまりを 見た', '裏銀河を クリア'],
  ride:   ['のりくしゃみ', '連鎖が つづくあいだに 自分も くしゃみする'],
  ride3:  ['のりのり おにぎり', '1つの連鎖に 3回 のっかる'],
  odai:   ['お題ハンター', '1回の遊びで お題を 6つ クリア'],
  last:   ['ねばる鼻', '時間ぎれの あとの 1発で 時間を とりもどす'],
  far:    ['背景では なかった', '第5銀河から：' + FAR_N + 'れんさ以上で どんぶり惑星に うつす'],
  star12: ['銀河めぐり', '銀河ちずの ★を 12こ あつめる'],
  eboss:  ['とおりすがりの ハクション', 'はてなし銀河で ボスを スッキリさせる'],
  elv7:   ['はてが 見えない', 'はてなし銀河で レベル7に つく'],
  stop:   ['先に ハクション', 'ボスが 赤く光った時に くしゃみを 当てて こうげきを 止める'],
  hamo:   ['ハモる くしゃみ', 'ボスの大くしゃみに タップで ぴったり 合わせる'],
  tour:   ['団体さま ごあんない', '全銀河クリア後：団体さまを 1回の連鎖で 全員に うつす'],
  peek:   ['のぞき見 おことわり', '全銀河クリア後：のぞきに来た ボスに うつす'],
  za:     ['星座の なづけ親', '12れんさ以上の「くしゃみ座」を つくる'],
  vac:    ['そうじき いらず', '1回の大すいこみで 米を 120つぶ すいこむ'],
  tomo:   ['鼻で つながる', '10しゅるいの 星と はなともに なる（なんども くしゃみを うつす）']
};

// ===== お題（遊んでいる間に つぎつぎ出る 小さな目標）=====
// n(si) は 銀河が すすむほど むずかしくなる
const ODAI = {
  chain: { n: k => 4 + k, text: n => n + 'れんさ する' },
  perf:  { n: k => 2 + Math.floor(k / 3), text: n => 'みどりで ' + n + '回 はなす' },
  type:  { n: k => 3 + Math.floor(k / 2), text: (n, name) => name + 'を ' + n + '回 くしゃみさせる' },
  bowl:  { n: () => 1, text: () => '空とぶ茶わんに うつす' },
  ride:  { n: k => 1 + Math.floor(k / 3), text: n => '連鎖中に のりくしゃみ ' + n + '回' },
  foe:   { n: k => 2 + Math.floor(k / 3), text: n => 'じゃまものを ' + n + '回 ふきとばす' }
};

// ===== すこしずつ出てくる 要素 =====
// at: いくつめの銀河から出るか（0が さいしょ）。はじめての人が 一度に おぼえなくていいように
const FEATS = {
  mis:  { at: 1, a: 'あたらしい：お題', b: '左上の お題で 米と 時間を もらおう' },
  pol:  { at: 2, a: 'あたらしい：花粉メーター', b: '満タンで 8秒 時間が とまる' },
  ride: { at: 3, a: 'あたらしい：のりくしゃみ', b: '連鎖の とちゅうで もう1回 くしゃみ!' },
  // a が ないものは、おしらせを 出さずに はじまる（その場の 文字で 分かるため）
  vac:  { at: 1 },
  peek: { at: 5 }, // のぞき見ボス。これも 5つの銀河を クリアしたあとから（第4銀河は のりくしゃみ・いがぐり・流星で いっぱいのため）
  far:  { at: 4 },
  grp:  { at: 5 } // 団体さま。5つの銀河を クリアしたあとの おたのしみ（はてなし銀河では レベル6から）
};

// はじめて出てきた時に 1回だけ出す せつめい
const FOE_TIPS = {
  sparrow: ['宇宙すずめが きた!', '米を とられる。くしゃみで おいはらえ'],
  burr:    ['いがぐりに ちゅうい!', 'うごいて よけるか、くしゃみで とばせ'],
  hole:    ['ブラックごまが 出た!', '星と米を すいこむ。みどりで はなすと こわせる'],
  bowl:    ['空とぶ お茶わん!', 'くしゃみを うつすと 米が どっさり']
};

// はじめて会う時は、銀河の 始めから この秒数が たつまで 出さない（本編だけ）
const FOE_FIRST = { sparrow: 22, burr: 12, hole: 22 };

// ===== おにぎりの きせかえ（バッジの数で ふえる。強さは同じ）=====
const SKINS = [
  { id: 'shio', name: 'しおむすび', need: 0, wave: '#ffffff', base: ['#ffffff', '#fbf7ee', '#d9cfc4'], grain: ['255,255,255', '246,238,224'], nori: 'small', desc: 'すべての おにぎりの はじまり。' },
  { id: 'yaki', name: '焼きおにぎり', need: 8, wave: '#ffc07a', base: ['#f6cf92', '#e0a25a', '#a8622a'], grain: ['250,214,150', '222,158,88'], nori: 'none', deco: 'grill', desc: 'くしゃみが こうばしい。' },
  { id: 'sakura', name: 'さくらむすび', need: 12, wave: '#ffb6d4', base: ['#fff0f6', '#ffd3e4', '#e79ab8'], grain: ['255,240,246', '255,196,220'], nori: 'small', deco: 'petal', desc: '春の くしゃみは だいたい 花粉のせい。' },
  { id: 'kuro', name: 'のりまみれ', need: 15, wave: '#9fe0b8', base: ['#ffffff', '#fbf7ee', '#d9cfc4'], grain: ['255,255,255', '246,238,224'], nori: 'full', desc: '顔のところだけ のりを はがしてある。' },
  { id: 'tawara', name: 'たわらむすび', need: 18, wave: '#ffffff', shape: 'tawara', base: ['#ffffff', '#fbf7ee', '#d9cfc4'], grain: ['255,255,255', '240,226,190'], nori: 'band', deco: 'goma', desc: 'かどが ない。心にも ない。' },
  { id: 'omu', name: 'オムむすび', need: 21, wave: '#ffe36b', shape: 'maru', base: ['#fff3a8', '#ffd84a', '#d99a1c'], grain: ['255,238,140', '255,220,90'], nori: 'none', deco: 'ketchup', desc: 'おにぎりと名のるのに 会議が 3回ひらかれた。' },
  { id: 'kin', name: '金の おにぎり', need: 25, wave: '#ffd23d', base: ['#fffbd0', '#ffd23d', '#a86f08'], grain: ['255,246,170', '250,200,60'], nori: 'small', deco: 'shine', desc: 'かたい。食べられない。でも くしゃみは出る。' },
  { id: 'nigirazu', name: 'おにぎらず', need: 30, wave: '#b8f08a', shape: 'shikaku', base: ['#ffffff', '#fbf7ee', '#d9cfc4'], grain: ['255,255,255', '246,238,224'], nori: 'none', deco: 'sand', desc: 'にぎっていない。本人は 気にしていない ふりをしている。' },
  { id: 'ginga', name: '銀河むすび', need: 0, ura: true, wave: '#c9a8ff', base: ['#ffe9ff', '#c3a4ff', '#5a7be0'], grain: ['240,220,255', '190,200,255'], nori: 'small', deco: 'star', desc: '裏銀河を スッキリさせた あかし。中に 小さい宇宙。' }
];

// ===== おにぎりの大きさ（合計の米つぶ）=====
const RANKS = [
  [0, 'うめぼし'], [15, 'ひとくち'], [45, 'おべんとう'], [100, 'でかむすび'], [180, 'ざぶとん'], [280, '軽トラ'],
  [400, '体育館'], [540, '山'], [700, '島'], [1000, '月'], [1450, '惑星'], [2000, '太陽'], [2800, '銀河'], [3800, '宇宙の昼ごはん']
];
function rankOf(v) {
  let k = 0;
  for (let i = 0; i < RANKS.length; i++) if (v >= RANKS[i][0]) k = i;
  return k;
}

// ===== 保存 =====
const Save = (() => {
  const KEY = 'kushami015';
  const d = { best: 0, chain: 0, one: 0, stage: 0, cleared: false, ura: false, day: { k: '', s: 0 }, skin: 'shio', cmb: {}, seen: {}, bad: {}, tip: {}, tm: {}, sc: {}, us: 0, elv: 0, za: null, frn: {}, mute: false };
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (o && typeof o === 'object') {
      if (Number.isFinite(o.best)) d.best = o.best;
      if (Number.isFinite(o.chain)) d.chain = o.chain;
      if (Number.isFinite(o.one)) d.one = o.one;
      if (Number.isFinite(o.stage)) d.stage = Math.max(0, Math.min(STAGES.length - 1, Math.floor(o.stage)));
      d.cleared = !!o.cleared;
      d.mute = !!o.mute;
      d.ura = !!o.ura;
      if (SKINS.some(s => s.id === o.skin)) d.skin = o.skin;
      if (o.day && typeof o.day.k === 'string' && Number.isFinite(o.day.s)) d.day = { k: o.day.k, s: o.day.s };
      if (o.cmb && typeof o.cmb === 'object') d.cmb = o.cmb;
      if (o.seen && typeof o.seen === 'object') d.seen = o.seen;
      if (o.bad && typeof o.bad === 'object') d.bad = o.bad;
      if (o.tip && typeof o.tip === 'object') d.tip = o.tip;
      if (o.tm && typeof o.tm === 'object') for (const k in o.tm) if (Number.isFinite(o.tm[k])) d.tm[k] = o.tm[k]; // 銀河ごとの 最短の秒数
      if (o.sc && typeof o.sc === 'object') for (const k in o.sc) if (Number.isFinite(o.sc[k])) d.sc[k] = o.sc[k]; // 銀河ごとの 最大れんさ
      if (o.frn && typeof o.frn === 'object') for (const k in TYPES) if (Number.isFinite(o.frn[k])) d.frn[k] = o.frn[k]; // 星ごとの くしゃみの回数
      if (Number.isFinite(o.us)) d.us = Math.max(0, Math.min(URA.length - 1, Math.floor(o.us)));
      if (Number.isFinite(o.elv)) d.elv = o.elv;
      d.za = o.za || null; // いちばん大きい くしゃみ座（中身は game.js で checkZa に通す）
    }
  } catch (e) { /* 保存が使えなくても遊べる */ }
  return {
    d,
    write() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* 無視 */ } }
  };
})();
