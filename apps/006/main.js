'use strict';
/*
 * かき氷登山鉄道 main.js もくじ（「// ===== 見出し =====」で検索）
 *
 * 【主役：けずる → 山ができる → 駅ができて名前がつく → 電車が走る】
 *   定数 / 状態 / 保存 / 色 / グリッド / 器 / シミュレーション / トッピング
 *   地表（線路・高架） / 駅（開業・改名・移転・廃止） / 電車（乗り降り） / 入力 / 描画 / ループ / 起動
 * 【はじめの1分】
 *   はじめの1分のガイド（ガイド中はスタンプ・時計・📷・お題・機能の案内を出さない＝laterToast で後回し）
 * 【あとから少しずつ出てくる脇役】
 *   お題・バッジ・塗装 / 駅スタンプ / 路線図 / 記念写真 / 本日の運行報告
 *   時間帯 / 季節・季節の演出 / 天気 / 花火 / 電車をタップ / 器えらび
 * 【共通】浮き文字・トースト・LED / 音（Web Audio でぜんぶ生成。本体は sound.js）
 *
 * ファイル（index.html でこの順に読みこむ。どれも同じグローバルの場所を共有する）：
 *   sound.js（音を鳴らすだけ）→ main.js（ここ・ゲームの本体）→ ui.js（道具バーのページ送り・器えらび）
 *   → draw.js（駅名標・駅番号の札・電車の絵）
 *   → quest.js（🎯お題・お題バッジ・電車のかざり・塗装）→ guide.js（はじめの1分のガイド・改名のお祝い flavorFx）
 *   → fx.js（花火・火花・雪けむり・紙ふぶき）
 *   → season.js（季節の演出：紅葉・粉雪・さくら・風鈴・季節の音）→ weather.js（天気：夕立・雪・猛暑日・台風・オーロラ・にじ）
 *   → map.js（🗺 路線図・スタンプ帳のシート）
 *   → report.js（本日の運行報告）→ photo.js（記念写真）→ boot.js（起動。いちばん最後）
 *
 * ※ 関数で包むのをやめて、ファイルどうしで変数を共有している。新しい名前を足すときは
 *   window の変更できない名前（top・location・document・window）や、ほかのファイルの let/const と重ならないこと。
 *   読みこみ時にすぐ動く処理は boot.js に置く（あとのファイルの関数はまだ無いため）。
 */
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const stage = $('stage');

// ===== 定数 =====
const W = 100;
let H = 170;
const EMPTY = 0, GLASS = 1, ICE = 2, WATER = 3, SYRUP = 4, BEAN = 5;
const MOCHI = 6, FRUIT = 7, WAFER = 8;
const CAR = 6;
const STACK = new Uint8Array(16);
[ICE, WATER, BEAN, MOCHI, FRUIT, WAFER].forEach(t => { STACK[t] = 1; });

const FLV = [
  { n: 'しろ',   full: 'みぞれ',       c: [246, 250, 255] },
  { n: 'いちご', full: 'いちご',       c: [238, 52, 88] },
  { n: 'メロン', full: 'メロン',       c: [70, 205, 95] },
  { n: 'ハワイ', full: 'ブルーハワイ', c: [35, 140, 240] },
  { n: 'レモン', full: 'レモン',       c: [250, 222, 50] },
  { n: '練乳',   full: '練乳',         c: [255, 244, 205] },
  { n: 'あずき', full: 'あずき',       c: [118, 46, 44] },
  { n: '抹茶',   full: '抹茶',         c: [96, 140, 52] },
  { n: '白玉',   full: '白玉',         c: [236, 236, 228] },
  { n: 'みかん', full: 'みかん',       c: [255, 160, 40] },
  { n: 'さくらんぼ', full: 'さくらんぼ', c: [220, 30, 60] },
  { n: 'キウイ', full: 'キウイ',       c: [120, 190, 60] },
  { n: 'ウエハース', full: 'ウエハース', c: [214, 160, 82] },
];
const TOOLS = [
  { id: 'ice', label: 'けずる', need: 0 },
  { id: 1, label: 'いちご', need: 0 },
  { id: 2, label: 'メロン', need: 0 },
  { id: 'mochi', label: '白玉', need: 6 },
  { id: 3, label: 'ブルーハワイ', need: 12 },
  { id: 'spoon', label: 'スプーン', need: 18 },
  { id: 'wafer', label: 'ウエハース', need: 25 },
  { id: 4, label: 'レモン', need: 38 },
  { id: 'fruit', label: 'フルーツ', need: 55 },
  { id: 5, label: '練乳', need: 80 },
  { id: 6, label: 'あずき', need: 115 },
  { id: 7, label: '抹茶', need: 170 },
];
const TOPPING = { mochi: 1, fruit: 1, wafer: 1 };
const TIPS = {
  mochi: '⚪ 白玉：山のてっぺんにのせると「白玉岳」に',
  wafer: '🧇 ウエハース：谷の上にかけると<b>鉄橋</b>になる',
  fruit: '🍒 フルーツ：フルーツの駅はお客さんが多い',
  spoon: '🥄 スプーン：氷を<b>食べて</b>谷や湖をほれる（鉄橋は食べない）',
};
let eaten = 0, spoonCool = 0;
const YUM = ['ぱくっ', 'もぐ', 'ひんやり', 'うまい！', 'キーン…'];

// ===== 状態 =====
let T, F, S, M, C, stamp = 0;
let drops = [], dropCool = 0, nextShape = null;
const tipSeen = {};
let cxB, bowlTop, bowlBot, innerTop, innerBot, trackL, trackR;
let raw, surf, rail, sType, sFl, surfReady = false;
const off = document.createElement('canvas');
const octx = off.getContext('2d');
let img, buf;
let tool = 'ice';
let temp = 1; // 0冷凍 1夏 2猛暑
let total = 0, best = 0, seenUnlock = 0;
let stations = [];
let detectT = 0;
let floats = [];
let mX = W / 2, handleAng = 0, shaveInt = 0, emitAcc = 0;
let train = { head: 0, dir: 1, v: 0, stop: 0, n: 2, dist: 0, nextName: '', seats: [], at: null };
let hops = []; // 乗り降りアニメ
const SEAT = 3; // 1両あたりの座席（窓）数
let fullTip = false; // 「積み残し」の説明は1回だけ
// 編成の両数：はじめから3両（2両だとすぐ満員になって積み残しの意味が分かりにくい）。せまい器は短く
function wantCars() { return Math.min(6, 3 + Math.floor(total / 60), Math.max(2, Math.floor((trackR - trackL) / CAR) - 2)); }
const PAXV = { n: 1, biz: 1, kid: 1, stu: 1, pen: 3, owl: 2, gold: 10 };
const PAXC = ['#ff6b8b', '#4aa3ff', '#ffb02e', '#7ad37a', '#b07cff', '#ff8a4a', '#3cc6c0'];
let started = false;
let time = 0;
let statT = 0, statHTML = '';
let resetArm = 0;
let opened = 0, graves = [];
let hornTip = 0, hornN = 0, hornCool = 0;
let seaQuest = 0, seaFx = 0, seaSnd = 8, seaN = 0, seaAll = 0;
// ガイド中は「機能の案内」を後回しにして、はじめの導線（削る→かける→駅）をじゃましない
// 機能の案内（📮・🍹・汽笛・満員…）は順番待ちにして、ほかのお知らせが消えてから8秒あけて1つずつ出す（同時に2つ出さない）
const laterQ = [];
let lastToastT = -99;
function laterToast(html) { if (!laterQ.includes(html)) laterQ.push(html); }
function pumpTips() {
  if (!tutDone || !laterQ.length || mapOpen) return;
  // ガイドのすぐあとは🎯お題だけに目を向けてもらう（ほかの機能の案内は30秒まつ）
  if (questFirst || time - tutEndT < 30) return;
  if (time - lastToastT < 8 || toastsEl.children.length) return;
  if (quest && time - (quest.t0 || -99) < 6) return; // お題が出たばかりなら待つ
  toast(laterQ.shift());
}
// 何も触らずに10秒たつと、電車がそっと汽笛を鳴らす（電車・駅名標・風鈴など、さわれるものがあると気づくきっかけ）
let idleT = 0, idleHint = 0;
function updIdle(dt) {
  if (!started || !tutDone || mapOpen || ptr.down) { idleT = 0; return; }
  idleT += dt;
  if (idleT < 10 || idleHint >= 3 || !carP.length) return;
  idleT = 0;
  if (idleHint === 0 && hornN > 0) idleHint = 1; // 汽笛をもう知っている人には、駅名標のほうを
  const x = train.head, y = surfAt(x);
  if (idleHint === 2) { // 夏で、まだ風鈴を鳴らしていない人には、風鈴がひとりでに鳴って「さわれるよ」
    if (season() !== 0 || furinN > 0) return;
    idleHint = 3;
    furin = 2.6; furinHint = 3.5;
    for (let k = 0; k < 3; k++) tone(2500 + k * 320, 1.2, { type: 'sine', vol: 0.03, when: k * 0.1 });
    return;
  }
  if (idleHint === 0) {
    idleHint = 1;
    train.wave = 1;
    tone(392, 0.5, { type: 'triangle', vol: 0.035 }); tone(330, 0.7, { type: 'triangle', vol: 0.03, when: 0.26 });
    floatText(x, y - 12, 'ぷぁん…（さわってみて）', '#fff6c0');
  } else {
    idleHint = 2;
    const s = stations.find(q => !q._mini && q !== train.at) || stations[0];
    if (!s) return;
    floatText(s.x, surfAt(s.x) - 16, '👆 駅名標も さわれるよ', '#fff6c0', s);
  }
}
let quest = null, questN = 0, questT = 4, questIntro = 0, qBadges = {}, qLast = null, qStreak = 0, qBestStreak = 0, qrArm = -99, decoFx = 0;
let mapOpen = false, mapT = 0, mapHTML = '', mapTouch = 0;
let day = { ride: 0, open: 0, close: 0, left: 0, by: {}, wx: [] };

// ===== 時間帯 =====
const PH = [
  { n: '朝', ic: '🌅', h0: 5, h1: 10, spawn: 0.6, msg: '朝ラッシュ！通勤客がどっと来る' },
  { n: '昼', ic: '🌞', h0: 10, h1: 16, spawn: 1, msg: '子どもたちのおでかけタイム（昼はとけやすい）' },
  { n: '夕', ic: '🌇', h0: 16, h1: 19, spawn: 0.75, msg: '学生の帰宅ラッシュ' },
  { n: '夜', ic: '🌙', h0: 19, h1: 29, spawn: 1.5, msg: '夜景と花火の時間。フクロウ客（2人分）も来る' },
];
const PHLEN = 45; // 1つの時間帯の長さ（秒）
let dayT = PHLEN * 0.35, dayN = 1, curPh = 0;
const env = { h: 7, dark: 0, top: [130, 196, 255], bot: [232, 246, 255] };
function phase() { return Math.floor(dayT / PHLEN) % 4; }
// ===== 季節（1日ごとに 夏→秋→冬→春 とめぐる） =====
const SEA = [
  { n: '夏', ic: '🎐', w: '海びらき', fl: [3, 2], melt: 1.1, msg: 'とけやすい季節。風鈴がちりんと鳴る', led: '夏ダイヤで運行中です　氷のとけにご注意ください' },
  { n: '秋', ic: '🍁', w: '紅葉', fl: [6, 1], melt: 0.85, msg: '紅葉が舞う。赤・黄色の駅に紅葉狩りの客', led: '紅葉シーズンです　車窓の紅葉をお楽しみください' },
  { n: '冬', ic: '⛄', w: '雪見', fl: [5, 0], melt: 0.5, msg: 'とけにくい季節。ペンギン客がやってくる', led: '冬ダイヤです　ペンギンのお客さまにご注意ください' },
  { n: '春', ic: '🌸', w: 'お花見', fl: [1], melt: 1, msg: 'さくらが舞う。お花見客でどの駅もにぎやか', led: 'お花見シーズン　臨時ダイヤで運行しております' },
];
function season() { return (Math.max(1, dayN) - 1) % 4; }
function seaBoost(s) {
  const z = season();
  if (z === 1) return s.fl === 1 || s.fl === 4 || s.fl === 9 || s.fl === 10 ? 0.7 : 1; // 秋：紅葉色の駅
  if (z === 3) return 0.8; // 春：お花見客
  return 1;
}
function hour() { const P = PH[phase()], f = (dayT % PHLEN) / PHLEN; return (P.h0 + (P.h1 - P.h0) * f) % 24; }
const SKYT = [[0, [16, 24, 66]], [4.5, [24, 34, 86]], [5.5, [70, 96, 170]], [7, [130, 196, 255]], [12, [58, 167, 255]], [16, [90, 160, 232]], [18, [255, 120, 90]], [19.3, [70, 56, 130]], [20.5, [20, 28, 74]], [24, [16, 24, 66]]];
const SKYB = [[0, [36, 50, 104]], [4.5, [90, 72, 124]], [5.5, [255, 176, 136]], [7, [232, 246, 255]], [12, [196, 236, 255]], [16, [255, 226, 180]], [18, [255, 196, 112]], [19.3, [214, 100, 124]], [20.5, [44, 58, 112]], [24, [36, 50, 104]]];
const DARKK = [[0, 1], [4.5, 0.9], [5.8, 0.3], [7, 0], [17, 0], [18.3, 0.25], [19.5, 0.75], [20.5, 1], [24, 1]];
function keyAt(keys, h) {
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (h >= a[0] && h <= b[0]) {
      const u = (h - a[0]) / ((b[0] - a[0]) || 1);
      if (typeof a[1] === 'number') return a[1] + (b[1] - a[1]) * u;
      return a[1].map((v, j) => v + (b[1][j] - v) * u);
    }
  }
  return keys[0][1];
}
const mixA = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function updEnv() {
  const h = hour();
  env.h = h; env.dark = keyAt(DARKK, h); env.top = keyAt(SKYT, h); env.bot = keyAt(SKYB, h);
}

// ===== 保存 =====
const KEY = 'kakigori_rail_v1';
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    total = d.total | 0; best = d.best | 0; seenUnlock = d.seen | 0;
    opened = d.opened | 0; hornTip = d.ht | 0; questN = d.qn | 0;
    if (d.qb && typeof d.qb === 'object') for (const b of QBADGE) if (d.qb[b[0]] > 0) qBadges[b[0]] = d.qb[b[0]] | 0;
    qBestStreak = Math.max(0, d.qs | 0);
    seaN = Math.max(0, d.sn | 0); seaAll = d.sa ? 1 : 0;
    decoOff = (d.dof | 0) & 15;
    const li = d.liv | 0, nbl = nBadge();
    if (li >= 0 && li < LIVERY.length && nbl >= LIVERY[li].need) livI = li;
    seenBowl = Math.max(1, d.sb | 0);
    const bi = d.bowl | 0;
    if (bi >= 0 && bi < BOWLS.length && total >= BOWLS[bi].need) bowlI = bi;
    if (Array.isArray(d.graves)) graves = d.graves.filter(g => g && typeof g.n === 'string').slice(0, 30);
    if (Array.isArray(d.stamps)) stamps = d.stamps.filter(g => g && typeof g.n === 'string').slice(0, 300);
    if (d.mix && typeof d.mix === 'object') for (const r of MIX) if (d.mix[r[2]] > 0) mixFound[r[2]] = d.mix[r[2]] | 0;
  } catch (e) { /* noop */ }
  let base = 0;
  for (const t of TOOLS) if (t.need === 0) base++;
  if (seenUnlock < base) seenUnlock = base;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ total, best, seen: seenUnlock, opened, graves, stamps, bowl: bowlI, sb: seenBowl, ht: hornTip, qn: questN, qb: qBadges, qs: qBestStreak, liv: livI, dof: decoOff, sn: seaN, sa: seaAll, mix: mixFound })); } catch (e) { /* noop */ }
}
// ===== 駅スタンプ =====
let stamps = [], mapTab = 'map';
const TIER = [
  { n: 'ふつう', c: '#7a8a9a' }, { n: 'ふつう', c: '#7a8a9a' }, { n: 'レア', c: '#2a8cf0' },
  { n: '超レア', c: '#b03ad0' }, { n: '幻', c: '#e0a000' },
];
const RARE_SUF = ['温泉', '岬', '盆地', '陸橋', '山頂', '港', '高原'];
const FLR = [0, 0, 0, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1];
function rarity(s, night) {
  if (s.kind.startsWith('term')) return night ? 2 : 0;
  let r = 0;
  const nm = s.name;
  if (PRE.indexOf(nm[0]) >= 0 && !nm.startsWith(FLV[s.fl] ? FLV[s.fl].n : '?')) r++;
  if (nm.endsWith('二丁目')) r += 3;
  if (RARE_SUF.some(x => nm.indexOf(x) >= 0)) r++;
  r += FLR[s.fl] || 0;
  if (s.k2 === 'bridge') r++;
  if (night) r++;
  if (wx && wx.k !== 'heat') r++; // 雨や雪の日のスタンプはめずらしい
  if (wx && wx.k === 'aurora') r++; // オーロラの夜はもっとめずらしい
  if (s.sea >= 0) r++; // 季節限定の駅名
  if (s.mix) r++; // ミックス駅
  return Math.min(4, r);
}
function hasStamp(n) { return stamps.some(g => g.n === n); }
function pressStamp(s, fy) {
  if (hasStamp(s.name)) return;
  const night = phase() === 3;
  const g = { n: s.name, k: s.k2, f: s.fl, r: rarity(s, night), d: dayN, p: phase() };
  if (s.sea >= 0) g.z = s.sea;
  stamps.unshift(g);
  if (stamps.length > 300) stamps.length = 300;
  save();
  // ガイド中（はじめの1分）は大きなスタンプを出さない：ガイドの吹き出しと重なって画面がごちゃつくため
  if (!tutDone) {
    // 📮の浮き文字も出さない（「+1人」とならんで吹き出しのそばがごちゃつくため）。音だけ
    setTimeout(() => sfxStamp(0), 260);
    if (stamps.length === 3) laterToast('📮 駅に着くとスタンプがたまるよ。🗺 の「スタンプ帳」タブで見られます');
    return;
  }
  showStampFx(g);
}
const stampFx = document.getElementById('stampFx');
let stampFxT = null;
function stampHTML(g, big) {
  const col = g.k && g.k.startsWith && g.k.startsWith('term') ? '#3c4660' : colOf(g.k, g.f);
  const rot = (hash(g.n.length * 7 + g.n.charCodeAt(0)) * 24 - 12).toFixed(1);
  const T = TIER[g.r] || TIER[0];
  const ic = (KLB[g.k] || '🚉').split(' ')[0];
  const nm = esc(g.n);
  return `<div class="stp${big ? ' big' : ''} r${g.r | 0}" style="--c:${col};transform:rotate(${rot}deg)">` +
    `<span class="si">${ic}</span><span class="sn"${g.n.length > 6 ? ' style="font-size:.82em"' : ''}>${nm}</span><span class="sd">${g.d | 0}日目${(PH[g.p] || PH[0]).n}</span>` +
    (g.r >= 2 ? `<span class="sr2" style="background:${T.c}">${T.n}</span>` : '') +
    (g.z >= 0 && SEA[g.z] ? `<span class="sz">${SEA[g.z].ic}限定</span>` : '') + `</div>`;
}
function showStampFx(g) {
  if (!stampFx) return;
  stampFx.innerHTML = stampHTML(g, true) + `<div class="sfxl">スタンプ ゲット！${g.r >= 2 ? `<b style="color:${TIER[g.r].c}">【${TIER[g.r].n}】</b>` : ''}</div>`;
  // 山の頂上と駅名標より上の空に押す（山や電車に重ならないように。空がせまいときは今までどおり）
  try {
    let mn = 1e9;
    if (surf) for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
    const upper = Math.min(mn < 1e9 ? sy(mn) : cssH, signTopY);
    const cy = Math.max(118, Math.min(cssH * 0.38, upper - 96));
    stampFx.style.top = cssH ? `${Math.round(cy)}px` : '';
  } catch (e) { stampFx.style.top = ''; }
  stampFx.classList.remove('on'); void stampFx.offsetWidth; stampFx.classList.add('on');
  clearTimeout(stampFxT);
  stampFxT = setTimeout(() => stampFx.classList.remove('on'), 2200);
  setTimeout(() => sfxStamp(g.r), 330);
  if (stamps.length === 3) laterToast('📮 スタンプ帳は 🗺 の「スタンプ帳」タブで見られます');
  // 季節限定スタンプが4つの季節ぶんそろったら、小さなごほうび
  if (g.z >= 0 && !seaAll && [0, 1, 2, 3].every(z => stamps.some(t => t.z === z))) {
    seaAll = 1; save();
    setTimeout(() => { toast('🎐🍁⛄🌸 四季の限定スタンプがそろった！<br><small>スタンプ帳に「四季の旅人」のしるし</small>'); fireworks(3); sfxUnlock(); }, 2600);
  }
  if ([10, 25, 50, 100].indexOf(stamps.length) >= 0) setTimeout(() => { toast(`📮 スタンプ <b>${stamps.length}</b>個 達成！`); sfxUnlock(); }, 2400);
}
// 廃駅の記録（why: 0=とけた 1=地形 2=作り直し）
function bury(s, why) {
  graves.unshift({ n: s.name, u: s.used, s: Math.round(s.age), w: why, f: s.fl, k: s.k2 });
  if (graves.length > 30) graves.length = 30;
  save();
}

