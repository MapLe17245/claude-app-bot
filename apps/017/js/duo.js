// ふたりで映りっこ：1台のスマホをはさんで、向かい合わせで遊ぶ対決
// ふつうの勤務（game.js）とは別の画面・別の操作で動く。開いている間、game.js は休む
window.Duo = (function () {
  'use strict';
  const D = window.DATA, F = window.Figure, Sc = window.Scene, Snd = window.Snd;
  const TAU = Math.PI * 2, INK = '#2b2440', FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI",Meiryo,sans-serif';
  const HAND_R = 90, ROUNDS = 6, STOP = 1.25, PAPER = 155; // PAPER：開始前の説明の紙の、水面から遠いほうのはし
  const $ = function (id) { return document.getElementById(id); };
  const box = $('duo'), cv = $('duoCv'), c = cv.getContext('2d'), bar = $('duoBar'), go = $('duoGo'), quit = $('duoQuit');
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const copy = function (p) { return { lh: p.lh.slice(), rh: p.rh.slice(), lf: p.lf.slice(), rf: p.rf.slice(), x: 0, tilt: 0 }; };
  const api = { on: false, open: open, close: close, back: back };
  let calm = false; try { calm = window.matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { /* そのまま動かす */ }
  const SHOW = [0, 7, 14, 15, 4]; // 開始前のお手本のポーズ（HANDS の番号）。手が説明の紙にかくれない、高い形だけ

  let W = 390, H = 780, WY = 390, SC = 1, DPR = 1, stage = 0, bg = null, bgW = null, onClose = null;
  let phase = 'intro', timer = 0, clock = 0, last = 0, round = 0, tick = 0, score = [0, 0], res = null, hop = 0, bits = [], warned = false;
  // 0：画面の上の人　1：画面の下の人
  const men = [{ t: copy(D.REST), cur: copy(D.REST) }, { t: copy(D.REST), cur: copy(D.REST) }];
  const grabs = new Map();
  let touched = [false, false], showT = 0, showN = 0, askT = 0, askAt = 0, barAt = 0; // touched：その側の人が、もう手を動かしたことがあるか　askT：「もう一度で中断」を出している残り時間
  function orig() { return round % 2; } // 本人役。はじめは上の人（下の人は、いつもの勤務と同じ映り役）
  function canMove(side) { return phase === 'intro' || phase === 'move' || (phase === 'stop' && side !== orig()); } // 開始前も、ためしに動かせる

  // 下のボタン（はじめる・もどる）。出ている間は、同じ高さの × を出さない
  function setBar(on) { bar.hidden = !on; quit.hidden = on; barAt = performance.now(); ask(false); }
  // × は2段階。向かい合って指を4本使うので、1回さわっただけでは終わらせない
  function ask(on) {
    askT = on ? 2.5 : 0; if (on) askAt = performance.now();
    quit.className = on ? 'ask' : ''; quit.textContent = on ? 'もう一度で中断' : '×';
    quit.setAttribute('aria-label', on ? 'もう一度押すと、対決を中断する' : '対決を中断する');
  }
  function back() {
    if (!api.on) return;
    if (phase !== 'intro' && phase !== 'end') {
      if (askT <= 0) { Snd.se('tap'); ask(true); return; }
      if (performance.now() - askAt < 350) return; // 続けて2回さわってしまったぶんは数えない
    }
    Snd.se('tap'); close();
  }

  function layout() {
    W = Math.max(200, box.clientWidth); H = Math.max(300, box.clientHeight); WY = Math.round(H / 2);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    SC = Math.max(0.28, Math.min((H / 2 - 64) / 246, W / 332)); // 外がわの64は、文字の帯のぶん
    bg = Sc.make(stage, W, WY, DPR); bgW = Sc.make(stage, W, WY, DPR, D.STAGES[stage].tint);
  }

  /* ---------- 進行 ---------- */
  function open(i, done) {
    if (api.on) return;
    // PC：うしろのシフト表のボタンが選ばれたままだと、スペースやEnterでもう一度押され、対決が最初からになってしまう
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    stage = D.STAGES[i] ? i : 0; onClose = done || null; api.on = true; box.hidden = false; box.parentNode.classList.add('duel'); // duel：音のボタンを、まんなかの右はしへ移す
    touched = [false, false]; showT = 0.6; showN = 0;
    layout(); intro(); last = performance.now(); Snd.bgm(stage); requestAnimationFrame(frame);
  }
  function close() {
    if (!api.on) return;
    api.on = false; box.hidden = true; box.parentNode.classList.remove('duel'); grabs.clear(); ask(false); Snd.bgm(null); if (onClose) onClose();
  }
  function intro() { phase = 'intro'; grabs.clear(); reset(); men.forEach(function (m) { m.t = copy(D.HANDS[SHOW[0]]); }); showN = 1; setBar(true); go.textContent = 'はじめる'; } // 手を上げた形から始める（ふつうの立ち姿だと、手が説明の紙にかくれる）
  // さわったままの指は忘れない。相手が「はじめる」を押した時に手をさわっていた人も、そのまま動かせる
  function reset() {
    round = 0; score = [0, 0]; res = null; hop = 0; bits = [];
    men.forEach(function (m) { m.t = copy(D.REST); });
  }
  function start() { reset(); setBar(false); ready(); }
  function ready() { phase = 'ready'; timer = round < 2 ? 2 : 1.4; res = null; Snd.se('pose'); }
  function errOf(l) { const a = men[0].t[l], b = men[1].t[l]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function judge() {
    phase = 'judge'; timer = 2;
    const s = ['lh', 'rh'].map(function (l) { return clamp(1 - (errOf(l) - 18) / 66, 0, 1); });
    const acc = 0.55 * (s[0] + s[1]) / 2 + 0.45 * Math.min(s[0], s[1]), n = Math.floor(acc * 100 + 0.001);
    score[1 - orig()] += n;
    res = { acc: acc, n: n, s: s, word: acc >= 0.86 ? 'そっくり！' : acc >= 0.64 ? 'だいたい本人' : acc >= 0.38 ? '他人のそら似' : '別人！' };
    Snd.se('drop'); Snd.se(acc >= 0.86 ? 'perfect' : acc >= 0.64 ? 'good' : acc >= 0.38 ? 'meh' : 'bad');
    if (acc >= 0.86) { hop = 1; splash(22); }
  }
  function finish() {
    phase = 'end'; setBar(true); go.textContent = 'もう一回'; Snd.se('clear'); splash(40);
    men.forEach(function (m, i) { m.t = copy(score[i] >= score[1 - i] ? D.HANDS[0] : D.HANDS[4]); });
  }
  function splash(n) {
    const cols = ['#ffd23f', '#fff', '#ff8a3c', '#35b8f5', '#f36bb1'];
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 190; bits.push({ x: W / 2, y: WY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2 + Math.random() * 3, age: 0, col: cols[i % cols.length] }); }
  }
  // 開始前のお手本：上の人がポーズをとり、少しおくれて下の人がマネする。だれかが手を動かしたら、そこでやめる
  function demo(dt) {
    if (touched[0] || touched[1]) return;
    const was = showT; showT += dt;
    if (was < 0.55 && showT >= 0.55) men[1].t = copy(men[0].t);
    if (showT >= 1.7) { showT = 0; men[0].t = copy(D.HANDS[SHOW[showN++ % SHOW.length]]); }
  }
  function update(dt) {
    clock += dt; hop = Math.max(0, hop - dt / 0.5);
    if (askT > 0 && (askT -= dt) <= 0) ask(false);
    if (phase === 'intro') demo(dt);
    grabs.forEach(function (g) { if (canMove(g.side)) { touched[g.side] = true; setHand(g); } }); // 始まる前から指をのせていた人も、動かしたことにする
    men.forEach(function (m) {
      const k = 1 - Math.exp(-dt * (phase === 'end' || (phase === 'intro' && !grabs.size) ? 10 : 26));
      ['lh', 'rh'].forEach(function (l) { m.cur[l][0] += (m.t[l][0] - m.cur[l][0]) * k; m.cur[l][1] += (m.t[l][1] - m.cur[l][1]) * k; });
    });
    bits = bits.filter(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.age < 0.9; });
    if (phase === 'intro' || phase === 'end') return;
    timer -= dt;
    if (phase === 'move' && tick > 0 && timer < tick * 0.5) { tick--; Snd.se('tick'); }
    if (timer > 0) return;
    if (phase === 'ready') { phase = 'move'; timer = moveT(); tick = 2; }
    else if (phase === 'move') { phase = 'stop'; timer = STOP; Snd.se('gong'); }
    else if (phase === 'stop') judge();
    else if (phase === 'judge') { if (++round >= ROUNDS) finish(); else ready(); }
  }
  function moveT() { return 5 - Math.floor(round / 2) * 0.6; } // 1人1回ずつ終わるごとに短くなる

  /* ---------- 操作（4本の指まで、同時に動かせる） ---------- */
  function local(e) {
    const r = cv.getBoundingClientRect(), y = e.clientY - r.top - WY;
    return { side: y < 0 ? 0 : 1, x: (e.clientX - r.left - W / 2) / SC, y: y / SC };
  }
  function setHand(g) {
    const s = g.l === 'lh' ? -1 : 1, ax = s * F.SHX, y = g.side ? g.y : -g.y; // 水面をこえた指は、水面ぎわで止める
    const low = phase === 'intro' ? PAPER / SC + 14 : 6; // 開始前は、手が説明の紙のうしろへかくれない高さまで
    let dx = g.x + g.ox - ax, dy = Math.max(low, y + g.oy) - F.SHY; const d = Math.hypot(dx, dy);
    if (d > HAND_R) { dx *= HAND_R / d; dy *= HAND_R / d; }
    men[g.side].t[g.l] = [ax + dx, F.SHY + dy];
  }
  cv.addEventListener('pointerdown', function (e) {
    e.preventDefault(); Snd.init();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = local(e), y = Math.abs(p.y), used = []; let best = null, bd = 1e9;
    grabs.forEach(function (g) { if (g.side === p.side) used.push(g.l); });
    ['lh', 'rh'].forEach(function (l) {
      if (used.indexOf(l) >= 0) return;
      const h = men[p.side].t[l], d = Math.hypot(h[0] - p.x, h[1] - y); if (d < bd) { bd = d; best = l; }
    });
    if (!best) return;
    const h = men[p.side].t[best], hold = bd < 34;
    grabs.set(e.pointerId, { side: p.side, l: best, x: p.x, y: p.y, ox: hold ? h[0] - p.x : 0, oy: hold ? h[1] - y : 0 });
    if (canMove(p.side)) Snd.se('grab');
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 取れなくても動く */ }
  });
  cv.addEventListener('pointermove', function (e) { const g = grabs.get(e.pointerId); if (g) { const p = local(e); g.x = p.x; g.y = p.y; } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function (e) { grabs.delete(e.pointerId); }); });
  // ほかの画面に切りかえたら、その回は役の発表からやり直す（もどった瞬間に、時間切れで判定されるのを防ぐ）
  document.addEventListener('visibilitychange', function () { grabs.clear(); if (document.hidden && api.on && (phase === 'move' || phase === 'stop')) { ready(); timer = 2; } });
  window.addEventListener('resize', function () { if (api.on) { grabs.clear(); layout(); } });
  // ボタンが出てすぐの0.4秒は、手を動かしていた指がたまたま当たっても効かない
  // 相手が手をさわっている間でも押せるように、press で受けとる
  window.press(go, function () { this.blur(); if (performance.now() - barAt < 400) return; Snd.init(); Snd.se('stamp'); start(); });
  window.press($('duoEnd'), function () { this.blur(); if (performance.now() - barAt >= 400) back(); });
  window.press(quit, function () { this.blur(); back(); });

  /* ---------- 描画 ---------- */
  function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  // 下の人から見た向きで描く。上の人のぶんは、画面のまんなかを中心に半回転させる
  function facing(side, fn) {
    c.save(); if (side === 0) { c.translate(W / 2, WY); c.rotate(Math.PI); c.translate(-W / 2, -WY); }
    fn(); c.restore();
  }
  function big(text, y, size, col) {
    c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.lineWidth = size * 0.26; c.strokeStyle = INK; c.strokeText(text, W / 2, y, W - 28); c.fillStyle = col; c.fillText(text, W / 2, y, W - 28);
  }
  function drawSide(side) {
    // low：手がとどかない、水面のすぐそばの高さ。手を動かす時と答え合わせの文字は、ここに1行で出す（mid だと、下げた手にかぶる）
    const own = side === orig(), y = H - 26, end = phase === 'end', mid = WY + 66 * SC, low = WY + 28;
    if (phase === 'intro') {
      const t = WY + 32, h = PAPER - 32; rr(16, t, W - 32, h, 12); c.fillStyle = '#fbf4e2'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d8412f'; c.font = '900 18px ' + FONT; c.fillText('ふたりで映りっこ', W / 2, t + 19, W - 52);
      c.font = '700 13.5px ' + FONT;
      ['スマホを間に置いて、向かい合わせにすわる', '自分の側の両手を、指でドラッグして動かす', '本人役は好きなポーズ。映り役はそれをマネ', '点は映り役に入る。交代しながら全6回'].forEach(function (s, i) { c.fillStyle = i === 1 ? '#d8412f' : INK; c.fillText(s, W / 2, t + 43 + i * 21, W - 52); }); // 操作の行だけ赤
      return;
    }
    // 外がわの帯：役・いまやること・点数
    rr(10, y - 18, W - 20, 36, 11); c.fillStyle = 'rgba(43,36,64,.88)'; c.fill();
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = '900 14px ' + FONT; c.fillStyle = own ? '#ffd23f' : '#9fe0ff';
    c.fillText(end ? '結果' : own ? '本人役' : '映り役', 20, y + 1);
    c.textAlign = 'right'; c.font = '900 17px ' + FONT; c.fillStyle = '#fff'; c.fillText(score[side] + '点', W - 20, y + 1);
    const say = end ? '相手は ' + score[1 - side] + '点' : phase === 'ready' ? (round === ROUNDS - 1 ? 'ラスト1回！' : (round + 1) + '回目／全' + ROUNDS + '回') : phase === 'judge' ? (own ? '次は映り役' : '+' + res.n + '点') : phase === 'stop' ? (own ? 'もう動けない' : '急いで合わせろ！') : own ? '好きなポーズをとれ' : '上下さかさまにマネ';
    c.textAlign = 'center'; c.font = '700 14px ' + FONT; c.fillText(round === ROUNDS - 1 && phase === 'judge' && own ? '勤務終了！' : say, W / 2, y + 1, W - 170);
    if (phase === 'ready') { big(own ? 'あなたが本人！' : 'あなたは映り！', mid, 30, own ? '#ffd23f' : '#9fe0ff'); big(own ? '好きなポーズをとる番' : '相手をマネする番', mid + 31, 16, '#fff'); }
    else if (phase === 'move') { if (!touched[side]) big('手をドラッグ！', low, 24, '#fff'); } // まだ一度も動かしていない人にだけ出す
    else if (phase === 'stop') big(own ? 'ストップ！' : '今だ！', low, 27, own ? '#ff9a86' : '#b9ff8a');
    else if (phase === 'judge') big(res.word + ' ' + res.n + '点', low, 25, res.acc >= 0.64 ? '#ffe28a' : '#ff9a86');
    else if (end) {
      const a = score[side], b = score[1 - side];
      big(a > b ? '勝ち！' : a < b ? '負け…' : '引き分け', mid, 38, a >= b ? '#ffe28a' : '#c9f2ff');
      big(a > b ? '本物は、こっち！' : a < b ? '水の中へどうぞ' : 'もう、どっちも本物', mid + 34, 17, '#fff');
    }
  }
  function ring(p, r, col) { c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.strokeStyle = INK; c.lineWidth = 8; c.stroke(); c.strokeStyle = col; c.lineWidth = 4.5; c.stroke(); }
  function draw() {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.drawImage(bg, 0, 0, W, WY); c.save(); c.translate(0, WY); c.scale(1, -1); c.drawImage(bgW, 0, -(H - WY), W, H - WY); c.restore();
    const look = D.STAGES[stage].look, up = Math.sin(Math.PI * hop) * 16 * SC, blink = clock % 3.4 < 0.12;
    [0, 1].forEach(function (i) {
      const s = i ? 1 : -1; let mood = 'normal';
      if (phase === 'end') mood = score[i] >= score[1 - i] ? 'happy' : 'panic';
      else if (phase === 'judge') mood = res.acc >= 0.64 ? 'happy' : i === orig() ? 'sus' : 'panic';
      c.save(); c.translate(W / 2, WY + s * up); c.scale(SC, s * SC);
      F.draw(c, look, men[i].cur, { halo: true, eyes: phase === 'intro' ? 'front' : 'down', mood: mood, blink: blink, t: clock }); c.restore();
    });
    // 水面。残り時間のぶんだけ色がつき、両はしからちぢむ
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(0, WY - 2, W, 4);
    if (phase === 'move' || phase === 'stop') {
      const k = clamp(timer / (phase === 'move' ? moveT() : STOP), 0, 1), w = (W - 100) * k;
      c.fillStyle = INK; c.fillRect(W / 2 - w / 2 - 2, WY - 7, w + 4, 14); c.fillStyle = phase === 'stop' ? '#ff5b4a' : '#ffd23f'; c.fillRect(W / 2 - w / 2, WY - 5, w, 10);
    }
    if (phase === 'judge') { // 映り役のほうに、正しかった場所を見せる
      const m = 1 - orig(), s = m ? 1 : -1;
      ['lh', 'rh'].forEach(function (l, i) { const ok = res.s[i] > 0.8, h = ok ? men[m].cur[l] : men[1 - m].t[l]; ring([W / 2 + h[0] * SC, WY + s * (h[1] * SC + up)], ok ? 17 * SC + 3 : 19, ok ? '#b9ff8a' : D.COL[l]); });
    }
    // まだ手を動かしたことがない人には、つかめる所（両手）を、ふくらむ輪で見せる
    [0, 1].forEach(function (i) {
      if (touched[i] || !(phase === 'intro' || phase === 'move')) return;
      const s = i ? 1 : -1, r = 18 * SC + 5 + (calm ? 0 : Math.sin(clock * 7) * 3);
      ['lh', 'rh'].forEach(function (l) { const h = men[i].cur[l]; ring([W / 2 + h[0] * SC, WY + s * h[1] * SC], r, '#fff'); });
    });
    bits.forEach(function (p) { c.globalAlpha = Math.max(0, 1 - p.age / 0.9); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }); c.globalAlpha = 1;
    [0, 1].forEach(function (i) { facing(i, function () { drawSide(i); }); });
  }
  function frame(now) {
    if (!api.on) return;
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
    try { update(dt); draw(); } catch (e) { if (!warned) { warned = true; console.warn('対決の処理をとばしました', e); } }
  }
  return api;
})();
