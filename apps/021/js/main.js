'use strict';
/* 進行・物理・入力 */

const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d');
const L = { vw: 390, H: 660, sc: 1, top: 460, base: 460, plate: 634, max: 4, spoon: 172, safe: 390, dpr: 1, q: 2 }; // q：絵の 細かさの 上限  top：いまの プリンの 頭  base：ふだんの 高さ（resize と pudTop）
const LIFT = 44, SKY_MIN = 284; // LIFT：1時間目に プリンが せのびする 高さ  SKY_MIN：いちばん上の 屋根が これより 上に いかないように する
const WN = 25;
const CALM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); // 動きを へらす設定の人には 画面を ゆらさない
let S = null;

/* ---------- セーブ（スコアと図鑑だけ） ---------- */
const KEY = 'purin-kousha-021';
let SAVE = { best: 0, bestF: 0, endless: 0, endlessF: 0, clears: 0, seen: {}, muted: false };
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') SAVE = Object.assign(SAVE, d); } catch (e) {}
['seen', 'pairs', 'goods', 'puds', 'aw', 'heard', 'tot', 'mini'].forEach(k => { if (!SAVE[k] || typeof SAVE[k] !== 'object') SAVE[k] = {}; });
['plays', 'drop', 'eat', 'cont'].forEach(k => { SAVE.tot[k] = Number(SAVE.tot[k]) || 0; });
SAVE.days = Number(SAVE.days) || 0;
const BESTS = { story: ['best', 'bestF'], endless: ['endless', 'endlessF'], daily: ['dBest', 'dBestF'], night: ['nBest', 'nBestF'] };
SAVE.unit = Math.max(0, Math.floor(Number(SAVE.unit) || 0)); SAVE.puds.custard = 1;
SAVE.album = (Array.isArray(SAVE.album) ? SAVE.album : []).filter(a => a && Array.isArray(a.l)).slice(0, 12);
function pud() { return PUDS.find(p => p.id === SAVE.pud && SAVE.puds[p.id]) || PUDS[0]; }
const goods = id => Math.max(0, Math.min(3, Number(SAVE.goods[id]) || 0));
function scoreMul() { return (S.fever > 0 ? 2 : 1) * (1 + pk('rush') * 0.6) * pud().score * (S.day && S.day.score || 1) * (S.mode === 'night' ? 1.5 : 1); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch (e) {} }

/* ---------- 状態 ---------- */
function fresh(mode) {
  return {
    st: 'title', mode: mode || 'story', t: 0, paused: false, phase: 'none',
    period: 1, pd: PERIODS[1], placed: 0, goal: 0, time: 0, score: 0, showScore: 0, floors: 0, log: [],
    rooms: [], sink: 0, a: 0, av: 0, s: 0, sv: 0, sq: 0, sqv: 0, w: new Float32Array(WN), wv: new Float32Array(WN),
    sleep: 100, maxSleep: 100, minSleep: 100, flash: 0, combo: 0, maxCombo: 0, perfects: 0, misses: 0,
    item: null, itemT: 0, wait: 0, ph: 0, spx: 0, spv: 0, tilt: 0, fall: null, last: '', headNext: false, grow: false,
    debris: [], kids: [], parts: [], pops: [], queue: [], banner: null, shake: 0,
    talk: 0, talkI: 0, talkRoom: null, quiet: 0, say: null, sayT: 5, zT: 0, lid: 0, nade: 3,
    run: null, runN: 1, runC: 0, gimT: 3, gimN: 1, singD: 0, boss: null, topT: 0, perks: {}, wakeT: 0, woke: false, sky: 0.5, hint: 0, stroked: false,
    songAt: 0, songLines: null, songI: -1, songB: -1, phT: 0,
    crisis: null, saved: false, nap: 0, lunch: null, full: 0, ending: null,
    table: PERIODS, day: null, rr: Math.random, slept: 0, dream: null, dreamN: 0, eat: 0, dark: 0, runT: 3,
    hold: null, holdQ: 0, next: null, cut: null, pairs: [], newPairs: 0, guide: 0, keep: 0, mat: 0, lag: 0, sew: 0, deep: 0,
    newbie: false, info: null, pickN: 0, slipT: 0, slowK: 0,
    fever: 0, fevers: 0, fk: 0, zz: 0, zzT: 0, why: {}, bossKind: '', from: 1, stop: 0, clean: null, swept: 0,
    redo: null, slip: 0, mile: 0, sw: null,
    early: 0, slow: 0, warnT: 0, warnK: 0, warnP: false, calmT: -9, count: 1, redrew: false, dealt: [],
    les: null, stir: 0, gloom: 0, rest: 0,
    demo: null, diary: [], chat: null, chatT: 5, beat: 0,
    low: 0, lowT: 0, back: 0, gh: 1, ghT: 0,
    near: '', fly: 0, gar: 0, garP: null, tagK: 0, punch: 0, ow: 0, petT: 0, pm: 0, zp: 0, marks: {}, mark: null, hana: 0, deepN: 0, flyB: 0, br: 0,
    wakeSay: '', talkS: 0, roofK: 0, face: null, peekT: 0, peek: 0,
    propK: '', propT: 0, blK: 0, tb: null, capX: 0, capW: 0, bz: 0, dpA: 0, dpN: 0, dpT: 0, dpX: null,
    guest: undefined, flagT: 0, flagK: 0, opened: false, stuck: 0, bird: null, birdT: 3, dent: 0, soft: 0, unread: {}, lock: 0, rang: 0
  }; // lock：連打する 場面の あと、すぐには 落とせない 秒数
}
let POSTER = null; // 学校案内の画像に のせる中身
let CONT = null; // 途中の時間目から やり直すための控え
S = fresh();
const isFirst = () => !SAVE.tot.plays && !SAVE.best && !SAVE.endless;
const shopOn = () => SAVE.tot.plays >= 2; // 単位と 購買部・日替わり。1回目の 通知表と タイトルには 出さない（単位は たまっている）
const DRILL = 3; // 1時間目が れんしゅうなのは、はじめの 3回の 登校まで。4回目からは 1時間目も 本番（チャイムが 鳴り、くずれる）
const drill = () => S.mode !== 'night' && visits() < DRILL;
const easy = () => S.period === 1 && drill();
const chipsOn = () => !(S.newbie && S.period < 4); // とっておき・つぎ。はじめての登校では 4時間目から（2時間目は チャイム、3時間目は 目覚まし時計だけ おぼえる）
const firstPick = () => S.newbie && S.period === 1; // はじめての 校則えらび：やさしい校則だけ・ひきなおし なし
const plain = () => S.newbie && S.period === 2; // はじめての登校の 2時間目：読ませるのは「あと○部屋」「チャイム」「失敗の 助言」だけ。部屋の 説明・寝言・地下の お知らせなどは 3時間目から
const PLAIN_ROOMS = ['class', 'gym', 'library', 'nurse', 'toilet', 'rabbit', 'pool', 'music', 'sewing', 'club']; // はじめての登校の 3時間目までに 出す 部屋。寝がえり・次が 大きいなど、よしあしの ある 部屋は、「とっておき」で えらべる ように なる 4時間目から（下の MORE_ROOMS）。3時間目は 目覚まし時計だけを おぼえる
const MORE_ROOMS = ['kitchen', 'science', 'head', 'art', 'staff', 'stair']; // はじめての登校の 4時間目から ふえる 部屋。のこりの 6つ（放送室・パソコン室・開かず・屋上・天文台・体育倉庫）は 2回目の 登校から。「とっておき」を おぼえる ときに、新しい 部屋を いちどに 12も 出さない
const roomOk = k => !S.newbie || PLAIN_ROOMS.indexOf(k) >= 0 || (chipsOn() && MORE_ROOMS.indexOf(k) >= 0); // いま スプーンに 出してよい 部屋か
const visits = () => Math.max(0, SAVE.tot.plays - SAVE.tot.cont); // 新しい 遊びを 出す 順番に つかう 登校の 回数。はじめての登校の「○時間目から」は つづきなので 数えない（次の登校で いちどに ふえないように）
const FAR = 4; // ここまで 行けたら「はじめての登校」は おわり
const passed = () => SAVE.clears > 0 || (Number(SAVE.far) || 0) >= FAR;
const rookie = () => visits() < 1 && !passed(); // 早く 起こしてしまった 人には、次も「はじめての登校」と 同じ 順番で 少しずつ 見せる
const teach = () => easy(); // れんしゅうの 目印を 出すか
const pk = id => S.perks[id] || 0;
const lateN = () => S.mode === 'endless' ? Math.max(0, S.period - 6) : 0; // 放課後の 6時間目を すぎた 時間の数。校則が ふえても 終わりが くるように、だんだん きびしくする
function after(t, fn) { S.queue.push({ t: t, fn: fn }); }

/* ---------- 画面サイズ ---------- */
function resize() {
  const w = Math.max(200, window.innerWidth), h = Math.max(200, window.innerHeight);
  L.dpr = Math.min(L.q, window.devicePixelRatio || 1);
  cv.width = Math.round(w * L.dpr); cv.height = Math.round(h * L.dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  L.sc = Math.min(w / 390, h / 640);
  L.vw = w / L.sc; L.H = h / L.sc;
  L.base = L.H - clamp(L.H * 0.305, 196, 250); // ふだんの プリンの 頭の 高さ。空・丘・道具は いつも これが もと（プリンが のびても 動かない）
  L.plate = L.H - 26;
  L.max = clamp(Math.floor((L.base - SKY_MIN) / RH + 0.01), 3, 5); // 屋根の上に お知らせの文字が 入る 高さを のこす
  perkFit(h);
  L.top = pudTop();
  L.safe = Math.min(L.vw, 430);
}
// 校則えらびの 画面と、うしろの 絵の あわせかた（数字は index.html の #perk .in と おなじ 計算。375：見出しから 3枚めの カードの 下まで）
// L.hud：見出しの 上に 点数と ねむりゲージが ぜんぶ 入る 高さか。入るときは 明るく 見せて、「ねむりが ふえる」などを えらぶ 手がかりに する。入らない 低い 画面では、見出しに かさなるので 出さない
// L.show：カードの 下に いちばん下の 教室が まるごと 見える 高さか（pudTop）
function perkFit(h) {
  const pad = clamp((h - 539) / 2, 10, 110), hb = 76 * L.sc, p = $('perk');
  L.hud = pad >= hb + 20; L.show = L.base * L.sc - pad - 375 >= RH * L.sc - 4; // RH：部屋の 高さは 画面で かわる（data.js）
  p.classList.toggle('hud', L.hud); p.style.setProperty('--hb', hb.toFixed(1) + 'px');
}
// 1時間目は 校舎が まだ 低くて 小さく 見えるので、プリンが せのびを して、校舎を 画面の まんなかへ もちあげる。2時間目が はじまると、校舎の 重みで ふだんの 高さに もどる。
// 階が ふえても 屋根の 上の 空きが SKY_MIN より せまく ならない 分だけ のびる（いちばん 低い 画面では のびない）
// 校則えらびに なったら、2時間目を 待たずに もどす。のびたままだと、カードの 下から 教室と 生徒の 切れはしだけが のぞいて ゴミに 見えた
function pudTop() { return S && S.st !== 'title' && S.period === 1 && !(L.show && shownId === 'perk') ? Math.max(L.base - LIFT, Math.min(L.base, SKY_MIN + L.max * RH + 6)) : L.base; }
window.addEventListener('resize', resize);
resize();

/* ---------- プリンと校舎の位置 ---------- */
function surfY() { return L.top + S.sq + Math.sin(S.t * 1.5) * 2.5; }
function waveAt(x) { const u = clamp((x / 125 + 1) / 2, 0, 1) * (WN - 1), i = Math.min(WN - 2, Math.floor(u)); return lerp(S.w[i], S.w[i + 1], u - i); }
function poke(x, v) {
  const c = clamp((x / 125 + 1) / 2, 0, 1) * (WN - 1);
  for (let i = 0; i < WN; i++) { const d = i - c; S.wv[i] += v * Math.exp(-d * d / 6); }
}
function roomPos(i) {
  const r = S.rooms[i], h = i * RH - S.sink, hh = Math.max(0, h);
  const k = S.a * (0.6 + 0.4 * hh / 200), deep = clamp(1 + Math.min(0, h) / 150, 0.2, 1); // 深く沈むほど動かない
  const rot = S.a * (0.6 + 0.8 * hh / 200) * deep;
  return { x: r.x + S.s * deep + k * hh, y: surfY() - h + slopeY(rot, r.x - baseX()), rot: rot, h: h };
}
// かたむいた 屋根の 上で 横に ずれている 部屋は、その 坂の ぶんだけ 上下に ずらす（下の 部屋との あいだに すき間が あいて、宙に 浮いて 見えた）
const slopeY = (rot, dx) => clamp(Math.tan(rot) * dx, -30, 30);
function baseX() { // プリンの すぐ上に ある 部屋の 横の 位置。沈む とちゅうも なめらかに かわる
  const n = S.rooms.length, f = clamp(S.sink / RH, 0, n - 1), i = Math.floor(f);
  return lerp(S.rooms[i].x, S.rooms[Math.min(n - 1, i + 1)].x, f - i);
}
function topSpot() {
  const n = S.rooms.length;
  if (!n) return { x: S.s, y: surfY(), w: 230, n: 0 };
  const p = roomPos(n - 1);
  return { x: p.x + Math.sin(p.rot) * RH, y: p.y - RH, w: S.rooms[n - 1].w, n: n };
}
const roofY = () => topSpot().y - 34; // お知らせの文字は 校舎に かさねず、屋根の上に
function firstAbove() { return clamp(Math.round(S.sink / RH), 0, Math.max(0, S.rooms.length - 1)); }

/* ---------- 演出の部品 ---------- */
// 画面の外に はみ出さず、スプーンにも ほかの文字にも 重ならない場所に出す
// sub：下に そえる 小さい行（つぎに どうするか）
const SUB_H = 24, subH = p => p.sub ? SUB_H : 0;
const SUB_SLOW = 0.7; // 助言の 行が ある 文字は 2行 読むので、時間を ゆっくり すすめて 長く 出す（はっきり 見えるのが 0.9秒 → 1.3秒）。つぎを 落とせば、いままでどおり すぐ ひっこむ
const FLAG_H = 26; // 屋根の 旗の ぶん。着地の 文字は この高さだけ 上に あげて、旗と かさねない
function popW(s, size, sub) {
  g.font = '900 ' + size + 'px ' + FONT; const w = g.measureText(s).width; if (!sub) return w;
  g.font = '900 16px ' + FONT; return Math.max(w, g.measureText(sub).width);
}
function pop(s, x, y, col, size, sub) {
  size = size || 17;
  const w = popW(s, size, sub), sh = sub ? SUB_H : 0, lim = Math.max(0, L.safe / 2 - w / 2 - 8), px = clamp(x, -lim, lim);
  const clock = S.st === 'play' && S.phase === 'boss' && !!S.boss && S.boss.kind === 'alarm'; // 目覚まし戦では スプーンの 布団に 文字を かさねない
  const lo = S.st === 'play' && S.phase === 'build' && !S.dream && !S.crisis ? L.spoon + (S.cut ? 112 : 58) : clock ? L.spoon + 36 : 60, hi = Math.max(lo, L.plate - 30);
  // 屋根より 上に 出す 文字は、沈みおわった あとの 屋根より 下へ ずらさない（いちばん上の 部屋の 絵と 名札を かくさない）
  const over = S.st === 'play' && S.phase === 'build' && !S.dream && !S.crisis && S.rooms.length > 0 && y < topSpot().y;
  const lim2 = over ? clamp(L.top - Math.min(S.rooms.length, L.max) * RH - size / 2 - sh - 4 - FLAG_H, lo, hi) : hi, y0 = clamp(y, lo, lim2);
  // おでこに 校長の話・「なでて！」・「なでて 寝かせよう」が 出ている あいだは、そこを あけて 上に ずらす
  const brow = S.st === 'play' && S.phase !== 'end' && !S.crisis && !S.dream && (S.warnT > 0 || isLow() || (S.phase === 'build' && S.talk > 0));
  const free = q => !(brow && q + sh > L.top + 18 && q < L.top + 130) && S.pops.every(p => p.t > 1 || Math.abs(p.x - px) > (p.w + w) / 2 + 4 || Math.abs(popY(p) + subH(p) / 2 - q - sh / 2) > (p.size + subH(p) + size + sh) / 2 + 4);
  const find = m => { for (let i = 0; i < 17; i++) { const q = y0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 12; if (q >= lo && q <= m && free(q)) return q; } return -1; };
  let py = find(lim2); if (py < 0) py = find(hi); if (py < 0) py = y0; // 屋根の 上に 空きが ないときだけ 下も さがす
  if (S.st === 'play') { // 同時に 読ませるのは 3時間目までは 2つ、あとは 3つまで。小さい文字の 古いものから ひっこめる
    const live = S.pops.filter(p => p.t < 0.9); if (live.length >= (S.period <= 3 ? 2 : 3)) popOut(live.find(p => p.size < 20) || live[0]);
  }
  S.pops.push({ s: s, sub: sub || '', x: px, y: py, w: w, col: col || '#6b3416', size: size, t: 0, still: !!S.cut || clock || (brow && py > L.top - 50) }); if (S.pops.length > 9) S.pops.shift();
}
// いまの 高さ。ふつうは ゆっくり のぼる。カットインの 帯が 出ている あいだは、帯の 下で 止まる
const CUT_LOW = 106; // カットインの 帯の すぐ下（スプーンから）
function popY(p) { const y = p.still ? p.y : p.y - p.t * 24; return S.cut && !p.still && y < L.spoon + CUT_LOW && p.y > L.spoon ? L.spoon + CUT_LOW : y; }
function popOut(p) { if (p.t < 0.9) { if (!p.still) p.y -= p.t * 24 - 0.9 * 24; p.t = 0.9; } } // その場で うすくして けす
function burst(x, y, n, cols, v, kind, back) { // back：校舎の うしろで 光らせる（部屋の絵と 名札を かくさない）
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, q = v * (0.4 + Math.random() * 0.6);
    S.parts.push({ k: kind || 'dot', back: !!back, x: x, y: y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - v * 0.5, g: 420, l: 0.9, m: 0.9, r: 2 + Math.random() * 3.5, c: cols[i % cols.length] });
  }
  if (S.parts.length > 220) S.parts.splice(0, S.parts.length - 220);
}
function umbrella(x, y, n) { // 授業中は 1人だけ。2秒ほどで 消える
  const pl = S.st === 'play'; if (pl && (easy() || plain() || S.sleep / S.maxSleep < 0.45)) return; // 1時間目は 目に 入る ものを へらす。起きそうなときは「なでて」だけを 見せる
  const most = pl ? 1 : 26; if (pl) n = 1;
  const lim = Math.max(0, L.vw / 2 - 36); // かさが 画面の はしで 切れないように
  for (let i = 0; i < n; i++) S.kids.push({ x: clamp(x + (i - (n - 1) / 2) * 26, -lim, lim), y: y, vy: -120 - Math.random() * 120, sd: (Math.random() * 20) | 0, p: Math.random() * 6, l: 2.2 });
  if (S.kids.length > most) S.kids.splice(0, S.kids.length - most);
}
function say(s, d) { S.say = { s: s, t: d || 3.4, a: 0 }; } // t：のこり a：出てからの 秒数

/* ---------- ねむり ---------- */
// 時間目ごとの、音や ゆれの ひびきかた（0番は つかわない）。はじめての登校と 放課後は やさしいほう。なれた人は 夕方に むかって ねむりが 浅くなる
const WAKEFUL_EASY = [1, 0.5, 0.75, 0.88], WAKEFUL = [1, 0.5, 0.8, 0.92, 1, 1.12, 1.25];
const evening = () => !S.newbie && (S.mode === 'story' || S.mode === 'daily');
function hurt(n, why) { // why：起きた原因（通知表で つたえる）
  if (S.st !== 'play' || S.crisis || S.fever > 0) return;
  if (S.phase === 'boss' && S.boss && S.boss.st === 'sleep') return; // ボスを 寝かせた あとの 演出中に 起きてしまわない
  if (S.mode !== 'night') n *= (evening() ? WAKEFUL : WAKEFUL_EASY)[S.period] || 1; // だんだん 本番のきびしさに なる
  n *= Math.pow(1.09, lateN()) * (1 - 0.1 * S.soft); // 放課後は 7時間目から きびしく。早く 起こした 次の登校は すこし やさしく
  if (S.phase === 'boss' && S.boss && S.boss.first) n *= 0.6; // はじめて 会うボスは すこし やさしい
  S.sleep -= n;
  const k = why || (S.phase === 'boss' ? S.bossKind : 'land'); if (S.phase !== 'end') S.why[k] = (S.why[k] || 0) + n; // 給食などの 失敗を「ズレて 積んだ 音」に 数えない
  if (S.phase === 'end') S.sleep = Math.max(1, S.sleep); // 休み時間（給食・掃除）は へっても 起きない
  if (S.sleep <= 0 && S.saved && S.phase === 'build' && S.goal > 0 && S.placed >= S.goal) S.sleep = S.maxSleep * 0.1; // さいごの 1部屋を 積みおわった、その 着地の 音では 起きない。「できたのに 廃校」を なくす（起きかけが まだ のこっている ときは、いままでどおり「起きかけ！」に なる）
  S.minSleep = Math.min(S.minSleep, S.sleep / S.maxSleep * 100);
  if (n > 5) { if (S.ow <= 0 && S.sleep / S.maxSleep > 0.3) tone(880, { to: 1560, d: 0.05, v: 0.06, dl: 0.03 }); /* 鼻ちょうちんが パチンと われる（絵は draw.js の drawFace） */ S.flash = 0.8; S.ow = OW_T; S.petT = 0; S.zT = Math.max(S.zT, OW_T + 0.4); S.parts.forEach(p => { if (p.k === 'z') p.l = Math.min(p.l, 0.2); }); } // びくっと した しゅんかん、寝息の「Z」も とぎれる
  if (S.sleep <= 0) { if (!S.saved) startCrisis(); else { S.sleep = 0; startWake(); } }
}
const cutLeft = () => S.cut ? Math.max(0, S.cut.d - S.cut.t) + (S.cut.next ? S.cut.next.d : 0) : 0; // カットインが（つづきも ふくめて）消えるまでの 秒数
function checkGoal() {
  if (S.placed < S.goal || S.phase !== 'build') return;
  trimCut(); // さいごの部屋で 出た カットインは 見せてから 先へ すすむ
  if (!S.pd.boss) { endPeriod(); return; }
  if (!S.cut) { startBoss(); return; }
  S.phase = 'end'; S.item = null; S.itemT = 0; S.run = null; S.warnT = 0;
  after(cutLeft(), () => { if (S.st === 'play' && S.phase === 'end' && !S.boss) startBoss(); });
}
function heal(n) { S.sleep = Math.min(S.maxSleep, S.sleep + n); }

