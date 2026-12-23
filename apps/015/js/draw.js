'use strict';
const FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI","Noto Sans JP",sans-serif';
const TAU = Math.PI * 2;
const INK = '#3a2436';
const GROW = 0.65; // 級が 上がった時に、おにぎりが ぷるんと ゆれる 秒数
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// i ばんめの点を むらなく ちらばらせる（0〜1）。よこと たての かず（係数）は、足して 1に なる組にしないこと（ななめ1本の 線に ならんでしまう）
const spreadX = i => (i * 0.7548777 + 0.13) % 1;
const spreadY = i => (i * 0.5698403 + 0.41) % 1;

function txt(c, s, x, y, size, fill, stroke, align, lw) {
  c.font = '900 ' + size + 'px ' + FONT;
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  if (stroke) {
    c.lineJoin = 'round';
    c.lineWidth = lw || size * 0.24;
    c.strokeStyle = stroke;
    c.strokeText(s, x, y);
  }
  c.fillStyle = fill;
  c.fillText(s, x, y);
}
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
const shades = new Map(); // おなじ色を 毎フレーム 計算しなおさない
function shade(hex, k) {
  const id = hex + k;
  let s = shades.get(id);
  if (s) return s;
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  s = 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  if (shades.size < 500) shades.set(id, s);
  return s;
}
// 文字の だいたいの幅（かなや漢字は 1、数字や記号は 半分くらい）
function textW(s, size) {
  let w = 0;
  for (let i = 0; i < s.length; i++) w += s[i] === ' ' ? 0.35 : s.charCodeAt(i) < 256 ? 0.6 : 1;
  return w * size;
}

// ===== 顔（全員共通の部品）=====
// mode: idle / muzu / sneeze / happy / sad / sleep   k: ムズムズ度0〜1
// look: ひとみの むき { x, y }（-1〜1）。w が true なら「くるぞ…」と 目を まるくする
function face(c, r, mode, k, blink, look) {
  c.save();
  c.scale(r, r);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 0.09;
  const ex = 0.36, ey = -0.1;
  c.fillStyle = 'rgba(255,90,110,' + (0.25 + k * 0.45) + ')';
  c.beginPath();
  c.ellipse(-0.56, 0.16, 0.15, 0.1, 0, 0, TAU);
  c.ellipse(0.56, 0.16, 0.15, 0.1, 0, 0, TAU);
  c.fill();
  c.fillStyle = INK;
  if (mode === 'idle') {
    if (blink) {
      c.beginPath();
      c.moveTo(-ex - 0.1, ey); c.lineTo(-ex + 0.1, ey);
      c.moveTo(ex - 0.1, ey); c.lineTo(ex + 0.1, ey);
      c.stroke();
    } else {
      const lx = look ? look.x * 0.085 : 0, ly = look ? look.y * 0.07 : 0, z = look && look.w ? 1.28 : 1;
      c.beginPath();
      c.ellipse(-ex + lx, ey + ly, 0.085 * z, 0.13 * z, 0, 0, TAU);
      c.ellipse(ex + lx, ey + ly, 0.085 * z, 0.13 * z, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(-ex + 0.03 + lx * 1.3, ey - 0.05 + ly * 1.3, 0.035 * z, 0, TAU);
      c.arc(ex + 0.03 + lx * 1.3, ey - 0.05 + ly * 1.3, 0.035 * z, 0, TAU);
      c.fill();
    }
    c.beginPath();
    if (look && look.w) { // あんぐり
      c.fillStyle = INK;
      c.ellipse(0, 0.42, 0.085, 0.1, 0, 0, TAU);
      c.fill();
    } else {
      c.arc(0, 0.3, 0.12, 0.2, Math.PI - 0.2);
      c.stroke();
    }
  } else if (mode === 'muzu') {
    // 目を細めて上を向く
    const h = 0.12 * (1 - k * 0.8);
    c.beginPath();
    c.moveTo(-ex - 0.13, ey + 0.02); c.quadraticCurveTo(-ex, ey - h * 1.6, -ex + 0.13, ey + 0.03);
    c.moveTo(ex - 0.13, ey + 0.03); c.quadraticCurveTo(ex, ey - h * 1.6, ex + 0.13, ey + 0.02);
    c.moveTo(-ex - 0.14, ey - 0.28 - k * 0.08); c.lineTo(-ex + 0.12, ey - 0.22 - k * 0.16);
    c.moveTo(ex + 0.14, ey - 0.28 - k * 0.08); c.lineTo(ex - 0.12, ey - 0.22 - k * 0.16);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0.42, 0.09 + k * 0.1, 0.07 + k * 0.2, 0, 0, TAU);
    c.fill();
  } else if (mode === 'sneeze') {
    c.lineWidth = 0.11;
    c.beginPath();
    c.moveTo(-ex - 0.13, ey - 0.13); c.lineTo(-ex + 0.12, ey); c.lineTo(-ex - 0.13, ey + 0.13);
    c.moveTo(ex + 0.13, ey - 0.13); c.lineTo(ex - 0.12, ey); c.lineTo(ex + 0.13, ey + 0.13);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0.46, 0.32, 0.26, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#ff7d8c';
    c.beginPath();
    c.ellipse(0, 0.57, 0.18, 0.11, 0, 0, TAU);
    c.fill();
  } else if (mode === 'happy') {
    c.beginPath();
    c.arc(-ex, ey + 0.06, 0.13, Math.PI, TAU);
    c.moveTo(ex + 0.13 - 0.26, ey + 0.06);
    c.arc(ex, ey + 0.06, 0.13, Math.PI, TAU);
    c.stroke();
    c.beginPath();
    c.arc(0, 0.28, 0.2, 0, Math.PI);
    c.fill();
  } else if (mode === 'sad') {
    c.beginPath();
    c.moveTo(-ex - 0.12, ey + 0.05); c.lineTo(-ex + 0.12, ey - 0.03);
    c.moveTo(ex + 0.12, ey + 0.05); c.lineTo(ex - 0.12, ey - 0.03);
    c.stroke();
    c.beginPath();
    c.arc(0, 0.5, 0.14, Math.PI + 0.2, TAU - 0.2);
    c.stroke();
  } else {
    c.beginPath();
    c.arc(-ex, ey - 0.04, 0.12, 0.2, Math.PI - 0.2);
    c.moveTo(ex + 0.12, ey);
    c.arc(ex, ey - 0.04, 0.12, 0.2, Math.PI - 0.2);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0.38, 0.08, 0.06, 0, 0, TAU);
    c.fill();
  }
  // 鼻：主役なので大きめ
  c.fillStyle = 'rgb(255,' + Math.round(150 - k * 95) + ',' + Math.round(130 - k * 70) + ')';
  c.beginPath();
  c.ellipse(0, 0.12, 0.13 + k * 0.08, 0.1 + k * 0.07, 0, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.7)';
  c.beginPath();
  c.arc(-0.04, 0.08, 0.03, 0, TAU);
  c.fill();
  c.restore();
}

// ===== 星の体 =====
function bodyPath(c, shape, r) {
  c.beginPath();
  if (shape === 'star') {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * TAU / 5, b = a + TAU / 10;
      const bx = Math.cos(b - TAU / 5) * r * 0.86, by = Math.sin(b - TAU / 5) * r * 0.86;
      if (i === 0) c.moveTo(bx, by);
      c.quadraticCurveTo(Math.cos(a) * r * 1.62, Math.sin(a) * r * 1.62, Math.cos(b) * r * 0.86, Math.sin(b) * r * 0.86);
    }
  } else if (shape === 'flower') {
    for (let i = 0; i <= 48; i++) {
      const a = i / 48 * TAU, q = r * (1.04 + 0.13 * Math.cos(a * 6));
      if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(q, 0);
    }
  } else if (shape === 'cat') {
    c.moveTo(-r * 0.95, -r * 0.3);
    c.lineTo(-r * 0.86, -r * 1.35);
    c.lineTo(-r * 0.25, -r * 0.92);
    c.lineTo(r * 0.25, -r * 0.92);
    c.lineTo(r * 0.86, -r * 1.35);
    c.lineTo(r * 0.95, -r * 0.3);
    c.bezierCurveTo(r * 1.25, r * 1.2, -r * 1.25, r * 1.2, -r * 0.95, -r * 0.3);
  } else if (shape === 'robot') {
    rr(c, -r, -r * 0.92, r * 2, r * 1.85, r * 0.32);
  } else if (shape === 'ghost') {
    c.moveTo(-r, r);
    c.lineTo(-r, -r * 0.1);
    c.bezierCurveTo(-r, -r * 1.4, r, -r * 1.4, r, -r * 0.1);
    c.lineTo(r, r);
    for (let i = 0; i < 3; i++) {
      const x = r - (i + 1) * r * 2 / 3;
      c.quadraticCurveTo(x + r / 3, r * 0.45, x, r);
    }
  } else if (shape === 'twin') {
    c.arc(-r * 0.62, 0, r * 0.76, 0, TAU);
    c.closePath();
    c.moveTo(r * 1.38, 0);
    c.arc(r * 0.62, 0, r * 0.76, 0, TAU);
  } else if (shape === 'sun') {
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * TAU, q = r * (1.04 + 0.11 * Math.cos(a * 12));
      if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(q, 0);
    }
  } else if (shape === 'heart') {
    c.moveTo(0, r * 1.15);
    c.bezierCurveTo(-r * 1.9, -r * 0.05, -r * 1.0, -r * 1.5, 0, -r * 0.7);
    c.bezierCurveTo(r * 1.0, -r * 1.5, r * 1.9, -r * 0.05, 0, r * 1.15);
  } else if (shape === 'snow') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, q = r * (i % 2 ? 0.98 : 1.2);
      if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(q, 0);
    }
  } else if (shape === 'don') { // どんぶり
    c.moveTo(-r * 1.25, -r * 0.3);
    c.bezierCurveTo(-r * 1.08, r * 0.78, r * 1.08, r * 0.78, r * 1.25, -r * 0.3);
  } else if (shape === 'box') {
    rr(c, -r * 1.1, -r * 0.72, r * 2.2, r * 1.6, r * 0.22);
  } else if (shape === 'drop') {
    c.moveTo(0, -r * 1.5);
    c.bezierCurveTo(r * 0.4, -r * 0.9, r * 1.1, -r * 0.5, r * 1.05, r * 0.15);
    c.bezierCurveTo(r, r * 1.25, -r, r * 1.25, -r * 1.05, r * 0.15);
    c.bezierCurveTo(-r * 1.1, -r * 0.5, -r * 0.4, -r * 0.9, 0, -r * 1.5);
  } else {
    c.arc(0, 0, r, 0, TAU);
  }
  c.closePath();
}

