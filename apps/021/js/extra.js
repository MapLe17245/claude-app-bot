'use strict';
/* 夢の中・寝言・日替わり・深夜補習・表彰状・校章 */

/* ---------- 日替わり ---------- */
function rngOf(seed) { // 同じ種なら 同じ並びになる乱数
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function todayKey() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
const DAILY = [
  { n: '身体測定の日',     d: '部屋の大きさが ばらばら',     gim: 'size' },
  { n: '台風の日',         d: '一日じゅう 風が つよい',       gim: 'wind' },
  { n: '停電の日',         d: 'ときどき まっくら',           gim: 'dark' },
  { n: '合唱コンクール',   d: 'どの授業でも 歌っている',     gim: 'choir' },
  { n: '運動会の日',       d: '一日じゅう 走っている',       gim: 'run', room: 'gym' },
  { n: '給食が 5回ある日', d: '給食室が たくさん 出る',      room: 'kitchen' },
  { n: '校長先生の誕生日', d: '校長室が たくさん 出る',      room: 'head' },
  { n: 'うさぎ増えすぎの日', d: 'うさぎ小屋が たくさん 出る', room: 'rabbit' },
  { n: 'プール開き',       d: 'プールが たくさん 出る',      room: 'pool' },
  { n: '開かずの日',       d: '開かずの教室が よく 出る',    room: 'secret' },
  { n: '短縮授業の日',     d: 'チャイムが 4秒 早い',         time: -4 },
  { n: '開校記念日',       d: '得点が 1.3倍',                score: 1.3 }
];
function dailyOf() { return DAILY[Math.floor(rngOf(todayKey() ^ 0x51ed)() * DAILY.length)]; }

// 深夜補習：仕掛けが2つずつ。最後は朝日
const NIGHT = [
  null,
  { sub: '深夜国語', line: '停電。あかりは スプーンだけ',       goal: 5, gim: 'dark' },
  { sub: '深夜体育', line: '走る音がする。出席者は いない',     goal: 5, gim: 'run',   gim2: 'size', boss: 1 },
  { sub: '深夜音楽', line: 'ピアノが ひとりで 鳴っている',      goal: 5, gim: 'choir', gim2: 'dark' },
  { sub: '深夜理科', line: 'となりの ゼリーも 夜ふかし',        goal: 5, gim: 'size',  gim2: 'wind', boss: 4 },
  { sub: '深夜社会', line: 'もう だれも 起きて いられない',     goal: 5, gim: 'lid',   gim2: 'wind', boss: 2 },
  { sub: '夜明け前', line: 'もうすぐ 朝が くる',                goal: 6, gim: 'dark',  gim2: 'wind', boss: 3 }
];
function makeTable(mode) {
  if (mode === 'night') return NIGHT;
  if (mode !== 'daily') return PERIODS;
  const r = rngOf(todayKey()), day = dailyOf(), mid = PERIODS.slice(2, 6);
  for (let i = mid.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), q = mid[i]; mid[i] = mid[j]; mid[j] = q; }
  return [null].concat([PERIODS[1]], mid, [PERIODS[6]]).map((p, i) => p && Object.assign({}, p, { gim2: day.gim, line: i === 1 ? day.n + '：' + day.d : p.line }));
}
const hasGim = k => S.pd.gim === k || S.pd.gim2 === k;

/* ---------- 寝言（部屋に ちなんだ ねがいごと。きいても なにも 起きない） ---------- */
const WISH = {
  music: 'うたって… へたでも いいから…', gym: 'とびばこ… とべた ゆめ… つづきが みたい…',
  library: 'しずかな へや… ひとつ ください…', nurse: 'ちょっと よこに なりたい… もう なってるけど…',
  kitchen: 'おなか すいた… じぶんは たべたくない…', pool: 'みず… カラメルじゃない みず…',
  toilet: 'すみません… おてあらい どこですか…', rabbit: 'ふわふわの やつ… のせて…',
  art: 'ぼくの えを かいて… よこがおで…', sewing: 'あたまの あな… ぬって…',
  pc: 'けんさく…「プリン たべられない 方法」…', staff: 'せんせい… よんできて…',
  roof: 'そらが みたい… なんか のってて みえない…', stair: 'うえの かいに… いきたい…',
  star: 'ほし… みっつ… いや ぼくの ひょうかか…', store: 'マット… かたい… かえて…'
};
const WISH_KEYS = Object.keys(WISH);
// 授業中の 寝言。[図鑑の しるし, せりふ]
const MURMUR = TALK.map((s, i) => ['t' + i, s]).concat(WISH_KEYS.map(k => ['w' + k, WISH[k]])), MURMUR_LOW = TALK_LOW.map((s, i) => ['l' + i, s]);
function murmur() {
  const a = S.sleep / S.maxSleep < 0.5 ? MURMUR_LOW : MURMUR, q = a[(Math.random() * a.length) | 0];
  say(q[1], 3.8); SAVE.heard[q[0]] = 1; S.sayT = 8 + Math.random() * 6;
}

