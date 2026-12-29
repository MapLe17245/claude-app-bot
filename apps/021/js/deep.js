'use strict';
/* 熟睡タイム・部屋のひとこと効果・校則の絵・起きた原因と次の目標 */

/* ---------- 部屋の効果を ひとことで（落とす前に スプーンの下に出す） ---------- */
const TAGS = {
  class: 'ふつう', music: 'ぴったりで ねむり↑', gym: '広い・はずむ', science: '次が 大きくなる', library: '着地が 3回 しずか',
  nurse: 'ねむり↑↑', kitchen: '得点2倍', head: '長話で ねむり↑', pool: 'ゆれ止め', toilet: 'せまい・得点1.5倍',
  radio: '得点3倍・うるさい', rabbit: '軽い・得点1.5倍', secret: 'なにか 起きる', club: 'ねむり↑↑・得点2倍',
  art: '落とす線が 出る', sewing: 'まっすぐに 直す', pc: 'スプーン カクカク', staff: 'チャイム +6秒',
  roof: '高いほど 得点', stair: '2階ぶん', star: '連続を まもる', store: 'マット +1'
};

/* ---------- 部屋の音：校歌の ふし（0.24〜0.7秒）の あとに 小さく 鳴る。読まなくても、どの部屋か・何が 起きたかが 耳で 分かる ---------- */
const SE_AT = 0.76;
const ROOM_SE = {
  gym() { [0, 0.2, 0.34, 0.43].forEach((d, i) => tone(150, { to: 84, d: 0.1, v: 0.13 - i * 0.03, dl: SE_AT + d })); }, // ボールが はずむ
  kitchen() { for (let i = 0; i < 3; i++) noise({ d: 0.08, v: 0.08, f: 1500 - i * 200, dl: SE_AT + i * 0.17 }); }, // もぐもぐ
  head() { for (let i = 0; i < 2; i++) tone(128, { to: 96, d: 0.15, v: 0.05, w: 'sawtooth', dl: SE_AT + i * 0.22 }); }, // せきばらい
  pool() { tone(240, { to: 520, d: 0.12, v: 0.07, dl: SE_AT }); tone(300, { to: 640, d: 0.1, v: 0.05, dl: SE_AT + 0.15 }); }, // ぽちゃん
  toilet() { for (let i = 0; i < 3; i++) tone(210, { to: 130, d: 0.07, v: 0.11, w: 'triangle', dl: SE_AT + i * 0.13 }); }, // ノック
  rabbit() { for (let i = 0; i < 3; i++) tone(520 + i * 60, { to: 800 + i * 60, d: 0.08, v: 0.05, dl: SE_AT + i * 0.14 }); }, // ぴょん
  art() { for (let i = 0; i < 3; i++) noise({ d: 0.13, v: 0.06, f: 2400, fto: 3800, ft: 'bandpass', dl: SE_AT + i * 0.16 }); }, // しゃっ しゃっ
  sewing() { for (let i = 0; i < 8; i++) noise({ d: 0.035, v: 0.07, f: 2400, dl: SE_AT + i * 0.055 }); }, // ミシン
  roof() { noise({ d: 1, v: 0.07, f: 420, fto: 1100, ft: 'bandpass', a: 0.35, dl: SE_AT }); }, // 風
  stair() { for (let i = 0; i < 6; i++) tone(degHz(i, 392), { d: 0.09, v: 0.06, w: 'triangle', dl: SE_AT + i * 0.075 }); }, // かけあがる
  star() { [14, 16, 18].forEach((d, i) => tone(degHz(d, 392), { d: 0.5, v: 0.04, dl: SE_AT + i * 0.1 })); }
};
// 積んだ 部屋に プリンが 顔で こたえる（絵は draw.js の drawFace）。1：はんのうする 部屋
const FACE_ROOMS = { kitchen: 1, science: 1, pool: 1, music: 1 };
function roomReact(type, ok) {
  if (ROOM_SE[type]) ROOM_SE[type]();
  if (FACE_ROOMS[type] && (type !== 'music' || ok)) S.face = { k: type, t: 2.4 };
  if (type === 'nurse' || type === 'club') S.petT = 1.6; // にっこり
  if (S.fever <= 0 && (type === 'radio' || (type === 'music' && !ok))) S.ow = OW_T; // うるさい！（熟睡中は きこえない）
}

/* ---------- 休み時間の遊びは、6時間の 登校では 給食だけ（lunch.js の lunchDue）。掃除は「終わらない放課後」だけに 出る（clean.js の cleanDue） ---------- */
// 登校した回数で ふえる ものを、通知表で 予告する。2回目：熟睡と ゼリー（ゼリーに 会ったら、つぎの 登校は 給食と 西日。そのあとは かわりばんこ。main.js の nextGuest と lunch.js の lunchDue）。4回目：1時間目が 本番に なる（main.js の DRILL）
const NEWS = { 1: '新しい 部屋が 6つ。「ぴったり」3連続で 熟睡。4時間目に となりのゼリー', 3: '1時間目も 本番。チャイムは 3秒 早い' }; // 3：main.js の DRILL と 同じ 数。3秒は main.js の startPeriod の S.time

/* ---------- 落とすのが 早いか 遅いか。「遅い」では なく、つぎに どうするかを 言う。スプーンが 折りかえす ところでは 言わない ---------- */
function timing(f, dx) {
  if (f.e0 !== undefined) dx = f.e0; // 着地では なく、さわった しゅんかんの ずれで くらべる（落ちる あいだに 校舎が ゆれて、早い・遅いが あべこべに ならないように）
  const v = f.dir || 0; if (Math.abs(v) < 0.3 || Math.abs(dx) < 12) return '';
  if (v * dx < 0) { S.early++; return '少し 待って タップ'; }
  S.slow++; return '少し 早く タップ';
}
function habit() { // 3回以上 かたよっていたら、くせとして つたえる
  const n = S.early + S.slow; if (n < 3) return '';
  return S.early / n >= 0.7 ? 'タップが 早い くせが ある。ひと呼吸 おいて 落とそう。' : S.slow / n >= 0.7 ? 'タップが 遅い くせが ある。真上に くる 少し 手前で 落とそう。' : '';
}