function drawStar(c, s, t) {
  const T = s.T, r = s.r;
  let k = 0, mode = 'idle', sx = 1, sy = 1, al = 1, jx = 0, hop = 0;
  if (s.state === 'muzu') {
    k = clamp(1 - s.t / Math.max(0.1, s.t0), 0, 1);
    mode = 'muzu';
    jx = Math.sin(t * 70 + s.seed) * (0.6 + k * 1.8);
    sx = 1 + k * 0.12; sy = 1 + k * 0.2;
  } else if (s.state === 'sneeze') {
    mode = 'sneeze'; k = 1;
    const q = clamp(s.t / 0.35, 0, 1);
    sx = 1 + q * 0.4; sy = 1 - q * 0.28;
  } else if (s.state === 'out') {
    // 消える時は、うすくなるより 先に ちいさくなって 空へ のぼる（半とうめいの 黄色い星が 紫の空に のこると、茶色く にごって見えるため）
    const q = clamp(s.t / 0.6, 0, 1);
    mode = 'happy'; al = Math.min(1, q * 8); // うすくするのは、つぶくらいに 小さくなってから
    sx = sy = 0.1 + 0.9 * (1 - (1 - q) * (1 - q));
  } else if (s.sleep > 0) mode = 'sleep';
  else if (s.hot) { // くしゃみが とどく所に いる星は、もう むずがゆい顔をする
    mode = 'muzu'; k = 0.22;
    jx = Math.sin(t * 40 + s.seed) * 0.8;
  } else if (s.sigh > 0) { // おにぎりの くしゃみが ひっこんだ時、いっしょに がっかりする
    mode = 'sad';
    hop = -2.5 * Math.min(1, s.sigh * 3);
  } else if (s.joy > 0) { // 大きい連鎖の あと、よろこんで はねる
    mode = 'happy';
    hop = Math.abs(Math.sin(s.joy * 11 + s.seed)) * 7 * Math.min(1, s.joy * 4);
  }
  const pop = s.age < 0.3 ? 0.3 + 0.7 * s.age / 0.3 : 1;
  c.save();
  c.translate(s.x + jx, s.y - hop);
  c.scale(sx * pop, sy * pop);
  c.rotate(Math.sin(t * 1.3 + s.seed) * 0.12);
  c.globalAlpha = al * (T.shape === 'ghost' ? 0.82 : 1) * (s.fade === undefined ? 1 : s.fade);
  if (T.shape === 'don') { // 山もりの ごはんと 高台
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#8a7078';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, -r * 0.3, r * 1.08, r * (0.59 + k * 0.12), 0, Math.PI, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(205,190,190,.7)';
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * (1.12 + i * 0.076), q = 0.5 + (i * 0.618 % 1) * 0.42;
      c.beginPath();
      c.ellipse(Math.cos(a) * r * 1.08 * q, -r * 0.3 + Math.sin(a) * r * 0.56 * q, r * 0.075, r * 0.036, i, 0, TAU);
      c.fill();
    }
    c.fillStyle = shade(T.col, -0.35);
    c.fillRect(-r * 0.42, r * 0.44, r * 0.84, r * 0.19);
  }
  if (T.shape === 'ring') {
    c.strokeStyle = shade(T.col, 0.45);
    c.lineWidth = r * 0.2;
    c.beginPath();
    c.ellipse(0, 0, r * 1.6, r * 0.42, -0.3, Math.PI, TAU);
    c.stroke();
  }
  if (T.shape === 'box') { // 箱から出ているティッシュ
    const w = Math.sin(t * 4 + s.seed) * r * 0.12;
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#a9c0b0';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-r * 0.5, -r * 0.66);
    c.quadraticCurveTo(-r * 0.6 + w, -r * 1.2, -r * 0.3 + w, -r * 1.55);
    c.quadraticCurveTo(w, -r * 1.2, r * 0.42 + w, -r * 1.42);
    c.quadraticCurveTo(r * 0.3, -r, r * 0.5, -r * 0.66);
    c.closePath();
    c.fill();
    c.stroke();
  } else if (T.shape === 'fuse') { // 導火線
    c.strokeStyle = '#6b4a3a';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, -r * 0.9);
    c.quadraticCurveTo(r * 0.1, -r * 1.5, r * 0.5, -r * 1.45);
    c.stroke();
    c.fillStyle = Math.floor(t * 12 + s.seed) % 2 ? '#ffe36b' : '#ff9a3d';
    c.beginPath();
    c.arc(r * 0.52, -r * 1.45, r * (0.15 + k * 0.22), 0, TAU);
    c.fill();
  }
  const g = c.createRadialGradient(-r * 0.35, -r * 0.5, r * 0.1, 0, 0, r * 1.4);
  g.addColorStop(0, shade(T.col, 0.55));
  g.addColorStop(0.55, T.col);
  g.addColorStop(1, shade(T.col, -0.28));
  bodyPath(c, T.shape, r);
  c.fillStyle = g;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = s.hot ? '#fff' : shade(T.col, -0.5);
  c.stroke();
  if (T.shape === 'ring') {
    c.strokeStyle = shade(T.col, 0.45);
    c.lineWidth = r * 0.2;
    c.beginPath();
    c.ellipse(0, 0, r * 1.6, r * 0.42, -0.3, 0.42, Math.PI - 0.1);
    c.stroke();
  } else if (T.shape === 'robot') {
    c.strokeStyle = '#6b8290';
    c.beginPath();
    c.moveTo(0, -r * 0.92); c.lineTo(0, -r * 1.35);
    c.stroke();
    c.fillStyle = k > 0 ? '#ff4455' : '#7dffb0';
    c.beginPath();
    c.arc(0, -r * 1.42, r * 0.16, 0, TAU);
    c.fill();
  }
  if (T.special === 'gold') { // 社長のちょびヒゲと帽子
    c.fillStyle = '#4a2f1a';
    c.fillRect(-r * 0.75, -r * 0.98, r * 1.5, r * 0.16);
    c.fillRect(-r * 0.48, -r * 1.5, r * 0.96, r * 0.56);
  }
  const blink = ((t + s.seed) % 3.4) < 0.12;
  if (T.shape === 'twin') { // 右の子は 左の子の まねをする
    const l = s.state === 'muzu' && s.left === 1 ? 'happy' : mode, q = mode === 'muzu' && s.left === 2 ? 'idle' : mode;
    c.save();
    c.translate(-r * 0.62, 0);
    face(c, r * 0.7, l, l === 'muzu' ? k : 0, blink, s.look);
    c.translate(r * 1.24, 0);
    face(c, r * 0.7, q, q === 'muzu' ? k : 0, !blink && ((t + s.seed) % 3.4) < 0.3, s.look);
    c.restore();
  } else if (T.shape === 'don') face(c, r * 0.56, mode, k, blink);
  else face(c, r * (T.shape === 'heart' ? 0.84 : 0.92), mode, k, blink, s.look);
  if (T.shape === 'snow') { // マフラー
    c.fillStyle = '#e8505b';
    rr(c, -r * 0.82, r * 0.66, r * 1.64, r * 0.34, r * 0.15);
    c.fill();
    c.fillRect(r * 0.3, r * 0.8, r * 0.3, r * 0.6);
    c.fillStyle = '#fff';
    c.fillRect(r * 0.3, r * 1.16, r * 0.3, r * 0.09);
  }
  if (T.special === 'gold') {
    c.fillStyle = '#4a2f1a';
    c.beginPath();
    c.ellipse(-r * 0.13, r * 0.26, r * 0.14, r * 0.06, -0.3, 0, TAU);
    c.ellipse(r * 0.13, r * 0.26, r * 0.14, r * 0.06, 0.3, 0, TAU);
    c.fill();
  }
  drawFriend(c, T, r, t + s.seed);
  if (s.mask === 2) { // 鼻ちょうちんに とじこめられた
    c.fillStyle = 'rgba(190,240,255,.35)';
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, r * (1.62 + Math.sin(t * 3 + s.seed) * 0.05), 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(0, 0, r * 1.36, Math.PI * 1.1, Math.PI * 1.4);
    c.stroke();
  } else if (s.mask) drawMask(c, r);
  if (mode === 'sleep') txt(c, 'z', r * 0.9, -r * 0.9 + Math.sin(t * 3) * 2, r * 0.8, '#cfd6ff', null);
  c.restore();
}
// はなともの かざり：頭の おにぎりピン（3だんめで 金）と、2だんめからの ハチマキ
function drawFriend(c, T, r, t) {
  const lv = T.shape === 'don' ? 0 : frnLv(T.id);
  if (!lv) return;
  if (lv >= 2) {
    c.save();
    bodyPath(c, T.shape, r);
    c.clip(); // どんな形の 頭にも ぴったり まけるように、体の形で 切りぬく
    for (const [col, w] of [['#e8505b', 0.2], ['#ffffff', 0.05]]) {
      c.strokeStyle = col;
      c.lineWidth = r * w;
      c.beginPath();
      c.moveTo(-r * 1.4, -r * 0.5);
      c.quadraticCurveTo(0, -r * 0.74, r * 1.4, -r * 0.5);
      c.stroke();
    }
    c.restore();
  }
  const q = r < 10 ? r * 0.42 : Math.max(5.2, r * 0.42);
  c.save();
  c.translate(-r * 0.54, -r * 0.76);
  c.rotate(-0.38);
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0, -q * 0.8);
  c.lineTo(q * 0.85, q * 0.65);
  c.lineTo(-q * 0.85, q * 0.65);
  c.closePath();
  c.strokeStyle = INK;
  c.lineWidth = q * 0.62;
  c.stroke();
  c.strokeStyle = c.fillStyle = lv >= 3 ? '#ffd23d' : '#ffffff';
  c.lineWidth = q * 0.3;
  c.stroke();
  c.fill();
  c.fillStyle = '#22332c';
  c.fillRect(-q * 0.32, q * 0.12, q * 0.64, q * 0.66);
  if (lv >= 3) { // ときどき きらっと 光る
    const z = Math.max(0, Math.sin(t * 2.2) - 0.6) * q * 2.6;
    c.strokeStyle = '#ffffff';
    c.lineWidth = q * 0.22;
    c.lineCap = 'round';
    c.beginPath();
    if (z > 0) { c.moveTo(q * 0.4 - z, -q * 0.6); c.lineTo(q * 0.4 + z, -q * 0.6); c.moveTo(q * 0.4, -q * 0.6 - z); c.lineTo(q * 0.4, -q * 0.6 + z); }
    c.stroke();
  }
  c.restore();
}
function drawMask(c, r) {
  c.strokeStyle = '#dfe8f2';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-r * 0.6, r * 0.12); c.lineTo(-r, -r * 0.05);
  c.moveTo(r * 0.6, r * 0.12); c.lineTo(r, -r * 0.05);
  c.stroke();
  c.fillStyle = '#ffffff';
  rr(c, -r * 0.62, r * 0.02, r * 1.24, r * 0.72, r * 0.22);
  c.fill();
  c.strokeStyle = '#b9c8da';
  c.lineWidth = 1.2;
  c.stroke();
  c.beginPath();
  c.moveTo(-r * 0.4, r * 0.28); c.lineTo(r * 0.4, r * 0.28);
  c.moveTo(-r * 0.4, r * 0.48); c.lineTo(r * 0.4, r * 0.48);
  c.stroke();
}

