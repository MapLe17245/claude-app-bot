// 福引き一等、山。 本体
(() => {
  'use strict';
  const cv = document.getElementById('c'), c = cv.getContext('2d');
  const { rr, circle, text, clamp } = Art;
  const PI = Math.PI, TAU = PI * 2, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const adiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  // ---------- 画面 ----------
  const LW = 390;
  let LH = 700, scale = 1, ox = 0, dpr = 1, dprCap = 2, CX = 195, CY = 480, GROUND = 290, cam = 0; // cam:町を大きく見せるために、ガラポンを下げている量
  // 縦の短い画面（PCなど）では、ガラポンを少し縮めて、そのぶん町を広く見せる。DS:今の縮み DSm:営業中の縮み deck:1なら縮めない（結果と差し入れの画面は、下に広い場所がいる）
  let DS = 1, DSm = 1, deck = 0;
  const SX = x => CX + x * DS, SY = y => CY + y * DS; // ガラポンの中の座標 → 画面の座標
  function setCam(v) { cam = v; DS = DSm + (1 - DSm) * deck; CY = LH - 27 - 189 * DS + cam; GROUND = CY - 188 * DS; }
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); // 動きをへらす設定の人には、ゆれと光を弱く
  let seenW = 0, seenH = 0, seenD = 0; // 前に合わせたときの画面の大きさ（frame で、ずれていないか見る）
  function resize() {
    seenW = window.innerWidth; seenH = window.innerHeight; seenD = window.devicePixelRatio;
    const W = Math.max(1, seenW), H = Math.max(1, seenH);
    dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    const sw = Math.min(W, H * 0.62);
    scale = sw / LW; ox = (W - sw) / 2; LH = H / scale;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px'; // アドレスバーが出入りするスマホでも、絵がのびず、さわった場所もずれない
    DSm = clamp((LH - 337) / 377, 0.86, 1); setCam(cam);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- 定数 ----------
  let NS = 8, A = 142;    // ドラムの角の数と、中心から壁まで
  const SHAPES = [8, 6, 4, 3, 5]; // 日がわりの形
  function setShape(n) { NS = n; A = 153.7 * Math.cos(PI / n); }
  const BR = 19;          // 玉の半径
  const GH = 26;          // 穴の半分の幅
  const CHUTE = 15;       // 穴の筒の長さ
  const G = 1150, SUB = 8;
  const START_TIME = 80, MAX_TIME = 90;
  const BEST_KEY = 'gomi024_best';

  // ---------- 状態 ----------
  let state = 'title', phase = 'wish', now = 0, phaseT = 0;
  let score = 0, best = 0, newBest = false, day = 1, served = 0, quota = 5, time = START_TIME, combo = 0, maxCombo = 0;
  let wish = 'moon', lastWish = '', wishLine = '', kind = 0, custX = 60, mood = 'wait', hits = 0;
  let balls = [], town = [], effects = [], flying = null, parts = [], floats = [], banner = null;
  let lid = true, shake = 0, beatT = 0, catT = 1.5, paw = null, lastSec = 99, usedSpin = 0;
  const drum = { ang: -PI / 2, w: 0, pend: 0 };
  const grav = { x: 0, y: G, ang: PI / 2, ux: 0, uy: 1 };
  const ptr = { id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0, lx: 0, ly: 60 };
  const keys = { l: false, r: false };
  try { best = Math.max(0, parseInt(localStorage.getItem(BEST_KEY), 10) || 0); } catch (e) {}

  // 大放出・化学反応・お客さんの個性
  const SEEN_KEY = 'gomi024_seen', RKEYS = Object.keys(REACTS), FEVER_TIME = 9, FGH = 42;
  let gh = GH, gauge = 0, feverT = 0, feverN = 0, flies = [], reacts = [], seen = [], newSeen = [];
  let order = { mode: 'one', left: 1, wait: 0, max: 1 }, wish2 = '', lastMode = '', again = false, reactDur = 1.6;
  let counts = {}, total = 0, townLv = 0, news = null, flash = 0, lastSeg = 0, bookOpen = false;
  let stock = ['sea', 'moon', 'fes', 'cat', 'tis'], task = null, tasksDone = 0, talk = null, openT = 0, held = '', quicks = 0, chatT = 3, guide = 0, demoT = 1.2, photo = false, photoAt = 0;
  try { seen = String(localStorage.getItem(SEEN_KEY) || '').split(',').filter(k => REACTS[k]); } catch (e) {}

  // 差し入れ（日の終わりに1つえらぶ）・居ついたお客さん
  // お知らせは順番に1つずつ出す。時間の増減は時計のとなりに出す
  let newsQ = [], tmPop = null, lvAt = -9;
  function say(s, wait) { newsQ.push({ s, t: -(wait || 0) }); if (newsQ.length > 3) newsQ.shift(); }
  // 時間の出入り。ふえる時間と上限は日ごとにへる（はじめての人は2〜3日目、上手な人は6〜7日目あたりで閉店になる目安）
  const capTime = () => Math.max(50, MAX_TIME - 8 * (day - 1)); // 90, 82, 74, 66, 58, 50…
  const hitTime = () => [5, 3, 2, 2][day - 1] || 1;             // 的中
  const goldTime = () => [25, 18, 14, 11, 9][day - 1] || 8;     // 一等
  const taskTime = () => day < 3 ? 12 : day < 4 ? 8 : 6;        // お願い
  const extraTime = () => day < 4 ? 3 : 1;                      // 化学反応・福袋
  function addTime(n) {
    const t0 = time;
    time = n > 0 ? Math.max(time, Math.min(time + n, capTime())) : Math.max(0.5, time + n);
    const v = n > 0 ? Math.round(time - t0) : n;
    if (v) tmPop = { v: v + (tmPop && tmPop.t < 0.3 ? tmPop.v : 0), t: 0 };
  }
  const mark = () => has('sea') ? '▲' : '▼'; // 玉が出る向きの印

  let perk = {}, choices = [], pickSel = -1, bunLeft = 0, safes = 0, residents = [], hopT = 0;
  // 勲章
  const MEDAL_KEY = 'gomi024_medal', MKEYS = Object.keys(MEDALS);
  let medals = [], newMedals = [], misses = 0, bookPage = 0;
  try { medals = String(localStorage.getItem(MEDAL_KEY) || '').split(',').filter(k => MEDALS[k]); } catch (e) {}
  const MEDAL_OK = {
    hit: () => hits >= 1, gold: () => counts.gold >= 1, combo: () => maxCombo >= 5, quick: () => quicks >= 5, fever: () => feverN >= 25,
    react: () => reacts.length >= 5, task: () => tasksDone >= 2, cat: () => counts.cat >= 5, sea: () => counts.sea >= 5, miss: () => misses >= 5,
    big: () => total >= 60, day4: () => day >= 5, day7: () => day >= 7, pt: () => score >= 10000
  };
  function checkMedals() {
    for (const k of MKEYS) {
      if (medals.indexOf(k) >= 0 || !MEDAL_OK[k]()) continue;
      medals.push(k); newMedals.push(k);
      try { localStorage.setItem(MEDAL_KEY, medals.join(',')); } catch (e) {}
      if (rookie) continue; // はじめての人には、遊んでいる間は出さない。結果画面で知らせる
      say('勲章「' + MEDALS[k][0] + '」'); Sound.task();
    }
  }
  // 最初の2人は練習：ちがう玉はフタが弾き、ほしい玉は穴に寄る。時計も止まる（1人25秒まで）
  // 前に800点以上とった人は常連。練習をとばして、そのぶん時間を10秒ふやす
  let rookie = true;
  let duckK = 0; // お知らせの札をよけて、アドバルーンと月が下がっている度合い（0〜1）
  let hushK = 0; // お知らせの札が出ている間、すぐ上の「3連続！」の文字をしまっておく度合い（0〜1）
  const fewTalk = () => rookie && day < 3; // はじめての人の2日目まで。店の人の声・玉のひとりごと・称号のお知らせは出さない
  const quiet = () => day === 1 && rookie; // はじめての人の1日目。注文と穴の案内だけに集中してもらう
  const coach = () => quiet() && served < 2;
  let shopVoice = false; // 届いたとき、お客さんの代わりに店の人がひとこと言う（吹き出しは同時に1つまで）
  const warmUp = () => coach() && (phase !== 'wish' || phaseT < 25);
  // ちがう玉は、穴のふちで少しだけふんばる（この秒数のうちに回せば、落ちない）。山が気絶している間は長めに耐える
  const gripMax = () => coach() ? Infinity : (day === 1 ? 0.9 : day === 2 ? 0.65 : day === 3 ? 0.5 : 0.38) * (wish === 'gold' && balls.some(b => b.type === 'gold' && b.stun > 0) ? 1.8 : 1);
  // 練習中の手助け：▼の近くで手をはなすとぴたっと止まる。迷っていると店長が回して見せる
  let idleT = 0, tryT = 0, alignT = 0, helpOn = false, showing = false, nudge = 0;
  let tapN = 0; // 練習中、回さずにタップだけした回数。3回つづいたら「押したまま回す」と教える
  const onlyTaps = () => tapN >= 3 && coach();
  function coachTick(dt) {
    helpOn = showing = false;
    if (state !== 'play' || phase !== 'wish' || !coach() || banner) { idleT = tryT = alignT = 0; return; }
    const busy = ptr.id !== null || keys.l || keys.r, d = adiff(grav.ang, drum.ang), ad = Math.abs(d);
    const turning = busy && (ptr.id === null || ptr.moved >= 12); // タップしただけでは、回したことにしない。数えると、タップばかりの人にお手本が出なくなる
    if (turning) tapN = 0;
    idleT = turning ? 0 : idleT + dt; tryT += dt;
    alignT = !lid && ad < 0.4 ? alignT + dt : Math.max(0, alignT - dt);
    if (!busy) {
      if (!lid && ad < 0.9 && Math.abs(drum.w) < 2.5) { helpOn = true; nudge = clamp(d * 5, -1.6, 1.6) + (alignT > 1 ? Math.sin(now * 6) * 0.9 : 0); }
      else if (idleT > (tryT > 9 ? 0.9 : 3.5)) { helpOn = showing = true; nudge = aimS * 1.2; }
    }
    if (alignT > 1.8 && !balls.some(b => b.slip)) { // ほかの玉につかえているときは、すりぬけて出てくる
      const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
      let best1 = null, bd = 1e9;
      for (const b of balls) if (wants(b.type)) { const q = Math.hypot(b.x - hx, b.y - hy); if (q < bd) { bd = q; best1 = b; } }
      if (best1) best1.slip = true;
    }
  }
  // お客さんの期待（1:ほしい玉が穴のそば −1:ちがう玉が落ちそう）と、玉が出た瞬間の判定
  let hope = 0, hopeT = 0, hopeLine = '', verdict = null, hitstop = 0, duskV = 0, overPop = 0, stamped = false, starTold = false;
  function hopeTick(dt) {
    let q = 0;
    if (state === 'play' && phase === 'wish' && !lid) {
      const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
      for (const b of balls) {
        if (b.type === 'fuku') continue;
        if (!wants(b.type)) { if (b.grip > 0.04 && !coach()) { q = -1; break; } }
        else if (Math.hypot(b.x - hx, b.y - hy) < 56) q = 1;
      }
    } else hopeT = 0;
    if (q) { if (q !== hope) hopeLine = pick(HOPES[q > 0 ? 0 : 1]); hope = q; hopeT = 0.5; }
    else { hopeT -= dt; if (hopeT <= 0) hope = 0; }
  }
  const missTime = () => day === 1 ? 2 : day < 4 ? 3 : 4; // まちがえたときに減る秒数
  const mousePC = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  let aimS = 1, upOk = false; // upOk:海のとき、上向きの穴から1回出せた。それまでは、はじめての人に矢印を出す
  let lidK = 0; // フタの開きぐあい（見た目だけ。0:閉 1:開）
  const OT = 1.15, overT = () => phaseT - OT; // 閉店：シャッターがおりきってから、結果を出す
  let slammed = false;
  let dangerT = 0; // ちがう玉が落ちそうになったあと、逃がし方の案内を出しておく時間
  // 町が育ったとき・一等が届いたとき・最高記録のときに、空へ上がる花火
  let fwN = 0, fwT = 0;
  function fireworks(dt) {
    if (fwN <= 0 || (fwT -= dt) > 0) return;
    fwN--; fwT = rnd(0.22, 0.38);
    const x = rnd(40, LW - 40), y = rnd(64, Math.max(90, GROUND - 120)), col = pick(['#ffe14a', '#ff7aa8', '#7be0ff', '#9dff9d', '#ffb36b']), n = calm ? 8 : 20;
    if (parts.length < 320) for (let i = 0; i < n; i++) { // 紙ふぶきと重なっても見えるように、上限は多め
      const a = i * TAU / n, v = i % 2 ? 135 : 80;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.6, 0.95), col: i % 2 ? col : '#fff', s: 3.2, g: 70 });
    }
    Sound.firework();
  }
  // 閉店のおまけ時間・くるくる上がる点・記録更新のお知らせ・つつかれたお客さんのジャンプ
  let lateT = 0, dispScore = 0, bestTold = false, custHop = 0, rankTold = 0, saleTold = false;
  // 一等の山が穴にかかった瞬間：時間がゆっくりになり、ガラポンに寄る
  let drama = 0, dramaT = 0, dramaCd = 0;
  function dramaTick(raw) {
    let on = false;
    dramaCd = Math.max(0, dramaCd - raw);
    const g = state === 'play' && phase === 'wish' && wish === 'gold' && !lid ? balls.find(b => b.type === 'gold') : null;
    if (g) {
      const d = Math.hypot(g.x - Math.cos(drum.ang) * A, g.y - Math.sin(drum.ang) * A);
      if (d < 50 && Math.abs(adiff(drum.ang, grav.ang)) < 0.7 && (dramaT > 0 || dramaCd <= 0)) {
        if (!dramaT) {
          dramaCd = 3; float('出るか…！？', CX, CY - 64, '#ffe14a', 28);
          for (let i = 0; i < 7; i++) Sound.tone(125, 0.1, 0.12 + i * 0.03, 'sine', 62, i * 0.11); // 太鼓の連打
        }
        dramaT += raw; on = dramaT < 0.9;
      } else if (d > 85) dramaT = 0;
    } else dramaT = 0;
    drama += ((on ? 1 : 0) - drama) * Math.min(1, raw * 9);
  }
  // 前回の点とくらべる
  const LAST_KEY = 'gomi024_last';
  let lastScore = 0, prevScore = 0, oldBest = 0;
  try { lastScore = Math.max(0, parseInt(localStorage.getItem(LAST_KEY), 10) || 0); } catch (e) {}
  function scoreNote() {
    const n = v => v.toLocaleString('ja-JP');
    if (newBest) return oldBest > 0 ? '最高記録！ いままでより +' + n(score - oldBest) + '点' : '最高記録！';
    if (score < best && score >= best * 0.7) return 'おしい！ 最高記録まで、あと' + n(best - score) + '点';
    return '最高 ' + n(best) + '点' + (prevScore > 0 && score > prevScore ? '・前回より +' + n(score - prevScore) + '点' : '');
  }
  // 前回の町。次に開いたとき、タイトルの町として残っている
  const TOWN_KEY = 'gomi024_town';
  let lastTown = null, baseN = 1;
  try {
    const o = JSON.parse(localStorage.getItem(TOWN_KEY) || 'null');
    if (o && o.c) {
      const cn = {}; let n = 0;
      for (const k of Object.keys(PRIZES)) { const v = clamp(Math.floor(Number(o.c[k]) || 0), 0, 999); if (v) { cn[k] = v; n += v; } }
      if (n) lastTown = { cn, n, m: (Array.isArray(o.m) ? o.m : []).slice(-3).map(v => clamp(Math.floor(Number(v) || 0), 0, MTS.length - 1)) };
    }
  } catch (e) {}
  let plays = lastTown || lastScore > 0 ? 1 : 0; // 2回目からは、練習の注文も毎回かわる
  function baseTown(v) { // タイトルの町。はじめての人には、一等の山
    const a = [];
    if (!lastTown) a.push({ type: 'gold', born: -9, landed: true, v });
    else {
      lastTown.m.forEach(q => a.push({ type: 'gold', born: -9, landed: true, v: q }));
      for (const k of Object.keys(lastTown.cn)) if (k !== 'gold' && k !== 'wind') for (let i = 0; /* 台風の渦は、止まった町では描画の乱れに見えるので出さない */ i < Math.min(k === 'moon' ? 1 : k === 'fes' ? 2 : 4, lastTown.cn[k]); /* 月とちょうちんは、多いと題名と町の名前に重なる */ i++) a.push({ type: k, born: -9, landed: true, mini: true, v: 0 });
    }
    baseN = a.length;
    return a;
  }
  // 手ざわり：穴が▼に合った瞬間の「カチッ」・景品が着いた瞬間の町のゆれ・連続的中の文字のはね
  let alOn = false, alAt = -9, punch = 0, comboAt = -9;
  // 満足したお客さんは、宙返りで屋根へとびのる。日がかわると、新しいガラポンが空から降ってくる（どちらも見た目だけ）
  let custGone = false, dropT = 0, landAt = -9;
  const DROP = 0.55;
  // ガラポンの材質も日がわり（ふち・地の色・着地の音の高さ）：木・竹・金・鉄・藍・桃
  const SKIN = [['#7a4a26', '#c98a4b', 330], ['#3d6a2c', '#a8d46a', 760], ['#8a6414', '#f0c44a', 1568], ['#3c434c', '#b3bec9', 1175], ['#1f3a63', '#6f9fd8', 523], ['#8a3a5c', '#f29abb', 880]];
  const skin = () => SKIN[(Math.max(1, day) - 1) % SKIN.length];
  function leapTick(leaving) {
    const r = residents[residents.length - 1];
    if (!r || r.born !== Infinity || !(leaving || (phase === 'clear' && phaseT > 3.2))) return;
    r.born = now; r.x0 = custX; custGone = true; Sound.leap();
  }
  function dropTick(dt) {
    if (dropT <= 0 || (dropT -= dt) > 0) return;
    dropT = 0; landAt = now; shake = Math.max(shake, 15); punch = Math.max(punch, 0.6); Sound.boom(false); buzz(40);
    Sound.tone(skin()[2], 0.5, 0.16, 'triangle', skin()[2] * 0.97); Sound.tone(skin()[2] * 1.5, 0.3, 0.08, 'sine', 0, 0.02);
    for (const b of balls) { b.vy -= rnd(180, 380); b.vx += rnd(-90, 90); }
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; parts.push({ x: CX + s * rnd(70, 130), y: SY(rnd(140, 176)), vx: s * rnd(40, 220), vy: -rnd(10, 110), t: 0, life: rnd(0.4, 0.9), col: pick(['#d9c6a0', '#c3ab82', '#efe2c4']), s: rnd(4, 11), g: 40 }); }
  }
  // はじめての景品・はじめての化学反応・一等のときは、ガラポンが下がって、町が大きく見える
  let cine = false, camOn = false;
  // はじめての化学反応は、その絵を空のまんなかの丸い窓に大きく出す（spot）。bigK は、気球がかくれている度合い（窓と、大きな月のじゃまをしない）
  let spot = null, bigK = 0;
  const bigMoon = () => { const m = town[town.length - 1]; return !!m && !!m.show && now - m.born < 1.6; };
  function spotTick(dt) {
    if (spot) { spot.t += dt; if (spot.t > Art.SPOT_T) spot = null; }
    bigK += ((state === 'play' && (spot || bigMoon()) ? 1 : 0) - bigK) * Math.min(1, dt * 9);
  }
  function drawSpot() { // 上の点の帯と、店の屋根のあいだにおさめる
    if (!spot) return;
    const roof = Art.roofY(GROUND, 2), r = clamp((roof - 78) / 2 - 14, 46, 96);
    Art.spot(c, spot.key, CX, (76 + roof) / 2 - 4, r, spot.t, spot.label);
  }
  // はじめて届いたとき、空のまんなかに大きく降ってくる景品（絵は town.js の grand・bigLantern と、月の所）
  // 5つ目・10個目…の節目でも、もう一度大きく降ってくる（2日目からも、驚きが続くように）
  const isBig = n => n === 1 || n % 5 === 0;
  const manyLine = (type, n) => n % 5 === 0 && MANY[type] ? MANY[type][Math.min(MANY[type].length, n / 5) - 1] : '';
  const GRAND = ['sea', 'moon', 'cat', 'fes', 'wind', 'spring', 'win', 'tis', 'hole'];
  // 店がはね上がる演出（hopAt:着地した時刻 hopS:強さ）と、はじめての海の大波がくずれるまでの秒（crashT）
  let hopAt = -9, hopS = 0, crashT = 0;
  function shopHop(s) { // 強いときは、お客さんもいっしょにとび上がる
    if (calm) return;
    hopAt = now; hopS = s;
    if (s >= 14 && state === 'play') custHop = 0.5;
  }
  function crashTick(dt) {
    if (crashT <= 0 || (crashT -= dt) > 0) return;
    crashT = 0; shopHop(15); shake = Math.max(shake, 15); punch = Math.max(punch, 0.6); buzz(50);
    Sound.noise(1.1, 2400, 0.34, 'lowpass', 220); Sound.boom(false);
    for (let i = 0; i < 46; i++) parts.push({ x: rnd(0, LW), y: GROUND - rnd(40, 190), vx: rnd(-150, 40), vy: -rnd(40, 300), t: 0, life: rnd(0.5, 1.2), col: pick(['#fff', '#cfeafc', '#7cc3f0']), s: rnd(3, 9), g: 520 });
  }
  // 潮の高さ（0:引いている 1:満ちている）。海の異変が起きている間だけ高い。大波のあと異変にならないとき（練習）は、数秒で引く
  // tideB は店のうしろの海。風呂おけや流氷など、海を流れる絵があるときは引かない。結果画面では、また満ちる
  let tide = 1, tideB = 1, seaAt = -9;
  function tideTick(dt) {
    if (state === 'title') { tide = tideB = 0; return; } // 品物がよく見えるように
    if (!counts.sea) { tide = tideB = 1; return; }
    const to = state === 'over' || effects.indexOf('sea') >= 0 || now - seaAt < 2.4 ? 1 : 0;
    const ease = (v, t) => v + (t - v) * Math.min(1, dt * (t > v ? 4 : 1.5));
    tide = ease(tide, to);
    tideB = ease(tideB, reacts.some(r => r.key.indexOf('sea') >= 0) ? 1 : to);
  }
  // 大きな景品を見せたあとに起こす化学反応 { key, t:景品が届いてからの秒数 }。驚きは1つずつ順番に見せる
  let later = null;
  function laterTick() {
    if (!later || phase !== 'react' || phaseT < later.t) return;
    const key = later.key, pt = react(key);
    later = null; talk = null; floats = [];
    spot = { key, t: -0.1, label: '+' + pt + '点' }; camT = /moon|night/.test(key) ? '' : 'mix'; reactDur = phaseT + 2.7;
  }
  // 化学反応は、町を少し拡大する。[中心の横位置, 倍率]。mix は、左はしの「やおや」の看板が切れない倍率（一等の山は、山のほうを大きくかく）
  const ZOOM = { mix: [0.5, 1.08] };
  let camT = '', zm = 1, zx = CX;
  const ZX = x => zx + (x - zx) * zm, ZY = y => GROUND + (y - GROUND) * zm; // 町の中の座標 → 拡大したあとの座標
  function zoomTick(dt) {
    if (phase === 'fly' && flying) camT = flying.type;
    const z = camOn && !(phase === 'clear' && phaseT > 2.6) ? ZOOM[camT] : null, k = Math.min(1, dt * 7); // お客さんが屋根へとびのる前に、元へもどす
    if (z) zx = zm < 1.01 ? LW * z[0] : zx + (LW * z[0] - zx) * k;
    zm += ((z ? z[1] : 1) - zm) * k;
    if (!z && zm < 1.002) zm = 1;
  }
  function camTick(dt) {
    const on = state === 'play' && !calm && ((phase === 'fly' && !!flying && flying.t > 0.55 &&isBig((counts[flying.type] || 0) + 1) && flying.type !== 'night') || (phase === 'react' && cine && phaseT < reactDur - 0.75) || (phase === 'clear' && phaseT < 3.2));
    if (on && !camOn) Sound.noise(0.32, 420, 0.1, 'bandpass', 1500);
    camOn = on; zoomTick(dt);
    const to = on ? clamp(LH * 0.17, 90, 140) * (phase === 'clear' ? 1.2 : coach() ? 0.65 : 0.85) : 0; // 下がっている間も、玉が見えるように。練習中は、操作する場所が消えたように見えないよう、とくに浅く
    let v = cam + (to - cam) * Math.min(1, dt * 8.5);
    if (!on && v < 0.4) v = 0;
    const full = state === 'over' || (state === 'play' && phase === 'pick') ? 1 : 0, g0 = GROUND;
    deck += (full - deck) * Math.min(1, dt * 7);
    if (Math.abs(full - deck) < 0.004) deck = full;
    setCam(v);
    const d = GROUND - g0;
    if (!d) return;
    for (const p of parts) p.y += d * clamp(p.y / GROUND, 0, 1); // 粒と文字も、町といっしょに動く
    for (const f of floats) f.y += d * clamp(f.y / GROUND, 0, 1);
  }
  // 大きく見せる演出は、町をタップ（PCはスペース）で先へ進められる。練習中と、1.2秒たつまでは進めない
  const canSkip = () => state === 'play' && phase === 'react' && cine && !coach() && phaseT > 1.2 && phaseT < reactDur - 0.5 && crashT <= 0 && !exitT; // 退場が始まったあとは進めない（かえって長くなるため）
  // 一等の山も、2日目からと常連さんは、町の大きさにちぢんだあとなら先へ進める
  const canSkipMt = () => state === 'play' && phase === 'clear' && (day > 1 || !rookie) && phaseT > 2.9 && phaseT < 4;
  function skipShow() {
    if (canSkipMt()) { leapTick(true); phaseT = 4.11; Sound.lid(); return true; } // お客さんは、先に屋根へとびのる
    if (!canSkip()) return false;
    if (later) later.t = 0; // 次に化学反応がひかえているときは、そこまで進む
    else { cine = false; spot = null; reactDur = phaseT + (missT ? EXIT : 0.5); }
    Sound.lid();
    return true;
  }
  // 一等の山が、ぎゅっと町の大きさにちぢむ（絵は town.js）。店がもう一度はねる
  let shrunk = false, signK = 0;
  function shrinkTick(dt) {
    signK += ((state === 'play' && held && !custGone && phase !== 'fever' && phase !== 'after' ? 1 : 0) - signK) * Math.min(1, dt * 12); // 頭に玉をのせた人がいる間、「やおや」の看板が上へのびる
    if (phase !== 'clear') { shrunk = false; return; }
    if (shrunk || calm || phaseT < 2.3) return;
    shrunk = true; shopHop(14); Sound.tone(190, 0.5, 0.2, 'triangle', 620); Sound.tone(880, 0.16, 0.12, 'sine', 1320, 0.5);
  }
  // みんなの目線：お客さん・屋根の人・店長・めがね屋の大めがねが、ほしい玉（飛んでいる間は、その玉）を目で追う。画面の座標
  let gaze = null;
  function gazeTick() {
    gaze = null;
    if (state !== 'play') return;
    if (flying) { const p = flyPos(); gaze = { x: p.x, y: p.y }; return; }
    if (phase !== 'wish') return;
    const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
    let bd = 1e9;
    for (const b of balls) if (wants(b.type)) { const d = Math.hypot(b.x - hx, b.y - hy); if (d < bd) { bd = d; gaze = { x: SX(b.x), y: SY(b.y) }; } }
  }
  function lookFrom(x, y) { // (x, y) から見た、玉の向き
    if (!gaze) return null;
    const dx = gaze.x - x, dy = gaze.y - y, d = Math.hypot(dx, dy) || 1;
    return [dx / d, dy / d];
  }
  // 手ざわり（見た目と音だけ）：速く回しつづけると、玉の目がぐるぐるになる（whirl）。玉が出ると、ガラポンが反対がわへ、どんと下がる（recoil）。
  // ほしい玉が穴のそばに来ると、小さな太鼓がだんだん速くなる（roll）
  let spinE = 0, whirl = false, recoil = 0, recoilA = 0, rollT = 0, rollN = 0, rollGap = 0;
  function kick(v) { if (!calm) { recoil = v; recoilA = drum.ang; } }
  function feelTick(dt) {
    recoil *= Math.exp(-13 * dt);
    spinE = clamp(spinE + (state === 'play' && Math.abs(drum.w) > 5.5 ? dt : -dt * 0.8), 0, 2.2);
    if (!whirl && spinE > 1.1) { whirl = true; Sound.tone(980, 0.35, 0.05, 'sine', 380); }
    else if (whirl && spinE < 0.3) whirl = false;
    const near = state === 'play' && phase === 'wish' && wish !== 'gold' && !lid && hope > 0 && Math.abs(adiff(drum.ang, grav.ang)) < 0.5;
    if (!near) { rollGap += dt; if (rollGap > 0.6) rollT = rollN = 0; return; } // 山のときは、dramaTick の太鼓が鳴る
    rollGap = 0; rollT += dt;
    if (rollT > 1.7 || (rollN -= dt) > 0) return; // 長く待っても、うるさくならないように止める
    rollN = Math.max(0.05, 0.13 - rollT * 0.06); Sound.roll(Math.min(1, rollT));
  }
  // ちがう玉だったお客さんは、届いた景品に巻きこまれて退場する（見た目だけ）。missT:巻きこまれる景品 exitT:始まってからの秒数
  const EXIT = 0.85;
  const EXITS = { // [さけび, 動き p:0〜1 → [横, たて, 回転, 横のばし]]
    sea: ['流されるー！', p => [380 * p * p, -12 - Math.sin(p * 14) * 7, 1.25 * Math.min(1, p * 4), 1]],
    moon: ['浮いたー！', p => [30 * Math.sin(p * 5), -520 * p * p, Math.sin(p * 6) * 0.35, 1]],
    fes: ['足が、勝手にー！', p => [370 * p, -Math.abs(Math.sin(p * PI * 4)) * 34, Math.sin(p * PI * 4) * 0.3, 1]],
    cat: ['ねこに、はじかれたー！', p => [330 * p, -Math.sin(p * PI * 0.7) * 230, p * TAU * 1.5, 1]],
    tis: ['紙になったー！', p => [70 * Math.sin(p * 6), -480 * p * p, Math.sin(p * 9) * 0.3, Math.cos(p * PI * 3)]],
    wind: ['飛ばされるー！', p => [400 * p * p, -150 * p, p * TAU * 2, 1]],
    night: ['ねむい…', p => [380 * p * p, 30 * Math.min(1, p * 4), 1.45 * Math.min(1, p * 4), 1]],
    spring: ['花に、さらわれるー！', p => [150 * p + 24 * Math.sin(p * 9), -460 * p * p, Math.sin(p * 7) * 0.4, 1]],
    win: ['すべるー！', p => [390 * p, 26 * Math.min(1, p * 5), -1.3 * Math.min(1, p * 5), 1]],
    hole: ['落ちたー！', p => [0, p < 0.35 ? -26 * Math.sin(p / 0.35 * PI) : 150 * Math.pow((p - 0.35) / 0.65, 2) * 1.4, 0, 1]]
  };
  let missT = '', exitT = 0, awayN = 0;
  function exitTick(dt) {
    if (!exitT) {
      awayN++; talk = null; Sound.arrive(missT); Sound.leap();
      float(EXITS[missT][0], 142, GROUND - 112, '#fff', 20, 0.85);
      chron(1.6, 'お客さん、' + PRIZES[missT].name + 'に巻きこまれる');
    }
    exitT += dt;
    if (exitT >= EXIT) custGone = true;
  }
  function exitPose() { // お客さんと、頭の上の玉の両方にかかる変形
    const m = EXITS[missT][1](clamp(exitT / EXIT, 0, 1));
    if (missT === 'hole') { // 足もとの穴。地面より下は見えない
      c.fillStyle = '#1e1b24'; c.beginPath(); c.ellipse(custX, GROUND - 4, 36 * Math.min(1, exitT * 8), 7, 0, 0, TAU); c.fill();
      c.beginPath(); c.rect(-20, -200, LW + 40, GROUND + 196); c.clip();
    }
    c.translate(custX + m[0], GROUND - 46 + m[1]); c.rotate(m[2]); c.scale(m[3], 1); c.translate(-custX, 46 - GROUND);
  }
  // くせのある注文（2個・以外・どっちか・急ぎ・順番）をはじめて受けたときは、読みおわるまで時計を止める。learnT:残りの秒
  let learnT = 0;
  const modeSeen = {}, learning = () => learnT > 0 && phase === 'wish';
  let brisk = false; // もう見た景品のときは、次の準備ができしだい、次のお客さんが来る
  function alignTick() {
    const ad = Math.abs(adiff(drum.ang, grav.ang)), on = state === 'play' && phase === 'wish' && !lid;
    if (!on || ad > 0.4) alOn = false;
    else if (!alOn && ad < 0.2) {
      alOn = true;
      if (now - alAt > 0.5) { alAt = now; Sound.tone(1560, 0.045, 0.1, 'triangle', 1180); Sound.tone(520, 0.05, 0.1, 'square', 0, 0.02); buzz(8); }
    }
  }
  // のれんの色は日がわり（地の色・しまの色）
  const CURT = [['#a3242a', '#b53339'], ['#27527f', '#316190'], ['#2b6444', '#367551'], ['#74407f', '#844e90'], ['#a8521f', '#b9622c'], ['#3d4a58', '#4a5969'], ['#4c3f92', '#5a4da3']];

  let tapI = -1, tapAt = -9; // つつかれた店の番号と時刻（絵は town.js）
  function tapTown(x, y) { // 町をつつくと、だれかが返事をする
    if (phase === 'fever' || phase === 'after' || phase === 'pick' || phase === 'clear') return;
    if (y >= GROUND - 125 && !(!custGone && custX < 120 && Math.abs(x - custX) < 36)) { tapI = clamp(Math.floor(x / LW * 5), 0, 4); tapAt = now; }
    if (!custGone && custX < 120 && Math.abs(x - custX) < 36 && y > GROUND - 105) {
      if (custHop > 0) return;
      custHop = 0.5; Sound.talk(kind % 5);
      bubHold = Math.max(bubHold, 2.8);
      if (phase === 'wish' && !coach()) wishLine = freshLine(KIND_LINES[kind]); // 返事は、注文の吹き出しの中で
    } else if (coach() || news) { // 練習中とお知らせの間は、しゃべらずにとびはねるだけ
      hopT = 0.6; Sound.poke();
    } else if (y < GROUND - 125) {
      if (Math.abs(x - LW * 0.33) > 50) return;
      float(pick(MTS[mtNo()].say), LW * 0.33 + 62, Math.max(100, y), '#ffe98f', 18); Sound.poke(); // アドバルーン
    } else {
      const i = clamp(Math.floor(x / LW * 5), 0, 4), ks = Object.keys(counts).filter(k => SHOP_TALK[k]);
      floats = [];
      talk = { i, s: ks.length && Math.random() < 0.7 ? SHOP_TALK[pick(ks)][i] : pick(SHOP_HELLO[i]), t: 0 };
      Sound.talk(i); hopT = 0.6;
    }
  }

  // 町の年表：遊んでいる間のできごとを書きとめておき、結果画面で大きいものから6つ見せる（p が大きいほど大事件）
  let log = [], chronR = [], chronN = 0, guideAt = -9;
  function chron(p, s) { if (s && log.length < 80 && !log.some(q => q.s === s)) log.push({ p, s, d: Math.max(1, day), i: log.length }); }
  function makeChron() {
    chronR = log.slice().sort((a, b) => b.p - a.p || a.i - b.i).slice(0, 6).sort((a, b) => a.i - b.i);
    chronR.push({ p: 9, d: day, s: won ? '一等を出して、店をしめる' : served >= quota ? '閉店。一等は、目の前だった' : '閉店。一等まで、あと' + (quota - served) + '人だった' });
  }

  const lvOf = k => perk[k] || 0;
  const feverNeed = () => lvOf('fly') ? 3 : 4;
  const openAng = () => lvOf('oil') ? 1.25 : 1.75; // ▼からこれだけ離すとフタが開く

  const wants = t => t === 'fuku' ? false : wish === 'gold' ?t === 'gold' : order.mode === 'not' ? t !== wish && t !== 'gold' : t === wish || (order.mode === 'or' && t === wish2);
  const LVS = [[60, '国'], [36, '県'], [18, '市'], [6, '町'], [0, '村']];
  const levelOf = n => LVS.length - 1 - LVS.findIndex(l => n >= l[0]);
  function townName(cn = counts, n = total) { // 多く届いた景品が、そのまま町の名前になる
    const ks = Object.keys(cn).sort((a, b) => cn[b] - cn[a]).slice(0, 3);
    return (ks.length ? ks.map(k => PRIZES[k].k).join('') : 'なにもない') + LVS[LVS.length - 1 - levelOf(n)][1];
  }
  const bossOn = () => state === 'play' && wish === 'gold' && (phase === 'wish' || phase === 'fly'); // 一等の山との勝負中
  const firstMt = () => rookie && state === 'play' && phase === 'wish' && wish === 'gold' && !counts.gold; // はじめての人の、1つ目の山。つつく → 穴を運ぶ、の順に案内する
  const dizzy = () => balls.some(b => b.type === 'gold' && b.stun > 0); // 山が気絶している

  // ---------- 町ができるまでの再生（結果画面で町をタップ） ----------
  let replay = null;
  function startReplay() {
    const n = town.length;
    replay = null; photo = true; photoAt = now;
    if (n < 2) { flash = 1; Sound.shutter(); return; }
    const dur = clamp(n * 0.22, 1.6, 6.5), st = dur / n, t0 = now + 0.5;
    const at = b => t0 + town.filter(o => o.born <= b).length * st; // もとの時刻を、早送りの時刻に直す
    replay = {
      t0, n, end: t0 + dur + 1.5, shown: 0, last: '', cnt: {}, lv: 0, lvAt: -9,
      town: town.map((o, i) => ({ type: o.type, v: o.v, born: t0 + i * st, landed: false })),
      res: residents.map(r => Object.assign({}, r, { born: at(r.born) })),
      reacts: reacts.map(r => ({ key: r.key, born: at(r.born) + 0.1 }))
    };
    Sound.lid();
  }
  const replayNo = () => Math.round(replay.shown * total / replay.n);
  function endReplay() { replay = null; photoAt = now; flash = 1; Sound.shutter(); if (levelOf(total) > 0) for (let i = 0; i < 40; i++) confetti(); }
  function replayTick() {
    const r = replay;
    while (r.shown < r.n && now >= r.town[r.shown].born) {
      const o = r.town[r.shown++];
      r.cnt[o.type] = (r.cnt[o.type] || 0) + 1; r.last = o.type;
      if (o.type !== 'gold') Sound.plop(r.shown);
    }
    for (const o of r.town) if (o.type === 'gold' && !o.landed && now - o.born > 1.1) { o.landed = true; shake = 14; shopHop(26); Sound.boom(true); }
    const lv = levelOf(replayNo());
    if (lv > r.lv) { r.lv = lv; r.lvAt = now; Sound.grow(); }
    if (now >= r.end) endReplay();
  }
  const mtNo = () => (Math.max(1, day) - 1) % MTS.length;
  const has = k => phase !== 'fever' && effects.indexOf(k) >= 0;
  const typesFor = () => stock;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[k]; a[k] = t; } return a; };
  function stockFor(d) { // その日に入荷する景品
    const base = ['sea', 'moon', 'fes', 'cat'];
    if (d <= 1) return base.concat('tis');
    if (d === 2) return base.concat('tis', 'wind', 'night', rookie ? [] : 'hole'); // はじめての人の「穴」は3日目から
    if (d === 3) return ['tis', 'spring', 'win', 'hole'].concat(shuffle(base.concat('wind', 'night')).slice(0, 4));
    return ['tis'].concat(shuffle(base.concat('wind', 'night', 'spring', 'win', 'hole')).slice(0, 7));
  }

  // ---------- 町内会のお願い（2日目から） ----------
  function newTask() {
    task = null;
    if (day < (rookie ? 3 : 2)) return; // はじめての人は3日目から。2日目は、新しい形と景品だけに集中
    const t = pick(stock.filter(q => q !== 'tis')), n = day > 2 ? 3 : 2;
    task = pick([ // h:画面の上の札に出す短い名前（長いと字が縮んで読めない）。s は「準備中」の画面用
      { kind: 'get', type: t, need: 2, h: PRIZES[t].name, s: PRIZES[t].name + 'を2つ' },
      { kind: 'react', need: n - 1, h: '化学反応', s: '化学反応を' + (n - 1) + '回' },
      { kind: 'combo', need: 3, h: '3連続的中', s: '3連続的中' },
      { kind: 'quick', need: n - 1, h: '早業', s: '早業（すぐ当てる）を' + (n - 1) + '回' }
    ]);
    task.n = 0; task.done = false;
  }
  function taskHit(kind, val) { // get は景品の名前、combo は今の連続数を渡す
    if (!task || task.done || task.kind !== kind || (kind === 'get' && task.type !== val)) return;
    task.n = kind === 'combo' ? Math.max(task.n, val) : task.n + 1;
    if (task.n < task.need) return;
    task.done = true; tasksDone++; score += 300; addTime(taskTime());
    say('お願い達成！ +300点'); Sound.task();
    for (let i = 0; i < 16; i++) confetti();
  }
  const ballGoal = () => NS === 3 ? 9 : Math.min(12, 8 + day); // 三角は狭いので少なめ
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // ---------- 玉の出し入れ ----------
  function addBall(type) {
    const b = { x: rnd(-55, 55), y: rnd(-45, 45), vx: rnd(-60, 60), vy: 0, r: BR, s: 0, rot: rnd(0, TAU), type, pop: 0, stun: 0, jump: 1, hard: MTS[mtNo()].hard, boom: 2.2, grip: 0, loose: false, onHole: false, slip: false, sq: 0, sa: 0, bk: rnd(0, 9) };
    balls.push(b);
    return b;
  }
  function fillBalls() {
    balls = [];
    const ty = typesFor(day);
    for (let i = 0; i < ballGoal(); i++) addBall(ty[i % ty.length]);
  }
  function refill() { while (balls.length < ballGoal()) addBall(pick(typesFor(day))); }
  function ensureType(want, n) { // ほしい玉が少なすぎるときは、余っている玉が着がえる
    for (let guard = 0; guard < 12; guard++) {
      if (balls.filter(b => b.type === want).length >= n) return;
      const cnt = {};
      let top = null;
      balls.forEach(b => { if (b.type !== wish && b.type !== wish2 && b.type !== 'gold' && b.type !== 'fuku') { cnt[b.type] = (cnt[b.type] || 0) + 1; if (!top || cnt[b.type] > cnt[top]) top = b.type; } });
      if (!top) return;
      const b = balls.find(q => q.type === top);
      b.type = want; b.pop = 0;
    }
  }

  // ---------- 進行 ----------
  function startGame() {
    state = 'play'; score = 0; day = 0; combo = 0; maxCombo = 0; hits = 0; newBest = false;
    town = []; effects = []; time = START_TIME; lastSec = 99; parts = []; floats = []; banner = null; flying = null; paw = null;
    usedSpin = tapN = 0; aimS = 1; lastWish = ''; lastMode = ''; spinE = recoil = rollT = rollN = bandK = 0; whirl = false;
    gh = GH; gauge = 0; feverN = 0; flies = []; reacts = []; newSeen = []; again = false;
    counts = {}; total = 0; townLv = 0; news = null; newsQ = []; tmPop = null; lvAt = -9; flash = 0;
    task = null; tasksDone = 0; talk = null; quicks = 0; chatT = 4; guide = 0; log = []; chronR = []; photo = false; replay = null;
    fwN = 0; dangerT = 0; crashT = 0; hopS = 0; spot = later = null; cine = false; camT = ''; upOk = false;
    perk = {}; choices = []; residents = []; hopT = 0; newMedals = []; misses = 0; awayN = 0;
    drum.ang = -PI / 2 + 0.45; drum.w = 0; // 最初は穴が右上。フタがすぐ開き、タイトルの矢印と同じ右回りで ▼ へ行ける
    rookie = best < 800; hope = 0; verdict = null; hitstop = 0; overPop = 0; stamped = false; starTold = false;
    lateT = 0; dispScore = 0; bestTold = false; custHop = 0; rankTold = 0; saleTold = false;
    if (!rookie) time += 10;
    nextDay();
    if (!rookie) say('常連さん！ 練習なしで +10秒', 1);
  }
  function nextDay() {
    day++; served = 0; dayGot = {}; dayPop = 0; quota = Math.min(8, 4 + day);
    effects = []; bunLeft = lvOf('bun');
    setShape(SHAPES[(day - 1) % SHAPES.length]); stock = stockFor(day); newTask();
    fillBalls();
    dropT = day > 1 ? DROP : 0;
    if (day > 1) Sound.morning();
    setBanner(day + '日目', ['お客さんのほしい玉を出せ！', rookie ? '竹の六角ガラポン。台風と夜も入荷' : '竹の六角ガラポン。台風と夜と穴も入荷', '金の四角ガラポン。春と冬も入荷', '鉄の三角ガラポン。だれが作った', '藍色の五角ガラポン。もう戻れない', '桃色の八角。町は、もとにもどらない', '六角。店長が、山の数え方に悩む', '四角。となり町から、苦情がきた', '三角。作った人が、あやまりに来た', '五角。地図の会社が、あきらめた'][day - 1] || '町、もう置くところがない', day === 1 ? 1.3 : 1.9);
    banner.hold = true;
    nextCustomer();
  }
  // ---------- 差し入れ ----------
  function openPick() {
    choices = shuffle(Object.keys(PERKS).filter(k => lvOf(k) < PERKS[k].max)).slice(0, 3);
    if (!choices.length) { nextDay(); return; }
    phase = 'pick'; phaseT = 0; pickSel = -1; Sound.task();
    banner = talk = null; floats = []; // 山の場面をタップで進めたとき、「一等、裏山！」の帯が差し入れの札に重ならないように
  }
  const cardAt = i => ({ x: 24, y: GROUND + 60 + i * 100, w: LW - 48, h: 88 });
  function takePerk(i) {
    const k = choices[i];
    if (!k || phase !== 'pick' || phaseT < 0.7) return; // 札が3枚とも出そろってから
    perk[k] = lvOf(k) + 1; choices = [];
    Sound.quick(); Sound.bell(3);
    for (let n = 0; n < 20; n++) confetti();
    nextDay();
  }

  // ---------- 福袋 ----------
  function fukuOpen(b) { // 福の玉：ランダムな景品が3つ、まとめて町へ
    balls.splice(balls.indexOf(b), 1);
    const pool = stock.filter(t => t !== 'tis');
    for (let i = 0; i < 3; i++) flies.push({ type: pick(pool), x0: SX(b.x), y0: SY(b.y), x1: LW * (0.22 + i * 0.28), y1: GROUND - rnd(90, 130), t: -i * 0.3 });
    score += 150; addTime(extraTime()); lateT = 0;
    float('福袋！ 中身は3つ +150', CX, GROUND - 112, '#ffe14a', 23);
    Sound.pop(); Sound.fever(); burst(SX(b.x), SY(b.y), '#ffb02e', 24); flash = 0.4;
    for (let i = 0; i < 26; i++) confetti();
    if (phase === 'wish') { lid = true; phaseT = bubWait = 0; } // bubWait も戻さないと、注文の吹き出しがしばらく消えてしまう
  }

  // 町のうわさ：お客さんが、いままでに届いた景品や、町の大きさのことを話す（注文の下の小さい文字。ルールには関係ない）
  const TOWN_LINES = {
    sea: ['さっき、玄関をタイが通った', '長ぐつでは、足りなかった', '回覧板が、沖へ流れた', '泳いで来ました'],
    moon: ['夜がまぶしくて眠れない', '月が近くて、洗濯物が白い', 'となりの月、うるさくない？', '体重計が、ほめてくれた'],
    fes: ['もう三日、踊っています', '太鼓で、豆腐がゆれる', '家に帰ったら、やぐらだった', 'はっぴしか、着るものがない'],
    cat: ['屋根で、だれか寝てる', '道をふさがれて、遅れました', '車が、毛だらけです', '肉球のあとに、落ちた'],
    tis: ['町じゅう、鼻をかみ放題', '雪かと思ったら、紙だった', 'ポケットが、紙でいっぱい', 'もう一生、買わなくていい'],
    wind: ['かさが、となりの県へ行った', '看板に、追いこされた', '前がみは、あきらめました', '来る気はなかった。風で来た'],
    night: ['朝ごはんが、三回とも夜食', 'まだ夜ですか。もう夜ですか', '目ざましが、自信をなくした', '足もとに、お気をつけて'],
    spring: ['ポストまで、恋をしている', 'くしゃみが、止まりません', '花見の席を、動けない', '電柱に、花がさいた'],
    win: ['玄関で、三回すべりました', '雪だるまに、先を越された', 'まつげが、こおっています', 'こたつごと、来ました'],
    hole: ['近道したら、落ちました', '家の前が、深くなった', '小銭が、ぜんぶ下にある', '下の人に、よろしく']
  };
  const LV_LINES = [[], ['町になって、回覧板がふえた', '旗の下で、待ち合わせ中'], ['市になって、道に迷った', 'ビルのかげで、洗濯がかわかない'], ['県になった。県庁は、やおやです', 'タワーから、ここが見えた'], ['国になった。切手を作ろう', '城の人も、ならんでいます']];
  let lastRumor = '', dayGot = {}, dayPop = 0;
  function rumor() {
    const ks = Object.keys(counts).filter(k => TOWN_LINES[k]), a = LV_LINES[townLv] || [];
    if (!ks.length || Math.random() > 0.45) return '';
    const s = a.length && Math.random() < 0.25 ? pick(a) : pick(TOWN_LINES[pick(ks)]);
    if (s === lastRumor) return '';
    return (lastRumor = s);
  }

  function nextCustomer() {
    missT = ''; exitT = learnT = 0;
    phase = 'wish'; phaseT = 0; mood = 'wait'; safes = 0; bubK = bubWait = 0; bubHold = coach() ? 2.6 : 2.4; custX = -50; custGone = false; lid = true; held = ''; shopVoice = false; talk = null;
    let k; do { k = Math.floor(rnd(0, 12)); } while (k === kind);
    kind = k;
    refill();
    order = { mode: 'one', left: 1, wait: 0, max: 1 }; wish2 = ''; again = false;
    if (served >= quota) {
      wish = 'gold';
      if (!balls.some(b => b.type === 'gold')) addBall('gold');
      setBanner('一等「' + MTS[mtNo()].n + '」', MTS[mtNo()].s, 1.9);
      banner.hold = true; Sound.bell(3);
    } else {
      let mode = 'one';
      if (day === 1 && rookie) mode = served === 3 ? 'or' : served === 4 ? 'not' : 'one';
      else if (day === 1) mode = served > 0 && Math.random() < 0.55 ? pick(['or', 'not', 'two'].filter(m => m !== lastMode)) : 'one';
      // おぼえることが重なりすぎないように、異変が2つのときは、くせのある注文をへらす。3つのときは、ふつうの注文と「急ぎ」だけ
      else if (served > 0 && Math.random() < (effects.length > 1 || (rookie && day === 2) ? 0.45 : 0.62)) mode = pick((effects.length > 2 ? ['rush'] : ['or', 'not', 'two', 'rush', 'seq']).filter(m => m !== lastMode && !(rookie && ((m === 'seq' && day < 3) || (m === 'rush' && day < 4))))) || 'one';
      lastMode = mode;
      const pool = typesFor(day).filter(t => t !== lastWish && !(t === 'tis' && (!effects.length || (mode !== 'one' && mode !== 'rush'))));
      // はじめての1人目は、町の変化がいちばん分かりやすい「海」。2人目のあとに異変が始まるので、穴が上になる「海」は2人目に出さない
      // 本番の1人目は、練習で届いた景品と相性のいいもの。最初の化学反応を、かならず早めに見せる（はじめての1回は「ねこ、月へ」）
      const spark = day === 1 && rookie && served === 2 ? (plays ? pool.filter(freshReact) : ['cat']) : [];
      wish = spark.length ? pick(spark) : !coach() ? pick(pool) : plays ? pick(pool.filter(t => t !== 'tis' && !(served && t === 'sea'))) : served === 0 ? 'sea' : 'moon';
      order.mode = mode;
      if (mode !== 'one' && !modeSeen[mode]) { modeSeen[mode] = true; learnT = 3; bubHold = 3.4; }
      if (mode === 'two' || mode === 'seq') order.left = 2;
      if (mode === 'rush') order.wait = order.max = Math.max(11, 17 - day);
      if (mode === 'or' || mode === 'seq') { wish2 = pick(pool.filter(t => t !== wish)); ensureType(wish2, 2); }
      ensureType(wish, mode === 'not' ? 5 : mode === 'two' ? 4 : day === 1 && mode === 'one' ? 3 : 2);
      if (mode === 'one' && (day > (rookie ? 3 : 1) || lvOf('fuku')) && !balls.some(b => b.type === 'fuku') && Math.random() < 0.26 + 0.3 * lvOf('fuku')) { // くせのある注文のときは、新しくまぜない
        addBall('fuku'); say('福袋の玉が、まざりました');
      }
      if (served === quota - 1) say('この人のつぎは、一等「' + MTS[mtNo()].n + '」！', 0.5); // もうすぐ山だと分かるように
      if (day === 1 && rookie && served === 2) { setBanner('ここから本番！', 'ちがう玉も、落ちるようになります', 1.5); banner.hold = true; } // 空の札ではなく「1日目」と同じ帯で。帯 → 注文 → 案内の順に、1つずつ読める（時計は止まっている）
      else if (!starTold && !quiet() && seen.length < 5 && balls.some(b => freshReact(b.type))) { starTold = true; say('★の玉が町に届くと、化学反応！', 0.5); }
    }
    if (newsQ.length) hushK = 1; // これからお知らせの札が出るときは、連続の文字を最初から出さない
    lastWish = wish;
    const one = order.mode === 'one', own = one ? KIND_WISH[kind][wish] : ''; // own:この人が、これをほしがるときだけのひとこと（town.js）。練習中は、かならずこれ
    wishLine = own && (coach() || Math.random() < 0.6) ? own : (one && wish !== 'gold' && !coach() && rumor()) ||
      freshLine(!one ? MODES[order.mode].lines : wish !== 'gold' && hits > 1 && Math.random() < 0.4 ? KIND_LINES[kind] : WISHES[wish]);
  }
  // 最近言ったひとことを、くり返さない（2人つづけて同じお礼を言うと、冗談が弱くなる）
  const said = [];
  function freshLine(a) {
    const b = a.filter(s => said.indexOf(s) < 0), d = b.length ? b : a.filter(s => s !== said[said.length - 1]), s = pick(d.length ? d : a);
    said.push(s);
    if (said.length > 12) said.shift();
    return s;
  }

  // 町に景品をふやす。mini は大放出のときの軽い着地
  function pushTown(type, mini) {
    town.push({ type, born: now, mini, v: type === 'gold' ? mtNo() : 0 });
    if (town.length > 90) { const i = town.findIndex(t => t.type !== 'gold'); town.splice(Math.max(0, i), 1); }
    counts[type] = (counts[type] || 0) + 1; total++;
    dayGot[type] = (dayGot[type] || 0) + 1; // 1日の終わりに、その日の分をならべて見せる
    const lv = levelOf(total);
    if (counts[type] === 1) chron(1, CHRON[type]);
    if (lv > townLv) { chron(4, '「' + townName() + '」に育つ'); townLv = lv; lvAt = now; fwN = lv * 3 + 1; fwT = 0.9; say(['', '家と旗が立って', 'ビルが生えて', 'タワーが建って', '城まで建って'][lv] + '「' + townName() + '」に！'); Sound.grow(); }
    taskHit('get', type);
  }

  // ---------- 大放出タイム ----------
  function startFever() {
    phase = 'fever'; phaseT = 0; feverT = FEVER_TIME; feverN = 0; gauge = 0; gh = FGH; lid = false; paw = null; flash = 0.7;
    setBanner('大放出！', 'なんでもいいから、ぜんぶ出せ！', 1.3);
    Sound.fever();
  }
  function feverOut(b) {
    if (b.type === 'fuku') { fukuOpen(b); return; }
    balls.splice(balls.indexOf(b), 1);
    flies.push({ type: b.type, x0: SX(b.x), y0: SY(b.y), x1: rnd(40, LW - 40), y1: GROUND - rnd(90, 130), t: 0 });
    feverN++; score += 30; kick(8);
    Sound.plop(feverN); burst(SX(b.x), SY(b.y), PRIZES[b.type].col, 6);
    if (feverN % 10 === 0) { // 10個ごとに盛り上がる
      const pt = feverN * 10;
      score += pt; shake = Math.max(shake, 10); Sound.quick();
      float(feverN + '個！ +' + pt, CX, GROUND - 96, '#8fe8ff', 26);
      for (let i = 0; i < 24; i++) confetti();
    }
  }
  function endFever() {
    phase = 'after'; phaseT = 0; lid = true; gh = GH;
    if (feverN > 7) chron(2.5 + feverN / 100, '大放出で' + feverN + '個とどく。店長が泣く');
    setBanner(feverN + '個 大放出！', feverN >= 35 ? '店長が、奥で泣いています' : feverN >= 20 ? '商店街が、少しかたむきました' : feverN >= 8 ? '町が、にぎやかになりました' : '店長が、ほっとしています', 1.5);
    Sound.bell(8);
    for (let i = 0; i < 40; i++) confetti();
  }

  // ---------- 化学反応 ----------
  const freshReact = t => effects.some(e => { const q = reactKey(e, t); return REACTS[q] && !reacts.some(o => o.key === q); });
  function react(key) {
    const first = !reacts.some(r => r.key === key), pt = first ? 200 : 50;
    if (first) { reacts.push({ key, born: now + 0.35 }); addTime(extraTime()); chron(2, '化学反応「' + REACTS[key].n + '」が起きる'); }
    if (seen.indexOf(key) < 0) { seen.push(key); newSeen.push(key); try { localStorage.setItem(SEEN_KEY, seen.join(',')); } catch (e) {} }
    score += pt; flash = 0.55; reactDur = 2.1;
    setBanner('化学反応「' + REACTS[key].n + '」', REACTS[key].s, 2.1);
    Sound.react(); taskHit('react');
    for (const b of balls) { b.vx += rnd(-240, 240); b.vy += rnd(-320, 60); }
    return pt;
  }
  function setBanner(big, sub, dur) { banner = { big, sub, t: 0, dur }; }

  function ballOut(b) {
    if (b.type === 'fuku') { fukuOpen(b); return; }
    balls.splice(balls.indexOf(b), 1);
    const ok = wants(b.type);
    verdict = { ok, gold: ok && b.type === 'gold', n: combo + 1, t: 0 }; // 町に届く前に、当たりかどうかを見せる。n:これで何連続か
    aimS = 1; // 次に緑の線まで回す向きは、タイトルや最初と同じ右回りから案内する（drawAim）
    hitstop = ok ? (b.type === 'gold' ? 0.3 : 0.2) : 0.14; buzz(ok ? 20 : 60); // 「当たり！」はガラポンが動き出す前に消すので、そのぶん少し長く止めて読ませる
    if (!ok) shake = Math.max(shake, 7); // はずれは、がくっとゆれる
    phase = 'fly'; phaseT = 0; lid = true;
    flying = { type: b.type, x0: SX(b.x), y0: SY(b.y), t: 0 };
    kick(ok ? (b.type === 'gold' ? 20 : 12) : 7);
    Sound.pop(); Sound.hit(ok, combo + 1);
    burst(SX(b.x), SY(b.y), PRIZES[b.type].col, 10);
  }

  function deliver(type) {
    const ok = wants(type), gold = type === 'gold';
    flying = null; phaseT = 0; reactDur = 1.6; again = false; shopVoice = false; walkout = false;
    let gain = 0; // この1個でふえた点。ボーナスもまとめて、浮き文字は1つだけ出す
    const notes = [], showGain = life => {
      if (!gain) return;
      const s = '+' + gain + (notes.length ? ' ' + notes.join('・') : ''), sz = notes.length ? 20 : 26, hw = Math.min(LW / 2, Art.textW(c, s, sz) / 2 + 10); // hw:文の半分の幅。ボーナスが重なって長いときは、字を小さくせずに、まんなかへ寄せる
      float(s, sh ? (type === 'sea' ? Math.max(78, hw) : Math.min(LW - 70, LW - hw)) : Math.min(CX + 58, LW - hw), sh ? (type === 'sea' ? 150 : 108) : Math.max(140, GROUND - 214), '#ffe14a', sz, life);
    };
    const drill = coach(), step1 = drill && served === 0; // 練習の1人目のあとは、まだ異変を起こさない（2人目も、同じ動かし方でできる。化学反応も起きない）
    pushTown(type, false);
    if (type === 'sea') seaAt = now;
    if (news && news.t > 1) news.t = Math.max(news.t, 2.35); // 読みおわったお知らせは、点の文字と重ならないように早めにしまう
    cine =!gold && type !== 'night' && isBig(counts[type]); // 夜は空が暗くなるだけなので、ガラポンを下げない
    const sh = cine && !calm && GRAND.indexOf(type) >= 0;
    if (sh || (gold && !calm) || (type === 'night' && counts.night === 1)) town[town.length - 1].show = true;
    if (sh && type === 'sea') { crashT = 1.35; Sound.noise(1.2, 180, 0.3, 'lowpass', 1500); } // 大波が立ち上がる
    if (ok && has('sea')) upOk = true; // 上向きの穴から、ちゃんと出せた
    if (ok) {
      combo++; hits++; comboAt = now; maxCombo = Math.max(maxCombo, combo);
      if (!gold) gauge = Math.min(feverNeed(), gauge + 1);
      if ((order.mode === 'two' || order.mode === 'seq') && --order.left > 0) again = true;
      held = type;
      if (lateT > 0) { // 閉店と同時にすべりこんだ
        score += 200; gain += 200; notes.push('すべりこみ！'); Sound.fever(); chron(4.5, '閉店の瞬間に、すべりこむ');
        for (let i = 0; i < 40; i++) confetti();
      }
      const sale = time < 10; // 閉店まぎわは点が2倍
      if (sale) notes.push('閉店セール');
      const pt = Math.round((gold ? 500 * day : 100 * Math.min(5, combo) * (order.mode === 'rush' ? 2 : order.mode === 'seq' && !again ? 3 : 1)) * (sale ? 2 : 1) * (1 + 0.3 * lvOf('tag'))), tm = (gold ? goldTime() : hitTime()) + lvOf('bell');
      if (!again) { // 満足したお客さんは、屋根の上に居つく（いっぱいなら、いちばん古い人と入れかわる）
        const old = residents.length >= ROOF_X.length ? residents.shift() : null;
        residents.push({ kind, type, i: old ? old.i : residents.length, born: Infinity, x0: 54 }); // とびのる瞬間に、born が決まる（leapTick）
      }
      if (gold || combo > 2) Sound.cheer(Math.min(1, 0.4 + residents.length * 0.1));
      score += pt; gain += pt; addTime(tm); if (drill) tmPop = null; // 練習中は時計が止まっているので、ふえた秒数は出さない
      mood = 'happy'; wishLine = again ? (order.mode === 'seq' ? 'よし！ つぎは' + PRIZES[wish2].name + '！' : 'やった！ あと1個！') : freshLine(counts[type] === 1 && THANKS_BY[type] ? THANKS_BY[type] : Math.random() < 0.4 ? KIND_THANKS[kind] : Math.random() < 0.75 ? THANKS_BY[type] : THANKS); // はじめて届いた景品では、かならずその景品だけのお礼
      Sound.good(combo);
      if (!gold) {
        Sound.bell(4);
        for (let i = 0; i < 26; i++) confetti();
        if (openT < 3.5 && !coach()) { // フタが開いてすぐ出せた
          quicks++; score += 50 * day; gain += 50 * day; notes.push('早業！'); Sound.quick(); taskHit('quick');
        }
        taskHit('combo', combo);
      }
    } else if (bunLeft > 0) { // おわびのまんじゅう
      bunLeft--; score += 10; mood = 'happy'; wishLine = 'まんじゅうに免じて、ゆるします';
      Sound.task();
    } else {
      misses++; if (misses === 5) chron(3, '5回目のまちがい。町がなれる');
      lostRun = combo > 1; combo = 0; if (gauge < feverNeed()) gauge = Math.max(0, gauge - 1); /* 「大放出、確定！」と出たあとは、へらさない */ score += 10; addTime(-missTime());
      mood = 'sad'; wishLine = wish === 'gold' ? '山じゃない。まだ待ちます' : order.mode === 'not' ? 'それだけは、いやって言った…' : freshLine(WRONG_BY[type] && Math.random() < 0.7 ? WRONG_BY[type] : WRONGS);
      Sound.bad();
    }
    lateT = 0;
    if (gold) {
      phase = 'clear'; effects = []; showGain(1);
      setBanner('ゴゴゴゴゴ…', '空が、暗い', 1.1); Sound.rumble(); // 着地は goldLands
      return;
    }
    phase = 'react';
    let rk = '';
    for (let i = effects.length - 1; i >= 0 && !rk; i--) if (REACTS[reactKey(effects[i], type)]) rk = reactKey(effects[i], type);
    if (type === 'tis') effects = [];
    else if (!step1) {
      effects = effects.filter(e => e !== type);
      effects.push(type);
      const max = day === 1 || (day === 2 && rookie) ? 1 : day < 5 ? 2 : 3; // はじめての人は、2日目も1つだけ
      while (effects.length > max) effects.shift();
      beatT = 0.4; catT = 0.8;
    }
    const n = counts[type], many = manyLine(type, n), nth = PRIZES[type].name + '、' + n + (n < 10 ? 'つ目！' : '個目！'); // 何度も届いた景品は、数を見せて手短に
    if (many) { chron(2.8, PRIZES[type].name + 'が' + n + (n < 10 ? 'つ。' : '個。') + many); if (ok) { Sound.cheer(0.8); for (let i = 0; i < 20; i++) confetti(); } }
    if (rk && sh && !reacts.some(r => r.key === rk)) { later ={ key: rk, t: type === 'sea' ? 1.95 : 1.6 }; setBanner(many ? nth : PRIZES[type].big, many || PRIZES[type].sub, 1.7); reactDur = 4.4; } // まず景品、つぎに化学反応（laterTick）
    else if (rk) {
      const r0 = reacts.length; gain += react(rk); notes.push('化学反応');
      if (reacts.length > r0) { cine = true; camT = /moon|night/.test(rk) ? '' : 'mix'; reactDur = 2.9; spot = { key: rk, t: -0.3, label: '+' + gain + '点' }; talk = null; floats = []; }
      else if (many) setBanner(nth, many, 1.9); // もう見た化学反応なら、節目のほうを見せる
    }
    else if (n > 1) { setBanner(nth, many || PRIZES[type].sub, many ? 1.9 : n > 2 ? 1.25 : 1.6); if (n > 2) reactDur = many ? 1.95 : 1.3; }
    else setBanner(PRIZES[type].big, step1 ? CHRON[type] : PRIZES[type].sub, 1.7);
    if (sh && !later && !spot) reactDur =type === 'sea' ? 2.7 : 2.2; // 大きく見せてから、いつもの場所へ
    // 2つ目までの景品では、ときどき店の人が話す。そのときはお客さんはだまっている
    shopVoice = ok && !again && !rk && n < 3 && !fewTalk() && !sh && Math.random() < 0.5; // 大きな景品が見えている間は話さない
    if (shopVoice) reactDur = 2.1;
    if (cine) reactDur = Math.max(reactDur, 1.95); // 町を見る時間（時計は止まっている）
    missT = mood === 'sad' && wish !== 'gold' && !calm && EXITS[type] ? type : '';
    if (missT) reactDur = Math.max(reactDur, 2.1); // ひとこと読んでから、退場する
    brisk = n > 1 && !rk && !many && !shopVoice && !coach();
    if (!spot) showGain(shopVoice ? 0.5 : 1.2); // 丸い窓が出るときは、点は窓のリボンに書く
  }
  function goldLands() { // 一等の山が町に落ちた
    flash = 1; Sound.bell(14); fwN = 7; fwT = 0.8; chron(day === 1 ? 6 : 3.5, CHRON_MT[mtNo()]);
    setBanner('一等、' + MTS[mtNo()].n + '！', '「' + townName() + '」に山がふえた。' + (day + 1) + '日目へ', 2.9);
    for (let i = 0; i < 80; i++) confetti();
    for (let i = 0; i < 46; i++) { // 土けむり
      const s = i % 2 ? 1 : -1;
      parts.push({ x: CX + s * rnd(0, 90), y: GROUND - rnd(0, 12), vx: s * rnd(60, 330), vy: -rnd(10, 130), t: 0, life: rnd(0.5, 1.3), col: pick(['#d9c6a0', '#c3ab82', '#efe2c4']), s: rnd(5, 15), g: 40 });
    }
  }
  function shopTalk(type, d) { // 右の3軒だけが話す（左は、お客さんと気球のひもに重なるため）
    const i = 2 + Math.floor(rnd(0, 3));
    floats = [];
    talk = { i, s: SHOP_TALK[type][i], t: 0, d }; Sound.talk(i);
  }
  function atHole() { // ほしい玉が、いま穴にかかっている
    const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
    return !lid && balls.some(b => wants(b.type) && Math.hypot(b.x - hx, b.y - hy) < 34);
  }
  let lostRun = false; // まちがえて、連続的中が切れた
  let walkout = false; // 何も届けないまま、お客さんが帰った
  function customerLeaves() { // 急ぎの人が待ちきれなかった
    walkout = true; lostRun = combo > 1; phase = 'react'; phaseT = 0; reactDur = 1.6; brisk = true; cine = false; again = false; combo = 0; mood = 'sad'; lid = true;
    wishLine = pick(['もう待てない！ さよなら！', 'バス、行っちゃった…', 'なべが！ なべが！']);
    Sound.leave(); chron(1.5, '急ぎのお客さん、待ちきれず帰る');
  }

  let won = false; // 一等を出したあとに、自分で店じまいした
  function gameOver() {
    won = phase === 'clear' || phase === 'pick'; // 店じまいは、どの場面からでもできる
    phase = 'wish'; flying = null; flies = []; choices = []; hitstop = 0; crashT = 0; cine = again = false; spot = later = null;
    state = 'over'; phaseT = 0; banner = null; lid = true; mood = 'sad'; news = null; newsQ = []; tmPop = null; paw = null;
    makeChron();
    plays++; prevScore = lastScore; lastScore = score; oldBest = best;
    try {
      localStorage.setItem(LAST_KEY, String(score));
      if (total) localStorage.setItem(TOWN_KEY, JSON.stringify({ c: counts, m: town.filter(t => t.type === 'gold').map(t => t.v || 0).slice(-3) }));
    } catch (e) {}
    if (score > best) { best = score; newBest = true; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
    slammed = false; fwN = 0; overPop = 0; stamped = false; talk = null; floats = []; verdict = null;
    Sound.close(); Sound.shutDown();
  }

  // ---------- 粒・文字 ----------
  function burst(x, y, col, n) {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(50, 210); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.3, 0.7), col, s: rnd(2, 5), g: 200 }); }
  }
  function confetti() {
    if (parts.length > 260) return;
    parts.push({ x: rnd(0, LW), y: rnd(-60, 30), vx: rnd(-50, 50), vy: rnd(60, 240), t: 0, life: rnd(1.2, 2.8), col: pick(['#ffe14a', '#ec4534', '#fff', '#5cc8ff', '#ff9fca', '#7be08a']), s: rnd(4, 8), g: 60, spin: rnd(-8, 8) });
  }
  function splash(type) { // 景品が町に着いた瞬間。景品に合った色の粒が、地面からはね上がる
    const cols = { sea: ['#2f86e8', '#9fd6f5', '#fff'], cat: ['#d9c6a0', '#c3ab82'], hole: ['#8a6a4c', '#57525f'], win: ['#fff', '#d5effa'], tis: ['#fff', '#e9eef2'], fes: ['#ec4534', '#ffe14a', '#fff'] }[type] || [PRIZES[type].col, '#fff'];
    const paper = type === 'tis' || type === 'fes' || type === 'spring', up = type === 'sea' ? 300 : 210;
    for (let i = 0; i < 26 && parts.length < 240; i++) {
      const p = { x: rnd(0, LW), y: GROUND - rnd(2, 16), vx: rnd(-70, 70), vy: -rnd(up * 0.35, up), t: 0, life: rnd(0.5, 1.1), col: pick(cols), s: rnd(3, paper ? 9 : 7), g: paper ? 150 : 460 };
      if (paper) p.spin = rnd(-9, 9);
      parts.push(p);
    }
  }
  function float(s, x, y, col, size, life) { talk = null; floats = [{ s, x, y, col, size, t: 0, life: life || 1.2 }]; } // 浮き文字と吹き出しは、あわせて1つまで

  // ---------- 物理 ----------
  function calcGravity() {
    let a = PI / 2, m = G;
    if (has('wind')) a += Math.sin(now * 0.95) * 1.05;
    if (has('moon')) m *= 0.32;
    if (has('sea')) { m *= 0.55; a += PI; }
    grav.ux = Math.cos(a); grav.uy = Math.sin(a);
    grav.ang = a; grav.x = grav.ux * m; grav.y = grav.uy * m;
  }

  let ice = false;
  function squash(b, v, a) { // 強くぶつかった玉は、つぶれて見える（見た目だけ）
    const q = Math.min(0.26, v / 2000);
    if (q > b.sq) { b.sq = q; b.sa = a; }
  }
  // n:押し戻す向き pen:めりこみ
  function hitWall(b, nx, ny, pen, rest) {
    b.x += nx * pen; b.y += ny * pen;
    const px = b.x - nx * b.r, py = b.y - ny * b.r;
    const rx = b.vx + drum.w * py, ry = b.vy - drum.w * px;
    const vn = rx * nx + ry * ny;
    if (vn >= 0) return;
    const j = -(1 + (vn < -60 ? rest : 0)) * vn;
    b.vx += nx * j; b.vy += ny * j;
    if (vn < -130) squash(b, -vn, Math.atan2(ny, nx));
    const tx = -ny, ty = nx;
    const vt = rx * tx + ry * ty - b.s * b.r;
    const mu = ice ? 0.03 : 0.55, jt = clamp(-vt / 3, -mu * j, mu * j);
    b.vx += tx * jt; b.vy += ty * jt; b.s -= 2 * jt / b.r;
    if (vn < -90 && state !== 'over') Sound.clack(-vn / 3200, has('sea'));
  }

  function step(h) {
    // ドラムの回転
    if (state === 'title') drum.w = 1.1;
    else if (state === 'over') drum.w *= Math.exp(-2 * h);
    else if (keys.l || keys.r) drum.w += ((keys.r ? 4.6 : 0) - (keys.l ? 4.6 : 0) - drum.w) * Math.min(1, 12 * h);
    else if (ptr.id !== null) { drum.w = clamp(drum.pend * 26, -11, 11); drum.pend -= drum.w * h; }
    else if (helpOn) drum.w += (nudge - drum.w) * Math.min(1, 9 * h);
    else drum.w *= Math.exp(-2.6 * h);
    drum.ang += drum.w * h;
    if (!helpOn) usedSpin += Math.abs(drum.w * h); // 店長が回した分は数えない。お手本のあとも、自分で回すまでは「ぐるぐる」の案内を出す
    const seg = Math.floor(drum.ang / (PI / 8));
    if (seg !== lastSeg) { lastSeg = seg; if (state === 'play') Sound.ratchet(Math.abs(drum.w)); }

    ice = has('win');
    const rest = has('moon') ? 0.62 : ice ? 0.45 : 0.28, drag = Math.exp(-(has('sea') ? 2.1 : 0.12) * h), love = has('spring');
    const n = balls.length;
    for (const b of balls) {
      b.vx = (b.vx + grav.x * h) * drag; b.vy = (b.vy + grav.y * h) * drag;
      const v = Math.hypot(b.vx, b.vy);
      if (v > 1300) { b.vx *= 1300 / v; b.vy *= 1300 / v; }
    }
    const aid = !lid && phase === 'wish' && state === 'play', teach = aid && coach(), gmax = gripMax();
    const unread = aid && !teach && ((banner && banner.hold) || orderFirst() || learning()); // 帯や、はじめての注文を読んでいる間。まだ何がほしいか分からないので、ちがう玉は落ちない
    // 穴が▼のほうを向いているときだけ寄せる（ふわふわ中に、上の穴から勝手に出るのを防ぐ）
    const facing = clamp((1.1 - Math.abs(adiff(drum.ang, grav.ang))) / 0.4, 0, 1);
    // ふだんも少しだけ寄る（日ごとに弱くなる）。なかなか出ないときは、だんだん強く寄る
    const late = clamp((openT - 8) * 24, 0, 220);
    const pull = !aid ? 0 : facing * (teach ? 700 : late + (lvOf('mag') ? 260 + 240 * lvOf('mag') : [180, 120, 80][day - 1] || 50));
    if (pull) { // 練習中と磁石：ほしい玉が穴に寄る
      const mx = Math.cos(drum.ang) * A, my = Math.sin(drum.ang) * A, f = pull * h;
      for (const b of balls) if (wants(b.type)) {
        const dx = mx - b.x, dy = my - b.y, d = Math.hypot(dx, dy) || 1;
        if (d < (teach ? 165 : 125)) { b.vx += dx / d * f; b.vy += dy / d * f; }
      }
    }
    if (n > 1) for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) {
      const p = balls[i], q = balls[k], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, mn = p.r + q.r;
      if (p.slip !== q.slip) continue;
      const nx = dx / d, ny = dy / d;
      if (love && d < 92 && d > mn) { const f = 420 * h; p.vx += nx * f; p.vy += ny * f; q.vx -= nx * f; q.vy -= ny * f; }
      if (d < mn) {
        const o = (mn - d) / 2;
        p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
        const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (vn < 0) {
          const j = -(1 + (vn < -60 ? rest : 0)) * vn / 2;
          p.vx -= nx * j; p.vy -= ny * j; q.vx += nx * j; q.vy += ny * j;
          if (vn < -130) { const a = Math.atan2(ny, nx); squash(p, -vn, a); squash(q, -vn, a); }
          if (vn < -110 && state !== 'over') Sound.clack(-vn / 4200, has('sea'));
        }
      }
    }
    const open = !lid;
    let out = null;
    for (const b of balls) {
      b.x += b.vx * h; b.y += b.vy * h; b.rot += b.s * h; b.s *= 0.9995;
      for (let i = 0; i < NS; i++) {
        const th = drum.ang + i * TAU / NS, nx = Math.cos(th), ny = Math.sin(th);
        const dist = b.x * nx + b.y * ny;
        if (dist + b.r <= A) continue;
        if (i === 0 && open) {
          const tx = -ny, ty = nx, t = b.x * tx + b.y * ty;
          if (Math.abs(t) < gh) {
            // ちがう玉は、穴のふちでふんばる。練習中は絶対に落ちない
            if (aid && b.type !== 'fuku' && !wants(b.type) && (teach || (!b.loose && dist < A - b.r + 8))) {
              if (b.grip <= 0) Sound.tone(300, 0.08, 0.05, 'square', 210);
              b.grip = unread ? Math.min(b.grip + h, 0.03) : b.grip + h; b.onHole = true; // 0.03 で止めておくと、読みおわってから、ふつうの長さだけふんばる
              if (!teach && b.grip > 0.2) b.peek = true;
              if (b.grip <= gmax) {
                if (teach) { const k = (t < 0 ? -1 : 1) * 900 * h; b.vx += tx * k; b.vy += ty * k; } // 横へどかす
                hitWall(b, -nx, -ny, dist + b.r - A, 0.1);
                continue;
              }
              b.loose = true;
            }
            if (dist > A) { // 筒の中
              const lim = gh - b.r;
              if (t > lim) hitWall(b, -tx, -ty, t - lim, 0);
              else if (t < -lim) hitWall(b, tx, ty, -lim - t, 0);
              if (dist > A + CHUTE && !out) out = b;
            } else { // 穴のふち
              for (const sg of [-1, 1]) {
                const ex = nx * A + tx * gh * sg, ey = ny * A + ty * gh * sg;
                const dx = b.x - ex, dy = b.y - ey, d = Math.hypot(dx, dy) || 0.01;
                if (d < b.r) hitWall(b, dx / d, dy / d, b.r - d, 0.1);
              }
            }
            continue;
          }
        }
        hitWall(b, -nx, -ny, dist + b.r - A, rest);
      }
      if (!(Math.hypot(b.x, b.y) < 192)) { b.x = rnd(-20, 20); b.y = 0; b.vx = b.vy = b.s = 0; }
    }
    if (out && state === 'play') { if (phase === 'wish') ballOut(out); else if (phase === 'fever') feverOut(out); }
  }

  function effectsTick(dt) {
    if (state !== 'play' || phase !== 'wish') { if (paw) { paw.t += dt; if (paw.t > 0.8) paw = null; } return; }
    const soft = has('moon') ? 0.6 : 1;
    if (has('fes')) {
      beatT -= dt;
      if (beatT <= 0) {
        beatT = 0.85; shake = Math.max(shake, 3); Sound.taiko();
        for (const b of balls) { const v = rnd(150, 330) * soft; b.vx -= grav.ux * v + rnd(-50, 50); b.vy -= grav.uy * v; }
      }
    }
    if (has('cat') && !paw) {
      catT -= dt;
      if (catT <= 0 && balls.length) {
        catT = 2.3; const b = pick(balls);
        paw = { t: 0, side: b.x < 0 ? -1 : 1, y: clamp(b.y, -80, 80), hit: false };
        if (Math.random() < 0.5) Sound.meow();
      }
    }
    if (paw) {
      paw.t += dt;
      if (!paw.hit && paw.t > 0.3) {
        paw.hit = true; Sound.noise(0.12, 900, 0.18);
        for (const b of balls) if (Math.abs(b.y - paw.y) < 50 && b.x * paw.side > 10) { b.vx -= paw.side * rnd(380, 560) * soft; b.vy -= rnd(60, 200) * soft; }
      }
      if (paw.t > 0.8) paw = null;
    }
    // 一等の「山」は穴が近いと逃げる
    const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
    if (has('night') && (keys.l || keys.r)) { // キーボードで回しているときは、懐中電灯が穴を追いかける
      const k = Math.min(1, dt * 8);
      ptr.lx += (hx * 0.85 - ptr.lx) * k; ptr.ly += (hy * 0.85 - ptr.ly) * k;
    }
    const mv = mtNo();
    for (const b of balls.slice()) {
      if (b.type !== 'gold') continue;
      b.jump -= dt;
      if (mv === 2 && b.stun <= 0) { // 火山の噴火
        b.boom -= dt;
        if (b.boom <= 0) {
          b.boom = 2.6; shake = Math.max(shake, 9); Sound.boom(false);
          burst(SX(b.x), SY(b.y), '#ff7a2e', 18); float('どかーん', SX(b.x), SY(b.y) - 26, '#ffb36b', 20);
          for (const q of balls) {
            const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy);
            if (q !== b && d < 120) { const f = 520 * soft * (1 - d / 170) / (d || 1); q.vx += dx * f; q.vy += dy * f; }
          }
        }
      }
      if (mv === 4 && b.stun <= 0) { // プリン山はずっとはねている
        b.boom -= dt;
        if (b.boom <= 0) {
          b.boom = rnd(0.7, 1.2);
          const v = 330 * soft, s = rnd(-210, 210) * soft;
          b.vx += -grav.ux * v - grav.uy * s; b.vy += -grav.uy * v + grav.ux * s;
          Sound.tone(260, 0.16, 0.14, 'sine', 420);
        }
      }
      if (mv === 5 && b.stun <= 0) for (const q of balls) { // 磁石山は、まわりの玉を吸いよせる
        const dx = b.x - q.x, dy = b.y - q.y, d = Math.hypot(dx, dy);
        if (q !== b && d < 112 && d > 1) { const f = 950 * soft * dt / d; q.vx += dx * f; q.vy += dy * f; }
      }
      if (!lid && b.stun <= 0 && b.jump <= 0 && Math.hypot(b.x - hx, b.y - hy) < 78) {
        b.jump = 1.15;
        const v = 470 * soft, s = Math.random() < 0.5 ? -1 : 1;
        b.vx += -grav.ux * v - grav.uy * s * 190; b.vy += -grav.uy * v + grav.ux * s * 190;
        if (mv === 3 && balls.length < ballGoal() + 3) { const q = addBall(pick(['tis', 'tis', 'sea', 'fes', 'cat'])); q.x = clamp(b.x, -60, 60); q.y = clamp(b.y - grav.uy * 40, -60, 60); }
        float(pick(MTS[mv].say), SX(b.x), SY(b.y) - 24, '#ffe98f', 17);
        Sound.tone(880, 0.12, 0.12, 'square', 1500);
      }
    }
  }

  function poke(px, py) { // つつく
    let hit = null, hd = 44 / DS; // 縮んでいても、指の当たりやすさは同じ
    for (const b of balls) { const d = Math.hypot(b.x - px, b.y - py); if (d < hd) { hd = d; hit = b; } }
    if (!hit) { // 玉のない所をつついても、ガラスがコツンと鳴る。さわった場所が伝わるように
      let inside = true; // 三角や四角の、すみの近くでも鳴るように、形に合わせて調べる
      for (let i = 0; i < NS; i++) { const th = drum.ang + i * TAU / NS; if (px * Math.cos(th) + py * Math.sin(th) > A) inside = false; }
      if (inside) { burst(SX(px), SY(py), '#fff', 5); Sound.tone(1900, 0.05, 0.06, 'sine', 1500); }
      return;
    }
    const v = has('moon') ? 290 : 470;
    hit.vx += -grav.ux * v + clamp((hit.x - px) * 14, -230, 230); hit.vy += -grav.uy * v;
    if (hit.type === 'gold' && hit.stun <= 0 && --hit.hard > 0) float('かたい！ もう1回', SX(hit.x), SY(hit.y) - 26, '#fff', 18);
    else if (hit.type === 'gold') { hit.hard = MTS[mtNo()].hard; hit.vx *= 0.35; hit.vy *= 0.35; hit.stun = hit.stunM = mtNo() === 4 ? 1.9 : day === 1 ? 3.6 : 2.8; float('きゅう…', SX(hit.x), SY(hit.y) - 26, '#fff', 18); }
    hit.sq = 0.26; hit.sa = grav.ang; // つつかれた玉は、むにっとつぶれてからはねる
    Sound.poke(); burst(SX(hit.x), SY(hit.y), '#fff', 6);
  }

  function pokeKey() { // キーボード用：山がいれば山を、いなければ穴に近い玉をつつく
    const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
    let t = balls.find(b => b.type === 'gold'), bd = 1e9;
    if (!t) for (const b of balls) { const d = Math.hypot(b.x - hx, b.y - hy); if (d < bd) { bd = d; t = b; } }
    if (t) poke(t.x, t.y);
  }

  function overTick() { // 結果画面：届いたものが1つずつならび、称号がどんと押される
    if (replay) replayTick();
    if (photo) return;
    if (!slammed && phaseT > 0.8) { slammed = true; shake = 10; Sound.boom(false); buzz(40); } // シャッターが、ガシャン
    if (guide === 2 && chronN < chronR.length && now - guideAt > chronN * 0.13) { Sound.plop(chronN * 2); chronN++; }
    const n = Object.keys(counts).length, pt = overT();
    if (overPop < n && pt > 1 + overPop * 0.1) { Sound.plop(overPop * 2); overPop++; }
    if (!stamped && pt > 1.25 + n * 0.1) {
      stamped = true; shake = 7; Sound.taiko(); buzz(30);
      if (newBest) { Sound.bell(7); fwN = 9; fwT = 0.5; for (let i = 0; i < 60; i++) confetti(); }
    }
  }

  // ---------- 更新 ----------
  function update(dt) {
    now += dt; phaseT += dt;
    camTick(dt); spotTick(dt); crashTick(dt); shrinkTick(dt); tideTick(dt);
    calcGravity();
    coachTick(dt);
    alignTick(); punch *= Math.exp(-8 * dt);
    if (verdict) { verdict.t += dt; if (verdict.t > 0.6) verdict = null; } // 丸と文字は0.3秒で消える（drawVerdict）。店長の顔は、景品が届くまでそのまま
    const eve = phase === 'pick' || (phase === 'clear' && phaseT > 2.6); // 1日の終わりも夕方。次の日が始まると、朝日がのぼる
    duskV += ((state === 'over' ? 1 : state === 'play' ? (eve ? 0.9 : clamp((30 - time) / 30, 0, 0.9)) : 0) - duskV) * Math.min(1, dt * 1.6); // 閉店が近いと夕方になる
    dropTick(dt);
    for (let i = 0; i < SUB; i++) step(dt / SUB);
    effectsTick(dt);
    for (const b of balls) { b.pop = Math.min(1, b.pop + dt * 4); b.stun = Math.max(0, b.stun - dt); b.sq *= Math.exp(-12 * dt); }
    lidK = clamp(lidK + (lid ? -9 : 4.5) * dt, 0, 1);
    shake = Math.max(0, shake - dt * 28); hopT = Math.max(0, hopT - dt);
    const hnx = Math.cos(drum.ang), hny = Math.sin(drum.ang);
    for (const b of balls) { // ふんばっていた、ちがう玉を逃がしたら「セーフ」
      if (!b.onHole) b.grip = Math.max(0, b.grip - dt * 1.5);
      b.onHole = false;
      if (state !== 'play' || phase !== 'wish' || lid) { b.peek = b.loose = b.slip = false; b.grip = 0; continue; }
      const away = Math.abs(b.y * hnx - b.x * hny) > gh + 8 || b.x * hnx + b.y * hny < A - b.r - 10;
      if (away) b.loose = false;
      if (!b.peek || !away) continue;
      b.peek = false;
      if (!wants(b.type) && b.type !== 'fuku' && safes < 3) {
        safes++; score += 20; float('セーフ！ +20', SX(clamp(b.x, -100, 100)), SY(b.y) - 28, '#8fe8ff', 19);
        Sound.tone(880, 0.09, 0.13, 'triangle', 1320);
      }
    }
    for (const t of town) if (!t.landed && now - t.born > (t.type === 'gold' ? 1.1 : 0.5)) {
      t.landed = true;
      const big = t.type === 'gold';
      punch = Math.max(punch, big ? 1 : t.mini ? 0.15 : 0.5);
      if (t.mini) { shake = Math.max(shake, 3); continue; }
      if (t.show && !big && t.type !== 'moon' && t.type !== 'night') { shake = Math.max(shake, 14); punch = 0.8; } // 大きく降ってきた景品は、どすんと重く
      if (t.type !== 'moon' && t.type !== 'night' && !(t.show && (t.type === 'sea' || t.type === 'hole'))) shopHop(big ? 30 : t.show ? 15 : 7); // 空にうかぶ景品では、はねない
      shake = Math.max(shake, big ? 24 : 8); Sound.boom(big); hopT = 0.6;
      if (!big) { Sound.arrive(t.type); splash(t.type); }
      if (state === 'play') {
        buzz(big ? 120 : 25);
        if (big ? !quiet() : shopVoice && phase === 'react') shopTalk(t.type, big ? 2.4 : 1.55);
        if (big && phase === 'clear') goldLands();
      }
      for (const b of balls) { b.vy -= big ? 400 : 130; b.vx += rnd(-60, 60); }
    }
    if (banner) { banner.t += dt; if (banner.t > banner.dur) banner = null; }
    parts = parts.filter(p => { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < p.life; });
    floats = floats.filter(f => { f.t += dt; f.y -= 32 * dt; return f.t < f.life; });
    flash = Math.max(0, flash - dt * 2.2);
    if (news) { news.t += dt * (newsQ.length ? 1.6 : 1); if (news.t > 2.6) news = null; }
    if (!news && newsQ.length && phase !== 'pick' && !talk && !floats.length && !camOn && !spot && !bigMoon() && !learning() && !(banner && banner.hold) && !orderFirst()) news = newsQ.shift(); // ほかの文字と、大きく降ってきた景品が片づいてから出す
    hushK += ((news || (newsQ.length && phase === 'wish') ? 1 : 0) - hushK) * Math.min(1, dt * 9);
    duckK += ((news && news.t > -0.25 && news.t < 2.4 ? 1 : 0) - duckK) * Math.min(1, dt * 7);
    if (tmPop) { tmPop.t += dt; if (tmPop.t > 1.4) tmPop = null; }
    if (talk) { talk.t += dt; if (talk.t > (talk.d || 2.4)) talk = null; }
    gh += ((phase === 'fever' ? FGH : has('hole') ? 36 : GH) - gh) * Math.min(1, dt * 9);
    if (state === 'title') { // 待っている間も、景品が町に届きつづける
      demoT -= dt;
      if (demoT <= 0) {
        demoT = 1.7;
        if (town.length > baseN + 8) town = baseTown(Math.floor(rnd(0, MTS.length)));
        else town.push({ type: pick(['moon', 'cat', 'fes', 'spring', 'win'].filter(k => town.filter(o => o.type === k).length < (k === 'moon' ? 1 : k === 'fes' ? 2 : 9))), born: now, mini: true, v: 0 }); // ひと目で何か分かる景品だけ。月は1つ、祭りは2つまで（題名と、その下の文字に重ならないように）
      }
    }
    flies = flies.filter(f => { f.t += dt / 0.5; if (f.t < 1) return true; if (state === 'play') pushTown(f.type, true); return false; });
    hopeTick(dt); feelTick(dt); fireworks(dt);
    dangerT = hope < 0 ? 2.2 : Math.max(0, dangerT - dt);
    if (state === 'over') overTick();
    if (state !== 'play') return;
    checkMedals(); bubTick(dt);
    custHop =Math.max(0, custHop - dt);
    dispScore = score - dispScore < 1 ? score : dispScore + (score - dispScore) * Math.min(1, dt * 9);
    if (!bestTold && best > 0 && score > best && !coach()) { // 遊んでいる最中に、最高記録をこえた
      bestTold = true; say('最高記録、更新中！'); Sound.task();
      for (let i = 0; i < 40; i++) confetti();
    }
    if (fewTalk()) rankTold = rankNo(); // 2日目までに上がった分は、あとでまとめて言わない（結果画面で見せる）
    else if (rankNo() > rankTold) { // 称号が上がったら、その場で知らせる
      rankTold = rankNo(); say('称号アップ「' + rank() + '」'); Sound.task();
      for (let i = 0; i < 20; i++) confetti();
    }
    if (!saleTold && phase === 'wish' && time < 10 && time > 0 && !warmUp()) { saleTold = true; say('閉店セール！ いまから点が2倍'); }

    const leaving = phase === 'react' && phaseT > reactDur - (missT ? EXIT : 0.45) && wish !== 'gold' && !again;
    leapTick(leaving);
    if (leaving && missT) { if (!custGone) exitTick(dt); } // ちがう景品に巻きこまれて退場
    else if (leaving && !custGone) custX += 820 * dt; // 待ちきれなかった人などは、歩いて帰る
    else custX += ((phase === 'fever' || phase === 'after' ? -70 : 54) - custX) * Math.min(1, dt * 8);

    if (phase === 'wish') {
      if (lid && phaseT > 0.35 && Math.abs(adiff(drum.ang, grav.ang)) > openAng()) { lid = false; openT = 0; Sound.lid(); }
      if (!lid) openT += dt;
      chatT -= dt;
      if (chatT <= 0 && balls.length && !fewTalk() && !banner && !talk && !news && !newsQ.length && !floats.length && !hope) { // 玉のひとりごと。ほかに読むものがないときだけ
        chatT = rnd(5, 9);
        const b = pick(balls), fast = Math.abs(drum.w) > 3.5;
        if (b.type !== 'gold') float(fast ? pick(['目がまわる', 'うっぷ', 'ひえー']) : wants(b.type) ? pick(['わたしです', 'ここ、ここ！', '出番ですか']) : pick(['押すな', 'せまい', 'まだいたい', '足ふんでる', '出口どこ']), SX(clamp(b.x, -110, 110)), SY(b.y) - 24, '#fff', 14);
      }
      const reading = learning();
      if (reading && (!banner || !banner.hold)) learnT -= dt;
      if ((!banner || !banner.hold) && !warmUp() && !reading) time -= dt * Math.pow(0.9, lvOf('clock')); // 帯が出ている間は時計を止める
      const s = Math.ceil(time);
      if (s <= 10 && s < lastSec && s > 0) Sound.tick();
      lastSec = s;
      if (time <= 0) { // 閉店の瞬間に、ほしい玉が穴にかかっていたら、少しだけ待つ
        time = 0;
        if (lateT < 0.9 && atHole()) {
          if (!lateT) float('まって！ 落ちる！', CX, CY - 70, '#ffe14a', 26);
          lateT += dt;
        } else gameOver();
      } else if (order.mode === 'rush') { if (!reading) order.wait -= dt; if (order.wait <= 0 && (order.wait < -0.9 || !atHole())) customerLeaves(); } // 急ぎの人も、落ちる寸前なら少しだけ待つ
    } else if (phase === 'fever') {
      if (phaseT > 1.1) {
        const a = Math.ceil(feverT);
        feverT -= dt;
        if (Math.ceil(feverT) < a && a <= 4 && a > 1) Sound.tick(); // 残り3秒の合図
      }
      if (balls.length < ballGoal() + 2) addBall(pick(typesFor(day)));
      if (Math.random() < 0.12) confetti();
      if (feverT <= 0) endFever();
    } else if (phase === 'after') {
      if (phaseT > 1.6) nextCustomer();
    } else if (phase === 'fly') {
      flying.t += dt / 0.55;
      if (parts.length < 240) { // 飛んでいく玉の、光の尾
        const p = flyPos(), q = PRIZES[flying.type];
        for (let i = 0; i < 2; i++) parts.push({ x: p.x + rnd(-7, 7), y: p.y + rnd(-7, 7), vx: rnd(-20, 20), vy: rnd(-10, 30), t: 0, life: rnd(0.25, 0.5), col: i ? '#fff' : q.col, s: rnd(3, 8), g: 0 });
      }
      if (flying.t >= 1) deliver(flying.type);
    } else if (phase === 'react') {
      laterTick();
      if (brisk && phaseT > 0.9 && prep() && Math.abs(adiff(drum.ang, grav.ang)) > openAng()) reactDur = Math.min(reactDur, phaseT + (missT ? EXIT : 0.45)); // お客さんが帰る0.45秒だけ残して、早めに次へ
      if (phaseT > reactDur) {
        banner = null; brisk = false; // 細くなった帯が、次の注文のときに太くもどらないように
        if (wish === 'gold') { phase = 'wish'; phaseT = 0; mood = 'wait'; lid = true; wishLine = pick(WISHES.gold); refill(); }
        else if (again) { again = false; phase = 'wish'; phaseT = 0; mood = 'wait'; lid = true; wishLine = 'もう片方の手が、さみしい'; if (order.mode === 'seq') { wish = lastWish = wish2; wish2 = ''; wishLine = 'ここで決めれば、点が3倍！'; } refill(); ensureType(wish, 3); }
        else { served++; if (gauge >= feverNeed()) startFever(); else nextCustomer(); }
      }
    } else if (phase === 'clear') {
      if (phaseT < 1.1) shake = Math.max(shake, 2 + phaseT * 5);
      else if (phaseT < 3 && Math.random() < 0.5) confetti();
      if (phaseT > 4.1) openPick();
    } else if (phase === 'pick' && LH >= 704 && dayPop < Object.keys(dayGot).length && phaseT > 0.5 + dayPop * 0.12) Sound.plop(dayPop++ * 2); // 今日の景品が、1つずつならぶ
  }

  // ---------- 描画 ----------
  function octPath(a, gap) { // 回転ずみ座標。gap があれば穴の分だけ開ける
    const R = a / Math.cos(PI / NS);
    c.beginPath();
    if (gap) c.moveTo(a, gap);
    for (let i = 0; i < NS; i++) { const t = PI / NS + i * TAU / NS; c.lineTo(Math.cos(t) * R, Math.sin(t) * R); }
    if (gap) c.lineTo(a, -gap); else c.closePath();
  }

  function flyPos() { // 当たった玉が、お客さんへ飛んでいく道すじ
    const t = clamp(flying.t, 0, 1);
    return { t, x: flying.x0 + (custX + 22 - flying.x0) * t, y: flying.y0 + (GROUND - 50 - flying.y0) * t - Math.sin(t * PI) * 90 };
  }

  function drawBooth() {
    const cu = CURT[(Math.max(1, day) - 1) % CURT.length];
    c.fillStyle = cu[0]; c.fillRect(-20, GROUND, LW + 40, LH - GROUND + 20);
    for (let i = 0; i < 10; i += 2) { c.fillStyle = cu[1]; c.fillRect(i * 39, GROUND, 39, LH - GROUND + 20); }
    const fv = state === 'play' && phase === 'fever', boss = bossOn();
    if (fv || boss) { // 大放出と、一等の山との勝負は、うしろに光がまわる
      if (boss) { c.fillStyle = 'rgba(40,6,30,.45)'; c.fillRect(-20, GROUND, LW + 40, LH - GROUND + 20); }
      c.save(); c.beginPath(); c.rect(-20, GROUND, LW + 40, LH - GROUND + 20); c.clip();
      c.translate(CX, CY); c.rotate(now * (fv ? 0.9 : 0.22));
      c.fillStyle = fv ? 'rgba(255,225,74,.38)' : 'rgba(255,200,60,.17)';
      c.beginPath();
      for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 480, Math.sin(a) * 480); c.lineTo(Math.cos(a + 0.26) * 480, Math.sin(a + 0.26) * 480); c.closePath(); }
      c.fill(); c.restore();
    }
    const sh = c.createLinearGradient(0, GROUND + 6, 0, GROUND + 44); // 棚のかげ
    sh.addColorStop(0, 'rgba(50,4,10,.5)'); sh.addColorStop(1, 'rgba(50,4,10,0)');
    c.fillStyle = sh; c.fillRect(-20, GROUND + 6, LW + 40, 38);
    c.fillStyle = '#6e4a33'; c.fillRect(-20, GROUND - 2, LW + 40, 9);
    c.fillStyle = '#8f6547'; c.fillRect(-20, GROUND - 2, LW + 40, 4);
    // 台
    c.strokeStyle = '#5b3a24'; c.lineWidth = 16; c.lineCap = 'round';
    c.beginPath(); c.moveTo(CX, CY); c.lineTo(SX(-120), SY(176)); c.moveTo(CX, CY); c.lineTo(SX(120), SY(176)); c.stroke();
    c.lineCap = 'butt';
  }

  const TX = LW - 37; // 店長の立つ場所
  let bossTap = 0, stepBack = 0; // stepBack:案内の矢印が頭の上を通るときは、一歩さがる（drawAim が決める）
  function drawTencho() { // 右下で見ている店長。当たり・はずれ・大放出に反応する
    let m = state === 'over' ? 'sad' : 'idle';
    if (state === 'play') {
      if (phase === 'fever' || (phase === 'after' && feverN >= 20)) m = 'cry';
      else if (phase === 'after' || phase === 'clear' || (verdict && verdict.ok) || (phase === 'react' && mood === 'happy')) m = 'cheer';
      else if (verdict || (phase === 'react' && mood === 'sad')) m = 'sad';
      else if (showing) m = 'show';
      else if (time < 10 && !warmUp()) m = 'busy';
    }
    if (now < bossTap) m = 'cheer';
    // 穴の札が顔の前を通るときは、ひょいっとしゃがんでよける
    const dk = state === 'over' ? 0 : clamp((0.52 - Math.abs(adiff(drum.ang, 0.62))) / 0.2, 0, 1);
    c.save(); c.translate(TX + 4 * stepBack, LH - 55 + cam + 14 * stepBack); c.scale(1 + 0.06 * dk, 1 - 0.35 * dk);
    Art.tencho(c, 0, 0, 0.84, m, now, lookFrom(TX, LH - 99 + cam));
    c.restore();
  }
  function drawShutter() { // 閉店：ガラポンの前に、シャッターがおりる
    const q = clamp(phaseT / 0.8, 0, 1), top = GROUND + 7, h = (LH - top + 12) * q * q;
    c.save(); c.beginPath(); c.rect(-20, top, LW + 40, h); c.clip();
    c.fillStyle = '#aeb7be'; c.fillRect(-20, top, LW + 40, h);
    for (let y = top + h - 26; y > top - 18; y -= 18) { // 板は、いっしょに下へ動く
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-20, y, LW + 40, 3);
      c.fillStyle = 'rgba(50,60,70,.3)'; c.fillRect(-20, y + 15, LW + 40, 3);
    }
    c.fillStyle = '#6b757d'; c.fillRect(-20, top + h - 12, LW + 40, 12);
    c.translate(CX, top + h - (LH - top) * 0.55); c.rotate(-0.04);
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -112, -48, 232, 104, 10); c.fill();
    c.fillStyle = '#fffdf5'; rr(c, -116, -52, 232, 104, 10); c.fill(); c.strokeStyle = '#d6202a'; c.lineWidth = 5; c.stroke();
    text(c, '閉店', 0, -12, 52, '#d6202a');
    text(c, '景品は、町にあります', 0, 34, 15, '#3a1d17', { maxW: 210 });
    c.restore();
  }
  function tapTencho(x, y) {
    if (Math.abs(x - TX) > 32 || y < LH - 122 || y > LH - 48) return false;
    if (now < bossTap) return true;
    bossTap = now + 0.9; Sound.bell(3);
    if (!coach()) float(pick(TENCHO), LW - 92, LH - 128, '#ffe14a', 15);
    return true;
  }

  function cross(x, y, r) { // 出しちゃダメの印
    c.lineCap = 'round';
    for (const o of [['#fff', 9], ['#d6202a', 5]]) {
      c.strokeStyle = o[0]; c.lineWidth = o[1];
      c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke();
    }
    c.lineCap = 'butt';
  }

  // 景品が届いている間。次にそなえて、先に穴を緑の線まで回しておける
  // 町を大きく見せている間（cam）は出さない。ガラポンが元の位置に戻ってから
  const prep = () => phase === 'react' && phaseT > 0.25 && !camOn && cam < 12 &&!(gauge >= feverNeed() && wish !== 'gold' && !again);

  function drawAir() { // ガラポンの中の空気。異変ごとにようすがちがう
    const sea = has('sea'), moon = has('moon'), wind = has('wind'), fes = has('fes'), win = has('win'), spring = has('spring'), hole = has('hole');
    if (!sea && !moon && !wind && !fes && !win && !spring && !hole) return;
    c.save(); c.rotate(drum.ang); octPath(A + 2); c.clip(); c.rotate(-drum.ang);
    if (hole) { // 穴のほうへ吸いこまれる、うず
      c.lineWidth = 5; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const r = 150 - ((i * 38 + now * 30) % 152), a = now * 1.6 + i * 1.9;
        c.strokeStyle = 'rgba(70,55,85,' + 0.26 * Math.sin(clamp(r / 150, 0, 1) * PI) + ')';
        c.beginPath(); c.arc(0, 0, Math.max(1, r), a, a + 3.6); c.stroke();
      }
      c.lineCap = 'butt';
    }
    if (win || spring) for (let i = 0; i < 16; i++) { // 雪と花びら
      const petal = spring && (!win || i % 2), y = (i * 43 + now * (petal ? 34 : 46)) % 300 - 150, x = Math.sin(i * 2.4) * 135 + Math.sin(now * 1.3 + i) * 12;
      if (petal) { c.fillStyle = 'rgba(255,130,180,.6)'; c.beginPath(); c.ellipse(x, y, 6, 3.4, now * 2 + i, 0, TAU); c.fill(); }
      else { c.fillStyle = 'rgba(110,180,220,.5)'; circle(c, x, y, 2.4 + i % 3); c.fill(); }
    }
    if (moon) for (let i = 0; i < 16; i++) { // 星
      const a = i * 2.4, r = 24 + (i * 37) % 118, k = 0.5 + 0.5 * Math.sin(now * 2.2 + i * 1.7), x = Math.cos(a) * r, y = Math.sin(a) * r, s = 3 + k * 4;
      c.fillStyle = 'rgba(150,120,225,' + (0.25 + 0.45 * k) + ')';
      c.beginPath(); c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill();
    }
    if (sea) {
      c.fillStyle = 'rgba(255,255,255,.6)';
      for (let i = 0; i < 12; i++) { const y = 110 - ((i * 47 + now * 60) % 220), x = Math.sin(i * 2.4) * 95 + Math.sin(now * 2 + i) * 5; circle(c, x, y, 2 + i % 3); c.fill(); }
    }
    if (wind) { // 風の向きと強さ
      const g = Math.cos(grav.ang);
      c.strokeStyle = 'rgba(50,150,90,' + (0.15 + 0.5 * Math.abs(g)) + ')'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const q = (i * 0.37 + now * 0.9) % 1, x = (q * 320 - 160) * (g < 0 ? -1 : 1), y = -112 + i * 28, l = (16 + i % 3 * 10) * g;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - l * 0.5, y - 6, x - l, y); c.stroke();
      }
      c.lineCap = 'butt';
    }
    if (fes && phase === 'wish') { // 太鼓のひびき
      const q = clamp((0.85 - beatT) / 0.5, 0, 1);
      if (q < 1) { c.strokeStyle = 'rgba(236,69,52,' + 0.5 * (1 - q) + ')'; c.lineWidth = 12 * (1 - q) + 1; circle(c, 0, 0, 20 + q * 135); c.stroke(); }
    }
    c.restore();
  }

  function hangRing(b, r) { // ふんばりの残り時間の輪
    c.lineCap = 'round';
    c.strokeStyle = '#fff'; c.lineWidth = 7; circle(c, b.x, b.y, r + 4); c.stroke();
    c.strokeStyle = '#2f86e8'; c.lineWidth = 4.5; c.beginPath(); c.arc(b.x, b.y, r + 4, -PI / 2, -PI / 2 + TAU * clamp(1 - b.grip / gripMax(), 0.01, 1)); c.stroke();
    c.lineCap = 'butt';
  }

  function drawDrum() {
    const sea = has('sea'), night = has('night');
    c.save(); c.translate(CX, CY);
    if (recoil > 0.2) c.translate(-Math.cos(recoilA) * recoil, -Math.sin(recoilA) * recoil); // 玉が出た反動
    if (dropT > 0) { const p = 1 - dropT / DROP; c.translate(0, -(1 - p * p) * (CY + 200)); } // 新しいガラポンが降ってくる
    else if (now - landAt < 0.4 && !calm) { // 着地して、むにっとつぶれる
      const p = (now - landAt) / 0.4, q = Math.sin(p * PI * 2) * (1 - p) * 0.09;
      c.translate(0, 160); c.scale(1 + q, 1 - q); c.translate(0, -160);
    }
    c.scale(DS, DS);
    if (has('cat') && NS > 3) { // 巨大ねこがいる間は、ガラポンにも耳がはえる（穴の反対がわの角に）
      const k = NS % 2 ? TAU / NS : PI / NS;
      for (const s of [-1, 1]) {
        const tw = Math.sin(now * 2.3 + s) > 0.93 ? Math.sin(now * 40) * 0.12 : 0; // ときどき、ぴくっと動く
        c.save(); c.rotate(drum.ang + PI + s * k + tw); c.translate(150, 0);
        c.fillStyle = '#9a6240'; c.strokeStyle = '#633a22'; c.lineWidth = 2.5; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-6, -25); c.lineTo(35, 0); c.lineTo(-6, 25); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#ffa6ae'; c.beginPath(); c.moveTo(-4, -14); c.lineTo(25, 0); c.lineTo(-4, 14); c.closePath(); c.fill();
        c.restore();
      }
    }
    // ▼ 玉が出る向き
    const al = Math.abs(adiff(drum.ang, grav.ang)) < 0.35 && !lid;
    if (state !== 'over') {
      c.save(); c.rotate(grav.ang);
      const px = 173 + Math.sin(now * 6) * 3;
      c.fillStyle = al ? '#fff' : '#ffe14a'; c.strokeStyle = '#5a1216'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(px + 13, 0); c.lineTo(px - 2, 14); c.lineTo(px - 2, -14); c.closePath(); c.stroke(); c.fill();
      const ap = (now - alAt) / 0.4; // 穴が合った瞬間、輪がひろがる
      if (ap < 1) { c.strokeStyle = 'rgba(255,255,255,' + clamp(1 - ap, 0, 1) + ')'; c.lineWidth = 4; circle(c, 176, 0, 12 + ap * 26); c.stroke(); }
      c.restore();
    }
    // フタが開く場所（▼の反対がわ）
    if (state === 'play' && lid && (phase === 'wish' || prep())) {
      const a = grav.ang + PI, q = 0.5 + 0.5 * Math.sin(now * 8), oh = PI - openAng() - 0.09; // いつ見ても「緑の線」だと分かるように、うすくせず、太さと明るさで脈うつ
      c.lineCap = 'round'; c.strokeStyle = 'rgba(60,12,16,.7)'; c.lineWidth = 12 + q * 2; c.beginPath(); c.arc(0, 0, 169, a - oh, a + oh); c.stroke();
      c.strokeStyle = q > 0.5 ? '#b4ffbe' : '#6fe880'; c.lineWidth = 6 + q * 2; c.stroke(); c.lineCap = 'butt';
    }
    const fever = state === 'play' && phase === 'fever';
    // 中身
    c.save(); c.rotate(drum.ang);
    octPath(A + 2);
    c.fillStyle = fever ? 'hsl(' + Math.floor(now * 140 % 360) + ',95%,80%)' : sea ? '#9fd6f5' : has('win') ? '#e6f5fc' : has('spring') ? '#ffe6ef' : has('moon') ? '#ece6ff' : '#fff0d2'; c.fill();
    c.save(); octPath(A + 2); c.clip();
    c.strokeStyle = sea ? 'rgba(30,110,180,.14)' : 'rgba(170,110,50,.16)'; c.lineWidth = 3;
    for (let i = 0; i < NS; i++) { const t = PI / NS + i * TAU / NS; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * 170, Math.sin(t) * 170); c.stroke(); }
    c.restore();
    if (!lid) { // 開いた穴：暗い口と、外へ流れる矢じり
      c.fillStyle = '#2c0a0e'; c.fillRect(A - 1, -gh, CHUTE + 10, gh * 2);
      for (let i = 0; i < 2; i++) {
        const q = (now * 1.6 + i / 2) % 1, x = A + 1 + q * (CHUTE + 1);
        c.strokeStyle = 'rgba(255,225,74,' + Math.sin(q * PI) * 0.95 + ')'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(x, -10); c.lineTo(x + 6, 0); c.lineTo(x, 10); c.stroke();
      }
    }
    c.restore();
    if (state === 'play') drawAir();
    // 軸
    c.fillStyle = 'rgba(120,75,40,.35)'; circle(c, 0, 0, 13); c.fill();
    if (fever) text(c, String(Math.ceil(feverT)), 0, -20, 110, 'rgba(214,32,42,.45)');
    else if (state === 'play' && phase === 'wish' && time > 0 && time <= 5 && !warmUp()) // 残り5秒は、玉のうしろに大きく数字を出す。時計を見なくても分かる
      text(c, String(Math.ceil(time)), 0, A > 110 ? -14 : 0, (A > 110 ? 120 : 74) * (1 + (calm ? 0 : Math.max(0, time - Math.floor(time) - 0.75))), 'rgba(214,32,42,.36)');

    const hx = Math.cos(drum.ang) * A, hy = Math.sin(drum.ang) * A;
    const stars = state === 'play' && phase === 'wish' && effects.length && !quiet() ? typesFor(day).filter(freshReact) : []; // はじめての人には、説明が出てから見せる
    const tags = [], hangs = []; // 玉の上の文字は、全部の玉をかいたあとに重ねる。hangs:ふんばっている、ちがう玉
    for (const b of balls) {
      const near =!lid && Math.hypot(b.x - hx, b.y - hy) < 62, r = b.r * (0.3 + 0.7 * b.pop);
      if (b.type === 'gold' && mtNo() === 6 && b.stun <= 0 && state === 'play') c.globalAlpha = clamp(0.5 + Math.sin(now * 1.7) * 0.9, 0.05, 1); // かくれ山
      if (state === 'play' && order.mode !== 'not' && wants(b.type) && phase === 'wish') {
        c.strokeStyle = 'rgba(255,90,40,' + (0.65 + 0.35 * Math.sin(now * 7)) + ')'; c.lineWidth = 3.5;
        circle(c, b.x, b.y, r + 3.5); c.stroke();
      }
      if (b.type === 'fuku') { // 福袋の玉は、きらきら光る
        c.save(); c.translate(b.x, b.y); c.rotate(now * 1.5);
        c.fillStyle = 'rgba(255,190,30,' + (0.55 + 0.3 * Math.sin(now * 8)) + ')';
        for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.beginPath(); c.moveTo(r + 1, -5); c.lineTo(r + 9, 0); c.lineTo(r + 1, 5); c.fill(); }
        c.restore();
      }
      const v = Math.hypot(b.vx, b.vy) || 1, hang = state === 'play' && phase === 'wish' && !lid && b.grip > 0.04;
      const hd = Math.hypot(hx - b.x, hy - b.y) || 1; // 止まっている玉は、開いた穴のほうを気にする
      Art.ball(c, b.x + (hang ? rnd(-1.6, 1.6) : 0), b.y, r, b.type, { tilt: Math.sin(b.rot) * 0.55, scared: near || Math.abs(drum.w) > 6, stun: b.stun > 0, whirl: whirl ? now * 9 + b.bk : 0, sq: b.sq, sa: b.sa, blink: (now + b.bk) % 3.7 < 0.13, lx: v > 30 ? b.vx / v : lid ? 0 : (hx - b.x) / hd, ly: v > 30 ? b.vy / v : lid ? 0.4 : (hy - b.y) / hd });
      if (b.stun > 0 && b.stunM) { // 気絶中。黄色い輪がなくなると、起きる
        const q = clamp(b.stun / b.stunM, 0.01, 1), late = b.stun < 0.8 && Math.sin(now * 30) > 0;
        c.lineCap = 'round';
        c.strokeStyle = '#5a1216'; c.lineWidth = 7; circle(c, b.x, b.y, r + 7); c.stroke();
        c.strokeStyle = late ? '#ff6a4a' : '#ffe14a'; c.lineWidth = 4; c.beginPath(); c.arc(b.x, b.y, r + 7, -PI / 2, -PI / 2 + TAU * q); c.stroke();
        c.lineCap = 'butt';
        for (let i = 0; i < 3; i++) { const a = now * 5 + i * TAU / 3; text(c, '★', b.x + Math.cos(a) * 20, b.y - r - 9 + Math.sin(a) * 6, 13, '#ffe14a', { stroke: '#5a1216', sw: 3 }); }
      }
      if (near && state === 'play' && phase === 'wish') {
        if (wants(b.type)) { // 出番が近いと、ほほが赤くなる
          c.fillStyle = 'rgba(255,90,130,.75)'; for (const s of [-1, 1]) { circle(c, b.x + s * r * 0.7, b.y - r * 0.12, 3.2); c.fill(); }
        } else { // よばれていない玉は、冷や汗
          const q = (now * 2 + b.rot) % 1, d = q < 0 ? q + 1 : q;
          c.fillStyle = 'rgba(70,170,255,' + (1 - d) + ')'; circle(c, b.x + r * 0.85, b.y - r * 0.8 + d * 12, 3.4); c.fill();
        }
      }
      if (hang) { // ふんばり中。輪がなくなると落ちる
        if (coach()) cross(b.x, b.y, r * 0.55); // 練習中は落ちない。文字だと、となりの玉がかくれるので印だけ
        else { if (!night) hangRing(b, r); hangs.push(b); tags.push(['落ちる！', clamp(b.x, -115, 115), b.y - r - 11]); }
      }
      if (b.type === 'gold' && firstMt() && !banner && b.stun <= 0 && !lid) { // はじめての一等。つつけることを、玉の上で知らせる
        const q = now * 1.5 % 1;
        c.strokeStyle = 'rgba(214,32,42,' + (1 - q) + ')'; c.lineWidth = 4; circle(c, b.x, b.y, r + 5 + q * 17); c.stroke();
        if (!floats.length) tags.push([mousePC ? 'クリック！' : 'タップ！', clamp(b.x, -105, 105), b.y - r - 17 - Math.abs(Math.sin(now * 6)) * 5, '#d6202a']);
      }
      c.globalAlpha = 1;
      if (state === 'play' && phase === 'wish' && order.mode === 'not' && b.type === wish) cross(b.x, b.y, r * 0.72);
      if (stars.indexOf(b.type) >= 0) text(c, '★', b.x + 12, b.y - 13, 15 + Math.sin(now * 6 + b.x * 0.05) * 2, '#ff5fc0', { stroke: '#fff', sw: 4 }); // 化学反応が起きる玉
    }
    if (has('spring')) {
      for (let i = 0; i < balls.length; i++) for (let k = i + 1; k < balls.length; k++) {
        const p = balls[i], q = balls[k];
        if ((i + k) % 3 === 0 && Math.hypot(p.x - q.x, p.y - q.y) < 42) text(c, '♥', (p.x + q.x) / 2, (p.y + q.y) / 2 - 16 + Math.sin(now * 5 + i) * 3, 15, '#ff4f8f', { stroke: '#fff', sw: 3 });
      }
    }
    if (night) {
      c.save(); c.rotate(drum.ang); octPath(A + 2); c.clip(); c.rotate(-drum.ang);
      const l = Math.hypot(ptr.lx, ptr.ly), k = l > 125 ? 125 / l : 1, lx = ptr.lx * k, ly = ptr.ly * k;
      const g = c.createRadialGradient(lx, ly, 34, lx, ly, 82);
      g.addColorStop(0, 'rgba(255,240,150,.12)'); g.addColorStop(1, 'rgba(14,9,46,.94)');
      c.fillStyle = g; c.fillRect(-180, -180, 360, 360);
      c.restore();
      for (const b of balls) if (Math.hypot(b.x - lx, b.y - ly) > 62) Art.eyes(c, b.x, b.y - 8, 6, 3.4, 0, 0);
      for (const b of hangs) { Art.ball(c, b.x + rnd(-1.6, 1.6), b.y, b.r, b.type, { scared: true }); hangRing(b, b.r); } // 落ちそうな玉だけは、暗くても見える
    }
    for (const q of tags) text(c, q[0], q[1], q[2], 16 / DS, q[3] || '#1f5aa8', { stroke: '#fff', sw: 6 }); // 夜の暗さの下にかくれないように、あとから重ねる
    // ガラスのつや（回っても動かない）
    c.save(); c.rotate(drum.ang); octPath(A + 1); c.clip(); c.rotate(-drum.ang);
    const gl = c.createLinearGradient(-110, -130, 30, 50);
    gl.addColorStop(0, 'rgba(255,255,255,' + (night ? 0.08 : 0.3) + ')'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(-170, -170, 340, 340);
    c.strokeStyle = 'rgba(255,255,255,' + (night ? 0.25 : 0.6) + ')'; c.lineWidth = 8; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, A * 0.86, PI * 1.1, PI * 1.3); c.stroke();
    c.beginPath(); c.arc(0, 0, A * 0.86, PI * 1.36, PI * 1.38); c.stroke();
    c.lineCap = 'butt'; c.restore();
    // 外わくと穴
    c.save(); c.rotate(drum.ang);
    c.lineJoin = 'round';
    octPath(A + 6, gh + 2); c.strokeStyle = skin()[0]; c.lineWidth = 13; c.stroke();
    octPath(A + 6, gh + 2); c.strokeStyle = fever ? '#ffcf3d' : skin()[1]; c.lineWidth = 7; c.stroke();
    octPath(A + 7.5, gh + 2); c.strokeStyle = 'rgba(255,236,196,.55)'; c.lineWidth = 1.6; c.stroke(); // 木の光るふち
    c.fillStyle = '#ffcf3d';
    const hotRun = state === 'play' && combo >= 3; // 3連続からは、かざりが光る
    for (let i = 0; i < NS; i++) {
      const t = PI / NS + i * TAU / NS, q = (A + 6) / Math.cos(PI / NS);
      if (hotRun) c.fillStyle = 'hsl(' + Math.floor((now * 200 + i * 360 / NS) % 360) + ',95%,62%)';
      circle(c, Math.cos(t) * q, Math.sin(t) * q, hotRun ? 7 + Math.sin(now * 9 + i) * 1.5 : 5); c.fill();
    }
    c.fillStyle = al ? '#ffe14a' : '#ec4534';
    c.strokeStyle = '#fff'; c.lineWidth = 2;
    for (const s of [-1, 1]) { rr(c, A - 3, s * (gh + 5) - 5, CHUTE + 11, 10, 4); c.fill(); c.stroke(); }
    if (lid || lidK < 1) { // フタ。開くときは、ちょうつがいで外へぱかっと開く
      const q = lid ? 0 : 1 - (1 - lidK) * (1 - lidK);
      c.save(); c.globalAlpha = 1 - q * q; c.translate(A, -gh - 2); c.rotate(-q * 2.2);
      c.fillStyle = '#ec4534'; rr(c, 0, 0, 12, gh * 2 + 4, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(4, gh - 10, 3, 24);
      c.restore();
    }
    c.restore();
    const spd = Math.abs(drum.w);
    if (spd > 3.2 && !calm) { // 速く回すと、わくが風を切る
      c.save(); c.rotate(drum.ang); c.lineCap = 'round'; c.lineWidth = 4;
      c.strokeStyle = 'rgba(255,240,200,' + Math.min(0.6, (spd - 3.2) * 0.12) + ')';
      const s = drum.w > 0 ? -1 : 1, l = Math.min(0.6, spd * 0.06);
      for (let i = 0; i < NS; i++) { const a = PI / NS + i * TAU / NS; c.beginPath(); c.arc(0, 0, 171, a + s * 0.08, a + s * (0.08 + l), s < 0); c.stroke(); }
      c.restore();
    }
    // 「穴」の札（▼のそばでは、じゃまなので消す）
    const nearG = Math.abs(adiff(drum.ang, grav.ang)) < 0.34 && A > 120;
    if (!nearG && state !== 'over' && (state === 'title' || phase === 'wish' || phase === 'fever' || prep())) {
      const q = A + 38, tx = Math.cos(drum.ang) * q, ty = Math.sin(drum.ang) * q, shut = lid && state === 'play';
      c.fillStyle = shut ? '#6c5a58' : '#ffe14a'; c.strokeStyle = shut ? '#fff' : '#5a1216'; c.lineWidth = 2.5;
      circle(c, tx, ty, (shut ? 13.6 : 13 + Math.sin(now * 6) * 0.8) / DS); c.fill(); c.stroke();
      text(c, shut ? 'フタ' : '穴', tx, ty + 0.5, (shut ? 11.5 : 17) / DS, shut ? '#fff' : '#8f1d22');
    }
    // ねこの手
    if (paw) {
      const e = Math.sin(clamp(paw.t / 0.8, 0, 1) * PI), tip = 242 - e * 192;
      c.save(); c.scale(paw.side, 1); c.translate(tip, paw.y);
      c.fillStyle = '#9a6240'; rr(c, 0, -21, 260, 42, 21); c.fill();
      c.fillStyle = '#fff'; rr(c, -8, -25, 52, 50, 24); c.fill();
      c.fillStyle = '#ffa6ae'; circle(c, 22, 0, 9); c.fill();
      for (const q of [-13, 0, 13]) { circle(c, 3, q, 4.5); c.fill(); }
      c.restore();
    }
    c.restore();
  }

  function drawVerdict() { // 玉が出た瞬間の ○ と ×
    if (!verdict || verdict.t >= 0.3) return; // ガラポンが下がり始める（flying.t 0.55 ＝ 約0.3秒）前に、消し切る
    const t = verdict.t, out = clamp((t - 0.23) / 0.07, 0, 1), k = (1 + Math.max(0, 0.14 - t) * 3.6) * (1 - out * out), col = verdict.ok ? '#ec2f2a' : '#3b62a8';
    if (k < 0.05) return;
    c.save(); c.translate(CX, CY - 8); c.scale(k, k); // 薄れて消えると汚れのように見えるので、濃いまま、しゅっとちぢんで消える
    if (verdict.ok) {
      if (verdict.n > 2) for (let i = 0; i < 5; i++) { // 3連続からは、二重丸のまわりに花びらがついて「花丸」になる
        const a = i * TAU / 5 - PI / 2 + t * 0.8, x = Math.cos(a) * 84, y = Math.sin(a) * 84;
        for (const o of [['#fff', 17], [col, 9]]) { c.strokeStyle = o[0]; c.lineWidth = o[1]; c.beginPath(); c.arc(x, y, 36, a - 1.75, a + 1.75); c.stroke(); }
      }
      for (const o of [['#fff', 24], [col, 15]]) { c.strokeStyle = o[0]; c.lineWidth = o[1]; circle(c, 0, 0, 74); c.stroke(); }
    }
    else { c.save(); c.scale(3.4, 3.4); cross(0, 0, 15); c.restore(); }
    text(c, verdict.gold ? '一等！' : verdict.ok ? (verdict.n > 4 ? '神わざ！' : verdict.n > 3 ? 'さすが！' : verdict.n > 2 ? 'お見事！' : '当たり！') : 'ちがう！', 0, 0, 44, verdict.ok ? '#ffe14a' : '#fff', { stroke: verdict.ok ? '#a8161c' : '#22386b', sw: 11 });
    c.restore();
  }

  // 注文の吹き出しの小ささと、ふつうの大きさでいる残り秒数。bubW:小さいときの今の幅 bubWait:吹き出しを出す時刻（phaseT）
  let bubK = 0, bubHold = 4, bubW = 0, bubWait = 0, bubDrop = 0; // bubDrop:棚のふちへ下げている量
  const orderFirst = () => phase === 'wish' && bubWait > 0 && phaseT < bubWait + 0.5; // 帯のあと、注文の吹き出しがふくらむ間。矢印と下の案内は、これが終わってから出す
  // 連続・大放出メーター・お願い・差し入れの印は、お客さんが来てから約3秒だけ出す（1:出ている 0:しまった）。玉を出すと、また出る
  let infoK = 1, infoT = 0;
  function bubTick(dt) { // 玉が穴に近いときの声は、小さい吹き出しのまま中の文字を変えて出す（大きくすると、店がまたかくれるため）
    if (phase !== 'wish') { bubHold = coach() ? 2.6 : 2.2; bubWait = 0; } // 練習が終わったら、早めにたたんで町を見せる
    else if (banner && banner.hold) bubWait = phaseT + dt; // 「1日目」などの帯が先、注文は帯が消え切ってから。大きいものを2つ同時に出さない
    else bubHold -= dt;
    infoT = phase !== 'wish' || banner ? 0 : infoT + dt;
    if (phase !== 'fly') bubK += ((bubHold <= 0 && order.mode !== 'rush' ? 1 : 0) - bubK) * Math.min(1, dt * 10); // 玉が落ちた瞬間は、大きさをかえない（たたんだ吹き出しが、消える前に一瞬ふくらんでいた）
    infoK += ((infoT > 2.8 ? 0 : 1) - infoK) * Math.min(1, dt * 9);
  }
  // お客さんの格好。練習の1人目だけは、異変が起きなくても、届いた景品に合わせて着がえる（次の人は、異変がないのでふつうの格好）
  const wear = () => !effects.length && coach() && !served && town.length ? [town[town.length - 1].type] : effects;
  function drawSurf() { // 海が届いているときは、お客さんの足もとも水につかる
    const q = clamp(Art.seaRise(town, now, tide) / 60, 0, 1);
    if (q <= 0) return;
    const y = x => GROUND - 2 - 17 * q + Math.sin(x * 0.07 + now * 2.8) * 2.5;
    c.beginPath(); c.moveTo(-20, GROUND - 2);
    for (let x = -20; x <= LW + 20; x += 10) c.lineTo(x, y(x));
    c.lineTo(LW + 20, GROUND - 2); c.closePath(); c.fillStyle = 'rgba(38,120,215,.5)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath();
    for (let x = -20; x <= LW + 20; x += 10) c.lineTo(x, y(x));
    c.stroke();
  }
  let bubs = []; // いま出ている吹き出しの場所。この中には、粒や紙ふぶきをかかない
  function drawWish() {
    const ex = phase === 'wish' ? hope : 0, fx = phase === 'fever' || phase === 'after' ? [] : wear(), ps = Art.pose(fx, now);
    const walk = Math.abs(custX - 54) > 3 ? Math.abs(Math.sin(custX * 0.07)) * 9 : 0; // 来るときと帰るときは、ぴょこぴょこ歩く
    c.save();
    if (exitT > 0 && missT && !custGone) exitPose();
    if (!custGone) Art.customer(c, custX, GROUND - walk - (ex > 0 ? Math.abs(Math.sin(now * 10)) * 10 : 0) -Math.sin(custHop * 2 * PI) * 20, kind, ex < 0 ? 'sad' : mood, now, fx, lookFrom(custX, GROUND - 55));
    if (held && !custGone && phase !== 'fever' && phase !== 'after') Art.ball(c, custX + ps.lean * 104, GROUND - 107 - ps.lift - (mood === 'happy' ? Math.abs(Math.sin(now * 11 - 0.5)) * 18 : 0) - Math.sin(custHop * 2 * PI) * 30, 15, held, { ly: 0.5 }); // 頭にのせて持ち帰る
    c.restore();
    drawSurf();
    if (phase === 'fever' || phase === 'after') {
      const k = 1 + Math.max(0, Math.sin(now * 14)) * 0.05;
      const inn = phase === 'fever' ? clamp(phaseT / 0.5, 0, 1) : clamp((1.6 - phaseT) / 0.4, 0, 1);
      for (let i = 0; i < 6; i++) { // うわさを聞いて、かけつけた人たち
        const left = i < 3, x = left ? 26 + i * 42 : LW - 26 - (i - 3) * 42, hop = Math.abs(Math.sin(now * 8 + i * 1.3)) * 16;
        c.save(); c.translate(x + (1 - inn) * (left ? -170 : 170), GROUND - hop); c.scale(0.56, 0.56);
        Art.customer(c, 0, 0, (day * 5 + i * 5) % 12, 'happy', now + i, []);
        c.restore();
      }
      c.save(); c.translate(CX, GROUND - 34); c.scale(k, k);
      text(c, feverN + '個', 0, 0, 52, '#ffe14a', { stroke: '#b3202a', sw: 11 });
      c.restore();
      if (phase === 'fever' && !floats.length) text(c, 'あと' + (10 - feverN % 10) + '個で +' + (Math.floor(feverN / 10) + 1) * 100, CX, GROUND - 78, 15, '#fff', { stroke: '#5a1216', sw: 5, maxW: 170 }); // 次のボーナスまで
      return;
    }
    if (phase === 'clear' || phase === 'pick' || custGone || custX > 120 || exitT > 0) return;
    if (phase === 'react' && shopVoice) return; // 店の人が話す番
    if (phase === 'fly' && flying && flying.t > 0.3) return; // 玉が飛んでいる間は、注文をしまって町を見せる
    const slim = phase === 'react'; // 景品が届いた直後は、町が見えるように小さくする
    // 高さをおさえて棚のふちまで下げ、店の看板と屋根（届いた景品）が見えるようにする
    // しばらく待っていると、玉と品名だけの小さい吹き出しになる（z:0 ふつう → 1 小さい）。うしろの町が見える
    const z = slim ? 0 : bubK, L = (a, b) => a + (b - a) * z, sub = clamp(1 - z * 3, 0, 1);
    const m = order.mode, nm = wish === 'gold' ? '一等の' + MTS[mtNo()].n : PRIZES[wish].name, seq2 = m === 'seq' && !!wish2, pair = m === 'or' || seq2 || (m === 'two' && order.left > 1), tx0 = pair ? 84 : 64, tx1 = pair ? 62 : 38, tx = L(tx0, tx1);
    const s = m === 'seq' ? (seq2 ? nm + ' → ' + PRIZES[wish2].name : 'つぎは、' + nm) : m === 'or' ? nm + 'か' + PRIZES[wish2].name : m === 'two' ? (order.left > 1 ? nm + 'を2個' : nm + 'を、あと1個') : m === 'not' ? nm + ' 以外がほしい' : m === 'rush' ? '早く！ ' + nm + '！' : nm + 'がほしい';
    // 幅は文の長さに合わせる。短い注文のときは、右がわの店が見える
    const shout = !slim && z > 0.5 && ex !== 0, s1 = shout ? hopeLine : s, sc = ex > 0 ? '#d6202a' : '#1f5aa8'; // 小さい吹き出しのまま、声を出す
    const x = 104, w0 = slim ? Math.min(276, wishLine.length * 17 + 30) : L(clamp(Math.max(Art.textW(c, s, 21.5), Art.textW(c, wishLine, 13.5)) + tx0 + 18, tx0 + 164, 276), Math.min(276, Art.textW(c, s1, 17) + tx1 + 14)), h = slim ? 34 : L(44, 30);
    // 棚のふちまで下げて、めがね・テレビなどの品物を見せる。「穴」の札が下を通る間と、穴が上を向く海のときは、札をかくさない高さへもどす
    const hx = SX(Math.cos(drum.ang) * (A + 38)), hy = SY(Math.sin(drum.ang) * (A + 38));
    bubDrop += ((slim || has('sea') || (hy < GROUND + 26 && hx > x - 18 && hx < x + w0 + 18) ? 0 : 6) - bubDrop) * 0.2;
    const y = GROUND + 2 + bubDrop - h - (slim && effects[effects.length - 1] === 'hole' ? 46 : 0); // 穴は地面にあくので、吹き出しを上へよける
    bubW = slim || z < 0.97 ? w0 : bubW + (w0 - bubW) * 0.35; // 声に合わせて、幅がするっと変わる
    const w = bubW;
    const my = y + h / 2, th = L(9, 6);
    // お客さんが着いてから、口もとからぽんっとふくらむ（u:0〜1。行きすぎて、もどる）
    if (phase === 'wish' && phaseT < bubWait) return;
    const u = calm || phase === 'fly' ? 1 : clamp((phaseT - (slim ? 0.05 : Math.max(0.2, bubWait))) / 0.24, 0, 1), pk = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * (u - 1) * (u - 1);
    if (pk <= 0.02) return;
    bubs.push({ x, y, w, h });
    c.save(); c.translate(x - 13, my); c.scale(pk, pk); c.translate(13 - x, -my);
    c.fillStyle = '#fff'; c.strokeStyle = shout ? sc : '#4a2a1e'; c.lineWidth = 3;
    rr(c, x, y, w, h, L(14, 9)); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + 2, my - th + 1); c.lineTo(x - 13, my); c.lineTo(x + 2, my + th - 1); c.fill();
    c.beginPath(); c.moveTo(x, my - th); c.lineTo(x - 13, my); c.lineTo(x, my + th); c.stroke();
    if (slim) {
      text(c, wishLine, x + w / 2, my, 16, mood === 'happy' ? '#d6202a' : '#47566b', { maxW: w - 24 });
      c.restore();
      return;
    }
    const br = L(18, 12) + Math.sin(now * 5) * L(1.3, 0.7), up = m === 'rush' ? 2 : 0; // 急ぎの人の残り時間の帯に、文字がふれないように
    const bx = x + L(33, 20);
    if (pair) { Art.ball(c, x + L(25, 18), my, br * L(0.84, 0.95), wish, { ly: 0.3 }); Art.ball(c, x + L(59, 44), my, br * (seq2 ? 0.64 : L(0.84, 0.95)), m === 'or' || seq2 ? wish2 : wish, { ly: 0.3 }); }
    else Art.ball(c, bx, my, br, wish, { ly: 0.3 });
    if (m === 'not') cross(bx, my, L(14, 8));
    text(c, s1, x + tx, y + L(15.5, 16) - up / 2, L(21, 17), shout ? sc : '#2c1a14', { align: 'left', maxW: Math.max(20, w - tx - 10) });
    if (sub <= 0) { c.restore(); return; }
    c.globalAlpha = sub;
    text(c, ex ? hopeLine : wishLine, x + tx, y + 33.5 - up, ex ? 14.5 : 13.5, ex > 0 ? '#d6202a' : ex < 0 ? '#1f5aa8' : '#7a655b', { align: 'left', maxW: w - tx - 12 });
    if (m !== 'one') { // お客さんの性格の札
      const tk = learning() && !calm ? 1.06 + Math.sin(now * 9) * 0.06 : 1; // はじめての注文のときは、札が脈うって目をひく
      c.save(); c.translate(x + w - 56, y - 7); c.scale(tk, tk);
      c.fillStyle = m === 'not' ? '#6d4dcb' : m === 'rush' ? '#d6202a' : '#1f7a3b'; rr(c, -48, -10.5, 96, 21, 10); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      text(c, MODES[m].tag, 0, 0.5, 13, '#fff', { maxW: 86 });
      c.restore();
    }
    if (m === 'rush') {
      const q = clamp(order.wait / order.max, 0, 1);
      c.fillStyle = '#e6d8c8'; rr(c, x + 10, y + h - 5.5, w - 20, 4, 2); c.fill();
      c.fillStyle = q < 0.35 ? '#d6202a' : '#f2a63c'; rr(c, x + 10, y + h - 5.5, Math.max(1, (w - 20) * q), 4, 2); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
  }

  // 屋根の上の居場所。左の2軒は、お客さん・気球の札・ひもと重なるので使わない
  const ROOF_X = [0.68, 0.84, 0.52, 0.92, 0.59, 0.76];
  function drawResidents(ground) { // 居ついたお客さん（屋根の上）
    const s = 0.28 + 0.12 * Art.scaleOf(ground), live = state === 'play' || !!replay;
    (replay ? replay.res : residents).forEach((r, n) => {
      const t = now - r.born;
      if (t < 0 && live) return;
      const k = live ? clamp(t / 0.55, 0, 1) : 1, hop = hopT > 0 && k >= 1 ? Math.abs(Math.sin(hopT * 10 + n)) * 16 : 0;
      c.save();
      const rx = ROOF_X[r.i] || 0.68, x0 = r.x0 || 54, ry = Art.roofY(ground, Math.floor(rx * 5)) + 2, z = s + (1 - s) * (1 - k) * (1 - k);
      c.translate(x0 + (LW * rx - x0) * k, ground + (ry - ground) * k - Math.sin(k * PI) * 75 - hop); c.scale(z, z);
      if (k > 0 && k < 1) { c.translate(0, -45); c.rotate(k * TAU); c.translate(0, 45); } // 宙返り
      const tn = now + n * 1.7, ps = Art.pose(effects, tn), watch = state === 'play' && phase === 'wish' ? hope : 0; // 屋根の上から、玉の行方を見守る
      Art.customer(c, 0, 0, r.kind, k < 1 || hopT > 0 || phase === 'fever' || watch > 0 || (state === 'over' && (newBest || won || (photo && !replay))) ? 'happy' : watch < 0 ? 'sad' : 'wait', tn, effects, lookFrom(LW * rx, ry - 20));
      Art.ball(c, ps.lean * 104, -106 - ps.lift, 15, r.type, { ly: 0.4 });
      c.restore();
    });
  }
  // 町を歩く住民。町が育つとふえる。海がくれば、うきわで流れ、穴はとびこえ、重い景品が落ちると、はね上がる
  const HOLES = [0.42, 0.88, 0.66, 0.12];
  function drawWalkers(ground) {
    if (state === 'title' || (state === 'play' && (phase === 'fever' || phase === 'after'))) return; // タイトルでは、説明の箱から頭だけ出てしまうので出さない
    const rp =state === 'over' && photo ? replay : null, list = rp ? rp.town.filter(o => o.born <= now) : town;
    const ts = Art.scaleOf(ground), s = (0.28 + 0.12 * ts) * 0.86;
    let sea = 0, holes = 0;
    for (const o of list) {
      if (o.type === 'sea') sea++;
      else if (o.type === 'hole' && now - o.born > (o.show ? 1.6 : 0.5)) holes++;
    }
    const top = ground - Art.seaRise(list, now, rp ? 1 : tide) * ts * Art.SEA_FRONT; // 水面
    const fx = (state === 'title' || rp ? [] : effects).filter(k => k !== 'sea');
    if (sea) fx.push('sea');
    const n = Math.min(7, 2 + Math.floor((state === 'title' ? (lastTown ? lastTown.n : 5) : rp ? replayNo() : total) / 5));
    const scared = state === 'play' && phase === 'clear' && phaseT < 1.1;
    c.save();
    if (sea) { c.beginPath(); c.rect(-20, -200, LW + 40, top + 200 + 4 * s); c.clip(); } // 水の中の足は見えない
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? -1 : 1, u = (i * 137 + 60 + now * (13 + i * 7 % 12)) % (LW + 90), x = dir > 0 ? u - 45 : LW + 45 - u;
      let up = punch * (34 + i * 23 % 40);
      if (sea) up += Math.sin(now * 2.4 + i * 1.7) * 3 - 17 * s;
      else for (let k = 0; k < Math.min(4, holes); k++) { const d = Math.abs(x - LW * HOLES[k]) / 42; if (d < 1) up = Math.max(up, Math.cos(d * PI / 2) * 30); }
      c.save(); c.translate(x, top - up); c.scale(s * dir, s);
      c.rotate(Math.sin(now * (sea ? 2 : 9) + i * 2) * 0.07);
      Art.customer(c, 0, 0, (i * 5 + 2) % 12, scared ? 'sad' : hopT > 0 || (state === 'over' && (newBest || won)) ? 'happy' : 'wait', now + i * 1.3, fx);
      c.restore();
    }
    c.restore();
  }
  function drawFlag(cn, ground, lv, t) { // 「町」になると、やおやの屋根に町の旗があがる。がらは、届いた景品で変わる
    if (lv < 1) return;
    const s = state === 'over' && photo && ground > 420 ? 1.5 : 1, foot = Art.roofY(ground, 0) + 3, tight = ground < 300 && state !== 'play'; // 低い画面では、上の文字にかからない高さに
    const h = (tight ? 50 : 84) * s, fh = 30 * s, k = lv === 1 ? clamp(t / 0.9, 0, 1) : 1, x = 12;
    c.fillStyle = '#6e4a33'; c.fillRect(x - 1.5, foot - h, 3, h);
    c.fillStyle = '#ffcf3d'; circle(c, x, foot - h, 3.5); c.fill();
    Art.flag(c, x + 1.5, foot - fh - (h - fh - 4) * k, 46 * s, fh, cn, now);
  }
  function drawBalloon() { // 今日の一等を知らせるアドバルーン
    const fade = clamp(1 - (zm - 1) * 9, 0, 1) * clamp(1 - bigK * 1.1, 0, 1); // 町を拡大している間は、札が画面の外へ出てしまうので消しておく
    if (phase === 'clear' || phase === 'pick' || fade <= 0) return;
    c.globalAlpha = fade;
    const low = GROUND - cam < 345, nm = MTS[mtNo()].n, wide = low || nm.length > 3, s = low ? 0.72 : 1; // 空がせまい画面と、長い名前の山では、札を横向きにして字の大きさを守る
    const by = low ? 91 : 105, foot = Art.roofY(GROUND, 1), duck = duckK * clamp(foot - 6 - by - (wide ? 66 * s : 118), 12, 38); // お知らせの札が出ている間は、すっと下へよける（屋根にはのらない高さまで）
    Art.balloon(c, LW * 0.33, by + duck, foot, s,(wide ? '一等：' : '一等') + nm, now, has('wind') ? Math.sin(now * 0.95) * -0.9 : 0, wish === 'gold', wide);
    c.globalAlpha = 1;
  }
  function drawPick() { // 差し入れをえらぶ
    if (phase !== 'pick') return;
    const a = clamp(phaseT / 0.3, 0, 1);
    c.fillStyle = 'rgba(45,10,14,' + 0.84 * a + ')'; c.fillRect(-10, GROUND + 7, LW + 20, LH - GROUND);
    text(c, '商店街から差し入れ！ 1つえらぶ', CX, GROUND + 36, 21, '#ffe14a', { maxW: 350 });
    const nl = LVS[LVS.length - 2 - levelOf(total)]; // 1日の終わりに、育った町の名前を見せる
    c.save(); c.globalAlpha = a;
    const ny = LH < 704 ? 72 : 128; // 低い画面では、屋根の人の顔をかくさない高さに（メーターと差し入れの印は、この間は消してある）
    text(c, townName(), CX, ny, ny < 120 ? 28 : 34, '#fff', { stroke: '#1f5a8a', sw: 9, maxW: 340 });
    text(c, day + '日目、おしまい。' + (nl ? 'あと' + (nl[0] - total) + '個で「' + nl[1] + '」' : 'もう国です'), CX, ny + (ny < 120 ? 24 : 29), 15, '#1f3f5a', { stroke: '#fff', sw: 5, maxW: 340 });
    c.restore();
    if (LH >= 704) { // 今日とどいたもの（低い画面では、町がかくれるので出さない）
      const gs = Object.keys(dayGot), gp = Math.min(40, 320 / Math.max(1, gs.length));
      gs.forEach((k, i) => {
        const e = clamp((phaseT - 0.5 - i * 0.12) / 0.2, 0, 1), x = CX + (i - (gs.length - 1) / 2) * gp;
        if (e <= 0) return;
        Art.ball(c, x, 68 - Math.sin(e * PI) * 12, 14 * (0.3 + 0.7 * e), k, { ly: 0.5 });
        if (e >= 1) text(c, '×' + dayGot[k], x, 92, 13, '#1f3f5a', { stroke: '#fff', sw: 4 });
      });
    }
    choices.forEach((k, i) => {
      const p = PERKS[k], b = cardAt(i), e = clamp((phaseT - 0.08 - i * 0.09) / 0.28, 0, 1), on = pickSel === i;
      c.save(); c.translate((1 - e) * (1 - e) * (i % 2 ? -420 : 420), on ? Math.sin(now * 8) * 2 : 0);
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, b.x, b.y + 5, b.w, b.h, 16); c.fill();
      c.fillStyle = on ? '#fff3b8' : '#fff6e0'; rr(c, b.x, b.y, b.w, b.h, 16); c.fill();
      c.strokeStyle = on ? '#ffcf3d' : p.col; c.lineWidth = 4; c.stroke();
      c.fillStyle = p.col; circle(c, b.x + 46, b.y + 44, 28 + Math.sin(now * 4 + i) * 1.5); c.fill();
      text(c, p.k, b.x + 46, b.y + 46, 30, '#fff');
      text(c, p.n, b.x + 88, b.y + 31, 21, '#3a1d17', { align: 'left', maxW: p.max > 1 ? 190 : 240 });
      text(c, p.s, b.x + 88, b.y + 61, 14.5, '#7a5548', { align: 'left', maxW: 242 });
      if (p.max > 1) for (let q = 0; q < p.max; q++) { c.fillStyle = q < lvOf(k) ? p.col : '#dccab4'; circle(c, b.x + b.w - 18 - (p.max - 1 - q) * 14, b.y + 18, 5); c.fill(); }
      c.restore();
    });
  }
  function drawPerks() { // もっている差し入れ
    const show = (1 - duckK) * clamp(infoK, 0, 1); // お知らせの札が出ている間は、重なるのでしまう。効果は「準備中」の画面でも読める
    if (phase === 'pick' || cam > 20 || spot || show < 0.02) return;
    let x = LW - 16;
    for (const k of Object.keys(PERKS)) {
      const n = lvOf(k);
      if (!n) continue;
      const off = k === 'bun' && bunLeft <= 0;
      c.globalAlpha = (off ? 0.4 : 1) * show;
      c.fillStyle = PERKS[k].col; c.strokeStyle = '#fff'; c.lineWidth = 1.5; circle(c, x, 83, 11); c.fill(); c.stroke();
      text(c, PERKS[k].k, x, 83.5, 13, '#fff');
      if (n > 1) text(c, String(n), x + 8, 93, 12, '#fff', { stroke: '#3a1216', sw: 3 });
      c.globalAlpha = 1; x -= 25;
    }
  }

  function drawTalk() { // 店の人のひとこと
    if (!talk) return;
    const w = talk.s.length * 13.5 + 22, sx = clamp(ZX(LW * (talk.i + 0.5) / 5), 24, LW - 24), x = clamp(sx - w / 2, talk.i > 1 ? Math.min(176, LW - 6 - w) : 6, LW - 6 - w); // 右の3軒は、気球の札とひもをよける
    const y = Math.max(76, Math.min(ZY(Art.roofY(GROUND, talk.i)) - 34, GROUND - 118)), k = clamp(Math.min(talk.t * 8, ((talk.d || 2.4) - talk.t) * 6), 0, 1);
    bubs.push({ x, y, w, h: 27 });
    c.save(); c.globalAlpha = k; c.translate(0, (1 - k) * 8);
    c.fillStyle = '#fffbe8'; c.strokeStyle = '#4a2a1e'; c.lineWidth = 2;
    rr(c, x, y, w, 25, 10); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(sx - 6, y + 24); c.lineTo(sx, y + 33); c.lineTo(sx + 6, y + 24); c.fill(); c.stroke();
    text(c, talk.s, x + w / 2, y + 13, 13, '#3a1d17', { maxW: w - 14 });
    c.restore();
  }

  function muteBtn() {
    c.fillStyle = 'rgba(40,16,20,.6)'; circle(c, LW - 22, 26, 16); c.fill();
    c.fillStyle = '#fff'; c.fillRect(LW - 31, 22, 5, 8);
    c.beginPath(); c.moveTo(LW - 27, 22); c.lineTo(LW - 20, 16); c.lineTo(LW - 20, 36); c.lineTo(LW - 27, 30); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath();
    if (Sound.isMuted()) { c.moveTo(LW - 16, 22); c.lineTo(LW - 9, 30); c.moveTo(LW - 9, 22); c.lineTo(LW - 16, 30); }
    else c.arc(LW - 20, 26, 8, -0.8, 0.8);
    c.stroke();
  }

  function pauseBtn() {
    c.fillStyle = 'rgba(40,16,20,.6)'; circle(c, LW - 60, 26, 16); c.fill();
    c.fillStyle = '#fff'; c.fillRect(LW - 66, 19, 4.5, 14); c.fillRect(LW - 58.5, 19, 4.5, 14);
  }

  function drawHud() {
    c.fillStyle = 'rgba(40,16,20,.62)'; rr(c, 6, 8, LW - 90, 36, 12); c.fill();
    const low = time < 10;
    const warm = warmUp();
    const tp = tmPop, kick = tp ? Math.max(0, 0.3 - tp.t) * 22 : 0; // 時間がふえた・へった
    if (tp) text(c, (tp.v < 0 ? '−' : '+') + Math.abs(tp.v) + '秒', 13, 26, 16 + kick * 0.3, tp.v < 0 ? '#ff8a7a' : '#9dff9d', { align: 'left', maxW: 54 });
    else { // 幅のせまいスマホでも読めるように14px。時計の数字（左のはしは約72）にはかからない幅で
      const stop = warm || learning();
      text(c, stop ? '時計停止' : '閉店まで', 12, low || stop ? 18.5 : 26, 14, '#ffdfae', { align: 'left', maxW: 57 });
      if (stop) text(c, warm ? '練習中' : '読む時間', 12, 34.5, 14, '#9dff9d', { align: 'left', maxW: 57 });
      else if (low) text(c, '点2倍！', 12, 34.5, 14, '#ffe14a', { align: 'left', maxW: 57 });
    }
    text(c, String(Math.ceil(time)), 91, 26, (low ? 25 + Math.sin(now * 12) * 2 : 23) + kick * 0.4, tp ? (tp.v < 0 ? '#ff8a7a' : '#9dff9d') : low ? '#ff8a6a' : '#fff');
    text(c, day + '日目', 116, 18, 14, '#ffe14a', { align: 'left', maxW: 62 });
    for (let i = 0; i <= quota; i++) {
      const x = 120 + i * 11; // 時計の数字からはなす（近いと、小数点に見える）
      if (i === quota) { text(c, '山', x + 3, 34, served >= quota ? 14 + Math.sin(now * 6) * 1.5 : 13, served >= quota ? '#ffe14a' : '#e6c8c4'); continue; }
      c.fillStyle = i < served ? '#ffe14a' : i === served ? '#fff' : 'rgba(255,255,255,.3)';
      circle(c, x, 34, 3.6); c.fill();
    }
    const up1 = score - dispScore > 1; // 点は、くるくる回って上がる
    text(c, Math.round(dispScore).toLocaleString('ja-JP') + '点', LW - 94, 26, up1 ? 21 : 18, up1 || bestTold ? '#ffe14a' : '#fff', { align: 'right', maxW: Math.min(112, 164 - quota * 11) }); // 進みぐあいの丸にかからない幅で
    if (low && !warm && phase === 'wish') { // 閉店まぎわは、画面のふちが赤く脈うつ
      const q = 0.25 + 0.3 * Math.abs(Math.sin(now * (time < 5 ? 8 : 5)));
      for (let i = 0; i < 3; i++) { c.strokeStyle = 'rgba(255,50,30,' + q / (i + 1) + ')'; c.lineWidth = 6; c.strokeRect(3 + i * 6, 3 + i * 6, LW - 6 - i * 12, LH - 6 - i * 12); }
    }
    const hk = clamp(1 - cam / 40, 0, 1); // 町を大きく見せている間は、連続・メーター・お願いの札をしまう
    if (phase === 'pick' || hk <= 0 || spot) return;
    c.globalAlpha = hk;
    // 連続で当てると点がふえることを、次の倍率で見せる（一等・急ぎ・順番どおりは計算がちがうので、回数だけ）
    const nextX = !task && wish !== 'gold' && order.mode !== 'rush' && order.mode !== 'seq' && phase === 'wish' ? '！ 次は点' + Math.min(5, combo + 1) + '倍' : '的中';
    const ik = hk * clamp(infoK, 0, 1); // お客さんが来て少したつと消して、画面をすっきりさせる
    const ck = quiet() && served === 2 && phase === 'wish' ? 0 : ik * clamp(1 - hushK, 0, 1); // 本番の1人目は、注文と穴の案内だけにする。お知らせの札と同時にも出さない
    c.globalAlpha = ck;
    if (combo > 1 && !coach() && ck > 0.01) text(c, combo + '連続' + nextX, LW - 8, 58, 14 + Math.min(4, combo - 2) + Math.max(0, 0.35 - (now - comboAt)) * 26,'#ffe14a', { align: 'right', stroke: '#5a1216', sw: 4, maxW: task ? 80 : 150 }); // お願いの札にかからない幅で
    c.globalAlpha = hk;
    // 大放出メーター
    if (phase !== 'fever' && phase !== 'after' && (!quiet() || (!coach() && gauge >= feverNeed() - 1))) { // はじめての人の1日目は、あと1回になってから出す
      const full = gauge >= feverNeed(), left = feverNeed() - gauge;
      if (!full && left > 1) c.globalAlpha = ik; // あと1回のときだけは、ずっと見せてわくわくさせる
      c.fillStyle = full ? '#d6202a' : 'rgba(40,16,20,.62)'; rr(c, 6, 48, 142, 22, 11); c.fill();
      if (!full && gauge > 0) { c.fillStyle = left === 1 && Math.sin(now * 5) > 0 ? '#b3202a' : '#c9661a'; rr(c, 8, 50, 138 * gauge / feverNeed(), 18, 9); c.fill(); } // たまった分だけ帯がのびる。あと1回になると色が脈うつ
      text(c, full ? '大放出、確定！' : left === 1 ? '次の当たりで大放出！' : 'あと' + left + '回当てると大放出', 77, 59.5, 13, full ? '#ffe14a' : '#fff', { maxW: 132 });
      c.globalAlpha = ik; // お願いの札も、少したつとしまう。次のお客さんで、また出る
      if (task && c.globalAlpha > 0.01) { // 町内会のお願い
        c.fillStyle = task.done ? '#1f7a3b' : 'rgba(40,16,20,.55)'; rr(c, 153, 48, 146, 22, 11); c.fill();
        text(c, task.done ? 'お願い達成！' : 'お願い：' + task.h + ' ' + task.n + '/' + task.need, 226, 59.5, 13, task.done ? '#ffe14a' : '#fff', { maxW: 134 });
      }
    }
    c.globalAlpha = 1;
  }
  function drawNews() { // お知らせの札。うしろの気球や月と混ざらないように、地の色をつける
    if (!news || phase === 'pick') return; // 差し入れの画面では、町の名前と重なるので出さない
    const a = clamp(Math.min(news.t * 5, (2.6 - news.t) * 4), 0, 1);
    if (a <= 0) return;
    const w = Math.min(LW - 20, Art.textW(c, news.s, 18) + 34);
    c.save(); c.globalAlpha = a; c.translate(CX, 92 - (1 - a) * 10);
    c.fillStyle = '#1f5a8a'; rr(c, -w / 2, -17, w, 34, 17); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    text(c, news.s, 0, 1, 18, '#fff', { maxW: w - 24 });
    c.restore();
  }

  // 町を大きく見せている間の「海がきた！」などの帯は、ガラポンの中の、玉がいないほうへ寄せる。玉がずっと見えるので、操作する場所が消えたように見えない
  let bandK = 0;
  const bandOff = () => !!banner && phase === 'react' && cine;
  function orderHint() { // くせのある注文の案内。ふつうの注文のときは空
    const m = order.mode, a = '「' + PRIZES[wish].k + '」', b = wish2 ? '「' + PRIZES[wish2].k + '」' : '';
    if (m === 'not') return a + '以外なら、どれでも当たり。' + mark() + ' へ';
    if (m === 'or' && b) return '穴を ' + mark() + ' へ。' + a + 'か' + b + 'を出せ';
    if (m === 'rush') return '急いで' + a + 'を出せ！ 待たせすぎると帰る';
    if (m === 'seq' && b) return 'まず' + a + '、次に' + b + 'の順で出せ';
    if (m === 'two') return '穴を ' + mark() + ' へ。' + a + 'を' + (order.left > 1 ? '1個ずつ、2回出せ' : '、あと1個');
    return '';
  }
  function drawHint() {
    if (bandOff() && mood !== 'sad' && !canSkip()) return; // 帯を読んでいる間は、同じ意味の案内を出さない。まちがえたときは、へった秒数を伝える
    if ((banner && banner.hold && phase === 'wish') || orderFirst()) return; // 「1日目」「ここから本番！」「一等」の帯と、そのあとの注文が出る間も、出さない
    let s, col = '#ffe7c2';
    if (phase === 'after') s = '次のお客さんが来ます';
    else if (phase === 'pick') {
      const q = ['効果は、閉店までずっと続く', '的中でふえる時間は、日ごとに少しずつへる'];
      if (mousePC) q.unshift('クリックか、← → でえらんでスペースで決定');
      s = q[Math.floor(phaseT / 3) % q.length];
    }
    else if (canSkipMt()) s = day + '日目、おしまい。' + (mousePC ? '町をクリック' : '町をタップ') + 'で、つぎへ';
    else if (phase === 'clear') s = phaseT < 1.1 ? '町に、山がとどきます' : day + '日目、おしまい。山が、とどきました';
    else if (phase === 'fever') { s = 'フタ開けっぱなし！ 穴を ▼ に向けて、ぜんぶ出せ'; col = '#ffe14a'; }
    else if (phase === 'fly') s = '町へ、おとどけ中…';
    else if (phase === 'react') {
      if (canSkip() && !(mood === 'sad' && phaseT < 1.8)) s = mousePC ? '町をクリックかスペースで、つぎへ' : '町をタップで、つぎへ';
      else if (mood === 'sad' && !walkout && phaseT < 1.2) { s = 'ちがう玉だった。' + missTime() + '秒へった' + (lostRun ? '。連続も切れた' : ''); col = '#ffb3a3'; } // 何が起きたかを、先に伝える
      else if (walkout && phaseT < 1) { s = 'お客さんが、帰ってしまった。' + (lostRun ? '連続も切れた' : '次の人へ'); col = '#ffb3a3'; } // すぐ次の案内にかわると、何が起きたか分からない
      else if (!prep() || cine) s = gauge >= feverNeed() && !again ? 'このあと、大放出！' : walkout ? 'お客さんが、帰ってしまった' : '町に、とどきました';
      else { s = Math.abs(adiff(drum.ang, grav.ang)) > openAng() ? 'よし！ 次は、すぐにフタが開く' : '今のうちに、穴を緑の線まで回しておこう'; col = '#9dff9d'; }
    }
    else if (onlyTaps()) { s = (mousePC ? 'ボタンを押したまま' : '指をつけたまま') + '、ガラポンをぐるぐる回す'; col = '#ffe14a'; }
    else if (learning() && orderHint()) { s = orderHint(); col = '#ffe14a'; } // はじめての注文は、フタの案内より先に、何をすればいいかを伝える
    else if (lid && Math.abs(adiff(drum.ang, grav.ang)) > openAng()) { s = 'よし！ フタが開く'; col = '#9dff9d'; } // もう着いているのに「緑の線まで回す」と言わない
    else if (aimTold && quiet() && wish !== 'gold' && order.mode === 'one' && !has('sea') && (lid || ((coach() || (dangerT <= 0 && openT <= 7)) && Math.abs(adiff(drum.ang, grav.ang)) >= 0.2))) return; // はじめての人の1日目は、ガラポンの中の案内だけを読めばいいように、下の帯をしまう。落ちそうなとき・手こずっているとき・穴が合ったとき・山・海・くせのある注文では、今までどおり出す
    else if (lid && aimTold) s = '次に、' + (wish === 'gold' ? '「山」をつついて ' + mark() + ' へ' : mark() + ' で' + wishWho() + 'を' + (has('sea') ? '出す' : '落とす')); // ガラポンの中に「まず、緑の線まで回す」と出ているので、ここではその次にすることだけを、短く伝える
    else if (lid) { s = '穴を緑の線まで回すと、フタが開く'; col = '#9dff9d'; }
    else if (dangerT > 0 && day < 3 && !coach()) { s = 'ちがう玉は、回すか' + (mousePC ? 'クリック' : 'タップ') + 'で逃がせる'; col = '#8fe8ff'; }
    else if (day === 1 && rookie && served < 3 && Math.abs(adiff(drum.ang, grav.ang)) < 0.2) { s = 'そのまま！ 少しゆすると「' + PRIZES[wish].k + '」が寄ってくる'; col = '#ffe14a'; } // もう合っているのに「合わせて」と言わない
    else if (wish !== 'gold' && openT > 7 && !coach() && Math.floor(now / 2.5) % 2) { s = (mousePC ? 'ほしい玉をクリックすると、' : 'ほしい玉をタップすると、') + 'はねて動く'; col = '#ffe14a'; } // 手こずっているとき
    else if (wish === 'gold' && dizzy()) { s = '気絶中！ いまのうちに、「山」を ' + mark() + ' へ'; col = '#ffe14a'; } // つつくのが効いたと、すぐ分かるように
    else if (wish === 'gold' && !mousePC && openT > 6 && Math.floor(now / 3) % 3 === 2) s = '回しながら、もう1本の指でもつつける';
    else if (wish === 'gold') s = Math.floor(now / 3) % 2 ? MTS[mtNo()].s : (mousePC ? '「山」をクリックかスペースで気絶させて、' : '「山」をタップで気絶させて、') + mark() + ' へ';
    else if (orderHint()) s = orderHint();
    else if (aimTold) s = '「' + PRIZES[wish].k + '」だけ、' + (has('sea') ? '出す' : '落とす'); // ガラポンの中に「穴を ▼ まで回す」と出ているので、くり返さない
    else s = has('sea') ? '穴を上の ▲ に合わせて「' + PRIZES[wish].k + '」だけ出せ' : '穴を ▼ に合わせて「' + PRIZES[wish].k + '」だけ落とせ';
    c.fillStyle = 'rgba(50,12,16,.82)'; rr(c, 14, LH - 27, LW - 28, 23, 11); c.fill();
    text(c, s, CX, LH - 15, 15.5, col, { maxW: LW - 50 });
  }

  const tagA = [1, 1, 1]; // 異変の札の濃さ
  function drawEffects() { // いま起きている異変の札。案内の帯とは別に出す
    if (state !== 'play' || (phase !== 'wish' && phase !== 'fly' && phase !== 'react')) return;
    // 「穴」の札と、▼の場所。異変の札の前を通るときは、札のほうをうすくする（海と台風が同時のときなど）
    const spots = [[drum.ang, A + 38], [grav.ang, 180]].map(q => [SX(Math.cos(q[0]) * q[1]), SY(Math.sin(q[0]) * q[1])]);
    effects.forEach((e, i) => {
      // のれんの左上・右上のすみ。穴の札や矢印が、あまり通らない場所に置く（3つ目だけ左下）
      const p = PRIZES[e], w = 98, x = i === 1 ? LW - 6 - w : 6, y = i < 2 ? GROUND + 12 : LH - 52;
      const near = spots.some(q => q[0] > x - 15 && q[0] < x + w + 15 && q[1] > y - 15 && q[1] < y + 37);
      tagA[i] += ((near ? 0.2 : 1) - tagA[i]) * 0.2;
      c.globalAlpha = tagA[i];
      c.fillStyle = p.col; c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, x, y, w, 22, 7); c.fill(); c.stroke();
      text(c, p.k + '：' + p.rule, x + w / 2, y + 11.5, 13.5, p.ink, { maxW: w - 8 });
      c.globalAlpha = 1;
    });
  }

  function drawBanner() {
    const to = bandOff() ? 1 : 0;
    bandK = !banner || banner.t < 0.05 ? to : bandK + (to - bandK) * 0.25;
    if (!banner) return;
    const t = banner.t, a = Math.min(1, t * 7), k = 1 + Math.max(0, 0.2 - t) * 2.5;
    const out = clamp(1 - (banner.dur - t) / 0.16, 0, 1), fold = 1 - out * out; // 薄れて消えると、読めない文字がガラポンの中に残って見える。濃いまま、上下にしゅっと閉じて消える
    if (fold < 0.04) return;
    // 「1日目」や「一等」の帯（hold）も、玉と穴の札にかからない高さに出す。始まった瞬間から、ねらう玉が見える
    const sea = has('sea'), my0 = Math.min(CY + (banner.hold ? (sea ? 62 : -62) * DS : 0), LH - 82), my = my0 + (Math.min(CY + (sea ? 62 : -84) * DS, LH - 76) - my0) * bandK; // 海の間は玉が上に浮くので、帯は下。ふだんは上
    // 届いたあとは帯を細くして、次の準備のじゃまをしない。見出しは、帯がちぢみきるまで、いっしょに小さくうすくなる
    const thin = phase === 'react' ? clamp((t - (brisk ? 0.55 : 0.8)) / 0.16, 0, 1) : 0, // もう見た景品のときは、早めに細くして、次の準備をさせる
      hh = 42 - 26 * thin, ln = 3 - thin;
    const ty = clamp(CY + (sea ? 70 : -104) * DS * Math.min(1, A / 140), GROUND + 27, LH - 46); // 玉がたまっていないほうへよける。棚とお客さんの吹き出し、下の案内にはかからない高さまで
    c.save(); c.globalAlpha = clamp(a, 0, 1); c.translate(CX, my + (ty - my) * thin); c.scale(k, k * fold); // 閉じるときも、その場の高さで閉じる
    c.fillStyle = 'rgba(45,12,16,' + (0.86 - 0.2 * thin) + ')'; c.fillRect(-LW, -hh, LW * 2, hh * 2);
    c.fillStyle = '#ffcf3d'; c.fillRect(-LW, -hh, LW * 2, ln); c.fillRect(-LW, hh - ln, LW * 2, ln);
    text(c, banner.sub, 0, 23 - 22 * thin, 16, '#fff', { maxW: 360 });
    if (thin < 1) { c.globalAlpha *= 1 - thin; text(c, banner.big, 0, -10 - 2 * thin, 34 - 16 * thin, '#ffe14a', { maxW: 350 }); }
    c.restore();
  }

  // タイトルの説明の箱。下のはしはガラポンのいちばん高い角（GROUND + 21 * DS）まで。titleTop は、地面から箱の上のはしまでの高さ
  const TBOX = 46, titleTop = () => TBOX - 21 * DS;
  function drawTitle() {
    const y = clamp(GROUND * 0.25, 74, 100);
    // 題名の字が、左から順にはねる。「山」だけ高くとぶ。ふちを先に全部かいて、となりの字にかぶらないようにする
    const name = '福引き一等、山。', sz = 43 * Math.min(1, 366 / Math.max(1, Art.textW(c, name, 43)));
    let px = CX - Art.textW(c, name, sz) / 2;
    const ls = Array.from(name).map((q, i) => {
      const w = Art.textW(c, q, sz), u = (now % 2.8 - 0.5 - i * 0.07) / 0.42, o = { q, x: px + w / 2, y: y - (u > 0 && u < 1 && !calm ? Math.sin(u * PI) * (q === '山' ? 17 : 8) : 0) };
      px += w;
      return o;
    });
    for (const o of ls) text(c, o.q, o.x, o.y, sz, '#fff', { stroke: '#b3202a', sw: 11 });
    for (const o of ls) text(c, o.q, o.x, o.y, sz, o.q === '山' ? '#ffe14a' : '#fff');
    text(c, '当たった景品が、町にほんとに届く', CX, y + 36, 15, '#5a1216', { stroke: '#fff', sw: 4 });
    if (lastTown) text(c, '前回の町「' + townName(lastTown.cn, lastTown.n) + '」', CX, y + 62, 16, '#fff', { stroke: '#1f5a8a', sw: 6, maxW: 340 });
    // 説明は2行だけにして、店の前の棚にかける。ガラポンは上のはしまで全部見せ、回す向きの矢印をそえる
    const by = GROUND - titleTop(), ar = 121 * DS, a1 = PI * 1.9 + Math.sin(now * 3) * 0.07;
    for (const o of [['#fff', 15, 5], ['#ec4534', 8, 0]]) {
      c.strokeStyle = c.fillStyle = o[0]; c.lineWidth = o[1]; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.arc(CX, CY, ar, PI * 1.14, a1); c.stroke();
      c.save(); c.translate(CX, CY); c.rotate(a1); c.translate(ar, 0);
      c.beginPath(); c.moveTo(-14, -2); c.lineTo(14, -2); c.lineTo(0, 19); c.closePath(); c.fill();
      if (o[2]) { c.lineWidth = o[2] + 2; c.stroke(); }
      c.restore(); c.lineCap = 'butt';
    }
    c.fillStyle = 'rgba(255,255,255,.96)'; rr(c, 30, by, LW - 60, TBOX, 11); c.fill();
    c.strokeStyle = '#b3202a'; c.lineWidth = 2.5; c.stroke();
    ['① ぐるぐる回して、穴を ▼ へ運ぶ', '② お客さんのほしい玉だけ、時間内に落とす'].forEach((q, i) => text(c, q, 43, by + 13.5 + i * 20, 15.5, '#3a1d17', { align: 'left', maxW: LW - 86 }));
    const s = 1 + Math.sin(now * 5) * 0.04;
    c.save(); c.translate(CX, CY - 24 * DS); c.scale(s, s);
    c.fillStyle = '#b3202a'; rr(c, -84, -24, 168, 48, 24); c.fill(); c.strokeStyle = '#ffe14a'; c.lineWidth = 4; c.stroke();
    text(c, 'さわって開店', 0, 1, 23, '#fff', { maxW: 146 }); c.restore();
    const pc = mousePC ? 'ドラッグか ← → で回す・スペースでつつく・Escで休む' : '', hi = best ? '最高 ' + best.toLocaleString('ja-JP') + '点' : '';
    if (pc || hi) text(c, pc && hi ? (Math.floor(now / 3) % 2 ? hi : pc) : pc + hi, CX, LH - 13, 15, '#ffe14a', { maxW: LW - 24 });
  }

  function drawSpinGuide() { // 最初だけ、指の動きを見せる
    if (day !== 1 || !rookie || served > 0 || usedSpin > 4 || showing || banner || phase !== 'wish' || orderFirst()) return;
    const a = aimS * (now * 2.2 % TAU), r = 108;
    c.save(); c.translate(CX, CY); c.scale(DS, DS);
    c.strokeStyle = 'rgba(214,32,42,.6)'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.arc(0, 0, r, a - aimS * 1.7, a, aimS < 0); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#fff'; c.strokeStyle = '#d6202a'; c.lineWidth = 4; circle(c, Math.cos(a) * r, Math.sin(a) * r, 15); c.fill(); c.stroke();
    text(c, onlyTaps() ? '押したまま回す' : 'ぐるぐる', 0, 0, onlyTaps() ? 23 : 26, '#d6202a', { stroke: '#fff', sw: 6, maxW: 176 });
    c.restore();
  }

  let aimTold = false; // ガラポンの中に、回し方の案内が出ている（下の案内は、ちがうことを言う）
  const wishWho = () => '「' + PRIZES[wish].k + '」' + (order.mode === 'not' ? '以外' : order.mode === 'or' ? 'か「' + PRIZES[wish2].k + '」' : '');
  function drawAim() { // 1日目の3人目までと、最初の的中が出るまで。穴をどこへ運ぶか、大きな矢印で見せる
    stepBack *= 0.85; aimTold = false;
    if (!rookie || banner || phase !== 'wish' || orderFirst() || (!firstMt() && (day !== 1 || (served > 2 && hits > 0)) && (upOk || !has('sea')))) return; // はじめて穴が上になるときと、はじめての山のときも出す
    const tapMt = wish === 'gold' && !lid && !dizzy(); // 山は、先につついて気絶させる。矢印は、気絶してから出す
    const d =adiff(grav.ang, drum.ang), ad = Math.abs(d);
    let go; // 回す量
    if (lid) { // 緑の線のはしまで
      if (ad > 0.3) aimS = -Math.sign(d);
      go = openAng() + 0.12 + (Math.sign(d) === aimS ? ad : -ad); // ▼を通りこして回るときは、そのぶん長い。矢印の先が、かならず緑の線にとどく
    } else { // ▼まで
      if (ad < 2.5) aimS = Math.sign(d) || 1;
      go = Math.sign(d) === aimS ? ad : TAU - ad;
    }
    const s = aimS, a0 = drum.ang + s * 0.15, len = tapMt ? 0 : go - 0.33;
    c.save(); c.translate(CX, CY);
    if (len > 0.12) {
      const a1 = a0 + s * len, R = 180, u = ((s * (0.6 - a0)) % TAU + TAU) % TAU;
      if (u < len + 0.2 || u > TAU - 0.15) stepBack += 0.15; // 矢印が店長の頭にかかる
      c.save(); c.scale(DS, DS); // 矢印はガラポンに合わせて縮む。文字は縮めない
      for (const o of [['#5a1216', 15, 3], [lid ? '#7df08c' : '#ffe14a', 9, 0]]) {
        c.strokeStyle = c.fillStyle = o[0]; c.lineWidth = o[1]; c.lineJoin = 'round';
        c.beginPath(); c.arc(0, 0, R, a0, a1, s < 0); c.stroke();
        c.save(); c.rotate(a1); c.translate(R, 0); c.scale(1, s);
        c.beginPath(); c.moveTo(-11, -2); c.lineTo(11, -2); c.lineTo(0, 15); c.closePath(); c.fill();
        if (o[2]) { c.lineWidth = o[2] * 2; c.stroke(); }
        c.restore();
      }
      c.fillStyle = '#d6202a'; // 帯の中を流れる点
      for (let a = (now * 0.9) % 0.3; a < len; a += 0.3) { circle(c, Math.cos(a0 + s * a) * R, Math.sin(a0 + s * a) * R, 3); c.fill(); }
      c.restore();
    }
    if (showing) text(c, '店長が、お手本を見せています', 0, has('sea') ? 20 : -72, 15, '#5a3a30', { stroke: '#fff', sw: 5, maxW: 240 });
    if ((usedSpin > 4 || served > 0 || showing) && dramaT <= 0 && !(lid && ad > openAng())) { // 「出るか…！？」が出ている間は、重なるので消す。もう緑の線に着いていて、フタが開くのを待つ一瞬も出さない
      aimTold = true;
      const who = wishWho(), flip = has('sea') ? 1 : -1, close = !lid && len <= 0.12 && ad > 0.19; // もう少しで▼
      text(c, lid ? (len > 0.12 ? 'まず、緑の線まで回す' : 'あと少し！ 緑の線まで') : tapMt ? '「山」を' + (mousePC ? 'クリック' : 'タップ') + 'で気絶させる' : len > 0.12 ? (wish === 'gold' ? 'いま！ ' : '') + (flip > 0 ? '穴を、上の ▲ まで回す' : '穴を ▼ まで回す') : close ? 'あと少し！ ' + mark() + ' にぴったり' : who + 'が' + (flip > 0 ? '出る' : '落ちる') + 'まで待つ', 0, flip * 46, 21, lid ? '#1f7a3b' : '#d6202a', { stroke: '#fff', sw: 7, maxW: 250 });
    }
    c.restore();
  }

  const btn = { x: 26, y: 0, w: 214, h: 56 }, btn2 = { x: 250, y: 0, w: 114, h: 56 };
  const READY = 1.1; // 結果が出てから、ボタンがきくまでの秒。閉店まぎわに連打していても、結果を見ないまま始まらない（それまではボタンがうすい）
  const RANKS = [[0, 'うちわを配る係'], [300, '玉ひろい係'], [1200, 'かね鳴らし係'], [3500, '福引き名人'], [7000, '伝説のガラポン師'], [12000, '町を山脈にした人'], [20000, '福引きで国をつくった人']];
  const rankNo = () => { let i = 0; while (i + 1 < RANKS.length && score >= RANKS[i + 1][0]) i++; return i; };
  const rank = () => RANKS[rankNo()][1];
  function drawOverButtons(y) {
    btn.y = btn2.y = y;
    for (const o of [[btn, '#8f1d22', '#ec4534', 'もう一回、開店', 22], [btn2, '#1a4a78', '#2f7fc4', ['町の案内', '町の年表', '結果へ'][guide], 18]]) {
      const b = o[0], z = b === btn ? 1 + Math.sin(now * 4) * 0.018 : 1, mx = b.x + b.w / 2, my = b.y + b.h / 2;
      c.save(); c.globalAlpha = 0.45 + 0.55 * clamp((overT() - READY + 0.2) / 0.2, 0, 1);
      c.translate(mx, my); c.scale(z, z); c.translate(-mx, -my); // 「もう一回」は、ゆっくり息をする
      c.fillStyle = o[1]; rr(c, b.x, b.y + 5, b.w, b.h, 24); c.fill();
      c.fillStyle = o[2]; rr(c, b.x, b.y, b.w, b.h, 24); c.fill();
      text(c, o[3], b.x + b.w / 2, b.y + 29, o[4], '#fff', { maxW: b.w - 18 });
      c.restore();
    }
  }
  function drawGuide(y) { // できた町の観光案内
    const ks = Object.keys(counts).sort((a, b) => counts[b] - counts[a]), top = ks[0], sky = ks.slice(0, 3).map(k => GUIDE.sky[k]);
    const mts = town.filter(t => t.type === 'gold').map(t => MTS[t.v || 0].n).filter((n, i, a) => a.indexOf(n) === i);
    const last = reacts.length ? REACTS[reacts[reacts.length - 1].key].n : '';
    const rows = [
      ['人口', 12 + hits * 3 + '人' + (residents.length ? '（屋根に' + residents.length + '人）' : '') +(counts.cat ? '・巨大ねこ' + counts.cat + '匹' : '')],
      ['天気', !top ? 'はれ。何も起きていない' : sky[0] + (sky[1] ? 'のち' + sky[1] : '') + (sky[2] ? '、ところにより' + sky[2] : '')],
      ['名物', last ? last + '（毎日やっています）' : top ? PRIZES[top].name + 'まんじゅう' : 'まだない'],
      ['名所', mts.length > 4 ? mts.slice(-3).join('・') + '、ほか' + (mts.length - 3) + 'つ' : mts.length ? mts.join('・') : 'なし。山がほしい'],
      ['悩み', top ? GUIDE.woe[top] : 'とくにない。それが悩み']
    ];
    text(c, '〜 町の案内 〜', CX, y + 30, 20, '#1f5a8a');
    for (const fx of [44, LW - 84]) Art.flag(c, fx, y + 16, 40, 26, counts, now); // 町の旗
    rows.forEach((r, i) => {
      const yy = y + 68 + i * 42;
      if (i % 2 === 0) { c.fillStyle = 'rgba(80,150,200,.12)'; c.fillRect(22, yy - 20, LW - 44, 40); }
      c.fillStyle = '#2f7fc4'; rr(c, 30, yy - 13, 52, 26, 8); c.fill();
      text(c, r[0], 56, yy + 1, 15, '#fff');
      text(c, r[1], 94, yy + 1, 17, '#3a1d17', { align: 'left', maxW: 262 });
    });
    text(c, score.toLocaleString('ja-JP') + '点・的中' + hits + '・最大' + maxCombo + '連続・早業' + quicks + (tasksDone ? '・お願い' + tasksDone : '') + (awayN ? '・巻きこまれ' + awayN + '人' : ''), CX, y + 276, 15, '#7a655b', { maxW: 330 }); // 細かい成績は、ここにまとめる
  }
  function drawChron(y) { // 町の年表。上から1行ずつ出る
    text(c, '〜 町の年表 〜', CX, y + 30, 20, '#1f5a8a');
    for (const fx of [44, LW - 84]) Art.flag(c, fx, y + 16, 40, 26, counts, now);
    const t = now - guideAt, n = chronR.length, y0 = y + 68, rh = 34;
    const len = (n - 1) * rh * clamp(t / (n * 0.13), 0, 1);
    c.fillStyle = '#c9b8a2'; c.fillRect(86.5, y0, 3, len); // 年表の線
    chronR.forEach((q, i) => {
      const e = clamp((t - i * 0.13) / 0.2, 0, 1), yy = y0 + i * rh, big = q.p >= 3.5;
      if (e <= 0) return;
      c.save(); c.globalAlpha = e; c.translate((1 - e) * 16, 0);
      if (!i || chronR[i - 1].d !== q.d) text(c, q.d + '日目', 52, yy, 14.5, '#2f7fc4', { maxW: 54 });
      c.fillStyle = big ? '#d6202a' : '#2f7fc4'; c.strokeStyle = '#fff6e0'; c.lineWidth = 3; circle(c, 88, yy, big ? 8 : 6); c.stroke(); c.fill();
      text(c, q.s, 106, yy, 16, big ? '#b3202a' : '#3a1d17', { align: 'left', maxW: 256 });
      c.restore();
    });
  }
  const PHOTO_H = 132; // 記念写真の下の白い部分
  function headline() {
    const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0], mt = town.filter(t => t.type === 'gold').map(t => MT_NEWS[t.v || 0]);
    const a = (HEADLINES[top] || HEADLINES.none).concat(reacts.map(r => REACT_NEWS[r.key]), mt).filter(Boolean); // その町で起きたことほど、記事になりやすい
    return a[Math.floor(score / 10 + total) % a.length];
  }
  // 結果を、そのまま貼れる文にしてコピーする（端末の中だけ。どこにも送らない）
  let copyAt = -9, copyOk = true, copyPid = null;
  const copyBox = () => LH < 704 ? { x: 232, y: 12, w: 110, h: 27 } : { x: 130, y: 12, w: 212, h: 27 }; // ずかんと音のボタンの間
  const onCopy = p => { const b = copyBox(); return p.x > b.x - 2 && p.x < b.x + b.w + 4 && p.y < 46; };
  function copyBrag() {
    const s = '「' + townName() + '」ができました。\n' + score.toLocaleString('ja-JP') + '点・景品' + total + '個・化学反応' + reacts.length + '種\n称号「' + rank() + '」\n町内新聞「' + headline() + '」\n福引き一等、山。';
    const done = ok => { copyAt = now; copyOk = ok; if (ok) Sound.task(); else Sound.bad(); };
    const old = () => { // 新しい方法が使えないブラウザ用
      let ok = false;
      try {
        const t = document.createElement('textarea');
        t.value = s; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px';
        document.body.appendChild(t); t.select(); t.setSelectionRange(0, s.length);
        ok = document.execCommand('copy'); t.remove();
      } catch (e) {}
      done(ok);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(() => done(true), old);
      else old();
    } catch (e) { old(); }
  }
  function drawPhoto() {
    const y = LH - PHOTO_H;
    c.fillStyle = '#fffdf5'; c.fillRect(0, y, LW, PHOTO_H);
    c.strokeStyle = '#fffdf5'; c.lineWidth = 20; c.strokeRect(0, 0, LW, LH);
    if (replay) { // できるまでの再生中
      const r = replay, n = replayNo();
      text(c, r.shown ? townName(r.cnt, n) : 'なにもない村', CX, y + 30, 34, '#1f5a8a', { maxW: 340 });
      text(c, r.shown ? n + '個目。' + PRIZES[r.last].name + 'が、届いた' : 'はじめは、ふつうの商店街だった', CX, y + 67, 18, '#2b2320', { maxW: 340 });
      c.fillStyle = '#e6d8c8'; rr(c, 30, y + 88, LW - 60, 8, 4); c.fill();
      c.fillStyle = '#d6202a'; rr(c, 30, y + 88, Math.max(8, (LW - 60) * clamp((now - r.t0) / (r.end - r.t0), 0, 1)), 8, 4); c.fill();
      text(c, '町が、できるまで（タップでとばす）', CX, y + 113, 13.5, '#7a655b', { maxW: 330 });
      return;
    }
    text(c, townName(), CX, y + 30, 34, '#b3202a', { maxW: 340 });
    c.fillStyle = '#2b2320'; c.fillRect(22, y + 54, LW - 44, 1.5); c.fillRect(22, y + 84, LW - 44, 1.5);
    c.fillStyle = '#b3202a'; c.fillRect(22, y + 59, 70, 21); text(c, '町内新聞', 57, y + 70.5, 14, '#fff', { maxW: 62 });
    text(c, headline(), 100, y + 70.5, 17, '#2b2320', { align: 'left', maxW: LW - 124 });
    text(c, '福引き一等、山。 ' + score.toLocaleString('ja-JP') + '点「' + rank() + '」', CX, y + 103, 15, '#5a3a30', { maxW: 340 });
    const a = clamp(2.5 - (now - photoAt), 0, 1);
    if (a > 0) { c.globalAlpha = a; text(c, 'もう一度タップでもどる', CX, 34, 15, '#fff', { stroke: '#1f3f5a', sw: 5 }); c.globalAlpha = 1; }
  }
  function drawOver() {
    if (photo) { drawPhoto(); return; }
    const pt = overT();
    if (pt < 0) return; // まだシャッターがおりている途中
    const k = 1 - Math.pow(1 - clamp(pt / 0.4, 0, 1), 3), y = GROUND + 12 + (1 - k) * 420, h = LH - GROUND - 24;
    // 町の看板（スクショ用）
    c.save(); c.globalAlpha = k;
    text(c, townName(), CX, 70, 40, '#fff', { stroke: '#1f5a8a', sw: 10, maxW: 340 });
    const nl = LVS[LVS.length - 2 - levelOf(total)]; // 次の町の大きさ
    text(c, '景品 ' + total + '個・化学反応 ' + reacts.length + '種' + (nl ? '・あと' + (nl[0] - total) + '個で「' + nl[1] + '」' : '・もう国です'), CX, 101, 14, '#1f3f5a', { stroke: '#fff', sw: 4, maxW: 340 });
    const small = LH < 704, bw = small ? 96 : 244, bx = small ? 130 : CX - 122, bt = small ? 12 : 113; // 低い画面では、ずかんボタンの横に置いて町をかくさない
    const cb = copyBox(), fresh = now - copyAt < 2;
    c.fillStyle = fresh ? (copyOk ? '#1f7a3b' : '#6c5a58') : '#b3202a'; rr(c, cb.x, cb.y, cb.w, cb.h, 13.5); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    text(c, fresh ? (copyOk ? 'コピーした！' : 'コピーできず') : small ? '自慢をコピー' : '自慢の文をコピーする', cb.x + cb.w / 2, cb.y + 14, 14.5, '#fff', { maxW: cb.w - 18 });
    c.fillStyle = '#1f5a8a'; rr(c, bx, bt, bw, 27, 13.5); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    text(c, small ? '町を再生' : '町をタップ：できるまでを見る', bx + bw / 2 + 9, bt + 14, 14.5, '#fff', { maxW: bw - 38 });
    c.fillStyle = '#ffe14a'; c.beginPath(); c.moveTo(bx + 12, bt + 7); c.lineTo(bx + 23, bt + 13.5); c.lineTo(bx + 12, bt + 20); c.closePath(); c.fill();
    c.restore();
    c.fillStyle = '#fff6e0'; rr(c, 14, y, LW - 28, h, 16); c.fill(); c.strokeStyle = '#d6202a'; c.lineWidth = 5; c.stroke();
    drawOverButtons(y + h - 74);
    if (guide) { if (guide === 1) drawGuide(y); else drawChron(y); return; }
    text(c, won ? '一等の' + MTS[mtNo()].n + 'を出して、閉店' : served >= quota ? MTS[mtNo()].n + 'を目の前にして、閉店' : '一等の' + MTS[mtNo()].n + 'まで、あと' + (quota - served) + '人で閉店', CX, y + 30, 18, '#7a3a2c', { maxW: 330 });
    text(c, Math.round(score * clamp((pt - 0.3) / 0.9, 0, 1)).toLocaleString('ja-JP') + '点', CX, y + 73, 46, '#d6202a', { maxW: 320 });
    text(c, scoreNote(), CX, y + 107, 15, newBest ? '#c96a00' : '#8a7468', { maxW: 330 });
    const kinds = Object.keys(counts).length, sq = clamp((pt - 1.1 - kinds * 0.1) / 0.15, 0, 1);
    if (sq > 0) { // 称号は、はんこのように押される
      const sc = 2.2 - 1.2 * sq;
      c.save(); c.globalAlpha = sq; c.translate(CX, y + 138); c.scale(sc, sc);
      text(c, 'あなたは「' + rank() + '」', 0, 0, 20, '#3a1d17', { maxW: 330 });
      c.restore();
    }
    // 届いたもの
    const ks = Object.keys(PRIZES).map(t => [t, counts[t] || 0]).filter(o => o[1]);
    const gap = Math.min(42, 330 / Math.max(1, ks.length)), x0 = CX - gap * (ks.length - 1) / 2;
    ks.forEach((o, i) => {
      const e = clamp((pt - 1 - i * 0.1) / 0.18, 0, 1);
      if (e <= 0) return;
      Art.ball(c, x0 + gap * i, y + 180 - Math.sin(e * PI) * 14, 15 * (0.3 + 0.7 * e), o[0], { ly: 0.3 });
      if (e >= 1) text(c, '×' + o[1], x0 + gap * i, y + 205, 13, '#3a1d17');
    });
    let top = null; ks.forEach(o => { if (!top || o[1] > top[1]) top = o; });
    const topics = []; // 勲章・新発見・町のようす・町内新聞を、かわりばんこに
    if (newMedals.length) topics.push(['勲章！ ' + newMedals.slice(-3).map(q => MEDALS[q][0]).join('・'), '#b07a00']);
    if (newSeen.length) topics.push(['新発見！ ' + newSeen.slice(-3).map(q => REACTS[q].n).join('・'), '#c0338a']);
    if (!topics.length) topics.push([top ? 'この町は、ほぼ' + PRIZES[top[0]].name + 'です。' : 'この町には、まだ何も届いていません。', '#7a3a2c']);
    topics.push(['町内新聞「' + headline() + '」', '#1f5a8a']);
    if (awayN) topics.push(['巻きこまれた' + awayN + '人は、' + ['となり町で、お茶を飲んでいます', '全員ぶじ。また並ぶそうです', '「もう一回やりたい」と言っています'][awayN % 3], '#1f7a3b']); // まちがえた回も、笑って終われるように
    const tp = topics[Math.floor(Math.max(0, pt) / 2.8) % topics.length];
    text(c, tp[0], CX, y + 236, 16, tp[1], { maxW: 330 });
    const nx = RANKS[rankNo() + 1];
    const tip = Math.floor(phaseT / 3) % 4, goal = MKEYS.find(k => k !== 'miss' && medals.indexOf(k) < 0);
    if (tip === 3) text(c, '次の日は、' + { 8: '八角', 6: '六角', 4: '四角', 3: '三角', 5: '五角' }[SHAPES[day % SHAPES.length]] + 'のガラポンと「' + MTS[day % MTS.length].n + '」だった', CX, y + 272, 15,'#6a4bb0', { maxW: 330 }); // 見られなかった、次の日の予告
    else if (goal && tip === 1) text(c, '次の勲章「' + MEDALS[goal][0] + '」：' + MEDALS[goal][1], CX, y + 272, 15,'#b07a00', { maxW: 330 }); // もう一回遊ぶときの目標
    else if (total && tip === 2) text(c, 'この町は、次に開いたときもタイトルに残ります', CX, y + 272, 15,'#1f7a3b', { maxW: 330 });
    else if ((misses > 2 || hits < 2) && tip === 0) text(c, misses > 2 ? 'コツ：「落ちる！」が出たら、少し回して逃がす' : 'コツ：押したまま回して、穴を ▼ で止める', CX, y + 272, 15,'#1f5aa8', { maxW: 330 });
    else {
      text(c, nx ? '「' + nx[1] + '」まで、あと' + (nx[0] - score).toLocaleString('ja-JP') + '点' : 'これより上の称号は、ありません', CX, y + 268, 15,'#c0531a', { maxW: 330 });
      if (nx) { // 次の称号までの、のこり
        const lo = RANKS[rankNo()][0], q = clamp((score - lo) / (nx[0] - lo), 0, 1) * clamp((pt - 1) / 0.8, 0, 1);
        c.fillStyle = '#ead9c2'; rr(c, CX - 120, y + 282, 240, 6, 3); c.fill();
        if (q > 0.02) { c.fillStyle = '#f08a2c'; rr(c, CX - 120, y + 282, 240 * q, 6, 3); c.fill(); }
      }
    }
  }

  // ---------- 化学反応ずかん ----------
  function bookBtn() {
    c.fillStyle = 'rgba(40,16,20,.72)'; rr(c, 8, 10, 112, 32, 16); c.fill();
    text(c, bookOpen ? '× とじる' : 'ずかん ' + seen.length + '/' + RKEYS.length, 64, 27, 15, seen.length || bookOpen ? '#ffe14a' : '#fff', { maxW: 98 });
  }
  const PER = 11, RPAGES = Math.ceil(RKEYS.length / PER); // 1ページに11種
  function turnBook() { if (bookPage < RPAGES) bookPage++; else bookOpen = false; Sound.lid(); } // 化学反応（2ページ）→ 勲章 → 閉じる
  function pageMark(y) { for (let i = 0; i <= RPAGES; i++) { c.fillStyle = i === bookPage ? '#d6202a' : '#dccab4'; circle(c, CX + (i - RPAGES / 2) * 16, y, 4.5); c.fill(); } }
  function drawMedals() {
    c.fillStyle = 'rgba(40,10,14,.8)'; c.fillRect(0, 0, LW, LH);
    const y = 48, h = LH - 60, rh = Math.min(46, (h - 84) / MKEYS.length);
    c.fillStyle = '#fff6e0'; rr(c, 12, y, LW - 24, h, 16); c.fill(); c.strokeStyle = '#e0a200'; c.lineWidth = 4; c.stroke();
    text(c, '勲章 ' + medals.length + '/' + MKEYS.length, CX, y + 28, 22, '#b07a00');
    MKEYS.forEach((k, i) => {
      const yy = y + 52 + rh * (i + 0.5), ok = medals.indexOf(k) >= 0, r = Math.min(13, rh * 0.34);
      if (i % 2 === 0) { c.fillStyle = 'rgba(220,170,40,.14)'; c.fillRect(20, yy - rh / 2, LW - 40, rh); }
      c.fillStyle = ok ? '#d6202a' : '#d9cbb8'; // リボン
      c.beginPath(); c.moveTo(38, yy); c.lineTo(46 + r * 0.9, yy + r * 1.35); c.lineTo(46, yy + r * 0.9); c.lineTo(46 - r * 0.9, yy + r * 1.35); c.lineTo(54, yy); c.fill();
      c.fillStyle = ok ? '#ffc81e' : '#cdbba6'; circle(c, 46, yy - 2, r); c.fill();
      text(c, ok ? '★' : '？', 46, yy - 1.5, r * 1.2, '#fff');
      text(c, MEDALS[k][0], 72, yy - rh * 0.22, 15, ok ? '#3a1d17' : '#8f7b69', { align: 'left', maxW: 290 });
      text(c, MEDALS[k][1], 72, yy + rh * 0.25, 13, '#75604f', { align: 'left', maxW: 290 });
    });
    pageMark(y + h - 31 + 4);
    text(c, 'タップで閉じる', CX, y + h - 12, 14, '#b07a00');
  }
  function drawBook() {
    if (bookPage >= RPAGES) { drawMedals(); return; }
    c.fillStyle = 'rgba(40,10,14,.8)'; c.fillRect(0, 0, LW, LH);
    const y = 48, h = LH - 60, rh = Math.min(58, (h - 106) / PER);
    c.fillStyle = '#fff6e0'; rr(c, 12, y, LW - 24, h, 16); c.fill(); c.strokeStyle = '#d6202a'; c.lineWidth = 4; c.stroke();
    text(c, '化学反応ずかん ' + seen.length + '/' + RKEYS.length, CX, y + 26, 22, '#d6202a', { maxW: 330 });
    text(c, 'ピンクの★がついた玉を町に届けると、化学反応！', CX, y + 50, 14, '#75604f', { maxW: 340 });
    RKEYS.slice(bookPage * PER, (bookPage + 1) * PER).forEach((q, i) => {
      const yy = y + 64 + rh * (i + 0.5), ok = seen.indexOf(q) >= 0, r = Math.min(14, rh * 0.38), ts = q.split('+');
      if (i % 2 === 0) { c.fillStyle = 'rgba(200,140,80,.13)'; c.fillRect(20, yy - rh / 2, LW - 40, rh); }
      Art.ball(c, 38, yy, r, ts[0], { ly: 0.3 });
      if (ok) Art.ball(c, 68, yy, r, ts[1], { ly: 0.3 });
      else { c.fillStyle = '#cdbba6'; circle(c, 68, yy, r); c.fill(); text(c, '？', 68, yy + 0.5, r * 1.3, '#fff'); }
      text(c, ok ? REACTS[q].n : PRIZES[ts[0]].name + ' ＋ ？', 90, yy - (ok ? 9.5 : 0), ok ? 16 : 14, ok ? '#3a1d17' : '#8f7b69', { align: 'left', maxW: 280 });
      if (ok) text(c, REACTS[q].s, 90, yy + 10, 13.5, '#75604f', { align: 'left', maxW: 282 });
    });
    pageMark(y + h - 31);
    text(c, bookPage < RPAGES - 1 ? 'タップで次のページへ' : 'タップで勲章のページへ', CX, y + h - 14, 14, '#d6202a', { maxW: 340 });
  }

  let paused = false; // ほかの画面に行ったら止める
  const closeBtn = () => ({ x: CX - 125, y: LH * 0.34 + 176, w: 250, h: 50 }); // 休んでいる間に、自分で店じまいできる
  function letGo() { keys.l = keys.r = false; ptr.id = null; drum.pend = 0; cv.style.cursor = ''; } // 回すのをやめる。マウスの形も「つかむ手」からもどす
  function pauseGame() { paused = true; letGo(); }
  function resumeGame() { paused = false; hitstop = Math.max(hitstop, 0.6); } // もどった直後の0.6秒は、ゆっくり動く。指を置きなおす間に、ちがう玉が落ちないように
  function drawPause() {
    const y = LH * 0.34, b = closeBtn(), z = 1 + Math.sin(performance.now() / 260) * 0.02;
    c.fillStyle = 'rgba(40,8,14,.84)'; c.fillRect(0, 0, LW, LH);
    text(c, '準備中', CX, y, 52, '#ffe14a', { stroke: '#8f1d22', sw: 10 });
    text(c, '店長が、お茶を飲んでいます', CX, y + 48, 17, '#fff');
    c.save(); c.translate(CX, y + 116); c.scale(z, z);
    c.fillStyle = '#ec4534'; rr(c, -125, -30, 250, 60, 26); c.fill(); c.strokeStyle = '#ffe14a'; c.lineWidth = 3.5; c.stroke();
    text(c, 'つづける', 0, 1, 25, '#fff'); c.restore();
    c.fillStyle = '#2f7fc4'; rr(c, b.x, b.y, b.w, b.h, 22); c.fill();
    text(c, '店じまいして、町を見る', CX, b.y + 26, 18, '#fff', { maxW: b.w - 24 });
    // 遊び方のおさらい。異変が起きているときは、そのルールも
    const hy = b.y + b.h + 16, ask = task && !task.done ? 'お願い：' + task.s + '（' + task.n + '/' + task.need + '）' : '', fx0 = effects.map(e => PRIZES[e][effects.length > 2 ? 'k' : 'name'] + '＝' + PRIZES[e].rule).join('、');
    const notes = [fx0 && 'いま：' + fx0, ask].concat(Object.keys(PERKS).filter(k => lvOf(k)).map(k => PERKS[k].k + '＝' + PERKS[k].s)).filter(Boolean);
    const fx = notes.length ? notes[Math.floor(performance.now() / 2500) % notes.length] : ''; // 異変・お願い・もらった差し入れを、かわりばんこに
    c.fillStyle = 'rgba(255,246,224,.96)'; rr(c, 22, hy, LW - 44, 118, 14); c.fill();
    ['① 穴を緑の線まで回すと、フタが開く', '② 穴を ' + mark() + ' へ運び、ほしい玉だけ落とす', '③ ちがう玉は、回すか' + (mousePC ? 'クリック' : 'タップ') + 'で逃がす'].forEach((q, i) => text(c, q, 38, hy + 20 + i * 26, 16, '#3a1d17', { align: 'left', maxW: LW - 76 }));
    text(c, fx || 'その日の最後に「山」を出すと、次の日へ', 38, hy + 98, 15, fx ? '#1f5aa8' : '#b3202a', { align: 'left', maxW: LW - 76 });
  }

  // 横向きのスマホでは、文字が小さくなりすぎるので、縦向きをすすめる札を出して全部止める。PC（マウス）には出さない
  // 画面の向きを固定している人のために、タップすればそのまま遊べる（sideOk）。縦にもどすと、次に横にしたとき、また出る
  let sideOk = false;
  function sideways() {
    const W = window.innerWidth, H = window.innerHeight;
    if (H >= W) sideOk = false;
    return !sideOk && !mousePC && W > H && H < 500;
  }
  function drawTurn() {
    const W = window.innerWidth, H = window.innerHeight, t = performance.now() / 1000, q = clamp((t % 2.6 - 0.5) / 0.6, 0, 1), a = (1 - q * q * (3 - 2 * q)) * PI / 2; // 横 → 縦に回るスマホの絵
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = 1;
    for (let x = 0, i = 0; x < W; x += 46, i++) { c.fillStyle = i % 2 ? '#a3242a' : '#8f1d22'; c.fillRect(x, 0, 47, H); }
    c.save(); c.translate(W / 2, H * 0.32); c.rotate(a);
    c.fillStyle = '#2b2320'; rr(c, -26, -46, 52, 92, 9); c.fill(); c.strokeStyle = '#ffe14a'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#62b9e8'; rr(c, -20, -37, 40, 74, 3); c.fill();
    c.fillStyle = '#4c9a5b'; c.beginPath(); c.moveTo(-20, 37); c.lineTo(-3, -8); c.lineTo(3, -8); c.lineTo(20, 37); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-7, 3); c.lineTo(-3, -8); c.lineTo(3, -8); c.lineTo(7, 3); c.closePath(); c.fill();
    Art.eyes(c, 0, 14, 5, 3, 0, 0.3);
    c.restore();
    text(c, '縦向きで遊んでね', W / 2, H * 0.66, 32, '#ffe14a', { stroke: '#5a1216', sw: 8, maxW: W - 40 });
    text(c, '横だと、山が入りません', W / 2, H * 0.66 + 36, 17, '#fff', { maxW: W - 40 });
    text(c, 'タップすると、横のまま遊べます', W / 2, H * 0.66 + 64, 14, '#ffd9b0', { maxW: W - 40 });
  }

  function drawSides(W, H) { // 横長の画面の左右：紅白の幕と、ちょうちん
    if (ox < 3) return;
    const sw = 46;
    c.fillStyle = '#7a1b20';
    for (let x = ox - sw; x > -sw; x -= sw * 2) { c.fillRect(x, 0, sw, H); c.fillRect(W - x - sw, 0, sw, H); }
    c.fillStyle = '#d9a032'; c.fillRect(ox - 4, 0, 4, H); c.fillRect(W - ox, 0, 4, H);
    if (ox < 110) return;
    const r = Math.min(52, ox * 0.2, H * 0.09);
    ['福引き', '一等山'].forEach((s, k) => {
      const x = k ? W - ox / 2 : ox / 2, lean = Math.sin(now * 0.9 + k * 2) * 7;
      c.strokeStyle = '#3a0c10'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + lean, H * 0.5 + r * 2.6); c.stroke();
      Array.from(s).forEach((q, i) => {
        const y = H * 0.5 + (i - 1) * r * 2.5, lx = x + lean * y / H;
        c.fillStyle = 'rgba(255,190,80,.13)'; circle(c, lx, y, r * 1.5); c.fill();
        c.fillStyle = '#3a0c10'; c.fillRect(lx - r * 0.5, y - r * 1.12, r, r * 2.24);
        c.fillStyle = (i + k) % 2 ? '#fff0d2' : '#ec4534'; c.beginPath(); c.ellipse(lx, y, r, r * 0.98, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(90,18,22,.2)'; c.lineWidth = 2;
        for (const o of [-0.5, 0, 0.5]) { const hw = r * Math.sqrt(1 - o * o); c.beginPath(); c.moveTo(lx - hw, y + o * r); c.lineTo(lx + hw, y + o * r); c.stroke(); }
        text(c, q, lx, y + 2, r * 1.05, (i + k) % 2 ? '#b3202a' : '#fff');
      });
    });
  }

  function draw() {
    gazeTick();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#6b1519'; c.fillRect(0, 0, window.innerWidth, window.innerHeight);
    drawSides(window.innerWidth, window.innerHeight);
    c.setTransform(scale * dpr, 0, 0, scale * dpr, ox * dpr, 0);
    c.save();
    c.beginPath(); c.rect(0, 0, LW, LH); c.clip();
    c.save();
    if (shake > 0.3 && !paused) { const q = shake * (calm ? 0.1 : 0.5); c.translate(rnd(-q, q), rnd(-q, q)); }
    if (drama > 0.01) { const z = 1 + 0.09 * drama; c.translate(CX, CY); c.scale(z, z); c.translate(-CX, -CY); }
    const shot = state === 'over' && photo, rp = shot ? replay : null;
    c.save();
    if (punch > 0.01 && !calm && !shot) { const z = 1 + 0.08 * punch; c.translate(CX, GROUND); c.scale(z, z); c.translate(-CX, -GROUND); } // 景品が着くと、町がどんとふくらむ
    if (zm > 1 && !shot) { c.translate(zx, GROUND); c.scale(zm, zm); c.translate(-zx, -GROUND); }
    if (rp) Art.town(c, rp.town.filter(o => o.born <= now), now, 0, LH - PHOTO_H, LW, rp.reacts.filter(o => o.born <= now), null, { dusk: clamp((now - rp.t0) / (rp.end - rp.t0), 0, 1), lv: rp.lv, lvT: now - rp.lvAt, shut: 0, hopAt, hopS });
    else Art.town(c, town, now, 0, shot ? LH - PHOTO_H : GROUND, LW, reacts, talk, { open: state === 'play', dusk: duskV, lv: state === 'title' ? (lastTown ? levelOf(lastTown.n) : 0) : townLv, lvT: now - lvAt, shut: state === 'over' ? clamp((phaseT - 0.2) / 0.9, 0, 1) : 0, hopAt, hopS, signUp: signK, fx: state === 'play' ? effects : [], look: lookFrom(LW * 0.7, GROUND - 40), tapI, tapAt, tide, tideB, duck: state === 'play' && !reacts.some(r => r.key === 'cat+moon') ? duckK * 20 : 0, cut: state === 'title' ? titleTop() : 0 });
    drawWalkers(shot ? LH - PHOTO_H : GROUND);
    if (state === 'play') drawBalloon();
    if (rp) drawFlag(rp.cnt, LH - PHOTO_H, rp.lv, now - rp.lvAt);
    else if (state !== 'title') drawFlag(counts, shot ? LH - PHOTO_H : GROUND, townLv, now - lvAt);
    else if (lastTown) drawFlag(lastTown.cn, GROUND, levelOf(lastTown.n), 9);
    if (state !== 'title') drawResidents(shot ? LH - PHOTO_H : GROUND);
    c.restore();
    if (!shot) {
      drawBooth();
      if (state !== 'over') { drawTencho(); drawEffects(); }
    }
    bubs = [];
    if (state === 'play') { drawWish(); drawTalk(); }
    if (state !== 'over' || phaseT < 0.85) drawDrum();
    if (state === 'over' && !shot) { drawShutter(); if (overT() < 0.4) drawTencho(); }
    if (state === 'play') { drawSpinGuide(); drawAim(); }
    c.restore();
    if (flying) {
      const { t, x, y } = flyPos();
      Art.ball(c, x, y, BR + Math.sin(t * PI) * 12, flying.type, { tilt: t * TAU, scared: true });
    }
    for (const f of flies) {
      const t = clamp(f.t, 0, 1);
      Art.ball(c, f.x0 + (f.x1 - f.x0) * t, f.y0 + (f.y1 - f.y0) * t - Math.sin(t * PI) * 50, BR + Math.sin(t * PI) * 7, f.type, { tilt: t * TAU, scared: true });
    }
    for (const p of parts) {
      if (bubs.some(b => p.x > b.x - p.s && p.x < b.x + b.w + p.s && p.y > b.y - p.s && p.y < b.y + b.h + p.s)) continue; // 吹き出しの文字をかくさない
      c.globalAlpha = clamp((p.life - p.t) * 3, 0, 1); c.fillStyle = p.col;
      if (p.spin) { c.save(); c.translate(p.x, p.y); c.rotate(p.spin * p.t); c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); c.restore(); }
      else { circle(c, p.x, p.y, p.s); c.fill(); }
    }
    c.globalAlpha = 1;
    if (state === 'play') { drawSpot(); drawVerdict(); drawPick(); drawHint(); drawHud(); drawPerks(); drawNews(); drawBanner(); }
    else if (state === 'title') drawTitle();
    else drawOver();
    c.globalAlpha = 1;
    for (const f of floats) { // 薄れさせると、ふちの色とまざって汚れて見えるので、濃いまま、ぽんと出て、しゅっとちぢんで消える
      const o = 1 - clamp((f.life - f.t) / 0.15, 0, 1), k = (1 + Math.max(0, 0.12 - f.t) * 1.6) * (1 - o * o);
      if (k < 0.05) continue;
      c.save(); c.translate(f.x, f.y); c.scale(k, k);
      text(c, f.s, 0, 0, f.size, f.col, { stroke: '#4a1216', sw: 5, maxW: Math.max(70, 2 * Math.min(f.x, LW - f.x) - 8) });
      c.restore();
    }
    if (flash > 0 && !paused) { c.fillStyle = 'rgba(255,255,255,' + Math.min(0.75, flash * 0.75) * (calm ? 0.3 : 1) + ')'; c.fillRect(0, 0, LW, LH); }
    if (state === 'title' || (state === 'over' && !shot && overT() > 0)) { if (bookOpen) drawBook(); bookBtn(); }
    if (paused) drawPause();
    else if (state === 'play') pauseBtn();
    if (!shot) muteBtn();
    c.restore();
  }

  // ---------- 操作 ----------
  const toL = e => ({ x: (e.clientX - ox) / scale, y: e.clientY / scale });
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    Sound.unlock();
    if (sideways()) { sideOk = true; return; } // 遊んでいる途中だったときは、「準備中」の画面からつづける
    copyPid = null; // 前のコピーが途中で終わっていても、次の操作のじゃまをしない
    const p = toL(e);
    if (state === 'over' && photo) { if (replay) endReplay(); else { photo = false; Sound.lid(); } return; }
    if (p.x > LW - 41 && p.x < LW && p.y < 48) { Sound.toggle(); return; }
    if (paused) {
      const b = closeBtn();
      if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) { paused = false; gameOver(); }
      else { resumeGame(); Sound.lid(); }
      return;
    }
    if (state === 'play' && p.x > LW - 80 && p.x < LW && p.y < 48) { Sound.lid(); pauseGame(); return; }
    if (bookOpen) { if (p.y < 46) { bookOpen = false; Sound.lid(); } else turnBook(); return; }
    if (state !== 'play' && p.x > 0 && p.x < 126 && p.y < 48 && (state === 'title' || overT() > 0.5)) { bookOpen = true; bookPage = 0; Sound.lid(); return; }
    if (state === 'over') {
      if (overT() < 0.5) { if (phaseT > 0.5) phaseT = Math.max(phaseT, OT); return; } // さわると、閉店の演出をとばす
      const on = b => p.x > b.x - 4 && p.x < b.x + b.w + 4 && p.y > b.y - 6 && p.y < b.y + b.h + 10;
      if (on(btn) || on(btn2)) { if (overT() < READY) return; }
      if (on(btn)) startGame();
      else if (on(btn2)) { guide = (guide + 1) % 3; guideAt = now; chronN = 0; Sound.lid(); }
      else if (onCopy(p)) copyPid = e.pointerId; // コピーは、指をはなしたときに行う（ブラウザの制限のため）
      else if (p.y < GROUND) startReplay();
      return;
    }
    if (state === 'play' && phase === 'pick') {
      for (let i = 0; i < choices.length; i++) { const b = cardAt(i); if (p.x > b.x && p.x < b.x + b.w && p.y > b.y - 4 && p.y < b.y + b.h + 6) { takePerk(i); break; } }
      return;
    }
    const first = state === 'title';
    if (first) { startGame(); Sound.bell(5); }
    if (ptr.id !== null && (e.isPrimary || e.pointerId === ptr.id)) { ptr.id = null; drum.pend = 0; } // 指をはなしたお知らせが届かなかったとき。古い指を忘れないと、もう回せなくなる
    if (ptr.id !== null) { // 回している間も、もう1本の指で玉をつつける
      if (e.pointerId !== ptr.id && state === 'play' && p.y > GROUND) poke((p.x - CX) / DS, (p.y - CY) / DS);
      return;
    }
    ptr.id = e.pointerId; ptr.x = ptr.sx = p.x; ptr.y = ptr.sy = p.y; ptr.t = performance.now(); ptr.moved = first ? 99 : 0;
    ptr.lx = (p.x - CX) / DS; ptr.ly = (p.y - CY) / DS; drum.pend = 0; cv.style.cursor = 'grabbing';
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  cv.addEventListener('pointermove', e => {
    const p = toL(e);
    if (ptr.id === null && e.pointerType === 'mouse') { ptr.lx = (p.x - CX) / DS; ptr.ly = (p.y - CY) / DS; }
    if (ptr.id === null && e.buttons && state === 'play' && !paused && phase !== 'pick') {
      // 先の指をはなしたあと残った指や、「もう一回」を押したままの指でも、そのまま回せる
      ptr.id = e.pointerId; ptr.x = ptr.sx = p.x; ptr.y = ptr.sy = p.y; ptr.moved = 99; drum.pend = 0;
      ptr.lx = (p.x - CX) / DS; ptr.ly = (p.y - CY) / DS;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      return;
    }
    if (e.pointerId !== ptr.id) return;
    const rx = ptr.x - CX, ry = ptr.y - CY, dx = p.x - ptr.x, dy = p.y - ptr.y;
    const q = Math.max(Math.hypot(rx, ry), 66);
    const mid = Math.max(0, 1 - Math.hypot(rx, ry) / 66) * dx / 66; // 真ん中を横にこすっても回るように
    drum.pend = clamp(drum.pend + (rx * dy - ry * dx) / (q * q) + mid, -0.9, 0.9);
    ptr.moved += Math.hypot(dx, dy);
    ptr.x = p.x; ptr.y = p.y; ptr.lx = (p.x - CX) / DS; ptr.ly = (p.y - CY) / DS;
  });
  function up(e) {
    if (e.type === 'pointerup') Sound.unlock(); // 音は、指をはなしたときにしか始められないスマホがある。「つづける」やボタンを押したときも、ここで起こす
    if (copyPid !== null && e.pointerId === copyPid) {
      copyPid = null;
      if (e.type === 'pointerup' && state === 'over' && !photo && !bookOpen && onCopy(toL(e))) copyBrag();
      return;
    }
    if (e.pointerId !== ptr.id) return;
    ptr.id = null; drum.pend = 0; cv.style.cursor = '';
    if (e.type === 'pointerup' && state === 'play' && ptr.moved < 12 && performance.now() - ptr.t < 320) { if (ptr.sy >= GROUND && phase === 'wish' && !banner) tapN++; if (ptr.sy < GROUND && skipShow()) return; if (ptr.sy < GROUND) tapTown(ptr.sx, ptr.sy); else if (!tapTencho(ptr.sx, ptr.sy)) poke((ptr.sx - CX) / DS, (ptr.sy - CY) / DS); }
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); if (state === 'play' && !paused && ptr.id === null) { tapN = idleT = 0; drum.w = clamp(drum.w + clamp(e.deltaY, -120, 120) * 0.014, -7, 7); } }, { passive: false });
  window.addEventListener('keydown', e => {
    const k = e.key;
    if (sideways()) return;
    if (paused &&(k === ' ' || k === 'Enter' || k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); Sound.unlock(); if (!e.repeat) resumeGame(); return; }
    if (state === 'play' && !paused && phase === 'wish' && (k === ' ' || k === 'Enter' || k === 'ArrowUp')) { e.preventDefault(); Sound.unlock(); if (!e.repeat) pokeKey(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === ' ' || k === 'Enter') {
      e.preventDefault(); Sound.unlock();
      if (!paused && !e.repeat && (k === ' ' || k === 'Enter') && skipShow()) return;
      if (bookOpen) { if (!e.repeat) turnBook(); return; }
      if (state === 'play' && phase === 'pick') { // ←→でえらんで、Enterで決定
        if (e.repeat || !choices.length) return;
        if (k === 'ArrowLeft') pickSel = pickSel <= 0 ? choices.length - 1 : pickSel - 1;
        else if (k === 'ArrowRight') pickSel = (pickSel + 1) % choices.length;
        else if (phaseT < 1.2) return; // 前の場面からの連打で、読む前に決まらないように
        else if (pickSel < 0) pickSel = 0; // 1回目は光らせるだけ
        else takePerk(pickSel);
        return;
      }
      if (state === 'over' && photo) { // 記念写真からは、まず結果へもどる
        if (!e.repeat) { if (replay) endReplay(); else { photo = false; Sound.lid(); } }
        return;
      }
      if (state === 'title' || (state === 'over' && overT() > READY && (k === ' ' || k === 'Enter'))) { if (!e.repeat) startGame(); }
      if (k === 'ArrowLeft') keys.l = true;
      if (k === 'ArrowRight') keys.r = true;
    } else if (k === 'Escape') { if (e.repeat) return; if (state === 'play') { if (paused) resumeGame(); else pauseGame(); } else if (bookOpen) bookOpen = false; else if (photo) { if (replay) endReplay(); else photo = false; } }
    else if ((k === 'm' || k === 'M') && !e.repeat) Sound.toggle();
  });
  window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') keys.l = false; if (e.key === 'ArrowRight') keys.r = false; });
  window.addEventListener('blur', letGo);

  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pauseGame(); });

  // ---------- 開始 ----------
  fillBalls();
  town = baseTown(0);
  let last = performance.now(), slowN = 0, errN = 0, errTold = false;
  function loop(t) {
    requestAnimationFrame(loop);
    try { frame(t); errN = 0; } catch (e) { // 思わぬエラーが起きても、画面を止めない。つづくときは、閉店して結果を出す
      if (!errTold) { errTold = true; console.warn('gomi024:', e); }
      cv.width = cv.width; // 途中で終わった切りぬきや変形を、元にもどす
      if (++errN > 20 && state === 'play') { errN = 0; try { gameOver(); } catch (e2) { state = 'title'; town = baseTown(0); } }
    }
  }
  function frame(t) {
    const ms = t - last;
    let dt = clamp(ms / 1000, 0.001, 1 / 30);
    last = t;
    if (window.innerWidth !== seenW || window.innerHeight !== seenH || window.devicePixelRatio !== seenD) resize(); // スマホを回した直後は、お知らせ（resize）のあとで大きさが変わることがある
    if (sideways()) { // 時計も音も止める
      if (state === 'play' && !paused) pauseGame();
      drawTurn(); Sound.music({ on: false, fx: [] });
      return;
    }
    slowN =ms > 26 && ms < 250 ? slowN + 1 : Math.max(0, slowN - 1); // 重い端末では、画面の細かさを少し下げる
    if (slowN > 120 && dprCap > 1.5) { dprCap = 1.5; resize(); }
    if (!paused) { dramaTick(dt); dt *= 1 - 0.55 * drama; }
    if (hitstop > 0) { hitstop -= dt; dt *= 0.15; } // 当たった瞬間だけ、時間がとまる
    if (!paused) update(dt);
    draw();
    if (paused) { Sound.music({ on: false, fx: [] }); return; }
    const play = state === 'play', fv = play && (phase === 'fever' || phase === 'after');
    Sound.music({ on: play || (state === 'over' && phaseT > 1.7), fx: play && !fv ? effects : [], fever: fv, hurry: play && !fv && time < 10, boss: bossOn(), lv: replay ? replay.lv : townLv, slow: state === 'over' && !replay });
  }
  requestAnimationFrame(loop);
})();
