'use strict';
// ===== 動き・操作・保存 =====
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let cur = 4, clock = 0, beat = 0, started = false, stage = 0, dwell = 0, flow = 1;
let auto = false, autoT = 0, autoI = 0, ringT = 9, talkT = 1, attractT = 0, ringOn = true; // ringOn：今回の切りかえで、色の輪を広げるか
const found = new Set();
const slots = [4, 2, 0];
const P = [], CARS = [];
const env = { dark: 0, water: 0, disco: 0, sheet: 0, shade: 0, tree: 0, sea: 0 };
const clouds = [{ x: .1, y: .25, s: .8 }, { x: .5, y: .1, s: 1.1 }, { x: .85, y: .4, s: .7 }];
const birds = [{ x: .2, y: .5 }, { x: .26, y: .58 }, { x: .3, y: .47 }];

const DWELL = 1.6, DWELL_MIX = 1.25; // 照らし続けて「施行」になるまでの秒数
let lifted = false, firstDrop = false, guide = null; // 「つまめます」の案内（出す順番は guide.js）
let noteT = 0, noteOn = false, sayNo = 0, lampTold = false; // lampTold：ランプの長押しを、もう知らせたか
let helloT = 0; // 引っ越しのあいさつが出ている残り秒数（この間は、お知らせ・案内・ほかのあいさつを待たせる）
const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------- 保存 ----------
const KEY = 'mamorisugi_v1';
function save() { try { localStorage.setItem(KEY, JSON.stringify({ f: [...found], st: stage, sl: slots, on: SND.on, mx: [...mixes], sp: [...spf], vs: [...visF], tw: towerBest, lf: lifted, tx: thx, wf: [...wishF], lc: [...locF], my: myLaws, wl: [...lineF], xb: EX.best, xl: EX.lv, od: [...ordF], tp: [...tipF], dn: [...doneF], lt: lampTold })); } catch (e) {} }
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
    if (Array.isArray(d.f)) d.f.forEach(i => { if (Number.isInteger(i) && i >= 0 && i < N_RULE) found.add(i); });
    if (Array.isArray(d.sl)) d.sl.slice(0, 3).forEach((v, i) => { if (Number.isInteger(v) && v >= 0 && v < 25) slots[i] = v; });
    if (STAGES[d.st] && found.size >= STAGES[d.st].need) stage = d.st;
    SND.on = d.on !== false;
    if (Array.isArray(d.mx)) d.mx.forEach(k => { if (Number.isInteger(k) && k >= 0 && k < 576 && (k / 24 | 0) !== k % 24) mixes.add(k); });
    if (Array.isArray(d.sp)) d.sp.forEach(k => { if (SPECIAL[k]) spf.add(k); });
    if (Array.isArray(d.vs)) d.vs.forEach(k => { if (Number.isInteger(k) && VIS[k]) visF.add(k); });
    if (Number.isInteger(d.tw) && d.tw > 1 && d.tw < 40) towerBest = d.tw;
    lifted = d.lf === true; lampTold = d.lt === true;
    if (Number.isInteger(d.tx) && d.tx > 0 && d.tx < 1e6) thx = d.tx;
    if (Array.isArray(d.wf)) d.wf.forEach(k => { if (Number.isInteger(k) && WISH[k]) wishF.add(k); });
    if (Array.isArray(d.lc)) d.lc.forEach(k => { if (Number.isInteger(k) && LOCAL[k]) locF.add(k); });
    if (Array.isArray(d.wl)) d.wl.forEach(k => { if (Number.isInteger(k) && LINES[k]) lineF.add(k); });
    if (Array.isArray(d.od)) d.od.forEach(k => { if (Number.isInteger(k) && ORDERS[k]) ordF.add(k); });
    if (Array.isArray(d.tp)) d.tp.forEach(k => { if (Number.isInteger(k) && TIPS[k]) tipF.add(k); });
    else TIPS.forEach((q, k) => { if (q.need && q.need <= found.size) tipF.add(k); }); // 前の版で遊んだ人は、もう見ている
    if (Array.isArray(d.dn)) d.dn.forEach(k => { if (Number.isInteger(k) && TODO[k]) doneF.add(k); });
    if (Number.isInteger(d.xb) && d.xb > 0 && d.xb <= 100) EX.best = d.xb;
    if (d.xl === 1 || d.xl === 2) EX.lv = d.xl;
    if (EX.best || EX.lv) EX.wait = 45; // 受けたことがある人には、受付ボタンを急いで出さない
    if (Array.isArray(d.my)) d.my.slice(0, MY_MAX).forEach(m => { if (okLaw(m)) myLaws.push({ a: m.a, b: m.b, t: m.t, x: m.x }); });
  } catch (e) {}
}

// ---------- 住人 ----------
const T0 = { at: 0, z: 0, rot: 0, spin: 0, sx: 1, sy: 1, sc: 1, alpha: 1, leg: 0, arm: .15, arm2: -.15, tuck: 0, grow: 0, ghost: 0, umb: 0, sit: 0, face: 'n', crown: false, paper: false, cup: false, flag: false, flip: false, ice: 0, up: 0, jx: 0, k: 12, gc: '' };
const T = Object.assign({}, T0);
const LERP = ['z', 'sx', 'sy', 'sc', 'alpha', 'leg', 'arm', 'arm2', 'tuck', 'grow', 'ghost', 'umb', 'sit', 'ice'];

const postGap = () => Math.min(.17, 28 * L.s / L.rx); // 奥の信号機から、これより近いと体が重なる
// 奥の信号機の前では、これより奥へ行かない（頭や帽子が、信号の灯にかからない位置。背の高い人ほど手前）
const tallOf = o => { const t = o.type || 0; return o.umb > .5 ? Math.max(60, 14 - FIG[t].hd) + 9 : TALL[t]; }; // いまの背の高さ（アンテナ・角・傘もふくむ）
const postLim = o => clamp(-.66 + (tallOf(o) * .92 - 30) * L.s / L.ry, -.6, -.3);
// 像と「像の予定地」の看板。signGap：横にこれより近いと、体が重なる ／ signLim：看板の前では、これより奥へ行かない（頭が看板の字にかからない位置。背の高い人ほど手前）
const signGap = () => 38.7 * L.s / L.rx, bySign = x => Math.abs(x - ST.x) < signGap();
const signLim = o => Math.min(-.3, (toY(ST.y) + (-FIG[o.type || 0].hd - (thx ? 20 : 13)) * .9 * L.s - L.cy) / L.ry);
// 住人が立てる、いちばん手前と奥。PCでは町が操作盤の左右まで広がるので、まんなかの人は、操作盤に足がかくれない所まで
const yMax = x => L.deep ? L.yd + (1.04 - L.yd) * clamp((Math.abs(x) * L.rx - 250) / 55, 0, 1) : 1.04;
const yMin = o => L.deep ? clamp((L.hz + 4 - FIG[o.type || 0].hd * .87 * L.s - L.cy) / L.ry, -.98, -.66) : -.98; // PCでは体が大きいので、頭が店の看板にかからない所まで
// 次に向かう角を決める。向かっている人が少ない角ほど選ばれやすい（片がわに固まらないように）
function retarget(o) {
  let to = o.cn, low = Infinity;
  for (let k = 1; k < 4; k++) {
    const q = (o.cn + k) % 4; let n = Math.random() * 1.6 + (q || L.wide ? 0 : .8); // せまい画面の左奥は、看板があって場所が少ない
    for (const p of P) if (p !== o && p.cn === q) n++;
    if (n < low) { low = n; to = q; }
  }
  o.cn = to;
  // 候補を5つ出し、同じ角へ向かう人の行き先から、いちばん遠い所をえらぶ（着いた先で、体が重ならないように）
  let far = -1, bx = 0, by = 0;
  for (let k = 0; k < 5; k++) {
    aim(o, to); let d = 9;
    for (const p of P) if (p !== o && p.cn === to) d = Math.min(d, Math.hypot(p.tx - o.tx, (p.ty - o.ty) * .8));
    if (d > far) { far = d; bx = o.tx; by = o.ty; }
    if (d > .4) break;
  }
  o.tx = bx; o.ty = by;
}
// 角 to の中で、立つ場所を1つ決める
function aim(o, to) {
  let x = rnd(.66, L.wx); const m = 44 * L.s / L.rx; // 手前の角では、信号機のうしろに立たない（顔がかくれるため）
  if ((to & 2) && x > L.px - m) x = L.px - m - rnd(0, .1); // 信号機の外がわも、行き先にしない（行き来で、うしろを通ってしまうため）
  const mb = postGap(); // 奥の角でも、信号機のうしろをさけて、外がわに立つ
  if (!(to & 2) && x < .7 + mb) x = rnd(.7 + mb, Math.max(.98, L.wx));
  o.tx = (to & 1 ? 1 : -1) * x; o.ty = (to & 2 ? 1 : -1) * rnd(.68, .96);
  if (L.deep) o.ty = clamp(o.ty, yMin(o), yMax(o.tx) - .01); // 着けない場所を行き先にすると、その場で足ぶみしつづけてしまう
  if (to === 0) { // 左奥には、像や「像の予定地」の看板がある
    if (L.wide) { if (bySign(o.tx)) o.tx = ST.x + signGap() + rnd(.01, .08); } // 広い画面では、看板と信号機の間に立つ
    else o.ty = Math.max(-rnd(.62, .68), bySign(o.tx) ? signLim(o) + .02 : -1); // せまい画面では、看板の下に立つ
  }
}
// 看板の前にいる人を、字にかからない所へ動かす（最初の配置で使う）
function offSign(p) {
  if (!bySign(p.x) || p.y >= signLim(p)) return;
  if (L.wide) p.x = ST.x + signGap() + rnd(.01, .08); else p.y = signLim(p) + .02;
  p.hx = clamp(p.x, -1, 1); p.hy = p.y;
}
function addPerson(enter) {
  const n = P.length, type = SPAWN[n % SPAWN.length];
  const p = Object.assign({}, T0, { type, skin: (n * 3 + 1) % 4, tint: (n * 5 + 2) % 6, seed: Math.random(), dir: 1, ph: Math.random() * 6, blink: rnd(1, 4), look: 0, say: '', sayT: 0, bug: 0, ox: 0, oy: 0, gt: 0, slp: false, sl2: false, cn: Math.random() * 4 | 0, hx: 0, hy: 0, held: false, uv: 0, tvx: 0, tvy: 0, bn: 0, ride: null, on: null, sn: 0, bo: 0, bt: '', slot: 0, roofT: 0, cd: 0, jp: false, bk: n });
  p.sh = { x: 0, y: 0, tx: 0, ty: 0, cn: 0, dir: 1, ph: 0 };
  retarget(p); p.x = p.tx; p.y = p.ty; retarget(p);
  if (!enter) { p.x = (n & 1 ? 1 : -1) * Math.min(n & 2 ? .78 : 1, .3 + .3 * (n >> 2) % .7 + rnd(0, .1)); p.y = n & 2 ? rnd(.66, .92) : -rnd(.66, .9);
    if (!(n & 2) && Math.abs(Math.abs(p.x) - .7) < .16) { p.x = (n & 1 ? 1 : -1) * rnd(.88, .98); p.y = -rnd(.9, .97); } } // はじめは四すみに分かれて立つ（奥の信号機のうしろは、さける）
  if (enter) { // 広い画面でも、画面の外から歩いてくる
    // 2人いっぺんに来るときは、左右に分かれて入ってくる（重なって、だれが名のったのか分からなくならないように）
    const from = s => P.filter(o => o.inn && o.x * s > 0).length, l = from(-1), r = from(1), sd = l === r ? (Math.random() < .5 ? -1 : 1) : l < r ? -1 : 1; p.x = sd * Math.max(1.35, W / 2 / L.rx + .1);
    p.inn = true; // まだ町に入りきっていない（赤でも、画面に入るまでは歩く）
    p.y = sd > 0 && Math.random() < .5 ? -rnd(.7, .95) : rnd(.975, 1); // 左奥からは来ない（看板の前を通ってしまうため）。手前から来る人は、信号機の手前を通る
    p.sh.x = p.x; p.sh.y = p.y; retarget(p.sh); } // 消灯の間に来た人は、影も画面の外から来る
  p.hx = clamp(p.x, -1, 1); p.hy = p.y;
  P.push(p);
  return p;
}
const POP0 = window.innerWidth >= 1000 && window.innerHeight >= 600 ? 10 : 7; // はじめの人数。PCでは町が広いので、少し多くする
const popFor = n => Math.min(SPAWN.length, POP0 + Math.round(n * .75));