// ===== おにぎり =====
const oniCache = {};
function oniSprite(id) { // きせかえごとに 1回だけ描いて 使い回す
  if (oniCache[id]) return oniCache[id];
  const K = SKINS.find(s => s.id === id) || SKINS[0];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 320;
  const c = cv.getContext('2d'), u = 320 / 2.6;
  c.translate(160, 160);
  c.scale(u, u);
  const tri = () => {
    if (K.shape === 'tawara') { rr(c, -1.04, -0.66, 2.08, 1.46, 0.56); return; }
    if (K.shape === 'shikaku') { rr(c, -0.94, -0.84, 1.88, 1.7, 0.2); return; }
    c.beginPath();
    if (K.shape === 'maru') { c.ellipse(0, 0.02, 1, 0.86, 0, 0, TAU); c.closePath(); return; }
    c.moveTo(0.55, -0.12);
    c.arcTo(1.12, 0.86, 0, 0.86, 0.36);
    c.arcTo(-1.12, 0.86, -0.55, -0.12, 0.36);
    c.arcTo(0, -1.1, 0.55, -0.12, 0.42);
    c.closePath();
  };
  tri();
  const g = c.createRadialGradient(-0.25, -0.4, 0.1, 0, 0.1, 1.3);
  g.addColorStop(0, K.base[0]);
  g.addColorStop(0.65, K.base[1]);
  g.addColorStop(1, K.base[2]);
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  const ga = K.id === 'shio' || K.nori === 'full' || K.shape === 'tawara' ? 0.95 : 0.5;
  for (let i = 0; i < 170; i++) {
    c.save();
    c.translate(rnd(-1, 1), rnd(-0.95, 0.85));
    c.rotate(rnd(0, TAU));
    c.beginPath();
    c.ellipse(0, 0, 0.075, 0.036, 0, 0, TAU);
    c.fillStyle = 'rgba(' + K.grain[i % 3 ? 0 : 1] + ',' + ga + ')';
    c.fill();
    c.strokeStyle = 'rgba(180,160,150,.32)';
    c.lineWidth = 0.012;
    c.stroke();
    c.restore();
  }
  oniDeco(c, K.deco);
  c.fillStyle = '#1f3029';
  if (K.nori === 'full') { // 顔のところだけ 窓があいている
    c.beginPath();
    c.rect(-1.3, -1.3, 2.6, 2.6);
    c.ellipse(0, 0.12, 0.6, 0.48, 0, 0, TAU);
    c.fill('evenodd');
    c.fillStyle = 'rgba(120,170,140,.25)';
    for (let i = 0; i < 90; i++) {
      const x = rnd(-1, 1), y = rnd(-1, 0.86);
      if (Math.hypot(x / 0.68, (y - 0.12) / 0.54) > 1) c.fillRect(x, y, rnd(0.03, 0.12), 0.012);
    }
  } else if (K.nori !== 'none') {
    const w = K.nori === 'band' ? 0.3 : 0.4;
    c.fillRect(-w, 0.52, w * 2, 0.5);
    if (K.nori === 'band') c.fillRect(-w, -0.7, w * 2, 0.24);
    c.fillStyle = 'rgba(120,170,140,.22)';
    for (let i = 0; i < 26; i++) c.fillRect(rnd(-w, w - 0.04), rnd(0.52, 0.84), rnd(0.03, 0.12), 0.012);
  }
  c.restore();
  tri();
  c.lineWidth = 0.05;
  c.strokeStyle = '#5a4450';
  c.stroke();
  oniCache[id] = cv;
  return cv;
}
// きせかえの もよう（顔にかからない所へ）
function oniDeco(c, deco) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (deco === 'grill') { // あみの焼きめ
    c.strokeStyle = 'rgba(96,42,10,.5)';
    c.lineWidth = 0.075;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-1.2, i * 0.36 + 0.4); c.lineTo(1.2, i * 0.36 - 0.1); c.stroke(); }
  } else if (deco === 'petal') {
    for (let i = 0; i < 26; i++) {
      const x = rnd(-0.95, 0.95), y = rnd(-0.85, 0.8);
      if (Math.hypot(x, y - 0.05) < 0.5) continue;
      c.save(); c.translate(x, y); c.rotate(rnd(0, TAU));
      c.fillStyle = i % 2 ? '#ff7fae' : '#ffa6c8';
      c.beginPath(); c.ellipse(0, 0, 0.075, 0.042, 0, 0, TAU); c.fill();
      c.restore();
    }
  } else if (deco === 'sand') { // 切り口から見える 具の層
    [['#1f3029', -0.9, 0.2], ['#ff9f8a', -0.6, 0.1], ['#8fd06a', -0.5, 0.08], ['#8fd06a', 0.5, 0.09], ['#ffd84a', 0.59, 0.12], ['#1f3029', 0.72, 0.2]].forEach(l => { c.fillStyle = l[0]; c.fillRect(-1, l[1], 2, l[2]); });
  } else if (deco === 'goma') {
    c.fillStyle = '#1d1518';
    for (let i = 0; i < 18; i++) {
      const s = i % 2 ? 1 : -1;
      c.beginPath(); c.ellipse(s * rnd(0.66, 0.96), rnd(-0.5, 0.6), 0.036, 0.02, rnd(0, 3), 0, TAU); c.fill();
    }
  } else if (deco === 'ketchup') {
    c.strokeStyle = '#e2352a';
    c.lineWidth = 0.13;
    c.beginPath();
    for (let i = 0; i <= 8; i++) { const x = -0.56 + i * 0.14, y = -0.56 + (i % 2 ? -0.1 : 0.06); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
  } else if (deco === 'shine') {
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.beginPath(); c.moveTo(-0.75, 0.9); c.lineTo(-0.1, -1); c.lineTo(0.12, -1); c.lineTo(-0.45, 0.9); c.closePath(); c.fill();
  } else if (deco === 'star') {
    for (let i = 0; i < 46; i++) {
      const x = rnd(-0.95, 0.95), y = rnd(-0.85, 0.8);
      c.fillStyle = i % 4 ? 'rgba(255,255,255,.9)' : '#fff29a';
      c.beginPath(); c.arc(x, y, rnd(0.012, 0.034), 0, TAU); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 0.1;
    c.beginPath(); c.ellipse(0, -0.42, 0.7, 0.13, -0.35, 0, TAU); c.stroke();
  }
}

function drawOnigiri(c, p, t, perks, skin) {
  const m = p.m, sh = m > 0.3 ? (m - 0.3) * p.r * 0.13 + (p.lim || 0) * 3 : 0; // 限界に 近いほど ぶるぶる ふるえる
  let sx = 1 + m * 0.08, sy = 1 + m * 0.15, mode = 'idle', k = m;
  if (p.snz > 0) {
    const q = clamp(p.snz / 0.4, 0, 1);
    sx = 1 + q * 0.38; sy = 1 - q * 0.26; mode = 'sneeze'; k = 1;
  } else if (p.sad > 0) mode = 'sad';
  else if (p.happy > 0) mode = 'happy';
  else if (m > 0.12) mode = 'muzu';
  else if (p.doze > 0) mode = 'sleep'; // ほうっておくと いねむりする
  if (p.inv > 0 && Math.floor(t * 14) % 2) return;
  if (p.eat > 0) { sx += p.eat * 0.09; sy -= p.eat * 0.05; } // 米が入ると もぐっと ふくらむ
  if (p.grow > 0) { // 級が 上がると、ぷるんと ふくらんで、ゆれながら おさまる
    const q = p.grow / GROW, w = Math.sin((1 - q) * 15) * q;
    sx += q * 0.16 + w * 0.13;
    sy += q * 0.16 - w * 0.13;
  }
  c.save();
  c.translate(p.x + rnd(-sh, sh), p.y + rnd(-sh, sh));
  c.rotate((p.rot || 0) + (p.lean || 0));
  c.scale(sx, sy);
  c.drawImage(oniSprite(skin || Save.d.skin), -p.r * 1.3, -p.r * 1.3, p.r * 2.6, p.r * 2.6);
  // 入れた具が あたまに ちょこんと乗る
  const list = Object.keys(perks || {});
  list.forEach((id, i) => {
    const a = -Math.PI / 2 + (i - (list.length - 1) / 2) * 0.3;
    if (p.r >= 42) { drawPerk(c, id, Math.cos(a) * p.r * 0.76, -p.r * 0.1 + Math.sin(a) * p.r * 0.76, p.r * 0.15); return; } // 結果カードなど 大きく かく時は、具の 絵で
    c.fillStyle = PERKS[id].col;
    c.strokeStyle = 'rgba(40,20,30,.6)';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(Math.cos(a) * p.r * 0.72, -p.r * 0.1 + Math.sin(a) * p.r * 0.72, p.r * 0.12 + 1, 0, TAU);
    c.fill();
    c.stroke();
  });
  c.translate(0, p.r * 0.06);
  face(c, p.r * 0.8, mode, k, (t % 3.1) < 0.12, p.look);
  if (p.mask) drawMask(c, p.r * 0.85);
  else if (mode === 'sleep') { // いねむりの 鼻ちょうちん。いきに あわせて ふくらむ
    const q = p.r * (0.27 + 0.13 * Math.sin(t * 1.9)) * p.doze, x = p.r * 0.06 + q * 0.75, y = p.r * 0.12 + q * 0.7;
    c.fillStyle = 'rgba(190,240,255,.6)';
    c.strokeStyle = 'rgba(80,130,170,.85)';
    c.lineWidth = 1.3;
    c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.arc(x - q * 0.35, y - q * 0.38, q * 0.2, 0, TAU); c.fill();
  }
  c.restore();
}

// ===== 大きさくらべの 絵（RANKS と おなじ順番）=====
// s は 半分の大きさ。おにぎりが いま どれくらい でかいのかを 見せる
function drawThing(c, k, x, y, s) {
  if (!(s > 0)) return;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineWidth = 0.08;
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  const fs = col => { c.fillStyle = col; c.fill(); c.stroke(); };
  const ball = (bx, by, r, col) => { c.beginPath(); c.arc(bx, by, r, 0, TAU); fs(col); };
  const oval = (bx, by, rx, ry, col) => { c.beginPath(); c.ellipse(bx, by, rx, ry, 0, 0, TAU); fs(col); };
  const box = (bx, by, w, h, r, col) => { rr(c, bx, by, w, h, r); fs(col); };
  if (k === 0) { // うめぼし
    ball(0, 0, 0.72, '#e2354a');
    c.beginPath(); c.arc(-0.3, -0.1, 0.4, -0.8, 0.5); c.moveTo(0.42, -0.3); c.arc(0.05, -0.05, 0.45, -0.6, 0.5); c.stroke();
  } else if (k === 1) { // ひとくち：あいた口
    oval(0, 0, 0.9, 0.62, '#8a1f3a');
    c.beginPath(); c.ellipse(0, 0.3, 0.48, 0.24, 0, 0, TAU); c.fillStyle = '#ff8fa0'; c.fill();
    box(-0.5, -0.52, 1, 0.24, 0.08, '#ffffff');
  } else if (k === 2) { // おべんとう
    box(-1, -0.62, 2, 1.24, 0.22, '#d8434e');
    box(-0.84, -0.45, 0.82, 0.9, 0.1, '#ffffff');
    ball(-0.43, 0, 0.15, '#e2354a');
    box(0.1, -0.45, 0.74, 0.4, 0.1, '#ffd84a');
    box(0.1, 0.06, 0.74, 0.39, 0.1, '#8fd06a');
  } else if (k === 3) { // でかむすび：のりで まんまるに つつんだ おにぎり
    c.strokeStyle = '#cfe0d4'; // 暗い空でも 形が 見えるように、ふちだけ 明るく
    ball(0, 0, 0.86, '#2c4a3c');
    oval(0, -0.3, 0.42, 0.28, '#ffffff');
  } else if (k === 4) { // ざぶとん
    [[-0.95, -0.42], [0.95, -0.42], [-0.95, 0.5], [0.95, 0.5]].forEach(o => ball(o[0], o[1], 0.13, '#ffd84a'));
    box(-1, -0.45, 2, 0.98, 0.32, '#b05ac0');
    ball(0, 0.04, 0.11, '#ffd84a');
  } else if (k === 5) { // 軽トラ
    box(-1.1, -0.18, 1.3, 0.56, 0.06, '#ffffff');
    box(0.14, -0.66, 0.92, 1.04, 0.16, '#ffffff');
    box(0.46, -0.5, 0.46, 0.4, 0.08, '#9fd8ff');
    ball(-0.62, 0.44, 0.25, '#3a3f4a');
    ball(0.6, 0.44, 0.25, '#3a3f4a');
  } else if (k === 6) { // 体育館
    box(-1, -0.15, 2, 0.85, 0.04, '#f2dfb8');
    c.beginPath(); c.moveTo(-1.12, -0.15); c.quadraticCurveTo(0, -1.15, 1.12, -0.15); c.closePath(); fs('#4f86d8');
    box(-0.8, 0.05, 0.34, 0.24, 0.03, '#9fd8ff');
    box(0.46, 0.05, 0.34, 0.24, 0.03, '#9fd8ff');
    box(-0.24, 0.12, 0.48, 0.58, 0.03, '#a8704a');
  } else if (k === 7) { // 山
    c.beginPath(); c.moveTo(-1.1, 0.7); c.lineTo(-0.1, -0.8); c.lineTo(0.14, -0.8); c.lineTo(1.1, 0.7); c.closePath(); fs('#5f9a72');
    c.beginPath(); c.moveTo(-0.44, -0.29); c.lineTo(-0.1, -0.8); c.lineTo(0.14, -0.8); c.lineTo(0.47, -0.29); c.lineTo(0.2, -0.42); c.lineTo(0.02, -0.2); c.lineTo(-0.18, -0.42); c.closePath(); fs('#ffffff');
  } else if (k === 8) { // 島
    oval(0, 0.5, 1.1, 0.34, '#4f9fd8');
    oval(0, 0.38, 0.72, 0.25, '#ffe0a0');
    c.strokeStyle = '#8a5a3a';
    c.lineWidth = 0.15;
    c.beginPath(); c.moveTo(-0.05, 0.34); c.quadraticCurveTo(0, -0.1, 0.18, -0.45); c.stroke();
    c.strokeStyle = '#3f9a5a';
    c.lineWidth = 0.17;
    c.beginPath();
    [[-0.5, -0.4], [-0.3, -0.8], [0.6, -0.85], [0.85, -0.35]].forEach(o => { c.moveTo(0.18, -0.48); c.quadraticCurveTo((0.18 + o[0]) / 2, o[1] - 0.18, o[0], o[1] + 0.12); });
    c.stroke();
  } else if (k === 9) { // 月
    ball(0, 0, 0.86, '#fff0b8');
    c.fillStyle = 'rgba(190,150,80,.45)';
    [[-0.3, -0.25, 0.2], [0.35, 0.1, 0.25], [-0.2, 0.42, 0.14]].forEach(o => { c.beginPath(); c.arc(o[0], o[1], o[2], 0, TAU); c.fill(); });
  } else if (k === 10) { // 惑星
    ball(0, 0, 0.66, '#7fb8ff');
    c.strokeStyle = '#ffe3b0';
    c.lineWidth = 0.15;
    c.beginPath(); c.ellipse(0, 0, 1.1, 0.3, -0.3, 0.35, Math.PI - 0.1); c.stroke();
  } else if (k === 11) { // 太陽
    c.strokeStyle = '#ffcf33';
    c.lineWidth = 0.15;
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.moveTo(Math.cos(a) * 0.78, Math.sin(a) * 0.78); c.lineTo(Math.cos(a) * 1.05, Math.sin(a) * 1.05); }
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 0.08;
    ball(0, 0, 0.62, '#ff9a3d');
  } else if (k === 12) { // 銀河
    c.rotate(-0.3);
    c.scale(1, 0.55);
    c.lineWidth = 0.2;
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = j ? '#c9a8ff' : '#ffffff';
      c.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i / 24 * 5 + j * Math.PI, q = 0.12 + i / 24 * 0.98; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      c.stroke();
    }
    c.fillStyle = '#ffe36b';
    c.beginPath(); c.arc(0, 0, 0.24, 0, TAU); c.fill();
  } else { // 宇宙の昼ごはん：ごはん茶わんと はし
    c.beginPath(); c.ellipse(0, -0.1, 0.78, 0.55, 0, Math.PI, TAU); c.closePath(); fs('#ffffff');
    c.beginPath(); c.moveTo(-0.95, -0.1); c.bezierCurveTo(-0.8, 0.95, 0.8, 0.95, 0.95, -0.1); c.closePath(); fs('#e2354a');
    c.strokeStyle = '#ffcf8a';
    c.lineWidth = 0.1;
    c.beginPath(); c.moveTo(0.1, -0.5); c.lineTo(0.85, -1.05); c.moveTo(0.28, -0.42); c.lineTo(1.05, -0.88); c.stroke();
  }
  c.restore();
}

