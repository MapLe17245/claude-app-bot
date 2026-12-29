'use strict';
/* 給食の時間・放課後のおまけ（エンディング）・寝言図鑑・地下のあかり */

/* ---------- 給食の時間：寝ているプリンの口に 流れてくる給食を入れる ---------- */
const DISH = {
  pan:    { n: 'コッペパン',   pt: 120 },
  milk:   { n: '牛乳',         pt: 120 },
  curry:  { n: 'カレー',       pt: 200 },
  orange: { n: 'みかん',       pt: 150 },
  pud:    { n: 'プリン',       bad: '共食い！！' },
  coffee: { n: '職員室のコーヒー', bad: '目が さめる！' }
};
const LUNCH_V = 122; // 流れる速さ
const lunchDue = p => S.mode === 'endless' ? p % 4 === 0 : p === 4 && !S.newbie && S.guest !== 4; // はじめての登校では 出さない（4時間目は「とっておき」だけを おぼえる）。ゼリーが くる 登校でも 出さない（ゼリーの すぐ あとに つづけて おぼえさせない）。給食は、西日の 登校と「きょうの時間割」で
// とばす 給食が 流れてくる 番号。はじめての 給食は いつも 4番めと 7番め。2回目からは 毎回 かわり、3つに ふえる（つづけては 来ない）
function lunchBad(old) {
  if (!old) return { 3: 'pud', 6: 'coffee' };
  const r = n => (Math.random() * n) | 0, a = 1 + r(3), b = a + 2 + r(3), c = b + 2 + r(2), o = {};
  [a, b, c].forEach(i => { o[i] = Math.random() < 0.5 ? 'pud' : 'coffee'; }); return o;
}
function startLunch() {
  const old = !!SAVE.mini.lunch, bads = lunchBad(old), num = old ? 11 : 9; // old：給食の 黒板を 前に 見た人
  const list = [], good = ['pan', 'milk', 'curry', 'orange']; let at = 1.7; // 黒板が 消えてから 流れはじめる
  for (let i = 0; i < num; i++) { // 給食は 10秒 くらいで おわる 長さに
    list.push({ k: bads[i] || good[(Math.random() * 4) | 0], at: at, st: 0, t: 0 });
    at += Math.max(0.52, 0.92 - i * 0.025) + (Math.random() < 0.25 ? 0.22 : 0);
  }
  S.boss = null; S.item = null; S.fall = null; S.say = null; S.info = null; S.phase = 'end'; ptr = null;
  S.lunch = { t: 0, d: at + 0.5, list: list, chew: 0, eat: 0, bad: 0, row: 0, all: list.filter(o => !DISH[o.k].bad).length, no: 0 };
  board('lunch', { a: S.mode === 'night' ? '夜食の時間' : '給食の時間', b: '寝たまま 食べさせよう', c: '口に きたら タップ！', t: 0, d: 1.9 }, '×の ついた プリンと コーヒーは とばす'); SFX.chime(true);
}
function lunchTap(lag) { // lag：画面と 指の おくれ（main.js の TAP_LAG）。教室を 落とすときと 同じく、「見えていた」位置で くらべる
  const D = S.lunch; if (!D || D.over || closeBoard() || D.t < 0.3) return;
  const at = D.t - (lag || 0);
  let best = null, bd = 9; D.list.forEach(o => { if (o.st) return; const d = Math.abs(o.at - at); if (d < bd) { bd = d; best = o; } });
  const y = L.top + 58; // 校舎に かさねず、口の近くの おでこに
  if (!best || bd > 0.23) { if (D.no <= 0) { D.no = 0.3; D.row = 0; SFX.tick(); pop('ぱくっ（空気）', 0, y, '#6b3416', 14); } return; }
  const q = DISH[best.k]; best.st = 1; best.t = 0; D.chew = 0.55;
  if (q.bad) { D.bad++; D.row = 0; S.shake = 8; S.sqv -= 260; SFX.howl(); pop(q.bad, 0, y, '#d2452f', 27); hurt(9); if (best.k === 'pud') diary('eat', 4, '給食で プリンに プリンを 食べさせた。きまずかった。'); return; }
  const just = bd < 0.085; D.eat++; D.row++;
  const v = Math.round(q.pt * (just ? 2 : 1) * (1 + D.row * 0.1) * scoreMul()); S.score += v; heal(just ? 3.5 : 2);
  pop((just ? 'ちょうど あーん +' : 'もぐ +') + v, 0, y, just ? '#d2452f' : '#2f5b4a', just ? 20 : 17);
  S.sqv += 70; tone(degHz(D.row, 440), { d: 0.3, v: 0.14, w: 'triangle' }); noise({ d: 0.07, v: 0.1, f: 1500, dl: 0.1 }); noise({ d: 0.07, v: 0.08, f: 1200, dl: 0.26 });
  if (just) burst(S.s * 0.45, lunchY(), 8, ['#ffe48a', '#fff', '#ffb0a0'], 150, 'star');
}
function lunchTick(dt) {
  const D = S.lunch; if (S.banner) return;
  D.t += dt; D.chew = Math.max(0, D.chew - dt); D.no = Math.max(0, D.no - dt); S.av *= Math.exp(-3 * dt);
  D.list.forEach(o => {
    if (o.st) o.t += dt;
    else if (DISH[o.k].bad && !o.ok && D.t > o.at + 0.25) { o.ok = 1; tone(523.25, { to: 784, d: 0.16, v: 0.07, w: 'triangle' }); } // ちゃんと とばせた 合図は 音だけ
  });
  if (D.over) { D.over += dt; if (D.over > 1.5) { S.lunch = null; startPeriod(S.period + 1); } return; } // けっかを 読んでから 次の授業へ
  if (D.t < D.d) return;
  D.over = 0.01; D.chew = 0;
  const full = D.eat >= D.all && !D.bad;
  if (full) { const v = Math.round(1500 * scoreMul()); S.score += v; S.full = 1; heal(25); SFX.clear(); pop('完食！ おかわり なし +' + v, 0, 226, '#d2452f', 22); } // のぼっても、上の 丸（高さ172）に かさならない 高さ
  else { SFX.heal(); pop('ごちそうさま ' + D.eat + '/' + D.all, 0, 226, '#2f5b4a', 20); }
}
function lunchY() { return lerp(surfY(), L.plate, 0.62) + 24; }
function drawDish(c, k, t) {
  if (k === 'pan') {
    c.fillStyle = '#d08a3c'; c.strokeStyle = '#8a5327'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 22, 11, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#f0bd72'; c.beginPath(); c.ellipse(-2, -4, 15, 4, 0, 0, TAU); c.fill(); for (let i = -1; i < 2; i++) line(c, i * 9 - 2, -5, i * 9 + 2, 2, '#9a5d2a', 2);
  } else if (k === 'milk') {
    c.fillStyle = '#fff'; c.strokeStyle = '#5b7f98'; c.lineWidth = 2; rr(c, -10, -12, 20, 26, 4); c.fill(); c.stroke(); rr(c, -7, -20, 14, 9, 2); c.fill(); c.stroke(); box(c, -8, -22, 16, 4, '#3f86c0'); txt(c, '牛', 0, 2, 12, '#3f86c0');
  } else if (k === 'curry') {
    c.fillStyle = '#e8eef2'; c.strokeStyle = '#7f8c93'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 5, 24, 9, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-7, 0, 12, 8, 0, 0, TAU); c.fill(); c.fillStyle = '#b8651b'; c.beginPath(); c.ellipse(8, 2, 12, 6, 0, 0, TAU); c.fill(); dot(c, 5, 0, 2.5, '#e8862e'); dot(c, 12, 2, 2.5, '#f2d27a');
    for (let i = -1; i < 2; i += 2) line(c, i * 6, -12, i * 6 + Math.sin(t * 5 + i) * 3, -20, 'rgba(255,255,255,.8)', 2);
  } else if (k === 'orange') {
    dot(c, 0, 0, 14, '#c9661c'); dot(c, 0, 0, 12.4, '#f59a2e'); c.fillStyle = '#4f8a3f'; c.beginPath(); c.ellipse(5, -13, 7, 3.4, -0.4, 0, TAU); c.fill(); dot(c, -5, -4, 3, '#ffc46e');
  } else if (k === 'pud') { mini(c, 0, 13, 18, t, false); line(c, -8, 1, -3, 1, '#6b3416', 2); line(c, 3, 1, 8, 1, '#6b3416', 2); dot(c, 0, 7, 2, '#a5372a'); }
  else {
    c.fillStyle = '#5d6f86'; c.strokeStyle = '#36424f'; c.lineWidth = 2; rr(c, -13, -9, 24, 23, 4); c.fill(); c.stroke(); c.beginPath(); c.arc(13, 2, 6, -1.4, 1.4); c.stroke();
    c.fillStyle = '#2e1a0e'; c.beginPath(); c.ellipse(-1, -9, 11, 3.5, 0, 0, TAU); c.fill(); line(c, -4, -15, -4 + Math.sin(t * 5) * 3, -23, 'rgba(255,255,255,.8)', 2);
  }
}
function drawLunch(c) {
  const D = S.lunch; if (!D) return;
  const mx = S.s * 0.45, y = lunchY(), W = L.vw / 2 + 20;
  let near = 0, nope = 0, just = false; // near：食べる 給食の 近さ  nope：とばす 給食の 近さ  just：いま タップで「ちょうど あーん」
  D.list.forEach(o => { if (o.st) return; const e = Math.abs(o.at - D.t), k = 1 - e / 0.42; if (DISH[o.k].bad) nope = Math.max(nope, k); else { near = Math.max(near, k); if (e < 0.085) just = true; } });
  const shut = nope > near; // とばす 給食が 口に きた ときは、口を とじる（あーんと あけて、タップを さそわない）
  // 口：近づくと あーん
  const op = D.chew > 0 ? 0.25 + Math.abs(Math.sin(D.chew * 18)) * 0.35 : shut ? 0.3 * (1 - nope) : 0.3 + near * 0.9;
  c.fillStyle = '#6b3416'; c.beginPath(); c.ellipse(mx, y, 30, 6 + 20 * op, 0, 0, TAU); c.fill();
  c.fillStyle = '#a5372a'; c.beginPath(); c.ellipse(mx, y, 27, 3.5 + 20 * op, 0, 0, TAU); c.fill();
  c.fillStyle = '#f08a7a'; c.beginPath(); c.ellipse(mx, y + 11 * op, 16, 7 * op, 0, 0, TAU); c.fill();
  // 配ぜん台
  box(c, -W, y + 30, W * 2, 12, '#c98f52'); box(c, -W, y + 30, W * 2, 3, '#e6b87c');
  for (let i = -8; i < 9; i++) { const x = i * 40 - (D.t * LUNCH_V) % 40; line(c, x, y + 34, x, y + 42, '#8a5a2c', 2); }
  // 口の 輪：金＝いま「ちょうど」 赤＝もうすぐ 灰色＝とばす（金の 意味は 屋根の 旗と 同じ）
  if (just) { c.strokeStyle = '#6b3416'; c.lineWidth = 8; c.beginPath(); c.arc(mx, y, 37, 0, TAU); c.stroke(); } else c.setLineDash([6, 6]);
  c.strokeStyle = just ? '#ffd23c' : shut ? 'rgba(90,100,115,.7)' : 'rgba(210,69,47,' + (0.45 + near * 0.5) + ')'; c.lineWidth = just ? 5 : 3; c.beginPath(); c.arc(mx, y, just ? 37 : 36, 0, TAU); c.stroke(); c.setLineDash([]);
  D.list.forEach(o => {
    const x = o.st ? lerp((o.at - D.t + o.t) * LUNCH_V, mx, Math.min(1, o.t * 8)) : mx + (o.at - D.t) * LUNCH_V, s = o.st ? 1 - o.t * 4 : 1.12;
    if (s <= 0.02 || Math.abs(x) > W + 20) return;
    c.save(); c.translate(x, y + (o.st ? 0 : 10)); c.scale(s, s); drawDish(c, o.k, S.t);
    if (DISH[o.k].bad && !o.st) { line(c, -7, -39, 7, -27, '#d2452f', 5); line(c, 7, -39, -7, -27, '#d2452f', 5); }
    c.restore();
  });
  if (S.banner) return;
  if (!D.over) {
    txt(c, '口に きたら タップで あーん', 0, 122, 19, '#4a2a16', 'center', '#fff8e6', 6);
    txt(c, '× の プリンと コーヒーは とばす', 0, 148, 15, '#d2452f', 'center', '#fff8e6', 5);
  }
  for (let i = 0; i < D.all; i++) dot(c, (i - (D.all - 1) / 2) * 17, 172, 6, i < D.eat ? '#d2452f' : 'rgba(255,248,230,.85)');
}

