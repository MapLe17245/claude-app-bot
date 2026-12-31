'use strict';
// ===== 指で引く白線：道をなぞると横断歩道になり、全員がそのとおりに渡る =====
// 位置は町の座標（-1〜1）、長さ（cum・len・s）は画面の px ÷ L.s で持つ
const WL = { on: false, pts: [], cum: [], len: 0, loop: false, kind: 0, t: 0, s: 0, d: null, hint: 0, tip: { hi: true, bt: '', bo: 0 } };
const lineF = new Set(), WL_MAX = 1500, WL_LIFE = 60;

// n:名前 d:説明 w:渡っている人のセリフ loop:輪になっているか f:見本の形（u は 0〜1）
const LINES = [
  { n: 'ただの近道', d: 'まっすぐ。町でいちばん、おもしろみのない白線。', w: ['まっすぐだ', '近い！', 'もう着いた', 'むだがない'], f: u => [-.85 + 1.7 * u, .6 - 1.2 * u] },
  { n: '寄り道横断歩道', d: '少しだけ曲がる。理由は、だれも聞かない。', w: ['なぜ曲がるの', '白線どおりです', '道が、そう言うので', '指が引いたそうです'], f: u => [-.85 + 1.7 * u, .55 * Math.sin(u * Math.PI * 1.5)] },
  { n: 'ぎざぎざ横断歩道', d: '曲がり角で、全員が左右を確認する。', w: ['右！ 左！ 右！', '目がまわる', 'かどが多い', '急に曲がるな！'], f: u => { const a = u * 5, k = Math.floor(a), f = a - k; return [-.9 + 1.8 * u, .55 * (k % 2 ? 1 - 2 * f : 2 * f - 1)]; } },
  { n: '遠まわり横断歩道', d: '向こう側は、すぐそこに見えている。', w: ['長い…', '向こう、見えてるのに', '休憩所は？', 'まだ半分です'], f: u => [.8 * Math.cos(u * Math.PI * 3), -.75 + 1.5 * u] },
  { n: 'うずまき横断歩道', d: '渡りおわると、なぜか外にいる。', w: ['まわってる？', '景色が同じだ', 'どこへ向かうの', '中心、せまかった'], f: u => { const a = u * TAU * 2.75, r = .1 + .82 * u; return [Math.cos(a) * r, Math.sin(a) * r * .92]; } },
  { n: '終わらない横断歩道', d: '渡りきった人は、まだいない。', w: ['終わりがない', 'また会ったね', '3周目です', '渡りきれない'], loop: 1, f: u => [.78 * Math.cos(u * TAU), .7 * Math.sin(u * TAU)] },
  { n: '8の字横断歩道', d: 'まんなかで毎回、ゆずりあいが起きる。', w: ['まんなか、こわい', 'お先にどうぞ', 'ぶつかる！', 'さっきの人だ'], loop: 1, f: u => [.82 * Math.sin(u * TAU), .62 * Math.sin(u * TAU * 2)] },
  { n: '星形横断歩道', d: '上から見ないと、だれも気づかない。', w: ['とがってる！', '上から見たい', 'これは、何の形？', 'かどで足がつる'], loop: 1, f: u => { const a = u * 5, k = Math.floor(a) % 5, f = a - Math.floor(a), p = j => { const q = -Math.PI / 2 + j * TAU * 2 / 5; return [Math.cos(q) * .86, Math.sin(q) * .86]; }, m = p(k), n = p(k + 1); return [m[0] + (n[0] - m[0]) * f, m[1] + (n[1] - m[1]) * f]; } },
  { n: '知恵の輪横断歩道', d: '入った人の数と、出た人の数が合わない。', w: ['どっちが先？', 'ここ、通ったよ', 'ほどけない', '地図をください'], loop: 1, f: u => { const a = u * TAU; return [(Math.sin(a) + 2 * Math.sin(2 * a)) / 3 * .85, (Math.cos(a) - 2 * Math.cos(2 * a)) / 3 * .8]; } }
];