/* ---------- 練習の わく：いま 落としたら どう なるかを 絵で 見せる（はじめの 3回の 登校の 1時間目だけ）。
   白い わく＝のる  金の わく＝「ぴったり」  赤い ×と 短い 矢じるし＝すべって 落ちる（わくは 屋根に のるときだけ 出す。空中に 浮かせない） ---------- */
function drawLegend(c, y) { // 始まりの 黒板に かく 見本。わくが まだ 出ていなくても、なんの ことか 絵で 分かるように
  const it = [['のる', '#ffffff'], ['ぴったり', '#ffe48a'], ['落ちる', '#ffb0a0']], G = 7, M = 17, I = 32; c.save(); c.font = '900 15px ' + FONT;
  const ws = it.map(q => c.measureText(q[0]).width); let x = -(ws[0] + ws[1] + ws[2] + (I + G) * 3 + M * 2) / 2;
  it.forEach((q, i) => {
    const m = x + I / 2; c.lineCap = 'round';
    if (i < 2) {
      box(c, m - 16, y + 9, 32, 4, '#c79a6b'); // 屋根
      rr(c, m - 14, y - 12, 28, 20, 3); c.fillStyle = i ? 'rgba(255,214,60,.45)' : 'rgba(255,255,255,.25)'; c.fill(); c.strokeStyle = i ? '#ffd23c' : '#ffffff'; c.lineWidth = 2.6; c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]);
    } else { dot(c, m, y, 12, '#fff8e6'); line(c, m - 5, y - 5, m + 5, y + 5, '#d2452f', 4); line(c, m + 5, y - 5, m - 5, y + 5, '#d2452f', 4); }
    txt(c, q[0], x + I + G, y + 1, 15, q[1], 'left'); x += I + G + ws[i] + M;
  });
  c.restore();
}
/* ---------- 黒板の らくがき：左＝この授業で おきること、右＝さいごに くる ボス（いなければ 左と 同じ なかま）。読まなくても 絵で 分かるように。中心が (0,0)、±20 ---------- */
let CW = '#eef4e8'; // チョークの 色。chalkIcon が かく あいだだけ かえる
const BOSS_N = { boss1: '目覚まし時計', boss2: '目覚まし時計', boss3: '西日', boss4: 'となりのゼリー' };
function chalkIcon(id, col) { // 時間割の 小さい 絵（main.js の ttFill）
  const cv = el('canvas', 'ci'), b4 = CW; cv.width = 66; cv.height = 60; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', BOSS_N[id] || '');
  const c = cv.getContext('2d'); c.setTransform(1.4, 0, 0, 1.4, 33, 30); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 3.4; c.strokeStyle = c.fillStyle = CW = col;
  try { if (CHALK[id]) CHALK[id](c); } finally { CW = b4; }
  return cv;
}
const CHALK = {
  nap(c) { // ねている プリンと、頭の 上の 教室。1時間目に すること（大きい「あ」は 文の 書き出しに 見えた）
    c.beginPath(); c.moveTo(-13, -2); c.lineTo(13, -2); c.lineTo(18, 18); c.lineTo(-18, 18); c.closePath(); c.stroke();
    c.lineWidth = 2; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 6, 6, 3.2, 0.3, Math.PI - 0.3); c.stroke(); } dot(c, 0, 13, 1.5, CW);
    c.strokeRect(-8, -15, 16, 12); line(c, 0, -15, 0, -3, CW, 1.5); line(c, -8, -9, 8, -9, CW, 1.5);
  },
  none(c) { // 本
    c.beginPath(); c.moveTo(0, -9); c.quadraticCurveTo(-9, -16, -19, -11); c.lineTo(-19, 11); c.quadraticCurveTo(-9, 6, 0, 13); c.quadraticCurveTo(9, 6, 19, 11); c.lineTo(19, -11); c.quadraticCurveTo(9, -16, 0, -9); c.lineTo(0, 13); c.stroke();
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) line(c, d * 5, -3 + i * 6, d * 14, -5 + i * 6, CW, 1.6);
  },
  choir(c) { note(c, -11, 13, 7, CW); note(c, 7, 5, 7, CW); },
  run(c) { // 走る子
    dot(c, 6, -14, 5, CW); c.beginPath(); c.moveTo(3, -8); c.lineTo(-2, 3); c.lineTo(7, 9); c.lineTo(4, 18); c.moveTo(-2, 3); c.lineTo(-8, 11); c.lineTo(-17, 10); c.moveTo(2, -6); c.lineTo(11, -1); c.lineTo(17, -6); c.moveTo(2, -6); c.lineTo(-8, -7); c.lineTo(-12, 0); c.stroke();
  },
  size(c) { c.strokeRect(-19, 3, 13, 13); c.strokeRect(-2, -14, 21, 30); line(c, -2, 1, 19, 1, CW, 1.6); },
  lid(c) { // とじた 目と Z
    c.beginPath(); c.arc(-3, -4, 14, Math.PI * 0.12, Math.PI * 0.88); c.stroke(); for (let i = -1; i < 2; i++) line(c, -3 + i * 9, 10 - Math.abs(i) * 2.5, -3 + i * 12, 16 - Math.abs(i) * 3, CW, 2.2);
    txt(c, 'Z', 9, -11, 16, CW);
  },
  wind(c) { for (let i = 0; i < 3; i++) { const y = -9 + i * 10, x = [12, 17, 8][i]; c.beginPath(); c.moveTo(-18, y); c.lineTo(x - 6, y); c.quadraticCurveTo(x + 2, y, x + 1, y - 6); c.quadraticCurveTo(x - 2, y - 10, x - 6, y - 6); c.stroke(); } },
  dark(c) { c.beginPath(); c.arc(-1, 0, 15, Math.PI * 0.3, Math.PI * 1.5); c.quadraticCurveTo(-11, 3, 8, 12); c.stroke(); dot(c, 12, -9, 2.2, CW); dot(c, 15, 4, 1.7, CW); },
  boss1(c) { // 目覚まし時計
    c.beginPath(); c.arc(0, 2, 13, 0, TAU); c.stroke(); for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 9, -13, 5, Math.PI * (d < 0 ? 0.8 : 1.1), Math.PI * (d < 0 ? 1.9 : 2.2)); c.closePath(); c.fill(); line(c, d * 8, 13, d * 12, 19, CW, 2.4); }
    line(c, -7, -4, -3, -2, CW, 2); line(c, 7, -4, 3, -2, CW, 2); dot(c, -4, 2, 1.7, CW); dot(c, 4, 2, 1.7, CW); line(c, -3, 8, 3, 8, CW, 2);
  },
  boss3(c) { // 西日
    c.beginPath(); c.arc(0, 0, 9.5, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; line(c, Math.cos(a) * 13.5, Math.sin(a) * 13.5, Math.cos(a) * 19, Math.sin(a) * 19, CW, 2.4); }
    dot(c, -3.5, -1, 1.6, CW); dot(c, 3.5, -1, 1.6, CW); line(c, -2.5, 4.5, 2.5, 4.5, CW, 1.8);
  },
  boss4(c) { // となりの ゼリー
    c.beginPath(); c.moveTo(-18, 14); c.quadraticCurveTo(-18, 2, -14, -5); for (let i = 0; i < 3; i++) c.quadraticCurveTo(-14 + i * 9.4 + 4.7, -21, -14 + (i + 1) * 9.4, -5); c.quadraticCurveTo(18, 2, 18, 14); c.closePath(); c.stroke();
    dot(c, -5, 2, 1.9, CW); dot(c, 5, 2, 1.9, CW); c.beginPath(); c.arc(0, 6, 3.5, 0.2, Math.PI - 0.2); c.stroke();
  }
};
CHALK.boss2 = CHALK.boss1;
function chalkOf(P) { // 黒板の 左と 右の 絵。日替わりの 行事が ある 1時間目は その絵
  const g1 = P.gim && P.gim !== 'none' ? P.gim : P.gim2 || ''; return [g1 || 'nap',P.boss ? 'boss' + P.boss : g1 || 'none'];
}
function drawChalk(c, art, half) { // half：まんなかから 絵の 中心まで
  const j = CALM ? 0 : (Math.floor(S.t * 4) % 2 ? 0.05 : -0.05); // 手がきの 絵が こきざみに うごく
  [-1, 1].forEach((d, i) => {
    const f = CHALK[art[i]]; if (!f) return;
    c.save(); c.translate(d * half, 41); c.rotate(d * 0.06 + j * d); c.strokeStyle = CW; c.fillStyle = CW; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round'; f(c); c.restore();
  });
}
function drawGhost(c) {
  if (S.st !== 'play' || S.phase !== 'build' || !S.item || !teach() || S.banner || S.crisis || S.dream || (S.cut && topSpot().y - RH < L.spoon + 98) || lessonOn()) return; // 組み合わせの 帯に かさなる 高さの ときだけ 出さない
  const q = topSpot(), w = S.item.w, dx = S.spx - q.x, just = Math.abs(dx) <= snapW(q.n), ok = Math.abs(dx) <= dropLim(q, w);
  const busy = S.pops.some(p => p.t < 0.9 && popY(p) + subH(p) > q.y - RH - 24), k = clamp((S.itemT - 0.2) * 5, 0, 1) * (busy ? 0.35 : 1); if (k <= 0) return; // けっかの 文字を 読んでいる あいだは うすく
  if (!ok && (S.cut || S.slipT > 0)) return; // 組み合わせの 帯と「つるっ」を 読んでいる あいだは、×を 出さない（落ちた 部屋・文字・×を いちどに 見せない）
  c.save(); c.globalAlpha = ok ? k : k * 0.8;
  if (!ok) { // 屋根の 高さに 小さい ×と、外へ すべる 短い 矢じるし だけ。画面を 縦に よこぎらない
    const d = dx < 0 ? -1 : 1; c.translate(S.spx, q.y - RH + 12); c.lineCap = 'round'; c.lineJoin = 'round';
    for (const p of [[6.5, '#fff8e6'], [3, '#d2452f']]) { c.strokeStyle = p[1]; c.lineWidth = p[0]; c.beginPath(); c.moveTo(d * 2, 14); c.quadraticCurveTo(d * 8, 20, d * 9, 32); c.moveTo(d * 9 - 6, 26); c.lineTo(d * 9, 33); c.lineTo(d * 9 + 6, 26); c.stroke(); }
    dot(c, 0, 0, 11, '#fff8e6'); line(c, -4.5, -4.5, 4.5, 4.5, '#d2452f', 3.6); line(c, 4.5, -4.5, -4.5, 4.5, '#d2452f', 3.6);
    if (S.log.length < 3) txt(c, '落ちる', 0, -21, 13, '#d2452f', 'center', '#fff8e6', 5); // しるしの 意味は、はじめの 3部屋だけ ことばでも
    c.restore(); return;
  }
  const rot = q.n ? roomPos(q.n - 1).rot : 0;
  c.translate(just ? q.x : S.spx, q.y + (just ? 0 : slopeY(rot, dx))); c.rotate(rot); // わくも 屋根の 坂に そわせる
  rr(c, -w / 2, -RH, w, RH, 4); c.fillStyle = just ? 'rgba(255,214,60,.5)' : 'rgba(255,255,255,.45)'; c.fill();
  c.strokeStyle = '#6b3416'; c.lineWidth = just ? 6.5 : 5; c.stroke(); // こげ茶の 上に 白か 金の 点線。空の色に まぎれない
  c.setLineDash([9, 4]); c.strokeStyle = just ? '#ffd23c' : '#ffffff'; c.lineWidth = just ? 4 : 2.8; c.stroke(); c.setLineDash([]);
  c.restore();
}