/* ---------- 夢の中（まぶたが 閉じきると はじまる） ---------- */
function startDream() {
  S.dream = { t: 0, d: 7.5, sp: 0.35, n: 0, eat: 0, list: [] }; S.dreamN++; diary('dream', 3, '全員で 居眠りを した。先生が いちばん 先だった。'); S.lid = 0; S.talk = 0; S.say = null; S.info = null; ptr = null;
  S.run = null; S.runT = Math.max(S.runT, 1.5); // 走る子を のこすと、夢の あいだ ずっと 同じ むきに おされて、さめた ときに 校舎が かたむいている（運動会の日）
  S.pops.forEach(popOut); // 授業の けっかの文字を、夢の中の 題や 説明に かさねない
  [7, 5, 9, 7, 11, 14].forEach((d, i) => tone(degHz(d, 392), { d: 1.1, v: 0.07, dl: i * 0.12 }));
}
function endDream(chalk) {
  const D = S.dream; if (!D) return; S.dream = null; S.lid = 0; S.lock = 0.6; // 夢の中で 連打していた 指で、部屋を 落としてしまわない
  if (chalk) { SFX.stamp(); S.shake = 8; pop('チョークが とんできて 起きた', 0, roofY(),'#d2452f', 17); hurt(5, 'chalk'); }
  else {
    SFX.chime(true);
    if (D.eat >= 8) { const v = Math.round(1000 * scoreMul()); S.score += v; pop('夢で おなか いっぱい +' + v, 0, roofY(),'#2f5b4a', 18); }
    else pop('はっ！ …ねてません', 0, roofY(),'#2f5b4a', 18);
  }
}
function dreamTick(dt) {
  const D = S.dream; D.t += dt; S.av *= Math.exp(-3 * dt); S.time = Math.max(5, S.time - dt * 0.7); // 夢から さめて すぐ チャイムの 罰を うけないよう、5秒は のこす（二度寝の あとと 同じ）
  D.sp -= dt;
  if (D.sp <= 0 && D.t < D.d - 1.4) {
    D.sp = 0.36; D.n++; const d = D.n % 2 ? 1 : -1, r = Math.random();
    D.list.push({ k: D.n > 3 && r < 0.2 ? 'chalk' : r < 0.4 ? 'sheep' : 'pud', x: -d * (L.vw / 2 + 34), y: 0, y0: 215 + Math.random() * Math.max(80, L.H - 385), vx: d * (105 + Math.random() * 75), p: Math.random() * 6, t: 0, hit: 0 });
  }
  D.list.forEach(o => {
    o.t += dt; if (o.hit) { o.hit += dt; return; }
    o.x += o.vx * dt * (o.k === 'chalk' ? 1.4 : 1); o.y = o.y0 + Math.sin(o.t * 2.6 + o.p) * 22;
  });
  D.list = D.list.filter(o => o.hit < 0.35 && Math.abs(o.x) < L.vw / 2 + 60);
  if (D.t >= D.d) endDream(false);
}
function dreamTap(p) { // p が無いとき（キーボード）は まんなかに近いものを
  const D = S.dream; if (!D || D.t < 0.3) return; let best = null, bd = 1e9;
  D.list.forEach(o => { if (o.hit || (!p && o.k === 'chalk')) return; const d = p ? Math.hypot(p.x - o.x, p.y - o.y) : Math.abs(o.x), ch = o.k === 'chalk'; if (p && d > (ch ? 26 : 44)) return; const v = d + (ch ? 14 : 0); if (v < bd) { bd = v; best = o; } }); // チョークは せまく あたる。プリンや ひつじの そばに いても、まちがえて さわりにくい（ゼリーの「おやすみ」と 同じ 考えかた）
  if (!best) return;
  if (best.k === 'chalk') { endDream(true); return; }
  best.hit = 0.01; D.eat++; S.eat++;
  if (best.k === 'sheep') { heal(5); pop('ふわ… ねむり↑', best.x, best.y - 18, '#54608f', 16); SFX.fluff(); }
  else { const v = Math.round(120 * scoreMul()); S.score += v; heal(1.2); pop('ぱく +' + v, best.x, best.y - 18, '#c23a5e', 17); tone(degHz(D.eat % 14, 523.25), { d: 0.3, v: 0.13, w: 'triangle' }); }
}
function drawDream(c) {
  const D = S.dream; if (!D) return;
  const k = D.t < 0.5 ? D.t / 0.5 : D.t > D.d - 0.35 ? Math.max(0, (D.d - D.t) / 0.35) : 1, W = L.vw, H = L.H;
  c.save(); c.beginPath(); c.arc(0, H / 2, Math.hypot(W, H) * 0.52 * k * k + 1, 0, TAU); c.clip();
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#4b4a8f'); gr.addColorStop(0.55, '#c98ab8'); gr.addColorStop(1, '#ffd9b0');
  c.fillStyle = gr; c.fillRect(-W / 2, 0, W, H);
  for (let i = 0; i < 26; i++) dot(c, ((i * 137) % W) - W / 2, 110 + (i * 71) % (H * 0.5), 1 + Math.abs(Math.sin(S.t * 2 + i)) * 1.6, 'rgba(255,248,214,.85)');
  // 逆さの学校が うかんでいる
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 128, y = H * 0.42 + Math.sin(S.t * 1.1 + i * 2) * 14;
    drawRoom(c, ['roof', 'pool', 'rabbit'][i], x, y, { rot: Math.PI + Math.sin(S.t * 0.7 + i) * 0.25, t: S.t, a: 0.45 });
  }
  c.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 7; i++) { const x = ((i * 90 + S.t * 14) % (W + 120)) - W / 2 - 60; c.beginPath(); c.arc(x, H - 18, 52 + (i % 3) * 12, 0, TAU); c.fill(); }
  D.list.forEach(o => {
    const s = o.hit ? Math.max(0.01, 1 - o.hit / 0.35) : Math.min(1, 0.4 + o.t * 3), d = o.vx > 0 ? 1 : -1;
    c.save(); c.translate(o.x, o.y); c.scale(s, s);
    if (o.k === 'pud') { c.rotate(Math.sin(o.t * 4) * 0.2); for (const q of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(q * 27, -4, 12, 6 + Math.sin(o.t * 16) * 4, q * -0.4, 0, TAU); c.fill(); } mini(c, 0, 17, 21, o.t, false); line(c, -9, 3, -4, 3, '#6b3416', 2); line(c, 4, 3, 9, 3, '#6b3416', 2); dot(c, 0, 9, 2, '#a5372a'); }
    else if (o.k === 'sheep') {
      const lg = Math.sin(o.t * 12) * 4; line(c, -9, 10, -9 + lg, 22, '#4a3a4a', 3.5); line(c, 9, 10, 9 - lg, 22, '#4a3a4a', 3.5);
      for (let i = 0; i < 7; i++) dot(c, Math.cos(i * TAU / 7) * 15, Math.sin(i * TAU / 7) * 9, 9, '#fffaf0'); dot(c, 0, 0, 13, '#fffaf0');
      c.fillStyle = '#5a4656'; c.beginPath(); c.ellipse(d * 21, -4, 8, 9, 0, 0, TAU); c.fill(); line(c, d * 21 - 4, -5, d * 21, -5, '#fff', 1.6); dot(c, d * 19, -12, 5, '#fffaf0');
    } else {
      for (let i = 0; i < 3; i++) line(c, -d * 26, -8 + i * 8, -d * (44 + i * 5), -8 + i * 8, 'rgba(255,255,255,.6)', 2);
      c.rotate(o.t * 7); c.fillStyle = '#fff'; rr(c, -22, -6, 44, 12, 4); c.fill(); c.strokeStyle = '#d2452f'; c.lineWidth = 2.5; c.stroke(); box(c, -6, -6, 12, 12, '#ff9f8a');
    }
    c.restore();
  });
  txt(c, '夢の中', 0, 134, 28, '#fff8e6', 'center', '#4b4a8f', 6); // 上の「マット」「熟睡」の 行（高さ107）に かからない 高さ
  txt(c, 'プリンと ひつじを タップ！　チョークは さわるな', 0, 160, 15, '#fff8e6', 'center', '#4b4a8f', 4);
  c.fillStyle = 'rgba(45,40,90,.6)'; rr(c, -70, 174, 140, 8, 4); c.fill(); c.fillStyle = '#ffe48a'; rr(c, -68, 175.5, Math.max(5, 136 * clamp(1 - D.t / D.d, 0, 1)), 5, 2.5); c.fill();
  c.restore();
}

