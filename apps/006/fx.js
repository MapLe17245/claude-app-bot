'use strict';
// かき氷登山鉄道 — 演出（花火・記念花火・パンタグラフの火花・雪けむり・紙ふぶき・汽笛のけむり）
// main.js のあと、boot.js の前に読みこむ。ここの関数は起動後（ループの中）からだけ呼ばれる。

// ===== 花火（記念日・夜のおまつり） =====
let rockets = [], sparks = [], fwQ = [], fwNightT = 14;
const FWC = [[255, 90, 120], [255, 210, 80], [110, 220, 255], [150, 255, 140], [220, 140, 255], [255, 160, 60], [255, 255, 255]];
function fireworks(n, gx) {
  for (let k = 0; k < n; k++) fwQ.push({ t: k * (0.35 + Math.random() * 0.3), gx, big: k === n - 1 && n >= 3 });
}
function launch(o) {
  const x0 = o.gx !== undefined ? sx(o.gx) + (Math.random() - 0.5) * 40 : cssW * (0.15 + Math.random() * 0.7);
  const ty = Math.max(30, Math.min(sy(bowlTop) - 40, cssH * 0.18 + Math.random() * cssH * 0.18));
  rockets.push({ x: x0, y: sy(H - 6), tx: x0 + (Math.random() - 0.5) * 30, ty, t: 0, dur: 0.85 + Math.random() * 0.25, big: o.big, c: FWC[(Math.random() * FWC.length) | 0], c2: FWC[(Math.random() * FWC.length) | 0] });
  sfxLaunch();
}
function burst(r) {
  const n = r.big ? 70 : 42, sp = (r.big ? 150 : 105) * Math.min(1.3, Math.max(0.7, cssW / 390));
  const type = Math.random();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.1;
    let v = sp * (0.85 + Math.random() * 0.3);
    if (type < 0.3 && i % 2) v *= 0.55; // 二重の輪
    const heart = type > 0.85;
    let vx = Math.cos(a) * v, vy = Math.sin(a) * v;
    if (heart) { // ハート形
      const t = a; vx = 16 * Math.pow(Math.sin(t), 3) * sp / 16; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sp / 16;
    }
    sparks.push({ x: r.x, y: r.y, vx, vy, life: 1.3 + Math.random() * 0.5, max: 1.8, c: (type < 0.3 && i % 2) ? r.c2 : r.c, tw: Math.random() < 0.3 });
  }
  if (sparks.length > 600) sparks.splice(0, sparks.length - 600);
  sfxBoom(r.big);
}
function updFireworks(dt) {
  // ガイド中・改名の直後は花火を打ち上げずに待たせる（駅名がかわる瞬間をいちばん目立たせる）
  const hold = guiding() || renQuiet();
  for (let k = fwQ.length - 1; k >= 0; k--) { if (hold) continue; fwQ[k].t -= dt; if (fwQ[k].t <= 0) { launch(fwQ[k]); fwQ.splice(k, 1); } }
  for (let k = rockets.length - 1; k >= 0; k--) {
    const r = rockets[k]; r.t += dt;
    if (r.t >= r.dur) { r.x = r.tx; r.y = r.ty; burst(r); rockets.splice(k, 1); }
  }
  const drag = Math.pow(0.25, dt);
  for (let k = sparks.length - 1; k >= 0; k--) {
    const s = sparks[k];
    s.vx *= drag; s.vy = s.vy * drag + 70 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0) sparks.splice(k, 1);
  }
  // 夜はときどき、どこかで夏まつりの花火があがる
  if (started && env.dark > 0.7 && !wxIs('rain') && !wxIs('snow')) {
    fwNightT -= dt;
    if (fwNightT <= 0) { fwNightT = 9 + Math.random() * 14; fireworks(Math.random() < 0.3 ? 3 : 1); }
  }
}
function drawFireworks() {
  if (!rockets.length && !sparks.length) return;
  ctx.save();
  ctx.globalCompositeOperation = env.dark > 0.4 ? 'lighter' : 'source-over'; // 昼は明るい空でも見えるように
  for (const r of rockets) {
    const k = r.t / r.dur, e = 1 - Math.pow(1 - k, 2);
    const x = r.x + (r.tx - r.x) * k + Math.sin(r.t * 30) * 1.2, y = r.y + (r.ty - r.y) * e;
    ctx.fillStyle = 'rgba(255,220,160,.9)'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,100,.35)'; ctx.fillRect(x - 0.8, y, 1.6, 14);
  }
  for (const s of sparks) {
    const a = Math.min(1, s.life / 0.6) * (s.tw && Math.sin(time * 40 + s.x) > 0 ? 0.3 : 1);
    ctx.fillStyle = rgb(s.c, a.toFixed(3));
    const r = 1.3 + (s.life / s.max) * 1.2;
    ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
    ctx.fillStyle = rgb(s.c, (a * 0.25).toFixed(3));
    ctx.fillRect(s.x - s.vx * 0.05 - 0.7, s.y - s.vy * 0.05 - 0.7, 1.4, 1.4);
  }
  ctx.restore();
}
// のべ乗客の記念花火
const FW_MILE = [20, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000];
function checkMilestone(before) {
  for (const m of FW_MILE) {
    if (before < m && total >= m) {
      setTimeout(() => {
        // ガイド中は上部のお知らせを出さず、花火と車内案内だけ（画面をすっきり）
        if (tutDone) toast(`🎆 のべ乗客 <b>${m}人</b> 突破！記念の花火があがります`);
        led(`祝 のべ${m}人　いつもご乗車ありがとうございます`);
        fireworks(m >= 100 ? 6 : 4);
      }, 900);
    }
  }
}

