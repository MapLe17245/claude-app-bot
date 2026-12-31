'use strict';
// ===== 町の描画 =====
const TAU = Math.PI * 2;
const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","BIZ UDPGothic","Yu Gothic UI",sans-serif';
const cv = document.getElementById('town'), g = cv.getContext('2d');
const bgC = document.createElement('canvas'), shC = document.createElement('canvas'), shX = shC.getContext('2d');
let W = 0, H = 0, DPR = 1;
const L = { cx: 0, cy: 0, rx: 1, ry: 1, hz: 0, s: 1, bot: 0, wx: 1 };

const toX = x => L.cx + x * L.rx;
const toY = y => L.cy + y * L.ry;
const sizeAt = y => L.s * (1 + y * .15);

function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function box(c, col, x, y, w, h, r) { c.fillStyle = col; rr(c, x, y, w, h, r || 0); c.fill(); }
function ball(c, col, x, y, r) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function oval(c, col, x, y, a, b) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
function poly(c, col, pts) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); }
function seg(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function heart(c, col, x, y, s) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y + s);
  c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4);
  c.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); c.fill();
}
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// ---------- 背景（作り置き） ----------
function zebra(b, x1, y1, x2, y2, w, col) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy * w / 2, py = ux * w / 2;
  const n = Math.max(3, Math.round(len / .15)), st = len / n;
  for (let i = 0; i < n; i++) {
    const a = i * st + st * .22, e = a + st * .56;
    const ax = x1 + ux * a, ay = y1 + uy * a, bx = x1 + ux * e, by = y1 + uy * e;
    poly(b, col, [toX(ax + px), toY(ay + py), toX(bx + px), toY(by + py), toX(bx - px), toY(by - py), toX(ax - px), toY(ay - py)]);
  }
}

// 道の質感：タイヤの通ったあと・はしの影・アスファルトのつぶ・ふち石の光
function drawAsphalt(b, hz, xl, xr, yt, yb) {
  const R = rng(501), w = xr - xl, h = yb - yt, bot = Math.min(H, L.bot + 20);
  b.save();
  b.fillStyle = 'rgba(255,255,255,.04)';
  for (const u of [.15, .33, .67, .85]) { b.fillRect(0, yt + h * u - h * .035, W, h * .07); b.fillRect(xl + w * u - w * .025, hz, w * .05, H - hz); }
  b.fillStyle = 'rgba(16,14,36,.2)'; // 歩道の段差が、道に落とす影
  b.fillRect(0, yt, xl, 5); b.fillRect(xr, yt, W - xr, 5); b.fillRect(xl, hz, 4, yt - hz); b.fillRect(xl, yb, 4, H - yb);
  b.fillStyle = 'rgba(255,255,255,.4)'; // ふち石の、光のあたる角
  b.fillRect(0, yt - 4, xl, 1.3); b.fillRect(xr, yt - 4, W - xr, 1.3); b.fillRect(0, yb + 2.7, xl, 1.3); b.fillRect(xr, yb + 2.7, W - xr, 1.3);
  for (let i = 0, n = Math.min(700, W * (bot - hz) / 260); i < n; i++) {
    const x = R() * W, y = hz + R() * (bot - hz), q = .5 + R() * .8, lit = R() > .45;
    if ((x < xl + 3 || x > xr - 3) && (y < yt + 3 || y > yb - 3)) continue; // 歩道の上には置かない
    b.fillStyle = lit ? 'rgba(255,255,255,.13)' : 'rgba(16,14,36,.2)'; b.fillRect(x, y, q * 1.6, q);
  }
  b.restore();
}

