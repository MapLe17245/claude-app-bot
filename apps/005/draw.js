// しゃっくり茸の森：描画の小さな部品（状態を持たない。必要な値はすべて引数で受け取る）
// game.js から HicDraw として使う。読めなかった時は game.js 側でその部品だけ描かない。
(function () {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    if (w <= 0) { ctx.beginPath(); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  // 疑似乱数（同じ i,k なら同じ値）
  function fr(i, k) { var v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }

  // ベスト更新時にリザルトの上に降る紙ふぶき（時間から位置を計算）
  function confetti(ctx, W, H, t) {
    var CC = ['#ffe14d', '#ff8fb8', '#7dffcf', '#8ad8ff', '#d69aff', '#b6ff8a'];
    var span = H + 40;
    for (var i = 0; i < 34; i++) {
      var yy = t * (70 + fr(i, 1) * 90) - fr(i, 2) * span * 0.9;
      if (yy < 0) continue;
      var y = (yy % span) - 20;
      var x = fr(i, 3) * W + Math.sin(t * (1.2 + fr(i, 4)) + i) * 18;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * (2 + fr(i, 5) * 4) + i);
      ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(t * 5 + i)));
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = CC[i % CC.length];
      ctx.fillRect(-4, -2.5, 8, 5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // 練習タイムの指さし
  function finger(ctx, x, y, press) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
    ctx.fillStyle = press ? '#fff3c4' : '#f3e6c8';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2;
    roundRect(ctx, -6, -22, 12, 26, 6); ctx.fill(); ctx.stroke();
    roundRect(ctx, -11, 0, 24, 20, 8); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ライフ印の小さなキノコ
  function miniMush(ctx, x, y, s, alive) {
    ctx.globalAlpha = alive ? 1 : 0.25;
    ctx.fillStyle = '#f3e6c8';
    ctx.fillRect(x - 3 * s, y, 6 * s, 8 * s);
    ctx.fillStyle = '#e8466b';
    ctx.beginPath(); ctx.ellipse(x, y + 1 * s, 9 * s, 7 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 3 * s, y - 3 * s, 1.6 * s, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ホタル
  function firefly(ctx, clock, x, y, s, a) {
    var gl = 0.6 + 0.4 * Math.sin(clock * 9 + x * 0.05);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(255,245,140,' + 0.25 * gl + ')';
    ctx.beginPath(); ctx.arc(x, y + 3 * s, 16 * s, 0, 7); ctx.fill();
    var fl = Math.abs(Math.sin(clock * 30)) * 0.6 + 0.4;
    ctx.fillStyle = 'rgba(220,240,255,0.7)';
    ctx.beginPath(); ctx.ellipse(x - 5 * s, y - 4 * s, 6 * s, 3 * s * fl, -0.5, 0, 7); ctx.ellipse(x + 5 * s, y - 4 * s, 6 * s, 3 * s * fl, 0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.ellipse(x, y - 2 * s, 3.5 * s, 4 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,150,' + (0.7 + 0.3 * gl) + ')';
    ctx.beginPath(); ctx.ellipse(x, y + 4 * s, 4 * s, 5 * s, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 1.4 * s, y - 3 * s, 1 * s, 0, 7); ctx.arc(x + 1.4 * s, y - 3 * s, 1 * s, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // リザルトの「スコアの流れ」グラフ。hist=[{t,s}]、marks=[{t,s,k}]、p=描き進み(0〜1)
  function histGraph(ctx, hist, marks, gx, gy, gw, gh, p) {
    if (!hist || hist.length < 2) return;
    var tmax = Math.max(1, hist[hist.length - 1].t), smax = 1;
    for (var i = 0; i < hist.length; i++) if (hist[i].s > smax) smax = hist[i].s;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, gx, gy, gw, gh, 6); ctx.fill();
    var px = function (t) { return gx + 4 + (gw - 8) * t / tmax; };
    var py = function (s) { return gy + gh - 4 - (gh - 20) * s / smax; };
    var tl = tmax * p;
    // 描き進んだところまでの点を集める
    var pts = [[px(0), py(0)]];
    for (var j = 1; j < hist.length; j++) {
      var a = hist[j - 1], b = hist[j];
      if (a.t > tl) break;
      if (b.t > tl) {
        var f = (tl - a.t) / Math.max(0.001, b.t - a.t);
        pts.push([px(tl), py(a.s + (b.s - a.s) * f)]);
      } else pts.push([px(b.t), py(b.s)]);
    }
    var last = pts[pts.length - 1];
    // 塗り
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
    ctx.lineTo(last[0], gy + gh - 4); ctx.lineTo(px(0), gy + gh - 4); ctx.closePath();
    ctx.fillStyle = 'rgba(255,225,77,0.16)'; ctx.fill();
    // 線
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var k2 = 1; k2 < pts.length; k2++) ctx.lineTo(pts[k2][0], pts[k2][1]);
    ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    // 先端の光
    if (p < 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(last[0], last[1], 3, 0, 7); ctx.fill(); }
    // できごとの印
    marks = marks || [];
    for (var m = 0; m < marks.length; m++) {
      var mk = marks[m];
      if (mk.t > tl) continue;
      var mx = px(mk.t), my = py(mk.s);
      if (mk.k === 'burst') {
        ctx.strokeStyle = '#ff5a6e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(mx - 3, my - 3); ctx.lineTo(mx + 3, my + 3); ctx.moveTo(mx + 3, my - 3); ctx.lineTo(mx - 3, my + 3); ctx.stroke();
      } else {
        ctx.fillStyle = mk.k === 'boss' ? '#ffb347' : '#fff3a0';
        ctx.beginPath(); ctx.arc(mx, my, mk.k === 'boss' ? 4 : 2.5, 0, 7); ctx.fill();
      }
    }
    ctx.textAlign = 'left'; ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('スコアの流れ', gx + 6, gy + 12);
    // 凡例（右から順に）。グラフに出てきた印だけを並べて、文字を減らす
    ctx.textAlign = 'right';
    var has = {};
    for (var hm = 0; hm < marks.length; hm++) has[marks[hm].k === 'burst' ? 'burst' : marks[hm].k === 'boss' ? 'boss' : 'fever'] = true;
    var lg = [], rx = gx + gw - 6;
    if (has.boss) lg.push(['●ヌシ', '#ffb347']);
    if (has.fever) lg.push(['●光った', '#fff3a0']);
    if (has.burst) lg.push(['×破裂', '#ff7a8a']);
    for (var li = 0; li < lg.length; li++) {
      ctx.fillStyle = lg[li][1]; ctx.fillText(lg[li][0], rx, gy + 12);
      rx -= ctx.measureText(lg[li][0]).width + 6;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText(Math.floor(tmax) + '秒', gx + gw - 6, gy + gh - 6);
    ctx.textAlign = 'center';
  }

  // しずくの雨：青いもや・斜めの雨すじ・降ってくるしずく（k はフェードの濃さ）
  function rainFx(ctx, W, H, clock, k, rdrops) {
    ctx.fillStyle = 'rgba(20,60,120,' + 0.25 * k + ')';
    ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.strokeStyle = 'rgba(180,220,255,' + 0.25 * k + ')'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var i = 0; i < 40; i++) {
      var rx = (i * 97.3 + clock * 60) % (W + 40) - 20, ry = (i * 53.7 + clock * 700) % (H + 40) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 3, ry + 14);
    }
    ctx.stroke();
    for (var j = 0; j < rdrops.length; j++) {
      var d = rdrops[j], x = d.x, y = d.y;
      ctx.fillStyle = d.gold ? 'rgba(255,225,77,0.25)' : 'rgba(138,216,255,0.2)';
      ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill();
      ctx.fillStyle = d.gold ? '#ffe14d' : '#8ad8ff';
      ctx.beginPath(); ctx.moveTo(x, y - 13);
      ctx.bezierCurveTo(x + 4, y - 6, x + 9, y - 1, x + 9, y + 4);
      ctx.arc(x, y + 4, 9, 0, Math.PI);
      ctx.bezierCurveTo(x - 9, y - 1, x - 4, y - 6, x, y - 13); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(x - 3, y + 2, 2.2, 0, 7); ctx.fill();
    }
  }

  // 森のしずく（アイテム）：ぷるぷる脈打つ顔つきのしずく
  function dropShape(ctx, clock, x, y) {
    var pl = 1 + Math.sin(clock * 8) * 0.08;
    ctx.fillStyle = 'rgba(138,216,255,' + (0.18 + 0.1 * Math.sin(clock * 6)) + ')';
    ctx.beginPath(); ctx.arc(x, y, 30 * pl, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.scale(pl, pl);
    var g = ctx.createRadialGradient(-4, 2, 1, 0, 4, 16);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#8ad8ff'); g.addColorStop(1, '#2a7fc0');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.bezierCurveTo(6, -10, 14, -2, 14, 6);
    ctx.arc(0, 6, 14, 0, Math.PI);
    ctx.bezierCurveTo(-14, -2, -6, -10, 0, -20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    // かお
    ctx.fillStyle = '#123'; ctx.beginPath(); ctx.arc(-4, 6, 1.6, 0, 7); ctx.arc(4, 6, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#123'; ctx.beginPath(); ctx.arc(0, 9, 2.5, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();
  }

  // 流れ星：尾と、回る4つの光のとげ
  function starShape(ctx, clock, trail, x, y) {
    ctx.lineCap = 'round';
    for (var i = 1; i < trail.length; i++) {
      var a = 1 - i / trail.length;
      ctx.strokeStyle = 'rgba(191,224,255,' + a * 0.8 + ')';
      ctx.lineWidth = 6 * a + 1;
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    var tw = 1 + 0.25 * Math.sin(clock * 18);
    ctx.fillStyle = 'rgba(191,224,255,0.25)';
    ctx.beginPath(); ctx.arc(x, y, 26 * tw, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(clock * 3);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (var k = 0; k < 8; k++) {
      var r = k % 2 ? 4 : 15 * tw, an = k * Math.PI / 4;
      if (k === 0) ctx.moveTo(Math.cos(an) * r, Math.sin(an) * r); else ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ふくらみゲージ（傘の上）。o = { cx, gy, gw, gh, gp, pl, sw, swell, plR, locked, feint, wish, big, clock }
  //  gp: GOODの始まり / pl: 黄色（PERFECT）の始まり / sw: いまの位置（すべて見た目上の 0〜1）
  function gauge(ctx, o) {
    var cx = o.cx, gy = o.gy, gw = o.gw, gh = o.gh, gp = o.gp, pl = o.pl, clock = o.clock;
    var inPerfect = o.swell >= o.plR, inGood = o.swell >= 0.45;
    var x0 = cx - gw / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x0 - 2, gy - gh / 2 - 2, gw + 4, gh + 4, (gh + 4) / 2); ctx.fill();
    // GOOD の範囲（黄色の手前）は水色でうっすら。「早い→まあまあ→黄色」と段階が見える
    ctx.fillStyle = 'rgba(138,240,255,0.16)';
    ctx.fillRect(x0 + gw * gp, gy - gh / 2, gw * (pl - gp), gh);
    // 黄色に近づくほど黄色の範囲が明るく脈打つ（「もうすぐ」が分かる）
    var near = Math.max(0, Math.min(1, (o.swell - 0.4) / Math.max(0.05, o.plR - 0.4)));
    var ya = 0.88 + 0.12 * near * (0.6 + 0.4 * Math.sin(clock * (8 + near * 14)));
    // 本番（小さいゲージ）は最初から黄色の範囲をうっすら光らせて、どこが当たりかを先に見せる
    var glow = o.big ? near : Math.max(0.35, near);
    if (glow > 0.2 && !o.locked) {
      ctx.save();
      ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 6 + glow * 10;
      ctx.fillStyle = 'rgba(255,225,77,' + (0.25 * glow) + ')';
      roundRect(ctx, x0 + gw * pl - 2, gy - gh / 2 - 2, gw * (1 - pl) + 4, gh + 4, (gh + 4) / 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = o.wish ? 'rgba(191,224,255,' + (0.3 + 0.15 * Math.sin(clock * 10)) + ')' : 'rgba(255,225,77,' + ya + ')';
    roundRect(ctx, x0 + gw * pl, gy - gh / 2, gw * (1 - pl), gh, gh / 2); ctx.fill();
    // 黄色の範囲は黄色いふちで囲んで、暗い背景でも「ここ」と分かるように
    // 本番（小さいゲージ）では外側に黒いふち＋太い黄色の枠で、列が多くても黄色が一目で分かるように
    if (!o.big) {
      ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 6;
      roundRect(ctx, x0 + gw * pl - 1, gy - gh / 2 - 1, gw * (1 - pl) + 2, gh + 2, (gh + 2) / 2); ctx.stroke();
    }
    ctx.strokeStyle = o.wish ? 'rgba(191,224,255,0.9)' : '#ffe14d'; ctx.lineWidth = o.big ? 2.5 : 3.5;
    roundRect(ctx, x0 + gw * pl - (o.big ? 0 : 1), gy - gh / 2 - (o.big ? 0 : 1), gw * (1 - pl) + (o.big ? 0 : 2), gh + (o.big ? 0 : 2), gh / 2 + (o.big ? 0 : 1)); ctx.stroke();
    ctx.fillStyle = o.locked ? '#777' : inPerfect ? (Math.floor(clock * 20) % 2 ? '#ffffff' : '#ff9d2e') : inGood ? '#8af0ff' : '#ff8fa3';
    roundRect(ctx, x0, gy - gh / 2, gw * o.sw, gh, gh / 2); ctx.fill();
    // デモ・練習の大きなゲージでは、黄色の中に「ここ」と書いて的をはっきり
    if (o.big && !inPerfect && !o.locked && !o.wish) {
      var yw = gw * (1 - pl), fs = Math.min(gh - 3, 14);
      if (yw > fs * 2.2) {
        ctx.font = 'bold ' + fs + 'px sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#5a3a00';
        ctx.fillText('ここ', x0 + gw * pl + yw / 2, gy + fs * 0.36);
      }
    }
    // 目印
    ctx.fillStyle = 'rgba(138,240,255,0.55)';
    ctx.fillRect(x0 + gw * gp, gy - gh / 2, 1.5, gh);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(x0 + gw * pl - 1, gy - gh / 2 - 3, 2, gh + 6);
    ctx.textAlign = 'center';
    // 文字はゲージの太さに合わせて上へ（太いゲージと重ならないように）
    var ly = gy - Math.max(12, gh / 2 + 5);
    if (inPerfect && !o.locked && !o.feint) {
      // 黄色の瞬間：ゲージのまわりも光らせて「いま！」
      ctx.strokeStyle = 'rgba(255,225,77,' + (0.6 + 0.4 * Math.sin(clock * 30)) + ')'; ctx.lineWidth = 2;
      roundRect(ctx, x0 - 4, gy - gh / 2 - 4, gw + 8, gh + 8, (gh + 8) / 2); ctx.stroke();
      ctx.font = 'bold 19px sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.strokeText('いま！', cx, ly);
      ctx.fillStyle = '#ffe14d'; ctx.fillText('いま！', cx, ly);
    } else {
      ctx.font = 'bold ' + Math.round(13 + o.swell * 4) + 'px sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      var gl = o.locked ? 'もうムリ' : 'ヒッ…';
      ctx.strokeText(gl, cx, ly);
      ctx.fillStyle = o.locked ? '#aaa' : '#fff';
      ctx.fillText(gl, cx, ly);
    }
  }

  window.HicDraw = {
    roundRect: roundRect, confetti: confetti, finger: finger,
    miniMush: miniMush, firefly: firefly, histGraph: histGraph,
    rainFx: rainFx, dropShape: dropShape, starShape: starShape, gauge: gauge
  };
})();
