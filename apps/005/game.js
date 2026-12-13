(function () {
  'use strict';

  // ===== 基本セットアップ =====
  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d');
  var muteBtn = document.getElementById('mute');
  var W = 0, H = 0, DPR = 1;
  var SLOTS = 5;
  var colW, groundY, topY, capR, PW = 0, OX = 0;
  var bgCanvas = null;

  // 表データ（色・性格・森・称号・ひとこと・コンボ・キー）は data.js
  var COLORS = HIC.COLORS;
  var SPAWN_ORDER = [2, 1, 3, 0, 4];
  // 序盤の「新しいこと」は1つずつ・6〜8秒あけて出す
  // 16せっかち → 22しずく → 30 2連 → 36おだい → 42いたずら → 50しずくの雨 → 63流れ星 → 69ヌシ
  var SPAWN_TIMES = [0, 6, 16, 30, 42];
  var RAIN_FIRST = 50, STAR_FIRST = 62, MISSION_FIRST = 36, DROP_FIRST = 22;
  var SPAWN_TYPES = ['normal', 'slow', 'hasty', 'double', 'trick'];

  // キノコの性格  b:ふくらむ時間 i:休む時間 g:伸びる量 s:得点倍率 p:声の高さ
  var TYPES = HIC.TYPES;
  var BOSS_SCALE = 1.7;
  var capBase = 30;
  function rOf(m) { return m && m.boss ? capBase * BOSS_SCALE : capBase; }

  // レベルごとの森（色合い・名前・ただよう光）
  var FORESTS = HIC.FORESTS;
  function forestOf(lv) { return FORESTS[(lv - 1) % FORESTS.length]; }
  var tint = { top: [0, 0, 0, 0], bot: [0, 0, 0, 0] };
  var motes = [];
  var TYPE_KEYS = ['normal', 'slow', 'hasty', 'double', 'trick'];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // PCなど横長の画面では遊ぶ範囲の幅に上限をつけて中央に寄せる
    // 背の高いPC画面では少し広げて迫力を出す（最大680px）
    PW = Math.min(W, Math.max(500, Math.min(680, H * 0.85)));
    OX = (W - PW) / 2;
    colW = PW / SLOTS;
    groundY = H * 0.88;
    topY = H * 0.17;
    capR = capBase = Math.min(colW * 0.42, 46 * Math.max(1, PW / 500));
    // 音ボタンも遊ぶ範囲の右上に置く（PCで画面のはじに離れないように）
    try { muteBtn.style.right = Math.round(Math.max(0, W - OX - PW) + 8) + 'px'; } catch (e) {}
    makeBg();
  }

  // +0.01 は、まんなかの列のキノコの文字を「画面中央の案内」とまちがえないための目印
  // 文字パネルの拡大率（スマホは1、PCの広い遊ぶ範囲では最大1.25倍）
  function uiScale() { return Math.max(1, Math.min(1.25, PW / 520, H / 640)); }
  function slotX(s) { return OX + colW * (s + 0.5) + 0.01; }
  function slotOf(x) { return Math.max(0, Math.min(SLOTS - 1, Math.floor((x - OX) / colW))); }

  // ===== 背景（オフスクリーンで一度だけ描く） =====
  function makeBg() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = cv.width; bgCanvas.height = cv.height;
    var b = bgCanvas.getContext('2d');
    b.setTransform(DPR, 0, 0, DPR, 0, 0);
    // 中身は bg.js。読めなかった時は単色の夜空と地面だけで止まらずに動く
    if (window.HicBg) {
      try { window.HicBg.paint(b, { W: W, H: H, OX: OX, PW: PW, topY: topY, groundY: groundY, colW: colW, SLOTS: SLOTS }); return; } catch (e) {}
    }
    b.fillStyle = '#21123f'; b.fillRect(0, 0, W, H);
    b.fillStyle = '#244a24'; b.fillRect(0, groundY, W, H - groundY);
  }

  // ===== 音（中身は audio.js。読めなかった時も止まらないよう、音なしの代わりを用意） =====
  var AUD = window.HicAudio || null;
  var DRW = window.HicDraw || null;
  var LAY = window.HicLayout || null;  // アイテムの説明文の置き場所（layout.js）
  function initAudio() { if (AUD) AUD.init(); }
  function buzz(p) { if (AUD) AUD.buzz(p); }
  function toggleMute() { if (AUD) AUD.toggleMute(); }
  function audioReady() { return !!(AUD && AUD.ready()); }
  var SND = AUD ? AUD.SND : null;
  if (!SND) {
    SND = {};
    ['hic', 'inhale', 'scare', 'perfect', 'good', 'early', 'miss', 'burst', 'level', 'over', 'sigh', 'giggle', 'fever', 'chime', 'change', 'tsura', 'drop', 'gulp', 'rain', 'rumble', 'bossHic', 'bossHit', 'bossDown', 'combo2', 'flyGet', 'flySave', 'rainStart', 'rainCatch', 'mission', 'cliff', 'star', 'wish', 'choirStart', 'choirNote', 'bravo', 'tick', 'stamp', 'rainEnd'].forEach(function (k) { SND[k] = function () {}; });
  }

  // ===== ゲーム状態 =====
  var state = 'title';
  var mush = [];
  var pops = [], parts = [];
  var score = 0, combo = 0, maxCombo = 0, lives = 3, elapsed = 0, level = 1, cured = 0, perfects = 0;
  var spawnIdx = 0, shake = 0, overT = 0, overSkip = 0, flash = 0, newBest = false;
  var perfStreak = 0, fever = 0, fevers = 0, dodged = 0, fooled = 0;
  var burstBy = {}, seenTypes = {}, colFx = [], flies = [];
  var waves = [], bestSaid = false, bestShow = 0, gods = 0;
  var hints = {};
  // 説明文は「これまでに1回見たもの」は出さない（くり返し遊ぶ人の画面をすっきりさせる）
  var helpSeen = {};
  try { helpSeen = JSON.parse(localStorage.getItem('hic_help') || '{}') || {}; } catch (e) { helpSeen = {}; }
  if (typeof helpSeen !== 'object' || Array.isArray(helpSeen)) helpSeen = {};
  function help(k, max) {
    if (hints[k]) return false;
    hints[k] = 1;
    // 説明文は、その場面が「はじめて」の時だけ出す（2回目からは短い一言か何も出さない）
    if ((helpSeen[k] || 0) >= 1) return false;
    helpSeen[k] = (helpSeen[k] || 0) + 1;
    try { localStorage.setItem('hic_help', JSON.stringify(helpSeen)); } catch (e) {}
    return true;
  }
  // 練習で止める回数：はじめての人は2回、慣れた人は1回
  var tutNeed = 2;
  var drop = null, dropT = 18, drops = 0, slowT = 0, rainT = 0, chains = 0, saves = 0, calmAll = 0;
  var bossNext = 62, bossCount = 0, bossWins = 0, bossSaved = null, banner = null;
  var guard = 0, guardUsed = 0, rain = null, rainNext = 38, rdrops = [], rainGot = 0;
  var tut = 0, tutHits = 0, rainBest = 0;
  var cliffs = 0, flyGot = 0, lastBurst = 0;
  // 流れ星（タップで「見切りの星」：しばらくPERFECTの幅が広がる）とタイミングの記録
  var star = null, starNext = 45, wishT = 0, wishes = 0, bestGap = 99;
  var WISH_DUR = 7;
  function perfLine() { return wishT > 0 ? 0.6 : 0.78; }
  // ゲージの見た目上の位置（判定はそのまま）。黄色の範囲がゲージの約1/3以上に見えるよう、黄色の手前を詰めて描く
  function gaugePos(s) {
    var pl = perfLine(), yv = Math.max(0.36, 1 - pl), pv = 1 - yv;
    return s < pl ? (s / pl) * pv : pv + (s - pl) / (1 - pl) * yv;
  }
  var best = 0;
  // しゃっくり合唱（キノコたちが端から順番にふくらむイベント）
  var choir = null, choirNext = 85, choirs = 0, choirAll = 0, choirHitsTotal = 0;
  // 大きなイベントのあとの「静かな時間」（この時刻まではヌシ・雨・合唱を始めない）
  var quietUntil = 0;

  // ===== おだい（プレイ中に次々出るミッション） =====
  // おだい・あだ名・ヒントの表と判定は rules.js（HicRules）。ここでは「いまの記録」を渡すだけ
  // rules.js が読めなかった時は、おだい・あだ名なしでゲームだけ動かす
  var RULES = window.HicRules || { MISSIONS: [], SPECIALS: [], missionGoal: function () { return 1; }, hint: function () { return 'ヒント：ゲージが黄色になるまでガマン！'; } };
  var MISSIONS = RULES.MISSIONS;
  function stats() {
    return {
      perfects: perfects, combo: combo, cured: cured, dodged: dodged, chains: chains,
      calmSec: Math.floor(elapsed - Math.max(lastBurst, mission ? mission.at : 0)),
      drops: drops, flyGot: flyGot, cliffs: cliffs, fevers: fevers, gods: gods,
      bossWins: bossWins, bossCount: bossCount, elapsed: elapsed, maxCombo: maxCombo,
      rainBest: rainBest, saves: saves, guardUsed: guardUsed, missionsDone: missionsDone,
      revived: revived, wishes: wishes, bestGap: bestGap, choirAll: choirAll,
      fooled: fooled, earlies: earlies, whiffs: whiffs, starFirst: STAR_FIRST
    };
  }
  var mission = null, missionN = 0, missionsDone = 0, missionWait = 0, missionLast = -1;
  var revived = 0, heartT = 0, lastKill = null, overLine = '';
  var noSave = false; // リザルトの見本表示（#result）では記録を保存しない
  var earlies = 0, whiffs = 0, overHint = '';
  // スコアの移り変わり（リザルトのグラフ用）
  var hist = [], histT = 0, histMarks = [];
  function histMark(kind) { if (histMarks.length < 60) histMarks.push({ t: elapsed, s: score, k: kind }); }
  // リザルトの「次へのヒント」：いちばん多かった失敗から一言アドバイス
  function makeHint() { return RULES.hint(stats()); }
  function nextMission() {
    var cand = [];
    for (var i = 0; i < MISSIONS.length; i++) {
      if (i === missionLast) continue;
      if (MISSIONS[i].need && !seenTypes[MISSIONS[i].need]) continue;
      cand.push(i);
    }
    var idx = cand[Math.floor(Math.random() * cand.length)];
    var M = MISSIONS[idx];
    missionLast = idx;
    var goal = RULES.missionGoal(M, missionN, combo);
    var base = M.k === 'add' ? M.v(stats()) : 0;
    mission = { M: M, goal: goal, base: base, text: M.t.replace('{n}', goal), t: 0, done: false, at: elapsed };
    pop(W / 2, H * 0.3, 'おだい：' + mission.text, '#7dffcf', 16, 1.8);
    if (missionN === 0 && help('heart')) pop(W / 2, H * 0.3 + 24, '♥ おだい3個ごとにライフが1回復', '#ff8fb8', 14, 2.4);
    SND.chime();
  }
  function missionProg() {
    if (!mission) return 0;
    var v = mission.M.v(stats()) - mission.base;
    return Math.max(0, Math.min(mission.goal, v));
  }
  function updateMission(dt) {
    if (tut || state !== 'play' || !MISSIONS.length) return;
    if (!mission) {
      // 最初のおだいは36秒たってから（序盤は目の前のキノコに集中できるように）
      if (elapsed < MISSION_FIRST) return;
      missionWait -= dt;
      if (missionWait <= 0) nextMission();
      return;
    }
    mission.t += dt;
    if (!mission.done && missionProg() >= mission.goal) {
      mission.done = true;
      missionN++; missionsDone++;
      var g = Math.round(500 * missionN * (fever > 0 ? 2 : 1));
      score += g;
      pop(W / 2, H * 0.3, '★ おだい達成！ +' + g, '#7dffcf', 21, 1.8);
      sporeRain('#7dffcf', 24);
      SND.mission();
      // 3個ごとのごほうび：破裂したキノコが1本よみがえる（満タンなら+1000）
      if (missionN % 3 === 0) {
        if (lives < 3) {
          lives++; revived++; heartT = 1.6;
          pop(W / 2, H * 0.3 + 30, '♥ キノコがよみがえった！ ライフ+1', '#ff8fb8', 18, 2.0);
          setTimeout(function () { if (state === 'play') SND.flyGet(); }, 450);
        } else {
          score += 1000;
          pop(W / 2, H * 0.3 + 30, '♥ ライフ満タン！ かわりに+1000', '#ff8fb8', 17, 2.0);
        }
        sporeRain('#ff8fb8', 30);
      }
      mission = null; missionWait = 2.2;
    }
  }
  try { best = parseInt(localStorage.getItem('hic_best') || '0', 10) || 0; } catch (e) {}
  // 前回のスコア（リザルトで「前回より +○」を出すため）
  var lastScore = -1, prevScore = -1;
  try { var ls0 = localStorage.getItem('hic_last'); if (ls0 !== null) lastScore = parseInt(ls0, 10); if (!(lastScore >= 0)) lastScore = -1; } catch (e) { lastScore = -1; }
  var clock = 0;

  // ===== 称号 =====
  var RANKS = HIC.RANKS;
  var SPECIALS = RULES.SPECIALS; // あだ名の表は rules.js
  var TITLE_TOTAL = RANKS.length + SPECIALS.length;
  var owned = {};
  try { owned = JSON.parse(localStorage.getItem('hic_titles') || '{}') || {}; } catch (e) { owned = {}; }
  if (typeof owned !== 'object' || Array.isArray(owned)) owned = {};
  function ownedCount() { var n = 0; for (var k in owned) if (owned[k]) n++; return n; }
  var result = null; // { rank, specials:[{n,isNew}], rankNew, next, nextName, count }
  function makeResult() {
    var r = { rank: '', rankNew: false, specials: [], next: 0, nextName: '' };
    for (var i = 0; i < RANKS.length; i++) {
      if (score >= RANKS[i][0]) {
        r.rank = RANKS[i][1];
        if (i > 0) { r.next = RANKS[i - 1][0] - score; r.nextName = RANKS[i - 1][1]; }
        break;
      }
    }
    if (!owned[r.rank]) { owned[r.rank] = 1; r.rankNew = true; }
    var got = [], st = stats();
    for (var j = 0; j < SPECIALS.length; j++) {
      var sp = SPECIALS[j];
      var ok = false;
      try { ok = sp.c(st); } catch (e) { ok = false; }
      if (ok) { got.push({ n: sp.n, isNew: !owned[sp.n] }); owned[sp.n] = 1; }
    }
    // 新しく取ったものを先に
    got.sort(function (a, b) { return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0); });
    r.specials = got.slice(0, 3);
    r.count = ownedCount();
    try { localStorage.setItem('hic_titles', JSON.stringify(owned)); } catch (e) {}
    return r;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function idleBase() { return Math.max(1.05, 2.8 - elapsed * 0.018); }
  function buildDur() { return Math.max(0.5, 0.95 - elapsed * 0.004) * rand(0.9, 1.1); }
  // 150秒をこえると「森のざわめき」で伸びる量がじわじわ増える（1プレイが長引きすぎないように）
  // 加速には上限をつけて、極端に理不尽にはならないように（約330秒で頭打ち）
  // ヌシや合唱と「ざわめき」が重なった時は、ざわめきの上乗せを半分にする（同時に重なって理不尽にならないように）
  function growAmt() {
    var storm = Math.min(0.125, Math.max(0, elapsed - 150) * 0.0007);
    if (bossSaved || choir) storm *= 0.5;
    return 0.085 + Math.min(0.05, elapsed * 0.0005) + storm;
  }
  function tutOn() { return tut > 0 && state === 'play'; }
  // ふくらみゲージの幅。タイトルのデモと練習中は1本だけなので、黄色の範囲が見やすいよう広めに
  function gaugeW(m) {
    // 黄色の範囲が小さく見えないよう、デモ・練習では大きく。本番は列の幅に収まる範囲で広めに
    // PCの広い画面では遊ぶ範囲の約1/3まで広げて、黄色の範囲を遠目にも分かるように
    if (m.demo || tutOn()) return Math.max(capR * 2.8, 104, PW >= 500 ? PW * 0.34 : 0);
    // 本番も列の幅いっぱい近くまで広げて、3列以上でも黄色の範囲が目で追えるように
    return Math.min(colW - 6, Math.max(capR * 2.05, 70));
  }

  function makeMush(slot, demo, type) {
    return {
      slot: slot, len: 0.12, disp: 0, phase: 'idle', t: 0,
      dur: demo ? 1.2 : rand(1.0, 2.0), col: COLORS[slot], face: 'normal', faceT: 0,
      jump: 0, locked: false, born: 0, pitch: 0.8 + slot * 0.12, demo: !!demo, seed: Math.random() * 10,
      type: type || 'normal', chain: 0, feint: false, tsura: 0, undo: null
    };
  }
  function T(m) { return TYPES[m.type] || TYPES.normal; }
  function randomType() {
    var pool = [];
    for (var k in seenTypes) if (seenTypes[k]) pool.push(k);
    if (elapsed > 40) pool = TYPE_KEYS.slice();
    if (!pool.length) pool = ['normal'];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function setType(m, type) {
    m.type = type; m.chain = 0; m.feint = false;
    if (!seenTypes[type] && TYPES[type].desc) {
      seenTypes[type] = true;
      // 説明は画面中央ではなく、そのキノコの名札の下に一言で添える（中央の文字を減らす）
      if (help('t_' + type, 3)) { m.tip = TYPES[type].desc; m.tipT = 6; m.tipCol = null; }
    }
    seenTypes[type] = true;
  }
  function mushAt(slot) {
    for (var i = 0; i < mush.length; i++) if (mush[i].slot === slot) return mush[i];
    return null;
  }

  function resetGame() {
    mush = []; pops = []; parts = []; popQueue = []; calmT = 0;
    score = 0; combo = 0; maxCombo = 0; lives = 3; elapsed = 0; level = 1; cured = 0; perfects = 0;
    spawnIdx = 0; shake = 0; flash = 0; newBest = false;
    perfStreak = 0; fever = 0; fevers = 0; dodged = 0; fooled = 0;
    burstBy = {}; seenTypes = {}; colFx = []; flies = [];
    waves = []; bestSaid = false; bestShow = 0; gods = 0;
    hints = {}; drop = null; dropT = DROP_FIRST; drops = 0; slowT = 0; rainT = 0; chains = 0; saves = 0; calmAll = 0;
    bossNext = 62; bossCount = 0; bossWins = 0; bossSaved = null; banner = null;
    guard = 0; guardUsed = 0; rain = null; rainNext = RAIN_FIRST; rdrops = []; rainGot = 0;
    tut = 1; tutHits = 0; rainBest = 0; tutNeed = (helpSeen.tut || 0) >= 2 ? 1 : 2; result = null; stormSaid = false; spawnHold = 0;
    cliffs = 0; flyGot = 0; lastBurst = 0;
    star = null; starNext = STAR_FIRST; wishT = 0; wishes = 0; bestGap = 99;
    mission = null; missionN = 0; missionsDone = 0; missionWait = 3; missionLast = -1;
    revived = 0; heartT = 0; lastKill = null; overLine = ''; earlies = 0; whiffs = 0; overHint = '';
    hitStop = 0; godFlash = 0;
    choir = null; choirNext = 85; choirs = 0; choirAll = 0; choirHitsTotal = 0; quietUntil = 0;
    hist = [{ t: 0, s: 0 }]; histT = 0; histMarks = []; noSave = false;
  }

  // リザルト画面の見本（URLの最後に #result をつけて開くと、すぐリザルトを表示。記録は保存しない）
  function previewResult() {
    resetGame(); state = 'play'; tut = 0; noSave = true;
    score = 12840; elapsed = 96; level = 5; cured = 41; perfects = 22; maxCombo = 18;
    dodged = 3; fooled = 1; drops = 2; fevers = 1; bossCount = 1; bossWins = 1; gods = 2; bestGap = 0.04;
    lives = 0; lastKill = 'normal'; burstBy = { normal: 2 };
    for (var t = 1; t <= 96; t++) hist.push({ t: t, s: Math.round(12840 * Math.pow(t / 96, 1.4)) });
    histMarks = [{ t: 40, s: 3500, k: 'fever' }, { t: 70, s: 7900, k: 'boss' }, { t: 81, s: 9600, k: 'burst' }, { t: 96, s: 12840, k: 'burst' }];
    gameOver();
    overT = 3;
  }

  // ===== しゃっくり合唱 =====
  function startChoir() {
    var list = mush.slice().filter(function (m) { return m.born >= 1 && !m.boss; });
    if (list.length < 4) { choirNext = elapsed + 6; return; }
    choirs++;
    var ltr = Math.random() < 0.5;
    list.sort(function (a, b) { return ltr ? a.slot - b.slot : b.slot - a.slot; });
    var gap = Math.max(0.36, 0.6 - (choirs - 1) * 0.06);
    choir = { t: 0, n: list.length, done: 0, hits: 0, perf: 0, bd: Math.max(0.62, 0.9 - (choirs - 1) * 0.06), ltr: ltr };
    drop = null;
    for (var k = 0; k < list.length; k++) {
      var m = list[k];
      m.phase = 'idle'; m.t = 0; m.dur = 1.5 + k * gap;
      m.chain = 0; m.locked = false; m.feint = false; m.tsura = 0; m.undo = null;
      m.choir = k + 1;
    }
    banner = { t: 2.6, text: '♪ しゃっくり合唱 ♪', col: '#ffb0e0', bg: '40,10,40' };
    pop(W / 2, H * 0.3 + 40, help('choir') ? (ltr ? '左' : '右') + 'から順番にふくらむ！ リズムよく止めよう' : (ltr ? '→ 左' : '← 右') + 'から順番に！', '#ffd0ee', 14, 2.2);
    SND.choirStart();
  }
  function choirDone(m, ok) {
    if (!m.choir) return;
    var k = m.choir;
    m.choir = 0;
    if (!choir) return;
    choir.done++;
    var c = capPos(m);
    if (ok) {
      choir.hits++; choirHitsTotal++;
      SND.choirNote(k);
      pop(c.x, c.y - rOf(m) - 62, '♪', '#ffb0e0', 22, 0.8);
    } else {
      pop(c.x, c.y - rOf(m) - 62, '♭ はずれ', '#9a8aa8', 14, 0.8);
    }
    if (choir.done >= choir.n) endChoir();
  }
  function endChoir() {
    if (!choir) return;
    var h = choir.hits, n = choir.n, fv = fever > 0 ? 2 : 1;
    for (var i = 0; i < mush.length; i++) mush[i].choir = 0;
    var bonus;
    if (h >= n) {
      choirAll++;
      bonus = Math.round((800 * choirs + choir.perf * 150) * fv);
      pop(W / 2, H * 0.36, 'ブラボー！ 合唱ぜんぶ止めた！', '#ffb0e0', 21, 2.0);
      sporeRain('#ffb0e0', 40);
      for (var j = 0; j < mush.length; j++) { mush[j].face = 'relief'; mush[j].faceT = 1.2; }
      setTimeout(function () { SND.bravo(); }, 200);
    } else {
      bonus = Math.round(h * 120 * fv);
      pop(W / 2, H * 0.36, '合唱おわり ' + h + '/' + n + 'ストップ', '#ffd0ee', 18, 1.6);
      SND.chime();
    }
    score += bonus;
    if (bonus) pop(W / 2, H * 0.36 + 28, '+' + bonus + (choir.perf ? '（PERFECT ' + choir.perf + '）' : ''), '#fff', 16, 1.6);
    choir = null;
    quietUntil = elapsed + 12;
    choirNext = elapsed + rand(55, 70);
    if (Math.abs(choirNext - bossNext) < 10) choirNext = bossNext + 16;
  }
  var stormSaid = false, spawnHold = 0;
  function endTut(msg) {
    if (!tut) return;
    tut = 0;
    // 練習を2回終えた人は、次から練習が1回で終わる
    if (tutHits >= 1) {
      helpSeen.tut = (helpSeen.tut || 0) + 1;
      try { localStorage.setItem('hic_help', JSON.stringify(helpSeen)); } catch (e) {}
    }
    // 練習中のヒント文は消して、練習おわりの2行だけを見せる
    clearCenterPops();
    // 時間切れで終わった時は、直前の「ヒック！」など列の文字も消して1行だけにする
    // （成功で終わった時は PERFECT などの手ごたえを残す）
    if (!tutHits || msg === '練習おわり') pops.length = 0;
    else for (var pi = pops.length - 1; pi >= 0; pi--) if (/ヒック|にょき/.test(pops[pi].text)) pops.splice(pi, 1);
    calmT = 0;
    // 「練習おわり → 本番！」は1行・2秒だけ。その間キノコはヒックしない（文字が重ならないように）
    pop(W / 2, H * 0.36, msg + ' → 本番！', '#b6ff8a', 21, 2.0);
    calmT = 2.0;
    for (var ti = 0; ti < mush.length; ti++) {
      var tm = mush[ti];
      tm.phase = 'idle'; tm.t = 0; tm.dur = 2.3; tm.locked = false; tm.feint = false;
      // 練習で伸びたぶんはリセット（にゅっと縮む）して、本番は低い位置から落ち着いて始める
      if (tm.len > 0.12) { tm.len = 0.12; tm.face = 'relief'; tm.faceT = 1.4; }
    }
    // 次のキノコ（と性格の説明）は、練習おわりの文字が読めてから出す
    spawnHold = elapsed + 2.0;
    SND.level();
  }
  // タイトルのデモキノコが伸びてよい長さ（ゲージと「いま！」がタイトルのパネルの下に収まるように）
  function demoMaxLen() {
    var bottom = H * 0.2 + ((best > 0 || W >= 700) ? 282 : 240) * uiScale();
    var span = groundY - topY - capBase * 0.75 - 14;
    if (span <= 0) return 0.12;
    var l = (groundY - 14 - (bottom + 58 + capBase * 0.84)) / span;
    return Math.max(0.12, Math.min(0.3, l));
  }
  function setupTitle() {
    resetGame();
    mush.push(makeMush(2, true));
  }

  // 練習おわり直後など「静かに見せたい」間は、ほかの中央の案内を少し待たせる
  var calmT = 0, popQueue = [];
  function clearCenterPops() {
    for (var i = pops.length - 1; i >= 0; i--) if (pops[i].center) pops.splice(i, 1);
    popQueue.length = 0;
  }
  function flushPopQueue(dt) {
    if (calmT > 0) { calmT -= dt; return; }
    if (popQueue.length) {
      var q = popQueue.shift();
      pop(W / 2, q[1], q[2], q[3], q[4], q[5]);
      if (popQueue.length) calmT = 0.5;
    }
  }
  function pop(x, y, text, color, size, life) {
    // PCの広い画面では文字を少し大きく（スマホは1倍のまま）
    var center = Math.abs(x - W / 2) < 0.001;
    if (center && calmT > 0 && state === 'play') {
      if (popQueue.length < 2) popQueue.push([x, y, text, color, size, life]);
      return;
    }
    size = Math.round((size || 22) * uiScale());
    var np = { x: x, y: y, text: text, color: color, size: size, t: 0, life: life || 0.9, center: center };
    if (center) {
      // 画面中央の案内文は重ならないよう、空いている高さまで下にずらす
      var cs = [];
      for (var i = 0; i < pops.length; i++) if (pops[i].center && pops[i].t < pops[i].life * 0.85) cs.push(pops[i]);
      // 同時に出す中央の案内は2つまで（古いものから消す・画面の文字を減らす）
      while (cs.length >= 2) { var old = cs.shift(); var oi = pops.indexOf(old); if (oi >= 0) pops.splice(oi, 1); }
      // 列の大きな文字（パーン・PERFECTなど）ともぶつからないようにする
      for (var k = 0; k < pops.length; k++) if (!pops[k].center && pops[k].size >= 18 && pops[k].t < pops[k].life * 0.85) cs.push(pops[k]);
      // まずは、キノコの傘・顔・ゲージにもかからない高さを、元の位置に近い順にさがす
      var y0 = np.y, caps = capRects(), found = false;
      for (var d = 0; d < H * 0.6 && !found; d += 8) {
        for (var sg = 1; sg >= -1; sg -= 2) {
          var ty = y0 + d * sg;
          if (ty < topY + 30 + size * 0.75 || ty > groundY - 40) continue;
          np.y = ty;
          var ok = !popCapHit(np, caps);
          for (var j0 = 0; ok && j0 < cs.length; j0++) if (popHit(cs[j0], np)) ok = false;
          if (ok) { found = true; break; }
          if (d === 0) break;
        }
      }
      if (!found) {
        // どうしても空きがない時は、これまでどおり文字どうしが重ならない位置へ（描く時に傘の上だけうすくする）
        np.y = y0;
        for (var tries = 0; tries < 10; tries++) {
          var hit = null;
          for (var j = 0; j < cs.length; j++) if (popHit(cs[j], np)) { hit = cs[j]; break; }
          if (!hit) break;
          np.y = popY(hit) + (hit.size + size) / 2 + 8;
        }
      }
      np.y = Math.min(np.y, groundY - 40);
    } else if (size >= 18) {
      // 列の大きな文字が出たら、重なる中央の案内をその下へよける
      for (var r = 0; r < pops.length; r++) {
        var q = pops[r];
        if (q.center && popHit(q, np)) {
          // 近い側（上か下）へよける。画面の上下はみ出しは止める
          var gp = (np.size + q.size) / 2 + 8, qy = popY(q);
          var dy = qy < np.y && np.y - gp > topY + 24 ? (np.y - gp) - qy : Math.min(np.y + gp, groundY - 40) - qy;
          if (Math.abs(dy) < 1) continue;
          q.y += dy; q.sy = (q.sy || 0) - dy; // 見た目はすっと滑らせる
        }
      }
    }
    pops.push(np);
  }
  // 文字の見た目の位置（浮き上がる分を含む）とおおよその幅
  function popY(p) { return p.y - (p.t / p.life) * 30; }
  function popW(p) { return Math.min(W - 12, p.text.length * p.size * 0.92); }
  function popHit(a, b) {
    return Math.abs(popY(a) - popY(b)) < (a.size + b.size) / 2 + 6 && Math.abs(a.x - b.x) < (popW(a) + popW(b)) / 2;
  }
  // キノコの傘・顔・ゲージの範囲（中央の案内文はここをよける）
  function capRects() {
    var out = [];
    for (var i = 0; i < mush.length; i++) {
      var m = mush[i];
      if (m.born < 0.2) continue;
      // いまの位置と、これから伸び縮みして落ち着く位置の両方をよける
      var c = capPos(m), r = rOf(m);
      var ty = groundY - (14 + m.len * m.born * (groundY - topY - r * 0.75 - 14));
      var ya = Math.min(c.y, ty), yb = Math.max(c.y, ty);
      out.push({ x0: c.x - r * 1.3, x1: c.x + r * 1.3, y0: ya - r * 0.9 - 42, y1: yb + r * (m.boss ? 0.9 : 0.6) + 12, g: m.phase === 'build' });
    }
    return out;
  }
  // 文字（浮き上がる分も含む）が傘にかかるか
  function popCapHit(p, caps, now) {
    var w = popW(p) / 2, yy = popY(p) + (p.sy || 0);
    var t0 = yy - p.size * 0.75 - (!now && p.t < p.life ? (1 - p.t / p.life) * 30 : 0), t1 = yy + p.size * 0.3;
    for (var i = 0; i < caps.length; i++) {
      var c = caps[i];
      if (p.x + w > c.x0 && p.x - w < c.x1 && t1 > c.y0 && t0 < c.y1) return true;
    }
    return false;
  }
  // スマホの描画負荷対策：胞子と光の粒は同時に出す数に上限をつける
  // （小さい画面は粒を少なめに。上限に達したら新しい粒は出さない）
  function partMax() { return W * H < 500000 ? 180 : 260; }
  function addFly(o) { if (flies.length < 70) flies.push(o); }
  function spores(x, y, color, n, spd) {
    n = Math.min(n, partMax() - parts.length);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(0.3, 1) * spd;
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, r: rand(2, 5), color: color, t: 0, life: rand(0.6, 1.3), g: 300 });
    }
  }
  function sporeRain(color, n) {
    n = Math.min(n, partMax() - parts.length);
    for (var i = 0; i < n; i++) {
      parts.push({ x: rand(0, W), y: rand(-H * 0.3, topY), vx: rand(-15, 15), vy: rand(30, 70), r: rand(1.5, 3.5), color: Math.random() < 0.5 ? color : '#fff6d8', t: 0, life: rand(2.2, 3.5), g: 6, sw: rand(0, 6) });
    }
  }

  function capPos(m) {
    var stem = 14 + m.disp * (groundY - topY - rOf(m) * 0.75 - 14);
    return { x: slotX(m.slot), y: groundY - stem };
  }

  // ===== 更新 =====
  function update(dt) {
    clock += dt;
    if (CROWD) CROWD.update(dt);
    if (state === 'play') {
      elapsed += dt;
      histT += dt;
      if (histT >= 1) { histT = 0; if (hist.length < 600) hist.push({ t: elapsed, s: score }); }
      var nl = 1 + Math.floor(elapsed / 20);
      if (nl > level) {
        level = nl;
        pop(W / 2, H * 0.42, 'LV' + level + ' しゃっくり加速！', '#ffe14d', 26, 1.6);
        pop(W / 2, H * 0.42 + 26, '〜 ' + forestOf(level).name + ' 〜', forestOf(level).mote, 16, 1.8);
        SND.level();
        // 性格チェンジはLV4（60秒）から（序盤は新しい性格の紹介と重ねない）
        if (level >= 4) personalityChange();
      }
      // 森のヌシ（ボス）
      // 大きなイベント（ヌシ・雨・合唱）が終わったあとは12秒あけて、続けて起きて忙しくならないように
      if (elapsed >= bossNext && !bossSaved && !rain && !choir) {
        if (elapsed < quietUntil) bossNext = quietUntil; else startBoss();
      }
      if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
      // ボーナスタイム「しずくの雨」
      if (!rain && elapsed >= rainNext) {
        if (bossSaved || choir || elapsed < 8) rainNext = elapsed + 6;
        else if (elapsed < quietUntil) rainNext = quietUntil;
        else startRain();
      }
      // しゃっくり合唱
      if (choir) {
        choir.t += dt;
        if (choir.t > 14) endChoir();
      } else if (elapsed >= choirNext && !tut) {
        if (rain || bossSaved || Math.abs(bossNext - elapsed) < 8) choirNext = elapsed + 6;
        else if (elapsed < quietUntil) choirNext = quietUntil;
        else startChoir();
      }
      if (rain) updateRain(dt);
      if (tut && elapsed >= 13) endTut('練習おわり');
      flushPopQueue(dt);
      updateMission(dt);
      if (!stormSaid && elapsed >= 150) {
        stormSaid = true;
        banner = { t: 2.6, text: '森がざわめきはじめた…', col: '#ff8fa3', bg: '40,0,20' };
        pop(W / 2, H * 0.3 + 40, 'ヒックで伸びる量が増えていく！', '#ffb0c0', 13, 2.4);
        SND.rumble();
      }
      while (spawnIdx < SPAWN_TIMES.length && elapsed >= SPAWN_TIMES[spawnIdx] && elapsed >= spawnHold && !(tut && spawnIdx >= 1)) {
        var s = SPAWN_ORDER[spawnIdx];
        var nm = makeMush(s, false, 'normal');
        // 最初の1本はすぐにふくらみ始める（待ち時間を短く）
        if (spawnIdx === 0) nm.dur = 0.6;
        mush.push(nm);
        setType(nm, SPAWN_TYPES[spawnIdx]);
        if (spawnIdx > 0) {
          // 「にょき！」は育ち切った傘よりさらに上に出す（傘に重ねない）
          var ny = groundY - (14 + nm.len * (groundY - topY - capR * 0.75 - 14)) - capR - 30;
          pop(slotX(s), ny, 'にょき！', '#b6ff8a', 18, 1.0);
          spawnHold = elapsed + 1.2;
        }
        spawnIdx++;
        if (spawnIdx > 1) break;
      }
      if (fever > 0) {
        fever -= dt;
        if (Math.random() < dt * 14) addFly({ x: rand(0, W), y: rand(topY, groundY), vx: rand(-20, 20), vy: rand(-40, -10), t: 0, life: rand(1.2, 2.4), ph: rand(0, 6) });
        if (fever <= 0) { fever = 0; pop(W / 2, H * 0.42, '森の光がおさまった', '#ffe9a8', 18, 1.2); }
      }
      // 森のしずく（お助けアイテム）
      if (!drop) {
        if (!rain) dropT -= dt;
        if (dropT <= 0 && elapsed > 12 && !rain && !choir) {
          // 2回目以降はホタルが来ることも
          // ホタルはしずくの雨のあと（約57秒〜）から。序盤はしずくだけ覚えればよいように
          var isFly = elapsed > RAIN_FIRST + 7 && guard < 3 && Math.random() < 0.45;
          // しずくは列と列のあいだに落として、キノコの傘に重なりにくく
          var dx = isFly ? OX + rand(PW * 0.15, PW * 0.85) : OX + colW * (1 + Math.floor(Math.random() * 4));
          drop = { kind: isFly ? 'fly' : 'drop', x: dx, y: topY - 10, t: 0, vy: H * (isFly ? 0.075 : 0.1), ph: rand(0, 6) };
          dropT = rand(16, 24);
          // 説明は画面中央ではなく、アイテムのすぐ下に小さく添える（中央の文字を減らす）
          if (isFly) {
            SND.flyGet();
            // 説明は初めての時だけ1行。2回目からは文字なし（光とアイコンだけ）
            drop.first = help('fly', 3);
          } else {
            SND.drop();
            drop.first = help('drop', 3);
          }
        }
      } else {
        drop.t += dt; drop.y += drop.vy * dt;
        if (drop.kind === 'fly') {
          drop.x += Math.cos(clock * 1.7 + drop.ph) * 90 * dt;
          drop.x = Math.max(OX + 24, Math.min(OX + PW - 24, drop.x));
          drop.y += Math.sin(clock * 3.1 + drop.ph) * 30 * dt;
        } else drop.x += Math.sin(clock * 2 + drop.ph) * 0.4;
        if (drop.y > groundY - 6) {
          if (drop.kind === 'fly') {
            pop(drop.x, groundY - 30, 'ホタルは帰っていった…', '#fff38a', 13, 0.9);
          } else {
            spores(drop.x, groundY - 4, '#8ad8ff', 10, 120);
            pop(drop.x, groundY - 30, 'ぴちゃん…', '#8ad8ff', 14, 0.8);
          }
          drop = null;
        }
      }
      if (rainT > 0) rainT -= dt;
      if (calmAll > 0) calmAll -= dt;
      updateStar(dt);
    }
    if (state === 'over') { var pOT = overT; overT += dt; overFx(pOT, overT); }
    // 森の色をなめらかに変える
    var fo = forestOf(state === 'title' ? 1 : level), tk = Math.min(1, dt * 1.2);
    for (var ti = 0; ti < 4; ti++) {
      tint.top[ti] += (fo.top[ti] - tint.top[ti]) * tk;
      tint.bot[ti] += (fo.bot[ti] - tint.bot[ti]) * tk;
    }
    if (motes.length < 26 && Math.random() < dt * 6) motes.push({ x: rand(0, W), y: rand(H * 0.3, groundY), vy: rand(-18, -6), t: 0, life: rand(3, 6), ph: rand(0, 6), col: fo.mote });
    for (var mo = motes.length - 1; mo >= 0; mo--) {
      var mt = motes[mo]; mt.t += dt; mt.y += mt.vy * dt; mt.x += Math.sin(clock * 0.8 + mt.ph) * 0.3;
      if (mt.t > mt.life) motes.splice(mo, 1);
    }
    for (var fl = flies.length - 1; fl >= 0; fl--) {
      var fy = flies[fl]; fy.t += dt; fy.x += fy.vx * dt + Math.sin(clock * 3 + fy.ph) * 0.4; fy.y += fy.vy * dt;
      if (fy.t > fy.life) flies.splice(fl, 1);
    }
    for (var cf = colFx.length - 1; cf >= 0; cf--) { colFx[cf].t += dt; if (colFx[cf].t > 0.3) colFx.splice(cf, 1); }
    for (var wv = waves.length - 1; wv >= 0; wv--) { waves[wv].t += dt; if (waves[wv].t > waves[wv].life) waves.splice(wv, 1); }
    // プレイ中にベスト記録をこえた瞬間をお祝い（1プレイ1回）
    if (state === 'play' && !bestSaid && best > 0 && score > best) {
      bestSaid = true; bestShow = 1.6;
      pop(W / 2, H * 0.24, '★ ベスト記録 こえた！ ★', '#ffe14d', 20, 1.8);
      sporeRain('#ffe14d', 26);
      SND.fever();
    }
    if (bestShow > 0) bestShow -= dt;
    if (heartT > 0) heartT -= dt;

    for (var i = 0; i < mush.length; i++) {
      var m = mush[i];
      m.born = Math.min(1, m.born + dt * 2.5);
      if (state !== 'over') m.t += dt;
      m.faceT -= dt;
      if (m.tsura > 0) m.tsura -= dt;
      if (m.tipT > 0) m.tipT -= dt;
      if (m.faceT <= 0 && m.face !== 'normal') {
        if (m.face === 'shock') { m.face = 'relief'; m.faceT = 0.6; }
        else m.face = 'normal';
      }
      if (state !== 'over' && !rain) {
        if (m.phase === 'idle' && m.t >= m.dur) {
          m.phase = 'build'; m.t = 0; m.locked = false;
          m.feint = !m.demo && ((m.type === 'trick' && Math.random() < 0.45) || (m.boss && bossCount >= 2 && Math.random() < 0.25));
          m.dur = m.demo ? 1.5 : Math.max(0.42, buildDur() * T(m).b * (m.chain ? 0.75 : 1) * (m.boss ? rand(0.65, 1.4) : 1));
          if (tutOn() && !m.demo) m.dur *= 1.7;
          // 合唱中はフェイントなし・同じ長さでリズムよく
          if (m.choir && choir) { m.feint = false; m.dur = choir.bd; }
          if (state === 'play') SND.inhale(m.pitch * T(m).p, m.dur);
        } else if (m.phase === 'build' && m.t >= m.dur) {
          if (m.feint) feintEnd(m);
          else if (guard > 0 && state === 'play' && !m.demo) guardStop(m);
          else hiccup(m);
        } else if (m.phase === 'calm' && m.t >= m.dur) {
          m.phase = 'idle'; m.t = 0; m.dur = rand(0.5, 1.2) * idleBase() * T(m).i;
          if (tutOn() && !m.demo) m.dur = Math.min(m.dur, rand(0.8, 1.2));
        }
      }
      m.disp += (m.len * m.born - m.disp) * Math.min(1, dt * 9);
      m.jump *= Math.pow(0.02, dt);
    }

    for (var p = pops.length - 1; p >= 0; p--) {
      pops[p].t += dt;
      if (pops[p].sy) { pops[p].sy *= Math.exp(-dt * 14); if (Math.abs(pops[p].sy) < 0.5) pops[p].sy = 0; }
      if (pops[p].t > pops[p].life) pops.splice(p, 1);
    }
    for (var q = parts.length - 1; q >= 0; q--) {
      var pt = parts[q]; pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.g * dt; pt.vx *= 0.99;
      if (pt.sw !== undefined) pt.x += Math.sin(clock * 2 + pt.sw) * 0.5;
      if (pt.t > pt.life) parts.splice(q, 1);
    }
    shake *= Math.pow(0.01, dt);
    flash = Math.max(0, flash - dt * 3);
  }

  function hiccup(m) {
    var c = capPos(m);
    m.phase = 'idle'; m.t = 0; m.dur = rand(0.6, 1.4) * idleBase();
    m.jump = 1; m.face = 'hic'; m.faceT = 0.35;
    if (m.demo) {
      // タイトルのデモ：パネルにかからない高さまでしか伸びない
      m.len += 0.05; if (m.len > demoMaxLen()) m.len = 0.06;
      pop(c.x, c.y - capR - 10, 'ヒック！', '#fff', 22, 0.7);
      if (audioReady() && state === 'title') SND.hic(m.pitch);
      return;
    }
    var grow = growAmt() * T(m).g;
    if (tutOn()) {
      grow *= 0.5;
      m.dur = Math.min(m.dur, rand(0.9, 1.3));
      pop(W / 2, H * 0.44, 'ゲージが黄色のうちにタップしよう', '#ffe14d', 15, 1.4);
    }
    // ギリギリ救済用（ヒック直後の一瞬ならタップを間に合ったことにする）
    m.undo = m.locked ? null : { t: clock, grow: grow, combo: combo, streak: perfStreak, chain: m.chain, choirK: m.choir || 0 };
    m.len += grow;
    m.dur *= T(m).i;
    if (m.boss) {
      // ヌシのヒックは地響き：まわりのキノコもちょっと伸びる
      SND.bossHic();
      shake = Math.max(shake, 9);
      pop(c.x, c.y - rOf(m) - 14, 'ヒッッック！！', '#ffd166', 30, 0.9);
      for (var bi = 0; bi < mush.length; bi++) {
        var o = mush[bi];
        if (o === m || o.born < 1) continue;
        o.len += 0.025; o.jump = 0.7; o.face = 'shock'; o.faceT = 0.3;
        if (o.len >= 1) burst(o);
        if (state === 'over') return;
      }
    } else {
      SND.hic(m.pitch * T(m).p);
      // 傘がはねる分だけ上に出す（傘と重ならないように）
      // 天井近くまで伸びている時は、ツタや札とぶつからないよう傘の下に出す
      var hy = c.y - rOf(m) - 24;
      if (hy < topY + 30) hy = c.y + rOf(m) * 0.6 + 26;
      // このヒックで破裂する時は「パーン！！」だけを出す（文字の重なり防止）
      // 列の幅に収まる大きさにする（4〜5本並んでも、となりのゲージにかからない）
      if (m.len < 1) pop(c.x, hy, 'ヒック！', '#fff', Math.max(15, Math.min(22, colW * 0.95 / 4 / uiScale())), 0.7);
    }
    var wasChoir = !!m.choir;
    if (wasChoir) choirDone(m, false);
    if (m.type === 'double' && !wasChoir) {
      if (m.chain === 0) {
        m.chain = 1; m.dur = 0.22;
        pop(c.x, c.y - capR - 34, 'もう1回くる！', '#7ad8ff', 15, 0.8);
      } else m.chain = 0;
    }
    if (combo > 0) combo = 0;
    perfStreak = 0;
    if (m.len >= 1) { m.undo = null; burst(m); return; }
    // つられしゃっくり：となりのキノコが釣られる（序盤の情報を減らすため、いたずら・しずくの雨の紹介がすんだ58秒から）
    if (elapsed >= RAIN_FIRST + 8 && Math.random() < Math.min(0.55, 0.05 + level * 0.07)) {
      var nbs = [];
      for (var d = -1; d <= 1; d += 2) {
        var nb = mushAt(m.slot + d);
        if (nb && nb.phase === 'idle' && nb.born >= 1 && nb.dur - nb.t > 0.5 && !nb.choir && !choir) nbs.push(nb);
      }
      if (nbs.length) {
        var n = nbs[Math.floor(Math.random() * nbs.length)];
        n.dur = n.t + 0.45; n.tsura = 0.7;
        var nc = capPos(n);
        pop(nc.x, nc.y - capR - 12, 'つられ…!?', '#ffb0e0', 15, 0.7);
        // 説明は名札の下の一言だけ（画面中央には出さない）
        if (help('tsura')) { n.tip = 'つられた！並んだらPERFECTで両方止まる'; n.tipT = 6; n.tipCol = '#ffb0e0'; }
        setTimeout(function () { SND.tsura(n.pitch); }, 90);
      }
    }
  }

  function feintEnd(m) {
    var c = capPos(m);
    m.phase = 'idle'; m.t = 0; m.dur = rand(0.6, 1.3) * idleBase();
    m.face = 'smug'; m.faceT = 0.7; m.jump = -0.2;
    if (!m.locked) {
      dodged++;
      var g = Math.round(80 * mult() * (fever > 0 ? 2 : 1));
      score += g;
      pop(c.x, c.y - rOf(m) - 14, 'ふぅ〜(うそ) 見切り+' + g, '#d69aff', 15, 1.0);
      SND.sigh(); SND.chime();
    } else {
      pop(c.x, c.y - rOf(m) - 14, 'ふぅ〜', '#d69aff', 16, 0.8);
      SND.sigh();
    }
  }

  function personalityChange() {
    var cand = [];
    for (var i = 0; i < mush.length; i++) if (mush[i].phase !== 'build' && mush[i].born >= 1 && !mush[i].boss) cand.push(mush[i]);
    if (!cand.length) return;
    var m = cand[Math.floor(Math.random() * cand.length)];
    // まだ登場していない性格には変えない（新しい性格は「にょき！」で1つずつ紹介する）
    var pool = TYPE_KEYS.slice(1).filter(function (k) { return k !== m.type && seenTypes[k]; });
    if (!pool.length) pool = TYPE_KEYS.slice(1).filter(function (k) { return k !== m.type; });
    var nt = pool[Math.floor(Math.random() * pool.length)];
    setType(m, nt);
    var c = capPos(m);
    spores(c.x, c.y, TYPES[nt].col, 18, 200);
    pop(c.x, c.y - capR - 30, '性格チェンジ→' + TYPES[nt].name, TYPES[nt].col, 15, 1.5);
    m.jump = 0.8; m.face = 'shock'; m.faceT = 0.3;
    setTimeout(function () { SND.change(); }, 350);
  }

  function burst(m) {
    var c = capPos(m);
    spores(c.x, c.y, m.col.cap, 40, 380);
    spores(c.x, c.y, '#fff6d8', 20, 260);
    // この列に出ていた小さな文字（ヒック！など）は消して「パーン！！」を主役に
    for (var pi = pops.length - 1; pi >= 0; pi--) if (!pops[pi].center && Math.abs(pops[pi].x - c.x) < capR * 1.6) pops.splice(pi, 1);
    pop(c.x, Math.max(topY + 40, c.y), 'パーン！！', '#ff5a5a', 34, 1.2);
    SND.burst(); SND.rain();
    buzz([120, 50, 60]);
    shake = 14; flash = 0.6;
    slowT = 0.55; rainT = 2.5;
    sporeRain(m.col.cap, 60);
    m.undo = null; m.tsura = 0;
    if (m.choir) choirDone(m, false);
    lives--; lastBurst = elapsed; lastKill = m.type;
    crowdReact('scare', lives <= 0 ? 'おつかれ〜…' : lives === 1 ? 'あと1本！' : 'あぁっ…');
    histMark('burst');
    burstBy[m.type] = (burstBy[m.type] || 0) + 1;
    m.len = 0.12; m.disp = 0; m.born = 0; m.phase = 'calm'; m.t = 0; m.dur = 1.6; m.face = 'normal';
    combo = 0; perfStreak = 0;
    if (lives <= 0) { gameOver(); return; }
    if (lives === 1) pop(W / 2, H * 0.5, 'ラスト1本！', '#ff7a8a', 26, 1.4);
    // 破裂の音にみんなびっくりして、休み中のキノコは少しだけ長く休む（連続破裂の立て直し用）
    for (var bi = 0; bi < mush.length; bi++) {
      var ob = mush[bi];
      if (ob !== m && ob.phase === 'idle' && !ob.choir && !ob.demo) ob.dur += 0.7;
    }
    if (m.boss) {
      pop(W / 2, H * 0.34, 'ヌシは森の奥へ帰っていった…', '#ffd166', 17, 2.0);
      endBoss(m, false);
      return;
    }
    setType(m, randomType());
  }

  // ===== 森のヌシ（ボス） =====
  function startBoss() {
    var idx = -1;
    for (var i = 0; i < mush.length; i++) if (mush[i].slot === 2) idx = i;
    if (idx < 0) { bossNext = elapsed + 5; return; }
    var old = mush[idx];
    bossCount++;
    bossSaved = { type: old.type === 'boss' ? 'normal' : old.type };
    var b = makeMush(2, false, 'boss');
    b.boss = true; b.len = 0.18; b.born = 0; b.phase = 'calm'; b.dur = 1.8; b.t = 0;
    b.hp = b.maxHp = Math.min(6, 2 + bossCount); b.pitch = 0.55;
    b.col = { cap: '#c9a227', dark: '#6b4a12' };
    mush[idx] = b;
    spores(slotX(2), groundY - 10, '#ffd166', 30, 260);
    shake = 16; banner = { t: 2.6, text: '森のヌシ あらわる！', col: '#ffd166', bg: '30,15,0' };
    SND.rumble();
    pop(W / 2, H * 0.3, 'ゴゴゴゴ…', '#ffd166', 26, 1.6);
    pop(W / 2, H * 0.3 + 30, 'まんなかの列で' + b.hp + '回止めると撃退！', '#fff3c4', 15, 3.0);
    if (help('boss')) pop(W / 2, H * 0.3 + 52, 'ヒックは地響き。みんな少し伸びる', '#fff3c4', 14, 3.0);
  }
  function bossHit(m, perf) {
    m.hp--;
    var c = capPos(m);
    SND.bossHit();
    shake = Math.max(shake, 5);
    spores(c.x, c.y, '#ffd166', 16, 240);
    if (m.hp > 0) {
      pop(c.x, c.y - rOf(m) - 44, 'ヌシ のこり' + m.hp, '#ffd166', 17, 1.0);
      return;
    }
    // 撃退！
    bossWins++;
    var g = Math.round(1500 * bossCount * (fever > 0 ? 2 : 1));
    score += g;
    pop(W / 2, H * 0.32, '森のヌシのしゃっくりが止まった！', '#ffd166', 19, 2.2);
    pop(W / 2, H * 0.32 + 28, '+' + g, '#fff', 24, 1.6);
    spores(c.x, c.y, '#ffd166', 50, 420);
    spores(c.x, c.y, '#fff6d8', 30, 300);
    sporeRain('#ffd166', 50);
    for (var i = 0; i < mush.length; i++) {
      var o = mush[i];
      if (o === m) continue;
      o.len = Math.max(0.08, o.len - 0.1); o.face = 'relief'; o.faceT = 1.2;
    }
    flash = 0;
    SND.bossDown();
    endBoss(m, true);
  }
  function endBoss(m, won) {
    quietUntil = elapsed + 12;
    var idx = mush.indexOf(m);
    var type = bossSaved ? bossSaved.type : 'normal';
    bossSaved = null;
    bossNext = elapsed + (won ? 50 : 45);
    if (won) { histMark('boss'); hitStop = Math.max(hitStop, 0.16); godFlash = 0.35; crowdReact('big', 'ヌシに勝った!!'); }
    if (idx < 0) return;
    var n = makeMush(2, false, type);
    n.born = 0; n.phase = 'calm'; n.dur = won ? 1.2 : 1.8; n.t = 0;
    if (won) { n.face = 'relief'; n.faceT = 1.5; }
    mush[idx] = n;
  }

  // リザルトの見出し：最後に破裂したキノコやプレイ内容でひとことが変わる
  var OVER_LINES = HIC.OVER_LINES;
  function makeOverLine() {
    if (elapsed < 25) return '一瞬の夢だった…ヒック';
    if (score >= 30000) return '森じゅうが あなたの「わっ！」に感動した';
    if (elapsed >= 240) return '長いこと見守ってくれて…ヒック、ありがとう';
    var L = OVER_LINES[lastKill] || OVER_LINES.normal;
    return L[Math.floor(Math.random() * L.length)];
  }

  // リザルトの手ごたえ：スコアのカウントアップ音・称号とあだ名の「ドン！」
  function overFx(a, b) {
    if (score > 0 && b >= 0.5 && a < 1.4) {
      var i0 = Math.floor((a - 0.5) / 0.07), i1 = Math.floor((Math.min(b, 1.4) - 0.5) / 0.07);
      if (i1 > i0 && i1 >= 0) SND.tick(Math.min(1, (b - 0.5) / 0.9));
    }
    if (a < 1.4 && b >= 1.4 && score > 0) SND.tick(1.2);
    // 称号のスタンプが着地（1.7秒）
    if (a < 1.7 && b >= 1.7) { SND.stamp(1); shake = Math.max(shake, 7); buzz(25); }
    var R = result;
    if (R && R.specials) {
      for (var si = 0; si < R.specials.length; si++) {
        var land = 1.9 + si * 0.35 + 0.2;
        if (a < land && b >= land) { SND.stamp(0.6); shake = Math.max(shake, 4); }
      }
    }
  }
  // ベスト更新時にリザルトの上に降る紙ふぶき（状態を持たず、時間から位置を計算）
  // 描画の小さな部品（紙ふぶき・指・ライフ印・ホタル・スコアグラフ）は draw.js（DRW）
  function drawConfetti(t) { if (DRW) DRW.confetti(ctx, W, H, t); }

  function gameOver() {
    state = 'over'; overT = 0; overSkip = 0; fever = 0; tut = 0; star = null; wishT = 0; choir = null;
    hist.push({ t: elapsed, s: score });
    for (var ci = 0; ci < mush.length; ci++) mush[ci].choir = 0;
    if (score > best && !noSave) {
      best = score; newBest = true;
      try { localStorage.setItem('hic_best', String(best)); } catch (e) {}
    }
    prevScore = lastScore;
    if (!noSave) {
      lastScore = score;
      try { localStorage.setItem('hic_last', String(score)); } catch (e) {}
    }
    var ownedBak = noSave ? JSON.stringify(owned) : null;
    result = makeResult();
    if (ownedBak) { try { owned = JSON.parse(ownedBak); localStorage.setItem('hic_titles', ownedBak); } catch (e) {} }
    overLine = makeOverLine();
    overHint = makeHint();
    buzz([80, 60, 200]);
    var anyNew = result.rankNew;
    for (var ri = 0; ri < result.specials.length; ri++) if (result.specials[ri].isNew) anyNew = true;
    if (anyNew) setTimeout(function () { if (state === 'over') SND.flyGet(); }, 2000);
    setTimeout(function () { SND.over(); }, 400);
    setTimeout(function () { if (state === 'over') { if (newBest) SND.fever(); else SND.chime(); } }, 1500);
  }

  function tapSlot(slot) {
    var m = mushAt(slot);
    if (!m || m.born < 0.8) return;
    var c0 = combo;
    var c = capPos(m);
    var fv = fever > 0 ? 2 : 1;
    var res = 'none';
    var late = m.phase === 'idle' && m.undo && clock - m.undo.t < 0.1;
    if (late) {
      // ヒック直後0.1秒以内 → ギリギリ間に合ったことにする
      m.len = Math.max(0.08, m.len - m.undo.grow);
      // 合唱中なら「はずれ」を取り消して成功にする
      if (m.undo.choirK && choir && choir.done > 0) { m.choir = m.undo.choirK; choir.done--; }
      combo = m.undo.combo; perfStreak = m.undo.streak; m.chain = m.undo.chain; m.undo = null;
      res = 'perfect';
      perfectHit(m, c, fv, true);
    } else if (m.phase === 'build') {
      if (m.locked) return;
      var p = m.t / m.dur;
      if (m.feint) {
        // いたずらキノコにだまされた
        res = 'bad'; combo = 0; perfStreak = 0; fooled++;
        m.len += 0.05; m.locked = true; m.face = 'smug'; m.faceT = 0.8; m.jump = 0.4;
        pop(c.x, c.y - rOf(m) - 20, 'だまされた〜！', '#d69aff', 20, 1.0);
        SND.giggle();
        if (m.len >= 1) burst(m);
      } else if (p >= perfLine()) {
        res = 'perfect';
        perfectHit(m, c, fv, false);
      } else if (p >= 0.45) {
        res = 'good';
        combo++; cured++; perfStreak = 0;
        var g2 = Math.round(100 * mult() * T(m).s * fv * (m.chain ? 1.5 : 1));
        score += g2;
        m.len = Math.max(0.08, m.len - 0.07);
        pop(c.x, c.y - rOf(m) - 20, 'わっ! GOOD', '#8af0ff', 22, 0.9);
        pop(c.x, c.y - rOf(m) + 8, '+' + g2 + '（' + Math.max(0, m.dur - m.t).toFixed(2) + '秒前）', '#e0f8ff', 14, 0.9);
        spores(c.x, c.y, '#8af0ff', 8, 160);
        wave(c.x, c.y, '138,240,255', false);
        SND.scare(); SND.good();
        calm(m);
        if (m.boss) bossHit(m, false);
      } else {
        res = 'bad';
        m.locked = true; combo = 0; perfStreak = 0;
        m.face = 'tongue'; m.faceT = m.dur - m.t;
        pop(c.x, c.y - rOf(m) - 20, 'はやい！', '#ff9a6b', 22, 0.8);
        SND.early(); earlies++; buzz(30);
      }
    } else if (m.phase === 'idle') {
      res = 'bad';
      combo = 0; perfStreak = 0;
      m.len += 0.04; m.jump = 0.5; m.face = 'hic'; m.faceT = 0.3;
      pop(c.x, c.y - rOf(m) - 20, 'ヒッ!? (おどろき損)', '#ff9a6b', 16, 0.8);
      SND.miss(); whiffs++; buzz(30);
      if (m.len >= 1) burst(m);
    }
    colFx.push({ slot: slot, t: 0, res: res });
    if (combo > maxCombo) maxCombo = combo;
    comboCheck(c0);
    if (tutOn()) {
      if (res === 'perfect' || res === 'good') {
        tutHits++;
        if (tutHits >= tutNeed) endTut(res === 'perfect' ? 'カンペキ！練習おわり' : 'いいね！練習おわり');
        else pop(W / 2, H * 0.44, res === 'perfect' ? 'その調子！ ギリギリほど高得点' : 'OK！ もっとギリギリだとPERFECT', '#b6ff8a', 15, 1.4);
      } else if (res === 'bad' && m.phase === 'build') {
        pop(W / 2, H * 0.44, 'まだ早い！ 黄色になるまでガマン', '#ff9a6b', 15, 1.4);
      } else if (res === 'bad') {
        pop(W / 2, H * 0.44, 'ふくらんでない時はさわらないで', '#ff9a6b', 15, 1.4);
      }
    }
  }

  // コンボの節目のごほうび／コンボがとぎれた時のひとこと
  var COMBO_MS = HIC.COMBO_MS;
  var COMBO_TXT = HIC.COMBO_TXT;
  function comboCheck(c0) {
    if (state !== 'play') return;
    for (var i = 0; i < COMBO_MS.length; i++) {
      var ms = COMBO_MS[i];
      if (c0 < ms && combo >= ms) {
        var b = ms * 30;
        score += b;
        pop(W / 2, H * 0.36, COMBO_TXT[i], '#ffd166', 24, 1.6);
        pop(W / 2, H * 0.36 + 28, 'コンボボーナス +' + b, '#fff', 16, 1.4);
        sporeRain('#ffd166', 10 + i * 6);
        crowdReact('big', ms + 'コンボ!!');
        shake = Math.max(shake, 4 + i * 2);
        SND.level(); setTimeout(function () { SND.chime(); }, 260);
      }
    }
    if (c0 >= 10 && combo === 0) {
      pop(W / 2, H * 0.36, c0 + 'コンボでとぎれた…', '#ff9a6b', 18, 1.3);
      SND.sigh();
    }
  }

  function perfectHit(m, c, fv, late) {
    combo++; perfects++; cured++; perfStreak++;
    if (late) saves++;
    crowdReact('cheer');
    if (m.choir && choir) choir.perf++;
    var bonus = m.chain ? 1.5 : 1;
    var gain = Math.round(300 * mult() * T(m).s * fv * bonus);
    score += gain;
    // 崖っぷちセーブ：破裂寸前（8割以上）のキノコをPERFECTで止めると大きく縮んでボーナス
    var cliff = m.len >= 0.8;
    m.len = Math.max(0.08, m.len - (cliff ? 0.24 : 0.15));
    if (cliff) {
      cliffs++;
      var cb = Math.round(400 * fv);
      score += cb;
      crowdReact('big', 'あぶなーい!!');
      pop(c.x, c.y - rOf(m) - 46, '崖っぷちセーブ!! +' + cb, '#ff7ad9', 17, 1.2);
      spores(c.x, c.y, '#ff7ad9', 18, 280);
      shake = Math.max(shake, 5);
      hitStop = Math.max(hitStop, 0.09);
      SND.cliff();
      if (help('cliff')) { pop(W / 2, H * 0.3, '破裂寸前をPERFECTで止めると大ボーナス！', '#ff9ae0', 14, 2.4); }
    }
    var label = late ? 'ギリギリ!! PERFECT' : m.chain ? '2連ストップ!! PERFECT' : 'わっ!! PERFECT';
    pop(c.x, c.y - rOf(m) - 20, label, late ? '#ffb347' : '#ffe14d', (late || m.chain) ? 20 : 24, 1.0);
    // 得点とタイミングは1行にまとめる（傘のまわりの文字を減らす）
    if (late) pop(c.x, c.y - rOf(m) + 8, '+' + gain + '（ヒックと同時）', '#ffd08a', 14, 0.9);
    else {
      var gap = Math.max(0, m.dur - m.t);
      if (gap < bestGap) bestGap = gap;
      if (gap <= 0.05) {
        // 神タイミング：ヒックの0.05秒前以内は追加ボーナス
        gods++;
        hitStop = Math.max(hitStop, 0.07);
        godFlash = 0.35;
        var gb = Math.round(150 * fv);
        score += gb;
        pop(c.x, c.y - rOf(m) + 8, '+' + (gain + gb) + ' 神タイミング！', '#ffe14d', 15, 1.0);
        if (help('god')) { pop(W / 2, H * 0.3, 'ヒックの0.05秒前以内は「神タイミング」！', '#ffe14d', 14, 2.4); }
      } else pop(c.x, c.y - rOf(m) + 8, '+' + gain + '（' + gap.toFixed(2) + '秒前）', '#fff', 14, 0.9);
    }
    spores(c.x, c.y, '#ffe14d', 14, 220);
    wave(c.x, c.y, cliff ? '255,122,217' : '255,225,77', true);
    SND.scare(); SND.perfect(combo);
    buzz(cliff ? [20, 40, 20] : 15);
    calm(m);
    if (m.boss) bossHit(m, true);
    // ついでびっくり：PERFECTの「わっ！」で、となりでふくらんでいるキノコも止まる
    var got = 0;
    for (var d = -1; d <= 1; d += 2) {
      var nb = mushAt(m.slot + d);
      if (!nb || nb.phase !== 'build' || nb.locked || nb.feint) continue;
      if (nb.t / nb.dur < 0.45) continue;
      var nc = capPos(nb);
      combo++; cured++; chains++; got++;
      var g = Math.round(250 * mult() * T(nb).s * fv);
      score += g;
      nb.len = Math.max(0.08, nb.len - 0.1);
      pop(nc.x, nc.y - capR - 20, 'ついでに止まった! +' + g, '#ff9af0', 16, 1.0);
      spores(nc.x, nc.y, '#ff9af0', 12, 200);
      wave(nc.x, nc.y, '255,154,240', false);
      calm(nb);
      colFx.push({ slot: nb.slot, t: 0, res: 'perfect' });
    }
    if (got) SND.combo2();
    if (perfStreak >= 5) startFever();
  }

  // ===== ホタル（自動で1回止めてくれる） =====
  function guardStop(m) {
    guard--; guardUsed++; cured++;
    var c = capPos(m);
    var g = Math.round(150 * mult() * T(m).s * (fever > 0 ? 2 : 1));
    score += g;
    m.len = Math.max(0.08, m.len - 0.06); m.locked = false; m.undo = null;
    calm(m); m.face = 'relief'; m.faceT = 0.8;
    pop(c.x, c.y - rOf(m) - 20, 'ホタルが止めた！ +' + g, '#fff38a', 19, 1.0);
    for (var i = 0; i < 14; i++) addFly({ x: c.x + rand(-30, 30), y: c.y + rand(-30, 20), vx: rand(-60, 60), vy: rand(-80, -20), t: 0, life: rand(0.6, 1.4), ph: rand(0, 6) });
    colFx.push({ slot: m.slot, t: 0, res: 'good' });
    SND.flySave();
    if (m.boss) bossHit(m, false);
  }

  // ===== ボーナスタイム「しずくの雨」 =====
  function startRain() {
    rain = { t: 0, dur: 7, got: 0 };
    rdrops = [];
    drop = null; star = null;
    for (var i = 0; i < mush.length; i++) {
      var m = mush[i];
      m.phase = 'calm'; m.t = 0; m.dur = 1.0; m.chain = 0; m.locked = false; m.feint = false; m.tsura = 0; m.undo = null;
      m.face = 'relief'; m.faceT = 7.5;
    }
    banner = { t: 2.6, text: '☂ しずくの雨 ボーナス！', col: '#8ad8ff', bg: '0,20,45' };
    if (help('rain', 2)) pop(W / 2, H * 0.3 + 40, '降ってくるしずくをどんどんタップ！', '#bdeaff', 15, 2.2);
    SND.rainStart();
  }
  function updateRain(dt) {
    rain.t += dt;
    if (rain.t < rain.dur - 0.6 && Math.random() < dt * (5 + rain.t * 0.6)) {
      var gold = Math.random() < 0.12;
      rdrops.push({ x: OX + rand(PW * 0.08, PW * 0.92), y: topY - 20, vy: H * rand(0.28, 0.42) * (gold ? 1.35 : 1), gold: gold, ph: rand(0, 6) });
    }
    for (var i = rdrops.length - 1; i >= 0; i--) {
      var d = rdrops[i];
      d.y += d.vy * dt;
      if (d.y > groundY - 4) {
        spores(d.x, groundY - 3, '#8ad8ff', 3, 60);
        rdrops.splice(i, 1);
      }
    }
    if (rain.t >= rain.dur) endRain();
  }
  function catchRain(x, y) {
    var bi = -1, bd = 44 * 44;
    for (var i = 0; i < rdrops.length; i++) {
      var dx = x - rdrops[i].x, dy = y - rdrops[i].y;
      var dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; bi = i; }
    }
    if (bi < 0) return false;
    takeRain(bi);
    return true;
  }
  function catchRainCol(slot) {
    // キーボード：その列でいちばん下のしずく
    var bi = -1, by = -1e9;
    for (var i = 0; i < rdrops.length; i++) {
      var s = slotOf(rdrops[i].x);
      if (s === slot && rdrops[i].y > by) { by = rdrops[i].y; bi = i; }
    }
    if (bi >= 0) takeRain(bi);
  }
  function takeRain(i) {
    var d = rdrops[i];
    rdrops.splice(i, 1);
    rain.got++; rainGot++;
    var g = Math.round((d.gold ? 300 : 50 + Math.min(rain.got, 30) * 5) * (fever > 0 ? 2 : 1));
    score += g;
    pop(d.x, d.y - 14, d.gold ? '金のしずく +' + g : '+' + g, d.gold ? '#ffe14d' : '#bdeaff', d.gold ? 18 : 14, 0.6);
    spores(d.x, d.y, d.gold ? '#ffe14d' : '#8ad8ff', d.gold ? 14 : 7, 160);
    // 下のキノコがごくっと飲んで縮む
    var m = mushAt(slotOf(d.x));
    if (m) { m.len = Math.max(0.08, m.len - (d.gold ? 0.05 : 0.02)); m.jump = -0.3; }
    colFx.push({ slot: slotOf(d.x), t: 0, res: d.gold ? 'perfect' : 'good' });
    SND.rainCatch(rain.got);
    if (d.gold) SND.chime();
  }
  function endRain() {
    var got = rain.got;
    if (got > rainBest) rainBest = got;
    rain = null; rdrops = [];
    quietUntil = elapsed + 12;
    rainNext = elapsed + rand(48, 60);
    if (Math.abs(rainNext - bossNext) < 12) rainNext = bossNext + 14;
    var bonus = got >= 25 ? 2000 : got >= 15 ? 800 : got >= 8 ? 300 : 0;
    var title = got >= 25 ? '雨の申し子！' : got >= 15 ? 'すばらしい雨！' : got >= 8 ? 'いい雨だった' : 'こさめ…';
    score += bonus;
    pop(W / 2, H * 0.36, '雨あがり　' + got + '粒キャッチ！', '#8ad8ff', 20, 1.8);
    pop(W / 2, H * 0.36 + 26, title + (bonus ? '  +' + bonus : ''), got >= 15 ? '#ffe14d' : '#fff', 17, 1.8);
    for (var i = 0; i < mush.length; i++) {
      var m = mush[i];
      m.phase = 'calm'; m.t = 0; m.dur = rand(0.8, 1.6); m.face = 'normal'; m.faceT = 0;
    }
    SND.rainEnd();
  }

  function collectDrop() {
    if (!drop) return;
    if (drop.kind === 'fly') {
      for (var fi = 0; fi < 10; fi++) addFly({ x: drop.x, y: drop.y, vx: rand(-50, 50), vy: rand(-50, 10), t: 0, life: rand(0.5, 1.1), ph: rand(0, 6) });
      drop = null; guard = Math.min(3, guard + 1); flyGot++;
      pop(W / 2, H * 0.38, 'ホタルが仲間に！（' + guard + '匹）', '#fff38a', 18, 1.6);
      if (help('flyGet', 2)) pop(W / 2, H * 0.38 + 24, 'ヒックしそうになったら止めてくれる', '#fff38a', 13, 1.6);
      SND.flyGet();
      return;
    }
    spores(drop.x, drop.y, '#8ad8ff', 24, 260);
    drop = null; drops++;
    var g = Math.round(200 * (fever > 0 ? 2 : 1));
    score += g;
    calmAll = 2.6;
    for (var i = 0; i < mush.length; i++) {
      var m = mush[i];
      m.len = Math.max(0.08, m.len - 0.12);
      m.phase = 'calm'; m.t = 0; m.dur = 2.6; m.chain = 0; m.locked = false; m.feint = false; m.tsura = 0; m.undo = null;
      m.face = 'relief'; m.faceT = 2.4; m.jump = -0.5;
    }
    pop(W / 2, H * 0.38, help('dropGet') ? 'ゴクゴク… 一時停止！ +' + g : 'ゴクゴク… +' + g, '#8ad8ff', 18, 1.6);
    SND.gulp();
  }
  // ===== 流れ星（つかまえると「見切りの星」） =====
  function updateStar(dt) {
    if (wishT > 0) {
      wishT -= dt;
      if (wishT <= 0) { wishT = 0; pop(W / 2, H * 0.42, '見切りの星が消えた', '#bfe0ff', 15, 1.2); }
    }
    if (!star) {
      if (elapsed >= starNext) {
        // 流れ星もヌシ・合唱・雨の最中と、終わってすぐ（6秒）は出さない
        if (tut || rain || wishT > 0 || bossSaved || choir || elapsed < quietUntil - 6) { starNext = elapsed + 3; return; }
        quietUntil = Math.max(quietUntil, elapsed + 5);
        var ltr = Math.random() < 0.5;
        var y0 = topY + H * rand(0.03, 0.08);
        star = {
          t: 0, dur: 2.6,
          x0: ltr ? OX - 20 : OX + PW + 20, x1: ltr ? OX + PW + 20 : OX - 20,
          y0: y0, y1: y0 + H * rand(0.14, 0.22), trail: []
        };
        starNext = elapsed + rand(38, 52);
        SND.star();
        // 「流れ星をタップ!」は星のすぐ下の札で伝わるので、中央には初回の効果説明1行だけ
        if (help('star')) pop(W / 2, H * 0.3, '★ つかむと PERFECT がとりやすくなる', '#bfe0ff', 15, 2.4);
      }
      return;
    }
    star.t += dt;
    var p = starPos();
    star.trail.unshift({ x: p.x, y: p.y });
    if (star.trail.length > 14) star.trail.pop();
    if (star.t >= star.dur) star = null;
  }
  function starPos() {
    var k = star.t / star.dur;
    return { x: star.x0 + (star.x1 - star.x0) * k, y: star.y0 + (star.y1 - star.y0) * k + Math.sin(k * Math.PI) * -10 };
  }
  function catchStar() {
    if (!star) return;
    var p = starPos();
    star = null; wishes++;
    wishT = WISH_DUR;
    var g = Math.round(300 * (fever > 0 ? 2 : 1));
    score += g;
    for (var i = 0; i < 26; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(60, 260);
      parts.push({ x: p.x, y: p.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(1.5, 3.5), color: Math.random() < 0.5 ? '#bfe0ff' : '#fff', t: 0, life: rand(0.6, 1.2), g: 120 });
    }
    sporeRain('#bfe0ff', 20);
    // 中央の文字は1行だけ（初回は効果、2回目からは得点だけ）
    var wFirst = help('wishGet', 2);
    pop(W / 2, H * 0.36, wFirst ? '★ +' + g + ' ' + WISH_DUR + '秒間PERFECTの幅アップ' : '★ 願いがかなった！ +' + g, '#bfe0ff', wFirst ? 17 : 20, 1.8);
    SND.wish();
  }

  function startFever() {
    perfStreak = 0;
    if (fever <= 0) fevers++;
    fever = 8;
    histMark('fever');
    crowdReact('big', 'まぶしい〜!');
    pop(W / 2, H * 0.4, '✦ 森が光った！ スコア2倍 ✦', '#fff3a0', 22, 1.8);
    SND.fever();
    for (var i = 0; i < 30; i++) addFly({ x: rand(0, W), y: rand(topY, groundY), vx: rand(-30, 30), vy: rand(-60, -10), t: 0, life: rand(1, 2.5), ph: rand(0, 6) });
  }
  // 「わっ！」の衝撃波（輪っか＋集中線）
  function wave(x, y, col, big) {
    if (waves.length > 12) waves.shift();
    waves.push({ x: x, y: y, col: col, big: big ? 1 : 0, t: 0, life: big ? 0.5 : 0.38, rot: rand(0, 6) });
  }
  function calm(m) {
    m.phase = 'calm'; m.t = 0; m.dur = 0.8; m.face = 'shock'; m.faceT = 0.35; m.jump = -0.6; m.chain = 0;
    if (m.choir) choirDone(m, true);
  }
  function mult() { return 1 + Math.floor(combo / 5) * 0.5; }

  // ===== 入力 =====
  function onPointer(x, y) {
    initAudio();
    if (state === 'title') {
      resetGame(); state = 'play';
      return;
    }
    if (paused) { resumePlay(); return; }
    if (state === 'over') {
      // 「結果をコピー」ボタンの上ならリトライしない（コピーは click で行う）
      if (onCopyBtn(x, y)) return;
      // 連打で結果を見逃さないよう、少しだけ待ってから受け付ける
      // カウントアップ中のタップは早送り（そのあと0.6秒はリトライを受け付けない）
      if (overT > 0.4 && overT < 1.2) { overT = 1.45; overSkip = 2.05; return; }
      if (overT > 1.2 && overT > overSkip) { resetGame(); state = 'play'; SND.level(); }
      return;
    }
    if (rain) {
      if (!catchRain(x, y)) colFx.push({ slot: slotOf(x), t: 0, res: 'none' });
      return;
    }
    if (star) {
      var sp = starPos(), sx = x - sp.x, sy = y - sp.y;
      if (sx * sx + sy * sy < 50 * 50) { catchStar(); return; }
    }
    if (drop) {
      var dx = x - drop.x, dy = y - drop.y;
      if (dx * dx + dy * dy < 56 * 56) { collectDrop(); return; }
    }
    tapSlot(slotOf(x));
  }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    onPointer(e.clientX, e.clientY);
  });
  // ===== 結果のコピー（ネット通信なし・クリップボードに文字を入れるだけ） =====
  var copyRect = null, copiedAt = -99, copyOk = false;
  function onCopyBtn(x, y) {
    return !!(copyRect && state === 'over' && overT > 1.2 && overT > overSkip &&
      x >= copyRect.x0 && x <= copyRect.x1 && y >= copyRect.y0 && y <= copyRect.y1);
  }
  // 文の組み立てとクリップボードへの書きこみは share.js（HicShare）
  var SHARE = window.HicShare || null;
  function copyResult() {
    copiedAt = clock;
    copyOk = false;
    if (SHARE) {
      try {
        var R = result || { rank: '', specials: [] };
        var text = SHARE.text({
          score: score, newBest: newBest, rank: R.rank, special: R.specials.length ? R.specials[0].n : '',
          cured: cured, perfects: perfects, sec: Math.floor(elapsed), bestGap: bestGap
        });
        SHARE.copy(text, function (ok) { copyOk = ok; copiedAt = clock; });
      } catch (e) { copyOk = false; }
    }
    try { SND.chime(); } catch (e) {}
  }
  cv.addEventListener('click', function (e) {
    if (onCopyBtn(e.clientX, e.clientY)) copyResult();
  });
  var KEYS = HIC.KEYS;
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    var k = (e.key || '').toLowerCase();
    if (k === 'm') { toggleMute(); return; }
    if (paused) { resumePlay(); return; }
    if (state === 'play' && (k === 'p' || k === 'escape')) { paused = true; return; }
    if (state === 'over' && k === 'c' && overT > 1.2) { copyResult(); return; }
    if (state !== 'play') {
      if (k === ' '|| k === 'enter' || KEYS[k] !== undefined) onPointer(0, 0);
      return;
    }
    if (KEYS[k] !== undefined) { initAudio(); if (rain) catchRainCol(KEYS[k]); else tapSlot(KEYS[k]); }
    else if ((k === ' ' || k === 'w') && star) { e.preventDefault(); catchStar(); }
    else if ((k === ' ' || k === 'w') && drop) { e.preventDefault(); collectDrop(); }
  });

  // ===== 描画 =====
  function drawMush(m) {
    capR = rOf(m);
    try { drawMushInner(m); } finally { capR = capBase; }
  }
  // となりでふくらんでいるキノコの方を見る
  function lookDir(m) {
    if (m.demo) return 0;
    for (var d = -1; d <= 1; d += 2) {
      var nb = mushAt(m.slot + d);
      if (nb && nb.phase === 'build') return d;
    }
    return 0;
  }
  function drawMushInner(m) {
    var c = capPos(m);
    var x = c.x, baseY = groundY;
    var swell = 0, jit = 0;
    if (m.phase === 'build') {
      swell = m.t / m.dur;
      if (swell > 0.5) jit = (swell - 0.5) * 4;
    }
    var stemH = baseY - c.y;
    var sway = Math.sin(clock * 1.3 + m.seed) * Math.min(18, stemH * 0.06);
    var jx = jit ? (Math.random() - 0.5) * jit : 0;
    var cx = x + sway + jx;
    var cy = c.y - m.jump * 14;
    var sw = capR * 0.42;

    // 柄
    ctx.fillStyle = '#f3e6c8';
    ctx.strokeStyle = '#b9a580'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - sw * 0.6, baseY);
    ctx.quadraticCurveTo(x - sw * 0.5 + sway * 0.3, (baseY + cy) / 2, cx - sw * 0.5, cy);
    ctx.lineTo(cx + sw * 0.5, cy);
    ctx.quadraticCurveTo(x + sw * 0.5 + sway * 0.3, (baseY + cy) / 2, x + sw * 0.6, baseY);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // 柄のふし（伸びた感）
    ctx.strokeStyle = 'rgba(160,130,90,0.35)'; ctx.lineWidth = 1.5;
    for (var yy = baseY - 22; yy > cy + 30; yy -= 26) {
      var f = (baseY - yy) / (baseY - cy);
      var lx = x + (cx - x) * f;
      ctx.beginPath(); ctx.moveTo(lx - sw * 0.35, yy); ctx.quadraticCurveTo(lx, yy + 4, lx + sw * 0.35, yy); ctx.stroke();
    }

    // 顔（柄の上部）
    var fy = cy + capR * 0.42;
    var ex = sw * 0.24;
    if (m.boss) {
      ctx.save(); ctx.translate(cx, fy); ctx.scale(1.6, 1.6); ctx.translate(-cx, -fy);
      ex = capBase * 0.42 * 0.24;
    }
    ctx.fillStyle = '#2a1a10'; ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 2;
    var danger = m.len > 0.75 && !m.demo;
    var lx = lookDir(m) * 1.4;
    var blink = ((clock + m.seed * 3.7) % 3.3) < 0.12;
    if (m.face === 'tongue') {
      // あっかんべー（はやすぎた）
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy); ctx.lineTo(cx - ex + 3, fy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + ex, fy, 2.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 4, fy + 6); ctx.lineTo(cx + 4, fy + 6); ctx.stroke();
      ctx.fillStyle = '#ff6f8a';
      ctx.beginPath(); ctx.ellipse(cx + 0.5, fy + 9, 2.6, 3.4 + Math.sin(clock * 10) * 0.6, 0, 0, 7); ctx.fill();
    } else if (m.face === 'smug' || (m.phase === 'build' && m.feint && swell > 0.25 && m.face === 'normal')) {
      // ウインク（いたずら）
      ctx.beginPath(); ctx.arc(cx - ex, fy, 2.8, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx + ex - 4, fy - 1); ctx.lineTo(cx + ex + 1, fy + 1); ctx.lineTo(cx + ex - 4, fy + 3); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 1, fy + 5, 4, 0.1, Math.PI - 0.4); ctx.stroke();
      if (m.phase === 'build') {
        ctx.fillStyle = 'rgba(255,90,170,' + (0.3 + swell * 0.4) + ')';
        ctx.beginPath(); ctx.arc(cx - ex - 3, fy + 7, 3 + swell * 2, 0, 7); ctx.arc(cx + ex + 3, fy + 7, 3 + swell * 2, 0, 7); ctx.fill();
      }
    } else if (m.face === 'shock') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx - ex, fy, 4.5, 0, 7); ctx.arc(cx + ex, fy, 4.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1a10';
      ctx.beginPath(); ctx.arc(cx - ex, fy, 2, 0, 7); ctx.arc(cx + ex, fy, 2, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, fy + 10, 3.5, 5, 0, 0, 7); ctx.fill();
    } else if (m.face === 'relief') {
      ctx.beginPath(); ctx.arc(cx - ex, fy + 1, 3, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + ex, fy + 1, 3, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, fy + 7, 3, 0, Math.PI); ctx.stroke();
    } else if (m.face === 'hic') {
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy - 2); ctx.lineTo(cx - ex + 3, fy + 1); ctx.lineTo(cx - ex - 3, fy + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex + 3, fy - 2); ctx.lineTo(cx + ex - 3, fy + 1); ctx.lineTo(cx + ex + 3, fy + 3); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, fy + 9, 4, 3, 0, 0, 7); ctx.fill();
    } else if (m.phase === 'build' && danger) {
      // あぶないのにまたヒックが来そう（パニック顔）
      var jj = Math.sin(clock * 40) * 0.8;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx - ex, fy, 4, 0, 7); ctx.arc(cx + ex, fy, 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#2a1a10';
      ctx.beginPath(); ctx.arc(cx - ex + jj, fy, 1.4, 0, 7); ctx.arc(cx + ex - jj, fy, 1.4, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,60,90,' + (0.4 + swell * 0.5) + ')';
      ctx.beginPath(); ctx.arc(cx - ex - 4, fy + 8, 3 + swell * 3, 0, 7); ctx.arc(cx + ex + 4, fy + 8, 3 + swell * 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 5, fy + 9);
      for (var wv = 1; wv <= 5; wv++) ctx.lineTo(cx - 5 + wv * 2, fy + 9 + (wv % 2 ? -1.5 : 1.5));
      ctx.stroke();
    } else if (m.phase === 'build') {
      // 息を吸ってぷくー
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy); ctx.lineTo(cx - ex + 3, fy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex - 3, fy); ctx.lineTo(cx + ex + 3, fy); ctx.stroke();
      ctx.fillStyle = 'rgba(255,90,110,' + (0.3 + swell * 0.5) + ')';
      ctx.beginPath(); ctx.arc(cx - ex - 3, fy + 7, 3 + swell * 3, 0, 7); ctx.arc(cx + ex + 3, fy + 7, 3 + swell * 3, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a1a10';
      ctx.beginPath(); ctx.moveTo(cx - 2, fy + 8); ctx.lineTo(cx + 2, fy + 8); ctx.stroke();
    } else if (danger) {
      // あぶない！（涙目）
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy - 4); ctx.lineTo(cx - ex + 3, fy - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex + 3, fy - 4); ctx.lineTo(cx + ex - 3, fy - 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - ex, fy + 1, 2.5, 0, 7); ctx.arc(cx + ex, fy + 1, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 4, fy + 9); ctx.quadraticCurveTo(cx - 2, fy + 6, cx, fy + 9); ctx.quadraticCurveTo(cx + 2, fy + 12, cx + 4, fy + 9); ctx.stroke();
    } else if (fever > 0 && state === 'play') {
      // 森が光ってごきげん（^ ^）
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy + 1); ctx.lineTo(cx - ex, fy - 2); ctx.lineTo(cx - ex + 3, fy + 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex - 3, fy + 1); ctx.lineTo(cx + ex, fy - 2); ctx.lineTo(cx + ex + 3, fy + 1); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, fy + 5, 3.5, 0, Math.PI); ctx.fill();
    } else if (state === 'over') {
      // 力つきた（@ @）
      for (var sp = -1; sp <= 1; sp += 2) {
        ctx.beginPath();
        for (var a = 0; a < 12; a++) { var rr = 0.6 + a * 0.25, an = a * 0.9 + clock * 4 * sp; ctx.lineTo(cx + sp * ex + Math.cos(an) * rr, fy + Math.sin(an) * rr); }
        ctx.lineWidth = 1.2; ctx.stroke(); ctx.lineWidth = 2;
      }
      ctx.beginPath(); ctx.ellipse(cx, fy + 8, 2.5, 1.5, 0, 0, 7); ctx.stroke();
    } else if (blink && m.type !== 'slow') {
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy); ctx.lineTo(cx - ex + 3, fy); ctx.moveTo(cx + ex - 3, fy); ctx.lineTo(cx + ex + 3, fy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, fy + 6, 2.5, 0.2, Math.PI - 0.2); ctx.stroke();
    } else if (m.boss) {
      // ヌシ：太まゆ・ひげ
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - ex - 5, fy - 6); ctx.lineTo(cx - ex + 3, fy - 4); ctx.moveTo(cx + ex + 5, fy - 6); ctx.lineTo(cx + ex - 3, fy - 4); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx - ex + lx, fy, 2.4, 0, 7); ctx.arc(cx + ex + lx, fy, 2.4, 0, 7); ctx.fill();
      ctx.fillStyle = '#f7f0e0';
      ctx.beginPath(); ctx.ellipse(cx - 4, fy + 7, 5, 2.2, 0.3, 0, 7); ctx.ellipse(cx + 4, fy + 7, 5, 2.2, -0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1; ctx.stroke(); ctx.lineWidth = 2;
    } else if (m.type === 'slow') {
      ctx.beginPath(); ctx.moveTo(cx - ex - 3, fy); ctx.lineTo(cx - ex + 3, fy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex - 3, fy); ctx.lineTo(cx + ex + 3, fy); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - ex, fy + 1, 2.2, 0, Math.PI); ctx.arc(cx + ex, fy + 1, 2.2, 0, Math.PI); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, fy + 7, 2.5, 2, 0, 0, 7); ctx.stroke();
    } else if (m.type === 'hasty') {
      ctx.beginPath(); ctx.moveTo(cx - ex - 4, fy - 5); ctx.lineTo(cx - ex + 3, fy - 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + ex + 4, fy - 5); ctx.lineTo(cx + ex - 3, fy - 3); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - ex + lx, fy, 2.5, 0, 7); ctx.arc(cx + ex + lx, fy, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 4, fy + 7); ctx.lineTo(cx + 4, fy + 7); ctx.stroke();
    } else if (m.type === 'trick') {
      ctx.beginPath(); ctx.arc(cx - ex + lx, fy, 2.5, 0, 7); ctx.arc(cx + ex + lx, fy, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 4, fy + 5); ctx.quadraticCurveTo(cx + 1, fy + 10, cx + 6, fy + 3); ctx.stroke();
    } else if (lx) {
      // となりを心配そうに見る
      ctx.beginPath(); ctx.arc(cx - ex + lx, fy, 2.5, 0, 7); ctx.arc(cx + ex + lx, fy, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + lx * 0.5, fy + 7, 2, 1.6, 0, 0, 7); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(cx - ex, fy, 2.5, 0, 7); ctx.arc(cx + ex, fy, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, fy + 6, 2.5, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    // 汗
    if ((danger || m.type === 'hasty') && m.face !== 'shock') {
      var dy = (clock * (danger ? 30 : 15) + m.seed * 10) % 14;
      ctx.fillStyle = 'rgba(140,210,255,' + (1 - dy / 14) + ')';
      ctx.beginPath(); ctx.ellipse(cx + (m.boss ? ex * 2.4 : sw * 0.75), fy - 2 + dy, 2.2, 3.2, 0, 0, 7); ctx.fill();
    }
    if (m.boss) ctx.restore();

    // 傘
    var sx = 1 + swell * 0.22, sy = 1 + swell * 0.16;
    if (m.face === 'hic') { sx = 1.15; sy = 0.85; }
    if (m.type === 'slow') { sx *= 1.12; sy *= 0.8; }
    else if (m.type === 'hasty') { sx *= 0.9; sy *= 1.12; }
    var rx = capR * sx, ry = capR * 0.72 * sy;
    var g = ctx.createRadialGradient(cx - rx * 0.3, cy - ry * 0.6, 2, cx, cy, rx * 1.1);
    var capCol = m.col.cap;
    g.addColorStop(0, swell > 0.8 ? '#ffd0d0' : '#ffffff');
    g.addColorStop(0.25, capCol);
    g.addColorStop(1, m.col.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(cx, cy + ry * 0.35, cx - rx, cy);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    // 黄色の瞬間（PERFECTの範囲）は傘のふち全体を黄色く光らせる
    if (m.phase === 'build' && !m.locked && !m.feint && swell >= perfLine()) {
      var ga = 0.65 + 0.35 * Math.sin(clock * 30);
      ctx.save();
      ctx.shadowColor = '#ffe14d'; ctx.shadowBlur = 14;
      ctx.strokeStyle = 'rgba(255,225,77,' + ga + ')'; ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    // 性格の色リボン（傘のふち）
    if (!m.demo && m.type !== 'normal') {
      ctx.strokeStyle = T(m).col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy - 1, rx * 0.92, ry * 0.22, 0, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    // 水玉
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(cx - rx * 0.45, cy - ry * 0.45, rx * 0.15, ry * 0.15, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.2, cy - ry * 0.7, rx * 0.12, ry * 0.12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + rx * 0.6, cy - ry * 0.25, rx * 0.1, ry * 0.1, 0, 0, 7); ctx.fill();

    // あぶない時の点滅ふち
    if (danger && Math.floor(clock * 8) % 2 === 0) {
      ctx.strokeStyle = '#ff4060'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx + 3, ry + 3, 0, Math.PI, Math.PI * 2); ctx.stroke();
    }
    // 性格マーク
    if (!m.demo) {
      ctx.textAlign = 'center';
      if (m.boss) {
        // 葉っぱのかんむり＋のこりHP
        for (var lf = -2; lf <= 2; lf++) {
          var lxp = cx + lf * rx * 0.16, lyp = cy - ry * 0.98 + Math.abs(lf) * 3;
          ctx.save(); ctx.translate(lxp, lyp); ctx.rotate(lf * 0.35 + Math.sin(clock * 2 + lf) * 0.08);
          ctx.fillStyle = lf % 2 ? '#7ccf5a' : '#a6e07a';
          ctx.beginPath(); ctx.ellipse(0, -8, 4.5, 10, 0, 0, 7); ctx.fill();
          ctx.restore();
        }
        for (var hp = 0; hp < m.maxHp; hp++) {
          var hx2 = cx + (hp - (m.maxHp - 1) / 2) * 16, hy2 = cy - ry * 0.35;
          ctx.fillStyle = hp < m.hp ? '#ffe14d' : 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.arc(hx2, hy2, 5.5, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(60,30,0,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
        }
      } else if (m.type === 'double') {
        ctx.font = 'bold ' + Math.round(capR * 0.36) + 'px sans-serif';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.5)';
        ctx.strokeText('×2', cx - rx * 0.05, cy - ry * 0.1);
        ctx.fillStyle = m.chain ? (Math.floor(clock * 12) % 2 ? '#fff' : '#7ad8ff') : '#d8f6ff';
        ctx.fillText('×2', cx - rx * 0.05, cy - ry * 0.1);
      } else if (m.type === 'trick') {
        ctx.fillStyle = '#d69aff';
        var ax = cx + rx * 0.55, ay = cy - ry * 0.8, bob = Math.sin(clock * 5 + m.seed) * 3;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + 4, ay - 12, ax + 14, ay - 8 + bob); ctx.lineWidth = 2; ctx.strokeStyle = '#d69aff'; ctx.stroke();
        ctx.beginPath(); ctx.arc(ax + 14, ay - 8 + bob, 3.5, 0, 7); ctx.fill();
      } else if (m.type === 'slow' && m.phase !== 'build') {
        var zk = (clock * 0.7 + m.seed) % 1;
        ctx.globalAlpha = 1 - zk;
        ctx.fillStyle = '#a6e07a'; ctx.font = 'bold ' + Math.round(11 + zk * 6) + 'px sans-serif';
        ctx.fillText('z', cx + rx * 0.7 + zk * 10, cy - ry - zk * 18);
        ctx.globalAlpha = 1;
      } else if (m.type === 'hasty') {
        ctx.strokeStyle = 'rgba(255,173,90,0.8)'; ctx.lineWidth = 2;
        for (var hl = 0; hl < 3; hl++) {
          ctx.beginPath(); ctx.moveTo(cx - rx - 4 - hl * 2, cy - ry * 0.6 + hl * 7); ctx.lineTo(cx - rx - 12 - hl * 2, cy - ry * 0.6 + hl * 7); ctx.stroke();
        }
      }
      // 名札（地面）
      var tn = T(m).name;
      ctx.font = 'bold 13px sans-serif';
      var tw = ctx.measureText(tn).width + 12;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      roundRect(x - tw / 2, groundY + 9, tw, 20, 10); ctx.fill();
      ctx.fillStyle = T(m).col;
      ctx.fillText(tn, x, groundY + 24);
      // はじめて見る性格だけ、名札の下に一言（ふわっと出てふわっと消える・遊ぶ範囲からはみ出さない）
      if (m.tip && m.tipT > 0 && state === 'play') {
        var tpa = Math.max(0, Math.min(1, m.tipT / 0.5, (6 - m.tipT) / 0.3));
        ctx.save();
        ctx.globalAlpha = tpa;
        ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        var tpw = Math.min(PW - 20, ctx.measureText(m.tip).width);
        var tpx = Math.max(OX + tpw / 2 + 4, Math.min(OX + PW - tpw / 2 - 4, x));
        var tpy = Math.min(H - 8, groundY + 48) + Math.sin(clock * 4) * 1.5;
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        roundRect(tpx - tpw / 2 - 6, tpy - 14, tpw + 12, 19, 9); ctx.fill();
        ctx.fillStyle = m.tipCol || T(m).col; ctx.fillText(m.tip, tpx, tpy, tpw);
        ctx.restore();
      }
    }

    // つられマーク
    if (m.tsura > 0 && m.phase !== 'build') {
      var tk = m.tsura / 0.7;
      ctx.save();
      ctx.translate(cx + rx * 0.7, cy - ry - 8);
      ctx.rotate(Math.sin(clock * 30) * 0.2);
      ctx.font = 'bold ' + Math.round(18 + (1 - tk) * 6) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeText('!?', 0, 0);
      ctx.fillStyle = '#ff9af0'; ctx.fillText('!?', 0, 0);
      ctx.restore();
    }
    // 合唱の順番マーク（つぎに歌うキノコは大きく光る）
    if (m.choir && choir && m.phase !== 'build') {
      var nextK = 99;
      for (var ck = 0; ck < mush.length; ck++) if (mush[ck].choir && mush[ck].choir < nextK) nextK = mush[ck].choir;
      var isNext = m.choir === nextK;
      var nb2 = isNext ? 1 + 0.15 * Math.sin(clock * 14) : 0.85;
      ctx.save(); ctx.translate(cx, cy - ry - 22); ctx.scale(nb2, nb2);
      ctx.fillStyle = isNext ? 'rgba(255,176,224,0.95)' : 'rgba(60,20,60,0.75)';
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = isNext ? '#4a1040' : '#ffd0ee';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('♪' + m.choir, 0, 5);
      ctx.restore();
    }
    // ふくらみゲージ（傘の上）
    if (m.phase === 'build') {
      // ゲージは太め。黄色の範囲（PERFECT）は最初からうっすら黄色で見せておく
      var big = m.demo || tutOn();
      // 本番のゲージも太めにして、列が多くても黄色の範囲を目で追えるように
      var gy = cy - ry - 20, gw = gaugeW(m), gh = big ? (PW >= 500 ? 20 : 16) : (PW >= 500 ? 22 : 20);
      var plR = perfLine();
      var go = {
        cx: cx, gy: gy, gw: gw, gh: gh, gp: gaugePos(0.45), pl: gaugePos(plR), sw: gaugePos(swell),
        swell: swell, plR: plR, locked: !!m.locked, feint: !!m.feint, wish: wishT > 0, big: big, clock: clock
      };
      // 中身は draw.js（HicDraw.gauge）。読めなかった時は黄色の範囲と今の位置だけの簡単なゲージ
      if (DRW && DRW.gauge) DRW.gauge(ctx, go);
      else {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(cx - gw / 2, gy - gh / 2, gw, gh);
        ctx.fillStyle = '#ffe14d'; ctx.fillRect(cx - gw / 2 + gw * go.pl, gy - gh / 2, gw * (1 - go.pl), gh);
        ctx.fillStyle = swell >= plR ? '#fff' : '#ff8fa3'; ctx.fillRect(cx - gw / 2, gy - gh / 2, gw * go.sw, gh);
      }
      ctx.textAlign = 'center';
    }
  }

  function drawFirefly(x, y, s, a) {
    if (DRW) { DRW.firefly(ctx, clock, x, y, s, a); return; }
    ctx.globalAlpha = a; ctx.fillStyle = '#fff38c';
    ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  function drawRain() {
    if (!rain) return;
    var k = Math.min(1, rain.t / 0.5, (rain.dur - rain.t) / 0.5);
    // 絵は draw.js。読めない時は丸だけ描いて、取れる状態は保つ
    if (DRW && DRW.rainFx) { DRW.rainFx(ctx, W, H, clock, k, rdrops); return; }
    for (var j = 0; j < rdrops.length; j++) {
      ctx.fillStyle = rdrops[j].gold ? '#ffe14d' : '#8ad8ff';
      ctx.beginPath(); ctx.arc(rdrops[j].x, rdrops[j].y, 10, 0, 7); ctx.fill();
    }
  }

  // アイテムのまわりに広がる輪（文字がなくても「タップできる」と見た目で分かるように）
  function tapRipple(x, y, col) {
    var k = Math.max(0, ((drop.t || 0) * 1.1) % 1);
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 20 + k * 26, 0, 7); ctx.stroke();
    ctx.restore();
  }
  function drawDrop() {
    if (!drop) return;
    tapRipple(drop.x, drop.y + (drop.kind === 'fly' ? 0 : 2), drop.kind === 'fly' ? '#fff38a' : '#bdeaff');
    if (drop.kind === 'fly') {
      drawFirefly(drop.x, drop.y, 1.5, 1);
      if (drop.first) dropTexts('タップ→1回守る', drop.x, drop.y, '#fff38a');
      return;
    }
    var x = drop.x, y = drop.y;
    if (DRW && DRW.dropShape) DRW.dropShape(ctx, clock, x, y);
    else { ctx.fillStyle = '#8ad8ff'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); }
    if (drop.first) dropTexts('タップ→全員止まる', x, y, '#bdeaff');
  }
  // アイテムの文字は、キノコの傘・顔にかからない並べ方（上下／両方上／両方下）を選ぶ
  // どれもかかる時は、かかる行だけうすくして傘を見せる
  function dropTexts(text, x, y, col) {
    var caps = capRects(), hasSub = !!drop.sub;
    ctx.font = 'bold 13px sans-serif';
    var w1 = ctx.measureText(text).width / 2 + 4;
    var w2 = hasSub ? ctx.measureText(drop.sub).width / 2 + 4 : 0;
    var ws = hasSub ? [w1, w2] : [w1];
    // キノコの柄の範囲（傘ほど大事ではないので、同点の時に柄にかからない並べ方を選ぶ）
    var stems = [];
    for (var si = 0; si < mush.length; si++) {
      var sm = mush[si]; if (sm.born < 0.2) continue;
      var sc = capPos(sm), sr = rOf(sm);
      stems.push({ x0: sc.x - sr * 0.3, x1: sc.x + sr * 0.3, y0: sc.y, y1: groundY });
    }
    // 並べ方の計算は layout.js（HicLayout）。読めなかった時は上下に置くだけ
    var best = LAY ? LAY.pickItem({ x: x, y: y, ws: ws, caps: caps, stems: stems, ox: OX, pw: PW,
      topY: topY, groundY: groundY, prev: drop.lay })
      : { i: 0, ps: hasSub ? [[x, y - 28], [x, y + 38]] : [[x, y - 28]], hits: [false, false] };
    drop.lay = best.i;
    // どの並べ方でもかかる時：文字は出さない（傘・ゲージを優先。かからなくなったらふわっと出す）
    // キノコが4本以上の混み合う場面では、柄にかかる時も出さない（アイテムの絵だけで伝える）
    var crowded = stems.length >= 3 && best.stems && best.stems[0];
    drop.ta = (drop.ta == null ? 0 : drop.ta) + ((best.hits[0] || crowded ? 0 : 1) - (drop.ta || 0)) * 0.2;
    // アイテムから離れた所に置いた時は、点線でアイテムとつなぐ（どれの説明か分かるように）
    var ly = best.ps[0][1];
    if (drop.ta > 0.03 && Math.abs(ly - y) > 56 && Math.abs(best.ps[0][0] - x) < 4) {
      ctx.save();
      ctx.globalAlpha = drop.ta * 0.7; ctx.strokeStyle = col; ctx.lineWidth = 2;
      if (ctx.setLineDash) ctx.setLineDash([3, 4]);
      var dirY = ly < y ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(x, y + dirY * 20); ctx.lineTo(x, ly + (dirY < 0 ? 8 : -17)); ctx.stroke();
      ctx.restore();
    }
    if (drop.ta > 0.03) dropLabel(text, best.ps[0][0], best.ps[0][1], col, drop.ta);
    if (hasSub && !best.hits[1]) dropSub(best.ps[1][0], best.ps[1][1], col, 1);
  }
  // 「○○をタップ!」は、はじめての人にはずっと、慣れた人には出てから2秒だけ（画面の文字を減らす）
  function dropLabel(text, x, y, col, fade) {
    // はじめての人も3.5秒で消す（あとはアイテムの光と形だけで伝えて、画面をすっきり）
    var a = Math.max(0, Math.min(1, ((drop.first || drop.sub ? 3.5 : 2.4) - drop.t) / 0.4)) * (fade || 1);
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif';
    var hw = ctx.measureText(text).width / 2 + 4;
    x = Math.max(OX + hw, Math.min(OX + PW - hw, x));
    textPill(x, y, hw);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = col; ctx.fillText(text, x, y);
    ctx.restore();
  }
  // はじめて見る人だけ、アイテムの下に効果を一言（画面の端からはみ出さないよう寄せる）
  function dropSub(x, y, col, fade) {
    if (!drop || !drop.sub) return;
    ctx.save();
    ctx.globalAlpha = fade || 1;
    ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif';
    var tw = ctx.measureText(drop.sub).width;
    x = Math.max(OX + tw / 2 + 4, Math.min(OX + PW - tw / 2 - 4, x));
    textPill(x, y, tw / 2 + 4);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText(drop.sub, x, y);
    ctx.fillStyle = col; ctx.fillText(drop.sub, x, y);
    ctx.restore();
  }
  // 13pxの文字の後ろに、うす暗い丸札（柄や木の上でも読めるように）
  function textPill(x, y, hw) {
    ctx.fillStyle = 'rgba(8,10,30,0.72)';
    roundRect(x - hw - 4, y - 15, hw * 2 + 8, 21, 10.5); ctx.fill();
  }

  function drawStar() {
    if (!star) return;
    var p = starPos();
    if (DRW && DRW.starShape) DRW.starShape(ctx, clock, star.trail, p.x, p.y);
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    var lx = Math.max(OX + 56, Math.min(OX + PW - 56, p.x));
    textPill(lx, p.y + 34, ctx.measureText('流れ星をタップ!').width / 2 + 4);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.strokeText('流れ星をタップ!', lx, p.y + 34);
    ctx.fillStyle = '#bfe0ff'; ctx.fillText('流れ星をタップ!', lx, p.y + 34);
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    if (w <= 0) { ctx.beginPath(); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function drawDanger() {
    var maxLen = 0;
    for (var i = 0; i < mush.length; i++) if (mush[i].len > maxLen) maxLen = mush[i].len;
    var danger = Math.max(0, (maxLen - 0.6) / 0.4);
    // トゲのツタ
    ctx.strokeStyle = 'rgba(255,' + Math.round(120 - danger * 80) + ',' + Math.round(140 - danger * 100) + ',' + (0.55 + danger * 0.4 * (0.5 + 0.5 * Math.sin(clock * 12))) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    // 遊ぶ範囲の中だけに張る（PCで画面いっぱいに伸びないように）
    var x0 = Math.floor(OX), x1 = Math.ceil(OX + PW);
    for (var x = x0; x <= x1; x += 8) {
      var y = topY + Math.sin(x * 0.08) * 3;
      if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    for (var t = x0 + 6; t < x1; t += 18) {
      ctx.beginPath(); ctx.moveTo(t - 4, topY); ctx.lineTo(t, topY + 10); ctx.lineTo(t + 4, topY); ctx.fill();
    }
    ctx.textAlign = 'left';
    if (state === 'play') {
      // プレイ中は練習中と、キノコが伸びて危ない時だけ、ツタの下の左はしに小さく
      if (tut || danger > 0.3) {
        // スマホでも読めるよう13px・明るい色＋黒ふち
        ctx.font = 'bold 13px sans-serif';
        var bw = ctx.measureText('▲ 破裂ライン').width;
        textPill(OX + 6 + bw / 2, topY + 25, bw / 2 + 2);
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
        ctx.strokeText('▲ 破裂ライン', OX + 6, topY + 25);
        ctx.fillStyle = '#ffc4cc';
        ctx.fillText('▲ 破裂ライン', OX + 6, topY + 25);
      }
    } else if (state !== 'over') {
      ctx.font = 'bold 13px sans-serif';
      var tw2 = ctx.measureText('▼ ここまで伸びたら破裂').width;
      textPill(OX + 6 + tw2 / 2, topY - 11, tw2 / 2 + 2);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
      ctx.strokeText('▼ ここまで伸びたら破裂', OX + 6, topY - 11);
      ctx.fillStyle = '#ffc4cc';
      ctx.fillText('▼ ここまで伸びたら破裂', OX + 6, topY - 11);
    }
  }

  // ===== 練習（最初の10秒ほど） =====
  function drawTut() {
    // PCなど広い画面では説明パネルを少し大きく（スマホは等倍）
    // PCでは文字をさらに大きくし、月の下（画面の上下の真ん中寄り）に置いて上の空きを減らす
    var wide = PW >= 500;
    var k = wide ? Math.max(1, Math.min(1.5, PW / 450, H / 540)) : uiScale();
    var by = wide ? H * 0.27 : H * 0.215;
    if (wide) {
      // 月の光の輪（bg.js と同じ位置・半径46）に横でかかる時は、輪の下まで下げる
      var moX = OX + PW - Math.max(56, PW * 0.09), moY = topY + Math.max(50, H * 0.08);
      if (W / 2 + 170 * k > moX - 46 && by < moY + 52) by = moY + 52;
      // 練習中の中央の案内（H*0.44）にはかからないように
      by = Math.min(by, H * 0.44 - 34 - 62 * k);
    }
    var bw = Math.min((W - 20) / k, 340), bx = W / 2 - bw / 2;
    ctx.save();
    ctx.translate(W / 2, by); ctx.scale(k, k); ctx.translate(-W / 2, -by);
    ctx.fillStyle = 'rgba(10,20,10,0.92)';
    roundRect(bx, by, bw, 62, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(182,255,138,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b6ff8a'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('練習タイム（あと' + Math.max(0, tutNeed - tutHits) + '回止めたら本番）', W / 2, by + 19, bw - 16);
    var tf = Math.min(14, Math.floor(bw / 22));
    ctx.fillStyle = '#fff'; ctx.font = tf + 'px sans-serif';
    ctx.fillText('① 息を吸うと、傘の上のゲージがのびる', W / 2, by + 38, bw - 16);
    // ②は「黄色」だけ黄色で書いて、ゲージの見方をひと目で
    ctx.font = 'bold ' + tf + 'px sans-serif';
    var p1 = '② ゲージが', p2 = '黄色', p3 = 'になったら その列をタップ！';
    var w1 = ctx.measureText(p1).width, w2 = ctx.measureText(p2).width, w3 = ctx.measureText(p3).width;
    var tsc = Math.min(1, (bw - 16) / (w1 + w2 + w3));
    ctx.save();
    ctx.translate(W / 2, by + 55); ctx.scale(tsc, 1);
    var tx0 = -(w1 + w2 + w3) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff'; ctx.fillText(p1, tx0, 0);
    ctx.fillStyle = '#ffe14d'; ctx.fillText(p2, tx0 + w1, 0);
    ctx.fillStyle = '#fff'; ctx.fillText(p3, tx0 + w1 + w2, 0);
    ctx.restore();
    ctx.restore();
    // 指さしガイド
    var m = mushAt(2);
    if (!m || m.born < 1) return;
    var c = capPos(m);
    var gx = c.x, gy = c.y, ty = c.y - capR - 56;
    if (m.phase === 'build' && !m.locked) {
      var sw = m.t / m.dur;
      var now = sw >= perfLine();
      var ring = (clock * 2) % 1;
      ctx.strokeStyle = now ? 'rgba(255,225,77,' + (1 - ring) + ')' : 'rgba(255,255,255,' + 0.35 * (1 - ring) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(gx, gy, capR + 6 + ring * 30, 0, 7); ctx.stroke();
      // 指
      var bob = now ? Math.sin(clock * 22) * 5 : Math.sin(clock * 4) * 3;
      drawFinger(gx + capR * 0.7, gy + capR * 0.9 + bob, now);
      ctx.font = 'bold ' + (now ? 26 : 16) + 'px sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      var tx = now ? 'いま！タップ！' : 'まだ…まだ…';
      ctx.strokeText(tx, gx, ty);
      ctx.fillStyle = now ? '#ffe14d' : '#fff'; ctx.fillText(tx, gx, ty);
    } else if (m.phase !== 'build') {
      ctx.font = '13px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText('ふくらむのを待とう…', gx, ty);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText('ふくらむのを待とう…', gx, ty);
    }
  }
  function drawFinger(x, y, press) { if (DRW) DRW.finger(ctx, x, y, press); }
  function drawMiniMush(x, y, s, alive) {
    if (DRW) { DRW.miniMush(ctx, x, y, s, alive); return; }
    ctx.globalAlpha = alive ? 1 : 0.25; ctx.fillStyle = '#e8466b';
    ctx.fillRect(x - 7 * s, y - 5 * s, 14 * s, 10 * s); ctx.globalAlpha = 1;
  }

  // HUD は遊ぶ範囲の中に収める（PCで左右の端に散らばらないように）
  function drawHUD() {
    var Wfull = W;
    ctx.save(); ctx.translate(OX, 0); W = PW;
    try { drawHUDInner(); } finally { W = Wfull; ctx.restore(); }
  }
  function drawHUDInner() {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(String(score), 12, 32);
    ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.fillText('SCORE   LV' + level, 12, 47);
    // ベスト記録までの細いゲージ（こえたら金色にキラッ）
    if (best > 0 && state === 'play') {
      var bk = Math.min(1, score / best), bw = 86;
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; roundRect(12, 52, bw, 3, 1.5); ctx.fill();
      ctx.fillStyle = score > best ? (bestShow > 0 && Math.floor(clock * 10) % 2 ? '#fff' : '#ffe14d') : 'rgba(255,225,77,0.6)';
      roundRect(12, 52, Math.max(3, bw * bk), 3, 1.5); ctx.fill();
      if (score <= best) { ctx.fillStyle = '#fff'; ctx.fillRect(12 + bw - 1, 50, 2, 7); }
    }
    if (combo >= 2) {
      ctx.font = 'bold 16px sans-serif'; ctx.fillStyle = '#ffe14d';
      ctx.fillText(combo + 'コンボ  x' + mult().toFixed(1), 12, 68);
    }
    if (wishT > 0) {
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = wishT < 2 && Math.floor(clock * 8) % 2 ? 'rgba(191,224,255,0.4)' : '#bfe0ff';
      // 背の低い画面ではおだいの札と重ならないよう、短くしてコンボの下ではなく同じ高さの上に置く
      var shortH = topY - 40 < 74;
      ctx.fillText(shortH ? '★星 ' + Math.ceil(wishT) : '★見切りの星 ' + Math.ceil(wishT) + '秒', 12, combo >= 2 ? (shortH ? 82 : 86) : 68);
    }
    // フィーバー / PERFECT連続の玉
    var hx = W / 2, hy = 22;
    ctx.textAlign = 'center';
    if (fever > 0) {
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = Math.floor(clock * 6) % 2 ? '#fff3a0' : '#ffe14d';
      ctx.fillText('✦ 森が光ってる x2 ✦', hx, hy + 4);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(hx - 50, hy + 11, 100, 6, 3); ctx.fill();
      ctx.fillStyle = '#ffe14d'; roundRect(hx - 50, hy + 11, 100 * fever / 8, 6, 3); ctx.fill();
    } else if (perfStreak >= 2 && !tut) {
      // 序盤の画面をすっきりさせるため、PERFECTが2連続した時だけ玉を出す
      for (var p = 0; p < 5; p++) {
        ctx.fillStyle = p < perfStreak ? '#ffe14d' : 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.arc(hx - 28 + p * 14, hy, 4.5, 0, 7); ctx.fill();
      }
      if (!fevers) {
        ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText('5連PERFECTで光る', hx, hy + 19);
      }
    }
    for (var i = 0; i < 3; i++) {
      var hs = (heartT > 0 && i === lives - 1) ? 1 + 0.6 * Math.abs(Math.sin(heartT * 9)) * Math.min(1, heartT) : 1;
      if (hs > 1) {
        ctx.fillStyle = 'rgba(255,143,184,' + (0.35 * Math.min(1, heartT)) + ')';
        ctx.beginPath(); ctx.arc(W - 70 - i * 24, 28, 14 * hs, 0, 7); ctx.fill();
      }
      drawMiniMush(W - 70 - i * 24, 28, hs, i < lives);
    }
    // 仲間のホタル
    for (var g = 0; g < guard; g++) drawFirefly(W - 70 - g * 22, 56 + Math.sin(clock * 3 + g) * 2, 0.8, 1);
    // しずくの雨の残り時間
    if (rain) {
      var rk = Math.max(0, 1 - rain.t / rain.dur);
      ctx.textAlign = 'center'; ctx.font = 'bold 14px sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      var rt = '☂ しずくの雨  ' + rain.got + '粒';
      ctx.strokeText(rt, W / 2, topY - 26); ctx.fillStyle = '#bdeaff'; ctx.fillText(rt, W / 2, topY - 26);
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(W / 2 - 60, topY - 20, 120, 6, 3); ctx.fill();
      ctx.fillStyle = '#8ad8ff'; roundRect(W / 2 - 60, topY - 20, 120 * rk, 6, 3); ctx.fill();
    } else if (choir && state === 'play') {
      // しゃっくり合唱の進み具合（音符の玉）
      ctx.textAlign = 'center'; ctx.font = 'bold 14px sans-serif';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      var ct = '♪ しゃっくり合唱  ' + choir.hits + '/' + choir.n;
      ctx.strokeText(ct, W / 2, topY - 26); ctx.fillStyle = '#ffd0ee'; ctx.fillText(ct, W / 2, topY - 26);
      for (var cn = 0; cn < choir.n; cn++) {
        ctx.fillStyle = cn < choir.hits ? '#ffb0e0' : cn < choir.done ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.4)';
        ctx.beginPath(); ctx.arc(W / 2 + (cn - (choir.n - 1) / 2) * 16, topY - 14, 5, 0, 7); ctx.fill();
      }
    } else if (mission && state === 'play') {
      // おだい（ミッション）の札
      var mp = missionProg();
      var mtx = 'おだい' + (missionN + 1) + '：' + mission.text + '  ' + mp + '/' + mission.goal + ((missionN + 1) % 3 === 0 ? '  ♥' : '');
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
      // 背の低い画面ではコンボ表示と重ならないよう幅をしぼる
      var mw2 = Math.min(topY - 40 < 74 ? W - 150 : W - 44, ctx.measureText(mtx).width) + 20;
      var mx = W / 2 - mw2 / 2, my = topY - 40;
      var pin = Math.min(1, mission.t / 0.3);
      // 伸びたキノコの傘が札に近づいたら、札をうすくして傘を見やすく
      var tall = 0;
      for (var ti = 0; ti < mush.length; ti++) if (mush[ti].len > tall) tall = mush[ti].len;
      if (tall > 0.72) pin *= 0.35;
      ctx.globalAlpha = pin;
      ctx.fillStyle = 'rgba(5,30,25,0.7)'; roundRect(mx, my, mw2, 22, 11); ctx.fill();
      ctx.fillStyle = 'rgba(125,255,207,0.28)'; roundRect(mx, my, mw2 * mp / mission.goal, 22, 11); ctx.fill();
      ctx.strokeStyle = 'rgba(125,255,207,0.75)'; ctx.lineWidth = 1.2; roundRect(mx, my, mw2, 22, 11); ctx.stroke();
      ctx.fillStyle = '#d8fff0'; ctx.fillText(mtx, W / 2, my + 15, mw2 - 14);
      ctx.globalAlpha = 1;
    }
  }

  function drawWaves() {
    for (var i = 0; i < waves.length; i++) {
      var w = waves[i], k = w.t / w.life, e = 1 - Math.pow(1 - k, 3);
      var r = capR * (0.6 + e * (w.big ? 2.2 : 1.5));
      var a = 1 - k;
      ctx.strokeStyle = 'rgba(' + w.col + ',' + (a * 0.85).toFixed(3) + ')';
      ctx.lineWidth = (w.big ? 5 : 3) * a + 1;
      ctx.beginPath(); ctx.arc(w.x, w.y, r, 0, Math.PI * 2); ctx.stroke();
      if (w.big) {
        ctx.lineWidth = 2 * a + 0.5;
        ctx.beginPath(); ctx.arc(w.x, w.y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
      }
      // 集中線（びっくりのギザギザ）
      var n = w.big ? 12 : 8;
      ctx.lineWidth = w.big ? 3 : 2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (var j = 0; j < n; j++) {
        var an = w.rot + j * Math.PI * 2 / n;
        var r0 = r * 1.05, r1 = r * (1.05 + (j % 2 ? 0.2 : 0.38) * (1 - k * 0.5));
        ctx.moveTo(w.x + Math.cos(an) * r0, w.y + Math.sin(an) * r0);
        ctx.lineTo(w.x + Math.cos(an) * r1, w.y + Math.sin(an) * r1);
      }
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }

  function drawPops() {
    ctx.textAlign = 'center';
    var caps = state === 'play' ? capRects() : null;
    for (var i = 0; i < pops.length; i++) {
      var p = pops[i], k = p.t / p.life;
      var sc = k < 0.15 ? 0.6 + k / 0.15 * 0.5 : 1.1 - Math.min(0.1, (k - 0.15));
      ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      // 中央の案内が後から伸びてきた傘にかかったら、うすくして傘と顔を見せる
      if (caps && p.center) {
        p.fade = popCapHit(p, caps, true) ? Math.max(0.3, (p.fade || 1) - 0.12) : Math.min(1, (p.fade || 1) + 0.12);
        ctx.globalAlpha *= p.fade;
      }
      ctx.font = 'bold ' + Math.round(p.size * sc) + 'px sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      var y = p.y + (p.sy || 0) - k * 30;
      // 画面の端からはみ出さないように（幅を測って寄せる・長すぎる時は縮める）
      var maxW = W - 12, tw = Math.min(maxW, ctx.measureText(p.text).width);
      var x = Math.max(tw / 2 + 6, Math.min(W - tw / 2 - 6, p.x));
      ctx.strokeText(p.text, x, y, maxW);
      ctx.fillStyle = p.color; ctx.fillText(p.text, x, y, maxW);
    }
    ctx.globalAlpha = 1;
  }

  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(20,10,40,0.9)';
    roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,77,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  }

  function drawTitle() {
    var k = uiScale(), y = H * 0.2;
    ctx.save();
    ctx.translate(W / 2, y); ctx.scale(k, k); ctx.translate(-W / 2, -y);
    drawTitleInner(Math.min((W - 24) / k, 360), y);
    ctx.restore();
    drawDemoLabel();
  }
  // タイトルのデモキノコのゲージの横に「← 黄色でタップ！」（ゲージが出ている間だけ）
  function drawDemoLabel() {
    var m = mush[0];
    if (!m || !m.demo || m.phase !== 'build') return;
    var c = capPos(m);
    var gw = gaugeW(m), gy = c.y - capR * 0.72 - 20;
    var now = m.t / m.dur >= perfLine();
    var tx = now ? '← いま！ タップ！' : '← 黄色でタップ！';
    ctx.save();
    ctx.font = 'bold ' + (W >= 700 ? 16 : 13) + 'px sans-serif'; ctx.textAlign = 'left';
    var x0 = c.x + gw / 2 + 10;
    var maxW = Math.max(40, OX + PW - 10 - x0 - 12);
    var tw = Math.min(maxW, ctx.measureText(tx).width);
    var bob = now ? Math.sin(clock * 24) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    roundRect(x0 - 6 + bob, gy - 12, tw + 12, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,77,' + (now ? 0.95 : 0.5) + ')'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.fillText(tx, x0 + bob, gy + 4, maxW);
    ctx.restore();
  }
  function drawTitleInner(w, y) {
    var x = (W - w) / 2;
    panel(x, y, w, 230);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold ' + Math.min(34, w / 9) + 'px sans-serif';
    ctx.save();
    ctx.shadowColor = 'rgba(255,170,40,0.55)'; ctx.shadowBlur = 12;
    ctx.fillText('しゃっくり茸の森', W / 2, y + 50, w - 16);
    ctx.restore();
    // 説明は3行だけ（少し大きめ）。「3本破裂で終わり」はキノコのライフ印で伝える
    ctx.font = 'bold 17px sans-serif';
    var lines = [
      ['ゲージが黄色の瞬間にタップ！', '#fff'],
      ['早すぎはミス', '#ffe14d'],
      ['ウインク中は触らない', '#fff']
    ];
    for (var i = 0; i < lines.length; i++) {
      ctx.fillStyle = lines[i][1];
      ctx.fillText(lines[i][0], W / 2, y + 90 + i * 27, w - 20);
    }
    // ライフ印（3本）＝ 破裂するたびに1本へる
    ctx.fillStyle = '#ffd3dc'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('ライフ', W / 2 - 20, y + 170);
    ctx.textAlign = 'center';
    for (var li = 0; li < 3; li++) drawMiniMush(W / 2 + 4 + li * 24, y + 163, 1, true);
    playPill('▶ タップでスタート', y + 204, Math.min(w - 40, 230), 1);
    if (best > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('ベスト ' + best + '　称号コレクション ' + ownedCount() + '/' + TITLE_TOTAL, W / 2, y + 250);
    }
    // 横長の画面（PC）ではキー操作も案内
    if (W >= 700) {
      ctx.fillStyle = 'rgba(191,224,255,0.75)'; ctx.font = '12px sans-serif';
      ctx.fillText('キーボード：1〜5 または A S D F G で各列　P 一時停止　M 音', W / 2, y + (best > 0 ? 270 : 250));
    }
  }

  // 「タップで○○」のボタン風の札（ふわっと呼吸するように拡大縮小）
  function playPill(text, cy, pw, a) {
    var ph = 34, sc = 1 + 0.035 * Math.sin(clock * 5);
    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * a;
    ctx.translate(W / 2, cy); ctx.scale(sc, sc);
    var pg = ctx.createLinearGradient(0, -ph / 2, 0, ph / 2);
    pg.addColorStop(0, '#ffe98a'); pg.addColorStop(1, '#f5b93a');
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(-pw / 2, -ph / 2 + 3, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = pg;
    roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    // 光の筋がすーっと横切る
    var sx = ((clock * 0.6) % 1.6 - 0.3) * pw - pw / 2;
    ctx.save();
    roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(sx, -ph / 2); ctx.lineTo(sx + 14, -ph / 2); ctx.lineTo(sx - 2, ph / 2); ctx.lineTo(sx - 16, ph / 2); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3a1d0a'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(text, 0, 6, pw - 24);
    ctx.restore();
  }

  function newTag(x, y) {
    var a = 0.7 + 0.3 * Math.sin(clock * 8);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(0.18);
    ctx.fillStyle = 'rgba(255,70,110,' + a + ')';
    roundRect(-17, -8, 34, 16, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('NEW!', 0, 4);
    ctx.restore();
  }

  function drawOver() {
    ctx.fillStyle = 'rgba(0,0,0,' + Math.min(0.5, overT) + ')';
    ctx.fillRect(0, 0, W, H);
    if (overT < 0.3) return;
    var w = Math.min(W - 24, 340), x = (W - w) / 2, y = Math.max(70, H * 0.17);
    var k = Math.min(1, (overT - 0.3) / 0.25);
    var dy = (1 - k) * 40;
    // 背の低い画面ではパネルごと縮めて収める
    var PH = 597, osc = 1;
    if (y + PH > H - 8) {
      y = Math.max(8, H - 8 - PH);
      if (y + PH > H - 8) { osc = (H - 16) / PH; y = 8; }
    }
    // 「結果をコピー」ボタンの当たり判定（画面座標に変換して覚えておく）
    var cbw = Math.min(w - 60, W >= 700 ? 230 : 190), cby = y + dy + 573;
    copyRect = { x0: W / 2 - cbw / 2 * osc - 4, x1: W / 2 + cbw / 2 * osc + 4, y0: y + (cby - 15 - y) * osc - 4, y1: y + (cby + 15 - y) * osc + 4 };
    ctx.save();
    // 称号スタンプの着地でパネルがドンと揺れる
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake * 0.6, (Math.random() - 0.5) * shake * 0.6);
    if (osc < 1) { ctx.translate(W / 2, y); ctx.scale(osc, osc); ctx.translate(-W / 2, -y); }
    try { drawOverPanel(w, x, y + dy, k); } finally { ctx.restore(); ctx.globalAlpha = 1; }
    if (newBest && overT > 1.5) drawConfetti(overT - 1.5);
  }
  // リザルトの「スコアの流れ」グラフ（破裂＝赤、森が光った＝黄、ヌシ撃退＝金）
  function drawHistGraph(gx, gy, gw, gh, p) {
    if (DRW) DRW.histGraph(ctx, hist, histMarks, gx, gy, gw, gh, p);
    ctx.textAlign = 'center';
  }
  function drawOverPanel(w, x, y, k) {
    var mw = w - 16;
    ctx.globalAlpha = k;
    panel(x, y, w, 597);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff8fa3'; ctx.font = 'bold ' + Math.min(20, Math.floor(w / 15)) + 'px sans-serif';
    ctx.fillText('森はしゃっくりに包まれた…', W / 2, y + 32, mw);
    ctx.fillStyle = lastKill && TYPES[lastKill] ? TYPES[lastKill].col : '#e8e0c8';
    ctx.font = 'bold ' + (w < 330 ? 12 : 13) + 'px sans-serif';
    ctx.fillText(overLine, W / 2, y + 52, mw);
    // スコアのカウントアップ
    var shown = Math.round(score * Math.min(1, Math.max(0, (overT - 0.5) / 0.9)));
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif';
    ctx.fillText(String(shown), W / 2, y + 94, mw);
    // 前回との差（カウントアップが終わってから、スコアの右に小さく）
    if (prevScore >= 0 && overT > 1.4) {
      var sw0 = Math.min(mw, ctx.measureText(String(score)).width);
      var dd = score - prevScore;
      var dtx = dd > 0 ? '▲前回+' + dd : dd < 0 ? '▼前回' + dd : '前回と同じ';
      ctx.font = 'bold 12px sans-serif';
      var dxx = W / 2 + sw0 / 2 + 6, dtw = ctx.measureText(dtx).width;
      if (dxx + dtw > x + w - 8) dxx = x + w - 8 - dtw;
      if (dxx > W / 2 + sw0 / 2 - 4) {
        var dk = Math.min(1, (overT - 1.4) / 0.25);
        ctx.save();
        ctx.globalAlpha = k * dk;
        ctx.textAlign = 'left';
        ctx.fillStyle = dd > 0 ? '#b6ff8a' : dd < 0 ? '#ff9a8a' : 'rgba(255,255,255,0.6)';
        ctx.fillText(dtx, dxx, y + 80 - (1 - dk) * 6);
        ctx.restore();
      }
      ctx.textAlign = 'center';
    }
    // 記録は「起きたことだけ」を表示（0回の行は出さず、文字の量を減らす）
    var WH = 'rgba(255,255,255,0.78)';
    var lines = [
      ['止めたしゃっくり ' + cured + '回（PERFECT ' + perfects + '）', WH],
      ['最大コンボ ' + maxCombo + '　生きのびた ' + Math.floor(elapsed) + '秒', WH]
    ];
    var ex = [];
    if (bestGap < 9) ex.push(['いちばんギリギリ：ヒックの' + bestGap.toFixed(2) + '秒前' + (gods ? '（神 ' + gods + '回）' : ''), bestGap <= 0.05 ? '#ffe14d' : '#bfe0ff', 1]);
    if (missionsDone) ex.push(['おだい達成 ' + missionsDone + '個' + (revived ? '（♥' + revived + '）' : ''), '#7dffcf']);
    if (bossCount) ex.push(['ヌシ撃退 ' + bossWins + '/' + bossCount + '回', bossWins ? '#ffd166' : WH]);
    if (choirs) ex.push(['合唱ぜんぶ ' + choirAll + '/' + choirs + '回', '#ffb0e0']);
    if (fevers) ex.push(['森が光った ' + fevers + '回', '#fff3a0']);
    if (dodged) ex.push(['いたずら見切り ' + dodged + '回', '#d69aff']);
    if (fooled) ex.push(['だまされ ' + fooled + '回', WH]);
    if (chains) ex.push(['ついでに止めた ' + chains + '回', WH]);
    if (cliffs) ex.push(['崖っぷちセーブ ' + cliffs + '回', '#ff9ae0']);
    if (saves) ex.push(['ギリギリ救出 ' + saves + '回', WH]);
    if (guardUsed) ex.push(['ホタルの助け ' + guardUsed + '回', '#fff38a']);
    if (drops) ex.push(['しずく ' + drops + '個', '#8ad8ff']);
    if (rainGot) ex.push(['雨 ' + rainGot + '粒', '#8ad8ff']);
    if (wishes) ex.push(['流れ星 ' + wishes + '回', '#bfe0ff']);
    // 短いものは2つずつ1行に（長い行はそのまま1行）
    for (var ei = 0; ei < ex.length && lines.length < 7;) {
      var e1 = ex[ei];
      if (e1[2] || ei + 1 >= ex.length || ex[ei + 1][2]) { lines.push([e1[0], e1[1]]); ei++; }
      else { lines.push([e1[0] + '　' + ex[ei + 1][0], e1[1]]); ei += 2; }
    }
    lines.push(['たどりついた：' + forestOf(level).name, WH]);
    var ly0 = y + 120 + (9 - lines.length) * 19 / 2;
    ctx.font = '13px sans-serif';
    for (var li = 0; li < lines.length; li++) {
      ctx.fillStyle = lines[li][1];
      ctx.fillText(lines[li][0], W / 2, ly0 + li * 19, mw);
    }
    var nemesis = null, nm = 0;
    for (var t in burstBy) if (burstBy[t] > nm) { nm = burstBy[t]; nemesis = t; }
    if (nemesis) {
      ctx.fillStyle = TYPES[nemesis].col; ctx.font = 'bold 13px sans-serif';
      ctx.fillText('いちばん手を焼いた：' + TYPES[nemesis].name + (nemesis === 'boss' ? '' : 'キノコ'), W / 2, y + 295, mw);
    }
    drawHistGraph(x + 14, y + 304, w - 28, 44, Math.min(1, Math.max(0, (overT - 0.5) / 0.9)));
    var R = result || { rank: '', specials: [], count: 0, next: 0 };
    y += 48;
    if (overT > 1.5) {
      var pk = Math.min(1, (overT - 1.5) / 0.2);
      ctx.save();
      ctx.translate(W / 2, y + 323);
      ctx.scale(1 + (1 - pk) * 0.8, 1 + (1 - pk) * 0.8);
      ctx.fillStyle = '#ffe14d'; ctx.font = 'bold ' + Math.min(19, Math.floor(w / 16)) + 'px sans-serif';
      var rmw = mw - 80;
      ctx.fillText('称号：' + R.rank, 0, 0, rmw);
      if (R.rankNew) newTag(Math.min(rmw, ctx.measureText('称号：' + R.rank).width) / 2 + 18, -14);
      ctx.restore();
    }
    // あだ名（プレイの内容でもらえる特別な称号）
    for (var si = 0; si < R.specials.length; si++) {
      var st = 1.9 + si * 0.35;
      if (overT < st) break;
      var sk = Math.min(1, (overT - st) / 0.2);
      var sp = R.specials[si];
      ctx.save();
      ctx.translate(W / 2, y + 347 + si * 21);
      ctx.scale(1 + (1 - sk) * 0.6, 1 + (1 - sk) * 0.6);
      ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#ffb0e0';
      var stx = 'あだ名：' + sp.n;
      var smw = mw - 76;
      ctx.fillText(stx, 0, 0, smw);
      if (sp.isNew) newTag(Math.min(smw, ctx.measureText(stx).width) / 2 + 16, -11);
      ctx.restore();
    }
    if (overT > 1.5) {
      var by2 = y + 347 + Math.max(1, R.specials.length) * 21 + (R.specials.length ? 4 : -4);
      ctx.font = (w < 330 ? 12 : 13) + 'px sans-serif';
      ctx.fillStyle = newBest ? '#b6ff8a' : 'rgba(255,255,255,0.7)';
      ctx.fillText((newBest ? '★ ベスト更新！ ★' : 'ベスト ' + best) + '　称号コレクション ' + R.count + '/' + TITLE_TOTAL, W / 2, by2, mw);
      if (R.next > 0) {
        ctx.fillStyle = 'rgba(255,225,77,0.75)'; ctx.font = '12px sans-serif';
        ctx.fillText('次の称号「' + R.nextName + '」まで あと' + R.next + '点', W / 2, by2 + 19, mw);
      }
    }
    if (overT > 2.4 && overHint) {
      // 次へのヒント（いちばん多かった失敗から）
      var hk = Math.min(1, (overT - 2.4) / 0.4);
      ctx.globalAlpha = k * hk;
      ctx.fillStyle = 'rgba(125,255,207,0.12)';
      roundRect(x + 10, y + 440, w - 20, 24, 8); ctx.fill();
      ctx.fillStyle = '#9dffd9'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(overHint, W / 2, y + 457, mw - 12);
      ctx.globalAlpha = k;
    }
    if (overT > 1.2 && overT > overSkip) {
      var pa = Math.min(1, (overT - Math.max(1.2, overSkip)) / 0.25);
      // PC（横長の画面）ではキー操作も札の中で案内
      var pcK = W >= 700;
      playPill(pcK ? '▶ クリック / Space でもう一度' : '▶ タップでもう一度', y + 485, Math.min(mw - 20, pcK ? 290 : 230), pa);
      // 結果をコピー（Xなどに貼りつけて自慢できる）
      var cw = Math.min(w - 60, pcK ? 230 : 190), cy2 = y + 525, done = clock - copiedAt < 1.6;
      ctx.save();
      ctx.globalAlpha = k * pa;
      ctx.fillStyle = done ? 'rgba(125,255,207,0.25)' : 'rgba(255,255,255,0.08)';
      roundRect(W / 2 - cw / 2, cy2 - 13, cw, 26, 13); ctx.fill();
      ctx.strokeStyle = done ? '#7dffcf' : 'rgba(191,224,255,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = done ? '#9dffd9' : '#cfe6ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(done ? (copyOk ? '✓ コピーしました！' : 'コピーできませんでした') : (pcK ? '結果をコピーして自慢する（C）' : '結果をコピーして自慢する'), W / 2, cy2 + 4, cw - 16);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // ===== 見物キノコ（PCなど横長の画面で、遊ぶ範囲の外の左右に並ぶ観客） =====
  //  中身は crowd.js（読めなかった時は何もしない）
  var CROWD = window.HicCrowd ? window.HicCrowd({
    ctx: ctx, COLORS: COLORS, roundRect: roundRect,
    get: function () {
      var f = crowdFocus();
      return { OX: OX, PW: PW, W: W, H: H, groundY: groundY, state: state, clock: clock, tense: f.tense, now: f.now, fx: f.fx, fy: f.fy,
        best: best, score: score };
    }
  }) : null;
  // 見物キノコが見つめる先：いちばんヒック寸前のキノコ（黄色の瞬間は息をのむ）
  function crowdFocus() {
    var b = 0, bm = null;
    if (state === 'play') {
      for (var i = 0; i < mush.length; i++) {
        var m = mush[i];
        if (m.born < 0.2 || m.phase !== 'build' || m.feint || m.locked) continue;
        var s = m.t / m.dur;
        if (s > b) { b = s; bm = m; }
      }
    }
    var c = bm ? capPos(bm) : null;
    return { tense: b, now: !!bm && b >= perfLine(), fx: c ? c.x : OX + PW / 2, fy: c ? c.y : groundY - 120 };
  }
  function crowdReact(kind, text) { if (CROWD) CROWD.react(kind, text); }
  function drawCrowd() { if (CROWD) CROWD.draw(); }
  function draw() {
    ctx.save();
    if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, W, H);
    // レベルごとの森の色
    if (tint.top[3] > 0.005 || tint.bot[3] > 0.005) {
      var tg = ctx.createLinearGradient(0, 0, 0, H);
      tg.addColorStop(0, 'rgba(' + Math.round(tint.top[0]) + ',' + Math.round(tint.top[1]) + ',' + Math.round(tint.top[2]) + ',' + tint.top[3].toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(' + Math.round(tint.bot[0]) + ',' + Math.round(tint.bot[1]) + ',' + Math.round(tint.bot[2]) + ',' + tint.bot[3].toFixed(3) + ')');
      ctx.fillStyle = tg; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    for (var mi = 0; mi < motes.length; mi++) {
      var mo = motes[mi], mk = mo.t / mo.life;
      ctx.globalAlpha = Math.sin(mk * Math.PI) * 0.55;
      ctx.fillStyle = mo.col;
      ctx.beginPath(); ctx.arc(mo.x, mo.y, 1.6, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawCrowd();
    // ヌシ登場中は地面がうっすら金色に
    if (bossSaved) {
      var bg2 = ctx.createRadialGradient(slotX(2), groundY, 10, slotX(2), groundY, colW * 2.2);
      bg2.addColorStop(0, 'rgba(255,209,102,' + (0.22 + 0.08 * Math.sin(clock * 3)) + ')');
      bg2.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = bg2; ctx.fillRect(0, topY, W, H - topY);
    }
    // フィーバー（森が光る）
    if (fever > 0) {
      var fa = Math.min(1, fever) * (0.16 + 0.06 * Math.sin(clock * 6));
      var fg = ctx.createLinearGradient(0, topY, 0, groundY);
      fg.addColorStop(0, 'rgba(255,230,120,0)');
      fg.addColorStop(1, 'rgba(255,230,120,' + fa + ')');
      ctx.fillStyle = fg; ctx.fillRect(0, topY, W, groundY - topY);
    }
    for (var f = 0; f < flies.length; f++) {
      var fl = flies[f], fk = fl.t / fl.life;
      var fal = Math.sin(fk * Math.PI) * (0.6 + 0.4 * Math.sin(clock * 10 + fl.ph));
      ctx.fillStyle = 'rgba(255,240,140,' + fal * 0.25 + ')';
      ctx.beginPath(); ctx.arc(fl.x, fl.y, 7, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,200,' + fal + ')';
      ctx.beginPath(); ctx.arc(fl.x, fl.y, 2.2, 0, 7); ctx.fill();
    }
    // タップした列の光
    for (var q = 0; q < colFx.length; q++) {
      var cfx = colFx[q], ca = (1 - cfx.t / 0.3) * 0.22;
      ctx.fillStyle = cfx.res === 'perfect' ? 'rgba(255,225,77,' + ca + ')' : cfx.res === 'good' ? 'rgba(138,240,255,' + ca + ')' : cfx.res === 'bad' ? 'rgba(255,120,120,' + ca + ')' : 'rgba(255,255,255,' + ca * 0.5 + ')';
      ctx.fillRect(OX + cfx.slot * colW, topY, colW, groundY - topY);
    }
    // 空きスロットの芽
    if (state === 'play') {
      for (var s = 0; s < SLOTS; s++) {
        if (!mushAt(s)) {
          ctx.fillStyle = 'rgba(150,220,120,0.5)';
          ctx.beginPath(); ctx.ellipse(slotX(s), groundY - 3, 5, 4, 0, Math.PI, Math.PI * 2); ctx.fill();
        }
      }
    }
    // しずくで一時停止中（青い光）
    if (calmAll > 0) {
      ctx.fillStyle = 'rgba(120,200,255,' + Math.min(1, calmAll) * 0.12 + ')';
      ctx.fillRect(0, topY, W, groundY - topY);
    }
    drawDanger();
    for (var i = 0; i < mush.length; i++) drawMush(mush[i]);
    drawWaves();
    drawDrop();
    drawStar();
    drawRain();
    drawParts();
    drawPops();
    ctx.restore();
    if (flash > 0) { ctx.fillStyle = 'rgba(255,80,80,' + flash * 0.4 + ')'; ctx.fillRect(0, 0, W, H); }
    if (lives === 1 && state === 'play' && !tut) {
      // ラスト1本：画面のふちが心臓の鼓動のように赤く脈打つ
      var hb = Math.pow(Math.max(0, Math.sin(clock * 5.2)), 6);
      var lv = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.72);
      lv.addColorStop(0, 'rgba(255,40,70,0)'); lv.addColorStop(1, 'rgba(255,40,70,' + (0.1 + 0.16 * hb).toFixed(3) + ')');
      ctx.fillStyle = lv; ctx.fillRect(0, 0, W, H);
    }
    if (godFlash > 0 && state === 'play') {
      // 神タイミング：画面のふちが金色にキラッ
      var gk = godFlash / 0.35;
      var gv = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      gv.addColorStop(0, 'rgba(255,225,77,0)'); gv.addColorStop(1, 'rgba(255,225,77,' + (0.45 * gk).toFixed(3) + ')');
      ctx.fillStyle = gv; ctx.fillRect(0, 0, W, H);
    }
    if (slowT > 0) {
      // スロー中のふち暗転
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(40,0,10,' + Math.min(1, slowT * 2) * 0.55 + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    if (state === 'play') {
      drawHUD();
      if (banner) {
        // 「森のヌシ あらわる」「しずくの雨」などの帯
        var bk = Math.max(0, Math.min(1, banner.t / 0.4, (2.6 - banner.t) / 0.25));
        // 伸びたキノコの傘が帯の高さにある時は、帯をうすくして傘を見せる
        var bcs = capRects();
        for (var bi = 0; bi < bcs.length; bi++) {
          if (bcs[bi].y1 > H * 0.2 && bcs[bi].y0 + 42 < H * 0.2 + 54) { bk *= 0.45; break; }
        }
        ctx.fillStyle = 'rgba(' + banner.bg + ',' + 0.75 * bk + ')';
        ctx.fillRect(0, H * 0.2, W, 54);
        ctx.globalAlpha = bk;
        ctx.fillStyle = banner.col;
        ctx.fillRect(0, H * 0.2, W, 2); ctx.fillRect(0, H * 0.2 + 52, W, 2);
        ctx.textAlign = 'center'; ctx.font = 'bold ' + Math.min(24, Math.floor(W / 14)) + 'px sans-serif';
        var bxo = (1 - bk) * 60;
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
        ctx.strokeText(banner.text, W / 2 + bxo, H * 0.2 + 36);
        ctx.fillText(banner.text, W / 2 + bxo, H * 0.2 + 36);
        ctx.globalAlpha = 1;
      }
      if (tut) drawTut();
    } else if (state === 'title') {
      drawTitle();
    } else if (state === 'over') {
      drawHUD();
      drawOver();
    }
  }

  // ===== ループ =====
  var last = 0;
  function loop(ts) {
    var dt = last ? (ts - last) / 1000 : 0.016;
    last = ts;
    if (dt > 0.05) dt = 0.05;
    try {
      if (paused && state !== 'play') paused = false;
      if (paused) {
        draw();
        drawPause();
      } else {
        var spd = 1;
        // ヒットストップ（神タイミング・崖っぷちセーブの「タメ」）
        if (hitStop > 0) { hitStop -= dt; spd = 0.06; }
        else if (slowT > 0) { slowT -= dt; spd = 0.3; }
        else if (resumeT > 0) { resumeT = Math.max(0, resumeT - dt); spd = 1 - resumeT; }
        if (godFlash > 0) godFlash = Math.max(0, godFlash - dt);
        update(dt * spd);
        draw();
      }
    } catch (e) {
      // 止まらないように握りつぶす
    }
    requestAnimationFrame(loop);
  }

  // 一時停止（アプリを切り替えた時など）
  var paused = false;
  var hitStop = 0, godFlash = 0, resumeT = 0;
  // 再開した直後は0.6秒だけゆっくり動かして、心の準備をさせる（いきなりヒックで破裂しないように）
  function resumePlay() {
    paused = false; last = 0;
    if (state === 'play') resumeT = 0.6;
  }
  function drawPause() {
    ctx.fillStyle = 'rgba(10,5,25,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('ひとやすみ中…', W / 2, H * 0.44);
    ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif';
    ctx.fillText('キノコたちも息をとめて待っている', W / 2, H * 0.44 + 30);
    var pcK = W >= 700;
    playPill(pcK ? '▶ クリック / キーで再開' : '▶ タップで再開', H * 0.44 + 70, Math.min(W - 60, pcK ? 250 : 200), 1);
    clock += 0.016;
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'play') paused = true;
  });

  window.addEventListener('resize', resize);
  resize();
  setupTitle();
  try { if (/result/.test(location.hash || '')) previewResult(); } catch (e) { state = 'title'; setupTitle(); }
  requestAnimationFrame(loop);
})();
