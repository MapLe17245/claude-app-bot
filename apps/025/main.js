/* 本体：殻を内側から割る */
(function () {
  'use strict';
  const W = 400, TAU = Math.PI * 2;
  const $ = function (id) { return document.getElementById(id); };
  const stage = $('stage'), cv = $('cv'), c = cv.getContext('2d');
  const elVoice = $('voice'), elIntro = $('intro'), elCard = $('card'), elLayer = $('layer'), btnMute = $('mute'), btnAgain = $('again'), btnPeek = $('peek');
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  let H = 800, S = 1, cssW = 400;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  function canvas(w, h) { const k = document.createElement('canvas'); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h)); return k; }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // 内側の色：a=中心 b=中間 c=ふち s=かけら
  // mat=音の材質 on=つついた時の文字
  const PALS = [
    { a: '#ffb878', b: '#cf6433', c: '#3f120a', s: '#ffe8cf', mark: 'dot', mat: 'egg', name: 'ふつうの殻', on: ['コツ', 'コン', 'ピシ', 'パキ', 'ミシ'] },
    { a: '#b4e6ff', b: '#4488ba', c: '#0e2140', s: '#dff3ff', mark: 'shine', mat: 'glass', name: 'ガラスの殻', on: ['キン', 'カラン', 'チリ', 'ピシ'] },
    { a: '#e0f3a6', b: '#789f40', c: '#1a2c0d', s: '#f2fadb', mark: 'bamboo', mat: 'bamboo', name: '竹の殻', on: ['カコ', 'ポク', 'カン', 'コン'] },
    { a: '#ffc8dc', b: '#c8588e', c: '#3a1230', s: '#ffe9f1', mark: 'stripe', mat: 'candy', name: 'あめの殻', on: ['カリ', 'ポリ', 'パリ', 'コリ', 'カリ', 'ポリ', 'あまい'] },
    { a: '#ffdd9c', b: '#bd7f35', c: '#3e2008', s: '#ffe9bd', mark: 'dot', mat: 'senbei', name: 'せんべいの殻', on: ['バリ', 'ボリ', 'ザク', 'バリバリ', 'ザク', 'しょっぱい'] },
    { a: '#dcc8ff', b: '#8460be', c: '#201245', s: '#f1e8ff', mark: 'ring', mat: 'bell', name: '鈴の殻', on: ['リン', 'シャラ', 'チリン', 'リーン'] },
    { a: '#ecd0a4', b: '#b38a58', c: '#3c2712', s: '#e0bd8c', mark: 'carton', mat: 'carton', name: '段ボールの殻', on: ['ボフ', 'ベコ', 'バフ', 'ボコ'] }
  ];

  // まれに出る。ここから生まれると、かんむりつき
  const GOLD = { a: '#fff0a0', b: '#d99a1e', c: '#4a2a02', s: '#fff3b8', mark: 'shine', mat: 'bell', name: '金の殻', on: ['キラッ', 'リン', 'キーン', 'ピカッ'] };

  const G = {
    golds: 0, state: 'egg', world: null, self: null, shell: null, next: null, depth: 1, eggNo: 0, pal: PALS[0],
    t: 0, step: 0, bornT: -1, gap: 0, now: 0, started: false,
    falling: [], dust: [], floats: [], kills: [], shake: 0, flash: 0, cover: 0, intro: 0, introTex: null,
    heartT: 0, pulse: 0, lineI: 0, lineT: 0, lineText: '', shown: '',
    peck: { x: 200, y: 400, t: -9 }, press: null, ch: null, cardT: -1, ground: 500, halfX: 200, halfY: 500,
    pecks: 0, knock: null, knockAt: 9, talks: [], met: {}, metN: 0, poke: 0, party: 0, hint: false, photo: false, paused: false,
    fun: 0, fresh: false, butts: 0, scr: 0, polite: false, life: 0, walk: 0, eye: {},
    voiceT: 0, read: false, readT: 0, autoMin: false, top: 153, cloud: false, eyeY: -150, wide: 60, foot: 50
  };
  const FUN = 6; // この回数つつくと「大さわぎ」
  const READ = 5.5; // 出生とどけが出てから、この秒数は大さわぎを始めない
  // 世界ごとの、立てる地面のいちばん上（たてに対する割合）
  const FLOOR = { hanabi: 0.74, sento: 0.53, kaigi: 0.52, densha: 0.55, tsuki: 0.49, umi: 0.55, senpuki: 0.65, ramen: 0.53, reizoko: 0.5, toshokan: 0.55, undokai: 0.4 };

  /* ---------- 画面サイズ ---------- */
  let maxDpr = 2; // 重い端末では、frame() が細かさを少し下げる
  function resize() {
    const vw = window.innerWidth || 390, vh = window.innerHeight || 700, oldH = H, oldW = cssW;
    const sw = Math.max(200, Math.min(vw, Math.round(vh * 0.66)));
    stage.style.width = sw + 'px'; cssW = sw; stage.classList.toggle('slim', sw < 375); stage.classList.toggle('tiny', sw < 316);
    G.top = ((elVoice.offsetTop || 58) + 44) * W / sw + 55; // ふきだしが、上の声と重ならない高さ
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const pw = Math.round(sw * dpr), ph = Math.max(200, Math.round(vh * dpr));
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    S = cv.width / W; H = cv.height / S;
    if (G.state === 'world' && G.ch && (Math.abs(H - oldH) > 2 || cssW !== oldW)) { // 画面の大きさが変わったら、立つ場所も決めなおす
      home(); const h = G.ch; h.x = h.fx = h.tx = G.halfX; h.y = h.fy = h.ty = G.ground; h.t = h.d; h.h = 0;
    }
    if (G.paused) { try { render(); } catch (e) { /* つぎの1枚で描きなおす */ } }
  }
  /* ---------- 立てる場所 ---------- */
  function cardTop() { return elCard.offsetTop * W / cssW; } // 出生とどけの上のはし（大きさに合わせて変わる）
  function floor() { return { lo: H * (FLOOR[G.world.id] || 0.55) + 14, hi: cardTop() - 6 }; }
  function home() {
    const min = elCard.classList.contains('min'); // とどけを開いた時の高さで決める（小さくしている時に画面が変わっても、あとでかくれない）
    elCard.classList.remove('min');
    G.ground = clamp(Math.min(H * 0.67, cardTop() - 30), H * 0.34, H * 0.7);
    elCard.classList.toggle('min', min);
    G.halfX = 200; G.halfY = G.ground - 16;
    G.cloud = G.ground + 26 < H * (FLOOR[G.world.id] || 0.55) - 22; // 地面より上なら、雲にのせる
  }
  function jumpMax(y) { return Math.max(24, y - 165 - (G.top - 48)); } // 頭が上の声にかくれない高さまで
  function lockCard(on) { btnAgain.disabled = btnPeek.disabled = $('shoot').disabled = on; } // 連打のいきおいで、読む前に閉じてしまわないように
  function setCard(min) {
    elCard.classList.toggle('min', min); btnPeek.textContent = min ? 'とどけ' : '景色';
    const h = G.ch; if (!min && h && h.x !== undefined && h.ty > cardTop()) leap(G.halfX, G.ground, 70); // とどけの裏にかくれたら、殻にもどる
  }

  /* ---------- 殻の内側の模様 ---------- */
  function makeTex(pal) {
    const k = 1.5, t = canvas(W * k, H * k), x = t.getContext('2d');
    x.scale(k, k);
    const g = x.createRadialGradient(200, H * 0.42, 20, 200, H * 0.46, H * 0.66);
    g.addColorStop(0, pal.a); g.addColorStop(0.5, pal.b); g.addColorStop(1, pal.c);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const px = rnd(0, W), py = rnd(0, H), r = rnd(25, 85), m = x.createRadialGradient(px, py, 0, px, py, r);
      const col = i % 2 ? '255,255,255' : '0,0,0';
      m.addColorStop(0, 'rgba(' + col + ',.07)'); m.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = m; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    x.globalAlpha = 0.26; x.strokeStyle = pal.c; x.fillStyle = pal.c; x.lineCap = 'round';
    if (pal.mark === 'dot') for (let i = 0; i < 70; i++) { x.beginPath(); x.ellipse(rnd(0, W), rnd(0, H), rnd(1.5, 9), rnd(1.5, 7), rnd(0, 3), 0, TAU); x.fill(); }
    else if (pal.mark === 'ring') for (let i = 0; i < 26; i++) { x.lineWidth = rnd(2, 6); x.beginPath(); x.arc(rnd(0, W), rnd(0, H), rnd(8, 30), 0, TAU); x.stroke(); }
    else if (pal.mark === 'carton') { x.lineWidth = 3; for (let q = 6; q < W; q += 13) { x.beginPath(); x.moveTo(q, 0); x.lineTo(q, H); x.stroke(); } }
    else if (pal.mark === 'bamboo') { for (let q = 0; q <= W; q += 50) { x.lineWidth = 4; x.beginPath(); x.moveTo(q, 0); x.lineTo(q, H); x.stroke(); x.lineWidth = 9; for (let y = 40 + (q * 1.7) % 150; y < H; y += 190) { x.beginPath(); x.moveTo(q + 5, y); x.quadraticCurveTo(q + 25, y + 8, q + 45, y); x.stroke(); } } }
    else if (pal.mark === 'shine') { x.strokeStyle = '#fff'; for (let i = 0; i < 16; i++) { const px = rnd(0, W), py = rnd(0, H), l = rnd(30, 120); x.lineWidth = rnd(2, 14); x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py - l); x.stroke(); } }
    else for (let y = 20; y < H; y += 62) { x.lineWidth = 15; x.beginPath(); for (let q = -20; q <= 420; q += 20) x.lineTo(q, y + Math.sin(q * 0.025 + y) * 15 + Math.pow((q - 200) / 200, 2) * 26); x.stroke(); }
    // うすい膜のすじ
    x.globalAlpha = 0.16; x.strokeStyle = pal.c;
    for (let i = 0; i < 12; i++) {
      let px = rnd(0, W), py = rnd(0, H), a = rnd(0, TAU); x.lineWidth = rnd(1, 2.6); x.beginPath(); x.moveTo(px, py);
      for (let j = 0; j < 12; j++) { a += rnd(-0.6, 0.6); px += Math.cos(a) * 17; py += Math.sin(a) * 17; x.lineTo(px, py); } x.stroke();
    }
    x.globalAlpha = 0.1;
    for (let i = 0; i < 700; i++) { x.fillStyle = i % 2 ? '#fff' : '#000'; x.fillRect(rnd(0, W), rnd(0, H), 1.4, 1.4); }
    return t;
  }

  /* ---------- 殻（ボロノイ分割） ---------- */
  function clipPoly(p, a, b, id) {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, out = [];
    for (let i = 0; i < p.length; i++) {
      const u = p[i], v = p[(i + 1) % p.length];
      const su = (u.x - mx) * dx + (u.y - my) * dy, sv = (v.x - mx) * dx + (v.y - my) * dy;
      if (su <= 0) {
        out.push(u);
        if (sv > 0) { const k = su / (su - sv); out.push({ x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k, n: id }); }
      } else if (sv <= 0) { const k = su / (su - sv); out.push({ x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k, n: u.n }); }
    }
    return out;
  }

  function buildShell(pal, tex) {
    const SH = H, M = 14, cols = 8, rows = Math.max(8, Math.round(SH / 52)), pts = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      pts.push({ x: (q + 0.5 + (r % 2 ? 0.25 : -0.25) + rnd(-0.32, 0.32)) * W / cols, y: (r + 0.5 + rnd(-0.32, 0.32)) * SH / rows });
    }
    const verts = [], edges = [], map = {}, cells = [];
    function vid(p) {
      for (let i = 0; i < verts.length; i++) { const dx = verts[i].x - p.x, dy = verts[i].y - p.y; if (dx * dx + dy * dy < 0.04) return i; }
      verts.push({ x: p.x, y: p.y, e: [] }); return verts.length - 1;
    }
    pts.forEach(function (a, ia) {
      let p = [{ x: -M, y: -M, n: -1 }, { x: W + M, y: -M, n: -1 }, { x: W + M, y: SH + M, n: -1 }, { x: -M, y: SH + M, n: -1 }];
      for (let ib = 0; ib < pts.length && p.length; ib++) {
        if (ib === ia) continue;
        const b = pts[ib]; if (Math.abs(b.x - a.x) > 240 || Math.abs(b.y - a.y) > 240) continue;
        p = clipPoly(p, a, b, ib);
      }
      const cell = { id: ia, x: a.x, y: a.y, edges: [], poly: [], alive: true, dying: false, border: false, hp: 1, hp0: 1 };
      cell.hp = cell.hp0 = rnd(1.5, 2.7);
      const ids = p.map(vid);
      for (let i = 0; i < p.length; i++) {
        const va = ids[i], vb = ids[(i + 1) % p.length];
        if (va === vb) continue;
        const lo = Math.min(va, vb), hi = Math.max(va, vb), key = lo + '_' + hi;
        let e = map[key];
        if (!e) {
          const A = verts[lo], B = verts[hi], dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy), line = [[A.x, A.y]];
          if (p[i].n >= 0 && len > 8) { const n = len > 26 ? 3 : 2; for (let j = 1; j <= n; j++) { const k = j / (n + 1), o = rnd(-0.1, 0.1); line.push([A.x + dx * k - dy * o, A.y + dy * k + dx * o]); } }
          line.push([B.x, B.y]);
          e = { i: edges.length, a: lo, b: hi, c1: ia, c2: -1, pts: line, crack: false, t0: 0, rev: false };
          map[key] = e; edges.push(e); verts[lo].e.push(e.i); verts[hi].e.push(e.i);
        } else e.c2 = ia;
        if (p[i].n < 0) cell.border = true;
        cell.edges.push(e.i);
        const q = e.a === va ? e.pts : e.pts.slice().reverse();
        for (let j = 0; j < q.length - 1; j++) cell.poly.push(q[j]);
      }
      cells.push(cell);
    });
    return { H: SH, pal: pal, tex: tex || makeTex(pal), cells: cells, edges: edges, verts: verts, total: cells.length, dead: 0, dirty: true, anim: 0, paths: null };
  }

  function other(e, id) { return e.c1 === id ? e.c2 : e.c1; }
  function gone(sh, id) { return id >= 0 && (!sh.cells[id].alive || sh.cells[id].dying); }

  function crackFrom(sh, v, ang, steps, t) {
    let cur = v;
    for (let s = 0; s < steps; s++) {
      let best = null, bc = 0.1;
      sh.verts[cur].e.forEach(function (ei) {
        const e = sh.edges[ei]; if (e.c2 < 0) return;
        const o = sh.verts[e.a === cur ? e.b : e.a], me = sh.verts[cur];
        const k = Math.cos(Math.atan2(o.y - me.y, o.x - me.x) - ang) - (e.crack ? 0.25 : 0);
        if (k > bc) { bc = k; best = e; }
      });
      if (!best) return;
      if (!best.crack) {
        best.crack = true; best.t0 = t; best.rev = best.a !== cur;
        sh.cells[best.c1].hp -= 0.13; sh.cells[best.c2].hp -= 0.13;
        sh.anim = Math.max(sh.anim, t + 0.1);
      }
      t += 0.04; cur = best.a === cur ? best.b : best.a; ang += rnd(-0.55, 0.55);
    }
  }

  function kill(cell, delay) { if (!cell.alive || cell.dying) return; cell.dying = true; G.kills.push({ cell: cell, at: G.now + delay }); }

  /* ---------- つつく ---------- */
  function hit(x, y, pw, ext) { // ext=外からのノック
    const sh = G.shell; if (!sh || G.state !== 'egg') return;
    if (!G.started) { G.started = true; elIntro.classList.add('off'); }
    if (!ext) {
      if (pw > 1.2) G.butts++; else if (pw < 0.8) G.scr++;
      if (pw >= 0.8) { G.pecks++; G.walk += Math.min(260, Math.hypot(x - G.peck.x, y - G.peck.y)); }
      answerKnock();
    }
    const ky = H / sh.H; let sy = y / ky, near = null, nd = 1e9;
    sh.cells.forEach(function (k) { if (!k.alive || k.dying) return; const d = Math.hypot(k.x - x, k.y - sy); if (d < nd) { nd = d; near = k; } });
    if (!near) return;
    if (nd > 48) { // 穴の中を押しても、近くの殻に当たる
      if (!ext && pw >= 0.8 && G.world.spots) G.world.spots.forEach(function (p, i) { // 穴ごしに、外の住人と目が合う
        if (G.eye[i] || Math.hypot(p[0] - x, p[1] * H - y) > 52) return;
        G.eye[i] = 1; G.floats.push({ x: clamp(p[0], 90, 310), y: Math.max(130, y - 50), s: '目が合った！', t: -0.5, k: 1 }); SND.voice(G.world.pitch * 1.5, 3);
      });
      x = near.x; sy = near.y;
    }
    const R = 74 + pw * 20;
    sh.cells.forEach(function (k) {
      if (!k.alive || k.dying) return;
      const d = Math.hypot(k.x - x, k.y - sy); if (d > R) return;
      const weak = k.edges.some(function (ei) { return gone(sh, other(sh.edges[ei], k.id)); });
      k.hp -= pw * (1 - d / R) * (weak ? 1.15 : 0.95);
    });
    let nv = 0, vd = 1e9;
    sh.verts.forEach(function (v, i) { const d = Math.hypot(v.x - x, v.y - sy); if (d < vd) { vd = d; nv = i; } });
    const n = pw < 0.8 ? 1 : 2 + Math.round(pw), a0 = rnd(0, TAU);
    for (let i = 0; i < n; i++) crackFrom(sh, nv, a0 + i / n * TAU + rnd(-0.4, 0.4), Math.round(rnd(1, 3) + pw * 1.3), G.now + 0.01);

    sh.cells.forEach(function (k) {
      if (!k.alive || k.dying) return;
      const free = k.edges.every(function (ei) { const e = sh.edges[ei]; return e.crack || gone(sh, other(e, k.id)); });
      if (k.hp <= 0 || (free && !k.border)) kill(k, 0.02 + Math.random() * 0.06);
    });
    // 支えのない島は落ちる
    const ok = {}, stack = [];
    sh.cells.forEach(function (k) { if (k.border && k.alive && !k.dying) { ok[k.id] = 1; stack.push(k.id); } });
    while (stack.length) {
      const k = sh.cells[stack.pop()];
      k.edges.forEach(function (ei) { const o = other(sh.edges[ei], k.id); if (o >= 0 && !ok[o] && !gone(sh, o)) { ok[o] = 1; stack.push(o); } });
    }
    let w = 0; sh.cells.forEach(function (k) { if (k.alive && !k.dying && !ok[k.id]) kill(k, 0.14 + (w++) * 0.035); });

    sh.dirty = true;
    const py = sy * ky;
    if (ext) { G.shake = Math.max(G.shake, 5); for (let i = 0; i < 8; i++) addDust(x, py, sh.pal.s, 200); SND.crackle(4); return; }
    G.peck = { x: x, y: py, t: G.now };
    G.shake = Math.max(G.shake, 3 + pw * 4.5);
    for (let i = 0; i < 5 + pw * 6; i++) addDust(x, py, sh.pal.s, 150 + pw * 70);
    if (pw >= 0.8) G.floats.push({ x: clamp(x + rnd(-40, 40), 66, 334), y: Math.max(140, py - 36), s: pw > 1.5 ? pick(['ドゴッ', 'ゴッ！', 'メリッ']) : pick(sh.pal.on), t: 0, k: pw > 1.5 ? 1.7 : 1 });
    SND.peck(pw, sh.pal.mat); SND.crackle(pw < 0.8 ? 2 : Math.round(3 + pw * 3));
    try { if (navigator.vibrate) navigator.vibrate(pw > 1.5 ? 35 : 10); } catch (e) { /* 平気 */ }
  }

  /* ---------- 外からのノック ---------- */
  function startKnock() {
    const sh = G.shell, a = sh.cells.filter(function (k) { return k.alive && !k.dying && !k.border && k.y > sh.H * 0.2 && k.y < sh.H * 0.62; });
    G.knockAt = 9; if (!a.length) return;
    const k = pick(a); G.knock = { x: k.x, y: k.y * H / sh.H, t: 0, n: 0, ans: false, end: 0 };
  }
  function answerKnock() {
    const k = G.knock; if (!k || k.ans || k.end || k.t < 0.75) return;
    k.ans = true; G.polite = true; k.end = k.t + 2; SND.voice(G.world.pitch * 1.4, 6);
    // 返事をすると、外からも手伝ってくれる
    setTimeout(function () { if (G.knock === k && G.state === 'egg') { SND.knock(); hit(k.x, k.y, 1.9, true); } }, 350);
  }
  function updateKnock(dt, prog) {
    const k = G.knock;
    if (!k) { if (G.started && prog >= G.knockAt) startKnock(); return; }
    k.t += dt;
    if (k.n < 3 && k.t >= k.n * 0.27) { k.n++; SND.knock(); G.shake = Math.max(G.shake, 4); for (let i = 0; i < 4; i++) addDust(k.x, k.y, G.shell.pal.s, 130); }
    if (!k.ans && !k.end && k.t > 4.5) k.end = k.t + 1.6;
    if (k.end && k.t > k.end) G.knock = null;
  }
  function knockText() { const k = G.knock; return !k ? '' : k.ans ? '返事した！！ 手伝うよ！' : k.end ? '…るす、かな' : 'コンコンコン。入ってますか？'; }

  function addDust(x, y, col, sp) {
    if (G.dust.length > 170) return;
    const a = rnd(0, TAU), v = rnd(0.2, 1) * sp;
    G.dust.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, r: rnd(1, 3.6), l: rnd(0.35, 0.9), m: 0.9, c: col });
  }

  function dropCell(k, burst) {
    const ky = H / G.shell.H, cx = k.x, cy = k.y * ky, p = k.poly.map(function (q) { return [q[0] - k.x, (q[1] - k.y) * ky]; });
    k.alive = false; k.dying = false; G.shell.dead++; G.shell.dirty = true;
    const f = { p: p, x: cx, y: cy, vx: rnd(-50, 50), vy: rnd(-90, 20), z: 1, vz: -0.9, r: 0, vr: rnd(-3, 3), f: 0, vf: rnd(-6, 6), l: 2, c: G.shell.pal.s, d: G.shell.pal.b };
    if (burst) { const a = Math.atan2(cy - H * 0.45, cx - 200) + rnd(-0.3, 0.3), v = rnd(160, 620); f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v - 190; f.vz = Math.random() < 0.3 ? 0.9 : -0.6; f.vr *= 2; f.vf *= 1.7; }
    G.falling.push(f);
  }

  /* ---------- たまごの準備 ---------- */
  let bagW = [], bagS = [], lastPal = null, sinceInner = 0;
  function pickPal() {
    if (lastPal !== GOLD && (Math.random() < (mem.e.length >= TOY.total ? 0.3 : 0.08) || (G.eggNo >= 5 && !G.golds))) { G.golds++; lastPal = GOLD; return GOLD; }
    let p; do { p = pick(PALS); } while (p === lastPal); lastPal = p; return p;
  }
  function pickWorld() {
    if (G.eggNo >= 2 && G.depth < 3) {
      const sure = sinceInner >= 4 && G.depth === 1;
      if (sure || Math.random() < (G.depth === 1 ? 0.2 : 0.3)) { sinceInner = 0; return ART.INNER; }
    }
    sinceInner++;
    if (!bagW.length) {
      bagW = fillBag(ART.WORLDS, mem.w, G.world);
      // 1個目は、明るくて分かりやすい世界から
      if (G.eggNo <= 1) return pull(bagW, function (w) { return w.id === 'sento' || w.id === 'ramen' || w.id === 'umi' || w.id === 'reizoko'; });
    }
    // たまに、今の姿と相性のいい世界を引きよせる
    if (G.eggNo > 1 && Math.random() < 0.4) return pull(bagW, function (w) { return w !== G.world && ART.COMBO[G.self.id + '_' + w.id] && mem.c.indexOf(G.self.id + '_' + w.id) < 0; });
    return bagW.pop();
  }
  // まだ見ていないものほど先に出る（後ろから取り出す）
  function fillBag(all, known, prev) {
    const a = shuffle(all), old = a.filter(function (o) { return known.indexOf(o.id) >= 0; }), fresh = a.filter(function (o) { return known.indexOf(o.id) < 0; }), b = old.concat(fresh);
    if (prev && b[b.length - 1] === prev) b.unshift(b.pop());
    return b;
  }
  function pull(bag, ok) {
    for (let i = bag.length - 1; i >= 0; i--) if (ok(bag[i])) return bag.splice(i, 1)[0];
    return bag.pop();
  }
  function pickSelf() {
    if (!bagS.length) {
      bagS = fillBag(ART.SELVES, mem.s, G.self);
      // 1個目は、ひよこ以外
      if (G.eggNo <= 1) return pull(bagS, function (s) { return s.id !== 'hiyoko' && s.id !== 'tamago' && s.id !== 'ishi'; });
    }
    return bagS.pop();
  }
  function makeShadow(self, col) {
    const k = canvas(360, 360), x = k.getContext('2d');
    x.translate(180, 345); x.scale(2.5, 2.5); self.d(x, 1);
    try { // 湯気や光など、うすい部分は影にしない（四角く切れて見えたり、正体が分かったりするため）
      const im = x.getImageData(0, 0, 360, 360), d = im.data;
      for (let i = 3; i < d.length; i += 4) d[i] = d[i] <= 170 ? 0 : (d[i] - 170) * 3;
      x.putImageData(im, 0, 0);
    } catch (e) { /* そのままの影で続行 */ }
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, 360, 360);
    return k;
  }
  // 影の中の、目を光らせる高さ（頭のてっぺんの少し下）。どの姿でも同じ目なので、正体は分からない
  // ついでに、姿の半分の幅（wide）と、足もとの半分の幅（foot）も測る
  function eyeLine(k) {
    G.wide = 60; G.foot = 50;
    try {
      const d = k.getContext('2d').getImageData(0, 0, 360, 360).data;
      const on = function (x, y) { return d[(y * 360 + x) * 4 + 3] > 128; };
      let wide = 0, foot = 0;
      for (let y = 0; y < 352; y += 3) for (let x = 0; x < 360; x += 3) if (on(x, y)) { const q = Math.abs(x - 180) * 0.62; if (q > wide) wide = q; if (y > 318 && q > foot) foot = q; }
      if (wide) { G.wide = wide; G.foot = foot; }
      for (let y = 0; y < 300; y++) if ([0, 15, 30].every(function (q) { return on(150, y + q) && on(180, y + q) && on(210, y + q); })) return (y + 30 - 345) * 0.8;
    } catch (e) { /* だいたいの高さで続行 */ }
    return -150;
  }
  function setLayer(a, b, full) {
    elLayer.textContent = a; elLayer.classList.toggle('full', !!full);
    if (b) { const s = document.createElement('small'); s.textContent = b; elLayer.appendChild(s); }
  }
  // 0=むきず 〜 1=誕生
  function broken() { return clamp(G.shell.dead / G.shell.total / 0.5, 0, 1); }
  function showShell() { // 殻の名前と、どこまで割れたか
    const p = Math.floor(broken() * 100); if (p === G.pct) return; G.pct = p;
    setLayer(G.shell.pal.name + (G.depth > 1 ? '（' + '一二三四五'[G.depth - 1] + '重）' : ''), '割れ具合 ' + p + '%');
  }
  function enterWorld() {
    G.world = pickWorld(); G.t = rnd(0, 2); G.step = Math.ceil(G.t / G.world.step); G.bornT = -1;
    G.lineI = Math.floor(Math.random() * G.world.lines.length); G.lineT = -0.8; G.lineText = '';
    if (G.world.inner) { const p = pickPal(); G.next = { pal: p, tex: makeTex(p) }; } else G.next = null;
    SND.setNoise(G.world.noise); SND.setOpen(0);
    elVoice.className = ''; setVoice('');
    G.pct = -1; showShell();
    G.eye = {}; G.knock = null; G.knockAt = G.eggNo === 1 || Math.random() < 0.7 ? rnd(0.1, 0.4) : 9;
  }
  function newEgg() {
    G.eggNo++; G.depth = 1; G.state = 'egg';
    G.falling = []; G.kills = []; G.floats = []; G.ch = null; G.press = null; G.cardT = -1; G.introTex = null;
    G.pecks = 0; G.talks = []; G.met = {}; G.metN = 0; G.poke = 0; G.party = 0; G.hint = 0;
    G.read = false; G.readT = 0; G.autoMin = false; G.fun = 0; G.fresh = false; G.butts = 0; G.scr = 0; G.polite = false; G.life = 0; G.walk = 0; G.peck = { x: 200, y: H * 0.5, t: -9 }; TOY.reset();
    elCard.classList.remove('on', 'min'); btnAgain.classList.remove('go'); btnPeek.textContent = '景色';
    G.self = pickSelf(); G.dark = makeShadow(G.self, '#190705'); G.rim = makeShadow(G.self, '#ffd9a8'); G.eyeY = eyeLine(G.dark);
    const p = G.eggNo === 1 ? (lastPal = PALS[0]) : pickPal();
    G.shell = buildShell(p); G.cover = G.eggNo === 1 ? 0 : 1;
    enterWorld();
  }

  /* ---------- 誕生 ---------- */
  function burstShell() {
    G.shell.cells.forEach(function (k) { if (k.alive) dropCell(k, true); });
    for (let i = 0; i < 60; i++) addDust(rnd(60, 340), rnd(H * 0.2, H * 0.7), G.shell.pal.s, 420);
    G.pal = G.shell.pal; G.shell = null; G.kills = []; G.press = null;
    G.flash = calm ? 0.35 : 1; G.shake = 16; G.bornT = 0; SND.setOpen(1);
    try { if (navigator.vibrate) navigator.vibrate([30, 30, 60]); } catch (e) { /* 平気 */ }
  }
  function birth() {
    burstShell();
    if (G.world.inner) {
      G.state = 'gap'; G.gap = 2.1; SND.nested();
      elVoice.className = 'born'; setVoice('外も、まだ たまごの中だった。');
      return;
    }
    G.state = 'world'; SND.birth(); showFun();
    elVoice.className = 'born'; setVoice(G.world.born); SND.voice(G.world.pitch * 1.25, 9);
    fillCard();
    home();
    G.ch = { x: 200, y: G.ground, fx: 200, fy: G.ground + 40, tx: 200, ty: G.ground, t: 0, d: 0.5, h: Math.min(120, jumpMax(G.ground)), land: 0 };
    G.cardT = 2.1;
    // とどけが出る前に、まず自分の口から第一声
    G.talks = [{ s: G.self.say, x: 200, y: Math.max(G.top, G.ground - 172), t: -0.7, d: 2.8, pitch: 0, me: true }]; G.poke = 1;
    setTimeout(function () { if (G.state === 'world') SND.cry(G.self.cry[0], G.self.cry[1]); }, 700);
  }
  function nextLayer() {
    G.depth++; G.state = 'egg';
    G.introTex = G.next.tex; G.intro = 1;
    G.shell = buildShell(G.next.pal, G.next.tex);
    enterWorld();
  }

  function seen() {
    let s = { w: [], s: [], c: [] };
    try { const v = JSON.parse(localStorage.getItem('egg025_seen') || 'null'); if (v && Array.isArray(v.w) && Array.isArray(v.s)) s = v; } catch (e) { /* 平気 */ }
    if (!Array.isArray(s.c)) s.c = [];
    if (!Array.isArray(s.e)) s.e = [];
    return s;
  }
  const mem = seen();
  function keep() { try { localStorage.setItem('egg025_seen', JSON.stringify(mem)); } catch (e) { /* 平気 */ } }
  // 割り方から性格を決める
  function nature() {
    const a = [], n = Math.max(1, G.pecks), step = G.walk / n;
    if (G.butts >= 3 && G.butts * 2.6 >= n) a.push('頭突き一筋。話は あとで聞く', 'まず、頭から。考えるのは後');
    if (G.scr > n * 2) a.push('ガリガリ職人。ふちが気になる', 'なでるように割る。根にもつ');
    if (G.polite) a.push('ノックに返事。育ちがいい');
    if (G.life < 9) a.push('せっかち。もう外にいた', '予定日を、まもらない');
    if (G.life > 60) a.push('のんびり。殻も気に入っていた', '出るか、かなり迷った');
    if (n >= 6 && step < 45) a.push('一点集中。ほかは見えない');
    if (n >= 6 && step > 150) a.push('気が多い。あちこち つつく');
    return pick(a.length ? a : ['まじめ。こつこつ割るタイプ', 'ひかえめ。でも穴は大きい', 'マイペース。殻のせいにしない']);
  }
  function weight() {
    return pick([
      function () { return Math.floor(rnd(2, 9)) + 'グラム（気持ちは3キロ）'; },
      function () { return '消しゴム' + Math.floor(rnd(12, 80)) + '個ぶん'; },
      function () { return 'はかりが照れて、測れず'; },
      function () { return 'ため息 約' + Math.floor(rnd(3, 30)) + '回ぶん'; },
      function () { return '殻ぬき' + Math.floor(rnd(50, 400)) + 'グラム、殻つき' + Math.floor(rnd(500, 900)) + 'グラム'; },
      function () { return '朝ふとんから出るのと同じ重さ'; }
    ])();
  }
  function fillCard() {
    const s = G.self, w = G.world, isNewS = mem.s.indexOf(s.id) < 0, isNewW = mem.w.indexOf(w.id) < 0;
    if (isNewS) mem.s.push(s.id); if (isNewW) mem.w.push(w.id);
    const pair = s.id + '_' + w.id, note = ART.COMBO[pair], elC = $('combo');
    elC.textContent = ''; elC.classList.toggle('on', !!note); elCard.classList.toggle('pair', !!note);
    if (note) {
      if (mem.c.indexOf(pair) < 0) mem.c.push(pair);
      const sm = document.createElement('small'); sm.textContent = '★ 特別な出会い'; elC.appendChild(sm); elC.appendChild(document.createTextNode(note));
    }
    $('c-shell').textContent = G.pal.name + '／' + Math.max(1, G.pecks) + '回で突破';
    keep();
    const who = $('who'); who.textContent = 'あなたは '; const b = document.createElement('b'); b.textContent = s.name; if (s.name.length > 6) b.style.fontSize = '19px'; who.appendChild(b); who.appendChild(document.createTextNode(' でした'));
    $('c-place').textContent = w.name + (G.depth > 1 ? '（' + '一二三四五'[G.depth - 1] + '重たまごの外）' : '');
    $('c-nature').textContent = nature();
    $('c-say').textContent = $('mini').textContent = '「' + s.say + '」';
    $('c-dream').textContent = s.dream;
    $('seen').textContent = '見つけた姿 ' + Math.min(mem.s.length, ART.SELVES.length) + '/' + ART.SELVES.length + '　見た世界 ' + Math.min(mem.w.length, ART.WORLDS.length) + '/' + ART.WORLDS.length + (isNewS || isNewW ? '　新発見！' : '');
    if (isNewS) { const p = document.createElement('b'); p.style.display = 'block'; p.style.color = '#c9372c'; p.textContent = s.name + 'が「合唱」に加わりました ♪'; $('seen').appendChild(p); $('sing').classList.add('new'); }
  }

  /* ---------- 外の声 ---------- */
  function setVoice(s, tag) {
    const key = (tag || '') + '|' + s;
    if (G.shown === key) return; G.shown = key; G.voiceT = 0;
    elVoice.textContent = '';
    if (!s) return;
    const sp = document.createElement('span');
    // 長いセリフは、なるべく1行に入る大きさにする
    const base = elVoice.className === 'born' ? 20 : 18, fs = clamp(Math.floor((cssW - 62) / Array.from(s).length), 15, base);
    if (fs < base) sp.style.fontSize = fs + 'px';
    if (tag) { const sm = document.createElement('small'); sm.textContent = tag; sp.appendChild(sm); }
    sp.appendChild(document.createTextNode(s)); elVoice.appendChild(sp);
  }
  function muffle(s, k, seed) {
    return Array.from(s).map(function (ch, i) {
      if ('、。…？！「」（）゛〜・ '.indexOf(ch) >= 0) return ch;
      const r = Math.sin(i * 91.7 + seed * 37.3) * 999, f = r - Math.floor(r);
      return f < k ? ch : (i % 2 ? 'ご' : 'も');
    }).join('');
  }

  /* ---------- 更新 ---------- */
  function update(dt) {
    G.now += dt; G.t += dt;
    const w = G.world;
    while (G.t >= G.step * w.step) { w.amb(SND, G.step); G.step++; }
    if (G.bornT >= 0) G.bornT += dt;
    G.shake *= Math.exp(-9 * dt); G.flash = Math.max(0, G.flash - dt * 1.5); G.cover = Math.max(0, G.cover - dt * 1.4); G.intro = Math.max(0, G.intro - dt * 1.3);

    if (G.state === 'egg') {
      const prog = G.shell.dead / G.shell.total / 0.5;
      if (G.started) G.life += dt;
      // 鼓動
      G.heartT += dt; G.pulse *= Math.exp(-5 * dt);
      if (G.heartT > 1.2 - 0.5 * prog) { G.heartT = 0; G.pulse = 1; SND.heart(); }
      // 外の声
      G.lineT += dt;
      if (G.lineT > 0 && !G.lineText) { G.lineText = w.lines[G.lineI % w.lines.length]; SND.voice(w.pitch, Math.min(14, G.lineText.length)); }
      if (G.lineT > 3.8) { G.lineI++; G.lineT = -0.5; G.lineText = ''; }
      updateKnock(dt, prog);
      const kt = knockText();
      if (kt) setVoice(kt, G.knock.ans || G.knock.end ? '外の声' : 'つつき返して、返事しよう');
      else setVoice(G.lineText ? muffle(G.lineText, clamp(0.2 + prog * 1.15, 0, 1), G.lineI) : '', prog < 0.3 ? '外の声（殻ごしで、よく聞こえない）' : '外の声');
      // ためる
      const p = G.press;
      if (p && !p.moved && G.now - p.t > 0.3) {
        p.charge = clamp((G.now - p.t - 0.3) / 0.75, 0, 1);
        G.shake = Math.max(G.shake, p.charge * 4);
        if (G.now - p.tick > 0.11) { p.tick = G.now; SND.tone({ f: 110 + p.charge * 190, d: 0.1, g: 0.11, type: 'triangle' }); }
      }
      // はがれる
      if (G.kills.length) {
        let n = 0;
        G.kills = G.kills.filter(function (k) { if (G.now < k.at) return true; if (k.cell.alive) { dropCell(k.cell, false); if (n < 3) SND.shard(n); n++; } return false; });
        if (n) SND.setOpen(Math.sqrt(clamp(G.shell.dead / G.shell.total / 0.5, 0, 1)) * 0.85);
      }
      showShell();
      if (G.shell.dead / G.shell.total >= 0.5) birth();
    } else if (G.state === 'gap') {
      G.gap -= dt; if (G.gap <= 0) nextLayer();
    } else if (G.state === 'world') {
      if (G.cardT > 0) {
        G.cardT -= dt;
        if (G.cardT <= 0) { G.readT = READ; elCard.classList.add('on'); lockCard(true); setTimeout(function () { lockCard(false); }, 900); setTimeout(function () { if (G.state === 'world') SND.stamp(); }, 880); }
      }
      if (G.readT > 0 && !G.read) { G.readT -= dt; if (G.readT <= 0) { G.read = true; showFun(); } } // とどけを読む時間
      G.voiceT += dt;
      if (G.voiceT > 6 && !TOY.busy()) setVoice(''); // 言い終わった声は片づけて、景色を広く見せる
      if (mem.e.length < 2 && !TOY.busy() && G.voiceT > 4) { // 遊び方の案内（なれたら出さない）。大さわぎの終わりの声は、読み終わるまで消さない
        if (G.hint === 0 && G.bornT > 5) { G.hint = 1; setVoice('タップしつづけて、大さわぎ！'); }
        else if (G.hint === 1 && G.bornT > 10) { G.hint = 2; if (!G.metN) setVoice('「…」をタップで、話せるよ'); }
      }
      TOY.update(dt, H, G.ch ? G.ch.x || 200 : 200); G.shake = Math.max(G.shake, TOY.jolt());
      if (G.pal === GOLD && G.ch && G.ch.x && Math.random() < dt * 9) addDust(G.ch.x + rnd(-70, 70), G.ch.y - rnd(20, 190), pick(['#ffe27a', '#fff6cf']), 40);
      G.party = Math.max(0, G.party - dt);
      if (G.party > 0 && Math.random() < dt * 40) addDust(rnd(20, 380), rnd(H * 0.05, H * 0.4), pick(['#ff5d5d', '#ffd03d', '#4cc3ff', '#7ddc6a']), 120);
      G.talks = G.talks.filter(function (k) { const was = k.t; k.t += dt; if (was < 0 && k.t >= 0) { if (k.pitch) SND.voice(k.pitch, Math.min(9, k.s.length)); } return k.t < k.d; });
      G.talks.forEach(function (k) { // 自分のふきだしは、跳んだ先までついてくる。ほかの声と重なったら、先に消える
        const h = G.ch; if (!k.me || !h || h.x === undefined) return;
        k.x = h.x; k.y = Math.max(G.top, h.fy + (h.ty - h.fy) * clamp(h.t / h.d, 0, 1) - 172);
        if (G.talks.some(function (o) { return o !== k && !o.me && Math.abs(o.y - k.y) < 44; })) k.d = Math.min(k.d, k.t + 0.15);
      });
      const h = G.ch; if (h) { if (h.t < h.d) { h.t += dt; if (h.t >= h.d) { h.land = 1; for (let i = 0; i < 6; i++) addDust(h.tx, h.ty, '#fff', 90); } } h.land *= Math.exp(-7 * dt); }
    }

    G.falling = G.falling.filter(function (f) {
      f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; f.f += f.vf * dt; f.z *= Math.exp(f.vz * dt); f.l -= dt;
      return f.l > 0 && f.y < H + 160;
    });
    G.dust = G.dust.filter(function (d) { d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt; return d.l > 0; });
    G.floats = G.floats.filter(function (f) { f.t += dt; f.age = (f.age || 0) + dt; return f.t < 0.7; });
  }

  /* ---------- 描画 ---------- */
  const mid = canvas(100, 200), mx = mid.getContext('2d'), half = canvas(50, 100), hx = half.getContext('2d'), tiny = canvas(25, 50), tx = tiny.getContext('2d'), blur = canvas(100, 200), bx = blur.getContext('2d'), lite = canvas(110, 220), lx = lite.getContext('2d'), lit2 = canvas(110, 220), l2 = lit2.getContext('2d');

  // 外の景色を小さくしてから、少しずつずらして重ね、四角いむらのない、ぼんやりした色にする
  function soften() {
    hx.drawImage(mid, 0, 0, 50, 100); tx.drawImage(half, 0, 0, 25, 50);
    bx.globalAlpha = 1; bx.drawImage(tiny, 0, 0, 100, 200);
    let n = 1;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { bx.globalAlpha = 1 / (++n); bx.drawImage(tiny, i * 4, j * 4, 100, 200); }
    bx.globalAlpha = 1;
  }

  // 少しずつ拡大して重ね、なめらかな光の筋にする
  function zoomBlur() {
    let a = lite, b = lit2, bc = l2, ac = lx;
    const w0 = lite.width, h0 = lite.height;
    [1.022, 1.045, 1.09, 1.19, 1.4].forEach(function (z) {
      bc.setTransform(1, 0, 0, 1, 0, 0); bc.clearRect(0, 0, w0, h0);
      bc.globalAlpha = 0.6; bc.drawImage(a, 0, 0);
      bc.globalCompositeOperation = 'lighter'; bc.globalAlpha = 0.5;
      bc.drawImage(a, w0 * (1 - z) * 0.5, h0 * (1 - z) * 0.45, w0 * z, h0 * z);
      bc.globalCompositeOperation = 'source-over'; bc.globalAlpha = 1;
      const t = a; a = b; b = t; const u = ac; ac = bc; bc = u;
    });
    return a;
  }

  function addLine(P, q, n, rev) {
    const L = q.length, a = rev ? q[L - 1] : q[0]; P.moveTo(a[0], a[1]);
    for (let i = 1; i < n; i++) { const b = rev ? q[L - 1 - i] : q[i]; P.lineTo(b[0], b[1]); }
  }
  function rebuild(sh) {
    const holes = new Path2D(), skin = new Path2D(), rim = new Path2D(), cracks = new Path2D();
    skin.rect(-40, -40, W + 80, sh.H + 80);
    sh.cells.forEach(function (k) {
      if (k.alive) return;
      [holes, skin].forEach(function (P) { k.poly.forEach(function (q, i) { if (i) P.lineTo(q[0], q[1]); else P.moveTo(q[0], q[1]); }); P.closePath(); });
    });
    sh.edges.forEach(function (e) {
      if (e.c2 < 0) return;
      const a = sh.cells[e.c1].alive, b = sh.cells[e.c2].alive;
      if (a !== b) addLine(rim, e.pts, e.pts.length, false);
      else if (a && e.crack && G.now >= e.t0) { const k = clamp((G.now - e.t0) / 0.05, 0, 1); addLine(cracks, e.pts, Math.ceil(k * (e.pts.length - 1)) + 1, e.rev); }
    });
    sh.paths = { holes: holes, skin: skin, rim: rim, cracks: cracks };
    if (G.now > sh.anim) sh.dirty = false;
  }

  function drawShell(sh) {
    if (sh.dirty || !sh.paths) rebuild(sh);
    const P = sh.paths, ky = H / sh.H, light = G.world.light, prog = clamp(sh.dead / sh.total / 0.5, 0, 1);
    // 外の景色をぼかして、殻ごしに透かす
    mx.drawImage(cv, 0, 0, mid.width, mid.height); soften();
    // 穴とヒビの光だけを集める
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, lite.width, lite.height);
    lx.setTransform(lite.width / W, 0, 0, lite.height / sh.H, 0, 0);
    lx.lineCap = 'round'; lx.strokeStyle = light; lx.lineWidth = 3.4; lx.stroke(P.cracks);
    if (sh.dead) { lx.save(); lx.clip(P.holes); lx.drawImage(mid, 0, 0, W, sh.H); lx.restore(); }

    c.save(); c.scale(1, ky);
    c.save(); c.clip(P.skin, 'evenodd');
    const clear = sh.pal.mat === 'glass'; // ガラスの殻だけは、外がうっすら見える
    c.drawImage(clear ? mid : blur, clear ? 0 : -12, clear ? 0 : -12, clear ? W : W + 24, clear ? sh.H : sh.H + 24);
    c.fillStyle = 'rgba(255,255,255,' + (0.24 + prog * 0.1) + ')'; c.fillRect(-20, -20, W + 40, sh.H + 40);
    c.globalCompositeOperation = 'multiply'; c.drawImage(sh.tex, -8, -8, W + 16, sh.H + 16);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = clear ? 0.08 : 0.28; c.drawImage(sh.tex, -8, -8, W + 16, sh.H + 16); c.globalAlpha = 1;
    // 弱っている殻は明るくなる
    sh.cells.forEach(function (k) {
      if (!k.alive || k.hp >= k.hp0) return;
      c.beginPath(); k.poly.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath();
      c.globalAlpha = clamp(1 - k.hp / k.hp0, 0, 1) * 0.2; c.fillStyle = light; c.fill();
    });
    // 光の筋
    c.globalCompositeOperation = 'lighter';
    // 穴が増えるほど筋は弱める。白くとびすぎると、残った殻が見えにくいため
    c.globalAlpha = 0.45 - prog * 0.2; c.drawImage(lite, 0, 0, W, sh.H);
    c.globalAlpha = 0.75 - prog * 0.35; c.drawImage(zoomBlur(), 0, 0, W, sh.H);
    c.globalAlpha = G.pulse * 0.1; c.fillStyle = sh.pal.a; c.fillRect(-20, -20, W + 40, sh.H + 40);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    c.restore();

    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = sh.pal.c; c.globalAlpha = 0.55; c.lineWidth = 4; c.stroke(P.cracks); c.globalAlpha = 1;
    c.strokeStyle = light; c.lineWidth = 1.7; c.stroke(P.cracks);
    c.save(); c.translate(0, 2.5); c.strokeStyle = sh.pal.b; c.lineWidth = 6; c.stroke(P.rim); c.restore();
    c.strokeStyle = sh.pal.s; c.lineWidth = 2.6; c.stroke(P.rim);
    c.restore();
  }

  function drawShadow() {
    const p = G.peck, d = G.now - p.t, size = 288;
    const k = d < 0.06 ? 0.55 + 0.45 * d / 0.06 : clamp(1 - (d - 0.06) / 0.3, 0, 1), e = k * k * (3 - 2 * k);
    const ch = G.press && G.press.charge ? G.press.charge : 0;
    const ey = G.eyeY; // どの姿でも、目が画面の下から62の高さにくる
    const restX = 200 + (p.x - 200) * 0.35 + Math.sin(G.now * 1.1) * 6, restY = H - 62 - ey + Math.sin(G.now * 2.2) * 5 + ch * 36;
    const fx = restX + (p.x - restX) * e, fy = restY + (Math.min(p.y - ey + 34, restY - 30) - restY) * e;
    c.save(); c.translate(fx, fy); c.rotate((p.x - 200) / 200 * 0.25 * e + (ch ? Math.sin(G.now * 60) * 0.02 * ch : 0)); c.scale(1 - 0.08 * e + 0.05 * ch, 1 + 0.08 * e - 0.05 * ch);
    c.globalAlpha = 0.5; c.drawImage(G.rim, -size / 2, -size * 345 / 360 - 3, size, size);
    c.globalAlpha = 0.93; c.drawImage(G.dark, -size / 2, -size * 345 / 360, size, size);
    const look = clamp((p.x - 200) / 200, -1, 1) * 2 + Math.sin(G.now * 0.9) * 1.6, shut = (G.now % 3.3) < 0.13;
    [-1, 1].forEach(function (s) { // 暗がりに光る目。つつく時は「＞＜」
      const x = s * 17;
      c.globalAlpha = 0.16; ART.circ(c, x, ey, 15, '#ffdf9a'); c.globalAlpha = 1;
      if (d < 0.2) ART.line(c, [x + s * 6, ey - 7, x - s * 5, ey, x + s * 6, ey + 7], '#fff0c4', 4);
      else if (shut) ART.line(c, [x - 7, ey, x + 7, ey], '#fff0c4', 3.5);
      else { ART.ell(c, x, ey, 8, ch ? 5.5 : 10, '#fff0c4'); ART.circ(c, x + look, ey - (ch ? 0.5 : 2.5), 4, '#190705'); }
    });
    c.restore();
    // 黒いかげが自分だと分かるように。手が止まっていたら、ほかの割り方も教える
    const idle = G.started && d > 4 && !G.knock && !G.press;
    const tag = G.eggNo <= 2 && broken() > 0.8 ? 'あと すこし！' : G.eggNo === 1 && idle ? (G.butts ? 'もっと つつこう' : '長押しで 頭突き') : G.eggNo === 1 && G.pecks < 6 ? 'じぶん' : G.eggNo === 2 && idle && !G.pecks ? 'なぞると けずれる' : '';
    if (tag) {
      c.globalAlpha = 1 - e; const y = H - 182 + Math.sin(G.now * 4) * 4, w = tag.length * 16 + 32, x = clamp(fx, w / 2 + 8, W - 8 - w / 2);
      ART.rr(c, x - w / 2, y - 17, w, 31, 15, 'rgba(40,12,6,.72)'); ART.poly(c, [fx - 7, y + 13, fx + 7, y + 13, fx, y + 22], 'rgba(40,12,6,.72)'); ART.txt(c, tag, x, y - 1, 16, '#fff4de'); c.globalAlpha = 1;
    }
  }

  function halfEgg(back) {
    const x = G.halfX, y = G.halfY, s = G.pal.s, w = 82;
    if (back) {
      if (G.cloud) { // 地面がない所では、小さな雲にのる
        const k = Math.sin(G.now * 1.6) * 3, col = G.world.id === 'hanabi' ? '#bdb4da' : '#fff';
        ART.ell(c, x, y + 42, 104, 15, 'rgba(40,40,90,.16)'); ART.ell(c, x - 62 - k, y + 34, 38, 17, col); ART.ell(c, x + 62 + k, y + 34, 38, 17, col); ART.ell(c, x, y + 36, 80, 18, col); ART.circ(c, x - 72 - k, y + 24, 17, col); ART.circ(c, x + 74 + k, y + 25, 15, col);
      } else ART.ell(c, x, y + 34, 90, 15, 'rgba(0,0,0,.22)');
      ART.ell(c, x, y - 34, w, 20, G.pal.b); return; }
    c.beginPath(); c.moveTo(x - w, y - 36);
    for (let i = 1; i <= 10; i++) c.lineTo(x - w + i * w / 5, y - 36 + (i % 2 ? 20 : 4) + Math.sin(i / 10 * Math.PI) * 13);
    c.bezierCurveTo(x + w, y + 14, x + 46, y + 42, x, y + 42); c.bezierCurveTo(x - 46, y + 42, x - w, y + 14, x - w, y - 36);
    c.closePath(); c.fillStyle = s; c.fill(); c.strokeStyle = G.pal.b; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
    ART.ell(c, x - 44, y + 6, 7, 15, 'rgba(255,255,255,.75)', -0.35);
  }

  // 殻の中にいる時は、幅の広い姿でも、殻の横や下からはみ出さないようにする
  function clipToEgg() {
    const x = G.halfX, y = G.halfY, w = 82;
    c.beginPath(); c.rect(-200, -600, 800, y - 36 + 600);
    c.moveTo(x - w, y - 38); c.lineTo(x + w, y - 38); c.lineTo(x + w, y - 36);
    c.bezierCurveTo(x + w, y + 14, x + 46, y + 42, x, y + 42); c.bezierCurveTo(x - 46, y + 42, x - w, y + 14, x - w, y - 36);
    c.closePath(); c.clip();
  }

  // 生まれた瞬間の後光。まわりが明るくても、自分の姿に目がいくように
  function halo() {
    const a = clamp(Math.min(G.bornT * 3, (3 - G.bornT) * 0.9), 0, 1); if (a <= 0) return;
    const g = c.createRadialGradient(0, 0, 30, 0, 0, 250);
    g.addColorStop(0, 'rgba(255,250,205,' + 0.85 * a + ')'); g.addColorStop(0.5, 'rgba(255,236,150,' + 0.4 * a + ')'); g.addColorStop(1, 'rgba(255,236,150,0)');
    c.save(); c.translate(200, G.ground - 80); c.rotate(calm ? 0 : G.now * 0.35);
    c.beginPath();
    for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; c.moveTo(0, 0); c.lineTo(Math.cos(q - 0.11) * 250, Math.sin(q - 0.11) * 250); c.lineTo(Math.cos(q + 0.11) * 250, Math.sin(q + 0.11) * 250); c.closePath(); }
    c.fillStyle = g; c.fill(); c.restore();
  }

  function drawSelf() {
    const h = G.ch; if (!h) return;
    halo();
    const k = clamp(h.t / h.d, 0, 1), x = h.fx + (h.tx - h.fx) * k, y = h.fy + (h.ty - h.fy) * k - Math.sin(k * Math.PI) * h.h;
    h.x = x; h.y = y;
    const inEgg = Math.abs(h.tx - G.halfX) < 2 && Math.abs(h.ty - G.ground) < 2;
    const po = TOY.pose(H, x); // 大さわぎ中は、波や風にゆれる
    c.save(); c.translate(po.x, po.y);
    halfEgg(true);
    if (!inEgg) halfEgg(false);
    if (!inEgg) ART.ell(c, x, h.fy + (h.ty - h.fy) * k + 2, clamp(G.foot + 10, 46, 104) * (1 - 0.4 * Math.sin(k * Math.PI)), 9, 'rgba(0,0,0,.25)');
    const b = Math.sin(G.now * 3) * 0.02, q = h.land * 0.22, air = k < 1 ? 0.08 : 0;
    c.save(); if (inEgg && G.foot > 58 && (k >= 1 || Math.abs(h.fx - G.halfX) < 2)) clipToEgg();
    c.translate(x, y); c.rotate(po.r +(k < 1 ? (h.tx - h.fx) / 400 * Math.sin(k * Math.PI) * 0.5 : 0)); c.scale(1.55 * (1 + q - b - air), 1.55 * (1 - q + b + air)); G.self.d(c, G.now);
    if (G.pal === GOLD) { // かんむり
      const cy = -106 + Math.sin(G.now * 3) * 1.5;
      ART.poly(c, [-20, cy, -24, cy - 20, -11, cy - 10, 0, cy - 26, 11, cy - 10, 24, cy - 20, 20, cy], '#ffcf33'); ART.line(c, [-18, cy - 2, 18, cy - 2], '#c98a12', 3);
      ART.circ(c, -24, cy - 20, 3, '#ff6a5c'); ART.circ(c, 0, cy - 26, 3.5, '#5cc8ff'); ART.circ(c, 24, cy - 20, 3, '#7ddc6a');
    }
    c.restore();
    if (inEgg) halfEgg(false);
    c.restore();
  }

  function bubble(s, x, y, k) {
    c.save(); c.font = 'bold 15px ' + ART.FONT;
    const w = c.measureText(s).width + 26, bx = clamp(x - w / 2, 6, Math.max(6, W - 6 - w)), px = clamp(x, bx + 16, bx + w - 16);
    c.translate(px, y); c.scale(k, k); c.translate(-px, -y);
    ART.rr(c, bx, y - 44, w, 36, 13, 'rgba(40,20,10,.25)');
    ART.poly(c, [px - 8, y - 14, px + 8, y - 14, px, y], '#fff'); ART.rr(c, bx, y - 47, w, 36, 13, '#fff');
    ART.txt(c, s, bx + w / 2, y - 28, 15, '#2b1a14'); c.restore();
  }
  function drawTalk() {
    if (G.photo) return;
    if (G.bornT > 1.8 && !TOY.busy()) G.world.spots.forEach(function (p, i) { // まだ話していない相手の「…」
      if (G.met[i]) return;
      const y = spotTop(p) + Math.sin(G.now * 3 + i) * 3, k = Math.min(1, (G.bornT - 1.8) * 4);
      c.save(); c.translate(p[0], y); c.scale(k, k);
      ART.poly(c, [-5, -6, 5, -6, 0, 3], '#fff'); ART.ell(c, 0, -17, 17, 13, '#fff');
      for (let j = -1; j <= 1; j++) ART.circ(c, j * 7, -17 - Math.max(0, Math.sin(G.now * 5 - j)) * 2, 2.2, '#c9372c'); c.restore();
    });
    G.talks.forEach(function (k) { if (k.t >= 0) bubble(k.s, k.x, k.y, Math.min(1, k.t * 9) * Math.min(1, (k.d - k.t) * 8)); });
  }

  function render() {
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const sk = calm ? G.shake * 0.2 : G.shake;
    c.save(); c.translate(rnd(-1, 1) * sk * 0.5, rnd(-1, 1) * sk * 0.5);
    c.save(); G.world.draw(c, H, G.t, G.bornT, G.next ? G.next.tex : null); c.restore();
    if (G.state === 'world') { TOY.draw(c, H, false); drawSelf(); TOY.draw(c, H, true); }
    G.falling.forEach(function (f) {
      const cs = Math.cos(f.f);
      c.save(); c.translate(f.x, f.y); c.rotate(f.r); c.scale(f.z * (Math.abs(cs) < 0.08 ? 0.08 : cs), f.z);
      c.beginPath(); f.p.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath();
      c.globalAlpha = clamp(f.l * 2, 0, 1); c.fillStyle = cs > 0 ? f.c : f.d; c.fill(); c.strokeStyle = f.d; c.lineWidth = 2; c.stroke(); c.restore();
    });
    if (G.shell) {
      drawShell(G.shell);
      if (G.intro > 0 && G.introTex) { c.globalAlpha = G.intro; c.drawImage(G.introTex, -8, -8, W + 16, H + 16); c.globalAlpha = 1; }
    }
    G.dust.forEach(function (d) { c.globalAlpha = clamp(d.l / d.m * 1.5, 0, 1); ART.circ(c, d.x, d.y, d.r, d.c); }); c.globalAlpha = 1;
    if (G.shell) drawShadow();
    if (G.state === 'world') drawTalk();
    if (G.knock && G.state === 'egg') for (let i = 0; i < 3; i++) { // ノックの波紋
      const k = (G.knock.t - i * 0.27) / 0.8; if (k <= 0 || k >= 1) continue;
      c.globalAlpha = 1 - k; ART.arc(c, G.knock.x, G.knock.y, 12 + k * 74, 0, TAU, G.world.light, 7 * (1 - k) + 1); c.globalAlpha = 1;
    }
    const p = G.press;
    if (p && p.charge > 0 && G.state === 'egg') {
      c.globalAlpha = 0.85; ART.arc(c, p.x, p.y, 62 - p.charge * 16, -Math.PI / 2, -Math.PI / 2 + TAU * p.charge, p.charge >= 1 ? '#fff' : '#ffd27a', 6); c.globalAlpha = 1;
    }
    G.floats.forEach(function (f) {
      const k = Math.max(0, f.t / 0.7); c.save(); c.translate(f.x, f.y - k * 24); c.rotate(-0.1); const z = f.k * (1 + 0.5 * Math.exp(-(f.age || 0) * 20)) * clamp((1 - k) * 5, 0.01, 1); c.scale(z, z); // うすくすると色がにごるので、小さくして消す
      c.font = 'bold 23px ' + ART.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(40,12,6,.8)'; c.strokeText(f.s, 0, 0); c.fillStyle = '#fff6e0'; c.fillText(f.s, 0, 0); c.restore();
    });
    c.restore();
    if (G.flash > 0) { c.globalAlpha = Math.min(1, G.flash * G.flash * 1.1); c.fillStyle = G.world.light; c.fillRect(0, 0, W, H + 2); }
    if (G.cover > 0) { c.globalAlpha = Math.min(1, G.cover * 1.3); c.fillStyle = '#1c0905'; c.fillRect(0, 0, W, H + 2); }
    c.globalAlpha = 1;
  }

  let last = 0, warned = false, slow = 0;
  function frame(ts) {
    window.requestAnimationFrame(frame);
    const raw = ts - last, dt = clamp(raw / 1000, 0, 0.05); last = ts;
    if (G.paused) { slow = 0; return; }
    // 遅いコマが続いたら、絵の細かさを1段下げて、手ざわりを優先する（1秒30コマなら、そのまま）
    if (raw > 42 && raw < 400) slow++; else if (slow > 0) slow--;
    try {
      if (slow > 60) { slow = 0; const d = Math.min(window.devicePixelRatio || 1, maxDpr); if (d > 1) { maxDpr = Math.max(1, d - 0.5); resize(); } }
      update(dt); render();
    }
    catch (e) { if (!warned) { warned = true; console.warn('描画を1回とばしました', e); } }
  }

  /* ---------- 操作 ---------- */
  function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function leap(tx, ty, hgt, free) {
    const h = G.ch, l = TOY.leap(G.world.id); h.fx = h.x; h.fy = Math.min(h.y, H * 0.93); h.tx = tx; h.ty = ty; h.t = 0; h.d = l[0]; h.h = free ? hgt : Math.min(hgt * l[1], jumpMax(Math.min(h.fy, ty))); h.land = 0; // 月や海では、ふわっと跳ぶ
    SND.hop(); SND.cry(G.self.cry[0], G.self.cry[1]);
  }

  /* ---------- にぎやか度と大さわぎ ---------- */
  function showFun() {
    if (TOY.busy()) { setLayer('♪ 大さわぎ ♪', TOY.data[G.world.id].name, true); return; }
    const full = G.fun >= FUN;
    setLayer('にぎやか ' + '●●●●●●'.slice(0, G.fun) + '○○○○○○'.slice(0, FUN - G.fun), !full ? 'たまると大さわぎ' : G.read ? 'タップで大さわぎ！' : '大さわぎ、じゅんび中', full && G.read);
  }
  function excite() {
    if (TOY.busy()) return;
    G.fun = Math.min(FUN, G.fun + 1);
    SND.tone({ f: 440 * Math.pow(2, [0, 2, 4, 7, 9, 12][Math.min(5, G.fun - 1)] / 12), d: 0.18, g: 0.1, type: 'triangle', at: 0.12 });
    if (G.fun >= FUN && G.read) { // とどけを読んでいる間は、ためておく
      G.fun = 0; const id = G.world.id;
      if (TOY.start(id)) {
        G.fresh = mem.e.indexOf(id) < 0; if (G.fresh) { mem.e.push(id); keep(); }
        SND.cheer(); G.talks = [];
        // とどけは開いたまま、上で大さわぎ。景色がせまくなる時だけ小さくして、終わったら元の大きさに戻す
        if (!elCard.classList.contains('min') && cardTop() < H * 0.54) { G.autoMin = true; setCard(true); }
      }
    }
    showFun();
  }
  TOY.say = function (s) { if (G.state === 'world') { setVoice(s); SND.voice(G.world.pitch * 1.25, Math.min(8, s.length)); } };
  TOY.done = function (id, s) {
    if (G.state !== 'world') return;
    setVoice(s); showFun(); SND.voice(G.world.pitch, 6); G.hint = Math.max(1, G.hint); // もう大さわぎの案内はいらない
    if (G.autoMin) { G.autoMin = false; setCard(false); }
    btnAgain.classList.add('go'); // ひととおり遊んだら、つぎのたまごへさそう
    if (G.fresh) { G.fresh = false; G.party = 1.5; SND.stamp(); say('大さわぎ「' + TOY.data[id].name + '」を記録', 200, Math.max(190, H * 0.24), 0.9, 0); }
  };
  TOY.hop = function () { const h = G.ch; if (h) { leap(h.tx, h.ty, 190, true); h.d = 0.8; } }; // 大玉をとびこえる
  function spotTop(p) { return Math.max(G.top, p[1] * H - 42); } // 上の声と重ならない高さ
  function say(s, x, y, delay, pitch) {
    G.talks = G.talks.filter(function (k) { return Math.abs(k.y - y) > 50; }); // 重なるふきだしは入れかえ
    G.talks.push({ s: s, x: x, y: y, t: -delay, d: 2.6, pitch: pitch });
  }
  function touchWorld(x, y) {
    const h = G.ch; if (!h || h.x === undefined || G.bornT < 0.7) return;
    // 「…」が自分と重なっている時は、「…」を先に
    const dot = G.bornT > 1.8 && !TOY.busy() && G.world.spots.some(function (p, i) { return !G.met[i] && Math.hypot(p[0] - x, spotTop(p) - 17 - y) < 24; });
    // 自分をつつく
    if (!dot && Math.abs(x - h.x) < 52 && y < h.y + 12 && y > h.y - 160) {
      const s = G.self, t = [s.say, '夢は「' + s.dream + '」', '重さ：' + weight(), '（' + s.name + 'です）'][G.poke++ % 4];
      excite(); leap(h.tx, h.ty, 46); say(t, h.tx, Math.max(G.top, h.ty - 172), 0, 0); G.talks[G.talks.length - 1].me = true; return;
    }
    // 住人に話しかける
    let best = -1, bd = 56;
    G.world.spots.forEach(function (p, i) { const d = Math.min(Math.hypot(p[0] - x, p[1] * H - y), Math.hypot(p[0] - x, spotTop(p) - 16 - y) + 20); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) {
      const p = G.world.spots[best], n = G.met[best] || 0; G.met[best] = n + 1;
      excite(); leap(h.tx, h.ty, 36); say(p[2 + n % (p.length - 2)], p[0], spotTop(p), 0.35, G.world.pitch * (1 + best * 0.22));
      if (!n) {
        G.metN++;
        if (G.metN === G.world.spots.length) setTimeout(function () { if (G.state !== 'world' || G.ch !== h) return; G.party = 2.5; SND.cheer(); if (!TOY.busy()) setVoice('みんなに、あいさつできた！'); }, 1500);
      }
      return;
    }
    TOY.tap(G.world.id, x, y, H); excite();
    // 殻の近くなら、中にもどる。それ以外は、地面の上のいちばん近い所へ跳ぶ。地面がとどけにかくれている時は、殻の中で跳ねる
    const f = floor(), m = clamp(Math.max(G.wide + 8, G.foot + 16), 50, 125); // m=画面のはしで、姿と影が切れない幅
    if (f.hi < f.lo - 20 || (Math.abs(x - G.halfX) < 62 && Math.abs(y - G.halfY) < 62)) leap(G.halfX, G.ground, 95);
    else leap(clamp(x, m, W - m), clamp(y + 50, Math.min(f.lo, f.hi), f.hi), 75);
    G.floats.push({ x: clamp(h.tx + 62, 60, 350), y: Math.max(G.top, h.ty - 165), s: '♪', t: 0, k: 1.5 });
  }

  /* ---------- 記念写真 ---------- */
  const elPhoto = $('photo'), elBook = $('book'), elChoir = $('choir');
  function takePhoto() {
    if (G.state !== 'world' || !G.ch) return;
    SND.init(); SND.shutter();
    const fl = G.flash, fs = G.floats, pa = G.party, sk = G.shake;
    G.photo = true; G.flash = 0; G.floats = []; G.shake = 0;
    try { render(); } finally { G.photo = false; G.flash = fl; G.floats = fs; G.party = pa; G.shake = sk; }
    const k = canvas(720, 960), x = k.getContext('2d'), sh = Math.min(H, 440);
    const sy = clamp(Math.max(G.ground, G.ch.y) + 50 - sh, 0, H - sh), dh = Math.round(672 * sh / 400), ih = Math.min(dh, 740);
    x.fillStyle = '#fffdf7'; x.fillRect(0, 0, 720, 960);
    x.drawImage(cv, 0, sy * S, cv.width, sh * S * ih / dh, 24, 24, 672, ih);
    function t(s, y, size, col) { x.font = 'bold ' + size + 'px ' + ART.FONT; x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 360, y, 660); }
    t('わたしは ' + G.self.name + ' でした', 814, 46, '#c9372c');
    t(G.world.name + ' うまれ', 868, 28, '#38231a');
    t('中から割るたまご', 920, 22, '#9a7b62');
    try { const u = k.toDataURL('image/jpeg', 0.9); $('pimg').src = u; $('save').href = u; } catch (e) { return; }
    openPane(elPhoto, $('pclose'));
  }

  /* ---------- ずかん ---------- */
  let backTo = null;
  function behind(off) { $('tools').inert = off; elCard.inert = off; } // 開いた画面の裏のボタンを、押せなくする
  function openPane(el, focus) { G.press = null; G.paused = true; backTo = document.activeElement; behind(true); el.classList.add('on'); try { focus.focus({ preventScroll: true }); } catch (e) { /* 平気 */ } }
  function closePanes() {
    if (!G.paused) return; G.paused = false; behind(false); elPhoto.classList.remove('on'); elBook.classList.remove('on');
    if (elChoir.classList.contains('on')) { elChoir.classList.remove('on'); CHOIR.close(); SND.setNoise(G.world.noise); }
    try { if (backTo && backTo !== document.body) backTo.focus({ preventScroll: true }); if (document.activeElement) document.activeElement.blur(); } catch (e) { /* 平気 */ }
  }
  function item(grid, label, k, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.appendChild(k); b.appendChild(document.createTextNode(label));
    b.addEventListener('click', function () { const o = elBook.querySelector('.sel'); if (o) o.classList.remove('sel'); b.classList.add('sel'); fn(); });
    grid.appendChild(b);
  }
  function openBook() {
    SND.init(); SND.page();
    const gs = $('g-self'), gw = $('g-world'), ul = $('pairs'), note = $('b-say'), by = function (list, id) { return list.filter(function (o) { return o.id === id; })[0]; };
    gs.textContent = ''; gw.textContent = ''; ul.textContent = '';
    let nS = 0, nW = 0, nC = 0; const allC = Object.keys(ART.COMBO);
    ART.SELVES.forEach(function (s) {
      const ok = mem.s.indexOf(s.id) >= 0, k = canvas(150, 150), x = k.getContext('2d'); if (ok) nS++;
      x.translate(75, 136); x.scale(1.05, 1.05); s.d(x, 1);
      if (!ok) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#cdb596'; x.fillRect(0, 0, 150, 150); }
      item(gs, ok ? s.name : '？？？', k, function () {
        if (ok) { SND.cry(s.cry[0], s.cry[1]); note.textContent = s.name + '「' + s.say + '」　夢：' + s.dream; }
        else { SND.knock(); note.textContent = 'まだ、どこかの殻の中にいます。'; }
      });
    });
    ART.WORLDS.forEach(function (w) {
      const ok = mem.w.indexOf(w.id) >= 0, k = canvas(200, 190), x = k.getContext('2d'); if (ok) nW++;
      if (ok) { x.scale(0.5, 0.5); w.draw(x, 680, 2.4, -1, null); }
      else { x.fillStyle = '#e3d0b4'; x.fillRect(0, 0, 200, 190); ART.txt(x, '？', 100, 98, 70, '#fffaf0'); }
      const ev = mem.e.indexOf(w.id) >= 0;
      item(gw, ok ? w.name + (ev ? ' ★' : '') : '？？？', k, function () {
        if (ok) { SND.voice(w.pitch * 1.25, 7); note.textContent = w.name + '「' + w.born + '」　大さわぎ：' + (ev ? '★' + TOY.data[w.id].name : 'まだ。生まれたあと、あちこちタップ！'); }
        else { SND.knock(); note.textContent = 'まだ、もごもごとしか聞こえません。'; }
      });
    });
    allC.forEach(function (id) {
      if (mem.c.indexOf(id) < 0) return; nC++;
      const a = id.split('_'), li = document.createElement('li'), b = document.createElement('b');
      b.textContent = by(ART.SELVES, a[0]).name + ' × ' + by(ART.WORLDS, a[1]).name; li.appendChild(b); li.appendChild(document.createElement('br')); li.appendChild(document.createTextNode(ART.COMBO[id])); ul.appendChild(li);
    });
    if (!nC) { const li = document.createElement('li'); li.textContent = '姿と世界の相性がいいと、ここに記録されます。'; ul.appendChild(li); }
    $('h-self').textContent = '見つけた姿 ' + nS + '/' + ART.SELVES.length + (nS === ART.SELVES.length ? '　全員そろった！' : '');
    $('h-world').textContent = '見た世界 ' + nW + '/' + ART.WORLDS.length + '　★大さわぎ ' + Math.min(mem.e.length, TOY.total) + '/' + TOY.total;
    $('h-pair').textContent = '特別な出会い ' + nC + '/' + allC.length + (nC === allC.length ? '　合唱団に、かんむり！' : '');
    note.textContent = mem.e.length >= TOY.total ? '大さわぎ、全部みつけた！ 金の殻が、出やすくなっています。' : '絵をタップすると、鳴いたり話したりします。';
    $('scroll').scrollTop = 0;
    openPane(elBook, $('bclose'));
  }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); SND.init();
    if (e.isPrimary === false) { const q = pos(e); if (G.state === 'egg') hit(q.x, q.y, 1); return; }
    const p = pos(e);
    if (G.state === 'egg') {
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 平気 */ }
      G.press = { id: e.pointerId, x: p.x, y: p.y, lx: p.x, ly: p.y, t: G.now, tick: 0, moved: false, charge: 0 };
      hit(p.x, p.y, 1);
    } else if (G.state === 'world') touchWorld(p.x, p.y);
  });
  cv.addEventListener('pointermove', function (e) {
    const g = G.press; if (!g || g.id !== e.pointerId || G.state !== 'egg') return;
    const p = pos(e);
    if (!g.moved && g.charge < 0.15 && Math.hypot(p.x - g.x, p.y - g.y) > 16) g.moved = true;
    if (g.moved && Math.hypot(p.x - g.lx, p.y - g.ly) > 34) { g.lx = p.x; g.ly = p.y; hit(p.x, p.y, 0.5); }
  });
  function up(e) {
    const g = G.press; if (!g || (e && g.id !== e.pointerId)) return;
    G.press = null; SND.init();
    if (e && e.type === 'pointerup' && G.state === 'egg' && g.charge > 0.2) hit(g.x, g.y, 1 + g.charge * 1.9);
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // スマホによっては、指を離した時にしか音を再開できない（ほかのアプリから戻った時など）
  ['pointerup', 'touchend'].forEach(function (k) { document.addEventListener(k, function () { SND.init(); }, { passive: true }); });
  document.addEventListener('gesturestart',function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePanes(); return; }
    if (e.code !== 'Space' && e.key !== 'Enter') return;
    if (G.paused || (e.target && e.target.tagName === 'BUTTON')) return;
    e.preventDefault(); SND.init();
    if (G.state === 'egg') { const a = G.shell.cells.filter(function (k) { return k.alive && !k.dying && !k.border; }); const k = a.length ? pick(a) : null; if (k) hit(k.x, k.y * H / G.shell.H, e.repeat ? 0.5 : 1); }
    else if (G.state === 'world' && !e.repeat) { if (e.key === 'Enter' && elCard.classList.contains('on') && !btnAgain.disabled) again(); else touchWorld(rnd(60, 340), rnd(H * 0.2, H * 0.55)); }
  });

  function again() { if (G.state !== 'world' || G.paused) return; SND.init(); SND.hop(); btnAgain.blur(); newEgg(); }
  btnAgain.addEventListener('click', again);
  btnPeek.addEventListener('click', function () {
    G.autoMin = false; if (G.state === 'world' && !G.read) { G.read = true; showFun(); } // 自分で閉じたら、もう読んだ
    setCard(!elCard.classList.contains('min')); btnPeek.blur();
  });
  $('shoot').addEventListener('click', takePhoto);
  $('zukan').addEventListener('click', openBook);
  $('sing').addEventListener('click', function () { // 合唱のあいだは、外の音を止める
    $('sing').classList.remove('new'); SND.init(); SND.setNoise([500, 1, 0]); openPane(elChoir, $('q-close')); CHOIR.open(mem);
  });
  $('q-close').addEventListener('click', closePanes);
  $('pclose').addEventListener('click', closePanes); $('bclose').addEventListener('click', function () { SND.page(); closePanes(); });
  elPhoto.addEventListener('click', function (e) { if (e.target === elPhoto) closePanes(); });
  function muteLabel() { btnMute.textContent = $('q-mute').textContent = SND.isMuted() ? '音 なし' : '音 あり'; }
  btnMute.addEventListener('click', function () { SND.init(); SND.toggle(); muteLabel(); btnMute.blur(); });
  $('q-mute').addEventListener('click', function () { SND.init(); SND.toggle(); muteLabel(); CHOIR.label(); });
  muteLabel();
  document.addEventListener('visibilitychange', function () { SND.sleep(document.hidden); G.press = null; });
  window.addEventListener('resize', resize);

  resize(); newEgg();
  window.requestAnimationFrame(function (ts) { last = ts; frame(ts); });
})();