/* ---------- 起きかけ（1回だけ、なでて 寝かしなおせる） ---------- */
const CRISIS = 4.2;
function startCrisis() {
  S.saved = true; S.sleep = 1; S.crisis = { t: CRISIS, g: 0, b: 0 }; S.dream = null; S.lid = 0; S.talk = 0; S.shake = 9; S.info = null; S.banner = null; S.cut = null; S.chat = null;
  S.run = null; // 走る子は その場で 足ぶみして 見えるので、起きかけの あいだは ひっこめる
  if (S.fall && S.phase === 'build') { S.item = { type: S.fall.type, w: S.fall.w, v: S.fall.v }; S.itemT = 0; S.fall = null; } // 落ちている とちゅうの 部屋は スプーンに もどす。なでている あいだに 校舎が 動いて、ねらって 落とした 部屋が 外れてしまわないように
  if (ptr) ptr.st = true; // なでている指は そのまま使える。離しても 落下にしない
  say('ん… んん……？', CRISIS); tone(160, { to: 520, d: 0.6, v: 0.2, w: 'triangle' });
}
function crisisRub(n) {
  const C = S.crisis; if (!C) return; C.g = Math.min(1, C.g + n);
  if (Math.random() < 0.3) S.parts.push({ k: 'heart', x: -90 + Math.random() * 180, y: L.top + 60 + Math.random() * 40, vx: 0, vy: -60, g: 0, l: 0.9, m: 0.9, r: 5.5, c: '#e2607a' });
}
function crisisTick(dt) {
  const C = S.crisis; C.t -= dt; C.b -= dt; S.av *= Math.exp(-2 * dt);
  S.pops.forEach(popOut); // 「つるっ」などの 前の文字を「起きかけ！」の 帯に かさねない
  if (C.b <= 0) { C.b = 0.42; tone(66, { to: 44, d: 0.18, v: 0.4 }); tone(60, { to: 40, d: 0.16, v: 0.3, dl: 0.14 }); }
  if (C.g >= 1) {
    diary('nap', 5, 'プリンが 起きかけた。全員で なでた。算数より 真剣だった。');
    S.lock = 0.6; S.wait = Math.max(S.wait, 0.3); // 連打で 寝かしつけた 指で、すぐ つぎを 落とさない
    S.crisis = null; S.nap = 1; S.sleep = S.maxSleep * 0.35; S.petT = 1; S.ow = 0;
    // 二度寝した しゅんかんに また 起きないよう、ひと息 つかせる（校舎・チャイム・ボス）
    S.a *= 0.5; S.av = 0; S.topT = 0; S.sew = Math.max(S.sew, 0.6); if (S.phase === 'build' && S.placed < S.goal) S.time = Math.max(S.time, 5); // ボス戦と、もう 積みおわった ときは チャイムが 鳴らないので のばさない（のこり時間は「はやさ」の 得点に なるため、起きかけた ほうが 得に なってしまう）
    S.singD = 0; S.gimT = Math.max(S.gimT, 2.4); S.runT = Math.max(S.runT, 2.4); // 合唱と かけあしも ひと息 おいてから
    const b = S.boss; if (b && b.st === 'fight') { if (b.words) { b.words = []; b.spawn = 1; } else b.ring = Math.max(b.ring, b.ringMax * 0.6); }
    const v = Math.round(500 * scoreMul()); S.score += v; SFX.heal(); SFX.perfect(4); relief(); S.punch = 1.4; buzz(20);
    pop('二度寝 せいこう！ +' + v, 0, roofY(),'#2f5b4a', 24); say('…なんだ… ゆめか…', 3); S.sayT = 9; checkGoal();
  } else if (C.t <= 0) { S.crisis = null; S.sleep = 0; startWake(); }
}
function drawCrisis(c) {
  const C = S.crisis; if (!C) return; const W = L.vw, y = L.top - 118, p = Math.sin(S.t * 14);
  const gr = c.createRadialGradient(0, L.top + 90, 130, 0, L.top + 90, L.H * 0.75); gr.addColorStop(0, 'rgba(52,18,84,0)'); gr.addColorStop(1, 'rgba(52,18,84,' + (0.8 * (1 - 0.7 * C.g)).toFixed(3) + ')'); // 寝がえり（lesson.js）と 同じ：なでた ぶんだけ 空が 明るく もどる
  c.fillStyle = gr; c.fillRect(-W / 2 - 10, 0, W + 20, L.H);
  box(c, -W / 2 - 10, y - 76, W + 20, 130, 'rgba(58,22,38,.8)'); box(c, -W / 2 - 10, y - 76, W + 20, 3, '#ffe48a'); box(c, -W / 2 - 10, y + 51, W + 20, 3, '#ffe48a'); // 校舎の上でも 読めるように 帯をしく
  txt(c, '起きかけ！', 0, y - 42, 42 + p * 2, '#ffe48a', 'center', '#a5321f', 9);
  txt(c, C.g >= 0.6 ? 'あと すこし！ なでて！' : 'いそいで なでて 寝かせろ！', 0, y, 19, '#fff8e6', 'center', '#4a2a16', 6);
  rubGauge(c, y + 20, 22, C.g);
  txt(c, 'のこり ' + Math.max(0, C.t).toFixed(1), 42, y + 31.5, 12, '#fff', 'center', '#2d3a5c', 3); // 42：ゲージの まんなか
  drawHand(c, Math.sin(S.t * 9) * 95, lerp(L.top, L.plate, 0.3));
}
// なでた 量の 桃色の ゲージ。左に「ねかしつけ」の 札を つけて、上の「ねむり」と 見分ける。寝がえりの 練習（lesson.js）と 起きかけで 同じ 見た目に する。y：上の はし h：高さ g：0〜1
function rubGauge(c, y, h, g) {
  c.fillStyle = '#2d3a5c'; rr(c, -50, y, 184, h, h / 2); c.fill();
  if (g > 0.02) { c.fillStyle = '#ff9fb4'; rr(c, -47, y + 3, Math.max(h - 6, 178 * Math.min(1, g)), h - 6, h / 2 - 3); c.fill(); }
  c.fillStyle = '#fff8e6'; rr(c, -134, y - 1.5, 80, h + 3, 7); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 1.5; c.stroke(); txt(c, 'ねかしつけ', -94, y + h / 2 + 0.5, 13, '#4a2a16');
}
function drawHand(c, x, y) { // なでる手
  c.save(); c.translate(x, y); c.rotate(-0.3); c.fillStyle = '#ffdcb8'; c.strokeStyle = '#6b3416'; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) { rr(c, -17 + i * 9, -26 + Math.abs(i - 1.5) * 3, 9, 26, 4.5); c.fill(); c.stroke(); }
  rr(c, -18, -9, 37, 27, 11); c.fill(); c.stroke(); box(c, -15, -7, 31, 7, '#ffdcb8'); c.restore();
}