// 手前の信号機のうしろ（柱・箱・灯に、体がかくれる範囲）を、通り道から外す。x0・y0：動く前の場所 ／ tx：行き先 ／ m：1歩の長さ
const postW = () => 34 * L.s / L.rx, postTop = () => .96 - 75 * L.s / L.ry; // 横の半分の幅 ／ これより奥なら、足もとまで灯の上に見える
function passPost(o, x0, y0, tx, m) {
  const sd = o.x < 0 ? -1 : 1, x = o.x * sd, w = postW(), top = postTop();
  if (x < L.px - w) return;
  if (y0 > .9 && tx * sd < x) { o.y = Math.max(o.y, Math.min(.985, y0 + m * 1.5)); return; } // 画面の外から来る人は、信号機の手前を横ぎる
  if (x > L.px + w || o.y <= top || o.y >= .96) return;
  if (x0 * sd < L.px - w) o.x = x0; // 内がわにいる人は、入らずに、たてにだけ進む
  else if (y0 <= top) { o.y = y0; o.x = x0 - sd * m; } // 奥から来た人は、内がわへよけてから、手前へ進む
  else o.x -= sd * m * 1.5; // 投げられたり押されたりして、もう中にいる人は、内がわへさっと抜ける
}
function go(o, sp, dt, back) {
  const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), y0 = o.y; o.gw = clock; // gw：いま歩いている印（sideStep で使う）
  if (d < .04) { retarget(o); return; }
  const m = Math.min(d, sp * dt), x0 = o.x, px = o.x < 0 ? -.7 : .7;
  o.x += dx / d * m; o.y += dy / d * m;
  // 奥の信号機は、うしろではなく手前を通る（顔がかくれないように）。手前に出るまでは、横へ進まない
  if (o.y < postLim(o) && Math.abs(o.x - px) < postGap() && Math.abs(o.x - px) < Math.abs(x0 - px)) { o.x = x0; o.y += sp * 1.8 * dt; }
  // 看板の前も同じ。頭が看板の字にかからない所まで手前に出てから、横へ進む
  if (bySign(o.x)) {
    const lim = signLim(o); if (bySign(o.tx) && o.ty < lim) o.ty = lim + .02;
    if (o.y < lim) { if (Math.abs(o.x - ST.x) < Math.abs(x0 - ST.x)) o.x = x0; o.y += sp * 1.8 * dt; }
  }
  passPost(o, x0, y0, o.tx, Math.max(sp, .15) * dt);
  if (Math.abs(dx) > .03) o.dir = (dx > 0 ? 1 : -1) * (back ? -1 : 1);
  o.ph += sp * dt * 26;
  // 停まっている車は、まんなか側へよけて通る（車体に重ならないように）
  for (const k of CARS) if (!k.run) {
    // 車の奥がわは、車体の高さのぶんだけ広くよける（バスのうしろに、すっぽりかくれないように）
    const s = k.x > 0 ? -1 : 1, v = o.y - k.y - .03, u = clamp((73 * L.s / L.rx - (o.x - k.x) * s) / .1, 0, 1) * clamp(((v < 0 ? .5 : .36) - Math.abs(v)) / .16, 0, 1);
    if (u > 0) {
      o.x += s * u * sp * 1.7 * dt; if (u > .6) o.dir = s * (back ? -1 : 1);
      if (v * dy < 0) o.y -= dy / d * m * u * .75; // よけきるまでは、車のほうへゆっくり進む
    }
  }
}
// 体の四角が重なっている2人は、横へずれる。体はたて長なので、たてに離れるより、横へ半歩ずれるほうが早い（前後に並んで、1つの形に見えないように）
function sideStep(p, i, q, j, k) {
  const fr = p.y > q.y ? p : q, w = (p.umb > .5 && q.umb > .5 ? 56 : p.umb > .5 || q.umb > .5 ? 47 : 36) * L.s, h =(fr.bug > 0 ? 28 : fr.umb > .5 ? 70 : TALL[fr.type]) * L.s;
  // 頭と足がくっつくだけでも、縦に連なった1つの形に見えるので、少し手前からずれはじめる（人が多い時は場所が足りないので、余分をへらす）
  const dx = (p.x - q.x) * L.rx, v = h * (.95 + fr.y * .12) + 8 * L.s * clamp((20 - P.length) / 8, 0, 1) - Math.abs(p.y - q.y) * L.ry;
  if (v <= 0 || Math.abs(dx) >= w * 3) return;
  const s = Math.abs(dx) < 1 ? (i < j ? -1 : 1) : Math.sign(dx), at = Math.abs(p.x) * L.rx, post = L.px * L.rx;
  if (Math.abs(dx) >= w) { // 横から近づいてくる人とは、ぶつかる前に、奥と手前へ分かれておく（歩いている人だけ）
    if (p.gw === clock && (p.tx - p.x - q.tx + q.x) * s < -.15 && at < post - 42 * L.s)
      p.y += (p.y === q.y ? (i < j ? -1 : 1) : Math.sign(p.y - q.y)) * .3 * k * Math.min(1, v / (9 * L.s)) * Math.min(1, (w * 3 - Math.abs(dx)) / w) * clamp((22 - P.length) / 10, .3, 1);
    return;
  }
  if (s * p.x > 0 && (at > W / 2 - 30 * L.s || (p.y > .35 && at > post - 42 * L.s && at < post))) return; // 画面の外や、手前の信号機のほうへは、押し出さない（相手がよける）
  p.x += s * .3 * k *Math.min(1, (w - Math.abs(dx)) / (w * .4)) * Math.min(1, v / (9 * L.s));
}
// 最初の画面で、体が重なっている人・車や信号機にかくれている人を、はなしておく
function settle() {
  const e = Math.min(L.wx, (W / 2 - 34 * L.s) / L.rx);
  for (let n = 0; n < 80; n++) P.forEach((p, i) => {
    apart(p, i, .04, 1.2);
    const k = hidCar(p) || onCar(p);
    if (k) p.x += (k.x > 0 ? -1 : 1) * .03; else if (hidPost(p) || atPost(p)) p.x += (p.x > 0 ? -1 : 1) * .02;
    p.x = clamp(p.x, -e, e); p.y = clamp(p.y, yMin(p), yMax(p.x));
  });
}
// 停まっている車に体が重なっている人は、まんなか側へ出す（となりの人に押されて、車のほうへ入ってしまうことがあるため）
function offCar(p, dt) {
  if (p.up > 0) return;
  for (const k of CARS) if (!k.run) {
    const sd = k.x > 0 ? -1 : 1, x = (p.x - k.x) * sd * L.rx / L.s, y = (p.y - k.y) * L.ry / L.s; // x：車から、まんなか側へどれだけ離れているか ／ y：車より、どれだけ手前か
    if (Math.abs(x) > 56 || y > 40 || -y > Math.max(VTALL[k.kind] * .7, VTALL[k.kind] - TALL[p.type] * .3)) continue;
    p.x += sd * .8 * dt * Math.min(1, (56 - x) / 14);
  }
}
// ふつうに歩くときは、少しだけ間をあける（重なって、だれだか分からなくならないように）
// m：はなれる強さ（跳ぶ・転がるなど、動きの大きい条文では弱め）
// no：よけなくてよい人の番号（2人1組の相手）
function apart(p, i, dt, m, no) {
  // 体の大きさに合わせて、はなれる広さを決める（PCや背の低い画面では、町のわりに体が大きいので、縦に広くあける）
  const k = dt * (m || 1), ax = clamp(L.rx / L.s / 172, .8, 1.3), ay = clamp(L.ry / L.s / 138, .64, 1.2);
  P.forEach((q, j) => {
    if (j === i || j === no || q.held || q.up > 0) return;
    sideStep(p, i, q, j, dt * Math.min(1.6, m || 1));
    const fr = p.y > q.y ? p : q; // 手前にいるほうの人。キリンなど背が高いと、うしろの人が隠れるので、たてに広くあける
    let ex = (p.x - q.x) * ax, ey = (p.y - q.y) * ay * (fr.bug > 0 ? 1 : clamp(52 / TALL[fr.type], .78, 1));
    if (Math.hypot(ex, ey) < .02) ex = i < j ? -.02 : .02; // まったく同じ場所にいる時も、左右に分かれる
    const d = Math.hypot(ex, ey), w = p.umb > .5 && q.umb > .5 ? .5 : p.umb > .5 || q.umb > .5 ? .45 : .38; // 傘どうしは、傘の幅のぶんだけ広くあける。片方だけが傘の時も、うしろの人の顔が傘にかくれないよう、少し広く
    if (d >= w) return;
    // 近いほど強くはなれる。相手のほうへ進んでいる時は、少し横へもずれて、すれちがう（正面からぶつかって、重なったまま止まらないように）
    const ux = ex / d, uy = ey / d, f = (w - d) * k * (1 + (w - d) / w), v = (p.tx - p.x) * ux + (p.ty - p.y) * uy < 0 ? .5 : 0;
    p.x += (ux - uy * v) * f * 1.8; p.y += (uy + ux * v) * f * 1.6;
  });
  offCar(p, dt * Math.min(1.6, m || 1));
  // 押されて看板の前や、店の看板に頭がかかる奥まで来てしまったら、ゆっくり手前へもどす
  const lim = Math.max(bySign(p.x) ? signLim(p) : -2, Math.abs(Math.abs(p.x) - .7) < postGap() * .7 ? postLim(p) : -2, L.deep ? yMin(p) : -2);
  if (p.y < lim) p.y = Math.min(lim, p.y + dt * .6);
}
// 2人1組になる色で、組どうしがまんなかに集まって重ならないように、会う場所をはなしておく（車が待っている左右のはしは、さける）
function spreadPairs() {
  const n = P.length >> 1; if (n < 2) return;
  const q = Math.min(1, Math.sqrt(8 / n)), sx = .52 * q, sy = .4 * q, y1 = Math.min(.8, L.deep ? L.yd - .04 : .8), at = [], from = [];
  for (let i = 0; i < n; i++) { const a = P[i * 2], b = P[i * 2 + 1], x = (a.hx + b.hx) / 2 * .85, y = (a.hy + b.hy) / 2 * .85; from.push([x, y]); at.push([x, y]); }
  for (let k = 0; k < 40; k++) for (let i = 0; i < n; i++) {
    const a = at[i];
    for (let j = 0; j < i; j++) {
      const b = at[j]; let ex = (a[0] - b[0]) / sx, ey = (a[1] - b[1]) / sy, d = Math.hypot(ex, ey);
      if (d >= 1) continue;
      if (d < .02) { ex = Math.cos(i * 2.4); ey = Math.sin(i * 2.4); d = 1e-3 + Math.hypot(ex, ey); const m = .25; a[0] += ex * m * sx; a[1] += ey * m * sy; continue; }
      const m = (1 - d) / d / 2; a[0] += ex * m * sx; a[1] += ey * m * sy; b[0] -= ex * m * sx; b[1] -= ey * m * sy;
    }
    a[0] = clamp(a[0], -.6, .6); a[1] = clamp(a[1], -.58, y1);
    const sd = a[0] < 0 ? -.13 : .13; a[0] = offCars(a[0] + sd, a[1]) - sd; // 外がわの人も、停まっている車のうしろに隠れない所まで、まんなかへ寄せる
  }
  for (let i = 0; i < n; i++) for (const p of [P[i * 2], P[i * 2 + 1]]) { p.hx += (at[i][0] - from[i][0]) / .85; p.hy += (at[i][1] - from[i][1]) / .85; }
}
function moveTo(p, tx, ty, sp, dt) {
  T.at = 1; ty =Math.min(ty, yMax(tx));
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < .012) { T.leg = 0; return 0; }
  const m = Math.min(d, sp * dt), x0 = p.x, y0 = p.y;
  p.x += dx / d * m; p.y += dy / d * m; p.ph += sp * dt * 24; T.leg = 1;
  if (p.inn && Math.abs(tx) < Math.abs(p.x)) passPost(p, x0, y0, tx, m); // 引っ越してきた人が、列などに加わる時も、手前の信号機のうしろを通らない
  if (Math.abs(dx) > .03) p.dir = dx > 0 ? 1 : -1;
  return d;
}
// 行き先の横の位置 x を、停まっている車のうしろにかくれない所まで、まんなか側へずらす（輪や列になって回る色で使う）
function offCars(x, y) {
  for (const k of CARS) if (!k.run) {
    const back = (k.y + .02 - y) * L.ry / L.s, u = clamp((back + 16) / 14, 0, 1) * clamp((Math.max(VTALL[k.kind] * .7, VTALL[k.kind] - 11) + 18 - back) / 14, 0, 1); // back：車より、どれだけ奥か（hidCar と同じく、背の低い人も見える所まで）
    const s = k.x > 0 ? 1 : -1, lim = Math.abs(k.x) - 58 * L.s / L.rx;
    if (u > 0 && x * s > lim) x += (s * lim - x) * u;
  }
  return x;
}
// べに色の列などが通る、交差点をまわる道。停まっている車の内がわに収まる、角を落とした形
// 道の長さは「横に体1つ分（30）か、たてに体1つ分（50）進んだら1」と数える。曲がり角のななめの所が、どれも長さ1なので、
// 1以上はなれて並べば、道のどこにいても、前の人とは横かたてに体1つ分あく（体の四角が重ならない）
const RING = { k: '', p: [], m: [], len: 1, mid: 0, yb: 0, b0: 0, b1: 0, t0: 0 }; // b0〜b1：手前の、横に進む区間 ／ t0〜len：奥の、横に進む区間
function ringLay() {
  const k = [L.rx, L.ry, L.s, L.hz, L.cy, W].join('/'); if (k === RING.k) return RING;
  const s = L.s, w = 30 * s, h = 50 * s, car = Math.min(...CARS.map(q => Math.abs(carHome({ dir: 1, y: q.y, sx: 1 })) * L.rx)), xm = Math.max(w * 1.2, Math.min((.7 - Math.min(.16, 23 * s / L.rx)) * L.rx + w, W / 2 - 30 * s, car - 62 * s)), xs = xm - w;
  const b = clamp(car - 50 * s - xm, w * .4, w); // b：手前で外へふくらむ幅。車が近い画面では、車の鼻先に体がかからない所まで
  const yt = L.hz + 14 + 60 * s, yb = Math.max(yt + 10, toY(L.deep ? L.yd - .02 : .98)), u = Math.min(h, (yb - yt) / 2);
  // 右がわの点。たてに余裕があれば、車より手前で外へふくらませて、道を長くする。左がわは、うら返し
  const r = yb - yt >= 3 * h ? [[xs, yt], [xm, yt + h], [xm, yb - 2 * h], [xm + b, yb - h], [xm + b - w, yb]] : [[xs, yt], [xm, yt + u], [xm, yb - u], [xs, yb]];
  const p = r.concat(r.slice().reverse().map(q => [-q[0], q[1]]), [r[0]]), m = [0];
  for (let i = 1; i < p.length; i++) m.push(m[i - 1] + Math.max(Math.abs(p[i][0] - p[i - 1][0]) / w, Math.abs(p[i][1] - p[i - 1][1]) / h));
  RING.k = k; RING.p = p; RING.m = m; RING.len = m[m.length - 1] || 1; RING.mid = (m[r.length - 1] + m[r.length]) / 2; RING.yb = (yb - L.cy) / L.ry; // mid：手前のまんなか
  RING.b0 = m[r.length - 1]; RING.b1 = m[r.length]; RING.t0 = m[m.length - 2];
  return RING;
}
// 道の、始まりから v の所（d：進む向き。たてに進む所は 0 ／ up：横に進む区間から、どれだけ離れたか。横の区間では 0）。右まわり
function ringAt(v) {
  const { p, m, len, b0, b1, t0 } = ringLay(); v = ((v % len) + len) % len;
  const up = v <= b0 ? Math.min(v, b0 - v) : v > b1 && v < t0 ? Math.min(v - b1, t0 - v) : 0;
  let i = 1; while (i < p.length - 1 && m[i] < v) i++;
  const a = p[i - 1], b = p[i], e = (v - m[i - 1]) / (m[i] - m[i - 1] || 1), dx = b[0] - a[0];
  return { x: (a[0] + dx * e) / L.rx, y: (a[1] + (b[1] - a[1]) * e - L.cy) / L.ry, d: Math.abs(dx) < 1 ? 0 : dx > 0 ? 1 : -1, up };
}
const BENI_V = 1.7, BENI = { off: [], by: [] }; // 進む速さ ／ off：先頭からの道のり（前から順） by：前から順の住人
// 列の間かくを決める。たてに進む所では、手前にいるほうの人の背の高さ（傘もふくむ）に合わせて、奥の人の足もとまで見えるようにあける
// 右がわの道は手前へ進むので、前の人が手前。左がわの道は奥へ進むので、うしろの人が手前。横に進む所では、傘の幅だけを見る（たての所に、道の長さをまわす）
// 道が足りない時は、広げた分から先につめる。それでも足りなければ、全員を同じ間かくにする
function beniUpd(dt) {
  const n = P.length, len = ringLay().len, off = BENI.off, by = BENI.by, need = [0]; let sum = 2.3; // 2.3：先頭と最後尾の間
  by.length = off.length = n; for (const p of P) by[p.bk] = p;
  const um = p => p ? (inRain(p) ? 1 : clamp(p.umb, 0, 1)) : 0, tall = p => { if (!p) return 44; const a = TALL[p.type]; return a + (Math.max(60, 14 - FIG[p.type].hd) + 9 - a) * um(p); };
  for (let j = 1; j < n; j++) {
    const v = clock * BENI_V - (off[j] === undefined ? j * 1.2 : off[j]), q = ringAt(v + .6), w = clamp(Math.max(q.up, ringAt(v + 1.4).up) * 1.5, 0, 1); // 曲がり角の少し手前から、広げはじめる
    need[j] = 1.15 + Math.max(.25 * (um(by[j - 1]) + um(by[j])), w * Math.max(0, (tall(by[q.x > 0 ? j - 1 : j]) + 10) / 50 - 1.15)); sum += need[j];
  }
  const b = Math.min(1, len / (n + 1)), k = clamp((len - b * (n + 1)) / Math.max(.001, sum - b * (n + 1)), 0, 1), e = dt ? 1 - Math.exp(-dt * 3) : 1;
  for (let j = 0, at = 0; j < n; j++) { if (j) at += b + (need[j] - b) * k; off[j] = off[j] === undefined ? at : off[j] + (at - off[j]) * e; } // 傘がひらいた時も、急に動かず、だんだん広がる
}
// べに色の列で、すぐうしろ（画面の奥）に人がいて、傘をひらくとその人の顔が隠れるか。間があくまで、傘をひらくのを待つ（もうひらいている傘は、そのまま）
const tightRow = p => cur === 11 && mixB < 0 && !locR && p.umb < .5 && P.some(q => q !== p && q.bug <= 0 && q.y < p.y && Math.abs(q.x - p.x) * L.rx < 44 * L.s && (p.y - q.y) * L.ry < 66 * L.s);
// 列の輪の内がわで、並んでいる人に重ならずに歩ける、横の広さ
const ringIn = () => Math.max(.05, (ringLay().p[1][0] - 58 * L.s) / L.rx);
// 列からはなれた人（つままれた・虫になっていた など）が、自分の場所 q へもどる時の、とちゅうの行き先。なければ null
// jn：0=列の中 1=まっすぐ横へ、輪の内がわに入る 2=内がわを、自分の場所の近くまで歩く 3=列に入る（列をななめに横ぎると、並んでいる人に長く重なるため）
function rowVia(p, q) {
  const d = Math.hypot(q.x - p.x, q.y - p.y);
  if (d < .1 || blinking) p.jn = 0; // 点滅では、先頭と最後尾が何度も入れかわるので、まわり道をしない
  else if (!p.jn && ringT > 1.5 && d > .5 && Math.abs(p.y) < .6) p.jn = 1; // 色が変わってすぐは、全員がいちばん近い場所へ、まっすぐ集まる
  if (!p.jn || p.jn > 2) return null;
  const w = ringIn();
  if (p.jn === 1) { if (Math.abs(p.x) > w + .02) return [Math.sign(p.x) * w, p.y]; p.jn = 2; }
  const x = clamp(q.x, -w, w), y = clamp(q.y, -.45, .45);
  if (Math.hypot(x - p.x, y - p.y) < .12) { p.jn = 3; return null; }
  return [x, y];
}
// 人が増えて、先頭が最後尾に追いついたか（列が輪になったときだけのセリフを出す）
const beniLoop = () => cur === 11 && mixB < 0 && !locR && !lineOn() && ringLay().len - (BENI.off[P.length - 1] || 0) <= 2.4;
const LOOP_SAY = ['先頭が、最後尾に追いついた', 'これ、輪ですよね？', 'だれが先頭でしたっけ', '前の人、最後尾の札を持ってる', '1周して、もどってきた'];
// べに色の列の順番を決める。いまいる所から近い場所に入れて、集まるときに体がぶつからないようにする（bk：前から何番めか）
function lineUp() {
  beniUpd(0); const n = P.length, gp = BENI.off[n - 1] / Math.max(1, n - 1), o = P.slice(), at = o.map((_, j) => ringAt(clock * BENI_V - j * gp + 1.2));
  const c = (p, q) => ((p.x - q.x) * L.rx) ** 2 + ((p.y - q.y) * L.ry) ** 2;
  for (let k = 0, hit = true; k < 8 && hit; k++) {
    hit = false;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (c(o[a], at[b]) + c(o[b], at[a]) + 1 < c(o[a], at[a]) + c(o[b], at[b])) { [o[a], o[b]] = [o[b], o[a]]; hit = true; }
  }
  o.forEach((p, j) => { p.bk = j; });
  beniUpd(0); // 決まった順番で、間かくを計算しなおす
}
// 組になれない相手か（いない・虫になっている・つままれている・だれかの頭や車や屋上に乗っている）
const noMate = q => !q || q.bug > 0 || q.held || !!q.on || !!q.ride || q.roofT > 0;
function pairUp(p, i, dt, sp, gap) {
  const q = P[i ^ 1];
  if (noMate(q)) { apart(p, i, dt, .8); return 9; } // 1人のこった人は、会っている2人の間に入らないようにする
  const side = i & 1 ? 1 : -1;
  p.tx = (p.hx + q.hx) / 2 * .85 + side * gap; p.ty = (p.hy + q.hy) / 2 * .85;
  const d = moveTo(p, p.tx, p.ty, sp, dt);
  if (d > .15) { p.gw = clock; apart(p, i, dt, Math.max(.05, .6 * clamp((d - .15) / .3, 0, 1)), i ^ 1); } // 会いに行く途中は、ほかの組をよけて歩く。着く手前で弱めて、かならず会えるようにする
  if (d < .05) p.dir = -side;
  return d;
}
const scr = p => ({ x: toX(p.x), y: toY(p.y) - (p.z + p.up) * L.s });
const kingI = () => blinking && cur === 5 ? Math.floor(blinkT / 1.3) % P.length : 0; // 点滅中は王さまが交代する
const SHEETS = [[-.27, -.3], [.3, -.12], [-.32, .3], [.28, .5], [0, .02], [-.75, .85], [.05, -.66]];
const sheetAt = i => L.deep && i === 5 ? [-.9, .7] : SHEETS[i]; // PCでは、左手前のシートが操作盤にかくれないように、外がわへ

