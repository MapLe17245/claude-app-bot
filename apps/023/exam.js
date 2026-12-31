'use strict';
// ===== 指の路上試験：今度は、あなたの指が信号を守る番（全10問・約1分） =====
const EX = { on: false, ph: '', t: 0, i: 0, q: null, list: [], res: [], lv: 0, best: 0, pt: null, w: 1, h: 1, a: null, wait: 3, inv: 0 };
const EX_LV = ['普通', '上級', '達人'], EX_LEN = 10;
const exPad = document.getElementById('expad'), exX = exPad.getContext('2d'), exEl = document.getElementById('exam');

// c:信号の色 k:守り方の種類 t:指への指示 n:回数 ng:守れなかったときのひとこと
const EXAM = [
  { c: 0, k: 'still', t: '画面に、さわらないこと', ng: 'さわりました' },
  { c: 1, k: 'spin', t: '指で、2回まわすこと' },
  { c: 2, k: 'odd', t: 'ちがう人を、注意すること', ng: '無実の人でした' },
  { c: 3, k: 'tap', t: '5回、ぴょんと押すこと', n: 5 },
  { c: 4, k: 'choice', t: '何色か、答えること', o: ['青', '緑', 'どう見ても緑'], n: 1, ng: '正しいけど、ちがいます' },
  { c: 5, k: 'swipe', t: '3回、下へ礼をすること', n: 3, d: 1 },
  { c: 6, k: 'rub', t: '左右に、泳ぐこと', n: 5 },
  { c: 7, k: 'choice', t: '渡るかどうか、答えること', o: ['悩む', '渡る', '渡らない'], n: 1, ng: '決めてしまいました' },
  { c: 8, k: 'hold', t: '押したまま、寝ること' },
  { c: 9, k: 'opp', t: '矢印の反対へ、はらうこと', n: 3, ng: '前へ進みました' },
  { c: 10, k: 'beat', t: '輪が重なる時に、押すこと', n: 4 },
  { c: 11, k: 'order', t: '1番から順に、押すこと', n: 5, ng: '割りこみです' },
  { c: 12, k: 'drag', t: '2人を、くっつけること' },
  { c: 13, k: 'when', t: 'ふっくらしたら、押すこと', ng: 'まだ生です', late: 'こげました' },
  { c: 14, k: 'fast', t: 'シュッと、1回すべること' },
  { c: 15, k: 'when', t: '咲いたら、押すこと', ng: 'まだ、つぼみです', late: '散りました' },
  { c: 16, k: 'rub', t: '左右にこすり、あたためること', n: 6 },
  { c: 17, k: 'small', t: 'アリを4回、そっと押すこと', n: 4 },
  { c: 18, k: 'swipe', t: '3回、上へ飛ばすこと', n: 3, d: -1 },
  { c: 19, k: 'rub', t: '涙を、左右にふくこと', n: 5 },
  { c: 20, k: 'choice', t: '「どうぞ」を4回、押すこと', o: ['どうぞ', '渡る'], n: 4, ng: '渡ってしまいました' },
  { c: 21, k: 'slow', t: '足音をたてず、ゆっくりなぞること' },
  { c: 22, k: 'still', t: '花見なので、指も休むこと', ng: '働いてしまいました' },
  { c: 23, k: 'tap', t: '原稿を、12回たたくこと', n: 12 },
  { c: 24, k: 'still', t: '影を待つこと。指は、出ないこと', ng: '指が出ました' }
];
const EX_LAST = { c: 3, mix: 0, k: 'exact', t: '', ng: '1回、多いです', late: '回数が、たりません' };

