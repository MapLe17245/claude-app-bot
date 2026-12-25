(function () {
  'use strict';
  const $ = function (id) { return document.getElementById(id); };
  const D = window.DATA, F = window.Figure, Sc = window.Scene, Snd = window.Snd;
  const Duo = window.Duo || { on: false }; // ふたり対決。実機で確かめていないので、いまは読みこまない（index.html の files に 'duo' を足すと、シフト表のボタンも出る）
  const TAU = Math.PI * 2, INK = '#2b2440', FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI",Meiryo,sans-serif';
  const UP_HINT = '動かすのは、下の自分！';
  const HAND_R = 90, FOOT_R = 94, BODY_MAX = 44, SIP_RATE = 70, SHADE_AT = 5;
  const app = $('app'), cv = $('cv'), c = cv.getContext('2d');
  const hud = $('hud'), panel = $('panel'), title = $('title'), cof = $('coffee'), cupIn = $('cupIn');

  /* ---------- 小道具 ---------- */
  let rand = Math.random; // 臨時バイトのお題を作る間だけ、日付で決まる乱数に入れかわる
  const rnd = function (a, b) { return a + rand() * (b - a); };
  const pick = function (a) { return a[Math.floor(rand() * a.length)]; };
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const lerp = function (a, b, k) { return a + (b - a) * k; };
  const yen = function (n) { return '¥' + Math.round(n).toLocaleString('ja-JP'); };
  const LIMBS = ['lh', 'rh', 'lf', 'rf'];
  const POSES = D.HANDS.concat(D.FEET), FLOWER = 15; // 図鑑にのるポーズ。FLOWER 種で頭に花、全部で王冠
  const PACE = 1.3; // 「のんびり」勤務の時間の倍率
  function copy(p) { return { lh: p.lh.slice(), rh: p.rh.slice(), lf: p.lf.slice(), rf: p.rf.slice(), x: p.x || 0, tilt: p.tilt || 0 }; }
  function blend(out, a, b, k) {
    LIMBS.forEach(function (l) { out[l][0] = lerp(a[l][0], b[l][0], k); out[l][1] = lerp(a[l][1], b[l][1], k); });
    out.x = lerp(a.x, b.x, k); out.tilt = lerp(a.tilt, b.tilt, k);
  }
  function backOut(k) { const s = 1.4, q = k - 1; return 1 + (s + 1) * q * q * q + s * q * q; }

  /* ---------- 保存 ---------- */
  const KEY = 'mizutamari-baito-v1';
  const save = { total: 0, rank: [], best: [], mute: false, ot: 0, otN: 0, album: [], chal: [], know: [], dex: [], slow: false, day: { no: 0, best: 0, n: 0, streak: 0 } };
  const okPose = function (p) { return !!p && LIMBS.every(function (l) { return Array.isArray(p[l]) && isFinite(p[l][0]) && isFinite(p[l][1]); }); };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    if (Array.isArray(s.know)) save.know = s.know.filter(function (k) { return typeof k === 'string'; }).slice(0, 30);
    if (isFinite(s.total)) save.total = Math.max(0, +s.total);
    if (Array.isArray(s.rank)) save.rank = s.rank.map(function (r) { return 'SABC'.indexOf(r) >= 0 && r ? r : null; });
    if (Array.isArray(s.best)) save.best = s.best.map(function (n) { return +n || 0; });
    if (Array.isArray(s.chal)) save.chal = s.chal.slice(0, D.STAGES.length).map(Boolean);
    if (Array.isArray(s.dex)) save.dex = POSES.map(function (p) { return p.name; }).filter(function (k) { return s.dex.indexOf(k) >= 0; });
    save.slow = !!s.slow;
    if (s.day && typeof s.day === 'object') Object.keys(save.day).forEach(function (k) { save.day[k] = Math.max(0, Math.floor(+s.day[k]) || 0); });
    save.mute = !!s.mute; save.ot = Math.max(0, +s.ot || 0); save.otN = Math.max(0, +s.otN || 0);
    if (Array.isArray(s.album)) save.album = s.album.filter(function (w) { return w && okPose(w.h) && okPose(w.m) && D.STAGES[w.s] && typeof w.cap === 'string' && !/[<&]/.test(w.cap); }).slice(0, 6);
  } catch (e) { /* 保存が使えなくても遊べる */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* なにもしない */ } }
  function careerNo(t) { let n = 0; D.CAREER.forEach(function (r, i) { if (t >= r[0]) n = i; }); return n; }
  function career(t) { return D.CAREER[careerNo(t)][1]; }
  let mug = D.MUGS[0];
  function setMug() {
    mug = D.MUGS[Math.min(D.MUGS.length - 1, careerNo(save.total))];
    $('mugBody').setAttribute('fill', mug[1]); $('mugBand').setAttribute('fill', mug[2]);
  }

  /* ---------- 臨時バイト（1日1現場。お題は日付だけで決まるので、だれが遊んでも同じ） ---------- */
  let daily = false; // いまの勤務が臨時バイトか
  function dayPlan() {
    const d = new Date(), no = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    return { no: no, text: (d.getMonth() + 1) + '/' + d.getDate(), stage: no * 3 % D.STAGES.length, gim: D.DAY[no % D.DAY.length] }; // 前の日とは、場所もしかけも必ず変わる
  }
  // 場所とお客さまは借りるが、むずかしさはそろえる。しかけは、その日の1種類だけ
  function dayStage(p) {
    const b = D.STAGES[p.stage], o = Object.assign({}, b, { n: 10, t0: b.feet ? 4.9 : 4, t1: b.feet ? 3.6 : 2.8, away: 3, awayT: [2.4, 3.6], warn: 0.7, guide: 1, body: false, stares: [5],
      crit: 0, face: 0, propRate: 0, feint: 0, fake: 0.25, steam: false, twice: 0, duel: false, goal: 900, note: p.gim.note, faceFrom: 2, propFrom: 2 });
    o[p.gim.key] = 0.8; return o; // 「○○の日」と分かるよう、10回のうち平均3回ほど出す（つづけては出ないので、多くても4回）
  }
  function seeded(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function openDay(quick) { const p = dayPlan(); openStage(p.stage, false, quick, p); }
  const DAY_AT = 2; // 臨時バイトは、持ち場3を終えてから出す（はじめのうちは、持ち場を進めることだけに集中してもらう）
  function dayOpen() { return !!save.rank[DAY_AT] &&save.day.no !== dayPlan().no; } // きょうの分に、まだ入っていない

  // 店長チャレンジ：持ち場ごとに1つ。全部そろうと名札が金色になる
  function chalCount() { return D.CHAL.filter(function (q, i) { return save.chal[i]; }).length; }
  // 目標は1つずつ見せる：Sをとるまでは「Sの条件」だけ、とったあとは店長チャレンジだけ（Sがとれない「のんびり」では、はじめからチャレンジ）
  function sLeft(i) { return !run.slow && save.rank[i] !== 'S'; }
  function chalLeft(i) { return !save.chal[i] && !sLeft(i); }
  function badge() { return chalCount() >= D.CHAL.length ? '#ffd23f' : true; }
  // 図鑑のごほうび。水の中の自分だけがつける（上の人は気づかない）
  function hat() { return save.dex.length >= POSES.length ? 'crown' : save.dex.length >= FLOWER ? 'flower' : ''; }
  // 「ぴったり」をとったポーズを図鑑にのせる。勤務中は知らせず、結果の紙でまとめて見せる
  function addDex(p) {
    if (!p || POSES.indexOf(p) < 0 || save.dex.indexOf(p.name) >= 0) return;
    save.dex.push(p.name); run.dex++; store();
  }
  // 図鑑は、持ち場2を終えてから見せる（それまでも、とったポーズは残している）。先に花がさいたときは、そこから見せる
  function dexOpen() { return save.dex.length > 0 && (!!save.rank[1] || save.dex.length >= FLOWER); }
  function dexRow() { return run.dex && dexOpen() ?'<div><span>図鑑に追加</span><span>+' + run.dex + '種</span></div>' : ''; }
  function dexNews() {
    const n = save.dex.length, was = n - run.dex, hit = function (k) { return was < k && n >= k; };
    return hit(POSES.length) ? '<b>ポーズ図鑑、全部そろった！ 王冠をさずけよう！</b>' : hit(FLOWER) ? '<b>ポーズ図鑑' + FLOWER + '種！ 水の中の頭に、花がさいた！</b>' : '';
  }
  function chalHtml(i) {
    const q = D.CHAL[i], done = !!save.chal[i], now = done && !!run && run.chal; // now：この回で達成した
    const got = !done && q.got && run && phase === 'result' ? '（今回' + q.got(run) + '）' : ''; // 結果の紙では、あとどれくらいだったかをそえる
    return '<p class="chal' + (done ? ' done' : '') + '"><b>' + (done ? '★' : '☆') + '</b>店長チャレンジ：' + q.text + (now ? '（今回達成！）' : got) + '</p>'; // 前に達成したものは、紙に出さない（シフト表の★で分かる）
  }
  function checkChal() {
    if (run.ot || run.day || run.tutor || save.chal[stageNo] || !D.CHAL[stageNo].ok(run)) return;
    save.chal[stageNo] = true; run.chal = true; store(); run.pay += 500;
    float('店長チャレンジ達成！ +¥500', W / 2, WY + 66, '#ffd23f'); Snd.se('wake');
  }
  function buzz(p) { try { if (!save.mute && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* ふるえなくても遊べる */ } }

  /* ---------- 状態 ---------- */
  const fails = []; // 持ち場ごとの、続けてクビになった回数
  function helped(i) { return (fails[i] || 0) >= 2; }
  let W = 390, H = 700, DPR = 1, WY = 300, SC = 1, BH = 400, bg = null, bgW = null;
  let mode = 'title', phase = '', timer = 0, clock = 0, stageNo = 0, st = D.STAGES[0], run = null, ev = null;
  let sipping = false, cupHeld = false, sipK = 0, shake = 0, shownPay = 0;
  const human = { from: copy(D.REST), to: copy(D.REST), cur: copy(D.REST), k: 1, eyes: 'front', mood: 'normal', moodT: 0, face: 'normal' };
  const me = { t: copy(D.REST), cur: copy(D.REST), mood: 'normal', moodT: 0, face: 'normal' };
  const demo = { t: 0, n: 0, done: false, seen: true, pose: D.HANDS[0] }; // seen：タイトルの実演で、しずくが落ちてチラ見したあと
  let steam = [];
  let ripples = [], parts = [], pops = [], says = { top: null, bot: null }, marks = null;
  const grabs = new Map();
  let floats = [], crit = null, sipStart = 0, sipEnd = -9, coachT = 0, goalA = 0;
  const walk = { on: false, x: 0, from: 0, to: 0, t: 0, d: 1, who: 'both', step: 0 };
  function walkTo(a, b, d, who) { walk.on = true; walk.x = walk.from = a; walk.to = b; walk.t = 0; walk.d = d; walk.who = who || 'both'; walk.step = 0; }
  function walkSet(x) { walk.on = false; walk.x = x; walk.who = 'both'; }
  function farX() { return W / 2 / SC + 130; }
  function coach(text, t, hot) {
    const el = $('coach'); coachT = text ? t : 0; el.hidden = !text; el.className = hot ? 'hot' : '';
    if (text && el.textContent !== text) el.textContent = text;
  }
  // ひと休み（一時停止）。画面を切りかえたときも自動で止まる
  let paused = false, resumeT = 0;
  // クビ・クリアの演出中か。少し見たあとなら、タップで結果の紙へ進める
  function skipEnd() {
    if (mode !== 'play' || (phase !== 'over' && phase !== 'done')) return false;
    if (timer < (phase === 'over' ? 1.6 : 1.1)) timer = 0;
    return true;
  }
  function pause() {
    if (mode !== 'play' || paused || !panel.hidden) return;
    if (phase === 'over' || phase === 'done') return; // 勤務はもう終わっている。ここで止めてシフト表へ行くと、クリアの記録と給料が消えてしまう
    setSip(false); grabs.clear(); paused = true; resumeT = 0; Snd.bgm(null);
    openPanel('<div class="card"><span class="who">' + (run.ot ? '終わらない残業' : run.day ? '臨時バイト ' + run.day.text : st.place) + '</span><h2>ひと休み中</h2><p class="small">いまの稼ぎ ' + yen(run.pay + run.sip) +
      '。水面は止まっています。<br>「つづける」以外は、この回の稼ぎが消えます。</p><div class="row three"><button class="stamp" type="button" data-act="resume">つづける</button><button class="plain" type="button" data-act="' + (run.ot ? 'ot' : run.day ? 'day' : 'retry') +
      '">最初から</button>' + (run.tutor ? '<button class="plain" type="button" data-act="title">やめる</button>' : '<button class="plain" type="button" data-act="shift">シフト表</button>') + '</div></div>'); // はじめての勤務では、まだ見たことのないシフト表へは行かせず、タイトルへもどす
  }
  function resume() {
    if (!paused) return;
    paused = false; resumeT = 0.8; closePanel(); if (phase !== 'over' && phase !== 'done') Snd.bgm(stageNo);
  }
  // 小さな知らせ。ほかの知らせと同じ高さになるときは、1行ずつ下へずらす
  function float(text, x, y, col) {
    if (floats.length >= 6) return;
    for (let i = 0; i < 4 && floats.some(function (f) { return Math.abs(f.y - f.age * 26 - y) < 20; }); i++) y += 22;
    floats.push({ text: text, x: x, y: y, col: col, age: 0 });
  }

  // 動きが重い端末では、画面の細かさと水面のゆらぎをへらして、手の動きのなめらかさを優先する
  let lite = false, frameMs = 16;
  function watchSpeed(ms) {
    if (lite || ms <= 0 || ms > 250) return; // 画面の切りかえなどの長い空白は数えない
    frameMs = lerp(frameMs, ms, 0.03);
    if (frameMs > 42) { lite = true; layout(); }
  }

  function layout() {
    W =Math.max(200, app.clientWidth); H = Math.max(300, app.clientHeight);
    DPR = Math.min(lite ? 1.25 : 2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    let top = 88, bot = 106; // 上は、案内の帯が手にかぶらない高さ
    if (mode === 'title') { const lg = title.querySelector('.logo'); top = lg.offsetTop + lg.offsetHeight - 6; bot = $('titleCard').offsetHeight + 22; }
    const half = Math.max(70, (H - top - bot) / 2);
    WY = Math.round(top + half);
    SC = Math.max(0.28, Math.min(half / 246, W / 2 / 166));
    BH = Math.max(WY, H - WY);
    document.body.style.setProperty('--wy', WY + 'px'); // PCの広い画面で、左右の余白にも水面をつなげる
    bg = Sc.make(stageNo, W, BH, DPR);
    bgW = Sc.make(stageNo, W, BH, DPR, D.STAGES[stageNo].tint); // 水の中に映る側
    // 人物のうしろをほんのり明るくして、にぎやかな背景から浮き上がらせる
    const dark = stageNo === 2 || stageNo === 4 || stageNo === 6;
    [bg, bgW].forEach(function (pic) {
      const x = pic.getContext('2d'), gy = BH - 125 * SC, g = x.createRadialGradient(W / 2, gy, 20, W / 2, gy, 190 * SC);
      g.addColorStop(0, 'rgba(255,255,255,' + (dark ? 0.32 : 0.42) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, BH);
    });
    sideDue = 2;
  }
  let sideDue = 0; // PCの余白の絵は、ゲームの絵が1枚出たあとの次のコマで描く（最初の表示を待たせないため）
  // PCの広い画面では、左右の余白にも同じ持ち場の景色を暗めに広げる（1回描くだけで、動かさない）
  function drawSides() {
    const el = $('side'), iw = window.innerWidth, q = 0.75;
    el.hidden = iw - W <= 40;
    if (el.hidden) return;
    el.width = Math.round(iw * q); el.height = Math.round(H * q);
    const x = el.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0);
    x.drawImage(Sc.make(stageNo, iw, BH, q), 0, WY - BH, iw, BH);
    x.save(); x.translate(0, WY); x.scale(1, -1); x.drawImage(Sc.make(stageNo, iw, BH, q, D.STAGES[stageNo].tint), 0, -BH, iw, BH); x.restore();
    x.fillStyle = 'rgba(14,30,44,.5)'; x.fillRect(0, 0, iw, H);
    x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, WY - 1.5, iw, 3);
  }

  // ぴったりのとき、上下そろって水面からぴょんとはねる
  let hop = 0, hopH = 15;
  function jump(h) { hop = 1; hopH = h; }
  function hopY() { return hop > 0 && !calm ? Math.sin(Math.PI * (1 - hop)) * hopH * SC : 0; }

  // チラ見の瞬間、水面を中心に画面が少し寄る。ラスト1回とクビのときは大きく寄る
  let focus = 0;
  function updateFocus(dt) {
    let to = 0;
    if (mode === 'play' && !calm) {
      if (phase === 'look') to = ev && ev.fin ? 0.09 : marks && run.combo > 0 ? 0.028 + 0.007 * Math.min(5, run.combo) : 0.022; // 「ぴったり」は、連続するほど大きく寄る
      else if (phase === 'over' && timer > 2) to = 0.07;
    }
    focus = lerp(focus, to, 1 - Math.exp(-dt * 13));
  }

  // 下半分の背景。細い帯に分けて少しずつ横にずらし、水面のゆらぎに見せる
  let calm = false; try { calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { /* そのまま動かす */ }
  function drawWater() {
    c.save(); c.translate(0, WY); c.scale(1, -1);
    c.drawImage(bgW, -8, -BH, W + 16, BH);
    if (!calm && !lite) {
      const q = bgW.height / BH, end = Math.min(BH, H - WY), s = 5;
      for (let d = 0; d + s <= end; d += s) {
        const off = Math.sin(d * 0.075 - clock * 2) * Math.min(4.5, 0.8 + d * 0.02), sy = BH - d - s;
        c.drawImage(bgW, 0, sy * q, bgW.width, s * q, -8 + off, sy - BH, W + 16, s);
      }
    }
    c.restore();
  }

  function setStage(i) { stageNo = i; st = D.STAGES[i]; Sc.setAmb(st.amb); layout(); }
  function setHuman(p, x) {
    human.from = copy(human.cur); human.to = copy(p); human.to.x = x || 0; human.k = 0;
  }
  function moodH(m, t) { human.mood = m; human.moodT = t; }
  function moodM(m, t) { me.mood = m; me.moodT = t; }
  // はじめての勤務の最初の3回は、案内だけを読めるようにセリフをひかえる
  function lesson() { return !!run && run.tutor && !!ev && ev.no < 3; }
  function quiet(where) { return !!run && run.tutor && (phase === 'ready' || (where === 'top' && lesson() && (phase === 'pose' || phase === 'look'))); }
  // chat は、なくても困らないひとこと。画面がこみあっているときは出さない
  function say(where, text, t, chat) { if (!quiet(where)) says[where] = { text: text, t: t || 1.6, age: 0, chat: where === 'bot' || !!chat }; }
  // 「Sまでサボり」・連続ボーナス・小さい知らせのうち、2つ以上が出ているか
  function goalOn() { return !run.ot && !run.slow && (!!run.day || (!!save.rank[stageNo] && sLeft(stageNo))) && goalA > 0; } // 「Sまでサボり」を出すか（もうSをとった持ち場では出さない）
  function crowded() {
    return playing() && (goalOn() ? 1 : 0) + (run.combo > 1 ? 1 : 0) + (floats.length ? 1 : 0) >= 2;
  }
  // その持ち場のお客さまらしいひとことを多めに、ときどき共通のひとこと
  function talk(k) { return pick(Math.random() < 0.65 ? st.talk[k] : D.SAY[k]); }
  // 足も合わせる持ち場の判定では、文字を水面の上へずらす（自分の足と、答え合わせの輪がかくれるため）
  // 判定のときは、下の小さい文字（％など）のうしろに濃い帯を敷く（靴や街の窓と重なっても読めるように）
  // side：まんなかには出さず、はじめから右下の札に出す（ズレた時は、上下のポーズを見くらべるのが先） mark：お客さまの頭の横に出すしるし
  function pop(text, sub, col, side, mark) {
    const look = mode === 'play' && phase === 'look', pose = mode === 'play' && phase === 'pose'; // pose：「ラスト1回！」「二度見！」など、手足を動かしている最中の文字も、自分の足をかくさない高さに出す
    pops = [{ text: text, sub: sub || '', col: col, age: 0, life: look ? Math.max(1.15, timer) : pose && ev && ev.quick ? 0.85 : 1.15, up: (look || pose) && st.feet ? 46 : 0, band: look, side: !!side, mark: mark || '' }]; // life：答え合わせを長く見せるときは、文字も終わりまで残す // 46：お手本の靴（高さ14）にもかぶらない高さ
  }
  function ripple(x, p) { if (ripples.length < 14) ripples.push({ x: x, p: p || 1, age: 0 }); }
  function burst(x, y, n, cols) {
    for (let i = 0; i < n && parts.length < 90; i++) {
      const a = rnd(0, TAU), v = rnd(60, 210);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(2, 5), age: 0, life: rnd(0.4, 0.9), col: pick(cols) });
    }
  }
  function limbsOf() { return st.feet ? LIMBS : ['lh', 'rh']; }

  /* ---------- 進行 ---------- */
  function addFace(e) { e.face = pick(['happy', 'shock', 'puff']); e.t += 1; }
  function near(a, b) { return limbsOf().every(function (l) { return Math.hypot(a[l][0] - b[l][0], a[l][1] - b[l][1]) <= 28; }); }
  // around は前後のポーズ。それとほぼ同じ形にはしない
  function addProp(e, around) {
    const high = function (l) { return e.pose[l][1] > 205; }; let g = 0; // 高い手に持たせると、小道具が画面の上にかくれる
    const ng = function () { return e.pose.name === 'はらへった' || (high('lh') && high('rh')) || (g > 0 && g < 40 && around.some(function (q) { return near(e.pose, q); })); };
    while (ng()) { e.pose = pick(D.HANDS); g++; }
    let l = rand() < 0.5 ? 'lh' : 'rh'; if (high(l)) l = l === 'lh' ? 'rh' : 'lh';
    e.prop = { l: l, kind: st.prop }; e.t += 1.3;
  }
  // 体を x だけずらしたとき、手が右のしずくの列や左の画面はしに重ならないか
  function inside(hand, x) { return hand[0] + x <= 120 && hand[0] + x >= -138; }
  // 二度見：直前のポーズから片手だけ変えて、すぐもう一度見る
  function twice(e, fast) {
    const base = e.alt || e.pose, p = copy(base), l = Math.random() < 0.5 ? 'lh' : 'rh'; let q, g = 0;
    const hs = D.HANDS.filter(function (h) { return h.name !== 'はらへった'; }); // 腰の丸と重なる形はさける
    do { q = pick(hs)[l]; } while ((Math.hypot(q[0] - base[l][0], q[1] - base[l][1]) < 60 || !inside(q, e.x)) && ++g < 60);
    p[l] = q.slice(); p.name = '二度見！';
    return { type: 'pose', pose: p, x: e.x, no: 50, t: 2.5 * Math.max(0.75, fast), quick: true };
  }
  // 残業のときは1か所ぶん（4ポーズ＋よそ見＋移動）だけ作り、移動のたびにつぎ足す
  function buildEvents(ot, tutor, places) {
    // 手・足・体を全部合わせる持ち場（5と7）は、終えるまで時間を少し長くする
    // 臨時バイトは、だれが遊んでも同じお題にするため、これまでの成績を見ない
    const rank = daily ? 'A' : save.rank[stageNo], aid = !daily && helped(stageNo);
    const all5 = st.feet && st.body && !rank;
    const slow = !ot && !daily && save.slow ? PACE : 1; // 「のんびり」は、お題の時間だけをのばす（残業と臨時バイトは対象外）
    const out = [], n = ot ? 4 : st.n, fast = (ot ? Math.max(0.56, 0.96 - places * 0.045) : aid ?(all5 ? 1.18 : 1.12) : all5 ? 1.08 : 1) * slow;
    // まだ終えていない持ち場では、しかけをしぼった内容（first）にさしかえる
    const s = Object.assign({ faceFrom: 4, propFrom: 5 }, st, !ot && !rank ? st.first : null);
    const faceFrom = ot ? 1 : s.faceFrom, propFrom = ot ? 1 : s.propFrom;
    let last = null, lastX = 0, prev = D.REST, prevX = 0, tired = false; // tired：直前のお題にしかけがあった
    // 2回目からの、じゃま者・顔マネ・小道具の数の上限。ランクB・Cはお題の2割、A・Sは4割まで（かならず1回出すぶんは別）
    const rk = ot ? '' : rank || '', easy = !ot && aid, cap = !rk ? 99 : Math.floor(n * (easy || 'BC'.indexOf(rk) >= 0 ? 0.2 : 0.4)); // easy：2回続けてクビのあと
    let used = 0;
    // 前半で使い切らないよう、進みぐあいに合わせて少しずつ使えるようにする
    const spent = function (i) { return used >= Math.ceil(cap * (i + 1) / n); };
    const gim = function (q) { return !!q && q.type === 'pose' && !!(q.stare || q.alt || q.crit || q.face || q.prop || q.quick); };
    // しかけのないお題を1つ選ぶ。できれば、前後にもしかけがない所にする
    function spare(from) {
      const list = out.filter(function (q) { return q.type === 'pose' && q.no >= from && !gim(q); });
      const roomy = list.filter(function (q) { const k = out.indexOf(q); return !gim(out[k - 1]) && !gim(out[k + 1]); });
      return pick(roomy.length ? roomy : list);
    }
    // 直前とほぼ同じ形だと、何もしなくても正解になってしまう
    function still(p, also) { return near(p, prev) || (!!also && near(p, also)); }
    // 動かす場所が3つ以上あるポーズは、そのぶん時間をのばす
    function extra(a, b, slide) {
      let m = slide ? 1 : 0;
      limbsOf().forEach(function (l) { if (Math.hypot(a[l][0] - b[l][0], a[l][1] - b[l][1]) > 21) m++; });
      return Math.max(0, m - 2) * 0.35 * fast;
    }
    const hands = st.body ? D.HANDS.filter(function (p) { return p.name !== 'はらへった'; }) : D.HANDS;
    function choose(also) {
      let p, g = 0;
      do { p = pick(st.feet && rand() < 0.65 ? D.FEET : hands); } while ((p === last || still(p, also)) && ++g < 40);
      last = p; return p;
    }
    // 立ち位置。横に広いポーズでは、手が右のしずくや画面の左はしに重ならない所だけから選ぶ
    function chooseX(e) {
      if (!st.body) return 0;
      const ps = e.alt ? [e.pose, e.alt] : [e.pose];
      const ok = [-44, -24, 0, 24, 44].filter(function (x) { return ps.every(function (p) { return inside(p.lh, x) && inside(p.rh, x) && p.rf[0] + x <= 110; }); }); // 横へけり上げた足も、しずくの列にかぶせない
      const go = ok.filter(function (x) { return x !== lastX; });
      lastX = go.length ? pick(go) : 0; return lastX;
    }
    for (let i = 0; i < n; i++) {
      const e = { type: 'pose', pose: tutor && i < 3 ? D.HANDS[i] : choose(), x: 0, no: ot ? 99 : i };
      e.t = lerp(st.t0, st.t1, ot ? 0.6 : i / (n - 1)) * fast;
      if (tutor && i < 3) { e.t = [5.2, 5.6, 4.8][i] * slow; last = e.pose; }
      else if (tutor && i === 3) e.t += 1; // お手本の輪がなくなる最初の1回は、ゆっくり
      else if (i === 0 && (!rank || daily)) { e.t += 1.2; e.lead = true; } // はじめての持ち場は（残業で先に来たときも）、最初だけゆっくりで輪つき
      e.stare = ot ? i === n - 1 : s.stares.indexOf(i) >= 0;
      if (!e.stare && i > (ot ? 0 : 1) && !tired) { // しかけは2回つづけて出さない（残業は別）
        // 臨時バイトの「フェイントの日」に1回も出ないことがないよう、8つ目までに出ていなければ、そこで出す
        if (rand() < s.feint || (daily && s.feint > 0 && i === 7 && !out.some(function (q) { return q.alt; }))) { e.alt = choose(e.pose); e.t += 1.2; }
        else if (spent(i)) { /* 数をおさえる持ち場では、ここまで（フェイントは持ち場の売りなので数えない） */ }
        else if (rand() < s.crit) { e.crit = s.critter; e.t += 0.5; }
        else if (i >= faceFrom && rand() < s.face) addFace(e);
        else if (i >= propFrom && rand() < s.propRate) { addProp(e, [prev]); last = e.pose; }
        if (e.crit || e.face || e.prop) used++;
      }
      e.x = chooseX(e);
      e.t += extra(prev, e.pose, st.body && e.x !== prevX);
      if (e.alt) { const more = extra(e.pose, e.alt, false); e.swapAt = 2.5 * slow + more; e.t += more; }
      prev = e.alt || e.pose; prevX = e.x;
      out.push(e);
      // 二度見は、ほかのしかけのすぐあとには重ねない（残業は別）。2回続けてクビのあとは半分にへらす
      if (st.twice && !e.prop && !e.stare && (ot || !gim(e)) && i > 0 && Math.random() < st.twice * (easy ? 0.5 : 1)) { const tw = twice(e, fast); out.push(tw); prev = tw.pose; }
      tired = !ot && gim(out[out.length - 1]);
      if (ot ? i === 1 : (i + 1) % st.away === 0 && i < n - 1) {
        const seg = [{ d: rnd(st.awayT[0], st.awayT[1]), real: true }];
        if (rand() < s.fake) seg.unshift({ d: rnd(1, 1.9), real: false });
        out.push({ type: 'away', seg: seg }); prev = D.REST; // よそ見の間に、上下ともふつうの立ち姿へもどる（relax）。次のお題は、そこから選ぶ
      }
    }
    // じゃま者が出る持ち場では、かならず1回は会えるようにする
    if (!ot && s.crit > 0 && !out.some(function (e) { return e.crit; })) {
      const e = spare(2);
      if (e) { e.crit = st.critter; e.t += 0.5; }
    }
    if (!ot && s.face > 0 && !out.some(function (e) { return e.face; })) {
      const e = spare(faceFrom);
      if (e) addFace(e);
    }
    if (!ot && s.propRate > 0 && !out.some(function (e) { return e.prop; })) {
      const e = spare(propFrom);
      if (e) {
        const at = out.indexOf(e), side = out.slice(Math.max(0, at - 2), at).concat(out.slice(at + 1, at + 3)).filter(function (q) { return q.type === 'pose'; });
        // すぐあとが二度見なら、そちらも同じポーズから作り直さないと「片手だけ」にならない
        const old = e.pose, tw = out[at + 1] && out[at + 1].quick ? out[at + 1] : null;
        addProp(e, side.map(function (q) { return q.alt || q.pose; }).concat(D.REST)); // REST：よそ見のすぐあとだと、立ち姿から始まるため
        if (!inside(e.pose.lh, e.x) || !inside(e.pose.rh, e.x)) { e.x = 0; if (tw) tw.x = 0; }
        if (tw && e.pose !== old) out[at + 1] = twice(e, fast);
      }
    }
    if (st.duel) out.push({ type: 'duel' });
    if (ot) out.push({ type: 'travel' });
    return out;
  }

  // 終えた持ち場の説明の紙にそえる行。まだ残っている目標と、まだ見たことのないしかけだけを書く（終わったことは書かない）
  function againHtml(i) {
    const rows = [];
    if (sLeft(i)) rows.push('Sの条件：一致率86%＋サボり代' + yen(st.goal));
    if (save.know.indexOf('face') < 0 || save.know.indexOf('prop') < 0) rows.push('2回目からは、顔マネと小道具も出るぞ');
    return (rows.length ? '<p class="small">' + rows.join('<br>') + '</p>' : '') + (chalLeft(i) ? chalHtml(i) : '');
  }
  // day：臨時バイトのときだけ、その日の内容（dayPlan）をわたす
  function openStage(i, ot, quick, day) {
    mode = 'play'; phase = 'intro';
    title.hidden = true; hud.hidden = false; cof.hidden = false;
    setStage(i); setMug(); daily = !!day; if (day) st = dayStage(day);
    const tutor = !ot && !day && i === 0 && !save.rank[0]; let events;
    try { if (day) rand = seeded(Math.imul(day.no, 40503)); events = buildEvents(ot, tutor, 0); } finally { rand = Math.random; }
    run = { events: events, day: day || null, i: -1, pay: 0, sip: 0, sus: 0, combo: 0, maxCombo: 0, perfect: 0, caught: 0, acc: 0, seen: 0, coffee: 0, wake: 0, worst: null, sips: 0,
      ot: !!ot, tutor: tutor, help: !ot && !day && helped(i), cup: 0, places: 0, giri: 0, near: 9, shoo: 0, cross: 0, turned: 0, gift: 0, record: false, lost: 0, tips: {}, film: [], bad: {}, slow: !ot && !day && save.slow, dex: 0 };
    // 助け舟の輪：お手本の輪がなくなったあとも、残り時間がこの割合を切ると出る。足がふえて急にむずかしくなる持ち場2も、終えるまでは出す
    run.late = tutor ? 0.5 : !ot && !day && i === 1 && !save.rank[1] ? 0.45 : 0;
    run.total = run.events.filter(function (e) { return e.type === 'pose'; }).length;
    steam = []; me.face = human.face = 'normal'; me.prop = null;
    ev = null; shownPay = 0; marks = null; links = []; ripples = []; parts = []; pops = []; floats = []; crit = null; says = { top: null, bot: null };
    setSip(false); sipEnd = -9; goalA = 0; grabs.clear(); shake = 0; hop = 0; coach(''); paused = false; resumeT = 0; walkSet(-70);
    human.cur = copy(D.REST); setHuman(D.REST, 0); human.eyes = 'front'; human.mood = 'normal';
    me.t = copy(D.REST); me.cur = copy(D.REST); me.mood = 'normal';
    Snd.bgm(i); Snd.tense(false); flashSus(0); refreshHud();
    // はじめての人とやり直しは、説明の紙をとばしてすぐ始める
    if (tutor || quick) { begin(); return; }
    openPanel('<div class="card"><div class="meet">' + faceHtml(i, false) + '<div><span class="who">' + (ot ? '残業' : day ? '臨時バイト ' + day.text : '持ち場 ' + (i + 1)) + '</span><h2>' + (ot ? '終わらない残業' : st.place) + '</h2></div></div>' +
      (ot ? '<p class="small">7つの持ち場をぐるぐる回る。移動するたびに速くなる。</p><p class="note">バレるまで帰れない。移動すると疑いが少し下がる！</p>'
        : '<p class="small">本日のお客さま：<b>' + st.who + '</b><br>チラ見 ' + run.total + '回をしのげば勤務終了。</p><p class="note">' + st.note + '</p>' + (run.slow ? '<p class="small">のんびり勤務中（時間1.3倍・ランクはAまで）</p>' : '') +
          (day ? '<p class="small">お題はみんな同じ。明日は別の現場へ。<br>Sの条件：一致率86%＋サボり代' + yen(st.goal) + (save.day.no === day.no && save.day.best ? '<br>本日の最高：' + yen(save.day.best) : '') + '</p>'
            : save.rank[i] ? againHtml(i) : '')) +
      '<div class="row"><button class="stamp" type="button" data-act="begin">配置につく</button><button class="plain" type="button" data-act="shift">シフト表</button></div></div>');
  }
  function begin() {
    closePanel(); phase = 'ready'; timer = run.help ? 2.1 : run.tutor ? 1.7 : 1; walkTo(-70, 0, 0.4); // 最初から画面の中にいて、2歩で位置につく
    if (run.tutor) coach('あなたは水に映る係。上の人をマネしよう', 1.7);
    if (run.help) coach('店長の手助け：今回は輪が出つづけるぞ', 2.4);
    say('top', run.ot ? 'なんだか長い一日だ' : st.hello, 1.3); say('bot', '入りまーす', 1.3); Snd.se('drop');
  }
  // しずくが赤くなる残り時間。はじめての勤務では早めに知らせる
  function hotT() { return run && run.tutor ? 1.3 : 0.95; }
  let PC = false; try { PC = window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) { /* スマホと同じ案内にする */ }
  // 最初の3回の案内。時間ではなく、今の手とコーヒーの状態で文を決める
  function teach() {
    if (!lesson()) return;
    const hot = timer < hotT() && !(ev.wait > 0), one = ev.m.lh !== ev.m.rh ? D.PART[ev.m.lh ? 'rh' : 'lh'] : ''; // one：片手だけ合っているとき、残った手の名前
    if (sipping && hot) coach('赤くなった！ 今すぐ指をはなせ！', 0.3, true);
    else if (!hot && clock < run.upT) coach(UP_HINT, 0.3); // 上の人をさわったすぐあと
    else if (crossed()) coach('左右がぎゃく！ まず' + D.PART[guideHand()] + 'を輪へ', 0.3, true);
    else if (tangled()) coach((hot ? '急いで！' : swapped() ? '手が交差中！' : '片手ずつ！') + ' まず' + D.PART[guideHand()] + 'を輪へ', 0.3, hot);
    else if (!ev.all && hot) coach(one ? '急いで！ ' + one + 'を輪へ！' : 'しずくが落ちる！ 急いで輪へ！', 0.3, true);
    else if (nearLimb()) coach('あと少し！ ' + D.PART[nearLimb()] + 'を輪の中へ', 0.3);
    else if (!ev.all) coach(sipping ? 'まだズレてる！ 先に' + (one || '手') + 'を輪へ' : one ? 'あと' + one + 'だけ！ 同じ色の輪へ' : '下の手をドラッグして、同じ色の輪へ', 0.3);
    else if (sipping) coach('しずくが赤くなったら、指をはなす', 0.3);
    else coach(hot ? 'OK！ そのままチラ見を待とう' : PC ? 'そろった！ スペースキーを長押し！' : 'そろった！ コーヒーを長押し！', 0.3);
  }
  function tip(key, text, t, hot) {
    // 終えた持ち場や残業でも、はじめて会うしかけなら1回だけ案内する
    const known = save.know.indexOf(key) >= 0;
    if (run.tips[key] || (known && (run.ot || run.day || save.rank[stageNo]))) return;
    run.tips[key] = true; if (!known) save.know.push(key);
    coach(text, t, hot);
  }

  function next() {
    run.i++; marks = null; human.eyes = 'front'; critLeave();
    if (run.i >= run.events.length) { finish(); return; }
    ev = run.events[run.i];
    human.face = ev.face || 'normal'; me.face = 'normal'; me.prop = null;
    if (ev.type === 'duel') { startDuel(); refreshHud(); return; }
    if (ev.face) { human.mood = me.mood = 'normal'; }
    if (ev.type === 'pose') {
      setHuman(ev.pose, ev.x); phase = 'pose'; timer = ev.t; ev.total = ev.t; ev.tick = 2; ev.swapped = false; ev.m = {}; ev.ready = false; ev.all = false;
      ev.wait = run.tutor && ev.no === 0 ? 14 : 0; // いちばん最初は、手がそろうまでしずくを止めておく
      say('top', ev.pose.name + (ev.face ? '＋' + D.FACE_NAME[ev.face] : '') + (ev.prop ? '＋' + D.PROP_NAME[ev.prop.kind] : ''), ev.face || ev.prop ? 2.4 : 1.5);
      if (ev.prop) tip('prop', D.PROP_NAME[ev.prop.kind] + 'を、同じ色の手で拾え！', ev.t); Snd.se(ev.quick ? 'twice' : 'pose');
      if (ev.quick) { pop('二度見！', '片手が変わった', '#ff9a86'); tip('twice', '二度見だ！ 変わったほうの手をすぐ直せ', 2.4); }
      ev.fin = !run.ot && run.seen === run.total - 1; // 最後のチラ見は給料2倍
      if (ev.fin) { pop(ev.quick ? 'ラスト二度見！' : 'ラスト1回！', '決めれば給料2倍', '#ffd23f'); Snd.se('gong'); }
      if (ev.face) tip('face','顔もマネ！ 自分の顔をタップしよう', ev.t);
      if (run.late && !run.help && ev.no === st.guide) tip('noring', '輪はおそめに出る！ 上の人を見てマネ', 2.8);
      if (ev.no === 0 && (stageNo === 1 || (run.day && st.feet))) tip('feet', '足もドラッグして、同じ色の輪へ！', ev.t);
      // 残業では、持ち場3より先に「体ごと動く」場所へ着くことがある。そのときも1回だけ教える
      if ((ev.no === 0 && stageNo === 2 && st.body) || (run.ot && ev.lead && st.body)) tip('body', '腰の黄色い丸を引っぱって、体もずらせ', ev.t);
    } else if (ev.type === 'travel') {
      const held = cupHeld; setSip(false); cupHeld = held; grabs.clear();
      phase = 'travel'; timer = 2.3; setHuman(D.REST, 0); me.t = copy(D.REST); walkTo(0, farX(), 0.95);
      say('top', 'さて、次へ行こう', 1); say('bot', '次、入りまーす', 2);
    } else {
      setHuman(D.REST, human.to.x); relax(); human.eyes = 'back'; phase = 'away'; ev.si = 0; timer = ev.seg[0].d; ev.sip0 = run.sip;
      say('top', pick(st.aways), 2); pop('よそ見中！', '今のうちにサボれ', '#ffe28a');
      tip('away', 'よそ見中は飲み放題！ 長く飲むほど高い', 4.5);
    }
    refreshHud();
  }

  /* ---------- 移動（残業） ---------- */
  function arrive() {
    ev.sw = true; run.places++; setStage((stageNo + 1) % D.STAGES.length);
    buildEvents(true, false, run.places).forEach(function (e) { run.events.push(e); });
    human.cur = copy(D.REST); setHuman(D.REST, 0); me.cur = copy(D.REST); me.t = copy(D.REST);
    timer = 1; walkTo(-90, 0, 0.5); Snd.bgm(stageNo); Snd.se('move');
    pop(st.place, (run.places + 1) + 'か所目・疑いダウン', '#c9f2ff'); addSus(-22);
  }

  /* ---------- じーっと見てくる ---------- */
  function startStare() {
    phase = 'stare'; timer = 4.4; marks = null; ev.stared = true; ev.st = 0; ev.sg = 0; ev.sn = 0; ev.hit = false;
    ev.sl = Math.random() < 0.5 ? 'lh' : 'rh'; ev.b0 = human.to[ev.sl].slice(); human.k = 1; human.eyes = 'down';
    say('top', pick(D.SAY.stare), 2.4); pop('じーっと見てる！', '動く手についていけ', '#ffd23f'); Snd.se('stare');
    tip('stare', (ev.sl === 'lh' ? 'オレンジ' : '水色') + 'の手をつかんで、上の手を追え！', 4.2);
  }
  function updateStare(dt) {
    const l = ev.sl, side = l === 'lh' ? -1 : 1, t = ev.st += dt, k = Math.min(1, t / 0.7), a = 0.4 + Math.sin(t * st.wave);
    const x = lerp(ev.b0[0], side * (F.SHX + 80 * Math.cos(a)), k), y = lerp(ev.b0[1], F.SHY + 80 * Math.sin(a), k);
    human.to[l] = [x, y]; human.cur[l] = [x, y];
    const e = limbErr(l); ev.hit = e < 36;
    if (t > 0.6) {
      ev.sn += dt;
      if (ev.hit) { ev.sg += dt; run.pay += 45 * dt * (run.wake > 0 ? 2 : 1); }
      else if (e > 70) addSus(9 * dt);
    }
    if (run.sus >= 100) { over(); return; }
    if (timer > 0) return;
    const r = ev.sn ? ev.sg / ev.sn : 0;
    phase = 'look'; timer = 0.95;
    if (r >= 0.75) { const g = 150 * (run.wake > 0 ? 2 : 1); run.pay += g; pop('見つめ合い成立！', '+' + yen(g), '#ffe28a'); Snd.se('perfect'); moodH('happy', 0.9); moodM('happy', 0.9); addSus(-10); burst(W / 2, WY, 20, ['#ffd23f', '#fff', '#f36bb1']); }
    else if (r >= 0.4) { pop('なんとかついてった', Math.round(r * 100) + '%追えた', '#c9f2ff'); Snd.se('good'); }
    else { pop('ついていけてない…', Math.round(r * 100) + '%追えた', '#ffc08a'); Snd.se('meh'); moodH('sus', 0.9); addSus(9); }
  }

  /* ---------- 小道具を拾う ---------- */
  function floatingProp() { return phase === 'pose' && ev && ev.prop && ev.fp && !me.prop ? ev.fp : null; }
  function updateProp() {
    if (!ev || !ev.prop || ev.fp || phase !== 'pose' || timer > ev.total - 0.3) return;
    // 手がとどいて、手・目標・顔からなるべくはなれた所に浮かべる
    const l = ev.prop.l, side = l === 'lh' ? -1 : 1; let best = -1;
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, x = side * F.SHX + Math.cos(a) * 66, y = F.SHY + Math.sin(a) * 66;
      let d = Math.hypot(x, y - 187) - 12;
      [me.t.lh, me.t.rh, human.to.lh, human.to.rh].forEach(function (q) { d = Math.min(d, Math.hypot(q[0] - x, q[1] - y)); });
      if (d > best) { best = d; ev.fp = [x, y]; }
    }
    Snd.se('drop');
  }
  function touchProp(l) {
    if (phase !== 'pose' || !ev || !ev.prop || !ev.fp || (l !== 'lh' && l !== 'rh') || me.prop === l) return;
    const h = me.t[l], ok = l === ev.prop.l, at = me.prop ? me.t[me.prop] : ev.fp;
    if ((me.prop && !ok) || Math.hypot(h[0] - at[0], h[1] - at[1]) > 27) return;
    me.prop = l; Snd.se('pick');
    const p = posOf(me.t, l); burst(p[0], p[1], 8, ['#fff', '#ffd23f']);
    float(ok ? D.PROP_NAME[ev.prop.kind] + 'ゲット！' : '手がぎゃく！ もう片方でさわれ', W / 2, WY + 58, ok ? '#d6ffb0' : '#ffc08a');
  }

  /* ---------- 監査官の最終勝負：本物の映りこみと早ポーズ ---------- */
  const rival = copy(D.REST);
  function startDuel() {
    setSip(false); grabs.clear(); phase = 'duel'; timer = 2.4; Snd.tense(true); Snd.se('gong');
    ev.st = 'wait'; ev.n = 0; ev.win = 0; ev.lose = 0; ev.t = 0; ev.m = {}; ev.mood = 'normal';
    setHuman(D.REST, 0); me.t = copy(D.REST); blend(rival, D.REST, D.REST, 1);
    say('top', '本物は、どっちだ？', 2.4); say('bot', 'えっ、本物！？', 2.2); pop('最終勝負！', '本物より早くそろえろ・3本先取', '#ffd23f');
    coach('右の本物より先に、同じポーズをとれ！', 3.4);
  }
  function duelRound() {
    const far = function (p) { return Math.hypot(p.lh[0] + 38, p.lh[1] - 72) > 40 && Math.hypot(p.rh[0] - 38, p.rh[1] - 72) > 40; };
    const list = (ev.n % 5 < 3 ? D.HANDS : D.FEET).filter(function (p) { return far(p) && p !== ev.last && p.name !== 'はらへった'; }); // 腰の丸と両手が重なり、つかみまちがえる形はさける
    ev.last = pick(list); ev.n++; ev.st = 'go';
    // 足もあるときは、動かす数に合わせて時間を決める
    const moves = LIMBS.filter(function (l) { return Math.hypot(ev.last[l][0] - D.REST[l][0], ev.last[l][1] - D.REST[l][1]) > 21; }).length;
    ev.total = timer = (ev.last.feet ? 1.9 + moves * 0.75 : 3.5 - ev.n * 0.15) * (run.slow ? PACE : 1) * (run.help ? 1.12 : 1); // 手助けの回は、ほかのお題と同じだけ時間をのばす
    ev.m = {}; ev.ready = false; ev.all = false; ev.told = true; ev.mood = 'normal';
    // 始まる前からつかんでいる手足は、指の所に残す（指を忘れると、つけ直すまで動かせず、早さの勝負で不利になる）
    const was = me.t; me.t = copy(D.REST);
    grabs.forEach(function (g) { if (g.l === 'body') me.t.x = was.x; else if (LIMBS.indexOf(g.l) >= 0) me.t[g.l] = was[g.l].slice(); });
    setHuman(ev.last, 0); say('top', ev.last.name, 1.5); Snd.se('pose');
  }
  function updateDuel(dt) {
    ev.t += dt;
    if (ev.st === 'go') {
      const k = clamp(1 - timer / ev.total, 0, 1); blend(rival, D.REST, human.to, k * k * (3 - 2 * k));
      checkMatch();
      const won = ev.all;
      if (!won && timer > 0) return;
      ev.st = 'wait'; timer = 1.05;
      if (won) { ev.win++; run.pay += 100; ev.mood = 'shock'; moodM('happy', 1); burst(W / 2, WY, 18, ['#ffd23f', '#fff', '#86d14d']); Snd.se('good'); }
      else { ev.lose++; ev.mood = 'happy'; moodM('panic', 1); Snd.se('meh'); }
      if (ev.win < 3 && ev.lose < 3) { pop(won ? '1本！' : '本物の勝ち', 'あなた ' + ev.win + ' − ' + ev.lose + ' 本物', won ? '#ffe28a' : '#ffc08a'); return; }
      phase = 'look'; timer = 1.3; run.duel = won ? 1 : -1;
      if (won) { run.pay += 500; pop('本物に勝った！', 'あなたが本物・+¥500', '#ffe28a'); say('top', 'こっちが本物だな', 1.3); say('bot', '本物より本物', 1.3); moodH('happy', 1.3); Snd.se('perfect'); buzz(40); addSus(-25); checkChal(); }
      else { pop('本物は強かった', '疑いアップ', '#ff7a66'); say('top', '…なにかが違う', 1.3); moodH('sus', 1.3); addSus(30); }
    } else if (timer <= 0) duelRound();
  }
  function drawDuel() {
    if (mode !== 'play' || !ev || ev.type !== 'duel' || (phase !== 'duel' && phase !== 'look')) return;
    // 大きい画面でも、自分の右足の輪とぶつからない大きさにとどめる
    const s = Math.min(SC * 0.42, 0.38), x = W - 42 + Math.max(0, 1 - ev.t * 1.4) * 120;
    c.save(); c.translate(x, WY + 3); c.scale(s, s); F.draw(c, st.look, rival, { halo: true, eyes: 'down', mood: ev.mood, feet: st.feet }); c.restore();
    if (coachT > 0) return; // 得点は右上のすみに出す（足もとに置くと、お客さまの右足がかくれる）。案内の帯が消えてから
    const bx = W - 98, by = 54;
    rr(bx, by, 92, 44, 10); c.fillStyle = 'rgba(43,36,64,.86)'; c.fill();
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 12px ' + FONT;
    [['あなた', ev.win, '#b9ff8a'], ['本物', ev.lose, '#ff9a86']].forEach(function (r, i) {
      const y = by + 13 + i * 19; c.fillStyle = '#fff'; c.fillText(r[0], bx + 8, y);
      for (let n = 0; n < 3; n++) { c.beginPath(); c.arc(bx + 55 + n * 14, y, 5, 0, TAU); c.fillStyle = n < r[1] ? r[2] : 'rgba(255,255,255,.22)'; c.fill(); }
    });
  }

  /* ---------- 水中のじゃま者 ---------- */
  function spawnCrit() {
    const l = Math.random() < 0.5 ? 'lh' : 'rh', side = l === 'lh' ? -1 : 1;
    crit = { kind: ev.crit, l: l, side: side, x: side * (W / 2 / SC + 24), y: me.t[l][1] + 14, st: 'in', t: 0, vx: 0, vy: 0 };
    tip('crit', 'じゃま者だ！ タップで追いはらえ', 3.4);
  }
  function critLeave() { if (crit && crit.st !== 'out') { crit.st = 'out'; crit.t = 0; crit.vx = crit.side * 230; crit.vy = 20; } }
  function shoo() {
    crit.st = 'out'; crit.t = 0; crit.vx = crit.side * 430; crit.vy = -190; crit.hit = true; run.pay += 30; run.shoo++;
    const x = W / 2 + crit.x * SC, y = WY + crit.y * SC;
    float('シッシッ +¥30', clamp(x, 70, W - 70), y - 24, '#c9f2ff'); burst(x, y, 9, ['#fff', '#bfe9ff']); Snd.se('shoo');
  }
  function updateCrit(dt) {
    if (ev && ev.crit && phase === 'pose' && !ev.cs && timer < ev.total - 0.6) { ev.cs = true; spawnCrit(); }
    if (!crit) return;
    crit.t += dt;
    if (crit.st === 'out') {
      crit.x += crit.vx * dt; crit.y += crit.vy * dt; if (crit.hit) crit.vy += 700 * dt;
      if (crit.t > 1.1) crit = null;
      return;
    }
    const h = me.t[crit.l], tx = me.t.x + h[0] + crit.side * 13, ty = h[1];
    if (crit.st === 'in') {
      const dx = tx - crit.x, dy = ty - crit.y, d = Math.hypot(dx, dy), step = 165 * dt;
      if (d <= step + 3) { crit.st = 'bite'; crit.t = 0; Snd.se('bite'); say('bot', pick(D.SAY.bite), 1.2); moodM('panic', 0.8); }
      else { crit.x += dx / d * step; crit.y += dy / d * step; }
      return;
    }
    let held = false; grabs.forEach(function (g) { if (g.l === crit.l) held = true; });
    if (!held && phase === 'pose') setLimb(crit.l, h[0] + crit.side * 62 * dt, h[1] + Math.sin(crit.t * 5) * 50 * dt);
    crit.x = me.t.x + me.t[crit.l][0] + crit.side * 13; crit.y = me.t[crit.l][1];
  }

  /* ---------- 湯気 ---------- */
  function updateSteam(dt) {
    if (st.steam && phase === 'pose' && ev && !ev.sm && ev.no > 0 && timer < ev.total - 0.75) {
      ev.sm = true; Snd.se('steam'); tip('steam', '湯気だ！ 上の画面を指でこすって消せ', 3.4);
      ['lh', 'rh'].forEach(function (l) {
        for (let i = 0; i < 3; i++) steam.push({ x: human.to[l][0] + rnd(-17, 17), y: human.to[l][1] + rnd(-17, 17), r: rnd(25, 33), age: -i * 0.08, gone: 0 });
      });
      for (let i = 0; i < 3; i++) steam.push({ x: rnd(-60, 60), y: rnd(90, 200), r: rnd(28, 36), age: -0.1, gone: 0 });
    }
    for (let i = steam.length - 1; i >= 0; i--) {
      const p = steam[i]; p.age += dt;
      if (p.gone > 0 || phase !== 'pose') p.gone += dt * 4;
      if (p.gone >= 1) steam.splice(i, 1);
    }
  }
  function wipe(p) {
    let hit = false;
    steam.forEach(function (s) { if (!s.gone && s.age > 0.15 && Math.hypot(s.x - p[0], s.y + p[1]) < s.r + 14) { s.gone = 0.01; hit = true; } });
    if (hit) Snd.se('wipe');
  }
  function drawSteam() {
    steam.forEach(function (s) {
      if (s.age <= 0) return;
      const k = Math.min(1, s.age / 0.55), y = WY - s.y * (1 - (1 - k) * (1 - k)) * SC, x = W / 2 + (s.x + Math.sin(clock * 2 + s.r) * 3) * SC, r = s.r * SC * (0.6 + 0.4 * k) * (1 + s.gone * 0.6);
      c.globalAlpha = 0.93 * Math.min(1, s.age * 5) * Math.max(0, 1 - s.gone);
      c.fillStyle = '#e9e4e0'; c.beginPath(); c.arc(x, y + 3, r, 0, TAU); c.fill();
      c.fillStyle = '#fffdfa'; c.beginPath(); c.arc(x, y - 1, r * 0.93, 0, TAU); c.fill();
    });
    c.globalAlpha = 1;
  }

  /* ---------- 顔マネ ---------- */
  const FACE_Y = 187;
  function nextFace() {
    if (phase !== 'pose' || !ev || !ev.face) return;
    me.face = D.FACES[(D.FACES.indexOf(me.face) + 1) % D.FACES.length]; me.mood = 'normal'; Snd.se('face');
  }

  /* ---------- そろったかどうかの手ごたえ ---------- */
  function partsOf() { return limbsOf().concat(st.body ? ['body'] : [], ev && ev.face ? ['face'] : [], ev && ev.prop ? ['prop'] : []); }
  function errOf(l) { return l === 'prop' ? (me.prop === ev.prop.l ? 0 : 58) : l === 'face' ? (me.face === human.face ? 0 : 58) : l === 'body' ? Math.abs(human.to.x - me.t.x) * 1.4 : limbErr(l); }
  function checkMatch() {
    let all = true, fresh = false;
    partsOf().forEach(function (l) {
      const e = errOf(l), ok = e <= (ev.m[l] ? 22.5 : 21);
      if (ok && !ev.m[l] && ev.ready) { fresh = true; const p = posOf(me.t, l); burst(p[0], p[1], 5, [D.COL[l], '#fff']); link(l); }
      ev.m[l] = ok; if (!ok) all = false;
    });
    if (fresh) { Snd.se(all ? 'lock' : 'snap'); buzz(all ? 18 : 8); }
    if (all && !ev.all && ev.ready && !ev.told) { // なれたら（その持ち場を終えたら）、音と輪の色だけで知らせる
      ev.told = true; if (!lesson() && !run.ot && !save.rank[stageNo]) float('そろった！', W / 2, WY + 66, '#d6ffb0'); // 中央の大きな文字（下は WY+30 まで）と重ならない高さ
    }
    ev.all = all; ev.ready = true;
  }
  function giriBonus(mul) {
    const gap = Math.max(0.01, clock - sipEnd); if (gap > 0.4) return; // gap：はなしてから見られるまでの秒数
    const hot = gap <= 0.15, got = (hot ? 80 : 40) * mul; // 0.15秒以内なら、ごほうびが2倍
    sipEnd = -9; run.giri++; run.near = Math.min(run.near, gap); run.pay += got;
    float((hot ? '超ギリギリ' : 'ギリギリ') + gap.toFixed(2) + '秒！ +' + yen(got), Math.min(W * 0.66, W - 114), H - 152, '#ffd23f'); Snd.se('giri', hot ? 2 : 1);
    if (hot) { say('bot', pick(D.SAY.giri), 1.2); buzz(25); burst(W / 2, H - 65, 14, ['#ffd23f', '#fff', '#c5762f']); }
  }

  // 疑いが動いたとき、「疑い」の横に増えた数・減った数を1秒ほど出す
  function flashSus(d) {
    const b = $('susBox'); b.className = ''; $('susNum').textContent = !d ? '' : d > 0 ? '+' + d : '−' + -d;
    if (d) { void b.offsetWidth; b.className = d > 0 ? 'bad' : 'good'; } // 一度外してから付け直し、動きを最初からにする
  }
  function addSus(v) {
    if (v > 0 && run.tutor) v *= 0.75; // はじめての勤務は、少し大目に見る
    const was = run.sus; run.sus = clamp(run.sus + v, 0, 100); Snd.tense(run.sus >= 60);
    const d = Math.round(run.sus - was); if (Math.abs(d) >= 2) flashSus(d); // じーっと見られている間の、少しずつの増え方では光らせない
    if (v > 0) { shake = Math.min(1, v / 28); }
    refreshHud();
  }
  function limbErr(l) {
    return Math.hypot(human.to[l][0] - me.t[l][0], human.to[l][1] - me.t[l][1]);
  }
  // 右手と左手を取りちがえて、逆の色の行き先に置いているか
  function crossed() {
    const a = human.to, b = me.t, d = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    return d(b.lh, a.rh) < 46 && d(b.rh, a.lh) < 46 && d(b.lh, a.lh) > 50 && d(b.rh, a.rh) > 50;
  }
  // いま案内する手。つかんでいる手がまだズレていればその手、そうでなければオレンジから順に
  function guideHand() {
    let h = ''; grabs.forEach(function (g) { if ((g.l === 'lh' || g.l === 'rh') && !ev.m[g.l]) h = g.l; });
    return h || (ev.m.lh || (!ev.m.rh && stray('rh') && !stray('lh')) ? 'rh' : 'lh');
  }
  // 手が体の反対側へ行ったままで、行き先はずっと手前（自分の側）にあるか
  function stray(l) { const s = l === 'lh' ? 1 : -1, x = me.t[l][0] * s; return x > 20 && human.to[l][0] * s < x - 30; }
  function swapped() { return me.t.lh[0] > me.t.rh[0] + 8; }
  // 両手が交差しているか、片手が反対側へ行ったままで、どちらも合っていないとき。線や腕が重なるので、案内は片手ずつにする
  function tangled() { return !!ev && !!ev.m && !ev.m.lh && !ev.m.rh && (swapped() || stray('lh') || stray('rh')); }
  // 勤務中に、あと少しだけズレたまま手をはなしている手足。輪のすぐ横に、直す向きの太い矢印を出す（指のお手本は、輪が近いと出ないため）
  // ごちゃつかないよう1つだけ：最初の3回は案内中の手、そのほかは残りが1か所になったとき
  function nearLimb() {
    if (phase !== 'pose' || !ev || !ev.m || ev.all || grabs.size || sipping || human.k < 1) return '';
    const off = limbsOf().filter(function (l) { return !ev.m[l]; }), l = !off.length ? '' : lesson() ? guideHand() : off.length === 1 ? off[0] : '';
    return l && limbErr(l) < 80 ? l : '';
  }
  function errScore(e) { return clamp(1 - (e - 14) / 62, 0, 1); }

  function takePhoto(acc, sipped, limb) {
    if (run.worst && run.worst.acc <= acc) return;
    run.worst = { acc: acc, h: copy(human.to), m: copy(me.t), sip: !!sipped, limb: limb, s: stageNo, hf: human.face, mf: me.face, name: ev && ev.pose && !ev.quick ? (ev.swapped ? ev.alt : ev.pose).name : '',
      hp: ev && ev.prop ? ev.prop : null, mp: ev && ev.prop && me.prop ? { l: me.prop, kind: ev.prop.kind } : null };
  }
  function caught() {
    run.caught++; run.combo = 0; takePhoto(-1, true); if (run.tutor) timer = 1.6; // 文字を出す前に決める（文字の長さをこれに合わせるため）
    const lost = run.cup; run.sip = Math.max(0, run.sip - lost); run.cup = 0; // 飲みかけのぶんは、こぼれて消える
    setSip(false); sipK = 1; Snd.se('caught'); buzz([50, 40, 90]); pop('サボりバレ！', lost > 20 ? yen(lost) + 'ぶん、こぼした！' : '水たまりが、コーヒーを…？', '#ff7a66', false, '！！');
    say('bot', pick(D.SAY.caught), 1.5); say('top', '今、飲んでた！？', 1.5);
    moodH('shock', 1.1); moodM('panic', 1.2); burst(W / 2, WY + 168 * SC, 16, ['#6b3f24', '#a9744c']);
    addSus(32);
    // よそ見のあとにはしずくがないので、ふり向く合図のほうを教える
    if (ev && ev.type === 'away') { run.turned++; tip('turned', '上の人が「……」になったら指をはなそう', 1.6, true); }
    else tip('caught', 'しずくが落ちる前に、指をはなそう', 1.6, true);
  }

  function lookPose() {
    grabs.forEach(stick); // 指をつけたまま見られても、はなした時と同じだけ吸いつく（同じ位置なのに点が低くなるのを防ぐ）
    critLeave(); // 答え合わせの間は、じゃま者を帰らせる（「ぴったり」のあとにかみついて、表情やセリフが変わるのを防ぐ。「タップ！」の輪も「ココ」の輪と重ならない）
    human.eyes = 'down'; phase = 'look'; timer = 0.85; ripple(W - 26, 1.6); Snd.se('drop'); run.seen++;
    const ls = partsOf(), sc = {}, n = ls.length; let sum = 0, min = 1, bad = 'lh';
    ls.forEach(function (l) {
      const s = errScore(errOf(l));
      sc[l] = s; sum += s; if (s < min) { min = s; bad = l; }
      run.bad[l] = (run.bad[l] || 0) + 1 - s;
    });
    marks = sc;
    // 結果の紙の「早回し」用に、見られた瞬間の姿を残す（残業が長引いてもふえすぎないよう、新しい40回まで）
    const cut = { k: 'c', acc: -1, sip: sipping, s: stageNo, h: copy(human.to), m: copy(me.t), hf: human.face, mf: me.face, name: (ev.swapped ? ev.alt : ev.pose).name,
      hp: ev.prop || null, mp: ev.prop && me.prop ? { l: me.prop, kind: ev.prop.kind } : null };
    run.film.push(cut); if (run.film.length > 40) run.film.shift();
    if (sipping) { caught(); return; }
    const off = ls.filter(function (l) { return sc[l] < 0.7; }); // ズレた場所
    // ズレたのが1か所だけなら「あやしい…」で止める（片手は合っているのに「ズレすぎ！ 27%」と出ると、がんばりが伝わらない）
    const acc = Math.max(off.length === 1 ? 0.4 : 0, 0.55 * sum / n + 0.45 * min), mul = (run.wake > 0 ? 2 : 1) * (ev.fin ? 2 : 1), had = run.combo;
    run.acc += acc; takePhoto(acc, false, bad); giriBonus(mul);
    // ズレた場所の名前（2つ以上なら数）もそえる
    const where = acc >= 0.64 || !off.length ? '' : '・' + (off.length === 1 ? D.PART[bad] + 'がズレ' : off.length === 2 && sc.lh < 0.7 && sc.rh < 0.7 ? '両手がズレ' : off.length + 'か所ズレ');
    // 顔と小道具のまちがいは、手足の輪が全部緑でも起きるので、％のかわりに理由を出す
    const swap = acc < 0.64 && crossed(), pct = swap ? '左右の手が、ぎゃく！' : acc < 0.86 && bad === 'face' ? '正しい顔は、「' + (D.FACE_NAME[human.face] || 'ふつう') + '」' // 「、」と「・」の所で、札の行が変わる（1行8文字までなら、幅360でもつぶれない）
      : acc < 0.86 && bad === 'prop' ? (me.prop ? '小道具の手が、ぎゃく！' : D.PROP_NAME[ev.prop.kind] + 'を、持ってない！') : Math.floor(acc * 100) + '%一致' + where; // 切り捨て：合格の86%に届いていないのに「86%」と出さない
    if (swap) run.cross++;
    if (acc < 0.64) timer = 1.05; // ズレたときは、文字が右下へ縮んだあとに見くらべる時間をとる
    if (run.tutor && acc < 0.64) { // はじめての勤務では、どこがズレたかを見る時間を少し長くとり、見かたも伝える
      timer = 1.35; coach(swap ? 'オレンジはオレンジ、水色は水色の輪へ' : '手と同じ色の輪が、正しい場所だった！', 1.35); // 矢印は形が2種類あるので、いつも同じ形で出る「輪」で言う
    }
    cut.acc = acc; cut.k = acc >= 0.86 ? 'p' : acc >= 0.64 ? 'g' : acc >= 0.38 ? 'm' : 'b';
    if (acc >= 0.86) {
      run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo); run.perfect++; addDex(ev.swapped ? ev.alt : ev.pose);
      const got = Math.round(100 * (1 + Math.min(10, run.combo - 1) * 0.15)) * mul; run.pay += got;
      pop('ぴったり！', (run.combo > 1 ? run.combo + '連続 ' : '') + '+' + yen(got), '#ffe28a', false, '♪'); Snd.se('perfect', run.combo);
      burst(W / 2, WY, 17 + Math.min(8, run.combo) * 3, ['#ffd23f', '#fff', '#ff8a3c', '#35b8f5']); ripple(W / 2, 0.9 + Math.min(8, run.combo) * 0.1); // 連続するほど、しぶきと波紋が大きくなる
      limbsOf().forEach(link); // 上下の手足が全部つながって光る
      jump(run.combo >= SHADE_AT ? 25 : 15); // 連続が続くと高くはねる
      moodM('normal', 0); // かまれた直後でも、あせった顔を残さない
      moodH('happy', 0.9); if (run.combo % 2) say('top', talk('ok'), 0.9, true);
      if (run.combo === SHADE_AT) { say('bot', 'グラサン解禁', 1.6); Snd.se('shade'); }
      else if (run.combo % 3 === 0) { say('bot', pick(D.SAY.perfect), 1.4); moodM('happy', 1); }
      addSus(-7);
    } else if (acc >= 0.64) {
      run.combo = 0; run.pay += 50 * mul; pop('まあまあ', pct + (bad === 'face' || bad === 'prop' ? '・+' : ' +') + yen(50 * mul), '#c9f2ff', true); Snd.se('good'); addSus(-3);
    } else if (acc >= 0.38) {
      run.combo = 0; run.pay += 10 * mul; pop('あやしい…', pct, '#ffc08a', true, '？'); Snd.se('meh');
      if (!ev.face) { moodH('sus', Math.max(1.2, timer)); moodM('panic', Math.max(1, timer)); } // 答え合わせが終わるまで、あせった顔のまま。顔マネのお題では、上下の顔を変えない（どうちがったかを見くらべられるように）
      say('top', talk('sus'), 1.3, true); say('bot', pick(D.SAY.bad), 1.2); addSus(10);
    } else {
      run.combo = 0; pop('ズレすぎ！', pct, '#ff7a66', true, '？！'); Snd.se('bad');
      if (!ev.face) { moodH('sus', 1.4); moodM('panic', Math.max(1.2, timer)); }
      say('top', talk('sus'), 1.3); say('bot', pick(D.SAY.bad), 1.3); addSus(21);
    }
    if (ev.fin && acc >= 0.86) { jump(32); buzz(40); burst(W / 2, WY, 26, ['#ffd23f', '#fff', '#f36bb1']); }
    if (had >= 3 && !run.combo && pops[0]) pops[0].more = had + '連続でストップ'; // 体の前に出さず、右下の札にそえる
    checkChal();
    if (run.ot && run.sus < 100) { // 残業のはげみ：10回ごとの差し入れと、記録ごえの知らせ。ちょうどの回にサボりがバレたときは、次の回にまわす
      if (run.seen >= (run.gift + 1) * 10) { run.gift++; run.pay += 200; addSus(-10); float(run.gift * 10 + '回！ 差し入れ +¥200', W / 2, WY + 66, '#d6ffb0'); Snd.se('bank'); }
      if (save.otN > 0 && !run.record && run.seen > save.otN) { run.record = true; float('自己最高をこえた！', W / 2, WY + 92, '#ffd23f'); Snd.se('wake'); }
    } else if (!run.ot && !run.slow && !run.record && run.sus < 100) { // ふつうの勤務と臨時バイトでも、稼ぎが前の最高をこえた瞬間に1回だけ知らせる
      const top = run.day ? (save.day.no === run.day.no ? save.day.best : 0) : save.best[stageNo] || 0;
      if (top > 0 && run.pay + run.sip > top) { run.record = true; float(run.day ? '本日の最高をこえた！' : '自己最高をこえた！', W / 2, WY + 92, '#ffd23f'); Snd.se('wake'); }
    }
  }
  // よそ見の間は、自分もふつうの立ち姿にもどる（前のお題のポーズのまま「セーフ！」になると、ズレているのに見のがされたように見えるため）
  // 指でつかんでいる手足は、はなした時にもどす（letGo）
  function relax() {
    const held = Array.from(grabs.values()).map(function (g) { return g.l; });
    LIMBS.forEach(function (l) { if (held.indexOf(l) < 0) me.t[l] = D.REST[l].slice(); });
  }
  function lookGlance() {
    relax(); human.eyes = 'down'; phase = 'look'; timer = 0.8; marks = null; ripple(W / 2, 1.2);
    if (sipping) { caught(); return; }
    Snd.se('safe'); giriBonus(run.wake > 0 ? 2 : 1);
    const got = run.sip - ev.sip0;
    pop('セーフ！', got > 1 ? 'サボり代 +' + yen(got) : 'もっとサボっていいのに', '#c9f2ff');
    checkChal();
  }

  // しのいだ回数。バレてクビになった最後のチラ見は数えない（よそ見明けや、じーっと見られてのクビなら、チラ見は全部しのいでいる）
  function held() { return run.seen - run.lost; }
  function over() {
    run.lost = ev && ev.type === 'pose' && !ev.stared ? 1 : 0; refreshHud();
    phase = 'over'; timer = 3.1; setSip(false); grabs.clear(); marks = null; critLeave(); coach(''); run.fled = 0; run.wake = 0; // 覚醒の金色の光を、クビの場面に残さない
    setHuman(D.HANDS[4], human.to.x); human.eyes = 'down'; moodH('shock', 9); moodM('panic', 9);
    me.t.lh = [-14, 108]; me.t.rh = [14, 108];
    say('top', st.talk.found, 2); say('bot', 'すみません！！', 2.4);
    const rest = run.ot ? 99 : run.total - run.seen; // おしいクビは、その場でも残りの回数を見せる（結果の紙の「おしい！」と同じ数え方）
    pop('バレた！', rest > 3 ? '映りこみ失格' : rest > 0 ? 'あと' + rest + '回だったのに！' : '最後の最後で…！', '#ff7a66'); shake = 1; Snd.bgm(null); Snd.tense(false); Snd.se('over');
  }
  function finish() {
    phase = 'done'; timer = 2.5; setSip(false); grabs.clear(); ev = null; coach(''); run.left = false; run.fire = 0.35; run.wake = 0; refreshHud(); // 持ち場7で、終わったあとも上に「最終勝負！」と残さない
    human.face = me.face = 'normal';
    setHuman(D.HANDS[2], 0); me.t = copy(D.HANDS[2]); moodH('happy', 9); moodM('happy', 9);
    say('top', st.bye, 2); say('bot', 'おつかれっしたー', 2); pop('勤務終了！', run.perfect >= run.total ? '全部ぴったり！ 本人ごえ！' : run.perfect ? 'ぴったり ' + run.perfect + '回' : '', '#ffe28a');
    Snd.bgm(null); Snd.tense(false); Snd.se('clear'); burst(W / 2, WY, 40, ['#ffd23f', '#ff8a3c', '#35b8f5', '#86d14d', '#f36bb1']);
  }

  function promoted(after) { return '昇進だ！ 今日から「' + after + '」。ごほうびに「' + mug[0] + '」をやろう。'; }
  function photoHtml(w) {
    const named = w && w.name && w.acc >= 0 && w.acc < 0.86 && Math.random() < 0.45;
    const cap = named ? pick(D.CAP.pose).replace('%', w.name) :!w ? 'まだ何も映っていない' : w.acc < 0 ? pick(['コーヒー片手に激写', '休憩中の証拠写真', '水面で堂々と一服']) : w.acc >= 0.86 ? 'ズレなし。つまらん' : pick(D.CAP[w.limb] || D.CAP.lh);
    if (w) w.cap = cap;
    return '<button class="photo" type="button"' + (w ? ' data-act="news"' : '') + '><canvas id="ph" width="244" height="336"></canvas>本日のズレ大賞<br>「' + cap + '」' + (w ? '<u>' + (run.tutor ? 'タップで号外' : '▶ 号外・早回し') + '</u>' : '') + '</button>';
  }
  // 写真をタップすると、大きな写真つきの新聞になる
  let newsAt = 0;
  // 号外の下のボタン。view：news（号外）・film（早回し）・image（画像にしたところ）　more：早回しも出すか
  // 早回しは、いま終えた勤務の号外だけ。はじめての勤務とアルバムでは「画像にする」と「とじる」だけにする
  function newsBar(view, more) {
    $('newsFilm').hidden = !more || view === 'image'; $('newsFilm').textContent = view === 'film' ? '号外へ' : '早回し';
    $('newsSave').hidden = view !== 'news'; $('newsSave').textContent = '画像にする';
  }
  function showNews(w) {
    if (!w) return;
    const fine = w.acc >= 0.86;
    $('newsHead').textContent = w.cap;
    $('newsFact').textContent = '現場：' + D.STAGES[w.s].place + '　一致率：' + (w.acc >= 0 ? Math.floor(w.acc * 100) + '%' : '飲んでいて測定不能');
    $('newsText').textContent = !fine && Math.random() < 0.45 ? D.STAGES[w.s].talk.news : pick(w.sip ? D.NEWS.sip : fine ? D.NEWS.fine : D.NEWS.slip);
    try { drawPhoto($('newsPic'), w); } catch (e) { /* 写真がなくても記事は読める */ }
    newsOf = w; replayNo++; $('newsBody').hidden = false; $('newsOut').hidden = true; $('newsImg').removeAttribute('src');
    newsBar('news', !!run && w === run.worst && !run.tutor && run.film.length > 0);
    $('news').hidden = false; $('news').scrollTop = 0; newsAt = Date.now(); Snd.se('paper');
    if (!fine && !calm) replay($('newsPic'), w);
  }
  // 号外の写真は動く。「問題の瞬間」と「本来の姿」をくり返して、どうズレたかを見せる
  let replayNo = 0;
  function replay(el, w) {
    const no = ++replayNo, art = photoArt(el, w), t0 = performance.now(); let was = -1; // -1：最初の1枚から札を出す
    function step(now) {
      if (no !== replayNo || $('news').hidden) return;
      const t = Math.max(0, now - t0) / 1000 % 3.1; // 1.5秒：問題の瞬間 → 0.25秒でもどる → 0.95秒：本来の姿 → 0.4秒でズレる
      const k = t < 1.5 ? 1 : t < 1.75 ? 1 - (t - 1.5) / 0.25 : t < 2.7 ? 0 : backOut((t - 2.7) / 0.4);
      if (k !== was) { was = k; try { drawPhoto(el, w, k, art); } catch (e) { return; /* 止まった写真のままでも読める */ } }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  // 早回し：この勤務で見られた瞬間を、順番につなげて見せる。上下の2人が、ズレながら踊っているように見える
  // 音がつくのは1周目だけ。2周目からは、とじるまで静かにくり返す
  const FILM_WORD = { p: 'ぴったり', g: 'まあまあ', m: 'あやしい', b: 'ズレすぎ', c: 'サボりバレ' };
  const FILM_SE = { p: 'snap', g: 'tap', m: 'meh', b: 'bad', c: 'caught' };
  function showFilm() {
    const film = run && run.film; if (!film || !film.length) return;
    const el = $('newsPic'), no = ++replayNo, arts = {}, beat = calm ? 1.2 : 0.46, n = film.length, good = film.filter(function (f) { return f.k === 'p'; }).length;
    newsOf = null; $('newsBody').hidden = false; $('newsOut').hidden = true; newsBar('film', true);
    $('newsHead').textContent = '早回し・本日の映りこみ';
    $('newsText').textContent = good === n ? '最初から最後まで、ずっと息ぴったり。もはやダンスです。' : good * 2 >= n ? 'だいたい合っています。お客さまが見ていない所で、猛練習したのでしょう。' : '上下で別々のダンスに見えますが、同じお題です。';
    $('news').hidden = false; $('news').scrollTop = 0; newsAt = Date.now(); Snd.se('paper');
    const t0 = performance.now() + 250; let at = -1, was = -1;
    function step(now) {
      if (no !== replayNo || $('news').hidden) return;
      const t = Math.max(0, now - t0) / 1000, all = Math.floor(t / beat) % (n + 2), i = Math.min(n - 1, all), lap = t < beat * n; // 最後の1枚は、少し長く見せてから最初にもどる
      const k = calm || all >= n ? 1 : Math.min(1, (t % beat) / 0.17);
      if (i !== at || k !== was) {
        const f = film[i], p = i > 0 && film[i - 1].s === f.s ? film[i - 1] : { h: D.REST, m: D.REST }, w = Object.assign({}, f, { h: copy(f.h), m: copy(f.m) });
        if (k < 1) { const q = backOut(k); blend(w.h, copy(p.h), f.h, q); blend(w.m, copy(p.m), f.m, q); }
        if (i !== at) { $('newsFact').textContent = (i + 1) + '/' + n + '　' + f.name + '　' + FILM_WORD[f.k]; if (lap) Snd.se(FILM_SE[f.k]); }
        at = i; was = k;
        try { arts[f.s] = arts[f.s] || photoArt(el, f); drawPhoto(el, w, undefined, arts[f.s]); } catch (e) { return; /* 止まった絵のままでも、とじられる */ }
      }
      requestAnimationFrame(step);
    }
    step(performance.now());
  }
  // 号外を1枚の画像にする。出てきた画像を長押し（パソコンは右クリック）して、自分の端末に保存してもらう。どこにも送らない
  let newsOf = null;
  // 1文字ずつ足して折り返す。行の頭に、句読点やとじかっこを置かない
  function wrapText(x, text, max) {
    const out = [''];
    Array.from(text).forEach(function (ch) {
      const i = out.length - 1;
      if (out[i] && '、。，．」』）！？…ー'.indexOf(ch) < 0 && x.measureText(out[i] + ch).width > max) out.push(ch); else out[i] += ch;
    });
    return out;
  }
  function newsImage(w) {
    const PW = 640, q = 1.5, el = document.createElement('canvas'), x = el.getContext('2d'), photo = document.createElement('canvas'), fine = w.acc >= 0.86;
    const f = function (size, bold) { return (bold ? '900 ' : '700 ') + size + 'px ' + FONT; };
    photo.width = 610; photo.height = 840; drawPhoto(photo, w);
    x.font = f(38, true); const head = wrapText(x, $('newsHead').textContent, 540);
    x.font = f(21); const text = wrapText(x, $('newsText').textContent, 540);
    const py = 176 + (head.length - 1) * 48, ty = py + 562 + 32, PH = ty + 38 + text.length * 31 + 62; // py：写真の上はし ty：現場の行
    el.width = PW * q; el.height = Math.round(PH * q); x.scale(q, q); // 大きさを変えると設定が消えるので、文字の設定はこのあとで
    x.fillStyle = '#f7f4ea'; x.fillRect(0, 0, PW, PH);
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = INK;
    x.font = f(44, true); x.fillText('水面日報', 34, 60, 190);
    x.font = f(16); x.fillText('さかさまの真実を伝える', 240, 72, 230);
    x.fillStyle = '#d8412f'; x.fillRect(500, 34, 106, 50);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = f(32, true); x.fillText('号外', 553, 60);
    x.fillStyle = INK; x.fillRect(30, 96, PW - 60, 4); x.fillRect(30, 103, PW - 60, 2);
    x.font = f(38, true); head.forEach(function (t, i) { x.fillText(t, PW / 2, 138 + i * 48, 600); });
    x.drawImage(photo, 116, py, 408, 562); x.strokeStyle = INK; x.lineWidth = 4; x.strokeRect(116, py, 408, 562);
    // 写真の左右に、たて書きの見出し
    x.font = f(36, true);
    [[578, 34, fine ? '本日も平和' : w.sip ? '勤務中の一杯' : '衝撃の瞬間', '#d8412f'], [62, 150, '水面は見ていた', INK]].forEach(function (r) {
      x.fillStyle = r[3]; Array.from(r[2]).forEach(function (ch, i) { x.fillText(ch, r[0], py + r[1] + i * 46); });
    });
    x.fillStyle = INK; x.font = f(20); x.fillText($('newsFact').textContent, PW / 2, ty, 580);
    x.font = f(21); text.forEach(function (t, i) { x.fillText(t, PW / 2, ty + 38 + i * 31, 600); });
    x.fillRect(0, PH - 50, PW, 50); x.fillStyle = '#ffe28a'; x.font = f(23, true); x.fillText('水たまりの中でバイト中', PW / 2, PH - 24);
    x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(4, 4, PW - 8, PH - 8);
    return el.toDataURL('image/png');
  }
  function saveNews() {
    const b = $('newsSave');
    try {
      $('newsImg').src = newsImage(newsOf);
      replayNo++; // 動く写真を止める
      $('newsBody').hidden = true; $('newsOut').hidden = false; newsBar('image', false); $('news').scrollTop = 0; Snd.se('stamp');
    } catch (e) { b.textContent = '失敗'; }
  }
  $('news').addEventListener('click', function (e) {
    if (Date.now() - newsAt <= 300 || e.target === $('newsImg')) return; // 画像の長押しのあと、指をはなしても閉じない
    if (e.target === $('newsSave')) { saveNews(); return; }
    if (e.target === $('newsFilm')) { if (newsOf) showFilm(); else showNews(run && run.worst); return; } // 早回しの間は newsOf が空。もう一度押すと号外にもどる
    this.hidden = true; replayNo++; Snd.se('tap');
  });

  // いちばんズレが多かった場所。どこも大差なければ空
  function weakKey() {
    let best = '', v = 0.9;
    Object.keys(run.bad).forEach(function (l) { if (run.bad[l] > v) { v = run.bad[l]; best = l; } });
    return best;
  }
  function weakPart() { const k = weakKey(); return k ? D.PART[k] : ''; }
  // 働きぶりの診断。結果の紙の上に出すだけで、点数やランクには関係しない
  function typeOf() {
    const r = run, avg = r.seen ? r.acc / r.seen : 0, k = weakKey(), T = D.TYPES;
    return r.caught >= 2 ? T.caught : r.cross > 1 ? T.cross : r.seen > 4 && r.perfect >= r.seen ? T.all : r.sip >= st.goal * 1.4 * (r.places + 1) ? T.cafe : r.giri >= 4 ? T.giri
      : avg < 0.76 && k ? T[k] : r.sip < 60 ? T.serious : r.shoo >= 3 ? T.shoo : r.maxCombo >= 5 ? T.combo : avg >= 0.76 ? T.good : T.soft;
  }
  function typeHtml() { return '<span class="who type">診断：' + typeOf() + '</span>'; }

  /* ---------- お客さまの似顔絵 ---------- */
  function faceHtml(i, hide) { return '<canvas class="face" width="152" height="152" data-face="' + i + '"' + (hide ? ' data-hide="1"' : '') + ' aria-hidden="true"></canvas>'; }
  function paintFaces() {
    Array.from(panel.querySelectorAll('[data-face]')).forEach(function (el) {
      const i = +el.getAttribute('data-face'), x = el.getContext('2d'), n = el.width, s = n / 96;
      x.save(); x.translate(n / 2, 239 * s); x.scale(s, -s); F.draw(x, D.STAGES[i].look, D.REST, { eyes: 'front', mood: save.rank[i] ? 'happy' : 'normal' }); x.restore();
      if (el.hasAttribute('data-hide')) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#6f6a80'; x.fillRect(0, 0, n, n); }
      x.globalCompositeOperation = 'destination-over'; x.fillStyle = D.FACE_BG[i]; x.fillRect(0, 0, n, n);
    });
  }
  // ひどい順に6枚まで残す。サボりバレはどれも同じ「最悪」なので、新しい2枚だけにする（6枚とも埋まって、新しい写真が入らなくなるのを防ぐ）
  function keepPhoto(w) {
    if (!w || w.acc >= 0.86) return;
    LIMBS.forEach(function (l) { [w.h, w.m].forEach(function (p) { p[l] = p[l].map(Math.round); }); });
    let sips = 0;
    save.album.unshift(w); save.album.sort(function (a, b) { return a.acc - b.acc; }); // 同じひどさなら、新しいほうが上
    save.album = save.album.filter(function (p) { return p.acc >= 0 || ++sips <= 2; }).slice(0, 6); store();
  }
  function showAlbum() {
    const list = save.album;
    openPanel('<div class="card"><h2>ズレ大賞アルバム</h2><p class="small">' + (list.length ? 'ひどい順に6枚まで（サボりバレは新しい2枚だけ）。消したい過去ほど上に来る。' : 'まだ写真がありません。ズレると増えます。') + (list.length ? '<br>タップすると号外になります。' : '') + '</p><div class="album">' +
      list.map(function (w, i) { return '<button class="photo" type="button" data-act="news' + i + '"><canvas width="244" height="336"></canvas>' + D.STAGES[w.s].place + '<br>「' + w.cap + '」</button>'; }).join('') +
      '</div><div class="row"><button class="plain" type="button" data-act="shift">シフト表へ</button></div></div>');
    Array.from(panel.querySelectorAll('canvas')).forEach(function (el, i) { try { drawPhoto(el, list[i]); } catch (e) { /* こわれた写真はとばす */ } });
  }
  /* ---------- ポーズ図鑑 ---------- */
  let dexTop = 0; // 1枚を見てもどったとき、さっき見ていた高さから始める
  function poseStage(i) { return POSES[i].feet ? [1, 3, 4, 6][i % 4] : i % D.STAGES.length; } // お手本役のお客さま。足のポーズは、足も使う持ち場から選ぶ
  function hasPose(i) { return save.dex.indexOf(POSES[i].name) >= 0; }
  function showDex() {
    const n = save.dex.length, all = POSES.length;
    const list = function (feet) {
      return '<div class="dex">' + POSES.map(function (p, i) {
        const got = hasPose(i);
        return p.feet !== feet ? '' : '<button type="button" data-act="dex' + i + '"' + (got ? '' : ' disabled') + '><canvas width="150" height="150" data-pose="' + i + '" aria-hidden="true"></canvas>' + (got ? p.name : '？？？') + '</button>';
      }).join('') + '</div>';
    };
    openPanel('<div class="card"><h2>ポーズ図鑑 ' + n + '/' + all + '</h2><p class="small">「ぴったり」をとったポーズがのる。タップで大きく見られる。<br><b>' +
      (n >= all ? '全部そろった！ 王冠は、水の中のきみのもの。' : n >= FLOWER ? 'あと' + (all - n) + '種で、王冠がもらえる。' : 'あと' + (FLOWER - n) + '種で、水の中の頭に花がさく。') + '</b></p>' +
      '<p class="small">手だけのポーズ</p>' + list(false) + '<p class="small">足も使うポーズ（持ち場2・4・5・7）</p>' + list(true) +
      '<div class="row"><button class="plain" type="button" data-act="shift">シフト表へ</button></div></div>');
    Array.from(panel.querySelectorAll('[data-pose]')).forEach(function (el) {
      try {
        const i = +el.getAttribute('data-pose'), s = poseStage(i), x = el.getContext('2d'), w = el.width, k = w / 256;
        x.save(); x.translate(w / 2, w * 0.97); x.scale(k, -k); F.draw(x, D.STAGES[s].look, copy(POSES[i]), { eyes: 'front', mood: 'normal', feet: POSES[i].feet }); x.restore();
        if (!hasPose(i)) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#8f8a9c'; x.fillRect(0, 0, w, w); }
        x.globalCompositeOperation = 'destination-over'; x.fillStyle = hasPose(i) ? D.FACE_BG[s] : '#dcd5c2'; x.fillRect(0, 0, w, w);
      } catch (e) { /* 絵がなくても名前は読める */ }
    });
    panel.scrollTop = dexTop; moreHint();
  }
  // 1枚ずつ見るところ。上の人と水の中の自分が、そろってポーズをとってみせる
  function showPose(i) {
    const p = POSES[i]; if (!p || !hasPose(i)) return;
    const got = POSES.map(function (q, k) { return k; }).filter(hasPose), at = got.indexOf(i), many = got.length > 1;
    const step = function (d, text) { return many ? '<button class="plain" type="button" data-act="dex' + got[(at + d + got.length) % got.length] + '">' + text + '</button>' : ''; };
    openPanel('<div class="card dexone"><span class="who">No.' + (i + 1) + '</span><h2>' + p.name + '</h2><canvas id="posePic" width="488" height="672" aria-label="上下そろってポーズをとる絵"></canvas>' +
      '<p class="boss">' + (D.DEX[i] || '') + '</p><div class="row three">' + step(-1, 'まえ') + '<button class="stamp" type="button" data-act="dex">図鑑へ</button>' + step(1, 'つぎ') + '</div></div>');
    const el = $('posePic'), w = { s: poseStage(i), h: copy(p), m: copy(p), acc: 1 };
    try {
      const art = photoArt(el, w); drawPhoto(el, w, undefined, art); if (calm) return;
      const t0 = performance.now(); let was = 1;
      requestAnimationFrame(function turn(now) {
        if (!el.isConnected) return;
        const t = (Math.max(0, now - t0) / 1000 + 0.4) % 3, k = t < 0.4 ? backOut(t / 0.4) : t < 2.3 ? 1 : t < 2.6 ? 1 - (t - 2.3) / 0.3 : 0; // ポーズをとる → 見せる → もどる
        if (k !== was) { was = k; blend(w.h, D.REST, p, k); blend(w.m, D.REST, p, k); try { drawPhoto(el, w, undefined, art); } catch (e) { return; } }
        requestAnimationFrame(turn);
      });
    } catch (e) { /* 絵がなくても説明は読める */ }
  }

  function showOtResult() {
    phase = 'result';
    const sum = Math.round(run.pay + run.sip), before = career(save.total), isBest = save.ot > 0 && sum > save.ot;
    save.total += sum; save.ot = Math.max(save.ot, sum); save.otN = Math.max(save.otN, held()); store(); setMug();
    const after = career(save.total);
    const msg = (after !== before && promoted(after)) || dexNews() || (run.places < 1 ? '残業はこれからだぞ。移動まで持ちこたえると疑いが下がる。' : run.places < 2 ? '1回は移動できたな。先へ行くほど速くなるから、手から先に合わせよう。' : run.places < D.STAGES.length ?'なかなかの残業っぷり。次は一周めざそう。' : '一周以上も働いたのか。たのむから寝てくれ。');
    openPanel('<div class="card"><span class="who">残業 ' + (run.places + 1) + 'か所目</span>' + typeHtml() + '<h2>' + st.place + 'でバレました</h2>' +
      '<div class="res">' + photoHtml(run.worst) + '<div class="slip"><div class="big">' + held() + '<small>回しのいだ</small></div>' +
      '<div><span>ぴったり</span><span>' + run.perfect + '回</span></div>' + dexRow() +
      '<div class="sum"><span>残業代</span><span data-n="' + sum + '">' + yen(sum) + '</span></div><div><span>自己最高</span><span>' + yen(save.ot) + '</span></div></div></div>' +
      '<p class="boss">店長：' + msg + (isBest ? '（自己ベスト！）' : '') + '</p>' +
      '<div class="row"><button class="stamp" type="button" data-act="ot">もう一度</button><button class="plain" type="button" data-act="shift">シフト表</button></div></div>');
    if (run.worst) { try { drawPhoto($('ph'), run.worst); } catch (e) { /* 写真がなくても明細は読める */ } keepPhoto(run.worst); }
    countUp('');
  }

  // 給与明細の金額を上から順に数え上げ、最後にランクのはんこを押す
  function countUp(rank) {
    panelAt = Date.now() + 300; // 結果の紙は、出てから0.6秒は押せない（演出をタップで飛ばした勢いで、紙を見ないまま次へ進んでしまうのを防ぐ）
    let calm = false; try { calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { /* そのまま動かす */ }
    const els = Array.from(panel.querySelectorAll('[data-n]')); if (!els.length || calm) { Snd.se('stamp'); if (rank === 'S') Snd.se('perfect'); return; }
    const t0 = performance.now(); let beat = 0, done = false;
    function put(t) { els.forEach(function (el, i) { el.textContent = yen(+el.getAttribute('data-n') * clamp((t - i * 0.28) / 0.4, 0, 1)); }); }
    const end = (els.length - 1) * 0.28 + 0.4;
    put(0);
    (function step() {
      if (!els[0].isConnected) return;
      const t = (performance.now() - t0) / 1000;
      if (!done) { put(t); if (t > beat) { beat = t + 0.07; Snd.se('tick'); } if (t >= end) done = true; }
      if (t < end + 0.28) { requestAnimationFrame(step); return; }
      Snd.se('stamp'); buzz(30); if (rank === 'S') Snd.se('perfect');
    })();
  }

  // Sランクの2つの条件まで、あとどれくらいかを棒で見せる
  function aimHtml(name, text, k) {
    return '<div' + (k >= 1 ? ' class="ok"' : '') + '><span>' + (k >= 1 ? '✓' : '') + name + '</span><em>' + text + '</em><i><b style="width:' + Math.round(clamp(k, 0, 1) * 100) + '%"></b></i></div>';
  }
  function grade(avg, sipPay) { return avg >= 0.86 && sipPay >= st.goal && !run.slow ? 'S' : avg >= 0.76 ? 'A' : avg >= 0.6 ? 'B' : 'C'; }
  // 臨時バイトの結果。その日の最高額と、何日つづけて入ったか（連勤）を残す
  function showDayResult(ok) {
    phase = 'result';
    const p = run.day, avg = run.seen ? run.acc / run.seen : 0, sipPay = Math.round(run.sip), sum = Math.round(run.pay) + sipPay, got = ok ? sum : Math.floor(sum / 2);
    const rank = ok ? grade(avg, sipPay) : '', before = career(save.total), first = save.day.no !== p.no, weak = weakPart();
    if (first) save.day = { no: p.no, best: 0, n: 0, streak: save.day.no === p.no - 1 ? save.day.streak + 1 : 1 };
    const d = save.day, bonus = first ? 100 * Math.min(7, d.streak) : 0, isBest = got > d.best, had = d.best; // 連勤手当は1日1回。くらべる金額には入れない
    d.n++; d.best = Math.max(d.best, got); save.total += got + bonus; store(); setMug();
    const after = career(save.total);
    let msg = !ok ? '半額だ。お題は変わらないから、もう一度入るといい。' + (weak ? 'まず「' + weak + '」からだな。' : '')
      : rank === 'S' ? '今日の現場は、きみのものだ。明日もたのむ。'
        : avg >= 0.86 ? 'いい映りだ。あと' + yen(st.goal - sipPay) + 'サボっていればSだった。'
          : 'お題は何度入っても同じ。' + (weak ? '次は「' + weak + '」から直そう。' : '覚えてからが本番だ。');
    if (bonus && ok) msg = (d.streak > 1 ? d.streak + '連勤！ ' : 'よく来た。') + (d.streak > 6 ? '……たまには休め。' : '明日も入れば、出勤手当がふえるぞ。');
    msg = (after !== before && promoted(after)) || dexNews() || msg; // 店長の話は、1回に1つだけ
    openPanel('<div class="card"><span class="who">臨時バイト ' + p.text + '</span>' + typeHtml() + '<h2>' + (ok ? '勤務終了！ 日払いです' : 'バレました。クビ！') + '</h2>' +
      '<div class="res">' + photoHtml(run.worst) + '<div class="slip">' +
      '<div><span>映りこみ代</span><span data-n="' + Math.round(run.pay) + '">' + yen(run.pay) + '</span></div><div><span>サボり代</span><span data-n="' + sipPay + '">' + yen(sipPay) + '</span></div>' +
      '<div><span>ぴったり</span><span>' + run.perfect + '/' + run.total + '</span></div>' + dexRow() + (bonus ? '<div><span>出勤手当（別）</span><span>+' + yen(bonus) + '</span></div>' : '') +
      '<div class="sum"><span>' + (ok ? '日給' : '半額') + '</span><span data-n="' + got + '">' + yen(got) + '</span></div><div><span>本日の最高</span><span>' + yen(d.best) + '</span></div>' +
      (ok ? '<div class="rank' + (rank === 'S' ? ' s' : '') + '">' + rank + '</div>' : '') + '</div></div>' +
      '<p class="boss">店長：' + msg + (isBest && had ? '（本日の最高を更新！）' : '') + '</p>' +
      '<div class="row"><button class="stamp" type="button" data-act="day">もう一度</button><button class="plain" type="button" data-act="shift">シフト表</button></div></div>');
    if (run.worst) { try { drawPhoto($('ph'), run.worst); } catch (e) { /* 写真がなくても明細は読める */ } keepPhoto(run.worst); }
    countUp(rank); if (rank === 'S') confetti();
  }
  function showResult(ok) {
    if (run.ot) { showOtResult(); return; }
    if (run.day) { showDayResult(ok); return; }
    phase = 'result'; fails[stageNo] = ok ? 0 : (fails[stageNo] || 0) + 1;
    const avg = run.seen ? run.acc / run.seen : 0, sipPay = Math.round(run.sip), sum = Math.round(run.pay) + sipPay, otWas = !!save.rank[1];
    const got = ok ? sum : Math.floor(sum / 2);
    const rank = ok ? grade(avg, sipPay) : '', cleared = !!save.rank[stageNo]; // cleared：この持ち場を、前に終えているか
    const before = career(save.total); save.total += got;
    const after = career(save.total), had = save.best[stageNo] || 0, isBest = ok && !run.slow && got > had; // had：前の最高。はじめてのクリアでは「自己ベスト！」と言わない // のんびりは長く飲めるぶん有利なので、自己最高には数えない
    if (ok) {
      if (isBest) save.best[stageNo] = got;
      const o = 'SABC', old = save.rank[stageNo];
      if (!old || o.indexOf(rank) < o.indexOf(old)) save.rank[stageNo] = rank;
    }
    store(); setMug();
    let msg; const weak = weakPart(), cupTip = run.turned * 2 > run.caught ? 'よそ見中に「……」とだまったら、ふり向く合図。すぐコーヒーから手をはなすこと。' : 'コーヒーは、しずくが落ちる前に手をはなすこと。';
    if (!ok && helped(stageNo)) msg = '次は正解の輪を出しつづけて、時間ものばそう。' + (run.slow ? '' : 'シフト表の「のんびり」勤務も手だ。');
    else if (!ok && run.cross > 1) msg = '左右の手がぎゃくの時が' + run.cross + '回。水面では、上の手のまっすぐ下に同じ色の手を置くんだ。';
    else if (!ok) msg = run.caught > 1 ? cupTip : weak ? 'いちばんズレていたのは「' + weak + '」。次はそこから先に合わせよう。' : run.caught ? cupTip :'まずは両手の色を合わせること。サボるのはそれから。';
    else if (rank === 'S') msg = '完ぺきに映り、完ぺきにサボった。言うことなし。';
    else if (run.slow && avg >= 0.76) msg = 'のんびりでも、いい映りだ。シフト表で「ふつう」にもどすと、Sもねらえるぞ。';
    else if (avg >= 0.86) msg = 'うますぎる。あと' + yen(st.goal - sipPay) + 'サボっていればSだった。';
    else if (sipPay >= st.goal && !run.slow) msg = 'いい飲みっぷりだ。平均一致率' + Math.floor(avg * 100) + '%。86%でSをやろう。' + (weak ? '苦手は「' + weak + '」だな。' : '');
    else if (weak && avg < 0.76) msg = 'いちばんズレていたのは「' + weak + '」。そこから先に合わせると安定するぞ。';
    else if (run.giri) msg = '見られる' + run.near.toFixed(2) + '秒前に、コーヒーから手をはなしたな。……店長は何も見ていない。'; // もうサボり方を知っている人には、助言のかわりに自慢できる記録を伝える
    else msg = '手足がそろったらコーヒー長押し。しずくが落ちる前に指をはなせば、バレないぞ。';
    const rest = run.total - run.seen; // おしいクビは、あとどれだけだったかを伝える
    if (!ok && rest <= 3) msg = '<b>' + (rest > 0 ? 'おしい！ あと' + rest + '回だった。' : '最後の最後でバレるとは。') + '</b> ' + // 助言は短い1文だけにして、3行におさめる
      (helped(stageNo) ? '次は正解の輪を出しつづけるぞ。' : run.cross > 1 ? '次は、上の手のまっすぐ下に同じ色の手を。' : run.caught > 1 ? '次は、早めにコーヒーから手をはなそう。' : weak ? '次は「' + weak + '」から先に合わせよう。' : 'この調子で、もう1回だ。');
    // 店長の話は、1回に1つだけ（60文字まで。幅360で3行）。大事な知らせがあれば助言と入れかえ、重ねて出さない。次の持ち場の紹介は、その説明の紙にまかせる
    msg = (ok && !cleared && stageNo === D.STAGES.length - 1 && '<b>監査合格！ 全持ち場クリア！</b> ' + (run.duel > 0 ? '本物にまで勝つとは。明日は休んでいいぞ。' : '次は本物にも勝ってみせろ。まずは休め。')) ||
      (run.chal && chalCount() >= D.CHAL.length && '<b>チャレンジ全達成！ 名札を金色にしておいた。</b>') || (after !== before && promoted(after)) || dexNews() ||
      (!otWas && save.rank[1] && '<b>シフト表に「終わらない残業」が増えた。</b> バレるまで帰れないぞ。') || (ok && !cleared && save.rank[DAY_AT] && stageNo === DAY_AT && '<b>シフト表に「臨時バイト」が増えた。</b> 1日1現場、毎日変わるぞ。') || msg;
    // 大きいボタンは、シフト表の札と同じおすすめの持ち場へ。最後の持ち場をはじめて終えたときは、休日（結末）へ
    // もう一度入った持ち場でまだ上をねらえるときと、おすすめがこの持ち場のとき、全部終えたあとは「もう一度」だけにする
    const w = run.worst, fin = ok && !cleared && stageNo === D.STAGES.length - 1, to = nextStage();
    const go = ok && !fin && to !== stageNo && (!save.rank[to] || (topRank(stageNo) && !(topRank(to) && save.chal[to]))), two = fin || go;
    openPanel('<div class="card"><span class="who">' + st.place + '</span>' + typeHtml() + '<h2>' + (ok ? '勤務終了！ 給与明細' : 'バレました。クビ！') + '</h2>' +
      '<div class="res">' + photoHtml(w) + '<div class="slip">' +
      '<div><span>映りこみ代</span><span data-n="' + Math.round(run.pay) + '">' + yen(run.pay) + '</span></div><div><span>サボり代</span><span data-n="' + sipPay + '">' + yen(sipPay) + '</span></div>' +
      '<div><span>ぴったり</span><span>' + run.perfect + '/' + run.total + '</span></div>' + (run.tutor ? '' : dexRow()) + // 連続とギリギリの数は、それが条件の店長チャレンジにだけそえる
      '<div class="sum"><span>' + (ok ? '支給' : '半額') + '</span><span data-n="' + got + '">' + yen(got) + '</span></div>' +
      (ok ? '<div class="rank' + (rank === 'S' ? ' s' : '') + '">' + rank + '</div>' : '') + '</div></div>' + (ok && !run.tutor && sLeft(stageNo) ? '<div class="aims">' + aimHtml('Sの一致率', Math.floor(avg * 100) + '/86%', avg / 0.86) + aimHtml('Sのサボり代', yen(sipPay) + '/' + yen(st.goal).slice(1), sipPay / st.goal) + '</div>' : '') +
      '<p class="boss">店長：' + msg + (isBest && had ? '（自己ベスト！）' : '') + '</p>' + ((ok && !run.tutor && chalLeft(stageNo)) || run.chal ? chalHtml(stageNo) : '') + // クビでも、この回で達成したチャレンジは見せる。はじめての勤務はチャレンジの対象外
      '<div class="row' + (two ? ' three' : '') + '"><button class="stamp" type="button" data-act="' + (fin ? 'ending' : go ? 's' + to : 'retry') + '">' + (fin ? '休日へ' : !go ? 'もう一度' : to === stageNo + 1 ? '次の持ち場へ' : '持ち場' + (to + 1) + 'へ') + '</button>' +
      (two ? '<button class="plain" type="button" data-act="retry">もう一度</button>' : '') + '<button class="plain" type="button" data-act="shift">シフト表</button></div></div>');
    if (w) { try { drawPhoto($('ph'), w); } catch (e) { /* 写真がなくても明細は読める */ } keepPhoto(w); }
    countUp(rank); if (rank === 'S') confetti();
  }
  // Sランクのときだけ、はんこに合わせて紙ふぶきがふる
  function confetti() {
    if (calm) return;
    const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('i');
      p.style.left = rnd(0, 97).toFixed(1) + '%'; p.style.background = pick(['#ffd23f', '#ff8a3c', '#35b8f5', '#86d14d', '#f36bb1']);
      p.style.animationDelay = rnd(1, 2.3).toFixed(2) + 's'; p.style.animationDuration = rnd(1.8, 3.2).toFixed(2) + 's';
      box.appendChild(p);
    }
    panel.appendChild(box);
  }

  // 写真の背景 [水面の上, 水の中]。動く写真では1回だけ作って使い回す
  function photoArt(el, w) { const q = el.width / 244; return [Sc.make(w.s, 244, 168, q), Sc.make(w.s, 244, 168, q, D.STAGES[w.s].tint)]; }
  // k：1 なら見られた瞬間、0 なら本来の正しい姿。わたさなければ、見られた瞬間の止まった写真
  function drawPhoto(el, w, k, art) {
    const x = el.getContext('2d'), PW = 244, PH = 336, s = 0.64, S = D.STAGES[w.s], q = el.width / PW, moving = k !== undefined, pics = art || photoArt(el, w), pic = pics[0], low = pics[1];
    const slip = !moving || k > 0.5, m = copy(w.m); // slip：ズレた側の顔と小道具にする
    if (moving && k !== 1) blend(m, copy(w.h), copy(w.m), k);
    x.setTransform(q, 0, 0, q, 0, 0);
    x.drawImage(pic, 0, 0, PW, PH / 2);
    x.save(); x.translate(0, PH); x.scale(1, -1); x.drawImage(low, 0, 0, PW, PH / 2); x.restore();
    x.save(); x.translate(PW / 2, PH / 2); x.scale(s, -s);
    F.draw(x, S.look, w.h, { rim: w.s > 0, eyes: 'down', mood: w.hf && w.hf !== 'normal' ? w.hf : w.acc > 0.7 ? 'normal' : 'sus', feet: S.feet, prop: w.hp }); x.restore();
    x.save(); x.translate(PW / 2, PH / 2); x.scale(s, s);
    F.draw(x, S.look, m, { halo: true, eyes: 'down', mood: !slip ? w.hf || 'normal' : w.sip ? 'sip' : w.hf && w.hf !== 'normal' ? w.mf || 'normal' : w.acc > 0.7 ? 'happy' : 'panic', feet: S.feet, badge: badge(), hat: hat(), sip: !w.sip ? 0 : moving ? clamp(k, 0, 1) : 1, mug: mug, prop: slip ? w.mp : w.hp }); x.restore();
    x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(0, PH / 2 - 1.5, PW, 3);
    if (moving) { // 水面のすぐ下の左はし。足とは重ならない
      x.fillStyle = slip ? '#d8412f' : 'rgba(43,36,64,.86)'; x.fillRect(5, PH / 2 + 6, slip ? 70 : 58, 18);
      x.font = '700 12px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(slip ? '問題の瞬間' : '本来の姿', 5 + (slip ? 35 : 29), PH / 2 + 15.5);
    }
  }

  /* ---------- 結末：はじめての休日 ---------- */
  function showEnding() {
    if (mode !== 'title') toTitle();
    openPanel('<div class="card"><h2>はじめての休日</h2><canvas id="endPic" width="640" height="720" aria-label="休日の水たまり"></canvas><p id="endCap" role="status"></p>' +
      '<div class="row"><button class="stamp" type="button" data-act="shift">シフト表へ</button><button class="plain" type="button" data-act="ending">もう一度見る</button></div></div>');
    const el = $('endPic'), cap = $('endCap'), x = el.getContext('2d'), PW = 320, PH = 360, s = 0.72, pic = Sc.make(0, PW, PH / 2, 2), low = Sc.make(0, PW, PH / 2, 2, D.STAGES[0].tint);
    const h = copy(D.REST), m = copy(D.REST), poseOf = function (i) { return i < 0 ? D.REST : D.HANDS[i]; };
    let t = 0, prev = performance.now(), n = -1, sip = 0, bits = [];
    function splash(num, cols) { for (let i = 0; i < num; i++) { const a = rnd(0, TAU), v = rnd(40, 170); bits.push({ x: PW / 2, y: PH * 0.72, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(2, 5), age: 0, col: pick(cols) }); } }
    function step(now) {
      if (!el.isConnected) return;
      requestAnimationFrame(step);
      const dt = clamp((now - prev) / 1000, 0, 0.05); prev = now; t += dt;
      while (n + 1 < D.ENDING.length && t >= D.ENDING[n + 1].t) {
        n++; const b = D.ENDING[n]; cap.textContent = b.cap; Snd.se(b.se);
        if (b.boss && !D.ENDING[n - 1].boss) splash(22, ['#fff', '#bfe9ff', '#7fd4ff']);
        if (n === D.ENDING.length - 1) splash(34, ['#ffd23f', '#ff8a3c', '#35b8f5', '#f36bb1', '#fff']);
      }
      const b = D.ENDING[Math.max(0, n)], late = t - b.t < 0.3 ? D.ENDING[Math.max(0, n - 1)] : b; // 映りこみは少しおくれて動く
      blend(h, h, poseOf(b.h), 1 - Math.exp(-dt * 10)); blend(m, m, poseOf(late.m), 1 - Math.exp(-dt * 10));
      sip = clamp(sip + (b.sip ? dt : -dt) * 5, 0, 1);
      const w = clamp(t / 1.5, 0, 1), wx = (w - 1) * 230 * s, up = copy(h), dn = copy(m);
      if (w < 1) [up, dn].forEach(function (p) { const q = Math.sin(t * 14), k = Math.cos(t * 14); p.lf = [-9 + q * 20, Math.max(0, k) * 16]; p.rf = [9 - q * 20, Math.max(0, -k) * 16]; });
      x.setTransform(2, 0, 0, 2, 0, 0);
      x.drawImage(pic, 0, 0, PW, PH / 2); x.save(); x.translate(0, PH); x.scale(1, -1); x.drawImage(low, 0, 0, PW, PH / 2); x.restore();
      const blink = t % 3.3 < 0.12;
      x.save(); x.translate(PW / 2 + wx, PH / 2); x.scale(s, -s); F.draw(x, D.MY_LOOK, up, { eyes: n > 0 ? 'down' : 'front', mood: b.hm, blink: blink, t: t }); x.restore();
      x.save(); x.translate(PW / 2 + wx, PH / 2); x.scale(s, s); F.draw(x, b.boss ? D.BOSS_LOOK : D.MY_LOOK, dn, { halo: true, eyes: n > 0 ? 'down' : 'front', mood: sip > 0.5 ? 'sip' : b.mm, blink: blink, t: t, sip: sip, mug: mug, badge: n > 1 }); x.restore();
      x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(0, PH / 2 - 1.5, PW, 3);
      bits = bits.filter(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.age < 1; });
      bits.forEach(function (p) { x.globalAlpha = 1 - p.age; x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, p.r, 0, TAU); x.fill(); }); x.globalAlpha = 1;
      const end = t - D.ENDING[D.ENDING.length - 1].t - 1.6;
      if (end > 0) {
        const k = 1 + 1.2 * Math.max(0, 1 - end * 5);
        x.save(); x.globalAlpha = Math.min(1, end * 5); x.translate(PW / 2, PH / 2); x.rotate(-0.07); x.scale(k, k);
        x.font = '900 40px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 10; x.strokeStyle = INK; x.strokeText('おしまい', 0, 0); x.fillStyle = '#ffe28a'; x.fillText('おしまい', 0, 0); x.restore();
      }
    }
    Snd.bgm(1); requestAnimationFrame(step);
  }

  /* ---------- 画面の切りかえ ---------- */
  let panelAt = 0;
  function openPanel(html) { panel.innerHTML = html; panel.hidden = false; panel.scrollTop = 0; panelAt = Date.now(); try { paintFaces(); } catch (e) { /* 似顔絵がなくても遊べる */ } moreHint(); }
  // 紙が画面より長いときだけ、ボタンの上に「つづき」のしるしを出す（下まで読んだら消える）
  function moreHint() { panel.classList.toggle('more', !panel.hidden && panel.scrollHeight - panel.clientHeight - panel.scrollTop > 12); }
  panel.addEventListener('scroll', moreHint, { passive: true });
  function closePanel() { panel.hidden = true; panel.innerHTML = ''; }
  function unlocked(i) { return i === 0 || !!save.rank[i - 1]; }
  // まだの持ち場 → Sでない持ち場 → チャレンジが残る持ち場 の順にすすめる
  // 「のんびり」ではAが最高なので、Aをとった持ち場はもうランクをすすめない
  function topRank(i) { return save.rank[i] === 'S' || (save.slow && save.rank[i] === 'A'); }
  function nextStage() {
    const n = D.STAGES.length, want = [function (i) { return !save.rank[i]; }, function (i) { return !topRank(i); },function (i) { return !save.chal[i]; }];
    for (let k = 0; k < want.length; k++) for (let i = 0; i < n; i++) if (want[k](i)) return i;
    return n - 1;
  }
  let titleAt = -1e9; // タイトルへもどった時刻（開いたときの1回目は、待たせない）
  function toTitle() {
    if (mode !== 'title' || !panel.hidden) titleAt = performance.now();
    $('go').textContent = save.rank[0] ? '持ち場' + (nextStage() + 1) + 'へ出勤' : '出勤する';
    mode = 'title'; phase = ''; run = null; ev = null; marks = null; paused = false; resumeT = 0; closePanel(); setSip(false); grabs.clear();
    title.hidden = false; hud.hidden = true; cof.hidden = true;
    says = { top: null, bot: null }; pops = []; me.mood = human.mood = 'normal'; demo.t = 0; demo.n = 0; demo.done = demo.seen = true;
    human.eyes = 'front'; human.face = me.face = 'normal'; me.prop = null; steam = []; walkSet(0); crit = null; floats = []; parts = []; shake = 0; hop = 0; coach(''); setMug();
    // はじめての勤務を終えるまでは、累計のかわりに「何をすれば勝ちか」を出す
    $('career').textContent = save.rank[0] ? '累計 ' + yen(save.total) + '　肩書き：' + career(save.total) : '目標：チラ見を' + D.STAGES[0].n + '回しのぐ。ズレ続けるとクビ！';
    $('career').className = save.rank[0] ? '' : 'goal'; $('toShift').classList.toggle('new', dayOpen());
    $('toShift').hidden = !(save.rank[0] || save.total > 0 || save.slow); // はじめての人には「出勤する」だけを見せる。シフト表のボタンは、1回働いてから出す
    Snd.bgm(null); Snd.tense(false); Snd.hype(false); Snd.groove(0);
    // 次に働く持ち場の景色とお客さまで出むかえる。暗い景色では、題名を白くする
    const to = nextStage(); title.classList.toggle('night', to > 1); setStage(to);
  }
  function showShift() {
    if (mode !== 'title') toTitle();
    Snd.bgm(null);
    const seenEnd = !!save.rank[D.STAGES.length - 1], up = D.CAREER[careerNo(save.total) + 1], otOk = !!save.rank[1], chalOn = chalCount() > 0 || save.rank.indexOf('S') >= 0; // chalOn：チャレンジの数は、Sを1つとるか、1つ達成してから見せる
    // 持ち場の一覧がなるべく1画面に入るよう、ペースは見出しの横、ほかの遊びは下にいつも見えているボタンの列にまとめる
    // ペースは、持ち場1を終えるか、1回クビになってから出す（はじめての人が、遊ぶ前にえらばなくてよいように）
    let h = '<div class="card list"><div class="head"><h2>シフト表</h2>' +
      (save.rank[0] || save.slow || fails[0] ? '<button class="pace' + (save.slow ? ' on' : '') + '" type="button" data-act="pace"><b>ペース：' + (save.slow ? 'のんびり' : 'ふつう') + '</b><small>' + (save.slow ? '時間1.3倍・ランクはAまで' : 'タップで「のんびり」に') + '</small></button>' : '') + '</div>' +
      '<p class="small">' + career(save.total) + '　累計 ' + yen(save.total) +
      (save.rank[0] && (up || chalOn) ? '<br>' + (up ? 'あと' + yen(up[0] - save.total) + 'で昇進　' : '') + (chalOn ? '店長チャレンジ ★' + chalCount() + '/' + D.CHAL.length : '') : '') + '</p>'; // 昇進は持ち場1を終えてから見せる
    dexTop = 0;
    if (save.rank[DAY_AT]) {
      const p = dayPlan(), d = save.day, done = d.no === p.no, days = done || d.no === p.no - 1 ? d.streak : 0;
      h += '<button class="shift day' + (done ? '' : ' fresh" data-tip="本日の分') + '" type="button" data-act="day">' + faceHtml(p.stage, false) + '<span><b>臨時バイト ' + p.text + '</b><small>' + D.STAGES[p.stage].place + '・' + p.gim.name + '</small></span><span class="r">' +
        (done ? '最高<br>' + yen(d.best) : days ? days + '連勤中' : '') + '</span></button>';
    }
    // まだ入れない持ち場は、すぐ次の1つだけを行で出す。その先と残業は、影絵の1行にまとめる（はじめての人の表を短くする）
    const ahead = [];
    D.STAGES.forEach(function (s, i) {
      if (i > 0 && !unlocked(i) && !unlocked(i - 1)) { ahead.push(i); return; }
      const u = unlocked(i), hint = i !== nextStage() ? '' : !save.rank[i] ? 'つぎはここ' : !topRank(i) ? save.slow ? 'Aをねらおう' : 'Sをねらおう' : !save.chal[i] ? '★が残ってる' : ''; // いま遊ぶとよい持ち場に札をつける
      h += '<button class="shift' + (hint && u ? ' now" data-tip="' + hint : '') + '" type="button" data-act="s' + i + '"' + (u ? '' : ' disabled') + '>' + faceHtml(i, !u) + '<span><b>' + (i + 1) + '. ' + (u ? s.place : '？？？') + '</b><small>' +
        (u ? s.who + (save.best[i] ? '　最高 ' + yen(save.best[i]) : '') : '前の持ち場を終えると入れる') + '</small></span><span class="r">' + (save.chal[i] ? '<i>★</i>' : '') + (save.rank[i] || '') + '</span></button>';
    });
    if (ahead.length) h += '<div class="ahead"><span>' + ahead.map(function (i) { return faceHtml(i, true); }).join('') + '</span><small>この先に、あと' + ahead.length + 'か所' + (otOk ? '' : '<br>「終わらない残業」も待っている') + '</small></div>';
    if (otOk) h += '<button class="shift ot" type="button" data-act="ot"><span class="n">∞</span><span><b>終わらない残業</b><small>' + (save.otN ? '最高 ' + save.otN + '回　' + yen(save.ot) : 'バレるまで帰れない') + '</small></span></button>';
    const tool = function (act, text, cls) { return '<button class="plain' + (cls || '') + '" type="button" data-act="' + act + '">' + text + '</button>'; };
    // ほかの遊びは、持ち場1を終えてから出す（クビになったばかりの人には、やり直す持ち場とペースだけを見せる）。図鑑とズレ写真は、中身が1つでも入ってから
    const more = !!save.rank[0];
    openPanel(h + '<div class="row tools">' + (more && Duo.open ? tool('duo', 'ふたり<br>で対決', ' vs') : '') + (more && dexOpen() ? tool('dex', '図鑑<br>' + save.dex.length + '/' + POSES.length) : '') + (more && save.album.length ?tool('album', 'ズレ写真<br>' + save.album.length + '枚') : '') +
      (seenEnd ? tool('ending', '休日を<br>見る') : '') + tool('title', 'とじる') + '</div></div>');
  }
  panel.addEventListener('click', function (e) {
    const b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (Date.now() - panelAt < 300) return;
    // 説明の紙は、どこをタップしても始まる
    if (!b) { if (mode === 'play' && phase === 'intro') { Snd.init(); begin(); } return; }
    if (b.disabled) return;
    const a = b.getAttribute('data-act'); Snd.init();
    if (a.slice(0, 4) === 'news') { showNews(a.length > 4 ? save.album[+a.slice(4)] : run && run.worst); return; }
    Snd.se('tap');
    if (a === 'begin') begin();
    else if (a === 'resume') resume();
    else if (a === 'ending') showEnding();
    else if (a === 'ot') { const again = mode === 'play'; closePanel(); openStage(0, true, again); }
    else if (a === 'day') { const again = mode === 'play'; closePanel(); openDay(again); }
    else if (a === 'retry') { closePanel(); openStage(stageNo, false, true); }
    else if (a === 'album') showAlbum();
    else if (a === 'pace') { save.slow = !save.slow; store(); showShift(); }
    else if (a === 'duo') Duo.open(Math.floor(Math.random() * D.STAGES.filter(function (s, i) { return unlocked(i); }).length), showShift); // 場所は、もう入れる持ち場の中から
    else if (a === 'dex') showDex();
    else if (a.slice(0, 3) === 'dex') { if (panel.querySelector('.dex')) dexTop = panel.scrollTop; showPose(+a.slice(3)); }
    else if (a === 'shift') showShift();
    else if (a === 'title') toTitle();
    else if (a.charAt(0) === 's') { closePanel(); openStage(+a.slice(1)); }
  });
  $('go').addEventListener('click', function () {
    Snd.init(); Snd.se('stamp'); openStage(nextStage());
  });
  function bounceGo() { const b = $('go'); b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
  $('titleCard').addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('button')) bounceGo(); }); // 説明の文字をさわった人にも、押す所を教える
  $('toShift').addEventListener('click', function () { Snd.init(); Snd.se('tap'); showShift(); });
  window.press($('quit'), function () { Snd.init(); this.blur(); if (skipEnd()) return; Snd.se('tap'); pause(); }); // もう片方の指で手足やコーヒーをさわっていても止められる
  function showMute() { const m = $('mute'); m.className = save.mute ? 'off' : ''; m.setAttribute('aria-pressed', String(save.mute)); Snd.setMute(save.mute); }
  window.press($('mute'), function () { save.mute = !save.mute; Snd.init(); showMute(); store(); this.blur(); });

  function refreshHud() {
    if (!run) return;
    const f = $('susFill'), n = Math.max(0, run.total - run.seen); f.style.width = run.sus + '%'; f.className = run.sus >= 60 ? 'hot' : '';
    $('left').textContent = ev && ev.type === 'duel' ? '最終勝負！' : run.ot ? held() + '回しのいだ' : n === 0 ? 'チラ見 終了' : n === 1 ? 'ラスト1回！' : 'チラ見 あと' + n + '回';
  }

  /* ---------- 操作 ---------- */
  function playing() { return mode === 'play' && !paused && (phase === 'ready' || phase === 'pose' || phase === 'look' || phase === 'stare' || phase === 'duel' || phase === 'away' || phase === 'warn'); }
  // ひと休みからもどった直後の「つづき、いくぞ！」の間は、しずくが止まっているので操作も受け付けない
  // 残業の移動では、次の場所に着いたあとなら、早めに手をつかんで待てる
  function canTouch() { return (playing() || (mode === 'play' && !paused && phase === 'travel' && !!ev && !!ev.sw)) && resumeT <= 0; }
  function canSip() { return canTouch() && phase !== 'ready' && phase !== 'travel' && phase !== 'look' && phase !== 'stare' && phase !== 'duel' && !(phase === 'pose' && ev.wait > 0); }
  // つづけて飲むほど高くなる（3秒で2倍）
  function sipMul() { return 1 + Math.min(1, (clock - sipStart) / 3); }
  function setSip(on) {
    cupHeld = !!on; // チラ見中に押しても、終わりしだい飲みはじめる
    on = !!on && canSip();
    if (on === sipping) return;
    if (on) { sipStart = clock; run.cup = 0; }
    else {
      if (clock - sipStart > 0.25) sipEnd = clock;
      if (run && run.cup > 60) { float('+' + yen(run.cup) + ' いただき', W / 2 + 28, H - 120,'#ffe28a'); Snd.se('bank'); }
      if (run) run.cup = 0;
    }
    sipping = on; Snd.sip(on); cof.classList.toggle('on', on);
    if (on) { run.sips++; if (run.sips % 2 === 1) say('bot', pick(D.SAY.sip), 1.2); }
  }
  function local(e) {
    const r = cv.getBoundingClientRect();
    return [(e.clientX - r.left - W / 2) / SC, (e.clientY - r.top - WY) / SC];
  }
  // 手足の見た目のまん中。足は、足首ではなく靴のまん中（足首のままだと、輪が水面をまたいでお客さまの靴に重なる）
  const SHOE = { lf: [-4, 6.5], rf: [4, 6.5] };
  function spot(p, l) { const s = SHOE[l]; return s ? [p[l][0] + s[0], p[l][1] + s[1]] : p[l]; }
  function setLimb(l, x, y) {
    if (l === 'body') { me.t.x = clamp(x, -BODY_MAX, BODY_MAX); return; }
    const side = l.charAt(0) === 'l' ? -1 : 1, foot = l.charAt(1) === 'f';
    const ax = side * (foot ? F.HPX : F.SHX), ay = foot ? F.HPY : F.SHY, R = foot ? FOOT_R : HAND_R;
    let dx = x - ax, dy = Math.max(foot ? 0 : 6, y) - ay;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    let ny = ay + dy; if (foot && ny < 9) ny = 0;
    me.t[l] = [ax + dx, ny];
  }
  cv.addEventListener('pointerdown', function (e) {
    Snd.init();
    // タイトルでは、水面をつつくたびにポーズが変わる
    // はじめての人が、ここで手を動かそうとしてさわったときのために、始めるボタンもはずませる
    if (mode === 'title') {
      if (panel.hidden) { titlePt = e.pointerId; demo.t = 0; ripple(e.clientX - cv.getBoundingClientRect().left, 0.7); Snd.se('drop'); bounceGo(); }
      return;
    }
    // クビ・クリアの演出は、少し見たあとならタップで先へ進める
    if (skipEnd()) return;
    if (!canTouch() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = local(e);
    if (p[1] < -12) {
      if (st.steam) {
        e.preventDefault(); grabs.set(e.pointerId, { l: 'wipe' }); wipe(p);
        try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 取れなくても動く */ } // マウスを画面の外ではなしても、「こすり中」のまま残らないように
      }
      else if (run.tutor && phase === 'pose') { run.upT = clock + 1.4; if (!lesson()) coach(UP_HINT, 1.4); } // 上の案内の帯に出す（足もとに出すと、自分の足がかくれる）
      return;
    }
    e.preventDefault();
    const hit = !!crit && crit.st !== 'out' && Math.hypot(crit.x + crit.side * 13 - p[0], crit.y - p[1]) < 36;
    if (hit) shoo();
    const used = Array.from(grabs.values()).map(function (g) { return g.l; });
    const ux = p[0] - me.t.x; let best = null, bd = 1e9;
    // 離れた所をタップしたときは、低い位置（または手のとどかない所）なら足、高い位置なら手を優先
    const low = p[1] < 62 || (p[1] < 100 && Math.hypot(Math.abs(ux) - F.SHX, p[1] - F.SHY) > 89.5);
    limbsOf().forEach(function (l) {
      if (used.indexOf(l) >= 0 || (phase === 'stare' && l !== ev.sl)) return; // じーっと見られている間は、追う手だけをつかむ
      const at = spot(me.t, l); let d = Math.hypot(at[0] - ux, at[1] - p[1]);
      if (st.feet && d >= 34 && (l.charAt(1) === 'f') !== low) d += 200;
      // もう合っている手足は、直接さわらないかぎり動かさない（両手が同じ側へ行くポーズで、合わせた手がまた動くのを防ぐ）
      if (d >= 34 && (phase === 'pose' || phase === 'duel') && ev.m && ev.m[l]) d += 200;
      if (d < bd) { bd = d; best = l; }
    });
    if (ev && ev.face && phase === 'pose' && !hit) {
      const d = Math.hypot(ux, p[1] - FACE_Y);
      // 顔のすぐ横に手の輪があるとき（頭かかえる など）は、近いほうを選ぶ
      const ring = ringsOn && limbsOf().some(function (l) { const at = spot(human.to, l); return used.indexOf(l) < 0 && Math.hypot(at[0] - ux, at[1] - p[1]) < Math.min(22, d); });
      if (d < 32 && d <= bd && !ring) { nextFace(); return; }
    }
    const waist = st.body && used.indexOf('body') < 0 && phase !== 'stare';
    if (waist) {
      const d = Math.hypot(ux, F.HPY + 4 - p[1]);
      if (d < 27 && d < bd) { bd = d; best = 'body'; }
    }
    // 見えている輪をタップしたら、近くの手ではなく、その輪と同じ色の手足が動く（手のまん中をさわったときは、その手をつかむ）
    let aim = null; // 輪や小道具をタップしたときの行き先。指が少しずれていても、手足はまん中へ行く
    if (ringsOn && phase !== 'stare') {
      let rd = Math.min(22, bd - 6), to = null;
      limbsOf().forEach(function (l) {
        const at = spot(human.to, l), d = Math.hypot(at[0] - ux, at[1] - p[1]);
        if (used.indexOf(l) < 0 && d < rd) { rd = d; to = l; }
      });
      if (waist && Math.hypot(human.to.x - p[0], F.HPY + 4 - p[1]) < rd) to = 'body';
      if (to) { best = to; bd = 99; aim = to === 'body' ? [human.to.x, 0] : human.to[to]; }
    }
    const fp = floatingProp(); // 小道具をタップしたら、正しい色の手がのびる
    if (fp && bd >= 24 && used.indexOf(ev.prop.l) < 0 && Math.hypot(fp[0] - ux, fp[1] - p[1]) < 32) { best = ev.prop.l; bd = 99; aim = fp; }
    if (!best || (hit && bd >= 34)) return; // 追いはらった指のすぐ下に手があれば、そのままつかめる
    const g = { l: best, ox: 0, oy: 0 };
    if (aim) { g.ox = aim[0] - (best === 'body' ? p[0] : ux); g.oy = aim[1] - p[1]; }
    else if (best === 'body') g.ox = me.t.x - p[0];
    else if (bd < 34) { g.ox = me.t[best][0] - ux; g.oy = me.t[best][1] - p[1]; }
    else if (SHOE[best]) { g.ox = -SHOE[best][0]; g.oy = -SHOE[best][1]; } // 離れた所をタップしたら、靴のまん中がそこへ行く
    grabs.set(e.pointerId, g); moveGrab(g, p); if (!judged()) Snd.se('grab');
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 取れなくても動く */ }
  });
  // はじめての人は、タイトルの絵をタップしても勤務が始まる（手を動かそうとしてさわった人を、そのまま遊びへ案内する。始め方は勤務中に教える）
  // 1回でも働いた人には、絵をつつく遊びを残す。「やめる」の2度押しで始まらないよう、タイトルに出た直後の0.5秒は受けない
  function startByArt() { if (mode === 'title' && panel.hidden && $('toShift').hidden && performance.now() - titleAt > 500) $('go').click(); }
  cv.addEventListener('click', startByArt);
  // 説明どおりに手をドラッグした人は、指が動くので click が出ない。はなした時にも始める（先に始まっていれば、あとの click は何もしない）
  let titlePt = null; // タイトルの絵をさわっている指
  cv.addEventListener('pointerup', function (e) { if (titlePt !== e.pointerId) return; titlePt = null; startByArt(); });
  cv.addEventListener('pointercancel', function (e) { if (titlePt === e.pointerId) titlePt = null; });
  // 答え合わせのあいだは、見られた瞬間の姿勢のまま止める（動かせると、判定の文字や輪と、見えている手の位置が食いちがう）
  function judged() { return phase === 'look' && !!marks; }
  // 答え合わせの終わりに、ズレていた手足が正しい場所へすべって行く。正解が動きで分かり、手が交差したまま次のお題に入らない
  // 指でつかんでいる手足は動かさない（指と手がはなれてしまうため）
  function pullBack() {
    ev.fixed = true; let moved = false;
    const held = Array.from(grabs.values()).map(function (g) { return g.l; });
    limbsOf().forEach(function (l) { if (held.indexOf(l) < 0 && limbErr(l) > 1) { if (limbErr(l) > 21) moved = true; me.t[l] = human.to[l].slice(); } });
    if (st.body && held.indexOf('body') < 0) me.t.x = human.to.x;
    if (moved) Snd.se('grab');
  }
  // 止めているあいだに動いた指は覚えておき、次のお題になったら続きから動かす
  function thaw() {
    if (judged()) return;
    grabs.forEach(function (g) { if (g.p) { const p = g.p; g.p = null; moveGrab(g, p); } });
  }
  function moveGrab(g, p) {
    if (judged()) { g.p = p; return; }
    if (g.l === 'wipe') wipe(p);
    else if (g.l === 'body') setLimb('body', p[0] + g.ox, 0);
    else { setLimb(g.l, p[0] - me.t.x + g.ox, p[1] + g.oy); touchProp(g.l); }
  }
  // 指をはなしたとき、正解のすぐ近くなら吸いつく（指で手がかくれて見えないぶんの助け）
  function letGo(id) {
    const g = grabs.get(id); if (!g) return;
    grabs.delete(id);
    if (mode === 'play' && ev && ev.type === 'away' && (phase === 'away' || phase === 'warn' || phase === 'look')) { relax(); return; }
    // 答え合わせの終わりぎわ（ほかの手足がもどったあと）にはなした手足も、正しい場所へもどす。ここでもどさないと、ズレたまま次のお題に残る
    if (mode === 'play' && judged() && ev && ev.fixed && run.sus < 100) { pullBack(); return; }
    if (mode !== 'play' || !ev || !(phase === 'pose' || (phase === 'duel' && ev.st === 'go'))) return;
    stick(g);
  }
  function stick(g) {
    if (g.l === 'wipe' || (crit && crit.st === 'bite' && crit.l === g.l)) return;
    // 動いたぶんは、つかんでいる位置にも足す（指をつけたままのとき、次に動かした瞬間に手がとばないように）
    if (g.l === 'body') { if (Math.abs(human.to.x - me.t.x) <= 18) { g.ox += human.to.x - me.t.x; me.t.x = human.to.x; } }
    else if (limbErr(g.l) <= (lesson() ? 42 : 28)) {
      const to = human.to[g.l], was = me.t[g.l]; g.ox += to[0] - was[0]; g.oy += to[1] - was[1]; me.t[g.l] = to.slice();
    }
  }
  cv.addEventListener('pointermove', function (e) {
    const g = grabs.get(e.pointerId); if (!g || !canTouch()) return;
    moveGrab(g, local(e));
  });
  window.addEventListener('pointerup', function () { Snd.init(); }); // 指をはなした時にしか音を始められない端末や、電話などで音が止まったあとのため
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
    cv.addEventListener(n, function (e) { letGo(e.pointerId); });
    cof.addEventListener(n, function () { setSip(false); });
  });
  cof.addEventListener('pointerdown', function (e) {
    e.preventDefault(); Snd.init();
    try { cof.setPointerCapture(e.pointerId); } catch (x) { /* 取れなくても動く */ }
    setSip(true);
  });
  cof.addEventListener('mousedown', function (e) { e.preventDefault(); }); // PC：コーヒーが選ばれたままだと、結果画面のEnterキーが効かなくなる
  window.addEventListener('contextmenu', function (e) { if (e.target !== $('newsImg')) e.preventDefault(); }); // 号外の画像だけは、長押し・右クリックで保存できるようにする
  window.addEventListener('keydown', function (e) {
    if (Duo.on) { if (e.code === 'Escape' && !e.repeat) Duo.back(); else if (e.code === 'KeyM' && !e.repeat) $('mute').click(); return; } // ふたりで遊んでいる間は、うしろの画面を動かさない
    if (e.code === 'Space' && playing()) { e.preventDefault(); if (!e.repeat) { Snd.init(); setSip(true); } }
    else if (e.code === 'KeyF' && !e.repeat && canTouch()) nextFace();
    else if (e.code === 'KeyM' && !e.repeat) $('mute').click();
    else if ((e.code === 'Enter' || e.code === 'Escape') && !e.repeat && !$('news').hidden) { const on = document.activeElement; if (e.code === 'Enter' && on && on.tagName === 'BUTTON' && /^news/.test(on.id)) return; e.preventDefault(); $('news').click(); } // 号外のボタンを選んでいるときは、そのボタンのほうを押す
    else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && mode === 'play') { if (paused) resume(); else pause(); }
    else if (e.code === 'Escape' && !e.repeat && mode === 'title' && !panel.hidden) toTitle(); // PC：シフト表などをEscで閉じる
    else if (e.code === 'Enter' && !e.repeat && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { // PC：Enterで大きいボタンを押す
      const b = !panel.hidden ? panel.querySelector('.stamp') : mode === 'title' ? $('go') : null; if (b) b.click();
    }
  });
  window.addEventListener('keyup', function (e) { if (e.code === 'Space') { if (mode === 'play' && panel.hidden) e.preventDefault(); setSip(false); } });
  window.addEventListener('blur', function () { setSip(false); });
  document.addEventListener('visibilitychange', function () { setSip(false); grabs.clear(); if (document.hidden) pause(); Snd.sleep(document.hidden); });
  window.addEventListener('resize', function () { layout(); moreHint(); });

  /* ---------- 更新 ---------- */
  function updateDemo(dt) {
    demo.t -= dt;
    if (!demo.done && demo.t < 2.05) { demo.done = true; me.face = human.face; if (demo.pose) me.t = copy(demo.pose); }
    // しずくが落ちる → 上の人がチラ見 → そろっていれば上下でぴょん。「チラ見」が何かを見せる
    if (!demo.seen && demo.pose && demo.t < 1.05 && demo.t > 0) { demo.seen = true; human.eyes = 'down'; ripple(W - 24, 0.6); if (!calm) jump(9); }
    if (demo.t <= 0) {
      demo.n++; demo.t = demo.n % 3 === 2 ? 2.4 : 2.9; demo.done = false; demo.seen = false; human.face = demo.n % 3 !== 2 && demo.n > 1 ? pick(D.FACES) : 'normal';
      // 2番目にすぐ「よそ見 → サボる」を見せて、どんな遊びかを伝える
      if (demo.n % 3 === 2) { demo.pose = null; human.eyes = 'back'; setHuman(D.REST, 0); demo.top = pick(st.aways); demo.bot = pick(D.SAY.sip); }
      else { demo.pose = demo.n === 1 ? D.HANDS[0] : pick(D.HANDS); human.eyes = 'front'; setHuman(demo.pose, 0); }
      ripple(W / 2, 1);
    }
  }
  function updatePlay(dt) {
    const sdt = run.wake > 0 ? dt * 0.6 : dt;
    if (run.wake > 0) run.wake = Math.max(0, run.wake - dt);
    thaw();
    if (cupHeld && !sipping && canSip()) setSip(true);
    goalA = clamp(goalA + (sipping || phase === 'away' || phase === 'warn' || clock - sipEnd < 1.3 ? dt : -dt) * 6, 0, 1);
    Snd.hype(run.wake > 0); Snd.groove(run.combo >= SHADE_AT ? 2 : run.combo >= 3 ? 1 : 0); updateCrit(sdt); updateSteam(sdt); updateProp();
    if (sipping) {
      const got = SIP_RATE * sipMul() * dt * (run.wake > 0 ? 2 : 1);
      run.sip += got; run.cup += got; Snd.sipUp(sipMul());
      if (run.wake <= 0) {
        run.coffee += 15 * dt;
        if (run.coffee >= 100) {
          run.coffee = 0; run.wake = 8; Snd.se('wake'); pop('カフェイン覚醒！', '正解が見える・給料2倍', '#ffd23f');
          burst(W / 2, WY + 120 * SC, 34, ['#ffd23f', '#fff2b8', '#ff8a3c']);
        }
      }
    }
    if (phase === 'intro' || phase === 'result') return;
    if (phase === 'pose' && ev.wait > 0) ev.wait = ev.all ? 0 : ev.wait - dt;
    else timer -= phase === 'pose' || phase === 'duel' || phase === 'away' || phase === 'warn' ? sdt : dt;
    if (phase === 'pose') {
      if (ev.alt && !ev.swapped && timer < ev.swapAt) {
        ev.swapped = true; ev.m = {}; ev.ready = false; ev.all = false; ev.told = false;
        setHuman(ev.alt, ev.x); say('top', 'と見せかけて ' + ev.alt.name, 1.5); Snd.se('warn');
        tip('feint', 'フェイント！ 新しいポーズに直せ', 1.8);
      }
      checkMatch(); teach();
      if (!lesson() && !ev.xt && ev.total - timer > 1 && timer > 0.5 && crossed()) { ev.xt = true; coach('左右の手がぎゃく！ 同じ色に合わせて', 1.6, true); }
      if (ev.tick > 0 && timer < ev.tick * 0.45) { ev.tick--; Snd.se('tick'); }
    }
    if (judged() && !ev.fixed && ev.type === 'pose' && run.sus < 100 && timer < (run.tutor ? 0.5 : 0.35)) pullBack();
    if (phase === 'stare') { updateStare(dt); return; }
    if (phase === 'duel') { updateDuel(dt); return; }
    if (phase === 'travel' && !ev.sw && timer < 1.25) arrive();
    if (phase === 'done' && (run.fire -= dt) <= 0) { // 上と下で同じ花火
      run.fire = 0.38; const fx = rnd(W * 0.15, W * 0.85), fy = rnd(60, WY * 0.7), col = pick([['#ffd23f', '#fff'], ['#ff8a3c', '#ffe28a'], ['#35b8f5', '#fff'], ['#f36bb1', '#fff']]);
      burst(fx, WY - fy, 13, col); burst(fx, WY + fy, 13, col); Snd.se('fire');
      if (!run.left && hop <= 0) jump(20);
    }
    if (phase === 'done' && !run.left && timer < 1.05) { run.left = true; walkTo(0, farX(), 1); }
    if (phase === 'over') {
      if (run.fled === 0 && timer < 2) { run.fled = 1; walkTo(0, farX(), 0.8, 'me'); Snd.se('shoo'); }
      if (run.fled === 1 && timer < 1.05) { run.fled = 2; say('top', '……映ってない！？', 1.2); }
    }
    if (timer > 0) return;
    if (phase === 'ready' || phase === 'travel') next();
    else if (phase === 'pose') lookPose();
    else if (phase === 'away') { phase = 'warn'; timer = st.warn * (run.slow ? PACE : 1); say('top', '……', timer); Snd.se('warn'); tip('warn', '来るぞ！ コーヒーから指をはなせ！', timer, true); }
    else if (phase === 'warn') {
      if (ev.seg[ev.si].real) lookGlance();
      else { ev.si++; phase = 'away'; timer = ev.seg[ev.si].d; say('top', '気のせいか', 1.2); }
    } else if (phase === 'look') { if (run.sus >= 100) over(); else if (ev.stare && !ev.stared) startStare(); else next(); }
    else if (phase === 'over') showResult(false);
    else if (phase === 'done') showResult(true);
  }
  function update(dt) {
    clock += dt;
    if (mode === 'title') updateDemo(dt); else updatePlay(dt);
    if (walk.on) {
      walk.t += dt; const k = Math.min(1, walk.t / walk.d); walk.x = lerp(walk.from, walk.to, k); if (k >= 1) walk.on = false;
      if ((walk.step -= dt) <= 0) { walk.step = 0.2; ripple(W / 2 + walk.x * SC, 0.5); }
    }
    if (coachT > 0 && (coachT -= dt) <= 0) coach('');
    if (human.k < 1) { human.k = Math.min(1, human.k + dt / 0.34); blend(human.cur, human.from, human.to, backOut(human.k)); }
    me.t.tilt = human.to.tilt;
    blend(me.cur, me.cur, me.t, 1 - Math.exp(-dt * (mode === 'title' ? 12 : judged() && ev && ev.fixed ? 14 : phase === 'away' && !grabs.size ? 11 : 26)));
    const wantSip = sipping || (mode === 'title' && !demo.pose && demo.t < 2.1 && demo.t > 0.45);
    sipK = clamp(sipK + (wantSip ? dt : -dt) * 8, 0, 1);
    if (human.moodT > 0 && (human.moodT -= dt) <= 0) human.mood = 'normal';
    if (me.moodT > 0 && (me.moodT -= dt) <= 0) me.mood = 'normal';
    updateFocus(dt); shake = Math.max(0, shake - dt * 2.6);
    if (hop > 0 && (hop = Math.max(0, hop - dt / 0.42)) === 0) { ripple(W / 2 + human.cur.x * SC, 0.9); if (mode === 'play') Snd.se('land'); }
    function age(a, life) { for (let i = a.length - 1; i >= 0; i--) { a[i].age += dt; if (a[i].age > (life || a[i].life)) a.splice(i, 1); } }
    age(links, 0.45); age(ripples, 1.5); age(pops, 0); age(floats, 1.1); age(parts, 0);
    parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt; });
    const full = crowded();
    ['top', 'bot'].forEach(function (k) { const s = says[k]; if (s && ((s.age += dt) > s.t || (full && s.chat))) says[k] = null; });
    if (run) {
      const total = run.pay + run.sip; $('pay').classList.toggle('up', total - shownPay > 4); // 稼いでいる間は、金額が少し大きくなる
      shownPay = Math.abs(total - shownPay) < 1 ? total : lerp(shownPay, total, Math.min(1, dt * 10));
      const txt = yen(shownPay); if ($('pay').textContent !== txt) $('pay').textContent = txt;
      const wake = run.wake > 0; cupIn.style.setProperty('--p', (wake ? run.wake / 8 * 100 : run.coffee).toFixed(1) + '%');
      cof.classList.toggle('wake', wake); const hot = phase === 'pose' && timer < hotT(), set = phase === 'pose' && ev && ev.all && !hot;
      cof.classList.toggle('chance', (phase === 'away' || set) && !sipping);
      cof.classList.toggle('danger', sipping && (hot || phase === 'warn'));
      const lab = phase === 'done' ? 'おつかれさま！' : phase === 'over' ? 'もう飲めない…' : phase === 'ready' || phase === 'travel' ? '出勤中…' : phase === 'pose' && ev.wait > 0 ? 'まず手を合わせよう' : phase === 'warn' ? '来るぞ！はなせ' : phase === 'stare' || phase === 'duel' ? '今はムリ！' : sipping && hot ? '落ちる！はなせ' : set && !sipping ? 'そろった！長押し' : sipping ? 'サボり中…' : phase === 'away' ? '今だ！長押し' : wake ? '覚醒中！' : '長押しでサボる';
      if ($('coffeeText').textContent !== lab) $('coffeeText').textContent = lab;
    }
  }

  /* ---------- 描画 ---------- */
  function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function bubble(s, x, y, dark, max) {
    c.font = '700 14px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'middle';
    const w = Math.min(max || W - 60, c.measureText(s.text).width + 22), k = Math.min(1, s.age * 9);
    c.save(); c.translate(x, y); c.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
    rr(0, -15, w, 30, 12); c.fillStyle = dark ? INK : '#fff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = dark ? '#fff' : INK; c.stroke();
    c.fillStyle = dark ? '#fff' : INK; c.fillText(s.text, 11, 1, w - 20); c.restore();
  }
  // 自分の吹き出しは、コーヒーの左の空いた所に出す（手足の輪とは重ならない高さ）。それでも手が近いときは透かす
  function bubbleMe() {
    const x = 8, y = H - 90, max = Math.max(60, W / 2 - 56), s = says.bot;
    c.font = '700 14px ' + FONT; const right = x + Math.min(max, c.measureText(s.text).width + 22); // 実際の吹き出しの右はし（短いセリフまで透かさない）
    const close = LIMBS.some(function (l) { const p = posOf(me.cur, l); return p[0] - 31 < right && p[1] + 31 > y - 15; });
    c.save(); if (close) c.globalAlpha = 0.4;
    bubble(s, x, y, true, max); c.restore();
  }
  // 息をする動きのぶんの伸び縮み。人物と、その上に重ねる輪・手袋で同じ値を使う（別々だと手袋のふちが二重に見える）
  function breathK() { return 1 + Math.sin(clock * 2.4) * 0.007; }
  function posOf(p, l) {
    if (l === 'prop') l = ev && ev.prop ? ev.prop.l : 'rh';
    const y = WY + hopY(), sy = SC * breathK();
    if (l === 'face') return [W / 2 + p.x * SC, y + FACE_Y * sy];
    if (l === 'body') return [W / 2 + p.x * SC, y + (F.HPY + 4) * sy];
    const q = spot(p, l); return [W / 2 + (p.x + q[0]) * SC, y + q[1] * sy];
  }

  // 正解の輪の位置。手足は自分の体を基準にする（体と手足の、どちらから合わせてもよいように）
  let ringsOn = false;
  function goalOf(l) { const p = posOf(human.to, l); if (l !== 'body') p[0] += (me.cur.x - human.to.x) * SC; return p; }

  // 上の人の手足の、画面での位置（水面をはさんで、下の自分と上下が逆）
  function topOf(l) { const p = posOf(human.cur, l); return [p[0], 2 * WY - p[1]]; }
  // 手足が合った瞬間、上の人の同じ色の手足と光の線でつながる（人物のうしろに、0.45秒だけ）
  let links = [];
  function link(l) { if (LIMBS.indexOf(l) >= 0 && links.length < 12) links.push({ l: l, age: 0 }); }
  function drawLinks() {
    if (mode !== 'play') return;
    links.forEach(function (n) {
      const a = topOf(n.l), b = posOf(me.cur, n.l), k = clamp(n.age / 0.45, 0, 1), g = calm ? 1 : Math.min(1, n.age / 0.12); // g：水面から上下へのびる度合い
      const x = (a[0] + b[0]) / 2, p = [lerp(x, a[0], g), lerp(WY, a[1], g)], q = [lerp(x, b[0], g), lerp(WY, b[1], g)];
      c.save(); c.setLineDash([]); c.lineCap = 'round'; c.globalAlpha = 0.85 * (1 - k);
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]);
      c.strokeStyle = '#fff'; c.lineWidth = 16 - 8 * k; c.stroke(); c.strokeStyle = D.COL[n.l]; c.lineWidth = 8 - 5 * k; c.stroke();
      c.restore();
    });
  }
  // 上の人のどの手足を見ればよいかの輪。ズレた答え合わせのあいだと、はじめての勤務の最初の3回に出す
  function drawTopRing() {
    if (mode !== 'play' || !ev) return;
    const ls = phase === 'look' && marks ? limbsOf().filter(function (l) { return marks[l] <= 0.8; })
      : phase === 'pose' && lesson() && ev.m && !ev.all && human.k >= 1 ? [guideHand()] : [];
    ls.forEach(function (l) {
      // ななめ4か所だけの細い弧（カメラのピント枠の形）で、動かさない。下の「行き先の輪」（太い線）と同じ見た目だと上も操作する場所に見え、細かい点線だと歯車に見えるため
      const a = topOf(l), r = Math.max(20, 17 * SC + 4), half = 0.42; // half：弧1本の、まん中からはしまでの角度
      c.setLineDash([]);
      [['#fff', 6.5, 0.05], [INK, 5, 0.02], [D.COL[l], 2.4, -0.04]].forEach(function (s) { // 白と濃い色は少し長くして、弧のはしにもふちをつける
        c.strokeStyle = s[0]; c.lineWidth = s[1];
        for (let i = 0; i < 4; i++) { const m = TAU * (i + 0.5) / 4, w = half + s[2]; c.beginPath(); c.arc(a[0], a[1], r, m - w, m + w); c.stroke(); }
      });
    });
  }

  // 歩いているあいだだけ、足をばたばたさせて横にずらす
  function walked(p, isMe) {
    if ((!walk.on && !walk.x) || (walk.who === 'me' && !isMe)) return p;
    const q = copy(p); q.x += walk.x;
    if (walk.on && !(st.body && !st.feet)) {
      const s = Math.sin(clock * 15), k = Math.cos(clock * 15);
      q.lf = [-9 + s * 20, Math.max(0, k) * 16]; q.rf = [9 - s * 20, Math.max(0, -k) * 16];
    }
    return q;
  }

  // 左右の手が逆のときの矢印のふくらみ。いつも同じ向きにふくらませ、2本を「入れかえ」の形にする。顔の上を通るときは、さらによける
  function bendOf(a, b) {
    const f = posOf(me.cur, 'face'), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), base = 76 * SC, R = 44 * SC;
    if (d < 1) return base;
    const fx = f[0] - a[0], fy = f[1] - a[1], t = (fx * dx + fy * dy) / (d * d), s = (fy * dx - fx * dy) / d; // t：顔が線のどのあたりか s：線から顔までの距離（正はふくらむ側）
    const k = clamp((Math.min(t, 1 - t) - 0.08) / 0.14, 0, 1), q = 2 * t * (1 - t); // 線のはしに近いほど、よける量をへらす（急に形が変わらないように）
    if (k <= 0 || base * q <= s - R) return base;
    return clamp((s + R) / q * k, base, 165 * SC);
  }
  // 手から輪までの線（点線・ふつうの矢印・指のマーク）のふくらみ。顔・胴・コーヒー・画面の外をなるべく通らない曲がり方を選ぶ
  // 手を動かしているとちゅうで曲がる向きが変わっても、なめらかに移す。1コマの中では同じ値を返す
  const routes = {};
  function routeOf(l, a, b) {
    const r = routes[l], old = r ? clock - r.at : -1;
    if (old === 0) return r.v * SC;
    const moved = !!r && Math.hypot(b[0] - r.goal[0], b[1] - r.goal[1]) > 24 * SC; // お題が変わって輪が別の場所へ移ったら、前の曲がり方を引きずらず、すぐ新しい道にする
    const fresh = old < 0 || old > 0.3 || moved, d = Math.hypot(b[0] - a[0], b[1] - a[1]), ox = W / 2 + me.cur.x * SC;
    const on = l === 'lh' ? 'rh' : 'lh', other = posOf(me.cur, on), set = !!ev && !!ev.m && !!ev.m[on]; // もう片方の手袋。すぐ横を通ると、その手から出ている線に見える
    const clear = set ? 30 + 11.5 * SC : 27 * SC; // もう合っている手袋からは30px以上はなす（正解の手をかくして、どちらを動かすのか迷わせないため）
    let best = 0, low = 1e9;
    for (let v = -160; v <= 160; v += 20) {
      const m = bendAt(a, b, v * SC); let cost = Math.abs(v) / 160 * 1.5 + (fresh ? 0 : Math.abs(v - r.to) / 160 * 0.5);
      for (let i = 2; i <= 12; i++) { // 線の両はしは手と輪なので、見なくてよい
        const t = i / 14, u = 1 - t, X = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], Y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
        const x = (X - ox) / SC, y = (Y - WY) / SC, f = Math.hypot(x, y - FACE_Y);
        if (f < 44) cost += 1 + (44 - f) / 44 * 2;
        if (y > 80 && y < 156 && Math.abs(x) < 27 + (y - 80) * 0.08) cost += 0.8;
        if (Math.hypot(X - other[0], Y - other[1]) < clear) cost += set ? 2 : 0.7;
        if (y < 8 || X < 10 || X > W - 10) cost += 2;
        if (Math.hypot(X - W / 2, Y - (H - 65)) < 48) cost += 1.5;
      }
      if (cost < low) { low = cost; best = v; }
    }
    const want = best * clamp((d / SC - 40) / 50, 0, 1), v = fresh ? want : lerp(r.v, want, 1 - Math.exp(-old * 12)); // 輪に近づくほど、まっすぐにもどす
    routes[l] = { v: v, to: best, at: clock, goal: [b[0], b[1]] };
    return v * SC;
  }
  // 曲線の、曲げる点（2次曲線の制御点。線そのものは、この半分だけふくらむ）
  function bendAt(a, b, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return [(a[0] + b[0]) / 2 - dy / d * bend, (a[1] + b[1]) / 2 + dx / d * bend];
  }

  // 答え合わせの矢印。手袋のふちから正しい場所の輪のふちまで引き、手袋も輪の中もかくさない
  const RIM = 30; // 答え合わせの輪の、いちばん外のふちの半径
  // 少しだけのズレの矢印。どこに置いても、先はかならず輪のまん中を向く。輪へくり返し動かす　R：輪の外がわの半径
  // 手袋と輪の間があいていれば、その線の上（on）。せまいときは、輪のまわりのななめ（角度）か、手袋のうしろ（back）
  // 顔・胴・腕・手袋・コーヒー・右下の札に重なりにくい所を選ぶ
  const nudges = {};
  function nudge(l, a, b, d, R) {
    if (d < 4 || ev.fixed) return; // 手足がすべって正しい場所へ行くあいだは、その動きを見せる
    const ox = W / 2 + me.cur.x * SC, mitt = 13 * SC, gap = d - R - mitt, base = Math.atan2(a[1] - b[1], a[0] - b[0]); // base：輪から見た手袋の向き
    // [名前, 輪から見た角度, 輪のまん中からの距離, 大きさ]
    const list = [45, -45, 70, -70, 100, -100].map(function (n) { return [n, n * Math.PI / 180, R + 28, 1]; }).concat([['back', 0, d + mitt + 26, 1]]);
    if (gap >= 30) list.push(['on', 0, R + gap / 2, clamp((gap - 1) / 45, 0.66, 1)]);
    const seg = function (x, y, p, q) { // 点から線 p-q までの距離
      const dx = q[0] - p[0], dy = q[1] - p[1], k = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(p[0] + dx * k - x, p[1] + dy * k - y);
    };
    const arms = [['lh', -1], ['rh', 1]].map(function (h) {
      const e = F.elbow(me.cur[h[0]], h[1]), at = function (x, y) { return [ox + x * SC, WY + y * SC]; };
      return [at(h[1] * F.SHX, F.SHY - 3), at(e[0], e[1]), posOf(me.cur, h[0])];
    });
    const old = nudges[l], cost = function (n) {
      let v = n[0] === 'on' ? -2 : n[0] === 'back' ? 0.3 + d / 60 : Math.abs(n[1]) * 0.6;
      if (old && old.i === run.i && old.at === n[0]) v -= 0.6; // とちゅうで別の場所へとばないように
      [-15, 0, 15].forEach(function (k) { // k：矢印の先（-15）・まん中・うしろ
        const r = n[2] + k * n[3], x = b[0] + Math.cos(base + n[1]) * r, y = b[1] + Math.sin(base + n[1]) * r, bx = (x - ox) / SC, by = (y - WY) / SC;
        if (n[0] !== 'on' && Math.hypot(x - a[0], y - a[1]) < mitt + (k < 0 ? 8 : 16)) v += 1.5; // 動かす手袋そのもの
        if (Math.hypot(bx, by - FACE_Y) < 34 + 14 / SC) v += 2;
        if (by > 78 && by < 158 && Math.abs(bx) < 24 + 10 / SC) v += 1;
        arms.forEach(function (n) { if (Math.min(seg(x, y, n[0], n[1]), seg(x, y, n[1], n[2])) < 12 + 9 * SC) v += 0.8; });
        limbsOf().forEach(function (o) {
          if (o === l) return;
          const h = posOf(me.cur, o), g = goalOf(o);
          if (Math.hypot(h[0] - x, h[1] - y) < 26 + 11 * SC) v += 1.5;
          if ((marks ? marks[o] <= 0.8 : !ev.m[o]) && Math.hypot(g[0] - x, g[1] - y) < RIM + 14) v += 2;
        });
        if (x < 18 || x > W - 18) v += 5;
        if (y < WY + 16) v += 3;
        if (Math.hypot(x - W / 2, y - (H - 65)) < 54 || (x > W / 2 + 40 && y > H - 98)) v += 4;
      });
      return v;
    };
    let spotN = list[0], low = 1e9;
    list.forEach(function (n) { const v = cost(n); if (v < low) { low = v; spotN = n; } });
    nudges[l] = { i: run.i, at: spotN[0] };
    // 答え合わせで、矢印が輪の横や向こう側に出るときは、手袋と輪の間に小さな丸を置く（長い矢印の出どころと同じ形。どの手がその輪へ行くのかをつなぐ）
    if (marks && spotN[0] !== 'on' && gap >= 12) {
      const n = gap >= 24 ? 2 : 1;
      for (let i = 1; i <= n; i++) {
        const k = (mitt + gap * i / (n + 1)) / d, x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k);
        c.beginPath(); c.arc(x, y, 4.4, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fillStyle = D.COL[l]; c.fill();
      }
    }
    const go = calm ? 0 : (Math.abs(Math.sin(clock * 6)) * 9 - 4) * (spotN[0] === 'on' ? 0.4 : 1), ang = base + spotN[1], far = spotN[2] - go;
    c.save(); c.translate(b[0] + Math.cos(ang) * far, b[1] + Math.sin(ang) * far); c.rotate(ang + Math.PI); c.scale(spotN[3], spotN[3]); c.setLineDash([]); c.lineJoin = 'round';
    c.beginPath(); [[-18, -5], [0, -5], [0, -12], [18, 0], [0, 12], [0, 5], [-18, 5]].forEach(function (n) { c.lineTo(n[0], n[1]); }); c.closePath();
    c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = D.COL[l]; c.fill(); c.restore();
  }
  function arrow(l, a, b, col, bend) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), s = 13 * SC, gap = d - RIM - s; // gap：手袋のふちから輪のふちまでのすき間
    if (gap < 30) { nudge(l, a, b, d, RIM); return; } // 線を引くほどのすき間がないとき
    const tail = RIM + 13, cut = d > 110; // cut：長い矢印は切れ切れの線にして、体の前を通っても腕や棒に見えないようにする
    const m = bendAt(a, b, bend);
    const da = Math.hypot(m[0] - a[0], m[1] - a[1]), db = Math.hypot(b[0] - m[0], b[1] - m[1]);
    const ux = (b[0] - m[0]) / db, uy = (b[1] - m[1]) / db, at = function (k, w) { return [b[0] - ux * k - uy * w, b[1] - uy * k + ux * w]; };
    const p = [a[0] + (m[0] - a[0]) / da * s, a[1] + (m[1] - a[1]) / da * s], q = at(RIM + 9, 0), h = [at(tail, 9), at(RIM, 0), at(tail, -9)];
    // 長い矢印は、行き先に近い半分だけを描く（手袋のまわりと胴の前をあけて、見られた瞬間の自分のポーズを読めるようにする）
    const t0 = cut ? 0.5 : 0, mix = function (u, v) { return [lerp(u[0], v[0], t0), lerp(u[1], v[1], t0)]; }, m2 = mix(m, q), from = bend ? mix(mix(p, m), m2) : mix(p, q);
    const body = function (col2, w, dash, off) {
      c.beginPath(); c.moveTo(from[0], from[1]); if (bend) c.quadraticCurveTo(m2[0], m2[1], q[0], q[1]); else c.lineTo(q[0], q[1]);
      c.setLineDash(cut ? dash : []); c.lineDashOffset = off; c.strokeStyle = col2; c.lineWidth = w; c.stroke(); c.setLineDash([]);
    };
    c.save(); c.setLineDash([]); c.lineJoin = 'round'; c.lineCap = 'butt';
    // あけた前半には、小さな丸を3つだけ置く（矢印が胴の横から急に始まると、どの手から出たのか分からないため）
    if (cut && !ev.fixed) [0.13, 0.26, 0.39].forEach(function (t) {
      const u = 1 - t, x = u * u * p[0] + 2 * u * t * m[0] + t * t * q[0], y = u * u * p[1] + 2 * u * t * m[1] + t * t * q[1];
      c.beginPath(); c.arc(x, y, 4.4, 0, TAU); c.fillStyle = INK; c.fill(); c.beginPath(); c.arc(x, y, 2.6, 0, TAU); c.fillStyle = col; c.fill();
    });
    body(INK, 9, [13, 5], 1.5);
    c.beginPath(); h.forEach(function (n) { c.lineTo(n[0], n[1]); }); c.closePath(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = col; c.fill();
    body(col, 4.5, [10, 8], 0);
    c.restore();
  }
  // 腕が交差しても両方の手袋が見えるよう、いちばん上に描き直す。2つが重なりそうなときは、白いふちをはさむ
  function drawMitt(l) {
    if (l !== 'lh' && l !== 'rh') return;
    const a = posOf(me.cur, l), o = posOf(me.cur, l === 'lh' ? 'rh' : 'lh');
    c.setLineDash([]); c.beginPath(); c.arc(a[0], a[1], 11.5 * SC, 0, TAU);
    if (Math.hypot(a[0] - o[0], a[1] - o[1]) < 32 * SC) { c.strokeStyle = '#fff'; c.lineWidth = 9 * SC; c.stroke(); }
    c.fillStyle = D.COL[l]; c.fill(); c.strokeStyle = INK; c.lineWidth = 3 * SC; c.stroke();
  }

  function drawGuides() {
    ringsOn = false;
    if (mode !== 'play' || !ev || !playing()) return;
    const active = limbsOf().concat(st.body ? ['body'] : []);
    // 持ち場1と2をはじめて終えるまでは、輪がなくなったあとも、時間が半分ほどすぎると助け舟の輪が出る（run.late）
    const ghost = (phase === 'pose' && (ev.no < st.guide || ev.lead || run.help || run.wake > 0 || timer < ev.total * run.late)) || (phase === 'duel' && ev.st === 'go' && (run.wake > 0 || run.help)); // run.help：「輪が出つづけるぞ」と言った回は、最終勝負でも出す
    ringsOn = ghost;
    const lost = phase === 'look' && !!marks && !!ev.prop && !!ev.fp && !me.prop; // 拾わずにチラ見された小道具は、判定のあいだ赤い輪で見せる
    const fp = lost ? ev.fp : floatingProp();
    if (fp) {
      const x = W / 2 + (me.t.x + fp[0]) * SC, y = WY + fp[1] * SC, r = 31 * SC + Math.sin(clock * 9) * 2, col = lost ? '#ff5b4a' : D.COL[ev.prop.l], word = lost ? 'これ！' : '拾え！';
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.strokeStyle = col; c.lineWidth = 4; c.setLineDash([9, 6]); c.stroke(); c.setLineDash([]);
      c.save(); c.translate(x, y); c.rotate(Math.sin(clock * 3) * 0.25); c.scale(SC * 0.72, SC * 0.72); c.translate(0, -24); window.Prop.draw(c, ev.prop.kind, clock); c.restore();
      c.font = '900 14px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK;
      c.strokeText(word, x, y + r + 11); c.fillStyle = '#fff'; c.fillText(word, x, y + r + 11);
    }
    if (ev.face && (phase === 'pose' || phase === 'look')) {
      const f = posOf(me.cur, 'face'), same = me.face === human.face, r = 38 * SC + (same ? 0 : Math.sin(clock * 9) * 2.5);
      c.strokeStyle = same ? '#b9ff8a' : phase === 'look' ? '#ff5b4a' : '#ffd23f'; c.lineWidth = 4; c.setLineDash(same ? [] : [9, 6]); c.beginPath(); c.arc(f[0], f[1], r, 0, TAU); c.stroke(); c.setLineDash([]);
      if (!same && phase === 'pose') {
        c.font = '900 14px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = INK;
        c.strokeText('顔をタップ', f[0], f[1] + 50 * SC); c.fillStyle = '#ffd23f'; c.fillText('顔をタップ', f[0], f[1] + 50 * SC);
      }
    }
    // 答え合わせの矢印は手足と同じ色。先にまとめて描き、手袋と輪をその上に重ねる
    const swap = phase === 'look' && !!marks && crossed();
    if (phase === 'look' && marks) active.forEach(function (l) { if (marks[l] > 0.8) return; const a = posOf(me.cur, l), b = goalOf(l); arrow(l, a, b, D.COL[l], l.charAt(1) !== 'h' ? 0 : swap ? bendOf(a, b) : routeOf(l, a, b)); });
    const solo = ghost && !marks && tangled() ? guideHand() : ''; // 交差中は、線を1本だけ出す
    let nextTag = null; // あとで動かす手の輪につける「つぎ」の札。点線や輪を全部描いたあとに出す
    const close = ghost ? nearLimb() : ''; // 太い矢印を出す手足
    active.forEach(function (l) {
      const a = posOf(me.cur, l), b = goalOf(l), wait = !!solo && l !== solo && l.charAt(1) === 'h'; // wait：あとで動かす手
      // hint：太い矢印を出す手足。手袋の輪・点線・広がる輪は出さず、「矢印と行き先の輪」だけにする
      // rush：そのうち、しずくが赤いとき。赤い光は、行き先の輪だけにつける
      const hint = !!close && l === close, rush = hint && timer < hotT() && !(ev.wait > 0);
      if (phase === 'stare' && l === ev.sl) {
        const easy = !save.rank[stageNo] || !!run.day || run.help || run.wake > 0;
        c.strokeStyle = ev.hit ? '#b9ff8a' : '#ff5b4a'; c.lineWidth = 5; c.beginPath(); c.arc(a[0], a[1], Math.max(24, 17 * SC + 7) + Math.sin(clock * 12) * 2, 0, TAU); c.stroke();
        // 追いかける先の輪。ふだんの行き先の輪と同じ色と形（白い点線だけだと、氷や明るい水の上で見えない）。追いついている間は、手の緑の輪だけにする
        if (easy && !ev.hit) [['rgba(255,255,255,.9)', 11], [INK, 8], [D.COL[l], 5]].forEach(function (s) { c.beginPath(); c.arc(b[0], b[1], 17, 0, TAU); c.strokeStyle = s[0]; c.lineWidth = s[1]; c.stroke(); });
      }
      const col = D.COL[l], ring = function (p, r, col2, w) { c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.strokeStyle = col2; c.lineWidth = w; c.stroke(); };
      c.setLineDash([]);
      if (phase === 'look' && marks && marks[l] > 0.8) { // 合っていた手足は、手足そのものを緑の輪でかこむ
        if (sipK < 0.3) { const r = Math.max(20, 17 * SC + 3); ring(a, r, INK, 8); ring(a, r, '#b9ff8a', 4.5); }
      } else if (phase === 'look' && marks) { // ズレていた手足は、どの色の行き先だったかを見せる
        // 濃い下地と、白・濃い色の太いふち。胴・脚・ネクタイのどの色と重なっても、同じくらい目立つ
        c.beginPath(); c.arc(b[0], b[1], 22.5, 0, TAU); c.fillStyle = 'rgba(43,36,64,.6)'; c.fill();
        ring(b, 22.5, '#fff', 15); ring(b, 22.5, INK, 11.5); ring(b, 22.5, col, 7);
        // 輪の意味を文字でも伝える。手袋や靴が近くて文字が欠けるときは出さない
        if (LIMBS.every(function (h) { const p = posOf(me.cur, h); return Math.hypot(p[0] - b[0], p[1] - b[1]) > 30; })) {
          c.font = '900 12px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('ココ', b[0], b[1] + 0.5, 26);
        }
      } else if (wait && ghost && !(ev.m && ev.m[l])) { // あとで動かす手の輪。手袋の下にかくれるときは、手袋を外からかこむ大きさまで広げて、行き先の色が見えるようにする
        const gap = Math.min.apply(null, ['lh', 'rh'].map(function (h) { const p = posOf(me.cur, h); return Math.hypot(p[0] - b[0], p[1] - b[1]); }));
        const wide = clamp((46 * SC - gap) / (16 * SC), 0, 1), r = lerp(17, 17 * SC + 16, wide);
        c.globalAlpha = 0.6 + 0.35 * wide;
        ring(b, r, '#fff', 8.5); ring(b, r, INK, 6.5); ring(b, r, col, 3.8); c.globalAlpha = 1;
        nextTag = { at: b, r: r, col: col };
      } else if (ghost && !wait && !(ev.m && ev.m[l])) { // 行き先の輪。もう合った手足には出さない（緑の輪だけにして、手袋のまわりをすっきり見せる）
        // つかんだ手が近づくほど、輪が少しふくらんで「ここ！」とむかえる
        let pull = 0; if (!calm) grabs.forEach(function (g) { if (g.l === l) pull = clamp(1 - (Math.hypot(a[0] - b[0], a[1] - b[1]) - 20) / 60, 0, 1); });
        const r = 17 + 5 * pull;
        if (!hint) { c.setLineDash([6, 5]); c.lineDashOffset = -clock * 22; trail(a, b, l.charAt(1) === 'h' ? routeOf(l, a, b) : 0, col); c.setLineDash([]); } // 点線を先に描き、輪をその上に重ねる
        c.beginPath(); c.arc(b[0], b[1], r, 0, TAU);
        c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); // 白い下地。ズボンや夜の水の上でも、輪の色がくすまない
        c.globalAlpha = 0.3; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
        ring(b, r, 'rgba(255,255,255,.9)', 11); ring(b, r, INK, 8); ring(b, r, col, 5); // ズボンや胴と重なっても、行き先が一目で分かるように
        if (rush) ring(b, r + 9 + (calm ? 0 : Math.sin(clock * 26) * 1.5), '#ff5b4a', 5);
        else if (!calm && !hint) { const w = clock * 0.9 % 1; c.globalAlpha = 0.8 * (1 - w); ring(b, r + 6 + 11 * w, '#fff', 2.5); c.globalAlpha = 1; } // 外へ広がる輪で呼ぶ（輪の上に点線を重ねると、歯車に見えるため）
      }
      if (phase === 'pose' || phase === 'ready' || phase === 'duel') {
        let held = false; grabs.forEach(function (g) { if (g.l === l) held = true; });
        if (sipK > 0.3 && l !== 'body' && l.charAt(1) === 'h') return;
        const fit = phase !== 'ready' && ev.m && ev.m[l];
        const late = phase === 'pose' && !fit && !wait && timer < hotT() && !(ev.wait > 0); // 落ちる直前、まだズレている手足だけ赤く光る（片手ずつ案内しているときは、先に動かす手だけ）
        const call = !fit && !late && !held && clock < run.upT; // 上の人をさわった直後は、動かせる手（下の自分）を黄色い輪で呼ぶ
        c.strokeStyle = fit ? '#b9ff8a' : late ? '#ff5b4a' : held ? '#fff' : call ? '#ffd23f' : 'rgba(255,255,255,.65)'; c.lineWidth = late || call ? 5 : held || fit ? 4 : 2.5;
        const base = l === 'body' ? 18 : Math.max(18, 17 * SC + 3); // 手の白いふちどりより外側に出す
        // 正解の輪がすぐ横にあるときは、さわっていない手足の白い輪を出さない（輪が2つ重なって、どちらが行き先か分かりにくいため）
        const plain = hint || (ghost && !fit && !late && !held && !call && Math.hypot(a[0] - b[0], a[1] - b[1]) < base + 30);
        if (!plain) { c.beginPath(); c.arc(a[0], a[1], (held ? base + 6 : base) + (late ? 2 + Math.sin(clock * 26) * 2.5 : call ? 4 + (calm ? 0 : Math.sin(clock * 14) * 3) : held || fit ? 0 : Math.sin(clock * 5) * 1.5), 0, TAU); c.stroke(); }
        if (l === 'body') {
          c.fillStyle = D.COL.body; c.beginPath(); c.arc(a[0], a[1], 12, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
          c.beginPath(); c.moveTo(a[0] - 3, a[1] - 5); c.lineTo(a[0] - 8, a[1]); c.lineTo(a[0] - 3, a[1] + 5); c.moveTo(a[0] + 3, a[1] - 5); c.lineTo(a[0] + 8, a[1]); c.lineTo(a[0] + 3, a[1] + 5); c.stroke();
        }
      }
    });
    if (close) { const a = posOf(me.cur, close), b = goalOf(close); nudge(close, a, b, Math.hypot(b[0] - a[0], b[1] - a[1]), 24); }
    if (sipK <= 0) { drawMitt('lh'); drawMitt('rh'); } // 輪と点線を全部描いたあとで手袋を重ねる（手がかくれないように）
    if (nextTag) {
      const q = tagSpot(nextTag.at, nextTag.r + 6, goalOf(solo)), x = q[0], y = q[1];
      rr(x - 18, y - 10, 36, 20, 8); c.fillStyle = INK; c.fill(); c.strokeStyle = nextTag.col; c.lineWidth = 2.5; c.stroke();
      c.font = '900 13px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('つぎ', x, y + 1, 30);
    }
  }
  // 「つぎ」の札の置き場所。輪の上・下・左・右のうち、手袋・先に合わせる輪・コーヒーにかぶらない所。どこも空いていれば上
  // 前の場所を少しひいきして、手を動かしている間に札が行ったり来たりしないようにする
  let tagSide = 0;
  function tagSpot(at, d, ring) {
    const busy = [posOf(me.cur, 'lh'), posOf(me.cur, 'rh'), ring], list = [[0, -d], [0, d], [-d - 8, 0], [d + 8, 0]].map(function (o) { return [clamp(at[0] + o[0], 22, W - 22), at[1] + o[1]]; });
    let best = -1e9, side = 0;
    list.forEach(function (p, i) {
      let v = 46; busy.forEach(function (b) { v = Math.min(v, Math.hypot((b[0] - p[0]) * 0.75, b[1] - p[1])); }); // 札は横長なので、横の近さをきびしめに見る
      if (Math.hypot(p[0] - W / 2, p[1] - (H - 65)) < 56) v -= 60;
      v += (i === tagSide ? 6 : 0) - i;
      if (v > best) { best = v; side = i; }
    });
    tagSide = side; return list[side];
  }
  // 手から輪までの点線。輪のふちで止めて、輪の中をすっきり見せる。スープや氷など、手袋と近い色の水でも見えるように、濃いふちをつける
  function trail(a, b, bend, col) {
    const m = bendAt(a, b, bend), len = Math.hypot(m[0] - a[0], m[1] - a[1]) + Math.hypot(b[0] - m[0], b[1] - m[1]), k = 1 - 23 / Math.max(1, len);
    if (k < 0.2) return; // すぐ近くなら、輪だけで分かる
    const mid = function (p, q) { return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; }, p = mid(a, m), e = mid(p, mid(m, b));
    c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(p[0], p[1], e[0], e[1]);
    c.strokeStyle = 'rgba(43,36,64,.45)'; c.lineWidth = 6.5; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.5; c.stroke();
    if (len < 70) return;
    // 線の先に、輪を指す矢じり。体の前を回る長い線でも、どちらの端が行き先か分かるように
    const dx = e[0] - p[0], dy = e[1] - p[1], dq = Math.hypot(dx, dy) || 1, ux = dx / dq, uy = dy / dq;
    c.save(); c.setLineDash([]); c.lineJoin = 'round'; c.beginPath(); c.moveTo(e[0], e[1]);
    c.lineTo(e[0] - ux * 14 - uy * 8.5, e[1] - uy * 14 + ux * 8.5); c.lineTo(e[0] - ux * 14 + uy * 8.5, e[1] - uy * 14 - ux * 8.5); c.closePath();
    c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = col; c.fill(); c.restore();
  }

  // はじめての勤務の最初の3回、手がズレたまま指をはなしていると、指のマークが手から同じ色の輪まで動いてお手本を見せる
  function drawFinger() {
    if (mode !== 'play' || phase !== 'pose' || !lesson() || ev.all || grabs.size || sipping) return;
    if (!(ev.wait > 0) && (ev.total - timer < 0.6 || timer < hotT())) return; // 2回目からは、お客さまが動き終わってから出す。しずくが赤い間は、赤い輪と案内の帯だけにする
    const l = guideHand(), a = posOf(me.cur, l), b = goalOf(l), t = (clock % 1.7) / 1.7;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 80 * SC) return; // 輪が近いときは、点線と輪だけで分かる。指まで出すと、手袋・輪・腕と重なってごちゃつく（2問目の動き91では、まだ出る）
    const k = clamp((t - 0.15) / 0.55, 0, 1), q = k * k * (3 - 2 * k), m = bendAt(a, b, routeOf(l, a, b)); // 点線と同じ道を通る
    // 手のひらが胴・顔・もう片方の手袋にかぶらない向きを選ぶ（自分のポーズが読めなくなるため）
    const flip = fingerFlip(l, a, b, m); if (fingerWay.hit) return; // どう曲げても、もう合っている手袋にかぶるときは、点線と輪だけにする
    const on = function (i) { return lerp(lerp(a[i], m[i], q), lerp(m[i], b[i], q), q); }, x = on(0), y = on(1);
    // 出る時と消える時は、すけさせずに大きさで見せる（半透明だと、何かの部品に見えるため）
    const size = calm ? 1 : clamp(Math.min(t, 1 - t) * 12, 0, 1); if (size < 0.05) return;
    c.save();
    // 動かす手と同じ色の丸。手袋のまわりには別の輪があるので、手からはなれてから出し、行き先の輪の近くで消す
    if (Math.hypot(x - a[0], y - a[1]) > 30 && Math.hypot(x - b[0], y - b[1]) > 26) { c.beginPath(); c.arc(x, y, 12 * SC, 0, TAU); c.globalAlpha = 0.75; c.fillStyle = D.COL[l]; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); } // すけた手袋。輪の形だと、行き先の輪がもう1つあるように見えるため
    // 指先を少し下へずらして、動かす手袋の色が見えるようにする
    // コーヒーの真上では、指を横へねかせる（コーヒーの裏にかくれて、何を指しているか分からなくなるため）
    // 上へ動かすお手本でも横へねかせる（立てたままだと、手のひらの部分が、動かす手袋の上にかぶるため）
    const lie = fingerLie(x, y, a, b, flip), room = flip < 0 ? x : W - x;
    const fit = lerp(1, clamp((room - 17) / 61, 0.72, 1), lie); // 横にねた手は、指先から約75pxのびる。画面のはしで手首が切れるときは、入る大きさまで小さくする
    c.translate(x + (5 + 9 * lie) * flip, y + 10 - 6 * lie); c.scale(flip, 1); c.rotate(-0.35 - 1.25 * lie); c.scale(0.92 * size * fit, 0.92 * size * fit); c.lineJoin = 'round'; c.lineCap = 'round'; c.setLineDash([]);
    const cuff = function () { rr(0, 51, 27, 11, 4); };
    cuff(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.stroke(); handPath(); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3; cuff(); c.fillStyle = '#fff'; c.fill(); c.stroke();
    handPath(); c.fillStyle = '#ffd23f'; c.fill(); c.stroke(); // 黄色。白だと、自分の白いそでと見分けにくい
    c.lineWidth = 2.4; c.beginPath(); c.moveTo(5, 23); c.lineTo(5, 34); c.moveTo(13.5, 24); c.lineTo(13.5, 34); c.moveTo(21.5, 26); c.lineTo(21.5, 35); c.stroke(); // 握った指の分かれ目
    c.fillStyle = '#fff3c4'; c.beginPath(); c.ellipse(0, 2, 2.4, 3.6, 0, 0, TAU); c.fill(); c.restore(); // つめ
  }
  // 指のマークを横にねかせる度合い（0〜1）
  function fingerLie(x, y, a, b, flip) {
    return Math.max(clamp((y + 62 - (H - 106)) / 36, 0, 1) * clamp((88 - Math.abs(x - W / 2)) / 30, 0, 1), clamp((a[1] - b[1]) / 40, 0, 1) * clamp(((flip < 0 ? x : W - x) - 20) / 40, 0, 1));
  }
  // 指のマークの左右の向き（1：手のひらが右、-1：左）。通り道の全体で、かぶる物が少ないほうを選ぶ
  // 1回のお手本の間は変えない（とちゅうで裏返ると、目ざわりなため）
  // hit：もう合っている手袋の30px以内を通るか、手のひらがその上にかぶる
  let fingerWay = { key: '', flip: 1, hit: false };
  function fingerFlip(l, a, b, m) {
    const o = l === 'lh' ? 'rh' : 'lh', set = !!ev.m[o]; let hit = false;
    const key = [l, run.i, Math.floor(clock / 1.7), Math.round(me.t[l][0]), Math.round(me.t[l][1]), set, Math.round(routes[l].v / 40)].join(); // 道が曲がりなおしたら、選び直す
    if (fingerWay.key === key) return fingerWay.flip;
    const mitt = posOf(me.cur, o), e = F.elbow(me.cur[o], o === 'lh' ? -1 : 1), ox = W / 2 + me.cur.x * SC;
    const fore = [(mitt[0] + ox + e[0] * SC) / 2, (mitt[1] + WY + e[1] * SC) / 2]; // もう片方の腕の、ひじから先のまん中
    const cost = function (flip) {
      let v = 0; hit = false;
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, u = 1 - t, x = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1];
        const lie = fingerLie(x, y, a, b, flip), r = -0.35 - 1.25 * lie, cs = Math.cos(r), sn = Math.sin(r);
        if (set && Math.hypot(x - mitt[0], y - mitt[1]) < 30 + 11.5 * SC) hit = true;
        [[8, 26], [11, 42], [13, 57]].forEach(function (q) { // 手のひらの上・まん中・そで口
          const X = x + (5 + 9 * lie + (q[0] * cs - q[1] * sn) * 0.92) * flip, Y = y + 10 - 6 * lie + (q[0] * sn + q[1] * cs) * 0.92, bx = (X - ox) / SC, by = (Y - WY) / SC;
          if (Math.hypot(X - mitt[0], Y - mitt[1]) < 14 + 13 * SC) { v += set ? 9 : 1.5; if (set) hit = true; }
          if (Math.hypot(X - fore[0], Y - fore[1]) < 14 + 10 * SC) v += 0.7;
          if (Math.hypot(bx, by - FACE_Y) < 44) v += 1;
          if (by > 76 && by < 156 && Math.abs(bx) < 38) v += 0.8;
          if (X < 12 || X > W - 12) v += 2;
        });
      }
      return v;
    };
    const left = cost(-1), hitL = hit, right = cost(1); // hit は、cost を呼ぶたびに入れかわる
    fingerWay = left < right ? { key: key, flip: -1, hit: hitL } : { key: key, flip: 1, hit: hit };
    return fingerWay.flip;
  }
  // 人さし指だけをのばした手の形。指先は (0,-4)。右に握った3本の指の段、左に親指。横にねても手と分かるように、段と親指をはっきり出す
  function handPath() {
    c.beginPath(); c.moveTo(-5, 31); c.lineTo(-5, 1); c.arc(0, 1, 5, Math.PI, 0); c.lineTo(5, 21);
    c.quadraticCurveTo(5.5, 16.5, 9.3, 16.5); c.quadraticCurveTo(13.5, 16.5, 13.5, 22);
    c.quadraticCurveTo(14, 19, 17.5, 19); c.quadraticCurveTo(21.5, 19, 21.5, 25);
    c.quadraticCurveTo(22, 22.5, 25, 22.5); c.quadraticCurveTo(28.5, 22.5, 28.5, 28);
    c.lineTo(28.5, 40); c.quadraticCurveTo(28.5, 52, 18, 52); c.lineTo(6, 52); c.quadraticCurveTo(-1, 52, -5, 46);
    c.lineTo(-15, 32); c.quadraticCurveTo(-18, 27, -14, 25); c.quadraticCurveTo(-11, 23.5, -8, 27); c.closePath();
  }

  function demoLook() { return mode === 'title' && !!demo.pose && demo.n > 0 && demo.seen; }
  // タイトルの実演：右でしずくが落ち、落ちた瞬間に「チラ見！」と出る
  function drawDemoDrop() {
    if (!panel.hidden || !demo.pose || !demo.n) return;
    const x = W - 24, p = clamp((2.7 - demo.t) / 1.65, 0, 1), hot = demo.t < 1.6;
    if (!demo.seen) { dropRing(x, p, hot); if (demo.t < 2.7) dropShape(x, lerp(WY - 125, WY - 6, p), hot); return; }
    const k = Math.min(1, (1.05 - demo.t) * 8), s = 1.4 - 0.4 * k;
    c.save(); c.globalAlpha = clamp(demo.t * 5, 0, 1); c.translate(W - 54, WY - 34); c.scale(s, s); c.rotate(-0.06);
    c.font = '900 21px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK;
    c.strokeText('チラ見！', 0, 0); c.fillStyle = '#ffe28a'; c.fillText('チラ見！', 0, 0); c.restore();
  }
  function drawDrop() {
    if (mode === 'title') { drawDemoDrop(); return; }
    if (mode !== 'play' || phase !== 'pose') return;
    const x = W - 24, y0 = 104, p = clamp(1 - timer / ev.total, 0, 1), y = lerp(y0, WY - 6, p), hot = timer < hotT();
    dropRing(x, p, hot); dropShape(x, y, hot);
    // しずくの名前。すぐ上について、いっしょに落ちる。地の色やふちの箱はつけない（音のボタンの下で、もう1つのボタンに見えるため）
    const word = ev.wait > 0 ? '待機中' : ev.fin ? 'ラスト' : 'チラ見';
    c.font = '900 12px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = INK;
    c.strokeText(word, x, y - 32, 42); c.fillStyle = '#fff'; c.fillText(word, x, y - 32, 42);
  }
  // しずくの真下の水面にできる小さな波紋。落ちる時が近いほど大きくなり、直前は赤くなる（下の自分を見ていても残り時間が分かる）
  function dropRing(x, p, hot) {
    const r = 6 + 14 * p + (hot && !calm ? Math.sin(clock * 20) * 1.5 : 0);
    c.save(); c.setLineDash([]);
    [1, 0.5].forEach(function (k) {
      c.beginPath(); c.ellipse(x, WY + 12, r * k, r * k * 0.32, 0, 0, TAU);
      if (hot) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; c.stroke(); }
      c.strokeStyle = hot ? '#ff5b4a' : 'rgba(255,255,255,.8)'; c.lineWidth = hot ? 3 : 2; c.stroke();
    });
    c.restore();
  }
  function dropShape(x, y, hot) {
    const r = hot ? 11 + Math.sin(clock * 30) * 1.5 : 10;
    c.save(); c.translate(x, y);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.setLineDash([2, 8]); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, Math.abs(WY - y)); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.moveTo(0, -r * 2); c.quadraticCurveTo(r * 0.3, -r * 1.1, r * 0.87, -r * 0.5); c.arc(0, 0, r, -0.52, Math.PI + 0.52); c.quadraticCurveTo(-r * 0.3, -r * 1.1, 0, -r * 2); c.closePath();
    c.fillStyle = hot ? '#ff5b4a' : '#4cc3ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(-3.5, -1, 2.4, 0, TAU); c.fill(); c.restore();
  }

  // 下のすみ：左にSランクまでのサボり代、右に連続ボーナス
  function drawStatus() {
    if (!run || !playing()) return;
    const w = Math.min(112, W / 2 - 84), y = H - 72;
    c.textBaseline = 'middle';
    if (goalOn()) { // Sをねらう段階（その持ち場を1回終えたあと）の、サボれる時だけ出す
      c.save(); c.globalAlpha = goalA;
      const k = clamp(run.sip / st.goal, 0, 1), full = k >= 1;
      rr(8, y, w, 42, 10); c.fillStyle = 'rgba(43,36,64,.8)'; c.fill();
      c.textAlign = 'left'; c.font = '700 11px ' + FONT; c.fillStyle = '#fff'; c.fillText(full ? 'サボり目標たっせい' : 'Sまでサボり', 16, y + 12, w - 16);
      c.font = '900 13px ' + FONT; c.fillStyle = full ? '#b9ff8a' : '#ffe28a'; c.fillText(full ? yen(run.sip) : 'あと' + yen(st.goal - run.sip), 16, y + 26, w - 16);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(16, y + 35, w - 16, 3); c.fillStyle = full ? '#b9ff8a' : '#ffd23f'; c.fillRect(16, y + 35, (w - 16) * k, 3); c.restore();
    }
    if (run.combo > 1) {
      const x = W - 8 - w, b = 1 + Math.min(10, run.combo - 1) * 0.15;
      rr(x, y, w, 42, 10); c.fillStyle = run.combo >= 5 ? '#d8412f' : 'rgba(43,36,64,.8)'; c.fill();
      c.textAlign = 'center'; c.fillStyle = '#ffe28a'; c.font = '900 17px ' + FONT; c.fillText(run.combo + '連続', x + w / 2, y + 15, w - 10);
      c.fillStyle = '#fff'; c.font = '700 11px ' + FONT; c.fillText('給料 ×' + b.toFixed(2), x + w / 2, y + 32, w - 10);
    }
  }

  // 判定の札。コーヒーの右の空いた所に出す（人物は H-106 より上にいるので重ならない）
  function drawVerdict(p, a, slide) { // slide：出はじめに、下からすべりこませる量
    const rows = (p.sub ? p.sub.split(/[・、]/) : []).concat(p.more || []), w = Math.min(130, W / 2 - 62), h = 32 + rows.length * 17, x = W - 8 - w, y = H - 14 - h; // 下のはしに寄せる（高く置くと、手を高く上げるお題で「ココ」の輪の下半分がかくれる）。幅は、コーヒーの下の文字にかぶらない大きさ
    c.save(); c.globalAlpha = a;
    if (slide) c.translate(0, slide); // 大きさは変えない（大きくすると、左のコーヒーの文字にかぶさる）
    rr(x, y, w, h, 10); c.fillStyle = 'rgba(30,24,48,.9)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = p.col; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // 長い言葉は、横だけつぶさずに、文字ごと小さくする
    const put = function (t, weight, size, yy) {
      c.font = weight + ' ' + size + 'px ' + FONT; const k = (w - 12) / Math.max(1, c.measureText(t).width);
      if (k < 1) c.font = weight + ' ' + Math.max(10, size * k).toFixed(1) + 'px ' + FONT;
      c.fillText(t, x + w / 2, yy, w - 12);
    };
    c.fillStyle = p.col; put(p.text, 900, 18, y + 17);
    c.fillStyle = '#fff'; rows.forEach(function (r, i) { put(r, 700, 13, y + 36 + i * 17); });
    c.restore();
  }

  // チラ見した瞬間、お客さまの頭の横に「？」などのしるしを出す。手や腕と重ならない所を選ぶ
  function drawReact() {
    const p = pops[0];
    if (mode !== 'play' || phase !== 'look' || !p || !p.mark) return;
    const far = function (q, a, b) { // 点 q から線 a-b までの距離
      const dx = b[0] - a[0], dy = b[1] - a[1], k = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      return Math.hypot(a[0] + dx * k - q[0], a[1] + dy * k - q[1]);
    };
    if (!p.at) { // 1回だけ決めて、とちゅうで動かさない
      const segs = [];
      [['lh', -1], ['rh', 1]].forEach(function (h) { const to = human.to[h[0]], e = F.elbow(to, h[1]); segs.push([[h[1] * F.SHX, F.SHY - 3], e], [e, to]); });
      let best = -1;
      [[52, 218], [-52, 218], [90, 196], [-90, 196], [96, 128], [-96, 128]].some(function (q) {
        const d = segs.reduce(function (m, s) { return Math.min(m, far(q, s[0], s[1])); }, 999);
        if (d > best) { best = d; p.at = q; }
        return d > 38;
      });
    }
    const k = Math.min(1, p.age * 6), s = (k < 1 ? backOut(k) : 1) * clamp((p.life - p.age) * 5, 0, 1), size = Math.round(clamp(33 * SC, 24, 40));
    if (s <= 0.02) return;
    c.save(); c.translate(clamp(W / 2 + (human.cur.x + p.at[0]) * SC, 28, W - 28), WY - hopY() - p.at[1] * SC); c.scale(s, s); c.rotate((p.at[0] > 0 ? 0.16 : -0.16) + (calm ? 0 : Math.sin(p.age * 14) * 0.07));
    c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = '#fff'; c.lineWidth = 12; c.strokeText(p.mark, 0, 0); c.strokeStyle = INK; c.lineWidth = 7; c.strokeText(p.mark, 0, 0); c.fillStyle = p.col; c.fillText(p.mark, 0, 0); c.restore();
  }

  // 飲んでいるあいだ、まだ手に入れていない金額をカップの上に出す
  function drawCup() {
    if (!sipping || !run || run.cup < 4) return;
    const hot = phase === 'warn' || (phase === 'pose' && timer < hotT()), m = sipMul(), x = W / 2 - 34 + (hot ? Math.sin(clock * 50) * 2.5 : 0), y = H - 120, t = '+' + yen(run.cup);
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK;
    c.font = '900 ' + Math.round(18 + m * 3) + 'px ' + FONT; c.lineWidth = 6; const w = c.measureText(t).width;
    c.strokeText(t, x, y); c.fillStyle = hot ? '#ff7a66' : '#ffe28a'; c.fillText(t, x, y);
    c.font = '700 13px ' + FONT; c.lineWidth = 5; c.strokeText('×' + m.toFixed(1), x + w + 5, y + 2); c.fillStyle = '#fff'; c.fillText('×' + m.toFixed(1), x + w + 5, y + 2);
  }

  function draw(dt) {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const sx = shake > 0 && !calm ? Math.sin(clock * 70) * 7 * shake : 0;
    c.save(); c.translate(sx, 0);
    c.save(); c.translate(W / 2, WY); c.scale(1 + focus, 1 + focus); c.translate(-W / 2, -WY); // ここから寄りの対象（文字は寄らない）
    if (bg) {
      c.drawImage(bg, -8, WY - BH, W + 16, BH);
      drawWater();
    }
    Sc.drawAmb(c, W, WY, dt, clock);
    // 視線の光。人物の服や髪の色がにごらないよう、人物のうしろに、上下同じ形で描く
    if (((phase === 'look' || phase === 'stare') && mode === 'play') || demoLook()) {
      const hx = W / 2 + human.cur.x * SC, g = (phase === 'stare' ? 0.32 + Math.sin(clock * 6) * 0.07 : 0.44) * clamp((mode === 'title' ? demo.t : timer) * 3, 0, 1);
      c.fillStyle = 'rgba(255,240,150,' + g + ')'; c.beginPath(); c.moveTo(hx, WY - 187 * SC); c.lineTo(hx + 104 * SC, WY); c.lineTo(hx, WY + 187 * SC); c.lineTo(hx - 104 * SC, WY); c.closePath(); c.fill();
    }
    drawLinks();
    const feet = mode === 'play' && st.feet, blink = clock % 3.7 < 0.12, propOn = mode === 'play' && ev && ev.prop && (phase === 'pose' || phase === 'look');
    let hm = human.mood; if (hm === 'normal') hm = human.face !== 'normal' ? human.face : run && run.sus >= 60 ? 'sus' : 'normal';
    // 自分の顔にも、いまの出来が出る：そろうとにっこり、ズレたまましずくが赤くなるとあせる（顔マネのときは、マネの顔のまま）
    let own = me.face;
    if (mode === 'play' && ev && ev.m && !ev.face) {
      if (phase === 'pose') own = ev.all ? 'happy' : timer < hotT() && !(ev.wait > 0) ? 'panic' : own;
      else if (phase === 'look' && marks && run.combo > 0) own = 'happy';
    }
    const mm = sipK > 0.5 && me.mood !== 'panic' ? 'sip' : me.mood === 'normal' ? own : me.mood;
    // しずくが落ちる直前、お客さまの目がだんだん水面へ下がる（チラ見の前ぶれ）
    const gaze = mode === 'play' && phase === 'pose' && !(ev.wait > 0) ? clamp(1 - timer / hotT(), 0, 1) * 0.7 : 0;
    const sway = phase === 'warn' ? Math.sin(clock * 34) * 0.05 : 0;
    human.cur.tilt += sway;
    const breath = SC * breathK(); // 上下でそろって息をする
    const shade = mode === 'play' && !!run && run.combo >= SHADE_AT && phase !== 'over' && !(ev && ev.face);
    const hy = hopY();
    c.save(); c.translate(W / 2, WY - hy); c.scale(SC, -breath); F.draw(c, st.look, walked(human.cur, false), { rim: stageNo > 0, eyes: human.eyes, gaze: gaze, mood: hm, feet: feet, blink: blink, t: clock, prop: propOn ? ev.prop : null }); c.restore();
    human.cur.tilt -= sway;
    c.save(); c.translate(W / 2, WY + hy); c.scale(SC, breath);
    if (phase === 'pose' && tangled()) me.front = guideHand(); // 交差中、胴の前を通す腕は、先に動かす手のほう
    F.draw(c, st.look, walked(me.cur, true), { halo: true, front: me.front, eyes: 'down', shade: shade, mood: mm, feet: feet, badge: badge(), hat: hat(), sip: sipK, mug: mug, blink: clock % 3.1 < 0.12, t: clock, prop: propOn && me.prop ? { l: me.prop, kind: ev.prop.kind } : null }); c.restore();
    // 水のゆらぎ
    c.strokeStyle = 'rgba(255,255,255,.17)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 11; i++) {
      const y = WY + 16 + i * i * 4.6; if (y > H) break;
      const x = ((i * 137 + clock * (i % 2 ? 9 : -7)) % (W + 120) + W + 120) % (W + 120) - 60, l = 26 + i * 5;
      c.moveTo(x - l, y); c.quadraticCurveTo(x, y + Math.sin(clock * 2 + i) * 4, x + l, y);
    }
    c.stroke();
    // 水面
    c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.moveTo(-10, WY - 1);
    for (let x = -10; x <= W + 10; x += 13) c.lineTo(x, WY - 1.5 + Math.sin(x * 0.05 + clock * 2.5) * 1.2);
    for (let x = W + 10; x >= -10; x -= 13) c.lineTo(x, WY + 2.5 + Math.sin(x * 0.06 - clock * 2) * 1.4);
    c.closePath(); c.fill();
    ripples.forEach(function (r) {
      const k = r.age / 1.5; c.strokeStyle = 'rgba(255,255,255,' + (0.8 * (1 - k)) + ')'; c.lineWidth = 2.5;
      for (let n = 0; n < 2; n++) { const q = Math.max(0, k - n * 0.15); c.beginPath(); c.ellipse(r.x, WY, 130 * r.p * q, 19 * r.p * q, 0, 0, TAU); c.stroke(); }
    });
    drawDuel(); drawTopRing(); drawGuides(); drawSteam(); drawReact();
    if (crit) {
      const bx = W / 2 + crit.x * SC, by = WY + crit.y * SC;
      c.save(); c.translate(bx, by); c.scale(SC, SC); if (crit.hit) c.rotate(crit.t * crit.side * 9);
      window.Critter.draw(c, crit.kind, crit.st === 'out' ? crit.side : -crit.side, clock, crit.st === 'bite'); c.restore();
      if (crit.st !== 'out') {
        const cx = clamp(bx + crit.side * 15 * SC, 26, W - 26);
        c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.arc(cx, by, 34 * SC + Math.sin(clock * 10) * 2, 0, TAU); c.stroke(); c.setLineDash([]);
        c.font = '900 13px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5;
        // ふだんは輪の下。コーヒーの裏にかくれる高さ（てっぺん！など）のときは、輪の外側の横に出す
        const under = by + 46 * SC > H - 112 && Math.abs(cx - W / 2) < 66;
        const lx = under ? clamp(cx + crit.side * (34 * SC + 32), 32, W - 32) : cx, ly = under ? by : by + 46 * SC;
        c.strokeText('タップ！', lx, ly); c.fillStyle = '#ffd23f'; c.fillText('タップ！', lx, ly);
      }
    }
    drawDrop(); drawFinger();
    parts.forEach(function (p) { c.globalAlpha = Math.max(0, 1 - p.age / p.life); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); });
    c.globalAlpha = 1; c.restore();
    if (mode === 'title' && panel.hidden && demo.n && !demo.pose) {
      const bx = Math.min(W / 2 + 46 * SC, W - 178);
      if (demo.t < 2.3) bubble({ text: demo.top, age: 2.3 - demo.t }, bx, WY - 229 * SC, false);
      if (demo.t < 1.9 && demo.t > 0.35) bubble({ text: demo.bot, age: 1.9 - demo.t }, bx, WY + 229 * SC, true);
    }
    if (run && run.wake > 0) {
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62);
      g.addColorStop(0, 'rgba(255,200,0,0)'); g.addColorStop(1, 'rgba(255,190,0,' + (0.42 + Math.sin(clock * 9) * 0.1) + ')');
      c.fillStyle = g; c.fillRect(-10, 0, W + 20, H);
    } else if (run && run.sus >= 70 && playing()) { // クビ寸前は、画面のふちが赤くなる
      const g = c.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.64);
      g.addColorStop(0, 'rgba(216,65,47,0)'); g.addColorStop(1, 'rgba(216,65,47,' + (0.4 + Math.sin(clock * 7) * 0.14) + ')');
      c.fillStyle = g; c.fillRect(-10, 0, W + 20, H);
    }
    if (mode === 'play') {
      drawStatus(); drawCup();
      floats.forEach(function (f) {
        c.save(); c.globalAlpha = Math.min(1, (1.1 - f.age) * 3); c.font = '900 17px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.strokeStyle = INK; c.lineWidth = 6; c.strokeText(f.text, f.x, f.y - f.age * 26); c.fillStyle = f.col; c.fillText(f.text, f.x, f.y - f.age * 26); c.restore();
      });
      if (says.top && coachT <= 0) bubble(says.top, 10, 71, false); // 幅360の画面で、頭の上にのばした手にかぶらない高さ。案内が出ているあいだは、案内だけを見せる
      if (says.bot && (coachT <= 0 || (phase === 'look' && !lesson()))) bubbleMe(); // 判定の瞬間の言いわけは、上の案内と重ならないので出す。はじめての勤務の最初の3回だけは、案内・輪・右下の札に集中できるよう出さない
      pops.forEach(function (p) {
        if (p.side) { const z = Math.min(1, p.age * 7); drawVerdict(p, Math.min(1, z + 0.3) * clamp((p.life - p.age) * 5, 0, 1), calm ? 0 : 34 * (1 - backOut(z))); return; }
        // そのほかの判定の文字は、0.4秒だけまんなかに出してから右下の札に縮む
        // 2連続からの「ぴったり」は、右下に連続ボーナスの札が出ているので、縮まずに消える
        const stay = !!run && run.combo > 1, t = p.age - (stay ? 0.7 : 0.4), go = !p.band ? 0 : calm ? (t > 0 ? 1 : 0) : clamp(t / 0.16, 0, 1);
        const k = Math.min(1, p.age * 7), s = (k < 1 ? 1.5 - 0.5 * k : 1) * (stay ? 1 : 1 - 0.5 * go), fade = clamp((p.life - p.age) * 5, 0, 1);
        if (go > 0 && !stay) drawVerdict(p, go * fade);
        if (go >= 1) return;
        const mv = stay ? 0 : go;
        c.save(); c.globalAlpha = Math.min(fade, k + 0.2, 1) * (1 - go); c.translate(lerp(W / 2, W * 0.8, mv), lerp(WY - 3 - p.up, H - 52, mv)); c.scale(s, s); c.rotate(-0.04);
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK;
        if (p.sub && p.band) { // 帯は大きい文字より先に描き、文字のふちにかぶせない
          c.font = '700 17px ' + FONT; const bw = Math.min(W - 24, c.measureText(p.sub).width) + 22;
          rr(-bw / 2, 10, bw, 27, 13); c.fillStyle = 'rgba(30,24,48,.84)'; c.fill();
          c.fillStyle = '#fff'; c.fillText(p.sub, 0, 24.5, W - 24);
        }
        c.font = '900 36px ' + FONT; c.lineWidth = 9; c.strokeText(p.text, 0, -8, W - 24); c.fillStyle = p.col; c.fillText(p.text, 0, -8, W - 24);
        if (p.sub && !p.band) { c.font = '700 16px ' + FONT; c.lineWidth = 6; c.strokeText(p.sub, 0, 22, W - 24); c.fillStyle = '#fff'; c.fillText(p.sub, 0, 22, W - 24); }
        c.restore();
      });
      if (resumeT > 0) {
        c.fillStyle = 'rgba(20,42,58,' + (0.5 * Math.min(1, resumeT / 0.5)) + ')'; c.fillRect(-10, 0, W + 20, H);
        c.font = '900 34px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = INK;
        c.strokeText('つづき、いくぞ！', W / 2, WY - 4, W - 24); c.fillStyle = '#ffe28a'; c.fillText('つづき、いくぞ！', W / 2, WY - 4, W - 24);
      }
    }
    c.restore();
  }

  let last = 0, warned = false, errs = 0, boot = $('boot'); // boot：最初の1枚を描くまでの影絵
  // ブラウザのタブに出る小さな絵。水の中の、さかさまの自分の顔
  function tabIcon() {
    try {
      const el = document.createElement('canvas'), x = el.getContext('2d'), s = 0.72; el.width = el.height = 64;
      x.beginPath(); x.arc(32, 32, 32, 0, TAU); x.fillStyle = '#4f86a8'; x.fill(); x.clip();
      x.translate(32, 34 - FACE_Y * s); x.scale(s, s); F.draw(x, D.STAGES[0].look, copy(D.REST), { halo: true, eyes: 'down', mood: 'happy' });
      document.querySelector('link[rel="icon"]').href = el.toDataURL('image/png');
    } catch (e) { /* 絵がなくても遊べる */ }
  }
  function note(e) { if (!warned) { warned = true; console.warn('処理をとばしました', e); } }
  // 思わぬエラーが続いても止まったままにしない。勤務中は次のお題へ、それ以外はシフト表へもどす
  function rescue() {
    errs = 0;
    if (mode !== 'play') return;
    try {
      grabs.clear(); setSip(false); crit = null; steam = [];
      if (phase !== 'result' && phase !== 'over' && phase !== 'done') next(); else showShift();
    } catch (e) { note(e); try { toTitle(); } catch (x) { note(x); } }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (Duo.on) { last = now; return; } // 「ふたりで映りっこ」の間は休む
    const dt = clamp((now - last) / 1000, 0, 0.05), live = !paused && resumeT <= 0; watchSpeed(now - last); last = now;
    if (live) {
      try { update(dt); errs = 0; }
      catch (e) { note(e); if (++errs > 20 || (mode === 'play' && phase === 'result' && panel.hidden)) rescue(); }
    } else if (!paused) resumeT -= dt;
    if (sideDue && --sideDue === 0) { try { drawSides(); } catch (e) { $('side').hidden = true; /* 余白の絵がなくても遊べる */ } }
    try { draw(live ? dt : 0); if (boot) { boot.remove(); boot = null; tabIcon(); } } catch (e) { note(e); cv.width = Math.round(W * DPR); /* 描きかけの設定を消す */ }
  }

  showMute(); toTitle(); requestAnimationFrame(frame);
})();