/* ---------- 起きた！：原因に あわせた ひとこと・のびをする 腕・集中線・「廃校」の はんこ ---------- */
const WAKE_SAY = { // 起きるたびに この中から 1つ（まえと 同じものは つづけて 言わない）
  land: ['コツコツ うるさいよ！ …だれ？', 'トントン してたの きみ？', 'もうちょっと そーっと のせて！'],
  drop: ['いま なにか おとした？', 'ガシャンって いった！ ガシャンって！', 'おとしものですよー！'],
  sway: ['ゆれた！ …あ、ぼくか', 'だれか ぼくで あそんでる？', 'めが まわる〜'],
  chime: ['チャイムだ！ ちこくする！', 'もう そんな じかん！？', '1じかんめ なんだっけ？'],
  alarm: ['はい！ おきます おきます！', 'とけい とめて！ だれか とめて！', 'あと 5ふん… むりか'],
  sun: ['いい てんき！ …まぶしっ', 'だれか カーテン しめて〜', 'まぶしっ！ いま なんじ？'],
  jelly: ['あそぶ！ なにして あそぶ？', 'よんだ？ ゼリーくん よんだ？', 'いま いく！ まってて！'],
  room: ['いま すごい 音 しなかった？', 'みみが キーンって した！ みみ ないけど！', 'うえが にぎやか すぎる！'],
  chalk: ['いたっ！ …チョーク？', 'ねてません！ ねてませんよ！', 'せんせい いまの みてた？'],
  self: ['よんだ？ …いま 押したよね？', 'おすなって かいて あったのに！', 'おしたの だれ〜？']
};
// さいごに 積んだ 部屋に ちなんだ ひとこと。積む・落とす・ゆれるで 起きたときの 半分は こちらを 言う（ボスや チャイムの ときは、原因が 分かる 上の ひとことだけ）
const WAKE_ROOM = {
  class: 'ぼくの あたまで じゅぎょうしてた！？', music: 'ピアノ ずっと きこえてたよ！', gym: 'あたまの うえで ドッジボールしたでしょ！', science: 'なんか シュワシュワする！ …のせた？',
  library: 'しーっ！ …って ぼくが いうの？', nurse: 'ぐあい わるくないよ！ ねてただけ！', kitchen: 'いい におい！ …ぼくじゃ ないよね？', head: 'おはなし おわった？ …まだ？',
  pool: 'つめたっ！ だれか みず こぼした？', toilet: 'なんで あたまに トイレ のせたの！', radio: 'おはようございまーす！ …あ、マイク はいってた', rabbit: 'あたまが もふもふ する！',
  secret: 'いま だれか 「まだ ねてて」って いった？', club: 'なかまの こえが した！', art: 'ねがお かいてたでしょ！ みせて！', sewing: 'あたま チクッと した！',
  pc: 'さいきどう しました！', staff: 'せんせい まだ のこってるの？', roof: 'おくじょうの うえに まだ のせる！？', stair: 'トントン あがってきたの だれ〜？',
  star: 'ほし みえた？ …まだ ひるだよ！', store: 'マット かえして！ それ まくら！'
};
let wakeLast = '';
function pickWake() {
  const why = topWhy(), room = WAKE_ROOM[S.log[S.log.length - 1]];
  if (room && room !== wakeLast && (why === 'land' || why === 'drop' || why === 'sway') && Math.random() < 0.5) return (wakeLast = room);
  const a = (WAKE_SAY[why] || WAKE_SAY.land).filter(s => s !== wakeLast);
  return (wakeLast = a[(Math.random() * a.length) | 0]);
}
const favRoom = () => { const k = topRooms(S.log)[0]; return k ? ROOMS[k].n : '教室'; }; // いちばん 多く 積んだ 部屋。プリンの ひとことに つかう
const WAKE_AT = 0.8, WAKE_TALK = 1.9, WAKE_SEAL = 2.9, WAKE_END = 4.6, WAKE_SKIP = 2.5; // 目がさめる・しゃべる・はんこ・通知表へ
const topWhy = () => Object.keys(S.why).filter(k => k !== 'just').sort((p, q) => S.why[q] - S.why[p])[0] || 'land';
function drawWakeBg(c) { // 目がさめた しゅんかんの 集中線
  if (S.st !== 'wake' || CALM) return; const t = S.wakeT - WAKE_AT; if (t < 0 || t > 1.1) return;
  const cy = L.top + 90, R = L.H + L.vw; c.save(); c.translate(0, cy); c.fillStyle = 'rgba(255,248,214,' + 0.75 * (1 - t / 1.1) + ')';
  for (let i = 0; i < 26; i++) {
    const a = i * TAU / 26 + (i * 37 % 10) * 0.012, w = 0.035 + (i * 53 % 7) * 0.008, r0 = 150 + t * 160 + (i * 29 % 50);
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); c.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); c.closePath(); c.fill();
  }
  c.restore();
}
function drawArms(c) { // プリンの うしろに 描く。肩は 体に かくれる
  if (S.st !== 'wake' && !(S.st === 'result' && S.woke) && !titleAwake()) return;
  const k = clamp((S.wakeT - WAKE_AT) * 4.5, 0, 1) * (S.st === 'title' ? clamp((TW_END - S.wakeT) * 4, 0, 1) : 1); if (k <= 0) return; // タイトルでは、また ねる 前に 腕を しまう（title.js）
  const T = surfY(), e = 1 - Math.pow(1 - k, 3), nt = clamp(S.sky - 6, 0, 1), skin = pud().body[1]; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const d of [-1, 1]) {
    const col = nt > 0 ? mixCol(skin, '#222468', 0.24 * nt) : mixCol(skin, d < 0 ? '#603e78' : '#ff8034', 0.25 * duskK()); // 夕方と 夜は、体（draw.js の drawPudLight）と 同じ 色あいに
    const n = S.sq * 0.5, x0 = d * (140 + n) + S.s * 0.6, y0 = T + 112, w = Math.sin(S.t * 9 + d) * 5, x1 = lerp(x0, d * (180 + n), e), y1 = lerp(y0, T + 64, e), x2 = lerp(x0, d * (168 + n) + w, e), // n：体が のびて 細くなった ぶん、肩も よせる
 y2 = lerp(y0, T - 22 + w * 0.6, e);
    for (const q of [[17, '#6b3416'], [12, col]]) { c.strokeStyle = q[1]; c.lineWidth = q[0]; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.stroke(); }
  }
  c.lineCap = 'butt';
}
// 校名と「廃校」「開校」の はんこ。t：おしてからの 秒数。屋根の 上の 空に出す
const sealY = () => Math.max(202, L.top - L.max * RH - 92); // 202：上の「校舎 高度」と その説明（高さ132まで）に、かたむいた 角が ふれない
function drawSeal(c, word, t, col) {
  if (t < 0) return; const k = clamp(t / 0.13, 0, 1), s = lerp(2.4, 1, k * k), nm = schoolName().full, y = sealY();
  c.save(); c.translate(S.st === 'wake' ? -14 : 0, y); c.rotate(-0.09); c.scale(s, s); c.globalAlpha = k; // 起きた ときは、右の 高さの ものさしを よける
  c.fillStyle = 'rgba(255,253,243,.95)'; rr(c, -134, -56, 268, 112, 10); c.fill();
  c.strokeStyle = col; c.lineWidth = 5; rr(c, -128, -50, 256, 100, 7); c.stroke(); c.lineWidth = 1.5; rr(c, -121, -43, 242, 86, 4); c.stroke();
  c.font = '900 15px ' + FONT; txt(c, nm, 0, -26, Math.min(15, 15 * 226 / c.measureText(nm).width), '#4a2a16');
  txt(c, word, 0, 15, 50, col); c.restore();
}
// 校舎が 飛んだ高さ。高く 積んで「ぴったり」が 多いほど よく飛ぶ
const FLY = [[150, '校庭の 木の 上'], [230, '丘の むこうが 見えた'], [380, '雲の すぐ下'], [600, '雲の 上'], [900, 'わたり鳥の 通り道'], [Infinity, '飛行機と すれちがった']];
const flyOf = () => S.floors > 0 ? Math.round(40 + S.floors * 23 + S.perfects * 11 + S.score / 100) : 0;
const flySay = h => FLY.find(q => h < q[0])[1];
// 右はしの ものさし：校舎が どこまで 飛んだかと、いままでの 最高
const FLY_AT = WAKE_AT + 0.1, FLY_T = 1.4;
const flyX = () => Math.min(L.vw / 2, 210) - 30;
const flyY = h => lerp(L.top - 58, 152, clamp(h / (Math.max(1000, S.fly, S.flyB) * 1.06), 0, 1));
function drawFlyMeter(c, h, u) {
  const x = flyX(), y0 = flyY(0), y1 = 152, q = x - 19; c.save(); c.globalAlpha = clamp(u * 8, 0, 1);
  c.fillStyle = '#fff8e6'; rr(c, x - 4, y1 - 8, 8, y0 - y1 + 14, 4); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 1.5; c.stroke();
  c.fillStyle = '#d2452f'; rr(c, x - 2, flyY(h), 4, Math.max(2, y0 - flyY(h) + 4), 2); c.fill();
  for (const m of [110, 230, 380, 750, 950]) line(c, x - 9, flyY(m), x - 4, flyY(m), '#6b3416', 1.5); // 木・丘・雲・わたり鳥・飛行機（FLY の ことばと 同じ 高さ）
  tree(c, q, flyY(110) + 9, 5.5, '#7db67c', 'rgba(28,62,44,.15)');
  let y = flyY(380); for (const d of [[-6, 1, 5], [0, -3, 6.5], [6, 1, 5]]) dot(c, q + d[0], y + d[1], d[2], '#ffffff');
  y = flyY(750) + Math.sin(S.t * 6); c.strokeStyle = '#4a2a16'; c.lineWidth = 2; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(q, y + 2); c.quadraticCurveTo(q + d * 4, y - 6, q + d * 9, y - 1); c.stroke(); }
  y = flyY(950); c.fillStyle = '#fffdf3'; c.strokeStyle = '#4a2a16'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(q, y, 10, 3.2, -0.15, 0, TAU); c.fill(); c.stroke(); line(c, q + 1, y, q - 5, y + 7, '#4a2a16', 2.4); line(c, q - 8, y, q - 10, y - 6, '#4a2a16', 2.2);
  if (S.flyB) { // いままでの 最高。こえたら 金色
    const over = h > S.flyB, b = flyY(S.flyB); line(c, x - 6, b, x + 25, b, over ? '#e0a52e' : '#2f5d8c', 2.5); txt(c, '最高', x + 15, b + 9, 11, over ? '#a86a12' : '#2f5d8c', 'center', '#fff8e6', 3);
  }
  const j = u < 1 ? Math.sin(S.t * 40) * 1.2 : Math.sin(S.t * 3) * 1.5; c.translate(x + j, flyY(h) + 6);
  if (u < 1) for (const d of [-7, 0, 7]) { const f = 9 + Math.sin(S.t * 50 + d) * 4; c.fillStyle = d ? '#ff9a4e' : '#ffd24a'; c.beginPath(); c.moveTo(d - 4, 0); c.lineTo(d, f); c.lineTo(d + 4, 0); c.fill(); }
  c.scale(0.3, 0.3); drawRoom(c, S.log[S.log.length - 1] || 'class', 0, 0, { w: 92, t: S.t, nt: 1, mood: 1 }); c.restore();
}
/* 飛んでいった 校舎：空の むこうへ 小さくなって、さいごに 星のように 光る。u：0〜1（FLY_T 秒） */
const FAR_STAR = 0.9; // 光っている 秒数
function farAt(u) {
  const e = 1 - (1 - u) * (1 - u), v = 1 - e, x2 = -(Math.min(L.vw / 2, 210) - 34), y2 = 142;
  return { x: 2 * v * e * x2 * 0.15 + e * e * x2, y: v * v * (L.top - 180) + 2 * v * e * (y2 + 30) + e * e * y2, s: lerp(0.5, 0.05, e), e: e };
}
function drawFarSchool(c) { // 部屋や プリンより 奥に かく
  if (S.st !== 'wake' || CALM || !S.log.length) return;
  const t = S.wakeT - FLY_AT; if (t < 0 || t > FLY_T + FAR_STAR) return;
  c.save();
  if (t < FLY_T) {
    const u = t / FLY_T, p = farAt(u), a = clamp(u * 7, 0, 1);
    for (let j = 9; j > 0; j--) { const w = u - j * 0.035; if (w <= 0) continue; const q = farAt(w); c.globalAlpha = 0.6 * (1 - j / 10) * a; dot(c, q.x + Math.sin(j * 2.3) * 3, q.y, 3 + q.s * 16 + j * 0.5, '#fffaf0'); } // けむりの すじ
    c.translate(p.x, p.y); c.scale(p.s, p.s); c.rotate(-0.75 * p.e + Math.sin(S.t * 16) * 0.07); c.globalAlpha = a;
    for (const d of [-30, 0, 30]) { c.fillStyle = d ? '#ff9a4e' : '#ffd24a'; c.beginPath(); c.moveTo(d - 13, 0); c.lineTo(d, 34 + Math.sin(S.t * 50 + d) * 12); c.lineTo(d + 13, 0); c.closePath(); c.fill(); }
    S.log.slice(-4).forEach((k, i) => { if (ROOMS[k]) drawRoom(c, k, Math.sin(i * 2.4) * 6, -i * RH, { w: ROOMS[k].w, t: S.t + i, mood: 1, nt: 1, a: a }); });
  } else {
    const k = (t - FLY_T) / FAR_STAR, p = farAt(1), r = 23 * Math.sin(Math.min(1, k * 1.25) * Math.PI);
    if (r > 0.5) {
      c.translate(p.x, p.y); c.rotate(k * 0.5); c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(0, 0, r, 0); c.quadraticCurveTo(0, 0, 0, r); c.quadraticCurveTo(0, 0, -r, 0); c.quadraticCurveTo(0, 0, 0, -r); c.closePath();
      c.lineJoin = 'round'; c.strokeStyle = '#e0a52e'; c.lineWidth = 5; c.stroke(); c.fillStyle = '#fffdf3'; c.fill(); c.rotate(-k * 0.5);
      c.globalAlpha = clamp((1 - k) * 4, 0, 1); txt(c, 'キラッ', 20, 13, 14, '#a86a12', 'left', '#fff8e6', 4);
    }
  }
  c.restore();
}
function drawWake(c) {
  if (S.st !== 'wake') return;
  const u = clamp((S.wakeT - FLY_AT) / FLY_T, 0, 1); // 「廃校」の はんこより 上の 空に
  if (u > 0 && S.fly) {
    const h = S.fly * (1 - Math.pow(1 - u, 3)), rec = S.flyB > 0 && S.fly > S.flyB;
    drawFlyMeter(c, h, u);
    txt(c, '校舎 高度 ' + Math.round(h) + 'm', 0, 98, u < 1 ? 26 : 28, '#d2452f', 'center', '#fff8e6', 7);
    if (u >= 1) txt(c, flySay(S.fly) + (rec ? '　自己最高！' : ''), 0, 125, 14, rec ? '#d2452f' : '#4a2a16', 'center', '#fff8e6', 5);
  }
  if (S.wakeT > WAKE_TALK) bubble(c, S.wakeSay || WAKE_SAY.land[0], 0, L.top - 16, true, 17, 290);
  drawSeal(c, '廃校', S.wakeT - WAKE_SEAL, '#d2452f');
}

