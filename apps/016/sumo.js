/* 雲ずもう:生きた雲を、べつの雲にぶつけると始まる。カップを連打すると自分の雲が押す */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, RING = .235, RUN = .14, clamp = (x, a, b) => x < a ? a : x > b ? b : x, pick = a => a[(Math.random() * a.length) | 0];
  const RANK = ['', '小結', '関脇', '大関', '横綱'];
  const WAZA = ['もちもち倒し', '綿あめ投げ', 'ふんわり寄り切り', 'おなか押し', '湿気まかせ', 'まばたき出し', 'もふもふ固め', 'あくび落とし', 'にわか雨すかし', '昼寝さそい'];
  let b = null, A = 0, T = 0, rest = 0, after = 0; const mats = [];

  /* 相手とのあいだにとる、体の半分のはば。d: 相手のいる向き(1 なら右)。にょろにょろ雲は、大きな頭のある側だけ広くとり、しっぽの側はせまくする(頭が相手の顔にかぶらず、しっぽの側もはなれすぎないように) */
  function halfW(k, d) { if (k.kind === 'nyoro') return (k.p[1][0] * d > 0 ? .11 : .066) * clamp(k.s * k.g, .6, 1.15); let m = 0; for (const q of k.p) m = Math.max(m, Math.abs(q[0])); return clamp(m * k.s * k.g * .85, .05, .115); }
  function start(me, foe) { // me: 投げた(自分の)雲
    if (b || rest > 0 || !foe || me === foe || me.held || foe.held) return false;
    b = { me, foe, side: me.x <= foe.x ? -1 : 1, go: false, t: 0, d: 0, v: 0, w: .3, lm: 0, lf: 0 };
    for (const k of [me, foe]) { k.bout = k.mage = true; k.vx = k.vy = 0; k.hop = .6; k.tagT = 1.5; k.read = 99; }
    me.tag = me.name; foe.tag = foe.name; return true;
  }
  function free() { if (!b) return; for (const k of [b.me, b.foe]) { k.bout = false; k.mage = (k.wins || 0) > 0; } b = null; }
  function stop() { free(); A = 0; after = 0; rest = 0; mats.length = 0; }
  function tap() { // 連打のひと押し。大きい雲ほど強い
    if (!b || !b.go) return false; b.v += .42 * Math.pow(b.me.g, .7) * (1 + b.t * .05); b.lm = 1; return true;
  }
  function throwMats() { // 座ぶとんが舞う
    for (let i = 0; i < 18; i++) { const a = Math.random() * TAU, v = .18 + Math.random() * .3; mats.push({ x: .5 + Math.cos(a) * .44, y: .5 + Math.sin(a) * .44, vx: -Math.cos(a) * v + (Math.random() - .5) * .2, vy: -Math.sin(a) * v + (Math.random() - .5) * .2, r: Math.random() * 6, vr: (Math.random() - .5) * 14, t: -Math.random() * .7, col: pick(['#d23c26', '#5b3f94', '#2f7a6d', '#e0a02a', '#c65a7c']) }); }
  }
  function update(dt) { // おきたことをひとつ返す
    T += dt; rest = Math.max(0, rest - dt); after = Math.max(0, after - dt); A += ((b || after > 0 ? 1 : 0) - A) * Math.min(1, dt * 6);
    for (let i = mats.length - 1; i >= 0; i--) { const m = mats[i]; m.t += dt; if (m.t < 0) continue; m.x += m.vx * dt; m.y += m.vy * dt; m.r += m.vr * dt; m.vr *= 1 - dt * .6; if (m.t > 2.4) mats.splice(i, 1); }
    if (!b) return null;
    const l = CW.kumo.list; if (l.indexOf(b.me) < 0 || l.indexOf(b.foe) < 0) { free(); return null; }
    let ev = null; b.t += dt; b.lm = Math.max(0, b.lm - dt * 7); b.lf = Math.max(0, b.lf - dt * 5);
    if (!b.go) { if (b.t > 1.5) { b.go = true; b.t = 0; ev = { e: 'go' }; } }
    else {
      b.w -= dt; if (b.w <= 0) { b.w = .19 + Math.random() * .13; b.lf = 1; b.v -= 6 * .25 * (.2 + .03 * (b.me.wins || 0) + .015 * (b.foe.wins || 0)) * Math.pow(b.foe.g, .7) * (1 + b.t * .05) * (.7 + Math.random() * .6); ev = { e: 'foe' }; }
      b.v *= Math.exp(-6 * dt); b.d += b.v * dt; if (b.t > 10) b.d += (b.d >= 0 ? 1 : -1) * dt * .35; // 長引いたら、押しているほうが勝つ
    }
    const mid = .5 - b.side * clamp(b.d, -1, 1) * RUN, f = Math.min(1, dt * (b.go ? 22 : 7)), shake = b.go ? Math.sin(T * 31) * .0025 : 0;
    for (const [k, s, lunge] of [[b.me, b.side, b.lm], [b.foe, -b.side, b.lf]]) { k.x += (mid + s * (halfW(k, -s) +(b.go ? 0 : .035) - lunge * .014) - k.x) * f; k.y += (.5 + shake * s - k.y) * f; if (k.kind !== 'guru') k.r += ((b.go ? -s * .14 : 0) - k.r) * f; }
    if (b.go && Math.abs(b.d) >= 1) {
      const win = b.d > 0, w = win ? b.me : b.foe, z = win ? b.foe : b.me, dir = win ? -b.side : b.side;
      w.wins = Math.min(4, (w.wins || 0) + 1); z.wins = 0; free(); rest = 4; after = 1.4;
      w.hop = 1; w.joy = 2.5; w.tag = RANK[w.wins] + ' ' + w.name; w.tagT = 4; z.hop = 1; z.vx = dir * 1.2; z.vy = (Math.random() - .5) * .8; z.tag = pick(['まいった', 'つぎは 勝つ', 'おなか すいてただけ']); z.tagT = 2.6;
      throwMats(); ev = { e: 'end', win, w, z, rank: RANK[w.wins], waza: pick(WAZA) };
    }
    return ev;
  }

  /* ---- 描く ---- */
  function back(c, cx, cy, r) { // 土俵(雲の下)
    if (A < .02) return; const z = 2 * r * RING * (.6 + .4 * A); c.save(); c.globalAlpha = A * .95; c.translate(cx, cy);
    c.fillStyle = 'rgba(40,18,8,.45)'; c.beginPath(); c.arc(r * .014, r * .03, z * 1.12, 0, TAU); c.fill();
    c.fillStyle = '#c48f52'; c.beginPath(); c.arc(0, 0, z * 1.1, 0, TAU); c.fill(); c.fillStyle = '#dcb071'; c.beginPath(); c.arc(0, 0, z, 0, TAU); c.fill();
    c.strokeStyle = '#f6e5b8'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, z, 0, TAU); c.stroke();
    c.strokeStyle = '#a07536'; c.setLineDash([Math.max(1, r * .012), r * .082]); c.beginPath(); c.arc(0, 0, z, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#fffaf0'; for (const m of [-1, 1]) c.fillRect(m * r * .06 - r * .01, -r * .07, r * .02, r * .14); c.restore();
  }
  function front(c, cx, cy, r) { // 舞う座ぶとん
    for (const m of mats) {
      if (m.t < 0) continue; const k = m.t / 2.4, z = r * .062 * (1 + Math.sin(k * Math.PI) * .55); c.save(); c.globalAlpha = Math.min(1, (1 - k) * 4); c.translate(cx + (m.x - .5) * 2 * r, cy + (m.y - .5) * 2 * r); c.rotate(m.r);
      c.fillStyle = m.col; c.strokeStyle = '#2a1a14'; c.lineWidth = Math.max(1, r * .007); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-z, -z); c.quadraticCurveTo(0, -z * .8, z, -z); c.quadraticCurveTo(z * .8, 0, z, z); c.quadraticCurveTo(0, z * .8, -z, z); c.quadraticCurveTo(-z * .8, 0, -z, -z); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle = '#ffe9b0'; c.lineWidth = z * .13; c.lineCap = 'round'; c.beginPath(); c.moveTo(-z * .22, 0); c.lineTo(z * .22, 0); c.moveTo(0, -z * .22); c.lineTo(0, z * .22); c.stroke(); c.restore();
    }
  }
  function over(c, cx, cy, r, x0, x1) { // かけ声と、自分の雲の印。かけ声の札の四角を返す(吹き出しがよける)
    if (!b) return null; const h = CW.kumo.face(b.me), x = cx + (h[0] - .5) * 2 * r, y = cy + (h[1] - .5) * 2 * r - r * .34 - Math.abs(Math.sin(T * 6)) * r * .035, z = Math.max(9, r * .06);
    c.fillStyle = '#ffd24a'; c.strokeStyle = '#2a1a14'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - z, y - z); c.lineTo(x + z, y - z); c.lineTo(x, y + z * .5); c.closePath(); c.fill(); c.stroke();
    const on = b.go && b.t > .8 && (T * 5 | 0) % 2; return CW.town.label(!b.go ? (b.t < .5 ? 'みあって みあって' : 'はっけよい…') : b.t < .8 ? 'のこった!' : '連打で おせ!', cx, cy + r * .62, on ? '#fff6d0' : '#ffd24a', '#2a1a14', x0, x1);
  }
  CW.sumo = { start, stop, tap, update, back, front, over, on: () => !!b };
})(window.CW);