// ===== パンタグラフの火花・車輪の雪けむり（グリッド座標） =====
let tfx = [];
function updTrainFx(dt) {
  if (started && train.stop <= 0 && train.v > 4) {
    const d = train.dir;
    if (Math.random() < dt * (env.dark > 0.4 ? 3 : 0.6)) {
      const i = Math.random() < 0.5 ? 0 : train.n - 1, x = carX(i);
      for (let k = 0; k < 6; k++) tfx.push({ x, y: surfAt(x) - 6.8, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 10, life: 0.25 + Math.random() * 0.2, k: 0 });
    }
    const slope = surfAt(train.head + d * 1.5) - surfAt(train.head - d * 1.5);
    if (slope > 0.6 && Math.random() < dt * 14) { // 下り坂で雪けむり
      const x = carX(train.n - 1) - d * 2.5;
      tfx.push({ x, y: surfAt(x) - 0.5, vx: -d * (4 + Math.random() * 6), vy: -3 - Math.random() * 4, life: 0.6 + Math.random() * 0.3, k: 1 });
    }
  }
  for (let k = tfx.length - 1; k >= 0; k--) {
    const p = tfx[k]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.k === 3) { p.vx *= Math.pow(0.3, dt); p.vy *= Math.pow(0.4, dt); }
    else if (p.k === 2) { p.vx *= Math.pow(0.2, dt); p.vy = Math.min(5, p.vy + 30 * dt); } else p.vy += (p.k ? 12 : 40) * dt;
    if (p.life <= 0) tfx.splice(k, 1);
  }
  if (tfx.length > 220) tfx.splice(0, tfx.length - 220);
}
function confetti(x, y) {
  if (renQuiet()) return; // 改名の直後は出さない
  const n = guiding() ? 12 : 26; // ガイド中は半分に
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 14 + Math.random() * 16;
    tfx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.4 + Math.random() * 0.8, k: 2, c: FWC[(Math.random() * FWC.length) | 0], ph: Math.random() * 6 });
  }
}
function drawTrainFx() {
  for (const p of tfx) {
    if (p.k === 3) { // 汽笛のけむり
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, p.life * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), sc * (0.8 + (1.4 - p.life) * 1.6), 0, 7); ctx.fill();
    } else if (p.k === 2) { // 開業の紙ふぶき
      ctx.fillStyle = rgb(p.c, Math.min(1, p.life * 2).toFixed(3));
      const w = sc * 0.9 * Math.abs(Math.sin(time * 9 + p.ph));
      ctx.fillRect(sx(p.x) - w / 2, sy(p.y), Math.max(0.8, w), sc * 0.7);
    } else if (p.k) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, p.life * 1.4).toFixed(3)})`; const r = sc * (0.5 + (0.9 - p.life)); ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), r, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = Math.random() < 0.5 ? '#bfe8ff' : '#fff6a0'; ctx.fillRect(sx(p.x) - 1, sy(p.y) - 1, 2, 2); }
  }
}
