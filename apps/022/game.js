'use strict';
// 音のファイル(audio.js)が読めなかった時は、音なしで遊べるようにする(音のせいで、ゲーム全体を止めない)
if (typeof Snd === 'undefined') window.Snd = new Proxy({}, { get: (o, k) => (k === 'on' ? false : () => {}) });
(() => {
const $ =id => document.getElementById(id);
const cv = $('cv');
let c = cv.getContext('2d'); // 似顔絵を描く時だけ差しかえる
const W = 360, VH = 680, FY = 74, FH = 528, B = 12, R = 17, HR = 26, TAU = Math.PI * 2;
const MIN = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif';
const GOT = '"Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
const EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const isEmo = s => /\p{Extended_Pictographic}/u.test(s);
const hira = s => s.replace(/[ァ-ヶ]/g, x => String.fromCharCode(x.charCodeAt(0) - 96));
const inq = s => s.replace(/「/g, '『').replace(/」/g, '』'); // 「」の中にもう1つ「」が入る時は『』にする
const same = f => hira(f.k) === hira(f.n); // 名前と表記が、かなの種類しか違わない(ケガ=けが)。同じ言葉を2回読ませない

/* ---------- セーブ ---------- */
const KEY = 'sakasa022';
const save = { g: 0, up: {}, n: [], best: 0, bestK: 0, seen: {}, mute: false, ic: {}, pz: {}, vis: {}, ach: {}, lab: {}, nw: {}, fit: {}, day: { d: 0, s: 0 } };
try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s === 'object') Object.assign(save, s); } catch (e) { /* 初回として続行 */ }
if (!Array.isArray(save.n)) save.n = [];
for (const k of ['up', 'seen', 'ic', 'pz', 'vis', 'ach', 'lab', 'nw', 'fit', 'day']) if (!save[k] || typeof save[k] !== 'object') save[k] = {}; // 保存した記録がこわれていても、起動できるように
for (const k of ['g', 'best', 'bestK']) if (!Number.isFinite(save[k])) save[k] = 0;
if (!save.v) { if (save.n.length > 2) save.n.splice(2, 0, null); save.v = 2; } // 第3夜「ゆげ温泉」を足したので、前の記録を1つ後ろへ
for (const k of ['イクラ', 'ラクイ', 'サビ', 'ビサ']) { delete save.seen[k]; delete save.nw[k]; } // さかさ読みがまちがっていて、取り下げた組(サビは「ビサ」になり、「ビザ」にはならない)
const DEV = /^#(check|play)(=|$)/.test(location.hash); // 開発用の点検(#check)と自動プレイ(#play)。この時は、遊んだ記録を書きかえない
const store = () => { if (DEV) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存できなくても遊べる */ } };
const up = id => save.up[id] || 0;
const cleared = i => !!(save.n[i] && save.n[i].st);
const seenCount = () => Object.keys(save.seen).length;
const love = i => { const v = save.vis[i] || 0; return v >= 30 ? 3 : v >= 12 ? 2 : v >= 4 ? 1 : 0; }; // 常連さんのなじみ度
const LOVE = ['はじめて', '顔なじみ', '常連', '家族同然'];
const ymd = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);

/* ---------- 称号 ---------- */
let toasts = [], fdt = 0;
const achCount = () => ACH.filter(a => save.ach[a[0]]).length;
const rank = () => { const n = achCount(); return RANKS.filter(r => n >= r[0]).pop()[1]; };
function award(id) {
  if (save.ach[id] || !G || G.demo) return;
  const a = ACH.find(x => x[0] === id);
  if (!a) return;
  const r0 = rank();
  save.ach[id] = 1; save.g += a[3]; store();
  (G.got = G.got || []).push(a[1]);
  toasts.push({ a: `称号「${a[1]}」`, b: `${a[2]} +${a[3]}G`, t: 0, r: 1 }); // r: 結果画面にも出る知らせ
  if (rank() !== r0) toasts.push({ a: `店主が「${rank()}」に昇格!`, b: `称号 ${achCount()}/${ACH.length}`, t: 0 });
}
/* ---------- 今日のお品書き(日替わりの目標3つ) ---------- */
function today() {
  const d = ymd(new Date()), r = dice(d * 31 + 5);
  if (!save.mis || save.mis.d !== d || !save.mis.p || !save.mis.ok) save.mis = { d, p: {}, ok: {} };
  return MIS.map(m => [r(), m]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1]);
}
const misOpen = () => cleared(1) || save.best > 0; // お品書きは、第2夜をクリアするか無限営業で遊ぶと始まる(はじめに読むものを減らす)
function bump(id) {
  if (!G || G.demo || G.mode === 'ichi' || !misOpen()) return;
  const l = today(), m = l.find(x => x[0] === id), s = save.mis;
  if (!m || s.ok[id]) return;
  s.p[id] = (s.p[id] || 0) + 1;
  if (s.p[id] >= m[2]) {
    s.ok[id] = 1; save.g += m[3];
    toasts.push({ a: 'お品書き 達成!', b: `${m[1]} +${m[3]}G`, t: 0 });
    if (l.every(x => s.ok[x[0]])) award('mis');
  }
  store();
}
const misDone = () => today().filter(m => save.mis.ok[m[0]]).length;
const misLine = m => (save.mis.ok[m[0]] ? `✓ ${m[1]}` : `・${m[1]}(${save.mis.p[m[0]] || 0}/${m[2]}) ${m[3]}G`);
function drawToast(dt) {
  const q = toasts[0];
  if (!q) return;
  if (!q.t) { // 卓を片づけた時にだけ、卓の下のほうへ出す(ハート・得点・残り打数を隠さない)
    if (G.phase !== 'clear' || rookie()) return; // はじめての第1夜では出さず、結果画面でまとめて伝える
    Snd.title();
  }
  q.t += dt || .001;
  if (G.phase !== 'clear') q.t = Math.max(q.t, 1.83); // タップで先へ進んだら、次の卓の玉にかからないよう、すぐ消す
  if (q.t > 2) { toasts.shift(); return; }
  const k = clamp(q.t * 6, 0, 1) * clamp((2 - q.t) * 6, 0, 1), y = FY + FH - 50 - 18 * k;
  c.save(); c.globalAlpha = k; c.fillStyle = '#d9a94a'; rr(38, y, 284, 50, 9); c.fill(); c.fillStyle = '#2b1b10'; rr(41, y + 3, 278, 44, 7); c.fill();
  txt(q.a, 180, y + 17, 16, '#ffe6a6', 'center', MIN, 800); txt(q.b, 180, y + 36, 12, '#fff', 'center', GOT, 600); c.restore();
}

/* ---------- 画面サイズ ---------- */
let cw = 0, ch = 0, S = 1, ox = 0, oy = 0, dpr = 1;
let light = false, idleT = 0; // light: 遅い端末のための、軽い表示(pace が決める) / idleT: 一覧や結果の画面が、卓の手前に出ている秒数(loop)
function resize() {
  idleT = 0; // 大きさを変えると絵が消えるので、次のコマは必ず描く
  cw = cv.clientWidth || window.innerWidth || 360; ch = cv.clientHeight || window.innerHeight || 640; // 画面に出ている大きさに合わせる(アドレスバーの出入りで、絵がのびたり、さわる場所がずれたりしない)
  dpr = Math.min(window.devicePixelRatio || 1, light ? 1.5 : 2);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  S = Math.min(cw / W, ch / VH); ox = (cw - W * S) / 2; oy = (ch - VH * S) / 2;
}
window.addEventListener('resize', () => { resize(); demoArea(); });
resize();

/* ---------- 状態 ---------- */
let G = null, T = 0, shake = 0, ts = 1, aim = null, paused = false, kb = null;
let P = [], F = [], Q = [], waves = [];  // 粒 / 浮かぶ文字 / ふくらむ絵 / 鏡から広がる波
const REC = 5;                           // 玉の通り道を残す間隔(コマ)
const H = 1 / 240;                       // 物理の1コマ。固定なので、同じ打ち方なら必ず同じ結果になる
let lag = 0, hold = 0, spinT = 0, job = null, ff = null, ffp = null; // ff: 長押しで早送りしている指 / ffp: その指の位置(止まる前に引き始めた時、そのまま狙いに移す)
const PZN = 50, DAY = 1e5, PZC = {};     // 一撃の間: 問題数 / 日替わりの番号 / 作った問題
const pk = id => (G && G.pk && G.pk[id]) || 0; // 無限営業でもらったお札の枚数
const gu = id => (G && G.mode === 'ichi' ? 0 : up(id) + pk(id) + (id === 'suck' && G && G.ev === 'moon' ? 2 : 0)); // 一撃の間では、強化はおやすみ
const mulOf = (m, n, one) => (1 + n + (n ? pk('mir') : 0)) * (one ? 2 + pk('one') : 1) * (m.w.pal && pk('pal') ? 3 : 1); // 得点の倍率
const sfx = (n, ...a) => { if (G && (!G.demo || G.poke > T)) Snd[n](...a); };
const voice = (...a) => sfx('speak', ...a);  // 名前をしゃべる(audio.js の speak)
const VHZ = [115, 235, 350, 205, 150, 300, 105, 130]; // 常連さんの声の高さ(REG と同じ順)
function glance(q, v) { for (const o of G.holes) if (o !== q && !o.done && !o.busy) { o.jt = T + 1.1; o.jv = v; o.jq = q; } } // ほかの客が、いま食べた客のほうを見る(v: +=うらやましい -=ひいている)

function mkSeg(a, fx) {
  const o = a[5] || {}, x1 = fx ? W - a[0] : a[0], x2 = fx ? W - a[2] : a[2];
  const s = { cx: (x1 + x2) / 2, cy: (a[1] + a[3]) / 2, h: Math.hypot(x2 - x1, a[3] - a[1]) / 2, a0: Math.atan2(a[3] - a[1], x2 - x1),
    k: a[4], rot: (o.rot || 0) * (fx ? -1 : 1), mx: (o.mx || 0) * (fx ? -1 : 1), sp: o.sp || 1, fl: 0, dead: false, x1: 0, y1: 0, x2: 0, y2: 0 };
  moveSeg(s, 0);
  return s;
}
function moveSeg(s, t) {
  const a = s.a0 + s.rot * t * .55, x = s.cx + (s.mx ? Math.sin(t * s.sp) * s.mx : 0), dx = Math.cos(a) * s.h, dy = Math.sin(a) * s.h;
  s.x1 = x - dx; s.y1 = s.cy - dy; s.x2 = x + dx; s.y2 = s.cy + dy;
}
function mkMarble(w, form, x, y) {
  return { w, form, prev: form, sf: form, f0: form /* 卓が始まった時の姿。天地返しでも変わらない(deliver の助言用) */, x, y, sx: x, sy: y, vx: 0, vy: 0, cnt: 0, anim: 0, sc: 1, cap: null, dead: false, strokes: 0, spin: 0, sq: 0, sa: 0, td: 1 }; // sq: ぶつかってつぶれている量 / sa: つぶれる向き / td: タイトルでの名札の側(1=下 -1=上 0=横)
}
const mkDot = (d, fx) => ({ x: fx ? W - d[0] : d[0], cx: fx ? W - d[0] : d[0], y: d[1], r: d[2], mx: (d[3] || 0) * (fx ? -1 : 1), sp: d[4] || 1, fl: 0 }); // 湯気
function pickWords(n, tier, noPal, first, dot) {
  const easy = !dot && (G.demo || rookie()); // タイトルと、はじめての第1夜では、見た瞬間に分かる組を先に選ぶ
  const plain = G.mode !== 'endless'; // 読んですぐ分かる言葉だけを使う。解説がいる言葉(hard)は、図鑑あつめ用に無限営業だけで出す
  const pool = dot ? DOTS.slice() : WORDS.filter(w => w.tier <= tier && !(noPal && w.pal) && !(plain && w.hard) && !(G.demo && !SHOW.has(w.f[0].n)));
  const val = new Map(pool.map(w => [w, (save.seen[w.f[0].n] ? 1 : 0) + (save.seen[w.f[1].n] ? 1 : 0) + (dot && save.seen[w.f[2].n] ? 1 : 0) + rnd(2.4) - (w.tier === tier ? .5 : 0) + (w.pal ? .6 : 0) + (w.hard ? .8 : 0) + (easy && !w.star ? 2.6 : 0)])); // hard: 解説を読んで分かる言葉は、少し後まわし
  pool.sort((a, b) => val.get(a) - val.get(b));
  const out = first ? [WORDS[0]] : [];
  let pals = 0;
  for (const w of pool) {
    if (out.length >= n) break;
    if (out.includes(w) || (w.pal && pals) || out.some(o => o.f.some(a => w.f.some(b => a.g === b.g)))) continue; // 同じ絵の言葉(ツナと魚など)は、同じ卓に出さない。絵だけで見分けられるように
    if (w.pal) pals++;
    out.push(w);
  }
  return out;
}

function build(key, conf, boss) {
  const L = LAY[key], fx = !L.fix && Math.random() < .5;
  const X = x => (fx ? W - x : x);
  G.key = key; G.guide = null; G.mv = null; /* 店主が止めた物の、元の動き(ease) */ G.fail = 0; G.sp = 0; G.pred = 0; G.predN = ''; G.lastM = null; Q = [];
  G.t = 0; G.fog = G.fog2 = -1; G.fm = null; G.bf = [0, 0, 0, 0]; G.bp = [180, 264, 180, 264]; /* わくの鏡の、当たった場所 */ G.pecked = false; G.shots = 0; G.ffs = -1;
  G.ev = conf.ev || ''; G.saved = false;
  G.askM = null; G.why = null; /* 吐かれた理由(spit) */ G.by = undefined; G.lab = null; G.mnote = 0; G.mnMsg = null; G.tb = []; /* この卓で届けた品の絵(rain) */
  G.b =L.b.split('');
  if (fx) [G.b[1], G.b[3]] = [G.b[3], G.b[1]];
  G.segs = L.s.map(a => mkSeg(a, fx));
  G.goo = (L.g || []).map(g => [X(g[0]), g[1], g[2]]);
  G.wind = (L.w || []).map(w => ({ x: fx ? W - w[0] - w[2] : w[0], y: w[1], w: w[2], h: w[3], ax: fx ? -w[4] : w[4], ay: w[5] }));
  G.boost = 0;
  G.por = (L.p || []).map((p, i) => ({ x: [X(p[0]), X(p[2])], y: [p[1], p[3]], i, fl: 0 }));
  const dot = !!(L.d && L.d.length), dalt = dot && key !== 'g1' && !boss ? conf.alt : 0;
  G.dots = (L.d || []).map(d => mkDot(d, fx)); G.ray = null;
  const ws = pickWords(L.m.length, conf.tier, !!boss || conf.easy, conf.first, dot);
  shuffle(ws);
  // 姿 = 1の位:さかさ + 2の位:点々
  G.ms = L.m.map((p, i) => mkMarble(ws[i], (!ws[i].pal && key !== 'g1' && rnd() < conf.alt ? 1 : 0) + (rnd() < dalt ? 2 : 0), X(p[0]), p[1]));
  let invs = G.ms.map((m, i) => (dot ? (L.k ? L.k[i % L.k.length] : 2) : rnd() < conf.inv ? 1 : 0));
  const can = G.ms.findIndex(m => !m.w.pal);
  if (can >= 0 && !invs.some((v, i) => v && !G.ms[i].w.pal)) invs[can] = 1;
  let order = shuffle(G.ms.map((m, i) => i));
  if (!boss && L.h.length && FIT[key]) { // 出す前の点検で、届け方が見つからなかった注文は出さない
    [order, invs] = fitPlan(key, order, invs);
    if (fitBad(key, order, invs) >= 1) G.nog = key; // どう組みかえても残る時は、1回負けただけで、やさしい卓に入れかえる
  }
  G.ord = order; G.inv = invs;
  const cols = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
  // チップの条件は、鏡の数から見て無理のない卓にだけ出す
  const mirs = G.b.filter(x => x === 'm').length + G.segs.filter(s => s.k !== 'w').length + G.por.length, can3 = (mirs >= 3 && (G.b.includes('m') || G.por.length > 0)) || (G.b[1] === 'm' && G.b[3] === 'm'); // わくが全部木で、短い鏡だけの卓では、3反射はほぼ無理なので条件にしない
  G.holes = L.h.map((p, i) => {
    const m = G.ms[order[i]], inv = !m.w.pal && (invs[order[i]] & 1);
    return { x: X(p[0]), y: p[1], w: m.w, form: m.w.pal ? 0 : m.form ^ invs[order[i]], c: cols[i], eyes: REG[cols[i]].e, tip: !conf.easy && !conf.notip && rnd() < .5 ? (inv ? (can3 ? 3 : 0) : mirs >= 2 ? 2 : 0) : 0, done: false, busy: false, mood: 'wait', mt: 0, say: '', st: 0, ph: rnd(9) };
  });
  for (const q of G.holes) q.one = !conf.easy && !conf.notip && !q.tip && rnd() < .5; // せっかちな客:1打で決めるとチップ
  if (G.ev === 'quick') for (const q of G.holes) { q.tip = 0; q.one = true; }
  if (G.mode === 'night' && !conf.easy && !conf.notip && G.holes.length) { // 本編では、チップの客は1卓に必ず1人だけ(読む札を減らす)
    const lucky = pick(G.holes.filter(q => q.tip || q.one)) || pick(G.holes);
    if (!lucky.tip) lucky.one = true;
    for (const q of G.holes) if (q !== lucky) { q.tip = 0; q.one = false; }
  }
  G.kan = !!conf.kan;
  G.boss = boss ? { d: boss, x: 180, y: 150, r: boss.r, hp: Math.max(1, boss.hp * (conf.hpx || 1) | 0), max: Math.max(1, boss.hp * (conf.hpx || 1) | 0), hurt: 0, cd: 0, need: 1, dir: fx ? -1 : 1, orb: boss.orbit || 0, dead: 0, ph: 0, rage: 0 } : null;
  G.st = G.stMax = (boss ? 9 : L.m.length * 2 + 2) + (G.mode === 'night' && !G.night ? 1 : 0) - (G.mode === 'endless' && G.k >= 24 ? 1 : 0) + up('stroke') + pk('stroke');
  G.phase = 'intro'; G.pt = boss ? 2.4 : 1.05;
  aim = null; kb = null; P = []; F = []; waves = []; lag = 0; hold = 0; spinT = 0; G.trail = []; G.old = null; G.born = T;
  G.holes.forEach((q, i) => { q.bi = i; sfx('pop', i); }); // 客は1人ずつ、ぽこっと顔を出す
  G.ms.forEach((m, i) => { m.bi = i + .6; });              // 玉も、卓が裏返り終わるころに、1つずつ落ちてくる
}
function pop(q) { // 顔を出す動きの大きさ(0〜1。少しだけ行きすぎてから落ちつく)
  if (q.bi === undefined || calm) return 1;
  const t = (T - G.born - .12 - q.bi * .09) / .28 - 1; // .12: 卓が裏返り終わる少し前から出し始める(だれもいない卓だけが見える時間を短く)。音は audio.js の pop と合わせる
  return t >= 0 ? 1 : t <= -1 ? 0 : 1 + 2.7 * t * t * t + 1.7 * t * t;
}

/* ---------- お手本 ----------
   今の盤面のまま試し打ちをして、ちゃんと届く打ち方を1つ見つける。
   最初の3卓と、同じ卓で2回しくじった時に出す(動く鏡のある卓では出さない) */
const match = (m, q) => q.w === m.w && q.form === m.form;
const readyM = m => G.holes.some(q => !q.done && match(m, q));
const teach = () => G.mode === 'night' && !G.night && G.ti < 3 && !G.boss;
const rookie = () => G.mode === 'night' && !G.night && !cleared(0); // はじめての第1夜。一度に読むものを減らす
const nm = f => (teach() ? f.n : f.k); // 最初の3卓では、客も説明も、玉の名札と同じ名前で呼ぶ
const still = () => !G.segs.some(s => !s.dead && (s.rot || s.mx)) && !G.dots.some(d => d.mx);
const fresh = () => G.mode === 'night' && G.night > 0 && !G.ti && !G.shots && !cleared(G.night); // はじめて来た夜の、最初の1打。新しいしかけは、読むよりお手本の線を見て覚えられるように
const helpOn = () => G.mode !== 'ichi' && !G.demo && !G.boss && G.holes.length > 0 && still() && (teach() || G.key === 'g1' || fresh() || G.fail >= 2);
/* 引いた強さ p(0〜1)を、玉の速さになおす。本番・点線・お手本・点検で、必ずこれを使う。
   いちばん弱い引きは約90、半分の引きは約760、全力は約1390だけ転がる。弱い引きで「少しだけ近づける」1打が打てるように、弱い側をゆるやかにしてある */
const PULL0 = 14, PULL1 = 115; // 打つ引きになる最短の長さ / 全力になる長さ
const vel = p => 140 + 880 * p ** .85;
function simShot(m, q, a, v, path, lim = 3, rest) { // lim=ぶつかる回数の上限 / rest: 口に入らず止まった時、その場所・姿・割れた鏡を入れて返す
  const g = { x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, form: m.form }, dead = G.segs.map(s => s.dead);
  if (m.brk) G.segs.forEach((s, i) => { if (m.brk[i]) s.dead = true; }); // 2打目の試し打ち(solve2): 1打目で割れた鏡は、もうない
  let form = m.form, n = 0, res = null;
  const cb = (k, s, x, y, sp) => {
    if (sp < 18) return;
    if (k === 'd') { if (m.w.dot) form ^= 2; return; }
    n++;
    if (isMir(k) && !m.w.pal) { form ^= 1; g.form = form; }
    if (k === 'c' && s) s.dead = true;
    if (path) path.push([g.x, g.y, form, isMir(k) && k !== 'p' ? 1 : 0]); // 折れる点も必ず残す(とびとびの点だけだと、お手本の線が鏡に届かずに曲がって見える)。4番目の1は、鏡に当たった印
  };
  for (let i = 0; i < 1400 && n <= lim; i++) {
    phys(g, H, cb);
    if (path && i % 6 === 0) path.push([g.x, g.y, form]);
    if (!g.vx && !g.vy) { if (rest) rest.push(g.x, g.y, form, G.segs.map(s => s.dead)); break; }
    if (G.ms.some(o => o !== m && o !== m.own && !o.dead && Math.hypot(o.x - g.x, o.y - g.y) < R * 2 - .01 && (o.x - g.x) * g.vx + (o.y - g.y) * g.vy > 0)) break; // くっついた玉から離れる向きなら、当たりには数えない(drawAim と同じ)
    const t = reach(g, m.w, form, H);
    if (t) { if (t === q && form === q.form) res = { n }; break; }
  }
  G.segs.forEach((s, i) => { s.dead = dead[i]; });
  return res;
}
function* solve() {
  let best = null;
  const all = G.holes.filter(q => !q.done).flatMap(q => G.ms.filter(m => !m.dead && m.w === q.w).map(m => [m, q]));
  const own = all.filter(([m]) => m === G.askM), pairs = own.length ? own : all; // askM: いま話題にしている玉。説明文・矢印と、お手本の線が、同じ玉を指すように
  const ideal = Math.min(...pairs.map(([m, q]) => (m.form ^ q.form) & 1)) * 10 - 3; // これ以上よい打ち方はない、という点数。見つかったら、すぐ線を出す
  search: for (const p of [.7, 1, .85, .5]) {
    if (best) break; // 軽い引きで届くなら、それでよい。だめなら、ほかの強さでもさがす
    for (const [m, q] of pairs) {
      const v = vel(p), a0 = Math.atan2(q.y - m.y, q.x - m.x);
      for (let i = 0; i < 240; i++) { // 口のある向きから始めて、左右へ少しずつ広げる(近い道ほど早く見つかる)
        const a = a0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * TAU / 240, r = simShot(m, q, a, v, null, best ? best.n : 3);
        yield; // 試し打ち1〜2回ごとに区切る。古いスマホでも、1コマの持ち時間を大きくこえない(fitPump・runGuide)
        if (r && simShot(m, q, a - .011, v) && simShot(m, q, a + .011, v)) {
          yield;
          const cost = r.n * 10 + (p === 1 ? 5 : 0) - (simShot(m, q, a - .024, v) && simShot(m, q, a + .024, v) ? 3 : 0);
          if (!best || cost < best.cost) best = { m, q, a, p, n: r.n, cost, path: [] };
          if (best.cost <= ideal) break search;
        }
      }
    }
  }
  if (!best && all.length && G.mv && G.mv.n < 4) return { shift: true }; // 店主が止めた鏡や湯気の向きが悪くて、1打で届かない時は、少し動かしてからさがし直す(runGuide)。説明文と同じ玉で届く向きを、先にさがす
  if (!best && own.length && own.length < all.length) { G.askM = null; return yield* solve(); } // その玉では届く道がない時は、ほかの玉でさがし直す
  if (!best) return yield* solve2(all);
  simShot(best.m, best.q, best.a, vel(best.p), best.path);
  return best;
}
/* 1打では届かない時: 「ここで止めれば、次の1打で届く」という1打目をさがす。返す物は solve と同じ形で、set が印 */
function* solve2(pairs) {
  if (G.guide) G.guide.far = true; // 1打で届く道は、1つもなかった(shoot の G.nog)
  for (const p2 of [.7, 1]) for (const p of [.2, .08, .4, .65]) for (const [m, q] of pairs) for (let i = 0; i < 48; i++) { // 弱い1打から順にさがす(短く動かすほど、まねしやすい)。p2: 2打目の強さ。ふつうの強さで見つからない時だけ、全力でもさがす
    const a = i * TAU / 48, rest = [], v1 = vel(p), v2 = vel(p2);
    simShot(m, q, a, v1, null, 8, rest);
    yield;
    if (!rest.length) continue;
    const k = { x: rest[0], y: rest[1], form: rest[2], brk: rest[3], w: m.w, own: m }, a0 = Math.atan2(q.y - k.y, q.x - k.x);
    for (let j = 0; j < 72; j++) {
      const b = a0 + (j & 1 ? 1 : -1) * Math.ceil(j / 2) * TAU / 72;
      if (simShot(k, q, b, v2, null, 3) && simShot(k, q, b - .02, v2, null, 3) && simShot(k, q, b + .02, v2, null, 3)) {
        const path = []; simShot(m, q, a, v1, path, 8, []);
        return { m, q, a, p, n: 9, cost: 99, path, set: true };
      }
      if (j & 1) yield;
    }
  }
  return null;
}
/* 店主が止めた物(ease)を、元の動きの続きとして少しだけ進め、また止める。1打で届く向きになるまで、4回まで。ねらっている間は動かさない */
function glide() {
  const v = G.mv;
  v.t = Math.min(v.to, v.t + fdt * 1.8);
  for (const o of v.s) { const s = o.s; if (s.dead) continue; s.a0 = o.a0 + o.rot * v.t * .55; s.cx = o.cx + (o.mx ? Math.sin(v.t * s.sp) * o.mx : 0); s.fl = Math.max(s.fl, .5); moveSeg(s, 0); }
  for (const o of v.d) o.d.x = o.d.cx = o.cx + Math.sin(v.t * o.d.sp) * o.mx;
}
function runGuide(ms) {
  if (G.mv && G.mv.t < G.mv.to) { if (!aim && !kb) glide(); return; }
  if (G.guide && G.guide.shift) { // 1打で届く道がなかった: 次の向きへ
    if (aim || kb) return;
    const v = G.mv; v.n++; v.to = v.t + 1.1; G.guide = null;
    if (v.n === 1) { const s = '打ちやすい所をさがし中…'; float(180, openY(s, 16, [300, 420, 380]), s, '#8ff0c0', 16); F[F.length - 1].w = .7; } // 「ピタッ」を読んでから
    return;
  }
  if (!G.guide) G.guide = { gen: solve(), res: null, end: false };
  const u = G.guide, t0 = performance.now();
  if (u.end) return;
  try {
    do { const r = u.gen.next(); if (r.done) { u.end = true; if (r.value && r.value.shift) u.shift = true; /* res には入れない(線を描く所が、道のある物として読むため) */ else u.res = r.value || null; return; } } while (performance.now() - t0 < ms);
  } catch (e) { u.end = true; }
}

/* ---------- 出す前の点検 ----------
   これから出る卓を、手のあいた時間に、本番と同じ物理で試し打ちしておく。「どの玉を、どの客へ、どの姿で」のうち、
   2打以内の届け方が見つからなかった組み合わせは、注文に出さない(build の fitPlan)。ほかの玉と客が全部残っている、いちばんきびしい形で調べる */
const FIT = {};              // 卓の記号 → { 組み合わせ: 1=届く 0=見つからない .5=時間切れで分からない }。まだ調べていない組み合わせは、入っていない
let fitQ = [], fitJ = null;  // 調べる卓の順番 / いま調べている途中の物
/* 全部の注文が届くと分かった卓は、端末に覚えておき、次に遊ぶ時は調べ直さない(遊ぶほど、まだ調べていない卓へ進む)。
   卓の形から作った数もいっしょに残すので、stages.js で卓を直すと、その卓だけ自動で調べ直しになる。物理や vel を変えた時は、FITV を1ふやす */
const FITV = 1;
const fitSig = k => { let h = FITV; for (const x of JSON.stringify(LAY[k])) h = (h * 31 + x.charCodeAt(0)) >>> 0; return h; };
for (const k of Object.keys(save.fit)) if (LAY[k] && save.fit[k] === fitSig(k)) FIT[k] = {}; else delete save.fit[k]; // 空 = 届かない注文は1つもない
const fitId = (i, j, d, f0) => i * 100 + j * 10 + d + f0 / 2;
function trial(key, t, broken, i, j, f0, d) { // 玉iを、客jへ、はじめの姿f0から、ちがいd(1=さかさ 2=点々 3=両方)で届ける盤面。点検ページ(check.js)も、これを使う
  const L = LAY[key], ws = L.m.map(() => ({ dot: !!L.d, pal: false, f: [] }));
  const g = { mode: 'night', night: 9, ti: 9, key, k: 0, t, phase: 'done', score: 0, ev: '', pk: {}, boost: 0, fog: -1, fog2: -1, askM: null, guide: null,
    b: L.b.split(''), goo: L.g || [], segs: L.s.map(a => mkSeg(a, false)), dots: (L.d || []).map(a => mkDot(a, false)),
    wind: (L.w || []).map(w => ({ x: w[0], y: w[1], w: w[2], h: w[3], ax: w[4], ay: w[5] })),
    por: (L.p || []).map((p, n) => ({ x: [p[0], p[2]], y: [p[1], p[3]], i: n, fl: 0 })),
    ms: L.m.map((p, n) => mkMarble(ws[n], n === i ? f0 : 0, p[0], p[1])),
    holes: L.h.map((p, n) => ({ x: p[0], y: p[1], w: n === j ? ws[i] : null, form: n === j ? f0 ^ d : 0, done: false, busy: false })) };
  for (const s of g.segs) { moveSeg(s, t); if (broken && s.k === 'c') s.dead = true; }
  for (const o of g.dots) o.x = o.cx + (o.mx ? Math.sin(t * o.sp) * o.mx : 0);
  return g;
}
function* fitGen(key) {
  const L = LAY[key], M = FIT[key] = {}, mv = L.s.some(s => s[5] && (s[5].rot || s[5].mx)) || (L.d || []).some(d => d[3]);
  for (let i = 0; i < L.m.length; i++) for (let j = 0; j < L.h.length; j++) for (const d of L.k ? [L.k[i % L.k.length]] : L.d ? [2] : [0, 1]) for (const f0 of L.w ? [0, 1] : [0]) {
    let ok = 1;
    for (const br of L.s.some(s => s[4] === 'c') ? [false, true] : [false]) { // ひびの鏡は、割れる前と、割れたあとの両方
      const l = (mv ? [0, 1.3, 2.9, 4.7] : [0]).map(t => { const g = trial(key, t, br, i, j, f0, d); g.guide = {}; return { g, it: solve(), ms: 0, end: false }; }); // 動く物は、4つの時刻で止めて調べる(どれかで届けば、待てば打てる)
      const cap = mv ? 600 : 1500; // 2打の道をさがす時間の上限(ミリ秒)。遅い端末で、1つの組み合わせに長くかかりすぎないように
      let hit = false;
      for (const two of [false, true]) for (const u of l) { // まず、どの時刻でもいいので1打で届く道をさがす。1つもない時だけ、2打の道(solve2)をさがす
        while (!hit && !u.end && (two ? u.ms < cap : !u.g.guide.far)) {
          const keep = G, t0 = performance.now(); let r;
          G = u.g;
          try { r = u.it.next(); } finally { G = keep; }
          if (two) u.ms += performance.now() - t0;
          if (r.done) { u.end = true; hit = !!r.value; }
          yield;
        }
      }
      if (!hit) ok = Math.min(ok, l.every(u => u.end) ? 0 : .5); // 時間切れは「届かない」と決めつけない
    }
    M[fitId(i, j, d, f0)] = ok;
  }
}
let fitOwe = 0, fitErr = {}, fitLag = 0; // 持ち時間をこえて使った分(ミリ秒) / 点検中にエラーが出た卓(もう調べない) / 区切り1つに5ミリ秒より長くかかった回数を、新しいものほど重く数えた値(4以上の間は、遊んでいる間の点検を休む。update)
let bgMs = 0; // このコマで、裏の計算(出す前の点検・お手本さがし・問題作り)に使った時間(ミリ秒)。端末が遅いかどうかの判定(pace)には入れない
const inBack = (f, ms) => { const t = performance.now(); try { f(ms); } finally { bgMs += performance.now() - t; } };
function fitPump(ms) {
  if (fitOwe > 0) { fitOwe -= ms; return; } // 前のコマで使いすぎた分だけ休む。ならすと、1コマの持ち時間をこえない
  const t0 = performance.now(), keep = G;
  if (!fitJ) { let k; do k = fitQ.shift(); while (k && FIT[k]); if (!k) return; fitJ = { k, gen: fitGen(k) }; }
  try {
    do {
      const t1 = performance.now(), r = fitJ.gen.next();
      fitLag = fitLag * .99 + (performance.now() - t1 > 5 ? 1 : 0); /* ならした回数。25回に1回より多く遅れる端末だけが4をこえる。起動した直後や、たまの引っかかりだけでは、点検をやめない */
      if (!r.done) continue;
      const k = fitJ.k; fitJ = null;
      if (Object.values(FIT[k]).every(v => v === 1)) { save.fit[k] = fitSig(k); store(); }
      if (G && G.key === k && !G.boss && !G.demo && fitBad(k, G.ord, G.inv) >= 1) G.nog = k; // もう出ている卓の点検が、あとから終わった時: ここで負けたら、1回でやさしい卓に入れかえる
      return;
    } while (performance.now() - t0 < ms);
  } catch (e) { if (fitJ) { delete FIT[fitJ.k]; fitErr[fitJ.k] = 1; } fitJ = null; /* 途中までの結果を「全部届く」と読みまちがえないよう捨てる。その卓は、点検なしの、ふつうの注文で出る */ }
  finally { G = keep; fitOwe = clamp(performance.now() - t0 - ms, 0, 60); } // どこで止まっても、遊んでいる卓は必ず元のまま
}
function fitBad(key, ord, inv) { // この注文の組み合わせの、わるさ。届け方が見つからなかった注文は1、時間切れで分からない注文は.1と数える(1以上なら、届かない注文がある)
  const L = LAY[key], M = FIT[key];
  return !M || !ord ? 0 : L.h.reduce((a, p, j) => { const i = ord[j], m = G.ms[i], v = m.w.pal ? 1 : M[fitId(i, j, inv[i], L.w ? m.f0 & 1 : 0)]; return a + (v === 0 ? 1 : v === .5 ? .1 : 0); }, 0); // f0: 卓が始まった時の姿(注文は、そこからのちがいで決まっている)
}
function fitPlan(key, ord, inv) { // 届かない注文があれば、どの玉をどの客が待つか(と、さかさにするか)を組みかえる
  let n = fitBad(key, ord, inv), best = [ord, inv];
  for (let k = 0; k < 80 && n; k++) {
    const o = shuffle(ord.slice()), v = LAY[key].d ? inv : inv.map(() => (rnd() < .5 ? 1 : 0));
    if (!LAY[key].d && G.ms.some(m => !m.w.pal) && !v.some((x, i) => x && !G.ms[i].w.pal)) continue; // さかさにする注文を、必ず1つは残す
    const b = fitBad(key, o, v);
    if (b < n) { n = b; best = [o, v]; }
  }
  return best;
}
const EASY = { 1: ['x8', 'b2'] /* x8 は、どちらの注文でも1打で届く。b2 は正面が板で、そのままの注文だと2反射か2打がいる */, 2: ['x13', 'a2'], 3: ['y1', 'b3'] }; // 同じ卓で続けて負けた時に入れかえる、やさしい卓(客の数ごと)。助けになる卓なので、これも先に点検しておく
const fitNg = k => !!FIT[k] && Object.values(FIT[k]).includes(0); // 点検で、届かない注文が1つでも見つかった卓か(まだ調べていない卓は、false)
const fitOk = k => !!FIT[k] && !(fitJ && fitJ.k === k) && Object.values(FIT[k]).every(v => v === 1); // 点検がすんで、全部の注文が届くと分かった卓か
const easyOf = own => { const l = EASY[LAY[own].h.length].filter(k => k !== own); return l.find(fitOk) || l.find(k => !fitNg(k)) || l[0]; }; // 助けの卓は、点検で全部届くと分かった物を先に選ぶ
function fitNext() { // 調べる順番を決める: このあとに出る卓、いまの卓、次の夜の卓。注文を組みかえられるのは出す前だけなので、もう出ている卓より、次の卓を急ぐ
  const l = [], add = (n, from = 0) => { const N = NIGHTS[n]; if (N) for (let i = from; i < N.t.length; i++) { l.push(N.t[i]); if (cleared(n) && N.sw && N.sw[i]) l.push(N.sw[i]); } };
  if (G.demo) { const n = nextNight(); add(n); add(n + 1); }
  else if (G.mode === 'endless') l.push(...shuffle((G.pool || []).slice()), G.key);
  else { add(G.night, G.ti + 1); l.push(G.key, ...EASY[1], ...EASY[2], ...EASY[3]); add(G.night + 1); add(G.night); }
  fitQ = l.filter((k, i) => LAY[k] && LAY[k].h.length && LAY[k].m.length && !FIT[k] && !fitErr[k] && l.indexOf(k) === i);
}

/* ---------- 一撃の間 ----------
   番号から盤面を自動で作り、全方向に試し打ちして「本当に解ける」と確かめた問題だけを出す */
function dice(s) {
  s >>>= 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const YU = 1000; // simOneの答えに足す「点々つきで届いた」の印
function simOne(g, a, path) { // 全力で角度aに打つ。届いたら反射の数(点々つきなら+YU)、だめなら-1
  const keep = G, q = g.holes[0], m = { x: g.px, y: g.py, vx: Math.cos(a) * 1020, vy: Math.sin(a) * 1020 };
  let t = 0, n = 0, yu = 0, res = -1;
  const cb = (k, s, x, y, sp) => { if (sp < 18) return; if (k === 'd') yu ^= 1; if (isMir(k)) n++; if (k === 'c' && s) s.dead = true; };
  for (const s of g.segs) s.dead = false;
  G = g;
  try {
    for (let i = 0; i < 1500; i++) {
      t += H;
      for (const s of g.segs) if (!s.dead && (s.rot || s.mx)) moveSeg(s, t);
      phys(m, H, cb);
      if (path && i % 5 === 0) path.push([m.x, m.y, n & 1]);
      if (Math.hypot(q.x - m.x, q.y - m.y) < HR * .74) { res = n + yu * YU; break; }
      if (!m.vx && !m.vy) break;
    }
  } finally { G = keep; }
  return res;
}
function segGap(s, x, y) { // 板と点の距離(動く分も見こむ)
  const dx = s[2] - s[0], dy = s[3] - s[1], o = s[5] || {}, mx = o.mx || 0, cx = (s[0] + s[2]) / 2, cy = (s[1] + s[3]) / 2, h = Math.hypot(dx, dy) / 2;
  if (o.rot) return Math.hypot(x - cx, y - cy) - h;
  const t = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(Math.max(0, Math.abs(x - s[0] - dx * t) - mx), y - s[1] - dy * t);
}
const pzLv = id => (id >= DAY ? 20 : id);
function* makePz(id, lv) {
  const rest = id < DAY && lv >= 9 && lv % 5 === 4; // 第10問から5問ごと(10, 15, 20…)は、ねらいの幅が広い、ひと息つける問題。むずかしい問題ばかりが続かないように
  const from = id < DAY ? save.pz[id] | 0 : 0, tol = (lv < 3 ? 1.1 : rest ? .9 : lv < 10 ? .6 : .4) * Math.PI / 180; // tol: 答えの向きから、これだけずれても届く問題だけを出す。はじめの3問は、ねらいの幅を広く
  const lo = lv < 3 ? 1 : lv < 12 ? 1 + lv % 2 : 2, hi = lv < 2 ? 1 : lv < 10 ? 2 : lv < 22 ? 3 : 4, maxS = rest ? 16 : Math.round(14 - 8 * Math.min(1, lv / 30));
  let best = null;
  for (let k = from; k < from + 60; k++) {
    const d = dice((id % 1e6) * 977 + k * 131 + 7), r = (a, b) => a + d() * (b - a);
    const L = { b: '', h: [[Math.round(r(65, 295)), Math.round(r(110, 300))]], m: [[Math.round(r(60, 300)), Math.round(r(400, 452))]], s: [], g: [], fix: 1 };
    const [hx, hy] = L.h[0], [px, py] = L.m[0];
    if (Math.hypot(hx - px, hy - py) < 170) continue;
    const nm = lv < 4 ? 1 + (d() < .5 ? 1 : 0) : 1 + Math.floor(r(0, 3)), sd = [0, 1, 2, 3].map(i => [d(), i]).sort((a, b) => a[0] - b[0]).slice(0, nm).map(a => a[1]);
    L.b = [0, 1, 2, 3].map(i => (sd.includes(i) ? 'm' : 'w')).join('');
    const ns = lv < 1 ? 0 : 1 + Math.floor(r(0, Math.min(3.4, 1 + lv / 9)));
    for (let i = 0; i < ns * 8 && L.s.length < ns; i++) {
      const x = r(70, 290), y = r(90, 385), a = Math.floor(r(0, 8)) * Math.PI / 8, h = r(32, 62), kr = d(), mr = d(), sg = d() < .5 ? -1 : 1;
      const s = [x - Math.cos(a) * h, y - Math.sin(a) * h, x + Math.cos(a) * h, y + Math.sin(a) * h, kr < .32 ? 'w' : lv >= 9 && kr > .8 ? 'c' : 'm', {}];
      if (lv >= 16 && mr < .3) s[5] = mr < .16 ? { rot: sg * r(.8, 1.5) } : { mx: r(35, 60), sp: r(1, 1.5) };
      if (Math.min(s[0], s[2]) - (s[5].mx || 0) < 22 || Math.max(s[0], s[2]) + (s[5].mx || 0) > 338) continue;
      if (segGap(s, hx, hy) < 50 || segGap(s, px, py) < 42) continue;
      if (L.s.some(o => Math.hypot((o[0] + o[2]) / 2 - x, (o[1] + o[3]) / 2 - y) < 95)) continue;
      L.s.push(s);
    }
    if (lv >= 6 && d() < .3) L.g.push([r(80, 280), r(150, 360), r(34, 50)]);
    L.d = [];
    if (lv >= 8 && d() < .4) { // 湯気つきの問題:点々をつけて届ける
      const x = r(75, 285), y = r(150, 380), q = r(38, 52);
      if (Math.hypot(x - px, y - py) > q + 8 && Math.hypot(x - hx, y - hy) > q + 24 && !L.g.some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + q)) L.d.push([x, y, q]);
    }
    const yu = L.d.length ? YU : 0;
    const g = { mode: 'ichi', b: L.b.split(''), segs: L.s.map(a => mkSeg(a, false)), goo: L.g, dots: L.d.map(a => mkDot(a, false)), fog: -1, holes: [{ x: hx, y: hy }], px, py };
    const sols = [];
    for (let i = 0; i < 240; i++) { const a = i * TAU / 240, n = simOne(g, a); if (n >= 0) sols.push([a, n]); if (i & 1) yield; /* 2回ごとに区切る。ねらう前の待ち時間に裏で作るので、まとめて打つと、古いスマホで引っかかる */ }
    for (let n = hi; n >= lo; n--) {
      const good = x => x >= yu + n && (yu || x < YU) && (x - yu - n) % 2 === 0, ok = sols.filter(s => good(s[1]));
      if (!ok.length || ok.length > maxS) continue;
      for (const s of ok) {
        if (good(simOne(g, s[0] - tol)) && good(simOne(g, s[0] + tol)) && (tol < .012 || (good(simOne(g, s[0] - tol / 2)) && good(simOne(g, s[0] + tol / 2))))) { /* 幅の広い問題では、その間の向きも確かめる(「いまだ、離せ!」と出たのに外れる、をなくす) */ if (id < DAY) { save.pz[id] = k; store(); } return { L, g, need: n, yu: yu ? 2 : 0, a: s[0], tol, tries: 0 }; }
        yield;
      }
    }
    if (!best) { const s = sols.find(q => q[1] % YU > 0); if (s) best = { L, g, need: s[1] % YU, yu: s[1] >= YU ? 2 : 0, a: s[0], tol, tries: 0 }; }
  }
  return best || spare();
}
function spare() { // 万一作れなかった時の予備
  const L = { b: 'wmww', h: [[180, 150]], m: [[180, 420]], s: [], g: [], fix: 1 };
  return { L, g: { mode: 'ichi', b: L.b.split(''), segs: [], goo: [], fog: -1, holes: [{ x: 180, y: 150 }], px: 180, py: 420 }, need: 1, a: Math.atan2(-135, 151), tol: .01, tries: 0 };
}
function ask(id) { if (!PZC[id] && !(job && job.id === id)) job = { id, gen: makePz(id, pzLv(id)) }; }
function pump(ms) {
  if (!job) return;
  const t0 = performance.now();
  try {
    do { const r = job.gen.next(); if (r.done) { PZC[job.id] = r.value; job = null; return; } } while (performance.now() - t0 < ms);
  } catch (e) { PZC[job.id] = spare(); job = null; }
}
function loadIchi() {
  const id = G.night, pz = PZC[id], day = id >= DAY;
  Snd.mood(-5, .24, 3);
  if (!pz) {
    LAY.pzw = { b: 'wwww', h: [], m: [], s: [], fix: 1 };
    build('pzw', { tier: 1, inv: 0, alt: 0, easy: true });
    G.phase = 'think'; G.pz = null; ask(id); say('店主が問題を考えている…', '鏡を並べては、うなっている。');
    return;
  }
  LAY.pz = pz.L;
  build('pz', { tier: day || id > 24 ? 3 : id > 9 ? 2 : 1, inv: 0, alt: .4, easy: true });
  const q = G.holes[0];
  q.form = G.ms[0].form ^ (pz.need & 1) ^ (pz.yu | 0); q.tip = 0;
  G.pz = pz; G.need = pz.need; G.hint = false; G.pt = .8;
  G.title = day ? '今日の一問' : `第${id + 1}問`; G.sub = `鏡で${pz.need}回以上はね返して届ける`;
  say(id ? `鏡で${pz.need}回以上、はね返して届けよう` : '1打だけで届ける「一撃の間」', G.dots.length ? '湯気をくぐると点々がつく。もう一度くぐると取れる。' : '打つまで時間は止まっている。やり直しは何度でも。');
  if (!Object.keys(save.ic).length && !G.dots.length) say('玉を引っぱって離すと、逆むきに飛ぶ', `1打だけで、鏡に${pz.need}回以上当ててから口へ。やり直しは何度でも。`);
  G.tipM = G.msg;
  if (!day && id + 1 < PZN) ask(id + 1);
}
function missIchi(a, b) { // はずれ:すぐ元の形にもどす
  const m = G.ms[0], left = 3 - G.pz.tries;
  burst(m.x, m.y, 8, '#fff', 90);
  m.cap = null; m.sc = 1; m.x = m.sx; m.y = m.sy; m.vx = m.vy = 0; m.form = m.prev = m.sf; m.cnt = 0; m.strokes = 0; m.anim = 0; m.din = undefined;
  G.t = 0; G.segs = G.pz.L.s.map(s => mkSeg(s, false)); G.phase = 'aim'; spinT = 0;
  say(a, b || (left > 0 ? `点線は、さっきの軌道。ヒントまで、あと${left}回。` : '左上の「ヒント」で、答えの道が見える。'));
}
function whyIchi(m) { // 一撃の間で届かずに止まった時、次に何を変えればいいかを1つだけ伝える
  if (!m) return '口まで届かなかった';
  if (m.cnt < G.need) return m.cnt ? `反射は${m.cnt}回。あと${G.need - m.cnt}回たりない` : '鏡に当たらずに止まった';
  return match(m, G.holes[0]) ? '姿は注文どおり。口まで届かなかった' : `「${m.w.f[m.form].n}」の姿で止まった`;
}
function winIchi() {
  const id = G.night, day = id >= DAY, n = G.pz.tries, md = n <= 1 ? 3 : n <= 3 ? 2 : 1;
  let gain = 0, more = '';
  if (day) {
    const t = id - DAY;
    const pre = ymd(new Date(Math.floor(t / 1e4), Math.floor(t / 100) % 100 - 1, t % 100 - 1)); // この問題の、前の日。いまの時刻から数えると、夜の0時をまたいで解いた時に、連続の記録が切れてしまう
    if (save.day.d !== t) { save.day = { d: t, s: save.day.d === pre ? save.day.s + 1 : 1 }; gain = 60 + 20 * md; }
    more = `${save.day.s}日つづけて正解中。`;
  } else { const old = save.ic[id] || 0; if (md > old) { save.ic[id] = md; gain = (md - old) * 15; } }
  save.g += gain; store(); G.pz.tries = 0; G.pt = 2.4;
  const gold = Object.values(save.ic).filter(v => v === 3).length;
  if (gold >= 10) award('g10');
  if (gold >= 30) award('g30');
  sfx('medal', md);
  float(180, openY('金メダル!', 26, [350, 400, 440], G.holes[0]), ['', '銅', '銀', '金'][md] + 'メダル!', ['', '#e8a878', '#dfe9ef', '#ffd35a'][md], 26);
  F[F.length - 1].w = .35; // 「一撃!」を先に読ませ、メダルの音と同時に出す
  say(`${n}打目で成功! ${['', '銅', '銀', '金'][md]}メダル${gain ? ` +${gain}G` : ''}`, more || (md < 3 ? '1打目で決めると金メダル。' : gain && gold < 30 && gold !== 10 ? `迷いのない一撃。金メダルあと${(gold < 10 ? 10 : 30) - gold}つで称号。` : '迷いのない一撃だった。'));
}

const TIPS = {
  g1: ['湯気をくぐると、点々がつく', 'フタはブタ、コマはゴマ。鏡がなくても別のモノに!'],
  g2: ['鏡でさかさ、湯気で点々', '注文の点々「゛」をよく見て。もう一度くぐると取れる。'],
  g3: ['湯気が2か所。まん中は、すきま', '点々がいらない玉は、すきまを通して上の鏡へ。'],
  g4: ['湯気がゆれている', '重なるまで待ってもいいし、よけてもいい。'],
  x7: ['湯気と、回る鏡', '点々とさかさ、両方そろえて口へ。'],
  a1: ['「ツナ」をさかさに読むと「ナツ(夏)」', ''], /* はじめの画面は読む物が多いので、1行だけ。「引っぱって、離す」は玉のそばの指のお手本が、当てる鏡と行き先は案内帯が伝える */
  a2: ['鏡に1回でさかさま、2回で元どおり', ''], /* 2卓目は、案内帯が次にすることを伝えるので、ここは1行だけ(同時に読む文字を減らす) */
  a3: ['木の壁では、名前は変わらない', ''], /* 「上の鏡に当てて」は案内帯が言うので、ここは1行だけ */
  a4: ['まん中の鏡は、両面つかえる', '金の「×2」の玉は、1打で決めると得点2倍!'],
  b1: ['上と下が鏡', '黄色い札の条件をみたすと、チップがもらえる。'],
  c1: ['鏡が回っている', '点線は、鏡の動きも計算ずみ。緑になったら離そう。'],
  c2: ['鏡が左右に動いている', 'うすい影は、玉が当たる時の鏡の場所。'],
  c3: ['紫のぬめりは、玉が遅くなる', 'よけるか、強めに飛ばそう。'],
  d1: ['ひびの鏡は、1回で割れる', '割れたあとは、そこが道になる。'], /* 「漢字だけの注文」は、次の2卓目から(KANTIP)。1卓に、新しいことは1つだけ */
  e4: ['割れ鏡は、割る順番がだいじ', '割れたあとは、そこが道になる。'],
  f1: ['くぐり鏡は、もう片方から出る', '出る時に1回さかさま。向きと速さは、そのまま。'],
  w1: ['さかさの玉は、風と逆へ流される', 'おもての玉は金、さかさの玉は紫の矢印のほうへ。'],
  w2: ['横風がふいている', '上の口は、板のかげ。横のわくで、はね返して入れよう。'],
  w3: ['左と右で、風むきが反対', 'さかさにするなら、先に下の鏡へ打って、はね返そう。'],
  w4: ['回る鏡と、口の手前の横風', '点線は、風も鏡の動きも計算ずみ。よく見て離そう。'],
  x13: ['玉突きで届けると、得点3倍!', '別の玉で押して、口へ。細い点線が、押された玉の道。'],
  x12: ['まん中に、風の通り道', '金はおもて、紫はさかさの玉が流される向き。'],
  f3: ['くぐり鏡が2組', '同じ色どうしがつながっている。'],
  b2: ['正面は板。左右の鏡から回りこめ', '反射が多いほど、得点の倍率が上がる。'],
  b4: ['ななめの鏡が2まい', '当てる場所しだいで、飛ぶ向きが大きく変わる。'],
  b3: ['口が3つ。入れやすい客からどうぞ', 'ななめの鏡でも、名前はさかさまになる。'],
  c4: ['回る鏡が2まい、逆まわり', '点線が緑になる瞬間を待って、離そう。'],
  d2: ['2まいの鏡が、じょうごの形', '下のすきまからも、上の鏡からも入れる。'],
  d4: ['回る鏡と、ひびの鏡', 'ひびの鏡を先に割ると、まっすぐ上への道があく。'],
  d3: ['まん中の口は、下からがねらいめ', 'さかさにするなら、下のほうで横の鏡に当ててから。'], /* 板の間や、まん中の客の上を通す道は、せまい。横のわくの鏡で先に姿を変えて、下から打ち直すのが確実 */
  e2: ['四方が、ぜんぶ鏡', '上の口は、回る木の板のかげ。わきから回りこもう。'],
  e1: ['口が3つ。四方は、ぜんぶ鏡', '何回当たるかを数えて打とう。奇数ならさかさま。'],
  e3: ['下のわくだけは、木', '回る鏡に当たっても、さかさまになる。'],
  f2: ['くぐり鏡と、わくの鏡', '両方を1回ずつなら、名前は元にもどる。'],
  f4: ['くぐり鏡と、回る鏡', '上と下のわくも鏡。何回さかさになるか数えよう。'],
  y1: ['まん中の口は、板のかげ', '左右の鏡ではね返して、横から入れよう。'],
  y2: ['湯気のカーテン', '上へ飛ばすと点々がつく。さかさにもするなら、先に下の鏡へ。'],
  y3: ['湯気は2つ。まん中に、すきま', '点々がいらない時は、すきまか、わくの近くを通そう。'],
  y4: ['立てた鏡が、左右に動いている', 'どちらの面に当たっても、さかさまになる。'],
  y5: ['上の口は、板のかげ', '上の鏡ではね返すか、横の鏡から回りこもう。'],
  y6: ['板で、上へは行き止まり', 'くぐり鏡が、ただひとつの通り道。向きは、入った時のまま。'],
  y7: ['上と下で、風むきが反対', 'おもての玉は金、さかさの玉は紫の矢印のほうへ流される。'],
  x1: ['十字の板が、じゃまをする', '左右の鏡を使って、わきから回りこもう。'],
  x3: ['上下に口が2つ', 'ひびの鏡は、1回で割れる。割れたあとは、道になる。'],
  x4: ['四方が鏡。まん中の鏡は回る', '何回当たるかを数えて打とう。奇数ならさかさま。'],
  x5: ['上のわくと下のわくが鏡', 'さかさにするなら、先に下の鏡へ。ひびの鏡は、1回で割れる。'],
  x8: ['客は1人、玉は2つ', '注文に合う玉は1つだけ。名前をよく見て選ぼう。'],
  x9: ['回る鏡が2まい、同じむき', '左右のわくも鏡。点線が緑になったら離そう。'],
  x10: ['ななめの鏡に、横から当てる', 'まっすぐ上へ飛んでいく。まん中の鏡にも注意。'],
};
/* 負けが続いて「やさしい卓」に入れかわった時(G.res)だけのコツ。x13 のふだんのコツ(玉突き)は難しい技なので、助けになるほうを出す。ない卓は TIPS のまま */
const EZTIP = {
  a2: ['左右のわくが鏡', '1回当てればさかさま。もう注文どおりなら、そのまま口へ。'],
  x13: ['上と下のわくが鏡', 'さかさにするなら、どちらかに1回だけ当てて、口へ。'],
};
const tipNow = () => (G.res && EZTIP[G.key]) || TIPS[G.key];
const KANTIP = ['注文の札が、ここから漢字だけ', '1回まちがえると、読みも出る。絵もよく見て選ぼう。'];
const TENTIP = ['右下の丸は「天地返し」', '鏡に当てるとたまる。満タンで押すと、玉が全部さかさま。'];
function tipOf(key) { // 無限営業: その卓でいちばん大事なひとこと。なければnull
  if (G.por.length && !save.lab.p) return TIPS.f1; // くぐり鏡をまだ見ていない人には、卓のコツより先に、効き目を伝える
  if (G.wind.length && !save.lab.w) return TIPS.w1;
  if (TIPS[key] && key[0] !== 'a') return TIPS[key];
  const has = f => G.segs.some(f);
  return G.wind.length ? TIPS.w1 : G.por.length ? TIPS.f1 : G.dots.length ? TIPS.g2
    : G.ms.length > G.holes.length ? ['客より玉が多い!', '注文に合う玉は1つだけ。名前をよく見て選ぼう。']
    : has(s => s.rot) ? TIPS.c1 : has(s => s.mx) ? TIPS.c2 : has(s => s.k === 'c') ? ['ひびの鏡は、1回で割れる', '割れたあとは、そこが道になる。'] : null;
}

/* 1卓目で負けると「この卓からつづける」が出ないので、同じ夜の1卓目で続けて負けた回数を別に数える。1回で助けが早く出て、2回でやさしい卓に入れかわる。1卓目を片づけたら0にもどる */
const ct0 = { n: -1, c: 0 };
const lost0 = () => (G.mode === 'night' && G.night > 0 && ct0.n === G.night ? ct0.c : 0);
/* ボスで負けて「つづける」を押した回数ごとの、ボスの体力(倍)。7回目からは、どのボスも体力1になる(build で1より下にはしない)。1反射を1回当てれば倒せるので、だれでも必ず先へ進める。点検ページ(check.js)も、これを使う */
const HURT = [1, .8, .65, .5, .35, .25, .15, .07];
function startRun(mode, night) {
  toasts = toasts.filter(q => !q.r); // 結果画面で伝えた称号は、次の営業でくり返さない
  G = { mode, night: night || 0, ti: 0, k: 0, score: 0, combo: 0, missed: false, hearts: 3 + up('heart'), maxH: 3 + up('heart'), news: 0, flips: 0, best: 0, oneN: 0, msg: ['', ''], over: false, last: '', wrong: [], tips: 0, pk: {}, ev: '', lastEv: '', ki: 0, served: [], eat: [], sb: save.best };
  G.goal = mode === 'endless' ? save.best : mode === 'night' && cleared(0) ? NIGHTS[G.night].goal : 0; // 得点の下の棒: 本編は★の目標、無限営業は自分の最高点(はじめての第1夜では出さない)
  if (mode === 'ichi') loadIchi(); else { loadTable(); if (mode === 'night') { const N = NIGHTS[G.night]; G.title = N.name; G.sub = G.res ? '店主が、やさしい卓に入れかえた' : lost0() ? '今度は、店主の助けが早く出る' : `第${G.night + 1}夜 ― ${N.sub}`; if (lost0()) G.fail = 1; } if (!calm) { G.nor = G.born; G.pt = 1.45; Snd.noren(); } } // nor: のれんを上げる卓の印(1卓目だけ)
  show(null);
}
function loadTable() {
  const bossy = G.mode === 'night' ? G.ti >= NIGHTS[G.night].t.length : G.k % 6 === 5;
  Snd.mood([0, 3, -2, 5, -4, 7][(G.mode === 'night' ? G.night : G.k) % 6], bossy ? .15 : .21, bossy ? 2 : [0, 1, 4, 5, 6, 7, 8, 9][(G.mode === 'night' ? G.night : Math.floor(G.k / 6)) % 8]); // 曲は夜ごとに1つ(audio.js の SONGS)。無限営業では、景色(sceneNo)といっしょに、ボスをこえるたびに変わる
  if (G.mode === 'night') {
    const N = NIGHTS[G.night];
    if (G.ti === 1) ct0.c = 0; // 1卓目を片づけた
    if (G.ti < N.t.length) {
      const own = N.t[G.ti], res = G.res = (G.ctI === G.ti && G.ctN >= 2) || (!G.ti && lost0() >= 2) ? easyOf(own) : ''; // 同じ卓で2回閉店したら、客の数が同じ、やさしい卓に入れかえる(どの卓でも、必ず先へ進めるように)
      const alt = cleared(G.night) && N.sw && N.sw[G.ti], swap = !res && !!(alt && LAY[alt] && !fitNg(alt) /* 届かない注文が見つかった卓には、入れかえない */ && rnd() < .6), key = res || (swap ? alt : own); // クリアした夜をもう一度遊ぶ時は、ときどき別の卓に入れかわる
      const kan1 = G.night === 4 && !cleared(4); // はじめての第5夜: 1卓目は、ひびの鏡だけを見てもらう。漢字だけの注文は、2卓目から
      build(key, { tier: N.tier, inv: N.inv, alt: N.alt, kan: N.kan && !(kan1 && !G.ti) && !res /* やさしい卓では、注文に読みも出す */, easy: G.night === 0 && G.ti < 2, notip: rookie() || (G.night > 1 && G.ti < 2 && !cleared(G.night)), /* チップは、説明の出る第2夜から。はじめて来た夜の2卓目までは休み(新しいしかけだけを見てもらう) */ first: key === 'a1' });
      G.title = `${G.ti + 1}卓目`; G.sub = swap ? '今夜は、別の卓' : `客${G.holes.length}人 ・ ${G.st}打まで`; /* 夜の名前は左上に出ているので、ここには、この卓の目当てを書く */
      if (rookie() && G.ti === 3 && !G.cured) { G.cured = true; if (G.hearts < G.maxH) { G.hearts++; sfx('tip'); G.sub = '練習おわり。ハートが1コ回復'; } } // はじめての第1夜では、練習の3卓で減ったハートを1コもどす(のこり1コのまま、助けのない卓とボスへ進ませない)
      const ten = G.night === 1 && G.ti === 2 && !save.ach.ten; // 「天地返し」の丸がはじめて出る卓で、使い方を伝える
      const kanT = kan1 && G.kan && !G.kanT; if (kanT) G.kanT = true; // 漢字だけの注文の説明は、はじめて出る卓で1回だけ(「つづける」でやり直す時は、その卓のコツを出す)
      say(...(ten ? TENTIP : kanT ? KANTIP : tipNow() || ['いらっしゃいませ', N.sub + '。']));
    } else {
      const bs = BOSSES[N.boss];
      const hurt = G.ctI === G.ti ? Math.min(G.ctN, HURT.length - 1) : 0; // このボスで負けて「つづける」を押した回数。負けるたびに、ボスの体力が HURT のとおりに減った所から始まる(どのボスでも、必ず先へ進めるように)
      build(bs.lay, { tier: N.tier, inv: 1, alt: .5, hpx: HURT[hurt] }, bs);
      G.title = bs.name; G.sub = hurt ? `さっきの傷で、体力${bs.hp}→${G.boss.max}` : bs.k; say(`${bs.name}「${bs.intro}」`, bs.tip);
    }
  } else {
    const k = G.k, tier = clamp(1 + Math.floor(k / 4), 1, 3);
    if (k % 6 === 5) {
      const n = Math.floor(k / 6), bs = BOSSES[n % BOSSES.length];
      build(bs.lay, { tier, inv: 1, alt: .5, hpx: 1 + Math.floor(n / BOSSES.length) * .6 }, bs);
      G.title = bs.name; G.sub = bs.k; say(`${bs.name}「${bs.intro}」`, bs.tip);
    } else {
      const lv = clamp(Math.floor(k / 3), 0, NIGHTS.length - 1), pool = [];
      for (let i = Math.max(0, lv - 2); i <= lv; i++) pool.push(...NIGHTS[i].t);
      const ex = EXTRA.slice(0, lv * 3 + 2);
      if (k >= 2) pool.push(...ex, ...(ex.length < 9 ? ex : [])); // 本編にはあまり出ない卓を、出やすく
      const rc = G.rc = G.rc || [], ok = pool.filter(x => x !== 'a1' && !rc.includes(x)); // rc: 最近の5卓。同じ卓が、すぐにまた出ないように
      G.pool = pool.filter(x => x !== 'a1');
      const seen = ok.filter(x => FIT[x] && !(fitJ && fitJ.k === x)); // 点検のすんだ卓が4つ以上あれば、その中から出す(調べる順番は毎回ちがうので、かたよらない)
      const key = pick(new Set(seen).size > 3 ? seen : ok.length ? ok : pool.filter(x => x !== G.last && x !== 'a1'));
      rc.push(key); if (rc.length > 5) rc.shift();
      const K = LAY[key], nov = (K.p && !save.lab.p) || (K.d && !save.lab.d) || (K.w && !save.lab.w) || (k === 12 && !cleared(4)); // まだ見たことのないしかけの卓や、注文がはじめて漢字だけになる卓では、特別な卓を重ねない
      const ev = !nov && (k === 4 || (k > 4 && rnd() < .42)) /* 3卓目のあとは、はじめてのお札えらび。同じ時に2つ覚えさせない */ ? pick(Object.keys(EVS).filter(x => x !== G.lastEv && (save.bestK >= 5 || k > 6 || x === 'gold' || x === 'moon'))) /* はじめての時は、得をするだけの卓から */ : ''; // ときどき特別な卓
      G.last = key; if (ev) G.lastEv = ev;
      build(key, { tier, inv: .65, alt: .4, kan: k >= 12, ev });
      G.title = `${k + 1}卓目`; G.sub = ev ? EVS[ev][0] : `客${G.holes.length}人 ・ ${G.st}打まで`;
      if (ev) { G.pt = 1.4; say(`${EVS[ev][0]}!`, EVS[ev][1]); }
      else if (k < 2 && !cleared(1) && G.holes.some(q => q.tip || q.one)) say('黄色い札は、チップの条件', 'みたして届けると、得点がふえる。'); // 第2夜より先に無限営業へ来た人は、まだチップの説明を見ていない
      else if (k === 2 && kiNew()) say(...TENTIP);
      else if (k === 12 && !cleared(4)) say(...KANTIP); // 第5夜より先にここまで来た人は、まだ説明を見ていない
      else if (tipOf(key)) say(...tipOf(key));
      else say('いらっしゃいませ', k ? '3卓ごとにお札を1枚えらべる。6卓ごとにボスが来る。' : '閉店時間は、ハートがなくなった時。');
    }
  }
  G.tipM = G.msg; G.okM = null; // tipM: この卓のコツ(ボスなら、登場のせりふと弱点)。打った時に、古くなった文のかわりに出す(shoot)
  fitNext();
}
/* 無限営業: 3卓ごとに、お札を3枚の中から1枚えらぶ */
function offer() {
  const plain = Math.max(save.bestK, G.k) < 7 && ['mir', 'aim', 'oil', 'suck', 'stroke', 'mamori', 'heal']; // はじめの2回は、読めばすぐ分かるお札だけ(一度に覚えることを減らす)
  const pool = shuffle(PERKS.map((p, i) => i).filter(i => { const p = PERKS[i]; return (!plain || plain.includes(p[0])) && pk(p[0]) < p[4] && (p[0] !== 'heal' || G.hearts < G.maxH) && (p[0] !== 'deal' || G.hearts > 1); })).slice(0, 3);
  if (!pool.length) { loadTable(); return; }
  G.phase = 'perk'; G.pkT = T;
  $('pkhead').textContent = `${G.k}卓こなした / ${G.score.toLocaleString()}点 / ハート${G.hearts}${G.healed ? '(ボス撃破で+1)' : ''}`;
  // なれないうちは、まよわず選べるように、効き目の分かりやすい1枚に「おすすめ」と書く
  const has = id => pool.some(i => PERKS[i][0] === id), adv = save.bestK >= 12 ? '' : (G.hearts < 2 && has('heal') ? 'heal' : ['mamori', 'aim', 'stroke', 'suck'].find(has));
  $('plist').innerHTML = pool.map((i, n) => { const p = PERKS[i], l = pk(p[0]); return `<button class="card fuda" style="animation-delay:${n * .08}s" data-a="perk" data-i="${i}"><span class="ic">${p[1]}</span><span class="t"><b>${p[2]}${l ? `(${l + 1}枚目)` : ''}</b><p>${p[3]}${p[0] === adv ? '。<strong>おすすめ</strong>' : ''}</p></span></button>`; }).join('');
  Snd.title(); show('perk');
}
function takePerk(i) {
  if (!G || G.phase !== 'perk' || T - G.pkT < .35) return; // 出た瞬間の押しまちがいを防ぐ
  const p = PERKS[i];
  G.pk[p[0]] = pk(p[0]) + 1;
  if (p[0] === 'heal') G.hearts = G.maxH;
  if (p[0] === 'deal') G.hearts = Math.max(1, G.hearts - 1);
  Snd.buy(); loadTable(); show(null);
}
const perkNames = () => (G && G.pk ? PERKS.filter(p => pk(p[0]) && p[0] !== 'heal').map(p => p[2] + (pk(p[0]) > 1 ? `×${pk(p[0])}` : '')) : []);
function startDemo() {
  G = { demo: true, mode: 'demo', score: 0, combo: 0, hearts: 3, maxH: 3, news: 0, flips: 0, msg: ['', ''], night: 0 };
  G.dt = B + R; G.db = FH - B - R;
  LAY.demo = { b: 'wmwm', h: [], m: [[80, 330], [280, 250]], s: [] }; // 見本の玉は2つだけ(情報をつめこまない)
  build('demo', { tier: 2, inv: 1, alt: .5, easy: true });
  const i = Math.floor(rnd(REG.length));
  G.host = { x: 180, y: 264, k: 1, c: i, eyes: REG[i].e, mood: 'wait', mt: 2, ph: 0 }; // 見本台のまん中で待つ常連さん。玉が当たると笑う
  G.dw = { a: WORDS[0].f[0], b: WORDS[0].f[1], t: T }; // 変身の札は、「ツナ → ナツ(夏)」から始める
  G.phase = 'demo'; G.pt = .2; Snd.mood(0, .21);
  fitNext();
}
function demoArea() { // 見本の玉は、説明文とボタンの間だけで転がす
  if (!G || !G.demo) return;
  const a = document.querySelector('.lead').getBoundingClientRect(), b = document.querySelector('.menu').getBoundingClientRect();
  if (!b.height) return;
  const top = clamp((a.bottom - oy) / S - FY + 12, B, FH - B), bot = clamp((b.top - oy) / S - FY - ((b.top - a.bottom) / S > 235 ? 20 : 12), B, FH - B); // 下の鏡とボタンの間をあける
  $('title').style.setProperty('--a', a.bottom + 'px'); $('title').style.setProperty('--b', b.top + 'px'); // 暗くするのは、文字とボタンの後ろだけ
  G.dt = top + R + 10; G.db = bot - R - 14; G.dy = G.dt + 12;
  if (G.db - G.dt > 98) { G.dt += 42; G.dy = top + 17; } // 高さに余裕があれば、変身の札は上の鏡の外に置く(玉や、常連さんの顔と重ならない)
  G.dk = G.dy < G.dt - R; // 変身の札を、玉の通らない所に置けたか。置けた時は、札をいつも1つ出しておく(drawDemoWord)
  $('title').classList.toggle('noex', G.dk); // 札が例を見せているので、説明文の「ツナ→ナツ(夏)」は省く(同じことを2か所に書かない)
  G.dn = G.db - G.dt < 56; // せまい画面では見本を出さない
  if (G.dn) G.db = G.dt + 64;
  if (G.host) { G.host.y = (G.dt + G.db) / 2; G.host.k = clamp(((G.db - G.dt) / 2 - R - 17) / 54, .74, 1); } // なるべく、帽子の上やひげの下を玉が通れる大きさにする
}
const HOSTB = [[0, 0, 44], [0, -22, 32], [0, 21, 30]]; // タイトルの常連さんに玉が当たる範囲 [横, 高さ, 半径]。体・頭・あごの3つの円。体は、玉が顔のすぐ横に重なって見えないよう広めに取る
const HOSTK = HOSTB.concat([[30, -34, 11]]);           // はちまきの結び目や、リボンのある人は、その分も
function say(a, b, keep) { if (G) { G.msg = [a, b || '']; G.mt = 0; G.mn = 0; G.hl = keep || 0; G.late = null; } } // keep: ほかの玉の説明で上書きさせない秒数(次に打てば、すぐ終わる)
function sayFlip(m, a, b) { // 変身の説明。つづけて反射した時は、読む間もなく入れかわらないよう、前の文を0.6秒は残す。その間に来た文は、いちばん新しいものだけを後で出す(update)
  if (G.phase === 'roll' && m.cnt > 1 && G.mt < .6 && save.seen[m.w.f[m.form].n]) G.late = [a, b]; else say(a, b);
}
/* 注文の姿に変わった瞬間、その客がぴょんと跳ねて玉を見る。注文とちがう姿に変わると、しょんぼりする。文字を読まなくても、いま入れてよいかが分かる(見た目だけ) */
function cheer(m) {
  if (m.w.pal) return;
  for (const q of G.holes) {
    if (q.done || q.busy || q.w !== m.w) continue;
    if (q.form === m.form && m.cnt >= (G.need || 0)) { q.hp = T; q.jt = T + .7; q.jv = .8; q.jq = m; }
    else if (q.form === m.prev) { q.jt = T + .7; q.jv = -.6; q.jq = m; }
  }
}
/* 待たせている客の、おなかが鳴る(見た目と音だけ。急かす時間切れはない)。文字は、顔の下があいている時だけ出す */
function growl() {
  const l = G.holes.filter(q => !q.done && !q.busy && q.mood === 'wait' && !(q.st > 0));
  if (!l.length) return;
  const q = pick(l), y = q.y + (q.tip || q.one || G.need ? 68 : 52);
  q.pk = .45; sfx('growl', q.c);
  if (teach() || F.length || q.low || y > FH - 24) return; // 最初の3卓では、文字を出すと指のお手本が消えるので、音とゆれだけ
  const band = G.bd && G.by !== undefined && y > G.by - 12 && y < G.by + 40;
  const wall = G.segs.some(s => { // 板の上に文字を重ねない
    if (s.dead) return false;
    if (s.rot || s.mx) return Math.abs(s.cx - q.x) < s.h + Math.abs(s.mx) + 30 && Math.abs(s.cy - y) < (s.rot ? s.h : 0) + 18;
    return Math.max(s.x1, s.x2) > q.x - 30 && Math.min(s.x1, s.x2) < q.x + 30 && Math.max(s.y1, s.y2) > y - 16 && Math.min(s.y1, s.y2) < y + 18;
  });
  if (band || wall || G.ms.some(m => !m.dead && Math.abs(m.x - q.x) < 62 && Math.abs(m.y - y) < 60) || G.holes.some(o => o !== q && Math.abs(o.x - q.x) < 80 && Math.abs(o.y - y) < 105 && o.y > q.y)) return;
  float(q.x, y, 'ぐぅ〜', '#ffe9b0', 15, 4);
}
const hush = () => G.phase === 'clear' || G.phase === 'over' || G.hl > G.mt; // 届いた・吐かれた時の説明を読んでもらっている間か

/* ---------- 物理 ---------- */
const inDot = m => { for (const d of G.dots) if ((m.x - d.x) ** 2 + (m.y - d.y) ** 2 < d.r * d.r) return d; return null; };
function phys(m, h, cb) {
  let v = Math.hypot(m.vx, m.vy);
  const yu = G.dots && G.dots.length > 0;
  if (yu && m.din === undefined) m.din = !!inDot(m);
  if (v > 0) {
    const o = G.demo ? 2 : gu('oil');
    let fr = v * (.55 - .08 * o) + 60 - 8 * o;
    for (const g of G.goo) if ((m.x - g[0]) ** 2 + (m.y - g[1]) ** 2 < g[2] * g[2]) fr = fr * 2.6 + 160;
    let w = null;
    if (G.wind) for (const q of G.wind) if (m.x > q.x && m.x < q.x + q.w && m.y > q.y && m.y < q.y + q.h) w = q;
    const wk = w ? clamp(1.6 - (m.wt || 0), 0, 1) : 0; // 風は、長く乗っていると弱まる(いつかは必ず止まる)
    let nv = Math.max(0, v - fr * h);
    if (nv < 10 && wk < .2) nv = 0;
    m.vx *= nv / v; m.vy *= nv / v;
    if (w) m.wt = (m.wt || 0) + h;
    if (wk >= .2) { const sg = m.form & 1 ? -wk : wk; m.vx += w.ax * sg * h; m.vy += w.ay * sg * h; } // さかさの玉は逆に流される
    m.x += m.vx * h; m.y += m.vy * h;
  }
  const bk = i => (G.demo ? 'm' : G.b[i] === 'm' ? (G.fog === i || G.fog2 === i ? 'f' : 'm') : 'w');
  const e = k => (k === 'w' || k === 'f' ? .84 : .97);
  const lo = B + R, hx = W - B - R, ly = G.demo ? G.dt : lo, hy = G.demo ? G.db : FH - B - R;
  let sp;
  if (m.x < lo) { m.x = lo; if (m.vx < 0) { sp = -m.vx; m.vx = sp * e(bk(3)); cb(bk(3), null, B, m.y, sp, 3); } }
  if (m.x > hx) { m.x = hx; if (m.vx > 0) { sp = m.vx; m.vx = -sp * e(bk(1)); cb(bk(1), null, W - B, m.y, sp, 1); } }
  if (m.y < ly) { m.y = ly; if (m.vy < 0) { sp = -m.vy; m.vy = sp * e(bk(0)); cb(bk(0), null, m.x, ly - R, sp, 0); } }
  if (m.y > hy) { m.y = hy; if (m.vy > 0) { sp = m.vy; m.vy = -sp * e(bk(2)); cb(bk(2), null, m.x, hy + R, sp, 2); } }
  for (const s of G.segs) {
    if (s.dead) continue;
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const t = clamp(((m.x - s.x1) * dx + (m.y - s.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const px = s.x1 + dx * t, py = s.y1 + dy * t, d = Math.hypot(m.x - px, m.y - py), rr = R + 5;
    if (d >= rr || d < 1e-6) continue;
    const nx = (m.x - px) / d, ny = (m.y - py) / d;
    m.x = px + nx * rr; m.y = py + ny * rr;
    const vn = m.vx * nx + m.vy * ny;
    if (vn < 0) {
      const k = 1 + e(s.k);
      m.vx -= k * vn * nx; m.vy -= k * vn * ny;
      cb(s.k, s, px + nx * 5, py + ny * 5, -vn, -1);
    }
  }
  if (yu) { // 湯気: 外から中へ入った時に1回だけ、点々がついたり取れたりする
    const d = inDot(m), was = m.din;
    m.din = !!d;
    if (d && !was && v > 0) cb('d', d, m.x, m.y, v, -1);
  }
  if (G.por && G.por.length) { // くぐり鏡: 中心へ向かって入った時だけ、相方から同じ向きで出る
    const q = Math.hypot(m.vx, m.vy);
    if (q > 30) for (const p of G.por) for (let i = 0; i < 2; i++) {
      const ax = p.x[i] - m.x, ay = p.y[i] - m.y, j = 1 - i;
      if (ax * ax + ay * ay > 225 || ax * m.vx + ay * m.vy <= 0) continue;
      m.x = p.x[j] + m.vx / q * 2; m.y = p.y[j] + m.vy / q * 2;
      cb('p', p, p.x[j], p.y[j], q, -1);
      return;
    }
  }
}
/* 口に届いたかを調べる。本番・点線・お手本で同じ計算を使う。
   吸いよせは、注文どおりの玉にだけ効く(まちがった玉まで吸うと、強化が損になるため)。最初の卓では少しだけおまけで吸う */
function reach(m, w, form, h) {
  const su = gu('suck') + (teach() && !G.ti ? 2 : 0);
  for (const q of G.holes) {
    if (q.done || q.busy) continue;
    const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy), s = su && w === q.w && form === q.form ? su : 0;
    if (s && d < HR * 2 && d > 1 && (m.vx || m.vy)) { m.vx += dx / d * s * 420 * h; m.vy += dy / d * s * 420 * h; }
    if (d < HR * .74 + s * 2) return q;
    if (d < 36 && G.mode !== 'ichi' && w === q.w && form === q.form && Math.hypot(m.vx, m.vy) < 150) return q; // 注文どおりの玉が、客の顔の上でのろのろしていたら、客のほうから食べに来る
  }
  return null;
}
function buzz(p) { // 手ごたえの振動(対応する端末だけ。音を消している時は振動もしない)
  try { if (Snd.on && G && !G.demo && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p); } catch (e) { /* 振動なしで続行 */ }
}
const isMir = k => k === 'm' || k === 'c' || k === 'p';
function dent(m, dx, dy, sp) { m.sa = Math.atan2(dy, dx); m.sq = Math.max(m.sq, clamp(sp / 650, 0, 1)); } // ぶつかった向きに、玉がぷにっとつぶれる(見た目だけ)
function onHit(m, k, s, x, y, sp, side) {
  if (sp < 18) return;
  if (k === 'd') { steam(m, s); return; }
  if (k === 'n') { // 号外の紙: 1回さえぎって、やぶれる
    s.dead = true; sfx('tear'); float(x, y, 'ビリッ', '#fff', 16);
    for (let i = 0; i < 16; i++) { const t = rnd(); part(lerp(s.x1, s.x2, t), lerp(s.y1, s.y2, t), rnd(-90, 90), rnd(-120, 30), rnd(.6, 1.2), i % 3 ? '#f1ead8' : '#a8a08c', rnd(4, 9), 1); }
    return;
  }
  if (k === 'p') {
    const i = s.x[0] === x && s.y[0] === y ? 1 : 0;
    sfx('warp'); burst(s.x[i], s.y[i], 10, PCOL[s.i % 2], 120); m.pn = (m.pn || 0) + 1;
    if (m.pn >= 3) award('por3');
  }
  const fl = G.demo ? .35 : 1; // タイトルでは何度も当たるので、光をおさえる
  if (s) s.fl = fl; else { G.bf[side] = fl; G.bp[side] = side % 2 ? y : x; }
  dent(m, x - m.x, y - m.y, sp);
  if (isMir(k)) flip(m, x, y);
  else if (sp > 40) { sfx('wood', clamp(sp / 500, .2, 1)); burst(x, y, 4, '#d9b27a', 95, Math.atan2(m.y - y, m.x - x)); if (k === 'f') float(x, y, '曇ってる…', '#c9d3d6', 12); }
  if (k === 'c' && s) { s.dead = true; s.at = (G.tk || 0) / REC; s.as = G.shots; /* 割れた時刻と、何打目か。「今夜の一打」の再現でも、ここで割れる */ sfx('crack'); for (let i = 0; i < 18; i++) { const t = rnd(); part(lerp(s.x1, s.x2, t), lerp(s.y1, s.y2, t), rnd(-120, 120), rnd(-150, 90), rnd(.5, 1), '#dff4ff', rnd(3, 8), 1); } }
}
function discover(n, lv) {
  const old = save.seen[n] || 0;
  if (!old) save.nw[n] = 1; // まだ図鑑で見ていない、新しい言葉
  if (old < lv) { save.seen[n] = lv; store(); }
  if (!old) { G.news++; const n = seenCount(), cl = CLOTH.find(s => s[0] === n); if (cl) toasts.push({ a: `卓のもよう「${cl[1]}」入荷!`, b: '図鑑の「もよう」で敷きかえられる', t: 0 }); if (n >= 50) award('z50'); if (n >= 120) award('z120'); }
  return !old;
}
function steam(m, d) { // 湯気をくぐった: 点々がつく / 取れる
  d.fl = 1; burst(m.x, m.y, 10, '#eef8fa', 130);
  if (!m.w.dot) return;
  m.prev = m.form; m.form ^= 2; m.anim = 1; m.yu = (m.yu || 0) + 1;
  const f = m.w.f[m.form], o = m.w.f[m.prev], on = m.form & 2;
  if (G.phase === 'clear' || G.phase === 'over') { discover(f.n, 1); return; } // 片づいたあとも転がっている玉では、「完食!」に文字や絵を重ねない(flip と同じ)
  cheer(m); sfx('steam', on); voice(f.n, m.form & 1 ? 270 : 215, .5, .12); if (!G.holes.some(q => !q.done && Math.hypot(q.x - m.x, q.y - m.y) < 130)) popUp(f, m); // 客の近くでは、注文の札をかくさない
  float(d.x, d.y - 8, on ? '点々がついた!' : '点々がとれた!', '#e2f7ff', 16);
  const h = hush();
  if (!h) say(`${o.n} → ${f.n}${same(f) ? '' : `(${f.k})`}`, f.d); else whyNow(m);
  if (discover(f.n, 1) && !h) G.mn = 1;
}
function drawDemoWord() { // タイトルの変身文字。決まった場所の札に1つずつ出すので、玉や名札と重なっても読める
  const o = G.dw, t = o ? T - o.t : 9;
  if (!o || (t > 2.2 && !G.dk) || G.dn) return; // dk: 札の場所が空いている画面では、次の変身が来るまで消さない(demoArea)
  const a = o.a, b = o.b, s = `${a.n} → ${b.n}${same(b) ? '' : `(${b.k})`}` /* 上の説明文の「ナツ(夏)」と同じ書き方。かなだけでは、何に変わったか伝わりにくいため */, w = wide(s, 17, GOT, 800) + 82, y = G.dy || G.dt + 12, z = 1 + .12 * Math.max(0, 1 - t * 6);
  c.save(); c.globalAlpha = G.dk ? 1 : clamp((2.2 - t) * 4, 0, 1); c.translate(180, y); c.scale(z, z);
  c.fillStyle = '#d9a94a'; rr(-w / 2 - 2, -18, w + 4, 36, 18); c.fill(); c.fillStyle = '#fff8e2'; rr(-w / 2, -16, w, 32, 16); c.fill();
  glyph(a.g, -w / 2 + 21, 0, 23); glyph(b.g, w / 2 - 21, 0, 23); txt(s, 0, 1, 17, '#2b1b10', 'center', GOT, 800);
  c.restore();
}
function flip(m, x, y) {
  if (G.demo) { if (T - (m.ft || -9) < .15) return; m.ft = T; } // タイトルでは、せまい所で続けて当たっても、名前をちらつかせない
  m.cnt++; m.prev = m.form; m.anim = 1;
  if (!m.w.pal) m.form ^= 1;
  G.flips++; if (G.phase === 'roll') G.best = Math.max(G.best || 0, m.cnt); // 片づいたあとに転がった分は、「最高○反射」に数えない
  sfx('mirror', m.cnt, m.w.pal ? 0 : m.form & 1 ? 1 : -1);
  if (G.phase !== 'clear' && G.phase !== 'over') voice(m.w.f[m.form].n, m.form & 1 ? 270 : 215, .5, .05); // 玉が、変わった名前を名のる。さかさの時は少し高い声
  if (!G.demo) /* タイトルでは、鏡の光と星の尾だけで見せる(火花まで重なると、切れはしが散ったように見えるため) */ burst(x, y, 5 + Math.min(m.cnt, 5) * 2, m.form & 1 ? '#cbb6ff' : '#ffe39a', 170, Math.atan2(m.y - y, m.x - x));
  if (!G.demo) { const n1 = G.mode === 'night' && !G.night; waves.push({ x, y, a: Math.atan2(m.y - y, m.x - x) /* 波が開く向き(鏡から卓の内側へ) */, t: 0, d: n1 ? .22 : .36, z: n1 ? 34 : 50 + Math.min(m.cnt, 6) * 22, c: m.form & 1 ? '#cbb6ff' : '#ffe39a' }); } // d: 消えるまでの秒数。反射を重ねるほど、大きな波が広がる。第1夜では、鏡のそばだけの小さく短い波にする(うすい円が、消え残りに見えるため)
  if (waves.length > 8) waves.shift();
  if (G.demo) { if (!m.w.pal && m.form & 1 /* 見本は「おもて → さかさ」の順だけ。説明文の「ツナはナツに」と同じ向きで読める */ && (!G.dw || T - G.dw.t > (G.poke > T ? 1 : 2.6 /* 1つの札を読み終わる長さ */))) G.dw = { a: m.w.f[m.prev], b: m.w.f[m.form], t: T }; return; }
  if (G.phase === 'roll' && ff === null && Math.hypot(m.vx, m.vy) > 200) hold = Math.max(hold, .03 + .008 * Math.min(m.cnt, 5)); // 変身の瞬間に、ほんの一瞬だけ止まる。名前が変わったことが見えて、当たった手ごたえも出る(反射を重ねるほど長い)
  award('flip'); bump('flip'); buzz(8);
  if (G.mode !== 'ichi' && G.ki < kiMax()) { G.ki++; if (G.ki === kiMax() && kiOn()) { float(300, 505, '天地返し OK!', '#ffd35a', 17); Snd.title(); } }
  if (G.phase === 'clear' || G.phase === 'over') { discover(m.w.f[m.form].n, 1); return; } // 片づいたあとも転がっている玉では、「完食!」や最後の説明に、文字や絵を重ねない
  if (m.cnt === 5) { // 5回反射で、店ごとひっくり返る
    if (!calm) spinT = 1;
    sfx('whirl'); shake = 8; float(180, 220, '天地さかさ!!', '#fff', 36);
  }
  const f = m.w.f[m.form], o = m.w.f[m.prev];
  cheer(m);
  if (!m.w.pal && !G.holes.some(q => !q.done && Math.hypot(q.x - m.x, q.y - m.y) < 130)) popUp(f, m); // 客の近くでは、注文の札をかくさない
  const cry = m.w.pal ? 'びくともしない' : 'さ' + 'かさ'.repeat(Math.min(m.cnt, 5)) + '!', cz = m.w.pal ? 13 : 13 + Math.min(m.cnt, 6);
  const fyOf = o => m.y + (o ? (tagUp(m) ? -84 : -60) : 70), chw = cry.length * cz / 2;
  const hits = o => { const x = clamp(m.x, B + chw, W - B - chw), y = fyOf(o); return y < 14 || y > FH - 14 || G.holes.some(q => q.box && x + chw > q.box[0] && x - chw < q.box[2] && y + cz * .6 + (o ? 0 : 16) > q.box[1] && y - cz * .6 - (o ? 34 : 0) < q.box[3]); }; // 注文の札に重なるか(流れる分も見こむ)
  let over = Math.abs(m.vy) < 60 ? !tagUp(m) && m.y > 90 : m.vy > 0; // 玉が進む側とは反対に出す(玉・名札・倍率のどれとも重ならない)
  if (hits(over) && !hits(!over)) over = !over;
  const fy = fyOf(over);
  const back = teach() && !m.w.pal && !(m.form & 1) && wanted(m) && focusM() === m; // 最初の3卓で元の名前にもどった時は、案内帯の「○○にもどった」だけで伝える(同じ出来事を3か所に書かない)
  const quiet = teach() && G.ti > 0 && !m.w.pal; // 2・3卓目: 変わった言葉の解説と「図鑑に登録!」は出さず、説明欄は、この卓のコツのままにする(案内帯と、別の玉の話をしないように)。言葉の笑いどころは、届けた時に出る(deliver)
  const shout = m.w.pal || (!back && (m.cnt > 1 || (teach() && !G.ti))); // 2卓目からは、1回目の反射の「さかさ!」を省く(2・3卓目では案内帯の「○○になった!」、4卓目からは名札・光の尾・倍率で分かるので、同じ瞬間に読む文字を減らす)。2回目からの「さかさかさ!」は出す
  const h = hush(), note = h || mulNote(m); // 倍率の説明を出している間は、言葉の解説を休む
  if (h && !quiet && !back) whyNow(m);
  if (m.w.pal) { float(m.x, fy, cry, '#ffe39a', cz); if (!note) sayFlip(m, `${f.n} → ${f.n}(回文)`, f.d); }
  else if (back || quiet) { if (shout) float(m.x, fy, cry, m.form & 1 ? '#d9c9ff' : '#ffe9b0', cz); const wq = G.why && !G.why.q.done && G.why.q.w === m.w ? G.why.q : null, t = !wq ? tipNow() : wq.form === m.form ? ['鏡に当てて、注文どおり!', f.d] /* まちがえた客の注文に、いま変わった。「○○になった! 右の口へ」は案内帯が言っているので、ここでは、直し方が合っていたことと、品のひとことを出す */ : whyT(G.why); if (h) whyNow(m); G.late = null; if (t && !h && (G.msg[0] !== t[0] || G.msg[1] !== (t[1] || ''))) say(...t); } /* 説明欄は、打つ前の文(「このまま入れればOK」など)が残らないよう、この卓のコツにもどす。まちがえた客がまだ待っていれば、コツより、その理由を優先する */
  else { if (shout) float(m.x, fy, cry, m.form & 1 ? '#d9c9ff' : '#ffe9b0', cz); if (!note) sayFlip(m,`${o.n} → ${f.n}${same(f) ? '' : `(${f.k})`}`, f.d); }
  if (shout) F[F.length - 1].v = over ? -26 : 12; // 玉の下に出した文字は、名札へのぼらず下へ流す
  if (discover(f.n, 1) && !h && !quiet) G.mn = 1; // 玉や客に重ならないよう、下の説明欄に印を出す
}
/* ---------- 天地返し ----------
   鏡に当てるほどたまる。たまったら右下の丸で、残っている玉を全部さかさまにできる */
const kiMax = () => (pk('ten') ? 4 : 7);
const kiNew = () => G.mode === 'endless' && !cleared(1) && !save.ach.ten; // 第2夜より先に無限営業へ来た人。3卓目から出して、そこで使い方を伝える
const kiOn = () => !!G && G.mode !== 'ichi' && !G.demo && G.key !== 'g1' && !(G.k < 2 && kiNew()) &&!(G.mode === 'night' && (G.night ? G.night === 1 && G.ti < 2 && !cleared(1) : G.ti < 2 || !cleared(0))); // 鏡のない卓では元に戻せないので使えない。はじめての人には、第2夜の3卓目から出す(チップの説明と重ねない)
function tenchi() {
  if (!kiOn() || G.phase !== 'aim' || spinT > 0) return;
  const left = kiMax() - G.ki;
  if (left > 0) { Snd.block(); if (G.why && G.msg === G.why.m) { float(300, 505, `あと${left}反射`, '#ffe6a6', 16); return; } /* 吐かれた理由が出ている間は、それを消さず、丸の上に短く出す */ say(`天地返しまで、あと${left}反射`, '鏡に当てるとたまる。玉を全部さかさまにする技。'); return; }
  G.ki = 0; G.boost = 1; G.guide = null; G.old = null; G.why = null; /* さっきの道と、吐かれた時の「鏡に1回だけ」などの案内は、ひっくり返す前の姿の話なので消す */ aim = null; kb = null; clearTap();
  if (!calm) spinT = 1;
  shake = 7; Snd.whirl();
  for (const m of G.ms) {
    if (m.dead) continue;
    m.prev = m.form; m.anim = 1; burst(m.x, m.y, 12, '#cbb6ff', 190);
    if (m.w.pal) continue;
    m.form ^= 1; m.sf ^= 1; popUp(m.w.f[m.form], m); discover(m.w.f[m.form].n, 1);
  }
  float(180, 220, '天地返し!!', '#ffe6a6', 40);
  say('玉が全部さかさまになった!', G.boss ? '次の1打は、正面から当てても1反射ぶん効く。' : '次の1打は、1反射した玉と同じ倍率で始まる。');
  award('ten'); bump('ten');
}
const clearTap = () => { F = F.filter(f => !f.by); }; // 玉のそばのひとこと(note)は、引き始めたら(打ったら)すぐ消す。いま操作する時だと誤解させない
function shoot(m, vx, vy) {
  if (!G.shots && G.lab && G.lab.length) { for (const l of G.lab) save.lab[l.k] = (save.lab[l.k] || 0) + 1; store(); } // しかけの名札を見せた回数
  if (!G.shots && G.mode !== 'ichi' && !G.boss && !teach() && (save.lab.x2 || 0) < 8) { save.lab.x2 = (save.lab.x2 || 0) + 1; store(); } // 金の「×2」を見せた卓の数(drawOne)
  if (G.farS) { G.farS = false; save.lab.far = (save.lab.far || 0) + 1; store(); }
  clearTap();
  for (const q of G.holes) q.nr = null;
  G.hl = 0; G.askM = null;
  if (G.fail >= 2 && G.guide && G.guide.far && !G.guide.res) G.nog = G.key; // しくじりが続いた卓で、お手本が見つからないまま打った印。ここで負けたら、1回でやさしい卓に入れかえる(cont と finish)
  if (G.why && G.msg === G.why.m) { /* 吐かれた理由は、打ったあとも残す。「ハートが1コ減った」だけは消す(いままた減ったように読めるため) */
    const w = G.why, to = teach() && m.w !== w.q.w && G.holes.find(q => !q.done && q.w === m.w); // to: 最初の3卓で、まちがえた客とは別の玉を打った時の、行き先。案内帯が話す玉と、説明欄の玉を食いちがわせない
    if (to) say(`いま打ったのは「${m.w.f[m.form].n}」の玉`, `${spot(w.q).replace(/口$/, '客')}の「${w.q.w.f[w.q.form].n}」は、そのあとで。` /* 行き先(「左の口へ!」)は、案内帯が言う */); else say(...whyT(w));
  } else if (G.tipM && G.msg !== G.tipM && G.msg !== G.okM && !(G.why && !G.why.q.done && G.msg[0] === G.why.t[0])) { /* 「○○のまま止まった」「打数を使い切った!」など、打つ前の話は、打ったら古くなるので、この卓のコツにもどす。届いた時の文と、まちがえた理由は、次の1打の間も読めるように残す */
    say(...G.tipM); G.tipM = G.msg;
  }
  G.okM = null; G.late = null;
  for (const o of G.ms) { o.cnt = 0; o.pn = 0; o.yu = 0; o.wt = 0; o.hi = 0; }
  m.cnt = G.boost || 0; G.boost = 0; // 天地返しの直後は、1反射ぶんの力がやどっている
  m.vx = vx; m.vy = vy; m.strokes++;
  if (G.mode === 'ichi') { G.pz.tries++; G.trail = []; G.t = 0; G.nd = 1e9; } else G.st--;
  G.sv = 0; ff = null; ffp = null; G.spat = false; G.old = null;
  G.shots++; G.phase = 'roll'; G.rt = 0; lag = 0; G.lastM = m; G.fm = null; G.guide = null; G.pred = 0;
  // 結果画面の「今夜の一打」用に、打った時の卓と、玉の通り道を残しておく
  G.tk = 0; G.shot0 = { t: G.t, sn: G.shots, b: G.b.slice(), segs: G.segs.filter(s => !s.dead).map(s => ({ ...s, o: s })) /* o: 元の板。割れた時刻(at)を、再現で使う */, dots: G.dots.map(d => ({ ...d })), por: G.por, goo: G.goo.slice(), wind: G.wind };
  for (const o of G.ms) o.tr = [[o.x, o.y, o.form]];
  const pw = Math.hypot(vx, vy) / 1020, ux = Math.cos(Math.atan2(vy, vx)), uy = Math.sin(Math.atan2(vy, vx));
  sfx('shot', pw);
  dent(m, vx, vy, 560 * pw); // 打ち出す瞬間: 玉がつぶれ、うしろへ粒がふき出す(強く打つほど派手)
  burst(m.x - ux * R, m.y - uy * R, 4 + Math.round(pw * 7), m.form & 1 ? '#cbb6ff' : '#ffe39a', 110 + 100 * pw, Math.atan2(-uy, -ux), .2 /* 玉のすぐうしろだけで消す。長く飛ばすと、卓のまん中に黄色い線が散らばって、傷やごみに見える */); // うしろへ扇に開いて、いっしょに消える(長さがばらばらだと、1つだけ残って切れはしに見えるため)
  discover(m.w.f[m.form].n, 1);
}
const bossSp = (b, t) => b.d.sp * (b.rage ? 1.55 : 1) * (b.tire ? .65 : 1) * /* tire: 打数切れを2回すると、ボスも息切れして遅くなる(点線の先読みも同じ計算) */(b.d.act === 'steam' ? (Math.sin(t * 5) > -.2 ? 1.65 : .05) : 1); // 踊り手は、止まって、ふんで、また止まる
const bossAt = (b, ph, t) => [180 + Math.sin(ph) * b.d.amp * b.dir, 150 + Math.sin(ph * 1.7) * (14 + (b.rage ? clamp((t - b.rt) / 1.5, 0, 1) * (b.d.act === 'need' ? 36 : 12) : 0))]; // たい焼きは本気になると、上下にも大きく泳ぐ
function step(h) {
  G.t += h;
  for (const s of G.segs) if (!s.dead) moveSeg(s, G.t);
  for (const d of G.dots) { if (d.mt) d.mx += (d.mt - d.mx) * h * 1.5; if (d.tx !== undefined) d.cx += (d.tx - d.cx) * h * 2.2; d.x = d.cx + (d.mx ? Math.sin(G.t * d.sp) * d.mx : 0); }
  const b = G.boss;
  if (b && !b.dead) { b.ph += h * bossSp(b, G.t); [b.x, b.y] = bossAt(b, b.ph, G.t); b.cd -= h; }
  const act = G.phase === 'roll', rec = act && (G.tk = (G.tk || 0) + 1) % REC === 0;
  for (const m of G.ms) {
    if (m.dead) continue;
    if (m.cap) { capStep(m, h); continue; }
    phys(m, h, (k, s, x, y, sp, side) => onHit(m, k, s, x, y, sp, side));
    m.spin += (m.vx * h) / R;
    if (b && !b.dead) { bossTouch(b, m); m.x = clamp(m.x, B + R, W - B - R); m.y = clamp(m.y, B + R, FH - B - R); } // わくのそばの玉が、広がったキャベツなどに押されても、わくの外へはみ出さない
    const o = G.host;
    if (o && !G.dn) {
      let v = 0; // 体だけでなく、帽子やひげの分も余白を取ってはね返す(玉が顔や帽子に重ならない)
      for (const [dx, dy, r] of o.c === 0 || o.c === 5 ? HOSTK : HOSTB) v = Math.max(v, bounceOff(m, o.x + dx * o.k, o.y + dy * o.k, R + 3 + r * o.k, .9));
      if (v > 60 && o.mt > (TASTE[o.atn] ? 2.2 : 1.2)) { o.mood = 'ok'; o.mt = 0; o.atn = m.w.f[m.form].n; sfx('gulp'); } // タイトルでも、当たった玉の名前で顔つきが変わる
    }
    if (G.demo && (m.tn = (m.tn || 0) + 1) % REC === 0) { const l = m.tr = m.tr || []; l.push([m.x, m.y, m.form]); if (l.length > 40) l.shift(); } // タイトルの玉も、通った道を少しだけ覚えておく(drawTail)
    if (!act) continue;
    if (rec && m.tr) m.tr.push([m.x, m.y, m.form]);
    const q = m.vx || m.vy || readyM(m) ? reach(m, m.w, m.form, h) : null; // 止まっていた玉が、動く鏡に押されて口へ入っても、まちがいには数えない
    if (!q) for (const o of G.holes) { // 注文どおりの玉が目の前を通りすぎると、客が空振りでかみつく
      if (o.done || o.busy || !match(m, o) || m.cnt < (G.need || 0)) continue;
      const dx = o.x - m.x, dy = o.y - m.y, d = Math.hypot(dx, dy);
      if (d < 48) { if (dx * m.vx + dy * m.vy > 0) { o.nr = m; o.nt = G.tk; } }
      else if (d > 58 && o.nr === m) {
        o.nr = null;
        if (G.tk - o.nt < 120 && !(o.snap > 0)) { o.snap = .55; sfx('snap'); float(o.x, o.y + 6, 'カプッ', '#fff', 19); }
      }
    }
    if (q) {
      if (match(m, q) && Math.hypot(q.x - m.x, q.y - m.y) > 26) float(...chin(q, 'パクッ', 19), 'パクッ', '#8ff0c0', 19, 6); // 身をのり出して食べた
      q.snap = 0; q.busy = true; q.mood = 'eat'; q.mt = 0;
      m.vx = m.vy = 0; m.cap = { q, t: 0, x: m.x, y: m.y, ok: m.w === q.w && m.form === q.form && m.cnt >= (G.need || 0), g: 0 };
    }
  }
  for (let i = 0; i < G.ms.length; i++) for (let j = i + 1; j < G.ms.length; j++) {
    const a = G.ms[i], q = G.ms[j];
    if (a.dead || q.dead || a.cap || q.cap) continue;
    const dx = q.x - a.x, dy = q.y - a.y, d = Math.hypot(dx, dy);
    if (d >= R * 2 || d < 1e-6) continue;
    const nx = dx / d, ny = dy / d, o = (R * 2 - d) / 2;
    a.x -= nx * o; a.y -= ny * o; q.x += nx * o; q.y += ny * o;
    const vn = (q.vx - a.vx) * nx + (q.vy - a.vy) * ny;
    if (vn < 0) {
      const p = vn * .97;
      a.vx += p * nx; a.vy += p * ny; q.vx -= p * nx; q.vy -= p * ny;
      if (vn < -30) { dent(a, nx, ny, -vn); dent(q, -nx, -ny, -vn); sfx('clink', clamp(-vn / 500, .2, 1)); burst(a.x + nx * R, a.y + ny * R, 4, '#fff', 80); }
    }
  }
}
function capStep(m, h) {
  const C = m.cap, q = C.q;
  C.t += h;
  const p = clamp(C.t / .2, 0, 1);
  m.x = lerp(C.x, q.x, p); m.y = lerp(C.y, q.y, p); m.sc = 1 - p * .75;
  if (p >= 1 && !C.g) { C.g = 1; sfx('gulp'); q.mood = 'chew'; q.mt = 0; }
  if (C.t < .8) return;
  if (C.ok) deliver(m, q); else spit(m, q);
}
/* 客の顔のすぐ下に出す短い文字の場所 [横, 縦]。ひげやネクタイのある客では、その先より下にする。
   そこに板やわくがある時は、わくの側の横(得点の文字が出ない側)へ。横にも入らなければ、下のまま */
function chin(q, s, z) {
  const y = q.y + (q.c === 4 || q.c === 6 ? 74 : 60), hw = wide(s, z, GOT, 800) / 2 + 5, x = q.x + (q.x > 180 ? 1 : -1) * (40 + hw);
  const shut = y + 24 > FH - B || G.segs.some(g => !g.dead && Math.max(g.x1, g.x2) > q.x - hw && Math.min(g.x1, g.x2) < q.x + hw && Math.max(g.y1, g.y2) + 6 > y - 13 && Math.min(g.y1, g.y2) - 6 < y + 22);
  return shut && x - hw > B && x + hw < W - B ? [x, q.y + 8] : [q.x, y];
}
/* まん中に出す大きな文字の高さ。候補の中から、客の顔・せりふ・注文の札に重ならない所をえらぶ */
function openY(s, z, ys, q) {
  const hw = Array.from(s).length * z * .5 + 50;
  return ys.find(y => G.holes.every(o => (o !== q && o.done && !(o.st > 0)) || Math.abs(o.x - 180) >= hw || y + z * .6 < o.y - (o === q ? 110 : hatOn(o) ? 106 : 98) || y - z * .6 > o.y + 48)) || ys[0];
}
function deliver(m, q) {
  const f = m.w.f[m.form], tama = G.mode !== 'ichi' && !!G.lastM && G.lastM !== m, one = !tama && m.strokes === 1, mul = mulOf(m, m.cnt, one) * (tama ? 3 : 1), gx = G.ev === 'gold' ? 2 : 1, tms = `玉突き! 得点×${mul * gx}`; // 玉突き: 別の玉に押されて届いたら3倍 / gx: 大安吉日の2倍。届いた時の表示も、打つ前の点線や玉の上の数字と同じ倍率にそろえる
  G.eat.push({ c: q.c, k: f.k, s: f.n, g: f.g, n: m.cnt, v: tama ? 'tama' : m.cnt >= 3 ? 'c3' : !one ? 'etc' : m.cnt ? 'one' : 'c0' });
  for (const o of F) if (o.s === 'パクッ') o.l = Math.min(o.l, .14); // 食べ終わったら、すぐ縮めて消す(笑顔・「できた!」・チップの文字と重ねない)
  G.combo++; G.served.push(f); G.tb.push(f.g); q.ate = f.g; q.atn = f.n; G.sv = (G.sv || 0) + 1;
  bump('serve'); if (one) bump('one'); if (m.cnt >= 2) bump('c2'); if (m.cnt >= 3) bump('c3');
  const tm1 = tama && !save.ach.tama; // はじめての玉突き。何が起きたのかを、届いたこの時に説明欄で伝える
  if (tama) { bump('tama'); award('tama'); float(180, openY(tms, 30, [300, 400, 225, 440], q), tms, '#ffd35a', 30); G.ray = { x: q.x, y: q.y, t: 1, c: '#ffe27a' }; }
  if (G.sv > 1) { const v = 500 * (G.sv - 1); G.score += v; award('sv2'); sfx('tip'); const s = `1打で${G.sv}人! +${v}`; float(180, openY(s, 26, [262, 360, 440], q), s, '#8ff0c0', 26); }
  const rg = REG[q.c], l0 = love(q.c);
  save.vis[q.c] = (save.vis[q.c] || 0) + 1;
  const l1 = love(q.c), pts = Math.round(100 * mul * (1 + .1 * (1 + pk('row')) * Math.min(G.combo - 1, 10)) * (1 + .05 * l1) * (1 + .5 * pk('deal')) * gx);
  G.score += pts; hold = .07; store();
  if (!G.top || pts > G.top.p) G.top = { p: pts, k: f.k, how: [tama ? '玉突き' : one ? '一撃' : `${m.strokes}打`, m.cnt ? `${m.cnt}反射` : ''].filter(Boolean).join('・'),
    rep: G.shot0 && m.tr ? { ...G.shot0, tr: m.tr.concat([[q.x, q.y, m.form]]), tr2: tama && G.lastM.tr ? G.lastM.tr.slice() : null, w: m.w, x: q.x, y: q.y, c: q.c, p: pts } : null }; // 今夜いちばんの一品
  if (l1 > l0) float(180, 400, `${rg.n}と「${LOVE[l1]}」になった!`, '#ffb3c8', 17);
  const tip = (q.tip && m.cnt >= q.tip) || (q.one && one);
  { const n = Q.length; puff(f.g, q.x, q.y - 6, 150, 0); if (Q.length && (Q.length > n || n === 5)) Q[Q.length - 1].bk = 1; } // 届けた品の絵は、客のうしろで後光のようにふくらむ(笑顔を隠さない)
  if (teach() && G.ti === 0) float(180, 318, 'できた!', '#8ff0c0', 44, 6); // 木の板(高さ255)の下。のぼると板に触れるので、ゆっくり下へ流す
  if (m.w.pal) award('pal');
  if (m.form & 2) award('dot');
  if (one && m.yu && m.cnt) award('both');
  if (one || m.cnt >= 3) G.ray = { x: q.x, y: q.y, t: 1, c: m.cnt >= 3 ? '#ffe27a' : '#fff6da' };
  if (m.cnt >= 3) award('c3');
  if (m.cnt >= 5) award('c5');
  if (m.cnt >= 7) award('c7');
  if (G.mode !== 'ichi') {
    G.ones = one ? (G.ones || 0) + 1 : 0;
    if (G.ones >= 3) award('one3');
    if (G.combo >= 10) award('co10');
    if (tip && G.tips >= 2) award('tip3');
  }
  if (l1 === 3) award('fam');
  q.tf = tip; // 顔の下に「チップ」の文字が出ているか(drawBubble がよける)
  if (tip) { const tv = (G.mode === 'night' ? 500 : 300) + 300 * pk('tip'); /* 本編は1卓に1人だけなので、1回ぶんを多めに */ G.score += tv; G.tips++; bump('tip'); sfx('tip'); float(q.x, q.y + (q.c === 4 || q.c === 6 ? 74 : 58), `チップ +${tv}`, '#8ff0c0', 18, 6); }
  m.dead = true; m.cap = null; q.done = true; q.busy = false; q.mood = 'ok'; q.mt = 0; q.pd = plateAt(q);
  q.au = G.mode !== 'ichi' && !teach() && mul * gx >= 6; if (q.au) sfx('gold'); // 得点×6以上で届くと、客が金ピカになる(見た目と音だけ。卓を片づけるまで残る)
  q.say = TALK[TASTE[f.n]] && rnd() < .4 ? TALK[TASTE[f.n]] : m.cnt >= 3 ? pick(LINES.great) : pick(rg.ok); q.st = 2.2; sfx('taste', TASTE[f.n]);
  discover(f.n, 2);
  sfx('ok', m.cnt, G.mode === 'ichi' ? 1 : G.combo); /* 連続で成功するほど、高い音から始まる */ buzz([15, 40, 25]); voice(f.n, VHZ[q.c], .65, .4); glance(q, .85); // 食べた客が、品の名前をくり返す
  const t1 = teach() && G.ti === 0; // 最初の卓では「できた!」と得点だけを見せる
  const pz = 24 + Math.min(mul * gx, 12) * .8, px = Math.max(72, 42 + String(pts).length * pz * .33 + pz * .3); // 倍率が高いほど、得点を大きく出す。大きくなった分だけ、顔から離す
  if (G.mode !== 'ichi') float(q.x + (q.x > 180 ? -px : px), q.y + 4, '+' + pts, mul * gx >= 6 ? '#ffb37a' : '#ffe27a', pz, -8); // 客の笑顔をかくさないよう、横に出す(一撃の間には得点がない)。ゆっくりのぼらせて、上を飛ぶ太陽などの粒(taste)に追いつかせない
  if (one && !t1) { const s = m.cnt >= 2 ? `一撃! ${m.cnt}反射` : '一撃!'; float(180, openY(s, 34, [300, 400, 225, 440], q), s, '#fff', 34); }
  for (let i = taste(q, f.n, 4) ? 10 + Math.min(m.cnt, 2) * 4 : 0; /* 品に合わせた粒(太陽など)が出た時は、金の星を重ねない。3反射以上の時だけ、ごほうびに足す */ i < 10 + Math.min(m.cnt, 5) * 4; i++) { const d = i % 2 ? 1 : -1; part(q.x + d * rnd(30, 38), q.y + rnd(-14, 16), d * rnd(60, 210), rnd(-240, -60), rnd(.35, .6), '#ffd35a', rnd(3, 5), 2); } // 金の星は、顔の左右から外へ。0.6秒までに消えて、卓に残らない
  say(`${rg.n}に${nm(f)}${teach() && !same(f) ? `(${f.k})` : '' /* 変わった時に解説を出さない卓なので、ここで意味も書く */}を届けた!${mul * gx > 1 ? ` 得点×${mul * gx}` : ''}`, tm1 ? '別の玉をぶつけて届けると「玉突き」。得点が3倍になる。' : l1 > l0 ? `「${inq(STORY[q.c][l1 - 1])}」` : mul === 1 && !m.w.pal && G.mode !== 'ichi' && G.key !== 'g1' ? ((m.f0 ^ q.form) & 1 ? `${porOnly({ y: m.sy }) /* 届いた場所ではなく、玉の元の場所で見る */ ? 'くぐり鏡' : '鏡'}を1回はさんで1打で決めれば、得点×${mulOf(m, 1, true) * gx}だった。` : `1打で決めれば、得点×${mulOf(m, 0, true) * gx}以上だった。` /* はじめから向きが合っていた玉は、鏡を1回はさむと逆の名前になるので、「鏡を1回」とは言わない */) : f.d, 1.5); // 連続の数は右上に出ているので、ここでは品のひとことを見せる
  if (one) G.oneN++;
  if (t1) say(`${f.n}${same(f) ? '' : `(${f.k})`}を届けた!`, f.d + (one ? '1打で決めて、高得点!' : '次は、1打で狙おう。')); // 変身の笑いどころ(品のひとこと)を、最初の成功でも読めるように
  G.okM = G.msg; // 届いた時の文。すぐ次を打っても、その1打の間は残す(shoot)
  shake = Math.max(shake, 4);
  if (G.mode === 'ichi') { G.phase = 'clear'; rain(q); winIchi(); return; }
  if (G.phase !== 'over' && G.holes.every(x => x.done)) { G.phase = 'clear'; rain(q); const clean = !G.missed && !G.wrong.length; /* おためしやお守りでハートが減らなくても、吐かれていたら「ノーミス」とは言わない */ sfx('clear', clean); G.pt = t1 ? 2.2 : tm1 || l1 > l0 ? 3.4 : 2.1; /* 小話が出た時は、読む時間をとる(タップで先へ進める) */ if (!teach() || G.ti) { const s = clean ? '完食! ノーミス' : '完食!'; float(180, openY(s, 34, [225, 345, 150, 400], q), s, '#ffe27a', 34); F[F.length - 1].w = .4; /* 「一撃!」や得点を先に読ませ、片づけの和音(audio.js の clear)と同時に出す */ } if (G.st === 0) award('zero'); if (G.ev === 'dark') award('dark'); const bn = t1 ? 0 : G.st * 30; if (bn > 0) { G.score += bn; const s = `のこり${G.st}打 +${bn}`; float(180, openY(s, 17, [340, 436, 460], q), s, '#8ff0c0', 17); F[F.length - 1].w = .8; /* 「完食!」を読んでから */ } }
}
function homeOf(m) { // 吐かれた玉がもどる場所。元の場所に別の玉が止まっている時は、重なって見えなくならないよう、すぐとなりの空いた所へ
  const on = (x, y) => G.ms.some(o => o !== m && !o.dead && !o.cap && Math.hypot(o.x - x, o.y - y) < R * 2 + 2);
  if (!on(m.sx, m.sy)) return [m.sx, m.sy];
  const wall = (x, y) => x < B + R + 2 || x > W - B - R - 2 || y < B + R + 2 || y > FH - B - R - 2 || G.holes.some(h => !h.done && Math.hypot(h.x - x, h.y - y) < 62)
    || G.segs.some(s => {
      if (s.dead) return false;
      if (s.rot || s.mx) return Math.hypot(s.cx - x, s.cy - y) < s.h + Math.abs(s.mx) + R + 6;
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, t = clamp(((x - s.x1) * dx + (y - s.y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(x - s.x1 - dx * t, y - s.y1 - dy * t) < R + 8;
    });
  for (let d = R * 2 + 4; d < 130; d += 12) for (let i = 0; i < 16; i++) { // 近い所から、まわりを順に見る
    const a = i * TAU / 16, x = m.sx + Math.cos(a) * d, y = m.sy + Math.sin(a) * d;
    if (!on(x, y) && !wall(x, y)) return [x, y];
  }
  return [m.sx, m.sy];
}
/* くぐり鏡の卓の案内用。ふつうの鏡がない卓や、板でふさがれた卓で「鏡に当てて」と、できないことを言わないように */
const porMust = m => G.key === 'y6' && m.y > 275; // 板(高さ275)の下の玉は、必ずくぐり鏡を通る
const porOnly = m => G.key === 'f1' || G.key === 'x6' || porMust(m); // さかさにする方法が、くぐり鏡しかない
/* いまの姿から、注文どおりにする方法。d: 注文とのちがい(1=さかさ 2=点々 3=両方) */
const fixBy = (m, d) => (!d ? 'くぐり鏡と鏡に、1回ずつで注文どおり。' /* 姿は合っていても、くぐり鏡を必ず通る卓(porMust) */ : d & 2 ? (d & 1 ? '鏡に1回、湯気も1回で注文どおり。' : G.key === 'g1' ? '湯気を1回くぐれば、注文どおり。' : '鏡はよけて、湯気を1回で注文どおり。')
  : porMust(m) || porOnly(m) ? 'くぐり鏡を1回だけ通せば、注文どおり。' : G.por.length ? '鏡かくぐり鏡に、あと1回だけで注文どおり。' : G.dots.length ? '湯気はよけて、鏡にあと1回で注文どおり。' : '鏡にあと1回だけ当てれば、注文どおり。');
function whyT(w) { // まちがえた理由の文 [何が届いたか, 次にすること]。話に出た玉の姿が、そのあと変わっていたら、いまの名前で言いなおす
  const o = w.own;
  if (!o || o.dead || o.form === w.f0) return w.t;
  const n = `いまは「${o.w.f[o.form].n}」。`;
  return [w.t[0], match(o, w.q) && !porMust(o) ? `${n}もう注文どおり。${spot(w.q)}へ入れよう。` : n + fixBy(o, o.form ^ w.q.form)];
}
function whyNow(m) { const w = G.why; if (w && G.msg === w.m && w.own === m && G.phase === 'roll') G.msg[1] = whyT(w)[1]; } // 理由を読んでもらっている間に、その玉がほかの玉に押されて姿を変えた時。1行目は残し、2行目だけを直す
function spit(m, q) {
  const f = m.w.f[m.form], want = q.w.f[q.form], dif = m.w === q.w ? m.form ^ q.form : -1;
  q.re = dif < 0 ? 'sick' : dif & 1 ? 'flip' : dif ? 'steam' : ''; // まちがい方で反応が変わる: 別の品=顔色が悪くなる / さかさ=客もさかさになる / 点々ちがい=頭から湯気
  if (dif > 1) for (let i = 0; i < 12; i++) /* 向きも点々もちがう時は、さかさになりながら湯気も出す */ part(q.x + rnd(-22, 22), q.y - 28, rnd(-35, 35), rnd(-150, -70), rnd(.6, 1.2), '#eef8fa', rnd(5, 10), 0);
  q.miss = true; // 漢字だけの注文でも、1回まちがえた客の札には読みを出す
  m.cap = null; m.sc = 1; [m.x, m.y] = homeOf(m); m.vx = m.vy = 0; m.form = m.prev = m.sf; m.cnt = 0; m.strokes = 0; m.din = undefined;
  for (const o of G.ms) { // 食べている客の顔の上で止まった別の玉は、そっと外へ転がす。そのままだと、次にどの向きへ打っても、その場で吐かれてしまう(注文どおりの玉は、このまま食べてもらえるので動かさない)
    if (o === m || o.dead || o.cap || match(o, q) || Math.hypot(o.vx, o.vy) > 60) continue;
    const dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy), a = d > 1 ? Math.atan2(dy, dx) : Math.PI / 2;
    if (d < 40) { o.x = q.x + Math.cos(a) * 42; o.y = q.y + Math.sin(a) * 42; o.vx = Math.cos(a) * 110; o.vy = Math.sin(a) * 110; }
  }
  for (const d of [-1, 1]) part(q.x + d * 24, q.y + 32, d * rnd(125, 145), rnd(-50, -30), .42, f.g, 14, 3); // まちがえた品のかけらが、あごの下から左右へ1つずつ飛ぶ(上はふき出し、まん中は下の puff があるので避ける)。玉の絵より小さくして、見まちがえを防ぐ
  // f.w は「同じ組の逆の姿が届いた」時の文なので、その時だけ使う。別の玉や点々ちがいでは、何がちがうかをそのまま伝える
  q.busy = false; q.mood = 'bad'; q.mt = 0; q.st = 3.2;
  q.say = dif === 1 ? 'ペッ!\n' + f.w : `ペッ!${dif === 3 ? ' 向きも点々もちがう!' : dif > 1 ? (q.form & 2 ? ' 点々がない!' : ' 点々がよけい!') : ''}\n${Array.from(f.n).length > 5 ? `「${f.n}」は、ちがう。` : `これは「${f.n}」。`}`;
  sfx('spit'); voice(f.n, VHZ[q.c], .65, .35, true); /* 「カメ?」と、語尾を上げて聞き返す */ glance(q, -.85); buzz(70); award('spit'); G.ones = 0; G.fail++; G.sp++; // fail: しくじりの数(打数切れと、「つづける」の分もふくむ。助けを出す目安) / sp: この卓で吐かれた数
  puff(f.g, q.x, q.y + 34, 32, -14, .32); // まちがえた品は、口のすぐ下で小さくふくらんで、すぐ消える(卓のまん中に浮かぶと、玉や仕掛けに見える)
  burst(q.x, q.y + 30, 7, '#9fe0a0', 210, Math.PI / 2); // しぶきは、あごの下から下向きの扇に開く(顔の上に線を重ねない)
  if (G.mode === 'ichi') {
    if (f === want) q.say = `反射が${G.need}回にたりない!`;
    missIchi(f === want ? `姿は合っている。でも${G.need}回はね返してから` : `「${want.k}」のはずが「${f.k}」だった`);
    return;
  }
  const rg = REG[q.c], eased = ease(G.spat === true);
  if (m === G.lastM && m.tr && m.x === m.sx && m.y === m.sy && Math.hypot(m.tr[0][0] - m.sx, m.tr[0][1] - m.sy) < 3) G.old = { m, tr: m.tr.slice() }; // 元の場所から打って吐かれた時は、さっきの道をうすく残す(少しずらせば直せる)
  G.wrong.push([want.k, f.k, dif === 1 ? f.w : dif < 0 ? rg.ot.split('{w}').join(want.n) : '', q.c, f.g, f.n, dif === 1]);
  // 別の玉が届いた時は、「差しかえて」のような変身できると読める文を使わず、どの玉ならよいかを伝える(own: この客の注文になる玉)
  // 同じ玉の、さかさちがい(fix): 最初の3卓と、その卓での1回目は、鏡に何回当てればよいかを伝える。m.form は、もう元の姿(m.sf)にもどっている
  // 点々ちがい(第3夜の湯気)でも、同じように「鏡と湯気を、それぞれ何回か」を伝える
  const fix = dif > 0 && (teach() || G.sp === 1), need = m.form ^ q.form, own = fix ? m : dif < 0 && G.ms.find(o => !o.dead && o.w === q.w), on = own ? own.w.f[own.form].n : '';
  // why: 何が届いて、注文は何だったか。説明欄の1行目に、次に打つまで残す。あとの夜で同じ卓を2回以上まちがえた時だけ、常連さんのせりふ(両方の名前が入った物)で伝える
  const why = `${spot(q).replace(/口$/, '客')}に「${f.n}」が届いた。注文は「${want.n}」`;
  const head = !teach() && G.sp > 1 && dif > 0 ? `${rg.n}「${inq(pick(rg.ng.filter(s => s.includes('{w}') && s.includes('{f}'))).split('{w}').join(nm(want)).split('{f}').join(nm(f)))}」` : why;
  const way = !own ? '' : fix ? (m.w.dot && G.dots.length ? [`鏡にも湯気にも当てなければ「${want.n}」のまま。`, `湯気はよけて、鏡に1回で「${want.n}」。`, G.key === 'g1' /* 鏡のない卓 */ ? `湯気を1回くぐると「${want.n}」。` : `鏡はよけて、湯気を1回で「${want.n}」。`, `鏡に1回、湯気も1回で「${want.n}」。`][need & 3]
    : porMust(m) ? (need & 1 ? `くぐり鏡だけを1回で「${want.n}」。` : `くぐり鏡と鏡に1回ずつで「${want.n}」。`)
    : porOnly(m) ? (need & 1 ? `くぐり鏡を1回だけで「${want.n}」。` : `くぐり鏡を通らなければ「${want.n}」のまま。`)
    : G.por.length ? (need & 1 ? `鏡かくぐり鏡に、1回だけで「${want.n}」。` : `どの鏡も使わなければ「${want.n}」のまま。`)
    : need & 1 ? `鏡に1回だけ当てると「${want.n}」。` : `鏡に当てなければ「${want.n}」のまま。`) : on === want.n ? `入れるのは、名札が「${on}」の玉。` : `「${want.n}」になるのは「${on}」の玉。`;
  const keep = () => { G.why = { q, m: G.msg, t: [why, way], own: own || null, f0: own ? own.form : 0 }; }; // own, f0: 直し方の文に出てくる玉と、その時の姿。あとで姿が変わったら、文も変える(whyT)
  if (own) own.hi = T + (teach() ? 9 : 4.5); /* 最初の3卓では、長めに出す */ // 入れるべき玉そのものも、矢印で指す(drawRings)
  G.askM = own || m;         // お手本の線も、その玉から引く(solve)
  if (pk('mamori') && !G.saved) { // お守り: 卓ごとに1回だけ身代わり
    G.saved = true; G.spat = 'free'; G.combo = 0; Snd.steam(0); float(180, openY('お守りが身代わりに!', 17, [300, 400, 440], q), 'お守りが身代わりに!', '#8ff0c0', 17, 6); /* 顔の下は、ふき出しが出ることがあるので避ける */
    say(head, way || 'お守りのおかげで、ハートはそのまま。', 99); keep();
    return;
  }
  const paid = G.spat === true, free = teach() && G.ti < 2 && !G.free, kept = !free && (paid || safe()); // free: 最初の1回は、おためし / paid: この1打で、もうハートを払った。押された玉まで吐かれても、1打で減るハートは1コまで
  say(head, way ? (free || kept ? way : `ハート−1。${way}${fix && G.old && !helpOn() ? 'うすい点は、さっきの道。' : ''}`) /* 短く書いて、大きい字のまま3行までに収める */ : free ? 'はじめてなので、ハートはそのまま。玉は元の場所へ。' : paid ? '1打で減るハートは、1コまで。玉は元の場所へ。' : kept ? '最後のハートは、店主が守った。緑の線のとおりに飛ばしてみよう。' : eased ? 'ハートが1コ減った。店主が、動く物を手で止めてくれた。' : G.fail === 2 && G.hearts > 1 && helpOn() ? 'ハートが1コ減った。店主が、お手本の線をひいた。' : G.fail === 2 && G.hearts > 1 ? 'ハートが1コ減った。店主が、点線をのばしてくれた。' : G.old && G.hearts > 1 && !helpOn() ? 'ハートが1コ減った。うすい点は、さっき通った道。' : 'ハートが1コ減った。玉は元の場所へ。', 99); keep(); // 99: 次に打つまで、ほかの説明で上書きしない(ふき出しが消えたあとも、何をまちがえたか分かるように)
  if (free) { G.free = true; G.spat = G.spat || 'free'; G.combo = 0; float(q.x, q.y + (q.c === 4 || q.c === 6 ? 72 : 56),'おためし:ハート減らず', '#8ff0c0', 15, 6); } else { G.spat = kept && G.spat !== true ? 'free' : true; /* 店主が守った時は、ハートを払っていない */ loseHeart(kept); if (G.phase === 'over') { G.msg[1] = way ? `ハートが0で、閉店。${way}` : 'ハートがなくなった。今夜は、ここで閉店。'; if (way) G.pt = 3.2; /* 読む時間を少し長く(タップで飛ばせる) */ } /* 閉店する時も、どうすればよかったかを残す */ if (kept && G.phase !== 'over') float(q.x, q.y + (q.c === 4 || q.c === 6 ? 72 : 56),'ハートは減らない', '#8ff0c0', 15, 6); }
}
function ease(paid) { // 動く鏡や湯気のある卓で2回しくじったら、店主が手で止める。止まれば、お手本の線も出せる。paid: この1打のハートは、もう払った(のこり1コでも、営業はつづくので助ける)
  if (G.fail !== 2 || G.phase === 'over' || (G.hearts < 2 && !paid) || G.boss || G.mode === 'ichi' || still()) return false;
  G.mv = { n: 0, t: G.t, to: G.t, s: G.segs.filter(s => !s.dead && (s.rot || s.mx)).map(s => ({ s, a0: s.a0, rot: s.rot, cx: s.cx, mx: s.mx })), d: G.dots.filter(d => d.mx).map(d => ({ d, cx: d.cx, mx: d.mx })) }; // 止める前の動き(glide)
  for (const s of G.segs) { if (s.dead) continue; s.a0 += s.rot * G.t * .55; if (s.mx) s.cx += Math.sin(G.t * s.sp) * s.mx; s.rot = s.mx = 0; moveSeg(s, G.t); s.fl = 1; }
  for (const d of G.dots) { d.cx = d.x; d.mx = 0; }
  G.guide = null; float(180, openY('ピタッ。動きが止まった', 20, [264, 380, 420]), 'ピタッ。動きが止まった', '#8ff0c0', 20);
  return true;
}
const safe = () => rookie() && teach() && G.hearts <= 1; // はじめての人の最初の3卓では、最後のハートは減らない(練習中に閉店させない)
function loseHeart(kept) { // kept: しくじりには数えるが、ハートは減らさない(spit)
  G.combo = 0; G.ones = 0; G.missed = true;
  if (kept || safe() || G.phase === 'over') return; // 閉店が決まったあとに、別の玉も吐かれた時は、二重に数えない
  G.hearts--; shake = 10;
  if (G.hearts <= 0) { G.hearts = 0; G.phase = 'over'; G.pt = 2.5; G.shut = G.born; G.shk = G.shd = 0; sfx('over'); } // shut: 閉店の幕を下ろす卓の印(drawShut)
}
const orbR = (b, t) => b.r + 30 + (b.rage && b.d.lay === 'z3' ? 13 * (1 + Math.sin(t * 1.7)) * clamp((t - b.rt) / 1.5, 0, 1) : 0); // 八百屋が本気になると、キャベツの輪が広がったり縮んだりする
function orbPos(b, i) { const a = G.t * 1.3 + i * TAU / b.orb, d = orbR(b, G.t); return [b.x + Math.cos(a) * d, b.y + Math.sin(a) * d]; }
function bounceOff(m, x, y, rr, e) {
  const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy);
  if (d >= rr || d < 1e-6) return 0;
  const nx = dx / d, ny = dy / d;
  m.x = x + nx * rr; m.y = y + ny * rr;
  const vn = m.vx * nx + m.vy * ny;
  if (vn >= 0) return 0;
  m.vx -= (1 + e) * vn * nx; m.vy -= (1 + e) * vn * ny;
  return -vn;
}
const underB = b => b.r + ({ need: 34, steam: 28, ink: 28, fog: 44 }[b.d.act] || 22); // ボスのまん中から、体の下に文字を出す高さまで。顔・「さかさだけ」の札・浴衣のすそ・足・鏡の柄に重ねない
function bossTouch(b, m) {
  for (let i = 0; i < b.orb; i++) {
    const [x, y] = orbPos(b, i), s = bounceOff(m, x, y, R + 14, .9);
    if (s > 40) { sfx('wood', .8); burst(m.x, m.y, 4, '#a8e07a', 90); }
  }
  const sp = bounceOff(m, b.x, b.y, R + b.r, .95);
  if (sp < 30 || b.cd > 0) return;
  b.cd = .15;
  const f = m.form & 1, hot = b.d.act === 'steam' && (m.form & 2) > 0;
  if (b.d.act === 'need' && f !== b.need) { sfx('block'); float(b.x, b.y + underB(b), `${b.need ? 'さかさ' : 'おもて'}の玉で来い!`, '#fff', 15, 6); return; }
  if (!m.cnt) { sfx('block'); float(b.x, b.y + underB(b), m.bh === G.shots ? 'もう1回、鏡に当てて来い!' : '正面からは効かぬ!', '#fff', 15, 6); return; } // bh: この打で、もうダメージを与えた印(ためた反射は、当てた時に使い切る)
  const n = m.cnt, d = n * (hot ? 2 : 1) + pk('fist'); m.cnt = 0; m.bh = G.shots;
  if (n >= 4) award('hit4');
  if (hot) { m.prev = m.form; m.form ^= 2; m.anim = 1; float(b.x, b.y + underB(b), '点々アタック ×2', '#e2f7ff', 17, 6); } // 当てると点々がはじけ飛ぶ
  b.hp = Math.max(0, b.hp - d); b.hurt = 1; shake = 6 + d * 2; hold = Math.min(.05 + d * .03, .16);
  const pts = 80 * d * (d >= 3 ? 2 : 1);
  G.score += pts; sfx('hit', d); buzz(Math.min(20 + d * 10, 90));
  float(b.x, b.y - 10, `${d}`, '#fff', 34 + d * 5); float(b.x, b.y + underB(b), '+' + pts, '#ffe27a', 17, 6);
  burst(m.x, m.y, 14 + d * 5, '#ffd35a', 240);
  say(`${n}反射${hot ? '×点々' : ''}アタック!${d >= 3 ? ' 大ダメージ!' : ''}`, `${b.d.name}「${pick(b.d.hurt)}」`);
  if (!b.rage && b.hp > 0 && b.hp <= b.max / 2) { // 半分をきると本気。そのかわり打数をくれる
    b.rage = 1; b.rt = G.t; G.st += 2; sfx('whirl'); float(180, 292, '本気を出した!', '#ff9d7a', 27, -8); float(180, 328, '+2打', '#8ff0c0', 18, -8); /* ボスの体の下に出る得点より、さらに下 */
    Snd.mood(2, .125, 2); say(`${b.d.name}の動きが速くなった!`, b.d.mad || ''); /* 「本気を出した!」と「+2打」は、まん中に大きく出ている */
  }
  if (b.hp <= 0) {
    bump('boss'); b.dead = .001; G.phase = 'clear'; G.pt = 3; G.score += 500; sfx('boom'); voice(b.d.name, 72, .8, .5); /* ひっくり返っても、同じ名前を名のる */ shake = 18;
    for (let i = 0; i < (light ? 30 : 70); i++) part(b.x, b.y, rnd(-330, 330), rnd(-360, 200), rnd(.7, 1.8), pick(['#ffd35a', '#fff', '#cbb6ff', '#ff9d7a']), rnd(3, 8), i % 3 || 2); // 星と、かけら(うすい丸は、しみに見えるので使わない)
    G.tb = G.served.slice(-7).map(f => f.g); rain(b, 1); // 今夜届けた品が、お祝いに降る。スローと「撃破!」を見せてから
    float(180, 290, '撃破! +500', '#fff', 34); F[F.length - 1].w = calm ? 0 : .5; // スローでひっくり返る所(update の dying)を見せてから出す
    if (G.st > 0) { const v = G.st * 30; G.score += v; float(180, 334, `のこり${G.st}打 +${v}`, '#8ff0c0', 17); F[F.length - 1].w = .9; } // ふつうの卓と同じ、のこり打数のおまけ
    say(`${b.d.name}、ひっくり返る`, `「${b.d.end}」`);
  }
}
function settle() {
  const b = G.boss;
  if (G.mode === 'ichi') { missIchi(G.nd < 75 ? `おしい! 口まで、あと${Math.max(1, Math.round((G.nd - 19) * .6))}ミリ` : whyIchi(G.ms[0])); return; } // 条件をみたした玉が、いちばん近づいた時の距離
  G.phase = 'aim'; G.guide = null; G.by = undefined; // 案内帯は、1打ごとにいちばん読みやすい高さへもどす
  const l = G.lastM;
  if (!b && l && !l.dead && !teach() && wanted(l)) { // 届かずに止まると、ためた倍率が玉から落ちる
    const lost = powOf(l)[1]; // 玉の上に出ていた数字と同じ
    if (l.strokes > 0 && lost > 1) { part(l.x - 15, l.y - 15, -45, -150, .9, `×${lost}`, 28, 3); if (lost >= 4) sfx('wood', .5); }
  }
  if (!b && l && !l.dead && l.strokes > 0) { // 止まった玉が、いま何なのかをはっきり伝える
    const n = l.w.f[l.form].n, q = G.holes.find(x => !x.done && x.w === l.w);
    const KEEPS = '届かなくても、ここから続きを打てる。'; // 次にすること(鏡に当てる・口へ入れる)は、案内帯が同じ玉について言っている。説明欄では、同じことをくり返さない
    if (readyM(l)) {
      const nr = G.holes.some(x => !x.done && match(l, x) && Math.hypot(x.x - l.x, x.y - l.y) < 75); // 口のすぐ手前
      // 最初の3卓では、案内帯と説明欄が伝えるので、玉のそばには出さない。案内帯が出る卓でも、「注文と同じ!」は案内帯にまかせる(同じことを2か所に書かない)
      if (nr ? !teach() : !helpOn()) note(l, nr ? 'おしい! あと少し' : '注文と同じ!', nr ? '#ffd35a' : '#8ff0c0', nr ? 19 : 16);
      if (teach() && !hush()) { G.askM = l; /* 案内帯とお手本の線も、いま止まったこの玉の話にそろえる */ if (nr) say(`おしい! ${spot(q)}まで、あと少し`, '軽く引いて、離せば届く。'); else if (bothGo()) say('玉が2つとも、注文どおり', '点線が緑になったら、離す。'); /* 「どちらからでもOK」は案内帯が言う */ else say(`「${n}」のまま止まった`, KEEPS); } // 「○○の口へ」は案内帯が言うので、ここではくり返さない
    } else if (teach() && q && !hush()) {
      const o = G.ms.find(x => x !== l && !x.dead && readyM(x)); // o: もう注文どおりの、別の玉。ある時は、案内帯とお手本の線がそちらを指すので、いま止まった玉の直し方は、説明欄が言う
      if (!o) G.askM = l; // ない時は、案内帯とお手本の線を、いま止まった玉の話にそろえる(直し方は案内帯が言う)
      say(`「${n}」は、まだ注文とちがう`, o ? `${l.cnt ? 'もう1回、' : ''}鏡に当てると「${q.w.f[q.form].n}」。先に「${o.w.f[o.form].n}」を入れてもOK。` : KEEPS);
    } else if (q && G.why && G.why.q === q && !hush() && (l.form ^ q.form) === 1) { // 4卓目から: まちがえた客の玉が、届かずに止まった時。前の「何が届いた」はもう古いので、いまの姿から数えた直し方を出す
      say(`いまは「${n}」。${spot(q).replace(/口$/, '客')}の注文は「${q.w.f[q.form].n}」`, fixBy(l, 1));
    }
  }
  if (kiOn() && G.ki >= kiMax() && !G.kiSaid && !hush()) { /* 吐かれた理由を読んでいる時は、次に止まった時に伝える */ G.kiSaid = true; say('「天地返し」がたまった!', '右下の丸を押すと、玉が全部さかさまになる。'); }
  if (G.st <= 0 && !G.pecked && G.spat) { // 最後の1打で吐き出された時は、もうハートを払っているので二重に取らない
    const s = G.spat === 'free' ? '店主のおまけ +3打' : 'ハートのぶんで +3打';
    G.st = 3; float(180, openY(s, 20, [300, 380, 225]), s, '#8ff0c0', 20); if (!hush()) say('打数を使い切った!', G.spat === 'free' ? 'ハートはそのまま、3打だけおまけ。' : 'さっきのハートのぶんで、3打だけ延長。'); /* 吐かれた理由が出ている時は、そちらを読んでもらう */ // 「ハートはそのまま」と伝えた直後に、打数切れで減らさない
  } else if (G.st <= 0 && !G.pecked) {
    G.fail++; const eased = ease(), kept = safe(), s = kept ? '店主のおまけ +3打' : 'ハート1コで +3打'; loseHeart();
    if (G.phase === 'over') { say('打つ手がなくなった', b ? `${b.d.name}は、まだ立っている。のこり体力${b.hp}。` : '客たちは、口だけ残して帰った。'); return; }
    const tired = !!b && !b.dead && !b.tire && G.fail >= 2; if (tired) b.tire = 1; // ボスで2回打数を使い切ったら、ボスのほうも疲れて遅くなる(つまずいた時の助け)
    G.st = 3; float(180, openY(s, 20, [300, 380, 225]), s, kept ? '#8ff0c0' : '#ff9d8a', 20); say('打数を使い切った!', kept ? '最後のハートは減らさず、店主が3打おまけしてくれた。' : /* 「ハート1コで +3打」は卓のまん中に大きく出ているので、ここでは、ほかに変わったことだけを伝える */ tired ? `${b.d.name}も息切れして、動きが遅くなった。` : eased ? '店主が、動く物を手で止めてくれた。' : b && G.fail === 1 && (G.night || G.mode === 'endless') && b.max >= b.d.hp ? '店主が、点線をのばしてくれた。' /* drawAim の ext */ : '玉はそのまま。いまの場所から、続きを打てる。');
  }
  if (!b || b.dead) return;
  if (G.pecked) { G.pecked = false; return; }
  if (b.d.act === 'fog') {
    let n; do n = Math.floor(rnd(4)); while (n === G.fog || n === G.fog2);
    G.fog = n; G.fog2 = b.rage ? (n + 1 + Math.floor(rnd(3))) % 4 : -1; sfx('steam', 0); // 本気になると、2まい同時に曇らせる
    for (const i of [G.fog, G.fog2]) if (i >= 0) float([180, 300, 180, 60][i], [50, 264, 470, 264][i], 'はぁ〜っ', '#e4eef0', 18);
  } else if (b.d.act === 'paper') { // 本気になると、号外の紙をまいて道をふさぐ(2枚まで)
    G.segs = G.segs.filter(s => !s.dead);
    if (b.rage && G.segs.filter(s => s.k === 'n').length < 2) for (let i = 0; i < 12; i++) {
      const x = rnd(75, 285), y = rnd(275, 385), t = rnd(-16, 16);
      if (G.ms.some(m => Math.abs(m.x - x) < 68 && Math.abs(m.y - y) < 48) || G.segs.some(s => Math.abs(s.cy - y) < 36 && Math.abs(s.cx - x) < 90)) continue;
      G.segs.push(mkSeg([x - 36, y - t, x + 36, y + t, 'n'], false)); burst(x, y, 12, '#f1ead8', 130); float(x, y - 14, '号外!', '#fff', 19); sfx('tear');
      break;
    }
  } else if (b.d.act === 'need') {
    if (rnd() < .65) { b.need ^= 1; float(b.x, b.y + underB(b), b.need ? '次は「さかさ」!' : '次は「おもて」!', b.need ? '#cbb6ff' : '#ffe39a', 17, 6); }
  } else if (b.d.act === 'wind') { // 風むきが変わる。本気になると横風もまざる
    const w = G.wind[0], o = [w.ax, w.ay], v = b.rage ? 640 : 520;
    const [ax, ay] = pick((b.rage ? [[0, -v], [0, v], [v, 0], [-v, 0]] : [[0, -v], [0, v]]).filter(d => Math.sign(d[0]) !== Math.sign(o[0]) || Math.sign(d[1]) !== Math.sign(o[1])));
    w.ax = ax; w.ay = ay; float(180, 310, '風むきが変わった!', '#d6fff0', 19); sfx('steam', 0);
  } else if (b.d.act === 'steam') { // 湯気が、別の場所からわき出す
    const d = G.dots[0]; d.tx = b.rage ? rnd(120, 240) : rnd(85, 275);
    if (b.rage && !d.mt) { d.sp = 1.3; d.mt = 48; } // 本気になると、湯気もいっしょに踊る
    float(d.tx, d.y, 'もくもく', '#e2f7ff', 17); sfx('steam', 0);
  } else if (b.d.act === 'ink') { // 墨だまりは3つまで。古いものから消える
    const x = rnd(75, 285), y = rnd(285, 420);
    G.goo.push([x, y, b.rage ? 48 : 38]); if (G.goo.length > 3) G.goo.shift();
    sfx('gulp'); burst(x, y, 16, '#2a2340', 170); float(x, y, 'ブシュッ', '#d9c9ff', 18);
  } else if (b.d.act === 'peck') {
    for (const m of shuffle(G.ms.slice()).slice(0, b.rage ? 2 : 1)) { // 本気になると、玉を2つ同時につつく
      const a = rnd(TAU), v = rnd(200, 340);
      m.cnt = 0; m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; float(m.x, m.y - 26, 'コンッ!', '#fff', 18);
    }
    G.pecked = true; G.phase = 'roll'; G.rt = 0; shake = 7; sfx('wood', 1);
  }
}

/* ---------- 進行 ---------- */
const ZM = 1.08; // 決まる瞬間に寄る倍率。外わくは render で元の場所に描き直すので、大きくすると、わくのそばの玉がわくの上に重なって見える(render・zoomAt・plateAt が、全部これを使う)
function zoomAt(q) { // 決まる瞬間に寄る時の、寄る中心。皿を置く所(plateAt)も、同じ計算で「画面に残る範囲」を知る
  const bo = q === G.boss, el = Math.max(B + 2, q.x - 68), er = Math.max(B + 2, W - q.x - 68), et = bo ? 14 : Math.max(3, q.y - 110), lim = e => (ZM * e - 3) / (ZM - 1);
  return [bo ? 180 : clamp(q.x, W - lim(er), lim(el)), Math.min(q.y, lim(et))];
}
function update(dt) {
  T += dt; fdt = dt;
  shake = Math.max(0, shake - dt * 30);
  for (const p of P) { if (p.w > 0) { p.w -= dt; continue; } p.l -= dt; p.vy += (p.t === 0 ? 120 : p.t === 5 ? (p.c === 'drop' || p.c === 'coin' ? 300 : 20) /* しずくとお金は落ち、ほかはふわっとのぼる */ : 420) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6;
    if (p.t === 3 && ((p.x < 26 && p.vx < 0) || (p.x > W - 26 && p.vx > 0))) p.vx *= -.7; } // 飛びちった品は、わくではね返る(画面の外へ切れない)
  P = P.filter(p => p.l > 0);
  for (const f of F) { if (f.w > 0) { f.w -= dt; continue; } f.l -= dt; f.y += dt * (f.v === undefined ? -26 : f.v); } // w: 少し待ってから出す文字 / v: 流れる速さ(下向きが+)
  F = F.filter(f => f.l > 0);
  for (const q of Q) q.t += dt / q.d;
  Q = Q.filter(q => q.t < 1);
  for (const o of waves) o.t += dt / o.d;
  waves = waves.filter(o => o.t < 1);
  Snd.heat(G && !G.demo && !paused && G.mode !== 'ichi' ? G.combo : 0);
  if (G && T > 1.5 && !aim && !kb && ff === null && (paused || (fitLag < 4 /* 遅い端末では、タイトル・ひとやすみ・結果画面の間だけ調べる */ && G.phase === 'aim' && spinT <= 0 && G.mode !== 'ichi' && !(helpOn() && !(G.guide && G.guide.end))))) inBack(fitPump, dt > .024 || (light && !paused) /* 軽い表示の端末では、遊んでいる間はいつも短く */ ? 1 : paused && !G.demo ? (G.phase === 'done' ? 8 : 5) : 3); /* 画面の動きが遅れている端末(1コマ24ミリ秒より長い)では、1ミリ秒だけにして、遊ぶほうを優先する */ // 手のあいている時だけ、次の卓を点検しておく。ねらっている間・転がっている間・お手本をさがしている間は休む
  if (!G || (paused && !G.demo)) return;
  G.mt = (G.mt || 0) + dt;
  if (G.late && G.mt >= .6) { const l = G.late; G.late = null; if (!hush()) say(...l); } // 待たせていた変身の説明(sayFlip)
  if (G.mnMsg && G.msg === G.mnMsg && G.mt > 2.2 && !save.lab.mul) { save.lab.mul = 1; store(); } // 倍率の説明を、読める長さだけ出した
  if (G.goal && !G.goalOk && G.score >= G.goal && G.phase !== 'done') { // 目標をこえた瞬間を祝う(1回の営業で1度だけ)
    const s = G.mode === 'night' ? '★の目標を達成!' : '自分の最高点をこえた!';
    G.goalOk = true; Snd.title(); float(180, openY(s, 23, G.phase === 'clear' ? [396, 440, 300] : [440, 396, 300]), s, '#ffd35a', 23); // 片づけた時は、下から出る知らせ(drawToast)に隠れない高さに。営業中は、案内帯(380〜408)をよける
    const f = F[F.length - 1]; f.l = f.ml = 2;
  }
  spinT = Math.max(0, spinT - dt / .9);
  if (G.mode === 'ichi') {
    if (G.phase === 'think') { inBack(pump, 18); if (PZC[G.night]) loadIchi(); return; }
    if (G.phase === 'aim' && !aim) inBack(pump, 5); // 待っている間に、次の問題を用意しておく
  }
  if (G.phase === 'aim' && helpOn()) inBack(runGuide, aim ? 3 : G.fail >= 2 ? 10 : 7); // つまずいている時は、線を早く出す
  // 決まりそうな時はスローに
  let near = false, zq = null;
  const last = G.holes.filter(q => !q.done).length === 1; // 最後の1人は、1反射でも見せ場にする
  if (G.phase === 'roll') for (const m of G.ms) {
    if (m.cap && m.cap.ok && !m.dead && m.cnt >= (last ? 1 : 2)) zq = m.cap.q;
    if (m.dead || m.cap || m.cnt < (last ? 1 : 2) || Math.hypot(m.vx, m.vy) < 170) continue;
    for (const q of G.holes) if (!q.done && !q.busy && q.w === m.w && q.form === m.form) {
      const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy);
      if (d < 95 && (m.vx * dx + m.vy * dy) > 0 && m.cnt >= (G.need || 0)) { near = true; zq = q; }
    }
  }
  const bo = G.boss;
  if (bo && !bo.dead && G.phase === 'roll') for (const m of G.ms) { // ボスへのとどめになる玉が近づいた時も、スローで見せる
    if (!m.cnt || (bo.d.act === 'need' && (m.form & 1) !== bo.need) || m.cnt * (bo.d.act === 'steam' && m.form & 2 ? 2 : 1) + pk('fist') < bo.hp) continue;
    const dx = bo.x - m.x, dy = bo.y - m.y;
    if (Math.hypot(m.vx, m.vy) > 120 && Math.hypot(dx, dy) < bo.r + R + 60 && m.vx * dx + m.vy * dy > 0) { near = true; zq = bo; }
  }
  const dying = !!bo && bo.dead > 0 && bo.dead < .22 && !calm; // ボスをたおした直後の約0.6秒。寄ったまま、スローでひっくり返る
  if (dying) zq = bo;
  if (zq && !calm) { // 決まる瞬間に、客へぐっと寄る。注文の札や体力の棒が、画面の外へ切れない所を中心にする
    [G.zx, G.zy] = zoomAt(zq); G.zq = zq;
  }
  if (near) { G.tht = (G.tht || 0) - dt; if (G.tht <= 0) { G.tht = .34; sfx('thump'); } } else G.tht = 0; // 決まりそうなスローの間だけ、胸の音が鳴る
  G.zm = lerp(G.zm || 0, zq && !calm ? 1 : 0, clamp(dt * 7, 0, 1));
  // 全部の玉がのろのろになったら、止まるまでを少し速く進めて待ち時間を減らす。注文どおりの玉が口の近くにいる時は「届くか?」の見せ場なので、そのまま
  const lazy = G.phase === 'roll' && !zq && G.rt > .5 && G.ms.every(m => m.dead || (!m.cap && Math.hypot(m.vx, m.vy) < 110
    && !((m.vx || m.vy) && G.holes.some(q => !q.done && match(m, q) && Math.hypot(q.x - m.x, q.y - m.y) < 150))));
  ts = lerp(ts, near || dying ? .28 : ff !== null && G.phase === 'roll' && !zq ? 3 : lazy ? 1.9 : 1, clamp(dt * 14, 0, 1));
  const sd = hold > 0 ? 0 : dt * ts;
  hold = Math.max(0, hold - dt);
  lag += sd / H;
  const n = Math.max(0, Math.round(lag));
  lag -= n;
  for (let i = 0; i < n; i++) { if (G.mode === 'ichi' && G.phase !== 'roll') break; step(H); }
  if (G.mode === 'ichi' && G.phase === 'roll' && G.ms[0] && !G.ms[0].cap && n) {
    const m = G.ms[0], q = G.holes[0]; G.trail.push([m.x, m.y, m.form]);
    if (match(m, q) && m.cnt >= (G.need || 0)) G.nd = Math.min(G.nd, Math.hypot(q.x - m.x, q.y - m.y));
  }
  for (const m of G.ms) { m.anim = Math.max(0, m.anim - dt / .38); m.sq = Math.max(0, m.sq - dt / .17); }
  for (const s of G.segs) s.fl = Math.max(0, s.fl - dt * 3);
  for (const s of G.por) s.fl = Math.max(0, s.fl - dt * 3);
  for (const s of G.dots) s.fl = Math.max(0, s.fl - dt * 2);
  if (G.ray) { G.ray.t -= dt / .9; if (G.ray.t <= 0) G.ray = null; }
  for (let i = 0; i < 4; i++) G.bf[i] = Math.max(0, G.bf[i] - dt * 3);
  for (const q of G.holes) { q.mt += dt; q.st -= dt; if (q.snap > 0) q.snap -= dt; if (q.pk > 0) q.pk -= dt; if ((aim || kb) && q.mt > .5) q.st = Math.min(q.st, 0); /* 狙い始めたら、せりふを消して注文の札にもどす */ if (q.mood === 'bad' && (q.mt > 2 || q.st < -.25)) q.mood = 'wait'; }
  if (G.phase === 'aim' && !aim && !kb && spinT <= 0) { G.idle = (G.idle || 0) + dt; if (G.idle > 8) { G.idle = -5; growl(); } } else G.idle = 0; // 8秒考えこむと、客のおなかが鳴る。そのあとは13秒ごと
  if (G.boss) { G.boss.pk = Math.max(0, (G.boss.pk || 0) - dt); G.boss.hurt = Math.max(0, G.boss.hurt - dt * 2); if (G.boss.dead) G.boss.dead += dt * (dying ? .35 : 1); }
  if (G.phase === 'demo') {
    G.pt -= dt;
    if (G.host) { G.host.mt += dt; if (G.host.mood === 'ok' && G.host.mt > (TASTE[G.host.atn] ? 1.8 : .9)) G.host.mood = 'wait'; }
    for (let i = 0; i < G.ms.length; i++) for (let j = i + 1; j < G.ms.length; j++) { // 名札が重なりそうな玉どうしは、そっと左右に離す
      const a = G.ms[i], b = G.ms[j], ta = a.y + (tagUp(a) ? -35 : 31), tb = b.y + (tagUp(b) ? -35 : 31);
      if (Math.abs(a.x - b.x) > 66 || (Math.abs(ta - tb) > 25 && Math.abs(ta - b.y) > 32 && Math.abs(tb - a.y) > 32)) continue;
      const d = (b.x < a.x ? -1 : 1) * 80 * dt; a.x -= d; b.x += d;
    }
    if (G.pt < 0) { // 見本の玉も、指で引いて離す動きで飛ばす。説明文の「引っぱって、離す」が、見て分かるように(描くのは drawPull)
      if (!G.pl) {
        const m = pick(G.ms); let a = 0;
        for (let i = 0; i < 16; i++) { a = rnd(TAU); const x = m.x - Math.cos(a) * 50, y = m.y - Math.sin(a) * 50; if (x > B + 10 && x < W - B - 10 && y > G.dt - 8 && y < G.db + 8 && !(m.td && Math.abs(x - m.x) < 30 && (y - m.y) * m.td > 0) /* 自分の名札にも重ねない */ && !(G.host && Math.hypot(x - G.host.x, y - G.host.y) < 44)) break; } // 引く指が、鏡や常連さんに重ならない向き
        G.pl = { m, a, t: 0 };
      }
      const o = G.pl, m = o.m; o.t += dt; m.vx = m.vy = 0; m.cnt = 0;
      if (o.t > .8) { const v = rnd(520, 720); m.vx = Math.cos(o.a) * v; m.vy = Math.sin(o.a) * v; dent(m, m.vx, m.vy, 400); G.pl = null; G.pt = 1.4; }
    }
    return;
  }
  if (G.phase === 'intro') { G.pt -= dt; if (G.pt <= 0) { G.phase = 'aim'; carryAim(); } }
  else if (G.phase === 'roll') {
    G.rt += sd;
    const cap = G.ms.some(m => m.cap);
    if (G.rt > 14 && !cap) for (const m of G.ms) m.vx = m.vy = 0;
    if (!cap && !G.ms.some(m => !m.dead && (m.vx || m.vy))) { settle(); carryAim(); }
  } else if (G.phase === 'clear' || G.phase === 'over') {
    G.pt -= dt;
    if (G.pt <= 0) {
      if (G.phase === 'over') finish(false);
      else if (G.mode === 'ichi') { if (G.night >= PZN - 1) { G.phase = 'done'; show('ichi'); } else { G.night++; loadIchi(); } }
      else if (G.mode === 'night') { G.ti++; if (G.ti > NIGHTS[G.night].t.length) finish(true); else loadTable(); }
      else { G.k++; G.healed = G.k % 6 === 0 && G.hearts < G.maxH; if (G.healed) G.hearts++; if (G.k >= 12) award('k12'); if (G.k % 3 === 0) offer(); else loadTable(); }
    }
  }
}
const payOf = s => Math.round(s / 10 * (1 + .25 * up('gold'))); // 得点をGになおす
function bank() { // かせぎと無限営業の記録を保存する。結果画面でも、途中でやめる時も、必ずここを通る
  const gain = Math.max(0, payOf(G.score) - (G.paid || 0)); // つづきからの分は二重に払わない
  G.paid = (G.paid || 0) + gain; save.g += gain;
  G.earn = (G.earn || 0) + gain; // この営業でかせいだ合計。途中で画面を閉じて先に保存した分も、結果画面の「かせいだ」に入れる
  if (G.mode === 'endless') { save.best = Math.max(save.best, G.score); save.bestK = Math.max(save.bestK, G.k); }
  store();
  return G.earn;
}
function keepNow() { // 画面を閉じた時・別のアプリへ移った時: そのまま終了されても、かせぎと無限営業の記録が残るように、いまの分を保存する
  if (!G || G.demo || G.mode === 'ichi' || G.phase === 'done' || !(G.score > 0)) return;
  if (wonNow()) { // ボスをたおして、結果画面が出る直前だった時は、クリアの記録と★も残す
    const r = G.rec0 = G.rec0 || save.n[G.night] || { s: 0, st: 0 }; // rec0: この営業より前の記録(結果画面の「はじめて完売!」などに使う)
    save.n[G.night] = { s: Math.max(r.s, G.score), st: Math.max(r.st, starsNow()) };
  }
  bank();
}
const starsNow = () => 1 + (G.missed ? 0 : 1) + (G.score >= NIGHTS[G.night].goal ? 1 : 0); // クリアした夜の★の数
const wonNow = () => G.mode === 'night' && G.phase === 'clear' && G.ti >= NIGHTS[G.night].t.length; // ボスをたおして、結果画面が出る直前か
const quitting = () => $('pause').classList.contains('on') && !!G && !G.demo && G.mode !== 'ichi' && G.score > 0 && G.phase !== 'done'; // 「ひとやすみ」から営業をやめる時
function dishOf() { // 今夜の献立: 届けた品を2つまぜた、でたらめな料理の名前(「夏とコネの定食」)。短くて、記号のない名前だけを使う
  const l = shuffle([...new Set(G.served.map(f => f.k))].filter(s => /^[^()〜…!?、「」]{1,4}$/.test(s)));
  return l.length < 2 ? '' : `${l[0]}と${l[1]}の${pick(['定食', 'パフェ', '盛り合わせ', 'もなか', 'フルコース', 'まんぷく弁当', 'お茶づけ', 'クリームソーダ'])}`;
}
function finish(win) {
  G.phase = 'done';
  if (!win && G.mode === 'night' && !G.ti) { ct0.c = G.nog === G.key ? 2 : ct0.n === G.night ? ct0.c + 1 : 1; ct0.n = G.night; } // 1卓目で負けた回数(lost0)
  const nb0 = G.score > G.sb, gain = bank(); // sb: 営業を始めた時の最高点(途中で保存しても、「新記録!」を見落とさない)
  save.fin = 1; Snd.mood(0, .25, 3); // 結果画面では、のんびりした曲にもどす
  if (win && G.night === 5) award('n5');
  if (win && G.night === 6) award('n6');
  if (win && G.night === 7) award('n7');
  let h = '', stars = 0;
  if (G.mode === 'night') {
    const N = NIGHTS[G.night], rec = G.rec0 || save.n[G.night] || { s: 0, st: 0 };
    if (win) stars = starsNow();
    const nb = win && G.score > rec.s;
    if (win) Snd.medal(stars); // 星の数だけ長いファンファーレ
    if (win) save.n[G.night] = { s: Math.max(rec.s, G.score), st: Math.max(rec.st, stars) };
    h = `<h2>${stars === 3 ? '完ぺきな一夜' : win ? '本日も完売' : '閉店…'}</h2><div class="stars">${[0, 1, 2].map(i => (i < stars ? '<em>★</em>' : '★')).join('')}</div>
      <div class="big">${G.score.toLocaleString()}</div><p>${nb && rec.s ? `最高記録を ${(G.score - rec.s).toLocaleString()}点 更新!` : `第${G.night + 1}夜 ${N.name}${nb ? `を、はじめて完売!${G.night ? '' : '<br>タイトルに<b>「無限営業」</b>が開いた'}` : rec.s ? ` / 最高 ${rec.s.toLocaleString()}点` : ''}`}</p>`;
    if (win && stars < 3) h += `<p class="sm"><b>のこりの★</b> ${[G.missed ? 'ハートを減らさない' : '', G.score < N.goal ? `得点あと${(N.goal - G.score).toLocaleString()}` : ''].filter(Boolean).join(' / ')}</p>`; // まだ取れていない星の条件だけを出す
    if (win && G.night === 5) h += '<p>王の鏡をみがいたら、<br>映ったのは店主の顔だった。<br>その顔が、手まねきをしている。</p>'; // 結末の文は、1行20文字まで(紙の幅は約298。21文字をこえると、最後の1〜3文字だけが次の行に落ちる)
    if (win && G.night === 6) h += '<p>鏡のむこうにも、同じ店があった。<br>看板は「堂金錬さかさ」。<br>店主はさかさに会釈して、<br>どちらの店も、明日また開く。</p>';
    if (win && G.night === 7) h += '<p>峠をこえると、風はぴたりとやんだ。<br>負けつづけた令嬢は、<br>いま皿洗いとして働いている。<br>「ワタシ、マケマシタワ」が、<br>店のあいさつになった。</p>'
      + `<div class="cast"></div><p class="sm">常連さん一同「明日も、さかさに来ます」</p><p><b>全8夜 ★${starSum()}/${NIGHTS.length * 3}</b>${starSum() >= NIGHTS.length * 3 ? '<br>ぜんぶそろった。★は、さかさにしても★。' : ''}</p>`; // エンディング: 常連さんが勢ぞろい
  } else {
    if (nb0) Snd.medal(3);
    h = `<h2>${nb0 ?'新記録!' : '閉店'}</h2><div class="big">${G.score.toLocaleString()}</div><p>${G.k}卓こなした / ${nb0 || G.score >= save.best ? `最高 ${save.best.toLocaleString()}点` : `最高まで あと${(save.best - G.score).toLocaleString()}点`}</p>`;
    const ps = perkNames(); if (ps.length) h += `<p class="sm"><b>今回のお札</b> ${ps.join('、')}</p>`;
  }
  if (!win && G.boss && !G.boss.dead) h += `<p><b>${G.boss.d.name}</b>の体力 のこり${G.boss.hp}/${G.boss.max}${G.boss.hp <= Math.max(3, G.boss.max * .25) ? '<br>あと一歩だった!' : ''}</p>`; // 負けた時は、どこまで行けたかを伝える
  else if (!win && G.mode === 'night') h += `<p class="sm">ボスまで あと${NIGHTS[G.night].t.length - G.ti}卓</p>`;
  h += `<p><b>+${gain}G</b> かせいだ / 最高 ${G.best || 0}反射</p>`;
  if (G.served.length) h += `<div class="served">${G.served.slice(-7).map((f, i) => (ICO.has(f.g) ? `<canvas width="76" height="76" data-g="${f.g}" data-v="${f.n}" style="animation-delay:${.6 + i * .09}s"></canvas>` : `<i data-v="${f.n}" style="animation-delay:${.6 + i * .09}s" class="${Array.from(f.g).length > 1 && !isEmo(f.g) ? 'lg' : ''}">${f.g}</i>`)).join('')}</div>`;
  const rep = G.top && G.top.rep; if (rep) h = h.replace('<div class="served">', '<div class="served more">'); // more: 低い画面では、「今夜の一打」があれば品の絵の列を省く
  const sum = `お届け ${G.served.length}品 / うち1打で <b>${G.oneN}品</b>${G.tips ? `${rep ? '<br>' : ' / '}チップ ${G.tips}回` : ''}`;
  if (rep) h += `<div class="rep"><button class="repb" data-a="big" aria-label="今夜の一打を大きく見る"><canvas width="176" height="258"></canvas></button><div><p><b>今夜の一打</b> <span style="font-size:12.5px;white-space:nowrap">押すと大きく</span></p><p>「${G.top.k}」<b>+${G.top.p.toLocaleString()}</b></p><p class="sm">${G.top.how}</p><p class="sm">${sum}</p></div></div>`;
  else if (G.served.length) h += `<p class="sm">${sum}</p>`;
  const dish = dishOf(); if (dish) h += `<p class="sm dish"><b>今夜の献立</b> 「${dish}」</p>`; // 低い画面では省く(1画面に収めるため。index.html の .dish)
  // 読むものを減らすため、称号・図鑑・お品書きは、押すと開く所にまとめる
  const fold = [G.got ? `<b>新しい称号</b> ${G.got.join('、')}` : '', G.news ? `<b>図鑑</b> ${G.news}語 ふえた(${seenCount()}/${FORM_TOTAL})` : '', misOpen() ? `<b>今日のお品書き</b> ${misDone()}/3${misDone() === 3 ? ' 完売!' : ''}` : ''].filter(Boolean);
  let odd = null, pic = null; // pic: 珍事件や感想にそえる絵(客の顔と、その品)
  if (G.wrong.length) { const say1 = G.wrong.filter(w => w[6]), w = odd = pick(say1.length ? say1 : G.wrong); pic = [w[3], 'bad', w[4], w[5], w[2] && !w[6] ? 'sick' : '']; /* 別の品が届いた時は、営業中と同じ困り顔に */ h += `<div class="scene miss"><p class="sm"><b>今夜の珍事件</b><br>「${w[0]}」のはずが「${w[1]}」${w[2] ? `<span class="tall"><br>客の証言${w[2][0] === '「' ? w[2] : `「${inq(w[2])}」`}</span>` : ''}</p></div>`; const memo = win ? '' : G.boss ? (G.boss.dead ? '' : G.boss.d.tip) : G.why && !G.why.q.done ? G.why.t[1] : ''; if (memo) h += `<p class="sm"><b>店主のメモ</b> ${memo}</p>`; /* 負けた時は、次に役立つことを1つ残す: ボスなら弱点、ふつうの卓なら、まちがえたままの注文をどうすればよかったか(低い画面でも出す。すぐ上の「客の証言」は省かれるので、その分に入る) */ } // w[6]: さかさの姿が届いた時。変身の笑いがある証言なので、先に選ぶ
  else if (!win) h += `<p class="sm miss">${G.hearts > 0 ? pick(LINES.over) : `<b>店主のメモ</b><br>${G.boss ? G.boss.d.tip : '点線が口まで届いて、緑になったら離しどき'}<span class="tall"><br>${pick(LINES.over)}</span>`}</p>`; // 打つ手がなくなって負けた時は、次に役立つことを1つだけ
  else if (G.eat.length) { const e = pick(G.eat); pic = [e.c, 'ok', e.g, e.s]; h += `<div class="scene miss"><p class="sm"><b>お客さまの声</b> ${REG[e.c].n}<br>${pick(VOICE[e.v]).split('{k}').join(e.k).split('{n}').join(e.n)}</p></div>`; } // 珍事件がない夜は、届けた品の感想
  if (fold.length) h += `<details class="fold"><summary>${G.got ? `新しい称号 ${G.got.length}つ` : 'くわしい記録'}</summary>${fold.map(s => `<p class="sm">${s}</p>`).join('')}</details>`;
  h += '<button class="copy" data-a="copy">結果を文にしてコピー</button>';
  G.share = [`さかさ錬金堂 ${G.mode === 'night' ? `第${G.night + 1}夜「${NIGHTS[G.night].name}」${win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '閉店…'}` : `無限営業 ${G.k}卓`} ${G.score.toLocaleString()}点`,
    odd ? `今夜の珍事件: 「${odd[0]}」のはずが「${odd[1]}」` : '', G.top ? `今夜の一打: 「${G.top.k}」${G.top.how} +${G.top.p.toLocaleString()}` : '', dish ? `今夜の献立: 「${dish}」` : ''].filter(Boolean).join('\n');
  $('result').classList.toggle('gold', stars === 3 || (G.mode === 'endless' && nb0)); // ★3つと新記録の時は、うしろに後光がさす
  $('rsheet').innerHTML = h; $('rsheet').scrollTop = 0;
  try { // ここは飾りの絵だけ。もし描けなくても、得点とボタンは必ず出す(結果画面が開かずに、先へ進めなくなるのを防ぐ)
  $('rsheet').querySelectorAll('canvas[data-g]').forEach(k => ICO.draw(k.getContext('2d'), k.dataset.g, 38, 38, 68));
  const scene = $('rsheet').querySelector('.scene');
  if (scene && pic) { // 似顔絵をさわると、その客の声で品の名前を言う(ちがう品だった時は、聞き返す)
    const k = portrait(pic[0], pic[1], pic[2], pic[3], pic[4]);
    k.dataset.v = pic[3]; k.dataset.b = VHZ[pic[0]]; if (pic[1] === 'bad') k.dataset.q = 1;
    scene.insertBefore(k, scene.firstChild);
  }
  const cast = $('rsheet').querySelector('.cast');
  if (cast) REG.forEach((r, i) => { const k = portrait(i); k.style.animationDelay = `${.8 + i * .12}s`; cast.appendChild(k); });
  countUp($('rsheet').querySelector('.big'), G.score);
  if (rep) playReplay($('rsheet').querySelector('.rep canvas'), rep);
  } catch (e) { console.warn('結果画面の絵を省略', e); }
  /* つぎに行く所。最後の夜のあとは、★がいちばん足りない夜へ。★が全部そろっていれば、無限営業へ。いまの夜がいちばん足りない時は出さず、「もう一度」にまかせる */
  const fin = win && G.mode === 'night' && G.night === NIGHTS.length - 1, full = starSum() >= NIGHTS.length * 3, ni = fin ? nextNight() : Math.min(G.night + 1, NIGHTS.length - 1), nx = NIGHTS[ni] || NIGHTS[0];
  const onward = win && G.mode === 'night' && (!fin || full || ni !== G.night), rn = $('rnext');
  rn.style.display = onward ? '' : 'none';
  rn.dataset.a = fin && full ? 'endless' : 'next'; rn.dataset.i = ni;
  rn.innerHTML = fin && full ? '無限営業へ<small>鏡の店は、まだまだ開いている</small>' : fin ? `★をあつめに行く<small>第${ni + 1}夜 ${nx.name}: あと${3 - (save.n[ni] ? save.n[ni].st : 0)}つ</small>` : `つぎの夜へ<small>${nx.name}: ${nx.sub}</small>`;
  const cont = !win && G.mode === 'night' && G.ti > 0; // 2卓目より先で負けたら、その卓からやり直せる
  $('rcont').style.display = cont ? '' : 'none';
  const soft = cont && !G.boss && (G.nog === G.key || (G.ctI === G.ti && G.ctN >= 1)); // 次に「つづける」を押すと、やさしい卓に入れかわるか(loadTable の res と同じ条件)
  $('rcont').innerHTML = `この卓からつづける<small>${soft ? 'やさしい卓に入れかわる・得点は半分' : cont && G.boss ? 'ボスの傷は残る・得点は半分' : 'ハート2コ・得点は半分'}</small>`;
  $('rretry').className = onward || cont ? 'btn' : 'btn main'; // 上に大きいボタンがない時は、「もう一度」を大きく
  $('rretry').innerHTML = cont ? '1卓目からやり直す' : `もう一度${win && G.mode === 'night' && NIGHTS[G.night].sw ? '<small class="tall">卓が、少し入れかわる</small>' : !win && lost0() >= 2 ? '<small>1卓目は、やさしい卓になる</small>' : ''}`;
  resT = performance.now();
  $('rsheet').classList.remove('turn'); void $('rsheet').offsetWidth; $('rsheet').classList.add('turn'); // 結果の紙は、さかさまに出てきて、くるっと起き上がる
  store(); show('result');
}
let resT = -1e9; // 結果画面を出した時刻
let pauT = -1e9; // 「ひとやすみ」を出した時刻

function copyText(s, el) { // 結果の文を、端末のクリップボードに入れるだけ(どこにも送らない)
  const say2 = ok => { el.textContent = ok ? 'コピーした!' : 'この端末ではコピーできなかった'; setTimeout(() => { el.textContent = '結果を文にしてコピー'; }, 2200); };
  const old = () => { // 新しい方法が使えない端末用
    const t = document.createElement('textarea');
    try { t.value = s; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, s.length); return document.execCommand('copy'); } catch (e) { return false; } finally { t.remove(); }
  };
  try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(s).then(() => say2(true), () => say2(old())); return; } } catch (e) { /* 下の方法で続行 */ }
  say2(old());
}
function countUp(el, v) {
  if (!el || calm) return;
  const t0 = performance.now();
  let n = 0; // 数え上げの音を鳴らした回数
  const f = () => {
    const p = clamp((performance.now() - t0) / 900, 0, 1);
    el.textContent = Math.round(v * (1 - (1 - p) ** 3)).toLocaleString();
    if (v > 0 && p < 1 && p * 11 >= n) { n++; if (Snd.count) Snd.count(p); }
    if (p < 1 && el.isConnected) requestAnimationFrame(f);
    else if (p >= 1 && v > 0 && el.animate) el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); // 数え終わったら、ぽんとはねる
  };
  f();
}

/* ---------- 今夜の一打 ----------
   結果画面で、いちばん得点の高かった一打を小さな卓でくり返し見せる */
const bigOn = () => $('rbig').classList.contains('on');
let bigN = 0; // 大きな再現を開いた回数。とじて、すぐ開き直しても、前の再生が残らないように
function openBig() { // 小さい再現を押すと、大きく、音つきで見せる
  if (!G || G.phase !== 'done' || !G.top || !G.top.rep) return;
  bigN++; $('rbig').classList.add('on');
  $('rbigt').textContent = `「${G.top.k}」 ${G.top.how} +${G.top.p.toLocaleString()}`;
  playReplay($('rbigc'), G.top.rep, bigN);
  if (keyed) $('rbig').querySelector('.btn').focus();
}
function closeBig() { $('rbig').classList.remove('on'); }
function bigFace(o, m, end) { // 大きな再現では、客を本番と同じ顔で描く。玉を目で追い、食べると、品に合わせて顔が変わる
  const G0 = G, t = performance.now(), md = end ? 'ok' : 'wait', q = o.hq = o.hq || { x: o.x, y: o.y, c: o.c, eyes: REG[o.c].e, ph: 0, mood: 'wait', mt: 0, t0: t, atn: o.w.f[o.tr[o.tr.length - 1][2]].n };
  if (q.mood !== md) { q.mood = md; q.t0 = t; }
  q.mt = calm ? 9 : (t - q.t0) / 1000;
  c.save();
  try { G = { ms: end ? [] : [{ x: m[0], y: m[1], vx: 1, vy: 0 }] }; c.translate(o.x, o.y); c.scale(1.2, 1.2); c.translate(-o.x, -o.y); drawHole(q); } finally { G = G0; c.restore(); }
}
function bigSound(o, a, b, rev) { // 大きな再現の音。a=前のコマ b=いまのコマ。名前が変わった所で鏡の音、口に届いたら客が品の名前を言う
  const tr = o.tr, e = tr.length - 1, d = b < a ? -1 : 1;
  let hit = -1, n = 0;
  for (let j = 1; j <= Math.max(a, b); j++) if (tr[j][2] !== tr[j - 1][2]) { n++; if (d > 0 ? j > a && j <= b : j > b && j <= a) hit = n; }
  if (hit > 0) Snd.mirror(hit, tr[b][2] & 1 ? 1 : -1);
  if (!rev && b === e && a !== e) { Snd.gulp(); Snd.speak(o.w.f[tr[e][2]].n, VHZ[o.c], .65, .3); }
  if (rev && a === e) Snd.spit(); // 逆再生では、客が品を口から出す
  if (rev && b === 0 && a > 0) Snd.speak(o.w.f[tr[0][2]].n, 215, .5, .1); // 元の名前にもどって、名のる
}
function playReplay(el, o, id) { // id: 大きな再現の時だけ(openBig の回数)
  if (!el) return;
  const g = G, n = o.tr.length, rate = Math.max(1 / (REC * H), n / (id ? 4 : 2.6)), t0 = performance.now(); // 長い一打は、2.6秒(大きな再現では4秒)に収まる速さで
  let was = 0; // 前に描いたコマ(音を鳴らす所をさがす)
  const f = () => {
    if (G !== g || g.phase !== 'done' || !el.isConnected || (id && (id !== bigN || !bigOn()))) return;
    if (!id && bigOn()) { requestAnimationFrame(f); return; } // 大きな再現のうしろでは、描くのを休む
    // 再生 → 1.5秒止まる → 逆再生(1.5倍の速さ) → 0.5秒止まる、のくり返し
    const go = n / rate, bk = go / 1.5, s = ((performance.now() - t0) / 1000) % (go + 1.5 + bk + .5), r = s - go - 1.5, rev = !calm && r > 0;
    const i = calm ? n - 1 : rev ? n - 2 - Math.floor(r * rate * 1.5) : Math.floor(s * rate);
    try {
      const k = clamp(i, 0, n - 1);
      drawReplay(el, o, k, rev);
      if (id && !calm && k !== was) { if (rev || k > was) bigSound(o, was, k, rev); was = k; } // くり返しで最初にもどる時は、鳴らさない
    } catch (e) { console.warn('一打の再現を中止', e); return; }
    if (!calm) requestAnimationFrame(f);
  };
  f();
}
function drawReplay(k, o, i, rev) { // rev: 逆再生中。客が品を口から出し、玉は元の名前にもどりながら帰っていく
  const c0 = c, z = k.width / W, t = o.t + i * REC * H, end = i >= o.tr.length - 1;
  try {
    c = k.getContext('2d'); c.setTransform(z, 0, 0, z, 0, 0); c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round';
    c.fillStyle = '#6b3f1a'; c.fillRect(0, 0, W, FH); c.fillStyle = '#1d4a40'; c.fillRect(16, 16, W - 32, FH - 32);
    [[0, 0, W, 16], [W - 16, 0, 16, FH], [0, FH - 16, W, 16], [0, 0, 16, FH]].forEach((r, j) => { if (o.b[j] === 'm') { c.fillStyle = '#d5efff'; c.fillRect(...r); } });
    for (const g of o.goo) circ(g[0], g[1], g[2], 'rgba(150,90,190,.5)');
    for (const d of o.dots) circ(d.cx + (d.mx ? Math.sin(t * d.sp) * d.mx : 0), d.y, d.r, 'rgba(226,247,255,.4)');
    for (const p of o.por) for (const j of [0, 1]) { circ(p.x[j], p.y[j], 24, PCOL[p.i % 2]); circ(p.x[j], p.y[j], 14, '#33566b'); }
    for (const w of o.wind) { // 風の帯。玉が曲がったわけが分かるように
      c.fillStyle = 'rgba(214,255,240,.16)'; c.fillRect(w.x, w.y, w.w, w.h);
    }
    for (const s of o.segs) {
      const at = s.o.as === o.sn ? s.o.at : 1e9; // この一打で割れた鏡は、割れた所から消える(逆再生では、元にもどる)
      if (i >= at) {
        const k = (i - at) / 14; // 割れた直後だけ、かけらが飛ぶ
        if (k < 1) for (let j = 0; j < 7; j++) circ(lerp(s.x1, s.x2, j / 6) + (j - 3) * k * 9, lerp(s.y1, s.y2, j / 6) + (j % 2 ? 1 : -1) * k * 34, 7 * (1 - k), '#d5efff');
        continue;
      }
      if (s.rot || s.mx) moveSeg(s, t);
      c.lineWidth = 13; c.strokeStyle = s.k === 'w' ? '#b57a3c' : '#d5efff'; ln2(s.x1, s.y1, s.x2, s.y2);
      if (s.k === 'c') { c.lineWidth = 5; c.strokeStyle = '#38566a'; for (const j of [.25, .5, .75]) { const x = lerp(s.x1, s.x2, j), y = lerp(s.y1, s.y2, j); ln2(x - 5, y - 6, x + 5, y + 6); } } // ひび
    }
    if (rev) txt('◀◀ 逆再生', 180, o.y > 230 && o.y < 370 ? 110 : 300, 50, '#bfe6ff', 'center', GOT, 800); // 玉・線・客のうしろに描く(帰ってくる玉を隠さない)
    const large = k.width > 300;
    if (large) { if (!end) bigFace(o, o.tr[i], false); } else { circ(o.x, o.y, 38, COLS[o.c]); circ(o.x, o.y + 2, 24, '#3a1012'); }
    const line = (tr, w, col) => {
      c.lineWidth = w;
      for (let j = 1; j <= Math.min(i, tr.length - 1); j++) {
        const a = tr[j - 1], b = tr[j];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 45) continue; // くぐり鏡で飛んだ所は、線をつながない
        c.strokeStyle = col || (b[2] & 1 ? '#b79bff' : '#ffd35a'); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
    };
    if (o.tr2) { line(o.tr2, 6, 'rgba(255,255,255,.55)'); const p = o.tr2[Math.min(i, o.tr2.length - 1)]; circ(p[0], p[1], 20, '#e8dfc8'); }
    line(o.tr, 9);
    if (large && end) bigFace(o, o.tr[i], true); // 食べたあとの笑顔に、通り道の線を重ねない
    const m = o.tr[i], f = o.w.f[m[2]];
    if (!end) { circ(m[0], m[1], 32, m[2] & 1 ? '#a98bff' : '#e0a93e'); circ(m[0], m[1], 28, '#fff8e2'); glyph(f.g, m[0], m[1], 42); }
    else { c.strokeStyle = '#8ff0c0'; c.lineWidth = 9; circ(o.x, o.y, 47); c.stroke(); otxt(`+${o.p.toLocaleString()}`, 180, clamp(o.y + 98, 70, 400), 66, '#ffe27a'); }
    otxt(f.n, 180, 464, fit(f.n, 60, 300, GOT, 800), m[2] & 1 ? '#e6dbff' : '#ffeab8'); // いまの名前
  } finally { c = c0; }
}

/* ---------- 演出 ---------- */
function part(x, y, vx, vy, l, col, s, t) { if (P.length < 260) P.push({ x, y, vx, vy, l, ml: l, c: col, s, t, r: rnd(6) }); }
function taste(q, name, n) { // 食べた品に合わせた粒を、顔の両わきへ飛ばす(夏なら太陽、好きならハート)。合う粒がない品では、何も出さずに false
  const k = !calm && TASTE[name];
  if (!k) return false;
  const pt = q.x > 180 ? -1 : 1, fall = k === 'drop' || k === 'coin'; // pt: 得点の文字が出る側(deliver)。こちらの粒は、のぼる物は文字より上から、落ちる物は文字より下から出して、数字のうしろに重ねない
  // 片側に2つずつ。1つは外へ、もう1つはななめ上(得点の下を通る落ちる粒は、ななめ下)へ。出る場所も20ほど離し、同時に出すので、重なって1つの塊に見えない
  // [高さ, 横の速さ, 縦の速さ]。上よりも外へ飛ばす(客の頭の上のふき出しに、半分かくれないように)
  for (let i = 0; i < n; i++) {
    const d = i % 2 ? 1 : -1, far = (i >> 1) % 2 === 0, l = P.length;
    const [y, vx, vy] = d !== pt ? (far ? [4, 122, -22] : [-19, 82, -62]) : fall ? (far ? [30, 122, -12] : [52, 62, 22]) : far ? [-36, 140, -16] : [-55, 105, -60];
    part(q.x + d * 38, q.y + y + rnd(-2, 2), d * (vx + rnd(-5, 5)), vy + rnd(-5, 5), rnd(.65, .8) /* 降る品(rain)が来る前に消える長さ */, k, rnd(18, 21), 5);
    if (P.length > l) P[l].w = d === pt ? .06 : 0; // 左右で、ほんの少しずらす
  }
  return true;
}
function rain(q, w0 = .6) { // w0: 降りはじめるまでの秒数。 // 卓を片づけた時、この卓で届けた品の絵が、紙ふぶきのように降る。もう打つ玉はないので、玉と見まちがえない。最後の客の笑顔の前は通さない
  if (calm || !G.tb.length) return;
  /* 降る品は5個(軽い表示では3個)。客の両わき(82: ふき出しの分もあける。皿がある側は97)に、縦の通り道(lane)を53以上はなして引き、その上だけをまっすぐ降らせる。
     シールの直径は最大で約50(大きさ32 × 1.46 + ふち3.2)なので、となりの道の品とも、左右のわく(幅12)とも重ならない。通り道は、客がどこにいても3本か4本できる */
  const lane = [], pdx = q.pd ? q.pd[0] : 0; // 皿を横に置いた側は、97あける(皿の端72 + シールの半径25)
  for (const [x0, x1] of [[38, q.x - (pdx < 0 ? 97 : 82)], [q.x + (pdx > 0 ? 97 : 82), W - 38]]) {
    if (x1 < x0) continue;
    const n = Math.floor((x1 - x0) / 53) + 1;
    for (let i = 0; i < n; i++) lane.push(n < 2 ? (x0 + x1) / 2 : lerp(x0, x1, i / (n - 1)));
  }
  if (!lane.length) return;
  const sx = q.x + (q.x > 180 ? -72 : 72), near = lane.reduce((a, b) => (Math.abs(b - sx) < Math.abs(a - sx) ? b : a)); // near: 得点の文字にいちばん近い道。最後に降らせて、文字が消えるのを待つ
  const ord = shuffle(lane.filter(x => x !== near)).concat(near);
  for (let i = 0; i < (light ? 3 : 5) /* 軽い表示では3個 */; i++) {
    const n = P.length; part(ord[i % ord.length], -30, 0, 260, 1.6, G.tb[i % G.tb.length], rnd(30, 32), 4); // 速さはそろえる。同じ道の2つ目は、0.24秒以上あと(前の品が70以上落ちたころ)に出るので、縦にも重ならない
    if (P.length > n) P[n].w = ord[i % ord.length] === near ? Math.max(w0 + i * .08, 1 + Math.floor(i / ord.length) * .24) /* 得点の文字(1.3秒)が消えてから、その場所を通る */ : w0 + i * .08; // w: 少しずつ遅れて降りはじめる。はじめの0.6秒は、客の笑顔・得点・食べた品の粒(taste)を見せる
  }
}
function burst(x, y, n, col, v, dir, life = .37) { if (light) n = Math.ceil(n * .6); const a0 = rnd(TAU); for (let i = 0; i < n; i++) { const a = dir === undefined ? a0 + TAU * i / n + rnd(-.12, .12) /* 向きのない火花も、輪の形に等しい間で開く */ : dir + 2.4 * ((i + .5) / n - .5) + rnd(-.06, .06) /* 扇の形に、ほぼ等しい間で開く(かたよると、わらくずが散ったように見えるため) */, q = (i % 2 && n > 5 ? rnd(.6, .7) : rnd(.9, 1)) * v; part(x, y, Math.cos(a) * q, Math.sin(a) * q, life /* 火花は、全部いっしょに消える。2つ3つだけ残ると、切れはしに見えるため */, col, rnd(2, 4), 0); } } // dir: 飛ばす向き。鏡や壁に当たった時は、はね返った玉のほうへ開く
function puff(g, x, y, z, up = 34, d = .6) { if (!calm && G && !G.demo) { Q.push({ g, x, y, z, up, d, t: 0 }); /* d: 消えるまでの秒数 */ if (Q.length > 5) Q.shift(); } } // 絵が大きくふくらんで消える
/* 変身した瞬間の絵。はじめて見る言葉の時だけ出す(discover より先に呼ぶ)。わくの近くでは出さない(玉と鏡の間からはみ出した切れはしが、消え残りや汚れに見えるため。玉の光・名札・「図鑑に登録!」で伝わる) */
function popUp(f, m) {
  if (save.seen[f.n] || m.x < 60 || m.x > W - 60 || m.y < 60 || m.y > FH - 60) return;
  puff(f.g, m.x, m.y, 34, 32, .36);
}
function float(x, y, s, col, z, v) { // v: 流れる速さ(下向きが+)。客の顔のすぐ下に出す文字は、のぼって口を隠さないよう下へ流す
  const hw = (t, q) => Array.from(t).length * q * .45;
  for (let i = 0; i < 4; i++) { // 出たばかりの文字と重なるなら、下へずらす
    const o = F.find(f => f.l > .5 && Math.abs(f.y - y) < (f.z + z) * .5 && Math.abs(f.x - x) < hw(f.s, f.z) + hw(s, z));
    if (!o) break;
    y = o.y + (o.z + z) * .5 + 2;
  }
  F.push({ x, y, s, c: col, z, v, l: 1.3, ml: 1.3 }); if (F.length > 14) F.shift(); }

/* ---------- 描画の道具 ---------- */
function rr(x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(x, y, r, col) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); if (col) { c.fillStyle = col; c.fill(); } }
function txt(s, x, y, z, col, al, font, wt) { c.font = `${wt || 700} ${z}px ${font || GOT}`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); }
function otxt(s, x, y, z, col, al, font) { c.font = `800 ${z}px ${font || GOT}`; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = Math.max(3, z / 5); c.strokeStyle = 'rgba(20,12,6,.85)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
const CUTEND = '、。!?」』…)ー'; // 行の頭に置かない文字
function wrap(s, n) {
  const o = [], a = Array.from(s || ''), len = a.length, end = CUTEND;
  if (len > n && len % n > 0 && len % n < 4) n -= 3; // 最後の行に1〜3文字だけ残さない
  let i = 0;
  while (len - i > n) {
    let e = i + n;
    while (e < len && end.includes(a[e])) e++;
    let dot = 0; // 文の終わり(「。」など)で切っても行がふえない時は、そこで切る(「…が届いた。/注文は「○○」」のように、意味のまとまりで読める)
    if (e < len) for (let k = e; k >= i + Math.ceil(n * .45) && len - k <= n; k--) if ('。!!??'.includes(a[k - 1]) && !end.includes(a[k])) { dot = k; break; }
    if (dot) e = dot;
    else if (e < len) for (let k = e; k >= i + Math.ceil(n * .55); k--) if (goodCut(a[k - 1], a[k], end)) { e = k; break; }
    o.push(a.slice(i, e).join('').trim()); i = e;
  }
  if (i < len) o.push(a.slice(i).join('').trim());
  return o;
}
function goodCut(p, q, end) { // 言葉の切れ目か: 「、」などのあと、またはひらがなから漢字・カタカナへ変わる所
  if (end.includes(q) || '「『'.includes(p)) return false;
  if ('「『'.includes(q)) return true; // かぎかっこの手前で切る
  if ('、。!?」… '.includes(p)) return true;
  return p >= 'ぁ' && p <= 'ん' && p !== 'お' && p !== 'ご' && !(q >= 'ぁ' && q <= 'ん');
}
function glyph(g, x, y, z, col) {
  if (ICO.draw(c, g, x, y, z)) return;
  if (isEmo(g)) txt(g, x, y + z * .06, z, '#000', 'center', EMO, 400);
  else { const n = Array.from(g).length; txt(g, x, y, z * (n === 1 ? 1.08 : n === 2 ? .66 : n === 3 ? .46 : .36), col || '#2b1b10', 'center', MIN, 800); }
}

/* ---------- 描画 ---------- */
function drawCloth(k) { // 卓のもよう。図鑑をうめると増える
  if (k === 1) { // 市松
    for (let y = 0; y < 12; y++) for (let x = y % 2; x < 8; x += 2) c.fillRect(B + x * 42, B + y * 42, 42, 42);
  } else if (k === 2) { // 青海波
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) for (const r of [26, 17, 8]) { c.beginPath(); c.arc(B + x * 52 + (y % 2) * 26, B + 26 + y * 34, r, Math.PI, TAU); c.stroke(); }
  } else if (k === 3) { // 星空
    for (let i = 0; i < 70; i++) { const x = (i * 97.3) % 336 + B, y = (i * 61.7 + i * i * 3.1) % 504 + B; c.globalAlpha = .55 + .45 * Math.sin(T * 1.6 + i * 1.9); circ(x, y, 1.2 + i % 4 * .8, `rgba(255,248,220,${i % 7 ? .3 : .55})`); }
    c.globalAlpha = 1; const p = (T * .16) % 1; if (p < .12) { const q = p / .12; c.strokeStyle = `rgba(255,255,255,${.5 * (1 - q)})`; c.beginPath(); c.moveTo(60 + q * 200, 70 + q * 90); c.lineTo(20 + q * 200, 52 + q * 90); c.stroke(); }
  } else if (k === 4) { // 鏡文字: 上は正しく、下はさかさま
    for (let i = 0; i < 2; i++) { c.save(); c.translate(180, 264); if (i) c.rotate(Math.PI); ['さ', 'か', 'さ'].forEach((s, j) => txt(s, (j - 1) * 106, -125, 104, c.strokeStyle, 'center', MIN, 800)); c.restore(); }
    c.setLineDash([10, 8]); c.beginPath(); c.moveTo(B, 264); c.lineTo(W - B, 264); c.stroke(); c.setLineDash([]);
  } else if (k === 5) { // 金の間
    c.fillStyle = 'rgba(217,169,74,.3)'; c.fillRect(0, 0, W, FH); c.strokeStyle = 'rgba(255,226,140,.3)';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { c.strokeRect(B + x * 56 + 3, B + y * 56 + 3, 50, 50); }
    c.translate(-200 + (T * 90) % 900, 0); c.rotate(.35); c.fillStyle = 'rgba(255,244,200,.1)'; c.fillRect(0, -200, 70, 1000);
  } else { // 錬金の円
    c.translate(180, 270); c.rotate(T * .03);
    for (const r of [150, 132, 62]) { circ(0, 0, r); c.stroke(); }
    for (let j = 0; j < 2; j++) { c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + j * Math.PI; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 132, Math.sin(a) * 132); } c.closePath(); c.stroke(); }
  }
}
/* 夜ごとの景色。上半分に描き、下半分にはトランプのように、さかさまにしてもう1つ描く。
   うすい線だけなので、玉や注文の札のじゃまをしない。もよう「錬金の円」の時に出る */
function drawScene(n) {
  const g = 205, t = calm ? 0 : T;
  const ln = (...p) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.stroke(); };
  const ar = (x, y, r, a = 0, b = TAU) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const half = [
    () => { // ガラス横丁: 棚にならぶ、びん
      ln(24, g, 336, g);
      for (const [x, w, h] of [[52, 32, 96], [180, 28, 128], [312, 32, 104]]) {
        const a = w / 2, b = w * .2;
        ln(x - a, g, x - a, g - h * .6, x - b, g - h * .78, x - b, g - h, x + b, g - h, x + b, g - h * .78, x + a, g - h * .6, x + a, g);
        const y = g - h * .36, s = Math.sin(t * 1.6 + x) * 2; ln(x - a, y + s, x + a, y - s);
      }
      for (const [x, r] of [[112, 26], [248, 29]]) {
        const y = g - r, b = r * .39, k = r * .92, s = Math.sin(t * 1.6 + x) * 2;
        ar(x, y, r, -Math.PI / 2 + .4, Math.PI * 1.5 - .4); ln(x - b, y - k, x - b, y - k - 22, x + b, y - k - 22, x + b, y - k); ln(x - r, y + s, x + r, y - s);
      }
    },
    () => { // キツツキ団地: ときどき、窓に明かりがつく
      ln(24, g, 336, g);
      [[32, 84, 112], [132, 98, 150], [246, 82, 94]].forEach(([x, w, h], i) => {
        c.strokeRect(x, g - h, w, h);
        for (let r = 0; r < Math.floor((h - 14) / 27); r++) for (let k = 0; k < 3; k++) {
          const wx = x + 11 + k * (w - 18) / 3, wy = g - h + 13 + r * 27;
          c.strokeRect(wx, wy, 13, 14); if (Math.sin(t * .4 + i * 5 + r * 2.3 + k * 4.1) > .3) c.fillRect(wx, wy, 13, 14);
        }
      });
    },
    () => { // ゆげ温泉: 山と湯ぶねと、ゆれる湯気
      ln(24, g, 92, 122, 124, 154, 176, 82, 232, 150, 262, 118, 336, g);
      c.beginPath(); c.ellipse(180, g, 118, 15, 0, 0, TAU); c.stroke();
      for (const x of [118, 180, 242]) { const p = []; for (let k = 0; k <= 12; k++) p.push(x + Math.sin(k * .8 - t * 1.6 + x) * 7, g - 12 - k * 7); ln(...p); }
    },
    () => { // まわる市場: 屋台と風車
      ln(24, g, 336, g);
      for (const x of [34, 206]) {
        ln(x + 10, 98, x + 110, 98, x + 120, 128, x, 128, x + 10, 98); ln(x + 7, 140, x + 7, g); ln(x + 113, 140, x + 113, g); ln(x + 7, 172, x + 113, 172);
        for (let i = 0; i < 4; i++) { ar(x + 15 + i * 30, 128, 15, 0, Math.PI); if (i) ln(x + 10 + i * 25, 98, x + i * 30, 128); }
      }
      for (const [x, y, d] of [[94, 60, 1], [266, 60, -1]]) {
        ln(x, y, x, 98); c.save(); c.translate(x, y); c.rotate(t * d);
        for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); ln(0, 0, 26, 0, 17, 15, 0, 0); }
        c.restore();
      }
    },
    () => { // ひび割れ港: 帆かけ船と、ひびの入った灯台
      const s = Math.sin(t * .9) * 3;
      ln(66, 164 + s, 196, 164 + s, 176, 190, 88, 190, 66, 164 + s); ln(130, 164 + s, 130, 68 + s, 182, 150 + s, 130, 150 + s); ln(124, 84 + s, 84, 150 + s, 124, 150 + s, 124, 84 + s);
      ln(262, g, 272, 92, 304, 92, 314, g); c.strokeRect(277, 70, 22, 22); ar(288, 70, 13, Math.PI, TAU); ln(288, 100, 281, 124, 295, 142, 284, 168);
      for (let r = 0; r < 3; r++) { const p = []; for (let x = 24; x <= 336; x += 12) p.push(x, g - 12 + r * 13 + Math.sin(x * .09 + t * 1.4 + r * 2) * 3.5); ln(...p); }
    },
    () => { // みがかれぬ城
      const tower = (x, w, h) => { const p = [x, g], u = w / 5; for (let i = 0; i < 5; i++) { const y = g - h + (i % 2 ? 10 : 0); p.push(x + i * u, y, x + (i + 1) * u, y); } p.push(x + w, g); ln(...p); };
      ln(24, g, 336, g); tower(40, 50, 118); tower(90, 62, 76); tower(152, 56, 152); tower(208, 62, 76); tower(270, 50, 118);
      ar(180, g - 30, 17, Math.PI, TAU); ln(163, g - 30, 163, g); ln(197, g - 30, 197, g);
      for (const [x, y] of [[65, g - 118], [180, g - 152], [295, g - 118]]) { const s = Math.sin(t * 3 + x) * 3; ln(x, y, x, y - 26, x + 20, y - 19 + s, x, y - 12); }
    },
    () => { // 鏡のむこう側: どこまでも続く、合わせ鏡
      const a = c.globalAlpha;
      for (let i = 0; i < 6; i++) { const p = (i / 6 + t * .035) % 1, s = .06 + p * p; c.globalAlpha = a * Math.sin(p * Math.PI); c.strokeRect(180 - 165 * s, 116 - 100 * s, 330 * s, 200 * s); }
      c.globalAlpha = a; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ln(180 + x * 14, 116 + y * 9, 180 + x * 150, 116 + y * 91);
    },
    () => { // あまのじゃく峠: 山なみと、うずまく風
      ln(24, g, 88, 112, 142, 168, 226, 74, 296, 156, 336, 122); ln(24, 176, 62, 148, 108, g); ln(192, g, 214, 190, 186, 174, 216, 156, 200, 140);
      for (const [x, y, d] of [[70, 74, 1], [292, 64, -1]]) { const m = x + Math.sin(t * .7 + x) * 10; ar(m, y, 15, d > 0 ? Math.PI * .5 : -Math.PI, d > 0 ? Math.PI * 2 : Math.PI * .5); ln(m, y + 15, m - d * 46, y + 15); ln(m - d * 8, y + 24, m - d * 58, y + 24); }
    },
  ][n % 8];
  for (let i = 0; i < 2; i++) { c.save(); if (i) { c.translate(W, FH); c.rotate(Math.PI); } half(); c.restore(); }
  c.translate(180, 264); c.rotate(t * .05);
  for (const r of [44, 37]) { circ(0, 0, r); c.stroke(); }
  for (let j = 0; j < 2; j++) { const p = []; for (let i = 0; i < 4; i++) { const a = i * TAU / 3 + j * Math.PI; p.push(Math.cos(a) * 37, Math.sin(a) * 37); } ln(...p); }
}
const sceneNo = () => (G.mode === 'night' ? G.night : G.mode === 'endless' ? Math.floor(G.k / 6) % 8 : -1); // 無限営業では、ボスをこえるたびに景色がかわる
function drawNoren() { // 開店: 1卓目の前に、のれんが上がる
  if (G.nor !== G.born || G.phase !== 'intro' || calm) return;
  const e = clamp(1 - (G.pt - .06) / .55, 0, 1), hue = tableHue(), w = (W - B * 2) / 4, len = FH - B * 2;
  c.save(); c.beginPath(); c.rect(B, FY + B, W - B * 2, len); c.clip();
  ['さ', 'か', 'さ', '堂'].forEach((s, i) => {
    const k = clamp(e * 1.35 - Math.abs(i - 1.5) * .12, 0, 1), y = FY + B - k * k * (len + 14), x = B + i * w, sw = Math.sin(T * 5 + i * 1.3) * (1.5 + k * 9);
    c.fillStyle = `hsl(${hue},${i % 2 ? 46 : 50}%,${i % 2 ? 21 : 25}%)`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w + .5, y); c.quadraticCurveTo(x + w + .5, y + len * .6, x + w + sw, y + len); c.lineTo(x + sw, y + len); c.quadraticCurveTo(x, y + len * .6, x, y); c.fill();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + w - 3, y, 3, len);
    c.save(); c.translate(x + w / 2 + sw * .3, y + 128); if (i === 2) c.rotate(Math.PI); txt(s, 0, 0, 58, '#ffe6a6', 'center', MIN, 800); c.restore(); // 3文字目は、さかさま
    c.strokeStyle = 'rgba(255,230,166,.5)'; c.lineWidth = 3; ln2(x + 8 + sw * .9, y + len - 40, x + w - 8 + sw * .9, y + len - 40);
  });
  c.fillStyle = '#c98d4c'; c.fillRect(B, FY + B, W - B * 2, 7 * (1 - e)); // のれんの棒
  c.restore();
}
function drawShut() { // 閉店: 開店ののれんと対になる幕が、上から落ちてきて卓を閉じる。結果画面のうしろでも、閉じたまま
  if (G.shut !== G.born || calm || (G.phase !== 'over' && G.phase !== 'done') || (G.phase === 'over' && G.pt > 1.15)) return;
  const e = G.shk = Math.min(1, (G.shk || 0) + fdt / .6), hue = tableHue(), w = (W - B * 2) / 4, len = FH - B * 2;
  if (e > .62 && !G.shd) { G.shd = 1; sfx('wood', 1); if (G.phase === 'over') shake = Math.max(shake, 6); }
  c.save(); c.beginPath(); c.rect(B, FY + B, W - B * 2, len); c.clip();
  ['本', '日', '閉', '店'].forEach((s, i) => {
    const t = clamp(e * 1.3 - i * .1, 0, 1), k = t < .7 ? (t / .7) ** 2 : 1 - Math.sin((t - .7) / .3 * Math.PI) * .05, y = FY + B - (1 - k) * (len + 14), x = B + i * w, sw = Math.sin(T * 2 + i * 1.3) * 1.5; // ストンと落ちて、少しはねる
    c.fillStyle = `hsl(${hue},${i % 2 ? 26 : 30}%,${i % 2 ? 13 : 16}%)`; c.fillRect(x, y - 40, w + .5, len + 40);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + w - 3, y - 40, 3, len + 40);
    c.save(); c.translate(x + w / 2 + sw, y + 200); if (i === 3) c.rotate(Math.PI); txt(s, 0, 0, 56, '#d9c08a', 'center', MIN, 800); c.restore(); // 最後の文字は、さかさま
    c.strokeStyle = 'rgba(255,230,166,.3)'; c.lineWidth = 3; ln2(x + 8, y + len - 40, x + w - 8, y + len - 40);
  });
  c.restore();
}
const ln2 = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
function clothPic(k) { // もようの見本
  const e = document.createElement('canvas'), c0 = c;
  e.width = e.height = 124;
  try { c = e.getContext('2d'); c.fillStyle = '#1d4a40'; c.fillRect(0, 0, 124, 124); c.scale(.42, .42); c.translate(-32, -112); c.strokeStyle = c.fillStyle = 'rgba(200,240,225,.45)'; c.lineWidth = 3; drawCloth(k); } finally { c = c0; }
  return e;
}
function glow(ver, o, th, len, p, r, a) { // わくの鏡にそって、pを中心に両端がぼける光
  const s = Math.max(4, p - r), e = Math.min(len - 4, p + r);
  if (e <= s) return;
  const g = ver ? c.createLinearGradient(0, p - r, 0, p + r) : c.createLinearGradient(p - r, 0, p + r, 0);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; if (ver) c.fillRect(o, s, th, e - s); else c.fillRect(s, o, e - s, th);
}
const tableHue = () => (G.demo ? 165 : G.ev === 'gold' ? 42 : G.ev === 'moon' ? 235 : G.mode === 'ichi' ? (200 + G.night * 23) % 360 : G.mode === 'night' ? NIGHTS[G.night].hue : (165 + G.k * 24) % 360);
/* 卓の地(木のわく・卓の色・わくの影)は、同じ卓の間は変わらないので、1枚の絵にしておき、毎コマはそれを置くだけにする。
   軽い表示(light)では、夜ごとの景色やもようも、この絵にいっしょに描いて止める */
let bgc = null, bgk = '';
function boardPic(hue) {
  const z = Math.max(.5, S * dpr), key = [hue, G.demo ? 1 : 0, z, light ? `${sceneNo()},${save.skin | 0}` : ''].join('/');
  if (bgk === key) return bgc;
  const c0 = c;
  bgk = '';
  try {
    if (!bgc) bgc = document.createElement('canvas');
    bgc.width = Math.ceil(W * z); bgc.height = Math.ceil(FH * z);
    c = bgc.getContext('2d'); c.setTransform(bgc.width / W, 0, 0, bgc.height / FH, 0, 0);
    paintBase(hue); if (light) paintFloor(hue);
    bgk = key;
  } catch (e) { return null; } finally { c = c0; }
  return bgc;
}
function paintFloor(hue) { // 夜ごとの景色か、敷きかえたもよう
  c.save(); c.beginPath(); c.rect(B, B, W - B * 2, FH - B * 2); c.clip();
  c.strokeStyle = c.fillStyle = `hsla(${hue},50%,72%,.13)`; c.lineWidth = 2;
  if (!(save.skin | 0) && sceneNo() >= 0) { c.lineJoin = c.lineCap = 'round'; drawScene(sceneNo()); } else drawCloth(save.skin | 0);
  c.restore();
}
function paintBase(hue) {
  c.fillStyle = '#5a3516'; rr(0, 0, W, FH, 8); c.fill();
  c.lineWidth = 1; // 木わくの木目
  for (let i = 0; i < 3; i++) {
    const p = 2.5 + i * 3.2; c.strokeStyle = i % 2 ? 'rgba(30,14,4,.45)' : 'rgba(226,160,92,.34)'; c.beginPath();
    for (const o of [0, FH - B]) { c.moveTo(12, o + p); c.bezierCurveTo(110, o + p + 1.6, 240, o + p - 1.6, W - 12, o + p); }
    for (const o of [0, W - B]) { c.moveTo(o + p, 12); c.bezierCurveTo(o + p + 1.6, 170, o + p - 1.6, 360, o + p, FH - 12); }
    c.stroke();
  }
  const g = c.createRadialGradient(180, 230, 40, 180, 264, 360);
  g.addColorStop(0, `hsl(${hue},34%,27%)`); g.addColorStop(1, `hsl(${hue},42%,13%)`);
  c.fillStyle = g; c.fillRect(B, B, W - B * 2, FH - B * 2);
  if (!G.demo) { // わくが卓に落とす影
    for (const [x, y, w, h, x2, y2] of [[B, B, W - B * 2, 16, 0, 16], [B, B, 12, FH - B * 2, 12, 0]]) { const q = c.createLinearGradient(x, y, x + x2, y + y2); q.addColorStop(0, 'rgba(0,0,0,.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(x, y, w, h); }
  }
}
function drawBoard(rim) { // rim: 外わくだけを描き直す時(render の寄り)。床の景色は省く
  const hue = tableHue(), pic = boardPic(hue);
  if (pic) c.drawImage(pic, 0, 0, W, FH); else paintBase(hue); // 絵を作れなかった時は、これまでどおり直接描く
  if (!rim && (!pic || !light)) paintFloor(hue);
  if (G.boss && G.boss.rage && !G.boss.dead) { // ボスが本気の間は、卓のふちが赤く脈うつ
    const q = c.createRadialGradient(180, 264, 150, 180, 264, 330), a = clamp((G.t - G.boss.rt) * 2, 0, 1) * (.34 + (calm ? 0 : .1 * Math.sin(T * 4)));
    q.addColorStop(0, 'rgba(200,48,20,0)'); q.addColorStop(1, `rgba(200,48,20,${a})`); c.fillStyle = q; c.fillRect(B, B, W - B * 2, FH - B * 2);
  }
  // 外わく
  const sides = [[0, 0, W, B], [W - B, 0, B, FH], [0, FH - B, W, B], [0, 0, B, FH]];
  for (let i = 0; i < 4; i++) {
    if (G.b[i] !== 'm') continue;
    const [x, y, w, h] = sides[i], fog = G.fog === i || G.fog2 === i, ver = h > w;
    const q = ver ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
    if (fog) { q.addColorStop(0, '#77858a'); q.addColorStop(1, '#939fa3'); } else { q.addColorStop(0, '#8fb6cc'); q.addColorStop(.5, '#f4fcff'); q.addColorStop(1, '#86aac2'); }
    c.fillStyle = q; c.fillRect(x + (ver ? 1 : 4), y + (ver ? 4 : 1), w - (ver ? 2 : 8), h - (ver ? 8 : 2));
    if (!fog) { // 走る光
      const len = ver ? FH : W;
      glow(ver, ver ? x + 1 : y + 1, B - 2, len, ((T * .16 + i * .25) % 1) * (len + 120) - 60, 46, .85);
    }
    if (G.bf[i] > 0) { // 当たった所から、光が左右(上下)へ走って消える
      const a = G.bf[i], len = ver ? FH : W, o = ver ? x : y;
      glow(ver, i === 1 || i === 2 ? o - 5 : o, B + 5, len, G.bp[i], 45 + (1 - a) * 170, a);
    }
  }
  for (const [x, y] of [[6, 6], [W - 6, 6], [6, FH - 6], [W - 6, FH - 6]]) circ(x, y, 5, '#d9a94a');
  for (const [x, y, r] of G.goo) {
    c.fillStyle = G.boss && G.boss.d.act === 'ink' ? 'rgba(22,14,38,.82)' : 'rgba(150,90,190,.5)'; c.beginPath();
    for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, q = r + Math.sin(a * 5 + T * 1.5) * 3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.fill(); circ(x - r * .35, y - r * .3, r * .14, 'rgba(255,255,255,.35)'); circ(x + r * .3, y + r * .25, r * .08, 'rgba(255,255,255,.3)');
  }
}
function drawWind(w) { // あまのじゃく風: 金の矢印=おもての玉、紫の矢印=さかさの玉が流される向き
  const ver = Math.abs(w.ay) > Math.abs(w.ax), len = ver ? w.h : w.w, wid = ver ? w.w : w.h, n = Math.max(2, Math.floor(wid / 30));
  c.save(); c.fillStyle = 'rgba(214,255,240,.09)'; rr(w.x, w.y, w.w, w.h, 10); c.fill(); c.strokeStyle = 'rgba(214,255,240,.3)'; c.lineWidth = 1.5; c.setLineDash([5, 7]); c.stroke(); c.setLineDash([]); c.clip();
  c.translate(w.x + w.w / 2, w.y + w.h / 2); c.rotate(Math.atan2(w.ay, w.ax)); c.lineWidth = 3.5; c.lineCap = c.lineJoin = 'round';
  const cnt = Math.max(2, Math.round(len / 60));
  for (let i = 0; i < n; i++) {
    const y = (i - (n - 1) / 2) * wid / n, d = i % 2 ? -1 : 1;
    c.strokeStyle = d > 0 ? '#ffd35a' : '#b79bff';
    for (let k = 0; k < cnt; k++) {
      const p = (T * .55 + k / cnt + i * .17) % 1, x = (p - .5) * len * d;
      c.globalAlpha = Math.sin(p * Math.PI) * .6; c.beginPath(); c.moveTo(x - 14 * d, y); c.lineTo(x + 4 * d, y); c.moveTo(x - 3 * d, y - 6); c.lineTo(x + 4 * d, y); c.lineTo(x - 3 * d, y + 6); c.stroke();
    }
  }
  c.restore();
}
function drawDot(d) { // 湯気。まん中に大きな点々
  c.save(); c.translate(d.x, d.y);
  const g = c.createRadialGradient(0, 0, d.r * .2, 0, 0, d.r); g.addColorStop(0, 'rgba(236,250,255,.5)'); g.addColorStop(.75, 'rgba(210,236,244,.34)'); g.addColorStop(1, 'rgba(210,236,244,.12)');
  circ(0, 0, d.r, g);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + T * .25, q = d.r * (.2 + .025 * Math.sin(T * 2 + i * 2)); circ(Math.cos(a) * (d.r - q * .8), Math.sin(a) * (d.r - q * .8), q, 'rgba(244,253,255,.3)'); }
  for (let i = 0; i < 3; i++) { const p = (T * .35 + i / 3) % 1; c.globalAlpha = Math.sin(p * Math.PI) * .4; circ((i - 1) * d.r * .45 + Math.sin(T * 2 + i) * 5, d.r * .3 - p * d.r * 1.5, 5 + p * 9, '#fff'); }
  c.globalAlpha = .75 + .25 * d.fl; dots(0, 2, d.r * (.3 + .12 * d.fl), '#fff');
  if (d.fl > 0) { c.globalAlpha = d.fl * .8; c.strokeStyle = '#fff'; c.lineWidth = 4; circ(0, 0, d.r + (1 - d.fl) * 22); c.stroke(); }
  c.restore();
}
function dots(x, y, s, col) { // 「゛」の形
  c.fillStyle = col; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(x + k * s * .42, y - k * s * .1, s * .24, s * .62, -.5, 0, TAU); c.fill(); }
}
function drawRay(r) { // 決まった時の後光
  c.save(); c.beginPath(); c.rect(B, B, W - B * 2, FH - B * 2); c.clip(); c.translate(r.x, r.y); c.rotate(T * .8); c.globalAlpha = clamp(r.t * 1.4, 0, 1) * .34; c.fillStyle = r.c;
  for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(620, -62); c.lineTo(620, 62); c.fill(); }
  c.restore();
}
const PCOL = ['#7ff0e0', '#ffb45e'];
function drawPor(p) { // くぐり鏡(同じ色どうしがつながる)
  const col = PCOL[p.i % 2];
  c.save(); c.strokeStyle = col; c.globalAlpha = .28; c.lineWidth = 2; c.setLineDash([3, 9]); c.lineDashOffset = -T * 14;
  c.beginPath(); c.moveTo(p.x[0], p.y[0]); c.lineTo(p.x[1], p.y[1]); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  for (let i = 0; i < 2; i++) {
    c.save(); c.translate(p.x[i], p.y[i]);
    circ(2, 5, 24, 'rgba(0,0,0,.35)'); circ(0, 0, 23 + p.fl * 5, '#d9a94a'); circ(0, 0, 20 + p.fl * 5, col);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 18); g.addColorStop(0, '#0b1420'); g.addColorStop(.6, '#33566b'); g.addColorStop(1, '#e9fbff'); circ(0, 0, 17, g);
    c.rotate(T * (i ? -2 : 2)); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let k = 0; k < 3; k++) { c.rotate(TAU / 3); c.beginPath(); c.arc(5, 0, 8, .3, 2.1); c.stroke(); }
    if (p.fl > 0) { c.globalAlpha = p.fl; circ(0, 0, 24, '#fff'); }
    c.restore();
  }
  c.restore();
}
let dkc = null;
function drawDark() { // 停電の卓: 玉と客、当たった鏡のまわりだけ明るい
  const al = G.phase === 'clear' ? clamp(G.pt - .7, 0, 1) : 1;
  if (al <= 0) return;
  if (!dkc) { dkc = document.createElement('canvas'); dkc.width = 90; dkc.height = 132; }
  const d = dkc.getContext('2d');
  d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, 90, 132);
  d.fillStyle = 'rgba(5,7,16,.94)'; d.fillRect(0, 0, 90, 132); d.scale(.25, .25); d.globalCompositeOperation = 'destination-out';
  const li = (x, y, r, a) => { const g = d.createRadialGradient(x, y, r * .25, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const m of G.ms) if (!m.dead) li(m.x, m.y, (m.vx || m.vy ? 125 : 88) + Math.sin(T * 5 + m.sx) * 4, 1);
  for (const q of G.holes) li(q.x, q.y, 58, .9);
  for (const s of G.segs) if (s.fl > 0) li(s.cx, s.cy, s.h + 60, s.fl);
  c.save(); c.beginPath(); c.rect(B, B, W - B * 2, FH - B * 2); c.clip(); c.globalAlpha = al; c.drawImage(dkc, 0, 0, W, FH); c.restore();
}
function drawSpot() { // 決まる瞬間: まわりが少し暗くなり、待っている客(ボス)にだけ明かりが当たる。玉・名札・注文の札は、このあとに描くので暗くならない
  const q = G.zq, a = clamp(G.zm || 0, 0, 1) * .5;
  if (!q || a < .02 || calm || spinT > 0) return;
  const g = c.createRadialGradient(q.x, q.y, 48, q.x, q.y, 210);
  g.addColorStop(0, 'rgba(6,14,12,0)'); g.addColorStop(1, `rgba(6,14,12,${a})`);
  c.fillStyle = g; c.fillRect(0, 0, W, FH); // 外わくも同じように暗くする(寄っている時に、わくの途中で明るさの境目が出ないように)
}
function drawSeg(s) {
  if (s.dead) return;
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L = Math.hypot(dx, dy);
  c.save(); c.translate(s.x1, s.y1); c.rotate(Math.atan2(dy, dx));
  if (s.k === 'n') { // 号外の紙
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, -4, L + 3, 15); c.fillStyle = '#f1ead8'; c.fillRect(-2, -8, L + 4, 16);
    txt('号外', 15, .5, 12, '#c8382c', 'center', MIN, 800); c.fillStyle = '#a8a08c'; for (let i = 0; i < 3; i++) c.fillRect(31, -5 + i * 4.4, L - 35 - i * 5, 1.6);
    c.restore(); return;
  }
  c.fillStyle = 'rgba(0,0,0,.3)'; rr(-4, 0, L + 8, 10, 5); c.fill();
  const g = c.createLinearGradient(0, -5, 0, 5);
  if (s.k === 'w') { g.addColorStop(0, '#c98d4c'); g.addColorStop(1, '#7c4a1d'); } else { g.addColorStop(0, '#8fb6cc'); g.addColorStop(.45, '#fbfeff'); g.addColorStop(1, '#7fa6bf'); }
  c.fillStyle = g; rr(-5, -5, L + 10, 10, 5); c.fill();
  if (s.k === 'w') { c.strokeStyle = 'rgba(70,35,10,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, -1); c.lineTo(L - 6, -1); c.moveTo(10, 2); c.lineTo(L - 2, 2); c.stroke(); }
  else {
    if (s.k === 'c') { c.strokeStyle = '#38566a'; c.lineWidth = 1.4; c.beginPath(); for (let x = 6; x < L; x += 15) { c.moveTo(x, -5); c.lineTo(x + 5, 0); c.lineTo(x + 1, 5); c.moveTo(x + 5, 0); c.lineTo(x + 11, 2); } c.stroke(); }
    circ(-1, 0, 4, '#d9a94a'); circ(L + 1, 0, 4, '#d9a94a');
  }
  if (s.fl > 0) { c.globalAlpha = s.fl; c.fillStyle = '#fff'; rr(-8, -9, L + 16, 18, 9); c.fill(); }
  c.restore();
  if (s.rot) circ((s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2, 6, '#d9a94a');
}
const COLS = ['#e8735a', '#5fb0a0', '#e0a93e', '#8a78d6', '#6fa8dc', '#d97fa8', '#8fb84e', '#c98a5a'];
const squish = k => (calm ? 1 : 1 - Math.cos((.45 - k) * 26) * .2 * k / .45); // つつかれて、ぷにぷにする大きさ(k: のこり秒数)
/* 食べた品の種類ごとの、目の中の絵 [うしろの色, 大きさ]。夏(sun)はサングラス、眠り(zzz)は閉じた目と寝息、草と花(leaf・petal)は頭の芽、水のもの(drop)はうれし泣き。ないものは、いつもの笑った目 */
const EYEB = { heart: ['#fffdf4', 11], coin: ['#fffdf4', 13.5], fire: ['#4a1410', 10], bolt: ['#3b2f5e', 11], note: ['#4a2a5a', 11.5], snow: ['#3f86c4', 13] };
function drawHole(q) {
  const po = pop(q);
  if (po <= 0) return;
  const t = q.mt, bob = Math.sin(T * 2 + q.ph) * 1.5, ill = q.mood === 'bad' ? clamp(t / .22, 0, 1) * clamp((1.5 - t) / .3, 0, 1) * (q.st <= 0 ? clamp(1 + q.st / .2, 0, 1) : 1) /* ふき出しが消えたら、さかさの顔もすぐ起き上がる(倒れたまま、もう入れられない客に見せない) */ : 0, au = !!q.au && q.mood === 'ok' && t > .2 /* 高い倍率で届いて、金ピカになった客(deliver) */, col = au ? '#ffc93c' : ill > .5 && q.re === 'sick' ? '#9a93b8' : COLS[q.c];
  let near = 0, who = null, tx = 180, ty = 460, bd = 1e9;
  for (const m of G.ms) if (!m.dead && !m.cap) { const d = Math.hypot(m.x - q.x, m.y - q.y); const mv = m.vx || m.vy; if ((mv ? d - 400 : d) < bd) { bd = mv ? d - 400 : d; tx = m.x; ty = m.y; if (mv) { near = clamp(1 - (d - 30) / 110, 0, 1); who = m; } } }
  // 顔つき: 注文どおりの玉が来る(点線が届く)と目をかがやかせ、ちがう玉だとジト目になって口をすぼめる
  let r = 0;
  if (!q.w) r = near;
  else if (q.mood === 'wait' && G.phase === 'over') r = -.9; // 閉店が決まると、まだ食べていない客は、がっかりした顔になる
  else if (q.mood === 'wait' && G.phase === 'aim') {
    const o = G.pred ? null : G.ms.find(m => !m.dead && match(m, q) && Math.hypot(m.x - q.x, m.y - q.y) < 95); // 注文どおりの玉が、すぐそばで止まっている
    r = G.pred && G.predQ === q ? G.pred : o ? .75 : 0;
    if (o) { tx = o.x; ty = o.y; }
    q.ln = lerp(q.ln || 0, o ? 1 : 0, clamp(fdt * 6, 0, 1));
  }
  else if (q.mood === 'wait' && who) r = match(who, q) && who.cnt >= (G.need || 0) ? near : -near;
  if (Math.abs(r) < .25 && q.jt > T && q.mood === 'wait') { r = q.jv; tx = q.jq.x; ty = q.jq.y; } // となりの客が食べた(吐いた)直後は、そちらを見て、よだれ(冷やあせ)
  q.fc = lerp(q.fc || 0, r, clamp(fdt * 12, 0, 1));
  const hap = Math.max(0, q.fc), wor = Math.max(0, -q.fc);
  c.save(); c.translate(q.x, q.y); c.scale(po, po);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 7, 33, 30, 0, 0, TAU); c.fill();
  if (q.mood === 'ok' && G.phase === 'clear' && !calm) c.translate(0, -Math.abs(Math.sin(T * 8 + q.ph)) * 7); // 完食したら、みんなで小おどり
  if (G.phase !== 'aim') q.ln = 0;
  if (q.ln > .02 && !calm) { const d = Math.hypot(tx - q.x, ty - q.y) || 1, k = q.ln * (3 + 3 * Math.sin(T * 6)); c.translate((tx - q.x) / d * k, (ty - q.y) / d * k); } // 惜しい所で止まった玉へ、「あと少し…」と身をのり出す(見た目だけ。口の判定は動かさない)
  q.hy = 0; // hy: 跳ねている高さ。注文の札も、いっしょに跳ねる(drawBubble)。帽子やはちまきが、札の下にもぐらないように
  if (q.hp !== undefined && q.mood === 'wait' && !calm && T - q.hp < .5) { const k = (T - q.hp) / .5; q.hy = -Math.abs(Math.sin(k * TAU)) * (1 - k * .5) * 8; c.translate(0, q.hy); } // 玉が注文の姿に変わった瞬間、ぴょんぴょんと2回跳ねる(cheer)
  if (q.mood === 'bad') c.translate(Math.sin(T * 50) * 2.5 * clamp(1 - t, 0, 1), 0);
  const tk = q.mood === 'ok' ? TASTE[q.atn] : ''; // 食べた品の種類。顔つきが、それに合わせて変わる(見た目だけ)
  if (tk === 'snow' && !calm && t > .25 && t < 2.6) c.translate(Math.sin(T * 48) * 1.3, 0); // 寒くて、ふるえる
  if (ill && q.re === 'flip' && !calm) c.rotate(Math.PI * ill);
  let sq = 1; if (q.mood === 'chew') sq = 1 + Math.sin(t * 28) * .08; if (q.mood === 'ok') sq = 1 + Math.sin(t * 14) * .1 * Math.exp(-t * 2.5); if (q.pk > 0) sq = squish(q.pk);
  c.scale(1 / sq, sq);
  circ(0, 0, 31, col); circ(0, 0, 31); c.lineWidth = 2.5; c.strokeStyle = 'rgba(30,15,5,.55)'; c.stroke();
  if (!q.c) { c.fillStyle = col; c.beginPath(); c.ellipse(0, -10, 29, 26, 0, 0, TAU); c.fill(); } // ゲンさんは、はちまきを巻くおでこの分だけ、頭を少し高く(dress と同じ形)
  if (au) { // 金属らしい明るい所と影。はじめに1回だけ、白い光がななめに走る
    c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = '#d98f12'; c.beginPath(); c.arc(0, 0, 26.5, .35, 1.5); c.stroke();
    c.lineWidth = 3.5; c.strokeStyle = '#fff3b8'; c.beginPath(); c.arc(0, 0, 26.5, 2.75, 3.6); c.stroke();
    if (t < 1 && !calm) { c.save(); c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.clip(); c.rotate(.5); c.fillStyle = '#fffbe6'; c.fillRect(lerp(-58, 46, (t - .2) / .8), -50, 13, 100); c.restore(); }
  }
  // 目
  const n = q.eyes, ang = Math.atan2(ty - q.y, tx - q.x), blink = q.mood === 'wait' && (q.bi !== undefined || G.demo) && hap < .2 && wor < .15 && (T * .8 + q.ph) % 3 < .1; // ときどき、まばたき(似顔絵では、しない)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 18, y = -27 + Math.abs(i - (n - 1) / 2) * 3 + bob;
    circ(x, y, 9.5, col); circ(x, y, 7.8, '#fffdf4');
    c.strokeStyle = c.fillStyle = '#2b1b10'; c.lineWidth = 2.2; c.lineCap = 'round';
    if (q.mood === 'ok') {
      circ(x, y, 7.8, col);
      const e = t > .25 && EYEB[tk]; // 食べた品が、目に出る(お金なら、目がコインに)
      if (e) {
        const u = calm ? 0 : clamp((t - .25) / .22, 0, 1) - 1;
        circ(x, y, 8.4, e[0]); drawTaste({ x, y, c: tk, s: e[1] * (1 + 2.7 * u * u * u + 1.7 * u * u), r: calm || t > 2.763 ? 0 : (t - .25) * 5 }); // はじめの2秒ほどだけ動く
      } else { c.beginPath(); if (tk === 'zzz') c.arc(x, y - 2, 5, Math.PI * .1, Math.PI * .9); else c.arc(x, y + 2, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    }
    else if (blink) { circ(x, y, 7.8, col); ln2(x - 6, y + 1, x + 6, y + 1); }
    else if (q.mood === 'bad') { // さかさちがい・点々ちがい=つり上がった怒り目 / 別の品=たれた困り目(「××」だと、倒れた客に見える)
      const s = -Math.sign(x) * (q.re === 'sick' ? -1 : 1) * 3, l = y - 3 - s, r1 = y - 3 + s;
      circ(x - Math.sign(x) * 1.2, y + 2, 3.4, '#2b1b10');
      c.save(); circ(x, y, 9.5); c.clip(); c.fillStyle = col; c.beginPath(); c.moveTo(x - 10, l); c.lineTo(x + 10, r1); c.lineTo(x + 10, y - 11); c.lineTo(x - 10, y - 11); c.fill(); c.restore();
      c.lineWidth = 3; ln2(x - 8, l, x + 8, r1);
    }
    else {
      const ex = x + Math.cos(ang) * (3.4 - hap), ey = y + Math.sin(ang) * (3.4 - hap);
      circ(ex, ey, 3.6 + 1.6 * hap, '#2b1b10');
      if (hap > .3) { circ(ex - 1.8, ey - 1.8, 1.9 * hap, '#fff'); circ(ex + 1.9, ey + 1.6, 1.1 * hap, '#fff'); }
      if (wor > .15) { // 重たいまぶた
        const a = 1.35 * wor, lx = Math.sin(a) * 8.4, ly = y - Math.cos(a) * 8.4;
        c.fillStyle = col; c.beginPath(); c.arc(x, y, 8.4, -Math.PI / 2 - a, -Math.PI / 2 + a); c.fill();
        c.beginPath(); c.moveTo(x - lx, ly); c.lineTo(x + lx, ly); c.stroke();
      }
    }
  }
  if (wor > .3) { c.fillStyle = '#bfe8ff'; c.beginPath(); c.ellipse(27, -14 + wor * 5, 3, 5.5 * wor, 0, 0, TAU); c.fill(); } // 冷やあせ
  // 口
  if (q.mood === 'ok' || q.mood === 'chew') {
    c.strokeStyle = '#3a1410'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath();
    if (q.mood === 'ok') c.arc(0, -3, 13, .25, Math.PI - .25); else { c.moveTo(-12, 3); c.quadraticCurveTo(0, 7 + Math.sin(t * 28) * 5, 12, 3); /* もぐもぐ。への字にはしない(正しい品でも、失敗したように見えるため) */ }
    c.stroke(); circ(-19, 5, 5, 'rgba(255,130,120,.55)'); circ(19, 5, 5, 'rgba(255,130,120,.55)');
  } else if (q.snap > 0) { // 空振り: 歯をくいしばって、口がへの字
    c.strokeStyle = '#3a1410'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 16, 14, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    c.lineWidth = 2; c.beginPath(); for (const x of [-6, 0, 6]) { c.moveTo(x, 0); c.lineTo(x, 7); } c.stroke();
  } else {
    const o = 19 + hap * 6 - wor * 7 + bob * .4;
    circ(0, 3, o, '#3a1012'); c.save(); circ(0, 3, o); c.clip();
    circ(0, 3 + o * .95, o * .72, '#c9475a');
    c.fillStyle = '#fffbe9'; const k = 3 + q.c % 3; for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * 11; c.beginPath(); c.moveTo(x - 5, 3 - o - 1); c.lineTo(x + 5, 3 - o - 1); c.lineTo(x + (q.c % 2 ? 4 : 0), 3 - o + 9); c.lineTo(x - (q.c % 2 ? 4 : 0), 3 - o + 9); c.closePath(); c.fill(); }
    c.restore();
    if (hap > .4) { c.fillStyle = '#c9efff'; c.beginPath(); c.ellipse(o * .62, 3 + o * .8 + 3 * hap, 2.8, 6 * hap, 0, 0, TAU); c.fill(); } // よだれ
  }
  dress(q.c, bob);
  q.dm = c.getTransform ? [c.getTransform(), bob] : null; // 緑の輪(drawCue)のあとで、身なりだけをもう一度、同じ所に描くため
  if (au) for (const [x, y, o] of [[-29, -17, 0], [26, 23, 2.4]]) { // 顔のふちで、またたく星。小さな点になる前に消す
    const z = calm ? 7 : 9 * Math.sin(T * 2.6 + o), k = z * .22;
    if (z < 3.5) continue;
    c.fillStyle = '#fffdf0'; c.beginPath(); c.moveTo(x, y - z); c.quadraticCurveTo(x + k, y - k, x + z, y); c.quadraticCurveTo(x + k, y + k, x, y + z); c.quadraticCurveTo(x - k, y + k, x - z, y); c.quadraticCurveTo(x - k, y - k, x, y - z); c.fill();
  }
  if (tk === 'sun' && t > .3) { // 夏や朝を食べると、サングラスが上から落ちてくる
    const k = calm ? 1 : clamp((t - .3) / .2, 0, 1), y0 = -27 + bob - (1 - k) * 20, xe = (n - 1) * 9, ye = y0 + (n - 1) * 1.5;
    c.save(); c.globalAlpha = k; c.lineCap = 'round'; c.strokeStyle = '#14171f'; c.lineWidth = 3;
    for (const s of [-1, 1]) ln2(s * (xe + 7), ye, s * (xe + 13), ye + 5);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 18, y = y0 + Math.abs(i - (n - 1) / 2) * 3;
      c.fillStyle = '#14171f'; rr(x - 8.8, y - 6, 17.6, 13, 5); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.8; ln2(x - 4.5, y + 2, x - .5, y - 3);
    }
    c.restore();
  }
  if (tk === 'zzz' && t > .4) for (let i = 0; i < (calm ? 1 : 2); i++) { // 寝息
    const k = calm ? .5 : (T * .4 + i / 2) % 1;
    c.save(); c.globalAlpha = Math.sin(k * Math.PI); otxt('Z', 25 + k * 9, -30 - k * 20, 9 + k * 6, '#cbb6ff'); c.restore();
  }
  if ((tk === 'leaf' || tk === 'petal') && t > .3) { // 草や花を食べると、頭のてっぺんから芽(花)が出る
    const u = calm ? 0 : clamp((t - .3) / .35, 0, 1) - 1, z = 1 + 2.7 * u * u * u + 1.7 * u * u;
    c.save(); c.translate(0, [-39, -36, -49, -36, -36, -37, -38, -49][q.c] + bob); c.scale(z, z); if (!calm) c.rotate(Math.sin(T * 3 + q.ph) * .14); // 高さは、帽子などの上(REG と同じ順)
    c.strokeStyle = '#3f7a35'; c.lineWidth = 2.6; c.lineCap = 'round'; ln2(0, 1, 0, -9);
    if (tk === 'leaf') for (const s of [-1, 1]) { c.fillStyle = '#8fd06a'; c.beginPath(); c.ellipse(s * 6.5, -11, 7.5, 3.8, -s * .5, 0, TAU); c.fill(); c.lineWidth = 1.3; c.stroke(); }
    else { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; circ(Math.cos(a) * 5.2, -14 + Math.sin(a) * 5.2, 4.3, '#ffb8d2'); } circ(0, -14, 3.2, '#ffd35a'); }
    c.restore();
  }
  if (tk === 'drop' && t > .3) for (const s of [-1, 1]) { // 水のものを食べると、うれし泣き
    const k = calm ? .4 : (T * .9 + (s > 0 ? .5 : 0)) % 1;
    c.save(); c.globalAlpha = Math.sin(k * Math.PI); c.fillStyle = '#8fd6ff'; c.beginPath(); c.ellipse(s * ((n - 1) * 9 + 6 + k * 7), -21 + k * 26, 2.8, 4.6, -s * .3, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
  if (q.ate && q.pd && q.mood === 'ok' && t > .3) { // 食べた品の食べかけを、横長の平たい皿にのせて、顔から離して置く。だれに何を届けたかが、卓に残る。丸い皿や、つやは使わない(まだ打てる玉に見えるため)
    const k = calm ? 0 : clamp((t - .3) / .3, 0, 1) - 1, z = 1 + 2.7 * k * k * k + 1.7 * k * k;
    c.save(); c.translate(q.x + q.pd[0], q.y + q.pd[1]); c.scale(z, z);
    c.fillStyle = 'rgba(0,0,0,.35)'; rr(-16, 14, 34, 5, 2.5); c.fill();
    c.drawImage(bitten(q.ate), -18, -18, 36, 36);
    c.fillStyle = '#c9b48c'; rr(-10, 13, 20, 4, 1.5); c.fill(); // 皿の足
    c.fillStyle = '#fffaf0'; rr(-18, 10, 36, 4.5, 2); c.fill(); // 横から見た、平たい皿
    c.restore();
  }
}
const BIT = new Map(); // 食べかけの絵(品ごとに1回だけ作る)
function bitten(g) { // 右上を大きくかじった絵。まわりに、はっきりした白いふちをつける(緑の卓の上でも、暗い色の品や文字だけの品が分かるように)
  if (BIT.has(g)) return BIT.get(g);
  const c0 = c, mk = () => { const k = document.createElement('canvas'); k.width = k.height = 108; return k; }, a = mk(), b = mk(), o = mk(); // 3倍の大きさで描く
  try { c = a.getContext('2d'); c.setTransform(3, 0, 0, 3, 54, 54); glyph(g, 0, 0, 25); } finally { c = c0; }
  const x = b.getContext('2d'), y = o.getContext('2d');
  x.drawImage(a, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 108, 108); // 白くぬった形
  for (let i = 0; i < 16; i++) y.drawImage(b, Math.cos(i * TAU / 16) * 5, Math.sin(i * TAU / 16) * 5);
  y.drawImage(a, 0, 0); y.globalCompositeOperation = 'destination-out';
  for (const [px, py, r] of [[2, -15, 6], [9, -8, 7.5], [15, 1, 6.5], [15, -15, 9]]) { y.beginPath(); y.arc(54 + px * 3, 54 + py * 3, r * 3, 0, TAU); y.fill(); } // 歯形
  BIT.set(g, o);
  return o;
}
const plateBox = q => { const [dx, dy] = q.pd || [54, 22]; return [q.x + dx - 19, q.y + dy - 17, q.x + dx + 19, q.y + dy + 20]; }; // 皿の範囲。文字を置く時によける(noteAt と tell)
function plateAt(q) { // 皿を置く所 [客のまん中からの横, 縦]。顔に重ならない3か所(右・左・真下)から、わく・となりの客や札・ほかの皿・板・止まっている玉と重なりにくい所をえらぶ
  let best = [0, 56], bc = Infinity;
  for (const s of [1, -1, 0]) {
    const x = s ? clamp(q.x + s * 54, B + 22, W - B - 22) : q.x, dx = x - q.x, dy = s ? 22 : q.c === 4 || q.c === 6 ? 70 : 56 /* ネクタイとひげの分は、もう少し下 */, y = q.y + dy;
    const bx = [x - 19, y - 17, x + 19, y + 20], far = (px, py) => Math.hypot(px - clamp(px, bx[0], bx[2]), py - clamp(py, bx[1], bx[3])), cut = r => r[0] < bx[2] && r[2] > bx[0] && r[1] < bx[3] && r[3] > bx[1]; // far: 皿の範囲までの距離 / cut: 重なるか
    let k = s ? (Math.abs(dx) < 48 ? 200 : 0) + (s === (q.x > 180 ? -1 : 1) ? 14 : 0) /* 得点の文字が出る側は、なるべく避ける */ : 12 + (q.tf ? 10 : 0); /* 真下には「チップ」の文字が出ることがある */
    for (const o of G.holes) if (o !== q) {
      k += Math.max(0, 36 - far(o.x, o.y)) * 3;
      if (o.done ? o.ate && cut(plateBox(o)) : o.box && cut(o.box)) k += 60;
    }
    for (const o of G.holes) if (o !== q && !o.done) { // 次の客が食べる瞬間に画面が寄っても、皿が画面の端で切れない所に置く
      const [zx, zy] = zoomAt(o), in1 = (a, b, z, max) => a > z - z / ZM + 2 && b < z + (max - z) / ZM - 2;
      if (!in1(bx[0], bx[2], zx, W) || !in1(bx[1], bx[3], zy, FH)) k += 45;
    }
    for (const m of G.ms) if (!m.dead && !m.cap && far(m.x, m.y) < R + 5) k += 20;
    for (const p of G.por) for (const i of [0, 1]) if (far(p.x[i], p.y[i]) < 25) k += 20;
    for (const g of G.segs) if (!g.dead) for (let i = 0; i <= 6; i++) if (far(lerp(g.x1, g.x2, i / 6), lerp(g.y1, g.y2, i / 6)) < 7) k += 12;
    if (k < bc) { bc = k; best = [dx, dy]; }
  }
  return best;
}
function dress(i, b) { // 常連さんの身なり
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); for (let k = 0; k < p.length; k += 2) c[k ? 'lineTo' : 'moveTo'](p[k], p[k + 1]); c.closePath(); c.fill(); };
  c.lineCap = 'round';
  if (i === 0) { // ねじりはちまき
    // 頭の丸みに沿って、耳のあたりまで巻く。まっすぐな帯だと、しま模様の矢印や魚に見えるため。上のはしは-41までにして、注文の札(-51より上)との間をあける
    const at = (a, d) => [(29 + d) * Math.cos(a), -10 + (26 + d) * Math.sin(a)], arc = (w, col) => { c.lineCap = 'butt'; c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.ellipse(0, -10, 29, 26, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); };
    arc(9.5, '#5b2f22'); arc(7, '#fff');
    c.strokeStyle = '#3b6fb5'; c.lineWidth = 2.4; c.beginPath(); for (let a = Math.PI * 1.08; a < Math.PI * 1.8; a += .3) { c.moveTo(...at(a, -3)); c.lineTo(...at(a + .11, 3)); } c.stroke();
    for (const [x, y, r] of [[34, -26, -.75], [35.5, -16, .35]]) { c.fillStyle = '#fff'; c.strokeStyle = '#5b2f22'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x, y, 7, 3.4, r, 0, TAU); c.fill(); c.stroke(); } // 結び目から出た、短いはし
    circ(27.5, -20, 5.2, '#fff'); c.lineWidth = 1.3; c.strokeStyle = '#5b2f22'; c.stroke(); c.strokeStyle = '#3b6fb5'; c.lineWidth = 2; ln2(25.5, -17.8, 29.5, -22.2); // 横で結んだ結び目
  } else if (i === 1) { // めがね
    c.strokeStyle = '#23343a'; c.lineWidth = 2.6; for (const s of [-1, 1]) { circ(s * 9.5, -27 + b, 9.5); c.stroke(); } c.beginPath(); c.moveTo(19, -28 + b); c.lineTo(27, -23 + b); c.moveTo(-19, -28 + b); c.lineTo(-27, -23 + b); c.stroke();
  } else if (i === 2) { // ぼうし
    c.fillStyle = '#d8432f'; c.beginPath(); c.arc(0, -37 + b, 11.5, Math.PI, TAU); c.fill(); rr(-12, -39 + b, 29, 4.5, 2.2); c.fill(); circ(0, -48.5 + b, 2.6, '#fff'); /* つばは目の上まで。笑った目を隠さない */
  } else if (i === 3) { // 真珠
    for (let k = 0; k < 9; k++) { const a = .5 + k * (Math.PI - 1) / 8; circ(Math.cos(a) * 33, Math.sin(a) * 33, 4, '#fff8ee'); circ(Math.cos(a) * 33 - 1, Math.sin(a) * 33 - 1.3, 1.3, '#d9c7e6'); }
  } else if (i === 4) { // ネクタイ
    poly('#23376b', -6, 27, 6, 27, 3, 33, -3, 33); poly('#c8382c', -3, 33, 3, 33, 7, 45, 0, 51, -7, 45);
  } else if (i === 5) { // リボン
    poly('#fff0f6', 24, -29, 12, -39, 12, -20); poly('#fff0f6', 24, -29, 37, -38, 36, -19); circ(24, -29, 4.5, '#e2457f');
  } else if (i === 6) { // ひげと、まゆ
    c.fillStyle = '#f7f5ec'; c.beginPath(); c.moveTo(-26, 14); c.quadraticCurveTo(-22, 46, 0, 50); c.quadraticCurveTo(22, 46, 26, 14); c.quadraticCurveTo(0, 38, -26, 14); c.fill();
    c.strokeStyle = '#f7f5ec'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -34 + b); c.lineTo(-5, -38 + b); c.moveTo(20, -34 + b); c.lineTo(5, -38 + b); c.stroke();
  } else { // 中折れぼう
    c.fillStyle = '#4a3423'; c.beginPath(); c.ellipse(0, -37 + b, 23, 4, 0, 0, TAU); c.fill(); rr(-13, -50 + b, 26, 14, 5); c.fill(); c.fillStyle = '#d9a94a'; c.fillRect(-13, -42 + b, 26, 3.5);
  }
}
function drawTip(q) { // チップの条件
  const s = G.mode === 'ichi' ? (G.need ? `鏡${G.need}回以上` : '') : q.tip ? `${q.tip}反射でチップ` : q.one ? '1打でチップ' : '';
  if (!s || q.done || q.mood === 'chew' || pop(q) < .7) return;
  const w = wide(s, 12.5, GOT, 800) + 16, x = clamp(q.x, B + w / 2 + 2, W - B - w / 2 - 2), y = q.y + 35;
  c.fillStyle = G.mode === 'ichi' ? '#e9f7ff' : '#ffd35a'; rr(x - w / 2, y, w, 19, 9); c.fill(); c.strokeStyle = 'rgba(40,22,5,.6)'; c.lineWidth = 1.2; c.stroke();
  txt(s, x, y + 10, 12.5, '#2b1b10', 'center', GOT, 800);
}
/* しかけの名札: はじめて見るしかけのすぐそばに、効き目をひとことで出す。
   種類ごとに2回だけ。引き始めると消える。空いている場所がなければ出さない */
function placeLab() {
  const box = [], out = [];
  for (const m of G.ms) if (!m.dead) { const t = tagUp(m); box.push([m.x - 36, m.y - (t ? 50 : 30), m.x + 36, m.y + (t ? 20 : 46)]); }
  for (const q of G.holes) {
    const w = (q.bw || 90) / 2, x = q.bx || q.x, s = q.tip || q.one || G.need ? 54 : 38;
    box.push([x - w, q.y - (hatOn(q) ? 106 : 100), x + w, q.y - 49], [q.x - s, q.y - 49, q.x + s, q.y + (s > 40 ? 57 : 38)]);
  }
  for (const s of G.segs) {
    const mx = Math.abs(s.mx) + 6;
    if (s.rot) box.push([s.cx - s.h - 6, s.cy - s.h - 6, s.cx + s.h + 6, s.cy + s.h + 6]);
    else box.push([Math.min(s.x1, s.x2) - mx, Math.min(s.y1, s.y2) - 6, Math.max(s.x1, s.x2) + mx, Math.max(s.y1, s.y2) + 6]);
  }
  for (const p of G.por) for (const i of [0, 1]) box.push([p.x[i] - 25, p.y[i] - 25, p.x[i] + 25, p.y[i] + 25]);
  const kinds = [ // [記号, 文, 場所の一覧 [x, 上, 下], 中に書いてよいか]
    ['p', '入ると、同じ色へ出る', G.por.flatMap(p => [0, 1].map(i => [p.x[i], p.y[i] - 24, p.y[i] + 24]))],
    ['w', '金はおもて、紫はさかさ', G.wind.map(w => [w.x + w.w / 2, w.y, w.y + w.h]), 1],
    ['d', 'くぐると点々', G.dots.map(d => [d.cx, d.y - d.r, d.y + d.r])],
    ['c', '1回で割れる', G.segs.filter(s => s.k === 'c').map(s => [s.cx, Math.min(s.y1, s.y2) - 5, Math.max(s.y1, s.y2) + 5])],
    ['g', '玉が遅くなる', G.goo.map(g => [g[0], g[1] - g[2], g[1] + g[2]]), 1],
    ['r', 'さかさでも同じ', G.ms.filter(m => m.w.pal).map(m => { const t = tagUp(m); return [m.x, m.y - (t ? 50 : 31), m.y + (t ? 20 : 46)]; })],
  ];
  const told = { p: /から出る/, w: /金/, d: /点々がつ|湯気で点々/, c: /1回で割れ/, g: /遅く/ }, now = G.msg.join(''); // 下の説明欄に、もう同じことが書いてあるか
  let vis = 0;
  for (const [k, s, at, inn] of kinds) {
    if (!at.length || (save.lab[k] || 0) >= 2) continue;
    if (told[k] && told[k].test(now)) { out.push({ k, hid: 1 }); continue; } // hid: 説明欄で伝えたので、名札は出さない(見せた回数には数える)
    if (vis) continue; // 名札は、1卓に1つだけ(一度に読むものを減らす)
    const w = wide(s, 12.5, GOT, 800) + 18;
    search: for (const [ax, top, bot] of at) {
      const x = clamp(ax, B + w / 2 + 4, W - B - w / 2 - 4);
      for (const y of inn ? [(top + bot) / 2, top + 14, bot - 14] : [bot + 14, top - 14]) {
        if (y < 26 || y > FH - 26 || box.some(r => x - w / 2 < r[2] && x + w / 2 > r[0] && y - 11 < r[3] && y + 11 > r[1])) continue;
        out.push({ k, s, x, y, w }); vis++;
        break search;
      }
    }
  }
  return out;
}
function drawLab() {
  if (G.phase !== 'aim' || G.shots || G.demo || G.boss || G.ev === 'dark' || teach() || helpOn()) return;
  if (!G.lab) G.lab = placeLab();
  if (aim || kb) return;
  for (const l of G.lab) {
    if (l.hid) continue;
    c.fillStyle = 'rgba(24,14,8,.86)'; rr(l.x - l.w / 2, l.y - 11, l.w, 22, 11); c.fill();
    c.strokeStyle = '#d9a94a'; c.lineWidth = 1.5; c.stroke(); txt(l.s, l.x, l.y + .5, 12.5, '#fff3d0', 'center', GOT, 800);
  }
}
const WID = new Map(); // 測った文字の幅(大きさ1あたり)。同じ札や名札を毎コマ測り直さない
function wide(s, z, font, wt) {
  const k = `${wt || 700}|${font || GOT}|${s}`;
  let w = WID.get(k);
  if (w === undefined) {
    c.font = `${wt || 700} 40px ${font || GOT}`; w = c.measureText(s).width / 40; // 大きめの字で測って、使う大きさになおす
    if (WID.size > 800) WID.clear();
    WID.set(k, w);
  }
  return w * z;
}
function fit(s, z, max, font, wt) { const w = wide(s, z, font, wt); return w > max ? z * max / w : z; } // 幅に収まる文字の大きさ
function hatOn(q) { return q.c === 2 || q.c === 7; } // 背の高いぼうし(てっぺんは-51)の客。ふき出しを少し上げて、とがった先が、ぼうしに刺さらないようにする
function drawBubble(q) {
  const talk = q.st > 0 && q.say, hat = hatOn(q), tk = talk && q.mood === 'ok' ? TASTE[q.atn] : '', bud = tk === 'leaf' || tk === 'petal'; // bud: 頭から芽や花が出ている(drawHole)
  q.box = null; // いま出ている札の範囲。玉のそばの文字(noteAt)や「さかさ!」が、よけるために使う
  if ((q.done && !talk) || pop(q) < .7) return;
  const f = q.w.f[q.form], kan = G.kan && !q.miss, two = !kan && !same(f);
  let w, h, lines, za = 0, zb = 0, wl = B + 2, wr = W - B - 2, und = false, full = false; // wl, wr: ふき出しを置いてよい左右のはし / und: せりふを顔の下に出す
  if (talk) { // せりふの長さに合わせた大きさ
    for (const o of G.holes) if (o !== q && !o.done && o.box && o.box[3] > q.y - 135 && o.box[1] < q.y - 43) { if (o.x < q.x - 40) wl = Math.max(wl, o.box[2] + 1); else if (o.x > q.x + 40) wr = Math.min(wr, o.box[0] - 1); } // となりの客の注文の札にかからない幅
    if (wr - wl < 150) { // 3人ならびのまん中などで、幅が足りない時は、顔の下に出す(両どなりの注文の札を隠さない)。下にも客がいる時だけは、これまでどおり上に
      wl = B + 2; wr = W - B - 2;
      und = !(q.done && q.tf) /* チップの文字が顔の下に出る時は、上のまま */ && !G.holes.some(o => o !== q && !o.done && Math.abs(o.x - q.x) < 120 && o.y > q.y + 30 && o.y < q.y + 240);
    }
    const inW = l => Math.max(...l.map(t => wide(t, 14))) + 22 <= wr - wl;
    lines = q.say.split('\n').flatMap(l => wrap(l, 11));
    const od = q.done ? [] : [`注文は「${!G.kan || same(f) ? f.n : f.k.includes(f.n) ? f.k : `${f.k}(${f.n})`}」`];
    if (!und && lines.length + od.length > 3 && q.y - 63 - (lines.length + od.length) * 18 < 3) { // 上のほうの客では、縦に長いふき出しが目を隠してしまう。横に広げて、せりふを2行までにする
      const s = q.say.replace('\n', ' '), a = [13, 14, 15, 12, 16].map(n => wrap(s, n));
      const nice = l => l.length < 2 || (l.length === 2 && goodCut(l[0].slice(-1), l[1][0], CUTEND));
      lines = a.find(l => nice(l) && inW(l)) || a.find(l => l.length < 3 && inW(l)) || a.find(nice) || a.find(l => l.length < 3) || a[2];
    }
    lines = lines.concat(od); w = Math.max(64, ...lines.map(l => wide(l, 14) + 22)); h = lines.length * 18 + 12;
  }
  else { // 注文: 文字の幅を測って札の大きさを決める。となりの客とぶつかる時は文字を縮める
    let cap = 132;
    for (const o of G.holes) if (o !== q && !o.done && Math.abs(o.y - q.y) < 60) cap = Math.min(cap, Math.abs(o.x - q.x) - 4);
    const max = cap - 56;
    // full: 3人ならびなどで札がせまく、長い言葉(「ムール貝」など)の字が小さくなりすぎる時は、絵の下の段を、札の幅いっぱいに使って書く
    if (kan) { za = fit(f.k, 20, max, MIN, 800); full = za < 14; if (full) za = fit(f.k, 17, cap - 16, MIN, 800); w = wide(f.k, za, MIN, 800) - (full ? 40 : 0); }
    else { za = fit(f.n, 17, max, GOT, 800); w = wide(f.n, za, GOT, 800); if (two) { zb = fit(f.k, 15.5, max); full = zb < 13; if (full) zb = fit(f.k, 15.5, cap - 12); w = Math.max(w, wide(f.k, zb) - (full ? 44 : 0)); } }
    w = Math.min(cap, Math.max(86, w + 56)); h = two || full ? 48 : 40;
  }
  if (wr - wl < w) { wl = B + 2; wr = W - B - 2; }
  let x = clamp(q.x, wl + w / 2, wr - w / 2);
  const up1 = Math.max(q.y - (talk && q.mood === 'ok' ? (bud ? (hat ? 76 : 66) : 60) : hat ? 57 : 51) - h, talk && G.by < 40 && !scold() ? 46 : 3), lo1 = q.y + 62;
  const on = (y, pad) => G.ms.some(m => !m.dead && !m.cap && Math.abs(m.x - x) < w / 2 + 12 && Math.abs(m.y - y - h / 2) < h / 2 + pad);
  // 札の高さにいる玉(名札もふくめて見る)。速い玉はすぐ通りすぎるので、札は動かさない
  const row = talk ? [] : G.ms.filter(m => !m.dead && !m.cap && Math.hypot(m.vx, m.vy) < 420 && (tagUp(m) ? m.y > up1 - 20 && m.y < up1 + h + 46 : m.y > up1 - 46 && m.y < up1 + h + 20));
  const open = s => row.every(m => Math.abs(m.x - x - s) >= w / 2 + 27);
  if (!talk && G.phase === 'aim') { // 玉が札の上で止まった時は、客の下があいていれば札をそちらへ移す(転がっている間は動かさない)
    const box = (x1, y1, x2, y2) => Math.max(x1, x2) > x - w / 2 - 8 && Math.min(x1, x2) < x + w / 2 + 8 && Math.max(y1, y2) > lo1 - 12 && Math.min(y1, y2) < lo1 + h + 6;
    q.low = !open(0) && lo1 + h < FH - 20 && !on(lo1, 30) && !G.segs.some(s => !s.dead && box(s.x1, s.y1, s.x2, s.y2))
      && !G.por.some(p => box(p.x[0], p.y[0], p.x[0], p.y[0]) || box(p.x[1], p.y[1], p.x[1], p.y[1]))
      && !G.holes.some(o => o !== q && Math.abs(o.x - x) < w / 2 + 34 && o.y > q.y && o.y - lo1 < h + 100);
  }
  const low = und || (!talk && q.low), y = und ? q.y + (q.c === 4 || q.c === 6 ? 57 : 45) /* ネクタイとひげの分は、もう少し下 */ : low ? lo1 : up1;
  if (!talk) { // 玉が前に来たら、札は横へよける。よける場所がなければ、玉のうしろにそのまま見せておく(うすくしない)
    q.bw = w; q.bx = x;
    let to = 0;
    if (!low && !open(0)) {
      const free = s => x + s >= B + w / 2 + 2 && x + s <= W - B - w / 2 - 2 && G.holes.every(o => o === q || o.done
        || ((Math.abs(o.y - q.y) > 96 || Math.abs((o.bx || o.x) + (o.sh || 0) - x - s) > ((o.bw || 86) + w) / 2 + 2) && (Math.abs(o.y - up1 - h / 2) > 62 || Math.abs(o.x - x - s) > w / 2 + 34)));
      const cost = s => Math.abs(s) + .5 * Math.abs(s - (q.sh || 0));
      const can = row.flatMap(m => [m.x - x - w / 2 - 27.5, m.x - x + w / 2 + 27.5]).filter(s => Math.abs(s) <= 80 && open(s) && free(s)).sort((a, b) => cost(a) - cost(b));
      if (can.length) to = can[0];
    }
    q.sh = lerp(q.sh || 0, to, clamp(fdt * 12, 0, 1));
    q.box = [x + to - w / 2 - 3, y - 3, x + to + w / 2 + 3, y + h + 3]; // 横へよけている途中でも、落ちつく先の場所
    x += q.sh;
  } else q.box = [x - w / 2 - 3, y - 3, x + w / 2 + 3, y + h + 3];
  c.save(); c.globalAlpha = low && !und && G.pred ? .55 : 1;
  if (!talk && !low && q.hy) c.translate(0, Math.max(3 - y, q.hy)); // 客が跳ねる時は、札も同じだけ上がる(卓の上へは、はみ出さない)
  c.fillStyle = talk && q.mood === 'bad' ? '#ffd9cf' : '#fff8e2';
  rr(x - w / 2, y, w, h, 9); c.fill();
  { const e = low ? y + 1 : y + h - 1, d = low ? -8 : clamp(q.y - (hat ? 50 : 37) - y - h, 2, 8) /* 上のほうの客では、とがった先が目にかからない長さに */, px = clamp(q.x, x - w / 2 + 14, x + w / 2 - 14); c.beginPath(); c.moveTo(px - 6, e); c.lineTo(px + 6, e); c.lineTo(clamp(q.x, px - 14, px + 14), e + d); c.fill(); }
  if (talk) lines.forEach((l, i) => txt(l, x, y + 15.5 + i * 18, 14, !q.done && i === lines.length - 1 ? '#a02c12' : '#2b1b10')); // 怒っている間も、本当の注文を最後の行に出す
  else {
    glyph(f.g, full && kan ? x : x - w / 2 + 22, y + (full ? 13 : h / 2), full ? 21 : 27);
    if (q.form & 2) { circ(x - w / 2 + 5, y + 5, 9, '#2f7f9c'); dots(x - w / 2 + 5, y + 5.5, 9, '#fff'); } // 点々つきの注文
    // 注文の名前は、玉の名札と同じ見た目の札に書く。茶=おもて、紫=さかさ。玉の名札と同じ色になれば、向きが合っている
    const rev = q.form & 1, tag = (s, ty, z, font, tx = x + 17) => {
      const tw = wide(s, z, font, 800) + 11;
      c.fillStyle = rev ? '#34206a' : '#42260a'; rr(tx - tw / 2, ty - z / 2 - 3, tw, z + 6, 5); c.fill();
      txt(s, tx, ty + .5, z, rev ? '#e6dbff' : '#ffeab8', 'center', font, 800);
    };
    if (kan) { if (full) tag(f.k, y + 35, za, MIN, x); else tag(f.k, y + h / 2, za, MIN); }
    else { tag(f.n, y + (two ? 15.5 : h / 2), za, GOT); if (two) txt(f.k, full ? x : x + 17, y + 37, zb, '#7a4a12'); }
    if ((G.phase === 'aim' && G.pred > 0 && G.predQ === q) || (G.phase === 'roll' && G.ms.some(m => !m.dead && !m.cap && (m.vx || m.vy) && match(m, q) && m.cnt >= (G.need || 0)))) { // 注文どおりの玉が動いている間は、札のふちも緑に
      c.strokeStyle = '#2fae78'; c.lineWidth = 3; rr(x - w / 2, y, w, h, 9); c.stroke();
    }
  }
  c.restore();
}
const rests = m => !m.vx && !m.vy; // 止まっている玉か。転がる玉が通るたびに、名札の側が入れかわってちらつかないよう、止まっている玉どうしだけで決める
const stack = (m, d) => G.ms.some(o => o !== m && !o.dead && rests(o) && Math.abs(o.x - m.x) < 40 && (o.y - m.y) * d > 10 && (o.y - m.y) * d < 64); // すぐ下(d=1)や上(d=-1)に、別の玉があるか
const LOWY = 467; // これより下の玉は、名札が下のわくの木に重なるので、いつも玉の上に出す
/* 少しはなれて縦にならんだ2つの玉。上の玉の名札が下、下の玉の名札が上に出ると、2まいとも玉の間に寄って、どちらの名札か分からない。上の玉の名札を、上へ逃がす。下の玉も LOWY より下なら、その名札は必ず上に出るので、遠めまで見る */
const pairUp = m => G.ms.some(o => o !== m && !o.dead && rests(o) && Math.abs(o.x - m.x) < 56 && o.y - m.y > 10 && o.y - m.y < (o.y > LOWY ? 132 : 96))
  && !G.holes.some(q => !q.done && Math.abs(q.x - m.x) < 62 && m.y - q.y > 0 && m.y - q.y < 100); // すぐ上に客の顔がある時は、顔に重なるので、名札は下のまま
const tagUp = m => (G.demo ? m.td < 0 : m.y > LOWY || (rests(m) && m.y > 70 && !stack(m, -1) && (stack(m, 1) || pairUp(m)))); // 下のわくの近くや、下に玉がある時は、名札を玉の上に出す
const fewM = () => G.ms.filter(o => !o.dead).length <= 2; // 玉が少ない時は、名札を一回り大きくする
function drawName(m, x, y) { // 名前の札。名前が変わると、ぽんとふくらんで光る(文字をつぶさないので、途中でもずっと読める)
  const p = m.anim > 0 ? 1 - m.anim : 1, form = m.form, s = m.w.f[form].n, n = Array.from(s).length, rev = form & 1;
  const big = fewM();
  const hop = p < 1 && !calm && !G.demo && n > 1 && (m.w.pal || ((m.prev ^ form) & 1)); // さかさになった時は、新しい名前の文字が、先頭から順に小さくはねて光る。いつも1行の横書きのまま(縦にならぶと、表示くずれに見える)
  const z = Math.min(G.demo ? 13 : big ? 17.5 : 15, 88 / n) * (1 + Math.sin(p * Math.PI) * (G.demo ? .12 : .22)), w = wide(s, z) + 11, h = z + 7, h0 = Math.min(G.demo ? 13 : big ? 17.5 : 15, 88 / n) + 7;
  const cx = clamp(x, B + w / 2, W - B - w / 2), cy = y < m.y ? y - (h - h0) / 2 : Math.min(y + (h - h0) / 2, FH - 3 - h / 2);
  m.tg = [cx - m.x, cy - m.y, w / 2 + 8, h / 2 + 8]; // 光の尾(drawTail)が、名札をよけるため
  c.save(); c.translate(cx, cy); // ふくらむ時は、玉と反対の側へだけ広がる(玉の絵を隠さない)
  if (p < 1) { const q = G.demo ? 2 : 2 + (1 - p) * 4; c.fillStyle = `rgba(255,255,255,${.9 * (1 - p)})`; rr(-w / 2 - q, -h / 2 - q, w + q * 2, h + q * 2, 5 + q); c.fill(); } // 変わった瞬間のふち
  c.fillStyle = rev ? 'rgba(52,32,104,.94)' : 'rgba(66,38,10,.94)';
  rr(-w / 2, -h / 2, w, h, 5); c.fill();
  if (form & 2) { c.strokeStyle = '#d8f4ff'; c.lineWidth = 1.5; c.stroke(); }
  const col = rev ? '#e6dbff' : '#ffeab8';
  if (hop) Array.from(s).forEach((t, i) => { const k = clamp((p - .5 * i / n) / .5, 0, 1); txt(t, (i - (n - 1) / 2) * (w - 11) / n, 1 - Math.sin(k * Math.PI) * z * .1, z, k > 0 && k < 1 ? '#fff' : col); }); /* はねる高さは文字の1割ほど。札の中に収まる */
  else txt(s, 0, .5, z, col);
  c.restore();
}
/* 光の尾。本当に通った道に沿ってのび、鏡に当たった所を境に、金(おもて)と紫(さかさ)が入れかわる。反射を重ねるほど長く、遅くなると縮む */
function drawTail(m, x, y, r) {
  const v = Math.hypot(m.vx, m.vy), o = [], hot = Math.min(m.cnt, G.demo ? 1 : 6), n = 3 + hot, fd = clamp((v - 130) / 130, 0, 1); // n: 星の数 / fd: 遅くなると、星がそろって小さくなる
  if (fd < .35 || !m.tr || !(G.phase === 'roll' || G.demo)) return; // 止まりかけの玉では出さない(小さな点が、玉のわきの汚れに見えるため)。片づいたあとは道を残していないので、出さない
  // 間をあけた星の粒を、通った道にならべる。1本の帯で塗ると、玉に棒がささったように見えるため
  const g = m.tg; // 1コマ前の名札の場所(玉から見た横・高さ)と、星がかからない広さ(drawName)
  let px = x, py = y, left = r + 9;
  tail: for (let i = m.tr.length - 1; i >= 0 && o.length < n; i--) {
    const q = m.tr[i];
    let d = Math.hypot(q[0] - px, q[1] - py);
    if (d > 45) break; // くぐり鏡で飛んだ所の手前まで
    while (d >= left && o.length < n) {
      px += (q[0] - px) * left / d; py += (q[1] - py) * left / d; d -= left; left = 15;
      if (!g || Math.abs(px - x - g[0]) > g[2] || Math.abs(py - y - g[1]) > g[3]) o.push([px, py, q[2]]);
      else if (G.demo) break tail; // タイトルでは、名札の先へのばさない。星は、玉のすぐ後ろに続いている分だけ(玉から離れた星は、何の印か分からないため)
      // 名札の下になる星は出さず、その分を名札の先へのばす(札のうしろから、星の切れはしがのぞかない)
    }
    left -= d; px = q[0]; py = q[1];
  }
  if (o.length < 3) return; // 1つ2つだけだと、消え残りに見える
  c.globalAlpha = 1;
  const put = []; m.ts = { t: T, l: put }; // ほんとうに描く星 [横, 縦, 姿, 何番目]。火花(drawSparks)が、星に重ならないようによける
  for (let i = 0; i < o.length; i++) {
    const [sx, sy, f] = o[i];
    if (Math.hypot(sx - x, sy - y) < r + 6 || put.some(p => Math.hypot(p[0] - sx, p[1] - sy) < 12)) { if (G.demo) break; continue; } // 鏡で折り返した所では、玉やほかの星と重なる分を省く(かたまりに見せない)。タイトルでは、そこで列を終わりにする(玉の反対側に、離れた星を出さない)
    put.push([sx, sy, f, i]);
  }
  if (put.length < 3) return; // 省いたあとで1つ2つしか残らない時も、出さない(玉から離れて浮いた星は、何の印か分からない)
  put.forEach(([sx, sy, f, i]) => {
    const z = r * (.46 + .02 * hot) * (1 - .55 * i / n) * fd, k = z * .24; // 玉に近いほど大きい、4つの角の星
    c.fillStyle = f & 1 ? '#c9b5ff' : '#ffdc82'; c.beginPath(); c.moveTo(sx, sy - z);
    c.quadraticCurveTo(sx + k, sy - k, sx + z, sy); c.quadraticCurveTo(sx + k, sy + k, sx, sy + z);
    c.quadraticCurveTo(sx - k, sy + k, sx - z, sy); c.quadraticCurveTo(sx - k, sy - k, sx, sy - z); c.fill();
  });
}
function drawSparks() { // 小さい光の粒(火花)。玉・名札・注文の札より先に描いて、名前の上に重ねない。わくの外へも、はみ出させない
  if (G.dn) return;
  c.save(); inside(); c.clip(); c.globalAlpha = 1; c.lineCap = 'round'; c.setLineDash([]);
  for (const p of P) {
    if (p.t !== 0 || p.s > 4.5 || p.w > 0 || p.l / p.ml < .3) continue; // 小さな点になる前に消す(1つだけ残った点が、消え残りに見えるため)
    const v = Math.hypot(p.vx, p.vy) || 1, q = Math.min(clamp(v * .1, 6, 14) * p.l / p.ml, v * (p.ml - p.l) - Math.min(9, v * .06)); // 飛ぶ向きに尾を引く。尾は、飛んだ長さより長くしない。当たった所のすぐ近く(9まで)にも描かない(根もとが1か所へ重なって、花びらのかたまりに見えるため)
    if (q < 3.6) continue; // おそい粒は尾が短く、点に見えてしまうので、早めに消す
    if (G.ms.some(m => !m.dead && !m.cap && Math.hypot(m.x - p.x, m.y - p.y) < R + 14)) continue; // 玉のすぐわきの火花は描かない(玉と同じくらいの速さで飛ぶと、玉のうしろに半分かくれた、わらくずのように見えるため)
    if (G.holes.some(o => { if (Math.hypot(o.x - p.x, o.y - p.y) < 30) return true; if (!o.done || !o.ate) return false; const b = plateBox(o); return p.x > b[0] - 8 && p.x < b[2] + 8 && p.y > b[1] - 8 && p.y < b[3] + 8; })) continue; // 客の顔と、食べ終わった皿にも重ねない(皿のひびや、こぼれた物に見えるため)
    if (G.ms.some(m => m.ts && m.ts.t === T && m.ts.l.length > 2 && m.ts.l.some(s => Math.hypot(s[0] - p.x, s[1] - p.y) < 30))) continue; // 光の尾の星にも重ねない(星の間や、列のすぐ先に、細い線が1本だけ残って見えるため)
    c.strokeStyle = p.c; c.lineWidth = Math.max(1.8, p.s * p.l / p.ml * 1.2); ln2(p.x, p.y, p.x - p.vx / v * q, p.y - p.vy / v * q);
  }
  c.restore();
}
function drawMarble(m) {
  const po = pop(m), sc = m.sc * po;
  if (po <= 0) return;
  const x = m.x + (aim && aim.m === m && aim.full && !calm ? Math.sin(T * 75) * 1.2 : 0), y = m.y - Math.max(0, 1 - po) * 46, r = R * sc, p = 1 - m.anim, /* めいっぱい引くと、玉がふるえる */ fl = m.anim > 0 && !calm ? .62 + .38 * Math.sin(Math.min(1, p * 1.8) * Math.PI / 2) + .14 * Math.sin(p * Math.PI) : 1, form = m.form; // 絵は名札と同時に変える。形はくずさず、ぽんと大きくなるだけ(細くつぶすと、何の絵か分からない)
  if (!m.cap) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 3, m.y + 6, r, r * .9, 0, 0, TAU); c.fill(); }
  const sq = calm || m.cap ? 0 : m.sq;
  c.save();
  if (sq > 0) { c.translate(x, y); c.rotate(m.sa); c.scale(1 - .26 * sq, 1 + .18 * sq); c.rotate(-m.sa); c.translate(-x, -y); }
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, Math.max(r, .1));
  g.addColorStop(0, '#fff');
  if (m.w.pal) { g.addColorStop(.6, '#ffe27a'); g.addColorStop(1, '#b8860b'); } else if (form & 1) { g.addColorStop(.62, '#d5c6fa'); g.addColorStop(1, '#6a49c4'); } else { g.addColorStop(.62, '#fbe6b8'); g.addColorStop(1, '#cf8a2c'); }
  circ(x, y, r, g);
  c.save(); c.translate(x, y); c.rotate(Math.sin(m.spin) * .25); c.scale(fl * sc, fl * sc); glyph(m.w.f[form].g, 0, 0, 22); c.restore();
  if (m.anim > .5 && !calm) circ(x, y, r, `rgba(255,255,255,${(m.anim - .5) * (G.demo ? .7 : 1.3)})`); // 変わった瞬間だけ、玉の中が白く光る(約0.2秒)。光の中で、絵が入れかわる
  c.save(); c.translate(x - r * .42, y - r * .5); c.rotate(-.7); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(0, 0, r * .3, r * .13, 0, 0, TAU); c.fill(); c.restore();
  // ガラスらしさ: 細いふちと、光がぬけて下に集まる三日月
  c.lineCap = 'round'; c.lineWidth = Math.max(.1, r * .07); c.strokeStyle = 'rgba(45,22,8,.4)'; circ(x, y, r * .97); c.stroke();
  c.lineWidth = Math.max(.1, r * .13); c.strokeStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x, y, Math.max(0, r * .82), .3, 1.25); c.stroke();
  c.restore();
  if (form & 2 && !m.cap && po > .7) { circ(x + 14, y - 14, 8.5, '#2f7f9c'); dots(x + 14, y - 13.5, 8.5, '#fff'); } // 点々つきの印
}
function drawOne() { // 金の「×2」= 1打で決めれば得点2倍の玉。1度打つと消える。説明の出る第1夜の4卓目から
  if (G.mode === 'ichi' || G.boss || teach()) return;
  const on = (aim || kb || {}).m, all = (save.lab.x2 || 0) < 8; // 8卓ぶん見たら、もう覚えたとみて、さわっている玉にだけ出す(後半の卓で、玉の絵を隠す印を減らす)
  for (const m of G.ms) if (!m.dead && !m.strokes && (all || m === on)) {
    const x = m.x - 17.5, y = m.y - 17.5;
    circ(x, y, 10.5, '#6b3f10'); circ(x, y, 9.2, '#ffd35a'); txt(`×${2 + pk('one')}`, x, y + .5, 11, '#2b1b10', 'center', GOT, 800);
  }
}
const wanted = m => G.holes.some(q => !q.done && q.w === m.w); // まだ注文が残っている玉か
function powOf(m) { // いま届いた時の得点の倍率と、その呼び名
  const tama = G.lastM !== m;
  return [tama ? '玉突き' : '得点', mulOf(m, m.cnt, !tama && m.strokes === 1) * (tama ? 3 : 1) * (G.ev === 'gold' ? 2 : 1)];
}
function mulNote(m) { // 玉の上の倍率がはじめて出た時だけ、下の説明欄で意味を伝える。ちゃんと読める長さだけ出たら、もう出さない(update)
  if (save.lab.mul || teach() || G.boss || G.mode === 'ichi' || !wanted(m)) return false;
  if (G.mnote !== G.shots) { const [l, x] = powOf(m); G.mnote = G.shots; say(`玉の上の「${l}×${x}」は、いま届いた時の倍率`, '鏡に当たるたびに増える。届かずに止まると消える。'); G.mnMsg = G.msg; }
  return true;
}
let pows = []; // このコマで出した倍率の場所(玉どうしが近い時に、重ならないようにする)
function drawPower(m) { // 転がっている玉の上に「いま届いたら何倍か」を出す。鏡に当たるたびにはねて増える。最初の3卓では出さない
  if (G.demo || G.phase !== 'roll' || m.dead || m.cap || !(m.vx || m.vy) || teach()) return;
  let s = '', col = '#ffd35a', z = 16;
  if (G.boss) {
    if (G.boss.dead || !m.cnt) return;
    const d = m.cnt * (G.boss.d.act === 'steam' && m.form & 2 ? 2 : 1) + pk('fist');
    s = `威力${d}`; z += Math.min(d, 6); if (d >= 3) col = '#ff9d7a';
  } else if (G.mode === 'ichi') {
    if (!G.need) return;
    const ok = m.cnt >= G.need; s = ok ? '反射OK' : `反射 ${m.cnt}/${G.need}`; col = ok ? '#8ff0c0' : '#e8dfc8'; z = 14;
  } else {
    if (!wanted(m)) return;
    const [l, x] = powOf(m);
    if (x < 2) return;
    s = `×${x}`; z = (z + Math.min(x, 10) * .8) * (1 + m.anim * .45); if (x >= 6) col = '#ff9d7a';
    const up = tagUp(m), a = wide(l, 12.5, GOT, 800) + 1, w = a + wide(s, z, GOT, 800), px = clamp(m.x, B + w / 2 + 4, W - B - w / 2 - 4);
    let y = up ? m.y + R + 13 : m.y - R - 15;
    for (const p of pows) if (Math.abs(p[0] - px) < (p[2] + w) / 2 + 4 && Math.abs(p[1] - y) < 20) y = p[1] + (up ? 21 : -21);
    y = clamp(y, 14, FH - 14); pows.push([px, y, w]);
    otxt(l, px - w / 2, y + 1.5, 12.5, col, 'left'); otxt(s, px - w / 2 + a, y, z, col, 'left'); // 「得点×4」「玉突き×3」と、何の倍率かも書く
    return;
  }
  z *= 1 + m.anim * .45;
  otxt(s, clamp(m.x, 36, W - 36), clamp(tagUp(m) ? m.y + R + 13 : m.y - R - 15, 14, FH - 14), z, col);
}
const look = [0, 2]; // ボスの黒目のずれ
function gaze(b) { // ボスは、動いている玉(なければ、ねらっている玉か、いちばん近い玉)を目で追う
  let to = aim ? aim.m : null, bd = 1e9;
  for (const m of G.ms) { if (m.dead) continue; const mv = m.vx || m.vy, d = Math.hypot(m.x - b.x, m.y - b.y) - (mv ? 1000 : 0); if ((mv || !aim) && d < bd) { bd = d; to = m; } }
  const a = to ? Math.atan2(to.y - b.y, to.x - b.x) : Math.PI / 2, k = clamp(fdt * 12, 0, 1);
  b.lx = lerp(b.lx || 0, Math.cos(a) * 3.2, k); b.ly = lerp(b.ly || 0, Math.sin(a) * 3.2, k);
  look[0] = b.lx * (b.d.act === 'need' && Math.cos(b.ph) * b.dir < 0 ? -1 : 1); look[1] = b.ly; // たい焼きは左右が裏返るので、目の向きも合わせる
}
function face(x, y, s, bad) {
  c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#2b1b10';
  for (const d of [-1, 1]) {
    if (bad) { c.beginPath(); c.moveTo(x + d * s - 5, y - 5); c.lineTo(x + d * s + 5, y + 5); c.moveTo(x + d * s + 5, y - 5); c.lineTo(x + d * s - 5, y + 5); c.stroke(); }
    else { circ(x + d * s, y, 7, '#fff'); circ(x + d * s + look[0], y + look[1], 3.5, '#2b1b10'); c.beginPath(); c.moveTo(x + d * (s + 8), y - 12); c.lineTo(x + d * (s - 6), y - 7); c.stroke(); }
  }
}
function drawBoss(b) {
  const id = BOSSES.indexOf(b.d), bad = b.hurt > 0 || b.dead;
  gaze(b);
  c.save(); c.translate(b.x, b.y);
  const e = calm ? 0 : (1 - clamp((T - G.born - .3) / .55, 0, 1)) ** 2; // 登場: さかさまに落ちてきて、くるっと起き上がる
  if (e > 0) { c.globalAlpha = clamp((.55 - e) * 4, 0, 1); c.translate(0, -e * 260); c.rotate(e * Math.PI); } // わくの上にいる間は見せない(ハートや得点に重ねない)
  else if (!b.land) { b.land = 1; shake = Math.max(shake, 7); sfx('wood', 1); for (let i = 0; i < 14; i++) part(b.x + rnd(-30, 30), b.y + b.r, rnd(-150, 150), rnd(-60, 10), rnd(.4, .8), '#d8cdb0', rnd(4, 8), 0); }
  if (b.tire && !b.dead) for (const s of [-1, 1]) { const k = calm ? .5 : (T * .7 + (s > 0 ? .5 : 0)) % 1; c.save(); c.globalAlpha = Math.sin(k * Math.PI); c.fillStyle = '#bfe8ff'; c.beginPath(); c.ellipse(s * (b.r + 6 + k * 12), -b.r * .55 + k * 22, 3.6, 6.5, -s * .5, 0, TAU); c.fill(); c.restore(); } // 息切れの汗
  if (b.rage && !b.dead) { c.fillStyle = 'rgba(255,110,60,.38)'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = b.r + 9 + Math.abs(Math.sin(a * 5 + T * 6)) * 13; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.fill(); }
  if (b.dead) { c.translate(0, b.dead * b.dead * 220); c.rotate(b.dead * 4); c.globalAlpha = clamp(1.6 - b.dead, 0, 1); }
  else { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(4, 10, b.r + 2, b.r, 0, 0, TAU); c.fill(); c.scale((b.hurt > 0 ? Math.cos((1 - b.hurt) * TAU) || .05 : 1) * (id === 3 ? clamp(Math.cos(b.ph) * b.dir * 6, -1, 1) || .05 : 1), 1); /* たい焼きは、泳ぐ向きに顔を向ける */ c.rotate(Math.sin(T * 2) * .05); if (b.pk > 0) c.scale(1 / squish(b.pk), squish(b.pk)); }
  if (id === 0) {
    circ(0, 0, 42, '#4b4a46'); c.fillStyle = '#f1ead8'; rr(-33, -37, 66, 74, 3); c.fill(); c.fillStyle = '#d4cbb4'; c.beginPath(); c.moveTo(33, -37); c.lineTo(33, -20); c.lineTo(16, -37); c.fill();
    txt('シンブンシ', -4, -27, 11.5, '#2b1b10', 'center', MIN, 800);
    c.fillStyle = '#a8a08c'; for (let i = 0; i < 5; i++) { c.fillRect(-28, 15 + i * 4, 25, 1.8); c.fillRect(3, 15 + i * 4, 25 - i * 3, 1.8); }
    face(0, -7, 13, bad); c.beginPath(); c.moveTo(-8, 7); c.lineTo(8, 7); c.stroke();
  } else if (id === 1) {
    c.fillStyle = '#c8382c'; for (let i = -1; i < 2; i++) { c.beginPath(); c.ellipse(i * 11, -36, 7, 15, i * .4, 0, TAU); c.fill(); }
    circ(0, 0, 38, '#33343c'); circ(0, 6, 27, '#f4efe2'); circ(-20, 10, 7, '#e2604f'); circ(20, 10, 7, '#e2604f');
    const pk = Math.max(0, Math.sin(T * 9)) * 6; c.fillStyle = '#e0a93e'; c.beginPath(); c.moveTo(-8, 8); c.lineTo(8, 8); c.lineTo(0, 34 + pk); c.fill(); face(0, -5, 13, bad);
  } else if (id === 2) {
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; circ(Math.cos(a) * 26, Math.sin(a) * 26, 15, i % 2 ? '#6fae4a' : '#86c25b'); }
    circ(0, 0, 32, '#b9e08a'); c.fillStyle = '#fff'; c.fillRect(-32, -24, 64, 9); circ(0, -19.5, 4, '#c8382c'); face(0, -3, 13, bad);
    c.fillStyle = '#2b1b10'; c.beginPath(); c.ellipse(-8, 12, 9, 4, .25, 0, TAU); c.ellipse(8, 12, 9, 4, -.25, 0, TAU); c.fill(); txt('八百屋', 0, 25, 10, '#3c6b22');
  } else if (id === 3) {
    c.fillStyle = '#9c5a22'; c.beginPath(); c.moveTo(-32, 0); c.lineTo(-62, -22); c.lineTo(-54, 0); c.lineTo(-62, 22); c.fill();
    c.fillStyle = '#c47f35'; c.beginPath(); c.ellipse(0, 0, 47, 36, 0, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = b.need ? '#a992ea' : '#f0cf8d'; c.fillRect(0, -40, 60, 80); c.restore();
    c.strokeStyle = '#7a4315'; c.lineWidth = 2.5; for (let i = 0; i < 3; i++) for (let j = -1; j < 2; j++) { c.beginPath(); c.arc(-28 + i * 12, j * 13, 6, -1.2, 1.2); c.stroke(); }
    face(22, -6, 10, bad); c.beginPath(); c.arc(24, 14, 7, 3.5, 5.9); c.stroke();
  } else if (id === 7) { // 負けてばかりの令嬢: 高い巻き髪と、おうぎ
    const f = Math.sin(T * 4) * .25;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f2cf6a' : '#d9a83a'; c.beginPath(); c.ellipse(s * (35 + Math.sin(T * 3 + i) * 1.5), -6 + i * 13, 11 - i * 1.6, 8, s * .3, 0, TAU); c.fill(); }
    circ(0, -34, 23, '#e6b94c'); circ(-17, -25, 15, '#f2cf6a'); circ(17, -25, 15, '#f2cf6a'); circ(0, -2, 35, '#ffe4d2');
    c.fillStyle = '#f2cf6a'; c.beginPath(); c.arc(0, -8, 35, Math.PI * 1.08, Math.PI * 1.92); c.quadraticCurveTo(0, -20, -33, -18); c.fill();
    circ(0, -50, 8, '#c8325a'); circ(-19, 10, 6, '#ff9d9d'); circ(19, 10, 6, '#ff9d9d'); face(0, -3, 13, bad);
    c.fillStyle = '#7fc4e8'; c.beginPath(); c.ellipse(-21, 6 + (T * 14) % 16, 2.6, 4.5, 0, 0, TAU); c.fill(); // なみだ
    c.save(); c.translate(26, 42); c.rotate(-.5 + f); for (let i = 0; i < 7; i++) { c.save(); c.rotate((i - 3) * .27); c.fillStyle = i % 2 ? '#b03a78' : '#e06aa6'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, -34); c.lineTo(6, -34); c.fill(); c.restore(); } circ(0, 0, 4, '#ffe6a6'); c.restore();
    c.strokeStyle = '#b8342c'; c.lineWidth = 3; c.beginPath(); c.arc(0, 22, 7, 3.6, 5.8); c.stroke();
  } else if (id === 5) {
    c.strokeStyle = '#e88f8a'; c.lineWidth = 8; c.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 11, w = Math.sin(T * 5 + i) * 7; c.beginPath(); c.moveTo(x, 20); c.quadraticCurveTo(x + w, 40, x * 1.3 - w, 56); c.stroke(); }
    c.fillStyle = '#e88f8a'; c.beginPath(); c.moveTo(0, -68); c.lineTo(-40, -30); c.lineTo(40, -30); c.fill();
    c.fillStyle = '#fbe3dc'; c.beginPath(); c.moveTo(0, -62); c.quadraticCurveTo(-36, -34, -36, 4); c.quadraticCurveTo(-34, 32, 0, 32); c.quadraticCurveTo(34, 32, 36, 4); c.quadraticCurveTo(36, -34, 0, -62); c.fill();
    for (const [x, y, r] of [[-20, -18, 4], [18, -26, 5], [4, -40, 3], [-24, 14, 3], [25, 10, 4]]) circ(x, y, r, '#f0b3a8');
    face(0, -4, 14, bad); circ(0, 16, 6, '#3a2140');
  } else if (id === 6) { // 踊り手: ゆれる浴衣と、頭の手ぬぐい
    const s = Math.sin(T * 5), k = Math.cos(T * 5);
    c.lineCap = 'round'; c.strokeStyle = '#ffd9bf'; c.lineWidth = 10; c.beginPath(); c.moveTo(-26, 10); c.quadraticCurveTo(-50, 4, -46, -26 - s * 14); c.moveTo(26, 10); c.quadraticCurveTo(50, 4, 46, -26 + s * 14); c.stroke();
    c.fillStyle = '#2f6fa8'; c.beginPath(); c.moveTo(-22, 8); c.lineTo(22, 8); c.quadraticCurveTo(34, 34, 40 + k * 9, 52); c.quadraticCurveTo(20, 60 + s * 5, 0, 53); c.quadraticCurveTo(-20, 60 - s * 5, -40 + k * 9, 52); c.quadraticCurveTo(-34, 34, -22, 8); c.fill();
    for (const [x, y] of [[-20, 42], [2, 44], [22, 40], [-8, 30], [13, 28]]) circ(x + k * 4, y, 3.4, '#bfe6ff');
    c.fillStyle = '#e2457f'; rr(-27, 20, 54, 9, 4); c.fill();
    circ(0, -8, 32, '#ffd9bf'); circ(-19, 4, 6, '#ff9d8a'); circ(19, 4, 6, '#ff9d8a');
    c.fillStyle = '#fff'; rr(-25, -45, 50, 13, 6); c.fill(); c.fillStyle = '#4fa8c8'; c.fillRect(-17, -45, 5, 13); c.fillRect(12, -45, 5, 13);
    face(0, -11, 13, bad); c.fillStyle = '#b8342c'; c.beginPath(); c.ellipse(0, 8, 7, 4 + Math.abs(s) * 3, 0, 0, TAU); c.fill();
  } else {
    c.fillStyle = '#8a5a1d'; rr(-7, 38, 14, 40, 6); c.fill(); circ(0, 0, 46, '#d9a94a');
    const g = c.createLinearGradient(-30, -30, 30, 30); g.addColorStop(0, '#9db7c2'); g.addColorStop(.5, '#d5e4ea'); g.addColorStop(1, '#8aa4b0'); circ(0, 0, 37, g);
    c.fillStyle = 'rgba(90,110,115,.35)'; for (const [x, y, r] of [[-18, 16, 8], [20, -18, 7], [14, 20, 6], [-22, -14, 6]]) circ(x, y, r, 'rgba(80,100,105,.35)');
    c.fillStyle = '#ffd35a'; c.beginPath(); c.moveTo(-24, -38); c.lineTo(-28, -62); c.lineTo(-11, -49); c.lineTo(0, -67); c.lineTo(11, -49); c.lineTo(28, -62); c.lineTo(24, -38); c.fill();
    face(0, -4, 14, bad); c.beginPath(); c.arc(0, 22, 9, 3.6, 5.8); c.stroke();
  }
  // けずるほど、ばんそうこうが増える(体力 2/3 以下で1まい、1/3 以下で2まい)。目・口・名前にはかからない所
  (id === 3 ? [[-14, -22, -.5], [-12, 22, .5]] : id === 0 ? [[29, -29, .8], [-25, 27, .7]] : [[-26, -22, -.8], [25, 18, -.7]]).forEach(([x, y, a], i) => {
    if (b.hp > b.max * (2 - i) / 3) return;
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = 'rgba(60,30,10,.45)'; rr(-11.5, -5, 23, 10, 5); c.fill(); c.fillStyle = '#f3c79a'; rr(-10.5, -4, 21, 8, 4); c.fill(); c.fillStyle = '#fbe6cd'; c.fillRect(-4, -4, 8, 8);
    c.restore();
  });
  c.restore();
  if (b.dead) return;
  for (let i = 0; i < b.orb; i++) { const [x, y] = orbPos(b, i); circ(x + 2, y + 4, 14, 'rgba(0,0,0,.3)'); if (id === 4) { circ(x, y, 14, '#8f9ba0'); txt('曇', x, y + 1, 15, '#e8f0f2', 'center', MIN); } else { circ(x, y, 14, '#6fae4a'); circ(x - 2, y - 2, 9, '#a5d878'); circ(x - 1, y - 1, 4, '#d9f2b8'); } }
  if (b.d.act === 'need') { c.fillStyle = b.need ? '#5b3fb0' : '#b8741f'; rr(b.x - 40, b.y + 42, 80, 21, 10); c.fill(); txt(b.need ? 'さかさだけ' : 'おもてだけ', b.x, b.y + 53, 13, '#fff'); }
  c.fillStyle = 'rgba(20,10,5,.8)'; rr(70, 17, 220, 13, 6); c.fill();
  b.vis = b.vis === undefined || b.hurt > .35 ? Math.max(b.vis || 0, b.hp) : Math.max(b.hp, b.vis - fdt * b.max * .7); // けずった分は、白く残ってから縮む
  if (b.vis > b.hp) { c.fillStyle = '#fff'; rr(72, 19, Math.max(9, 216 * b.vis / b.max), 9, 4); c.fill(); }
  if (b.hp > 0) { c.fillStyle = b.hp / b.max < .35 ? '#ff7a5a' : '#ffc94a'; rr(72, 19, Math.max(9, 216 * b.hp / b.max), 9, 4); c.fill(); }
  if (b.pv > 0 && b.hp > 0 && G.phase === 'aim') { // ねらっている道で当たれば、けずれる分を光らせる
    const x0 = 72 + 216 * Math.max(0, b.hp - b.pv) / b.max, x1 = 72 + 216 * b.hp / b.max;
    c.fillStyle = `rgba(255,255,255,${calm ? .75 : .6 + .3 * Math.sin(T * 9)})`; c.fillRect(x0, 19, Math.max(3, x1 - x0), 9);
    if (b.pv >= b.hp) otxt('これで、とどめ!', 180, 45, 15, '#ffd35a');
  }
  b.pv = 0; // このあと drawAim が、ねらっている間だけ入れ直す
  if (!b.rage) { c.fillStyle = 'rgba(20,10,5,.75)'; c.fillRect(179, 19, 2, 9); } // ここまでけずると本気になる
  otxt(`${b.hp}`, 300, 24, 13, '#fff', 'left');
}
/* 軌道の予測 */
function aimVec() {
  if (aim) {
    const dx = aim.sx - aim.x, dy = aim.sy - aim.y, l = Math.hypot(dx, dy);
    if (l < PULL0) return null;
    if (!aim.far) { aim.far = true; clearTap(); }
    const p = clamp((l - PULL0) / (PULL1 - PULL0), 0, 1), v = vel(p);
    return { m: aim.m, vx: dx / l * v, vy: dy / l * v, p };
  }
  if (kb && !kb.m.dead) { const v = vel(kb.p); return { m: kb.m, vx: Math.cos(kb.a) * v, vy: Math.sin(kb.a) * v, p: kb.p }; }
  return null;
}
function pushLine(o, g, own, t, mvS, mvD, broke) { // 点線の先で別の玉(o)に当たる時、押された玉が進む道を短く描く。計算は step の玉どうしのぶつかり方と同じ
  const d = Math.hypot(o.x - g.x, o.y - g.y) || 1, nx = (o.x - g.x) / d, ny = (o.y - g.y) / d, sp = (g.vx * nx + g.vy * ny) * .97;
  if (sp < 60) return null;
  const q = { x: o.x, y: o.y, vx: nx * sp, vy: ny * sp, form: o.form, wt: 0 };
  let form = o.form, n = 0, left = 130 + 60 * gu('aim'), acc = 0, goal = null;
  for (let i = 0; i < 1200 && left > 0 && !goal; i++) {
    const bx = q.x, by = q.y;
    t += H;
    for (const s of mvS) moveSeg(s, t);
    for (const e of mvD) e.x = e.cx + Math.sin(t * e.sp) * e.mx;
    phys(q, H, (k, s, x, y, v) => {
      if (v < 18) return;
      if (k === 'd') { if (o.w.dot) { form ^= 2; q.form = form; } return; }
      if (s && k === 'c') { s.dead = true; broke.push(s); }
      if (isMir(k)) { n++; if (!o.w.pal) { form ^= 1; q.form = form; } }
    });
    if (!q.vx && !q.vy) break;
    const e = Math.hypot(q.x - bx, q.y - by); if (e < 12) { acc += e; left -= e; }
    if (acc > 10) { acc = 0; circ(q.x, q.y, 2.2, form & 1 ? '#cbb6ff' : '#ffe39a'); }
    if (G.ms.some(m => m !== o && m !== own && !m.dead && Math.hypot(m.x - q.x, m.y - q.y) < R * 2 - .5)) break;
    goal = reach(q, o.w, form, H);
  }
  return { o, q, form, n, goal };
}
function drawRings() { // 打てる玉のまわりの輪。緑 = もう注文どおりの姿。名札の文字にかからないよう、名札より先に描く
  if (G.phase !== 'aim') return;
  for (const m of G.ms) if (!m.dead && !(aim && aim.m === m)) { const ok = readyM(m), al = .4 + .25 * Math.sin(T * 4); c.strokeStyle = ok ? `rgba(143,240,192,${al + .3})` : `rgba(255,255,255,${al})`; c.lineWidth = ok ? 3.5 : 2; circ(m.x, m.y, R + 4 + Math.sin(T * 4) * 1.5); c.stroke(); }
  for (const m of G.ms) if (!m.dead && m.hi > T && !aim && !kb) { // 「この玉だよ」の矢印: 別の玉を入れてしまった時と、客をつついた時に、その客の注文になる玉を指す
    const d = tagUp(m) ? -1 : 1, l = R + 11 + (calm ? 0 : Math.abs(Math.sin(T * 5)) * 7), far = m.y - d * (R + 34); // d: 名札と反対の側から指す / l: 玉のまん中から、矢印の先まで
    const free = s => m.x + s * (R + 36) > B && m.x + s * (R + 36) < W - B && !G.ms.some(o => o !== m && !o.dead && (o.x - m.x) * s > 0 && (o.x - m.x) * s < 74 && Math.abs(o.y - m.y) < 46);
    const sd = far > B && far < FH - B ? 0 : free(1) ? 1 : free(-1) ? -1 : 0; // わくの木や鏡に重なる高さの玉は、横(空いている側)から指す
    const ux = sd, uy = sd ? 0 : -d, x = m.x + ux * l, y = m.y + uy * l;
    c.save(); c.globalAlpha = clamp((m.hi - T) * 3, 0, 1); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + ux * 14 - uy * 10, y + uy * 14 + ux * 10); c.lineTo(x + ux * 14 + uy * 10, y + uy * 14 - ux * 10); c.closePath();
    c.lineWidth = 5; c.strokeStyle = 'rgba(20,12,6,.85)'; c.stroke(); c.fillStyle = '#fff'; c.fill();
    c.lineWidth = 3; c.strokeStyle = '#fff'; circ(m.x, m.y, R + 8); c.stroke(); c.restore();
  }
}
/* 点線が口まで届いた時の文(「注文どおり!」「得点×4」など)。いつもは客のすぐ下。
   そこに、ほかの客・注文の札・玉・案内帯がある時は、客の横へ出す(縦に2人ならぶ卓で、下の客の札に重ならないように) ls: [文, 大きさ, 色] */
function tell(q, ls) {
  const hw = Math.max(...ls.map(l => wide(l[0], l[1], GOT, 800))) / 2 + 3, n = ls.length, box = [];
  for (const o of G.holes) {
    if (o !== q && o.box) box.push(o.box);
    if (o.done && o.ate) box.push(plateBox(o));
    box.push(o === q ? [o.x - 38, o.y - 38, o.x + 38, o.y + 38] : [o.x - 33, o.y - 40, o.x + 33, o.y + 34]);
  }
  for (const m of G.ms) if (!m.dead) box.push(tagUp(m) ? [m.x - 22, m.y - 48, m.x + 22, m.y + 18] : [m.x - 22, m.y - 18, m.x + 22, m.y + 44]);
  if (G.bd && G.by !== undefined && !scold()) { const a = Math.min(330, wide(G.bd[0], 15, GOT, 800) + 24) / 2; box.push([180 - a, G.by, 180 + a, G.by + 28]); }
  const pts = []; // 動かない板(第1夜の3卓目では、口のすぐ下に板がある)
  for (const s of G.segs) if (!s.dead && !s.rot && !s.mx) for (let i = 0; i <= 6; i++) pts.push([lerp(s.x1, s.x2, i / 6), lerp(s.y1, s.y2, i / 6)]);
  const sd = q.x > 180 ? -1 : 1, mid = q.y - (n - 1) * 9.5;
  let at = null, bc = Infinity;
  for (const [cx, y] of [[q.x, q.y + 62], [q.x + sd * (42 + hw), mid], [q.x - sd * (42 + hw), mid], [q.x + sd * 50, q.y + 62], [q.x - sd * 50, q.y + 62]]) {
    const x = clamp(cx, B + hw, W - B - hw), y0 = y - 8, y1 = y + (n - 1) * 19 + 8;
    let k = y1 > FH - 6 ? 900 : 0;
    for (const r of box) k += Math.max(0, Math.min(x + hw, r[2]) - Math.max(x - hw, r[0])) * Math.max(0, Math.min(y1, r[3]) - Math.max(y0, r[1]));
    for (const p of pts) if (Math.abs(p[0] - x) < hw && p[1] > y0 - 5 && p[1] < y1 + 5) k += 60;
    if (k < bc - 40) { bc = k; at = [x, y]; if (k < 40) break; } // 少しかするだけなら、いつもの場所のまま(文が飛びまわらないように)
  }
  ls.forEach((l, i) => otxt(l[0], at[0], at[1] + i * 19, l[1], l[2]));
}
function drawAim() {
  if (G.phase !== 'aim') return;
  G.pred = 0; G.predN = '';
  drawOne(); // 緑の輪に「×2」が隠れないよう、輪のあとに描く
  const a = aimVec();
  if (!a) { if (aim) aim.full = false; if (aim && aim.far) otxt('離すと、やめる', clamp(aim.m.x, 70, W - 70), Math.max(20, aim.m.y - (tagUp(aim.m) ? 64 : 40)), 14, '#e8dfc8'); return; }
  const b = G.boss && !G.boss.dead ? G.boss : null, helpful = G.mode !== 'ichi' && (G.fail >= 2 || (G.fail && G.nog === G.key)); /* nog: 点検で、届け方が見つからない注文が残っていた卓。1回しくじっただけで助ける */ // しくじりが続いた卓では、点線を1反射ぶん長くする
  const g = { x: a.m.x, y: a.m.y, vx: a.vx, vy: a.vy, form: a.m.form, wt: 0 }, max = 1 + gu('aim') + (helpful ? 1 : 0), ext = teach() ? [340, 300, 480][G.ti] : b ? ((G.mode === 'night' && !G.night) || G.fail || b.max < b.d.hp ? 320 : 240) /* ボス: 横の鏡のまん中あたりからボスのふちまでは約155〜225。それより短いと「命中!」が出る前に点線が切れる。打数を使い切ったあとと、「つづける」で来た時は、もっと長く */ : G.mode === 'ichi' ? 95 : !still() ? 210 : G.mode === 'night' && !G.night ? 200 : 130; // ext: 最後の反射のあと、点線をのばす長さ。動く鏡や湯気の卓は、鏡から口まで(約130〜190)届く長さにする(コツの文の「緑になったら離そう」が、強化なしでも本当になるように)。一撃の間は、メダルの難しさを変えないよう短いまま
  let bn = 0, mc = G.boost || 0, goal = null, form = a.m.form, acc = 0, left = Infinity, stop = false, t = G.t, ph = b ? b.ph : 0, bp = null, orb = false, weak = false, push = null;
  const marks = [], ghost = [], mvS = G.segs.filter(s => !s.dead && (s.rot || s.mx)), mvD = G.dots.filter(d => d.mx), broke = [];
  for (let i = 0; i < 2600 && !stop; i++) {
    const bx = g.x, by = g.y;
    // 動く鏡・湯気・ボスは「玉が着くころの位置」で計算する。点線どおりに飛ぶように
    t += H;
    for (const s of mvS) moveSeg(s, t);
    for (const d of mvD) d.x = d.cx + Math.sin(t * d.sp) * d.mx;
    phys(g, H, (k, s, x, y, sp) => {
      if (sp < 18) return;
      if (k === 'd') { if (a.m.w.dot) { form ^= 2; g.form = form; if (bn <= max) marks.push([x, y, form]); } return; }
      if (s && (k === 'c' || k === 'n')) { s.dead = true; broke.push(s); }
      if (s && (s.rot || s.mx) && bn < max) ghost.push([s.x1, s.y1, s.x2, s.y2]);
      bn++; if (isMir(k)) { mc++; if (!a.m.w.pal) { form ^= 1; g.form = form; } if (bn <= max) marks.push([x, y, form]); }
      if (bn > max) stop = true; else if (bn === max) left = ext;
    });
    if (!g.vx && !g.vy) break;
    const d = Math.hypot(g.x - bx, g.y - by); if (d < 12) { acc += d; left -= d; }
    if (left < 0) break;
    if (acc > 11) { acc = 0; circ(g.x, g.y, 2.6, form & 1 ? '#cbb6ff' : '#ffe39a'); }
    const hit = G.ms.find(m => m !== a.m && !m.dead && Math.hypot(m.x - g.x, m.y - g.y) < R * 2 - .01 && (m.x - g.x) * g.vx + (m.y - g.y) * g.vy > 0); // くっついた玉から離れる向きなら、当たりには数えない
    if (hit) { if (!b && !teach()) push = pushLine(hit, g, a.m, t, mvS, mvD, broke); break; }
    goal = reach(g, a.m.w, form, H);
    if (goal) break;
    if (b) {
      ph += H * bossSp(b, t); const q = bossAt(b, ph, t);
      const bd = Math.hypot(q[0] - g.x, q[1] - g.y), to = (q[0] - g.x) * g.vx + (q[1] - g.y) * g.vy; // to: ボスへ向かっているか。ボスにくっついた玉を外へ打つ時は、本番(bounceOff)と同じで、当たりには数えない
      if (bd < R + b.r && to > 0) { bp = q; weak = to / (bd || 1) < 30; break; } // weak: かするだけ・のろのろで、ダメージにならない(bossTouch と同じ基準)
      for (let j = 0; j < b.orb; j++) { const e = t * 1.3 + j * TAU / b.orb, l = orbR(b, t), ex = q[0] + Math.cos(e) * l - g.x, ey = q[1] + Math.sin(e) * l - g.y; if (Math.hypot(ex, ey) < R + 14 && ex * g.vx + ey * g.vy > 0) orb = true; }
      if (orb) break;
    }
  }
  for (const s of mvS) moveSeg(s, G.t);
  for (const d of mvD) d.x = d.cx + Math.sin(G.t * d.sp) * d.mx;
  for (const s of broke) s.dead = false;
  c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(214,244,255,.38)';
  for (const q of ghost) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.stroke(); } // 当たる瞬間の鏡の影
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; circ(g.x, g.y, R); c.stroke();
  if (bp || orb) { // ボスに届く道なら、何反射ぶん効くかを先に教える
    const wrong = b.d.act === 'need' && (form & 1) !== b.need, d = mc * (b.d.act === 'steam' && form & 2 ? 2 : 1) + pk('fist'), ok = bp && mc > 0 && !wrong && !weak;
    if (ok) b.pv = d;
    if (bp) { c.strokeStyle = ok ? '#8ff0c0' : '#ff8a70'; c.lineWidth = 3; c.setLineDash([7, 7]); circ(bp[0], bp[1], b.r + 5); c.stroke(); c.setLineDash([]); }
    otxt(orb ? 'はじかれる!' : ok ? `命中! ${d}ダメージ` : wrong ? '姿がちがう' : mc > 0 ? '勢いがたりない' : '鏡に当ててから!', clamp(g.x, 80, W - 80), clamp(Math.max(g.y + 34, bp ? bp[1] + underB(b) : 0) /* 横や上から当てる時も、ボスの顔・「さかさだけ」の札・浴衣のすそ・足・鏡の柄に重ねず、その下に出す */, 24, FH - 60), 16, ok ? '#8ff0c0' : '#ffb09c');
  }
  if (goal) { // 予測が口まで届いたら、合っているかを先に教える
    const ok = goal.w === a.m.w && goal.form === form && mc >= (G.need || 0);
    c.strokeStyle = ok ? '#8ff0c0' : '#ff8a70'; c.lineWidth = 4; circ(goal.x, goal.y, 37 + Math.sin(T * 10) * 2); c.stroke(); dressTop(goal);
    const ls = [[ok ? '注文どおり!' : goal.w === a.m.w && goal.form === form ? '反射がたりない' : `「${a.m.w.f[form].n}」だと、ちがう`, 15, ok ? '#8ff0c0' : '#ffb09c']];
    G.pred = ok ? 1 : -1; G.predN = a.m.w.f[form].n; G.predQ = goal;
    if (ok && G.mode !== 'ichi' && !(teach() && !G.ti)) { // 1打で決める・反射させる、のうまみを打つ前に見せる
      const one = !a.m.strokes, x = mulOf(a.m, mc, one) * (G.ev === 'gold' ? 2 : 1), chip = (goal.tip && mc >= goal.tip) || (goal.one && one);
      ls.push([`得点×${x}${chip ? ' +チップ' : ''}`, x > 3 ? 17 : 13, x > 1 ? '#ffd35a' : '#e8dfc8']);
      if (!mc && !teach() && (save.lab.far || 0) < 6 && (G.b.includes('m') || G.segs.some(s => !s.dead && s.k !== 'w'))) { G.farS = true; ls.push([`鏡を2回はさめば 得点×${mulOf(a.m, 2, one) * (G.ev === 'gold' ? 2 : 1)}`, 13, '#cbb6ff']); } // 直行と遠まわりの差を、打つ前に見せる。6打ぶん見せたら、もう覚えたとみて出さない(後半で読む文字を減らす)
    }
    if (ok || !G.bd || scold()) tell(goal, ls); // ちがう客に届く時、案内帯が出ていれば、理由は帯だけが言う(同じことを2か所に書かず、点線にも文字を重ねない)。客の赤い輪は、いつも出る
  }
  if (push) { // 玉突き: 押された玉の行き先。口まで届くなら、合っているかも先に教える
    const { o, q: e, form: pf, n, goal: pq } = push, v = Math.hypot(e.vx, e.vy);
    if (pq) {
      const ok = pq.w === o.w && pq.form === pf;
      c.strokeStyle = ok ? '#8ff0c0' : '#ff8a70'; c.lineWidth = 4; circ(pq.x, pq.y, 37 + Math.sin(T * 10) * 2); c.stroke(); dressTop(pq);
      tell(pq, [[ok ? `玉突き! 得点×${mulOf(o, n, false) * 3 * (G.ev === 'gold' ? 2 : 1)}` : `押した「${o.w.f[pf].n}」だと、ちがう`, ok ? 17 : 15, ok ? '#ffd35a' : '#ffb09c']]);
      if (ok) { G.pred = 1; G.predN = o.w.f[pf].n; G.predQ = pq; }
    } else if (v > 0) { // 矢じり
      c.save(); c.translate(e.x, e.y); c.rotate(Math.atan2(e.vy, e.vx)); c.fillStyle = pf & 1 ? '#cbb6ff' : '#ffe39a'; c.beginPath(); c.moveTo(9, 0); c.lineTo(-3, -6); c.lineTo(-3, 6); c.fill(); c.restore();
    }
  }
  if (G.hint && a.p > .97) { const d = Math.atan2(a.vy, a.vx) - G.pz.a; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < G.pz.tol) { c.strokeStyle = '#8ff0c0'; c.lineWidth = 5; circ(a.m.x, a.m.y, R + 9); c.stroke(); otxt('いまだ、離せ!', clamp(a.m.x, 70, W - 70), a.m.y - 38, 17, '#8ff0c0'); if (aim) aim.good = { x: aim.x, y: aim.y, t: T }; } }
  for (const [x, y, f] of marks) { const w = a.m.w.f[f]; otxt(w.n, clamp(x, 48, W - 48), clamp(y, 24, FH - 24), 14, f & 1 ? '#d9c9ff' : '#ffe9b0'); }
  if (aim) { // 引く手ごたえの音と、注文どおりの道に入った合図
    const n = Math.floor(a.p * 8); if (aim.n !== undefined && n !== aim.n) Snd.pull(a.p); aim.n = n;
    if (G.pred > 0 && !aim.ok && T - (G.lockT || -9) > .4) { Snd.lock(); G.lockT = T; } aim.ok = G.pred > 0; if (aim.ok) aim.good = { x: aim.x, y: aim.y, t: T };
  }
  // 引き具合
  const q = Math.hypot(a.vx, a.vy) || 1, bx = -a.vx / q, by = -a.vy / q, tg = a.m.tg, full = a.p > .995;
  let l0 = 22; // 棒の始まり。名札の側へ引いた時は、名札の外から始める(ねらっている玉の名前を、棒で隠さない)
  if (tg) for (let d = 22; d < 110; d += 2) if (Math.abs(bx * d - tg[0]) < tg[2] - 2 && Math.abs(by * d - tg[1]) < tg[3] - 2) l0 = d + 2;
  const l = lerp(l0 + 4, Math.max(84, l0 + 28), a.p), fd = l0 > 22 ? 72 : 55; // fd: 「全力」を出す所(名札にかからない距離)
  if (aim) aim.full = full;
  if (full) { const ux = a.vx / q, uy = a.vy / q, sd = a.m.x > 180 ? -1 : 1, k = Math.abs(uy) > .5 ? sd * Math.sign(uy) : Math.sign(ux) || 1; otxt('全力', clamp(a.m.x - ux * fd - uy * -k * 28, 24, W - 24), clamp(a.m.y - uy * fd + ux * -k * 28, 14, FH - 14), 14, '#ff9d7a'); } // これ以上引いても強くならない合図(指とは反対の、棒の横に出す)
  c.strokeStyle = `hsl(${lerp(60, 5, a.p)},95%,62%)`; c.lineWidth = full && !calm ? 8.5 + Math.sin(T * 30) * 1.5 : 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.m.x + bx * l0, a.m.y + by * l0); c.lineTo(a.m.x + bx * l, a.m.y + by * l); c.stroke();
}
function drawTrail() { // 一撃の間: さっきの軌道と、ヒントの道
  if (G.old && G.phase === 'aim' && !G.old.m.dead && !helpOn()) { // ふつうの卓: 吐かれた時の道(お手本の線が出る卓では、線を1本にするため出さない)
    let l = G.old.tr[0]; c.globalAlpha = .36;
    for (const p of G.old.tr) if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 11) { circ(p[0], p[1], 2.2, p[2] & 1 ? '#cbb6ff' : '#ffe39a'); l = p; }
    c.globalAlpha = 1;
  }
  if (G.mode !== 'ichi' || !G.pz) return;
  c.globalAlpha = G.phase === 'aim' ? .38 : .5;
  G.trail.forEach((p, i) => { if (i % 2) circ(p[0], p[1], 2, p[2] & 1 ? '#cbb6ff' : '#ffe39a'); });
  c.globalAlpha = 1;
  if (!G.hint || G.phase !== 'aim') return;
  const pz = G.pz;
  if (!pz.path) { pz.path = []; simOne(pz.g, pz.a, pz.path); }
  c.strokeStyle = '#8ff0c0'; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -T * 40; c.beginPath();
  c.moveTo(pz.g.px, pz.g.py); for (const p of pz.path) c.lineTo(p[0], p[1]); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
}
function heart(x, y, s, on) {
  c.fillStyle = on ? '#ff6b5e' : 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(x, y + s * .85); c.bezierCurveTo(x - s * 1.5, y - s * .2, x - s * .6, y - s * 1.1, x, y - s * .3); c.bezierCurveTo(x + s * .6, y - s * 1.1, x + s * 1.5, y - s * .2, x, y + s * .85); c.fill();
  if (on) circ(x - s * .42, y - s * .28, s * .17, 'rgba(255,255,255,.8)');
}
function drawHud() {
  const ichi = G.mode === 'ichi', tr = ichi && G.pz ? G.pz.tries : 0;
  if (ichi) {
    const can = tr >= 3 && !G.hint;
    c.fillStyle = can ? '#8ff0c0' : 'rgba(255,255,255,.12)'; rr(8, 7, 122, 29, 6); c.fill();
    txt(G.hint ? 'ヒント表示中' : can ? 'ヒントを見る' : `ヒントまで ${Math.max(0, 3 - tr)}回`, 69, 22, 13, can ? '#10231f' : '#cdbf9c');
  } else {
    const beat = G.hearts === 1 && !calm && G.phase !== 'done' ? Math.max(0, Math.sin(T * 6)) ** 3 * 2 : 0; // 最後の1コは、どきどきする
    for (let i = 0; i < G.maxH; i++) heart(18 + i * 21, 21, 9 + (i ? 0 : beat), i < G.hearts);
    if (G.hs !== undefined && G.hearts < G.hs && !calm) G.hb = { i: G.hearts, t: 0 }; // hs: 前のコマのハートの数 / hb: 割れて落ちるハート
    G.hs = G.hearts;
    if (G.hb) {
      const k = G.hb.t += fdt * 1.2;
      if (k >= 1) G.hb = null;
      else for (const s of [-1, 1]) { // 左右の半分に割れて、別々に落ちる
        c.save(); c.globalAlpha = 1 - k * k; c.translate(18 + G.hb.i * 21 + s * k * 9, 21 - Math.sin(k * Math.PI) * 5 + k * k * 24); c.rotate(s * k * .9);
        c.beginPath(); c.rect(s < 0 ? -20 : 0, -20, 20, 40); c.clip(); heart(0, 0, 9 + 4 * (1 - k), true); c.restore();
      }
    }
  }
  if (G.ss === undefined || calm || Math.abs(G.score - G.ss) < 1) G.ss = G.score; else G.ss += (G.score - G.ss) * clamp(fdt * 9, 0, 1); // 得点は、するするっと増える
  const gain = clamp((G.score - G.ss) / 300, 0, 1);
  txt(ichi ? `${save.g.toLocaleString()}G` : Math.ceil(G.ss).toLocaleString() /* 切り上げ: 増えきる直前に「399」のような半端な数で止まって見えない */, 274, 22, ichi ? 18 : 24 + gain * 5, gain > .05 ? '#fff' : '#ffe6a6', 'right', GOT, 800);
  if (G.goal) {
    const p = clamp(G.ss / G.goal, 0, 1), ok = p >= 1;
    c.fillStyle = 'rgba(255,255,255,.16)'; rr(190, 37, 84, 4, 2); c.fill();
    if (p > .05) { c.fillStyle = ok ? '#ffd35a' : '#8ff0c0'; rr(190, 37, 84 * p, 4, 2); c.fill(); }
    txt(G.mode === 'night' ? '★' : '最高', 185, 39, 12, ok ? '#ffd35a' : '#cdbf9c', 'right');
  }
  // 音・休けい
  c.strokeStyle = c.fillStyle = '#f3e6c8'; c.lineWidth = 2.5; c.lineCap = 'round';
  c.fillRect(293, 14, 4.5, 15); c.fillRect(301, 14, 4.5, 15);
  c.beginPath(); c.moveTo(327, 18); c.lineTo(331, 18); c.lineTo(337, 13); c.lineTo(337, 30); c.lineTo(331, 25); c.lineTo(327, 25); c.closePath(); c.fill();
  c.beginPath(); if (Snd.on) c.arc(338, 21.5, 7, -.9, .9); else { c.moveTo(342, 18); c.lineTo(349, 25); c.moveTo(349, 18); c.lineTo(342, 25); } c.stroke();
  if (ichi) {
    txt(G.night >= DAY ? '一撃の間 今日の一問' : `一撃の間 第${G.night + 1}問`, 10, 54, 13, '#cdbf9c', 'left');
    if (G.pz && G.phase !== 'clear') txt(`${G.phase === 'roll' ? tr : tr + 1}打目`, 350, 54, 18, '#fff', 'right', GOT, 800);
    return;
  }
  const ngt = G.mode === 'night', nl = ngt ? NIGHTS[G.night].t.length : 0, name = ngt ? `第${G.night + 1}夜 ${NIGHTS[G.night].name}` : '', px = ngt ? 10 + wide(name, 13) + 13 : 0, pip = ngt && px + nl * 13 < 214; // pip: 夜の進みぐあいを点で見せる幅があるか
  txt(pip ? name : ngt ? `${name} ${Math.min(G.ti + 1, nl + 1)}/${nl + 1}` : `無限営業 ${G.k + 1}卓目`, 10, 54, 13, '#cdbf9c', 'left');
  if (pip) for (let i = 0; i <= nl; i++) { // 金=終わった卓、白くふくらむ=いまの卓、最後の赤い角つき=ボス
    const x = px + i * 13 + (i === nl ? 2 : 0), now = i === G.ti, done = i < G.ti || (now && G.phase === 'clear'), boss = i === nl, r = (boss ? 5 : 3.5) + (now && !done ? .8 + (calm ? 0 : Math.sin(T * 4) * .6) : 0);
    const col = done ? '#ffd35a' : now ? (boss ? '#ff7a5a' : '#fff') : boss ? '#a8483a' : 'rgba(255,255,255,.28)';
    if (boss) { c.fillStyle = col; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * r, 54); c.lineTo(x + s * (r + .5), 54 - r - 3.5); c.lineTo(x + s, 54 - r + 1); } c.fill(); }
    circ(x, 54, r, col);
  }
  if (G.mode === 'endless') { // もらったお札
    const ps = PERKS.filter(p => pk(p[0]) && p[0] !== 'heal'), gap = Math.min(17, 84 / Math.max(ps.length, 1));
    ps.forEach((p, i) => { circ(134 + i * gap, 53, 8, ['#d9a94a', '#ff9d7a', '#cbb6ff'][Math.min(pk(p[0]), 3) - 1]); txt(p[1], 134 + i * gap, 53.5, 10, '#2b1b10', 'center', MIN, 800); });
  }
  txt('のこり', 262, 55, 13, '#cdbf9c', 'right'); txt(String(Math.max(0, G.st)), 283, 53, G.st === 1 && G.phase === 'aim' && !calm ? 27 + Math.sin(T * 7) * 3 : 25,G.st <= 1 ? '#ff8a70' : '#fff', 'center', GOT, 800); txt('打', 305, 55, 13, '#cdbf9c');
  const c1 = G.cs || 0; // cs: 前のコマの連続数。増えたらはね、途切れたら灰色になって落ちる
  if (!calm && G.combo > c1) G.cp = 1; else if (!calm && c1 > 1 && !G.combo) G.cb = { n: c1, t: 0 };
  G.cs = G.combo; G.cp = Math.max(0, (G.cp || 0) - fdt * 3);
  if (G.combo > 1) { G.cb = null; otxt(`${G.combo}連`, 335, 54, 16 + 6 * G.cp, G.cp > .5 ? '#fff' : '#ffd35a'); }
  else if (G.cb) { const k = G.cb.t += fdt * 1.3; if (k >= 1) G.cb = null; else { c.save(); c.globalAlpha = 1 - k * k; c.translate(335, 54 + k * k * 18); c.rotate(k * .6); otxt(`${c1 > 1 ? c1 : G.cb.n}連`, 0, 0, 16, '#a9b5ae'); c.restore(); } }
}
const helpTap = () => G.phase === 'aim' && !aim && !kb && !G.demo && !teach(); // 説明欄をタップして、しかけの一覧を開ける時か(最初の3卓では、案内帯にまかせる)
function drawMsg() {
  const y = FY + FH + 5, p = clamp((G.mt || 0) / .15, 0, 1);
  const ki = kiOn(), ng = !!G.why && !G.why.q.done && (G.msg === G.why.m || G.msg[0] === G.why.t[0]); // ng: まちがえた理由を出している間は、紙を赤みのある色に、左の帯を赤くする(ふだんの説明と、見た目でも区別できる)
  c.fillStyle = ng ? '#fbdcca' : '#f3e6c8'; rr(4, y, W - (ki ? 78 : 8), 68, 7); c.fill(); c.fillStyle = ng ? '#c8452f' : '#d9a94a'; c.fillRect(4, y + 8, ng ? 6 : 4, 52);
  if (ki) { // 天地返しのボタン
    const k = clamp(G.ki / kiMax(), 0, 1), on = k >= 1, x = 323, cy = y + 34, z = on && G.phase === 'aim' ? 1 + Math.sin(T * 6) * .05 : 1;
    c.save(); c.translate(x, cy); c.scale(z, z);
    if (on) circ(0, 0, 34, 'rgba(255,211,90,.35)');
    circ(0, 0, 30, on ? '#ffd35a' : '#23403a');
    c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = '#3d5f56'; circ(0, 0, 28); c.stroke();
    if (k > 0) { c.strokeStyle = on ? '#fff' : '#d9a94a'; c.beginPath(); c.arc(0, 0, 28, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); }
    txt('天地', 0, -7, 15, on ? '#2b1b10' : '#9db5aa', 'center', MIN, 800); c.rotate(Math.PI); txt('返し', 0, -9, 15, on ? '#6a3fb8' : '#8a9fb0', 'center', MIN, 800);
    c.restore();
  }
  let a = wrap(G.msg[0], ki ? 17 : 21), b = wrap(G.msg[1], ki ? 18 : 24), za = 15, zb = 13.5; // 言葉の笑いどころは2行目に出るので、3行に収まるなら大きめの字で
  if (a.length + b.length > 3) { b = wrap(G.msg[1], ki ? 20 : 26); zb = 12.5; }
  if (a.length + b.length > 3) { za = 13; zb = 11.5; a = wrap(G.msg[0], ki ? 19 : 25); b = wrap(G.msg[1], ki ? 22 : 28); } // 長い文は、つぶさず少し小さく
  const n = a.length + b.length, gap = Math.min(20, 60 / Math.max(n, 1));
  let q = y + 35 - (n - 1) * gap / 2;
  c.globalAlpha = .6 + .4 * p; // 切りかわった直後から読める濃さにする(次の操作を教える文なので)
  for (const l of a) { txt(l, 18, q, za, '#2b1b10', 'left', GOT, 800); q += gap; }
  for (const l of b) { txt(l, 18, q, zb, '#5e4630', 'left', GOT, 600); q += gap; }
  c.globalAlpha = 1;
  if (helpTap() && (n < 3 || 18 + wide(b[b.length - 1] || a[a.length - 1], zb, GOT, 600) < W - (ki ? 74 : 4) - 28)) { // 右下の「?」: 説明欄をタップすると、この卓のしかけの一覧(ひとやすみ)が開く。3行目の文字にかかる時は出さない
    const x = W - (ki ? 74 : 4) - 14, hy = y + 57.5;
    circ(x, hy, 8, '#a87b2c'); txt('?', x, hy + .5, 12, '#fff8e2', 'center', GOT, 800);
  }
  if (G.mn && !(teach() && !G.ti)) { // はじめて見た言葉: 説明欄の右上に、はんこのように押す
    const e = calm ? 1 : 1 + .6 * (1 - p);
    c.save(); c.translate(Math.min((ki ? W - 78 : W - 8) - 46, W - 4 - 44 * e), y + 1); c.scale(e, e); // 大きく出る瞬間も、画面の右へはみ出さない
    c.fillStyle = '#1f7a58'; rr(-44, -10, 88, 20, 10); c.fill(); txt('図鑑に登録!', 0, .5, 12.5, '#fff', 'center', GOT, 800); c.restore();
  }
}
function spot(q) { // 口の場所の呼び方。もう1人しか残っていなければ、ただの「口」
  if (G.holes.filter(o => !o.done).length < 2) return '口';
  const xs = G.holes.map(o => o.x), a = Math.min(...xs), b = Math.max(...xs);
  const ys = G.holes.map(o => o.y), top = Math.min(...ys);
  if (b - a < 40 || (G.holes.length === 2 && Math.max(...ys) - top > b - a)) return q.y <= top ? '上の口' : '下の口'; // 横より縦に離れている2人は、上下で呼ぶ(まん中にいる客を「右の口」と呼ばない)
  return q.x - a < 20 ? '左の口' : b - q.x < 20 ? '右の口' : 'まん中の口';
}
function focusM() { // いま話題にしている玉。案内帯の文と、口のまわりの輪が、いつも同じ玉を指すように
  if (G.phase === 'roll') { // 注文どおりの玉・打った玉・速い玉の順に選ぶ。いまの玉を少しひいきして、文がちらつかないようにする
    const spd = o => Math.hypot(o.vx, o.vy), go = G.ms.filter(o => !o.dead && !o.cap && spd(o) > 0);
    const pt = o => (readyM(o) ? 800 : 0) + (o === G.lastM ? 300 : 0) + (o === G.fm ? 250 : 0) + Math.min(spd(o), 500);
    return (G.fm = go.sort((x, y) => pt(y) - pt(x))[0]);
  }
  const r = G.guide && G.guide.res, h = aim ? aim.m : kb ? kb.m : r ? r.m : G.askM && wanted(G.askM) ? G.askM : null;
  return h && !h.dead ? h : G.ms.find(o => !o.dead && G.holes.some(q => !q.done && q.w === o.w));
}
function bothGo() { // 最初の3卓: 待っている客が2人以上いて、全員ぶんの玉が、もう注文どおりの時だけ [玉, 客] の一覧(左の客から順)。ねらっている間は、その玉の話だけにする
  if (!teach() || aim || kb) return null;
  const l = G.holes.filter(q => !q.done && !q.busy).sort((a, b) => a.x - b.x).map(q => [G.ms.find(m => !m.dead && !m.cap && match(m, q)), q]);
  return l.length > 1 && l.every(a => a[0]) ? l : null;
}
const bothSay = l => l.map(([m, q]) => `${m.w.f[m.form].n}は${spot(q).replace(/の口$/, '')}へ`).join('、'); // 「カメは左へ、クニは右へ」
const spat = q => q.mood === 'bad' && q.mt < .5; // 吐いた直後の0.5秒。口の下でふくらむ品の絵(spit の puff)に、緑の輪・矢印・お手本の線を重ねない
function drawCue() { // 口が2つ以上ある卓: 注文どおりの玉の行き先を緑の輪と矢印で光らせる(金の点線の輪は、まだ姿がちがう時)
  if (G.demo || G.holes.length < 2 || (G.phase !== 'aim' && G.phase !== 'roll')) return;
  const tc = teach(), two = bothGo(), f = tc || G.phase === 'roll' || aim || kb ? focusM() : null, ms = two ? two.map(a => a[0]) : f ? [f] : G.phase === 'aim' ? G.ms.filter(m => !m.dead && readyM(m)) : [];
  const go = G.phase === 'roll' && !two ? G.ms.filter(m => !m.dead && !m.cap && (m.vx || m.vy)) : ms; // 転がっている玉は、押された玉もふくめて全部見る
  for (const q of G.holes) {
    if (q.done || q.busy || spat(q)) continue;
    const ok = go.some(m => match(m, q));
    if (!ok && !(tc && ms.some(m => m.w === q.w))) continue;
    if (ok && G.phase === 'aim' && G.pred > 0) continue; // 点線が届いている時は、そちらの輪にまかせる
    c.save(); c.translate(q.x, q.y); c.strokeStyle = ok ? '#8ff0c0' : '#ffd35a'; c.lineCap = c.lineJoin = 'round';
    c.lineWidth = ok ? 4 : 2.5; if (!ok) { c.setLineDash([6, 9]); c.lineDashOffset = -T * 16; }
    circ(0, 0, 38 + (ok ? Math.sin(T * 7) * 1.5 : 0)); c.stroke(); c.setLineDash([]);
    if (ok && !tc) for (const s of [-1, 1]) { const x = s * (50 + Math.sin(T * 7) * 3); c.beginPath(); c.moveTo(x + s * 6, -8); c.lineTo(x - s * 2, 0); c.lineTo(x + s * 6, 8); c.stroke(); } // 最初の3卓では、案内帯が行き先を言葉で伝えるので、輪だけにする(同時に見る印を減らす)
    c.restore();
    dressTop(q);
  }
}
function dressTop(q) { // はちまき・リボン・ぼうしなどを、輪より手前に描き直す(輪に切られて、白い羽や破片のように見えるため)
  if (!q.dm || q.mood !== 'wait' || q.c === 4 || q.c === 6) return; // ネクタイとひげは顔の下にあるので描き直さない(「1打でチップ」の札を隠すため)
  c.save(); c.setTransform(q.dm[0]); dress(q.c, q.dm[1]); c.restore();
}
function drawGuide() { // 状況で変わる案内(最初の3卓・最初のボス・しくじりが続いた時)
  if (G.phase === 'roll' && teach()) { // 転がっている間も、いまの姿と注文を見くらべられるように
    const m = focusM(), q = m && G.holes.find(o => !o.done && o.w === m.w);
    if (!q) return;
    const n = m.w.f[m.form].n, want = q.w.f[q.form].n, two = bothGo();
    if (two) band(`${bothSay(two)}!`, '#8ff0c0', true); // 玉が2つとも注文どおり。片方の話だけをすると、もう片方をいつ打てばよいか分からない
    else if (m.form === q.form && m !== G.lastM) band(`ぶつかった「${n}」も、${spot(q)}へ入ればOK!`, '#8ff0c0', true); // 別の玉に押された玉。「玉突き」という名前と倍率は、届いたあとに伝える(deliver)
    else if (m.form === q.form) band(m.cnt && !m.w.pal ? `「${n}」に${m.form & 1 ? 'なった' : 'もどった'}! ${spot(q)}へ入れよう` : `「${n}」のまま、${spot(q)}へ!`, '#8ff0c0', true); // 回文は何回当たっても「のまま」
    else band(m.cnt ? `「${n}」に${m.form & 1 ? 'なってしまった' : 'もどった'}。もう1回、鏡へ` : `いまは「${n}」。鏡に当たると「${want}」`, '#ffe6a6', true); // はじめから注文どおりの玉が鏡に当たった時は、「もどった」ではない
    return;
  }
  if (G.phase !== 'aim') return;
  const tc = teach(), first = G.mode === 'night' && !G.night && G.boss && !G.boss.dead;
  if (!tc && !first && !helpOn()) return;
  const r = G.guide && G.guide.res, v = aimVec();
  let s = '', col = '#ffe6a6';
  if (first) {
    s = '左か右の鏡に当ててから、ボスへ!'; // 「反射した回数 = ダメージ」は、説明欄に出ている(BOSSES の tip)
    if (!v && (G.boss.hp === G.boss.max || G.fail)) drawChev([], null, true); // はじめて当てるまでと、打数を使い切ったあとは、1〜3卓目と同じ見せ方で、当てる鏡を指す
  } else {
    const m = focusM(), q = m && G.holes.find(o => !o.done && o.w === m.w);
    if (!q) return;
    const two = bothGo(), want = q.w.f[q.form].n, to = spot(q), ok = m.form === q.form, wh = porOnly(m) ? 'くぐり鏡をくぐって' : `${{ a1: '右の鏡', /* a2 は「鏡」だけ。どの鏡かは、お手本の線と「鏡」の札が指す */ a3: '上の鏡', b1: '上か下の鏡', w1: G.b[1] === 'm' ? '右の鏡' : '左の鏡' }[G.key] || '鏡'}に当てて`;
    if (v) {
      if (G.pred > 0) { s = '緑になった! いま、指を離す'; col = '#8ff0c0'; } else if (G.pred < 0) { s = G.predQ && G.predQ.w !== m.w ? `そこは別の注文。めざすのは${to}` : `この道だと「${G.predN}」で届いてしまう`; col = '#ffb09c'; } else s = r && r.set && v.m === r.m ? '緑の丸で止まるように、引く長さを合わせよう' : `点線が${to}に届く向きをさがそう`;
    } else if (r && r.set) { s = 'まず、緑の丸まで近づこう。次の1打で届く'; // 1打では届かない時のお手本(solve2)
    } else if (two) { s = `${bothSay(two)}。どちらからでもOK`; col = '#8ff0c0';
    } else if ((m.form ^ q.form) & 2) { s =(m.form ^ q.form) & 1 ? `鏡と湯気、両方で「${want}」にして、${to}へ` : `湯気をくぐって「${want}」にして、${to}へ`;
    } else if (ok) { s = !r ? `もう「${want}」! ${to}へ入れよう` /* 線をさがしている間は、正面がふさがっているかもしれないので「そのまま」と言わない */ : r.n === 0 ? `注文と同じ「${want}」! そのまま${to}へ` : `もう「${want}」! 線のとおりに${to}へ`; col = '#8ff0c0'; } else s = `${wh}「${want}」にして、${to}へ`;
    const pts = !r || r.m.dead ? [] : r.path.slice(); // どの卓でも、鏡で折れて口の手前へ届くまでを、全部見せる
    while (pts.length > 2 && Math.hypot(pts[pts.length - 1][0] - r.q.x, pts[pts.length - 1][1] - r.q.y) < 52) pts.pop(); // 矢じりは、客の顔の手前で止める(顔の下にもぐって、切れて見えないように)
    if (tc && !ok && !v) drawChev(pts, null);
    if (r && !r.m.dead && (v ? v.m === r.m : !spat(r.q))) { // お手本の道
      const e = pts[pts.length - 1], d = pts[pts.length - 2], stub = e && !r.n && !r.set && Math.hypot(e[0] - r.m.x, e[1] - r.m.y) < 58; // stub: 口のすぐ手前で止まった玉では、線が短すぎて、矢じりの切れはしだけが玉と名札の間からのぞく。口の緑の輪と案内帯で分かるので、線は出さない
      if (e && d && !stub) {
        c.save(); c.globalAlpha = v ? .35 : .85; c.strokeStyle = c.fillStyle = '#8ff0c0'; c.lineWidth = 3; c.lineCap = 'round'; c.setLineDash([8, 8]); c.lineDashOffset = -T * 40;
        c.beginPath(); c.moveTo(r.m.x, r.m.y); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); c.setLineDash([]);
        if (tc) { c.lineWidth = 2; for (const p of pts) if (p[3]) { circ(p[0], p[1], R); c.stroke(); } c.lineWidth = 3; } // 鏡に当たる所の、玉の輪かく。線の折れ目が鏡から離れて見えても、「ここで玉のふちが当たる」と分かる
        if (r.set) { const z = r.path[r.path.length - 1]; c.fillStyle = 'rgba(143,240,192,.22)'; c.setLineDash([6, 5]); c.beginPath(); c.arc(z[0], z[1], R + 2, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]); } // 1打目で止める場所(solve2)。ここは口ではないので、矢じりではなく、玉の大きさの丸で示す
        else { c.translate(e[0], e[1]); c.rotate(Math.atan2(e[1] - d[1], e[0] - d[0])); c.beginPath(); c.moveTo(12, 0); c.lineTo(-3, -8); c.lineTo(-3, 8); c.fill(); }
        c.restore();
      }
    }
  }
  band(s, col);
}
const scold = () => G.holes.some(q => !q.done && q.st > 0 && q.say); // 客が怒っている間は、案内帯を休ませる(ふき出しに正しい注文が出ているので、読むものを1つにする)
const band = (...a) => { G.bd = a; }; // 案内帯の文を決める。描くのは drawBand(板・くぐり鏡・湯気に、文字が隠れないよう、そのあとで描く)
function drawBand(s, col, live) {
  const z = fit(s, 15, 306, GOT, 800), w = Math.min(330, wide(s, z, GOT, 800) + 24); // 長い文は、はみ出さない大きさにする
  // 玉・名札・客に重ならない高さをえらぶ。一度決めたら、じゃまになるまで動かさない(live=転がっている間は、速い玉を無視してちらつきを防ぐ)
  const hit = y => G.ms.some(m => !m.dead && !(live && Math.hypot(m.vx, m.vy) > 160) && Math.abs(m.x - 180) < w / 2 + 28 && (tagUp(m) ? m.y > y - 17 && m.y < y + 75 : m.y > y - 46 && m.y < y + 46))
    || G.holes.some(q => !q.done && Math.abs(q.x - 180) < w / 2 + 34 && q.y > y - (q.low ? 114 : 56) && q.y < y + 122);
  // 板・くぐり鏡・湯気も、なるべく帯で隠さない
  const over = y => G.segs.some(q => !q.dead && Math.max(q.x1, q.x2) > 176 - w / 2 && Math.min(q.x1, q.x2) < 184 + w / 2 && Math.max(q.y1, q.y2) + 5 > y && Math.min(q.y1, q.y2) - 5 < y + 28)
    || G.por.some(p => [0, 1].some(i => Math.abs(p.x[i] - 180) < w / 2 + 25 && p.y[i] > y - 25 && p.y[i] < y + 53))
    || G.dots.some(d => Math.abs(d.cx - 180) < w / 2 + d.r && d.y + d.r > y + 3 && d.y - d.r < y + 25);
  // 最初の卓では、注文の札のすぐ上がいちばん読みやすい(下は、転がる玉と引く指で隠れる)。上が鏡の卓では、矢印とぶつかるので使わない
  const ys = [482, 420, 380, 400, 320, 225];
  if (teach() && G.b[0] !== 'm') ys.unshift(14); else if (!teach() && !G.boss) ys.push(14); // ボスの体力の棒とは重ねない
  const say1 = y => F.some(f => { if (f.at) return false; /* まだ場所が決まっていない文字 */ const e = f.y + f.l * (f.v === undefined ? -26 : f.v); return Math.abs(f.x - 180) < w / 2 + f.z * 2 && Math.max(f.y, e) + f.z * .6 > y && Math.min(f.y, e) - f.z * .6 < y + 28; }); // 浮かんでいる文字が、これから通る高さか(帯を出す時だけ見る)
  if (G.by === undefined || hit(G.by) || (!live && over(G.by) && ys.some(y => !hit(y) && !over(y)))) G.by = ys.find(y => !hit(y) && !over(y) && !say1(y)) || ys.find(y => !hit(y) && !over(y)) || ys.find(y => !hit(y)) || 482;
  const by = G.by, al = clamp(1 - (G.zm || 0) * 10, 0, 1); // 決まる瞬間に画面が寄る時は、帯が上へ押し出されて切れる前に、すぐ消す(寄り始めの1割で消える)
  // 速い玉が帯の上を通る間だけ、帯をさっと引っこめる(玉と名札が、文字の途中に重なって読めなくなるため)。通りすぎて0.15秒たったら、また出す
  if (live && G.ms.some(m => !m.dead && !m.cap && Math.hypot(m.vx, m.vy) > 160 /* おそい玉や止まった玉は、上の hit が帯のほうを動かす */ && Math.abs(m.x - 180) < w / 2 + 26 && (tagUp(m) ? m.y > by - 17 && m.y < by + 75 : m.y > by - 46 && m.y < by + 46))) G.bv = T + .15;
  G.ba = clamp((G.ba === undefined ? 1 : G.ba) + (live && T < (G.bv || 0) ? -14 : 8) * fdt, 0, 1);
  if (al * G.ba <= 0 || scold()) return;
  c.globalAlpha = al * G.ba;
  c.fillStyle = 'rgba(12,22,20,.86)'; rr(180 - w / 2, by, w, 28, 14); c.fill(); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke();
  txt(s, 180, by + 14.5, z, col, 'center', GOT, 800);
  c.globalAlpha = 1;
}
function drawChev(path, tip, now) { // now=お手本の線を待たずに札を出す(ボス)。当てる鏡を教える: 鏡の辺そのものを光らせて、「鏡」の札と短い矢印で指す(玉が流される仕掛けに見えないように、矢印は1本だけ)。tip=途中で切ったお手本の線の、矢じりの場所
  const k = calm ? .8 : .5 + .5 * Math.sin(T * 4), L = 36;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], EX = [0, W - B, 0, B], EY = [B, 0, FH - B, 0];
  const at = (i, o) => (DX[i] ? [EX[i] - DX[i] * 60, o] : [o, EY[i] - DY[i] * 60]);
  // 札は、お手本の線にも、その矢じりにも重ならない所をえらぶ。向かいあう鏡では、左右(上下)の高さをそろえる
  const clear = (i, o) => { const [x, y] = at(i, o); return !path.some(p => Math.hypot(p[0] - x, p[1] - y) < 23) && !(tip && (Math.hypot(tip[0] - x, tip[1] - y) < 36 || Math.hypot(tip[0] - x - DX[i] * 30, tip[1] - y - DY[i] * 30) < 36)); };
  const hits = path.filter(p => p[3]), used = i => !hits.length || hits.some(p => Math.abs(DX[i] ? p[0] - EX[i] : p[1] - EY[i]) < R + 4); // お手本の線が当たる鏡。線がある時は、「鏡」の札をそこだけに出す(読む物を減らし、線と札で同じ鏡を指す)
  const place = ver => { const l = [0, 1, 2, 3].filter(i => G.b[i] === 'm' && !!DX[i] === ver && used(i)), ys = ver ? [285, 225, 345, 390] : [180, 120, 240, 290]; return ys.find(o => l.every(i => clear(i, o))) || ys[0]; };
  /* お手本の線が折れる所の、ちょうど正面に置く札の場所。矢印の先が、玉の輪かく(鏡から34)の手前で止まるよう、鏡から74はなす。線・客・注文の札・玉にかかる時は null(上の place で選ぶ) */
  const front = i => {
    const p = hits.find(p => Math.abs(DX[i] ? p[0] - EX[i] : p[1] - EY[i]) < R + 4);
    if (!p) return null;
    const x = DX[i] ? EX[i] - DX[i] * 74 : p[0], y = DX[i] ? p[1] : EY[i] - DY[i] * 74, on = (u, v) => Math.abs(u - x) < 20 && Math.abs(v - y) < 19;
    if (x < 34 || x > W - 34 || y < 34 || y > FH - 34) return null;
    if (path.some((q, j) => { const a = path[j - 1] || q; return on(q[0], q[1]) || on((q[0] + a[0]) / 2, (q[1] + a[1]) / 2); })) return null;
    if (G.holes.some(q => (!q.done && Math.abs(q.x - x) < 58 && Math.abs(q.y - y) < 56) || (!q.done && q.box && x + 18 > q.box[0] && x - 18 < q.box[2] && y + 17 > q.box[1] && y - 17 < q.box[3]))) return null;
    return G.ms.some(m => !m.dead && Math.abs(m.x - x) < 42 && Math.abs(m.y - y) < 60) ? null : [x, y];
  };
  c.save(); c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    if (G.b[i] !== 'm') continue;
    const dx = DX[i], dy = DY[i], ex = EX[i], ey = EY[i];
    const g = c.createLinearGradient(ex, ey, ex - dx * L, ey - dy * L); // 鏡から卓へこぼれる光
    g.addColorStop(0, `rgba(190,240,255,${.3 + .35 * k})`); g.addColorStop(1, 'rgba(190,240,255,0)'); c.fillStyle = g;
    if (dx) c.fillRect(dx > 0 ? W - B - L : B, B, L, FH - B * 2); else c.fillRect(B, dy < 0 ? B : FH - B - L, W - B * 2, L);
    c.globalAlpha = .55 + .45 * k; c.strokeStyle = '#fff'; c.lineWidth = 3;
    if (dx) ln2(ex, B + 3, ex, FH - B - 3); else ln2(B + 3, ey, W - B - 3, ey);
    c.globalAlpha = 1;
    if (G.key === 'a1' && !G.shots) continue; // 1卓目の1打目は、鏡の光・お手本の線・案内帯の「右の鏡」で足りるので、札は出さない(はじめの画面で読む物を減らす)。1打で届かなかったら出す
    if ((!now && (!G.guide || !G.guide.end)) || !used(i)) continue; // お手本の線が決まってから札を出す(出たあとで、札の高さが飛ばないように)
    const [x, y] = front(i) || at(i, place(!!dx)), m = calm ? 0 : Math.sin(T * 6) * 2;
    const ax = x + dx * (37 + m), ay = y + dy * (37 + m); // 矢印の先
    c.strokeStyle = '#eafaff'; c.lineWidth = 4; ln2(x + dx * 21, y + dy * 21, ax, ay);
    c.beginPath(); c.moveTo(ax - dx * 8 - dy * 8, ay - dy * 8 - dx * 8); c.lineTo(ax, ay); c.lineTo(ax - dx * 8 + dy * 8, ay - dy * 8 + dx * 8); c.stroke();
    c.fillStyle = '#eafaff'; rr(x - 15, y - 14, 30, 28, 8); c.fill(); txt('鏡', x, y + .5, 18, '#17414f', 'center', GOT, 800);
  }
  c.restore();
}
function drawHand() { // 指の動きのお手本。案内役が見つけた「届く打ち方」を、そのままなぞる
  const f1 = G.mode === 'ichi' && G.pz && !G.pz.tries && !Object.keys(save.ic).length; // 「一撃の間」から始めた人にも、引く動きを見せる(答えの向きは教えない)
  if (G.phase !== 'aim' || aim || kb || F.length > 0 || (!f1 && (!(teach() || G.key === 'g1') || (G.ti && G.shots) || !G.guide || !G.guide.end))) return;
  const r = f1 ? null : G.guide.res, m = r ? r.m : G.ms[0];
  if (!m || m.dead) return;
  const l = r ? PULL0 + r.p * (PULL1 - PULL0) : 80, ha = r ? r.a : -.73, p = (T % 2.2) / 2.2, k = clamp(p / .6, 0, 1), x = m.x - Math.cos(ha) * l * k, y = m.y - Math.sin(ha) * l * k;
  // 説明の文字は、その玉のすぐそばの空いた所に出す(となりの玉との間に浮くと、どちらを引くのか分からない)。指の通り道にも重ねない
  if (!G.hd || G.hd.m !== m || G.hd.r !== r || G.hd.by !== G.by || G.hd.b !== G.born) {
    const ex = [];
    for (let i = 1; i <= 8; i++) for (const o of [-13, 0, 13]) ex.push([m.x - Math.cos(ha) * l * i / 8 + o, m.y - Math.sin(ha) * l * i / 8 + (o ? 0 : 13)]);
    G.hd = { m, r, by: G.by, b: G.born, at: noteAt(m, '引っぱって、離す', 15, ex) };
  }
  const [hx, hy] = G.hd.at;
  const ux = -Math.cos(ha), uy = -Math.sin(ha), g = m.tg; // 点線は、玉の絵と名札の外から始める(名札の文字を、線で切らない)
  let d0 = R + 4;
  c.globalAlpha = 1;
  if (g) for (let d = d0; d < l * k; d += 2) if (Math.abs(ux * d - g[0]) < g[2] && Math.abs(uy * d - g[1]) < g[3]) d0 = d + 2;
  const z = p > .85 ? clamp((1 - p) / .15, 0, 1) : 1; // 指は、うすくせず、縮んで消える(離したように見える)
  if (z === 1 && l * k > d0 + 4) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.setLineDash([5, 6]); ln2(m.x + ux * d0, m.y + uy * d0, x, y); c.setLineDash([]); }
  if (z > .45) { circ(x, y, 13 * z, 'rgba(255,255,255,.35)'); circ(x, y, 8 * z, '#fff'); } // 小さな白い点になる前に消す(卓のごみに見えるため)
  if (f1 || (teach() && !G.ti)) otxt('引っぱって、離す', hx, hy, 15, '#fff'); // 1卓目だけ。2卓目からは、もう1回は打っているので、指の動きだけを見せる(同時に読む文字を減らす)。文字は、いつもはっきり出しておく(指といっしょにうすくすると、にごって読めない)
}
function drawPull() { // タイトル: 見本の玉を引く指。引いた向きと逆に、点線が出る(本番のねらい方と同じ見た目)
  const o = G.pl;
  if (!o || G.dn) return;
  const m = o.m, ux = Math.cos(o.a), uy = Math.sin(o.a), k = 1 - (1 - clamp(o.t / .5, 0, 1)) ** 2, l = 14 + 36 * k, x = m.x - ux * l, y = m.y - uy * l;
  c.save(); inside(); c.clip();
  if (l > 24) { c.strokeStyle = `hsl(${lerp(60, 20, k)},95%,62%)`; c.lineWidth = 7; c.lineCap = 'round'; ln2(m.x - ux * 22, m.y - uy * 22, x, y); }
  for (let i = 0; i < 5 * k; i++) circ(m.x + ux * (R + 10 + i * 12), m.y + uy * (R + 10 + i * 12), 2.6, m.form & 1 ? '#cbb6ff' : '#ffe39a');
  c.restore();
  circ(x, y, 13, 'rgba(255,255,255,.35)'); circ(x, y, 8, '#fff');
}
function drawSide() { // PCなどの広い画面: 左に看板、右に鏡うつしの看板
  const x = Math.min(ox / S * .5, 150), z = Math.min(64, x * .95);
  for (const s of [0, 1]) {
    c.save(); c.translate(s ? W + x : -x, VH / 2); if (s) c.scale(-1, 1);
    c.strokeStyle = 'rgba(217,169,74,.3)'; c.lineWidth = 2; rr(-z * .8, -z * 3.9, z * 1.6, z * 7.8, 8); c.stroke();
    Array.from('さかさ錬金堂').forEach((t, i) => txt(t, 0, (i - 2.5) * z * 1.22, z, s ? 'rgba(191,230,255,.2)' : 'rgba(255,230,166,.26)', 'center', MIN, 800));
    c.restore();
  }
}
function drawPuff(q) { const k = 1 - (1 - q.t) ** 3, e = clamp((1 - q.t) * 4, .05, 1); c.globalAlpha = 1; /* どの絵も、うすくせず、最後に縮んで消える(うすい絵は、くすんで汚れに見える) */ glyph(q.g, clamp(q.x, 50, W - 50), clamp(q.y - k * q.up, 40, FH - 40), lerp(24, q.z, k) * e, '#fff'); }
function drawTaste(p) { // 食べた品に合わせた粒(words.js の TASTE)。p.c=種類 p.s=大きさ。濃さは呼ぶ側で決める
  const s = p.s, k = p.c, sway = Math.sin(p.r) * .3;
  c.save(); c.translate(p.x, p.y); c.lineCap = c.lineJoin = 'round';
  const tear = (z, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, -z); c.bezierCurveTo(z * .3, -z * .35, z * .62, 0, z * .62, z * .3); c.arc(0, z * .3, z * .62, 0, Math.PI); c.bezierCurveTo(-z * .62, 0, -z * .3, -z * .35, 0, -z); c.fill(); }; // しずくと炎の形
  if (k === 'heart') { c.rotate(sway); heart(0, 0, s * .6, true); }
  else if (k === 'drop') { tear(s * .62, '#8fd6ff'); circ(-s * .13, s * .2, s * .12, '#fff'); }
  else if (k === 'fire') { c.rotate(sway * .5); tear(s * .75, '#ff7a3a'); c.translate(0, s * .16); tear(s * .42, '#ffe27a'); }
  else if (k === 'sun') { c.rotate(p.r * .3); c.strokeStyle = '#ffb03a'; c.lineWidth = 2.4; for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); ln2(0, s * .52, 0, s * .72); } circ(0, 0, s * .4, '#ffd35a'); }
  else if (k === 'snow') { c.rotate(p.r * .2); c.strokeStyle = '#f0fbff'; c.lineWidth = 2.2; for (let i = 0; i < 3; i++) { ln2(0, -s * .55, 0, s * .55); c.rotate(TAU / 6); } }
  else if (k === 'note' || k === 'zzz') { c.rotate(sway); otxt(k === 'note' ? '♪' : 'Z', 0, 0, s * 1.15, k === 'note' ? '#ffb8dc' : '#cbb6ff'); }
  else if (k === 'coin') { c.scale(Math.max(.15, Math.abs(Math.cos(p.r))), 1); circ(0, 0, s * .55, '#a86a14'); circ(0, 0, s * .45, '#ffd35a'); c.fillStyle = '#a86a14'; c.fillRect(-s * .08, -s * .24, s * .16, s * .48); }
  else if (k === 'leaf' || k === 'petal') { c.rotate(p.r * .5); c.fillStyle = k === 'leaf' ? '#8fd06a' : '#ffb8d2'; c.beginPath(); c.ellipse(0, 0, s * .6, s * .3, 0, 0, TAU); c.fill(); if (k === 'leaf') { c.strokeStyle = '#3f7a35'; c.lineWidth = 1.4; ln2(-s * .5, 0, s * .4, 0); } }
  else { c.rotate(sway); c.fillStyle = '#ffe14a'; c.strokeStyle = 'rgba(60,30,0,.6)'; c.lineWidth = 1.5; c.beginPath(); [[.15, -.7], [-.4, .1], [-.05, .1], [-.15, .7], [.4, -.12], [.05, -.12]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * s, y * s)); c.closePath(); c.fill(); c.stroke(); } // いなずま
  c.restore();
}
function inside() { // 鏡の内側だけを囲む道。タイトルでは、上下の鏡の間だけ(波や粒が、ボタンや説明文のほうへはみ出さない)
  const y0 = G.demo ? G.dt - R : B, y1 = G.demo ? G.db + R : FH - B;
  c.beginPath(); c.rect(B, y0, W - B * 2, Math.max(0, y1 - y0));
}
function drawMirage() { // 玉がわくの鏡へ近づくと、当たる場所の鏡が丸くふくらみ、「次の姿」が映る。玉は、そこへ飛びこんで入れかわる
  if (calm || G.phase !== 'roll' || teach()) return; // タイトルと、第1夜の1〜3卓目では出さない(まだ意味が分からず、消え残りに見えるため)
  const y0 = B, y1 = FH - B, x0 = B, x1 = W - B;
  c.save(); inside(); c.clip(); // 鏡のふちから生えた半円に見せる
  for (const m of G.ms) {
    if (m.dead || m.cap || Math.hypot(m.vx, m.vy) < 60) continue;
    for (let i = 0; i < 4; i++) {
      if (G.b[i] !== 'm' || G.fog === i || G.fog2 === i) continue;
      const ver = i % 2 === 1, v = [-m.vy, m.vx, m.vy, -m.vx][i], d = [m.y - y0, x1 - m.x, y1 - m.y, m.x - x0][i] - R;
      if (v < 40 || d < 0 || d > 95) continue;
      const hx = m.x + m.vx * d / v, hy = m.y + m.vy * d / v;
      if (ver ? hy < y0 + R || hy > y1 - R : hx < x0 + R || hx > x1 - R) continue; // 先に、となりの辺へ当たる
      const k = clamp((95 - d) / 40, 0, 1) * clamp((Math.hypot(m.vx, m.vy) - 60) / 60, 0, 1); // うすくせず、小さい所から大きくなって出る
      if (k < .15) continue;
      c.save(); c.translate([hx, x1, hx, x0][i], [y0, hy, y1, hy][i]); c.scale(k, k);
      circ(0, 0, 29, '#24505f'); circ(0, 0, 27, '#fff'); circ(0, 0, 23.5, '#cfeaf8'); // こい縁・白い輪・鏡の色
      glyph(m.w.f[m.w.pal ? m.form : m.form ^ 1].g, [0, -11.5, 0, 11.5][i], [11.5, 0, -11.5, 0][i], 19); c.restore();
    }
  }
  c.restore();
}
function drawTitle(y) { // 卓の題字。ボスの名前は、文字どうしが入れかわっても同じ名前になる(回文だと、見て分かる)
  const s = G.title, b = G.boss, z = b ? 36 : 32, p = b && !calm ? clamp((T - G.born - .95) / .6, 0, 1) : 0;
  if (p <= 0 || p >= 1) { otxt(s, 180, y, z, '#ffe6a6', 'center', MIN); return; }
  if (!b.sw) { b.sw = 1; sfx('mirror', 3, 0); voice(b.d.name, 95, .8, .1); } // ボスは、低い声で名のる。回文なので、さかさに読んでも同じ
  const a = Array.from(s), n = a.length, e = p * p * (3 - 2 * p), up = Math.sin(p * Math.PI) * 15;
  a.forEach((t, i) => { const to = ((n - 1) / 2 - i) * z; otxt(t, 180 + lerp(-to, to, e), y - Math.sign(to) * up, z, '#ffe6a6', 'center', MIN); });
}
function drawWaves() { // 鏡に当たった所から、水面のような波が広がる
  if (!waves.length || calm || G.dn) return;
  c.save(); inside(); c.clip();
  c.globalAlpha = .5; c.lineCap = 'round'; c.setLineDash([]);
  for (const o of waves) { const w = 8 * (1 - o.t), z = o.z * (1 - (1 - o.t) ** 2); if (w < 1.6 || z < 14) continue; c.strokeStyle = o.c; c.lineWidth = w; c.beginPath(); c.arc(o.x, o.y, z, o.a - .8, o.a + .8); c.stroke(); } /* 丸い輪ではなく、内側へ開く短い弓形にする(輪だと、わくで切れて半円に見えるため)。両はしは丸く、わくに触れない。うすくせず、細くなって消える */
  c.restore();
}
function demoTags() { // タイトルの名札の場所(m.tp。出さない間は null)。ほかの玉・名札・常連さん・上下の鏡に重なるなら、玉の上・下・横(常連さんと反対の側)の、あいている所へ移す。どこもだめな間だけ消す(うすい名札は汚れに見えるので、半透明にはしない)
  const put = [];
  for (const m of G.ms) {
    m.tp = m.tg = null;
    if (m.dead || m.cap) continue;
    const hw = Array.from(m.w.f[m.form].n).length * 6.5 + 8, sd = m.x < 180 ? -1 : 1; // hw: 名札の幅の半分
    const at = v => (v ? [clamp(m.x, B + hw, W - B - hw), v > 0 ? m.y + R + 14 : m.y - R - 18] : [m.x + sd * (R + hw + 4), m.y]);
    const hit = v => { const [x, y] = at(v); return y - 16 < G.dt - R || y + 16 > G.db + R /* 上下の鏡に、名札のふちが触れない高さ */ || x - hw < B + 2 - (v ? 9 : 0) || x + hw > W - B - 2 + (v ? 9 : 0)
      || G.ms.some(o => o !== m && Math.abs(o.x - x) < hw + R + 2 && Math.abs(o.y - y) < 29) || put.some(p => Math.abs(p[0] - x) < hw + p[2] + 3 && Math.abs(p[1] - y) < 24)
      || (G.host && Math.abs(G.host.x - x) < 37 * G.host.k + hw + 2 && Math.abs(G.host.y - y) < 53 * G.host.k + 13); };
    if (hit(m.td)) { const n = [1, -1, 0].find(v => !hit(v)); if (n === undefined) continue; m.td = n; } // いまの場所がだめになるまでは動かさない(ちらつかせない)
    m.tp = at(m.td); put.push([m.tp[0], m.tp[1], hw]);
    m.tg = [m.tp[0] - m.x, m.tp[1] - m.y, hw + 10, 22]; // 光の尾(drawTail)がよける広さ。星の大きさの分も入れる
  }
}
function render() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#10231f'; c.fillRect(0, 0, cw, ch);
  if (!G) return;
  const sk = shake > .3 && !calm && !paused ? shake * .4 : 0, sx = rnd(-sk, sk), sy = rnd(-sk, sk); // 動きを減らす設定の端末と、「ひとやすみ」中はゆらさない
  c.translate(ox, oy); c.scale(S, S);
  if (ox / S > 70) drawSide();
  if (!G.demo) drawHud();
  c.save(); c.translate(sx, FY + sy);
  let near = 1; // 寄っている倍率
  if (spinT > 0) { const e = 1 - spinT, z = 1 - .3 * Math.sin(Math.PI * e); c.translate(180, 264); c.rotate(e * e * (3 - 2 * e) * TAU); c.scale(z, z); c.translate(-180, -264); }
  else if (G.zm > .01) { const z = near = 1 + (ZM - 1) * G.zm; c.beginPath(); c.rect(0, 0, W, FH); c.clip(); c.translate(G.zx, G.zy); c.scale(z, z); c.translate(-G.zx, -G.zy); }
  let fold = 1; // 卓のかわり目の進みぐあい(1=ふつう)
  if (!calm && !G.demo && !(G.nor === G.born && G.phase === 'intro')) { // 卓のかわり目は、鏡のように店がくるっと裏返る
    const k = G.phase === 'clear' ? clamp(G.pt / .2, 0, 1) : G.phase === 'intro' ? clamp((T - G.born) / .3, 0, 1) : 1;
    if (k < 1) { // うしろに暗い卓の影を置く。細い板になるまでは縮めず、半分の幅で暗くして入れかえる(画面がこわれたように見せない)
      fold = k;
      c.fillStyle = `hsl(${tableHue()},36%,13%)`; rr(0, 0, W, FH, 8); c.fill();
      c.strokeStyle = 'rgba(217,169,74,.35)'; c.lineWidth = 2; rr(5, 5, W - 10, FH - 10, 6); c.stroke();
      c.translate(180, 0); c.scale(1 - .5 * (1 - k) ** 3, 1); c.translate(-180, 0);
    }
  }
  drawBoard();
  if (near > 1 && fold === 1) { // 寄っている間も、外わくと鏡は元の場所に見せておく(わくが画面から消えて、別の画面に変わったように見えるのを防ぐ)
    c.save(); c.translate(G.zx, G.zy); c.scale(1 / near, 1 / near); c.translate(-G.zx, -G.zy);
    c.beginPath(); c.rect(0, 0, W, FH); c.rect(B, B, W - B * 2, FH - B * 2); c.clip('evenodd');
    drawBoard(true); c.restore();
  }
  G.wind.forEach(drawWind);
  drawTrail();
  G.bd = null; if (!G.demo) drawGuide();
  G.por.forEach(drawPor);
  G.dots.forEach(drawDot);
  drawWaves(); drawMirage();
  if (G.ray && !calm) drawRay(G.ray);
  for (const q of Q) if (q.bk) drawPuff(q);
  c.globalAlpha = 1;
  if (G.demo && !G.dn) demoTags(); // 名札の場所を先に決める。前のコマの場所でよけると、名札が動いた瞬間に星が重なるため
  if (!G.dn) for (const m of G.ms) if (!m.dead && !m.cap && (m.vx || m.vy)) drawTail(m, m.x, m.y, R); // 光の尾は、客・板・注文の札・ほかの玉より奥に描く(顔や文字を隠さない)
  for (const q of G.holes) drawHole(q);
  if (G.host && !G.dn) { const o = G.host; c.save(); c.translate(o.x, o.y); c.scale(o.k, o.k); c.translate(-o.x, -o.y); drawHole(o); c.restore(); }
  if (!G.dn) G.segs.forEach(drawSeg);
  if (G.demo && !G.dn) for (const [y, i] of [[G.dt - R - 5, 0], [G.db + R + 5, 2]]) drawSeg({ x1: B + 6, y1: y, x2: W - B - 6, y2: y, k: 'm', fl: G.bf[i] });
  if (G.boss) drawBoss(G.boss);
  if (G.ev === 'dark') drawDark(); else drawSpot();
  if (G.bd) drawBand(...G.bd);
  drawCue();
  G.holes.forEach(drawTip);
  drawLab();
  drawSparks();
  for (const q of Q) if (!q.bk) drawPuff(q); // ふくらむ絵は、玉・名札・注文の札のうしろ
  c.globalAlpha = 1;
  for (const q of G.holes) if (q.st <= 0 || !q.say) drawBubble(q); // 注文の札は玉のうしろ。玉の名前も注文も、うすくせずに読める
  if (!G.dn) {
    for (const m of G.ms) if (!m.dead && !(m.cap && m.cap.g)) drawMarble(m);
    drawRings();
    const gap = !G.demo && fewM() ? 3 : 0; // gap: 大きい名札は、玉から少し離す
    for (const m of G.ms) if (!m.dead && !m.cap && pop(m) > .8) { // 名札は、どの玉よりも手前に
      let tx = m.x, ty = tagUp(m) ? m.y - R - 18 - gap : m.y + R + 14 + gap;
      m.tg = null; // 名札を出さない間は、光の尾もよけない
      if (G.demo) { if (!m.tp) continue; [tx, ty] = m.tp; } // タイトルの名札の場所は、光の尾より先に決めてある(demoTags)
      else if (G.phase === 'roll' && (m.vx || m.vy) && G.holes.some(q => !q.done && match(m, q) && m.cnt >= (G.need || 0) && Math.abs(q.x - m.x) < 48 && Math.abs(q.y - 4 - ty) < 46)) continue; // 注文どおりの玉が口へ飛びこむ瞬間は、名札で客の顔(見せ場)を隠さない
      drawName(m, tx, ty);
    }
  }
  if (G.demo) { drawPull(); drawDemoWord(); }
  if (G.phase === 'think') { c.save(); c.translate(180, 264); c.rotate(T * 3); c.strokeStyle = '#ffe6a6'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 26, 0, 4.4); c.stroke(); c.restore(); }
  pows = []; G.ms.forEach(drawPower);
  drawAim(); drawHand();
  if (G.phase === 'roll' && G.mode !== 'ichi') {
    const fy = teach() && G.by >= 40 ? 34 : FH - 28; // 上には注文の札やボスの体力があるので、ふだんは下に出す
    if (ff !== null && ts > 1.5) { save.ffk = 1; c.globalAlpha = .6 + .3 * Math.sin(T * 14); otxt('▶▶ 早送り', 180, fy, 17, '#fff'); c.globalAlpha = 1; }
    else if (!save.ffk && !teach() && G.rt > 1.4 && (G.ffs === G.shots || (save.lab.ff || 0) < 8)) { // 8打ぶん見せたら、もう出さない(後半で読む文字を減らす)。操作は「ひとやすみ」の説明にもある
      if (G.ffs !== G.shots) { G.ffs = G.shots; save.lab.ff = (save.lab.ff || 0) + 1; } // ffs: この文を数えた打
      otxt('長押しで早送り', 180, fy, 13, '#e8dfc8');
    }
  }
  if (G.demo) { c.save(); inside(); c.clip(); }
  for (const p of P) {
    if (p.w > 0) continue; // まだ降りはじめていない品
    c.globalAlpha = clamp(p.l / p.ml * 1.5, 0, 1);
    if (p.t === 1) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.s, p.s * .5); c.lineTo(p.s, 0); c.lineTo(-p.s * .3, -p.s); c.fill(); c.restore(); }
    else if (p.t === 2) { // 星。うすくせず、小さくなって消える(うすい楕円は、ごみのように見えるため)
      const z = p.s * 1.5 * clamp(p.l / p.ml * 2, 0, 1); if (z < 3) continue; /* 小さな点になる前に消す */ c.globalAlpha = 1; c.fillStyle = p.c; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = p.r * .5 + i * Math.PI / 5, q = i % 2 ? z * .45 : z; c[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); }
      c.fill();
    }
    else if (p.t === 3) { c.save(); c.translate(p.x, p.y); c.rotate(p.r * .5); const z = clamp(p.l / p.ml * 2.5, .1, 1); c.scale(z, z); /* 消えぎわは、うすいまま残らず、小さくなって消える */ glyph(p.c, 0, 0, p.s, '#fff'); c.restore(); }
    else if (p.t === 4) { if (p.y > FH + 30) continue; c.save(); c.beginPath(); c.rect(0, B, W, FH - B * 2); c.clip(); /* 上のわくの奥から出てきて、下のわくの奥へ消える(わくの上に、切れたシールを重ねない) */ c.globalAlpha = 1; c.translate(p.x, p.y); c.rotate(p.r * .35); const z = clamp((p.ml - p.l) * 8, .3, 1); c.scale(z, z); for (const [e, col] of [[1.6, '#c08a35'], [0, '#fff8e2']]) { circ(0, 0, p.s * .56 + e, col); for (let i = 0; i < 10; i++) circ(Math.cos(i * TAU / 10) * p.s * .54, Math.sin(i * TAU / 10) * p.s * .54, p.s * .19 + e, col); } /* うしろに、ふちが波形の白いシール。ぼけた光だと、うすい黄色のしみに見えるため、はっきりした形にする。暗い色の品や、「字」「折」など文字だけの品も読める */ glyph(p.c, 0, 0, p.s * .84); c.restore(); } // 降る品(rain)。うすくも小さくもならず、卓の下へ落ちきる
    else if (p.t === 5) { if (p.l / p.ml < .15) continue; /* 何の絵か分からない小さな点になる前に消す */ const z = Math.min(clamp((p.ml - p.l) * 9, .3, 1), clamp(p.l / p.ml * 3, .05, 1)); c.globalAlpha = 1; drawTaste({ x: p.x, y: p.y, c: p.c, r: p.r, s: p.s * z }); } // うすくならず、小さくなって消える(うすい絵は、汚れのように見えるため)
    else if (p.s > 4.5) circ(p.x, p.y, p.s * p.l / p.ml, p.c); // 湯気などの大きい粒。小さい火花は、玉や名札より先に描いてある(drawSparks)
  }
  if (G.demo) c.restore();
  c.globalAlpha = 1;
  for (const q of G.holes) if (q.st > 0 && q.say) drawBubble(q); // せりふは、飛びちる品や光の粒より手前に(「注文は…」を隠さない)
  for (const f of F) if (f.at) { f.at = 0; [f.x, f.y] = noteAt(f.by, f.s, f.z); } // 札・案内帯を描き終えたここで、重ならない場所を決める
  for (const f of F) { if (f.w > 0) continue; const k = 1 - f.l / f.ml, out = clamp(f.l * 7, 0, 1); if (out < .35) continue; /* 消えぎわは、うすくせず、さっと縮めて消す(うすい文字は、にごって読めないため) */ c.globalAlpha = 1; const w = wide(f.s, f.z, GOT, 800) / 2 + 6; otxt(f.s, clamp(f.x, Math.min(w + B, 180), Math.max(W - B - w, 180)) /* わくの鏡の上に、文字をはみ出させない */, clamp(f.y, 14, FH - 14), f.z * out * (k < .1 ? .6 + k * 6 : k < .2 ? 1.2 - (k - .1) * 2 : 1), f.c); }
  c.globalAlpha = 1;
  if (fold < 1) { c.fillStyle = `rgba(8,20,17,${.8 * (1 - fold) ** 2})`; c.fillRect(0, 0, W, FH); }
  c.restore();
  drawNoren(); drawShut();
  if (G.phase === 'intro') { // 卓が裏返る動きの外に描くので、題字は細くつぶれない。裏返り始めてすぐ出す(何もない卓だけの画面を見せない)
    const e = T - G.born, a = clamp(e * 12, 0, 1) * clamp(G.pt * 6, 0, 1), y = FY + (G.boss ? 320 : 264);
    c.globalAlpha = a; c.fillStyle = G.boss ? 'rgba(120,28,18,.92)' : 'rgba(20,12,6,.82)'; c.fillRect(0, y - 44, W, 88);
    drawTitle(y - 11); txt(G.sub, 180, y + 24, 14, '#fff'); c.globalAlpha = 1; // 横にはすべらせない(題字と下の文が、左右にずれて見えるため)
  }
  if (!G.demo) { drawMsg(); if (!paused) drawToast(fdt); }
}

/* ---------- 操作 ---------- */
const pos = e => ({ x: (e.clientX - ox) / S, y: (e.clientY - oy) / S });
const nearest = (x, y) => { let b = null, bd = 1e9; for (const m of G.ms) if (!m.dead) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; b = m; } } return b; };
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); Snd.init();
  if (e.isPrimary && !(e.button > 0)) { aim = null; ff = null; ffp = null; } /* 1本目の指が新しくふれた = 前の指は、もう画面にない。通知や画面のはしの操作で「離した」が届かなかった時に、ねらったまま固まって、次のタップがきかなくなるのを防ぐ(2本目の指では、ねらいを消さない) */
  if (!G || G.demo || paused || aim || e.button > 0) return; // e.button: PCの右ボタンでは、玉をつかまない
  const p = pos(e);
  if (p.y < 50 && p.x > 278 && p.x < W + 12) { if (p.x > 316) mute(); else { show('pause'); Snd.tap(); } return; } // W + 12: PCの広い画面で、右の空いた所を押しても反応しないように
  const grip = () => { ff = e.pointerId; ffp = { sx: p.x, sy: p.y, x: p.x, y: p.y, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 非対応でも続行 */ } };
  if (G.phase === 'intro') { G.pt = Math.min(G.pt, .15); grip(); return; } // 題字が出ている間に引き始めても、むだにせず、そのまま狙いに移す
  if ((G.phase === 'clear' || G.phase === 'over') && G.mt > .8) { G.pt = Math.min(G.pt, .2); return; } // 片づいたあとのタップで、すぐ次の卓へ。閉店の時は、すぐ結果画面へ
  if (G.mode === 'ichi' && G.phase === 'roll' && G.rt > .35 && !G.ms[0].cap) { missIchi('やり直し!'); return; } // 転がっている間のタップで、すぐ打ち直せる
  if (G.phase === 'roll' && G.mode !== 'ichi') { grip(); return; }
  if (G.phase !== 'aim') return;
  if (G.mode === 'ichi' && p.y < 42 && p.x < 134) { if (G.pz.tries >= 3 && !G.hint) { G.hint = true; Snd.buy(); say('緑の線が、答えの道', 'めいっぱい引いて、「いまだ」と出たら離そう。'); } return; }
  if (p.y > FY + FH + 2 && p.x > 286 && p.x < W + 12 && kiOn()) { tenchi(); return; }
  if (spinT > 0) return; // 店が回っている間は待つ
  const m = nearest(p.x, p.y - FY);
  if (!m) return;
  kb = null; aim = { m, sx: p.x, sy: p.y, x: p.x, y: p.y, id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* 非対応でも続行 */ }
});
cv.addEventListener('pointermove', e => {
  const o = aim && aim.id === e.pointerId ? aim : ffp && ffp.id === e.pointerId ? ffp : null;
  if (o) { const p = pos(e); o.x = p.x; o.y = p.y; }
  if (e.pointerType !== 'mouse' || !G || G.demo || paused) return;
  const p = pos(e), y = p.y - FY, on = G.phase === 'aim', m = on ? nearest(p.x, y) : null; // PC: つかめる玉・押せる所で、カーソルの形を変える
  cv.style.cursor = aim ? 'grabbing' : p.y < 50 && p.x > 278 && p.x < W + 12 ? 'pointer' : m && Math.hypot(m.x - p.x, m.y - y) < R + 10 ? 'grab'
    : on && (G.holes.some(q => !q.done && Math.hypot(q.x - p.x, q.y - y) < 38) || (kiOn() && p.y > FY + FH + 2 && p.x > 286 && p.x < W + 12) || (helpTap() && p.y > FY + FH + 4 && p.y < FY + FH + 76 && p.x > 0 && p.x < W)) ? 'pointer' : '';
});
/* 止まっている玉のそばに出す、ひとこと(「おしい!」「注文と同じ!」「引っぱって、離す」)。
   いつも1つだけ。新しいものを出す時は、前のものを消す。場所は、札や案内帯の位置が決まったあとの描画で選ぶ(at が印) */
function note(m, s, col, z, tap) {
  clearTap();
  F.push({ x: m.x, y: m.y, s, c: col, z, v: 0, l: 1.6, ml: 1.6, by: m, at: 1, tap });
}
function noteAt(m, s, z, ex) { // ex=お手本の指が通る点(drawHand 用)。注文の札・客の顔・玉と名札・案内帯・お手本の線・板に重ならない所。玉のすぐ下、すぐ上、ななめ、横の順にさがす。どこも空いていなければ、重なりがいちばん小さい所
  const hw = wide(s, z, GOT, 800) / 2 + 4, hh = z / 2 + 3, gap = fewM() ? 3 : 0, box = [], pts = [];
  for (const o of G.ms) if (!o.dead) {
    const e = o.strokes ? 23 : 28; // まだ打っていない玉は、左上に金の「×2」がつく
    const t = Math.min(Array.from(o.w.f[o.form].n).length * (gap ? 17.5 : 15), 88) / 2 + 7, x = clamp(o.x, B + t, W - B - t), y = tagUp(o) ? o.y - R - 18 - gap : o.y + R + 14 + gap;
    box.push([o.x - e, o.y - e, o.x + 23, o.y + 23], [x - t, y - 13, x + t, y + 13]);
  }
  for (const q of G.holes) {
    const r = !q.done && G.ms.some(o => !o.dead && match(o, q)) ? 42 : 33; // 緑の輪が出ている客は、輪の分だけ広く取る
    box.push([q.x - r, q.y - (q.done ? 64 : 42) /* 食べ終わった客は、頭に芽や寝息が出ていることがある */, q.x + r, q.y + (q.c === 4 || q.c === 6 ? 52 : r)]); // ネクタイとひげは、顔の下まである
    if (q.done && q.ate) box.push(plateBox(q)); // 食べた品の小皿
    if (q.box) box.push(q.box);
    if (!q.done && (q.tip || q.one || G.need)) box.push([q.x - 54, q.y + 33, q.x + 54, q.y + 56]);
  }
  if (G.boss && !G.boss.dead) { const b = G.boss; box.push([b.x - b.r - 8, b.y - b.r - 8, b.x + b.r + 8, b.y + b.r + 20], [70, 14, 320, 33]); }
  if (G.bd && G.by !== undefined && !scold()) { const a = Math.min(330, wide(G.bd[0], 15, GOT, 800) + 24) / 2; box.push([180 - a, G.by - 2, 180 + a, G.by + 30]); }
  for (const f of F) if (!f.by && !(f.w > 0) && f.l > .2) { const a = wide(f.s, f.z, GOT, 800) / 2, e = f.y + Math.min(f.l, .8) * (f.v === undefined ? -26 : f.v); box.push([f.x - a, Math.min(f.y, e) - f.z * .6, f.x + a, Math.max(f.y, e) + f.z * .6]); }
  if (ex) pts.push(...ex);
  if (G.guide && G.guide.res && helpOn()) pts.push(...G.guide.res.path);
  for (const g of G.segs) if (!g.dead) for (let i = 0; i <= 6; i++) pts.push([lerp(g.x1, g.x2, i / 6), lerp(g.y1, g.y2, i / 6)]);
  const up = tagUp(m), dn = (up ? m.y + 24 : m.y + R + 27 + gap) + hh, tp = (up ? m.y - R - 31 - gap : m.y - (m.strokes ? 24 : 29)) - hh, sd = 27 + hw;
  let best = null, bc = Infinity;
  for (const [dx, y] of [[0, dn], [0, dn + 8], [0, dn + 16], [0, tp], [0, tp - 8], [40, dn], [-40, dn], [40, tp], [-40, tp], [sd, m.y], [-sd, m.y], [75, dn], [-75, dn], [75, tp], [-75, tp], [40, dn + 16], [-40, dn + 16]]) {
    const x = clamp(m.x + dx, B + hw, W - B - hw);
    if (y < hh + 4 || y > FH - hh - 4) continue;
    let k = ex && Math.abs(dx) > 60 ? 200 : 0; // 指のお手本の文字は、線に少しかかっても、その玉のそばを優先する
    for (const r of box) k += Math.max(0, Math.min(x + hw, r[2]) - Math.max(x - hw, r[0])) * Math.max(0, Math.min(y + hh, r[3]) - Math.max(y - hh, r[1]));
    for (const p of pts) if (Math.abs(p[0] - x) < hw && Math.abs(p[1] - y) < hh) k += 90;
    if (k < bc) { bc = k; best = [x, y]; if (!k) break; }
  }
  return best || [m.x, clamp(m.y - 44, 20, FH - 20)];
}
/* 客やボスをつつくと、ぷにっとつぶれて、注文(弱点)を言いなおす。迷った時に、自分で確かめられる */
function askAgain(x, y, m) {
  if (Math.hypot(m.x - x, m.y - y) < R + 10) return false; // 玉をさわった時は、玉を優先
  const b = G.boss;
  if (b && !b.dead && Math.hypot(b.x - x, b.y - y) < b.r + 8) { sfx('boop', 0); voice(b.d.name, 95, .8, .15); buzz(8); b.pk = .45; say(`${b.d.name}「${b.d.intro}」`, b.d.tip); return true; }
  const q = G.holes.find(o => !o.done && Math.hypot(o.x - x, o.y - y) < 38);
  if (!q) { // 食べ終わった客は、ごきげんで返事をする(次の玉を引き始めると、せりふは消える)
    const e = G.holes.find(o => o.done && Math.hypot(o.x - x, o.y - y) < 38);
    if (!e) return false;
    sfx('boop', e.c); buzz(8); clearTap(); taste(e, e.atn, 4); e.pk = .45; e.st = 1.6; e.say = `この「${e.atn}」?\n${TALK[TASTE[e.atn]] && rnd() < .5 ? TALK[TASTE[e.atn]] : pick(['おいしかった!', 'あげないよ。', 'もう食べかけ。', 'のこりは、おみやげ。', 'おかわり!'])}`; // 小皿の品が何なのか、名前で分かるように
    return true;
  }
  const f = q.w.f[q.form], o = G.ms.find(a => !a.dead && a.w === q.w), kan = G.kan && !q.miss;
  sfx('boop', q.c); buzz(8); q.pk = .45; clearTap();
  if (!kan) voice(f.n, VHZ[q.c], .65, .15); // 漢字だけの注文では、読みを教えないよう、しゃべらない
  if (o && !kan) {
    for (const a of G.ms) a.hi = a === o ? T + 3 : 0;
    if (G.askM !== o) { G.askM = o; if (!G.guide || !G.guide.res || G.guide.res.m !== o) G.guide = null; } // お手本の線が出る卓では、つついた客への道を引き直す
  }
  const d = o ? o.form ^ q.form : 0, how = G.need ? `鏡に${G.need}回以上当てて${d & 2 ? '、湯気もくぐって' : ''}口へ。` : [o && porMust(o) ? 'くぐり鏡と鏡に1回ずつ当てて、口へ。' : 'その名前のまま口へ。', o && porOnly(o) ? 'くぐり鏡をくぐって、さかさまにして口へ。' : '鏡に当てて、さかさまにして口へ。', '湯気をくぐらせて口へ。', '鏡に当てて、湯気もくぐらせて口へ。'][d & 3];
  say(`${REG[q.c].n}「ほしいのは、${kan ? f.k : f.n}!」`, kan ? '1回まちがえると、札に読みも出る。' : o ? `名札が「${o.w.f[o.form].n}」の玉を、${how}` : ''); // 漢字だけの注文では、答えを言わない
  return true;
}
cv.addEventListener('pointerup', e => {
  if (!aim || aim.id !== e.pointerId) return;
  const p = pos(e), g = aim.good, held = g && T - g.t < (G.mode === 'ichi' || still() ? .16 : .05) && Math.hypot(p.x - g.x, p.y - g.y) < 10 && Math.hypot(p.x - aim.sx, p.y - aim.sy) >= 14;
  aim.x = held ? g.x : p.x; aim.y = held ? g.y : p.y; // 緑だったのに、離す瞬間に指が少しずれた時は、緑の向きのまま打つ
  const a = aimVec(), m = aim.m, far = aim.far; aim = null;
  if (G.phase !== 'aim' || paused) return;
  if (a) shoot(a.m, a.vx, a.vy);
  else if (!far && helpTap() && p.y > FY + FH + 4 && p.y < FY + FH + 76 && p.x > 0 && p.x < W) { Snd.tap(); show('pause'); } // 説明欄をタップ: この卓のしかけを確かめる(引き始めた時は、ふつうに狙える)
  else if (!far && askAgain(p.x, p.y - FY, m)) return;
  else if (!far && !m.dead && !F.some(f => f.tap)) note(m, '引っぱって、離す', '#fff', 15, 1); // 押しただけの時は、引く操作だと伝える(「おしい!」が出ていれば、入れかえる)
});
cv.addEventListener('pointercancel', e => { if (aim && aim.id === e.pointerId) aim = null; });
window.addEventListener('pointerup', () => Snd.init()); // iPhoneなどでは、指を離した時でないと音を始められない(電話のあとなども、次に指を離した時に鳴り直す)
for (const n of ['pointerup', 'pointercancel']) window.addEventListener(n, e => { if (ff === e.pointerId) { ff = null; ffp = null; } });
function carryAim() { // 玉が止まる前に引き始めていたら、離さずにそのまま狙える
  if (!ffp || G.phase !== 'aim' || aim || paused || spinT > 0) return;
  const far = Math.hypot(ffp.x - ffp.sx, ffp.y - ffp.sy) > 40, sx = far ? ffp.sx : ffp.x, sy = far ? ffp.sy : ffp.y, m = nearest(sx, sy - FY);
  if (m) { if (far) clearTap(); kb = null; aim = { m, sx, sy, x: ffp.x, y: ffp.y, id: ffp.id, far: true }; }
  ff = null; ffp = null;
}
cv.addEventListener('contextmenu', e => e.preventDefault());
let kbTold = false; // キーボードの使い方を、もう伝えたか
window.addEventListener('keydown', e => {
  if (!G || G.demo) return;
  if (e.key === 'Escape' && G.phase !== 'done') { if (e.repeat) return; /* 押したままでも、「ひとやすみ」が開いたり閉じたりをくり返さない */ if (paused && $('pause').classList.contains('on')) show(null); else if (!paused) show('pause'); return; }
  if (!paused && !e.repeat && (e.key === ' ' || e.key === 'Enter')) { // 指のタップと同じように、待ち時間を飛ばせる
    if (G.phase === 'intro') { e.preventDefault(); G.pt = Math.min(G.pt, .15); return; }
    if (G.phase === 'clear' || G.phase === 'over') { e.preventDefault(); if (G.mt > .8) G.pt = Math.min(G.pt, .2); return; }
  }
  if (paused || G.phase !== 'aim') return;
  if (e.key === 'f' || e.key === 'F') { if (!e.repeat) { Snd.init(); tenchi(); } return; }
  const ks = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Tab'];
  if (!ks.includes(e.key)) return;
  e.preventDefault(); Snd.init();
  const live = G.ms.filter(m => !m.dead);
  if (!live.length) return;
  if ((!kb || kb.m.dead) && e.repeat) return; // 題字を飛ばしたキーを押したままでも、勝手にねらい始めない
  if ((!kb || kb.m.dead) && !kbTold && !hush()) { kbTold = true; say('←→で向き、↑↓で強さ', 'スペースかEnterで打つ。Tabで、玉をかえる。'); } // キーで初めてねらった時に1回だけ。打つと、この卓のコツにもどる(shoot)
  if (!kb || kb.m.dead) { const k = G.kl; kb = k ? { m: live.includes(k.m) ? k.m : live[0], a: k.a, p: k.p } : { m: live[0], a: -Math.PI / 2, p: .7 }; return; } // kl: 前に打った向きと強さ。少し直して打ち直せる
  const st = e.shiftKey ? .01 : .045;
  if (e.key === 'ArrowLeft') kb.a -= st;
  else if (e.key === 'ArrowRight') kb.a += st;
  else if (e.key === 'ArrowUp') kb.p = clamp(kb.p + .05, 0, 1);
  else if (e.key === 'ArrowDown') kb.p = clamp(kb.p - .05, 0, 1);
  else if (e.key === 'Tab') kb.m = live[(live.indexOf(kb.m) + 1) % live.length];
  else if (!e.repeat) { const a = aimVec(); G.kl = kb; kb = null; if (a) shoot(a.m, a.vx, a.vy); }
});
function mute() { Snd.set(!Snd.on); save.mute = !Snd.on; store(); Snd.tap(); }

/* ---------- メニュー ---------- */
const OVS = ['title', 'nights', 'ichi', 'shop', 'zukan', 'pause', 'result', 'perk'];
$('title').addEventListener('pointerdown', e => { // タイトルの見本も、さわると玉がはじける
  if (!G || !G.demo || G.dn || (e.target.closest && e.target.closest('button'))) return;
  Snd.init();
  const lg = e.target.closest && e.target.closest('.logo');
  if (lg) { // 題字をさわると、くるっと1回転して「サカサ」としゃべる(さかさに読んでも、サカサ)
    if (!calm && lg.animate) lg.animate([{ transform: 'perspective(700px) rotateX(0)' }, { transform: 'perspective(700px) rotateX(360deg)' }], { duration: 750, easing: 'cubic-bezier(.3,1.2,.5,1)' });
    setTimeout(() => Snd.speak('サカサ', 215, .8, 0), 120); // 最初のタップでは、音の準備ができるまで少し待つ
    return;
  }
  const p = pos(e), y = clamp(p.y - FY, G.dt, G.db);
  G.poke = T + 2.5; G.pt = 2; G.pl = null;
  if (G.host && Math.hypot(p.x - G.host.x, p.y - FY - G.host.y) < 42) { G.host.mood = 'ok'; G.host.mt = 0; } // 常連さんにさわると笑う
  for (const m of G.ms) { const a = Math.atan2(m.y - y, m.x - p.x) + rnd(-.2, .2), v = clamp(950 - Math.hypot(m.x - p.x, m.y - y) * 1.6, 380, 900); m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.cnt = 0; }
  burst(clamp(p.x, 20, W - 20), y, 16, '#ffe39a', 220); Snd.shot(.6);
});
function gimmicks() { // いまの卓にあるしかけだけを、1行ずつ説明する(「ひとやすみ」用。全部を覚えていなくても遊べるように)
  if (!G || G.demo) return [];
  const has = k => G.segs.some(s => !s.dead && s.k === k), o = [];
  if (G.boss) o.push(`${G.boss.d.name}: ${G.boss.d.tip}`);
  if (G.dots.length) o.push('湯気: くぐると点々がつく。もう一度で取れる');
  if (G.por.length) o.push('くぐり鏡: 同じ色へ出る。出る時に1回さかさま');
  if (G.wind.length) o.push('風: おもての玉は金、さかさの玉は紫の矢印へ');
  if (G.segs.some(s => !s.dead && (s.rot || s.mx))) o.push('動く鏡: 点線は、鏡の動きも計算ずみ');
  if (has('c')) o.push('ひびの鏡: 1回で割れる');
  if (has('n')) o.push('号外の紙: 1回さえぎって、やぶれる');
  if (G.goo.length && !G.boss) o.push('紫のぬめり: 上では玉が遅くなる'); // ボスの墨だまりは、上のボスの行(tip)に書いてある
  if (G.holes.some(q => !q.done && (q.tip || q.one))) o.push('黄色い札: 条件をみたすとチップがもらえる');
  if (G.ms.some(m => !m.dead && m.w.pal)) o.push('金色の玉: 回文。何度反射しても変わらない');
  if (G.kan && G.holes.length) o.push('漢字だけの注文: 1回まちがえると、読みも出る');
  if (kiOn()) o.push('天地返し: 満タンで押すと、玉が全部さかさま');
  return o;
}
let backTo = 'title', keyed = false;
window.addEventListener('keydown', e => {
  keyed = true;
  if (e.key !== 'Escape' || e.repeat) return;
  closeBig();
  const id = ['nights', 'ichi', 'shop', 'zukan'].find(o => $(o).classList.contains('on')); // PC: 一覧の画面は、Escでも「もどる」
  if (id) $(id).querySelector('.back').click();
}, true);
window.addEventListener('pointerdown', () => { keyed = false; }, true);
function show(id) {
  paused = !!id; aim = null; ff = null; ffp = null; closeBig();
  for (const o of OVS) $(o).classList.toggle('on', o === id);
  if (id === 'title') { if (!G || !G.demo) startDemo(); titleInfo(); demoArea(); }
  if (id === 'pause') { pauT = performance.now(); const ps = perkNames(); $('pkn').textContent = ps.length ? `いまのお札: ${ps.join('、')}` : '';
    const l = gimmicks(), t = l.length ? l : ((G && tipNow()) || []).filter(Boolean); // 長い説明のかわりに、いまの卓に関係することだけを出す
    $('ptip').innerHTML = `<b>この卓の${l.length ? 'しかけ' : 'コツ'}</b>${t.map(s => `<span>${s}</span>`).join('')}`; $('ptip').style.display = t.length ? '' : 'none';
    $('pmore').open = false;
    const s = G && G.mode !== 'ichi' ? '<small>ここまでのかせぎは残る</small>' : '';
    const ic = !!G && G.mode === 'ichi'; // 一撃の間は、外れるたびに元の形にもどるので、「やり直す」のかわりに、ほかの問題へ移れるようにする
    $('pretry').dataset.a = ic ? 'ichi' : 'retry'; $('pretry').innerHTML = ic ? '問題をえらぶ' : '最初からやり直す' + s; }
  if (id === 'title' || id === 'result') { // 買える強化がある時は、工房のボタンで知らせる
    const can = UPS.some(u => up(u.id) < u.c.length && save.g >= u.c[up(u.id)]);
    const need = Math.min(...UPS.filter(u => up(u.id) < u.c.length).map(u => u.c[up(u.id)] - save.g)), s = can ? '強化できる!' : Number.isFinite(need) ? `あと${need}G` : '全部完成'; // 次の強化までの近さ
    $('shopn').textContent = s;
    $('rshop').innerHTML = `工房<small>${s}</small>`;
    if (id === 'result' && G && !G.demo) { const e = $('rcont').querySelector('small'); if (e) e.textContent = e.textContent.replace(/ハート\d+コ/, `ハート${contH()}コ`); } // 工房からもどった時に、買ったハートの分を書き直す
    const nw = Object.keys(save.nw).length; // まだ図鑑で見ていない言葉があれば、その数を知らせる
    $('zukann').textContent = $('rzukan').textContent = nw ? `新しい言葉${nw}` : `${seenCount()}/${FORM_TOTAL}語`;
  }
  if (id === 'nights') nightList();
  if (id === 'ichi') ichiList();
  if (id === 'shop') shopList();
  if (id === 'zukan') zukanList();
  if (id && keyed) { const b = Array.from($(id).querySelectorAll('.btn.main, .fuda')).find(e => e.offsetParent !== null || e.getClientRects().length); if (b) b.focus(); } // キーボードで遊んでいる時は、Enterですぐ次へ進める
}
const contH = () => 2 + Math.max(0, 3 + up('heart') - G.maxH); // 「この卓からつづける」のハートの数。負けたあとに工房で「予備のハート」を買ったら、その分もすぐ足す
const starSum = () => NIGHTS.reduce((a, n, i) => a + (cleared(i) ? save.n[i].st : 0), 0);
const nextNight = () => { // まだの夜。全部終わったら、★がいちばん足りない夜
  for (let i = 0; i < NIGHTS.length; i++) if (!cleared(i)) return i;
  if (starSum() >= NIGHTS.length * 3) return NIGHTS.length - 1;
  let b = 0; NIGHTS.forEach((n, i) => { if (save.n[i].st < save.n[b].st) b = i; });
  return b;
};
function titleInfo() {
  const n = nextNight();
  const lack = cleared(n) ? 3 - save.n[n].st : 0;
  $('nextn').textContent = `第${n + 1}夜 ${NIGHTS[n].name}${lack ? ` / のこりの★ あと${lack}つ` : achCount() ? ` / 腕前: ${rank()}` : ''}`;
  const ic = Object.keys(save.ic).length;
  $('title').classList.toggle('new', !cleared(0) && !save.fin && !ic); // はじめての人には「開店する」を主役に
  $('nightn').textContent = `★ ${starSum()}/${NIGHTS.length * 3}`;
  $('title').classList.toggle('nomis', !misOpen());
  { const nx = today().find(m => !save.mis.ok[m[0]]); $('misn').textContent = nx ? `今日のお品書き ${misDone()}/3 つぎは: ${nx[1]}` : '今日のお品書き、完売!'; }
  $('ichin').textContent = save.day.d === ymd(new Date()) || !ic ? (ic ? `${ic}/${PZN}問` : '1打だけの詰めビー玉') : '今日の一問が届いた';
  $('endb').disabled = !cleared(0);
  $('bestn').textContent = cleared(0) ? (save.best ? `最高 ${save.best.toLocaleString()}点` : 'どこまで続くか') : '第1夜クリアで開放';
}
function nightList() {
  const l = today();
  $('nlist').innerHTML = (misOpen() ? `<div class="card"><span class="ic">品</span><span class="t"><b>今日のお品書き ${misDone()}/3</b>${l.map(m => `<p>${misLine(m)}</p>`).join('')}</span></div>` : '') + NIGHTS.map((n, i) => {
    const r = save.n[i], open = i === 0 || cleared(i - 1), st = r ? r.st : 0;
    return `<button class="card" data-a="night" data-i="${i}" ${open ? '' : 'disabled'}><span class="ic">${'一二三四五六七八'[i]}</span><span class="t"><b>${open ? n.name : '???'}</b><p>${open ? n.sub : `第${i}夜をクリアすると開く`}</p>${st && st < 3 ? `<p><b style="font-size:12.5px">${st === 2 && r.s < n.goal ? `★3つまで 得点あと${(n.goal - r.s).toLocaleString()}` : `★3つ: ハートを減らさず${n.goal.toLocaleString()}点`}</b></p>` : ''}</span><span class="r"><span class="st">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span><br>${r ? r.s.toLocaleString() : ''}</span></button>`;
  }).join('');
}
function ichiList() {
  const t = ymd(new Date()), done = save.day.d === t, open = Object.keys(save.ic).length + 3; // 3問先まで開いているので、詰まっても進める
  let h = '', nx = -1; // nx: つぎに挑む問題。まだの問題がなければ、金でない問題
  for (const lim of [1, 3]) for (let i = 0; i < PZN && nx < 0; i++) if ((save.ic[i] || 0) < lim) nx = i;
  for (let i = 0; i < PZN; i++) { const m = save.ic[i] || 0; h += `<button class="pz${i === nx ? ' nx' : ''}" data-a="pz" data-i="${i}" ${i < open || m ? '' : 'disabled'} aria-label="第${i + 1}問 ${['未正解', '銅', '銀', '金'][m]}">${i + 1}<i class="${m ? 'm' + m : ''}"></i></button>`; }
  $('ilist').innerHTML = `<button class="card" data-a="pz" data-i="${DAY + t}"><span class="ic">日</span><span class="t"><b>今日の一問</b><p>${done ? `正解ずみ。${save.day.s}日つづけて成功中` : '毎日かわる問題。正解で最大120G'}</p></span><span class="pr ${done ? 'no' : ''}">${done ? '済' : '挑戦'}</span></button>${open > 3 ? `<p class="rest" style="padding:0">${[3, 2, 1].map(v => `${['', '銅', '銀', '金'][v]} ${Object.values(save.ic).filter(m => m === v).length}`).join(' / ')}(全${PZN}問)</p>` : ''}<div class="grid">${h}</div>`;
  const el = $('ilist'), b = el.querySelector('.nx'); // つぎの問題が、はじめから見えるように
  el.scrollTop = b ? Math.max(0, b.getBoundingClientRect().bottom - el.getBoundingClientRect().top + el.scrollTop - el.clientHeight + 80) : 0;
}
function portrait(i, mood, g, atn, re) { // 常連さんの似顔絵。re=まちがい方(sick なら困り目)。mood=表情 g=手前にそえる品の絵 atn=食べた品の名前(顔つきが変わる)
  const k = document.createElement('canvas'), c0 = c, G0 = G;
  k.width = k.height = 124;
  try {
    c = k.getContext('2d'); G = { ms: [] }; c.translate(62, 66); c.scale(1.18, 1.18); drawHole({ x: 0, y: 0, c: i, eyes: REG[i].e, mood: mood || (save.vis[i] ? 'ok' : 'wait'), mt: 9, ph: 0, atn, re });
    if (g) { c.translate(31, 28); c.rotate(mood === 'bad' ? .5 : -.12); circ(0, 0, 18, '#fff8e2'); c.lineWidth = 2; c.strokeStyle = mood === 'bad' ? '#c8452f' : '#d9a94a'; c.stroke(); glyph(g, 0, 0, 24); }
  } finally { c = c0; G = G0; }
  return k;
}
function regList() {
  const el = $('zlist'); el.innerHTML = '';
  REG.forEach((r, i) => {
    const v = save.vis[i] || 0, l = love(i), nx = [4, 12, 30][l], d = document.createElement('div');
    d.className = 'card';
    d.innerHTML = `<span class="t"><b>${r.n}</b><p>${r.p}</p><p>${LOVE[l]}${l ? `(得点+${l * 5}%)` : ''}${nx ? ` / あと${nx - v}回で「${LOVE[l + 1]}」` : ''}</p>${STORY[i].slice(0, l).map(s => `<p class="tale">「${inq(s)}」</p>`).join('')}</span><span class="r">${v}回<br>来店</span>`;
    d.insertBefore(portrait(i), d.firstChild); el.appendChild(d);
  });
  el.scrollTop = 0;
}
function clothList() {
  const el = $('zlist'), n = seenCount(); el.innerHTML = '';
  CLOTH.forEach((s, i) => {
    const ok = n >= s[0], on = (save.skin | 0) === i, b = document.createElement('button');
    b.className = 'card'; b.dataset.a = 'skin'; b.dataset.i = i; b.disabled = !ok;
    b.innerHTML = `<span class="t"><b>${ok ? s[1] : '???'}</b><p>${ok ? s[2] : `図鑑を${s[0]}語うめると使える(あと${s[0] - n}語)`}</p></span><span class="pr ${on || !ok ? 'no' : ''}">${on ? '使用中' : ok ? '敷く' : '未入荷'}</span>`;
    b.insertBefore(clothPic(i), b.firstChild); el.appendChild(b);
  });
}
function achList() {
  const n = achCount(), nx = RANKS.find(r => r[0] > n), el = $('zlist');
  el.innerHTML = `<div class="card"><span class="ic">位</span><span class="t"><b>店主の腕前: ${rank()}</b><p>称号 ${n}/${ACH.length}${nx ? ` / あと${nx[0] - n}個で「${nx[1]}」` : n < ACH.length ? ' / 最高位!' : ' / すべて達成!'}</p></span></div>`
    + ACH.map(a => { const ok = save.ach[a[0]]; return `<div class="card" ${ok ? '' : 'style="opacity:.6"'}><span class="ic">${ok ? '印' : '?'}</span><span class="t"><b>${a[1]}</b><p>${a[2]}</p></span><span class="pr ${ok ? '' : 'no'}">${ok ? '達成' : a[3] + 'G'}</span></div>`; }).join('');
  el.scrollTop = 0;
}
function shopList() {
  $('gold').textContent = `${save.g.toLocaleString()}G`;
  $('slist').innerHTML = UPS.map((u, i) => {
    const l = up(u.id), max = l >= u.c.length, pr = u.c[l], can = !max && save.g >= pr;
    return `<button class="card" data-a="buy" data-i="${i}"><span class="ic">${u.g}</span><span class="t"><b>${u.name}</b><p>${u.d}${u.id === 'aim' && !l ? '。はじめの1つにおすすめ' : ''}</p><span class="st">${'●'.repeat(l)}${'○'.repeat(u.c.length - l)}</span></span><span class="pr ${can ? '' : 'no'}">${max ? '完成' : pr + 'G'}</span></button>`;
  }).join('');
}
let zNew = {}; // 図鑑を開いた時に「新」の印をつける言葉
function zukanList(tab) {
  if (tab === undefined) { zNew = save.nw; save.nw = {}; store(); }
  document.querySelectorAll('.tab').forEach((b, i) => { b.classList.toggle('on', i === (tab || 0)); if (i === 3) b.style.display = seenCount() >= CLOTH[1][0] ? '' : 'none'; }); // 「もよう」は、はじめの1枚が手に入ってから出す(読むものを減らす)
  $('zcount').textContent = `${seenCount()}/${FORM_TOTAL}`;
  if (tab === 2) { achList(); return; }
  if (tab === 3) { clothList(); return; }
  if (tab) { regList(); return; }
  const cell = (f, w) => (save.seen[f.n] ? `<div data-v="${f.n}">${zNew[f.n] ? '<i class="nw">新</i>' : ''}<div class="gl">${ICO.has(f.g) ? `<canvas width="76" height="76" data-g="${f.g}"></canvas>` : f.g}</div><b>${f.n}</b><span>${f.k !== f.n ? f.k : '&nbsp;'}${save.seen[f.n] > 1 ? ' お届け済' : ''}</span><p>${f.d}</p></div>` : `<div class="un"><div class="gl">?</div><b>???</b><span>${w.hard ? '無限営業で出る' : 'まだ見ていない'}</span></div>`);
  const known = w => (save.seen[w.f[0].n] ? 1 : 0) + (save.seen[w.f[1].n] ? 1 : 0);
  const fresh1 = w => (zNew[w.f[0].n] || zNew[w.f[1].n] ? 1 : 0); // 新しい言葉を、いちばん上に
  const all = BOOK.slice().sort((a, b) => fresh1(b) - fresh1(a) || a.i - b.i), rest = all.filter(w => !known(w)), hid = rest.slice(3), late = hid.filter(w => w.hard).length; // 「???」は3組だけ見せて、残りは数で伝える
  $('zlist').innerHTML = (all.some(known) && Snd.on ? '<p class="rest" style="padding:0">絵をさわると、名前を読みあげる</p>' : '') + all.filter(known).concat(rest.slice(0, 3))
    .map(w => (w.pal ? `<div class="pair pal">${cell(w.f[0], w)}</div>` : `<div class="pair">${cell(w.f[0], w)}<div class="mir"></div>${cell(w.f[1], w)}</div>`)).join('')
    + (hid.length ? `<p class="rest">まだ見ていない組が、ほかに${hid.length}${late ? `<br>うち${late}組は、無限営業だけに出る` : ''}</p>` : rest.length ? '' : '<p class="rest">ここが図鑑の終わり。さかさに読めば、はじまり。</p>');
  $('zlist').querySelectorAll('canvas[data-g]').forEach(k => ICO.draw(k.getContext('2d'), k.dataset.g, 38, 38, 68));
  $('zlist').scrollTop = 0;
}
document.addEventListener('click', e => {
  const v = e.target.closest && e.target.closest('[data-v]'); // 図鑑の言葉: さわると名前を読む。となりをさわれば、さかさまに聞こえる
  if (v) { Snd.init(); Snd.speak(v.dataset.v, +v.dataset.b || (v.previousElementSibling ? 270 : 215), .8, 0, !!v.dataset.q); if (!calm && v.animate) v.animate([{ transform: 'none' }, { transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); return; }
  const b = e.target.closest && e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  if ($('result').classList.contains('on') && performance.now() - resT < 550) return; // 待ち時間を飛ばす連打で、結果を見ないまま次へ進んでしまうのを防ぐ
  if ($('pause').classList.contains('on') && performance.now() - pauT < 350) return; // 説明欄をタップした指が、開いたばかりの画面のボタンまで押してしまうのを防ぐ
  Snd.init();
  const a = b.dataset.a, i = +b.dataset.i;
  if (a !== 'buy') Snd.tap();
  if (a === 'start') startRun('night', nextNight());
  else if (a === 'endless') startRun('endless');
  else if (a === 'night') startRun('night', i);
  else if (a === 'ichi') { backTo = 'title'; show('ichi'); }
  else if (a === 'perk') takePerk(i);
  else if (a === 'pz') startRun('ichi', i);
  else if (a === 'ztab') zukanList(i);
  else if (a === 'skin') { save.skin = i; store(); clothList(); }
  else if (a === 'next') startRun('night', NIGHTS[i] ? i : nextNight()); // 行き先は、結果画面を出す時に決めてある(finish の rnext)
  else if (a === 'retry') { // 途中でやり直す時も、先にかせぎと記録を残す
    if (quitting() && wonNow()) { G.ti++; finish(true); return; }
    const q = quitting(), nb = q && G.mode === 'endless' && G.score > G.sb, gain = q ? bank() : 0;
    startRun(G.mode, G.night);
    if (gain) { float(180, 350, `${nb ? '最高点を更新! ' : ''}かせぎ +${gain}G`, '#ffd76f', 17); const f = F[F.length - 1]; f.l = f.ml = 2.2; }
  }
  else if (a === 'cont') { toasts = toasts.filter(q => !q.r); G.hearts = contH(); G.maxH = 3 + up('heart'); G.score = Math.floor(G.score / 2); G.earn = 0; G.paid = payOf(G.score); /* 半分にした得点までは支払いずみ。ここから先の得点は、ちゃんとかせぎになる */ G.goalOk = G.goalOk && G.score >= G.goal; G.combo = 0; G.missed = true; G.wrong = []; G.news = 0; G.got = null; G.cured = true; G.ctN = G.nog === G.key && !G.boss ? 2 : G.ctI === G.ti ? G.ctN + 1 : 1; G.ctI = G.ti; /* 同じ卓からつづけた回数(loadTable) */ loadTable(); G.fail = 1; /* 負けた卓のやり直しなので、あと1回しくじれば、お手本の線や「動きを止める」助けが出る(ボスも、打数切れ1回で息切れする) */ if (!G.boss) G.sub = G.res ? '店主が、やさしい卓に入れかえた' : '今度は、店主の助けが早く出る'; show(null); }
  else if (a === 'big') openBig();
  else if (a === 'unbig') closeBig();
  else if (a === 'copy') copyText((G && G.share) || '', b);
  else if (a === 'resume') show(null);
  else if (a === 'title') {
    // 無限営業を途中でやめても、かせぎと記録は残す
    if (quitting() && wonNow()) { G.ti++; finish(true); return; } // ボスをたおした直後にやめても、クリアの記録と★を残す
    if (quitting()) { if (G.mode === 'endless') { finish(false); return; } bank(); }
    // 結果画面から開いた時は、結果画面へもどる
    if (backTo === 'result' && b.classList.contains('back') && G && !G.demo) { backTo = 'title'; show('result'); } else { backTo = 'title'; show('title'); }
  } else if (a === 'buy') {
    const u = UPS[i], pr = u.c[up(u.id)];
    if (pr && save.g >= pr) { save.g -= pr; save.up[u.id] = up(u.id) + 1; store(); Snd.buy(); shopList(); } else Snd.block();
  } else if (a === 'nights' || a === 'shop' || a === 'zukan') { backTo = $('result').classList.contains('on') ? 'result' : 'title'; show(a); }
});
document.addEventListener('visibilitychange', () => {
  Snd.sleep(document.hidden);
  bgk = ''; idleT = 0; // ほかのアプリから戻った時に、覚えておいた卓の絵が端末に消されていても、作り直して出す
  if (document.hidden) keepNow();
  if (document.hidden && G && !G.demo && !paused && G.phase !== 'done') show('pause');
});
window.addEventListener('pagehide', keepNow);

/* ---------- 開始 ---------- */
Snd.set(!save.mute);
let lastT = 0, warned = false, bad = 0; // bad: エラーが何コマつづいているか
function guard(f, dt) { // 片方でつまずいても、もう片方は動かす。描画の設定がくずれたまま残らないよう、画面も作り直す
  try { f(dt); return true; } catch (e) {
    if (!warned) { warned = true; console.warn('エラーから復帰', e); }
    c = cv.getContext('2d'); resize();
    return false;
  }
}
/* 端末の速さを見て、遅い時だけ軽い表示(light)に切りかえる。遊び方・当たり方・速さは変わらない(見た目だけ)。
   1コマの間が平均36ミリ秒より長いか、22ミリ秒より長くて計算と描画に9ミリ秒より多くかかる状態が、2.5秒つづいた時。
   省エネ設定などで、はじめから1秒30コマに決められている端末(約33ミリ秒で、計算は軽い)では切りかえない。
   ちらつかないよう、いちど切りかえたら、とじるまで元にもどさない */
let gapA = 16, workA = 4, slowT = 0, work = 0, turn = 0; // gapA, workA: 1コマの間と、計算・描画にかかった時間の、ならした値(ミリ秒)
function pace(gap) {
  if (light || T < 3 || !(gap > 0) || gap > 250) return; // 起動した直後と、別のアプリから戻った時は数えない
  gapA += (gap - gapA) * .05; workA += (work - workA) * .05;
  slowT = gapA > 36 || (gapA > 22 && workA > 9) ? slowT + gap : 0;
  if (slowT > 2500) { light = true; resize(); }
}
function loop(t) {
  const gap = t - lastT, dt = clamp(gap / 1000, 0, .05); lastT = t;
  pace(gap); // 画面を作り直すことがあるので、描く前に見る(消えたままのコマを作らない)
  bgMs = 0;
  const t0 = performance.now(), a = guard(update, dt);
  if (!a && G && !G.demo && G.phase === 'done' && !paused) guard(() => show('title')); // 営業は終わったのに、結果画面を出す途中でつまずいた時。かせぎは保存ずみなので、タイトルへ進める(何も押せない画面で止まらない)
  idleT = paused && G && !(G.demo && $('title').classList.contains('on')) ? idleT + dt : 0;
  const rest = idleT > 1.2 && (turn = (turn + 1) % 4) > 0; // 一覧・ひとやすみ・結果の画面のうしろでは、4コマに1回だけ描く(電池と熱の節約)
  const b = rest || guard(render);
  work = performance.now() - t0 - bgMs; // 裏の計算の分は引く(1秒30コマの省エネ設定の端末を、裏の計算のせいで「遅い」と見まちがえないように)
  bad = a && b ? (rest ? bad : 0) : bad + 1;
  if (bad > 45 && G && !G.demo) { // 直らない時は、かせぎを残してタイトルへもどる(遊べない画面で止まらない)
    bad = 0;
    guard(() => { if (G.mode !== 'ichi' && G.phase !== 'done') bank(); });
    guard(() => show('title'));
  }
  requestAnimationFrame(loop);
}
const auto = DEV && location.hash.startsWith('#play');
if (!DEV || auto) {
  show('title');
  requestAnimationFrame(loop);
}
if (DEV) { /* 開発用。ふだんの遊びでは読みこまない。保存もしない(store)
  #check … 全部の卓が、打数の中で解けるかを試し打ちで調べる。#check=w1,w2 なら、その卓だけ。#check=boss なら、ボスだけ
  #play=1 … 第1夜を、本番の画面のまま自動で遊ぶ。#play=1,boss / #play=1,win / #play=1,lose なら、ボス戦・勝ち・負けの結果画面へ早く進む */
  save.up = {}; // 強化なしの、いちばんきびしい条件で調べる
  window.SKDEV = { set: g => { G = g; }, get: () => G, resting: () => paused || spinT > 0, save, startRun, loadTable, helpOn, shoot, trial, mkSeg, mkDot, mkMarble, moveSeg, solve, NIGHTS, LAY, EXTRA, BOSSES, phys, bossAt, bossSp, orbR, bounceOff, isMir, vel, HURT };
  const s = document.createElement('script'); s.src = 'check.js'; document.body.appendChild(s);
}
})();
