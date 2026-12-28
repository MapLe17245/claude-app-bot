/* 進行と描画 */
(function () {
  'use strict';
  const T = window.Things, Snd = window.Snd, Shape = window.Shape, Fx = window.Fx, Life = window.Life, Quirk = window.Quirk;
  const LIST = T.LIST, SPELLS = T.SPELLS, COMBOS = T.COMBOS, K = T.K, rr = T.rr, ink = T.ink, el = T.el, line = T.line;
  const TAU = Math.PI * 2, WW = 400, WH = 734, FY = 452;
  const $ = function (id) { return document.getElementById(id); };
  const cv = $('cv'), ctx = cv.getContext('2d');
  const bg = document.createElement('canvas'), bx = bg.getContext('2d');
  const scr = document.createElement('canvas'), sx = scr.getContext('2d');
  const byId = {}, spellById = {};
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const pick1 = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  SPELLS.forEach(function (s) { spellById[s.id] = s; });

  /* ---------- 保存（呪文帖と家賃だけ） ---------- */
  const KEY = 'yojohan-shobo-1';
  const RENT0 = Fx.RENT0; // はじめの家賃。0円を こえると、マイナス（大家さんが はらう）まで 下がる
  const save = { d: [], c: [], k: [], s: [], q: [], g: [], v: 0, r: RENT0, m: 0, p: 0, w: 0, h: 0, z: 0, n: 0, e: 0 }; // e：0円達成の お祝いを もう 見たか
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && typeof j === 'object') {
      if (Array.isArray(j.d)) save.d = j.d.filter(function (x) { return spellById[x]; });
      if (Array.isArray(j.c)) save.c = j.c.filter(function (x) { return typeof x === 'string'; });
      if (Array.isArray(j.k)) save.k = j.k.filter(function (x) { return COMBOS.some(function (m) { return m.id === x; }); });
      if (Array.isArray(j.s)) save.s = j.s.filter(function (x) { return Life.SKITS.some(function (m) { return m.id === x; }); });
      if (Array.isArray(j.q)) save.q = j.q.filter(function (x) { return Quirk.LIST.some(function (m) { return m.id === x; }); });
      if (Array.isArray(j.g)) save.g = j.g.filter(function (x) { return LIST.some(function (o) { return o.id === x; }); });
      if (Life.SKY[j.p]) save.p = Number(j.p);
      if (Life.WEATHER[j.w]) save.w = Number(j.w);
      if (j.v >= 0) save.v = Math.floor(j.v);
      if (typeof j.r === 'number' && j.r >= -RENT0) save.r = Math.floor(j.r);
      if (j.n > 0) save.n = Math.floor(Number(j.n)) || 0;
      save.z = j.z ? 1 : 0;
      save.e = j.e || save.r <= 0 ? 1 : 0;
      save.m = j.m ? 1 : 0;
      save.h = j.h ? 1 : 0;
    }
  } catch (e) { /* はじめから */ }
  // index.html#look=slip のように 開くと、その場面を すぐ出す（見た目の確認用。このときは 保存しない）
  const LOOK = (/^#look=(\w+)$/.exec(window.location.hash) || [])[1] || '';
  function store() { if (LOOK) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 保存なしで続行 */ } }

  /* ---------- 状態 ---------- */
  const R = { W: 0, H: 0, S: 1, ox: 0, oy: 0, dpr: 1, res: 1, x0: 0, x1: WW, y0: 0, y1: WH, capY: WH - 84 };
  let time = 0, last = 0, stroke = null, casts = [], puffs = [], bubbles = [], timers = [], beats = [];
  let warned = false, steps = 0, visit = null, visitWait = 0, idle = 0, demo = null, dim = 0, touched = false;
  let held = null; // 見回りが おわるまで とっておく 階級の札
  let banners = [], quake = 0, talkT = 9, bigHint = 0;
  let guideT = 0, miss = 0, first = null, pokes = 0;
  let home = null; // 帰っていく 大家さん（まどの外を 通る）
  let slip = null, notes = []; // 家賃の お知らせ ／ 合奏の 音符
  let tags = []; // 詠唱の けっか（「すこし のびた」）を、かけた家具の そばに 出す 紙きれ
  let ending = '', endNow = ''; // ending：これから出す 達成の画面（'zero' か 'swap'） ／ endNow：いま 出ている画面
  let again = null; // なぞりそこねた お手本（もう一度 出す）
  const GOAL0 = '魔法を かけて 家賃 0円を めざせ';
  let goalT = 0, sizeT = 0; // goalT：小さい画面で、下の欄を GOAL0 に もどすまでの 時間 ／ sizeT：つぎに 画面の大きさを たしかめるまで
  let wish = null, slow = 0, maxDpr = 2; // wish：いま ねがいごとを している家具と、その形
  const look = { x: 200, y: 400 };
  const calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);

  /* 部屋じゅう（大きく描いたとき）と、大家さん（見回り中だけ） */
  const ROOM = { id: 'room', name: '部屋じゅう', spell: 'ゼンブマトメテス', cx: 200, cy: 372, hw: 150, hh: 150, lv: {} };
  const LAND = {
    id: 'land', name: '大家さん', tv: '大家さん', spell: 'オーヤサマス', x: 322, y: 686, w: 112, h: 260, face: [0, 0.86], mouth: 0.585, hair: '#8d867c',
    kind: 'boing', pat: [], note: [0], say: ['家賃は？'], draw: drawGranny
  };

  LIST.concat([LAND]).forEach(function (o, i) {
    byId[o.id] = o;
    o.seed = i * 1.7;
    o.cb = {}; o.jump = 0; o.beatNo = 0; o.baseAng = 0;
    o.lv = {}; o.fa = {}; o.fv = {};
    o.vis = 1; o.slip = 0; o.beat = 0; o.poke = 0; o.spinA = 0; o.dir = 1; o.spinDir = 1;
    o.drop = 0; o.dv = 0;
    o.goal = 0; o.mv = 0; o.gaze = null; o.gazeT = 0;
    o.ox = 0; o.oy = 0; o.ang = 0; o.sx = 1; o.sy = 1; o.lift = 0;
    o.cx = o.x; o.cy = o.y - o.h / 2; o.hw = o.w / 2; o.hh = o.h / 2;
    o.on2 = !o.late || o.late <= save.v;
  });
  function total(o) { let n = 0; for (const k in o.lv) n += o.lv[k]; return n; }
  function F(o, k) { return Math.max(0, o.fa[k] || 0) * o.vis; }
  function need() { return Math.min(8, 4 + save.v); }
  /* かぶっている ぼうしと「や〜ち〜ん〜」の 高さ（札や 吹き出しで かくさないため） */
  function headroom(o) { return (o.lv && o.lv.hat ? 10 + 19 * o.lv.hat : 0) + (o.cb && o.cb.rent > 0.3 ? 28 : 0); }
  /* 上の ボタンや 札に かくれない、いちばん上の 高さ */
  function topMin() { return R.side && !chainOn() ? R.y0 + 56 / R.S : R.y0 + (chainOn() ? tipT > 0 ? 164 : 134 : tipT > 0 ? 122 : titleOn ? R.titleB : 84) / R.S; }
  /* まだ 1つも 魔法を かけていない人。題名・目標・指の お手本を 出したままにする */
  function novice() { return save.d.length === 0; }
  let titleOn = true;
  function hideTitle() { titleOn = false; $('title').classList.add('off'); }
  function begin() { touched = true; if (!novice()) hideTitle(); showBar(); }
  /* 吹き出しや お手本の そばに ある音符は 消す */
  function hushNotes(o) {
    notes = notes.filter(function (q) { return Math.abs(q.x - o.cx) > o.hw + 40 || Math.abs(q.y - o.cy) > (o.hh || 0) + 70; });
  }
  function later(sec, fn) { timers.push({ t: sec, fn: fn }); }
  /* 呪文を 3つ 見つけるまでは、れんぞく詠唱・階級・お礼・寸劇を 出さない（はじめは 情報を しぼる） */
  function grown() { return save.d.length >= 3; }
  function showBar() { $('steps').classList.toggle('on', touched && save.d.length > 0); }

  /* 毛の生えぎわを、絵の形から調べておく */
  function buildHair(o) {
    const P = 8, w = o.w + P * 2, h = o.h + P * 2, out = [];
    let data = null;
    try {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.translate(w / 2, o.h + P);
      o.draw(g, 0, o);
      data = g.getImageData(0, 0, w, h).data;
    } catch (e) { data = null; }
    const max = Math.round(clamp(o.w * o.h / 55, 60, 200));
    for (let i = 0; i < 5000 && out.length < max; i++) {
      const x = Math.floor(Math.random() * w), y = Math.floor(Math.random() * h);
      if (data && data[(y * w + x) * 4 + 3] < 200) continue;
      const lx = x - w / 2, ly = y - o.h - P;
      let dx = lx / (o.w / 2), dy = (ly + o.h / 2) / (o.h / 2) * 0.7 + 0.35;
      const m = Math.hypot(dx, dy) || 1;
      dx = dx / m + (Math.random() - 0.5) * 0.5; dy = dy / m + (Math.random() - 0.5) * 0.5;
      out.push([lx, ly, dx, dy]);
    }
    o.roots = out;
  }

  /* ---------- 画面の大きさ ---------- */
  function resize() {
    // 画面に 出ている 絵の 大きさに あわせる（指で 拡大しているときも、ゆびと 線が ずれない）
    R.W = Math.max(1, cv.clientWidth || window.innerWidth); R.H = Math.max(1, cv.clientHeight || window.innerHeight);
    R.dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    R.S = Math.min(R.W / WW, R.H / WH);
    R.ox = (R.W - WW * R.S) / 2; R.oy = (R.H - WH * R.S) / 2;
    R.res = clamp(R.S * R.dpr, 1, 3);
    R.x0 = -R.ox / R.S; R.x1 = WW - R.x0; R.y0 = -R.oy / R.S; R.y1 = WH - R.y0;
    cv.width = bg.width = Math.round(R.W * R.dpr);
    cv.height = bg.height = Math.round(R.H * R.dpr);
    const low = Math.round(8 + R.oy * 0.5);
    document.documentElement.style.setProperty('--cap', low + 'px');
    const side = R.side = R.W >= R.H * 1.5 && R.H <= 500; // スマホを よこに したとき、説明欄は 部屋の 左に 出る（index.html の @media と 同じ条件）
    R.titleB = R.H <= 700 || R.W / R.H >= 0.6 ? 120 : 146; // 題名（と「めざせ」の札）の 下のふち。札を 出す条件は index.html の @media と 同じ
    R.capY = side ? R.y1 - 6 : R.y1 - (low + 74) / R.S; // 下の説明欄の 上のふち
    drawRoom();
  }
  function world(c) { c.setTransform(R.S * R.dpr, 0, 0, R.S * R.dpr, R.ox * R.dpr, R.oy * R.dpr); }

  function drawRoom() {
    const c = bx, x0 = R.x0 - 2, x1 = R.x1 + 2, y0 = R.y0 - 2, y1 = R.y1 + 2, w = x1 - x0;
    let r = 7;
    const rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647; };
    world(c);
    // 砂壁
    c.fillStyle = '#b9ab7a'; c.fillRect(x0, y0, w, FY - y0);
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 2 ? 'rgba(90,72,40,.16)' : 'rgba(255,246,210,.2)';
      c.fillRect(x0 + rnd() * w, y0 + rnd() * (FY - y0), 2, 2);
    }
    // 柱と長押
    c.fillStyle = '#5a3825';
    c.fillRect(x0, 88, w, 13);
    c.fillRect(0, y0, 13, FY - y0); c.fillRect(387, y0, 13, FY - y0);
    c.fillStyle = '#7a5036';
    c.fillRect(x0, 88, w, 3); c.fillRect(0, y0, 3, FY - y0); c.fillRect(387, y0, 3, FY - y0);
    // よこに 広い画面では、左に 押し入れ、右に しょうじが 見える
    if (R.x0 < -40) {
      c.fillStyle = '#5a3825'; c.fillRect(-200, 101, 190, FY - 101); c.fillRect(410, 101, 190, FY - 101);
      [-193, -102].forEach(function (x, i) {
        c.fillStyle = '#e4d8ba'; c.fillRect(x, 108, 85, FY - 124);
        c.save(); c.beginPath(); c.rect(x, 108, 85, FY - 124); c.clip();
        el(c, x + 85 - i * 85, 452, 88, 74); c.fillStyle = '#b9c0a0'; c.fill();
        el(c, x + 10 + i * 60, 462, 60, 52); c.fillStyle = '#8fa088'; c.fill();
        c.restore();
        el(c, i ? x + 13 : x + 72, 286, 6, 9); ink(c, '#5a3825', 2);
      });
      c.fillStyle = '#f3ead0'; c.fillRect(417, 108, 176, FY - 124);
      c.fillStyle = '#8a5a3a';
      for (let i = 1; i < 6; i++) { const t = i === 3 ? 8 : 3; c.fillRect(417 + i * 176 / 6 - t / 2, 108, t, FY - 124); }
      for (let y = 160; y < FY - 30; y += 54) c.fillRect(417, y, 176, 3);
      for (let i = 0; i < 5; i++) { el(c, 461 + Math.cos(i * TAU / 5) * 7, 242 + Math.sin(i * TAU / 5) * 7, 6, 6); c.fillStyle = '#ec9f98'; c.fill(); } // やぶれを 花の紙で なおした あと
    }
    // 窓とカーテンは Life.win が毎コマ描く
    // 棚・くぎ
    rr(c, 194, 372, 64, 8, 2); ink(c, '#8f5530', 2.5);
    line(c, [[206, 381], [206, 392]], K, 4); line(c, [[246, 381], [246, 392]], K, 4);
    el(c, 266, 206, 3, 3); ink(c, K, 0);
    // たたみ
    c.fillStyle = '#a9ae6c'; c.fillRect(x0, FY, w, y1 - FY);
    c.strokeStyle = 'rgba(80,88,40,.22)'; c.lineWidth = 1;
    c.beginPath();
    for (let y = FY + 8; y < y1; y += 4.5) { c.moveTo(x0, y); c.lineTo(x1, y); }
    c.stroke();
    c.fillStyle = '#4d5e3c';
    c.fillRect(x0, 548, w, 8);
    c.beginPath(); c.moveTo(144, FY); c.lineTo(151, FY); c.lineTo(143, 548); c.lineTo(135, 548); c.fill();
    c.beginPath(); c.moveTo(262, 556); c.lineTo(271, 556); c.lineTo(292, y1); c.lineTo(281, y1); c.fill();
    c.fillStyle = '#5a3825'; c.fillRect(x0, FY - 9, w, 11);
    // ざぶとん
    rr(c, 22, 620, 122, 24, 11); ink(c, '#93402f', 3);
    line(c, [[34, 632], [132, 632]], '#b9614a', 2.5);
  }

  /* ---------- 毎コマの計算 ---------- */
  const PUSH = { fridge: 40, clock: 18 }; // ふすまに おされて よる、いちばん 大きい 幅（となりの物に ぶつからない ところまで）
  function updateObj(o, dt) {
    const hide = visit && visit.hide && o !== LAND && o.slip <= 0;
    o.vis += ((hide ? 0 : 1) - o.vis) * Math.min(1, dt * (hide ? 16 : 9));
    o.slip = Math.max(0, o.slip - dt);
    o.beat = Math.max(0, o.beat - dt * 5);
    o.poke = Math.max(0, o.poke - dt * 2.6);
    for (const k in o.lv) {
      const a = o.fa[k] || 0;
      o.fv[k] = ((o.fv[k] || 0) + (o.lv[k] - a) * 190 * dt) * Math.exp(-13 * dt);
      o.fa[k] = a + o.fv[k] * dt;
    }
    const cb = o.cb;
    COMBOS.forEach(function (m) { cb[m.id] = Math.min(1, F(o, m.a)) * Math.min(1, F(o, m.b)); });
    o.jump = Math.max(0, o.jump - dt * 3.2);
    if (o.drop < 0) {
      o.dv += 1900 * dt;
      o.drop += o.dv * dt;
      if (o.drop >= 0) {
        Snd.S.thud();
        if (o.dv > 260) { o.dv *= -0.28; o.drop = -0.01; } else { o.drop = 0; o.dv = 0; }
        o.poke = 1;
      }
    }
    const jig = Math.sin(o.poke * 14) * 0.12 * o.poke, bt = o.beat * 0.07;
    const tall = F(o, 'tall'), short = F(o, 'short'), legs = F(o, 'legs'), fl = F(o, 'float'), sh = F(o, 'shake');
    const grown = o.w > 120 ? 0.2 : 0.3;
    o.sx = (1 + grown * F(o, 'wide')) * (1 + bt - jig);
    o.sy = (1 + (o.h > 120 ? 0.2 : 0.32) * tall) / (1 + 0.45 * short) * (1 - bt + jig);
    const l1 = Math.min(1, legs);
    o.lift = l1 * (20 + 11 * Math.max(0, legs - 1));
    const ph = time * 1.1 + o.seed;
    o.mv += (o.goal - o.mv) * Math.min(1, dt * 5);
    o.ox = Math.sin(ph) * 20 * l1 + o.mv * o.vis;
    if (o !== LAND) o.ox -= wind() * 22 * Math.min(1, fl); // 魔法の せんぷうきに 吹かれる
    o.walk = Math.cos(ph) * l1;
    o.oy = -o.lift - fl * 22 - Math.sin(time * 1.9 + o.seed) * 6 * Math.min(1, fl) - Math.abs(Math.sin(time * 7 + o.seed)) * 3 * l1 + o.drop;
    if (sh > 0.02) { o.ox += (Math.random() - 0.5) * 2.4 * sh; o.oy += (Math.random() - 0.5) * 1.6 * sh; }
    const spin = F(o, 'spin');
    if (spin > 0.02) o.spinA = (o.spinA + dt * 1.1 * spin * o.spinDir) % TAU; else o.spinA *= Math.exp(-8 * dt);
    o.ang = o.baseAng + o.dir * 0.27 * F(o, 'tilt') + Math.PI * F(o, 'flip') + o.spinA * o.vis + Math.sin(time * 7 + o.seed) * 0.05 * l1;
    // 合体魔法の動き
    const sd = o.seed;
    if (o.jump > 0) o.oy -= Math.sin((1 - o.jump) * Math.PI) * 14;
    if (cb.walk > 0.01) {
      const wk = cb.walk * (o === LAND && visit ? visit.k : 1), p2 = time * 0.55 + sd;
      o.ox += ((o === LAND ? 185 + Math.sin(p2) * 105 : 200 + Math.sin(p2) * 135) - o.x - o.ox) * wk; // 大家さんは ふすまの 手前で 引きかえす
      o.oy -= (26 + Math.sin(time * 1.4 + sd) * 12) * wk;
      if (wk > 0.5) o.walk = Math.cos(p2);
    }
    if (cb.model > 0.01) o.ox += Math.sin(ph) * 26 * cb.model;
    if (cb.taiso > 0.01) { o.oy -= Math.abs(Math.sin(time * 5)) * 10 * cb.taiso; o.ang += Math.sin(time * 2.5) * 0.13 * cb.taiso; }
    if (cb.jelly > 0.01) {
      const pu = Math.max(0, Math.sin(time * 2.6 + sd)) * cb.jelly;
      o.sx *= 1 + 0.13 * pu; o.sy *= 1 - 0.15 * pu; o.oy -= 18 * pu; o.ox += Math.sin(time * 0.7 + sd) * 24 * cb.jelly;
    }
    if (cb.ufo > 0.01) { o.ox += Math.sin(time * 1.3 + sd) * 32 * cb.ufo; o.oy += Math.sin(time * 2.6 + sd) * 6 * cb.ufo; }
    if (cb.scrub > 0.01) o.ox += Math.sin(time * 8 + sd) * 11 * cb.scrub;
    if (cb.break > 0.01) { o.ox += Math.sin(time * 6) * 8 * cb.break; o.oy -= Math.abs(Math.sin(time * 6)) * 7 * cb.break; }
    if (cb.enka > 0.01) o.ang += Math.sin(time * 1.5 + sd) * 0.12 * cb.enka;
    if (cb.sumo > 0.01) {
      const q = time / 1.25 + sd, nb = Math.floor(q);
      o.ang += Math.sin(q * Math.PI) * 0.24 * cb.sumo;
      if (nb !== o.beatNo) { o.beatNo = nb; if (cb.sumo > 0.6) stomp(o); }
    }
    habit(o, tall, short);
    // 大家さんの ふすまに おされて、右はしの 物は 左へ よる（魔法や 冷や汗が かくれないように）
    if (visit && PUSH[o.id]) o.ox -= clamp(o.x + o.ox + o.w / 2 + 6 - landEdge(), 0, PUSH[o.id]);
    if (o.on) {
      // ちゃぶだいが かたむいたら、のっている物も 板に そって かたむく。立ちすぎたら 水平に もどす
      const p = byId[o.on], q = p.ang - Math.PI * Math.round(p.ang / Math.PI), over = Math.max(0, Math.abs(q) - 1);
      const m = q * (1 - over / (Math.PI / 2 - 1)), sn = Math.sin(m), cs = Math.cos(m), hh = o.h * o.sy / 2;
      const rx = o.x - p.x, ry = o.y - p.y + p.h - p.h * p.sy / 2; // 板の まんなかから 見た 足もと
      o.ox += p.ox + rx * cs - ry * sn - rx + sn * hh;
      o.oy += p.oy - (p.sy - 1) * p.h + rx * sn + ry * cs - ry + (1 - cs) * hh;
      o.oy += 14 * p.sy * (1 - Math.cos(p.ang)) / 2; // ひっくり返った ちゃぶだいでは、板の うらに のる（宙に うかない）
      o.ang += m;
    }
    o.hw = o.w * o.sx / 2; o.hh = o.h * o.sy / 2;
    if (o !== LAND && !o.on) { // ふとったり 歩いたりしても、画面の外へ はみ出さない
      const a = R.x0 + o.hw + 3 - o.x, b = R.x1 - o.hw - 3 - o.x;
      if (a < b) o.ox = clamp(o.ox, a, b);
    }
    o.cx = o.x + o.ox; o.cy = o.y + o.oy - o.hh;
  }

  /* 直線の魔法の くせ：いねむり（ななめ）・せのび（上）・たちあがろうとして つぶれる（下）・ふかい いき（よこ） */
  function habit(o, tall, short) {
    const wide = Math.min(1, F(o, 'wide')), tilt = Math.min(1, F(o, 'tilt'));
    const was = o.cyc || 0, k = o.cyc = (time * 0.17 + o.seed * 0.37) % 1;
    tall = Math.min(1, tall); short = Math.min(1, short);
    if (wide > 0.02) { const b = Math.sin(time * 2.1 + o.seed) * wide; o.sx *= 1 + 0.045 * b; o.sy *= 1 - 0.03 * b; }
    if (tall > 0.02) { const p = Math.pow(Math.max(0, Math.sin(k * TAU)), 4) * tall; o.sy *= 1 + 0.13 * p; o.sx *= 1 - 0.07 * p; }
    if (short > 0.02) o.sy *= 1 + 0.32 * short * (k < 0.75 ? k / 0.75 : Math.max(0, 1 - (k - 0.75) * 30));
    if (tilt > 0.02) {
      const q = k < 0.8 ? Math.pow(k / 0.8, 3) * 0.34 : Math.cos((k - 0.8) * 60) * 0.34 * Math.exp(-(k - 0.8) * 26);
      o.ang += o.dir * q * tilt;
    }
    if (visit || home || o === LAND) return;
    if (short > 0.6 && was < 0.75 && k >= 0.75) o.poke = Math.max(o.poke, 0.8);
    if (tilt > 0.6 && was < 0.8 && k >= 0.8 && !bubbles.length && !casts.length && !stroke && Math.random() < 0.5) speak(o, pick1(['……はっ', '寝てません', '……いま 何時？']));
  }

  function wind() { const f = byId.fan; return f.on2 ? Math.min(1, total(f) * 0.34) * f.vis : 0; }

  /* どすこい：ふむと、まわりがはねる */
  function stomp(o) {
    quake = 1;
    Snd.S.stomp();
    LIST.forEach(function (q) { if (q !== o && q.on2 && !q.on && !q.air && q.jump <= 0) q.jump = 1; });
  }

  /* ---------- 家具を描く ---------- */
  function drawBody(c, o, clone) {
    const px = F(o, 'pixel'), rb = F(o, 'rainbow'), wb = F(o, 'wobble');
    if (px < 0.05 && rb < 0.05 && wb < 0.05) { o.draw(c, time, o); return; }
    const P = 26, w = o.w + P * 2, h = o.h + P * 2;
    const cell = 1 + (3 + 1.7 * px) * Math.min(1, px);
    const res = px > 0.05 ? 1 / cell : clone ? Math.max(1, R.res * 0.5) : R.res; // こぶんは 小さいので あらくてよい
    const step = clone ? 8 : 4;
    const cw = Math.max(2, Math.ceil(w * res)), ch = Math.max(2, Math.ceil(h * res));
    if (scr.width < cw) scr.width = cw;
    if (scr.height < ch) scr.height = ch;
    sx.setTransform(1, 0, 0, 1, 0, 0);
    sx.globalCompositeOperation = 'source-over';
    sx.clearRect(0, 0, scr.width, scr.height);
    sx.setTransform(res, 0, 0, res, (o.w / 2 + P) * res, (o.h + P) * res);
    o.draw(sx, time, o);
    if (rb > 0.05) {
      const g = sx.createLinearGradient(-o.w / 2, -o.h, o.w / 2, 0);
      const a = Math.min(0.7, 0.3 + rb * 0.13) * Math.min(1, rb);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, 'hsla(' + Math.round((time * 45 + i * 55) % 360) + ',88%,58%,' + a.toFixed(3) + ')');
      sx.globalCompositeOperation = 'source-atop';
      sx.fillStyle = g;
      sx.fillRect(-o.w / 2 - P, -o.h - P, w, h);
      sx.globalCompositeOperation = 'source-over';
    }
    c.save();
    c.imageSmoothingEnabled = px <= 0.05;
    const X = -o.w / 2 - P, Y = -o.h - P;
    if (wb > 0.05) {
      const amp = (2.5 + 3 * wb) * Math.min(1, wb);
      for (let y = 0; y < h; y += step) {
        const s = Math.min(step, h - y);
        c.drawImage(scr, 0, y * res, cw, s * res, X + Math.sin(y * 0.075 + time * 4.2) * amp, Y + y, cw / res, s + 0.5);
      }
    } else c.drawImage(scr, 0, 0, cw, ch, X, Y, cw / res, ch / res);
    c.restore();
  }

  function drawFigure(c, o, clone) {
    const w = o.w * o.sx, h = o.h * o.sy;
    const gh = F(o, 'ghost');
    if (gh > 0.02) c.globalAlpha = Math.max(0.16, 1 - gh * 0.28);

    // あし
    const legs = F(o, 'legs');
    if (legs > 0.04) {
      const L = o.lift, sp = Math.max(9, w * 0.22);
      for (let i = -1; i <= 1; i += 2) {
        const s = Math.sin(time * 7 + o.seed + (i > 0 ? Math.PI : 0));
        const fx = i * sp + s * 9, fy = L - Math.max(0, Math.cos(time * 7 + o.seed + (i > 0 ? Math.PI : 0))) * 5;
        line(c, [[i * sp, -5], [i * sp + s * 3 + o.walk * 3, L * 0.5], [fx, fy - 2]], K, 10);
        line(c, [[i * sp, -5], [i * sp + s * 3 + o.walk * 3, L * 0.5], [fx, fy - 2]], '#efb88d', 5.5);
        el(c, fx + (o.walk >= 0 ? 4 : -4), fy - 2, 8, 4.5); ink(c, '#efb88d', 2.5);
      }
    }

    c.save();
    c.translate(0, -h / 2); c.rotate(o.ang); c.translate(0, h / 2);
    c.save();
    c.scale(o.sx, o.sy);
    drawBody(c, o, clone);
    // 毛
    const hair = F(o, 'hair');
    if (hair > 0.05 && o.roots) {
      const n = Math.min(o.roots.length, Math.floor(o.roots.length * (0.25 + 0.25 * hair))), len = (6 + 5 * hair) * Math.min(1, hair);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const q = o.roots[i], sw = Math.sin(time * 2.4 + q[0] * 0.08 + i) * 2.5;
        c.moveTo(q[0], q[1]);
        c.quadraticCurveTo(q[0] + q[2] * len * 0.6, q[1] + q[3] * len * 0.3, q[0] + q[2] * len + sw, q[1] + q[3] * len + 2);
      }
      c.strokeStyle = o.hair || '#4a3226'; c.lineWidth = 2; c.lineCap = 'round'; c.stroke();
    }
    c.restore();

    const fx = o.face[0] * w, fy = -o.face[1] * h, base = clamp(Math.min(o.w, o.h) * 0.13, 5.5, 10);
    Fx.dog(c, o, time, w, h);
    // うで
    const arms = F(o, 'arms'), hands = [];
    const cover = o.cb.peek > 0.05 ? o.cb.peek * clamp(Math.sin(time * 1.7 + o.seed) * 3 + 0.5, 0, 1) : 0;
    if (arms > 0.04) {
      const L = (14 + 13 * arms) * Math.min(1, arms);
      for (let i = -1; i <= 1; i += 2) {
        const wv = Math.sin(time * 5 + o.seed + i) * 0.5 + o.beat * 0.5 + Math.sin(time * 5) * 0.9 * o.cb.taiso;
        const ax = i * w * 0.44, ay = -h * 0.42;
        let hx = ax + i * L * 0.75, hy = ay - L * (0.55 + wv * 0.6);
        hx += (fx + i * base * 1.1 - hx) * cover; hy += (fy - hy) * cover;
        c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + i * L * 0.8, ay + L * 0.35, hx, hy);
        c.strokeStyle = K; c.lineWidth = 9; c.lineCap = 'round'; c.stroke();
        c.strokeStyle = '#efb88d'; c.lineWidth = 5; c.stroke();
        if (cover > 0.02) hands.push([hx, hy]); else { el(c, hx, hy, 7, 7); ink(c, '#fdf6e6', 2.5); }
      }
    }
    // め
    const eyes = F(o, 'dot');
    if (eyes > 0.04) {
      const big = 1 + 0.4 * clamp(eyes - 2, 0, 1); // 3段階めは 数でなく 大きさ
      const r = base * big * Math.min(1.15, eyes) * (1 + 0.25 * (o.cb.peek || 0) * (1 - cover)), blink = (time + o.seed) % 3.9 < 0.13;
      const spots = [[-1.1 * big, 0], [1.1 * big, 0], [0, -1.9 * big]];
      const n = eyes > 1.5 ? 3 : 2;
      const see = o.gaze && time < o.gazeT ? { x: o.gaze.cx, y: o.gaze.cy } : look;
      const a = Math.atan2(see.y - o.cy, see.x - o.cx) - o.ang;
      for (let i = 0; i < n; i++) {
        const ex = fx + spots[i][0] * base, ey = fy + spots[i][1] * base;
        if (blink) { line(c, [[ex - r * 0.8, ey], [ex + r * 0.8, ey]], K, 3); continue; }
        el(c, ex, ey, r, r); ink(c, '#fffdf5', 2.5);
        el(c, ex + Math.cos(a) * r * 0.42, ey + Math.sin(a) * r * 0.42, r * 0.46, r * 0.46); ink(c, K, 0);
      }
    }
    hands.forEach(function (q) { const g = Math.max(7, base * 1.15 * cover); el(c, q[0], q[1], g, g); ink(c, '#fdf6e6', 2.5); });
    Fx.shades(c, o, fx, fy, base);
    // くち
    const sing = F(o, 'sing');
    if (sing > 0.04) {
      const s = Math.min(1, sing), rx = (4.5 + 1.8 * sing) * s, ry = (2 + (2.5 + 2.2 * sing) * (0.25 + o.beat)) * s;
      const my = (o.mouth ? -o.mouth * h : fy + base * 1.5) + ry;
      el(c, fx, my, rx, ry); ink(c, '#8c2f2a', 2.5);
      if (ry > 4) { el(c, fx, my + ry * 0.45, rx * 0.55, ry * 0.35); ink(c, '#ec8f86', 0); }
    }
    // ぼうし
    const hats = F(o, 'hat');
    for (let i = 0; i < 3; i++) {
      const s = clamp(hats - i, 0, 1.15);
      if (s < 0.05) break;
      const col = ['#e0a93f', '#d8604a', '#5d9fa8'][i];
      c.save();
      c.translate(fx + Math.sin(time * 2 + i) * i, -h + 4 - i * 19);
      c.scale(s, s);
      c.beginPath(); c.moveTo(-13, 0); c.lineTo(0, -28); c.lineTo(13, 0); c.closePath(); ink(c, col, 2.5);
      line(c, [[-6, -10], [5, -7]], '#f7efd9', 2.5);
      el(c, 0, -29, 4, 4); ink(c, '#f7efd9', 2);
      c.restore();
    }
    c.restore();

    // こぶん
    if (!clone) {
      const cp = F(o, 'copy');
      for (let i = 0; i < 3; i++) {
        const s = clamp(cp - i, 0, 1.15);
        if (s < 0.05) break;
        // 右の端に いる物と 大家さんは、1体めを 左に出す（画面の外や ふすまの うらに かくれないように）
        const land = o === LAND && !!visit, d = land || o.x > 290 ? -1 : 1;
        const side = [d, -d, d][i], k = 0.42 * s, half = o.w * k / 2 + 3, at = o.x + o.ox;
        c.save();
        const hop = Math.abs(Math.sin(time * 5 + i * 1.3 + o.seed)) * 5;
        let kx = clamp(side * (w * 0.5 + o.w * 0.2 + (i === 2 ? o.w * 0.42 : 0)), R.x0 + half - at, (land ? landEdge() : R.x1) - half - at), ky = (o.air ? 0 : 6) - hop;
        const ob = o.cb.orbit;
        if (ob > 0.02) { // 衛星になって まわりを まわる
          const a = time * 1.7 + i * TAU / 3;
          kx += (Math.cos(a) * (w * 0.55 + o.w * 0.25 + 10) - kx) * ob;
          ky += (-h * 0.5 + o.h * 0.2 + Math.sin(a) * (h * 0.35 + 8) - ky) * ob;
        }
        c.translate(kx, ky);
        c.scale(k, k);
        drawFigure(c, o, true);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }

  function drawObj(o) {
    const c = ctx;
    if (o.cord) {
      const top = o.y + o.oy - o.h * o.sy, ex = o.x + o.ox;
      c.beginPath(); c.moveTo(o.x, R.y0);
      c.quadraticCurveTo(o.x + (top < 90 ? 34 : 0), top * 0.6, ex, top + 2);
      c.strokeStyle = K; c.lineWidth = 3; c.stroke();
    }
    if (!o.air && !o.on) {
      const up = clamp(-(o.oy + o.lift) / 160, 0, 0.7);
      c.fillStyle = 'rgba(48,40,14,' + (0.26 * (1 - up)).toFixed(3) + ')';
      el(c, o.x + o.ox, o.y, o.hw * (1.05 - up * 0.4), 7); c.fill();
    }
    c.save();
    c.translate(o.x + o.ox, o.y + o.oy);
    Fx.back(c, o, time);
    drawFigure(c, o, false);
    Fx.front(c, o, time);
    c.restore();
    // ふつうのフリ中の冷や汗
    if (visit && visit.hide && o.vis < 0.4 && total(o) > 0) {
      const y = (time * 26 + o.seed * 9) % 22, x = o.cx + o.hw * 0.75, yy = o.cy - o.hh * 0.75 + y;
      c.beginPath(); c.moveTo(x, yy - 8); c.quadraticCurveTo(x + 7, yy + 3, x, yy + 4); c.quadraticCurveTo(x - 7, yy + 3, x, yy - 8); c.closePath();
      ink(c, '#a9dcec', 2);
    }
  }

  /* ---------- 魔法陣 ---------- */
  function toPath(pts) {
    const p = new Path2D();
    pts.forEach(function (q, i) { if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); });
    return p;
  }
  function mirror(c, path, wide, thin) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? '#fff0c4' : '#d23c1c';
      c.lineWidth = pass ? thin : wide;
      for (let i = 0; i < 6; i++) {
        c.save(); c.rotate(i * TAU / 6); c.stroke(path); c.scale(-1, 1); c.stroke(path); c.restore();
      }
    }
  }
  function ring(c, r) {
    c.beginPath(); c.arc(0, 0, r, 0, TAU);
    c.strokeStyle = '#d23c1c'; c.lineWidth = 6; c.stroke();
    c.strokeStyle = '#fff0c4'; c.lineWidth = 2.2; c.stroke();
  }
  const HUSH = 0.2; // 詠唱が おわってから「ぷすん」までの 間
  /* 部屋じゅうの 魔法陣は 1枚。家具と 大家さんのときは、うしろに 濃く、まえ（over）に うすく 描く。
     だれに かけたのかが 見えたまま、文字は まえで 読める */
  function solo(q) { return q.o === ROOM; }
  /* 同じ相手に あとから 重ねた 詠唱が あるか。前の文字は 引っこめて、文字どうしが 重ならないようにする */
  function older(q) { return casts.lastIndexOf(q) < casts.map(function (z) { return z.o; }).lastIndexOf(q.o); }
  function drawCast(q, over) {
    if (over && (solo(q) || (older(q) && q.t < q.dur))) return;
    const c = ctx, k = clamp(q.t / q.dur, 0, 1), o = q.o;
    const e = 1 - Math.pow(1 - Math.min(1, k * 4), 3);
    const s = 1 + (q.fit - 1) * e;
    c.save();
    c.translate(castX(q), castY(q));
    if (k >= 1) { if (over || solo(q)) Fx.twinkle(c, (q.t - q.dur) / HUSH); c.restore(); return; }
    if (k > 0.9) { const z = Math.max(0.03, 1 - (k - 0.9) * 10); c.scale(z, z); }
    if (!over) {
      Fx.gather(c, q.R, q.t, k);
      c.save(); c.rotate(-k * 1.2); Fx.deco(c, q.R * e, q.rank, q.t); c.restore();
    }
    if (!over || o !== LAND) { // 大家さんの 顔の まえには 線を 出さない（表情が 見えるように）
      c.save(); c.rotate(k * k * 1.6); c.scale(s, s);
      c.globalAlpha = over ? (q.R < 70 ? 0.14 : 0.22) : o === ROOM ? 0.7 : o === LAND ? 0.6 : 1; // 大家さんの うしろの ちゃぶだいや やかんも 見えるように。ネコなど 小さい物は 線が こみあうので、もっと うすく
      mirror(c, q.path, (over ? 2.6 : 4.5) / s, (over ? 1.4 : 2) / s); c.restore();
    }
    c.globalAlpha = over ? 0.4 : 1;
    ring(c, q.R * e); ring(c, (q.R + 23) * e);
    c.globalAlpha = 1;
    if (!over && (!solo(q) || older(q))) { c.restore(); return; }
    const n = o === ROOM ? 54 : 26, show = Math.min(n, Math.ceil(k * 1.25 * n));
    c.rotate(-k * 0.9);
    c.font = '800 ' + (o === ROOM ? 17 : 14) + 'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (let i = 0; i < show; i++) {
      c.save(); c.rotate(i * TAU / n); c.translate(0, -(q.R + 11.5) * e);
      const ch = q.text[i % q.text.length];
      c.strokeStyle = '#8f2410'; c.lineWidth = 4; c.strokeText(ch, 0, 0);
      c.fillStyle = '#fff0c4'; c.fillText(ch, 0, 0);
      c.restore();
    }
    c.restore();
  }

  /* 魔法陣が 画面の端で 切れないように、中心を 少し 内がわへ */
  function castX(q) {
    const o = q.o;
    if (o === ROOM) return o.cx;
    const m = o === LAND ? q.R + 30 : rim(q) + 7;
    return clamp(o === LAND ? o.cx + Math.sin(o.ang) * o.hh * 0.5 : o.cx, R.x0 + m, R.x1 - m);
  }
  /* 大家さんは 顔の うしろに 後光のように 出す。低い所の 家具は、下の欄に かくれないよう 少し 上へ */
  function castY(q) {
    const o = q.o;
    if (o === ROOM) return o.cy;
    if (o === LAND) return Math.min(o.cy - Math.cos(o.ang) * o.hh * 0.5, R.capY - rim(q) - 4); // さかさまのときは 顔が 下に くる
    return Math.max(o.cy - 24, Math.min(o.cy, R.capY - rim(q) - 4));
  }
  /* かざりを ふくめた 魔法陣の 半径 */
  function rim(q) { return q.R + (q.rank >= 4 ? 50 : q.rank >= 3 ? 34 : 23); }

  /* 大きな札や お知らせの紙が、いま かくしている 高さ [上, 下]。出ていなければ null */
  function cover() {
    if (slip) return [100, 400];
    const b = banners[0];
    const y = b ? b.y || 322 : 0;
    return b && b.t > 0 ? [y - 56, y + (b.sub ? 70 : 44)] : null;
  }
  /* 合体や とくいわざの 札が、いま かわったばかりの 相手（れいぞうこ など）を かくすときは、札を 下に出す */
  function bannerY(o) { return o !== ROOM && o.cy - o.hh < 366 && o.cy + o.hh > 266 ? 540 : 322; }
  function covered(top, bottom) { const z = cover(); return !!z && bottom > z[0] && top < z[1]; }
  /* 詠唱中の 魔法陣に かかる 場所か（x は まんなか）。文字の 上に 吹き出しや 紙きれを 重ねない */
  function ringed(x, w, top, bottom) {
    return casts.some(function (q) {
      const cx = castX(q), cy = castY(q);
      return q.t < q.dur && Math.hypot(cx - clamp(cx, x - w / 2, x + w / 2), cy - clamp(cy, top, bottom)) < q.R + 25;
    });
  }
  /* 吹き出し・紙きれの 残り時間。かくれている あいだは 止めて、あとで 見せる。もう 読めたものや 待たせすぎたものは 消す */
  function stays(b, life, seen, dt) {
    if (!b.hid) { b.t += dt; return b.t < life; }
    if (!cover()) b.hold = (b.hold || 0) + dt;
    return b.t < seen && (b.hold || 0) < 3;
  }

  /* ほかの札と 重ならず、下の欄や 上の ボタンにも かくれない 場所を さがす */
  function cardSpot(x, y, W, H) {
    const z = cover(), all = z ? placed.concat([{ x: 200, y: z[1], w: 340, h: z[1] - z[0] }]) : placed; // 大きな札も よける
    const hit = function (a, b) { return all.some(function (p) { return Math.abs(a - p.x) < (W + p.w) / 2 + 3 && Math.abs(b - (p.y - p.h / 2)) < (H + p.h) / 2 + 3; }); };
    const inside = function (a, b) { return a - W / 2 >= 4 && a + W / 2 <= WW - 4 && b - H / 2 >= R.y0 + 88 / R.S && b + H / 2 <= R.capY - 3; };
    if (!hit(x, y)) return [x, y];
    const above = [], beside = [], below = [];
    all.forEach(function (p) {
      const mid = p.y - p.h / 2, dx = (p.w + W) / 2 + 6;
      above.push([x, p.y - p.h - H / 2 - 5]); below.push([x, p.y + H / 2 + 5]);
      beside.push([p.x - dx, mid], [p.x + dx, mid]);
    });
    const spots = above.concat(beside, below);
    return spots.filter(function (s) { return inside(s[0], s[1]) && !hit(s[0], s[1]); })[0] || [x, y];
  }

  /* 見分けた形を、魔法陣のそばに 大きく出す（形 → 効果）。
     大家さんのときは 出さない。下の欄に 同じことが 出ていて、顔と セリフを 見てほしいので */
  function drawCard(q) {
    if (q.o === LAND) return;
    const c = ctx, k = Math.min(1, q.t * 7), r = rim(q), H = 48;
    c.font = '800 21px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';
    const W = c.measureText(q.sp.name).width + 88, cy = castY(q);
    const x = clamp(castX(q), W / 2 + 6, WW - W / 2 - 6);
    let y = cy - r - H / 2 - 6;
    if (y - H / 2 < R.y0 + 88 / R.S) y = cy + r + H / 2 + 6;
    y = Math.min(y, R.capY - H / 2 - 4);
    const at = cardSpot(x, y, W, H);
    placed.push({ x: at[0], y: at[1] + H / 2, w: W, h: H });
    c.save();
    c.globalAlpha = k;
    c.translate(at[0], at[1]); c.scale(1.35 - 0.35 * k, 1.35 - 0.35 * k);
    rr(c, -W / 2, -H / 2, W, H, 8); ink(c, '#ffe2a0', 3);
    if (q.sp.id === 'dot') { el(c, 26 - W / 2, 0, 6, 6); ink(c, '#c93a1e', 0); }
    else line(c, q.sp.pts.map(function (p) { return [26 - W / 2 + p[0] * 14, p[1] * 14]; }), '#c93a1e', 4);
    line(c, [[50 - W / 2, 0], [64 - W / 2, 0]], K, 3); line(c, [[59 - W / 2, -5], [64 - W / 2, 0], [59 - W / 2, 5]], K, 3);
    c.font = '800 21px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = K; c.fillText(q.sp.name, 74 - W / 2, 1);
    c.restore();
  }

  /* pad を わたすと、その はんいに 家具が ないとき null。わたさないと、いちばん近い家具 */
  function pickObj(x, y, pad) {
    let best = null, area = 1e12, near = null, nd = 1e12;
    const m = pad === undefined ? 5 : pad;
    LIST.forEach(function (o) {
      if (!o.on2) return;
      const dx = Math.max(0, Math.abs(x - o.cx) - o.hw - m), dy = Math.max(0, Math.abs(y - o.cy) - o.hh - m);
      const d = dx * dx + dy * dy, a = o.hw * o.hh;
      if (d === 0 && a < area) { area = a; best = o; }
      if (d < nd) { nd = d; near = o; }
    });
    return best || (pad === undefined ? near : null);
  }

  /* off：お手本を なぞろうとして 別の形に なったとき、その お手本の呪文 */
  function startCast(o, res, pts, off) {
    undoOff(); hideTitle();
    notes = []; // 「形 → 効果」の札に 音符が 重ならないように
    const sp = spellById[res.v], text = sp.inc + '・' + o.spell + '・';
    // 大家さんには どこに かいても とどくので、線の まんなかを 基準にする
    const mid = o === LAND && pts.length ? Shape.box(pts) : o;
    let rel = res.v === 'dot' ? [[0, -34], [0, -26]] : pts.map(function (p) { return [p[0] - mid.cx, p[1] - mid.cy]; });
    let m = 1;
    rel.forEach(function (p) { m = Math.max(m, Math.hypot(p[0], p[1])); });
    // 端に ある物の 魔法陣は 小さめにして、画面から はみ出させない
    const edge = Math.min(o.cx - R.x0, R.x1 - o.cx) - 30;
    // 大家さんは 顔を かこむ 大きさまで。ちゃぶだいや やかんに 輪と 文字が かぶりにくいように
    const rad = o === ROOM ? 164 : o === LAND ? clamp(edge, 72, 78) : Math.max(54, Math.min(edge, clamp(Math.max(o.hw, o.hh) * 0.8, 52, 92)));
    if (o === LAND && visit) { visit.flash = 1.1; visit.word = pick1(['……お経？', '背中が ムズムズ\nするねえ', 'いま なにか\n聞こえた？']); }
    if (casts.length >= 4) finishCast(casts.shift());
    const asked = !!wish && wish.o === o && wish.sp === sp;
    if (asked) wish = null;
    const rank = rankNo(), quick = 1 - rank * 0.06; // 階級が 上がると 早口になる
    casts.push({ o: o, res: res, sp: sp, asked: asked, rank: rank, path: toPath(rel), R: rad, fit: rad * 0.93 / m, text: text, t: 0, dur: Snd.chantLen(sp.inc + o.spell, quick) });
    // 目のある家具は、いま 魔法を かけられている 相手を じっと見る
    LIST.forEach(function (p) { if (p !== o && p.lv.dot && o !== ROOM) { p.gaze = o; p.gazeT = time + casts[casts.length - 1].dur + 1.6; } });
    if (o !== LAND && grown()) {
      chain++; chainT = CHAIN;
      if (chain > 1) Snd.S.poke(Math.min(14, chain * 2));
    }
    Snd.chant(sp.inc + '・' + o.spell, quick, o === LAND ? 0 : [0, 4, 7, 12][Math.max(0, chain - 1) % 4]);
    say(sp.inc + '・' + o.spell + '！', off ? '「' + off.mark + '」でなく「' + sp.mark + '」に 見えた' : '「' + sp.mark + '」なので「' + sp.name + '」', false, sp);
  }

  /* ---------- れんぞく詠唱：詠唱が 終わって 少しのあいだに つぎを かくと つながる ---------- */
  const CHAIN = 1.6;
  let chain = 0, chainT = 0, chainEnd = null; // chainEnd：おわったあと、上の札に 少しだけ 出す 結果
  const RUMOR = [[8, 'お寺から 見学の 申しこみが 来た'], [5, '町内で うわさに なっている'], [3, '下の 階の 人が 手を あわせた']];
  function updateChain(dt) {
    if (chainEnd) { chainEnd.t += dt; if (chainEnd.t > 2) chainEnd = null; }
    if (!chain) return;
    if (casts.length) { chainT = CHAIN; return; }
    if (!stroke) chainT -= dt; // かいている あいだは 待つ
    if (chainT <= 0) endChain();
  }
  /* quiet：大家さんが 入ってくるとき。お祝いの札や 拍手は 出さない */
  function endChain(quiet) {
    const n = chain, old = save.r;
    chain = 0;
    if (n < 2 || visit) return;
    save.r = Math.max(old > 0 ? 0 : -RENT0, old - n * 100);
    const best = n > save.n;
    if (best) save.n = n;
    store(); label();
    const cut = old - save.r;
    // 2連は 上の札だけ
    chainEnd = { t: 0, text: n + '連！' + (cut ? ' 家賃 −' + cut.toLocaleString() + '円' : '') };
    if (n >= 3 && !quiet) {
      // うわさは 札に まとめる。下の欄は 魔法の結果を 残しておく
      guideT = Math.max(guideT, 3);
      if (banners.length < 3) banners.push({ t: 0, dur: 2.3, top: best ? 'れんぞく詠唱 自己ベスト' : 'れんぞく詠唱', text: n + '連（効果は べつべつ）', sub: RUMOR.filter(function (q) { return n >= q[0]; })[0][1], col: '#3f7a66' });
      Snd.S.clap();
      LIST.forEach(function (o) { if (o.on2 && !o.on && o.drop === 0) o.jump = 1; });
    }
    rentGoal(old);
  }
  /* 家賃が 0円や −18,000円に とどいたときの お祝い */
  function rentGoal(old) {
    if (save.r === 0 && old > 0 && save.e) { // 値上げの あとの 2回目からは、小さな札だけ。終わりの画面で 何度も とめない
      banners.push({ t: 0, top: 'もどってきた', text: '家賃 0円', col: '#3f7a66', lite: 1 });
    } else if (save.r === 0 && old > 0) {
      save.e = 1; store();
      ending = 'zero';
      banners.push({ t: 0, top: '四畳半の 奇跡', text: '家賃 0円 達成！', horn: true }); // ファンファーレは 札が 出た しゅんかんに
      LIST.forEach(function (o) { if (o.on2) { o.lv.hat = Math.max(1, o.lv.hat || 0); o.lv.rainbow = Math.max(1, o.lv.rainbow || 0); } });
    }
    if (save.r === -RENT0 && !save.z) {
      save.z = 1; store();
      ending = 'swap';
      banners.push({ t: 0, top: '家賃が 一周した', text: 'あなたが 大家さん', col: '#3f7a66', horn: true });
      LIST.forEach(function (o) { if (o.on2) { o.lv.hat = 3; o.lv.arms = Math.max(1, o.lv.arms || 0); } });
    }
  }
  /* 同時に となえている 魔法陣を、光の線で つなぐ */
  function drawLinks(c) {
    const on = casts.filter(function (q) { return q.o !== ROOM && q.o !== LAND && q.t < q.dur; });
    for (let i = 1; i < on.length; i++) {
      const ax = castX(on[i - 1]), ay = castY(on[i - 1]), bx1 = castX(on[i]), by = castY(on[i]), pts = [];
      const L = Math.hypot(bx1 - ax, by - ay);
      if (L < 20) continue;
      for (let k = 0; k <= 8; k++) {
        const w = k % 8 ? Math.sin(k * 2.7 + Math.floor(time * 14) * 1.9) * 9 : 0;
        pts.push([ax + (bx1 - ax) * k / 8 - (by - ay) / L * w, ay + (by - ay) * k / 8 + (bx1 - ax) / L * w]);
      }
      line(c, pts, '#d23c1c', 8); line(c, pts, '#ffe9a8', 3.5);
    }
  }
  /* いま 何連か と、つなげられる 残り時間 */
  let shooting = false, tipT = 0; // チラシの 写真には 札を 写さない ／ 足音の説明が 出ている 残り時間
  function chainOn() { return !shooting && !visit && !slip && (chain >= 2 || !!chainEnd); }
  function drawChain(c) {
    if (!chainOn()) return;
    const end = chain < 2, y = R.y0 + (tipT > 0 ? 136 : 106) / R.S, k = clamp(chainT / CHAIN, 0, 1);
    c.save(); c.translate(200, y);
    c.font = '800 20px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';
    const text = end ? chainEnd.text : chain + '連 詠唱', W = Math.max(124, c.measureText(text).width + 26);
    rr(c, -W / 2, -19, W, 38, 7); ink(c, '#3f7a66', 3);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fffaf0'; c.fillText(text, 0, end ? 1 : -3);
    if (end) { c.restore(); return; }
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-W / 2 + 9, 10, W - 18, 4);
    c.fillStyle = '#ffd35c'; c.fillRect(-W / 2 + 9, 10, (W - 18) * k, 4);
    c.restore();
  }

  /* ---------- つつく（タップ） ---------- */
  const POKED = ['ん？', 'いま つついた？', 'くすぐったい', '線で おねがい', 'なに？'];
  const WAKE = 3; // これだけ 続けて つつくと 目が さめる
  function tapCount(o) {
    o.taps = (time - (o.tapAt === undefined ? -9 : o.tapAt) < 1.5 ? o.taps : 0) + 1;
    o.tapAt = time;
    o.poke = 1;
    if (o.taps < (o.lv.dot ? WAKE + 2 : WAKE)) return false;
    o.taps = 0;
    startCast(o, { v: 'dot', dir: 1 }, []);
    return true;
  }
  function poke(o) {
    const n = pokes++;
    Snd.play(o.kind, 174.6 * Math.pow(2, o.note[n % o.note.length] / 12), Snd.now(), { vol: 1.3 });
    if (casts.length) { o.poke = 1; return; } // 詠唱中は ぷるんと 鳴るだけ。下の欄は 詠唱のまま
    if (tapCount(o)) return;
    if (o.drop === 0 && !o.on) o.jump = 1;
    const on = Object.keys(o.lv).filter(function (k) { return o.lv[k] > 0; });
    const g = showGuide(o);
    speak(o, o.taps === 1 ? g.sp.wish : !on.length ? pick1(POKED) : Math.random() < 0.5 ? pick1(o.say) : spellById[pick1(on)].talk);
    if (o.taps === WAKE - 1 && !o.lv.dot) say('もう 1回 つつくと……？', '目が さめるかも', false, spellById.dot);
    else if (o.id === 'tv' && Life.onAir() && n % 2) say('テレビ「' + Life.onAir().replace(/^速報　(.+)　[^　]+$/, '$1').replace(/　/g, '／') + '」', // 速報は 中身だけ（下の欄が 何行にも ならないように）
      '「' + g.sp.mark + '」を なぞると 魔法に なる', false, g.sp);
    else say(TRACE, o.name + 'に「' + g.sp.mark + '」の 魔法', false, g.sp);
  }
  function dust(p, n) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + Math.random();
      puffs.push({ x: p[0], y: p[1], vx: Math.cos(a) * 90, vy: Math.sin(a) * 40 - 24, r: 3 + Math.random() * 4, t: 0 });
    }
  }
  /* 家具でない所を 3回 つづけて たたくと、部屋のほうが こたえる */
  let knock = 0, knockOn = '', knockAt = -9;
  const NEXT = { cx: 16, cy: 340, hw: 10, hh: 0 }, INSIDE = { cx: -105, cy: 270, hw: 10, hh: 0 };
  const TRACE = '赤い丸から 点線を なぞってね';
  /* 部屋の へんじ。はじめての 魔法までは、1行目の「なぞってね」を 消さない */
  function reply(a, b) { if (novice()) say(TRACE, a, false, (demo || first).sp); else say(a, b); }
  function answer(w, p) {
    if (w === 'たたみ') {
      dust(p, 16); Snd.S.sweep();
      byId.cat.jump = 1; speak(byId.cat, 'にゃ（ねてるんだが）');
      reply('たたみを たたいた', '61年ものの ほこりが 出た');
    } else if (w === '窓') {
      Life.st.wind = 2.4; Snd.S.sweep();
      if (byId.moon.lv) { byId.moon.poke = 1; speak(byId.moon, pick1(['はい、月です', 'るすです', '新聞は まにあってます'])); }
      reply('窓を ノックした', '月が 出た');
    } else if (w === '押し入れ') {
      Snd.S.hm(); speak(INSIDE, pick1(['……入ってます', '……ふとんです', '……まだ 冬？']));
      reply('押し入れを ノックした', '開けないほうが よさそう');
    } else {
      later(0.45, function () {
        if (visit || casts.length) return;
        Snd.S.knock(); quake = 1;
        LIST.forEach(function (o) { if (o.on2 && !o.on && o.drop === 0) o.jump = 1; });
        speak(NEXT, pick1(['となりです。\nおしずかに', 'となりです。\n壁、うすいよ', 'となりです。\n2曲目 まだ？']));
        reply('となりの 人から 返事が 来た', '家具も みんな びっくりした');
      });
    }
  }
  function pokeWall(p, tr) {
    Snd.S.poke(0);
    puffs.push({ x: p[0], y: p[1], vx: 0, vy: -20, r: 5, t: 0 });
    if (casts.length) return; // 詠唱中は 下の欄を 書きかえない
    const w = p[0] > 24 && p[0] < 192 && p[1] > 114 && p[1] < 280 ? '窓' : p[1] >= FY ? 'たたみ' : R.x0 >= -40 || p[1] < 101 ? '壁' : p[0] > -200 && p[0] < -10 ? '押し入れ' : p[0] > 410 && p[0] < 600 ? 'しょうじ' : '壁';
    knock = w === knockOn && time - knockAt < 2.4 ? knock + 1 : 1;
    knockOn = w; knockAt = time;
    if (w === '窓') Life.st.wind = Math.min(1.8, Life.st.wind + 0.9); // カーテンが ゆれる
    if (w === 'たたみ') dust(p, 5);
    // 出ていた お手本は そのまま続ける（つつくたびに 行き先が 変わらないように）
    if (tr) { demo = { sp: tr.sp, o: tr.o, t: 0, n: 0 }; idle = 0; }
    const g = tr || showGuide(null);
    if (knock >= 3) { knock = 0; answer(w, p); return; }
    if (w === '押し入れ' || w === 'しょうじ') { // 広い画面の 左右も、1回で こたえる
      side0 = { w: w, t: 0 };
      if (w === '押し入れ') { Snd.S.door(); reply('押し入れが すこし 開いた', 'だれかと 目が あった'); } else { Snd.S.hm(); reply('しょうじに ネコの 影', 'うちの ネコは 部屋で 寝ている'); }
      return;
    }
    if (!bubbles.length) speak(g.o, g.sp.wish);
    if (novice()) say(TRACE, 'そこは ' + w + '。魔法は 家具に かかる', false, g.sp);
    else say('そこは ' + w, g.o.name + 'に「' + g.sp.mark + '」を かこう', false, g.sp);
  }
  /* 押し入れの すきまと、しょうじの 影（横に広い画面だけ） */
  let side0 = null;
  const SIDE = 2.2;
  function drawSide(c) {
    if (!side0 || R.x0 >= -40) return;
    const k = clamp(Math.min(side0.t * 5, (SIDE - side0.t) * 5), 0, 1), h = FY - 124;
    if (side0.w === '押し入れ') {
      const g = 38 * k, x = -17 - g;
      c.fillStyle = '#1f1612'; c.fillRect(x, 108, g, h);
      c.fillStyle = '#5a3825'; c.fillRect(x - 3, 108, 4, h);
      if (k > 0.95 && !(side0.t > 1.1 && side0.t < 1.25)) [-44, -28].forEach(function (ex) { // まばたき 1回
        el(c, ex, 292, 6, 7); c.fillStyle = '#fffdf5'; c.fill(); el(c, ex + 1.5, 293, 2.6, 3); c.fillStyle = K; c.fill();
      });
      return;
    }
    c.save(); c.beginPath(); c.rect(417, 108, 176, h); c.clip();
    c.translate(505, 108 + h + (1 - k) * 130);
    c.beginPath();
    c.moveTo(38, -30); c.ellipse(0, -30, 38, 46, 0, 0, TAU);
    c.moveTo(28, -84); c.ellipse(0, -84, 28, 24, 0, 0, TAU);
    c.moveTo(-27, -88); c.lineTo(-24, -124); c.lineTo(-4, -104); c.closePath();
    c.moveTo(4, -104); c.lineTo(24, -124); c.lineTo(27, -88); c.closePath();
    c.fillStyle = 'rgba(62,46,40,.45)'; c.fill();
    c.restore();
  }
  function pokeLand() {
    Snd.S.hm();
    if (tapCount(LAND)) return;
    visit.flash = 1.1; visit.word = pick1(['肩に なにか\n乗ってる？', 'くすぐったいねえ', '虫かい？']);
  }
  /* 見回り中に 魔法のかかった家具を つつくと、ボロが出る */
  function rattle(o) {
    o.poke = 1;
    if (total(o) === 0) { Snd.S.poke(1); return; }
    if (o.slip > 0) return;
    o.slip = 0.8;
    visit.seen++; visit.flash = 1.1; visit.word = pick1(NOTICE);
    visit.end = Math.max(visit.end, Math.min(20, visit.t + 2.2));
    Snd.S.hm();
  }

  /* ---------- 案内：次に かく形を 1つずつ 教える ---------- */
  /* 前の魔法と 合体しやすい順。山→まる で「空中さんぽ」、三角→星 で「おたんじょう会」…… */
  const COURSE = ['legs', 'float', 'hat', 'rainbow', 'sing', 'spin', 'wobble', 'copy', 'hair', 'arms', 'wide', 'shake', 'tall', 'flip', 'tilt', 'short', 'pixel', 'ghost'];
  function newCombo(o, id) {
    return COMBOS.some(function (m) { return save.k.indexOf(m.id) < 0 && ((m.a === id && o.lv[m.b] > 0) || (m.b === id && o.lv[m.a] > 0)); });
  }
  function freeList() { // 歩きまわる物は なぞりにくいので のぞく
    const roams = function (o) { return o.cb.walk > 0.1 || o.cb.model > 0.1; };
    const still = LIST.filter(function (o) { return o.on2 && o.drop === 0 && !roams(o) && !(o.on && roams(byId[o.on])); }); // あるく ちゃぶだいの 上の物も
    return still.length ? still : [byId.fridge];
  }
  function makeGuide(on) {
    const left = COURSE.filter(function (id) { return save.d.indexOf(id) < 0; });
    const free = freeList();
    if (!on && save.d.length >= 5 && Math.random() < 0.4) { // とくいわざも ときどき
      const ws = Quirk.LIST.filter(function (m) { return free.indexOf(byId[m.o]) >= 0 && !byId[m.o].lv[m.s] && save.q.indexOf(m.id) < 0; });
      if (ws.length) { const w = pick1(ws); return { sp: spellById[w.s], o: byId[w.o], why: 'quirk' }; }
    }
    const open = on ? COURSE.filter(function (id) { return !on.lv[id]; }) : COURSE; // もう かかっている形は ねがわない
    const sp = spellById[left.length ? left[Math.floor(Math.max(0, miss - 1) / 2) % left.length] : pick1(open.length ? open : COURSE)];
    if (on) return { sp: sp, o: on, why: '' };
    const mix = free.filter(function (o) { return !o.lv[sp.id] && newCombo(o, sp.id); });
    if (mix.length) return { sp: sp, o: pick1(mix), why: 'combo' };
    if (sp.id === 'legs' && free.indexOf(byId.fridge) >= 0 && !total(byId.fridge)) return { sp: sp, o: byId.fridge, why: '' };
    const least = Math.min.apply(null, free.map(total));
    return { sp: sp, o: pick1(free.filter(function (o) { return total(o) === least; })), why: '' };
  }
  /* 小さい画面では 題名の下の「めざせ 家賃 0円」が 出ない。そのときは 下の欄で 目標を 伝える */
  function goalHidden() { return window.getComputedStyle($('goal0')).display === 'none'; }
  function guideSay(g) {
    const m = '「' + g.sp.mark + '」';
    if (novice()) say(TRACE, goalHidden() ? GOAL0 : 'すると、しょぼい 魔法が かかる', false, g.sp);
    else if (g.why === 'quirk') say('つぎは ' + m + 'を かこう', g.o.name + 'と 相性が いいらしい', false, g.sp);
    else if (g.why === 'combo') say('つぎは ' + m + 'を かこう', g.o.name + 'に かくと 合体しそう', false, g.sp);
    else say('つぎは ' + m + 'を かこう', g.o.name + 'の ねがいごと', false, g.sp);
    speak(g.o, g.sp.wish);
  }
  /* お手本の線を出す。on を わたすと その家具の上に出す（文は 呼んだ側で出す） */
  function showGuide(on) {
    const g = makeGuide(on);
    aimAt(g);
    return g;
  }
  function aimAt(g) {
    demo = { sp: g.sp, o: g.o, t: 0, n: 0 };
    wish = g; again = null;
    idle = 0; guideT = 0;
    hushNotes(g.o);
    bubbles = bubbles.filter(function (b) { return !b.wish; }); // 前の ねがいごとは 引っこめる
  }
  /* 呪文帖で えらんだ形の お手本を、部屋に出す。key は 's:呪文' 'q:家具:呪文' 'k:合体' */
  function choose(key) {
    const p = key.split(':'), free = freeList();
    let sp = null, o = null;
    if (p[0] === 's') sp = spellById[p[1]];
    else if (p[0] === 'q') { sp = spellById[p[2]]; o = byId[p[1]]; }
    else {
      const m = COMBOS.filter(function (x) { return x.id === p[1]; })[0];
      if (!m) return;
      const half = function (a, b) { return free.filter(function (x) { return x.lv[a] > 0 && !x.lv[b]; })[0]; };
      const wantB = half(m.a, m.b), wantA = wantB ? null : half(m.b, m.a); // 片方が もう かかっていれば、のこりを 重ねる
      sp = spellById[wantB ? m.b : m.a]; o = wantB || wantA || null;
    }
    closeBook();
    if (!sp) return;
    begin();
    if (visit && visit.out) { say('大家さんが 帰るところ', 'すこし 待ってから もう一度 えらぼう'); return; } // 帰りぎわは お手本を 出せない
    if (visit) o = LAND;
    else if (!o || !o.on2) {
      const bare = free.filter(function (x) { return !x.lv[sp.id]; }), pool = bare.length ? bare : free;
      const least = Math.min.apply(null, pool.map(total));
      o = pick1(pool.filter(function (x) { return total(x) === least; }));
    }
    aimAt({ sp: sp, o: o, why: '' });
    if (sp.id === 'dot') { // つつく呪文には 点線が ない
      demo = null;
      say(o.name + 'を 3回 つつこう', '続けて つつくと 目が さめる', false, sp);
    } else {
      demo.keep = true;
      say('「' + sp.mark + '」を なぞって みよう', o.name + 'の 上に お手本を 出した', false, sp);
    }
    if (o !== LAND) speak(o, sp.wish); else wish = null;
  }
  /* 大家さんの上にも お手本を出す */
  function landGuide() {
    // となりどうしで 合体する順。はじめての 見回りは、もう かいたことのある 山 → まる（空中さんぽ）
    const pairs = ['legs', 'float', 'sing', 'rainbow', 'spin', 'hat'], from = save.v % 3 * 2;
    const order = pairs.slice(from).concat(pairs.slice(0, from));
    const least = Math.min.apply(null, order.map(function (id) { return LAND.lv[id] || 0; }));
    const sp = spellById[order.filter(function (id) { return (LAND.lv[id] || 0) === least; })[0]];
    demo = { sp: sp, o: LAND, t: 0, n: 0 };
    if (LAND.lv.legs && LAND.lv.float) { demo.x = 200; demo.y = 520; } // 歩きまわる 大家さんを 追いかけないで なぞれるように
    idle = 0;
    return sp;
  }
  /* ねがいを かなえた家具は、しょぼい お礼を くれる */
  const THANKS = ['かなった！', 'これこれ！', 'ありがとう。たぶん', '思ったのと ちがう', 'うん、まあ うん'];
  function thank(o, quiet) {
    later(TAG, function () { if (!visit && total(o) > 0) speak(o, pick1(THANKS)); }); // おそうじや 長おしで とけたあとは 言わない
    if (quiet || !grown() || save.g.indexOf(o.id) >= 0) return;
    save.g.push(o.id); store();
    guideT = 2.1; // お礼の札が 消えたら、すぐ 次の ねがいへ
    later(1.7, function () {
      if (visit || total(o) === 0) return; // 見回り中は ふつうの フリ。ハートも 札も 出さない（呪文帖には のる）
      banners.push({ t: 0, top: o.name + 'から お礼 ' + save.g.length + '/' + LIST.length, text: o.gift, col: '#3f7a66', lite: 1, y: bannerY(o) });
      Quirk.burst({ o: '', k: 'heart', col: ['#d8604a', '#ec8f86'], v: [30, -54, 0] }, o, 5);
      Snd.S.quirk('pop');
    });
  }

  function finishCast(q) {
    const sp = q.sp, id = sp.id, name = q.o.name, all = q.o === ROOM, land = q.o === LAND;
    const who = all ? LIST.filter(function (o) { return o.on2; }) : [q.o];
    const reset = who.every(function (o) { return (o.lv[id] || 0) >= 3; });
    const rank0 = rankNo(), fresh = save.d.indexOf(id) < 0;
    let made = null, madeNew = false, nx = 0, qk = null, qkNew = false;
    if (fresh) { save.d.push(id); miss = 0; }
    who.forEach(function (o) {
      const cur = o.lv[id] || 0, to = reset ? 0 : Math.min(3, cur + 1), n = all ? 3 : 7, key = o.id + ':' + id;
      o.lv[id] = to;
      nx = Math.max(nx, to);
      if (id === 'tilt') o.dir = land ? -1 : q.res.dir; // 大家さんは いつも 部屋の ほうへ。右だと 顔が ふすまに かくれる
      if (id === 'spin') o.spinDir = q.res.dir;
      o.poke = 1;
      if (all && !o.on) o.jump = 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + Math.random();
        // 家具に かぶらないよう、ふちから 外へ
        puffs.push({ x: o.cx + Math.cos(a) * (o.hw + 6), y: o.cy + Math.sin(a) * (o.hh + 6), vx: Math.cos(a) * 80, vy: Math.sin(a) * 60 - 12, r: 3 + Math.random() * 3.5, t: 0 });
      }
      if (save.c.indexOf(key) < 0) save.c.push(key);
      if (cur > 0 || to === 0) return;
      const w = Quirk.get(o, id);
      if (w) {
        const first = save.q.indexOf(w.id) < 0;
        if (first) save.q.push(w.id);
        if (!qk || (first && !qkNew)) { qk = w; qkNew = first; }
        Quirk.burst(w, o);
        if (w.o === 'table') { // のっていた物は とんでいく
          LIST.forEach(function (p) { if (p.on === 'table' && p.on2) { p.drop = -1; p.dv = -640; } });
          stomp(o);
        }
      }
      COMBOS.forEach(function (m) {
        const other = m.a === id ? m.b : m.b === id ? m.a : '';
        if (!other || !o.lv[other]) return;
        const isNew = save.k.indexOf(m.id) < 0;
        if (isNew) save.k.push(m.id);
        if (!made || (isNew && !madeNew)) { made = m; madeNew = isNew; }
      });
    });
    Snd.S.puff(sp.up && nx > 0);
    if (nx > 0) Life.report(all ? pick1(who) : q.o, name + '、' + (made ? '「' + made.name + '」に' : sp.done[nx - 1]), [all ? '全員' : q.o.tv, made ? '合体' : sp.tv]);
    const sky = nx > 0 ? skyMagic(q.o, id) : '';
    store();
    let sub = sky;
    guideT = made || qk ? 4.4 : 3.6;
    if (land && visit) {
      const cut = nx > 0 ? (made ? 3000 : 1000) : 0;
      visit.gift += cut;
      visit.shown = ''; // 結果の文に かわったので、つぎの お手本では また 案内を出す
      if (cut) visit.n++;
      visit.tw = nx > 0 ? sp.land : '……あれ？\nなおった'; visit.tk = 2.3; visit.flash = 0;
      visit.l1 = 'なんだか\nいい気分だねえ'; visit.l2 = '家賃、まけとくよ';
      visit.end = Math.min(32, Math.max(visit.end, visit.t + 5.5)); // つぎの お手本を なぞる ひまを 残す
      if (cut) sub = '家賃 −' + cut.toLocaleString() + '円。' + (visit.n > 1 ? '合計 −' + visit.gift.toLocaleString() + '円' : '気づいていない');
    }
    if (nx === 0) say(name + 'の「' + sp.name + '」が とけた', 'やりすぎると、もとに もどる');
    else if (qk && (qkNew || !madeNew)) {
      say(byId[qk.o].name + '「' + qk.name + '」', (qkNew ? 'とくいわざ ' + save.q.length + '/' + Quirk.LIST.length + '　' : '') + qk.note, qkNew);
      if (banners.length < 3) banners.push({ t: 0, top: byId[qk.o].name + 'の とくいわざ', text: qk.name, lite: qkNew ? 0 : 1, y: bannerY(q.o) });
      if (madeNew && banners.length < 3) banners.push({ t: 0, top: '新しい 合体魔法', text: made.name, y: bannerY(q.o) });
      later(0.15, function () { if (!visit) Snd.S.quirk(qk.snd); });
    } else if (made) {
      say(name + 'が「' + made.name + '」に！', sub || (madeNew ? '合体魔法 ' + save.k.length + '/' + COMBOS.length + '　' : '') + made.note, madeNew);
      if (banners.length < 3) banners.push({ t: 0, top: madeNew ? '新しい 合体魔法' : '合体魔法', text: made.name, lite: madeNew ? 0 : 1, y: bannerY(q.o) });
      if (!rushed) Snd.S.combo();
    } else if (fresh) {
      say(name + '：' + sp.done[nx - 1], sub || 'あたらしい呪文 ' + save.d.length + '/' + SPELLS.length + '　' + sp.note[nx - 1], true, sp);
      if (!rushed) Snd.S.newSpell();
    } else {
      sub = sub || side(q.o, id) || hint(q.o, id);
      say(name + '：' + sp.done[nx - 1], sub || sp.note[nx - 1], false, sp);
    }
    // 合体や とくいわざは 大きな札が 出る。大家さんは 自分で しゃべる
    if (!land && !(nx > 0 && (made || qk))) {
      tags = tags.filter(function (g) { return g.o !== q.o; });
      tags.push({ o: q.o, text: nx > 0 ? sp.done[nx - 1] : 'もとに もどった', lv: nx, t: 0 });
      hushNotes(q.o);
    }
    showBar();
    const rank1 = rankNo();
    if (rank1 > rank0 && grown()) later(made ? 2.1 : 1.1, function () {
      const b = { t: 0, top: '魔法陣が 立派に（効果は おなじ）', text: RANKS[rank1][1], y: bannerY(q.o), rank: 1, horn: true };
      if (visit) { held = b; return; } // 見回り中は 大家さんに 集中してもらう
      banners.push(b);
    });
    label();
    if (land) return;
    if (grown() && Life.SKITS.some(function (k) { return save.s.indexOf(k.id) < 0 && cast2(k); })) talkT = Math.min(talkT, 1.6);
    if (qk) later(0.9, function () { if (!visit && total(byId[qk.o]) > 0) speak(byId[qk.o], qk.say); });
    else if (nx > 0 && q.asked) thank(q.o, !!made); // 札が 続きすぎないよう、合体のときは ひとことだけ
    else if (nx > 0 && !all && (q.o.lv.sing || q.o.lv.dot || Math.random() < 0.3)) later(TAG, function () { if (!visit && total(q.o) > 0) speak(q.o, pick1(q.o.say)); }); // けっかの 紙きれが 消えてから
    steps++;
    pips();
    if (!save.h && !goalSet) { goalSet = true; goalFor = q.o; guideT = 2.6; later(2, showGoal); } // はじめての 魔法のあと、目標を 一度だけ 大きく出す
    if (save.v === 0 && steps === 2) { tipT = 5; $('tip').classList.add('on'); } // 足音メーターの 説明は、目標の あとで
    if (steps >= need() && !visit) visitWait = made ? 3 : 1.8;
  }
  let goalSet = false, goalFor = byId.fridge; // goalFor：はじめての 魔法が かかった相手。目標の札で かくさない
  function showGoal() {
    if (save.h) return;
    if (casts.length || stroke || visit || banners.length || panel()) { later(0.4, showGoal); return; } // 手が あくまで 待つ
    save.h = 1; store();
    banners.push({ t: 0, dur: 3, top: 'この部屋の 目標', text: 'めざせ 家賃 0円', sub: '見回りの 大家さんに 魔法を かけると 下がる', y: bannerY(goalFor) });
    Snd.S.clap();
  }
  const RANKS = [[0, '見習い'], [4, '三流'], [10, '二流'], [18, '一流（自称）'], [28, 'しょぼ賢者'], [SPELLS.length + COMBOS.length + Quirk.LIST.length, 'しょぼ大魔道士']];
  function rankNo() {
    const n = save.d.length + save.k.length + save.q.length;
    let r = 0;
    RANKS.forEach(function (q, i) { if (n >= q[0]) r = i; });
    return r;
  }
  /* 月・電球・時計にかけると、部屋のほうも少し変わる */
  function side(o, id) {
    if (o.id === 'lamp') return { rainbow: '部屋の あかりも にじいろに', ghost: '部屋も 暗くなった', shake: '部屋の あかりも ゆらゆら', wide: '部屋が 明るくなった' }[id] || '';
    if (o.id === 'moon' && Math.random() < 0.6) return '月が へんなので 流れ星が ふえた';
    return '';
  }
  /* 次に何を重ねると合体するか、ときどき教える */
  function hint(o, id) {
    if (!grown()) return '';
    if (bigHint < 9) {
      bigHint++;
      if (bigHint === 1) return 'ヒント：すぐ つぎを かくと、れんぞく詠唱で 家賃が 下がる';
      if (bigHint === 3) return 'ヒント：部屋いっぱいに 大きく かくと、全員に かかる';
      if (bigHint === 6) return 'ヒント：長おしすると、その家具だけ もとに もどる';
      if (bigHint === 9) return 'ヒント：呪文帖の 形を さわると、お手本が 出る';
    }
    const w = Quirk.LIST.filter(function (m) { return m.o === o.id && save.q.indexOf(m.id) < 0; })[0];
    if (w && Math.random() < 0.45) return 'ヒント：' + o.name + 'は「' + spellById[w.s].mark + '」が とくいらしい';
    if (o === ROOM || Math.random() > 0.5) return '';
    const c = COMBOS.filter(function (m) { return save.k.indexOf(m.id) < 0 && ((m.a === id && !o.lv[m.b]) || (m.b === id && !o.lv[m.a])); });
    if (!c.length) return '';
    const m = pick1(c);
    return 'ヒント：「' + spellById[m.a === id ? m.b : m.a].mark + '」も 重ねると……？';
  }

  /* 時計を まわすと 時間が すすみ、月に かけると 天気が かわる */
  function setSky(p, w) { save.p = p; save.w = w; Life.set(p, w, false); }
  function skyMagic(o, id) {
    if (o.id === 'clock' && id === 'spin') {
      setSky((save.p + 1) % 4, save.w);
      return '時間が すすんで、' + Life.SKY[save.p].say;
    }
    const w = o.id === 'moon' ? { wobble: 1, shake: 2, copy: 3, spin: 4, arms: 0 }[id] : undefined;
    if (w === undefined || w === save.w) return '';
    setSky(save.p, w);
    return w ? Life.WEATHER[w].sub : '月が 雲を どけて、はれた';
  }

  /* 寸劇の出演者をえらぶ。いなければ null */
  function cast2(k) {
    const free = LIST.filter(function (o) { return o.on2 && o.drop === 0; });
    if (k.need) {
      const on = free.filter(function (o) { return o.lv[k.need] > 0; });
      if (on.length < 2) return null;
      const a = pick1(on);
      return [a, pick1(on.filter(function (o) { return o !== a; }))];
    }
    const prey = free.filter(function (o) { return o.id !== 'cat' && (o.lv.legs || o.lv.float || o.lv.spin); }), low = prey.filter(function (o) { return !o.air; });
    return prey.length ? [byId.cat, pick1(low.length ? low : prey)] : null;
  }
  function playSkit() {
    const can = Life.SKITS.map(function (k) { return { k: k, who: cast2(k) }; }).filter(function (q) { return q.who; });
    const fresh = can.filter(function (q) { return save.s.indexOf(q.k.id) < 0; });
    if (!can.length || (!fresh.length && Math.random() < 0.4)) return false;
    const q = pick1(fresh.length ? fresh : can), k = q.k, who = q.who, a = who[0], b = who[1];
    const ok = function (o) { return !visit && !casts.length && (o === byId.cat || total(o) > 0); };
    if (fresh.length) save.s.push(k.id);
    store();
    say('寸劇「' + k.name + '」', (fresh.length ? '寸劇 ' + save.s.length + '/' + Life.SKITS.length + '　' : '') + k.note, fresh.length > 0);
    k.run({
      a: a, b: b, S: Snd.S,
      say: function (sec, i, text) { later(sec, function () { if (ok(who[i])) speak(who[i], text); }); },
      act: function (sec, fn) { later(sec, function () { if (!visit && total(b) > 0) fn(); }); }, // 大家さんが 来たときや おそうじの あとは、はねたり 走ったり しない
      gaze: function (sec) { a.gaze = b; b.gaze = a; a.gazeT = b.gazeT = time + sec; },
      run: function (o, n) { o.goal = (o.x < 200 ? 1 : -1) * 92 * n; },
      chase: function () { a.goal = clamp(b.cx - a.x - 46, -20, 230); b.goal = b.x > 250 ? -40 : 40; }
    });
    later(5.9, function () { a.goal = b.goal = 0; if (!visit && total(b) > 0) Snd.S.clap(); });
    talkT = 14 + Math.random() * 6;
    idle = -2; guideT = 0; demo = null; // 寸劇のあいだは お手本を 出さない
    return true;
  }

  /* 家具どうしの世間話 */
  function smallTalk() {
    if (grown() && playSkit()) return;
    const on = LIST.filter(function (o) { return o.on2 && total(o) > 0; });
    if (!on.length) return;
    const a = pick1(on), rest = on.filter(function (o) { return o !== a; }), b = rest.length ? pick1(rest) : null;
    const topic = function (o) { return spellById[pick1(Object.keys(o.lv).filter(function (k) { return o.lv[k] > 0; }))].talk; };
    const at = function (sec, o, text) { later(sec, function () { if (!visit && !casts.length && total(o) > 0) speak(o, text); }); };
    if (!b) { speak(a, topic(a)); return; }
    const tb = topic(b);
    speak(a, pick1(['さいきん どう？', 'なにか あった？', 'ねえ、きいてる？', 'ひまだねえ']));
    at(1.6, b, tb);
    at(3.4, a, pick1(['へえ', 'ふつうじゃん', '大家さんには ないしょね', 'それは たいへん', 'きみも？', topic(a)]));
  }
  function speak(o, text) {
    bubbles = bubbles.filter(function (b) { return b.o !== o; });
    hushNotes(o);
    bubbles.push({ o: o, text: text, t: 0, wish: !!wish && wish.o === o && wish.sp.wish === text });
    if (bubbles.length > 2) bubbles.shift();
  }

  /* ---------- 大家さん ---------- */
  const NOTICE = ['……ん？', 'いま なにか 動いた？', 'メガネ、かえようかな', 'だれか いま 笑った？', '気のせい……だよね？'];
  function startVisit() {
    let top = null, n = 0;
    LIST.forEach(function (o) { const k = o.on2 ? total(o) : 0; if (k > n) { n = k; top = o; } });
    let l1 = 'なんだ、\nふつうの 部屋か', l2 = 'つまんないねえ';
    if (top) {
      let best = null, lv = 0;
      SPELLS.forEach(function (s) { if ((top.lv[s.id] || 0) > lv) { lv = top.lv[s.id]; best = s; } });
      l1 = 'この ' + top.name + '……\n' + best.sus;
      l2 = pick1(['……気のせいか', '……としだねえ', '……まあ いいか', '……みなかった ことに']);
      const odd = LIST.map(function (o) { return o.on2 ? Quirk.active(o) : null; }).filter(Boolean);
      if (odd.length && Math.random() < 0.7) l1 = pick1(odd).sus;
    }
    const hello = [['コンコン。\n大家です。入るよ', '回覧板だよ。\n入るよ', 'みかん、いる？\n入るよ', 'となりから\n歌が 聞こえたって'], ['雨もり、\nしてない？ 入るよ'], ['さむいねえ。\n入るよ'], ['外、くつしたが\nふってるよ'], ['落ち葉、はいた？\n入るよ']];
    LIST.forEach(function (o) { o.goal = 0; });
    visit = { hi: save.v ? pick1(hello[save.w]) : hello[0][0], t: 0, hide: true, k: 0, l1: l1, l2: l2, seen: 0, flash: 0, word: '', end: save.v ? 8 : 11, out: false, gift: 0, n: 0, tk: 0, tw: '' };
    for (const k in LAND.lv) { LAND.lv[k] = 0; LAND.fa[k] = 0; LAND.fv[k] = 0; }
    LAND.spinA = 0;
    undoOff();
    visitWait = 0; fullT = 0; stroke = null; bubbles = []; tags = []; notes = []; demo = null; home = null; chain = 0;
    // あいさつに 札を 重ねない。もう 読めた札は 消し、出たばかりの札は あとで 出しなおす（階級の札は 見回りのあと）
    banners = banners.filter(function (b) { if (b.t > 0.9) return false; b.t = 0; if (b.rank) held = b; return !b.rank; });
    Quirk.clear(); // とんでいる ハートや 氷も、さっと かくす
    Snd.S.knock();
    say('大家さんが 来た！', '全員、ふつうの家具の フリをしている');
  }
  /* 休まず かきつづけて 足音が あふれたら、詠唱の とちゅうでも 来る（いつまでも 来ないのを ふせぐ） */
  let fullT = 0, rushed = false; // rushed：となえかけの 魔法を まとめて かけている あいだ。どらや 和音を ノックの音に かぶせない
  function burstIn() {
    const on = casts;
    fullT = 0;
    casts = [];
    Snd.hush();
    rushed = true;
    try { on.forEach(finishCast); } finally { rushed = false; } // となえかけの 魔法は かかったことにする
    const n = chain, old = save.r, best = save.n;
    endChain(true);
    banners = banners.filter(function (b) { return !b.lite; }).slice(-1); // 札は 大事なもの 1枚だけ
    startVisit();
    if (n > 1 && old > save.r) say('大家さんが 来た！', n + '連' + (save.n > best ? '（自己ベスト）' : '') + 'で 家賃 −' + (old - save.r).toLocaleString() + '円');
    else if (on.length) say('大家さんが 来た！', '詠唱を やめて、ふつうの フリ');
  }
  const READY = 2.1; // 大家さんが 部屋に 入りきる 時間
  function updateVisit(dt) {
    const v = visit;
    const before = v.t;
    v.t += dt;
    v.flash = Math.max(0, v.flash - dt);
    v.tk = Math.max(0, v.tk - dt);
    if (banners.length && !v.out) v.end += dt; // 大きな札が 出ているあいだは、帰るのを 待ってもらう
    if (before < 1.35 && v.t >= 1.35) Snd.S.door();
    if (before < 2.3 && v.t >= 2.3) {
      Snd.S.hm();
      if (!stroke && !casts.length && !demo) {
        const sp = landGuide();
        v.shown = sp.id;
        say('大家さんに「' + sp.mark + '」を かこう', '魔法が かかると 家賃が 下がる', false, sp);
      }
    }
    if (!v.out && v.t > v.end && !stroke && !casts.length) {
      v.out = true; v.end = v.t; Snd.S.door();
      v.keep = Object.assign({}, LAND.lv); // 魔法は かかったまま 出ていく（お知らせの紙と、まどの外へ つづく）
    }
    v.k += ((v.t > 1.4 && !v.out ? 1 : 0) - v.k) * Math.min(1, dt * 11); // ふすまは ガラッと 一気に。顔が 切れて見える 時間を 短く
    LAND.x = landX();
    LAND.y = Math.min(686, R.capY - 12); // はえた あしが 下の欄に かくれない 高さ
    LAND.baseAng = -0.07 * v.k + Math.sin(time * 2) * 0.012;
    updateObj(LAND, dt);
    if (v.wait && v.t >= READY) { const w = v.wait; v.wait = null; startCast(LAND, w.res, w.pts); }
    if (v.out && v.t > v.end + 0.9) {
      const n = v.seen;
      visit = null; steps = 0; talkT = 8; guideT = 4.5; demo = null;
      const old = save.r;
      save.r = Math.max(old > 0 ? 0 : -RENT0, save.r + (v.n ? 0 : 300) + n * 500 - v.gift); // まず 0円で いちど とまる。魔法を かけたときは、出していた「合計」と 同じだけ 下げる
      const party = !!ending && save.r > old; // 0円に とどいた 直後の 見回りでは 上げない（記念の チラシが 0円でなくなるため）
      if (party) save.r = old;
      goHome(v);
      save.v++;
      setSky((save.p + 1) % 4, save.v === 1 ? 3 : Life.roll()); // 見回りのたびに 時間が すすむ
      store(); pips();
      const why = party ? '理由：なんだか めでたい' : v.n && n ? '魔法 ' + v.n + '回で 値引き／ボロ ' + n + '回' : v.n ? '理由：大家さんの きげんが いい' : n ? '理由：にぎやか代（' + n + '回 ボロが出た）' : '理由：なんとなく';
      slip = { t: 0, old: old, now: save.r, why: why };
      if (save.r !== old) for (let i = 0; i < 5; i++) later(0.72 + i * 0.14, function () { if (slip) Snd.S.poke(save.r < old ? i * 2 : 8 - i * 2); });
      later(1.62, function () { if (slip) Snd.S.stamp(); });
      say(save.r < old ? '家賃が 下がった！' : save.r > old ? '家賃が 上がった' : '家賃は そのまま', save.r < 0 && save.r < old ? 'マイナスの ぶんは 大家さんが はらう' : save.r < old ? '家具たちは こっそり よろこんでいる' : v.n ? '家具を つつくと ボロが 出る' : 'つぎは 大家さんにも 線を かいてみよう', save.r < old);
      rentGoal(old);
      LIST.forEach(function (o) { if (o.on2 && total(o)) o.poke = 1; });
      const nw = LIST.filter(function (o) { return !o.on2 && o.late <= save.v; })[0];
      if (held) { // とっておいた 階級の札は、お知らせの紙が どいてから。届いた 家具は かくさない
        held.y = nw ? bannerY(nw) : 322;
        held.horn = true; // 札が 出た しゅんかんに 音を 鳴らす
        banners.push(held); held = null;
      }
      if (nw) later(Fx.SLIP, function () { // お知らせの紙が どいてから
        nw.on2 = true; nw.drop = -(nw.y + 80 - R.y0); nw.dv = 0;
        if (!casts.length && !stroke) say('大家さんの おさがりが 届いた', '「' + nw.name + '」が 部屋に ふえた', true);
      });
    }
  }
  /* 魔法が かかったまま、まどの外を 帰っていく 大家さん */
  const HOME = 6.5;
  function goHome(v) {
    const keep = v.keep || {}, on = Object.keys(keep).filter(function (k) { return keep[k] > 0; });
    for (const k in keep) LAND.lv[k] = keep[k];
    LAND.baseAng = 0; LAND.x = 200; LAND.spinA = 0;
    home = {
      t: 0, on: on, said: false, p: { cx: 10, cy: 205, hw: 20, hh: 0 },
      text: on.length ? pick1(['きょうは みんなが\nふりむくねえ', 'なんだか 若返った\n気がするよ', 'さて、夕飯の\n買いもの 行こうかね']) : v.seen ? '家賃、上げとこ' : '夕飯、なにに\nしようかね'
    };
  }
  function updateHome(dt) {
    if (slip && !visit && !panel()) updateObj(LAND, dt); // お知らせの紙を もっている 大家さん
    if (!home || visit || slip || panel()) return;
    if (home.t === 0) {
      LIST.forEach(function (o) { if (o.lv.dot) { o.gaze = home.p; o.gazeT = time + HOME; } }); // 目のある家具は 見おくる
      if (home.on.length) Life.report(LAND, '帰宅中の 大家さん、' + spellById[home.on[0]].done[LAND.lv[home.on[0]] - 1], ['大家さん', '帰宅中']);
    }
    home.t += dt;
    updateObj(LAND, dt);
    home.p.cx = 4 + home.t / HOME * 208;
    home.p.cy = homeY() - LAND.h * LAND.sy * 0.36;
    if (!home.said && home.t > 1.9) {
      home.said = true;
      speak(home.p, home.text);
    }
    if (home.t > HOME) { home = null; for (const k in LAND.lv) LAND.lv[k] = 0; }
  }
  /* 家賃の お知らせを、魔法が かかったままの 姿で 紙の うしろから さし出す */
  function landPeek(c) {
    const u = turned(), s = 0.5 * (1 - 0.25 * u) / Math.max(1, LAND.sy);
    c.save();
    c.translate(0, Math.max(-10, LAND.oy * 0.2) * (1 - u) - 44 * u); c.scale(s, s);
    Fx.back(c, LAND, time); drawFigure(c, LAND, false); Fx.front(c, LAND, time);
    c.restore();
  }
  /* どれくらい さかさまか（0〜1）。顔が 下に くるぶん 持ちあげて、紙や まどの ふちに かくさない */
  function turned() { return Math.max(0, -Math.cos(LAND.ang)); }
  function homeY() { const u = turned(); return 294 - 40 * u + LAND.oy * 0.5 * (1 - 0.6 * u) - Math.abs(Math.sin(home.t * 5)) * 3; }
  function drawHome(c) {
    if (!home || home.t <= 0) return;
    c.save();
    // カーテンの あいだだけに 見える
    c.beginPath(); c.moveTo(62, 123); c.lineTo(154, 123); c.quadraticCurveTo(158, 190, 175, 214); c.lineTo(169, 263);
    c.lineTo(47, 263); c.lineTo(41, 214); c.quadraticCurveTo(58, 190, 62, 123); c.closePath(); c.clip();
    c.translate(home.p.cx, homeY()); c.scale(0.36, 0.36);
    Fx.back(c, LAND, time); drawFigure(c, LAND, false); Fx.front(c, LAND, time);
    c.restore();
  }
  function landEdge() { return R.x1 + 60 + (348 - R.x1 - 60) * visit.k; }
  /* 顔と メガネが ふすまで 切れない 位置。ふとったぶんだけ 左へ よる */
  function landX() { return landEdge() - 50 + (1 - visit.k) * 84 - F(LAND, 'wide') * 14 * visit.k; }
  /* 大家さんの絵。原点は足もとの中心（家具と同じ） */
  function drawGranny(c) {
      const v = visit || { flash: 0 };
      c.save();
      c.translate(0, -14);
      // からだ
      c.beginPath(); c.moveTo(-50, 14); c.quadraticCurveTo(-56, -120, -22, -134); c.lineTo(22, -134); c.quadraticCurveTo(58, -120, 54, 14); c.closePath(); ink(c, '#efe6d2');
      c.beginPath(); c.moveTo(-22, -134); c.lineTo(0, -98); c.lineTo(22, -134); c.closePath(); ink(c, '#54718a');
      line(c, [[-34, -60], [30, -60]], '#cdbf9f', 3); rr(c, -28, -48, 34, 28, 5); ink(c, '#e3d7ba', 2.5);
      // あたま
      el(c, 6, -228, 21, 17); ink(c, '#a8a197');
      el(c, 0, -178, 47, 46); ink(c, '#a8a197');
      el(c, -5, -168, 40, 38); ink(c, '#ecb98f');
      c.beginPath(); c.moveTo(-42, -180); c.quadraticCurveTo(-24, -208, 4, -200); c.quadraticCurveTo(28, -200, 36, -176); c.quadraticCurveTo(38, -218, 0, -220);
      c.quadraticCurveTo(-42, -218, -42, -180); c.closePath(); ink(c, '#a8a197', 0);
      // メガネと目
      let tx = Math.sin(time * 1.3) * 5 - 2, ty = Math.sin(time * 0.9) * 3;
      if (v.flash > 0) { const a = Math.atan2(look.y - 500, look.x - 320); tx = Math.cos(a) * 6; ty = Math.sin(a) * 6; }
      [-24, 10].forEach(function (x) {
        el(c, x, -170, 15, v.flash > 0 ? 16 : 13); ink(c, '#fdf8ea', 3);
        el(c, x + tx, -170 + ty, v.flash > 0 ? 3.4 : 4.6, v.flash > 0 ? 3.4 : 4.6); ink(c, K, 0);
      });
      line(c, [[-9, -171], [-5, -171]], K, 3);
      el(c, -9, -153, 5, 4); ink(c, '#dd9c72', 0);
      if (v.flash > 0) { el(c, -8, -140, 5, 6); ink(c, '#8c2f2a', 2.5); } else line(c, [[-17, -140], [-8, -138], [2, -141]], K, 3);
      c.restore();
  }
  function drawLandlord() {
    const c = ctx, edge = landEdge();
    if (visit.k > 0.01) {
      drawObj(LAND);
      // ふすま
      const PW = 190, H = WH + 200;
      for (let x = edge; x < R.x1 + 4; x += PW) { // 広い画面では 何枚も ならぶ
        c.save();
        c.beginPath(); c.rect(x, 101, PW, H); c.clip();
        c.fillStyle = '#e9dfc6'; c.fillRect(x, 101, PW, H);
        // 山の 絵（押し入れと おそろい）
        el(c, x + 125, 662, 110, 92); c.fillStyle = '#b9c0a0'; c.fill();
        el(c, x + 38, 694, 84, 72); c.fillStyle = '#8fa088'; c.fill(); c.fillRect(x, 694, PW, H);
        c.fillStyle = '#5a3825'; c.fillRect(x, 101, 9, H); c.fillRect(x, 101, PW, 7);
        el(c, x + 27, 420, 8, 12); ink(c, '#5a3825', 2.5); el(c, x + 27, 421, 4, 8); ink(c, '#33261f', 0);
        c.restore();
      }
    }
  }
  function landlordTalk() {
    const v = visit;
    let txt = '';
    if (v.t < 2.2) txt = v.hi;
    else if (v.flash > 0) txt = v.word;
    else if (v.tk > 0) txt = v.tw;
    else if (v.out) txt = v.t < v.end + 0.5 ? 'おじゃましました' : '';
    else if (v.t > 2.3 && v.t < v.end - 1.7) txt = v.l1;
    else if (v.t >= v.end - 1.7) txt = v.l2;
    if (!txt) return;
    const q = casts.filter(function (z) { return z.o === LAND; }).pop();
    if (!q && (v.t < 2.2 || v.k < 0.5)) { // 入ってくる ときと 出ていく ときは、頭の すぐ上（右はし）。顔に 吹き出しを かけない
      const x = landX(), top = v.t < 2.2 ? Math.min(686, R.capY - 12) - LAND.h - 8 : LAND.cy - LAND.hh - 8 - headroom(LAND);
      bubble(Math.min(x, 340), top - 12, txt, Math.min(x, 384), top);
      return;
    }
    if (q) { // 詠唱中は 魔法陣の すぐ上。しっぽは 輪の 手前で とめる
      const x = castX(q), top = castY(q) - rim(q) - 6;
      if (!cover()) bubble(x - 30, top - 12, txt, x - 12, top);
      return;
    }
    const L = txt.split('\n'), h = L.length * 21 + 13;
    ctx.font = TALK;
    let w = 0;
    L.forEach(function (s) { w = Math.max(w, ctx.measureText(s).width + 22); });
    const still = F(LAND, 'spin') < 0.05 && F(LAND, 'flip') < 0.05;
    const hx = LAND.cx + Math.sin(LAND.ang) * LAND.hh * 0.5 - 45 * LAND.sx, hy = LAND.cy - Math.cos(LAND.ang) * LAND.hh * 0.55; // 髪の 左はし
    if (still && hx - w > R.x0 + 8) { // 顔の すぐ左
      let y = hy - 26;
      if (covered(y - h, y + 14)) y = cover()[1] + 6 + h; // 大きな札が 出ているときは、その下へ
      bubble(hx - 2 - w / 2, y, txt, hx + 2, Math.max(hy - 2, y + 14));
    } else { // 左に すきまが ない・まわっている ときは 頭の上
      const top = LAND.cy - LAND.hh - 6 - headroom(LAND);
      if (!covered(top - 12 - h, top)) bubble(LAND.cx, top - 12, txt, LAND.cx, top);
    }
  }
  const TALK = '700 15px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';

  let placed = [];
  /* 詠唱の けっかの 紙きれ。立派な 魔法陣の あとに ぺたっと はられる。右の 点は つよさ（3つまで） */
  const TAG = 1.25;
  function drawTag(q) {
    const c = ctx, o = q.o, H = 34;
    c.font = '800 17px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';
    const tw = c.measureText(q.text).width, W = tw + 26 + (q.lv ? 42 : 0), x = clamp(o.cx, R.x0 + W / 2 + 9, R.x1 - W / 2 - 9);
    let y = o.cy - o.hh - 12 - headroom(o) - H / 2;
    if (o === byId.table) y = Math.min(Math.max(o.y, o.cy + o.hh) + 12 + H / 2, R.capY - H / 2 - 4); // 上の やかんを かくさないように、あしもとへ
    else if (y - H / 2 < topMin()) y = Math.min(o.cy + o.hh + 12 + H / 2, R.capY - H / 2 - 4);
    placed.forEach(function (p) { // 詠唱中の札などと 重なるときは 上へ
      if (Math.abs(x - p.x) < (W + p.w) / 2 && Math.abs(y - (p.y - p.h / 2)) < (H + p.h) / 2) y = p.y - p.h - H / 2 - 6;
    });
    q.hid = covered(y - H / 2, y + H / 2) || ringed(x, W, y - H / 2, y + H / 2);
    if (q.hid) return;
    placed.push({ x: x, y: y + H / 2, w: W, h: H });
    const k = Math.min(1, q.t / 0.13), s = 1.6 - 0.6 * k + Math.sin(Math.min(1, q.t / 0.32) * Math.PI) * 0.06;
    c.save();
    c.globalAlpha = Math.min(1, k * 1.5, Math.max(0, (TAG - q.t) * 6));
    c.translate(x, y); c.rotate(-0.045); c.scale(s, s);
    c.fillStyle = K; c.fillRect(-W / 2 + 3, -H / 2 + 3, W, H);
    c.fillStyle = '#fffaf0'; c.fillRect(-W / 2, -H / 2, W, H); c.strokeStyle = K; c.lineWidth = 2.5; c.lineJoin = 'miter'; c.strokeRect(-W / 2, -H / 2, W, H);
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = K; c.fillText(q.text, -W / 2 + 13, 1);
    if (q.lv) for (let i = 0; i < 3; i++) { el(c, W / 2 - 40 + i * 13, 0, 4.4, 4.4); ink(c, i < q.lv ? '#d23c1c' : '#ecdfbd', 1.8); }
    c.restore();
  }
  /* low を わたすと、上に すきまが ないとき その高さから 下に出す。大きな札に かくれるときは 出さずに false を かえす */
  function bubble(x, y, text, tx, ty, low) {
    const c = ctx, L = text.split('\n');
    c.font = TALK;
    let w = 0;
    L.forEach(function (s) { w = Math.max(w, c.measureText(s).width); });
    w += 22;
    const h = L.length * 21 + 13;
    x = clamp(x, R.x0 + w / 2 + 6, R.x1 - w / 2 - 6);
    const min = topMin(), under = low !== undefined && y - h < min; // 上の ボタンや 足音メーターに かくれるとき
    if (under) { y = low + 10 + h; ty = low; }
    // 家具の 吹き出しが、ほかの 家具の 紙きれや「形 → 効果」の札と 重なるとき。ずらすと だれの セリフか 分からなくなるので、あいてから 見せる
    if (low !== undefined && placed.some(function (q) { return !q.talk && Math.abs(x - q.x) < (w + q.w) / 2 + 2 && y + 6 > q.y - q.h && y - h < q.y + 2; })) return false;
    // ほかの吹き出しと重なるときは、上（下に出したときは 下）へずらす
    const y00 = y;
    for (let n = 0; n < 3; n++) placed.forEach(function (q) {
      if (Math.abs(x - q.x) < (w + q.w) / 2 + 4 && y > q.y - q.h - 4 && y - h < q.y + 4) y = under ? q.y + h + 10 : q.y - q.h - 10;
    });
    y = Math.max(y, h + min);
    if (low !== undefined && (covered(y - h, y + 10) || ringed(x, w, y - h, y + 10))) return false;
    placed.push({ x: x, y: y, w: w, h: h, talk: true });
    const bx0 = clamp(tx, x - w / 2 + 14, x + w / 2 - 14), d = under ? -1 : 1, e = under ? y - h : y;
    if ((y00 - y) * d > 1) { tx = bx0; ty = e + 8 * d; } // しっぽが ほかの吹き出しに かぶらないように
    c.beginPath(); c.moveTo(bx0 - 7, e - 3 * d); c.lineTo(tx, ty); c.lineTo(bx0 + 7, e - 3 * d); c.closePath(); ink(c, '#fffaf0', 2.5);
    rr(c, x - w / 2, y - h, w, h, 9); ink(c, '#fffaf0', 2.5);
    c.beginPath(); c.moveTo(bx0 - 4.4, e - d); c.lineTo(bx0 + 4.4, e - d); c.strokeStyle = '#fffaf0'; c.lineWidth = 4.4; c.lineCap = 'butt'; c.stroke(); // しっぽの つけねの 線だけ 消す
    c.fillStyle = K; c.textAlign = 'center'; c.textBaseline = 'middle';
    L.forEach(function (s, i) { c.fillText(s, x, y - h + 17 + i * 21); });
    return true;
  }

  /* ---------- お手本（しばらく触らないと出る） ---------- */
  function updateDemo(dt) {
    const away = stroke || casts.length || slip || (visit && (visit.out || visit.t < 2.3));
    if (away || banners.length || panel()) {
      idle = 0;
      // 呪文帖で えらんだ お手本は 残しておく。大きな札や 呪文帖が 出ているだけなら、時間を 止めて 待つ（下の欄の「点線を なぞって」と くいちがわない）
      if (away && (!(demo && demo.keep) || stroke || (visit && visit.out))) demo = null;
      return;
    }
    idle += dt;
    if (visit) { // 見回り中は 大家さんの上に
      if (!demo && idle > 1.7 && visit.t < visit.end - 1.6) {
        const sp = landGuide();
        if (visit.shown !== sp.id) { // 下の欄の 形も、お手本と そろえる
          visit.shown = sp.id;
          say((visit.n ? 'つぎは ' : '大家さんに ') + '「' + sp.mark + '」を かこう', visit.gift ? 'ここまでで 家賃 −' + visit.gift.toLocaleString() + '円' : '魔法が かかると 家賃が 下がる', false, sp);
        }
      }
      if (demo) { demo.t += dt; if (demo.t > DEMO) { if (demo.keep) demo.t = 0; else { demo = null; idle = 0; } } }
      return;
    }
    let due = false;
    if (demo && demo.keep) guideT = 0; // 詠唱中に 呪文帖で えらんだ お手本を、つぎの 案内で 上書きしない
    if (guideT > 0 && visitWait <= 0) { guideT -= dt; due = guideT <= 0; }
    if (!demo && !touched && idle > 0.9) { demo = { sp: first.sp, o: first.o, t: 0, n: 0 }; idle = 0; if (!bubbles.length) speak(first.o, first.sp.wish); }
    else if (touched && novice() && !(wish && wish.sp.id === 'dot')) { // はじめての 魔法までは、同じ お手本を 出しつづける
      if (!demo && idle > 1.2) { const g = wish || first; aimAt(g); guideSay(g); }
    }
    else if (touched && (due || (!demo && idle > 7))) {
      const g = again;
      miss++;
      if (g && !g.o.lv[g.sp.id] && freeList().indexOf(g.o) >= 0) {
        aimAt(g);
        say('もう一度「' + g.sp.mark + '」に ちょうせん', '赤い丸から、点線の とおりに なぞろう', false, g.sp);
        speak(g.o, g.sp.wish);
      } else guideSay(showGuide(null));
    }
    if (demo) {
      demo.t += dt;
      if (novice()) { // 点線は 消さず、指だけ くり返す
        if (demo.t > 2.9) { demo.t = 0; demo.n++; idle = 0; if (demo.n % 2 === 0 && !bubbles.length) speak(demo.o, demo.sp.wish); }
      }
      else if (demo.t > DEMO) { // 触りはじめた人には、点線を しばらく 出したままにする
        if (touched && demo.n < (demo.keep ? 5 : 2)) { demo.t = 0; demo.n++; idle = 0; } else { demo = null; idle = touched ? 4.5 : 0.4; }
      }
    }
  }
  const DEMO = 4.6, DS = 46; // お手本の 長さ（秒）と 大きさ
  // 大家さんのときは、顔に かからない 体の 上
  function demoX(o) { return o === LAND ? o.cx - 20 : clamp(o.cx, R.x0 + DS + 12, R.x1 - DS - 12); }
  // 低い所にある物（ネコなど）の お手本が、下の説明欄に かくれないように
  function demoY(o) { return Math.min(o === LAND ? o.cy + 26 : o.cy, R.capY - DS - 8); }
  /* なぞるための 点線。はじめの点は 赤い丸 */
  function dotted(c, sp, x, y) {
    const P = sp.pts.map(function (p) { return [x + p[0] * DS, y + p[1] * DS]; });
    line(c, P, 'rgba(51,38,31,.28)', 20); // うすい影の 帯。取っ手や 貼り紙の 上でも 点が まぎれない
    c.save();
    c.setLineDash([1, 11]);
    line(c, P, K, 9); line(c, P, '#fffaf0', 5.5);
    c.restore();
    el(c, P[0][0], P[0][1], 7, 7); ink(c, '#d23c1c', 2.5);
  }
  function drawDemo() {
    const c = ctx, P = demo.sp.pts, s = DS, k = clamp((demo.t - 0.2) / 1.6, 0, 1), x0 = demo.x || demoX(demo.o), y0 = demo.y || demoY(demo.o);
    c.globalAlpha = novice() ? 1 : clamp(Math.min(demo.t * 5, (DEMO - demo.t) * 3), 0, 1);
    dotted(c, demo.sp, x0, y0);
    c.globalAlpha = 1;
    if (demo.t > 2.6) return;
    const at = k * (P.length - 1), n = Math.floor(at), f = at - n;
    const pts = P.slice(0, n + 1).map(function (p) { return [p[0] * s, p[1] * s]; });
    if (n < P.length - 1) pts.push([(P[n][0] + (P[n + 1][0] - P[n][0]) * f) * s, (P[n][1] + (P[n + 1][1] - P[n][1]) * f) * s]);
    const e = pts[pts.length - 1];
    c.save();
    c.translate(x0, y0);
    c.globalAlpha = demo.t > 2.1 ? Math.max(0, 1 - (demo.t - 2.1) * 2) : 1;
    line(c, pts, '#d23c1c', 9); line(c, pts, '#fff0c4', 4);
    // ゆび
    c.translate(e[0], e[1]); c.rotate(-0.5);
    rr(c, -8, -3, 16, 44, 8); ink(c, '#efb88d', 2.5);
    rr(c, -4.5, 0, 9, 10, 4); ink(c, '#fbdcc0', 1.5);
    c.restore();
  }

  /* ---------- 1コマ ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = now - last, dt = Math.min(0.033, Math.max(0.001, gap / 1000 || 0.016));
    last = now;
    // 重い状態が 続いたら、画面の細かさを 1段だけ下げて 軽くする
    slow = gap > 24 && gap < 150 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 90 && maxDpr > 1.5) { maxDpr = 1.5; if (R.dpr > 1.5) resize(); }
    try {
      // 画面を 回したあとなど、大きさの 知らせが 来ないことが ある。ずれていたら 直す
      if ((sizeT -= dt) <= 0) { sizeT = 0.5; if (R.W !== Math.max(1, cv.clientWidth || window.innerWidth) || R.H !== Math.max(1, cv.clientHeight || window.innerHeight)) resize(); }
      update(dt);
    } catch (e) { skipped(e); }
    try {
      if (broken) { broken = false; cv.width = cv.width; } // 前のコマが とちゅうで 止まったとき、切りぬきなどの 設定が 残って 画面が 欠けないように
      render();
    } catch (e) { broken = true; skipped(e); }
  }
  let broken = false;
  function skipped(e) {
    stroke = null;
    if (!warned) { warned = true; console.warn('1コマ とばしました', e); }
  }
  const PUFF = 0.45; // 煙は すぐ消す（効果が よく見えるように）
  function update(dt) {
    time += dt;
    const run = [];
    // 呪文帖や 写真を 開いているあいだは 待つ（うしろで 止まっている お知らせの紙と、音や おさがりが ずれないように）
    if (!panel()) timers = timers.filter(function (q) { q.t -= dt; if (q.t <= 0) { run.push(q.fn); return false; } return true; });
    run.forEach(function (f) { f(); });
    const an = Snd.now();
    while (beats.length && beats[0].t <= an) {
      const o = beats.shift().o;
      o.beat = 1;
      // 鳴っている家具から 音符が 出る（出しすぎない。お手本や 吹き出しには かぶせない）
      if (!(demo && Math.hypot(demo.o.cx - o.cx, demo.o.cy - o.cy) < 100) && !bubbles.some(function (b) { return b.o === o; }) && !save.m && !visit && !casts.length && !(o.cb.choir > 0.1) && notes.length < 6 && Math.random() < 0.35) {
        notes.push({ x: o.cx + (Math.random() - 0.5) * o.hw, y: Math.max(112, o.cy - o.hh - 4), s: Math.random() < 0.5 ? '♪' : '♫', d: Math.random() * TAU, t: 0 });
      }
    }
    notes = notes.filter(function (q) { q.t += dt; return q.t < 1.1; });
    const open = panel();
    if (slip && !open) { slip.t += dt; if (slip.t > Fx.SLIP) { slip = null; label(); } }
    holdCheck();
    if (visit) { if (!open) updateVisit(dt); }
    else if (steps >= need() + 2 && !stroke && !slip && !open && (fullT += dt) > 0.9) burstIn(); // いまの 結果を 見せてから
    else if (visitWait > 0 && !casts.length && !stroke && !banners.length && !open && chain < 2) { visitWait -= dt; if (visitWait <= 0) startVisit(); }
    else if (visitWait <= 0 && !casts.length && !stroke && !bubbles.length && !open && !slip && !banners.length && !ending && !(demo && demo.keep)) { // 大きな札の うしろや、呪文帖で えらんだ お手本の 途中では 始めない
      talkT -= dt;
      if (talkT <= 0) { talkT = 10 + Math.random() * 7; smallTalk(); }
    }
    Life.tick(dt, wind(), function () { if (!open) Snd.S.drip(); });
    try { Life.screen(time, dt, function (c, o) { drawFigure(c, o, true); }); } catch (e) { /* テレビだけ 映らない */ }
    quake = Math.max(0, quake - dt * 4);
    if (undo && !open) { undoT -= dt; if (undoT <= 0) undoOff(); }
    if (side0) { side0.t += dt; if (side0.t > SIDE) side0 = null; }
    if (goalT > 0 && !stroke && !casts.length && !open) { // 壁などを つついた あとの 返事を 読んだら、目標に もどす
      goalT -= dt;
      if (goalT <= 0 && demo && novice() && goalHidden()) say(TRACE, GOAL0, false, demo.sp);
    }
    if (tipT > 0) { tipT -= dt; if (tipT <= 0) $('tip').classList.remove('on'); }
    if (banners.length && !open && !slip) {
      const b = banners[0];
      if (b.t > 0 || (!casts.length && !(visit && visit.t < 1.9))) { // 詠唱中と 大家さんの あいさつ中は、新しい札を 出さずに 待つ
        if (b.horn) { b.horn = false; Snd.S.promote(); }
        b.t += dt; if (b.t > (b.dur || 1.9)) banners.shift();
      }
      else if (b.lite) { b.wait = (b.wait || 0) + dt; if (b.wait > 4) banners.shift(); } // 待たせすぎた 小さな知らせは 出さない
    }
    LIST.forEach(function (o) { if (o.on2) updateObj(o, dt); });
    updateHome(dt);
    Quirk.tick(dt, LIST);
    casts.slice().forEach(function (q) {
      q.t += dt;
      if (q.t >= q.dur + HUSH) { casts.splice(casts.indexOf(q), 1); finishCast(q); }
    });
    if (!open) updateChain(dt);
    puffs = puffs.filter(function (p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; return p.t < PUFF; });
    // 大きな札に かくれている あいだは 時間を 止めて、札が 消えてから 見せる
    if (!open) { // 呪文帖の うしろで、読まれないまま 消えないように
      bubbles = bubbles.filter(function (b) { return stays(b, 2.6, 1.2, dt); });
      tags = tags.filter(function (q) { return stays(q, TAG, 0.6, dt); });
    }
    // 目標に とどいたら、お祝いの札の あとに、記念の チラシを 出す（手が あいているとき）
    if (ending && !banners.length && !slip && !visit && !casts.length && !stroke && !open) { const e = ending; ending = ''; shoot(e); }
    dim += ((casts.length ? 0.3 : 0) - dim) * Math.min(1, dt * 6);
    updateDemo(dt);
  }
  function render() {
    const c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.drawImage(bg, 0, 0);
    world(c);
    placed = [];
    drawSide(c);
    Life.win(c, time);
    Life.light(c, R);
    // 流れ星（だれも願いごとは しない）。月に魔法が かかるほど ふえる
    const mt = Math.min(8, total(byId.moon)), every = 11 / (1 + mt * 0.4);
    for (let i = save.p === 0 ? 0 : 1; i <= mt; i++) { // 昼間は 月の魔法のぶんだけ
      const st = (time + i * 1.37) % every;
      if (st < 1 || st > 1.6) continue;
      const k = (st - 1) / 0.6, x = 150 - (i * 29) % 42 - k * 46, y = 128 + (i * 17) % 40 + k * 32;
      line(c, [[x, y], [x + 18 * (1 - k) + 4, y - 12 * (1 - k) - 3]], '#fff6d0', 2.5);
    }
    if (quake > 0 && !calm) c.translate(0, Math.sin(quake * 22) * 3 * quake);
    // 電球のあかり
    const L = byId.lamp, dark = Math.min(1, F(L, 'ghost') / 3);
    if (dark > 0.02) { c.fillStyle = 'rgba(24,26,52,' + (0.5 * dark).toFixed(3) + ')'; c.fillRect(R.x0 - 2, R.y0 - 2, R.x1 - R.x0 + 4, R.y1 - R.y0 + 4); }
    const g = c.createRadialGradient(L.cx, L.cy + 8, 8, L.cx, L.cy + 8, 280 * (1 + 0.25 * F(L, 'wide')));
    const la = (1 - 0.6 * dark) * (1 - 0.3 * Math.min(1, F(L, 'shake')) * (0.5 + 0.5 * Math.sin(time * 8)));
    const lr = Math.min(1, F(L, 'rainbow')), tint = 'hsla(' + (lr > 0.05 ? Math.round((time * 45) % 360) : 48) + ',' + Math.round(100 - 10 * lr) + '%,' + Math.round(83 - 18 * lr) + '%,';
    g.addColorStop(0, tint + (0.62 * la).toFixed(3) + ')'); g.addColorStop(0.35, tint + ((0.24 + 0.14 * lr) * la).toFixed(3) + ')'); g.addColorStop(1, tint + '0)');
    c.fillStyle = g; c.fillRect(R.x0, R.y0, R.x1 - R.x0, R.y1 - R.y0);
    LIST.forEach(function (o) {
      if (o.id === 'clock') drawHome(c); // 月より 手前を 通る
      if (o.id === 'table') Life.leak(c); // せんめんきは ちゃぶだいの おく
      if (o.on2) drawObj(o);
    });
    Quirk.draw(c, time);
    if (visit) drawLandlord();
    let dz = visit ? LAND.cb.disco || 0 : 0;
    LIST.forEach(function (o) {
      if (!o.on2) return;
      dz = Math.max(dz, o.cb.disco || 0);
      Fx.cmd(c, o, time);
    });
    if (visit) Fx.cmd(c, LAND, time);
    Fx.disco(c, time, Math.min(1, dz), R);
    if (dim > 0.01) { c.fillStyle = 'rgba(38,20,14,' + dim.toFixed(3) + ')'; c.fillRect(R.x0 - 2, R.y0 - 2, R.x1 - R.x0 + 4, R.y1 - R.y0 + 4); }
    if (visit && casts.some(function (q) { return q.o === LAND; })) drawLandlord();
    casts.forEach(function (q) { drawCast(q, false); });
    drawLinks(c);
    casts.forEach(function (q) {
      if (solo(q)) return;
      if (q.o === LAND) { // ふすまの むこうに いる ぶんは 切りとる
        if (!visit) return;
        c.save(); c.beginPath(); c.rect(R.x0 - 2, R.y0 - 2, landEdge() - R.x0 + 2, R.y1 - R.y0 + 4); c.clip();
        drawObj(LAND);
        c.restore();
        return;
      }
      drawObj(q.o);
      LIST.forEach(function (p) { if (p.on === q.o.id && p.on2) drawObj(p); }); // ちゃぶだいの 上の やかんも いっしょに
    });
    casts.forEach(function (q) { drawCast(q, true); });
    casts.forEach(drawCard);
    puffs.forEach(function (p) {
      const k = p.t / PUFF;
      c.globalAlpha = 1 - k;
      el(c, p.x, p.y, p.r * (0.6 + k), p.r * (0.6 + k)); ink(c, '#fbf3df', 2);
    });
    c.globalAlpha = 1;
    if (demo && !banners.length && !slip) drawDemo();
    if (visit && visit.wait) { // 大家さんを 待っている線
      c.globalAlpha = 0.65 + 0.3 * Math.sin(time * 12);
      line(c, visit.wait.pts, '#d23c1c', 9); line(c, visit.wait.pts, '#fff0c4', 4);
      c.globalAlpha = 1;
    }
    if (stroke) {
      const o = stroke.fixed && (stroke.pts.length < 2 || !visit || visit.t < READY) ? null : stroke.o; // 見回り中は、大家さんが 入って 線になるまで ねらいの輪を 出さない
      if (stroke.tr) dotted(c, stroke.tr.sp, stroke.tr.x, stroke.tr.y);
      if (o && stroke.pts.length > 1) {
        const path = toPath(stroke.pts.map(function (p) { return [p[0] - o.cx, p[1] - o.cy]; }));
        c.save(); c.translate(o.cx, o.cy); c.globalAlpha = 0.5; mirror(c, path, 3.5, 1.5); c.restore();
      }
      if (o) {
        c.save(); c.translate(o.cx, o.cy); c.rotate(time * 0.6); c.setLineDash([9, 7]);
        c.beginPath(); c.arc(0, 0, Math.max(o.hw, o.hh) + 10, 0, TAU); c.strokeStyle = '#d23c1c'; c.lineWidth = 3; c.stroke(); c.restore();
      }
      line(c, stroke.pts, '#d23c1c', 9); line(c, stroke.pts, '#fff0c4', 4);
    }
    if (stroke && stroke.hold && time - stroke.t0 > HOLD0) { // 長おしの たまりぐあい
      const p = stroke.pts[0], k = clamp((time - stroke.t0 - HOLD0) / (HOLD - HOLD0), 0, 1);
      c.beginPath(); c.arc(p[0], p[1], 38, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      c.lineCap = 'round'; c.strokeStyle = K; c.lineWidth = 11; c.stroke(); c.strokeStyle = '#fffaf0'; c.lineWidth = 6; c.stroke();
    }
    if (notes.length) {
      c.font = '800 19px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      notes.forEach(function (q) {
        const x = q.x + Math.sin(q.t * 5 + q.d) * 6, y = q.y - q.t * 34;
        c.globalAlpha = Math.min(1, (1.1 - q.t) * 2.5);
        c.strokeStyle = '#fffaf0'; c.lineWidth = 5; c.strokeText(q.s, x, y); c.fillStyle = '#c93a1e'; c.fillText(q.s, x, y);
      });
      c.globalAlpha = 1;
    }
    const aim = demo ? demo.o : stroke && stroke.tr ? stroke.tr.o : null;
    if (!shooting && !visit) tags.forEach(drawTag); // お知らせの紙に かくれる ぶんは、drawTag が 待たせる
    bubbles.forEach(function (b) {
      // お手本の点線が 吹き出しに かくれないよう、その上に出す
      const half = (b.o === aim ? Math.max(b.o.hh, DS + 10 + b.o.cy - demoY(b.o)) : b.o.hh) + 8, top = b.o.cy - Math.max(half, b.o.hh + 8 + headroom(b.o));
      const ax = b.o.cx - (b.o === byId.table ? 46 : 0); // ちゃぶだいは、上の やかんを かくさないように 左へ
      b.hid = !bubble(ax, top - 10, b.text, ax, top, b.o.cy + half);
    });
    if (visit) landlordTalk();
    drawChain(c);
    if (slip) Fx.slip(c, slip, landPeek);
    else if (banners.length) Fx.banner(c, banners[0]);
  }

  /* ---------- 文字とボタン ---------- */
  function panel() { return $('book').classList.contains('on') || $('photo').classList.contains('on'); }

  let photoAt = 0, asked = false; // photoAt：チラシが 出た時刻 ／ asked：「はじめから」を 1回 おしたか
  /* 「はじめから」は 家賃の 進みが 消えるので、2回 おしたときだけ やり直す（呪文帖の ボタンと 同じ） */
  function againAsk(on) { asked = on; $('pAgain').textContent = on ? '本当に？' : 'はじめから'; }
  function again2() {
    if (asked) { againAsk(false); restart(); return; }
    againAsk(true);
    Snd.S.poke(1);
    $('pNote').textContent = 'もう一度 おすと、家賃 ' + RENT0.toLocaleString() + '円から やり直す';
  }

  /* 写真をとって、物件チラシにする。end を わたすと 達成の画面（'zero' = 0円、'swap' = 大家さん交代） */
  function shoot(end) {
    if (panel()) return;
    endNow = end || '';
    photoAt = time;
    againAsk(false);
    $('photo').classList.toggle('end', !!end);
    $('pNote').textContent = !end ? '画像を 長おししても 保存できます' : (end === 'zero' ? '家賃 0円 達成！' : 'あなたが 大家さん！') + '　見回り ' + save.v + '回で なしとげた';
    $('pClose').textContent = end ? 'つづける' : 'とじる';
    const list = LIST.filter(function (o) { return o.on2 && total(o) > 0; }).sort(function (a, b) { return total(b) - total(a); });
    const sum = {}, count = function (id, f) { return LIST.reduce(function (n, o) { return n + (o.on2 && o.lv[id] ? f(o.lv[id]) : 0); }, 0); };
    let all = 0;
    list.forEach(function (o) { for (const k in o.lv) { sum[k] = (sum[k] || 0) + o.lv[k]; all += o.lv[k]; } });
    const top = Object.keys(sum).filter(function (k) { return sum[k] > 0; }).sort(function (a, b) { return sum[b] - sum[a]; });
    const adj = function (k) { return spellById[k].adj; };
    const equip = list.slice(0, 3).map(function (o) {
      const m = COMBOS.filter(function (q) { return o.lv[q.a] && o.lv[q.b]; })[0];
      const w = Quirk.active(o);
      if (w || m) return o.name + '（' + (w || m).name + '）';
      return adj(Object.keys(o.lv).sort(function (a, b) { return o.lv[b] - o.lv[a]; })[0]) + ' ' + o.name;
    });
    const two = function () { return 2; };
    const remark = save.r < 0 ? '家賃は 大家さんが はらいます' : save.r === 0 ? '家賃は いただいて おりません' : visit && total(LAND) ? '大家さんにも 魔法が かかっています' : all > 40 ? '内見は 自己責任で お願いします' :
      all > 14 ? '夜どおし 合奏が あります' : all > 0 ? '大家さんには ないしょです' : 'ふつうです。とても ふつうです';
    const keep = [stroke, demo, dim, banners, slip];
    try {
      stroke = null; demo = null; dim = 0; banners = []; slip = null; shooting = true;
      render();
      const url = Fx.flyer({
        name: top.length ? top.slice(0, 2).map(adj).join('、') + ' 四畳半' : 'ごく ふつうの 四畳半',
        rent: Fx.yen(save.r),
        facts: [['交通', '駅 徒歩12分'], ['築年数', '61年'], ['同居している 家具', list.length + '体'], ['あし', count('legs', two) + '本'], ['め', count('dot', function (n) { return [0, 2, 3, 3][n]; }) + '個'],
          ['うで', count('arms', two) + '本'], ['大家さんの 見回り', save.v + '回']],
        equip: equip.length ? equip : ['電気・水道・ネコ', '魔法は まだ ありません'],
        stamp: end === 'zero' ? ['家賃', '0円'] : end === 'swap' ? ['大家', '交代'] : null,
        remark: remark, rank: RANKS[rankNo()][1] + 'の 魔法使い',
        scene: function (c, x, y, w, h) {
          const s = R.S * R.dpr;
          c.drawImage(cv, R.ox * R.dpr, R.oy * R.dpr + 100 * s, 400 * s, 580 * s, x, y, w, h);
        }
      });
      $('pImg').src = url; $('pSave').href = url;
      $('photo').classList.add('on');
      Snd.S.shutter();
    } catch (e) {
      endNow = ''; broken = true;
      say('写真が とれなかった', 'フィルムが 切れていた');
    }
    shooting = false;
    stroke = keep[0]; demo = keep[1]; dim = keep[2]; banners = keep[3]; slip = keep[4];
  }
  function closePhoto() {
    const e = endNow;
    endNow = '';
    $('photo').classList.remove('on');
    if (e === 'zero') say('つぎの 目標は −18,000円', '大家さんが 家賃を はらう 部屋に しよう');
    else if (e === 'swap') say('きょうから あなたが 大家さん', '家具たちは 家賃を はらう 気が ない');
    if (e) guideT = 5;
  }
  /* 家賃を もとに もどして、もう一度。呪文帖に あつめた物は のこす */
  function restart() {
    endNow = ending = '';
    closePhoto(); closeBook(); undoOff();
    if (casts.length) Snd.hush();
    fullT = 0; casts = []; stroke = null; bubbles = []; tags = []; banners = []; puffs = []; notes = []; timers = [];
    chain = 0; chainEnd = null; held = null; slip = null; visit = null; home = null; demo = null; wish = null; again = null; side0 = null;
    Quirk.clear();
    steps = 0; visitWait = 0; miss = 0; talkT = 9; idle = 0; guideT = 2.8;
    save.r = RENT0; save.v = 0; save.z = 0; save.e = 0;
    page = 's';
    setSky(0, 0);
    LIST.concat([LAND]).forEach(function (o) {
      for (const k in o.lv) o.lv[k] = 0;
      o.goal = 0; o.drop = 0; o.dv = 0; o.poke = 1;
      if (o.late) { o.on2 = false; o.fa = {}; o.fv = {}; }
    });
    store(); pips(); label();
    Snd.S.sweep();
    say('家賃 ' + RENT0.toLocaleString() + '円から もう一度', '呪文帖は そのまま 残っている');
  }
  function capIcon(sp) {
    $('cicon').innerHTML = sp ? icon(sp.pts, sp.id) : '';
    $('cap').classList.toggle('ic', !!sp);
  }
  /* かいている とちゅうの 見分けを そのまま見せる */
  function live(sp, o) {
    $('c1').textContent = '「' + sp.mark + '」→ ' + sp.name;
    $('c2').textContent = 'はなすと ' + o.name + 'に かかる';
    $('cap').classList.remove('new');
    capIcon(sp);
    fitTitle();
  }
  /* 1行目が 少しだけ はみ出すときは、文字を 14px まで 小さくして 1行に おさめる（欄が ふくらんで 部屋を かくさないように） */
  function fitTitle() {
    const e = $('c1');
    e.style.fontSize = '';
    let s = parseFloat(window.getComputedStyle(e).fontSize) || 16;
    while (s > 14 && e.offsetHeight > s * 2) { s -= 1; e.style.fontSize = s + 'px'; }
    if (e.offsetHeight > s * 2) e.style.fontSize = ''; // それでも 2行に なるなら、もとの 大きさで
  }
  /* sp を わたすと、左に その形を 大きく出す */
  function say(a, b, fresh, sp) {
    const el0 = $('cap');
    capIcon(sp);
    $('c1').textContent = a; $('c2').textContent = b || '';
    fitTitle();
    goalT = novice() && b !== GOAL0 ? 3.2 : 0;
    el0.classList.toggle('new', !!fresh);
    el0.classList.remove('pop');
    void el0.offsetWidth;
    el0.classList.add('pop');
  }
  function pips() {
    const n = need();
    let h = '';
    for (let i = 0; i < n; i++) h += '<i' + (i < steps ? ' class="on"' : '') + '></i>';
    $('pips').innerHTML = h;
  }
  function label() {
    $('bBook').textContent = '呪文帖 ' + save.d.length + '/' + SPELLS.length;
    if (slip) return; // お知らせの紙が 出ているあいだは まだ かえない
    $('rent').textContent = '家賃 ' + Fx.yen(save.r);
    // 0円の つぎは「大家さん 交代」が 目標。幅が 足りなくなるので、そのときは「大家さんの」を はぶく
    $('goal').textContent = save.r > 0 ? '目標 0円' : '目標 −' + RENT0.toLocaleString() + '円';
    $('goal').style.display = save.r > 0 || !save.z ? '' : 'none';
    $('steps').classList.toggle('past', save.r <= 0);
  }
  function icon(p, id) {
    if (id === 'dot') return '<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="5" fill="#c93a1e"/></svg>';
    const d = p.map(function (q) { return (23 + q[0] * 16).toFixed(1) + ',' + (23 + q[1] * 16).toFixed(1); }).join(' ');
    const s = p[0];
    return '<svg viewBox="0 0 46 46"><polyline points="' + d + '" fill="none" stroke="#c93a1e" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + (23 + s[0] * 16).toFixed(1) + '" cy="' + (23 + s[1] * 16).toFixed(1) + '" r="4.6" fill="#d23c1c" stroke="#33261f" stroke-width="2.2"/></svg>'; // お手本と 同じ 赤い丸
  }
  let page = 's'; // 呪文帖の いま 開いている ページ
  function openBook() {
    const has = function (id) { return save.d.indexOf(id) >= 0; };
    const next = RANKS[rankNo() + 1];
    $('stat').innerHTML = '<strong>' + RANKS[rankNo()][1] + '</strong>' + (next ? '（つぎの 階級まで あと ' + (next[0] - save.d.length - save.k.length - save.q.length) + '）' : '（これより 上は ない）') +
      '<br>いまの家賃 ' + Fx.yen(save.r) + '（' + (save.r > 0 ? 'めざせ 0円' : save.z ? '大家さん 交代ずみ' : 'つぎは 大家さん交代') + '）';
    // はじめは 呪文だけを 見せる。ほかの一覧は、呪文を 3つ 見つけるか、1つ 出会ってから
    const more = grown() || save.k.length || save.q.length || save.s.length || save.g.length;
    if (!more) page = 's';
    // 1ページずつ めくる。ひとつづきだと 長すぎて さがせない
    const html = {};
    html.s = '<h3>呪文 ' + save.d.length + '/' + SPELLS.length + ' <small>さわると 部屋に お手本が 出る</small></h3>' + SPELLS.map(function (s) {
      const ok = has(s.id);
      return '<button type="button" data-g="s:' + s.id + '" class="sp' + (ok ? '' : ' no') + '">' + icon(s.pts, s.id) + '<b>' + (ok ? s.name : '？？？') + '</b><small>' + s.mark + '</small></button>';
    }).join('') + (more ? '' : '<p>呪文を 3つ 見つけると、つづきの ページが 開く</p>');
    html.q = '<h3>家具の とくいわざ ' + save.q.length + '/' + Quirk.LIST.length + ' <small>相性の いい 形が 1つずつ ある</small></h3>' + Quirk.LIST.map(function (m) {
      const ok = save.q.indexOf(m.id) >= 0, s = spellById[m.s], o = byId[m.o];
      const tag = ok && o.on2 ? 'button' : 'div'; // 見つけたものは もう一度 ためせる
      return '<' + tag + (tag === 'button' ? ' type="button" data-g="q:' + m.id + '"' : '') + ' class="sp' + (ok ? '' : ' no') + '"><small>' + (o.on2 || ok ? o.name : 'まだ いない 家具') + '</small><span class="two">' + (ok ? icon(s.pts, s.id) : '<i>？</i>') + '</span><b>' + (ok ? m.name : '？？？') + '</b></' + tag + '>';
    }).join('');
    html.k = '<h3>合体魔法 ' + save.k.length + '/' + COMBOS.length + ' <small>同じ相手に 2つ 重ねる</small></h3>' + COMBOS.map(function (m) {
      const ok = save.k.indexOf(m.id) >= 0, a = spellById[m.a], b = spellById[m.b];
      return '<button type="button" data-g="k:' + m.id + '" class="sp' + (ok ? '' : ' no') + '"><span class="two">' + icon(a.pts, a.id) + '＋' + (ok ? icon(b.pts, b.id) : '<i>？</i>') + '</span><b>' + (ok ? m.name : '？？？') + '</b></button>';
    }).join('');
    html.t = '<h3>家具の寸劇 ' + save.s.length + '/' + Life.SKITS.length + ' <small>同じ魔法を ふたりに かけて、すこし 待つ</small></h3>' + Life.SKITS.map(function (k) {
      const ok = save.s.indexOf(k.id) >= 0, a = spellById[k.need];
      return '<div class="sp' + (ok ? '' : ' no') + '"><div class="two">' + (a ? icon(a.pts, a.id) + '×2' : 'ネコ＋<i>？</i>') + '</div><b>' + (ok ? k.name : '？？？') + '</b></div>';
    }).join('');
    html.g = '<h3>もらった お礼 ' + save.g.length + '/' + LIST.length + ' <small>家具の ねがいを かなえると もらえる</small></h3>' + LIST.map(function (o) {
      const ok = save.g.indexOf(o.id) >= 0;
      return '<div class="sp' + (ok ? '' : ' no') + '"><small>' + (o.on2 || ok ? o.name : 'まだ いない 家具') + '</small><b>' + (ok ? o.gift : '？？？') + '</b></div>';
    }).join('');
    html.e = '<h3>そのほか</h3><p>部屋いっぱいに 大きく かくと、全員に かかる<br>長おしすると、その家具だけ もとに もどる<br>すぐ つぎを かくと、れんぞく詠唱で 家賃が 下がる（最高 ' + save.n + '連）<br>時計を まわすと 時間が すすむ<br>月に かけると、天気が かわる ことがある<br>パソコンでは、スペースキーで お手本どおりに かける<br>だれに どの呪文を かけたか ' + save.c.length + '/' + (LIST.length + 1) * SPELLS.length + '</p>' + (save.v ? '<button type="button" id="gAgain" data-g="ask" class="sp">家賃 ' + RENT0.toLocaleString() + '円から やり直す</button>' : '');
    $('tabs').innerHTML = [['s', '呪文'], ['q', 'わざ'], ['k', '合体'], ['t', '寸劇'], ['g', 'お礼'], ['e', 'ほか']].map(function (t) {
      return '<button type="button" role="tab" data-p="' + t[0] + '" aria-selected="' + (t[0] === page) + '">' + t[1] + '</button>';
    }).join('');
    $('tabs').classList.toggle('on', !!more);
    $('grid').innerHTML = html[page];
    $('grid').scrollTop = 0;
    $('book').classList.add('on');
  }
  function closeBook() { $('book').classList.remove('on'); }
  /* おそうじの あと 8秒は、ボタンが「やっぱり」に かわり、消した魔法を 元に もどせる */
  let undo = null, undoT = 0;
  function undoOff() { if (undo) { undo = null; $('bClean').textContent = 'おそうじ'; } }
  function clean() {
    if (visit) { say('いまは うごけない', '大家さんが 見ている'); return; }
    if (undo) {
      const old = undo;
      undoOff();
      LIST.forEach(function (o) { if (old[o.id]) { o.lv = old[o.id]; o.poke = 1; if (!o.on && o.drop === 0) o.jump = 1; } });
      Snd.S.puff(true);
      say('やっぱり 元に もどした', '家具たちも ほっとしている');
      guideT = 3;
      return;
    }
    if (!casts.length && !LIST.some(function (o) { return o.on2 && total(o) > 0; })) {
      Snd.S.sweep();
      say('もう じゅうぶん きれい', 'いまは だれにも 魔法が ない');
      guideT = 2.5;
      return;
    }
    const kept = {};
    LIST.forEach(function (o) { if (o.on2 && total(o) > 0) kept[o.id] = Object.assign({}, o.lv); });
    if (casts.length) Snd.hush(); // となえかけの 声も 止める
    casts = []; stroke = null; bubbles = []; tags = []; banners = []; chain = 0; Quirk.clear();
    LIST.forEach(function (o) { for (const k in o.lv) o.lv[k] = 0; o.poke = o.on2 ? 1 : 0; o.goal = 0; });
    Snd.S.sweep();
    if (Object.keys(kept).length) { undo = kept; undoT = 8; $('bClean').textContent = 'やっぱり'; }
    say('ぜんぶ ふつうに もどした', undo ? '「やっぱり」を おすと 元どおり' : '少し さみしい');
    guideT = 4.5;
  }
  function mute() {
    save.m = save.m ? 0 : 1; store(); Snd.setMute(!!save.m); muteLabel();
  }
  function muteLabel() { $('bMute').textContent = save.m ? '音 なし' : '音 あり'; $('bMute').setAttribute('aria-pressed', save.m ? 'true' : 'false'); }
  function tap(id, fn) { $(id).addEventListener('click', function () { Snd.init(); fn(); }); }
  tap('bBook', openBook); tap('bClose', closeBook); tap('bClean', clean); tap('bMute', mute);
  tap('bPhoto', shoot); tap('pClose', closePhoto); tap('pAgain', again2);
  // 達成の画面は とつぜん 出るので、部屋を さわっていた ゆびが ボタンに 当たっても、出た直後は きかないようにする
  $('photo').addEventListener('click', function (e) { if (endNow && time - photoAt < 0.8) { e.preventDefault(); e.stopPropagation(); } }, true);
  $('pSave').addEventListener('click', function () { $('pNote').textContent = '保存できないときは 画像を 長おし'; }); // アプリの中の ブラウザでは、ボタンで 保存できないことが ある
  $('tabs').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('[data-p]') : null;
    if (!b) return;
    page = b.getAttribute('data-p');
    Snd.init(); Snd.S.poke(1);
    openBook();
    if (e.detail === 0) { const n = $('tabs').querySelector('[data-p="' + page + '"]'); if (n) n.focus(); } // キーボードで めくったとき
  });
  $('grid').addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('[data-g]') : null;
    if (b && b.id === 'gAgain') { // うっかり おしても 消えないように 2回 おす
      Snd.init(); Snd.S.poke(1);
      if (b.getAttribute('data-g') === 'ok') restart(); else { b.setAttribute('data-g', 'ok'); b.textContent = 'もう一度 おすと やり直す'; }
    } else if (b) { Snd.init(); Snd.S.poke(3); choose(b.getAttribute('data-g')); }
  });
  $('photo').addEventListener('click', function (e) { if (e.target === $('photo') && !endNow) closePhoto(); }); // 達成の画面は うっかり 閉じない
  $('book').addEventListener('click', function (e) { if (e.target === $('book')) closeBook(); });

  /* ---------- ゆび ---------- */
  function pos(e) { return [(e.clientX - R.ox) / R.S, (e.clientY - R.oy) / R.S]; }
  function retarget() {
    if (stroke.fixed) return;
    const b = Shape.box(stroke.pts), tr = stroke.tr;
    // 点線の そばに かいたら、お手本の 家具に かける（うしろの物に 取られない）
    stroke.o = b.d > 330 ? ROOM : tr && Math.hypot(b.cx - tr.x, b.cy - tr.y) < DS ? tr.o : pickObj(b.cx, b.cy);
  }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (e.button > 0) return;
    const act = document.activeElement;
    if (act && act !== document.body && act.blur) act.blur(); // ボタンを おしたあとでも、スペースキーで お手本を かけるように
    Snd.init();
    const p = pos(e);
    look.x = p[0]; look.y = p[1];
    if (!touched) begin();
    const tr = demo ? { sp: demo.sp, o: demo.o, x: demo.x || demoX(demo.o), y: demo.y || demoY(demo.o) } : null;
    idle = 0; demo = null;
    if (stroke && !e.isPrimary) return;
    stroke = null; // 前の ゆびの 終わりを 取りこぼしていても、かき直せる
    if (slip && slip.t > 1.8) slip.t = Math.max(slip.t, Fx.SLIP - 0.35);
    if (visit && visit.out) { // 帰りぎわは かけられない。さわったことだけは 分かるように
      puffs.push({ x: p[0], y: p[1], vx: 0, vy: -20, r: 5, t: 0 }); Snd.S.poke(0);
      return;
    }
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* なくても動く */ }
    if (visit) {
      // 見回り中：線は どこから かいても 大家さんへ。つついたかどうかは、ゆびを はなしたときに 決める
      const on = Math.abs(p[0] - LAND.cx) < LAND.hw + 24 && Math.abs(p[1] - LAND.cy) < LAND.hh + 24;
      stroke = { id: e.pointerId, pts: [p], o: LAND, d: 0, n: 0, at: 0, tr: tr, fixed: true, early: visit.t <= 1.7, land: on, hit: on ? null : pickObj(p[0], p[1], 0) };
      return;
    }
    const held = slip ? null : pickObj(p[0], p[1], 5), busy = casts.some(function (q) { return q.o === held || q.o === ROOM; });
    stroke = { id: e.pointerId, pts: [p], o: null, d: 0, n: 0, at: 0, tr: tr, t0: time, paper: !!slip, hold: held &&!busy && total(held) > 0 ? held : null };
    retarget();
  });
  cv.addEventListener('pointermove', function (e) {
    const p = pos(e);
    look.x = p[0]; look.y = p[1];
    if (!stroke || stroke.id !== e.pointerId) return;
    const q = stroke.pts[stroke.pts.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < 2 || stroke.pts.length > 900) return;
    stroke.pts.push(p);
    stroke.d += d;
    if (stroke.hold && Shape.box(stroke.pts).d >= 12) stroke.hold = null;
    if (stroke.d > 34) { stroke.d = 0; Snd.S.draw(stroke.n++); }
    retarget();
    if (time - stroke.at > 0.09 && stroke.o) {
      stroke.at = time;
      const v = judge(stroke).v;
      if (v !== 'dot' && (v !== stroke.v || stroke.o !== stroke.vo)) { stroke.v = v; stroke.vo = stroke.o; live(spellById[v], stroke.o); }
    }
  });
  function up(e) {
    Snd.resume();
    if (!stroke || stroke.id !== e.pointerId) return;
    const s = stroke, p = s.pts[0];
    stroke = null;
    if (e.type === 'pointercancel' || !s.o) {
      if (s.v) say('線が とちゅうで 切れた', 'もう一度 かいてみよう'); // 「はなすと〜」の文を 残さない
      return;
    }
    const res = judge(s), tapped = res.v === 'dot';
    if (s.fixed) {
      if (!visit || visit.out) return;
      if (!tapped && visit.t < READY) { // あいさつ中に かいた線は とっておき、入ってきた 大家さんに かける
        visit.wait = { res: res, pts: s.pts };
        Snd.S.poke(4);
        say('「' + spellById[res.v].mark + '」を 用意した', '大家さんが 入ってきたら かかる', false, spellById[res.v]);
      }
      else if (!tapped) startCast(LAND, res, s.pts);
      else if (s.early) { puffs.push({ x: p[0], y: p[1], vx: 0, vy: -20, r: 5, t: 0 }); Snd.S.poke(0); }
      else if (s.land) pokeLand();
      else if (s.hit) rattle(s.hit);
      return;
    }
    if (!tapped) {
      const b = Shape.box(s.pts), tr = s.tr, off = !!tr && s.o === tr.o && res.v !== tr.sp.id && Math.hypot(b.cx - tr.x, b.cy - tr.y) < DS;
      startCast(s.o, res, s.pts, off ? tr.sp : null);
      again = off ? { sp: tr.sp, o: tr.o, why: '' } : null; // つぎも 同じ お手本を 出す
      return;
    }
    if (s.paper) return; // お知らせの紙を おして どけただけ。うしろの 家具は つつかない
    const o = pickObj(p[0], p[1], 12);
    if (o) poke(o); else pokeWall(p, s.tr);
  }
  /* 魔法のかかった家具を 長おしすると、それだけ もとに もどる */
  const HOLD0 = 0.45, HOLD = 1.25; // ゆっくり かきはじめる人が うっかり 消さない 長さ
  function holdCheck() {
    if (!stroke || !stroke.hold || time - stroke.t0 < HOLD) return;
    const o = stroke.hold;
    stroke = null;
    undo = undo || {}; undo[o.id] = Object.assign({}, o.lv); undoT = 8; // おそうじと 同じく「やっぱり」で もどせる
    $('bClean').textContent = 'やっぱり';
    for (const k in o.lv) o.lv[k] = 0;
    o.poke = 1; o.goal = 0; o.taps = 0;
    Snd.S.undo();
    say(o.name + 'だけ ふつうに もどした', '「やっぱり」を おすと 元どおり');
    speak(o, pick1(['すっきりした', 'もどっちゃった', '夢だったのかな', 'ふつうも わるくない']));
    guideT = 5; // 「やっぱり」の 案内を 読むひまを 残す
  }
  function judge(s) { return s.tr ? Shape.classify(s.pts, s.tr.sp.id, s.tr.sp.pts) : Shape.classify(s.pts, ''); }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') { closeBook(); closePhoto(); }
    else if (e.key === 'm') mute();
    else if (e.key === ' ' || e.key === 'Enter') {
      const a = document.activeElement;
      if (a && /^(BUTTON|A)$/.test(a.tagName)) return; // ボタンを えらんでいるときは、そのボタンを おす
      e.preventDefault();
      castGuide();
    }
  });
  /* スペースキー：いま 出ている お手本を、そのとおりに かく */
  function castGuide() {
    const g = demo || (visit ? null : wish);
    if (!g || panel() || stroke || (visit && (visit.t <= 2 || visit.out)) || (!visit && !g.o.on2)) return;
    const x = g.x || demoX(g.o), y = g.y || demoY(g.o);
    Snd.init();
    begin();
    demo = null; again = null; idle = 0;
    startCast(g.o, { v: g.sp.id, dir: 1 }, g.sp.pts.map(function (p) { return [x + p[0] * DS, y + p[1] * DS]; }));
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { Snd.resume(); return; }
    if (stroke && stroke.v) say('線が とちゅうで 切れた', 'もう一度 かいてみよう'); // かいている とちゅうで ほかの アプリに 移ったとき
    stroke = null;
    Snd.sleep();
  });
  window.addEventListener('resize', resize);

  /* ---------- 合奏 ---------- */
  Snd.onStep(function (step, t) {
    if (visit) {
      // 歌わされている大家さん
      if (LAND.lv.sing && !visit.out && step % 4 === 0) Snd.voice(['a', 'i', 'a', 'o', 'a', 'a', 'e', 'a'][step / 4], 262 * Math.pow(2, [0, 2, 3, 7, 5, 3, 2, 0][step / 4] / 12), t, 0.4, 0.14 + 0.04 * LAND.lv.sing);
      return;
    }
    // まどの外から 小さく 聞こえる 歌
    if (home && home.t > 0 && LAND.lv.sing && step % 4 === 0) Snd.voice('aoaeaoai'[step / 4], 262 * Math.pow(2, [0, 2, 3, 7, 5, 3, 2, 0][step / 4] / 12), t, 0.4, 0.06);
    const on = LIST.filter(function (o) { return o.on2 && total(o) > 0; });
    if (!on.length) return;
    const vol = 0.95 / Math.sqrt(on.length) * (casts.length ? 0.45 : 1);
    if (on.some(function (o) { return o.lv.sing && o.lv.rainbow; })) {
      if (step % 8 === 0) Snd.play('kick', 60, t, { vol: 0.8 });
      if (step % 8 === 4) Snd.play('tick', 60, t, { vol: 0.6 });
    }
    let choirs = 0;
    on.forEach(function (o) {
      const i = o.pat.indexOf(step), echo = o.lv.spin ? o.pat.indexOf(step - 1) : -1;
      if (i < 0 && echo < 0) return;
      const j = i >= 0 ? i : echo;
      const semi = o.note[j % o.note.length] + (o.lv.short ? 12 : 0) - (o.lv.tall ? 12 : 0) + (o.lv.flip % 2 ? 5 : 0);
      const f = 174.6 * Math.pow(2, semi / 12);
      const v = vol * (i >= 0 ? 1 : 0.45) * (o.lv.ghost ? 0.55 : 1);
      Snd.play(o.kind, f, t, { vol: v, square: !!o.lv.pixel, bend: !!o.lv.wobble });
      if (i >= 0) {
        if (o.lv.sing) Snd.voice(['a', 'o', 'a', 'u', 'e'][(step + j) % 5], f * (f < 160 ? 2 : 1), t, 0.26, Math.min(0.3, 0.13 + 0.05 * o.lv.sing) * vol);
        if (o.lv.sing && o.lv.copy && choirs++ < 2) [4, 7].forEach(function (d) { Snd.voice('a', f * 2 * Math.pow(2, d / 12), t, 0.3, 0.12 * vol); });
        beats.push({ t: t, o: o });
      }
    });
    beats.sort(function (a, b) { return a.t - b.t; });
    if (beats.length > 60) beats.splice(0, beats.length - 60);
  });

  /* ---------- はじまり ---------- */
  Snd.setMute(!!save.m);
  Life.set(save.p, save.w, true);
  resize();
  LIST.forEach(buildHair);
  buildHair(LAND);
  pips(); label(); muteLabel();
  if (save.r <= 0) $('goal0').textContent = save.z ? '家賃は 大家さん もち' : 'めざせ 大家さん交代'; // 0円を こえた人が 開きなおしたとき
  first = wish = makeGuide(null);
  guideSay(first);
  if (LOOK) { try { lookAt(LOOK); } catch (e) { console.warn('確認用の場面を 出せなかった', e); } }

  /* 見た目の確認用：index.html#look=場面の名前（一覧は PLAN.md） */
  function lookAt(name) {
    const lv = function (id, o) { for (const k in o) byId[id].lv[k] = o[k]; };
    const only = function (list, ids) { return list.slice(0, ids).map(function (q) { return q.id; }); };
    save.d = only(SPELLS, 9); save.k = only(COMBOS, 5); save.q = only(Quirk.LIST, 4); save.s = only(Life.SKITS, 4); save.g = only(LIST, 3);
    save.r = 14400; save.v = 2; save.h = 1; save.n = 3; save.e = 0; save.z = 0;
    touched = true; bubbles = []; hideTitle();
    LIST.forEach(function (o) { o.on2 = !o.late || o.late <= save.v; });
    if (name === 'goal') { save.h = 0; save.d = ['legs']; later(0.5, showGoal); }
    else if (name === 'visit') { lv('fridge', { dot: 1, legs: 1 }); lv('cat', { hat: 2 }); startVisit(); }
    else if (name === 'land') { startVisit(); later(3.4, function () { startCast(LAND, { v: 'legs', dir: 1 }, spellById.legs.pts.map(function (p) { return [280 + p[0] * 46, 520 + p[1] * 46]; })); }); }
    else if (name === 'early') { startVisit(); later(0.6, function () { if (visit) visit.wait = { res: { v: 'legs', dir: 1 }, pts: spellById.legs.pts.map(function (p) { return [200 + p[0] * 60, 420 + p[1] * 60]; }) }; }); } // あいさつ中に かいた線
    else if (name === 'land2') { // 大家さんに 2つ 続けて（札と 文字の 重なりを 見る）
      startVisit(); LAND.lv.short = 2;
      ['tall', 'tilt'].forEach(function (id, i) { later(3.4 + i * 0.3, function () { startCast(LAND, { v: id, dir: 1 }, spellById[id].pts.map(function (p) { return [280 + p[0] * 46, 520 + p[1] * 46]; })); }); });
    }
    else if (name === 'land3') { startVisit(); LAND.dir = -1; LAND.lv.wide = 2; LAND.lv.copy = 2; LAND.lv.tilt = 1; } // ふすまに かくれないか
    else if (name === 'copy') { ['fridge', 'tv', 'cat', 'clock'].forEach(function (id) { lv(id, { copy: 2 }); }); lv('table', { flip: 1 }); } // こぶんの はみ出しと、返した ちゃぶだいの 上
    else if (name === 'slip') { goHome({ keep: { hat: 1, arms: 1 }, seen: 0 }); slip = { t: 0, old: 17400, now: 14400, why: '魔法 3回で 値引き／ボロ 1回' }; }
    else if (name === 'slip2') { goHome({ keep: { flip: 1 }, seen: 0 }); slip = { t: 0, old: 3000, now: 0, why: '理由：大家さんの きげんが いい' }; } // さかさまの 顔が 見えるか（このあと まどの外へ）
    else if (name === 'home') { LAND.lv = { hat: 1, rainbow: 1 }; goHome({ keep: { hat: 1, rainbow: 1 }, seen: 0 }); }
    else if (name === 'book') openBook();
    else if (/^book[qktge]$/.test(name)) { page = name[4]; openBook(); }
    else if (name === 'tilt') { lv('table', { tilt: 2 }); lv('fridge', { pixel: 1, arms: 1 }); } // やかんの のりかたと、コマンドの 小窓
    else if (name === 'cast') { startCast(byId.table, { v: 'legs', dir: 1 }, spellById.legs.pts.map(function (p) { return [206 + p[0] * 46, 563 + p[1] * 46]; })); }
    else if (name === 'end') { save.r = 0; save.v = 4; LIST.forEach(function (o) { o.on2 = !o.late || o.late <= 4; }); rentGoal(3000); }
    else if (name === 'tag') { lv('fridge', { hat: 2 }); startCast(byId.fridge, { v: 'hat', dir: 1 }, spellById.hat.pts.map(function (p) { return [334 + p[0] * 46, 380 + p[1] * 46]; })); }
    else if (name === 'busy') { // 大きな札・吹き出し・詠唱が 同時（重なりを 見る）
      banners.push({ t: 0, top: 'ネコから お礼 2/14', text: 'ぬけ毛 ひとたば', col: '#3f7a66', lite: 1 }); speak(byId.tv, spellById.rainbow.wish);
      later(0.4, function () { startCast(byId.table, { v: 'tall', dir: 1 }, spellById.tall.pts.map(function (p) { return [206 + p[0] * 46, 563 + p[1] * 46]; })); });
    }
    else if (name === 'rush') { // 詠唱の とちゅうで 大家さんが 来る
      steps = need() + 1; pips();
      ['cat', 'table'].forEach(function (id, i) { later(0.4 + i * 1.2, function () { const o = byId[id]; startCast(o, { v: 'hat', dir: 1 }, spellById.hat.pts.map(function (p) { return [o.cx + p[0] * 46, o.cy + p[1] * 46]; })); }); });
    }
    else if (name === 'hold') { lv('fridge', { legs: 1, hat: 1 }); later(0.8, function () { stroke = { id: -1, pts: [[334, 400]], o: byId.fridge, d: 0, n: 0, at: 0, tr: null, t0: time, hold: byId.fridge }; }); }
    else if (name === 'rent') { lv('fridge', { ghost: 1, shake: 1, hat: 1 }); later(0.8, function () { speak(byId.fridge, 'しめてから 話して'); }); } // 「や〜ち〜ん〜」と ぼうしと 吹き出し
    else if (name === 'chain') chainEnd = { t: 0, text: '2連！ 家賃 −200円' };
    else if (name === 'combo') { lv('fridge', { sing: 1 }); startCast(byId.fridge, { v: 'rainbow', dir: 1 }, spellById.rainbow.pts.map(function (p) { return [334 + p[0] * 46, 380 + p[1] * 46]; })); }
    else if (name === 'quirk') startCast(byId.table, { v: 'flip', dir: 1 }, spellById.flip.pts.map(function (p) { return [206 + p[0] * 46, 563 + p[1] * 46]; }));
    else if (name === 'flyer') { lv('fridge', { legs: 2, dot: 1 }); lv('table', { flip: 1 }); lv('cat', { copy: 2 }); later(1.2, shoot); }
    else if (name === 'skit') { lv('fridge', { arms: 1 }); lv('table', { arms: 1 }); talkT = 0.5; save.s = []; }
    showBar(); label();
  }
  requestAnimationFrame(function (n) { last = n; frame(n); });
})();
