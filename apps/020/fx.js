/* 合体魔法の見た目、合体の札、物件チラシ */
window.Fx = (function () {
  'use strict';
  const T = window.Things, K = T.K, ink = T.ink, el = T.el, line = T.line, rr = T.rr, TAU = Math.PI * 2;
  const MIN = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
  const GOT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
  const CONF = ['#d8604a', '#e0a93f', '#5d9fa8', '#f7efd9', '#6b9a4c'];
  function hash(n) { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  function C(o, id) { return (o.cb && o.cb[id]) || 0; }

  /* 家具のうしろ。原点は足もとの中心 */
  function back(c, o, t) {
    const w = o.w * o.sx, h = o.h * o.sy;
    const u = C(o, 'ufo');
    if (u > 0.03) {
      const fl = o.air ? 130 : Math.max(24, -o.oy + 4), g = c.createLinearGradient(0, -h * 0.4, 0, fl);
      g.addColorStop(0, 'rgba(255,244,150,' + (0.75 * u).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,244,150,' + (0.12 * u).toFixed(3) + ')');
      c.beginPath(); c.moveTo(-w * 0.22, -h * 0.4); c.lineTo(w * 0.22, -h * 0.4); c.lineTo(w * 0.7 + 14, fl); c.lineTo(-w * 0.7 - 14, fl); c.closePath();
      c.fillStyle = g; c.fill();
    }
    const e = C(o, 'enka');
    if (e > 0.03) {
      c.beginPath(); c.moveTo(-10, -h - 150); c.lineTo(10, -h - 150); c.lineTo(w * 0.6 + 26, 6); c.lineTo(-w * 0.6 - 26, 6); c.closePath();
      c.fillStyle = 'rgba(255,248,214,' + (0.3 * e).toFixed(3) + ')'; c.fill();
    }
    const j = C(o, 'jelly');
    if (j > 0.05) {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * w * 0.17, pts = [];
        for (let k = 0; k <= 7; k++) pts.push([x + Math.sin(t * 4 - k * 0.8 + i) * k * 1.1, -8 + k * 6.5 * j]);
        line(c, pts, K, 8); line(c, pts, i % 2 ? '#f0a9b4' : '#f7d3cf', 4);
      }
    }
  }

  /* 家具のまえ */
  function front(c, o, t) {
    const w = o.w * o.sx, h = o.h * o.sy;
    const e = C(o, 'enka');
    if (e > 0.05) {
      const W = w + 70;
      c.fillStyle = '#fffdf5';
      for (let i = 0; i < 16; i++) {
        const x = hash(i) * W - W / 2 + Math.sin(t * 1.2 + i) * 7, y = -h - 60 + ((t * (22 + hash(i + 40) * 14) + i * 31) % (h + 66));
        c.globalAlpha = e; el(c, x, y, 2.6, 2.6); c.fill();
      }
    }
    const p = C(o, 'party');
    if (p > 0.05) {
      const W = w + 80;
      for (let i = 0; i < 18; i++) {
        const x = hash(i + 7) * W - W / 2 + Math.sin(t * 2 + i) * 6, y = -h - 64 + ((t * (44 + hash(i) * 26) + i * 29) % (h + 72));
        c.save(); c.globalAlpha = p; c.translate(x, y); c.rotate(t * 3 + i); c.fillStyle = CONF[i % 5]; c.fillRect(-4, -2.5, 8, 5); c.restore();
      }
    }
    const f = C(o, 'fur');
    if (f > 0.05) {
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.45 + i / 9) % 1, a = i * 2.4 + t * 1.8, r = Math.max(w, h) * (0.35 + k * 0.6);
        c.globalAlpha = f * (1 - k);
        const x = Math.cos(a) * r, y = -h / 2 + Math.sin(a) * r * 0.8;
        el(c, x, y, 6, 5.5); ink(c, o.hair || '#6b4a36', 2);
        for (let q = 0; q < 5; q++) line(c, [[x, y], [x + Math.cos(q * 1.26 + a) * 10, y + Math.sin(q * 1.26 + a) * 10]], o.hair || '#6b4a36', 1.6);
      }
    }
    const g = C(o, 'rent');
    if (g > 0.05) {
      for (let i = -1; i <= 1; i += 2) {
        const x = i * (w * 0.5 + 22), y = -h * 0.72 + Math.sin(t * 2.2 + i) * 7, s = Math.sin(t * 6 + i) * 4;
        c.globalAlpha = g;
        c.beginPath(); c.moveTo(x + s, y - 25); c.quadraticCurveTo(x + 15, y - 4, x + 10, y + 5); c.quadraticCurveTo(x, y + 14, x - 10, y + 5); c.quadraticCurveTo(x - 13, y - 5, x + s, y - 25); c.closePath();
        ink(c, '#7db4d6', 2.5); el(c, x, y + 3, 4.5, 5); ink(c, '#f2fbff', 0);
      }
      const ty = -h - 17 - (o.lv && o.lv.hat ? 10 + 19 * o.lv.hat : 0) + Math.sin(t * 2) * 3; // ぼうしの 上に 出す
      c.globalAlpha = g; c.font = '800 16px ' + MIN; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.strokeText('や〜ち〜ん〜', 0, ty); c.fillStyle = '#3f5673'; c.fillText('や〜ち〜ん〜', 0, ty);
    }
    const m = C(o, 'model');
    if (m > 0.4) {
      for (let i = 0; i < 4; i++) {
        const q = t * 1.6 + i * 0.27, n = Math.floor(q), k = q - n;
        if (k > 0.24) continue;
        const x = (hash(n * 5 + i) - 0.5) * (w + 70), y = -hash(n * 9 + i) * (h + 20), s = 19 * (1 - k * 3);
        c.globalAlpha = 1; c.beginPath();
        for (let a = 0; a < 8; a++) { const r = a % 2 ? s * 0.28 : s; c.lineTo(x + Math.cos(a * TAU / 8) * r, y + Math.sin(a * TAU / 8) * r); }
        c.closePath(); ink(c, '#fffdf0', 1.6);
      }
    }
    const b = C(o, 'scrub');
    if (b > 0.05) {
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.5 + i / 9) % 1;
        c.globalAlpha = b * (1 - k);
        el(c, (hash(i + 3) - 0.5) * (w + 30) + Math.sin(t * 3 + i) * 5, 2 - k * (h + 30), 4 + hash(i) * 6, 4 + hash(i) * 6); ink(c, 'rgba(232,247,250,.85)', 1.8);
      }
    }
    const n = C(o, 'choir');
    if (n > 0.05) {
      c.font = '800 20px ' + GOT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.55 + i / 4) % 1, x = (i % 2 ? -1 : 1) * (w * 0.45 + 12) + Math.sin(t * 3 + i) * 6, y = -h * 0.4 - k * (h * 0.5 + 40), s = i % 2 ? '♪' : '♫';
        c.globalAlpha = n * (1 - k); c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.strokeText(s, x, y); c.fillStyle = CONF[i % 3]; c.fillText(s, x, y);
      }
    }
    c.globalAlpha = 1;
  }

  /* いぬっぽい耳としっぽ・サングラス（家具といっしょに回る） */
  function dog(c, o, t, w, h) {
    const a = C(o, 'dog');
    if (a < 0.05) return;
    const col = o.hair || '#8a5f42', s = a * Math.max(0.75, Math.min(1.3, w / 80));
    for (let i = -1; i <= 1; i += 2) {
      c.save(); c.translate(i * w * 0.33, -h + 5); c.scale(i * s, s); c.rotate(Math.sin(t * 5 + o.seed) * 0.12);
      c.beginPath(); c.moveTo(-9, 2); c.quadraticCurveTo(-3, -16, 12, -11); c.quadraticCurveTo(27, 4, 17, 21); c.quadraticCurveTo(8, 15, 5, 3); c.closePath(); ink(c, col, 2.5);
      c.restore();
    }
    const wag = Math.sin(t * 15) * 11 * a, x = w * 0.47, y = -h * 0.24;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 17 * s, y, x + 15 * s + wag, y - 25 * s);
    c.lineCap = 'round'; c.strokeStyle = K; c.lineWidth = 13 * s; c.stroke(); c.strokeStyle = col; c.lineWidth = 8 * s; c.stroke();
  }
  function shades(c, o, fx, fy, b) {
    const a = C(o, 'break');
    if (a < 0.05) return;
    c.save(); c.translate(fx, fy); c.scale(a, a);
    line(c, [[-b * 2.3, -b * 0.7], [b * 2.3, -b * 0.7]], K, 4);
    rr(c, -b * 2.1, -b * 0.7, b * 1.9, b * 1.4, 4); ink(c, '#2a2f3d', 2.5);
    rr(c, b * 0.2, -b * 0.7, b * 1.9, b * 1.4, 4); ink(c, '#2a2f3d', 2.5);
    line(c, [[-b * 1.7, -b * 0.25], [-b * 1.1, -b * 0.25]], '#f7efd9', 2); line(c, [[b * 0.6, -b * 0.25], [b * 1.2, -b * 0.25]], '#f7efd9', 2);
    c.restore();
  }

  /* コマンド待ちの小窓（部屋の座標で描く） */
  function cmd(c, o, t) {
    const a = C(o, 'cmd');
    if (a < 0.3) return;
    const W = 112, H = 70, x = Math.max(4, Math.min(396 - W, o.cx < 200 ? o.cx + o.hw + 8 : o.cx - o.hw - W - 8)), y = Math.max(104, o.id === 'land' ? o.cy : o.cy - o.hh * 0.5 - H / 2); // 大家さんの 顔の 左は 吹き出しの 場所なので、下げる
    const at = [0, 1, 2, 0][Math.floor(t * 0.9 + o.seed) % 4];
    c.globalAlpha = a;
    c.fillStyle = K; c.fillRect(x, y, W, H);
    c.strokeStyle = '#f7efd9'; c.lineWidth = 2.5; c.strokeRect(x + 4, y + 4, W - 8, H - 8);
    c.font = '700 13px ' + GOT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#f7efd9';
    ['ねる', 'あとでやる', 'ふつうのフリ'].forEach(function (s, i) {
      c.fillText(s, x + 21, y + 18 + i * 17, W - 28);
      if (i === at) { c.beginPath(); c.moveTo(x + 10, y + 13 + i * 17); c.lineTo(x + 17, y + 17.5 + i * 17); c.lineTo(x + 10, y + 22 + i * 17); c.closePath(); c.fill(); }
    });
    c.globalAlpha = 1;
  }

  /* ひとりディスコ：部屋ぜんたいに光の玉 */
  function disco(c, t, a, R) {
    if (a < 0.03) return;
    for (let i = 0; i < 22; i++) {
      const x = R.x0 + ((hash(i) + t * (0.03 + hash(i + 60) * 0.04)) % 1) * (R.x1 - R.x0), y = 110 + hash(i + 20) * 540 + Math.sin(t * 0.9 + i) * 26;
      c.fillStyle = 'hsla(' + Math.round((i * 67 + t * 60) % 360) + ',90%,66%,' + (0.42 * a).toFixed(3) + ')';
      el(c, x, y, 15, y > 452 ? 8 : 13); c.fill();
    }
    const y = -40 + 154 * a;
    const X = 285; // でんきゅうと はしらどけいの まんなか
    line(c, [[X, R.y0], [X, y - 20]], K, 2.5);
    c.save(); c.beginPath(); c.arc(X, y, 21, 0, TAU); c.fillStyle = '#c9d3da'; c.fill(); c.save(); c.clip();
    for (let r = 0; r < 6; r++) for (let q = 0; q < 7; q++) {
      const k = hash(r * 7 + ((q + Math.floor(t * 5)) % 7));
      c.fillStyle = k > 0.72 ? '#fffdf0' : k > 0.4 ? '#9fb2c0' : '#e7a6b4';
      c.fillRect(X - 21 + q * 6, y - 21 + r * 7, 5, 6);
    }
    c.restore(); c.beginPath(); c.arc(X, y, 21, 0, TAU); c.strokeStyle = K; c.lineWidth = 3; c.stroke(); c.restore();
  }

  function fit(c, text, weight, size, fam, max) {
    let s = size;
    do { c.font = weight + ' ' + s + 'px ' + fam; if (c.measureText(text).width <= max) break; s -= 1; } while (s > 10);
    return s;
  }

  /* 合体・昇進の札 */
  function banner(c, b) {
    const end = (b.dur || 1.9) - 0.25;
    const k = b.t, s = k < 0.16 ? 1.7 - k / 0.16 * 0.7 : 1, a = k > end ? Math.max(0, 1 - (k - end) / 0.25) : Math.min(1, k / 0.08);
    c.save(); c.globalAlpha = a; c.translate(200, b.y || 322); c.rotate(-0.045); c.scale(s, s);
    // 上の札や 下の文が 本体から はみ出さないように、いちばん 長い文に あわせる
    c.font = '700 14px ' + GOT;
    const need = Math.max(c.measureText(b.top).width + 26, b.sub ? c.measureText(b.sub).width + 28 : 0);
    fit(c, b.text, '800', 34, MIN, 320);
    const w = Math.min(368, Math.max(150, need, c.measureText(b.text).width + 44));
    if (b.sub) {
      c.save();
      c.fillStyle = '#fffaf0'; c.fillRect(-w / 2, 28, w, 32); c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(-w / 2, 28, w, 32);
      c.font = '700 14px ' + GOT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = K; c.fillText(b.sub, 0, 45, w - 14);
      c.restore();
    }
    if (!b.sub) { c.fillStyle = K; c.fillRect(-w / 2 + 4, -26, w, 60); }
    c.fillStyle = b.col || '#c93a1e'; c.fillRect(-w / 2, -30, w, 60); c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(-w / 2, -30, w, 60);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f7efd9'; c.fillText(b.text, 0, 2);
    c.font = '700 14px ' + GOT;
    const tw = c.measureText(b.top).width + 20;
    c.fillStyle = '#ffe2a0'; c.fillRect(-w / 2 - 6, -46, tw, 24); c.lineWidth = 2.5; c.strokeRect(-w / 2 - 6, -46, tw, 24);
    c.fillStyle = K; c.fillText(b.top, -w / 2 - 6 + tw / 2, -33.5);
    c.restore();
  }

  /* 見回りのあとの「家賃の お知らせ」。s = {t, old, now, why} */
  const SLIP = 3.9, RENT0 = 18000;
  function yen(n) { return (Math.round(n) || 0).toLocaleString().replace('-', '−') + '円'; } // マイナスの 記号を、目標の「−18,000円」と そろえる
  /* figure(c)：紙の うしろから のぞく 大家さんを 描く関数。原点は 足もとの中心 */
  function slip(c, s, figure) {
    const k = s.t, W = 268, H = 196, down = s.now < s.old;
    const inn = 1 - Math.pow(1 - Math.min(1, k / 0.4), 3), out = Math.max(0, (k - (SLIP - 0.35)) / 0.35);
    const part = function (a, b) { return Math.max(0, Math.min(1, (k - a) / (b - a))); };
    c.save();
    // うしろの 大家さんの ぼうしが 上の 札に かくれない 高さ
    c.translate(200, 296 - (1 - inn) * 600 - out * out * 600);
    c.rotate(-0.025 + (1 - inn) * 0.12);
    if (figure) { c.save(); c.translate(0, -H / 2 + 50); figure(c); c.restore(); }
    c.fillStyle = K; c.fillRect(-W / 2 + 4, -H / 2 + 5, W, H);
    c.fillStyle = '#fffaf0'; c.fillRect(-W / 2, -H / 2, W, H); c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(-W / 2, -H / 2, W, H);
    c.fillStyle = '#3f7a66'; c.fillRect(-W / 2 + 1.5, -H / 2 + 1.5, W - 3, 34);
    if (figure) [-46, 46].forEach(function (x) { el(c, x, -H / 2 - 1, 9, 6.5); ink(c, '#ecb98f', 2.5); }); // 紙を もつ 手
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fffaf0'; c.font = '800 19px ' + MIN; c.fillText('家賃の お知らせ', 0, -H / 2 + 19);
    // 前の家賃に 線をひいて、新しい家賃まで 数字が うごく
    c.fillStyle = '#6b5646'; c.font = '700 17px ' + GOT; c.fillText(yen(s.old), 0, -45);
    const w0 = c.measureText(yen(s.old)).width / 2 + 5, cut = part(0.45, 0.65);
    if (cut > 0) line(c, [[-w0, -44], [-w0 + w0 * 2 * cut, -46]], '#c93a1e', 3);
    const roll = part(0.7, 1.4), text = yen(s.old + (s.now - s.old) * roll);
    c.fillStyle = down ? '#c93a1e' : '#3f5673'; fit(c, text, '800', 38, GOT, W - 40); c.fillText(text, 0, -13);
    c.fillStyle = K; fit(c, s.why, '700', 14, GOT, W - 24); c.fillText(s.why, 0, 21);
    // 0円までの 道のり
    const cur = (s.old + (s.now - s.old) * roll) / RENT0, below = s.old <= 0 && s.now <= 0; // 0円の つぎは 「大家さん 交代」まで
    const done = Math.max(0, Math.min(1, below ? -cur : 1 - cur)), bw = W - 44;
    c.fillStyle = '#ecdfbd'; c.fillRect(-bw / 2, 43, bw, 12);
    c.fillStyle = '#e0a93f'; c.fillRect(-bw / 2, 43, bw * done, 12);
    c.strokeStyle = K; c.lineWidth = 2.5; c.strokeRect(-bw / 2, 43, bw, 12);
    const goal = s.now > 0 ? '0円まで あと ' + yen(s.now) : !below ? 'ついに 0円です' : s.now > -RENT0 ? '大家さん交代まで ' + yen(s.now + RENT0) : '大家さん 交代です';
    c.fillStyle = K; fit(c, goal, '700', 14, GOT, 186); c.textAlign = 'left';
    c.fillText(goal, -bw / 2, 75);
    // はんこ
    if (k > 1.6) {
      const z = 1 + (1 - part(1.6, 1.72)) * 1.1;
      c.save(); c.translate(W / 2 - 33, 70); c.rotate(0.2); c.scale(z, z); c.globalAlpha = 0.9;
      c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fillStyle = '#fffaf0'; c.fill(); c.strokeStyle = '#c93a1e'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#c93a1e'; c.textAlign = 'center'; c.font = '800 16px ' + MIN; c.fillText('大家', 0, 1);
      c.restore();
    }
    c.restore();
  }

  /* 魔法陣の かざり。階級が 上がるほど 立派になる（効果は おなじ） */
  function deco(c, r, rank, t) {
    const gold = '#ffd35c';
    c.save();
    c.lineJoin = 'round';
    const n = rank < 1 ? 0 : rank < 2 ? 2 : 3;
    c.save(); c.globalAlpha = 0.6;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      for (let a = 0; a < 4; a++) { const q = a * TAU / 4 + i * TAU / 4 / n; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
      c.closePath(); c.strokeStyle = gold; c.lineWidth = 1.8; c.stroke();
    }
    c.restore();
    if (rank >= 3) { // そとがわの 玉かざり
      for (let i = 0; i < 18; i++) {
        const a = i * TAU / 18 - t * 0.5;
        el(c, Math.cos(a) * (r + 30), Math.sin(a) * (r + 30), i % 3 ? 2.2 : 4, i % 3 ? 2.2 : 4); c.fillStyle = i % 3 ? '#fff0c4' : gold; c.fill();
      }
    }
    if (rank >= 4) { // 後光
      c.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24 + t * 0.3, z = i % 2 ? 7 : 13;
        c.moveTo(Math.cos(a) * (r + 37), Math.sin(a) * (r + 37)); c.lineTo(Math.cos(a) * (r + 37 + z), Math.sin(a) * (r + 37 + z));
      }
      c.strokeStyle = gold; c.lineWidth = 2.6; c.lineCap = 'round'; c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6;
      el(c, Math.cos(a) * r, Math.sin(a) * r, 5, 5); c.fillStyle = '#fff0c4'; c.fill(); c.strokeStyle = '#d23c1c'; c.lineWidth = 2.4; c.stroke();
    }
    c.restore();
  }
  /* 詠唱中に、まわりの 光が まんなかへ 集まる */
  function gather(c, r, t, k) {
    const g = c.createRadialGradient(0, 0, 2, 0, 0, r);
    g.addColorStop(0, 'rgba(255,226,140,' + (0.5 * k).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.fillStyle = '#ffe9a8';
    for (let i = 0; i < 16; i++) {
      const p = (t * 1.25 + hash(i)) % 1, a = i * 2.4 + t * 0.9, d = (1 - p * p) * r * 1.75;
      c.globalAlpha = p * 0.9;
      el(c, Math.cos(a) * d, Math.sin(a) * d, 1.6 + hash(i + 9) * 1.8, 1.6 + hash(i + 9) * 1.8); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* 詠唱のあとの、しずかな 間（ま） */
  function twinkle(c, k) {
    const s = 9 * Math.sin(Math.min(1, k) * Math.PI);
    if (s < 0.5) return;
    c.beginPath();
    for (let a = 0; a < 8; a++) { const r = a % 2 ? s * 0.28 : s; c.lineTo(Math.cos(a * TAU / 8) * r, Math.sin(a * TAU / 8) * r); }
    c.closePath(); ink(c, '#fffdf0', 1.6);
  }

  /* 物件チラシ。いまの部屋を不動産屋さんの広告にする */
  function flyer(d) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), W = 720, H = 1100;
    cv.width = W; cv.height = H;
    c.fillStyle = '#f7efd9'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c93a1e'; c.fillRect(0, 0, W, 96);
    c.textBaseline = 'middle'; c.fillStyle = '#f7efd9'; c.textAlign = 'left';
    c.font = '800 54px ' + MIN; c.fillText('入居者 募集中', 28, 51);
    c.save(); c.translate(616, 78); c.rotate(0.12); el(c, 0, 0, 76, 58); ink(c, '#ffd35c', 4);
    c.fillStyle = K; c.textAlign = 'center'; c.font = '800 27px ' + GOT; c.fillText('魔法', 0, -14); c.fillText('つき！', 0, 17); c.restore();
    // 写真
    c.fillStyle = K; c.fillRect(24, 120, 464, 669);
    d.scene(c, 28, 124, 456, 661);
    if (d.stamp) { // 達成の記念の はんこ。まどと テレビの あいだの 壁に おす
      c.save(); c.translate(160, 386); c.rotate(-0.2);
      el(c, 0, 0, 58, 58); c.fillStyle = 'rgba(255,250,240,.92)'; c.fill(); c.strokeStyle = '#c93a1e'; c.lineWidth = 6; c.stroke();
      el(c, 0, 0, 49, 49); c.lineWidth = 2; c.stroke();
      c.fillStyle = '#c93a1e'; c.textAlign = 'center'; c.font = '800 32px ' + MIN;
      c.fillText(d.stamp[0], 0, -17); c.fillText(d.stamp[1], 0, 19);
      c.restore();
    }
    // 右がわ
    const X = 508, M = 188;
    c.textAlign = 'left'; c.fillStyle = K; c.font = '700 22px ' + GOT; c.fillText('家賃', X, 172);
    c.fillStyle = '#c93a1e'; fit(c, d.rent, '800', 46, GOT, M); c.fillText(d.rent, X, 212);
    c.fillStyle = K; c.fillRect(X, 244, M, 3);
    d.facts.forEach(function (f, i) {
      const y = 274 + i * 74;
      c.fillStyle = '#6b5646'; c.font = '700 19px ' + GOT; c.fillText(f[0], X, y);
      c.fillStyle = K; fit(c, f[1], '700', 28, GOT, M); c.fillText(f[1], X, y + 30);
    });
    // 下
    c.fillStyle = K; fit(c, d.name, '800', 44, MIN, W - 56); c.fillText(d.name, 28, 832);
    c.fillStyle = '#ecdfbd'; c.fillRect(24, 868, W - 48, 172);
    c.fillStyle = '#c93a1e'; c.font = '800 23px ' + GOT; c.fillText('設備', 44, 898);
    c.fillStyle = K;
    d.equip.forEach(function (s, i) { fit(c, '・' + s, '700', 25, GOT, 560); c.fillText('・' + s, 112, 898 + i * 35); });
    c.fillStyle = '#c93a1e'; c.font = '800 23px ' + GOT; c.fillText('備考', 44, 1010);
    c.fillStyle = K; fit(c, d.remark, '700', 25, GOT, 550); c.fillText(d.remark, 120, 1010);
    c.fillStyle = '#6b5646'; c.font = '700 21px ' + GOT; c.fillText('四畳半しょぼ魔法陣', 28, 1070);
    c.textAlign = 'right'; fit(c, '担当：' + d.rank, '700', 21, GOT, 400); c.fillText('担当：' + d.rank, W - 28, 1070);
    return cv.toDataURL('image/jpeg', 0.9);
  }

  return { back: back, front: front, dog: dog, shades: shades, cmd: cmd, disco: disco, banner: banner, flyer: flyer, slip: slip, yen: yen, SLIP: SLIP, RENT0: RENT0, deco: deco, gather: gather, twinkle: twinkle };
})();