// ===== 具の 絵（PERKS の id ごと）=====
// s は 半分の大きさ
function drawPerk(c, id, x, y, s) {
  if (!(s > 0) || !PERKS[id]) return;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineWidth = 0.1;
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  const fs = col => { c.fillStyle = col; c.fill(); c.stroke(); };
  const line = (col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); f(); c.stroke(); };
  const ribbon = (oy, col) => { // なみ形の おび
    c.beginPath();
    for (let i = 0; i <= 12; i++) c.lineTo(-0.9 + i * 0.15, oy + Math.sin(i * 0.9) * 0.12);
    for (let i = 12; i >= 0; i--) c.lineTo(-0.9 + i * 0.15, oy + 0.36 + Math.sin(i * 0.9) * 0.12);
    c.closePath();
    fs(col);
  };
  if (id === 'ume') {
    c.beginPath(); c.arc(0, 0.04, 0.78, 0, TAU); fs('#e2354a');
    line('rgba(90,10,40,.65)', 0.09, () => { c.arc(-0.32, 0, 0.42, -0.8, 0.6); c.moveTo(0.46, -0.28); c.arc(0.06, 0, 0.49, -0.61, 0.5); });
    line('rgba(255,255,255,.75)', 0.12, () => c.arc(0, 0.04, 0.55, -2.5, -1.9));
  } else if (id === 'sake') { // 切り身
    c.beginPath();
    c.moveTo(-0.92, 0.42);
    c.quadraticCurveTo(-0.72, -0.62, 0.2, -0.62);
    c.quadraticCurveTo(0.98, -0.56, 0.9, 0.12);
    c.quadraticCurveTo(0.42, 0.7, -0.92, 0.42);
    c.closePath();
    fs('#ff8a5c');
    line('#ffe0cc', 0.1, () => { for (let i = 0; i < 3; i++) { const q = -0.5 + i * 0.42; c.moveTo(q, -0.28 - i * 0.06); c.quadraticCurveTo(q + 0.3, 0.02, q + 0.1, 0.34 - i * 0.03); } });
    line('#9fb0bf', 0.13, () => { c.moveTo(-0.8, 0.44); c.quadraticCurveTo(0.38, 0.62, 0.84, 0.14); });
  } else if (id === 'konbu') {
    ribbon(-0.62, '#4c7040');
    ribbon(-0.18, '#3d5a34');
    ribbon(0.26, '#567c48');
  } else if (id === 'tarako') { // ふたつならび
    for (let k = 0; k < 2; k++) {
      c.beginPath(); c.ellipse(k * 0.12 - 0.06, -0.3 + k * 0.58, 0.86, 0.33, -0.16, 0, TAU); fs(k ? '#ff6f86' : '#ff8fa2');
      c.fillStyle = 'rgba(200,40,70,.55)';
      for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(-0.6 + i * 0.15, -0.26 + k * 0.58 - i * 0.022 + (i % 2 ? 0.09 : -0.07), 0.04, 0, TAU); c.fill(); }
    }
  } else if (id === 'tuna') { // ツナの缶と マヨネーズ
    c.beginPath(); c.ellipse(0, 0, 0.78, 0.56, 0, Math.PI, TAU); c.closePath(); fs('#e6bf8c');
    rr(c, -0.88, -0.04, 1.76, 0.68, 0.14); fs('#7fb4e0');
    c.fillStyle = '#ffffff';
    c.fillRect(-0.83, 0.2, 1.66, 0.2);
    line('#fffbe0', 0.15, () => { for (let i = 0; i <= 6; i++) c.lineTo(-0.5 + i * 0.167, i % 2 ? -0.38 : -0.14); });
  } else if (id === 'okaka') { // けずりぶし
    [[-0.42, 0.34, 0.3, '#c98a62'], [0.4, 0.36, -0.4, '#a8704a'], [-0.3, -0.2, -0.5, '#dba67e'], [0.36, -0.22, 0.45, '#c98a62'], [0.02, 0.1, 0, '#e8bd98']].forEach(o => {
      c.save();
      c.translate(o[0], o[1]);
      c.rotate(o[2]);
      c.beginPath(); c.moveTo(-0.5, 0.06); c.quadraticCurveTo(-0.1, -0.44, 0.5, -0.12); c.quadraticCurveTo(0.12, -0.02, 0.3, 0.24); c.quadraticCurveTo(-0.12, -0.02, -0.5, 0.06); c.closePath();
      fs(o[3]);
      c.restore();
    });
  } else if (id === 'takana') { // 葉っぱ
    c.rotate(0.5);
    c.beginPath();
    c.moveTo(0, 0.6);
    c.bezierCurveTo(-0.95, 0.42, -0.72, -0.62, 0, -0.95);
    c.bezierCurveTo(0.72, -0.62, 0.95, 0.42, 0, 0.6);
    c.closePath();
    fs('#6fae3c');
    line('#e4f5c0', 0.09, () => { c.moveTo(0, 0.92); c.lineTo(0, -0.66); for (let i = 0; i < 3; i++) { const q = 0.34 - i * 0.34; c.moveTo(-0.4 + i * 0.08, q - 0.24); c.lineTo(0, q); c.lineTo(0.4 - i * 0.08, q - 0.24); } });
  } else if (id === 'ebi') { // ころもと しっぽ
    c.rotate(-0.6);
    c.beginPath(); c.moveTo(0.5, 0); c.lineTo(1.02, -0.36); c.lineTo(0.9, 0); c.lineTo(1.02, 0.36); c.closePath(); fs('#e8452e');
    c.beginPath();
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = i % 2 ? 1 : 0.88; c.lineTo(-0.2 + Math.cos(a) * 0.8 * q, Math.sin(a) * 0.42 * q); }
    c.closePath();
    fs('#ffb347');
    c.fillStyle = '#ffe0a0';
    [[-0.62, -0.06], [-0.34, 0.14], [-0.08, -0.14], [0.2, 0.08]].forEach(o => { c.beginPath(); c.arc(o[0], o[1], 0.09, 0, TAU); c.fill(); });
  } else { // まきのり：はしが めくれた のり
    c.rotate(-0.1);
    c.beginPath(); c.moveTo(-0.7, -0.78); c.lineTo(0.7, -0.78); c.lineTo(0.7, 0.36); c.lineTo(0.3, 0.8); c.lineTo(-0.7, 0.8); c.closePath(); fs('#22332c');
    line('rgba(150,205,170,.5)', 0.06, () => { for (let i = 0; i < 5; i++) { c.moveTo(-0.52 + i % 2 * 0.16, -0.5 + i * 0.25); c.lineTo(0.12 + i % 3 * 0.14, -0.5 + i * 0.25); } });
    c.strokeStyle = INK;
    c.lineWidth = 0.1;
    c.beginPath(); c.moveTo(0.7, 0.36); c.lineTo(0.26, 0.32); c.lineTo(0.3, 0.8); c.closePath(); fs('#5f8a74');
  }
  c.restore();
}