const ACT = [
  () => {},
  (p, dt, i) => { go(p, .42, dt); apart(p, i, dt, .7); T.tuck = 1; T.spin = 8; T.sy = .86; T.face = 'wow'; },
  (p, dt, i) => { const q = P[(i + 1) % P.length]; T.arm = 1.5 + Math.sin(beat * Math.PI * 2 + p.seed * 6) * .25; T.arm2 = -.9; if (Math.sin(clock * .9 + p.seed * 30) > .55) { go(p, .3, dt); T.leg = 1; } else p.dir = q.x > p.x ? 1 : -1; apart(p, i, dt, .3); },
  (p, dt, i) => { const h = (beat + (i % 3) / 3) % 1; if (h < .7) { const k = h / .7; T.z = Math.sin(k * Math.PI) * 36; go(p, .62, dt); apart(p, i, dt, .8); T.sy = 1.12; T.arm = 2.5; T.arm2 = -2.5; p.slp = true; } else { T.sy = .68; T.sx = 1.2; T.arm = .5; if (p.slp) { p.slp = false; if (i < 3) sfx('hop'); } } T.k = 26; },
  (p, dt, i) => { go(p, .3, dt); apart(p, i, dt); T.leg = 1; T.z = Math.abs(Math.sin(p.ph)) * 2.6; T.rot = Math.sin(p.ph) * .035; T.k = 18; }, // 足に合わせて、少しはずむ
  (p, dt, i) => {
    const ki = kingI();
    if (i === ki) { go(p, .17, dt); T.leg = 1; T.crown = true; T.face = 'happy'; T.sc = 1.22; T.arm = 2.6 + Math.sin(clock * 6) * .3; return; }
    const k = P[ki], d = Math.hypot(k.x - p.x, k.y - p.y); p.dir = k.x > p.x ? 1 : -1; apart(p, i, dt, .35);
    if (d < .24) moveTo(p, p.x + (p.x - k.x), p.y + (p.y - k.y), .4, dt);
    if (d < .75) { T.rot = .95; T.arm = 1; T.arm2 = -1; T.face = 'shut'; }
    else { T.z = Math.abs(Math.sin((beat + p.seed * .2) * Math.PI)) * 9; T.arm = 2.7; T.arm2 = -2.7; T.face = 'happy'; }
  },
  (p, dt, i) => { go(p, .33, dt); apart(p, i, dt, .7); T.rot = 1.32; T.z = 3 + Math.sin(clock * 3 + p.seed * 9) * 3; T.arm = 3.1 + Math.sin(beat * Math.PI) * 1.3; T.arm2 = -3.1 + Math.sin(beat * Math.PI) * 1.3; T.leg = .6; p.ph += dt * 8; T.k = 14; if (Math.random() < dt * 1.5) { const s = scr(p); puff('bubble', s.x + rnd(-8, 8), s.y - 14, { s: rnd(2, 5), vy: -26, life: .8 }); } },
  (p, dt, i) => { apart(p, i, dt, .3); if (Math.sin(clock * .7 + p.seed * 40) > .3) { go(p, .11, dt); T.leg = .8; } T.rot = Math.sin(clock * 1.3 + p.seed * 9) * .16; T.arm = 2.45; T.arm2 = -.5; p.look = Math.sin(clock * 2 + p.seed * 5) * 1.5; },
  (p, dt, i) => { go(p, .09, dt); apart(p, i, dt, .3); T.leg = .7; T.face = 'sleep'; T.arm = 1.45; T.arm2 = 1.25; T.rot = Math.sin(clock * 1.2 + p.seed * 9) * .2; if (Math.random() < dt * .4) { const s = scr(p); puff('txt', s.x + 8, s.y - 44 * L.s, { txt: 'Z', s: rnd(10, 17), vx: 8, vy: -20, life: 1.8, col: '#cfd6ff' }); } },
  (p, dt, i) => { go(p, .27, dt, true); apart(p, i, dt, .7); T.leg = 1.15; T.rot = -.13; T.arm = .5; T.arm2 = -.7; },
  (p, dt, i) => {
    const rows = Math.ceil(P.length / 5), d = moveTo(p, (i % 5 - 2) * Math.min(.27, rowGap()), ((i / 5 | 0) - (rows - 1) / 2) * .21, 1, dt);
    if (d < .06) { const s = Math.sin(beat * Math.PI), up = (beat | 0) % 2; p.dir = (beat / 4 | 0) % 2 ? 1 : -1; T.leg = 0; T.z = Math.abs(s) * 11; T.rot = s * .26; T.arm = up ? 2.8 : .7; T.arm2 = up ? -.7 : -2.8; T.k = 20; }
    T.face = 'happy';
  },
  (p, dt, i) => {
    const e = P.length - 1, j = blinkOff() && (!p.bk || p.bk === e) ? e - p.bk : p.bk, q = ringAt(clock * BENI_V - (BENI.off[j] || 0));
    // たてに進む所では、1人おきに内がわへずれて歩く（縦に重なって、1つの形に見えないように）。傘の人も、車にかからないよう内がわへ
    q.x -= Math.sign(q.x) * clamp(q.up - .5, 0, 1) * Math.max(j & 1 ? 18 : 0, 16 * p.umb) * L.s / L.rx;
    const v = rowVia(p, q), dv = moveTo(p, v ? v[0] : q.x, v ? v[1] : q.y, 1.15, dt), d = v ? Math.max(.3, Math.hypot(q.x - p.x, q.y - p.y)) : dv;
    if (d >= .3) apart(p, i, dt, .9); // 列に加わる途中の人（引っ越してきたばかりの人など）は、並んでいる人をよけて進む
    if (d < .025) { p.x = q.x; p.y = q.y; } // 列に入ったら、がたつかずに進む
    if (d < .15 && q.d) p.dir = q.d;
    T.leg = 1; T.arm = j > 0 && j < e ? 1.5 : 2.9; T.arm2 = 1.35; // 両はしの人は、「最後尾」の札を持つ
    T.z = Math.abs(Math.sin((beat - j * .12) * Math.PI)) * 7; T.k = 18; // 前の人から順に、はずみが伝わっていく
  },
  (p, dt, i) => {
    const d = pairUp(p, i, dt, .34, .1); T.face = 'love';
    if (d < .05) { T.leg = 0; T.z = Math.abs(Math.sin((beat + (i >> 1) * .25) * Math.PI)) * 9; T.arm = 1.7; T.rot = .1; if (Math.random() < dt * .8) { const s = scr(p); puff('heart', s.x + p.dir * 9, s.y - 46 * L.s, { s: rnd(4, 8), vy: -30, vx: rnd(-8, 8), life: 1.4, col: pick(['#ff4f8b', '#ff8fb4', '#f0306e']) }); } }
    else if (d === 9) { go(p, .12, dt); T.leg = 1; }
  },
  (p, dt, i) => { go(p, .11, dt); apart(p, i, dt, .35); const w = Math.sin(clock * 3.4 + p.seed * 9) * .08; T.sx = 1.85 + w; T.sy = 1.42 - w; T.z = 4 + Math.sin(clock * 2 + p.seed * 7) * 4; T.leg = .5; T.arm = 1.5; T.arm2 = -1.5; T.face = 'happy'; T.k = 6; },
  (p, dt, i) => {
    const c = (clock / 2.3 + p.seed) % 1;
    if (c < .5) { go(p, .42, dt); apart(p, i, dt, .8); T.leg = 1.1; p.slp = true; }
    else if (c < .64) { if (p.slp) { p.slp = false; sfx('slip'); const s = scr(p); for (let i = 0; i < 3; i++) puff('star', s.x, s.y - 4, { s: rnd(4, 7), vx: rnd(-60, 60), vy: rnd(-90, -40), g: 200, life: .7, vr: 5, col: '#ffd21a' }); } go(p, .3, dt); T.rot = -1.55; T.z = 15; T.arm = 2.8; T.arm2 = -2.8; T.face = 'wow'; T.k = 16; }
    else if (c < .9) { T.rot = -1.55; T.z = -3; T.face = 'shut'; T.arm = 1.4; T.arm2 = -1.4; }
  },
  (p, dt, i) => { const near = !clearSpot(p); if (near || p.gt < .35) apart(p, i, dt, near ? 1.4 : 1); /* 芽が出る前に、となりと間をあける。芽が出たあとも、傘がひらくなどして重なった人は、根をひきずって少しずれる */ p.gt = Math.min(1, p.gt + dt * (.28 + p.seed * .25)); T.grow = p.gt; T.rot = Math.sin(clock * 1.4 + p.x * 3) * .1; T.arm = 1.9 + Math.sin(clock * 1.4) * .2; T.arm2 = -T.arm; T.face = p.gt >= 1 ? 'happy' : 'shut'; },
  (p, dt, i) => {
    const a = i * 2.4, r = .085 * Math.sqrt(i + .5), push = 1 + .22 * Math.sin(beat * Math.PI * 2);
    const d = moveTo(p, Math.cos(a) * r * push, Math.sin(a) * r * 1.1 * push, .55, dt); T.jx = Math.sin(clock * 46 + i * 2) * 1.2;
    if (d < .07) { p.dir = p.x < 0 ? 1 : -1; T.leg = .5; } T.arm = 1.3; T.arm2 = 1; T.face = 'shut';
  },
  (p, dt) => { go(p, .2, dt); p.ph += dt * 12; T.sc = .36; T.leg = 1.2; T.k = 7; T.face = 'happy'; },
  (p, dt, i) => { go(p, .15, dt); apart(p, i, dt, .5); T.z = 46 + (i % 4) * 17 + Math.sin(clock * 1.6 + p.seed * 9) * 9; T.umb = 1; T.arm = 2.95; T.rot = Math.sin(clock * 1.6 + p.seed * 9) * .15; T.leg = .35; T.k = 2.6; T.face = 'happy'; },
  (p, dt, i) => { go(p, .07, dt); apart(p, i, dt, .3); T.leg = .6; T.face = 'cry'; T.arm = 2.3; T.arm2 = 2; T.rot = .1 + Math.sin(clock * 9 + p.seed * 9) * .04; if (Math.random() < dt * 5) { const s = scr(p), k = Math.random() < .5 ? -1 : 1, fy = FIG[p.type].fy * L.s; puff('dot', s.x + k * 7, s.y + fy, { s: rnd(1.6, 3), vx: k * rnd(20, 48), vy: rnd(-70, -35), g: 210, life: .75, col: '#bfe6ff' }); } },
  (p, dt, i) => { const d = pairUp(p, i, dt, .4, .13); if (d < .05) { T.leg = 0; const s = Math.sin(clock * 2.6 + (i & 1 ? Math.PI : 0)); T.rot = s > 0 ? s * 1.05 : 0; T.arm = 1.1; T.face = s > 0 ? 'shut' : 'happy'; } else if (d === 9) { T.rot = Math.max(0, Math.sin(clock * 2.6)); } },
  (p, dt, i) => { go(p, .16, dt); apart(p, i, dt, .5); T.ghost = 1; T.alpha = .72; T.z = 13 + Math.sin(clock * 2 + p.seed * 9) * 7; T.rot = Math.sin(clock * 1.5 + p.seed * 5) * .13; T.k = 6; },
  (p, dt, i) => {
    const s = sheetAt((i / 4 | 0) % SHEETS.length), k = i % 4, d = moveTo(p, s[0] + (k & 1 ? .1 : -.1), s[1] + (k & 2 ? .1 : -.06), .6, dt);
    if (d < .03) { p.dir = k & 1 ? -1 : 1; T.sit = 1; T.leg = 0; T.cup = true; T.arm = Math.sin(clock * 1.7 + (i >> 2)) > .4 ? 2.4 : 1.2; T.rot = Math.sin(beat * Math.PI * .5 + i) * .09; T.face = 'happy'; }
  },
  (p, dt) => { go(p, .98, dt); if (Math.random() < dt * .5) retarget(p); T.leg = 1.5; T.rot = .3; T.paper = true; T.arm = 1.5; T.arm2 = -1.2; T.face = 'wow'; T.z = Math.abs(Math.sin(p.ph)) * 5; T.k = 20; },
  (p, dt, i) => {
    if (ringT < 1 && !clearSpot(p)) apart(p, i, dt, 2.5); // 消灯のあとは動かないので、重なっている人だけ、消えた瞬間にはなれておく
    const s = p.sh; go(s, .3, dt); p.ox = s.x - p.x; p.oy = s.y - p.y;
    p.dir = Math.sin(clock * .8 + p.seed * 20) > 0 ? 1 : -1; T.arm = Math.sin(clock + p.seed * 9) > .4 ? 2.5 : .2;
  }
];

// この人を、うしろに隠している車（なければ undefined）
// 背の低い人（豆腐・犬など）は、体の3割が車にかくれたら「隠れている」と数える
const hidCar = p => CARS.find(k => k.y + .02 > p.y && (k.y - p.y) * L.ry < Math.max(VTALL[k.kind] * .7, VTALL[k.kind] - TALL[p.type] * .3) * L.s &&Math.abs(k.x - p.x) * L.rx < 56 * L.s); // 56：車体の半分（45）＋体の半分（11）
// この人が、すぐ手前に重なって立っている、停まっている車（なければ undefined）
const onCar = p => p.ride || p.up > 0 ? undefined : CARS.find(k => !k.run && k.y + .02 <= p.y && (p.y - k.y) * L.ry < 34 * L.s && Math.abs(k.x - p.x) * L.rx < 50 * L.s);
// 案内で指ししめすには、車に近すぎる場所か。車のすぐ奥では、足もとが屋根にふれて、車の上に立っているように見える
// 走っている車は、もどってくる場所（carHome）も見る。車が横ぎっている列の人も、選ばない
const byCar = p => CARS.some(k => {
  const d = k.y - p.y, v = Math.abs(d) < Math.max(.42, d > 0 ? (VTALL[k.kind] + 24) * L.s / L.ry : 0);
  return v && (!!k.run || Math.min(Math.abs(k.x - p.x), Math.abs(carHome(k) - p.x)) * L.rx < 60 * L.s);
});
// 信号機のうしろに隠れているか（hidFar：奥の細い信号機 ／ hidPost：手前と奥の両方）
const hidFar = p => p.y < -.655 && !(p.up > 0) && Math.abs(Math.abs(p.x) - .7) * L.rx < 15 * L.s;
// ひらいた傘が、奥の信号の灯をかくしているか（信号機の手前に立っている人）
const hidLamp = p => p.umb > .5 && p.y >= -.655 && p.y < postLim(p) && Math.abs(Math.abs(p.x) - .7) * L.rx < 37 * L.s;
const hidPost = p => hidFar(p) || (p.y < .96 && (.96 - p.y) * L.ry < 75 * L.s && Math.abs(Math.abs(p.x) - L.px) * L.rx < 26 * L.s);
// ほかの住人のうしろに、顔が隠れているか（だれが話しているのか、分からなくなるため）
function hidWho(p) {
  const z = sizeAt(p.y) * p.sc, s = scr(p), f = faceAt(p), x = s.x + f.x * z, y = s.y + f.y * z;
  return P.some(q => {
    if (q === p || q.y <= p.y) return false;
    const k = sizeAt(q.y) * q.sc, t = scr(q); return Math.abs(t.x - x) < 15 * k && y < t.y && y > t.y + headTop(q) * k * q.sy;
  });
}
// 頭のすぐ上に、うしろの人の顔があるか（吹き出しやしっぽが、その顔にかかってしまう）
function upWho(p) {
  const s = scr(p), y = s.y + headTop(p) * sizeAt(p.y) * p.sc * p.sy;
  return P.some(q => {
    if (q === p || q.bug > 0) return false;
    const z = sizeAt(q.y) * q.sc, t = scr(q), f = faceAt(q), v = y - t.y - f.y * z; return Math.abs(t.x + f.x * z - s.x) < 22 * L.s && v > -6 * L.s && v < 40 * L.s;
  });
}
// 手前の信号機のすぐ前に立っているか（押しボタンをふさいで、体も信号機と重なって見える）
const atPost = p => p.y >= .9 && !(p.up > 0) && Math.abs(Math.abs(p.x) - L.px) * L.rx < 36 * L.s;
// 全身が見えているか（画面のはしで切れず、車や手前の信号機と重なってもいない）
const seen = p => Math.abs(p.x) * L.rx < W / 2 - 46 * L.s && !hidCar(p) && !onCar(p) && !hidPost(p) && !atPost(p);
// まわりの人と、体が重なっていないか（傘をさしている時は、傘の広さも見る）
const clearSpot = p => !P.some(q => {
  if (q === p || q.on || q.ride || q.roofT > 0 || q.up > 0) return false;
  const u = p.umb > .5 || q.umb > .5, fr = p.y > q.y ? p : q; return Math.abs(q.x - p.x) * L.rx < (p.umb > .5 && q.umb > .5 ? 55 : u ? 46 : 35) * L.s && Math.abs(q.y - p.y) * L.ry < Math.max(u ? 68 : 50, fr.bug > 0 ? 0 : TALL[fr.type] * .9) * L.s; // 手前の人の背が高い時は、たてにも広く見る
});
// 案内で指ししめしている人 q のまわりから、ほかの人 p を外へ押し出す（黄色い輪の中に、2人いるように見えないように）
// frontUp：p が q の手前にいる時、背の高さや傘のぶん、頭が q のほうへ上に出る長さ
const frontUp = (p, q) => p.y > q.y && !(p.bug > 0) ? Math.max(0, (p.umb > .5 ? 70 : TALL[p.type]) - 46) : 0;
function giveWay(p, q, dt) {
  const a = (p.umb > .5 ? 66 : 58) * L.s / L.rx, b = (80 + frontUp(p, q)) * L.s / L.ry, ex = (p.x - q.x) / a || .01, ey = (p.y - q.y) / b, d = Math.hypot(ex, ey);
  if (d < 1) { const f = (1 - d) / d * dt * 4; p.x += ex * f * a; p.y += ey * f * b; }
}
const redStop = () => cur === 0 && mixB < 0 && !locR && !orderOn(); // 赤で止まる決まりの間か（点滅で、ランプが消えている瞬間もふくむ）
// 見える所まで歩いて出る（inn の印がついた人が、その場で止まる色のときに使う）
function comeIn(p, dt) {
  if (Math.abs(p.tx) * L.rx > W / 2 - 50 * L.s) p.tx = (p.x < 0 ? -1 : 1) * (W / 2 - 60 * L.s) / L.rx; // はしの角を行き先にすると、また切れてしまうので、少し内がわへ
  const k = hidCar(p) || onCar(p); // 車のうしろに隠れている人・車のすぐ前に重なっている人は、まっすぐ横へ出る（はしの車なら、町のまんなか側へ）
  if (k) { p.tx = k.x + (Math.abs(k.x) > .5 ? (k.x > 0 ? -1 : 1) : p.x < k.x ? -1 : 1) * 73 * L.s / L.rx; p.ty = p.y; }
  else if (hidFar(p)) { p.tx = (p.x < 0 ? -1 : 1) * (.7 + (p.x > .7 ? 1 : -1) * (postGap() + .02)); p.ty = p.y; } // 奥の信号機のうしろの人は、近いほうの横へ出る（左は像の看板があるので、いつもまんなか側）
  else if (hidPost(p) || atPost(p)) { p.tx = (p.x < 0 ? -1 : 1) * (L.px - 48 * L.s / L.rx); p.ty = p.y; } // 信号機のうしろや、すぐ前の人は、まんなか側へ出る
  go(p, .5, dt); apart(p, P.indexOf(p), dt, 1.5); T.leg = 1;
}
// 引っ越しのあいさつ。はじめて来た種類の人には、町のだれかがひとこと返す（話す人数の上限は、ふだんの会話と同じ）
const WELCOME = ['ようこそ。まず、信号から', '守りすぎに、ご注意を', '3日で慣れますよ', '荷物は、信号のあとで', 'この町、色が多いですよ'];
function greet(p) {
  const fresh = p.hello !== 'お世話になります', stop = frozen(), busy = P.some(q => q !== p && q.sayT > 0);
  hush(); // だれが名のったのか分かるように、ほかの人のおしゃべりは切りあげる
  if (busy) { talkT = Math.max(talkT, .6); return; } // 前の吹き出しが消えきってから名のる（ほんの一瞬でも、2つが重ならないように）
  say(p, stop ? '着いたら、赤でした' : p.hello, 3); p.hi = true; p.hello = ''; helloT = 3.3; talkT = Math.max(talkT, 2.2);
  if (!fresh || stop || P.some(q => q !== p && q.hello)) return; // つぎに名のる人がいる時は、返事をせずにゆずる
  const o = P.filter(q => q !== p && q.sayT <= 0 && !q.hello && !q.inn && !q.held && q.bug <= 0 && !(req && req.p === q) && Math.abs(q.x) < 1 && Math.hypot(q.x - p.x, q.y - p.y) > .4 && !hidCar(q) && !hidPost(q) && !hidWho(q));
  if (o.length) conv = { p: pick(o), txt: pick(WELCOME), t: 2.9, rule: cur, law: myL, hail: true }; // 名のりの吹き出しが消えるころに返す（2つが積み重なって、だれの言葉か分からなくならないように）
}
function updPerson(p, i, dt) {
  p.blink -= dt; if (p.blink < 0) p.blink = rnd(1.6, 4.5);
  if (p.sayT > 0) p.sayT -= dt;
  if (p.cd > 0) p.cd -= dt;
  // 引っ越しのあいさつは、全身が見えてから（人のうしろにいる時も待つ。ただし、長くても5秒まで）。お知らせ・案内・ハンコ・ほかの人のあいさつが出ている間は、順番を待つ。赤になった直後も、色の輪が消えて全員が止まるまで待つ
  if (p.hello && helloOk() && seen(p) && !(redStop() && (p.inn || ringT < 1.3)) && !p.held && p.bug <= 0 && ((clearSpot(p) && !hidWho(p) && !upWho(p)) || (p.hw = (p.hw || 0) + dt) > 5)) greet(p);
  // 手前の信号機や車のうしろからも出て、全身が見える所まで。赤では、ほかの人と重ならない所まで歩いてから止まる（見えてから、長くても4秒）
  if (p.inn && (p.held || (seen(p) && (!redStop() || clearSpot(p) || (p.iw = (p.iw || 0) + dt) > 4)))) { p.inn = false; p.iw = 0; }
  Object.assign(T, T0);
  if (!p.held && p.on) { piggy(p, i, dt); return; }
  if (!p.held && (p.ride || p.roofT > 0)) { aboard(p, i, dt); return; }
  if (p.held || ((p.up > 0 || p.uv > 0) && !frozen())) {
    // つままれている・放り投げられている
    if (!p.held) {
      const brolly = cur === 18 || mixB === 18, f0 = toY(p.y) - p.up * L.s;
      p.uv -= 640 / STAGES[stage].grav * dt; if (brolly && p.uv < -46) p.uv = -46; // そら色なら、傘でゆっくり
      const lim = Math.max(1.06, Math.abs(p.x)); // 広い画面で外がわにいる人が、急に内がわへ飛ばないように
      p.up += p.uv * dt; p.x = clamp(p.x + p.tvx * dt, -lim, lim); p.y = clamp(p.y + p.tvy * dt, -.98, 1);
      if (brolly) T.umb = 1;
      if (catchFall(p, f0)) { ease(p, dt); return; }
      if (p.up <= 0) {
        p.up = 0; const s = scr(p); burst('smoke', s.x, s.y - 4, 4, '#fff'); sfx('land');
        if (p.uv < -190 && p.bn < 2) { p.bn++; p.uv *= -.45; p.tvx *= .6; p.tvy *= .6; p.sy = .6; p.sx = 1.35; }
        else { p.uv = 0; p.sy = .62; p.sx = 1.35; p.hx = clamp(p.x, -1, 1); p.hy = p.y; retarget(p); if (p.bug <= 0 && p.cd <= 0) say(p, pick(['高い高いは違反です', 'もう一回！', '歩けます', '守ってたのに', '渡りおわった？', '近道でした']), 1.7); }
      }
    }
    else p.tvx *= Math.exp(-dt * 6);
    p.ph += dt * 17; T.leg = 1.3; T.arm = 2.5 + Math.sin(clock * 17) * .4; T.arm2 = -T.arm; T.face = 'wow'; T.rot = clamp(p.held ? p.tvx * .22 : p.tvx * .5, -.9, .9);
    ease(p, dt); return;
  }
  if (p.bug > 0) {
    // 走るのが速いので、強めにはなれる（列の人や、赤で止まっている人に重ならないように）。案内の輪の中にも入らない
    const star = calledWho(); p.bug -= dt;
    if (cur === 11 && mixB < 0 && !locR && !lineOn() && !orderOn()) { // べに色では、列の輪の内がわを走りまわる（列の人に重ならないように）
      const hw = ringIn();
      if (Math.abs(p.tx) > hw || Math.abs(p.ty) > .42) { p.tx = rnd(-hw, hw); p.ty = rnd(-.4, .4); }
    }
    go(p, .75, dt); apart(p, i, dt, 1.8); if (star && star !== p) giveWay(p, star, dt); p.ph += dt * 6; if (Math.random() < dt * 2) retarget(p);
    if (!frozen()) dodge(p, i);
    if (p.bug <= 0) { sfx('whistle'); say(p, 'はい、守ります', 1.6); p.hx = p.x; p.hy = p.y; const s = scr(p); burst('smoke', s.x, s.y - 16, 6, '#fff'); }
  } else if (frozen()) {
    p.look = grab && grab.moved ? eyeTo(p, grab.p) : Math.sin(clock * 1.6 + p.seed * 9) * 1.4; // 赤でも、つままれた人を目だけで追う
    if (!p.inn) { p.face = 'n'; // 止まったら真顔にもどる（条文どおり、まばたきだけは続ける。前の色の顔のままだと、まばたきが見えない）
      if (p.umb > .01 && p.z < 10 && p.up <= 0 && !inRain(p)) { const k = 1 - Math.exp(-dt * 10); p.umb -= p.umb * k; p.arm += (T0.arm - p.arm) * k; } // 雨があがったら、傘をとじて止まる（傘がならんで、だれがどこにいるのか分からなくならないように）。傘で浮かんでいた人は、そのまま
      // 赤になった瞬間、重なっている人だけ、すっと横へずれて止まる（点滅の赤では、光るたびに）
      // 傘どうしは、はなれる距離が長いので、0.5秒では足りずに、重なったまま止まることがある。重なっている人だけ、0.9秒まで動く
      if ((ringT < .9 || blinking) && p.up <= 0) {
        const w = calledWho(); if (w && w !== p) giveWay(p, w, dt); if (w !== p && !clearSpot(p)) apart(p, i, dt, 3);
        if (hidLamp(p)) p.x += (p.x > 0 ? -1 : 1) * dt * .5; // 傘が奥の信号の灯にかかっている人は、まんなか側へよける
        p.y = clamp(p.y, -1.02, yMax(p.x));
      }
      return;
    }
    comeIn(p, dt); T.face = 'wow'; // 引っ越してきたばかりの人は、画面のはしで切れたまま止まらないよう、中まで入ってから止まる
  }
  else {
    p.look = 0; const x0 = p.x, y0 = p.y, star = calledWho();
    if (orderOn()) OD.on.act(p, dt, i, OD.t); // 押しボタンの号令は、何色よりも優先
    else if (lineOn() && !(myL && p.type === myL.t)) lineAct(p, dt, i); // 指で引いた白線があれば、そのとおりに渡る
    else if (myL) myAct(p, dt, i);
    else if (mixB >= 0) mixAct(p, dt, i);
    else if (locR) locR.act(p, dt, i);
    else { ACT[cur || 4](p, dt, i); if (!cur) apart(p, i, dt, 1.8); /* 赤の点滅は動ける時間が半分なので、重なった人どうしは早めにはなれる */ if (blinking && BLINK[cur] && BLINK[cur][1]) BLINK[cur][1](p, blinkOff()); } // 赤の点滅は、すきを見てふつうに歩く
    if (p.inn && !T.at && Math.hypot(p.x - x0, p.y - y0) < .2 * dt) comeIn(p, dt); // その場から動かない色や、ゆっくりの色（黄・真夜中・なみだなど）でも、画面の外や信号機のうしろに残らないようにする
    if (star && !orderOn()) { // 案内で指ししめされた住人は、ほぼ立ち止まって手をふる。ほかの人は、少しはなれる（つまみやすいように）
      if (star === p) { p.x = x0 + (p.x - x0) * .15; p.y = y0 + (p.y - y0) * .15; if (byCar(p) && !byCar({ x: x0, y: y0 })) { p.x = x0; p.y = y0; } /* 案内の間に、車のそばへ寄っていかない */ T.leg *= .3; if (T.umb < .5) T.arm = 2.7 + Math.sin(clock * 8) * .4; }
      else giveWay(p, star, dt);
    }
    if (seal) { T.arm = 2.55; T.arm2 = -.2; T.z += Math.sin(clamp(seal.t / .45, 0, 1) * Math.PI) * 18; T.k = Math.max(T.k, 16); } // 施行の瞬間は、全員で敬礼
    if (VT.t > 0) { T.arm = 2.95; T.k = Math.max(T.k, 14); } // 採決の札をあげる
    if (inRain(p) && T.tuck < .5 && !tightRow(p)) { T.umb = 1; T.arm = 2.95; } // 雲をつつくと、その下の人だけ傘をさす
    if (req && req.p === p) { T.arm = 2.7 + Math.sin(clock * 9) * .35; if (T.umb) T.arm = 2.95; } // 投書した人は、手をふる
    if (cheer > 0) { T.arm = 2.6 + Math.sin(clock * 14 + i) * .3; T.arm2 = -T.arm; T.face = 'happy'; T.z += Math.abs(Math.sin(clock * 9 + i)) * 8; T.k = Math.max(T.k, 16); } // 投書がかなうと、みんなで喜ぶ
    if (cheese > 0) { // はい、チーズ（色ごとの決めポーズ）
      const q = mixB < 0 && !locR ? POSE[cur] : null; T.k = Math.max(T.k, 16);
      if (q) { T.spin = 0; T.arm = q[0]; T.arm2 = q[1]; T.rot = q[2] * (i % 2 ? 1 : .8); T.z = q[3] * (i % 3 ? 1 : .7); T.face = q[4]; T.leg = 0; if (cur === 5) { T.crown = i === kingI(); p.dir = P[kingI()].x > p.x ? 1 : -1; } }
      else if (mixSp || locR) { if (T.face === 'n' || T.face === 'shut') T.face = 'happy'; } // 特別な条例は、その姿のまま写る
      else { T.arm = i % 3 ? 2.7 : 1.9; T.arm2 = i % 2 ? -2.7 : -.3; T.face = 'happy'; }
    }
    if (star !== p) makeWay(p, dt, i); // 通行者が来たら、道をあける
    if (cur === 4 && mixB < 0 && !locR && grab && grab.moved) { p.look = eyeTo(p, grab.p); if (Math.hypot(grab.p.x - p.x, grab.p.y - p.y) < .5) T.face = 'wow'; } // ふつうの青では、つままれた人を見あげる
    dodge(p, i);
  }
  ease(p, dt);
}
// p の目を、q のいるほうへ向ける
const eyeTo = (p, q) => clamp((q.x - p.x) * 6, -1, 1) * 1.7 * (p.flip ? -p.dir : p.dir);
function ease(p, dt) {
  const k = 1 - Math.exp(-dt * T.k), gv = STAGES[stage].grav;
  T.z *= gv;
  if (stage === 3) { T.z += 4 + Math.sin(clock * 1.7 + p.seed * 9) * 4; T.rot += Math.sin(clock * 1.2 + p.seed * 7) * .06; } // 海の底は、少し浮く
  for (const n of LERP) p[n] += (T[n] - p[n]) * k;
  if (T.spin) p.rot += T.spin * dt;
  else { p.rot = normRot(p.rot); p.rot += (T.rot - p.rot) * k; }
  p.spin = T.spin; p.flip = T.flip; p.face = T.face; p.crown = T.crown; p.paper = T.paper; p.cup = T.cup; p.flag = T.flag; p.jx = T.jx; p.gc = T.gc;
  if (cur !== 24 || p.bug > 0) { const e = Math.exp(-dt * 5); p.ox *= e; p.oy *= e; }
  const lim = Math.max(1.4, W / 2 / L.rx + .15); p.x = clamp(p.x, -lim, lim); p.y = clamp(p.y, -1.02, 1.04);
  if (L.deep && !p.held) p.y = Math.min(p.y, yMax(p.x));
}