/* ---------- おでこの 文字：先に 出ていた けっかの文字と、「なでて」や 校長の話を かさねない ---------- */
const onBrow = p => { const y = popY(p); return y + subH(p) > L.top + 18 && y < L.top + 130; }; // 高さは main.js の pop() の brow と 同じ
const browBusy = () => S.pops.some(p => p.t < 1.1 && onBrow(p));

/* ---------- ゆれの 予告：くずれる前に「なでて！」と 知らせる ---------- */
function warnTick(dt) {
  const boss = S.phase === 'boss' && !!S.boss && S.boss.st === 'fight'; // ボス戦では くずれそうな ときだけ 知らせる
  const can = S.st === 'play' && (S.phase === 'build' || boss) && !S.banner && !S.crisis && !S.dream && !easy() && S.rooms.length > 1;
  if (!can) { S.warnT = 0; S.warnK = 0; S.warnP = false; return; }
  const lean = Math.abs(S.a) > (boss ? 0.2 : 0.17); // かたむきすぎ＝くずれる手前。速い ゆれ＝ねむりが へる
  const read = !!S.cut && S.cut.t < 1.1; // 組み合わせなどの 帯が 出た すぐあとは、着地の 小さな ゆれだけでは「なでて！」を 出さない（ごほうびと 注意を いちどに 読ませない）。くずれそうな ときは すぐ 出す
  if (lean || (!boss && !read && Math.abs(S.av) > 0.24)) {
    if (lean && !S.warnK) { S.warnK = 1; SFX.creak(); buzz(20); }
    S.pops.forEach(p => { if (onBrow(p)) popOut(p); }); // 「かけあし はじめ！」などの 前の文字は ひっこめて、「なでて！」に ゆずる
    S.pops.forEach(p => { if (p.t < 0.9 && (p.s === 'ぐらっ' || p.s === 'おしい！')) p.sub = ''; }); // いま することは「なでる」だけ。「少し 早く タップ」を いっしょに 読ませない（タップの くせは 通知表で 伝わる）
    S.parts.forEach(p => { if (p.k === 'z') p.l = Math.min(p.l, 0.12); }); // 寝息の「Z」も「なでて！」の 右に のこさない
    S.warnT = 0.7;
  } else {
    const b4 = S.warnT; S.warnT = Math.max(0, S.warnT - dt); if (S.warnT > 0) return;
    if (b4 > 0 && S.warnP) steady();
    S.warnK = 0; S.warnP = false;
  }
}
// 「なでて！」に こたえて、なでて ゆれを 止めた 手ごたえ：プリンが にっこりして、校舎の 窓から「ほっ」と いきが もれる。文字は 出さず、得点も かわらない
function steady() {
  if (S.slipT > 0 || S.fall || S.cut || S.t - S.calmT < 5) return; // けっかの 文字と 帯を 読む あいだと、つづけざまには 出さない（組み合わせで ばんざいしている 生徒を 止めない）
  S.calmT = S.t; if (S.ow <= 0) S.petT = 1; relief();
  [4, 2, 0].forEach((d, i) => tone(degHz(d, 392), { d: 0.4, v: 0.07, w: 'triangle', dl: i * 0.11 }));
}
function drawWarn(c) {
  if (S.warnT <= 0 || S.st !== 'play') return;
  const y = L.top + 56, on = !!(ptr && ptr.st); c.globalAlpha = Math.min(1, S.warnT * 4);
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const d of [-1, 1]) for (const k of [[11, '#6b3416'], [6, '#ffe48a']]) { // 左右の矢じるし
    const x = d * (134 + Math.sin(S.t * 12) * 4); // 134：いちばん 長い「くずれそう！ なでて！」に ふれない
 c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); c.moveTo(x - d * 9, y - 12); c.lineTo(x, y); c.lineTo(x - d * 9, y + 12); c.stroke();
  }
  c.lineCap = 'butt';
  txt(c, on ? 'その ちょうし！' : S.warnK ? 'くずれそう！ なでて！' : 'ゆれてる！ なでて！', 0, y, 20 + Math.sin(S.t * 14), on ? '#2f5b4a' : '#d2452f', 'center', '#fff8e6', 7);
  if (!on) drawHand(c, Math.sin(S.t * 8) * 80, y + 50); // 50：指先が 文字の 下に かからない
  c.globalAlpha = 1;
}