// ===== ボス =====
function drawBoss(c, b, t) {
  const B = b.B, r = b.r, k = b.happy ? 0.1 : clamp(b.hp / b.max, 0, 1), fk = b.boom && !b.happy ? 1 : k; // スッキリした あとは、鼻と ほっぺの 赤みも ひく。fk：顔の ムズムズ度
  c.save();
  const j = b.happy ? 0 : b.hit > 0 ? 4 : k * 1.6 + (b.down || 0) * 4; // スッキリした あとは、もう ふるえない
  c.translate(b.x + rnd(-j, j), b.y + rnd(-j, j));
  const sw = 1 + (b.down || 0) * 0.35 + Math.sin(t * 2) * 0.02;
  c.scale(sw, sw);
  if (B.atk === 'burr' || B.atk === 'yawn') {
    const n = B.atk === 'burr' ? 26 : 40;
    c.fillStyle = B.atk === 'burr' ? '#6b4524' : 'rgba(160,120,255,.35)';
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = i / (n * 2) * TAU + (B.atk === 'yawn' ? t * 0.6 : Math.sin(t) * 0.05);
      const q = r * (i % 2 ? 0.98 : B.atk === 'burr' ? 1.3 : 1.24 + 0.1 * Math.sin(t * 3 + i));
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
    c.fill();
  } else if (B.atk === 'all') { // はじまりの鼻：小鼻と、まわりを回る 小さな星
    for (let i = 0; i < 7; i++) {
      const a = t * 0.7 + i / 7 * TAU;
      c.fillStyle = i % 2 ? '#ffe36b' : '#ffffff';
      c.beginPath();
      c.arc(Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.2, r * 0.055, 0, TAU);
      c.fill();
    }
    const fl = 1 + k * 0.12 + Math.sin(t * 3) * 0.03;
    c.fillStyle = shade(B.col, -0.12);
    c.strokeStyle = b.hit > 0 ? '#fff' : shade(B.col, -0.6);
    c.lineWidth = 3;
    for (let d = -1; d <= 1; d += 2) {
      c.beginPath();
      c.arc(d * r * 0.8, r * 0.42, r * 0.42 * fl, 0, TAU);
      c.fill();
      c.stroke();
    }
  }
  const g = c.createRadialGradient(-r * 0.3, -r * 0.45, r * 0.1, 0, 0, r * 1.15);
  g.addColorStop(0, shade(B.col, 0.5));
  g.addColorStop(0.6, B.col);
  g.addColorStop(1, shade(B.col, -0.45));
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = b.hit > 0 ? '#fff' : shade(B.col, -0.6);
  c.stroke();
  if (B.atk === 'suck') { // 王冠
    c.fillStyle = '#ffd84d';
    c.beginPath();
    c.moveTo(-r * 0.5, -r * 0.82);
    c.lineTo(-r * 0.58, -r * 1.35); c.lineTo(-r * 0.24, -r * 1.08);
    c.lineTo(0, -r * 1.42); c.lineTo(r * 0.24, -r * 1.08);
    c.lineTo(r * 0.58, -r * 1.35); c.lineTo(r * 0.5, -r * 0.82);
    c.closePath();
    c.fill();
    c.strokeStyle = '#a87814';
    c.lineWidth = 2;
    c.stroke();
  } else if (B.atk === 'pepper') { // びんのフタ
    c.fillStyle = '#8b97a3';
    rr(c, -r * 0.55, -r * 1.3, r * 1.1, r * 0.48, r * 0.14);
    c.fill();
    c.fillStyle = '#2d2326';
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.arc(i * r * 0.18, -r * 1.18, r * 0.045, 0, TAU);
      c.fill();
    }
  } else if (B.atk === 'mask') { // ぴっちり七三
    c.fillStyle = '#2a3358';
    c.beginPath();
    c.arc(0, 0, r * 1.02, Math.PI * 1.12, Math.PI * 1.9);
    c.quadraticCurveTo(r * 0.2, -r * 0.35, -r * 0.35, -r * 0.62);
    c.closePath();
    c.fill();
  }
  if (b.rage && !b.boom) { // 本気になると 湯気と 怒りマーク
    c.strokeStyle = '#ff5f78';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.save();
    c.translate(r * 0.68, -r * 0.62);
    const z = 1 + Math.sin(t * 9) * 0.15;
    c.scale(z, z);
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.4;
      c.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
      c.lineTo(Math.cos(a + 0.35) * 12, Math.sin(a + 0.35) * 12);
    }
    c.stroke();
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 4; i++) {
      const q = (t * 1.3 + i / 4) % 1, d = i % 2 ? 1 : -1;
      c.beginPath();
      c.arc(d * r * (0.95 + q * 0.5), -r * 0.1 - q * 22, 4 + q * 7 * (1 - q) * 2, 0, TAU);
      c.fill();
    }
  }
  const mode = b.happy ? 'happy' : b.boom ? 'sneeze' : b.down > 0 || k > 0.35 ? 'muzu' : B.atk === 'yawn' && b.tele > 0 ? 'sneeze' : 'idle';
  if (B.atk === 'all') {
    c.save();
    c.translate(0, -r * 0.24);
    face(c, r * 0.66, mode, fk, (t % 4) < 0.14, b.look);
    c.restore();
    c.fillStyle = '#5a1f2a';
    const q = b.boom ? 1.5 : 1 + k * 0.35 + Math.sin(t * 3) * 0.06; // 鼻の穴
    c.beginPath();
    c.ellipse(-r * 0.4, r * 0.58, r * 0.19 * q, r * 0.13 * q, -0.35, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(r * 0.4, r * 0.58, r * 0.19 * q, r * 0.13 * q, 0.35, 0, TAU);
    c.fill();
  } else face(c, r * 0.86, mode, fk, (t % 4) < 0.14, b.look);
  if (B.atk !== 'suck' && k > 0.3 && !b.boom && !b.happy && !(b.masks > 0)) { // ムズムズが たまるほど、はなみずが のびる
    const q = clamp((k - 0.3) / 0.6, 0, 1), L = r * (0.12 + 0.34 * q) * (0.8 + 0.2 * Math.sin(t * 3.2)), w = r * (0.055 + 0.04 * q);
    c.fillStyle = 'rgba(200,242,255,.85)';
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.lineWidth = 1.4;
    for (const o of B.atk === 'all' ? [[-0.4, 0.66], [0.4, 0.66]] : [[0.07, 0.17]]) {
      const x = o[0] * r, y = o[1] * r;
      c.beginPath();
      c.moveTo(x - w * 0.5, y);
      c.bezierCurveTo(x - w * 0.4, y + L * 0.5, x - w, y + L * 0.7, x - w, y + L);
      c.arc(x, y + L, w, Math.PI, 0, true);
      c.bezierCurveTo(x + w, y + L * 0.7, x + w * 0.4, y + L * 0.5, x + w * 0.5, y);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }
  if (B.atk === 'suck' && !b.boom && !b.happy && b.down <= 0) { // つまった鼻ちょうちん。ムズムズが たまるほど 大きくなる
    c.fillStyle = 'rgba(190,240,255,.6)';
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 1.5;
    const q = r * (0.2 + 0.08 * Math.sin(t * 2.4)) * (1 + k * 0.4);
    c.beginPath();
    c.arc(r * 0.2, r * 0.18 + q, q, 0, TAU);
    c.fill();
    c.stroke();
  }
  if (b.look && b.look.w && !b.boom && !b.happy) { // くしゃみが とどきそうな時は、ひやあせを かく
    const q = t * 1.5 % 1, w = r * 0.085;
    c.globalAlpha = 1 - q * q;
    c.fillStyle = '#c8f0ff';
    c.strokeStyle = '#4f86b8';
    c.lineWidth = 1.4;
    for (let d = -1; d <= 1; d += 2) {
      const x = d * r * (0.8 + q * 0.12), y = r * (-0.42 + q * 0.5);
      c.beginPath();
      c.moveTo(x, y - w * 2.2);
      c.quadraticCurveTo(x + w * 1.1, y - w * 0.5, x + w, y);
      c.arc(x, y, w, 0, Math.PI);
      c.quadraticCurveTo(x - w * 1.1, y - w * 0.5, x, y - w * 2.2);
      c.fill();
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < (b.masks || 0); i++) {
    c.save();
    c.translate(0, i * 5 - 4);
    drawMask(c, r * 0.9);
    c.restore();
  }
  c.restore();
}

// お茶わんの うしろの 暗い丸と 金の輪。星の顔を かくさないように、星より 先に かく
function drawBowlGlow(c, f, t) {
  const bl = 0.5 + 0.5 * Math.sin(t * 5), wv = t * 0.9 % 1;
  c.save();
  c.translate(f.x, f.y);
  c.fillStyle = 'rgba(24,8,56,.62)';
  c.beginPath(); c.arc(0, 0, 33, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,227,107,' + (0.12 + bl * 0.22) + ')';
  c.beginPath(); c.arc(0, 0, 33, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,227,107,' + (0.6 + bl * 0.4) + ')';
  c.lineWidth = 2.5 + bl * 2;
  c.beginPath(); c.arc(0, 0, 33, 0, TAU); c.stroke();
  c.strokeStyle = 'rgba(255,243,176,' + (1 - wv) * 0.7 + ')';
  c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, 34 + wv * 20, 0, TAU); c.stroke();
  c.restore();
}

// ===== おじゃまもの =====
function drawFoe(c, f, t) {
  c.save();
  c.translate(f.x, f.y);
  if (f.kind === 'burr') {
    c.rotate(f.rot);
    c.fillStyle = '#7a5228';
    c.strokeStyle = '#3d2812';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * TAU, q = f.r * (i % 2 ? 0.75 : 1.35);
      c.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(-4, -1, 3, 0, TAU);
    c.arc(4, -1, 3, 0, TAU);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(-3.4, -0.6, 1.5, 0, TAU);
    c.arc(3.4, -0.6, 1.5, 0, TAU);
    c.fill();
  } else if (f.kind === 'sparrow') {
    const d = f.vx < 0 ? -1 : 1, fl = Math.sin(t * 22 + f.rot) * 7;
    c.scale(d, 1);
    c.fillStyle = '#8a5a3a';
    c.beginPath();
    c.ellipse(0, 0, 13, 10, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#f4e6d4';
    c.beginPath();
    c.ellipse(4, 3, 8, 6, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#6b4228';
    c.beginPath();
    c.moveTo(-3, -2); c.lineTo(-13, -6 - fl); c.lineTo(-8, 4);
    c.closePath();
    c.fill();
    c.fillStyle = '#ffb02e';
    c.beginPath();
    c.moveTo(12, -2); c.lineTo(19, 1); c.lineTo(12, 3);
    c.closePath();
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.arc(7, -3, 1.8, 0, TAU);
    c.fill();
    // ヘルメット
    c.strokeStyle = 'rgba(200,240,255,.7)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(4, -1, 14, 0, TAU);
    c.stroke();
  } else if (f.kind === 'bowl') { // 空飛ぶお茶わん（うれしい方）
    c.rotate(Math.sin(t * 3 + f.rot) * 0.18);
    c.scale(1.15, 1.15);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#8a7078';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(0, -2, 16, 12, 0, Math.PI, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = '#4f86d8';
    c.beginPath();
    c.moveTo(-19, -2);
    c.bezierCurveTo(-16, 17, 16, 17, 19, -2);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillRect(-7, 11, 14, 4);
    c.translate(0, 4);
    face(c, 10, 'happy', 0, false);
  } else if (f.kind === 'clock') { // 目ざまし時計（うれしい方）
    c.rotate(Math.sin(t * 16) * 0.09);
    c.fillStyle = 'rgba(255,240,170,.28)';
    c.beginPath(); c.arc(0, 0, 28 + Math.sin(t * 6) * 3, 0, TAU); c.fill();
    c.strokeStyle = '#6b2430';
    c.lineWidth = 1.6;
    c.fillStyle = '#ffd84d';
    for (let d = -1; d <= 1; d += 2) {
      c.beginPath(); c.arc(d * 11, -15, 7, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(d * 9, 14); c.lineTo(d * 14, 20); c.stroke();
    }
    c.fillStyle = '#ff6b6b';
    c.beginPath(); c.arc(0, 0, 18, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#fffaf0';
    c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill();
    face(c, 13, 'idle', 0, false);
  } else if (f.kind === 'hole') {
    c.rotate(t * 1.4);
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = 'rgba(190,150,255,' + (0.5 - i * 0.13) + ')';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 0, f.r * (1.3 + i * 0.32), f.r * (0.9 + i * 0.25), i * 1.1, 0, TAU * 0.75);
      c.stroke();
    }
    c.rotate(-t * 1.4);
    c.fillStyle = '#0a0610';
    c.beginPath(); // ごま形
    c.moveTo(0, -f.r * 1.25);
    c.bezierCurveTo(f.r * 1.3, -f.r * 0.1, f.r * 0.9, f.r, 0, f.r);
    c.bezierCurveTo(-f.r * 0.9, f.r, -f.r * 1.3, -f.r * 0.1, 0, -f.r * 1.25);
    c.fill();
    c.strokeStyle = '#8f6bff';
    c.lineWidth = 2;
    c.stroke();
    txt(c, 'ごま', 0, f.r * 0.2, 10, '#c9b8ff', null);
  }
  c.restore();
}

// ===== しかけ：鼻の穴トンネル =====
function drawNose(c, n, t) {
  const z = 1 + Math.max(0, n.snz) * 1.3 + Math.sin(t * 2.4 + n.x) * 0.04;
  c.save();
  c.translate(n.x, n.y);
  c.scale(z, z);
  c.globalAlpha = n.cool > 0 ? 0.75 : 1;
  c.fillStyle = '#ffb3a2';
  c.strokeStyle = '#8f3f4a';
  c.lineWidth = 2;
  c.beginPath(); c.ellipse(0, 0, 25, 21, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#3d0f22';
  c.beginPath(); c.ellipse(0, 1, 16, 13, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,190,220,.75)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) { // 中は うずまき
    c.beginPath();
    c.ellipse(0, 1, 11 - i * 5, 8.5 - i * 4, 0, -t * 3 + i * 2, -t * 3 + i * 2 + 4);
    c.stroke();
  }
  c.strokeStyle = '#2a0a16';
  c.lineWidth = 1.3;
  c.beginPath(); // 鼻毛が 1本
  c.moveTo(4, 12);
  c.quadraticCurveTo(7 + Math.sin(t * 4) * 2, 20, 3 + Math.sin(t * 4) * 4, 25);
  c.stroke();
  c.restore();
}

// ===== 団体さまの 旗（先頭の星が 持つ）=====
function drawFlag(c, s, t) {
  const h = s.r * 1.1, w = Math.sin(t * 6) * 2.5;
  c.save();
  c.translate(s.x + s.r * 0.75, s.y - s.r * 0.3);
  c.rotate(Math.sin(t * 4) * 0.08);
  c.strokeStyle = '#fff4d8';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -h - 22); c.stroke();
  c.fillStyle = '#ff5f78';
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(0, -h - 22);
  c.quadraticCurveTo(16, -h - 26 + w, 34, -h - 21 + w);
  c.lineTo(34, -h - 1 + w);
  c.quadraticCurveTo(16, -h - 5 + w, 0, -h - 2);
  c.closePath();
  c.fill();
  c.stroke();
  txt(c, '団体', 17, -h - 12.5 + w * 0.6, 13, '#ffffff', null);
  c.restore();
}
// ===== ボスの ふきだし =====
function drawSay(c, s, x, y, q, w) {
  const size = 15, bw = s.length * size + 26, bx = clamp(x - bw / 2, 6, w - bw - 6);
  c.save();
  c.globalAlpha = clamp(q, 0, 1);
  c.fillStyle = '#ffffff';
  c.beginPath(); c.moveTo(x - 8, y + 3); c.lineTo(x, y - 10); c.lineTo(x + 8, y + 3); c.closePath(); c.fill();
  rr(c, bx, y, bw, 32, 14);
  c.fill();
  txt(c, s, bx + bw / 2, y + 16.5, size, INK, null);
  c.restore();
}

// ===== 練習中に お手本を見せる ゆび =====
// lift: 0で おしている、1で はなしている
function drawFinger(c, x, y, lift, t, al) {
  c.save();
  c.globalAlpha = al;
  if (lift < 0.3) { // おしている所の 波もん
    c.strokeStyle = '#ffe36b';
    c.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      const q = (t * 1.1 + i / 2) % 1;
      c.globalAlpha = al * (1 - q);
      c.beginPath(); c.arc(x, y, 8 + q * 24, 0, TAU); c.stroke();
    }
    c.globalAlpha = al;
  }
  c.translate(x + lift * 7, y + lift * 15);
  c.rotate(-0.42);
  c.scale(1 + lift * 0.12, 1 + lift * 0.12);
  c.fillStyle = '#ffffff';
  c.strokeStyle = INK;
  c.lineWidth = 2.6;
  c.lineJoin = 'round';
  c.beginPath(); // 人さし指と、にぎった手
  c.moveTo(-9, 34);
  c.lineTo(-9, 5);
  c.arc(0, 5, 9, Math.PI, TAU);
  c.lineTo(9, 28);
  c.quadraticCurveTo(31, 27, 31, 42);
  c.lineTo(28, 62);
  c.quadraticCurveTo(26, 68, 18, 68);
  c.lineTo(-2, 68);
  c.quadraticCurveTo(-12, 66, -20, 50);
  c.quadraticCurveTo(-26, 38, -9, 34);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ffc4d0';
  rr(c, -5, 0, 10, 11, 5);
  c.fill();
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(16, 32); c.lineTo(16, 42); c.moveTo(24, 34); c.lineTo(24, 43); c.stroke();
  c.restore();
}
function drawArrow(c, x, y, a, size, col) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.fillStyle = col || '#ffe36b';
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.beginPath(); c.moveTo(size, 0); c.lineTo(-size * 0.6, -size * 0.85); c.lineTo(-size * 0.6, size * 0.85); c.closePath();
  c.stroke();
  c.fill();
  c.restore();
}