/* ---------- 熟睡タイム：「ぴったり」を 3回 つづけると はじまる。S.zz：いま 何回 つづいているか（熟睡の あいだは 数えない） ---------- */
const zzOn = () => !S.newbie; // はじめての登校では 出さない（6時間目は、風と 起きなおす 時計だけで いっぱい）。2回目の 登校の 1時間目から
const ZZ = 3, feverT = () => 9 + pk('zz') * 4; // つづける 回数と、熟睡の 秒数（校則「いびきは 元気よく」で のびる）
const reach = () => S.st === 'play' && zzOn() && S.fever <= 0 && S.zz === ZZ - 1; // あと1回。旗が 紫に なり、「ぴったり」の 幅が 少し 広がる（main.js の snapW）
SFX.fever = () => {
  [0, 4, 7, 9, 11, 14].forEach((d, i) => { tone(degHz(d, 392), { d: 1.4, v: 0.1, dl: i * 0.09 }); tone(degHz(d, 784), { d: 0.8, v: 0.035, dl: i * 0.09 + 0.04 }); });
  tone(98, { to: 65, d: 1.2, v: 0.2, w: 'triangle' });
};
SFX.zz = n => tone(degHz(n * 2, 196), { to: degHz(n * 2 - 2, 196), d: 0.4, v: 0.13, w: 'triangle' });
function gainZ(x, y) {
  if (!zzOn() || S.fever > 0 || S.zz >= ZZ) return;
  S.zz++; S.zzT = 1; if (S.zz >= ZZ) S.zp = 1; SFX.zz(S.zz); if (S.zz === ZZ - 1) [7, 9, 11].forEach((d, i) => tone(degHz(d, 392), { d: 0.35, v: 0.05, w: 'triangle', dl: 0.55 + i * 0.1 })); // あと1回：つぎを 期待させる のぼる 音
  S.parts.push({ k: 'z', x: x + 40, y: y - 40, vx: 20, vy: -90, g: 0, l: 1.1, m: 1.1, r: 15, c: '#c9b6ff' });
}
function loseZ() { if (S.fever <= 0 && S.zz < ZZ) S.zz = 0; } // 連続が 切れたら はじめから。3回 そろって 始まりを 待っている あいだは 消さない
function startFever() {
  diary('fever', 3, '熟睡タイムが きた。たいこを たたいても 起きなかった。');
  S.zz = 0; S.zp = 1; S.fever = feverT(); S.fevers++; SAVE.fv = (Number(SAVE.fv) || 0) + 1; save();
  S.av *= 0.3; heal(20); SFX.fever(); S.sqv += 90;
  S.cut = { p: { n: '熟睡タイム', d: '起きない！ 得点2倍！ この授業は 花まる' }, t: 0, d: 1.9, isNew: false };
  say('ぐう…… ぐう……', 3); S.sayT = 11;
  for (let i = 0; i < 12; i++) S.parts.push({ k: 'star', x: -150 + i * 27, y: L.top + 10 - (i % 3) * 18, vx: 0, vy: -110 - Math.random() * 90, g: 0, l: 1.3, m: 1.3, r: 5, c: i % 2 ? '#ffe48a' : '#c9b6ff' });
}
function feverTick(dt) {
  S.zzT = Math.max(0, S.zzT - dt * 2.5);
  // 黒板や カットインが 消えてから はじめる（9秒を むだにしない・新発見の 表示を 消さない）
  if (S.fever <= 0 && S.zz >= ZZ && S.phase === 'build' && !S.banner && !S.cut && !S.fall) { startFever(); return; }
  if (S.fever <= 0) return;
  const b4 = Math.ceil(S.fever); S.fever -= dt;
  if (S.fever < 3 && Math.ceil(S.fever) < b4 && S.fever > 0) SFX.tick();
  if (S.fever <= 0) { S.fever = 0; pop('あさい ねむりに もどった', 0, roofY(),'#54608f', 16); tone(392, { to: 262, d: 0.5, v: 0.1, w: 'triangle' }); }
}
function drawFeverBg(c) { // 夜の色と 星と 流れるZ
  const on = S.st === 'play' && S.fever > 0;
  S.fk = lerp(S.fk, on ? 1 : 0, on ? 0.12 : 0.07); if (S.fk < 0.01) return;
  const W = L.vw, gr = c.createLinearGradient(0, 0, 0, L.top + 90);
  gr.addColorStop(0, 'rgba(46,40,120,' + 0.82 * S.fk + ')'); gr.addColorStop(1, 'rgba(176,122,196,' + 0.5 * S.fk + ')');
  c.fillStyle = gr; c.fillRect(-W / 2 - 12, 0, W + 24, L.H);
  c.globalAlpha = S.fk;
  for (let i = 0; i < 30; i++) dot(c, ((i * 149) % W) - W / 2, 96 + (i * 83 + S.t * (6 + i % 4 * 3)) % Math.max(80, L.base - 110), 0.8 + 1.1 * Math.abs(Math.sin(S.t * 2 + i)), '#fff6c8');
  for (let i = 0; i < 7; i++) {
    const p = (S.t * 0.16 + i / 7) % 1; c.globalAlpha = S.fk * 0.34 * Math.sin(p * Math.PI);
    txt(c, 'Z', ((i * 97) % W) - W / 2 + Math.sin(S.t + i) * 12, lerp(L.top + 20, 110, p), 26 + (i % 3) * 14, '#efe6ff');
  }
  c.globalAlpha = 1;
}
function drawStreak(c, x, y, on) { // 屋根の 旗の 右：「ぴったり」が つづいている ことと、あと何回で 熟睡か。数える 表示は ここだけ（on：いま 落とすと「ぴったり」）
  if (S.st !== 'play' || S.fever > 0 || (S.newbie && S.period < 3)) return; // はじめての登校の 2時間目までは 数えて 見せない
  const s = !zzOn() ? (S.combo > 1 ? S.combo + '連続中' : '') : S.zz > 0 && S.zz < ZZ ? 'あと' + (ZZ - S.zz) + '回で 熟睡' : ''; if (!s) return;
  const last = reach(), z = (last ? 15 : 13) + Math.sin(S.zzT * Math.PI) * 4 + (last && !CALM ? Math.sin(S.t * 8) * 0.6 : 0);
  c.font = '900 16px ' + FONT; const w = c.measureText(s).width; // 画面の はしで 切れないよう 左へ よせる。はばは いちばん 大きい ときで はかる
  txt(c, s, Math.min(x, L.vw / 2 - 8 - w), y, z, on ? '#d2452f' : last ? '#7a5ac0' : zzOn() ? '#54608f' : '#a86a12', 'left', '#fff8e6', 5);
}
AWARDS.push({ id: 'fever', n: 'ぐっすり 賞', d: '熟睡タイムに 合計5回 入る', u: 10, ok: r => (Number(r.V.fv) || 0) >= 5 });