// ===== 色 =====
function pack(r, g, b, a) { return (((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255)) >>> 0; }
const iceTab = new Uint32Array(8 * 32), watTab = new Uint32Array(8), syrTab = new Uint32Array(8), beanTab = new Uint32Array(32);
const glassC = pack(205, 236, 255, 120);
(function buildColors() {
  for (let f = 0; f < 8; f++) {
    const c = FLV[f].c;
    const k = f === 0 ? 0 : (f === 5 ? 1 : 0.72);
    for (let s = 0; s < 32; s++) {
      // s=0 が表面のいちばん明るいところ、深いほど少し暗く青みがかる
      const dk = 1.06 - s * 0.0085;
      let r = (250 * (1 - k) + c[0] * k) * dk;
      let g = (253 * (1 - k) + c[1] * k) * dk;
      let b = (255 * (1 - k) + c[2] * k) * dk;
      if (f === 0) { r -= s * 1.3; g -= s * 0.5; b += 4; }
      iceTab[f * 32 + s] = pack(Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)), 255);
    }
    const wc = f === 0 ? [120, 190, 240] : [c[0] * 0.7 + 40, c[1] * 0.7 + 50, c[2] * 0.7 + 70];
    watTab[f] = pack(wc[0], wc[1], wc[2], 200);
    syrTab[f] = pack(c[0] * 0.85, c[1] * 0.85, c[2] * 0.85, 255);
  }
  for (let s = 0; s < 32; s++) beanTab[s] = pack(120 - s, 44 - s * 0.6, 42 - s * 0.6, 255);
})();
function rgb(c, a) { return a === undefined ? `rgb(${c[0]|0},${c[1]|0},${c[2]|0})` : `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`; }

// ===== グリッド =====
function initGrid() {
  const cw = stage.clientWidth || 360, ch = stage.clientHeight || 560;
  H = Math.max(140, Math.min(240, Math.round(W * ch / cw)));
  T = new Uint8Array(W * H); F = new Uint8Array(W * H); S = new Uint8Array(W * H); M = new Int32Array(W * H); C = new Uint32Array(W * H);
  raw = new Float32Array(W); surf = new Float32Array(W); rail = new Float32Array(W); sType = new Uint8Array(W); sFl = new Uint8Array(W);
  off.width = W; off.height = H;
  img = octx.createImageData(W, H);
  buf = new Uint32Array(img.data.buffer);
  buildBowl();
}
let hRow = [];
// ===== 器 =====
const BOWLS = [
  { id: 'glass', n: 'ガラス鉢', ic: '🍨', need: 0, d: 'ふつうの器。脚つき', top: 40, bot: 16, dep: 0.34, shape: 'round', legs: true, term: ['スプーン坂', 'ストロー前'] },
  { id: 'cup', n: '紙カップ', ic: '🥤', need: 35, d: '深くてせまい。高い山がつくれる', top: 27, bot: 21, dep: 0.5, shape: 'line', term: ['フタ置場', 'ストロー前'] },
  { id: 'dish', n: '平皿', ic: '🍽', need: 85, d: 'ひろくて浅い。長い路線に', top: 46, bot: 30, dep: 0.1, shape: 'round', term: ['皿のふち', 'フォーク台'] },
  { id: 'tarai', n: '巨大たらい', ic: '🛁', need: 150, d: 'ひろくて深い。大路線網をつくろう', top: 46, bot: 40, dep: 0.4, shape: 'line', term: ['たらい浜', 'ひしゃく前'] },
];
let bowlI = 0, seenBowl = 1;
const BW = () => BOWLS[bowlI] || BOWLS[0];
function bowlCol(x, y) {
  const b = BW().id;
  if (b === 'cup') return ((y - bowlTop) % 6 < 3) ? pack(230, 60, 80, 255) : pack(252, 250, 246, 255);
  if (b === 'dish') return y - bowlTop < 2 ? pack(60, 110, 200, 255) : pack(246, 246, 240, 255);
  if (b === 'tarai') return y - bowlTop < 2 ? pack(214, 222, 230, 255) : pack(150 + (y & 3) * 6, 162 + (y & 3) * 6, 176 + (y & 3) * 6, 255);
  return glassC;
}
function buildBowl() {
  T.fill(0); F.fill(0); M.fill(0); C.fill(0); drops = [];
  for (let i = 0; i < S.length; i++) S[i] = (Math.random() * 32) | 0;
  const B = BW();
  cxB = W >> 1;
  bowlBot = B.legs ? H - 18 : H - 8;
  bowlTop = Math.max(30, bowlBot - Math.max(10, Math.round(H * B.dep)));
  innerTop = B.top; innerBot = B.bot;
  hRow = [];
  for (let y = bowlTop; y <= bowlBot; y++) {
    const t = (y - bowlTop) / (bowlBot - bowlTop);
    const u = B.shape === 'line' ? 1 - t : Math.sqrt(Math.max(0, 1 - t * t));
    hRow[y] = Math.round(innerBot + (innerTop - innerBot) * u);
  }
  for (let y = bowlTop; y <= bowlBot; y++) {
    const h = hRow[y], hp = y > bowlTop ? hRow[y - 1] : h;
    for (let x = cxB - hp - 2; x <= cxB - h - 1; x++) setG(x, y);
    for (let x = cxB + h + 1; x <= cxB + hp + 2; x++) setG(x, y);
  }
  for (let y = bowlBot + 1; y <= bowlBot + 2; y++)
    for (let x = cxB - innerBot - 2; x <= cxB + innerBot + 2; x++) setG(x, y);
  trackL = cxB - innerTop + 4; trackR = cxB + innerTop - 4;
  // 底に少しだけ氷を敷く
  for (let y = bowlBot - 4; y <= bowlBot; y++) {
    const h = hRow[y];
    for (let x = cxB - h; x <= cxB + h; x++) { const i = y * W + x; if (T[i] === EMPTY) { T[i] = ICE; F[i] = 0; } }
  }
  // はじめから小さな氷の山を2つ盛っておく（すぐに駅が消えないように）
  const base = bowlBot - Math.round((bowlBot - bowlTop) * 0.45);
  const wk = innerTop / 40;
  const wide = innerTop >= 44;
  for (let x = cxB - innerTop; x <= cxB + innerTop; x++) {
    const a = x - (cxB - 13 * wk), b = x - (cxB + 12 * wk), c = x - (cxB - 34);
    // 山は器のふちより少し高く（スマホ縦でも、はじめから山の迫力が見えるように）
    let hill = 12 * Math.exp(-a * a / 60) + 18 * Math.exp(-b * b / 75);
    if (wide) hill += 8 * Math.exp(-c * c / 30);
    const top = Math.round(base - hill);
    for (let y = Math.max(bowlTop - 14, top); y < bowlBot - 4; y++) {
      const hw = hRow[Math.max(bowlTop, y)] - (y < bowlTop ? (bowlTop - y) * 2 : 0);
      if (x < cxB - hw || x > cxB + hw) continue;
      const i = y * W + x;
      if (T[i] === EMPTY) { T[i] = ICE; F[i] = 0; }
    }
  }
  stations = []; surfReady = false; floats = []; hops = [];
  train.n = wantCars();
  train.seats = new Array(train.n * SEAT).fill(null); train.at = null;
  train.head = trackL + 3 + (train.n - 1) * CAR; train.dir = 1; train.v = 0; train.stop = 0; train.nextName = '';
  carP.length = 0;
}
function setG(x, y) { if (x >= 0 && x < W && y >= 0 && y < H) { T[y * W + x] = GLASS; C[y * W + x] = bowlCol(x, y); } }

function mv(a, b) {
  const t = T[b], f = F[b], s = S[b], c = C[b];
  T[b] = T[a]; F[b] = F[a]; S[b] = S[a]; C[b] = C[a];
  T[a] = t; F[a] = f; S[a] = s; C[a] = c;
  M[b] = stamp; M[a] = stamp;
}
function put(x, y, t, f) {
  if (x < 0 || x >= W || y < 0 || y >= H) return false;
  const i = y * W + x;
  if (T[i] !== EMPTY) return false;
  T[i] = t; F[i] = f; S[i] = (Math.random() * 32) | 0; M[i] = stamp;
  return true;
}

// ===== シミュレーション =====
function step() {
  stamp++;
  for (let y = H - 1; y >= 0; y--) {
    const ltr = Math.random() < 0.5;
    for (let k = 0; k < W; k++) {
      const x = ltr ? k : W - 1 - k;
      const i = y * W + x;
      const t = T[i];
      if (t <= GLASS) continue;
      if (M[i] === stamp) continue;
      if (y === H - 1) { T[i] = EMPTY; continue; }
      if (t === ICE) updIce(x, y, i);
      else if (t === WATER) updWater(x, y, i);
      else if (t === SYRUP) updSyrup(x, y, i);
      else if (t === BEAN) updBean(x, y, i);
      else if (t === MOCHI || t === FRUIT) updLump(x, y, i, t);
    }
  }
}
// 白玉・フルーツ：横にすべらない。となりの同じ具が支えられていればくっついて落ちない
function updLump(x, y, i, t) {
  const b = i + W, tb = T[b];
  if (!(tb === EMPTY || tb === WATER || tb === SYRUP)) return;
  for (let d = -1; d <= 1; d += 2) {
    const nx = x + d;
    if (nx < 0 || nx >= W) continue;
    const j = i + d;
    if (T[j] === t && M[j] !== stamp) {
      const u = T[j + W];
      if (u !== EMPTY && u !== WATER && u !== SYRUP) return;
    }
  }
  mv(i, b);
}

// ===== トッピング（落ちてくるかたまり） =====
function shade(c, k) { return pack(Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), 255); }
function makeShape(kind) {
  const cells = [];
  let type = MOCHI, fl = 8, name = '白玉';
  if (kind === 'mochi') {
    const pink = Math.random() < 0.3;
    const base = pink ? [255, 200, 214] : [250, 250, 244];
    if (pink) name = 'さくら白玉';
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const d = Math.hypot(dx, dy * 1.1);
      if (d > 2.9) continue;
      let k = 1.02 - (dx + dy) * 0.025 - (d > 2.2 ? 0.08 : 0);
      if (dx === -1 && dy === -1) k = 1.15;
      cells.push([dx, dy, shade(base, k)]);
    }
  } else if (kind === 'wafer') {
    type = WAFER; fl = 12; name = 'ウエハース';
    for (let dx = -8; dx <= 8; dx++) for (let dy = -1; dy <= 1; dy++) {
      let c;
      if (dy === 0) c = pack(255, 240, 214, 255);
      else c = ((dx + 8) % 3 === 0) ? pack(178, 120, 52, 255) : (dy < 0 ? pack(228, 172, 92, 255) : pack(206, 150, 74, 255));
      cells.push([dx, dy, c]);
    }
  } else {
    type = FRUIT;
    const r = Math.random();
    if (r < 0.34) { // さくらんぼ
      fl = 10; name = 'さくらんぼ';
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > 2.1) continue;
        cells.push([dx, dy, dx === -1 && dy === -1 ? pack(255, 150, 160, 255) : shade([215, 25, 52], 1 - (dx + dy) * 0.05)]);
      }
      cells.push([0, -3, pack(70, 120, 40, 255)], [1, -4, pack(70, 120, 40, 255)], [1, -5, pack(90, 140, 50, 255)]);
    } else if (r < 0.67) { // みかん（半月）
      fl = 9; name = 'みかん';
      for (let dy = -3; dy <= 0; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.hypot(dx, dy * 1.25);
        if (d > 4.3) continue;
        let c = d > 3.4 ? pack(255, 120, 10, 255) : pack(255, 168, 40, 255);
        if (d <= 3.4 && (dx === 0 || Math.abs(dx) === Math.abs(dy) * 2)) c = pack(255, 214, 130, 255);
        cells.push([dx, dy, c]);
      }
    } else { // キウイ
      fl = 11; name = 'キウイ';
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > 3.1) continue;
        let c = d > 2.5 ? pack(118, 96, 50, 255) : pack(128, 200, 60, 255);
        if (d < 0.9) c = pack(236, 242, 200, 255);
        else if (d > 1.2 && d < 2.1 && ((dx + dy + 8) & 1)) c = pack(34, 30, 20, 255);
        cells.push([dx, dy, c]);
      }
    }
  }
  return { kind, type, fl, name, cells };
}
function solidAt(x, y) {
  if (x < 0 || x >= W || y >= H - 1) return true;
  if (y < 0) return false;
  const i = y * W + x, t = T[i];
  if (t === EMPTY || t === SYRUP) return false;
  if (t === ICE || t === WATER) return T[i + W] !== EMPTY; // 落下中の粒は無視
  return true;
}
function coll(sh, x, y) {
  let l = false, r = false, c = false;
  for (const e of sh.cells) {
    if (solidAt(x + e[0], y + e[1])) { if (e[0] < 0) l = true; else if (e[0] > 0) r = true; else c = true; }
  }
  return { l, r, c, any: l || r || c };
}
function spawnDrop() {
  if (drops.length >= 6 || !nextShape) return;
  const sh = nextShape;
  nextShape = makeShape(tool);
  let x = Math.max(4, Math.min(W - 5, Math.round(ptr.gx)));
  if (sh.type === WAFER) x = Math.max(9, Math.min(W - 10, x));
  let y = Math.round(ptr.gy - 9);
  if (y < 4) y = 4;
  let guard = 0;
  while (coll(sh, x, y).any && y > 4 && guard++ < 200) y--;
  if (coll(sh, x, y).any) return;
  drops.push({ sh, x, y, vy: 6, rolls: 0 });
  sfxDropStart(sh.type);
}
function updDrops(dt) {
  for (let k = drops.length - 1; k >= 0; k--) {
    const d = drops[k];
    d.vy = Math.min(50, d.vy + 110 * dt);
    const target = d.y + d.vy * dt;
    let landed = false;
    while (Math.floor(d.y) + 1 <= Math.floor(target)) {
      const ny = Math.floor(d.y) + 1;
      const c = coll(d.sh, d.x, ny);
      if (!c.any) { d.y = ny; continue; }
      // 片側だけ当たったら転がる（白玉・フルーツ）
      if (d.sh.type !== WAFER && !c.c && c.l !== c.r && d.rolls < 10) {
        const nx = d.x + (c.l ? 1 : -1);
        if (!coll(d.sh, nx, Math.floor(d.y)).any) { d.x = nx; d.rolls++; continue; }
      }
      landed = true; break;
    }
    if (landed) { landDrop(d); drops.splice(k, 1); }
    else d.y = target;
  }
}
function landDrop(d) {
  const y0 = Math.floor(d.y);
  for (const e of d.sh.cells) {
    const x = d.x + e[0], y = y0 + e[1];
    if (x < 0 || x >= W || y < 0 || y >= H - 1) continue;
    const i = y * W + x, t = T[i];
    if (t === GLASS || t === MOCHI || t === FRUIT || t === WAFER) continue;
    T[i] = d.sh.type; F[i] = d.sh.fl; C[i] = e[2]; S[i] = (Math.random() * 32) | 0; M[i] = stamp;
  }
  if (!started) return;
  if (d.sh.type === WAFER) {
    let gap = 0;
    for (let dx = -8; dx <= 8; dx++) if (!solidAt(d.x + dx, y0 + 2)) gap++;
    floatText(d.x, y0 - 4, gap >= 5 ? '鉄橋 架設！' : 'サクッ', gap >= 5 ? '#ffd76a' : '#fff');
    sfxWafer();
  } else if (d.sh.type === MOCHI) { floatText(d.x, y0 - 5, 'もちっ', '#fff'); sfxMochi(); }
  else { floatText(d.x, y0 - 5, 'ぷちっ', rgb(FLV[d.sh.fl].c)); sfxFruit(); }
}
function updIce(x, y, i) {
  const b = i + W;
  if (T[b] === EMPTY) { mv(i, b); return; }
  // 器のふちの上・外側の氷は積もらずにこぼれ落ちる（ふちに細い氷の壁が立たないように）
  const ax = x - cxB;
  if (ax > innerTop || ax < -innerTop) {
    const d0 = ax > 0 ? 1 : -1;
    for (let k = 0, d = d0; k < 2; k++, d = -d) {
      const nx = x + d;
      if (nx < 0 || nx >= W) { T[i] = EMPTY; return; }
      if (T[b + d] === EMPTY && T[i + d] === EMPTY) { mv(i, b + d); return; }
    }
    if (T[b] === GLASS && Math.random() < 0.05) T[i] = EMPTY; // ふちの上に残った粒は消える
    return;
  }
  if (F[i] === 5) return; // 練乳でくっつく
  if (Math.random() < 0.5) {
    let d = Math.random() < 0.5 ? -1 : 1;
    for (let k = 0; k < 2; k++, d = -d) {
      const nx = x + d;
      if (nx < 0 || nx >= W) continue;
      if (T[i + d] === EMPTY && T[b + d] === EMPTY && (y + 2 >= H || T[b + W + d] === EMPTY)) { mv(i, b + d); return; }
    }
  }
}
function updBean(x, y, i) {
  const b = i + W, tb = T[b];
  if (tb === EMPTY || tb === WATER) { mv(i, b); return; }
  let d = Math.random() < 0.5 ? -1 : 1;
  for (let k = 0; k < 2; k++, d = -d) {
    const nx = x + d;
    if (nx < 0 || nx >= W) continue;
    const s1 = T[i + d], s2 = T[b + d];
    if ((s1 === EMPTY || s1 === WATER) && (s2 === EMPTY || s2 === WATER)) { mv(i, b + d); return; }
  }
}
function updWater(x, y, i) {
  const b = i + W, tb = T[b];
  if (tb === EMPTY) { mv(i, b); return; }
  if (tb === ICE) { // 氷の中にしみこむ
    for (let k = 2; k < 40 && y + k < H; k++) {
      const j = i + W * k, tt = T[j];
      if (tt === ICE) continue;
      if (tt === EMPTY) { mv(i, j); return; }
      break;
    }
  }
  let d = Math.random() < 0.5 ? -1 : 1;
  for (let k = 0; k < 2; k++, d = -d) {
    const nx = x + d;
    if (nx < 0 || nx >= W) continue;
    if (T[b + d] === EMPTY && T[i + d] === EMPTY) { mv(i, b + d); return; }
  }
  for (let k = 0; k < 2; k++, d = -d) {
    const nx = x + d;
    if (nx < 0 || nx >= W) continue;
    if (T[i + d] === EMPTY) { mv(i, i + d); return; }
  }
}
let dripCool = 0;
function updSyrup(x, y, i) {
  const b = i + W, tb = T[b];
  if (tb === EMPTY) { mv(i, b); return; }
  if (tb === ICE) { soak(x, y + 1, F[i]); T[i] = EMPTY; return; }
  T[i] = WATER; // 水たまりに
}
function soak(x, y, f) {
  const depth = f === 5 ? 2 + Math.random() * 3 : 5 + Math.random() * 11;
  let px = x, py = y;
  for (let s = -1; s <= 1; s += 2) {
    const j = y * W + x + s;
    if (x + s >= 0 && x + s < W && T[j] === ICE && Math.random() < 0.6) F[j] = f;
  }
  for (let k = 0; k < depth; k++) {
    if (py >= H) break;
    const j = py * W + px;
    if (T[j] !== ICE) break;
    F[j] = f;
    const r = Math.random();
    let nx = px;
    if (r < 0.22) nx--; else if (r < 0.44) nx++;
    if (nx !== px && nx >= 0 && nx < W && T[py * W + nx] === ICE) px = nx; else py++;
  }
  if (dripCool <= 0) { dripCool = 0.07; sfxDrip(f); }
}
let meltGrace = 60; // 開通から60秒は夏でもとけない（猛暑は別）
function melt() {
  if (temp === 0 || !started) return;
  if (temp === 1 && meltGrace > 0) return;
  const ph = phase();
  const tries = Math.round((temp === 1 ? 6 : 60) * (ph === 1 ? 1.3 : ph === 3 ? 0.5 : 1) * (wxIs('heat') ? 1 + 3 * wxFade() : wxIs('snow') ? 0.3 : 1) * SEA[season()].melt);
  for (let k = 0; k < tries; k++) {
    const x = (1 + Math.random() * (W - 2)) | 0, y = (1 + Math.random() * (H - 2)) | 0;
    const i = y * W + x, t = T[i];
    if (t === ICE) {
      if (T[i - W] === EMPTY || T[i - 1] === EMPTY || T[i + 1] === EMPTY) T[i] = WATER;
    } else if (t === WATER) {
      if (T[i - W] === EMPTY && Math.random() < 0.1 * temp) T[i] = EMPTY;
    }
  }
}