function say(p, txt, t) { p.say = txt; p.sayT = t || 2; p.sn = ++sayNo; p.bt = ''; p.hi = false; }
function burst(k, x, y, n, col) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(30, 110); puff(k, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: k === 'smoke' ? 0 : 160, s: rnd(4, 9), life: rnd(.5, 1), vr: rnd(-6, 6), col: Array.isArray(col) ? pick(col) : col }); }
}

// ---------- 車 ----------
function initCars() {
  CARS.push({ kind: 0, x: -.97, y: .24, dir: 1, z: 0, rot: 0, sx: 1, sy: 1, hop: 0, say: '', sayT: 0, run: 0, v: 0 });
  CARS.push({ kind: 1, x: .97, y: -.16, dir: -1, z: 0, rot: 0, sx: 1, sy: 1, hop: 0, say: '', sayT: 0, run: 0, v: 0 });
  townCars();
}
function updCar(k, i, dt) {
  if (k.sayT > 0) k.sayT -= dt;
  if (k.hop > 0) k.hop = Math.max(0, k.hop - dt * 2.6);
  if (frozen()) return;
  driveCar(k, dt); carXf(k, i, dt);
}
// 車（ととくべつ通行者）の、色ごとの動き
function carXf(k, i, dt) {
  let z = 0, rot = 0, sx = 1, sy = 1, spin = 0, q = 12;
  const s = Math.sin(beat * Math.PI);
  k.sleepy = cur === 8 || mixB === 8;
  for (const rule of mixB >= 0 ? [cur, mixB] : [cur]) switch (rule) {
    case 1: spin = 5; z = 8; break;
    case 3: z = Math.max(0, Math.sin(beat * TAU)) * 26; sy = z > 1 ? 1.05 : .8; q = 26; break;
    case 5: rot = .12; break;
    case 6: z = Math.sin(clock * 2 + i) * 5; rot = Math.sin(clock * 1.6 + i) * .08; break;
    case 7: rot = Math.sin(clock * 1.1 + i) * .05; break;
    case 8: sy = 1 + Math.sin(clock * 1.8 + i) * .05; break;
    case 10: z = Math.abs(s) * 12; rot = s * .1; q = 20; break;
    case 11: z = Math.abs(s) * 5; break;
    case 12: z = Math.abs(s) * 6; break;
    case 13: sx = 1.22; sy = 1.35; q = 5; break;
    case 14: if ((clock / 3 + i * .5) % 1 < .3) spin = 14; break;
    case 16: rot = Math.sin(clock * 40) * .02; break;
    case 17: sx = sy = .38; q = 7; break;
    case 18: z = 62 + Math.sin(clock * 1.4 + i * 2) * 12; q = 2.4; break;
    case 19: rot = Math.sin(clock * 8) * .03; break;
    case 20: rot = Math.max(0, Math.sin(clock * 2.6 + i * Math.PI)) * .2; break;
    case 21: z = 20 + Math.sin(clock * 2 + i) * 8; q = 5; break;
    case 22: sy = .9; break;
    case 23: rot = Math.sin(clock * 50) * .035; z = Math.abs(Math.sin(clock * 26)) * 3; break;
  }
  const e = 1 - Math.exp(-dt * q);
  k.z += (z * STAGES[stage].grav - k.z) * e; k.sx += (sx - k.sx) * e; k.sy += (sy - k.sy) * e;
  if (spin) k.rot += spin * dt; else { k.rot = normRot(k.rot); k.rot += (rot - k.rot) * e; }
}
const normRot = r => { r %= TAU; return r > Math.PI ? r - TAU : r < -Math.PI ? r + TAU : r; };

// ---------- 点滅（同じ色をもう一度押す） ----------
let blinking = false, blinkT = 0;
const blinkOff = () => blinking && blinkT % 1.3 > .65; // ランプが消えている瞬間
const frozen = () => cur === 0 && mixB < 0 && !locR && !blinkOff() && !orderOn(); // 夕方の赤（夕日）では、止まらずに座る
function setBlink(v) {
  if (v === blinking || (v && cur === 24)) return;
  if (v && started) cutOrder();
  blinking = v; blinkT = 0; ringT = 0; ringOn = helloT <= 0 && !clouds.some(k => k.r > 0); // 名のりの吹き出しや雨が出ている間は、輪を重ねない
  for (const k of clouds) k.r = Math.min(k.r || 0, 1.2); // 点滅でも、雲の雨は早めにあがる
  const m = nowRule().mus;
  SND.m = v ? Object.assign({}, m, { bpm: Math.min(210, m.bpm * 1.55) }) : m;
  sfx('set'); plate(); cutSay(); if (v) { LOG.blink++; wishDo('blink'); dropToast('同じ色をもう一度押すと、点滅する', '輪の、いま光っている色を、もう一度押す'); }
}

// ---------- 信号を切りかえる ----------
function changed() {
  dwell = 0; ringT = 0; ringOn = helloT <= 0; talkT = .35; blinking = false; myL = null; pickLocal();
  SND.m = nowRule().mus;
  if (seal) seal.t = Math.max(seal.t, .9); // 前の色のハンコは、すぐ引っこめる（新しい色の輪と重なって、どの色が施行されたのか分からなくならないように）
  const ice = frozen();
  for (const p of P) {
    // 色が変わった瞬間、全員がきゅっと縮んで反応する（赤は体の形がもどらないので、縮みかけならもとの形で止める）
    if (ice) { if (p.sy > .69 && p.sy < 1 && p.sx < 1.25) p.sy = p.sx = 1; }
    else if (started && !calm && !EX.on && !p.held && !p.on && !p.ride && p.up <= 0) { p.sy = Math.max(.72, p.sy * .86); p.sx = Math.min(2, p.sx * 1.1); }
    p.rot = normRot(p.rot); p.hx = clamp(p.x, -1, 1); p.hy = p.y; p.gt = 0; p.jn = 0; p.slp = false; p.sl2 = false; if (!p.hi) p.sayT = Math.min(p.sayT, .2); // 引っ越しのあいさつだけは、色が変わっても最後まで言う
    if (cur === 24) { p.sh.x = p.x; p.sh.y = p.y; p.sh.cn = p.cn; p.sh.ph = 0; retarget(p.sh); }
  }
  spreadPairs(); if (cur === 11) lineUp();
  for (const k of clouds) k.r = Math.min(k.r || 0, ice ? .2 : 1.2); // 色が変わったら、雲の雨は早めにあがる（雨と傘に、条文の動きがうもれないように）。赤では、すぐにあがる
  if (started) { // 色が変わった時に車や手前の信号機のうしろにいた人は、赤などで止まる前に、見える所まで出る
    const h = P.filter(p => !p.inn && !p.held && !p.on && !p.ride && !(p.roofT > 0) && p.up <= 0 && p.bug <= 0 && (hidCar(p) || onCar(p) || hidPost(p) || atPost(p)));
    h.forEach(p => { p.inn = true; });
    haltP = ice && h.length && !EX.on ? h[0] : null; // 話すのは、止まり終わってから（updHalt）
    if (ice) talkT = haltP ? 1.7 : 1.1; // 赤の輪が消えて、全員が止まるまで、だれも話しはじめない
  }
}
// 赤で、かくれていた所から出てきた人のひとこと。色の輪が消え、ほかの人や傘と重ならない所で止まってから、1人だけで話す
let haltP = null;
function updHalt() {
  const p = haltP; if (!p) return;
  if (!frozen() || EX.on || ringT > 7 || p.held || p.bug > 0) { haltP = null; return; }
  if (ringT < 1 || p.inn || p.hello || !found.has(0) || seal || toastT > .25 || helloT > 0 || pointing() || hotSay() - (req ? 1 : 0) > 0 || (req && req.p === p)) return;
  if (P.some(q => q.sayT > 0) || !clearSpot(p) || hidWho(p) || upWho(p)) return;
  haltP = null; say(p, '見える所で、止まりました', 2); talkT = Math.max(talkT, 2.6);
}
// 2色目を混ぜる
function setMix(b, how) {
  if (b === mixB || b === cur || b > 23 || cur > 23) return;
  if (started) cutOrder();
  mixB = b; makeMix(cur, b); changed();
  if (started) { LOG.chg++; sfx('mix', [cur, b]); if (how === 'dial' && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} } }
  plate(); lampUI(); cutSay(); wishDo('mix');
}
function swapMix() { const a = cur, b = mixB; mixB = -1; cur = b; setMix(a, 'dial'); toastNow('入れかえた。土台は' + SHORT[b]); }
function setMixMode(v) {
  if (v === mixOn) return;
  if (v) {
    if (cur === 24) { toastNow('消灯は、混ぜても暗いだけです'); return; }
    if (auto) setAuto(false);
    if (blinking) setBlink(false);
    if (mixB >= 0) setRule(cur, 'mix', true); // 第27条の公布中なら、いったんふつうの色にもどしてから混ぜる
    mixOn = true; $('mix').classList.remove('new'); sfx('set');
    if (mixes.size < 3) $('hint').classList.add('on');
  } else {
    mixOn = false; $('hint').classList.remove('on'); sfx('ui');
    if (mixB >= 0) setRule(cur, 'mix', true);
  }
  plate(); lampUI();
}
function discoverMix() {
  const key = cur * 24 + mixB, si = mixSp ? SPECIAL.indexOf(mixSp) : -1;
  if (mixes.has(key)) return;
  mixes.add(key); LOG.mix++; plate(true);
  if (si >= 0 && !spf.has(si)) {
    spf.add(si); sfx('join'); seal = { t: 0, txt: '成立' };
    burst('conf', W / 2, L.hz + 20, 34, [mixR.c1, mixR.c2, '#fff']);
    toast('混色条例「' + mixSp.name + '」成立（' + spf.size + '/' + SPECIAL.length + '）');
    if (spf.size === SPECIAL.length) setTimeout(() => showCert(1), 1800);
  } else {
    sfx('set');
    if (mixes.size === 1) toast('もう一度押すと、土台と入れかわる');
    else if (mixes.size === 4 && !spf.size) toast('特別な条例になる組みあわせが、' + SPECIAL.length + 'こある');
    else if (mixes.size % 25 === 0) toast(mixes.size + '通り混ざった。全部で' + N_MIX + '通り');
    if (mixes.size === N_MIX) toast('全' + N_MIX + '通り。町から言うことは、もうありません');
  }
  save();
}
let lastOn = 4; // 消灯する前に光っていた色（まんなかをもう一度押すと、この色で点灯する）
function setRule(i, how, force) {
  if (i === cur && !force) return;
  if (cur < 24) lastOn = cur;
  const was = myL;
  if (started && how !== 'auto') cutOrder(); // 自動信号の切りかわりでは、号令をつづける
  cur = i; mixB = -1; mixR = null; mixSp = null; changed();
  if (was && started && how !== 'book') lawEnd(was);
  if (started) { LOG.chg++; if (i === 24) sfx('off'); else sfx('lamp', i % 12); }
  if (started && navigator.vibrate && how === 'dial') { try { navigator.vibrate(8); } catch (e) {} }
  plate(); lampUI(); cutSay();
}

// 長い条文名は1行に収まるまで小さくする。看板の高さに、お知らせと吹き出しの位置を合わせる
let plateB = 0;
function fitPlate() {
  const n = $('pname'), q = $('plate'); n.style.fontSize = '';
  const room = $('ptext').clientWidth - $('pno').offsetWidth - 9, w = n.offsetWidth;
  if (room > 0 && w > room) n.style.fontSize = Math.max(10, (parseFloat(getComputedStyle(n).fontSize) || 16) * room / w - .2).toFixed(1) + 'px';
  const b = q.offsetTop + q.offsetHeight;
  if (b !== plateB) { plateB = b; bTop = b + 4; $('app').style.setProperty('--pt', b + 'px'); }
}
function plate(hit) {
  const mixed = mixB >= 0, wait = mixOn && !mixed, loc = locR && !wait, r = nowRule(), s = $('stamp');
  noteT = 0; noteOn = false;
  $('panel').style.setProperty('--c', r.col); // 操作盤のふちも、信号の色に光る
  $('chip').style.background = mixed ? 'linear-gradient(90deg,' + r.c1 + ' 50%,' + r.c2 + ' 50%)' : wait ? 'linear-gradient(90deg,' + r.col + ' 50%,#fffdf5 50%)' : r.col;
  $('plate').classList.toggle('long', !!myL);
  $('pno').textContent = myL ? '第27条' : mixed ?(mixSp ? '混色条例' : '混色') : wait ? '混ぜる' : loc ? (stage ? STAGES[stage].name : '夕方の') + '条例' : '第' + (cur + 1) + '条' + (blinking ? '・点滅' : '');
  $('pname').textContent = wait ? SHORT[cur] + '×？' : r.name;
  $('plaw').textContent = wait ? (hasSecret(cur) ? '輪からもう1色。この色には、特別な相手がいる。' : '輪からもう1色えらぶ。なぞると次々に混ざる。') : blinking && !loc ? '点滅：' + BLINK[cur][0] : r.law;
  s.textContent = myL ? '公布' : !mixed ? '施行' : mixSp ? '成立' : '混合';
  s.classList.toggle('on', mixed ? mixes.has(cur * 24 + mixB) : loc ? locF.has(LOCAL.indexOf(locR)) : !wait && found.has(cur) && !blinking); s.classList.remove('hit');
  fitPlate();
  if (hit) { void s.offsetWidth; s.classList.add('hit'); }
}