/* ---------- 1時間ごとの 評価：先生が 空に 赤ペンで「花まる」を かく ---------- */
// 花まるの 条件は「その授業で 熟睡させた」だけ（S.zp：この授業で「ぴったり」が 3連続 そろったか、熟睡タイムに 入った）。べつの 数えかたを 作らない
const MARK_SAY = ['', 'なんとか できました', '静かに できました', 'たいへん よく ねています'];
function markPeriod(w) { // 3：花まる 2：まる 1：済。w：かきはじめるまでの 秒数
  const r = S.zp ? 3 : S.misses > S.pm || S.rang ? 1 : 2, b = S.boss; // S.rang：チャイムが 鳴って しまった 授業を「静かに できました」と ほめない
  S.marks[S.period] = r; if (r < 2) return r;
  S.mark = { r: r, t: -w, x: b && b.kind === 'alarm' ? (b.x > 0 ? -95 : 95) : 0 }; // ねている 目覚ましに かさねない
  for (let i = 0; i < (r === 3 ? 4 : 1); i++) after(w + 0.15 + i * 0.22, () => { if (S.st === 'play') noise({ d: 0.13, v: 0.09, f: 2600, fto: 4200 }); });
  if (r === 3) {
    S.hana++; diary('hana', 2, '花まるを もらった。先生の 赤ペンが 1本 なくなった。');
    after(w + 1, () => { if (S.st !== 'play' || !S.mark) return; SFX.coin(); buzz(18); burst(S.mark.x, markY(), 14, ['#ffe48a', '#fff', '#ff9f8a'], 170, 'star'); });
    if (S.saved && !easy() && (S.mode === 'endless' || S.period < 6)) { // つかった 二度寝を とりもどす（ためられるのは 1回ぶん）
      S.saved = false; after(w + 1.1, () => { if (S.st === 'play') { SFX.heal(); pop('二度寝が もう1回 できる！', 0, L.top + 56, '#2f5b4a', 18); } });
    }
  }
  return r;
}
const markY = () => Math.max(140, topSpot().y - 122);
function drawMark(c) { // かいている とちゅうも 見せる
  const m = S.mark; if (!m || S.st !== 'play' || S.phase !== 'end') return;
  const t = m.t - 0.12; if (t <= 0) return;
  const path = (n, f) => { c.beginPath(); for (let i = 0; i <= n; i++) f(i); c.stroke(); };
  const pen = () => {
    if (m.r === 2) { const n = Math.ceil(clamp(t / 0.4, 0, 1) * 48); path(n, i => { const a = -1.9 - i / 48 * TAU * 1.04, q = 35 + i * 0.05; c.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.94); }); return; }
    const n = Math.ceil(clamp(t / 0.42, 0, 1) * 90); path(n, i => { const a = i / 90 * TAU * 2.6, q = 3 + a * 1.35; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }); // うずまき
    const k = clamp((t - 0.42) / 0.42, 0, 1) * 8; // 花びら
    for (let j = 0; j < k; j++) { const a = j * TAU / 8 + 0.2, w = 1.75 * (2 * Math.min(1, k - j) - 1); c.beginPath(); c.arc(Math.cos(a) * 31, Math.sin(a) * 31, 12.5, a - 1.75, a + w); c.stroke(); }
  };
  const pop1 = m.r === 3 ? clamp((t - 0.86) * 5, 0, 1) : 1, s = 1 + Math.sin(pop1 * Math.PI) * (m.r === 3 ? 0.16 : 0);
  c.save(); c.translate(m.x, markY()); c.rotate(-0.1); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#fff8e6'; c.lineWidth = 9; pen(); c.strokeStyle = '#d2452f'; c.lineWidth = 4.5; pen(); c.restore();
}
AWARDS.push({ id: 'hana', n: '花まる 賞', d: '1回の登校で 花まるを 2こ もらう', u: 8, ok: r => r.S.hana >= 2 });

