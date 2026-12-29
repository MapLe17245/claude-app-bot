'use strict';
/* 掃除の時間：プリンについた ほこりを なでて とる。鼻ちょうちんは 割らない（「終わらない放課後」の 2・6・10時間目のあと） */

const CLEAN_T = 11, CLEAN_N = 10;
const cleanDue = p => S.mode === 'endless' && p % 4 === 2; // 6時間の 登校には 出さない（おぼえることを へらす）
function noseAt() { return { x: S.s * 0.45 + 13, y: lerp(surfY(), L.plate, 0.62) + 1 }; } // draw.js の 鼻ちょうちんの まんなか
function startClean() {
  S.boss = null; S.item = null; S.fall = null; S.say = null; S.info = null; S.phase = 'end'; ptr = null;
  S.sleep = Math.max(S.sleep, S.maxSleep * 0.5); // 鼻ちょうちんが 出るくらいには 寝ている
  const list = [], y0 = L.top + 42, y1 = L.plate - 24, ny = lerp(L.top, L.plate, 0.62);
  for (let k = 0; k < 400 && list.length < CLEAN_N; k++) {
    const x = (Math.random() * 2 - 1) * 126, y = lerp(y0, y1, Math.random()), gap = k < 200 ? 42 : 30;
    if (Math.hypot(x - 13, y - ny) < 50 || list.some(o => Math.hypot(o.x - x, o.y - y) < gap)) continue;
    list.push({ x: x, y: y, hp: 1, r: 14 + Math.random() * 4, p: Math.random() * 6 });
  }
  S.clean = { t: 0, list: list, all: list.length, nose: 0, pops: 0, done: 0, ok: false };
  board('clean', { a: '掃除の時間', b: 'プリンが ほこりだらけ', c: 'ほこりを なでて とろう', t: 0, d: 2.2 }, '赤い まる（鼻ちょうちん）は 割らない'); SFX.chime(true);
}
function cleanRub(x0, y0, x1, y1) { // 指が 通ったところを 細かく しらべる
  const C = S.clean; if (!C || C.done || S.banner) return;
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / 9)), q = noseAt();
  for (let i = 1; i <= n && !C.done; i++) { // ぜんぶ とれたら、のこりの 動きで 鼻ちょうちんを 割らない
    const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
    for (const o of C.list) if (o.hp > 0 && Math.hypot(o.x + S.s * 0.5 - x, o.y - y) < 29) { o.hp -= (len / n) / 62; if (o.hp <= 0) wiped(o); }
    if (C.nose <= 0 && Math.hypot(q.x - x, q.y - y) < 19) {
      C.nose = 1.8; C.pops++; SFX.bubble(); S.sqv -= 150; S.shake = 4; hurt(8, 'land');
      burst(q.x, q.y, 9, ['#cdf0fa', '#fff'], 130); pop('パチン！ 割れた', q.x, q.y - 34, '#d2452f', 18);
    }
  }
  S.sv += clamp(x1 - x0, -60, 60) * 0.7; poke(x1, Math.min(40, len) * 0.6);
}
function cleanKey(d) { // キーボード：その向きに いちばん近い ほこりを とる
  const C = S.clean; if (!C || C.done || S.banner) return;
  const o = C.list.filter(q => q.hp > 0).sort((a, b) => d < 0 ? a.x - b.x : b.x - a.x)[0];
  if (o) { o.hp -= 0.4; poke(o.x, 30); if (o.hp <= 0) wiped(o); }
}
function wiped(o) {
  const C = S.clean, n = C.list.filter(q => q.hp <= 0).length; o.hp = 0;
  S.score += Math.round(80 * scoreMul()); heal(1); burst(o.x, o.y, 8, ['#cfc8c0', '#fff', '#ffe48a'], 110, 'star');
  tone(degHz(n, 523.25), { d: 0.28, v: 0.13, w: 'triangle' }); noise({ d: 0.09, v: 0.06, f: 3200, ft: 'highpass' });
  if (n < C.all) return;
  C.done = 0.01; C.ok = true; S.swept = 1; S.mat++;
  const v = Math.round((600 + Math.max(0, CLEAN_T - C.t) * 80 + (C.pops ? 0 : 400)) * scoreMul()); S.score += v; heal(25); SFX.clear();
  pop('ぴかぴか！ +' + v, 0, 180, '#d2452f', 26); pop('ごほうびに マット +1', 0, 214,'#2f5b4a', 16);
}
function cleanTick(dt) {
  const C = S.clean; S.av *= Math.exp(-3 * dt); C.nose = Math.max(0, C.nose - dt);
  if (C.done) { C.done += dt; if (C.done > 1.7) { S.clean = null; ptr = null; startPeriod(S.period + 1); } return; }
  if (S.banner) return;
  const b4 = Math.ceil(CLEAN_T - C.t); C.t += dt; const left = CLEAN_T - C.t;
  if (left < 3 && left > 0 && Math.ceil(left) < b4) SFX.tick();
  if (left > 0) return;
  C.done = 0.01; const n = C.list.filter(o => o.hp > 0).length;
  if (n < 4) { SFX.heal(); pop('だいたい きれい', 0, 190,'#2f5b4a', 22); return; }
  S.sqv -= 420; S.sv += 160; S.shake = 9; hurt(10, 'land'); SFX.plop(); noise({ d: 0.4, v: 0.25, f: 2400, fto: 400 });
  pop('はっくしょん！', 0, 190,'#d2452f', 30); umbrella(0, L.top - 40, 5);
  C.list.forEach(o => { if (o.hp > 0) { o.hp = 0; burst(o.x, o.y, 5, ['#b9b3ad', '#d8d2ca'], 220); } });
}
function drawClean(c) {
  const C = S.clean; if (!C) return;
  C.list.forEach(o => { // ほこりの おばけ
    if (o.hp <= 0) return;
    const s = o.r / 16 * (0.55 + 0.45 * o.hp), sh = o.hp < 1 ? Math.sin(S.t * 40) * 1.5 : 0;
    c.save(); c.translate(o.x + S.s * 0.5 + sh, o.y + Math.sin(S.t * 2.4 + o.p) * 2); c.scale(s, s);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.sin(S.t * 2 + o.p) * 0.15; dot(c, Math.cos(a) * 11, Math.sin(a) * 10, 7.2, '#8f8780'); }
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.sin(S.t * 2 + o.p) * 0.15; dot(c, Math.cos(a) * 11, Math.sin(a) * 10, 5.8, '#b9b1a8'); }
    dot(c, 0, 0, 12, '#c8c1b8'); dot(c, -4.5, -1, 3, '#fff'); dot(c, 4.5, -1, 3, '#fff'); dot(c, -4, -0.5, 1.6, '#3a2418'); dot(c, 4, -0.5, 1.6, '#3a2418');
    line(c, -2.5, 6, 2.5, 6, '#5a5048', 1.6); c.restore();
  });
  const q = noseAt();
  if (!C.done && C.nose <= 0 && !S.banner) { c.strokeStyle = 'rgba(210,69,47,.8)'; c.lineWidth = 2.5; c.setLineDash([5, 5]); c.beginPath(); c.arc(q.x, q.y, 25, 0, TAU); c.stroke(); c.setLineDash([]); }
  // 掃除当番
  for (const d of [-1, 1]) {
    const x = d * (104 + Math.sin(S.t * 3 + d) * 14) + S.s, y = surfY() + waveAt(x) + 3, a = Math.sin(S.t * 9 + d) * 0.35;
    kid(c, x, y, d < 0 ? 1 : 4, C.ok ? 1 : 0, S.t);
    c.save(); c.translate(x + d * 8, y - 9); c.rotate(a); line(c, 0, -9, 0, 7, '#8a5327', 2.4); c.fillStyle = '#e0b04a'; c.beginPath(); c.moveTo(-2, 6); c.lineTo(2, 6); c.lineTo(5, 13); c.lineTo(-5, 13); c.fill(); c.restore();
  }
  if (S.banner || C.done) return;
  const left = clamp(1 - C.t / CLEAN_T, 0, 1), n = C.list.filter(o => o.hp > 0).length;
  txt(c, 'ほこりを こすって とろう', 0, 122, 20, '#4a2a16', 'center', '#fff8e6', 6);
  txt(c, 'あと ' + n + 'ひき　赤い まるは さわらない', 0, 148, 15, '#d2452f', 'center', '#fff8e6', 5);
  c.fillStyle = 'rgba(74,42,22,.75)'; rr(c, -80, 164, 160, 10, 5); c.fill(); c.fillStyle = left < 0.3 ? '#ff5a3a' : '#ffd24a'; rr(c, -78, 166, Math.max(6, 156 * left), 6, 3); c.fill();
}
AWARDS.push({ id: 'sweep', n: '掃除当番 賞', d: '「終わらない放課後」の 掃除で ほこりを 全部 とる', u: 6, ok: r => r.S.swept > 0 });