function discover(i) {
  if (found.has(i)) return;
  const before = popFor(found.size), n0 = found.size, r0 = RULES[i];
  found.add(i);
  if (i === cur) plate(true);
  talkT = Math.max(talkT, 2); conv = null; for (const p of P) if (!p.hi && p.bug <= 0) p.sayT = Math.min(p.sayT, .2); // ハンコが押される時は、おしゃべりを切りあげる（何が施行されたのか、見えるように）
  sfx('stamp'); dialDirty = true; seal = { t: 0, txt: '施行' };
  $('cnt').textContent = found.size;
  dropToast(...toasts.concat($('toast').textContent).filter(s => /^あと\d+条で/.test(s))); // 残りの数が変わったので、古いお知らせは消す
  if (parkAt()) { drawBG(stage); const f = flowerAt(i); burst('petal', f.x, f.y, 10, r0.col); } // 広い画面の花だんに、施行した色の花が咲く
  const after = popFor(found.size);
  for (let n = before; n < after && P.length < after; n++) {
    const known = P.some(p => p.type === SPAWN[P.length % SPAWN.length]);
    const p = addPerson(true);
    p.hello = known ? 'お世話になります' : '越してきた' + TYPE_NAMES[p.type] + 'です'; // お知らせを出さず、本人が画面に入ってから名のる
  }
  STAGES.forEach(s => { if (s.need > n0 && s.need <= found.size) { toast('「' + s.name + '」へ引っ越せるようになった'); $('bstage').classList.add('new'); } });
  softUI(); if (found.size > 5) lawUI(true); // ふだんは guide.js の案内が先に出す。操作のヒントも、guide.js が1つずつ出す
  if (i === BUG) toast('かくし条文 第26条「信号ムシ」施行');
  if (found.size === N_RULE) setTimeout(() => showCert(0), 1500);
  save();
}
const CERTS = [
  ['第26号', '守らせすぎ免許', 'あなたは全26条を施行し、\n町の全員をすっかり言いなりにしました。\n今後も、変な色で光らせてください。'],
  ['混色 第' + SPECIAL.length + '号', '混ぜすぎ免許', 'あなたは混色条例を' + SPECIAL.length + 'こ、すべて成立させ、\n信号の色を、だれにも説明できなくしました。\nのこりの混ぜ方も、町は待っています。'],
  ['町条例 第' + LOCAL.length + '号', '引っ越しすぎ免許', 'あなたは4つの町の限定条例を、\n' + LOCAL.length + 'こすべて施行しました。\n住人の荷物は、もう段ボールから出ていません。'],
  ['投書 第' + WISH.length + '号', '聞きすぎ免許', 'あなたは町の投書' + WISH.length + '種を、すべてかなえました。\n町に、のぞみはもうありません。\n次は、あなたの番です。']
];
function showCert(k) {
  ['cno', 'cname', 'ctext'].forEach((id, i) => { $(id).textContent = CERTS[k][i]; });
  $('cert').hidden = false; sfx('finale'); burst('conf', W / 2, H * .3, 60, ['#ff5b5b', '#ffd21a', '#17c964', '#18c8f0', '#e62be0']);
}

const toasts = []; let toastT = 0, toastBox = null, quick = ''; // toastBox：吹き出しがよける場所 ／ quick：順番を待たずに出すお知らせ
function toast(s) { if (toasts.length < 5 && !toasts.includes(s)) toasts.push(s); }
function toastNow(s) { // ボタンを押した返事は、順番を待たずにすぐ出す
  for (const q of [s, quick]) { const i = toasts.indexOf(q); if (q && i >= 0) toasts.splice(i, 1); } // 続けて押したときは、最後の返事だけを出す
  quick = '';
  if (toastT > .25) { if ($('toast').textContent === s) { toastT = Math.max(toastT, 1.6); return; } toastT = .25; }
  quick = s; toasts.unshift(s); if (toasts.length > 5) toasts.pop();
}
function dropToast(...a) { // もう終わった操作のお知らせは、すぐに引っこめる
  for (let i = toasts.length - 1; i >= 0; i--) if (a.includes(toasts[i])) toasts.splice(i, 1);
  if (toastT > .25 && a.includes($('toast').textContent)) toastT = .25;
}
const dropLike = re => dropToast(...toasts.concat($('toast').textContent).filter(s => re.test(s)));
const tipDone = s => TIPS.some(q => q.s === s && q.done()); // もう自分でできた操作のヒントか
const TS_AUTO = '3つのランプが、曲に合わせて光ります';
function updToast(dt) {
  while (toasts.length && toasts[0] !== quick && tipDone(toasts[0])) toasts.shift();
  if (toastT > .25 && tipDone($('toast').textContent)) toastT = .25;
  if (toastT > -.5) { toastT -= dt; if (toastT <= .25) $('toast').classList.remove('on'); if (toastT > -.5) return; } // 続けて出すときも、ひと呼吸あける
  // ハンコ・案内の輪・引っ越しのあいさつが出ている間と、法規集などを開いている間は、待つ（ボタンの返事だけは、すぐ出す）
  if (toasts.length && (toasts[0] === quick || !(seal || pointing() || helloT > 0 || !allShut()))) {
    const b = $('toast'), s = toasts.shift(); quick = ''; b.textContent = s; b.classList.add('on'); toastT = clamp(1.4 + s.length * .075, 2.2, 3.4); // 長い文ほど、長く出す
    const w = b.offsetWidth; toastBox = { x: W / 2 - w / 2, y: b.offsetTop, w, h: b.offsetHeight };
  }
}

// ---------- 色の輪 ----------
const dc = $('dial'), dx = dc.getContext('2d'), dBase = document.createElement('canvas');
let D = 240, dialDirty = true, dragging = false;
const R_OUT = .985, R_MID = .655, R_IN = .33;

function segPath(c, i, grow) {
  const R = D / 2, outer = i < 12, a = -Math.PI / 2 + (i % 12) * TAU / 12, h = TAU / 24;
  const r1 = R * (outer ? R_MID : R_IN) + 1.5 - grow, r2 = R * (outer ? R_OUT : R_MID) - 1.5 + (outer ? 0 : grow);
  const p1 = (1.6 - grow) / r1, p2 = (1.6 - grow) / r2;
  c.beginPath(); c.arc(R, R, r2, a - h + p2, a + h - p2); c.arc(R, R, r1, a + h - p1, a - h + p1, true); c.closePath();
}
// 輪の印。施行ずみは「✓」、まだの色は点線の丸（「？」だと、ヘルプのボタンに見えるため）
function tickAt(c, x, y) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, 5.5, 0, TAU); c.fill(); c.strokeStyle = '#26233a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2.7, y); c.lineTo(x - .6, y + 2.2); c.lineTo(x + 3, y - 2.2); c.stroke(); }
function yetAt(c, x, y, col) { c.save(); c.lineCap = 'butt'; c.setLineDash([2.5, 2.1]); c.lineWidth = 1.8; c.strokeStyle = col; c.beginPath(); c.arc(x, y, 5.1, 0, TAU); c.stroke(); c.restore(); }
function drawDialBase() {
  dBase.width = dBase.height = Math.max(1, D * DPR | 0);
  const c = dBase.getContext('2d'), R = D / 2;
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  ball(c, '#11111f', R, R, R);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < 24; i++) {
    segPath(c, i, 0); c.fillStyle = RULES[i].col; c.fill();
    const a = -Math.PI / 2 + (i % 12) * TAU / 12, r = R * (i < 12 ? .82 : .5), x = R + Math.cos(a) * r, y = R + Math.sin(a) * r;
    const lo = localAt(stage, i);
    if (lo >= 0 && !locF.has(lo)) { // この町だけの条例が、まだ残っている色
      ball(c, '#26233a', x, y, 9.5); c.fillStyle = '#ffd21a'; c.beginPath();
      for (let j = 0; j < 10; j++) { const q = j % 2 ? 3.2 : 7.4, b = j * Math.PI / 5; c.lineTo(x + Math.sin(b) * q, y - Math.cos(b) * q); }
      c.fill();
    }
    else if (found.has(i)) tickAt(c, x, y);
    else if (found.size >= 16) yetAt(c, x, y, 'rgba(20,18,40,.7)'); // のこり少しになったら、まだの色に印を出す
  }
  ball(c, RULES[24].col, R, R, R * R_IN - 3);
  c.strokeStyle = '#5a5c8a'; c.lineWidth = 2; c.beginPath(); c.arc(R, R, R * R_IN - 4, 0, TAU); c.stroke();
}
function drawDial() {
  if (dialDirty) { drawDialBase(); dialDirty = false; }
  const R = D / 2, mixed = mixB >= 0, pr = mixed ? (mixes.has(cur * 24 + mixB) ? 1 : clamp(dwell / DWELL_MIX, 0, 1)) : found.has(cur) && (!locR || locF.has(LOCAL.indexOf(locR))) ? 1 : clamp(dwell / DWELL, 0, 1);
  dx.setTransform(1, 0, 0, 1, 0, 0); dx.clearRect(0, 0, dc.width, dc.height); dx.drawImage(dBase, 0, 0, dc.width, dc.height);
  dx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const pop = calm || ringT > .24 ? 0 : 8 * Math.pow(1 - ringT / .24, 2); // えらんだ瞬間、その色がぐっとふくらんで、もどる
  for (const i of mixed ? [cur, mixB] : [cur]) if (i < 24) {
    segPath(dx, i, 3 + (i === (mixed ? mixB : cur) ? pop : 0)); dx.fillStyle = RULES[i].col; dx.fill();
    dx.lineJoin = 'round'; dx.lineWidth = 6; dx.strokeStyle = '#26233a'; dx.stroke(); dx.lineWidth = 3.4; dx.strokeStyle = mixOn && i === cur ? '#ffd21a' : '#fff'; dx.stroke();
    if (mixOn && i === cur) {
      const a = -Math.PI / 2 + (i % 12) * TAU / 12, r = R * (i < 12 ? .82 : .5);
      dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.font = '900 ' + Math.round(R * .1) + 'px ' + FONT; dx.lineWidth = 4; dx.strokeStyle = '#26233a';
      dx.strokeText('土台', R + Math.cos(a) * r, R + Math.sin(a) * r); dx.fillStyle = '#fff'; dx.fillText('土台', R + Math.cos(a) * r, R + Math.sin(a) * r);
    }
  }
  // 「同じ色をもう一度押す」の案内：いま光っている色に、黄色い枠と「押す」を出す。手が止まった時は、まだの色に「つぎ」を出す
  const call = again() && cur < 24 ? cur : ID.i;
  if (call >= 0) {
    const t = call === cur ? '押す' : 'つぎ', a = -Math.PI / 2 + (call % 12) * TAU / 12, r = R * (call < 12 ? .82 : .5), q = Math.abs(Math.sin(clock * (call === cur ? 4 : 2.4)));
    segPath(dx, call, call === cur ? 4 + q * 3 : 1 + q * 3); if (call !== cur) { dx.fillStyle = RULES[call].col; dx.fill(); } // 下にある点線の丸を消してから書く
    dx.lineJoin = 'round'; dx.lineWidth = 8; dx.strokeStyle = '#26233a'; dx.stroke(); dx.lineWidth = 4.5; dx.strokeStyle = '#ffd21a'; dx.stroke();
    dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.font = '900 ' + Math.round(R * .12) + 'px ' + FONT; dx.lineWidth = 4; dx.strokeStyle = '#26233a';
    dx.strokeText(t, R + Math.cos(a) * r, R + Math.sin(a) * r); dx.fillStyle = '#fff'; dx.fillText(t, R + Math.cos(a) * r, R + Math.sin(a) * r);
  }
  // 混ぜた2色を線でつなぐ
  if (mixed) {
    const pt = i => { const a = -Math.PI / 2 + (i % 12) * TAU / 12, r = R * (i < 12 ? .665 : .345); return [R + Math.cos(a) * r, R + Math.sin(a) * r]; }, a = pt(cur), b = pt(mixB);
    dx.lineCap = 'round'; dx.beginPath(); dx.moveTo(a[0], a[1]); dx.quadraticCurveTo(R, R, b[0], b[1]);
    dx.lineWidth = 7; dx.strokeStyle = '#26233a'; dx.stroke(); dx.lineWidth = 4; dx.strokeStyle = mixR.col; dx.stroke();
  }
  // まんなか：今の色と、施行までの進みぐあい
  const r = R * R_IN - 4; // 投書の答えの色は、しばらくしたら光らせる
  ball(dx, cur === 24 ? '#0c0c18' : RULES[24].col, R, R, r - 1);
  for (const tip of wishTips()) {
    if (tip < 24) segPath(dx, tip, 1); else { dx.beginPath(); dx.arc(R, R, r + 1, 0, TAU); }
    dx.save(); dx.globalAlpha = .35 + .65 * Math.abs(Math.sin(req.t * 3)); dx.lineJoin = 'round'; dx.lineWidth = 7; dx.strokeStyle = '#26233a'; dx.stroke(); dx.lineWidth = 4; dx.strokeStyle = req.col; dx.stroke(); dx.restore();
  }
  dx.lineWidth = 5; dx.lineCap = 'round'; dx.strokeStyle = pr >= 1 ? '#fff' : '#ffd21a';
  if (pr > 0) { dx.beginPath(); dx.arc(R, R, r - 1, -Math.PI / 2, -Math.PI / 2 + TAU * pr); dx.stroke(); }
  dx.fillStyle = '#fff'; dx.textAlign = 'center'; dx.textBaseline = 'middle';
  dx.font = '900 ' + Math.round(R * .135) + 'px ' + FONT;
  dx.fillText(mixOn ? 'やめる' : cur === 24 ? '点灯' : '消灯', R, R - (mixOn ? 0 : R * .05));
  if (!mixOn) { if (found.has(24)) tickAt(dx, R, R + R * .13); else yetAt(dx, R, R + R * .13, '#a5a3cc'); }
}
function dialAt(e, first) {
  const b = dc.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y) / (b.width / 2);
  if (first && r > 1.12) return;
  let i;
  if (r < R_IN) { if (!first) return; i = 24; } // 消灯は、なぞり途中では反応させない
  else {
    // なぞっている間、色のさかい目では、いまの色を少しねばらせる（指のわずかなふるえで、2色がばたばた入れかわらないように）
    const now = mixOn ? mixB : cur;
    if (!first && !auto && now >= 0 && now < 24 && (mixOn || mixB < 0) && Math.abs(normRot(Math.atan2(y, x) + Math.PI / 2 - (now % 12) * TAU / 12)) < TAU / 24 + .05 && (now < 12 ? r > R_MID - .035 : r < R_MID + .035)) return;
    const a = Math.atan2(y, x) + Math.PI / 2 + TAU / 24; i =Math.floor(((a % TAU) + TAU) % TAU / (TAU / 12)) % 12; if (r < R_MID) i += 12; }
  const wasAuto = auto;
  if (auto) setAuto(false);
  if (mixOn) {
    if (i === 24) setMixMode(false);
    else if (first && i === cur) toastNow('そこは土台の色。ほかの色を混ぜる');
    else if (first && i === mixB) swapMix();
    else setMix(i, 'dial');
    return;
  }
  if (first && i === 24 && cur === 24 && !wasAuto) { setRule(lastOn, 'dial'); toastNow(pick(['点灯。影が、あわてて帰ってきた', '点灯。影は、何も言わない', '点灯。全員、影とおなじ場所にいた'])); return; }
  // 第27条の公布中（mixB が残っている）は、どの色をなぞっても、ふつうの信号にもどす
  if (first && i === cur && mixB < 0 && !wasAuto) { setBlink(!blinking); return; }
  setRule(i, 'dial', mixB >= 0);
}
let dialId = -1, dialT = 0; // いまなぞっている指。2本めの指は数えない（2つの色が、交互に切りかわりつづけるのを防ぐ）
dc.addEventListener('pointerdown', e => {
  e.preventDefault(); sndInit(); if (dragging && e.pointerId !== dialId && performance.now() - dialT < 1500) return; // 前の指が1.5秒動いていなければ、新しい指に交代する
  dragging = true; dialId = e.pointerId; dialT = performance.now();
  try { dc.setPointerCapture(e.pointerId); } catch (_) {}
  $('hint').classList.remove('on');
  dialAt(e, true);
});
dc.addEventListener('pointermove', e => { if (dragging && e.pointerId === dialId) { dialT = performance.now(); dialAt(e, false); } });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => window.addEventListener(n, e => { if (e.pointerId === dialId) { dragging = false; dialId = -1; } })); // 輪の外で指をはなした時も、かならず終わる