/* ---------- ねむりが 浅いとき：なでれば 寝かせなおせる ことを 知らせる ---------- */
const LOW = 0.3;
const isLow = () => S.fever <= 0 && S.sleep / S.maxSleep < LOW;
function lowTick(dt) {
  if (isLow()) { S.low = 1; S.lowT += dt; if (S.phase === 'build') { S.say = null; S.chat = null; } return; } // ふきだしは ひっこめて「なでて」だけに する
  S.lowT = 0;
  if (S.low && S.sleep / S.maxSleep > LOW + 0.1) { // 指で なでて もちなおしたら ほめる
    S.low = 0; if (S.phase === 'build' && ptr && ptr.st) { pop('ほっ… また ねむった', 0, roofY(), '#2f5b4a', 19); SFX.heal(); }
  }
}
function drawLowEdge(c) { // 画面の 左右の はしが どくどく 赤く なる。校舎だけを 見ていても、起きそうだと 気づくように
  const W = L.vw / 2 + 20, w = 74, near = clamp(1 - S.sleep / S.maxSleep / LOW, 0, 1), beat = CALM ? 0.5 : Math.pow(0.5 + 0.5 * Math.sin(S.t * 6), 2); // 速さは 一定（ねむりの 量で かえると、へる たびに 点滅が みだれる）
  const a = clamp((S.lowT - 0.4) * 2, 0, 1) * (0.2 + near * 0.2 + beat * 0.2); if (a <= 0) return;
  for (const d of [-1, 1]) {
    const gr = c.createLinearGradient(d * W, 0, d * (W - w), 0); gr.addColorStop(0, 'rgba(214,52,34,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(214,52,34,0)');
    c.fillStyle = gr; c.fillRect(d < 0 ? -W : W - w, 0, w, L.H);
  }
}
function drawLow(c) { // ゆれの 予告・校長の話と 同じ場所なので、それらが 無いときだけ
  if (S.st !== 'play' || !(S.phase === 'build' || (S.phase === 'boss' && S.boss && S.boss.st === 'fight')) || !isLow() || S.lowT < 0.4) return; // ボス戦でも なでれば もちなおせる
  if (S.banner || S.crisis || S.dream || S.lunch || S.clean || lessonOn()) return;
  drawLowEdge(c);
  if (S.talk > 0 || S.warnT > 0 || browBusy()) return; // 「まぶしっ！」「きこえた…」を 読んでから
  const on = !!(ptr && ptr.st), y = L.top + 56;
  txt(c, on ? 'よしよし…' : '← なでて 寝かせよう →', 0, y, 18 + Math.sin(S.t * 6) * 0.6, on ? '#2f5b4a' : '#d2452f', 'center', '#fff8e6', 6);
}

/* ---------- 停電（スプーンのまわりだけ 明るい） ---------- */
function drawDark(c, dt) {
  const on = S.st === 'play' && S.phase === 'build' && !S.banner && !S.dream && !S.crisis && hasGim('dark') && S.t % 8 < 4.6;
  S.dark = lerp(S.dark || 0, on ? 1 : 0, on ? 0.35 : 0.12); if (S.dark < 0.02) return;
  const fl = on && S.t % 8 < 0.35 && Math.floor(S.t * 22) % 2 ? 0.3 : 1; // つく前の ちらつき
  c.fillStyle = 'rgba(12,14,44,' + (0.42 * S.dark * fl) + ')';
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.rect(-L.vw / 2 - 20, 0, L.vw + 40, L.H); c.arc(S.spx, L.spoon + 6, 66 + i * 14, 0, TAU, true);
    c.fill('evenodd');
  }
}

/* ---------- 下校の行列 ---------- */
function drawParade(c) {
  if (S.st !== 'clear') return;
  for (let i = 0; i < 14; i++) {
    const x = -L.vw / 2 - 20 - i * 25 + S.wakeT * 175; if (x > L.vw / 2 + 20) continue;
    const y = L.plate + 15 - Math.abs(Math.sin(S.wakeT * 11 + i)) * 5; kid(c, x, y, i, S.mode === 'night' ? 2 : 0, S.t);
    c.fillStyle = i % 2 ? '#d2452f' : '#3a2a4a'; rr(c, x - 10, y - 9, 6, 8, 2); c.fill();
  }
}

/* ---------- 授業が おわったら、生徒が プリンの ふちで そっと よろこぶ ---------- */
function drawCheer(c) {
  if (S.st !== 'play' || S.phase !== 'end' || S.lunch || S.clean || (S.boss && S.boss.kind === 'jelly')) return;
  [-120, -103, 103, 120].forEach((x, i) => {
    const k = clamp(S.itemT * 5 - i * 0.5, 0, 1); if (k <= 0) return;
    c.save(); c.translate(x + S.s, surfY() + waveAt(x) + 3 - Math.abs(Math.sin(S.t * 7 + i * 1.3)) * 9 * k); c.scale(1.2 * k, 1.2 * k);
    kid(c, 0, 0, i * 3 + S.period, 1, S.t); c.restore();
  });
}

// 授業を クリアした しゅんかん、ふちの 生徒が 両がわから 紙ふぶきを なげる。校舎と プリンの うしろを とび、まんなかの 花まるの 場所は あける
const PAPER = ['#d2452f', '#ffd23c', '#fffdf3', '#2f5d8c', '#e2607a', '#5f9f4a'];
function cheerPaper(n) { // n：片がわの まい数
  for (let i = 0; i < 2; i++) { noise({ d: 0.07, v: 0.1, f: 2600, fto: 900, dl: i * 0.09 }); tone(520 + i * 130, { to: 1050 + i * 200, d: 0.12, v: 0.05, w: 'triangle', dl: i * 0.09 }); }
  if (CALM) return;
  for (const d of [-1, 1]) for (let i = 0; i < n; i++) {
    const l = 1.3 + Math.random() * 0.6;
    S.parts.push({ k: 'conf', back: true, x: d * 112 + S.s, y: surfY() - 14, vx: d * (Math.random() * 78 - 24), vy: -(220 + Math.random() * 200), g: 330, l: l, m: l, r: 3.4 + Math.random() * 2, c: PAPER[(Math.random() * PAPER.length) | 0] });
  }
}