const SHOPS = []; // 建物の位置（タップ用）
function drawBG(stage) {
  bgC.width = Math.max(1, W * DPR); bgC.height = Math.max(1, H * DPR);
  const b = bgC.getContext('2d');
  b.setTransform(DPR, 0, 0, DPR, 0, 0);
  const hz = L.hz, R = rng(77 + stage * 13);
  const ths = [
    { s1: '#7cc9ef', s2: '#fbeecb', walk: '#dccfb6', tile: '#cdbfa3', road: '#5b5d73', line: '#f7f4ea', curb: '#b5a78c' },
    { s1: '#15123a', s2: '#7a3b78', walk: '#6c6790', tile: '#5f5a83', road: '#33324f', line: '#d9d6f2', curb: '#4b4770' },
    { s1: '#05060f', s2: '#1c1f3d', walk: '#b9b7c4', tile: '#aaa8b6', road: '#6f6e80', line: '#fffce6', curb: '#93919f' },
    { s1: '#0d5c9e', s2: '#5fcfdc', walk: '#e6d3a0', tile: '#d9c48e', road: '#3d7288', line: '#f4fbff', curb: '#c9b27c' }
  ], dk = dusk && stage === 0, th = dk ? DUSK_TH : ths[stage];
  const sky = b.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, th.s1); sky.addColorStop(1, th.s2);
  b.fillStyle = sky; b.fillRect(0, 0, W, hz + 2);

  if (stage === 0) {
    drawSun(b);
    oval(b, dk ? '#b98a86' : '#a9cf9a', W * .2, hz + 6, W * .42, 42); oval(b, dk ? '#a37684' : '#93c08a', W * .85, hz + 8, W * .4, 34);
  } else if (stage === 3) {
    oval(b, '#3fa3bd', W * .25, hz + 6, W * .45, 46); oval(b, '#3795b3', W * .85, hz + 8, W * .4, 58);
  } else {
    for (let i = 0; i < 70; i++) { b.globalAlpha = .3 + R() * .7; ball(b, '#fff', R() * W, R() * hz, .5 + R() * 1.1); }
    b.globalAlpha = 1;
  }
  if (stage === 2) {
    // 地球
    const ex = W * .78, er = Math.min(34, hz * .17), ey = Math.max(99 + er, hz - er - 44); // 上の看板と、手前の建物にかくれない高さ
    ball(b, '#3d8fe0', ex, ey, er);
    b.save(); b.beginPath(); b.arc(ex, ey, er, 0, TAU); b.clip();
    oval(b, '#5fbf72', ex - er * .4, ey - er * .3, er * .5, er * .35); oval(b, '#5fbf72', ex + er * .45, ey + er * .35, er * .4, er * .5);
    b.globalAlpha = .7; oval(b, '#fff', ex, ey - er * .75, er * .7, er * .16); oval(b, '#fff', ex - er * .2, ey + er * .25, er * .6, er * .1);
    b.globalAlpha = .45; ball(b, '#05060f', ex + er * .55, ey + er * .3, er * 1.05);
    b.restore();
  }

  // 建物
  const shops = [['まもる書店', 'きまり食堂', '直進堂', '右左折そば', '一時停止カフェ', '左右確認眼科', '横断歩道堂', 'ゆずりあい薬局', '指さし写真館', '白線ベーカリー', '待ち時間書房', 'まわり道旅行', '徐行クリーニング', '青（緑）青果', '止まれ整骨院', '点滅でんき', '右よし左よし', '三色だんご屋'], // 7つめからは、広い画面だけに出る
    ['二十四時間守屋', 'ネオン規則', '徐行ビル', '終電食堂', '規則ホテル', '深夜の直進堂', '寝ない布団店', '月より明るい', '二次会規則', '黄信号カレー', '夜間通用口', '始発を待つ会'],
    ['月支店', '無重力そば', 'うさぎ警備', '酸素', '地球みやげ', 'クレーター荘', '重力レンタル', '月面銀行', '足あと美術館', '地球の出', '静かの理髪', '宇宙服ほつれ直し'],
    ['貝がら洋品', 'サンゴ信金', 'タコつぼ荘', '竜宮前', '深海カフェ', 'ひもの反対', 'あわ電機', 'イカすみ印刷', 'ふぐ風船店', 'かに歩道橋', 'わかめ美容室', '海面不動産']][stage];
  const cols = [['#f2a58e', '#f6cf7f', '#9fd0c3', '#c6b1e0', '#f3b8c9', '#a8c6ea'],
    ['#2c2857', '#3a2d63', '#262a55', '#41306a', '#2f2350', '#302f62'],
    ['#8f8da0', '#a3a1b3', '#8582a0', '#9b98ac', '#8c8aa2', '#a19fb0'],
    ['#f3a6bd', '#ff8f7a', '#b9825f', '#f6cf7f', '#e27fb0', '#9a86c9'], ['#c9786f', '#cf9660', '#86948f', '#9a7fae', '#c5808f', '#8088ad']][dk ? 4 : stage];
  SHOPS.length = 0;
  const maxH = Math.max(30, Math.min(stage === 1 ? 130 : 90, (hz - 84) * (stage === 1 ? .95 : .62)));
  // 画面の幅にぴったり並べる（看板が左右で切れないよう、店名の長さで幅を分ける）
  const big = W >= 1000, cnt = Math.max(3, Math.round(W / (big ? 86 : 70))); let tot = 0, x = 1; // PCでは、建物と店名を大きくする
  for (let i = 0; i < cnt; i++) tot += shops[i % shops.length].length + 3;
  for (let k = 0; k < cnt; k++) {
    const w = W * (shops[k % shops.length].length + 3) / tot, h = maxH * (.62 + R() * .38), y = hz - h, col = cols[k % cols.length];
    let tp = y;
    if (stage === 3) tp = drawReef(b, k, x, w, h, hz, col, R);
    else if (stage === 2) {
      tp = hz - h * .8;
      b.fillStyle = col; b.beginPath(); b.ellipse(x + w / 2, hz, w * .52, h * .8, 0, Math.PI, TAU); b.fill();
      for (let i = 0; i < 3; i++) ball(b, '#ffe9a0', x + w * (.3 + i * .2), hz - h * .5, 4);
    } else {
      box(b, col, x, y, w - 3, h + 2, stage === 0 ? 6 : 1);
      const wn = Math.floor((w - 14) / 13);
      for (let yy = y + 9; yy < hz - 30; yy += 14) for (let i = 0; i < wn; i++) {
        const lit = R() > .45;
        b.globalAlpha = stage === 1 && !lit ? .15 : .85;
        box(b, stage === 1 ? (R() > .8 ? '#7fe6ff' : '#ffdf8a') : dk ? (lit ? '#ffd76a' : '#a07a8c') : '#fff8e6', x + 8 + i * 13, yy, 7, 8, 1.5);
      }
      // 建物の横の影と、屋上の物（貯水タンク・アンテナ・旗・植木）。上の看板に近すぎるときは、置かない
      b.globalAlpha = .1; box(b, '#26233a', x + w - 11, y, 8, h + 2, 4); b.globalAlpha = 1;
      if (y > 118) {
        const rx = x + w * (k % 2 ? .76 : .22), ink = stage ? '#8f86d0' : '#6d6884'; b.lineCap = 'round'; b.lineWidth = 1.6; b.strokeStyle = ink;
        if (k % 4 === 0) { seg(b, rx - 4, y, rx - 4, y - 5); seg(b, rx + 4, y, rx + 4, y - 5); box(b, stage ? '#5a4f96' : '#fff1d6', rx - 7, y - 14, 14, 10, 3); }
        else if (k % 4 === 1) { seg(b, rx, y, rx, y - 14); seg(b, rx - 5, y - 11, rx + 5, y - 11); seg(b, rx - 3, y - 7, rx + 3, y - 7); if (stage) ball(b, '#ff5b6e', rx, y - 15, 2); }
        else if (k % 4 === 2) { seg(b, rx, y, rx, y - 15); poly(b, ['#ff7a59', '#ffd21a', '#4fc3f0'][k % 3], [rx + 1, y - 15, rx + 11, y - 11.5, rx + 1, y - 8]); }
        else { box(b, stage ? '#5a4f96' : '#c98a4d', rx - 8, y - 4, 16, 5, 1.5); ball(b, stage ? '#3f6f78' : '#6fb86a', rx - 4, y - 6, 4); ball(b, stage ? '#4f8790' : '#86c97c', rx + 3, y - 7, 5); }
      }
    }
    const nm = shops[k % shops.length];
    SHOPS.push({ x, w, k, nm, top: tp });
    b.font = '800 ' + (big ? 11 : 9) + 'px ' + FONT; b.textAlign = 'center'; b.textBaseline = 'middle';
    const tw = Math.min(w - 6, b.measureText(nm).width + 10);
    box(b, stage === 1 ? ['#ff4f9a', '#23c7d9', '#ffb52e'][k % 3] : '#fffdf5', x + w / 2 - 1.5 - tw / 2, hz - (big ? 24 : 22), tw, big ? 17 : 14, 3);
    b.fillStyle = '#26233a'; b.fillText(nm, x + w / 2 - 1.5, hz - (big ? 15 : 14.5), tw - 6);
    x += w;
  }

  // 地面
  b.fillStyle = th.walk; b.fillRect(0, hz, W, H - hz);
  b.strokeStyle = th.tile; b.lineWidth = 1;
  if (stage < 2) {
    for (let yy = hz + 9; yy < H; yy += 13) seg(b, 0, yy, W, yy);
    for (let xx = L.cx % 22; xx < W; xx += 22) seg(b, xx, hz, xx, H);
  }
  const r = .62, xl = toX(-r), xr = toX(r), yt = toY(-r), yb = toY(r);
  b.fillStyle = th.curb;
  b.fillRect(xl - 4, hz, xr - xl + 8, H - hz); b.fillRect(0, yt - 4, W, yb - yt + 8);
  b.fillStyle = th.road;
  b.fillRect(xl, hz, xr - xl, H - hz); b.fillRect(0, yt, W, yb - yt);
  if (stage < 2) drawAsphalt(b, hz, xl, xr, yt, yb);
  if (stage < 2) for (let i = 0, xx = 9; xx < W; i++, xx += 25) { // 建物の足もとの植えこみ（道の上には置かない）
    if (xx > xl - 16 && xx < xr + 16) continue;
    const c1 = stage ? '#33596a' : dk ? '#8f9a5c' : '#5fae66', c2 = stage ? '#41707c' : dk ? '#aab26c' : '#7cc27c';
    oval(b, c1, xx, hz + 3, 12, 6); oval(b, c2, xx - 3, hz + 1.5, 6, 3); if (i % 2) ball(b, ['#ffd0e4', '#ffe88a', '#fff'][i % 3], xx + 5, hz + 2, 1.7);
  }
  if (stage < 2) { // 渡り口の点字ブロックと、道のマンホール
    const q = Math.max(8, Math.min(14, 10 * L.s)), qh = q * .8;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [i, j] of [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [0, 2]]) {
      const x = sx < 0 ? xl - 5 - (i + 1) * q : xr + 5 + i * q, y = sy < 0 ? yt - 5 - (j + 1) * qh : yb + 5 + j * qh;
      box(b, stage ? '#a8904a' : dk ? '#e3b552' : '#ffd95a', x + .4, y + .4, q - .8, qh - .8, 1.5);
      for (const u of [.3, .7]) for (const v of [.3, .7]) ball(b, stage ? '#cdb66c' : '#fff0b0', x + q * u, y + qh * v, q * .1);
    }
    const mx = toX(.3), my = toY(.84), s = L.s; oval(b, 'rgba(20,18,40,.32)', mx, my, 13 * s, 7 * s); oval(b, stage ? '#54527a' : '#85879c', mx, my - s, 11.5 * s, 6 * s);
    b.strokeStyle = 'rgba(20,18,40,.38)'; b.lineWidth = 1.4 * s; b.beginPath(); b.ellipse(mx, my - s, 8 * s, 4 * s, 0, 0, TAU); b.stroke(); seg(b, mx - 4 * s, my - s, mx + 4 * s, my - s);
  }
  if (stage === 3) drawSand(b, hz, R, (x, y) => (x > xl - 12 && x < xr + 12) || (y > yt - 6 && y < yb + 26));
  if (stage === 2) for (let i = 0; i < 26; i++) {
    const cx = R() * W, cy = hz + R() * (H - hz), q = 4 + R() * 11;
    b.globalAlpha = .28; oval(b, '#55536a', cx, cy, q, q * .5); b.globalAlpha = .4; oval(b, '#dddbe8', cx, cy + q * .16, q * .8, q * .34);
  }
  b.globalAlpha = 1;
  drawPark(b, stage, dk);
  // 停止線と車線
  b.fillStyle = th.line;
  for (let xx = xl - 34; xx > -20; xx -= 26) b.fillRect(xx, L.cy - 1.5, 14, 3);
  for (let xx = xr + 20; xx < W + 20; xx += 26) b.fillRect(xx, L.cy - 1.5, 14, 3);
  if (L.wide) { // せまい画面では車が横断歩道のすぐ前で待つので、停止線をかく場所がない
    const sl = L.car - 48 * L.s / L.rx - .05, sw = 7;
    b.fillRect(toX(-sl) - sw / 2, L.cy + 5, sw, yb - L.cy - 11); b.fillRect(toX(sl) - sw / 2, yt + 6, sw, L.cy - yt - 11);
  }
  zebra(b, -.6, -.51, .6, -.51, .17, th.line); zebra(b, -.6, .51, .6, .51, .17, th.line);
  zebra(b, -.52, -.38, -.52, .38, .16, th.line); zebra(b, .52, -.38, .52, .38, .16, th.line);
  zebra(b, -.4, -.38, .4, .38, .15, th.line); zebra(b, .4, -.38, -.4, .38, .15, th.line);
}

