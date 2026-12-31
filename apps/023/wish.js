'use strict';
// ===== 投書（住人のおねがい）・指の像・町ごとの限定条例・撮影ポーズ =====

// ---------- 町ごとの限定条例（その色を施行ずみのとき、その町でだけ条文が変わる） ----------
// st:町 c:色 m:曲の変更 act:動き draw:地面にかく絵
let locR = null, sheepN = 0;
const locF = new Set();
const LOCAL = [
  { st: 1, c: 2, name: 'タクシー待ち', law: '黄は「空車」とみなす。全員で手をあげること。', com: 'つかまった人を、見た人はいません。', words: ['タクシー！', '回送だった…', '深夜料金か', '歩いた方が早い'], m: { bpm: 132, lead: 'brass' },
    act(p, dt, i) {
      const up = i & 1, n = Math.ceil(P.length / 2), d = moveTo(p, ((i >> 1) - (n - 1) / 2) * Math.min(.17, 1.7 / n), up ? -.6 : .62, .8, dt); // 歩道のふちに並ぶ（停まっている車に、体がかからない所）
      if (i === 0) for (const k of CARS) if (!k.run && Math.random() < dt * .8) k.run = 1; // 車がひっきりなしに通る
      if (d < .05) { const k = CARS[up ? 1 : 0], near = Math.abs(k.x - p.x) < .4; p.dir = k.x > p.x ? 1 : -1; T.leg = 0; T.arm = 2.8 + Math.sin(beat * TAU + i) * .25; T.arm2 = near ? -2.5 : -.2; T.z = near ? 12 : Math.abs(Math.sin(beat * Math.PI)) * 4; T.face = near ? 'wow' : 'n'; T.k = 18; }
    } },
  { st: 1, c: 23, name: '全員残業', law: '夜景の一部になること。町の明かりは、残業です。', com: '残業をやめると、夜景が暗くなります。', words: ['まだ帰れない', 'あと1行…', '夜景、きれいかな', 'コーヒー4杯目'], env: { dark: .45, amb: 'paper' }, m: { bpm: 92, lead: 'pluck' },
    act(p, dt, i) {
      const rows = Math.ceil(P.length / 5), d = moveTo(p, (i % 5 - 2) * rowGap(), ((i / 5 | 0) - (rows - 1) / 2) * .24 + .04, .8, dt);
      if (d < .05) { const nap = Math.sin(clock * .8 + p.seed * 30) > .72; p.dir = 1; T.sit = 1; T.leg = 0; T.paper = true; T.arm = nap ? .7 : 1.45 + Math.sin(clock * 15 + i) * .22; T.arm2 = nap ? .3 : 1.2 + Math.sin(clock * 17 + i) * .22; T.rot = nap ? .42 : .06; T.face = nap ? 'sleep' : 'n'; }
      else T.paper = true;
    },
    draw(c) { for (const p of P) if (p.sit > .4) { c.globalAlpha = .34 * p.sit; oval(c, '#ffe48a', toX(p.x) + 8 * L.s, toY(p.y) - 2, 27 * L.s, 11 * L.s); } } },
  { st: 1, c: 11, name: '終電', law: '終電とみなす。前の人の肩につかまり、急ぐこと。', com: '次の電車は、5時間後です。', words: ['ドア閉まります', '奥までつめて', '次は、次の駅', '乗りすごした'], m: { bpm: 152 },
    act(p, dt, i) {
      const up = i & 1, n = Math.max(1, up ? P.length >> 1 : (P.length + 1) >> 1), dir = up ? -1 : 1, x = (((i >> 1) / n * 2.7 + clock * .42) % 2.7 - 1.35) * dir, y = up ? -.6 : .62; // 車の奥と手前を通る
      if (Math.abs(p.x) > 1.22 && Math.abs(x - p.x) > 1) { p.x = x; p.y = y; } // 画面の外で、反対がわへ
      moveTo(p, x, y, 1.3, dt); p.dir = dir; T.leg = 1.3; T.arm = 1.55; T.arm2 = 1.4; T.alpha = clamp((1.33 - Math.abs(p.x)) * 6, 0, 1); T.z = Math.abs(Math.sin(beat * Math.PI)) * 4; T.k = 18; T.face = i % 3 ? 'n' : 'shut';
    } },
  { st: 1, c: 8, name: '羊かぞえ', law: 'この町は眠れない。順番に、羊の役をすること。', com: '数える人がいないと、途中で気づきます。', words: ['メェ', 'いま何匹め？', 'よけい目がさえる', '羊役、交代して'], env: { dark: .5 }, m: { bpm: 88 },
    act(p, dt, i) {
      const R = ringLay(), a = normRot(clock * .5 - i * TAU / P.length), v = a / TAU * R.len, q = ringAt(R.mid - v), d = moveTo(p, q.x, q.y, 1.1, dt); // 車の内がわを、左まわり。a が 0 の所に、さくがある
      if (d < .12 && q.d) p.dir = -q.d;
      T.leg = 1; T.face = 'shut'; T.k = 18;
      if (Math.abs(v) < 1.5 && d < .12) {
        T.z = Math.cos(v / 1.5 * Math.PI / 2) * 46; T.arm = 2.4; T.arm2 = -2.4; T.face = 'happy';
        if (!p.sl2) { p.sl2 = true; sheepN++; sfx('hop'); const s = scr(p); puff('txt', s.x, s.y - 62 * L.s, { txt: '羊 ' + sheepN, s: 16, vy: -26, life: 1.3, col: '#fff3a8' }); }
      } else p.sl2 = false;
    },
    draw(c) { const x = toX(0), y = toY(ringLay().yb), s = L.s; for (let i = -1; i < 2; i += 2) box(c, '#c9925a', x + i * 13 * s - 2.5 * s, y - 25 * s, 5 * s, 27 * s, 2); box(c, '#e6b883', x - 21 * s, y - 20 * s, 42 * s, 5 * s, 2); box(c, '#e6b883', x - 21 * s, y - 10 * s, 42 * s, 5 * s, 2); } },

  { st: 2, c: 3, name: '大ジャンプ', law: '跳んだら、しばらく帰ってこないこと。', com: '着地の予定は、手帳に書いておきましょう。', words: ['まだ上です', '長いな…', '地球が見える', '降りたら呼んで'], m: { bpm: 72, lead: 'flute' },
    act(p, dt, i) {
      const h = (clock / 3.8 + p.seed) % 1; T.k = 16;
      if (h < .76) { T.z = Math.sin(h / .76 * Math.PI) * 82; go(p, .34, dt); T.sy = 1.1; T.leg = .5; T.arm = 2.5 + Math.sin(clock * 3 + i) * .3; T.arm2 = -T.arm; T.face = h < .4 ? 'happy' : 'wow'; p.slp = true; }
      else { T.sy = .62; T.sx = 1.25; T.arm = .5; if (p.slp) { p.slp = false; if (i < 5) sfx('land'); const s = scr(p); puff('smoke', s.x, s.y, { s: 9, life: .9, col: '#dddbe8' }); } }
    } },
  { st: 2, c: 13, name: 'もちつき', law: 'パンではなく、もちとみなす。2人1組でつくこと。', com: '月のうさぎは、本日お休みです。', words: ['ぺったん', '返して！', '手、気をつけて', 'のびる〜'], env: {}, m: { bpm: 104, sc: 'jpn', lead: 'pluck' },
    act(p, dt, i) {
      const d = pairUp(p, i, dt, .5, .15), b = beat % 2; T.sx = 1.12; T.sy = 1.08; T.k = 24; T.face = 'happy';
      if (d >= .05) { if (d === 9) T.arm = 2.5; return; }
      T.leg = 0;
      if (i & 1) { const on = b > .9 && b < 1.7; T.rot = on ? .6 : 0; T.arm = on ? .9 : 1.6; T.arm2 = on ? .7 : .1; }
      else { const up = b > .45; T.arm = up ? 2.95 : 1; T.arm2 = up ? 2.7 : .9; T.rot = up ? -.16 : .28; if (!up && !p.sl2) { p.sl2 = true; if (i < 3) sfx('hop'); } if (up) p.sl2 = false; }
    },
    draw(c) {
      const hit = beat % 2 < .45 ? .55 : 1, s = L.s;
      for (let i = 0; i + 1 < P.length; i += 2) {
        const p = P[i], q = P[i + 1]; if (Math.hypot(p.x - q.x, p.y - q.y) > .4 || p.up > 1 || q.up > 1) continue;
        const x = toX((p.x + q.x) / 2), y = toY((p.y + q.y) / 2) + 3 * s;
        box(c, '#a5703f', x - 10 * s, y - 11 * s, 20 * s, 12 * s, 4); oval(c, '#7d5230', x, y - 11 * s, 11 * s, 4.5 * s); oval(c, '#fffdf5', x, y - 11 * s - 4 * s * hit, (10 - 1.5 * hit) * s, 6 * hit * s);
      }
    } },
  { st: 2, c: 5, name: '最初の一歩', law: '旗を立て、全員が「最初の人」を名乗ること。', com: '「最初の人」は、いま町に大ぜいいます。', words: ['私が最初です', 'いえ、私が', '4人目の最初です', '旗、軽いな'], m: { bpm: 80 },
    act(p, dt, i) { go(p, .13, dt); apart(p, i, dt, .5); const s = Math.abs(Math.sin(clock * 1.5 + p.seed * 9)); T.z = s * 17; T.leg = .8; T.flag = true; T.arm = 1.9; T.arm2 = -1.2 - s * .5; T.face = 'happy'; T.rot = Math.sin(clock * 1.5 + p.seed * 9) * .1; T.k = 7; } },
  { st: 2, c: 18, name: '上下自由', law: '上と下は、各自で決めてよい。ゆずらなくてよい。', com: '床の方が、まちがっていることもあります。', words: ['そっちが逆さま', '上はどっち？', '頭に血が…', '天井を歩きたい'], m: { bpm: 64, lead: 'bell' },
    act(p, dt, i) { go(p, .12, dt); T.spin = (i & 1 ? 1 : -1) * (.45 + p.seed * .8); T.z = 24 + (i % 5) * 11 + Math.sin(clock * .9 + p.seed * 9) * 9; T.leg = .5; T.arm = 1.9 + Math.sin(clock * 2 + i) * .4; T.arm2 = -2.1; T.face = i % 3 ? 'happy' : 'wow'; T.k = 2.6; } },

  { st: 3, c: 6, name: '水中の雨', law: 'もう海なので、泳がなくてよい。傘をさすこと。', com: '洗濯物は、あきらめています。', words: ['ぬれちゃう', 'もうぬれてる', '雨やどりしたい', '傘の意味…'], env: { water: .3, amb: 'rain' }, m: { bpm: 84, lead: 'pluck' },
    act(p, dt, i) { go(p, .24, dt); apart(p, i, dt, .8); T.leg = 1.1; T.umb = 1; T.arm = 2.95; T.arm2 = -.1; T.rot = .1; T.face = 'shut'; } },
  { st: 3, c: 17, name: 'いわしの群れ', law: '小さくなり、かたまって泳ぐこと。大きく見せるため。', com: '先頭はとなりの人だと、全員が思っています。', words: ['右！', '左！', 'はぐれるな', '大きく見えてる？'], m: { bpm: 140, root: 69 },
    act(p, dt, i) {
      const a = clock * .85 - i * .022, g2 = i * 2.4, r = Math.sqrt(i) * .062;
      moveTo(p, .62 * Math.sin(a) + Math.cos(g2) * r, .06 + .42 * Math.sin(a * 2) + Math.sin(g2) * r * .9, 1.7, dt);
      p.dir = Math.cos(a) > 0 ? 1 : -1; p.ph += dt * 10; T.sc = .46; T.rot = 1.25 - Math.cos(a * 2) * .3; T.z = 26 + (i % 4) * 9 + Math.sin(clock * 3 + i) * 4; T.leg = .9; T.arm = 3; T.arm2 = 2.8; T.k = 11; T.face = 'n';
    } },
  { st: 3, c: 15, name: 'わかめ', law: 'わかめとしてゆれること。急ぎの用事も、ゆれること。', com: '乾くと、とても小さくなります。', words: ['ゆら〜', 'みそ汁はちょっと', '流される…', 'ふえそう'], m: { bpm: 74 },
    act(p, dt, i) {
      if (!clearSpot(p)) apart(p, i, dt, 1.2); // その場でゆれる条例なので、重なっている人だけ、流されるように間をあける
      const w = clock * 1.5 + p.x * 3.4; p.gt = Math.min(1, p.gt + dt * .4); T.grow = p.gt * .75;
      T.rot = Math.sin(w) * .34; T.sy = 1.42 + Math.sin(w * 2) * .06; T.sx = .84; T.arm = 2.6 + Math.sin(w + 1) * .5; T.arm2 = -2.6 + Math.sin(w + 1) * .5; T.face = 'shut'; T.k = 6;
    } },
  { st: 3, c: 11, name: 'うずしお', law: '渦に巻きこまれること。並んでいたつもりでも。', com: '中心に、落とし物がたまっています。', words: ['まわるー！', '出口どこ！', 'また会ったね', '3周目です'], m: { bpm: 168 },
    act(p, dt, i) {
      const u = (i / P.length + clock * .05) % 1, r = .94 - u * .8, a = clock * (1 + u * .9) + i * 1.7, ty = .04 + Math.sin(a) * r * .84;
      moveTo(p, offCars(Math.cos(a) * r, ty), ty, 2.1, dt); p.dir = Math.sin(a) < 0 ? 1 : -1;
      T.leg = .7; T.rot = .55; T.z = 6 + u * 34; T.arm = 2.7 + Math.sin(clock * 9 + i) * .3; T.arm2 = -T.arm; T.face = i % 4 ? 'wow' : 'happy'; T.k = 12;
    },
    draw(c) {
      c.globalAlpha = .55; c.strokeStyle = '#e6fbff'; c.lineWidth = 3.5; c.lineCap = 'round';
      for (let j = 0; j < 4; j++) { c.beginPath(); for (let r = .08; r < 1.05; r += .06) { const a = clock * 1.9 - r * 4.6 + j * TAU / 4; c.lineTo(toX(Math.cos(a) * r), toY(.04 + Math.sin(a) * r * .84)); } c.stroke(); }
    } }
];
LOCAL.forEach(l => { const r = RULES[l.c]; l.col = r.col; l.env = l.env || r.env; l.mus = Object.assign({}, r.mus, l.m); });
const localAt = (st, c) => LOCAL.findIndex(l => l.st === st && l.c === c && (st > 0 || dusk)); // きまり町は、夕方だけ
function pickLocal() { const i = mixB < 0 && !EX.on && found.has(cur) ? localAt(stage, cur) : -1; locR = i < 0 ? null : LOCAL[i]; }
function discoverLocal() {
  const i = LOCAL.indexOf(locR); if (i < 0 || locF.has(i)) return;
  locF.add(i); plate(true); sfx('stamp'); dialDirty = true; seal = { t: 0, txt: '町条例' }; LOG.loc = locR.name; LOG.locN++;
  toast('町条例「' + locR.name + '」施行（' + locF.size + '/' + LOCAL.length + '）');
  if (locF.size === LOCAL.length) setTimeout(() => showCert(2), 1800);
  save();
}

