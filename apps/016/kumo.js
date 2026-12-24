/* らくがき雲:ミルクでかいたひと筆の絵が、そのままの形で生きものになる */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, F = CW.fluid, MAX = 6, clamp = (x, a, b) => x < a ? a : x > b ? b : x, pick = a => a[(Math.random() * a.length) | 0];
  const HEAD = ['もこ', 'ふわ', 'ぽて', 'むく', 'ぷか', 'とろ', 'ぽわ', 'まろ', 'ぬく', 'ほわ'];
  const KIND = { maru: ['まる', 'ふっくら雲'], nyoro: ['にょろ', 'にょろにょろ雲'], giza: ['ぎざ', 'ぎざぎざ雲'], guru: ['ぐる', 'うずまき雲'], hoshi: ['ぼし', '星がた雲'], moja: ['もじゃ', 'もじゃもじゃ雲'], heart: ['はぁと', 'ハート雲'], sankaku: ['むすび', 'おにぎり雲'], shikaku: ['てれび', 'テレビ雲'] };
  const HI = ['ぷう', 'もっふ', 'かいてくれて ありがと', 'おなか すいた', 'あまいの ちょうだい', 'くすぐったい', 'ぼく、ミルク'];
  const loc = s => CW.local ? CW.local(s) : s; // せりふの「ミルク」「角砂糖」を、いまの飲みものの道具の名前にそろえる(みそ汁なら「豆乳」「とうふ」)
  // 雲の色。色のついた水をかけると、そまる
  const HUE = { milk: [[255, 250, 242], 'まっしろ'], berry: [[255, 172, 190], 'もも色'], soda: [[158, 216, 242], 'そら色'], cocoa: [[170, 152, 216], 'よる色'], dust: [[240, 200, 132], 'きなこ色'], lemon: [[255, 228, 112], 'たまご色'] };
  const wet = {};
  const list = []; let path = null, T = 0, C = null, CX = 0, CY = 0, R = 100;

  /* ---- ひと筆を読みとる ---- */
  function begin(x, y) { path = [[x, y]]; }
  function add(x, y) { // 指が速いと点がとびとびになるので、あいだをうめる(点が少なすぎて絵とみなされないのを防ぐ)
    if (!path || path.length > 500) return; const l = path[path.length - 1], d = Math.hypot(x - l[0], y - l[1]); if (d <= .01) return;
    const n = Math.ceil(d / .03); for (let i = 1; i <= n; i++) path.push([l[0] + (x - l[0]) * i / n, l[1] + (y - l[1]) * i / n]);
  }
  function lengthOf(p) { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; }
  function resample(p, len, n) { // 等間隔の点にそろえる
    const out = [p[0].slice()], gap = len / (n - 1); let need = gap, a = p[0], i = 1;
    while (i < p.length && out.length < n - 1) {
      const b = p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (d >= need) { const t = need / d; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); need = gap; } else { need -= d; a = b; i++; }
    }
    out.push(p[p.length - 1].slice()); return out;
  }
  function turn(a, b, c, d) { let q = Math.atan2(d[1] - c[1], d[0] - c[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; return q; }
  /* とじた絵は、お手本(まる・ハート・三角・四角)のどれにいちばん近いかを、重ねてくらべる */
  function norm(p) { // 32個の点にして、縦横を -1〜1 にそろえる
    const l = p.concat([p[0]]), q = resample(l, lengthOf(l), 33).slice(0, 32); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const a of q) { x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); }
    const w = x1 - x0 || 1, h = y1 - y0 || 1; return { thin: Math.min(w, h) < Math.max(w, h) * .3, p: q.map(a => [(a[0] - x0) / w * 2 - 1, (a[1] - y0) / h * 2 - 1]) };
  }
  function apart(a, b) { // かきはじめの場所と、まわる向きは問わない
    const n = Math.min(a.length, b.length); let best = 9;
    for (const d of [1, -1]) for (let s = 0; s < n; s++) { let t = 0; for (let i = 0; i < n; i++) { const q = b[((s + d * i) % n + n) % n]; t += Math.hypot(a[i][0] - q[0], a[i][1] - q[1]); } best = Math.min(best, t / n); }
    return best;
  }
  const heartP = z => { const p = []; for (let i = 0; i < 32; i++) { const q = i / 32 * TAU; p.push([Math.pow(Math.sin(q), 3) * z, -(13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)) / 16 * z]); } return p; };
  let shapes = null;
  function models() { // お手本のかたち。はじめて使うときに作る
    if (!shapes) { const ring = []; for (let i = 0; i < 32; i++) ring.push([Math.cos(i / 32 * TAU), Math.sin(i / 32 * TAU)]); shapes = [['maru', ring], ['heart', heartP(1)], ['sankaku', [[0, -1], [1, 1], [-1, 1]]], ['sankaku', [[0, 1], [1, -1], [-1, -1]]], ['shikaku', [[-1, -1], [1, -1], [1, 1], [-1, 1]]], ['shikaku', [[0, -1], [1, 0], [0, 1], [-1, 0]]]].map(s => [s[0], norm(s[1]).p]); }
    return shapes;
  }
  function shapeOf(p) {
    const q = norm(p); models(); if (q.thin) return 'maru'; let kind = 'maru', bd = apart(q.p, shapes[0][1]) - .035; // まよったら、まる
    for (const s of shapes) if (s[0] !== 'maru') { const d = apart(q.p, s[1]); if (d < bd && d < .27) { bd = d; kind = s[0]; } }
    return kind;
  }
  function kindOf(p, len, size) {
    const n = p.length, closed = Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < size * .3 && len > size * 1.8;
    let sum = 0, corners = 0, rest = 0;
    for (let i = 1; i < n - 1; i++) sum += turn(p[i - 1], p[i], p[i], p[i + 1]);
    for (let i = 2; i < n - 2; i++) { rest--; if (rest <= 0 && Math.abs(turn(p[i - 2], p[i], p[i], p[i + 2])) > 1.15) { corners++; rest = 3; } }
    const round = Math.abs(sum) / TAU;
    if (closed && len < size * 4.4 && round < 1.6) return shapeOf(p); // ひと筆の星は、ふちの長さがもっと長い
    if (closed && corners >= 3 && round > 1.4 && round < 2.6) return 'hoshi';
    if (round > 1.55) return 'guru';
    if (len > size * 6.5) return 'moja';
    if (closed) return 'maru';
    return corners >= 2 ? 'giza' : 'nyoro';
  }
  /* お題の採点:かいた線が、その形にどれだけ近いか(0〜1)。運ではなく、線だけで決まる。
     kind は雲のかたちの id か、tall(縦長のまる)/ wide(横長のまる) */
  function near(p, kind) {
    const n = p.length; if (n < 5) return 0; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const w = Math.max(.01, x1 - x0), h = Math.max(.01, y1 - y0), size = Math.max(w, h), len = lengthOf(p), shut = 1 - clamp((Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) / size - .12) / .7, 0, 1); // shut: 線がとじているほど1
    let sum = 0, bend = 0, corners = 0, rest = 0; for (let i = 1; i < n - 1; i++) { const q = turn(p[i - 1], p[i], p[i], p[i + 1]); sum += q; bend += Math.abs(q); }
    for (let i = 2; i < n - 2; i++) { rest--; if (rest <= 0 && Math.abs(turn(p[i - 2], p[i], p[i], p[i + 2])) > 1.15) { corners++; rest = 3; } }
    const round = Math.abs(sum) / TAU, like = k => { const q = norm(p); let d = 9; for (const s of models()) if (s[0] === k) d = Math.min(d, apart(q.p, s[1])); return clamp(1 - (d - .07) / .36, 0, 1) * (.4 + shut * .6); };
    switch (kind) {
      case 'tall': return clamp((h / w - 1) / .9, 0, 1) * (.5 + like('maru') * .5);
      case 'wide': return clamp((w / h - 1) / 1, 0, 1) * (.5 + like('maru') * .5);
      case 'nyoro': return clamp(bend / TAU / 1.1, 0, 1) * (1 - shut * .6) * (corners < 2 ? 1 : .55);
      case 'giza': return clamp(corners / 4, 0, 1) * (1 - shut * .6);
      case 'guru': return clamp((round - .7) / 1.2, 0, 1) * (corners < 3 ? 1 : .6);
      case 'hoshi': return clamp(1 - Math.abs(round - 2) / 1.3, 0, 1) * (.4 + clamp(corners / 4, 0, 1) * .6) * (.4 + shut * .6);
      case 'moja': return clamp((len / size - 3) / 5, 0, 1);
      default: return like(kind) * clamp(4.6 - round * 2, .5, 1);
    }
  }
  /* かいている途中の線が、いまはなしたらどの雲になるか。ころころ変わらないように、少しつづいたものだけ返す */
  let guessed = null;
  function guess() {
    if (!path || path.length < 8) { guessed = null; return ''; }
    if (!guessed || T - guessed.t > .14) { const r = read(path), kind = r ? r.kind : ''; guessed = { t: T, kind, pts: r ? r.pts : [], from: guessed && guessed.kind === kind ? guessed.from : T }; }
    return guessed.kind && T - guessed.from > .22 ? guessed.kind : '';
  }
  const guessPts = () => guessed ? guessed.pts : []; // いま読んでいる線の点。お題に合う縦長・横長かを見るのに使う
  function name(kind) { let s = '', i = 0; do s = pick(HEAD) + KIND[kind][0]; while (list.some(k => k.name === s) && ++i < 12); return s; }
  /* ---- 歌:絵をかきはじめからたどり、高いところは高い音にする(8拍。-1 は休み) ---- */
  function songOf(p) {
    let a = 9, b = -9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); } const r = b - a, flat = r < .03, out = []; let last = -1;
    for (let i = 0; i < 8; i++) { const d = flat ? 4 : Math.round((b - p[Math.round(i / 7 * (p.length - 1))][1]) / r * 9); out.push(i && !flat && d === last ? -1 : d); last = d; }
    return out;
  }
  const notes = [], NOTE_C = ['#ffd24a', '#ff9d8a', '#9fe6d4', '#ffffff']; let choirA = 0;
  function sing(k, i, bare) { // i拍めを歌う。つまんで上げているときは高い声。音の高さ(0〜14)か、休みなら -1。bare: 音符を出さない
    const d = k.song[i % 8]; if (d < 0) return -1; k.sing = .24; if (bare || busy) return Math.round(clamp(d + (k.held ? (.5 - k.y) * 16 : 0), 0, 14)); k.noted = 1.1; const h = face(k); if (notes.length > 40) notes.shift();
    // 音符の出る所。ふだんは頭の上から、名札が出ている間は左右から。底では、カップの内がわ(シミと住人のあいだ)から
    const side = h[0] > .56 ? -1 : h[0] < .44 ? 1 : i % 2 ? 1 : -1; // カップのはし寄りにいる雲の音符は、内がわへだけ出す(外がわには住人がいる)
    const inw = k.x > .5 ? -1 : 1, q = low ? (solid(k) || k.kind === 'moja' ? [k.x + inw * girth(k) * k.g * .7, k.y - girth(k) * k.g * .7] : [h[0] + inw * .092, h[1] + .035]) /* 細長い雲は、顔がはしにある。顔のとなり(シミのほう)の少し下から出して、頭にも、上にいる住人の足にもかけない */ : k.tagT > 0 ? [h[0] + side * (.17 + Math.random() * .03), h[1] - .07] : [h[0] + (Math.random() - .5) * .08, edge(k, h, -1) - .02];
    if (!low && k.tagT <= 0 && Math.hypot(q[0] - .5, q[1] - .5) > .22) { q[0] = h[0] + side * (.17 + Math.random() * .03); q[1] = h[1] - .02; } // 頭の上がもう町のときは、横から出す
    if (!low) { const dx = q[0] - .5, dy = q[1] - .5, d = Math.hypot(dx, dy); const far = dy < 0 ? .22 : .25; if (d > far) { q[0] = .5 + dx / d * far; q[1] = .5 + dy / d * far; } } // 建物の屋根(中心から .27 くらい)にかからない所まで。上がわは、音符の棒のぶんだけ、もっと内がわ
    /* のぼる音符が、上にいるほかの雲の顔にかかるときは、左右のあいているほうから出す。どちらもふさがっていたら、音だけにする(高さの計算は、draw の音符と同じ) */
    if (!low && list.length > 1 && choirA < .3) { /* 合唱は音符が主役なので、そのまま出す */
      const blocked = a => { const top = .5 - Math.sqrt(Math.max(0, .0576 - (a[0] - .5) * (a[0] - .5))), up = clamp((a[1] - top) * 2, .05, .34) / 2 + .05; return list.some(o => { if (o === k) return false; const f = face(o); return Math.abs(f[0] - a[0]) < .11 && f[1] < a[1] + .08 && f[1] > a[1] - up - .08; }); };
      if (blocked(q)) { const free = [side, -side].map(s => [h[0] + s * .17, h[1] - .02]).find(a => Math.hypot(a[0] - .5, a[1] - .5) < .24 && !blocked(a)); if (!free) { k.noted = 0; return Math.round(clamp(d + (k.held ? (.5 - k.y) * 16 : 0), 0, 14)); } q[0] = free[0]; q[1] = free[1]; }
    }
    if (!low || !notes.some(n => n.t < .55 && Math.abs(n.x - q[0]) < .12 && Math.abs(n.y - q[1]) < .2)) notes.push({ x: q[0], y: q[1], t: 0, col: pick(NOTE_C) }); // 底では、音符がかたまりにならないように間をあける
    return Math.round(clamp(d + (k.held ? (.5 - k.y) * 16 : 0), 0, 14));
  }
  let low = false; // のみほしたあとの、底の画面か
  let busy = false, seats = 9; // busy: お知らせ・吹き出し・名札が出ていて、音符を休ませている / seats: いま出してよい札の枚数
  /* 空に出す文字は、ぜんぶで2つまで。n: 雲の札に残された枚数。新しく出た札をのこし、あふれた札はしまう */
  function tidy(n, on) {
    seats = n; busy = on; const l = leaving.concat(list); for (const k of l) { if (k.tagT > (k.tagW || 0)) k.tagAt = T; k.tagW = k.tagT; }
    const up = l.filter(k => k.tagT > 0); if (up.length <= n) return; up.sort((p, q) => q.tagAt - p.tagAt).slice(Math.max(0, n)).forEach(k => { k.tagT = k.tagW = 0; });
  }
  function edge(k, h, m) { // 雲の輪郭の、顔の真上(m = -1)か真下(m = 1)の高さ
    let t = h[1] + m * thick(k, 1) * k.g; for (let i = 0; i < k.p.length; i += 2) { const q = at(k, i), y = q[1] + m * thick(k, i) * k.g; if (Math.abs(q[0] - h[0]) < .11 && (y - t) * m > 0) t = y; } return t;
  }
  /* 空のにょろにょろ雲は、大きな丸い頭と、短いしっぽ。SHORT: かいた線の長さを、空では何倍にちぢめるか。
     sitting: 結果画面で席にすわっている姿か(こちらは、ちぢめない) / thick: i番目の点での、体の太さの半分(大きさ1のとき、水面の座標)。形(bumps)を直したら、ここも合わせる */
  const SHORT = .62, sitting = k => low && k.read !== undefined;
  function thick(k, i) { if (k.kind !== 'nyoro') return .037; if (sitting(k)) return .066; return i < 2 ? .088 : .062 - .036 * i / Math.max(1, k.p.length - 1); }
  function body() { // すべての雲の体(顔だけでなく、輪郭ぜんぶ)を、丸 [x, y, 半径] の列で返す。案内の手が、雲をよけるのに使う
    const l = []; for (const k of list) { const h = face(k), n = k.p.length; l.push([h[0], h[1], Math.max(.075, thick(k, 1) * k.g)], [k.x, k.y, (thick(k, n >> 1) + .005) * k.g]); for (let i = 0; i < n; i += 2) { const q = at(k, i); l.push([q[0], q[1], (thick(k, i) + .005) * k.g]); } } return l;
  }
  function jot(x, y) { if (busy) return; if (notes.length > 40) notes.shift(); notes.push({ x: x + (Math.random() - .5) * .05, y: y - .05, t: .15, col: pick(NOTE_C) }); } // かいている線からこぼれる音符
  function hum(beat, st) { // ふだんのBGMでは、1小節ずつ順番に鼻歌を歌う
    if (!list.length || st.night > .15 || st.gulp) return -1; const k = list[(beat >> 3) % list.length]; return k.read < 8 ? -1 : sing(k, beat % 8, st.plain); // st.plain: まだ絵をかいていない人の画面。音符をへらして、案内に目が向くようにする
  }
  function make(p, kind, x, y, s, ts) {
    const k = { song: songOf(p), read: 99, sing: 0, p, kind, name: name(kind), x, y, vx: 0, vy: 0, s, ts, g: 1, tg: 1, r: 0, t: 0, ph: Math.random() * 9, dir: Math.random() * TAU, hop: 0, food: 0, joy: 0, cool: 0, puff: 0, held: false, ox: 0, oy: 0, v: 420 + Math.random() * 480, tag: '', tagT: 0, hue: 'milk', soak: 0, c: HUE.milk[0].slice(), goal: null, wed: 0 };
    if (kind === 'heart') { k.hue = 'berry'; k.c = HUE.berry[0].slice(); k.soak = -4; } // ハートは、はじめからもも色
    list.push(k); return k;
  }
  /* 結婚した2匹の子。両親の絵を点ごとにまぜるので、形も歌も半分ずつ似る */
  function child(a, b) {
    if (list.length >= MAX) return null; if (Math.random() < .5) { const t = a; a = b; b = t; }
    const pa = resample(a.p, lengthOf(a.p), 32), pb = resample(b.p, lengthOf(b.p), 32), n = Math.min(pa.length, pb.length), gap = q => { let s = 0; for (let i = 0; i < n; i++) s += Math.hypot(pa[i][0] - q[i][0], pa[i][1] - q[i][1]); return s; };
    let best = pb, bd = 1e9; for (const q of [pb, pb.slice().reverse()]) for (let s = 0; s < (solid(b) ? n : 1); s += 4) { const r = q.slice(s).concat(q.slice(0, s)), d = gap(r); if (d < bd) { bd = d; best = r; } } // いちばん自然に重なる向き
    const mix = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, mx = 0, my = 0;
    for (let i = 0; i < n; i++) { const q = [(pa[i][0] + best[i][0]) / 2, (pa[i][1] + best[i][1]) / 2]; mix.push(q); mx += q[0] / n; my += q[1] / n; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const k = make(mix.map(q => [q[0] - mx, q[1] - my]), b.kind, (a.x + b.x) / 2, (a.y + b.y) / 2 + .05, .1, clamp(.2 / Math.max(.05, x1 - x0, y1 - y0), .4, 2.2)), nm = a.name.slice(0, 2) + KIND[b.kind][0];
    if (!list.some(q => q !== k && q.name === nm)) k.name = nm; k.hue = b.hue !== 'milk' ? b.hue : a.hue; k.c = HUE[k.hue][0].slice(); k.par = a.name + 'と' + b.name; return hello(k);
  }
  /* 満員のとき、1匹が旅に出て席をあける。だまって消えないように、あいさつして ふちのほうへ飛んでいく。
     力士・子ども・だれかを乗せている雲は、なるべく残す */
  const leaving = [];
  function room() {
    if (list.length < MAX) return; const free = k => !k.held && !k.bout && !k.wed;
    const k = list.find(q => free(q) && !q.wins && !q.par && !CW.town.rider(q)) || list.find(free) || list[0]; list.splice(list.indexOf(k), 1);
    k.held = false; k.goal = null; k.read = 99; k.sing = 0; k.hop = 1; k.joy = 9; k.tag = pick(['よその空へ いってきます', 'ちょっと 旅に出ます', 'また どこかの空で']); k.tagT = 2.2; k.out = Math.atan2(k.y - .5, k.x - .5); leaving.push(k);
  }
  function leave(dt) {
    for (let i = leaving.length - 1; i >= 0; i--) { const k = leaving[i]; k.t += dt; k.tagT -= dt; k.hop = Math.max(0, k.hop - dt * .8); k.x += Math.cos(k.out) * dt * .16; k.y += Math.sin(k.out) * dt * .16; k.g -= dt * .42; if (k.g < .1) leaving.splice(i, 1); }
  }
  // 指をはなしたとき。絵が小さすぎるときは null(ただのミルク)
  function end() {
    const p = path; path = null; if (!p || p.length < 5) return null;
    const len = lengthOf(p); let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const size = Math.max(x1 - x0, y1 - y0); if (len < .2 || size < .09) return null;
    const pts = resample(p, len, Math.round(clamp(len / .028, 14, 64))), kind = kindOf(pts, len, size);
    let mx = 0, my = 0; for (const q of pts) { mx += q[0]; my += q[1]; } mx /= pts.length; my /= pts.length;
    for (let i = 0; i < pts.length; i += 3) F.fade(pts[i][0], pts[i][1], .06, .3);
    room();
    let far = size; if (kind === 'nyoro' || kind === 'giza') for (const a of pts) for (const b of pts) far = Math.max(far, Math.hypot(a[0] - b[0], a[1] - b[1])); // 細長い雲は、ななめの長さではかる。縦横の大きさだけだと、ななめにかいた雲が1.4倍長くなり、家にとどく
    const k = make(pts.map(q => [q[0] - mx, q[1] - my]), kind, mx, my, 1, clamp((kind === 'nyoro' ? .225 : kind === 'giza' ? .21 : .25) / far, .3, 1.15)); /* 細長い雲は、はしが家やとなりの雲にかかりやすいので、短めにおさめる。顔と太さは変わらない */
    return hello(k);
  }
  function hello(k) { k.hop = 1; k.read = -5; k.tag = k.name; k.tagT = 3.2; k.title = KIND[k.kind][1]; return k; } // 名のって、自分の歌を歌う
  function spawn(kind, x, y) { return hello(make(sample(kind).map(q => q.slice()), kind, x, y, 1, kind === 'nyoro' || kind === 'giza' ? .58 : .85)); } // お手本の形で生まれる
  /* 道具が雲に当たったとき。ふーっで飛ばされ、お湯でふくらむ。ふくらみきったら、その雲を返す */
  function feel(tool, x, y, dt) {
    for (const k of list) {
      if (k.bout || k.held) continue; const h = face(k), d = Math.min(Math.hypot(k.x - x, k.y - y), Math.hypot(h[0] - x, h[1] - y)); if (d > .14) continue;
      if (tool === 'blow') { k.vx += clamp((k.x - x) * 9, -1, 1) * dt * 3; k.vy -= dt * 3.2; k.r += dt * 8; if (k.tagT <= 0) { k.tag = pick(['ひゃ〜', 'とぶ とぶ〜', 'すずしい〜']); k.tagT = 1.3; k.joy = Math.max(k.joy, .9); } }
      else if (tool === 'hot') {
        k.puff += dt * .75; if (k.tagT <= 0) { k.tag = k.puff > .5 ? 'ぱんぱん…!' : 'ほか ほか'; k.tagT = .9; }
        if (k.puff >= 1) { k.puff = 0; k.hop = 1; k.joy = 1.4; k.tag = 'ぷしゅー!'; k.tagT = 2; return k; }
      }
    }
    return null;
  }
  function call(x, y) { // 呼ばれたほうへ、みんなで寄っていく
    let near = null, nd = 9; for (const k of list) { const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy) + .001; if (d < nd) { nd = d; near = k; } k.dir = Math.atan2(dy, dx); k.vx += dx / d * .3; k.vy += dy / d * .3; }
    if (near && near.tagT <= 0) { near.tag = loc(pick(['なに なに?', 'よんだ?', 'ミルクだ!'])); near.tagT = 1.5; near.hop = Math.max(near.hop, .6); }
  }

  /* ---- おしゃべり:2匹いれば話しかけて、返事がかえる。1匹なら、ひとりごと ---- */
  const SOLO = ['だれか かいて くれないかな', 'ひとりだと 空が広い', 'おともだち ほしいな', 'もう1匹 いたら たのしい'];
  const CHAT = [['どこから 来たの?', '指のさきから'], ['空って ひろいね', 'カップ 1杯ぶん'], ['きみ、いい形だね', 'ひと筆だからね'], ['にがくない?', 'もう なれた'], ['ちょっと 太った?', '砂糖のせい'], ['飲まれたら どうなる?', 'つぎの空で 会おう'], ['あの指、見た?', 'でかかった'], ['すもう とる?', 'きょうは いいや'], ['下の人たち ちいさいね', '手 ふってみる?'], ['いま なんじ?', '雲に 聞かないで'], ['名前、だれが つけた?', '生まれたら あった'], ['カップの外って なに?', 'もっと 大きい机'], ['きみ、どこまでが きみ?', 'ふちは だいたい'], ['いま まばたき した?', '見てたの?']];
  const CHAT_B = [['これ、なにに見える?', '明日'], ['空、どこ行った?', '巨人の おなか'], ['底って かたいね', 'せとものだもの'], ['つぎは なに味?', 'あまいのがいい']];
  /* いまの空の話。上から順に、あてはまったものを話す */
  const CHAT_W = [
    [s => s.rain > .15, [['この雨、だれの?', 'たぶん きみ'], ['ぬれないの?', '雲だもの'], ['下、みんな傘だ', 'ごめんねー!'], ['ちょっと やせた?', '降ったからね']]],
    [s => s.snow > .15, [['雪、食べてみた?', '砂糖だった'], ['さむくない?', 'もこもこ だから'], ['ぼくと雪、どっちが白い?', 'ひきわけ']]],
    [s => s.heat < -.2, [['氷って、かたい雲?', 'ちがうと思う'], ['くっついて いい?', 'どうぞ どうぞ']]],
    [s => s.heat > .35, [['あつくて のびる', 'おもちみたい'], ['湯気って しんせき?', 'とおい しんせき']]],
    [s => s.wind > .12, [['前がみ、変じゃない?', 'もともと ない'], ['どこまで 流される?', '1周して ここ']]],
    [s => s.suns > 0, [['太陽、すっぱい におい', 'なめちゃ だめ'], ['日やけした かも', 'こんがり 雲']]],
    [s => s.soda > .12, [['足が しゅわしゅわする', '足、あったの?'], ['げっぷ していい?', '小さくね']]],
    [s => s.berry > .12, [['夕やけ、おいしそう', 'さっき 食べた'], ['顔、赤いよ', '夕やけのせい']]],
    [s => s.dust > .1, [['はっ… はっ…', 'がまんして!'], ['いい におい', 'パン屋さん 近い?']]],
    /* 静かな空のときだけ、たまに季節の話。12月1〜25日は木のあかり、そのほかの冬(12〜2月)は寒さのこと */
    [() => { const d = new Date(); return d.getMonth() === 11 && d.getDate() < 26 && Math.random() < .4; }, [['木が ぴかぴかだ', '星まで のってる'], ['ほしいもの ある?', '角砂糖 1個'], ['そり、通るかな', '道 あけておこう']]],
    [() => [11, 0, 1].indexOf(new Date().getMonth()) >= 0 && Math.random() < .25, [['外は 寒いらしい', 'ここは いい湯かげん'], ['湯気の むこう、見える?', 'まどが くもってる']]]
  ];
  let chatT = 6, reply = null;
  function tell(k, s) { k.tag = k.chat = loc(s); k.tagT = 2.4; k.hop = Math.max(k.hop, .5); } // chat: いま言っているおしゃべり。まつりが始まったら、これだけを引っこめる
  function chat(dt, st) {
    if (st.fest > 0) { // 雷まつりの間は、おしゃべりを休む。さわられたときの返事や、名のりは残す
      reply = null; chatT = Math.max(chatT, 3); for (const k of list) if (k.chat && k.tag === k.chat) { k.tagT = 0; k.chat = ''; } return;
    }
    if (reply && (st.bottom ? st.hush : st.carry)) reply = null; // 底では、シミや住人が話しはじめたら、返事はやめる。遊んでいる間は、住人を運ぶ手本(carry)が始まったらやめる(話しかけた札はもう消えていて、返事だけが手本に重なる)
    if (reply && (reply.t -= dt) <= 0) { if (st.bottom) for (const k of list) k.tagT = 0; if (list.indexOf(reply.k) >= 0 && !reply.k.held && !st.bout && !st.party && st.choir <= 0) tell(reply.k, reply.s); reply = null; }
    chatT -= dt; if (chatT > 0) return;
    if (st.hush) { chatT = .6; return; } // お知らせや住人の話がおわるまで待つ
    chatT = 6 + Math.random() * 5;
    if (!list.length || st.choir > 0 || st.bout || st.party || st.night > .15) return;
    const k = pick(list), l = list.filter(o => o !== k && !o.held); if (k.held || k.tagT > 0) return;
    const now = !st.bottom && Math.random() < .65 && CHAT_W.find(w => w[0](st)); if (l.length) { const q = pick(st.bottom ? CHAT_B : now ? now[1] : CHAT); tell(k, q[0]); reply = { k: pick(l), s: q[1], t: 1.5 }; } else if (!st.bottom) tell(k, pick(SOLO));
  }

  /* ---- くらし ---- */
  const SOLID = { maru: 1, hoshi: 1, heart: 1, sankaku: 1, shikaku: 1 }, solid = k => !!SOLID[k.kind];
  function at(k, i) { // i番目の点の、水面での位置
    const q = k.p[i], z = k.s * k.g * (1 + Math.sin(T * 2.2 + k.ph) * .025) * (k.kind === 'nyoro' && !sitting(k) ? SHORT : 1), long = k.kind === 'nyoro' || k.kind === 'giza';
    const w = long ? Math.sin(T * 3.6 - i * .42 + k.ph) * .013 : Math.sin(T * 2 + i * .8 + k.ph) * .003, sq = k.hop > 0 ? Math.sin(k.hop * Math.PI * 3) * .16 * k.hop : 0;
    const x = q[0] * z * (1 - sq) + (k.cold ? Math.sin(T * 46 + k.ph) * .004 : 0), y = (q[1] * z + w) * (1 + sq), co = Math.cos(k.r), si = Math.sin(k.r);
    const lag = Math.hypot(q[0], q[1]) * z * .3; // まん中から遠いところほど、動きにおくれてついてくる(おもちの手ざわり)
    return [k.x + x * co - y * si - (k.jx || 0) * lag, k.y + x * si + y * co - (k.jy || 0) * lag - Math.abs(Math.sin(k.hop * Math.PI * 2)) * .035];
  }
  function jelly(k, dt) { // 動く速さを、ばねで追いかける。急に止まると行きすぎて、ぷるんとゆれもどる
    k.ju = (k.ju || 0) + ((clamp(k.vx, -1.5, 1.5) - (k.jx || 0)) * 150 - (k.ju || 0) * 8) * dt; k.jv = (k.jv || 0) + ((clamp(k.vy, -1.5, 1.5) - (k.jy || 0)) * 150 - (k.jv || 0) * 8) * dt;
    k.jx = clamp((k.jx || 0) + k.ju * dt, -2, 2); k.jy = clamp((k.jy || 0) + k.jv * dt, -2, 2);
  }
  const face = k => solid(k) || k.kind === 'moja' ? [k.x, k.y - Math.abs(Math.sin(k.hop * Math.PI * 2)) * .035] : at(k, 1);
  // faceOnly: 顔のあたりだけ(ミルクのときは、雲の上からでも次の絵をかき始められるように)
  function hit(x, y, faceOnly) {
    if (faceOnly) { for (let j = list.length - 1; j >= 0; j--) { const h = face(list[j]); if (Math.hypot(h[0] - x, h[1] - y) < .055) return list[j]; } return null; }
    for (let j = list.length - 1; j >= 0; j--) { const k = list[j]; if (solid(k) && Math.hypot(k.x - x, k.y - y) < .08 * k.g) return k; for (let i = 0; i < k.p.length; i += 2) { const q = at(k, i); if (Math.hypot(q[0] - x, q[1] - y) < Math.max(.042, thick(k, i) * k.g * .95)) return k; } }
    return null;
  }
  function grab(k, x, y) { k.held = true; k.ox = k.x - x; k.oy = k.y - y; k.vx = k.vy = 0; }
  function hold(k, x, y, dt) { const nx = x + k.ox, ny = y + k.oy, m = Math.min(1, dt * 12); k.vx += ((nx - k.x) / Math.max(.004, dt) - k.vx) * m; k.vy += ((ny - k.y) / Math.max(.004, dt) - k.vy) * m; k.x = nx; k.y = ny; }
  function drop(k) { k.held = false; k.loose = 1; k.vx = clamp(k.vx, -1, 1); k.vy = clamp(k.vy, -1, 1); }
  function poke(k, word) { if (seats < 1) { CW.town.pause(); seats = 1; } /* 文字がもう2つ出ているときは、住人の話をやめて、さわった雲の返事を出す */ k.hop = 1; k.joy = 1; k.tag = loc(word || (k.par && Math.random() < .5 ? k.par + 'の子です' : Math.random() < .4 ? k.name : pick(HI))); k.tagT = 2; }
  function scare() { for (const k of list) k.hop = 1; }
  /* のみほしたあと:雲はカップのふちの左右(すこし手前)に、内がわへ寄って腰かけ、底をのぞきこむ。
     1〜2匹なら大きく、ふえるほど小さく。住人は、雲の席をあけて並ぶ(aisle)。右、左、右…の順にすわる */
  const SEATS = [[.3], [.12, .64], [-.14, .3, .74]], BIG = [.93, .76, .62];
  const crowd = () => clamp(((list.length + 1) >> 1) - 1, 0, 2), bigS = () => BIG[crowd()];
  /* 雲の体の半径(大きさ1のとき)。かいた絵によってちがうので、雲ごとにはかる */
  const girth = k => k.wide || (k.wide = Math.max(...k.p.map(q => Math.hypot(q[0], q[1]))) * k.ts * (k.kind === 'nyoro' ? SHORT : 1) + (k.kind === 'nyoro' ? .07 : .038)), ROOM = [.115, .097, .08]; // ROOM: 席にすわったときの、体の半径の上限
  /* 細長い雲(にょろにょろ、ぎざぎざ)は、カップのふちにそって寝そべる。長さではなく太さで席におさまるので、顔が読める大きさのまま座れる
     lie: 絵の長い向き(th)と、長さ・太さの半分 / SPAN: 長さの半分の上限 / PAD: 線の太さの分 / RIM: 外がわのはしの上限 / rimR: カップの中心から体のまん中まで */
  const isLong = k => k.kind === 'nyoro' || k.kind === 'giza', SPAN = [.155, .1, .082], PAD = .06, RIM = .482;
  function lie(k) {
    if (k.lie) return k.lie; let a = 0, b = 0, m = 0, l = 0, w = 0; for (const q of k.p) { a += q[0] * q[0]; b += q[1] * q[1]; m += q[0] * q[1]; }
    const th = .5 * Math.atan2(2 * m, a - b), co = Math.cos(th), si = Math.sin(th); for (const q of k.p) { l = Math.max(l, Math.abs(q[0] * co + q[1] * si)); w = Math.max(w, Math.abs(q[1] * co - q[0] * si)); }
    return k.lie = { th, l: l * k.ts, w: w * k.ts };
  }
  const rimR = (q, g) => { const l = (q.l + PAD) * g; return Math.sqrt(Math.max(.04, RIM * RIM - l * l)) - (q.w + PAD) * g; };
  function snug(k) { // 席での大きさ。大きい絵ほど小さくして、シミとカップのふちの間におさめる
    if (!isLong(k)) return Math.min(bigS(), ROOM[crowd()] / girth(k));
    const q = lie(k); let g = Math.min(bigS(), SPAN[crowd()] / (q.l + PAD)); while (g > .5 && rimR(q, g) - (q.w + PAD) * g < .265) g -= .03; return g;
  }
  const seatA = (k, n) => { const l = SEATS[crowd()]; return l[n % l.length] + (isLong(k) && !crowd() ? .12 : 0); }; // 席の角度。寝そべる雲は、上の住人にとどかないように、少し手前へ
  function seat(i) { // [x, y, 体の向き]。雲の外がわのはしが、カップの内がわの線にふれる位置
    const k = list[i], a = seatA(k, i >> 1), g = snug(k), q = isLong(k) ? lie(k) : null, r = q ? rimR(q, g) : .488 - girth(k) * g; let turn = 0;
    if (q) { turn = (i % 2 ? Math.PI - a : a) + Math.PI / 2 - q.th; if (k.p[1][0] * Math.sin(turn) + k.p[1][1] * Math.cos(turn) > 0) turn += Math.PI; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); } // 顔のあるはしを上にする
    return [.5 + (i % 2 ? -1 : 1) * Math.cos(a) * r, .5 + Math.sin(a) * r, turn];
  }
  function aisle(side) { // 真下から測って、どこまで席をあけるか(side: 0 右 / 1 左)
    const k = list[side]; if (!k) return 0; const a = Math.PI / 2 - seatA(k, 0); if (!isLong(k)) return a + .13 + .25 * bigS();
    const q = lie(k), g = snug(k); return a + .17 + Math.atan2((q.l + PAD) * g, rimR(q, g));
  }
  function perch() { settle(); low = true; list.forEach((k, i) => { const p = seat(i); k.x = p[0]; k.y = p[1]; k.r = p[2]; k.g = snug(k) * .5; k.tag = k.name; k.tagT = i < 2 ? 4.5 : 0; /* さいしょに一度だけ名札を出す。自分の雲だと分かるように */ k.read = 99; k.hop = .8; k.joy = 0; }); }
  function mum() { reply = null; notes.length = 0; for (const k of list) { k.tagT = 0; k.read = 99; } } // 名札と音符をしまって、だまる
  function settle() { low = false; path = null; reply = null; leaving.length = 0; chatT = 5; notes.length = 0; choirA = 0; list.forEach((k, i) => { const a = i / list.length * TAU; k.x = .5 + Math.cos(a) * .17; k.y = .5 + Math.sin(a) * .17; k.vx = k.vy = k.r = 0; k.held = false; k.goal = null; k.wed = 0; }); }

  /* 雲がふえるほど、1匹ずつを少し小さくして、水面にゆとりを残す(1匹、2匹、3匹、4匹から)。顔の大きさは、ほとんど変えない(drawOne の e) */
  const AIR = [1, 1, .76, .68, .62];
  /* 雲の輪かく(顔も、こぶも)が建物にかかったら、かかった分だけカップのまん中へもどす。homes: town.homes() の四角。
     両がわから押されて動けないときは、入る大きさまで少しちぢむ(k.fit。.72 まで) */
  function steer(k, homes, dt) {
    const up = Math.abs(Math.sin(k.hop * Math.PI * 2)) * .035, l = [[k.x, k.y, thick(k, k.p.length >> 1) * k.g + .017]]; let px = 0, py = 0, sum = 0; // up: はねている高さ。はねるたびに押されないように、入れない
    for (let i = 0; i < k.p.length; i += 2) { const q = at(k, i); l.push([q[0], q[1] + up, thick(k, i) * k.g + .017]); }
    for (const o of homes) {
      let over = 0; for (const q of l) over = Math.max(over, q[2] - Math.hypot(q[0] - clamp(q[0], o.x0, o.x1), q[1] - clamp(q[1], o.y0, o.y1)));
      if (over > 0) { sum += over; px += over * o.nx; py += over * o.ny; }
    }
    const fit = k.fit || 1, d = Math.hypot(px, py); if (!sum) { k.fit = Math.min(1, fit + dt * .02); return; }
    if (sum - d > .006) k.fit = Math.max(.72, fit - dt * .25); if (d < 1e-5) return;
    const m = Math.min(1, dt * 8), nx = px / d, ny = py / d, v = k.vx * nx + k.vy * ny; k.x += px * m; k.y += py * m; if (v < 0) { k.vx -= v * nx; k.vy -= v * ny; } // 建物へ向かう速さは消す
    if (Math.random() < dt) k.dir = Math.atan2(py, px);
  }

  /* 雲どうしの輪かく(こぶも)が近づきすぎたら、ゆっくり離す。中心の距離だけで見ると、細長い雲の頭がとなりの雲にくっついて、1つのかたまりに見える。
     つまんでいる雲、はなしたばかりの雲(loose。ぶつけて すもうにできるように)、立つ場所が決まっている雲(goal)は、動かさない */
  function spread(dt) {
    const free = k => !k.held && !k.goal && !k.bout && !(k.loose > 0), gap = list.length < 4 ? .03 : .012, m = Math.min(1, dt * 3) * .5;
    const rim = list.map(k => { const up = Math.abs(Math.sin(k.hop * Math.PI * 2)) * .035, l = []; for (let i = 0; i < k.p.length; i += 2) { const q = at(k, i); l.push([q[0], q[1] + up, thick(k, i) * k.g]); } return l; });
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j]; if (!free(a) || !free(b)) continue; let near = 9; for (const p of rim[i]) for (const q of rim[j]) near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1]) - p[2] - q[2]);
      if (near >= gap) continue; let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d < .001) { dx = d = .001; dy = 0; }
      const push = Math.min(.06, gap - near) * m; a.x += dx / d * push; a.y += dy / d * push; b.x -= dx / d * push; b.y -= dy / d * push;
    }
  }

  function update(dt, st, things) { // おきたことを返す(音とお知らせは main が出す)
    const homes = list.length && !st.bottom && !st.gulp && !st.bout && !(st.choir > 0) ? CW.town.homes() : [];
    T += dt; low = !!st.bottom; chat(dt, st); leave(dt); const ev = [], n = list.length; showy = n > 1 && !low && !st.party && !st.bout && !(st.choir > 0) && (st.arc > 0 || st.shower > 0 || st.weather === 'niji'); choirA += ((st.choir > 0 ? 1 : 0) - choirA) * Math.min(1, dt * 3);
    for (let i = notes.length - 1; i >= 0; i--) { notes[i].t += dt; if (notes[i].t > 1.2) notes.splice(i, 1); }
    /* 雲が2匹以上のとき、みんなのまん中が、水面のまん中に来るように、ゆっくり寄せる。片がわにかたまって、反対がわの水面があくのを防ぐ */
    let mid = null; if (n > 1 && homes.length && st.night <= .15 && !list.some(k => k.held || k.goal)) { mid = [-.5, -.5]; for (const k of list) { mid[0] += k.x / n; mid[1] += k.y / n; } }
    for (let j = 0; j < n; j++) {
      const k = list[j]; k.t += dt; jelly(k, dt); k.sing =Math.max(0, k.sing - dt); k.noted = Math.max(0, (k.noted || 0) - dt); // noted: 音符がまだ頭の上にある
      if (k.read < 8) { const a = Math.floor(k.read); k.read += dt / .15; const b = Math.floor(k.read); if (b > a && b >= 0 && b < 8) ev.push({ e: 'note', k, i: b }); } // 自分の絵をなぞりながら歌う
      k.tagT -= dt; k.cool = Math.max(0, k.cool - dt); k.joy = Math.max(0, k.joy - dt); k.hop = Math.max(0, k.hop - dt * 1.3); if (st.fest > 0 && k.hop <= 0 && (!j || list[0].hop >= 1)) k.hop = 1; /* 雷まつりでは、先頭の雲に合わせて、みんなで一緒にはねる。ばらばらにはねると、下の雲が上の雲にくっついて見える */
      k.s += (k.ts - k.s) * Math.min(1, dt * 1.6); k.puff = Math.max(0, k.puff - dt * .2); const air = k.bout ? 1 : AIR[Math.min(4, n)] * (k.fit || 1); k.g += ((st.bottom ? snug(k) : k.tg * air + k.puff * .6) - k.g) * Math.min(1, dt * 5);
      if (k.kind === 'guru') k.r += dt * (.7 + k.joy * 5); else k.r -= Math.sin(k.r - (st.bottom ? seat(j)[2] : 0)) * dt * (st.bottom ? 6 : 1.6);
      k.r += st.spinS * dt * 3;
      k.cold = st.heat < -.2 && !st.bottom; // 氷でひやすと、ふるえる
      if ((k.cold || st.spin > .3) && k.tagT <= 0 && !k.bout && !st.hush && !st.party && !(st.fest > 0) && st.choir <= 0 && Math.random() < dt * .16) { k.tag = pick(st.spin > .3 ? ['目が まわる〜', 'ぐる ぐる〜', 'とめて〜', 'もっと まわして!'] : ['ぶる ぶる', 'さむい…', '氷、だれ 入れたの', 'お湯 ください']); k.tagT = 1.6; }
      F.dyeAt(k.x, k.y, wet); let hue = '', hv = .36; for (const q in HUE) if (q !== 'milk' && wet[q] > hv) { hv = wet[q]; hue = q; }
      if (!hue && wet.milk > .8) hue = 'milk'; // ミルクをかけると白にもどる
      if (hue && hue !== k.hue) { k.soak += dt; if (k.soak > .45) { k.hue = hue; k.soak = -4; k.joy = 1; k.hop = Math.max(k.hop, .6); k.tag = HUE[hue][1]; k.tagT = 2; ev.push({ e: 'tint', k, n: HUE[hue][1] }); } } else k.soak = Math.min(0, k.soak + dt); // そまったあと少しは変わらない
      for (let i = 0; i < 3; i++) k.c[i] += (HUE[k.hue][0][i] - k.c[i]) * Math.min(1, dt * 3);
      let best = null, bd = .6; const h = face(k);
      for (const o of things) if (o.k === 'sugar' && o.wet && o.life > 0) { const d = Math.hypot(o.x - h[0], o.y - h[1]); if (d < bd) { bd = d; best = o; } }
      if (best && best.t > .8 && bd < .045 + best.r) { // ぱくっ
        best.life = 0; k.food++; k.joy = 1.3; k.hop = Math.max(k.hop, .6); k.tg = Math.min(1.5, k.tg + .13); k.tag = 'もぐもぐ'; k.tagT = 1.3; ev.push({ e: 'eat', k });
        if (k.food >= 3) {
          k.food = 0;
          if (list.length < MAX) { k.tg = .85; k.g = 1.3; const b = make(k.p.map(q => [-q[0], q[1]]), k.kind, k.x + .03, k.y, k.s, k.ts); b.hue = k.hue; b.c = k.c.slice(); b.g = .3; b.tg = .8; b.vx = .5; k.vx = -.5; b.hop = k.hop = 1; b.tag = b.name; b.tagT = 2.8; k.tag = 'ふえた!'; k.tagT = 2; ev.push({ e: 'split', k: b }); }
          else { k.tag = 'おなか いっぱい'; k.tagT = 2; }
        }
      }
      if (k.held || k.bout) continue; // すもう中の位置は sumo.js が決める
      k.dir += (Math.random() - .5) * dt * 5; const asleep = st.night > .15 && !best, sp = asleep ? .008 : best ? .24 : k.kind === 'giza' ? .075 : .045; let ax = Math.cos(k.dir) * sp, ay = Math.sin(k.dir) * sp;
      if (best) { ax = (best.x - h[0]) / bd * sp; ay = (best.y - h[1]) / bd * sp; } else if (mid) { ax -= mid[0] * .9; ay -= mid[1] * .9; }
      if (st.choir > 0) { // 合唱のあいだは、ならんで立つ
        const rows = n > 3 ? 2 : 1, per = Math.ceil(n / rows), row = (j / per) | 0, cnt = row < rows - 1 ? per : n - per * (rows - 1);
        ax = (.5 + (j % per - (cnt - 1) / 2) * .18 - k.x) * 1.8; ay = ((rows === 1 ? .5 : .41 + row * .18) - k.y) * 1.8;
      }
      if (k.goal) { ax = (k.goal[0] - k.x) * 2.2; ay = (k.goal[1] - k.y) * 2.2; } // 結婚式で立つ場所
      if (st.bottom) { const p = seat(j); ax = (p[0] - k.x) * 2.4; ay = (p[1] - k.y) * 2.4; if (k.hop <= 0 && Math.random() < dt * .25) k.hop = .6; }
      if (st.bout || st.gulp) { const ex = k.x - .5, ey = k.y - .5, e = Math.hypot(ex, ey) + .001, f = (.36 - e) * (st.gulp ? 6 : 2.2); ax = ex / e * f; ay = ey / e * f; if (k.hop <= 0 && Math.random() < dt * (st.gulp ? 3 : st.bout ? 1.5 : .3)) k.hop = .7; } // 土俵のまわりで見物。のまれるときは、ふちへにげる
      const m = Math.min(1, dt * 2.4), s = F.sample(clamp(k.x, .05, .95), clamp(k.y, .05, .95)); k.vx += (ax + s.u * .7 - k.vx) * m; k.vy += (ay + s.v * .7 - k.vy) * m;
      for (const o of list) if (o !== k) { const dx = k.x - o.x, dy = k.y - o.y, d = Math.hypot(dx, dy) + .001; if (d < .17) { k.vx += dx / d * dt * .35; k.vy += dy / d * dt * .35; }
        if (!st.bottom && !k.goal && !o.goal && !o.held && !(st.choir > 0) && !st.bout && !st.gulp) { const few = n < 4, wide = clamp((girth(k) * k.g + girth(o) * o.g) * (few ? 1.02 : .88), .17, .29); if (d < wide) { const f = (wide - d) / wide * (few ? 1.4 : .9) * dt; k.vx += dx / d * f; k.vy += dy / d * f; } } } // 体の大きさに合わせて間をあける。2匹がくっつくと、名札も顔も読みにくい
      k.x += k.vx * dt; k.y += k.vy * dt;
      const dx = k.x - .5, dy = k.y - .5, d = Math.hypot(dx, dy), wide = girth(k) * k.tg * air, lim = st.bottom ? .8 : st.bout || st.gulp ? .37 : k.goal ? .33 : st.choir > 0 ? .27 : n > 3 ? (isLong(k) ? .175 : .21) : n > 1 ? clamp((isLong(k) ? .265 : .345) - wide, .08, .15) : clamp(.265 - wide, .04, .13); /* 少ないうちは、まん中寄りにいる。大きい雲や長い雲ほど、まん中へ寄せる(wide: 体の半径。お湯でふくらんだ分は入れない)。まわりの町をかくさない。合唱では、横1列にならべる広さにする */ if (d > lim) { const f = (d - lim) / d * Math.min(1, dt * 4); k.x -= dx * f; k.y -= dy * f; k.dir = Math.atan2(-dy, -dx) + (Math.random() - .5); }
      if (homes.length && !k.goal) steer(k, homes, dt);
    }
    for (const k of list) k.loose = Math.max(0, (k.loose || 0) - dt);
    if (homes.length && list.length > 1) spread(dt);
    return ev;
  }

  /* ---- 描く ---- */
  const sx = x => CX + (x - .5) * 2 * R, sy = y => CY + (y - .5) * 2 * R;
  function trace(p, dx, dy, close) { // なめらかな線
    C.beginPath(); C.moveTo(p[0][0] + dx, p[0][1] + dy);
    for (let i = 1; i < p.length - 1; i++) C.quadraticCurveTo(p[i][0] + dx, p[i][1] + dy, (p[i][0] + p[i + 1][0]) / 2 + dx, (p[i][1] + p[i + 1][1]) / 2 + dy);
    const e = p[p.length - 1]; C.lineTo(e[0] + dx, e[1] + dy); if (close) C.closePath();
  }
  /* にょろにょろ雲のこぶ。[点の番号(小数), 横へのずれ(線の太さの何倍か), 丸の半径(同じ), 線の向きへのずれ(同じ)]。
     大きな丸い頭に、短いしっぽ。長い胴に丸を積んだ形にすると、芋虫や骨に見える。両はしを同じ大きさにしても、骨やマシュマロに見える。
     しっぽは、まん中の線にそって小さい間かくで丸をならべ、根もとの左右にだけ、ひかえめなこぶを付ける。
     雲ごとに一度だけ決めるので、ゆれてもこぶは動かない */
  function bumps(k) { // big: 結果画面の、短くて太い姿。大きい丸を1列にならべると、いも虫や雪だるまに見える
    const big = low && k.read !== undefined, key = big ? 'lumpB' : 'lump'; if (k[key]) return k[key]; const e = k.p.length - 1, far = [0]; for (let i = 1; i <= e; i++) far.push(far[i - 1] + Math.hypot(k.p[i][0] - k.p[i - 1][0], k.p[i][1] - k.p[i - 1][1]));
    if (big) { // 小さい丸を左右の両がわにならべ、はしにも2つずつ付ける。となりの丸い雲と同じ、もくもくの輪かくになる。まん中ほど太い。4つめの数は、線の向きへのずれ(線の太さの何倍か)
      const at = t => { const to = far[e] * t; let n = 0; while (n < e - 1 && far[n + 1] < to) n++; return n + clamp((to - far[n]) / Math.max(1e-6, far[n + 1] - far[n]), 0, 1); }, m = Math.round(clamp(far[e] * (k.ts || k.s || 1) / .062, 2, 30)), l = [];
      for (const s of [-1, 1]) {
        for (let j = 0; j <= m; j++) { const t = clamp((j + (s > 0 ? .5 : 0)) / m, 0, 1); l.push([at(t), s * (.6 + Math.sin(t * Math.PI) * .12), [.5, .57, .48, .54][(j + (s > 0 ? 1 : 0)) % 4], 0]); }
        l.push([0, s * .34, .52, -.5], [e, s * .34, .52, .5]);
      }
      return k[key] = l;
    }
    const L = Math.max(.05, far[e] * (k.ts || k.s || 1) * SHORT), idx = t => { const to = far[e] * t; let n = 0; while (n < e - 1 && far[n + 1] < to) n++; return n + clamp((to - far[n]) / Math.max(1e-6, far[n + 1] - far[n]), 0, 1); }, fat = t => 1.08 - .58 * t, out = []; // L: できあがりの長さ / fat: 頭から t(0〜1)の所の、しっぽの太さ
    const m = Math.round(clamp(L / .017, 6, 80)); for (let j = 0; j <= m; j++) out.push([idx(j / m), 0, fat(j / m) * 1.1, 0]);
    /* しっぽは、なめらかに細くなる1本。こぶは、頭につながる根もと(t が .5 まで)にだけ、ひかえめに付ける。
       先まで小さいこぶをつらねると、雲ではなく、つぶの列に見える。先のはしがふくらむと、骨に見える */
    for (let d = .06, n = 0; d < L * .5 && n < 20; n++) { const z = fat(d / L); out.push([idx(d / L), (n % 2 ? -.45 : .45) * z, z * .8, 0]); d += .055; }
    /* 頭:顔(face は1番の点)をまん中にした、大きな丸ひとつ。まわりに同じくらいのこぶを8つならべる。しっぽまで入れた長さが、まる雲の直径くらいになる */
    for (let j = 0; j < 8; j++) { const q = j / 8 * TAU; out.push([1, Math.sin(q) * 1.1, [.66, .72, .62, .7][j % 4], Math.cos(q) * 1.1]); } out.push([1, 0, 1.45, 0]);
    return k[key] = out;
  }
  function drawOne(k, st, lx, ly) {
    const p = k.p.map((_, i) => { const q = at(k, i); return [sx(q[0]), sy(q[1])]; }), fill = solid(k), w = R * .1 * k.g * (k.kind === 'moja' || k.kind === 'guru' ? .72 : 1) * Math.min(1, .5 + k.t * 1.4) * (low && k.read !== undefined && isLong(k) ? 1.42 : 1); // 結果画面の細長い雲は、短くなる分ふっくらさせる。となりの丸い雲と、同じ仲間に見えるように
    const q = k.c || HUE.milk[0], dimm = st.rain > .15 ? [.86, .88, .92] : st.night > .15 ? [.88, .88, .98] : [1, 1, 1], col = 'rgb(' + q.map((x, i) => Math.round(clamp(x * dimm[i], 0, 255))).join(',') + ')';
    C.lineCap = C.lineJoin = 'round';
    const lumps = k.kind === 'nyoro' ? bumps(k) : null, puffs = (dy, c, m) => { C.fillStyle = c; C.beginPath();
      if (lumps) for (const [i, o, z, v] of lumps) { const n = Math.min(p.length - 2, i | 0), f = i - n, a = p[n], b = p[n + 1], nx = b[0] - a[0], ny = b[1] - a[1], l = Math.hypot(nx, ny) || 1, x = a[0] + nx * f + (nx * v - ny * o) / l * w, y = a[1] + ny * f + (ny * v + nx * o) / l * w + dy, r = w * m * (z + Math.sin(i * 1.9 + T * 1.6 + k.ph) * .05); C.moveTo(x + r, y); C.arc(x, y, r, 0, TAU); }
      else for (let i = 0; i < p.length; i += 3) { const r = w * m * (.62 + Math.sin(i * 1.9 + T * 1.6 + k.ph) * .1); C.moveTo(p[i][0] + r, p[i][1] + dy); C.arc(p[i][0], p[i][1] + dy, r, 0, TAU); } C.fill(); };
    if (lumps) puffs(R * .04, 'rgba(52,34,48,.36)', 1.1); /* こぶの形のまま、水面に影を落とす */ else { trace(p, R * .012, R * .035, fill); C.strokeStyle = C.fillStyle = 'rgba(52,34,48,.36)'; C.lineWidth = w * 1.12; C.stroke(); if (fill) C.fill(); }
    puffs(R * .022, 'rgba(158,160,192,.9)', 1.04); // 下がわの影。雲をふっくら見せる
    const big = low && k.read !== undefined; // 結果画面の姿か。空のにょろにょろ雲は、しっぽへ細くなるので、同じ太さの線(胴)は引かない
    if (lumps) { C.strokeStyle = C.fillStyle = 'rgb(158,160,192)'; if (big) { trace(p, 0, R * .022, false); C.lineWidth = w * 1.4; C.stroke(); } const q = face(k); C.beginPath(); C.arc(sx(q[0]), sy(q[1]) + R * .022, Math.max(w * .86, k.read === undefined || k.out !== undefined ? 0 : low ? R * .098 : R * .081), 0, TAU); C.fill(); } // 胴と頭の下にも、同じ影。顔の丸(e の1.75倍)のほうが大きいときは、それに合わせる
    if (!lumps || big) { trace(p, 0, 0, fill); C.strokeStyle = C.fillStyle = col; C.lineWidth = lumps ? w * 1.4 : w; C.stroke(); if (fill) C.fill(); } puffs(0, col, 1);
    // 顔
    const h = face(k), x = sx(h[0]), y = sy(h[1]), e = (lumps && !big ? 1.08 : 1) /* 空のにょろにょろ雲の顔は、まる雲とほぼ同じ大きさ */ * (low && k.read !== undefined ? R * Math.max(isLong(k) ? .056 : .05, .055 * Math.sqrt(k.g)) : R * .042 * (k.read !== undefined && k.out === undefined ? Math.max(.92, Math.sqrt(k.g)) : Math.sqrt(k.g))) /* 空では、体が小さくなっても顔は小さくしない(旅立つ雲をのぞく)。結果画面はカップが小さいので、顔だけ大きめ。小さい雲でも、読める大きさ(.05)より小さくしない。図鑑や個展の絵(read なし)はそのまま */, sleepy = st.night > .15 && !k.held && k.hop <= 0 && k.joy <= 0, blink = Math.sin(T * 1.1 + k.ph) > .985;
    if (!fill) { C.fillStyle = col; C.beginPath(); C.arc(x, y, e * 1.75, 0, TAU); C.fill(); }
    if (k.kind === 'sankaku') { let by = y; for (const q of p) by = Math.max(by, q[1]); C.fillStyle = '#26352a'; C.fillRect(x - e * 1.7, y + e * 1.2, e * 3.4, Math.max(e, by + w * .42 - y - e * 1.2)); C.fillStyle = 'rgba(255,255,255,.14)'; C.fillRect(x - e * 1.3, y + e * 1.35, e * .3, Math.max(e * .5, by - y - e * 1.2)); } // のり
    if (k.kind === 'shikaku') { // 画面と、アンテナ
      let ty = y; for (const q of p) ty = Math.min(ty, q[1]); C.save(); C.translate(x, y); C.scale(.86, .8); C.translate(-x, -y); trace(p, 0, 0, true); C.fillStyle = st.night > .15 ? '#ffe9a8' : '#cdeaf4'; C.fill(); C.restore();
      C.strokeStyle = '#4a3c52'; C.lineWidth = Math.max(1.5, e * .2); C.beginPath(); C.moveTo(x - e * 1.1, ty - w * .4 - e * 1.5); C.lineTo(x, ty - w * .35); C.lineTo(x + e * 1.1, ty - w * .4 - e * 1.5); C.stroke(); C.fillStyle = '#e8503c'; for (const m of [-1, 1]) { C.beginPath(); C.arc(x + m * e * 1.1, ty - w * .4 - e * 1.5, e * .28, 0, TAU); C.fill(); }
    }
    C.fillStyle = '#f7a9a6'; for (const m of [-1, 1]) { C.beginPath(); C.ellipse(x + m * e * 1.15, y + e * .5, e * .32, e * .2, 0, 0, TAU); C.fill(); }
    C.strokeStyle = C.fillStyle = '#33222a'; C.lineWidth = Math.max(1.2, e * .19); let ex = lx - x, ey = ly - y; const l = Math.hypot(ex, ey) + 1; ex = ex / l * e * .16; ey = ey / l * e * .16;
    for (const m of [-1, 1]) {
      C.beginPath(); const a = x + m * e * .62;
      if (st.spin > .3 && !k.held && !k.bout) { for (let i = 0; i <= 16; i++) { const q = i * .72 + T * 7, z = e * (.05 + i * .02); C.lineTo(a + Math.cos(q) * z, y + Math.sin(q) * z); } C.lineWidth = Math.max(1, e * .12); C.stroke(); C.lineWidth = Math.max(1.2, e * .19); } // 嵐の中では、目がまわる
      else if (k.joy > 0) { C.arc(a, y + e * .1, e * .26, Math.PI, 0); C.stroke(); }
      else if (sleepy || blink) { C.arc(a, y - e * .1, e * .24, .2, Math.PI - .2); C.stroke(); }
      else { C.ellipse(a + ex, y + ey, e * (k.held ? .27 : .2), e * (k.held ? .34 : .28), 0, 0, TAU); C.fill(); C.fillStyle = '#fff'; C.beginPath(); C.arc(a + ex + e * .07, y + ey - e * .1, e * .08, 0, TAU); C.fill(); C.fillStyle = '#33222a'; }
    }
    C.beginPath(); if (k.sing > 0) { C.ellipse(x, y + e * .68, e * .26, e * (.12 + k.sing * 1.1), 0, 0, TAU); C.fill(); } else if (k.held || k.hop > .3 || k.food && k.joy > 0) { C.ellipse(x, y + e * .62, e * .2, e * (.08 + Math.abs(Math.sin(T * 13)) * .2), 0, 0, TAU); C.fill(); } else { C.arc(x, y + e * .36, e * .24, .25, Math.PI - .25); C.stroke(); }
    if (k.mage) { // まげ。横綱は金のひも
      let ty = y - (lumps && !big ? Math.max(e * 1.55, w * 1.6) : e * 1.55); /* 大きな丸い頭では、てっぺんにのせる */ if (fill || k.kind === 'moja') { ty = y; for (const q of p) if (Math.abs(q[0] - x) < e * 2) ty = Math.min(ty, q[1]); ty -= w * .5; }
      C.fillStyle = '#2a1a20'; C.beginPath(); C.ellipse(x, ty, e * .95, e * .4, 0, 0, TAU); C.fill(); C.beginPath(); C.ellipse(x + e * .1, ty - e * .55, e * .34, e * .58, .35, 0, TAU); C.fill();
      C.fillStyle = k.wins >= 4 ? '#ffc928' : '#e8503c'; C.fillRect(x - e * .36, ty - e * .4, e * .72, e * .22);
    }
    if (k.wed === 1) { // ちょうネクタイ
      const by = y + e * 1.5; C.fillStyle = '#d23c26'; C.strokeStyle = '#2a1a14'; C.lineWidth = Math.max(1, e * .12); C.lineJoin = 'round'; for (const m of [-1, 1]) { C.beginPath(); C.moveTo(x, by); C.lineTo(x + m * e, by - e * .5); C.lineTo(x + m * e, by + e * .5); C.closePath(); C.fill(); C.stroke(); } C.beginPath(); C.arc(x, by, e * .24, 0, TAU); C.fill(); C.stroke();
    } else if (k.wed === 2) { // ベールと花
      C.fillStyle = 'rgba(255,255,255,.6)'; C.strokeStyle = 'rgba(190,170,200,.8)'; C.lineWidth = Math.max(1, e * .1); C.beginPath(); C.moveTo(x - e * 2.3, y + e * 1.5); C.quadraticCurveTo(x - e * 1.9, y - e * 2.1, x, y - e * 2.1); C.quadraticCurveTo(x + e * 1.9, y - e * 2.1, x + e * 2.3, y + e * 1.5); C.quadraticCurveTo(x + e * 1.4, y - e * .9, x, y - e * .95); C.quadraticCurveTo(x - e * 1.4, y - e * .9, x - e * 2.3, y + e * 1.5); C.fill(); C.stroke();
      for (const m of [-1, 0, 1]) { const fx = x + m * e * .85, fy = y - e * (1.75 - Math.abs(m) * .3); C.fillStyle = m ? '#ff9db0' : '#ffffff'; C.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; C.moveTo(fx + Math.cos(a) * e * .25 + e * .22, fy + Math.sin(a) * e * .25); C.arc(fx + Math.cos(a) * e * .25, fy + Math.sin(a) * e * .25, e * .22, 0, TAU); } C.fill(); C.fillStyle = '#ffd24a'; C.beginPath(); C.arc(fx, fy, e * .16, 0, TAU); C.fill(); }
    }
    if (st.heat > .35) { const d = (T * .8 + k.ph) % 1; C.globalAlpha = 1 - d; C.fillStyle = '#6fc3e8'; C.beginPath(); C.arc(x + e * 1.7, y - e * .9 + d * e * 2, e * .24, 0, TAU); C.fill(); C.globalAlpha = 1; }
    if (sleepy) { C.font = '700 ' + Math.round(e * 1.3) + 'px sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle'; C.fillStyle = '#fff6d8'; for (let i = 0; i < 2; i++) { const d = (T * .4 + i * .5 + k.ph) % 1; C.globalAlpha = Math.sin(d * Math.PI); C.fillText('z', x + e * (1.3 + d * 1.2), y - e * (1.2 + d * 2.2)); } C.globalAlpha = 1; }
  }
  function lights(c, cx, cy, r) { // 町より奥に描く
    CX = cx; CY = cy; R = r; if (choirA > .02) { // 合唱の照明:空を暗くして、ひとりずつ照らす
      c.fillStyle = 'rgba(18,8,38,' + (choirA * .55).toFixed(3) + ')'; c.fillRect(cx - r, cy - r, r * 2, r * 2);
      for (const k of list) for (const z of [.38, .28]) { c.fillStyle = 'rgba(255,224,140,' + (choirA * (k.sing > 0 ? .22 : .09)).toFixed(3) + ')'; c.beginPath(); c.arc(sx(k.x), sy(k.y), R * z, 0, TAU); c.fill(); }
    }
  }
  function startMark(p) { // かきはじめの印。線がそこへ戻って、とじた形になるところでは、黄色く大きく光る(とじる条件は kindOf と同じ)
    const a = p[0], b = p[p.length - 1]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const size = Math.max(x1 - x0, y1 - y0), len = lengthOf(p); if (size < R * .18 || len < size * 1.4) return; const on = Math.hypot(a[0] - b[0], a[1] - b[1]) < size * .3 && len > size * 1.8, z = R * (on ? .055 + Math.sin(T * 14) * .008 : .03);
    if (on) { C.fillStyle = 'rgba(255,210,74,.35)'; C.beginPath(); C.arc(a[0], a[1], z * 1.9, 0, TAU); C.fill(); }
    C.fillStyle = on ? '#ffd24a' : '#fffdf6'; C.strokeStyle = '#7a3f0a'; C.lineWidth = Math.max(1.5, R * .011); C.beginPath(); C.arc(a[0], a[1], z, 0, TAU); C.fill(); C.stroke();
  }
  function draw(c, cx, cy, r, st, lx, ly) {
    C = c; CX = cx; CY = cy; R = r; c.save();
    if (path && path.length > 2) { // かいている途中の線
      const p = path.map(q => [sx(q[0]), sy(q[1])]); C.lineCap = C.lineJoin = 'round'; trace(p, 0, 0, false); C.strokeStyle = 'rgba(255,250,238,.5)'; C.lineWidth = R * .07; C.stroke(); C.strokeStyle = '#fffdf6'; C.lineWidth = R * .022; C.stroke();
      startMark(p);
    }
    for (const k of leaving) drawOne(k, st, lx, ly);
    for (const k of list) drawOne(k, st, lx, ly);
    for (const q of notes) { // おんぷ。ふちの近くでは低くのぼり、町や住人の顔に重ならない
      const top = .5 - Math.sqrt(Math.max(0, .0576 - (q.x - .5) * (q.x - .5))), rise = low ? .11 : clamp((q.y - top) * 2, .05, .34);
      const f = q.t / 1.2, z = R * .034 * (1 + (1 - f) * .3), x = sx(q.x) + Math.sin(q.t * 5 + q.x * 40) * z * .7, y = sy(q.y) - f * R * rise; c.globalAlpha = Math.min(1, (1 - f) * 2.5); c.lineCap = c.lineJoin = 'round';
      for (const [w, col] of [[z * 1, '#3a2030'], [z * .38, q.col]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, z * .8, z * .55, -.4, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + z * .8, y - z * .1); c.lineTo(x + z * .8, y - z * 2.5); c.quadraticCurveTo(x + z * 1, y - z * 1.7, x + z * 1.8, y - z * 1.5); c.stroke(); }
    }
    c.globalAlpha = 1; c.restore();
  }
  function star(k, x, roof, half) { // 歌の目印:小さな星が、雲の頭(名札が出ていれば名札)の上を、1音ずつはねて右へ進む。雲の輪郭には入らない
    const n = Math.min(7, k.read | 0); let j = n; while (j > 0 && k.song[j] < 0) j--;
    const z = Math.max(4.5, R * (.026 + k.sing * .05)), px = x + (Math.min(1, k.read / 7) * 2 - 1) * half, py = roof - z - 4 - Math.sin((k.read - n) * Math.PI) * R * (.02 + Math.max(0, k.song[j]) * .005);
    C.beginPath(); for (let i = 0; i < 10; i++) { const a = T * 1.6 + i / 10 * TAU, m = i % 2 ? z * .48 : z; C.lineTo(px + Math.cos(a) * m, py + Math.sin(a) * m); } C.closePath(); C.lineJoin = 'round'; C.fillStyle = '#ffd24a'; C.strokeStyle = '#7a3f0a'; C.lineWidth = 2; C.stroke(); C.fill();
  }
  /* 名札を (x, y) に出したとき、建物とほかの雲の顔をどれだけかくすか(札の広さを1とした割合。顔は重く数える) */
  let built = [];
  /* showy: 雲が2匹以上いて、虹か雲の雨が出ている間(update が決める)。水面が混み合うので、名札は話している雲の真上か真下にだけ出す。
     そこが家やほかの雲でふさがっていたら、札は出さない(出しはじめは SHY、出ている途中は SHY2 をこえたら) */
  let showy = false; const SHY = .7, SHY2 = 1.3;
  function veil(k, x, y, w, hh) {
    let s = 0; const over = (a0, a1, b0, b1) => Math.max(0, Math.min(x + w / 2, a1) - Math.max(x - w / 2, a0)) * Math.max(0, Math.min(y + hh, b1) - Math.max(y - hh, b0)) / (w * hh * 2);
    for (const o of built) s += over(sx(o.x0), sx(o.x1), sy(o.y0), sy(o.y1)) * 2.4; // 建物は、少しでもかくさない
    const reach = o => { const q = face(o), up = Math.abs(Math.sin(o.hop * Math.PI * 2)) * .07 * R; return Math.hypot(Math.max(0, Math.abs(sx(q[0]) - x) - w / 2), Math.max(0, Math.abs(sy(q[1]) + up - y) - hh)); }, own = reach(k); // reach: 札のふちから、顔のまん中までの長さ。はねている高さ(up)は入れない。入れると、はねるたびに札がとびうつる / own: 話し手まで
    s += clamp((own - R * .3) / (R * .4), 0, 1) * .5; // 話し手から遠い札は、だれの札か分かりにくい
    for (const o of list) if (o !== k) {
      const q = face(o), fx = sx(q[0]), fy = sy(q[1]), z = R * .1; s += over(fx - z, fx + z, fy - z, fy + z) * 2;
      s += clamp((own - reach(o) + R * .05) / (R * .25), 0, 1) * 1.8; // ほかの雲の顔のほうが近い場所は、その雲の札に見えるので、建物に少しかかるより強く避ける
    }
    return s;
  }
  function cut(s) { // 札を、ことばの切れ目で2行に分ける。せまい水面でも、建物にかからない所に入るように。切れ目がなければ null。「にじ でた!」くらい短い札も、雲と家の間がせまいときは2行にする
    if (s.length < 5) return null; let at = 0, bd = s.length * .3;
    for (let i = 2; i < s.length - 2; i++) if (/[、 」?!]/.test(s[i]) && !/[、 」?!]/.test(s[i + 1])) { const d = Math.abs(i + 1 - s.length / 2); if (d < bd) { bd = d; at = i + 1; } }
    return at ? [s.slice(0, at).trim(), s.slice(at).trim()] : null;
  }
  /* 名札の置き場所を、雲の上(u)・下(d)・左(l)・右(r)からえらぶ。建物・ほかの雲の顔と体・ふちの住人・ほかの札にかからない所ほどよい。
     fx, fy: 顔の位置 / top, bot: 上に出す札の下のはしと、下に出す札の上のはし / alts: 折り方の候補。
     いまの置き場所(k.tagK)は .22 だけひいきして、行ったり来たりしないようにする */
  function seek(k, fx, fy, top, bot, leap, alts, wide, base, LH, used, x0, x1) {
    const f = R * .09, way = fx > CX ? -1 : 1, mine = [], rest = []; let best = null;
    for (let i = 0; i < k.p.length; i += 2) { const q = at(k, i); mine.push([sx(q[0]), sy(q[1]) + leap, thick(k, i) * k.g * 2 * R]); } for (const o of list) if (o !== k) for (let i = 0; i < o.p.length; i += 2) { const q = at(o, i); rest.push([sx(q[0]), sy(q[1])]); }
    alts.forEach((l, n) => {
      const w = wide(l), hh = base + (l.length - 1) * LH / 2, m = Math.max(0, R * .78 - w / 2); let a = fx - f, b = fx + f; for (const q of mine) if (Math.abs(q[1] - fy) < hh + q[2] * .6) { a = Math.min(a, q[0] - q[2]); b = Math.max(b, q[0] + q[2]); } // a, b: 札の高さでの、体の左右のはし
      const go = (key, x, y, bias) => {
        x = clamp(x, CX - m, CX + m);
        for (const o of built) { // 家のはしに少しだけ(12px まで)かかる所は、家からはなれるほうへ横にずらす。わずかな重なりは点数が小さく、ほかの場所へ移るほどにはならないため
          if (y + hh <= sy(o.y0) || y - hh >= sy(o.y1)) continue; const l = sx(o.x1) - (x - w / 2), r = x + w / 2 - sx(o.x0);
          if (l > 0 && l < 12) { x += l + 2; break; } if (r > 0 && r < 12) { x -= r + 2; break; }
        }
        x = clamp(x, x0 + w / 2 + 4, x1 - w / 2 - 4); const cross = (u0, u1, v0, v1) => Math.max(0, Math.min(x + w / 2, u1) - Math.max(x - w / 2, u0)) * Math.max(0, Math.min(y + hh, v1) - Math.max(y - hh, v0)) / (w * hh * 2), share = q => q.length ? q.filter(p => Math.abs(p[0] - x) < w / 2 && Math.abs(p[1] - y) < hh).length / q.length : 0;
        const own = cross(fx - f, fx + f, fy - f, fy + f), out = Math.hypot(Math.abs(x - CX) + w / 2, Math.abs(y - CY) + hh) / R - .78; // out: ふちの住人のほうへ、はみ出した長さ
        let s = bias + n * .06 + veil(k, x, y, w, hh) + (own > 0 ? .3 + own * 3 : 0) + share(mine) * .5 + share(rest) * .9 + Math.max(0, out) * 5 - (key === k.tagK ? .22 : 0);
        /* 虹や雨の間、札のすぐ先に べつの雲がいる所(2匹の間にはさまる所)は、どちらの札か分からないので避ける。ほかに置けなければ、札は出ない(そのため、足す点は SHY より大きくしておく) */
        if (showy && rest.some(p => Math.hypot(Math.max(0, Math.abs(p[0] - x) - w / 2), Math.max(0, Math.abs(p[1] - y) - hh)) < R * .22)) s += SHY + .1;
        for (const u of used) s += cross(u.x - u.w / 2 - 2, u.x + u.w / 2 + 2, u.y - u.hh - 2, u.y + u.hh + 2) * 4; if (!best || s < best.s) best = { s, key, x, y, w, hh, l };
      };
      for (const s of showy ? [0, .1] : [0, .1, .2, .3]) { go('u' + s, fx + way * s * R, top - hh, s * .6); go('d' + s, fx + way * s * R, bot + hh, .1 + s * .6); }
      if (showy) return; // 虹や雨の間は、話している雲の真上か真下だけ
      for (const v of [0, .14, -.14]) { go('l' + v, a - 9 - w / 2, fy + v * R, .16 + Math.abs(v)); go('r' + v, b + 9 + w / 2, fy + v * R, .16 + Math.abs(v)); }
      /* 顔のすぐ横まで寄せた所。雲の体には少しかかるが、顔にはかからない。横の家にとどくときだけ選ばれるように、少し不利にしてある(near)。丸い雲では体をかくしすぎるので、もっと不利にする */
      const near = isLong(k) ? .2 : .38; for (const v of [0, .08, -.08]) { go('L' + v, fx - f - 2 - w / 2, fy + v * R, near + Math.abs(v)); go('R' + v, fx + f + 2 + w / 2, fy + v * R, near + Math.abs(v)); }
    });
    return best;
  }
  function tags(x0, x1) { // 名ふだと、歌の目印。底では、名ふだを雲の下に付ける(上は住人の場所)
    built = !low && list.some(k => k.tagT > 0) ? CW.town.homes() : [];
    const big = R > 210, base = big ? 14 : 11, LH = big ? 18 : 15, wide = l => Math.max(...l.map(s => C.measureText(s).width)) + 16; /* base: 1行の札の高さの半分 / LH: 行の高さ。カップが大きい画面(PC)では、字も札も大きくする */ C.font = '700 ' + (big ? 15 : 12) + 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif'; C.textAlign = 'center'; C.textBaseline = 'middle';
    const used = []; // もう出した名札。つぎの札は、これをよける
    for (const k of leaving.concat(list)) {
      let on = k.tagT > 0; const song = k.read >= 0 && k.read < 8; if (!on) k.tagK = k.tagO = k.tagL = k.tagBox = undefined; if (!on && !song) continue;
      const h = face(k), head = sy(edge(k, h, -1)) - R * (k.mage ? .075 : k.kind === 'shikaku' ? .05 : 0) * k.g; let x = sx(h[0]), roof = head, half = R * .11; // head: 雲の頭(まげ、アンテナ)の上
      if (on) {
        const fx = sx(h[0]), fy = sy(h[1]); let l = [k.tag], w = 0, hh = base, y = 0;
        if (!low && k.out === undefined) {
          /* 置き場所は seek がえらぶ。tagL: いまの札の文と折り方(出ている間は変えない) / tagK: いまの置き場所 / tagO: 顔から札までのずれ(置き場所が変わったら、すべって動く)。
             はねている高さ(leap)は入れずに決める。入れると、はねるたびに置き場所が変わる */
          const leap = Math.abs(Math.sin(k.hop * Math.PI * 2)) * .07 * R, same = k.tagL && k.tagL.s === k.tag; if (!same) k.tagK = k.tagO = undefined;
          const two = same ? null : cut(k.tag), q = seek(k, fx, fy + leap, Math.min(fy + leap - R * .16 + 3, head + leap - 1), sy(edge(k, h, 1)) + leap + 3, leap, same ? [k.tagL.l] : two ? [l, two] : [l], wide, base, LH, used, x0, x1);
          if (showy && q.s > (same ? SHY2 : SHY)) { k.tagT = 0; on = false; k.tagBox = undefined; }
          const ox = q.x - fx, oy = q.y - fy - leap; k.tagL = { s: k.tag, l: q.l }; k.tagK = q.key; k.tagO = k.tagO ? [k.tagO[0] + (ox - k.tagO[0]) * .18, k.tagO[1] + (oy - k.tagO[1]) * .18] : [ox, oy];
          l = q.l; w = q.w; hh = q.hh; x = clamp(fx + k.tagO[0], x0 + w / 2 + 4, x1 - w / 2 - 4); y = fy + k.tagO[1];
        } else { // 底と、旅に出る雲:底では雲の下、旅立ちでは雲の上
          w = wide(l); x = clamp(x, x0 + w / 2 + 4, x1 - w / 2 - 4); y = low ? sy(edge(k, h, 1)) + 3 : Math.min(fy - R * .16 - 8, head - 12);
          for (let n = 0; n < 5; n++) { const q = used.find(u => Math.abs(u.x - x) < (u.w + w) / 2 + 2 && Math.abs(u.y - y) < u.hh + hh + 1); if (!q) break; y = q.y + (low ? 1 : -1) * (q.hh + hh + 2); }
        }
        if (!on) { if (song) star(k, fx, roof, half); continue; } /* 札を出さないときも、歌の星は出す */
        used.push({ x, y, w, hh }); k.tagBox = low ? undefined : { x0: x - w / 2, x1: x + w / 2, y0: y - hh, y1: y + hh }; // tagBox: 住人の吹き出しがよける(main.js の faces)
        C.globalAlpha = clamp(k.tagT * 4, 0, 1); C.fillStyle = '#17408f'; C.fillRect(x - w / 2, y - hh, w, hh * 2);
        const up = y < fy, aside = Math.abs(fx - x) > w / 2 && Math.abs(fy - y) < hh + 6;
        if (!low) { // 小さなしっぽで、どの雲の札かを指す。横へずれた札でも、話し手のほうへかたむく。底では、札が雲の体にのっているので付けない
          C.beginPath(); if (aside) { const m = fx < x ? -1 : 1, by = clamp(fy, y - hh + 6, y + hh - 6), ex = x + m * (w / 2 - 1), tip = clamp(Math.abs(fx - x) - w / 2 - R * .08, 3, 8); /* 顔のすぐ横に寄せた札では、しっぽを短くして、ほおに刺さらないようにする */ C.moveTo(ex, by - 5); C.lineTo(ex, by + 5); C.lineTo(ex + m * tip, by + clamp(fy - by, -tip, tip)); }
          else { const bx = clamp(fx, x - w / 2 + 9, x + w / 2 - 9), m = up ? 1 : -1, tail = clamp(Math.abs(fy - y) - hh - R * .12, 7, 14); /* 札が離れているときは、しっぽを長くして話し手へ向ける */ C.moveTo(bx - 6, y + m * (hh - 1)); C.lineTo(bx + 6, y + m * (hh - 1)); C.lineTo(bx + clamp(fx - bx, -14, 14), y + m * (hh + tail)); } C.closePath(); C.fill();
        }
        C.fillStyle = '#fff'; l.forEach((s, i) => C.fillText(s, x, y + 1 + (i - (l.length - 1) / 2) * LH)); C.globalAlpha = 1; if (!low && up && !aside) { roof = y - hh; half = Math.max(half, w / 2 - 6); } else x = fx; // 札が上にないときは、歌の星は雲の頭の上
      }
      if (song) star(k, x, roof, half);
    }
    C.globalAlpha = 1;
  }
  /* ---- お手本のかたち(見本アニメと図鑑でつかう) ---- */
  const SAMPLE = {};
  function sample(kind) {
    if (SAMPLE[kind]) return SAMPLE[kind];
    const p = [], corner = l => { for (let i = 0; i < l.length - 1; i++) for (let k = 0; k < 6; k++) p.push([l[i][0] + (l[i + 1][0] - l[i][0]) * k / 6, l[i][1] + (l[i + 1][1] - l[i][1]) * k / 6]); p.push(l[l.length - 1]); };
    if (kind === 'maru') for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + i / 28 * TAU; p.push([Math.cos(a) * .14, Math.sin(a) * .12]); }
    else if (kind === 'nyoro') for (let i = 0; i <= 26; i++) { const t = i / 26; p.push([-.19 + t * .38, -Math.sin(t * TAU * 1.25) * .075]); }
    else if (kind === 'giza') corner([[-.19, .07], [-.11, -.08], [-.03, .07], [.05, -.08], [.13, .07], [.19, -.05]]);
    else if (kind === 'guru') for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * TAU * 2.2, r = .15 - t * .13; p.push([Math.cos(a) * r, Math.sin(a) * r]); }
    else if (kind === 'hoshi') corner([0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + i * TAU * .4; return [Math.cos(a) * .16, Math.sin(a) * .16]; }));
    else if (kind === 'heart') { for (const q of heartP(.15)) p.push([q[0], q[1] - .01]); p.push(p[0].slice()); }
    else if (kind === 'sankaku') corner([[0, -.16], [.15, .1], [-.15, .1], [0, -.16]]);
    else if (kind === 'shikaku') corner([[-.14, -.11], [.14, -.11], [.14, .11], [-.14, .11], [-.14, -.11]]);
    else for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; p.push([Math.sin(a * 3) * .14, Math.sin(a * 4 + .6) * .12]); }
    return SAMPLE[kind] = p;
  }
  const CALM = { berry: 0, rain: 0, night: 0, dust: 0, heat: 0 };
  // 飼っていない雲を1匹だけ描く
  function ghost(c, cx, cy, r, kind, x, y, g, joy) {
    C = c; CX = cx; CY = cy; R = r; c.save();
    drawOne({ p: sample(kind), kind, x, y, s: 1, g, r: 0, t: 1, ph: 1, hop: 0, joy: joy || 0, food: 0, held: false, c: kind === 'heart' ? HUE.berry[0] : null }, CALM, cx, cy + r); c.restore();
  }
  // 個展の額に入れる絵。b: 絵の大きさと中心。額いっぱいに見える大きさにそろえる
  function portrait(c, cx, cy, r, w, b) {
    C = c; CX = cx; CY = cy; R = r; c.save(); const z = .25 / Math.max(.03, b.w, b.h), worm = w.kind === 'nyoro', m = z * (worm ? SHORT : 1), hx = w.p[1][0] - b.x, hy = w.p[1][1] - b.y, off = worm ? .033 / Math.max(.001, Math.hypot(hx, hy)) : 0; // off: にょろにょろ雲は頭が大きいので、そのぶん頭と反対へずらして、額のまん中に見せる
    drawOne({ p: w.p, kind: w.kind, x: .5 - b.x * m - hx * off, y: .5 - b.y * m - hy * off, s: z, g: 1, r: 0, t: 1, ph: 1, hop: 0, joy: 0, food: 0, held: false, c: w.k.c, mage: w.k.mage, wins: w.k.wins }, CALM, cx, cy + r); c.restore();
  }
  // 雲にしないで、線のかたちだけを読む(星座用)
  function read(p) {
    if (!p || p.length < 5) return null; const len = lengthOf(p); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const size = Math.max(x1 - x0, y1 - y0); if (len < .2 || size < .09) return null; const pts = resample(p, len, Math.round(clamp(len / .028, 14, 64))), e = pts[pts.length - 1];
    return { pts, kind: kindOf(pts, len, size), closed: Math.hypot(pts[0][0] - e[0], pts[0][1] - e[1]) < size * .3 && len > size * 1.8 };
  }
  // 見本に出る、そっくりの代役。本物には何もおきない
  const copy = k => Object.assign({}, k, { c: k.c.slice(), held: false, goal: null, wed: 0, tagT: 0, cool: 0, read: 99 });
  function cancel() { path = null; reply = null; leaving.length = 0; } // かきかけの線と、飛んでいく途中の雲をすてる
  CW.kumo = { body, near, guess, guessPts, perch, aisle, mum, tidy, jot, room, copy, cancel, portrait, read, child, MAX, spawn, feel, call, sing, hum, HUE, face, sample, ghost, list, begin, add, end, hit, grab, hold, drop, poke, scare, settle, update, lights, draw, tags };
})(window.CW);
