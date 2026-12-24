/* 空のお客:ときどきカップの空を横切っていくもの。タップすると、それぞれちがうことがおきる */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, INK = '#2a1a14';
  let now = null, wait = 8, T = 0, folk = null, lastK = ''; const bits = [];

  /* ---- 絵。大きさ1くらいで、右をむいている ---- */
  function bird(g, t) {
    const f = Math.sin(t * 11) * .5; g.fillStyle = '#fffaf0'; g.strokeStyle = INK; g.lineWidth = .1; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-.55, .02); g.lineTo(-.85, -.14); g.lineTo(-.82, .16); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, .55, .26, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(.52, -.08); g.lineTo(.82, .02); g.lineTo(.5, .1); g.closePath(); g.fillStyle = '#f5a03a'; g.fill(); g.stroke();
    g.fillStyle = '#dbe6ee'; g.beginPath(); g.moveTo(.18, -.05); g.quadraticCurveTo(-.05, -.35 - f, -.4, -.5 - f * 1.3); g.quadraticCurveTo(-.4, -.15, -.24, .04); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(.32, -.07, .055, 0, TAU); g.fill();
  }
  function art(g, k, t) {
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = .09;
    const poly = (p, col) => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = col; g.fill(); g.stroke(); };
    switch (k) {
      case 'tori': [[.55, 0], [-.25, -.5], [-.25, .5]].forEach((p, i) => { g.save(); g.translate(p[0], p[1]); g.scale(.62, .62); bird(g, t + i * .3); g.restore(); }); break;
      case 'kami': g.rotate(Math.sin(t * 2.2) * .14); poly([[1.1, -.1], [-.9, -.75], [-.45, 0]], '#ffffff'); poly([[1.1, -.1], [-.45, 0], [-.75, .5]], '#d5dde6'); poly([[1.1, -.1], [-.45, 0], [-.5, .3]], '#f3f6fa'); break;
      case 'ufo':
        g.fillStyle = 'rgba(190,240,232,.85)'; g.beginPath(); g.arc(0, -.12, .52, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#8bd17c'; g.beginPath(); g.ellipse(0, -.26, .2, .22, 0, 0, TAU); g.fill(); g.fillStyle = INK; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * .08, -.28, .045, .07, 0, 0, TAU); g.fill(); }
        g.fillStyle = '#c9c4e6'; g.beginPath(); g.ellipse(0, .08, 1.08, .34, 0, 0, TAU); g.fill(); g.stroke();
        for (let i = 0; i < 5; i++) { g.fillStyle = (i + (t * 6 | 0)) % 2 ? '#ffd24a' : '#ff7f6e'; g.beginPath(); g.arc((i - 2) * .38, .13 - Math.abs(i - 2) * .04, .09, 0, TAU); g.fill(); } break;
      case 'fusen':
        g.strokeStyle = '#fff6e0'; g.lineWidth = .06; g.beginPath(); g.moveTo(0, .55); g.quadraticCurveTo(Math.sin(t * 3) * .25, 1, -Math.sin(t * 3) * .12, 1.5); g.stroke(); g.strokeStyle = INK; g.lineWidth = .09;
        poly([[-.12, .72], [.12, .72], [0, .54]], '#c93a28'); g.fillStyle = '#ee5a42'; g.beginPath(); g.ellipse(0, -.1, .58, .68, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-.22, -.36, .1, .18, .5, 0, TAU); g.fill();
        g.fillStyle = INK; for (const m of [-1, 1]) { g.beginPath(); g.arc(m * .17, -.06, .055, 0, TAU); g.fill(); } g.lineWidth = .06; g.beginPath(); g.arc(0, .03, .12, .3, Math.PI - .3); g.stroke(); break;
      case 'donut':
        g.rotate(t * .9); g.lineWidth = .5; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, .58, 0, TAU); g.stroke(); g.lineWidth = .36; g.strokeStyle = '#d99a52'; g.stroke(); g.lineWidth = .24; g.strokeStyle = '#ff9db4'; g.beginPath(); g.arc(-.02, -.03, .57, 0, TAU); g.stroke();
        for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, r = .5 + (i % 3) * .07; g.strokeStyle = ['#ffd24a', '#fffdf6', '#5fb0a8', '#5b3f94'][i % 4]; g.lineWidth = .08; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * r + Math.cos(i * 2) * .1, Math.sin(a) * r + Math.sin(i * 2) * .1); g.stroke(); } break;
    }
  }

  /* ---- 出入り ---- */
  function come(k) { // ふちから入って、反対がわへぬける
    const a = Math.random() * TAU; lastK = k; now = { k, a, off: (Math.random() < .5 ? -1 : 1) * (.05 + Math.random() * .09), s: 0, x: .5, y: .5, hit: 0, dir: Math.cos(a) > 0 ? -1 : 1, z: 0, p: Math.random() * 9 };
    CW.audio.play('visit', k);
  }
  function pickKind(found, want) {
    if (want) return want; const all = CW.GUESTS.map(g => g.k).filter(k => k !== lastK), fresh = all.filter(k => !found[k]), l = fresh.length ? fresh : all; return l[(Math.random() * l.length) | 0];
  }
  function drop() { if (folk) { if (folk.m === 'beam') { folk.m = 'fall'; folk.vx = folk.vy = 0; } folk = null; } }
  function stop(w) { drop(); now = null; bits.length = 0; wait = w || 7; }
  // busy: 取組や合唱のあいだは来ない / found: もう会ったお客 / want: ねらっているお客
  // frozen: 見本のあいだ。紙ふぶきだけ動かして、お客はその場で待つ
  function update(dt, busy, found, want, things, frozen) {
    T += dt; let ev = null; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.r += b.w * dt; if (b.t > b.l) bits.splice(i, 1); }
    if (frozen) return null;
    if (!now) { if (busy) return null; wait -= dt * (want ? 4 : 1); if (wait <= 0) { come(pickKind(found, want)); wait = 15 + Math.random() * 11; } return null; }
    const o = now, w = o.hit && o.k === 'ufo' && o.t < 2.6; if (o.hit) o.t += dt;
    if (!(o.hit && o.k === 'donut')) o.s += dt * (w ? 0 : o.hit ? .2 : .105);
    const u = .47 * (1 - o.s * 2), v = o.off + Math.sin(T * 1.5 + o.p) * .022; o.x = .5 + Math.cos(o.a) * u - Math.sin(o.a) * v; o.y = .5 + Math.sin(o.a) * u + Math.cos(o.a) * v;
    o.z = clamp(Math.min(o.s, 1 - o.s) * 9, 0, 1);
    if (o.k === 'ufo' && folk) {
      if (folk.m !== 'beam') folk = null; // だれかが先につまんだ
      else if (o.t < 1.7) { const m = Math.min(1, dt * 2.6); folk.x += (o.x - folk.x) * m; folk.y += (o.y + .07 - folk.y) * m; folk.a = Math.atan2(folk.y - .5, folk.x - .5); }
      else { const f = folk; folk = null; f.vx = f.vy = 0; CW.town.release(f, things); ev = { e: 'let', f }; }
    }
    if (o.k === 'donut' && o.hit && o.t > .45) { ev = { e: 'dunk', x: o.x, y: o.y }; now = null; }
    else if (o.s >= 1 || (o.hit && o.k === 'fusen')) now = null;
    return ev;
  }
  function confetti(x, y, n, cols) { for (let i = 0; i < n && bits.length < 60; i++) { const a = Math.random() * TAU, v = .1 + Math.random() * .3; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .16, r: a, w: (Math.random() - .5) * 16, t: 0, l: .9 + Math.random() * .8, col: cols[i % cols.length] }); } }
  function tap(x, y) { // さわったお客を返す
    const o = now; if (!o || o.hit || o.z < .3 || Math.hypot(o.x - x, o.y - y) > .085) return null; o.hit = 1; o.t = 0;
    if (o.k === 'ufo') { folk = CW.town.beam(); o.s = clamp(o.s, .15, .85); }
    if (o.k === 'fusen') confetti(o.x, o.y, 30, ['#ee5a42', '#ffd24a', '#5fb0a8', '#fff6e0', '#ff9db4', '#7fa8e0']);
    if (o.k === 'tori') confetti(o.x, o.y, 7, ['#ffffff', '#dbe6ee']);
    if (o.k === 'kami') confetti(o.x, o.y, 6, ['#ffffff', '#f3e6cd']);
    return o;
  }

  /* ---- 描く ---- */
  function draw(c, cx, cy, r, found, frozen) {
    const px = x => cx + (x - .5) * 2 * r, py = y => cy + (y - .5) * 2 * r;
    for (const b of bits) { const z = r * .024; c.save(); c.globalAlpha = clamp((b.l - b.t) * 3, 0, 1); c.translate(px(b.x), py(b.y)); c.rotate(b.r); c.scale(1, Math.cos(b.t * 9)); c.fillStyle = b.col; c.fillRect(-z, -z * .6, z * 2, z * 1.2); c.restore(); }
    const o = now; if (!o || frozen) return; const x = px(o.x), y = py(o.y), z = Math.max(13, r * .1) * o.z * (o.hit && o.k === 'donut' ? 1 + Math.sin(o.t / .45 * Math.PI) * .5 : 1); if (z < 1) return;
    if (o.k === 'ufo' && folk) { // 光で吸いあげる
      const fx = px(folk.x), fy = py(folk.y), a = Math.atan2(fy - y, fx - x), l = Math.hypot(fx - x, fy - y) + r * .12, g = c.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l); g.addColorStop(0, 'rgba(190,255,214,.85)'); g.addColorStop(1, 'rgba(190,255,214,.1)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .24) * l, y + Math.sin(a - .24) * l); c.lineTo(x + Math.cos(a + .24) * l, y + Math.sin(a + .24) * l); c.closePath(); c.fill();
    }
    c.save(); c.translate(x, y); const flip = o.k === 'tori' || o.k === 'kami' ? o.dir : 1;
    if (o.k === 'tori' && o.hit) { for (let i = 0; i < 3; i++) { const q = o.t * z * 3.2, a = i * 2.1 - .6; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.scale(z * .62 * (Math.cos(a) < 0 ? -1 : 1), z * .62); bird(c, T * 1.7 + i); c.restore(); } }
    else { if (o.k === 'kami' && o.hit && o.t < .8) c.rotate(o.t / .8 * TAU * o.dir); c.scale(z * flip, z); art(c, o.k, T); }
    c.restore();
    if (found && !found[o.k] && !o.hit && o.z > .6) { // はじめてのお客には、目じるし
      const by = y - z * 1.7 - Math.abs(Math.sin(T * 5)) * 5, q = Math.max(9, r * .06); c.fillStyle = '#ffd24a'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, by, q, 0, TAU); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(x - q * .14, by - q * .6, q * .28, q * .7); c.fillRect(x - q * .14, by + q * .3, q * .28, q * .28);
    }
  }
  function where(cx, cy, r) { // お客のいる四角(画面の座標)。吹き出しがよける
    const o = now; if (!o || o.z < .2) return null; const x = cx + (o.x - .5) * 2 * r, y = cy + (o.y - .5) * 2 * r, z = Math.max(13, r * .1) * 1.3; return { x0: x - z, x1: x + z, y0: y - z * 1.7, y1: y + z };
  }
  CW.kyaku = { where, update, tap, draw, stop, art, confetti };
})(window.CW);