// ---------- 投書（住人のおねがい） ----------
// c:その色にする ／ k:その操作をする（self:投書した本人に対して） ／ need:条文がいくつ施行されてから出るか
const WISH = [
  { t: '止まる理由がほしい', c: 0 }, { t: '転がった方が、早い気がする', c: 1 }, { t: 'だれか、注意してほしい', c: 2 }, { t: '思いきり跳びたい', c: 3 }, { t: '今日は、ふつうがいい', c: 4 },
  { t: '一度くらい、たたえられたい', c: 5 }, { t: '暑い。泳ぎたい', c: 6 }, { t: 'むずかしいことで悩みたい', c: 7 }, { t: '眠い。寝ながら歩きたい', c: 8 }, { t: '前を見るのに、つかれた', c: 9 },
  { t: '踊る口実がほしい', c: 10 }, { t: 'だれかのうしろに並びたい', c: 11 }, { t: '恋がしたい', c: 12 }, { t: 'ふっくらしたい', c: 13 }, { t: '派手にすべりたい', c: 14 },
  { t: '花を咲かせたい', c: 15 }, { t: '寒くして、くっつきたい', c: 16 }, { t: '小さくなりたい', c: 17 }, { t: '傘で飛んで帰りたい', c: 18 }, { t: '理由なく泣きたい', c: 19 },
  { t: 'だれかに、譲りたい', c: 20 }, { t: '足を使わずに渡りたい', c: 21 }, { t: 'だんごを食べて座りたい', c: 22 }, { t: '追いこまれないと、書けない', c: 23 }, { t: 'まぶしい。消してください', c: 24 },
  { t: '高い高いしてほしい', k: 'lift' }, { t: '屋上に行ってみたい', k: 'roof', need: 3 }, { t: '車に乗せてほしい', k: 'ride', need: 3 }, { t: 'だれかの頭に乗りたい', k: 'stack', need: 4 }, { t: 'つつかれて、虫になりたい', k: 'bug', need: 5 },
  { t: 'お店の人を呼んでほしい', k: 'shop', need: 2 }, { t: '2色いっぺんに守りたい', k: 'mix', need: 7 }, { t: '同じ色で、チカチカしてほしい', k: 'blink', need: 5 }, { t: '写真を撮ってほしい', k: 'snap', need: 3 }, { t: 'クラクションが聞きたい', k: 'honk', need: 3 },
  { t: 'みんなで引っ越したい', k: 'town', need: 6 }, { t: '自分のまわりだけ、雨がほしい', k: 'rain', need: 2 }
]; // rain は雲のある「きまり町」だけで出る
const THANKS = ['かなった！', 'これです、これ', '書いてよかった', '指さま、ありがとう', '一生わすれません', '町に住んでてよかった'];
const wishF = new Set();
let thx = 0, req = null, reqT = 6, cheer = 0, lastWish = -1;
function newWish() {
  const who = P.filter(p => Math.abs(p.x) < .95 && p.bug <= 0 && !p.held && !p.ride && !p.on && !(p.roofT > 0) && p.up <= 0 && !(conv && conv.p === p) && p.type !== 11);
  if (!who.length) { reqT = 1; return; }
  let ok = WISH.map((w, i) => i).filter(i => {
    const w = WISH[i]; if (i === lastWish || (w.need || 0) > found.size) return false;
    if (w.c !== undefined) return w.c !== cur && w.c !== mixB;
    if (w.m !== undefined) return found.size >= 8 && mixes.size > 0 && mixSp !== SPECIAL[w.m] && who.some(p => p.type === w.ty); // 住人ごとの投書は、混色条例のヒント
    return !((w.k === 'rain' && stage !== 0) || (w.k === 'dusk' && (stage !== 0 || dusk)) || (w.k === 'mix' && mixB >= 0) || (w.k === 'blink' && (blinking || cur === 24)));
  });
  const fresh = ok.filter(i => !wishF.has(i)); if (fresh.length) ok = fresh;
  if (!thx) ok = [6, 8, 10, 13]; // はじめての投書は、色が思いうかびやすいもの
  ok = ok.filter(i => WISH[i].c !== cur);
  const i = pick(ok); lastWish = i;
  const w = WISH[i];
  req = { p: pick(w.ty === undefined ? who : who.filter(p => p.type === w.ty)), i, w, t: 0, hold: 0, col: w.m === undefined ? '#bfe8ff' : '#ffd3ea' };
  if (w.m !== undefined && !toldMix) { toldMix = true; toast('もも色の投書は、「混ぜる」の特別な2色でかなう'); }
  req.p.sayT = 0; sfx('bell');
  if (!thx) toast('青い吹き出しは、住人の「投書」。色でかなえてみよう');
}
function updWish(dt, open) {
  if (cheer > 0) cheer -= dt;
  ST.g += ((thx ? .52 + .4 * Math.min(1, thx / 14) : 0) - ST.g) * (1 - Math.exp(-dt * 5));
  if (ST.sayT > 0) ST.sayT -= dt;
  if (ST.hop > 0) ST.hop = Math.max(0, ST.hop - dt * 2.2);
  if (!frozen()) carXf(ST, 2, dt);
  if (!open) return;
  if (!req) { if (!CO.on && coLate() && !auto && found.size >= 2 && toastT <= 0 && !toasts.length && helloT <= 0 && (reqT -= dt) <= 0) newWish(); return; }
  req.t += dt;
  const c = req.w.c;
  if ((c !== undefined && (cur === c || mixB === c)) || (req.w.m !== undefined && mixSp === SPECIAL[req.w.m])) { if ((req.hold += dt) > .9) grantWish(); return; }
  req.hold = 0;
  if (req.t > 55 && !req.p.held) { const p = req.p; req = null; reqT = rnd(8, 14); say(p, 'また今度、投書します', 2.2); }
}
function wishDo(k, p) { if (req && !EX.on && req.w.k === k && (!p || p === req.p)) grantWish(); }
const ST_UP = [[1, '指の像'], [4, 'リボン'], [8, '冠'], [13, '金メッキ'], [20, '後光']];
function grantWish() {
  const p = req.p, i = req.i; req = null; reqT = rnd(8, 15); thx++; if (thx === 1) placeST(); LOG.wish++; cheer = 1.3;
  const first = !wishF.has(i); wishF.add(i);
  say(p, pick(THANKS), 2.6); sfx('thanks'); ST.hop = 1;
  const s = scr(p); burst('conf', s.x, s.y - 40 * L.s, 18, ['#ff86bd', '#ffd21a', '#7fd3f0', '#fff']); burst('heart', s.x, s.y - 40 * L.s, 5, '#ff4f8b');
  const u = ST_UP.find(q => q[0] === thx);
  if (u) { toast(thx === 1 ? '感謝のしるしに「指の像」が建った' : '指の像に「' + u[1] + '」がついた'); burst('star', toX(ST.x), toY(ST.y) - 40 * L.s, 10, '#ffd640'); }
  else if (first) toast('投書をかなえた（' + wishF.size + '/' + WISH.length + '）');
  if (first && wishF.size === WISH.length) setTimeout(() => showCert(3), 1800);
  save();
}