// ---------- ランプと自動 ----------
function lampUI() {
  document.querySelectorAll('.lamp').forEach((b, i) => { b.style.background = RULES[slots[i]].col; b.classList.toggle('lit', auto ? i === autoI : slots[i] === cur && mixB < 0); });
  $('auto').classList.toggle('on', auto); $('auto').textContent = auto ? '止める' : mixOn ? 'おまかせ' : '自動';
  $('mix').classList.toggle('on', mixOn); $('mix').textContent = mixOn ? 'やめる' : '混ぜる';
  softUI();
}
$('mix').addEventListener('click', () => { sndInit(); setMixMode(!mixOn); });
function setAuto(v) {
  if (v) { mixOn = false; if (blinking) setBlink(false); } // 点滅中に押すと、1つめのランプが同じ色の時だけ、点滅が残っていた
  auto = v; autoT = 0; SND.len = v ? 32 : 0; if (!v) dropToast(TS_AUTO, 'ランプを長押しすると、好きな色を登録できる');
  if (v) { SND.step = 0; autoI = 0; setRule(slots[0], 'auto', mixB >= 0); plate(); }
  lampUI();
}
const allShut = () => $('book').hidden && $('cert').hidden && $('photo').hidden && $('maker').hidden;
const isOpen = () => !EX.on && allShut(); // 町をさわって遊べる状態か（試験中は、条文の施行や投書を進めない）
function autoNext() { autoT = 0; autoI = (autoI + 1) % 3; setRule(slots[autoI], 'auto'); lampUI(); }
SND.onBar = () => { if (auto && isOpen()) autoNext(); }; // 曲のフレーズが終わるたびに、次の色へ
// 短く押す＝そのランプの色に切りかえる ／ 長押し＝今の色を登録する
function useLamp(i) {
  $('hint').classList.remove('on');
  if (auto) { autoI = i; autoT = 0; SND.step = 0; setRule(slots[i], 'auto'); lampUI(); return; }
  if (mixOn) { if (slots[i] === cur || slots[i] > 23) toastNow('この色は、混ぜられない'); else setMix(slots[i], 'dial'); return; }
  if (slots[i] !== cur || mixB >= 0) {
    setRule(slots[i], 'dial', true);
    if (!lampTold) { lampTold = true; toast('ランプは、長押しすると今の色を登録できる'); save(); } // はじめてランプを押した時に、1回だけ
  }
  else if (cur === 24) { sfx('ui'); toastNow('もう消えています。これ以上は、消せません'); }
  else setBlink(!blinking); // 輪と同じ：光っている色をもう一度押すと、点滅する
}
function setLamp(i) {
  if (slots[i] === cur) { toastNow('もう' + RULES[cur].name + 'が入っています'); return; }
  slots[i] = cur; lampTold = true; sfx('set'); lampUI(); save(); toastNow((i + 1) + '番目のランプに' + RULES[cur].name + 'を登録した');
  if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
}
document.querySelectorAll('.lamp').forEach((b, i) => {
  let tm = 0, long = false;
  const stop = () => { clearTimeout(tm); b.classList.remove('hold'); };
  b.addEventListener('pointerdown', () => {
    stop(); long = false; b.classList.add('hold');
    tm = setTimeout(() => { stop(); long = true; setLamp(i); }, 550);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
  b.addEventListener('click', e => { stop(); sndInit(); if (long && e.detail) { long = false; return; } useLamp(i); });
});
// おまかせ：まだ混ぜていない2色をくじ引き。たまに条例の組みあわせも出る
function randomMix() {
  let a, b, n = 0; const rest = SPECIAL.filter((s, i) => !spf.has(i));
  if (rest.length && Math.random() < .12) { const s = pick(rest); a = s.a; b = s.b; }
  else do { a = Math.random() * 24 | 0; b = (a + 1 + (Math.random() * 23 | 0)) % 24; } while (++n < 60 && mixes.has(a * 24 + b));
  cur = a; mixB = -1; setMix(b, 'dial'); $('hint').classList.remove('on');
}
$('auto').addEventListener('click', () => { sndInit(); if (mixOn) { randomMix(); return; } sfx('ui'); setAuto(!auto); if (auto) toastNow(TS_AUTO); });

// ---------- ボタン ----------
$('bsnd').addEventListener('click', () => { sndMute(!SND.on); sndUI(); save(); });
function sndUI() { $('bsnd').classList.toggle('mute', !SND.on); $('bsnd').setAttribute('aria-label', SND.on ? '音を消す' : '音を出す'); }
$('bstage').addEventListener('click', () => {
  $('bstage').classList.remove('new');
  const open = STAGES.filter(s => found.size >= s.need).length;
  if (open < 2) { toastNow('あと' + (STAGES[1].need - found.size) + '条で「' + STAGES[1].name + '」へ引っ越せます'); sfx('ui'); return; }
  moveTown((stage + 1) % open);
  let msg = STAGES[stage].name + 'に、全員で引っ越した';
  if (stage === 0 && open < STAGES.length) msg += '（次の町まであと' + (STAGES[open].need - found.size) + '条）';
  toastNow(msg);
  const rest = LOCAL.filter((l, i) => l.st === stage && !locF.has(i)).length;
  if (!stage) { if (rest) toast('この町は、太陽をタップすると夕方になる'); }
  else if (rest) toast('★の色で、この町だけの条例になる（あと' + rest + 'こ）');
  wishDo('town'); save();
});
function moveTown(n) {
  if (blinking) setBlink(false);
  dropLike(/^(この町は、|★の色)/); // 前の町の案内は、引っこめる
  PTR.t = 0; // 前の町の雲や太陽を指ししめしたまま、残らないようにする
  clearLine(true); WL.d = null; stage = n; dusk = false; SUN.sayT = 0; fadeBG(); peek = null; sndTown(stage); townCars();
  for (const p of P) if (p.roofT > 0) hopOff(p, 0, .5);
  if (req && stage && (req.w.k === 'rain' || req.w.k === 'dusk')) { const p = req.p; req = null; reqT = 8; say(p, 'この町では、かなわない…', 2.2); } // 雲や太陽への投書は、きまり町でしかかなえられないので、取りさげる
  drawBG(stage); $('stname').textContent = STAGES[stage].name; ringT = 0; sfx('move'); PT.length = 0;
  dialDirty = true; dwell = 0; pickLocal(); SND.m = nowRule().mus; for (const p of P) { p.gt = 0; p.slp = p.sl2 = false; } plate();
}
let bookSeen = false; // はじめて開いたときは「手引き」から（はじめの5つが済んだ人には、条文から）
const newbie = () => [0, 1, 2, 3, 4].some(i => !doneF.has(i));
$('bbook').addEventListener('click', () => { sfx('ui'); const b = $('bbook').classList; if ((!bookSeen && newbie()) || b.contains('new')) bookTab = 'todo'; b.remove('new'); bookSeen = true; openBook(); });
$('bmake').addEventListener('click', () => { sndInit(); $('bmake').classList.remove('new'); openMaker(); });
$('bclose').addEventListener('click', () => { $('book').hidden = true; sfx('ui'); });
$('book').addEventListener('click', e => { if (e.target === $('book')) $('book').hidden = true; });
$('cclose').addEventListener('click', () => { $('cert').hidden = true; sfx('ui'); });
$('cert').addEventListener('click', e => { if (e.target === $('cert')) $('cert').hidden = true; }); // ほかの画面と同じく、外がわのタップでもとじる

// ---------- 記念写真（いまの町＋条文の看板を1枚の絵にする） ----------
function wrapText(c, txt, w) {
  const cut = m => {
    const out = [''];
    for (const ch of txt) {
      const l = out[out.length - 1];
      if (l && c.measureText(l + ch).width > m && !'、。」'.includes(ch)) out.push(ch); else out[out.length - 1] = l + ch;
    }
    return out;
  };
  // 最後の行が「と。」のように短く残るときは、行の数をふやさない範囲で幅をつめて、そろえる
  let o = cut(w);
  for (let k = .95; k > .55 && o.length > 1 && o[o.length - 1].length < 6; k -= .05) { const q = cut(w * k); if (q.length > o.length) break; o = q; }
  return o;
}
function snapPhoto() {
  sfx('snap'); const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  try {
    const top = 92, sh = Math.max(60, L.bot - top), sw = Math.min(W, Math.max(sh * 1.75, L.rx * 2.4)), sx = clamp(L.cx - sw / 2, 0, W - sw);
    const im = document.createElement('canvas'); im.width = Math.max(1, sw * DPR | 0); im.height = Math.max(1, sh * DPR | 0);
    im.getContext('2d').drawImage(cv, sx * DPR, top * DPR, sw * DPR, sh * DPR, 0, 0, im.width, im.height);
    const o = document.createElement('canvas'), c = o.getContext('2d'), w = 900, bh = 218, ph = Math.round(w * sh / sw), r = nowRule();
    o.width = w; o.height = bh + ph + 64;
    c.fillStyle = '#fffdf5'; c.fillRect(0, 0, o.width, o.height);
    c.drawImage(im, 0, bh, w, ph);
    c.fillStyle = '#26233a'; c.fillRect(0, bh - 6, w, 6); c.fillRect(0, bh + ph, w, 64);
    ball(c, '#26233a', 104, 106, 68); ball(c, mixR ? mixR.c1 : r.col, 104, 106, 60);
    if (mixR) { c.fillStyle = mixR.c2; c.beginPath(); c.arc(104, 106, 60, -Math.PI / 2, Math.PI / 2); c.fill(); }
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = '#6d6884'; c.font = '700 24px ' + FONT; c.fillText($('pno').textContent, 200, 36);
    c.fillStyle = '#26233a'; c.font = '900 46px ' + FONT; c.fillText($('pname').textContent, 200, 80, 670);
    c.font = '700 ' + (myL ? 25 : 31) + 'px ' + FONT; wrapText(c, $('plaw').textContent, 660).slice(0, myL ? 3 : 2).forEach((l, i) => c.fillText(l, 200, myL ? 126 + i * 33 : 134 + i * 42));
    c.fillStyle = '#fff'; c.font = '900 30px ' + FONT; c.fillText('守りすぎる交差点', 28, bh + ph + 33);
    c.textAlign = 'right'; c.font = '700 24px ' + FONT; c.fillText((dusk ? '夕方の' : '') + STAGES[stage].name + (lineOn() ? '「' + LINES[WL.kind].n + '」' : '') + 'にて', w - 28, bh + ph + 33, 560);
    const url = o.toDataURL('image/png');
    LOG.no++; shot = { img: im, url, name: mixR || locR ? r.name : cur === 24 ? '消灯' : SHORT[cur], law: r.law, news: false, mine: !!myL };
    showShot(url); $('photo').hidden = false;
  } catch (e) { toast('撮れなかった。もう一度どうぞ'); }
}
let shot = null; // いま見ている写真。新聞にもできる
function showShot(url) { camView(false); $('pimg').src = url; $('psave').href = url; $('psave').download = shot.exam ? 'yubi_menkyo.png' : shot.card ? 'tsuuchihyou.png' : shot.news ? 'shinbun.png' : 'kousaten.png'; $('pnews').textContent = shot.exam ? (shot.up ? '合格。つぎは「' + EX_LV[EX.lv] + '」を受ける' : 'もう一度、試験を受ける') : shot.card ? 'べつの住人にも、ひとことをもらう' : shot.news ? '写真にもどす' : '新聞にする'; }
$('mail').addEventListener('click', () => { sndInit(); openCard(); });
$('pnews').addEventListener('click', () => {
  if (!shot) return;
  if (shot.exam) { startExam(); return; }
  if (shot.mov) { camStart(); return; }
  if (shot.card) { openCard(); return; }
  try { shot.news = !shot.news; sfx(shot.news ? 'stamp' : 'ui'); showShot(shot.news ? makeNews(shot) : shot.url); } catch (e) { shot.news = false; showShot(shot.url); toast('印刷機が止まった。もう一度どうぞ'); }
});
// 合図をかけて、全員がポーズをとってから撮る
$('bsnap').addEventListener('click', () => {
  sndInit(); if (cheese > 0) return;
  if (CAM.on) { toast('いまは、監視カメラが見ています'); return; }
  cheese = .75; sfx('set'); conv = null; coHide(); CO.gap = 3; PTR.t = 0; WL.hint = 0; // 案内の絵が、写真に写らないようにする
  const near = P.filter(p => Math.abs(p.x) < .9 && p.bug <= 0);
  if (near.length) say(pick(near), frozen() ? '（赤なので、このまま）' : pick(['はい、チーズ', 'はい、信号', '目をあけて！', '全員、こっち！']), 2);
  wishDo('snap');
});
$('pclose').addEventListener('click', () => { $('photo').hidden = true; sfx('ui'); });
$('photo').addEventListener('click', e => { if (e.target === $('photo')) $('photo').hidden = true; });

let bookTab = 'law';
document.querySelectorAll('#btabs button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.t === 'card') { $('book').hidden = true; openCard(); return; }
  if (b.dataset.t === 'make') { openMaker(); return; }
  bookTab = b.dataset.t; sfx('ui'); openBook();
}));
// 住人・通行者のページ
function bookPeople(l, sec) {
  const row = (ok, fn, w, h, name, txt, tap) => {
    const b = document.createElement('button'), k = document.createElement('canvas'), d = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p');
    b.className = 'ent' + (ok ? '' : ' no'); t.textContent = ok ? name : '？？？'; p.textContent = txt; figIcon(k, fn, w, h); d.append(t, p); b.append(k, d);
    if (ok) b.addEventListener('click', tap); l.append(b);
  };
  if (bookTab === 'who') {
    const n = TYPE_NAMES.filter((_, i) => P.some(p => p.type === i)).length;
    sec('住人 ' + n + '/' + TYPE_NAMES.length, '条文がふえると、引っ越してくる。タップすると呼びかける。かなえた投書は' + wishF.size + '/' + WISH.length + '種。' +(towerBest > 1 ? '肩車の最高記録は' + towerBest + '段。' : ''));
    TYPE_NAMES.forEach((nm, i) => {
      const who = P.filter(p => p.type === i), q = Object.assign({}, T0, { type: i, skin: 0, tint: 1, seed: .3, ph: 0, blink: 1, look: 0, face: 'happy', arm: who.length ? 2.4 : .15 });
      row(who.length > 0, c => drawFigure(c, q), 40, -FIG[i].hd + 6, nm + (who.length > 1 ? '（' + who.length + '人）' : ''), who.length ? TYPE_INFO[i].d : 'まだ引っ越してきていない。',
        () => { $('book').hidden = true; sfx('meet', i % 8); who.forEach(p => { say(p, pick(TYPE_INFO[i].w), 2.6); const s = scr(p); burst('star', s.x, s.y - 30 * L.s, 5, '#ffd640'); }); });
    });
  } else {
    sec('とくべつ通行者 ' + visF.size + '/' + VIS.length, 'ときどき交差点を通る。タップしてあいさつすると、ここに載る。');
    VIS.forEach((v, i) => row(visF.has(i), c => v.b(c, 0), v.w * 2 + 6, v.h, v.n, visF.has(i) ? v.d : 'まだ、あいさつしていない。', () => { $('book').hidden = true; sfx('meet', i); visGo(); if (!vis) { visT = 0; updVis(0, i); } else toast('いま、' + VIS[vis.i].n + 'が通っています'); }));
  }
}
function openBook() {
  const l = $('blist'); l.textContent = '';
  document.querySelectorAll('#btabs button').forEach(b => b.classList.toggle('on', b.dataset.t === bookTab));
  document.querySelector('#btabs button').classList.toggle('tip', newbie()); // はじめの5つが済むまで、「手引き」を黄色く目立たせる
  $('book').hidden = false; l.scrollTop = 0;
  const sec = (t, s) => { const d = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'); d.className = 'bsec'; b.textContent = t; p.textContent = s; d.append(b, p); l.append(d); };
  if (bookTab === 'todo') { todoBook(l, sec); return; }
  if (bookTab === 'who' || bookTab === 'vis') { bookPeople(l, sec); return; }
  if (bookTab === 'mix') sec('混色条例 ' + spf.size + '/' + SPECIAL.length, '「混ぜる」で特別な2色をそろえると成立。これまでに混ぜたのは' + mixes.size + '通り（全' + N_MIX + '通り）。');
  if (bookTab === 'mix') SPECIAL.forEach((r, i) => {
    const ok = spf.has(i), b = document.createElement('button'), c = document.createElement('i'), d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p');
    b.className = 'ent' + (ok ? '' : ' no');
    c.style.background = 'linear-gradient(90deg,' + RULES[r.a].col + ' 50%,' + (ok ? RULES[r.b].col : '#fffdf5') + ' 50%)';
    h.textContent = ok ? r.name : SHORT[r.a] + '×？？？'; p.textContent = ok ? SHORT[r.a] + '×' + SHORT[r.b] + '。' + r.law : '相手の色は、まだ見つかっていない。';
    d.append(h, p); b.append(c, d);
    // 見つけた条例は再現、まだのものは土台の色を用意する
    b.addEventListener('click', () => { $('book').hidden = true; if (auto) setAuto(false); mixOn = false; setRule(r.a, 'book', true); setMixMode(true); if (ok) setMix(r.b, 'book'); });
    l.append(b);
  });
  if (bookTab === 'mix') {
    sec('町条例 ' + locF.size + '/' + LOCAL.length, '輪に★がある色を光らせつづけると、その町だけの条例になる。');
    LOCAL.forEach((r, i) => {
      const ok = locF.has(i), go = found.size >= STAGES[r.st].need, b = document.createElement('button'), c = document.createElement('i'), d = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p'), sm = document.createElement('small');
      b.className = 'ent' + (ok ? '' : ' no'); if (ok) c.style.background = r.col;
      sm.textContent = r.st ? STAGES[r.st].name : 'きまり町の夕方'; h.append(sm, ok ? r.name : '？？？'); p.textContent = ok ? r.law : go ? (r.st ? 'この町の、' : '太陽をタップした後の、') + SHORT[r.c] + 'があやしい。' : 'まだ引っ越せない町の条例。';
      d.append(h, p); b.append(c, d);
      if (ok && go) b.addEventListener('click', () => { $('book').hidden = true; if (auto) setAuto(false); mixOn = false; if (stage !== r.st) moveTown(r.st); if (!r.st) setDusk(true); setRule(r.c, 'book', true); save(); });
      l.append(b);
    });
    lineBook(l, sec); orderBook(l, sec);
    // 長いページなので、上に見出しを固定して、すぐ飛べるようにする
    const j = document.createElement('div'), heads = [...l.querySelectorAll('.bsec')]; j.className = 'jump';
    [['混色', spf.size, SPECIAL.length], ['町', locF.size, LOCAL.length], ['白線', lineF.size, LINES.length], ['号令', ordF.size, ORDERS.length]].forEach((q, i) => {
      const b = document.createElement('button'), s = document.createElement('small'); s.textContent = q[1] + '/' + q[2]; b.append(q[0], s);
      b.addEventListener('click', () => { sfx('ui'); l.scrollTop = heads[i].offsetTop - l.offsetTop - j.offsetHeight; }); j.append(b);
    });
    l.prepend(j);
  }
  if (bookTab !== 'law') return;
  sec('交通法規 ' + found.size + '/' + N_RULE, 'タップすると、その色で光らせる。');
  const mr = document.createElement('div'); mr.className = 'mkrow';
  [['第27条をつくる', openMaker], ['指の試験を受ける', startExam]].forEach(q => { const mk = document.createElement('button'); mk.className = 'mkbtn'; mk.textContent = q[0]; mk.addEventListener('click', () => q[1]()); mr.append(mk); }); l.append(mr);
  RULES.forEach((r, i) => {
    const ok = found.has(i), b = document.createElement('button'), c = document.createElement('i'), d = document.createElement('div');
    b.className = 'ent' + (ok ? '' : ' no');
    if (ok) c.style.background = r.col;
    const h = document.createElement('b'), sm = document.createElement('small'), p = document.createElement('p'), em = document.createElement('em');
    sm.textContent = '第' + (i + 1) + '条'; h.append(sm, ok ? r.name : '？？？');
    p.textContent = ok ? r.law : i === BUG ? '信号を守らない者が、まだ見つかっていない。' : i === 24 ? 'まんなかが怪しい。' : (i < 12 ? '外側' : '内側') + 'の輪の、まだ光らせていない色。';
    d.append(h, p);
    if (ok) { em.textContent = '補足：' + r.com; d.append(em); }
    b.append(c, d);
    if (ok) b.addEventListener('click', () => { $('book').hidden = true; if (i !== BUG) { if (auto) setAuto(false); mixOn = false; setRule(i, 'book', true); plate(); lampUI(); } }); // いまと同じ色でも、点滅や号令をやめて、その条文に従わせる
    l.append(b);
  });
}

// ---------- 町をさわる ----------
let grab = null; // つまんでいる住人
function bugTap(best) {
  if (best.bug > 0) { say(best, 'ムシムシ', 1); sfx('poke'); return; }
  if (best.ride || best.on || best.roofT > 0) hopOff(best, 0, best.roofT > 0 ? .5 : .3);
  best.bug = 7; LOG.bug++; say(best, 'ムシします', 1.6); sfx('bug'); const s = scr(best); burst('smoke', s.x, s.y - 18, 7, '#fff'); discover(BUG); wishDo('bug', best);
}
cv.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id) return;
  const q = grab, p = q.p, x = e.clientX, y = e.clientY;
  if (!q.moved) {
    if (Math.hypot(x - q.x0, y - q.y0) < 9) return;
    if (!lifted) { lifted = firstDrop = true; guide = null; save(); }
    q.moved = true; p.held = true; p.ride = null; p.on = null; p.roofT = 0; p.cd = 0; p.jn = 0; LOG.lift++; p.uv = 0; p.bn = 0; p.ox = p.oy = 0; sfx('lift');
    say(p, pick(['わっ', '浮いた！', '信号、守ってます！', 'どこへ？', '離さないで']), 1.3); wishDo('lift', p);
    if (frozen() && !pointing() && Math.random() < .6) { // 赤で止まっている人は、動かずに見ている
      const o = P.filter(r => r !== p && r.sayT <= 0 && !r.hello && !r.inn && r.bug <= 0 && !(req && req.p === r) && seen(r) && !hidWho(r)); if (o.length) say(pick(o), pick(['（目だけで、追う）', '（見ていません）', '（動いたら、負け）', '（首は、動かせない）']), 1.8);
    }
  }
  const t = performance.now(), dt = Math.max(8, t - q.t) / 1000;
  q.vx += ((x - q.x) / dt - q.vx) * .4; q.vy += ((y - q.y) / dt - q.vy) * .4; q.x = x; q.y = y; q.t = t;
  p.tvx = clamp(q.vx / L.rx, -4, 4);
  const foot = y + 26 * L.s; // 指の少し下が足もと
  p.x = clamp((x - L.cx) / L.rx, -L.xl, L.xl); p.y = clamp((foot + 34 * L.s - L.cy) / L.ry, -.98, 1);
  p.up = Math.max(4, (toY(p.y) - foot) / L.s);
});
function drop(e) {
  if (!grab || e.pointerId !== grab.id) return;
  const q = grab, p = q.p; grab = null;
  if (!q.moved) { if (e.type === 'pointerup') bugTap(p); return; }
  if (firstDrop) { firstDrop = false; toast('車や屋根、だれかの頭の上にも乗せられる'); }
  const idle = performance.now() - q.t > 90;
  p.held = false; p.uv = idle ? 1 : clamp(-q.vy / L.s * .55, -200, 430); p.tvx = idle ? 0 : clamp(q.vx / L.rx * .5, -1.8, 1.8); p.tvy = 0; p.up = Math.max(1, p.up);
  if (e.type === 'pointerup' && landOn(p, e.clientX, e.clientY)) return;
  if (frozen()) say(p, '（浮いたまま、止まる）', 1.8);
}
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => cv.addEventListener(n, drop));
// 指やマウスの下にいる住人。体の形に合わせて、たて長にさがす（すき間から白線を引けるように、横は少しせまめ）
function personAt(x, y) {
  let best = null, bd = 28 * Math.max(1, L.s);
  for (const p of P) { const s = scr(p), d = Math.hypot((s.x - x) * 1.25, (s.y - 22 * L.s * p.sc - y) * .85); if (d < bd) { bd = d; best = p; } }
  return best;
}
// PCでは、つまめる物・押せる物の上で、マウスカーソルの形を変える（どこをさわれるか、分かるように）
function cursorAt(x, y) {
  if (!started || !isOpen()) return '';
  if (personAt(x, y)) return 'grab';
  if (posts().some((o, i) => { const s = postS(o), v = toY(o[1]) - y; return Math.abs(toX(o[0]) - x) < 19 * s && v > (i > 1 ? 15 : 49) * s && v < 91 * s; })) return 'pointer';
  if (CARS.some(k => Math.abs(toX(k.x) - x) < 48 * L.s && Math.abs(toY(k.y) - k.z * L.s - 22 * L.s - y) < 34 * L.s)) return 'pointer';
  if (vis && Math.abs(toX(vis.x) - x) < VIS[vis.i].w * L.s && y < toY(vis.y) && y > toY(vis.y) - VIS[vis.i].h * L.s) return 'pointer';
  if (Math.abs(x - toX(ST.x)) < 25 * L.s && y < toY(ST.y) && y > toY(ST.y) - stTop() * L.s) return 'pointer';
  if (y >= L.bot) { if (parkAt()) for (let i = 0; i < N_RULE; i++) { const f = flowerAt(i); if (Math.hypot(f.x - x, f.y - 12 - y) < 22) return 'pointer'; } return ''; }
  if (y > L.hz + 4) return 'crosshair'; // 道には、白線を引ける
  if (SHOPS.some(s => x > s.x && x < s.x + s.w && y > s.top - 26 && y < L.hz)) return 'pointer';
  if (stage === 0) { const s = sunAt(); if (Math.hypot(x - s.x, y - s.y) < s.r + 9) return 'pointer'; }
  if ((stage === 0 || stage === 3) && clouds.some(k => Math.abs(x - k.x * W) < 34 * k.s && Math.abs(y - cloudY(k)) < 22)) return 'pointer';
  return '';
}
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const s = grab ? 'grabbing' : WL.d ? 'crosshair' : cursorAt(e.clientX, e.clientY);
  if (cv.style.cursor !== s) cv.style.cursor = s;
});
cv.addEventListener('pointerdown', e => {
  if (!started || grab) return;
  e.preventDefault(); sndInit();
  if (tapButton(e.clientX, e.clientY)) return;
  const x = e.clientX, y = e.clientY, best = personAt(x, y);
  if (best) {
    grab = { p: best, id: e.pointerId, x0: x, y0: y, x, y, vx: 0, vy: 0, t: performance.now(), moved: false };
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    return;
  }
  if (tapVis(x, y) || tapFlower(x, y)) return;
  for (const k of CARS) if (Math.abs(toX(k.x) - x) < 48 * L.s && Math.abs(toY(k.y) - k.z * L.s - 22 * L.s - y) < 34 * L.s) {
    k.hop = 1; sfx('honk'); LOG.honk++; k.sayT = 1.6;
    k.say = frozen() ? '赤なので、行けません' : pick((VEH[k.kind].say || ['プップー', '車も守ってます', '乗ります？']).concat(k.run ? [] : ['では、お先に']));
    if (!k.run) k.run = 1;
    wishDo('honk'); return;
  }
  if (tapPost(x, y) || tapStatue(x, y) || tapCloud(x, y) || tapSun(x, y) || tapShop(x, y) || tapStar(x, y)) return;
  sfx('poke'); burst('star', x, y, 4, nowRule().col); lineStart(e); // そのままなぞると、白線になる
});

