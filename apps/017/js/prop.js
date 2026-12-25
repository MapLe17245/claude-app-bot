// お客さまが持つ小道具。原点が手の位置、頭の向きがプラス
window.Prop = (function () {
  'use strict';
  const INK = '#2b2440', TAU = Math.PI * 2;
  function pole(c, a, b, col) {
    c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(0, a); c.lineTo(0, b); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3.6; c.stroke();
  }
  function shape(c, fill) { c.fillStyle = fill; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); }
  function oval(c, x, y, rx, ry, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); shape(c, fill); }
  const KIND = {
    umbrella: function (c) {
      pole(c, -14, 60, '#a9744c');
      c.beginPath(); c.moveTo(-36, 30); c.bezierCurveTo(-32, 72, 32, 72, 36, 30);
      c.quadraticCurveTo(24, 38, 12, 30); c.quadraticCurveTo(0, 38, -12, 30); c.quadraticCurveTo(-24, 38, -36, 30); c.closePath(); shape(c, '#ef5b4c');
      c.beginPath(); c.moveTo(-12, 30); c.quadraticCurveTo(-11, 52, 0, 61); c.quadraticCurveTo(11, 52, 12, 30); c.quadraticCurveTo(0, 38, -12, 30); c.closePath(); shape(c, '#fff3e0');
    },
    balloon: function (c, t) {
      const w = Math.sin(t * 3) * 3;
      c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-w * 2, 18, w, 34); c.stroke();
      oval(c, w, 54, 17, 20, '#ffd23f'); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(w - 6, 60, 4, 6, -0.4, 0, TAU); c.fill();
    },
    flag: function (c, t) {
      const w = Math.sin(t * 6) * 4;
      pole(c, -14, 56, '#fff3e0');
      c.beginPath(); c.moveTo(2, 54); c.quadraticCurveTo(18, 60 + w, 36, 52 + w); c.lineTo(36, 28 + w); c.quadraticCurveTo(18, 34 + w, 2, 28); c.closePath(); shape(c, '#86d14d');
      c.fillStyle = '#fff'; c.beginPath(); c.arc(19, 43 + w * 0.7, 6, 0, TAU); c.fill();
    },
    duster: function (c) {
      pole(c, -16, 34, '#a9744c');
      // 手袋と同じ大きさの丸なので、手袋や靴の色（オレンジ・水色・緑・ピンク）は使わない
      [[-11, 36, '#c9b4e6'], [11, 36, '#fff3e0'], [-8, 52, '#ffe28a'], [9, 52, '#c9b4e6'], [0, 44, '#fff3e0']].forEach(function (b) { oval(c, b[0], b[1], 11, 11, b[2]); });
    },
    lens: function (c) {
      pole(c, -12, 20, '#6d522f'); oval(c, 0, 38, 18, 18, 'rgba(200,238,255,.75)');
      c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.beginPath(); c.arc(0, 38, 15.5, 0, TAU); c.stroke();
    },
    ladle: function (c) {
      pole(c, -12, 40, '#c9ccd8');
      c.beginPath(); c.moveTo(-6, 52); c.lineTo(32, 52); c.quadraticCurveTo(30, 30, 13, 30); c.quadraticCurveTo(-4, 30, -6, 52); c.closePath(); shape(c, '#c9ccd8');
      c.fillStyle = '#e59a35'; c.fillRect(-3, 47, 32, 5);
    },
    stamp: function (c) {
      pole(c, 0, 26, '#a9744c'); oval(c, 0, 14, 8, 8, '#a9744c');
      c.beginPath(); c.rect(-18, 26, 36, 16); shape(c, '#8a5a36'); c.beginPath(); c.rect(-18, 42, 36, 7); shape(c, '#d8412f');
    }
  };
  function draw(c, kind, t) {
    if (!Object.prototype.hasOwnProperty.call(KIND, kind)) return;
    c.save(); c.lineJoin = 'round'; KIND[kind](c, t || 0); c.restore();
  }
  return { draw: draw };
})();