/* ---------- 進行 ---------- */
let shownId = 'title', shownAt = -1e9; // いまの 画面と、出した 時刻
const tooSoon = () => performance.now() - shownAt < (shownId === 'result' ? 700 : 250); // 画面が かわった 直後の タップは、前の 画面を たたいていた つづき。ボタンを 押したことに しない
function show(id) { if (id !== shownId) { shownId = id; shownAt = performance.now(); } ['title', 'perk', 'result', 'pause', 'zukan', 'shop'].forEach(k => $(k).classList.toggle('on', k === id)); document.body.classList.toggle('picking', id === 'perk'); } // picking：校則えらびでは 一時停止できないので、ボタンを しまう
const nextGuest = () => SAVE.guest === 4 ? 3 : 4; // 4：となりのゼリー 3：西日（PERIODS の boss の 番号）。SAVE.guest は まえに 会った ほう。会うまでは かわらない
function newGame(mode, from) { // from：{p:何時間目から, perks:持っていた校則, nb:はじめての登校の つづき, guest:ゼリーか 西日か（0は 両方。通し確認だけ）}
  stopSong();
  S = fresh(mode); S.newbie = from ? !!from.nb : mode === 'story' && rookie(); // はじめての登校で 起きて すぐ 再挑戦しても、まだ 見ていないものが いちどに 出ないようにする
  S.st = 'play'; S.sky = mode === 'night' ? 7 : 0; S.table = makeTable(mode);
  if (mode === 'story') {
    // 4時間目の ゼリーと 5時間目の 西日は、1回の 登校で どちらか 1つだけ（おぼえることと 長さを へらし、回ごとに 変わるように）。はじめての登校では どちらも こない
    S.guest = from && from.guest !== undefined ? from.guest : nextGuest();
    S.table = S.table.map((p, i) => (i === 4 || i === 5) && (S.newbie || (S.guest && p.boss !== S.guest)) ? Object.assign({}, p, { boss: 0 }) : p);
    S.soft = clamp(Math.floor(Number(SAVE.tired) || 0), 0, 3); // 3時間目までに 起こしてしまった 回数（つづけて）
    if (!drill()) S.table = S.table.map((p, i) => i === 1 ? Object.assign({}, p, { line: visits() === DRILL ? 'れんしゅうは 卒業。いきなり 本番' : 'きょうも そーっと 積もう' }) : p); // なれた人には「れんしゅう」と 言わない
  }
  if (mode === 'daily') { S.day = dailyOf(); S.rr = rngOf(todayKey() + 99); }
  document.body.classList.add('playing');
  show(null); AU.bgm = true; ptr = null;
  S.maxSleep = S.sleep = 100 + pud().max + goods('pillow') * 8; S.mat = goods('mat');
  if (from) {
    Object.keys(from.perks).forEach(id => { for (let i = 0; i < from.perks[id]; i++) addPerk(id); });
    S.headNext = false; S.sleep = S.maxSleep; S.from = from.p; S.sky = mode === 'night' ? 7 : from.p - 1;
    startPeriod(from.p); return;
  }
  if (goods('pass')) {
    const p = PERKS[(Math.random() * PERKS.length) | 0]; addPerk(p.id);
    after(2.8, () => { if (S.st === 'play') pop('入学案内「' + p.n + '」', 0, roofY(), '#2f5b4a', 15); });
  }
  startPeriod(1); S.sqv = -150; // むくっと せのび（pudTop）
}
function addPerk(id) {
  S.perks[id] = pk(id) + 1;
  if (id === 'max') { S.maxSleep += 25; heal(25); }
  if (id === 'head') { S.headNext = true; S.next = null; }
  if (id === 'mat') S.mat += 2;
}
const E_SUB = ['補習', '部活', '掃除', '委員会', '追試', '文化祭の準備', '落とし物さがし'];
const E_GIM = [
  ['none', 'しずかな 放課後'], ['choir', '合唱部が 練習中'], ['run', '陸上部が 頭の上を 走る'],
  ['size', '部屋の大きさが おかしい'], ['lid', 'あなたも ねむい'], ['wind', '風が つよい'], ['dark', 'ときどき 停電']
];
function startPeriod(p) {
  if (p === 2 && drill()) { // 練習中の 起きかけは 数えない。ズレた校舎も 直してから本番
    S.saved = false; S.sew = 1.3;
    if (S.rooms.length > 1 && !S.newbie) after(3.2, () => { if (S.st === 'play' && S.period === 2) pop('先生が まっすぐに 直してくれた', 0, 0, '#2f5b4a', 16); }); // 校舎に かさならないよう 上のほうに出す
  }
  // かたむいたまま 次の授業が はじまって、すぐ くずれるのを ふせぐ
  if (p > 1 && S.mode !== 'night' && Math.abs(S.a) > 0.14) S.sew = Math.max(S.sew, 0.8);
  // 休み時間に ひとねむり。起きそうなまま 次の授業が はじまらないようにする
  if (p > 1) S.sleep = Math.max(S.sleep, S.maxSleep * (S.mode === 'endless' ? 0.3 : S.mode === 'night' ? 0.5 : p === 2 || (S.newbie && p === 6) ? 0.75 : p === 3 ? 0.65 : 0.55)); // はじめての登校の さいごの 授業は、熟睡タイムが 無い かわりに たっぷり 寝てから
  S.period = p; S.placed = 0; S.phase = 'build'; S.boss = null; S.run = null; S.gimT = 2.5; S.singD = 0; S.lid = 0; // singD：前の 授業で 歌った がわを のこすと、さいしょの 歌の 前に 音なしで はねてしまう
  S.redo = null; S.holdQ = 0; S.slip = 0; S.tb = null; S.chat = null; S.chatT = 5; S.pm = S.misses; S.zp = 0; S.mark = null;
  S.runT = 2.5; S.runC = 0; S.dream = null; S.dreamN = 0; S.rang = 0;
  if (p === 2 && L.top < L.base - 4) S.sqv += 90; // せのびが おわって、校舎の 重みで ぷるんと 沈む
  if (S.mode !== 'endless') S.pd = S.table[p];
  else {
    const e = E_GIM[p === 1 ? 0 : (Math.random() * E_GIM.length) | 0];
    S.pd = { sub: E_SUB[(p - 1) % E_SUB.length], line: p === 1 ? '起きるまでに 何階 積めるか' : e[1], gim: e[0], goal: 5 + Math.min(6, Math.floor(p / 2)), boss: p % 2 === 0 ? [4, 1, 3, 2][(p / 2 - 1) % 4] : 0 };
  }
  // 練習を 卒業した 人（4回目の 登校から）は、チャイムが 3秒 早い。よゆうが ありすぎると、なでて 待つだけで いつでも 安全に なり、「待つか 落とすか」の まよいが なくなるため
  S.goal = S.pd.goal; S.time = Math.max(12, S.goal * Math.max(3, 4.2 - lateN() * 0.1) + (evening() && !drill() ? 6 : 9) - Math.min(9, (p - 1) * 0.8) + pk('time') * 6 - pk('rush') * 4 + (S.day && S.day.time || 0)); AU.boss = false;
  S.banner = { a: p + '時間目　' + S.pd.sub, b: S.pd.line, c: easy() ? S.goal + '部屋 積めば クリア' : S.mode !== 'endless' && p === 6 ? 'これで さいご！ ' + S.goal + '部屋と ボスで ' + (S.mode === 'night' ? '朝' : '開校') :'チャイムまでに あと' + S.goal + '部屋で ' + (S.pd.boss ? 'ボス登場' : 'クリア'), t: 0, d: p === 1 ? 2.6 : 2.2, art: chalkOf(S.pd) };
  const tip = Object.keys(TIPS).find(hasGim);
  if (plain() && tip) S.banner.b = TIPS[tip]; // はじめての登校の 2時間目は、黒板も 3行まで。授業の ひとことの かわりに、することを 書く
  else if (p > 1 && tip && SAVE.tot.plays < 8) { S.banner.e = 'コツ：' + TIPS[tip]; S.banner.d = 3; } // なれるまで 仕掛けの かわしかたも 黒板に書く
  else if (teach()) { S.banner.pic = 1; S.banner.d = 3; } // 練習の わくの 見本を 絵で（deep.js の drawLegend と drawGhost）
  if (lateN() === 1) { S.banner.e = 'ここから プリンの ねむりが 浅くなる'; S.banner.d = 3; }
  S.item = null; S.fall = null; S.wait = 0.5;
  if (p > 1) SFX.chime(true); else SFX.select();
}
function pickType() {
  if (S.newbie && !SAVE.tot.plays && S.period === 1 && S.pickN < FIRST_ROOMS.length) return FIRST_ROOMS[S.pickN++]; // きまった 順番は 1回目だけ
  if (S.headNext) { S.headNext = false; return 'head'; }
  let sum = 0; const ws = ROOM_KEYS.map(k => { let w = ROOMS[k].wt; if (k === S.last) w = k === 'class' ? 8 : 0; if (k === 'head') w *= 1 + pk('head') * 2; if (S.day && S.day.room === k) w *= 4; if (!roomOk(k)) w = 0; sum += w; return w; });
  let r = S.rr() * sum;
  for (let i = 0; i < ws.length; i++) { r -= ws[i]; if (r < 0) return ROOM_KEYS[i]; }
  return 'class';
}
function nextItem() {
  S.itemT = 0;
  if (S.phase === 'boss' && S.boss && S.boss.kind === 'jelly') { S.wait = 1; return; }
  if (S.phase === 'boss') { S.item = S.boss && S.boss.kind === 'sun' ? { type: 'curtain', w: 68 } : { type: 'futon', w: 84 }; return; }
  if (!S.next) { S.next = pickType(); S.last = S.next; }
  let type = S.redo; S.redo = null; // はじめての人が 落とした部屋は もう1回 出す
  if (!type) { type = S.next; S.next = pickType(); S.last = S.next; }
  let w = ROOMS[type].w;
  if (hasGim('size')) w *= 0.75 + Math.random() * 0.55;
  if (S.grow) { w *= 1.35; S.grow = false; }
  S.item = { type: type, w: clamp(w, 54, 172), v: newV() }; // v：中の 生徒の 顔ぶれ。落ちても、とっておいても かわらない
}
// とっておき：いまの部屋と 入れかえる
// 校舎に かぶらないよう、プリンの すその左右に置く
function holdRect() { return { x: -(Math.min(L.vw / 2, 210) - 44), y: L.plate - 31.5 }; } // いちばん下の 1行（caption）に ふれない高さ
function onHold(p) { const q = holdRect(); return S.phase === 'build' && chipsOn() && Math.abs(p.x - q.x) < 38 && Math.abs(p.y - q.y) < 32; }
const holdNew = () => S.newbie && S.period === 4 && S.placed < 1 && !S.hold; // はじめて「とっておき」が 出たところ
function swapHold() {
  if (S.st !== 'play' || S.paused || S.dream || S.crisis || S.phase !== 'build' || !chipsOn() || lessonOn()) return;
  if (!S.item || S.fall) { if (!S.holdQ) { S.holdQ = 1; SFX.poke(); } return; } // 部屋が 落ちている・つぎを 待っている あいだに 押したら おぼえておき、つぎの 部屋が 出た しゅんかんに 入れかえる（play）。札は それまで 光る
  const h = S.hold; S.hold = S.item; S.item = h; S.itemT = 0; S.wait = 0.2; SFX.swap();
  S.sw = CALM ? null : { t: 0, out: S.hold, inn: h }; // 0.2秒で 入れかわる ところを 見せる（draw.js の drawChips）
}
const swing = () => Math.min(125, L.vw / 2 - 84); // スプーンの 振れ幅。84：いちばん 広い 体育館（いちばん 大きい 画面で 半分の 幅が 約82）でも、部屋の かべと 名札が 画面の はしで 切れない
const spoonX = ph => Math.sin(S.lag > 0 ? Math.floor(ph * 11) / 11 : ph) * swing();
// さわった ときの スプーンの 位置。画面と 指の 反応は 少し おくれるので、「見えていた 位置」から「いまの 位置」までの あいだで、旗に いちばん 近い所を とる
const TAP_LAG = { touch: 0.035, other: 0.015 };
function aimPx(e) {
  if (!S.item) return undefined;
  if (S.phase !== 'build') return S.spx; // 布団と カーテンは まとが 大きいので そのまま
  const a = spoonX(S.ph - S.spv * (e.pointerType === 'touch' ? TAP_LAG.touch : TAP_LAG.other)), b = S.spx;
  return clamp(topSpot().x, Math.min(a, b), Math.max(a, b));
}
const LID_SHUT = 0.55; // これより とじると、上の まぶたが スプーンに かかる（drawLids の 高さから 計算）
function drop(px) { // px：さわった しゅんかんの スプーンの位置（指を 離すまでの おくれを なくす）
  if (S.st !== 'play' || S.paused || S.dream) return;
  if (S.crisis) { crisisRub(0.07); poke(0, 90); SFX.stroke(Math.floor(S.crisis.g * 11)); return; } // なでずに 連打しても、15回くらいで 寝かせられる
  if (lessonOn()) { lessonRub(0.12); poke(0, 90); SFX.poke(); return; }
  // 黒板が 出ているあいだは 前が見えないので、落とさずに 黒板を とじる
  // 「タップで はじめる」が 出る 0.5秒までは とじない。とじている とちゅうの 2回めの タップでも 落とさない（連打で 読みのがす・落とすのを ふせぐ）
  if (S.banner) { if (S.banner.t > 0.5) S.banner.t = Math.max(S.banner.t, S.banner.d - 0.25); return; }
  if (S.lid > LID_SHUT) { S.lid = 0.12; S.lock = Math.max(S.lock, 0.15); poke(0, 60); SFX.poke(); return; } // スプーンが まぶたに かくれて いる ときの タップは、目を あけるだけ。見えないまま 落とさせない
  if (S.lid > 0) S.lid = Math.max(0, S.lid - 0.5); // 1回 落とすと ほぼ ひらく。つぎの 1往復で また かくれて しまわないように
  if (!S.item && !S.fall && lessonDue()) { poke(0, 90); S.sqv += 60; SFX.poke(); return; } // 寝がえりの まえぶれで スプーンが ひっこんでいる とき：タップに 空ぶりで こたえる（固まったと 思わせない）
  if (!S.item || S.fall || S.phase === 'end' || S.itemT < 0.1 || S.lock > 0) return;
  const x = px === undefined ? S.spx : px, q0 = topSpot(), ty = q0.y, d0 = S.phase === 'build' ? Math.abs(x - q0.x) : 1e9; // d0：さわった ときの ずれ。旗や わくの 色と おなじ くらべかた
  S.pops.forEach(p => { if (p.t > 0.3 && p.y < ty) popOut(p); }); // まえの けっかの文字は、落ちていく部屋に かさねない
  S.fall = { type: S.item.type, w: S.item.w, v: S.item.v, nk: itemK(S.item), x: x, ox: S.spx - x, y: L.spoon + 1, vy: 90, rot: 0, dir: Math.cos(S.ph), e0: x - q0.x, gold: d0 <= snapW(q0.n), safe: d0 <= dropLim(q0, S.item.w) };
  S.item = null; S.sw = null; S.tilt = 1; SFX.drop();
  trimCut(); // つぎを 落としたら、前の カットインは 早めに しまう（名前を 読む 1.5秒は のこす）
}
// 授業が おわると、チャイムまでの のこり秒数が へりながら 得点に かわる（絵は draw.js の drawHud。S.tb）。0.8秒で おわるので、校則えらび（1.7秒後）より 先に 数えきる
const QUICK = 40; // 1秒ぶんの 得点。1往復 見おくると 約90点へるので、「待つか 落とすか」の まよいに なる
function tally(at, sec, v) {
  if (sec <= 0) return;
  const n = Math.min(10, sec); S.tb = { sec: sec, v: 0, end: false };
  for (let i = 1; i <= n; i++) after(at + 0.8 * i / n, () => {
    if (S.st !== 'play' || !S.tb) return;
    const now = Math.round(v * i / n); S.score += now - S.tb.v; S.tb.v = now; S.tb.sec = Math.round(sec * (1 - i / n)); SFX.tick();
    if (i === n) { S.tb.end = true; S.tb.at = S.t; SFX.coin(); }
  });
}
function endPeriod() {
  S.phase = 'end'; S.item = null; S.itemT = 0; S.run = null; AU.boss = false; S.warnT = 0;
  S.pops.forEach(p => { if (p.t > 0.1) popOut(p); }); // 授業の けっかを 読めるように、まえの文字は ひっこめる
  const late = S.rang > 0; // この授業で チャイムが 鳴ってしまった。鳴ると 時計は 12秒に もどるので、その のこりを「はやさ」の 得点に しない（おくれた ほうが 得に なってしまう）
  const slide = !easy() && !late && S.time < 1; if (slide) diary('slide', 4, 'さいごの 1部屋が チャイムと 同時に 着いた。先生も 拍手した。'); // ぎりぎり セーフ
  const b = Math.round(S.sleep * 4 * scoreMul()) + (slide ? 500 : 0), sec = easy() || late ? 0 : Math.max(0, Math.ceil(S.time)), quick = Math.round(sec * QUICK * scoreMul()); // quick：チャイムまでの のこり時間の 得点。下の tally() で 1秒ずつ 数えて 入れる
  S.score += b; heal(14); if (S.fever > 3 || S.zz >= ZZ) S.zz = ZZ - 1; S.fever = 0; // 熟睡が 途中で 授業が おわったら、つぎの 授業は「あと1回」から（ごほうびを むだに しない）。さいごの 部屋で 3連続が そろった ときも 同じ。3の まま のこすと、つぎの 授業が はじまった とたんに 熟睡して、なにも しないで 花まるが もう1つ つく
  const w = cutLeft(), mk = markPeriod(w); // w：カットインと 花まるを かさねない ための 間
  if (S.pd.boss) diary('b' + S.bossKind, 3, BOSS_LOG[S.bossKind] || BOSS_LOG.alarm);
  const last = S.mode !== 'endless' && S.period >= 6, nt = S.mode === 'night';
  if (late) S.tb = { late: true }; else tally(w + 0.45, sec, quick);
  after(w + 0.35, () => { if (S.st === 'play') { cheerPaper(mk === 3 ? 18 : mk === 2 ? 13 : 9); cheerWave(mk === 3); } });
  after(w + 0.35, () => { if (S.st === 'play') pop((slide && !S.pd.boss ? 'チャイムと 同時に できました' : MARK_SAY[mk]) + (S.newbie ? '' : ' +' + b), 0, topSpot().y - 34, slide && !S.pd.boss ? '#d2452f' : '#2f5b4a', 20); }); // 校舎に かさならないよう 屋根の上に
  if (last) after(w + 1.7, () => {
    if (S.st !== 'play') return;
    S.st = 'clear'; S.slept = S.t; SFX.chime(true); S.lid = 0; if (S.boss && S.boss.kind !== 'alarm') S.boss = null; /* ねた 時計は パッと 消さず、空へ のぼって 帰る（lunch.js の endingTick） */ ptr = null; document.body.classList.remove('playing'); // 下校の 場面では 一時停止できないので、ボタンも しまう
    S.wakeT = 0;
    S.banner = nt ? { a: '夜が 明けた', b: 'プリンは 二度寝を はじめた', t: 0, d: 3.2 } : { a: '下校の時間', b: 'プリンは さいごまで 起きなかった', t: 0, d: 2.2 }; // 花火に かぶさらないよう 早めに しまう
    after(0.5, () => { SFX.clear(); if (!nt) finale(); else for (let i = 0; i < 5; i++) burst(-130 + i * 65, L.top - 190 + (i % 2) * 50, 12, ['#ffe48a', '#ff9f8a', '#fff', '#a8dcf0'], 190, 'star'); umbrella(0, L.top - 170, 6); });
    after(3.6, startEnding);
  });
  else { SFX.heal(); after(w + (mk === 3 ? 2 : 1.7), () => { if (S.st === 'play') showPerks(); }); }
}
function showPerks() {
  const later = S.newbie ? ['zz', 'head', 'pair', 'rush'] : []; // はじめての登校では、ほかの 仕組み（熟睡・校長室・組み合わせ・得点倍率）を 知らないと よさが 分からない 校則は 出さない。のこりの 9種は、読めば すぐ 分かる ものだけ
  const pool = PERKS.filter(p => S.dealt.indexOf(p.id) < 0 && later.indexOf(p.id) < 0 && (!firstPick() || FIRST_PERKS.indexOf(p.id) >= 0)), box3 = $('cards'); box3.textContent = ''; box3.classList.remove('done'); // 前の「可決」の うすい 見た目を のこさない
  if (S.info && S.info.nw && S.info.k && S.info.t < 1.5) S.unread[S.info.k] = 1; // 読みかけの 部屋の 説明を、カードの うしろに のこさない。つぎに 積んだとき もう1回 出す
  keepSink(S.info); S.info = null; S.dealt = []; S.say = null; $('redraw').style.display = S.redrew || S.newbie ? 'none' : ''; // はじめての登校では、3枚から 1枚 えらぶ だけ
  const sub = $('perkSub'); sub.textContent = ''; // ことばの とちゅうで 折れないよう、まとまりごとに 置く
  if (S.newbie && S.period === 1) sub.appendChild(el('span', '', '練習は おわり。ここから 本番！'));
  const rest = lunchDue(S.period) ? (S.mode === 'night' ? '夜食の あと、' : '給食の あと、') : cleanDue(S.period) ? '掃除の あと、' : '';
  if (rest || S.mode === 'endless') sub.appendChild(el('span', '', (rest || '次は ') + (S.period + 1) + '時間目' + (S.mode !== 'endless' ? '「' + S.table[S.period + 1].sub + '」' : ''))); // 「次は ○時間目」だけなら、すぐ下の 時間割の「次」と 同じ ことなので 書かない
  if (evening() && S.period >= 4) sub.appendChild(el('span', '', S.period === 4 ? '夕方は ねむりが 浅い。音に 注意' : 'さいごは ねむりが いちばん 浅い')); // WAKEFUL が 1を こえる 時間の 前に 知らせる
  sub.style.display = sub.firstChild ? '' : 'none';
  const t0 = performance.now(), gold = S.marks[S.period] === 3 ? (Math.random() * 3) | 0 : -1; let used = false; // 花まるの ごほうび：1枚が 金のカード（2枚ぶん）
  const hand = [0, 1, 2].map(() => pool.splice((S.rr() * pool.length) | 0, 1)[0]), rec = recPerk(hand.map(p => p.id)); // rec：いちばん ねむりを へらした 原因に きく 1枚
  for (let i = 0; i < 3; i++) {
    const p = hand[i], dbl = i === gold; S.dealt.push(p.id);
    const hit = !dbl && p.id === rec.id; // おすすめの 1枚。なぜ よいのかも 札に 書く
    const b = document.createElement('button'); b.className = dbl ? 'card gold' : hit ? 'card rc' : 'card'; b.style.animationDelay = i * 0.04 + 's'; b.appendChild(perkIcon(p.id));
    if (dbl || pk(p.id) || hit) { const q = document.createElement('i'); q.textContent = dbl ? '2枚ぶん！' : hit ? 'おすすめ：' + rec.s : 'いま ' + pk(p.id) + '枚'; if (hit) q.className = 'rec'; b.appendChild(q); }
    const n = document.createElement('b'), d = document.createElement('span'); n.textContent = p.n; d.textContent = p.d; b.appendChild(n); b.appendChild(d);
    b.addEventListener('click', () => {
      if (used || performance.now() - t0 < 350) return;
      used = true; S.dealt = []; addPerk(p.id); if (dbl) { addPerk(p.id); SFX.coin(); } SFX.stamp(); buzz(18);
      S.petT = 1.4; S.ow = 0; S.sqv += 110; S.rooms.forEach(r => { r.joy = 0.9; }); // 下に 見えている プリンが にっこり して ぷるんと はね、生徒は ばんざい
      b.classList.add('pick'); box3.classList.add('done'); // 「可決」の はんこを 見せてから 進む
      after(0.55, () => { box3.classList.remove('done'); nextAfterPerk(); });
    });
    box3.appendChild(b);
  }
  $('hanaTip').style.display = S.marks[S.period] === 3 ? '' : 'none'; // 花まるを とった ときだけ、ごほうびの 中身を 1行で 伝える
  S.mark = null; $('hanaTip').textContent = '熟睡させて 花まる！ 金の校則は 2枚ぶん';
  timeTable(); show('perk'); if (pudTop() > L.top + 4) S.sqv += 90; // せのびが おわって ぷるんと 沈む
}
function nextAfterPerk() {
  if (S.st !== 'play') return;
  show(null); if (lunchDue(S.period)) startLunch(); else if (cleanDue(S.period)) startClean(); else startPeriod(S.period + 1);
}
function timeTable() { // 下校まで あと どれくらいか。終わった授業には「済」
  const box = $('tt'), on = S.mode !== 'endless'; box.textContent = ''; box.style.display = on ? '' : 'none'; if (on) ttFill(box, S.period, '次');
}
function ttFill(box, done, word) { // done：終わった 時間の 数  word：その つぎの 時間に そえる ことば（校則えらび＝次、通知表＝起床）
  for (let i = 1; i <= 6; i++) {
    const now = i === done + 1, d = el('div', i <= done ? 'done' : now ? 'now' : ''), bs = i > done && S.table[i].boss && !(now && word.length > 1) ? S.table[i].boss : 0; // bs：この時間の さいごに くる ボス。番号の かわりに 絵で 見せて、どこが 山場か 先に 分かるように
    const sm = el('small', S.marks[i] === 3 ? 'hana' : '', i <= done ? ['済', '済', 'まる', '花まる'][S.marks[i] || 0] : now ? word : bs ? '' : String(i)); if (bs) { sm.appendChild(chalkIcon('boss' + bs, now ? '#a5321f' : CW)); sm.appendChild(el('em', '', 'ボス')); }
    d.appendChild(sm); d.appendChild(el('b', '', S.table[i].sub.replace('深夜', '').slice(0, 2))); box.appendChild(d);
  }
}