// ---------- キーボード ----------
window.addEventListener('keydown', e => {
  if (!started) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } return; }
  if (e.key === 'Escape') { if (EX.on && allShut()) { endExam(true); return; } $('book').hidden = true; $('cert').hidden = true; $('photo').hidden = true; $('maker').hidden = true; return; }
  if (!isOpen() || e.ctrlKey || e.metaKey || e.altKey) return; // ブラウザのショートカット（タブの切りかえなど）には、反応しない
  if (e.repeat && /^[123bm]$/i.test(e.key)) return; // 押しっぱなしで、点滅や「混ぜる」が何度も入れかわらないようにする
  if (e.key === '1' || e.key === '2' || e.key === '3') { sndInit(); useLamp(+e.key - 1); return; }
  if (e.key === 'b' || e.key === 'B') { sndInit(); pushButton(2); return; }
  if (e.key === 'm' || e.key === 'M') { sndInit(); setMixMode(!mixOn); return; }
  let i = null; const now = mixB >= 0 ? mixB : cur, b = now === 24 ? 0 : now, ring = b >= 12 ? 12 : 0;
  if (e.key === 'ArrowRight') i = ring + (b - ring + 1) % 12;
  else if (e.key === 'ArrowLeft') i = ring + (b - ring + 11) % 12;
  else if (e.key === 'ArrowUp') i = b % 12;
  else if (e.key === 'ArrowDown') i = now >= 12 ? (mixOn ? b : 24) : b + 12;
  if (i === null) return;
  e.preventDefault(); sndInit(); if (auto) setAuto(false);
  if (mixOn) { if (i === cur) i = ring + (i + (e.key === 'ArrowLeft' ? 11 : 1)) % 12; setMix(i, 'key'); } else setRule(i, 'key', mixB >= 0); $('hint').classList.remove('on');
});

// ---------- はじまり ----------
// タイトルの3つのランプ。うしろの町が色を変えるたび、その色が左から入ってくる
const TL = [4, 13, 23], tlDots = document.querySelectorAll('.tl i');
function titleDots(n) { TL.unshift(n); TL.pop(); tlDots.forEach((d, i) => { d.style.background = RULES[TL[i]].col; }); }
function start() {
  if (started) return;
  sndInit(); started = true;
  $('title').classList.add('out');
  setTimeout(() => { $('title').hidden = true; }, 350);
  setRule(4, 'start', true);
  sfx('move');
  if (found.size < 3) $('hint').classList.add('on');
}
$('title').addEventListener('click', start);
['pointerup', 'touchend', 'click'].forEach(n => document.addEventListener(n, () => { if (started && SND.ac && SND.ac.state !== 'running' && !document.hidden) sndInit(); }, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!SND.ac) return;
  try { const r = document.hidden ? SND.ac.suspend() : SND.ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
});
document.addEventListener('contextmenu', e => { if (e.target !== $('pimg')) e.preventDefault(); }); // 写真だけは長押し保存できる
document.addEventListener('gesturestart', e => e.preventDefault());

// ---------- 画面サイズ ----------
let dprMax = 2, slowN = 0, sized = false; // sized：本当の画面の大きさが、もう分かっているか
// アプリの中のブラウザなどでは、開いた直後や裏にいる間、画面の大きさが0と返ることがある。0のまま計算すると町が動かなくなるので、
// はじめは仮の大きさで始めて、分かったらやり直す（frame）。遊んでいる途中の0は、無視する
const sizeOk = () => window.innerWidth > 0 && window.innerHeight > 0;
function resize() {
  const ok = sizeOk(); if (!ok && W) return;
  sized = ok; W = Math.max(240, ok ? window.innerWidth : 390); H = Math.max(240, ok ? window.innerHeight : 780); DPR = Math.min(dprMax, window.devicePixelRatio || 1);
  $('app').style.setProperty('--h', H + 'px');
  D = Math.round(clamp(Math.min(250, W - 142, H * .4), 140, 250));
  $('app').style.setProperty('--d', D + 'px');
  cv.width = W * DPR; cv.height = H * DPR; shC.width = W; shC.height = H;
  dc.width = dc.height = D * DPR;
  // pan：操作盤の上のはし ／ bot：町の下のはし。PCの広い画面では、町を操作盤の左右まで下へ広げ、住人も大きくする
  const pan = H - $('panel').offsetHeight, top0 = 90, big = W >= 1000 && H >= 600, bot = pan + (big ? Math.round(H * .075) : 0);
  L.pan = pan; L.bot = bot; L.deep = big; L.hz = top0 + Math.max(28, (pan - top0) * (W >= 1000 ? .25 : .29));
  const gh = Math.max(80, bot - L.hz);
  // PCの広い画面では、交差点を横に広げて、住人が歩く場所をふやす
  L.cx = W / 2; L.cy = L.hz + gh * .53; L.ry = gh * .42; L.rx = Math.max(Math.min(W * .44, 310), Math.min(W * .3, 420));
  L.s = clamp(Math.min(L.rx / 172, L.ry / 92), .6, big ? clamp(W / 753, 1.5, 1.7) : 1.5);
  // 手前の信号機と、待っている車の位置。車が信号機の外がわに収まる広さがあるときだけ、離して置く
  const wide = Math.min(1.42 * L.rx, W / 2 - 52 * L.s - 2) - 48 * L.s > 1.12 * L.rx + 15 * L.s + 4;
  L.px = wide ? 1.12 : Math.min((W / 2 - 4 - 15 * L.s) / L.rx, 1.36); L.car = wide ? 1.42 : .97;
  L.xl = Math.max(1.06, W / 2 / L.rx - .1); // 住人をつまんで動かせる、横のはし
  L.wx = wide ? 1.26 : 1; // 住人が歩いていく、横のはし（広い画面では、歩道の外がわまで使う）
  L.yd = Math.min(.82, (pan - 10 - L.cy) / L.ry); // 操作盤のすぐ奥（yMax で使う）
  L.wide = wide; placeST();
  if (WL.on) { // 白線の長さは画面の大きさで変わるので、はかりなおす（住人の間かくが、くずれないように）
    const m = [0]; for (let i = 1; i < WL.pts.length; i++) m.push(m[i - 1] + unitD(WL.pts[i], WL.pts[i - 1]));
    const n = m[m.length - 1]; if (n > 1) { WL.s *= n / WL.len; WL.cum = m; WL.len = n; }
  }
  for (const k of CARS) if (!k.run) k.x = carHome(k);
  $('app').style.setProperty('--pb', $('panel').offsetHeight + 'px');
  dialDirty = true; peek = null; fadeT = 0; drawBG(stage); fitPlate(); exSize();
  for (const p of P) if (p.roofT > 0) hopOff(p, 0, .5);
}
let rsT = 0;
window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(resize, 80); });

// ---------- 更新 ----------
function ambient(dt) {
  if (stage === 3 && Math.random() < dt * 5) puff('bubble', Math.random() * W, rnd(L.hz, L.bot), { s: rnd(2, 6), vy: rnd(-80, -45), life: 3 });
  const ev = nowRule().env, a = ev.ambs ? pick(ev.ambs) : ev.amb; if (!a) return;
  const x = Math.random() * W, bot = L.bot;
  const hit = r => Math.random() < dt * r;
  if (a === 'rain') { if (hit(26)) puff('dot', x, 92, { s: rnd(1.4, 2.4), vy: rnd(230, 300), vx: -14, life: 1.7, col: '#d8f4ff', rn: 1 }); }
  else if (a === 'petal' && hit(12)) puff('petal', x, 90, { s: rnd(3, 5.5), vx: rnd(-26, -6), vy: rnd(32, 60), vr: rnd(-3, 3), life: 5, col: pick(['#ffb7d8', '#ffd9ec', '#ff9cc8']) });
  else if (a === 'snow' && hit(18)) puff('dot', x, 90, { s: rnd(1.5, 3.4), vx: rnd(-14, 14), vy: rnd(40, 80), life: 4 });
  else if (a === 'bubble' && hit(12)) puff('bubble', x, bot, { s: rnd(2, 8), vy: rnd(-90, -50), life: 4 });
  else if (a === 'confetti' && hit(16)) puff('conf', x, 90, { s: rnd(5, 9), vx: rnd(-20, 20), vy: rnd(60, 110), vr: rnd(-8, 8), life: 3.2, col: pick(['#ff5b5b', '#ffd21a', '#58c98a', '#4fa8f0', '#e98af0']) });
  else if (a === 'paper' && hit(9)) puff('paper', Math.random() < .5 ? -10 : W + 10, rnd(L.hz, bot), { s: rnd(6, 10), vx: (Math.random() < .5 ? 1 : -1) * rnd(120, 240), vy: rnd(-70, 10), g: 40, vr: rnd(-7, 7), life: 2.4 });
  else if (a === 'smoke' && hit(7)) { const s = scr(pick(P)); puff('smoke', s.x, s.y - 50 * L.s, { s: rnd(6, 11), vy: -24, life: 1.8 }); }
  else if (a === 'quest' && hit(4)) { const s = scr(pick(P)); puff('txt', s.x, s.y - 50 * L.s, { txt: '？', s: rnd(14, 22), vy: -26, vx: rnd(-8, 8), life: 1.5, col: '#ffe26b' }); }
}

function update(dt) {
  const fast = blinking && cur ? 2 : 1, stop = frozen();
  blinkT += dt; clock += dt * fast;
  const b = sndBeat(); beat = b === null ? beat + dt * SND.m.bpm / 60 : b;
  if (peek && (peek.t += dt) > PEEK) peek = null;
  const ev = nowRule().env, ek = 1 - Math.exp(-dt * 5);
  for (const n in env) env[n] += (Math.max(ev[n] || 0, dusk && n === 'shade' ? .3 : 0) - env[n]) * ek; // 夕方は、影が長い
  flow += ((stop ? 0 : (cur === 23 ? 6 : 1) * fast) - flow) * (stop ? 1 : ek);
  for (const c of clouds) { c.x += dt * .012 * flow; if (c.x > 1.15) c.x = -.15; }
  for (const c of birds) { c.x += dt * .05 * flow * (cur === 9 ? -1 : 1); if (c.x > 1.1) c.x = -.1; if (c.x < -.1) c.x = 1.1; }
  ringT += dt; if (helloT > 0) helloT -= dt;
  if (!stop) autoCar(dt);
  CARS.forEach((k, i) => updCar(k, i, dt));
  beniUpd(dt); P.forEach((p, i) => updPerson(p, i, dt * (p.bug > 0 ? 1 : fast)));
  if (started) { updVis(dt); LOG.tr[cur] = (LOG.tr[cur] || 0) + dt; }
  if (!stop) ambient(dt); // 赤の間は粒が消えないので、新しく出さない（海の底の泡が、たまりつづけないように）
  rainFall(dt);
  if (!stop) stepParts(dt); // 赤は花びらも空中で止まる
  else for (let i = PT.length - 1; i >= 0; i--) { // 雨つぶ（rn）だけは、赤でも下まで落ちて消える（止まった住人のまわりに、点が残らないように）
    const q = PT[i]; if (!q.rn && q.k !== 'smoke' && q.k !== 'star') continue;
    if (q.rn) { q.x += q.vx * dt; q.y += q.vy * dt; }
    if ((q.life -= dt) <= 0) PT.splice(i, 1);
  }
  updToast(dt); updMore(dt, isOpen()); updLens(dt); updExam(dt); updLine(dt); updCam(dt); updOrder(dt); if (started) updInvite(dt, isOpen());
  if (seal && (seal.t += dt) > 1.1) seal = null;
  if (cheese > 0 && allShut() && (cheese -= dt) <= 0) { // 合図のすぐあとに法規集などを開いたら、とじてから撮る（写真が、上に重なって開かないように）
    cheese = 0; snapPhoto();
  }
  const shake = !calm && (OD.shake > 0 || (seal && seal.t > .13 && seal.t < .34)) ? 'scale(1.02) translate(' + rnd(-3, 3).toFixed(1) + 'px,' + rnd(-4, 4).toFixed(1) + 'px)' : '';
  if (cv.style.transform !== shake) cv.style.transform = shake;

  // かけあいの返事
  if (conv) {
    conv.t -= dt;
    if (conv.rule !== cur || (conv.law || null) !== myL || (mixB >= 0 && !myL) || stop) conv = null;
    else if (conv.t <= 0) { const p = conv.p, out = !p.ride && !p.on && !(p.roofT > 0) && (hidCar(p) || hidPost(p) || hidWho(p)); // 返事をする前に、何かのうしろへ隠れてしまった人は、だまっている
      if (p.bug <= 0 && !p.held && !out && !(conv.hail && (hotSay() || pointing()))) say(p, conv.txt, 2.3); conv = null; talkT = rnd(1.2, 2); }
  }
  updHalt(); talkT -= dt;
  if (talkT <= 0 && !conv && !pointing()) { // 案内が出ている間は、だれも話しはじめない
    talkT = cur === 2 || cur === 20 ? .6 : cur === 23 ? .75 : rnd(1, 1.7);
    // 同時に話すのは、スマホで2人・広い画面で3人まで（像や店の吹き出しも数に入れる）。話している人のすぐ近くの人は、待つ
    const talking = P.filter(p => p.sayT > 0);
    const free = P.filter(p => p.sayT <= 0 && !p.hello && p.bug <= 0 && !p.held && !(req && req.p === p) && Math.abs(p.x) < Math.max(1.05, L.wx + .02) && !hidCar(p) && !hidPost(p) && !hidWho(p) && !upWho(p) && !talking.some(q => Math.abs(q.x - p.x) * L.rx < 64 && Math.abs(scr(q).y - scr(p).y) < 34));
    // まだ施行していない色を照らしている間は、話すのは1人だけ（条文に目がいくように）
    const calmly = started && !found.has(cur) && mixB < 0;
    if (free.length && talking.length + hotSay() < (toastT > .25 || calmly ? 1 : talkCap())) chat(calmly ? [pick(free)] : free, stop);
  }
  if (!started) { attractT += dt; if (attractT > 2.4) { attractT = 0; let n; do { n = Math.random() * 24 | 0; } while (n === cur || n === 0); setRule(n); titleDots(n); if (Math.random() < .4) setMix((n + 5 + (Math.random() * 14 | 0)) % 24); } return; }
  const open = isOpen(), obey = open && !orderOn(); // 号令の間は、色に従っていないので、施行までの時間を進めない
  if (obey && mixB >= 0) { if (!mixes.has(cur * 24 + mixB)) { dwell += dt; if (dwell >= DWELL_MIX) discoverMix(); } }
  else if (obey && !found.has(cur)) { dwell += dt; if (dwell >= DWELL) discover(cur); }
  else if (obey && locR && !mixOn && !locF.has(LOCAL.indexOf(locR))) { dwell += dt; if (dwell >= DWELL) discoverLocal(); }
  else if (obey && !locR && !mixOn && !blinking && localAt(stage, cur) >= 0) { // ふつうの条文を施行したあと、そのまま照らしていると町条例に変わる
    dwell += dt; if (dwell >= DWELL + 2) { changed(); plate(); sfx('set'); }
  }
  // 施行ずみの色を光らせていると、看板に「補足」がかわるがわる出る
  if (open && found.has(cur) && mixB < 0 && !mixOn && !blinking && !auto) {
    noteT += dt; const on = noteT % 9 > 4.2;
    if (on !== noteOn) { noteOn = on; $('plaw').textContent = on ? '補足：' + nowRule().com : nowRule().law; fitPlate(); }
  }
  updCoach(dt, open); // 遊び方の案内を、決まった順に1つずつ出す
  if (auto && open && b === null && (autoT += dt) >= 4.4) autoNext(); // 音が使えないときだけ、時間で切りかえる
  updWish(dt, open);
}

