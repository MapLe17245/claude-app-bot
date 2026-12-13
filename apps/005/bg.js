// しゃっくり茸の森：背景（夜空・星・月・木・地面・列の区切り）
// 画面サイズが変わった時に一度だけオフスクリーンに描く。game.js からは HicBg.paint だけを使う
(function () {
  'use strict';

  // o: { W, H, OX, PW, topY, groundY, colW, SLOTS }
  function paint(b, o) {
    var W = o.W, H = o.H, OX = o.OX, PW = o.PW, topY = o.topY, groundY = o.groundY, colW = o.colW, SLOTS = o.SLOTS;
    var g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a0d33');
    g.addColorStop(0.55, '#2b1850');
    g.addColorStop(1, '#14324a');
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    // 星
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 70; i++) {
      b.fillStyle = 'rgba(255,255,230,' + (0.3 + rnd() * 0.6) + ')';
      b.fillRect(rnd() * W, rnd() * H * 0.6, 1.5, 1.5);
    }
    // 月（右上のライフ表示や音ボタンと重ならないよう、トゲツタより下に）
    // 練習パネル（中央・最大340px）と重ならないよう、遊ぶ範囲の右はしに寄せる
    // （PCで練習パネルが拡大されても月の光の輪がかからない位置）
    var moX = OX + PW - Math.max(56, PW * 0.09), moY = topY + Math.max(50, H * 0.08);
    b.fillStyle = 'rgba(255,240,190,0.12)';
    b.beginPath(); b.arc(moX, moY, 46, 0, Math.PI * 2); b.fill();
    b.fillStyle = 'rgba(255,243,196,0.85)';
    b.beginPath(); b.arc(moX, moY, 26, 0, Math.PI * 2); b.fill();
    b.fillStyle = 'rgba(220,200,150,0.35)';
    b.beginPath(); b.arc(moX - 8, moY - 6, 5, 0, 7); b.fill();
    b.beginPath(); b.arc(moX + 9, moY + 7, 3.5, 0, 7); b.fill();
    // 木のシルエット
    for (var t = 0; t < 9; t++) {
      var tx = rnd() * W, th = H * (0.35 + rnd() * 0.35), tw = 30 + rnd() * 40;
      b.fillStyle = 'rgba(10,6,24,' + (0.45 + rnd() * 0.3) + ')';
      b.fillRect(tx - tw * 0.12, groundY - th * 0.5, tw * 0.24, th * 0.5);
      b.beginPath();
      b.moveTo(tx, groundY - th);
      b.lineTo(tx - tw, groundY - th * 0.35);
      b.lineTo(tx + tw, groundY - th * 0.35);
      b.closePath(); b.fill();
    }
    // 地面
    var gg = b.createLinearGradient(0, groundY, 0, H);
    gg.addColorStop(0, '#2f5a2a'); gg.addColorStop(1, '#16301a');
    b.fillStyle = gg; b.fillRect(0, groundY, W, H - groundY);
    b.fillStyle = '#3f7a34';
    for (var k = 0; k < W; k += 6) {
      var gh = 4 + rnd() * 8;
      b.beginPath(); b.moveTo(k, groundY + 2); b.lineTo(k + 3, groundY - gh); b.lineTo(k + 6, groundY + 2); b.fill();
    }
    // 列の区切り
    b.strokeStyle = 'rgba(255,255,255,0.05)'; b.lineWidth = 1;
    for (var s = 1; s < SLOTS; s++) {
      b.beginPath(); b.moveTo(OX + colW * s, topY); b.lineTo(OX + colW * s, groundY); b.stroke();
    }
    // 横長の画面：遊ぶ範囲の外は少し暗くして、ふちに光る線
    if (OX > 4) {
      b.fillStyle = 'rgba(5,2,15,0.45)';
      b.fillRect(0, 0, OX, H); b.fillRect(OX + PW, 0, W - OX - PW, H);
      b.strokeStyle = 'rgba(182,255,138,0.18)'; b.lineWidth = 2;
      b.beginPath(); b.moveTo(OX, 0); b.lineTo(OX, H); b.moveTo(OX + PW, 0); b.lineTo(OX + PW, H); b.stroke();
    }
  }

  window.HicBg = { paint: paint };
})();