// ---------- 指の像（投書をかなえるほど立派になる。像も信号を守る） ----------
const ST = { x: -.93, y: -.72, z: 0, rot: 0, sx: 1, sy: 1, hop: 0, say: '', sayT: 0, g: 0 };
// 置く場所を、画面の大きさから決める（resize と、像が建った時に呼ぶ）
// せまい画面：看板は歩道のいちばん奥（店の看板のすぐ下）。像は背が高いので、少し手前 ／ 広い画面：住人が歩かない、左のはし
function placeST() {
  ST.x = L.wide ? -Math.min(1.36, (W / 2 - 40 * L.s) / L.rx) : -.93;
  ST.y = L.wide ? (thx ? -.66 : -.72) : Math.min(thx ? -.72 : -.66, (L.hz + (thx ? 60 : 32) * L.s - L.cy) / L.ry);
}
const stTop = () => thx ? 18 + (thx >= 8 ? 70 : 58) * ST.g : 35; // 像（冠もふくむ）や看板の、てっぺんの高さ
function tapStatue(x, y) {
  const s = L.s, gy = toY(ST.y) - ST.z * s * .6;
  if (Math.abs(x - toX(ST.x)) > 25 * s || y > toY(ST.y) + 6 || y < gy - (thx ? stTop() : 32) * s) return false; // 像が小さい間は、すぐ上の店も押せるように
  const u = ST_UP.find(q => q[0] > thx);
  ST.hop = 1; ST.sayT = 2.6; sfx(thx ? 'meet' : 'ui', 5);
  ST.say = !thx ? '投書をかなえると、建ちます' : u ? '感謝' + thx + '通。あと' + (u[0] - thx) + '通で「' + u[1] + '」' : '感謝' + thx + '通。もう付けるものがない';
  return true;
}
function drawStatue(c) {
  const z = sizeAt(ST.y), n = thx, lift = ST.z + Math.sin(ST.hop * Math.PI) * 14;
  c.translate(toX(ST.x), toY(ST.y)); c.scale(z, z); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!n) {
    c.translate(0, -lift); c.scale(ST.sx, ST.sy); c.translate(0, -16); c.rotate(ST.rot); c.translate(0, 16);
    c.strokeStyle = '#8a5a2c'; c.lineWidth = 3; seg(c, -15, 0, -15, -18); seg(c, 15, 0, 15, -18);
    box(c, '#26233a', -28.5, -34, 57, 18, 4); box(c, '#fffdf5', -27, -32.5, 54, 15, 3); c.fillStyle = '#26233a'; c.font = '800 9px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('像の予定地', 0, -24.6, 50); return;
  }
  box(c, '#7d7896', -18, -11, 36, 12, 2); box(c, '#a9a4bd', -14, -17, 28, 7, 2); box(c, '#fffdf5', -10, -8.5, 20, 7, 1); c.fillStyle = '#26233a'; c.fillRect(-7, -6.4, 14, 1); c.fillRect(-7, -4.2, 9, 1);
  const gold = n >= 13, A = gold ? '#ffc928' : '#cf9160', B = gold ? '#b87d0c' : '#8a5530', C = gold ? '#fff0ae' : '#efc39a';
  c.translate(3, -16 - lift); c.scale(ST.g * ST.sx, ST.g * ST.sy); c.translate(0, -26); c.rotate(ST.rot); c.translate(0, 26);
  if (n >= 20) { c.save(); c.translate(-4, -32); c.rotate(frozen() ? 0 : clock * .5); c.globalAlpha = .7; for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); poly(c, '#fff3a8', [-4, -20, 4, -20, 0, -40]); } c.restore(); }
  box(c, B, -9, -9, 18, 10, 2); box(c, A, -14, -31, 28, 24, 9); box(c, A, -13, -58, 12, 40, 6); box(c, C, -10.5, -56, 7, 9, 3.4);
  c.strokeStyle = B; c.lineWidth = 1.6; seg(c, 4, -30, 4, -25); seg(c, 9, -29, 9, -24.5);
  c.save(); c.translate(-1, 0); drawFace(c, cheer > 0 ? 'love' : frozen() ? 'n' : 'happy', -18); c.restore();
  if (n >= 4) { poly(c, '#e0305a', [-7, -35, -17, -41, -17, -29]); poly(c, '#e0305a', [-7, -35, 3, -41, 3, -29]); ball(c, '#a81c40', -7, -35, 3); }
  if (n >= 8) poly(c, gold ? '#ff5b5b' : '#ffd640', [-14.5, -56, -16, -68, -11, -62, -7, -70, -3, -62, 2, -68, .5, -56]);
}

