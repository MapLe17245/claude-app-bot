/* あふれる天気:カップの中の天気が、受け皿と机にまで はみだす。見た目だけで、天気の判定や記録には使わない
   座標は、カップの中心が 0、カップの半径が 1 */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, MAX = 70, clamp = (x, a, b) => x < a ? a : x > b ? b : x, pick = a => a[(Math.random() * a.length) | 0];
  const list = [], spots = []; let T = 0, pink = false;
  const amb = { night: 0, rain: 0, sun: 0, heat: 0, cold: 0, red: 0, blue: 0, bow: 0, snow: 0 }, goal = Object.assign({}, amb), due = {};
  const less = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches ? .3 : 1;
  const sugar = Array.from({ length: 150 }, () => ({ a: Math.random() * TAU, r: 1.05 + Math.sqrt(Math.random()) * .36, s: .5 + Math.random() })); // 皿につもる雪
  const stars = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), s: .6 + Math.random() * 1.3, p: Math.random() * 9 })); // 机にうつる星
  const soft = document.createElement('canvas'); soft.width = soft.height = 64;
  { const g = soft.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,253,248,.8)'); q.addColorStop(1, 'rgba(255,253,248,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }

  /* 1秒に いくつ あふれるか */
  function flow(st) {
    const o = {}; if (st.bottom || st.gulp) return o;
    if (st.snow > .22) o[st.berry > .08 ? 'petal' : 'snow'] = 5 + Math.min(1, st.snow) * 13;
    if (st.soda > .11 && st.night < .1) o.bubble = 5;
    if (st.dust > .08) o.dust = 9 + Math.min(1, st.wind) * 20;
    if (st.cloud > .34) o.fog = 6;
    if (st.spin > .3) o.drop = 4 + Math.min(1, st.spin) * 9;
    if (st.choir > 0) o.note = 4;
    if (st.party > 0) o.love = 5;
    if (st.all > 0) o.gold = 14;
    if (st.fest > 0) o.spark = 5; // ちょうちんが主役。火の粉は少しだけ
    return o;
  }
  const LIFE = { drop: [.36, .16], bubble: [1.4, 1.1], fog: [2, 1.2], spark: [.7, .5] };
  const COL = { petal: ['#f7a3b4', '#ffc9d4', '#ee8aa0'], note: ['#e8a11c', '#2f8f86', '#d9553f'], dust: ['#a8622b', '#c98a48', '#8a4c1e'], gold: ['#ffd24a', '#ffb52e'], spark: ['#ffb347', '#ff7f5a', '#ffe27a'] };
  function add(k, st) { // ふちから生まれて、外へ出ていく
    if (list.length >= MAX) return; const a = Math.random() * TAU, co = Math.cos(a), si = Math.sin(a), l = LIFE[k] || [1.6, 1.3];
    const out = k === 'drop' ? .5 + Math.random() * .5 : k === 'fog' ? .1 + Math.random() * .1 : .14 + Math.random() * .24, side = clamp(st.spinS * 2.2, -1.2, 1.2) * (k === 'drop' || k === 'fog' ? .4 : 1);
    list.push({ k, x: co, y: si, vx: co * out - si * side, vy: si * out + co * side, t: 0, l: l[0] + Math.random() * l[1], s: .6 + Math.random() * .8, r: a, w: (Math.random() - .5) * 6, p: Math.random() * 9, col: COL[k] ? pick(COL[k]) : '' });
  }
  function update(dt, st, cap) {
    T += dt; const on = st.bottom ? 0 : 1;
    goal.night = on * clamp((st.night - .06) * 6, 0, 1); goal.rain = on * clamp(st.rain * 1.4, 0, 1); goal.sun = on * (st.suns ? Math.min(1, .5 + st.suns * .17) : 0) * (1 - goal.night);
    goal.heat = on * clamp((st.heat - .25) * 1.6, 0, 1); goal.cold = on * clamp((-st.heat - .15) * 1.6, 0, 1); goal.red = on * clamp((st.berry - .06) * 6, 0, 1); goal.blue = on * clamp((st.soda - .07) * 6, 0, 1);
    goal.bow = on * (!st.first && (st.weather === 'niji' || st.arc > 0) ? 1 : 0); /* はじめの一杯では、虹は水面の1本だけ。皿にも出すと、下のらんのおねがいより上に目が行く */ goal.snow = on * clamp((cap - .12) * 2, 0, 1); if (goal.snow > .05) pink = st.berry > .08;
    const m = Math.min(1, dt * 1.7); for (const k in amb) amb[k] += (goal[k] - amb[k]) * m;
    const f = flow(st); for (const k in f) { due[k] = (due[k] || 0) + f[k] * less * dt; while (due[k] >= 1) { due[k]--; add(k, st); } }
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]; p.t += dt; p.r += p.w * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'bubble' || p.k === 'note' || p.k === 'love') p.vy -= dt * .32; else if (p.k !== 'drop') { const q = 1 - Math.min(.9, dt * .7); p.vx *= q; p.vy *= q; p.x += Math.sin(T * 2.2 + p.p) * dt * .05; }
      if (p.t < p.l) continue;
      if (p.k === 'drop') { spots.push({ x: p.x, y: p.y, s: p.s, t: 0 }); if (spots.length > 26) spots.shift(); } // 嵐でとんだ しずくは、皿にしみを のこす
      list.splice(i, 1);
    }
    for (let i = waves.length - 1; i >= 0; i--) if ((waves[i].t += dt) > 1) waves.splice(i, 1);
    for (let i = spots.length - 1; i >= 0; i--) if ((spots[i].t += dt) > 9) spots.splice(i, 1);
  }
  /* 新しい天気やシミを見つけたとき:カップのふちから、その空の色の輪と星がひろがる */
  const waves = [];
  function burst(col, stars) { // stars: 星の数(書かなければ 26)
    waves.push({ t: 0, col }); if (waves.length > 3) waves.shift(); const n = less < 1 ? 0 : stars === undefined ? 26 : stars;
    for (let i = 0; i < n && list.length < MAX + 26; i++) { const a = (i + Math.random() * .6) / n * TAU, v = .32 + Math.random() * .4, co = Math.cos(a), si = Math.sin(a); list.push({ k: 'gold', x: co * 1.02, y: si * 1.02, vx: co * v, vy: si * v, t: 0, l: .8 + Math.random() * .5, s: .8 + Math.random() * .7, r: a, w: (Math.random() - .5) * 8, p: Math.random() * 9, col: i % 3 ? i % 3 > 1 ? '#fff6e0' : '#ffd24a' : col }); }
  }
  function drawWaves(c, cx, cy, R) {
    for (const p of waves) for (const [late, w, col] of [[0, .15, p.col], [.12, .07, '#ffd24a']]) {
      const k = clamp((p.t - late) / .75, 0, 1); if (k <= 0 || k >= 1) continue; const e = 1 - (1 - k) * (1 - k); c.globalAlpha = (1 - k) * .8; c.strokeStyle = col; c.lineWidth = R * w * (1 - k * .7); c.beginPath(); c.arc(cx, cy, R * (1.04 + e * .62), 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function clear() { list.length = spots.length = waves.length = 0; for (const k in due) due[k] = 0; }

  /* ---- 描く(カップの中身より先に描くので、水面はかくさない) ---- */
  function drawBit(c, p, x, y, R, dot) {
    const z = R * p.s; c.globalAlpha = clamp(p.t * 8, 0, 1) * clamp((p.l - p.t) * 2.6, 0, 1);
    switch (p.k) {
      case 'snow': c.globalAlpha *= .9; c.fillStyle = 'rgba(96,118,150,.4)'; c.beginPath(); c.arc(x + z * .006, y + z * .01, z * .021, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, y, z * .018, 0, TAU); c.fill(); break;
      case 'petal': c.fillStyle = p.col; c.beginPath(); c.ellipse(x, y, z * .032, z * (.008 + Math.abs(Math.sin(T * 3 + p.p)) * .012), p.r, 0, TAU); c.fill(); break;
      case 'bubble': c.strokeStyle = 'rgba(64,150,190,.85)'; c.fillStyle = 'rgba(214,242,250,.45)'; c.lineWidth = Math.max(1, R * .007); c.beginPath(); c.arc(x, y, z * .034, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - z * .011, y - z * .012, z * .008, 0, TAU); c.fill(); break;
      case 'dust': c.fillStyle = p.col; c.fillRect(x, y, Math.max(1.5, z * .013), Math.max(1.5, z * .013)); break;
      case 'fog': { const q = z * (.2 + p.t / p.l * .3); c.globalAlpha *= .75; c.drawImage(soft, x - q, y - q, q * 2, q * 2); break; }
      case 'drop': { const h = Math.sin(clamp(p.t / p.l, 0, 1) * Math.PI) * R * .09; c.globalAlpha = 1; c.fillStyle = 'rgba(40,20,8,.25)'; c.beginPath(); c.arc(x, y, z * .018, 0, TAU); c.fill(); c.fillStyle = dot; c.beginPath(); c.arc(x, y - h, z * .024, 0, TAU); c.fill(); break; }
      case 'note': { const q = z * .034; c.strokeStyle = c.fillStyle = p.col; c.lineWidth = q * .45; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.ellipse(x, y, q, q * .7, -.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + q * .9, y - q * .1); c.lineTo(x + q * .9, y - q * 2.8); c.quadraticCurveTo(x + q * 1.1, y - q * 1.9, x + q * 2, y - q * 1.7); c.stroke(); break; }
      case 'love': { const q = z * .042; c.fillStyle = '#ee5a72'; c.beginPath(); c.moveTo(x, y + q); c.bezierCurveTo(x - q * 1.6, y - q * .1, x - q * .7, y - q * 1.1, x, y - q * .3); c.bezierCurveTo(x + q * .7, y - q * 1.1, x + q * 1.6, y - q * .1, x, y + q); c.fill(); break; }
      case 'gold': c.fillStyle = p.col; c.strokeStyle = 'rgba(150,90,10,.7)'; c.lineWidth = Math.max(.8, R * .005); c.beginPath(); for (let i = 0; i < 10; i++) { const a = p.r + i / 10 * TAU, q = z * (i % 2 ? .017 : .038); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); break;
      default: c.fillStyle = p.col; c.beginPath(); c.arc(x, y, z * .014, 0, TAU); c.fill(); // 火の粉
    }
  }
  function draw(c, cx, cy, R, W, H, dot, top) { // top: 青い帯の下のはし。虹は、これより上に描かない
    const outside = () => { c.beginPath(); c.rect(0, 0, W, H); c.moveTo(cx + R, cy); c.arc(cx, cy, R, 0, TAU); }, tint = col => { outside(); c.fillStyle = col; c.fill('evenodd'); };
    c.save();
    c.fillStyle = dot; for (const p of spots) { c.globalAlpha = Math.min(1, (9 - p.t) * .5) * .62; c.beginPath(); c.ellipse(cx + p.x * R, cy + p.y * R, R * .024 * p.s, R * .02 * p.s, p.s * 3, 0, TAU); c.fill(); }
    if (amb.snow > .03) { // 皿の雪
      const n = Math.round(sugar.length * amb.snow); for (const [o, col] of [[.008, 'rgba(96,110,140,.4)'], [0, pink ? '#ffc4d0' : '#ffffff']]) { c.globalAlpha = Math.min(1, amb.snow * 1.6); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const p = sugar[i], x = cx + (Math.cos(p.a) * p.r + o) * R, y = cy + (Math.sin(p.a) * p.r + o) * R, z = R * .016 * p.s; c.moveTo(x + z, y); c.arc(x, y, z, 0, TAU); } c.fill(); }
    }
    c.globalAlpha = 1;
    if (amb.bow > .02) { // 虹は、お皿の上にだけ、カップのふちにそって上半分にかかる。両はしはうすく消える。画面をななめに横切る帯にすると、青い帯やボタンにかさなって、描画の乱れに見える
      /* low: 弧が画面の左右のはしにとどく高さ(中心から上へ)。そこまでに消えきるようにする。スマホでは皿が画面からはみ出すので、これがないと、虹がはしで ぷつんと切れて見える */
      const half = Math.min(cx, W - cx), low = Math.max(R * .05, Math.sqrt(Math.max(0, R * R * 1.69 - half * half))), fade = cy - low;
      c.save(); c.beginPath(); c.rect(0, top || 0, W, H); c.clip(); c.lineCap = 'butt'; c.lineWidth = R * .03; c.globalAlpha = amb.bow * .45;
      ['#e8503c', '#f5a03a', '#f7dc4a', '#58b86a', '#4a8fd8', '#8a62c4'].forEach((col, i) => { const q = c.createLinearGradient(0, fade - R * .5, 0, fade); q.addColorStop(0, col); q.addColorStop(1, col + '00'); c.strokeStyle = q; c.beginPath(); c.arc(cx, cy, R * (1.285 - i * .028), Math.PI, TAU); c.stroke(); }); c.restore();
    }
    if (amb.rain > .02) tint('rgba(34,50,66,' + (amb.rain * .3).toFixed(3) + ')');
    if (amb.red > .02) tint('rgba(226,64,60,' + (amb.red * .17).toFixed(3) + ')');
    if (amb.blue > .02) tint('rgba(50,156,216,' + (amb.blue * .14).toFixed(3) + ')');
    if (amb.heat > .02) tint('rgba(255,104,34,' + (amb.heat * .13).toFixed(3) + ')');
    if (amb.cold > .02) tint('rgba(150,208,236,' + (amb.cold * .2).toFixed(3) + ')');
    if (amb.sun > .02) { const q = c.createRadialGradient(cx, cy, R * .9, cx, cy, R * 2.3); q.addColorStop(0, 'rgba(255,196,60,' + (amb.sun * .42).toFixed(3) + ')'); q.addColorStop(1, 'rgba(255,196,60,0)'); tint(q); }
    if (amb.night > .02) { // 部屋の明かりがきえて、机にも星が出る
      const q = c.createRadialGradient(cx, cy, R * .95, cx, cy, R * 2.3); q.addColorStop(0, 'rgba(20,16,62,' + (amb.night * .36).toFixed(3) + ')'); q.addColorStop(1, 'rgba(6,6,30,' + (amb.night * .74).toFixed(3) + ')'); tint(q);
      c.fillStyle = '#fff3c8'; for (const s of stars) { const x = s.x * W, y = s.y * H; if (Math.hypot(x - cx, y - cy) < R * 1.46) continue; c.globalAlpha = amb.night * (.4 + .4 * Math.sin(T * 1.6 + s.p)); c.beginPath(); c.arc(x, y, s.s, 0, TAU); c.fill(); }
    }
    drawWaves(c, cx, cy, R); for (const p of list) drawBit(c, p, cx + p.x * R, cy + p.y * R, R, dot);
    c.restore();
  }
  CW.afure = { burst, update, draw, clear };
})(window.CW);