/* ---------- 「ぴったり」3連続から：屋根から プリンの ふちへ 万国旗が はられる。6連続からは 金と白。文字は 出さない ---------- */
const GAR_N = 3, GAR_COL = ['#d2452f', '#fffdf3', '#2f5d8c', '#ffd23c', '#e2607a'];
function drawGarland(c) { // 部屋より 奥に かく（名札を かくさない）
  const on = S.st === 'play' && S.combo >= GAR_N && S.rooms.length > 0;
  S.gar = lerp(S.gar, on ? 1 : 0, on ? 0.07 : 0.16); if (S.gar < 0.02) { S.garP = null; return; }
  const q = topSpot(), G = S.garP || (S.garP = { x: q.x, y: q.y }), gold = S.combo >= GAR_N * 2;
  G.x = lerp(G.x, q.x, 0.18); G.y = lerp(G.y, q.y, 0.18); // 1階 ふえるたびに するすると のぼる
  for (const d of [-1, 1]) {
    const x0 = G.x, y0 = G.y + 3, x2 = d * 133 + S.s, y2 = surfY() + 8, x1 = (x0 + x2) / 2 + d * 30, y1 = (y0 + y2) / 2 + 12 + Math.sin(S.t * 1.4 + d) * 4;
    const at = (a, b, e, u) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * b + u * u * e;
    c.strokeStyle = '#fff8e6'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0);
    for (let i = 1; i <= 16; i++) { const u = i / 16 * S.gar; c.lineTo(at(x0, x1, x2, u), at(y0, y1, y2, u)); }
    c.stroke();
    const n = clamp(Math.round(Math.hypot(x2 - x0, y2 - y0) / 21), 3, 14);
    for (let i = 1; i <= n; i++) {
      const u = i / (n + 1); if (u > S.gar) break;
      c.save(); c.translate(at(x0, x1, x2, u), at(y0, y1, y2, u)); c.rotate(Math.sin(S.t * 3 + i * 0.9) * 0.22);
      c.fillStyle = gold ? (i % 2 ? '#ffd23c' : '#fffdf3') : GAR_COL[i % GAR_COL.length]; c.strokeStyle = 'rgba(74,42,22,.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.lineTo(0, 13); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  }
}

/* ---------- 10階ごとの お祝い ---------- */
function milestone() { // 階数が 記録に なる「終わらない放課後」だけ。6時間の 登校では、組み合わせや 熟睡の 帯と かさなって 読むものが ふえるので 出さない
  if (S.mode !== 'endless') return;
  const m = Math.floor(S.floors / 10); if (m <= S.mile) return; S.mile = m;
  after(S.cut ? cutLeft() + 0.1 : 0.2, () => {
    if (S.st !== 'play' || S.crisis || S.dream || S.cut || S.phase !== 'build') { if (S.mile === m) S.mile = m - 1; return; } // いまは 祝えない。つぎに 積んだとき あらためて
    const v = Math.round(m * 300 * scoreMul()); S.score += v; heal(10); SFX.pair(true);
    S.cut = { p: { n: m * 10 + '階 到達', d: (MILES[m] || 'まだ 寝ている。すごい') + '　+' + v }, t: 0, d: 1.9, isNew: false };
  });
}

/* ---------- ボス戦の ねらい ---------- */
function aimX(b) { // 布団が 時計の 高さに とどくまでの 秒数ぶん、時計の 先を よむ（落ちる 速さは main.js の drop と play に あわせる）
  const h = Math.max(0, b.y - 15 - L.spoon), t = (Math.sqrt(8100 + 3000 * h) - 90) / 1500;
  return clamp(b.x + (b.vx || 0) * t, -125, 125);
}
function drawAim(c) {
  const b = S.boss; if (S.st !== 'play' || S.phase !== 'boss' || !b || b.st !== 'fight' || b.kind === 'jelly' || !S.item || S.banner || S.crisis) return;
  let hit;
  if (b.kind === 'sun') {
    const i = paneAt(b, S.spx); hit = !b.panes[i].on;
    c.strokeStyle = hit ? '#d2452f' : 'rgba(255,255,255,.6)'; c.lineWidth = hit ? 4 + Math.sin(S.t * 12) : 2; c.strokeRect(-PANE * 2 + i * PANE + 4, b.y + 3, PANE - 8, 70);
  } else {
    const ax = aimX(b); hit = Math.abs(S.spx - ax) < 44; // いま 落とした 布団が とどくときの、時計の 位置で きめる
    c.strokeStyle = '#fff8e6'; c.lineWidth = 6; c.beginPath(); c.ellipse(ax, b.y, 40, 34, 0, 0, TAU); c.stroke();
    c.strokeStyle = '#d2452f'; c.lineWidth = hit ? 4 : 2.5; if (!hit) c.setLineDash([7, 6]); c.beginPath(); c.ellipse(ax, b.y, 40, 34, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.setLineDash([6, 6]); line(c, S.spx, L.spoon + 20, S.spx, b.y + 28, hit ? '#d2452f' : 'rgba(74,42,22,.45)', hit ? 3 : 2); c.setLineDash([]);
  }
  if (hit) txt(c, 'いま！', S.spx, L.spoon - 40, 17, '#d2452f', 'center', '#fff8e6', 6);
}

/* ---------- 校則カードの絵。中心が (0,0)、±24 ---------- */
const PERK_ART = {
  rush(c) {
    c.fillStyle = '#d2452f'; rr(c, -20, -12, 40, 28, 5); c.fill(); c.fillStyle = '#fff'; rr(c, -17, -9, 21, 22, 3); c.fill(); dot(c, -6.5, 2, 4, '#d2452f');
    c.fillStyle = '#ffd24a'; rr(c, 6, -9, 11, 10, 2); c.fill(); c.fillStyle = '#5f9f4a'; rr(c, 6, 3, 11, 10, 2); c.fill();
  },
  zz(c) { txt(c, 'Z', -8, 7, 32, '#7a5ac0', 'center', '#fff', 5); txt(c, 'Z', 13, -10, 21, '#7a5ac0', 'center', '#fff', 5); },
  walk(c) {
    c.save(); c.scale(1.7, 1.7); kid(c, 1, 11, 1, 0, 1); c.restore();
    for (let i = 0; i < 3; i++) line(c, -20, -6 + i * 9, -11, -6 + i * 9, '#8a5a2c', 2.5);
    line(c, -18, 18, 18, -18, '#d2452f', 4);
  },
  felt(c) {
    for (const d of [-1, 1]) { c.save(); c.translate(d * 9, d * 3); c.rotate(-0.12); c.fillStyle = '#fffdf3'; c.strokeStyle = '#8a5a2c'; c.lineWidth = 2; rr(c, -7, -17, 14, 34, 7); c.fill(); c.stroke(); c.fillStyle = '#d2452f'; rr(c, -6, -16, 12, 9, 5); c.fill(); line(c, -5, -2, 5, -2, '#8a5a2c', 2); c.restore(); }
  },
  blank(c) {
    mini(c, 0, 18, 20, 0, false); line(c, -9, -1, -3, -1, '#6b3416', 2); line(c, 3, -1, 9, -1, '#6b3416', 2);
    c.fillStyle = '#6fa3c4'; rr(c, -22, 4, 44, 16, 5); c.fill(); box(c, -22, 7, 44, 4, '#dff0fa'); for (let i = 0; i < 4; i++) dot(c, -15 + i * 10, 15, 2, '#dff0fa');
  },
  head(c) {
    c.fillStyle = '#4a4038'; rr(c, -17, 8, 34, 16, 7); c.fill(); c.fillStyle = '#ffd6ae'; c.beginPath(); c.ellipse(0, -4, 14, 17, 0, 0, TAU); c.fill();
    dot(c, -14, -4, 4.5, '#c9c4bd'); dot(c, 14, -4, 4.5, '#c9c4bd'); line(c, -8, -6, -3, -6, '#3a2418', 2.2); line(c, 3, -6, 8, -6, '#3a2418', 2.2);
    c.fillStyle = '#c9c4bd'; c.beginPath(); c.ellipse(0, 4, 10, 3.6, 0, 0, TAU); c.fill();
  },
  max(c) {
    dot(c, -4, 2, 17, '#ffd24a'); dot(c, 4, -4, 15, '#fff1c4'); txt(c, 'Z', 8, 6, 17, '#54608f'); txt(c, 'Z', 17, -10, 12, '#54608f');
  },
  slow(c) {
    c.save(); c.rotate(-0.6); c.strokeStyle = '#7f8c93'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 0); c.lineTo(24, 0); c.stroke();
    c.fillStyle = '#cfd9de'; c.strokeStyle = '#66737a'; c.lineWidth = 2; c.beginPath(); c.ellipse(-8, 0, 14, 10, 0, 0, TAU); c.fill(); c.stroke(); c.lineCap = 'butt'; c.restore();
    txt(c, '徐行', 3, 17, 13, '#d2452f', 'center', '#fff', 4);
  },
  soft(c) {
    for (const d of [-1, 1]) dot(c, d * 11, -14, 6, '#e8b53c'); dot(c, 0, 0, 18, '#d2452f'); dot(c, 0, 0, 14, '#fffdf3');
    line(c, -7, -2, -3, -2, '#4a2a16', 2); line(c, 3, -2, 7, -2, '#4a2a16', 2); line(c, -5, 6, 5, 6, '#a5372a', 2); line(c, 0, 1, 0, 11, '#ffdcb8', 5);
  },
  snap(c) { txt(c, '≒', 0, 1, 40, '#2f5b4a'); },
  pair(c) { c.save(); c.scale(1.45, 1.45); kid(c, -7.5, 14, 1, 0, 1); kid(c, 7.5, 14, 4, 0, 1); c.restore(); heart(c, 0, -15, 6, '#e2607a'); },
  mat(c) {
    for (let i = 0; i < 2; i++) { c.fillStyle = i ? '#6fa3c4' : '#86b7d4'; c.strokeStyle = '#3d6c8a'; c.lineWidth = 1.5; rr(c, -22 + i, 10 - i * 10, 44 - i * 2, 10, 4); c.fill(); c.stroke(); }
    c.save(); c.translate(0, 1); c.scale(1.2, 1.2); usagi(c, 0, 0, '#c99b6d', 0); c.restore();
  },
  time(c) {
    c.fillStyle = '#e8b53c'; c.strokeStyle = '#7a4b12'; c.lineWidth = 2; c.beginPath(); c.moveTo(-17, 11); c.quadraticCurveTo(-11, 6, -11, -5); c.quadraticCurveTo(-10, -17, 0, -17); c.quadraticCurveTo(10, -17, 11, -5); c.quadraticCurveTo(11, 6, 17, 11); c.closePath(); c.fill(); c.stroke();
    dot(c, 0, 15, 4, '#7a4b12'); txt(c, '+6', 0, 0, 13, '#4a2a16');
  }
};
function perkIcon(id) {
  const cv = el('canvas', 'pi'); cv.width = cv.height = 112; cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 56, 56); dot(c, 0, 0, 27, '#ffeeb8');
  if (PERK_ART[id]) PERK_ART[id](c);
  return cv;
}