// ===== 地表 =====
const BALL = 9, BALLH = Array.from({ length: BALL * 2 + 1 }, (_, i) => Math.sqrt(BALL * BALL - (i - BALL) * (i - BALL)));
const rail0 = new Float32Array(W);
function computeSurface(dt) {
  for (let x = trackL - 3; x <= trackR + 3; x++) {
    // 器のガラスを見つけて、そこから上へ「積もっている」部分だけをたどる（落下中の粒は無視）
    let gy = H - 1;
    for (let y = bowlTop; y < H; y++) { if (T[y * W + x] === GLASS) { gy = y; break; } }
    let ty = gy, tt = GLASS;
    for (let y = gy - 1; y >= 0; y--) {
      const t = T[y * W + x];
      if (STACK[t]) { ty = y; tt = t; }
      else if (t === SYRUP) continue;
      else break;
    }
    // 上空にウエハース（鉄橋）があれば、そこが線路
    for (let y = ty - 1; y >= 12; y--) {
      if (T[y * W + x] !== WAFER) continue;
      ty = y; tt = WAFER;
      for (let yy = y - 1; yy >= 0; yy--) {
        const t = T[yy * W + x];
        if (STACK[t]) { ty = yy; tt = t; } else if (t === SYRUP) continue; else break;
      }
      break;
    }
    raw[x] = ty; sType[x] = tt; sFl[x] = F[ty * W + x];
  }
  const k = surfReady ? Math.min(1, dt * 6) : 1;
  for (let x = trackL - 1; x <= trackR + 1; x++) {
    let s = 0;
    for (let d = -2; d <= 2; d++) s += raw[x + d];
    s /= 5;
    surf[x] += (s - surf[x]) * k;
  }
  surfReady = true;
  // 線路：坂の角度を最大約35°までにする。急な谷や崖は埋めずに「高架橋」で渡る（電車が傾きすぎない・浮かない）
  const m = 0.7;
  rail[trackL - 1] = surf[trackL - 1];
  for (let x = trackL; x <= trackR + 1; x++) rail[x] = Math.min(surf[x], rail[x - 1] + m);
  for (let x = trackR; x >= trackL - 1; x--) rail[x] = Math.min(rail[x], rail[x + 1] + m);
  // 山頂と谷底を丸くする：上から大きなボールを転がした「ボールの底」の通り道を線路にする。
  // 線路はいつも地面より上のまま、峠で車両どうしが「へ」の字に重ならない
  const a = trackL - 1, b = trackR + 1;
  for (let x = a; x <= b; x++) rail0[x] = rail[x];
  for (let x = a; x <= b; x++) {
    let c = Infinity;
    for (let d = -BALL; d <= BALL; d++) {
      const xx = x + d < a ? a : x + d > b ? b : x + d;
      const v = rail0[xx] - BALLH[d + BALL];
      if (v < c) c = v;
    }
    rail[x] = c + BALL;
  }
}
function surfAt(x) {
  if (x < trackL) x = trackL; if (x > trackR) x = trackR;
  const i = Math.floor(x), f = x - i;
  const j = Math.min(i + 1, trackR);
  return rail[i] * (1 - f) + rail[j] * f;
}
// 車両の位置：線路にそって「実際の距離」で並べる（急な坂でも車両どうしが離れない）
const carP = [];
function layoutCars() {
  const back = -train.dir;
  let x = train.head, y = surfAt(x);
  const ang = p => Math.atan2(surfAt(p + 2.6) - surfAt(p - 2.6), 5.2);
  carP[0] = x;
  for (let i = 1; i < train.n; i++) {
    const x0 = x, y0 = y, a0 = ang(x0);
    for (let k = 0; k < 80; k++) {
      x += back * 0.15; y = surfAt(x);
      // 峠や谷で車両の向きがちがうときは、屋根どうしがぶつからないよう少しだけ間をあける
      const need = CAR + 2.2 * Math.abs(Math.sin(ang(x) - a0));
      if (Math.hypot(x - x0, y - y0) >= need) break;
    }
    carP[i] = x;
  }
  carP.length = train.n;
}
function carX(i) { return carP[i] !== undefined ? carP[i] : train.head - train.dir * i * CAR; }

// ===== 駅 =====
const PRE = ['新', '東', '西', '北', '南', '上', '奥', '元', '中'];
const SUF = {
  peak: ['岳', '峠', '山', 'ヶ峰', '高原', '山頂', '岬'],
  valley: ['谷', '沢', '渓谷', '窪', '底', '盆地'],
  lake: ['湖', '浜', '池', '港', '温泉'],
  bridge: ['鉄橋', '大橋', '橋', '高架', '陸橋'],
};
function kindAt(x, kind) {
  if (kind.startsWith('term')) return kind;
  if (kind === 'bridge') return 'bridge';
  return sType[Math.round(x)] === WATER ? 'lake' : kind;
}
const pick = a => a[(Math.random() * a.length) | 0];
function nameExists(n) { return stations.some(s => s.name === n); }
// 季節の駅名（この季節にだけつく名前。スタンプは「季節限定」）
const SEAN = [
  { peak: ['入道岳', '花火山', 'せみ峠'], valley: ['ひまわり谷', 'ほたる沢'], lake: ['海水浴場', '花火浜', 'すいか池'], bridge: ['花火大橋', '夕涼み橋'] },
  { peak: ['紅葉岳', '月見山', 'もみじ峠'], valley: ['紅葉谷', 'いちょう沢', 'きのこ窪'], lake: ['もみじ湖', '月見池', '紅葉温泉'], bridge: ['もみじ橋', '紅葉大橋'] },
  { peak: ['雪見岳', '樹氷山', 'つらら峠'], valley: ['雪見谷', 'かまくら沢'], lake: ['氷上湖', 'スケート池', '雪見温泉'], bridge: ['つらら橋', '雪見大橋'] },
  { peak: ['桜岳', 'お花見山', 'つくし峠'], valley: ['桜谷', '菜の花沢', 'たんぽぽ窪'], lake: ['桜湖', '花見池', '花びら浜'], bridge: ['桜大橋', '花見橋'] },
];
let lastSea = -1;
// シロップをかける前（まっしろな氷）の駅名。「しろ」ばかりにならないよう、氷の手ざわりの言葉にする
const PLAIN = ['みぞれ', 'ぱらぱら', 'ふわふわ', 'しゃりしゃり', 'ざくざく', 'ひんやり', 'こなゆき', 'さらさら', 'きらきら', 'しんしん'];
// 「上」「新」などの頭や「二丁目」をとった名前の芯（「上ほたる沢」と「ほたる沢」は同じ芯＝まぎらわしい）
function nameCore(n) {
  if (n.endsWith('二丁目')) n = n.slice(0, -3);
  if (n.length > 2 && PRE.indexOf(n[0]) >= 0) n = n.slice(1);
  return n;
}
function nameSimilar(n, self) {
  const c = nameCore(n);
  return stations.some(s => s !== self && (s.name === n || nameCore(s.name) === c));
}
const shuf = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = b[i]; b[i] = b[j]; b[j] = t; } return b; };
function makeName(kind, fl, self, mix) {
  lastSea = -1;
  if (kind === 'termL') return BW().term[0];
  if (kind === 'termR') return BW().term[1];
  // まっしろな駅は、ほかの駅がまだ使っていない手ざわりの言葉を先に使う（「しんしん峠」「しんしん沢」と並ばない）
  const used = w => stations.some(s => s !== self && s.name.startsWith(w));
  const bases = mix ? [mix] : fl === 0 ? shuf(PLAIN).sort((a, b) => used(a) - used(b)) : [FLV[fl].n];
  const z = season(), SN = SEAN[z][kind];
  // 季節の駅名はシロップの味の駅だけ（まっしろな駅にはつけない＝シロップをかけたときのお楽しみ）
  if (SN && fl !== 0 && Math.random() < 0.35) {
    for (const b of bases.slice(0, 3)) for (const sn of shuf(SN)) {
      const nm = b + sn;
      if (!nameSimilar(nm, self)) { lastSea = z; return nm; }
    }
  }
  // ふつうの駅名：芯がかぶらない名前を探す
  for (const b of bases) for (const sf of shuf(SUF[kind])) {
    let nm = b + sf;
    if (nameSimilar(nm, self)) continue;
    if (fl !== 0 && Math.random() < 0.22) nm = pick(PRE) + nm; // 味の駅にときどき「新」「奥」などがつく（芯は同じなのでかぶらない。まっしろな駅にはつけない）
    return nm;
  }
  // どうしても空きがないときだけ、別の地形の言葉や「二丁目」
  for (const k of shuf(Object.keys(SUF))) for (const sf of SUF[k]) {
    const nm = bases[0] + sf;
    if (!nameSimilar(nm, self)) return nm;
  }
  let nm = bases[0] + pick(SUF[kind]) + '二丁目';
  let tries = 0;
  while (nameExists(nm) && tries++ < 8) nm = pick(PRE) + bases[0] + pick(SUF[kind]) + '二丁目';
  return nm;
}
// 🍹 ミックス駅：味の駅に「ちがう味」を重ねがけして改名すると、組み合わせの名前になる（いちご＋練乳＝いちごミルク岳…）
// 名前だけが変わる（駅の色・お題の味は、あとからかけた味のまま）。見つけた組み合わせは保存して、スタンプ帳に一覧
const MIX = [
  [1, 5, 'いちごミルク'], [2, 5, 'メロンミルク'], [3, 5, 'ハワイミルク'], [4, 5, 'レモンミルク'], [5, 7, '抹茶ミルク'],
  [5, 6, 'ミルク金時'], [6, 7, '宇治金時'], [1, 6, 'いちご金時'], [1, 2, 'いちメロ'], [1, 3, 'すみれ'],
  [1, 4, 'いちごレモン'], [2, 3, 'メロンソーダ'], [2, 4, 'ライム'], [3, 4, 'ラムネ'], [6, 8, 'あずき白玉'], [7, 8, '抹茶白玉'],
];
let mixFound = {}, mixTipN = 0;
function mixOf(a, b) {
  if (!(a > 0 && b > 0 && a !== b)) return '';
  const m = MIX.find(r => (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a));
  return m ? m[2] : '';
}
const nMix = () => MIX.filter(r => mixFound[r[2]]).length;
function surfFlavor(x) {
  const cnt = new Array(FLV.length).fill(0);
  for (let d = -2; d <= 2; d++) {
    const xx = Math.max(trackL - 3, Math.min(trackR + 3, Math.round(x) + d));
    if (sType[xx] === GLASS) continue;
    cnt[sFl[xx] % FLV.length]++;
  }
  let bi = 0;
  for (let f = 1; f < FLV.length; f++) if (cnt[f] > cnt[bi]) bi = f;
  return bi;
}
function melody(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
  const sc = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  const notes = [];
  for (let i = 0; i < 6; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177); notes.push(sc[(h >>> 0) % sc.length]); }
  notes[5] = notes[0] + (notes[0] < 12 ? 12 : 0);
  return { notes, base: 440 * Math.pow(2, (((h >>> 0) % 5) - 2) / 12), wave: ((h >>> 3) & 1) ? 'triangle' : 'sine' };
}
function newStation(x, kind) {
  const k2 = kindAt(x, kind);
  const fl = surfFlavor(x);
  const name = makeName(k2, fl);
  return { x, tx: x, kind, k2, fl, key: k2 + fl, keyMiss: 0, name, sea: lastSea, q: [mkPax()], spawnT: 1 + Math.random() * 3, cool: 0, age: 0, miss: 0, mel: melody(name), used: 0, pop: 0, olds: [] };
}
function mkPax() {
  const r = Math.random(), ph = phase();
  let t = 'n', ride = 1 + ((Math.random() * 3) | 0);
  if (r < (wxIs('aurora') ? 0.09 : quest && !quest.ok && quest.t === 'gold' ? 0.08 : 0.025) * (livI === 6 ? 2 : 1)) t = 'gold';
  else if ((temp === 0 || wxIs('snow')) && r < 0.3) t = 'pen';
  else if (season() === 2 && temp !== 2 && r < 0.1) t = 'pen'; // 冬はペンギン客がときどき来る
  else if (ph === 3 && r < (livI === 5 ? 0.45 : 0.3)) t = 'owl';
  else {
    const q = Math.random();
    if (ph === 0 && q < 0.6) { t = 'biz'; ride = 2 + ((Math.random() * 2) | 0); }
    else if (ph === 1 && q < 0.45) { t = 'kid'; ride = 1; }
    else if (ph === 2 && q < 0.55) { t = 'stu'; ride = 1 + ((Math.random() * 2) | 0); }
  }
  return { t, c: (Math.random() * PAXC.length) | 0, ride, vis: true };
}
function detect() {
  const cand = [{ x: trackL + 2, kind: 'termL' }, { x: trackR - 2, kind: 'termR' }];
  const R = 6;
  let last = -99;
  for (let x = trackL + 9; x <= trackR - 9; x++) {
    const s = surf[x];
    let pk = true, vl = true, mx = -1e9, mn = 1e9;
    for (let d = -R; d <= R; d++) {
      const v = surf[x + d];
      if (v < s - 0.05) pk = false;
      if (v > s + 0.05) vl = false;
      if (v > mx) mx = v; if (v < mn) mn = v;
    }
    let kind = null;
    if (pk && mx - s >= 3.5) kind = 'peak';
    else if (vl && s - mn >= 3.5) kind = 'valley';
    if (kind && x - last >= 11) { cand.push({ x, kind }); last = x; }
  }
  // ウエハースの鉄橋
  let runS = -1;
  for (let x = trackL + 3; x <= trackR - 2; x++) {
    const on = sType[x] === WAFER && x < trackR - 2;
    if (on) { if (runS < 0) runS = x; continue; }
    if (runS >= 0 && x - runS >= 7) {
      const mx = (runS + x - 1) / 2;
      if (!cand.some(c => Math.abs(c.x - mx) < 7)) cand.push({ x: mx, kind: 'bridge' });
    }
    runS = -1;
  }
  for (const s of stations) s.hit = false;
  for (const c of cand) {
    const term = c.kind.startsWith('term');
    let bestS = null, bd = 7;
    for (const s of stations) {
      if (s.hit) continue;
      if (s.kind.startsWith('term') !== term) continue;
      if (term && s.kind !== c.kind) continue;
      const d = Math.abs(s.x - c.x);
      if (d < bd || term) { bd = d; bestS = s; if (term) break; }
    }
    // 近くで見失ったばかりの駅が「同じ味・同じ地形」なら、その駅が横へすべって移るだけにする
    // （開業→移転のお知らせが続いたり、駅名が変わったりしない）
    if (!bestS && !term) {
      const key = kindAt(c.x, c.kind) + surfFlavor(c.x);
      let gd = 18;
      for (const s of stations) {
        if (s.hit || s.miss < 1 || s.kind.startsWith('term') || s.key !== key) continue;
        const d = Math.abs(s.x - c.x);
        if (d < gd) { gd = d; bestS = s; }
      }
    }
    if (bestS) {
      bestS.hit = true; bestS.tx = c.x; bestS.miss = 0;
      if (!term) {
        const k2 = kindAt(c.x, c.kind);
        const fl = surfFlavor(c.x);
        const key = k2 + fl;
        if (key !== bestS.key) {
          bestS.keyMiss++;
          if (bestS.keyMiss >= 4) {
            const old = bestS.name, oldFl = bestS.fl;
            const mx = started ? mixOf(oldFl, fl) : ''; // ちがう味を重ねがけ → ミックス駅
            bestS.oldCol = signCol(bestS); // めくれる前は旧駅名の色の線
            bestS.k2 = k2; bestS.fl = fl; bestS.key = key; bestS.kind = c.kind; bestS.keyMiss = 0;
            bestS.name = '';
            bestS.name = makeName(k2, fl, bestS, mx); bestS.sea = lastSea; bestS.mix = mx;
            bestS.mel = melody(bestS.name);
            bestS.olds.unshift(old); if (bestS.olds.length > 2) bestS.olds.length = 2;
            if (started) {
              bestS.renT = time; lastRenT = time;
              // 改名の瞬間がいちばん目立つように、ほかの浮き文字はいったん消す
              floats.length = 0;
              // ガイド中は駅名標がめくれる演出とガイドの吹き出しで伝わるので、上部のお知らせは出さない
              const mixNew = mx && !mixFound[mx];
              if (mx) { mixFound[mx] = (mixFound[mx] | 0) + 1; save(); qProg('mix', 1, bestS); }
              if (mixNew) {
                toast(`🍹 <b>ミックス駅</b> 発見！ ${FLV[oldFl].full}＋${FLV[fl].full}＝<b>${mx}</b><br><small>${bestS.name}駅 誕生（ミックス ${nMix()}/${MIX.length}・📮スタンプ帳に記録）</small>`, true);
                fireworks(1, bestS.x); // 花火は改名の見せ場（2秒）が終わるまで待ってから上がる
              } else if (tutDone) toast(`📛 ${old}駅 → <b>${bestS.name}駅</b> に改名`);
              // まだミックスを見つけていない人に、3回目の味の改名で一度だけ「ひみつ」をささやく
              if (tutDone && fl > 0 && !mx && oldFl === 0 && !nMix() && ++mixTipN === 3) laterToast('🍹 ひみつ：味の駅に<b>ちがう味</b>を重ねがけすると…？');
              sfxRename(bestS);
              // 車内案内も新しい名前に（停車中の駅／次の駅が改名したとき）
              if (train.at === bestS) led(`ただいま ${bestS.name} に改名しました`);
              else if (train.nextName === old) { train.nextName = bestS.name; led(`次は ${bestS.name} です（${old} から改名）`); }
              if (fl > 0) {
                flavorFx(bestS);
                // スマホは「ブルッ」と小さくふるえて、改名の瞬間を手でも感じられる（音を消しているときはふるえない）
                try { if (!muted && navigator.vibrate) navigator.vibrate([16, 50, 28]); } catch (e) { /* 未対応の端末は何もしない */ }
              }
            }
          }
        } else bestS.keyMiss = 0;
      }
    } else {
      const s = newStation(c.x, c.kind);
      s.hit = true;
      stations.push(s);
      if (started && !term) {
        opened++; day.open++;
        const back = graves.some(g => g.n === s.name);
        const mapTip = opened === 3 && tutDone; // ガイド中はガイドの最後で案内する
        if (mapTip) revealUI(true);
        toast((back ? `🔁 <b>${s.name}駅</b> 復活開業！` : `🚉 <b>${s.name}駅</b> 開業！`) + (mapTip ? '<br><small>🗺 ボタンで路線図が見られます</small>' : s.sea >= 0 ? `<br><small>${SEA[s.sea].ic}${SEA[s.sea].n}だけの季節限定の駅名！スタンプをねらおう</small>` : ''));
        if (s.sea >= 0) floatText(c.x, surfAt(c.x) - 26, `${SEA[s.sea].ic}季節限定`, '#ffb0d0');
        if (back) floatText(c.x, surfAt(c.x) - 20, '復活！', '#9fffb0');
        sfxOpen(); floatText(c.x, surfAt(c.x) - 14, '祝 開業', '#ffd76a');
        confetti(c.x, surfAt(c.x) - 12);
        if (s.fl > 0) flavorFx(s);
      }
    }
  }
  for (let k = stations.length - 1; k >= 0; k--) {
    const s = stations[k];
    if (s.hit) continue;
    s.miss++;
    if (s.miss >= 6) {
      stations.splice(k, 1);
      // 近くに少し前にできた駅があれば「廃止」ではなく「移転」：待っていた客も歩いて引っこす
      let mv = null, md = 20;
      if (!s.kind.startsWith('term')) for (const t of stations) {
        if (t.kind.startsWith('term') || t.age > 5) continue;
        const d = Math.abs(t.x - s.x);
        if (d < md) { md = d; mv = t; }
      }
      if (mv && started) {
        relocate(s, mv);
        continue;
      }
      if (started && s.age > 3) {
        const melted = temp === 2 || (temp === 1 && meltGrace <= 0);
        bury(s, melted ? 0 : 1); day.close++;
        // はじめの1分のガイド中は、文字は出さない（駅名標が消える＋音だけ。吹き出しのじゃまをしない）
        if (tutDone) toast((melted ? '💧' : '⛰') + ` ${s.name}駅 廃止` + (melted ? '（とけました）' : '（地形が変わりました）') + (s.q.length ? `<br><small>待っていた${s.q.length}人は歩いて帰りました</small>` : ''));
        for (let j = 0; j < s.q.length; j++) {
          const xx = s.x + 1.6 + j * 1.3;
          hops.push({ x0: xx, y0: surfAt(xx), x1: xx + 6 + j, y1: surfAt(xx) - 2, t: -j * 0.05, dur: 0.6, life: 1.2, p: s.q[j], kind: 'off', dx: 1 });
        }
        sfxClose();
      }
    }
  }
}
// 駅の移転：地形が少し動いて駅が建てかわったとき。客・利用者数・旧駅名を新しい駅へ引きつぐ
function relocate(s, t) {
  const dir = t.x > s.x ? 1 : -1;
  const room = Math.max(0, 7 - t.q.length);
  for (let j = 0; j < s.q.length; j++) {
    const xx = s.x + 1.6 + j * 1.3, p = s.q[j];
    if (j < room) { // 新しい駅まで ぴょーんと移動（着くまで列には描かない）
      const tx = t.x + 1.6 + (t.q.length + j) * 1.3;
      p.mvT = time + 0.8 + j * 0.08;
      hops.push({ x0: xx, y0: surfAt(xx), x1: tx, y1: surfAt(tx), t: -j * 0.08, dur: 0.8, life: 0.8, p, kind: 'mv', dx: dir });
    } else hops.push({ x0: xx, y0: surfAt(xx), x1: xx + 6 * dir, y1: surfAt(xx) - 2, t: -j * 0.05, dur: 0.6, life: 1.2, p, kind: 'off', dx: dir });
  }
  t.q.push(...s.q.slice(0, room));
  t.used += s.used;
  // 同じ味・同じ地形のまま少し動いただけなら、駅名もそのまま引きつぐ（名前がころころ変わらない）
  const same = s.key === t.key && s.name && !stations.some(o => o !== t && o.name === s.name);
  if (same) {
    const tmp = t.name;
    t.name = s.name; t.mel = s.mel; t.sea = s.sea; t.mix = s.mix; t.olds = s.olds.slice();
    if (train.nextName === tmp) train.nextName = t.name;
    if (day.open > 0) day.open--;
  } else if (s.name !== t.name && !t.olds.includes(s.name)) { t.olds.unshift(s.name); if (t.olds.length > 2) t.olds.length = 2; }
  if (train.at === s) train.at = t;
  if (train.last === s) train.last = t;
  if (s.age > 3) {
    if (tutDone) toast(same ? `🚚 <b>${t.name}駅</b> が少しお引っこし` + (s.q.length ? `<br><small>待っていた${s.q.length}人もいっしょに</small>` : '')
      : `🚚 ${s.name}駅は <b>${t.name}駅</b> に移転` + (s.q.length ? `<br><small>待っていた${s.q.length}人もお引っこし</small>` : ''));
    if (tutDone) floatText(t.x, surfAt(t.x) - 20, 'お引っこし', '#bfe6ff'); // ガイド中は吹き出しだけに
    tone(660, 0.12, { type: 'triangle', vol: 0.06 }); tone(880, 0.16, { type: 'triangle', vol: 0.06, when: 0.1 });
  }
}
function updStations(dt) {
  for (const s of stations) {
    s.x += (s.tx - s.x) * Math.min(1, dt * 3);
    s.age += dt; s.cool -= dt;
    s.spawnT -= dt;
    s.pop += ((train.at === s ? 1 : 0) - s.pop) * Math.min(1, dt * 9);
    if (s.spawnT <= 0) {
      let pi = (temp === 2 || wxIs('heat')) ? s.q.findIndex(p => p.t === 'pen') : -1, why = 'あつい…';
      if (pi < 0 && phase() !== 3) { pi = s.q.findIndex(p => p.t === 'owl'); why = 'ねむい…'; }
      if (pi >= 0) { // 猛暑でペンギンは帰る／朝になるとフクロウは帰る
        const p = s.q.splice(pi, 1)[0];
        const xx = s.x + 1.6 + pi * 1.3;
        hops.push({ x0: xx, y0: surfAt(xx), x1: xx + 4, y1: surfAt(xx) - 1, t: 0, dur: 0.5, life: 1.4, p, kind: 'off', dx: 1 });
        if (started) floatText(xx, surfAt(xx) - 8, why, why === 'ねむい…' ? '#d8d0ff' : '#ffdede');
      }
      if (s.q.length < 7) {
        const p = mkPax();
        s.q.push(p);
        if (p.t === 'gold' && started) { toast(`✨ <b>${s.name}駅</b>に金のお客さま（10人分）！`); sfxGold(); }
      }
      let base = s.k2 === 'peak' ? 2 : s.k2 === 'lake' ? 2.5 : s.k2 === 'bridge' ? 1.8 : s.kind.startsWith('term') ? 3.5 : 3;
      if (s.fl >= 9 && s.fl <= 11) base *= 0.55; // フルーツの駅は人気
      // 自分の操作で客が変わるように：まっしろな駅は客がゆっくり、シロップで味をつけた駅は客がよく来る
      if (!s.kind.startsWith('term')) base *= s.fl === 0 ? 1.8 : 0.8;
      base *= PH[phase()].spawn;
      base *= seaBoost(s);
      const lb = livBoost(s);
      if (lb < 1) {
        base *= lb;
        // 塗装の特典で来たお客さん：ときどきハートを出して知らせる
        if (started && s.q.length < 7 && Math.random() < 0.3) floatText(s.x + 2, surfAt(s.x) - 6, '♥', LV().s1);
      }
      s.spawnT = base + Math.random() * base;
    }
  }
}