// ---------- 空をさわる（雲：そこだけ雨 ／ 夜空：流れ星 ／ クラゲ：あわ） ----------
const cloudY = k => stage === 3 ? 110 + k.y * Math.max(10, L.hz - 190) : 102 + k.y * Math.max(8, L.hz - 150);
const under = (p, k) => Math.abs(toX(p.x) - k.x * W) < 34 * k.s + 10;
function tapCloud(x, y) {
  if (stage === 1 || stage === 2) return false;
  for (const k of clouds) if (Math.abs(x - k.x * W) < 34 * k.s && Math.abs(y - cloudY(k)) < 22) {
    if (stage === 3) { burst('bubble', x, y, 9, '#fff'); sfx('hop'); k.x += rnd(-.05, .05); return true; }
    k.r = 4.5; sfx('meet', 3);
    const p = P.filter(q => under(q, k) && !(req && req.p === q)); if (p.length) say(pick(p), frozen() ? '（ぬれても、止まる）' : pick(['ここだけ雨だ', '傘、持っててよかった', '予報どおり', 'となりは晴れてる']), 2.2);
    wishDo('rain'); return true;
  }
  return false;
}
function tapStar(x, y) {
  if (y > L.hz || (stage !== 1 && stage !== 2)) return false;
  sfx('meet', 7); puff('star', x, y, { s: 9, vx: -170, vy: 60, vr: 9, life: 1.1, col: '#fff3a8' });
  for (let i = 1; i < 6; i++) puff('star', x + i * 7, y - i * 2.5, { s: 6 - i * .8, vx: -170, vy: 60, vr: 5, life: 1 - i * .1, col: '#fffce6' });
  const p = P.filter(q => q.sayT <= 0 && !(req && req.p === q) && Math.abs(q.x) < 1); if (p.length && Math.random() < .6) say(pick(p), pick(['願いごと、間にあわない', '流れ星だ', '信号無視の星だ', 'もう一回！']), 2);
  return true;
}
// 赤で止まっている間も、残り時間はへらす（雨の終わりを待っている案内が、出なくならないように）。赤の間に雲をつつくと、住人は止まったまま、雨だけがふる
function rainFall(dt) {
  for (const k of clouds) if (k.r > 0) { k.r = stage === 0 ? k.r - dt : 0; if (stage === 0 && Math.random() < dt * 20) puff('dot', k.x * W + rnd(-24, 24) * k.s, cloudY(k) + 9, { s: rnd(1.4, 2.6), vy: rnd(210, 290), life: rnd(.7, 1.5), col: '#8fd0ff', rn: 1 }); }
}
const inRain = p => stage === 0 && clouds.some(k => k.r > 0 && under(p, k));

