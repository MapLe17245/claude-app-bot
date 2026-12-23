'use strict';
// ===== くしゃみ座：いちばん長い連鎖の「うつった道すじ」が 星座になる =====
// 点は { x, y, k:星のid（''は おにぎり）, p:だれから うつったか（番号。-1は なし）, t:連鎖が始まってからの秒数 }
const ZA_MAX = 70;
const ZA_NAMES = {
  wide: ['ながい いいわけ', 'ひるねの まくら', 'かけぶとん', 'はなみずの川', 'のびた おもち', 'わすれもの'],
  tall: ['はなみず', 'つらら', 'たちあがった ねぐせ', 'えんとつ', 'せのび', 'とまらない しゃっくり'],
  round: ['はなの あな', 'おひるごはん', 'ほっぺた', 'まるめた ティッシュ', 'ひそひそばなし', 'おおあくび']
};
function makeZa(map, n) {
  const m = map.slice(0, ZA_MAX).map(o => ({ x: Math.round(o.x), y: Math.round(o.y), k: o.k, p: o.p, t: Math.round(o.t * 100) / 100 }));
  const cnt = {};
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, h = n;
  m.forEach(o => {
    x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y);
    h += o.x;
    if (o.k && o.k !== 'donburi') cnt[o.k] = (cnt[o.k] || 0) + 1;
  });
  // ふつう星は どこにでもいるので、ほかの星が 2つ以上いれば そちらの名前を つける
  const ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]), top = ks.find(k => k !== 'futsu' && cnt[k] >= 2) || ks[0] || 'futsu';
  const q = (x1 - x0 + 40) / (y1 - y0 + 40), L = ZA_NAMES[q > 1.3 ? 'wide' : q < 0.77 ? 'tall' : 'round'];
  return { n, m, name: TYPES[top].name.replace(/星$/, '') + 'の ' + L[Math.abs(h) % L.length] + '座' };
}
// 保存してあった星座が こわれていないか 確かめる
function checkZa(o) {
  if (!o || typeof o !== 'object' || !Number.isFinite(o.n) || typeof o.name !== 'string' || !Array.isArray(o.m) || !o.m.length || o.m.length > ZA_MAX) return null;
  const good = o.m.every((q, i) => q && [q.x, q.y, q.p, q.t].every(Number.isFinite) && q.p < i && (q.k === '' || Object.prototype.hasOwnProperty.call(TYPES, q.k)));
  return good ? { n: o.n, name: o.name.slice(0, 30), m: o.m } : null;
}
// 点を わくの中に おさめる
function fitZa(Z, x, y, w, h) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  Z.m.forEach(o => { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); });
  const s = Math.min(w / Math.max(30, x1 - x0), h / Math.max(30, y1 - y0), 1.3);
  return Z.m.map(o => ({ k: o.k, p: o.p, t: o.t, x: x + w / 2 + (o.x - (x0 + x1) / 2) * s, y: y + h / 2 + (o.y - (y0 + y1) / 2) * s }));
}
// 線と 光る点だけの 星座
function drawZaLines(c, P, now, al, t, size) {
  c.save();
  c.lineCap = 'round';
  c.globalAlpha = al * 0.35;
  c.strokeStyle = '#9fd0ff';
  c.lineWidth = 6 * size;
  const path = () => {
    c.beginPath();
    P.forEach(o => {
      const a = P[o.p];
      if (!a || o.t > now) return;
      c.moveTo(a.x, a.y);
      c.lineTo(o.x, o.y);
    });
    c.stroke();
  };
  path();
  c.globalAlpha = al;
  c.strokeStyle = '#fff6c8';
  c.lineWidth = 1.6 * size;
  path();
  P.forEach((o, i) => { // 十字に光る星
    if (o.t > now) return;
    const r = (o.k ? 6 : 10) * size * (1 + 0.25 * Math.sin(t * 4 + i * 1.9));
    c.fillStyle = o.k ? shade(TYPES[o.k].col, 0.45) : '#ffffff';
    c.beginPath();
    for (let j = 0; j < 8; j++) {
      const a = j / 8 * TAU - Math.PI / 2, q = j % 2 ? r * 0.32 : r;
      c.lineTo(o.x + Math.cos(a) * q, o.y + Math.sin(a) * q);
    }
    c.closePath();
    c.fill();
  });
  c.restore();
}
// 結果カード用：くしゃみが うつっていくようすを もういちど見せる
function drawZaReplay(c, P, now, step, t, perks) {
  drawZaLines(c, P, now, 0.9, t, 1);
  const r = P.length > 34 ? 6 : P.length > 18 ? 8 : 10;
  P.forEach((o, i) => {
    if (o.t > now) return;
    const q = (now - o.t) / Math.max(0.01, step), sn = q < 1;
    if (sn) {
      c.save();
      c.globalAlpha = (1 - q) * 0.8;
      c.strokeStyle = o.k ? TYPES[o.k].col : '#ffffff';
      c.lineWidth = 2.5;
      c.beginPath(); c.arc(o.x, o.y, r + q * 26, 0, TAU); c.stroke();
      c.restore();
    }
    if (o.k) drawStar(c, { T: TYPES[o.k], x: o.x, y: o.y, r: o.k === 'donburi' ? r * 1.6 : r, state: sn ? 'sneeze' : 'out', t: sn ? 0.35 * (1 - q) : 1, t0: 1, age: 9, seed: i, sleep: 0, mask: false, left: 1 }, t);
    else drawOnigiri(c, { x: o.x, y: o.y, r: r * 1.25, m: 0, snz: sn ? 0.3 : 0, sad: 0, happy: sn ? 0 : 1, inv: 0, rot: 0 }, t, perks);
  });
  c.globalAlpha = 1;
}