/* ---------- えらんだ校則が 見た目にも 出る：毛布・マットと うさぎ（draw.js の drawPudding から よぶ）。文字は 出さない。
   ほかに、フェルトは main.js の draw、徐行の 標識と 時計の マスクは draw.js ---------- */
function drawWear(c, pts, T, B, xs) {
  if (pk('blank')) { // 口より 下に かける。起きると ずり落ちる
    S.blK = CALM ? 1 : Math.min(1, S.blK + 0.035); // えらんだ しゅんかん、下から するすると かかる（0〜1）
    const off = (S.woke ? Math.pow(Math.max(0, S.wakeT - WAKE_AT), 2) * 260 : 0) + Math.pow(1 - S.blK, 2) * 60, y = Math.max(lerp(T, B, 0.62) + 44, B - 36) + Math.sin(S.t * 1.5) * 1.5 + off;
    if (y < B) {
      const hem = x => y + Math.sin(x * 0.045 + 1) * 2.5, edge = (h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-200, B + 4); for (let x = -200; x <= 200; x += 20) c.lineTo(x, hem(x) + h); c.lineTo(200, B + 4); c.closePath(); c.fill(); };
      c.save(); pudPath(c, pts); c.clip();
      edge(-2.5, 'rgba(74,42,22,.22)'); edge(0, '#fffdf3'); edge(8, '#6fa3c4');
      for (let i = -9; i <= 9; i++) for (let j = 0; j < 2; j++) dot(c, i * 20 + j * 10 + xs * 0.15, hem(i * 20) + 15 + j * 11, 2.6, '#dff0fa');
      c.restore();
    }
  }
  const n = S.st === 'play' ? Math.min(4, S.mat) : 0; // のこりの マットの 数だけ、校舎の 両わきに しく
  for (let i = 0; i < n; i++) {
    const d = i % 2 ? 1 : -1, x = d * 88, y = T + waveAt(x) + 2 - (i >> 1) * 6;
    c.fillStyle = i >> 1 ? '#86b7d4' : '#6fa3c4'; c.strokeStyle = '#3d6c8a'; c.lineWidth = 1.2; rr(c, x + xs - 15, y - 3, 30, 6, 2.5); c.fill(); c.stroke();
  }
  if (n && pk('mat')) usagi(c, -88 + xs, T + waveAt(-88) - 1 - (n > 2 ? 6 : 0) - Math.max(0, Math.sin(S.t * 3)) * 4, '#c99b6d', 0);
}