/* ---------- 着地 ---------- */
// 積んだ ひびきで、部屋の 中の 生徒と 机が 上の 階から じゅんに ぴょんと はねる（見た目だけ。hop：1→0 で 1回 はねる hk：はねる 高さ）
function hopAll(k) {
  if (CALM) return;
  for (let i = S.rooms.length - 1, n = 0, lo = firstAbove(); i >= lo; i--, n++) { const r = S.rooms[i], h = k * Math.pow(0.8, n); if (!n) { r.hop = 0.5; r.hk = h; } else after(n * 0.055, () => { r.hop = 1; r.hk = h; }); } // いま 積んだ 部屋は、ういていた 中みが 一拍 おくれて 床に 落ちる
}
const hopUp = r => r.hop > 0 ? Math.sin(r.hop * Math.PI) * r.hk : 0;
const slideX = rot => clamp(rot * 34, -9, 9); // かたむいた ほうへ、中みが すべる
const snapW = n => 9 * (1 + pk('snap') * 0.5) * (n ? 1 : 2) * (easy() ? (S.log.length < 2 ? 1.8 : 1.3) : S.newbie ? 1.2 : 1) * (S.fever > 0 || reach() ? 1.5 : 1); // 「ぴったり」になる ずれの 幅
const dropLim = (q, w) => q.n ? (q.w * 0.7 + w * 0.3) / 2 * 0.88 : Math.min(112, swing() * 0.94); /* 1つめの 部屋：振れ幅の はしの ほうでは 落ちる（×の 目印も ここで 出る） */ // これより ずれると 落ちる（練習の わくも 同じ数で かく）
// 落ちている あいだ（0.3秒くらい）に、合唱・かけあし・風で 校舎が 動く ぶんの おまけ。さわった ときに 旗が 金色なら「ぴったり」、のる 位置なら 落ちない（見えたとおりの けっかに する）
const SWAY_OK = 8;
function land(f) {
  const q = topSpot(), dx = f.x - q.x;
  if (Math.abs(dx) > dropLim(q, f.w) + (f.safe ? SWAY_OK : 0)) { miss(f, dx); return; }
  const snap = snapW(q.n), ok = Math.abs(dx) <= snap + (f.gold ? SWAY_OK : 0), off = Math.abs(dx) * (q.n ? 1 : 0.25);
  const R = ROOMS[f.type], base = q.n ? S.rooms[q.n - 1].x : 0;
  const room = { type: f.type, w: f.w, v: f.v, x: base + (ok ? 0 : dx), sq: 1, cov: f.nk < 1 ? 1.6 - f.nk * 0.4 : 0 }; // cov：名札が 小さく なっていたら、その つづきから（draw.js の nameK）
  S.rooms.push(room); S.log.push(f.type); S.floors++; S.placed++; S.slip = 0; S.flagT = 0.3; S.flagK = 0; // 旗は、つぎの 部屋が スプーンに 出る ころには もう 新しい 屋根に 立っている。着地の 文字は 旗の 先より 上に 出す（FLAG_H）
  // 揺れ
  const soft = Math.pow(0.75, pk('walk')) * (0.7 + 0.3 * R.m);
  S.av += (ok ? 0 : dx / 46 * 0.4 * (q.n ? 1 : 0.25)) * soft;
  S.sv += dx * 3.5 * soft; S.sqv += (95 + f.vy * 0.05) * (0.6 + R.m * 0.4); poke(f.x, 130); hopAll((ok ? 5 : 7) * (0.7 + R.m * 0.3));
  // 床の 両はしから ほこりが ふわっと 出る。重い部屋ほど 大きい
  for (const d of [-1, 1]) for (let i = 0; i < 3; i++) S.parts.push({ k: 'puff', x: f.x + d * (f.w / 2 - 4 + i * 4), y: q.y - 4 - i * 2, vx: d * (34 + i * 26), vy: -8 - i * 9, g: 0, l: 0.42, m: 0.42, r: (4 + i * 1.2) * (0.75 + R.m * 0.3), c: '#fff6e0' });
  // 音とねむり
  let nz = 1.5 + (ok ? 0 : off * 0.21);
  nz *= Math.pow(0.7, pk('felt')) * (S.quiet > 0 ? 0.4 : 1); if (S.quiet > 0) S.quiet--;
  SFX.land(ok ? 0 : clamp(off / 40, 0, 1)); SFX.motif(R.mel, ok, S.combo + 1); // 積むたびに その部屋の ふしが 鳴る。さいごに つながって 校歌になる
  if (ok) {
    S.combo++; S.perfects++; S.petT = 1; S.ow = 0; S.maxCombo = Math.max(S.maxCombo, S.combo); SFX.perfect(S.combo);
    heal(2.5 + Math.min(5, S.combo * 0.6)); burst(f.x, q.y - RH / 2, 12, ['#ffe48a', '#fff', '#ffb0a0'], 190, 'star', true);
    const fin = S.phase === 'build' && S.placed + (f.type === 'stair' ? 1 : 0) >= S.goal && S.goal > 1; // さいごの 1部屋を「ぴったり」で しめくくった
    if (fin) { const v = Math.round(500 * scoreMul()); S.score += v; diary('fin', 2, 'さいごの 1部屋が ぴったり おさまった。拍手が おきた。'); S.rooms.forEach(r => { r.joy = 1.4; });
      for (const d of [-1, 1]) burst(f.x + d * 70, q.y - 30, 12, ['#ffe48a', '#ff9f8a', '#fff', '#a8dcf0'], 210, 'star', true); }
    pop(fin ? 'しめの ぴったり！' : S.combo > 1 ? 'ぴったり ×' + S.combo : 'ぴったり！', f.x, q.y - RH - 16 - FLAG_H, '#d2452f', 20 + Math.min(8, S.combo));
    room.gl = 1; room.joy = 1; S.stop = 0.07; S.punch = Math.min(1, 0.4 + S.combo * 0.12); S.parts.push({ k: 'ring', back: true, x: f.x, y: q.y, vx: 0, vy: 0, g: 0, l: 0.45, m: 0.45, r: f.w * 0.5, c: S.combo > 2 ? '#ffd23c' : '#fffdf3' });
    gainZ(f.x, q.y);
    if (S.combo > 1) for (let i = q.n - 1, k = 1, lo = firstAbove(); i >= lo; i--, k++) { // 連続の ごほうび：よろこびの波が 下の階へ つたわる
      const r = S.rooms[i]; after(k * 0.06, () => { r.sq = 0.62; r.gl = Math.max(r.gl || 0, 0.45); r.joy = 1; });
    }
  } else {
    if (S.keep > 0 && (S.combo > 0 || S.zz > 0)) { S.keep--; pop('星が 連続を まもった', f.x, q.y - RH - 14 - FLAG_H,'#54608f', 15); } else { S.combo = 0; loseZ(); }
    burst(f.x, q.y, 5, ['#e8d3a4', '#fff8e6'], 80);
    const tip = q.n ? timing(f, dx) : '', done = S.phase === 'build' && S.placed + (f.type === 'stair' ? 1 : 0) >= S.goal;
    const tm = done || S.cut || lessonDue() ? '' : tip; // つぎに どう 直せば よいかを そえる。授業の さいごの 1部屋（「クリア！」を 読ませる）、帯が 出ている あいだ（2行だと 屋根の 旗に かさなる）、寝がえりの 直前（「あれ…？」を 読ませる）では 言わない
    const y = q.y - RH - 14 - FLAG_H - (tm ? SUB_H : 0);
    if ((done && !S.pd.boss) || lessonDue()) { /* すぐ「できました」が 同じ 屋根の 上に 出るので、「おしい！」などを ならべて 読ませない。寝がえりの 直前も「あれ…？ プリンが…」だけを 読ませる */ }
    else if (off > 20) pop('ぐらっ', f.x, y, '#4a2a16', 18, tm);
    else if (q.n && Math.abs(dx) < snap + 6) pop('おしい！', f.x, y, '#a86a12', 18, tm); // あと少しで「ぴったり」
  }
  buzz(ok ? 14 : off > 24 ? 35 : 8);
  // どすん：重い部屋ほど 画面が 寄って ゆれる。校舎が まだ 低い 1時間目は 大きめに して、1部屋ずつの 手ごたえを 出す（絵だけ。ねむりと 当たりは かわらない。「動きを へらす」設定では 出ない）
  S.punch = Math.max(S.punch, (S.period === 1 && S.rooms.length <= 5 ? 1.7 : 0.55) * (0.7 + R.m * 0.3)); S.shake = Math.max(S.shake, 1.5 + R.m * 1.5);
  S.score += Math.round(100 * R.pt * (ok ? 2 : 1) * (1 + S.combo * 0.1) * scoreMul()); if (S.guide > 0) S.guide--;
  // 説明は 1行。いつも「いま 積んだ部屋」の ことだけを 出す。はじめての部屋は くわしく 長めに、2回目からは すぐ消える
  const old = S.info; if (old && old.nw && old.t < 0.8 && old.k && old.k !== 'class') S.unread[old.k] = 1; // ふつうの教室は 効果が ないので くりかえさない // 読む前に つぎを 積んだ 説明は、その部屋を また 積んだときに もう1回 くわしく 出す
  const nw = !SAVE.seen[f.type] || !!S.unread[f.type]; S.unread[f.type] = 0;
  if (plain() && nw && f.type !== 'class') S.unread[f.type] = 1; // 2時間目に はじめて 積んだ 部屋の 説明は、3時間目から（また 積んだとき）
  // 「とっておき」が ある あいだは、落とす前に スプーンの 下で 同じ ことばを 見せている（draw の TAGS）。積んだ あとに くりかえさず、はじめての 部屋の くわしい 説明だけを 出す
  S.info = plain() || (!nw && (f.type === 'class' || chipsOn())) ? null : { k: f.type, n: R.n, e: nw ? R.eff : TAGS[f.type], nw: nw, t: 0, d: nw ? INFO_T : 1.3 }; // 「教室 ふつう」は 読んでも 役に 立たないので、2回目からは 出さない
  if (old && old.sink && !S.info) S.info = old; else keepSink(old); // 「重みで 沈んだ」を 読んでいる とちゅうなら、そのまま 読ませる
  if (S.info && lessonDue()) { if (nw && f.type !== 'class') S.unread[f.type] = 1; S.info = null; } // このあと すぐ プリンが 寝がえりを うつ。部屋の 説明は つぎに 積んだときに まわして、「あれ…？ プリンが…」だけを 読ませる
  if (S.say && S.say.t < 2.2) S.say = null;
  if (!SAVE.seen[f.type]) { SAVE.seen[f.type] = 1; save(); }
  effect(f.type, room, ok, f.x, q.y);
  if (S.st !== 'play') return; // 放送室の「キーン」などで 起きてしまった
  if (q.n) { const p = pairOf(f.type, S.rooms[q.n - 1].type); if (p && S.st === 'play') makePair(p, room, f.x, q.y); }
  hurt(nz, ok ? 'just' : 'land'); // just：「ぴったり」の 小さな 音。通知表の「起きた 原因」には 出さない（topWhy）
  if (S.st !== 'play' || S.crisis) return;
  milestone(); checkGoal();
}
function effect(type, room, ok, x, y) {
  // 効果は 画面の いちばん下に 出ている（drawInfo）。ここでは 悪いこと（c）と、結果が 毎回ちがうもの（f）だけを、名札を かくさない 屋根の上に出す
  const say2 = (s, c, f) => { if ((c || f) && !plain()) pop(s, x, y - RH - 18 - FLAG_H, c || '#2f5b4a', 15); };
  roomReact(type, ok); // プリンの 顔と 部屋の 音（deep.js）
  if (type === 'music') { if (ok) { heal(8); say2('子守唄', '', 1); SFX.heal(); } else { hurt(2, 'room'); say2('音痴…', '#d2452f'); } for (let i = 0; i < 4; i++) S.parts.push({ k: 'note', x: x + (i % 2 ? 1 : -1) * (room.w / 2 + 10 + (i >> 1) * 13), y: y - RH * 0.6 - (i >> 1) * 14, vx: (i % 2 ? 1 : -1) * 12, vy: -34 - i * 5, g: 0, l: 1.1, m: 1.1, r: 5, c: ok ? '#2f5b4a' : '#d2452f' }); } // 音符は 部屋の 両わきから のぼる。屋根の 上の「おしい！」などの 文字に かさねない（保健室の ハートと 同じ）
  else if (type === 'gym') { S.sqv += 150; say2('はずむ！'); }
  else if (type === 'science') { S.grow = true; say2('次が ふくらむ'); SFX.bubble(); burst(x, y - 30, 12, ['#7fd06a', '#d86fae'], 120); }
  else if (type === 'library') { S.quiet = Math.max(3, S.quiet); say2('しーっ'); SFX.shh(); }
  else if (type === 'nurse') { heal(14); say2('ねむり 回復'); SFX.heal(); for (let i = 0; i < 6; i++) S.parts.push({ k: 'heart', x: x + (i % 2 ? 1 : -1) * (58 + (i >> 1) * 12), y: y - 14 - (i >> 1) * 12, vx: (i % 2 ? 1 : -1) * 10, vy: -50 - Math.random() * 30, g: 0, l: 1.1, m: 1.1, r: 5, c: '#e2607a' }); }
  else if (type === 'kitchen') { S.av += (Math.random() < 0.5 ? -1 : 1) * 0.16; say2('いい におい… 寝がえり', '', 1); }
  else if (type === 'head') { diary('head', 2, '校長先生の 話が あった。先生も 生徒も プリンも ねた。'); S.talk = 7; S.talkI = 0; S.talkS++; S.talkRoom = room; }
  else if (type === 'pool') say2('水の おもり');
  else if (type === 'toilet') say2('まにあった');
  else if (type === 'radio') { hurt(5 * Math.pow(0.5, pk('soft')), 'room'); SFX.howl(); S.shake = 4; say2('キーーン', '#d2452f'); }
  else if (type === 'rabbit') say2('全員 出席');
  else if (type === 'secret') {
    const r = Math.random();
    if (r < 0.4) { heal(25); say2('中は 仮眠室 だった', '', 1); SFX.heal(); }
    else if (r < 0.75) { S.score += 500; say2('へそくり +500', '', 1); SFX.select(); }
    else { S.av += 0.22; hurt(4, 'room'); say2('なにか でてきた', '#d2452f'); SFX.howl(); }
  } else if (type === 'club') { heal(18); say2('寝息が そろった'); SFX.heal(); }
  else if (type === 'art') { S.guide = Math.max(3, S.guide); say2('線を 引いた'); }
  else if (type === 'sewing') { S.sew = 1; S.av *= 0.3; say2('ちくちく 縫いなおし'); for (let i = 0; i < 6; i++) S.parts.push({ k: 'dot', x: x - 40 + i * 16, y: y + 6, vx: 0, vy: 30, g: 0, l: 0.9, m: 0.9, r: 3, c: '#d2452f' }); }
  else if (type === 'pc') { S.lag = 6; say2('更新しています… 3%'); SFX.no(); }
  else if (type === 'staff') { S.time += 6; say2('チャイム +6秒'); SFX.tick(); }
  else if (type === 'roof') { const v = S.floors * 40; S.score += v; say2('いい ながめ +' + v, '', 1); }
  else if (type === 'stair') { room.fl = 2; S.floors++; S.placed++; say2('2階ぶん！', '', 1); }
  else if (type === 'star') { S.keep = 1; say2('星に ねがいを'); burst(x, y - 30, 10, ['#ffe48a', '#fff'], 170, 'star', true); }
  else if (type === 'store') { S.mat++; say2('マット 1まい'); SFX.fluff(); }
}
/* ---------- 組み合わせ ---------- */
const LINK_T = 2.2; // 組み合わせに なった 2部屋を 金の わくで かこむ 秒数。帯を 読む あいだ だけ
function makePair(p, room, x, y) {
  const isNew = !SAVE.pairs[p.id], f = p.fx, k = 1 + pk('pair');
  S.pops = S.pops.filter(q => !((q.sub || q.s === 'ぐらっ' || q.s === 'おしい！') && q.t < 0.05)); // ごほうびと「ぐらっ 少し 待って」を いっしょに 読ませない。組み合わせを 先に よろこぶ
  S.rooms.forEach(r => { r.link = 0; }); room.link = LINK_T; S.rooms.slice(-2).forEach(r => { r.joy = 1.4; }); S.pairs.push(p.id); // どの 2部屋かは 金の わくと、ばんざいする 生徒で 見せる
  diary('p' + p.id, isNew ? 3 : 1, '「' + p.n + '」が あった。' + p.d);
  if (isNew) { SAVE.pairs[p.id] = 1; S.newPairs++; save(); }
  // はじめての登校の 2時間目まで：1つめは、なぜ 出たのか（どの部屋と どの部屋か）を 大きい 1行目に、組み合わせの 名前と いいことを 2行目に。2つめからは 名前と いいことの 1行だけ
  const brief = firstPick() || plain(), tell = brief && S.pairs.length === 1, good = f.heal ? 'ねむり↑' : '得点↑';
  const q2 = tell ? { raw: true, n: p.a === p.b ? ROOMS[p.a].n + 'が ならんだ！' : ROOMS[p.a].n + 'と ' + ROOMS[p.b].n + 'は なかよし！', d: (isNew ? '新発見' : '') + '「' + p.n + '」 ' + good } : brief ? { raw: true, n: '「' + p.n + '」 ' + good } : p; // raw：帯の 1行目を そのまま 出す（drawCut）
  if (!S.crisis) showCut({ p: q2, t: 0, d: (tell || !brief) && isNew ? 2.5 : 1.9, isNew: isNew, brief: brief && !tell }); // 「起きかけ！」には かさねない
  const sc = Math.round(((f.score || 0) + 200) * k * scoreMul()) + (isNew ? 300 : 0); S.score += sc;
  heal((f.heal || 0) + pk('pair') * 5);
  if (f.time) S.time += f.time;
  if (f.calm) { S.av *= 0.2; S.a *= 0.5; }
  if (f.quiet) S.quiet += f.quiet;
  if (f.mat) S.mat += f.mat;
  if (f.guide) S.guide += f.guide;
  if (f.jump) S.sqv += 160;
  const ex = f.heal ? '　ねむり↑' : f.time ? '　チャイム+' + f.time : f.mat ? '　マット+' + f.mat : f.quiet ? '　しずか' : f.calm ? '　ゆれ止め' : '';
  // はじめての 1時間目は 帯だけを 読ませる（点数と ゲージは 上で ふえる）
  // 「ぴったり」と いっしょに できたときは 1行に まとめる。高い校舎では 帯と 屋根の あいだに 2行は 入らず、得点が 最上階の 絵に かさなるため
  const hit = brief ? null : S.pops.find(q => q.t === 0 && q.s.indexOf('ぴったり') >= 0);
  if (hit) {
    hit.s += '　+' + sc + ex; hit.size = Math.min(hit.size, 21); hit.w = popW(hit.s, hit.size, hit.sub);
    const most = L.safe - 24; if (hit.w > most) { hit.size *= most / hit.w; hit.w = most; }
    const m = Math.max(0, L.safe / 2 - hit.w / 2 - 8); hit.x = clamp(hit.x, -m, m);
  } else if (!brief) after(0.25, () => { if (S.st === 'play') pop('+' + sc + ex, x, y - RH - 18 - FLAG_H,'#2f5b4a', 16); });
  S.parts = S.parts.filter(q => q.k !== 'heart' && q.k !== 'star'); // 帯と 金の わくを 読む あいだは、保健室の ハートや「ぴったり」の 星を かさねない
  burst(x, y, 7, ['#ffe48a', '#d2452f', '#fff'], 200, 'star', true); SFX.pair(isNew);
}
// 落ちた部屋の 絵と 名札に かさならないよう、落ちた側と 反対の 屋根の上に出す。横に 逃げきれない 長い文字は さらに 上へ
function slipPop(s, f, d, col, size, sub) {
  S.pops = []; // 落とした けっかは これだけを 読ませる（うすくなりかけの 前の文字も のこさない）
  S.parts.forEach(p => { if (p.k === 'note' || p.k === 'z') p.l = Math.min(p.l, 0.2); }); // 前の 歌の 音符と 寝息の「Z」も すぐ けす。落ちた 部屋と けっかの 文字だけを 見せる
  if (S.info) S.say = null; else if (S.say) S.say.t = Math.min(S.say.t, 0.18); // 説明の あいだは 隠れているので、あとから ちらっと 出さない
  S.flagT = 0; S.flagK = 1; // 「旗の 上で タップ」を 読む しゅんかんに、かならず 旗が 見えるように
  S.slipT = sub ? 1.35 : 1; if (S.info) S.info.t = 0; /* 1.35：助言の 行が うすく なるまで（SUB_SLOW） */ // 読みかけの 説明は、けっかの文字が 消えてから はじめから 読ませる
  S.sayT = Math.max(S.sayT, 2.5); // 寝言も ひっこめる。びくっと したら だまる
  const w = popW(s, size, sub), lim = Math.max(0, L.safe / 2 - w / 2 - 8), far = (f.w + w) / 2, x = clamp(f.x - d * (far + 10), -lim, lim);
  const y = Math.min(f.y - 60, topSpot().y - 56) - (sub ? SUB_H : 0) - (Math.abs(x - f.x) >= far + 2 ? 0 : 52); // 56：はずむ 旗の 先（屋根から 30上）に、助言の 行が ふれない 高さ
  pop(s, x, y, col, size, sub);
}
function keepSink(q) { if (q && q.sink && q.t < 1.2) S.deepN = q.sink; } // 「重みで 沈んだ」の お知らせ（update）を 読む前に 消す ときは、おぼえておいて あとで もう1回 出す
function miss(f, dx) {
  const d = dx < 0 ? -1 : 1, tm = timing(f, dx);
  S.combo = 0; keepSink(S.info);
  if (S.info && (!S.info.nw || S.info.t > 1.5)) S.info = null; // 失敗の文字と 前の部屋の 説明を いっしょに 読ませない
  S.misses++; loseZ(); diary('miss', 2, ROOMS[f.type].n + 'が 落ちた。けが人は なし。みんな かさを もっていた。');
  if (S.newbie && S.period === 1) S.redo = f.type;
  if (S.period <= 2 && S.mode !== 'night') { // 続けて 落としたら スプーンが 待ってくれる
    const slowSay = () => {
      if (S.st !== 'play' || S.phase !== 'build' || S.slip < 2 || S.crisis) return;
      if (S.fall || S.pops.length) { after(0.4, slowSay); return; } // 部屋が 落ちている あいだと、ほかの けっかを 読んでいる あいだは 待つ
      pop('スプーンが ゆっくりに なった', 0, 150, '#2f5b4a', 17);
    };
    S.slip++; if (S.slip === 2 && !plain()) after(1.25, slowSay);
  }
  S.debris.push({ type: f.type, w: f.w, v: f.v, x: f.x, y: f.y, vx: d * 95, vy: -190, rot: 0, vr: d * 4 }); buzz(45);
  umbrella(f.x + d * 60, f.y + 34, 3); // 「つるっ」の文字の うしろに かぶらない所から
  if (S.mat > 0) { S.mat--; SFX.fluff(); slipPop('マットが うけとめた（のこり' + S.mat + '）', f, d, '#2f5b4a', 15, tm); hurt(2, 'drop'); return; }
  S.av += d * 0.07; SFX.crash(); S.shake = 6;
  slipPop('つるっ', f, d, '#d2452f', 24, tm || '旗の 上で タップ'); hurt(14 * Math.pow(0.7, pk('felt')) * (easy() && S.slip > 1 ? 0.5 : 1), 'drop'); // 練習中に つづけて 落としたら、2回目からは 半分だけ
}
// プリンの 横へ 落ちた 教室は、お皿の ふちで 1回「ぽよん」と はねて、うすく なって 消える（絵と 音だけ。ねむりは へらない）。bt：はねてからの 秒数
const BOUNCE_T = 0.6;
function bounceOff(d) {
  d.bt = 0.001; d.y = L.plate + 4; d.vy = -270; d.vr *= -0.8; S.sqv += 45;
  tone(150, { to: 360, d: 0.17, v: 0.13, w: 'triangle' }); tone(360, { to: 210, d: 0.16, v: 0.07, w: 'triangle', dl: 0.15 });
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) S.parts.push({ k: 'puff', x: d.x + q * (16 + i * 9), y: L.plate + 2 - i * 2, vx: q * (40 + i * 24), vy: -10 - i * 8, g: 0, l: 0.45, m: 0.45, r: 5 + i * 1.4, c: '#fff6e0' });
}
function topple() {
  const n = S.rooms.length; if (n < 2) return;
  const p = roomPos(n - 1), r = S.rooms.pop(), d = S.a < 0 ? -1 : 1;
  const fl = r.fl || 1; S.log.pop();
  S.floors = Math.max(0, S.floors - fl); if (S.phase === 'build') S.placed = Math.max(0, S.placed - fl);
  S.misses++; S.combo = 0; loseZ(); if (S.talkRoom === r) S.talk = 0;
  diary('topple', 4, ROOMS[r.type].n + 'が ゆれて くずれた。避難訓練 という ことに した。');
  S.debris.push({ type: r.type, w: r.w, v: r.v, x: p.x, y: p.y, vx: d * 130, vy: -120, rot: p.rot, vr: d * 3 });
  umbrella(p.x + d * 60, p.y + 34, 3); S.a *= 0.55; S.av = -d * 0.12; S.topT = 0; S.warnP = false; /* くずれた あとに「ほっ」と しない */ S.shake = 7; SFX.crash();
  slipPop('くずれた！', { x: p.x, y: p.y, w: r.w }, d, '#d2452f', 22, 'かたむいたら すぐ なでる'); hurt(12, 'sway');
}