// ---------- 花だん（PCなど広い画面で、操作盤の左右にだけ出る。施行した色の花が1本ずつ咲く） ----------
const PARK = [
  { soil: '#b07d55', edge: '#fffdf5', leaf: '#4f9e4a', moss: '#93cf7e', trunk: '#6b4636', tree: ['#5fae66', '#7cc27c'], seat: '#c98a4d' },
  { soil: '#4a3a5c', edge: '#a79fe0', leaf: '#5fae92', moss: '#7cc4b0', trunk: '#2b2445', tree: ['#3f6f78', '#4f8790'], seat: '#a79fe0' },
  { soil: '#8a889a', edge: '#fffdf5', leaf: '#6fc79f', moss: '#a5e3c6', trunk: '#8f8da0', tree: null, seat: '#d9dbe6' },
  { soil: '#c2a26a', edge: '#ffd0e4', leaf: '#3f9a6a', moss: '#6fc794', trunk: '#d9718a', tree: ['#ff8fa8', '#ffb3c2'], seat: '#8fc6d9' }
];
function parkAt() { // 置ける広さがなければ null
  const w = Math.min(toX(-.62) - 16, W / 2 - 247), y0 = L.bot + 24, h = H - y0;
  if (w < 190 || h < 150) return null;
  const bw = Math.min(w - 60, 300); return { w, bw, by: y0 + Math.max(44, h * .26), bh: 66 };
}
function flowerAt(i) { // 左に13本、右に13本。7本と6本の2列
  const q = parkAt(), k = i % 13, back = k < 7, cx = i < 13 ? q.w / 2 : W - q.w / 2, gp = q.bw / 7;
  return { x: cx + (back ? k - 3 : k - 7 - 2.5) * gp, y: q.by + (back ? 28 : 54) };
}
function tapFlower(x, y) { // 咲いた花をタップすると、その色で光る。つぼみなら、咲かせ方を教える
  if (y < L.bot || !parkAt()) return false;
  let at = -1, bd = 22;
  for (let i = 0; i < N_RULE; i++) { const f = flowerAt(i), d = Math.hypot(f.x - x, f.y - 12 - y); if (d < bd) { bd = d; at = i; } }
  if (at < 0) return false;
  const f = flowerAt(at);
  if (!found.has(at)) { sfx('ui'); burst('petal', f.x, f.y - 8, 3, '#7cc27c'); toastNow(at === BUG ? 'まだつぼみです。だれかが信号をムシすると、咲くらしい' : at === 24 ? 'まだつぼみです。輪のまんなかを照らしつづけると、咲く' : 'まだつぼみです。輪の' + (at < 12 ? '外側' : '内側') + 'の、まだの色で咲く'); return true; }
  burst('petal', f.x, f.y - 16, 9, RULES[at].col);
  if (at === BUG) { sfx('bug'); toastNow('信号ムシの花。少し、ムシくっている'); return true; }
  if (mixOn) { setMixMode(false); } if (auto) setAuto(false);
  if (at === cur && mixB < 0 && !blinking && !orderOn()) sfx('poke'); else setRule(at, 'dial', true);
  return true;
}
function drawPark(b, st, dk) {
  const q = parkAt(); if (!q) return;
  const S = PARK[st], n = found.size;
  b.save(); b.lineCap = 'round'; b.lineJoin = 'round'; b.textAlign = 'center'; b.textBaseline = 'middle';
  for (const sd of [0, 1]) {
    const cx = sd ? W - q.w / 2 : q.w / 2, x = cx - q.bw / 2, foot = H - 18, room = H - q.by - q.bh;
    // 立て札
    box(b, '#6b4636', cx - 1.5, q.by - 26, 3, 26, 0); box(b, '#26233a', cx - 77, q.by - 41, 154, 24, 5); box(b, '#fffdf5', cx - 75, q.by - 39, 150, 20, 4);
    b.fillStyle = '#26233a'; b.font = '800 11px ' + FONT; b.fillText(sd ? (n ? 'いま' + n + '本、咲いています' : 'まだ、全部つぼみです') : '施行した色の花だん', cx, q.by - 28.5, 140);
    // 土と、ふち
    box(b, S.edge, x - 9, q.by - 3, q.bw + 18, q.bh + 10, 12); box(b, S.soil, x - 4, q.by + 2, q.bw + 8, q.bh, 8);
    // 土をおおう下草（土だけの箱に見えないように）
    for (let k = 0, xx = x + 5; xx < x + q.bw - 2; k++, xx += 10.5) for (const r of [0, 1]) {
      const gx = xx + r * 5, gy = q.by + (r ? 60 : 33) + (k * 7 % 3) * 2;
      b.globalAlpha = .55; oval(b, S.leaf, gx, gy, 6.5, 3.2); b.globalAlpha = .9; oval(b, S.moss, gx - 1.5, gy - 1.2, 3.6, 1.8);
    }
    b.globalAlpha = 1;
    for (let i = sd * 13; i < sd * 13 + 13; i++) {
      const f = flowerAt(i), on = found.has(i), top = on ? -19 : -14;
      b.save(); b.translate(f.x, f.y); b.scale(on ? 1.35 : 1.45, on ? 1.35 : 1.45); // 根もとが原点
      b.strokeStyle = S.leaf; b.lineWidth = 2.4; seg(b, 0, 0, 0, top);
      b.save(); b.translate(0, on ? -6 : -5); b.rotate(-.5); oval(b, S.leaf, 5, 0, on ? 5.5 : 4.8, 2.2); b.rotate(1); oval(b, S.leaf, -5, 0, on ? 5.5 : 4.8, 2.2); b.restore();
      if (!on) { // まだの色は、その色のつぼみ。明るいふちで、土や葉からうき立たせる
        b.translate(0, top); b.rotate((i % 3 - 1) * .16); oval(b, '#fffdf5', 0, -3.2, 5.2, 6.8); oval(b, S.leaf, 0, 1, 4.4, 3.6); oval(b, RULES[i].col, 0, -3.4, 4, 5.6);
        b.globalAlpha = .55; oval(b, '#fff', -1.3, -5, .9, 2.2); b.globalAlpha = 1; poly(b, S.leaf, [-4.4, 1, -3, -2.6, 0, 0, 3, -2.6, 4.4, 1]);
      } else {
        for (let j = 0; j < 6; j++) ball(b, '#fffdf5', Math.cos(j * TAU / 6) * 5.2, top + Math.sin(j * TAU / 6) * 5.2, 5.2);
        for (let j = 0; j < 6; j++) ball(b, RULES[i].col, Math.cos(j * TAU / 6) * 5.2, top + Math.sin(j * TAU / 6) * 5.2, 4.3);
        ball(b, '#fff6d0', 0, top, 3);
      }
      b.restore();
    }
    if (st === 2) { b.globalAlpha = .2; b.fillStyle = '#fff'; b.beginPath(); b.ellipse(cx, q.by + q.bh, q.bw / 2 + 6, q.bh + 12, 0, Math.PI, TAU); b.fill(); b.globalAlpha = 1; } // 月では、ガラスのドームの中
    // 立て札の左右の小さな草花（かざり）
    for (const e of [-1, 1]) for (let k = 0; k < 4; k++) {
      const gx = cx + e * (94 + k * 14), gy = q.by - 11 - (k % 2) * 5; if (Math.abs(gx - cx) > q.w / 2 - 12) continue;
      b.strokeStyle = S.leaf; b.lineWidth = 2; seg(b, gx, gy, gx - 3, gy - 6); seg(b, gx, gy, gx + 3, gy - 7);
      if (k % 2 === 0) { for (let j = 0; j < 5; j++) ball(b, '#fffdf5', gx + Math.cos(j * TAU / 5) * 2.6, gy - 10 + Math.sin(j * TAU / 5) * 2.6, 2); ball(b, '#ffd21a', gx, gy - 10, 1.7); }
    }
    if (room < 90) { // ベンチと木が入らない高さでは、手前に植えこみを並べる
      if (room > 34) for (let k = 0, xx = cx - q.w / 2 + 16; xx < cx + q.w / 2 - 6; k++, xx += 25) {
        const col = !S.tree ? ['#9b98ac', '#b9b7c8'] : dk ? ['#8f9a5c', '#aab26c'] : S.tree;
        oval(b, col[0], xx, H - 3, 15, 13); oval(b, col[1], xx - 4, H - 9, 7, 4); if (S.tree && k % 2) ball(b, ['#ffd0e4', '#ffe88a', '#fff'][k % 3], xx + 5, H - 9, 2.4);
      }
      continue;
    }
    // ベンチと木
    const by = foot - 8;
    box(b, S.trunk, cx - 30, by - 8, 5, 16, 1); box(b, S.trunk, cx + 25, by - 8, 5, 16, 1); box(b, S.seat, cx - 38, by - 14, 76, 8, 3); box(b, S.seat, cx - 38, by - 30, 76, 8, 3); box(b, S.trunk, cx - 28, by - 28, 4, 18, 1); box(b, S.trunk, cx + 24, by - 28, 4, 18, 1);
    for (const e of [-1, 1]) {
      const tx = cx + e * (q.w / 2 - 34), z = (e < 0) === !sd ? 1 : .78; // 画面の外がわの木を大きくする
      if (!S.tree) { oval(b, '#9b98ac', tx, foot, 24 * z, 13 * z); oval(b, '#b9b7c8', tx - 5 * z, foot - 5 * z, 13 * z, 6 * z); continue; }
      box(b, S.trunk, tx - 4 * z, foot - 30 * z, 8 * z, 34 * z, 2);
      const col = dk ? ['#8f9a5c', '#aab26c'] : S.tree;
      ball(b, col[0], tx - 13 * z, foot - 36 * z, 15 * z); ball(b, col[0], tx + 13 * z, foot - 36 * z, 15 * z); ball(b, col[0], tx, foot - 48 * z, 18 * z); ball(b, col[1], tx - 5 * z, foot - 50 * z, 8 * z);
    }
  }
  b.restore();
}