// ===== 電車 =====
function updTrain(dt) {
  hornCool -= dt; signCool -= dt;
  if (train.wave > 0) train.wave -= dt;
  if (decoFx > 0) decoFx -= dt;
  const want = wantCars();
  if (want > train.n) {
    train.n = want;
    while (train.seats.length < train.n * SEAT) train.seats.push(null);
    if (started) toast(`🚃 増結！ ${train.n}両編成になった（定員${train.n * SEAT}人）`);
  }
  if (train.stop > 0) {
    train.stop -= dt;
    if (train.stop <= 0) { train.last = train.at; train.at = null; sfxDepart(); announceNext(); }
    return;
  }
  const d = train.dir, h = train.head;
  const slope = (surfAt(h + d * 1.5) - surfAt(h - d * 1.5)) / 3; // +は下り
  let target = 9 + Math.max(-1.5, Math.min(1.5, slope)) * (livI === 3 && slope < 0 ? 2.5 : 7); // レモン号は上りでも速い
  if (target < 2.5) target = 2.5;
  if (wxIs('wind')) target *= 1 - 0.5 * wxFade(); // 台風は徐行
  train.v += (target - train.v) * Math.min(1, dt * 2);
  // 急な坂のひとこと（乗客の声）
  train.say = (train.say || 0) - dt;
  if (started && train.say <= 0 && Math.abs(slope) > 0.55 && train.seats.some(p => p)) {
    train.say = 7 + Math.random() * 5;
    const up = slope < 0;
    const t = pick(up ? ['よいしょ…', 'がんばれ〜', 'えっさ、ほいさ', 'のぼるぞ〜'] : ['ひゃ〜！', 'わ〜い！', 'はやいはやい！', 'すべる〜！']);
    floatText(h, surfAt(h) - 10, t, up ? '#ffe9a8' : '#a8f0ff');
  }
  const stp = train.v * dt;
  train.head += d * stp;
  train.dist += stp;
  if (train.dist > 3.2) { // レールのつなぎ目。高架橋の上は木の橋の「ゴトン」
    train.dist = 0;
    const hi = Math.max(trackL, Math.min(trackR, Math.round(train.head)));
    if (raw[hi] - rail[hi] >= 1.5) sfxBridge(); else sfxClack();
  }
  // 駅
  for (const s of stations) {
    if (s.cool > 0) continue;
    if (Math.abs(s.x - train.head) < 0.8) { arrive(s); return; }
  }
  if ((d > 0 && train.head >= trackR - 0.5) || (d < 0 && train.head <= trackL + 0.5)) {
    const tail = carX(train.n - 1);
    train.head = Math.max(trackL + 0.5, Math.min(trackR - 0.5, tail));
    train.dir = -d;
    for (const s of stations) if (Math.abs(s.x - train.head) < 2) s.cool = Math.max(s.cool, 1.5);
    if (started) sfxHorn();
    announceNext();
  }
}
function announceNext() {
  let bestS = null, bd = 1e9;
  for (const s of stations) {
    const d = (s.x - train.head) * train.dir;
    if (d > 0.9 && d < bd) { bd = d; bestS = s; }
  }
  if (bestS && bestS.name !== train.nextName) {
    train.nextName = bestS.name;
    // 停車した駅と同じ名前は案内しない／名前は1回だけ言う
    const cur = train.at || train.last;
    const curN = cur && stations.indexOf(cur) >= 0 ? cur.name : '';
    if (started && bestS.name !== curN) led(`次は ${bestS.name} です`);
  }
}
function starOf(n) { return n >= 60 ? 3 : n >= 30 ? 2 : n >= 12 ? 1 : 0; }
function seatPos(idx) {
  const car = (idx / SEAT) | 0, w = idx % SEAT;
  const cx = carX(car);
  const x = cx + (-1.8 + w * 1.7);
  return { x, y: surfAt(cx) - 3.6 };
}
function arrive(s) {
  train.stop = 1.7; train.v = 0; s.cool = 6; train.at = s;
  train.nextName = '';
  if (!started) return;
  // 降車
  let off = 0;
  for (let i = 0; i < train.seats.length; i++) {
    const p = train.seats[i];
    if (!p) continue;
    p.ride--;
    if (p.ride > 0) continue;
    train.seats[i] = null; off++;
    const sp = seatPos(i);
    const side = (off % 2 ? -1 : 1);
    const tx = s.x + side * (2 + Math.random() * 3);
    hops.push({ x0: sp.x, y0: sp.y, x1: tx, y1: surfAt(tx), t: -off * 0.07, dur: 0.45, life: 1.3, p, kind: 'off', dx: side });
  }
  // 乗車
  let on = 0, val = 0, gold = false, pen = 0;
  const delay0 = off ? 0.3 : 0;
  while (s.q.length) {
    const seat = train.seats.indexOf(null);
    if (seat < 0) break;
    const p = s.q.shift();
    const xx = s.x + 1.6;
    p.vis = false;
    train.seats[seat] = p;
    const sp = seatPos(seat);
    hops.push({ x0: xx, y0: surfAt(xx), x1: sp.x, y1: sp.y, t: -(delay0 + on * 0.12), dur: 0.42, life: 0.42, p, kind: 'on' });
    on++; val += PAXV[p.t]; if (p.t === 'gold') gold = true; if (p.t === 'pen') pen++;
  }
  const left = s.q.length;
  if (val) qProg('ride', val, s);
  if (gold) qProg('gold', 1, s);
  if (pen) qProg('pen', pen, s);
  if (phase() === 3) qProg('nstop', 1, s);
  if (on && train.seats.indexOf(null) < 0) qProg('full', 1, s);
  const before = starOf(s.used);
  s.used += on;
  const st = starOf(s.used);
  if (st > before) {
    if (tutDone) toast(`🏆 <b>${s.name}駅</b> 利用者${s.used}人突破！ ${'★'.repeat(st)}`);
    floatText(s.x, surfAt(s.x) - 24, '★'.repeat(st), '#ffd23a', s);
    fireworks(st, s.x);
  }
  train.stop = Math.min(3.4, 1.2 + delay0 + on * 0.12 + 0.5);
  sfxBrake();
  sfxChime();
  playMelody(s.mel, 0.55);
  let msg = `${s.name}駅　`;
  if (!on && !off) msg += '乗り降りなし';
  else msg += (on ? `乗車${on}` : '') + (on && off ? '・' : '') + (off ? `降車${off}` : '');
  if (left && train.seats.indexOf(null) < 0) {
    msg += `　満員 ${left}人積み残し`;
    if (!fullTip) { fullTip = true; laterToast(`🈵 満員で <b>${left}人</b> が乗れなかった（積み残し）<br><small>のべ乗客がふえると車両が増結されるよ</small>`); }
  }
  led(msg);
  // 浮き文字は大きくなる駅名標の上に出す（駅名標と重ならないように）
  let fy = surfAt(s.x) - 12;
  if (s._pb !== undefined && sc > 0) fy = Math.min(fy, (s._pb - ((s._fs || 12) * 1.62 + 14) * 1.45 - oy) / sc - 2);
  fy = Math.max(viewTop + 10, fy);
  if (off && !val) floatText(s.x, fy, `おりた ${off}`, '#bfe6ff', s); // 乗り降りが両方あるときは1行にまとめる（文字が重ならない）
  if (on) { day.ride += val; day.by[s.name] = (day.by[s.name] || 0) + on; if (left && train.seats.indexOf(null) < 0) day.left += left; }
  if (val) {
    const before0 = total;
    total += val;
    checkMilestone(before0);
    if (before0 < 4 && total >= 4 && !hornTip) { hornTip = 1; save(); laterToast('📣 電車をタップすると<b>汽笛</b>が鳴るよ'); }
    else if (hornTip === 1 && total >= 14 && tutDone) { hornTip = 2; save(); laterToast('🎵 駅名標をタップすると<b>発車メロディ</b>。番号の札は駅名が見えるよ'); }
    floatText(s.x, fy, (off ? `おりた${off}　` : '') + (gold ? `✨+${val}人` : `+${val}人`), gold ? '#ffd23a' : '#fff', s);
    if (gold) sfxGold();
    checkUnlock();
    save();
  }
  pressStamp(s, fy);
}
function updHops(dt) {
  for (let k = hops.length - 1; k >= 0; k--) {
    const h = hops[k];
    h.t += dt;
    if (h.kind === 'on' && h.t >= h.dur) { h.p.vis = true; hops.splice(k, 1); if (started) sfxPop(); continue; }
    if (h.t >= h.life) hops.splice(k, 1);
  }
}
// かき氷づくり（けずる・かける・食べる）を見に「見物客」が来て、のべ乗客が少しずつ増える（序盤の待ち時間を減らす）
let workAcc = 0, workTip = 0;
function work(n) {
  if (!started || total >= 100) return;
  workAcc += n;
  if (workAcc < 900) return;
  workAcc = 0;
  const before = total;
  total += 1;
  checkMilestone(before);
  floatText(Math.max(10, Math.min(W - 10, ptr.gx)), Math.max(viewTop + 8, ptr.gy - 12), '👀 見物客 +1人', '#ffe08a');
  sfxPop();
  if (!workTip && !guiding()) { workTip = 1; toast('👀 かき氷づくりを見に<b>見物客</b>が来た！<br><small>けずる・かける・食べるでも のべ乗客が増える</small>'); }
  checkUnlock();
  save();
}
function checkUnlock() {
  checkBowl();
  let cnt = 0;
  for (const t of TOOLS) if (total >= t.need) cnt++;
  if (cnt > seenUnlock) {
    for (const t of TOOLS) {
      if (total >= t.need && t.need > 0 && TOOLS.indexOf(t) >= seenUnlock) {
        const um = `🎉 新しい${TOPPING[t.id] ? 'トッピング' : t.id === 'spoon' ? '道具' : '味'}「<b>${t.label}</b>」が使えるようになった！`;
        // ガイド中（吹き出しが出ている間）は上部に出さず、ガイドのあとに順番に出す（画面の上半分が混まないように）
        if (guiding()) laterToast(um); else toast(um, true);
      }
    }
    const newest = TOOLS[Math.min(TOOLS.length - 1, cnt - 1)];
    seenUnlock = cnt;
    sfxUnlock();
    if (!guiding()) fireworks(2); // ガイド中は音だけ（空に花火を出すと吹き出しのまわりが混む）
    buildBar();
    save();
    // 新しく使えるようになった道具が見えるようにスクロールして光らせる
    const btn = barEl.children[TOOLS.indexOf(newest)];
    // ガイド2/3（シロップを選ぶ場面）では、いちごボタンが見えなくならないようスクロールしない
    // さらに光らせもしない：光るのは「いちご」だけにして、押すボタンを1つにしぼる（2つ光ると迷う）
    // ガイド中はずっと：新しい道具は光らせず、バーも動かさない（ガイドのあとに順番にお知らせ）
    if (btn && guiding()) { /* 光らせない */ }
    else if (btn) {
      btn.classList.add('glow');
      barShow(btn);
      setTimeout(() => btn.classList.remove('glow'), 4000);
    }
  }
}

// ===== お題・お題バッジ・電車のかざり・塗装 ===== は quest.js