/* ---------- 目覚まし時計 ---------- */
function startBoss() {
  if (S.info && S.info.nw && S.info.k && S.info.t < 1.5) S.unread[S.info.k] = 1; // ボスの 黒板と 部屋の 説明を いっしょに 読ませない。読めなかった 分は、つぎに 積んだとき
  keepSink(S.info); S.info = null;
  S.phase = 'boss'; S.item = null; S.wait = 1.2; S.run = null; S.lid = 0; S.cut = null; S.say = null; AU.boss = true; S.bossKind = S.pd.boss === 3 ? 'sun' : S.pd.boss === 4 ? 'jelly' : 'alarm';
  if (S.mode === 'story' && S.pd.boss >= 3) { SAVE.guest = S.pd.boss; save(); } // つぎの 登校では もう 片方が くる
  if (S.pd.boss === 3) {
    S.boss = { kind: 'sun', st: 'fight', y: Math.max(L.spoon + 36, (L.spoon + L.top - L.max * RH) / 2 - 38), t: 0, t0: 0, ring: 7.5, ringMax: 6.5, again: S.mode === 'night' || S.mode === 'endless', panes: [0, 1, 2, 3].map(() => ({ on: false, k: 0 })) };
    board('sun', { a: S.mode === 'night' ? '朝日 襲来' : '西日 襲来', b: S.mode === 'night' ? '朝だと バレる！' : 'まぶしくて 起きてしまう！', c: 'カーテンを 4まい しめろ', t: 0, d: 2 }, 'スプーンが あいた窓の 上に きたら タップ'); SFX.shine(); return;
  }
  if (S.pd.boss === 4) {
    S.boss = { kind: 'jelly', st: 'fight', side: 1, x: L.vw / 2 + 60, t: 0, t0: 0, need: bossWon('jelly') ? 8 : 6, got: 0, n: 0, spawn: 0.4, words: [], hop: 0 };
    board('jelly', { a: 'となりのゼリー 来訪', b: 'プリンを 遊びに さそっている', c: '声を タップで 割れ！', t: 0, d: 2 }, '青い「おやすみ」だけは 割らない'); SFX.poke(); return;
  }
  S.boss = { kind: 'alarm', x: L.vw / 2 + 60, y: Math.max(224, (L.spoon + L.top - L.max * RH) / 2 + 3), ph: 0, hp: S.pd.boss === 2 || !bossWon('alarm') ? 2 : 3, st: 'fight', ring: 10, ringMax: 9, fut: 0, t: 0, snooze: S.pd.boss === 2, tk: 0 };
  board('alarm', { a: '目覚まし時計 襲来', b: '鳴ったら 起きてしまう！', c: '布団を ' + S.boss.hp + 'まい かぶせろ', t: 0, d: 2 }, 'スプーンが 赤い輪の 上に きたら タップ');
  SFX.alarm();
}
const OUCH_T = 0.6, HA_T = 1.1;
function bossLaugh(b) { // はずした・声が とどいた：ボスが ケケケと 笑う。文字は 出さない
  if (!b || b.st !== 'fight') return; b.ha = HA_T; b.ouch = 0;
  for (let i = 0; i < 4; i++) tone(b.kind === 'jelly' ? 620 : 980, { to: b.kind === 'jelly' ? 820 : 720, d: 0.07, v: 0.045, w: 'triangle', dl: 0.12 + i * 0.11 });
}
function bossMock(b) { // やられた ふりから 起きなおした とき：黒板が きえても しばらく 笑っている
  after(0.8, () => { if (S.st === 'play' && S.boss === b && b.st === 'fight') { bossLaugh(b); b.ha = 1.9; } });
}
function bossHit(b, k) { // ボスに きいた 手ごたえ：一瞬 止まって、画面が すこし 寄る。きくたびに 音が 高くなる（k：何回め）
  b.ouch = OUCH_T; b.ha = 0; S.stop = Math.max(S.stop, 0.045); S.punch = Math.max(S.punch, 0.8); buzz(16);
  tone(degHz(k * 2, 392), { d: 0.3, v: 0.1, w: 'triangle', dl: 0.03 }); tone(degHz(k * 2 + 4, 392), { d: 0.34, v: 0.06, w: 'triangle', dl: 0.09 });
}
function bossTick(dt) {
  const b = S.boss; if (!b) return; b.t += dt;
  b.ouch = Math.max(0, (b.ouch || 0) - dt); b.ha = Math.max(0, (b.ha || 0) - dt); // ouch：やられた 顔 ha：とくいげに 笑う（のこり 秒数。絵は draw.js）
  if (b.kind === 'sun') { sunTick(b, dt); return; }
  if (b.kind === 'jelly') { jellyTick(b, dt); return; }
  if (b.st === 'fight') {
    b.ph += dt * (b.sp || (b.snooze ? 1.3 : 1.15)); // sp：スヌーズで 起きなおした あとの 速さ。さいごの 山場なので、前半より 速い
    const x0 = b.x; b.x = lerp(b.x, Math.sin(b.ph) * 112, Math.min(1, dt * 4));
    if (dt > 0) b.vx = lerp(b.vx || 0, (b.x - x0) / dt, 0.3); // うごく速さ。「いま！」の 計算に つかう
    if (!S.banner) b.ring -= dt; // 黒板を 読んでいる あいだは 鳴らない
    if (b.ring <= 0 && S.fall && S.fall.miss === undefined) b.ring = 0.001; // もう 落とした 布団は、時計の 高さを すぎるまで 待つ（授業の チャイムと 同じ）。とどく 直前に 鳴って くやしい 思いを させない
    if (b.ring < 1.6) { b.tk -= dt; if (b.tk <= 0) { b.tk = 0.2; SFX.tick(); } }
    if (b.ring <= 0) {
      b.ring = b.ringMax; SFX.alarm(); S.shake = 10; S.sqv += 140; hopAll(8); S.av += (Math.random() < 0.5 ? -1 : 1) * 0.12; // 音で 校舎の 中みも とびあがる
      pop('ジリリリリ！', b.x, b.y - 46, '#d2452f', 26); hurt(15 * Math.pow(0.5, pk('soft')));
    }
  } else {
    if (!b.snooze) b.y = Math.max(162, b.y - 46 * dt); // ねむりゲージの うしろまでは のぼらない
    if (b.snooze && b.t > 1.9) {
      b.snooze = false; b.st = 'fight'; b.hp = 2; b.fut = 0; b.ring = 8; b.ringMax = 7; b.t = 0; b.y = Math.max(224, b.y);
      b.sp = S.newbie ? 1.5 : 1.75; bossMock(b);
      S.phase = 'boss'; S.wait = 0.4; SFX.alarm(); S.shake = 8; hopAll(9);
      S.banner = { a: 'スヌーズ機能つき', b: 'そういう やつ だった', t: 0, d: 1.7 };
    } else if (!b.snooze && b.t > 1.6 && !b.done) { b.done = true; endPeriod(); }
  }
}
const allShut = () => S.phase === 'boss' && !!S.boss && S.boss.kind === 'sun' && S.boss.panes.every(p => p.on); // 窓が ぜんぶ しまっている あいだは、つぎの カーテンを 出さない。起きかけが かさなって 窓の あくのが おくれても、むだに 落として 笑われない
function sunTick(b, dt) {
  b.t0 += dt; b.panes.forEach(p => { p.k = lerp(p.k, p.on ? 1 : 0, 1 - Math.exp(-11 * dt)); });
  if (b.st === 'sleep') { if (b.t > 1.6 && !b.done) { b.done = true; endPeriod(); } return; }
  const open = b.panes.filter(p => !p.on).length;
  if (!S.banner && open) b.ring -= dt; // ぜんぶ しまっている あいだは まぶしくない
  if (b.ring <= 0 && S.fall) b.ring = 0.001; // もう 落とした カーテンは、窓に とどくまで 待つ（時計の 布団と 同じ）
  if (b.ring <= 0) {
    b.ring = b.ringMax; SFX.shine(); S.shake = 5; S.flash = 1; pop('まぶしっ！', 0, L.top + 56,'#d2452f', 26);
    hurt((3 + open * 3.2) * Math.pow(0.6, pk('soft')));
  }
}
/* となりのゼリー：声が山なりに飛んでくる。割る。「おやすみ」は割らない */
const J_BAD = ['あそぼ！', 'ねえねえ', 'おきて！', 'ひま？', 'かくれんぼ', 'みてみて', 'まだ ねてる？'];
function jellyTick(b, dt) {
  b.t0 += dt; b.hop = Math.max(0, b.hop - dt * 2.4);
  const tx = b.st === 'sleep' && b.t > 0.7 ? b.side * (L.vw / 2 + 90) : b.side * 112; // プリンの ふちに のる位置
  b.x = lerp(b.x, tx, 1 - Math.exp(-5 * dt));
  if (b.st === 'sleep') { b.words = []; if (b.t > 1.7 && !b.done) { b.done = true; endPeriod(); } return; }
  if (S.banner) return;
  b.spawn -= dt;
  if (b.spawn <= 0) {
    b.n++; b.spawn = Math.max(0.5, 0.95 - b.n * 0.03); b.hop = 1;
    const good = b.n % 5 === 4, x = b.x - b.side * 10;
    b.words.push({ s: good ? 'おやすみ' : J_BAD[(Math.random() * J_BAD.length) | 0], good: good, x: x, y: L.top - 74, vx: (-x + (Math.random() - 0.5) * 110) / 2.5, vy: -(230 + Math.random() * Math.min(110, L.top * 0.2)), t: 0 });
    tone(good ? 520 : 760 + Math.random() * 200, { to: good ? 390 : 1150, d: 0.13, v: 0.09, w: 'triangle' });
    if (b.n % 4 === 0) b.side = -b.side;
  }
  for (const w of b.words) {
    w.t += dt; w.vy += 250 * dt; w.x += w.vx * dt; w.y += w.vy * dt;
    if (w.vy > 0 && w.y > L.top + 34) {
      w.dead = true; poke(w.x, 160); S.sqv += 60;
      if (w.good) { heal(6); pop('ねむり↑', w.x, L.top + 56,'#2f5b4a', 15); SFX.heal(); }
      else { pop('きこえた…', w.x, L.top + 56,'#d2452f', 17); SFX.no(); S.shake = 4; bossLaugh(b); hurt(6.5 * Math.pow(0.7, pk('felt'))); if (S.st !== 'play') return; }
    }
  }
  b.words = b.words.filter(w => !w.dead);
}
function popWord(p) { // p が無いときは いちばん下の声
  const b = S.boss; if (!b || b.kind !== 'jelly' || b.st !== 'fight') return false;
  let best = null, bd = 1e9;
  b.words.forEach(w => { const d = p ? Math.max(Math.abs(p.x - w.x) / 1.4, Math.abs(p.y - w.y)) : w.good ? 1e9 : (w.vy > 0 ? 0 : 1000) - w.y; if (p && d > (w.good ? 28 : 46)) return; if (d < bd) { bd = d; best = w; } }); // 割る声は 広めに、「おやすみ」は せまく あたる
  if (!best) return false;
  b.words = b.words.filter(w => w !== best);
  if (best.good) { pop('それは 割らなくていい', best.x, best.y, '#6b3416', 14); SFX.no(); hurt(2); return true; }
  b.got++; bossHit(b, b.got - 1); S.score += 150; SFX.bubble(); burst(best.x, best.y, 10, ['#fffdf3', '#9be08a', '#ffe48a'], 140); pop('パチン', best.x, best.y - 14, '#2f5b4a', 17);
  if (b.got >= b.need) { b.st = 'sleep'; b.t = 0; bossDown(b.x, L.top - 40); heal(10); SFX.heal(); S.score += 1000; pop('「じゃ、また あした！」', b.side * 60, roofY(),'#2f5b4a', 18); }
  return true;
}
function hitPane(x) {
  const b = S.boss, i = paneAt(b, x), p = b.panes[i];
  if (p.on) { SFX.no(); bossLaugh(b); pop('もう しまってる', x, b.y + 50, '#6b3416', 15); return; }
  p.on = true; bossHit(b, b.panes.filter(q => q.on).length - 1); b.ring = Math.min(b.ringMax, b.ring + 1.3); S.score += 250; SFX.curtain(); burst(x, b.y + 10, 8, ['#7fb09a', '#e0a52e'], 110);
  pop('シャッ', x, b.y + 46, '#2f5b4a', 22);
  if (b.panes.every(q => q.on)) {
    if (b.again) {
      b.again = false; b.ring = b.ringMax; S.wait = 0.9; // ぜんぶ しまっている あいだは、つぎの カーテンを 出さない（落としても「もう しまってる」に なるだけ なので）
      const reopen = () => {
        if (S.st !== 'play' || S.boss !== b) return;
        if (S.crisis) { after(0.7, reopen); return; } // 起きかけの さいちゅうに 黒板を かさねない
        const o = Math.random() < 0.5 ? [0, 2] : [1, 3]; o.forEach(j => { b.panes[j].on = false; });
        S.banner = { a: S.mode === 'night' ? 'まだまだ のぼるぞ' : 'まだ しずまないぞ', b: 'カーテンが 2まい あいた', t: 0, d: 1.6 }; SFX.shine(); S.shake = 6; bossMock(b);
      };
      after(0.7, reopen);
    } else { b.st = 'sleep'; b.t = 0; bossDown(0, b.y + 38); S.item = null; S.wait = 99; heal(10); SFX.heal(); S.score += 1000; pop(S.mode === 'night' ? '朝日も あきらめた' : '西日も しずんだ', 0, b.y + 40, '#2f5b4a', 22); }
  }
}
function bossDown(x, y) { // ボスを 寝かせた しゅんかんの 手ごたえ
  if (S.boss && !SAVE.mini['won_' + S.boss.kind]) { SAVE.mini['won_' + S.boss.kind] = 1; save(); } // つぎからは 本気の ボスに なる（lesson.js の bossWon）
  S.stop = 0.12; S.punch = 1.4; S.petT = 1; S.ow = 0; buzz([25, 40, 25]); burst(x, y, 20, ['#ffe48a', '#fff', '#c9b6ff'], 230, 'star');
  S.parts.push({ k: 'ring', x: x, y: y, vx: 0, vy: 0, g: 0, l: 0.6, m: 0.6, r: 40, c: '#ffe48a' });
  S.rooms.forEach(r => { r.joy = 1.4; }); // 校舎の 生徒も ばんざい
}
function hitBoss() {
  const b = S.boss; b.hp--; b.fut++; bossHit(b, b.fut - 1 + (b.sp ? 2 : 0)); b.ring = Math.min(b.ringMax, b.ring + 3); SFX.fluff(); S.shake = 3;
  burst(b.x, b.y - 20, 14, ['#fff', '#ffe8dc', '#e2705c'], 150); S.score += 300;
  pop('もふっ', b.x, b.y - 46, '#6b3416', 24);
  if (b.hp <= 0) { b.st = 'sleep'; b.t = 0; bossDown(b.x, b.y); S.item = null; S.wait = 99; heal(10); SFX.heal(); S.score += 1000; after(0.4, () => { if (S.st === 'play') pop('時計も ねた', b.x, b.y + 50, '#2f5b4a', 20); }); }
}

/* ---------- 起床 ---------- */
function blastOff(k) { // いちばん上の 教室が ロケットのように 飛んでいく。もどって こない（右の ものさしで 高さを 数えている さいちゅうに 落ちてこないように）
  const i = S.rooms.length - 1; if (S.st !== 'wake' || i < 0) return;
  const p = roomPos(i), r = S.rooms.pop();
  S.debris.push({ type: r.type, w: r.w, v: r.v, x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: -300, rot: p.rot, vr: (Math.random() - 0.5) * 0.9, fly: true });
  tone(degHz(k * 2, 261.63), { to: degHz(k * 2 + 7, 261.63), d: 0.34, v: 0.1, w: 'triangle' });
}
function drawFlame(c, d) { // 飛んでいく 教室の 床の 火
  c.save(); c.translate(d.x, d.y); c.rotate(d.rot);
  for (const q of [-0.3, 0, 0.3]) for (const z of [[1, '#ff9a4e'], [0.55, '#ffe48a']]) {
    const h = (22 + Math.sin(S.t * 55 + q * 20) * 7) * z[0], w = 8 * z[0], x = q * d.w;
    c.fillStyle = z[1]; c.beginPath(); c.moveTo(x - w, -1); c.quadraticCurveTo(x - w * 0.6, h * 0.5, x, h); c.quadraticCurveTo(x + w * 0.6, h * 0.5, x + w, -1); c.closePath(); c.fill();
  }
  c.restore();
}
// 一時停止の「ぜったいに 押すな」：1回めは「本当に？」と きくだけ。2回めで 起きる（押しまちがいで 校舎を 失わないように）
let askAt = 0, askT = 0;
function wakeAsk(on) {
  clearTimeout(askT); askAt = on ? performance.now() : 0; $('wakeUp').classList.toggle('ask', on);
  $('wakeA').textContent = on ? '本当に？ 廃校に なるよ' : 'ぜったいに 押すな'; $('wakeB').textContent = on ? 'もう一度 押すと プリンが 起きる' : '押しても いいことは ない';
  if (on) askT = setTimeout(() => wakeAsk(false), 6000); // 6秒 まよったら もとに もどす
}
function wakePush() {
  if (S.st !== 'play' || !S.paused) return;
  if (!askAt) { SFX.creak(); buzz(30); wakeAsk(true); return; }
  if (performance.now() - askAt < 500) return; // つづけて 2回 たたいただけでは 起きない
  wakeAsk(false); wakeSelf();
}
function wakeSelf() { // わざと 起こす。校舎が 飛んでいく ところを だれでも 見られるように
  if (S.st !== 'play' || !S.paused) return;
  S.paused = false; S.back = 0; show(null); S.pops = []; S.fever = 0; S.why = { self: 999 }; S.sleep = 0;
  diary('self', 5, '「押すな」と 書いてある ボタンを 押した人が いる。'); startWake();
}
function startWake() {
  S.wakeSay = pickWake(); S.near = S.why.self ? '' : nearMiss(); S.fly = flyOf(); S.flyB = Number(SAVE.fly) || 0; // ボスを 片づける 前に しらべる
  if (S.flyB && S.fly > S.flyB) after(FLY_AT + FLY_T, () => { if (S.st === 'wake') { SFX.coin(); burst(flyX(), flyY(S.fly), 12, ['#ffe48a', '#fff', '#ff9f8a'], 150, 'star'); } });
  if (S.log.length && !CALM) after(FLY_AT + FLY_T, () => { if (S.st === 'wake') [14, 18, 21].forEach((d, i) => tone(degHz(d, 523.25), { d: 0.6, v: 0.05, dl: i * 0.06 })); }); // 空の むこうで キラッ（drawFarSchool）
  S.lunch = null; S.clean = null; S.chat = null; if (S.les) S.les.on = false; ptr = null;
  S.st = 'wake'; S.wakeT = 0; S.slept = S.t; S.woke = true; S.item = null; S.fall = null; S.lid = 0; S.boss = null; S.banner = null; S.say = null; S.talk = 0; S.run = null; S.cut = null; S.dream = null; S.crisis = null; S.info = null;
  AU.bgm = false; AU.boss = false; document.body.classList.remove('playing');
  after(0.8, () => {
    SFX.wake(); buzz([70, 40, 220]); S.shake = 16; S.sqv = -900; S.sv = 260;
    const up = S.rooms.length - firstAbove(); for (let i = 0; i < up; i++) after(i * 0.08, () => blastOff(i)); // 上の 階から じゅんばんに 飛んでいく（地下の 教室は のこる）
    umbrella(0, L.top - 60, 9); burst(0, L.top - 10, 34, ['#ffdc78', '#8f4a1f', '#fff'], 420);
    pop('おはよう！！', 0, L.top - 110, '#d2452f', 40);
  });
  after(WAKE_TALK, () => { if (S.st === 'wake') { S.sqv -= 380; SFX.poke(); } }); // のびを しながら ひとこと
  after(WAKE_SEAL + 0.1, () => { if (S.st === 'wake') { SFX.stamp(); S.shake = 9; S.sqv += 240; buzz(40); } }); // 「廃校」の はんこ
  after(WAKE_END, () => showResult(true));
}