// ---------- 住人 ----------
const SKIN = ['#ffdcb8', '#f0c199', '#c98f66', '#ffe6cd'];
const SHIRT = ['#3c5a96', '#d95d4e', '#2f9a83', '#8b5fc0', '#e09a2d', '#4d88d1'];
function human(c, C, p, shirt) { box(c, C(shirt), -8.5, -26, 17, 19, 6); ball(c, C(SKIN[p.skin]), 0, -33, 10); }

// fy:顔の高さ ay:肩の高さ ax:肩の幅 hd:頭のてっぺん
const FIG = [
  { fy: -32, ay: -21, ax: 7, hd: -43, b(c, C, p) { // 会社員
    human(c, C, p, '#44506f'); poly(c, C('#fff'), [-1, -26, 7, -26, 4, -16]); poly(c, C('#d9342f'), [2.5, -24, 5, -24, 5, -14, 3.6, -12, 2.4, -14]);
    c.fillStyle = C('#33291f'); c.beginPath(); c.arc(0, -34, 10.3, Math.PI * .95, Math.PI * 1.9); c.fill(); } },
  { fy: -31, ay: -20, ax: 7, hd: -44, b(c, C, p) { // 小学生
    box(c, C('#d23b3b'), -14, -26, 8, 15, 3); human(c, C, p, SHIRT[p.tint]);
    c.fillStyle = C('#ffd640'); c.beginPath(); c.arc(0, -35, 10.6, Math.PI, TAU); c.fill(); box(c, C('#ffd640'), -10.5, -37, 26, 3.4, 1.7); } },
  { fy: -31, ay: -20, ax: 7, hd: -46, b(c, C, p) { // おばあちゃん
    ball(c, C('#d8d5df'), -4, -45, 5.5); ball(c, C('#d8d5df'), -1.5, -35, 10.6); human(c, C, p, '#9a6bb0');
    c.fillStyle = C('#d8d5df'); c.beginPath(); c.arc(0, -34, 10.6, Math.PI * .9, Math.PI * 1.85); c.fill(); } },
  { fy: -30, ay: -18, ax: 7, hd: -40, arm: '#c98a4d', leg: '#c98a4d', b(c, C) { // 犬
    c.strokeStyle = C('#c98a4d'); c.lineWidth = 4.5; seg(c, -7, -12, -15, -19);
    box(c, C('#d99c5c'), -9.5, -40, 19, 33, 9.5); oval(c, C('#8f5a2c'), -8, -33, 4, 8); oval(c, C('#fff3df'), 6, -26, 6, 4.5); ball(c, C('#33291f'), 10, -28, 2.2);
    box(c, C('#d9342f'), -9, -20, 18, 3.4, 1.5); } },
  { fy: -31, ay: -20, ax: 7, hd: -56, b(c, C, p) { // コック
    human(c, C, p, '#fff'); poly(c, C('#e8622c'), [-7, -26, 8, -26, 1, -20]);
    box(c, C('#fff'), -8, -49, 16, 11, 2); ball(c, C('#fff'), -5, -50, 6); ball(c, C('#fff'), 5, -50, 6); ball(c, C('#fff'), 0, -53, 6); c.fillStyle = C('#33291f'); c.fillRect(1, -27.5, 8, 2); } },
  { fy: -30, ay: -21, ax: 8, hd: -45, arm: '#4aa35c', leg: '#a5613a', b(c, C) { // サボテン
    box(c, C('#57b56a'), -9.5, -44, 19, 36, 9.5); c.strokeStyle = C('#3b8a4c'); c.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) { seg(c, -6, -38 + i * 8, -3.5, -36 + i * 8); seg(c, 5, -20 - i * 7 + 6, 7.4, -18 - i * 7 + 6); }
    ball(c, C('#ff86bd'), -3, -45, 3.6); ball(c, C('#ff86bd'), 2, -46, 3.6); ball(c, C('#ffd640'), -.5, -44.5, 2); } },
  { fy: -34, ay: -20, ax: 9, hd: -44, arm: '#7f8ea6', leg: '#66738a', b(c, C) { // ロボット
    c.strokeStyle = C('#66738a'); c.lineWidth = 2; seg(c, 0, -42, 0, -50); ball(c, C('#ff4a4a'), 0, -51, 3);
    box(c, C('#9fb0ca'), -10, -25, 20, 18, 3); box(c, C('#b9c8dd'), -11, -43, 22, 17, 4); box(c, C('#ffd640'), -5, -20, 4, 4, 1); box(c, C('#57d18a'), 1, -20, 4, 4, 1); } },
  { fy: -55, ay: -20, ax: 7, hd: -65, arm: '#e6b13c', leg: '#a5702c', b(c, C) { // キリン
    box(c, C('#f3c451'), -9, -27, 18, 20, 7); box(c, C('#f3c451'), -5, -58, 9, 36, 4); box(c, C('#f3c451'), -7, -63, 18, 14, 7);
    c.strokeStyle = C('#a5702c'); c.lineWidth = 2.2; seg(c, -2, -62, -3, -68); seg(c, 3, -62, 3, -68);
    [[-4, -20, 3], [4, -15, 2.6], [-1, -34, 2.4], [1, -43, 2.2], [-3, -12, 2]].forEach(s => ball(c, C('#a5702c'), s[0], s[1], s[2])); } },
  { fy: -33, ay: -19, ax: 9, hd: -44, arm: '#7a5230', leg: '#cfdcea', b(c, C) { // 雪だるま
    ball(c, C('#eef5fc'), 0, -17, 12); ball(c, C('#fbfdff'), 0, -34, 10.5); box(c, C('#e0483e'), -9, -27, 18, 4.4, 2); box(c, C('#e0483e'), -8, -26, 4.4, 11, 2);
    poly(c, C('#ff8a1f'), [6, -32.5, 16, -30, 6, -29]); } },
  { fy: -20, ay: -18, ax: 11, hd: -36, arm: '#e6e0cf', leg: '#c9c2ad', b(c, C) { // 豆腐
    poly(c, C('#fffefa'), [-13, -30, -8, -36, 17, -36, 13, -30]); poly(c, C('#d8d2c0'), [13, -30, 17, -36, 17, -13, 13, -8]); box(c, C('#f5f1e6'), -13, -30.5, 26, 23, 1.5);
    ball(c, C('#5fae4a'), -1, -34.5, 2); ball(c, C('#5fae4a'), 3, -35, 2); ball(c, C('#5fae4a'), 6, -33.5, 1.8); ball(c, C('#d9a15a'), 1, -37, 3); } },
  { fy: -32, ay: -18, ax: 5, hd: -43, arm: '#7fd6a8', leg: '#5bb487', b(c, C) { // 宇宙人
    c.strokeStyle = C('#5bb487'); c.lineWidth = 2; seg(c, -5, -40, -9, -50); seg(c, 5, -40, 9, -50); ball(c, C('#ffd640'), -9, -51, 3); ball(c, C('#ffd640'), 9, -51, 3);
    box(c, C('#8f6be0'), -6.5, -23, 13, 16, 5); oval(c, C('#94e6bb'), 0, -33, 13.5, 11); } },
  { fy: -28, ay: -18, ax: 10, hd: -45, arm: '#b52a22', leg: '#7c1f1a', b(c, C) { // ポスト
    box(c, C('#dc3a2f'), -11, -40, 22, 32, 4); box(c, C('#b52a22'), -13, -44, 26, 6, 3); box(c, C('#3a1512'), -6, -37, 13, 3, 1); box(c, C('#fff'), -5, -17, 10, 6, 1); } },
  { fy: -27, ay: -18, ax: 8, hd: -44, arm: '#d98a32', leg: '#b86f22', b(c, C) { // エビフライ
    poly(c, C('#ef5a3c'), [0, -38, -10, -53, -1, -48, 9, -54, 4, -38]); box(c, C('#e8a045'), -9.5, -42, 19, 35, 9);
    [[-6, -36], [5, -38], [-7, -20], [7, -18], [-2, -12], [3, -41], [-9, -28], [9, -27]].forEach(s => ball(c, C('#f7c676'), s[0], s[1], 2.3)); } },
  { fy: -22, ay: -17, ax: 11, hd: -40, arm: '#7a5647', leg: '#5c4035', b(c, C) { // 火山
    poly(c, C('#8d6553'), [-16, -7, -7, -38, 7, -38, 16, -7]); poly(c, C('#ff5b2e'), [-7, -38, 7, -38, 9, -31, 5, -28, 3, -32, -1, -26, -4, -32, -8.6, -32]); oval(c, C('#ffb52e'), 0, -38, 7, 2.2); } }
];

