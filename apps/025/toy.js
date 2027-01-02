/* 生まれたあとの遊び：世界ごとのタップの反応と「大さわぎ」 */
(function () {
  'use strict';
  const A = window.ART, S = window.SND, TAU = Math.PI * 2;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  const KAMI = ['#ff5d5d', '#ffd03d', '#4cc3ff', '#7ddc6a'];
  const HANA = ['#ff6a5c', '#ffd34d', '#67e0ff', '#ff8be0', '#8dff8a', '#ffb050', '#fff2c4'];

  let P = [], ev = null, jolt = 0;

  function add(k, x, y, o) {
    if (P.length > 420) return;
    const p = { k: k, x: x, y: y, vx: 0, vy: 0, g: 0, dr: 0, l: 1, r: 5, c: '#fff', a: 0, va: 0, s: '', fl: 0 };
    if (o) Object.keys(o).forEach(function (i) { p[i] = o[i]; });
    p.m = p.l; P.push(p);
  }
  function spray(k, x, y, n, sp, o) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), v = rnd(0.35, 1) * sp, q = { vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rnd(0, TAU), va: rnd(-6, 6) };
      Object.keys(o).forEach(function (j) { q[j] = typeof o[j] === 'function' ? o[j]() : o[j]; });
      if (o.up) q.vy -= o.up;
      add(k, x, y, q);
    }
  }
  function burst(x, y, n, v) {
    const c1 = pick(HANA), c2 = pick(HANA);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, w = i % 2 ? v : v * 0.55;
      add('dot', x, y, { vx: Math.cos(a) * w, vy: Math.sin(a) * w, g: 70, dr: 1.7, l: rnd(0.9, 1.3), r: 4, c: i % 2 ? c1 : c2 });
    }
    add('ring', x, y, { l: 0.35, r: 70, c: '#fffbe0' });
  }
  function boom(at) { S.tone({ f: 105, f2: 38, d: 0.5, g: 0.55, at: at || 0, bus: 'w' }); S.noise({ f: 260, f2: 70, q: 0.7, type: 'lowpass', d: 0.6, g: 0.7, at: at || 0, bus: 'w' }); S.noise({ f: 5200, q: 0.8, d: 0.5, g: 0.07, at: (at || 0) + 0.15, bus: 'w' }); }
  function splash(x, y, n, col) { spray('drop', x, y, n, 190, { g: 620, up: 170, l: function () { return rnd(0.5, 0.9); }, r: function () { return rnd(3, 7); }, c: col }); }
  function plop(f) { S.tone({ f: f, f2: f * 2.2, d: 0.1, g: 0.22, bus: 'w' }); S.noise({ f: 1100, f2: 500, q: 1, d: 0.16, g: 0.2, bus: 'w' }); }
  // 一定の間かくで呼ぶ
  function every(e, gap, until, fn) { while (e.t >= e.n * gap && e.n * gap < until) { fn(e.n); e.n++; } }

  function bell(x, w, at) { const k = (x - at) / w; return Math.exp(-k * k); }
  function waveY(e, H, x) { return H * 0.63 - H * 0.2 * bell(x, 95, e.xw) + Math.sin(x * 0.04 + e.t * 4) * 5; }

  const TOPPING = ['naruto', 'egg', 'negi', 'negi', 'negi', 'nori', 'chashu'];

  /* name=ずかんの名前 d=長さ caps=[秒, 声] end=終わりの声 tap=タップ step=毎フレーム back/front=絵 */
  const D = {
    hanabi: { name: '打ち上げ、ぜんぶ', d: 6.6, caps: [[0, 'もう、ぜんぶ打ち上げちゃえ！']], end: '…耳、だいじょうぶ？',
      tap: function (x, y) { burst(x, y, 32, 230); boom(); },
      step: function (e, H) { every(e, 0.15, 5.6, function (i) { burst(rnd(30, 370), rnd(H * 0.07, H * 0.46), 18, rnd(130, 260)); if (i % 2 === 0) boom(); S.tone({ f: pick(PENTA), d: 0.3, g: 0.05, type: 'triangle', bus: 'w' }); }); } },

    sento: { name: 'おけの大波', d: 5.2, caps: [[0, 'だれだ、飛びこんだのは！']], end: 'お湯、半分になっちゃった',
      tap: function (x, y) { splash(x, y, 16, '#eafffd'); add('ring', x, y, { l: 0.6, r: 75, c: '#fff' }); plop(rnd(300, 560)); },
      step: function (e, H) {
        e.xw = 530 - e.t * 128;
        every(e, 0.12, 4.8, function (i) { splash(e.xw - 30, waveY(e, H, e.xw - 30), 3, '#fff'); if (i % 3 === 0) S.noise({ f: 500, f2: 1700, q: 0.5, d: 0.5, g: 0.3, a: 0.15, bus: 'w' }); if (i % 6 === 2) S.tone({ f: pick([520, 590, 440]), d: 0.35, g: 0.3, type: 'triangle', bus: 'w' }); });
      },
      front: function (c, e, H) {
        c.beginPath(); c.moveTo(-20, H + 20); for (let x = -20; x <= 420; x += 10) c.lineTo(x, waveY(e, H, x)); c.lineTo(420, H + 20); c.closePath();
        c.globalAlpha = 0.72 * clamp(Math.min(e.t * 3, (5.2 - e.t) * 2), 0, 1); c.fillStyle = '#5cc0c0'; c.fill();
        const p = []; for (let x = -20; x <= 420; x += 10) p.push(x, waveY(e, H, x)); A.line(c, p, '#fff', 6); c.globalAlpha = 1;
        for (let i = 0; i < 5; i++) {
          const x = e.xw - 76 + i * 42, y = waveY(e, H, x) - 8;
          c.save(); c.translate(x, y); c.rotate(Math.sin(e.t * 6 + i) * 0.3);
          A.poly(c, [-21, -16, 21, -16, 17, 10, -17, 10], i % 2 ? '#e9b27a' : '#ffcf3e'); A.ell(c, 0, -16, 21, 6, i % 2 ? '#a8713d' : '#d99f1c'); c.restore();
        }
      },
      pose: function (e, H, sx) { const k = bell(sx, 95, e.xw); return { x: -k * 12, y: -k * H * 0.11, r: (sx - e.xw) / 95 * k * -0.5 }; } },

    kaigi: { name: 'はんこの嵐', d: 6.6, caps: [[0, '承認！ 承認！ 承認！'], [4.6, '本日の議題、ぜんぶ…']], end: '可決されました。解散！',
      tap: function (x, y) { spray('sheet', x, y, 9, 260, { g: 260, up: 130, dr: 1.4, l: function () { return rnd(1, 1.7); }, r: function () { return rnd(11, 17); } }); S.noise({ f: 2400, f2: 4800, q: 0.7, d: 0.22, g: 0.3, a: 0.05, bus: 'w' }); },
      step: function (e, H) {
        if (!e.st) e.st = [];
        every(e, 0.24, 4.4, function () { e.st.push({ x: rnd(36, 364), y: rnd(H * 0.13, H * 0.6), a: rnd(-0.5, 0.5), z: rnd(0.8, 1.35), t: e.t, s: pick(['承認', '可決', '誕生', '賛成', '最高']) }); S.stamp(); jolt = Math.max(jolt, 3); });
        if (e.t > 5 && !e.big) { e.big = true; e.st.push({ x: 200, y: H * 0.32, a: -0.16, z: 3.6, t: e.t, s: '誕生' }); S.stamp(); boom(); jolt = 14; }
      },
      front: function (c, e) {
        (e.st || []).forEach(function (q) {
          const z = q.z * (1 + 1.2 * Math.max(0, 1 - (e.t - q.t) / 0.09)); c.save(); c.globalAlpha = 0.86 * clamp((6.6 - e.t) * 2.5, 0, 1); c.translate(q.x, q.y); c.rotate(q.a); c.scale(z, z);
          if (q.z > 2) A.circ(c, 0, 0, 27, 'rgba(255,250,240,.85)');
          A.arc(c, 0, 0, 27, 0, TAU, '#d8352a', 3.5); A.txt(c, q.s, 0, 1, 20, '#d8352a'); c.restore();
        });
      } },

    densha: { name: 'トンネルの先の海', d: 7.6, caps: [[0, 'トンネルに、入りまーす'], [2.3, '海だーーーっ！！']], end: '次は〜、いつもの町〜',
      tap: function (x, y) { jolt = Math.max(jolt, 8); spray('ticket', x, y, 7, 220, { g: 420, up: 150, l: function () { return rnd(0.8, 1.3); }, c: function () { return pick(['#ffe2b0', '#ffc9b0', '#d4ecc8']); } }); [0, 0.13].forEach(function (a) { S.tone({ f: 120, f2: 55, d: 0.11, g: 0.5, at: a, bus: 'w' }); S.noise({ f: 320, q: 1, type: 'lowpass', d: 0.1, g: 0.7, at: a, bus: 'w' }); }); },
      step: function (e) {
        every(e, 0.25, 7, function (i) {
          if (e.t < 2.2) S.noise({ f: 220, q: 0.6, type: 'lowpass', d: 0.45, g: 0.6, a: 0.1, bus: 'w' });
          else if (i % 2) S.tone({ f: PENTA[(i * 3) % 8], d: 0.45, g: 0.1, type: 'triangle', bus: 'w' });
          else if (i % 8 === 0) S.noise({ f: 600, f2: 1500, q: 0.4, d: 1.3, g: 0.25, a: 0.5, bus: 'w' });
        });
      },
      front: function (c, e, H) {
        if (e.t < 2.5) { c.globalAlpha = 0.58 * clamp(Math.min(e.t * 4, (2.5 - e.t) * 4), 0, 1); c.fillStyle = '#0d0b18'; c.fillRect(-20, -20, 440, H + 40); }
        else if (e.t < 3.3) { c.globalAlpha = (3.3 - e.t) * 0.8; c.fillStyle = '#eafcff'; c.fillRect(-20, -20, 440, H + 40); }
        c.globalAlpha = 1;
      } },

    tsuki: { name: '流れ星、大渋滞', d: 6.4, leap: [1.05, 2.3], caps: [[0, '流れ星！ 願いごと、はやく！'], [3, 'まだ来る！ まだ言える！']], end: '…ぜんぶ「もち」って言っちゃった',
      tap: function (x, y) { spray('star', x, y, 9, 130, { dr: 1.2, l: function () { return rnd(0.9, 1.7); }, r: function () { return rnd(4, 10); }, c: function () { return pick(['#fff6c4', '#dfe8ff', '#ffe08a']); } }); const f = pick(PENTA); S.tone({ f: f, d: 1.4, g: 0.15, bus: 'w' }); S.tone({ f: f * 1.5, d: 1.2, g: 0.07, at: 0.1, bus: 'w' }); },
      step: function (e, H) { every(e, 0.085, 5.6, function (i) { const v = rnd(0.8, 1.4); add('streak', rnd(90, 560), rnd(-60, H * 0.12), { vx: -270 * v, vy: 330 * v, l: rnd(0.8, 1.4), r: rnd(1.5, 4), c: pick(['#fff', '#ffe9a0', '#bfe0ff']) }); if (i % 3 === 0) { const f = pick(PENTA) * 2; S.tone({ f: f, f2: f * 0.8, d: 0.5, g: 0.06, bus: 'w' }); } }); } },

    umi: { name: 'くじらの通り道', d: 7.6, leap: [0.8, 1.3], caps: [[0, 'みんな、ちょっと よけてー'], [2.4, 'くじらが とおりまーす'], [5.2, 'まだ、とおってまーす']], end: 'おじいちゃん、また来てね',
      tap: function (x, y) { spray('bubble', x, y, 11, 70, { g: -190, dr: 0.8, l: function () { return rnd(1, 2); }, r: function () { return rnd(4, 14); } }); for (let i = 0; i < 4; i++) { const f = rnd(300, 800); S.tone({ f: f, f2: f * 2.1, d: 0.09, g: 0.2, at: i * 0.07, bus: 'w' }); } },
      step: function (e, H) { every(e, 0.2, 7, function (i) { const x = 600 - e.t * 133; add('bubble', x - 60 + rnd(-40, 40), H * 0.27 - 60, { vx: rnd(-20, 20), g: -150, l: 1.3, r: rnd(4, 11) }); if (i % 8 === 1) { const f = pick([110, 147, 165]); S.tone({ f: f, f2: f * 1.5, d: 0.9, g: 0.4, a: 0.3, bus: 'w' }); S.tone({ f: f * 1.5, f2: f * 0.9, d: 1, g: 0.3, a: 0.2, at: 0.8, bus: 'w' }); } }); },
      back: function (c, e, H) {
        c.save(); c.translate(600 - e.t * 133, H * 0.27 + Math.sin(e.t * 1.5) * 9); c.rotate(Math.sin(e.t * 1.5 + 1) * 0.04);
        const s = Math.sin(e.t * 3) * 12;
        A.poly(c, [90, -52, 248, -10 + s, 248, 8 + s, 90, 50], '#2d5f9a'); A.ell(c, 264, -20 + s, 15, 40, '#2d5f9a', 0.8); A.ell(c, 264, 20 + s, 15, 40, '#2d5f9a', -0.8 + Math.PI);
        A.ell(c, 0, 0, 182, 76, '#2d5f9a');
        c.save(); c.beginPath(); c.ellipse(0, 0, 182, 76, 0, 0, TAU); c.clip(); A.ell(c, -50, 62, 170, 50, '#d6ecf5');
        for (let i = 0; i < 7; i++) A.line(c, [-170 + i * 30, 30 + Math.abs(i - 3) * 2, -150 + i * 34, 80], '#a9cfe0', 3); c.restore();
        A.ell(c, -2, 50, 20, 46, '#244f84', -0.7 + Math.sin(e.t * 2) * 0.25);
        A.circ(c, -122, -8, 9, '#fff'); A.circ(c, -123, -7, 5.5, '#14233a'); A.arc(c, -140, 2, 24, 0.5, 1.6, '#1d426f', 4); A.ell(c, -104, 10, 11, 6, 'rgba(255,140,150,.5)');
        c.restore();
      },
      pose: function (e) { return { x: Math.sin(e.t * 2) * 7, y: Math.sin(e.t * 1.6) * 6, r: Math.sin(e.t * 2) * 0.1 }; } },

    senpuki: { name: '風量「きょう」', d: 6, caps: [[0, 'は゛り゛き゛っ゛て゛、強゛に゛す゛る゛よ゛'], [3.2, 'と゛め゛か゛た゛ 忘゛れ゛た゛ー！']], end: 'ご゛め゛ん゛。つ゛い゛。',
      tap: function (x, y) { spray('leaf', x, y, 12, 210, { g: 110, up: 60, dr: 1.3, l: function () { return rnd(1, 1.9); }, r: function () { return rnd(7, 12); }, c: function () { return pick(['#4fa845', '#6cc457', '#a6d85a', '#ffd257']); } }); S.noise({ f: 700, f2: 2200, q: 0.7, d: 0.4, g: 0.3, a: 0.12, bus: 'w' }); },
      step: function (e, H) {
        every(e, 0.045, 5.2, function (i) {
          const y = rnd(H * 0.05, H * 0.75), v = rnd(430, 800);
          if (i % 3 === 0) add('streak', -40, y, { vx: v * 1.3, vy: 0, l: 0.9, r: 2, c: 'rgba(255,255,255,.8)' });
          else if (i % 17 === 8) add(pick(['kasa', 'hat', 'pants']), -40, rnd(H * 0.12, H * 0.45), { vx: 260, vy: rnd(-30, 20), l: 2.2, r: 26, va: rnd(1, 4), c: pick(['#e8574c', '#4c8fe8', '#f0b93a']) });
          else add('leaf', -20, y, { vx: v, vy: rnd(-90, 90), l: 1.1, r: rnd(7, 12), va: rnd(-12, 12), a: rnd(0, 6), c: pick(['#4fa845', '#6cc457', '#a6d85a', '#ffd257']) });
          if (i % 9 === 0) S.noise({ f: rnd(500, 1100), f2: rnd(600, 1900), q: 0.9, d: 0.7, g: 0.4, a: 0.25, bus: 'w' });
        });
      },
      pose: function (e) { const k = clamp(Math.min(e.t, 6 - e.t), 0, 1); return { x: k * (16 + Math.sin(e.t * 23) * 3), y: 0, r: k * (0.3 + Math.sin(e.t * 17) * 0.06) }; } },

    ramen: { name: '全部のせ', d: 6.2, caps: [[0, '全部のせ、いただきましたー！'], [3.4, 'まだまだ のりまーす！']], end: '…丼、見えなくなっちゃった',
      tap: function (x, y) { spray('negi', x, y, 8, 220, { g: 560, up: 170, l: function () { return rnd(0.7, 1.1); }, r: 7, c: function () { return pick(['#6fb33f', '#a4d96c', '#4f9a2e']); } }); splash(x, y, 7, '#ffc766'); S.noise({ f: 3600, q: 0.6, d: 0.35, g: 0.25, a: 0.02, bus: 'w' }); S.tone({ f: 440, f2: 260, d: 0.08, g: 0.3, type: 'triangle', bus: 'w' }); },
      step: function (e, H) { every(e, 0.07, 5.1, function (i) { add(pick(TOPPING), rnd(40, 360), -30, { vy: rnd(120, 260), g: 560, l: 3, r: rnd(15, 24), a: rnd(0, 6), va: rnd(-5, 5), fl: H * rnd(0.64, 0.76), c: pick(['#6fb33f', '#a4d96c']) }); if (i % 4 === 0) S.tone({ f: PENTA[Math.floor(i / 4) % 8] * 0.75, d: 0.12, g: 0.16, type: 'triangle', bus: 'w' }); }); } },

    reizoko: { name: 'ドアが開いた', d: 7.4, caps: [[0, '（しっ！ ドアが開いた！）'], [1.7, '「なに飲もうかなあ」'], [3, '「…やっぱり、水でいいや」'], [4.4, '（…行った？）'], [5.6, '（…まっくらだね）']], end: 'ふーーっ。バレてない！',
      tap: function (x, y) { spray('snow', x, y, 10, 140, { g: 60, dr: 1.1, l: function () { return rnd(0.9, 1.6); }, r: function () { return rnd(6, 13); }, c: function () { return pick(['#fff', '#bfeaff', '#8fd4f2']); } }); const f = pick(PENTA) * 2; S.tone({ f: f, d: 0.6, g: 0.12, bus: 'w' }); S.tone({ f: f * 2.7, d: 0.2, g: 0.04, bus: 'w' }); },
      step: function (e) {
        every(e, 0.1, 7, function (i) {
          if (i === 0) { S.noise({ f: 700, f2: 1800, q: 1, d: 0.3, g: 0.4, bus: 'w' }); S.tone({ f: 160, f2: 240, d: 0.3, g: 0.3, type: 'triangle', bus: 'w' }); }
          if (i === 17 || i === 30) S.voice(95, i === 17 ? 8 : 10);
          if (i === 42) { S.tone({ f: 120, f2: 50, d: 0.25, g: 0.8, bus: 'w' }); S.noise({ f: 500, q: 0.8, type: 'lowpass', d: 0.18, g: 0.8, bus: 'w' }); jolt = 9; }
          if (i === 66) { S.tone({ f: 1400, d: 0.05, g: 0.2, bus: 'w' }); S.tone({ f: 1900, d: 0.3, g: 0.15, at: 0.1, bus: 'w' }); }
        });
      },
      front: function (c, e, H) {
        const t = e.t;
        if (t < 4.2) {
          const g = c.createRadialGradient(200, H * 0.3, 30, 200, H * 0.3, H * 0.7), k = clamp(Math.min(t * 3, (4.2 - t) * 6), 0, 1);
          g.addColorStop(0, 'rgba(255,246,205,' + 0.5 * k + ')'); g.addColorStop(1, 'rgba(255,246,205,0)'); c.fillStyle = g; c.fillRect(-20, -20, 440, H + 40);
          // 牛乳をえらびに来た手
          const d = clamp(Math.min((t - 0.8) / 0.8, (3.9 - t) / 0.7), 0, 1), q = d * d * (3 - 2 * d), y = -130 + (H * 0.31 - 128 + 130) * q, x = 305 + (t > 1.7 && t < 3 ? Math.sin(t * 5) * 20 : 0);
          c.save(); c.translate(x, y); A.rr(c, -23, -420, 46, 400, 10, '#eab98c'); A.rr(c, -33, -460, 66, 360, 8, '#4f78b8'); A.rr(c, -36, -112, 72, 16, 7, '#3c5f96'); A.rr(c, -33, -44, 66, 46, 18, '#eab98c');
          for (let i = 0; i < 4; i++) A.rr(c, -32 + i * 16.5, -18, 14.5, 34 + (i === 1 || i === 2 ? 8 : 0), 7, '#e2ad7f'); A.line(c, [-32, -28, -48, -4], '#eab98c', 14); c.restore();
        } else if (t < 6.7) {
          c.globalAlpha = clamp(Math.min((t - 4.15) * 12, (6.7 - t) * 8), 0, 1) * 0.93; c.fillStyle = '#050d18'; c.fillRect(-20, -20, 440, H + 40);
          // 暗やみに、目だけ
          [[48, 0.515, 40, 0.95], [352, 0.515, 40, 0.95], [122, 0.515, 43, 0.7], [282, 0.515, 43, 0.7], [305, 0.31, 46, 0.85]].forEach(function (p, i) {
            const y = H * p[1] - p[2], look = Math.sin(t * 2.6) * 2.4; if ((t + i * 0.37) % 1.3 < 0.1) return;
            [-1, 1].forEach(function (d) { A.ell(c, p[0] + d * 11 * p[3], y, 7 * p[3], 8.5 * p[3], '#fffbe0'); A.circ(c, p[0] + d * 11 * p[3] + look, y, 3.4 * p[3], '#122'); });
          });
          c.globalAlpha = 1;
        }
      } },

    toshokan: { name: '本の渡り', d: 6.6, caps: [[0, '（あっ、本が…！）'], [2.2, '（しーーーーーっ！！）'], [4.4, '（きれい…。小声です）']], end: '（返却、ありがとうございます）',
      tap: function (x, y) { spray('glyph', x, y, 7, 70, { g: -45, dr: 0.6, l: function () { return rnd(1.2, 2.2); }, r: function () { return rnd(16, 30); }, va: function () { return rnd(-1, 1); }, a: function () { return rnd(-0.5, 0.5); }, s: function () { return pick(Array.from('たまごわれぬへをんるひよこらむ')); }, c: function () { return pick(['#fff3cf', '#ffdf98', '#ffc8a0']); } }); S.noise({ f: 2400, f2: 5200, q: 0.7, d: 0.26, g: 0.2, a: 0.08, bus: 'w' }); S.tone({ f: pick(PENTA), d: 0.8, g: 0.07, bus: 'w' }); },
      step: function (e, H) { every(e, 0.16, 5, function (i) { const l = i % 3 !== 0; add('book', l ? -50 : 450, rnd(H * 0.16, H * 0.55), { vx: (l ? 1 : -1) * rnd(130, 220), vy: rnd(-45, 10), l: 3.6, r: rnd(20, 34), a: rnd(0, 6), c: pick(['#b8473d', '#3f6f9c', '#d9a441', '#4e8a63', '#7a5a94']) }); S.noise({ f: rnd(1400, 2800), f2: 900, q: 0.8, d: 0.14, g: 0.2, a: 0.04, bus: 'w' }); if (i % 3 === 0) S.tone({ f: PENTA[(i / 3 * 2) % 8 | 0], d: 0.9, g: 0.08, bus: 'w' }); }); } },

    undokai: { name: '大玉ころがし', d: 6.6, caps: [[0, '大玉、とおりまーす！'], [3.2, '…いまの、たまごじゃない？']], end: 'ナイスジャンプ！！',
      tap: function (x, y) { spray('paper', x, y, 14, 260, { g: 330, up: 150, dr: 1, l: function () { return rnd(0.9, 1.6); }, c: function () { return pick(KAMI); } }); S.tone({ f: 2200, f2: 2400, d: 0.12, g: 0.12, bus: 'w' }); S.noise({ f: 1200, f2: 1800, q: 0.7, d: 0.5, g: 0.25, a: 0.12, bus: 'w' }); },
      step: function (e, H, sx) {
        every(e, 0.14, 6, function (i) { S.noise({ f: 180, q: 0.8, type: 'lowpass', d: 0.16, g: 0.55, bus: 'w' }); if (i % 10 === 0) S.noise({ f: 1000, f2: 1700, q: 0.6, d: 1.2, g: 0.3, a: 0.4, bus: 'w' }); S.tone({ f: [523, 659, 784, 659, 587, 698, 880, 698][i % 8], d: 0.13, g: 0.1, type: 'triangle', bus: 'w' }); });
        for (let i = 0; i < 3; i++) { const x = -120 + (e.t - i * 1.45) * 235; if (!e['j' + i] && x > sx - 95) { e['j' + i] = true; TOY.hop(); } }
      },
      back: function (c, e, H) {
        for (let i = 0; i < 3; i++) {
          const q = e.t - i * 1.45; if (q < 0) continue;
          const x = -120 + q * 235, r = 84, y = H * 0.56 - r * 0.55 - Math.abs(Math.sin(q * 5)) * 16; if (x > 540) continue;
          A.ell(c, x, H * 0.56 + r * 0.5, r * 0.8, 11, 'rgba(70,40,10,.25)');
          c.save(); c.translate(x, y); c.rotate(q * 2.8);
          if (i === 2) { c.scale(1.6, 1.6); c.beginPath(); c.moveTo(0, -60); c.bezierCurveTo(32, -60, 44, -12, 44, 8); c.bezierCurveTo(44, 36, 24, 50, 0, 50); c.bezierCurveTo(-24, 50, -44, 36, -44, 8); c.bezierCurveTo(-44, -12, -32, -60, 0, -60); c.fillStyle = '#fff3df'; c.fill(); A.circ(c, -12, 4, 4.5, '#2b1a14'); A.circ(c, 12, 4, 4.5, '#2b1a14'); A.ell(c, 0, 18, 5, 7, '#a33'); }
          else { A.circ(c, 0, 0, r, i ? '#fbfbf7' : '#e5493e'); const col = i ? '#d9dfe2' : '#b9322a'; A.line(c, [0, -r + 4, 0, r - 4], col, 4); A.line(c, [-r + 4, 0, r - 4, 0], col, 4); [-1, 1].forEach(function (d) { c.beginPath(); c.ellipse(0, 0, r * 0.55, r - 4, d > 0 ? 0 : Math.PI / 2, 0, TAU); c.strokeStyle = col; c.lineWidth = 4; c.stroke(); }); }
          c.restore(); A.ell(c, x - 28, y - 42, 14, 9, 'rgba(255,255,255,.6)', -0.6);
        }
      } }
  };

  /* ---------- 粒の絵 ---------- */
  function drawP(c, p) {
    const q = clamp(p.l / p.m, 0, 1), r = p.r;
    c.globalAlpha = Math.min(1, q * 2.6);
    if (p.k === 'streak') { const k = 0.13; A.line(c, [p.x, p.y, p.x - p.vx * k, p.y - p.vy * k], p.c, r); return; }
    if (p.k === 'dot') { A.circ(c, p.x, p.y, r * (0.35 + 0.65 * q), p.c); return; }
    if (p.k === 'ring') { A.arc(c, p.x, p.y, r * (1 - q * q) + 2, 0, TAU, p.c, 5 * q + 0.5); return; }
    c.save(); c.translate(p.x, p.y);
    switch (p.k) {
      case 'drop': A.ell(c, 0, 0, r * 0.6, r, p.c, Math.atan2(p.vy, p.vx) - Math.PI / 2); break;
      case 'bubble': A.arc(c, 0, 0, r, 0, TAU, 'rgba(255,255,255,.85)', 2); A.ell(c, -r * 0.35, -r * 0.4, r * 0.25, r * 0.15, '#fff', -0.6); break;
      case 'glyph': c.rotate(p.a); A.txt(c, p.s, 0, 0, r, p.c); break;
      case 'star': { const k = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, w = i % 2 ? r * 0.32 : r; k.push(Math.cos(a) * w, Math.sin(a) * w); } c.rotate(p.a * 0.3); A.poly(c, k, p.c); break; }
      case 'snow': c.rotate(p.a * 0.4); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; A.line(c, [Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a) * r, -Math.sin(a) * r], p.c, 2.4); } break;
      case 'leaf': A.ell(c, 0, 0, r * 1.5, r * 0.65, p.c, p.a); break;
      case 'paper': c.rotate(p.a); c.scale(1, Math.cos(p.a * 2)); c.fillStyle = p.c; c.fillRect(-4, -6, 8, 12); break;
      case 'ticket': c.rotate(p.a); A.rr(c, -14, -8, 28, 16, 2, p.c); A.line(c, [-7, -2, 7, -2], '#a0705a', 1.6); A.line(c, [-7, 3, 2, 3], '#a0705a', 1.6); break;
      case 'sheet': c.rotate(p.a * 0.5); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(p.a))); c.fillStyle = '#fff'; c.fillRect(-r * 0.75, -r, r * 1.5, r * 2); for (let i = 0; i < 3; i++) { c.fillStyle = '#b5c0c8'; c.fillRect(-r * 0.5, -r * 0.6 + i * r * 0.5, r * (1 - i * 0.2), 2); } break;
      case 'negi': A.arc(c, 0, 0, Math.min(r, 8), 0, TAU, p.c, 4); break;
      case 'naruto': c.rotate(p.a); A.circ(c, 0, 0, r, '#fff'); A.arc(c, 0, 0, r * 0.5, 0.3, 5.2, '#ff7f9a', r * 0.17); break;
      case 'egg': c.rotate(p.a); A.ell(c, 0, 0, r * 0.95, r * 1.2, '#c98d52'); A.ell(c, 0, 0, r * 0.8, r * 1.05, '#fff8ea'); A.circ(c, 0, r * 0.12, r * 0.5, '#ff9d2b'); break;
      case 'nori': c.rotate(p.a); A.rr(c, -r, -r * 1.2, r * 2, r * 2.4, 2, '#1f3324'); break;
      case 'chashu': c.rotate(p.a); A.ell(c, 0, 0, r * 1.5, r * 1.1, '#9a5238'); A.ell(c, 0, 0, r * 1.25, r * 0.88, '#e8b090'); A.arc(c, 0, 0, r * 0.5, 0.5, 4.6, '#b8694c', r * 0.18); break;
      case 'kasa': c.rotate(Math.sin(p.a) * 0.9); A.line(c, [0, -r, 0, r * 1.1], '#6b4a35', 3); c.beginPath(); c.arc(0, 0, r * 1.3, Math.PI, TAU); c.closePath(); c.fillStyle = p.c; c.fill(); break;
      case 'hat': c.rotate(Math.sin(p.a) * 0.9); A.rr(c, -r * 0.6, -r * 0.8, r * 1.2, r, r * 0.4, '#f0d79a'); A.ell(c, 0, r * 0.2, r * 1.3, r * 0.28, '#e3c47c'); A.line(c, [-r * 0.55, 0, r * 0.55, 0], p.c, 6); break;
      case 'pants': c.rotate(Math.sin(p.a) * 0.9); A.poly(c, [-r, -r * 0.8, r, -r * 0.8, r * 1.15, r * 0.8, r * 0.15, r * 0.8, 0, 0, -r * 0.15, r * 0.8, -r * 1.15, r * 0.8], p.c); for (let i = -1; i <= 1; i++) A.circ(c, i * r * 0.6, -r * 0.3, 3, '#fff'); break;
      case 'book': { const f = Math.sin(p.a) * r * 0.75, d = p.vx < 0 ? -1 : 1; c.rotate(d * -0.15); [-1, 1].forEach(function (s) { A.poly(c, [0, 2, s * r * 1.15, -f + 2, s * r * 1.15 + d * 6, -f + r * 0.85, d * 6, r * 0.85], p.c); A.poly(c, [0, -2, s * r * 1.05, -f - 1, s * r * 1.05 + d * 5, -f + r * 0.7, d * 5, r * 0.72], s > 0 ? '#fffbee' : '#f0e7d0'); }); break; }
    }
    c.restore();
  }

  /* ---------- 呼びだし口 ---------- */
  const TOY = {
    hop: function () {}, say: function () {}, done: function () {},
    data: D, total: Object.keys(D).length,
    reset: function () { P = []; ev = null; jolt = 0; A.ev.id = ''; },
    busy: function () { return !!ev; },
    tap: function (id, x, y, H) { if (D[id]) D[id].tap(x, y, H); },
    leap: function (id) { return (D[id] && D[id].leap) || [0.42, 1]; },
    start: function (id) { const d = D[id]; if (!d || ev) return false; ev = { id: id, d: d, t: 0, n: 0, c: 0, xw: 999 }; A.ev.id = id; A.ev.t = 0; return true; },
    jolt: function () { const j = jolt; jolt = 0; return j; },
    pose: function (H, sx) { return ev && ev.d.pose ? ev.d.pose(ev, H, sx) : { x: 0, y: 0, r: 0 }; },
    update: function (dt, H, sx) {
      if (ev) {
        const e = ev; e.t += dt; A.ev.t = e.t;
        while (e.c < e.d.caps.length && e.t >= e.d.caps[e.c][0]) { TOY.say(e.d.caps[e.c][1]); e.c++; }
        if (e.d.step) e.d.step(e, H, sx);
        if (e.t >= e.d.d) { ev = null; A.ev.id = ''; TOY.done(e.id, e.d.end); }
      }
      const land = [];
      P = P.filter(function (p) {
        p.vy += p.g * dt; if (p.dr) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vy *= k; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += (p.k === 'book' ? 11 : p.va) * dt; p.l -= dt;
        if (p.fl && p.y > p.fl) { land.push(p); return false; }
        return p.l > 0 && p.y < H + 60;
      });
      land.forEach(function (p) { splash(p.x, p.y, 2, '#ffc766'); });
    },
    draw: function (c, H, front) {
      if (ev) { c.save(); if (front) { if (ev.d.front) ev.d.front(c, ev, H); } else if (ev.d.back) ev.d.back(c, ev, H); c.restore(); }
      if (front) { c.save(); P.forEach(function (p) { drawP(c, p); }); c.restore(); }
    }
  };
  window.TOY = TOY;
})();