/* ---------- 通知表 ---------- */
function schoolName() {
  const ks = topRooms(S.log), a = ks[0] ? ROOMS[ks[0]].nm : '普通', b = ks[1] ? ROOMS[ks[1]].nm : '', f = S.floors;
  return { full: 'ぷるぷる立 ' + a + b + (f < 6 ? '分校' : f < 14 ? '小学校' : f < 22 ? '中学校' : f < 34 ? '高校' : f < 50 ? '大学' : '大学院'), short: a };
}
function sleptSay() { const s = Math.floor(S.slept || S.t); return (s >= 60 ? Math.floor(s / 60) + '分' : '') + s % 60 + '秒'; } // 登校してから 起きる（下校する）までの 長さ
function showResult(woke) {
  if (S.st === 'result') return;
  S.st = 'result'; S.woke = woke; AU.bgm = false; document.body.classList.remove('playing');
  const en = S.mode === 'endless', f = S.floors, bk = (BESTS[S.mode] || BESTS.story)[0], fk = (BESTS[S.mode] || BESTS.story)[1];
  const green = rookie(); // この回が おわるまで「はじめての登校」だったか
  let first = 0; // その日 はじめての「きょうの時間割」
  if (S.day && SAVE.dKey !== todayKey()) { SAVE.dKey = todayKey(); SAVE.dBest = 0; SAVE.dBestF = 0; SAVE.days++; first = 5; }
  if (S.mode === 'story') SAVE.far = Math.max(Number(SAVE.far) || 0, S.period); // いちばん 先まで 行けた 時間目
  SAVE.tot.plays++; if (S.newbie) SAVE.tot.cont = SAVE.tot.plays - (!woke || passed() ? 1 : 0); // visits()：4時間目まで 行けたら 1、それまでは 0 のまま
  SAVE.tot.drop += S.misses; SAVE.tot.eat += S.eat;
  S.opened = green && !rookie(); // タイトルに 新しい 遊びかたが ふえた（fillTip で 知らせる）
  if (S.mode === 'story' && !S.why.self) { // わざと 起こした ときは 数えない。つづけて 早く 起こしてしまったら、次は すこし 起きにくくする。4時間目まで 行けたら もとに もどす
    if (woke && S.period < 4) SAVE.tired = Math.min(3, (Number(SAVE.tired) || 0) + 1); else if (!woke || S.from < 4) SAVE.tired = 0;
  }
  const isNew = S.score > (SAVE[bk] || 0);
  SAVE[bk] = Math.max(SAVE[bk] || 0, S.score); SAVE[fk] = Math.max(SAVE[fk] || 0, f); if (!woke) SAVE.clears = (SAVE.clears || 0) + 1;
  const got = Math.max(1, S.period - S.from) + Math.min(20, Math.floor(S.score / 2000)) + S.newPairs + S.hana + (woke ? 0 : 5) + first; SAVE.unit += got;
  const fly = woke ? S.fly || flyOf() : 0, flyNew = fly > (Number(SAVE.fly) || 0); if (flyNew) SAVE.fly = fly; // 校舎が 飛んだ高さ
  const aw = giveAwards(woke); if (aw) after(1.6, () => { if (S.st === 'result') SFX.coin(); });
  if (S.log.length > 2) {
    SAVE.album.unshift({ n: schoolName().full, s: S.score, f: f, ok: woke ? 0 : 1, p: pud().id, l: S.log.slice(0, 96) });
    SAVE.album = SAVE.album.slice(0, 12);
  }
  save();
  $('rUnit').textContent = !shopOn() ? '' : (first ? '日直ボーナスこみ ' : '') + '+' + got + ' 単位（いま ' + SAVE.unit + '）';
  drawCrest($('crest'), S.log); fillTip(woke, isNew, bk); fillDiary(woke);
  // 2時間目より先で 起きたら、その時間目から やり直せる（校則は そのまま・点数は 0から）
  CONT = woke && S.period > 1 && (S.mode === 'story' || S.mode === 'night') ? { mode: S.mode, p: S.period, perks: Object.assign({}, S.perks), nb: S.newbie, guest: S.guest } : null; // guest：負けた ボスに もう一度 いどめるように、同じ 相手の まま
  const ct = $('cont'); ct.style.display = CONT ? '' : 'none'; ct.textContent = '';
  if (CONT) { ct.appendChild(document.createTextNode(CONT.p + '時間目から')); ct.appendChild(el('small', '', '校則そのまま・0点から')); }
  $('again').textContent = CONT ? '最初から' : 'もう一回 寝かせる'; $('again').classList.toggle('sub', !!CONT);
  const can = PUDS.some(p => !SAVE.puds[p.id] && p.cost <= SAVE.unit) || GOODS.some(q => goods(q.id) < q.cost.length && q.cost[goods(q.id)] <= SAVE.unit);
  $('toShop').style.display = shopOn() ? '' : 'none'; $('toShop').textContent = can ? '購買部で 買える！' : '購買部';
  drawPhoto($('photo'), S.log, pud(), null, woke);
  const nm = schoolName(), G = ['がんばろう', 'よい', 'たいへんよい'];
  $('rKind').textContent = woke ? S.period + '時間目「' + S.pd.sub + '」で 起床・廃校' : S.mode === 'night' ? '深夜補習 修了・もう 朝です' : '全6時間 完走・開校おめでとう';
  if (S.from > 1) $('rKind').textContent = S.from + '時間目から：' + (woke ? $('rKind').textContent : S.mode === 'night' ? '深夜補習 修了' : '下校まで 完走・開校おめでとう');
  if (S.day) $('rKind').textContent = S.day.n + '　' + $('rKind').textContent;
  $('rSchool').textContent = nm.full;
  $('rScore').textContent = '0点'; S.count = 0; // update で 数えあげる
  const fl = $('rFloors'); fl.textContent = ''; fl.appendChild(el('span', '', f + '階建て')); fl.appendChild(el('span', '', sleptSay() + ' 寝かせた'));
  const nb = document.createElement('span'); nb.className = isNew ? 'new' : ''; nb.textContent = isNew ? '新記録！' : '最高 ' + SAVE[bk].toLocaleString('ja-JP') + '点'; fl.appendChild(nb);
  const pr = S.perfects / Math.max(1, S.log.length);
  const rows = [
    ['ねかしつけ', G[!woke ? 2 : S.period >= 3 ? 1 : 0]],
    ['先生の 花まる ' + S.hana + 'こ', G[S.hana >= 2 ? 2 : S.hana ? 1 : 0]],
    ['ぴったり積む力（最大 ' + S.maxCombo + '連続）', G[pr > 0.45 ? 2 : pr > 0.2 ? 1 : 0]],
    ['落とさない力（' + S.misses + '回 落とした）', G[S.misses === 0 && f > 4 ? 2 : S.misses <= 2 ? 1 : 0]],
    ['組み合わせ ' + S.pairs.length + '回' + (S.newPairs ? '（新発見 ' + S.newPairs + '）' : ''), G[S.pairs.length >= 5 ? 2 : S.pairs.length >= 2 ? 1 : 0]]
  ];
  if (S.newbie && !S.hana) rows.splice(1, 1); // まだ 教わっていない 花まるを「がんばろう」と 言わない
  if (fly) rows.unshift(['打ち上げ高度（' + flySay(fly) + '）', fly + 'm' + (flyNew ? ' 最高！' : '')]);
  const tb = $('rTable'); tb.textContent = '';
  rows.forEach(r => { const tr = document.createElement('tr'); r.forEach(s => { const td = document.createElement('td'); td.textContent = s; tr.appendChild(td); }); tb.appendChild(tr); });
  const fav = favRoom(); // いちばん 多く 積んだ 部屋の 名前を まぜて、「この学校」への ひとことに する
  const bad = ['「よく寝たー！ …あれ？ 頭が かるい」', '「いま、夢で 学校に いってた」', '「だれか のってた？ 気のせいか」', '「おなか すいた。あ、ぼくが 食べ物か」', '「いま、空に なにか 飛んでった」', '「また ねるから、また のせて いいよ」'].concat(S.log.length ? ['「' + fav + 'の 夢を 見た。やけに 重かった」', '「あたまに ' + fav + 'の あとが ついてる」', '「さっきの ' + fav + '、けっこう 好きだった」'] : []);
  const good = ['「むにゃ… きょうは いい 重さ だった…」', '「…ぐう」（6時間 一度も 起きなかった）', '「むにゃ… ' + fav + 'が いちばん 落ちつく…」', '「あしたも… ' + fav + '… おねがいします…」'];
  const pool = woke ? bad : good; $('rSay').textContent = 'プリンより：' + pool[(Math.random() * pool.length) | 0];
  const rank = en ? (f >= 40 ? 3 : f >= 22 ? 2 : f >= 8 ? 1 : 0) : !woke ? 3 : S.period >= 4 ? 2 : S.period >= 2 ? 1 : 0;
  drawStamp($('stamp'), rank);
  POSTER = { a: { n: nm.full, s: S.score, f: f, ok: woke ? 0 : 1, p: pud().id, l: S.log.slice(0, 96), fly: fly }, q: $('rSay').textContent.replace('プリンより：', ''), r: rank };
  // 校歌
  S.songLines = songOf(S.log);
  const ly = $('rLyrics'); ly.textContent = '';
  const h = document.createElement('div'); h.textContent = '♪ 校歌'; ly.appendChild(h);
  S.songLines.forEach(l => { const d = document.createElement('div'); d.className = 'ln'; d.textContent = l.s; ly.appendChild(d); });
  show('result'); $('result').scrollTop = 0; SFX.stamp();
  after(0.9, sing);
}
function sing() { if (S.st !== 'result' || !S.songLines) return; S.songAt = performance.now(); S.songI = -1; playSong(S.songLines.map(l => l.m)); }
function songTick() {
  if (!S.songAt) return;
  const e = (performance.now() - S.songAt - 150) / (SONG_E * 1000);
  let i = Math.floor(e / 8);
  if (i >= S.songLines.length) { S.songAt = 0; i = -1; after(1.7,() => { if (!S.songAt) stopSong(); }); }
  singPhoto(i < 0 ? -1 : e, S.songLines[i]);
  markLine(i);
}
function singPhoto(e, l) { // 記念写真の 校舎も いっしょに 歌う（部屋が 多いときと、動きを へらす設定のときは 止まったまま）
  if (CALM || S.log.length > 35) return;
  const now = performance.now(); if (e >= 0 && now - S.phT < 45) return; // 1秒に 20回くらいで 十分
  S.phT = now; drawPhoto($('photo'), S.log, pud(), e >= 0 && l ? { e: e, k: l.k, all: !l.k } : null, S.woke);
  const b = Math.floor(e / 2); if (e >= 0 && b !== S.songB) { S.songB = b; S.sqv += 60; } // うしろの プリンも 拍に あわせて はずむ
}
function hushSong() { if (!S.songAt) return; stopSong(); S.songAt = 0; singPhoto(-1); markLine(-1); }
function markLine(i) {
  if (i !== S.songI) { S.songI = i; const ls = $('rLyrics').querySelectorAll('.ln'); for (let k = 0; k < ls.length; k++) ls[k].classList.toggle('now', k === i); }
}
function goTitle() {
  stopSong(); AU.boss = false; S = fresh(); S.st = 'title'; L.top = L.base; document.body.classList.remove('playing'); AU.bgm = true; show('title'); bestTxt();
}
function nudgeStart() { // 2回目からは ボタンが いくつも あるので、空いた所を さわったら「登校する」を はねさせて 知らせる
  const b = $('goStory'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
  clearTimeout(nudgeT); nudgeT = setTimeout(() => b.classList.remove('nudge'), 1200);
}
let nudgeT = 0;
function bestTxt() {
  const day = dailyOf(), dn = SAVE.dKey === todayKey() && SAVE.dBest;
  document.body.classList.toggle('first', isFirst()); // はじめての人には「登校する」だけ
  // 1回 遊んだら 図鑑、2回 遊んだら 購買部、4時間目まで 行けたら 放課後（2回 遊んでいれば 日替わりも）、深夜補習は 完走してから
  // 放課後と 日替わりは、「はじめての登校」が おわるまで 出さない（まだ 教わっていない 仕組みが いちどに ぜんぶ 出てしまうため）
  $('goShop').style.display = shopOn() ? '' : 'none'; $('goDaily').style.display = shopOn() && !rookie() ? '' : 'none'; $('goEndless').style.display = rookie() ? 'none' : ''; $('goNight').style.display = SAVE.clears ? '' : 'none';
  $('goDaily').textContent = 'きょうは「' + day.n + '」' + (dn ? ' 最高' + dn.toLocaleString('ja-JP') : '');
  $('goNight').classList.toggle('lock', !SAVE.clears); $('nightSub').textContent = SAVE.clears ? (SAVE.nBest ? '修了 ' + (SAVE.aw.night ? '済' : 'まだ') : '新しい!') : '完走で開く';
  const e = $('bestTxt');
  if (!SAVE.best && !SAVE.endless) { e.style.display = 'none'; return; }
  e.style.display = ''; e.textContent = '最高 ' + SAVE.best.toLocaleString('ja-JP') + '点' + (SAVE.endlessF ? '　放課後 ' + SAVE.endlessF + '階' : '') + (shopOn() ? '　' + SAVE.unit + '単位' : ''); // まだ 知らない ものは 書かない
}

/* ---------- 更新 ---------- */
function soft(dt) { // やわらかさの計算
  S.sv += (-95 * S.s) * dt; S.sv *= Math.exp(-3.4 * dt); S.s = clamp(S.s + S.sv * dt, -34, 34);
  S.sqv += (-130 * S.sq) * dt; S.sqv *= Math.exp(-4.6 * dt); S.sq = clamp(S.sq + S.sqv * dt, -70, 34);
  const w = S.w, v = S.wv;
  for (let i = 0; i < WN; i++) { const l = w[Math.max(0, i - 1)], r = w[Math.min(WN - 1, i + 1)]; v[i] += ((l + r - 2 * w[i]) * 380 - w[i] * 60) * dt; }
  const k = Math.exp(-3 * dt);
  for (let i = 0; i < WN; i++) { v[i] *= k; w[i] = clamp(w[i] + v[i] * dt, -14, 14); }
}
function sinkFx(dn) { // 教室が プリンに 沈みきった しゅんかん：ずぷっと 鳴り、両わきから あわが のぼり、中の 生徒が おどろく
  const r = S.rooms[dn - 1]; if (!r) return;
  const p = roomPos(dn - 1), y = surfY(); r.joy = 1.3; SFX.sink(); poke(p.x, -80);
  for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1; S.parts.push({ k: 'bub', x: p.x + d * (r.w / 2 + 4 + Math.random() * 12), y: y + 34 + Math.random() * 26, vx: d * 5, vy: -26 - Math.random() * 20, g: 0, l: 0.7 + Math.random() * 0.3, m: 1, r: 2 + Math.random() * 3, c: '#fff6dc' }); }
}
function tower(dt) {
  const n = S.rooms.length, fa = firstAbove();
  const sinkTo = Math.max(0, n - maxUp()) * RH;
  if (!S.woke && !titleAwake()) S.sink = lerp(S.sink, sinkTo, 1 - Math.exp(-3 * dt));
  let eq = 0, pools = 0;
  if (n) {
    const bx = S.rooms[fa].x; let m = 0, c = 0;
    for (let i = fa; i < n; i++) { const q = ROOMS[S.rooms[i].type].m; m += q; c += (S.rooms[i].x - bx) * q; if (S.rooms[i].type === 'pool') pools++; }
    eq = c / m * 0.0045 + bx * 0.0011;
    // やわらかいプリンの中で、校舎はゆっくり真ん中へもどる
    const mv = bx * (1 - Math.exp(-0.35 * dt));
    for (let i = 0; i < n; i++) S.rooms[i].x -= mv;
    if (S.sew > 0) { S.sew -= dt; const b0 = S.rooms[fa].x, u = 1 - Math.exp(-2.4 * dt); for (let i = fa + 1; i < n; i++) S.rooms[i].x = lerp(S.rooms[i].x, b0, u); }
    const dn = Math.floor(Math.min(S.sink, sinkTo) / RH + 0.1);
    if (S.st === 'play' && dn > S.deep) { S.deep = dn; sinkFx(dn); if (dn === 1 || dn % 5 === 0) S.deepN = dn; }
  }
  if (S.st === 'play' && S.phase === 'build' && n > 1) {
    if (hasGim('wind')) eq += Math.sin(S.t * 0.8) * 0.055;
    if (S.run) eq += S.run.d * 0.055;
  }
  const na = n - fa, K = 7 + (5 - Math.min(5, na)) * 2, D = 0.85 * pud().calm + pools * 0.6 + (S.talk > 0 ? 2.5 : 0);
  S.av += (eq - S.a) * K * dt; S.av *= Math.exp(-D * dt); S.a = clamp(S.a + S.av * dt, -0.42, 0.42);
  if (S.st !== 'play' || S.crisis) return;
  if (easy()) { // 1時間目は くずれない・揺れで 起きない
    if (Math.abs(S.a) > 0.2) { S.a = clamp(S.a, -0.2, 0.2); S.av *= -0.3; }
    S.topT = 0; return;
  }
  const won = S.phase === 'boss' && !!S.boss && S.boss.st === 'sleep'; // ボスを 寝かせた あとの 演出中。ここで くずれて「まる」を なくさない
  if (S.phase === 'end' || won || S.banner || S.dream) { S.topT = 0; return; } // 休み時間と、黒板を 読んでいる あいだと、夢の中でも くずれない
  // 3時間目までは 長めに こらえる。なでている あいだも こらえる
  if (n > 1 && Math.abs(S.a) > 0.25) { S.topT += dt * (S.fall ? 0 : ptr && ptr.st ? 0.35 : 1); /* 部屋が 落ちている あいだは こらえる。ねらった 屋根が とちゅうで なくなって、2つ つづけて 失うのを ふせぐ */ if (S.topT > (S.period <= 3 && S.mode !== 'night' ? 0.6 : 0.25)) topple(); } else S.topT = Math.max(0, S.topT - dt);
  if (n > 1 && S.st === 'play') { const q = Math.abs(S.av) - 0.15; if (q > 0) hurt(q * 22 * dt, 'sway'); }
}
function gimmick(dt) {
  if (S.phase !== 'build' || S.banner) return;
  S.gimT -= dt; S.runT -= dt;
  const reads = !!S.info && !!S.info.sink && S.warnT <= 0 && !isLow(); // はじめての「重みで 沈んだ」を 読んでいる 2.6秒は、歌も かけあしも 待たせる（沈んだ 部屋・説明・音符を いちどに 見せない）
  if (hasGim('choir') && S.gimT <= 0 && S.slipT <= 0 && !S.cut && !reads) { // slipT：「つるっ」を 読んでいる あいだは、しゃがんだまま 待つ（落ちた 部屋・文字・歌を いちどに 見せない）。組み合わせなどの 帯（S.cut）が 出ている あいだも 同じ
    S.gimT = 2.1; S.gimN = -S.gimN; S.singD = -S.gimN; S.sqv += 105; S.sv += S.gimN * 50; S.av += S.gimN * 0.085; // 0.085：これだけでは ねむりは へらない（0.15から へる）が、屋根が 左右に 6pxほど ずれるので、なでて 止めると「ぴったり」が ねらいやすい。singD：いま 歌った がわ（drawChoir）
    tone(degHz(S.gimN > 0 ? 0 : 2, 261.63), { d: 0.5, v: 0.08, w: 'triangle' }); tone(degHz(S.gimN > 0 ? 4 : 5, 261.63), { d: 0.5, v: 0.06, w: 'triangle' });
    for (let i = 0; i < 3; i++) S.parts.push({ k: 'note', back: true, x: S.singD * (126 - i * 17), y: L.top - 42 - CHOIR_H - i * 9, vx: S.gimN * (34 + i * 9), vy: -26 - i * 13, g: 0, l: 1.3, m: 1.3, r: 8, c: i % 2 ? '#2f5b4a' : '#d2452f' }); // 大きい 音符が、歌った がわの 口から 校舎へ むかって とぶ（校舎の うしろ）。とぶ むき＝ゆれる むき
  }
  if (hasGim('run')) {
    if (S.run) { S.run.x += S.run.d * 165 * dt; if (Math.random() < dt * 9) poke(S.run.x, 45); if (Math.abs(S.run.x) > 150) S.run = null; }
    else if (S.runT <= 0 && S.slipT <= 0 && !S.cut && !reads) { S.runT = 5.2; S.runN = -S.runN; S.run = { x: -140 * S.runN, d: S.runN }; if (!S.runC++) pop('かけあし はじめ！', -90 * S.runN, L.top + 52,'#2f5b4a', 15); /* 文字は その授業の 1回め だけ。あとは 走る子の 絵で 分かる */ } // runN：走る むき。歌う むき（gimN）とは べつに 数える（日替わりで 両方 ある日に、歌う がわが くるわない）
  }
  if (hasGim('lid')) {
    S.lid = Math.min(0.88, S.lid + dt * 0.17);
    if (S.lid >= 0.87 && !S.fall && S.dreamN < (S.mode === 'endless' ? 2 : 1)) { startDream(); return; } // 6時間の 登校では 1回だけ（2回めは 同じ ことの くりかえしで、1回が 長くなる）
  }
  if (hasGim('wind') && Math.random() < dt * 9) S.parts.push({ k: 'leaf', x: -Math.sign(Math.sin(S.t * 0.8) || 1) * L.vw / 2, y: 110 + Math.random() * (L.top - 120), vx: Math.sin(S.t * 0.8) * 260, vy: 20, g: 0, l: 2, m: 2, r: 4, c: '#c98f3a' });
}
function play(dt) {
  if (S.crisis) { crisisTick(dt); return; }
  if (S.dream) { dreamTick(dt); return; }
  if (S.lunch) { lunchTick(dt); return; }
  if (S.clean) { cleanTick(dt); return; }
  if (S.phase !== 'build' && S.lid > 0) S.lid = Math.max(0, S.lid - dt * 2.5); // 授業が おわったら、とじかけの まぶたは すぐ ひらく
  stirTick(dt); lessonCheck(); if (lessonOn()) { lessonTick(dt); return; }
  S.lock = Math.max(0, S.lock - dt); feverTick(dt); chatTick(dt); recordTick();
  if (S.banner === null && S.phase === 'build' && !easy() && S.fever <= 0) { // 1時間目は れんしゅうなので、チャイムの 時計は すすまない
    const b4 = Math.ceil(S.time); S.time -= dt;
    if (S.time <= 0 && S.fall) S.time = 0.001; // もう 落とした部屋は、着地まで チャイムが 待つ
    if (S.time < 5 && Math.ceil(S.time) < b4 && S.time > 0) SFX.tick();
    if (S.time <= 0) { // 同じ 授業で くりかえし 鳴ると、だんだん ひどくなる（なでながら 待ちつづければ ずっと 安全、に しない）
      S.time = 12; S.rang++; const again = S.rang > 1; diary('chime', 2, 'チャイムに 間にあわなかった。ろうかで 反省した。'); SFX.chime(false); S.shake = again ? 9 : 6;
      pop(again ? S.rang + '回目の チャイム！' : 'チャイムが 鳴ってしまった', 0, roofY() - SUB_H, '#d2452f', again ? 23 : 20, again ? '鳴るたびに 大きくなる' : '待ちすぎず 次を 落とそう');
      hurt(15 * (1 + 0.6 * Math.min(4, S.rang - 1)) * Math.pow(0.5, pk('soft')), 'chime'); if (S.st !== 'play') return;
    }
  }
  // スプーン
  const sp = Math.min(S.mode === 'endless' ? 3.8 : 2.7, 1.3 + (S.period - 1) * 0.12) * Math.pow(0.82, pk('slow')) * (1 - goods('grip') * 0.05) * (S.talk > 0 ? 0.6 : 1) * (S.lag > 0 ? 0.55 : 1) * (S.fever > 0 ? 0.85 : 1) * (S.slip > 1 ? 0.65 : S.newbie && S.period === 1 && S.log.length < 2 ? 0.82 : 1) * (1 - 0.95 * S.gloom); // はじめての 2部屋は ゆっくり。寝がえりの 前は 空の スプーンも 止まる
  S.lag = Math.max(0, S.lag - dt);
  S.spv = sp; S.ph += sp * dt; S.spx = spoonX(S.ph);
  S.tilt = Math.max(0, S.tilt - dt * 4); S.itemT += dt;
  if (!S.item && !S.fall && S.phase !== 'end') { S.wait -= dt; if (S.wait <= 0 && !lessonDue() && !allShut()) { nextItem(); if (S.holdQ) { S.holdQ = 0; swapHold(); } } }
  if (S.phase !== 'end') {
    const rg = pud().regen; heal(((rg > 0 ? 0.8 * rg : 0) + 0.8 * pk('blank') + (S.talk > 0 ? 3 : 0)) * dt);
    if (rg < 0 && !S.banner && S.sleep > 12) S.sleep += rg * dt;
  }
  lowTick(dt); S.nade = Math.min(3, S.nade + dt * (isLow() && S.mode !== 'night' ? 3.6 : 2.2)); // 起きそうなときほど なでる ききめが 大きい
  // 落下
  const f = S.fall;
  if (f) {
    f.vy += 1500 * dt; f.y += f.vy * dt; f.ox = (f.ox || 0) * Math.exp(-16 * dt); // ox：見た目だけの ずれ。すぐ 消える
    const b = S.boss;
    if (f.type === 'curtain') {
      if (!b || b.st !== 'fight') { if (f.y > surfY()) { S.fall = null; S.wait = 0.3; } }
      else if (f.y >= b.y + 26) { S.fall = null; S.wait = 0.3; hitPane(f.x); }
    } else if (f.type === 'futon') {
      if (b && b.st === 'fight' && f.miss === undefined && f.y >= b.y + 40) f.miss = f.x - b.x; // 時計の 横を とおりすぎた ときの ずれ
      if (b && b.st === 'fight' && Math.abs(f.x - b.x) < 54 && f.y > b.y - 14 && f.y < b.y + 40) { S.fall = null; S.wait = 0.4; hitBoss(); }
      else if (f.y >= surfY() || (f.y >= topSpot().y && Math.abs(f.x - topSpot().x) < (topSpot().w + f.w) / 2)) { S.fall = null; S.wait = 0.35; SFX.fluff(); heal(1); S.sqv += 40; burst(f.x, f.y, 6, ['#fff', '#ffe8dc'], 70); if (b && b.kind === 'alarm' && b.ring > 1.6) bossLaugh(b);
        if (b && b.st === 'fight' && !isLow() && S.warnT <= 0) pop(Math.abs(f.miss || 0) < 95 ? 'おしい！ 赤い 輪を ねらって' : '赤い 輪を ねらって', 0, L.top + 56, '#4a2a16', 17); } // はずした わけを、顔より上の おでこに
    } else {
      const q = topSpot(), hit = Math.abs(f.x - q.x) < (q.w + f.w) / 2 || !q.n;
      const ty = q.y + (q.n ? slopeY(roomPos(q.n - 1).rot, f.x - q.x) : 0); // かたむいた 屋根の、その 場所の 高さで とまる
      if (hit ? f.y >= ty : f.y >= surfY()) { S.fall = null; S.wait = 0.32; if (hit) f.y = ty; land(f); }
    }
  }
  if (S.st !== 'play') return;
  bossTick(dt); gimmick(dt);
  // 校長の長い話
  if (S.talk > 0) { S.talk -= dt; S.talkI += dt / 1.2; }
  // 寝言
  S.sayT -= dt;
  if (S.sayT <= 0 && S.phase === 'build' && !S.banner && !S.say && !S.info && S.warnT <= 0 && !S.cut && !isLow() && !plain()) murmur();
}
// 見はり番：つぎへ すすむ 予約が ないまま 3秒 たったら、かわりに 先へ すすめる（授業の おわりで 止まらないように）
function stuckTick(dt) {
  let wait = false;
  if (S.st === 'play' && !S.queue.length && !S.crisis && !S.dream && !S.lunch && !S.clean && !S.banner) {
    if (S.phase === 'end') wait = !$('perk').classList.contains('on');
    else if (S.phase === 'boss') wait = !S.boss;
    else if (S.phase === 'build') wait = S.goal > 0 && S.placed >= S.goal && !S.fall;
  }
  S.stuck = wait ? S.stuck + dt : 0; if (S.stuck < 3) return;
  S.stuck = 0; console.warn('先へ すすめました', S.period, S.phase);
  if (S.phase === 'build') { checkGoal(); return; }
  if (S.phase === 'boss') { endPeriod(); return; }
  if (S.mode === 'endless' || S.period < 6) { showPerks(); return; }
  S.st = 'clear'; S.wakeT = 0; S.lid = 0; S.boss = null; ptr = null; document.body.classList.remove('playing'); startEnding();
}
function lastHit(f) { // ボスを 寝かせる さいごの 布団・カーテンが、とどく 直前か
  const b = S.boss; if (!b || b.st !== 'fight' || S.crisis || S.banner) return false;
  if (f.type === 'futon') { const d = b.y - 14 - f.y; return b.kind === 'alarm' && b.hp === 1 && d > 0 && d < 60 && Math.abs(f.x - b.x) < 50; }
  if (f.type !== 'curtain' || b.kind !== 'sun' || b.again || b.panes.filter(p => !p.on).length !== 1) return false;
  const d = b.y + 26 - f.y; return d > 0 && d < 60 && !b.panes[paneAt(b, f.x)].on;
}
function lastDrop() { // 授業の さいごの 1部屋が、屋根に とどく 直前か
  if (S.fall && S.st === 'play' && S.phase === 'boss') return lastHit(S.fall);
  const f = S.fall; if (!f || S.st !== 'play' || S.phase !== 'build' || S.crisis || S.goal - S.placed > (f.type === 'stair' ? 2 : 1) || S.rooms.length < 2) return false; // 階段は 2階ぶん
  const q = topSpot(), d = q.y - f.y; return d > 0 && d < 95 && Math.abs(f.x - q.x) < (q.w + f.w) / 2;
}
function update(dt) {
  const ld = !CALM && lastDrop(); // さいごの 1部屋は、着地の 直前だけ ゆっくりに なって 画面が 寄る
  if (ld && !S.fall.slow) { S.fall.slow = true; tone(210, { to: 95, d: 0.45, v: 0.09, w: 'sine' }); }
  S.slowK = ld ? Math.min(1, S.slowK + dt * 7) : Math.max(0, S.slowK - dt * 3.5);
  if (S.stop > 0) { S.stop -= dt; dt *= 0.12; } // ぴったりの 手ごたえ：一瞬だけ 止まる
  else if (ld) dt *= 0.28;
  S.t += dt;
  if (S.st === 'wake' || S.st === 'result' || S.st === 'clear') S.wakeT += dt;
  L.top = lerp(L.top, pudTop(), 1 - Math.exp(-5 * dt)); // 1時間目の せのびと、2時間目の はじまりに もどる 動き
  titleTick(dt); soft(dt); tower(dt); warnTick(dt);
  if (S.st === 'play') play(dt);
  flagTick(dt); birdTick(dt); propTick(dt); endingTick(dt);
  for (let i = S.queue.length - 1; i >= 0; i--) S.queue[i].t -= dt;
  const due = S.queue.filter(q => q.t <= 0); if (due.length) { S.queue = S.queue.filter(q => q.t > 0); due.forEach(q => { try { q.fn(); } catch (e) { oops(e); } }); } // 1つ つまずいても、のこりの 予約は うごかす
  stuckTick(dt);
  if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.d) S.banner = null; }
  if (S.cut) { S.cut.t += dt; if (S.cut.t >= S.cut.d) S.cut = S.cut.next || null; }
  S.slipT = Math.max(0, S.slipT - dt);
  if (S.info && S.slipT <= 0 && !((S.info.nw || S.info.sink) && (S.warnT > 0 || S.cut)) && !(S.info.sink && isLow())) { S.info.t += dt; if (S.info.t >= S.info.d) S.info = null; } // はじめての部屋の 説明は、カットインの あとに 読ませる
  // 沈んだ お知らせも、顔に かさねず いちばん下の 1行で。はじめて 沈んだ ときだけは、はじめての登校の 2時間目でも 出す（うすく なった 部屋が、表示の まちがいに 見えないように）
  // 「つるっ」などの けっかと「なでて」が 出ている あいだは 待ち、消えてから 出す
  if (S.deepN && (!plain() || S.deepN === 1) && !S.info && !S.cut && !S.banner && S.st === 'play' && S.phase === 'build' && !S.crisis && !S.dream && S.slipT <= 0 && S.warnT <= 0 && !isLow() && !S.pops.some(p => p.t < 0.9)) {
    S.info = S.deepN === 1 ? { n: '重みで 沈んだ', e: 'だいじょうぶ。下の階は 地下教室に なる', nw: false, sink: 1, t: 0, d: 2.6 } : { n: '地下' + S.deepN + '階', e: 'まだまだ 沈んでいく', nw: false, t: 0, d: 1.4 }; S.deepN = 0;
  }
  if (S.say && !S.info) { S.say.t -= dt; S.say.a += dt; if (S.say.t <= 0) S.say = null; }
  // ねむりゲージ：へった ぶんを 少しのあいだ 赤く のこす（ghT は 縮みはじめるまでの 間）
  const sl = clamp(S.sleep / S.maxSleep, 0, 1);
  if (S.flash > 0.7) S.ghT = 0.45;
  S.ghT = Math.max(0, S.ghT - dt); S.gh = S.gh <= sl ? sl : S.ghT > 0 ? S.gh : Math.max(sl, S.gh - dt * 0.35);
  if (S.face) { S.face.t -= dt; if (S.face.t <= 0) S.face = null; }
  S.ow = Math.max(0, S.ow - dt); S.petT = Math.max(0, S.petT - dt * 1.4); if (S.mark) S.mark.t += dt;
  S.punch = Math.max(0, S.punch - dt * 4.5); S.flash = Math.max(0, S.flash - dt * 3); S.shake = Math.max(0, S.shake - dt * 22);
  S.showScore = Math.abs(S.score - S.showScore) < 2 ? S.score : lerp(S.showScore, S.score, 1 - Math.exp(-10 * dt));
  const done = S.st === 'clear' || (S.st === 'result' && !S.woke);
  const ts = S.mode === 'night' ? (done ? 4 : 7) : S.ending || (S.st === 'result' && done) ? 7 : done ? 6 : S.st === 'title' ? 0.5 : S.mode !== 'endless' ? S.period - 1 + clamp(S.placed / Math.max(1, S.goal), 0, 1) * 0.6 : Math.min(6, (S.period - 1) * 0.6);
  S.sky = lerp(S.sky, ts, 1 - Math.exp(-0.9 * dt)); if (ts - S.sky < 0.004 && ts >= S.sky) S.sky = ts;
  S.rooms.forEach(r => { r.cov = (r.cov || 0) + dt; r.sq = Math.max(0, r.sq - dt * 3.4); if (r.gl > 0) r.gl = Math.max(0, r.gl - dt * 3); if (r.joy > 0) r.joy -= dt; if (r.hop > 0) r.hop = Math.max(0, r.hop - dt * 3.8); if (r.link > 0) r.link -= dt; });
  if (S.sw && (S.sw.t += dt * 5) >= 1) S.sw = null;
  // ものの動き
  S.debris.forEach(d => {
    d.vy += (d.fly ? -(d.fa || 1500) : 900) * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt;
    if (d.fly && Math.random() < dt * 40) S.parts.push({ k: 'puff', back: true, x: d.x + (Math.random() - 0.5) * d.w * 0.6, y: d.y + 14, vx: (Math.random() - 0.5) * 40, vy: 50, g: 0, l: 0.6, m: 0.6, r: 6 + Math.random() * 5, c: '#fffaf0' }); // けむり
    if (!d.fly && d.vy > 0 && Math.abs(d.x) < 125 && d.y > surfY() + 8) { d.dead = true; poke(d.x, 260); S.sqv += 120; SFX.plop(); burst(d.x, surfY(), 14, ['#8f4a1f', '#ffdc78'], 190); }
    if (!d.fly && !d.dead) {
      if (Math.abs(d.x) > L.vw / 2 - 44) d.vx *= Math.exp(-8 * dt); // 画面の はしで 横の いきおいが 止まる。落ちた 教室が、見えない 所へ だまって 消えないように
      if (!d.bt && d.vy > 0 && d.y > L.plate + 4) bounceOff(d); else if (d.bt) {
        d.bt += dt; if (d.bt > BOUNCE_T) { d.dead = true; for (const q of [-1, 0, 1]) S.parts.push({ k: 'puff', x: d.x + q * 12, y: d.y - RH / 2 - (q ? 0 : 6), vx: q * 30, vy: -14, g: 0, l: 0.35, m: 0.35, r: 7, c: '#fff6e0' }); } // 消えた ところに けむりが ぽん
      }
    }
    if (d.y > L.H + 90 || d.y < -300 && d.fly) d.dead = true;
  });
  S.debris = S.debris.filter(d => !d.dead);
  S.kids.forEach(k => { k.vy = Math.min(S.st === 'play' ? 95 : 46, k.vy + 260 * dt); k.y += k.vy * dt; k.p += dt; k.x += Math.sin(k.p * 1.6) * 22 * dt; if (k.y > (Math.abs(k.x) < 130 ? surfY() + 2 : L.plate)) k.dead = true; if (S.st === 'play') { k.l -= dt; if (k.l <= 0) k.dead = true; } });
  S.kids = S.kids.filter(k => !k.dead);
  S.parts.forEach(p => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); S.parts = S.parts.filter(p => p.l > 0);
  S.pops.forEach(p => { p.t += dt * (p.sub && p.t < 0.9 ? SUB_SLOW : 1); }); S.pops = S.pops.filter(p => p.t < 1.25);
  if (S.st !== 'wake' && !(S.st === 'result' && S.woke)) { S.zT -= dt; if (S.zT <= 0) { S.zT = S.fever > 0 ? 0.4 : 1.25; if (!(S.warnT > 0) && !(S.info && S.info.nw) && !lessonOn() && S.stir < 0.3 && S.peekT <= 0 && !(S.st === 'play' && isLow())) { const zl = S.st === 'play' && hasGim('choir') ? 0.95 : S.st === 'play' && S.fever <= 0 ? 1.5 : 2.6; /* 0.95：合唱の 授業では、右の ひな壇の 下に とどく 前に きえる */ S.parts.push({ k: 'z', x: 92 + S.s, y: L.top + 66, vx: 13, vy: -34, g: 0, l: zl, m: zl, r: 11 + Math.random() * 9, c: '#fff8e6' }); } } } // 授業中は 短く。ふちに いる 合唱の 生徒や ゼリーに かさなる前に きえる
  // 寝息：鼻ちょうちんが ふくらむと 吸って、しぼむと 吐く。眠りが 浅くなると 聞こえなくなる
  const br = Math.floor((S.t * 1.5 + Math.PI / 2) / Math.PI);
  if (br !== S.br) { S.br = br; if ((S.st === 'title' && S.peekT <= 0) || (S.st === 'play' && S.phase === 'build' && !S.crisis && !S.dream && !lessonOn() && S.stir < 0.3 && S.ow <= 0 && S.sleep / S.maxSleep > 0.5)) SFX.breath(br % 2 === 0, S.fever > 0); }
  AU.fever = S.st === 'play' && S.fever > 0;
  AU.hurry = S.st === 'play' && S.phase === 'build' && !easy() && !AU.fever && !S.banner && !S.crisis && !S.dream && S.time < 8;
  AU.tense = S.st === 'play' && !AU.fever ? clamp(1 - S.sleep / S.maxSleep * 1.35, 0, 1) : 0;
  AU.lay = S.st === 'play' ? S.period : 0; AU.night = S.st === 'play' && S.mode === 'night'; // 授業ごとに BGMの ふしが かわる（audio.js の tuneNow）
  if (S.st !== 'result') return;
  songTick();
  if (S.count < 1) {
    const b4 = Math.floor(S.count * 10); S.count = Math.min(1, S.count + dt / 0.8);
    if (Math.floor(S.count * 10) > b4) SFX.tick();
    $('rScore').textContent = Math.round(S.score * (1 - Math.pow(1 - S.count, 3))).toLocaleString('ja-JP') + '点';
  }
}