// 肩車・屋上・車の上にいるときだけのセリフ
const HIGH = {
  top: ['上は、風があります', '信号が目の高さです', '降り方を、忘れました', '隣町が見える'], mid: ['まんなかが一番つらい', 'ここは何階ですか', '上も下も、他人です'], base: ['肩がこった', '上のひと、元気？', 'いま、何段？', '責任を感じる'],
  roof: ['ここから全部見える', '信号、よく見えます', '雲が近い', '家賃はいくらですか'], ride: ['次は、交差点前', '歩くより楽です', '少し車酔い', '窓がない']
};
function highWords(p) { return p.on ? (above(p) ? HIGH.mid : HIGH.top) : p.roofT > 0 ? HIGH.roof : p.ride ? HIGH.ride : above(p) ? HIGH.base : null; }

// ---------- 撮影のときの、色ごとの決めポーズ [腕, うしろの腕, かたむき, 高さ, 顔] ----------
const POSE = [null, null, [1.55, -.6, .2, 0, 'n'], [2.6, -2.6, 0, 30, 'happy'], [2.7, -.2, 0, 0, 'happy'], [2.9, -2.9, 0, 6, 'happy'], [3.1, 1.6, .5, 14, 'happy'], [2.4, .9, .3, 0, 'n'],
  [1.5, 1.4, .35, 0, 'sleep'], [2.5, -2.5, 0, 0, 'happy'], [2.7, -1.1, .3, 0, 'happy'], [1.5, 1.4, 0, 5, 'happy'], [2.2, 1.9, .16, 0, 'love'], [1.6, -1.6, 0, 5, 'happy'], [2.8, -2.8, -1.1, 18, 'wow'], [2.4, -2.4, 0, 0, 'happy'],
  [1.2, 1, .1, 0, 'shut'], [2.8, -2.8, 0, 12, 'happy'], [2.95, -1.6, .2, 40, 'happy'], [2.3, 2, .16, 0, 'cry'], [1, .8, .95, 0, 'shut'], [2.2, -2.2, .1, 16, 'happy'], [2.8, -.4, 0, 0, 'happy'], [2.8, -2.6, -.12, 14, 'wow'], [2.6, -.2, 0, 0, 'n']];