// 限定条例・混色条例は、その並び方を見せたいので白線より優先する
const lineOn = () => WL.on && !mixSp && !locR && !EX.on;
const unitD = (a, b) => Math.hypot((a[0] - b[0]) * L.rx, (a[1] - b[1]) * L.ry) / L.s;

// 角をなめらかにして、同じ間かくの点にならべなおす
function smoothLine(src) {
  let p = src;
  for (let k = 0; k < 2; k++) {
    const o = [p[0]];
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }
    o.push(p[p.length - 1]); p = o;
  }
  const out = [p[0]];
  for (const q of p) if (unitD(q, out[out.length - 1]) >= 6) out.push(q);
  if (out.length < 2 || unitD(p[p.length - 1], out[out.length - 1]) > 1) out.push(p[p.length - 1]);
  return out;
}
// 白線の上の位置。v がマイナスなら、入口の手前で順番を待つ列
function linePt(v) {
  const p = WL.pts, m = WL.cum;
  if (v <= 0 && !WL.loop) {
    const j = Math.min(4, p.length - 1), k = v / (m[j] || 1);
    return { x: clamp(p[0][0] + (p[j][0] - p[0][0]) * k, -L.xl, L.xl), y: clamp(p[0][1] + (p[j][1] - p[0][1]) * k, -.96, 1), dx: p[j][0] - p[0][0] };
  }
  if (WL.loop) v = ((v % WL.len) + WL.len) % WL.len;
  let a = 0, b = m.length - 1;
  while (b - a > 1) { const c = (a + b) >> 1; if (m[c] <= v) a = c; else b = c; }
  const k = clamp((v - m[a]) / (m[b] - m[a] || 1), 0, 1);
  return { x: p[a][0] + (p[b][0] - p[a][0]) * k, y: p[a][1] + (p[b][1] - p[a][1]) * k, dx: p[b][0] - p[a][0] };
}
// 引いた線の形を見分ける
function lineKind() {
  const n = clamp(Math.round(WL.len / 20), 8, 90), q = [], tr = [];
  for (let j = 0; j <= n; j++) { const o = linePt(WL.loop && j === n ? 0 : Math.max(.01, j / n * WL.len)); q.push([o.x * L.rx, o.y * L.ry]); }
  const an = j => Math.atan2(q[j + 1][1] - q[j][1], q[j + 1][0] - q[j][0]);
  for (let j = 1; j < n; j++) tr.push(normRot(an(j) - an(j - 1)));
  if (WL.loop) tr.push(normRot(an(0) - an(n - 1)));
  let A = 0, B = 0, corner = 0, flip = 0, last = 0, sharp = 0; // sharp：とがった角だけで曲がった量
  tr.forEach(a => { A += a; B += Math.abs(a); });
  for (let j = 0; j < tr.length; j++) {
    const a = tr[j] + (j + 1 < tr.length ? tr[j + 1] : 0);
    if (Math.abs(a) > 1.2) { corner++; sharp += Math.abs(a); if (last && last !== Math.sign(a)) flip++; last = Math.sign(a); j++; }
  }
  A = Math.abs(A);
  // 手で描いた輪は、線がふるえて曲がった量（B）がふえる。差し引き1周（A が 9 まで）なら、多めに見ても「輪」とする
  if (WL.loop) return A > 10.5 && A < 14.6 && corner >= 4 ? 7 : A < 3 ? 6 : A < 9 && B < 15 ? 5 : 8;
  if (A > 8 && A < 14.6 && corner >= 4 && sharp > B * .55) return 7; // 描きはじめと終わりが少しはなれた星。なめらかに巻く「うずまき」は、角が少ない
  if (A > 9) return 4;
  if (unitD(WL.pts[0], WL.pts[WL.pts.length - 1]) / WL.len > .92) return 0;
  return flip >= 3 ? 2 : WL.len > 620 ? 3 : 1;
}