/* ---------- 放課後のおまけ ---------- */
const endLines = (a, b, c, d) => [[0.5, 3, a, 0], [3.2, 5.2, b, 1], [5.4, 8, c, 1], [8.2, 10.6, d, 1]];
// 1回目の 完走は いつも 1つめ。2回目からは じゅんばんに かわる。{r}：いちばん 多く 積んだ 部屋
const END_DAY = [
  ['夜の 学校。もう だれも いない。', '……みんな かえった？', 'ほんとは 1時間目から 起きてた', 'ないしょね。…あしたも のせてあげる'],
  ['夜の 校庭。虫の 声だけ。', '……ねえ だれか いる？', '{r}の あかり つけっぱなしだよ', 'けして… いや、そのままで いいや'],
  ['夜の ろうか。足音は しない。', '……じつは ずっと 気になってた', 'ぼくの あたまに {r} ある？', 'じぶんじゃ 見えないんだよね']
];
const END_NIGHT = ['朝。ふつうの 1日が はじまる。', '……ひとばんじゅう うるさかった', 'じゅぎょうちゅうに ねようっと', 'あ、じゅぎょう… ぼくの うえだ'];
const END_SEAL = 10.6; // さいごに「開校」の はんこを おす
// 完走した しゅんかんの 花火：夕やけの 空に 7発。校舎と 黒板の うしろで ひらく
const FIRE_COL = [['#ffe48a', '#ffffff'], ['#ff8f7a', '#ffe0d6'], ['#a8e0ff', '#ffffff'], ['#ffd23c', '#ff9f4a'], ['#d9b8ff', '#ffffff']];
function firework(x, y, i) {
  if (S.st !== 'clear') return;
  const up = 0.36, y0 = y + 130; tone(420 + i * 40, { to: 1250 + i * 60, d: up, v: 0.035 });
  for (let j = 0; j < 3; j++) S.parts.push({ k: 'dot', back: true, x: x, y: y0 + j * 9, vx: 0, vy: -130 / up, g: 0, l: up, m: up * 1.4, r: 4 - j, c: '#fff3c4' });
  after(up, () => {
    if (S.st !== 'clear') return;
    const q = FIRE_COL[i % FIRE_COL.length]; tone(96, { to: 44, d: 0.34, v: 0.17 }); noise({ d: 0.5, v: 0.08, f: 1500, fto: 220 });
    for (const w of [[16, 165, 5], [9, 88, 3.6]]) for (let j = 0; j < w[0]; j++) { const a = j * TAU / w[0] + i, l = 0.95 + Math.random() * 0.3; S.parts.push({ k: 'dot', back: true, x: x, y: y, vx: Math.cos(a) * w[1], vy: Math.sin(a) * w[1] - 26, g: 95, l: l, m: l, r: w[2], c: q[j % 2] }); }
    S.parts.push({ k: 'dot', back: true, x: x, y: y, vx: 0, vy: 0, g: 0, l: 0.18, m: 0.18, r: 22, c: '#fffbe6' }); S.sqv += 34; // 音の たびに プリンも 小さく ぷるっと する
  });
}
function finale() {
  const lim = Math.min(L.vw / 2, 260) - 46, lo = clamp(L.top - L.max * RH - 40, 190, 240); // 黒板より 上に 見えるように
  S.rooms.forEach(r => { r.joy = 3.4; }); // 校舎の 生徒は ずっと ばんざい
  [-0.7, 0.75, -0.15, 0.95, -0.95, 0.35, -0.45].forEach((u, i) => after(i * 0.36, () => firework(u * lim, lerp(135, lo, [0.3, 0.1, 0.55, 0.65, 0.75, 0, 0.2][i]), i)));
}
function startEnding() {
  if (S.st !== 'clear' || S.ending) return;
  if (S.mode !== 'night') AU.bgm = false; // 夜の 学校は 音楽も 止まり、虫の 声だけに なる
  const q = S.mode === 'night' ? END_NIGHT : END_DAY[Math.max(0, Math.floor(Number(SAVE.clears) || 0)) % END_DAY.length], n = favRoom(); // SAVE.clears は 通知表で ふえる
  S.ending = { t: 0, i: -1, l: endLines.apply(null, q.map(s => s.replace('{r}', n))) };
}
function skipEnding() { if (S.ending && S.ending.t > 0.6) S.ending.t = 99; }
function endingTick(dt) {
  const b = S.st === 'clear' ? S.boss : null; if (b) { b.t += dt; b.y -= 170 * dt; if (b.y < -70) S.boss = null; } // さいごに 寝かせた 時計は、寝たまま 空へ のぼって いく
  const E = S.ending; if (!E) return; E.t += dt;
  E.cr = (E.cr === undefined ? 0.5 : E.cr) - dt;
  if (E.cr <= 0 && E.t < END_SEAL && S.mode !== 'night') { E.cr = 1.05 + Math.random() * 0.5; const f = 3900 + Math.random() * 300; for (let j = 0; j < 4; j++) tone(f, { d: 0.045, v: 0.014, dl: j * 0.06 }); } // りりりり…
  const i = E.l.findIndex(q => E.t >= q[0] && E.t < q[1]);
  if (i !== E.i) { E.i = i; if (i > 0) { [0, 2, 1].forEach((d, k) => tone(degHz(d + i * 2, 392), { d: 0.5, v: 0.08, dl: k * 0.1 })); S.sqv += 60; } }
  if (E.t > END_SEAL + 0.1 && E.t < 20 && !E.seal) { E.seal = 1; SFX.stamp(); S.shake = 6; S.sqv += 160; buzz(30); burst(0, sealY(), 20, ['#ffe48a', '#fff', '#ff9f8a'], 230, 'star'); }
  if (E.t > 12.4) { S.ending = null; showResult(false); }
}
const endingEyes = () => !!S.ending && S.ending.t > 3.1 && S.ending.t < 10.2;
function drawEnding(c) {
  const E = S.ending; if (!E) return; const q = E.l[E.i];
  if (q) {
    c.globalAlpha = clamp(Math.min(E.t - q[0], q[1] - E.t) * 4, 0, 1);
    if (q[3]) bubble(c, q[2], 0, lerp(L.top, L.plate, 0.62) - 46, true, 16);
    else txt(c, q[2], 0, 140, 19, '#fff8e6', 'center', '#2d3a5c', 6);
    c.globalAlpha = 1;
  }
  if (E.t < 20) drawSeal(c, '開校', E.t - END_SEAL, '#2f5b4a');
  if (E.t > 1) tapTip(c, 'タップで 通知表へ', L.H - 14, 13);
}

