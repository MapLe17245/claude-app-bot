'use strict';
// ===== 押しボタンの号令：手前の信号機の黄色いボタンを押した「回数」で、全員のすることが変わる =====
const OD = { n: 0, wait: 0, on: null, t: 0, i: 0, k: 0, side: 2, dip: 0, fresh: false, shake: 0, rt: 0, mark: new Set() };
const ordF = new Set();
LOG.order = 0;
const orderOn = () => !!OD.on && !EX.on;
const once = k => !OD.mark.has(k) && !!OD.mark.add(k); // 号令1回につき、1度だけ

// 5人ずつの列にならぶ。ついたら true
// 横の間かくは、両わきに停まっている車にかからない広さにする
const rowGap = () => clamp(((W / 2 - 50 * L.s - 2) / L.rx - 48 * L.s / L.rx - .08) / 2, .2, .3);
function rowsOf(p, i, dt) {
  const n = Math.ceil(P.length / 5), d = moveTo(p, (i % 5 - 2) * rowGap(), ((i / 5 | 0) - (n - 1) / 2) * .27, 1.3, dt);
  if (d < .05) { T.leg = 0; return true; }
  T.leg = 1.4; return false;
}
const pyrBase = () => { let b = 1; while (b * (b + 1) / 2 < P.length) b++; return b; };
const lift = z => z / STAGES[stage].grav; // 月や海でも、同じ高さにする
// 上の看板にかくれないように、高さをおさえる（headroom：y に立つ人が跳べる高さ ／ fitStep：n 段に積むときの1段の高さ）
const headroom = y => Math.max(40, (toY(y) - plateB) / L.s - 50);
const fitStep = (z, y, n) => Math.min(z, headroom(y) / Math.max(1, n - 1));