// ===== 画面のはしから のぞくボス =====
function drawPeek(c, k, t, w) {
  const q = clamp(Math.min(k.t * 3, (PEEK_T - k.t) * 4), 0, 1), e = 1 - Math.pow(1 - q, 3), B = BOSSES[k.id];
  c.save();
  c.translate(k.x + (1 - e) * 110, k.y + Math.sin(t * 2.2) * 4);
  c.rotate(-0.26);
  drawBoss(c, { B, x: 0, y: 0, r: k.r, hp: k.hit ? 0.7 : 0, max: 1, hit: 0, down: 0, boom: false, tele: 0, masks: B.masks || 0 }, t);
  c.restore();
}
// のぞくボスの ふきだし。星より 手前に かく。星の顔を 長く かくさないように、読めるだけ 出したら しまう
const peekSay = k => k.hit ? 'は…っ!? お、おぼえてろ' : PEEK[k.id];
const peekSayA = k => clamp(k.hit ? (PEEK_T - k.t) * 4 : Math.min((k.t - 0.3) * 6, (2.9 - k.t) * 4), 0, 1);
function drawPeekSay(c, k, w) {
  const a = peekSayA(k);
  if (a > 0) drawSay(c, peekSay(k), w - 74, k.y + k.r + 18, a, w);
}