function setLine(src, loop, kind) {
  const p = smoothLine(loop ? src.concat([src[0]]) : src), m = [0];
  for (let i = 1; i < p.length; i++) m.push(m[i - 1] + unitD(p[i], p[i - 1]));
  if (!(m[m.length - 1] > 20)) return;
  if (OD.on) endOrder(); // 号令の途中で引いても、すぐ渡りはじめる
  WL.pts = p; WL.cum = m; WL.len = m[m.length - 1]; WL.loop = !!loop; WL.t = 0; WL.s = 0; WL.hint = 0;
  WL.kind = kind === undefined ? lineKind() : kind; WL.on = true;
  const k = WL.kind, fresh = !lineF.has(k); lineF.add(k); LOG.line++; LOG.lineN = LINES[k].n;
  const q = p[p.length >> 1]; burst('conf', toX(q[0]), toY(q[1]) - 10, 16, ['#fff', '#ffd21a', nowRule().col]);
  seal = { t: 0, txt: '開通' }; conv = null; talkT = 1.3; sfx('join');
  if (mixSp || locR) toast('白線は、ほかの色にすると渡りはじめる');
  else toast('「' + LINES[k].n + '」開通' + (fresh ? '（' + lineF.size + '/' + LINES.length + '）' : ''));
  if (lineF.size < 3 && !WL.told) { WL.told = true; toast(TS_LINE); }
  if (fresh && lineF.size === 3) toast('ほかの形の見本は、法規集の「条例」にある');
  if (fresh && lineF.size === LINES.length) toast('白線を全種類引いた。道は、もう元にもどらない');
  wishDo('line'); save();
}
const TS_LINE = '色を変えても、白線どおりに渡る';
function clearLine(quiet) {
  if (!WL.on) return;
  if (toasts.includes(TS_LINE)) WL.told = false; // まだ読んでいなければ、つぎに引いたときに出す
  dropLike(/^(「.+」開通|色を変えても、白線|白線は、ほかの色)/); // 白線が消えたら、白線のお知らせも引っこめる
  WL.on = false; for (const p of P) { p.hx = clamp(p.x, -1, 1); p.hy = p.y; if (!p.held && !p.ride) retarget(p); }
  if (quiet) return;
  const o = P.filter(p => p.bug <= 0 && !p.held && !(req && req.p === p) && Math.abs(p.x) < 1); if (o.length) say(pick(o), pick(['白線が、消えた…', '自由だ。こわい', 'つぎは、どこを歩けば', '元の道だ']), 2.2);
}