/* ---------- 描画 ---------- */
const UMB = ['#d2452f', '#2f5d8c', '#e0a52e', '#7a5a9a']; // かさの色（丘と 同じ 緑は つかわない）
// 旗の 出しいれ。授業中は、ねらう 所が いつでも 分かるように 立てたままに する。たおすのは、部屋が のる 直前から 着地の 文字が きえるころまで だけ（外れて 落ちたときは たおさない）
function flagTick(dt) {
  if (S.st !== 'play') { S.flagK = clamp((S.itemT - 0.45) * 5, 0, 1); return; } // タイトルの 校舎
  S.flagT = Math.max(0, S.flagT - dt);
  const n = S.rooms.length, skew = n > 1 && (Math.abs(S.rooms[n - 1].x - S.rooms[n - 2].x) > 16 || Math.abs(S.a) > 0.1); // ずれた・かたむいた 校舎では、いちばん上の 屋根に ずっと 白い 線を 出す
  S.roofK = clamp(S.roofK + (skew ? dt * 4 : -dt * 4), 0, 0.8);
  const f = S.fall, q = topSpot(), hit = !!f && f.y > q.y - 64 && Math.abs(f.x - q.x) <= dropLim(q, f.w) + (f.safe ? SWAY_OK : 0);
  S.flagK = S.phase === 'build' && S.flagT <= 0 && !hit ? Math.min(1, S.flagK + dt * 6) : Math.max(0, S.flagK - dt * 12);
}
function drawFlag() { // いちばん上の まんなかに 旗。ここに あわせて 落とす
  const n = S.rooms.length, k = S.flagK; if (k <= 0) return;
  const q = topSpot(), w = Math.sin(S.t * 6) * 1.6, on = S.st === 'play' && !!S.item && Math.abs(S.spx - q.x) < snapW(n); // スプーンが 真上に きたら 金色
  const slip = S.st === 'play' ? clamp(S.slipT * 3, 0, 1) : 0, z = on ? 1.35 : 1 + slip * (CALM ? 0.3 : 0.3 + Math.sin(S.t * 14) * 0.12); // 落とした 直後は 旗が 大きく はずむ
  g.save(); g.translate(q.x, q.y); g.rotate(n ? roomPos(n - 1).rot : 0);
  const roof = Math.max(slip, S.roofK) * k;
  if (roof > 0 && n) { const hw = q.w / 2 + 3; g.globalAlpha = roof; box(g, -hw - 2, -6, hw * 2 + 4, 9, '#6b3416'); box(g, -hw, -4, hw * 2, 5, on ? '#ffd23c' : '#ffffff'); g.globalAlpha = 1; } // 落とした 直後と、校舎が ずれている あいだ、いまの 屋根を 白い 線で しめす（白＝ここなら のる 金＝いま「ぴったり」）。どれが いちばん上か 分かるように
  g.scale(z, k * z);
  line(g, 0, 0, 0, -20, '#6b3416', 2.4); g.fillStyle = on ? '#ffd23c' : reach() ? '#7a5ac0' : '#d2452f'; g.strokeStyle = on ? '#6b3416' : '#fff8e6'; g.lineWidth = 1.5; g.lineJoin = 'round';
  const f = S.st === 'play' && hasGim('wind') ? clamp(Math.sin(S.t * 0.8) * 2.5, -1, 1) : 1; // 風の 授業では、風の むきに なびく（校舎が かたむく むきと 同じ。tower() の sin に あわせる）
  g.beginPath(); g.moveTo(f < 0 ? -1 : 1, -21); g.lineTo(15 * f, -16 + w + (1 - Math.abs(f)) * 7); g.lineTo(f < 0 ? -1 : 1, -10); g.closePath(); g.stroke(); g.fill();
  g.restore(); if (S.fall) return; // 落ちてくる 部屋に 文字を かさねない
  g.globalAlpha = k; drawStreak(g, q.x + 22 * z, q.y - 17, on); g.globalAlpha = 1; // 次も ねらいたくなるように
}
// スプーンの部屋の 影。屋根の 上に ある ぶんだけ 出し、まだ 1部屋も 無いときだけ プリンの 上に 落とす
function shadeAt() {
  const q = topSpot(), hw = S.item.w / 2;
  if (q.n) {
    const a = Math.max(S.spx - hw, q.x - q.w / 2), b = Math.min(S.spx + hw, q.x + q.w / 2);
    if (b - a > 6) { const rot = roomPos(q.n - 1).rot, x = (a + b) / 2; return { roof: true, x: x, y: q.y - 2 + Math.tan(rot) * (x - q.x), r: (b - a) / 2, rot: rot }; }
  }
  if (q.n) return null; // 校舎が 建ったあとは、屋根から 外れた 影を プリンに 落とさない（ふちの 生徒の 足もとの カラメルの しみに 見えた）。影が ない＝のらない
  const a = Math.max(S.spx - hw, S.s - 122), b = Math.min(S.spx + hw, S.s + 122); if (b - a <= 6) return null;
  const x = (a + b) / 2, u = (x - S.s) / 124; return { roof: false, x: x, y: surfY() + waveAt(x - S.s) + u * u * 5 + 7, r: (b - a) / 2, rot: u * 0.06 };
}
function drawShade(d) {
  if (d.roof) { g.save(); g.translate(d.x, d.y + 2); g.rotate(d.rot); box(g, -d.r, 0, d.r * 2, 4.5, 'rgba(74,42,22,.42)'); g.restore(); return; } // 屋根の ふちに 帯で 落とす（丸い 影は、屋根の 上に ふたが 浮いて 見えた）
  g.fillStyle = 'rgba(36,14,4,.4)'; g.beginPath(); g.ellipse(d.x, d.y, d.r, 4, d.rot, 0, TAU); g.fill();
}
// 上の部屋が 下の部屋の 天井に おとす 影。ずれて 重なっても、どこまでが どの部屋か 分かるように（重なっている はばだけ。空中には 出さない）
function drawSeam(i, p) {
  const lo = roomPos(i - 1), tx = lo.x + Math.sin(lo.rot) * RH, hw = S.rooms[i].w / 2, h0 = S.rooms[i - 1].w / 2, a = Math.max(p.x - hw - tx, -h0), b = Math.min(p.x + hw - tx, h0);
  if (b <= a) return;
  g.save(); g.translate(lo.x, lo.y); g.rotate(lo.rot); box(g, a, -RH, b - a, 6, 'rgba(40,20,8,.34)'); g.restore();
}
// 組み合わせに なった 2部屋を まとめて 1つの 金の わくで かこみ、名前を 部屋の 外の 大きい 札で 見せる。
// 上の部屋は 左・上・右、下の部屋は 左・下・右だけを かく（部屋と 部屋の あいだに 線を 入れると、つまって 見分けにくい）
const LINK_OUT = 0.3; // のこり この秒数で 外の 札を しまい、中の 名札に もどす
function drawLink(i, p) {
  const lo = roomPos(i - 1), side = p.x + lo.x > 0 ? -1 : 1; // 札は 空いている がわに、2つ そろえて 出す
  g.save(); g.globalAlpha = clamp(S.rooms[i].link / LINK_OUT, 0, 1); g.lineJoin = 'round';
  for (const u of [[lo, S.rooms[i - 1], -RH + 1, -3], [p, S.rooms[i], -3, -RH]]) { // [位置, 部屋, はじめの 高さ, おりかえす 高さ]
    const w = u[1].w / 2 + 2; g.save(); g.translate(u[0].x, u[0].y); g.rotate(u[0].rot);
    for (const q of [[5.5, '#6b3416'], [2.8 + Math.sin(S.t * 8) * 0.5, '#ffd23c']]) { g.lineWidth = q[0]; g.strokeStyle = q[1]; g.beginPath(); g.moveTo(-w, u[2]); g.lineTo(-w, u[3]); g.lineTo(w, u[3]); g.lineTo(w, u[2]); g.stroke(); }
    g.restore();
  }
  if (S.rooms[i].link > LINK_OUT) for (const u of [[lo, S.rooms[i - 1]], [p, S.rooms[i]]]) {
    const s = ROOMS[u[1].type].n; g.font = '900 17px ' + FONT;
    const tw = g.measureText(s).width + 14, lim = Math.max(0, L.vw / 2 - tw / 2 - 5), x = clamp(u[0].x + side * (u[1].w / 2 + 8 + tw / 2), -lim, lim), y = u[0].y - RH / 2;
    g.fillStyle = '#fff3b0'; rr(g, x - tw / 2, y - 13, tw, 26, 7); g.fill(); g.strokeStyle = '#6b3416'; g.lineWidth = 2; g.stroke(); txt(g, s, x, y + 1, 17, '#4a2a16');
  }
  g.restore();
}
const comeDown = () => { const f = S.fall, q = topSpot(); return S.st === 'play' && S.phase === 'build' && !!f && q.y - f.y < 170 && Math.abs(f.x - q.x) < (q.w + f.w) / 2; }; // 上から 教室が 落ちてくる：いちばん上の 部屋の 生徒が 気づいて 手を あげる
function drawPart(p) { // 粒ひとつ。うすさは よんだ側で もとに もどす
  const k = clamp(p.l / p.m, 0, 1); g.globalAlpha = Math.min(1, k * 1.6);
  if (p.k === 'z') txt(g, 'Z', p.x + Math.sin(p.l * 3) * 6, p.y, p.r * (1.5 - k * 0.6), p.c, 'center', '#6b3416', 3);
  else if (p.k === 'puff') { g.globalAlpha = 0.75 * k; dot(g, p.x, p.y, p.r * (1.9 - k), p.c); }
  else if (p.k === 'bub') { const x = p.x + Math.sin(p.l * 9) * 2; g.strokeStyle = p.c; g.lineWidth = 1.6; g.beginPath(); g.arc(x, p.y, p.r, 0, TAU); g.stroke(); dot(g, x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.25, p.c); }
  else if (p.k === 'conf') { g.save(); g.translate(p.x + Math.sin(p.l * 8 + p.r * 9) * 5, p.y); g.rotate(p.l * 4 + p.r); g.scale(1, Math.abs(Math.cos(p.l * 9 + p.r * 5)) * 0.9 + 0.1); box(g, -p.r, -p.r * 0.7, p.r * 2, p.r * 1.4, p.c); g.restore(); } // 紙ふぶき
  else if (p.k === 'note') note(g, p.x, p.y, p.r, p.c);
  else if (p.k === 'heart') heart(g, p.x, p.y, p.r, p.c);
  else if (p.k === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.l * 6); g.fillStyle = p.c; const r = p.r * 1.6; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.4 : r; g.lineTo(Math.cos(i * TAU / 8) * q, Math.sin(i * TAU / 8) * q); } g.closePath(); g.fill(); g.restore(); }
  else if (p.k === 'leaf') { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y + Math.sin(p.l * 7) * 7, 6, 3, p.l * 5, 0, TAU); g.fill(); }
  else if (p.k === 'ring') { const q = p.r + (1 - k) * 70; g.strokeStyle = p.c; g.lineWidth = 1 + 6 * k; g.beginPath(); g.ellipse(p.x, p.y, q, q * 0.32, 0, 0, TAU); g.stroke(); }
  else dot(g, p.x, p.y, p.r * k, p.c);
}
function draw() {
  const m =L.sc * L.dpr, sh = CALM ? 0 : S.shake;
  g.setTransform(m, 0, 0, m, cv.width / 2, 0); g.globalAlpha = 1;
  g.translate((Math.random() - 0.5) * sh, 0);
  if ((S.punch > 0 || S.slowK > 0) && !CALM) { const z = 1 + S.punch * 0.016 + S.slowK * S.slowK * (3 - 2 * S.slowK) * 0.04, y = L.top + 20; g.translate(0, y); g.scale(z, z); g.translate(0, -y); } // 「ぴったり」の しゅんかん、すこしだけ 寄る
  drawBg(g); drawProps(g); drawFeverBg(g); drawWind(g); drawWakeBg(g); drawFarSchool(g);
  if (S.boss && S.boss.kind === 'sun') drawSun(g);
  // かさの生徒は いちばん奥に。部屋の絵と 名札を かくさない
  S.kids.forEach(k => {
    const a = Math.sin(k.p * 1.6) * 0.2; g.save(); g.globalAlpha = S.st === 'play' ? clamp(k.l / 0.4, 0, 1) : 1; g.translate(k.x, k.y); g.rotate(a); // 小さく うすいと ゴミに 見えるので、ふつうの 大きさで はっきり
    kid(g, 0, 0, k.sd, 1, S.t); line(g, 7, -12, 7, -30, '#4a2a16', 1.5);
    g.fillStyle = UMB[k.sd % 4]; g.beginPath(); g.arc(5, -28, 15, Math.PI, TAU); g.closePath(); g.fill(); g.restore();
  });
  g.globalAlpha = 1;
  drawCut(g);
  drawSpoon(g);
  const topR = S.rooms.length ? S.rooms[S.rooms.length - 1].type : '', build = S.st === 'play' && S.phase === 'build';
  // スプーンの下は いつも 1行だけ。のせると 組み合わせになる部屋は ★、ほかは のせると どうなるかを ひとことで
  // はじめての登校では、部屋を えらべるように なる（とっておきが 出る）4時間目まで 出さない。えらべないうちは 読んでも 使えない
  const under = build && S.item && chipsOn() && !S.cut && !S.banner && !S.dream && !S.crisis && !lessonOn() && !(teach() && S.log.length < 2), pr = under && topR ? pairOf(S.item.type, topR) : null;
  const live = S.pops.some(p => p.t < 0.9 || popY(p) < L.spoon + 62); // スプーンの すぐ下まで のぼった文字は、消えきるまで 待つ。「つるっ」などの けっかを 読んでいる あいだは、★も 効果も ヒントも 出さない
  S.tagK = under && !live ? Math.min(1, S.tagK + 0.15) : 0;
  g.globalAlpha = S.tagK;
  if (pr && S.tagK > 0) txt(g, SAVE.pairs[pr.id] ? '★' + pr.n : '★ なにか 起きそう', clamp(S.spx, -L.safe / 2 + 94, L.safe / 2 - 94), L.spoon + 33 + Math.sin(S.t * 8) * 1.5, 15, '#d2452f', 'center', '#fff3b0', 5);
  if (!pr && S.tagK > 0 && S.item.type !== 'class') txt(g, TAGS[S.item.type], clamp(S.spx, -L.safe / 2 + 84, L.safe / 2 - 84), L.spoon + 32, 14.5, '#4a2a16', 'center', '#fff8e6', 5);
  g.globalAlpha = 1;
  if (build && S.item && S.guide > 0) { const q = topSpot(), y0 = Math.min(q.y, Math.max(L.spoon + 64, live || S.cut ? q.y - 30 : 0)); g.setLineDash([7, 7]); line(g, S.spx, y0, S.spx, q.y, '#d2452f', 2); // 文字や カットインの 上は 横切らない
    g.setLineDash([3, 5]); line(g, q.x, q.y - 34, q.x, q.y, '#2f5b4a', 2); g.setLineDash([]); }
  const fa = firstAbove(), nod = i => build && S.lid > 0.22 + (i - fa) * 0.12; // 5時間目：まぶたが 重くなると、下の 階の 生徒から じゅんに ねる。さわって 目が あくと おきる
  const mood = S.crisis || lessonOn() || S.gloom > 0.5 || S.peek > 0.3 || titleAwake() || Math.abs(S.a) > 0.13 || Math.abs(S.av) > 0.24 ? 1 : S.st === 'play' && S.fever > 0 ? 2 : ringNear() || (build && !S.banner && !S.dream && !easy() && S.time < 5) ? 1 : 0; // 起きかけは 全員 あわてる。熟睡タイムは 生徒も ねる。チャイムと ボスが 鳴る 直前も あわてる
  // 落とす目印
  const shd = S.st === 'play' && S.item && S.phase === 'build' && !S.banner && (S.period <= 2 || S.guide > 0) ? shadeAt() : null; // 黒板を 読んでいる あいだは 落とせないので 出さない（カラメルの しみに 見えた）
  const dusk = clamp((S.sky - 4.4) / 1.4, 0, 1); // 夕方から、校舎の あかりが うしろに もれる
  if (dusk > 0 && S.rooms.length && S.st !== 'wake') {
    const q = topSpot(), y0 = surfY(); if (q.y < y0 - 20) {
      const cy = (q.y + y0) / 2, R = 96 + (y0 - q.y) / 2, gl = g.createRadialGradient(q.x * 0.6, cy, 20, q.x * 0.6, cy, R);
      gl.addColorStop(0, 'rgba(255,226,140,' + 0.5 * dusk + ')'); gl.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = gl; g.fillRect(q.x * 0.6 - R, cy - R, R * 2, R * 2);
    }
  }
  drawGarland(g); drawVoice(g);
  S.parts.forEach(p => { if (p.back) drawPart(p); }); g.globalAlpha = 1;
  for (let i = 0; i < S.rooms.length; i++) {
    const p = roomPos(i), r = S.rooms[i]; if (p.h < -RH - 6) continue;
    if (i > 0) drawSeam(i, p);
    const nx = S.rooms[i + 1], big = (i > 0 && r.link > LINK_OUT) || (!!nx && nx.link > LINK_OUT); // 組み合わせの あいだは、名前を 部屋の 外の 大きい 札に まかせ、中の 名札を しまって 絵を ぜんぶ 見せる
    drawRoom(g, r.type, p.x, p.y, { w: r.w, v: r.v, rot: p.rot, t: S.t + i, mood: r.joy > 0 || (i === S.rooms.length - 1 && mood === 0 && comeDown()) ? 1 : mood === 0 && nod(i) ? 2 : mood, sq: r.sq * Math.sin(r.sq * 9) * 0.13, nt: big ? 1 : 0, nk: nameK(r), na: clamp(1 + (p.h + 14) / 16, 0, 1), sl: slideX(p.rot), up: hopUp(r) });
    if (S.st === 'play' && pk('felt')) { // 校則「上ばきは フェルト製」：床の 下に フェルト。白い ぬい目
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); box(g, -r.w / 2 - 2, -5, r.w + 4, 5, '#6f9f62');
      for (let x = -r.w / 2 + 3; x < r.w / 2 - 4; x += 9) box(g, x, -3.2, 5, 1.4, '#f4f7ee'); g.restore();
    }
    if (r.gl > 0) { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); box(g, -r.w / 2, -RH, r.w, RH, 'rgba(255,253,235,' + 0.4 * r.gl * r.gl + ')'); g.strokeStyle = 'rgba(255,222,90,' + r.gl + ')'; g.lineWidth = 5; g.strokeRect(-r.w / 2 - 2, -RH - 1, r.w + 4, RH + 2); g.restore(); } // 中は うすく、ふちを 光らせる
    if (r.link > 0 && i > 0) drawLink(i, p); // 組み合わせに なった 上下の 2部屋。わくが 消えたあとは なにも のこさない
  }
  if (shd && shd.roof) drawShade(shd); // 部屋を かいた あとに、その 屋根へ
  drawGhost(g);
  if (S.fall && S.fall.vy > 220) { // 落ちる いきおいの 線
    const f = S.fall, n = Math.min(46, (f.vy - 220) * 0.09), y = f.y - RH - 6;
    const fx = f.x + (f.ox || 0);
    for (const k of [-0.34, 0, 0.34]) line(g, fx + f.w * k, y - (k ? 0 : 5), fx + f.w * k, y - n * (k ? 0.7 : 1) - (k ? 0 : 5), 'rgba(255,253,243,.8)', 3);
  }
  if (S.fall) { const fx = S.fall.x + (S.fall.ox || 0); if (S.fall.type === 'curtain') drawCurtainRoll(g, fx, S.fall.y, Math.sin(S.t * 9) * 0.08); else if (S.fall.type === 'futon') drawFuton(g, fx, S.fall.y, Math.sin(S.t * 9) * 0.1); else drawRoom(g, S.fall.type, fx, S.fall.y, { w: S.fall.w, v: S.fall.v, t: S.t, mood: 1, nk: S.fall.nk, up: CALM ? 0 : clamp((S.fall.vy - 120) * 0.012, 0, 4) }); } // 落ちる あいだ、中の 生徒と 机が ふわっと うく（4：これより うくと、顔が 右上の 名札に かくれる）
  drawArms(g); drawPudding(g); if (shd && !shd.roof) drawShade(shd);
  if ((build && !S.banner && !S.crisis && !lessonOn()) || (S.st === 'title' && S.rooms.length && !S.fall && S.demo && S.demo.up > 1)) drawFlag(); // 1階ぶんしか 空いていないときは 旗が ボタンに かかる
  if (S.run) for (let i = 0; i < 4; i++) { const x = S.run.x - S.run.d * i * 17; if (Math.abs(x) >= 128) continue; // 走る子：すこし 大きく、走る むきへ 前かがみ。うしろの 白い 線で、どちらへ 走って いるか ひと目で 分かる
    const y = surfY() + waveAt(x) + 2; g.save(); g.translate(x + S.s, y - Math.abs(Math.sin(S.t * 14 + i)) * 6); g.rotate(S.run.d * 0.2); g.scale(1.2, 1.2); kid(g, 0, 0, i + 2, 0, S.t); g.restore();
    if (i === 3) for (const k of [6, 13, 20]) line(g, x + S.s - S.run.d * 12, y - k, x + S.s - S.run.d * (22 + k % 4 * 3), y - k, 'rgba(255,253,243,.85)', 2.2); }
  drawBird(g); drawCheer(g); drawChoir(g); drawParade(g); drawBoss(g); drawAim(g); drawDark(g); drawChips(g);
  S.debris.forEach(d => { // 落ちる 教室は さいごまで 透けさせない（半透明だと、表示の 乱れに 見えた）。はねた あとは 小さく ちぢんで「ぽん」と 消える
    const z = d.bt ? clamp((BOUNCE_T - d.bt) / 0.2, 0, 1) : 1; if (z < 0.05) return;
    if (d.fly) drawFlame(g, d);
    g.save(); g.translate(d.x, d.y - RH / 2); g.scale(z, z);
    drawRoom(g, d.type, 0, RH / 2, { w: d.w, v: d.v, rot: d.rot, t: S.t, mood: 1, nt: d.fly ? 0 : 1, sl: d.fly ? 0 : slideX(Math.sin(d.rot) * 0.4) }); g.restore();
  });
  if (S.st === 'play') drawLids(g); // まぶたは 絵だけを かくす。「なでて」・けっか・いちばん下の 説明は この手前に 出す
  drawMark(g); drawWarn(g); drawLow(g); drawLesson(g); drawLunch(g); drawClean(g); drawEnding(g); drawDream(g); drawCrisis(g);
  S.parts.forEach(p => { if (!p.back) drawPart(p); });
  g.globalAlpha = 1;
  // 指でなでているところ
  if (ptr && ptr.st) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(ptr.x, ptr.y, 22 + Math.sin(S.t * 10) * 2, 0, TAU); g.stroke(); }
  drawChat(g); drawWake(g);
  if ((S.st === 'wake' && S.wakeT > WAKE_SKIP) || (S.st === 'clear' && !S.ending && S.wakeT > 1.6)) tapTip(g, 'タップで すすむ', L.H - 14, 13);
  if (S.say && !S.info && !(S.warnT > 0) && !(S.lid > 0.4) && S.st !== 'wake' && S.st !== 'result') { // 口を かくさない 高さ。口もとから ぷくっと ふくらんで、すっと 消える
    const y = lerp(L.top, L.plate, 0.62) + 32, u = clamp(S.say.a / 0.2, 0, 1), z = CALM ? 1 : 0.6 + 0.4 * u + Math.sin(u * Math.PI) * 0.1;
    g.save(); g.globalAlpha = Math.min(clamp(S.say.a / 0.1, 0, 1), clamp(S.say.t / 0.18, 0, 1)); g.translate(S.s, y); g.scale(z, z); g.translate(-S.s, -y);
    bubble(g, S.say.s, S.s, y, false, 12, 196); g.restore();
  }
  // 校長の話は プリンのおでこに 1行で。上に積んだ部屋の 名札を かくさない
  if (S.talk > 0 && S.talkRoom && S.st === 'play' && S.phase === 'build' && !S.info && !(S.warnT > 0) && !S.dream && !S.crisis && !lessonOn() && !browBusy()) {
    const ht = HEAD_TALKS[(S.talkS + HEAD_TALKS.length - 1) % HEAD_TALKS.length], s = '校長「' + ht[Math.min(ht.length - 1, Math.floor(S.talkI))] + '」'; g.font = '900 13px ' + FONT; const q = g.measureText(s).width + 24;
    g.fillStyle = '#4a4038'; rr(g, -q / 2, L.top + 38, q, 26, 13); g.fill(); txt(g, s, 0, L.top + 52, 13, '#fff8e6');
  }
  S.pops.forEach(p => { const k = p.t < 0.12 ? p.t / 0.12 : 1; g.globalAlpha = p.t > 0.9 ? Math.max(0, (1.25 - p.t) / 0.35) : 1; txt(g, p.s, p.x, popY(p), Math.max(1, p.size * (0.5 + 0.5 * k)), p.col, 'center', '#fff8e6', 5); if (p.sub) txt(g, p.sub, p.x, popY(p) + p.size / 2 + 13, 16, '#4a2a16', 'center', '#fff8e6', 5); });
  g.globalAlpha = 1;
  // はじめての人へ
  if (build && !S.banner && !S.dream && !S.crisis && teach()) {
    if (S.log.length < 2) drawGuide(g, live);
    else if (S.les && !S.les.on && !S.stroked && !S.say && !S.info) txt(g, '← なでると 揺れが とまる →', 0, L.plate - 18, 15, '#4a2a16', 'center', '#fff8e6', 5);
  }
  g.setTransform(m, 0, 0, m, cv.width / 2, 0); // ここから下の 文字（いちばん下の 説明・点数・ゲージ・黒板）は、画面が 寄っても ゆれても 動かさない。はしで 切れず、いつでも 読める
  drawInfo(g); g.globalAlpha = 1;
  // とっておきが 出た 時間の はじめの 2部屋だけ。説明と 同じ場所に 1行で
  if (build && !S.banner && !S.dream && !S.crisis && S.period === (S.newbie ? 4 : 2) && S.placed < 2 && S.fever <= 0 && (S.newbie || SAVE.tot.plays < 4) && !S.hold && !S.say && !S.info && !live && !S.cut && S.warnT <= 0 && !isLow()) {
    if (holdNew()) caption(g, 'とっておき', '左下を タップで 部屋を 1つ 取っておける', false); else caption(g, '★', '相性の いい部屋を 上下に ならべると いいこと', false);
  }
  drawHud(g); drawBanner(g);
  if (S.back > 0) { // 休み時間から もどる 合図
    const k = clamp(S.back / BACK_T, 0, 1), y = L.H * 0.36;
    g.fillStyle = 'rgba(52,40,28,.72)'; rr(g, -112, y - 34, 224, 68, 14); g.fill(); txt(g, '授業 さいかい', 0, y - 7, 22, '#fff8e6');
    g.fillStyle = 'rgba(255,248,230,.3)'; rr(g, -84, y + 14, 168, 8, 4); g.fill(); g.fillStyle = '#ffe48a'; rr(g, -84, y + 14, Math.max(8, 168 * k), 8, 4); g.fill();
  }
}

