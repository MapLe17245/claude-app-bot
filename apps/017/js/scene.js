// 背景と空気中のふわふわ。下端が水面になるように描き、下半分は反転して使い回す
window.Scene = (function () {
  'use strict';
  const TAU = Math.PI * 2;
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function grad(c, h, stops) {
    const g = c.createLinearGradient(0, 0, 0, h);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function circle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function cloud(c, x, y, s, col) { circle(c, x, y, 16 * s, col); circle(c, x + 18 * s, y - 7 * s, 20 * s, col); circle(c, x + 40 * s, y, 15 * s, col); c.fillRect(x, y, 40 * s, 15 * s); }

  const BG = [
    // water は水の中に映る側。虹・雲・窓を薄くして、下の自分を目立たせる
    function city(c, w, h, water) {
      c.fillStyle = grad(c, h, [[0, '#6db7e0'], [0.65, '#cfeaf0'], [1, '#ffe7c2']]); c.fillRect(0, 0, w, h);
      ['#f28b82', '#fbc26b', '#fdf29a', '#a5dba0', '#8fc4ee', '#b9a4e0'].forEach(function (col, i) {
        c.strokeStyle = col; c.globalAlpha = water ? 0.16 : 0.55; c.lineWidth = 7; c.beginPath(); c.arc(w * 0.62, h * 1.02, h * 0.74 - i * 7, Math.PI, TAU); c.stroke();
      });
      c.globalAlpha = 1;
      if (!water) { cloud(c, w * 0.8, h * 0.44, 1, 'rgba(255,255,255,.85)'); cloud(c, w * 0.66, h * 0.25, 0.8, 'rgba(255,255,255,.75)'); }
      const r = rng(77);
      for (let L = 0; L < 2; L++) {
        let x = -10;
        while (x < w) {
          const bw = 34 + r() * 40, bh = h * (L ? 0.14 : 0.26) + r() * h * 0.17;
          c.fillStyle = L ? '#6f8fae' : '#a9c3d4'; c.fillRect(x, h - bh, bw, bh);
          c.fillStyle = L ? (water ? '#a9b6b4' : '#ffe9a8') : (water ? '#b5cbd9' : '#c5d9e4');
          for (let yy = h - bh + 9; yy < h - 16; yy += 15) for (let xx = x + 7; xx < x + bw - 9; xx += 13) if (r() > 0.45) c.fillRect(xx, yy, 6, 7);
          x += bw + 3;
        }
      }
      c.fillStyle = '#5d6675'; c.fillRect(0, h - 11, w, 11); c.fillStyle = '#8b94a0'; c.fillRect(0, h - 11, w, 3);
    },
    function park(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#9adbe0'], [0.7, '#eef7d2'], [1, '#fdf0b8']]); c.fillRect(0, 0, w, h);
      circle(c, w * 0.2, h * 0.3, 46, 'rgba(255,255,255,.4)'); circle(c, w * 0.2, h * 0.3, 31, '#fff6cf');
      c.fillStyle = '#a4d08d'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.7); c.quadraticCurveTo(w * 0.3, h * 0.52, w * 0.6, h * 0.72); c.quadraticCurveTo(w * 0.85, h * 0.6, w, h * 0.68); c.lineTo(w, h); c.fill();
      const r = rng(31);
      for (let i = 0; i < 7; i++) {
        const x = (i + 0.2 + r() * 0.6) * w / 7, y = h * (0.77 + r() * 0.08), s = 17 + r() * 13;
        c.fillStyle = '#80604a'; c.fillRect(x - 3, y, 6, h - y);
        const col = i % 2 ? '#fbdce8' : '#a3d3a2'; // うすい色にして、緑とピンクの靴がまぎれないようにする
        circle(c, x, y - s * 0.5, s, col); circle(c, x - s * 0.7, y, s * 0.72, col); circle(c, x + s * 0.7, y, s * 0.72, col);
      }
      c.fillStyle = '#62a552'; c.fillRect(0, h - 21, w, 21);
      c.strokeStyle = '#3f8447'; c.lineWidth = 2; c.beginPath();
      for (let x = 2; x < w; x += 9) { const g = 7 + r() * 8; c.moveTo(x, h - 12); c.lineTo(x + r() * 6 - 3, h - 15 - g); }
      c.stroke();
      // 池のふちの石。緑の靴が草と重ならないように、足もとは石の色にする
      c.fillStyle = '#cbbda2'; c.fillRect(0, h - 14, w, 14); c.fillStyle = '#ece2ca'; c.fillRect(0, h - 14, w, 3);
      c.fillStyle = 'rgba(90,75,55,.35)'; for (let x = 24; x < w; x += 47) c.fillRect(x, h - 11, 2, 11);
    },
    function rink(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#27335f'], [0.6, '#5d72a8'], [1, '#c3d6ee']]); c.fillRect(0, 0, w, h);
      c.fillStyle = '#1f2850'; c.beginPath(); c.moveTo(0, h);
      const n = 6;
      for (let i = 0; i < n; i++) { const x = i * w / n, m = w / n; c.lineTo(x, h * 0.62); c.lineTo(x + m / 2, h * 0.62 - 22 - (i % 3) * 9); c.lineTo(x + m, h * 0.62); }
      c.lineTo(w, h); c.fill();
      const r = rng(9);
      c.fillStyle = '#ffd98a';
      for (let i = 0; i < 26; i++) c.fillRect(r() * w, h * (0.65 + r() * 0.14), 7, 8);
      for (let k = 0; k < 2; k++) {
        const y0 = h * (0.2 + k * 0.17);
        c.strokeStyle = '#141b3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(w / 2, y0 + 48, w, y0); c.stroke();
        for (let i = 1; i < 11; i++) { const t = i / 11, y = y0 + 96 * t * (1 - t); circle(c, w * t, y + 5, 10, 'rgba(255,240,180,.22)'); circle(c, w * t, y + 5, 4.5, ['#ffcf5a', '#ff8d7a', '#8fe0d0'][i % 3]); }
      }
      c.fillStyle = '#f3f7fb'; c.fillRect(0, h * 0.84, w, h * 0.16);
      c.fillStyle = '#ef5b4c'; c.fillRect(0, h * 0.84, w, 6);
      c.fillStyle = '#3f77b5'; c.fillRect(0, h - 12, w, 5);
      c.fillStyle = 'rgba(60,90,140,.2)'; for (let x = 40; x < w; x += 78) c.fillRect(x, h * 0.84 + 6, 2.5, h);
    },
    function hall(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#6b4024'], [0.2, '#c08a52'], [1, '#e6bd80']]); c.fillRect(0, 0, w, h);
      const n = 4, pw = w / n, top = h * 0.24, bot = h * 0.88;
      for (let i = 0; i < n; i++) {
        const x = i * pw + 5, ww = pw - 10;
        c.fillStyle = grad(c, bot, [[0, '#fff8e2'], [1, '#ffeab6']]); c.fillRect(x, top, ww, bot - top);
        c.strokeStyle = '#7a4c2a'; c.lineWidth = 2.5; c.beginPath();
        for (let k = 1; k < 3; k++) { c.moveTo(x + ww * k / 3, top); c.lineTo(x + ww * k / 3, bot); }
        for (let k = 1; k < 6; k++) { c.moveTo(x, top + (bot - top) * k / 6); c.lineTo(x + ww, top + (bot - top) * k / 6); }
        c.stroke(); c.lineWidth = 6; c.strokeRect(x, top, ww, bot - top);
      }
      c.fillStyle = '#56301a'; c.fillRect(0, top - 15, w, 12); c.fillRect(0, h * 0.9, w, h * 0.1);
      [0.17, 0.83].forEach(function (k) {
        circle(c, w * k, top + 22, 48, 'rgba(255,214,120,.28)');
        c.fillStyle = '#b5352b'; c.beginPath(); c.ellipse(w * k, top + 22, 19, 25, 0, 0, TAU); c.fill(); // オレンジの手袋と見まちがえない色
        c.fillStyle = '#3b2418'; c.fillRect(w * k - 10, top - 6, 20, 6); c.fillRect(w * k - 10, top + 44, 20, 6);
      });
    },
    function lake(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#0d1440'], [0.6, '#2c3c7e'], [1, '#7a78ad']]); c.fillRect(0, 0, w, h);
      const r = rng(512);
      for (let i = 0; i < 75; i++) circle(c, r() * w, r() * h * 0.7, 0.5 + r() * 1.4, 'rgba(255,255,240,' + (0.4 + r() * 0.6) + ')');
      circle(c, w * 0.25, h * 0.36, 72, 'rgba(255,240,180,.12)'); circle(c, w * 0.25, h * 0.36, 43, '#fff1b8');
      circle(c, w * 0.22, h * 0.34, 8, 'rgba(215,190,120,.5)'); circle(c, w * 0.29, h * 0.39, 11, 'rgba(215,190,120,.4)');
      c.fillStyle = '#26305f'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.72); c.lineTo(w * 0.22, h * 0.57); c.lineTo(w * 0.4, h * 0.72); c.lineTo(w * 0.68, h * 0.5); c.lineTo(w, h * 0.74); c.lineTo(w, h); c.fill();
      c.fillStyle = '#111a3c';
      for (let x = -6; x < w + 10; x += 21) { const t = h * (0.13 + r() * 0.13); for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, h - t + k * t * 0.22); c.lineTo(x - 9 - k * 4, h - t + t * (0.42 + k * 0.29)); c.lineTo(x + 9 + k * 4, h - t + t * (0.42 + k * 0.29)); c.fill(); } }
      c.fillRect(0, h - 9, w, 9);
    },
    function noodle(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#5e3a2a'], [0.35, '#c7a683'], [1, '#f3e3c6']]); c.fillRect(0, 0, w, h); // 壁は、オレンジの手袋が浮き上がる木の色
      c.fillStyle = 'rgba(110,55,22,.22)'; for (let x = 0; x < w; x += 34) c.fillRect(x, 0, 2.5, h);
      // 品書き
      const menu = ['しお', 'みそ', '大盛', 'ぎょうざ', 'めんま'], mw = w / menu.length;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 15px "Yu Gothic UI",Meiryo,sans-serif';
      menu.forEach(function (m, i) {
        const x = mw * (i + 0.5), y = h * 0.36 + (i % 2) * 8;
        c.fillStyle = '#fff6dd'; c.fillRect(x - 13, y, 26, 82); c.fillStyle = '#c9372c'; c.fillRect(x - 13, y, 26, 5);
        c.fillStyle = '#4a2413'; for (let k = 0; k < m.length; k++) c.fillText(m[k], x, y + 17 + k * 17);
      });
      // のれん
      c.fillStyle = '#4a2413'; c.fillRect(0, h * 0.19, w, 6);
      for (let i = 0; i < 6; i++) { const x = i * w / 6; c.fillStyle = i % 2 ? '#27375c' : '#31446e'; c.beginPath(); c.moveTo(x + 2, h * 0.19 + 6); c.lineTo(x + w / 6 - 2, h * 0.19 + 6); c.lineTo(x + w / 6 - 4, h * 0.31); c.quadraticCurveTo(x + w / 12, h * 0.33, x + 4, h * 0.31); c.fill(); }
      // 棚と重ねたどんぶり
      c.fillStyle = '#6b3a1e'; c.fillRect(0, h * 0.8, w, 8);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 2 + i % 2; k++) {
        const x = w * (0.1 + i * 0.2), y = h * 0.8 - 5 - k * 12;
        c.fillStyle = k % 2 ? '#fff6dd' : '#3f77b5'; c.beginPath(); c.moveTo(x - 23, y - 9); c.lineTo(x + 23, y - 9); c.quadraticCurveTo(x + 18, y + 5, x, y + 5); c.quadraticCurveTo(x - 18, y + 5, x - 23, y - 9); c.fill();
      }
      // どんぶりのふち
      c.fillStyle = '#c9372c'; c.fillRect(0, h - 26, w, 26); c.fillStyle = '#ffe9b8'; c.fillRect(0, h - 26, w, 4);
      c.fillStyle = '#ffd23f'; for (let x = 12; x < w; x += 30) { c.beginPath(); c.moveTo(x - 8, h - 11); c.lineTo(x, h - 18); c.lineTo(x + 8, h - 11); c.lineTo(x, h - 4); c.fill(); }
    },
    function audit(c, w, h) {
      c.fillStyle = grad(c, h, [[0, '#1b2147'], [0.6, '#47538c'], [1, '#aab4da']]); c.fillRect(0, 0, w, h);
      [0.2, 0.5, 0.8].forEach(function (k) { c.fillStyle = 'rgba(255,246,200,.13)'; c.beginPath(); c.moveTo(w * k - 12, 0); c.lineTo(w * k + 12, 0); c.lineTo(w * k + 78, h); c.lineTo(w * k - 78, h); c.fill(); });
      // 書類だな
      const r = rng(204), cols = ['#c9566a', '#4f8fc0', '#d9a94a', '#5fa48a', '#8c7ac0'];
      for (let y = h * 0.42; y < h * 0.86; y += 40) {
        for (let x = 6; x < w - 6;) { const bw = 7 + r() * 8, bh = 22 + r() * 10; c.globalAlpha = 0.4; c.fillStyle = cols[Math.floor(r() * 5)]; c.fillRect(x, y + 34 - bh, bw, bh); x += bw + 2; }
        c.globalAlpha = 1; c.fillStyle = '#20284f'; c.fillRect(0, y + 34, w, 6);
      }
      // 柱
      [0.06, 0.94].forEach(function (k) { c.fillStyle = '#d5daf0'; c.fillRect(w * k - 19, h * 0.16, 38, h); c.fillStyle = 'rgba(60,70,130,.22)'; for (let q = -11; q < 16; q += 9) c.fillRect(w * k + q, h * 0.16, 3, h); c.fillStyle = '#eef0fb'; c.fillRect(w * k - 27, h * 0.16 - 12, 54, 14); });
      // 見はる目のしるし
      const ex = w * 0.5, ey = h * 0.27; c.globalAlpha = 0.5; // 高く上げた手のうしろに来るので、うすくする
      c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(ex - 62, ey); c.quadraticCurveTo(ex, ey - 56, ex + 62, ey); c.quadraticCurveTo(ex, ey + 56, ex - 62, ey); c.fill();
      circle(c, ex, ey, 21, '#fff'); circle(c, ex, ey, 13, '#2b2440'); c.globalAlpha = 1;
      c.fillStyle = '#20284f'; c.fillRect(0, h - 14, w, 14); c.fillStyle = '#ffd23f'; c.fillRect(0, h - 14, w, 3);
    }
  ];

  // tint をわたすと、水の中に映る側の絵になる（水の色は背景だけにかけて、人物にはかけない）
  function make(i, w, h, dpr, tint) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    BG[i % BG.length](c, w, h, !!tint);
    if (tint) { c.globalAlpha = 1; c.fillStyle = tint; c.fillRect(0, 0, w, h); c.globalAlpha = 0.6; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    if (tint && i > 0) { // 持ち場2からは、深い所（手や顔のうしろ）ほど水の色を濃くして、にぎやかな背景をしずめる
      const deep = function (a) { return tint.replace(/[\d.]+\)$/, a + ')'); };
      c.fillStyle = grad(c, h, [[0, deep(0.6)], [0.5, deep(0.45)], [1, deep(0)]]); c.fillRect(0, 0, w, h);
    }
    return cv;
  }

  // 空気中のつぶ（0〜1の座標で持つ）
  let bits = [], kind = '';
  function setAmb(k) {
    kind = k; bits = [];
    const n = k === 'drop' ? 10 : 22;
    for (let i = 0; i < n; i++) bits.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 0.8, p: Math.random() * TAU });
  }
  function drawAmb(c, w, wy, dt, t) {
    const sp = { drop: 0.55, petal: 0.07, snow: 0.09, dust: 0.015, steam: -0.09, firefly: -0.012 }[kind] || 0.05;
    for (let i = 0; i < bits.length; i++) {
      const b = bits[i];
      b.y += sp * b.s * dt; if (b.y > 1) { b.y = 0; b.x = Math.random(); } if (b.y < 0) b.y = 1;
      const x = (b.x + (kind === 'drop' ? 0 : Math.sin(t * 0.7 + b.p) * 0.035)) * w, d = (1 - b.y) * wy;
      for (let m = 0; m < 2; m++) {
        const y = m ? wy + d : wy - d;
        if (kind === 'drop') { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x, y + 5); c.stroke(); }
        else if (kind === 'petal') { c.fillStyle = 'rgba(255,190,215,.85)'; c.beginPath(); c.ellipse(x, y, 4.5 * b.s, 2.6 * b.s, t + b.p, 0, TAU); c.fill(); }
        else if (kind === 'snow') circle(c, x, y, 2.6 * b.s, 'rgba(255,255,255,.8)');
        else if (kind === 'steam') { if (m) circle(c, x, y, 6 * b.s, 'rgba(255,214,110,.3)'); else circle(c, x, y, 15 * b.s, 'rgba(255,255,255,.16)'); }
        else if (kind === 'dust') circle(c, x, y, 1.7 * b.s, 'rgba(255,245,200,.7)');
        else { const a = 0.35 + 0.35 * Math.sin(t * 2 + b.p); circle(c, x, y, 7 * b.s, 'rgba(215,255,130,' + a * 0.3 + ')'); circle(c, x, y, 2.2, 'rgba(235,255,160,' + (a + 0.25) + ')'); }
      }
    }
  }
  return { make: make, setAmb: setAmb, drawAmb: drawAmb };
})();
