'use strict';
/* おみやげの絵。1つずつコードで描く（まん中が 0,0、だいたい ±28 の大きさ） */
const GIFT_ART = {
  // カブトムシ
  town0(c) {
    [-1, 1].forEach(d => [-3, 6, 15].forEach(y => Art.line(c, [[d * 10, y], [d * 21, y - 5], [d * 24, y + 4]], INK, 2.8)));
    Art.line(c, [[0, -12], [0, -24]], INK, 6); Art.line(c, [[-7, -28], [0, -23], [7, -28]], INK, 4);
    Art.el(c, 0, 7, 15, 18, '#8a4b26', 2.8); Art.line(c, [[0, -8], [0, 24]], INK, 2);
    Art.el(c, -7, 2, 3, 6, 'rgba(255,255,255,.4)', 0, 0.3);
    Art.el(c, 0, -11, 11, 8, '#6b3518', 2.8);
    [-5, 5].forEach(d => Art.el(c, d, -12, 1.8, 1.8, '#fff'));
  },
  // どろだんご
  town1(c) {
    Art.el(c, 0, 23, 22, 5, 'rgba(42,33,64,.25)');
    Art.el(c, 0, 1, 23, 23, '#8d6242', 2.8); Art.el(c, 6, 8, 13, 12, '#7a5236');
    Art.el(c, -8, -9, 7, 5, 'rgba(255,255,255,.7)', 0, -0.6);
    Art.line(c, [[19, -21], [25, -27]], '#ffd23f', 3); Art.line(c, [[24, -13], [31, -14]], '#ffd23f', 3);
  },
  // ビーだま
  town2(c) {
    Art.el(c, 0, 0, 23, 23, '#bfeaff', 2.8);
    c.beginPath(); c.moveTo(-15, 9); c.quadraticCurveTo(-4, -20, 13, -11); c.quadraticCurveTo(2, 0, 11, 14); c.quadraticCurveTo(-2, 3, -15, 9);
    c.fillStyle = '#ff6b8a'; c.fill();
    c.beginPath(); c.moveTo(-9, 15); c.quadraticCurveTo(2, 4, 16, 4); c.quadraticCurveTo(6, 18, -9, 15); c.fillStyle = '#4d8df0'; c.fill();
    Art.el(c, -9, -11, 5, 3.4, '#fff', 0, -0.6);
  },
  // ねこじゃらし
  shrine0(c) {
    Art.line(c, [[-14, 27], [-4, 8], [4, -6]], INK, 6); Art.line(c, [[-14, 27], [-4, 8], [4, -6]], '#7dbb6a', 3);
    for (let i = 0; i < 7; i++) { const x = 2 + i * 2.2, y = -2 - i * 4.4, r = 9 - Math.abs(i - 2.5); [-1, 1].forEach(d => Art.line(c, [[x, y], [x + d * r, y - 6]], '#a08a34', 2.4)); }
    Art.el(c, 9, -15, 6, 15, '#d9c25a', 2.6, 0.45);
  },
  // かつおぶし
  shrine1(c) {
    c.save(); c.rotate(-0.35);
    c.beginPath(); c.moveTo(-27, 4); c.quadraticCurveTo(-8, -17, 25, -7); c.quadraticCurveTo(28, 2, 20, 9); c.quadraticCurveTo(-6, 17, -27, 4); c.closePath();
    c.fillStyle = '#8f5a3c'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.line(c, [[-15, 2], [2, -5], [18, -3]], '#c98d63', 2.6); c.restore();
    [[-14, 21, 0.5], [2, 23, -0.3], [16, 19, 0.7]].forEach(q => Art.el(c, q[0], q[1], 7, 3, '#f0b98f', 2, q[2]));
  },
  // けだま
  shrine2(c, t) {
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = 25 + (i % 2) * 3 + Math.sin(t * 3 + i) * 0.8; Art.line(c, [[Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r]], INK, 2.8); }
    Art.el(c, 0, 0, 20, 20, '#f0a243', 2.6);
    [6, 11, 16].forEach((r, i) => { c.beginPath(); c.arc(0, 0, r, i, i + 3.4); c.lineWidth = 2; c.strokeStyle = '#a65f1c'; c.stroke(); });
  },
  // たこつぼ
  sea0(c) {
    c.beginPath(); c.moveTo(-13, -21); c.quadraticCurveTo(-31, 2, -14, 25); c.lineTo(14, 25); c.quadraticCurveTo(31, 2, 13, -21); c.closePath();
    c.fillStyle = '#c97a4a'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.el(c, 0, -21, 16, 6, '#5a3324', 2.8);
    Art.line(c, [[-20, 0], [0, 4], [20, 0]], '#8f4f2c', 2.6);
    Art.line(c, [[4, -21], [8, -30], [14, -27]], INK, 7); Art.line(c, [[4, -21], [8, -30], [14, -27]], '#f0607a', 3.6);
  },
  // しんじゅ
  sea1(c) {
    [-1, 1].forEach(d => {
      c.beginPath(); c.moveTo(-27, d * 5); c.quadraticCurveTo(-22, d * 29, 0, d * 28); c.quadraticCurveTo(22, d * 29, 27, d * 5); c.closePath();
      c.fillStyle = d < 0 ? '#ffc3dc' : '#ff9cc4'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
      [-12, 0, 12].forEach(x => Art.line(c, [[x * 0.6, d * 9], [x, d * 23]], 'rgba(42,33,64,.4)', 2));
    });
    Art.el(c, 0, 0, 11, 11, '#fffdf5', 2.6); Art.el(c, -4, -4, 3, 2, '#d9d2ff');
  },
  // すみえ
  sea2(c) {
    c.fillStyle = '#fff6e0'; c.fillRect(-20, -24, 40, 48); c.lineWidth = 2; c.strokeStyle = INK; c.strokeRect(-20, -24, 40, 48);
    [-25, 25].forEach(y => { Art.rr(c, -25, y - 3, 50, 6, 3); c.fillStyle = '#a65f1c'; c.fill(); c.lineWidth = 2.4; c.stroke(); });
    Art.el(c, 0, -7, 9, 9, INK); [-3, 3].forEach(d => Art.el(c, d, -6, 1.5, 1.5, '#fff6e0'));
    for (let i = 0; i < 9; i++) Art.line(c, [[(i - 4) * 1.6, 0], [(i - 4) * 3.6, 12 - Math.abs(i - 4)]], INK, 1.8);
    Art.el(c, 13, 16, 3, 3, '#e0392d');
  },
  // へそくり
  cloud0(c) {
    c.save(); c.rotate(-0.12);
    Art.rr(c, -10, -28, 28, 24, 2); c.fillStyle = '#bfe0b0'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
    Art.el(c, 4, -17, 5, 5, '#8fbf80', 1.8);
    Art.rr(c, -21, -16, 42, 40, 3); c.fillStyle = '#e8c48a'; c.fill(); c.lineWidth = 2.8; c.stroke();
    Art.line(c, [[-20, -15], [0, 3], [20, -15]], INK, 2.4);
    Art.text(c, 'ひみつ', 0, 13, 11, '#c33a4b'); c.restore();
  },
  // わたぐも
  cloud1(c, t) {
    const y = Math.sin(t * 2) * 2, q = [[-15, 5, 12], [15, 5, 12], [-5, -6, 14], [9, -5, 12], [0, 7, 14]];
    q.forEach(k => Art.el(c, k[0], k[1] + y, k[2] + 2.8, k[2] + 2.4, INK)); q.forEach(k => Art.el(c, k[0], k[1] + y, k[2], k[2] - 0.6, '#fff'));
    [-12, 0, 12].forEach((x, i) => Art.line(c, [[x, 23 + i % 2 * 3], [x - 2, 28 + i % 2 * 3]], '#4d8df0', 2.8));
  },
  // かんでんち
  cloud2(c) {
    Art.rr(c, -6, -29, 12, 8, 2); c.fillStyle = '#c9d4e6'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    Art.rr(c, -14, -23, 28, 49, 4); c.fillStyle = '#ff6b57'; c.fill(); c.lineWidth = 2.8; c.stroke();
    c.fillStyle = INK; c.fillRect(-13, 9, 26, 16);
    Art.poly(c, [[3, -18], [-8, -3], [-1, -3], [-4, 7], [8, -8], [1, -8]], '#ffe45c', 2);
    Art.line(c, [[-4, 17], [4, 17]], '#fff', 2.6);
  },
  // つきのいし
  moon0(c) {
    Art.poly(c, [[-25, 14], [-22, -9], [-5, -22], [14, -18], [26, 1], [21, 18], [-10, 23]], '#cfc8e2', 2.8);
    [[-9, -5, 6], [9, 5, 7], [7, -11, 3.5], [-11, 11, 4]].forEach(q => { Art.el(c, q[0], q[1], q[2], q[2] * 0.75, '#9a91ba'); Art.el(c, q[0], q[1] + 1.2, q[2] * 0.75, q[2] * 0.5, '#b7afd0'); });
  },
  // うちゅうしょく
  moon1(c) {
    Art.poly(c, [[-18, -24], [18, -24], [21, 25], [-21, 25]], '#dfe6f2', 2.8);
    [-19, -14].forEach(y => Art.line(c, [[-17, y], [17, y]], '#97a5bd', 2));
    Art.rr(c, -15, -8, 30, 26, 4); c.fillStyle = '#3a3f7d'; c.fill();
    [-6, 5].forEach((x, i) => { Art.el(c, x, 5 + i * 3, 8, 8, '#ffe066', 2); Art.el(c, x, 5 + i * 3, 4, 4, '#fff3b0'); });
  },
  // はんぶんこ
  moon2(c) {
    c.beginPath(); c.arc(2, 0, 25, Math.PI * 0.5, Math.PI * 1.5);
    c.lineTo(6, -16); c.lineTo(-1, -8); c.lineTo(6, 0); c.lineTo(-1, 8); c.lineTo(6, 16); c.closePath();
    c.fillStyle = '#e8b26a'; c.fill(); c.lineWidth = 2.8; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
    [[-14, -8], [-9, 7], [-5, -17], [-16, 3]].forEach(q => Art.el(c, q[0], q[1], 2.4, 2.4, '#7a4324'));
    c.save(); c.setLineDash([4, 4]); c.beginPath(); c.arc(5, 0, 23, -Math.PI * 0.45, Math.PI * 0.45); c.lineWidth = 2; c.strokeStyle = 'rgba(42,33,64,.45)'; c.stroke(); c.restore();
  },
  // ひとだま
  grave0(c, t) {
    const f = Math.sin(t * 7) * 2;
    c.beginPath(); c.moveTo(6, -28 + f); c.quadraticCurveTo(6, -14, 18, -3); c.quadraticCurveTo(25, 22, 0, 24); c.quadraticCurveTo(-25, 22, -17, -2); c.quadraticCurveTo(-9, -15, 6, -28 + f); c.closePath();
    c.fillStyle = '#69e0ff'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.el(c, 0, 8, 12, 11, '#eaffff'); Art.face(c, 0, 6, 0.55, 0, t);
  },
  // おそなえもの
  grave1(c) {
    Art.poly(c, [[-9, 13], [9, 13], [14, 27], [-14, 27]], '#b9764a', 2.6);
    Art.rr(c, -26, 8, 52, 7, 3); c.fillStyle = '#d99a63'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    [-11, 11].forEach(x => Art.el(c, x, 0, 12, 9, '#fffaf0', 2.6)); Art.el(c, 0, -13, 13, 10, '#fffaf0', 2.6);
    Art.el(c, 11, -20, 6, 5, '#7b3b46'); Art.el(c, -3, -13, 3.5, 2.5, '#e0392d');
  },
  // さんかくきん
  grave2(c) {
    Art.line(c, [[-14, 8], [-28, 15], [-24, 24]], INK, 6); Art.line(c, [[14, 8], [28, 15], [24, 24]], INK, 6);
    Art.line(c, [[-14, 8], [-28, 15], [-24, 24]], '#fff', 3); Art.line(c, [[14, 8], [28, 15], [24, 24]], '#fff', 3);
    Art.poly(c, [[0, -25], [23, 13], [-23, 13]], '#fff', 2.8); Art.line(c, [[-10, 6], [10, 6]], '#c9d4e6', 2.4);
    [[16, -17], [21, -9]].forEach(q => Art.line(c, [[q[0], q[1]], [q[0] + 8, q[1] - 5]], '#ffd23f', 2.8));
  },
  // きのうのパン
  yest0(c) {
    c.beginPath(); c.moveTo(-17, 23); c.lineTo(-17, -2); c.quadraticCurveTo(-28, -6, -23, -16); c.quadraticCurveTo(0, -29, 23, -16);
    c.lineTo(17, -14); c.quadraticCurveTo(11, -11, 14, -6); c.quadraticCurveTo(8, -1, 17, 5); c.lineTo(17, 23); c.closePath();
    c.fillStyle = '#c9803f'; c.fill(); c.lineWidth = 2.8; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
    Art.rr(c, -12, -11, 21, 29, 5); c.fillStyle = '#ffe9bd'; c.fill();
    [[-5, 1], [2, 9], [-7, 12]].forEach(q => Art.el(c, q[0], q[1], 1.6, 1.6, '#d9b47c'));
  },
  // わすれもの（カサ）
  yest1(c) {
    Art.line(c, [[0, -24], [0, 19], [4, 25], [10, 23], [11, 17]], INK, 6.5); Art.line(c, [[0, -24], [0, 19], [4, 25], [10, 23], [11, 17]], '#d99a63', 2.8);
    c.beginPath(); c.moveTo(-27, 3); c.quadraticCurveTo(-22, -22, 0, -23); c.quadraticCurveTo(22, -22, 27, 3);
    c.quadraticCurveTo(18, -5, 9, 3); c.quadraticCurveTo(0, -5, -9, 3); c.quadraticCurveTo(-18, -5, -27, 3); c.closePath();
    c.fillStyle = '#4d8df0'; c.fill(); c.lineWidth = 2.8; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
    Art.line(c, [[-9, 2], [0, -22], [9, 2]], INK, 1.8);
  },
  // ねぐせ
  yest2(c, t) {
    const w = Math.sin(t * 4) * 2;
    Art.poly(c, [[-26, 18], [-23, -5], [-29, -16], [-14, -13], [-13 + w, -29], [-2, -15], [9 + w, -30], [11, -13], [29, -19], [23, -3], [26, 18], [12, 9], [2, 16], [-9, 8]], '#6b5569', 2.8);
    Art.line(c, [[-10, -8], [-8, 1]], '#9a7f97', 2.6); Art.line(c, [[6, -9], [7, 1]], '#9a7f97', 2.6);
  },
  // らいせのカギ
  next0(c) {
    const k = [[0, -2], [0, 26]], a = [[0, 24], [10, 24]], b = [[0, 15], [8, 15]];
    [k, a, b].forEach(q => Art.line(c, q, INK, 9)); [k, a, b].forEach(q => Art.line(c, q, '#ffd23f', 4.4));
    Art.el(c, 0, -13, 15, 14, '#ffd23f', 2.8); Art.el(c, 0, -13, 6, 5.5, '#fff6e0', 2.4);
    Art.el(c, 0, -30, 11, 3.4, null); c.lineWidth = 3; c.strokeStyle = '#ff9cc4'; c.stroke();
  },
  // ぬけがら
  next1(c) {
    [-1, 1].forEach(d => [-6, 3, 12].forEach(y => Art.line(c, [[d * 9, y], [d * 19, y - 4], [d * 17, y + 6]], '#8a5a2b', 2.8)));
    Art.el(c, 0, 7, 13, 19, '#e8b26a', 2.8); [3, 10, 17].forEach(y => Art.line(c, [[-10, y], [10, y]], '#a8703a', 2));
    Art.el(c, 0, -14, 13, 10, '#f0c485', 2.8); Art.line(c, [[0, -22], [-2, -14], [2, -8], [0, 2]], INK, 2.6);
    [-9, 9].forEach(x => Art.el(c, x, -15, 3.6, 3.6, '#fff3d6', 2));
  },
  // なぞのタネ
  next2(c, t) {
    Art.line(c, [[0, -10], [1, -21]], INK, 6); Art.line(c, [[0, -10], [1, -21]], '#5bb75b', 3);
    [-1, 1].forEach(d => Art.el(c, d * 9, -24 + Math.sin(t * 3) * d, 9, 5, '#7dd069', 2.4, d * -0.4));
    c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(26, 8, 0, 27); c.quadraticCurveTo(-26, 8, 0, -12); c.closePath();
    c.fillStyle = '#b48ae0'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.text(c, '？', 0, 9, 18, '#fff', 'center', INK);
  },
  // ほりゅうおん
  robo0(c, t) {
    Art.el(c, 0, 0, 25, 25, '#dfe6f2', 2.8);
    c.save(); c.rotate(t * 0.8); [['#ff9cc4', 0], ['#ffe066', 0.9], ['#8ee6a0', 1.8]].forEach(q => { [0, Math.PI].forEach(o => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22, q[1] + o, q[1] + o + 0.5); c.closePath(); c.fillStyle = q[0]; c.fill(); }); }); c.restore();
    Art.el(c, 0, 0, 8, 8, '#fff', 2.4); Art.el(c, 0, 0, 2.6, 2.6, INK);
  },
  // おおきなたらい
  robo1(c) {
    Art.poly(c, [[-28, -7], [28, -7], [21, 20], [-21, 20]], '#d99a4e', 2.8);
    [-14, 0, 14].forEach(x => Art.line(c, [[x * 1.2, -3], [x, 19]], '#a8703a', 2));
    Art.line(c, [[-24, 7], [24, 7]], INK, 6); Art.line(c, [[-24, 7], [24, 7]], '#ffd23f', 2.6);
    Art.el(c, 0, -8, 28, 8, '#a8703a', 2.8); Art.el(c, 0, -6, 22, 4.5, '#8fd4f5');
  },
  // ろくおんテープ
  robo2(c, t) {
    Art.rr(c, -28, -19, 56, 38, 5); c.fillStyle = '#575070'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.rr(c, -22, -14, 44, 21, 3); c.fillStyle = '#fff6e0'; c.fill();
    [-11, 11].forEach(x => { Art.el(c, x, -3, 6.5, 6.5, '#fff', 2.4); for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; Art.line(c, [[x, -3], [x + Math.cos(a) * 4, -3 + Math.sin(a) * 4]], INK, 1.8); } });
    Art.poly(c, [[-15, 18], [-11, 11], [11, 11], [15, 18]], '#9a92ad', 2);
  },
  // あめちゃん
  gran0(c, t) {
    c.save(); c.rotate(-0.4 + Math.sin(t * 2) * 0.08);
    [-1, 1].forEach(d => Art.poly(c, [[d * 12, 0], [d * 30, -12], [d * 26, 0], [d * 30, 12]], '#ffc3dc', 2.6));
    Art.el(c, 0, 0, 17, 14, '#ff9a3c', 2.8);
    [-7, 0, 7].forEach(x => Art.line(c, [[x - 3, -9], [x + 3, 9]], '#ffd9a0', 2.6)); Art.el(c, -7, -7, 4, 2.4, '#fff', 0, -0.5);
    c.restore();
  },
  // てぶくろ
  gran1(c) {
    Art.el(c, -17, 5, 7, 12, '#e2574c', 2.8, -0.6);
    Art.rr(c, -14, -26, 29, 40, 13); c.fillStyle = '#e2574c'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.line(c, [[-10, -8], [-5, -13], [0, -8], [5, -13], [11, -8]], '#fff3c9', 2.6);
    Art.rr(c, -16, 12, 33, 13, 5); c.fillStyle = '#fff3c9'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    [-8, 0, 8].forEach(x => Art.line(c, [[x, 15], [x, 22]], '#d9b98a', 2));
  },
  // うめぼし
  gran2(c) {
    Art.poly(c, [[-26, 4], [26, 4], [17, 24], [-17, 24]], '#8fb4d9', 2.8); Art.el(c, 0, 4, 26, 7, '#fffdf5', 2.8);
    Art.el(c, 0, -7, 17, 15, '#d9344a', 2.8);
    Art.line(c, [[-9, -14], [-5, -7], [-9, 0]], '#a81f38', 2.2); Art.line(c, [[7, -15], [4, -7], [9, -1]], '#a81f38', 2.2); Art.el(c, -4, -16, 4, 2, 'rgba(255,255,255,.6)');
  },
  // はっぱのうちわ
  yama0(c, t) {
    c.save(); c.rotate(Math.sin(t * 3) * 0.15);
    Art.line(c, [[0, 4], [0, 28]], INK, 7); Art.line(c, [[0, 4], [0, 28]], '#a8703a', 3);
    [-1.25, -0.65, 0, 0.65, 1.25].forEach((a, i) => Art.el(c, Math.sin(a) * 15, 4 - Math.cos(a) * 16, 6.5, 16, i % 2 ? '#5bb75b' : '#7dd069', 2.6, a));
    c.restore();
  },
  // いっぽんげた
  yama1(c) {
    Art.poly(c, [[-7, 2], [7, 2], [5, 27], [-5, 27]], '#a8703a', 2.8);
    Art.rr(c, -28, -8, 56, 12, 5); c.fillStyle = '#d99a4e'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.line(c, [[-15, -8], [-2, -22], [15, -8]], INK, 7); Art.line(c, [[-15, -8], [-2, -22], [15, -8]], '#e2574c', 3.4);
  },
  // どんぐり
  yama2(c, t) {
    c.save(); c.rotate(Math.sin(t * 2) * 0.2);
    c.beginPath(); c.moveTo(-15, -4); c.quadraticCurveTo(-15, 18, 0, 26); c.quadraticCurveTo(15, 18, 15, -4); c.closePath();
    c.fillStyle = '#c98444'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    Art.line(c, [[0, -14], [2, -25]], INK, 5); Art.el(c, 0, -7, 19, 10, '#8a5a34', 2.8);
    Art.el(c, -6, 7, 3, 6, 'rgba(255,255,255,.5)', 0, 0.2); c.restore();
  }
};

// おみやげを1つ描く。k は大きさ
Art.gift = function (c, id, x, y, k, t) {
  const f = GIFT_ART[id];
  if (!f) return;
  c.save(); c.translate(x, y); c.scale(k, k); f(c, t || 0); c.restore();
};