/* ---------- 入力 ---------- */
let ptr = null;
function pos(e) { return { x: (e.clientX - window.innerWidth / 2) / L.sc, y: e.clientY / L.sc }; }
function stroke(dx, x, dist) { // dist：たて・ぐるぐるも ふくめた なでた長さ
  if (S.st !== 'play' || S.paused) return;
  const a = Math.min(60, dist === undefined ? Math.abs(dx) : dist);
  // 起きかけは いつでも いちばん先。給食・掃除の 途中でも かならず なでられる
  if (S.crisis) { crisisRub(a / 900); S.sv += clamp(dx, -60, 60) * 1.3; poke(x, a * 0.9); return; }
  if (S.clean) { cleanKey(dx); return; } // キーボードのとき だけ ここへ来る
  if (S.lunch || S.dream) return;
  if (S.warnT > 0) S.warnP = true; // 「なでて！」に こたえた（extra.js の steady）
  lessonRub(a / 400); if (S.ow <= 0) S.petT = Math.min(1, S.petT + a / 45);
  S.av *= Math.exp(-a * 0.014); S.av += clamp(dx, -60, 60) * 0.00045; S.sv += clamp(dx, -60, 60) * 1.3;
  if (Math.abs(S.a) > 0.1 && S.rooms.length > 1) { // かたむいた校舎は、なでた ぶんだけ まっすぐに もどる
    const lo = firstAbove(), b0 = S.rooms[lo].x, u = 1 - Math.exp(-a * 0.0007); S.a *= 1 - u;
    for (let i = lo + 1; i < S.rooms.length; i++) S.rooms[i].x = lerp(S.rooms[i].x, b0, u);
  }
  const h = Math.min(a * 0.022, S.nade); S.nade -= h; heal(h);
  if (S.lid > 0) S.lid = Math.max(0, S.lid - a * 0.004);
  poke(x, a * 0.9);
}
function skipShow() { // 起床と 下校の 場面を 早送り
  if (S.st === 'wake') { if (S.wakeT > WAKE_SKIP) showResult(true); return true; } // 落とそうとした 連打で とばしてしまわないよう、すこし 待つ
  if (S.st === 'clear' && !S.ending && S.wakeT > 1.6) { S.banner = null; startEnding(); return true; }
  return false;
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); auInit();
  const p = pos(e);
  if (S.st === 'title') {
    if (isFirst()) { newGame('story'); return; } // はじめての人は、どこを さわっても はじまる
    nudgeStart();
    if (p.y > L.top - 20) { poke(p.x, 190); S.sv += p.x > 0 ? -150 : 150; S.sqv += 90; S.petT = 1; SFX.poke(); if (!(S.demo && S.demo.wk !== null)) say(TALK[(Math.random() * TALK.length) | 0], 3); /* 起きている あいだは 寝言を 言わない */ AU.bgm = true; }
    else { AU.bgm = true; titleDrop(true); }
    return;
  }
  if (S.ending) { skipEnding(); return; }
  if (skipShow()) return;
  if (S.st !== 'play' || S.paused) return;
  if (S.lunch && !S.crisis) { lunchTap(e.pointerType === 'touch' ? TAP_LAG.touch : TAP_LAG.other); return; }
  if (S.clean && !S.crisis) {
    if (closeBoard()) return;
    if (ptr && !e.isPrimary) return;
    ptr = { id: e.pointerId, x: p.x, y: p.y, mv: 0, st: true, snd: 0, hold: false }; cleanRub(p.x - 8, p.y, p.x, p.y);
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    return;
  }
  if (S.dream) { dreamTap(p); return; }
  if (!S.crisis && popWord(p)) return;
  if (!S.crisis && !S.banner && S.boss && S.boss.kind === 'jelly' && S.boss.st === 'fight') S.parts.push({ k: 'ring', x: p.x, y: p.y, vx: 0, vy: 0, g: 0, l: 0.25, m: 0.25, r: 8, c: '#fffdf3' }); // 声に あたらなくても、さわった 場所は 見せる
  if (S.crisis || lessonOn() || p.y > L.top + 4) {
    if (ptr && !e.isPrimary) return;
    if (Math.abs(p.x) < 140) poke(p.x, 80); // さわった しゅんかんに ぷるっと こたえる（校舎は ゆれない）
    ptr = { id: e.pointerId, x: p.x, y: p.y, mv: 0, st: false, snd: 0, hold: !S.crisis && !lessonOn() && onHold(p), sx: aimPx(e), at: performance.now() };
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  } else drop(aimPx(e));
});
cv.addEventListener('pointermove', e => {
  // 落とすために さわった指でも、起きかけは そのまま なでられる。掃除も、黒板を とじた 指を 離さずに そのまま こすれる
  if (!ptr && (S.crisis || lessonOn() || (S.clean && !S.banner)) &&!S.paused && (e.buttons & 1)) { const q = pos(e); ptr = { id: e.pointerId, x: q.x, y: q.y, mv: 20, st: true, snd: 0, hold: false }; return; }
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = pos(e), dx = p.x - ptr.x, dd = Math.hypot(dx, p.y - ptr.y);
  if (S.clean && !S.crisis) { cleanRub(ptr.x, ptr.y, p.x, p.y); if (!ptr) return; ptr.x = p.x; ptr.y = p.y; ptr.snd += dd; if (ptr.snd > 60) { ptr.snd = 0; SFX.stroke(); } return; }
  ptr.x = p.x; ptr.y = p.y; ptr.mv += dd;
  if (ptr.st || ptr.mv > (S.warnT > 0 || isLow() ? 6 : 13)) { // 「なでて！」が 出ている あいだは、短く なでただけでも「なでる」に する（タップと まちがえて 部屋を 落とさない）
    ptr.st = true; stroke(dx, p.x, dd); ptr.snd += dd;
    if (ptr.mv > 60) S.stroked = true;
    if (ptr.snd > 46) { ptr.snd = 0; ptr.n = (ptr.n || 0) + 1; SFX.stroke(S.crisis ? Math.floor(S.crisis.g * 11) : STROKE_MEL[ptr.n % STROKE_MEL.length]); S.parts.push({ k: 'heart', x: p.x, y: p.y - 14, vx: 0, vy: -40, g: 0, l: 0.8, m: 0.8, r: 4.5, c: '#e2607a' }); }
  }
});
function up(e) { if (e.type === 'pointerup') auInit(); if (!ptr || e.pointerId !== ptr.id) return; const tap = !ptr.st && e.type === 'pointerup', h = ptr.hold, sx = performance.now() - ptr.at < 300 ? ptr.sx : undefined; ptr = null; if (tap) { if (h && !S.crisis && !S.banner) swapHold(); else drop(sx); /* 黒板の「タップで はじめる」は、「とっておき」の 札の 上を さわっても はじまる */ } }
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
window.addEventListener('contextmenu', e => { if (!e.target || e.target.id !== 'pImg') e.preventDefault(); }); // 学校案内の画像だけは 長押しで 保存できる

