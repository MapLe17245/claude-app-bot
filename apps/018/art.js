'use strict';
/* 絵はすべてコードで描く */
const INK = '#2a2140';
const FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic","Meiryo",sans-serif';

const Art = {
  el(c, x, y, rx, ry, fill, lw, rot) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
  },
  rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  },
  poly(c, pts, fill, lw) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); }
  },
  line(c, pts, col, lw) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  },
  text(c, s, x, y, size, col, align, outline) {
    c.font = '900 ' + size + 'px ' + FONT;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    if (outline) {
      c.lineWidth = size * 0.28; c.lineJoin = 'round'; c.strokeStyle = outline;
      c.strokeText(s, x, y);
    }
    c.fillStyle = col; c.fillText(s, x, y);
  },
  // 文の本当の幅。空白や「！」の幅は端末の文字でちがうので、文字数からは決められない
  wide(c, s, size) { c.font = '900 ' + size + 'px ' + FONT; return c.measureText(s).width; },

  // mood: 0ふつう 1うれしい 2こまった 3しゃべっている
  face(c, x, y, k, mood, t, col) {
    const ink = col || INK, blink = (t % 3.4) < 0.12;
    if (mood === 1) {
      [-1, 1].forEach(d => {
        c.beginPath(); c.arc(x + d * 10 * k, y + 1, 4 * k, Math.PI, 0);
        c.strokeStyle = ink; c.lineWidth = 2.4 * k; c.lineCap = 'round'; c.stroke();
      });
      c.beginPath(); c.arc(x, y + 7 * k, 5 * k, 0, Math.PI); c.fillStyle = '#d8434e'; c.fill();
    } else if (mood === 2) {
      [-1, 1].forEach(d => {
        this.el(c, x + d * 10 * k, y, 5 * k, 5 * k, '#fff');
        this.el(c, x + d * 10 * k, y, 1.8 * k, 1.8 * k, ink);
      });
      this.line(c, [[x - 6 * k, y + 11 * k], [x - 2 * k, y + 8 * k], [x + 2 * k, y + 11 * k], [x + 6 * k, y + 8 * k]], ink, 2 * k);
    } else {
      [-1, 1].forEach(d => this.el(c, x + d * 10 * k, y, 2.8 * k, blink ? 0.6 : 3.6 * k, ink));
      if (mood === 3) { this.el(c, x, y + 9 * k, 4 * k, 4.8 * k, '#d8434e', 1.8 * k); return; }
      c.beginPath(); c.arc(x, y + 6 * k, 3.4 * k, 0.1, Math.PI - 0.1);
      c.strokeStyle = ink; c.lineWidth = 2 * k; c.lineCap = 'round'; c.stroke();
    }
  },

  // 紙コップ。ang は糸の出る向き
  cup(c, x, y, ang, stripe) {
    c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2);
    this.poly(c, [[-9, 0], [9, 0], [13, 24], [-13, 24]], '#fffaf0', 2.6);
    this.poly(c, [[-10.4, 8], [10.4, 8], [11.7, 15], [-11.7, 15]], stripe);
    this.el(c, 0, 24, 13, 4, '#e8dcc4', 2.4);
    this.el(c, 0, 0, 2.4, 2.4, INK);
    c.restore();
  },

  // ドラッグのお手本の手。x,y は人さし指の先
  hand(c, x, y, k) {
    c.save(); c.translate(x, y); c.rotate(-0.25); c.scale(k, k);
    this.line(c, [[-6, 34], [-15, 26]], INK, 13); // 親指
    this.rr(c, -9, 21, 32, 28, 10); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    this.line(c, [[-4, 36], [-15, 26]], '#fff', 7.5);
    this.rr(c, -7, -2, 13, 36, 6.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillRect(-5.4, 23, 9.8, 14); // 指と手のさかいの線を消す
    this.line(c, [[12, 23], [12, 30]], INK, 2.2);
    c.restore();
  },

  // コップが画面の下に近いとき、顔を持ち上げる高さ
  lift(y, H) { return Math.max(0, y + 50 - (H - 38)); },

  // 自分（いつも下にいる子）
  me(c, x, y, H, side, talk, t, stage, sad, soul) {
    const up = this.lift(y, H), hx = x + side * (26 + up * 0.5), hy = y + 50 - up;
    const shirt = stage === 'next' ? '#fff' : '#ff6b57';
    const foot = hy + 122, col = stage === 'next' ? '#ffb3d0' : '#fff6e0';
    // 高い所へ行くほど、はしごが のびる
    if (foot < H + 6) {
      const wd = y1 => 21 + (y1 - foot) * 0.07;
      for (let q = foot + 24; q < H + 20; q += 25) { const a = [[hx - wd(q), q], [hx + wd(q), q]]; this.line(c, a, INK, 9); this.line(c, a, '#d99a63', 4.4); }
      [-1, 1].forEach(d => { const a = [[hx + d * 21, foot + 4], [hx + d * wd(H + 30), H + 30]]; this.line(c, a, INK, 11); this.line(c, a, '#b9764a', 5.6); });
      this.rr(c, hx - 30, foot, 60, 10, 4); c.fillStyle = '#d99a63'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
    [-1, 1].forEach(d => {
      const a = [[hx + d * 11, hy + 86], [hx + d * 12, foot - 7]];
      this.line(c, a, INK, 14); this.line(c, a, '#ffd9b8', 8.5);
      this.el(c, hx + d * 14, foot - 4, 11, 6, '#fff', 3);
    });
    this.poly(c, [[hx - 23, hy + 68], [hx + 23, hy + 68], [hx + 25, hy + 97], [hx + 3, hy + 97], [hx, hy + 86], [hx - 3, hy + 97], [hx - 25, hy + 97]], '#3f5a9c', 3);
    // 反対の手は、こしに
    const rest = [[hx + side * 20, hy + 36], [hx + side * 35, hy + 54], [hx + side * 22, hy + 68]];
    this.line(c, rest, INK, 13); this.line(c, rest, '#ffd9b8', 7.6);
    this.poly(c, [[hx - 16, hy + 18], [hx + 16, hy + 18], [hx + 26, hy + 36], [hx + 23, hy + 76], [hx - 23, hy + 76], [hx - 26, hy + 36]], shirt, 3);
    this.line(c, [[hx - 20.5, hy + 50], [hx + 20.5, hy + 50]], col, 6);
    this.line(c, [[hx - 19.5, hy + 63], [hx + 19.5, hy + 63]], col, 6);
    // うでは、ひじを外へまげてコップを持つ（まっすぐだと、あごの下からはみ出て見える）
    const arm = [[hx - side * 13, hy + 37], [x - side * 13, hy + 31], [x, y + 21]];
    this.line(c, arm, INK, 14);
    this.line(c, arm, '#ffd9b8', 8.5);
    this.soul(c, soul || 'hito', hx, hy, t, talk, sad, side, stage === 'sea');
    if (stage === 'next') {
      c.beginPath(); c.ellipse(hx, hy - 40 + Math.sin(t * 3) * 2, 17, 5, 0, 0, Math.PI * 2);
      c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.stroke();
    }
  },

  // 自分の顔。来世の姿（人間をふくむ19種）
  soul(c, id, x, y, t, talk, sad, side, wet) {
    let fy = 1, eye = INK, d = 9;
    const w = Math.sin(t * 5);
    if (id === 'daikon') {
      [-0.6, -0.2, 0.2, 0.6].forEach((a, i) => this.el(c, x + a * 28, y - 33 + Math.abs(a) * 10, 6.5, 15, i % 2 ? '#5bb75b' : '#7dd069', 2.6, a + w * 0.08));
      c.beginPath(); c.moveTo(x - 25, y - 16); c.quadraticCurveTo(x, y - 31, x + 25, y - 16);
      c.quadraticCurveTo(x + 27, y + 20, x, y + 36); c.quadraticCurveTo(x - 27, y + 20, x - 25, y - 16); c.closePath();
      c.fillStyle = '#fffdf5'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    } else if (id === 'kingyo') {
      [-1, 1].forEach(q => this.poly(c, [[x + q * 20, y + 2], [x + q * (42 + w * 2), y - 12], [x + q * 37, y + 4], [x + q * (42 - w * 2), y + 17]], '#ffb08a', 2.6));
      this.poly(c, [[x - 12, y - 20], [x - 4 + w * 2, y - 40], [x + 14, y - 20]], '#ffb08a', 2.6);
      this.el(c, x, y, 27, 24, '#ff5f45', 3); this.el(c, x, y + 11, 17, 10, '#fff0dc');
      d = 13;
    } else if (id === 'bane') {
      for (let i = 4; i >= 0; i--) { this.el(c, x, y + 18 + i * (5 + w * 0.7), 21, 6, null, 7); c.lineWidth = 3; c.strokeStyle = '#c9d4e6'; c.stroke(); }
      this.el(c, x, y - 2 - w * 1.5, 26, 21, '#c9d4e6', 3); this.el(c, x - 10, y - 14 - w * 1.5, 7, 3, 'rgba(255,255,255,.8)', 0, -0.4);
      fy = -2 - w * 1.5;
    } else if (id === 'konbu') {
      const p = [];
      for (let i = 0; i <= 8; i++) p.push([x - 20 + Math.sin(i * 1.1 + t * 3) * 4, y - 40 + i * 9]);
      for (let i = 8; i >= 0; i--) p.push([x + 20 + Math.sin(i * 1.1 + t * 3) * 4, y - 40 + i * 9]);
      this.poly(c, p, '#3f7d56', 3);
      this.line(c, [[x + Math.sin(t * 3) * 4, y - 34], [x + Math.sin(2.2 + t * 3) * 4, y - 16]], '#2b5c3e', 3);
      eye = '#fff';
    } else if (id === 'taiko') {
      this.rr(c, x - 32, y - 25, 64, 52, 16); c.fillStyle = '#b5472f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.el(c, x, y + 1, 25, 25, '#fff3d6', 3);
      [-1, 1].forEach(q => [-12, 1, 14].forEach(k => this.el(c, x + q * 28.5, y + k, 2, 2, '#ffd23f')));
    } else if (id === 'onara') {
      this.line(c, [[x + 24, y - 14], [x + 38 + w * 2, y - 22], [x + 34, y - 32]], INK, 7); this.line(c, [[x + 24, y - 14], [x + 38 + w * 2, y - 22], [x + 34, y - 32]], '#d8e88a', 3);
      const q = [[-17, 8, 17], [17, 8, 17], [-13, -11, 17], [12, -12, 18], [0, 2, 22]];
      q.forEach((k, i) => this.el(c, x + k[0], y + k[1] + Math.sin(t * 4 + i) * 1.5, k[2] + 2.6, k[2] + 1.6, INK));
      q.forEach((k, i) => this.el(c, x + k[0], y + k[1] + Math.sin(t * 4 + i) * 1.5, k[2], k[2] - 1, '#d8e88a'));
    } else if (id === 'mochi') {
      this.el(c, x, y + 16, 34, 16, '#fff', 3); this.el(c, x, y - 1 + w, 28, 20 - w, '#fffef8', 3);
      this.el(c, x, y - 24 + w * 2, 9, 7, '#ff9a3c', 2.6); this.el(c, x + 6, y - 33 + w * 2, 7, 3, '#5bb75b', 2, -0.4);
    } else if (id === 'radio') {
      this.line(c, [[x + 18, y - 22], [x + 34 + w * 2, y - 46]], INK, 3.5); this.el(c, x + 34 + w * 2, y - 46, 4, 4, '#ff6b57', 2.4);
      this.rr(c, x - 33, y - 24, 66, 50, 9); c.fillStyle = '#4db6ac'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.rr(c, x - 26, y - 13, 52, 34, 7); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 2.4; c.stroke();
      [-22, -14, -6].forEach(k => this.el(c, x + k, y - 18.5, 2, 2, INK)); this.el(c, x + 20, y - 18.5, 3.5, 3.5, '#ffd23f', 1.6);
      fy = 2;
    } else if (id === 'kinkan') {
      this.el(c, x + 12, y - 29, 13, 6, '#5bb75b', 2.6, -0.4 + w * 0.05); this.line(c, [[x, y - 22], [x, y - 32]], '#6b4a2b', 4);
      this.el(c, x, y, 27, 25, '#ffab2e', 3); this.el(c, x - 13, y - 13, 7, 4, 'rgba(255,255,255,.75)', 0, -0.6);
    } else if (id === 'todai') {
      [-1, 1].forEach(q => this.poly(c, [[x, y - 34], [x + q * 64, y - 50 + Math.sin(t * 2) * 12], [x + q * 64, y - 26 + Math.sin(t * 2) * 12]], 'rgba(255,240,140,.5)'));
      this.poly(c, [[x - 19, y - 22], [x + 19, y - 22], [x + 27, y + 32], [x - 27, y + 32]], '#fff', 3);
      this.poly(c, [[x - 24, y + 15], [x + 24, y + 15], [x + 26, y + 26], [x - 26, y + 26]], '#e2574c');
      this.rr(c, x - 11, y - 42, 22, 18, 3); c.fillStyle = '#ffe45c'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.poly(c, [[x - 16, y - 41], [x, y - 54], [x + 16, y - 41]], '#e2574c', 3); this.rr(c, x - 23, y - 26, 46, 6, 3); c.fillStyle = '#e2574c'; c.fill(); c.lineWidth = 2.4; c.stroke();
      fy = -5; d = 8;
    } else if (id === 'posuto') {
      this.rr(c, x - 27, y - 26, 54, 58, 6); c.fillStyle = '#e8463c'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(x - 31, y - 23); c.quadraticCurveTo(x, y - 50, x + 31, y - 23); c.closePath(); c.fillStyle = '#c9352f'; c.fill(); c.lineWidth = 3; c.stroke();
      this.rr(c, x - 17, y - 20, 34, 6, 3); c.fillStyle = INK; c.fill();
      this.poly(c, [[x - 9, y - 17], [x - 9, y - 30 - w * 2], [x + 11, y - 30 - w * 2], [x + 11, y - 17]], '#fff6e0', 2);
    } else if (id === 'senbei') {
      // 右上を かじられた丸
      c.beginPath(); c.arc(x, y, 28, -0.25, Math.PI * 2 - 1.15);
      c.quadraticCurveTo(x + 9, y - 18, x + 15, y - 17); c.quadraticCurveTo(x + 17, y - 7, x + 27.1, y - 6.9); c.closePath();
      c.fillStyle = '#d99a4e'; c.fill(); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
      this.el(c, x - 3, y + 2, 20, 18, '#e8b26a');
      [[-14, -14], [2, -19], [-22, 2], [21, 8], [-19, 13]].forEach(q => this.el(c, x + q[0], y + q[1], 2, 1.4, '#fff3d6', 0, q[0]));
      this.poly(c, [[x - 15, y + 15], [x + 15, y + 15], [x + 13, y + 30], [x - 13, y + 30]], '#24463a', 2.6);
      fy = -4; d = 8;
    } else if (id === 'hiraishin') {
      this.line(c, [[x, y - 20], [x, y - 47]], INK, 7); this.line(c, [[x, y - 20], [x, y - 47]], '#ffd23f', 3);
      this.poly(c, [[x - 5, y - 44], [x, y - 58], [x + 5, y - 44]], '#ffd23f', 2.4);
      [-1, 1].forEach(q => { if (Math.sin(t * 9 + q) > -0.2) this.line(c, [[x + q * 9, y - 52], [x + q * 16, y - 46], [x + q * 12, y - 42], [x + q * 21, y - 35]], '#ffe45c', 2.6); });
      this.poly(c, [[x - 26, y + 28], [x - 22, y - 14], [x - 12, y - 24], [x + 12, y - 24], [x + 22, y - 14], [x + 26, y + 28]], '#8fb4d9', 3);
      [-1, 1].forEach(q => this.el(c, x + q * 19, y + 21, 2.4, 2.4, INK));
      d = 8;
    } else if (id === 'furoshiki') {
      [-1, 1].forEach(q => this.el(c, x + q * 13, y - 29 + w * q, 14, 6.5, '#3f9c6b', 2.8, q * -0.5));
      c.beginPath(); c.moveTo(x, y - 27); c.quadraticCurveTo(x + 32, y - 18, x + 32, y + 8); c.quadraticCurveTo(x + 28, y + 30, x, y + 30);
      c.quadraticCurveTo(x - 28, y + 30, x - 32, y + 8); c.quadraticCurveTo(x - 32, y - 18, x, y - 27); c.closePath();
      c.fillStyle = '#3f9c6b'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      [[-20, -8], [20, -8], [-19, 18], [19, 18]].forEach(q => { c.beginPath(); c.arc(x + q[0], y + q[1], 4.5, 0.5, 5.2); c.lineWidth = 1.9; c.strokeStyle = '#d6f5e0'; c.stroke(); });
      this.el(c, x, y + 5, 18, 15, '#ffe3c4', 2.6); this.el(c, x, y - 25, 7, 6, '#58b985', 2.6);
      fy = 0; d = 7;
    } else if (id === 'musubi') {
      // 赤い蝶むすび
      [-1, 1].forEach(q => {
        this.poly(c, [[x + q * 5, y + 14], [x + q * 22, y + 34], [x + q * 9, y + 36], [x, y + 18]], '#e2445c', 2.8);
        c.beginPath(); c.moveTo(x + q * 8, y - 8); c.quadraticCurveTo(x + q * 34, y - 40 + w * 2, x + q * 45, y - 14 + w);
        c.quadraticCurveTo(x + q * 44, y + 15, x + q * 8, y + 9); c.closePath();
        c.fillStyle = '#ff5f78'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
        this.el(c, x + q * 32, y - 9 + w, 6, 8, '#c9304a');
      });
      this.el(c, x, y + 2, 22, 21, '#ff7f93', 3);
      fy = 0; d = 8;
    } else if (id === 'makura') {
      // ふかふかのまくら
      c.beginPath(); c.moveTo(x - 36, y - 24); c.quadraticCurveTo(x, y - 17 + w, x + 36, y - 24); c.quadraticCurveTo(x + 30, y, x + 36, y + 26);
      c.quadraticCurveTo(x, y + 19 - w, x - 36, y + 26); c.quadraticCurveTo(x - 30, y, x - 36, y - 24); c.closePath();
      c.fillStyle = '#fffdf5'; c.fill(); c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
      [-1, 1].forEach(q => this.line(c, [[x + q * 27, y - 15], [x + q * 25, y], [x + q * 27, y + 16]], '#8fc4f5', 3.4));
      const u = (t * 0.5) % 1;
      c.save(); c.globalAlpha *= 1 - u; this.text(c, 'Z', x + 26 + u * 10, y - 30 - u * 14, 12 + u * 8, '#fff', 'center', INK); c.restore();
      d = 8;
    } else if (id === 'tako') {
      // 四角い凧。しっぽ2本
      [-1, 1].forEach(q => {
        const p = [];
        for (let i = 0; i <= 6; i++) p.push([x + q * 19 + Math.sin(t * 5 + i * 1.1) * i * 0.9, y + 26 + i * 4]);
        this.line(c, p, INK, 7); this.line(c, p, '#fff6e0', 3.6);
      });
      this.poly(c, [[x - 28, y - 30], [x + 28, y - 30], [x + 26, y + 27], [x - 26, y + 27]], '#fff6e0', 3);
      this.poly(c, [[x - 28, y - 30], [x + 28, y - 30], [x + 27.6, y - 17], [x - 27.6, y - 17]], '#e2574c', 2.4);
      this.poly(c, [[x - 26.5, y + 18], [x + 26.5, y + 18], [x + 26, y + 27], [x - 26, y + 27]], '#4d8df0', 2.4);
      this.line(c, [[x - 12, y - 11], [x - 5, y - 8]], INK, 4); this.line(c, [[x + 12, y - 11], [x + 5, y - 8]], INK, 4);
      d = 9;
    } else if (id === 'ishi') {
      this.poly(c, [[x - 32, y + 22], [x - 30, y - 8], [x - 10, y - 26], [x + 17, y - 23], [x + 32, y - 2], [x + 29, y + 22]], '#a7a9b8', 3);
      this.poly(c, [[x - 23, y - 9], [x - 8, y - 20], [x + 3, y - 18], [x - 12, y - 6]], '#c9cbd6'); this.el(c, x + 18, y - 21, 9, 4, '#7dbb6a', 2, 0.4);
      fy = 4;
    } else {
      this.el(c, x, y, 27, 25, '#ffd9b8', 3);
      c.beginPath(); c.moveTo(x - 28, y + 2);
      c.quadraticCurveTo(x - 30, y - 30, x, y - 30); c.quadraticCurveTo(x + 30, y - 30, x + 28, y + 2);
      c.quadraticCurveTo(x + 12, y - 14, x + 4, y - 9); c.quadraticCurveTo(x - 10, y - 15, x - 28, y + 2);
      c.closePath(); c.fillStyle = '#4a3155'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    }
    if (wet) {
      this.rr(c, x - d - 10, y + fy - 8, d * 2 + 20, 15, 7); c.fillStyle = 'rgba(150,235,255,.85)'; c.fill();
      c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke(); eye = INK;
    }
    if (sad) this.face(c, x, y + fy, 0.85, 2, t, eye);
    else {
      const blink = (t % 3.7) < 0.12;
      this.el(c, x - d, y + fy, 2.6, blink ? 0.6 : 3.4, eye); this.el(c, x + d, y + fy, 2.6, blink ? 0.6 : 3.4, eye);
      this.el(c, x - (side || 0) * 4, y + fy + 12, 4.5, 2 + (talk || 0) * 5, '#b8323e', 1.6);
    }
    [-1, 1].forEach(q => this.el(c, x + q * (d + 7), y + fy + 7, 4, 2.4, 'rgba(255,110,110,.5)'));
  },

  // 背景の上で動くもの。場所ごとにちがう（数は少なくして軽くする）
  live(c, id, W, H, t) {
    const n = { town: 5, shrine: 9, sea: 12, cloud: 16, moon: 9, grave: 6, yest: 5, next: 12, robo: 12, gran: 6, yama: 11 }[id] || 0;
    for (let i = 0; i < n; i++) {
      const a = (i * 0.618) % 1, b = (i * 0.371 + 0.13) % 1;
      if (id === 'town') { // 家へ帰る鳥
        const x = ((t * 17 + i * 23) % (W + 260)) - 60, y = H * 0.3 + i % 3 * 13 + i * 5 + Math.sin(t + i) * 4, f = Math.sin(t * 7 + i) * 4;
        this.line(c, [[x - 8, y - 3 - f], [x, y], [x + 8, y - 3 - f]], 'rgba(60,36,80,.6)', 2.6);
      } else if (id === 'shrine') { // ほたる
        const x = a * W + Math.sin(t * 0.5 + i * 2) * 34, y = H * (0.5 + b * 0.4) + Math.cos(t * 0.7 + i) * 22, k = Math.max(0, Math.sin(t * 1.6 + i * 1.7));
        this.el(c, x, y, 7, 7, 'rgba(220,255,120,' + (k * 0.25) + ')'); this.el(c, x, y, 2.2, 2.2, 'rgba(235,255,150,' + k + ')');
      } else if (id === 'sea') { // 泡と小魚
        if (i < 9) {
          const y = H - ((t * (26 + b * 26) + a * H) % (H + 30)), x = b * W + Math.sin(t * 1.5 + i) * 9;
          c.beginPath(); c.arc(x, y, 2.5 + a * 5, 0, 7); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6; c.stroke();
        } else {
          const x = W + 40 - ((t * 24 + a * 500) % (W + 80)), y = H * (0.4 + b * 0.4) + Math.sin(t + i) * 8;
          this.el(c, x, y, 11, 5, 'rgba(180,240,255,.4)'); this.poly(c, [[x + 9, y], [x + 18, y - 5], [x + 18, y + 5]], 'rgba(180,240,255,.4)');
        }
      } else if (id === 'cloud') { // 雨
        const y = (t * 430 + a * H * 3) % (H + 40) - 20, x = b * W + (i % 4) * 9 - y * 0.08;
        this.line(c, [[x, y], [x - 2, y + 17]], 'rgba(200,225,255,.35)', 1.8);
      } else if (id === 'moon') { // またたく星と流れ星
        if (i < 7) {
          const k = Math.abs(Math.sin(t * 1.4 + i * 2)) * 5 + 1, x = a * W, y = H * (0.14 + b * 0.5);
          this.line(c, [[x - k, y], [x + k, y]], 'rgba(255,250,200,.7)', 1.6); this.line(c, [[x, y - k], [x, y + k]], 'rgba(255,250,200,.7)', 1.6);
        } else {
          const u = (t * 0.28 + i * 0.5) % 1.6, x = W * (1.1 - u * 1.3), y = H * (0.12 + (i - 7) * 0.2 + u * 0.22);
          if (u < 1) this.line(c, [[x, y], [x + 34, y - 13]], 'rgba(255,255,230,' + (0.7 * (1 - u)) + ')', 2.6);
        }
      } else if (id === 'grave') { // もや
        const x = ((t * (7 + a * 9) + b * 600) % (W + 240)) - 120;
        this.el(c, x, H * (0.6 + a * 0.32), 82, 11, 'rgba(215,200,255,.1)');
      } else if (id === 'yest') { // めくれて飛ぶ日めくり
        const y = H + 30 - ((t * (15 + a * 12) + b * H) % (H + 60)), x = a * W + Math.sin(t * 0.8 + i) * 22;
        c.save(); c.translate(x, y); c.rotate(Math.sin(t + i * 2) * 0.6); c.scale(0.4 + Math.abs(Math.cos(t * 1.3 + i)) * 0.6, 1);
        c.fillStyle = 'rgba(255,253,244,.75)'; c.fillRect(-9, -11, 18, 22); c.fillStyle = 'rgba(200,80,70,.6)'; c.fillRect(-9, -11, 18, 5); c.restore();
      } else if (id === 'robo') { // 交換台のランプが、あちこちで光る
        const k = Math.floor(t * 0.9 + a * 5), q = (i * 7 + k * 11) % 45, u = (t * 0.9 + a * 5) % 1;
        const x = 28 + (q % 9) * 43, y = H * 0.45 + Math.floor(q / 9) * 38, g = Math.sin(Math.PI * u);
        this.el(c, x, y, 11, 11, 'rgba(255,220,110,' + g * 0.35 + ')'); this.el(c, x, y, 4.5, 4.5, 'rgba(255,236,150,' + g + ')');
      } else if (id === 'gran' || id === 'yama') { // 落ち葉
        const y = (t * (20 + a * 18) + b * H * 2) % (H + 30) - 15, x = a * W + Math.sin(t * 0.8 + i) * 32;
        this.el(c, x, y, 7, 3.6, i % 3 ? 'rgba(224,96,48,.7)' : 'rgba(240,176,50,.8)', 0, Math.sin(t * 1.6 + i) * 1.2);
      } else { // 花びら
        const y = (t * (24 + a * 20) + b * H * 2) % (H + 30) - 15, x = a * W + Math.sin(t * 0.9 + i) * 28;
        this.el(c, x, y, 5.5, 3.2, i % 3 ? 'rgba(255,140,185,.65)' : 'rgba(255,205,90,.7)', 0, t * 1.4 + i);
      }
    }
  },

  // 画面の上からつるす綱。ropeTop より上は描かない（タイトルでは、題字の下から出す）
  ropeTop: -10,
  rope(c, x, y, tx, col, w) {
    const top = Math.min(this.ropeTop, y - 6), k = (y - top) / (y + 10);
    this.line(c, [[x, y], [x + (tx - x) * k, top]], col, w);
  },

  // 相手。x,y は相手のコップの位置
  partner(c, type, x, y, t, mood, form) {
    const by = y - 44;
    if (type === 'kid') {
      // form が seat なら、つなをかかない（エンディングで、つなが宙で切れて見えるため）
      if (form !== 'seat') [-1, 1].forEach(d => this.rope(c, x + d * 32, by + 22, 200 + (x - 200) * 0.3 + d * 26, '#7a5a4a', 3.5));
      this.rr(c, x - 38, by + 20, 76, 9, 4); c.fillStyle = '#b9764a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.poly(c, [[x - 17, by], [x + 17, by], [x + 22, by + 22], [x - 22, by + 22]], '#4db6ac', 3);
      this.el(c, x, by - 10, 25, 23, '#ffe0c2', 3);
      this.el(c, x - 25, by - 26, 9, 9, '#8a4b2d', 3); this.el(c, x + 25, by - 26, 9, 9, '#8a4b2d', 3);
      c.beginPath(); c.moveTo(x - 26, by - 10); c.quadraticCurveTo(x - 22, by - 37, x, by - 37);
      c.quadraticCurveTo(x + 22, by - 37, x + 26, by - 10); c.quadraticCurveTo(x, by - 28, x - 26, by - 10);
      c.closePath(); c.fillStyle = '#8a4b2d'; c.fill(); c.lineWidth = 3; c.stroke();
      this.face(c, x, by - 8, 0.85, mood, t);
    } else if (type === 'cat') {
      const w = Math.sin(t * 3) * 8;
      this.line(c, [[x + 24, by + 14], [x + 44, by + 4], [x + 46 + w * 0.4, by - 18]], INK, 13);
      this.line(c, [[x + 24, by + 14], [x + 44, by + 4], [x + 46 + w * 0.4, by - 18]], '#f0a243', 8);
      this.el(c, x, by + 10, 31, 22, '#f0a243', 3);
      this.poly(c, [[x - 28, by - 18], [x - 25, by - 42], [x - 8, by - 30]], '#f0a243', 3);
      this.poly(c, [[x + 28, by - 18], [x + 25, by - 42], [x + 8, by - 30]], '#f0a243', 3);
      this.el(c, x, by - 10, 31, 24, '#f0a243', 3);
      this.el(c, x, by - 1, 14, 10, '#fff3dc');
      [-7, 0, 7].forEach(d => this.line(c, [[x + d, by - 31], [x + d, by - 23]], '#a65f1c', 3));
      this.line(c, [[x - 20, by - 20], [x - 7, by - 8]], '#a63b2a', 2.5);
      this.face(c, x, by - 11, 0.95, mood, t);
      [-1, 1].forEach(d => { this.line(c, [[x + d * 18, by - 3], [x + d * 35, by - 6]], INK, 1.6); this.line(c, [[x + d * 18, by + 1], [x + d * 34, by + 3]], INK, 1.6); });
    } else if (type === 'octo') {
      for (let i = 0; i < 6; i++) {
        const a = (i - 2.5) * 15, w = Math.sin(t * 2.4 + i) * 7;
        const p = [[x + a * 0.7, by + 6], [x + a * 1.2 + w, by + 24], [x + a * 1.7 + w * 1.5, by + 32 - Math.abs(a) * 0.35]];
        this.line(c, p, INK, 14); this.line(c, p, '#f0607a', 9);
      }
      this.el(c, x, by - 10, 31, 30, '#f0607a', 3);
      this.el(c, x - 12, by - 28, 6, 4, 'rgba(255,255,255,.5)', 0, -0.5);
      this.face(c, x, by - 6, 1, mood, t);
      if (mood === 0) this.el(c, x, by + 4, 5, 4, '#ffb0bd', 2.4);
    } else if (type === 'ghost') {
      c.save(); c.globalAlpha *= 0.9;
      c.beginPath(); c.moveTo(x - 28, by - 8);
      c.quadraticCurveTo(x - 27, by - 40, x, by - 40); c.quadraticCurveTo(x + 27, by - 40, x + 28, by - 8);
      const w = Math.sin(t * 3) * 6;
      c.quadraticCurveTo(x + 28, by + 26, x + 44 + w, by + 34);
      c.quadraticCurveTo(x - 20, by + 40, x - 28, by - 8); c.closePath();
      c.fillStyle = '#f4f2ff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.poly(c, [[x - 14, by - 32], [x, by - 50], [x + 14, by - 32]], '#fff', 2.6);
      this.face(c, x, by - 10, 0.95, mood, t);
      this.el(c, x - 18, by - 1, 5, 3, 'rgba(255,130,170,.6)'); this.el(c, x + 18, by - 1, 5, 3, 'rgba(255,130,170,.6)');
      c.restore();
    } else if (type === 'thunder') {
      // 背中のたいこ
      c.beginPath(); c.arc(x, by - 8, 43, Math.PI * 1.02, Math.PI * 1.98); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (1.04 + i * 0.23), hit = Math.sin(t * 6 + i * 1.3) > 0.8 ? 2 : 0;
        const dx = x + Math.cos(a) * 43, dy = by - 8 + Math.sin(a) * 43;
        this.el(c, dx, dy, 10 + hit, 10 + hit, '#e2574c', 2.6); this.el(c, dx, dy, 6 + hit, 6 + hit, '#fff3d6', 1.6);
      }
      [[-26, 24, 17], [26, 24, 17], [0, 27, 23]].forEach(q => this.el(c, x + q[0], by + q[1] - 4, q[2], q[2] * 0.72, '#f4f1ff', 3));
      this.el(c, x, by + 19, 34, 10, '#f4f1ff');
      this.el(c, x, by - 6, 25, 23, '#7fd6a3', 3);
      [-1, 1].forEach(d => this.poly(c, [[x + d * 7, by - 30], [x + d * 12, by - 45], [x + d * 18, by - 27]], '#ffe066', 2.6));
      [-20, -10, 0, 10, 20].forEach((d, i) => this.el(c, x + d, by - 24 + Math.abs(d) * 0.35, 8, 7, '#ff9a3c', 2.2, i));
      this.face(c, x, by - 5, 0.9, mood, t);
    } else if (type === 'twin') {
      // 左右に1人ずつ。x,y は糸の分かれ目
      [-1, 1].forEach(d => {
        const ax = x + d * 62, ay = y - 56 + Math.sin(t * 3 + d) * 3, col = d < 0 ? '#ff8f7d' : '#7db4ff', w = Math.sin(t * 5 + d) * 3;
        this.line(c, [[ax - 9, ay - 20], [ax - 13 + w, ay - 36]], INK, 3); this.line(c, [[ax + 9, ay - 20], [ax + 13 + w, ay - 36]], INK, 3);
        this.el(c, ax - 13 + w, ay - 36, 4, 4, '#ffe45c', 2); this.el(c, ax + 13 + w, ay - 36, 4, 4, '#ffe45c', 2);
        this.poly(c, [[ax - 12, ay + 14], [ax + 12, ay + 14], [ax + 19, ay + 40], [ax - 19, ay + 40]], '#f4f1ff', 3);
        this.el(c, ax, ay, 28, 23, col, 3); this.el(c, ax - 11, ay - 13, 6, 3, 'rgba(255,255,255,.6)', 0, -0.4);
        this.face(c, ax, ay + 1, 0.9, mood, t + d);
        this.line(c, [[x, y], [x + d * 36, y - 13]], INK, 7); this.line(c, [[x, y], [x + d * 36, y - 13]], '#fff6e0', 3.5);
        this.cup(c, x + d * 36, y - 13, Math.atan2(13, -d * 36), d < 0 ? '#ff6b57' : '#4d8df0');
      });
    } else if (type === 'gran') {
      // ざぶとんのおばあちゃん。form が nap なら いねむり中
      const nap = form === 'nap', hy = by - 8 + (nap ? 5 + Math.sin(t * 2.2) * 2.5 : 0);
      this.el(c, x, by + 33, 42, 9, '#c33a4b', 3);
      this.poly(c, [[x - 18, by + 8], [x + 18, by + 8], [x + 31, by + 31], [x - 31, by + 31]], '#8f7bb8', 3);
      this.line(c, [[x - 9, by + 10], [x, by + 24], [x + 9, by + 10]], '#fff6e0', 3.4);
      this.el(c, x, hy - 31, 12, 9.5, '#dcd8e8', 3);
      this.line(c, [[x + 4, hy - 38], [x + 17, hy - 43]], INK, 5); this.el(c, x + 18, hy - 43.5, 4, 4, '#ff6b57', 2);
      this.el(c, x, hy, 26, 24, '#ffe0c2', 3);
      c.beginPath(); c.moveTo(x - 27, hy + 1); c.quadraticCurveTo(x - 27, hy - 28, x, hy - 28);
      c.quadraticCurveTo(x + 27, hy - 28, x + 27, hy + 1); c.quadraticCurveTo(x + 14, hy - 15, x, hy - 17); c.quadraticCurveTo(x - 14, hy - 15, x - 27, hy + 1);
      c.closePath(); c.fillStyle = '#dcd8e8'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      if (nap) {
        [-1, 1].forEach(d => { c.beginPath(); c.arc(x + d * 10, hy - 1, 4.5, 0.2, Math.PI - 0.2); c.strokeStyle = INK; c.lineWidth = 2.4; c.lineCap = 'round'; c.stroke(); });
        this.el(c, x, hy + 12, 4, 3, '#b8323e', 1.6);
        const r = 5 + (Math.sin(t * 2.2) + 1) * 5; this.el(c, x + 6 + r * 0.7, hy + 6 + r * 0.4, r, r, 'rgba(190,235,255,.85)', 1.8);
      } else this.face(c, x, hy + 2, 0.85, mood, t);
      [-1, 1].forEach(d => this.el(c, x + d * 9.5, hy + 1.5, 7.6, 7, null, 1.8)); this.line(c, [[x - 2, hy + 1], [x + 2, hy + 1]], INK, 1.8);
    } else if (type === 'tengu') {
      // 鼻と うちわの天狗。form が fan なら あおいでいる
      const w = Math.sin(t * 4) * 4, fan = form === 'fan' ? Math.sin(t * 16) * 0.55 : Math.sin(t * 2) * 0.12;
      [-1, 1].forEach(d => this.poly(c, [[x + d * 16, by + 2], [x + d * 47, by - 19 + w], [x + d * 45, by - 4 + w], [x + d * 53, by + 3 + w], [x + d * 44, by + 13 + w * 0.6], [x + d * 18, by + 22]], '#575070', 3));
      this.poly(c, [[x - 17, by + 8], [x + 17, by + 8], [x + 28, by + 34], [x - 28, by + 34]], '#f4f1ff', 3);
      [-1, 1].forEach(d => { this.line(c, [[x + d * 13, by + 10], [x + d * 7, by + 32]], '#c9c3dc', 3); this.el(c, x + d * 11, by + 20, 4.6, 4.6, '#ff9a3c', 2); });
      this.el(c, x, by - 8, 26, 24, '#e2574c', 3);
      this.poly(c, [[x - 11, by - 29], [x - 7, by - 41], [x + 7, by - 41], [x + 11, by - 29]], '#3a3350', 2.8);
      this.face(c, x, by - 6, 0.9, mood, t);
      [-1, 1].forEach(d => { const q = [[x + d * 4, by - 15], [x + d * 17, by - 21 - (mood === 2 ? 3 : 0)]]; this.line(c, q, INK, 7); this.line(c, q, '#fff', 3.6); });
      const n = [[x, by - 1], [x + 25, by - 7 + Math.sin(t * 3) * 1.5]];
      this.line(c, n, INK, 13); this.line(c, n, '#f2806f', 8);
      c.save(); c.translate(x - 33, by + 22); c.rotate(-0.35 + fan);
      this.line(c, [[0, 0], [0, 12]], INK, 6); this.line(c, [[0, 0], [0, 12]], '#a8703a', 2.6);
      [-1.1, -0.55, 0, 0.55, 1.1].forEach((a, i) => this.el(c, Math.sin(a) * 11, -Math.cos(a) * 12, 4.8, 12, i % 2 ? '#5bb75b' : '#7dd069', 2.2, a));
      c.restore();
    } else if (type === 'yest') {
      // 寝ぐせと寝ぼうしの自分
      this.poly(c, [[x - 17, by + 8], [x + 17, by + 8], [x + 28, by + 34], [x - 28, by + 34]], '#9fb8dc', 3);
      [-8, 0, 8].forEach(d => this.el(c, x + d * 1.6, by + 24, 2.4, 2.4, '#fff'));
      this.el(c, x, by - 8, 27, 25, '#f3d2b3', 3);
      c.beginPath(); c.moveTo(x - 28, by - 6); c.quadraticCurveTo(x - 30, by - 34, x, by - 34);
      c.quadraticCurveTo(x + 30, by - 34, x + 28, by - 6); c.quadraticCurveTo(x + 10, by - 23, x - 4, by - 17);
      c.quadraticCurveTo(x - 14, by - 22, x - 28, by - 6); c.closePath();
      c.fillStyle = '#6b5569'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      const w = Math.sin(t * 2) * 5;
      this.poly(c, [[x - 27, by - 20], [x + 27, by - 20], [x + 40 + w, by - 40], [x + 6, by - 44]], '#7d9ccb', 3);
      this.el(c, x + 41 + w, by - 39, 7, 7, '#fff', 2.6);
      this.rr(c, x - 30, by - 24, 60, 9, 4); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.stroke();
      this.face(c, x, by - 4, 0.85, mood, t);
    } else if (type === 'robo') {
      // 押しボタン電話のロボット。受話器がぼうし
      const w = Math.sin(t * 6) * 2, cord = [];
      for (let i = 0; i <= 14; i++) cord.push([x + 34 + Math.sin(i * 1.6) * 5 + i * 0.5, by - 34 + i * 4.6]);
      this.line(c, cord, INK, 2.8);
      this.poly(c, [[x - 27, by - 28], [x + 27, by - 28], [x + 35, by + 32], [x - 35, by + 32]], '#ffd98a', 3);
      this.rr(c, x - 24, by - 22, 48, 27, 6); c.fillStyle = '#23404a'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
      this.face(c, x, by - 10, 0.8, mood, t, '#8ef0b4');
      [0, 1].forEach(r => [-1, 0, 1].forEach(d => {
        const on = Math.floor(t * 4) % 6 === r * 3 + d + 1;
        this.rr(c, x + d * 17 - 6, by + 10 + r * 10, 12, 7, 2.5); c.fillStyle = on ? '#ff6b57' : '#fff6e0'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      }));
      c.beginPath(); c.moveTo(x - 33, by - 33 + w); c.quadraticCurveTo(x, by - 62 + w, x + 33, by - 33 + w); c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke();
      c.lineWidth = 9; c.strokeStyle = '#ff6b57'; c.stroke();
      [-1, 1].forEach(d => this.el(c, x + d * 32, by - 31 + w, 10, 7.5, '#ff6b57', 2.8, d * 0.5));
    } else {
      this.nextLife(c, x, by, t, mood, form);
    }
  },

  // 相手が乗っている物。ないと、空にそのまま浮いて見える（飛べる相手・泳ぐ相手は、なし）
  // x,y は相手のコップの位置。edge,ey は、枝のつけ根（画面のはし）
  perch(c, type, x, y, t, edge, ey) {
    const by = y - 44;
    if (type === 'cat') {
      // お祭りの つり板。両はしに ちょうちん
      [-1, 1].forEach(d => {
        const sw = Math.sin(t * 2.2 + d) * 2;
        this.rope(c, x + d * 45, by + 34, 200 + (x - 200) * 0.6 + d * 40, '#c9a36a', 3.2);
        this.el(c, x + d * 45 + sw, by + 54, 19, 20, 'rgba(255,205,110,.22)');
        this.line(c, [[x + d * 45, by + 36], [x + d * 45 + sw, by + 44]], INK, 2.6);
        this.el(c, x + d * 45 + sw, by + 54, 9.5, 11, '#ff7a55', 2.6);
        this.line(c, [[x + d * 45 + sw - 7, by + 54], [x + d * 45 + sw + 7, by + 54]], '#ffd98a', 2);
      });
      this.rr(c, x - 53, by + 29, 106, 9, 4); c.fillStyle = '#b9764a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    } else if (type === 'gran') {
      // 庭の柿の木の枝。つけ根は動かず、先だけが しなる
      const d = edge > x ? 1 : -1;
      c.beginPath(); c.moveTo(edge, ey); c.quadraticCurveTo(x + d * 70, y + 5, x - d * 56, y - 1);
      c.lineCap = 'round'; c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8.5; c.strokeStyle = '#8a6246'; c.stroke();
      [[-50, 12], [66, 24], [88, 19]].forEach((q, i) => {
        const fx = x + d * q[0], fy = y + q[1] + Math.sin(t * 2 + i * 2) * 1.5;
        this.line(c, [[fx, fy - 14], [fx, fy - 6]], INK, 2.6); this.el(c, fx, fy, 9, 8, '#ff8a2e', 2.6); this.el(c, fx, fy - 7, 5.5, 2.6, '#4d8a4f', 1.6);
      });
      [[-62, -5, 0.5], [78, -7, -0.5], [50, -8, 0.4]].forEach(q => this.el(c, x + d * q[0], y + q[1], 11, 5.5, '#6fae6c', 2.4, q[2] * d));
    } else if (type === 'yest') {
      // 空とぶ ふとん
      [-30, 2, 34].forEach((d, i) => { const u = (t * 1.3 + i * 0.37) % 1; this.line(c, [[x + d, by + 52 + u * 12], [x + d, by + 60 + u * 12]], 'rgba(255,255,255,' + (0.8 * (1 - u)).toFixed(2) + ')', 3); });
      this.rr(c, x - 55, by + 28, 110, 18, 9); c.fillStyle = '#fffdf5'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.line(c, [[x - 46, by + 38], [x + 46, by + 38]], '#9fb8dc', 6);
    } else if (type === 'robo') {
      // 天井からの 太いコード
      const top = 200 + (x - 200) * 0.4;
      [[0, 9, '#6d4a5c'], [-9, 5, '#e2574c'], [9, 5, '#4d8df0']].forEach(q => {
        c.beginPath(); c.moveTo(x + q[0] * 0.7, by - 40); c.quadraticCurveTo(x + q[0] * 2 + Math.sin(t * 1.4) * 5, by - 90, top + q[0], -10);
        c.lineCap = 'round'; c.lineWidth = q[1] + 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = q[1]; c.strokeStyle = q[2]; c.stroke();
      });
    }
  },
  // エンディングで、相手をのせる雲
  puff(c, x, y) {
    [[-28, 2, 21], [28, 2, 21], [0, 5, 27]].forEach(q => this.el(c, x + q[0], y + q[1], q[2], q[2] * 0.55, '#fff', 3));
    this.el(c, x, y + 2, 36, 9, '#fff');
  },

  // おみやげの箱。open は 0〜1
  box(c, x, y, k, open, t) {
    c.save(); c.translate(x, y); c.scale(k, k);
    if (open > 0) {
      c.save(); c.translate(0, -14); c.rotate(t * 0.5);
      for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); this.poly(c, [[-4, -20], [4, -20], [13, -30 - 34 * open], [-13, -30 - 34 * open]], 'rgba(255,214,80,.6)'); }
      c.restore();
    }
    this.poly(c, [[-26, -10], [26, -10], [23, 24], [-23, 24]], '#ff8fa3', 3);
    this.poly(c, [[-5, -10], [5, -10], [5, 24], [-5, 24]], '#fff3c9', 2);
    c.save(); c.translate(0, -12 - open * 22); c.rotate(open * 0.45);
    this.rr(c, -30, -10, 60, 13, 4); c.fillStyle = '#ff6b8a'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    this.el(c, -9, -15, 9, 5, '#fff3c9', 2.4, 0.5); this.el(c, 9, -15, 9, 5, '#fff3c9', 2.4, -0.5);
    c.restore(); c.restore();
  },

  // 雷。warn のあいだは予告の柱だけ
  bolt(c, x, H, t, hit) {
    if (!hit) {
      c.fillStyle = 'rgba(255,240,120,' + (0.14 + 0.14 * Math.abs(Math.sin(t * 14))) + ')'; c.fillRect(x - 38, 0, 76, H);
      c.save(); c.setLineDash([8, 10]); c.lineDashOffset = -t * 60; c.strokeStyle = '#ffe45c'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x - 38, 0); c.lineTo(x - 38, H); c.moveTo(x + 38, 0); c.lineTo(x + 38, H); c.stroke(); c.restore();
      return;
    }
    const p = [[x, 0]];
    for (let y = 60; y < H; y += 60) p.push([x + (Math.random() - 0.5) * 56, y]);
    p.push([x, H]);
    this.line(c, p, INK, 17); this.line(c, p, '#ffe45c', 11); this.line(c, p, '#fff', 4);
  },

  nextLife(c, x, y, t, mood, form) {
    c.save(); c.translate(x, y - 6); c.rotate(t * 0.4);
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5);
      this.poly(c, [[-4, -36], [4, -36], [9, -58], [-9, -58]], 'rgba(255,214,80,.55)');
    }
    c.restore();
    if (form === 'stone') {
      this.poly(c, [[x - 36, y + 16], [x - 30, y - 16], [x - 8, y - 32], [x + 20, y - 26], [x + 36, y - 2], [x + 30, y + 18]], '#a7a9b8', 3);
      this.poly(c, [[x - 24, y - 14], [x - 7, y - 26], [x + 4, y - 23], [x - 12, y - 10]], '#c9cbd6');
      this.face(c, x + 2, y - 2, 0.95, mood, t);
    } else if (form === 'kinoko') {
      this.poly(c, [[x - 17, y - 12], [x + 17, y - 12], [x + 21, y + 26], [x - 21, y + 26]], '#fff3dc', 3);
      c.beginPath(); c.moveTo(x - 41, y - 10); c.quadraticCurveTo(x - 36, y - 48, x, y - 48);
      c.quadraticCurveTo(x + 36, y - 48, x + 41, y - 10); c.quadraticCurveTo(x, y - 2, x - 41, y - 10); c.closePath();
      c.fillStyle = '#b9703f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      [[-20, -24, 7], [4, -34, 8], [24, -20, 6]].forEach(q => this.el(c, x + q[0], y + q[1], q[2], q[2] * 0.75, '#f0c896'));
      this.face(c, x, y + 4, 0.8, mood, t);
    } else if (form === 'kyusu') {
      // 急須。口から湯気
      this.poly(c, [[x + 24, y - 8], [x + 47, y - 24], [x + 51, y - 17], [x + 30, y + 14]], '#7a4b3a', 3);
      this.line(c, [[x - 26, y], [x - 51, y - 9]], INK, 15); this.line(c, [[x - 26, y], [x - 51, y - 9]], '#7a4b3a', 9);
      this.el(c, x, y, 33, 25, '#7a4b3a', 3); this.el(c, x, y - 21, 20, 6, '#8f5b47', 3); this.el(c, x, y - 29, 5, 5, '#8f5b47', 2.6);
      for (let i = 0; i < 2; i++) { const u = (t * 0.6 + i * 0.5) % 1; this.el(c, x + 50 + Math.sin(t * 3 + i * 3) * 4, y - 26 - u * 26, 4 + u * 5, 4 + u * 4, 'rgba(255,255,255,' + 0.7 * (1 - u) + ')'); }
      this.face(c, x, y - 2, 0.95, mood, t, '#fff');
    } else if (form === 'daikon') {
      [-0.6, -0.2, 0.2, 0.6].forEach((a, i) => this.el(c, x + a * 30, y - 42 + Math.abs(a) * 10, 7, 17, i % 2 ? '#5bb75b' : '#7dd069', 2.6, a + Math.sin(t * 2 + i) * 0.1));
      c.beginPath(); c.moveTo(x - 25, y - 22); c.quadraticCurveTo(x, y - 36, x + 25, y - 22);
      c.quadraticCurveTo(x + 27, y + 14, x, y + 34); c.quadraticCurveTo(x - 27, y + 14, x - 25, y - 22);
      c.closePath(); c.fillStyle = '#fffdf5'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      this.face(c, x, y - 6, 0.9, mood, t);
    } else {
      for (let i = 0; i < 6; i++) {
        const lx = x - 27 + i * 11, w = Math.sin(t * 8 + i) * 3;
        this.line(c, [[lx, y + 10], [lx + w, y + 23]], INK, 3);
      }
      c.beginPath(); c.moveTo(x - 38, y + 14); c.quadraticCurveTo(x - 36, y - 32, x, y - 32);
      c.quadraticCurveTo(x + 36, y - 32, x + 38, y + 14); c.closePath();
      c.fillStyle = '#6f7a9c'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      [-20, 20].forEach(d => { c.beginPath(); c.moveTo(x + d, y + 13); c.quadraticCurveTo(x + d * 1.05, y - 12, x + d * 0.7, y - 25); c.lineWidth = 2; c.stroke(); });
      this.line(c, [[x - 6, y - 31], [x - 14, y - 46]], INK, 2.6); this.line(c, [[x + 6, y - 31], [x + 14, y - 46]], INK, 2.6);
      this.face(c, x, y - 6, 0.95, mood, t, '#fff');
    }
  },

  pest(c, type, x, y, t, rot, busy) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    const f = Math.sin(t * 18);
    if (type === 'sparrow') {
      this.el(c, 0, -11, 15, 12, '#b5713d', 2.6);
      this.el(c, 2, -7, 9, 7, '#ffeacb');
      this.el(c, -9, -12 - Math.max(0, f) * 5, 8, 5, '#7d4a24', 2, f * 0.5);
      this.poly(c, [[13, -15], [22, -11 + (busy ? f * 3 : 0)], [13, -8]], '#ffb938', 2);
      this.el(c, 7, -14, 2, 2.6, INK);
    } else if (type === 'kitten') {
      this.poly(c, [[-13, -16], [-12, -30], [-3, -22]], '#575070', 2.4);
      this.poly(c, [[13, -16], [12, -30], [3, -22]], '#575070', 2.4);
      this.el(c, 0, -11, 16, 13, '#575070', 2.6);
      this.el(c, -6, -13, 3.2, 4, '#ffe45c'); this.el(c, 6, -13, 3.2, 4, '#ffe45c');
      this.el(c, -6, -13, 1, 3, INK); this.el(c, 6, -13, 1, 3, INK);
      this.el(c, 0, -5, busy ? 4 : 2, busy ? 3 + f : 1.5, '#ff9bb0');
    } else if (type === 'crab') {
      const o = 0.35 + Math.abs(Math.sin(t * 9)) * 0.5;
      [-1, 1].forEach(d => {
        this.line(c, [[d * 13, -8], [d * 22, -18]], INK, 4);
        c.beginPath(); c.moveTo(d * 22, -22); c.arc(d * 22, -23, 8, -Math.PI / 2 + o, -Math.PI / 2 - o + Math.PI * 2);
        c.closePath(); c.fillStyle = '#ff5a3c'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke();
        this.line(c, [[d * 9, -2], [d * 15, 5]], INK, 3);
      });
      this.el(c, 0, -8, 16, 10, '#ff5a3c', 2.6);
      this.el(c, -5, -17, 3, 3.6, '#fff', 1.6); this.el(c, 5, -17, 3, 3.6, '#fff', 1.6);
      this.el(c, -5, -17, 1.2, 1.6, INK); this.el(c, 5, -17, 1.2, 1.6, INK);
    } else if (type === 'karasu') {
      // 天狗のおつかいのカラス。首に ふろしき
      [-1, 1].forEach(d => this.poly(c, [[d * 9, -16], [d * 30, -21 - f * 9], [d * 27, -10 - f * 5], [d * 20, -8 - f * 3], [d * 10, -5]], '#3a3350', 2.4));
      this.poly(c, [[-6, 0], [6, 0], [9, 10], [0, 6], [-9, 10]], '#3a3350', 2.2);
      this.el(c, 0, -10, 13, 13, '#4a4266', 2.6); this.el(c, 0, -22, 11, 10, '#4a4266', 2.6);
      this.poly(c, [[-10, -15], [10, -15], [0, -7]], '#e2574c', 2);
      this.poly(c, [[-5, -21], [5, -21], [0, -12 + (busy ? f * 3 : 0)]], '#ffb938', 2);
      [-1, 1].forEach(d => { this.el(c, d * 5, -25, 2.8, 3.4, '#fff'); this.el(c, d * 4.6, -24.6, 1.3, 1.9, INK); });
    } else if (type === 'ufo') {
      this.poly(c, [[-7, -8], [7, -8], [17, 14], [-17, 14]], 'rgba(255,240,130,' + (busy ? 0.75 : 0.35) + ')');
      this.el(c, 0, -19, 11, 11, '#bff3ff', 2.6); this.el(c, -3, -20, 1.8, 2.6, INK); this.el(c, 4, -20, 1.8, 2.6, INK);
      this.el(c, 0, -11, 23, 7.5, '#b9a5f0', 2.6);
      [-13, 0, 13].forEach((d, i) => this.el(c, d, -10, 2.4, 2.4, Math.sin(t * 9 + i * 2) > 0 ? '#ffe45c' : '#ff6b8a'));
    } else if (type === 'wisp') {
      c.beginPath(); c.moveTo(0, -36 + f * 2);
      c.quadraticCurveTo(17, -18, 13, -7); c.quadraticCurveTo(0, 8, -13, -7); c.quadraticCurveTo(-13, -18, 0, -36 + f * 2);
      c.fillStyle = '#69e0ff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
      this.el(c, 0, -8, 7, 6, '#eaffff');
      this.el(c, -4, -10, 1.6, 2.4, INK); this.el(c, 4, -10, 1.6, 2.4, INK);
    } else {
      const w = 0.35 + Math.abs(Math.sin(t * 11)) * 0.65;
      [-1, 1].forEach(d => { this.el(c, d * 11 * w, -16, 11 * w, 12, '#ff8fd0', 2.4); this.el(c, d * 8 * w, -4, 8 * w, 8, '#ffd23f', 2.2); });
      this.el(c, 0, -10, 3, 12, INK);
    }
    c.restore();
  },

  // 文字のつぶ
  chip(c, ch, x, y, r, kind, rot, sc) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); if (sc) c.scale(sc, sc);
    const fill = kind === 'junk' ? '#c38bea' : kind === 'weak' ? '#bfe4ff' : kind === 'gold' ? '#ffd23f' : kind === 'gift' ? '#ffb3c6' : '#fff6d6';
    if (kind === 'gold') this.el(c, 0, 0, r + 5, r + 5, 'rgba(255,226,110,.5)');
    if (kind === 'junk') {
      const p = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = i % 2 ? r * 0.92 : r * 1.25; p.push([Math.cos(a) * q, Math.sin(a) * q]); }
      this.poly(c, p, fill, 2.4);
    } else this.el(c, 0, 0, r, r, fill, 2.4);
    this.text(c, ch, 0, 1, r * 1.3, kind === 'junk' ? '#fff' : INK, 'center', kind === 'junk' ? INK : null);
    c.restore();
  },

  bg(id, W, H, k) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
    const c = cv.getContext('2d');
    if (!c) return cv;
    c.scale(cv.width / W, cv.height / H);
    let seed = 7;
    const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const grad = (...cs) => {
      const g = c.createLinearGradient(0, 0, 0, H);
      cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    };
    if (id === 'town') {
      grad('#5b6fb8', '#f08f86', '#ffc98a', '#ffe0a3');
      this.el(c, 305, H * 0.46, 46, 46, '#fff1c0'); this.el(c, 305, H * 0.46, 62, 62, 'rgba(255,241,192,.3)');
      for (let i = 0; i < 6; i++) { const x = R() * W, y = H * (0.14 + R() * 0.3); this.el(c, x, y, 42, 9, 'rgba(255,240,225,.45)'); this.el(c, x + 16, y - 7, 24, 9, 'rgba(255,240,225,.45)'); }
      ['#c9738a', '#8d5480'].forEach((col, j) => {
        let x = -30;
        while (x < W + 30) {
          const w = 54 + R() * 44, y = H * (0.66 + j * 0.13) - R() * 46;
          this.poly(c, [[x - 7, y + 22], [x + w / 2, y - 8], [x + w + 7, y + 22]], j ? '#6d3f6c' : '#b06080');
          c.fillStyle = col; c.fillRect(x, y + 21, w, H);
          for (let q = 0; q < 2; q++) if (R() < 0.75) { c.fillStyle = '#ffe28a'; c.fillRect(x + 12 + q * (w / 2 - 4), y + 36, 12, 14); }
          x += w + 4;
        }
      });
      this.line(c, [[0, H * 0.6], [W * 0.5, H * 0.625], [W, H * 0.59]], 'rgba(42,33,64,.35)', 1.6);
    } else if (id === 'shrine') {
      grad('#141a47', '#2f3f7d', '#54669c', '#3a4d5c');
      for (let i = 0; i < 70; i++) this.el(c, R() * W, R() * H * 0.6, 0.6 + R() * 1.4, 0.6 + R() * 1.4, 'rgba(255,250,220,' + (0.3 + R() * 0.6) + ')');
      this.el(c, 78, H * 0.3, 40, 40, '#ffeeb0'); this.el(c, 66, H * 0.29, 7, 7, '#f3da90'); this.el(c, 90, H * 0.32, 10, 9, '#f3da90');
      c.fillStyle = '#a8403e';
      c.fillRect(74, H * 0.5, 17, H * 0.4); c.fillRect(309, H * 0.5, 17, H * 0.4); c.fillRect(56, H * 0.56, 288, 12);
      this.poly(c, [[26, H * 0.47], [200, H * 0.485], [374, H * 0.47], [366, H * 0.5], [34, H * 0.5]], '#7e2d38');
      for (let i = 0; i < 9; i++) { const x = i * 52 - 10; this.el(c, x, H * 0.86, 46, 40 + R() * 26, '#22394a'); }
      c.fillStyle = '#1b2c3b'; c.fillRect(0, H * 0.87, W, H);
      for (let i = 0; i < 9; i++) { const x = 20 + R() * 360, y = H * (0.83 + R() * 0.07); this.el(c, x - 5, y, 2.6, 3.4, '#ffe45c'); this.el(c, x + 5, y, 2.6, 3.4, '#ffe45c'); }
    } else if (id === 'sea') {
      grad('#4fd0d8', '#2391b8', '#175a94', '#122f62');
      for (let i = 0; i < 5; i++) { const x = i * 95 - 20; this.poly(c, [[x, 0], [x + 36, 0], [x - 40, H * 0.8], [x - 130, H * 0.8]], 'rgba(255,255,255,.07)'); }
      for (let i = 0; i < 26; i++) { const r = 2 + R() * 6; c.beginPath(); c.arc(R() * W, R() * H * 0.9, r, 0, 7); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke(); }
      for (let i = 0; i < 9; i++) {
        const x = i * 50 + R() * 20, h = 70 + R() * 110, p = [];
        for (let q = 0; q <= 8; q++) p.push([x + Math.sin(q * 1.1 + i) * 9, H - 20 - h * q / 8]);
        this.line(c, p, i % 2 ? '#1c7d74' : '#27977a', 9);
      }
      c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * 0.93); c.quadraticCurveTo(W * 0.3, H * 0.9, W * 0.6, H * 0.94);
      c.quadraticCurveTo(W * 0.85, H * 0.96, W, H * 0.92); c.lineTo(W, H); c.closePath(); c.fillStyle = '#c9b487'; c.fill();
    } else if (id === 'cloud') {
      grad('#262b55', '#4a4f86', '#8a7fa8', '#d9b48f');
      const puff = (x, y, s, col) => [[0, 0, 40], [34, 8, 28], [-34, 8, 28], [14, -14, 26]].forEach(q => this.el(c, x + q[0] * s, y + q[1] * s, q[2] * s, q[2] * 0.66 * s, col));
      for (let i = 0; i < 9; i++) puff(R() * W, H * (0.12 + R() * 0.3), 0.9 + R() * 0.7, 'rgba(40,40,84,.4)');
      [[40, 0.5], [352, 0.4], [210, 0.6]].forEach(q => {
        const y = H * q[1];
        this.poly(c, [[q[0], y], [q[0] - 15, y + 34], [q[0] - 2, y + 32], [q[0] - 12, y + 66], [q[0] + 17, y + 24], [q[0] + 4, y + 25], [q[0] + 13, y]], 'rgba(255,228,92,.35)');
      });
      for (let i = 0; i < 7; i++) puff(R() * W, H * (0.68 + R() * 0.1), 1.2 + R() * 0.6, 'rgba(255,255,255,.28)');
      for (let i = 0; i < 8; i++) puff(i * 58, H * (0.88 + (i % 2) * 0.04), 1.6, i % 2 ? '#c8bfe0' : '#ded6f0');
      c.fillStyle = '#ded6f0'; c.fillRect(0, H * 0.94, W, H);
    } else if (id === 'moon') {
      grad('#10123a', '#272b6b', '#4c4590', '#7a62a8');
      for (let i = 0; i < 90; i++) { const r = 0.6 + R() * 1.5; this.el(c, R() * W, R() * H * 0.8, r, r, 'rgba(255,250,225,' + (0.3 + R() * 0.6) + ')'); }
      // 地球
      this.el(c, 312, H * 0.5, 66, 66, 'rgba(130,200,255,.18)'); this.el(c, 312, H * 0.5, 52, 52, '#3f8fe0');
      c.save(); c.beginPath(); c.arc(312, H * 0.5, 52, 0, 7); c.clip();
      [[-24, -18, 25, 16, 0.4], [12, 14, 21, 26, -0.3], [34, -26, 17, 11, 0], [-30, 32, 15, 9, 0.2]].forEach(q => this.el(c, 312 + q[0], H * 0.5 + q[1], q[2], q[3], '#63c07c', 0, q[4]));
      [[-10, -34, 32], [8, 4, 38], [-14, 38, 28]].forEach(q => this.el(c, 312 + q[0], H * 0.5 + q[1], q[2], 4.5, 'rgba(255,255,255,.7)'));
      c.restore();
      // 月の地面とクレーター
      this.el(c, 80, H * 1.02, 260, H * 0.24, '#a79fc4'); this.el(c, 330, H * 1.06, 290, H * 0.24, '#cfc8e2');
      for (let i = 0; i < 11; i++) { const x = R() * W, y = H * (0.86 + R() * 0.13), r = 10 + R() * 20; this.el(c, x, y, r, r * 0.38, '#9a91ba'); this.el(c, x, y + 2.5, r * 0.86, r * 0.27, '#b7afd0'); }
    } else if (id === 'yest') {
      grad('#cdb694', '#e6cfa2', '#e2b88a', '#b98a6e');
      this.el(c, 210, H * 0.42, 138, 138, 'rgba(255,248,226,.55)'); this.el(c, 210, H * 0.42, 120, 120, 'rgba(214,184,140,.4)');
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; this.line(c, [[210 + Math.cos(a) * 104, H * 0.42 + Math.sin(a) * 104], [210 + Math.cos(a) * 116, H * 0.42 + Math.sin(a) * 116]], 'rgba(90,60,50,.4)', 5); }
      this.line(c, [[210, H * 0.42], [158, H * 0.42 - 44]], 'rgba(90,60,50,.4)', 9); this.line(c, [[210, H * 0.42], [212, H * 0.42 - 96]], 'rgba(90,60,50,.4)', 6);
      for (let i = 0; i < 12; i++) {
        const x = R() * W, y = H * (0.12 + R() * 0.8);
        c.save(); c.translate(x, y); c.rotate(R() * 1.4 - 0.7);
        c.fillStyle = 'rgba(255,252,240,.8)'; c.fillRect(-17, -20, 34, 40); c.fillStyle = 'rgba(200,80,70,.65)'; c.fillRect(-17, -20, 34, 9);
        this.text(c, String(1 + Math.floor(R() * 30)), 0, 5, 17, 'rgba(90,60,50,.6)'); c.restore();
      }
      c.fillStyle = 'rgba(110,70,62,.55)'; c.fillRect(0, H * 0.9, W, H);
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(80,48,48,.3)'; c.fillRect(i * 50, H * 0.9, 2, H); }
    } else if (id === 'grave') {
      grad('#1e1238', '#43276b', '#75508f', '#3a2a4e');
      this.el(c, 300, H * 0.36, 48, 48, '#e8d9ff'); this.el(c, 282, H * 0.35, 42, 44, '#43276b');
      this.line(c, [[34, H * 0.85], [44, H * 0.62], [20, H * 0.5]], '#1c1230', 15);
      this.line(c, [[43, H * 0.64], [84, H * 0.53], [92, H * 0.47]], '#1c1230', 8);
      this.line(c, [[70, H * 0.565], [104, H * 0.56]], '#1c1230', 5);
      for (let i = 0; i < 7; i++) {
        const x = 24 + i * 58, y = H * (0.75 + (i % 2) * 0.06), h = 62;
        this.rr(c, x - 17, y - h, 34, h, 7); c.fillStyle = i % 2 ? '#6b5f85' : '#584c73'; c.fill();
        c.fillStyle = 'rgba(30,18,56,.5)'; c.fillRect(x - 2, y - h + 14, 4, 26);
        c.fillStyle = '#4a3f63'; c.fillRect(x - 25, y - 6, 50, 13);
      }
      c.fillStyle = '#2b1f40'; c.fillRect(0, H * 0.85, W, H);
      for (let i = 0; i < 12; i++) this.el(c, R() * W, H * (0.8 + R() * 0.15), 70, 9, 'rgba(210,190,255,.09)');
    } else if (id === 'gran') {
      // 柿の木のある庭と縁側
      grad('#8fcbe6', '#cdeadb', '#ffeec2', '#f3cf94');
      for (let i = 0; i < 5; i++) { const x = R() * W, y = H * (0.14 + R() * 0.2); this.el(c, x, y, 40, 9, 'rgba(255,255,255,.55)'); this.el(c, x + 14, y - 7, 23, 9, 'rgba(255,255,255,.55)'); }
      this.poly(c, [[-20, H * 0.62], [70, H * 0.5], [160, H * 0.6], [270, H * 0.48], [430, H * 0.62], [430, H], [-20, H]], '#a9d3b4');
      this.line(c, [[352, H * 0.82], [346, H * 0.6], [362, H * 0.44]], '#8a6246', 15); this.line(c, [[348, H * 0.6], [300, H * 0.5]], '#8a6246', 8);
      [[300, 0.47, 34], [352, 0.4, 44], [396, 0.48, 36], [330, 0.52, 28]].forEach(q => this.el(c, q[0], H * q[1], q[2], q[2] * 0.8, '#6fae6c'));
      [[288, 0.48], [316, 0.44], [346, 0.37], [368, 0.43], [390, 0.5], [336, 0.53], [308, 0.52]].forEach(q => { this.el(c, q[0], H * q[1], 8, 7, '#ff8a2e'); this.el(c, q[0], H * q[1] - 6, 4, 2, '#4d8a4f'); });
      for (let i = 0; i < 9; i++) this.el(c, i * 52 - 6, H * 0.76, 40, 26 + R() * 16, i % 2 ? '#79b378' : '#66a269');
      c.fillStyle = '#d6b98a'; c.fillRect(0, H * 0.77, W, H);
      [[70, 0.81], [150, 0.8], [232, 0.815]].forEach(q => this.el(c, q[0], H * q[1], 27, 8, '#b9a68c'));
      c.fillStyle = '#b9764a'; c.fillRect(0, H * 0.86, W, H); c.fillStyle = '#d99a63'; c.fillRect(0, H * 0.86, W, 9);
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(90,48,30,.3)'; c.fillRect(i * 50 + 6, H * 0.86 + 9, 2.4, H); }
    } else if (id === 'yama') {
      // もみじの山
      grad('#6fa9cf', '#b5d8d6', '#ffe3ae', '#f0a86a');
      for (let i = 0; i < 4; i++) { const x = R() * W, y = H * (0.18 + R() * 0.2); this.el(c, x, y, 46, 8, 'rgba(255,255,255,.5)'); this.el(c, x + 20, y - 6, 26, 8, 'rgba(255,255,255,.5)'); }
      this.poly(c, [[-20, H * 0.66], [90, H * 0.42], [150, H * 0.52], [250, H * 0.36], [340, H * 0.54], [430, H * 0.44], [430, H], [-20, H]], '#8fa9c4');
      this.poly(c, [[222, H * 0.4], [250, H * 0.36], [280, H * 0.42], [262, H * 0.41], [250, H * 0.43], [238, H * 0.41]], '#f4f6ff');
      this.poly(c, [[-20, H * 0.72], [60, H * 0.58], [190, H * 0.7], [310, H * 0.57], [430, H * 0.7], [430, H], [-20, H]], '#c98a5e');
      for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) this.el(c, i * 38 - 14 + R() * 20, H * (0.72 + j * 0.085) + R() * 16, 24 + R() * 12, 19 + R() * 10, ['#d9603a', '#e88f3a', '#b8443c', '#e8b040'][Math.floor(R() * 4)]);
      c.fillStyle = '#7a3f38'; c.fillRect(0, H * 0.93, W, H);
      for (let i = 0; i < 9; i++) this.el(c, i * 52, H * 0.94, 34, 14, i % 2 ? '#8f4a3c' : '#a85a40');
    } else if (id === 'robo') {
      // どこまでも続く電話交換台
      grad('#2b2347', '#5a3a63', '#8f5260', '#3d2940');
      for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,220,170,.06)'; c.fillRect(i * 46 + 6, H * 0.1, 30, H * 0.26); }
      this.rr(c, 8, H * 0.45 - 26, W - 16, 208, 12); c.fillStyle = '#4a3047'; c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(42,33,64,.7)'; c.stroke();
      for (let q = 0; q < 45; q++) { const x = 28 + (q % 9) * 43, y = H * 0.45 + Math.floor(q / 9) * 38; this.el(c, x, y, 8, 8, '#2f2038'); this.el(c, x, y, 4.5, 4.5, '#6d4a5c'); }
      for (let i = 0; i < 7; i++) {
        const x0 = 28 + Math.floor(R() * 9) * 43, x1 = 28 + Math.floor(R() * 9) * 43, y0 = H * 0.45 + Math.floor(R() * 5) * 38;
        c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0, y0 + 90, x1, H * 0.76, x1, H * 0.86);
        c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = ['rgba(226,87,76,.55)', 'rgba(77,141,240,.5)', 'rgba(255,210,63,.45)'][i % 3]; c.stroke();
      }
      c.fillStyle = '#2f2038'; c.fillRect(0, H * 0.86, W, H); c.fillStyle = '#6d4a5c'; c.fillRect(0, H * 0.86, W, 9);
      for (let i = 0; i < 14; i++) { this.rr(c, 12 + i * 28, H * 0.9, 17, 11, 3); c.fillStyle = i % 4 ? '#4a3047' : '#8f5260'; c.fill(); }
    } else {
      grad('#ffe7f3', '#ffd0dd', '#fff0c4', '#c6f0ea');
      c.save(); c.translate(W / 2, H * 0.29);
      for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); this.poly(c, [[0, 0], [-38, -H], [38, -H]], 'rgba(255,255,255,.3)'); }
      c.restore();
      for (let i = 0; i < 15; i++) {
        const x = R() * W, y = H * (0.45 + R() * 0.5), s = 0.7 + R();
        [[0, 0, 34], [26, 6, 24], [-26, 6, 24]].forEach(q => this.el(c, x + q[0] * s, y + q[1] * s, q[2] * s, q[2] * 0.6 * s, 'rgba(255,255,255,.6)'));
      }
      for (let i = 0; i < 5; i++) {
        const x = 30 + i * 86, y = H * (0.9 + (i % 2) * 0.04);
        [-0.9, -0.45, 0.45, 0.9, 0].forEach(a => this.el(c, x + a * 19, y - 12 + Math.abs(a) * 8, 8, 17, a ? '#ff9cc4' : '#ffc3dc', 0, a));
      }
    }
    return cv;
  }
};