/* ---------- 校則えらびの「おすすめ」：ここまでに いちばん ねむりを へらした 原因（通知表の「起きた 原因」と 同じ 数えかた）に きく 校則。
   左の ものほど よく きく。配られた 3枚に 無ければ、だれにでも 役に 立つ「max」「blank」。なれた人（8回目から）には 出さない ---------- */
const REC = { land: ['felt', 'snap', 'slow'], drop: ['mat', 'felt', 'slow'], sway: ['walk'], chime: ['time', 'soft'], alarm: ['soft'], sun: ['soft'], jelly: ['felt'], room: ['soft'] }; // felt は 落とした 音と ゼリーの声、soft は 日ざしと 放送室にも きく（main.js の hurt を よぶ 所）
const REC_SAY = { land: 'ズレる 失敗に きく', drop: '落とす 失敗に きく', sway: 'ゆれに きく', chime: 'チャイムに きく', alarm: '目覚ましに きく', sun: 'まぶしさに きく', jelly: 'ゼリーの 声に きく', room: '部屋の 音に きく' }; // 札に そえる 理由。REC と 同じ 名前で 足す
function recPerk(ids) { // {id：校則, s：すすめる 理由}。すすめない ときは id なし
  if (SAVE.tot.plays >= 8 || !Object.keys(S.why).some(k => k !== 'just')) return {}; // まだ ねむりを へらしていない 人には すすめない
  const k = topWhy(), has = id => ids.indexOf(id) >= 0, a = (REC[k] || []).find(has);
  if (a) return { id: a, s: REC_SAY[k] };
  return { id: ['max', 'blank'].find(has), s: 'ねむりが もどる' };
}