// 絵のいちばん高い所（アンテナ・角・しっぽもふくむ）。hd は、冠や傘をのせる頭の高さ
const TALL = FIG.map((f, i) => Math.max(-f.hd, { 6: 54, 7: 69, 10: 54, 12: 54 }[i] || 0));

function drawFace(c, kind, fy, blink, white, look) {
  const ink = white ? '#fff' : '#26233a', x = 2.5 + (look || 0);
  c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 1.7;
  if (kind === 'n' && blink) kind = 'shut';
  if (kind === 'love') { heart(c, white ? '#fff' : '#f0306e', x - 4, fy, 2.6); heart(c, white ? '#fff' : '#f0306e', x + 4, fy, 2.6); }
  else if (kind === 'sleep' || kind === 'shut') { c.beginPath(); c.arc(x - 4, fy - 1, 2.3, .2, Math.PI - .2); c.stroke(); c.beginPath(); c.arc(x + 4, fy - 1, 2.3, .2, Math.PI - .2); c.stroke(); }
  else if (kind === 'happy') { c.beginPath(); c.arc(x - 4, fy + 1.4, 2.4, Math.PI, TAU); c.stroke(); c.beginPath(); c.arc(x + 4, fy + 1.4, 2.4, Math.PI, TAU); c.stroke(); }
  else if (kind === 'cry') { seg(c, x - 6, fy - 1.5, x - 2.5, fy + .5); seg(c, x + 6, fy - 1.5, x + 2.5, fy + .5); }
  else if (kind === 'wow') { ball(c, '#fff', x - 4, fy, 3.4); ball(c, '#fff', x + 4, fy, 3.4); ball(c, '#26233a', x - 4, fy, 1.4); ball(c, '#26233a', x + 4, fy, 1.4); }
  else { ball(c, ink, x - 4, fy, 1.8); ball(c, ink, x + 4, fy, 1.8); }
  if (kind === 'wow' || kind === 'cry') oval(c, white ? '#fff' : '#7b2433', x, fy + 5.5, 2.4, 3);
  else if (kind === 'happy') { c.fillStyle = white ? '#fff' : '#7b2433'; c.beginPath(); c.arc(x, fy + 3.5, 2.8, 0, Math.PI); c.fill(); }
}

// 足もとが原点。flat を渡すと影として1色で塗る
function drawFigure(c, p, flat, ov, eyes) {
  const F = FIG[p.type], C = flat ? () => flat : x => x;
  const ph = ov ? ov.ph : p.ph, leg = ov ? ov.leg : p.leg;
  const ghost = p.ghost > .5;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(0, -20); c.rotate(p.rot); c.translate(0, 20 + 7 * p.sit);
  if (p.grow > .05) c.translate(0, 3 * p.grow);
  const s1 = Math.sin(ph) * leg, c1 = Math.cos(ph) * leg;
  if (p.tuck < .5 && !ghost && (p.grow < .5 || leg > .3)) {
    c.strokeStyle = C(F.leg || '#3a3340'); c.lineWidth = 4.6;
    if (p.sit > .5) { seg(c, -2, -9, 9, -8.5); seg(c, 3, -9, 14, -8); }
    else { seg(c, -3.8, -10, -3.8 + s1 * 6.5, -2 - Math.max(0, c1) * 3.4); seg(c, 3.8, -10, 3.8 - s1 * 6.5, -2 - Math.max(0, -c1) * 3.4); }
  }
  const armCol = C(F.arm || (p.type === 0 ? '#38435f' : p.type === 1 ? SHIRT[p.tint] : p.type === 2 ? '#84589a' : '#e9e6ee'));
  const armL = (sx, a) => { c.strokeStyle = armCol; c.lineWidth = 4.4; seg(c, sx, F.ay, sx + Math.sin(a) * 12, F.ay + Math.cos(a) * 12); };
  if (ghost) {
    const top = F.hd - 3, wv = Math.sin(ph + p.seed * 9) * 2;
    if (p.gc) { // 混色のおばけは、布が相手の色になり、布ごしに腕の動きも見える
      c.strokeStyle = C(p.gc); c.lineWidth = 9;
      for (const q of [[-F.ax, p.arm2], [F.ax, p.arm]]) seg(c, q[0], F.ay, q[0] + Math.sin(q[1]) * 19, F.ay + Math.cos(q[1]) * 19);
    }
    c.fillStyle = C(p.gc || '#f8f3ff'); c.beginPath(); c.moveTo(-15, 0);
    c.bezierCurveTo(-15, top * .6, -13, top, 0, top); c.bezierCurveTo(13, top, 15, top * .6, 15, 0);
    c.quadraticCurveTo(11, 5 + wv, 7.5, 0); c.quadraticCurveTo(3.5, -4 - wv, 0, 1); c.quadraticCurveTo(-4, 5 + wv, -7.5, 0); c.quadraticCurveTo(-11, -4 - wv, -15, 0); c.fill();
  } else {
    if (p.tuck < .5) armL(-F.ax, p.arm2 - s1 * .6);
    F.b(c, C, p);
  }
  if (!flat) {
    if (!ghost) { c.globalAlpha *= .5; ball(c, '#ff8f8f', -3.6, F.fy + 4, 2); ball(c, '#ff8f8f', 8.6, F.fy + 4, 2); c.globalAlpha *= 2; }
    drawFace(c, p.face, F.fy, p.blink < .12, false, p.look);
  } else if (eyes) drawFace(c, 'n', F.fy, p.blink < .12, true, 0);
  if (!ghost && p.tuck < .5) armL(F.ax, p.arm + s1 * .6);
  if (p.paper && !flat) { c.save(); c.translate(16, F.ay - 2); c.rotate(.15 + Math.sin(ph) * .2); box(c, '#fff', -6, -8, 12, 16, 1); c.strokeStyle = '#a9a4b8'; c.lineWidth = 1; for (let i = 0; i < 3; i++) seg(c, -3.5, -4 + i * 4, 3.5, -4 + i * 4); c.restore(); }
  if (p.cup && !flat) { const hx = F.ax + Math.sin(p.arm) * 13, hy = F.ay + Math.cos(p.arm) * 13; poly(c, '#fff', [hx - 4, hy - 6, hx + 4, hy - 6, hx + 3, hy + 2, hx - 3, hy + 2]); }
  if (p.flag) { const hx = F.ax + Math.sin(p.arm) * 12, hy = F.ay + Math.cos(p.arm) * 12, w = flat ? 0 : Math.sin(clock * 5 + p.seed * 9) * 2; c.strokeStyle = C('#f4f1ff'); c.lineWidth = 2.4; seg(c, hx, hy + 8, hx, hy - 30); poly(c, C(['#ff5b5b', '#ffd21a', '#17c964', '#18c8f0', '#e62be0', '#ff8a1f'][p.tint]), [hx + 1, hy - 30, hx + 19, hy - 28 + w, hx + 19, hy - 17 + w, hx + 1, hy - 18]); }
  if (p.crown) { const y = F.hd + 2; poly(c, C('#ffc928'), [-9, y, -11, y - 13, -4.5, y - 7, 0, y - 15, 4.5, y - 7, 11, y - 13, 9, y]); if (!flat) { ball(c, '#e0305a', 0, y - 4, 2); ball(c, '#2f8fe0', -5.5, y - 3.6, 1.5); ball(c, '#2f8fe0', 5.5, y - 3.6, 1.5); } }
  if (p.grow > .05) {
    const y = F.hd + 1, h = 20 * p.grow, sw = Math.sin(ph * .5 + p.seed * 6) * 3 * p.grow;
    c.strokeStyle = C('#3f9a48'); c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(0, y - h * .6, sw, y - h); c.stroke();
    c.save(); c.translate(0, y - h * .45); c.scale(p.grow, p.grow); oval(c, C('#69bd5c'), -6, -1, 6, 2.8); oval(c, C('#69bd5c'), 6, -3, 6, 2.8); c.restore();
    if (p.grow > .8) { const q = (p.grow - .8) * 5, fc = C(['#ff7fa8', '#ffd640', '#a98bf0', '#ffffff', '#ff9b4a'][p.tint % 5]); for (let i = 0; i < 6; i++) ball(c, fc, sw + Math.cos(i * TAU / 6) * 5 * q, y - h + Math.sin(i * TAU / 6) * 5 * q, 3.6 * q); ball(c, C('#8a5a20'), sw, y - h, 3 * q); }
  }
  if (p.umb > .1 && !(flat === '#fffdf5' && p.ua < .9)) { // 傘が透けている間は、傘に白いふちを付けない（うしろの人の顔が、白く隠れるため）
    const u = p.umb, hx = F.ax, top = Math.min(-60, F.hd - 14), ga = c.globalAlpha;
    if (!flat && p.ua < 1) c.globalAlpha = ga * p.ua; // ua：うしろの人の顔にかかっている傘は、透かす（main.js の seeUmb）
    c.strokeStyle = C('#4b4666'); c.lineWidth = 2; seg(c, hx, F.ay - 11, hx, top);
    c.fillStyle = C(['#ff6b6b', '#ffd21a', '#4fc3f0', '#9b7bea', '#ff9ac6', '#58c98a'][p.tint]);
    const lo = top + 9 * u, mi = top + 3 * u, hi = top - 13 * u; // 開きかけは、小さな傘のまま大きくなる（横だけちぢめると、細長い別の物に見えるため）
    c.beginPath(); c.moveTo(hx - 24 * u, lo); c.bezierCurveTo(hx - 20 * u, hi, hx + 20 * u, hi, hx + 24 * u, lo);
    c.quadraticCurveTo(hx + 16 * u, mi, hx + 8 * u, lo); c.quadraticCurveTo(hx, mi, hx - 8 * u, lo); c.quadraticCurveTo(hx - 16 * u, mi, hx - 24 * u, lo); c.fill();
    c.globalAlpha = ga;
  }
  if (p.ice > .05) { // 氷づけ
    const h = (4 - F.hd + 6) * p.ice, y = 4 - h;
    if (flat) { box(c, flat, -19, y, 38, h, 5); return; }
    const a = c.globalAlpha;
    c.globalAlpha = a * .5; box(c, '#a9ecff', -19, y, 38, h, 5);
    c.globalAlpha = a * .9; c.strokeStyle = '#f2fdff'; c.lineWidth = 2; rr(c, -19, y, 38, h, 5); c.stroke();
    c.lineWidth = 3; seg(c, -13, y + h * .4, -5, y + 6); seg(c, -13, y + h * .58, -9, y + h * .46); c.globalAlpha = a;
  }
}

