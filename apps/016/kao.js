/* 水面にうつる巨人の顔:手をとめると、のぞきこんでいる自分がうつる。鼻をつつくと、くしゃみ */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, PX = 320, U = 108, SIZE = .25, NOSE = .22, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const INK = '#2a1a14', SKIN = '#fff0d8', HAIR = '#4a2a1c';
  let a = 0, keep = 0, n = 0, nT = 0, ach = -1, mouth = 0, eye = 1, tw = 0, T = 0, lx = 0, ly = 0, grow = 0, said = '', saidT = 0, cv = null, worn = null, drinking = false;

  /* o.drink: のんでいる / o.show: 静かな水面 / o.block: ほかの出しもの中 / o.sleep: 昼寝 / o.x, o.y: 見ている方向(-1〜1) */
  function update(dt, o) {
    T += dt; keep -= dt; saidT -= dt; nT -= dt; tw = Math.max(0, tw - dt * 1.8); if (nT <= 0 && ach < 0) n = 0;
    let ev = ''; if (o.block || o.drink) { ach = -1; keep = 0; }
    if (ach >= 0) { const was = ach; ach += dt; if (was < 1.1 && ach >= 1.1) { ev = 'blast'; said = 'はっくしょん!'; saidT = 1.5; takeOff(); } if (ach > 2.3) { ach = -1; n = 0; keep = 3; } }
    const want = o.drink || (!o.block && (o.show || keep > 0 || ach >= 0)) ? 1 : 0, near = (v, to, s) => v + (to - v) * Math.min(1, dt * s);
    const was = a; a = near(a, want, want ? 4.2 : 4.6); if (!want && a < .01) a = 0; // うすい間はシミに見えるので、さっと出して、さっと消す
    if (a > .45 && was <= .45 && !o.drink && ach < 0 && saidT <= 0) { said = 'うつった 巨人(きみ)の顔'; saidT = 2.6; }
    drinking = !!o.drink; grow = near(grow, o.drink ? 1 : 0, o.drink ? 2.2 : 1.6);
    mouth = near(mouth, o.drink ? (o.bite < .6 ? 1.1 : .3) : ach < 0 ? 0 : ach < 1.1 ? .25 + ach * .4 : ach < 1.6 ? 1.1 : .1, 14);
    eye = near(eye, ach >= 0 || o.sleep || Math.sin(T * .9) > .988 ? 0 : o.drink ? .6 : 1, 16);
    lx = near(lx, clamp(o.x, -1, 1), 6); ly = near(ly, clamp(o.y, -1, 1), 6);
    if (worn && ((worn.t -= dt) <= 0 || a < .1)) takeOff();
    return ev;
  }
  function takeOff() { if (worn && worn.k.goal === worn.at) worn.k.goal = null; worn = null; } // 結婚式などで立つ場所が変わっていたら、そのままにする
  const seen = () => a > .45, onNose = (x, y) => seen() && ach < 0 && Math.hypot(x - .5, y - .5 - NOSE * SIZE) < .078;
  function touch() { if (a > .3) keep = Math.max(keep, 2.6); } // さわっても、すぐには消えない
  function tickle() {
    n++; nT = 5; tw = 1; keep = 4.5;
    if (n >= 3) { ach = 0; said = 'は… は…'; saidT = 1.1; return 'inhale'; }
    said = n === 1 ? 'むずっ' : 'むず むず…'; saidT = 1.3; return 'muzu';
  }
  /* 顔の上に絵をかいたとき。場所によって、ぼうし・めがね・ヒゲになる */
  function wear(k) {
    if (!seen() || ach >= 0) return ''; const x = (k.x - .5) / SIZE, y = (k.y - .5) / SIZE; if (Math.abs(x) > .75 || y < -1.3 || y > 1.1) return '';
    takeOff(); k.goal = [k.x, k.y]; worn = { k, t: 9, at: k.goal }; keep = 9; return y < -.42 ? 'ぼうし' : y < .12 ? 'めがね' : y < .72 ? 'ヒゲ' : 'ちょうネクタイ';
  }
  function gulp(i) { said = ['ごくっ', 'ごくっ', 'ごくごく', 'ぷはーっ'][i] || 'ごくっ'; saidT = .4; } // のみほすときの、ひと口ごと
  function reset() { keep = 0; ach = -1; n = 0; saidT = 0; takeOff(); }
  function gone() { reset(); a = grow = mouth = 0; drinking = false; } // 飲みおわったら顔も消す(つぎの一杯の最初に、うつり残らないように)

  /* 大きさ1の顔。o: { eye, mouth, tw, lx, ly, red } */
  function art(g, o) {
    const oval = (x, y, rx, ry, col, w) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = col; g.fill(); if (w) { g.lineWidth = w; g.stroke(); } };
    g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
    oval(0, -.1, .97, .98, HAIR, .07); // うしろ髪
    for (const m of [-1, 1]) oval(m * .84, .16, .15, .2, SKIN, .06);
    oval(0, .12, .8, .82, SKIN, .06);
    g.fillStyle = HAIR; g.beginPath(); g.moveTo(-.84, .02); g.bezierCurveTo(-.95, -1, .95, -1, .84, .02); g.quadraticCurveTo(.7, -.12, .62, -.36); g.quadraticCurveTo(.44, -.18, .2, -.42); g.quadraticCurveTo(.02, -.2, -.2, -.42); g.quadraticCurveTo(-.42, -.18, -.62, -.36); g.quadraticCurveTo(-.7, -.12, -.84, .02); g.closePath(); g.fill();
    g.lineWidth = .09; g.strokeStyle = HAIR; g.beginPath(); g.moveTo(-.02, -.98); g.quadraticCurveTo(-.02, -1.24, .2, -1.26); g.moveTo(.02, -.98); g.quadraticCurveTo(-.1, -1.16, -.26, -1.16); g.stroke(); g.strokeStyle = INK; // ねぐせ
    for (const m of [-1, 1]) {
      oval(m * .5, .34, .15, .1, '#ffab9c');
      const x = m * .33, y = .02;
      if (o.eye > .25) { oval(x, y, .15, .17 * o.eye, '#fff', .045); oval(x + o.lx * .06, y + o.ly * .06, .075, Math.min(.09, .13 * o.eye), INK); oval(x + o.lx * .06 + .025, y + o.ly * .06 - .035, .024, .024, '#fff'); }
      else { g.lineWidth = .055; g.beginPath(); g.arc(x, y - .02, .13, .25, Math.PI - .25); g.stroke(); }
      g.lineWidth = .06; g.beginPath(); g.moveTo(x - .13, -.24 - (o.mouth > .2 && m < 0 ? .06 : 0)); g.quadraticCurveTo(x, -.31 - o.mouth * .05, x + .13, -.24 - (o.mouth > .2 && m > 0 ? .06 : 0)); g.stroke();
    }
    if (o.mouth > .08) { oval(0, .6 + o.mouth * .03, .12 + o.mouth * .12, .04 + o.mouth * .19, '#8c2a3a', .05); if (o.mouth > .5) oval(0, .7 + o.mouth * .03, .13, .07, '#f08a8a'); }
    else { g.lineWidth = .055; g.beginPath(); g.arc(0, .46, .17, .35, Math.PI - .35); g.stroke(); }
    const q = Math.sin(o.tw * 26) * o.tw; g.translate(q * .06, NOSE); g.scale(1 + Math.abs(q) * .3, 1 - Math.abs(q) * .12); oval(0, 0, .17, .135, o.red ? '#ff7f6b' : '#ffc2a4', .05); oval(-.05, -.045, .045, .03, 'rgba(255,255,255,.8)');
    g.restore();
  }
  function draw(c, cx, cy, r, dpr, night) { // 横に細く切って、ゆらゆらさせる
    if (a <= 0) return;
    if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = PX; }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, PX, PX); g.translate(PX / 2, PX / 2 + 10); g.scale(U, U);
    art(g, { eye, mouth, tw: Math.max(tw, ach >= 0 && ach < 1.1 ? .5 : 0), lx, ly, red: n > 1 || ach >= 0 });
    const D = r * 2 * SIZE / U * PX * (1 + grow * .45 + (ach >= 0 && ach < 1.1 ? ach * .06 : 0)), X = cx - D / 2, Y = cy - D / 2 - D * 10 / PX, N = 32, h = PX / N, snap = v => Math.round(v * dpr) / dpr, amp = r * (.011 + (1 - a) * .05 + (ach > 1.1 ? .05 : 0));
    c.save(); const nt = clamp(night, 0, 1), halo = c.createRadialGradient(cx, cy, r * .2, cx, cy, r * .74); // 顔のうしろの明るい照り返し。水面の汚れではなく、うつりこみだと分かるように
    halo.addColorStop(0, 'rgba(255,226,170,.62)'); halo.addColorStop(.62, 'rgba(255,226,170,.34)'); halo.addColorStop(1, 'rgba(255,226,170,0)'); c.globalAlpha = a * (1 - nt * .5); c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, r * .74, 0, TAU); c.fill();
    c.globalAlpha = a * (.8 - nt * .2);
    for (let i = 0; i < N; i++) { const y0 = snap(Y + D * i / N), y1 = snap(Y + D * (i + 1) / N); if (y1 > y0) c.drawImage(cv, 0, i * h, PX, h, X + Math.sin(T * 2 + i * .42) * amp, y0, D, y1 - y0); }
    c.restore();
  }
  function over(cx, cy, r, x0, x1) { /* 出した札の四角を返す(吹き出しがよける)。出していなければ null */ return !(saidT > 0 && a > .3) ? null : CW.town.label(said, cx, cy + r * (drinking ? 1.04 : .5), ach >= 1.1 ? '#d23c26' : '#ffd24a', ach >= 1.1 ? '#ffffff' : INK, x0, x1); }
  CW.kao = { gulp, gone, update, seen, onNose, touch, tickle, wear, reset, art, draw, over, alpha: () => a };
})(window.CW);
