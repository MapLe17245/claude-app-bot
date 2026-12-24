/* 水面に映る町・住人・空の演出。角度 a と高さ h (0=ふち, 1=まん中) で描く */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  /* 立つ場所は2つの輪に分ける。手前(ふち)の広場に住人、その奥の丘に建物。住人の頭のてっぺんは .22 までなので、TOWN より外がわにおさまり、建物と重ならない */
  const TAU = Math.PI * 2, BASE = .032, TOWN = .236, SLOTS = 28;
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const rand = rng(1607), clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
  const F = CW.fluid;

  let c = null, CX = 0, CY = 0, R = 100, T = 0, lean = 0, PX = 0, PY = 0;
  const ripples = [];
  function ripple(x, y, amp) { ripples.push({ x, y, t: 0, amp }); if (ripples.length > 7) ripples.shift(); }

  function put(x, y) { // 水面の座標 → 画面(流れと波紋でゆがむ)
    const calm = clamp((.43 - Math.hypot(x - .5, y - .5)) / .2, .12, 1), soft = .25 + calm * .75; // ふちに近い所は、あまりゆらさない。空はよくゆれる。町の輪は、これを使わず land で置く
    const s = F.sample(x, y); let ox = clamp(s.u * .035, -.03, .03) * soft, oy = clamp(s.v * .035, -.03, .03) * soft;
    for (const p of ripples) {
      const dx = x - p.x, dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy) + 1e-4, w = (d - p.t * .55) / .05;
      if (w > -2.5 && w < 2.5) { const f = Math.sin(w * 2) * Math.exp(-w * w) * p.amp * (1 - p.t / 1.7) * calm; ox += dx / d * f; oy += dy / d * f; }
    }
    ox += Math.sin(T * 1.3 + y * 19) * .0016; oy += Math.cos(T * 1.1 + x * 17) * .0016;
    PX = CX + (x + ox - .5) * 2 * R; PY = CY + (y + oy - .5) * 2 * R;
  }
  /* 町の輪(岸の線・道・建物・地上の住人)の位置。流れでも波紋でも、ゆがませない。建物がぐにゃっと曲がると、描画の失敗に見えるため。
     ゆがむのは水面と空(put / warp)だけ。gale: 嵐のときだけ、建物がかたむく強さ */
  let gale = 0;
  function land(x, y) { PX = CX + (x - .5) * 2 * R; PY = CY + (y - .5) * 2 * R; }
  function stand(a, h) { const r = .5 * (1 - h); land(.5 + Math.cos(a) * r, .5 + Math.sin(a) * r); }
  function warp(a, h) { const aa = a + lean * h * h * 4, r = .5 * (1 - h); put(.5 + Math.cos(aa) * r, .5 + Math.sin(aa) * r); }

  /* ---- 町 ---- */
  /* 場所ごとの建物。右(0)から時計まわりで、7 が真下、21 が真上。となりどうしが同じ形にならないように並べる */
  const TYPES = ['house', 'tank', 'clock', 'tower', 'house', 'tree', 'light', 'dome', 'tree', 'mill', 'house', 'flat', 'house', 'bath', 'tree', 'pylon', 'flat', 'house', 'wheel', 'tree', 'tower', 'school', 'house', 'flat', 'house', 'tree', 'bath', 'tank'];
  /* 種類ごとの [はば(角度), 高さ] */
  const SIZE = { house: [.235, .135], flat: [.2, .17], tower: [.15, .2], tree: [.2, .105], bath: [.23, .12], tank: [.19, .15], pylon: [.16, .17], school: [.27, .14], dome: [.25, .155], mill: [.22, .165], light: [.21, .18], clock: [.19, .175], wheel: [.2, .12] };
  /* 建物の色。[昼, 夜]。昼は壁と屋根の色が分かり、夜や雨では影絵のように沈んで、窓の明かりが目立つ */
  const PAINT = { body: [['#a5543a', '#24120c'], ['#cdab7a', '#2f1a12'], ['#557a78', '#1c1212']], wall: [['#f6e6c4', '#3d271b'], ['#f3cfa4', '#3b231a'], ['#d6e6da', '#252c2e']], door: [['#8a3f24', '#1c0f0a'], ['#2f5d7c', '#121a22']], roof: [['#d64a30', '#6a2a1f'], ['#2c8f8d', '#24474a'], ['#d9962b', '#58401c'], ['#7c69c0', '#3a2f58'], ['#d2567a', '#6b2f3c']], tree: [['#5f7f38', '#2c3a20'], ['#83903a', '#3d3a1c']] };
  const tint = { body: [], roof: [], tree: [] }; let shade = -1;
  /* 雲が2匹以上のとき(st.far が1へ近づく)は、建物の色を草地の色(LAND の[昼, 夜])へ FADE だけ寄せ、輪郭もうすくする。
     町を背景に下げて、さわれるもの(雲と住人)を目立たせるため */
  const LAND = ['#868f43', '#343a54'], FADE = .26; let rim = .8;
  const hex = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16), blend = (p, k, f) => 'rgb(' + [0, 1, 2].map(i => Math.round(lerp(lerp(hex(p[0], i), hex(p[1], i), k), lerp(hex(LAND[0], i), hex(LAND[1], i), k), f))).join(',') + ')';
  function daylight(st) {
    const k = Math.round(clamp(Math.max(.1, st.night * 6, st.rain * .7), 0, 1) * 10) / 10, far = Math.round(clamp(st.far || 0, 0, 1) * 8) / 8, key = k * 100 + far; if (key === shade) return;
    shade = key; rim = .8 - far * .25; for (const n in PAINT) tint[n] = PAINT[n].map(p => blend(p, k, far * FADE));
  }
  // 名所。町が育つと順に建つ
  const MARK_N = { 9: '風車', 6: '灯台', 2: '時計台', 18: '観覧車' };
  let millA = 0, wheelA = 0;
  /* 12月1日〜25日だけ、町の木に、色のあかりと星をかざる(bulbs)。星のぶん背が高くなるので、植える場所(place)と高さ(TOP)でも使う。place より先に決めておくこと */
  const LIGHTS = (() => { const d = new Date(); return d.getMonth() === 11 && d.getDate() <= 25; })();
  const b = TYPES.map((type, i) => ({ i, type, a: i / SLOTS * TAU + (rand() - .5) * .02 - (i === 19 ? .05 : 0) /* 19 は学校の左の木。学校の屋根から少しはなす */, w: SIZE[type][0], H: SIZE[type][1] * (.94 + rand() * .12), roof: (i * 2 + 1) % 5, sh: [.1, .5, .9][i * 5 % 7 % 3], g: 0, k: 1, z: 0, j: 0, v: 0, on: false, win: Array.from({ length: 12 }, () => rand()) }));
  /* 建つ順。はじめの10軒は間をあけて一周に散らし、あとから間をうめていく */
  const order = [7, 21, 0, 13, 3, 10, 16, 24, 5, 19, 26, 9, 17, 12, 22, 6, 1, 15, 4, 2, 8, 20, 14, 18, 25, 11, 23, 27];
  function setSize(n, instant) { // 新しく建った名所の名前を返す
    n = Math.min(SLOTS, n); const built = [], fresh = []; let moved = false;
    order.forEach((i, k) => { const o = b[i], was = o.on; o.on = k < n; if (was !== o.on) moved = true; if (instant && o.on) o.g = 1; if (!was && o.on) { fresh.push(o); if (MARK_N[i]) built.push(MARK_N[i]); } });
    if (!moved) return built;
    settle(); for (const o of instant ? b : fresh) { o.a = o.to; o.k = big; } // 新しい建物は、決まった場所にはじめから建つ。前からある建物は、横へずれて場所をあける(update)
    lots(); return built;
  }
  /* 建物どうしが重ならない場所(o.to)と、みんなの大きさ(big)を決める。はじめの場所(o.home)から始めて、四角が重なったとなりどうしを、
     少しずつ左右へ はなす。どうしても入りきらないときは、全部を少し小さくしてやりなおす。名所のとなりは広めにあける(LOT) */
  const GAP = .007, LOT = .02, WIDE = { wheel: .72 }, BIG0 = 1.12; /* はじめの町(16軒まで)の建物の大きさ。大きくすると、岸が内がわへのびて水面がせまくなる */ let big = BIG0; // WIDE: はばの半分(hw)に対する、絵のはしまでの長さ。書いていないものは .57
  function settle() {
    const l = b.filter(o => o.on), n = l.length, at = l.map(o => o.home); if (n < 3) return;
    const pass = k => { // となりどうしの重なりを1回ほぐして、まだ重なっている組の数を返す
      const q = l.map((o, i) => { const p = place(o, at[i], k), w = p[2] * (WIDE[o.type] || .57), h = o.H * tallAt(o, k) * .5 * (TOP[o.type] || 1.3); return [p[0] - w, p[0] + w, p[1] - h, p[1]]; }); let hits = 0;
      for (let i = 0; i < n; i++) for (let d = 1; d < 3; d++) {
        const j = (i + d) % n, u = q[i], v = q[j], s = MARK_N[l[i].i] || MARK_N[l[j].i] ? LOT : GAP;
        if (u[0] < v[1] + s && v[0] < u[1] + s && u[2] < v[3] + s && v[2] < u[3] + s) { hits++; at[i] -= .01; at[j] += .01; }
      }
      return hits;
    };
    for (big = n > 16 ? 1.1 : BIG0; ; big -= .05) {
      l.forEach((o, i) => { at[i] = o.home; });
      for (let m = 0; m < 150; m++) { pass(big); for (let i = 0; i < n; i++) at[i] += (l[i].home - at[i]) * .012; } // はなしながら、もとの場所へも引きもどす(動く量を、なるべく小さくする)
      let left = 1; for (let m = 0; m < 90 && left; m++) left = pass(big);
      if (!left || big < .77) break;
    }
    l.forEach((o, i) => { o.to = at[i]; });
  }
  /* 建物のあいだの空き地。雪だるまと街灯が立つ。町がうまって空き地がたりないときは、建物の間の丘のふちを使う */
  let spots = [];
  function lots() {
    const l = b.filter(o => o.on).map(o => o.to), far = a => spots.every(q => Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))) > .5); spots = [];
    const gaps = l.map((a, i) => { const z = i + 1 < l.length ? l[i + 1] : l[0] + TAU; return [z - a, (a + z) / 2]; }).sort((p, q) => q[0] - p[0]); // [すき間の広さ, まん中の角度]。広い順
    for (const p of gaps) if ((p[0] > .64 || spots.length < 5) && far(p[1])) spots.push(p[1]);
  }
  const tallAt = (o, k) => Math.min(k, Math.max(1, .235 / o.H)), tall = o => tallAt(o, o.k); // 高さの倍率。もともと高い塔は、空のまん中まで届かないように、おもに横へ太らせる
  const grade = n => n < 15 ? '村' : n < 20 ? '町' : n < SLOTS ? '市' : '都';

  /* 建物は、どこに建っていても屋根を画面の上に向ける(輪にそって回すと、上では逆さ、左右では横倒しになり、家に見えない)。
     place: 角度 a、大きさ k で建てたときの、足もとのまん中(x0, y0)と、はばの半分(hw)を返す。広場の内がわの線に、建物の外がわのはしがふれる位置に置く。左右でも外へは寄せない(寄せると、手をふって大きくなった住人が家に重なる) */
  function plant(o) { const p = place(o, o.a, o.k); o.x0 = p[0]; o.y0 = p[1]; o.hw = p[2]; }
  function place(o, a, k) {
    const co = Math.cos(a), si = Math.sin(a), full = o.H * tallAt(o, k), hw = o.w * .5 * k * (1 - TOWN);
    const ex = hw * 1.1 * Math.abs(co), ey = full * Math.abs(si) * (si > 0 ? .5 : o.type === 'tree' ? (LIGHTS ? 1.36 : 1.04) : .72) /* 木は葉が高くもりあがる(星をかざる間は、もっと高い)。上がわでは、そのぶん内がわに植えて、住人の足にかからないようにする */, r = .5 * (1 - TOWN - (Math.hypot(ex, ey) + ex + ey) / 2); // ex, ey: まん中から外がわのはしまでの、横と縦
    return [.5 + co * r, .5 + si * r + full * .25, hw];
  }
  const depth = (p, q) => Math.sin(p.a) - Math.sin(q.a); b.forEach(o => { o.home = o.to = o.a; plant(o); }); const rows = b.slice().sort(depth); // rows: 奥(画面の上)から手前への順。建物がずれるので、town() が毎コマならべなおす
  function tp(o, x, y) { land(o.x0 + x * o.hw * .5 - y * gale * .17 * Math.sin(o.a) + (o.j > 0 ? Math.sin(T * 27) * o.j * y * .015 : 0), o.y0 - y * o.H * o.z * .5); } // x: -1〜1 が壁のはば、y: 0 が足もと、1 が屋根のあたり。o.z: 建ちぐあい(g)×高さの倍率。town() が毎コマ入れる。o.j: さわられたときのゆれ(屋根ほど大きい)
  /* 指や道具が建物にふれているか。ふれている建物を返す(なければ null)。rap でゆらすと、鳴らす音の高さを返す */
  function houseAt(x, y) {
    for (let i = rows.length - 1; i >= 0; i--) { const o = rows[i]; if (o.on && o.g > .6 && Math.abs(x - o.x0) < o.hw * .5 + .012 && y < o.y0 + .015 && y > o.y0 - o.H * o.z * .55) return o; }
    return null;
  }
  /* 建っている建物の四角(水面の座標)と、そこからカップのまん中への向き(nx, ny)。雲がよけるのに使う(kumo.js の steer)。TOP: 屋根やアンテナ、えんとつまでの高さ */
  const TOP = { bath: 1.5, tree: LIGHTS ? 1.86 : 1.5, dome: 1.42, mill: 1.34, wheel: 1.85 };
  function homes() {
    const l = []; for (const o of b) {
      if (!o.on || o.g < .3 || !o.z) continue; const w = o.hw * (WIDE[o.type] || .57), h = o.H * o.z * .5 * (TOP[o.type] || 1.3), mx = .5 - o.x0, my = .5 - o.y0 + h / 2, d = Math.hypot(mx, my) || 1;
      l.push({ x0: o.x0 - w, x1: o.x0 + w, y0: o.y0 - h, y1: o.y0, nx: mx / d, ny: my / d });
    }
    return l;
  }
  const STEP = [1, 1.125, 1.25, 1.5, 1.6667];
  /* さわった建物ごとの、おまけの動き。屋根に雪があれば、まず雪が落ちる。風車・観覧車・時計・灯台は o.v(1→0)で動く */
  const FLING = { bath: ['#f4e6d4', 7], tank: ['#9fdcf5', 7], pylon: ['#ffe27a', 6], tower: ['#ff9a6a', 5] };
  let capNow = 0;
  function own(o) {
    o.v = 1; const x = o.x0, y = o.y0 - o.H * o.z * .475;
    if (capNow > .15) { splash(x, y, 8, '#ffffff'); return; }
    if (o.type === 'tree') { splash(x, y, 4, '#9dbb4e'); splash(x, y, 3, '#e0a83c'); }
    else if (o.type === 'dome') { if (shoots.length < 12) shoots.push({ a: o.a, h: .92, d: Math.random() < .5 ? -1 : 1, t: 0 }); } // 天文台は、流れ星をひとつ見つける
    else if (FLING[o.type]) splash(x, y, FLING[o.type][1], FLING[o.type][0]);
  }
  function rap(o) { o.j = 1; own(o); const n = b.filter(q => q.on).indexOf(o) % 15; return 262 * STEP[n % 5] * Math.pow(2, n / 5 | 0); } // 右から時計まわりに、だんだん高くなる。どの順でも濁らない5つの音
  /* 雲の歌や、かいている音に合わせて、その高さの家が窓を光らせてはねる。d: 音の高さ 0〜9。並びは rap の木琴と同じ(右から時計まわりに高くなる) */
  function beat(d) { const l = b.filter(q => q.on && q.type !== 'tree' && q.g > .6), o = l[Math.round(clamp(d, 0, 9) / 9 * (l.length - 1))]; if (o) o.j = Math.max(o.j, .6); }
  function shape(o, pts, close) {
    c.beginPath(); tp(o, pts[0][0], pts[0][1]); c.moveTo(PX, PY);
    const n = pts.length;
    for (let i = 0; i < (close ? n : n - 1); i++) { const p = pts[i], r = pts[(i + 1) % n]; for (let k = 1; k <= 3; k++) { tp(o, lerp(p[0], r[0], k / 3), lerp(p[1], r[1], k / 3)); c.lineTo(PX, PY); } }
  }
  function fill(o, pts, col, bare) { // bare: 輪郭の線を引かない
    shape(o, pts, true); c.fillStyle = col; c.fill(); if (bare) return;
    c.strokeStyle = 'rgba(34,17,11,' + rim + ')'; c.lineWidth = Math.max(1, R * .009); c.lineJoin = 'round'; c.stroke();
  }
  function line(o, pts, col, w) { shape(o, pts, false); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  function quad(o, x0, y0, x1, y1) { tp(o, x0, y0); c.moveTo(PX, PY); tp(o, x1, y0); c.lineTo(PX, PY); tp(o, x1, y1); c.lineTo(PX, PY); tp(o, x0, y1); c.lineTo(PX, PY); c.closePath(); }
  function blob(o, x, y, r, col) { tp(o, x, y); c.beginPath(); c.arc(PX, PY, Math.max(.5, r * R * o.z), 0, TAU); c.fillStyle = col; c.fill(); }

  /* 木のあかりと星(LIGHTS の間だけ)。見た目だけで、判定には使わない。さわると、はやくまたたく */
  const BULB = [[-.5, .64], [-.2, .84], [.12, .68], [.48, .72], [.4, .96], [-.22, 1.1], [.12, 1.24]], BULB_C = ['#ffd24a', '#ff7a62', '#8fdcff', '#fff6e0'];
  function bulbs(o) {
    c.save(); BULB.forEach((p, i) => { c.globalAlpha = .55 + .45 * Math.sin(T * (o.v > 0 ? 14 : 2.4) + i * 2.1 + o.i); blob(o, p[0], p[1], .0105, BULB_C[i % 4]); }); c.globalAlpha = 1;
    tp(o, 0, 1.12); const x = PX, y = PY - R * .05 * o.z, r = R * .03 * o.z; c.beginPath(); // てっぺんの星
    for (let k = 0; k < 10; k++) { const q = k / 10 * TAU - Math.PI / 2, d = r * (k % 2 ? .45 : 1); c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d); }
    c.closePath(); c.fillStyle = '#ffd24a'; c.strokeStyle = '#22110b'; c.lineWidth = Math.max(1, R * .007); c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
  }

  function building(o, st, cap) {
    const body = o.type === 'pylon' ? '#3a2418' : tint.body[o.sh < .33 ? 0 : o.sh < .66 ? 1 : 2], roof = tint.roof[o.roof], wall = tint.wall[o.i % 3], door = tint.door[o.i % 2], px = Math.max(1, R * .008);
    let top = null, wins = null;
    switch (o.type) {
      case 'house': // 明るい五角形の壁に、への字の太い屋根。どの向きから見ても、ドアと窓と煙突で家だと分かるように
        fill(o, [[.42, .6], [.42, 1.14], [.7, 1.14], [.7, .5]], body); fill(o, [[-.84, 0], [-.84, .5], [0, .98], [.84, .5], [.84, 0]], wall); fill(o, [[-.17, 0], [-.17, .4], [.17, .4], [.17, 0]], door);
        fill(o, [[-1.16, .52], [0, 1.18], [1.16, .52], [1.16, .28], [0, .92], [-1.16, .28]], roof); top = [[-1.16, .54], [0, 1.2], [1.16, .54]]; wins = [[-.15, .54, .15, .74], [-.66, .12, -.3, .36], [.3, .12, .66, .36]]; break;
      case 'flat': fill(o, [[-.85, 0], [-.85, 1], [.85, 1], [.85, 0]], body); fill(o, [[-.97, .94], [-.97, 1.07], [.97, 1.07], [.97, .94]], roof); top = [[-.97, 1.08], [.97, 1.08]]; fill(o, [[-.2, 0], [-.2, .3], [.2, .3], [.2, 0]], door); wins = [[-.68, .1, -.34, .28], [.34, .1, .68, .28]]; for (let y = 1; y < 3; y++) for (let x = 0; x < 2; x++) wins.push([-.58 + x * .68, .14 + y * .28, -.1 + x * .68, .32 + y * .28]); break; // 1階のまん中に入口
      case 'tower': line(o, [[0, .8], [0, 1.18]], body, px * 1.4); fill(o, [[-.8, 0], [-.66, .85], [.66, .85], [.8, 0]], body); top = [[-.66, .86], [.66, .86]]; blob(o, 0, 1.18, .012, Math.sin(T * 3 + o.i) > .2 ? '#ff5a3c' : '#5a1c12'); wins = []; for (let y = 0; y < 4; y++) wins.push([-.36, .1 + y * .18, .36, .2 + y * .18]); break;
      case 'tree': line(o, [[0, 0], [0, .7]], '#3a2012', px * 3); { const gc = cap > .3 ? '#d9dcd8' : tint.tree[o.sh < .5 ? 0 : 1]; for (const [m, q] of [[.007, '#22110b'], [0, gc]]) { blob(o, -.33, .72, .036 + m, q); blob(o, .34, .76, .034 + m, q); blob(o, 0, 1.12, .044 + m, q); } } if (LIGHTS && o.g > .6) bulbs(o); break; // こい色を先に大きめに描いて、輪郭にする
      case 'bath': fill(o, [[.45, 0], [.5, 1.6], [.8, 1.6], [.85, 0]], '#c9835c'); fill(o, [[.49, 1.34], [.5, 1.6], [.8, 1.6], [.81, 1.34]], '#fff0d4'); /* えんとつは明るいれんが色に、白い帯。こい茶色だと、コーヒーにとけて見えない */ fill(o, [[-.95, 0], [-.95, .55], [.95, .55], [.95, 0]], wall); fill(o, [[-1.1, .5], [-.6, .95], [.6, .95], [1.1, .5]], roof); top = [[-1.1, .52], [-.6, .97], [.6, .97], [1.1, .52]]; for (const len of [.78, .54, .3]) { /* けむり。長いと、奥のビルの前を横切って、汚れに見える。丸を並べると水玉に見えるので、ゆれる1本の帯を、長さをかえて3枚重ね、先ほどうすくする */ const l = [], r = []; for (let k = 0; k <= 6; k++) { const f = k / 6 * len, x = .65 - f * f * lean * 6 * Math.sin(o.a) + Math.sin(T * 1.7 - f * 5) * .16 * f, w = (.1 + f * .2) * (k === 6 ? .45 : 1); l.push([x - w, 1.62 + f]); r.unshift([x + w, 1.62 + f]); } fill(o, l.concat(r), 'rgba(244,230,212,.13)', true); } fill(o, [[.14, 0], [.14, .42], [.7, .42], [.7, 0]], '#4a2616'); for (const x of [.14, .43]) fill(o, [[x, .22], [x, .44], [x + .27, .44], [x + .27, .22]], '#2f6fb0', true); /* 入口と、青いのれん */ wins = [[-.72, .14, -.08, .4]]; break;
      case 'tank': line(o, [[-.3, .8], [-.3, 1]], body, px * 1.4); line(o, [[.3, .8], [.3, 1]], body, px * 1.4); fill(o, [[-.8, 0], [-.8, .82], [.8, .82], [.8, 0]], body); fill(o, [[-.5, .95], [-.5, 1.2], [0, 1.32], [.5, 1.2], [.5, .95]], roof); top = [[-.5, 1.22], [0, 1.34], [.5, 1.22]]; wins = []; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) wins.push([-.56 + x * .66, .16 + y * .32, -.1 + x * .66, .37 + y * .32]); break;
      case 'pylon': line(o, [[-.7, 0], [-.12, 1], [.12, 1], [.7, 0]], body, px * 1.5); line(o, [[-.6, .16], [.36, .56], [-.36, .56], [.6, .16]], body, px); line(o, [[-.75, .8], [.75, .8]], body, px * 1.3); line(o, [[-.55, .95], [.55, .95]], body, px * 1.3); top = null; break;
      case 'school': // 横長の屋根の上に、壁と同じ色の時計の塔。塔ぜんぶを屋根の色にすると、旗や盾に見える
        fill(o, [[-1, 0], [-1, .6], [1, .6], [1, 0]], wall); fill(o, [[-.17, 0], [-.17, .4], [.17, .4], [.17, 0]], door); fill(o, [[-1.1, .54], [-.86, .84], [.86, .84], [1.1, .54]], roof);
        fill(o, [[-.3, .54], [-.3, 1.02], [.3, 1.02], [.3, .54]], wall); fill(o, [[-.42, .98], [0, 1.24], [.42, .98]], roof); blob(o, 0, .77, .025, '#2a1a14'); blob(o, 0, .77, .018, '#fff6e0');
        top = [[-1.1, .56], [-.86, .86], [-.42, .86], [-.42, 1], [0, 1.26], [.42, 1], [.42, .86], [.86, .86], [1.1, .56]]; wins = [[-.88, .16, -.62, .42], [-.5, .16, -.26, .42], [.26, .16, .5, .42], [.62, .16, .88, .42]]; break;
      case 'dome': fill(o, [[-.9, 0], [-.9, .5], [.9, .5], [.9, 0]], '#e9d7ba'); { const d = []; for (let k = 0; k <= 8; k++) { const t = Math.PI * k / 8; d.push([-Math.cos(t) * .72, .5 + Math.sin(t) * .42]); } fill(o, d, '#c8452f'); top = d; } line(o, [[.1, .75], [.62, 1.22]], '#e9d7ba', px * 2.6); line(o, [[-.75, .5], [-.75, 1.3]], '#e9d7ba', px); { const s = T * (2 + st.wind * 30); blob(o, -.75 + Math.cos(s) * .2, 1.3, .009, '#fff3d8'); blob(o, -.75 - Math.cos(s) * .2, 1.3, .009, '#fff3d8'); } wins = [[-.62, .14, -.28, .36], [-.14, .14, .2, .36], [.34, .14, .68, .36]]; break;
      case 'mill': {
        fill(o, [[-.62, 0], [-.4, .8], [.4, .8], [.62, 0]], '#e6d3b0'); fill(o, [[-.52, .76], [0, 1.08], [.52, .76]], '#8c2f22'); top = [[-.52, .78], [0, 1.1], [.52, .78]]; wins = [[-.16, .3, .16, .46]];
        tp(o, 0, .82); const x = PX, y = PY, l = R * .082 * o.z; c.lineCap = 'butt';
        for (let k = 0; k < 4; k++) { const q = millA + k * Math.PI / 2, co = Math.cos(q), si = Math.sin(q); c.strokeStyle = '#fff6df'; c.lineWidth = l * .3; c.beginPath(); c.moveTo(x + co * l * .28 - si * l * .13, y + si * l * .28 + co * l * .13); c.lineTo(x + co * l - si * l * .13, y + si * l + co * l * .13); c.stroke(); c.strokeStyle = '#3a2015'; c.lineWidth = px; c.beginPath(); c.moveTo(x, y); c.lineTo(x + co * l, y + si * l); c.stroke(); }
        c.fillStyle = '#3a2015'; c.beginPath(); c.arc(x, y, l * .1, 0, TAU); c.fill(); break;
      }
      case 'light': {
        fill(o, [[-.5, 0], [-.3, .84], [.3, .84], [.5, 0]], '#f2e6d2'); fill(o, [[-.44, .22], [-.39, .42], [.39, .42], [.44, .22]], '#c8402c', true); fill(o, [[-.35, .6], [-.31, .8], [.31, .8], [.35, .6]], '#c8402c', true); fill(o, [[-.36, 1], [0, 1.2], [.36, 1]], '#2b1812'); top = [[-.36, 1.02], [0, 1.22], [.36, 1.02]];
        const lit = Math.max(clamp((st.night - .08) * 7, 0, 1) || (st.cloud > .4 ? .5 : 0), Math.min(1, o.v * 2)); /* さわると、昼でもともる */ blob(o, 0, .92, .018, lit ? '#fff0a8' : '#6b5a3c');
        if (lit) { const x = PX, y = PY, q = o.a + Math.PI + Math.sin(T * .8) * .95; c.save(); c.globalAlpha = lit * .4; c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(x, y, 0, x, y, R * 1.3); gr.addColorStop(0, 'rgba(255,232,150,.9)'); gr.addColorStop(1, 'rgba(255,232,150,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R * 1.3, q - .13, q + .13); c.closePath(); c.fill(); c.restore(); }
        break;
      }
      case 'clock': {
        fill(o, [[-.52, 0], [-.52, .9], [.52, .9], [.52, 0]], '#a8683f'); fill(o, [[-.64, .86], [0, 1.25], [.64, .86]], '#2c7f7d'); top = [[-.64, .88], [0, 1.27], [.64, .88]]; wins = [[-.2, .1, .2, .3]];
        blob(o, 0, .66, .034, '#fff6e0'); const x = PX, y = PY, l = R * .034 * o.z, d = new Date(), m = d.getMinutes() / 60, q0 = -Math.PI / 2; // 本当の時刻をさす
        for (const [v, z, w] of [[(d.getHours() % 12 + m) / 12, .5, 1.5], [m, .82, 1]]) { const q = q0 + (v + o.v * o.v * 2) * TAU; /* さわると、針がぐるぐる回って、いまの時刻にもどる */ c.strokeStyle = '#2a1a14'; c.lineWidth = px * w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * l * z, y + Math.sin(q) * l * z); c.stroke(); }
        break;
      }
      case 'wheel': {
        tp(o, 0, .95); const x = PX, y = PY, l = R * .09 * o.z; line(o, [[-.6, 0], [0, .95], [.6, 0]], '#2a1812', px * 2);
        c.strokeStyle = '#d9483a'; c.lineWidth = px * 1.4; c.beginPath(); c.arc(x, y, l, 0, TAU); for (let k = 0; k < 8; k++) { const q = wheelA + k * TAU / 8; c.moveTo(x, y); c.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } c.stroke();
        for (let k = 0; k < 8; k++) { const q = wheelA + k * TAU / 8; c.fillStyle = ['#ffd24a', '#5fb0a8', '#fff6e0', '#e8849a'][k % 4]; c.beginPath(); c.arc(x + Math.cos(q) * l, y + Math.sin(q) * l, l * .19, 0, TAU); c.fill(); }
        top = null; break;
      }
    }
    if (wins && o.g > .6) {
      const lv = o.j > .15 ? 1 : /* ゆれると、家じゅうの明かりがつく */ clamp(.3 + st.night * 1.4 + st.cloud * .4 + st.rain * .2, 0, .95);
      c.beginPath(); for (const w of wins) quad(o, w[0], w[1], w[2], w[3]); c.fillStyle = 'rgba(38,20,14,.6)'; c.fill(); // 明かりのついていない窓
      c.beginPath(); wins.forEach((w, i) => { if (o.win[i % 12] < lv) quad(o, w[0], w[1], w[2], w[3]); }); c.fillStyle = '#ffd174'; c.fill();
    }
    if (top && cap > .04) line(o, top, '#fbf8f2', Math.min(1, cap * 1.4) * R * .03);
    if (wins && o.v > 0 && (o.type === 'house' || o.type === 'flat' || o.type === 'school')) peek(o, wins[wins.length - 1 - o.i % 2]);
  }
  function peek(o, w) { // 家・ビル・学校は、さわると窓からだれかが顔を出して、手をふる
    const k = clamp(Math.min((1 - o.v) * 9, o.v * 5), 0, 1), s = R * .05 * k; if (s < .5) return;
    tp(o, (w[0] + w[2]) / 2, (w[1] + w[3]) / 2); c.save(); c.translate(PX, PY); c.rotate(Math.sin(T * 7) * .1); c.lineCap = 'round'; const q = -.5 + Math.sin(T * 16) * .4, hx = s * (1.05 + Math.sin(q) * .9), hy = -s * Math.cos(q) * .9;
    for (const m of [s * .3, 0]) { // 1回目は濃い縁取り、2回目が本体
      c.strokeStyle = m ? '#2a1a14' : COL[o.i % 7]; c.lineWidth = s * .36 + m; c.beginPath(); c.moveTo(s * .7, s * .55); c.lineTo(hx, hy); c.stroke();
      c.fillStyle = m ? '#2a1a14' : '#f9d8b2'; c.beginPath(); c.arc(0, 0, s + m / 2, 0, TAU); c.fill(); c.beginPath(); c.arc(hx, hy, s * .28 + m / 2, 0, TAU); c.fill();
    }
    c.fillStyle = ['#4a2a1a', '#8a8078', '#c8662e'][o.i % 3]; c.beginPath(); c.arc(0, -s * .1, s * .96, Math.PI, 0); c.quadraticCurveTo(0, -s * .75, -s * .96, -s * .1); c.fill(); // かみの毛
    c.fillStyle = '#2a1a14'; c.beginPath(); for (const m of [-1, 1]) { c.moveTo(m * s * .36 + s * .13, s * .1); c.arc(m * s * .36, s * .1, s * .13, 0, TAU); } c.fill(); c.beginPath(); c.arc(0, s * .4, s * .26, 0, Math.PI); c.fill(); c.restore();
  }

  function hills(st, cap) { // 町のうしろの山なみ。1枚だけ、うすく。重ねると、建物の形が読みにくくなる。夜は青く、雪がつもると白くなる
    const w = Math.min(1, cap * 1.3), nt = clamp(st.night * 4, 0, 1), mix = (d, n, s) => lerp(lerp(d, n, nt), s, w) | 0, N = 108; // 山は細かく、低く。大きな波(5つ)だと、カップの中が角の丸い四角に見える
    c.beginPath(); for (let i = 0; i < N; i++) { const a = i / N * TAU; warp(a, TOWN + .058 + Math.sin(a * 9 + .6) * .015 + Math.sin(a * 13 + 1.8) * .007); i ? c.lineTo(PX, PY) : c.moveTo(PX, PY); }
    c.closePath(); c.moveTo(CX + R * 1.03, CY); c.arc(CX, CY, R * 1.03, 0, TAU, true); c.fillStyle = `rgba(${mix(46, 22, 240)},${mix(20, 20, 242)},${mix(12, 58, 246)},${.24 + w * .2})`; c.fill('evenodd');
  }
  function road(cap, night) { // 住人が立つ明るい道。暗いふちから、足もとと体を浮き立たせる
    const N = 72, w = Math.min(1, cap * 1.6), nt = clamp(night * 4, 0, 1), mix = (d, n) => lerp(lerp(d, n, nt), 250, w) | 0; c.beginPath();
    for (let i = 0; i < N; i++) { stand(i / N * TAU, BASE - .012); i ? c.lineTo(PX, PY) : c.moveTo(PX, PY); }
    c.closePath(); c.lineWidth = R * .034; c.strokeStyle = `rgb(${mix(206, 138)},${mix(150, 122)},${mix(92, 168)})`; c.stroke();
  }
  /* 岸の線:カップのまん中から見た、水ぎわまでの長さ(水面の座標)を、向きごとに出す。広場のふちと、建物の足もとの丘(だ円)の、近いほうをとり、
     となりどうしをならして角を丸くする。丘を1つずつ重ねて描くと、つなぎ目が とがって、草地がトゲトゲに見える */
  const SHORE = 180; let shoreA = new Float32Array(SHORE), shoreB = new Float32Array(SHORE);
  const COVE = 16, BEND = .0018; // BEND: 入り江の先の丸さ。小さくするほど大きく丸くなり、草地がふえる
  function even() { const a = shoreA, N = SHORE; for (let i = 0; i < N; i++) shoreB[i] = (a[(i + N - 2) % N] + a[(i + 2) % N] + (a[(i + N - 1) % N] + a[(i + 1) % N]) * 4 + a[i] * 6) / 16; shoreA = shoreB; shoreB = a; } // となりどうしをならす
  function shore(cap) {
    for (let i = 0; i < SHORE; i++) shoreA[i] = .5 * (1 - TOWN - .006 - Math.sin(i / SHORE * TAU * 6 + 1) * .005 - cap * .022);
    for (const o of rows) {
      const g = Math.min(1, o.g * 1.6); if (g < .05) continue; const side = Math.abs(Math.cos(o.a)), A = o.hw * .61 + .009, B = .0245 + cap * .01 + side * .014, mx = o.x0 - .5, my = o.y0 - .498 - side * .012; // A, B: 丘の横と縦。左右の家では、縦にも広げる(まん中から見ると、うすくて消えるため)
      const k = mx * mx / A / A + my * my / B / B - 1; if (k <= 0) continue;
      for (let i = 0; i < SHORE; i++) {
        const q = i / SHORE * TAU, co = Math.cos(q), si = Math.sin(q), v = co * mx / A / A + si * my / B / B; if (v <= 0) continue; const u = co * co / A / A + si * si / B / B, d = v * v - u * k; if (d <= 0) continue;
        const base = shoreA[i], t = (v - Math.sqrt(d)) / u; if (t < base) shoreA[i] = base + (t - base) * g;
      }
    }
    even(); even();
    /* 入り江の先を丸くする。入り江の中に、丸い水たまりがすっぽり入る所だけを水にし、入らない細いすき間は草地でうめる。
       ならすだけでは、せまい入り江の先が とがったまま残り、水面が星の形に見える。草地はふえるだけなので、建物の足もとは水に出ない */
    const N = SHORE;
    for (let i = 0; i < N; i++) { let m = 9; for (let j = -COVE; j <= COVE; j++) m = Math.min(m, shoreA[(i + j + N) % N] + BEND * j * j); shoreB[i] = m; }
    for (let i = 0; i < N; i++) { let m = 0; for (let j = -COVE; j <= COVE; j++) m = Math.max(m, shoreB[(i + j + N) % N] - BEND * j * j); shoreA[i] = m; }
    even(); return shoreA;
  }
  function ground(st, cap) { // 手前の広場と、建物が立つ丘。ひとつづきの草地にする。無地にして、前に立つ住人を見やすくする。建物より先に描く
    const N = SHORE, w = Math.min(1, cap * 1.6), nt = clamp(st.night * 4 + st.rain * .4, 0, 1), mix = (d, n, s) => lerp(lerp(d, n, nt), s, w) | 0, r = shore(cap), p = [];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, x = .5 + Math.cos(a) * r[i], y = .5 + Math.sin(a) * r[i]; land(x + Math.sin(T * 1.3 + y * 19) * .0016, y + Math.cos(T * 1.1 + x * 17) * .0016); p.push([PX, PY]); } // 岸の線は、ごくわずかに波うつだけ
    const bank = () => { c.beginPath(); c.moveTo((p[N - 1][0] + p[0][0]) / 2, (p[N - 1][1] + p[0][1]) / 2); for (let i = 0; i < N; i++) { const a = p[i], z = p[(i + 1) % N]; c.quadraticCurveTo(a[0], a[1], (a[0] + z[0]) / 2, (a[1] + z[1]) / 2); } c.closePath(); };
    c.lineJoin = 'round'; c.save(); c.translate(0, R * .02); bank(); c.lineWidth = R * .03; c.strokeStyle = 'rgba(34,14,4,.3)'; c.stroke(); c.restore(); // 水におちる、岸の影
    bank(); c.lineWidth = R * .015; c.strokeStyle = `rgb(${mix(178, 84, 255)},${mix(176, 92, 255)},${mix(92, 120, 255)})`; c.stroke(); // 岸の明るい線。太く明るくすると、岸の出入りが目立って、水面が入り組んでせまく見える
    c.moveTo(CX + R * 1.03, CY); c.arc(CX, CY, R * 1.03, 0, TAU, true); const q = c.createRadialGradient(CX, CY, R * .76, CX, CY, R); // 丘の上は日なた、手前は日かげ。べた塗りの帯に見えないように
    q.addColorStop(0, `rgba(${mix(134, 52, 240)},${mix(143, 58, 243)},${mix(67, 84, 248)},.97)`); q.addColorStop(1, `rgba(${mix(88, 32, 214)},${mix(102, 36, 220)},${mix(50, 54, 230)},.97)`); c.fillStyle = q; c.fill('evenodd');
  }

  /* 広場に出る、いまの天気のしるし。雨は水たまり、夜は街灯、雪は雪だるま。晴れた昼はなにも出さず、住人を見やすくする */
  let wetC = '168,212,230';
  function props(st, cap) {
    const lit = clamp((st.night - .06) * 9, 0, 1), wet = dim.wet, foot = TOWN + cap * .015;
    if (st.rain > .1) wetC = st.ink ? CW.kumo.HUE[st.ink][0].join(',') : '168,212,230'; // 色つきの雨は、水たまりもその色
    if (wet > .03) for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + .3, g = clamp(wet * 1.6 - i * 2 % 7 * .1, 0, 1), w = R * (.085 + i % 3 * .012) * g, h = w * .36, k = (T * .8 + i * .37) % 1; if (g <= 0) continue;
      stand(a, .1); c.save(); c.translate(PX, PY); c.rotate(a - Math.PI / 2); c.fillStyle = 'rgba(' + wetC + ',.42)'; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = Math.max(1, R * .006); c.stroke();
      if (st.rain > .08) { c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(0, 0, w * k * .8, h * k * .8, 0, 0, TAU); c.stroke(); } c.restore();
    }
    spots.forEach((at, n) => {
      if (lit > .02) { // 街灯。日がくれると、のびて、ともる
        const a = at - .1; stand(a, foot); c.save(); c.translate(PX, PY); const z = R * .1;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = lit * (.42 + Math.sin(T * 2 + n * 2) * .03); const q = c.createRadialGradient(0, -z * .6, 0, 0, -z * .6, R * .3); q.addColorStop(0, 'rgba(255,206,120,.85)'); q.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, -z * .6, R * .3, 0, TAU); c.fill(); c.restore();
        c.scale(z, z * lit); c.lineCap = 'round'; for (const [w, col] of [[.2, '#22110b'], [.08, '#c4ab80']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -1.3); c.stroke(); }
        c.fillStyle = '#fff2b8'; c.strokeStyle = '#22110b'; c.lineWidth = .08; c.beginPath(); c.arc(0, -1.48, .22, 0, TAU); c.fill(); c.stroke(); c.restore();
      }
      const g = clamp((cap - .13 - n * 2 % spots.length * .05) * 6, 0, 1); if (g > .02) { // 雪だるま。つもるほどふえる。あたためると、つぶれてとける。雷がなると、目をまわす
        const a = at + .045, m = clamp((st.heat - .1) * 1.2, 0, .45), shock = st.b > .3, z = R * .09 * g; stand(a, foot); c.save(); c.translate(PX, PY); c.rotate(shock ? Math.sin(T * 40) * .08 : 0); c.scale(z * (1 + m * .6), z * (1 - m)); c.lineCap = c.lineJoin = 'round';
        c.strokeStyle = '#5a3420'; c.lineWidth = .1; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * .4, -.6); c.lineTo(s * .86, shock ? -1.25 : -.9); } c.stroke();
        c.fillStyle = '#ffffff'; c.strokeStyle = '#6b7a98'; c.lineWidth = .08; for (const p of [[-.42, .5], [-1.14, .37]]) { c.beginPath(); c.arc(0, p[0], p[1], 0, TAU); c.fill(); c.stroke(); }
        c.fillStyle = COL[n % 7]; c.strokeStyle = '#2a1a14'; c.beginPath(); c.moveTo(-.28, -1.42); c.lineTo(.28, -1.42); c.lineTo(.2, -1.84); c.lineTo(-.2, -1.84); c.closePath(); c.fill(); c.stroke(); // バケツの帽子
        c.fillStyle = '#f08a2c'; c.beginPath(); c.moveTo(0, -1.16); c.lineTo(.32, -1.07); c.lineTo(0, -1.02); c.closePath(); c.fill(); // にんじんの鼻
        c.fillStyle = '#2a1a14'; c.beginPath(); for (const s of [-1, 1]) { const x = s * .15, y = -1.22; if (shock) { c.moveTo(x - .07, y - .07); c.lineTo(x + .07, y + .07); c.moveTo(x + .07, y - .07); c.lineTo(x - .07, y + .07); } else { c.moveTo(x + .06, y); c.arc(x, y, .06, 0, TAU); } } if (shock) c.stroke(); else c.fill();
        c.beginPath(); for (const y of [-.58, -.34]) { c.moveTo(.055, y); c.arc(0, y, .055, 0, TAU); } c.fill(); c.restore();
      }
    });
  }

  /* ---- 住人 ---- */
  const COL =['#e2573c', '#f0b43c', '#5fb0a8', '#8cb84e','#8f86c9', '#d97b93', '#6f9ed0'];
  // m: walk 歩く / held つままれ中 / fall 落下中 / ride 乗っている。walk以外は x,y が水面の座標
  const folk = CW.FOLK.map((who, i) => ({ who, a: i / CW.FOLK.length * TAU + rand() * .12, d: rand() < .5 ? -1 : 1, s: .015 + rand() * .035, col: COL[i % 7], p: rand() * 9, fly: 0, wait: rand() * 4, hop: 0, big: 0, up: 1, star: 0,
    m: 'walk', x: .5, y: .5, vx: 0, vy: 0, on: null, px: -99, py: -99, sw: 0, grabbed: false, v: 300 + (i * 5 % 13) * 42 }));
  const line1 = k => { const l = CW.LINES[k]; return l[(Math.random() * l.length) | 0]; };
  const talk = []; let nextTalk = 1.5, lastSay = '';
  const hush = s => { nextTalk = Math.max(nextTalk, s); }, named = n => folk.find(f => f.who.n === n); // hush: 天気のひとりごとを少しひかえる
  /* 吹き出しは、いちどに1つだけ。soft(急がないひとりごと)は、お知らせや雲の名札が消えるのを待ってから言う */
  let still = false, later = null;
  const quiet = on => { still = on; }, wait = () => still || (talk.length > 0 && talk[0].t < 1.6);
  const CROWD = 900; // 吹き出しの重なり(beside の cost)がこれをこえる場所しかないとき、急がないひとりごとは言わない
  function say(text, who, soft, keep) { // keep: 待っている間に、ほかのひとりごとで消されない(お礼など)
    if (!text || talk.some(t => t.text === text && t.f !== who)) return; if (soft === undefined) soft = !who;
    if (soft && wait()) { if (!later || !later.keep || keep) later = { text, who, t: 0, keep }; return; }
    const q = folds(text), cost = f => edge && c ? beside(f, q).cost : 0; let f = who; if (f && soft && cost(f) > CROWD) f = null;
    if (!f) { // だれが言ってもよいときは、吹き出しがほかの物にかからない場所の人をえらぶ
      let best = 1e9; const near = folk.filter(o => o !== markF && !talk.some(t => t.f === o)).sort(() => Math.random() - .5).slice(0, 6);
      for (const o of near) { const v = cost(o); if (v < best) { best = v; f = o; } } if (soft && best > CROWD) f = null;
    }
    if (!f) return; talk.length = 0;
    CW.audio.play('voice', f.v); if (f.m === 'walk') f.hop = 1; talk.push({ f, text, t: 0, soft, len: 2.2 + text.length * .09 });
  }
  function snap() { // 見本のあいだ、いまの町をしまっておく。返した関数を呼ぶと、もとに戻る
    const l = folk.map(f => Object.assign({}, f)), d = Object.assign({}, dim);
    for (const f of folk) { if (f.m !== 'walk') walk(f); f.fly = 0; } for (const k in dim) dim[k] = 0; talk.length = 0; later = null;
    return () => { folk.forEach((f, i) => Object.assign(f, l[i])); Object.assign(dim, d); talk.length = hearts.length = splashes.length = shells.length = 0; later = null; };
  }
  /* つまむ・はなす */
  function hit(x, y) { let best = null, bd = Math.max(20, R * .11); for (const f of folk) { const d = Math.hypot(f.px - x, f.py - y); if (d < bd) { bd = d; best = f; } } return best; }
  function grab(f, x, y) { f.prev = { m: f.m, on: f.on, fly: f.fly }; /* つまむ前のようす。タップだけだったら、poke がここへ戻す */ f.m = 'held'; f.on = null; f.fly = 0; f.x = x; f.y = y; f.vx = f.vy = 0; }
  function hold(f, x, y, dt) { const k = Math.min(1, dt * 14); f.vx += ((x - f.x) / Math.max(.004, dt) - f.vx) * k; f.vy += ((y - f.y) / Math.max(.004, dt) - f.vy) * k; f.x = x; f.y = y; f.sw += (clamp(-f.vx * 1.1, -1.1, 1.1) - f.sw) * Math.min(1, dt * 9); }
  function walk(f) { if (f.m !== 'walk') f.up = f.m === 'fall' ? 0 : 1; /* 傘で降りた人は、輪の向きのまま着地して、くるっと起きあがる */ f.m = 'walk'; f.on = null; f.fly = 0; f.a = Math.atan2(f.y - .5, f.x - .5); }
  /* 雲に乗っている人、傘で降りている人、嵐で飛んでいる人は、タップしてもそのまま続ける。いつも walk で立たせると、一瞬でふちへ飛んで見える */
  function settleBack(f) {
    const p = f.prev; f.prev = null; if (!p || p.m === 'walk' || p.m === 'held') { walk(f); if (p) f.fly = p.fly; return; }
    f.m = p.m === 'ride' && p.on ? 'ride' : 'fall'; f.on = f.m === 'ride' ? p.on : null; f.vx = f.vy = 0;
  }
  function poke(f) { // ask の質問に、さわって答えたときだけ true を返す
    settleBack(f); const h = f.who.hi, waved = f.star > 0 && !upright, r = waved ? f.reply : null; f.star = 0; f.reply = null;
    say(r ? r[(Math.random() * r.length) | 0] : waved ? SEEN[(Math.random() * SEEN.length) | 0] : Math.random() < .5 ? f.who.n + 'です' : h[(Math.random() * h.length) | 0], f); return !!r;
  }
  /* 住人が巨人に質問する。s 秒のあいだ、大きくなってはねて待つ。さわると reply のどれかを返す */
  function ask(n, text, reply, s) { const f = named(n); if (!f || f.m !== 'walk') return false; f.star = s; f.reply = reply; hush(s); say(text, f, false); return true; }
  function release(f, things) {
    f.grabbed = true;
    const r = Math.hypot(f.x - .5, f.y - .5);
    if (r > .39) { walk(f); /* 広場の上ではなした */ say(line1('home'), f); return 'home'; }
    const cl = CW.kumo.hit(f.x, f.y); if (cl) { f.m = 'ride'; f.on = cl; say(line1('cloud'), f); return 'cloud'; } // 生きた雲に乗る
    for (const o of things) if (o.wet && Math.hypot(o.x - f.x, o.y - f.y) < o.r + .035) { f.m = 'ride'; f.on = o; say(line1(o.k), f); return 'ride'; }
    f.m = 'fall'; f.vx = clamp(f.vx, -1.3, 1.3); f.vy = clamp(f.vy, -1.3, 1.3);
    say(line1(dim.neko > .5 && r < .2 ? 'cat' : 'drop'), f); return 'fall';
  }
  function reset() { for (const f of folk) { if (f.m !== 'walk') walk(f); f.fly = 0; f.up = 1; f.grabbed = false; f.star = f.big = 0; } talk.length = 0; later = null; hearts.length = 0; splashes.length = 0; petT = 0; for (const k in dim) dim[k] = 0; ripples.length = bubbles.length = bolts.length = shoots.length = 0; flash = 0; /* 前の一杯のオーロラ・虹・泡・波紋が、つぎの一杯の注ぎはじめに残らないように */ whaleT = 0; shells.length = 0; floatA = 0; floatK = ''; nextTalk = 4; bottomTalk = 5.6; } // 底では、先にシミが名のる
  function blast() { // くしゃみで、6人ほど空へまいあがる
    const l = folk.filter(f => f.m === 'walk').sort(() => Math.random() - .5).slice(0, 6);
    for (const f of l) { const co = Math.cos(f.a), si = Math.sin(f.a), m = Math.random() < .5 ? -1 : 1; f.m = 'fall'; f.on = null; f.fly = 0; f.x = .5 + co * .36; f.y = .5 + si * .36; f.vx = -co * .8 - si * m * .6; f.vy = -si * .8 + co * m * .6; }
    if (l[0]) say(line1('achoo'), l[0]); return l.length;
  }
  function cheer() { for (const f of folk) if (f.m === 'walk') f.hop = 1; }
  function airborne(f, dt) {
    if (f.m === 'held' || f.m === 'beam') return; // beam: UFOに吸われている(kyaku.js が動かす)
    if (f.m === 'ride') {
      const o = f.on, cloud = !!(o && o.p);
      if (cloud && CW.kumo.list.indexOf(o) >= 0) { const l = folk.filter(q => q.on === o), h = CW.kumo.face(o), k = Math.min(1, dt * 16), x = h[0] + (l.indexOf(f) - (l.length - 1) / 2) * .066, y = h[1] - .048 * Math.sqrt(o.g); f.x += (x - f.x) * k; f.y += (y - f.y) * k; }
      else if (o && !cloud && o.life > .7) { f.x = o.x; f.y = o.y; } else { f.on = null; f.m = 'fall'; f.vx = f.vy = 0; say(line1('drop'), f); }
    } else { // 傘でふわふわ、空(まん中)から地面(ふち)へ
      const dx = f.x - .5, dy = f.y - .5, d = Math.hypot(dx, dy), nx = d > .01 ? dx / d : Math.cos(f.p), ny = d > .01 ? dy / d : Math.sin(f.p), s = F.sample(f.x, f.y), k = Math.min(1, dt * 2.2), sway = Math.sin(T * 2.6 + f.p) * .07;
      f.vx += (nx * .14 - ny * sway + s.u * .9 - f.vx) * k; f.vy += (ny * .14 + nx * sway + s.v * .9 - f.vy) * k; f.x += f.vx * dt; f.y += f.vy * dt;
      if (Math.hypot(f.x - .5, f.y - .5) > .472) { walk(f); f.hop = 1; f.stop = true; f.wait = 1.5; ripple(.5 + Math.cos(f.a) * .47, .5 + Math.sin(f.a) * .47, .01); CW.audio.play('land', f.v); say(line1('land'), f); }
    }
    f.a = Math.atan2(f.y - .5, f.x - .5);
  }
  function beam() { // UFOに吸われる住人をひとり選ぶ
    const l = folk.filter(f => f.m === 'walk' && f !== markF), f = l[(Math.random() * l.length) | 0]; if (!f) return null;
    f.m = 'beam'; f.on = null; f.fly = 0; f.x = .5 + Math.cos(f.a) * .465; f.y = .5 + Math.sin(f.a) * .465; f.vx = f.vy = 0; say(line1('beam'), f); return f;
  }
  function love(x, y, n) { for (let i = 0; i < n && hearts.length < 40; i++) hearts.push({ x: x + (Math.random() - .5) * .2, y: y + (Math.random() - .5) * .12, t: -Math.random() * .4, s: .6 + Math.random() * .9 }); }
  const rider = k => folk.find(f => f.m === 'ride' && f.on === k);
  let march = 2.6, openR = 0, openL = 0, upright = false; const FRONT = .78, UP0 = 1.15; let UP = UP0; // upright: 底の画面。住人は、頭を画面の上に向けて立つ。UP: そのときの体の大きさ(folkS の何倍か)。UP0 がふつうの大きさで、せまいときは lineUp が小さくする
  /* 底で立っている住人1人ぶんの場所(カップの直径を1とした、はばと高さ。UP0 のとき)。帽子と縁取りも入れた大きさ */
  const PW = .088, PH = .128, RING = .425;
  function lineUp(right, left, sway) { // ふちに並びなおす。right / left: 真下から測って、あけておく角度 / sway: ばらつき(0 なら、底の並び)
    const from = a => ((a - Math.PI / 2) % TAU + TAU) % TAU, l = folk.slice().sort((p, q) => from(p.a) - from(q.a)), w = TAU - right - left, N = 120, a0 = Math.PI / 2 + left;
    // k: 0 なら同じ間。1 なら、となりと重ならないのに必要な広さに合わせて、間を変える(上は肩はば、横は背の高さ、ななめはその両方)
    const slots = k => {
      const sum = [0]; let j = 0;
      for (let i = 0; i < N; i++) { const q = a0 + (i + .5) / N * w, need = Math.min(PW / Math.max(.01, Math.abs(Math.sin(q))), PH / Math.max(.01, Math.abs(Math.cos(q)))) / PW; sum.push(sum[i] + 1 / (1 + k * (need - 1))); }
      return l.map((f, i) => { const to = (i + .5 + (Math.random() - .5) * sway) / l.length * sum[N]; while (j < N - 1 && sum[j + 1] < to) j++; return a0 + (j + (to - sum[j]) / (sum[j + 1] - sum[j])) / N * w; });
    };
    // いちばん近い2人の間。1 なら、ちょうどふれない / d: 1人おきに内がわへずらす幅
    const room = (at, d) => {
      const p = at.map((a, i) => { const r = RING - i % 2 * d; return [Math.cos(a) * r, Math.sin(a) * r]; }); let m = 9;
      for (let i = 1; i < p.length; i++) for (let n = 0; n < i; n++) m = Math.min(m, Math.max(Math.abs(p[i][0] - p[n][0]) / PW, Math.abs(p[i][1] - p[n][1]) / PH)); return m;
    };
    let at = slots(0), deep = 0, open = 1;
    if (!sway) { // 間のとり方とずらす幅をいくつかためして、いちばん重ならない並びをえらぶ。それでもせまければ、体を少し小さくする
      let best = -9; for (const k of [0, .25, .5, .75, 1]) { const q = slots(k); for (let n = 0; n < 9; n++) { const m = room(q, n * .01), v = Math.min(m, 1.06) - n * .004; if (v > best + 1e-6) { best = v; at = q; deep = n * .01; open = m; } } }
    }
    UP = UP0 * clamp(open, .8, 1); l.forEach((f, i) => { f.row = i % 2 * deep; if (f.m === 'walk') f.a = at[i]; });
  }
  const gather = (right, left) => { openR = Math.max(FRONT, right || 0); openL = Math.max(FRONT, left || 0); lineUp(openR, openL, 0); }, scatter = () => lineUp(0, 0, .3)/* row も 0 にもどる */, shut = () => { talk.length = 0; later = null; }; // shut: いまの話をやめる
  /* 最初の画面のウェーブ:住人がふちに沿って順に手をあげてはねる。動く人たちなので、さわりたくなる */
  let wv = -1; const wave = () => { if (wv < 0) wv = 0; }, turnOf = a => (a % TAU + TAU) % TAU;
  function moveWave(dt) {
    if (wv < 0) return; const was = wv; wv += dt * 3.2;
    for (const f of folk) { const a = turnOf(f.a); if (f.m === 'walk' && a >= was && a < wv && f.hop <= 0) f.hop = 1; } if (wv > TAU) wv = -1;
  }
  const upper = () => { const l = folk.filter(f => f.m === 'walk' && Math.sin(f.a) < -.35); return l[(Math.random() * l.length) | 0]; }; // カップの上のほうにいる人をひとり
  function model() { // 見本の手が運ぶ住人をひとり選ぶ。カップの手前のほうの人が、立ちどまって待つ
    let best = null; for (const f of folk) if (f.m === 'walk' && f.fly < .1 && (!best || Math.cos(f.a - 1.9) > Math.cos(best.a - 1.9))) best = f; if (best) { best.stop = true; best.wait = 9; } return best;
  }
  /* 話している人、マウスの下の人、案内で紹介中の人(star: 残りの秒数)は、ひとまわり大きくなって立ちどまる。小さい画面でも顔が読め、だれが話しているか分かるように */
  let aimed = null; const point = f => { aimed = f; };
  function spotlight(s) { // 案内で「つまめる」と言っている間、いちばん手前(顔がまっすぐ見える所)の住人がはねる
    let best = null; for (const f of folk) { f.star = 0; if (f.m === 'walk' && (!best || Math.sin(f.a) > Math.sin(best.a))) best = f; } if (best) best.star = s;
  }
  /* 集合写真:画像カードにする1コマだけ、地上の住人みんなが画面の上を向き、手をあげて口をあける。返した関数を呼ぶと、もとに戻る */
  function pose(st) {
    const l = st.weather === 'parade' ? [] : folk.filter(f => f.m === 'walk' && f.fly < .1), was = l.map(f => [f.big, f.hop, f.way]); // 行進中は間がせまく、大きくすると重なるので、そのまま写す
    for (const f of l) { f.big = 1; f.hop = .5; } // hop が .5 のときは、手をあげていて、足は地面についている
    return () => l.forEach((f, i) => { f.big = was[i][0]; f.hop = was[i][1]; f.way = was[i][2]; });
  }
  let hello = 5, lastHi = null; // hello: つぎに手をふるまでの秒数
  const SEEN = ['あ、見えた?', 'やっと 目が合った', '手、ふってみるもんだ', '巨人が きづいた!', 'おーい、こっちこっち'];
  function moveFolk(dt, st) {
    march += dt * .22; upright = !!st.bottom; moveWave(dt);
    for (const [i, f] of folk.entries()) {
      f.star = Math.max(0, f.star - dt); const free = f.m === 'walk' && !upright && st.weather !== 'parade', near = free && (f.star > 0 || f === aimed || f === markF || (!st.intro && (talk.some(t => t.f === f) || byFinger(f)))); // 指がそばを通ると、くるっとこちらを向く。つまめる人だと分かるように
      /* st.intro: 最初の案内の間は吹き出しを出さないので、話している人も大きくしない(ひとりだけ理由なく大きく見えるため) */
      f.big += ((near ? 1 : 0) - f.big) * Math.min(1, dt * 10); f.up += ((st.weather === 'parade' || f.fly > .1 ? 0 : 1) - f.up) * Math.min(1, dt * 7);
      if (near) { f.stop = true; f.wait = Math.max(f.wait, .4); if (f.star > 0 && f.hop <= 0) f.hop = 1; }
      if (f.m !== 'walk') { airborne(f, dt); continue; }
      if (st.weather === 'parade' && !st.bottom && f.fly < .1) { // 一列にならんで行進
        let d = (march - i * .19 - f.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
        f.fly = 0; f.stop = false; f.d = 1; f.a += clamp(d * 2.2, -1, 1) * dt; f.hop = Math.max(0, f.hop - dt * 1.4); if (f.hop <= 0 && (i + Math.floor(T * 2.5)) % 2) f.hop = .5; continue;
      }
      if ((st.fest > 0 || st.choir > 0 || st.bout || st.party) && f.hop <= 0) f.hop = 1;
      const want = clamp((st.spin - .34) * 3.5, 0, 1); f.fly += (want - f.fly) * Math.min(1, dt * (want > f.fly ? 1.6 : 2.4));
      f.hop = Math.max(0, f.hop - dt * 1.6); f.wait -= dt;
      if (f.wait < 0) { f.wait = 2 + Math.random() * 5; if (Math.random() < .5) f.d *= -1; f.stop = Math.random() < .55; }
      f.a += (f.stop || st.watch || st.bottom ? 0 : f.d * f.s * dt * (1 + st.rain * 2)) * (1 - f.fly) + st.spinS * 3.4 * f.fly * dt;
      if (f !== markF && f.fly < .1) for (const o of folk) if (o !== f && o.m === 'walk') { // 重なると顔が見えないので、近づきすぎたら離れて歩く
        let d = (f.a - o.a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const gap = (st.bottom ? .08 : st.rain > .12 ? .38 : .34) - Math.abs(d); /* 雨の日は、傘のぶんだけ広くあける。底では、並んだまま */ if (gap <= 0) continue;
        const way = d > 0 || (d === 0 && folk.indexOf(o) < i) ? 1 : -1; f.a += way * gap * dt * 3; if (gap > .03) f.d = way;
      }
      if (st.bottom) { // のみほしたあと:手前(下)は底のシミのひとことを出す場所、左右は雲の席なので、あけておく
        let d = (f.a - Math.PI / 2) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const over = (d < 0 ? openR : openL) - Math.abs(d); if (over > 0) { const way = d < 0 ? -1 : 1; f.a += way * over * Math.min(1, dt * 6); f.d = way; }
      }
    }
    /* 静かなときは、ときどき だれかが巨人のほうを向いて手をふる(さわると返事をする)。お知らせ・吹き出し・出しもの・絵をかいている間は待つ */
    if (upright || st.intro || st.plain || markF || st.hush || still || st.watch || st.bout || st.party || st.choir > 0 || st.fest > 0 || st.gulp || st.spin > .3 || st.weather === 'parade' || talk.length || folk.some(f => f.star > 0) /* だれかが手をふっている間と、予報の答えを待っている間。重なると、待っていた返事(reply)が消える */) hello = Math.max(hello, 2);
    else if ((hello -= dt) <= 0) { hello = 5 + Math.random() * 5; const l = folk.filter(f => f.m === 'walk' && f.fly < .1 && f !== markF && f !== lastHi); if (l.length) { lastHi = l[(Math.random() * l.length) | 0]; lastHi.star = 1.9; lastHi.reply = null; hush(2.2); } }
    nextTalk -= dt;
    if (later) { later.t += dt; if (later.t > (later.keep ? 14 : 5)) later = null; else if (!wait()) { const l = later; later = null; nextTalk = Math.max(nextTalk, 2.6); say(l.text, l.who, true); } }
    else if (nextTalk < 0 && (still || talk.length)) nextTalk = .4;
    else if (nextTalk < 0) { nextTalk = 2.6 + Math.random() * 2; const w = CW.W_BY_ID[st.weather]; if (w) { let s = w.say[(Math.random() * w.say.length) | 0]; if (s === lastSay) s = w.say[(w.say.indexOf(s) + 1) % w.say.length]; lastSay = s; say(s); } }
    for (let i = talk.length - 1; i >= 0; i--) { talk[i].t += dt; if (still && talk[i].soft) talk[i].len = Math.min(talk[i].len, talk[i].t + .12); /* お知らせが出たら、うすい字を残さず、すぐ引っこめる */ if (talk[i].t > talk[i].len) talk.splice(i, 1); }
  }
  function fh(f) { return BASE + .004 + Math.abs(Math.sin(f.hop * Math.PI * 2)) * .022 * (f.hop > 0 ? 1 : 0) + f.fly * (.3 + Math.sin(T * 2 + f.p) * .13); }
  function spot(f, up) { // 住人の足もとから up だけ空よりの点
    if (upright && f.m === 'walk') { // 底では、体のまん中がふちの内がわにくるように立つ。up があるときは、頭の上(しゃべる所)
      const r = RING - (f.row || 0); put(.5 + Math.cos(f.a) * r, .5 + Math.sin(f.a) * r - Math.abs(Math.sin(f.hop * Math.PI * 2)) * (f.hop > 0 ? .035 : 0)); PY += folkS() * .96 - (up ? folkS() * UP * 1.7 : 0); return;
    }
    if (f.m === 'walk') { const j = f.hop > 0 ? Math.abs(Math.sin(f.hop * Math.PI * 2)) * f.up : 0; stand(f.a, fh(f) - j * .022 + up); PY -= j * R * .04; return; } // 立っている人は、輪のまん中へではなく、画面の上へはねる
    if (f.m === 'held') { put(f.x, f.y - up * .5); return; }
    const dx = f.x - .5, dy = f.y - .5, d = Math.hypot(dx, dy) + .001, r = Math.max(.01, d - up * .5); put(.5 + dx / d * r, .5 + dy / d * r);
  }
  const folkS = () => Math.max(upright ? 7 : 13, R * (upright ? .116 : .105)); // 背の高さは、この約1.65倍。大きくするときは、TOWN も上げる
  function label(text, x, y, bg, fg, x0, x1) { // 角ばった札。画面の外には出さない
    const big = R > 210, h = big ? 17 : 14; /* カップが大きい画面(PC)では、吹き出しや名札と同じく、字も大きくする。h: 札の高さの半分 */ c.font = '700 ' + (big ? 16 : 13) + 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + (big ? 26 : 20); if (x1 > x0) x = clamp(x, x0 + w / 2 + 6, x1 - w / 2 - 6);
    c.fillStyle = bg; c.fillRect(x - w / 2, y - h, w, h * 2); c.fillStyle = fg; c.fillText(text, x, y + 1); return { x0: x - w / 2, x1: x + w / 2, y0: y - h, y1: y + h };
  }
  /* 「つまんで」の目じるし。カップの左下にいる住人をひとり選び、立ちどまってもらう */
  let markF = null;
  function mark(on, x0, x1, y1, keep) { // y1: 札を出してよい下のはし(下のらんにかくれないように) / keep: 札は出さず、住人だけえらんで待たせる(main.js の drawCarry の手が運ぶ人)
    if (!on && !keep) { markF = null; return; }
    if (folk.some(f => f.m === 'held')) {
      if (!on) return;
      c.strokeStyle = '#ffd24a'; c.lineWidth = Math.max(2, R * .018); c.lineCap = 'round'; c.setLineDash([R * .06, R * .07]); c.lineDashOffset = -T * R * .15; c.beginPath(); c.arc(CX, CY, R * .42, 0, TAU); c.stroke(); c.setLineDash([]);
      label('ここで はなして!',CX, CY, '#ffd24a', '#2a1a14', x0, x1); return;
    }
    if (!markF || markF.m !== 'walk') { let best = -2; markF = null; for (const f of folk) if (f.m === 'walk') { const v = Math.cos(f.a - 2.3); if (v > best) { best = v; markF = f; } } }
    const f = markF; if (!f || f.fly > .12) return;
    f.stop = true; f.wait = Math.max(f.wait, .6); if (!on) return; spot(f, 0);
    /* 矢印と札は、カップの外(お皿の上)から住人を指す。内がわに出すと、家と水面をかくす */
    const nx = Math.cos(f.a), ny = Math.sin(f.a), d = folkS() * .75 + Math.abs(Math.sin(T * 4)) * 8, x = PX + nx * d, y = PY + ny * d;
    c.save(); c.translate(x, y); c.rotate(Math.atan2(-ny, -nx)); c.beginPath(); [[0, 0], [-12, -10], [-12, -4], [-26, -4], [-26, 4], [-12, 4], [-12, 10]].forEach(p => c.lineTo(p[0], p[1])); c.closePath();
    c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a1a14'; c.stroke(); c.fillStyle = '#ffd24a'; c.fill(); c.restore();
    label('まん中へ 運んで!', x + nx * 52, Math.min(y + ny * 56, y1 ? y1 - 20 : 1e9), '#ffd24a', '#2a1a14', x0, x1);
  }
  const marked = () => markF && markF.m === 'walk' && markF.fly < .1 && markF.px !== undefined ? { i: folk.indexOf(markF), x: markF.px, y: markF.py, s: folkS() * girth(markF) } : null; // えらんだ住人の番号、体のまん中(画面の位置)、大きさ
  /* 地上の住人の体の向き。ふだんは全員、頭を画面の上に向けて立つ(f.up が1)。横向きや逆さだと、つまめる人に見えないため。
     パレードと、嵐で飛ばされるときだけ、頭をカップのまん中へ向ける(f.up が0) */
  function facing(f) {
    let q = f.a - Math.PI / 2; q = Math.atan2(Math.sin(q), Math.cos(q)); if (!f.way || f.up < .05 || f.up > .98) f.way = q < 0 ? -1 : 1;
    if (Math.abs(q) > 2 && q * f.way < 0) q += f.way * TAU; /* 真上にいる人が、回っているとちゅうで逆まわりに変わらないように */ return q * (1 - f.up);
  }
  const MID = .8, girth = f => 1 + f.up * .1 + f.big * .26; // MID: 体のまん中の高さ(大きさ s の何倍か)。ここを軸に回る / girth: 地上の人の大きさ(folkS の何倍か)
  const inX = s => Math.min(s, folkS() * 1.1); // 大きくなっても、横の位置は内がわへずらさない(左右にいる人が、となりの家にかぶるため)
  function headAt(f) { // 顔の位置と体の大きさ [x, y, s]。はねている分は入れない(吹き出しがゆれないように)
    const hop = f.hop; f.hop = 0; spot(f, 0); f.hop = hop; const x = PX, y = PY, air = f.m !== 'walk';
    if (upright && !air) { const s = folkS() * UP; return [x, y - s * 1.12, s]; }
    const s = folkS() * (f.m === 'held' ? 1.5 : air ? 1.2 : girth(f)), co = Math.cos(f.a), si = Math.sin(f.a);
    if (f.m === 'held') return [x, y, s]; if (f.m === 'ride' && f.on && f.on.p) return [x, y - s * 1.16, s];
    if (!air && f.fly > .1) return [x - co * s * .6, y - si * s * .6, s];
    const q = air ? f.a - Math.PI / 2 : facing(f), n = s * (1.16 - MID); return [x - co * (air ? s : inX(s)) * MID + Math.sin(q) * n, y - si * s * MID - Math.cos(q) * n, s];
  }
  function drawFolk(st, sky) { // sky: true なら空にいる人だけ、false なら地上の人だけ、なければ全員
    const s0 = folkS(), row = [...folk.entries()]; if (upright) row.sort((p, q) => Math.sin(p[1].a) * (RING - (p[1].row || 0)) - Math.sin(q[1].a) * (RING - (q[1].row || 0))); // 底では、奥の人から順に描く。手前の人の顔に、奥の人の足がかからない
    for (const [i, f] of row) {
      if (sky !== undefined && (f.m !== 'walk' || f.fly > .1) !== sky) continue;
      const air = f.m !== 'walk', held = f.m === 'held', s = s0 * (held ? 1.5 : air ? 1.2 : upright ? UP : girth(f));
      const turned = !air && !upright && f.fly <= .1 && f.up > .01, rot = turned ? facing(f) : f.a - Math.PI / 2;
      spot(f, 0); c.save(); c.translate(PX, PY);
      if (held) { // つまんでいる箸
        c.lineCap = 'round'; for (const q of [-.05, .07]) { c.strokeStyle = '#6b2417'; c.lineWidth = s * .2; c.beginPath(); c.moveTo(q * s * 5, -s * .05); c.lineTo(s * (3 + q * 9), -s * 4.6); c.stroke(); c.strokeStyle = '#d8553c'; c.lineWidth = s * .07; c.stroke(); }
        c.rotate(f.sw + Math.sin(T * 9) * .08); c.translate(0, s * 1.05); f.px = PX; f.py = PY;
      } else if (upright && !air) { f.px = PX; f.py = PY - s * .7; }
      else if (turned) { const dx = -Math.cos(f.a) * inX(s) * MID, dy = -Math.sin(f.a) * s * MID; f.px = PX + dx; f.py = PY + dy; c.translate(dx, dy); c.rotate(rot); c.translate(0, s * MID); }
      else { f.px = PX - Math.cos(f.a) * s * .6; f.py = PY - Math.sin(f.a) * s * .6; if (f.m === 'ride' && f.on && f.on.p) { f.px = PX; f.py = PY - s * .6; c.rotate(Math.sin(T * 2 + f.p) * .1); } else c.rotate(f.a - Math.PI / 2 + (f.fly > .1 ? T * 5 * f.fly + f.p : f.m === 'fall' ? Math.sin(T * 2.6 + f.p) * .3 : 0)); }
      c.lineCap = 'round'; if (turned) { c.fillStyle = 'rgba(28,34,10,.3)'; c.beginPath(); c.ellipse(0, s * .06 + (f.hop > 0 ? Math.abs(Math.sin(f.hop * Math.PI * 2)) * f.up * R * .04 : 0), s * .46, s * .15, 0, 0, TAU); c.fill(); } // 足もとの影。はねても地面に残る
      if (f.m === 'fall') { // パラシュートがわりの傘
        c.strokeStyle = '#3a2015'; c.lineWidth = s * .08; c.beginPath(); c.moveTo(s * .3, -s * .7); c.lineTo(0, -s * 2.3); c.stroke();
        for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? '#fff8ea' : f.col; c.beginPath(); c.moveTo(0, -s * 2.6); c.arc(0, -s * 1.75, s * .95, Math.PI + k * Math.PI / 4, Math.PI + (k + 1) * Math.PI / 4); c.closePath(); c.fill(); }
      }
      const sw = air ? (f.m === 'ride' ? 0 : Math.sin(T * (held ? 20 : 7) + f.p) * .3) : f.stop || st.watch || upright ? 0 : Math.sin(T * 9 + f.p) * .2;
      const up = f.fly > .2 || f.hop > 0 || air ? -.35 : .12, hat = i % 3;
      // 1回目は明るい縁取り、2回目が本体。暗い町の前でも人だと分かるように
      for (const o of [s * .17, 0]) {
        const col = x => o ? '#fff6e0' : x;
        c.strokeStyle = col('#a9683f'); c.lineWidth = s * .2 + o; /* 足が地面と同じ暗い色だと、ふちだけの抜けがらに見える */ c.beginPath(); c.moveTo(0, -s * .42); c.lineTo(-s * .15 - sw * s, 0); c.moveTo(0, -s * .42); c.lineTo(s * .15 + sw * s, 0); c.stroke();
        c.strokeStyle = col(f.col); c.lineWidth = s * .13 + o; c.beginPath(); c.moveTo(-s * .4, -s * (.68 - up)); c.lineTo(0, -s * .76); c.lineTo(s * .4, -s * (.68 - up)); c.stroke();
        c.lineWidth = s * .38 + o; c.beginPath(); c.moveTo(0, -s * .46); c.lineTo(0, -s * .74); c.stroke();
        c.fillStyle = col('#f9d8b2'); c.beginPath(); c.arc(0, -s * 1.16, s * .38 + o / 2, 0, TAU); c.fill(); // 顔は大きめ。小さい画面でも表情が分かるように
        if (hat === 1) { c.fillStyle = col('#f2c24a'); c.beginPath(); c.ellipse(0, -s * 1.36, s * .56 + o / 2, s * .11 + o / 2, 0, 0, TAU); c.arc(0, -s * 1.38, s * .3 + o / 2, Math.PI, 0); c.fill(); } // 麦わら帽子
        else { c.fillStyle = col(hat ? '#d23c26' : '#4a2a1a'); c.beginPath(); c.arc(0, -s * 1.24, s * .37 + o / 2, Math.PI, 0); c.closePath(); c.fill(); if (hat) c.fillRect(0, -s * 1.31 - o / 2, s * .57 + o / 2, s * .09 + o); }
      }
      let gx = 0, gy = 0; // 地上の住人は、巨人の指(底ではシミ)のほうへ顔を向ける
      if (!air && f.fly < .1) { const q = upright ? 0 : rot, dx = CX + (lookX - .5) * 2 * R - f.px, dy = CY + (lookY - .5) * 2 * R - f.py, l = Math.hypot(dx, dy) + 1, co = Math.cos(q), si = Math.sin(q); gx = (dx * co + dy * si) / l * s * (upright ? .16 : .11); gy = (dy * co - dx * si) / l * s * (upright ? .09 : .04); }
      c.translate(gx, gy);
      const er = Math.max(1, s * (upright ? .082 : .075)), ey = -s * 1.1; c.fillStyle = '#f2937f'; c.beginPath(); c.arc(-s * .25, -s * 1.0, s * .07, 0, TAU); c.arc(s * .25, -s * 1.0, s * .07, 0, TAU); c.fill();
      c.fillStyle = c.strokeStyle = '#2a1a14'; c.beginPath(); c.arc(-s * .14, ey, er, 0, TAU); c.arc(s * .14, ey, er, 0, TAU); c.fill();
      if (held || f.hop > 0 || talk.some(t => t.f === f && Math.sin(t.t * 22) > 0)) { c.beginPath(); c.arc(0, -s * .94, s * .075, 0, TAU); c.fill(); } // つままれたとき、はねたとき、話しているときは口をあける
      else { c.lineWidth = Math.max(.9, s * .05); c.beginPath(); c.arc(0, -s * 1.0, s * .09, .3, Math.PI - .3); c.stroke(); }
      c.translate(-gx, -gy);
      if (air) { /* 傘とマフラーは地上だけ */ }
      else if (st.weather === 'parade' && !upright) { // 先頭は旗、あとはラッパと太鼓。底では、となりの人の顔にかかるので、しまう
        if (i === 0) {
          c.strokeStyle = '#fff6e0'; c.lineWidth = s * .1; c.beginPath(); c.moveTo(-s * .4, -s * .6); c.lineTo(-s * .4, -s * 2.9); c.stroke();
          const w = Math.sin(T * 5) * s * .12; c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-s * .4, -s * 2.9); c.quadraticCurveTo(s * .2, -s * 2.9 + w, s * .9, -s * 2.8); c.lineTo(s * .9, -s * 1.95); c.quadraticCurveTo(s * .2, -s * 2.05 + w, -s * .4, -s * 2.05); c.closePath(); c.fill();
          c.fillStyle = c.strokeStyle = '#2a1a14'; c.beginPath(); c.arc(s * .08, -s * 2.5, s * .07, 0, TAU); c.arc(s * .42, -s * 2.5, s * .07, 0, TAU); c.fill(); c.lineWidth = s * .07; c.beginPath(); c.arc(s * .25, -s * 2.38, s * .14, .2, Math.PI - .2); c.stroke();
        } else if (i % 3 === 1) { c.strokeStyle = c.fillStyle = '#f2b52c'; c.lineWidth = s * .12; c.beginPath(); c.moveTo(-s * .15, -s * .95); c.lineTo(-s * .75, -s * 1.12); c.stroke(); c.beginPath(); c.moveTo(-s * .6, -s * 1.08); c.lineTo(-s * 1.02, -s * 1.42); c.lineTo(-s * .92, -s * .92); c.closePath(); c.fill(); }
        else if (i % 3 === 2) { c.fillStyle = '#fff6e0'; c.fillRect(-s * .42, -s * .74, s * .6, s * .46); c.fillStyle = '#d23c26'; c.fillRect(-s * .42, -s * .64, s * .6, s * .26); }
      }
      else if (st.rain > .12 && f.fly < .3) { // 傘。顔が見えるように、柄は体の横、布は頭の上
        c.strokeStyle = '#3a2015'; c.lineWidth = s * .09; c.beginPath(); c.moveTo(s * .5, -s * .5); c.lineTo(s * .5, -s * 1.45); c.stroke(); // 布は平たくして、うしろの建物にかからないようにする
        c.fillStyle = f.col; c.strokeStyle = '#fff6e0'; c.lineWidth = s * .1; c.lineJoin = 'round'; c.beginPath(); c.ellipse(s * .1, -s * 1.42, s * .78, s * .5, 0, Math.PI, TAU); c.closePath(); c.fill(); c.stroke();
        c.lineWidth = s * .06; c.beginPath(); for (const m of [-1, 1]) { c.moveTo(s * .1, -s * 1.9); c.quadraticCurveTo(s * (.1 + m * .3), -s * 1.74, s * (.1 + m * .28), -s * 1.42); } c.stroke();
      }
      else if (st.heat < -.17 || st.snow > .12) { c.strokeStyle = '#d8402a'; c.lineWidth = s * .15; c.beginPath(); c.moveTo(-s * .2, -s * .74); c.lineTo(s * .22, -s * .74); c.lineTo(s * .42, -s * .48); c.stroke(); }
      c.restore();
    }
  }
  /* 個展のポスターに立つ住人。i は住人の番号で、服の色も帽子も drawFolk と同じ。g に、足もと (x, y)、大きさ s で描く。
     up: 両手をあげる / talk: 口をあける。目は、上に飾られた絵を見ている。体の形を直すときは drawFolk とそろえる */
  function guestArt(g, i, x, y, s, up, talk) {
    const hat = i % 3, arm = up ? -.35 : .12; g.save(); g.translate(x, y); g.lineCap = 'round'; g.fillStyle = 'rgba(30,14,6,.35)'; g.beginPath(); g.ellipse(0, s * .06, s * .5, s * .13, 0, 0, TAU); g.fill();
    for (const o of [s * .17, 0]) { // 1回目は明るい縁取り、2回目が本体
      const col = q => o ? '#fff6e0' : q; g.strokeStyle = col('#a9683f'); g.lineWidth = s * .2 + o; g.beginPath(); g.moveTo(0, -s * .42); g.lineTo(-s * .15, 0); g.moveTo(0, -s * .42); g.lineTo(s * .15, 0); g.stroke();
      g.strokeStyle = col(COL[i % 7]); g.lineWidth = s * .13 + o; g.beginPath(); g.moveTo(-s * .4, -s * (.68 - arm)); g.lineTo(0, -s * .76); g.lineTo(s * .4, -s * (.68 - arm)); g.stroke(); g.lineWidth = s * .38 + o; g.beginPath(); g.moveTo(0, -s * .46); g.lineTo(0, -s * .74); g.stroke();
      g.fillStyle = col('#f9d8b2'); g.beginPath(); g.arc(0, -s * 1.16, s * .38 + o / 2, 0, TAU); g.fill();
      if (hat === 1) { g.fillStyle = col('#f2c24a'); g.beginPath(); g.ellipse(0, -s * 1.36, s * .56 + o / 2, s * .11 + o / 2, 0, 0, TAU); g.arc(0, -s * 1.38, s * .3 + o / 2, Math.PI, 0); g.fill(); }
      else { g.fillStyle = col(hat ? '#d23c26' : '#4a2a1a'); g.beginPath(); g.arc(0, -s * 1.24, s * .37 + o / 2, Math.PI, 0); g.closePath(); g.fill(); if (hat) g.fillRect(0, -s * 1.31 - o / 2, s * .57 + o / 2, s * .09 + o); }
    }
    g.translate((540 - x) / 540 * s * .09, -s * .03); g.fillStyle = '#f2937f'; g.beginPath(); g.arc(-s * .25, -s, s * .07, 0, TAU); g.arc(s * .25, -s, s * .07, 0, TAU); g.fill();
    g.fillStyle = g.strokeStyle = '#2a1a14'; g.beginPath(); g.arc(-s * .14, -s * 1.1, s * .075, 0, TAU); g.arc(s * .14, -s * 1.1, s * .075, 0, TAU); g.fill();
    g.beginPath(); if (talk || up) { g.arc(0, -s * .94, s * .08, 0, TAU); g.fill(); } else { g.lineWidth = s * .05; g.arc(0, -s, s * .09, .3, Math.PI - .3); g.stroke(); } g.restore();
  }
  /* 吹き出し(遊んでいる間も、結果画面も同じ)。話し手の頭の、すぐ上か すぐ横にくっつける。離れた所へは出さないので、しっぽはいつも短い */
  let TALK_F = '', LH = 17; /* 字の大きさと行の高さ。カップが大きい画面(PC)では、字も大きくする(drawTalk が入れる) */ let edge = null; // edge: 吹き出しを出せる範囲と、よけたいもの(drawTalk が毎コマ入れる)
  function fold(s) { // 長いせりふは、ことばの切れ目で2行にする
    if (s.length < 11) return [s]; let at = 0, bd = s.length * .28; for (let i = 2; i < s.length - 2; i++) if (/[、。 」?!]/.test(s[i]) && !/[、。 」?!]/.test(s[i + 1])) { const d = Math.abs(i + 1 - s.length / 2); if (d < bd) { bd = d; at = i + 1; } }
    return at ? [s.slice(0, at).trim(), s.slice(at).trim()] : [s];
  }
  function slim(s) { // 短いせりふを、せまい所にも入る2行にする(「番台の / トメです」)。切れ目がなければ null
    if (s.length < 6 || s.length > 14) return null; let at = 0, bd = s.length * .3;
    for (let i = 2; i <= s.length - 2; i++) if ((/[、。 」?!]/.test(s[i - 1]) && !/[、。 」?!]/.test(s[i])) || (/[のはがをに]/.test(s[i - 1]) && !/[ぁ-ん、。 」?!]/.test(s[i]))) { const d = Math.abs(i - s.length / 2); if (d < bd) { bd = d; at = i; } }
    return at ? [s.slice(0, at).trim(), s.slice(at).trim()] : null;
  }
  const folds = s => { const l = [fold(s)], q = l[0].length < 2 ? slim(s) : null; if (q) l.push(q); return l; }; // 折り方の候補。beside が、重ならないほうを選ぶ
  function beside(f, alts, was) { // いちばん重ならない置き方 { x, y, w, h, side, cost, lines }。side: 0 頭の上 / -1 左 / 1 右。was: いま出ている置き方(行ったり来たりしないように、少しひいきする)
    c.font = TALK_F; const [fx, fy, s] = headAt(f), hr = s * .56; let lines = alts[0], w = 0, h = 0;
    const face = (x, y, z, k) => ({ x0: x - z * .45, x1: x + z * .45, y0: y - z * .5, y1: y + z * .45, k }), rects = edge.avoid.filter(Boolean).concat([face(fx, fy, s, 6)], folk.filter(q => q !== f && q.m === 'walk').map(q => { const e = headAt(q); return face(e[0], e[1], e[2], 2.5); }));
    if (f.m === 'fall') rects.push(face(fx - Math.cos(f.a) * s * .8, fy - Math.sin(f.a) * s * .8, s * 2, 3)); // 傘
    if (!upright) for (const o of b) if (o.on && o.g > .6) { land(o.x0, o.y0 - o.H * o.z * .25); const z = R * o.w * o.k * .3; rects.push({ x0: PX - z, x1: PX + z, y0: PY - z, y1: PY + z, k: .15 }); } // 家も、なるべくかくさない
    let best = null, n = 0; const go = (x, y, side, bias) => {
      const key = ++n; if (key === was) bias -= 400;
      x = clamp(x, edge.x0 + w / 2 + 5, edge.x1 - w / 2 - 5); y = clamp(y, edge.y0 + h / 2 + 2, edge.y1 - h / 2 - 4); let cost = bias;
      for (const q of rects) { const over = Math.max(0, Math.min(x + w / 2, q.x1) - Math.max(x - w / 2, q.x0)) * Math.max(0, Math.min(y + h / 2, q.y1) - Math.max(y - h / 2, q.y0)); if (over > 0) cost += over * (q.k || 1) + (q.k > 2 ? 400 : 0); } // 顔には、少しかかるだけでも大きく減点する
      if (!best || cost < best.cost) best = { x, y, w, h, side, cost, fx, fy, hr, key, lines };
    };
    alts.forEach((l, i) => {
      lines = l; w = Math.max(...l.map(q => c.measureText(q).width)) + 20; h = 9 + l.length * LH; const b0 = i * 30;
      for (const m of [0, -1, 1]) go(fx + m * (w / 2 - 16), fy - hr - 5 - h / 2, 0, b0 + Math.abs(m) * 20);
      for (const m of [-1, 1]) for (const v of [0, -.25, .25, -.5, .5]) go(fx + m * (hr + 7 + w / 2), fy + v * h, m, b0 + 60 + Math.abs(v) * 20);
    });
    return best;
  }
  function bubble(x, y, w, h, rim) { // rim: 中をぬらず、ふちの線だけ引く
    const l = x - w / 2, t = y - h / 2, r = 10; c.beginPath(); c.moveTo(l + r, t); c.arcTo(l + w, t, l + w, t + h, r); c.arcTo(l + w, t + h, l, t + h, r); c.arcTo(l, t + h, l, t, r); c.arcTo(l, t, l + w, t, r); c.closePath(); if (rim) c.stroke(); else c.fill();
  }
  function drawNear() {
    for (const t of talk) {
      const p = beside(t.f, t.alts || (t.alts = folds(t.text)), t.key), l = p.lines; t.key = p.key; c.globalAlpha = clamp(Math.min(t.t * 9, (t.len - t.t) * 12), 0, 1); c.fillStyle = '#fffaf0'; c.strokeStyle = '#7a5a44'; c.lineWidth = 3; c.lineJoin = 'round'; bubble(p.x, p.y, p.w, p.h, true); c.beginPath(); // 皿と同じ生成り色なので、ふちの線で浮き立たせる
      if (p.side) { const e = p.x - p.side * (p.w / 2 - 4), v = clamp(p.fy, p.y - p.h / 2 + 11, p.y + p.h / 2 - 11); c.moveTo(p.fx + p.side * p.hr, p.fy); c.lineTo(e, v - 5); c.lineTo(e, v + 5); }
      else { const e = p.y + p.h / 2 - 4, v = clamp(p.fx, p.x - p.w / 2 + 15, p.x + p.w / 2 - 15); c.moveTo(p.fx, Math.max(e + 5, p.fy - p.hr)); c.lineTo(v - 5, e); c.lineTo(v + 5, e); }
      c.closePath(); c.stroke(); c.fill(); bubble(p.x, p.y, p.w, p.h); c.fillStyle = '#2a1a14'; c.textAlign = 'center'; c.textBaseline = 'middle'; l.forEach((q, i) => c.fillText(q, p.x, p.y + 1 + (i - (l.length - 1) / 2) * LH));
    }
    c.globalAlpha = 1;
  }
  function drawTalk(x0, x1, y0, y1, avoid) { // avoid: 吹き出しを重ねたくない札
    const big = R > 210; LH = big ? 21 : 17; TALK_F = '700 ' + (big ? 16 : 13) + 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif'; edge = { x0, x1, y0, y1, avoid: avoid || [] }; drawNear();
  }

  /* ---- 空 ---- */
  const stars = Array.from({ length: 90 }, () => ({ a: rand() * TAU, h: 1 - Math.sqrt(rand()) * .86, s: .5 + rand() * 1.4, p: rand() * 9 }));
  const drops = Array.from({ length: 130 }, () => ({ a: rand() * TAU, h: rand() })), flakes = Array.from({ length: 170 }, () => ({ a: rand() * TAU, h: rand(), s: .5 + rand(), p: rand() * 9 }));
  const bubbles = [], bolts = [], shoots = []; let flash = 0, lastBolt = -9;
  const dim = { aurora: 0, rainbow: 0, neko: 0, fest: 0, sea: 0, wet: 0, carry: 0 }; // wet: 水たまり。雨がやんでも、しばらく残る / carry: 住人を運ぶ手本の間、虹をうすくする強さ

  /* ---- 深海のくじら ---- */
  const WH = .56; let wa = 1, whaleT = 0;
  function whaleShape(g, t) { // 左をむいた、大きさ1のくじら
    const w = Math.sin(t * 2.2), ty = w * .08; g.lineJoin = g.lineCap = 'round';
    const body = () => { g.beginPath(); g.moveTo(-1, .08); g.bezierCurveTo(-1.02, -.5, -.4, -.62, .1, -.44); g.bezierCurveTo(.5, -.3, .75, -.2, 1, -.2 + ty); g.lineTo(1, -.08 + ty); g.bezierCurveTo(.75, .1, .5, .42, 0, .5); g.bezierCurveTo(-.5, .58, -.98, .5, -1, .08); g.closePath(); };
    g.save(); g.translate(.96, -.14 + ty); g.rotate(-.15 + w * .3); g.fillStyle = '#2f639c'; g.beginPath(); g.moveTo(-.08, -.07); g.bezierCurveTo(.12, -.12, .14, -.42, .42, -.5); g.bezierCurveTo(.48, -.2, .34, -.03, .22, .01); g.bezierCurveTo(.36, .08, .46, .24, .38, .48); g.bezierCurveTo(.12, .38, .1, .12, -.08, .07); g.closePath(); g.fill(); g.restore();
    body(); g.fillStyle = '#3f80bd'; g.fill();
    g.save(); body(); g.clip(); g.fillStyle = '#e8f2f6'; g.beginPath(); g.ellipse(-.45, .52, .82, .36, -.1, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(63,128,189,.55)'; g.lineWidth = .03; g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(-1, .3 + i * .08); g.quadraticCurveTo(-.5, .42 + i * .07, .15, .34 + i * .05); } g.stroke();
    g.fillStyle = 'rgba(255,246,214,.75)'; for (const p of [[-.3, -.36, .035], [-.05, -.24, .05], [.2, -.3, .03], [.4, -.12, .04], [-.12, -.42, .02], [.62, -.12, .025]]) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); } g.restore();
    g.save(); g.translate(-.12, .32); g.rotate(-.5 + Math.sin(t * 1.6) * .28); g.fillStyle = '#2f639c'; g.beginPath(); g.ellipse(0, .24, .12, .32, 0, 0, TAU); g.fill(); g.restore();
    g.fillStyle = '#13233c'; g.beginPath(); g.arc(-.64, .02, .065, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-.665, -.005, .022, 0, TAU); g.fill();
    g.strokeStyle = '#13233c'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.97, .18); g.quadraticCurveTo(-.76, .3, -.54, .17); g.stroke();
    g.fillStyle = 'rgba(247,150,160,.6)'; g.beginPath(); g.ellipse(-.48, .1, .08, .05, 0, 0, TAU); g.fill();
  }
  const whaleAt = () => [.5 + Math.cos(wa) * .5 * (1 - WH), .5 + Math.sin(wa) * .5 * (1 - WH)];
  function whaleHit(x, y) { if (dim.sea < .6) return false; const p = whaleAt(); return Math.hypot(p[0] - x, p[1] - y) < .14; }
  function spout() { // 潮をふく。空(まん中)へむかって上がる
    if (whaleT > 0) return false; whaleT = 2.6; const p = whaleAt(), nx = -Math.cos(wa), ny = -Math.sin(wa);
    for (let i = 0; i < 34 && splashes.length < 90; i++) { const v = .12 + Math.random() * .34, q = (Math.random() - .5) * .24; splashes.push({ x: p[0] + nx * .06, y: p[1] + ny * .06, vx: nx * v - ny * q, vy: ny * v + nx * q, t: 0, l: .5 + Math.random() * .6, r: .005 + Math.random() * .01, col: Math.random() < .5 ? '#e6f7ff' : '#9fdcf5' }); }
    say(line1('whale')); return true;
  }
  function drawSea() {
    const k = dim.sea; if (k < .02) return; let q = c.createRadialGradient(CX, CY, 0, CX, CY, R); q.addColorStop(0, 'rgba(84,196,224,.6)'); q.addColorStop(.4, 'rgba(20,104,160,.58)'); q.addColorStop(1, 'rgba(6,30,76,.62)');
    c.globalAlpha = k; c.fillStyle = q; c.fillRect(CX - R, CY - R, R * 2, R * 2);
    c.globalCompositeOperation = 'lighter'; q = c.createRadialGradient(CX, CY, 0, CX, CY, R * .9); q.addColorStop(0, 'rgba(150,226,240,.3)'); q.addColorStop(1, 'rgba(150,226,240,0)'); c.fillStyle = q; // 水面からさす光
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + T * .05 + Math.sin(T * .5 + i * 2) * .12, w = .08 + Math.sin(T * .7 + i) * .04; c.beginPath(); c.moveTo(CX, CY); c.arc(CX, CY, R * .9, a - w, a + w); c.closePath(); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  function drawWhale() {
    const k = dim.sea; if (k < .05) return; const jump = whaleT > 2 ? Math.sin((2.6 - whaleT) / .6 * Math.PI) : 0; warp(wa, WH + jump * .06 + Math.sin(T * .8) * .012);
    const z = R * .34 * (.7 + .3 * k); c.save(); c.globalAlpha = Math.min(1, k * 1.2); c.translate(PX, PY); c.rotate(wa - Math.PI / 2 + jump * .25 + Math.sin(T * .9) * .05); c.scale(z * (1 + jump * .08), z * (1 - jump * .05)); whaleShape(c, T); c.restore();
  }

  /* ---- 花火。中心にむかって上がり、上(まん中がわ)をむいて開く ---- */
  const shells = []; let fireT = 0;
  const SMILE = [], HEART = []; for (let i = 0; i < 20; i++) SMILE.push([Math.cos(i / 20 * TAU), Math.sin(i / 20 * TAU)]); SMILE.push([-.36, -.24], [.36, -.24]); for (let i = 0; i < 7; i++) { const q = .35 + i / 6 * (Math.PI - .7); SMILE.push([Math.cos(q) * .55, .05 + Math.sin(q) * .5]); }
  for (let i = 0; i < 26; i++) { const q = i / 26 * TAU; HEART.push([Math.pow(Math.sin(q), 3), -(13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)) / 16]); }
  function launch(a) { if (shells.length < 12) shells.push({ a, h: .4 + Math.random() * .42, t: 0, hue: (Math.random() * 360) | 0, k: Math.random() < .42 ? 0 : 1 + (Math.random() * 3 | 0), r: .13 + Math.random() * .07, pop: false }); }
  function moveShells(dt, st) {
    if ((st.fest > 0 && st.night > .12) || st.all > 0) { fireT -= dt; if (fireT <= 0) { fireT = .3 + Math.random() * .45; launch(Math.random() * TAU); } }
    for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.t += dt; if (!s.pop && s.t >= .8) { s.pop = true; CW.audio.play('pop', .45 + s.r * 2); } if (s.t > 2.5) shells.splice(i, 1); }
  }
  function drawShells() {
    for (const s of shells) {
      if (s.t < .8) { const k = s.t / .8, h = lerp(TOWN, s.h, 1 - (1 - k) * (1 - k)); warp(s.a, Math.max(TOWN, h - .09)); const x = PX, y = PY; warp(s.a, h); c.strokeStyle = '#ffe2a0'; c.lineWidth = R * .013; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(PX, PY); c.stroke(); continue; }
      const t = s.t - .8, e = 1 - Math.exp(-t * 4.5), z = s.r * 2 * R * e, al = clamp(1.35 - t / 1.25, 0, 1), d = R * .014 * (.6 + al * .6); if (al <= 0) continue;
      warp(s.a, s.h); c.save(); c.translate(PX, PY); c.rotate(s.a - Math.PI / 2); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      if (t < .4) { c.globalAlpha = (1 - t / .4) * .28; c.fillStyle = `hsl(${s.hue},90%,70%)`; c.beginPath(); c.arc(0, 0, z * 1.15 + 1, 0, TAU); c.fill(); } c.globalAlpha = al;
      const dots = (l, col, m) => { c.fillStyle = col; c.beginPath(); for (const p of l) { const x = p[0] * z * m, y = p[1] * z * m + t * t * R * .03; c.moveTo(x + d, y); c.arc(x, y, d, 0, TAU); } c.fill(); };
      if (s.k === 2) { dots(SMILE, `hsl(${s.hue},95%,68%)`, 1); dots(SMILE.slice(20), '#fff4b8', 1); }
      else if (s.k === 3) { dots(HEART, `hsl(${330 + s.hue % 40},95%,68%)`, 1); dots(HEART, '#ffd9e4', .55); }
      else if (s.k === 1) { c.strokeStyle = '#ffcf70'; c.lineWidth = d * 1.1; c.beginPath(); for (let i = 0; i < 18; i++) { const q = i / 18 * TAU, x = Math.cos(q) * z, y = Math.sin(q) * z, fall = t * R * .13; c.moveTo(x * .35, y * .35 + fall * .1); c.quadraticCurveTo(x * .9, y * .9, x * 1.12, y * 1.12 + fall); } c.stroke(); }
      else for (const [n, m, h] of [[20, 1, 0], [12, .56, 70]]) { c.strokeStyle = `hsl(${s.hue + h},95%,66%)`; c.lineWidth = d * 1.5; c.beginPath(); for (let i = 0; i < n; i++) { const q = i / n * TAU, co = Math.cos(q) * z * m, si = Math.sin(q) * z * m, g = t * t * R * .04; c.moveTo(co * (.55 + e * .3), si * (.55 + e * .3) + g); c.lineTo(co, si + g); } c.stroke(); }
      c.restore();
    }
  }

  /* ---- 雲ネコ ---- */
  let petT = 0, lookX = .5, lookY = .5; const hearts = [];
  let lookT = -9; function look(x, y) { lookX = x; lookY = y; lookT = T; }
  const byFinger = f => T - lookT < 1.1 && Math.hypot(.5 + Math.cos(f.a) * .45 - lookX, .5 + Math.sin(f.a) * .45 - lookY) < .15; // 指やマウスが、いま そばを通ったか
  const catHere = () => dim.neko > .6, onCat = (x, y) => catHere() && Math.hypot((x - .5) / .18, (y - .5) / .14) < 1;
  function pet(x, y, dt) { petT = .5; if (Math.random() < dt * 7 && hearts.length < 24) hearts.push({ x: x + (Math.random() - .5) * .1, y: y - .02, t: 0, s: .6 + Math.random() * .7 }); }
  function drawCat() {
    const k = dim.neko; if (k < .02) return;
    put(.5 + Math.sin(T * .4) * .015, .5 + Math.cos(T * .33) * .015);
    const s = R * .36 * (.6 + .4 * k), happy = petT > 0, blink = Math.sin(T * .9) > .985; let ex = (lookX - .5) * 2, ey = (lookY - .5) * 2; const el = Math.max(1, Math.hypot(ex, ey)); ex = ex / el * .07; ey = ey / el * .07;
    c.save(); c.translate(PX, PY); c.rotate(Math.sin(T * .5) * .06 + lean * .8 + (happy ? Math.sin(T * 9) * .02 : 0)); c.scale(s, s * (1 + Math.sin(T * 1.4) * .015)); c.globalAlpha = Math.min(1, k * 1.1); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [dy, col] of [[.09, 'rgba(120,132,160,.55)'], [0, '#fffaf2']]) {
      c.fillStyle = col; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m * .98, -.2 + dy); c.quadraticCurveTo(m * 1.02, -.95 + dy, m * .84, -1.12 + dy); c.quadraticCurveTo(m * .5, -1 + dy, m * .22, -.6 + dy); c.closePath(); c.fill(); }
      c.beginPath(); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, x = Math.cos(a) * .82, y = Math.sin(a) * .62 + dy, r = .27 + Math.sin(T * 1.3 + i * 2.2) * .02; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.moveTo(.85, dy); c.ellipse(0, dy, .85, .66, 0, 0, TAU); c.fill();
    }
    c.fillStyle = '#f5b3b0'; for (const m of [-1, 1]) { c.beginPath(); c.moveTo(m * .84, -.48); c.lineTo(m * .8, -.92); c.lineTo(m * .5, -.68); c.closePath(); c.fill(); c.beginPath(); c.ellipse(m * .62, .2, .15, .09, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#3a2a2a'; c.lineWidth = .05;
    for (const m of [-1, 1]) {
      const x = m * .38, y = -.06;
      if (happy || blink) { c.beginPath(); c.arc(x, y + .06, .14, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else { c.fillStyle = '#ffd24a'; c.beginPath(); c.ellipse(x, y, .16, .18, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#2a1a1a'; c.beginPath(); c.ellipse(x + ex, y + ey, .065, .12, 0, 0, TAU); c.fill(); }
      c.lineWidth = .025; c.beginPath(); c.moveTo(m * .72, .1); c.lineTo(m * 1.2, .02); c.moveTo(m * .72, .22); c.lineTo(m * 1.2, .27); c.stroke(); c.lineWidth = .05;
    }
    c.fillStyle = '#e8848a'; c.beginPath(); c.moveTo(-.07, .15); c.lineTo(.07, .15); c.lineTo(0, .23); c.closePath(); c.fill();
    c.beginPath(); c.arc(-.09, .25, .09, .1, Math.PI * .95); c.moveTo(.18, .26); c.arc(.09, .25, .09, .1, Math.PI * .95); c.stroke();
    c.restore();
  }

  /* ---- 雷まつりのちょうちん ---- */
  /* カップのふちの、すぐ外がわ(お皿の上)に、ぐるっとかける。水面の中にかけると、建物と雲にかさなって混み合う。
     まん中からの長さは、カップの半径の 1.13 倍。「チンッ」の音階の丸(1.045倍、45度ごと)とは、向きをずらしてあるので重ならない。
     数は8つ。取っ手とスプーンのない向きで、はばのせまい画面でも、左右のはしで切れない。数をかえるときは、この3つを確かめる。main.js が、カップの中身より先に呼ぶ */
  let lampK = 1; // 上の2つの明るさ。お知らせ(news)が出ている間は、札の下から半分だけのぞいて見えるので、消しておく
  function drawLanterns(news) {
    const k = dim.fest; if (k < .02) return; lampK += ((news ? 0 : 1) - lampK) * .2; const N = 8, z = R * .05; /* .055 をこえると、まわりの明かりが画面の左右のはしで切れる */ c.save(); c.globalAlpha = k; c.strokeStyle = 'rgba(60,28,14,.8)'; c.lineWidth = Math.max(1, R * .008); c.lineJoin = 'round'; c.beginPath();
    for (let i = 0; i <= N * 8; i++) { const a = i / N / 8 * TAU, r = R * (1.094 + .026 * Math.abs(Math.sin(a * N / 2))); c.lineTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r); } c.stroke(); // ひも。ちょうちんの所で外へたるむ
    for (let i = 0; i < N; i++) {
      const a = (i + .5) / N * TAU, on = (i + (T * 2 | 0)) % 2; c.save(); if (i === 5 || i === 6) c.globalAlpha = k * lampK; c.translate(CX + Math.cos(a) * R * 1.13, CY + Math.sin(a) * R * 1.13); c.rotate(Math.sin(T * 4 + i) * .16);
      if (on) { c.fillStyle = 'rgba(255,196,70,.4)'; c.beginPath(); c.arc(0, 0, z * 1.7, 0, TAU); c.fill(); } // ともっている間の、まわりの明かり
      c.fillStyle = on ? '#ffd24a' : ['#e8503c', '#f08a2c', '#3f9a92', '#dd6f88'][i % 4]; c.strokeStyle = '#2a1410'; c.lineWidth = Math.max(1, R * .007); c.beginPath(); c.ellipse(0, 0, z, z * 1.2, 0, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(42,20,16,.45)'; c.lineWidth = Math.max(.8, R * .005); c.beginPath(); for (const m of [-.45, 0, .45]) { const w = z * Math.sqrt(1 - m * m / 1.44) * .94; c.moveTo(-w, z * m); c.quadraticCurveTo(0, z * (m + .16), w, z * m); } c.stroke(); // 紙のひだ。ないと、ただの丸に見える
      c.fillStyle = '#2a1410'; c.fillRect(-z * .5, -z * 1.42, z, z * .34); c.fillRect(-z * .5, z * 1.08, z, z * .34); c.restore();
    }
    c.restore();
  }

  /* ---- 台風で飛ぶもの ---- */
  const junk = ['shirt', 'brolly', 'sign', 'chikuwa', 'bucket', 'fish', 'hat', 'news', 'daikon', 'shirt'].map((k, i) => ({ k, a: i * 2.4, h: .2 + (i * .37 % 1) * .52, s: .75 + rand() * .5, r: rand() * 6, col: COL[i % 7] }));
  function drawJunk(st) {
    const n = clamp((st.spin - .24) * 5, 0, 1) * junk.length; if (n < .3) return;
    for (let i = 0; i < n; i++) {
      const j = junk[i]; warp(j.a, j.h + Math.sin(T * 1.7 + i) * .05); c.save(); c.translate(PX, PY); c.rotate(j.r); const z = R * .055 * Math.min(1, n - i); c.scale(z, z); c.fillStyle = j.col; c.strokeStyle = '#2a1a14'; c.lineWidth = .12; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath();
      switch (j.k) {
        case 'shirt': [[-.4, -.8], [-1.1, -.4], [-.85, .05], [-.5, -.1], [-.5, .9], [.5, .9], [.5, -.1], [.85, .05], [1.1, -.4], [.4, -.8], [0, -.55]].forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); break;
        case 'brolly': c.arc(0, 0, 1, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 1); c.arc(.2, 1, .2, Math.PI, 0, true); c.stroke(); break;
        case 'sign': c.fillStyle = '#ffd24a'; c.rect(-1, -.6, 2, 1.2); c.fill(); c.stroke(); c.fillStyle = '#d23c26'; c.font = '700 .8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.scale(.1, .1); c.font = '700 8px sans-serif'; c.fillText('湯', 0, .5); c.restore(); break;
        case 'chikuwa': c.fillStyle = '#f3e2bd'; c.rect(-1.1, -.35, 2.2, .7); c.fill(); c.stroke(); c.fillStyle = '#a8662e'; c.fillRect(-.6, -.35, 1.2, .7); c.fillStyle = '#5a3018'; c.beginPath(); c.ellipse(1.1, 0, .12, .2, 0, 0, TAU); c.fill(); break;
        case 'bucket': [[-.7, -.6], [.7, -.6], [.5, .7], [-.5, .7]].forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -.6, .7, Math.PI, 0); c.stroke(); break;
        case 'fish': c.ellipse(-.1, 0, .85, .42, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(.65, 0); c.lineTo(1.2, -.45); c.lineTo(1.2, .45); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2a1a14'; c.beginPath(); c.arc(-.55, -.1, .1, 0, TAU); c.fill(); break;
        case 'hat': c.ellipse(0, .3, 1.1, .3, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, .25, .6, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); break;
        case 'news': c.fillStyle = '#f4efe2'; c.rect(-.7, -.9, 1.4, 1.8); c.fill(); c.stroke(); c.beginPath(); for (let y = -.5; y < .8; y += .35) { c.moveTo(-.45, y); c.lineTo(.45, y); } c.stroke(); break;
        case 'daikon': c.fillStyle = '#fffdf4'; c.moveTo(-.6, -.35); c.quadraticCurveTo(.7, -.5, 1.2, 0); c.quadraticCurveTo(.7, .5, -.6, .35); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#4f8a3a'; c.lineWidth = .22; c.beginPath(); c.moveTo(-.65, 0); c.lineTo(-1.2, -.4); c.moveTo(-.65, 0); c.lineTo(-1.3, 0); c.moveTo(-.65, 0); c.lineTo(-1.2, .4); c.stroke(); break;
      }
      c.restore();
    }
  }

  /* ---- 空にただようもの(天気の k で決まる)。大きさ1で描く ---- */
  const floats = Array.from({ length: 11 }, (_, i) => ({ a: i * 2.4 + rand() * .3, h: .5 + (i * .618 % 1) * .32, /* 町の屋根より内がわ */ r: rand() * 6, s: .75 + rand() * .55, d: rand() < .5 ? -1 : 1 }));
  let floatK = '', floatA = 0;
  function icon(g, k, i) {
    const INK = '#2a1a14', ball = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); g.stroke(); };
    const poly = (p, col) => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); };
    g.strokeStyle = INK; g.lineWidth = .12; g.lineJoin = 'round'; g.lineCap = 'round';
    switch (k) {
      case 'cube': poly([[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]], '#fffdf8'); g.fillStyle = '#ded2be'; for (let n = 0; n < 5; n++) g.fillRect((n * 37 % 13 / 13 - .5) * 1.2, (n * 53 % 11 / 11 - .5) * 1.2, .16, .16); break;
      case 'foam': g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-1.7, -.1, -.8, -1.3, 0, -.45); g.bezierCurveTo(.8, -1.3, 1.7, -.1, 0, 1); g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = '#c98d52'; g.stroke(); break;
      case 'awa': g.strokeStyle = 'rgba(90,120,40,.7)'; ball(-.45, .2, .6, '#e9f2c4'); ball(.5, .3, .48, '#dcebac'); ball(.1, -.5, .42, '#f4f8dc'); break;
      case 'wagiri': g.strokeStyle = '#b8860f'; ball(0, 0, .95, '#f7cf3a'); g.fillStyle = '#fff6cc'; g.beginPath(); g.arc(0, 0, .74, 0, TAU); g.fill(); g.lineWidth = .1; g.beginPath(); for (let n = 0; n < 6; n++) { const q = n / 6 * TAU; g.moveTo(0, 0); g.lineTo(Math.cos(q) * .7, Math.sin(q) * .7); } g.stroke(); break;
      case 'dango': g.lineWidth = .2; g.strokeStyle = '#8a5a30'; g.beginPath(); g.moveTo(-1.6, 0); g.lineTo(1.2, 0); g.stroke(); g.strokeStyle = INK; g.lineWidth = .1; ['#fffdf4', '#f3b6c0', '#a9c66c'].forEach((q, n) => ball(-.7 + n * .8, 0, .44, q)); break;
      case 'sweets':
        if (i % 3 === 0) { ball(0, 0, .85, '#d99a52'); g.fillStyle = '#4a2616'; [[-.35, -.3], [.3, -.4], [.1, .15], [-.4, .3], [.45, .3]].forEach(p => { g.beginPath(); g.arc(p[0], p[1], .13, 0, TAU); g.fill(); }); }
        else if (i % 3 === 1) { g.fillStyle = '#fff6e6'; g.fillRect(-.85, -.16, 1.7, .32); g.fillStyle = '#f09aae'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(0, m * .36, .95, .36, 0, 0, TAU); g.fill(); g.stroke(); } }
        else { poly([[-1, .7], [1, .7], [0, -.8]], '#fff3d6'); g.strokeStyle = '#6fa548'; g.lineWidth = .2; g.beginPath(); g.moveTo(-.55, .3); g.lineTo(.55, .3); g.stroke(); }
        break;
      case 'gohan':
        if (i % 3 === 0) { poly([[-.95, .75], [-.75, .95], [.75, .95], [.95, .75], [.2, -.8], [-.2, -.8]], '#fffdf6'); g.fillStyle = '#22301f'; g.fillRect(-.4, .3, .8, .66); }
        else if (i % 3 === 1) { g.beginPath(); for (let n = 0; n < 14; n++) { const q = n / 14 * TAU, r = .95 + Math.sin(n * 2.6) * .13; g.lineTo(Math.cos(q) * r, Math.sin(q) * r * .85); } g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke(); ball(.1, 0, .38, '#f7b52c'); }
        else { poly([[-1.1, .2], [-.6, -.5], [1.1, -.3], [.9, .4], [-.5, .6]], '#ee8a5c'); g.strokeStyle = '#fbd0b4'; g.beginPath(); g.moveTo(-.5, -.2); g.lineTo(-.3, .35); g.moveTo(.1, -.25); g.lineTo(.25, .3); g.stroke(); }
        break;
      case 'musubi': poly([[-.98, .72], [-.78, .95], [.78, .95], [.98, .72], [.2, -.85], [-.2, -.85]], '#fffdf6'); g.fillStyle = '#26352a'; g.fillRect(-.42, .28, .84, .68); if (i % 3 === 0) ball(0, -.1, .17, '#e8485a'); else if (i % 3 === 1) { g.fillStyle = '#5a7a3a'; [[-.3, -.1], [.1, -.35], [.3, .05]].forEach(p => g.fillRect(p[0], p[1], .13, .13)); } break;
      case 'tv': g.beginPath(); g.moveTo(-.5, -1.15); g.lineTo(0, -.6); g.lineTo(.5, -1.15); g.stroke(); poly([[-1, -.62], [1, -.62], [1, .75], [-1, .75]], ['#d2663a', '#5fb0a8', '#e0a02a'][i % 3]); g.fillStyle = '#d9f0f7'; g.fillRect(-.78, -.42, 1.2, .95); g.fillStyle = i % 2 ? '#ffd24a' : '#ffffff'; g.beginPath(); g.arc(-.18, .06, .27, 0, TAU); if (!(i % 2)) { g.arc(.08, .14, .2, 0, TAU); g.arc(-.42, .14, .18, 0, TAU); } g.fill(); g.fillStyle = INK; for (const y of [-.2, .15]) { g.beginPath(); g.arc(.7, y, .1, 0, TAU); g.fill(); } break;
      case 'ufo': CW.kyaku.art(g, 'ufo', T + i); break;
      case 'rice': g.fillStyle = ['#ff9db0', '#fff6e0', '#ffd24a'][i % 3]; for (let n = 0; n < 5; n++) { const q = n / 5 * TAU; g.beginPath(); g.arc(Math.cos(q) * .5, Math.sin(q) * .5, .42, 0, TAU); g.fill(); } ball(0, 0, .26, '#f5a03a'); break;
      case 'gold': g.beginPath(); for (let n = 0; n < 10; n++) { const q = n / 10 * TAU - Math.PI / 2, r = n % 2 ? .45 : 1; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.closePath(); g.fillStyle = ['#ffd24a', '#fff6d0', '#ff9d5a'][i % 3]; g.fill(); g.strokeStyle = '#a8661e'; g.stroke(); break;
      case 'umi':
        if (i % 3 === 0) { // くらげ
          g.strokeStyle = 'rgba(226,240,255,.8)'; g.lineWidth = .1; g.beginPath(); for (let n = -2; n <= 2; n++) { g.moveTo(n * .3, .1); g.bezierCurveTo(n * .3 + .2, .5, n * .3 - .2, .8, n * .32 + .1, 1.25); } g.stroke();
          g.fillStyle = 'rgba(240,196,232,.85)'; g.beginPath(); g.arc(0, .1, .85, Math.PI, 0); g.quadraticCurveTo(.4, .35, 0, .12); g.quadraticCurveTo(-.4, .35, -.85, .1); g.closePath(); g.fill(); g.fillStyle = '#33425e'; g.beginPath(); g.arc(-.25, -.2, .08, 0, TAU); g.arc(.25, -.2, .08, 0, TAU); g.fill();
        } else if (i % 3 === 1) { // さかな
          g.fillStyle = ['#ffb347', '#ff7f6e', '#ffe07a'][i % 9 / 3 | 0]; g.beginPath(); g.ellipse(-.1, 0, .72, .42, 0, 0, TAU); g.moveTo(.5, 0); g.lineTo(1, -.4); g.lineTo(1, .4); g.closePath(); g.fill(); g.strokeStyle = '#fff6e0'; g.beginPath(); g.moveTo(0, -.34); g.quadraticCurveTo(.12, 0, 0, .34); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(-.45, -.08, .09, 0, TAU); g.fill();
        } else { g.strokeStyle = 'rgba(226,246,255,.8)'; g.lineWidth = .09; for (const p of [[-.4, .3, .4], [.35, -.1, .28], [-.1, -.6, .18]]) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.stroke(); } }
        break;
      case 'mame': g.beginPath(); g.ellipse(0, 0, .95, .66, 0, 0, TAU); g.fillStyle = i % 2 ? '#8a5230' : '#6f3d22'; g.fill(); g.strokeStyle = '#e0b483'; g.stroke(); g.beginPath(); g.moveTo(-.85, .05); g.bezierCurveTo(-.3, -.4, .3, .4, .85, -.05); g.stroke(); break;
      case 'wakame': for (const [w, q] of [[.75, '#1f3f27'], [.5, '#3f7a45'], [.1, '#79b06c']]) { g.lineWidth = w; g.strokeStyle = q; g.beginPath(); g.moveTo(-1.5, .2); g.bezierCurveTo(-.8, -1.2, -.2, 1.2, .5, -.1); g.quadraticCurveTo(1, -.9, 1.6, -.1); g.stroke(); } break;
      case 'kikyu':
        g.lineWidth = .08; g.beginPath(); g.moveTo(-.6, .1); g.lineTo(-.24, 1.15); g.moveTo(.6, .1); g.lineTo(.24, 1.15); g.stroke(); g.lineWidth = .1;
        ball(0, -.45, .95, COL[i % 7]); g.beginPath(); g.ellipse(0, -.45, .42, .95, 0, 0, TAU); g.fillStyle = '#fff6e0'; g.fill(); g.stroke(); poly([[-.3, 1.1], [.3, 1.1], [.22, 1.55], [-.22, 1.55]], '#a8662e'); break;
    }
  }
  function moveFloats(dt, st) {
    const w = CW.W_BY_ID[st.weather], want = (w && w.k) || '';
    if (want !== floatK) { floatA -= dt * 2.2; if (floatA <= 0) { floatA = 0; floatK = want; } } else floatA = Math.min(1, floatA + dt * 1.8);
    for (const f of floats) { f.a += (st.spinS * 2.4 + .035 * f.d) * dt; f.r += (st.spinS * 5 + .25 * f.d) * dt; }
  }
  function drawFloats() {
    if (!floatK || floatA < .02) return;
    if (floatK === 'dango') { // 白玉の月と、もちをつくうさぎ
      put(.5, .5); const z = R * .25 * floatA; c.save(); c.translate(PX, PY); c.scale(z, z); c.fillStyle = 'rgba(255,248,210,.2)'; c.beginPath(); c.arc(0, 0, 1.3, 0, TAU); c.fill(); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
      c.fillStyle = c.strokeStyle = '#d8caa0'; c.lineCap = 'round'; const hit = Math.abs(Math.sin(T * 2.4)), dot = (x, y, rx, ry, q) => { c.beginPath(); c.ellipse(x, y, rx, ry, q || 0, 0, TAU); c.fill(); };
      dot(-.36, .28, .22, .3); dot(-.3, -.12, .18, .16); dot(-.38, -.42, .06, .22, -.15); dot(-.22, -.42, .06, .22, .15); c.fillRect(.18, .3, .44, .28); c.fillRect(.3, .5, .2, .16);
      c.save(); c.translate(-.2, .12); c.rotate(-.9 + hit * .8); c.lineWidth = .07; c.beginPath(); c.moveTo(0, 0); c.lineTo(.6, 0); c.stroke(); c.fillRect(.5, -.18, .17, .36); c.restore(); c.restore();
    }
    const up = floatK === 'kikyu' || floatK === 'tv' || floatK === 'ufo' || floatK === 'musubi', size = R * (up ? .07 : floatK === 'foam' ? .075 : .058);
    floats.forEach((f, i) => { if (up && i > 6) return; warp(f.a, f.h + Math.sin(T * .8 + i) * .025); const z = size * f.s * floatA; c.save(); c.translate(PX, PY); c.rotate(up ? Math.sin(T + i) * .1 : f.r); c.scale(z, z); icon(c, floatK, i); c.restore(); });
  }

  /* ---- しぶき ---- */
  const splashes = [];
  function splash(x, y, n, col) { for (let i = 0; i < n && splashes.length < 60; i++) { const a = Math.random() * TAU, v = .08 + Math.random() * .22; splashes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, l: .3 + Math.random() * .3, r: .006 + Math.random() * .009, col: col || '#e9b67c' }); } }

  function addBubble(x, y) { if (bubbles.length < 90) bubbles.push({ x: x + (Math.random() - .5) * .1, y: y + (Math.random() - .5) * .1, r: .004 + Math.random() * .012, t: 0, l: 1 + Math.random() * 3 }); }
  function shoot() { for (let i = 0; i < 7 && shoots.length < 30; i++) shoots.push({ a: Math.random() * TAU, h: .95 - Math.random() * .4, d: Math.random() < .5 ? -1 : 1, t: -i * .16 }); return 'sparkle'; }
  function strike(st) {
    if (st.night > .15 && st.cloud < .15) return shoot();
    const on = b.filter(o => o.on && o.type !== 'tree'), o = on[(Math.random() * on.length) | 0] || b[order[0]];
    o.j = 1; const tx = o.x0 - .5, ty = o.y0 - .5 - o.H * tall(o) * (o.type === 'bath' ? .8 : .55), end = 1 - Math.hypot(tx, ty) * 2, to = Math.atan2(ty, tx), pts = []; let a = to + (Math.random() - .5) * .9; /* 屋根のてっぺんに落ちる */
    for (let i = 0; i <= 11; i++) { const k = i / 11; pts.push([lerp(a, to, k) + (i && i < 11 ? (Math.random() - .5) * .28 * (1 - k * .5) : 0), lerp(.88, end, k)]); }
    bolts.push({ pts, t: 0 }); if (bolts.length > 3) bolts.shift(); flash = Math.max(flash, T - lastBolt < 1 ? .18 : 1); lastBolt = T; // 連打で画面が激しく点滅しないようにする
    folk.forEach(f => { if (Math.random() < .7) f.hop = 1; }); return 'thunder';
  }

  function update(dt, st) {
    T += dt; lean += (clamp(st.spinS * .55, -.4, .4) - lean) * Math.min(1, dt * 3);
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].t += dt; if (ripples[i].t > 1.7) ripples.splice(i, 1); }
    wheelA += dt * .25;
    for (const o of b) { o.j = Math.max(0, o.j - dt * 1.9); if (o.v > 0) { o.v = Math.max(0, o.v - dt * .5); if (o.type === 'mill') millA += o.v * 14 * dt; else if (o.type === 'wheel') wheelA += o.v * 6 * dt; } o.g = clamp(o.g + (o.on ? dt * 1.1 : -dt), 0, 1); o.k += ((st.gulp ? Math.min(1, big) : big) - o.k) * Math.min(1, dt * 5); o.a += (o.to - o.a) * Math.min(1, dt * 4); } // のまれている間は、建物も首をすくめる(巨人の顔にかからないように)
    moveFolk(dt, st); moveFloats(dt, st); moveShells(dt, st);
    whaleT = Math.max(0, whaleT - dt); wa = (wa + clamp(.17 + st.spinS * 2.2, -1.5, 1.5) * dt) % TAU;
    dim.sea += ((st.soda > (dim.sea > .3 ? .045 : .07) && st.night > (dim.sea > .3 ? .07 : .1) ? 1 : 0) - dim.sea) * Math.min(1, dt * 1.3);
    for (const d of drops) { d.h -= dt * (.55 + (1 - d.h) * 1.5); d.a += st.spinS * dt * 1.6; if (d.h < .03) { d.h = .75 + Math.random() * .2; d.a = Math.random() * TAU; } }
    for (const f of flakes) { f.h -= dt * (.05 + .07 * f.s + .1 * (1 - f.h)); f.a += (st.spinS * 2.6 + Math.sin(T + f.p) * .06) * dt; if (f.h < .04) { f.h = .3 + Math.random() * .68; f.a = Math.random() * TAU; } }
    if (st.soda > .04 && Math.random() < dt * 24 * Math.min(1, st.soda * 3)) { const r = Math.sqrt(Math.random()) * .4, a = Math.random() * TAU; addBubble(.5 + Math.cos(a) * r, .5 + Math.sin(a) * r); }
    for (let i = bubbles.length - 1; i >= 0; i--) { const p = bubbles[i], s = F.sample(p.x, p.y); p.x += s.u * dt; p.y += s.v * dt; p.t += dt; if (p.t > p.l || Math.hypot(p.x - .5, p.y - .5) > .47) bubbles.splice(i, 1); }
    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].t += dt; if (bolts[i].t > .45) bolts.splice(i, 1); }
    for (let i = shoots.length - 1; i >= 0; i--) { shoots[i].t += dt; if (shoots[i].t > .8) shoots.splice(i, 1); }
    flash = Math.max(0, flash - dt * 3.2); petT -= dt; millA += (.4 + st.wind * 16) * dt;
    for (const j of junk) { j.a += (st.spinS * 3.1 + .02) * dt * j.s; j.r += (st.spinS * 7) * dt * j.s; }
    for (let i = splashes.length - 1; i >= 0; i--) { const p = splashes[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t > p.l) splashes.splice(i, 1); }
    for (let i = hearts.length - 1; i >= 0; i--) { hearts[i].t += dt; hearts[i].y -= dt * .07; if (hearts[i].t > 1.3) hearts.splice(i, 1); }
    // 雷や人が降るあいだの短い天気では、ネコは帰らない
    const stay = st.weather === 'neko' || (dim.neko > .3 && ['hito', 'taxi', 'gorogoro', 'matsuri', 'domino', 'rakugaki', 'kazoku', 'gassho', 'sumo', 'kekkon', 'ufo', 'musubi', 'tv'].indexOf(st.weather) >= 0);
    dim.neko += ((stay ? 1 : 0) - dim.neko) * Math.min(1, dt * 2);
    dim.fest += ((st.fest > 0 ? 1 : 0) - dim.fest) * Math.min(1, dt * 4);
    dim.wet += ((st.rain > .12 && st.heat > -.17 ? 1 : 0) - dim.wet) * Math.min(1, dt * (st.rain > .12 ? .7 : .18 + Math.max(0, st.wind) * .6));
    dim.aurora += ((st.weather === 'aurora' ? 1 : 0) - dim.aurora) * Math.min(1, dt * 1.4);
    dim.rainbow += ((st.weather === 'niji' || st.arc > 0 ? 1 : 0) - dim.rainbow) * Math.min(1, dt * 1.4);
    dim.carry += ((st.carry ? 1 : 0) - dim.carry) * Math.min(1, dt * 4);
  }

  function view(ctx, cx, cy, r) { c = ctx; CX = cx; CY = cy; R = r; }

  function sky(st, photo) { // photo: 記念写真をとるとき。手本の途中で飲んでも、虹をうすくしないで写す
    drawSea(); const na = clamp((st.night - .04) * 6, 0, 1);
    if (na > .02) { c.fillStyle = '#fff6d8'; for (const s of stars) { const a = na * (.45 + .55 * Math.sin(T * 1.7 + s.p)); if (a < .05) continue; c.globalAlpha = a; warp(s.a + T * .006, s.h); const z = s.s * R * .0075; c.fillRect(PX - z / 2, PY - z / 2, z, z); } c.globalAlpha = 1; }
    if (dim.aurora > .02) {
      c.globalCompositeOperation = 'lighter'; c.lineWidth = R * .035;
      for (let l = 0; l < 2; l++) for (let k = 0; k < 7; k++) {
        c.globalAlpha = dim.aurora * .17 * (1 - k / 8); c.strokeStyle = `hsl(${lerp(150, 285, k / 6) + l * 20},85%,60%)`; c.beginPath();
        for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; warp(a, .42 + l * .16 + k * .026 + Math.sin(a * 3 + T * .7 + l) * .05 + Math.sin(a * 7 - T) * .02); i ? c.lineTo(PX, PY) : c.moveTo(PX, PY); } c.stroke();
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    if (dim.rainbow > .02) {
      c.lineWidth = R * .034; c.lineCap = 'butt';
      /* 水面のまん中にかかる、上向きの半円の橋。輪にそって描くと、草地にかくれて切れはしだけが見える。左から順にのび、両方の足もとは水にとけて消える */
      const grown = clamp(dim.rainbow * 1.25, 0, 1), n = Math.max(2, Math.ceil(40 * grown)); c.globalAlpha = Math.min(1, dim.rainbow * 1.6) * .82 * (photo ? 1 : 1 - dim.carry * .7); /* 住人を運ぶ手本の間は、まん中の輪と矢印がまぎれないように、うすくする */
      ['#e8503c', '#f5a03a', '#f7dc4a', '#58b86a', '#4a8fd8', '#8a62c4'].forEach((col, k) => {
        const q = c.createLinearGradient(0, CY, 0, CY + R * .2), z = .235 - k * .0165; q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.strokeStyle = q; c.beginPath();
        for (let i = 0; i <= n; i++) { const t = Math.PI * (1 + i / 40); put(.5 + Math.cos(t) * z, .6 + Math.sin(t) * z); i ? c.lineTo(PX, PY) : c.moveTo(PX, PY); } c.stroke();
      });
      c.globalAlpha = 1;
    }
    drawFloats(); drawWhale(); drawCat(); drawShells();
    for (const s of shoots) {
      if (s.t < 0) continue; const k = s.t / .8; c.strokeStyle = '#fffbe2'; c.lineWidth = R * .014; c.lineCap = 'round'; c.globalAlpha = Math.sin(k * Math.PI);
      c.beginPath(); warp(s.a + s.d * k * .7, s.h - k * .45); c.moveTo(PX, PY); warp(s.a + s.d * Math.max(0, k - .2) * .7, s.h - Math.max(0, k - .2) * .45); c.lineTo(PX, PY); c.stroke(); c.globalAlpha = 1;
    }
  }

  function front(st) { // 町より手前に降るもの
    drawJunk(st); const roofs = st.rain > .03 || st.snow > .03 ? CW.kumo.list.map(k => { const h = CW.kumo.face(k); return [CX + (h[0] - .5) * 2 * R, CY + (h[1] - .5) * 2 * R, R * .16 * Math.sqrt(k.g)]; }) : []; // 雲の顔。雨と雪は、ここをよけて降る
    const dry = (x, y) => { for (const q of roofs) if (Math.abs(x - q[0]) < q[2] && Math.abs(y - q[1]) < q[2]) return true; return false; };
    for (const p of splashes) { const k = p.t / p.l; c.fillStyle = p.col; c.beginPath(); c.arc(CX + (p.x - .5) * 2 * R, CY + (p.y - .5) * 2 * R - Math.sin(k * Math.PI) * R * .06, p.r * 2 * R * (1 - k * .5), 0, TAU); c.fill(); }
    for (const p of hearts) { if (p.t < 0) continue; const z = R * .045 * p.s, x = CX + (p.x - .5) * 2 * R + Math.sin(p.t * 6) * z * .4, y = CY + (p.y - .5) * 2 * R; c.globalAlpha = clamp((1.3 - p.t) * 2, 0, 1); c.fillStyle = '#ee5a72'; c.beginPath(); c.moveTo(x, y + z); c.bezierCurveTo(x - z * 1.6, y - z * .1, x - z * .7, y - z * 1.1, x, y - z * .3); c.bezierCurveTo(x + z * .7, y - z * 1.1, x + z * 1.6, y - z * .1, x, y + z); c.fill(); } c.globalAlpha = 1;
    if (bubbles.length) { c.lineWidth = Math.max(.8, R * .005); c.strokeStyle = 'rgba(255,255,255,.75)'; for (const p of bubbles) { put(p.x, p.y); const r = p.r * 2 * R * Math.min(1, p.t * 4); c.beginPath(); c.arc(PX, PY, r, 0, TAU); c.stroke(); } }
    if (st.rain > .03) {
      const n = (drops.length * Math.min(1, st.rain * 1.5)) | 0; c.beginPath();
      for (let i = 0; i < n; i++) { const d = drops[i], r0 = (1 - d.h) * R, len = R * (.02 + .09 * (1 - d.h)), co = Math.cos(d.a), si = Math.sin(d.a), k = st.spinS * .25; if (dry(CX + co * (r0 - len / 2), CY + si * (r0 - len / 2))) continue; c.moveTo(CX + co * r0, CY + si * r0); c.lineTo(CX + co * (r0 - len) + si * len * k, CY + si * (r0 - len) - co * len * k); }
      c.strokeStyle = st.ink ? 'rgba(' + CW.kumo.HUE[st.ink][0].join(',') + ',.85)' : 'rgba(214,232,244,.7)'; c.lineWidth = Math.max(1, R * .008); c.lineCap = 'round'; c.stroke();
    }
    if (st.snow > .03) {
      const n = (flakes.length * Math.min(1, st.snow * 1.7)) | 0, pink = st.berry > .08; c.fillStyle = pink ? '#ffc4d0' : '#ffffff'; c.beginPath();
      for (let i = 0; i < n; i++) { const f = flakes[i], r = (1 - f.h) * R, z = f.s * R * (.006 + .012 * (1 - f.h)), x = CX + Math.cos(f.a) * r, y = CY + Math.sin(f.a) * r; if (dry(x, y)) continue; c.moveTo(x + z, y); if (pink) c.ellipse(x, y, z * 1.35, z * .75, 0, 0, TAU); else c.arc(x, y, z, 0, TAU); } c.fill();
    }
    for (const l of bolts) {
      c.globalAlpha = 1 - l.t / .45; c.lineJoin = 'round'; c.lineCap = 'round';
      for (const [w, col] of [[.05, 'rgba(255,214,90,.45)'], [.017, '#fffdf0']]) { c.beginPath(); l.pts.forEach((p, i) => { if (i === l.pts.length - 1) stand(p[0], p[1]); else warp(p[0], p[1]); /* 先は屋根の上。建物はゆがまないので、先もゆがませない */ i ? c.lineTo(PX, PY) : c.moveTo(PX, PY); }); c.lineWidth = R * w; c.strokeStyle = col; c.stroke(); }
      c.globalAlpha = 1;
    }
    if (flash > 0) { c.fillStyle = `rgba(255,246,214,${flash * .5})`; c.fillRect(CX - R, CY - R, R * 2, R * 2); }
  }
  /* 波紋は水面だけのもの。町と雲より先に描く。あとに描くと、雲の顔や家を横切る線になり、ひびや すり傷に見える */
  function rings() {
    for (const p of ripples) { // 波紋。細い線1本だとカップのひびに見えるので、影と、やわらかい照りを重ねる。ひろがるほど太く、うすくなる
      const k = 1 - p.t / 1.7, far = clamp(1.5 - p.t * 1.9, 0, 1), al = k * k * k * k * .5 * far, x = CX + (p.x - .5) * 2 * R, y = CY + (p.y - .5) * 2 * R, q = p.t * .55 * 2 * R + 1; if (al < .004) continue; // far: カップの半径の9割までひろがる前に消す。大きな弧が残ると、水面を横切る線に見える
      for (const [o, w, col] of [[-.03, .03, '46,18,4,' + (al * .55).toFixed(3)], [0, .05, '255,240,214,' + (al * .4).toFixed(3)], [0, .012, '255,248,230,' + (al * k).toFixed(3)]]) { c.strokeStyle = 'rgba(' + col + ')'; c.lineWidth = Math.max(1, R * w * (1.5 - k * .5)); c.beginPath(); c.arc(x, y, Math.max(.5, q + R * o), 0, TAU); c.stroke(); }
    }
  }
  /* rim: ふちの影と照りを描く関数。草地と建物のあと、住人より先に呼ぶ(住人のあとに描くと、上の人の帽子と下の人の足が黒ずむ) */
  function town(st, cap, rim) { capNow = cap; gale = lean * clamp((Math.abs(lean) - .1) / .08, 0, 1); /* かるく混ぜただけでは、かたむけない */ daylight(st); hills(st, cap); for (const o of b) { o.z = o.g * tall(o) * (1 + o.j * .14); plant(o); } rows.sort(depth); ground(st, cap); road(cap, st.night); for (const o of rows) if (o.g > .02) building(o, st, cap); props(st, cap); if (rim) rim(); drawFolk(st, false); }
  function flyers(st) { drawFolk(st, true); } // 雲より手前:乗っている人、つままれた人、傘で降りる人、嵐で飛ぶ人


  /* のみほした後:住人が底に集まってシミを見上げる */
  let bottomTalk = 5.6, hintSing = true; // hintSing: 「なぞると歌う」を、まだ教えていない
  /* 底にならんだ住人を指でなぞると、順にはねて歌う。左下から時計まわりに高くなる。{ f: 音の高さ, of: ならんでいる人数 } を返す */
  function strum(f) {
    hintSing = false; const from = a => ((a - Math.PI / 2) % TAU + TAU) % TAU, l = folk.filter(q => q.m === 'walk').sort((p, q) => from(p.a) - from(q.a)), n = Math.max(0, l.indexOf(f)); f.hop = 1;
    return { f: 262 * STEP[n % 5] * Math.pow(2, n / 5 | 0), of: l.length };
  }
  function bottom(dt, st) {
    T += dt; lean *= Math.max(0, 1 - dt * 4); bottomTalk -= dt; nextTalk = 9; moveFolk(dt, st);
    if (bottomTalk < 0) { // 吹き出しが、となりの人にもシミにもかからない場所にいる人の中から、ひとりが話す
      if (still || !edge || !c) { bottomTalk = .8; return; } bottomTalk = 5 + Math.random() * 3; const s = hintSing ? 'なぞって! じゅんに 歌うから' : line1('bottom').replace('&', CW.W_BY_ID[st.weather].n), q = folds(s); hintSing = false; const l = folk.filter(f => f.m === 'walk').map(f => ({ f, cost: beside(f, q).cost })).sort((a, b) => a.cost - b.cost).slice(0, 4); if (l.length) say(s, l[(Math.random() * l.length) | 0].f, true);
    }
  }

  /* 住人の口コミ。今日の空(天気のid)から好き嫌いで星をつける */
  function reviews(ids) {
    const has = m => ids.some(id => (' ' + CW.W_BY_ID[id].m + ' ').indexOf(' ' + m + ' ') >= 0), pool = folk.slice().sort(() => Math.random() - .5), out = [];
    const g = pool.find(f => f.grabbed); if (g) { const ok = Math.random() < .5, l = CW.GRANDE[ok ? 'good' : 'bad']; out.push({ n: g.who.n, s: ok ? 5 : 1, t: l[(Math.random() * l.length) | 0] }); }
    const good = pool.find(f => f !== g && has(f.who.like)), bad = pool.find(f => f !== g && f !== good && has(f.who.hate));
    if (good) out.push({ n: good.who.n, s: 5, t: good.who.good }); if (bad) out.push({ n: bad.who.n, s: 1, t: bad.who.bad });
    if (!out.length) out.push({ n: pool[0].who.n, s: 3, t: 'ふつうの空でした。また来ます' });
    return out.slice(0, 2);
  }
  // 天気が変わったとき、好き嫌いのある住人が先にしゃべる
  function fan(m) { const l = folk.filter(f => f.m === 'walk' && (' ' + m + ' ').indexOf(' ' + f.who.like + ' ') >= 0); return l[(Math.random() * l.length) | 0]; }

  CW.town = { rings, homes, model, lanterns: drawLanterns, guestArt, pose, pause: () => { talk.length = 0; }, strum, ask, point, spotlight, houseAt, rap, beat, wave, upper, snap, gather, scatter, shut, quiet, talking: () => talk.length > 0, blast, hush, named, beam, love, rider, whaleShape, whaleHit, spout, launch, label, mark, marked, shoot, catHere, icon, cheer, update, view, sky, town, front, flyers, people: st => drawFolk(st), drawTalk, ripple, splash, strike, addBubble, say, setSize, grade, rng, SLOTS, hit, grab, hold, poke, release, reset, look, onCat, pet, line: line1, bottom, reviews, fan, petting: () => petT > 0 };
})(window.CW);
