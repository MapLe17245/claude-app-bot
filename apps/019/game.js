/* 屋上ブラックホール園芸部 ゲーム本体 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const wrap = $('wrap'), cv = $('cv'), g = cv.getContext('2d');
  const PI = Math.PI, TAU = PI * 2, W = 390, INK = '#33203d';
  const FONT = '"Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo",sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const wrapA = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // ===== 画面サイズ =====
  let H = 700, S = 1, RY = 572, HX = 195, HY = 280, R0 = 118, TB = 500, mode = 'title', dprMax = 2.5; // TB はタイトルの説明の枠の上端
  // 部長の位置と軌道の大きさ。タイトルでは、題字と説明の枠のあいだに収める
  function layout() {
    RY = H - 128;
    if (mode === 'title') {
      if (!$('title').classList.contains('on')) return; // 図鑑を開いているあいだは動かさない
      const k = H / Math.max(1, window.innerHeight);
      let a = $('title').querySelector('h1').getBoundingClientRect().bottom * k;
      let b = $('title').querySelector('.bot').getBoundingClientRect().top * k;
      if (!(b - a > 130)) { a = 140; b = H - 270; }
      TB = b;
      HY = (a + b) / 2;
      R0 = clamp((b - a) / 2 - 30, 46, 122);
      return;
    }
    HY = 76 + (RY - 76) * 0.42;
    R0 = Math.min(122, (RY - 76) * 0.28);
  }
  let seenW = 0, seenH = 0; // 最後に合わせた窓の大きさ
  function resize() {
    seenW = window.innerWidth; seenH = window.innerHeight;
    const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight);
    const cw = Math.min(vw, vh * 0.64), dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    wrap.style.width = cw + 'px';
    wrap.style.height = vh + 'px';
    wrap.style.fontSize = (cw / 39) + 'px';
    cv.width = Math.max(1, Math.round(cw * dpr)); cv.height = Math.max(1, Math.round(vh * dpr));
    S = cv.width / W; H = cv.height / S;
    layout();
  }
  window.addEventListener('resize', resize);
  resize();

  // ===== 保存 =====
  const KEY = 'okujo-bh-019';
  const save = { best: 0, day: 0, mute: false, zukan: {}, total: 0, ach: {}, star: {}, daily: { k: 0, best: 0 }, run: { last: 0, n: 0 }, tip: {}, db: {}, mem: {}, let: {}, satN: 0, yr: 0 }; // yr はこれまでに進めた年の合計、satN は土曜日に届けた件数の最高、 mem はお客さんが前に受けとった品、let は読んだ手紙
  const CHECK = (/^#check-([a-z]+)$/.exec(window.location.hash) || [])[1] || ''; // 画面の確認用（checkScene）。このときは記録を読まず、残さない
  try {
    const d = JSON.parse(CHECK ? '{}' : localStorage.getItem(KEY) || '{}');
    if (d && typeof d === 'object') {
      save.best = Number(d.best) || 0;
      save.day = clamp(Math.floor(Number(d.day) || 0), 0, 5);
      save.mute = !!d.mute;
      if (d.zukan && typeof d.zukan === 'object') save.zukan = d.zukan;
      if (d.ach && typeof d.ach === 'object') save.ach = d.ach;
      if (d.tip && typeof d.tip === 'object') save.tip = d.tip; // 一度見た説明
      if (d.mem && typeof d.mem === 'object') save.mem = d.mem;
      if (d.let && typeof d.let === 'object') save.let = d.let;
      if (d.star && typeof d.star === 'object') for (let i = 0; i < 5; i++) save.star[i] = clamp(Math.floor(Number(d.star[i]) || 0), 0, 3);
      if (d.db && typeof d.db === 'object') for (let i = 0; i < 5; i++) save.db[i] = Math.max(0, Number(d.db[i]) || 0); // 曜日ごとの最高点
      if (d.daily && typeof d.daily === 'object') save.daily = { k: Number(d.daily.k) || 0, best: Number(d.daily.best) || 0 };
      if (d.run && typeof d.run === 'object') save.run = { last: Number(d.run.last) || 0, n: Number(d.run.n) || 0 };
      save.total = Math.max(0, Math.floor(Number(d.total) || 0));
      save.satN = Math.max(0, Math.floor(Number(d.satN) || 0));
      save.yr = Math.max(0, Number(d.yr) || 0);
    }
  } catch (e) { /* 保存が使えなくても遊べる */ }
  const store = () => { if (CHECK) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 無視 */ } };

  // ===== 曜日 =====
  const DAYS = [
    { n: '月曜日', sub: '花を届けよう', quota: 5, slots: [2, 0], types: ['flower'], max: 3, pat: 40, seq: [1, 2, 3, 1], sky: ['#4f86d9', '#a5d3f5', '#ffe9c4'], city: '#7ba4d4' },
    { n: '火曜日', sub: '品物が3種類。札を押して選ぼう', quota: 7, slots: [2, 1, 0], types: ['flower', 'egg', 'milk'], intro: [['egg', 2], ['milk', 1], ['flower', 3]], max: 3, pat: 42, sky: ['#e8627c', '#ffa573', '#ffe3a0'], city: '#b85b7e' },
    { n: '水曜日', sub: '雨と風で、軌道が曲がる', quota: 7, slots: [2, 1, 0], types: ['banana', 'snow', 'egg'], max: 4, pat: 37, wind: 1, kinds: ['rush', 'two'], bag: 1, bagFrom: 2, sky: ['#3f5674', '#7391a8', '#b9cdd0'], city: '#4a6580' },
    { n: '木曜日', sub: 'ときどき逆回転する', quota: 8, slots: [2, 1, 0], types: ['paper', 'stone', 'ramen'], max: 4, pat: 33, flip: 1, kinds: ['quiz', 'rush'], orb: 1, orbFrom: 2, sky: ['#4b3a92', '#a55bb5', '#ffb0a8'], city: '#6c4299' },
    { n: '金曜日', sub: 'カラスが横取り。石とネコは強い', quota: 8, slots: [2, 1, 0], types: ['cat', 'pig', 'paper', 'stone'], max: 4, pat: 31, crow: 1, kinds: ['walk', 'mood', 'two'], boss: 1, sky: ['#171f4d', '#3d3f86', '#a2628f'], city: '#262a5c' },
    { n: '土曜日', sub: '居残り。どこまで続く？', quota: Infinity, slots: [2, 1, 0], types: window.ITEM_KEYS, max: 4, pat: 34, sky: ['#120a2c', '#43206b', '#c24a86'], city: '#2a1549' }
  ];
  // しかけは1日に2つまで。火＝ゲージ、水＝風と部費袋、木＝逆回転と時のしずく、金＝カラスと視察。土曜日は時間ごとに入れかわる（SAT と applySat）
  // fin は、その曜日のさいごの注文（花じいさん、恐竜、虹、国宝）
  DAYS.forEach((d, i) => { d.fin = ['flower', 'egg', 'snow', 'paper'][i]; d.night = i >= 3; });
  // 空の太陽と月 [横, 高さの割合, 大きさ, 色, 欠けぐあい]。水曜日は雨なので出ない
  [[346, 0.21, 19, '#fff3b0', 0], [54, 0.6, 30, '#ffe0a0', 0], null, [340, 0.24, 17, '#fff0cc', 0.75], [340, 0.22, 21, '#fff6d0', 0.45], [52, 0.24, 25, '#ffe0f0', 0]].forEach((s, i) => { DAYS[i].sun = s; });
  // 土曜日は10件ごとに夜がふける
  // on は、その時間に出るしかけ（いちどに全部は出さない）。kinds は変なお客さん、tune は流す曲の番号
  const SAT = [
    { sky: DAYS[5].sky, city: DAYS[5].city, on: ['wind', 'bag'], kinds: ['rush', 'two'], tune: 5 },
    { n: '真夜中', sub: '時のしずくと、さかさ時計の時間', on: ['orb', 'clock'], kinds: ['quiz'], tune: 3, sky: ['#04060f', '#141d4f', '#2f4b8f'], city: '#0b1130' },
    { n: '丑三つ時', sub: 'カラスも夜ふかし。石とネコを', on: ['crow', 'bag'], kinds: ['walk'], tune: 4, sky: ['#061a1c', '#0d4a4a', '#5fae7f'], city: '#07292b' },
    { n: '夜明け', sub: '部長が寝ぼけて、逆回転する', on: ['flip', 'orb'], kinds: ['mood'], tune: 2, sky: ['#3b3f8f', '#f08a7a', '#ffe08a'], city: '#6b4a86' },
    { n: '日曜日の朝', sub: '休みのはずでは？ 風は強め', on: ['wind', 'orb'], kinds: ['two', 'walk'], tune: 0, night: false, sky: ['#4a9be0', '#a9dcf7', '#fff0c9'], city: '#7fb0d6' },
    { n: '日曜日の夕方', sub: 'カラスが鳴くけど、帰らない', on: ['crow', 'flip'], kinds: ['rush', 'quiz'], tune: 1, night: false, sky: ['#7a3f7d', '#f0735c', '#ffd98a'], city: '#8a4468' },
    { n: '来週の夜', sub: 'しかけ全部盛り。部長は絶好調', on: ['wind', 'bag', 'orb', 'clock', 'crow', 'flip'], kinds: ['walk', 'quiz', 'two', 'rush', 'mood'], tune: 5, sky: ['#1a0b3a', '#5b2a8c', '#ff7fb0'], city: '#2c1250' }
  ];
  const satLook = () => SAT[Math.min(G.wave, SAT.length - 1)];
  // 月〜金は、届けるほど日が進む。クリアすると [空, 町] がこの色になる（月火=日ぐれ、水=雨あがり、木=夜、金=夜明け）
  const DUSK = [
    [['#6a4fa3', '#f58a6b', '#ffd78f'], '#8a6a9c'],
    [['#3f2f7f', '#b0569a', '#ffb08a'], '#6a3f7c'],
    [['#4a86c9', '#a9d3ea', '#ffe9c0'], '#6f97bd'],
    [['#141a45', '#4a3a8c', '#b06aa5'], '#2f2a66'],
    [['#4a6fc4', '#f5a58f', '#ffe6a0'], '#7a5f95']
  ];
  const SUN_DOWN = [0.36, 0.3, 0, 0, 0.35]; // 太陽と月が沈む深さ（高さの割合）
  let rainX = 0; // 雨が風で流された横の長さ。毎回足していく（T に風の強さを掛けると、風が変わるたびに雨が左右へ飛びちる）
  let dusk = 0, pull = 0; // dusk=日の進みぐあい、pull=町が部長に引っぱられる強さ（食べすぎの割合）
  const mixC = (a, b, k) => {
    const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), u = p(a), v = p(b);
    return 'rgb(' + u.map((n, i) => Math.round(n + (v[i] - n) * k)).join(',') + ')';
  };
  // いまの空と町の色
  function lookNow(k) {
    const d = G.day === 5 ? satLook() : cfg(), q = DUSK[G.day];
    if (!q || k < 0.01) return d;
    return { sky: d.sky.map((c, i) => mixC(c, q[0][i], k)), city: mixC(d.city, q[1], k), night: d.night };
  }
  function updateLook(dt) {
    const quota = cfg().quota;
    if (mode === 'clear') dusk += (1 - dusk) * Math.min(1, dt * 2);
    else if (mode === 'play') dusk += ((quota > 0 && quota < Infinity ? 0.45 * Math.min(1, G.served / quota) : 0) - dusk) * Math.min(1, dt * 1.4);
    pull += (Math.min(1, G.fat / fatMax()) - pull) * Math.min(1, dt * 3);
    // 食べすぎが進むと、町のものが少しずつ吸われていく
    if (mode === 'play' && pull > 0.3 && Math.random() < dt * pull * 7) burst(rnd(0, W), RY - rnd(10, 90), 1, ['#d8d2ea', '#8be07a', '#ffe9a8'], 20, { suck: 1, d: 1.6 });
  }
  const tune = () => G.day === 5 ? satLook().tune : G.day;
  // 土曜日のしかけを、いまの時間のものに入れかえる
  function applySat() {
    const d = DAYS[5], w = satLook();
    for (const k of ['wind', 'bag', 'orb', 'clock', 'crow', 'flip']) d[k] = w.on.includes(k) ? 1 : 0;
    d.kinds = w.kinds;
    if (!d.wind) G.wind = G.windTo = 0;
    if (!d.bag) G.bag = null;
    if (!d.crow) G.crow = null;
    if (!d.orb || !d.clock && G.orb && G.orb.k === 'clock') G.orb = null;
    // 逆回転のない時間へ進んだら、左右を元にもどす（わけも言わずに、裏返ったまま10件続かないように）。買い出しのうしろで変わる
    if (!d.flip) { G.flipReq = false; G.sinceFlip = 0; G.flipT = 0; G.dir = G.m = 1; }
    if (G.wish && !G.wish.done && !wishCan(G.wish.k)) newWish(3); // もうかなえられないお願いは、別のに変える
  }
  // 日替わりの「今日のお題」（90秒）
  const DAILY = [
    { title: '全員いそぎの日', sub: 'みんな急ぎ。そのぶん1.5倍', mod: { all: 'rush', pat: 54, mk: 1.4 } },
    { title: '暴風の日', sub: '風が強い。点線を信じよう', mod: { wind: 1, gale: 1.4 } },
    { title: 'お年寄りの日', sub: '3周と4周の注文だけ', mod: { min: 3 } },
    { title: 'あべこべの日', sub: '1件ごとに逆回転する', mod: { flip: 1, flipN: 1 } },
    { title: 'なぞなぞの日', sub: 'だれも周回数を覚えていない', mod: { all: 'quiz', pat: 42, mk: 1.2 } },
    { title: 'カラス集会の日', sub: '石とネコで追いはらえ', mod: { crow: 1, crowK: 0.35, need: ['stone', 'cat'] } },
    { title: '部長満腹の日', sub: 'もう太っている。5コンボでやせる', mod: { fat: 3 } },
    { title: '超重力の日', sub: 'ゲージが2倍たまりやすい', mod: { fevK: 2, mk: 1.3 } },
    { title: '気まぐれの日', sub: 'みんな注文を変える。1.5倍', mod: { all: 'mood', pat: 46, mk: 1.4 } },
    { title: 'まとめ買いの日', sub: 'ひとり2個ずつ持って帰る', mod: { all: 'two', pat: 46 } },
    { title: 'お散歩の日', sub: 'お客さんがじっとしていない', mod: { all: 'walk' } },
    { title: '朝つゆの日', sub: '軌道の上に、すぐ何か出る', mod: { orbK: 0.25, mk: 1.2 } }
  ];
  // お題のメダル
  const MEDAL0 = [[1500, '銅', '#ffb27a'], [3000, '銀', '#e6ecf5'], [5000, '金', '#ffe14d']];
  let MEDAL = MEDAL0; // 稼ぎやすいお題の日（mk）は、点数を上げる
  const medalN = s => MEDAL.filter(q => s >= q[0]).length;
  // 視察の種類（金曜日は1つめ、土曜日はどれか）
  const BOSS = [
    { a: '抜き打ち視察！', b: '注文3つを、時間内に届けよう', pat: 26, q: d => [newOrder(d), newOrder(d), newOrder(d)] },
    { a: '成長記録の提出！', b: '同じ品を、1周・2周・3周の順に', pat: 26, q: d => { const type = pick(d.types); return [1, 2, 3].map(stage => ({ type, stage })); } },
    { a: '年代物の鑑定！', b: '4周の品を、2つ届けよう', pat: 28, q: d => { const type = pick(d.types), o = d.types.filter(t => t !== type); return [{ type, stage: 4 }, { type: pick(o.length ? o : d.types), stage: 4 }]; } }
  ];
  function setupDaily() {
    const n = new Date(), k = n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate();
    const num = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
    const rule = DAILY[num % DAILY.length], look = DAYS[(num * 3) % 5];
    const types = (rule.mod.need || []).slice(), keys = window.ITEM_KEYS.filter(q => !types.includes(q));
    MEDAL = MEDAL0.map(q => [Math.round(q[0] * (rule.mod.mk || 1) / 100) * 100, q[1], q[2]]);
    let s = k;
    while (types.length < 3) { s = (s * 16807) % 2147483647; types.push(keys.splice(s % keys.length, 1)[0]); }
    // お題と関係ないしかけは、曜日を進めて出会ってから混ぜる（はじめての人に、まとめて出さない）
    const seen = save.day;
    DAYS[6] = Object.assign({ n: '今日のお題', title: rule.title, sub: rule.sub, quota: Infinity, slots: [2, 1, 0], types, max: 4, pat: 36, kinds: seen >= 2 ? ['two', 'rush'] : null, bag: seen >= 2, orb: seen >= 3 || !!rule.mod.orbK, clock: seen >= 5, time: 90, key: k, num, sun: look.sun, night: look.night, sky: look.sky, city: look.city }, rule.mod);
  }
  setupDaily();
  // その曜日の目的を一言で（タイトルのボタンと、始まりの見出しに出す）
  const goalText = d => d.time ? d.time + '秒で、たくさん届けよう' : d.quota === Infinity ? (save.satN > 0 ? '最高は' + save.satN + '件。こえられる？' : '食べすぎ満タンまで、何件届く？') : d.quota + (d.boss ? '件と、最後の視察でクリア' : '件届けたらクリア');
  const BANNER = 2.4;
  const SLOT =[130, 225, 320], PX = 38;
  const FEV_MAX = 8, FEV_T = 12;
  // 変なお客さん
  const KIND = {
    rush: { tag: '急ぎ 1.5倍', c: '#e5384f', hi: '急いでます！' },
    two: { tag: '', c: '#3b86d1', hi: '2つほしいの' },
    quiz: { tag: 'なぞ 1.5倍', c: '#8b6be0', hi: '何周だっけ…' },
    walk: { tag: 'うろうろ', c: '#ef7b2e', hi: 'じっとできない' },
    mood: { tag: '気まぐれ', c: '#2f9d8a', hi: 'うーん、どれにしよ' },
    fin: { tag: 'さいごの注文', c: '#c9591a', hi: '' },
    boss: { tag: '', c: '#33203d', hi: '抜き打ちです' }
  };
  // はじめて会ったときだけ出す説明
  const KIND_TIP = {
    rush: ['急ぎのお客さん', '待ってくれる時間が短い。得点1.5倍'],
    two: ['2つほしいお客さん', '1つ届けると、次の注文に変わる'],
    quiz: ['なぞの注文', '周回数を忘れた人。名前がヒント'],
    walk: ['うろうろするお客さん', '左右に動く。品物が飛んでくると止まる'],
    mood: ['気まぐれなお客さん', '札がふるえたら、周回数が変わる']
  };
  const CHAT = ['雲って、おいしい？', '時計は苦手なんだ', 'ここ、いい屋上だね', '5分前は、来月だった', '光もたまに食べる', 'きのう、あしたを見た', '重いって言わないで', '部費で星を買いたい'];
  const RANKS = [[0, '入部したて'], [1500, '水やり係'], [4000, 'まわし上手'], [8000, '時短の達人'], [14000, '屋上の主'], [22000, '時間の庭師'], [35000, '部長の右腕']];

  const UPS = [
    { id: 'pat', k: '椅', c: '#c98b4e', n: '折りたたみベンチ', d: 'お客さんが25％長く待ってくれる', max: 3 },
    { id: 'slow', k: '栞', c: '#8b6be0', n: '時のしおり', d: 'ねらう場所で、もっとゆっくり回る', max: 2 },
    { id: 'fast', k: '速', c: '#ef7b2e', n: 'せっかちモーター', d: 'ねらう場所以外は速く回って時短', max: 2 },
    { id: 'belly', k: '薬', c: '#4fae62', n: '部長の胃ぐすり', d: '食べすぎが2へって、限界が1ふえる', max: 2 },
    { id: 'bull', k: '的', c: '#e5506d', n: 'まんなかシール', d: '「どまんなか」の判定が広くなる', max: 2 },
    { id: 'score', k: '費', c: '#3b86d1', n: '部費アップ', d: 'もらえるスコアが1.3倍', max: 3 },
    { id: 'rope', k: '綱', c: '#a8743c', n: '命づな', d: '食べられそうな品を引きもどす。1日1回', max: 2 },
    { id: 'grav', k: '重', c: '#d2479a', n: '重力のたね', d: '超重力タイムが4秒のびる', max: 2 },
    { id: 'net', k: '網', c: '#2f9d8a', n: '虫とりあみ', d: 'お客さんが、少し遠くても受けとる', max: 2 },
    { id: 'dew', k: '露', c: '#38a9c9', n: '朝つゆの小びん', d: '時のしずくが早く出て、得点も2倍', max: 1 }
  ];

  // 部長のお願い（土曜日と、一度クリアした火〜金曜日を遊ぶとき）。かなえると、次の買い出しで1つ多く選べる。土曜日は、かなえるたびに次のお願いが来る
  // [右上に出す短い名前, 部長のせりふ]
  const WISH = {
    quick: ['緑のうちに', n => '棒が緑のうちに、' + n + '件届けて'],
    combo: ['コンボ', n => n + 'コンボ、見たいな'],
    bull: ['どまんなか', n => 'どまんなかに、' + n + '回届けて'],
    lob: ['山なり', n => '山なりを、' + n + '回見せて'],
    bag: ['部費袋', n => '飛んでる部費袋、' + n + 'つとって'],
    star: ['時のしずく', n => '時のしずく、' + n + 'つとって'],
    old: ['4周の品', n => '4周の品を、' + n + '件見たいな'],
    fever: ['超重力', () => '超重力、出してみたいな']
  };
  const WISHES = [null, [['quick', 3], ['combo', 3], ['bull', 1]], [['combo', 4], ['bag', 1], ['bull', 2], ['lob', 1]], [['lob', 2], ['star', 2], ['quick', 4], ['combo', 5]], [['combo', 5], ['lob', 2], ['quick', 4], ['bull', 3]],
    [['combo', 5], ['bull', 2], ['lob', 2], ['quick', 4], ['bag', 1], ['star', 1], ['old', 2], ['fever', 1]]];

  // 月〜金の星（最大15）を集めると、部長の身だしなみが増える
  const WEAR = [[5, '丸めがね'], [10, 'リボン'], [15, '王冠']];
  const starSum = () => [0, 1, 2, 3, 4].reduce((n, i) => n + (save.star[i] || 0), 0);

  // ===== ゲームの状態 =====
  let T = 0, snap = null;
  const G = {
    day: 0, score: 0, combo: 0, maxCombo: 0, served: 0, perfect: 0, fat: 0, up: {},
    cust: [null, null, null], spawnT: [0, 0, 0], item: null, fly: [], hand: 'flower', cool: 0,
    dir: 1, m: 1, flipT: 0, flipReq: false, sinceFlip: 0, wind: 0, windTo: 0, windT: 0,
    crow: null, crowT: 5, garden: [], litter: [], down: false, queued: false,
    endT: 0, bannerT: 0, banD: BANNER, seqI: 0, spawned: 0, eatT: 0, sayT: 0, say: '', tipT: 0, showScore: 0,
    fev: 0, fevT: 0, fevMax: FEV_T, stop: 0, bag: null, bagT: 6, rope: 0, ate: 0, ship: [], chatT: 10,
    bossDue: false, bossOn: false, bossDone: false, nextBoss: 12, picks: 1, news: [],
    joyT: 0, medal: 0, orb: null, orbT: 6, left: 0, midT: 0, wave: 0, nextShop: 10, stars: [], rateN: 0,
    meterT: 0, handT: 0, cardT: 0, trial: false, eatN: 0, leaveN: 0, mehN: 0, lastT: '', latchN: 0, newZ: 0, tapQ: 0,
    wow: null, wowSeen: {}, duoSeen: {}, wowS: '', missRow: 0, starLag: 0, wish: null, wishN: 0, wishT: 0, wishK: '',
    later: [], newList: [], tipGap: 0, bullN: 0, bullRow: 0, bullTop: 0, sayKey: false, sayA: 1,
    sec: 0, secDay: 0, // ほんとうに遊んでいた秒数（この回・この日）
    guests: [], guestSaid: false, // クリアの場面にもどってきたお客さん
    mouthN: 0, // 離すのが早くて、部長の口へ落ちた数
    thirdT: 0, // はじめての曜日で、3人目のお客さんに待ってもらった秒数
    chose: '', // 札や左右キーで、自分で選んだ品（投げるまで覚えておく）
    yr: 0, yrDay: 0, sayX: 0 // 進めた年（この回・この日）、クリアの吹き出しの横位置
  };
  let toasts = [], alertMsg = null, shopT = 0, zTab = 0, zPage = 0, zSel = null, pid = null, byKey = false;
  const tipQ = [];
  // タイトルのお手本：注文の周回数まで回して、離して、届けるまでを自動でくり返す [品物, 周回数, お客さん]
  const DEMO = [['flower', 3, 0], ['paper', 4, 2], ['egg', 2, 4], ['stone', 4, 5], ['cat', 3, 1], ['milk', 4, 3], ['banana', 3, 4], ['ramen', 4, 0], ['snow', 2, 5], ['pig', 4, 2]];
  const demo = { type: 'flower', want: 3, skin: 0, a: PI + TAU * 1.6, stage: 2, idx: 0, x: 0, y: 0, fly: null, hold: 0, slowK: 0.35, trail: [], r: 0, hx: W - 24 }; // 開いてすぐ変身が見えるように、2周めから
  const fx = { p: [], pops: [], shake: 0, flash: 0, rings: [], punch: 0, px: 195, py: 500 };
  const failN = {}; // 曜日ごとの、続けて失敗した回数
  const cfg = () => DAYS[G.day];
  const up = id => G.up[id] || 0;
  const orbK = () => (cfg().orbK || 1) * (up('dew') ? 0.5 : 1); // 小さいほど、軌道の上の物が早く出る
  const fatMax = () => 5 + up('belly');
  const bullW = () => 13 * (1 + 0.6 * up('bull')); // 「どまんなか」になる幅
  const hr = () => 29 + Math.min(G.fat, 6) * 4.5;
  const X = x => HX + (x - HX) * G.m;
  // お客さんの立ち位置（うろうろする人は動く）
  const cx = i => { const c = G.cust[i]; return X(SLOT[i] + (c && c.kind === 'walk' ? Math.sin(c.wt * 1.1) * 26 : 0)); };
  const active = c => !!c && (c.state === 'wait' || c.state === 'in');
  const due = c => c.due > T; // もう品物がそのお客さんへ向かって飛んでいる
  // いま回している品物が、ちょうど注文どおりの周になっている人（札もお客さんもはずむ）
  const ripe = c => !!G.item && G.item.mode === 'orbit' && c.type === G.item.type && c.kind !== 'quiz' && c.stage === G.item.stage && !due(c);
  // 注文どおりの周でも、届く所（金色の帯と、山なりの印）をもう通りすぎた人。次の合図は、ほかの注文へゆずる
  function spent(c) {
    const o = G.item;
    if (!o || o.mode !== 'orbit' || zoneC.o !== o || zoneC.st !== o.stage) return false;
    if (c.type !== o.type || c.stage !== o.stage || c.kind === 'quiz') return false;
    if (stillOk(o)) return false; // 金色が消えた直後は、まだ間に合う
    const i = G.cust.indexOf(c), z0 = zoneC.list.find(z => z.i === i && z.left === 0);
    // 帯があれば、その終わりで決める（部長に近い周では、帯が右の真横より手前で終わることがある）。帯がないとき（強い風など）は、真横をすぎるまで待つ
    if (o.a <= (z0 ? z0.a1 + 0.05 : TAU * (o.stage + (o.off || 0)))) return false;
    return !zoneC.lob.some(z => z.i === i && o.a <= z.a1 + 0.02);
  }
  const calling = c => ripe(c) && !spent(c); // いま、はずんで呼んでいる人
  // 金色が消えた直後の、まだ間に合う時間。離したときの判定（release）と、札・数字・案内（spent）で同じものを使う
  const stillOk = o => !!o.gold && o.goldS === o.stage && T - o.goldT < (G.day === 0 ? 0.3 : 0.17);
  // いま離せば届くか（猶予もふくむ）。品物の金色の光と「いま！離して」は、これを使う。「なぞ」の注文では答えを教えない
  const goNow = o => stillOk(o) && !o.goldQ;
  // いまねらう注文の周回数（なければ0）。品物の横の数字と、下の案内と、「まだ早い！」は、かならずこれを使う
  function goalOf(o) {
    const n = waiting().filter(c => c.type === o.type && c.kind !== 'quiz' && c.stage >= o.stage && !spent(c)).map(c => c.stage);
    return n.length ? Math.min(...n) : 0;
  }
  // 曲の盛り上がり。コンボのほか、月〜金の最後の1件（金曜日は視察）でも太鼓が入る
  const heatNow = () => window.Snd.heat(Math.max(G.combo, G.day < 5 && G.served >= cfg().quota - 1 ? 6 : 0));
  const landY = () => RY - 38;
  const handY = () => RY - 86; // 部員が品物をかかげる高さ（ぼうしの上）
  const maxLaps = () => 5.2 - Math.min(G.fat, 6) * 0.09;

  // ===== 演出 =====
  // 動きをへらす設定の人には、ゆれと光をひかえめに
  const calm = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  // スマホの小さな振動（音を消しているときと、対応していない機種では何もしない）
  function buzz(p) {
    try { if (!save.mute && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p); } catch (e) { /* 無視 */ }
  }
  function burst(x, y, n, cols, sp, o) {
    o = o || {};
    for (let i = 0; i < n && fx.p.length < 280; i++) {
      const a = rnd(0, TAU), v = rnd(0.25, 1) * sp;
      fx.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), r: rnd(2, o.r || 5), c: pick(cols), t: 0, d: rnd(0.5, o.d || 1.1), g: o.g === undefined ? 260 : o.g, k: o.k || 0, rot: rnd(0, TAU), suck: o.suck || 0 });
    }
  }
  function pop(txt, x, y, size, col, d) {
    if (fx.pops.length > 12) fx.pops.shift();
    const p = { txt, x, y, size, col: col || '#fff', t: 0, d: d || 0.95 };
    fx.pops.push(p);
    return p;
  }
  // お客さんの頭の上に出る文字。操作の案内と重なるあいだは、案内のほうを部長の下へよける（gk が 1 でよけきった所）
  let gk = 0;
  const popC = (...a) => { pop(...a).cus = true; };
  const guideNow = () => lerp(guideY(), HY + hr() + 40, gk);
  // 案内のよけた先に「5コンボ！」や「ごっくん」が出ているか。そのあいだ、案内は消えて待つ
  function guideBusy() {
    const y = alertMsg ? HY + hr() + 40 : guideNow();
    return fx.pops.some(p => {
      if (p.bub || p.hint || p.cus || p.top || p.t > p.d * 0.85 || Math.abs(p.x - HX) > 110) return false;
      return Math.abs(p.y - p.t / p.d * (p.rise || 24) - y) < p.size * 0.6 + 14;
    });
  }
  // 部員の上に出す文字（「タマゴにする」など）。「○コンボで途切れた」や、となりのお客さんの得点があれば、その上に出す
  function popHand(s, size, col, d) {
    const half = p => (p.bub ? 6.5 * p.txt.length + 9 : p.size * p.txt.length / 2 + 6);
    const mid = p => clamp(p.x, half(p), Math.max(half(p), W - half(p)));
    fx.pops = fx.pops.filter(p => !p.hand); // 前の「○○にする」とは入れかえる
    const me = { txt: s, x: X(PX) + 30 * G.m, size };
    let y = RY - 118;
    for (let k = 0; k < 5; k++) {
      let to = y;
      for (const p of fx.pops) {
        if (p.hint || p.top || p.t < 0) continue;
        const at = p.y - p.t / p.d * (p.bub ? 0 : 24), gap = (p.bub ? 15 : p.size * 0.65) + size * 0.65;
        if (Math.abs(at - y) < gap && Math.abs(mid(p) - mid(me)) < half(p) + half(me)) to = Math.min(to, at - gap);
      }
      if (to >= y) break;
      y = to - 1;
    }
    pop(s, me.x, y, size, col, d).hand = true;
  }
  // お客さんのひとことの高さ。視察の人は大きい（ぼうしの上が足もとから90）ので、顔とぼうしにかからない所まで上げる
  const headY = c => RY - (c.kind === 'boss' ? 110 : 84);
  function talk(txt, x, y, d) {
    // 前のひとことと重なるときは、古いほうを消す
    const bw = s => s.length * 13 + 18, bx = (s, v) => clamp(v, bw(s) / 2 + 6, W - bw(s) / 2 - 6);
    fx.pops = fx.pops.filter(p => !(p.bub && Math.abs(p.y - y) < 27 && Math.abs(bx(p.txt, p.x) - bx(txt, x)) < (bw(p.txt) + bw(txt)) / 2));
    if (fx.pops.length > 12) fx.pops.shift();
    fx.pops.push({ txt, x, y, size: 13, bub: true, t: 0, d: d || 1.6 });
    liftPops();
  }
  // お客さんの上の文字（得点や「あと2周」）が、吹き出しに隠れないように、吹き出しの上へよける
  function liftPops() {
    const half = p => p.size * p.txt.length / 2 + 6, mid = p => clamp(p.x, half(p), Math.max(half(p), W - half(p))), at = p => p.y - p.t / p.d * 24;
    for (const b of fx.pops) {
      if (!b.bub) continue;
      const bw = b.txt.length * 6.5 + 9, bx = clamp(b.x, bw + 6, W - bw - 6), top = b.y - 21;
      const near = fx.pops.filter(p => p.cus && Math.abs(mid(p) - bx) < half(p) + bw);
      let up = 0;
      for (const p of near) {
        const h = p.size * 0.6, low = at(p) + h;
        if (low > top && p.y - 24 - h < b.y + 13) up = Math.max(up, low - top);
      }
      for (const p of near) p.y -= up;
    }
    // よけた先で「○コンボで途切れた」に重なるなら、次にどうすればいいかのほうを残す
    fx.pops = fx.pops.filter(q => !(q.brk && fx.pops.some(p => p.cus && Math.abs(at(p) - at(q)) < 18 && Math.abs(mid(p) - mid(q)) < half(p) + half(q))));
  }
  // 帯が出ているあいだ、得点などの文字を帯の上へ逃がす。帯は alertY() の上下33。文字はこのあと24のぼるので、そのぶんも見る
  function clearBar() {
    if (!alertMsg) return;
    const top = alertY() - 37, low = alertY() + 37, at = p => p.y - p.t / p.d * 24, half = p => p.size * 0.65;
    const hit = fx.pops.filter(p => !p.bub && !p.hint && !p.top && at(p) + half(p) > top && p.y - 24 - half(p) < low);
    if (!hit.length) return;
    const up = Math.max(...hit.map(p => at(p) + half(p))) - top + 1;
    for (const p of fx.pops) {
      const near = p.cus && at(p) < low && at(p) + half(p) > top - 30; // すぐ上にある文字も、間をたもっていっしょに上げる
      if (near || hit.includes(p)) p.y -= up;
    }
  }
  // 部長のひとこと。key は大事な案内：品物が回っているあいだは時間を止めて待ち、ほかのひとことに消されない
  function say(txt, d, key) {
    if (mode === 'play' && G.sayKey && G.sayT > 0 && !key) return;
    G.say = txt; G.sayT = d || 2; G.sayKey = !!key; G.sayX = 0;
  }
  // 吹き出しは軌道の内側に出るので、品物が回っているあいだと、離した直後は出さない
  const sayFree = () => !(mode === 'play' && ((G.item && G.item.mode === 'orbit') || G.fly.some(f => f.t < 0.35)));
  // 門の上に出す文字の高さ。お知らせや図鑑カードが出ているときは、その下
  const topY = () => !toastOn() ? Math.max(HY - R0 - 38, 112) : toasts[0].card ? Math.max(HY - R0 - 16, 176) : Math.max(HY - R0 - 38, 156);
  // 外した理由の高さ。ふだんは門のすぐ上
  const missY = () => toastOn() ? topY() + 6 : HY - R0 - 18;
  // 門の上に出す文字。上にお知らせがあるときは、ぶつからないように、少ししかのぼらせない（風の日のお知らせは下はしが133、図鑑カードは151）
  function popTop(txt, y, size, col, d) {
    const p = pop(txt, HX, y, size, col, d);
    p.top = true;
    if (toastOn()) p.rise = 8;
    return p;
  }
  function toast(txt, col) { if (toasts.length < 6) toasts.push({ txt, col: col || '#ffe14d', t: 0, d: 2.2 }); }
  // 大きい帯と、上のお知らせは、同時に出さない。帯が出たら、お知らせは帯のあとに回す
  function alertBar(a, b, col, d) {
    // 読みおわる前に別の帯と入れかわる説明は、手があいたときにもう1回だけ出す
    const old = alertMsg && alertMsg.tip;
    if (old && alertMsg.t < 1.6 && !old.re) { old.re = true; old.w = 0; tipQ.push(old); }
    alertMsg = { a, b, col: col || '#ffe14d', t: 0, d: d || 1.9 };
    if (toasts.length && toasts[0].t > 0) { if (toasts[0].t > 1) toasts.shift(); else toasts[0].t = 0; }
  }
  const alertY = () => Math.min(HY + R0 + 44, RY - 106); // お客さんの顔を隠さない高さ
  const toastOn = () => toasts.length > 0 && !alertMsg && G.bannerT <= 0;
  // 急がないお知らせ。月〜金は、クリア画面でまとめて出す
  function later(txt, col) { if (mode === 'play' && G.day < 5) G.later.push([txt, col]); else toast(txt, col); }
  // 一度だけ出す説明。回している最中はじゃまをしないで、手があいたときに出す
  function tipOnce(id, a, b, col, first) {
    if (save.tip[id] || tipQ.some(q => q.id === id)) return;
    tipQ[first ? 'unshift' : 'push']({ id, a, b, col: col || '#9ff0ff' });
  }
  function seenTip(id) { if (!save.tip[id]) { save.tip[id] = 1; store(); } }
  function ach(id) {
    if (save.ach[id]) return;
    const a = window.ACHS.find(q => q[0] === id);
    if (!a) return;
    save.ach[id] = 1; store();
    G.news.push(a[1]); // プレイのじゃまをしないで、クリア画面か結果画面でまとめて知らせる
  }
  function updateFx(dt) {
    for (let i = fx.p.length - 1; i >= 0; i--) {
      const p = fx.p[i];
      p.t += dt;
      if (p.t >= p.d) { fx.p.splice(i, 1); continue; }
      if (p.suck) {
        const dx = HX - p.x, dy = HY - p.y, d = Math.hypot(dx, dy) || 1;
        p.vx += (dx / d * 900 - dy / d * 350) * dt; p.vy += (dy / d * 900 + dx / d * 350) * dt;
        if (d < hr()) { fx.p.splice(i, 1); continue; }
      } else p.vy += p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 5;
    }
    const busy = guideBusy();
    for (let i = fx.pops.length - 1; i >= 0; i--) {
      const p = fx.pops[i];
      if (p.hint && busy) continue; // 場所があくまで、案内は時間を止めて待つ
      p.t += dt;
      if (p.t >= p.d) fx.pops.splice(i, 1);
    }
    for (let i = fx.rings.length - 1; i >= 0; i--) { const p = fx.rings[i]; p.t += dt; if (p.t >= 0.5) fx.rings.splice(i, 1); }
    const gy = guideY(), dodge = fx.pops.some(p => p.cus && Math.abs(p.y - 12 - gy) < 34);
    gk += ((dodge ? 1 : 0) - gk) * Math.min(1, dt * 14);
    fx.shake = Math.max(0, fx.shake - dt * 28);
    fx.flash = Math.max(0, fx.flash - dt * 2.6);
    fx.punch = Math.max(0, fx.punch - dt * 3.2);
    if (toastOn()) { const a = toasts[0]; if (!a.t && a.card) window.Snd.play('page'); a.t += dt * (toasts.length > 2 ? 1.6 : 1); if (a.t > a.d) toasts.shift(); }
    if (alertMsg) { alertMsg.t += dt; if (alertMsg.t > alertMsg.d) alertMsg = null; }
    if (G.wow) {
      const w = G.wow, n = Math.floor(w.t * 5 / PI);
      w.t += dt;
      w.sz += ((mode === 'clear' ? 0.7 : 1) - w.sz) * Math.min(1, dt * 8); // クリアの場面では、結果より目立たない大きさに
      if (w.type === 'egg' && w.stage === 4 && Math.floor(w.t * 5 / PI) !== n) fx.shake = Math.max(fx.shake, 4); // 恐竜の足音
      if (w.t >= w.d) { G.wow = null; if (w.fresh) moveIn(w.type); }
    }
    if (!G.wow) G.sayX -= G.sayX * Math.min(1, dt * 5); // 異変が消えたら、よけていた部長の吹き出しをまん中へもどす
    rainX += G.wind * 1.55 * dt; // 雨の線のかたむきと、流れる向きが合う速さ
    updateLook(dt);
    updateFocus(dt);
    G.eatT = Math.max(0, G.eatT - dt);
    const free = sayFree();
    if (free || !G.sayKey) G.sayT = Math.max(0, G.sayT - dt);
    G.sayA += ((free ? 1 : 0) - G.sayA) * Math.min(1, dt * (free ? 12 : 24)); // 消えるときは早く（うすい文字を残さない）
    G.joyT = Math.max(0, G.joyT - dt);
    G.meterT = Math.max(0, G.meterT - dt);
    if (G.wish) G.wish.t = Math.max(0, G.wish.t - dt);
    G.handT = Math.max(0, G.handT - dt);
    G.showScore += (G.score - G.showScore) * Math.min(1, dt * 10);
  }

  // ===== 進行 =====
  function show(id) {
    for (const k of ['title', 'shop', 'result', 'pause', 'zukan', 'photo']) $(k).classList.toggle('on', k === id);
    $('bPause').hidden = mode !== 'play';
    layout();
  }
  function newRun(day) {
    G.day = day; G.score = 0; G.showScore = 0; G.fat = 0; G.up = {}; G.garden = []; G.maxCombo = 0;
    G.fev = 0; G.ship = []; G.yr = 0; G.sec = 0; G.oldBest = save.best; G.recOn = false;
    if (day === 6) { setupDaily(); G.fat = DAYS[6].fat || 0; startDay(6); return; }
    G.picks = Math.min(3, day); // 途中の曜日からなら、道具を多めに選べる
    if (day > 0) openShop(true); else startDay(0);
  }
  function startDay(day) {
    G.day = clamp(day, 0, 6);
    const ban = BANNER + (G.day > 0 && firstVisit() ? 1 : 0); // はじめての曜日は、しかけの説明を読めるように見出しを長めに（投げはじめれば、すぐ消える）
    snap = { score: G.score, up: Object.assign({}, G.up), fat: G.fat, garden: G.garden.slice(), fev: G.fev, ship: G.ship.slice(), yr: G.yr, sec: G.sec };
    Object.assign(G, {
      combo: 0, maxCombo: 0, served: 0, perfect: 0, cust: [null, null, null], spawnT: [0.5, 1.6, 0.3], item: null, fly: [],
      cool: 0, dir: 1, m: 1, flipT: 0, flipReq: false, sinceFlip: 0, wind: 0, windTo: 0, windT: 2, crow: null, crowT: 5,
      litter: [], down: false, queued: false, endT: 0, bannerT: ban, banD: ban, seqI: 0, spawned: 0, eatT: 0, tipT: 0,
      fevT: 0, stop: 0, bag: null, bagT: 5, rope: up('rope'), ate: 0, chatT: 11,
      bossDue: false, bossOn: false, bossDone: false, nextBoss: 12, news: [],
      joyT: 0, medal: 0, orb: null, orbT: 5 * orbK(), left: cfg().time || 0, midT: 0, wave: 0, nextShop: 10, stars: [], rateN: 0,
      meterT: 0, handT: 0, cardT: 0, trial: false, eatN: 0, leaveN: 0, mehN: 0, lastT: '', latchN: 0, newZ: 0, tapQ: 0, lastSaid: false, dayPt: 0,
      wow: null, wowSeen: {}, duoSeen: {}, wowS: '', missRow: 0, starLag: 0, wish: null, wishN: 0, wishT: 0,
      later: [], newList: [], tipGap: 0, bullN: 0, bullRow: 0, bullTop: 0, sayT: 0, sayKey: false, sayA: 1,
      yrDay: 0, secDay: 0, sayX: 0, guests: [], guestSaid: false, mouthN: 0, thirdT: 0, chose: ''
    });
    toasts = []; alertMsg = null; tipQ.length = 0; gk = 0; dusk = 0;
    if (G.day === 5) applySat();
    G.satOld = save.satN;
    G.hand = cfg().types[0];
    fx.pops.length = 0; fx.p.length = 0; fx.rings.length = 0; fx.punch = 0;
    // 月・火曜日の「さいごの注文」で、もう4周の品を届けた人には、同じ説明をしない
    if (cfg().max > 3 && save.total >= 4 && !window.ITEM_KEYS.some(resident)) tipOnce('four', '4周の注文が来るよ', 'ぴったり届けると、町に異変が起きる', '#ffe14d');
    // 同じ曜日で2回続けて失敗した人には、1回だけ助かる道具をつける
    if (G.day < 5 && (failN[G.day] || 0) >= 2) { G.rope++; toast('顧問の差し入れ：命づな（1回助かる）', '#ffe9a8'); toasts[0].d = 3.6; }
    mode = 'play';
    show(null);
    // 見出しが消えてから見える。はじめての火曜日は「札を押すと…」がすぐ出るので、部長は黙っている
    if (!(G.day === 1 && firstVisit())) say(pick(['時間、早くしとくね', '投げて。回すから', 'きょうは食べないぞ']), ban + 2);
    newWish(ban + 3.4);
    window.Snd.music(true, tune());
    window.Snd.heat(0);
  }
  const firstVisit = () => G.day < 5 && save.day === G.day; // まだクリアしたことのない曜日
  // おまけのしかけ（bag=部費袋、orb=時のしずく）が、いま出るか。はじめての曜日は、主役のしかけ（風・逆回転）だけにする
  const extraOn = k => !!cfg()[k] && !firstVisit() && G.served >= (cfg()[k + 'From'] || 0);
  const novice = () => G.day < 2 || (G.day === 6 && save.day < 2); // 月・火曜日と、はじめての人の「今日のお題」は、やさしくする
  // ===== 部長のお願い =====
  const wishCan = k => k === 'bag' ? !!cfg().bag : k === 'star' ? !!cfg().orb : true; // いま出ているしかけで、かなえられるか
  function newWish(sec) {
    const list = WISHES[G.day];
    if (!list || firstVisit()) return; // 月曜日と今日のお題にはない。はじめての火〜金曜日も、覚えることが多いので休む
    const rest = list.filter(q => q[0] !== G.wishK && wishCan(q[0])), q = pick(rest.length ? rest : list);
    G.wishK = q[0];
    G.wish = { k: q[0], need: q[1], n: 0, t: 0, done: false };
    say(WISH[q[0]][1](q[1]), sec, true); // すぐ投げはじめても、読めるまで待つ
    if (G.day === 5) tipOnce('wish5', '部長のお願い（右上）', 'かなえるたび、+500点で部長が1つやせる', '#ffb6d2', true);
    else tipOnce('wish', '部長のお願い（右上）', 'かなえると、買い出しで道具が1つふえる', '#ffb6d2', true);
  }
  function wishUp(k) {
    const w = G.wish;
    if (!w || w.done || w.k !== k || mode !== 'play') return;
    w.n++; w.t = 0.5;
    if (w.n < w.need) return;
    w.done = true; w.t = 1; G.wishN++;
    G.score += 500;
    if (G.day === 5) { G.wishT = 4; if (G.fat > 0) G.fat--; }
    toast('お願いをかなえた！ +500' + (G.day === 5 ? '' : '・道具+1'), '#ffb6d2');
    say(pick(['かなった…生きててよかった', '一生わすれない。たぶん', 'お礼に、部費をふやすね']), 2.4);
    burst(W - 56, 68, 22, ['#ff9cc2', '#ffe14d', '#fff'], 170, { d: 1 });
    window.Snd.play('wish');
  }
  // 右上（ボタンの下）に出す、お願いの進みぐあい
  function drawWish() {
    const w = G.wish;
    if (!w) return;
    const s = w.done ? (G.day === 5 ? 'かなえた！' : '道具+1') : WISH[w.k][0] + ' ' + w.n + '/' + w.need;
    g.save();
    g.font = '900 12px ' + FONT;
    const tw = g.measureText(s).width + 33, k = 1 + 0.16 * Math.sin(Math.min(1, w.t * 2) * PI);
    g.translate(W - 10 - tw / 2, 69); g.scale(k, k);
    rr(-tw / 2, -11, tw, 22, 11); g.fillStyle = w.done ? '#ffe14d' : '#fffaf0'; g.fill(); g.lineWidth = 2; g.strokeStyle = w.done ? INK : '#d92e62'; g.stroke();
    const x = -tw / 2 + 13;
    miniBoss(x, 0, 1);
    txt(s, x + 11, 0.5, 12, INK, 0, 'left');
    if (tipIs('wish') || tipIs('wish5')) glow(-tw / 2 - 3, -14, tw + 6, 28, 13);
    g.restore();
  }
  // 小さい部長の顔（だれのことばか分かるように）
  function miniBoss(x, y, k) {
    g.fillStyle = '#140a20'; g.beginPath(); g.arc(x, y, 7 * k, 0, TAU); g.fill(); g.lineWidth = 1.6 * k; g.strokeStyle = '#ff9a5c'; g.stroke();
    g.fillStyle = '#fff'; for (const e of [-2.5, 2.5]) { g.beginPath(); g.arc(x + e * k, y - k, 1.5 * k, 0, TAU); g.fill(); }
  }
  function retry() {
    if (snap) { G.score = snap.score; G.showScore = G.score; G.up = Object.assign({}, snap.up); G.fat = snap.fat; G.garden = snap.garden.slice(); G.fev = snap.fev; G.ship = snap.ship.slice(); G.yr = snap.yr; G.sec = snap.sec; }
    G.recOn = G.score > bestNow();
    startDay(G.day);
    G.bannerT = G.banD = 1.3; // やり直しのときは、もう読んだ見出しなので短く
  }
  // いまの回でこえたい記録（お題はその日のベスト、ほかは始めたときのベスト）
  const bestNow = () => G.day === 6 ? (save.daily.k === cfg().key ? save.daily.best : 0) : G.oldBest || 0;
  function checkRecord() {
    const b = bestNow();
    if (G.recOn || !(b > 0) || G.score <= b) return;
    G.recOn = true;
    toast('自己ベスト更新中！', '#ffe14d');
    burst(HX, 30, 24, ['#ffd23e', '#fff', '#ff8fb8'], 200, { k: 1, d: 1.2 });
    window.Snd.play('ach');
  }
  function goTitle() {
    mode = 'title'; dusk = pull = 0; G.guests = [];
    G.fat = 0; G.combo = 0; G.item = null; G.fly = []; G.crow = null; G.m = 1; G.dir = 1; G.day = 0; G.garden = []; G.litter = []; G.cust = [null, null, null]; G.sayT = 0;
    G.up = {}; // 前の回で買った道具が、タイトルのお手本の回る速さに残らないように
    G.fevT = 0; G.bag = null; G.stop = 0; G.bossDue = G.bossOn = false; G.orb = null; G.wave = 0; G.wow = null; toasts = []; alertMsg = null;
    G.bannerT = 0; G.served = G.perfect = G.ate = G.rope = 0; G.wish = null; G.flipT = 0; G.wind = G.windTo = 0; // 次に始めるときの買い出し画面のうしろに、前の回の見出しや数を残さない
    fx.p.length = 0; fx.pops.length = 0;
    window.Snd.music(false);
    buildDays();
    show('title');
    greet();
  }
  // タイトルでの部長のあいさつ
  function greet() {
    const n = save.total;
    if (!n) say('はじめまして、部長です', 4.5);
    else if (n >= 8 && save.daily.k !== DAYS[6].key) say('今日のお題、まだだよ', 4.5);
    else {
      const r = window.ITEM_KEYS.filter(resident).length;
      say(pick(['おかえり。5年ぶり？', 'もう' + n + '件も届けたね', save.yr >= 10 ? 'もう' + window.yearText(save.yr) + '、進めたね' : 'きょうも時間、余ってるよ', r ? '町の新しい住人、' + r + '組だね' : 'おなかは、すいてないよ']), 4.5);
    }
  }
  function buildDays() {
    const box = $('days');
    box.textContent = '';
    setupDaily();
    DAYS.slice(0, 6).forEach((d, i) => {
      const b = document.createElement('button'), m = document.createElement('small'), n = save.star[i] || 0;
      b.className = 'day st' + (i > 0 && i === save.day ? ' next' : ''); b.textContent = d.n[0]; b.disabled = i > save.day;
      m.textContent = b.disabled ? 'まだ' : i === 5 ? '居残り' : '★'.repeat(n) + '☆'.repeat(3 - n);
      b.appendChild(m);
      b.setAttribute('aria-label', b.disabled ? d.n + 'はまだ選べない' : d.n + 'からはじめる' + (i < 5 ? '（星' + n + '）' : ''));
      b.addEventListener('click', () => { window.Snd.init(); window.Snd.play('ui'); newRun(i); });
      box.appendChild(b);
    });
    box.hidden = save.day === 0; // はじめての人には、まだ選べない曜日を並べない
    // 大きいボタンは、進んだ所のつづきから（月曜日からは、下の「月」）
    const nd = DAYS[save.day], sm = document.createElement('small');
    $('bStart').textContent = save.day > 0 ? nd.n + 'からつづける' : '部活をはじめる';
    sm.textContent = (save.day > 0 ? '' : nd.n + '：') + goalText(nd);
    $('bStart').appendChild(sm);
    const md = save.daily.k === DAYS[6].key ? medalN(save.daily.best) : 0;
    $('bDaily').textContent = '今日のお題' + (md ? '・' + MEDAL[md - 1][1] : '');
    $('bZukan').textContent = '図鑑';
    const zn = window.ITEM_KEYS.reduce((n, k) => n + [1, 2, 3, 4].filter(s => save.zukan[k] && save.zukan[k][s]).length, 0);
    for (const q of [['bDaily', DAYS[6].title], ['bZukan', zn + ' / ' + window.ITEM_KEYS.length * 4]]) {
      const m = document.createElement('small');
      m.textContent = q[1]; $(q[0]).appendChild(m);
    }
    $('best').textContent = save.best > 0 ? 'ベスト ' + save.best.toLocaleString() : '';
    $('best').hidden = !(save.best > 0);
  }
  // 土曜日の途中の買い出しから、つづきにもどる
  function resumeMid() {
    G.wave++;
    mode = 'play'; G.down = false; G.queued = false; G.tapQ = 0; pid = null;
    show(null);
    applySat();
    const w = satLook(), end = G.wave >= SAT.length;
    if (!end) window.Snd.music(true, tune());
    alertBar(end ? 'まだ居残り中' : w.n, end ? 'お届け' + G.served + '件。部長も引いている' : w.sub, '#ffe9a8');
  }
  // 買い出しと結果の画面が開いた直後は押せない（演出を早送りした連打で、うっかり選ばないように）
  const tooSoon = () => T - shopT < 0.45;
  // ならんだ道具から、いちばん役に立ちそうな1つだけをすすめる。この日の失敗を先に、なければ次の日のしかけから選ぶ
  function advise(list, first, next) {
    const mid = first === 'mid', on = mid ? SAT[Math.min(G.wave + 1, SAT.length - 1)].on : next === 5 ? SAT[0].on : null;
    const has = k => on ? on.includes(k) : !!DAYS[next][k], r = [];
    if (first !== true) { // タイトルから来たときは、まだ失敗していない
      if (G.fat > 0) r.push(['belly', '部長がおなかいっぱい']);
      if (G.leaveN) r.push(['pat', 'お客さんが帰ったので']);
      if (G.eatN) r.push(['rope', '食べられたときに助かる']);
      if (G.mehN) r.push(['slow', '周をまちがえにくい']);
    }
    if (has('boss')) r.push(['pat', '視察の時間ものびる']);
    if (has('wind')) r.push(['net', '風でずれても届く']);
    if (has('orb')) r.push(['dew', 'つぎは、しずくが出る']);
    if (next === 5) r.push(['rope', '長く居残るなら']);
    if (next === 1) r.push(['pat', 'お客さんがふえるので']);
    for (const id of ['slow', 'pat', 'belly', 'net', 'rope']) r.push([id, '迷ったらこれ']);
    const ok = r.filter(q => list.some(u => u.id === q[0]));
    return ok.find(q => !up(q[0])) || ok[0] || null; // まだ持っていない物を先に
  }
  // again は、同じ買い出しの2つめを選ぶとき
  function openShop(first, again) {
    const mid = first === 'mid', bonus = !first && G.wishN > 0; // お願いをかなえた日は、1つ多く選べる
    mode = 'shop'; shopT = T;
    if (mid) G.picks = 1;
    if (!first && !again) { G.fat = Math.floor(G.fat / 2); G.picks = bonus ? 2 : 1; } // ひと晩で少しやせる
    const next = first ? G.day : G.day + 1;
    const dew = mid ? SAT[Math.min(G.wave + 1, SAT.length - 1)].on.includes('orb') : (next === 3 && save.day > 3) || next === 5; // はじめての木曜日には、時のしずくは出ない
    const pool = UPS.filter(u => up(u.id) < u.max && (u.id !== 'dew' || dew)); // 時のしずくが出ない日や時間には売らない
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    if (!pool.length) { if (mid) resumeMid(); else startDay(next); return; }
    $('shopH').textContent = bonus ? (again ? 'お礼のぶん、もう1つ！' : '部長のお礼で、2つ買える') : G.picks > 1 ? '部費であと' + G.picks + 'つ買える' : '部費で1つ買える';
    const nw = SAT[Math.min(G.wave + 1, SAT.length - 1)];
    $('shopP').textContent = mid ? 'お届け' + G.served + '件！ つぎは' + nw.n + '：' + nw.sub :'つぎは' + DAYS[next].n + '：' + DAYS[next].sub;
    const own = UPS.filter(u => up(u.id)).map(u => u.n + (up(u.id) > 1 ? '×' + up(u.id) : ''));
    $('shopO').textContent = own.length ? 'もちもの：' + own.join('・') : '';
    drawStock(mid ? null : DAYS[next].types);
    $('bShopX').hidden = first !== true; // タイトルから来たときだけ、もどれる
    if (!again) showLetter(first !== true); // 2つめを選ぶときは、同じ手紙のまま
    // 星が3つそろわなかった曜日は、その場でもう一回ねらえる
    const st = G.stars, redo = !first && G.day < 5 && st.length === 3 && !(st[1] && st[2]);
    $('bShopR').hidden = !redo;
    if (redo) $('bShopR').textContent = cfg().n + 'をもう一回（ねらい：' + (st[1] ? '全部ぴったり' : st[2] ? '食べすぎ0' : '星3つ') + '）';
    const box = $('cards');
    box.textContent = '';
    const list = pool.slice(0, 3), rec = advise(list, first, next);
    list.forEach(u => {
      const b = document.createElement('button'), i = document.createElement('i'), s = document.createElement('span'), t = document.createElement('strong');
      b.className = 'card'; i.style.background = u.c;
      const ic = document.createElement('canvas'), q = ic.getContext('2d');
      ic.width = ic.height = 120; q.translate(60, 60); q.scale(3, 3);
      window.drawUp(q, u.id); i.appendChild(ic);
      t.textContent = u.n + (up(u.id) ? '（' + (up(u.id) + 1) + '個目）' : '');
      s.appendChild(t); s.appendChild(document.createTextNode(u.d));
      b.appendChild(i); b.appendChild(s);
      if (rec && rec[0] === u.id) { const m = document.createElement('em'); m.textContent = 'おすすめ：' + rec[1]; b.appendChild(m); }
      b.addEventListener('click', () => {
        if (mode !== 'shop' || tooSoon()) return;
        G.up[u.id] = up(u.id) + 1;
        if (u.id === 'belly') G.fat = Math.max(0, G.fat - 2);
        window.Snd.init(); window.Snd.play('pick');
        G.picks--;
        if (mid) { if (u.id === 'rope') G.rope++; resumeMid(); return; }
        if (G.picks > 0) openShop(first, true); else startDay(next);
      });
      box.appendChild(b);
    });
    show('shop');
    if (byKey && box.firstChild) box.firstChild.focus(); // キーで遊ぶ人は、TabとEnterで選べる
  }
  // 買い出し画面：その日届けた品のその後が、手紙で届く。まだ読んでいない手紙を先に
  const letterOf = (type, stage) => (window.LETTERS[type] || [])[stage - 1] || '';
  const letterN = () => window.ITEM_KEYS.reduce((n, k) => n + [1, 2, 3, 4].filter(s => save.let[k + s]).length, 0);
  function showLetter(on) {
    const all = on && G.served > 0 ? G.ship.slice(-Math.min(G.served, 16)).filter(s => letterOf(s.type, s.stage)) : [];
    $('letter').hidden = !all.length;
    if (!all.length) return;
    const fresh = all.filter(s => !save.let[s.type + s.stage]), s = pick(fresh.length ? fresh : all);
    save.let[s.type + s.stage] = 1; store();
    $('letH').textContent = 'お客さんからの手紙（' + letterN() + ' / ' + window.ITEM_KEYS.length * 4 + '）';
    $('letB').textContent = '「' + letterOf(s.type, s.stage) + '」';
    const c = $('lcv'), q = c.getContext('2d'), z = Math.max(1, S);
    c.width = Math.round(70 * z); c.height = Math.round(48 * z);
    q.setTransform(z, 0, 0, z, 0, 0);
    q.save(); q.translate(19, 46); q.scale(0.62, 0.62); window.drawPerson(q, s.skin || 0, 1); q.restore();
    q.save(); q.translate(50, 25); window.drawItem(q, s.type, s.stage, 0.72); q.restore();
    window.Snd.play('page');
  }
  // 買い出し画面：次の日にあつかう品物を見せる
  function drawStock(types) {
    const c = $('scv');
    c.hidden = !types;
    if (!types) return;
    const q = c.getContext('2d'), z = Math.max(1, S), n = types.length, gap = Math.min(76, 300 / n), few = n < 6;
    c.width = Math.round(320 * z); c.height = Math.round(66 * z);
    q.setTransform(z, 0, 0, z, 0, 0);
    q.fillStyle = '#e9dcc9'; q.fillRect(0, 0, 320, 66);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '800 12px ' + FONT;
    types.forEach((k, i) => {
      const x = 160 + (i - (n - 1) / 2) * gap;
      q.save(); q.translate(x, few ? 25 : 33); window.drawItem(q, k, 0, few ? 0.85 : 0.62); q.restore();
      if (few) { q.fillStyle = INK; q.fillText(window.ITEMS[k].name, x, 55); }
    });
  }
  // 部活日誌：その回のようすを一言で
  function diary() {
    if (!G.ship.length) return '部活日誌：きょうは何も届けられなかった。部長は満足そうだった。';
    const n = {};
    for (const s of G.ship) { const k = window.ITEMS[s.type].st[s.stage]; n[k] = (n[k] || 0) + 1; }
    const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
    const end = G.wowS ? G.wowS
      : G.maxCombo >= 10 ? '手ぎわが良すぎて、部長が少し引いていた。'
      : G.ate === 0 ? '部長は1回もつまみ食いしなかった。えらい。'
        : G.ate >= 5 ? '部長はずっと口を動かしていた。'
          : G.served > 0 && G.perfect === G.served ? '全部ぴったり。時計はもういらない。'
            : window.yearNote(G.yr) ? window.yearNote(G.yr) + 'だった。' // 「屋上で80年たった。人の一生ぶんの時間だった。」
              : pick(['部長は「あしたも来年も来てね」と言った。', '顧問に「もう終わり？」と聞かれた。', '屋上の時計だけ、来週になっていた。']);
    return '部活日誌：「' + top + '」を' + (n[top] > 1 ? n[top] + '回' : '') + '届けた。' + (G.yr >= 1 ? '屋上で' + window.yearText(G.yr) + 'たった（外では' + window.clockText(G.sec) + '）。' : '') + end;
  }
  // 次に良くなるためのコツを、その回の失敗から1つだけ選ぶ
  function advice(win) {
    // 食べられた理由のほとんどが「離すのが早くて口へ落ちた」なら、「早めに飛ばそう」とは言わない（逆のことになる）
    if (G.mouthN * 2 > G.eatN && (win || G.eatN >= G.leaveN)) return 'コツ：上で離すと部長の口へ落ちる。下へ向かうときに離そう';
    if (!win && G.eatN >= G.leaveN && G.eatN) return 'コツ：外しても食べすぎにはならない。迷ったら早めに飛ばそう';
    if (!win) return 'コツ：札の下の棒が短い人から先に届けよう';
    if (G.eatN) return 'コツ：部長の口が開いたら、飲みこまれる合図';
    if (G.mehN) return 'コツ：1周ちがうと点が少ない。金色の帯まで待とう';
    if (G.maxCombo < 5) return 'コツ：5コンボごとに、部長が1つやせる';
    if (G.bullN * 3 < G.perfect) return 'コツ：帯の中の星で離すと、どまんなか。続けるほど点が増える';
    return lobOn() ? 'コツ：水色の印で離すと、山なりで+150点。飛ぶ間に次を回せる' : 'コツ：点線が金色のあいだに離そう';
  }
  // 結果画面の点数を数え上げる
  const cnt = { on: false, t: 0, to: 0, rec: false, tick: 0 };
  function startCount(to, rec) {
    cnt.on = true; cnt.t = 0; cnt.to = to; cnt.rec = rec && to > 0; cnt.tick = 0;
    $('resS').textContent = '0';
    $('resR').classList.remove('in');
  }
  function updateCount(dt) {
    if (!cnt.on) return;
    cnt.t += dt;
    const k = clamp((cnt.t - 0.2) / 0.9, 0, 1), q = 1 - Math.pow(1 - k, 3);
    $('resS').textContent = Math.round(cnt.to * q).toLocaleString();
    if (k < 1) { if (k > 0 && cnt.to > 0 && cnt.t - cnt.tick > 0.09) { cnt.tick = cnt.t; window.Snd.play('tally', k); } return; }
    cnt.on = false;
    $('resR').classList.add('in');
    window.Snd.play(cnt.rec ? 'record' : 'stamp');
    if (cnt.rec) for (let i = 0; i < 4; i++) burst(rnd(30, W - 30), rnd(40, 160), 14, ['#ff8fb8', '#ffd23e', '#fff', '#9ff0c0'], 240, { k: 1, r: 6, d: 2.2, g: 160 });
  }
  function openResult(win) {
    mode = 'result'; shopT = T;
    const daily = G.day === 6;
    if (!win) failN[G.day] = (failN[G.day] || 0) + 1;
    let rec;
    const old = daily ? (save.daily.k === cfg().key ? save.daily.best : 0) : G.oldBest || 0;
    if (daily) {
      rec = G.score > old;
      save.daily = { k: cfg().key, best: Math.max(old, G.score) };
      if (save.run.last !== cfg().num) save.run = { last: cfg().num, n: save.run.last === cfg().num - 1 ? save.run.n + 1 : 1 };
    } else {
      rec = G.score > (G.oldBest || 0); // 曜日クリア時にも保存するので、始めたときの記録と比べる
      save.best = Math.max(save.best, G.score);
      G.oldBest = save.best;
      if (win) ach('week');
    }
    store();
    $('resL').textContent = diary();
    $('resH').textContent = daily && win ? '90秒、おつかれさま' : win ? '一週間やりきった！' : G.day === 5 ? (G.wave > 0 ? satLook().n + 'まで居残り' : '居残り、終了') : '屋上、消滅';
    $('resP').textContent = daily ? '「' + cfg().title + '」きょうのベスト ' + save.daily.best.toLocaleString() : win ? (G.opened ? '部長は満開。土曜日の居残りが解放されました' : '部長は満開。つづきは、土曜日の居残りで') : G.day < 5 && G.served > 0 ? '食べすぎ満タン。' + (G.served < cfg().quota ? 'クリアまであと' + (cfg().quota - G.served) + '件だった！' : 'あとは視察だけだった！') : '食べすぎ満タン。部長' + pick(['「おいしくて…」', '「別腹だと思った」', '「屋上もいけるね」']);
    startCount(G.score, rec);
    $('resT').textContent = advice(win);
    $('resD').textContent = (rec ? '自己ベスト更新！ ' : old > G.score ? 'ベストまであと' + (old - G.score).toLocaleString() + '点。' : '') + cfg().n + '・お届け' + G.served + '件・最大' + G.maxCombo + 'コンボ' + (G.bullN ? '・どまんなか' + G.bullN + '回' + (G.bullTop > 1 ? '（' + G.bullTop + '連続）' : '') : '') + (G.news.length ? '　新しい称号：' + G.news.slice(-2).join('、') : '');
    let rank = RANKS[0][1];
    for (const r of RANKS) if (G.score >= r[0]) rank = r[1];
    $('resR').textContent = 'ランク：' + rank;
    const nx = window.DECOS.find(q => q.at > save.total);
    const nr = RANKS.find(r => r[0] > G.score);
    // 次の目標は1つだけ。備品がもうすぐ（5件以内）ならそれを、そうでなければ次のランクを出す
    $('resN').textContent = nx && (!nr || nx.at - save.total <= 5) ? 'あと' + (nx.at - save.total) + '件で、屋上に「' + nx.n + '」がふえる' : nr ? 'あと' + (nr[0] - G.score).toLocaleString() + '点で「' + nr[1] + '」' : '屋上の備品、全部そろった！';
    if (daily) {
      const m = medalN(G.score), q = MEDAL[m];
      $('resR').textContent = m ? MEDAL[m - 1][1] + 'メダル' : 'メダルなし';
      $('resN').textContent = (q ? 'あと' + (q[0] - G.score).toLocaleString() + '点で' + q[1] + 'メダル。' : '最高のメダル！ ') + 'お題 ' + save.run.n + '日れんぞく参加中';
    }
    $('resN').hidden = !win && G.day < 5; // 月〜金で失敗したときの目標は「クリアまであと○件」だけにして、ランクの話はしない
    if (G.day === 5 && G.satOld > 0) $('resP').textContent = G.served > G.satOld ? 'お届けの最高記録！ ' + G.satOld + '件 → ' + G.served + '件' : 'お届けの最高記録まで、あと' + (G.satOld + 1 - G.served) + '件';
    G.won = win;
    drawShip();
    $('bCopy').textContent = '結果をコピー';
    $('bRetry').textContent = daily ? 'もう一回' : win ? '居残りへ進む' : cfg().n + 'をもう一回';
    $('bRetry').dataset.next = win && !daily ? '1' : '';
    show('result');
  }

  // ===== 記念写真 =====
  // 結果画面には横長の小さい版、「記念写真を見る」では大きい版を出す
  function drawShip() {
    const c = $('rcv'), q = c.getContext('2d'), z = Math.max(1, S);
    c.width = Math.round(320 * z); c.height = Math.round(132 * z);
    q.setTransform(z, 0, 0, z, 0, 0);
    try { photoScene(q, 320, 132); } catch (e) { /* 写真がなくても結果は見られる */ }
  }
  // 写真の中の部長（full は食べすぎ満タンのとき）
  function photoBoss(q, x, y, r, full) {
    const e = r * 0.36, k = r / 32;
    q.save(); q.translate(x, y); q.lineJoin = q.lineCap = 'round';
    const gr = q.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2.6);
    gr.addColorStop(0, 'rgba(60,20,110,.85)'); gr.addColorStop(1, 'rgba(90,40,150,0)');
    q.fillStyle = gr; q.beginPath(); q.arc(0, 0, r * 2.6, 0, TAU); q.fill();
    ['#ffd76a', '#ff8fb8', '#b98cff', '#fff'].forEach((c, i) => {
      q.strokeStyle = c; q.lineWidth = 2 * k; q.globalAlpha = 0.75;
      for (let j = 0; j < 3; j++) { const a = i * 1.7 + j * 2.1; q.beginPath(); q.arc(0, 0, r * (1.25 + i * 0.13 + j * 0.3), a, a + 0.75); q.stroke(); }
    });
    q.globalAlpha = 1;
    if (G.won && G.day === 4) { // 一週間やりきった日は満開
      q.fillStyle = '#ff6fa3'; q.strokeStyle = INK; q.lineWidth = 1.5 * k;
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; q.beginPath(); q.ellipse(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r * 0.42, r * 0.25, a, 0, TAU); q.fill(); q.stroke(); }
    }
    q.fillStyle = '#140a20'; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fill();
    q.strokeStyle = '#ff9a5c'; q.lineWidth = 6 * k; q.stroke(); q.strokeStyle = '#fff0b8'; q.lineWidth = 2.4 * k; q.stroke();
    q.strokeStyle = '#59b95a'; q.lineWidth = 3 * k; q.beginPath(); q.moveTo(0, -r); q.lineTo(0, -r - 10 * k); q.stroke();
    q.fillStyle = '#8be07a'; q.beginPath(); q.ellipse(-6 * k, -r - 12 * k, 7 * k, 3.6 * k, 0.45, 0, TAU); q.ellipse(6 * k, -r - 12 * k, 7 * k, 3.6 * k, -0.45, 0, TAU); q.fill();
    q.strokeStyle = '#fff'; q.lineWidth = 3 * k;
    for (const s of [-1, 1]) {
      q.beginPath(); q.arc(s * e, -k, 6 * k, PI * 1.05, PI * 1.95); q.stroke();
      q.fillStyle = 'rgba(255,111,163,.85)'; q.beginPath(); q.ellipse(s * r * 0.62, 7 * k, (full ? 8 : 5) * k, 3.8 * k, 0, 0, TAU); q.fill();
    }
    if (full) { // 口のまわりに食べこぼし
      q.fillStyle = '#ff6f8f'; q.beginPath(); q.ellipse(0, r * 0.4, 9 * k, 6 * k, 0, 0, TAU); q.fill();
      q.fillStyle = '#ffe9a8'; for (const p of [[-13, 9], [14, 12], [-9, 19], [11, 19]]) { q.beginPath(); q.arc(p[0] * k, p[1] * k, 1.8 * k, 0, TAU); q.fill(); }
    } else { q.lineWidth = 2.2 * k; q.beginPath(); q.arc(0, 6 * k, 5 * k, 0.15 * PI, 0.85 * PI); q.stroke(); }
    q.fillStyle = '#e5506d'; q.strokeStyle = INK; q.lineWidth = 1.8 * k;
    q.beginPath(); q.rect(-19 * k, r - 9 * k, 38 * k, 17 * k); q.fill(); q.stroke();
    q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 ' + 12 * k + 'px ' + FONT; q.fillText('部長', 0, r);
    q.scale(k, k); drawWear(r / k, e / k, q);
    q.restore();
  }
  function photoScene(q, w, h) {
    const tall = h > 200, look = G.day === 5 ? satLook() : cfg(), u = tall ? 1.15 : 0.7, sky = G.won ? look.sky : ['#0d0618', '#3b1660', '#8a4aa0'];
    q.save(); q.beginPath(); q.rect(0, 0, w, h); q.clip();
    const gr = q.createLinearGradient(0, 0, 0, h);
    sky.forEach((c, i) => gr.addColorStop(i / 2, c));
    q.fillStyle = gr; q.fillRect(0, 0, w, h);
    const who = (s, x, y, rot, mood) => {
      q.save(); q.translate(x, y); q.rotate(rot); q.scale(u, u);
      if (s) { window.drawPerson(q, s.skin || 0, mood); if (!rot) { q.translate(17, -15); window.drawItem(q, s.type, s.stage, 0.68); } } else window.drawMember(q, 0, true);
      q.restore();
    };
    if (G.won) {
      // みんなで記念撮影
      const fy = h - (tall ? 24 : 12), list = [null].concat(G.ship.slice(tall ? -9 : -6)), k = h / 300;
      q.fillStyle = look.city;
      for (const b of city) q.fillRect(b[0] * w / W, fy - 30 * k - b[2] * k * 1.3, b[1] * w / W, h);
      q.fillStyle = '#7fae8c'; q.fillRect(0, fy - (tall ? 46 : 8), w, h);
      photoBoss(q, w / 2, h * 0.34, h * 0.15, false);
      const row = (a, y, gap) => a.forEach((s, i) => who(s, w / 2 + (i - (a.length - 1) / 2) * gap, y, 0, 1));
      if (tall) { row(list.slice(5), fy - 40, 60); row(list.slice(0, 5), fy, 64); } else row(list, fy, 44);
      for (let i = 0; i < 26; i++) { q.fillStyle = ['#ff8fb8', '#ffd23e', '#fff'][i % 3]; q.beginPath(); q.ellipse((i * 67.3) % w, (i * 41.9) % (h * 0.62), 3.6 * u, 2 * u, i, 0, TAU); q.fill(); }
    } else {
      // 屋上ごと吸いこまれて、みんなで宙にうかんでいる
      const cx0 = w / 2, cy0 = h * 0.5, r = h * (tall ? 0.18 : 0.21), its = G.ship.slice(tall ? -10 : -8);
      q.fillStyle = '#6b4a99';
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; q.save(); q.translate(cx0 + Math.cos(a) * w * 0.44, cy0 + Math.sin(a) * h * 0.44); q.rotate(a + 0.9); q.fillRect(-9 * u, -22 * u, 18 * u, 44 * u); q.restore(); }
      photoBoss(q, cx0, cy0, r, true);
      its.forEach((s, i) => {
        const a = i / its.length * TAU + 0.5, d = r * (i % 2 ? 1.95 : 1.65);
        q.save(); q.translate(cx0 + Math.cos(a) * d * (tall ? 1.15 : 1.5), cy0 + Math.sin(a) * d); window.drawItem(q, s.type, s.stage, u * 0.72, a); q.restore();
      });
      who(null, w * 0.12, h * (tall ? 0.3 : 0.62), -0.5, 0);
      if (its.length) who(its[its.length - 1], w * 0.87, h * (tall ? 0.8 : 0.7), 0.6, 3);
      if (its.length > 1) who(its[0], w * 0.17, h * 0.97, 0.35, 3);
    }
    q.restore();
  }
  // 写真を1枚の画像にする。長押しか右クリックで、自分の端末に保存できる
  function openPhoto() {
    if (mode !== 'result') return;
    try {
      const c = document.createElement('canvas'), q = c.getContext('2d'), z = 2.5, d = cfg();
      c.width = 360 * z; c.height = 452 * z; q.scale(z, z);
      q.fillStyle = '#fffdf6'; q.fillRect(0, 0, 360, 452);
      q.save(); q.translate(16, 16); photoScene(q, 328, 300); q.restore();
      q.strokeStyle = INK; q.lineWidth = 2.5; q.strokeRect(16, 16, 328, 300);
      q.textAlign = 'center'; q.textBaseline = 'middle';
      const put = (s, y, size, col) => { q.font = '900 ' + size + 'px ' + FONT; q.fillStyle = col; q.fillText(s, 180, y, 330); };
      put($('resH').textContent, 342, 20, INK);
      put(G.score.toLocaleString() + '点', 374, 32, '#d92e62');
      put((d.title ? 'お題「' + d.title + '」' : d.n) + '・お届け' + G.served + '件・最大' + G.maxCombo + 'コンボ', 404, 14, INK);
      put('屋上ブラックホール園芸部' + (G.yr >= 1 ? '　' + window.yearText(G.yr) + '後にて' : ''), 430, 14, '#7a5a2a');
      // 右上に、ランクかメダルのはんこ
      const s = $('resR').textContent.replace('ランク：', '');
      q.translate(292, 46); q.rotate(0.14); q.font = '900 16px ' + FONT;
      const tw = q.measureText(s).width + 18;
      q.fillStyle = 'rgba(255,253,246,.92)'; q.fillRect(-tw / 2, -15, tw, 30);
      q.strokeStyle = '#d92e62'; q.lineWidth = 3; q.strokeRect(-tw / 2, -15, tw, 30);
      q.fillStyle = '#d92e62'; q.fillText(s, 0, 1);
      $('pimg').src = c.toDataURL('image/jpeg', 0.92);
    } catch (e) { return; }
    window.Snd.play('shutter');
    show('photo');
  }

  // ===== お客さん =====
  function orders() { return G.cust.filter(active); }
  const waiting = () => orders().filter(c => !due(c)); // 配達中の人をのぞいた、これから届ける人
  const pend = () => orders().reduce((n, c) => n + 1 + c.queue.length, G.served); // 届けた数と、いま待っている注文の数の合計
  function pickHand() {
    let o = orders();
    if (!o.length) return;
    // 自分で選んだ品は、投げるまで変えない（前の品が届いた瞬間に、別の品へ切りかわらないように）
    if (G.chose && waiting().some(c => c.type === G.chose)) { setHand(G.chose); return; }
    G.chose = '';
    if (o.some(c => !due(c))) o = o.filter(c => !due(c)); // 配達中の人より、まだの人を先に
    o.sort((a, b) => a.pat / a.max - b.pat / b.max);
    setHand(o[0].type);
  }
  // 手もちが変わったら、はずんで見せる
  function setHand(type) { if (G.hand !== type) { G.hand = type; G.handT = 0.4; } }
  function newOrder(d) {
    const lo = d.min || 1, roll = () => lo + Math.floor(Math.random() * (d.max - lo + 1));
    let type = pick(d.types), stage = roll();
    for (let k = 0; k < 6; k++) {
      if (!orders().some(c => c.type === type && c.stage === stage)) break;
      type = pick(d.types); stage = roll();
    }
    return { type, stage };
  }
  function spawnBoss() {
    const d = cfg(), b = G.day === 5 ? pick(BOSS) : BOSS[0], q = b.q(d), pat = b.pat * (1 + 0.25 * up('pat'));
    G.cust[1] = { type: q[0].type, stage: q[0].stage, skin: 6, pat, max: pat, free: false, state: 'in', t: 0, wt: 0, swap: 0, kind: 'boss', queue: q.slice(1), step: 1, total: q.length, warned: false, hop: 0 };
    G.bossDue = false; G.bossOn = true;
    alertBar(b.a, b.b, '#ff8f9f'); // 注文の説明を読む時なので、部長は黙っている
    window.Snd.play('boss'); fx.shake = 9;
    if (!waiting().some(c => c.type === G.hand)) pickHand(); // 配達中の人の品を、もう1つ投げてしまわないように
    recall();
  }
  function bossEnd(win) {
    G.bossOn = false; G.bossDone = true;
    if (win) {
      const pts = Math.round(100 * Math.pow(1.3, up('score'))) * 10;
      G.score += pts;
      alertBar('視察、合格！', '+' + pts, '#ffe14d');
      burst(cx(1), RY - 80, 40, ['#ffd23e', '#fff', '#ff8fb8'], 300, { up: 140, k: 1, r: 7, d: 1.6 });
      window.Snd.play('bag'); ach('boss');
    } else alertBar('視察、不合格…', '部長がやけ食いした', '#d8d2ea');
    if (G.day === 5) { G.bossDone = false; G.nextBoss = G.served + 14; }
  }
  // ノルマに届いたか。金曜日は最後に視察が来る
  function checkClear() {
    if (mode !== 'play') return;
    const d = cfg();
    if (G.day === 5) {
      if (G.served > save.satN) {
        if (G.satOld > 0 && G.served === G.satOld + 1) { toast('お届けの最高記録！ ' + G.served + '件', '#9ff0c0'); window.Snd.play('ach'); }
        save.satN = G.served; store();
      }
      if (G.served >= 30) ach('sat');
      if (G.bossDue || G.bossOn || G.midT > 0) return;
      if (G.served >= G.nextBoss) { G.bossDue = true; say('だれか来る気がする', 2); }
      else if (G.served >= G.nextShop) { G.nextShop += 10; G.midT = 1; say('おなかすいた。買い出しいこう', 2); }
      return;
    }
    if (G.served < d.quota) return;
    if (d.boss && !G.bossDone) {
      if (!G.bossDue && !G.bossOn) {
        G.bossDue = true;
        for (const c of G.cust) if (active(c) && !due(c)) { c.state = 'meh'; c.t = 0; }
        G.spawnT[1] = 1;
        recall();
        say('だれか来る…', 2);
      }
    } else dayClear();
  }
  // 超重力ゲージは、月曜日にはない。はじめての人には、2件届けてから出して説明する（先に、品物と札の選び方を覚えてもらう）
  const fevOn = () => G.day > 0 && (!!save.tip.fev || G.served >= 2);
  function addFev(n) {
    if (G.fevT > 0 || mode !== 'play' || !fevOn()) return;
    G.fev = Math.min(FEV_MAX, G.fev + n * (cfg().fevK || 1));
    if (G.fev < FEV_MAX) return;
    G.fev = 0; G.fevMax = FEV_T + 4 * up('grav'); G.fevT = G.fevMax;
    alertBar('超重力タイム！', '得点2倍・待ち時間ストップ・吸いよせ', '#ff9cf0');
    fx.flash = 0.6; fx.shake = 10;
    burst(HX, HY, 40, ['#ff9cf0', '#ffe14d', '#b98cff', '#fff'], 340, { g: 0, d: 1.2 });
    window.Snd.fever(true); window.Snd.play('fever'); ach('fever'); wishUp('fever');
  }
  // 1件受けとってもらえたとき
  function settle(c, st, f) {
    G.ship.push({ type: f.type, stage: f.stage, skin: c.skin });
    if (G.ship.length > 16) G.ship.shift();
    const age = window.ITEM_AGE[f.type][f.stage];
    if (age) { G.yr += age[1]; G.yrDay += age[1]; save.yr += age[1]; } // 部長のまわりで進んだ時間
    save.total++; c.due = 0;
    if (c.kind !== 'boss' && f.stage > 0) save.mem[c.skin] = [f.type, f.stage]; // 次に来たとき、この品の話をする
    const dc = window.DECOS.find(q => q.at === save.total);
    if (dc) { later('屋上に「' + dc.n + '」がふえた', '#9ff0c0'); burst(dc.x, RY - 30, 24, ['#9ff0c0', '#fff', '#ffe14d'], 200, { up: 60 }); window.Snd.play('ach'); }
    store();
    if (c.queue.length) {
      const q = c.queue.shift();
      c.type = q.type; c.stage = q.stage; c.state = 'wait'; c.step++; c.swap = 0.35; c.warned = false;
      c.pat = Math.min(c.max, c.pat + c.max * 0.4);
      return;
    }
    c.state = st; c.t = 0; c.got = f.stage;
    if (c.kind === 'boss') bossEnd(true);
  }
  function spawn(i) {
    const d = cfg();
    let { type, stage } = newOrder(d), kind = '';
    if (d.all) kind = d.all;
    else if (d.kinds && !(G.day === 2 && firstVisit()) && G.spawned > (G.day < 5 ? 2 : 0) && Math.random() < 0.4) { // 月〜金の最初の3人は、ふつうのお客さん。はじめての水曜日は、風と山なりを覚える日なので、変なお客さんは来ない
      const k = firstVisit() ? d.kinds[0] : pick(d.kinds); // はじめての曜日は、変なお客さんも1種類だけ
      if (!G.cust.some(c => c && c.kind === k)) kind = k;
    }
    const seq0 = G.seqI;
    if (d.seq && G.seqI < d.seq.length) stage = d.seq[G.seqI++];
    // はじめての火曜日の3人は、かならずちがう品をたのむ（札を選ぶ意味が、最初の2件で分かるように）
    if (d.intro && firstVisit() && G.spawned < d.intro.length) { const q = d.intro[G.spawned]; type = q[0]; stage = q[1]; }
    // 月〜木の最後の1件は、その曜日の代表の品を4周。町の異変まで見てもらう
    if (d.fin && pend() >= d.quota - 1 && !orders().some(c => c.kind === 'fin')) {
      type = d.fin; stage = 4; kind = 'fin';
      G.lastSaid = true; // 「さいごは4周」は、お客さん本人が言う（部長は、品物が回っているあいだ話せない）
    } else if (d.fin && kind === 'two' && pend() >= d.quota - 2) kind = ''; // さいごの注文のぶんを残す
    // 先の周をねらって回している最中に、ちょうど「いまの周」の注文が来ると、数字と案内が急に変わってしまう（「1/3周」が一瞬だけ「1/1周」と「いま！」になる）
    // 次の周に育つか、飛ばすまで、少しだけ待って来てもらう
    const it = G.item;
    if (it && it.mode === 'orbit' && it.stage > 0 && type === it.type && stage === it.stage && kind !== 'quiz' && goalOf(it) > it.stage) { G.seqI = seq0; G.spawnT[i] = 0.3; return; }
    const base = d.pat * (1 + 0.25 * up('pat')) * (G.day === 5 ? Math.max(0.42, 1 - G.served * 0.012) : 1) * (kind === 'rush' ? 0.6 : 1);
    const first = G.day === 0 && G.spawned === 0;
    const used = G.cust.filter(Boolean).map(c => c.skin);
    let skin = Math.floor(Math.random() * window.PEOPLE_N);
    for (let k = 0; k < 8 && used.includes(skin); k++) skin = Math.floor(Math.random() * window.PEOPLE_N);
    G.cust[i] = { type, stage, skin, pat: base, max: base, free: first, state: 'in', t: 0, wt: 0, swap: 0, kind, queue: kind === 'two' ? [newOrder(d)] : [], step: 1, warned: false, hop: rnd(0, 6) };
    G.spawned++;
    // 前にも来た人は、ときどき受けとった品をつれてきて、そのあとの話をする（見た目だけ）
    const m = save.mem[skin], pet = !kind && G.spawned > 2 && Array.isArray(m) && window.ITEMS[m[0]] && m[1] >= 1 && m[1] <= 4 && Math.random() < 0.45;
    let hi = kind === 'fin' ? 'さいごは4周でね！' : kind ? KIND[kind].hi : window.ITEM_ASK[type][stage];
    if (pet) { const n = window.ITEMS[m[0]].st[m[1]]; G.cust[i].pet = m; hi = pick(['この前の' + n + '、元気です', n + 'とくらしてます', 'うちの' + n + '、えらいの', n + 'もつれてきた', n + '、町で人気です']); }
    if (G.bannerT > 0) fx.pops = fx.pops.filter(p => !p.bub); // 曜日の見出しを読んでいるあいだ、ひとことは1つだけ
    // ほしい理由をひとこと。まん中の人は、となりと重ならないように少し上（低い画面では、操作の案内とぶつかるので上げない）
    talk(hi, X(SLOT[i]), RY - (i === 1 && RY - 112 - guideY() > 25 ? 112 : 84), kind === 'fin' ? 3 : pet ? 2.4 : 1.9);
    if (KIND_TIP[kind]) tipOnce('k_' + kind, KIND_TIP[kind][0], KIND_TIP[kind][1]);
    if (!waiting().some(c => c.type === G.hand)) pickHand();
  }
  // その場所に、このあと次のお客さんが来るか（床の「次の人」の印も、これで決める）
  function slotOpen(i) {
    const d = cfg();
    if (!d.slots.includes(i) || lastThrow()) return false;
    if (d.boss && (G.bossDue || G.bossOn || G.bossDone)) return false;
    if (i === 0 && G.day > 0 && firstVisit() && G.served < 2) return false; // はじめての曜日は2人から。2件届けたら3人になる
    if (G.day === 0 && G.served < 1 && G.spawned > 0) return false; // 月曜日の最初は1人だけ
    return !(d.fin && pend() >= d.quota); // もう足りているなら、次の人は来ない
  }
  function updateCust(dt) {
    const d = cfg(), hold = tipHold();
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i];
      if (!c) {
        if (mode !== 'play') continue;
        if (G.bossDue && i === 1) { G.spawnT[1] -= dt; if (G.spawnT[1] <= 0) spawnBoss(); continue; }
        if (!slotOpen(i)) continue;
        // はじめての曜日の3人目は、2件目の得点・お礼・説明の帯が消えてから来る（読むものを1つずつにする）
        // ただし、続けて投げる人では説明の番がなかなか来ないので、それを待つのは合わせて5秒まで
        if (i === 0 && G.day > 0 && firstVisit() && orders().length) {
          if (alertMsg || fx.pops.some(p => p.cus)) continue;
          if (G.thirdT < 5 && (tipQ.length || fx.pops.some(p => p.bub))) { G.thirdT += dt; continue; }
        }
        G.spawnT[i] -= dt;
        if (G.spawnT[i] <= 0) spawn(i);
        continue;
      }
      c.t += dt;
      if (c.state === 'in' && c.t > 0.35) { c.state = 'wait'; c.t = 0; }
      if (c.state === 'wait' && !(c.kind === 'walk' && due(c))) c.wt += dt; // うろうろする人も、品物が飛んでくるあいだは止まって待つ（金色で離したのに外れない）
      c.swap = Math.max(0, c.swap - dt);
      // 気まぐれな人は、9秒ごとに周回数を変える（その品を投げている間は変えない）
      if (c.kind === 'mood' && c.state === 'wait' && mode === 'play' && G.fevT <= 0) {
        const busy = (G.item && G.item.type === c.type) || G.fly.some(f => f.type === c.type);
        c.mt = busy ? Math.min(c.mt || 0, 7.4) : (c.mt || 0) + dt;
        if (c.mt > 9) {
          const lo = d.min || 1, n = d.max - lo + 1;
          c.stage = lo + (c.stage - lo + 1 + Math.floor(Math.random() * (n - 1))) % n;
          c.mt = 0; c.swap = 0.35;
          talk('やっぱり' + c.stage + '周で', cx(i), RY - 84);
          window.Snd.play('mood');
        }
      }
      if (c.state === 'wait' && mode === 'play' && !c.free && G.fevT <= 0 && !due(c) && !hold && G.bannerT <= 0 && !lastThrow()) { // 曜日の見出しを読んでいるあいだと、飛んでくる品物が見えているあいだは待ってくれる
        c.pat -= dt;
        if (c.pat <= 0 && ripe(c)) c.pat = 0.01; // 注文どおりの品が目の前で回っているあいだは、帰らずにねばる（離す直前に帰られない）
        if (c.pat < c.max * 0.25 && !c.warned) { c.warned = true; talk('まだ〜？', cx(i), headY(c)); }
        if (c.pat <= 0) {
          c.state = 'mad'; c.t = 0; breakCombo(); G.leaveN++;
          talk('もう帰る…', cx(i), headY(c), 1.4);
          window.Snd.play('sigh');
          burst(cx(i), RY - 50, 16, ['#d8d2ea', '#a79cc8'], 60, { suck: 1, d: 1.6 });
          addFat('ため息も食べちゃう', 'お客さんが帰って、星が1つ消えた');
          if (c.kind === 'boss' && mode === 'play') { addFat('やけ食いだ…'); if (mode === 'play') { bossEnd(false); checkClear(); } }
          if (mode === 'play') { pickHand(); recall(); }
        }
      }
      const ride = c.state === 'happy' && rides(c);
      if ((c.state === 'happy' || c.state === 'meh' || c.state === 'mad') && c.t > (ride ? RIDE_T : LEAVE_T)) { G.cust[i] = null; G.spawnT[i] = 0.1; } // お礼を言いおわるまで見せ、そのぶん次の人を早く呼ぶ
    }
  }
  // コンボが切れたとき。3つ以上つづいていたら、切れたことを知らせる
  function breakCombo() {
    if (G.combo >= 3 && mode === 'play') pop(G.combo + 'コンボで途切れた', X(PX), RY - 116, 14, '#d8d2ea', 1.3).brk = true;
    G.combo = 0; G.bullRow = 0; heatNow();
    if (G.wish && G.wish.k === 'combo' && !G.wish.done) G.wish.n = 0;
  }
  // 左上の「ねらえる星」の位置と、星が消えたときの知らせ（月〜金）
  const hudStarX = i => 95 + i * 17, HUD_Y = 70; // 「ねらえる星」は14pxで右はしが82。星は85から139まで
  function loseStar(i, why) {
    if (G.day > 4 || mode !== 'play') return;
    toast(why, '#ffd0dc');
    burst(hudStarX(i), HUD_Y, 14, ['#ffd23e', '#fff', '#8a7f9c'], 110, { g: 200, d: 0.9, r: 4 });
  }
  function addFat(txt, why) {
    if (mode !== 'play' || lastThrow()) return;
    const first = !save.tip.eat; // はじめてのときは、すぐ下の説明の帯が出るので、部長は黙っている
    G.fat++; G.ate++;
    G.eatT = 0.6; fx.shake = 8; G.meterT = 2.6;
    if (G.fat < fatMax()) tipOnce('eat', '部長が太った！', '上の「食べすぎ」が満タンだと、屋上が消える', '#ff9cc2', true);
    if (G.fat >= fatMax()) {
      mode = 'over'; G.endT = 0; G.item = null; G.queued = false; G.fly = []; G.crow = null; G.bag = null; G.fevT = 0; alertMsg = null;
      G.flipT = 0; G.m = G.dir; // 逆回転のとちゅうで満タンになっても、左右がつぶれたまま止まらないように
      toasts = []; tipQ.length = 0; // 屋上が消える場面に、操作の案内やお知らせを残さない
      fx.pops = fx.pops.filter(p => !p.hint && !p.top);
      for (const p of fx.pops) p.d = Math.min(p.d, Math.max(0, p.t) + 0.7); // お客さんが吸いこまれたあとに、ひとことや得点だけが浮いて残らないように
      say('あ、とまらない…', 3);
      window.Snd.music(false); window.Snd.play('over'); buzz([40, 60, 40, 60, 180]);
      $('bPause').hidden = true;
    } else {
      if (!first) say(G.fat === fatMax() - 1 ? 'おなか…限界…' : txt, 2);
      if (G.ate === 1) loseStar(1, why || 'つまみ食いで、星が1つ消えた');
    }
  }

  // ===== 投げる・回す・離す =====
  function press(x, y) {
    if (mode === 'title') {
      // 部長をさわると返事、まわりの軌道をさわるとそのまま始まる
      const q = Math.hypot(x - HX, y - HY);
      if (q < hr() + 12) { say(pick(['部長です', 'まわすと育つよ', '食べてないよ', '時間、いる？']), 1.6); G.eatT = 0.4; }
      else if (q < R0 + 36) { window.Snd.play('ui'); newRun(save.day); }
      return;
    }
    // クリアや消滅の演出は、タップで早送りできる
    if (mode === 'clear' && G.endT > (G.day === 4 ? 3.2 : 1.6 + G.starLag)) { G.endT = 99; return; }
    if (mode === 'over' && G.endT > 1.2) { G.endT = 99; return; }
    if (mode !== 'play') return;
    if (!byKey) fx.rings.push({ x, y, t: 0.1, c: '#fff' }); // さわった所に小さな輪（押せたことが分かるように）
    const o = G.item, card = y > RY + 4 ? cardAt(x) : null;
    // 短いタップで回しているとき：次のタップで飛ばす。育つ前なら、札で品物を取りかえられる
    if (o && o.latch && o.mode !== 'back') {
      if (card && !o.stage && card.type !== o.type) {
        if (cardTip()) seenTip('card');
        setHand(card.type); o.type = card.type; o.popT = 0.25;
        pop(window.ITEMS[card.type].name + 'にする', o.x, o.y - 34, 15, '#ffe9a8', 0.9);
        window.Snd.play('ui');
        return;
      }
      // 育ったあとに、ちがう品の札を押したときは、選びなおすつもりのタップ。届かないなら飛ばさない（コンボを切らない）
      if (card && card.type !== o.type && o.mode === 'orbit' && o.stage > 0 && !release(o).hit) {
        if (tooEarly(o)) hint(earlyText(o), o); // まだ飛ばせない周では「飛ばそう」と言わない
        else hint(holdText(o)).seed = true; // 次の周に育ったら、古い案内は消す
        window.Snd.play('ui');
        return;
      }
      if (o.mode === 'orbit' && o.stage > 0) { if (tooEarly(o)) refuse(o); else fling(o); return; }
      o.latch = false; o.again = true; G.down = true;
      return;
    }
    G.down = true; G.queued = true;
    if (card && (!o || o.mode === 'back')) { // 品物が手もとへもどる途中でも選べる
      if (cardTip()) seenTip('card');
      if (G.hand !== card.type) popHand(window.ITEMS[card.type].name + 'にする', 15, '#ffe9a8', 0.9);
      setHand(card.type); G.chose = card.type;
    }
  }
  function cardAt(x) {
    for (let i = 0; i < 3; i++) if (active(G.cust[i]) && !due(G.cust[i]) && Math.abs(x - X(SLOT[i])) < 47) return G.cust[i];
    return null;
  }
  // 品物を手もとにもどす
  function reel(o) { o.mode = 'back'; o.t = 0; o.fx = o.x; o.fy = o.y; o.stage = 0; o.warn = false; o.trail = []; }
  // 回しているあいだに、ほしい人がいなくなったら、手もとにもどす（食べられたり、コンボが切れたりしない）
  function recall() {
    const o = G.item;
    if (!o || o.mode === 'back') return;
    const same = waiting().filter(c => c.type === o.type);
    // 同じ品を待つ人が残っていても、ねらっていた注文がなくなり、もう若い周の注文しかないなら、届けようがないのでもどす
    // 自分で回しすぎたとき（その前から、ねらう注文がない）は、もどさない
    const lost = o.want > 0 && !goalOf(o) && !same.some(c => c.kind === 'quiz');
    if (same.length && !lost) return;
    reel(o);
    G.queued = G.down; // 押したままの人は、次のお客さんの品をそのまま投げられる
    fx.pops = fx.pops.filter(p => !p.hint);
    popHand('注文がなくなり、手もとへ', 14, '#ffe9a8', 1.6); // 急にもどるので、わけもそえる
  }
  function launch() {
    const tapped = !G.down; // もう指を離しているなら、次のタップで飛ばす
    G.queued = false; G.tapQ = 0;
    if (!waiting().some(c => c.type === G.hand)) pickHand(); // だれも待っていない品は投げない
    fx.pops = fx.pops.filter(p => !p.hint); // 投げる前の案内は、もう古い
    G.chose = '';
    G.item = { type: G.hand, stage: 0, mode: 'intro', t: 0, a: PI, x: X(PX), y: handY(), spin: 0, trail: [], latch: tapped, slowK: 1 };
    if (tapped) latchHint();
    if (!G.sayKey) G.sayT = Math.min(G.sayT, 0.25); // 部長のひとことは、ここでおしまい。飛ばしたあとに、残りが一瞬だけ出ないように
    G.bannerT = Math.min(G.bannerT, 0.6); // 投げはじめたら、曜日の見出しは早めにどく（軌道を隠さない）
    window.Snd.play('launch');
  }
  // タップで回しはじめたときの案内。慣れたらもう出さない
  // はじめのうちは、早いタップでは飛ばない（tooEarly）ので、「次のタップで飛ばす」とは言わない
  function latchHint() {
    if (++G.latchN > 2) return;
    hint(latchText());
  }
  const latchText = () => novice() && G.day < 5 ? '回ってるよ。金色の帯でタップ' : '回ってるよ。次のタップで飛ばす';
  function unpress() {
    const o = G.item;
    // すぐ離した短いタップも覚えておき、投げられるようになったら投げる
    // 品物が手もとにもどってくる途中のタップも、同じように覚えておく
    if (G.queued && (!o || o.mode === 'back') && mode === 'play') G.tapQ = 0.9;
    G.down = false; G.queued = false;
    if (mode !== 'play' || !o || o.latch || o.mode === 'back') return;
    // まだ1段階も育っていないうちに離したら、そのまま回しつづける（次のタップで飛ばす）
    // もう一度タップした人には、飛ばない理由を出す（「次のタップで飛ばす」のくり返しでは、食いちがう）
    if (o.mode === 'intro' || !o.stage) { o.latch = true; if (o.again) hint('まだ育っていない。もう少し待って').seed = true; else latchHint(); return; }
    if (tooEarly(o)) { o.latch = true; G.latchN++; refuse(o); return; }
    fling(o);
  }
  // 早すぎたときの案内。金色の帯が見えているときは、いつ押せばいいかまで1つの文で言う（そのあいだ、帯の横の「ここでタップ」は休む）。まだ出ていないときは残りの周を教える
  function earlyText(o) {
    const n = goalOf(o) - o.stage;
    if (n <= 0) return zoneC.o === o && zoneC.list.some(z => z.left === 0 && o.a < z.a1) ? 'まだ早い！ 金色の帯でタップ' : 'まだ早い！ もう少し待って'; // いまの周をねらっているあいだは、先の注文の話をしない
    // 1つめの注文を通りすぎたあとは、「早い」ではなく、次にねらう注文までの周を言う
    return passedText(o, n) || 'まだ早い！ あと' + n + '周';
  }
  // 品物のふちが、金色の帯のはじまりに触れているか（中心が帯に入るまでの、0.2秒ほど）。見た目ではもう帯の上なので「まだ早い！」と言わない
  function atBand(o) {
    if (zoneC.o !== o || zoneC.st !== o.stage) return false;
    return zoneC.list.some(z => z.left === 0 && o.a < z.a1 && (z.a0 - o.a) * (o.r || R0) < 26);
  }
  // 早い離しを止めるとき。帯に触れているなら、その1回を覚えておき、帯に入ったら飛ばす（updateItem）。まだ遠ければ、わけを出す
  function refuse(o) {
    if (atBand(o)) o.soon = true;
    else hint(earlyText(o), o);
  }
  // 育った品物を回しているときに、ちがう品の札を押した人への案内。まだ届く注文があるなら「飛ばそう」と言わない（飛ばすと外れてしまう）
  function holdText(o) {
    const goal = goalOf(o);
    if (!goal) return '先に、いまの品を飛ばそう';
    return goal > o.stage ? 'いまの品は、あと' + (goal - o.stage) + '周。待ってね' : '点線が金色になったらタップ';
  }
  // 1つめの注文を通りすぎたあとの案内。「3周の人」と言って、どの札をねらうのかが分かるようにする（通りすぎていなければ空）
  // drawTip と earlyText の両方で使い、同じ場面で言い方が変わらないようにする
  // 通りすぎた人が待っているあいだは、次の周に入っても同じ言い方を続ける（「つぎは3周の人」が、とちゅうで「まだ早い！」に戻らない）
  // いまの品物では、もう間に合わない注文か（別の品物を投げれば、まだ届けられる）。札の「あとで」と、下の案内の両方で使う
  const gone = (c, o) => c.type === o.type && c.kind !== 'quiz' && (c.stage < o.stage || spent(c));
  function passedText(o, n) {
    return waiting().some(c => gone(c, o)) ? 'つぎは' + (o.stage + n) + '周の人。あと' + n + '周' : '';
  }
  // 軌道の下に出す短い案内。前の案内とは入れかえる（出ているあいだ、drawTip の案内は休む）
  // 低い画面では、お客さんの吹き出しにかからない高さまで上げる
  const guideY = () => Math.max(HY + R0 + 4, Math.min(lerp(HY + R0, RY - 84, 0.4), RY - 115));
  // early に品物を渡すと、出ているあいだも残りの周を数え直す（1周進んだのに「あと2周」のままにしない）
  function hint(s, early) {
    fx.pops = fx.pops.filter(p => !p.hint);
    const p = pop(s, HX, HY, 17, '#ffe9a8', 1.5);
    p.hint = true; p.early = early || null;
    return p;
  }
  // いま離したときの飛び方。金色のすぐ前とすぐ後は、間に合ったことにする
  function release(o) {
    // c は、受けとるはずのお客さん。飛んでいるあいだに、となりの人が近づいても、この人に届ける（land）
    const a = aim(o);
    if (a.hit) return { s: a.s, hit: true, c: G.cust[a.tgt] };
    if (stillOk(o)) return { s: o.gold, hit: true, c: active(o.goldC) && !due(o.goldC) ? o.goldC : null };
    const p = { type: o.type, stage: o.stage, a: o.a + orbitSpeed(o.a, (o.a - PI) / TAU, o.slowK, o.lobK) * (novice() ? 0.12 : 0.07), x: 0, y: 0 };
    orbitPos(p, maxLaps());
    const b = aim(p);
    return b.hit && b.taught ? { s: b.s, hit: true, c: G.cust[b.tgt] } : { s: a.s, hit: false, c: null };
  }
  // 月曜日の最初の3件は、金色の帯より前に離しても飛ばさない（1周・2周・3周を1回ずつ成功させる）
  // そのあとも、月・火曜日に続けて外している人には、当たるまで同じ手助けをする
  const coach = () => G.missRow >= (G.day === 0 ? 2 : 3);
  const finale = () => G.day < 2 && orders().some(c => c.kind === 'fin'); // 月・火曜日は、さいごの4周の注文でも手助けする
  function tooEarly(o) {
    if (!novice() || !((G.day === 0 && G.served < 3) || finale() || coach())) return false;
    const ahead = waiting().some(q => q.type === o.type && q.stage > o.stage) || zones(o).some(z => z.left === 0 && o.a < z.a0);
    return ahead && !release(o).hit;
  }
  function fling(o) {
    G.down = false; G.queued = false;
    if (alertMsg && alertMsg.tip) alertMsg.t = Math.max(alertMsg.t, alertMsg.d - 0.2); // 説明の帯は、品物が届く前に片づける（得点の文字と重ねない）
    fx.pops = fx.pops.filter(p => !p.hint); // 回している間の案内は、飛ばしたら消す
    const r = release(o), s = r.s;
    // その曜日をしめくくる1件は、スローで見せる
    const c = r.c, d = cfg();
    const last = !!c && !c.queue.length && G.day < 5 && !G.fly.length && (c.kind === 'boss' || (!d.boss && G.served === d.quota - 1));
    if (last) { fx.pops = fx.pops.filter(p => !p.top); popTop('これで最後！', topY(), 24, '#ffe14d', 1); }
    G.fly.push({ last, hit: r.hit, to: c, late: !!o.warn, n0: G.perfect, type: o.type, stage: o.stage, pts: s.pts, end: s.end, lx: s.x, t: 0, x: o.x, y: o.y, spin: o.spin, a: wrapA(o.a), lob: s.pts.length / 2 / 60 > 1.35, dead: false });
    G.item = null; G.cool = 0.2;
    window.Snd.play('fling');
    // 届くお客さんは「配達中」にして、手もちを次の人の品へ切りかえる
    if (c) { c.due = T + s.pts.length / 120 + 0.1; pickHand(); }
    if (c && G.fly[G.fly.length - 1].lob) { say(pick(['たかーい！', 'おーい、もどってこーい', '首がいたい。首ないけど']), 1.8); window.Snd.play('lob'); }
    burst(o.x, o.y, r.hit ? 16 : 8, r.hit ? ['#ffe14d', '#fff'] : ['#fff', window.ITEMS[o.type].col], r.hit ? 170 : 90, { g: 0, d: 0.5 });
    if (r.hit) fx.rings.push({ x: o.x, y: o.y, t: 0.05, c: '#ffe14d' }); // うまく離せたことが、離した瞬間に分かるように
  }
  const V0 = 540; // 離したときの速さ
  // lean のときは軌跡を残さず、落ちる所だけ調べる（軽い）
  function shot(o, lean) {
    let x = o.x, y = o.y, vx = -Math.sin(o.a) * V0 * G.m, vy = Math.cos(o.a) * V0;
    const pts = lean === true ? null : [], dt = 1 / 60, h2 = Math.pow(hr() - 4, 2), ly = landY();
    // 超重力タイム中は、注文どおりの品がお客さんへ吸いよせられる
    const home = G.fevT > 0 ? G.cust.findIndex(c => active(c) && !due(c) && c.type === o.type && c.stage === o.stage) : -1; // 配達中の人には吸いよせない
    const hx = home >= 0 ? cx(home) : 0, over = vy < -260; // 高く投げた品物は、部長の手前を通りこして落ちてくる
    for (let i = 0; i < 260; i++) {
      vy += 500 * dt; vx += G.wind * dt;
      if (home >= 0 && vy > 0 && i > 4) vx += ((hx - x) * 8 - vx) * 0.12;
      x += vx * dt; y += vy * dt;
      if (pts) pts.push(x, y);
      if (x < -40 || x > W + 40) return { pts, end: 'out', x };
      const dx = x - HX, dy = y - HY;
      if (!over && dx * dx + dy * dy < h2) return { pts, end: 'hole', x };
      if (y >= ly && vy > 0) return { pts, end: 'floor', x };
    }
    return { pts, end: 'out', x };
  }
  function targetAt(lx) {
    let best = -1, bd = 47 + 9 * up('net') + (G.day === 0 ? 14 : 0); // 月曜日は広めに受けとる
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i];
      if (!c || (c.state !== 'wait' && c.state !== 'in')) continue;
      const d = Math.abs(cx(i) - lx);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  // いま離したらどうなるか
  function aim(o) {
    const s = shot(o), tgt = s.end === 'floor' ? targetAt(s.x) : -1, c = tgt >= 0 ? G.cust[tgt] : null;
    const hit = !!c && !due(c) && c.type === o.type && c.stage === o.stage; // もう配達中の人へ重ねて投げても、成功にはならない
    // 反対側（左）で上向きに離すと、高く飛んで、たまたま届く角度がある。水色の印が出ないとき（月曜日など）は、金色にも、次の猶予にも数えない
    // その角度でほんとうに離したなら、届くことは変わらない
    const high = Math.cos(o.a) * V0 < -260, taught = !high || G.fevT > 0 || (hit && lobOn() && lobFor(c, o));
    return { s, tgt, hit, taught, ok: hit && taught && c.kind !== 'quiz' }; // 「なぞ」の注文は、金色で答えを教えない
  }
  // 離しどきの帯：注文の周回数になる周で、お客さんに届く角度の範囲を調べる
  function scanBand(o, i, stage, base) {
    const p = { type: o.type, stage, a: 0, x: 0, y: 0 }, mid = cx(i);
    let a0 = null, a1 = 0, ac = null, bx = 0; // ac は、お客さんのまん中に落ちる角度（どまんなか）
    for (let d = -1.3; d <= 1.3; d += 0.05) {
      p.a = base + d; orbitPos(p, maxLaps());
      const s = shot(p, true);
      if (s.end === 'floor' && targetAt(s.x) === i) {
        if (a0 === null) a0 = p.a;
        else if (ac === null && (bx - mid) * (s.x - mid) <= 0) ac = lerp(a1, p.a, s.x === bx ? 0 : (mid - bx) / (s.x - bx));
        a1 = p.a; bx = s.x;
      } else if (a0 !== null) break;
    }
    return a0 === null ? null : { a0, a1, ac };
  }
  function zones(o) {
    const out = [];
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i];
      if (!active(c) || c.type !== o.type || c.kind === 'quiz' || due(c)) continue;
      const left = c.stage - o.stage, base = TAU * (c.stage + (o.off || 0)), gone = o.a > base + 1.4;
      if (left < 0 || left > 1) continue;
      let b = gone ? null : scanBand(o, i, c.stage, base), again = false;
      // 4周の品はそれ以上育たないので、のがしても、飲みこまれる前にもう1回だけねらえる（again）
      if (c.stage === 4 && !left && (gone || (b && o.a > b.a1)) && (base + TAU + 0.6 - PI) / TAU < maxLaps()) { b = scanBand(o, i, 4, base + TAU); again = true; }
      if (b) out.push({ a0: b.a0, a1: b.a1, left, stage: c.stage, i, ac: b.ac, again });
    }
    return out;
  }
  // 山なり配達：金色の帯の半周あと、反対側で離すと高く飛んで届く。金色をのがしたときの、2回めのチャンスにもなる
  // はじめての火曜日は、札えらびと超重力ゲージだけを覚えてもらう。山なりは、次の水曜日から
  const lobOn = () => G.day > 0 && !!(save.tip.lob || (G.day === 1 ? !firstVisit() && G.served >= 4 : G.served >= 2));
  const lobFor = (c, o) => active(c) && c.type === o.type && c.stage === o.stage && c.kind !== 'quiz' && c.kind !== 'walk' && !due(c);
  function lobZones(o) {
    const out = [];
    if (!lobOn() || !o.stage) return out;
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i], base = PI + TAU * (o.stage + (o.off || 0));
      if (!lobFor(c, o) || o.a > base + 0.5 || (base + 0.2 - PI) / TAU > maxLaps()) continue;
      const p = { type: o.type, stage: o.stage, a: 0, x: 0, y: 0 };
      let a0 = null, a1 = 0;
      for (let d = -0.3; d <= 0.46; d += 0.015) {
        p.a = base + d; orbitPos(p, maxLaps());
        const s = shot(p, true);
        if (s.end === 'floor' && targetAt(s.x) === i) { if (a0 === null) a0 = p.a; a1 = p.a; } else if (a0 !== null) break;
      }
      if (a0 !== null) out.push({ a0, a1, i });
    }
    return out;
  }
  // 軌道の上に出る物。star=時のしずく（得点とゲージ）、clock=さかさ時計（1段階若返る）
  function spawnOrb() {
    const hi = orders().reduce((m, c) => Math.max(m, c.stage), 0);
    if (cfg().clock && hi && Math.random() < 0.42) G.orb = { k: 'clock', laps: hi - 0.25, t: 0 };
    else if (hi >= 2) G.orb = { k: 'star', laps: 1 + Math.floor(Math.random() * (hi - 1)), t: 0 };
    else { G.orbT = 1.5; return; }
    if (G.orb.k === 'star') tipOnce('star', '時のしずく', '書いてある周に通ると、得点とゲージ');
    else tipOnce('clock', 'さかさ時計', '通ると1段階若返る。そのぶん多く回そう', '#9ff0c0');
  }
  function orbPos(b) {
    const a = PI + b.laps * TAU, r = lerp(R0, hr() + 9, Math.pow(clamp(b.laps / maxLaps(), 0, 1), 1.15));
    return [HX + Math.cos(a) * r * G.m, HY + Math.sin(a) * r];
  }
  function takeOrb(o) {
    const b = G.orb;
    G.orb = null; G.orbT = rnd(5, 9) * orbK();
    if (b.k === 'star') {
      const pts = Math.round((up('dew') ? 40 : 20) * Math.pow(1.3, up('score')) * (G.fevT > 0 ? 2 : 1)) * 10;
      G.score += pts;
      pop('時のしずく +' + pts, o.x, o.y + 30, 17, '#9ff0ff', 1.1);
      burst(o.x, o.y, 20, ['#9ff0ff', '#fff', '#ffe14d'], 190, { g: 0, d: 0.9 });
      window.Snd.play('star'); addFev(1); wishUp('star');
    } else {
      o.off = (o.off || 0) + 1; o.stage = Math.max(0, o.stage - 1); o.popT = 0.3;
      pop('若返った！', HX, HY + hr() + 40, 21, '#9ff0c0', 1.1);
      burst(o.x, o.y, 20, ['#9ff0c0', '#fff', '#8be07a'], 170, { g: 0, d: 0.9 });
      window.Snd.play('clock');
    }
    fx.rings.push({ x: o.x, y: o.y, t: 0, c: '#fff' });
  }
  // lk は山なりをねらえる周だけ 1 になり、反対側でもゆっくりになる
  function orbitSpeed(a, laps, sk, lk) {
    const le = lk ? clamp(1 - Math.max(0, Math.abs(wrapA(a - PI - 0.08)) - 0.14) / 0.5, 0, 1) : 0;
    const lob = 1 - (lk || 0) * (0.68 + 0.05 * up('slow')) * le * le * (3 - 2 * le);
    // お客さんへ届く角度のあたりは、ずっとゆっくり（月曜日はさらに広く、おそく）。sk が小さい周は、あまりゆっくりにしない
    const flat = G.day === 0 ? 0.32 : 0.2;
    const z = clamp(1 - Math.max(0, Math.abs(wrapA(a) - 0.3) - flat) / 0.95, 0, 1), sm = z * z * (3 - 2 * z) * (sk === undefined ? 1 : sk);
    const slow = 0.61 + 0.09 * up('slow') + ([0.13, 0.07, 0.03][G.day] || (novice() ? 0.07 : 0)); // 水曜日まで、少しずつ速くなる
    const day = 1 + (G.day === 5 ? Math.min(0.25, G.served * 0.006) : (G.day === 6 ? 2 : G.day) * 0.02);
    return 3.6 * day * (1 + 0.1 * laps) * (1 + (0.3 * up('fast') + (G.fevT > 0 ? 0.35 : 0)) * (1 - sm)) * (1 - slow * sm) * lob;
  }
  function orbitPos(o, ml) {
    const laps = (o.a - PI) / TAU;
    const r = lerp(R0, hr() + 9, Math.pow(clamp(laps / ml, 0, 1), 1.15));
    o.r = r;
    o.x = HX + Math.cos(o.a) * r * G.m;
    o.y = HY + Math.sin(o.a) * r;
    return laps;
  }
  const stageOf = (a, off) => clamp(Math.floor((a - PI * 1.5) / TAU) + 1 - (off || 0), 0, 4);

  function updateItem(dt) {
    const o = G.item;
    if (!o) return;
    o.t += dt; o.spin += dt * 2.4;
    if (o.mode === 'intro') {
      const k = clamp(o.t / 0.36, 0, 1), x0 = X(PX), y0 = handY(), x1 = HX - R0 * G.m, y1 = HY, cy = lerp(y0, y1, 0.35);
      const q = 1 - k;
      o.x = q * q * x0 + 2 * q * k * x1 + k * k * x1;
      o.y = q * q * y0 + 2 * q * k * cy + k * k * y1;
      if (k >= 1) { o.mode = 'orbit'; o.a = PI; }
    } else if (o.mode === 'back') {
      const k = clamp(o.t / 0.22, 0, 1);
      o.x = lerp(o.fx, X(PX), k); o.y = lerp(o.fy, handY(), k);
      if (k >= 1) G.item = null;
    } else {
      const ml = maxLaps(), l0 = (o.a - PI) / TAU;
      // まだ若すぎる周は、ゆっくりにせず一気に回す。注文の周になると時間がゆるむ
      // 通りすぎた注文は数えない（goalOf）。1周と3周の注文で1周を見送ったら、だれにも届かない2周めは早く回す
      const w = waiting().filter(c => c.type === o.type), aimN = goalOf(o), young = aimN > o.stage && !w.some(c => c.kind === 'quiz');
      o.slowK = lerp(o.slowK === undefined ? 1 : o.slowK, young ? 0.35 : 1, Math.min(1, dt * 9));
      o.lobK = lerp(o.lobK || 0, lobOn() && o.stage > 0 && w.some(c => lobFor(c, o)) ? 1 : 0, Math.min(1, dt * 9));
      // 注文まで2周以上あるあいだは、さらに早送り（待ち時間をへらす。月曜日の最初の2件は、ゆっくり覚える）
      // あと1周のときも、少しだけ早める（続けて外している人には、早めない）。注文の周に入ると、帯の手前でもとの速さにもどる
      const rush = young && (G.day > 0 || G.served >= 2), farTo = !rush ? 0 : aimN - o.stage >= 2 ? 1 : coach() ? 0 : 0.4;
      o.farK = lerp(o.farK || 0, farTo, Math.min(1, dt * 7));
      o.a += orbitSpeed(o.a, l0, o.slowK, o.lobK) * (1 + 0.4 * o.farK) * dt;
      const laps = orbitPos(o, ml);
      // 周回数の文字を出す側（1=右、-1=左）。部長と重ならないように、いつも外側へ
      o.tag = lerp(o.tag === undefined ? -G.m : o.tag, o.x > HX ? 1 : -1, Math.min(1, dt * 16));
      if (G.orb && l0 < G.orb.laps && laps >= G.orb.laps) takeOrb(o);
      const s = stageOf(o.a, o.off);
      const gate = Math.floor((o.a - PI * 1.5) / TAU) + 1;
      if (s !== o.stage) {
        o.stage = s; o.popT = 0.3;
        window.Snd.play('lap', s);
        fx.pops = fx.pops.filter(p => !p.top && !p.seed); // 門の上の古い文字と入れかえる。育ったので「まだ育っていない」も消す
        // 図鑑カードやお知らせが出ているあいだは、変身の文字は出さない（同時に読むものを1つにする）。最後の姿だけは、重ならない高さに出す
        // 別の品物が山なりで飛んでいるあいだも出さない（どちらが育ったのか、まぎらわしい）
        // たった年数は、部長の名札だけに出す（同じ「80年後」を2か所に出さない）
        // とちゅうの姿の名前は、品物の上をついていき、門からはなれる前に消える（どの品物のことか分かるように）
        if (!G.fly.length && s === 4) popTop(window.ITEMS[o.type].st[s] + '！', topY(), 27, '#ffe14d', 1.3);
        else if (!G.fly.length && !toastOn()) {
          const p = popTop(window.ITEMS[o.type].st[s] + '！', topY(), 20, '#ffe14d', 0.6);
          p.fol = o; p.rise = 12;
        }
        if (s === 4) { // 最後の姿は、ひときわ派手に
          window.Snd.play('final'); fx.shake = Math.max(fx.shake, 4);
          burst(o.x, o.y, 22, ['#ffe14d', '#fff', '#ff9cf0'], 260, { g: 0, d: 0.9, r: 6 });
          fx.rings.push({ x: o.x, y: o.y, t: -0.12, c: '#fff' });
        }
        burst(o.x, o.y, 14, [window.ITEMS[o.type].col, '#fff', '#ffe14d'], 130, { g: 60, d: 0.8 });
        fx.rings.push({ x: o.x, y: o.y, t: 0, c: '#ffe14d' });
      } else if (gate >= 5 && !o.warn) {
        o.warn = true; G.eatT = 1.2;
        fx.pops = fx.pops.filter(p => !p.top);
        popTop('いただきまーす', topY(), 22, '#ff9cc2', 1.4); //回っている品物と重ならない、門の上に
      }
      o.want = goalOf(o); // いまねらっている注文の周。急になくなったかどうかを recall で見る
      o.popT = Math.max(0, (o.popT || 0) - dt);
      o.trail.push(o.x, o.y); if (o.trail.length > 36) o.trail.splice(0, 2);
      // 帯に触れたところで押した1回を、帯に入った瞬間に使う（refuse）。ねらう注文がなくなったら忘れる
      if (o.soon && o.want !== o.stage) o.soon = false;
      if (o.soon && aim(o).ok) { fling(o); return; }
      if (laps >= ml) {
        G.queued = false;
        if (G.rope > 0) {
          G.rope--; reel(o);
          pop('命づな、セーフ！', HX, HY + hr() + 40, 20, '#ffe9a8', 1.2); say('ちぇっ', 1.5); window.Snd.play('rope');
        } else { swallow(o); G.item = null; }
      }
    }
  }
  function swallow(o) {
    breakCombo();
    window.Snd.play('gulp'); buzz(60);
    burst(o.x, o.y, 18, [window.ITEMS[o.type].col, '#fff'], 120, { suck: 1, d: 1.2 });
    pop('ごっくん', HX, HY + hr() + 40, 20, '#ff9cc2'); // のぼっても、名札にかからない高さから
    // 月曜日、まだ1件も届けていないうちの1回めは練習あつかい
    if (G.day === 0 && G.served === 0 && !G.trial && mode === 'play') {
      G.trial = true; G.eatT = 0.6; G.meterT = 2.8;
      alertBar('部長が食べちゃった！', '今のは練習。次からは「食べすぎ」が増える', '#ff9cc2', 2.8);
      return;
    }
    G.eatN++;
    addFat(pick(['もぐ…あ、食べちゃった', 'つい…', window.ITEMS[o.type].st[o.stage] + '味だ']));
  }
  function updateFly(dt) {
    for (let i = G.fly.length - 1; i >= 0; i--) {
      const f = G.fly[i];
      f.t += dt; f.spin += dt * 8;
      const n = f.pts.length / 2, k = Math.min(n - 1, Math.floor(f.t * 60));
      f.x = f.pts[k * 2]; f.y = f.pts[k * 2 + 1];
      const c = G.crow;
      const b = G.bag;
      if (b && mode === 'play' && Math.hypot(b.x - f.x, b.y - f.y) < 31) {
        const pts = Math.round(20 * Math.pow(1.3, up('score')) * (G.fevT > 0 ? 2 : 1)) * 10;
        G.score += pts; G.bag = null; G.bagT = rnd(7, 12);
        popC('部費ゲット +' + pts, b.x, b.y - 26, 18, '#ffe14d', 1.1);
        liftPops();
        burst(b.x, b.y, 22, ['#ffd23e', '#fff2a0', '#fff'], 220, { up: 60 });
        window.Snd.play('bag'); ach('bag'); addFev(1); wishUp('bag');
      }
      const strong = c && !c.has && ((f.type === 'stone' && f.stage >= 2) || (f.type === 'cat' && f.stage >= 1));
      if (strong && mode === 'play' && Math.hypot(c.x - f.x, c.y - f.y) < 29) {
        G.score += 300; G.crow = null; G.crowT = rnd(8, 12);
        pop('カラス撃退 +300', c.x, c.y - 24, 18, '#ffe14d', 1.2);
        talk(f.type === 'cat' ? 'ネ、ネコだ！' : 'おもっ！', c.x, c.y + 18, 1.2);
        fx.pops[fx.pops.length - 1].flat = true; // カラスは上にいるので、下向きのしっぽは出さない
        burst(c.x, c.y, 18, ['#2b2440', '#8f86b5'], 200, { k: 1, r: 6 });
        window.Snd.play('bonk'); ach('crow');
      } else if (c && !c.has && mode === 'play' && Math.hypot(c.x - f.x, c.y - f.y) < 25) {
        c.has = { type: f.type, stage: f.stage };
        breakCombo(); window.Snd.play('caw');
        talk('もらった、カァ', c.x, c.y - 26);
        if (f.to) f.to.due = 0; // もう届かないので「配達中」をやめ、すぐ次を投げられるようにする
        G.fly.splice(i, 1); continue;
      }
      if (k >= n - 1) { G.fly.splice(i, 1); land(f); if (mode !== 'play') return; }
    }
  }
  function land(f) {
    if (f.end === 'hole') {
      if (G.rope > 0) { // 離すのが早くて口へ落ちたときも、命づなで助かる
        G.rope--;
        if (!G.item) { G.item = { type: f.type, a: PI, x: f.x, y: f.y, spin: 0 }; reel(G.item); }
        pop('命づな、セーフ！', HX, HY + hr() + 40, 20, '#ffe9a8', 1.2);
        say('ちぇっ', 1.5); window.Snd.play('rope');
        missed();
        return;
      }
      const eat0 = G.eatN;
      swallow(f);
      if (G.eatN > eat0) G.mouthN++; // 結果画面のコツ（advice）で使う。練習あつかいの1回は、eatN と同じく数えない
      if (mode !== 'play') return;
      missed(); // 続けて外したときの手助けにも数える
      if (f.a > -2.6 && f.a < 0) { // 門のあたりで離すと、部長の口へ落ちる
        fx.pops = fx.pops.filter(p => !p.top);
        popTop('離すのが早い！ 部長の口へ…', missY(), 16, '#ffe9a8', 1.5);
      }
      return;
    }
    if (f.end === 'out') {
      breakCombo(); missed();
      const why = f.a > -1.9 && f.a < 0 ? '離すのが早い！ ' : f.a > 1 ? '離すのがおそい！ ' : '';
      popTop(why + 'となりの町へ…', missY(), 16, '#ffe9a8', 1.5); // 部長や軌道と重ならない、門の上に出す
      return;
    }
    // 金色で離した品物は、ねらった人がまだいれば、かならずその人が受けとる
    // （飛んでいるあいだに、うろうろする人や新しく来た人が落ちる場所に近づいて、横から受けとってしまわないように）
    let i = active(f.to) ? G.cust.indexOf(f.to) : targetAt(f.lx);
    // 別の品物が飛んでくるのを待っている人は、外れた品物を受けとらない（先に受けとると、あとから届くぴったりの品が落ちてしまう）
    if (i >= 0 && G.cust[i] !== f.to && G.fly.some(q => q.to === G.cust[i])) i = -1;
    if (i < 0) { drop(f, f.lx); popC(missHint(f), f.lx, RY - 84, 15, '#ffe9a8', 1.4); liftPops(); return; } // お客さんの顔にかからない高さ
    judge(f, i);
  }
  // 床に落ちたとき、次にどうすればいいかを教える
  function missHint(f) {
    let w = orders().filter(c => c.type === f.type && c.kind !== 'quiz'); // 「なぞ」の答えは教えない
    if (!w.length) return 'ぽとっ';
    if (w.some(c => !due(c))) w = w.filter(c => !due(c)); // 配達中の人ではなく、これから届ける人の周を教える
    const same = w.find(c => c.stage === f.stage);
    if (!same) {
      const more = w.map(c => c.stage).filter(n => n > f.stage); // もっと回せば間に合う注文
      if (more.length) return 'まだ早い。あと' + (Math.min(...more) - f.stage) + '周';
      return '回しすぎ！ ' + Math.max(...w.map(c => c.stage)) + '周で離そう';
    }
    if (f.lob && lobOn()) return '山なりは、水色の印で離そう';
    if (f.lob || f.a < -1 || f.a > 1.5) return '点線が金色のときに離そう';
    // 早く離すほど、回転の向きの外側へ飛ぶ
    return (cx(G.cust.indexOf(same)) - f.lx) * G.m > 0 ? 'おしい！もう少し早く' : 'おしい！もう少しおそく';
  }
  function missed() {
    G.missRow++;
    if (novice() && G.missRow === (G.day === 0 ? 2 : 3)) say('早すぎたら、止めてあげる', 2.6, true);
  }
  function drop(f, x) {
    breakCombo(); missed(); window.Snd.play('drop');
    G.litter.push({ type: f.type, stage: f.stage, x: clamp(x, 16, W - 16), b: T });
    if (G.litter.length > 7) G.litter.shift();
  }
  // 落とし物が5つたまると、部長がまとめてかたづける（太らない）
  function sweep() {
    for (const l of G.litter) burst(l.x, RY - 10, 5, [window.ITEMS[l.type].col, '#fff'], 60, { suck: 1, d: 1.5 });
    G.litter = []; G.eatT = 0.5;
    say(pick(['落とし物は別腹。太らないよ', 'かたづけたよ。えらい？', '3秒ルール、3年ルール']), 2.4);
    window.Snd.play('sweep');
  }
  // 町の異変（見た目だけ）。from は届けたお客さんの位置。得点の文字と重ならないように、反対側へ、少しおくれて出す
  const WOW_LAG = 0.5;
  function startWow(type, stage, from) {
    const id = type + stage, w = window.WOWS[id];
    if (!w) return;
    if (G.wow && G.wow.fresh) moveIn(G.wow.type);
    // 低い画面でまだ続くときは、離しどきの帯にかかるので、帯の反対側のまま
    const last = G.day < 4 && G.served >= cfg().quota, far = last || RY - 233 > HY + 45;
    G.wow = { type, stage, t: -WOW_LAG, d: 3.2, sz: 1, x: far ? (from > HX ? 92 : 298) : HX + (92 - HX) * G.dir, fresh: stage === 4 && !resident(type) };
    G.wowS = w[1];
    G.stop = 0.14;
    window.Snd.play('wow');
    if (G.wowSeen[id]) return; // お知らせとひとことは、1つの曜日で1回だけ
    G.wowSeen[id] = 1;
    if (toasts.length < 6) toasts.push({ txt: w[0], col: '#ffe9a8', t: 0, d: 2.2, wow: true });
    // 本人のひとことは頭の上に。その日の最後だけ（まだ続くときは、上のお知らせだけにして、同時に出る文字をへらす）
    // 届けたお客さんのひとこと（1.5秒）と得点が消えてから話しはじめ、異変が消えるとき（2.7秒）に話しおわる
    if (w[2] && last) { talk(w[2], G.wow.x, RY - 236, 1.2); fx.pops[fx.pops.length - 1].t = -1.5; }
  }
  // 4周の品をはじめて届けると、異変のあと、その姿のままビルの屋上に住みつく（図鑑の記録から出すので、次に遊んでも残る）
  const resident = k => !!(save.zukan[k] && save.zukan[k][4]);
  const homeOf = k => { const b = city[HOMES[window.ITEM_KEYS.indexOf(k)]]; return [clamp(b[0] + b[1] / 2, 16, W - 16), RY - b[2] - 30]; };
  function moveIn(k) {
    if (mode !== 'play') return; // クリアの場面では、文字を重ねずに姿だけ出す
    const p = homeOf(k);
    popC(window.ITEMS[k].st[4] + 'が住みついた', p[0], p[1] - 22, 14, '#ffe9a8', 1.9);
    liftPops(); // お客さんのひとことに隠れない高さへ
    burst(p[0], p[1], 16, ['#ffe14d', '#fff', window.ITEMS[k].col], 120, { g: 60, d: 0.9 });
    window.Snd.play('star');
  }
  function drawResidents() {
    for (const k of window.ITEM_KEYS) {
      if (!resident(k) || (G.wow && G.wow.fresh && G.wow.type === k)) continue;
      const p = homeOf(k), i = window.ITEM_KEYS.indexOf(k);
      g.save();
      if (!bendTown(HOMES[i])) { g.restore(); continue; }
      g.translate(p[0], p[1] - Math.abs(Math.sin(T * 1.7 + i * 1.3)) * 2.5);
      window.drawItem(g, k, 4, 0.56, Math.sin(T * 1.3 + i) * 0.08); g.restore();
    }
  }
  function judge(f, i) {
    const c = G.cust[i], x = cx(i), y = RY - 60;
    const diff = f.stage - c.stage, mul = Math.pow(1.3, up('score')) * (G.fevT > 0 ? 2 : 1) * (c.kind === 'rush' || c.kind === 'quiz' || c.kind === 'mood' ? 1.5 : 1);
    if (f.type === c.type && diff === 0) {
      const bull = Math.abs(f.lx - x) < bullW();
      G.missRow = 0;
      // どまんなかを続けるほど、おまけが増える（50・100・150・200点まで）
      G.bullRow = bull ? G.bullRow + 1 : 0;
      G.bullTop = Math.max(G.bullTop, G.bullRow);
      const bullPt = 50 * Math.min(G.bullRow, 4);
      G.combo++; G.maxCombo = Math.max(G.maxCombo, G.combo); G.perfect++; G.served++;
      const pts = Math.round((100 * f.stage + clamp(c.pat / c.max, 0, 1) * 50 + bullPt + (f.lob ? 150 : 0) + Math.min(G.combo - 1, 15) * 20) * mul / 10) * 10;
      G.score += pts;
      // 山なりが飛んでいるあいだに、ほかの人へも届けていたら、おまけ
      if (f.lob && G.perfect - f.n0 > 1) { G.score += 200; popC('飛ぶ間にもう1件！ +200', x, y - 101, 17, '#9ff0ff', 1.5); }
      ach('first');
      if (G.day < 5) tipOnce('quota', '届いた！その調子', '左上の「お届け」が ' + cfg().quota + '/' + cfg().quota + ' になればクリア','#ffe14d', true);
      if (lobOn()) tipOnce('lob', '山なり配達', '水色の印で離すと、高く飛んで+150点', '#9ff0ff');
      G.joyT = 0.9;
      if (c.kind === 'quiz') ach('quiz');
      if (c.kind === 'mood') ach('mood');
      if (f.lob) ach('lob');
      if (G.combo >= 10) ach('combo');
      // 部長のお願い（settle で待ち時間が変わる前に数える）
      wishUp('combo');
      if (bull) { G.bullN++; wishUp('bull'); }
      if (f.lob) wishUp('lob');
      if (c.pat > c.max * 0.5) wishUp('quick');
      if (f.stage === 4) wishUp('old');
      settle(c, 'happy', f);
      fx.shake = Math.max(fx.shake, 5); fx.flash = Math.max(fx.flash, 0.25); G.stop = 0.08;
      fx.punch = bull || f.lob ? 1 : 0.55; fx.px = lerp(HX, x, 0.25); fx.py = y; // 寄る中心は画面のまん中寄りに（反対側の部員のうでが、画面の外へ切れないように）
      fx.rings.push({ x, y, t: 0, c: '#ffe14d' });
      burst(x, y, 26, ['#ff8fb8', '#ffd23e', '#fff', window.ITEMS[f.type].col], 230, { up: 90, k: 1, r: 6, d: 1.3 });
      popC('+' + pts, x, y - 52, 22, '#ffe14d', 1.1); // お客さんのひとことの、すぐ上
      const nice = G.combo >= 12 ? '時空がゆがむ！' : G.combo >= 8 ? '名人芸！' : G.combo >= 4 ? 'いい流れ！' : 'ぴったり！';
      // 5コンボの節目は「5コンボ！」が主役。低い画面ではほめ言葉と重なるので、得点だけにする
      const tight = G.combo % 5 === 0 && HY + hr() + 60 > y - 113;
      // もう次の品物を回しているときは、おまけの理由（どまんなか・山なり・ギリギリ）だけを出し、ただのほめ言葉は休む
      const plain = f.lob ? !lobOn() : !bull && !f.late; // 山なりをまだ教えていない日は「ボーナス」と言わない
      // 町の異変の「速報」が出るときも、ほめ言葉は休む（得点・お礼・速報だけにする）
      const news = !!window.WOWS[f.type + f.stage] && !G.wowSeen[f.type + f.stage];
      // はじめての火〜金曜日の2件目までは、得点とお礼だけにする（ほめ言葉と、部長の組み合わせのひとことを休む）
      const quiet = G.day > 0 && firstVisit() && G.served <= 2;
      if (!tight && !(plain && (G.item || news || alertMsg || quiet))) popC(f.lob ? (lobOn() ? '山なりボーナス！' : '高くとんだ！') : f.late ? 'ギリギリセーフ！' : G.bullRow > 1 ? 'どまんなか' + G.bullRow + '連続！' : bull ? 'どまんなか！' : nice, x, y - 77, 16, '#fff', 1.1);
      if (f.late && !f.lob) say(pick(['あと少しで食べたのに', '口、あけて待ってたのに', 'いいにおいだったのに']), 2); // 飲みこまれる直前に届けた
      talk(window.ITEMS[f.type].say[f.stage] || 'ありがとう', x, headY(c) + 2, 1.4);
      window.Snd.play('perfect', G.combo); if (bull) window.Snd.play('bull', G.bullRow);
      if (G.bullRow > 1) fx.rings.push({ x, y, t: -0.12, c: '#fff' }); // 続いているときは、輪がもう1つ広がる
      buzz(bull ? [14, 40, 20] : 16);
      addFev(1 + (bull ? 1 : 0) + (f.lob ? 1 : 0));
      G.garden.push({ x: rnd(12, W - 12), s: rnd(0.32, 0.5), c: pick([2, 3, 3, 3, 4]), y: rnd(0, 8), b: T });
      if (G.garden.length > 34) G.garden.shift();
      startWow(f.type, f.stage, x);
      const z = save.zukan[f.type] || (save.zukan[f.type] = {});
      // 図鑑カードは、ほかのお知らせがないときだけ。月・火曜日は出さずに、クリア画面でまとめて見せる
      if (!z[f.stage]) { z[f.stage] = 1; G.newZ++; G.newList.push([f.type, f.stage]); if (G.day > 1 && !toasts.length && !alertMsg) toasts.push({ card: [f.type, f.stage], t: 0, d: 2.8 }); store(); if (window.ITEM_KEYS.every(k => save.zukan[k] && [1, 2, 3, 4].every(s => save.zukan[k][s]))) ach('zukan'); }
      // 続けて届けた2つの組み合わせに、部長がひとこと
      const duo = G.lastT && window.DUOS[[G.lastT, f.type].sort().join('+')];
      G.lastT = f.type;
      if (duo && G.fevT <= 0 && !G.duoSeen[duo] && !news && !quiet && sayFree()) { G.duoSeen[duo] = 1; say(duo, 2.4); } // 同じことばは、1日に1回だけ
      if (G.combo % 5 === 0) {
        if (G.fat > 0) { G.fat--; say('運動したらやせた', 1.8); } // 「5コンボ！」の大きい文字と同じことは、部長に言わせない
        window.Snd.play('burp');
        // 5コンボごとの節目は、部長のまわりから花火のように広がる
        window.Snd.play('combo', G.combo / 5);
        // 「超重力タイム！」などの帯と同時なら、文字は出さない（帯の上へ逃げてきた得点と重なる）。光の輪と音で伝わる
        if (!alertMsg) pop(G.combo + 'コンボ！', HX, HY + hr() + 40, Math.min(34, 24 + G.combo / 5 * 2), '#ff9cf0', 1.2).rise = 8; // のぼりすぎて、名札にかからないように
        burst(HX, HY, Math.min(48, 18 + G.combo * 2), ['#ff9cf0', '#ffe14d', '#9ff0ff', '#fff'], 300, { g: 40, d: 1.2 });
        for (let q = 0; q < 3; q++) fx.rings.push({ x: HX, y: HY, t: -0.1 * q, c: ['#ff9cf0', '#ffe14d', '#9ff0ff'][q], big: true });
      }
    } else if (f.type === c.type && Math.abs(diff) === 1) {
      const pts = Math.round(30 * mul / 10) * 10;
      breakCombo(); G.missRow = 0; G.mehN++; G.served++; G.score += pts;
      settle(c, 'meh', f);
      // 1回めは何がちがったかをはっきり言い、2回めからは言い方が変わる
      const mehs = diff < 0 ? ['若いけど…まあいいや', '若いね。のびしろだね', '若い…家で育てるか'] : ['年だけど…まあいいや', '年上だ。敬語で話そう', '年季が入ってるね…'];
      popC('+' + pts, x, y - 52, 17, '#fff');
      talk(G.mehN < 2 ? mehs[0] : pick(mehs), x, headY(c) + 2, 1.4); // 得点のあとに出すと、得点がひとことの上へよける
      window.Snd.play('meh');
      if (G.mehN === 1) loseStar(2, '1周ちがいで、星が1つ消えた');
    } else {
      // 若すぎたのか、育ちすぎたのかが分かるように断る（「なぞ」の答えは教えない）
      talk(f.type !== c.type ? 'それ、' + window.ITEMS[f.type].name + 'だよね？' : window.ITEMS[f.type].st[f.stage] + (c.kind === 'quiz' ? 'はちがう！' : diff < 0 ? 'は若すぎ！' : 'は育ちすぎ！'), x, headY(c) + 2, 1.5);
      c.pat -= c.free ? 0 : c.max * 0.12;
      c.noT = T + 0.5; // 首をふって断る
      drop(f, x + (Math.random() < 0.5 ? -44 : 44));
      window.Snd.play('no');
    }
    if (fevOn()) tipOnce('fev', '超重力ゲージ（左下）', 'ぴったりでたまる。満タンで得点2倍', '#ff9cf0');
    G.sinceFlip++;
    if (cfg().flip && G.sinceFlip >= (cfg().flipN || 3)) G.flipReq = true;
    pickHand();
    const n0 = G.served;
    checkClear();
    if (mode === 'play') recall(); // 先に飛ばした品で用がすんだら、回している同じ品は手もとにもどす
    if (mode === 'play') heatNow();
    if (mode === 'play' && G.day < 5 && !cfg().boss && n0 === cfg().quota - 1 && !G.lastSaid) { G.lastSaid = true; say('あと1件で、おしまい！', 2.2); }
  }
  // 終わりの場面では、残っているお客さんが帰らずにいっしょに喜ぶ（金曜日は全員集合の演出があるので別）
  function party() {
    G.guests = []; G.saidI = -1;
    if (G.day !== 4) { // 空いた場所には、この日に届けた人がもどってくる（同じ人は2人出さない）
      const used = G.cust.filter(c => c && c.state !== 'mad').map(c => c.skin);
      const list = G.ship.slice(-Math.min(G.served, 16)).reverse();
      for (const q of list) {
        if (G.guests.length > 2) break;
        if (used.includes(q.skin)) continue;
        used.push(q.skin); G.guests.push(q);
      }
    }
    for (const c of G.cust) {
      if (!c || c.state === 'mad') continue;
      if (G.day === 4) { if (active(c)) { c.state = 'happy'; c.t = 0; } } else { c.state = 'party'; c.t = 0; }
    }
  }
  function dayClear() {
    mode = 'clear'; G.item = null; G.queued = false; G.bannerT = 0;
    // 町の異変で終わったときは、先に異変を見せる。星は同じ場所に出るので、異変が消えるまで待つ
    G.endT = 0; G.starLag = G.day < 4 ? 0.6 : 0; // 異変がない日も、最後の得点の文字（1.1秒）が消えてから星を出す
    fx.pops = fx.pops.filter(p => !p.top && !p.hint); // 「これで最後！」と操作の案内は、「クリア！」と重なるので片づける
    if (G.wow) { G.endT = -0.8 + Math.min(0, G.wow.t); G.starLag = G.day < 4 ? 0.95 : 0; /* 金曜日は、もともと星がおそく出る */ G.wow.d = Math.min(G.wow.d, Math.max(0, G.wow.t) + 2.2); if (G.wow.t < 0.1) G.wow.sz = 0.7; }
    toasts = toasts.filter(a => a.wow).slice(-1); // プレイ中の残りのお知らせは持ちこまない
    G.fly = []; G.crow = null; G.bag = null; G.fevT = 0;
    party();
    failN[G.day] = 0;
    if (!G.bossDone) alertMsg = null;
    if (G.ate === 0) ach('nofat');
    G.stars = [true, G.ate === 0, G.perfect === G.served]; G.rateN = 0;
    const sn = G.stars.filter(Boolean).length;
    const s0 = starSum();
    save.star[G.day] = Math.max(save.star[G.day] || 0, sn);
    for (const w of WEAR) if (s0 < w[0] && starSum() >= w[0]) { toast('星' + w[0] + 'こ！ 部長が「' + w[1] + '」をつけた'); window.Snd.play('ach'); }
    const pb = save.db[G.day] || 0;
    G.dayPt = G.score - (snap ? snap.score : 0);
    if (pb > 0 && G.dayPt > pb) toast(cfg().n + 'の最高点を更新！ +' + (G.dayPt - pb).toLocaleString());
    save.db[G.day] = Math.max(pb, G.dayPt);
    if (sn === 3) ach('star3');
    for (const q of G.later) toast(q[0], q[1]);
    G.later = [];
    if (G.news.length) toast(G.news.length > 1 ? '新しい称号 ' + G.news.length + '個（図鑑で読める）' : '称号「' + G.news[0] + '」');
    $('bPause').hidden = true;
    G.opened = save.day < 5; // 金曜日をはじめてクリアした回だけ、「土曜日が解放された」と知らせる
    save.day = Math.max(save.day, Math.min(5, G.day + 1));
    if (G.score > save.best) save.best = G.score;
    store();
    say(G.yrDay >= 1 ? window.clockText(G.secDay) + 'で、' + window.yearText(G.yrDay) + '進んだよ' : 'きょうの部活、おわり', 3); // 「1分12秒で、80年進んだよ」
    if (G.wow) G.sayX = G.wow.x > HX ? -62 : 62; // 町の異変のひとことと重ならないように、反対側へずらす
    window.Snd.heat(0); window.Snd.music(false); window.Snd.play('clear');
  }

  // クリアの星の高さ。画面が低いときも、下で踊るお客さんの頭と重ならない所
  const clearStarY = () => Math.min(HY + R0 + 42, RY - 153); // 星の下の文字の下はしは RY-108。お客さんのひとことの上はしは RY-103
  const clearTitleY = () => Math.max(HY - R0 - 32, 118); // 「○曜日 クリア！」の高さ
  const starAt = i => (G.day === 4 ? 1.9 : 0.5 + G.starLag) + i * 0.28;
  // 今日のお題で、時間が0になったあと、最後の1投を待っているあいだ。お客さんは帰らず、食べすぎも増えない
  const lastThrow = () => !!cfg().time && G.left <= 0;
  // 今日のお題：時間ぎれ
  function timeUp() {
    mode = 'clear'; G.endT = 0; G.starLag = 0; G.flipT = 0; G.m = G.dir; G.item = null; G.queued = false; G.fly = []; G.crow = null; G.bag = null; G.fevT = 0; G.stars = []; G.rateN = 3; alertMsg = null;
    fx.pops = fx.pops.filter(p => !p.top && !p.hint);
    party();
    $('bPause').hidden = true;
    ach('daily');
    say('そこまで！', 3);
    if (G.wow) G.sayX = G.wow.x > HX ? -62 : 62;
    window.Snd.heat(0); window.Snd.music(false); window.Snd.play('clear');
  }

  // ===== タイトルのお手本 =====
  // お客さんは説明の枠より demoUp() だけ高い台に立ち、右に注文の札。品物は左手（DEMO_HX だけ左）に届く。顔や体が隠れない
  // 低い画面では、お礼のひとことが指の絵にかからないように、台も低くする
  const demoX = () => Math.min(HX + R0 - 12, 305), demoUp = () => R0 >= 110 ? 20 : 10, DEMO_HX = 22;
  function updateDemo(dt) {
    const d = demo, col = window.ITEMS[d.type].col;
    d.hx += (Math.min(W - 24, HX + (d.r || R0) + 50) - d.hx) * Math.min(1, dt * 8); // 手は、離す場所のすぐ右についていく
    if (d.fly) {
      const f = d.fly;
      f.t = Math.min(1, f.t + dt / 0.42);
      d.x = lerp(f.x, demoX() - DEMO_HX, f.t); d.y = lerp(f.y, TB - demoUp() - 24, 0.7 * f.t + 0.3 * f.t * f.t);
      d.trail.push(d.x, d.y); if (d.trail.length > 36) d.trail.splice(0, 2);
      if (f.t >= 1) { d.fly = null; d.hold = 2; d.trail = []; G.joyT = 1.2; burst(d.x, d.y - 14, 18, ['#ff8fb8', '#ffd23e', '#fff', col], 170, { up: 70, k: 1 }); }
      return;
    }
    if (d.hold > 0) {
      d.hold -= dt;
      if (d.hold <= 0) {
        d.idx = (d.idx + 1) % DEMO.length;
        const n = DEMO[d.idx];
        d.type = n[0]; d.want = n[1]; d.skin = n[2]; d.a = PI; d.stage = 0; d.slowK = 0.35;
        orbitPos(d, 5.2);
        // 回りはじめに、部長が時間の話をする。低い画面では、回る品物と重なるので休む
        if (G.sayT <= 0.2 && R0 >= 105) {
          say(!save.total && !d.told ? 'ぼくのまわりは、時間が速いんだ' : window.ITEMS[d.type].name + 'は、' + d.want + '周すると' + window.ITEM_AGE[d.type][d.want][0], 2.8);
          d.told = true;
        }
      }
      return;
    }
    d.slowK = lerp(d.slowK, d.stage < d.want ? 0.35 : 1, Math.min(1, dt * 9));
    d.a += orbitSpeed(d.a, (d.a - PI) / TAU, d.slowK) * dt;
    orbitPos(d, 5.2);
    d.trail.push(d.x, d.y); if (d.trail.length > 36) d.trail.splice(0, 2);
    const s = stageOf(d.a);
    if (s !== d.stage) { d.stage = s; if (s) burst(d.x, d.y, 10, [col, '#fff'], 110, { g: 40 }); }
    if (d.a >= TAU * d.want + 0.1) d.fly = { t: 0, x: d.x, y: d.y };
  }
  function drawDemo() {
    const d = demo, x = demoX(), y = TB - demoUp(), got = d.hold > 0, now = d.stage === d.want, down = !got && !d.fly;
    if (down && d.want - d.stage <= 1) {
      g.save(); g.lineCap = g.lineJoin = 'round';
      drawBand(TAU * d.want - 0.3, TAU * d.want + 0.28, 5.2, now);
      g.restore();
    }
    // 離す場所からお客さんまでの道すじ。プレイ中の金色の点線と同じ
    // いつも出しておき、離しどきになると金色になる（どの瞬間に見ても、手とお客さんがつながって見えるように）
    const e = { a: TAU * d.want + 0.1, x: 0, y: 0 }, way = t => [lerp(e.x, x - DEMO_HX, t), lerp(e.y, y - 24, 0.7 * t + 0.3 * t * t)];
    orbitPos(e, 5.2);
    g.save(); g.fillStyle = now ? '#ffe14d' : '#fff'; g.globalAlpha = now ? 0.95 : 0.6;
    for (let i = 0; i < 8; i++) { const p = way((i + (T * 1.5) % 1) / 8 * 0.76 + 0.06); g.beginPath(); g.arc(p[0], p[1], now ? 3.6 : 2.8, 0, TAU); g.fill(); }
    // お客さんの手前に、やじり
    const w0 = way(0.8), w1 = way(0.88);
    g.translate(w1[0], w1[1]); g.rotate(Math.atan2(w1[1] - w0[1], w1[0] - w0[0]));
    g.beginPath(); g.moveTo(8, 0); g.lineTo(-6, -8); g.lineTo(-6, 8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fill();
    g.restore();
    // 説明の枠の上に立つお客さんと、注文の札
    rr(x - 38, y - 3, 76, demoUp() + 12, 5); g.fillStyle = '#7fae8c'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(); // 屋上に見立てた台（下は説明の枠に隠れる）
    g.save(); g.translate(x, y - (got ? Math.abs(Math.sin(T * 8)) * 9 : Math.abs(Math.sin(T * 2.2)) * 2)); g.scale(0.85, 0.85);
    window.drawPerson(g, d.skin, got ? 1 : d.fly ? 3 : 0);
    if (got) { g.translate(-DEMO_HX / 0.85, -26); window.drawAlive(g, d.type, d.want, 0.85, T); }
    g.restore();
    if (got) bubble(window.ITEMS[d.type].say[d.want], x + (R0 < 90 ? 32 : 0), y - 86, clamp(d.hold * 4, 0, 1), 1, x); // とびはねる頭にかからない高さ
    else {
      const k = x + 84 < W ? x + 52 : x - 52;
      rr(k - 29, y - 43, 58, 33, 9); g.fillStyle = now ? '#ffe97a' : '#fffaf0'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke();
      g.save(); g.translate(k - 14, y - 26); window.drawItem(g, d.type, d.want, 0.58); g.restore();
      txt(String(d.want), k + 8, y - 26, 20, '#d92e62'); txt('周', k + 21, y - 23, 11, INK);
    }
    // 指の動き。離す場所の横に出す（低い画面では、お客さんの吹き出しに場所をゆずる）
    if (got && R0 < 90) return;
    const fy = HY - 12;
    g.save(); g.lineWidth = 2.6; g.strokeStyle = '#ffe14d';
    if (down) for (let i = 0; i < 2; i++) { const k = (T * 0.9 + i * 0.5) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.arc(d.hx, fy, 5 + k * 13, 0, TAU); g.stroke(); }
    // 人さし指を立てた手（部員と同じ緑のそで）
    g.globalAlpha = 1; g.translate(d.hx, fy + (down ? 0 : -9)); g.rotate(0.3); g.scale(down ? 0.94 : 1, down ? 0.94 : 1);
    g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
    rr(-8, 31, 23, 9, 3); g.fillStyle = '#4fae62'; g.fill(); g.stroke();
    g.fillStyle = '#ffdcbf';
    rr(-14, 17, 11, 14, 5); g.fill(); g.stroke(); // 親指
    rr(-7, 13, 22, 20, 7); g.fill(); g.stroke(); // 手のひら
    rr(-6, -5, 11, 26, 5.5); g.fill(); g.stroke(); // 人さし指
    g.fillRect(-4.8, 14, 8.6, 9);
    g.beginPath(); g.moveTo(8, 14); g.lineTo(8, 21); g.moveTo(11.5, 15); g.lineTo(11.5, 21); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-0.5, 0.5, 2.8, 3.4, 0, 0, TAU); g.fill();
    g.restore();
    // 手の上のことば。低い画面では、部長のあいさつと重ならないように右はしへ
    txt(!down ? '離す！' : now ? 'ここで離す' : '押しっぱなし', R0 < 90 ? W - 48 : Math.min(d.hx, W - 48), HY - 50 - (down ? 0 : 7), down ? 14 : 17, down && !now ? '#fff' : '#ffe14d', 5);
  }

  // ===== 更新 =====
  // しかけの説明を出してよいか。得点の文字やお知らせが消えてから、間をあけて1つずつ（食べすぎの説明だけはすぐ）
  function tipReady(q) {
    if (alertMsg || G.item || G.bannerT > 0) return false;
    if (q.id === 'eat') return true;
    if (G.fly.length || fx.pops.some(p => !p.bub && !p.hint)) return false; // 得点の文字と重ねない
    return q.id === 'quota' || (!toasts.length && G.tipGap <= 0); // クリア条件は、1件目のすぐあとに
  }
  // 次を投げるのを、少しだけ待ってもらうか。クリア条件の説明と、10秒以上待たせた説明は、文字が消えしだい出して、1秒は読んでもらう
  // 待つあいだは、お客さんの待ち時間と残り時間も止める
  function tipHold() {
    if (mode !== 'play') return false;
    if (alertMsg) return !!alertMsg.tip && alertMsg.t < 1;
    if (!G.item && G.cardT < 1.2 && cardTip()) return true; // 「札を押すと…」も、次を投げる前に読んでもらう（札を押せば、すぐ始まる）
    const q = tipQ[0];
    if (!q || G.item || G.bannerT > 0) return false;
    return q.id === 'quota' || (q.w > 10 && !toasts.length && G.tipGap <= 0);
  }
  function tipGone(id) {
    if (id === 'crow') return !G.crow;
    if (id === 'bag') return !G.bag;
    if (id === 'star' || id === 'clock') return !G.orb || G.orb.k !== id;
    return id.slice(0, 2) === 'k_' && !orders().some(c => c.kind === id.slice(2));
  }
  function updatePlay(dt) {
    const d = cfg();
    G.sec += dt; G.secDay += dt;
    if (d.time && G.bannerT <= 0 && G.left > 0 && !tipHold()) {
      const b = Math.ceil(G.left);
      G.left = Math.max(0, G.left - dt);
      const n = Math.ceil(G.left);
      if (n !== b && n > 0 && n <= 10) window.Snd.play('count');
      if (n !== b && n === 30) say('あと30秒だよ', 1.8);
      if (G.left <= 0) { // 回っている品物は取りあげない。飛ばしおわるまで待つ
        G.queued = false;
        if (G.item && G.item.mode !== 'back') { fx.pops = fx.pops.filter(p => !p.top); popTop('ラスト1投！', topY(), 24, '#ffe14d', 1.2); }
      }
    }
    if (d.time) {
      const m = medalN(G.score);
      if (m > G.medal) { G.medal = m; toast(MEDAL[m - 1][1] + 'メダル達成！', MEDAL[m - 1][2]); window.Snd.play('ach'); if (m === 3) ach('gold'); }
    }
    if (lastThrow() && !G.fly.length && !G.item) { timeUp(); return; }
    checkRecord();
    // 土曜日の買い出し
    if (G.midT > 0) {
      G.midT = Math.max(0.01, G.midT - dt);
      if (G.midT <= 0.01 && !G.item && !G.fly.length) { G.midT = 0; openShop('mid'); return; }
    }
    // 軌道の上の物
    if (extraOn('orb')) {
      if (G.orb) { G.orb.t += dt; if (G.orb.t > 16 && !G.item) { G.orb = null; G.orbT = rnd(3, 6); } }
      else { G.orbT -= dt; if (G.orbT <= 0 && !G.item && orders().length) spawnOrb(); }
    }
    G.bannerT = Math.max(0, G.bannerT - dt);
    // はじめての物の説明を、1つずつ
    G.tipGap = Math.max(0, G.tipGap - dt);
    for (const q of tipQ) q.w = (q.w || 0) + dt;
    while (tipQ.length && tipGone(tipQ[0].id)) tipQ.shift(); // もういない物の説明は、次に出たときに回す
    if (tipQ.length && tipReady(tipQ[0])) {
      const q = tipQ.shift();
      seenTip(q.id);
      if (q.id === 'quota' && G.served > 1) q.a = 'クリアまで、あと' + Math.max(1, d.quota - G.served) + '件'; // 1件目の直後でなければ「届いた！」とは言わない
      alertBar(q.a, q.b, q.col, 3);
      alertMsg.tip = q; G.tipGap = 5;
    }
    const hold = tipHold();
    if (cardTip() && !alertMsg) { G.cardT += dt; if (G.cardT > 6) seenTip('card'); } // 見えていた時間だけを数える
    G.cool = Math.max(0, G.cool - dt);
    if (G.wishT > 0) { G.wishT -= dt; if (G.wishT <= 0) { if (G.item || G.sayT > 0) G.wishT = 0.2; else newWish(3); } } // 土曜日の、次のお願い
    // 逆回転
    if (G.flipReq && !G.item && !G.fly.length && G.flipT <= 0) {
      G.flipReq = false; G.sinceFlip = 0; G.dir *= -1; G.flipT = 0.7;
      say('逆回転、いきます', 1.8); window.Snd.play('flip');
    }
    if (G.flipT > 0) {
      G.flipT = Math.max(0, G.flipT - dt);
      G.m = lerp(-G.dir, G.dir, ease(1 - G.flipT / 0.7));
      if (G.flipT === 0) G.m = G.dir;
    }
    // 超重力タイム
    if (G.fevT > 0) {
      G.fevT = Math.max(0, G.fevT - dt);
      if (Math.random() < dt * 26) burst(rnd(0, W), RY - rnd(0, 40), 1, ['#ff9cf0', '#ffe14d', '#b98cff'], 40, { suck: 1, d: 1.4 });
      if (G.fevT === 0) { say('ふう、ふつうにもどるね', 2); window.Snd.fever(false); window.Snd.play('feverEnd'); }
    }
    // 部長のひとりごと
    G.chatT -= dt;
    if (G.chatT <= 0) { G.chatT = rnd(10, 16); if (G.sayT <= 0 && !G.item && !G.fly.length && !fx.pops.length && !alertMsg && !toasts.length && !cardTip()) say(pick(CHAT), 2.2); }
    // 部費袋
    if (extraOn('bag')) {
      const b = G.bag;
      if (!b) {
        G.bagT -= dt;
        if (G.bagT <= 0) { const s = Math.random() < 0.5 ? 1 : -1, lo = HY + R0 + 24, hi = Math.max(lo + 1, RY - 144); /* 「当てて！」の札が、お客さんのひとことにかからない高さまで */ G.bag = { x: s > 0 ? -24 : W + 24, y: rnd(lo, hi), s, t: 0 }; tipOnce('bag', '部費袋が飛んでいる', '品物を当てると、ボーナス', '#ffe14d'); }
      } else {
        b.t += dt; b.x += b.s * 42 * dt;
        if (b.x < -30 || b.x > W + 30) { G.bag = null; G.bagT = rnd(5, 9); }
      }
    }
    // 風
    if (d.wind) {
      G.windT -= dt;
      if (G.windT <= 0) { G.windT = rnd(5, 8); G.windTo = (Math.random() < 0.5 ? -1 : 1) * rnd(120, 320) * (d.gale || 1); }
      G.wind += (G.windTo - G.wind) * Math.min(1, dt * 1.2);
    }
    // カラス
    if (d.crow) {
      if (!G.crow) {
        G.crowT -= dt / (d.crowK || 1);
        if (G.crowT <= 0) { const s = Math.random() < 0.5 ? 1 : -1; G.crow = { x: s > 0 ? -30 : W + 30, y: lerp(HY + R0, landY() - 50, 0.5), s, has: null, t: 0 }; window.Snd.play('caw'); tipOnce('crow', 'カラスが来た', '品物を横取りする。重い石とネコは強い', '#d8d2ea'); }
      } else {
        const c = G.crow;
        c.t += dt; c.x += c.s * (c.has ? 170 : 82) * dt; if (c.has) c.y -= 90 * dt;
        if (c.x < -50 || c.x > W + 50) { G.crow = null; G.crowT = rnd(3.5, 7); }
      }
    }
    updateCust(dt);
    if (mode !== 'play') return;
    if (G.litter.length >= 5 && !G.item && !G.fly.length && G.sayT <= 0) sweep();
    // 待っている人がいなくて投げられないとき、押してもしばらく始まらなければ、わけを出す（押したままなら、次の人が来たら投げる）
    if (((G.down && G.queued) || G.tapQ > 0) && !G.item && !waiting().length && G.bannerT <= 0 && G.midT <= 0 && !alertMsg && !hold) {
      const w = G.waitT || 0;
      G.waitT = w + dt;
      if (w < 0.45 && G.waitT >= 0.45) hint(orders().length ? '配達中。ちょっと待ってね' : '次のお客さんを待とう');
    } else G.waitT = 0;
    if (!hold) G.tapQ = Math.max(0, G.tapQ - dt); // 説明のあいだのタップは、忘れずにおぼえておく
    if (!hold && ((G.down && G.queued) || G.tapQ > 0) && !G.item && G.midT <= 0 && !(d.time && G.left <= 0) && G.cool <= 0 && G.flipT <= 0 && !G.flipReq && waiting().length) launch(); // だれも待っていないのに投げて、むだにしない
    updateItem(dt);
    if (mode === 'play') updateFly(dt);
  }
  function update(dt) {
    if (G.stop > 0) { G.stop -= dt; dt *= 0.12; } // ぴったりの瞬間だけ一瞬とめる
    else if (mode === 'play' && G.fly.some(f => f.last && f.pts.length / 120 - f.t < 0.6)) dt *= 0.5; // 山なりのときは、落ちてくる所だけ
    T += dt;
    updateFx(dt);
    if (mode === 'title') updateDemo(dt);
    else if (mode === 'play') updatePlay(dt);
    else if (mode === 'clear') {
      G.endT += dt; updateCust(dt);
      if (Math.random() < dt * 40) burst(rnd(0, W), -8, 1, ['#ff8fb8', '#ffd23e', '#fff', '#ff6fa3'], 40, { k: 1, r: 6, d: 3, g: 120 });
      while (G.rateN < 3 && G.endT > starAt(G.rateN)) {
        if (G.stars[G.rateN]) {
          window.Snd.play('rate', G.rateN);
          burst(HX + (G.rateN - 1) * 92, clearStarY(), 16, ['#ffd23e', '#fff'], 190, { g: 120 });
          // 3つそろった日は、最後の星でもう一度盛り上げる
          if (G.rateN === 2 && G.stars.every(Boolean)) {
            for (const i of [-1, 0, 1]) { burst(HX + i * 92, clearStarY(), 14, ['#ff8fb8', '#ffd23e', '#9ff0ff', '#fff'], 280, { up: 80, k: 1, r: 6, d: 1.6 }); fx.rings.push({ x: HX + i * 92, y: clearStarY(), t: -0.08 * (i + 1), c: '#ffe14d' }); }
            say(pick(['満点！ 芽がのびそう', '星、食べずにとっておくね', '完ぺき。時間がとまった']), 2.4);
            G.joyT = 1.4; window.Snd.play('record');
          }
        }
        // もどってきた人のうち、最初の1人だけがひとこと言う
        const gi = G.rateN;
        if (!G.guestSaid && G.guests[gi] && !G.cust[gi]) {
          G.guestSaid = true; G.saidI = gi;
          talk(pick(['また来ちゃった', 'お祝いに来たよ', 'この子も来たいって', '帰るのやめた']), X(SLOT[gi]), RY - 84, 2);
        }
        G.rateN++;
        //「きょうは80年進んだよ」を読む時間があった日（異変を先に見せた日）は、その長さをたとえで言う
        const note = G.rateN === 3 && G.starLag > 0.9 &&!G.stars.every(Boolean) ? window.yearNote(G.yrDay) : '';
        if (note) say(note + 'だね', 2.4);
      }
      if (G.endT > (G.day === 4 ? 8 : G.day === 6 ? 2 : 3 + G.starLag)) { if (G.day === 4 || G.day === 6) openResult(true); else openShop(false); }
    } else if (mode === 'over') {
      G.endT += dt; fx.shake = 7;
      if (Math.random() < dt * 60) burst(rnd(0, W), rnd(RY - 60, H), 1, ['#d8d2ea', '#ff8fb8', '#8be07a'], 30, { suck: 1, d: 1.5 });
      if (G.endT > 2.5) openResult(false);
    } else if (mode === 'result') updateCount(dt);
    window.Snd.tick();
  }

  // ===== 描画の小道具 =====
  function rr(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function txt(s, x, y, size, col, line, align) {
    g.font = '900 ' + size + 'px ' + FONT; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    if (line) {
      // 消えかけの文字は、ふちを先にうすくする（同じうすさだと、ふちの色だけが残って黒くにじんで見える）
      const al = g.globalAlpha;
      g.globalAlpha = al * al;
      g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = INK; g.strokeText(s, x, y);
      g.globalAlpha = al;
    }
    g.fillStyle = col; g.fillText(s, x, y);
  }
  // 説明の帯が出ているあいだ、その説明がさしている場所（お届けの数・ゲージ・札など）を金色の枠で光らせる
  function tipIs(id) { return !!alertMsg && !!alertMsg.tip && alertMsg.tip.id === id; }
  function glow(x, y, w, h, r) {
    const a = alertMsg, k = a ? clamp(a.t * 5, 0, 1) * clamp((a.d - a.t) * 5, 0, 1) : 0;
    if (k <= 0) return;
    const up = calm ? 0 : 1.5 + Math.sin(T * 9) * 1.5; // 動きをへらす設定では、枠をふくらませない
    g.save(); g.globalAlpha = k;
    rr(x - up, y - up, w + up * 2, h + up * 2, r);
    g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#ffe14d'; g.stroke();
    g.restore();
  }
  // tail は話している人へ向けるしっぽ。1=下、-1=上、なし=しっぽを出さない。tx は話している人の横位置
  function bubble(s, x, y, alpha, tail, tx) {
    g.save(); g.globalAlpha = alpha;
    g.font = '900 13px ' + FONT;
    const w = g.measureText(s).width + 18;
    x = clamp(x, w / 2 + 6, W - w / 2 - 6);
    rr(x - w / 2, y - 13, w, 26, 11); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    if (tail) {
      const to = tx === undefined ? x : tx, side = Math.max(0, w / 2 - 16), b = clamp(to, x - side, x + side);
      g.lineJoin = 'round'; g.beginPath();
      g.moveTo(b - 5, y + tail * 11.6);
      g.lineTo(b + clamp((to - b) * 0.5, -6, 6), y + tail * 20);
      g.lineTo(b + 5, y + tail * 11.6);
      g.fill(); // 根もとのふち線を消して、つなげる
      g.beginPath();
      g.moveTo(b - 5, y + tail * 13);
      g.lineTo(b + clamp((to - b) * 0.5, -6, 6), y + tail * 20);
      g.lineTo(b + 5, y + tail * 13);
      g.stroke();
    }
    txt(s, x, y + 1, 13, INK);
    g.restore();
  }
  // 足もとの影。はねて足がはなれるほど、小さくうすくなる
  function shade(x, r, up, al) {
    const k = clamp(1 - up / 40, 0.45, 1);
    if (!(r > 0) || !(al > 0)) return;
    g.save(); g.globalAlpha = 0.24 * k * Math.min(1, al); g.fillStyle = '#1f3326';
    g.beginPath(); g.ellipse(x, RY + 1, r * k, 4 * k, 0, 0, TAU); g.fill();
    g.restore();
  }

  const stars = Array.from({ length: 46 }, () => [Math.random() * W, Math.random(), rnd(0.6, 1.8), rnd(0, TAU)]);
  const clouds = Array.from({ length: 5 }, (_, i) => [rnd(0, W), 0.21 + i * 0.11, rnd(0.6, 1.2), rnd(4, 11)]); // 上の「食べすぎ」や「ねらえる星」のうしろは通らない高さから
  const HOMES = [6, 2, 10, 13, 9, 4, 1, 12, 5, 8]; // 町の住人が住むビル（ITEM_KEYS の順）
  const city = Array.from({ length: 15 }, (_, i) => [i * 28 - 10, rnd(24, 34), rnd(HOMES.includes(i) ? 44 : 26, 92), Math.random() < 0.3]);
  const cityFar = Array.from({ length: 9 }, (_, i) => [i * 46 - 14, rnd(33, 45), rnd(60, 106), Math.random() < 0.5]); // うしろに見える、遠くのビル
  const disc = Array.from({ length: 64 }, () => [rnd(0, TAU), Math.random(), rnd(0.8, 2.4)]);

  // 太陽と月。光が少しずつ部長に吸いこまれている
  function drawSun(s, sky, night) {
    const x = s[0], y = RY * s[1], r = s[2], a = Math.atan2(y - HY, x - HX), sg = G.m >= 0 ? 1 : -1; // 部長の回転と同じ向き
    g.save();
    g.fillStyle = s[3];
    g.globalAlpha = 0.13; g.beginPath(); g.arc(x, y, r * 2.3 + Math.sin(T * 1.2) * 2, 0, TAU); g.fill();
    g.globalAlpha = 0.2; g.beginPath(); g.arc(x, y, r * 1.55, 0, TAU); g.fill();
    g.strokeStyle = s[3]; g.lineCap = 'round'; g.lineWidth = 2.6; g.setLineDash([9, 15]); g.lineDashOffset = -T * 34;
    for (let i = -1; i < 2; i++) {
      const e = a + sg * (0.45 + i * 0.14), q = R0 + 18 + i * 9;
      g.globalAlpha = 0.5 - Math.abs(i) * 0.14; g.beginPath();
      g.moveTo(x + Math.cos(a + PI / 2) * i * r * 0.6, y + Math.sin(a + PI / 2) * i * r * 0.6);
      g.quadraticCurveTo(HX + Math.cos(a + sg * 0.2) * (q + 34), HY + Math.sin(a + sg * 0.2) * (q + 34), HX + Math.cos(e) * q, HY + Math.sin(e) * q);
      g.stroke();
    }
    g.setLineDash([]);
    g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (s[4] && night) { g.clip(); g.globalAlpha = 0.72; g.fillStyle = sky; g.beginPath(); g.arc(x - r * s[4], y - r * 0.2, r * 0.95, 0, TAU); g.fill(); } // 月の欠けた所
    g.restore();
  }
  // 部長が太るほど、ビルが部長のほうへのびて曲がる。屋上が消えるときは、1棟ずつ吸いこまれる（吸いこまれきったら false）
  const swallowed = () => mode === 'over' || (mode === 'result' && G.fat >= fatMax());
  function bendTown(i) {
    const b = city[i], x = b[0] + b[1] / 2, y = RY + 10, dx = HX - x;
    g.translate(x, y);
    if (swallowed()) {
      const k = clamp((G.endT - 0.35 - ((i * 7) % 15) * 0.07) / 0.9, 0, 1), e = k * k;
      if (k >= 1) return false;
      g.translate(dx * e, (HY - y) * e); g.rotate((dx > 0 ? 1 : -1) * e * 4); g.scale(1 - e * 0.95, 1 - e * 0.95);
    }
    if (pull > 0.01) g.transform(1, 0, -(dx / W * 0.5 + (calm ? 0 : Math.sin(T * 3 + i) * 0.025)) * pull, 1 + 0.22 * pull * (1.4 - Math.min(1, Math.abs(dx) / 230)), 0, 0);
    g.translate(-x, -y);
    return true;
  }
  function drawBack() {
    const d = lookNow(dusk), gr = g.createLinearGradient(0, 0, 0, RY);
    const night = d.night === undefined ? cfg().night : d.night;
    gr.addColorStop(0, d.sky[0]); gr.addColorStop(0.6, d.sky[1]); gr.addColorStop(1, d.sky[2]);
    g.fillStyle = gr; g.fillRect(-20, -20, W + 40, H + 40);
    // 金曜日は夜明けで星が消え、月・火曜日はクリアの日ぐれで一番星が出る
    const dim = night ? (G.day === 4 ? 1 - dusk : 1) : G.day < 2 ? clamp(dusk * 1.6 - 0.9, 0, 0.7) : 0;
    if (dim > 0) {
      g.fillStyle = '#fff';
      for (const s of stars) { g.globalAlpha = (0.35 + 0.35 * Math.sin(T * 2 + s[3])) * dim; g.beginPath(); g.arc(s[0], s[1] * RY * 0.7, s[2], 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    const sun = cfg().sun, sd = (SUN_DOWN[G.day] || 0) * dusk; // 届けるたびに、太陽が沈んでいく
    if (sun) drawSun(sd ? [sun[0], sun[1] + sd, sun[2] * (1 + sd * 0.8), night ? sun[3] : mixC(sun[3], '#ff9a5a', dusk * 0.8), sun[4]] : sun, d.sky[0], night);
    g.fillStyle = 'rgba(255,255,255,' + (night ? 0.12 : 0.5) + ')';
    for (const c of clouds) {
      // 部長に近づいた雲は、ちぢんで消える（回る品物や文字のうしろで、しみのように見えないように）
      const x = ((c[0] + T * c[3]) % (W + 160)) - 80, y = c[1] * RY, k = clamp((Math.hypot(x - HX, y - HY) - R0 - 6) / 64, 0, 1), s = c[2] * (0.5 + 0.5 * k);
      if (k <= 0) continue;
      g.globalAlpha = k;
      g.beginPath(); g.ellipse(x, y, 40 * s, 10 * s, 0, 0, TAU); g.ellipse(x - 12 * s, y - 8 * s, 18 * s, 13 * s, 0, 0, TAU); g.ellipse(x + 12 * s, y - 6 * s, 15 * s, 10 * s, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
    // 食べすぎが進むと、空が暗くなる
    if (pull > 0.01) { g.globalAlpha = 0.34 * pull; g.fillStyle = '#2a0f4a'; g.fillRect(-20, -20, W + 40, H + 40); }
    // 遠くの町。うすい色で奥ゆきを出す
    g.globalAlpha = 0.36 * (swallowed() ? clamp(1 - G.endT / 2.2, 0, 1) : 1); g.fillStyle = d.city;
    for (const b of cityFar) { g.fillRect(b[0], RY - b[2] - 20, b[1], b[2] + 20); if (b[3]) g.fillRect(b[0] + b[1] * 0.25, RY - b[2] - 29, b[1] * 0.5, 9); }
    g.globalAlpha = 1;
    if (G.wow && G.wow.t > 0) window.drawWow(g, G.wow, RY, W); // 町の異変は、ビルのうしろ
    for (let i = 0; i < city.length; i++) {
      const b = city[i], top = RY - b[2] - 20;
      g.save();
      if (bendTown(i)) {
        g.fillStyle = d.city;
        g.fillRect(b[0], top, b[1], b[2] + 30);
        if (b[3]) g.fillRect(b[0] + b[1] / 2 - 1.5, top - 18, 3, 20);
        if (i % 4 === 3) { // 屋上の水タンク（住人が住まないビルだけ）
          g.fillRect(b[0] + b[1] * 0.24, top - 14, b[1] * 0.52, 10);
          g.fillRect(b[0] + b[1] * 0.3, top - 5, 2, 6); g.fillRect(b[0] + b[1] * 0.7 - 2, top - 5, 2, 6);
        }
        // 右の面は暗く、屋上のふちは明るくして、ビルを立体に見せる
        g.fillStyle = 'rgba(35,18,70,.14)'; g.fillRect(b[0] + b[1] * 0.68, top, b[1] * 0.32, b[2] + 30);
        g.fillStyle = night ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.3)'; g.fillRect(b[0], top, b[1], 2.5);
      }
      g.restore();
    }
    // 窓。日がくれると、明かりがつく
    const lit = !night && G.day < 2 ? dusk : 0;
    for (let i = 0; i < city.length; i++) {
      const b = city[i];
      g.save();
      if (bendTown(i)) for (let k = 0; k < 6; k++) if ((i * 7 + k * 5) % 3) {
        const y = RY - b[2] - 10 + Math.floor(k / 2) * 14;
        g.fillStyle = night || lit > ((i * 5 + k * 3) % 11) / 12 + 0.06 ? 'rgba(255,225,130,.8)' : 'rgba(255,255,255,.28)';
        if (y < RY - 8) g.fillRect(b[0] + 6 + (k % 2) * 11, y, 5, 6);
      }
      g.restore();
    }
    drawResidents();
  }
  function drawWeather() {
    if (!cfg().wind || mode === 'title') return;
    g.strokeStyle = 'rgba(225,240,255,.34)'; g.lineWidth = 1.4; g.beginPath();
    const n = G.day === 2 ? Math.round(44 * Math.max(0, 1 - dusk * 1.1)) : 14; // 水曜日は、届けるほど雨があがる
    for (let i = 0; i < n; i++) {
      const y = ((i * 97.3 + T * 620) % (RY + 60)) - 30, x = (((i * 61.7 + rainX) % (W + 60)) + W + 60) % (W + 60) - 30;
      g.moveTo(x, y); g.lineTo(x + G.wind * 0.035, y + 14);
    }
    g.stroke();
  }

  function star(x, y, r, rot) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i / 10 * TAU - PI / 2, q = i % 2 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); g.fill();
  }
  function drawFeverRays() {
    if (G.fevT <= 0) return;
    const k = Math.min(1, G.fevT, (G.fevMax - G.fevT) * 3), cs = ['#ff9cf0', '#ffe14d', '#b98cff'];
    g.save();
    g.globalAlpha = 0.42 * k; g.fillStyle = '#43126b'; g.fillRect(-20, -20, W + 40, H + 40);
    g.translate(HX, HY); g.rotate(T * 0.5 * G.dir);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.globalAlpha = 0.2 * k; g.fillStyle = cs[i % 3]; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); g.lineTo(Math.cos(a + 0.26) * 900, Math.sin(a + 0.26) * 900); g.closePath(); g.fill(); }
    g.restore();
  }
  function drawOrb(b, o) {
    const p = orbPos(b), laps = o && o.mode === 'orbit' ? (o.a - PI) / TAU : -1, need = Math.floor(b.laps - 0.25) + 1; // そこを通るとき、品物の横に出ている周回数と同じ数
    const near = laps >= 0 && laps < b.laps && b.laps - laps < 1, miss = laps > b.laps;
    const k = clamp(b.t * 4, 0, 1), s = k * (near ? 1.15 + 0.12 * Math.sin(T * 12) : 0.95);
    g.save(); g.translate(p[0], p[1] + Math.sin(T * 3) * 2); g.globalAlpha = miss ? 0.25 : near ? 1 : 0.75;
    g.save(); g.scale(Math.max(0.01, s), Math.max(0.01, s));
    g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = g.lineCap = 'round';
    if (b.k === 'star') {
      g.fillStyle = 'rgba(159,240,255,.35)'; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill();
      g.fillStyle = '#7fe3ff'; g.beginPath(); g.moveTo(0, -13); g.quadraticCurveTo(11, 0, 8, 6); g.quadraticCurveTo(0, 15, -8, 6); g.quadraticCurveTo(-11, 0, 0, -13); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-3, 3, 2, 3.6, 0.3, 0, TAU); g.fill();
    } else {
      g.fillStyle = 'rgba(159,240,192,.35)'; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill();
      g.fillStyle = '#e5fff0'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = '#2f9d62'; g.lineWidth = 2.6; g.beginPath();
      g.moveTo(Math.cos(-T * 5) * 9, Math.sin(-T * 5) * 9); g.lineTo(0, 0); g.lineTo(Math.cos(-T * 0.9) * 6, Math.sin(-T * 0.9) * 6); g.stroke();
    }
    g.restore();
    txt(need + '周め', 0, 25, 12, b.k === 'star' ? '#9ff0ff' : '#9ff0c0', 4);
    g.restore();
  }
  function drawBag(b) {
    const y = b.y + Math.sin(b.t * 2.4) * 6;
    g.save(); g.translate(b.x, y);
    g.globalAlpha = 0.4 + 0.25 * Math.sin(T * 6); g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = INK; g.lineWidth = 1.8; g.lineJoin = 'round';
    for (const s of [-1, 1]) { const f = Math.sin(b.t * 16) * 5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * 17, -4 - f * 0.4, 9, 4.5, s * (-0.5 + f * 0.05), 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = '#e0a444'; g.beginPath(); g.moveTo(-5, -10); g.quadraticCurveTo(-19, 14, 0, 14); g.quadraticCurveTo(19, 14, 5, -10); g.lineTo(8, -16); g.lineTo(-8, -16); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#e5506d'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -9); g.lineTo(6, -9); g.stroke();
    txt('費', 0, 4, 13, '#fff', 3);
    if (!save.ach.bag) txt('当てて！', 0, 28, 14, '#ffe14d', 4); // 一度当てるまでは、どうすればいいかを添えておく
    g.restore();
  }

  // 名札に出す年数。回っている品物がなければ空。タイトルでは、部長が名のり終わってから
  function meterNow() {
    let o = null;
    if (mode === 'title') {
      if (demo.hold <= 0 && !demo.fly && (demo.idx > 0 || G.sayT <= 0)) o = demo;
    } else if (G.item && G.item.mode === 'orbit') o = G.item;
    if (!o) return '';
    // 残り日数や制限時間に見えないように、「2日後」「80年後」と書く
    const s = window.meterText(o.type, (o.a - PI * 1.5) / TAU + 1 - (o.off || 0));
    return s === '0分' ? 'いま' : s + '後';
  }
  function drawHole(lookX, lookY) {
    const r = hr() * (1 + 0.03 * Math.sin(T * 3)) * (1 + G.eatT * 0.18), dir = G.m >= 0 ? 1 : -1;
    const gr = g.createRadialGradient(HX, HY, r * 0.8, HX, HY, R0 + 46);
    gr.addColorStop(0, 'rgba(40,12,72,.92)'); gr.addColorStop(0.5, 'rgba(90,40,150,.42)'); gr.addColorStop(1, 'rgba(90,40,150,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(HX, HY, R0 + 46, 0, TAU); g.fill();
    // 降着円盤
    const cols = ['#ffd76a', '#ff8fb8', '#b98cff', '#fff'];
    for (let i = 0; i < disc.length; i++) {
      // 角度は、外から中へ落ちる1回ぶん（k が 0→1）の中だけで決める。T に k を掛けると、長く遊ぶほど回転が速くなり、ちらついてしまう
      const p = disc[i], u = p[1] + T * 0.12, k = u % 1, rad = lerp(R0 + 26, r, k), a = p[0] + Math.floor(u) * 2.4 + dir * (9 * k + 17 * k * k);
      g.globalAlpha = Math.min(1, k * 2) * 0.7; g.strokeStyle = cols[i % 4]; g.lineWidth = p[2];
      g.beginPath(); g.arc(HX, HY, rad, a, a + 0.16 + k * 0.3); g.stroke();
    }
    g.globalAlpha = 1;
    g.save(); g.translate(HX, HY);
    // コンボ中とクリアのときは、部長が体をゆらして踊る
    if (mode === 'clear' || (mode === 'play' && G.combo >= 4)) { g.translate(0, -Math.abs(Math.sin(T * 6)) * 4); g.rotate(Math.sin(T * 6) * 0.08); }
    // 一週間やりきると、部長が満開になる
    if (G.day === 4 && (mode === 'clear' || (mode === 'result' && G.fat < fatMax()))) {
      const b = ease(clamp((G.endT - 0.5) / 1.1, 0, 1));
      if (b > 0) {
        g.strokeStyle = INK; g.lineWidth = 2;
        for (const ring of [[14, 40, 26, 15, '#ff6fa3', 0.2], [11, 18, 22, 14, '#ffb6d2', -0.25]]) {
          g.fillStyle = ring[4];
          for (let i = 0; i < ring[0]; i++) { const a = i / ring[0] * TAU + T * ring[5], d = (r + ring[1]) * b; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, ring[2] * b, ring[3] * b, a, 0, TAU); g.fill(); g.stroke(); }
        }
      }
    }
    g.lineWidth = 7; g.strokeStyle = '#ff9a5c'; g.beginPath(); g.arc(0, 0, r + 2, 0, TAU); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#fff0b8'; g.beginPath(); g.arc(0, 0, r + 3, 0, TAU); g.stroke();
    g.fillStyle = '#140a20'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    // 頭の芽
    g.strokeStyle = '#59b95a'; g.lineWidth = 3; g.lineCap = 'round';
    const sw = Math.sin(T * 2.4) * 3;
    g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(sw, -r - 6, sw, -r - 10); g.stroke();
    g.fillStyle = '#8be07a'; g.beginPath(); g.ellipse(sw - 6, -r - 12, 7, 3.6, 0.45, 0, TAU); g.ellipse(sw + 6, -r - 12, 7, 3.6, -0.45, 0, TAU); g.fill();
    // コンボがつづくと、頭の芽がつぼみ→花になる
    if (G.combo >= 3 && mode !== 'title') { g.save(); g.translate(sw, -r - 20); window.drawItem(g, 'flower', G.combo >= 7 ? 3 : 2, (G.combo >= 7 ? 0.62 : 0.5) + G.joyT * 0.2, sw * 0.05); g.restore(); }
    // 食べたくなるほど口が開く。回しすぎの合図
    const it = G.item, want = mode === 'play' && it && it.mode === 'orbit' ? clamp(((it.a - PI) / TAU - maxLaps() + 1.3) / 1.1, 0, 1) : 0;
    // 顔
    const dx = lookX - HX, dy = lookY - HY, dd = Math.hypot(dx, dy) || 1, ex = dx / dd * 3, ey = dy / dd * 3, e = r * 0.36;
    const blink = (T % 3.7) < 0.13;
    for (const s of [-1, 1]) {
      g.fillStyle = '#fff';
      if (G.fevT > 0) { g.fillStyle = '#ffe14d'; star(s * e, -4, 10 + Math.sin(T * 12), Math.sin(T * 5) * 0.3); continue; }
      if (G.joyT > 0) { g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.arc(s * e, -1, 6, PI * 1.05, PI * 1.95); g.stroke(); continue; }
      if (blink) { g.fillRect(s * e - 6, -5, 12, 2.5); continue; }
      g.beginPath(); g.ellipse(s * e, -4, 7, 8, 0, 0, TAU); g.fill();
      g.fillStyle = '#140a20'; g.beginPath(); g.arc(s * e + ex, -4 + ey, 3.6, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,111,163,.8)'; g.beginPath(); g.ellipse(-r * 0.62, 7, 5 + G.fat * 0.6, 3.4, 0, 0, TAU); g.ellipse(r * 0.62, 7, 5 + G.fat * 0.6, 3.4, 0, 0, TAU); g.fill();
    // 満タン手前では冷や汗
    if (mode === 'play' && G.fat >= fatMax() - 1) { const q = (T * 0.8) % 1; g.globalAlpha = 1 - q; g.fillStyle = '#8fd3ff'; g.beginPath(); g.ellipse(r * 0.66, -r * 0.5 + q * 16, 3, 4.6, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (want > 0.05 && G.eatT <= 0) {
      g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(0, r * 0.42, 5 + want * 5, 3 + want * 7, 0, 0, TAU); g.fill();
      g.fillStyle = '#8fd3ff'; g.beginPath(); g.ellipse(5 + want * 4, r * 0.42 + 4 + want * 6, 2, 2 + want * 4, 0, 0, TAU); g.fill();
    } else if (G.eatT > 0 || mode === 'over') { g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(0, r * 0.42, 7 + G.eatT * 4, 6 + G.eatT * 6, 0, 0, TAU); g.fill(); }
    else { g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); if (G.fat >= fatMax() - 1) { g.moveTo(-6, 10); g.quadraticCurveTo(-3, 6, 0, 10); g.quadraticCurveTo(3, 14, 6, 10); } else g.arc(0, 6, 5, 0.15 * PI, 0.85 * PI); g.stroke(); }
    // 名札。品物が回っているあいだは、たった年数のメーターになる
    const age = meterNow();
    if (age) {
      g.font = '900 14px ' + FONT;
      const mw = Math.max(52, g.measureText(age).width + 16);
      // 飲みこまれる手前の周では、品物が名札の上を通る。そのあいだだけ、名札が消えて場所をゆずる
      const it2 = mode === 'title' ? demo : G.item;
      g.globalAlpha = clamp((Math.hypot((it2.x - HX) * 0.7, it2.y - HY - r) - 26) / 10, 0, 1);
      rr(-mw / 2, r - 10, mw, 20, 6); g.fillStyle = '#1d2f52'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#9ff0ff'; g.stroke();
      txt(age, 0, r + 0.5, 14, '#c9f7ff');
      g.globalAlpha = 1;
    } else {
      rr(-19, r - 9, 38, 17, 6); g.fillStyle = '#e5506d'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      txt(swallowed() ? '満腹' : '部長', 0, r, 12, '#fff');
    }
    drawWear(r, e, g);
    g.restore();
  }
  // 星を集めてもらった飾り（部長の中心が原点。r は体の大きさ、e は目の位置）
  function drawWear(r, e, g) {
    const n = starSum();
    if (n < WEAR[0][0]) return;
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = '#ffd23e'; g.lineWidth = 2.2; g.beginPath();
    for (const s of [-1, 1]) { g.moveTo(s * e + 9.5, -4); g.arc(s * e, -4, 9.5, 0, TAU); }
    if (e > 9.5) { g.moveTo(-e + 9.5, -5); g.lineTo(e - 9.5, -5); }
    g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.8;
    if (n >= WEAR[1][0]) {
      g.save(); g.translate(-r * 0.7, -r * 0.76); g.rotate(-0.7); g.fillStyle = '#ff6fa3';
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(s * 12, -7); g.lineTo(s * 12, 7); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = '#ffb6d2'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); g.stroke(); g.restore();
    }
    if (n >= WEAR[2][0]) {
      g.save(); g.translate(r * 0.62, -r * 0.8); g.rotate(0.62); g.fillStyle = '#ffd23e';
      g.beginPath(); g.moveTo(-11, 3); g.lineTo(-13, -12); g.lineTo(-5, -5); g.lineTo(0, -15); g.lineTo(5, -5); g.lineTo(13, -12); g.lineTo(11, 3); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e5506d'; g.beginPath(); g.arc(0, -2, 2.4, 0, TAU); g.fill(); g.restore();
    }
  }

  function drawGate() {
    // 時の門：ここを通ると1段階育つ
    const y0 = HY - hr() - 20, y1 = HY - R0 - 9, pul = 0.6 + 0.4 * Math.sin(T * 5);
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,225,77,' + (0.35 + pul * 0.4) + ')'; g.lineWidth = 5; g.beginPath(); g.moveTo(HX, y0); g.lineTo(HX, y1); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([3, 6]); g.lineDashOffset = -T * 20; g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.6; g.setLineDash([2, 8]); g.beginPath(); g.arc(HX, HY, R0, 0, TAU); g.stroke();
    // 回る向きの矢印。逆回転すると、いっしょに裏返る
    g.setLineDash([]); g.lineWidth = 3; g.lineJoin = 'round'; g.globalAlpha = mode === 'play' && !G.item ? 0.65 : 0.3; g.strokeStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const a = T * 0.8 + i / 4 * TAU, c = Math.cos(a), s = Math.sin(a);
      g.beginPath();
      for (const p of [[-5, -5], [0, 3], [5, -5]]) { const r = R0 + p[0]; g.lineTo(HX + (c * r - s * p[1]) * G.m, HY + s * r + c * p[1]); }
      g.stroke();
    }
    g.restore();
  }

  // 離しどきの帯。いまの周なら明るい金色、1周あとなら薄く
  const zoneC = { o: null, st: -1, t: 0, list: [], lob: [] }; // 計算が重いので、1秒に20回ほどだけ調べ直す
  // 軌道にそった帯を1本描いて、まん中の点を返す
  function drawBand(a0, a1, ml, now, col) {
    const p = { a: 0, x: 0, y: 0, r: 1 }, pul = 0.5 + 0.5 * Math.sin(T * 9);
    const pad = Math.min((a1 - a0) / 2, 0.07); // 線の丸い端が、届かない所まではみ出さないように
    g.beginPath();
    for (let i = 0; i <= 8; i++) { p.a = lerp(a0 + pad, a1 - pad + 0.001, i / 8); orbitPos(p, ml); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
    g.globalAlpha = now ? 0.95 : 0.6; g.strokeStyle = INK; g.lineWidth = now ? 21 : 15; g.stroke();
    g.globalAlpha = now ? 0.8 + 0.2 * pul : 1; g.strokeStyle = col || (now ? '#ffd23e' : '#ffeb9a'); g.lineWidth = now ? 15 + pul * 2 : 10; g.stroke();
    p.a = (a0 + a1) / 2; orbitPos(p, ml);
    g.globalAlpha = 1;
    return p;
  }
  // 山なりの印：上向きの矢印が流れる。金色の帯がまだ先にあるあいだは、小さく
  function drawLobMark(z, now, o) {
    const p = drawBand(z.a0, z.a1, maxLaps(), now, '#7fe3ff'), sx = G.m >= 0 ? -1 : 1;
    g.strokeStyle = '#9ff0ff'; g.lineWidth = 3.4;
    for (let i = 0; i < 3; i++) {
      const k = (T * 1.1 + i / 3) % 1, y = p.y - 16 - k * 34;
      g.globalAlpha = Math.sin(k * PI) * (now ? 1 : 0.55);
      g.beginPath(); g.moveTo(p.x - 6, y + 6); g.lineTo(p.x, y); g.lineTo(p.x + 6, y + 6); g.stroke();
    }
    // 品物が近づいたら、周回数の文字と重ならないように消える（金色の帯の文字と同じ）
    const lx = clamp(p.x + sx * 37, 24, W - 24);
    g.globalAlpha = (now ? 1 : 0.8) * clamp((Math.hypot(o.x - lx, o.y - p.y) - 62) / 7, 0, 1);
    txt('山なり', lx, p.y - 7, 13, '#9ff0ff', 4); txt('+150', lx, p.y + 9, 13, '#fff', 4);
    g.globalAlpha = 1;
  }
  function drawZones(o) {
    if (zoneC.o !== o || zoneC.st !== o.stage || T - zoneC.t > 0.045) { zoneC.o = o; zoneC.st = o.stage; zoneC.t = T; zoneC.list = zones(o); zoneC.lob = lobZones(o); }
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    const wait = zoneC.list.some(z => z.left === 0 && o.a < z.a1);
    for (const z of zoneC.lob) if (o.a <= z.a1 + 0.02) drawLobMark(z, !zoneC.list.some(q => q.left === 0 && o.a < q.a1 && q.a0 < z.a0), o); //金色の帯が先に来るあいだは小さく
    const told = fx.pops.some(p => p.hint), said = told && !guideBusy(); // told=「まだ早い！ あと1周」が出ている（said は、待たされずにいま見えている）
    const goal = goalOf(o); // 品物の横の数字と同じ。いまの周をまだねらえる（山なりもふくむ）あいだは、先の周の帯を出さない
    for (const z of zoneC.list) {
      // 1周先の帯は、文字をそえられるときだけ描く。帯だけが残ると、部長の横に黄色い棒が浮いて見える
      if (z.left > 0 && (wait || told || z.stage !== goal)) continue;
      // もう通りすぎた帯は消す。残しておくと、離しても届かないのに「ここで離す」と出てしまう（0.05 は、帯を調べるときの刻み）
      if (z.left === 0 && o.a > z.a1 + 0.05) continue;
      const now = z.left === 0, p = drawBand(z.a0, z.a1, maxLaps(), now), q = (p.r + 38) / p.r;
      // 帯の中の星は「どまんなか」に届く所
      if (now && z.ac !== null) {
        const m = { a: z.ac, x: 0, y: 0 };
        orbitPos(m, maxLaps());
        // 品物が重なりはじめたら、うすくして消す。通りすぎた星も出さない（品物との境目が見にくくならないように）
        const ahead = (z.ac - o.a) * p.r, sk = clamp((ahead - 22) / 14, 0, 1); // 品物の半径は26ほど、星は9ほど。ふちが触れるころから消えはじめる
        if (sk > 0) {
          g.globalAlpha = sk; g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2;
          star(m.x, m.y, 9 + 2 * up('bull') + Math.sin(T * 9), T * 0.8); g.stroke(); // まんなかシールを買うと、星も大きくなる
          g.globalAlpha = 1;
        }
      }
      const lx = clamp(HX + (p.x - HX) * q, 28, W - 28), ly = HY + (p.y - HY) * q;
      if (now && said && o.a < z.a0) continue; // 下に「まだ早い！」と出ているあいだは、「タップ」と「待って」を同時に出さない
      // 品物が近づいたら、周回数の文字と重ならないように消える。うすいまま残ると黒くにじんで見えるので、すばやく消す
      const k = clamp((Math.hypot(o.x - lx, o.y - ly) - 62) / 7, 0, 1);
      if (k <= 0.2) continue;
      g.globalAlpha = k;
      if (now) { txt(z.again ? 'ラスト！' : 'ここで', lx, ly - 9, 14, z.again ? '#ff9cc2' : '#ffe14d', 5); txt(o.latch ? 'タップ' : '離す', lx, ly + 9, 15, '#ffe14d', 5); }
      else txt(z.stage + '周めで', lx, ly, 14, '#fff', 5);
      g.globalAlpha = 1;
    }
    g.restore();
  }
  // 離しどきが近づくと、まわりが少し暗くなって、届ける相手に光が当たる
  // others は、ちがう品を待っている人をうすくする強さ（3人いても、だれに届けるかが目に入るように）
  let focus = 0, focusI = -1, others = 0, othersT = '';
  function updateFocus(dt) {
    const o = G.item, on = mode === 'play' && o && o.mode === 'orbit' && zoneC.o === o;
    if (on) othersT = o.type;
    others += ((on ? 1 : 0) - others) * Math.min(1, dt * 7);
    const z = on ? zoneC.list.find(q => q.left === 0 && q.stage === o.stage && o.a > q.a0 - 1.1 && o.a < q.a1 + 0.05) : null;
    if (z) focusI = z.i;
    focus += ((z ? 1 : 0) - focus) * Math.min(1, dt * (z ? 9 : 6));
  }
  function drawFocus() {
    if (focus < 0.02 || mode !== 'play') return;
    g.globalAlpha = 0.3 * focus; g.fillStyle = '#1a0b33'; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1;
    if (!G.cust[focusI]) return;
    const x = cx(focusI), y = RY - 150, gr = g.createLinearGradient(0, y, 0, RY);
    gr.addColorStop(0, 'rgba(255,240,170,0)'); gr.addColorStop(1, 'rgba(255,240,170,' + (0.5 * focus).toFixed(3) + ')');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.lineTo(x + 44, RY); g.lineTo(x - 44, RY); g.closePath(); g.fill();
  }
  // 札を押して選べることを、はじめて別々の注文がならんだときに教える
  function cardTip() {
    if (save.tip.card || mode !== 'play' || G.bannerT > 0) return false;
    // 押しても選べないあいだ（指で回している・もう育った）は出さない。配達中の人の札も選べないので、数えない
    const it = G.item, o = waiting();
    if (it && (!it.latch || it.stage > 0)) return false;
    return o.length > 1 && o.some(c => c.type !== o[0].type);
  }
  function drawCardTip() {
    if (!cardTip() || alertMsg) return; // 説明の帯と同時には出さない
    const cur = G.item ? G.item.type : G.hand, i = G.cust.findIndex(c => active(c) && !due(c) && c.type !== cur);
    if (i < 0) return;
    const x = X(SLOT[i]), b = Math.abs(Math.sin(T * 5)) * 4;
    g.save();
    g.globalAlpha = 0.55 + 0.45 * Math.sin(T * 8); g.lineWidth = 5; g.strokeStyle = '#ffd23e'; rr(x - 47, RY + 16, 94, 100, 15); g.stroke();
    g.globalAlpha = 1; g.fillStyle = '#ffd23e'; g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - 10, RY - 2 - b); g.lineTo(x + 10, RY - 2 - b); g.lineTo(x, RY + 15 - b); g.closePath(); g.fill(); g.stroke();
    g.restore();
    bubble('札を押すと、その人の品を投げられる', x, RY - 14 - b, 1);
  }

  function drawRoof() {
    // フェンス（部長が太るほど引っぱられて曲がる）
    const bend = G.fat * 5 + (mode === 'over' ? G.endT * 14 : 0);
    g.strokeStyle = 'rgba(255,250,240,.62)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
    for (let x = 0; x <= W; x += 39) { const k = 1 - Math.min(1, Math.abs(x - HX) / 220); g.moveTo(x, RY + 2); g.quadraticCurveTo(x, RY - 26, x + (HX - x) * 0.05 * G.fat, RY - 48 - bend * k); }
    g.stroke();
    g.lineWidth = 1.6; g.beginPath();
    for (const h of [16, 32, 48]) for (let x = 0; x <= W; x += 13) { const k = 1 - Math.min(1, Math.abs(x - HX) / 220), y = RY - h - bend * k * h / 48; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
    // 床
    g.fillStyle = '#7fae8c'; g.fillRect(-20, RY - 6, W + 40, H - RY + 40);
    g.fillStyle = '#6b9a7a'; g.fillRect(-20, RY + 4, W + 40, 6);
    // 累計で増える備品
    for (const q of window.DECOS) if (save.total >= q.at) { g.save(); g.translate(q.x, RY - 4); q.draw(g, T); g.restore(); }
    // 庭
    for (const f of G.garden) { const k = Math.min(1, (T - f.b) * 3); g.save(); g.translate(f.x, RY - 8 + f.y * 0.4 - (mode === 'clear' ? Math.abs(Math.sin(T * 5 + f.x)) * 6 : 0)); g.strokeStyle = '#3f9b4c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -12 * k); g.stroke(); g.translate(0, -14 * k); window.drawItem(g, 'flower', f.c, Math.max(0.01, f.s * k), Math.sin(T * 1.6 + f.x) * 0.12); g.restore(); }
    for (const l of G.litter) { const e = clamp((T - l.b) / 0.7, 0, 1); g.save(); g.translate(l.x, RY - 8 - Math.abs(Math.sin(e * PI * 2)) * 20 * (1 - e)); // 落ちたら、2回はずんで止まる
 window.drawAlive(g, l.type, l.stage, 0.6, T + l.x, 0.35); g.restore(); }
  }

  // クリアの場面で、もどってきたお客さん。星が1つ出るたびに1人ずつ、受けとった品をもってあらわれる
  function drawGuest(i) {
    const q = G.guests[i];
    if (!q || mode === 'play' || mode === 'pause') return;
    const at = cfg().time ? 0.3 + i * 0.2 : starAt(i) + 0.08, k = clamp((G.endT - at) * 4, 0, 1);
    if (k <= 0) return;
    const z = k * (1 + 0.3 * Math.sin(k * PI)), up = Math.abs(Math.sin(T * 6 + i * 1.3)) * 6 * k;
    shade(X(SLOT[i]), 19 * z, up, 1);
    g.save();
    g.translate(X(SLOT[i]), RY - up);
    g.rotate(Math.sin(T * 6 + i) * 0.06); g.scale(z, z);
    if (q.stage === 4) drawRide(q.skin || 0, q.type, clamp((G.endT - at - (G.saidI === i ? 2.1 : 0.4)) * 4, 0, 1), T + i); // ひとことを言う人は、言いおわってから乗る
    else {
      window.drawPerson(g, q.skin || 0, 1);
      g.translate(23, -26);
      window.drawAlive(g, q.type, q.stage, 0.8, T + i);
    }
    g.restore();
  }
  // 4周の品（花じいさん、恐竜、惑星など）を受けとった人は、かかえていた品に、逆に乗せてもらう（見た目だけ）
  // k は 0=かかえている、1=乗っている。いちばん上でも足もとから86ほどで、クリアの星の下の文字にかからない
  const RIDE_T = 1.4;
  const LEAVE_T = 1.35; // ふつうに帰る人がいなくなるまでの秒数。お礼のひとこと（1.4秒）だけが、だれもいない所に残らないように
  const rides = c => c.got === 4 && c.kind !== 'boss' && c.state !== 'meh'; // 1周ちがいで受けとった人は、乗らずに首をかしげて帰る
  function drawRide(skin, type, k, t) {
    const e = ease(k), s = lerp(1, 0.7, e);
    const x = lerp(23, 0, e), y = lerp(-26, -22, e), z = lerp(0.8, 1.1, e);
    // 後光は、人のうしろに描く（光のとげが、乗っている人の顔や体にかぶらないように）
    g.save(); g.translate(x, y); g.scale(z, z); window.drawRays(g, t); g.restore();
    g.save(); g.translate(0, -34 * e - Math.sin(k * PI) * 8); g.scale(s, s);
    window.drawPerson(g, skin, 1);
    g.restore();
    g.save(); g.translate(x, y);
    window.drawAlive(g, type, 4, z, t, 0, true);
    g.restore();
  }
  // fit が false のときは、いま離してもだれにも届かない周。落ちる先の人をびっくりさせたり、足もとに輪を出したりしない
  function drawCustomers(tgt, ok, bull, fit) {
    if (!fit) tgt = -1;
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i];
      if (!c) { drawGuest(i); continue; }
      const big = c.kind === 'boss' ? 1.32 : 1;
      const ride = rides(c), end = ride ? RIDE_T : LEAVE_T;
      const x = cx(i) + (c.state === 'happy' ? G.m * Math.pow(Math.max(0, c.t - (ride ? 0.55 : 0.8)), 2) * 260 : 0); // 喜んだ人は、品物をかかえて走って帰る
      let y = RY, sc = 1, al = 1, mood = 0, rot = 0;
      if (c.state === 'in') { const k = clamp(c.t / 0.35, 0, 1); sc = k * (1 + 0.35 * Math.sin(k * PI)); }
      else if (c.state === 'wait') { y -= Math.abs(Math.sin(T * 2.2 + c.hop)) * 2; if (c.pat < c.max * 0.25 && !c.free) { mood = 2; rot = Math.sin(T * 26) * 0.03; } if (tgt === i) mood = 3; else if (calling(c)) { mood = 1; rot = 0; y -= Math.abs(Math.sin(T * 9)) * 6; } if (c.swap > 0) { mood = 1; y -= Math.sin(c.swap / 0.35 * PI) * 16; } if (c.kind === 'rush') y -= Math.abs(Math.sin(T * 9)) * 4;
        if (due(c)) { mood = 3; rot = 0; sc = 1.05; y -= Math.abs(Math.sin(T * 13)) * 5; } // 飛んでくる品物を、背のびして待つ
        if (c.noT > T) { mood = 2; rot = Math.sin((c.noT - T) * 36) * 0.12; } }
      else if (c.state === 'happy') { y -= Math.abs(Math.sin(c.t * 9)) * (c.t > 0.35 ? 9 : 22); mood = 1; al = clamp((end - c.t) * 5, 0, 1); }
      else if (c.state === 'party') { const e = 0.3 + 0.7 * clamp((c.t - 1.4) * 2, 0, 1); y -= Math.abs(Math.sin(c.t * 6 + i)) * (ride ? 7 : 16) * e; mood = 1; rot = Math.sin(c.t * 6 + i) * 0.08 * e; } // ひとことが出ているあいだは、頭がかからないように小さくはねる
      else if (c.state === 'meh') { al = clamp((LEAVE_T - c.t) * 5, 0, 1); rot = Math.sin(c.t * 8) * 0.06; }
      else { mood = 2; al = clamp((LEAVE_T - c.t) * 2, 0, 1); y += c.t * 10; }
      // もうすぐ帰りそうな人は、うすくしない
      if (c.state === 'wait' && others > 0.01 && c.type !== othersT && !due(c) && (c.free || c.pat >= c.max * 0.25)) al = 1 - 0.42 * others;
      shade(x, 19 * sc * big, Math.max(0, RY - y) + (ride && c.state === 'happy' ? 4 : 0), al);
      g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(rot); g.scale(Math.max(0.01, sc * big), Math.max(0.01, sc * big));
      if (ride) { // クリアの場面では、お礼のひとことが消えてから乗る
        drawRide(c.skin, c.type, clamp((c.t - (c.state === 'party' ? 1.6 : 0.35)) * 4, 0, 1), T);
        g.restore();
        continue;
      }
      window.drawPerson(g, c.skin, mood);
      // つれてきた品は、話しているあいだだけ足もとに出す（注文の品とまちがえないように）
      if (c.pet && (c.state === 'in' || c.state === 'wait') && c.wt < 2.6) { g.save(); g.globalAlpha = al * clamp((2.6 - c.wt) * 3, 0, 1); g.translate(-23, -13 - Math.abs(Math.sin(T * 6)) * 5); window.drawItem(g, c.pet[0], c.pet[1], 0.6, Math.sin(T * 5) * 0.12); g.restore(); }
      if (c.got) { g.translate(23, -26); window.drawAlive(g, c.type, c.got, 0.8, T); }
      g.restore();
      if (tgt === i) {
        g.strokeStyle = ok ? '#ffe14d' : 'rgba(255,255,255,.7)'; g.lineWidth = ok ? 4 : 2;
        // 輪は平たくして足もとの少し上に。いちばん下でも RY+4 までなので、札の見出し（RY+5 から）に隠れない
        const ry = RY - 5;
        g.beginPath(); g.ellipse(x, ry, 33 + Math.sin(T * 12) * 2, 5, 0, 0, TAU); g.stroke();
        // いま離すと「どまんなか」
        if (bull) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, ry, 45, 7.5, 0, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2; for (const e of [-46, 46]) { star(x + e, ry, 7, T * 4); g.stroke(); } }
      }
    }
    // 一週間やりきった日は、お客さんがみんな集まる
    if (G.day === 4 && (mode === 'clear' || (mode === 'result' && G.fat < fatMax()))) {
      for (let i = 0; i < 7; i++) {
        const k = clamp((G.endT - 1.2 - i * 0.14) * 4, 0, 1);
        if (k <= 0) continue;
        g.save(); g.translate(88 + i * 46, RY - Math.abs(Math.sin(T * 5 + i * 1.3)) * 9 * k); g.scale(k * 0.9, k * 0.9 * (1 + 0.3 * Math.sin(k * PI)));
        window.drawPerson(g, i, 1); g.restore();
      }
    }
    // 部員
    if (mode !== 'title') {
      const has = !G.item && mode === 'play';
      const yay = mode === 'clear';
      const up = yay ? Math.abs(Math.sin(T * 6)) * 12 : 0;
      shade(X(PX), 19, up, 1);
      g.save(); g.translate(X(PX), RY - up); window.drawMember(g, T, yay || has || (G.item && G.item.mode !== 'orbit')); g.restore();
      if (has && orders().length) { g.save(); g.translate(X(PX), handY() + Math.sin(T * 4) * 1.5); window.drawItem(g, G.hand, 0, 0.95 + G.handT * 1.4); g.restore(); }
    }
  }

  // 札が出る前の場所に、床にかいたチョークの枠と足あとを出す（まだお客さんが来ることが分かるように）
  function drawNextMark(x, y) {
    g.save(); g.translate(x, y); g.globalAlpha = 0.55;
    g.strokeStyle = g.fillStyle = '#9a7f66'; g.lineWidth = 2; g.lineCap = 'round';
    g.setLineDash([7, 8]); rr(-41, 2, 82, 88, 12); g.stroke(); g.setLineDash([]);
    for (const s of [-1, 1]) {
      const up = Math.max(0, Math.sin(T * 5) * s) * 5; // その場で足ぶみ
      g.beginPath(); g.ellipse(s * 9, 34 - up, 5, 8, s * 0.15, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(s * 8, 48 - up, 3.8, 4, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = 0.9; txt('次の人', 0, 71, 14, '#7a5f48');
    g.restore();
  }
  function drawCards(tgt, ok) {
    g.fillStyle = '#e9dcc9'; g.fillRect(-20, RY + 10, W + 40, H - RY + 30);
    g.fillStyle = '#d6c4ac'; g.fillRect(-20, RY + 10, W + 40, 5);
    g.strokeStyle = 'rgba(120,90,70,.16)'; g.lineWidth = 2; g.beginPath();
    for (let y = RY + 38; y < H; y += 24) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    if (mode === 'title') return;
    const cur = G.item ? G.item.type : G.hand;
    const mix = orders().some(c => c.type !== cur); // 注文が1種類だけなら「手もち」の印はいらない
    const spin = !!G.item && G.item.mode === 'orbit', goal = spin ? goalOf(G.item) : 0; // 回しているあいだ、赤い数字は、いまねらう注文の札だけにする（育ちすぎて、ねらう注文がなければ、どれも赤くしない）
    for (let i = 0; i < 3; i++) {
      const c = G.cust[i];
      if (!active(c)) {
        if (mode === 'play' && slotOpen(i)) drawNextMark(X(SLOT[i]), RY + 20);
        continue;
      }
      const x = X(SLOT[i]), y = RY + 20, hot = tgt === i && ok;
      // 通りすぎた注文の札は、次の注文をねらっているあいだ、灰色にして「あとで」と出す（赤い枠と「手もち」は休む）
      const later = goal > 0 && !hot && !(c.due > T) && gone(c, G.item), on = c.type === cur && !later;
      const due = !hot && calling(c); // いまの周が注文どおりの札は、はずむ（通りすぎたら、もとにもどる）
      const k = c.state === 'in' ? clamp(c.t / 0.35, 0, 1) : 1;
      const fid = c.kind === 'mood' && c.mt > 7.5 ? Math.sin(T * 40) * 2 : 0; // もうすぐ気が変わる合図
      g.save(); g.translate(x + fid, y + (1 - k) * 60 + (hot ? -4 : due ? -Math.abs(Math.sin(T * 9)) * 4 : 0)); g.globalAlpha = k;
      rr(-42, 5, 86, 92, 12); g.fillStyle = 'rgba(70,45,30,.2)'; g.fill(); // 床に落ちる影
      rr(-43, 0, 86, 92, 12); g.fillStyle = hot ? '#ffe97a' : due ? '#fff0b0' : on ? '#fffaf0' : '#d9d0dc'; g.fill(); g.lineWidth = hot || (on && mix) ? 4 : 2.5; g.strokeStyle = on && mix && !hot ? '#d92e62' : INK; g.stroke();
      const quiz = c.kind === 'quiz', kd = KIND[c.kind];
      // 変なお客さんや4周の注文の説明中は、その人の札を光らせる（札の文字にかからないように、先に描く）
      if ((c.kind && tipIs('k_' + c.kind)) || (c.stage === 4 && !quiz && tipIs('four'))) glow(-43, 0, 86, 92, 12);
      g.save(); g.translate(-19, 31); window.drawItem(g, c.type, quiz ? 0 : c.stage, 0.88 + c.swap); g.restore();
      if (kd || later) { // 「あとで」は、変なお客さんの見出しと入れかえる（文字の数をふやさない）
        const tag = later ? 'あとで' : c.kind === 'two' ? 'あと' + (c.queue.length + 1) + '個' : c.kind === 'boss' ? '視察 ' + c.step + '/' + c.total : kd.tag;
        g.font = '900 13px ' + FONT;
        const tw = Math.min(86, g.measureText(tag).width + 14);
        rr(-tw / 2, -11, tw, 18, 8); g.fillStyle = later ? '#6d5f7a' : kd.c; g.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke();
        txt(tag, 0, -1.5, 13, '#fff');
      }
      const red = on && (quiz || !spin || (c.stage === goal && !(c.due > T))); // 配達中の人の札は、もうねらわないので赤くしない。「なぞ」の札は、答えが分からないように、色を変えない
      txt(quiz ? '？' : String(c.stage), 14, 30, 29, red ? '#d92e62' : '#7a6c82'); txt('周', 31, 35, 13, INK);
      const name = window.ITEMS[c.type].st[c.stage];
      txt(name, 0, 64, name.length > 5 ? 13 : 15, INK);
      // 待ち時間
      const p = c.free ? 1 : clamp(c.pat / c.max, 0, 1), air = c.due > T && G.fly.some(f => f.lob);
      if (air) { rr(-36, 73, 72, 16, 7); g.fillStyle = '#1f6f9c'; g.fill(); txt('配達中 ↓', 0, 81.5, 12, '#fff'); } // 山なりの品物が落ちてくるのを待っている
      else { rr(-35, 77, 70, 8, 4); g.fillStyle = '#bfb3c4'; g.fill(); }
      if (!air && p > 0.06) { rr(-35, 77, 70 * p, 8, Math.min(4, 35 * p)); g.fillStyle = p > 0.5 ? '#4fae62' : p > 0.25 ? '#f0a02e' : '#e5384f'; g.fill(); }
      // いま手もちの品を待っている札の印
      if (on && mix) { rr(-25, 87, 50, 17, 8); g.fillStyle = '#d92e62'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke(); txt('手もち', 0, 96, 13, '#fff'); }
      g.restore();
    }
    if (mode === 'clear') { drawClearNote(); return; }
    // 部員の下：コンボ
    const px = X(PX);
    if (G.combo > 1) {
      txt(String(G.combo), px, RY + 52, 30 + G.joyT * 10, '#d92e62'); txt('コンボ', px, RY + 78, 15, INK);
      // 5つたまると部長が1つやせる
      const full = G.combo % 5 === 0 ? (G.joyT > 0 ? 5 : 0) : G.combo % 5;
      for (let i = 0; i < 5; i++) { g.fillStyle = i < full ? '#ffb02e' : '#fffaf0'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(px + (i - 2) * 11, RY + 28, 4, 0, TAU); g.fill(); g.stroke(); }
    }
    else if (!G.item && orders().length) { // 品物が回っているあいだは手が空なので、出さない（うすい文字は読みにくい）
      // 絵は部員の頭の上にあるので、ここは名前だけ（同じ絵を2つ出すと、2個もっているように見える）
      txt('手もち', px, RY + 38, 15, INK);
      txt(window.ITEMS[cur].st[0], px, RY + 62, 16 + G.handT * 8, '#d92e62');
    }
    // 超重力ゲージ（火曜日に2件届けてから）
    if (!fevOn()) return;
    const on = G.fevT > 0, fk = on ? G.fevT / G.fevMax : G.fev / FEV_MAX;
    rr(px - 31, RY + 91, 62, 9, 4.5); g.fillStyle = '#bfb3c4'; g.fill();
    if (fk > 0.07) { rr(px - 31, RY + 91, 62 * fk, 9, Math.min(4.5, 31 * fk)); g.fillStyle = on ? ['#ff6fd8', '#ffb02e'][Math.floor(T * 8) % 2] : '#b05be0'; g.fill(); }
    rr(px - 31, RY + 91, 62, 9, 4.5); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke();
    txt('超重力', px, RY + 111, 14, INK);
    if (tipIs('fev')) glow(px - 34, RY + 87, 68, 34, 9);
  }

  // クリアしたときに床へ出る文字。金曜日は一週間の結び
  const ENDING = [[2.8, '月曜日のたねは、全部咲いた'], [4.4, '5日間で、屋上は50年ぶん育った'], [6, '「来週も、来年も、来てね」']];
  function drawClearNote() {
    if (G.day === 4) {
      let i = -1;
      while (i + 1 < ENDING.length && G.endT > ENDING[i + 1][0]) i++;
      if (i < 0) return;
      const t = G.endT - ENDING[i][0], k = clamp(t * 4, 0, 1);
      // 2つめは、この一週間でほんとうに進めた時間と、そのたとえ
      const yr = i === 1 && G.yr >= 1, note = yr ? '外では' + window.clockText(G.sec) + '。' + window.yearNote(G.yr) : '';
      g.save(); g.globalAlpha = k;
      txt(yr ? '気づけば、' + window.yearText(G.yr) + 'たっていた' : ENDING[i][1], HX, RY + 62 + (1 - k) * 10, yr ? 18 : 19, i === 2 ? '#d92e62' : INK);
      if (note) txt(note, HX, RY + 90 + (1 - k) * 10, 15, '#7a5a2a');
      g.restore();
      if (i === 2) txt('部長', HX, RY + 90, 13, '#7a5a2a');
      return;
    }
    const k = clamp((G.endT - (G.starLag ? -0.7 : 0.3)) * 4, 0, 1); // 町の異変を見せているあいだも、床を空けておかない
    g.save(); g.globalAlpha = k;
    if (!G.served) { txt('きょうは、1件も届かなかった…', HX, RY + 62, 18, INK); g.restore(); return; } // お題で0件のとき。「0/0件」とは出さない
    txt('ぴったり ' + G.perfect + '/' + G.served + '件' + (G.bullN ? '　どまんなか ' + G.bullN + '回' : ''), HX, RY + 50 + (1 - k) * 10, 18, INK);
    txt((G.day < 5 ? 'この日 ' + G.dayPt.toLocaleString() + '点　' : '') + '最大 ' + G.maxCombo + 'コンボ', HX, RY + 76 + (1 - k) * 10, 16, '#d92e62');
    const ss = starSum(), w = WEAR.find(q => q[0] > ss), nz = G.newList.slice(0, 7);
    if (nz.length) { // この日はじめて届けた品を、まとめて見せる
      const y = RY + 106 + (1 - k) * 10, x0 = HX - (84 + nz.length * 34) / 2;
      txt('図鑑に登録', x0, y, 14, '#7a5a2a', 0, 'left');
      nz.forEach((q, i) => { g.save(); g.translate(x0 + 101 + i * 34, y); window.drawItem(g, q[0], q[1], 0.6); g.restore(); });
    } else if (G.wishN && G.day < 5) txt('お願いのお礼に、買い出しで2つ選べる', HX, RY + 102 + (1 - k) * 10, 14, '#7a5a2a');
    else if (G.day < 5 && w) txt('あと星' + (w[0] - ss) + 'つで、部長に「' + w[1] + '」', HX, RY + 102 + (1 - k) * 10, 14, '#7a5a2a');
    g.restore();
  }

  // 画面の上の文字（下はしは77）にかぶらないように、高い所の物をうすくする割合。70より上で0、130より下で1
  const airK = y => clamp((y - 70) / 60, 0, 1);
  // use が false のときは、いま離してもだれにも届かない周。点線をうすくして、大事な周だけを目立たせる
  function drawPreview(s, ok, tgt, use) {
    const n = s.pts.length / 2, lim = ok ? n : Math.min(n, 110);
    g.save();
    g.fillStyle = ok ? '#ffe14d' : tgt >= 0 ? '#fff' : 'rgba(255,255,255,.5)';
    const sh = (T * 30) % 4;
    for (let i = sh; i < lim; i += 4) {
      const k = Math.floor(i) * 2, low = airK(s.pts[k + 1]);
      if (low <= 0) { if (ok) continue; break; } // 左上の表示と点数の高さには描かない。届かない線は、そこでおしまいにする（落ちてくる点だけが浮いて残らない）
      g.globalAlpha = (ok ? 1 : use ? 0.75 : 0.32) * (1 - i / lim * 0.45) * low;
      g.beginPath(); g.arc(s.pts[k], s.pts[k + 1], ok ? 4.2 : 2.4, 0, TAU); g.fill();
    }
    g.restore();
  }

  function drawItemNow(o) {
    if (o.trail && o.trail.length > 4) {
      g.lineCap = 'round'; g.strokeStyle = window.ITEMS[o.type].col;
      for (let i = 2; i < o.trail.length; i += 2) { const k = i / o.trail.length; g.globalAlpha = k * 0.6; g.lineWidth = k * 13; if (mode === 'play' && G.combo >= 5) { g.globalAlpha = k * 0.85; g.strokeStyle = 'hsl(' + Math.floor((i * 11 + T * 260) % 360) + ',95%,68%)'; } g.beginPath(); g.moveTo(o.trail[i - 2], o.trail[i - 1]); g.lineTo(o.trail[i], o.trail[i + 1]); g.stroke(); }
      g.globalAlpha = 1;
    }
    let s = 1.05 + (o.popT || 0) * 2;
    let ox = 0;
    if (o.warn) { ox = Math.sin(T * 60) * 2.5; s *= 0.85; }
    // 今の育ち具合：注文の周ならうすい黄色、離しどきは金色、育ちすぎなら赤
    const live = mode === 'play' && o.mode === 'orbit';
    let halo = 'rgba(255,255,255,.28)', col = '#fff', goal = 0; // goal は、次にねらえる注文の周回数
    if (live) {
      const w = waiting().filter(c => c.type === o.type);
      goal = goalOf(o); // 通りすぎた注文は数えない（「1/1周」から「1/2周」に変わる）
      // こい金色は、いま離せば届くときだけ。注文の周になっただけでは、うすい色で待つ（門を通った瞬間に離して、部長の口へ落とさないように）
      if (goNow(o)) { halo = 'rgba(255,225,77,.72)'; col = '#ffe14d'; }
      else if (goal && goal === o.stage) { halo = 'rgba(255,244,190,.42)'; col = '#fff3b0'; }
      else if (w.length && !goal && w.every(c => c.kind !== 'quiz')) { halo = 'rgba(255,90,110,.5)'; col = '#ff9aa8'; }
    }
    g.save(); g.translate(o.x + ox, o.y);
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 25 * s, 0, TAU); g.fill();
    window.drawAlive(g, o.type, o.stage, s, T, Math.sin(o.spin || 0) * 0.25);
    // 変身した瞬間は、白い光につつまれる
    if (o.popT > 0 && o.stage > 0) { const k = clamp(o.popT / 0.3, 0, 1); g.globalAlpha = k * k; g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12 + 14 * k, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (mode === 'title') txt(window.ITEMS[o.type].st[o.stage], 0, o.y > HY + 40 ? -34 : 37, 15, o.stage === 4 ? '#ffe14d' : '#fff', 5);
    if (live && (o.stage > 0 || goal)) {
      // 部長に重ならない外側に出す。部長に近い周で下を通るときは、名札とぶつからないように、品物の下へ回りこむ
      const near = clamp((50 - ((o.r || R0) - hr())) / 10, 0, 1);
      const low = near * clamp((o.y - HY) / (o.r || R0), 0, 1);
      const ph = lerp(-0.61, PI / 2, low);
      const far = (o.stage === 4 ? 11 : o.stage === 3 ? 7 : o.stage === 2 ? 5 : 0) + (o.popT || 0) * 36; // 変身した瞬間は品物がふくらむので、そのぶんも離す。3周めの品は大きめ、最後の姿は後光のぶんさらに大きいので、外へ離す
      const tx = Math.cos(ph) * ((goal ? 40 : 33) + far) * (o.tag || 0);
      const ty = Math.sin(ph) * ((ph < 0 ? 40 : 36) + far);
      txt(goal ? o.stage + '/' + goal + '周' : o.stage + '周', tx, ty, 15, col, 4);
    }
    g.restore();
  }

  function drawCrow(c) {
    if (!c.has && !save.ach.crow) txt('横取り注意', clamp(c.x, 42, W - 42), c.y + 30, 14, '#ffd0dc', 4); // 一度追いはらうまで
    g.save(); g.translate(c.x, c.y + Math.sin(c.t * 5) * 5); g.scale(c.s, 1);
    if (c.has) { g.save(); g.translate(4, 24); window.drawItem(g, c.has.type, c.has.stage, 0.8); g.restore(); }
    const f = Math.sin(c.t * 14) * 14;
    g.fillStyle = '#2b2440'; g.strokeStyle = '#8f86b5'; g.lineWidth = 1.6; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-18, -2); g.lineTo(-30, -7); g.lineTo(-28, 5); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, 19, 11, -0.1, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(17, -7, 9, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#ffb02e'; g.beginPath(); g.moveTo(24, -10); g.lineTo(36, -5); g.lineTo(24, -2); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(19, -9, 3, 0, TAU); g.fill(); g.fillStyle = '#e5384f'; g.beginPath(); g.arc(20, -9, 1.4, 0, TAU); g.fill();
    g.fillStyle = '#3d3459'; g.beginPath(); g.moveTo(-10, -4); g.quadraticCurveTo(-8, -10 - f * 1.6, -20, -8 - f * 2); g.quadraticCurveTo(4, -10 - f, 8, -2); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  function drawFx() {
    for (const p of fx.p) {
      const k = 1 - p.t / p.d;
      g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.c;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath();
      if (p.k) g.ellipse(0, 0, p.r * 1.3, p.r * 0.7, 0, 0, TAU); else g.arc(0, 0, p.r * k, 0, TAU);
      g.fill(); g.restore();
    }
    for (const p of fx.rings) { const k = Math.max(0, p.t / 0.5); g.globalAlpha = 1 - k; g.strokeStyle = p.c; g.lineWidth = 5 * (1 - k) + 0.5; g.beginPath(); g.arc(p.x, p.y, p.big ? hr() + k * R0 : 14 + k * 46, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }
  function drawPops() {
    clearBar();
    const busy = guideBusy();
    for (const p of fx.pops) {
      if (p.t < 0 || (p.hint && busy)) continue; // まだ出番ではない
      const k = p.t / p.d, al = clamp((1 - k) * 4, 0, 1);
      if (p.bub && alertMsg && Math.abs(p.y - 6 - alertY()) < 48) continue; // 説明の帯と重なるひとことは出さない
      if (p.bub) { bubble(p.txt, p.x, p.y - Math.min(1, p.t * 7) * 6, clamp((p.d - p.t) * 7, 0, 1),p.flat ? 0 : 1, p.x); continue; } // しっぽで、だれのことばかを示す
      const s = p.size * (p.t < 0.12 ? 0.6 + p.t / 0.12 * 0.55 : 1.15 - Math.min(0.15, (p.t - 0.12)));
      if (p.fol && p.fol === G.item) p.x = HX + (p.fol.x - HX) * 0.6; // 変身の文字は、品物を追いかける
      if (p.early) { if (G.item !== p.early || atBand(p.early)) continue; p.txt = earlyText(p.early); } // 帯に触れたら消え、入った瞬間に「いま！」へかわる
      if (p.hint) { g.save(); g.globalAlpha = al; txt(p.txt, HX, alertMsg ? HY + hr() + 40 : guideNow(), s, p.col, 6); g.restore(); continue; }
      g.save(); g.globalAlpha = al; g.font = '900 ' + s + 'px ' + FONT;
      const w = g.measureText(p.txt).width / 2 + 6, rise = k * (p.rise || 24);
      txt(p.txt, clamp(p.x, w, Math.max(w, W - w)), p.y - rise, s, p.col, 5); g.restore();
    }
  }

  // はじめて届けた品物のカード。図鑑のメモをその場で見せる
  function drawZCard(type, stage, y) {
    const memo = window.ITEM_MEMO[type][stage], name = window.ITEMS[type].st[stage];
    g.font = '900 12.5px ' + FONT;
    const w = clamp(g.measureText(memo).width + 74, 210, W - 14), x = HX - w / 2;
    rr(x, y - 27, w, 54, 14); g.fillStyle = '#fffaf0'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x + 31, y, 23, 0, TAU); g.fill();
    g.save(); g.translate(x + 31, y); window.drawAlive(g, type, stage, 0.8, T); g.restore();
    txt(name, x + 62, y - 11, 16, '#d92e62', 0, 'left');
    txt('図鑑に登録', x + w - 12, y - 11, 12, '#24703f', 0, 'right');
    txt(memo, x + 62, y + 12, 12.5, INK, 0, 'left');
  }

  // あと1つで満タンのとき、画面のふちを赤くする
  function drawDanger() {
    if (mode !== 'play' || G.fat < fatMax() - 1) return;
    const a = calm ? 0.3 : 0.3 + 0.16 * Math.sin(T * 5);
    for (const s of [0, 1]) {
      const x = s ? W : 0, gr = g.createLinearGradient(x, 0, s ? W - 46 : 46, 0);
      gr.addColorStop(0, 'rgba(229,56,79,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(229,56,79,0)');
      g.fillStyle = gr; g.fillRect(s ? W - 46 : 0, 0, 46, RY + 10);
    }
  }
  function drawHud() {
    const d = cfg();
    drawDanger();
    txt(d.n, 12, 22, 19, '#fff', 5, 'left');
    txt(Math.round(G.showScore).toLocaleString(), HX + 8, 23, 25, G.recOn ? '#ffe14d' : '#fff', 6); // ベストをこえたら金色
    if (mode !== 'clear') drawGauges(d); // クリアの場面では、星の評価とお知らせに場所をゆずる
    drawNotices(d);
  }
  // 左上の進みぐあいと、食べすぎメーター、風
  function drawGauges(d) {
    if (d.time) { const n = Math.ceil(G.left); txt(n > 0 ? 'のこり ' + n + '秒' : mode === 'result' ? '時間ぎれ' : 'ラスト1投！', 12, 47,n <= 10 ? 17 + Math.sin(T * 12) : 15, n <= 10 ? '#ff8f9f' : '#ffe9a8', 4, 'left'); const q = MEDAL[medalN(G.score)]; txt(q ? q[1] + 'まで ' + (q[0] - G.score) : '金メダル！', 12, HUD_Y, 14, q ? q[2] : '#ffe14d', 4, 'left'); }
    else if (G.day === 5) {
      txt('お届け ' + G.served + '件', 12, 46, 14, '#ffe9a8', 4, 'left');
      if (G.satOld > 0) txt(G.served > G.satOld ? '最高記録！' : '最高 ' + G.satOld + '件', 12, HUD_Y, 14, G.served > G.satOld ? '#9ff0c0' : '#fff', 4, 'left');
    }
    else {
      // 届けるほど、横の花が育つ。ノルマに届くと花じいさん
      const n = Math.min(G.served, d.quota), up = 1 + G.joyT * 0.35;
      g.save(); g.translate(20, 45); window.drawItem(g, 'flower', Math.floor(n / d.quota * 4), 0.44 * up); g.restore();
      txt(G.bossDue || G.bossOn ? '最後の視察' : 'お届け ' + n + '/' + d.quota, 33, 46, 14, G.joyT > 0 ? '#ffe14d' : '#ffe9a8', 4, 'left');
      if (tipIs('quota')) glow(6, 34, 98, 24, 10);
    }
    // まだねらえる星。もらうのはクリアのときなので、ここでは枠だけ（食べすぎ・ぴったりでない配達で1つずつ消える）
    if (G.day < 5) {
      txt('ねらえる星', 12, HUD_Y, 14, '#fff', 4, 'left');
      g.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const lost = i === 1 ? G.ate > 0 : i === 2 && G.perfect !== G.served;
        g.fillStyle = 'rgba(51,32,61,.6)'; star(hudStarX(i), HUD_Y, 7, 0);
        g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
        g.lineWidth = 2; g.strokeStyle = lost ? '#8a7f9c' : '#ffd23e'; g.stroke();
      }
    }
    drawWish();
    if (G.rope > 0) txt('命づな' + G.rope, 80, 23, 13, '#ffe9a8', 4, 'left');
    // 食べすぎメーター。右はしの丸を 276 にそろえ、一時停止ボタン（左はし 294）にかからないようにする。丸が7つのときも、文字の左はしは 113
    const n = fatMax(), gap = n > 5 ? 15 : 17, x0 = 276 - (n - 1) * gap, danger = G.fat >= n - 1;
    if (G.meterT > 0) { // 太った直後はメーターを光らせる
      g.save(); g.globalAlpha = Math.min(1, G.meterT * 2) * (0.7 + 0.3 * Math.sin(T * 16));
      rr(x0 - 80, 37, 80 + (n - 1) * gap + 12, 25, 11); g.fillStyle = '#d92e62'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffe14d'; g.stroke(); g.restore();
    }
    // 食べすぎの説明の帯が出ているあいだと、練習のとき（ふえていない）は、同じことを言わない
    if (mode === 'play' && !tipIs('eat') && G.fat > 0 && (G.meterT > 0 || danger)) txt('あと' + (n - G.fat) + 'つで屋上消滅', 204, 76, 13, '#ffd0dc', 4);
    txt('食べすぎ', x0 - 13, 50, 15, danger && Math.sin(T * 10) > 0 ? '#ff8f9f' : '#fff', 4, 'right');
    for (let i = 0; i < n; i++) { g.fillStyle = i < G.fat ? '#e5384f' : 'rgba(255,255,255,.35)'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(x0 + i * gap, 50, 6.4, 0, TAU); g.fill(); g.stroke(); }
    if (d.wind && Math.abs(G.wind) > 30 && !(toastOn() && toasts[0].card)) { // 図鑑カードが出ているあいだは、重なるので休む
      const s = G.wind > 0 ? 1 : -1, k = Math.min(1, Math.abs(G.wind) / 320); // 強風でも、まん中のひとことやお知らせに届かない長さまで
      const wy = 92; // 「ねらえる星」の下
      txt('風', s > 0 ? 20 : W - 20, wy, 15, '#dff3ff', 4);
      g.strokeStyle = '#dff3ff'; g.lineWidth = 4; g.lineCap = 'round'; const x = s > 0 ? 34 : W - 34, l = (14 + 30 * k) * s;
      g.beginPath(); g.moveTo(x, wy); g.lineTo(x + l, wy); g.lineTo(x + l - 7 * s, wy - 6); g.moveTo(x + l, wy); g.lineTo(x + l - 7 * s, wy + 6); g.stroke();
    }
  }
  // 帯の説明、お知らせ、曜日の見出し、クリアの文字
  function drawNotices(d) {
    if (alertMsg) {
      const a = alertMsg, k = clamp(a.t * 7, 0, 1) * clamp((a.d - a.t) * 5, 0, 1), y = alertY();
      g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(51,32,61,.84)'; g.fillRect(-20, y - 33 * k, W + 40, 66 * k);
      txt(a.a, HX + (1 - k) * 60, y - 11, 27, a.col); txt(a.b, HX - (1 - k) * 60, y + 17, 15, '#fff'); g.restore();
    }
    if (toastOn()) {
      const a = toasts[0], k = clamp(a.t * 6, 0, 1) * clamp((a.d - a.t) * 5, 0, 1);
      const cl = mode === 'clear' ? 64 : 0; // クリアの文字や星と重ならないように、点数のすぐ下へ
      g.save(); g.globalAlpha = k;
      if (a.card) drawZCard(a.card[0], a.card[1], (cl ? 70 : clamp(HY - R0 - 34, 110, 124)) - (1 - k) * 16);
      else {
        g.font = '900 14px ' + FONT;
        const w = g.measureText(a.txt).width + 28, y = (cl || (d.wind ? 118 : 102)) - (1 - k) * 14; // 風の日は、風の矢印の下に
        rr(HX - w / 2, y - 15, w, 30, 15); g.fillStyle = 'rgba(51,32,61,.92)'; g.fill(); g.lineWidth = 2; g.strokeStyle = a.col; g.stroke();
        txt(a.txt, HX, y + 1, 14, a.col);
      }
      g.restore();
    }
    if (G.bannerT > 0) {
      const k = clamp(G.bannerT * 3, 0, 1) * clamp((G.banD - G.bannerT) * 6, 0, 1);
      g.save(); g.globalAlpha = k; g.fillStyle = 'rgba(51,32,61,.88)'; g.fillRect(-20, HY - 62, W + 40, 124);
      txt(d.title || d.n, HX, HY - 32, 34, '#ffe14d'); txt(d.sub, HX, HY + 5, 16, '#fff'); txt(goalText(d), HX, HY + 36, 19, '#ffb6d2');
      if (G.day < 5 && save.db[G.day] > 0) txt('この日の最高 ' + save.db[G.day].toLocaleString() + '点', HX, HY + 80, 15, '#ffe9a8', 5);
      g.restore();
    }
    if (mode === 'clear') {
      const k = clamp(G.endT * 4, 0, 1);
      g.save(); g.translate(HX, clearTitleY()); g.scale(k * (1 + 0.04 * Math.sin(T * 8)), k); txt(d.time ? '時間ぎれ！' : d.n + ' クリア！', 0, 0, 34, '#ffe14d', 8); g.restore();
      // 三つ星の評価
      for (let i = 0; i < G.stars.length; i++) {
        const q = clamp((G.endT - starAt(i)) * 5, 0, 1);
        if (q <= 0) { // 1つめの星が出たら、残りの星の場所を枠だけで見せておく
          if (G.endT > starAt(0)) { g.save(); g.globalAlpha = 0.45; g.fillStyle = INK; g.strokeStyle = '#ffe9a8'; g.lineWidth = 2; g.lineJoin = 'round'; star(HX + (i - 1) * 92, clearStarY(), 22, 0); g.stroke(); g.restore(); }
          continue;
        }
        g.save(); g.translate(HX + (i - 1) * 92, clearStarY()); g.globalAlpha = q;
        g.fillStyle = G.stars[i] ? '#ffd23e' : 'rgba(51,32,61,.55)'; g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round';
        star(0, 0, 24 * (1 + (1 - q) * 1.4), G.stars[i] ? Math.sin(T * 3 + i) * 0.12 : 0); g.stroke();
        txt(['クリア', '食べすぎ0', '全部ぴったり'][i], 0, 37, 13, G.stars[i] ? '#fff' : '#d8d2ea', 4);
        g.restore();
      }
    }
  }

  function drawTip(ok) {
    if (mode !== 'play' || G.bannerT > 0.3 || alertMsg) return;
    const y = guideNow(), o = G.item;
    const teach = G.day === 0 || save.total < 4; // お題から始めた人にも教える
    if (teach && G.served < 3 && (!o || !o.stage) && !toasts.length && !fx.pops.some(p => !p.bub && p.y < HY - R0)) txt('↓ ここを通ると育つ', HX, HY - R0 - 22, 13, '#ffe9a8', 4);
    if (fx.pops.some(p => p.hint) || guideBusy()) return; // 同じ場所に別の案内や「5コンボ！」が出ている
    if (!o && !G.fly.length && G.served < 2 && teach && orders().length && !tipHold()) { // 説明を読んでもらう間は、「押しっぱなし」と急がせない
      txt(G.latchN ? '画面をタップ（長押しでもOK）' : '画面を押しっぱなし', HX, y, (G.latchN ? 17 : 19) + Math.sin(T * 6), '#ffe14d', 6);
      // 押す場所を波紋で見せる
      g.save(); g.strokeStyle = '#ffe14d'; g.lineWidth = 3;
      for (let i = 0; i < 2; i++) { const k = (T * 0.9 + i * 0.5) % 1; g.globalAlpha = 1 - k; g.beginPath(); g.arc(HX, y + 34, 6 + k * 15, 0, TAU); g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(HX, y + 34, 6, 0, TAU); g.fill();
      g.restore();
    } else if (o && o.mode === 'orbit' && ((teach && G.served < 3) || finale() || (novice() && coach()))) {
      // お客さんが2人いても、つぎにねらえる注文を1つだけ案内する
      const w = waiting().filter(q => q.type === o.type && q.kind !== 'quiz');
      const band = zoneC.o === o && zoneC.list.find(z => z.left === 0 && o.a < z.a0);
      // 品物の横の数字と同じ goal を見る。goal がいまの周のあいだは、先の注文の「あと○周」を出さない
      const goal = goalOf(o), more = goal - o.stage;
      // 次の帯に「○周めで」と出ているときは、同じことを下でくり返さない（最初の1件と、続けて外している人には出す）
      const shown = zoneC.o === o && zoneC.list.some(z => z.left === 1) && G.served > 0 && !coach();
      if (ok || goNow(o)) txt(o.latch ? 'いま！タップ' : 'いま！離して', HX - 20, y, 25, '#ffe14d', 7);
      else if (band ? band.again : o.stage === 4 && !o.warn && goal === 4 && !stillOk(o)) txt('もう1回！ 次の金色で' + (o.latch ? 'タップ' : '離す'), HX - 10, y, 18, '#ffe9a8', 6);
      else if (band) { // 帯の横にも「ここで離す」と出るので、慣れたら（続けて外している人をのぞいて）出さない
        if (G.served < 2 || coach()) txt('金色の帯に入ったら' + (o.latch ? 'タップ' : '離す'), HX - 20, y, 18, '#ffe9a8', 6);
      } else if (more > 0) {
        const wait = (o.latch ? 'そのまま待って。あと' : 'まだ押したまま。あと') + more + '周';
        if (!shown) txt(passedText(o, more) || wait, HX, y, 18, '#fff', 6);
      }
      else if (zoneC.o === o && zoneC.lob.some(z => o.a < z.a1)) txt('水色の印でも、まだ間に合う', HX, y, 18, '#9ff0ff', 6);
      else if (w.length && !goal) txt((w.some(q => q.stage === o.stage) ? '通りすぎた。' : '育ちすぎ。') + '飛ばしてやり直そう', HX - 10, y, 17, '#ffb3bf', 6);
    }
  }

  // 部長のひとこと
  function drawSay() {
    const tl = mode === 'title', fade = clamp(G.sayT * 4, 0, 1), al = fade * (tl ? 1 : G.sayA);
    if (!tl && G.bannerT > 0) return;
    if (al < 0.03) return;
    if (mode === 'clear') { // クリアでは、部長と星のあいだ。低い画面で名札にかかるときは、「クリア！」と部長のあいだ
      const under = Math.min(HY + 98, clearStarY() - 45), low = under < HY + hr() + 31;
      bubble(G.say, HX + G.sayX, low ? clearTitleY() + 38 : under, al, low ? 1 : -1, HX);
      return;
    }
    if (!tl) { // 部長の右上。頭の芽（コンボ中は花）にかからない高さに出し、しっぽを部長へ向ける
      const y = HY - hr() - (G.combo >= 3 ? 56 : 32);
      bubble(G.say, HX + 62, y, al, 1, HX + 22);
      return;
    }
    if (R0 < 90) { bubble(G.say, HX, HY - hr() - 30, al); return; } // 低い画面では、お客さんと重ならないように部長の上へ
    // タイトル：お手本の品物が離される場所（右）を空けて、そのぶん左へよせる。品物が通るあいだは、うすくなって場所をゆずる
    g.font = '900 13px ' + FONT;
    const hw = g.measureText(G.say).width / 2 + 9;
    // 縦に長い画面では、軌道の外（お手本のお客さんの左）に、小さい部長つきで出す
    if (TB - HY >= R0 + 58 && hw * 2 + 38 < demoX() - 44) {
      const by = (HY + R0 + TB) / 2;
      bubble(G.say, hw + 38, by, al);
      g.save(); g.globalAlpha = al; miniBoss(24, by, 1.5); g.restore();
      return;
    }
    const y = HY + hr() + 30, e = { a: TAU * demo.want + 0.1, x: 0, y: 0 };
    orbitPos(e, 5.2);
    const x = Math.max(hw + 8, Math.min(HX, e.x - 32 - hw));
    const gap = Math.hypot(Math.max(0, Math.abs(demo.x - x) - hw), Math.max(0, Math.abs(demo.y - y) - 13));
    const near = demo.hold > 0 ? 1 : clamp((gap - 20) / 10, 0, 1);
    if (al * near > 0.03) bubble(G.say, x, y, al * near, -1, HX);
  }

  function draw() {
    g.setTransform(S, 0, 0, S, 0, 0);
    g.globalAlpha = 1;
    const sk = fx.shake * (calm ? 0.1 : 0.5);
    if (sk > 0) g.translate(rnd(-1, 1) * sk, rnd(-1, 1) * sk);
    // ぴったり届いた瞬間、お客さんへ少し寄る
    if (fx.punch > 0 && !calm) { const z = 1 + 0.055 * fx.punch * fx.punch; g.translate(fx.px, fx.py); g.scale(z, z); g.translate(-fx.px, -fx.py); }
    drawBack();
    drawWeather();
    drawFeverRays();
    const o = mode === 'title' ? (demo.hold > 0 ? null : demo) : G.item;
    let s = null, tgt = -1, ok = false, bull = false, fit = false; // fit は、いまの周をほしい人がいるか
    if (mode === 'play' && o && o.mode === 'orbit') {
      const a = aim(o);
      s = a.s; tgt = a.tgt; ok = a.ok;
      if (a.hit && a.taught) { o.gold = s; o.goldT = T; o.goldS = o.stage; o.goldQ = !ok; o.goldC = G.cust[tgt]; }
      if (ok && !o.wasOk) { window.Snd.play('ready'); fx.pops = fx.pops.filter(p => !p.hint); }
      o.wasOk = ok;
      bull = ok && Math.abs(s.x - cx(tgt)) < bullW();
      if (bull && !o.wasBull) window.Snd.play('core');
      o.wasBull = bull;
    }
    const over = mode === 'over' || (mode === 'result' && G.fat >= fatMax());
    const k = over ? clamp((G.endT - 0.5) / 1.8, 0, 1) : 0;
    const look = o || G.fly[0] || (mode === 'title' ? { x: demoX(), y: TB } : { x: HX, y: RY });
    if (over) {
      drawHole(HX, RY);
      if (k < 1) {
        const e = k * k;
        g.save(); g.translate(HX, HY); g.rotate(e * 5); g.scale(1 - e, 1 - e); g.translate(-HX, -HY);
        drawRoof(); drawCustomers(-1, false); drawCards(-1, false); g.restore();
      }
    } else {
      drawRoof();
      drawHole(look.x, look.y);
      drawGate();
      drawFocus();
      if (mode === 'play' && o && (o.mode === 'orbit' || o.mode === 'intro')) drawZones(o);
      // 「なぞ」の注文があるときは、答えが分からないように、いつもねらえる周としてあつかう
      if (s) fit = ok || waiting().some(c => c.type === o.type && (c.kind === 'quiz' || (c.stage === o.stage && !spent(c))));
      drawCustomers(tgt, ok, bull, fit);
      // 床の札とコンボも、点数と同じく、ゆれと「お客さんへ寄る」動きをかけない（コンボの点が、画面の左へ切れないように）
      g.save();
      g.setTransform(S, 0, 0, S, 0, 0);
      drawCards(tgt, ok);
      drawCardTip();
      g.restore();
      if (mode === 'title') drawDemo();
    }
    if (G.orb && (mode === 'play' || mode === 'pause')) drawOrb(G.orb, G.item);
    if (s) drawPreview(s, ok, fit ? tgt : -1, fit || !!G.bag || !!G.crow); // 部費袋やカラスをねらえるときは、点線は濃いまま
    if (o) drawItemNow(o);
    for (const f of G.fly) {
      // 山なりは、落ちてくる場所を輪で見せる
      if (f.lob && f.end === 'floor') {
        const k = clamp(1 - f.t / (f.pts.length / 120), 0, 1);
        g.strokeStyle = '#9ff0ff'; g.lineWidth = 3;
        for (const e of [1, 0.55]) { g.beginPath(); g.ellipse(f.lx, RY - 5, (20 + 46 * k) * e, (4 + 4 * k) * e, 0, 0, TAU); g.stroke(); }
      }
      // 山なりで画面の上まで飛んだ品物は、「お届け」や点数の文字にかぶるので、遠くへ行ったように小さく、うすくする
      const far = airK(f.y), fade = 0.16 + 0.84 * far;
      // 飛んだあとに残る尾
      const at = Math.min(f.pts.length / 2 - 1, Math.floor(f.t * 60));
      g.fillStyle = f.hit ? '#ffe14d' : window.ITEMS[f.type].col; // 届くときは金色の尾
      for (let j = 8; j > 0; j--) { const i = (at - j * 2) * 2; if (i < 0) continue; const k = 1 - j / 9; g.globalAlpha = k * 0.55 * fade; g.beginPath(); g.arc(f.pts[i], f.pts[i + 1], 3 + k * 9, 0, TAU); g.fill(); }
      g.globalAlpha = fade;
      g.save(); g.translate(f.x, f.y); window.drawItem(g, f.type, f.stage, (1.05 + 0.4 * Math.max(0, 1 - f.t / 0.16)) * (0.6 + 0.4 * far), f.spin); g.restore();
      g.globalAlpha = 1;
    }
    if (G.bag) drawBag(G.bag);
    if (G.crow) drawCrow(G.crow);
    drawFx();
    drawSay();
    // ここから先の文字は、ゆれと「お客さんへ寄る」動きをかけない。点数や「お届け」が画面の外へ切れないように
    g.setTransform(S, 0, 0, S, 0, 0);
    if (mode !== 'title') { drawHud(); drawTip(ok); }
    drawPops();
    if (fx.flash > 0) { g.globalAlpha = fx.flash * (calm ? 0.3 : 1); g.fillStyle = '#fff6c8'; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; }
  }

  // ===== 入力 =====
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return; // PCの右クリックなどでは、投げたり飛ばしたりしない
    if (e.cancelable) e.preventDefault();
    window.Snd.init();
    if (pid !== null && pid !== e.pointerId && mode === 'play' && G.down) return; // 2本めの指は数えない。同じ指（マウス）なら、離した知らせが届かなかっただけなので受けつける
    pid = e.pointerId;
    const r = cv.getBoundingClientRect();
    press((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
  });
  const endPointer = e => { if (e.pointerId === pid) { pid = null; unpress(); } };
  window.addEventListener('pointerup', e => { window.Snd.init(); endPointer(e); });
  // 通知や端末の操作で指の動きが打ち切られたときは、離したことにしない。品物は回りつづけ、次のタップで飛ばせる
  function letGo() {
    pid = null; G.down = false; G.queued = false;
    if (mode === 'play' && G.item && G.item.mode !== 'back') G.item.latch = true;
  }
  window.addEventListener('pointercancel', e => { if (e.pointerId === pid) letGo(); });
  window.addEventListener('blur', () => { if (G.down) letGo(); }); // PCで、押したまま別の窓へ移ったとき
  window.addEventListener('pointerdown', () => { byKey = false; });
  document.addEventListener('contextmenu', e => { if (e.target !== $('pimg')) e.preventDefault(); }); // 記念写真だけは保存できるように
  // 買い出しや結果の枠がまだスクロールしているあいだに触ると、取り消せない touchstart が来る。そのときに preventDefault を呼ぶとエラーが出るので、取り消せるときだけ呼ぶ
  cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  const isKey = e => e.code === 'Space' || e.code === 'Enter';
  window.addEventListener('keydown', e => {
    // 押しっぱなしのくり返しでは、何も選ばない（クリアの早送りから押したままで、買い出しの道具を勝手に買わないように）
    if (isKey(e) && e.repeat) { e.preventDefault(); return; }
    if (isKey(e) || e.code === 'Tab') byKey = true;
    if ((mode === 'clear' || mode === 'over') && isKey(e)) { e.preventDefault(); if (!e.repeat) press(HX, HY); } // 演出の早送り
    else if (mode === 'play' && isKey(e)) { e.preventDefault(); if (!e.repeat) { window.Snd.init(); press(HX, HY); } }
    else if (e.code === 'Escape' && mode === 'play') pause();
    else if (e.code === 'Escape' && !e.repeat && mode === 'pause') $('bResume').click();
    else if (mode === 'play' && !G.item && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { // PC：左右キーで品物を選ぶ
      e.preventDefault();
      const o = waiting(), i = o.findIndex(c => c.type === G.hand), s = (e.code === 'ArrowRight' ? 1 : -1) * G.dir;
      for (let k = 1; k < o.length; k++) { const c = o[(i + s * k + o.length * 4) % o.length]; if (c.type !== G.hand) { setHand(c.type); G.chose = c.type; seenTip('card'); break; } }
    }
    else if (isKey(e) && !e.repeat && document.activeElement === document.body) { // PC：キーだけで始める・やり直す
      const id = mode === 'result' ? ($('photo').classList.contains('on') ? 'bPClose' : 'bRetry') : mode === 'pause' ? 'bResume' : mode === 'title' && $('title').classList.contains('on') ? 'bStart' : '';
      if (id) { e.preventDefault(); $(id).click(); }
    }
  });
  window.addEventListener('keyup', e => { if (mode === 'play' && isKey(e)) { e.preventDefault(); unpress(); } });

  // 休けい画面に出す、いま屋上にあるしかけとお客さんの説明（多くても4つ）
  const TRICK = {
    crow: ['カラス', '品物を横取り。重い石とネコは強い'],
    flip: ['逆回転', 'ときどき、左右がひっくり返る'],
    clock: ['さかさ時計', '通ると1段階若返る'],
    orb: ['時のしずく', '書いてある周に通ると、得点'],
    bag: ['部費袋', '品物を当てると、ボーナス'],
    wind: ['風', '飛ぶ向きが曲がる。点線を見て離す']
  };
  const KIND_NAME = { rush: '急ぎ', two: '2つほしい', quiz: 'なぞ', walk: 'うろうろ', mood: '気まぐれ' };
  function trickList() {
    const d = cfg(), r = [];
    for (const k of Object.keys(KIND_NAME)) if (orders().some(c => c.kind === k)) r.push([KIND_NAME[k], KIND_TIP[k][1]]);
    for (const k of Object.keys(TRICK)) if (k === 'bag' || k === 'orb' ? extraOn(k) : d[k]) r.push(TRICK[k]);
    if (fevOn()) r.push(['超重力', 'ぴったりでたまる。満タンで得点2倍']);
    return r.slice(0, 4);
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause'; G.down = false; G.queued = false; pid = null;
    if (G.item) { G.item.latch = true; G.item.soon = false; } // 回していた品物は、もどっても回りつづける（次のタップで飛ばす）
    // まだ出会っていない操作の説明は出さない
    for (const e of document.querySelectorAll('#pause .tue')) e.hidden = G.day === 0;
    $('pBull').hidden = firstVisit() && G.day === 0 && !G.bullN; // はじめての月曜日は、どまんなかを一度出してから
    $('pLob').hidden = !lobOn();
    $('pWish').hidden = !G.wish;
    // 説明の帯を読みのがしても、ここで読み返せる
    const list = trickList(), box = $('pNow');
    box.textContent = '';
    for (const q of list) {
      const li = document.createElement('li'), b = document.createElement('b');
      b.textContent = q[0]; li.appendChild(b); li.appendChild(document.createTextNode('：' + q[1]));
      box.appendChild(li);
    }
    box.hidden = !list.length; $('pMsg').hidden = !!list.length;
    window.Snd.music(false); show('pause');
  }
  const click = (id, fn) => $(id).addEventListener('click', () => { window.Snd.init(); window.Snd.play('ui'); fn(); $(id).blur(); });
  click('bStart', () => { if (mode === 'title') newRun(save.day); });
  click('bShopX', () => { if (mode === 'shop') goTitle(); });
  click('bShopR', () => { if (mode === 'shop' && !tooSoon()) retry(); });
  click('bPause', pause);
  click('bResume', () => { if (mode !== 'pause') return; mode = 'play'; window.Snd.music(true, tune()); if (G.fevT > 0) window.Snd.fever(true); show(null); if (G.item) G.stop = 0.7; /* もどった直後は少しゆっくり動かし、品物を目で追えるようにする */ resumeHint(G.item); });
  // 休けいからもどったときの案内。まだ周が足りないのに「次のタップで飛ばす」と言ったり、ねらう注文がないのに「金色の帯で」と言ったりしない
  function resumeHint(o) {
    if (!o || o.mode === 'back') return;
    const s = !o.stage ? latchText() : goalOf(o) ? holdText(o) : '回ってるよ。次のタップで飛ばす';
    hint(s).seed = true;
  }
  // とちゅうでやめても、やり直しても、ベストは残す（今日のお題はのぞく）
  function keepBest() {
    if (mode !== 'pause' || G.day > 5 || G.score <= save.best) return;
    save.best = G.score; G.oldBest = G.score;
    store();
  }
  click('bAgain', () => { if (mode !== 'pause') return; keepBest(); retry(); });
  click('bQuit', () => { keepBest(); goTitle(); });
  click('bHome', () => { if (mode === 'result' && !tooSoon()) goTitle(); });
  click('bRetry', () => { if (mode !== 'result' || tooSoon()) return; if ($('bRetry').dataset.next) openShop(false); else retry(); });
  click('bPhoto', openPhoto);
  click('rcv', openPhoto);
  click('bPClose', () => { if (mode === 'result') show('result'); });
  // 結果の文章をコピーする（通信はしない）
  click('bCopy', () => {
    const s = '屋上ブラックホール園芸部\n' + (G.day === 6 ? '今日のお題「' + cfg().title + '」' : cfg().n) + '：' + G.score.toLocaleString() + '点・お届け' + G.served + '件・最大' + G.maxCombo + 'コンボ\n' + $('resL').textContent;
    const done = ok => { $('bCopy').textContent = ok ? 'コピーしました' : 'コピーできませんでした'; };
    const old = () => {
      const t = document.createElement('textarea');
      let ok = false;
      t.value = s; t.readOnly = true; t.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text';
      wrap.appendChild(t);
      try { t.select(); t.setSelectionRange(0, s.length); ok = document.execCommand('copy'); } catch (e) { /* 無視 */ }
      t.remove(); done(ok);
    };
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(() => done(true), old); else old(); } catch (e) { old(); }
  });
  click('bDaily', () => newRun(6));
  click('bZukan', () => { zTab = 0; zPage = 0; zSel = null; drawZukan(); show('zukan'); });
  click('bZPage', () => { zPage = 1 - zPage; zSel = null; drawZukan(); });
  $('zcv').addEventListener('click', e => {
    if (zTab) return;
    const r = $('zcv').getBoundingClientRect();
    zSel = [zPage * 5 + clamp(Math.floor((e.clientY - r.top) / r.height * 5), 0, 4), clamp(Math.floor((e.clientX - r.left) / r.width * 5), 0, 4)];
    window.Snd.init(); window.Snd.play('ui');
    drawZukan();
  });
  click('bZTab', () => { zTab = 1 - zTab; zPage = 0; zSel = null; drawZukan(); });
  click('bZClose', () => show('title'));
  function muteUi() { $('bMute').classList.toggle('off', save.mute); window.Snd.mute(save.mute); }
  click('bMute', () => { save.mute = !save.mute; muteUi(); store(); });
  // 遊んでいるとちゅうでブラウザを閉じられても、ベストをこえた点数を残す（今日のお題はのぞく）
  // もどって続けるときの「自己ベスト更新」の判定が変わらないように、手もとの save.best は元のままにする
  function keepOnHide() {
    if (mode === 'title' || G.day > 5 || G.score <= save.best) return;
    const b = save.best;
    save.best = G.score; store(); save.best = b;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); keepOnHide(); window.Snd.suspend(); } else window.Snd.wake(); });

  function drawZukan() {
    const c = $('zcv'), q = c.getContext('2d'), z = Math.max(1, S);
    c.width = Math.round(330 * z); c.height = Math.round(330 * z);
    q.setTransform(z, 0, 0, z, 0, 0);
    $('bZTab').textContent = zTab ? '図鑑を見る' : '称号を見る';
    $('bZPage').textContent = zPage ? '← 1ページ' : '2ページ →';
    let n = 0;
    if (zTab) {
      q.textBaseline = 'middle';
      const rh = 330 / 8;
      window.ACHS.forEach((a, i) => {
        const y = (i % 8) * rh, has = !!save.ach[a[0]];
        if (has) n++;
        if (Math.floor(i / 8) !== zPage) return;
        q.fillStyle = has ? '#fff3bf' : '#e4dbe6'; q.fillRect(0, y, 330, rh - 3);
        q.textAlign = 'center'; q.fillStyle = has ? '#d92e62' : '#8a7a94'; q.font = '900 22px ' + FONT; q.fillText(has ? '★' : '？', 22, y + 20);
        q.textAlign = 'left'; q.fillStyle = INK; q.font = '900 15px ' + FONT; q.fillText(a[1], 44, y + 12);
        q.fillStyle = '#5f4e69'; q.font = '700 12.5px ' + FONT; q.fillText(a[2], 44, y + 29);
      });
      $('zMemo').textContent = '称号は、遊んでいると自然にもらえます';
      $('zH').textContent = '称号　' + n + ' / ' + window.ACHS.length;
      return;
    }
    window.ITEM_KEYS.forEach((key, r) => {
      const it = window.ITEMS[key], got = save.zukan[key] || {};
      for (let s = 0; s < 5; s++) {
        const x = s * 66 + 33, top = (r % 5) * 66, has = s === 0 || !!got[s];
        if (has && s > 0) n++;
        if (Math.floor(r / 5) !== zPage) continue;
        q.fillStyle = has ? '#fff' : '#e4dbe6'; q.fillRect(x - 31.5, top, 63, 63);
        q.textAlign = 'center'; q.textBaseline = 'middle';
        if (has) { q.save(); q.translate(x, top + 24); window.drawItem(q, key, s, 0.8); q.restore(); } else { q.fillStyle = '#8a7a94'; q.font = '900 24px ' + FONT; q.fillText('？', x, top + 25); }
        q.fillStyle = INK; q.font = '800 ' + (it.st[s].length > 4 ? 11.5 : 13) + 'px ' + FONT;
        q.fillText(has ? it.st[s] : s + '周', x, top + 53.5);
        if (zSel && zSel[0] === r && zSel[1] === s) { q.strokeStyle = '#d92e62'; q.lineWidth = 3; q.strokeRect(x - 30, top + 1.5, 60, 60); }
      }
    });
    if (!zSel) $('zMemo').textContent = 'マスを押すと、園芸部のメモが読めます\n届いた手紙 ' + letterN() + '/' + window.ITEM_KEYS.length * 4 + (save.yr >= 1 ? '　進めた時間 ' + window.yearText(save.yr) : '');
    else {
      const key = window.ITEM_KEYS[zSel[0]], st = zSel[1], has = st === 0 || !!(save.zukan[key] || {})[st];
      $('zMemo').textContent = has ? window.ITEMS[key].st[st] + (st ? '（' + window.ITEM_AGE[key][st][0] + '）' : '') + '：' +window.ITEM_MEMO[key][st] + (st === 4 ? '（町に在住）' : '') + (save.let[key + st] ? '\n手紙「' + letterOf(key, st) + '」' : '') :'まだ見ていない。' + window.ITEMS[key].name + 'を' + st + '周で届けると' + (window.WOWS[key + st] ? '、町に異変が…' : 'わかる');
    }
    $('zH').textContent = '時短熟成図鑑　' + n + ' / ' + window.ITEM_KEYS.length * 4;
  }

  // ===== PCの左右 =====
  // 横に広い画面では、屋上と町の続きを左右に描く。動かない絵なので、大きさか曜日が変わったときだけ描き直す
  let sideKey = '';
  function drawSide() {
    const vw = Math.max(1, window.innerWidth), vh = Math.max(1, window.innerHeight), cw = Math.min(vw, vh * 0.64);
    const dk = Math.round(dusk * 6) / 6, key = [vw, vh, G.day, G.day === 5 ? G.wave : 0, dk].join(); // 空の色も、まん中に合わせて少しずつ変える
    if (key === sideKey) return;
    sideKey = key;
    const c = $('side');
    c.hidden = vw - cw < 24;
    if (c.hidden) return;
    const q = c.getContext('2d'), u = cw / W, left = (vw - cw) / 2, L = -left / u, R = W - L;
    const look = lookNow(dk), night = look.night === undefined ? cfg().night : look.night;
    const hash = n => { const v = Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453); return v - Math.floor(v); };
    c.width = vw; c.height = vh;
    q.setTransform(u, 0, 0, u, left, 0);
    const gr = q.createLinearGradient(0, 0, 0, RY);
    look.sky.forEach((col, i) => gr.addColorStop([0, 0.6, 1][i], col));
    q.fillStyle = gr; q.fillRect(L, 0, R - L, H);
    if (night) {
      q.fillStyle = '#fff';
      for (let i = 0; i < 130; i++) { q.globalAlpha = 0.25 + 0.5 * hash(i + 300); q.beginPath(); q.arc(lerp(L, R, hash(i)), hash(i + 150) * RY * 0.7, 0.6 + hash(i + 70) * 1.3, 0, TAU); q.fill(); }
      q.globalAlpha = 1;
    }
    q.fillStyle = 'rgba(255,255,255,' + (night ? 0.12 : 0.5) + ')';
    for (let i = 0; i < 9; i++) {
      const x = lerp(L, R, (i + 0.5) / 9), y = RY * (0.1 + 0.45 * hash(i + 40)), s = 0.8 + hash(i + 50) * 0.8;
      q.beginPath(); q.ellipse(x, y, 40 * s, 10 * s, 0, 0, TAU); q.ellipse(x - 12 * s, y - 8 * s, 18 * s, 13 * s, 0, 0, TAU); q.ellipse(x + 12 * s, y - 6 * s, 15 * s, 10 * s, 0, 0, TAU); q.fill();
    }
    q.globalAlpha = 0.36; q.fillStyle = look.city;
    for (let i = Math.floor(L / 46) - 1; i * 46 < R; i++) { const x = i * 46, h = 84 + hash(i + 500) * 48 + Math.min(80, Math.max(0, -x, x - W) * 0.2); q.fillRect(x, RY - h, 33 + hash(i + 520) * 12, h); }
    q.globalAlpha = 1;
    // ビル。はなれるほど少し高い
    for (let i = Math.floor(L / 28) - 1; i * 28 < R; i++) {
      const x = i * 28, far = Math.max(0, -x, x - W), h = 46 + hash(i) * 70 + Math.min(70, far * 0.18), w = 25 + hash(i + 9) * 8;
      q.fillStyle = look.city; q.fillRect(x, RY - h, w, h);
      if (hash(i + 21) < 0.3) q.fillRect(x + w / 2 - 1.5, RY - h - 18, 3, 20);
      q.fillStyle = 'rgba(35,18,70,.14)'; q.fillRect(x + w * 0.68, RY - h, w * 0.32, h);
      q.fillStyle = night ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.3)'; q.fillRect(x, RY - h, w, 2.5);
      q.fillStyle = night ? 'rgba(255,225,130,.75)' : 'rgba(255,255,255,.28)';
      for (let k = 0; k < 14; k++) { const y = RY - h + 10 + Math.floor(k / 2) * 14; if (y < RY - 12 && hash(i * 17 + k) > 0.36) q.fillRect(x + 6 + (k % 2) * 11, y, 5, 6); }
    }
    // フェンスと床
    q.strokeStyle = 'rgba(255,250,240,.62)'; q.lineWidth = 3; q.beginPath();
    for (let x = Math.ceil(L / 39) * 39; x < R; x += 39) { q.moveTo(x, RY); q.lineTo(x, RY - 48); }
    q.stroke();
    q.lineWidth = 1.6; q.beginPath();
    for (const h of [16, 32, 48]) { q.moveTo(L, RY - h); q.lineTo(R, RY - h); }
    q.stroke();
    q.fillStyle = '#7fae8c'; q.fillRect(L, RY - 6, R - L, 20);
    q.fillStyle = '#6b9a7a'; q.fillRect(L, RY + 4, R - L, 6);
    q.fillStyle = '#e9dcc9'; q.fillRect(L, RY + 10, R - L, H - RY);
    q.fillStyle = '#d6c4ac'; q.fillRect(L, RY + 10, R - L, 5);
    q.strokeStyle = 'rgba(120,90,70,.16)'; q.lineWidth = 2; q.beginPath();
    for (let y = RY + 38; y < H; y += 24) { q.moveTo(L, y); q.lineTo(R, y); }
    q.stroke();
    // 園芸部の花だん
    for (let i = Math.floor(L / 62); i * 62 < R; i++) {
      const x = i * 62 + 31;
      if (x > -30 && x < W + 30) continue; // まん中は、ゲームの画面のうしろ
      for (let k = -1; k < 2; k++) {
        const h = 24 + hash(i * 5 + k) * 16;
        q.strokeStyle = '#3f9b4c'; q.lineWidth = 2.6; q.beginPath(); q.moveTo(x + k * 14, RY - 8); q.lineTo(x + k * 14, RY - h); q.stroke();
        q.save(); q.translate(x + k * 14, RY - h); window.drawItem(q, 'flower', hash(i * 3 + k + 80) < 0.12 ? 4 : hash(i * 7 + k) < 0.35 ? 2 : 3, 0.46, (hash(i + k) - 0.5) * 0.4); q.restore();
      }
      q.fillStyle = '#c9764a'; q.strokeStyle = INK; q.lineWidth = 1.8; q.beginPath(); q.rect(x - 25, RY - 12, 50, 16); q.fill(); q.stroke();
    }
    q.fillStyle = 'rgba(26,16,38,.4)'; q.fillRect(L, 0, R - L, H + 1); // まん中が目立つように暗く
  }

  // ===== メインループ =====
  const warned = {};
  let last = 0, redo = false, avg = 16, seen = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last, dt = clamp(raw / 1000, 0, 0.05);
    last = now;
    // アプリの中のブラウザや、画面の向きを変えた直後は、大きさが変わった知らせが来ないことがある。ちがっていたら合わせ直す
    if (window.innerWidth !== seenW || window.innerHeight !== seenH) resize();
    // 重い機種では、絵の細かさを1段ずつ下げて動きをなめらかにする
    if (raw > 0 && raw < 250) {
      avg += (raw - avg) * 0.03;
      if (++seen > 120 && avg > 38 && dprMax > 1) { dprMax = Math.max(1, Math.min(dprMax, window.devicePixelRatio || 1) - 0.5); seen = 0; avg = 16; resize(); }
    }
    // 1か所の不具合で全部が止まらないように、分けて動かす
    try { if (mode !== 'pause') update(dt); } catch (e) { trouble('進行', e); rescue(); }
    try { if (redo) { redo = false; cv.width = cv.width; } draw(); } catch (e) { trouble('描画', e); redo = true; } // 次の描画の前に、とちゅうの設定を消す
    try { drawSide(); } catch (e) { trouble('左右の絵', e); }
  }
  // どの画面の、どこで起きたかを、1回ずつ知らせる（後半の画面の不具合を見のがさないように）
  function trouble(where, e) {
    const s = mode + '・' + where;
    if (warned[s]) return;
    warned[s] = true;
    console.warn('「' + s + '」で問題がありました。つづけます', e);
  }
  // 結果や買い出しの画面を開くとちゅうで失敗しても、先へ進めるようにする
  function rescue() {
    try {
      if (mode === 'result' && !$('result').classList.contains('on')) {
        if (!$('bRetry').textContent) $('bRetry').textContent = 'もう一回';
        show('result');
      } else if (mode === 'shop' && !$('shop').classList.contains('on')) { if (G.day === 5) resumeMid(); else startDay(G.day + 1); }
    } catch (e) { trouble('立て直し', e); }
  }
  muteUi();
  buildDays();
  show('title');
  greet();

  // 画面の確認用：アドレスのうしろに #check-clear などをつけて開くと、その画面から始まる（記録は読まない・残さない）
  // mon tue wed thu fri sat daily＝その日の最初　clear＝クリア　shop＝道具選び　over＝屋上消滅　result＝失敗の結果　win＝やりきった結果　photo＝記念写真　zukan＝図鑑
  function checkScene(id) {
    const day = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(id);
    if (day >= 0) { save.day = day; startDay(day); return; }
    if (id === 'daily') { newRun(6); return; }
    if (id === 'zukan') { save.zukan = { flower: { 1: 1, 2: 1, 3: 1, 4: 1 } }; drawZukan(); show('zukan'); return; }
    if (!['clear', 'shop', 'over', 'result', 'win', 'photo'].includes(id)) return;
    const win = id === 'win' || id === 'photo', lose = id === 'over' || id === 'result';
    save.day = win ? 4 : lose ? 1 : 0;
    startDay(save.day);
    G.bannerT = 0;
    // 5件届けたあと、のつもり
    G.ship = [['flower', 1, 0], ['flower', 2, 3], ['egg', 2, 4], ['milk', 3, 5], ['flower', 4, 2]].map(q => ({ type: q[0], stage: q[1], skin: q[2] }));
    save.zukan = { flower: { 1: 1, 2: 1, 4: 1 } }; G.newList = [['flower', 1], ['flower', 2], ['flower', 4]]; G.newZ = 3;
    G.served = 5; G.perfect = 4; G.mehN = 1; G.maxCombo = 4; G.bullN = 2; G.score = 1480; G.yr = G.yrDay = 100; G.sec = G.secDay = 72;
    spawn(1); spawn(2);
    if (lose) {
      G.fat = fatMax() - 1; G.leaveN = 1;
      addFat('');
      if (id === 'result') G.endT = 99; // 演出を早送りしたときと同じ道すじで、結果画面へ
    } else if (id === 'photo') { openResult(true); openPhoto(); } else {
      G.bossDone = win;
      if (id === 'clear') startWow('flower', 4, 320);
      dayClear();
      if (id !== 'clear') G.endT = 99;
    }
  }
  if (CHECK) { try { checkScene(CHECK); } catch (e) { trouble('画面の確認', e); } }
  requestAnimationFrame(frame);

  // 動作確認用（ゲームには影響しない）
  window.__bh = { G, DAYS, get mode() { return mode; }, shot, update };
})();