// 押された キー。CapsLock（大文字の P）や、日本語入力が オンの とき（全角の 文字・'Process'）でも 同じ キーとして あつかう
function keyOf(e) {
  const k = e.key || '', c = e.code || '';
  if (k && k !== 'Process' && k !== 'Unidentified') return k.length === 1 ? k.normalize('NFKC').toLowerCase() : k;
  return c === 'Space' ? ' ' : /^(Key[A-Z]|Digit\d|Numpad\d)$/.test(c) ? c.slice(-1).toLowerCase() : c;
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; // コピーや 印刷など、ブラウザの 操作には 反応しない
  const key = keyOf(e), go = key === ' ' || key === 'Enter';
  if (S.ending && go) { e.preventDefault(); skipEnding(); return; }
  if (go && !e.repeat && skipShow()) { e.preventDefault(); return; }
  const on = id => $(id).classList.contains('on'), ae = document.activeElement;
  if (key === 'Escape' && !e.repeat) { const b = on('poster') ? 'pBack' : on('zukan') ? 'zBack' : on('shop') ? 'sBack' : ''; if (b) { $(b).click(); return; } } // 学校案内・図鑑・購買部は Escでも もどれる
  if (go && !e.repeat && (!ae || ae === document.body)) { // キーボードだけでも はじめる・やり直すが できる
    if (S.st === 'title' && on('title')) { e.preventDefault(); auInit(); newGame('story'); return; }
    if (S.st === 'result' && on('result') && !on('poster') && S.count >= 1) { e.preventDefault(); auInit(); if (CONT) newGame(CONT.mode, CONT); else newGame(S.mode); return; }
  }
  if (S.st !== 'play') return;
  if (on('perk') && /^[123]$/.test(key) && !e.repeat) { const c = $('cards').children[key - 1]; if (c) c.click(); return; }
  if (key === 'Escape' || key === 'p') { if (e.repeat) return; if (S.paused && !(S.back > 0)) resume(); else pause(); return; } // 押しっぱなしで、止まる・もどるを くりかえさない
  if (S.paused && on('pause') && go && !e.repeat && (!ae || ae === document.body)) { e.preventDefault(); auInit(); resume(); return; }
  if (S.paused || $('perk').classList.contains('on')) return;
  if (go || key === 'ArrowDown') { e.preventDefault(); auInit(); if (e.repeat) return; if (S.crisis) drop(); else if (S.lunch) lunchTap(); else if (S.dream) dreamTap(null); else if (!popWord(null)) drop(); }
  else if (key === 'ArrowUp' || key === 'c') { e.preventDefault(); if (!e.repeat) swapHold(); }
  else if (key === 'ArrowLeft') { e.preventDefault(); S.stroked = true; stroke(-26, -40); }
  else if (key === 'ArrowRight') { e.preventDefault(); S.stroked = true; stroke(26, 40); }
});

const BACK_T = 1; // 休み時間から もどるとき、かまえる 時間
function nowTips() { // 一時停止で 見られる おさらい。いま 画面に 出ているものだけ（ぜんぶ おぼえなくて いいように）
  if (S.crisis || lessonOn()) return ['プリンを いそいで なでる'];
  if (S.lunch) return ['口に きたら タップ', '×の ついた ものは とばす'];
  if (S.clean) return ['ほこりを こすって とる', '赤い まるは さわらない'];
  if (S.dream) return ['プリンと ひつじを タップ', 'チョークは さわらない'];
  if (S.phase === 'boss' && WHY[S.bossKind]) return [WHY[S.bossKind][1]];
  const a = ['屋根の 上なら のる。旗が 金色で ぴったり', 'ゆれたら プリンを なでる'];
  if (S.phase !== 'build') return a;
  Object.keys(TIPS).filter(hasGim).forEach(k => a.push(TIPS[k]));
  if (chipsOn()) a.push('左下を タップで 部屋を 取っておく');
  if (zzOn()) a.push('「ぴったり」' + ZZ + '連続で 熟睡。起きないし 花まる');
  if (S.sink > RH * 0.9) a.push('プリンに 沈んだ 部屋は 地下教室。沈んでも 平気');
  if (S.mat > 0) a.push('マット：あと ' + S.mat + '回 落としても 平気');
  if (S.quiet > 0) a.push('口の チャック：あと ' + S.quiet + '回 着地の 音が 小さい');
  if (S.keep > 0) a.push('鼻ちょうちんの 星：1回 ズレても 連続が 切れない');
  if (S.lag > 0) a.push('鼻ちょうちんの くるくる：少しの間 スプーンが カクカク');
  return a;
}
function pause() { if (S.st !== 'play' || (S.paused && !(S.back > 0)) || $('perk').classList.contains('on')) return; S.paused = true; S.back = 0; ptr = null; AU.bgm = false;
  const tb = $('pTip'); tb.textContent = ''; tb.appendChild(el('b', '', 'いまの コツ')); nowTips().forEach(s => tb.appendChild(el('span', '', s)));
  const own = PERKS.filter(p => pk(p.id)), box = $('pPerks'); box.textContent = ''; box.style.display = own.length ? '' : 'none';
  if (own.length) { box.appendChild(el('b', '', 'いまの 校則')); own.forEach(p => box.appendChild(el('span', '', p.n + (pk(p.id) > 1 ? ' ×' + pk(p.id) : '')))); }
  wakeAsk(false); show('pause'); $('pause').scrollTop = 0;
}
function resume() { if (S.st !== 'play' || !S.paused || S.back > 0) return; S.back = BACK_T; AU.bgm = true; SFX.select(); show(null); }
function click(id, fn) { const b = $(id), ov = !!b.closest('.ov'); b.addEventListener('click', e => { auInit(); if (e.detail) b.blur(); if (ov && tooSoon()) return; fn(); }); } // マウスで 押したあと、スペースで もう一度 押されないように
click('goStory', () => newGame('story'));
click('goEndless', () => newGame('endless'));
click('goZukan', () => { SFX.select(); zukan(); });
click('goDaily', () => newGame('daily'));
click('goNight', () => { if (SAVE.clears) newGame('night'); else { SFX.no(); say('よるの がっこう… 6じかんめが おわったら…', 4); } });
click('zAward', () => { SFX.select(); awardPage(); });
click('zBack', () => { stopSong(); SFX.select(); show('title'); });
click('zRooms', () => { SFX.select(); zukan(); });
click('zPairs', () => { SFX.select(); zukanPairs(); });
click('zTalk', () => { SFX.select(); talkPage(); });
click('zAlbum',() => { SFX.select(); album(); });
click('goShop', () => { SFX.select(); shop(); });
click('toShop', () => { SFX.select(); goTitle(); shop(); });
click('sBack', () => { SFX.select(); show('title'); bestTxt(); });
click('again', () => newGame(S.mode));
click('cont', () => { if (CONT) newGame(CONT.mode, CONT); });
click('retry', () => newGame(S.mode));
click('toTitle', () => { SFX.select(); goTitle(); });
click('rSong', sing);
click('rPoster', () => { if (POSTER) openPoster(POSTER.a, POSTER.q, POSTER.r); });
click('pCopy', () => { if (POSTER) copyPoster(POSTER.a); });
click('pBack',() => { SFX.select(); $('poster').classList.remove('on'); });
click('redraw', () => { if (S.st !== 'play' || S.redrew || !S.dealt.length) return; S.redrew = true; SFX.swap(); showPerks(); });
click('btnPause', () => { if (S.paused && !(S.back > 0)) resume(); else pause(); }); // もう一度 押したら もどる
click('resume', resume);
click('quit', goTitle);
click('wakeUp', wakePush);
function muteUi() { $('btnMute').classList.toggle('off', AU.muted); }
click('btnMute', () => { auMute(!AU.muted); SAVE.muted = AU.muted; save(); muteUi(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pause(); hushSong(); if (AU.ctx) { try { const p = AU.ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } }
  else if (AU.ctx) auInit();
});

/* ---------- 図鑑 ---------- */
function zukan() {
  const list = $('zList'); list.textContent = ''; let n = 0;
  ROOM_KEYS.forEach((k, i) => {
    const has = !!SAVE.seen[k]; if (has) n++;
    const d = document.createElement('div'); d.className = 'zi' + (has ? '' : ' no');
    const c = document.createElement('canvas'); c.width = 264; c.height = 116;
    const x = c.getContext('2d'); const z = 1.8 * RH_MIN / RH; x.setTransform(z, 0, 0, z, 132, 106); /* 部屋が 大きい 画面でも、図鑑の 絵は 同じ 大きさ */ drawRoom(x, k, 0, 0, { t: 1.2 + i, no: !has });
    const t = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = has ? ROOMS[k].n : '？？？'; s.textContent = has ? ROOMS[k].eff : 'まだ 積んでいない';
    t.appendChild(b); t.appendChild(s); d.appendChild(c); d.appendChild(t); list.appendChild(d);
  });
  $('zCnt').textContent = n + ' / ' + ROOM_KEYS.length + ' 部屋を 発見';
  zTab('zRooms');
}
function zTab(id) {
  ['zRooms', 'zPairs', 'zTalk', 'zAward', 'zAlbum'].forEach(k => $(k).classList.toggle('on', k === id));
  show('zukan'); $('zukan').scrollTop = 0;
}
function album() {
  const list = $('zList'); list.textContent = '';
  SAVE.album.forEach(a => {
    const d = el('div', 'alb'), c = el('canvas', 'photo'); c.width = 640; c.height = 272;
    drawPhoto(c, a.l.filter(k => ROOMS[k]), PUDS.find(p => p.id === a.p) || PUDS[0], null, !a.ok);
    const rl = a.l.filter(k => ROOMS[k]), cr = el('canvas', 'crest'), bt = el('button', 'buy', '校歌'); cr.width = cr.height = 128; drawCrest(cr, rl);
    bt.addEventListener('click', () => {
      auInit(); const ls = songOf(rl); playSong(ls.map(q => q.m)); const bus = AU.song;
      after(ls.length * 8 * SONG_E + 1.8, () => { if (bus && AU.song === bus) stopSong(); });
    });
    d.appendChild(c); d.appendChild(bt); d.appendChild(cr); d.appendChild(el('b', '', String(a.n)));
    d.appendChild(el('span', '', (Number(a.s) || 0).toLocaleString('ja-JP') + '点　' + (Number(a.f) || 0) + '階建て　' + (a.ok ? '開校' : '廃校'))); list.appendChild(d);
  });
  $('zCnt').textContent = SAVE.album.length ? '最近 建てた 学校（12校まで）' : 'まだ 1校も 建てていない';
  zTab('zAlbum');
}
function el(tag, cls, s) { const e = document.createElement(tag); if (cls) e.className = cls; if (s) e.textContent = s; return e; }
function zukanPairs() {
  const list = $('zList'); list.textContent = ''; let n = 0;
  PAIRS.forEach((p, i) => {
    const has = !!SAVE.pairs[p.id], seeA = has || !!SAVE.seen[p.a]; if (has) n++;
    const d = el('div', 'zi' + (has ? '' : ' no')), c = el('canvas', 'pr'); c.width = 144; c.height = 144;
    const x = c.getContext('2d'), z = 1.3 * RH_MIN / RH; x.setTransform(z, 0, 0, z, 72, 140);
    drawRoom(x, p.b, 0, 0, { w: PIC_W, t: i, no: !has }); drawRoom(x, p.a, 0, -RH, { w: PIC_W, t: i + 1, no: !seeA });
    const t = el('div'); t.appendChild(el('b', '', has ? p.n : '？？？'));
    t.appendChild(el('span', '', has ? p.d : seeA ? '「' + ROOMS[p.a].n + '」と、なにか' : 'なにかと、なにか'));
    if (has) t.appendChild(el('span', 'tag', ROOMS[p.a].n + ' ＋ ' + ROOMS[p.b].n));
    d.appendChild(c); d.appendChild(t); list.appendChild(d);
  });
  $('zCnt').textContent = n + ' / ' + PAIRS.length + ' 組を 発見';
  zTab('zPairs');
}

/* ---------- 購買部 ---------- */
function shop() {
  $('sUnit').textContent = 'もっている 単位：' + SAVE.unit;
  const A = $('sPuds'), B = $('sGoods'), top = $('shop').scrollTop; A.textContent = ''; B.textContent = '';
  const buy = cost => { if (SAVE.unit < cost) { SFX.no(); return false; } SAVE.unit -= cost; SFX.coin(); return true; };
  PUDS.forEach(p => {
    const has = !!SAVE.puds[p.id], now = pud() === p, d = el('div', 'zi' + (now ? ' use' : '')), c = el('canvas', 'pd'); c.width = 128; c.height = 116;
    const x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 64, 100); drawPudIcon(x, p, 0, 0, 25, 0.4);
    const t = el('div', 'tx'); t.appendChild(el('b', '', p.n)); t.appendChild(el('span', '', p.d));
    const b = el('button', 'buy', now ? '寝てる' : has ? 'えらぶ' : p.cost + '単位'); b.disabled = now; if (!has && SAVE.unit < p.cost) b.classList.add('poor');
    b.addEventListener('click', () => {
      auInit();
      if (!has) { if (!buy(p.cost)) return; SAVE.puds[p.id] = 1; } else SFX.poke();
      SAVE.pud = p.id; save(); shop();
    });
    d.appendChild(c); d.appendChild(t); d.appendChild(b); A.appendChild(d);
  });
  GOODS.forEach(q => {
    const lv = goods(q.id), full = lv >= q.cost.length, d = el('div', 'zi'), t = el('div', 'tx');
    t.appendChild(el('b', '', q.n + '　' + '●'.repeat(lv) + '○'.repeat(Math.max(0, q.cost.length - lv)))); t.appendChild(el('span', '', q.d));
    const b = el('button', 'buy', full ? '完売' : q.cost[lv] + '単位'); b.disabled = full; if (!full && SAVE.unit < q.cost[lv]) b.classList.add('poor');
    b.addEventListener('click', () => { auInit(); if (!buy(q.cost[lv])) return; SAVE.goods[q.id] = lv + 1; save(); shop(); });
    d.appendChild(t); d.appendChild(b); B.appendChild(d);
  });
  show('shop'); $('shop').scrollTop = top;
}

/* ---------- ループ ---------- */
AU.muted = !!SAVE.muted; muteUi(); bestTxt();
let lastT = performance.now(), warned = false, bad = 0, badD = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - lastT) / 1000, dt = clamp(raw, 0, 0.033); lastT = now;
  if (S.back > 0) { S.back -= dt; if (S.back <= 0) { S.back = 0; S.paused = false; } }
  watchFps(raw);
  try { if (!S.paused) update(dt); bad = 0; } catch (e) { oops(e); if (++bad > 30) { bad = 0; rescue(); } }
  try { draw(); badD = 0; } catch (e) { oops(e); if (++badD > 30) { badD = 0; if (S.st === 'play' || S.st === 'wake' || S.st === 'clear') rescue(); } } // 絵が かけない ままに しない
  try { bgmTick(); } catch (e) { oops(e); }
}
function oops(e) {
  resize(); // とちゅうで 止まった 描画の 切りぬきなどを もとに もどす
  if (!warned) { warned = true; console.warn('1こま とばしました', e); }
}
function rescue() { // 同じ ところで つまずき つづけたら、画面が かたまらないように 通知表か タイトルへ すすむ
  try { if (S.log.length && (S.st === 'play' || S.st === 'wake' || S.st === 'clear')) { // 1部屋も 積まないうちなら、「0点で 廃校」と 記録せずに タイトルへ
    S.queue = []; ptr = null; ['lunch', 'clean', 'dream', 'crisis', 'boss', 'banner', 'cut', 'ending', 'les', 'fall', 'run'].forEach(k => { S[k] = null; }); // とちゅうの 遊びの 絵を 通知表の うしろに のこさない
    showResult(S.st !== 'clear'); return;
  } } catch (e) {}
  goTitle();
}
// おそい端末では、絵の 細かさを 1だんずつ 下げて なめらかさを とる（省電力の 1秒30こまでは 下げない）
let slowN = 0;
function watchFps(raw) {
  if (raw > 0.3) return; // 別の アプリから もどった ときなど
  slowN = raw > 0.04 ? slowN + 1 : Math.max(0, slowN - 0.5);
  if (slowN > 60 && L.dpr > 1) { slowN = 0; L.q = Math.max(1, L.dpr - 0.5); resize(); }
}
requestAnimationFrame(frame);