/* ---------- 起きた原因と 次の目標 ---------- */
const WHY = {
  land:  ['ズレて 積んだ 音', '屋根の 旗が 金色に なったら タップ。1往復 待っても 大丈夫。'],
  drop:  ['教室を 落とした 音', 'あわてず、スプーンが 屋根の 旗の 上に くるまで 待とう。'],
  sway:  ['校舎の ゆれ', 'なでると ゆれが 止まり、かたむきも まっすぐに もどる。'],
  chime: ['チャイム', '鳴るたびに 音が 大きくなる。待ちすぎず 次を 落とそう。'],
  alarm: ['目覚まし時計', 'スプーンが 赤い輪の 上に きたら、布団を 落とそう。'],
  sun:   ['まぶしい 日ざし', 'あいた窓の 上で 落とす。1まい しめると 時間が のびる。'],
  jelly: ['となりの ゼリー', '赤い声だけ、高いうちに タップ。「おやすみ」は そのまま。'],
  room:  ['うるさい 部屋の 音', '放送室などは、ねむりが たっぷり あるときに 積もう。'],
  chalk: ['夢の中の チョーク', '白い チョークは さわらずに 見おくろう。'],
  self:  ['「押すな」を 押した', '気になる きもちは わかる。つぎは 押さずに 下校まで。']
};
const GOALS = ['hana', 'clear', 'lunch', 'just', 'pair4', 'fever', 'dream', 'under', 'tall', 'sweep', 'rooms', 'day', 'pairs', 'night', 'clean', 'just2', 'pairAll'];
function nearMiss() { // あと 少しだったら、どれだけ おしかったかを 通知表で つたえる
  const b = S.boss, left = S.goal - S.placed;
  if (S.phase === 'build') return left > 0 && left <= 2 ? 'あと ' + left + '部屋で ' + (S.pd.boss ? 'ボスまで 行けた' : S.period + '時間目 クリアだった') : '';
  if (S.phase !== 'boss' || !b || b.st !== 'fight') return '';
  if (b.kind === 'jelly') return b.need - b.got <= 3 ? 'あと ' + (b.need - b.got) + 'こ 割れば ゼリーが 帰った' : '';
  if (b.kind === 'sun') { const n = b.panes.filter(p => !p.on).length; return !b.again && n <= 2 ? 'カーテン あと ' + n + 'まいだった' : ''; }
  return !b.snooze && b.hp <= 2 ? '布団 あと ' + b.hp + 'まいで 時計が ねた' : '';
}
function fillTip(woke, isNew, bk) {
  const b = $('rTip'); b.textContent = '';
  if (woke) {
    if (S.near) b.appendChild(el('b', '', 'おしい！ ' + S.near));
    const k = topWhy(), w = WHY[k] || WHY.land;
    b.appendChild(el('b', '', '起きた 原因：' + w[0])); b.appendChild(el('span', '', ((k === 'land' || k === 'drop') && habit()) || w[1]));
    if (S.mode === 'story' && SAVE.tired) b.appendChild(el('span', '', 'プリンも つかれた。次は 少し 起きにくい。'));
    if (S.mode !== 'endless' && S.table[6]) { // 6時間の うち どこで 起きたか。校則えらびの 時間割と 同じ 絵
      const t = el('div', 'tt'); b.appendChild(el('span', 'goal', '開校まで あと ' + (7 - S.period) + '時間だった')); ttFill(t, S.period - 1, '起床'); b.appendChild(t);
    }
  }
  const vn = visits(), gap = (SAVE[bk] || 0) - S.score, id = GOALS.find(q => !SAVE.aw[q] && !(q === 'lunch' && nextGuest() === 4)), /* つぎが ゼリーの 登校なら 給食は 出ないので、目標に しない */ a = AWARDS.find(q => q.id === id);
  const day1 = woke && S.mode === 'story' && !SAVE.clears; // まだ 完走していない人の 目標は、表彰状や 点数より「つぎの 時間目」。まだ 知らない ことばを 出さない
  const s = day1 ? (S.period < 6 ? (S.period + 1) + '時間目まで 起こさない' : 'ボスを 寝かせて 開校する') : !isNew && gap > 0 && gap < S.score * 0.5 ? 'あと ' + (gap + 1).toLocaleString('ja-JP') + '点で 新記録' : a ? a.d + '（' + a.n + '）' : '最高点を のばす';
  b.appendChild(el('span', 'goal', '次の 目標：' + s));
  if (S.opened) b.appendChild(el('span', 'news', 'タイトルに「終わらない放課後」' + (shopOn() ? 'と「きょうの時間割」' : '') + 'が ふえた')); // 4時間目まで 行けた
  if (!woke && SAVE.clears === 1) b.appendChild(el('span', 'news', 'タイトルに「深夜補習」が ふえた')); // はじめての 完走
  if (!woke && !SAVE.aw.wake1) b.appendChild(el('span', 'news', '「II」の 中に、押しては いけない ボタンが ある')); // 1回も 起こさずに 完走した人は、校舎が 飛ぶ ところを まだ 見ていない
  if (S.mode === 'story' && S.bossKind && SAVE.mini.jelly && !SAVE.mini.sun && SAVE.guest === 4) b.appendChild(el('span', 'news', '次に 最初から 登校すると、ゼリーは 休み。かわりに 給食と、5時間目の 西日')); // はじめて ゼリーに 会った あと
  if (NEWS[vn]) b.appendChild(el('span', 'news', (woke && S.period > 1 && S.mode === 'story' ? '次に 最初から 登校すると：' : '次の 登校から：') + NEWS[vn])); // 「○時間目から」の つづきでは 出てこないので、「最初から」と ことわる
}