// ===== 浮き文字・トースト・LED =====
// st を渡すと、その駅の駅名標にかからない位置に出す（停車中の大きな駅名標はいつもよける）
// 改名した直後の2秒は「改名の見せ場」：浮き文字・花火・紙ふぶきを出さない。ガイド中は浮き文字を1つまで
let lastRenT = -99;
const renQuiet = () => time - lastRenT < 2;
function floatText(x, y, text, color, st) {
  if (renQuiet()) return;
  if (guiding() && floats.length >= 1) return;
  floats.push({ x, y, text, color: color || '#fff', life: 1.6, st: st || null });
}
let popSignR = null, signRs = [];
function updFloats(dt) {
  for (let k = floats.length - 1; k >= 0; k--) { const f = floats[k]; f.life -= dt; f.y -= dt * 5; if (f.life <= 0) floats.splice(k, 1); }
}
const toastsEl = $('toasts');
// はじめの1分のガイド中は、画面に同時に出るものを「吹き出し＋1つ」までにする：
// 自分でボタンを押したときの返事（force）と道具の解放だけ出し、ほかの上部お知らせ・車内案内（LED）は出さない
const guiding = () => started && !tutDone;
function toast(html, force) {
  if (guiding() && !force) return;
  const d = document.createElement('div');
  d.className = 'toast'; d.innerHTML = html;
  toastsEl.appendChild(d);
  lastToastT = time;
  // 同じお知らせは重ねない／画面をふさがないよう最大2件まで
  for (const c of Array.from(toastsEl.children)) if (c !== d && c.innerHTML === d.innerHTML) toastsEl.removeChild(c);
  // ガイド中は吹き出しと合わせて2つまでにするため、上部のお知らせは1件だけ（新しいほうを残す）
  // ガイドのあとも、はじめの10分は1件ずつ（情報が一度にどっと出ないように）
  const maxT = guiding() || time < 600 ? 1 : 2;
  while (toastsEl.children.length > maxT) toastsEl.removeChild(toastsEl.firstChild);
  setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 2800);
}
const ledEl = $('led');
let ledTimer = null;
function led(text, force) {
  if (guiding() && !force) { clearTimeout(ledTimer); ledEl.classList.remove('on'); return; }
  // 長い文は途中で切らずに横へ流す
  ledEl.classList.remove('mq');
  ledEl.innerHTML = '';
  const sp = document.createElement('span'); sp.textContent = text; ledEl.appendChild(sp);
  ledEl.classList.add('on');
  let keep = 3200;
  const over = sp.offsetWidth - (ledEl.clientWidth - 24);
  if (over > 2) {
    const t = Math.max(1.2, over / 70);
    ledEl.style.setProperty('--d', `${-Math.ceil(over)}px`);
    ledEl.style.setProperty('--t', `${t.toFixed(2)}s`);
    void ledEl.offsetWidth; ledEl.classList.add('mq');
    keep = Math.max(keep, 800 + t * 1000 + 1400);
  }
  clearTimeout(ledTimer);
  ledTimer = setTimeout(() => ledEl.classList.remove('on'), keep);
}

// ===== 音 =====
// 音を鳴らすだけの関数（tone・noise・sfx○○・muted など）は sound.js に分けた（main.js より先に読みこむ）。
// ここには main.js の定数を使う効果音だけを置く。
function sfxDropStart(t) { tone(t === WAFER ? 500 : 900, 0.12, { to: t === WAFER ? 300 : 500, vol: 0.05, type: 'triangle' }); }
// ===== 時間帯がかわったとき =====（本日の運行報告 dayReport は report.js）
function onPhase(p) {
  if (p === 0) { dayN++; dayReport(); }
  const P = PH[p];
  if (p === 0) {
    // 季節がかわった
    const Z = SEA[season()];
    toast(`${Z.ic} <b>${dayN}日目・${Z.n}</b>になりました<br><small>${Z.msg}</small>`);
    setTimeout(() => led(Z.led), 4000);
    seaFx = 4;
    [0, 5, 9, 12].forEach((n, i) => tone([784, 659, 523, 698][season()] * Math.pow(2, n / 12), 0.4, { type: 'sine', vol: 0.07, when: 0.9 + i * 0.16 }));
    // 季節のお題に入れかえ（たっせい前のお題で、連続がとぎれない）
    if (quest && !quest.ok && tutDone) setTimeout(() => { if (quest && !quest.ok) { seaQuest = 1; newQuest(); } }, 2500);
  } else toast(`${P.ic} <b>${P.n}</b>になりました<br><small>${P.msg}</small>`);
  led(['おはようございます　朝の運行をはじめます', 'お昼の運行です　氷のとけにご注意ください', '夕方の運行です　まもなく日が沈みます', '夜の運行です　夜景をお楽しみください'][p]);
  sfxPhase(p);
  setTimeout(() => maybeWx(p), 3500);
}

// ===== 天気 ===== は weather.js（夕立・雪・猛暑日・台風・オーロラ・にじ）
function updAudio() {
  if (!AC || !shaveGain) return;
  const t = AC.currentTime;
  const g = (ptr.down && tool === 'ice') ? 0.05 + shaveInt * 0.3 : 0;
  shaveGain.gain.setTargetAtTime(g, t, 0.03);
  shaveFilt.frequency.setTargetAtTime(2200 + shaveInt * 3500 + Math.sin(time * 40) * 400, t, 0.02);
  if (railGain) {
    const v = started && train.stop <= 0 ? Math.min(1, train.v / 12) : 0;
    const bump = 0.75 + 0.25 * Math.sin(time * (6 + train.v));
    railGain.gain.setTargetAtTime(v * 0.22 * bump * (mapOpen ? 0.5 : 1), t, 0.12);
    railFilt.frequency.setTargetAtTime(110 + v * 120, t, 0.2);
  }
}
// 汽笛（終点で折り返すとき）
function sfxHorn() {
  [523, 659].forEach(f => {
    tone(f, 0.55, { type: 'sawtooth', vol: 0.025, att: 0.04 });
    tone(f * 0.5, 0.55, { type: 'triangle', vol: 0.05, att: 0.04 });
  });
  // 名誉駅長の電車は、汽笛のあとに小さなファンファーレ
  if (decoLv() >= DECO.length) [784, 988, 1175].forEach((f, i) => tone(f, 0.18, { type: 'triangle', vol: 0.05, when: 0.5 + i * 0.1 }));
}
// 花火：ヒュ〜 → ドン → パチパチ
function sfxLaunch() { tone(320 + Math.random() * 80, 0.9, { to: 1100 + Math.random() * 300, vol: 0.025, att: 0.1 }); }
function sfxBoom(big) {
  noise(big ? 0.9 : 0.6, { freq: 220, vol: big ? 0.45 : 0.3 });
  tone(90, 0.5, { to: 38, vol: big ? 0.3 : 0.2 });
  for (let k = 0; k < 7; k++) noise(0.03, { ft: 'highpass', freq: 3500, vol: 0.05 + Math.random() * 0.04, when: 0.35 + k * 0.07 + Math.random() * 0.05 });
}

// ===== 電車をタップ：汽笛＋乗客が手をふる =====
const HORN_SAY = ['ポッポー！', 'プァーン！', 'おーい！', 'やっほー！', 'つめたーい！', 'いい景色〜', 'しゅっぱーつ！', 'ファーン♪'];
function hitTrain(gx, gy) {
  if (!carP.length) return false;
  for (let i = 0; i < train.n; i++) {
    const x = carX(i), y = surfAt(x);
    if (Math.abs(gx - x) < 4 && gy > y - 9 && gy < y + 2.5) return true;
  }
  return false;
}
function tapTrain() {
  if (hornCool > 0) return;
  hornCool = 0.35;
  hornN++;
  qProg('horn', 1);
  train.wave = 1.4;
  sfxHorn();
  const x = train.head, y = surfAt(x);
  const riders = train.seats.filter(p => p).length;
  floatText(x, y - 12, riders ? pick(HORN_SAY) : 'プァーン（だれも乗ってない）', '#fff6c0');
  for (let k = 0; k < 6; k++) tfx.push({ x: x - train.dir * 0.5, y: y - 7, vx: (Math.random() - 0.5) * 6 - train.dir * 4, vy: -6 - Math.random() * 6, life: 0.9 + Math.random() * 0.5, k: 3 });
  if (hornN === 10) { toast('📣 汽笛 10回！ 運転士さんもノリノリ', true); led('汽笛のならしすぎに ご注意ください', true); }
  else if (hornN === 30) { toast('📣 汽笛 30回！ 山びこが返ってきた', true);setTimeout(() => sfxHorn(), 600); }
}

// ===== 駅名標をタップ：発車メロディ＋駅のようす（番号の札は3秒だけ大きな駅名標に） =====
const SIGN_SAY = ['いい駅でしょ', 'ようこそ！', '名物は氷です', '足もとすべります', 'つめたい駅です', '駅長おすすめ'];
let signCool = 0;
function hitSign(x, y) {
  const inR = r => r && x >= r.l && x <= r.r && y >= r.t && y <= r.b;
  const popS = stations.find(s => s.pop > 0.05);
  if (popS && inR(popSignR)) return popS;
  for (const s of stations) if (s._sr && signRs.includes(s._sr) && inR(s._sr)) return s;
  return null;
}
function tapSign(s) {
  if (signCool > 0) return;
  signCool = 0.3;
  s.tapT = time;
  playMelody(s.mel, 0);
  const y = surfAt(s.x) - 16;
  let t = `🎵 利用${s.used}人・待ち${s.q.length}人`;
  if (s.olds && s.olds[0] && Math.random() < 0.5) t = `🎵 むかしは「${s.olds[0]}」`;
  else if (!s.used && Math.random() < 0.5) t = '🎵 ' + pick(SIGN_SAY);
  floatText(s.x, y, t, '#fff6c0', s);
  // 待っている客がふり向いて跳ねる
  s.cheerT = time;
}

// ===== 入力 =====
const ptr ={ down: false, x: 0, y: 0, gx: W / 2, gy: 40, speed: 0, lt: 0, inside: false, id: null };
function setP(e, first) {
  const r = cv.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const now = performance.now();
  if (!first) {
    const dt = Math.max(4, now - ptr.lt);
    const inst = Math.hypot(x - ptr.x, y - ptr.y) / dt * 1000;
    ptr.speed = ptr.speed * 0.5 + inst * 0.5;
  }
  ptr.x = x; ptr.y = y; ptr.lt = now;
  ptr.gx = (x - ox) / sc; ptr.gy = (y - oy) / sc;
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  initAudio();
  ptr.down = true; ptr.id = e.pointerId; ptr.inside = true;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
  setP(e, true);
  if (started && hitTrain(ptr.gx, ptr.gy)) { ptr.down = false; ptr.id = null; tapTrain(); return; }
  if (started && typeof tapFurin === 'function' && tapFurin(ptr.x, ptr.y)) { ptr.down = false; ptr.id = null; return; }
  if (started && tapDeco(ptr.x, ptr.y)) { ptr.down = false; ptr.id = null; return; }
  if (started && tutDone && !TOPPING[tool]) { const hs = hitSign(ptr.x, ptr.y); if (hs) { ptr.down = false; ptr.id = null; tapSign(hs); return; } }
  dropCool = 0;
  if (TOPPING[tool]) { spawnDrop(); dropCool = tool === 'wafer' ? 0.6 : 0.32; }
});
cv.addEventListener('pointermove', e => {
  if (ptr.down && e.pointerId !== ptr.id) return;
  setP(e, false); ptr.inside = true;
  // PCの飾り（びん・旗・氷）にマウスがのったら指のカーソル（さわれると分かるように）
  if (e.pointerType === 'mouse' && !ptr.down) {
    const on = started && decoOn && !!decoHit && decoHit.some(b => ptr.x >= b.l && ptr.x <= b.r && ptr.y >= b.t && ptr.y <= b.b);
    const c = on ? 'pointer' : '';
    if (cv.style.cursor !== c) cv.style.cursor = c;
  }
});
function up(e) {
  if (ptr.id !== null && e.pointerId !== ptr.id) return;
  ptr.down = false; ptr.id = null;
  if (e.pointerType !== 'mouse') ptr.inside = false;
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
// 紹介カードからそのまま削りはじめた指も追いかける
window.addEventListener('pointermove', e => { if (ptr.down && e.pointerId === ptr.id && e.target !== cv) setP(e, false); });
window.addEventListener('pointerup', e => { if (e.target !== cv) up(e); });
window.addEventListener('pointercancel', e => { if (e.target !== cv) up(e); });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') ptr.inside = false; });

let pourY = -1; // シロップのすじが山にとどく高さ（マス）。-1 はすじなし
function emit(dt) {
  dropCool -= dt;
  if (!ptr.down) { shaveInt *= 0.8; pourY = -1; return; }
  if (TOPPING[tool]) {
    if (dropCool <= 0) { spawnDrop(); dropCool = tool === 'wafer' ? 0.6 : 0.32; }
    return;
  }
  if (tool === 'ice') {
    const inten = Math.min(1, ptr.speed / 800);
    shaveInt = inten;
    emitAcc += (1 + inten * 10) * dt * 60;
    while (emitAcc >= 1) {
      emitAcc--;
      if (put(Math.round(mX + (Math.random() - 0.5) * 9), 10 + Math.max(0, Math.floor(-oy / sc)) + ((Math.random() * 3) | 0), ICE, 0)) { tutCnt.ice++; work(1); }
    }
    handleAng += dt * (2 + inten * 22);
  } else if (tool === 'spoon') {
    spoonCool -= dt;
    if (spoonCool <= 0) { spoonCool = 0.16; scoop(Math.round(ptr.gx), Math.round(ptr.gy - 6)); }
  } else if (tool === 6) {
    emitAcc += dt * 16;
    while (emitAcc >= 1) { emitAcc--; put(Math.round(ptr.gx + (Math.random() - 0.5) * 3), Math.round(ptr.gy - 7), BEAN, 6); }
  } else {
    emitAcc += dt * 80;
    let pr = -1, any = false;
    while (emitAcc >= 1) {
      emitAcc--;
      const x = Math.round(ptr.gx + (Math.random() - 0.5) * 2.5);
      let y = Math.round(ptr.gy - 7);
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      // 指が空の高いところにあるときは、シロップは細い「すじ」になって山まで流れ、山の少し上から落ちる
      // （空にばらばらの赤い点がちらばって見えないように）。落ちている途中のシロップは数えない
      let g = y;
      while (g < H - 1 && (T[g * W + x] === EMPTY || T[g * W + x] === SYRUP)) g++;
      any = true;
      if (g - y > 9) { y = g - 3 - ((Math.random() * 2) | 0); pr = Math.max(pr, g); }
      // 指が山の「中」にあるときは、その上の山の表面にかける（シロップは上からしみこむ）。
      // 山の胴体をなぞっても頂上の駅が改名し、氷の奥にだけ赤いすじができることがない
      // 表面のマスから必ずしみこませる（表面が白いまま奥だけ赤くなり、駅が改名しないことがないように）
      if (T[y * W + x] === ICE) { let k = 0; while (y > 0 && T[(y - 1) * W + x] === ICE && k++ < 80) y--; }
      const i = y * W + x;
      if (T[i] === EMPTY) put(x, y, SYRUP, tool);
      else if (T[i] === ICE) soak(x, y, tool);
      tutCnt.syr++; work(3);
    }
    if (any) pourY = pr;
  }
}

// スプーンでひとくち食べる（器と鉄橋は食べない）
function scoop(cx, cy) {
  const R = 3.6;
  let n = 0, fl = -1, top = 0;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    if (dx * dx + dy * dy > R * R) continue;
    const x = cx + dx, y = cy + dy;
    if (x < 1 || x >= W - 1 || y < 1 || y >= H - 1) continue;
    const i = y * W + x, t = T[i];
    if (t === EMPTY || t === GLASS || t === WAFER) continue;
    if (t === MOCHI || t === FRUIT) top = t;
    if (fl < 0 && (t === ICE || t === SYRUP)) fl = F[i];
    T[i] = EMPTY; F[i] = 0; M[i] = stamp; n++;
  }
  if (!n) return;
  eaten += n; work(n * 2); qProg('eat', n);
  sfxEat(n);
  if (Math.random() < 0.35 || top) {
    const msg = top === MOCHI ? 'もちもち♪' : top === FRUIT ? 'あまずっぱい！' : (fl > 0 && Math.random() < 0.5) ? FLV[fl].n + '味！' : pick(YUM);
    floatText(cx, cy - 6, msg, fl > 0 ? rgb(FLV[fl].c) : '#fff');
  }
  const lv = Math.floor(eaten / 800);
  if (lv > 0 && Math.floor((eaten - n) / 800) < lv) {
    toast(`🥄 ${lv * 800}つぶ 食べた！${lv >= 3 ? '<br><small>頭がキーンとしてきた…</small>' : ''}`);
  }
}
function sfxEat(n) {
  tone(300 + Math.random() * 80, 0.06, { to: 180, vol: 0.12 });
  if (n > 12) tone(900 + Math.random() * 300, 0.05, { to: 600, vol: 0.04, when: 0.04 });
}

// ===== UI =====
// 道具バー（buildBar・layoutBar・barShow など）と器えらび（openBowls・resetBowl・checkBowl）は ui.js
const TEMPS = [['❄️', '冷凍モード：とけない<br><small>ペンギン客（3人分）が来るかも</small>'], ['☀️', '夏：ゆっくりとける'], ['🔥', '猛暑：どんどんとける']];
$('bTemp').addEventListener('click', () => {
  initAudio();
  temp = (temp + 1) % 3;
  $('bTemp').firstChild.textContent = TEMPS[temp][0];
  toast(TEMPS[temp][0] + ' ' + TEMPS[temp][1], true);
  sfxClick();
});
$('bSnd').addEventListener('click', () => {
  initAudio();
  muted = !muted;
  $('bSnd').firstChild.textContent = muted ? '🔇' : '🔊';
  if (master) master.gain.value = muted ? 0 : 0.6;
});
// 紹介カード：画面のどこをタップしても開通。カードの外をタップしたら、その場所から削りはじめる
function startNow() {
  if (started) return;
  initAudio();
  started = true;
  $('intro').style.display = 'none';
  led('かき氷登山鉄道　まもなく開通です');
  sfxOpen();
  tutShow();
}
$('intro').addEventListener('pointerdown', e => {
  if (started) return;
  e.preventDefault();
  startNow();
  const onCard = e.target.closest && e.target.closest('.card');
  const r = cv.getBoundingClientRect();
  if (!onCard && e.clientY > r.top && e.clientY < r.bottom) {
    ptr.down = true; ptr.id = e.pointerId; ptr.inside = true;
    setP(e, true);
    mX = clampMX(ptr.gx);
    dropCool = 0;
  }
});

// ===== はじめの1分のガイド ===== は guide.js

// ===== 路線図 ===== 本体（renderMap・drawMap・openMap など）は map.js
// 駅スタンプ・お題・運行報告でも使う共通の小物だけここに置く
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KLB = { peak: '⛰ 山頂', valley: '🏞 谷', lake: '💧 湖', bridge: '🌉 鉄橋', termL: '🚏 始発', termR: '🚏 終点' };
function colOf(k, fl) {
  if (k === 'lake') return '#2882dc';
  if (k === 'bridge') return '#b0702a';
  if (!(fl >= 0 && fl < FLV.length) || fl === 0) return '#9fb7cc';
  return rgb(FLV[fl].c);
}

$('stats').addEventListener('click', () => {
  initAudio(); sfxClick();
  toast('🚃 <b>のべ乗客</b>：電車に乗った人の合計（道具の解放に使う）<br>⛰ <b>山の高さ</b>：いちばん高い山　💺 <b>車内</b>：乗っている人／席', true);
});
function updStats() {
  let mn = 1e9;
  for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  const alt = Math.max(0, Math.round((bowlBot - mn) * 4));
  if (alt > best) { best = alt; }
  let ride = 0;
  for (const p of train.seats) if (p) ride++;
  // ガイド中は「車内」を出さない（はじめの画面の情報をへらす）
  // ガイド中は「山の高さ」のかわりに、次の道具までの人数（はじめの1分にも目標が見える）
  const nx = !tutDone && TOOLS.filter(t => total < t.need).sort((a, b) => a.need - b.need)[0];
  // ガイド1/3・2/3で道具がとどいたら（バーにはまだ出さない）、ここで「3/3で登場」と小さく予告する（「ゲット！」と言うとバーに無くて迷う）
  const hd = heldTools();
  const html = `のべ乗客 <b>${total}</b>人　駅 <b>${stations.length}</b><br>` + (hd.length ? `🎁<b>${hd[0].label.length > 5 ? 'Bハワイ' : hd[0].label}</b>${hd.length > 1 ? `ほか${hd.length - 1}こ` : ''} <small style="opacity:.8">3/3で登場</small>` : nx ? `🎁${nx.label.length > 5 ? 'Bハワイ' : nx.label}まで あと<b>${nx.need - total}</b>人` : `山の高さ <b>${alt}</b>m`) + (tutDone ? `　車内 <b>${ride}</b>/${train.seats.length}` + (ride >= train.seats.length ? ' <small>満員</small>' : '') : '');
  if (html !== statHTML) { statHTML = html; $('stats').innerHTML = html; if (typeof updLockBar === 'function') updLockBar(); }
}