/* ---------- 日がくれると 地下教室に あかりが つく ---------- */
function drawLamps(c, bottom) {
  const k = clamp((S.sky - 4.6) / 1.2, 0, 1) * (1 - 0.94 * S.bz); if (k <= 0) return; // S.bz：「なでて！」の あいだは、教室と いっしょに あかりも 消す（draw.js の drawPudding）
  for (let i = 0; i < S.rooms.length; i++) {
    const p = roomPos(i); if (p.h >= -2 || p.y - RH > bottom) continue;
    const f = (0.34 + Math.sin(S.t * 1.7 + i * 2) * 0.05) * k, w = S.rooms[i].w, cy = p.y - RH / 2;
    const gr = c.createRadialGradient(p.x, cy, 4, p.x, cy, w * 0.75);
    gr.addColorStop(0, 'rgba(255,246,180,' + f + ')'); gr.addColorStop(1, 'rgba(255,220,110,0)');
    c.fillStyle = gr; c.fillRect(p.x - w, cy - w, w * 2, w * 2);
  }
}

/* ---------- 寝言図鑑 ---------- */
function talkPage() {
  const list = $('zList'); list.textContent = ''; let n = 0, all = 0;
  const add = (title, rows) => {
    list.appendChild(el('h3', 'th', title));
    rows.forEach(r => { const has = !!SAVE.heard[r[0]]; all++; if (has) n++; const d = el('div', 'zi' + (has ? '' : ' no')); d.appendChild(el('span', 'tk', has ? '「' + r[1] + '」' : '……（まだ 聞いていない）')); list.appendChild(d); });
  };
  add('ふつうの 寝言', TALK.map((s, i) => ['t' + i, s]));
  add('起きそうな ときの 寝言', TALK_LOW.map((s, i) => ['l' + i, s]));
  add('ねがいごとの 寝言', WISH_KEYS.map(k => ['w' + k, WISH[k]]));
  $('zCnt').textContent = n + ' / ' + all + ' 個の 寝言を 聞いた'; zTab('zTalk');
}