// ---------- 描画 ----------
// べに色の列は、両はしの人が「最後尾」の札を持つ（補足の「どちらかも不明です」のとおり）。話している間は、下げる
function drawTail(c, overHead) {
  if (cur !== 11 || mixB >= 0 || locR || EX.on || orderOn() || lineOn() || P.length < 2) return;
  const z = clamp(L.s, 1, 1.35);
  for (const p of P) if (!p.bk || p.bk === P.length - 1) {
    if (p.held || p.bug > 0 || p.on || p.ride || p.roofT > 0 || p.up > 0 || p.sayT > 0 || above(p) || (req && req.p === p) || calledWho() === p) { p.tb = 0; continue; }
    const x = scr(p).x, y = Math.max(bTop + 12 * z, overHead(p) - 15 * z); if (x < 25 * z || x > W - 25 * z) { p.tb = 0; continue; } // 画面の外から来る人は、入ってから
    // 札が、うしろの人の顔にかかる間は、すっと下げる（p.tb：札の見えぐあい）
    const m = (p.tb || 0) > .5 ? 0 : 6; // 下げている札は、顔から少しはなれてから出す（出たり消えたりしないように）
    const hit = ringT < 1.5 || !!seal || helloT > 0 || toastT > .25 || hotSay() - (req ? 1 : 0) > 0 || FB.some( // ハンコ・名のり・お知らせ・店の人や信号機のことばが出ている間も、下げておく（一度に出る物をへらす。投書は長く出ているので、数えない）
r => r.p !== p && x - 23 * z - m < r.x + r.w && x + 23 * z + m > r.x && y - 10 * z - m < r.y + r.h && y + 10 * z + m > r.y);
    p.tb = clamp((p.tb || 0) + (hit ? -6 : 4) * fdt, 0, 1); if (p.tb < .03) continue;
    c.globalAlpha = p.tb;
    box(c, '#8a5a2c', x - 1.5 * z, y + 8 * z, 3 * z, 11 * z, 1); box(c, '#26233a', x - 23 * z, y - 10 * z, 46 * z, 20 * z, 5 * z); box(c, '#fffdf5', x - 21.5 * z, y - 8.5 * z, 43 * z, 17 * z, 3.5 * z);
    c.fillStyle = '#d3202f'; c.font = '900 ' + Math.round(12 * z) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('最後尾', x, y + .5, 40 * z);
    c.globalAlpha = 1; if (p.tb > .5) SB.push({ x: x - 23 * z, y: y - 10 * z, w: 46 * z, h: 20 * z, k: 70 }); // 吹き出しは、札をよける
  }
}
// べに色の列は、となりどうしをひもで結ぶ（曲がり角や、人がまばらな時でも、1本の列だと分かるように）
// rp：前の人とのひもの見えぐあい。はなれすぎた時・つままれた時・虫になった時は、ほどける
const inRow = p => p.bug <= 0 && !p.held && !p.on && !p.ride && !(p.roofT > 0) && p.up <= 0;
function addRopes(list) {
  const on = cur === 11 && mixB < 0 && !locR && !EX.on && !orderOn() && !lineOn(), by = BENI.by;
  const n = by.length, ring = n > 3 && beniLoop(); // ring：先頭が最後尾に追いついたら、ひもも輪につながる
  for (let j = 0; j < n; j++) {
    const a = by[j ? j - 1 : n - 1], b = by[j]; if (!a || !b || a === b) continue;
    const near = (j > 0 || ring) && Math.hypot((a.x - b.x) * L.rx, (a.y - b.y) * L.ry) < 125 * L.s;
    b.rp = clamp((b.rp || 0) + (on && near && inRow(a) && inRow(b) ? 3 : -7) * fdt, 0, 1);
    if (b.rp > .03) list.push({ y: Math.min(a.y, b.y) - .002, rope: [a, b] }); // 2人のうしろにかく
  }
}
function drawRope(c, a, b) {
  const at = p => [scr(p).x, scr(p).y - 15 * sizeAt(p.y) * p.sc], p = at(a), q = at(b), s = L.s;
  c.globalAlpha = b.rp; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 9 * s, q[0], q[1]);
  c.strokeStyle = '#26233a'; c.lineWidth = 5 * s; c.stroke(); c.strokeStyle = '#ffd21a'; c.lineWidth = 2.6 * s; c.stroke();
}
// ひらいた傘が、うしろの人の顔にかかっている間は、傘だけを透かす（赤で止まっている間も、だれがいるのか分かるように）。FB は、ひとつ前の絵での顔の場所
// 雲の雨の間は、話している人のまわりの傘も透かす（だれが話しているのか、分かるように）
function seeUmb() {
  const talk = clouds.some(k => k.r > 0) ? P.filter(q => q.sayT > 0 && q.bug <= 0 && !q.held).map(q => [q, scr(q)]) : [];
  for (const p of P) {
    let t = 1;
    if (p.umb > .3) {
      const F = FIG[p.type], z = sizeAt(p.y) * p.sc, s = scr(p), x = s.x + F.ax * (p.flip ? -p.dir : p.dir) * z, y = s.y + Math.min(-60, F.hd - 14) * z * p.sy;
      if (FB.some(r => r.p !== p && r.p.y < p.y && x - 21 * z < r.x + r.w && x + 21 * z > r.x && y - 10 * z < r.y + r.h && y + 8 * z > r.y)) t = .35;
      else if (talk.some(([q, u]) => q !== p && Math.abs(u.x - x) < 50 * L.s && y > u.y - 135 * L.s && y < u.y + 40 * L.s)) t = .45;
    }
    p.ua = p.ua === undefined ? t : p.ua + (t - p.ua) * (1 - Math.exp(-fdt * 9)); if (t === 1 && p.ua > .98) p.ua = 1;
  }
}
// ほかの住人や、停まっている車の手前に重なった人には、シールのような白いふちをつける（2人が、1つの形に見えないように）
// ol：ふちの見えぐあい。暗い時・おばけ・小さい時・宙にいる時は、つけない
// 頭と足がふれるだけでは付けない。はなれたら、すぐ消す。選択中の印に見えないよう、うすく細くする
function drawEdge(c, p, dim) {
  const free = q => !q.on && !q.ride && !(q.roofT > 0) && !(q.up > 0) && !q.held;
  const hit = !dim && free(p) && p.ghost < .1 && p.alpha > .9 && p.sc > .7 && p.ice < .1 && (!!onCar(p) || P.some(q => {
    if (q === p || q.y >= p.y || !free(q)) return false;
    const w = p.umb > .5 && q.umb > .5 ? 48 : p.umb > .5 || q.umb > .5 ? 34 : 23; return Math.abs(q.x - p.x) * L.rx < w * L.s && (p.y - q.y) * L.ry < (p.bug > 0 ? 24 : tallOf(p) * .8) * L.s;
  }));
  p.ol = clamp((p.ol || 0) + (hit ? 6 : -12) * fdt, 0, 1); if (p.ol < .05) return;
  const e = 1.1 * L.s;
  for (const d of [[-e, 0], [e, 0], [0, -e], [0, e]]) {
    c.save(); c.globalAlpha = p.ol * .45; c.translate(d[0], d[1]); placeFigure(c, p);
    if (p.bug > 0) drawBug(c, p, '#fffdf5'); else drawFigure(c, p, '#fffdf5'); c.restore();
  }
}
function render() {
  const c = g, col = nowRule().col, off = cur === 24, dim = off || blinkOff(), night = stage > 0 || dusk || env.dark > .25;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.drawImage(bgC, 0, 0);
  if (fadeT > 0) { c.globalAlpha = fadeT; c.drawImage(fadeC, 0, 0); c.globalAlpha = 1; }
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (stage === 0) {
    for (const k of clouds) drawCloud(c, k.x * W, cloudY(k), k.s * .7, k.r > 0 ? '#9aa6c4' : dusk ? '#ffcdb8' : '#fff');
    c.strokeStyle = '#4b4666'; c.lineWidth = 1.8; c.lineCap = 'round';
    for (const k of birds) { const x = k.x * W, y = Math.max(98, 90 + k.y * 40), f = Math.sin(k.x * 160) * 4; c.beginPath(); c.moveTo(x - 6, y - f); c.quadraticCurveTo(x - 2, y - 2, x, y + 1); c.quadraticCurveTo(x + 2, y - 2, x + 6, y - f); c.stroke(); }
  } else if (stage === 3) drawSeaSky(c);
  drawPeek(c);
  // 色のひかり
  if (!off) {
    c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .3; c.fillStyle = col;
    if (L.deep) { // PCでは、操作盤の左右の花だんまで染めない（26色のつぼみや花が、見分けられるように）。町の下のはしで、だんだん消える
      const lo = c.createLinearGradient(0, L.bot - 30, 0, L.bot + 45); lo.addColorStop(0, col); lo.addColorStop(1, '#fff'); c.fillStyle = lo; c.fillRect(0, L.hz, W, L.bot + 45 - L.hz);
    } else c.fillRect(0, L.hz, W, H - L.hz);
    // 建物の足もとも、信号の色に染まる（上へいくほど、うすく）
    const up = Math.min(90, L.hz - 60), gr = c.createLinearGradient(0, L.hz - up, 0, L.hz); gr.addColorStop(0, '#fff'); gr.addColorStop(1, col); c.globalAlpha = dim ? .1 : .34; c.fillStyle = gr; c.fillRect(0, L.hz - up, W, up); c.restore();
  }
  if (env.water > .02) {
    c.save(); c.globalAlpha = env.water * .62; c.fillStyle = '#26b4e6'; c.fillRect(0, L.hz, W, H - L.hz);
    c.globalAlpha = env.water * .7; c.strokeStyle = '#e6fbff'; c.lineWidth = 2;
    for (let r = 0; r < 9; r++) { const y = L.hz + 12 + r * (L.bot - L.hz) / 9; c.beginPath(); for (let x = 0; x <= W + 12; x += 12) { const yy = y + Math.sin(x * .045 + clock * 2 + r * 1.7) * 3; x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); }
    c.restore();
  }
  if (env.sheet > .02) {
    c.save(); c.globalAlpha = env.sheet;
    const n = Math.min(SHEETS.length, Math.ceil(P.length / 4));
    for (let i = 0; i < n; i++) { const s = sheetAt(i); box(c, '#2f7fd6', toX(s[0] - .23), toY(s[1] - .16), L.rx * .46, L.ry * .36, 3); c.strokeStyle = '#9ccbf5'; c.lineWidth = 2; rr(c, toX(s[0] - .23) + 4, toY(s[1] - .16) + 4, L.rx * .46 - 8, L.ry * .36 - 8, 2); c.stroke(); oval(c, '#fffdf5', toX(s[0]), toY(s[1] + .03), 9 * L.s, 4.5 * L.s); ball(c, '#ff9cc8', toX(s[0]) - 4 * L.s, toY(s[1]), 3 * L.s); ball(c, '#fff', toX(s[0]), toY(s[1]) - 1, 3 * L.s); ball(c, '#8fcf7a', toX(s[0]) + 4 * L.s, toY(s[1]), 3 * L.s); }
    c.restore();
  }
  if (env.disco > .02) {
    c.save(); const bt = beat | 0;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { c.globalAlpha = env.disco * ((i + j + bt) % 2 ? .75 : .3); c.fillStyle = 'hsl(' + ((i * 47 + j * 71 + bt * 60) % 360) + ',90%,60%)'; c.fillRect(toX(-.7 + i * .2) + 1, toY(-.66 + j * .22) + 1, L.rx * .2 - 2, L.ry * .22 - 2); }
    c.restore();
  }
  drawLine(c);
  if (locR && locR.draw) { c.save(); locR.draw(c); c.restore(); }
  if (ringT < .7 && ringOn && !pointing()) { const k = ringT / .7; // 案内の黄色い輪が出ている間は、出さない（どちらが触る場所なのか、分からなくなるため）
    c.save(); c.beginPath(); c.rect(0, L.hz, W, H); c.clip(); c.globalAlpha = (1 - k) * .65; c.strokeStyle = off ? '#0c0c18' : col; c.lineWidth = 16 * (1 - k) + 2; c.beginPath(); c.ellipse(L.cx, L.cy, Math.max(W * .7, L.rx) * k + 4, L.ry * 1.5 * k + 3, 0, 0, TAU); c.stroke(); c.restore(); }
  if (env.dark > .02) { c.fillStyle = 'rgba(14,12,52,' + env.dark.toFixed(3) + ')'; c.fillRect(0, 0, W, H); }

  // 影（べつの紙に描いてから重ねる）
  const s = shX, sh = env.shade, len = .42 + .42 * sh, sk = .5 - .15 * sh;
  s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, shC.width, shC.height);
  for (const p of P) {
    const bug = p.bug > 0, q = sizeAt(p.y + p.oy) * p.sc, own = off && !bug;
    s.save(); s.translate(toX(p.x + p.ox) + p.jx, toY(p.y + p.oy)); s.transform(1, 0, -sk, -len, 0, 0); s.translate(0, -(p.z + p.up) * L.s);
    s.scale(q * p.sx * (own ? p.sh.dir : p.flip ? -p.dir : p.dir), q * p.sy);
    if (bug) drawBug(s, p, '#14102e'); else drawFigure(s, p, '#14102e', own ? { ph: p.sh.ph, leg: 1 } : null, sh > .4);
    s.restore();
  }
  for (const k of CARS) { s.save(); s.translate(toX(k.x), toY(k.y)); oval(s, '#14102e', 0, -1, 46 * L.s * k.sx, 8 * L.s); s.restore(); }
  oval(s, '#14102e', toX(ST.x) + 3, toY(ST.y), 20 * L.s, 5 * L.s);
  if (vis) oval(s, '#14102e', toX(vis.x), toY(vis.y), VIS[vis.i].w * L.s * vis.sx, 6 * L.s);
  c.globalAlpha = .28 + .55 * sh; c.drawImage(shC, 0, 0, W, H); c.globalAlpha = 1;

  // 奥から順に描く
  const list = [];
  for (const p of P) list.push({ y: p.y + (p.on ? .05 : p.z * .0008), p }); // 高い人ほど、ほんの少し手前に描く（人ばしご用）
  for (const k of CARS) list.push({ y: k.y + .02, k });
  const pst = posts();
  pst.forEach((o, i) => list.push({ y: o[1], o, i }));
  if (locR && locR.prop) list.push({ y: locR.prop.y, pr: locR.prop });
  list.push({ y: ST.y, st: 1 });
  if (vis) list.push({ y: vis.y, vis: 1 });
  if (env.tree > .02) list.push({ y: -.4, tree: 1 });
  addRopes(list); seeUmb();
  list.sort((a, b) => a.y - b.y);
  for (const n of list) {
    c.save();
    if (n.rope) drawRope(c, n.rope[0], n.rope[1]);
    else if (n.p) { const p = n.p; drawEdge(c, p, dim); c.globalAlpha = p.bug > 0 ? 1 : clamp(p.alpha, 0, 1); placeFigure(c, p); if (p.bug > 0) drawBug(c, p); else drawFigure(c, p); }
    else if (n.k) { const k = n.k, z = sizeAt(k.y); c.translate(toX(k.x), toY(k.y) - (k.z + Math.sin(k.hop * Math.PI) * 14) * L.s); c.scale(z * k.sx * k.dir, z * k.sy); c.translate(0, -24); c.rotate(k.rot); c.translate(0, 24); drawCar(c, k, null, night); }
    else if (n.st) drawStatue(c);
    else if (n.vis) drawVis(c);
    else if (n.tree) drawTree(c, env.tree);
    else if (n.pr) n.pr.draw(c);
    else { if (SG.i === n.i) c.translate(0, -Math.sin(SG.hop * Math.PI) * 11 * L.s); drawPost(c, n.o, dim ? '#1a1a2a' : mixR ? mixR.c1 : col, dim, mixR && mixR.c2); if (n.i > 1) drawButton(c, n.o, n.i); }
    c.restore();
  }
  // それでも手前の信号機のうしろに入った人は、信号機ごしに透かして見せる（信号機の形に切りぬいて、同じ姿をうすく重ねる）
  for (const o of pst) if (o[1] > 0) for (const p of P) {
    const s = postS(o), x = toX(o[0]), y = toY(o[1]), q = scr(p);
    if (p.y >= o[1] || Math.abs(q.x - x) > 38 * s || q.y < y - 84 * s || q.y > y + 20 * s) continue;
    c.save(); c.beginPath(); c.rect(x - 13 * s, y - 84 * s, 26 * s, 28 * s); c.rect(x - 2.5 * s, y - 56 * s, 5 * s, 56 * s); c.rect(x - 13 * s, y - 45 * s, 26 * s, 28 * s); c.clip();
    c.globalAlpha = .58 * clamp(p.alpha, 0, 1); placeFigure(c, p); if (p.bug > 0) drawBug(c, p); else drawFigure(c, p); c.restore();
  }
  if (!dim) { const a = (night ? .75 : .5) * (ringT < .3 ? 1.3 : 1); for (const o of pst) drawGlow(c, o, col, Math.min(1, a)); }
  if (SG.i >= 0 && SG.sayT > 0) sigFace(c, pst[SG.i]);
  if (duskK > .02) { c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .2 * duskK; c.fillStyle = '#ff9a5c'; c.fillRect(0, L.hz, W, H - L.hz); c.restore(); }
  if (env.disco > .02) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const a = Math.sin(beat * .8 + i * 1.3) * .8; c.globalAlpha = env.disco * .2; c.fillStyle = 'hsl(' + (i * 72 + clock * 60) % 360 + ',100%,55%)'; const x0 = W * (i + .5) / 5, x1 = x0 + Math.sin(a) * L.bot * .6; c.beginPath(); c.moveTo(x0, 60); c.lineTo(x1 - 32, L.bot); c.lineTo(x1 + 32, L.bot); c.fill(); }
    c.restore();
  }
  if (stage === 3) { c.globalAlpha = .13; c.fillStyle = '#0a6fc4'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (env.sea > .02) drawSea(c, env.sea);
  drawParts(c);
  // 吹き出し。先に置いたものほど動かず、あとから置くものがよける
  townObstacles(); BB.length = 0; if (toastBox && toastT > .25) { toastBox.y = plateB + 5; BB.push(toastBox); }
  const overHead = p => scr(p).y + headTop(p) * sizeAt(p.y) * p.sc * p.sy - 4;
  FB.length = BD.length = 0; // 住人の顔と体。吹き出しは、なるべくここもよける
  for (const p of P) { const z = sizeAt(p.y) * p.sc; if (p.bug > 0) { const s = scr(p); BD.push({ x: s.x - 18 * z, y: s.y - 27 * z, w: 36 * z, h: 27 * z, k: 18, p }); } // 虫になった人も、なるべくかくさない
    if (p.bug <= 0 && p.sc > .5) { const s = scr(p), f = faceAt(p); FB.push({ x: s.x + (f.x - 11) * z, y: s.y + (f.y - 13) * z, w: 22 * z, h: 26 * z, k: 64, p }); const by = s.y + (f.y + 13) * z; if (s.y - by > 4) BD.push({ x: s.x - 10 * z, y: by, w: 20 * z, h: s.y - by, k: 18, p });
    if (p.umb > .3) { const F = FIG[p.type], v = z * p.sy; BD.push({ x: s.x + (F.ax * (p.flip ? -p.dir : p.dir) - 24 * p.umb) * z, y: s.y + (Math.min(-60, F.hd - 14) - 9) * v, w: 48 * p.umb * z, h: 18 * v, k: 26, p, um: 1 }); } } } // ひらいた傘も、よける（同じ黄色の傘と吹き出しが、1つの形に見えないように）
  landHint(c); drawLens(c); drawTail(c, overHead);
  if (myL) { if (VT.t > 0) drawVote(c, overHead); else drawExc(c, overHead); }
  drawLineTop(c);
  if (!EX.on) { drawOrder(c); drawCoach(c); }
  if (guide && !seal) { // ハンコが出ている間は、かくれてしまうので待つ
    const p = guide.p, q = scr(p), bob = Math.abs(Math.sin(guide.t * 4)), z = sizeAt(p.y) * p.sc;
    c.save(); c.strokeStyle = '#26233a'; c.lineWidth = 6; c.beginPath(); c.ellipse(q.x, q.y - 23 * z, (24 + bob * 4) * z, (30 + bob * 4) * z, 0, 0, TAU); c.stroke(); c.strokeStyle = '#ffd21a'; c.lineWidth = 3.2; c.stroke(); c.restore();
    bubble(c, q.x, overHead(p) - 6 - bob * 7, 'つまめます', Math.min(1, guide.t * 5), false, guide);
  }
  if (req && !EX.on) { const p = req.p; bubble(c, scr(p).x, overHead(p) - Math.abs(Math.sin(req.t * 3)) * 4, '投書「' + req.w.t + '」', Math.min(1, req.t * 5), false, req); }
  if (SG.i >= 0 && SG.sayT > 0) { const o = pst[SG.i]; bubble(c, toX(o[0]), toY(o[1]) - 88 * postS(o), SG.say, Math.min(1, SG.sayT * 5), false, SG); }
  if (SUN.sayT > 0 && stage === 0) { const s = sunAt(); bubble(c, s.x, s.y + s.r + 36, SUN.say, Math.min(1, SUN.sayT * 5), true, SUN); }
  if (ST.sayT > 0) bubble(c, toX(ST.x), toY(ST.y) - (stTop() + 3) * sizeAt(ST.y), ST.say, Math.min(1, ST.sayT * 5), false, ST);
  if (peek && peek.t > .15) peekSay(c);
  if (vis && vis.sayT > 0) bubble(c, toX(vis.x), toY(vis.y) - (vis.z + Math.sin(vis.hop * Math.PI) * 22 + VIS[vis.i].h * vis.sy) * L.s, vis.say, Math.min(1, vis.sayT * 5), false, vis);
  for (const k of CARS) if (k.sayT > 0) bubble(c, toX(k.x), toY(k.y) - (k.z + (VTALL[k.kind] + 4) * k.sy * (1 + k.y * .15)) * L.s, k.say, Math.min(1, k.sayT * 5), false, k);
  let sp = calledWho() ? [] : P.filter(p => p.sayT > 0 && !(req && req.p === p)).sort((a, b) => a.sn - b.sn); // 案内の輪が出ている間は、住人の吹き出しを出さない
  const cap = toastT > .25 ? Math.max(0, 1 - hotSay()) : clamp(talkCap() + 1 - hotSay(), 1, talkCap()); // お知らせが出ている間は、店の人などと合わせて1つまで
  if (sp.length > cap) { sp.slice(0, sp.length - cap).forEach(p => { p.sayT = Math.min(p.sayT, .2); }); sp = sp.slice(-cap - 1); } // 多すぎるときは、古いものから消える
  for (const p of sp) bubble(c, scr(p).x, overHead(p), p.say, Math.min(1, p.sayT * 5), false, p);
  if (seal) drawSeal(c, seal);
  if (CAM.on) camHud(c);
  if (EX.on) drawExam(); else drawDial();
}

let lastT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = now - lastT, dt = Math.min(.05, Math.max(0, gap / 1000)); lastT = now; fdt = clamp(gap / 1000, 0, .25);
  if (!sized && sizeOk()) { resize(); if (!started) placeAll(); }
  // 重い端末では、絵の細かさを1回だけ下げる
  if (gap > 28 && gap < 200) slowN++; else if (slowN > 0) slowN -= .5;
  if (slowN > 150 && DPR > 1.5) { slowN = 0; dprMax = 1.5; resize(); }
  // 1つずつ守る：どれかで問題が起きても、残り（絵・録画・曲）は止めない
  for (const f of [() => update(dt), render, camGrab, sndTick]) try { f(); } catch (e) { if (!frame.bad) { frame.bad = true; console.warn('問題が起きました', e); } }
}

// ---------- 起動 ----------
load(); if (thx) ST.g = .52 + .4 * Math.min(1, thx / 14);
for (let i = 0, n = popFor(found.size); i < n; i++) addPerson(false);
initCars();
$('cnt').textContent = found.size;
$('stname').textContent = STAGES[stage].name;
sndUI(); sndTown(stage); lawUI(); plate(); lampUI(); resize();
function placeAll() { // 画面の大きさが決まってから、看板の前にいる人をどかし、重なりをほどいて、行き先を選びなおす
  P.forEach(p => { p.y = p.hy = clamp(p.y, yMin(p), yMax(p.x)); offSign(p); });
  settle(); P.forEach(p => { p.hx = clamp(p.x, -1, 1); p.hy = p.y; retarget(p); });
}
placeAll();
requestAnimationFrame(frame);