// つづけて、校舎の 生徒が 下の 階から じゅんに ばんざいして はねる（音も 1階ずつ 上がる）。gold：花まるの ときは 窓も 明るく 光る
function cheerWave(gold) {
  S.rooms.slice(firstAbove()).forEach((r, i) => after(i * 0.1, () => {
    if (S.st !== 'play') return;
    r.joy = 1.5; r.gl = Math.max(r.gl || 0, gold ? 1 : 0.5); if (!CALM) { r.hop = 1; r.hk = 9; }
    tone(degHz(i * 2, 392), { d: 0.26, v: 0.05, w: 'triangle' });
  }));
}
// 二度寝 せいこうと、なでて ゆれを 止めた とき（steady）：上の 階から じゅんに、窓から「ほっ」と 白い いきが もれる
function relief() {
  noise({ d: 0.6, v: 0.07, f: 1100, fto: 320 });
  const lo = firstAbove(); S.rooms.slice(lo).reverse().forEach((r, k) => { r.joy = 0; after(0.15 + k * 0.09, () => {
    const i = S.rooms.indexOf(r); if (S.st !== 'play' || i < 0) return; const p = roomPos(i);
    for (const d of [-1, 1]) for (let j = 0; j < 3; j++) S.parts.push({ k: 'puff', x: p.x + d * (r.w / 2 + 3 + j * 4), y: p.y - RH * 0.5 - j * 3, vx: d * (16 + j * 12), vy: -12 - j * 6, g: 0, l: 0.8, m: 0.8, r: 4 + j * 1.6, c: '#fffdf3' });
  }); });
}

/* ---------- 風の 授業：空を 白い 風の すじが ながれる。むきと 強さは、校舎が かたむく むき（main.js の tower）・旗と 同じ ---------- */
function drawWind(c) {
  if (S.st !== 'play' || S.phase !== 'build' || S.banner || S.crisis || S.dream || !hasGim('wind')) return;
  const f = Math.sin(S.t * 0.8), sg = f < 0 ? -1 : 1, W = L.vw / 2 + 70, h = Math.max(90, L.base - 240);
  c.save(); c.strokeStyle = '#fffdf3'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 5; i++) {
    const p = (S.t * 0.42 + i * 0.2) % 1, a = 0.6 * Math.abs(f) * Math.sin(p * Math.PI); if (a < 0.02) continue; // むきが かわる ときは 風が やんで 見えない
    c.save(); c.globalAlpha = a; c.translate(sg * lerp(-W, W, p), 130 + (i * 97) % h); c.scale(sg, 1); c.lineWidth = 2 + i % 2;
    c.beginPath(); c.moveTo(-72, 3); c.bezierCurveTo(-44, -7, -22, 6, 4, 0); c.quadraticCurveTo(22, -4, 19, -14); c.quadraticCurveTo(14, -22, 7, -14); c.stroke(); c.restore();
  }
  c.restore();
}

/* ---------- 合唱の 授業：プリンの ふちで 歌う 生徒。歌うと はねて、反対がわへ ゆれる。つぎに 歌う がわは 先に しゃがむ ---------- */
const CHOIR_H = 13; // ひな壇の 高さ。音符が 出る 高さ（main.js の gimmick）も これに あわせる
function drawChoir(c) {
  if (S.st !== 'play' || S.phase !== 'build' || S.mode === 'night' || S.crisis || S.dream || !hasGim('choir')) return; // 深夜は だれも いない
  const hop = S.gimT <= 2.1 ? Math.sin(Math.PI * clamp((2.1 - S.gimT) / 0.45, 0, 1)) : 0, dip = S.banner ? 0 : clamp(1 - S.gimT / 0.4, 0, 1); // 2.1：gimmick() の 歌う 間かく
  const sing = !S.banner && S.gimT <= 2.1 && S.gimT > 1.1; // 歌っている 1秒は、大きく 口を あける
  for (const d of [-1, 1]) {
    const bx = d * 109.5, by = surfY() + waveAt(bx) + 3, me = d === S.singD; // 2人は 1つの ひな壇に のる。プリンが 波うっても、足もとと 段が ずれないように 同じ 高さを つかう
    c.save(); c.translate(bx + S.s, by); // ひな壇：正面に「合唱」。歌っていない ときに 見ても、何の 2人組か 分かるように
    rr(c, -24, -13, 48, 16, 2.5); c.fillStyle = '#fff3d0'; c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 1.5; c.stroke(); box(c, -24, -13, 48, 3, '#a8673c');
    if (d < 0) txt(c, '合唱', 0, -3, 12, '#4a2a16'); else for (const q of [-13, -1, 11]) note(c, q, 0, 3, '#4a2a16'); // 同じ ことばを 左右に ならべない。左は「合唱」、右は 音符だけ（同じ ひな壇なので 仲間だと 分かる）
    c.restore();
    for (let i = 0; i < 2; i++) {
      const x = d * (99 + i * 21), up = me ? hop : 0, dn = d === S.gimN ? dip : 0, z = 1.35 + (me && sing ? 0.12 : 0); // 歌う がわだけ 大きく なって はねる
      c.save(); c.translate(x + S.s, by - CHOIR_H - up * (CALM ? 6 : 17)); c.scale(z + dn * 0.1, z - dn * 0.24);
      kid(c, 0, 0, 1 + 5 * (i + (d > 0 ? 2 : 0)), me && sing ? 3 : 0, S.t);
      rr(c, -6.5, -6.6, 13, 5.4, 1); c.fillStyle = '#fffdf3'; c.fill(); c.strokeStyle = '#4a2a16'; c.lineWidth = 0.9; c.stroke(); line(c, 0, -6.6, 0, -1.2, '#4a2a16', 0.9); // 楽譜を 持つ。歌う 人だと 分かるように
      c.restore();
    }
  }
}

// 歌った がわの 口から 校舎へ むかって、声の 波が 1秒 ひろがる。とぶ むき＝校舎が おされて ゆれる むき。止まった 絵で 見ても「歌が ゆらしている」と 分かるように。部屋より 奥に かく（main.js の draw）
function drawVoice(c) {
  if (S.st !== 'play' || S.phase !== 'build' || S.banner || S.mode === 'night' || S.crisis || S.dream || !S.singD || !hasGim('choir')) return;
  const u = 2.1 - S.gimT; if (u <= 0 || u >= 1) return; // 2.1：gimmick() の 歌う 間かく。口を あけている 1秒（drawChoir の sing）と 同じ
  const d = S.singD, x = d * 90 + S.s, y = surfY() + waveAt(d * 109.5) + 3 - CHOIR_H - 14, mid = d > 0 ? Math.PI + 0.3 : -0.3; // 14：歌う 子の 口の 高さ
  const a0 = c.globalAlpha; c.save(); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const p = u * 1.5 - i * 0.24; if (p <= 0 || p >= 1) continue;
    c.globalAlpha = a0 * Math.min(1, (1 - p) * 2, p * 6);
    for (const q of [[6.5, '#fff8e6'], [3.2, '#d2452f']]) { c.lineWidth = q[0]; c.strokeStyle = q[1]; c.beginPath(); c.arc(x, y, 8 + p * 46, mid - 0.62, mid + 0.62); c.stroke(); }
  }
  c.restore();
}