// ===== 恩返しに 来た 前のボス。q は 出てきてからの 秒数 =====
function drawAlly(c, a, q, t) {
  if (q < 0 || q > ALLY_T) return;
  const e = 1 - Math.pow(1 - clamp(q / 0.4, 0, 1), 3), out = clamp((q - ALLY_T + 0.45) / 0.45, 0, 1), sn = q >= ALLY_AT && q < ALLY_AT + 0.5;
  const k = sn ? 0 : q < ALLY_AT ? clamp((q - 1.1) / 0.6, 0, 1) : 0; // くしゃみの前の ムズムズ
  drawBoss(c, { B: BOSSES[a.id], x: a.x + a.d * (1 - e + out * out) * a.r * 3, y: a.y + Math.sin(t * 3 + a.at * 4) * 3 - k * 5, r: a.r, hp: k * 0.9, max: 1, hit: 0, down: k * 0.4, boom: sn, happy: !sn && k <= 0, tele: 0, masks: 0 }, t);
}
function drawAllySay(c, a, q, w) {
  const al = clamp(Math.min((q - 0.3) * 6, (1.6 - q) * 6), 0, 1);
  if (al > 0) drawSay(c, THANKS[a.id], a.x, a.y + a.r + 12, al, w);
}

// ===== ボスの とうじょう（ななめの帯が 入ってくる）=====
function drawCut(c, k, t, w, h) {
  const a = 1 - Math.pow(1 - clamp(k.t * 4.5, 0, 1), 3), z = clamp((k.dur - k.t) * 5, 0, 1), B = k.B, bh = 176 * a * z;
  c.save();
  c.fillStyle = 'rgba(10,4,26,' + 0.6 * a * z + ')';
  c.fillRect(0, 0, w, h);
  c.translate(w / 2, h * 0.42);
  c.rotate(-0.07);
  c.beginPath();
  c.rect(-w, -bh / 2, w * 2, bh);
  c.fillStyle = shade(B.col, -0.62);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = shade(B.col, -0.38); // ながれる線
  for (let i = 0; i < 15; i++) {
    const x = ((i * 0.618 + t * (1.1 + i % 3 * 0.5)) % 1) * (w * 1.7) - w * 0.85;
    c.fillRect(-x, -88 + i * 12, 60 + i % 4 * 34, 3 + i % 3 * 2);
  }
  drawBoss(c, { B, x: -w / 2 + 88 - (1 - a) * 260, y: 12, r: 52, hp: 0, max: 1, hit: 0, down: 0, boom: false, tele: 0, masks: B.masks || 0, rage: k.rage }, t);
  const tx = 74 + (1 - a) * 300 - Math.min(1, k.t) * 6;
  c.fillStyle = '#e2354a';
  rr(c, tx - 34, -66, 68, 25, 12);
  c.fill();
  txt(c, 'ボス', tx, -53, 16, '#ffffff', null);
  txt(c, k.name, tx, -14, Math.min(34, 222 / k.name.length), '#ffe36b', '#2a0a2e');
  txt(c, '「' + k.line + '」', tx, 26, Math.min(17, 226 / (k.line.length + 2)), '#ffffff', '#2a0a2e');
  c.restore();
  c.fillStyle = '#ffe36b';
  c.fillRect(-w, -bh / 2 - 5, w * 2, 5);
  c.fillRect(-w, bh / 2, w * 2, 5);
  c.globalAlpha = clamp((k.t - 0.35) * 5, 0, 1) * z;
  txt(c, k.sub, 0, 118, Math.min(20, 368 / k.sub.length), '#ffffff', '#4b1d5e');
  if (k.top) txt(c, k.top, 0, -114, Math.min(22, 368 / k.top.length), '#ffe36b', '#4b1d5e'); // なぜ ボスが来たのか
  c.restore();
}

// ===== ボスがスッキリした時に ふき出すもの =====
function drawConf(c, o) {
  const s = o.s;
  c.save();
  c.globalAlpha = clamp(o.t, 0, 1);
  c.translate(o.x, o.y);
  c.rotate(o.rot);
  if (o.kind === 'mask') { c.translate(0, -s * 0.4); drawMask(c, s * 1.3); }
  else if (o.kind === 'bub') {
    c.fillStyle = 'rgba(190,240,255,.4)';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, 0, s, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, s * 0.65, 3.4, 4.3); c.stroke();
  } else if (o.kind === 'kuri') {
    c.fillStyle = '#8a4b22';
    c.beginPath();
    c.moveTo(0, -s);
    c.bezierCurveTo(s * 1.3, -s * 0.5, s * 1.1, s * 0.7, 0, s * 0.7);
    c.bezierCurveTo(-s * 1.1, s * 0.7, -s * 1.3, -s * 0.5, 0, -s);
    c.fill();
    c.fillStyle = '#e8c48f';
    c.beginPath(); c.ellipse(0, s * 0.5, s * 0.75, s * 0.24, 0, 0, TAU); c.fill();
  } else if (o.kind === 'star') {
    bodyPath(c, 'star', s * 0.7);
    c.fillStyle = '#ffe36b';
    c.fill();
  } else {
    c.fillStyle = '#2a1c18';
    c.strokeStyle = '#ffdca8';
    c.lineWidth = 1;
    c.beginPath(); c.arc(0, 0, s * 0.45, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
}

// ===== 銀河ごとの ただよう背景（毎フレーム・軽め）=====
function drawAmb(c, idx, t, w, h) {
  c.save();
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = spreadX(i), b = spreadY(i), z = 0.5 + a;
    if (idx === 0) { // またたく 十字の光（米つぶの形にすると、ひろえる米と まちがえる）
      const x = ((b + t * 0.012 * z) % 1) * (w + 40) - 20, y = h * a + Math.sin(t * 0.4 + i) * 14, q = 0.5 + 0.5 * Math.sin(t * 1.5 + i * 2.1), r = (4 + 3 * z) * (0.6 + 0.4 * q), s = r * 0.16;
      c.globalAlpha = 0.08 + 0.34 * q * q;
      c.fillStyle = '#ffeec8';
      c.beginPath();
      c.moveTo(x, y - r); c.lineTo(x + s, y - s); c.lineTo(x + r, y); c.lineTo(x + s, y + s);
      c.lineTo(x, y + r); c.lineTo(x - s, y + s); c.lineTo(x - r, y); c.lineTo(x - s, y - s);
      c.closePath();
      c.fill();
    } else if (idx === 1) { // 粉けむり
      const x = w * b + Math.sin(t * 0.3 + i * 2) * 30, y = ((a + t * 0.02 * z) % 1) * h;
      c.globalAlpha = 0.09;
      c.fillStyle = '#ffd890';
      c.beginPath(); c.arc(x, y, 16 * z, 0, TAU); c.fill();
    } else if (idx === 2) { // シャボン
      const x = w * b + Math.sin(t * 0.6 + i) * 12, y = h - ((a + t * 0.03 * z) % 1) * (h + 40) + 20;
      c.globalAlpha = 0.2;
      c.strokeStyle = '#dffcff';
      c.lineWidth = 1.4;
      c.beginPath(); c.arc(x, y, 9 * z, 0, TAU); c.stroke();
    } else if (idx === 3) { // 流れ星
      const q = (t * 0.22 * z + a * 3) % 2;
      if (q > 1) continue;
      const x = w * (b * 1.5) - q * 180, y = -30 + q * h * 0.9;
      c.globalAlpha = 0.3 * Math.sin(q * Math.PI);
      c.strokeStyle = '#ffdf9a';
      c.lineWidth = 1.8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y - 46); c.stroke();
    } else if (idx === 4) { // オーロラ
      if (i > 5) break;
      c.globalAlpha = 0.07;
      c.strokeStyle = i % 2 ? '#8dffd8' : '#c79bff';
      c.lineWidth = 34;
      c.beginPath();
      for (let x = -20; x <= w + 40; x += 40) c.lineTo(x, h * (0.18 + i * 0.05) + Math.sin(x * 0.014 + t * 0.5 + i * 0.7) * 38);
      c.stroke();
    } else { // 光のつぶ
      const x = w * b + Math.sin(t * 0.5 + i) * 20, y = h * a + Math.cos(t * 0.4 + i) * 20;
      c.globalAlpha = 0.14 + 0.12 * Math.sin(t * 2 + i);
      c.fillStyle = '#fff3c0';
      c.beginPath(); c.arc(x, y, 3 * z, 0, TAU); c.fill();
    }
  }
  c.restore();
}