// いまの姿の、いちばん高い所（足もとが0。傘・王冠・花・氷・体のかたむきもふくむ）。吹き出しや札は、この上に出す
function headTop(p) {
  if (p.bug > 0) return -34;
  const hd = FIG[p.type].hd; let h = Math.min(hd - (p.ghost > .5 ? 3 : 0) - (p.crown ? 13 : 0) - 26 * p.grow, p.ghost > .5 ? 0 : -TALL[p.type]);
  if (p.ice > .05) h = Math.min(h, hd - 6 * p.ice);
  if (p.umb > .1) h += Math.min(0, Math.min(-60, hd - 14) - 9 - h) * Math.min(1, (p.umb - .1) * 6); // 傘は、開きかけでも高さは同じ（横にだけ広がる）ので、早めに上へよける
  const up = -h - 20, k = Math.cos(p.rot), sit = 7 * p.sit;
  if (Math.abs(p.spin) > 2) return -20 - up * .8; // 速く回っている間は、上下にゆれないよう、同じ高さにする
  return sit - 20 - Math.max(10, up * k, -20 * k);
}
// 顔のまんなかの位置（足もとから。かたむいた体にも合わせる）
function faceAt(p) {
  const d = -FIG[p.type].fy - 22, r = Math.abs(p.spin) > 2 ? 0 : p.rot;
  return { x: Math.sin(r) * d * (p.flip ? -p.dir : p.dir) * p.sx, y: (7 * p.sit - 20 - Math.cos(r) * d) * p.sy };
}

function drawBug(c, p, flat) {
  const C = flat ? () => flat : x => x, w = Math.sin(p.ph * 2);
  c.lineCap = 'round'; c.strokeStyle = C('#33291f'); c.lineWidth = 2.6;
  for (let i = -1; i < 2; i++) seg(c, i * 7 - 2, -8, i * 8 - 2 + w * 3 * (i || 1), 0);
  oval(c, C('#c93f2c'), -4, -14, 15, 11);
  if (!flat) { ball(c, '#33291f', -9, -17, 2.8); ball(c, '#33291f', -2, -11, 2.6); ball(c, '#33291f', 0, -20, 2.4); ball(c, '#33291f', -13, -10, 2.2); }
  ball(c, C(p.type < 3 || p.type === 4 ? SKIN[p.skin] : (FIG[p.type].arm || '#ffdcb8')), 11, -17, 9);
  c.strokeStyle = C('#33291f'); c.lineWidth = 2; seg(c, 9, -25, 6 + w, -34); seg(c, 14, -25, 18 + w, -33);
  if (!flat) { c.save(); c.translate(9, 0); drawFace(c, 'happy', -18, false, false); c.restore(); }
}

function placeFigure(c, p) {
  const s = sizeAt(p.y) * p.sc;
  c.translate(toX(p.x) + p.jx, toY(p.y) - (p.z + p.up) * L.s);
  c.scale(s * p.sx * (p.flip ? -p.dir : p.dir), s * p.sy);
}