// n:名前 d:説明 w:セリフ s:長さ（秒）
const ORDERS = [
  { n: '気をつけ', d: '息もとめること。4秒が限界。', w: ['（息をとめています）', '（まだですか）'], s: () => 5.6, act(p, dt, i, t) {
    if (!rowsOf(p, i, dt)) return;
    p.dir = 1; T.arm = .05; T.arm2 = -.05; T.k = 18;
    if (t < 4) { T.face = 'shut'; T.sx = 1 + Math.max(0, t - 1) * .07; T.jx = Math.sin(clock * 50 + i) * Math.max(0, t - 2) * .8; }
    else { T.face = 'wow'; T.sy = .74; T.sx = 1.12; T.rot = .3; if (once('a' + i)) { const s = scr(p); burst('smoke', s.x + 10, s.y - 34 * L.s, 2, '#fff'); if (!i) sfx('slip'); } } } },
  { n: '右むけ右', d: '右を向くこと。どちらが右かは、自分で決める。', w: ['右って、どっち？', 'お箸のほうです', '合ってますか'], s: () => 5.6, act(p, dt, i, t) {
    if (!rowsOf(p, i, dt)) return;
    const b = Math.floor(t / .7), odd = i % 4 === 1; p.dir = (b % 2 ? 1 : -1) * (odd ? -1 : 1);
    T.z = Math.max(0, Math.sin(t % .7 / .3 * Math.PI)) * (t % .7 < .3 ? 8 : 0); T.arm = .05; T.face = odd ? 'wow' : 'n'; T.k = 24; if (!i && once(b)) sfx('set'); } },
  { n: '番号', d: '前から順に、自分の番号を言うこと。', w: [], s: () => 2.8 + P.length * .24, act(p, dt, i, t) {
    const ok = rowsOf(p, i, dt), at = 1.1 + i * .24; if (ok) p.dir = 1;
    if (t > at && t < at + .3) { T.z = 20; T.arm = 2.9; T.face = 'happy'; T.k = 28; }
    if (t > at && once(i)) { const s = scr(p); puff('txt', s.x, s.y - 58 * L.s, { txt: String(i + 1), s: 25, vy: -26, life: 1.1, col: '#ffd21a' }); OD.last = -9; sfx('stack', i % 10 + 1); if (i === P.length - 1) say(p, '以上、' + P.length + '名です', 2); } } },
  { n: 'ウェーブ', d: '右から左へ、よろこびを受けわたすこと。', w: ['来るぞ来るぞ', 'いま！', 'もう1周！'], s: () => 6.5, act(p, dt, i, t) {
    if (!rowsOf(p, i, dt)) return;
    const s = Math.max(0, Math.sin(t * 5 - p.x * 4.2)); T.z = s * 34; T.arm = .2 + s * 2.7; T.arm2 = -T.arm; T.sy = s > .1 ? 1.1 : .86; T.face = 'happy'; T.k = 24; } },
  { n: 'ドミノ', d: '1列にならび、となりを信じて倒れること。', w: ['押さないで', '来た来た来た', '（覚悟はできています）'], s: () => 4.6 + P.length * .1, act(p, dt, i, t) {
    const n = P.length, d = moveTo(p, -.94 + 1.88 * (i + .5) / n, .58, 1.3, dt), at = 1.8 + i * .1, up = 3.4 + n * .1; if (d > .05) return;
    p.dir = 1; T.leg = 0;
    if (t > at && t < up) { T.rot = 1.42; T.z = -1; T.arm = 2.6; T.arm2 = 2.3; T.face = 'wow'; T.k = 13; if (once(i)) sfx('stack', i % 10 + 1); if (i === n - 1 && t > at + .25 && once('end')) { sfx('land'); const s = scr(p); burst('smoke', s.x + 14, s.y - 4, 7, '#fff'); } }
    else if (t >= up) { T.face = 'happy'; T.arm = 2.7; T.arm2 = -2.7; T.z = Math.abs(Math.sin(t * 9)) * 9; }
    else { T.face = 'n'; T.jx = Math.sin(clock * 30 + i) * .6; } } },
  { n: '円陣', d: '輪になって回ること。最後に「おー」。', w: ['守るぞー！', 'せーの', '目が回る'], s: () => 6.4, act(p, dt, i, t) {
    const q0 = ringAt(i / P.length * ringLay().len + Math.min(t, 4.6) * 2.6); moveTo(p, q0.x, q0.y, 1.6, dt); T.leg = 1.1; // べに色の列と同じ、車の内がわの道を回る
    if (t < 4.6) { T.arm = 1.5; T.arm2 = -1.5; T.face = 'happy'; T.z = Math.abs(Math.sin(beat * Math.PI)) * 5; }
    else { p.dir = p.x < 0 ? 1 : -1; T.leg = 0; const q = t - 4.6; T.arm = 3; T.arm2 = -3; T.z = q < .6 ? Math.sin(q / .6 * Math.PI) * 48 : 0; T.face = 'happy'; T.k = 26; if (!i && once('o')) sfx('thanks'); } } },
  { n: '胴上げ', d: '1人をえらび、理由なく胴上げすること。', w: ['わっしょい！', '何のお祝い？', 'わかりません！'], s: () => 7, act(p, dt, i, t) {
    const k = OD.k % P.length;
    if (i === k) { moveTo(p, 0, .1, 1.5, dt); T.leg = 0; if (t > 1.3 && t < 6.2) { const u = (t - 1.3) % 1.22 / 1.22; T.z = lift(26 + Math.sin(u * Math.PI) * 88); T.rot = -1.5; T.arm = 2.7; T.arm2 = -2.7; T.face = 'happy'; T.k = 24; } return; }
    const a = i * 2.4, r = i % 2 ? .2 : .33, d = moveTo(p, Math.cos(a) * r, .1 + Math.sin(a) * r, 1.3, dt);
    if (d < .06) { T.leg = 0; p.dir = p.x < 0 ? 1 : -1; const u = (t - 1.3) % 1.22 / 1.22; T.arm = u < .35 ? 3 : 2.1; T.arm2 = -T.arm; T.z = t > 1.3 && u < .3 ? 7 : 0; T.face = 'happy'; T.k = 24; if (t > 1.3 && t < 6 && u < .15 && once('h' + Math.floor((t - 1.3) / 1.22))) sfx('hop'); } } },
  { n: 'ピラミッド', d: '全員で組みあがり、きれいにくずれること。', w: ['だれか、足が…', '上は、すずしい', 'せまい'], s: () => 7.2, act(p, dt, i, t) {
    const b = pyrBase(); let r = 0, c = i; while (c >= b - r) { c -= b - r; r++; }
    if (t < 5.3) {
      const x = (c - (b - r - 1) / 2) * .21, d = moveTo(p, x, .34 + r * .012, 1.4, dt); T.sc = .8; T.k = 12;
      if (d < .1 && t > .7 + r * .42) { T.leg = 0; p.dir = c % 2 ? 1 : -1; T.z = lift(r * fitStep(31, .34, b)); T.arm = 1.5; T.arm2 = -1.5; T.jx = Math.sin(t * 9 + r) * r * Math.max(0, t - 3.6) * .7; T.face = t > 4.3 ? 'wow' : r === 0 ? 'shut' : 'happy'; if (c === 0 && once('r' + r)) sfx('stack', r * 2 + 1); }
    } else { moveTo(p, clamp(p.x + (i % 2 ? .3 : -.3), -1, 1), .1 + (i % 5) * .15, .5, dt); T.leg = 0; T.rot = (i % 2 ? 1 : -1) * 1.5; T.face = 'shut'; T.arm = 2.5; T.arm2 = -2.5; if (!i && once('f')) { OD.shake = .3; sfx('land'); burst('smoke', toX(0), toY(.3), 16, '#fff'); } } } },
  { n: '帰宅', d: '全員、いちど家に帰ること。すぐ戻ること。', w: ['お先に失礼します', '定時です'], s: () => 6.6, act(p, dt, i, t) {
    const sd = i % 2 ? 1 : -1;
    if (t < 3.7) { if (Math.abs(p.x) < 1.33) moveTo(p, sd * 1.38, p.y, 1.1, dt); T.leg = 1.5; T.rot = .2; T.arm = 1.4; T.arm2 = -1.2; T.face = 'happy'; if (Math.abs(p.x) > 1.2) { T.sc = .02; T.k = 9; } if (!i && t > 2.8 && once('q')) { sfx('bell'); SG.i = OD.side; SG.say = '……だれもいない'; SG.sayT = 1.9; } }
    else { const hy = ((i * 5 % 7) - 3) * .24, d = moveTo(p, offCars(((i * 7 % 9) - 4) * .2, hy), hy, 1.25, dt); T.face = d > .1 ? 'wow' : 'happy'; if (d < .1) T.arm = 2.7; if (once('b' + i) && i < 3) say(p, ['ただいま！', '忘れものです', '家、せまかった'][i], 2.2); } } },
  { n: '大ジャンプ', d: '全員同時に跳ぶこと。町も、すこし跳ぶ。', w: ['いくぞー', 'ひざ、よし！'], s: () => 5, act(p, dt, i, t) {
    const ok = rowsOf(p, i, dt); if (t < 1.9) { if (ok) { T.sy = 1 - Math.max(0, t - .8) * .36; T.sx = 1.12; T.face = 'shut'; T.arm = .7; T.arm2 = -.7; } return; }
    const u = (t - 1.9) / 1.25; T.leg = 0;
    if (u < 1) { T.z = lift(Math.sin(u * Math.PI) * Math.min(150, headroom(-(Math.ceil(P.length / 5) - 1) * .135))); T.arm = 3; T.arm2 = -3; T.sy = 1.15; T.face = 'happy'; T.k = 30; if (!i && once('u')) sfx('launch'); }
    else { T.sy = u < 1.25 ? .55 : 1; T.sx = u < 1.25 ? 1.35 : 1; T.face = u < 1.25 ? 'shut' : 'happy'; T.k = 28; if (u > 1.6) T.arm = 2.7; if (!i && once('d')) { OD.shake = .5; sfx('land'); CARS.forEach(k => { k.hop = 1; }); P.forEach(q => { const s = scr(q); burst('smoke', s.x, toY(q.y) - 3, 2, '#fff'); }); } } } },
  { n: '取れた', d: '押しすぎて、ボタンが取れた。全員で見守ること。', w: ['あーあ', '見てました', '接着剤、あります', '私じゃないです', '指ですよね？'], s: () => 7, act(p, dt, i, t) {
    const sd = OD.side === 2 ? -1 : 1, d = moveTo(p, sd * (.84 - (i % 5) * .2 - (i > 9 ? .3 : 0)), .84 - (i / 5 | 0) * .24, 1.3, dt); if (d > .05) return;
    T.leg = 0; p.dir = sd; T.face = t > 6 ? 'happy' : i % 3 ? 'wow' : 'shut'; T.rot = t > 6 ? 0 : .22; T.arm = t > 6 ? 2.8 : i % 3 ? 1.5 : 2.5; if (!i && t > 6 && once('fix')) { sfx('join'); say(p, '直りました', 1.8); } } }
];