// ===== 銀河ごとの 遠くの けしき =====
// view: けしきの名前（data.js の 銀河の表）。星や米の じゃまに ならないように、空の色に 近い色だけで、画面の下の方に かく
function blend(a, b, k) {
  const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = s => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k);
  return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')';
}
function drawView(c, view, w, h, cols) {
  const far = blend(cols[1], cols[2], 0.22), mid = blend(cols[1], cols[2], 0.1), near = blend(cols[1], '#0a0418', 0.42);
  const hill = (x, top, rx) => c.ellipse(x, h + 30, rx, h + 30 - top, 0, Math.PI, TAU);
  const mound = (x, top, rx, col) => { c.fillStyle = col; c.beginPath(); hill(x, top, rx); c.fill(); };
  const ridge = (base, amp, wl, ph, col) => { // なみ形の 地平線
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-10, h + 10);
    for (let x = -10; x <= w + 18; x += 8) c.lineTo(x, base + Math.sin(x / wl + ph) * amp);
    c.lineTo(w + 18, h + 10);
    c.fill();
  };
  c.save();
  if (view === 'gohan') { // 山もりの ごはんの 地平線と、その むこうの 夜明けの 光（丸い日の出は、敵や 的に 見えるので かかない）
    c.save();
    c.translate(w * 0.5, h * 0.885);
    c.scale(1, 0.42); // よこ長に ひろがる
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.66);
    g.addColorStop(0, 'rgba(255,160,140,.3)');
    g.addColorStop(0.5, 'rgba(255,150,150,.12)');
    g.addColorStop(1, 'rgba(255,150,150,0)');
    c.fillStyle = g;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.restore();
    mound(w * 0.5, h * 0.885, w * 0.32, mid); // 2つの山の あいだの とがった 谷を うめる、おくの山
    c.save();
    c.fillStyle = far;
    c.beginPath();
    hill(w * 0.17, h * 0.855, w * 0.38);
    c.closePath();
    c.moveTo(w * 0.42, h + 30);
    hill(w * 0.86, h * 0.84, w * 0.44);
    c.closePath();
    c.fill();
    c.clip();
    for (let i = 0; i < 150; i++) { // 米つぶの もよう
      c.fillStyle = 'rgba(255,255,255,' + (0.07 + i % 3 * 0.04) + ')';
      c.beginPath(); c.ellipse(spreadX(i) * w, h * (0.84 + spreadY(i) * 0.16), 4.6, 2.3, i * 1.7, 0, TAU); c.fill();
    }
    c.restore();
    mound(w * 0.04, h * 0.95, w * 0.5, near);
    mound(w * 0.94, h * 0.945, w * 0.55, near);
    mound(w * 0.47, h * 0.968, w * 0.4, near); // 2つの山の あいだの とがった くぼみを うめる
  } else if (view === 'kosho') { // 粉の 砂丘と、こしょうひきの 塔
    const mill = (x, base, s, col) => {
      c.fillStyle = col;
      c.beginPath(); c.arc(x, base - 84 * s, 7 * s, 0, TAU); c.fill();
      rr(c, x - 14 * s, base - 78 * s, 28 * s, 22 * s, 9 * s); c.fill();
      c.beginPath();
      c.moveTo(x - 12 * s, base - 53 * s);
      c.bezierCurveTo(x - 4 * s, base - 34 * s, x - 16 * s, base - 18 * s, x - 19 * s, base + 26);
      c.lineTo(x + 19 * s, base + 26);
      c.bezierCurveTo(x + 16 * s, base - 18 * s, x + 4 * s, base - 34 * s, x + 12 * s, base - 53 * s);
      c.fill();
    };
    ridge(h * 0.88, 14, 70, 0.6, far);
    mill(w * 0.84, h * 0.9, 1.25, mid);
    mill(w * 0.68, h * 0.9, 0.75, mid);
    ridge(h * 0.915, 12, 54, 2.4, mid);
    mill(w * 0.13, h * 0.94, 1.5, near);
    ridge(h * 0.95, 9, 80, 4, near);
  } else if (view === 'mask') { // マスクの月と 海
    c.save();
    c.translate(w * 0.8, h * 0.27);
    c.rotate(-0.2);
    c.globalAlpha = 0.15;
    c.fillStyle = '#ffffff';
    rr(c, -46, -30, 92, 60, 18); c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 4;
    c.beginPath(); c.arc(-46, 0, 20, Math.PI * 0.55, Math.PI * 1.45); c.moveTo(46, -20); c.arc(46, 0, 20, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
    c.strokeStyle = cols[1];
    c.lineWidth = 3;
    c.globalAlpha = 0.35;
    c.beginPath(); for (let i = -1; i < 2; i++) { c.moveTo(-34, i * 14); c.lineTo(34, i * 14); } c.stroke();
    c.restore();
    ridge(h * 0.89, 7, 26, 0, far);
    ridge(h * 0.92, 7, 31, 1.7, mid);
    ridge(h * 0.95, 8, 37, 3.1, near);
  } else if (view === 'kuri') { // いがぐりが ころがる 山
    const burr = (x, y, r, col) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 52; i++) { const a = i / 52 * TAU, q = r * (i % 2 ? 0.8 : 1.12); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      c.fill();
    };
    burr(w * 0.24, h * 0.88, 46, far);
    burr(w * 0.7, h * 0.9, 30, far);
    mound(w * 0.3, h * 0.885, w * 0.55, far);
    burr(w * 0.88, h * 0.885, 54, mid);
    mound(w * 0.86, h * 0.905, w * 0.5, mid);
    burr(w * 0.08, h * 0.95, 34, near);
    mound(w * 0.4, h * 0.95, w * 0.75, near);
  } else if (view === 'nemuri') { // ナイトキャップの月と まくらの雲
    c.save();
    c.translate(w * 0.82, h * 0.27);
    c.rotate(-0.3);
    c.globalAlpha = 0.24;
    c.fillStyle = '#fff0b8';
    c.beginPath(); c.arc(0, 0, 40, 0.9, TAU - 0.9); c.quadraticCurveTo(-42, 0, Math.cos(0.9) * 40, Math.sin(0.9) * 40); c.fill();
    c.fillStyle = cols[2];
    c.beginPath(); c.moveTo(-37, -16); c.quadraticCurveTo(-22, -74, 42, -62); c.quadraticCurveTo(12, -52, 14, -37); c.closePath(); c.fill();
    c.beginPath(); c.arc(45, -60, 8, 0, TAU); c.fill();
    c.restore();
    [[0.885, 40, far, 0], [0.925, 36, mid, 0.5], [0.965, 32, near, 0.2]].forEach(o => {
      c.fillStyle = o[2];
      c.beginPath();
      for (let i = -1; i < 9; i++) { const x = (i + o[3]) * w / 7, r = o[1] * (0.8 + (i * 0.618 + 1) % 1 * 0.5); c.moveTo(x + r, h * o[0] + 24); c.arc(x, h * o[0] + 24, r, 0, TAU); }
      c.fill();
      c.fillRect(0, h * o[0] + 24, w, h);
    });
  } else if (view === 'matsuri') { // おまつりの ちょうちん
    ridge(h * 0.9, 12, 60, 1, far);
    ridge(h * 0.945, 9, 75, 3, near);
    for (let k = 0; k < 2; k++) {
      const at = u => [(k + u) * w / 2, h * 0.79 + 130 * u * (1 - u)];
      c.strokeStyle = 'rgba(255,240,200,.2)';
      c.lineWidth = 1.5;
      c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(...at(i / 12)); c.stroke();
      for (let i = 0; i < 4; i++) {
        const o = at((i + 0.5) / 4), y = o[1] + 13;
        c.fillStyle = 'rgba(255,170,90,.1)';
        c.beginPath(); c.arc(o[0], y, 22, 0, TAU); c.fill();
        c.fillStyle = i % 2 ? 'rgba(255,225,150,.34)' : 'rgba(255,120,100,.36)';
        c.beginPath(); c.ellipse(o[0], y, 9, 11, 0, 0, TAU); c.fill();
      }
    }
  } else if (view === 'hana') { // 鼻の かたちの 山
    ridge(h * 0.91, 10, 58, 0, mid);
    c.fillStyle = far;
    c.beginPath();
    c.moveTo(w * 0.06, h + 10);
    c.bezierCurveTo(w * 0.3, h * 0.98, w * 0.36, h * 0.79, w * 0.5, h * 0.79);
    c.bezierCurveTo(w * 0.64, h * 0.79, w * 0.7, h * 0.98, w * 0.94, h + 10);
    c.fill();
    c.fillStyle = near;
    c.beginPath(); c.ellipse(w * 0.41, h * 0.91, 23, 15, -0.3, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(w * 0.59, h * 0.91, 23, 15, 0.3, 0, TAU); c.fill();
    ridge(h * 0.965, 6, 66, 2, near);
  }
  c.restore();
}

// ===== 背景（ステージごとに1回だけ描いて使い回す）=====
// faint: 背景の どんぶりを かかない（タイトルと 第1銀河。空とぶお茶わんと まちがえないように）
function makeBg(cols, w, h, scale, faint, view) {
  // 画面サイズが変わっても 同じ星空になるように、色から決まる乱数を使う
  let seed = parseInt(cols[0].slice(1), 16) % 99991 + 7;
  const rnd = (a, b) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); };
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w * scale));
  cv.height = Math.max(1, Math.round(h * scale));
  const c = cv.getContext('2d');
  c.scale(scale, scale);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, cols[0]);
  g.addColorStop(1, cols[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rgb = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255); };
  for (let i = 0; i < 9; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(90, 230);
    const q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(' + rgb(cols[2]) + ',.17)');
    q.addColorStop(1, 'rgba(' + rgb(cols[2]) + ',0)');
    c.fillStyle = q;
    c.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 150; i++) {
    c.fillStyle = 'rgba(255,255,255,' + rnd(0.15, 0.8) + ')';
    c.beginPath();
    c.arc(rnd(0, w), rnd(0, h), rnd(0.4, 1.5), 0, TAU);
    c.fill();
  }
  // 遠くに うかぶ お茶わん惑星。大連鎖の時に おきるので、場所を おぼえておく
  cv.bowl = { x: rnd(w * 0.2, w * 0.8), y: h * 0.84, rot: rnd(-0.35, 0.35) };
  // ななめに ながれる 天の川
  c.save();
  c.translate(w * 0.5, h * 0.42);
  c.rotate(-0.9);
  const L = Math.hypot(w, h), mw = c.createLinearGradient(0, -80, 0, 80);
  mw.addColorStop(0, 'rgba(' + rgb(cols[2]) + ',0)');
  mw.addColorStop(0.5, 'rgba(' + rgb(cols[2]) + ',.13)');
  mw.addColorStop(1, 'rgba(' + rgb(cols[2]) + ',0)');
  c.fillStyle = mw;
  c.fillRect(-L, -80, L * 2, 160);
  for (let i = 0; i < 190; i++) {
    const x = rnd(-L * 0.65, L * 0.65), y = rnd(-32, 32) + rnd(-32, 32);
    c.fillStyle = 'rgba(255,255,255,' + rnd(0.15, 0.55) + ')';
    c.beginPath(); c.arc(x, y, rnd(0.3, 1), 0, TAU); c.fill();
  }
  c.restore();
  drawView(c, view, w, h, cols);
  if (faint) return cv;
  c.save();
  c.globalAlpha = 0.3;
  c.translate(cv.bowl.x, cv.bowl.y);
  c.rotate(cv.bowl.rot);
  c.fillStyle = '#fff';
  c.beginPath();
  c.ellipse(0, 0, 62, 34, 0, Math.PI, TAU);
  c.fill();
  c.fillStyle = cols[2];
  c.beginPath();
  c.moveTo(-72, 0);
  c.bezierCurveTo(-62, 62, 62, 62, 72, 0);
  c.closePath();
  c.fill();
  c.fillRect(-24, 44, 48, 10);
  c.restore();
  return cv;
}