// ---------- 車 ----------
function drawCar(c, k, flat, night) {
  const C = flat ? () => flat : x => x, V = VEH[k.kind];
  const wheel = x => { ball(c, C('#26233a'), x, -7, 8); if (!flat) ball(c, '#b9b6c9', x, -7, 3.6); };
  if (k.kind === 0) {
    box(c, C('#ff7a59'), -40, -28, 80, 21, 8);
    poly(c, C('#ff7a59'), [-26, -27, -17, -45, 13, -45, 25, -27]);
    if (!flat) { poly(c, '#cfefff', [-20, -28, -14, -41, -3, -41, -3, -28]); poly(c, '#cfefff', [1, -28, 1, -41, 11, -41, 19, -28]); }
  } else if (V.b) V.b(c, k);
  else {
    box(c, C('#3fb6a8'), -44, -52, 88, 45, 9);
    if (!flat) { for (let i = 0; i < 4; i++) box(c, '#d8f4ff', -37 + i * 18, -44, 14, 14, 3); box(c, '#fffdf5', -36, -26, 52, 9, 2); c.fillStyle = '#26233a'; c.font = '800 7px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); if (k.dir < 0) { c.translate(-20, 0); c.scale(-1, 1); } c.fillText('のんびりバス', k.dir < 0 ? -10 : -10, -21.3); c.restore(); }
  }
  if (!V.nw) { wheel(-23); wheel(23); }
  if (!flat) {
    // ヘッドライトが目
    const y = V.ey, x = V.ex;
    if (k.sleepy) { c.strokeStyle = '#26233a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 4.5, .1, Math.PI - .1); c.stroke(); }
    else { ball(c, night ? '#fff3a8' : '#fff', x, y, 6); ball(c, '#26233a', x + 1.6, y, 2.6); }
  }
}

// ---------- 信号機 ----------
// o：[横, 縦, 大きさ]。奥の信号機は小さくして、店の看板にかぶらないようにする
const postS = o => sizeAt(o[1]) * o[2];
function drawPost(c, o, col, off, col2) {
  const s = postS(o);
  c.save(); c.translate(toX(o[0]), toY(o[1])); c.scale(s, s);
  c.fillStyle = '#3a3950'; c.fillRect(-2.5, -58, 5, 58); box(c, '#3a3950', -6, -4, 12, 5, 2);
  box(c, '#26233a', -13, -84, 26, 28, 8);
  ball(c, col, 0, -70, 9.5);
  if (col2 && !off) { c.fillStyle = col2; c.beginPath(); c.arc(0, -70, 9.5, -Math.PI / 2, Math.PI / 2); c.fill(); }
  if (!off) { c.globalAlpha = .55; ball(c, '#fff', -3, -73, 3); }
  c.restore();
}
function drawGlow(c, o, col, a) {
  const s = postS(o), px = toX(o[0]), py = toY(o[1]) - 70 * s, r = (o[2] < 1 ? 46 : 62) * s;
  const gr = c.createRadialGradient(px, py, 2, px, py, r);
  gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = gr; c.fillRect(px - r, py - r, r * 2, r * 2); c.restore();
}

// ---------- 粒 ----------
const PT = [];
function puff(k, x, y, o) {
  if (PT.length > 200) PT.shift();
  PT.push(Object.assign({ k, x, y, vx: 0, vy: 0, g: 0, life: 1, max: 1, s: 4, rot: 0, vr: 0, col: '#fff', txt: '' }, o, { max: (o && o.life) || 1 }));
}
function stepParts(dt) {
  for (let i = PT.length - 1; i >= 0; i--) {
    const q = PT[i];
    q.life -= dt; if (q.life <= 0) { PT.splice(i, 1); continue; }
    q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
  }
}
function drawParts(c) {
  for (const q of PT) {
    const a = Math.min(1, q.life / q.max * 2.5);
    c.save(); c.globalAlpha = a; c.translate(q.x, q.y); c.rotate(q.rot);
    switch (q.k) {
      case 'heart': heart(c, q.col, 0, 0, q.s); break;
      case 'petal': oval(c, q.col, 0, 0, q.s, q.s * .55); break;
      case 'paper': box(c, '#fff', -q.s * .7, -q.s, q.s * 1.4, q.s * 2, 1); c.strokeStyle = '#a9a4b8'; c.lineWidth = 1; seg(c, -q.s * .4, -q.s * .3, q.s * .4, -q.s * .3); seg(c, -q.s * .4, q.s * .3, q.s * .4, q.s * .3); break;
      case 'conf': box(c, q.col, -q.s / 2, -q.s / 2, q.s, q.s * .7, 0); break;
      case 'bubble': c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, q.s, 0, TAU); c.stroke(); ball(c, '#fff', -q.s * .35, -q.s * .35, q.s * .22); break;
      case 'smoke': c.globalAlpha = a * .4; ball(c, q.col, 0, 0, q.s * (1.6 - q.life / q.max)); break;
      case 'star': c.fillStyle = q.col; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? q.s * .45 : q.s, an = i * Math.PI / 5; c.lineTo(Math.sin(an) * r, -Math.cos(an) * r); } c.fill(); break;
      case 'txt': c.font = '900 ' + q.s + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = '#26233a'; c.strokeText(q.txt, 0, 0); c.fillStyle = q.col; c.fillText(q.txt, 0, 0); break;
      default: ball(c, q.col, 0, 0, q.s);
    }
    c.restore();
  }
}

