/* 合唱団：見つけた姿を起こすと、それぞれのパートで歌いだす。まだの子は、殻の中からリズムで参加 */
(function () {
  'use strict';
  const A = window.ART, S = window.SND, TAU = Math.PI * 2;
  const $ = function (id) { return document.getElementById(id); };
  const pane = $('choir'), cv = $('q-cv'), c = cv.getContext('2d'), elName = $('q-name'), btnTempo = $('q-tempo');
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const COLS = 4, N = A.SELVES.length, ROWS = Math.ceil(N / COLS);

  /* ---------- 音楽 ---------- */
  const CHORD = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  const TEMPO = [['ふつう', 108], ['はやい', 148], ['ゆっくり', 78]];
  function hz(semi) { return 261.63 * Math.pow(2, semi / 12); }
  function chordHz(bar, n) { return hz(CHORD[bar][n % 3] + 12 * Math.floor(n / 3)); }

  // p=16分音符の並び（数字は音の番号） play(周波数, 遅れ, 番号, 小節)
  const PART = {
    hiyoko: { role: 'メロディ', scale: true, p: ['2.3.4...3.2.....', '4...5.4.3.......', '0.2.3...5.4.3...', '6...4.3.6.......'], play: function (f, at) { S.tone({ f: f * 1.9, f2: f * 2.04, d: 0.2, g: 0.13, a: 0.01, at: at }); S.tone({ f: f * 4, d: 0.07, g: 0.03, at: at }); } },
    kairan: { role: 'ぱらぱら係', p: ['..0...0...0...0.'], play: function (f, at) { S.noise({ f: 5600, f2: 3000, q: 0.8, d: 0.08, a: 0.02, g: 0.17, at: at }); } },
    cone: { role: '警告音', p: ['......0.......0.'], play: function (f, at) { S.tone({ f: f, d: 0.15, g: 0.055, type: 'sawtooth', a: 0.01, at: at }); S.tone({ f: f * 1.5, d: 0.15, g: 0.03, type: 'sawtooth', a: 0.01, at: at }); } },
    kyusu: { role: 'ふっとう笛', p: ['............5...'], play: function (f, at) { S.tone({ f: f * 1.5, f2: f * 2, d: 0.42, g: 0.06, a: 0.08, at: at }); S.noise({ f: 4200, q: 0.6, d: 0.4, a: 0.1, g: 0.06, at: at }); } },
    haniwa: { role: '古代のハモリ', p: ['........4.......'], play: function (f, at) { S.tone({ f: f * 0.96, f2: f, d: 0.95, g: 0.11, a: 0.12, at: at }); S.tone({ f: f * 2, d: 0.7, g: 0.02, a: 0.12, at: at }); } },
    daikon: { role: 'ベース', p: ['0..0..0.1..0..2.'], play: function (f, at) { S.tone({ f: f / 2, d: 0.24, g: 0.27, type: 'triangle', at: at }); S.tone({ f: f / 4, d: 0.24, g: 0.14, at: at }); } },
    chikuwa: { role: '穴の笛', p: ['3.......4.......', '5.......4.......'], play: function (f, at) { S.tone({ f: f, d: 0.95, g: 0.1, type: 'triangle', a: 0.07, at: at }); S.noise({ f: f * 2, q: 5, d: 0.16, a: 0.03, g: 0.05, at: at }); } },
    clock: { role: 'チクタク', p: ['0.1.0.1.0.1.0.1.', '0.1.0.1.0.1.0.1.', '0.1.0.1.0.1.0.1.', '0.1.0.1.0.1.2222'], play: function (f, at, n) { if (n === 2) S.tone({ f: 1568, d: 0.1, g: 0.05, type: 'triangle', at: at }); else S.noise({ f: n ? 3900 : 5600, q: 4, d: 0.025, g: 0.26, at: at }); } },
    tamago: { role: 'ヒビ', p: ['...0..0....0.00.'], play: function (f, at) { S.noise({ f: 2800, q: 5, d: 0.026, g: 0.4, at: at }); S.noise({ f: 4700, q: 5, d: 0.02, g: 0.25, at: at + 0.02 }); } },
    taiyo: { role: 'きらきら', p: ['3.4.5.4.3.4.5.4.'], play: function (f, at) { S.tone({ f: f * 2, d: 0.32, g: 0.042, at: at }); } },
    kotatsu: { role: 'ぬくもり', p: ['0...............'], play: function (f, at, n, bar) { for (let i = 0; i < 3; i++) S.tone({ f: chordHz(bar, i), d: 2.1, g: 0.06, a: 0.35, at: at }); } },
    post: { role: '投函ドラム', p: ['....0.......0...'], play: function (f, at) { S.noise({ f: 1700, q: 0.8, d: 0.12, g: 0.36, at: at }); S.tone({ f: 200, f2: 120, d: 0.1, g: 0.22, type: 'triangle', at: at }); } },
    kyoryu: { role: 'がお', p: ['..............0.'], play: function (f, at) { S.tone({ f: f * 0.72, f2: f * 0.36, d: 0.26, g: 0.1, type: 'sawtooth', a: 0.03, at: at }); S.noise({ f: 500, f2: 250, q: 1, d: 0.24, g: 0.2, a: 0.03, at: at }); } },
    sentaku: { role: 'じゃぶじゃぶ', p: ['0...1...0...1...'], play: function (f, at, n) { S.noise({ f: n ? 1200 : 500, f2: n ? 500 : 1200, q: 0.9, d: 0.42, a: 0.16, g: 0.2, at: at }); } },
    purin: { role: 'ぷるん', p: ['0.......2..4....'], play: function (f, at) { S.tone({ f: f, f2: f * 1.5, d: 0.12, g: 0.15, at: at }); S.tone({ f: f * 1.5, f2: f, d: 0.2, g: 0.13, at: at + 0.09 }); } },
    denkyu: { role: 'ひらめき', p: ['..6...7...6...8.'], play: function (f, at) { S.tone({ f: f, d: 0.55, g: 0.05, type: 'triangle', at: at }); S.tone({ f: f * 2.01, d: 0.25, g: 0.018, at: at }); } },
    edamame: { role: '3人ぐみ', p: ['....345.....543.'], play: function (f, at) { S.tone({ f: f * 2, f2: f * 2.1, d: 0.08, g: 0.032, type: 'square', at: at }); } },
    ishi: { role: 'どすん', p: ['0.......0.0.....'], play: function (f, at) { S.tone({ f: 135, f2: 42, d: 0.22, g: 0.6, at: at }); } }
  };
  const EGG_P = ['0...0...0...0...', '..0...0...0...0.', '0..0..0...0.0...', '......00......00', '....0..0....0...'];

  /* ---------- 状態 ---------- */
  let cells = [], on = false, run = 0, next = 0, step = 0, queue = [], floats = [], tempo = 0, crown = false, known = -1, beat = -9;
  let W = 400, H = 500, K = 1, party = 0, bits = [];

  function dimSprite(s) {
    const k = document.createElement('canvas'); k.width = k.height = 220;
    const x = k.getContext('2d'); x.translate(110, 200); x.scale(1.55, 1.55); s.d(x, 1);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(44,24,62,.68)'; x.fillRect(0, 0, 220, 220);
    return k;
  }
  function build(mem) {
    const old = {}; cells.forEach(function (k) { old[k.s.id] = k.on; });
    const had = cells.length > 0;
    cells = A.SELVES.map(function (s, i) {
      const ok = mem.s.indexOf(s.id) >= 0;
      return { s: s, i: i, ok: ok, on: !!old[s.id], last: -9, dim: ok ? dimSprite(s) : null, part: ok ? PART[s.id] : null };
    });
    const got = mem.s.length;
    if (!had || got !== known) { // はじめて、または新しい子が来た時：新入りが歌っている状態から
      mem.s.slice(had ? -1 : -4).forEach(function (id) { cells.forEach(function (k) { if (k.s.id === id) k.on = true; }); });
      for (let i = 0; i < N && count() < 3; i++) if (!cells[i].ok) cells[i].on = true;
    }
    known = got;
  }
  function count() { return cells.filter(function (k) { return k.on; }).length; }

  function label() {
    const a = cells.filter(function (k) { return k.on; }), h = a.filter(function (k) { return k.ok; }), n = a.length;
    let s;
    if (!n) s = '寝ている子をタップ！ 起きて歌います';
    else if (!h.length) s = '殻の中からの合奏（' + n + '）';
    else if (n === N && h.length === N) s = '殻なし！ 全員大合唱！！';
    else if (n === 1) s = h[0].s.name + 'の ソロ';
    else if (n === 2 && h.length === 2) s = h[0].s.name + 'と' + h[1].s.name + 'の デュオ';
    else s = h[h.length - 1].s.name + 'と なかまたち（' + n + '）';
    elName.textContent = s + (S.isMuted() ? '　※いま「音 なし」です' : '');
  }
  function pop(k, s) { floats = floats.filter(function (f) { return f.k !== k; }); floats.push({ k: k, s: s, t: 0 }); }

  function toggle(k) {
    k.on = !k.on;
    if (k.on) {
      if (k.ok) { S.cry(k.s.cry[0], k.s.cry[1]); pop(k, k.part ? k.part.role : 'ラララ'); }
      else { S.knock(); pop(k, 'コツコツ'); }
    } else { S.tone({ f: 420, f2: 210, d: 0.16, g: 0.1 }); pop(k, k.ok ? 'すやぁ' : '…'); }
    k.last = S.time(); label(); celebrate();
  }
  function celebrate() { if (count() === N) { party = 3; S.cheer(); } }

  /* ---------- 演奏 ---------- */
  function play(now) {
    if (next < now - 0.4 || next > now + 1) { next = now + 0.08; queue = []; cells.forEach(function (k) { k.last = -9; }); beat = -9; } // 時計が切りかわった時
    while (next < now + 0.13) {
      const q = step % 16, bar = Math.floor(step / 16) % 4, at = Math.max(0, next - now);
      cells.forEach(function (k) {
        if (!k.on) return;
        const P = k.part, pat = P ? P.p[bar % P.p.length] : EGG_P[k.i % EGG_P.length], ch = pat.charAt(q);
        if (ch === '.') return;
        const n = Number(ch);
        if (P) P.play(P.scale ? hz(SCALE[n]) : chordHz(bar, n), at, n, bar);
        else { const f = 290 + (k.i * 53) % 260; S.tone({ f: f, f2: f * 0.6, d: 0.06, g: 0.17, type: 'triangle', at: at }); S.noise({ f: 2100, q: 3, d: 0.02, g: 0.14, at: at }); }
        queue.push({ k: k, t: next });
      });
      if (q % 4 === 0) queue.push({ k: null, t: next });
      step++; next += 60 / TEMPO[tempo][1] / 4;
    }
    queue = queue.filter(function (e) {
      if (e.t > now) return true;
      if (!e.k) beat = e.t;
      else { if (e.t - e.k.last > 0.3 && bits.length < 60) { const p = place(e.k.i); bits.push({ s: '♪', x: p.x + (Math.random() - 0.5) * 50, y: p.y - 62 * p.z / 0.72, vy: -42, l: 0.8, c: e.k.ok ? '#ffe9a8' : '#c9b2dd' }); } e.k.last = e.t; }
      return false;
    });
  }

  /* ---------- 絵 ---------- */
  function place(i) {
    const r = Math.floor(i / COLS), n = Math.min(COLS, N - r * COLS), rh = H / ROWS;
    return { x: 200 + (i % COLS - (n - 1) / 2) * 97, y: (r + 1) * rh - 19, z: clamp((rh - 24) / 122, 0.15, 0.72), rh: rh };
  }
  function fit() {
    const w = cv.clientWidth || 390, h = cv.clientHeight || 480, d = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(w * d), ph = Math.round(h * d);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    K = pw / 400; W = 400; H = ph / K;
  }
  function egg(x, y, z, k, now) {
    const hop = Math.max(0, 1 - (now - k.last) / 0.2), tilt = k.on ? Math.sin(hop * Math.PI * 2) * 0.16 : 0;
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(z, z);
    c.beginPath(); c.moveTo(0, -94); c.bezierCurveTo(26, -94, 39, -56, 39, -36); c.bezierCurveTo(39, -10, 22, 0, 0, 0); c.bezierCurveTo(-22, 0, -39, -10, -39, -36); c.bezierCurveTo(-39, -56, -26, -94, 0, -94);
    c.fillStyle = k.on ? '#ffe8cf' : '#6d5478'; c.fill();
    A.ell(c, -18, -56, 6, 14, k.on ? '#fff' : '#846a90', 0.3);
    if (k.on) { A.line(c, [-20, -34, -9, -42, 1, -32, 12, -42, 22, -35], '#b5623c', 3); } else A.txt(c, '？', 2, -40, 30, '#9c84a8');
    c.restore();
  }
  function draw(now, dt) {
    fit();
    c.setTransform(K, 0, 0, K, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    const pulse = Math.exp(-Math.max(0, now - beat) * 7) * (count() ? 1 : 0);
    for (let r = 0; r < ROWS; r++) { // ひな段
      const y = (r + 1) * H / ROWS; A.rr(c, 4, y - 25, 392, 23, 7, r % 2 ? '#8a4d3c' : '#9b5943'); A.rr(c, 4, y - 25, 392, 5, 3, '#c67f59');
    }
    cells.forEach(function (k) {
      const p = place(k.i), since = Math.max(0, now - k.last), hop = since < 0.24 ? Math.sin(since / 0.24 * Math.PI) : 0;
      if (k.on) {
        c.globalAlpha = 0.14 + pulse * 0.1; A.poly(c, [p.x - 16, p.y - p.rh + 20, p.x + 16, p.y - p.rh + 20, p.x + 44, p.y, p.x - 44, p.y], '#ffe7a0');
        c.globalAlpha = 0.55; A.ell(c, p.x, p.y, 43, 7, '#ffe7a0'); c.globalAlpha = 1;
      }
      if (!k.ok) egg(p.x, p.y, p.z * 0.95, k, now);
      else if (!k.on) { const w = 220 / 1.55 * p.z, b = 1 + Math.sin(now * 1.8 + k.i) * 0.015; c.drawImage(k.dim, p.x - w / 2, p.y - w * b * 200 / 220, w, w * b); }
      else {
        c.save(); c.translate(p.x, p.y - hop * 9); c.rotate(Math.sin(now * 3.4 + k.i) * 0.05); c.scale(p.z * (1 - hop * 0.07), p.z * (1 + hop * 0.1)); k.s.d(c, now);
        if (crown) { A.poly(c, [-20, -106, -24, -126, -11, -116, 0, -132, 11, -116, 24, -126, 20, -106], '#ffcf33'); A.line(c, [-18, -108, 18, -108], '#c98a12', 3); }
        c.restore();
      }
      A.txt(c, k.ok ? k.s.name : '？？？', p.x, p.y + 9, k.ok && k.s.name.length > 6 ? 12 : 13.5, k.on ? '#fff3cf' : '#f0cdb8');
    });
    if (party > 0) { party -= dt; if (bits.length < 90) bits.push({ s: '', x: Math.random() * 400, y: -8, vy: 110 + Math.random() * 120, l: 4, c: ['#ff5d5d', '#ffd03d', '#4cc3ff', '#7ddc6a'][Math.floor(Math.random() * 4)] }); }
    bits = bits.filter(function (b) {
      b.y += b.vy * dt; b.l -= dt; c.globalAlpha = clamp(b.l * 2, 0, 1);
      if (b.s) A.txt(c, b.s, b.x + Math.sin(b.l * 9) * 4, b.y, 17, b.c); else { c.fillStyle = b.c; c.fillRect(b.x + Math.sin(b.l * 6) * 10, b.y, 7, 5 + Math.sin(b.l * 14) * 4); }
      return b.l > 0 && b.y < H + 10;
    });
    c.globalAlpha = 1;
    floats = floats.filter(function (f) {
      f.t += dt; const p = place(f.k.i), z = Math.min(1, f.t * 10) * Math.min(1, Math.max(0, 1.3 - f.t) * 8), w = f.s.length * 14 + 20, x = clamp(p.x, w / 2 + 4, 396 - w / 2), y = Math.max(18, p.y - p.rh * 0.74);
      c.save(); c.translate(x, y); c.scale(z, z); A.rr(c, -w / 2, -14, w, 28, 13, '#fff'); A.txt(c, f.s, 0, 1, 14, '#2b1a14'); c.restore();
      return f.t < 1.3;
    });
  }

  let prev = 0;
  function loop(id) {
    if (!on || id !== run) return;
    window.requestAnimationFrame(function () { loop(id); });
    try { const now = S.time(), p = performance.now(), dt = clamp((p - prev) / 1000, 0, 0.05); prev = p; play(now); draw(now, dt); } catch (e) { /* つぎの1枚で描きなおす */ }
  }

  /* ---------- 操作 ---------- */
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); S.init();
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 400, y = (e.clientY - r.top) / r.height * H;
    let best = null, bd = 64;
    cells.forEach(function (k) { const p = place(k.i), d = Math.hypot(p.x - x, p.y - p.rh * 0.38 - y); if (d < bd) { bd = d; best = k; } });
    if (best) toggle(best);
  });
  $('q-auto').addEventListener('click', function () { // 見つけた子を中心に、ちょうどいい人数で
    S.init(); const want = 5 + Math.floor(Math.random() * 3), a = cells.slice().sort(function () { return Math.random() - 0.5; }).sort(function (p, q) { return q.ok - p.ok; });
    a.forEach(function (k, i) { k.on = i < want; if (k.on) pop(k, k.ok && k.part ? k.part.role : 'コツ'); });
    S.hop(); label();
  });
  $('q-all').addEventListener('click', function () {
    S.init(); const all = count() === N; cells.forEach(function (k) { k.on = !all; });
    if (all) S.noise({ f: 5200, q: 0.6, d: 0.5, a: 0.1, g: 0.2 }); // しーっ
    label(); allLabel(); celebrate();
  });
  btnTempo.addEventListener('click', function () { S.init(); tempo = (tempo + 1) % TEMPO.length; btnTempo.textContent = TEMPO[tempo][0]; S.hop(); });
  function allLabel() { $('q-all').textContent = count() === N ? 'しーっ' : '全員'; }
  ['pointerup', 'click'].forEach(function (t) { pane.addEventListener(t, allLabel); });

  window.CHOIR = {
    open: function (mem) {
      crown = mem.c.length >= Object.keys(A.COMBO).length;
      build(mem); label(); allLabel(); on = true; run++; step = 0; next = -99; queue = []; floats = []; bits = []; party = 0; prev = performance.now();
      loop(run);
    },
    label: label,
    close: function () { on = false; }
  };
})();