// ---------- 絵の部品 ----------
function exT(c, s, x, y, n, col, max) { c.font = '900 ' + n + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col || '#fff'; if (max) c.fillText(s, x, y, max); else c.fillText(s, x, y); }
function exFinger(c, x, y, s, o) { // 指先が (x, y)
  o = o || {}; c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(s, s); c.lineCap = 'round';
  box(c, '#11111f', -15, -3, 30, 176, 15); box(c, '#ffdcb8', -12, 0, 24, 170, 12); box(c, '#fff3e6', -7.5, 4, 15, 15, 6);
  c.globalAlpha *= .5; ball(c, '#ff8f8f', -8, 39, 2.4); ball(c, '#ff8f8f', 8, 39, 2.4); c.globalAlpha *= 2;
  drawFace(c, o.face || 'happy', 34, false, false, -2.5); c.restore();
}
function exFig(c, x, y, s, o) { c.save(); c.translate(x, y); c.scale(s * (o.d || 1), s); drawFigure(c, Object.assign({}, T0, { type: 0, skin: 0, tint: 1, seed: .3, ph: 0, blink: 1, look: 0, face: 'happy' }, o)); c.restore(); }
function exArrow(c, x, y, s, rot, col) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); poly(c, col, [-46, -15, 6, -15, 6, -38, 48, 0, 6, 38, 6, 15, -46, 15]); c.restore(); }
function exRow(c, q, a) { // 回数の足場と、とぶ指
  const g2 = Math.min(66, (a.w - 40) / q.need), at = i => a.cx + (i - (q.need - 1) / 2) * g2, y = a.y + a.h * .46;
  for (let i = 0; i < q.need; i++) { oval(c, '#11111f', at(i), y + 3, g2 * .42, g2 * .27); oval(c, i < q.n ? '#ffd21a' : '#17c964', at(i), y, g2 * .39, g2 * .23); if (i >= q.n) exT(c, String(i + 1), at(i), y, 15, '#08331a'); }
  const done = q.n >= q.need, x = done ? at(q.need - 1) : at(q.n);
  exFinger(c, x, y - (done ? 0 : Math.abs(Math.sin(EX.t * 5)) * 20) + 2, .95, { face: done ? 'shut' : 'happy' });
}
const exType = () => pick(P).type;
const exShuffle = o => { for (let i = o.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; };

// ---------- 合否 ----------
function exOk(q) { if (!q.r) q.r = 1; }
function exNg(q, m) { if (!q.r) { q.r = -1; q.msg = m || '守れませんでした'; } }

// ---------- 守り方の種類 ----------
// lim:制限時間（秒） min:上級でもこれより短くしない over:時間ぎれのとき、守れたことになるか
const EK = {
  still: { lim: 3, fix: 1, over: () => true,
    init(q) { q.bait = pick(['押してみて', '無料', 'つぎへ', 'おめでとう', '1回だけ', '押すと、いいこと']); },
    down(q) { exNg(q, q.d.ng); },
    draw(c, q, a) { // 押したくなるボタン
      const k = 1 + Math.sin(EX.t * 7) * .05, y = a.y + a.h * .44;
      c.save(); c.translate(a.cx - 26, y); c.scale(k, k); box(c, '#7c1420', -92, -28, 184, 66, 18); box(c, '#ff4a4a', -92, -36, 184, 64, 18); exT(c, q.bait, 0, -3, 22, '#fff', 168); c.restore();
      exFinger(c, a.w - 46, a.y + a.h * .4, .95, { face: 'sleep', rot: Math.sin(EX.t * 1.6) * .1 });
    } },
  tap: { lim: 4.2, init(q) { q.need = q.d.n; }, down(q) { q.n++; sfx('hop'); if (q.n >= q.need) exOk(q); },
    draw(c, q, a) {
      if (q.need < 7) { exRow(c, q, a); return; }
      const w = 124, h = a.h - 18, x = a.cx - w / 2, sh = q.n && !q.r ? Math.sin(EX.t * 50) * 2 : 0;
      box(c, '#11111f', x - 3 + sh, a.y + 3, w + 6, h + 6, 5); box(c, '#fffdf5', x + sh, a.y + 6, w, h, 3);
      for (let i = 0; i < q.need; i++) box(c, i < q.n ? '#26233a' : '#e4dfd0', x + 12 + sh, a.y + 17 + i * (h - 20) / q.need, i < q.n && i % 3 === 2 ? 62 : 100, 5, 2);
      exFinger(c, a.cx + 74, a.y + a.h * .4 - Math.abs(Math.sin(EX.t * 12)) * 14, .95, { face: 'wow', rot: -.4 });
      exT(c, q.n + '/' + q.need, a.cx - 106, a.cy, 24);
    } },
  exact: { lim: 3.8, fix: 1, over: q => q.n === q.need,
    init(q) { q.need = 2 + (Math.random() * 4 | 0); q.txt = q.need + '回だけ押し、あとは止まること'; },
    down(q) { q.n++; if (q.n > q.need) exNg(q, q.d.ng); else sfx('hop'); },
    draw(c, q, a) { exRow(c, q, a); if (q.n >= q.need) exT(c, '……', a.cx, a.y + a.h - 16, 24, '#ffd21a'); } },
  spin: { lim: 5, min: 3,
    down(q, x, y) { q.lx = x; q.ly = y; q.pa = null; },
    move(q, x, y) {
      const dx = x - q.lx, dy = y - q.ly; if (Math.hypot(dx, dy) < 10) return;
      const an = Math.atan2(dy, dx); if (q.pa !== null && q.pa !== undefined) q.sum += normRot(an - q.pa);
      q.pa = an; q.lx = x; q.ly = y; if (Math.abs(q.sum) >= TAU * 1.9) exOk(q);
    },
    draw(c, q, a) {
      const R = Math.min(62, a.h * .4), k = Math.min(1, Math.abs(q.sum) / (TAU * 1.9)), an = EX.t * 5;
      c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#45456a'; c.beginPath(); c.arc(a.cx, a.cy, R, 0, TAU); c.stroke();
      if (k > 0) { c.strokeStyle = '#ffd21a'; c.beginPath(); c.arc(a.cx, a.cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
      c.save(); c.translate(a.cx, a.cy); c.rotate(q.sum || Math.sin(EX.t * 3) * .3); ball(c, '#ff8a1f', 0, 0, 33); oval(c, '#3f9a48', 7, -33, 9, 4.5); drawFace(c, 'wow', -2, false, false, -2.5); c.restore();
      if (!EX.pt) exFinger(c, a.cx + Math.cos(an) * R, a.cy + Math.sin(an) * R, .72);
    } },
  rub: { lim: 4.4, min: 2.8, init(q) { q.need = q.d.n; q.ty = exType(); },
    down(q, x) { q.ex = x; q.dir = 0; },
    move(q, x) {
      if (q.ex === undefined) q.ex = x; const d = x - q.ex;
      if (q.dir * d > 0) { q.ex = x; return; }
      if (Math.abs(d) > (q.dir ? 34 : 24)) { q.dir = d > 0 ? 1 : -1; q.ex = x; q.n++; sfx('ui'); if (q.n >= q.need) exOk(q); }
    },
    draw(c, q, a) {
      const k = Math.min(1, q.n / q.need), y = a.y + a.h - 8, sx = Math.sin(EX.t * 7), n = q.d.c;
      if (n === 6) { box(c, '#18c8f0', 14, a.cy + 6, a.w - 28, a.h * .5 - 8, 14); exFig(c, a.cx + Math.cos(EX.t * 7) * 6, a.cy + 26, 1.7, { type: q.ty, rot: 1.25, arm: 3 + sx, arm2: -3 + sx, leg: 1, ph: EX.t * 12, d: q.dir || 1 }); }
      else exFig(c, a.cx + (n === 16 ? Math.sin(EX.t * 60) * 3 * (1 - k) : 0), y, 2.2, { type: q.ty, face: k > .7 ? 'happy' : n === 19 ? 'cry' : 'shut', arm: n === 19 ? 2.2 : 1.2, arm2: n === 19 ? 1.9 : 1 });
      if (n === 19) for (let i = 0; i < 4; i++) { const u = (EX.t * 1.3 + i * .25) % 1; c.globalAlpha = (1 - u) * (1 - k); ball(c, '#bfe6ff', a.cx + (i % 2 ? 1 : -1) * (26 + u * 26), a.cy - 10 + u * u * 60, 5); } c.globalAlpha = 1;
      exPips(c, q, a);
      if (!EX.pt) exFinger(c, a.cx + sx * Math.min(110, a.w * .3), a.cy, .8);
    } },
  hold: { lim: 4.4, min: 3,
    down(q, x, y) { q.h = true; q.x = x; q.y = y; }, up(q) { q.h = false; },
    move(q, x, y) { if (Math.hypot(x - q.x, y - q.y) > 34) { q.x = x; q.y = y; q.n *= .3; } },
    tick(q, dt) { if (q.h) { q.n += dt; if (q.n >= 1.7) exOk(q); } else q.n = Math.max(0, q.n - dt * 3); },
    draw(c, q, a) {
      const k = Math.min(1, q.n / 1.7), y = a.y + a.h * .36;
      c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = '#45456a'; c.beginPath(); c.arc(a.cx, y, 38, 0, TAU); c.stroke();
      if (k > 0) { c.strokeStyle = '#ffd21a'; c.beginPath(); c.arc(a.cx, y, 38, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
      exFinger(c, a.cx, y - (q.h ? 0 : Math.max(0, Math.sin(EX.t * 4)) * 14), q.h ? .95 : 1, { face: q.h ? 'sleep' : 'n' });
      if (q.h) for (let i = 0; i < 3; i++) { const u = (EX.t * .7 + i / 3) % 1; c.globalAlpha = 1 - u; exT(c, 'Z', a.cx + 40 + u * 44, y - 6 - u * 26, 15 + u * 14, '#cfd6ff'); } c.globalAlpha = 1;
    } },
  swipe: { lim: 4.2, min: 2.6, init(q) { q.need = q.d.n; q.ty = exType(); },
    down(q, x, y) { q.y = y; q.u = false; },
    move(q, x, y) {
      if ((y - q.y) * q.d.d < 0) { q.y = y; q.u = false; } // 逆へもどすと、つぎの1回を数えられる
      else if (!q.u && Math.abs(y - q.y) > 38) { q.u = true; q.n++; q.b = .3; sfx(q.d.d < 0 ? 'lift' : 'set'); if (q.n >= q.need) exOk(q); }
      if (q.u) q.y = q.d.d > 0 ? Math.max(q.y, y) : Math.min(q.y, y);
    },
    tick(q, dt) { if (q.b > 0) q.b -= dt; },
    draw(c, q, a) {
      const u = EX.t * 1.6 % 1, f = q.d.d, y = a.y + a.h - 10;
      if (f > 0) exFig(c, a.cx - 6, y, 2.1, { type: q.ty, crown: true, arm: 2.6 + Math.sin(EX.t * 6) * .3, arm2: -.6 });
      else exFig(c, a.cx - 6, y - q.n / q.need * a.h * .3, 1.5, { type: q.ty, umb: 1, arm: 2.95, leg: .4, ph: EX.t * 5 });
      for (let i = 0; i < 3; i++) { c.globalAlpha = .25 + .75 * Math.max(0, Math.sin(EX.t * 6 - i)); c.strokeStyle = '#ffd21a'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; const yy = a.cy + (i - 1) * 24 * f, xx = a.w * .17; c.beginPath(); c.moveTo(xx - 18, yy - 7 * f); c.lineTo(xx, yy + 7 * f); c.lineTo(xx + 18, yy - 7 * f); c.stroke(); } c.globalAlpha = 1;
      if (!EX.pt) exFinger(c, a.w * .8, a.cy + (u - .5) * 76 * f - 10, .8, { rot: q.b > 0 ? .3 : 0 });
      exPips(c, q, a);
    } },
  opp: { lim: 4.4, min: 2.8, init(q) { q.need = q.d.n; q.ar = [0, 1, 2].map(() => Math.random() < .5 ? 1 : -1); },
    down(q, x) { q.x = x; q.u = false; },
    move(q, x) {
      const d = x - q.x; if (q.u || Math.abs(d) < 44) return; q.u = true;
      if (d * q.ar[q.n] > 0) { exNg(q, q.d.ng); return; }
      q.n++; sfx('set'); if (q.n >= q.need) exOk(q);
    },
    draw(c, q, a) { const s = q.ar[Math.min(q.n, q.need - 1)], b = Math.sin(EX.t * 8) * 7; exArrow(c, a.cx + b * s, a.cy - 6, 1.35, s > 0 ? 0 : Math.PI, '#8a35e8'); exT(c, '反対へ', a.cx + (b - 10) * s, a.cy - 6, 17); if (EX.pt && q.u && !q.r) exT(c, '指をはなして、つぎへ', a.cx, a.y + 8, 15, '#ffd21a'); exPips(c, q, a); } }, // 押したままでは、つぎの1回を数えない
  beat: { lim: 5, min: 4, init(q) { q.need = q.d.n; q.last = -1; q.ms = 0; q.b = 0; },
    down(q) {
      const near = Math.round(beat), er = Math.abs(beat - near); if (near === q.last) return;
      if (er < .3) { q.last = near; q.n++; q.b = .25; sfx('stack', q.n); if (q.n >= q.need) exOk(q); } else { q.ms = .5; sfx('ui'); }
    },
    tick(q, dt) { if (q.ms > 0) q.ms -= dt; if (q.b > 0) q.b -= dt; },
    draw(c, q, a) {
      const f = beat % 1, y = a.cy - 6; ball(c, 'hsl(' + (beat * 60 % 360 | 0) + ',85%,60%)', a.cx, y, 30 + Math.max(0, q.b) * 30); drawFaceAt(c, 'happy', a.cx, y);
      c.lineWidth = 6; c.strokeStyle = '#fff'; c.globalAlpha = .35 + f * .65; c.beginPath(); c.arc(a.cx, y, 32 + (1 - f) * 44, 0, TAU); c.stroke(); c.globalAlpha = 1;
      if (q.ms > 0) exT(c, 'ずれた', a.w * .82, y, 19, '#ffb0c4'); exPips(c, q, a);
    } },
  order: { lim: 5.2, min: 3.4,
    init(q, a) { q.need = q.d.n; const o = exShuffle([0, 1, 2, 3, 4]); q.s = o.map(k => ({ x: (k + .5) * a.w / 5, y: a.y + a.h * (k % 2 ? .52 : .86), ty: exType(), k })); },
    down(q, x, y) {
      let at = -1, bd = 58; q.s.forEach((s, i) => { const d = Math.hypot(s.x - x, (s.y - 30 - y) * .7); if (i >= q.n && d < bd) { bd = d; at = i; } });
      if (at < 0) return; if (at !== q.n) { exNg(q, q.d.ng); return; }
      q.n++; sfx('stack', q.n); if (q.n >= q.need) exOk(q);
    },
    draw(c, q) { q.s.forEach((s, i) => { c.globalAlpha = i < q.n ? .3 : 1; exFig(c, s.x, s.y, FIG[s.ty].hd < -50 ? .95 : 1.2, { type: s.ty, skin: i % 4, tint: i, d: s.k > 2 ? -1 : 1 }); ball(c, '#11111f', s.x + 19, s.y - 9, 14); ball(c, '#ffd21a', s.x + 19, s.y - 9, 12); exT(c, String(i + 1), s.x + 19, s.y - 8.5, 17, '#26233a'); }); c.globalAlpha = 1; } },
  drag: { lim: 4.4, min: 2.4,
    init(q, a) { const y = a.y + a.h - 22; q.s = [{ x: a.w * .17, y, ty: exType() }, { x: a.w * .83, y, ty: exType() }]; q.g = -1; },
    down(q, x, y) { q.g = q.s.findIndex(s => Math.abs(s.x - x) < 52 && y > s.y - 110 && y < s.y + 40); if (q.g >= 0) sfx('lift'); }, up(q) { q.g = -1; },
    move(q, x, y, a) { if (q.g < 0) return; const s = q.s[q.g]; s.x = clamp(x, 24, a.w - 24); s.y = clamp(y + 34, a.y + 60, a.y + a.h - 8); if (Math.hypot(q.s[0].x - q.s[1].x, (q.s[0].y - q.s[1].y) * .6) < 52) { q.r || sfx('meet', 4); exOk(q); } },
    draw(c, q, a) {
      const [m, n] = q.s, side = m.x < n.x ? 1 : -1, love = q.r > 0;
      c.setLineDash([4, 12]); c.lineWidth = 4; c.lineCap = 'round'; c.strokeStyle = '#ff86bd'; c.beginPath(); c.moveTo(m.x, m.y - 40); c.lineTo(n.x, n.y - 40); c.stroke(); c.setLineDash([]);
      q.s.forEach((s, i) => exFig(c, s.x, s.y, 1.6, { type: s.ty, skin: i * 2, tint: i * 2, face: love ? 'love' : 'happy', arm: 1.6, arm2: -.3, d: (i ? -1 : 1) * side }));
      if (q.g < 0 && !love) { const u = EX.t * .8 % 1; exFinger(c, a.w * (.17 + u * .5), a.y + a.h * .56, .75); }
      if (love) for (let i = 0; i < 4; i++) heart(c, '#ff4f8b', (m.x + n.x) / 2 + (i - 1.5) * 24, a.y + 24 + Math.sin(EX.t * 6 + i) * 8, 9);
    } },
  when: { fix: 1, over: () => false,
    init(q) { q.at = rnd(1, 2.2); q.lim = q.at + [.95, .75, .6][EX.lv]; q.ty = exType(); },
    down(q) { if (q.t >= q.at) exOk(q); else exNg(q, q.d.ng); },
    tick(q) { if (!q.pop && q.t >= q.at) { q.pop = true; sfx('bell'); } },
    draw(c, q, a) {
      const on = q.t >= q.at, u = Math.min(1, q.t / q.at);
      if (on) for (let i = 0; i < 12; i++) { const an = i * TAU / 12 + EX.t; c.strokeStyle = '#ffd21a'; c.lineWidth = 5; c.lineCap = 'round'; seg(c, a.cx + Math.cos(an) * 74, a.cy + Math.sin(an) * 62, a.cx + Math.cos(an) * 90, a.cy + Math.sin(an) * 76); }
      if (q.d.c === 13) {
        const s = on ? 1.3 : .7 + u * .2 + Math.sin(q.t * 9) * .03, late = q.r < 0 && on;
        c.save(); c.translate(a.cx, a.cy + 12); c.scale(s, s); const col = late ? '#3a2a22' : on ? '#e59a48' : '#f7e7cf';
        box(c, col, -46, -26, 92, 58, 18); ball(c, col, -28, -26, 20); ball(c, col, 0, -32, 23); ball(c, col, 28, -26, 20); drawFace(c, on ? late ? 'cry' : 'happy' : 'sleep', 0, false, late, -2.5); c.restore();
      } else exFig(c, a.cx, a.y + a.h - 6, 1.75, { type: [0, 1, 3, 4, 9][q.ty % 5], grow: on ? 1 : u * .74, face: q.r < 0 ? 'cry' : on ? 'happy' : 'shut', arm: on ? 2.4 : .4, arm2: on ? -2.4 : -.4, tint: 1 });
    } },
  fast: { lim: 3.8, min: 2.2,
    down(q, x, y) { q.x = x; q.y = y; q.st = performance.now(); },
    move(q, x, y) { const now = performance.now(); if (Math.hypot(x - q.x, y - q.y) > 105 && now - q.st < 340) { sfx('slip'); exOk(q); } else if (now - q.st >= 340) { q.x = x; q.y = y; q.st = now; } },
    draw(c, q, a) {
      const u = Math.min(1, EX.t * 1.1 % 1 * 3), y = a.cy + 8; c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#45456a'; for (let i = 0; i < 3; i++) seg(c, 26 + i * 16, y - 26 + i * 26, a.w - 70 + i * 16, y - 26 + i * 26);
      c.save(); c.translate(a.cx, y); c.rotate(q.r > 0 ? EX.t * 14 : -.3); for (const k of [-1.15, 0, 1.15]) { c.save(); c.rotate(k); c.fillStyle = '#ffd640'; c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(-13, 36, 3, 50); c.quadraticCurveTo(10, 30, 9, 0); c.fill(); c.restore(); } box(c, '#8a5a20', -5, -17, 10, 13, 3); ball(c, '#ffe88a', 0, 0, 12); c.restore();
      if (!EX.pt) exFinger(c, 40 + u * (a.w - 80), y - 14, .8, { rot: .35, face: 'wow' });
    } },
  small: { lim: 5, min: 3.4, init(q, a) { q.need = q.d.n; EK.small.put(q, a); },
    put(q, a) { q.x = rnd(.14, .86) * a.w; q.y = rnd(a.y + 26, a.y + a.h - 38); },
    down(q, x, y, a) { if (Math.hypot(q.x - x, q.y - y) > 34) { sfx('ui'); return; } q.n++; sfx('meet', q.n); if (q.n >= q.need) exOk(q); else EK.small.put(q, a); },
    draw(c, q, a) {
      const x = q.x + Math.sin(EX.t * 5) * 5, y = q.y, w = Math.sin(EX.t * 30) * 2;
      c.strokeStyle = '#7de8c6'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, 25 + Math.sin(EX.t * 6) * 3, 0, TAU); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 1.5; for (let i = -1; i < 2; i++) { seg(c, x + i * 3, y, x + i * 4 + w, y + 6); seg(c, x + i * 3, y, x + i * 4 - w, y - 6); }
      ball(c, '#fff', x - 6, y, 3.6); ball(c, '#fff', x, y, 2.4); ball(c, '#fff', x + 5, y, 3); exPips(c, q, a);
    } },
  slow: { lim: 5, min: 3.4,
    down(q, x, y) { q.lx = x; q.ly = y; q.v = 0; q.st = performance.now(); },
    move(q, x, y) {
      const now = performance.now(), dt = Math.max(4, now - q.st) / 1000, d = Math.hypot(x - q.lx, y - q.ly);
      q.v += (d / dt - q.v) * .25; q.st = now; q.lx = x; q.ly = y;
      if (q.v > 380) { q.n = 0; q.v = 0; q.ms = .7; sfx('slip'); return; }
      q.n += d; if (q.n >= 170) exOk(q);
    },
    tick(q, dt) { if (q.ms > 0) q.ms -= dt; },
    draw(c, q, a) {
      const k = Math.min(1, q.n / 170), x0 = 44, x1 = a.w - 44, y = a.y + a.h - 24; c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#45456a'; seg(c, x0, y, x1, y); if (k > 0) { c.strokeStyle = '#ffd21a'; seg(c, x0, y, x0 + (x1 - x0) * k, y); }
      exFig(c, x0 + (x1 - x0) * k, y - 12 - Math.abs(Math.sin(EX.t * 2)) * 6, 1.8, { type: 0, ghost: 1, ph: EX.t * 4, face: q.ms > 0 ? 'wow' : 'happy' });
      if (q.ms > 0) exT(c, '足音がした！ もう一度', a.cx, a.y + 16, 18, '#ffb0c4');
      if (!EX.pt && k < .02) exFinger(c, a.cx + Math.sin(EX.t) * a.w * .28, a.cy - 10, .75, { face: 'shut' });
    } },
  choice: { lim: 4.2, min: 2.6, init(q) { q.need = q.d.n; q.s = exShuffle(q.d.o.map((_, i) => i)); },
    at(q, a, i) { const n = q.s.length, w = (a.w - 24 - (n - 1) * 8) / n; return { x: 12 + i * (w + 8), y: a.cy - 42, w, h: 76 }; },
    down(q, x, y, a) {
      const i = q.s.findIndex((_, k) => { const b = EK.choice.at(q, a, k); return x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 8 && y <= b.y + b.h + 12; }); if (i < 0) return;
      if (q.s[i]) { exNg(q, q.d.ng); return; }
      q.n++; sfx('stack', q.n); if (q.n >= q.need) exOk(q); else exShuffle(q.s);
    },
    draw(c, q, a) { q.s.forEach((o, i) => { const b = EK.choice.at(q, a, i); box(c, '#11111f', b.x, b.y + 5, b.w, b.h, 16); box(c, '#fffdf5', b.x, b.y, b.w, b.h, 16); exT(c, q.d.o[o], b.x + b.w / 2, b.y + b.h / 2, Math.min(q.d.o[o].length > 4 ? 17 : 21, (b.w - 12) / q.d.o[o].length), '#26233a', b.w - 12); }); if (q.need > 1) exPips(c, q, a); } },
  odd: { lim: 5, min: 3.2, init(q) { q.ty = exType(); q.at = Math.random() * 5 | 0; q.v = Math.random() * 5 | 0; },
    down(q, x, y, a) { if (y < a.y - 6) return; const i = clamp(x / (a.w / 5) | 0, 0, 4); if (i === q.at) exOk(q); else exNg(q, q.d.ng); },
    draw(c, q, a) {
      const s = Math.min(1.75, a.w / 5 / 40), V = [{ umb: .9, arm: 2.95 },{ face: 'sleep' }, { arm: 2.7 }, { crown: true }, { rot: .5 }][q.v];
      for (let i = 0; i < 5; i++) { const w = i === q.at; exFig(c, (i + .5) * a.w / 5, a.y + a.h * .82 - Math.abs(Math.sin(EX.t * 4 + i)) * 5, s, Object.assign({ type: q.ty, tint: 2, face: 'n' }, w ? V : {})); if (w && q.r) { c.strokeStyle = '#ff5b5b'; c.lineWidth = 5; c.beginPath(); c.ellipse((i + .5) * a.w / 5, a.y + a.h * .82 - 24 * s, a.w / 11, 34 * s, 0, 0, TAU); c.stroke(); } }
    } }
};
const drawFaceAt = (c, k, x, y) => { c.save(); c.translate(x, y); drawFace(c, k, -2, false, false, -2.5); c.restore(); };
function exPips(c, q, a) { for (let i = 0; i < q.need; i++) { const x = a.cx + (i - (q.need - 1) / 2) * 19, y = a.y + a.h - 3; ball(c, '#11111f', x, y, 8); ball(c, i < q.n ? '#ffd21a' : '#6d6884', x, y, 5.5); } }

// ---------- 進行 ----------
function exSize() {
  EX.w = Math.min(W, 470); EX.h = Math.max(document.getElementById('panel').offsetHeight, 252);
  exPad.width = Math.max(1, Math.round(EX.w * DPR)); exPad.height = Math.max(1, Math.round(EX.h * DPR)); exPad.style.width = EX.w + 'px'; exPad.style.height = EX.h + 'px';
  const y = 82, h = EX.h - y - 14, o = EX.a, q = EX.q; EX.a = { w: EX.w, y, h, cx: EX.w / 2, cy: y + h / 2 };
  if (!EX.on || !q || !o || (o.w === EX.w && o.h === h)) return; // 試験の途中で画面の大きさが変わったら、住人やアリの位置も合わせる（画面の外に出て、押せなくならないように）
  const fit = s => { s.x *= EX.w / o.w; s.y = y + (s.y - o.y) * h / o.h; };
  if (q.d.k === 'order' || q.d.k === 'drag') q.s.forEach(fit); else if (q.d.k === 'small') fit(q);
}
function exPick() { // はじめは分かりやすいもの。同じ種類は出さず、「さわらない」を1問まぜる
  const all = exShuffle(EXAM.slice()), used = new Set(['still']), o = [], add = d => { o.push(d); used.add(d.k); };
  add(all.find(d => ['tap', 'rub', 'spin', 'swipe'].includes(d.k)));
  for (const d of all) if (o.length < EX_LEN - 2 && !used.has(d.k)) add(d);
  o.splice(2 + (Math.random() * 5 | 0), 0, all.find(d => d.k === 'still')); o.push(EX_LAST); return o;
}
function startExam() {
  if (EX.on || !started) return;
  sndInit(); ['book', 'maker', 'photo', 'cert', 'bexam'].forEach(id => { $(id).hidden = true; });
  if (!$('mail').hidden) { $('mail').hidden = true; mailT = 40; } // 試験中は押せないので、通知表のお届けは、終わってから出しなおす
  if (auto) setAuto(false);
  mixOn = false; $('hint').classList.remove('on'); cheese = 0; toasts.length = 0; toastT = Math.min(toastT, .25); guide = null; conv = null;
  OD.n = 0; if (OD.on) endOrder(); // 号令の途中なら、やめさせてから始める
  EX.on = true; EX.ph = 'intro'; EX.t = 0; EX.i = 0; EX.q = null; EX.pt = null; EX.res = []; EX.list = exPick();
  setRule(4, 'book', true); if (toasts.length) { toasts.length = 0; toldBack = false; } // 第27条の公布中に始めた時、終わりのお知らせが試験中に出ないようにする（つぎの時に出す）
  exSize(); $('exam').hidden = false; sfx('bell');
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}
function exNext() {
  if (EX.i >= EX.list.length) { endExam(false); return; }
  const d = EX.list[EX.i], K = EK[d.k], q = { d, n: 0, t: 0, r: 0, sum: 0, need: 1, txt: d.t, lim: K.lim || 4 };
  setRule(d.c, 'exam', true); if (d.mix !== undefined) setMix(d.mix, 'exam');
  if (!K.fix) q.lim = Math.max(K.min || 2.2, q.lim * [1, .8, .66][EX.lv] * (1 - .02 * EX.i));
  if (K.init) K.init(q, EX.a);
  EX.q = q; EX.ph = 'ready'; EX.t = 0;
}
function exMark(q) {
  const ok = q.r > 0; EX.ph = 'mark'; EX.t = 0; EX.res.push({ c: q.d.c, last: q.d === EX_LAST, ok });
  if (ok) { q.msg = pick(['守れた', '合格', 'りっぱ', 'お手本']); cheer = .9; sfx('stamp'); } else sfx('bug');
  let run = 0; for (let i = EX.res.length - 1; i >= 0 && EX.res[i].ok; i--) run++; // つづけて守れると、町が盛りあがっていく
  if (run > 1) { burst('conf', L.cx, L.hz + 30, Math.min(40, run * 5), ['#ffd21a', '#ff86bd', '#7fd3f0', '#fff']); q.run = run; }
  const who = P.filter(p => Math.abs(p.x) < .95 && p.bug <= 0 && !p.held);
  if (who.length) say(pick(who), pick(ok ? ['指が、守った！', '見た？ いまの指', 'お手本だ', '指とは思えない', 'まじめな指だ'] : ['指が、ムシした！', '（見なかったことに）', 'どんまい、指', 'わざとですよね？', '指も、人間だもの']), 1.5);
}
function updExam(dt) {
  if (!EX.on || !allShut()) return;
  EX.t += dt; const q = EX.q;
  if (EX.ph === 'ready') {
    if (EX.t < (EX.lv ? .9 : 1.25)) return;
    EX.ph = 'ask'; EX.t = 0; sfx('set');
    // 早めになぞり始めていた指は、そのまま数える
    if (EX.pt && ['rub', 'spin', 'swipe', 'hold', 'slow', 'drag', 'opp', 'fast'].includes(q.d.k)) EK[q.d.k].down(q, EX.pt.x, EX.pt.y, EX.a);
  } else if (EX.ph === 'ask') {
    const K = EK[q.d.k]; q.t += dt; if (K.tick) K.tick(q, dt);
    if (!q.r && EX.t >= q.lim) { if (K.over && K.over(q)) exOk(q); else exNg(q, q.d.late || '時間ぎれ'); }
    if (q.r) exMark(q);
  } else if (EX.ph === 'mark' && EX.t > (q.r > 0 ? .85 : 1.25)) { EX.i++; exNext(); }
}
function endExam(quit) {
  EX.on = false; EX.pt = null; $('exam').hidden = true; setRule(4, 'book', true); lampUI();
  if (quit) { sfx('ui'); EX.wait = 120; return; }
  const pts = Math.round(EX.res.filter(r => r.ok).length * 100 / EX_LEN), lv = EX.lv, up = pts >= 90 && lv < 2;
  LOG.exam++; LOG.examS = Math.max(LOG.examS, pts); EX.best = Math.max(EX.best, pts);
  if (up) { EX.lv++; EX.best = 0; }
  try { const url = makeLicense(pts, lv); shot = { exam: true, up, url, news: false }; showShot(url); $('photo').hidden = false; } catch (e) { toast('試験の結果は' + pts + '点。免許証は、印刷に失敗した'); }
  sfx(pts >= 80 ? 'finale' : pts >= 40 ? 'thanks' : 'slip'); wishDo('exam'); save();
}

// ---------- 指の操作 ----------
const exAt = e => { const b = exPad.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, id: e.pointerId }; };
exEl.addEventListener('pointerdown', e => {
  if (!EX.on || e.target.tagName === 'BUTTON') return;
  e.preventDefault(); sndInit(); try { exEl.setPointerCapture(e.pointerId); } catch (_) {}
  const p = EX.pt = exAt(e), q = EX.q;
  if (EX.ph === 'intro') { if (EX.t > .35) exNext(); return; }
  if (EX.ph === 'ask' && q && !q.r && EK[q.d.k].down) EK[q.d.k].down(q, p.x, p.y, EX.a);
});
exEl.addEventListener('pointermove', e => {
  if (!EX.on || !EX.pt || EX.pt.id !== e.pointerId) return;
  const p = EX.pt = exAt(e), q = EX.q;
  if (EX.ph === 'ask' && q && !q.r && EK[q.d.k].move) EK[q.d.k].move(q, p.x, p.y, EX.a);
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => exEl.addEventListener(n, e => {
  if (!EX.pt || EX.pt.id !== e.pointerId) return; EX.pt = null; const q = EX.q;
  if (EX.on && EX.ph === 'ask' && q && !q.r && EK[q.d.k].up) EK[q.d.k].up(q);
}));
document.getElementById('exquit').addEventListener('click', () => { if (EX.on) endExam(true); });
document.getElementById('bexam').addEventListener('click', () => startExam());

// 5条施行すると、町の画面に受付ボタンが出る
function updInvite(dt, open) {
  const b = $('bexam');
  if (!b.hidden) { if ((EX.inv -= dt) <= 0 || !$('mail').hidden) { b.hidden = true; EX.wait = 90; } return; }
  if (!open || LOG.exam || found.size < 5 || !$('mail').hidden || CO.on || !coLate() || toastT > 0 || toasts.length || (EX.wait -= dt) > 0) return;
  b.hidden = false; EX.inv = 18; sfx('bell');
}

// ---------- 描画 ----------
function drawExam() {
  const c = exX, w = EX.w, h = EX.h, a = EX.a, q = EX.q;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#26263c'; c.fillRect(0, 0, exPad.width, exPad.height); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  c.fillStyle = nowRule().col; c.fillRect(0, 0, w, 5);
  if (EX.ph === 'intro') {
    const s = Math.min(1, w / 390);
    exT(c, '指の路上試験', w / 2, 40, 27 * s); exT(c, EX_LV[EX.lv] + 'コース' + (EX.best ? '・最高 ' + EX.best + '点' : ''), w / 2, 68, 14, '#ffd21a');
    exT(c, '今度は、あなたの指が信号を守る番。', w / 2, 98, 16 * s); exT(c, '全10問。出た指示に、指で従うこと。', w / 2, 122, 16 * s);
    const k = 1 + Math.sin(EX.t * 5.5) * .025; c.save(); c.translate(w / 2, h - 72); c.scale(k, k); box(c, '#17c964', -118 * s, -25, 236 * s, 50, 14); exT(c, 'タップして開始', 0, 1, 20, '#08331a'); c.restore();
    exFinger(c, w - 34, h - 84 + Math.sin(EX.t * 4) * 5, .8, { rot: -.25 }); return;
  }
  if (!q) return;
  for (let i = 0; i < EX_LEN; i++) { // これまでの合否
    const r = EX.res[i], x = 20 + i * 17, y = 24; ball(c, r ? r.ok ? '#17c964' : '#ff5b5b' : i === EX.i ? '#fff' : '#45456a', x, y, 6);
    if (r && !r.ok) { c.strokeStyle = '#26263c'; c.lineWidth = 2; seg(c, x - 2.5, y - 2.5, x + 2.5, y + 2.5); seg(c, x + 2.5, y - 2.5, x - 2.5, y + 2.5); }
  }
  exT(c, q.txt, w / 2, 53, Math.min(21, (w - 24) / q.txt.length), '#fff', w - 24); // せまい画面では、横につぶさずに文字を小さくする
  const ask = EX.ph === 'ask', k = ask ? clamp(1 - EX.t / q.lim, 0, 1) : EX.ph === 'ready' ? 1 : 0;
  box(c, '#11111f', 16, 70, w - 32, 7, 3.5); if (k > .01) box(c, k < .3 ? '#ff5b5b' : ask ? '#ffd21a' : '#6d6884', 16, 70, (w - 32) * k, 7, 3.5);
  c.save(); if (EX.ph === 'ready') c.globalAlpha = .55; EK[q.d.k].draw(c, q, a); c.restore();
  if (EX.ph === 'ready') { const s = 1 + Math.max(0, .2 - EX.t) * 3; c.save(); c.translate(w / 2, a.cy); c.scale(s, s); box(c, '#fffdf5', -62, -23, 124, 46, 14); exT(c, 'よーい', 0, 1, 24, '#26233a'); c.restore(); }
  if (EX.pt && ask) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(EX.pt.x, EX.pt.y, 24, 0, TAU); c.stroke(); }
  if (EX.ph === 'mark') { // 合否のハンコ
    const u = Math.min(1, EX.t / .13), s = 2.2 - 1.2 * u, ok = q.r > 0, col = ok ? '#d3202f' : '#4b4666'; c.font = '900 25px ' + FONT;
    const bw = Math.min(w - 40, Math.max(120, c.measureText(q.msg).width + 40)); c.save(); c.globalAlpha = u; c.translate(w / 2, a.cy); c.rotate(ok ? -.08 : .05); c.scale(s, s);
    box(c, '#fffdf5', -bw / 2, -32, bw, 64, 12); c.strokeStyle = col; c.lineWidth = 5; rr(c, -bw / 2, -32, bw, 64, 12); c.stroke(); exT(c, q.msg, 0, 1, 25, col, bw - 22); c.restore();
    if (q.run) { box(c, '#26263c', w / 2 - 66, a.cy + 42, 132, 26, 13); exT(c, q.run + '問つづけて守った', w / 2, a.cy + 55, 14, '#ffd21a', 122); }
  }
}

// ---------- 免許証 ----------
function makeLicense(pts, lv) {
  const o = document.createElement('canvas'), c = o.getContext('2d'), ink = '#26233a', F = (w, n) => { c.font = w + ' ' + n + 'px ' + FONT; }, ng = EX.res.filter(r => !r.ok);
  const name = pts >= 100 ? '守りすぎ免許' : pts >= 80 ? '守り免許' : pts >= 50 ? '仮の守り免許' : pts > 0 ? '補習のご案内' : '信号ムシ認定';
  const bad = ng.length ? ng[0].last ? '最後の1問' : SHORT[ng[0].c] || '消灯' : '';
  const cond = !ng.length ? 'とくになし。指として、申しぶんない。' : pts === 0 ? '虫としてなら、たいへん優秀。' : '「' + bad + '」のときは、' + pick(['ポケットにいること。', '手袋をすること。', 'となりの指と歩くこと。', '深呼吸をすること。', '親指に相談すること。']);
  o.width = 900; o.height = 660; c.fillStyle = '#fffdf5'; c.fillRect(0, 0, 900, 660);
  c.fillStyle = ['#bdf0d1', '#bcd4ff', '#ddc6fb'][lv]; c.fillRect(0, 0, 900, 104); c.fillStyle = ink; c.fillRect(0, 104, 900, 6);
  c.textBaseline = 'middle'; c.textAlign = 'left'; F(900, 52); c.fillText('指の免許証', 40, 55); c.textAlign = 'right'; F(800, 30); c.fillText(EX_LV[lv] + 'コース', 860, 57);
  // 顔写真
  c.save(); c.beginPath(); c.rect(40, 138, 230, 306); c.clip(); c.fillStyle = pts >= 50 ? '#a9dcf5' : '#c9c4d6'; c.fillRect(40, 138, 230, 306);
  exFinger(c, 155, pts >= 100 ? 232 : 196, 3.1, { face: pts >= 80 ? 'happy' : pts >= 50 ? 'n' : 'cry' });
  if (pts >= 100) poly(c, '#ffc928', [112, 240, 102, 178, 134, 208, 155, 166, 176, 208, 208, 178, 198, 240]);
  if (!pts) { c.strokeStyle = '#33291f'; c.lineWidth = 7; c.lineCap = 'round'; seg(c, 140, 202, 118, 156); seg(c, 170, 202, 192, 156); ball(c, '#33291f', 118, 156, 8); ball(c, '#33291f', 192, 156, 8); }
  c.restore(); c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(40, 138, 230, 306);
  // 記入らん
  const row = (l, v, y, n, m) => { c.textAlign = 'left'; F(700, 24); c.fillStyle = '#6d6884'; c.fillText(l, 302, y); F(900, n); c.fillStyle = ink; c.fillText(v, 372, y, m); };
  row('氏名', '空の指', 164, 38, 280); row('住所', '画面の、すぐ外', 226, 34, 290); row('種類', name, 296, 48, 300);
  c.fillStyle = '#ddd4bf'; [195, 257, 340].forEach(y => c.fillRect(300, y, y < 330 ? 370 : 560, 3));
  F(700, 24); c.fillStyle = '#6d6884'; c.fillText('条件', 302, 374); c.fillStyle = ink; F(800, 31); wrapText(c, cond, 484).slice(0, 2).forEach((l, i) => c.fillText(l, 372, 374 + i * 42));
  // 点数のハンコ
  c.save(); c.translate(776, 226); c.rotate(-.12); c.strokeStyle = c.fillStyle = '#d3202f'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 84, 0, TAU); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 73, 0, TAU); c.stroke();
  c.textAlign = 'center'; F(900, pts > 99 ? 62 : 76); c.fillText(String(pts), 0, -8); F(900, 26); c.fillText('点', 0, 45); c.restore();
  // 10問の記録
  EX.res.forEach((r, i) => {
    const x = 81 + i * 82, y = 500; ball(c, ink, x, y, 30); ball(c, RULES[r.c].col, x, y, 25); if (r.last) { c.fillStyle = RULES[0].col; c.beginPath(); c.arc(x, y, 25, -Math.PI / 2, Math.PI / 2); c.fill(); }
    c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = r.ok ? '#d3202f' : '#6d6884'; if (r.ok) { c.beginPath(); c.arc(x, 557, 13, 0, TAU); c.stroke(); } else { seg(c, x - 10, 547, x + 10, 567); seg(c, x + 10, 547, x - 10, 567); }
  });
  c.fillStyle = ink; c.fillRect(0, 590, 900, 70); c.fillStyle = '#fff'; c.textAlign = 'left'; F(900, 30); c.fillText('守りすぎる交差点', 40, 626); c.textAlign = 'right'; F(700, 25); c.fillText('つぎに信号が変わるまで有効', 860, 627);
  return o.toDataURL('image/png');
}

// 投書と通知表にも、試験を足す
WISH.push({ t: '指にも、試験を受けてほしい', k: 'exam', need: 6 });
FINGER.push(['試験に強い指', '守らせるだけでなく、自分でも守るタイプ。住人が、はじめて親近感をもちました。']);