// ---------- 引く操作 ----------
const lineAt = e => [clamp((e.clientX - L.cx) / L.rx, -L.xl, L.xl), clamp((e.clientY - L.cy) / L.ry, -.96, 1)];
function lineStart(e) {
  if (WL.d || EX.on || e.clientY < L.hz + 4 || e.clientY > L.bot) return;
  WL.d = { id: e.pointerId, pts: [lineAt(e)], len: 0, n: 0, told: false };
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
}
cv.addEventListener('pointermove', e => {
  const d = WL.d; if (!d || e.pointerId !== d.id) return;
  if (EX.on) { WL.d = null; return; }
  const q = lineAt(e), g1 = unitD(q, d.pts[d.pts.length - 1]); if (g1 < 6) return;
  d.pts.push(q); d.len += g1; d.kx = e.clientX; d.ky = e.clientY;
  if (d.len > 34 && WL.on) clearLine(true); // 新しい線を引きはじめたら、前の線は消す
  if (d.len / 24 > d.n) { d.n = Math.ceil(d.len / 24); sfx('paint', d.n); }
  if (d.len > 90 && !d.told) {
    d.told = true; const o = P.filter(p => p.bug <= 0 && !p.held && !(req && req.p === p) && Math.abs(p.x) < 1);
    if (o.length) say(pick(o), pick(['道が、ふえてる', 'なにか引いてる…', '工事ですか？', '聞いてないですよ']), 1.8);
  }
  if (d.len > WL_MAX) { toast('ペンキが、なくなった'); lineEnd(); }
});
function lineEnd() {
  const d = WL.d; if (!d) return; WL.d = null;
  if (d.len < 70) { // 短いときは、ただのタップ。白線の上なら消す
    if (d.len < 14 && WL.on && WL.pts.some(p => unitD(p, d.pts[0]) < 18)) { sfx('off'); clearLine(); }
    return;
  }
  const a = d.pts[0], b = d.pts[d.pts.length - 1], gap = unitD(a, b);
  setLine(d.pts, d.len > 170 && gap < Math.min(58, d.len * .2));
}
document.getElementById('berase').addEventListener('click', () => { sndInit(); sfx('off'); clearLine(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, e => { if (WL.d && e.pointerId === WL.d.id) lineEnd(); }));

// ---------- 白線を渡る ----------
const LINE_SP = { 3: 1.25, 8: .45, 13: .55, 17: .75, 18: .65, 20: .55, 21: .7, 23: 2.2 };
function lineAct(p, dt, i) {
  const n = P.length, gap = WL.loop ? WL.len / n : Math.max(25, WL.len / n), span = WL.loop ? WL.len : gap * n, v = (WL.s + i * gap) % span, q = linePt(WL.loop ? v : v - (span - WL.len));
  if (cur === 24) { // 消灯のときは、影だけが白線を渡る
    const s = p.sh, e = Math.min(1, dt * 5), dx = q.x - s.x; s.x += dx * e; s.y += (q.y - s.y) * e; s.ph += dt * 8; if (Math.abs(q.dx) > .002) s.dir = q.dx > 0 ? 1 : -1;
    p.ox = s.x - p.x; p.oy = s.y - p.y; T.arm = Math.sin(clock + p.seed * 9) > .4 ? 2.5 : .2; return;
  }
  const d = moveTo(p, q.x, q.y, 1.35, dt); T.leg = 1; p.ph += dt * 5;
  if (d > .2) { T.leg = 1.5; T.rot = .2; T.arm = 1.4; T.arm2 = -1.2; T.z = Math.abs(Math.sin(p.ph)) * 4; } // 入口まで、走ってもどる
  else if (Math.abs(q.dx) > .004) p.dir = q.dx > 0 ? 1 : -1;
  for (const r of ruleSet()) if (r < 24) MOD[r](p, dt, i); // 白線の上でも、色はちゃんと守る
  if (T.spin && !T.umb) { T.tuck = 1; T.sy = .86; }
}
function lineWords(stop) { return stop ? ['（線の上で、止まる）', '（白線は、ふんでいる）', '（ここで赤か）'] : LINES[WL.kind].w; }

function updLine(dt) {
  if (VT.t > 0) VT.t = myL ? VT.t - dt : 0;
  if (WL.on) {
    WL.t += dt; if (!frozen()) { let sp = 58; for (const r of ruleSet()) sp *= LINE_SP[r] || 1; WL.s += sp * dt * (blinking && cur ? 2 : 1); }
    if (WL.t > WL_LIFE + 2) clearLine();
  }
  const b = $('berase'), hide = !started || !WL.on || !!WL.d || WL.t < 1.5 || EX.on || !$('mail').hidden || !$('bexam').hidden; if (b.hidden !== hide) b.hidden = hide;
  if (!started) return;
  // まだ引いたことがない人へのお手本（出す順番は guide.js が決める）
  if (WL.hint > 0) { WL.hint -= dt; if (WL.d && WL.d.len > 20) WL.hint = 0; }
}

// ---------- 絵 ----------
function band(c, pts, loop, w) {
  if (pts.length < 2) return;
  c.beginPath(); pts.forEach((p, i) => { const x = toX(p[0]), y = toY(p[1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); if (loop) c.closePath();
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#34364d'; c.lineWidth = w; c.stroke();
  c.lineCap = 'butt'; c.strokeStyle = '#fffdf5'; c.lineWidth = w * .74; c.setLineDash([8 * L.s, 7 * L.s]); c.stroke(); c.setLineDash([]);
}
function drawLine(c) { // 地面にかく（住人と影の下）
  if (EX.on) return;
  c.save();
  if (WL.on) { c.globalAlpha = Math.min(1, WL.t * 5) * clamp((WL_LIFE + 2 - WL.t) / 2, 0, 1) * (lineOn() ? 1 : .45); band(c, WL.pts, WL.loop, 32 * L.s); c.globalAlpha = 1; }
  if (WL.d && WL.d.len > 12) band(c, WL.d.pts, false, 32 * L.s);
  if (WL.hint > 0) { const o = [], u = hintU(); for (let i = 0; i <= 24; i++) o.push(hintPt(u * i / 24)); c.globalAlpha = .75 * Math.min(1, WL.hint * 2); band(c, o, false, 32 * L.s); }
  c.restore();
}
const hintU = () => Math.min(1, ((7 - WL.hint) / 2.6 % 1) * 1.25), hintPt = u => { const p = LINES[1].f(u); return [p[0] * .72, p[1] * .7 + .1]; };
function drawLineTop(c) { // 住人の上にかく（ローラーと、お手本の指）
  if (EX.on) return;
  const d = WL.d;
  if (d && d.len > 12) {
    const x = d.kx, y = d.ky - 6, k = clamp(1 - d.len / WL_MAX, 0, 1), s = L.s;
    c.save(); c.translate(x, y); c.rotate(.5); c.scale(s, s); c.lineCap = 'round'; c.strokeStyle = '#26233a'; c.lineWidth = 9; seg(c, 0, -8, 0, -46); c.strokeStyle = '#ff8a1f'; c.lineWidth = 5; seg(c, 0, -26, 0, -46);
    box(c, '#26233a', -21, -11, 42, 21, 9); box(c, '#fffdf5', -18, -8, 36, 15, 6); c.restore();
    c.save(); c.translate(x, Math.max(bTop + 12, y - 66 * s)); box(c, '#26233a', -34, -7, 68, 14, 7); box(c, k < .25 ? '#ff5b5b' : '#fffdf5', -31, -4, Math.max(8, 62 * k), 8, 4); c.restore(); // のこりのペンキ
  }
  if (WL.hint > 0) {
    const p = hintPt(hintU()), x = toX(p[0]), y = toY(p[1]); c.save(); c.globalAlpha = Math.min(1, WL.hint * 2);
    c.beginPath(); c.arc(x, y, 17, 0, TAU); c.fillStyle = 'rgba(255,210,26,.45)'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#26233a'; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffd21a'; c.stroke(); c.restore();
    bubble(c, x, y - 18, '道をなぞると、白線が引ける', Math.min(1, WL.hint * 2), false, WL.tip);
  }
}

// ---------- 法規集のページ（見つけた形は、タップで引ける。まだの形は、影だけ見える） ----------
function lineBook(l, sec) {
  sec('白線 ' + lineF.size + '/' + LINES.length, '町の道を指でなぞると引ける。見つけた形は、タップで引きなおせる。');
  LINES.forEach((r, i) => {
    const ok = lineF.has(i), b = document.createElement('button'), k = document.createElement('canvas'), d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p');
    b.className = 'ent' + (ok ? '' : ' no'); h.textContent = ok ? r.n : '？？？'; p.textContent = ok ? r.d : 'この形に、道をなぞる。';
    figIcon(k, c => {
      c.beginPath(); for (let j = 0; j <= 100; j++) { const q = r.f(j / 100), x = q[0] * 22, y = q[1] * 22 - 25; j ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.strokeStyle = '#34364d'; c.lineWidth = 6.5; c.stroke(); c.lineCap = 'butt'; c.strokeStyle = '#fffdf5'; c.lineWidth = 4; c.setLineDash([2.4, 2]); c.stroke();
    }, 50, 50);
    d.append(h, p); b.append(k, d);
    if (ok) b.addEventListener('click', () => { const o = [], n = r.loop ? 100 : 101; for (let j = 0; j < n; j++) o.push(r.f(j / 100)); $('book').hidden = true; sndInit(); setLine(o, !!r.loop, i); });
    l.append(b);
  });
}

// 投書と通知表にも足す
WISH.push({ t: '好きな道を、渡ってみたい', k: 'line', need: 3 });
FINGER.push(['道路の気分屋', '思いつきで白線を引くタイプ。町の地図は、もう印刷が追いつきません。']);