function pushButton(side) {
  if (OD.on) endOrder();
  OD.side = side; OD.n = Math.min(ORDERS.length, OD.n + 1); OD.wait = ordF.size < 3 ? 1.3 : .95; OD.dip = 1; // 慣れないうちは、つぎを押すまで長めに待つ
  sfx('stack', OD.n);
  if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) {} }
  if (OD.n === ORDERS.length) OD.wait = .1;
}
function runOrder(n) {
  OD.n = 0; OD.i = n - 1; OD.on = ORDERS[n - 1]; OD.t = 0; OD.k = Math.random() * 99 | 0; OD.mark.clear(); OD.fresh = !ordF.has(n - 1); OD.talk = .5;
  ordF.add(n - 1); LOG.order++; conv = null; clearedSay(); sfx(n === ORDERS.length ? 'off' : 'whistle'); wishDo('order'); save();
  if (OD.fresh && ordF.size === ORDERS.length) toast('号令' + ORDERS.length + 'こ、全部そろった。町はへとへとです');
}
function clearedSay() { for (const p of P) p.sayT = Math.min(p.sayT, .2); }
function endOrder() {
  OD.on = null; talkT = .8;
  for (const p of P) if (!p.held && !p.on && !p.ride) {
    p.rot = normRot(p.rot); p.hx = clamp(p.x, -1, 1); p.hy = p.y; retarget(p);
    if (p.sc < .3) { p.sc = 1; const s = scr(p); burst('smoke', s.x, s.y - 16 * L.s, 4, '#fff'); } // 「帰宅」の途中で終わっても、小さいまま残らないようにする
    if (Math.abs(p.x) * L.rx > W / 2 - 46 * L.s) p.inn = true; // 画面の外にいる人は、赤でも中まで歩いてもどる
  }
}
// 号令の途中で色を変える・点滅させる・白線を引くと、そちらに従う（あとから出した指示が優先）
function cutOrder() { if (OD.on && !EX.on) { endOrder(); OD.cut = true; } }
function cutSay() { // 色が切りかわったあとに呼ぶ
  if (!OD.cut) return;
  OD.cut = false; conv = null; talkT = 2;
  const o = P.filter(p => p.bug <= 0 && !p.held && !p.inn && !p.hello && !(req && req.p === p) && Math.abs(p.x) < 1);
  if (o.length && !pointing()) say(pick(o), frozen() ? '（号令より、赤）' : cur === 24 ? '号令も、消えた' : pick(['号令は、ここまで！', '新しい指示だ！', 'はい、つぎはこの色', '切りかえ、大事です']), 1.9);
}
// 押しボタンの白い輪を出してよいか。文字の案内「ここを押す」を一度見せたあとで、町が落ち着いている時だけ
// （色の切りかえの輪・雨・ハンコ・お知らせ・ほかの案内と、同じ時に出さない。どれが触る場所の案内なのか、分からなくなるため）
function ripOk() {
  if (!started || ordF.size || !found.size || OD.n || OD.on || EX.on || CAM.on || cheese > 0) return false;
  if (!(CO.i > 2 || (CO.i === 2 && CO.n > 0)) || pointing() || seal || helloT > 0 || toastT > .25 || ringT < 2.5) return false;
  const ev = nowRule().env || {};
  return !clouds.some(k => k.r > 0) && ev.amb !== 'rain' && !(ev.ambs && ev.ambs.includes('rain'));
}
function updOrder(dt) {
  OD.rt = ripOk() ? OD.rt + dt : 0; // rt：白い輪を出しはじめてからの秒数（かならず、ボタンの所から広がりはじめる）
  OD.dip = Math.max(0, OD.dip - dt * 6); OD.shake = Math.max(0, OD.shake - dt);
  if (OD.n && (OD.wait -= dt) <= 0) runOrder(OD.n);
  if (!OD.on) return;
  OD.t += dt; talkT = Math.max(talkT, .5); // 号令の間は、ふだんの会話をしない
  if (OD.t > OD.on.s()) { // 押し方の案内は、号令の名前と重ならないよう、終わってから出す
    endOrder(); if (!OD.told && ordF.size < 3 && !EX.on) { OD.told = true; toast('つづけて押す回数で、号令が変わる（全' + ORDERS.length + 'こ）'); }
    return;
  }
  if ((OD.talk -= dt) <= 0 && OD.on.w.length) { OD.talk = 1.3; const f = P.filter(p => p.sayT <= 0 && p.bug <= 0 && !p.held && Math.abs(p.x) < 1); if (f.length) say(pick(f), pick(OD.on.w), 1.7); }
}
function tapButton(x, y) {
  const q = posts();
  for (const i of [2, 3]) { const s = postS(q[i]); if (Math.abs(toX(q[i][0]) - x) < 13 * s + 8 && Math.abs(toY(q[i][1]) - 31 * s - y) < 14 * s + 4) { pushButton(i); return true; } }
  return false;
}
// 信号機の柱につく、黄色い箱と赤いボタン
function drawButton(c, o, i) {
  const s = postS(o), gone = OD.on && OD.i === ORDERS.length - 1 && OD.t < 6 && OD.side === i, dip = OD.side === i ? OD.dip : 0;
  c.save(); c.translate(toX(o[0]), toY(o[1])); c.scale(s, s);
  box(c, '#26233a', -13, -45, 26, 28, 6); box(c, '#ffd21a', -11, -43, 22, 24, 4.5);
  ball(c, '#26233a', 0, -31, 8.6);
  if (OD.rt > 0) { // まだ押したことがない人へ：押せる物だと分かるよう、ときどき輪が広がる
    const u = (OD.rt / 2.6 + i * .5) % 1 * 2.2; if (u < 1) { c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, -31, 9 + u * 17, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  }
  if (gone) { c.strokeStyle = '#ffd21a'; c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < 14; k++) c.lineTo(Math.sin(k * 2.2) * 4, -31 + k * 1.3 + Math.sin(clock * 5) * k * .1); c.stroke(); ball(c, '#d3202f', 0, -10 + Math.sin(clock * 5) * 1.5, 7); }
  else { ball(c, '#8f1420', 0, -30, 7); ball(c, '#ff3b3b', 0, -32 + dip * 2.4, 6.6); c.globalAlpha = .6; ball(c, '#fff', -2, -34 + dip * 2.4, 1.8); }
  c.restore();
}
function drawOrder(c) {
  c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (OD.n) { // 押した回数
    const o = posts()[OD.side], x = clamp(toX(o[0]), 34, W - 34), y = toY(o[1]) - 112 * postS(o), r = 25 + OD.dip * 7;
    ball(c, '#26233a', x, y, r + 3); ball(c, '#ffd21a', x, y, r); c.fillStyle = '#26233a'; c.font = '900 ' + Math.round(r * .86) + 'px ' + FONT; c.fillText(OD.n + '回', x, y + 1);
    BB.push({ x: x - r, y: y - r, w: r * 2, h: r * 2 });
    if (ordF.size < 3 && OD.n < ORDERS.length) { // 続けて押せることを、押している最中に伝える
      const bx = clamp(x, 54, W - 54), by = y - 46; c.font = '800 13px ' + FONT;
      box(c, '#26233a', bx - 50, by - 13, 100, 26, 9); c.fillStyle = '#ffd21a'; c.fillText('つづけて押せる', bx, by + .5, 90); BB.push({ x: bx - 50, y: by - 13, w: 100, h: 26 });
    }
  }
  if (OD.on && OD.t < 2) { // 号令の名前
    const k = Math.min(1, OD.t * 7) * Math.min(1, (2 - OD.t) * 6), txt = (OD.i + 1) + '回：' + OD.on.n; c.font = '900 22px ' + FONT;
    const w = Math.max(c.measureText(txt).width + 34, OD.fresh ? 150 : 0), h = OD.fresh ? 56 : 40, y = Math.max(L.hz - 29 - h / 2, ( // 店の看板のすぐ上（看板も、奥にならぶ人の頭もかくさない）
toastBox && toastT > .25 ? toastBox.y + toastBox.h : plateB) + h / 2 + 8); // せまい画面でも、お知らせと重ねない
    c.globalAlpha = k; c.translate(L.cx, y); c.scale(.8 + .2 * k, .8 + .2 * k); box(c, '#26233a', -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 12); box(c, '#ffd21a', -w / 2, -h / 2, w, h, 9);
    c.fillStyle = '#26233a'; c.fillText(txt, 0, OD.fresh ? -8 : 1); if (OD.fresh) { c.font = '800 12px ' + FONT; c.fillText('新しい号令 ' + ordF.size + '/' + ORDERS.length, 0, 15); }
    BB.push({ x: L.cx - w / 2, y: y - h / 2, w, h });
  }
  c.restore();
}
function orderBook(l, sec) {
  sec('号令 ' + ordF.size + '/' + ORDERS.length, '手前の信号機の押しボタンを、つづけて押す。回数で号令が変わる。途中で色を変えると、すぐ色のほうに従う。');
  ORDERS.forEach((r, i) => {
    const ok = ordF.has(i), b = document.createElement('button'), k = document.createElement('i'), d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p');
    b.className = 'ent' + (ok ? '' : ' no'); k.className = 'num'; k.textContent = i + 1; if (ok) k.style.background = '#ffd21a';
    h.textContent = ok ? r.n : '？？？'; p.textContent = ok ? r.d : 'ボタンを、つづけて' + (i + 1) + '回押す。'; d.append(h, p); b.append(k, d);
    if (ok) b.addEventListener('click', () => { $('book').hidden = true; sndInit(); if (OD.on) endOrder(); runOrder(i + 1); });
    l.append(b);
  });
}
WISH.push({ t: '信号機のボタンを、押してほしい', k: 'order', need: 2 });