// 吹き出し。先に置いたもの（BB）と重なるときは、上か下へよける。own：しゃべっている本人（よけた量をなめらかにする）
// SB：像の看板や信号機など、できるだけよける物（場所がなければ重なってもよい）
// FB：住人の顔（毎フレーム main.js が入れる）。1つかくすくらいなら横へ、たくさんかくすなら上へずれる
// BD：住人の体（顔より弱く、よける）
// 頭の上に出すと、ほかの人の顔にかかる時（縦の列など）は、本人の顔の真横に出す。長い文は2行にして、列と列の間に収める
// low：頭の上に出した時の悪さ。横のほうが良ければ、かいて true を返す ／ own.sd：いま出している側（0=上、1=右、-1=左） own.sl：行の数
function halves(c, txt) { // 言葉の切れ目に近い所で、2行に分ける
  if (txt.length < 7) return null;
  let at = 0, lo = Infinity;
  for (let i = 3; i <= txt.length - 3; i++) {
    const a = txt[i - 1], b = txt[i]; if ('、。！？」）ー…〜っゃゅょッャュョァィゥェォ'.includes(b) || '「（'.includes(a)) continue;
    const k = Math.max(c.measureText(txt.slice(0, i)).width, c.measureText(txt.slice(i)).width) - ('、。！？'.includes(a) ? 18 : /[ぁ-ん]/.test(a) && !/[ぁ-ん]/.test(b) ? 12 : 0);
    if (k < lo) { lo = k; at = i; }
  }
  return at ? [txt.slice(0, at), txt.slice(at)] : null;
}
function sideBubble(c, txt, fs, paper, own, same, low) {
  if (!same) own.sd = 0;
  if (!own.sd && low <= 34) return false;
  const z = sizeAt(own.y) * own.sc, q = scr(own), f = faceAt(own), fx = q.x + f.x * z, fy = q.y + f.y * z, gap = Math.max(14, 20 * z), two = halves(c, txt);
  let best = null, lo = Infinity;
  for (const ls of two ? [[txt], two] : [[txt]]) {
    const w = Math.max(...ls.map(s => c.measureText(s).width)) + 16, h = ls.length * (fs + 3) + 8;
    for (const d of [1, -1]) for (const dy of [0, -12, 12]) {
      const X = d > 0 ? fx + gap : fx - gap - w, Y = fy - h / 2 + dy; if (X < 4 || X + w > W - 4 || Y < bTop || Y > L.pan - h - 6) continue;
      const hit = (r, m) => X < r.x + r.w + m && X + w + m > r.x && Y < r.y + r.h + m && Y + h + m > r.y;
      if (BB.some(r => hit(r, 5))) continue;
      let k = 12 + Math.abs(dy) * .5 + ls.length * 2 - (own.sd === d ? own.sl === ls.length ? 20 : 14 : 0); // いまの場所を、なるべく続ける
      for (const r of SB) if (hit(r, 2)) k += r.k;
      for (const r of FB) if (r.p !== own && hit(r, 0)) k += r.k;
      for (const r of BD) if (r.p !== own && hit(r, 0)) k += r.k;
      if (k < lo) { lo = k; best = { ls, w, h, d, X, Y }; }
    }
  }
  if (!best || lo > (own.sd ? low + 8 : low - 8)) { own.sd = 0; return false; }
  const { ls, w, h, d } = best, ox = best.X - fx, oy = best.Y - fy, e = own.sd === d && own.sl === ls.length ? 1 - Math.exp(-fdt * 21) : 1;
  own.qx = e < 1 ? own.qx + (ox - own.qx) * e : ox; own.qy = e < 1 ? own.qy + (oy - own.qy) * e : oy;
  own.sd = d; own.sl = ls.length; own.bt = txt; own.bu = own.bv = own.bo = own.bq = 0; BB.push({ x: best.X, y: best.Y, w, h });
  const x = fx + own.qx, y = fy + own.qy, ed = d > 0 ? x : x + w, ty = Math.max(y + 9, Math.min(y + h - 9, fy)); // ed：本人に近いほうのはし
  box(c, '#26233a', x - 1.5, y - 1.5, w + 3, h + 3, 9); poly(c, '#26233a', [ed + d, ty - 5.5, ed + d, ty + 5.5, ed - d * 8, ty]);
  box(c, paper, x, y, w, h, 8); poly(c, paper, [ed + d, ty - 4, ed + d, ty + 4, ed - d * 5, ty]);
  c.fillStyle = '#26233a'; c.textAlign = 'center'; c.textBaseline = 'middle'; ls.forEach((s, i) => c.fillText(s, x + w / 2, y + h / 2 + .5 + (i - (ls.length - 1) / 2) * (fs + 3)));
  return true;
}
const BB = [], SB = [], FB = [], BD = []; let bTop = 100, fdt = .016; // bTop：看板の下のはし。看板の高さに合わせて変わる ／ fdt：前の絵からの実際の秒数（重い端末でも、同じ速さでよけるため）
function bubble(c, x, y, txt, a, noTail, own) {
  c.save(); c.globalAlpha = a; const fs = Math.round(12 * Math.max(1, Math.min(1.25, L.s))); c.font = '700 ' + fs + 'px ' + FONT; // 広い画面では、文字も大きくする
  const paper = own && own.hi ? '#ffd21a' : own && own.w ? own.col : '#fffdf5', same = !!own && own.bt === txt, who = !!own && own.type !== undefined && !noTail;
  let q = bubbleAt(c, x, y, [txt], fs, noTail, own, same);
  if (who && (q.low > 24 || (same && own.tl === 2))) { // 1行では、となりの人や傘にかかる時は、2行にして幅をせまくする（行の数は、なるべく続ける）
    const two = halves(c, txt), q2 = two && bubbleAt(c, x, y, two, fs, noTail, own, same);
    if (q2 && q2.low + (!same ? 10 : own.tl === 2 ? -10 : 16) < q.low) { q = q2; q.low += 10; }
  }
  const { ls, w, h, x0, y0, low, cross } = q; let { bx, by } = q;
  if (who && sideBubble(c, txt, fs, paper, own, same, low)) { c.restore(); return; }
  if (low === Infinity) { c.restore(); return; }
  BB.push({ x: bx, y: by, w, h });
  if (own) {
    const stay = same && (own.tl || 1) === ls.length; own.tl = ls.length;
    own.bu = bx - x0; own.bv = by - y0;
    if (!stay) { own.bt = txt; own.bo = own.bv; own.bq = own.bu; } else { const e = 1 - Math.exp(-fdt * 21); own.bo += (own.bv - own.bo) * e; own.bq += (own.bu - own.bq) * e; }
    bx = x0 + own.bq; by = y0 + own.bo;
  }
  c.fillStyle = '#26233a'; rr(c, bx - 1.5, by - 1.5, w + 3, h + 3, 9); c.fill();
  box(c, paper, bx, by, w, h, 8);
  const tx = Math.max(bx + 9, Math.min(bx + w - 9, x));
  if (!noTail && by > y + 6) { poly(c, '#26233a', [tx - 5.5, by - 1, tx + 5.5, by - 1, tx, by - 8]); poly(c, paper, [tx - 4, by + 1, tx + 4, by + 1, tx, by - 5]); } // 本人より下へよけたときは、しっぽを上に向ける
  else if (!noTail) { // 上へよけて本人から離れたときは、しっぽを本人の頭までのばす（だれの言葉か、分かるように）
    const cr = cross(bx, by), tl = Math.max(8, Math.min(48, (cr ? Math.min(y, cr.y) : y) - by - h + 2)), rg = tl > 14 ? 40 : 13, ex = tx + Math.max(-rg, Math.min(rg, x - tx)); // 途中に顔があるときは、その手前で止める。横へよけたときは、本人のほうへかたむける
    poly(c, '#26233a', [tx - 5.5, by + h + 1, tx + 5.5, by + h + 1, ex, by + h + tl]); poly(c, paper, [tx - 4, by + h - 1, tx + 4, by + h - 1, ex, by + h + tl - (tl > 14 ? 6 : 3)]);
  }
  c.fillStyle = '#26233a'; c.textAlign = 'center'; c.textBaseline = 'middle'; ls.forEach((s, i) => c.fillText(s, bx + w / 2, by + h / 2 + .5 + (i - (ls.length - 1) / 2) * (fs + 3)));
  c.restore();
}
// 頭の上の、置き場所をえらぶ（ls：1行か2行の文 ／ low：えらんだ場所の悪さ。置けなければ Infinity）
function bubbleAt(c, x, y, ls, fs, noTail, own, same) {
  const n = ls.length, w = Math.max(...ls.map(s => c.measureText(s).width)) + 16, h = n > 1 ? n * (fs + 3) + 8 : fs + 10;
  const inX = v => Math.max(4, Math.min(W - w - 4, v)), x0 = inX(x - w / 2), y0 = Math.max(bTop, y - h - 6), stay = same && (own.tl || 1) === n;
  const over = (r, X, Y, m) => X < r.x + r.w + 4 && X + w + 4 > r.x && Y < r.y + r.h + m && Y + h + m > r.y;
  // 置けそうな場所を全部ためし、いちばん無理のない場所をえらぶ
  let bx = 0, by = 0, low = Infinity; const all = BB.concat(SB, FB.filter(r => Math.abs(r.y - y0) < 60), BD.filter(r => r.um && Math.abs(r.y - y0) < 60)); // 近くの顔や傘のすぐ上と下も、置き場所の候補にする
  const xs = noTail ? [x0] : [x0, inX(x - 16), inX(x - w + 16)];
  if (!noTail) for (const r of all) if (r.k >= 60 && over(r, x0, y0, 2)) for (const X of [r.x + r.w + 5, r.x - w - 5]) if (X >= 4 && X + w <= W - 4 && x > X - 24 && x < X + w + 24) xs.push(X); // 信号の灯や、うしろの住人の顔にかかるときは、そのすぐ横も候補にする（しっぽが本人に届く範囲で）
  const cross = (X, Y) => { const q = Math.max(X + 9, Math.min(X + w - 9, x)); return FB.find(r => r.p !== own && r.y < y - 4 && r.y > Y + h - 4 && Math.min(q, x) - 5 < r.x + r.w && Math.max(q, x) + 5 > r.x); }; // しっぽをのばす途中に、ほかの人の顔があるか
  for (const X of xs) {
    const ys = noTail ? [y0] : [y0, y0 - h - 4];
    for (const r of all) if (X < r.x + r.w + 4 && X + w + 4 > r.x) ys.push(r.y - h - 8, r.y + r.h + 8);
    for (const Y of ys) {
      if (Y < bTop || (Y !== y0 && Y > L.pan - h - 8) || BB.some(r => over(r, X, Y, 7))) continue;
      let k = Math.abs(Y - y0) + Math.abs(X - x0) * .4 + (Y > y0 + 4 ? 26 : 0);
      for (const r of SB) if (over(r, X, Y, 2)) k += r.k;
      for (const r of FB) if (over(r, X, Y, 0)) k += r.k;
      for (const r of BD) if (r.p !== own && !(own && own.p === r.p) && over(r, X, Y, 0)) k += r.k;
      if (!noTail && Y < y0 - 6 && cross(X, Y)) k += 14;
      if (stay) k += Math.abs(Y - y0 - own.bv) * .35 + Math.abs(X - x0 - own.bu) * .15; // 前の場所をなるべく続ける
      if (k < low) { low = k; bx = X; by = Y; }
    }
  }
  return { ls, w, h, x0, y0, bx, by, low, cross };
}

// 町のまんなかに押される、大きなハンコ
function drawSeal(c, s) {
  const k = Math.min(1, s.t / .15), z = (2.8 - 1.8 * k) * Math.min(1.1, L.s), n = s.txt.length;
  // 押した直後に紙の色だけうすくして、うしろで敬礼している住人が見えるようにする。文字と枠には白いふちを付ける
  const a = k * Math.max(0, Math.min(1, (1.1 - s.t) / .25)), pa = .22 + .78 * Math.max(0, Math.min(1, 1 - (s.t - .28) / .2));
  c.save(); c.translate(L.cx, L.cy - 14 * L.s); c.rotate(-.13); c.scale(z, z); c.lineJoin = 'round';
  c.globalAlpha = a * pa; box(c, '#fffdf5', -58, -36, 116, 72, 12); c.globalAlpha = a;
  c.strokeStyle = '#fffdf5'; c.lineWidth = 9; rr(c, -58, -36, 116, 72, 12); c.stroke();
  c.strokeStyle = '#d3202f'; c.lineWidth = 5; c.stroke(); c.lineWidth = 1.6; rr(c, -51, -29, 102, 58, 7); c.stroke();
  c.font = '900 ' + (n > 2 ? 30 : 42) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = '#fffdf5'; c.lineWidth = 7; c.strokeText(s.txt, 0, 2, 94); c.fillStyle = '#d3202f'; c.fillText(s.txt, 0, 2, 94);
  c.restore();
}

function drawCloud(c, x, y, s, col) {
  c.save(); c.globalAlpha = .92; c.translate(x, y); c.scale(s, s);
  ball(c, col, -16, 0, 10); ball(c, col, 0, -6, 14); ball(c, col, 16, 0, 11); box(c, col, -24, 0, 50, 11, 5.5); c.restore();
}
