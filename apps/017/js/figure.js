// 人物を描く。座標は「水面から離れる向きがプラス」。向きの反転は呼ぶ側の scale で行う
window.Figure = (function () {
  'use strict';
  const INK = '#2b2440', TAU = Math.PI * 2, COL = window.DATA.COL;
  const SHX = 22, SHY = 146, HPX = 11, HPY = 88, ARM = 45, LEG = 42;

  function joint(ax, ay, bx, by, l, side) {
    const dx = bx - ax, dy = by - ay, raw = Math.hypot(dx, dy) || 0.01;
    const d = Math.min(raw, l * 2 - 0.01);
    const a = Math.acos(Math.max(-1, Math.min(1, d / (2 * l)))), base = Math.atan2(dy, dx);
    const l1 = raw > l * 2 ? raw / 2 : l;
    const e1 = [ax + Math.cos(base + a) * l1, ay + Math.sin(base + a) * l1];
    const e2 = [ax + Math.cos(base - a) * l1, ay + Math.sin(base - a) * l1];
    return side * e1[0] - e1[1] * 0.35 > side * e2[0] - e2[1] * 0.35 ? e1 : e2;
  }
  function line(c, pts, w, col) {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();
  }
  function blob(c, x, y, rx, ry, fill, lw) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
  }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }

  function leg(c, foot, side, look, shoeCol) {
    const h = [side * HPX, HPY], an = [foot[0], foot[1] + 8], k = joint(h[0], h[1], an[0], an[1], LEG, side);
    line(c, [h, k, an], 21, INK); line(c, [h, k, an], 15.5, look.bottom);
    blob(c, foot[0] + side * 4, foot[1] + 6.5, 14, 7.5, shoeCol, 3);
  }
  // 手袋。close：もう片方の手袋と重なりそうなとき。白いふちをはさんで、2つを別々に見せる
  function mitt(c, hand, glove, close) {
    if (close) blob(c, hand[0], hand[1], 16, 16, '#fff');
    blob(c, hand[0], hand[1], 11.5, 11.5, glove, 3);
  }
  // 腕は服と肌の色のまま。手袋の色は袖口（手首の帯）にだけつけて、どの腕の手かをたどれるようにする
  // cross（0〜1）：両手が左右逆の度合い。少しだけ細くして、下の胴を見やすくする　bold：胴の前を通る腕。輪郭を太くする
  // edge（0〜1）：手が顔や胴に近い度合い。ひじから先のまわりに白いふちをはさみ、顔・服と腕を見分けやすくする
  function arm(c, hand, side, look, glove, cross, close, bold, edge) {
    const s = [side * SHX, SHY - 3], e = joint(s[0], s[1], hand[0], hand[1], ARM, side), w = 12.5 - 2 * cross, rim = bold ? 8.5 : 5.5;
    if (edge > 0) { line(c, [mix(e, hand, 0.15), hand], w + rim + 6 * edge, '#f6fcff'); blob(c, hand[0], hand[1], 13 + 3 * edge, 13 + 3 * edge, '#f6fcff'); }
    line(c, [s, e, hand], w + rim, INK); line(c, [s, e, hand], w, look.skin); line(c, [s, e], w, look.top);
    const dx = e[0] - hand[0], dy = e[1] - hand[1], d = Math.hypot(dx, dy) || 1, at = function (k) { return [hand[0] + dx / d * k, hand[1] + dy / d * k]; };
    c.lineCap = 'butt'; line(c, [at(6), at(23)], w + rim, INK); line(c, [at(6), at(20.5)], w + 1, glove); c.lineCap = 'round';
    mitt(c, hand, glove, close);
  }

  function torso(c, look, o) {
    c.beginPath(); c.moveTo(-26, 150); c.quadraticCurveTo(0, 160, 26, 150);
    c.lineTo(20, 84); c.quadraticCurveTo(0, 78, -20, 84); c.closePath();
    c.fillStyle = look.top; c.fill();
    if (o.halo) { c.fillStyle = 'rgba(38,92,150,.2)'; c.fill(); } // 水の中の自分は、胴だけ少し水の色にする。同じ色のそでが胴の前や横に来ても、腕の形を追えるように
    c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    const back = o.eyes === 'back';
    if (look.acc === 'tie' && !back) {
      c.fillStyle = '#c9372c'; c.beginPath(); c.moveTo(-5, 152); c.lineTo(5, 152); c.lineTo(3, 144); c.lineTo(7, 110); c.lineTo(0, 101); c.lineTo(-7, 110); c.lineTo(-3, 144); c.closePath(); c.fill();
    } else if (look.acc === 'apron') {
      c.fillStyle = '#fffaf0';
      if (back) { c.fillRect(-20, 97, 40, 6); blob(c, -7, 100, 8, 5, '#fffaf0', 2); blob(c, 7, 100, 8, 5, '#fffaf0', 2); }
      else { c.beginPath(); c.moveTo(-13, 138); c.lineTo(13, 138); c.lineTo(18, 80); c.lineTo(-18, 80); c.closePath(); c.fill(); }
    } else if (look.acc === 'coat') {
      c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-21, 102); c.lineTo(21, 102); c.stroke();
      if (!back) { line(c, [[-12, 152], [0, 128], [12, 152]], 3, INK); blob(c, 0, 118, 2.5, 2.5, INK); blob(c, 0, 92, 2.5, 2.5, INK); }
    } else if (look.acc === 'band') {
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-21, 106, 42, 5);
    }
    if (o.badge) {
      // 社員証：たて長の札。上に留め具と色の帯、下に文字に見える横線2本（まん中に丸を置くと、旗に見える）
      const gold = o.badge !== true;
      c.fillStyle = INK; c.fillRect(12, 137, 4, 5);
      c.beginPath(); c.rect(7.5, 119, 13, 18); c.fillStyle = gold ? o.badge : '#fff'; c.fill();
      c.fillStyle = gold ? '#a86a00' : '#3f8447'; c.fillRect(7.5, 131, 13, 6);
      c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = INK; c.fillRect(10, 126.5, 8, 1.8); c.fillRect(10, 122.6, 5.5, 1.8);
    }
  }

  function face(c, look, o) {
    const m = o.mood || 'normal', py = o.eyes === 'down' ? -3.2 : 0.6 - 3.8 * (o.gaze || 0);
    const blink = o.blink && m !== 'panic' && m !== 'shock' && m !== 'sus'; // あせった顔・おどろいた顔では、まばたきしない（閉じた目が笑顔に見えて、ズレたことが伝わらないため）
    blob(c, -19, -9, 5.5, 3.5, 'rgba(240,100,90,.32)'); blob(c, 19, -9, 5.5, 3.5, 'rgba(240,100,90,.32)');
    c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
    if (m === 'happy' || m === 'sip' || blink) {
      const up = m === 'happy' ? 5 : -4;
      [-11, 11].forEach(function (x) { c.beginPath(); c.moveTo(x - 6, 0); c.quadraticCurveTo(x, up * 1.6, x + 6, 0); c.stroke(); });
    } else {
      const big = m === 'shock' || m === 'panic';
      [-11, 11].forEach(function (x) {
        blob(c, x, 1, big ? 9.5 : 7.5, big ? 10.5 : 8.5, '#fff', 2.2);
        blob(c, x, 1 + py, big ? 2.6 : 4.2, big ? 2.6 : 4.8, INK);
        if (m === 'sus') { c.fillStyle = look.skin; c.fillRect(x - 9, 3, 18, 9); line(c, [[x - 8, 3], [x + 8, 3]], 2.6, INK); }
      });
      if (m === 'sus') { line(c, [[-19, 13], [-5, 8]], 3, INK); line(c, [[19, 13], [5, 8]], 3, INK); }
      if (big) { line(c, [[-17, 17], [-7, 18]], 2.6, INK); line(c, [[17, 17], [7, 18]], 2.6, INK); }
    }
    if (o.shade) { // ぴったりが続くと、自分だけサングラスになる
      line(c, [[-29, 5], [29, 5]], 3.2, INK);
      [-11, 11].forEach(function (x) {
        c.beginPath(); c.moveTo(x - 10, 8); c.lineTo(x + 10, 8); c.lineTo(x + 8, -5); c.quadraticCurveTo(x, -11, x - 8, -5); c.closePath();
        c.fillStyle = '#17132a'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
        line(c, [[x - 5, 4], [x - 1, -3]], 2.4, 'rgba(255,255,255,.75)');
      });
      c.strokeStyle = INK; c.lineWidth = 3;
    }
    if (m === 'puff') { // ほっぺをふくらませる
      line(c, [[-19, 15], [-5, 9]], 3.2, INK); line(c, [[19, 15], [5, 9]], 3.2, INK);
      blob(c, -20, -12, 10.5, 9.5, '#ff9d8c', 2.4); blob(c, 20, -12, 10.5, 9.5, '#ff9d8c', 2.4);
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-5, -17); c.quadraticCurveTo(0, -11, 5, -17); c.stroke();
    } else if (m === 'shock') blob(c, 0, -17, 6.5, 8.5, '#8c2f35', 2.5);
    else if (m === 'panic') line(c, [[-9, -16], [-4.5, -13], [0, -17], [4.5, -13], [9, -16]], 2.8, INK);
    else if (m === 'sus') line(c, [[-6, -15], [6, -16]], 3, INK);
    else if (m === 'happy') { c.beginPath(); c.moveTo(-8, -12); c.quadraticCurveTo(0, -25, 8, -12); c.closePath(); c.fillStyle = '#8c2f35'; c.fill(); c.stroke(); }
    else if (m !== 'sip') { c.beginPath(); c.moveTo(-6, -14); c.quadraticCurveTo(0, -18, 6, -14); c.stroke(); }
    if (m === 'panic') { c.fillStyle = '#7fd4ff'; c.beginPath(); c.moveTo(27, 18); c.quadraticCurveTo(35, 5, 27, 4); c.quadraticCurveTo(20, 5, 27, 18); c.fill(); }
  }

  function head(c, look, o, tilt) {
    c.save(); c.translate(0, 156); c.rotate(tilt || 0); c.translate(0, 31);
    const back = o.eyes === 'back', st = look.style;
    if (st === 'bun') blob(c, 0, 35, 13, 12, look.hair, 3);
    line(c, [[0, -34], [0, -26]], 15, INK); line(c, [[0, -36], [0, -26]], 10, look.skin);
    blob(c, -31, -2, 6, 8, look.skin, 2.8); blob(c, 31, -2, 6, 8, look.skin, 2.8);
    blob(c, 0, 0, 31, 30, back ? look.hair : look.skin, 3);
    if (!back) {
      // 髪は頭の上半分にかぶせる
      c.beginPath(); c.moveTo(32, 4); c.arc(0, 1, 32, 0.05, Math.PI - 0.05);
      if (st === 'short') { c.lineTo(-25, 14); c.lineTo(-13, 19); c.lineTo(-7, 13); c.lineTo(4, 20); c.lineTo(12, 14); c.lineTo(25, 16); }
      else { c.quadraticCurveTo(-24, 18, -4, 20); c.quadraticCurveTo(20, 20, 32, 4); }
      c.closePath(); c.fillStyle = look.hair; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
      face(c, look, o);
      if (look.stache) { blob(c, -7, -10, 8.5, 4.2, look.hair, 2); blob(c, 7, -10, 8.5, 4.2, look.hair, 2); }
      if (look.glass) {
        c.strokeStyle = '#d9a520'; c.lineWidth = 2.8;
        [-11, 11].forEach(function (x) { c.beginPath(); c.arc(x, 1, 11, 0, TAU); c.fillStyle = 'rgba(190,235,255,.28)'; c.fill(); c.stroke(); });
        line(c, [[-22, 2], [-30, 4]], 2.8, '#d9a520'); line(c, [[22, 2], [30, 4]], 2.8, '#d9a520');
      }
    }
    if (look.acc === 'band') line(c, [[-28, 15], [0, 21], [28, 15]], 6, '#ffd23f');
    if (st === 'beanie') {
      c.beginPath(); c.moveTo(33, 12); c.bezierCurveTo(31, 46, -31, 46, -33, 12); c.quadraticCurveTo(0, 20, 33, 12);
      c.fillStyle = '#ef5b4c'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      line(c, [[-30, 15], [0, 19], [30, 15]], 7, '#fff3e0'); blob(c, 0, 41, 8, 8, '#fff3e0', 2.5);
    }
    if (st === 'cap') {
      c.beginPath(); c.moveTo(35, 14); c.bezierCurveTo(36, 42, -34, 44, -35, 14); c.quadraticCurveTo(0, 22, 35, 14);
      c.fillStyle = '#8a6a3f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      if (!back) { c.beginPath(); c.ellipse(0, 16, 27, 6, 0, 0, TAU); c.fillStyle = '#6d522f'; c.fill(); c.stroke(); }
    }
    // ポーズ図鑑のごほうび。髪型やぼうしの上にのせる
    if (o.hat === 'flower') {
      for (let i = 0; i < 5; i++) blob(c, 23 + Math.cos(i * TAU / 5) * 6.5, 24 + Math.sin(i * TAU / 5) * 6.5, 5, 5, '#fff', 2);
      blob(c, 23, 24, 4.5, 4.5, '#ffd23f', 1.5);
    } else if (o.hat === 'crown') {
      const b = { bun: 43, beanie: 45, cap: 34 }[st] || 27;
      c.beginPath(); [[-17, b], [-19, b + 17], [-9, b + 8], [0, b + 19], [9, b + 8], [19, b + 17], [17, b]].forEach(function (q) { c.lineTo(q[0], q[1]); }); c.closePath();
      c.fillStyle = '#ffd23f'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); blob(c, 0, b + 5, 2.8, 2.8, '#d8412f');
    }
    c.restore();
    if (look.acc === 'scarf') { line(c, [[-15, 154], [15, 154]], 13, INK); line(c, [[-15, 154], [15, 154]], 8.5, '#ffd23f'); line(c, [[12, 152], [17, 128]], 11, INK); line(c, [[12, 152], [17, 128]], 7, '#ffd23f'); }
  }

  function mug(c, x, y, style) {
    // 手袋にかくれず、何を飲んでいるか分かる大きさにする
    c.save(); c.translate(x, y); c.scale(1.45, 1.45); c.lineWidth = 2.1; c.strokeStyle = INK;
    c.beginPath(); c.arc(11, 0, 6, 0, TAU); c.stroke();
    c.beginPath(); c.rect(-11, -10, 21, 20); c.fillStyle = style ? style[1] : '#fff'; c.fill(); c.stroke();
    if (style) { c.fillStyle = style[2]; c.fillRect(-9.9, -5, 18.8, 5); }
    c.fillStyle = '#6b3f24'; c.fillRect(-9.9, 4.8, 18.8, 4.1); c.restore();
  }

  // 白いふちどり。人物より先に、ひとまわり太い形を白で描いておく（水面より上には出さない）
  function halo(c, look, p, lh, rh, cross) {
    const col = '#f6fcff', st = look.style;
    c.save(); c.beginPath(); c.rect(-400, 0, 800, 600); c.clip();
    [[p.lf, -1], [p.rf, 1]].forEach(function (q) {
      const f = q[0], s = q[1], h = [s * HPX, HPY], an = [f[0], f[1] + 8];
      line(c, [h, joint(h[0], h[1], an[0], an[1], LEG, s), an], 29, col); blob(c, f[0] + s * 4, f[1] + 6.5, 19.5, 13, col);
    });
    c.beginPath(); c.moveTo(-26, 150); c.quadraticCurveTo(0, 160, 26, 150); c.lineTo(20, 84); c.quadraticCurveTo(0, 78, -20, 84); c.closePath();
    c.lineWidth = 11; c.strokeStyle = col; c.stroke();
    [[lh, -1], [rh, 1]].forEach(function (q) {
      const h = q[0], s = [q[1] * SHX, SHY - 3];
      line(c, [s, joint(s[0], s[1], h[0], h[1], ARM, q[1]), h], 26 - 2 * cross, col); blob(c, h[0], h[1], 17, 17, col);
    });
    c.translate(0, 156); c.rotate(p.tilt || 0); c.translate(0, 31);
    blob(c, -31, -2, 11.5, 13.5, col); blob(c, 31, -2, 11.5, 13.5, col); blob(c, 0, 0, 36.5, 37, col);
    if (st === 'bun') blob(c, 0, 35, 18.5, 17.5, col);
    if (st === 'beanie') { blob(c, 0, 20, 36, 23, col); blob(c, 0, 41, 13, 13, col); }
    if (st === 'cap') blob(c, 0, 19, 40, 22, col);
    c.restore();
  }

  function draw(c, look, p, o) {
    o = o || {};
    let lh = p.lh, rh = p.rh;
    const k = o.sip || 0;
    if (k > 0) { rh = mix(rh, [21, 165], k); lh = mix(lh, [-36, 98], k); }
    c.save(); c.translate(p.x || 0, 0); c.lineJoin = 'round'; c.lineCap = 'round';
    const cross = o.halo ? Math.max(0, Math.min(1, (lh[0] - rh[0]) / 30)) : 0; // 両手が左右逆の度合い（下の自分だけ）
    if (o.halo) halo(c, look, p, lh, rh, cross);
    else if (o.rim) { // お手本の手と、上げた足にだけ白いふちをつけて、背景から見分けやすくする
      const w = 'rgba(255,255,255,.85)'; blob(c, lh[0], lh[1], 16, 16, w); blob(c, rh[0], rh[1], 16, 16, w);
      if (o.feet) [[p.lf, -1], [p.rf, 1]].forEach(function (q) { if (q[0][1] > 12) blob(c, q[0][0] + q[1] * 4, q[0][1] + 6.5, 18.5, 12, w); });
    }
    leg(c, p.lf, -1, look, o.feet ? COL.lf : look.shoe);
    leg(c, p.rf, 1, look, o.feet ? COL.rf : look.shoe);
    // はっきり交差したら、胴の前を通すのは片腕だけ（o.front：先に動かす手）。もう片方は胴のうしろへまわし、胸の前で2本が重ならないようにする
    // どちらも顔のうしろを通し、いちばん手前に手袋だけを描き直す
    const thru = cross > 0.4, close = !!o.halo && k <= 0.3 && Math.hypot(lh[0] - rh[0], lh[1] - rh[1]) < 32;
    const first = o.front === 'rh' ? 1 : -1, rear = first > 0 ? lh : rh;
    const chest = Math.abs(rear[0]) < 30 && rear[1] > 76 && rear[1] < 154; // うしろの腕の手が胴の上にあるときは、手袋だけが浮いて見えないよう、腕も前に描く
    // 下の自分だけ：手が顔（中心 0,187）か胴に近いほど 1 に近づく。少しずつ変えて、ふちが急に出たり消えたりしないようにする
    const edgeOf = function (h) {
      if (!o.halo || k > 0.3) return 0;
      const head = Math.hypot(h[0], h[1] - 187), body = Math.hypot(h[0], Math.max(0, 84 - h[1], h[1] - 156));
      return Math.max(0, Math.min(1, Math.max((64 - head) / 12, (46 - body) / 10)));
    };
    const cross1 = function (side, bold) { const h = side < 0 ? lh : rh; arm(c, h, side, look, side < 0 ? COL.lh : COL.rh, bold ? 0 : cross, false, bold, edgeOf(h)); };
    if (thru && !chest) cross1(-first, false);
    torso(c, look, o);
    if (thru) { if (chest) cross1(-first, false); cross1(first, true); }
    // 交差していなくても、体の反対側までのばした腕は顔のうしろを通す（顔と表情をかくさない）
    const farL = !thru && lh[0] > 6, farR = !thru && rh[0] < -6;
    if (farL) cross1(-1, !!o.halo);
    if (farR) cross1(1, !!o.halo);
    head(c, look, o, p.tilt);
    if (o.prop) { // 飲んでいるあいだは左手に持ちかえる
      const h = o.prop.l === 'lh' || k > 0.3 ? lh : rh;
      c.save(); c.translate(h[0], h[1]); window.Prop.draw(c, o.prop.kind, o.t); c.restore();
    }
    if (thru || farL) mitt(c, lh, COL.lh, close); else arm(c, lh, -1, look, COL.lh, cross, close, false, edgeOf(lh));
    if (k > 0.3) mug(c, rh[0] - 21, rh[1] + 1, o.mug);
    if (thru || farR) mitt(c, rh, COL.rh, close); else arm(c, rh, 1, look, COL.rh, cross, close, false, edgeOf(rh));
    c.restore();
  }
  // ひじの位置（お客さまの頭の横に出すしるしが、腕に重ならない所を選ぶため）
  function elbow(hand, side) { return joint(side * SHX, SHY - 3, hand[0], hand[1], ARM, side); }
  return { draw: draw, elbow: elbow, SHX: SHX, SHY: SHY, HPX: HPX, HPY: HPY };
})();
