'use strict';
/* すずめ：のんびり ねらっていると 屋根の左はしに とまる。部屋が 落ちてくると にげる。
   あそびの 決まりには かかわらない かざり。文字も 出さない */

const BIRD_WAIT = () => 7 + Math.random() * 7;
const birdOk = () => S.st === 'play' && S.phase === 'build' && !S.banner && !S.crisis && !S.dream && !lessonOn() && S.fever <= 0;
function birdSeat() { // 旗と「あと○回で 熟睡」は まんなかと 右に 出るので、左はしに
  const q = topSpot(), n = S.rooms.length, rot = n ? roomPos(n - 1).rot : 0, dx = -q.w * 0.34;
  return { x: q.x + dx * Math.cos(rot), y: q.y + dx * Math.sin(rot) };
}
function birdTick(dt) {
  const B = S.bird;
  if (!B) {
    if (!birdOk() || S.rooms.length < 2 || S.log.length < 3 || !S.item || S.cut || S.warnT > 0) return;
    S.birdT -= dt; if (S.birdT > 0 || S.itemT < 0.5) return;
    S.birdT = BIRD_WAIT(); const d = Math.random() < 0.5 ? -1 : 1;
    S.bird = { x: d * (L.vw / 2 + 20), x0: d * (L.vw / 2 + 20), y: 0, y0: Math.max(130, topSpot().y - 120), k: 0, t: 0, d: -d, go: false, vx: 0, vy: 0 };
    return;
  }
  B.t += dt;
  if (B.go) {
    B.vy -= 420 * dt; B.x += B.vx * dt; B.y += B.vy * dt;
    if (B.y < -30 || Math.abs(B.x) > L.vw / 2 + 40) S.bird = null;
    return;
  }
  if (!birdOk() || S.fall || S.warnT > 0 || S.shake > 3) { // びっくりして にげる
    B.go = true; B.d = B.x > 0 ? 1 : -1; B.vx = B.d * (150 + Math.random() * 60); B.vy = -90;
    if (S.st === 'play') { tone(2300, { to: 3100, d: 0.06, v: 0.03 }); tone(2500, { to: 3300, d: 0.07, v: 0.03, dl: 0.09 }); }
    return;
  }
  const s = birdSeat(), b4 = B.k; B.k = Math.min(1, B.k + dt * 0.95);
  const e = 1 - Math.pow(1 - B.k, 2); B.x = lerp(B.x0, s.x, e); B.y = lerp(B.y0, s.y, e) - Math.sin(e * Math.PI) * 14;
  if (b4 < 1 && B.k >= 1) { B.t = 0; tone(2700, { to: 2200, d: 0.05, v: 0.025 }); diary('bird', 1, 'すずめが 1羽 登校した。出席番号は まだ ない。'); }
}
function drawBird(c) {
  const B = S.bird; if (!B || S.dream || S.lunch || S.clean) return;
  const fly = B.go || B.k < 1, nap = !fly && B.t > 3.2, hop = !fly && !nap ? Math.max(0, Math.sin(B.t * 5) - 0.75) * 14 : 0; // しばらく とまっていると、プリンに つられて ねる
  c.save(); c.translate(B.x, B.y - 6.5 - hop); c.scale(B.d, 1); if (fly) c.rotate(B.go ? -0.35 : -0.12);
  c.fillStyle = '#7a4a2a'; c.beginPath(); c.moveTo(-6, -1); c.lineTo(-14, -4); c.lineTo(-13, 1); c.closePath(); c.fill(); // しっぽ
  dot(c, 0, 0, 7.4, '#a86a3a'); c.fillStyle = '#fff6e6'; c.beginPath(); c.ellipse(1.5, 2.6, 5.4, 4, 0, 0, TAU); c.fill();
  dot(c, 4, -5 + (nap ? 1.5 : 0), 5, '#8a5327'); dot(c, 5.6, -3.4 + (nap ? 1.5 : 0), 2.6, '#fff6e6');
  c.fillStyle = '#e0a52e'; c.beginPath(); c.moveTo(8.4, -5.4 + (nap ? 1.5 : 0)); c.lineTo(12.4, -3.8 + (nap ? 1.8 : 0)); c.lineTo(8.4, -2.6 + (nap ? 1.5 : 0)); c.closePath(); c.fill();
  if (nap) line(c, 4.4, -4, 7, -4, '#2a1a10', 1.3); else dot(c, 5.6, -6, 1.2, '#2a1a10');
  c.fillStyle = '#6b3f22'; c.beginPath();
  if (fly) { const w = Math.sin(S.t * 34) * 9; c.moveTo(-4, -2); c.lineTo(3, -2); c.lineTo(-5, -4 - w); } else c.ellipse(-2, 0.5, 4.6, 3, 0.35, 0, TAU);
  c.closePath(); c.fill();
  if (!fly) { line(c, -1, 6.5, -1, 6.5 + hop, '#6b3416', 1.2); line(c, 2, 6.5, 2, 6.5 + hop, '#6b3416', 1.2); }
  c.restore();
}