/* ---------- 校章と校歌 ---------- */
function topRooms(list) {
  const n = {}; list.forEach(k => { if (k !== 'class') n[k] = (n[k] || 0) + 1; });
  return Object.keys(n).sort((a, b) => n[b] - n[a] || ROOMS[a].wt - ROOMS[b].wt);
}
function drawCrest(cv, list) {
  const c = cv.getContext('2d'), ks = topRooms(list), a = ROOMS[ks[0]] || ROOMS.class, b = ROOMS[ks[1]] || ROOMS.club;
  let h = 7; list.forEach(k => { h = (h * 31 + ROOM_KEYS.indexOf(k) + 1) >>> 0; });
  c.setTransform(2, 0, 0, 2, 64, 64); c.clearRect(-32, -32, 64, 64); c.lineJoin = 'round';
  const kind = h % 4, pet = 5 + (h >> 3) % 4;
  // 外がわの かざり
  if ((h >> 6) % 2) { c.fillStyle = '#d9a52e'; for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const q = 0.5 + i * 0.36; c.save(); c.translate(d * Math.sin(q) * 26, Math.cos(q) * 26); c.rotate(-d * q); c.beginPath(); c.ellipse(0, 0, 5.5, 2.4, 0.5 * d, 0, TAU); c.fill(); c.restore(); } }
  else { c.fillStyle = '#d9a52e'; for (let i = 0; i < pet * 2; i++) { c.save(); c.rotate(i * Math.PI / pet); c.beginPath(); c.moveTo(-3, -20); c.lineTo(0, -30); c.lineTo(3, -20); c.fill(); c.restore(); } }
  c.beginPath();
  if (kind === 0) { c.moveTo(-19, -20); c.quadraticCurveTo(0, -25, 19, -20); c.quadraticCurveTo(21, 10, 0, 25); c.quadraticCurveTo(-21, 10, -19, -20); }
  else if (kind === 1) for (let i = 0; i < 6; i++) c.lineTo(Math.sin(i * TAU / 6) * 23, -Math.cos(i * TAU / 6) * 23);
  else if (kind === 2) for (let i = 0; i <= 72; i++) { const t = i * TAU / 72, r = 20 + Math.cos(t * pet) * 3.4; c.lineTo(Math.sin(t) * r, -Math.cos(t) * r); }
  else { c.moveTo(-21, 18); c.lineTo(-15, -20); c.lineTo(15, -20); c.lineTo(21, 18); } // プリン型
  c.closePath(); c.fillStyle = b.wall; c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 2.4; c.stroke();
  dot(c, 0, 0, 14.5, '#fffdf3'); c.lineWidth = 1.4; c.stroke();
  txt(c, a.nm.charAt(0), 0, 0.8, 19, '#a5321f');
}
function songOf(list) {
  const uniq = list.filter((k, i) => list.indexOf(k) === i), m = Math.min(3, uniq.length), out = [], ks = topRooms(list);
  for (let i = 0; i < m; i++) { const k = uniq[Math.floor((i + 0.5) * uniq.length / m)], R = ROOMS[k]; out.push({ s: R.ly, m: R.mel, k: k }); }
  out.push({ s: 'ああ ' + (ks[0] ? ROOMS[ks[0]].nm : '普通') + ' 起こすな わが母校', m: [4, 4, 5, 4, 2, 1, 0, -1] });
  return out;
}

/* ---------- 表彰状。ok(r) の r は {S, woke, V:セーブ} ---------- */
const cnt = o => Object.keys(o || {}).length;
const AWARDS = [
  { id: 'wake1',  n: 'はじめての廃校 賞', d: 'プリンを 起こす',                 u: 2,  ok: r => r.woke },
  { id: 'early',  n: '早起き 賞',         d: '1時間目に 起こす',                u: 2,  ok: r => r.woke && r.S.period === 1 },
  { id: 'nap',    n: '二度寝 賞',         d: '起きかけた プリンを 寝かしなおす', u: 4, ok: r => r.S.nap > 0 },
  { id: 'clear',  n: '開校おめでとう 賞', d: '6時間目まで 起こさない',          u: 10, ok: r => !r.woke },
  { id: 'clean',  n: '無事故 賞',         d: '1時間目から 1回も 落とさず 完走',     u: 20, ok: r => !r.woke && !r.S.misses && r.S.from === 1 },
  { id: 'just',   n: 'きっちり 賞',       d: '「ぴったり」を 6連続',            u: 6,  ok: r => r.S.maxCombo >= 6 },
  { id: 'just2',  n: 'きっちりしすぎ 賞', d: '「ぴったり」を 12連続',           u: 15, ok: r => r.S.maxCombo >= 12 },
  { id: 'tall',   n: '日当たり 賞',       d: '22階建てに する',                 u: 8,  ok: r => r.S.floors >= 22 },
  { id: 'under',  n: 'もぐら 賞',         d: '地下10階まで 沈める',             u: 6,  ok: r => r.S.deep >= 10 },
  { id: 'pair4',  n: 'なかよし 賞',       d: '1回の遊びで 組み合わせを 4回',    u: 6,  ok: r => r.S.pairs.length >= 4 },
  { id: 'pairs',  n: '席がえ 賞',         d: '組み合わせを 12組 見つける',      u: 12, ok: r => cnt(r.V.pairs) >= 12 },
  { id: 'pairAll', n: '全員 なかよし 賞', d: '組み合わせを 全部 見つける',      u: 40, ok: r => cnt(r.V.pairs) >= PAIRS.length },
  { id: 'rooms',  n: '校内探検 賞',       d: '部屋を 全部 見つける',            u: 15, ok: r => cnt(r.V.seen) >= ROOM_KEYS.length },
  { id: 'heard',  n: '聞き上手 賞',       d: '寝言を 12種類 聞く',              u: 6,  ok: r => cnt(r.V.heard) >= 12 },
  { id: 'heard2', n: '寝言博士 賞',       d: '寝言を 30種類 聞く',              u: 20, ok: r => cnt(r.V.heard) >= 30 },
  { id: 'lunch',  n: '完食 賞',           d: '給食を 残さず、まちがえず 食べさせる', u: 10, ok: r => r.S.full > 0 },
  { id: 'dream',  n: '居眠り 賞',        d: '夢の中で 合計20こ 食べる',        u: 8,  ok: r => r.V.tot.eat >= 20 },
  { id: 'day',    n: '日直 賞',           d: '「きょうの時間割」を 3日 遊ぶ',   u: 12, ok: r => r.V.days >= 3 },
  { id: 'night',  n: '夜ふかし 賞',       d: '深夜補習を 終える',               u: 30, ok: r => !r.woke && r.S.mode === 'night' },
  { id: 'drop',   n: '落とし物 賞',       d: '教室を 合計30こ 落とす',          u: 6,  ok: r => r.V.tot.drop >= 30 },
  { id: 'play',   n: '皆勤 賞',           d: '10回 登校する',                   u: 8,  ok: r => r.V.tot.plays >= 10 }
];
function giveAwards(woke) {
  const got = AWARDS.filter(a => !SAVE.aw[a.id] && a.ok({ S: S, woke: woke, V: SAVE }));
  got.forEach(a => { SAVE.aw[a.id] = 1; SAVE.unit += a.u; });
  const box = $('rAward'); box.textContent = '';
  got.forEach(a => { const d = el('div', 'aw'); d.appendChild(el('b', '', '表彰状　' + a.n)); d.appendChild(el('span', '', a.d + (shopOn() ? '　+' + a.u + '単位' : ''))); box.appendChild(d); });
  return got.length;
}
function awardPage() {
  const list = $('zList'); list.textContent = ''; let n = 0;
  AWARDS.forEach(a => {
    const has = !!SAVE.aw[a.id], d = el('div', 'zi' + (has ? '' : ' no')), c = el('canvas', 'pr'); if (has) n++;
    c.width = c.height = 144; if (has) drawStamp(c, 3); else { const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 72, 72); x.strokeStyle = 'rgba(74,42,22,.35)'; x.lineWidth = 2; x.setLineDash([5, 5]); x.beginPath(); x.arc(0, 0, 25, 0, TAU); x.stroke(); }
    const t = el('div', 'tx'); t.appendChild(el('b', '', a.n)); t.appendChild(el('span', '', a.d)); t.appendChild(el('span', 'tag', has ? 'もらった' : shopOn() ? 'ごほうび ' + a.u + '単位' : 'まだ'));
    d.appendChild(c); d.appendChild(t); list.appendChild(d);
  });
  $('zCnt').textContent = n + ' / ' + AWARDS.length + ' 枚'; zTab('zAward');
}
