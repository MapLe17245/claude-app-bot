'use strict';
// ===== 案内の順番：輪をなぞる → 住人をつまむ → 号令ボタン → 法律を作る → 白線 → 小さなヒント =====
// 案内は、かならず1つずつ出す。お知らせ・投書・号令などが出ている間は、待つ
const CO = { i: 0, on: false, t: 0, gap: 0, n: 0, side: 3, tipT: 10, wt: 0 };
const tipF = new Set(); // もう見せたヒント（保存する）

// つまんでもらう人：中央に近く、地面にいて、ほかの人・車・信号機と体が重なっていない住人。いなければ null
// any：重なっていない人がいない時は、重なっている人でもよい（「ためす」を押した時など、すぐ指ししめしたい時）
function guideWho(any) {
  let best = null, bd = 99;
  for (const p of P) {
    if (p.bug > 0 || p.ride || p.on || p.roofT > 0 || p.up > 0) continue;
    const bad = p.inn || hidPost(p) || hidWho(p) || Math.abs(p.x) * L.rx > W / 2 - 40 * L.s || byCar(p)
      || P.some(q => { const u = p.umb > .5 || q.umb > .5; return q !== p && Math.abs(q.x - p.x) * L.rx < (u ? 56 : 44) * L.s && Math.abs(q.y - p.y) * L.ry < Math.max(u ? 74 : 58, 58 + frontUp(q, p)) * L.s; });
    if (bad && !any) continue;
    const d = Math.hypot(p.x, p.y) + (bad ? 3 : 0); if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// いま案内で指ししめされている住人（いなければ null）
const calledWho = () => guide ? guide.p : PTR.t > 0 ? PTR.who : null;
// 町のどこかを指ししめしているか
const pointing = () => CO.on || PTR.t > 0 || WL.hint > 0;
// 指ししめす間は、町じゅうを静かにする（案内に、ほかの人の吹き出しがかぶらないように）
function hush() { conv = null; for (const p of P) p.sayT = Math.min(p.sayT, .2); }
// 引っ越しのあいさつを出してよいか。お知らせ・ハンコ・案内・号令・ほかの人のあいさつと、同じ時に出さない
// 店の人・車・信号機などが話している間も待つ（投書は長く出ているので、待たない）
const helloOk = () => started && helloT <= 0 && hotSay() - (req ? 1 : 0) < 1 && !seal && !pointing() && toastT <= 0 && !toasts.length && !OD.n && !orderOn() && !EX.on && cheese <= 0 && allShut();
// 輪の「いま光っている色」を指ししめす（点滅のしかたの案内）
const AG = { t: 0 };
const again = () => AG.t > 0 && !auto && !mixOn && mixB < 0 && !blinking;

// gap:前の案内から待つ秒数 len:出しておく秒数 max:何回まで出すか done:もうできたか ready:出してよいか bad:途中でやめる条件
const STEPS = [
  { id: 'dial', gap: 0, done: () => !$('hint').classList.contains('on') || LOG.chg > 1, ready: () => false }, // 「なぞる」は、はじめから輪の上に出ている
  { id: 'lift', gap: 3, len: 10, max: 2, done: () => lifted, ready: () => !!guideWho(),
    show() { guide = { p: guideWho(), t: 0, hi: true }; hush(); sfx('bell'); },
    tick(dt) { if (guide) guide.t += dt; }, bad: () => !guide || guide.p.bug > 0 || !!guide.p.ride || Math.abs(guide.p.x) > 1.1, hide() { guide = null; } },
  { id: 'button', gap: 4, len: 9, max: 3, done: () => ordF.size > 0 || OD.n > 0, ready: () => found.size > 1, show() { CO.side = 3; hush(); sfx('bell'); } },
  { id: 'law', gap: 3, len: 1, max: 1, done: () => !$('bmake').hidden, ready: () => found.size > 2, show() { lawUI(true); } },
  { id: 'line', gap: 8, len: 7.2, max: 2, done: () => lineF.size > 0, ready: () => found.size > 3,
    show() { hush(); WL.hint = 7; WL.tip = { hi: true, bt: '', bo: 0 }; sfx('bell'); }, bad: () => WL.hint <= 0, hide() { WL.hint = 0; } }
];
// 案内が終わったあとの小さなヒント。条文がふえると、1つずつ出る。自分で見つけた人には出さない
const TIPS = [
  { need: 7, s: '「混ぜる」で、2色を同時に守らせられる', done: () => mixes.size > 0, show: () => $('mix').classList.add('new') },
  { need: 0, when: () => LOG.mine > 0, s: '「撮影」で、条文ごと写真にのこせる', done: () => LOG.no > 0 },
  { need: 5, s: '同じ色をもう一度押すと、点滅する', done: () => LOG.blink > 0, show: () => { AG.t = 7; } },
  { need: 7, when: () => stage === 0, s: '太陽をタップすると、夕方になる', done: () => LOG.dusk > 0 },
  { need: 8, s: '住人は、だれかの頭の上にも積める', done: () => towerBest > 1 },
  { need: 9, s: '信号機をタップすると、本人がしゃべる', done: () => LOG.sig > 0 },
  { need: 10, s: '住人をタップすると、魔がさすらしい', done: () => found.has(BUG) },
  { need: 14, s: '車をタップすると、渡っていく', done: () => LOG.honk > 0 },
  { need: 3, first: true, s: 'できることの一覧は、法規集の「手引き」にある', done: () => doneF.size >= TODO.length - 4 }
];
LOG.blink = 0;

// 投書・とくべつ通行者・試験の受付は、最初の案内がひととおり終わってから
const coLate = () => CO.i > 3 || found.size > 7 || LOG.t > 75;
const coBusy = () => !!(seal || helloT > 0 || grab || dragging || WL.d || toastT > 0 || toasts.length || req || orderOn() || OD.n || CAM.on || cheese > 0 || PTR.t > 0 || WL.hint > 0 || clouds.some(k => k.r > 0)) || !$('bexam').hidden; // 雲の雨の間も待つ（雨・傘・案内の輪が、同じ時に出ないように）

// 手が止まったら、まだ施行していない色を1つ、輪の上で「つぎ」と光らせる（次に何をさわればいいか、迷わないように）
const ID = { t: 0, i: -1 };
['pointerdown', 'pointermove', 'keydown'].forEach(n => window.addEventListener(n, () => { ID.t = 0; ID.i = -1; }, { passive: true, capture: true }));
function updIdle(dt, open) {
  if (!open || auto || mixOn || mixB >= 0 || blinking || CO.on || coBusy() || again() || $('hint').classList.contains('on') || (ID.i >= 0 && found.has(ID.i))) { ID.t = 0; ID.i = -1; return; }
  if (ID.i >= 0 || !found.has(cur) || (ID.t += dt) < 7) return;
  let low = Infinity; const c = cur === 24 ? 0 : cur;
  for (let i = 0; i < 24; i++) if (!found.has(i)) { // いまの色に、いちばん近い色
    const a = Math.abs(i % 12 - c % 12), d = Math.min(a, 12 - a) + ((i < 12) === (c < 12) ? 0 : 1.5);
    if (d < low) { low = d; ID.i = i; }
  }
}

function coHide() { const s = STEPS[CO.i]; if (CO.on && s && s.hide) s.hide(); CO.on = false; }
function coNext() { coHide(); CO.i++; CO.n = 0; const s = STEPS[CO.i]; CO.gap = s ? s.gap : 0; }
function updCoach(dt, open) {
  updDone(dt); updIdle(dt, open); if (AG.t > 0) AG.t = blinking ? 0 : AG.t - dt;
  if (PTR.t > 0) PTR.t = open ? PTR.t - dt : 0;
  const s = STEPS[CO.i];
  if (!s) { updTips(dt, open); return; }
  if (s.done()) { coNext(); return; }
  if (CO.on) {
    if (!open) { coHide(); CO.gap = 3; return; } // 法規集などを開いたら、いったん引っこめる
    if (seal && guide) return; // ハンコが消えてから、案内のつづきを出す
    CO.t += dt; if (s.tick) s.tick(dt);
    if (toasts.length && CO.t > 1) { coHide(); CO.gap = 2; return; } // お知らせが来たら、先にゆずって出しなおす（回数には数えない）
    const bad = !!s.bad && s.bad();
    if (bad || CO.t > s.len) { coHide(); if (!bad || CO.t > 4) CO.n++; CO.gap = 9; if (CO.n >= s.max) coNext(); }
    return;
  }
  if (open && s.id === 'lift' && !coBusy() && !s.ready() && (CO.wt += dt) > 30) { coNext(); return; } // 重なっていない人がずっといない時は、つぎの案内へ進む（手引きからは、いつでもためせる）
  if (!open || !s.ready() || coBusy() || (CO.gap -= dt) > 0) return;
  CO.on = true; CO.t = 0; s.show();
}
function updTips(dt, open) {
  if (!open || mixOn || coBusy() || (CO.tipT -= dt) > 0) return;
  const fit = (q, k) => !tipF.has(k) && found.size >= q.need && (!q.when || q.when()), f0 = TIPS.findIndex((q, k) => q.first && fit(q, k)), i = f0 >= 0 ? f0 : TIPS.findIndex(fit);
  if (i < 0) { CO.tipT = 2; return; }
  const q = TIPS[i]; tipF.add(i); CO.tipT = .2;
  if (!q.done()) { toast(q.s); if (q.show) q.show(); CO.tipT = 22; }
  save();
}

// 最初の画面は、輪・ランプ・法規集だけにする。ほかのボタンは、条文がふえると1つずつ出てくる
function showBtn(id, on) {
  const b = $(id); if (b.classList.contains('off') !== on) return;
  b.classList.toggle('off', !on); b.classList.toggle('popin', on && started);
}
function softUI() {
  const n = found.size, k = STAGES[1].need - n;
  // 撮影2条 → 法律を作る3条 → 自動5条 → 混ぜる7条。つづけて増えないよう、間をあける
  showBtn('bsnap', n > 1 || LOG.no > 0);
  showBtn('auto', n > 4 || auto || mixOn || doneF.has(7)); // 7：手引きの「自動にする」。混ぜる間は「おまかせ」になる
  showBtn('mix', n > 6 || mixes.size > 0 || mixOn);
  $('sig').classList.toggle('few', $('auto').classList.contains('off') && $('mix').classList.contains('off')); // 下のボタンが出るまでは、ランプを大きくして空きをうめる
  $('bstage').classList.toggle('soft', k > 0);
  $('stname').textContent = k > 0 ? '引っ越し' : STAGES[stage].name; // 引っ越せるまでは、何の「あと◯条」か分かるようにする
  $('bstage').querySelector('small').textContent = k > 0 ? 'あと' + k + '条' : '引っ越す';
}

// 吹き出しが、できるだけよける町の物（k：かくしたときの悪さ）
function townObstacles() {
  const z = sizeAt(ST.y), x = toX(ST.x), y = toY(ST.y);
  SB.length = 0;
  if (thx) SB.push({ x: x - 17 * z, y: y - stTop() * z, w: 34 * z, h: stTop() * z, k: 50 });
  else SB.push({ x: x - 29 * z, y: y - 35 * z, w: 58 * z, h: 36 * z, k: 90 });
  posts().forEach((o, i) => {
    const s = postS(o), px = toX(o[0]), py = toY(o[1]);
    SB.push({ x: px - 13 * s, y: py - 84 * s, w: 26 * s, h: 28 * s, k: 85 }); // 信号の灯は、奥も手前もかくさない
    if (i > 1) SB.push({ x: px - 13 * s, y: py - 45 * s, w: 26 * s, h: 28 * s, k: 60 });
  });
  const w = calledWho(); if (w) { const q = sizeAt(w.y) * w.sc, s = scr(w), h = -FIG[w.type].hd * q; SB.push({ x: s.x - 20 * q, y: s.y - h, w: 40 * q, h: h + 4, k: 160 }); } // 案内で指ししめしている住人は、かくさない
  for (const k of CARS) { const V = VEH[k.kind], q = sizeAt(k.y), ex = toX(k.x) + V.ex * k.dir * q, ey = toY(k.y) - k.z * L.s + V.ey * q; SB.push({ x: ex - 8 * q, y: ey - 8 * q, w: 16 * q, h: 16 * q, k: 30 }); } // 車の顔（ヘッドライトの目）も、少しずらすだけでよけられる時は、かくさない
  for (const s of SHOPS) SB.push({ x: s.x + 4, y: L.hz - 23, w: s.w - 10, h: 15, k: 44 }); // 店の看板も、1つかくすくらいなら上か下へよける
}
// 吹き出しが多すぎて町がかくれないように、同時に出す数をおさえる。hotSay：住人のおしゃべりのほかに出ている吹き出しの数
const talkCap = () => W < 600 ? 2 : 3;
const hotSay = () => [SG, ST, SUN, vis, ...CARS].filter(q => q && q.sayT > 0).length + (peek ? 1 : 0) + (req ? 1 : 0) + (guide || PTR.t > 0 || WL.hint > 0 ? 1 : 0);

// ---------- 手引き（法規集の1ページめ）：町でできることの一覧。「ためす」を押すと、町のどこをさわるのか指ししめす ----------
const doneF = new Set(); // ためしたことのある項目（保存する）
const PTR = { t: 0, len: 7, at: null, who: null, txt: '', tip: { hi: true, bt: '', bo: 0 } };
let doneT = 0;
function pointAt(at, txt) { hush(); coHide(); CO.gap = 4; PTR.t = PTR.len; PTR.at = at; PTR.who = null; PTR.txt = txt; PTR.tip.bt = ''; sfx('bell'); }
function pointWho(txt) {
  const p = guideWho(true); if (!p) { toastNow('いま、手のあいた住人がいない'); return; }
  pointAt(() => {
    if (p.held || p.bug > 0 || p.ride || p.on || Math.abs(p.x) > L.wx + .1) return null;
    const s = scr(p), z = sizeAt(p.y) * p.sc, r = Math.max(16, 29 * z); return { x: s.x, y: s.y - 23 * z, r, top: Math.min(s.y - 23 * z - r, s.y + headTop(p) * z) };
  }, txt);
  PTR.who = p;
}
const plainLight = () => { if (auto) setAuto(false); if (mixOn) setMixMode(false); if (cur === 24 || mixB >= 0) setRule(4, 'book', true); };
const TODO_G = [['まず、この5つ', '上から順にためすと、町のことがだいたい分かる。'], ['信号で遊ぶ', '色の出し方を変える。'], ['町をさわる', 'たいていの物は、さわると返事をする。'], ['のこす・ためす', '']];
// 保存した番号がずれないよう、足すときは最後に足す。g:見出しの番号 ok:もうためしたか go:「ためす」を押したとき
const TODO = [
  { g: 0, n: '色の輪をなぞる', d: '町の全員が、その色の条文に従う。', ok: () => found.size > 1, go() { $('hint').classList.add('on'); } },
  { g: 0, n: '住人をつまんで運ぶ', d: '投げてもいい。けがはしない。', ok: () => lifted, go() { pointWho('つまんで運ぶ'); } },
  { g: 0, n: '信号機の押しボタンを押す', d: 'つづけて押す回数で、全員への号令が変わる。', ok: () => ordF.size > 0, go() { pointAt(() => ({ post: posts()[3] }), 'ここを押す'); } },
  { g: 0, n: '法律を作る', d: '3つのリールで条文を作り、町に公布する。', ok: () => myLaws.length > 0, go() { openMaker(); } },
  { g: 0, n: '道に白線を引く', d: 'なぞった形の横断歩道になり、全員がそこを渡る。', ok: () => lineF.size > 0, go() { coHide(); CO.gap = 9; WL.hint = 7; WL.tip = { hi: true, bt: '', bo: 0 }; sfx('bell'); } },
  { g: 1, n: '2色を混ぜる', d: '2つの条文を、同時に守らせる。', ok: () => mixes.size > 0, go() { if (cur === 24) setRule(4, 'book', true); setMixMode(true); } },
  { g: 1, n: '点滅させる', d: '同じ色をもう一度押す。全員があわてる。', ok: () => LOG.blink > 0, go() { plainLight(); if (blinking) setBlink(false); AG.t = 9; toastNow('輪の、いま光っている色を、もう一度押す'); } },
  { g: 1, n: '自動にする', d: '3つのランプが、曲に合わせて順番に光る。', ok: () => auto, go() { setAuto(true); toast('ランプを長押しすると、好きな色を登録できる'); } },
  { g: 2, n: '投書をかなえる', d: '青い吹き出しは、住人のおねがい。像が建つらしい。', ok: () => thx > 0, go() { if (auto) setAuto(false); const had = !!req; if (!had) newWish(); if (thx || had || !req) toast('青い吹き出しの願いを、色や操作でかなえる'); } },
  { g: 2, n: '通行者にあいさつする', d: 'ときどき、変わった通行者が横断する。', ok: () => visF.size > 0, go() { visGo(); if (vis) toast('いま通っている' + VIS[vis.i].n + 'を、タップする'); else { visT = 0; updVis(0, pick(VIS.map((_, i) => i))); } } },
  { g: 2, n: '住人を積む', d: 'つまんで、だれかの頭の上へ。何段でも積める。', ok: () => towerBest > 1, go() { pointWho('だれかの頭の上へ運ぶ'); } },
  { g: 2, n: '車や屋上に乗せる', d: '車なら町を一周。屋上なら、見晴らしがいい。', ok: () => LOG.ride + LOG.roof > 0, go() { pointWho('車や屋上へ運ぶ'); } },
  { g: 2, n: '車をタップする', d: 'クラクションを鳴らして、渡っていく。', ok: () => LOG.honk > 0, go() { const k = CARS.find(q => !q.run) || CARS[0]; pointAt(() => Math.abs(toX(k.x) - W / 2) > W / 2 - 20 ? null : { x: toX(k.x), y: toY(k.y) - (k.z + 25) * L.s, r: 38 * L.s }, '車をタップ'); } },
  { g: 2, n: 'お店をタップする', d: '屋上に、店の人が出てくる。', ok: () => !!peek, go() { const n = SHOPS.length >> 1; pointAt(() => { const s = SHOPS[n]; return s ? { x: s.x + s.w / 2, y: L.hz - 24, r: 24 } : null; }, 'お店をタップ'); } },
  { g: 2, n: '信号機に話しかける', d: '本人にも、言いたいことがある。', ok: () => LOG.sig > 0, go() { pointAt(() => { const o = posts()[1], s = postS(o); return { x: toX(o[0]), y: toY(o[1]) - 70 * s, r: 20 * s }; }, '信号機をタップ'); } },
  { g: 2, n: '住人をそっとタップする', d: 'まじめな住人にも、魔がさす。', ok: () => found.has(BUG), go() { pointWho('つままずに、タップ'); } },
  { g: 2, n: '雲をタップする', d: 'そこだけ、雨がふる。', ok: () => clouds.some(k => k.r > 0), go() { if (stage) { toast('雲があるのは、きまり町だけ'); return; } const k = clouds.find(q => q.x > .15 && q.x < .8) || clouds[0]; pointAt(() => k.x < .05 || k.x > .95 ? null : { x: k.x * W, y: cloudY(k), r: 28 * k.s, low: true }, '雲をタップ'); } },
  { g: 2, n: '太陽をタップする', d: '夕方になる。もう一度タップで、のぼる。', ok: () => LOG.dusk > 0, go() { if (stage) { toast('太陽があるのは、きまり町だけ'); return; } pointAt(() => { const s = sunAt(); return { x: s.x, y: s.y, r: s.r + 7, low: true }; }, '太陽をタップ'); } },
  { g: 3, n: '撮影する', d: '町と条文が写真になる。新聞にもできる。', ok: () => LOG.no > 0, go() { $('bsnap').click(); } },
  { g: 3, n: '監視カメラで録画する', d: '9秒間、町を見張って動画にする。', ok: () => LOG.cam > 0, go() { camStart(); } },
  { g: 3, n: '指の路上試験を受ける', d: '今度は、あなたの指が信号に従う。全10問。', ok: () => LOG.exam > 0 || EX.best > 0 || EX.lv > 0, go() { startExam(); } },
  { g: 3, n: '引っ越す', d: '全員で、べつの町へ。条文がふえると、行き先もふえる。', need: STAGES[1].need, ok: () => stage > 0, go() { $('bstage').click(); } }
];
function updDone(dt) {
  if ((doneT -= dt) > 0) return; doneT = .5;
  const was = newbie(); let hit = false; TODO.forEach((q, i) => { if (!doneF.has(i) && q.ok()) { doneF.add(i); hit = true; } });
  if (!hit) return;
  if (was && !newbie() && doneF.size < TODO.length) { toast('はじめの5つ、完了。「手引き」に、あと' + (TODO.length - doneF.size) + 'こ'); $('bbook').classList.add('new'); } // 後半の遊びへの入口。法規集を開くと「手引き」が出る
  if (doneF.size === TODO.length) toast('手引きを、全部ためした。もう教えることがない');
  save();
}
function todoBook(l, sec) {
  sec('手引き ' + doneF.size + '/' + TODO.length, 'この町でできること。「ためす」を押すと、さわる場所が出る。');
  if (window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches) { const s = document.createElement('p'); s.className = 'keys'; s.textContent = 'キーボード：矢印＝色　1〜3＝ランプ　B＝押しボタン　M＝混ぜる'; l.append(s); }
  let g0 = -1; const next = TODO.findIndex((q, i) => !doneF.has(i) && found.size >= (q.need || 0)); // まだの中で、いちばん上のものを「つぎはこれ」にする
  TODO.forEach((q, i) => {
    if (q.g !== g0) { g0 = q.g; const h = document.createElement('div'); h.className = 'tgrp'; h.textContent = TODO_G[g0][0]; if (TODO_G[g0][1]) { const s = document.createElement('small'); s.textContent = TODO_G[g0][1]; h.append(s); } l.append(h); }
    const ok = doneF.has(i), left = (q.need || 0) - found.size, b = document.createElement('button'), k = document.createElement('i'), d = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p'), m = document.createElement('span');
    b.className = 'ent todo' + (ok ? ' done' : i === next ? ' next' : ''); k.className = 'num'; k.textContent = ok ? '✓' : ''; t.textContent = q.n; p.textContent = q.d;
    if (i === next) { const s = document.createElement('span'); s.className = 'nx'; s.textContent = 'つぎはこれ'; d.append(s); }
    m.className = 'try' + (left > 0 ? ' wait' : ''); m.textContent = left > 0 ? 'あと' + left + '条' : ok ? 'もう一度' : 'ためす'; d.append(t, p); b.append(k, d, m);
    b.addEventListener('click', () => { if (left > 0) { sfx('ui'); return; } $('book').hidden = true; sndInit(); PTR.t = WL.hint = AG.t = 0; q.go(); }); // 前に「ためす」を押した案内は消してから、つぎの案内を出す
    l.append(b);
  });
}
cv.addEventListener('pointerdown', () => { if (PTR.t > .3) PTR.t = .3; }); // 町をさわったら、指ししめすのをやめる
function drawPtr(c) {
  const q = PTR.at(), e = PTR.len - PTR.t, a = Math.min(1, e * 5) * clamp(PTR.t * 4, 0, 1), b = Math.abs(Math.sin(e * 4)) * 4;
  if (!q) { if (e < .3) toastNow('いまは画面の外。少し待って、もう一度どうぞ'); PTR.t = 0; return; } // 「ためす」を押しても何も起きない、とならないように
  if (q.post) { sideTip(c, q.post, PTR.txt, e, a); return; }
  c.save(); c.globalAlpha = a; c.beginPath(); c.arc(q.x, q.y, q.r + b, 0, TAU); c.strokeStyle = '#26233a'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#ffd21a'; c.lineWidth = 3.2; c.stroke(); c.restore();
  if (q.low) bubble(c, q.x, q.y + q.r + 40, PTR.txt, a, true, PTR.tip); else bubble(c, q.x, (q.top === undefined ? q.y - q.r : q.top) - 8, PTR.txt, a, false, PTR.tip);
}

function drawCoach(c) {
  const st = STEPS[CO.i];
  if (CO.on && st && st.id === 'button') sideTip(c, posts()[CO.side], 'ここを押す', CO.t, Math.min(1, CO.t * 5) * clamp((st.len - CO.t) * 4, 0, 1));
  if (PTR.t > 0) drawPtr(c);
}
// 号令ボタンの「ここを押す」。信号のランプをかくさないよう、ボタンの横に出す
function sideTip(c, o, txt, t, al) {
  const s = postS(o), x = toX(o[0]), y = toY(o[1]) - 31 * s, b = Math.abs(Math.sin(t * 4)), d = x < W / 2 ? 1 : -1, q = 15 * s + b * 3;
  c.save(); c.globalAlpha = al;
  rr(c, x - q, y - q - s, q * 2, q * 2 + 2 * s, 8 * s); c.strokeStyle = '#26233a'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#ffd21a'; c.lineWidth = 3.2; c.stroke();
  c.font = '800 13px ' + FONT; const w = c.measureText(txt).width + 18, h = 26, near = x + d * (20 * s + 9 + b * 5), l = d > 0 ? near : near - w;
  poly(c, '#26233a', [near + d, y - 8, near + d, y + 8, near - d * 9, y]);
  box(c, '#26233a', l - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 9); box(c, '#ffd21a', l, y - h / 2, w, h, 8);
  poly(c, '#ffd21a', [near + d * 2, y - 5.5, near + d * 2, y + 5.5, near - d * 6, y]);
  c.fillStyle = '#26233a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, l + w / 2, y + .5); c.restore();
  BB.push({ x: l, y: y - h / 2, w, h });
}
