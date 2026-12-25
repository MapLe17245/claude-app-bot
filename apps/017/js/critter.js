// 水の中のじゃま者。原点が口もとの近く、右向きで描く（左向きは dir = -1）
window.Critter = (function () {
  'use strict';
  const INK = '#2b2440', TAU = Math.PI * 2;
  function el(c, x, y, rx, ry, fill, lw) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
  }
  function fish(c, t, bite, body, fin, patch) {
    const w = Math.sin(t * (bite ? 30 : 13)) * 7;
    c.lineWidth = 2.8; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(-30, 0); c.lineTo(-46, -11 + w); c.quadraticCurveTo(-39, w * 0.6, -46, 11 + w); c.closePath(); c.fillStyle = fin; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-22, -9); c.quadraticCurveTo(-18, -23, -5, -10); c.closePath(); c.fill(); c.stroke();
    el(c, -14, 0, 20, 12.5, body, 2.8);
    el(c, -20, -4, 7, 4.5, patch); el(c, -8, 6, 5, 3, patch);
    c.beginPath(); c.ellipse(-15, 4, 7, 3.5, 0.5 + w * 0.04, 0, TAU); c.fillStyle = fin; c.fill(); c.lineWidth = 1.8; c.stroke();
    el(c, -2, -4, 4.4, 4.8, '#fff', 2); el(c, -0.8, -4, 2, 2.4, INK);
    el(c, 6, 2.5, bite ? 5 : 3.2, bite ? 5.5 : 2.6, '#8c2f35', 2.2);
  }
  function dust(c, t, bite) {
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * TAU + t * 0.6, r = 14 + Math.sin(t * 7 + i * 2) * 2;
      el(c, -10 + Math.cos(a) * r, Math.sin(a) * r, 8, 8, '#8f8794', 2.4);
    }
    el(c, -10, 0, 16, 16, '#a9a1ae');
    el(c, -15, -4, 5, 5.5, '#fff', 2); el(c, -3, -4, 5, 5.5, '#fff', 2); el(c, -13.5, -3.5, 2.2, 2.6, INK); el(c, -1.5, -3.5, 2.2, 2.6, INK);
    c.beginPath(); c.arc(-9, 5, bite ? 7 : 4.5, 0, Math.PI); c.closePath(); c.fillStyle = '#5a2432'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  }
  function frog(c, t, bite) {
    const k = bite ? 0.4 : Math.abs(Math.sin(t * 5));
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(-26, 7); c.lineTo(-37 - k * 9, 15); c.lineTo(-45 - k * 13, 6); c.stroke();
    c.strokeStyle = '#6bbf59'; c.lineWidth = 5; c.stroke();
    el(c, -15, 2, 19, 13, '#6bbf59', 2.8); el(c, -11, 7, 12, 6.5, '#e4f3b8');
    el(c, -12, -11, 6.5, 6.5, '#6bbf59', 2.6); el(c, 0, -10, 6.5, 6.5, '#6bbf59', 2.6);
    el(c, -11, -11, 3.6, 3.8, '#fff'); el(c, 1, -10, 3.6, 3.8, '#fff'); el(c, -10, -11, 1.8, 2.2, INK); el(c, 2, -10, 1.8, 2.2, INK);
    if (bite) { c.strokeStyle = '#e8577a'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 2); c.lineTo(14, 1); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-14, 1); c.quadraticCurveTo(-4, 6, 4, 0); c.stroke();
  }
  // 具材のうずまき
  function naru(c, t, bite) {
    c.save(); c.translate(-14, 0); c.rotate(Math.sin(t * 6) * 0.25);
    c.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 19 + Math.cos(a * 10) * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.closePath(); c.fillStyle = '#fffaf2'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = '#f0609a'; c.lineWidth = 3.6; c.beginPath();
    for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 1.6, r = 2 + i * 0.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.stroke();
    el(c, 2, -8, 4.6, 5, '#fff', 2); el(c, 13, -7, 4.6, 5, '#fff', 2); el(c, 3.4, -8, 2, 2.4, INK); el(c, 14, -7, 2, 2.4, INK);
    el(c, 10, 5, bite ? 6 : 4, bite ? 6 : 2.6, '#8c2f35', 2.2);
    c.restore();
  }
  function draw(c, kind, dir, t, bite) {
    c.save(); c.scale(dir < 0 ? -1 : 1, 1); c.lineCap = 'round'; c.lineJoin = 'round';
    if (kind === 'dust') dust(c, t, bite);
    else if (kind === 'frog') frog(c, t, bite);
    else if (kind === 'naru') naru(c, t, bite);
    else if (kind === 'ice') fish(c, t, bite, '#a9dcf5', '#5fa8dc', '#e6f7ff');
    else fish(c, t, bite, '#fff4e4', '#f7b7a3', '#e5483a'); // 白地に赤いもようのコイ（オレンジ一色だと、オレンジの手袋とまぎれるため）
    c.restore();
  }
  return { draw: draw };
})();