// （記念写真 takePhoto などは photo.js）

// ===== 描画 =====
let dpr = 1, cssW = 0, cssH = 0, sc = 1, ox = 0, oy = 0;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cssW = stage.clientWidth; cssH = stage.clientHeight;
  cv.width = Math.max(1, Math.round(cssW * dpr)); cv.height = Math.max(1, Math.round(cssH * dpr));
  fitView(1);
  buildCity();
}
// 横長の画面（PCなど）では、上の空を切って器と山を画面の高さいっぱいに大きく映す。
// 山が高くなったら、なめらかに引いて全体が入るようにする
// スマホ縦（幅で決まる画面）は、器の左右の余白を少し切って器と山を大きく映す（最大1.35倍・ひろい器は等倍）。
// 上の空も同じだけ切れる。山が高くなったら、なめらかに引いて全体が入るようにする
let viewTop = 0;
function fitView(k) {
  const fitW = cssW / W;
  const tall = fitW <= cssH / H * 1.02;
  const zW = tall && bowlTop !== undefined ? Math.max(fitW, Math.min(fitW * 1.35, cssW / ((BW().top + 4) * 2))) : fitW;
  if (!cssH || bowlTop === undefined || (tall && zW <= fitW * 1.01)) {
    viewTop = 0; sc = Math.min(fitW, cssH / H);
    ox = (cssW - W * sc) / 2; oy = (cssH - H * sc) / 2;
    return;
  }
  let mn = bowlTop;
  if (surfReady) for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  const want = Math.max(0, Math.min(bowlTop - 24, mn - 24));
  viewTop += (want - viewTop) * Math.min(1, k);
  sc = Math.max(Math.min(fitW, cssH / H), Math.min(zW, cssH / (H - viewTop)));
  ox = (cssW - W * sc) / 2; oy = cssH - H * sc;
}
// かき氷機（氷の降る位置）は画面に見えている範囲におさめる
const clampMX = g => Math.max(Math.max(9, (8 - ox) / sc), Math.min(Math.min(W - 9, (cssW - ox) / sc - 8), g));
const sx = x => ox + x * sc, sy = y => oy + y * sc;

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
let city = [];
function buildCity() {
  city = [];
  let x = -6, k = 0;
  while (x < cssW + 6 && k < 80) {
    const w = 16 + hash(k * 3 + 1) * 30, h = cssH * (0.035 + hash(k * 3 + 2) * 0.1);
    const wins = [];
    for (let wy = 5; wy < h - 4; wy += 7) for (let wx = 4; wx < w - 4; wx += 6) if (hash(k * 131 + wx * 7 + wy * 13) < 0.42) wins.push(wx, wy);
    city.push({ x, w, h, wins, tall: h > cssH * 0.115 });
    x += w + 2 + hash(k * 3 + 3) * 7; k++;
  }
}
function drawCity(base, dark) {
  ctx.fillStyle = rgb(mixA([176, 206, 234], [22, 28, 58], dark), 0.85);
  for (const b of city) ctx.fillRect(b.x, base - b.h, b.w, b.h);
  if (dark < 0.08) return;
  ctx.fillStyle = `rgba(255,214,120,${dark * 0.9})`;
  for (const b of city) for (let i = 0; i < b.wins.length; i += 2) ctx.fillRect(b.x + b.wins[i], base - b.h + b.wins[i + 1], 2.5, 3);
  if (Math.sin(time * 3) > 0) {
    ctx.fillStyle = `rgba(255,60,60,${dark})`;
    for (const b of city) if (b.tall) { ctx.beginPath(); ctx.arc(b.x + b.w / 2, base - b.h - 2, 1.8, 0, 7); ctx.fill(); }
  }
}
// ===== 横長の画面（PC）は器の左右があくので、遠くの雪山（街のうしろ）とテーブルの小物（手前）でうめる =====
function sideSpan() { return { L: sx(trackL) - 36, R: sx(trackR) + 36 }; }
function drawFarHills(base, dark) {
  const { L, R } = sideSpan();
  if (!(L >= 110 && cssW - R >= 110)) return;
  const c = rgb(mixA([200, 222, 244], [36, 46, 82], dark)), cs = rgb(mixA([250, 253, 255], [92, 104, 140], dark));
  const peak = (x, w, h) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(x - w / 2, base); ctx.lineTo(x, base - h); ctx.lineTo(x + w / 2, base); ctx.fill();
    ctx.fillStyle = cs; // 雪のぼうし
    ctx.beginPath(); ctx.moveTo(x, base - h);
    ctx.lineTo(x + w * 0.14, base - h * 0.72); ctx.lineTo(x + w * 0.05, base - h * 0.76); ctx.lineTo(x - w * 0.02, base - h * 0.68);
    ctx.lineTo(x - w * 0.08, base - h * 0.75); ctx.lineTo(x - w * 0.14, base - h * 0.72); ctx.fill();
  };
  const hh = Math.min(cssH * 0.34, 260);
  for (const [a, b, m] of [[0, L, 1], [R, cssW, -1]]) {
    const w = b - a, o = m > 0 ? a : b; // 器から遠い側ほど高い山
    peak(o + m * w * 0.22, w * 0.55, hh * 0.78);
    peak(o + m * w * 0.52, w * 0.5, hh);
    peak(o + m * w * 0.8, w * 0.42, hh * 0.58);
  }
}
// テーブルの小物はタップできる（びんはぴょんと跳ねて「とぷん」、旗は大きくはためき、氷はキラッと「カチン」）
let decoHit = null, decoOn = false;
const decoT = [-9, -9, -9, -9, -9]; // びん3本・旗・氷のかたまりをタップした時刻
// まだ小物にさわったことがない人には、びんがときどき小さく跳ねて「👆さわってみて」の札を出す（飾りではないと分かるように）
let decoN = 0;
try { decoN = +localStorage.getItem(KEY + '_deco') || 0; } catch (e) { decoN = 0; }
function tapDeco(x, y) {
  if (!decoOn || !decoHit) return false;
  const i = decoHit.findIndex(b => x >= b.l && x <= b.r && y >= b.t && y <= b.b);
  if (i < 0) return false;
  if (time - decoT[i] < 0.25) return true;
  decoT[i] = time;
  if (!decoN) { decoN = 1; try { localStorage.setItem(KEY + '_deco', '1'); } catch (e) { /* noop */ } }
  if (i < 3) { // びん：とぷん（びんごとに音の高さがちがう）
    const f = [520, 620, 740][i];
    tone(f, 0.18, { to: f * 1.9, type: 'sine', vol: 0.06 });
    tone(f * 1.5, 0.12, { to: f * 2.4, type: 'sine', vol: 0.04, when: 0.1 });
  } else if (i === 3) { // 旗：ぱたぱた
    for (let k = 0; k < 4; k++) tone(180 + k * 20, 0.05, { type: 'triangle', vol: 0.05, when: k * 0.07 });
  } else { // 氷：カチン
    tone(2300, 0.5, { type: 'sine', vol: 0.05 });
    tone(3450, 0.35, { type: 'sine', vol: 0.03, when: 0.03 });
  }
  return true;
}
function drawTableDeco(ty, nk) {
  const { L, R } = sideSpan();
  decoOn = L >= 110 && cssW - R >= 110;
  if (!decoOn) return;
  ctx.save();
  drawTableDeco2(L, R, ty, nk);
  ctx.restore();
}
function drawTableDeco2(L, R, ty, nk) {
  const NC = [34, 32, 60], k = nk;
  const col = (c, a) => rgb(mixA(c, NC, k), a);
  const hit = [];
  // 左：シロップのびん3本（器で使える味の色）。タップすると跳ねる
  const bx = L * 0.5;
  [[226, 56, 92], [60, 190, 90], [40, 130, 230]].forEach((c, i) => {
    const u = time - decoT[i], ph = time % 7 - i * 0.18;
    const jy = u >= 0 && u < 0.5 ? Math.sin(u / 0.5 * Math.PI) * 16
      : !decoN && started && ph >= 0 && ph < 0.32 ? Math.sin(ph / 0.32 * Math.PI) * 6 : 0; // さわる前は7秒ごとに順番にちょこんと跳ねる
    const x = bx + (i - 1) * 34, h = 52 - Math.abs(i - 1) * 6, y = ty - h - jy;
    hit.push({ l: x - 16, r: x + 16, t: ty - h - 22, b: ty + 2 });
    ctx.fillStyle = col(c, 0.88);
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 12, y, 24, h, 6) : ctx.rect(x - 12, y, 24, h); ctx.fill();
    ctx.fillRect(x - 4, y - 13, 8, 14);
    ctx.fillStyle = col([250, 250, 250]); ctx.fillRect(x - 5, y - 18, 10, 6); // ふた
    ctx.fillStyle = col([255, 252, 236], 0.92); ctx.fillRect(x - 9, y + h * 0.38, 18, h * 0.3); // ラベル
    ctx.fillStyle = col(c); ctx.beginPath(); ctx.arc(x, y + h * 0.53, 4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 9, y + 4, 3, h - 10); // つや
  });
  // まださわったことがない人には、びんの上に小さな札「👆 さわってみて」（ゆっくり上下する）
  if (!decoN && started) {
    const ty2 = ty - 100 + Math.sin(time * 2.4) * 3, tw = 104;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = 'rgba(20,32,64,.82)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - tw / 2, ty2 - 12, tw, 24, 12) : ctx.rect(bx - tw / 2, ty2 - 12, tw, 24); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - 6, ty2 + 12); ctx.lineTo(bx + 6, ty2 + 12); ctx.lineTo(bx, ty2 + 18); ctx.fill();
    ctx.fillStyle = '#fff6c0'; ctx.font = 'bold 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👆 さわってみて', bx, ty2 + 1);
    ctx.globalAlpha = 1;
  }
  // 右：氷のかたまりと、ゆれる「氷」の旗（タップすると大きくはためく）
  const fx = R + (cssW - R) * 0.45, poleH = Math.min(170, ty * 0.5);
  ctx.fillStyle = col([120, 92, 60]); ctx.fillRect(fx - 2, ty - poleH, 4, poleH);
  ctx.fillRect(fx - 2, ty - poleH, 64, 4);
  const fu = time - decoT[3], flap = fu >= 0 && fu < 1.6 ? Math.sin(fu * 14) * 12 * (1 - fu / 1.6) : 0;
  const sw = Math.sin(time * 1.4) * 3 + flap, fy = ty - poleH + 4;
  hit.push({ l: fx - 8, r: fx + 70, t: fy - 8, b: fy + 86 });
  ctx.fillStyle = col([255, 255, 255]);
  ctx.beginPath(); ctx.moveTo(fx + 2, fy); ctx.lineTo(fx + 60, fy); ctx.lineTo(fx + 60 + sw, fy + 78); ctx.lineTo(fx + 2 + sw * 0.6, fy + 78); ctx.fill();
  ctx.fillStyle = col([60, 150, 230]); // 下の波
  ctx.beginPath(); ctx.moveTo(fx + 2 + sw * 0.5, fy + 60);
  for (let i = 0; i <= 6; i++) ctx.lineTo(fx + 2 + i * 9.7 + sw * (0.5 + i * 0.08), fy + 60 + (i % 2 ? -5 : 2));
  ctx.lineTo(fx + 60 + sw, fy + 78); ctx.lineTo(fx + 2 + sw * 0.6, fy + 78); ctx.fill();
  ctx.fillStyle = col([226, 40, 70]); ctx.font = 'bold 34px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('氷', fx + 31 + sw * 0.3, fy + 30);
  // 氷のかたまり（すこし透ける立方体）
  const ix = fx + 74, s = 38;
  ctx.fillStyle = col([214, 238, 255], 0.85); ctx.fillRect(ix, ty - s, s, s);
  ctx.fillStyle = col([240, 250, 255], 0.9);
  ctx.beginPath(); ctx.moveTo(ix, ty - s); ctx.lineTo(ix + 12, ty - s - 9); ctx.lineTo(ix + s + 12, ty - s - 9); ctx.lineTo(ix + s, ty - s); ctx.fill();
  ctx.fillStyle = col([170, 206, 236], 0.85);
  ctx.beginPath(); ctx.moveTo(ix + s, ty - s); ctx.lineTo(ix + s + 12, ty - s - 9); ctx.lineTo(ix + s + 12, ty - 9); ctx.lineTo(ix + s, ty); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(ix + 5, ty - s + 5, 4, s - 14);
  hit.push({ l: ix - 4, r: ix + s + 16, t: ty - s - 14, b: ty + 2 });
  // 氷のかたまりをタップしたら、キラッと光る星
  const iu = time - decoT[4];
  if (iu >= 0 && iu < 0.8) {
    const a = 1 - iu / 0.8, r = 6 + iu * 30;
    ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    const cx = ix + s * 0.55, cy = ty - s * 0.6;
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  decoHit = hit;
}
let cloudX = 0, shoot = null, shootT = 6;
function drawAurora() {
  if (!wxIs('aurora')) return;
  const a = wxFade() * (0.35 + 0.65 * env.dark);
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [[90, 255, 170], [70, 200, 255], [190, 110, 255]];
  for (let b = 0; b < 3; b++) {
    const c = bands[b], base = cssH * (0.12 + b * 0.07), hh = cssH * (0.16 - b * 0.03);
    // グラデーションは帯ごとに1つだけ作り、列ごとに位置と濃さだけ変える（軽量化）
    const g = ctx.createLinearGradient(0, 0, 0, hh);
    g.addColorStop(0, rgb(c, 0));
    g.addColorStop(0.25, rgb(c, (0.34 * a).toFixed(3)));
    g.addColorStop(1, rgb(c, 0));
    ctx.fillStyle = g;
    for (let x = 0; x <= cssW; x += 5) {
      const y = base + Math.sin(x * 0.012 + time * (0.5 + b * 0.2) + b * 2) * 22 + Math.sin(x * 0.031 - time * 0.9 + b) * 9;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(x * 0.02 + time * 1.3 + b * 1.7);
      ctx.setTransform(dpr, 0, 0, dpr, 0, dpr * y);
      ctx.fillRect(x, 0, 5.5, hh);
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.restore();
}
function drawShooting(dark) {
  if (shoot) {
    const s = shoot, k = s.t / s.dur;
    const x = s.x + s.vx * s.t, y = s.y + s.vy * s.t;
    const al = (Math.sin(Math.PI * Math.min(1, k)) * dark).toFixed(3);
    const g = ctx.createLinearGradient(x, y, x - s.vx * 0.25, y - s.vy * 0.25);
    g.addColorStop(0, `rgba(255,255,230,${al})`); g.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - s.vx * 0.25, y - s.vy * 0.25); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,240,${al})`; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill();
  }
}
function updShooting(dt) {
  if (shoot) { shoot.t += dt; if (shoot.t > shoot.dur) shoot = null; return; }
  if (env.dark < 0.6) return;
  shootT -= dt * (wxIs('aurora') ? 3 : 1);
  if (shootT > 0) return;
  shootT = 9 + Math.random() * 14;
  const L = Math.random() < 0.5 ? -1 : 1;
  shoot = { x: cssW * (0.3 + Math.random() * 0.4), y: cssH * (0.05 + Math.random() * 0.15), vx: L * (260 + Math.random() * 160), vy: 120 + Math.random() * 80, t: 0, dur: 0.9 };
  if (!started) return;
  tone(2400, 0.5, { type: 'sine', vol: 0.03, to: 1600 });
  const cand = stations.filter(s => !s.kind.startsWith('term') && s.q.length < 7);
  if (cand.length && Math.random() < 0.35) {
    const s = cand[(Math.random() * cand.length) | 0];
    const p = mkPax(); p.t = 'gold';
    s.q.push(p);
    setTimeout(() => { toast(`🌠 流れ星におねがい…<br><small><b>${s.name}駅</b>に金のお客さまが来た！</small>`); sfxGold(); }, 700);
  } else floatText(cxB, Math.max(10, bowlTop - 30), '🌠 流れ星', '#fff6c0');
}
// ===== 花火・記念花火・電車の火花／雪けむり・紙ふぶき ===== は fx.js
function drawBg() {
  const dark = env.dark, h = env.h;
  let top = env.top, bot = env.bot;
  const tt = temp === 0 ? [225, 242, 255] : temp === 2 ? [255, 130, 60] : null;
  if (tt) { const k = 0.32 * (1 - dark * 0.6); top = mixA(top, tt, k); bot = mixA(bot, tt, k); }
  if (wx) {
    const f = wxFade(), wc = wx.k === 'rain' ? [96, 108, 128] : wx.k === 'snow' ? [196, 206, 222] : wx.k === 'wind' ? [118, 132, 150] : wx.k === 'aurora' ? [10, 40, 60] : [255, 150, 70];
    const k = (wx.k === 'rain' ? 0.55 : wx.k === 'wind' ? 0.5 : wx.k === 'aurora' ? 0.3 : 0.35) * f * (1 - dark * 0.5);
    top = mixA(top, wc, k); bot = mixA(bot, wc, k);
  }
  const g = ctx.createLinearGradient(0, 0, 0, cssH);
  g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot));
  ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
  // 星
  if (dark > 0.15) {
    for (let k = 0; k < 60; k++) {
      const x = hash(k * 2 + 0.5) * cssW, y = hash(k * 2 + 7.3) * cssH * 0.6;
      const tw = 0.5 + 0.5 * Math.sin(time * (1.5 + (k % 4)) + k * 1.7);
      ctx.fillStyle = `rgba(255,255,240,${dark * (0.35 + 0.65 * tw)})`;
      const r = k % 7 === 0 ? 1.8 : 1;
      ctx.fillRect(x - r / 2, y - r / 2, r, r);
    }
  }
  drawAurora();
  drawShooting(dark);
  // スマホ縦でガイドの吹き出しが出ている間は、太陽・雲をうすくする（空の上半分に目が散らないように）
  const skyCalm = started && !tutDone && cssW < cssH && !hintEl.classList.contains('off') ? 0.45 : 1;
  ctx.save(); ctx.globalAlpha = skyCalm;
  // 太陽
  if (h > 5.2 && h < 19) {
    const u = (h - 5.2) / 13.8, el = Math.sin(Math.PI * u);
    const x = cssW * (0.08 + 0.84 * u), y = cssH * (0.38 - 0.28 * el);
    const r = temp === 2 ? 36 : 22;
    const sc2 = mixA([255, 150, 80], temp === 2 ? [255, 242, 160] : [255, 248, 210], Math.min(1, el * 1.6));
    ctx.fillStyle = rgb(sc2, 0.32);
    ctx.beginPath(); ctx.arc(x, y, r * 1.6 + Math.sin(time * 2) * 3, 0, 7); ctx.fill();
    ctx.fillStyle = rgb(sc2);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.restore();
  // 月
  const hm = h < 12 ? h + 24 : h;
  if (hm > 18.6 && hm < 29.4) {
    const u = (hm - 18.6) / 10.8, el = Math.sin(Math.PI * u);
    const x = cssW * (0.88 - 0.76 * u), y = cssH * (0.36 - 0.26 * el);
    ctx.fillStyle = `rgba(255,250,210,${0.18 * dark})`;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(255,248,214,${0.3 + 0.7 * dark})`;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill();
    ctx.fillStyle = `rgba(220,212,170,${0.5 * dark})`;
    ctx.beginPath(); ctx.arc(x - 5, y - 3, 3.2, 0, 7); ctx.arc(x + 4, y + 5, 2.2, 0, 7); ctx.arc(x + 5, y - 5, 1.6, 0, 7); ctx.fill();
  }
  drawRainbow();
  drawFireworks();
  // 窓の外の街（夜景）。PCは器の左右に遠くの雪山も
  drawFarHills(sy(H - 5), dark);
  drawCity(sy(H - 5), dark);
  if (temp === 1 || wxIs('wind')) {
    const ws = wxIs('wind') ? 1 + 14 * wxFade() : 1, wd = wxIs('wind') ? wx.dir : 1;
    if (wxIs('wind')) cloudX += wd * ws * 0.016 * 3;
    ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - dark * 0.75) * skyCalm})`;
    for (let k = 0; k < 3; k++) {
      const x = ((((time + cloudX) * (6 + k * 3) + k * 170) % (cssW + 160)) + cssW + 160) % (cssW + 160) - 80, y = cssH * (0.1 + k * 0.1);
      ctx.beginPath(); ctx.ellipse(x, y, 34, 11, 0, 0, 7); ctx.ellipse(x + 18, y - 7, 20, 11, 0, 0, 7); ctx.fill();
    }
  }
  if (temp === 0) {
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    for (let k = 0; k < 40; k++) {
      const x = (k * 97.3 + Math.sin(time + k) * 14) % cssW;
      const y = ((k * 53.7 + time * (18 + (k % 5) * 6)) % (cssH + 10)) - 5;
      ctx.beginPath(); ctx.arc(x, y, 1 + (k % 3), 0, 7); ctx.fill();
    }
  }
  // テーブル
  const ty = sy(H - 5), nk = dark * 0.72, NC = [34, 32, 60];
  ctx.fillStyle = rgb(mixA([217, 164, 106], NC, nk)); ctx.fillRect(0, ty, cssW, cssH - ty);
  ctx.fillStyle = rgb(mixA([196, 138, 80], NC, nk)); ctx.fillRect(0, ty, cssW, 4);
  drawTableDeco(ty, nk);
  // 器の脚
  if (!BW().legs) {
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(sx(cxB), sy(H - 5.2), sc * (innerBot + 6), sc * 1.6, 0, 0, 7); ctx.fill();
    return;
  }
  // ガラスの脚：テーブルの影 → くびれた脚 → 丸い台座（楕円）。左にうすいつや
  const gy0 = sy(bowlBot + 3), gy1 = sy(H - 7.2), gyb = sy(H - 5.6), gc = mixA([210, 238, 255], NC, nk * 0.7);
  const lw = Math.max(1.2, sc * 0.5), wa = 0.9 - dark * 0.5;
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  ctx.beginPath(); ctx.ellipse(sx(cxB + 0.5), gyb + sc * 0.5, sc * 26, sc * 1.4, 0, 0, 7); ctx.fill();
  const gg = ctx.createLinearGradient(sx(cxB - 5), 0, sx(cxB + 5), 0);
  gg.addColorStop(0, rgb(gc, 0.85)); gg.addColorStop(0.35, rgb(gc, 0.45)); gg.addColorStop(1, rgb(gc, 0.75));
  ctx.fillStyle = gg; ctx.strokeStyle = `rgba(255,255,255,${wa})`; ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(sx(cxB - 5), gy0);
  ctx.quadraticCurveTo(sx(cxB - 1.2), (gy0 + gy1) / 2, sx(cxB - 2.2), gy1);
  ctx.lineTo(sx(cxB + 3.2), gy1);
  ctx.quadraticCurveTo(sx(cxB + 2.2), (gy0 + gy1) / 2, sx(cxB + 6), gy0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // 台座
  ctx.fillStyle = rgb(gc, 0.6);
  ctx.beginPath(); ctx.ellipse(sx(cxB + 0.5), gyb - sc * 0.6, sc * 21, sc * 1.8, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = `rgba(255,255,255,${wa * 0.6})`;
  ctx.beginPath(); ctx.ellipse(sx(cxB + 0.5), gyb - sc * 1.0, sc * 15, sc * 0.9, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx(cxB - 2.6), gy0 + sc * 1.5); ctx.quadraticCurveTo(sx(cxB - 0.4), (gy0 + gy1) / 2, sx(cxB - 1.0), gy1 - sc); ctx.stroke();
}
const depA = new Uint16Array(W);
// 器の内がわ（氷より奥）と、ふちの楕円を描く。
// 氷が器のふちより低いとき、器の左右のかべだけが細い線で空中に立って見えないよう、器の形として見せる
const BOWL_IN = { glass: [215, 238, 255, 0.26], cup: [238, 228, 214, 0.95], dish: [236, 242, 250, 0.55], tarai: [168, 180, 194, 0.92] };
function bowlPath() {
  ctx.beginPath();
  ctx.moveTo(sx(cxB - hRow[bowlTop]), sy(bowlTop));
  for (let y = bowlTop + 1; y <= bowlBot; y++) ctx.lineTo(sx(cxB - hRow[y]), sy(y));
  ctx.lineTo(sx(cxB - hRow[bowlBot]), sy(bowlBot + 1)); ctx.lineTo(sx(cxB + hRow[bowlBot] + 1), sy(bowlBot + 1));
  for (let y = bowlBot; y >= bowlTop; y--) ctx.lineTo(sx(cxB + hRow[y] + 1), sy(y));
  ctx.closePath();
}
function rimEll(half) {
  const rx = sc * (innerTop + 2), ry = Math.max(3, sc * 2.2), cx = sx(cxB + 0.5), cy = sy(bowlTop + 0.5);
  ctx.beginPath();
  if (half > 0) ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); else ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
}
function drawBowlBack() {
  if (bowlTop === undefined || !hRow[bowlTop]) return;
  const c = BOWL_IN[BW().id] || BOWL_IN.glass, dk = env.dark * 0.6;
  ctx.save();
  ctx.fillStyle = rgb(mixA(c, [30, 36, 70], dk), c[3]);
  bowlPath(); ctx.fill();
  // ふちの奥がわ（楕円の上半分）と、内がわの影
  ctx.fillStyle = rgb(mixA([c[0] - 30, c[1] - 24, c[2] - 16], [30, 36, 70], dk), Math.min(1, c[3] + 0.1));
  rimEll(-1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.75 - env.dark * 0.4})`; ctx.lineWidth = Math.max(1.2, sc * 0.6);
  rimEll(-1); ctx.stroke();
  ctx.restore();
}
function drawBowlFront() {
  if (bowlTop === undefined || !hRow[bowlTop]) return;
  ctx.save();
  // ふちの手前がわ（楕円の下半分）はうすく。氷や線路のじゃまをしない
  ctx.strokeStyle = `rgba(255,255,255,${0.42 - env.dark * 0.2})`; ctx.lineWidth = Math.max(1.2, sc * 0.6);
  rimEll(1); ctx.stroke();
  // 器ごとの目じるし：紙カップは丸めたふち、たらいは左右の取っ手（器の形がひと目で分かるように）
  const id = BW().id, dk = env.dark * 0.6, cy = sy(bowlTop + 0.5);
  if (id === 'cup') {
    ctx.strokeStyle = rgb(mixA([250, 248, 244], [30, 36, 70], dk), 0.95); ctx.lineWidth = Math.max(2, sc * 1.3);
    rimEll(1); ctx.stroke();
    ctx.strokeStyle = `rgba(0,0,0,${0.12})`; ctx.lineWidth = Math.max(1, sc * 0.4);
    ctx.beginPath(); ctx.ellipse(sx(cxB + 0.5), cy + sc * 0.9, sc * (innerTop + 2), Math.max(3, sc * 2.2), 0, 0.15, Math.PI - 0.15); ctx.stroke();
  } else if (id === 'tarai') {
    const r = Math.max(4, sc * 2.6), m = rgb(mixA([150, 162, 176], [30, 36, 70], dk));
    ctx.lineWidth = Math.max(1.6, sc * 0.9); ctx.strokeStyle = m;
    for (const s of [-1, 1]) {
      const hx = sx(cxB + 0.5) + s * (sc * (innerTop + 3.2));
      ctx.beginPath(); ctx.arc(hx, cy + sc * 2.4, r, s < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s < 0 ? Math.PI * 1.5 : Math.PI * 0.5); ctx.stroke();
    }
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - env.dark * 0.3})`; ctx.lineWidth = Math.max(1, sc * 0.35);
    for (const s of [-1, 1]) {
      const hx = sx(cxB + 0.5) + s * (sc * (innerTop + 3.2));
      ctx.beginPath(); ctx.arc(hx, cy + sc * 2.4, r * 0.8, s < 0 ? Math.PI * 1.05 : -Math.PI * 0.45, s < 0 ? Math.PI * 1.45 : -Math.PI * 0.05); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawGrid() {
  const n = W * H;
  depA.fill(0);
  const tw = (time * 2) | 0;
  for (let i = 0; i < n; i++) {
    const t = T[i];
    const x = i % W;
    if (t === EMPTY || t === GLASS) { depA[x] = 0; } else depA[x]++;
    if (t === ICE) {
      // 表面ほど明るく、左から光が当たったように陰をつける。表面はときどきキラッと光る
      const d = depA[x];
      const sv = S[i];
      if (d <= 3 && ((sv * 13 + tw * 7 + x) % 61) === 0) { buf[i] = 0xffffffff; continue; }
      let s = d === 1 ? 0 : Math.min(26, 2 + d * 0.9) + (sv & 3);
      if (x > 0 && T[i - 1] === EMPTY) s -= 3;
      if (x < W - 1 && T[i + 1] === EMPTY) s += 5;
      s = s < 0 ? 0 : s > 31 ? 31 : s | 0;
      buf[i] = iceTab[F[i] * 32 + s];
      continue;
    }
    buf[i] = t === EMPTY ? 0 : t === WATER ? watTab[F[i] & 7] : t === GLASS ? (C[i] || glassC) : t === SYRUP ? syrTab[F[i] & 7] : t === BEAN ? beanTab[S[i]] : C[i];
  }
  for (const d of drops) {
    const y0 = Math.floor(d.y);
    for (const e of d.sh.cells) {
      const x = d.x + e[0], y = y0 + e[1];
      if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = e[2];
    }
  }
  octx.putImageData(img, 0, 0);
  if (env.dark > 0.02) { // 夜は氷も暗く
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = `rgba(14,20,56,${env.dark * 0.55})`;
    octx.fillRect(0, 0, W, H);
    octx.globalCompositeOperation = 'source-over';
  }
  ctx.imageSmoothingEnabled = false;
  drawBowlBack();
  ctx.drawImage(off, ox, oy, W * sc, H * sc);
  drawBowlFront();
  // ガラスのつや
  // 器の左がわに、長いつや＋短いつや（はしはうすく消える）。細い「氷の壁」に見えないように
  if (BW().id === 'cup') return;
  const gA = bowlTop + 3, gB = bowlBot - 6, gL = gB - gA;
  if (gL < 6) return;
  ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, sc * 0.8);
  const gloss = (y0, y1, off, a) => {
    const g = ctx.createLinearGradient(0, sy(y0), 0, sy(y1));
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, `rgba(255,255,255,${a})`);
    g.addColorStop(0.7, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g; ctx.beginPath();
    for (let y = y0; y <= y1; y++) {
      const x = cxB - hRow[y] + off;
      if (y === y0) ctx.moveTo(sx(x), sy(y)); else ctx.lineTo(sx(x), sy(y));
    }
    ctx.stroke();
  };
  const a0 = 0.5 - env.dark * 0.25;
  gloss(gA, Math.round(gA + gL * 0.62), 1.5, a0);
  gloss(Math.round(gA + gL * 0.72), gB, 1.5, a0 * 0.8);
  ctx.lineCap = 'butt';
}
// 新しい高架橋ができたら、その上に小さく「高架橋 完成」（うるさくならないよう間をあける）
let trSeg = [], trCool = 3;
function checkTrestle() {
  if (!surfReady) return;
  const segs = [];
  let a = -1;
  for (let x = trackL; x <= trackR + 1; x++) {
    const g = x <= trackR && raw[x] - rail[x] >= 2;
    if (g && a < 0) a = x;
    if (!g && a >= 0) { if (x - a >= 5) segs.push((a + x) / 2); a = -1; }
  }
  if (started && trCool <= 0) {
    const nw = segs.find(c => !trSeg.some(o => Math.abs(o - c) < 5));
    if (nw !== undefined) {
      trCool = 15;
      floatText(nw, surfAt(nw) - 7, '🌉 高架橋 完成', '#ffe1b0');
      tone(392, 0.12, { type: 'triangle', vol: 0.05 }); tone(523, 0.12, { type: 'triangle', vol: 0.05, when: 0.1 }); tone(659, 0.2, { type: 'triangle', vol: 0.05, when: 0.2 });
    }
  }
  trSeg = segs;
}
// 高架橋：線路が地面から浮いているところ（急な谷・崖）に、木の橋脚とけたを描く
function drawTrestle() {
  if (!surfReady) return;
  const dark = env.dark;
  const wood = rgb(mixA([150, 104, 66], [70, 52, 44], dark)), deck = rgb(mixA([96, 66, 44], [44, 34, 32], dark));
  const gapAt = x => raw[x] - rail[x];
  ctx.lineCap = 'round';
  // 橋脚と筋かい
  ctx.strokeStyle = wood; ctx.lineWidth = Math.max(1, sc * 0.45);
  ctx.beginPath();
  let px = -1;
  for (let x = trackL; x <= trackR; x++) {
    if (gapAt(x) < 0.7) { px = -1; continue; }
    if ((x - trackL) % 3) continue;
    ctx.moveTo(sx(x + 0.5), sy(rail[x] + 0.4)); ctx.lineTo(sx(x + 0.5), sy(raw[x] + 0.6));
    if (px >= 0) { // となりの橋脚とのあいだに X 形の筋かい
      const yb = Math.min(raw[x], raw[px]);
      if (yb - Math.max(rail[x], rail[px]) > 2.5) {
        ctx.moveTo(sx(px + 0.5), sy(rail[px] + 0.8)); ctx.lineTo(sx(x + 0.5), sy(yb));
        ctx.moveTo(sx(x + 0.5), sy(rail[x] + 0.8)); ctx.lineTo(sx(px + 0.5), sy(yb));
      }
    }
    px = x;
  }
  ctx.stroke();
  // けた（線路の下の板）
  ctx.strokeStyle = deck; ctx.lineWidth = Math.max(1.5, sc * 0.8);
  ctx.beginPath();
  let on = false;
  for (let x = trackL; x <= trackR; x++) {
    const g = gapAt(x) >= 0.7;
    if (g) { const y = sy(rail[x] + 0.4); if (!on) { ctx.moveTo(sx(x - 0.5), y); on = true; } ctx.lineTo(sx(x + 1.2), y); }
    else on = false;
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  drawRails(dark);
}
// 線路：まくら木とレールを全線に描く（電車がいつも線路の上にのって見える）
function drawRails(dark) {
  const y = x => sy(surfAt(x));
  // まくら木
  ctx.fillStyle = rgb(mixA([128, 92, 64], [58, 44, 40], dark));
  const tw = Math.max(1.5, sc * 0.55), th = Math.max(1, sc * 0.4);
  for (let x = trackL + 0.5; x <= trackR; x += 1.4) ctx.fillRect(sx(x) - tw / 2, y(x) - th * 0.3, tw, th);
  // レール（銀色。夜はうすく光る）。白い氷の上でも線路がひと目で追えるよう、こい色のふちどりを下にしく
  ctx.beginPath();
  for (let x = trackL; x <= trackR; x += 0.5) { if (x === trackL) ctx.moveTo(sx(x), y(x) - th * 0.3); else ctx.lineTo(sx(x), y(x) - th * 0.3); }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = dark > 0.5 ? 'rgba(10,14,30,.55)' : 'rgba(38,46,66,.8)';
  ctx.lineWidth = Math.max(2.4, sc * 0.22 + 2);
  ctx.stroke();
  ctx.strokeStyle = rgb(mixA([120, 128, 146], [160, 170, 200], dark));
  ctx.lineWidth = Math.max(1, sc * 0.22);
  ctx.stroke();
  ctx.lineJoin = 'miter';
}
function paxDraw(x, y, p, s) {
  if (p.t === 'pen') {
    ctx.fillStyle = '#1f2a3a';
    ctx.beginPath(); ctx.ellipse(x, y - s * 1.2, s * 0.8, s * 1.25, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - s * 2.7, s * 0.62, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(x, y - s * 1.1, s * 0.5, s * 0.9, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * 0.2, y - s * 2.75, s * 0.18, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff9a2a'; ctx.fillRect(x - s * 0.6, y - s * 0.25, s * 1.2, s * 0.3);
    ctx.fillRect(x + s * 0.4, y - s * 2.65, s * 0.5, s * 0.25);
    return;
  }
  if (p.t === 'owl') {
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath(); ctx.ellipse(x, y - s * 1.5, s * 0.95, s * 1.45, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - s * 0.85, y - s * 2.3); ctx.lineTo(x - s * 0.7, y - s * 3.3); ctx.lineTo(x - s * 0.25, y - s * 2.7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + s * 0.85, y - s * 2.3); ctx.lineTo(x + s * 0.7, y - s * 3.3); ctx.lineTo(x + s * 0.25, y - s * 2.7); ctx.fill();
    ctx.fillStyle = '#d8c09a'; ctx.beginPath(); ctx.ellipse(x, y - s * 1.1, s * 0.55, s * 0.8, 0, 0, 7); ctx.fill();
    const blink = Math.sin(time * 1.3 + x * 0.1) > 0.96;
    ctx.fillStyle = '#fffbe0';
    ctx.beginPath(); ctx.arc(x - s * 0.36, y - s * 2.15, s * 0.34, 0, 7); ctx.arc(x + s * 0.36, y - s * 2.15, s * 0.34, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    if (blink) { ctx.fillRect(x - s * 0.6, y - s * 2.2, s * 1.2, s * 0.12); }
    else { ctx.beginPath(); ctx.arc(x - s * 0.36, y - s * 2.15, s * 0.16, 0, 7); ctx.arc(x + s * 0.36, y - s * 2.15, s * 0.16, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(x - s * 0.14, y - s * 1.85); ctx.lineTo(x + s * 0.14, y - s * 1.85); ctx.lineTo(x, y - s * 1.55); ctx.fill();
    return;
  }
  const gold = p.t === 'gold';
  if (p.t === 'kid') s *= 0.72;
  const body = gold ? '#ffcf2a' : p.t === 'biz' ? '#2f3b55' : p.t === 'stu' ? '#24345e' : PAXC[p.c];
  if (p.t === 'stu') { ctx.fillStyle = PAXC[p.c]; ctx.fillRect(x - s * 1.05, y - s * 2.1, s * 0.6, s * 1.2); } // リュック
  ctx.fillStyle = body;
  ctx.fillRect(x - s * 0.55, y - s * 2.2, s * 1.1, s * 1.7);
  if (p.t === 'biz') {
    ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.2, y - s * 2.2, s * 0.4, s * 0.6);
    ctx.fillStyle = '#e23a5c'; ctx.fillRect(x - s * 0.08, y - s * 2.1, s * 0.16, s * 0.8);
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x + s * 0.6, y - s * 1.2, s * 0.9, s * 0.7); // かばん
  } else if (p.t === 'stu') {
    ctx.fillStyle = '#e23a5c'; ctx.fillRect(x - s * 0.55, y - s * 2.2, s * 1.1, s * 0.28);
  }
  ctx.fillStyle = gold ? '#fff2a0' : '#ffe0c0';
  ctx.beginPath(); ctx.arc(x, y - s * 2.8, s * 0.65, 0, 7); ctx.fill();
  if (p.t === 'kid') { // ぼうし
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath(); ctx.arc(x, y - s * 2.95, s * 0.68, Math.PI, 0); ctx.fill();
    ctx.fillRect(x, y - s * 3.0, s * 1.1, s * 0.22);
  } else if (p.t === 'biz' || p.t === 'stu') {
    ctx.fillStyle = '#2a2420';
    ctx.beginPath(); ctx.arc(x, y - s * 2.95, s * 0.66, Math.PI, 0); ctx.fill();
  }
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - s * 0.55, y - s * 0.5, s * 0.4, s * 0.5); ctx.fillRect(x + s * 0.15, y - s * 0.5, s * 0.4, s * 0.5);
  if (gold) {
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath(); ctx.moveTo(x - s * 0.6, y - s * 3.3); ctx.lineTo(x - s * 0.6, y - s * 4); ctx.lineTo(x - s * 0.2, y - s * 3.6); ctx.lineTo(x, y - s * 4.1); ctx.lineTo(x + s * 0.2, y - s * 3.6); ctx.lineTo(x + s * 0.6, y - s * 4); ctx.lineTo(x + s * 0.6, y - s * 3.3); ctx.fill();
    const a = time * 5 + x;
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 1.6, y - s * 2 + Math.sin(a) * s * 1.6, Math.max(1, s * 0.3), 0, 7); ctx.fill();
  }
}
// ===== 駅名標（signCol・signLabel・drawSign・drawMini・drawStations）は draw.js =====
function drawHops() {
  for (const h of hops) {
    if (h.t < 0) continue;
    const u = Math.min(1, h.t / h.dur);
    let x = h.x0 + (h.x1 - h.x0) * u;
    let y = h.y0 + (h.y1 - h.y0) * u - Math.sin(Math.PI * u) * (h.kind === 'mv' ? 3 + Math.abs(h.x1 - h.x0) * 0.25 : 4);
    let a = 1;
    if (h.kind === 'mv') { ctx.globalAlpha = 1; paxDraw(sx(x), sy(y), h.p, sc); continue; }
    if (h.kind === 'off' && h.t > h.dur) {
      const v = (h.t - h.dur) / (h.life - h.dur);
      x += h.dx * v * 3; y = surfAt(x); a = 1 - v;
    }
    ctx.globalAlpha = Math.max(0, a);
    const s = sc * (h.kind === 'on' ? 1 - u * 0.4 : 0.6 + u * 0.4);
    paxDraw(sx(x), sy(y), h.p, s);
  }
  ctx.globalAlpha = 1;
}
function drawLights() {
  const dark = env.dark;
  if (dark < 0.05) return;
  ctx.globalCompositeOperation = 'lighter';
  // 駅のあかり（氷のライトアップ）
  for (const s of stations) {
    const px = sx(s.x), py = sy(surfAt(s.x) - 2), r = sc * 13;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(255,190,110,${0.36 * dark})`); g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    if (s.k2 === 'lake') { // ほたる
      for (let i = 0; i < 4; i++) {
        const fx = s.x + Math.sin(time * 0.7 + i * 2.1) * 6, fy = surfAt(s.x) - 4 - (1 + Math.sin(time * 1.3 + i)) * 3;
        const a = (0.5 + 0.5 * Math.sin(time * 3 + i * 1.9)) * dark;
        ctx.fillStyle = `rgba(200,255,120,${a * 0.35})`; ctx.beginPath(); ctx.arc(sx(fx), sy(fy), sc * 1.4, 0, 7); ctx.fill();
        ctx.fillStyle = `rgba(230,255,160,${a})`; ctx.beginPath(); ctx.arc(sx(fx), sy(fy), Math.max(1, sc * 0.4), 0, 7); ctx.fill();
      }
    }
  }
  // 車内のあかり
  for (let i = 0; i < train.n; i++) {
    const x = carX(i), px = sx(x), py = sy(surfAt(x) - 3.5), r = sc * 6;
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(255,220,150,${0.25 * dark})`); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  }
  // ヘッドライト
  const hx = train.head + train.dir * 2.6, a = train.angs && isFinite(train.angs[0]) ? train.angs[0] : Math.max(-0.6, Math.min(0.6, Math.atan2(surfAt(hx + 2) - surfAt(hx - 2), 4)));
  ctx.save();
  ctx.translate(sx(hx), sy(surfAt(hx) - 1.9)); ctx.rotate(a); ctx.scale(train.dir, 1);
  const L = sc * 24;
  const g = ctx.createLinearGradient(0, 0, L, 0);
  g.addColorStop(0, `rgba(255,250,200,${0.45 * dark})`); g.addColorStop(1, 'rgba(255,250,200,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(0, -sc * 0.4); ctx.lineTo(L, -sc * 5); ctx.lineTo(L, sc * 4); ctx.lineTo(0, sc * 0.4); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}
// ===== 季節の演出（紅葉・粉雪・さくら・風鈴）は season.js =====
function drawClock() {
  if (!tutDone) return; // はじめの1分のガイド中は時計を出さない（画面をすっきり）
  const P = PH[phase()], h = hour();
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
  const txt = `${P.ic} ${dayN}日目 ${SEA[season()].ic}${SEA[season()].n} ${P.n} ${hh}:${mm ? mm : '00'}` + (wx ? `　${WX[wx.k].ic}${WX[wx.k].n}` : '');
  ctx.font = 'bold 12px system-ui,sans-serif';
  const w = ctx.measureText(txt).width + 14;
  // ガイドの矢印が出ている間は、時計をうすくして矢印を優先
  ctx.save();
  if (!arrowEl.classList.contains('hide')) ctx.globalAlpha = 0.25;
  ctx.fillStyle = 'rgba(10,30,60,.6)'; rr(6, cssH - 26, w, 20, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, 13, cssH - 15.5);
  // 時間の進み具合バー
  ctx.fillStyle = 'rgba(255,215,106,.85)';
  ctx.fillRect(14, cssH - 8, (w - 16) * ((dayT % PHLEN) / PHLEN), 1.5);
  ctx.restore();
}
// ===== 電車の絵（FACE・drawDeco・drawTrain・drawSeaRoof）は draw.js =====
function drawTool() {
  if (tool === 'ice') {
    const x = sx(mX), top = Math.max(oy, 0) + sc * 0.5;
    const w = sc * 16, h = sc * 8.5;
    // 氷ブロック
    ctx.fillStyle = 'rgba(220,245,255,.95)';
    rr(x - w * 0.32, top, w * 0.64, h * 0.45, 3); ctx.fill();
    ctx.strokeStyle = '#8cc8ee'; ctx.lineWidth = 1; ctx.stroke();
    // 本体
    ctx.fillStyle = '#3f7fc4';
    rr(x - w / 2, top + h * 0.4, w, h * 0.5, 5); ctx.fill();
    ctx.fillStyle = '#2a5f9a'; ctx.fillRect(x - w * 0.3, top + h * 0.86, w * 0.6, h * 0.14);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.max(9, sc * 2.6)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('氷', x, top + h * 0.64);
    // ハンドル
    const hx = x + w / 2 + sc * 1.5, hy = top + h * 0.62;
    ctx.strokeStyle = '#555'; ctx.lineWidth = Math.max(2, sc * 0.8);
    ctx.beginPath(); ctx.moveTo(x + w / 2, hy); ctx.lineTo(hx, hy); ctx.stroke();
    const ex = hx + Math.cos(handleAng) * sc * 3, ey = hy + Math.sin(handleAng) * sc * 3;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#e23a5c'; ctx.beginPath(); ctx.arc(ex, ey, Math.max(3, sc * 1.1), 0, 7); ctx.fill();
    if (ptr.down && shaveInt > 0.15) {
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + (Math.random() - 0.5) * w * 0.6, top + h + Math.random() * sc * 3, 1.2, 0, 7); ctx.fill(); }
    }
  } else if (TOPPING[tool]) {
    if (!(ptr.inside || ptr.down) || !nextShape) return;
    let gx = Math.max(4, Math.min(W - 5, Math.round(ptr.gx)));
    if (nextShape.type === WAFER) gx = Math.max(9, Math.min(W - 10, gx));
    const gy = Math.max(4, Math.round(ptr.gy - 9));
    // 指先からのガイド線
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(sx(gx + 0.5), sy(gy + 3)); ctx.lineTo(sx(gx + 0.5), sy(ptr.gy)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.55 + Math.sin(time * 8) * 0.15;
    for (const e of nextShape.cells) {
      const c = e[2];
      ctx.fillStyle = `rgb(${c & 255},${(c >>> 8) & 255},${(c >>> 16) & 255})`;
      ctx.fillRect(sx(gx + e[0]), sy(gy + e[1]), sc + 0.5, sc + 0.5);
    }
    ctx.globalAlpha = 1;
  } else if (tool === 'spoon') {
    if (!(ptr.inside || ptr.down)) return;
    const s = sc, px = sx(ptr.gx + 0.5), py = sy(ptr.gy - 6 + 0.5);
    // 食べる範囲
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(px, py, s * 3.8, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(px, py); ctx.rotate(-0.5 + (ptr.down ? Math.sin(time * 20) * 0.15 : 0));
    ctx.fillStyle = '#d8dde6'; ctx.strokeStyle = '#8a93a3'; ctx.lineWidth = Math.max(1, s * 0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, s * 2.4, s * 3.2, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.ellipse(-s * 0.8, -s * 1, s * 0.6, s * 1.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c3c9d4'; rr(-s * 0.6, s * 3, s * 1.2, s * 9, s * 0.6); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (ptr.inside || ptr.down) {
    const px = sx(ptr.gx), py = sy(ptr.gy - 7);
    const c = FLV[tool].c;
    // シロップのすじ（ゆらゆら細く、山に近いほど細い）
    if (ptr.down && tool !== 6 && pourY > ptr.gy - 7) {
      const y1 = sy(pourY - 1), wv = sc * 0.9;
      ctx.strokeStyle = rgb(c, 0.85); ctx.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        ctx.lineWidth = Math.max(1, sc * (k ? 0.45 : 0.9));
        ctx.beginPath(); ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + Math.sin(time * 9) * wv, (py + y1) / 2, px + Math.sin(time * 6 + 1) * wv * 0.5, y1);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
      }
      ctx.lineCap = 'butt';
      ctx.fillStyle = rgb(c, 0.9); ctx.beginPath(); ctx.ellipse(px, y1, sc * 1.6, sc * 0.6, 0, 0, 7); ctx.fill();
    }
    ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI * 0.85 + (ptr.down ? Math.sin(time * 18) * 0.06 : 0));
    const s = sc;
    if (tool === 6) {
      ctx.fillStyle = '#c9c9d4'; ctx.beginPath(); ctx.ellipse(0, s * 3, s * 3, s * 2.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = rgb(c); ctx.beginPath(); ctx.ellipse(0, s * 2.6, s * 2.3, s * 1.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9c9d4'; ctx.fillRect(-s * 0.4, s * 5, s * 0.8, s * 6);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(-s * 2.2, s * 2, s * 4.4, s * 8, s); ctx.fill();
      ctx.fillStyle = rgb(c, 0.95); rr(-s * 2, s * 4, s * 4, s * 5.8, s * 0.8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(-s * 2, s * 5.4, s * 4, s * 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-s * 0.8, 0, s * 1.6, s * 2.2);
      ctx.fillStyle = '#e23a5c'; ctx.fillRect(-s * 0.9, -s * 0.4, s * 1.8, s * 0.8);
    }
    ctx.restore();
  }
}
// 味の駅に改名した瞬間：駅名標のまわりに、味の色の光の輪と光のすじが広がる
let renFx = [];
function drawRenFx() {
  if (!renFx.length) return;
  ctx.save();
  for (let k = renFx.length - 1; k >= 0; k--) {
    const r = renFx[k], s = r.s, dur = r.big ? 1.4 : 0.9;
    const u = (time - r.t0) / dur;
    if (u >= 1 || stations.indexOf(s) < 0) { renFx.splice(k, 1); continue; }
    if (u < 0 || s._pb === undefined) continue;
    const x = s._sx === undefined ? s._px : s._sx, y = s._pb - (s._fs || 12) * 0.8;
    const c = FLV[s.fl] ? FLV[s.fl].c : [255, 220, 120];
    const R = (r.big ? 26 : 16) + u * (r.big ? 90 : 50);
    const a = (1 - u) * (r.big ? 0.95 : 0.7);
    // 駅名標の後ろの「後光」（輪より先に描く）
    const G = R * 1.7, gr = ctx.createRadialGradient(x, y, 0, x, y, G);
    // （とても小さい数が「1e-7」の形にならないよう、小数3けたにしてから色にする）
    gr.addColorStop(0, rgb(c, (0.6 * (1 - u)).toFixed(3)));
    gr.addColorStop(0.55, rgb(c, (0.25 * (1 - u)).toFixed(3)));
    gr.addColorStop(1, rgb(c, 0));
    ctx.globalAlpha = 1; ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(x, y, G, 0, 7); ctx.fill();
    ctx.globalAlpha = a;
    ctx.strokeStyle = rgb(c); ctx.lineWidth = (r.big ? 6 : 4) * (1 - u) + 1;
    ctx.beginPath(); ctx.ellipse(x, y, R * 1.3, R * 0.75, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, R * 1.3 * 0.82, R * 0.75 * 0.82, 0, 0, 7); ctx.stroke();
    // 光のすじ
    const n = r.big ? 12 : 8;
    ctx.strokeStyle = 'rgba(255,240,170,1)'; ctx.lineWidth = r.big ? 3 : 2; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2 + 0.2;
      const r0 = R * 0.9, r1 = R * 0.9 + (r.big ? 22 : 12) * (1 - u);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(an) * r0 * 1.3, y + Math.sin(an) * r0 * 0.75);
      ctx.lineTo(x + Math.cos(an) * r1 * 1.3, y + Math.sin(an) * r1 * 0.75);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawFloats() {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const guide = started && !tutDone && !hintEl.classList.contains('off');
  // ガイド中は浮き文字を少し小さく（吹き出しを主役に）
  const fs = guide ? Math.max(11, sc * 3.2) : Math.max(12, sc * 4);
  ctx.font = `bold ${fs}px system-ui,sans-serif`;
  const used = [];
  // ガイドの吹き出しの場所（ここには浮き文字を出さない）
  let hr = null;
  if (guide && floats.length) {
    const a = hintEl.getBoundingClientRect(), b = stage.getBoundingClientRect();
    hr = { l: a.left - b.left - 10, r: a.right - b.left + 10, t: a.top - b.top - 10, b: a.bottom - b.top + 10 };
  }
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,30,50,.8)';
    // 画面の端で文字が切れないように、横位置を画面の内側におさめる
    const hw = ctx.measureText(f.text).width / 2 + 4;
    let px = Math.max(hw, Math.min(cssW - hw, sx(f.x)));
    let py = Math.max(fs, sy(f.y));
    // よける駅名標：停車中の大きな駅名標と、この浮き文字の駅の駅名標
    // （駅に関係ない浮き文字「もちっ」なども、見えている駅名標ぜんぶをよける）
    const obs = [];
    if (popSignR) obs.push(popSignR);
    if (f.st && f.st._sr && f.st._sr !== popSignR) obs.push(f.st._sr);
    for (const o of signRs) if (o !== popSignR && obs.indexOf(o) < 0) obs.push(o);
    const inHr = (x, y) => hr && x + hw > hr.l && x - hw < hr.r && y + fs * 0.7 > hr.t && y - fs * 0.7 < hr.b;
    // 吹き出しをよけたあとで、浮き文字どうしの重なりもよける（よけた先でまたかぶらないように）
    // dir: ふだんは上へずらす／吹き出しの下へ逃げたときは下へずらす
    let dir = -1;
    for (let g = 0; g < 6; g++) {
      let moved = false;
      // 吹き出しにかかるときは、吹き出しの下（下に場所がなければ上）へよける
      if (hr && px + hw > hr.l && px - hw < hr.r && py + fs * 0.7 > hr.t && py - fs * 0.7 < hr.b) {
        if (hr.b + fs * 0.8 < cssH * 0.75) { py = hr.b + fs * 0.8; dir = 1; }
        else { py = Math.max(fs, hr.t - fs * 0.8); dir = -1; }
        moved = true;
      }
      // 駅名標にかかるときは、駅名標の上へ（上が吹き出しなら横へ）よける
      // 駅名標とのあいだに少しすき間をあける（ぴったりくっついて見えないように）
      const gp = 7;
      for (const o of obs) {
        if (!(px + hw > o.l - gp && px - hw < o.r + gp && py + fs * 0.7 > o.t - gp && py - fs * 0.7 < o.b + gp)) continue;
        const up = o.t - fs * 0.75 - gp;
        if (up > fs && !inHr(px, up)) { py = up; dir = -1; moved = true; continue; }
        const rx = o.r + hw + gp + 1, lx = o.l - hw - gp - 1;
        const goR = sx(f.x) >= (o.l + o.r) / 2;
        const nx = goR ? (rx <= cssW - hw ? rx : (lx >= hw ? lx : px)) : (lx >= hw ? lx : (rx <= cssW - hw ? rx : px));
        if (nx !== px) { px = nx; moved = true; }
      }
      // 浮き文字どうしが重ならないよう、かぶったら1段ずらす
      const hit = used.find(u => Math.abs(u.x - px) < u.hw + hw && Math.abs(u.y - py) < fs * 1.15);
      if (hit) { py = Math.max(fs, hit.y + dir * fs * 1.25); moved = true; }
      if (!moved) break;
    }
    // よけきれずに吹き出しにかかったままなら、その浮き文字は出さない（吹き出しの字を読みやすく）
    if (inHr(px, py)) continue;
    // ガイド中は、吹き出しのすぐ近く（ひと文字ぶん以内）にも出さない（吹き出しと駅名標のあいだが混んで見えないように）
    if (hr && px + hw > hr.l && px - hw < hr.r && py - fs * 0.7 < hr.b + fs * 1.4 && py + fs * 0.7 > hr.t - fs * 1.4) continue;
    used.push({ x: px, y: py, hw });
    // 長い文字は駅名標の上でも読めるように、うすい紺の札をしく
    if (f.text.length > 4) {
      const w = hw * 2 + 6, h = fs + 8, x0 = px - w / 2, y0 = py - h / 2, r = h / 2;
      ctx.fillStyle = 'rgba(10,30,60,.78)';
      ctx.beginPath();
      ctx.moveTo(x0 + r, y0); ctx.lineTo(x0 + w - r, y0); ctx.arc(x0 + w - r, py, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x0 + r, y0 + h); ctx.arc(x0 + r, py, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath();
      ctx.fill();
    }
    ctx.strokeText(f.text, px, py);
    ctx.fillStyle = f.color; ctx.fillText(f.text, px, py);
  }
  ctx.globalAlpha = 1;
}
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBg();
  drawGrid();
  drawTrestle();
  drawLights();
  drawRenFx(); // 改名の光の輪は駅名標の後ろから広がる（駅名の字をかくさない）
  drawStations();
  drawTrain();
  drawTrainFx();
  drawHops();
  drawWx();
  drawSea();
  drawTool();
  drawClock();
  drawIdleHand();
  drawFloats();
  if (mapOpen) drawMap();
}

// ===== ループ =====
let last = performance.now();
function update(dt) {
  time += dt;
  if (started) {
    dayT += dt;
    const p = phase();
    if (p !== curPh) { curPh = p; onPhase(p); }
  }
  updEnv();
  fitView(dt * 1.5);
  if (resetArm > 0) resetArm -= dt;
  dripCool -= dt;
  if (ptr.down || ptr.inside) {
    const tx = clampMX(ptr.gx);
    mX += (tx - mX) * Math.min(1, dt * 12);
  }
  emit(dt);
  step(); step();
  updDrops(dt);
  melt();
  computeSurface(dt);
  detectT -= dt;
  if (detectT <= 0) { detectT = 0.5; detect(); checkTrestle(); }
  trCool -= dt;
  updStations(dt);
  updTrain(dt);
  layoutCars();
  updHops(dt);
  updFloats(dt);
  updAudio();
  updTut(dt);
  updQuest(dt);
  pumpTips();
  updIdle(dt);
  if (started) updWx(dt);
  updShooting(dt);
  if (started) updSea(dt);
  updFireworks(dt);
  updTrainFx(dt);
  if (started && meltGrace > 0) {
    meltGrace -= dt;
    if (meltGrace <= 0 && temp === 1) toast('☀️ 夏の日ざしで、氷が少しずつとけはじめた<br><small>❄️ にすると、とけなくなる</small>');
  }
  ptr.speed *= Math.pow(0.03, dt);
  statT -= dt;
  if (statT <= 0) { statT = 0.3; updStats(); }
  if (mapOpen) { mapT -= dt; if (mapT <= 0) { mapT = 0.5; renderMap(false); } }
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  try { update(dt); draw(); } catch (e) { /* 止まらないように */ }
  requestAnimationFrame(frame);
}

// ===== 起動 ===== は boot.js（すべてのファイルを読みこんだあとに動かす）
