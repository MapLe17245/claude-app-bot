'use strict';
/* 絵はぜんぶ Canvas で描く。座標は 画面中央が x=0 */

const FONT = '"Hiragino Maru Gothic ProN","BIZ UDPGothic","Yu Gothic UI","Meiryo",sans-serif';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
function box(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function line(c, x1, y1, x2, y2, col, w) {
  c.strokeStyle = col; c.lineWidth = w || 1.5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function txt(c, s, x, y, size, col, al, out, ow) {
  c.font = '900 ' + size + 'px ' + FONT; c.textAlign = al || 'center'; c.textBaseline = 'middle';
  if (out) { c.lineJoin = 'round'; c.strokeStyle = out; c.lineWidth = ow || 4; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}

// 「タップで ○○」の 札：クリーム色の 札に こげ茶の 文字。小さい 白文字に 太い ふちを つけると、字が つぶれて 読めなかった
function tapTip(c, s, y, size) {
  c.font = '900 ' + size + 'px ' + FONT; const w = c.measureText(s).width + 22, h = size + 9;
  c.fillStyle = 'rgba(255,248,230,.95)'; rr(c, -w / 2, y - h / 2, w, h, h / 2); c.fill(); txt(c, s, 0, y + 0.5, size, '#4a2a16');
}

/* ---------- 生徒 ---------- */
const HAIR = ['#3b2a20', '#5a3a22', '#20242e', '#7a4a2a'];
const CLOTH = ['#2f5d8c', '#c9503f', '#3f7d5a', '#e0a52e', '#7a5a9a'];
// mood 0:ふつう 1:びっくり 2:ねてる 3:歌ってる
// 完走した 夜の 学校では、部屋の 生徒は もう 帰っている（1：いる 0：いない）。あかりと、校長先生・残業の 先生・うさぎ・倉庫の だれかは のこる
const afterBye = () => S.st === 'result' && !S.woke && S.mode !== 'night'; // 完走した あとの 通知表。うしろは 夜の 学校の まま
const leftK = () => afterBye() ? 0 : S.ending && S.mode !== 'night' ? clamp(1 - S.ending.t, 0, 1) : 1;
let kidK = 1; // いま かく 生徒の こさ。drawRoom が 部屋の 中を かく あいだだけ かえる
// 部屋の 中の 脇役の 大きさ。右がわで 1.2より 大きいと、頭が 右上の 名札（下の はしは 床から 29上）に かくれる。左の 主役は kidB で 1.5倍に かく
// 階段は 天井、校長室は となりの 生徒、パソコン室は 画面に かかるので、もとの 大きさ
const KID_Z = 1.16, KID_ZS = { stair: 1, head: 1, pc: 1, science: 1.1, library: 1.04 };
let kidZ = 1; // drawRoom が 部屋の 中を かく あいだだけ かえる
let kidV = 0; // 生徒の 顔ぶれ（部屋の v）。同じ 部屋が 2つ ならんでも、ちがう 生徒が いる べつの 部屋だと 分かるように。これも drawRoom だけが かえる
const newV = () => (Math.random() * 20) | 0; // 髪 4種 × 服 5種
function kid(c, x, y, sd, mood, t) {
  if (kidK <= 0) return;
  if (kidK < 1) { const k = kidK, a = c.globalAlpha; kidK = 1; c.globalAlpha = a * k; kid(c, x, y, sd, mood, t); c.globalAlpha = a; kidK = k; return; }
  if (kidZ !== 1) { const z = kidZ; kidZ = 1; c.save(); c.translate(x, y); c.scale(z, z); kid(c, 0, 0, sd, mood, t); c.restore(); kidZ = z; return; } // 足もとを 軸に 大きくする
  sd += kidV; // 上の 2つは 自分を よびなおすので、足すのは ここで 1回だけ
  c.fillStyle = CLOTH[sd % 5]; rr(c, x - 4.5, y - 9, 9, 9, 3); c.fill();
  dot(c, x, y - 13, 5.4, '#ffdcb8');
  c.fillStyle = HAIR[sd % 4]; c.beginPath(); c.arc(x, y - 14, 5.7, Math.PI, TAU); c.fill();
  if (sd % 2) { dot(c, x - 5.4, y - 12, 2, HAIR[sd % 4]); dot(c, x + 5.4, y - 12, 2, HAIR[sd % 4]); }
  if (mood === 3) { // 目を ほそめ、口を 大きく あけて 歌う
    c.strokeStyle = '#3a2418'; c.lineWidth = 1.1; for (const d of [-1, 1]) { c.beginPath(); c.arc(x + d * 2.7, y - 11.9, 1.4, Math.PI, TAU); c.stroke(); }
    c.fillStyle = '#8f2a1f'; c.beginPath(); c.ellipse(x, y - 9.5, 2.1, 1.6 + Math.abs(Math.sin(t * 9)) * 0.5, 0, 0, TAU); c.fill();
  } else if (mood === 2 || (mood === 0 && ((t * 0.7 + sd * 0.37) % 3) < 0.12)) {
    line(c, x - 3.2, y - 12, x - 1, y - 12, '#3a2418', 1); line(c, x + 1, y - 12, x + 3.2, y - 12, '#3a2418', 1);
  } else {
    const r = mood === 1 ? 1.5 : 1;
    dot(c, x - 2.1, y - 12.2, r, '#3a2418'); dot(c, x + 2.1, y - 12.2, r, '#3a2418');
  }
  if (mood === 1) {
    dot(c, x, y - 9.3, 1.4, '#a5372a');
    line(c, x - 4, y - 7, x - 7.5, y - 12, '#ffdcb8', 2); line(c, x + 4, y - 7, x + 7.5, y - 12, '#ffdcb8', 2);
  }
}

// 部屋の「主役」を 大きく かく。名札は 右上（下の はしは 床から 29上）なので、左がわなら 天井の 近くまで 使える。z：大きさ（1.5で 高さ 30。左右は まんなかから 11まで）
function kidB(c, x, y, sd, mood, t, z) { const b = kidZ; kidZ = z; kid(c, x, y, sd, mood, t); kidZ = b; }

/* ---------- 部屋の中身（x: -w/2〜w/2, y: -42〜-5）。左に 大きい 主役、右の 名札の 下に 道具と 脇役 ---------- */
const INSIDE = {
  class(c, w, t, m) {
    c.fillStyle = '#2f5b4a'; rr(c, -39, -39, 32, 20, 1.5); c.fill(); // 生徒の 頭より 上に 字が 見える 高さ
    line(c, -35, -35, -21 + Math.sin(t) * 3, -35, '#e9f2e4', 1.3); line(c, -35, -31, -15, -31, '#e9f2e4', 1.3);
    for (const q of [[-26, 1, 0], [26, 3, 2]]) { kid(c, q[0], -5, q[1], m, t + q[2]); box(c, q[0] - 7, -10, 14, 2.5, '#a86a35'); box(c, q[0] - 6, -8, 1.5, 4, '#8a5327'); box(c, q[0] + 4.5, -8, 1.5, 4, '#8a5327'); }
    kidB(c, 0, -5, 2, m, t + 1, 1.5); if (m === 0 && kidK > 0.5 && t % 6 < 2.4) { line(c, 6.5, -13, 12, -23, '#ffdcb8', 3.4); dot(c, 12, -24.5, 2.6, '#ffdcb8'); } // ときどき 手を あげる
    box(c, -10, -12, 20, 3, '#a86a35'); box(c, -9, -9, 2, 5, '#8a5327'); box(c, 7, -9, 2, 5, '#8a5327');
  },
  music(c, w, t, m) {
    c.fillStyle = '#2b2420'; rr(c, -12, -20, 32, 12, 3); c.fill();
    c.beginPath(); c.moveTo(-10, -20); c.quadraticCurveTo(-2, -30, 18, -28); c.lineTo(18, -20); c.fill();
    box(c, -10, -15, 28, 3, '#fff'); box(c, -9, -8, 2, 3, '#2b2420'); box(c, 15, -8, 2, 3, '#2b2420');
    for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; note(c, -15 + i * 4, -26 - i * 2 - p * 7, 2.6 * (1 - p * 0.5), '#c9503f'); } // 音符は 歌う 子と 名札の あいだを のぼる。顔に かさねない
    kid(c, 31, -5, 6, m, t + 1); kidB(c, -29, -5, 3, m === 0 ? 3 : m, t, 1.5); // 歌う 子が 主役
  },
  gym(c, w, t, m) {
    for (let i = 0; i < 5; i++) line(c, -52 + i * 26, -5, -52 + i * 26, -40, '#e2c48c', 2);
    box(c, -57, -40, 18, 12, '#fff'); c.strokeStyle = '#d2452f'; c.lineWidth = 1.5; c.strokeRect(-53, -36, 9, 6); // ゴールは 左の かべ（右上は 名札で かくれる）
    line(c, -55, -28, -42, -28, '#d2452f', 2);
    const b = Math.abs(Math.sin(t * 4)); dot(c, -21, -10 - b * 20, 4.6, '#e07b2e');
    kid(c, 32, -5, 5, m, t); kid(c, -38, -5 - Math.max(0, Math.sin(t * 3 + 1)) * 3, 8, m, t); kidB(c, -3, -5 - Math.max(0, Math.sin(t * 4)) * 4, 2, m, t, 1.55);
  },
  science(c, w, t, m) {
    box(c, -17, -14, 41, 3, '#6b5a4a'); box(c, -14, -11, 2, 6, '#6b5a4a'); box(c, 19, -11, 2, 6, '#6b5a4a');
    c.fillStyle = '#7fd06a'; c.beginPath(); c.moveTo(-10, -28); c.lineTo(-6, -28); c.lineTo(1, -14); c.lineTo(-17, -14); c.closePath(); c.fill();
    box(c, -11, -32, 6, 4, '#a9cfd6');
    c.fillStyle = '#d86fae'; rr(c, 8, -25, 9, 11, 2); c.fill();
    for (let i = 0; i < 4; i++) { const p = (t * 0.8 + i / 4) % 1; dot(c, -9 + Math.sin(i * 3 + t) * 3.4, -32 - p * 8, 2.4 * (1 - p), '#5fb84a'); }
    kid(c, 32, -5, 4, m, t + 1); kidB(c, -28, -5, 7, m, t, 1.5);
    if (kidK > 0.5) { box(c, -36, -29.5, 16, 2, '#3a4a58'); for (const d of [-1, 1]) { c.strokeStyle = '#3a4a58'; c.lineWidth = 1.4; c.beginPath(); c.arc(-28 + d * 3.8, -30, 3.2, 0, TAU); c.fillStyle = '#bfe6f4'; c.fill(); c.stroke(); } } // おでこに ゴーグル
  },
  library(c, w, t, m) {
    const cs = ['#c9503f', '#2f5d8c', '#e0a52e', '#3f7d5a', '#7a5a9a'];
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 8; i++) { const h = 8 + (i * 7 + r * 3) % 4; box(c, -11 + i * 4.6, -18 + r * 12 - h, 3.8, h, cs[(i + r * 2) % 5]); } box(c, -12, -18 + r * 12, 38, 2, '#8a5327'); } // 本だなは 名札の 下に 2段
    kid(c, 34, -5, 1, m === 1 ? 1 : 2, t); kidB(c, -29, -5, 6, m, t, 1.5);
    if (kidK > 0.5) { c.fillStyle = '#fff'; c.strokeStyle = '#8a5a2c'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-29, -11); c.lineTo(-39, -15); c.lineTo(-39, -6); c.lineTo(-29, -2.5); c.lineTo(-19, -6); c.lineTo(-19, -15); c.closePath(); c.fill(); c.stroke(); line(c, -29, -11, -29, -3, '#8a5a2c', 1); } // 大きい 本を 読む
  },
  nurse(c, w, t, m) {
    box(c, -39, -12, 45, 4, '#b4c6ce'); box(c, -38, -8, 2, 4, '#9bb'); box(c, 3, -8, 2, 4, '#9bb');
    c.fillStyle = '#fff'; rr(c, -39, -19, 15, 8, 4); c.fill(); c.strokeStyle = '#b4c6ce'; c.lineWidth = 1; c.stroke();
    dot(c, -27, -20, 7.6, '#ffdcb8'); c.fillStyle = '#5a3a22'; c.beginPath(); c.arc(-28, -21, 8, Math.PI * 0.85, Math.PI * 1.85); c.fill();
    line(c, -28.5, -18.5, -25.5, -18.5, '#3a2418', 1.4); line(c, -23.5, -18.5, -20.8, -18.5, '#3a2418', 1.4);
    c.fillStyle = '#f4a9b2'; rr(c, -19, -20 - Math.sin(t * 2), 25, 10 + Math.sin(t * 2), 3); c.fill();
    heart(c, -11, -32 + Math.sin(t * 2) * 0.8, 5.5, '#e2607a'); kid(c, 24, -5, 5, m, t); // 名札（右上）に かくれない 所
    if (kidK > 0.5) { box(c, 18.5, -28, 11, 5, '#fff'); box(c, 23.2, -27.5, 1.6, 4, '#d2452f'); box(c, 22, -26.3, 4, 1.6, '#d2452f'); } // 保健の 先生の ぼうし
  },
  kitchen(c, w, t, m) {
    c.fillStyle = '#8d99a0'; rr(c, -14, -21, 25, 15, 3); c.fill(); box(c, -16, -23, 29, 3, '#b9c4c9');
    for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; c.fillStyle = 'rgba(180,160,130,' + (0.5 * (1 - p)) + ')'; c.beginPath(); c.arc(-11 + i * 5 + Math.sin(t * 2 + i) * 2, -26 - p * 10, 2 + p * 2.5, 0, TAU); c.fill(); }
    kidB(c, -29, -5, 3, m, t, 1.5);
    if (kidK > 0.5) { // 給食当番：大きい ぼうしと おたま
      dot(c, -33.5, -34.5, 4, '#fff'); dot(c, -24.5, -34.5, 4, '#fff'); dot(c, -29, -35.5, 4.8, '#fff'); box(c, -37, -33, 16, 5, '#fff'); box(c, -37, -29, 16, 1.2, '#cfc6b4');
      const q = Math.sin(t * 3) * 2; line(c, -20, -11, -8 + q, -27, '#6b4a2a', 2.2); dot(c, -20, -11.5, 2.4, '#ffdcb8');
    }
    box(c, 15, -12, 26, 2.5, '#a86a35'); for (let i = 0; i < 3; i++) mini(c, 20 + i * 8, -12, 3.6, t + i);
  },
  head(c, w, t, m) {
    box(c, -43, -38, 12, 9, '#c79a3a'); box(c, -41, -36, 8, 5, '#fff8e0');
    // 校長（たまご型の頭に、ひげ）。足もとを 軸に 1.22倍
    c.save(); c.translate(-13, -5); c.scale(1.22, 1.22); c.translate(13, 5);
    c.fillStyle = '#4a4038'; rr(c, -21, -19, 16, 14, 4); c.fill();
    const n = Math.sin(t * 3) * 1; c.fillStyle = '#ffd6ae'; c.beginPath(); c.ellipse(-13, -25 + n, 7, 8.5, 0, 0, TAU); c.fill();
    dot(c, -20, -25 + n, 2.4, '#c9c4bd'); dot(c, -6, -25 + n, 2.4, '#c9c4bd');
    line(c, -17, -26 + n, -14.5, -26 + n, '#3a2418', 1.2); line(c, -11.5, -26 + n, -9, -26 + n, '#3a2418', 1.2);
    c.fillStyle = '#c9c4bd'; c.beginPath(); c.ellipse(-13, -21 + n, 5, 1.9, 0, 0, TAU); c.fill();
    c.fillStyle = '#7a4522'; rr(c, -24, -14, 22, 9, 1); c.fill(); line(c, -9, -14, -9, -19, '#333', 1.2); c.restore();
    for (let i = 0; i < 3; i++) kid(c, 9 + i * 13, -5, i + 2, m === 1 ? 1 : 2, t);
  },
  pool(c, w, t, m) {
    const L2 = -w / 2 + 5, R2 = w / 2 - 5;
    kid(c, -4, -13 + Math.sin(t * 2 + 2) * 1.5, 4, m, t); kidB(c, -31, -11 + Math.sin(t * 2) * 1.5, 1, m, t, 1.4); // 右上は 名札。頭が かくれないよう 左に よせる
    c.strokeStyle = '#f07a5a'; c.lineWidth = 4; c.beginPath(); c.ellipse(-31, -19 + Math.sin(t * 2) * 1.5, 12, 3.5, 0, 0, TAU); c.stroke(); // うきわ（水面は -18。上の ふちが 水から 出る 高さ）
    const by = -20 + Math.sin(t * 2 + 4) * 1.5; dot(c, 28, by, 5.5, '#fffdf3'); c.fillStyle = '#d2452f'; c.beginPath(); c.moveTo(28, by); c.arc(28, by, 5.5, t * 0.8, t * 0.8 + 1.3); c.closePath(); c.moveTo(28, by); c.arc(28, by, 5.5, t * 0.8 + Math.PI, t * 0.8 + Math.PI + 1.3); c.closePath(); c.fill(); // うかぶ ボール
    c.fillStyle = 'rgba(64,164,200,.78)'; c.beginPath(); c.moveTo(L2, -5);
    for (let i = 0; i <= 14; i++) { const x = lerp(L2, R2, i / 14); c.lineTo(x, -18 + Math.sin(t * 3 + i * 0.8) * 1.8); }
    c.lineTo(R2, -5); c.closePath(); c.fill();
    for (let i = 0; i < 4; i++) line(c, -40 + i * 24, -9, -28 + i * 24, -9, 'rgba(255,255,255,.6)', 1.5);
  },
  toilet(c, w, t, m) {
    c.fillStyle = '#5f9fc0'; rr(c, -24, -35, 19, 30, 1.5); c.fill(); dot(c, -9, -19, 1.4, '#fff');
    c.fillStyle = '#fff'; rr(c, -20.5, -29, 12, 6, 2); c.fill(); box(c, -19, -27.5, 9, 3, '#d2452f'); // 使用中の 赤い しるし（文字では 小さすぎて 読めない）
    kid(c, 10 + Math.sin(t * 14) * 1.4, -5, 1, 1, t);
    c.fillStyle = '#6fb4dc'; c.beginPath(); c.arc(22, -23 + (t * 6 % 5), 1.8, 0, TAU); c.fill();
  },
  radio(c, w, t, m) {
    box(c, -14, -14, 38, 3, '#5a5f70'); box(c, -12, -11, 2, 6, '#5a5f70'); box(c, 20, -11, 2, 6, '#5a5f70');
    c.fillStyle = '#3c4152'; rr(c, 0, -26, 20, 12, 2); c.fill(); for (let i = 0; i < 4; i++) box(c, 2.5 + i * 4.2, -16 - (4 + 4 * Math.abs(Math.sin(t * 6 + i))), 2.8, 4 + 4 * Math.abs(Math.sin(t * 6 + i)), '#8fe07a');
    line(c, -7, -14, -10, -19, '#333', 1.8); kidB(c, -26, -5, 6, m === 0 ? 3 : m, t, 1.5); dot(c, -11, -20, 3.2, '#444'); // マイクに むかって さけぶ
    if (kidK > 0.5) { c.strokeStyle = '#3c4152'; c.lineWidth = 2.4; c.beginPath(); c.arc(-26, -25, 9.6, Math.PI, TAU); c.stroke(); for (const d of [-1, 1]) { c.fillStyle = '#d2452f'; rr(c, -26 + d * 9.4 - 2.2, -27, 4.4, 8, 2); c.fill(); } } // ヘッドホン
    c.strokeStyle = '#d2452f'; c.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const p = (t * 1.2 + i / 3) % 1; c.globalAlpha = c._a * (1 - p); c.beginPath(); c.arc(22, -19, 3 + p * 12, -0.8, 0.8); c.stroke(); } c.globalAlpha = c._a;
  },
  rabbit(c, w, t, m) {
    for (let i = 0; i < 3; i++) { const x = -20 + i * 20, y = -5 - Math.max(0, Math.sin(t * 5 + i * 2.1)) * 5; usagi(c, x, y, i === 1 ? '#c99b6d' : '#ffffff', m); }
    for (let i = 0; i < 4; i++) line(c, -30 + i * 20, -40, -30 + i * 20, -5, 'rgba(120,80,40,.5)', 1.4); // 小屋の さく。うさぎと うさぎの あいだに 立てる
    line(c, -30, -11, 30, -11, 'rgba(120,80,40,.3)', 1);
  },
  secret(c, w, t, m) {
    const open = (t % 5) > 0.2 && (t % 5) < 3.4;
    if (open) for (let i = 0; i < 3; i++) { const x = -26 + i * 24, y = -16 - (i % 2) * 9; dot(c, x - 4, y, 3, '#ffe48a'); dot(c, x + 4, y, 3, '#ffe48a'); dot(c, x - 4 + Math.sin(t) * 1.2, y, 1.4, '#1c1622'); dot(c, x + 4 + Math.sin(t) * 1.2, y, 1.4, '#1c1622'); }
    c.save(); c.translate(0, -21); c.rotate(0.28); box(c, -46, -3, 92, 6, '#8a5f3a'); c.rotate(-0.56); box(c, -46, -3, 92, 6, '#a87648'); c.restore();
    c.fillStyle = '#fff8e0'; c.fillRect(-4, -31, 8, 20); line(c, 0, -29, 0, -13, '#d2452f', 1.6); line(c, -2.5, -24, 2.5, -24, '#d2452f', 1.4);
  },
  club(c, w, t, m) {
    for (let i = 0; i < 3; i++) { box(c, -36 + i * 25, -12, 21, 2.5, '#a86a35'); box(c, -34 + i * 25, -10, 2, 5, '#8a5327'); box(c, -19 + i * 25, -10, 2, 5, '#8a5327'); mini(c, -25.5 + i * 25, -12, 8, t + i * 0.7, true); }
  },
  art(c, w, t, m) {
    line(c, -5, -5, 1, -28, '#8a5327', 2); line(c, 15, -5, 9, -28, '#8a5327', 2);
    box(c, -9, -28, 28, 20, '#fff'); c.strokeStyle = '#8a5327'; c.lineWidth = 1.4; c.strokeRect(-9, -28, 28, 20); mini(c, 5, -11, 8.5, t * 0.5, true); // 描いているのは プリン
    kid(c, 32, -5, 1, m, t + 1); if (kidK > 0.5) dot(c, 34.5, -16.5, 1.8, '#5fa8d8'); // ほっぺに えのぐ
    kidB(c, -29, -5, 4, m, t, 1.5);
    if (kidK > 0.5) { const q = Math.sin(t * 5) * 3; c.fillStyle = '#c9503f'; c.beginPath(); c.ellipse(-30, -33.5, 9.5, 3.8, -0.12, 0, TAU); c.fill(); line(c, -30, -36, -29, -39, '#c9503f', 1.8); line(c, -21, -11, -13, -18 + q, '#ffdcb8', 3); line(c, -14, -17 + q, -7, -21 + q, '#8a5327', 1.8); dot(c, -6.5, -21.3 + q, 2.2, '#d2452f'); } // ベレー帽と ふで
  },
  sewing(c, w, t, m) {
    box(c, -17, -13, 39, 2.5, '#a86a35'); box(c, -14, -11, 2, 6, '#8a5327'); box(c, 18, -11, 2, 6, '#8a5327');
    c.fillStyle = '#3f7d5a'; rr(c, -10, -28, 28, 6, 2); c.fill(); box(c, 11, -24, 7, 11, '#3f7d5a'); box(c, -10, -15, 28, 2, '#3f7d5a'); // ミシン
    line(c, -6, -22, -6, -16 + Math.sin(t * 16) * 2, '#555', 1.6);
    kid(c, 32, -5, 9, m, t + 1); kidB(c, -29, -5, 2, m, t, 1.5); if (kidK > 0.5) { c.fillStyle = '#fff'; rr(c, -34, -14, 10, 9, 2); c.fill(); heart(c, -29, -9.5, 2, '#e2607a'); } // エプロン
    c.fillStyle = '#e88ca0'; c.beginPath(); c.moveTo(-18, -15.5); c.lineTo(2, -15.5); c.lineTo(0, -6); c.lineTo(-16, -7); c.fill();
    c.strokeStyle = '#d2452f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -28); c.quadraticCurveTo(-10, -37 + Math.sin(t * 2) * 2, -17, -36); c.stroke();
  },
  pc(c, w, t, m) {
    for (let i = 0; i < 3; i++) {
      const x = -30 + i * 24; c.fillStyle = '#2d3440'; rr(c, x - 9, -26, 18, 13, 2); c.fill(); box(c, x - 7, -24, 14, 9, i === 1 ? '#3f6fd0' : '#bfe6ff');
      if (i === 1) { const a = t * 4; for (let k = 0; k < 6; k++) { dot(c, x + Math.cos(a - k * 0.7) * 3, -19.5 + Math.sin(a - k * 0.7) * 3, 1.1 - k * 0.15, '#fff'); } } else { line(c, x - 5, -21, x + 2 + Math.sin(t * 3 + i) * 2, -21, '#3a6b8a', 1); line(c, x - 5, -18, x + 4, -18, '#3a6b8a', 1); }
      box(c, x - 1, -13, 2, 2, '#2d3440');
    }
    box(c, -42, -11, 62, 2.5, '#8d99a0'); kid(c, -18, -2, 3, m, t); kid(c, 6, -2, 6, m === 1 ? 1 : 0, t); kid(c, 32, -5, 0, m, t);
  },
  staff(c, w, t, m) {
    const kx = -36, ky = -33; dot(c, kx, ky, 6, '#fff'); c.strokeStyle = '#6b5a4a'; c.lineWidth = 1.2; c.beginPath(); c.arc(kx, ky, 6, 0, TAU); c.stroke(); line(c, kx, ky, kx + Math.sin(t * 5) * 4, ky - Math.cos(t * 5) * 4, '#d2452f', 1.2); line(c, kx, ky, kx + Math.sin(t * 0.6) * 3, ky - Math.cos(t * 0.6) * 3, '#333', 1.4); // 時計は 左の かべ。先生の 頭にも 名札にも かさならない
    box(c, -42, -13, 84, 3, '#8d99a0'); for (let i = 0; i < 4; i++) box(c, -40 + i * 26, -10, 2, 5, '#6d7980');
    for (let i = 0; i < 4; i++) box(c, -42 + (i % 2) * 1.5, -15 - i * 2.4, 14, 2, i % 2 ? '#fff' : '#c9bfa6');
    for (let i = 0; i < 5; i++) box(c, 25 + (i % 2), -15 - i * 2.4, 15, 2, i % 2 ? '#fff' : '#c9bfa6');
    c.fillStyle = '#5d6f86'; rr(c, -21, -17, 18, 6, 3); c.fill(); dot(c, -12, -23, 8.4, '#ffdcb8'); c.fillStyle = '#5a5048'; c.beginPath(); c.arc(-12, -24.5, 8.7, Math.PI, TAU); c.fill();
    line(c, -16.5, -21.5, -13.5, -21.5, '#3a2418', 1.4); line(c, -10.5, -21.5, -7.5, -21.5, '#3a2418', 1.4); line(c, -14, -17.5, -10, -17.5, '#a5372a', 1.3); // つかれた 先生
    c.fillStyle = '#fff'; rr(c, 4, -18, 6, 5, 1); c.fill(); line(c, 7, -20, 7 + Math.sin(t * 3), -25, 'rgba(150,140,130,.6)', 1.2);
  },
  roof(c, w, t, m) {
    const cx = ((t * 5) % 130) - 65; c.fillStyle = '#fff'; c.beginPath(); c.arc(cx, -32, 4, 0, TAU); c.arc(cx + 6, -34, 5.5, 0, TAU); c.arc(cx + 12, -32, 4, 0, TAU); c.fill();
    for (let i = 0; i < 12; i++) line(c, -46 + i * 8.4, -5, -46 + i * 8.4, -24, 'rgba(90,110,120,.6)', 1); line(c, -48, -24, 48, -24, '#7f8c93', 1.8); line(c, -48, -15, 48, -15, 'rgba(90,110,120,.6)', 1);
    kidB(c, -32, -5, 1, m, t, 1.5); if (kidK > 0.5) { c.fillStyle = '#fffdf3'; c.beginPath(); c.moveTo(-32, -18); c.lineTo(-37, -9); c.lineTo(-27, -9); c.closePath(); c.fill(); box(c, -34, -12, 4, 4, '#2f3a33'); } // おにぎり
    c.save(); c.translate(26, -13); c.rotate(-Math.PI / 2); kidB(c, 0, 0, 6, m === 1 ? 1 : 2, t, 1.4); c.restore(); // ひるね
  },
  stair(c, w, t, m) {
    // 右下から 左上へ のぼる。右上は 名札なので、のぼりきった 生徒が かくれない
    c.fillStyle = '#b08a5a'; for (let i = 0; i < 7; i++) c.fillRect(-32 - i * 8, -5 - (i + 1) * 3, 60, 3.2);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 7; i++) c.fillRect(20 - i * 8, -8 - i * 3, 8, 1.3);
    const p = (t * 0.45) % 1, k = p * 6; kid(c, 24 - k * 8, -8 - Math.floor(k) * 3 - Math.abs(Math.sin(k * Math.PI)) * 2, 2, m, t);
  },
  star(c, w, t, m) {
    for (let i = 0; i < 12; i++) dot(c, -34 + (i * 29) % 70, -39 + (i * 17) % 24, 0.7 + 0.6 * Math.abs(Math.sin(t * 2 + i)), '#fff6c8');
    const p = (t * 0.4) % 1.6; if (p < 1) line(c, 30 - p * 50, -40 + p * 20, 38 - p * 50, -43 + p * 20, 'rgba(255,246,200,' + (1 - p) + ')', 1.4);
    line(c, 0, -15, -6, -5, '#c7cfe8', 2.2); line(c, 0, -15, 6, -5, '#c7cfe8', 2.2);
    c.save(); c.translate(0, -17); c.rotate(-0.45); c.fillStyle = '#e8ecf6'; rr(c, -11, -4, 25, 8, 2); c.fill(); box(c, 11, -5, 4, 10, '#d2a03a'); c.restore(); // 望遠鏡
    kid(c, 27, -5, 4, m === 1 ? 1 : 2, t); kidB(c, -25, -5, 3, m, t, 1.42);
  },
  store(c, w, t, m) {
    for (let i = 0; i < 4; i++) box(c, -36 + i * 1.5, -11 - i * 6, 26 - i * 3, 5.4, i === 3 ? '#fff8ea' : '#c98f4e');
    for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#6fa3c4' : '#86b7d4'; rr(c, 10, -10 - i * 5, 28, 4.6, 2); c.fill(); }
    dot(c, -4, -9, 4, '#e07b2e'); dot(c, 3, -8, 3.4, '#fff'); dot(c, 0, -14, 3.6, '#c9503f');
    if ((t % 4) < 2.2 || m === 1) { dot(c, 24, -24, 5, '#ffdcb8'); c.fillStyle = '#3b2a20'; c.beginPath(); c.arc(24, -25, 5.2, Math.PI, TAU); c.fill(); dot(c, 22, -23.5, 1, '#3a2418'); dot(c, 26, -23.5, 1, '#3a2418'); box(c, 10, -20.5, 28, 1.5, '#6fa3c4'); }
  }
};
// 購買部でならべる小さいプリン
function drawPudIcon(c, P, x, y, r, t) {
  const s = Math.sin(t * 3) * r * 0.05, gr = c.createLinearGradient(x - r, 0, x + r, 0);
  gr.addColorStop(0, P.body[0]); gr.addColorStop(0.3, P.body[1]); gr.addColorStop(0.6, P.body[2]); gr.addColorStop(1, P.body[3]);
  c.fillStyle = 'rgba(74,42,22,.18)'; c.beginPath(); c.ellipse(x, y + 1, r * 1.25, r * 0.16, 0, 0, TAU); c.fill();
  c.fillStyle = gr; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r * 0.8 + s, y - r * 1.2); c.lineTo(x + r * 0.8 + s, y - r * 1.2); c.lineTo(x + r, y); c.closePath(); c.fill();
  c.fillStyle = P.top[1]; rr(c, x - r * 0.84 + s, y - r * 1.32, r * 1.68, r * 0.34, r * 0.14); c.fill();
  dot(c, x - r * 0.4 + s, y - r * 0.98, r * 0.14, P.top[1]); dot(c, x + r * 0.3 + s, y - r * 0.96, r * 0.17, P.top[1]);
  c.strokeStyle = '#5a2c12'; c.lineWidth = Math.max(1, r * 0.08);
  for (const d of [-1, 1]) { c.beginPath(); c.arc(x + d * r * 0.34, y - r * 0.56, r * 0.14, 0.5, Math.PI - 0.5); c.stroke(); }
  dot(c, x, y - r * 0.28, r * 0.08, '#a5372a');
}
function note(c, x, y, r, col) { const w = Math.max(1.3, r * 0.3); dot(c, x, y, r * 0.8, col); line(c, x + r * 0.7, y, x + r * 0.7, y - r * 2.6, col, w); line(c, x + r * 0.7, y - r * 2.6, x + r * 1.8, y - r * 1.9, col, w); } // 大きい 音符は 線も 太く
function heart(c, x, y, r, col) {
  c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r);
  c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r); c.fill();
}
function mini(c, x, y, r, t, face) { // 小さいプリン
  const s = Math.sin(t * 3) * r * 0.08;
  c.fillStyle = '#ffd766'; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r * 0.72 + s, y - r * 1.25); c.lineTo(x + r * 0.72 + s, y - r * 1.25); c.lineTo(x + r, y); c.closePath(); c.fill();
  c.fillStyle = '#7a3c18'; rr(c, x - r * 0.76 + s, y - r * 1.4, r * 1.52, r * 0.42, r * 0.2); c.fill();
  if (face) { line(c, x - 3.4, y - 4.5, x - 1.4, y - 4.5, '#6b3416', 1); line(c, x + 1.4, y - 4.5, x + 3.4, y - 4.5, '#6b3416', 1); dot(c, x, y - 2.4, 0.9, '#6b3416'); }
}
function usagi(c, x, y, col, m) {
  c.fillStyle = col;
  c.beginPath(); c.ellipse(x - 2.4, y - 16, 1.8, 5.5, -0.15, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x + 2.4, y - 16, 1.8, 5.5, 0.15, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(x, y - 4.5, 6, 4.5, 0, 0, TAU); c.fill(); dot(c, x, y - 9, 4.6, col);
  dot(c, x - 1.8, y - 9.5, m === 1 ? 1.3 : 0.9, '#7a2a2a'); dot(c, x + 1.8, y - 9.5, m === 1 ? 1.3 : 0.9, '#7a2a2a');
}

/* ---------- 部屋1つ。(x, y)は底の中央 ---------- */
// 名札の 大きさ（1：大きい 札 0：小さい 札）。積んでから 1.2秒たったら、いちばん上の 部屋も 短い 小さい 札に ちぢむ（r.cov：積んでからの 秒数。main.js の update）。大きい 札の ままだと、せまい 部屋では 絵の 半分を かくしていた。
// 小さい 札は、部屋の 絵と 生徒の 頭に かからない 高さ。あとから 見ても、何の 部屋を 積んだかが 分かる
const nameK = r => S.st === 'title' ? 1 : clamp((1.6 - (r.cov || 0)) / 0.4, 0, 1);
// スプーンの 上の 部屋も、まえに 積んだことが ある 部屋なら 1.2秒で 小さい 札に ちぢむ。はじめての 部屋は 大きい ままに して、名前を おぼえてもらう。小さく なった 札は、落ちて 積まれても 大きく もどさない（main.js の drop と land の nk）
const itemK = it => SAVE.seen[it.type] ? clamp((1.6 - S.itemT) / 0.4, 0, 1) : 1;
// ことばは 4文字まで。授業の 名前（体育・音楽・理科・家庭科）や 人（校長）と まぎれないよう、「室」「館」まで 書く。3文字の 部屋は 大きい 札と 同じ 名前に なる
const SHORT = { class: '教室', music: '音楽室', gym: '体育館', science: '理科室', library: '図書室', nurse: '保健室', kitchen: '給食室', head: '校長室', pool: 'プール', toilet: 'トイレ', radio: '放送室', rabbit: 'うさぎ', secret: '開かず', club: '同好会', art: '美術室', sewing: '家庭科室', pc: 'PC室', staff: '職員室', roof: '屋上', stair: '階段', star: '天文台', store: '体育倉庫' };
const NAME_W = {}, SHORT_W = {}; // 室名札の 文字の 幅
const FIXED = { pool: 1, roof: 1, secret: 1, stair: 1 }; // かたむいても 中みが すべらない 部屋（水・さく・板・階段）
// o.w は 画面での 幅。中は RH0（46）の 高さで かいて、まとめて BIG倍に する
// o.sl：中みを 横へ ずらす（かたむいた 校舎で すべる） o.up：中みを 上へ うかせる（着地で はねる・落ちる とちゅうで うく）
function drawRoom(c, type, x, y, o) {
  const R = ROOMS[type]; o = o || {};
  const w = (o.w || R.w) / BIG, t = o.t || 0, al = o.a === undefined ? 1 : o.a, RH = RH0;
  c.save();
  c.translate(x, y); c.rotate(o.rot || 0);
  c.scale(BIG * (1 + (o.sq || 0) * 0.5), BIG * (1 - (o.sq || 0)));
  c.globalAlpha = al; c._a = al;
  // 外壁
  c.fillStyle = R.wall; rr(c, -w / 2, -RH, w, RH, 3); c.fill();
  c.strokeStyle = 'rgba(74,42,22,.85)'; c.lineWidth = 2; c.stroke(); // 白い 保健室と うすい 色の 部屋が 重なっても、境目が 分かる こさ
  // 中
  c.fillStyle = R.inn; rr(c, -w / 2 + 4, -RH + 5, w - 8, RH - 10, 2); c.fill();
  c.save(); c.clip();
  if (o.no) { txt(c, '？', 0, -23, 24, 'rgba(74,42,22,.5)'); }
  else {
    box(c, -w / 2, -9, w, 5, 'rgba(110,70,30,.16)'); // 床
    c.save(); c.scale(w / R.w0, 1); if (!FIXED[type]) c.translate(o.sl || 0, -(o.up || 0)); kidK = o.day ? 1 : leftK(); kidZ = KID_ZS[type] || KID_Z; kidV = o.v || 0; try { INSIDE[type](c, R.w0, t, o.mood || 0); } finally { kidK = 1; kidZ = 1; kidV = 0; } c.restore();
    c.fillStyle = 'rgba(255,255,255,.17)'; c.beginPath(); c.moveTo(-w / 2 + 14, -RH); c.lineTo(-w / 2 + 27, -RH); c.lineTo(-w / 2 + 9, 0); c.lineTo(-w / 2 - 4, 0); c.closePath(); c.fill(); // 窓の ひかり
  }
  box(c, -w / 2, -RH + 5, w, 4, 'rgba(74,42,22,.13)'); box(c, w / 2 - 8, -RH, 4, RH, 'rgba(74,42,22,.09)'); // 天井と 右の壁の 影
  c.restore();
  // 床と屋上のふち
  box(c, -w / 2 - 2, -5, w + 4, 5, 'rgba(74,42,22,.52)');
  box(c, -w / 2 - 2, -RH, w + 4, 4, 'rgba(255,255,255,.28)'); // うすめに して、かべの 色を 見せる
  // 室名札（o.nk：1＝大きい 札 0＝小さい 札。書かなければ 大きい 札）
  const na = o.na === undefined ? 1 : o.na; // 名札の こさ。プリンに 沈みかけの 部屋では 消していく（文字の 上半分だけが カラメルから のぞいて、ゴミに 見えた）
  if (!o.no && !o.nt && na > 0.02) {
    c.globalAlpha = al * na;
    const nk = o.nk === undefined ? 1 : o.nk;
    if (!NAME_W[type]) { c.font = '900 12px ' + FONT; NAME_W[type] = c.measureText(R.n).width; SHORT_W[type] = c.measureText(SHORT[type]).width; } // 毎回 はかりなおさない
    const m = NAME_W[type], f1 = Math.min(13, 12 * (w - 11) / m), f0 = clamp(12 * (w * 0.6 - 6) / SHORT_W[type], 9, 11.5), /* せまい 部屋では 小さい 札の 文字を すこし ちぢめて、左の 主役の 顔に かけない */ tw = lerp(SHORT_W[type] * f0 / 12 + 6, m * f1 / 12 + 7, nk), th = lerp(14, 16, nk), big = nk > 0.5; // 札が ちぢむ とちゅうで、文字を 短い ほうに かえる
    c.fillStyle = '#fffdf3'; rr(c, w / 2 - tw - 2, -RH + 1, tw, th, 3); c.fill();
    c.strokeStyle = 'rgba(74,42,22,.75)'; c.lineWidth = 1; c.stroke();
    txt(c, big ? R.n : SHORT[type], w / 2 - tw / 2 - 2, -RH + 1 + th / 2 + 0.5, big ? f1 * lerp(0.75, 1, nk * 2 - 1) : f0, '#3a1f10');
  }
  c.restore();
}

/* ---------- 布団 ---------- */
function drawFuton(c, x, y, rot, al) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.globalAlpha = al === undefined ? 1 : al;
  c.fillStyle = '#fffaf0'; rr(c, -42, -9, 84, 9, 4); c.fill();
  c.fillStyle = '#e2705c'; rr(c, -30, -19, 73, 14, 6); c.fill();
  c.fillStyle = '#ffd9b8'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-14 + i * 16, -12, 3, 0, TAU); c.fill(); }
  c.fillStyle = '#fff'; rr(c, -45, -20, 20, 11, 5); c.fill();
  c.strokeStyle = 'rgba(74,42,22,.4)'; c.lineWidth = 1.2; c.stroke();
  c.restore();
}

/* ---------- 背景 ---------- */
const hillA = x => L.base + 18 + Math.sin(x * 0.013 + 1) * 24, hillB = x => L.base + 76 + Math.sin(x * 0.017 + 3) * 18;
const sceneN = i => Math.abs((i * 7919 + 13) % 97); // 場所ごとに いつも 同じ数（家と 木の ばらつき）
function tree(c, x, y, r, col, sh) {
  const w = Math.sin(x) * r * 0.07; line(c, x, y, x + w * 0.5, y - r * 1.3, 'rgba(96,62,36,.75)', r * 0.3);
  const leaf = k => { dot(c, x + w, y - r * 1.95, r, k); dot(c, x - r * 0.65 + w, y - r * 1.35, r * 0.75, k); dot(c, x + r * 0.65 + w, y - r * 1.35, r * 0.75, k); };
  leaf(col); c.fillStyle = sh; c.beginPath(); // 3つの丸を 1つの形として ぬる（重なりが こくならない）
  c.arc(x + w, y - r * 1.95, r, 0, TAU); c.closePath(); c.moveTo(x + w, y - r * 1.35); c.arc(x - r * 0.65 + w, y - r * 1.35, r * 0.75, 0, TAU); c.closePath(); c.moveTo(x + r * 1.4 + w, y - r * 1.35); c.arc(x + r * 0.65 + w, y - r * 1.35, r * 0.75, 0, TAU); c.fill();
  dot(c, x - r * 0.3 + w, y - r * 2.25, r * 0.34, 'rgba(255,255,230,.22)');
}
function drawTown(c, leaf) { // 丘の むこうの 小さな町。夕方から 窓に あかりが つく
  const dusk = clamp((S.sky - 4.4) / 1.4, 0, 1), m = Math.ceil((L.vw / 2 + 20) / 31);
  for (let i = -m; i <= m; i++) {
    const n = sceneN(i + 60), x = i * 31 + n % 9, y = hillA(x) + 6;
    if (n % 5 < 2) { tree(c, x, y, 5 + n % 4, leaf, 'rgba(28,62,44,.1)'); continue; }
    const w = 17 + n % 4 * 3, h = 11 + n % 3 * 5;
    box(c, x - w / 2, y - h, w, h, mixCol('#f7ecd6', '#4d5070', dusk));
    c.fillStyle = mixCol(['#dc9a80', '#94aebd', '#d8b678'][n % 3], '#3a3c5c', dusk); c.beginPath(); c.moveTo(x - w / 2 - 3, y - h); c.lineTo(x, y - h - 8); c.lineTo(x + w / 2 + 3, y - h); c.closePath(); c.fill();
    for (const d of [-1, 1]) box(c, x + d * w * 0.24 - 1.7, y - h + 4, 3.4, 4, dusk > 0.15 && (n + d) % 4 ? 'rgba(255,224,120,' + dusk + ')' : 'rgba(80,96,120,.45)');
  }
}
function drawBg(c) {
  const k = SKIES[clamp(S.sky, 0, 7) | 0], k2 = SKIES[clamp(Math.ceil(S.sky), 0, 7)], f = S.sky % 1, nt = clamp(S.sky - 6, 0, 1);
  const mix = i => mixCol(k[i], k2[i], f);
  const gr = c.createLinearGradient(0, 0, 0, L.base + 40); // 空・日・雲・丘は L.base が もと。プリンの のびちぢみで 動かさない
  gr.addColorStop(0, mix(0)); gr.addColorStop(1, mix(1));
  c.fillStyle = gr; c.fillRect(-L.vw / 2 - 20, 0, L.vw + 40, L.H); // 画面が ゆれても はしが 切れないよう 広めに
  // 太陽（時間がたつと沈む）
  if (nt > 0) { // 夜：星と月
    c.globalAlpha = nt;
    for (let i = 0; i < 34; i++) dot(c, ((i * 149) % L.vw) - L.vw / 2, 100 + (i * 83) % Math.max(80, L.base - 120), 0.8 + 0.8 * Math.abs(Math.sin(S.t * 1.3 + i)), '#fff6c8');
    const mx = L.vw * 0.28, my = 150 + L.base * 0.12; dot(c, mx, my, 38, 'rgba(255,240,180,.16)'); dot(c, mx, my, 25, '#ffeeb0'); dot(c, mx - 7, my - 5, 4, '#efd88e'); dot(c, mx + 8, my + 6, 5.5, '#efd88e');
  }
  c.globalAlpha = 1 - nt;
  const p = Math.min(1, S.sky / 6), sx = lerp(-L.vw * 0.36, L.vw * 0.34, p), sy = L.base - 40 - Math.sin(p * Math.PI * 0.92 + 0.2) * (L.base * 0.62);
  const dusk = duskK();
  if (dusk > 0.01 && nt < 1) { // 夕日の まわりの 空が ぼうっと 赤くなる
    const gl = c.createRadialGradient(sx, sy, 20, sx, sy, 190); gl.addColorStop(0, 'rgba(255,176,96,' + (0.6 * dusk).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,150,90,0)');
    c.fillStyle = gl; c.fillRect(sx - 190, sy - 190, 380, 380);
  }
  dot(c, sx, sy, 40, 'rgba(255,255,255,.35)'); dot(c, sx, sy, 27, p > 0.85 ? '#ff7a4a' : '#fff6cf');
  // 雲（夕方は もも色、夜は 青むらさき）
  const cloud = nt > 0 ? mixCol('#ffcdb4', '#9a9ccc', nt) : mixCol('#ffffff', '#ffcdb4', dusk);
  c.globalAlpha = (1 - nt * 0.8) * 0.6;
  for (let i = 0; i < 5; i++) {
    const w = L.vw + 200, cx = ((i * 173 + S.t * (4 + i * 1.5)) % w) - w / 2, cy = 120 + (i * 97) % Math.max(60, L.base - 230), s = 0.7 + (i % 3) * 0.25;
    c.fillStyle = cloud;
    c.beginPath(); c.arc(cx, cy, 15 * s, 0, TAU); c.arc(cx + 19 * s, cy - 8 * s, 20 * s, 0, TAU); c.arc(cx + 42 * s, cy, 15 * s, 0, TAU); c.rect(cx, cy, 42 * s, 15 * s); c.fill();
  }
  c.globalAlpha = 1; drawLand(c); // 雲の うすさを 丘に のこさない
  if (nt > 0.3 && ((S.st === 'clear' && S.mode !== 'night') || afterBye())) for (let i = 0; i < 9; i++) { // 完走した 夜の 校庭に ほたる。校舎と プリンの うしろを ゆっくり とぶ
    const x = Math.sin(S.t * (0.22 + i % 3 * 0.05) + i * 2.1) * L.vw * 0.47, y = L.top - 6 - 74 * (0.5 + 0.5 * Math.sin(S.t * 0.41 + i * 1.7)), a = nt * Math.max(0, Math.sin(S.t * 1.6 + i * 1.3));
    if (a > 0.02) { dot(c, x, y, 8, 'rgba(214,255,130,' + (0.2 * a).toFixed(3) + ')'); dot(c, x, y, 2.4, 'rgba(240,255,170,' + a.toFixed(3) + ')'); }
  }
}
const duskK = () => clamp((S.sky - 4.4) / 1.4, 0, 1); // 夕方の こさ（0：昼 1：夕やけ）
// 時間の 光を プリンにも あてる：夕方は 日の ある 右から 赤く、左は むらさきの 影。夜と 熟睡タイムは 青く しずむ。顔は このあとに かくので 読みにくく ならない
function drawPudLight(c, pts) {
  const nt = clamp(S.sky - 6, 0, 1), e = duskK() * (1 - nt), n = Math.max(0.24 * nt, 0.2 * S.fk);
  if (e > 0.01) {
    const gr = c.createLinearGradient(-172, 0, 172, 0); gr.addColorStop(0, 'rgba(96,62,120,' + (0.26 * e).toFixed(3) + ')'); gr.addColorStop(0.55, 'rgba(190,96,90,' + (0.1 * e).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,128,52,' + (0.3 * e).toFixed(3) + ')');
    pudPath(c, pts); c.fillStyle = gr; c.fill();
  }
  if (n > 0.01) { pudPath(c, pts); c.fillStyle = 'rgba(34,36,104,' + n.toFixed(3) + ')'; c.fill(); }
}
// 丘・町・木・校庭は 動かないので、1まいの 絵に ためておく。空の色か 画面の大きさが かわった ときだけ かきなおす
let landCv = null, landKey = '';
function drawLand(c) {
  const m = L.sc * L.dpr, pad = Math.ceil(20 * m) / m, x0 = -L.vw / 2 - pad, y0 = Math.max(0, Math.floor((L.base - 100) * m) / m); // 点の ますめに そろえる（ぼやけないように）
  const w = Math.max(1, Math.ceil((L.vw + pad * 2) * m - 0.01)), h = Math.max(1, Math.ceil((L.H - y0) * m - 0.01)), key = [w, h, m, Math.round(S.sky * 40)].join();
  if (key !== landKey) {
    if (!landCv) landCv = document.createElement('canvas');
    if (landCv.width !== w || landCv.height !== h) { landCv.width = w; landCv.height = h; }
    const b = landCv.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.clearRect(0, 0, w, h);
    b.setTransform(m, 0, 0, m, -x0 * m, -y0 * m); paintLand(b, L.vw / 2 + pad); landKey = key;
  }
  c.drawImage(landCv, x0, y0, w / m, h / m);
}
function paintLand(c, X) { // X：まんなかから はしまで
  const k = SKIES[clamp(S.sky, 0, 7) | 0], k2 = SKIES[clamp(Math.ceil(S.sky), 0, 7)], f = S.sky % 1, nt = clamp(S.sky - 6, 0, 1), mix = i => mixCol(k[i], k2[i], f);
  // 遠くの 山なみ → 町の ある丘 → 手前の丘
  const far = mix(2), near = mix(3), ridge = (col, al, f) => {
    c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.moveTo(-X, L.H);
    for (let x = -X; x <= X + 20; x += 20) c.lineTo(x, f(x));
    c.lineTo(X + 20, L.H); c.fill(); c.globalAlpha = 1;
  };
  ridge(far, 0.4, x => L.base - 30 - Math.sin(x * 0.008 + 0.6) * 22 - Math.sin(x * 0.021 + 2) * 8);
  drawTown(c, near);
  ridge(far, 1, hillA);
  ridge(near, 1, hillB);
  for (let i = -Math.ceil(X / 58); i <= X / 58; i++) { // 手前の丘の 木。プリンの うしろは かかない
    const n = sceneN(i + 40), x = i * 58 + n % 23; if (Math.abs(x) < 128) continue;
    tree(c, x, hillB(x) + 14 + n % 26, 8 + n % 5, near, 'rgba(28,62,44,.2)');
  }
  // 校庭
  box(c, -X, L.plate - 22, X * 2, L.H, mixCol('#e3c48d', '#5a5670', nt));
  for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, L.plate + 2, 206 + i * 34, 16 + i * 9, 0, 0, TAU); c.stroke(); }
}
function mixCol(a, b, f) {
  if (f <= 0) return a;
  const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const x = p(a), y = p(b);
  return 'rgb(' + x.map((v, i) => Math.round(lerp(v, y[i], f))).join(',') + ')';
}

/* ---------- プリン ---------- */
function pudTopPts() {
  const T = surfY(), tw = 138 + S.sq * 0.35, xs = S.s, pts = [];
  // 校舎の 重みで へこみ、まわりが もりあがる。高く 積むほど、積んだ しゅんかんほど 大きい
  const n = S.rooms.length, up = Math.max(0, n - S.sink / RH), fa = n ? firstAbove() : 0;
  S.dent = lerp(S.dent, up > 0.3 ? Math.min(6.5, 2 + up) + S.rooms[n - 1].sq * 3 : 0, 0.2);
  const bx = n ? roomPos(fa).x : 0, bw = n ? S.rooms[fa].w / 2 + 7 : 0;
  for (let i = 0; i < WN; i++) {
    const u = i / (WN - 1) * 2 - 1, x = u * (tw - 14) + xs, d = Math.abs(x - bx) - bw;
    pts.push([x, T + S.w[i] + u * u * 5 - S.dent * Math.exp(-d * d / 210)]);
  }
  return pts;
}
function pudPath(c, pts) {
  const T = surfY(), B = L.plate, tw = 138 + S.sq * 0.35, bw = 172 + S.sq * 0.5, xs = S.s;
  const side = (u, d) => d * (lerp(bw, tw, u) + Math.sin(Math.PI * u) * (5 + S.sq * 0.25)) + xs * u * u;
  c.beginPath();
  c.moveTo(-bw + 12, B);
  c.quadraticCurveTo(-bw - 2, B, side(0.06, -1), lerp(B, T, 0.06));
  for (let j = 2; j <= 9; j++) c.lineTo(side(j / 10, -1), lerp(B, T, j / 10));
  c.quadraticCurveTo(side(1, -1), pts[0][1], pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  const e = pts[pts.length - 1];
  c.quadraticCurveTo(side(1, 1), e[1], side(0.9, 1), lerp(B, T, 0.9));
  for (let j = 8; j >= 1; j--) c.lineTo(side(j / 10, 1), lerp(B, T, j / 10));
  c.quadraticCurveTo(bw + 2, B, bw - 12, B);
  c.closePath();
}
function drawPudding(c) {
  const T = surfY(), B = L.plate, pts = pudTopPts(), xs = S.s;
  // 皿
  c.fillStyle = 'rgba(74,42,22,.2)'; c.beginPath(); c.ellipse(0, B + 13, 204, 13, 0, 0, TAU); c.fill();
  const dk = duskK() * 0.4 + clamp(S.sky - 6, 0, 1) * 0.6; // 皿も 夕方から 暗くなる
  c.fillStyle = mixCol('#dfe9ee', '#7f84ae', dk); c.beginPath(); c.ellipse(0, B + 5, 198, 15, 0, 0, TAU); c.fill();
  c.fillStyle = mixCol('#ffffff', '#a3a7cd', dk); c.beginPath(); c.ellipse(0, B + 1, 194, 13, 0, 0, TAU); c.fill();
  c.strokeStyle = '#6fa3bd'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, B + 1, 184, 10, 0, 0, TAU); c.stroke();
  // 本体
  pudPath(c, pts);
  const gr = c.createLinearGradient(-170, 0, 170, 0);
  const P = pud(), deepN = Math.floor(S.sink / RH + 0.2);
  gr.addColorStop(0, P.body[0]); gr.addColorStop(0.22, P.body[1]); gr.addColorStop(0.55, P.body[2]); gr.addColorStop(1, P.body[3]);
  c.fillStyle = gr; c.fill();
  // 沈んだ校舎
  c.save(); c.clip();
  const hush = S.st === 'play' && (S.warnT > 0 || !!S.crisis || lessonOn() || (S.lowT > 0.4 && isLow()) || browBusy()); S.bz = lerp(S.bz, hush ? 1 : 0, hush ? 0.25 : 0.1); // おでこに「なでて！」などが 出ている あいだは、うしろの 地下教室を うすくして 文字を 読ませる
  for (let i = 0; i < S.rooms.length; i++) {
    const p = roomPos(i);
    if (p.h >= -2 || p.y - RH > B) continue;
    drawRoom(c, S.rooms[i].type, p.x, p.y, { w: S.rooms[i].w, v: S.rooms[i].v, rot: p.rot, t: S.t * 0.5 + i, mood: S.rooms[i].joy > 0 ? 1 : 0, a: clamp(1.1 + p.h / RH * 0.16, 0.5, 0.94) * (1 - 0.94 * S.bz), nt: 1 }); // 0.94：「なでて！」の あいだは ほとんど 消す（うすく のこすと、文字の うしろで ぼやけた ゴミに 見えた）。 // a：沈んだ ばかりの 地下1階は はっきり、下ほど うすく（うすい 半透明だと、表示の 乱れに 見えた） // 沈んだ 部屋の 名札は 出さない（寝顔の まわりを すっきり させる）。かわりに 横の 札が「地下教室」と 伝える（drawBase）
  }
  c.globalAlpha = 1;
  const g2 = c.createLinearGradient(0, T, 0, B);
  g2.addColorStop(0, 'rgba(' + P.tint + ',.1)'); g2.addColorStop(0.22, 'rgba(' + P.tint + ',.2)'); g2.addColorStop(0.45, 'rgba(' + P.tint + ',.62)'); g2.addColorStop(1, 'rgba(' + P.deep + ',.92)');
  c.fillStyle = g2; c.fillRect(-220, T - 40, 440, B - T + 60);
  drawLamps(c, B);
  for (let i = 0; i < S.rooms.length; i++) { // 沈んだ 部屋の わくを、プリンの 色の 手前に くっきり かく。中が うすくても、表示の 乱れではなく「中に ある 教室」だと 分かるように。寝顔に かかる 地下3階からは かかない
    const p = roomPos(i), d = -p.h / RH; if (d < 0.5 || d > 2.8) continue;
    const a = clamp((d - 0.5) * 2, 0, 1) * clamp(1.3 - d * 0.45, 0, 0.85) * (1 - S.bz); if (a < 0.02) continue;
    c.save(); c.globalAlpha = a; c.translate(p.x, p.y); c.rotate(p.rot); rr(c, -S.rooms[i].w / 2, -RH, S.rooms[i].w, RH, 3); c.strokeStyle = '#6b3416'; c.lineWidth = 2.4; c.stroke(); c.restore();
  }
  // 地下でプリンを食べながら泳ぐ生徒。授業中は 出さない（小さくて、寝顔や「なでて！」の まわりの ゴミに 見えた）
  if (S.st !== 'play' && leftK() > 0.5) for (let i = 0; i < Math.min(S.st === 'title' ? 1 : 3, deepN); i++) {
    const sp = 0.32 + i * 0.07, ph = S.t * sp + i * 1.9, d = Math.cos(ph) > 0 ? 1 : -1, sx = Math.sin(ph) * (118 + i * 6) + xs * 0.5, sy = lerp(T, B, 0.36 + (i * 0.37 % 0.55)) + Math.sin(S.t * 2 + i) * 4;
    c.globalAlpha = 0.72;
    for (let k = 1; k < 4; k++) dot(c, sx - d * (12 + k * 8), sy + Math.sin(S.t * 5 + k) * 2, 3.6 - k * 0.8, 'rgba(255,255,255,.55)');
    c.save(); c.translate(sx, sy); c.scale(d, 1); c.rotate(1.25 + Math.sin(S.t * 5 + i) * 0.12); kid(c, 0, 6, i + 1, 0, S.t + i); c.restore();
    line(c, sx + d * 12, sy + 3, sx + d * 20, sy + 1 + Math.sin(S.t * 8 + i) * 2, '#e8eef2', 2);
    if ((S.t * 0.5 + i * 0.4) % 2 < 0.7) txt(c, 'もぐ', sx + d * 8, sy - 15, 12, '#6b3416');
  }
  c.globalAlpha = 1;
  // つや
  c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-124 + xs * 0.4, lerp(T, B, 0.52), 7, 34, 0.16, 0, TAU); c.fill();
  c.beginPath(); c.arc(-134 + xs * 0.2, lerp(T, B, 0.8), 5, 0, TAU); c.fill();
  // カラメル。沈んだ 部屋の 前だけ うすく のばす（たれた カラメルが、地下1階の 上半分を かくしていた）
  const cn = clamp(S.sink / RH, 0, 1), ci = Math.min(S.rooms.length, Math.ceil(S.sink / RH - 0.05)) - 1, cr = cn > 0 && ci >= 0 ? S.rooms[ci] : null;
  if (cr) { const q = roomPos(ci).x - xs, k = S.capW ? 0.15 : 1; S.capX = lerp(S.capX, q, k); S.capW = lerp(S.capW, cr.w / 2, k); } // つぎの 部屋が 沈みはじめても、とばずに うごく
  const thin = x => cr ? 1 - 0.72 * cn * clamp((S.capW + 24 - Math.abs(x - S.capX)) / 24, 0, 1) : 1;
  const edge = x => T + 5 + (12 + Math.max(0, Math.sin(x * 0.052 + 0.8)) * 15 + Math.max(0, Math.sin(x * 0.11 + 2)) * 8) * thin(x) + waveAt(x) * 0.7 + Math.sin(S.t * 1.3 + x * 0.05);
  const drip = oy => {
    c.beginPath(); c.moveTo(-230, T - 60); c.lineTo(230, T - 60);
    for (let i = 46; i >= 0; i--) { const x = -165 + i * 330 / 46; c.lineTo(x + xs, edge(x) + oy); }
    c.closePath();
  };
  drip(6); c.fillStyle = 'rgba(120,58,16,.2)'; c.fill(); // 体に おちる 影
  drip(0);
  const g3 = c.createLinearGradient(0, T, 0, T + 42);
  g3.addColorStop(0, P.top[0]); g3.addColorStop(0.3, P.top[1]); g3.addColorStop(1, P.top[2]);
  c.fillStyle = g3; c.globalAlpha = 0.93; c.fill(); c.globalAlpha = 1;
  c.fillStyle = 'rgba(255,226,180,.42)'; for (const x of [-112, 2, 130]) { if (thin(x) < 0.8) continue; c.beginPath(); c.ellipse(x + xs - 5, edge(x) - 13, 2.6, 6.5, 0.15, 0, TAU); c.fill(); } // たれた所の つや
  c.restore();
  c.strokeStyle = 'rgba(255,214,150,.75)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
  for (let i = 2; i < 10; i++) { const q = pts[i]; if (i === 2) c.moveTo(q[0], q[1] + 6); else c.lineTo(q[0], q[1] + 6); }
  c.stroke(); c.lineCap = 'butt';
  if (S.sink > 4) { // 沈んだ部屋が 寝顔に かさならないよう、顔の まわりだけ プリンを こくする
    c.save(); c.translate(xs * 0.45, lerp(T, B, 0.62) + 4); c.scale(1, 0.5); c.globalAlpha = clamp(S.sink / RH, 0, 1);
    const g4 = c.createRadialGradient(0, 0, 62, 0, 0, 122); g4.addColorStop(0, 'rgba(' + P.tint + ',.84)'); g4.addColorStop(1, 'rgba(' + P.tint + ',0)');
    c.fillStyle = g4; c.beginPath(); c.arc(0, 0, 122, 0, TAU); c.fill(); c.restore();
  }
  drawWear(c, pts, T, B, xs); drawPudLight(c, pts);
  drawFace(c, xs * 0.45, lerp(T, B, 0.62)); drawBase(c, T);
}
// プリンに 沈んだ 部屋の 横の 小さい 札「地下教室」。いちばん上の 沈んだ 部屋に 1まいだけ。半透明の 部屋が、表示の まちがいではなく 地下の 教室だと、いつ 見ても 分かるように。
// 高さは プリンの 表面から きめる（沈む とちゅうで 上下に とばない）。おでこに「なでて」・校長の 話・けっかの 文字が 出ている あいだは ゆずる
function drawBase(c, T) {
  const n = Math.floor(S.sink / RH + 0.1), r = S.rooms[n - 1];
  const on = S.st === 'play' && S.phase === 'build' && !!r && !S.crisis && !S.dream && !S.lunch && !S.clean && !lessonOn() && S.gloom < 0.05 && S.warnT <= 0 && S.slipT <= 0 && S.talk <= 0 && !isLow() && !browBusy() && S.deepN !== 1 && !(S.info && S.info.sink); // slipT：「つるっ」を 読んでいる あいだも ゆずる  deepN・info.sink：はじめて 沈んだ ときは、いちばん下の 説明を 読みおわってから 札を 出す（同じ ことを 2か所で いちどに 読ませない）
  S.dpA = clamp(S.dpA + (on ? 0.12 : -0.2), 0, 1);
  if (n !== S.dpN) { if (n > S.dpN) S.dpT = 1; S.dpN = n; S.dpX = null; }
  if (on) S.dpT = Math.max(0, S.dpT - 0.06); /* 待っている あいだは とっておき、札が 出た ときに はねる */ if (!r || S.dpA <= 0) return;
  const s = '地下教室'; c.font = '900 13px ' + FONT;
  const w = c.measureText(s).width + 13, d = r.x < -8 ? 1 : -1, far = r.w / 2 + w / 2 + 6, px = roomPos(n - 1).x; // 部屋が 左に よっている ときは 右に 出す（部屋の 絵を かくさない）
  const x1 = d < 0 ? Math.max(px - far, S.s - 134 + w / 2) : Math.min(px + far, S.s + 134 - w / 2), z = CALM ? 1 : 1 + Math.sin(S.dpT * Math.PI) * 0.22; // 沈んだ しゅんかんに 1回 はねる
  S.dpX = S.dpX === null ? x1 : lerp(S.dpX, x1, 0.2);
  c.save(); c.globalAlpha = S.dpA; c.translate(S.dpX, T + 39); c.scale(z, z);
  c.fillStyle = '#fffdf3'; rr(c, -w / 2, -9.5, w, 19, 4); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 1.5; c.stroke(); txt(c, s, 0, 0.5, 13, '#4a2a16');
  c.restore();
}
const OW_T = 0.7; // びくっと した 顔の 秒数
const ringNear = () => S.st === 'play' && S.phase === 'boss' && !S.banner && !!S.boss && S.boss.st === 'fight' && (S.boss.ring < 1.6 || (S.boss.words || []).some(w => !w.good && w.vy > 0 && w.y > L.top - 60)); // 時計が 鳴る・西日が 光る・ゼリーの 赤い声が とどく 直前。プリンは まゆを ひそめ、生徒は あわてる
function drawFace(c, x, y) {
  const awake = S.st === 'wake' || (S.st === 'result' && S.woke) || endingEyes() || titleAwake(), sl = Math.min(S.sleep / S.maxSleep, 1 - 0.72 * S.stir, 1 - 0.56 * S.gloom, 1 - 0.86 * S.peek, lessonOn() ? 0.16 + 0.5 * S.les.g : 1, ringNear() ? 0.45 : 1), col = '#6b3416'; // 寝がえりの あいだは、なでるまで 薄目の 起きそうな 顔（ゲージが へりきる 前に 平気な 寝顔へ もどらない）
  c.lineCap = 'round';
  // ほっぺ
  const ow = S.ow > 0 && !S.crisis, happy = !ow && S.petT > 0.3 && !S.crisis && !(S.gloom > 0.6 && !(ptr && ptr.st)); // びくっ／なでられて うれしい（寝がえりの 前は、なでている ときだけ）
  if (S.gloom > 0.02 && !awake) { // いやな 予感：おでこの 両がわに たての 線が おりてきて、ひやあせが 1つぶ ながれる（色で ぬりつぶすと、黄色い 体では よごれに 見えた）
    c.save(); c.globalAlpha = 0.85 * S.gloom;
    const g0 = Math.max(y - 50, L.top + 66), gl = Math.max(5, y - 27 - g0); // 低い 画面でも、上の「なでる じゅんび！」（lesson.js）と 下の まゆに かからない
    for (const d of [-1, 1]) for (let i = 0; i < 5; i++) line(c, x + d * (30 + i * 9), g0, x + d * (30 + i * 9), g0 + Math.min(gl, [11, 17, 13, 18, 10][i]) * S.gloom, '#5a68a8', 2.6);
    const p = CALM ? 0.4 : (S.t * 0.55) % 1, sx = x + 88, sy = y - 32 + p * 30; c.globalAlpha = S.gloom * Math.min(1, (1 - p) * 4, p * 8);
    c.fillStyle = '#bfe6f4'; c.strokeStyle = '#5b9fc0'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx, sy - 11); c.quadraticCurveTo(sx + 8, sy + 1, sx, sy + 6); c.quadraticCurveTo(sx - 8, sy + 1, sx, sy - 11); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  const fk = S.st === 'play' && S.face && !ow && sl >= 0.35 ? S.face.k : ''; // 積んだ 部屋への はんのう（main.js の effect）。起きそうな 顔が いちばん 先
  c.fillStyle = fk === 'science' ? 'rgba(96,176,84,.72)' : 'rgba(240,120,70,' + (0.42 + 0.26 * S.petT) + ')'; c.beginPath(); c.ellipse(x - 74, y + 17, 15, 9, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 74, y + 17, 15, 9, 0, 0, TAU); c.fill();
  if (awake) {
    const k = clamp(S.wakeT * 7, 0, 1), bl = (S.wakeT > 2 && S.t % 3 < 0.12) ? 0.1 : 1;
    for (const d of [-1, 1]) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + d * 44, y - 3, 21, 24 * k * bl, 0, 0, TAU); c.fill();
      c.strokeStyle = col; c.lineWidth = 3; c.stroke();
      if (bl === 1) { dot(c, x + d * 44, y - 5, 10 * k, '#3a1c0c'); dot(c, x + d * 44 + 4, y - 10, 3.6 * k, '#fff'); }
    }
    c.fillStyle = '#a5372a'; c.beginPath();
    const mo = S.wakeT > 0.75 && !S.ending ? 1 : 0.25; c.ellipse(x, y + 26, 13, 13 * mo, 0, 0, TAU); c.fill();
    if (mo === 1) { c.fillStyle = '#f08a7a'; c.beginPath(); c.ellipse(x, y + 33, 8, 5, 0, 0, TAU); c.fill(); }
    c.lineCap = 'butt'; return;
  }
  const br = Math.sin(S.t * 1.5);
  c.strokeStyle = col; c.lineWidth = 4;
  const tw = sl < 0.35 ? Math.sin(S.t * 24) * 1.6 : 0;
  // 目（浅い眠りだと薄目があく）
  c.lineJoin = 'round';
  for (const d of [-1, 1]) {
    if (ow) { const q = x + d * 44, j = Math.sin(S.t * 50) * 1.5; c.beginPath(); c.moveTo(q + d * 10, y - 13 + j); c.lineTo(q - d * 9, y - 4 + j); c.lineTo(q + d * 10, y + 5 + j); c.stroke(); continue; } // ＞＜
    if (happy) { c.beginPath(); c.arc(x + d * 44, y + 9, 17, Math.PI * 1.18, Math.PI * 1.82); c.stroke(); continue; } // にっこり
    if ((d === 1 || S.crisis) && ((sl < 0.25 && S.st === 'play') || S.peek > 0.05)) { // peek：タイトルで 教室が のった あと、片目だけ うすく あける（title.js）
      const eh = S.crisis ? 5 + 15 * clamp(1 - S.crisis.t / CRISIS, 0, 1) * (1 - S.crisis.g * 0.8) : S.peek > 0 ? 2 + 11 * S.peek : 7;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + d * 44, y + tw, 17, eh, 0, 0, TAU); c.fill(); c.lineWidth = 3; c.stroke();
      dot(c, x + d * 44 + (S.peek > 0 ? Math.sin(S.peekT * 6) * 8 : Math.sin(S.t * 2) * 7), y + tw + 1, Math.min(5, eh * 0.72), '#3a1c0c'); c.lineWidth = 4;
    } else { c.beginPath(); c.arc(x + d * 44, y - 8 + (d === 1 ? tw : 0), 17, Math.PI * 0.18, Math.PI * 0.82); c.stroke(); }
    if (sl < 0.5) { c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + d * 32, y - 17); c.lineTo(x + d * 54, y - 23); c.stroke(); c.lineWidth = 4; }
  }
  // 口
  if (happy) { c.beginPath(); c.arc(x, y + 15, 9, Math.PI * 0.12, Math.PI * 0.88); c.stroke(); }
  else if (fk === 'kitchen') { // においに つられて もぐもぐ
    const m = Math.abs(Math.sin(S.t * 9)); c.fillStyle = '#a5372a'; c.beginPath(); c.ellipse(x, y + 23, 12, 4 + m * 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#f08a7a'; c.beginPath(); c.ellipse(x, y + 25 + m * 3, 7, 1.5 + m * 3, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(190,232,244,.95)'; c.beginPath(); c.ellipse(x + 14, y + 34 + m * 2, 3.6, 9 + m * 2, 0, 0, TAU); c.fill();
  } else if (S.st === 'play' && S.phase === 'build' && S.quiet > 0 && !S.say && !ow && sl >= 0.35 && !fk) { // 「しずか」が のこっている あいだは 口に チャック
    line(c, x - 12, y + 22, x + 12, y + 22, col, 3); for (let i = -2; i <= 2; i++) line(c, x + i * 4.6, y + 18.5, x + i * 4.6, y + 25.5, col, 1.8); dot(c, x + 14, y + 22, 3.4, '#e0a52e');
  } else if (sl < 0.35 || ow || fk === 'science') { c.beginPath(); c.moveTo(x - 9, y + 23); c.quadraticCurveTo(x - 4, y + 18, x, y + 23); c.quadraticCurveTo(x + 5, y + 28, x + 9, y + 22); c.stroke(); }
  else {
    c.fillStyle = '#a5372a'; c.beginPath(); c.ellipse(x, y + 22, 7 + br, 5 + br * 2.4 + (S.say || fk === 'music' ? Math.abs(Math.sin(S.t * 9)) * 4 : 0), 0, 0, TAU); c.fill(); // 寝言と 子守唄の あいだは 口が うごく
    if (fk === 'music' || fk === 'pool') for (let i = 0; i < 3; i++) { // 口の 左から、子守唄の 音符か 水の あわが のぼる
      const p = (S.t * 0.7 + i / 3) % 1, px = x - 18 - p * 34, py = y + 32 - p * 10 + Math.sin(S.t * 4 + i * 2) * 1.5; /* 左目（下の はしは y + 9）の 下を 横へ ながす。目に かさねない */ c.globalAlpha = Math.sin(p * Math.PI);
      if (fk === 'music') note(c, px, py, 5, '#2f5b4a'); else { c.strokeStyle = '#5fb0d8'; c.lineWidth = 2; c.beginPath(); c.arc(px, py, 3 + i, 0, TAU); c.stroke(); }
      c.globalAlpha = 1;
    }
    c.fillStyle = 'rgba(190,232,244,.9)'; c.beginPath(); c.ellipse(x + 10, y + 30 + br, 3, 6 + br, 0, 0, TAU); c.fill();
  }
  // 鼻ちょうちん
  if (sl > 0.3 && !(S.clean && S.clean.nose > 0)) {
    // のこっている 効果は 鼻ちょうちんの 中に 見せる：パソコン室＝よみこみ中の くるくる　天文台＝連続を まもる 星。校長の 長話の あいだは 大きく ふくらむ
    const now = S.st === 'play' && S.phase === 'build', lag = now && S.lag > 0, star = now && !lag && S.keep > 0;
    const r = Math.max(lag || star ? 12 : 0, 6 + (br + 1) * 4.5 * sl + S.fk * 7 + (now && S.talk > 0 ? 4 : 0)) * clamp(1 - S.ow / OW_T * 4, 0, 1), nx = Math.min(x + 7 + r * 0.45, x + 26 - r), ny = y + 9 - r * 0.62; // びくっと すると パチンと われて、＞＜の 顔が おわる ころ（さいごの 4分の1）に また ふくらむ。目と 目の あいだで ふくらみ、右目を かくさない（26：右目の 内がわの はしが 27.7。熟睡や 長話で いちばん 大きい 26 でも、両目の あいだに おさまる）
    const br2 = ow ? (OW_T - S.ow) / 0.2 : 1; // われた しゅんかんの 0.2秒だけ、しぶきが まるく とぶ
    if (br2 >= 0 && br2 < 1) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3, q = 6 + br2 * 7; line(c, x + 13 + Math.cos(a) * q, y + 2 + Math.sin(a) * q, x + 13 + Math.cos(a) * (q + 5 * (1 - br2)), y + 2 + Math.sin(a) * (q + 5 * (1 - br2)), '#4f9cc4', 2.6); }
    if (r > 0.4) {
    c.fillStyle = 'rgba(205,240,250,.62)'; c.beginPath(); c.arc(nx, ny, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.5; c.stroke(); dot(c, nx - r * 0.3, ny - r * 0.35, r * 0.18, '#fff');
    if (lag) for (let i = 0; i < 7; i++) { const a = Math.floor(S.t * 11) * TAU / 8 - i * TAU / 8; dot(c, nx + Math.cos(a) * r * 0.55, ny + Math.sin(a) * r * 0.55, r * 0.17 * (1 - i * 0.12), '#3f6fd0'); }
    if (star) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - TAU / 4, q = r * (i % 2 ? 0.28 : 0.64); c.lineTo(nx + Math.cos(a) * q, ny + Math.sin(a) * q); } c.closePath(); c.fillStyle = '#ffd23c'; c.fill(); c.strokeStyle = '#a86a12'; c.lineWidth = 1.2; c.stroke(); }
    }
  }
  c.lineCap = 'butt';
}

/* ---------- スプーンクレーン ---------- */
function drawSpoon(c) {
  if (S.st !== 'play' || S.phase === 'end' || (S.boss && S.boss.kind === 'jelly')) return;
  const x = S.spx, y = L.spoon, tilt = S.tilt, away = S.phase === 'boss' && S.boss && S.boss.st === 'sleep' ? 1 - S.boss.t * 4 : 1 - S.rest; if (away <= 0) return; // ボスが ねたら スプーンは すっと 消える（うかんでくる 時計と かさねない）。寝がえりの まえぶれでは 上へ ひっこむ（lesson.js の S.rest）
  c.save(); c.globalAlpha = away; c.translate(x, y - S.rest * 24); c.rotate(tilt * 0.6);
  c.lineCap = 'round';
  // 柄は 点数・ゲージに とどかない 長さで おわる（はしに 丸い かざり）。右へ よったときは 画面の外に 出ないよう 立てる
  const hx = 86 - x * 0.22, hy = -40, handle = () => { c.beginPath(); c.moveTo(40, 3); c.bezierCurveTo(70, 3, hx - 6, -12, hx, hy); c.stroke(); };
  const au = (a, b) => mixCol(a, b, S.fk), rim = au('#7f8c93', '#a86a12'), lit = au('#cfd9de', '#ffdc62'); // 熟睡タイムの あいだは 金の スプーン（S.fk：0〜1）
  c.strokeStyle = rim; c.lineWidth = 9; handle(); dot(c, hx, hy, 9, rim);
  c.strokeStyle = lit; c.lineWidth = 5; handle(); dot(c, hx, hy, 7, lit); dot(c, hx, hy, 2.8, rim);
  if (pk('slow')) { // 校則「スプーンは 徐行」：柄の はしに 三角の 標識
    c.lineJoin = 'round'; c.fillStyle = '#fffdf3'; c.strokeStyle = '#d2452f'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(hx - 13, hy - 9); c.lineTo(hx + 13, hy - 9); c.lineTo(hx, hy + 13); c.closePath(); c.fill(); c.stroke(); txt(c, '徐', hx, hy - 2, 10, '#2f5d8c');
  }
  const gr = c.createLinearGradient(0, -4, 0, 16); gr.addColorStop(0, au('#f2f6f8', '#fff6c8')); gr.addColorStop(0.5, au('#b7c3c9', '#ffd23c')); gr.addColorStop(1, rim);
  const bw = 57 * RH / RH_MIN, bq = bw * 0.72; // 皿の はば。部屋の 大きさ（data.js の RH）に あわせる
  c.fillStyle = gr; c.beginPath(); c.moveTo(-bw, -2); c.quadraticCurveTo(0, 4, bw, -2); c.quadraticCurveTo(bq, 18, 0, 18); c.quadraticCurveTo(-bq, 18, -bw, -2); c.fill();
  c.strokeStyle = au('#66737a', '#8a5a12'); c.lineWidth = 1.5; c.stroke(); c.lineCap = 'butt';
  if (S.fk > 0.5) for (let i = 0; i < 3; i++) { // きらっと 光る
    const r = 9 * Math.sin(((S.t * 0.8 + i / 3) % 1) * Math.PI) * S.fk, u = [-48, 26, hx][i], v = [5, 13, hy][i]; if (r < 0.5) continue;
    c.fillStyle = '#fffdf3'; c.beginPath(); c.moveTo(u, v - r); c.quadraticCurveTo(u, v, u + r, v); c.quadraticCurveTo(u, v, u, v + r); c.quadraticCurveTo(u, v, u - r, v); c.quadraticCurveTo(u, v, u, v - r); c.fill();
  }
  if (S.item && !(S.sw && S.sw.inn)) { // 「とっておき」から 飛んでくる あいだは、まだ のせない（drawChips）
    const s = clamp(0.6 + S.itemT * 4, 0.6, 1); // 0.1秒で もとの 大きさに なる。落とせるように なる とき（main.js の drop の 0.1）には、もう 名札も 生徒も 読める
    c.save(); c.scale(s, s);
    if (S.item.type === 'futon') drawFuton(c, 0, 1, 0);
    else if (S.item.type === 'curtain') drawCurtainRoll(c, 0, 1);
    else drawRoom(c, S.item.type, 0, 1, { w: S.item.w, v: S.item.v, t: S.t, mood: 0, nk: itemK(S.item) });
    c.restore();
  }
  c.restore();
}

/* ---------- ボスの 目：やられた ＞＜ と、とくいげな ＾＾（時計・西日・ゼリーで 同じ かきかた）。w：まんなかから 目まで  s：目の 大きさ ---------- */
function bossEyes(c, x, y, w, s, col, ouch, lw) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const d of [-1, 1]) {
    const q = x + d * w; c.beginPath();
    if (ouch) { c.moveTo(q + d * s, y - s); c.lineTo(q - d * s * 0.8, y); c.lineTo(q + d * s, y + s); } else { c.moveTo(q - s, y + s * 0.6); c.lineTo(q, y - s * 0.7); c.lineTo(q + s, y + s * 0.6); }
    c.stroke();
  }
  c.lineCap = 'butt';
}
const haHop = b => b.ha > 0 && b.st === 'fight' ? Math.abs(Math.sin(b.ha * 14)) * (CALM ? 0 : 5) : 0; // 笑うと 小さく はねる

/* ---------- 西日とカーテン ---------- */
const PANE = 72;
function paneAt(b, x) { // x に 落とした カーテンが かかる 窓。しまった 窓でも、となりの あいた 窓との 境目の 近くなら そちらに かける（むだに しない）
  const at = q => clamp(Math.floor((q + PANE * 2) / PANE), 0, 3), i = at(x); if (!b.panes[i].on) return i;
  for (const d of [-16, 16]) { const j = at(x + d); if (!b.panes[j].on) return j; }
  return i;
}
function drawCurtainRoll(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  c.fillStyle = '#5f8f7a'; rr(c, -34, -24, 68, 24, 5); c.fill();
  for (let i = 0; i < 6; i++) box(c, -29 + i * 11, -22, 4, 20, i % 2 ? '#4a7562' : '#7fb09a');
  box(c, -38, -27, 76, 4, '#b98149'); dot(c, -39, -25, 4, '#e0a52e'); dot(c, 39, -25, 4, '#e0a52e');
  c.restore();
}
function drawSun(c) { // 校舎のうしろに描く
  const b = S.boss, out = b.st === 'sleep' ? clamp(b.t / 1.5, 0, 1) : 0, inn = clamp(b.t0 * 2, 0, 1);
  const W = PANE * 4, x0 = -W / 2, y = b.y, h = 76, hot = clamp(1 - b.ring / b.ringMax, 0, 1);
  c.save(); c.globalAlpha = inn * (1 - out);
  // 窓の外
  const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#ff9a4e'); gr.addColorStop(1, '#ffd98a');
  c.fillStyle = gr; c.fillRect(x0, y, W, h);
  c.save(); c.beginPath(); c.rect(x0, y, W, h); c.clip();
  const sx = Math.sin(S.t * 0.7) * 70, sy = y + 40 + out * 60 - haHop(b), ouch = b.ouch > 0, r = 27 + hot * 7 + Math.sin(S.t * 6) * 1.2 - Math.sin(clamp((b.ouch || 0) / OUCH_T, 0, 1) * Math.PI) * 6; // カーテンを しめられると ちぢむ
  c.save(); c.translate(sx, sy); c.rotate(S.t * 0.5); c.fillStyle = 'rgba(255,240,170,.75)';
  for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(-5, r); c.lineTo(0, r + 14 + hot * 12); c.lineTo(5, r); c.fill(); }
  c.restore();
  dot(c, sx, sy, r, hot > 0.75 ? '#ff5a2a' : '#ff7a3a');
  if (ouch || b.ha > 0) bossEyes(c, sx, sy - 2, 9, 4, '#6b2410', ouch, 2.6);
  else {
    line(c, sx - 14, sy - 9, sx - 5, sy - 5, '#6b2410', 2.6); line(c, sx + 14, sy - 9, sx + 5, sy - 5, '#6b2410', 2.6);
    dot(c, sx - 8, sy, 2.8, '#6b2410'); dot(c, sx + 8, sy, 2.8, '#6b2410');
  }
  if (ouch) { c.fillStyle = '#bfe6f4'; c.beginPath(); c.ellipse(sx + 17, sy - 11, 3, 5, 0.3, 0, TAU); c.fill(); } // あせ
  c.fillStyle = '#6b2410'; c.beginPath(); c.ellipse(sx, sy + 11, 8, 2.5 + hot * 4, 0, 0, TAU); c.fill();
  // カーテン
  b.panes.forEach((p, i) => {
    if (p.k <= 0.01) return;
    const hh = h * p.k, px = x0 + i * PANE; c.fillStyle = '#5f8f7a'; c.fillRect(px, y, PANE, hh);
    for (let j = 0; j < 6; j++) box(c, px + 4 + j * 12 + Math.sin(S.t * 2 + j + i), y, 4, hh, j % 2 ? '#4a7562' : '#7fb09a');
    box(c, px, y + hh - 4, PANE, 4, '#e0a52e');
  });
  c.restore();
  for (let i = 0; i <= 4; i++) box(c, x0 + i * PANE - 2.5, y, 5, h, '#fff8e6');
  box(c, x0 - 8, y - 7, W + 16, 8, '#b98149'); box(c, x0 - 6, y + h - 1, W + 12, 4, '#fff8e6'); // 4：いちばん 低い 画面（論理高さ640）でも 屋根に さわらない
  // さしこむ光
  const fy = lerp(L.top, L.plate, 0.62);
  b.panes.forEach((p, i) => {
    if (p.k > 0.9) return; const px = x0 + i * PANE;
    c.globalAlpha = (1 - p.k) * (0.12 + hot * 0.24) * inn * (1 - out); c.fillStyle = '#fff2a0';
    c.beginPath(); c.moveTo(px + 4, y + h); c.lineTo(px + PANE - 4, y + h); c.lineTo(34 + i * 6, fy + 20); c.lineTo(-52 + i * 6, fy + 20); c.closePath(); c.fill();
  });
  c.globalAlpha = 1;
  if (b.st === 'fight') { // まぶしさゲージ
    const gy = y - 17; c.fillStyle = 'rgba(74,42,22,.75)'; rr(c, -60, gy, 120, 8, 4); c.fill();
    c.fillStyle = hot > 0.7 ? '#ff5a3a' : '#ffd24a'; rr(c, -58, gy + 1.5, Math.max(4, 116 * hot), 5, 2.5); c.fill();
  }
  c.restore();
}

/* ---------- となりのゼリー ---------- */
function drawJelly(c, b) {
  const hop = Math.sin(b.hop * Math.PI), wob = Math.sin(S.t * 11) * 0.05, done = b.st === 'sleep';
  c.save(); c.translate(b.x, L.top - 6 - hop * 24 - haHop(b)); c.scale(1 + wob - hop * 0.1, 1 - wob + hop * 0.14);
  const gr = c.createLinearGradient(0, -58, 0, 0); gr.addColorStop(0, 'rgba(150,232,130,.92)'); gr.addColorStop(1, 'rgba(60,176,110,.95)');
  c.fillStyle = gr; c.beginPath(); c.moveTo(-36, 0); c.quadraticCurveTo(-38, -12, -31, -30);
  for (let i = 0; i < 4; i++) { const x = -31 + i * 15.5; c.quadraticCurveTo(x + 7.75, -30 - 32 + Math.abs(i - 1.5) * 9, x + 15.5, i === 3 ? -30 : -44); }
  c.quadraticCurveTo(38, -12, 36, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(30,110,70,.6)'; c.lineWidth = 2; c.stroke();
  dot(c, -16, -36, 4, 'rgba(255,255,255,.6)'); dot(c, 18, -10, 4, 'rgba(255,210,90,.75)'); dot(c, -22, -9, 3.4, 'rgba(255,130,130,.75)');
  const k = -b.side; // 見ている向き
  if (done) { c.strokeStyle = '#174a30'; c.lineWidth = 2.4; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 11, -21, 5, Math.PI + 0.3, TAU - 0.3); c.stroke(); } }
  else if (b.ouch > 0 || b.ha > 0) bossEyes(c, k * 2, -22, 11, 4.5, '#174a30', b.ouch > 0, 2.6);
  else for (const d of [-1, 1]) { dot(c, d * 11 + k * 2, -23, 6, '#fff'); dot(c, d * 11 + k * 4, -23, 3, '#174a30'); }
  c.fillStyle = '#a5372a'; c.beginPath(); c.ellipse(k * 2, -10, 7, 3 + hop * 5, 0, 0, TAU); c.fill();
  c.restore();
  for (const w of b.words) {
    const near = w.vy > 0 && w.y > L.top - 90; c.font = '900 14px ' + FONT;
    const tw = c.measureText(w.s).width + 24, s = Math.min(1, 0.4 + w.t * 4) * (near && !w.good ? 1 + Math.sin(S.t * 22) * 0.06 : 1);
    c.save(); c.translate(w.x, w.y); c.scale(s, s);
    // 説明の「赤い声」と 見た目を あわせる。「おやすみ」は 青い 点線の ふち
    c.fillStyle = w.good ? '#cfe3ff' : near ? '#ffab94' : '#ffe0d6';
    c.strokeStyle = w.good ? '#4a68a8' : '#d2452f'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(0, 0, tw / 2 + 4, 21, 0, 0, TAU); c.fill(); if (w.good) c.setLineDash([5, 4]); c.stroke(); c.setLineDash([]);
    txt(c, w.s, 0, 1, 14, w.good ? '#34508c' : '#4a2a16'); c.restore();
  }
  // のこりの 数は、上の「あと○こ」（drawHud）だけで 見せる。同じ 数を 丸でも 出すと、声と まぎれる
}

/* ---------- 目覚まし時計 ---------- */
function drawBoss(c) {
  const b = S.boss; if (!b || b.kind === 'sun') return;
  if (b.kind === 'jelly') { drawJelly(c, b); return; }
  const ring = b.st === 'fight' && b.ring < 1.6, sh = ring ? Math.sin(S.t * 70) * 3 : 0;
  const fight = b.st === 'fight', ouch = fight && b.ouch > 0, sq = Math.sin(clamp((b.ouch || 0) / OUCH_T, 0, 1) * Math.PI) * 0.17; // 布団が のった しゅんかん、ぺちゃっと つぶれて もどる
  c.save(); c.translate(b.x + sh, b.y - haHop(b)); c.rotate(b.st === 'sleep' ? 0.25 : Math.sin(S.t * 5) * 0.08); c.scale(1 + sq, 1 - sq);
  const leg = Math.sin(S.t * 12) * 5; c.lineCap = 'round';
  line(c, -10, 22, -14 + leg, 33, '#4a2a16', 4); line(c, 10, 22, 14 - leg, 33, '#4a2a16', 4);
  // 羽
  if (b.st !== 'sleep') for (const d of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(d * 34, -4, 13, 6 + Math.abs(Math.sin(S.t * 22)) * 5, d * -0.5, 0, TAU); c.fill(); c.strokeStyle = 'rgba(74,42,22,.4)'; c.lineWidth = 1.2; c.stroke(); }
  for (const d of [-1, 1]) { c.fillStyle = '#e8b53c'; c.beginPath(); c.arc(d * 15, -22, 10, Math.PI * (d < 0 ? 0.85 : 1), Math.PI * (d < 0 ? 2 : 2.15)); c.closePath(); c.fill(); c.strokeStyle = '#7a4b12'; c.lineWidth = 1.5; c.stroke(); }
  dot(c, 0, 0, 26, ring ? '#ff3b22' : '#d2452f'); dot(c, 0, 0, 20, '#fffdf3');
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; line(c, Math.sin(a) * 16, Math.cos(a) * 16, Math.sin(a) * 18.5, Math.cos(a) * 18.5, '#8a5a2c', 1.3); }
  if (b.st === 'sleep') {
    c.strokeStyle = '#4a2a16'; c.lineWidth = 2.2; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * 7, -3, 4, 0.4, 2.7); c.stroke(); } dot(c, 0, 7, 2.4, '#a5372a');
  } else {
    if (ouch || b.ha > 0) bossEyes(c, 0, -3, 8, 3.6, '#4a2a16', ouch, 2.4);
    else {
      line(c, -12, -9, -4, -5, '#4a2a16', 2.4); line(c, 12, -9, 4, -5, '#4a2a16', 2.4);
      dot(c, -7, -1, 2.6, '#4a2a16'); dot(c, 7, -1, 2.6, '#4a2a16');
    }
    c.fillStyle = '#a5372a'; c.beginPath(); c.ellipse(0, 9, 6, ring ? 6 : b.ha > 0 ? 3 + haHop(b) * 0.6 : 2.5, 0, 0, TAU); c.fill();
    if (pk('soft')) { // 校則「時計は 小声で」：マスクを している
      for (const d of [-1, 1]) line(c, d * 9, 6, d * 19, 2, '#c9c4bd', 1.5);
      c.fillStyle = '#fff'; c.strokeStyle = '#9db6cf'; c.lineWidth = 1.2; rr(c, -10, 4, 20, 11, 4); c.fill(); c.stroke(); line(c, -7, 9.5, 7, 9.5, '#c9dfe6', 1.2);
    }
  }
  c.lineCap = 'butt';
  for (let i = 0; i < b.fut; i++) drawFuton(c, (i % 2 ? 5 : -5), -14 - i * 13, (i % 2 ? 0.08 : -0.08));
  c.restore();
  if (b.st === 'sleep') { // ねた 時計からも Zが のぼる
    for (let i = 0; i < 2; i++) { const p = (b.t * 0.7 + i * 0.5) % 1; c.globalAlpha = Math.sin(p * Math.PI); txt(c, 'Z', b.x + 34 + p * 12, b.y - 22 - p * 34, 13 + p * 7, '#fff8e6', 'center', '#6b3416', 3); }
    c.globalAlpha = 1;
  }
  if (b.st === 'fight') {
    const w = 66, p = clamp(b.ring / b.ringMax, 0, 1);
    c.fillStyle = 'rgba(74,42,22,.75)'; rr(c, b.x - w / 2, b.y + 37, w, 7, 3.5); c.fill();
    c.fillStyle = p < 0.3 ? '#ff5a3a' : '#ffd24a'; rr(c, b.x - w / 2 + 1.5, b.y + 38.5, (w - 3) * p, 4, 2); c.fill();
  } // のこりの 枚数は 上の「あと○まい」と、つもった 布団で 分かる。時計の 下には かかない（低い 画面で 屋根に かさなるため）
}

/* ---------- ふきだし ---------- */
function wrapText(c, s, max) { // ことばの切れ目（空白）で折り返す。1語が長すぎるときだけ 文字で切る
  const lines = []; let cur = '';
  for (const p of s.match(/[^ ]+ */g) || [s]) {
    if (cur && c.measureText(cur + p.trim()).width > max) { lines.push(cur.trim()); cur = ''; }
    for (const ch of p) { if (cur && ch !== ' ' && c.measureText(cur + ch).width > max) { lines.push(cur); cur = ''; } cur += ch; }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}
const WRAPS = {}; // 同じ せりふを 毎回 はかりなおさない
function wrapEven(c, s, max, size) { // 行の長さを そろえる（さいごの1語だけが 次の行に のこらないように）
  const key = size + '/' + max + '/' + s; if (WRAPS[key]) return WRAPS[key];
  let best = wrapText(c, s, max);
  if (best.length > 1) {
    const word = Math.max.apply(null, s.split(' ').map(p => c.measureText(p).width));
    for (let m = max - 8; m >= word; m -= 8) { const q = wrapText(c, s, m); if (q.length > best.length) break; best = q; }
  }
  return (WRAPS[key] = best);
}
function bubble(c, s, x, y, up, size, wide) {
  size = size || 13; c.font = '900 ' + size + 'px ' + FONT;
  const lines = wrapEven(c, s, wide || 230, size);
  const w = Math.max.apply(null, lines.map(q => c.measureText(q).width)) + 22, h = lines.length * (size + 5) + 12;
  const lim = Math.max(0, L.safe / 2 - w / 2 - 6);
  const bx = clamp(x, -lim, lim), by = up ? y - h - 9 : y + 9;
  c.fillStyle = '#fffdf3'; c.strokeStyle = '#6b3416'; c.lineWidth = 2;
  rr(c, bx - w / 2, by, w, h, 11); c.fill(); c.stroke();
  const tx = clamp(x, bx - w / 2 + 16, bx + w / 2 - 16), ey = up ? by + h - 1.5 : by + 1.5;
  c.beginPath(); c.moveTo(tx - 6, ey); c.lineTo(tx, up ? ey + 10 : ey - 10); c.lineTo(tx + 6, ey); c.fill();
  c.beginPath(); c.moveTo(tx - 6, ey + (up ? 1.5 : -1.5)); c.lineTo(tx, up ? ey + 10 : ey - 10); c.lineTo(tx + 6, ey + (up ? 1.5 : -1.5)); c.stroke();
  lines.forEach((q, i) => txt(c, q, bx, by + 6 + (size + 5) * (i + 0.5), size, '#4a2a16'));
}

/* ---------- まぶた（5時間目） ---------- */
function drawLids(c) {
  if (S.lid <= 0.01) return;
  const k = S.lid * S.lid * (3 - 2 * S.lid), hh = L.H * 0.5 * k, W = L.vw / 2 + 10;
  for (const d of [-1, 1]) {
    const y0 = d < 0 ? -10 : L.H + 10, y = d < 0 ? hh * 1.12 : L.H - hh * 0.78, bow = d < 0 ? 46 * (1 - k * 0.5) : -34 * (1 - k * 0.5);
    c.fillStyle = '#e9b48c'; c.beginPath(); c.moveTo(-W, y0); c.lineTo(W, y0); c.lineTo(W, y); c.quadraticCurveTo(0, y - bow * 1.6, -W, y); c.closePath(); c.fill();
    c.strokeStyle = '#5a3320'; c.lineWidth = 6; c.beginPath(); c.moveTo(W, y); c.quadraticCurveTo(0, y - bow * 1.6, -W, y); c.stroke();
    if (d < 0) for (let i = -5; i <= 5; i++) { const u = i / 5.5, lx = u * W, ly = y - bow * 0.8 * (1 - u * u); line(c, lx, ly, lx + u * 14, ly + 17, '#5a3320', 4); }
  }
  // 文字は 下の まぶたの 上に。校舎の 名札にも、いちばん下の 説明にも かさならない。「なでて」や 校長の話が 出ているときは ゆずる
  if (S.lid > 0.4 && S.warnT <= 0 && S.talk <= 0 && !isLow()) txt(c, 'ね…ねむい…（さわると 目があく）', 0, L.H - hh * 0.78 + 27 * (1 - k * 0.5) + 26, 17, '#fff8e6', 'center', '#4a2a16', 5);
}

/* ---------- HUD ---------- */
function drawHud(c) {
  if ((S.st !== 'play' && S.st !== 'pause') || (shownId === 'perk' && !L.hud)) return; // L.hud：main.js の perkFit。低い 画面の 校則えらびでは、見出しの うしろに ゲージを 出さない
  const X = -Math.min(L.vw / 2, 210) + 10, R = -X, rb = Math.min(R, L.vw / 2 - 100 / L.sc);
  const P = S.pd;
  c.fillStyle = '#fff8e6'; rr(c, X, 8, rb - X, 38, 10); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 2; c.stroke();
  const fs = P.sub.length > 4 ? 14 : 17; // 放課後の 長い 授業名だけ 小さくして、点数に ぶつからないように
  txt(c, S.period + (S.mode === 'endless' ? '' : ' / 6') + '時間目', X + 9, 17.5, 13.5, '#7a4b22', 'left'); txt(c, P.sub, X + 9, 34, fs, '#4a2a16', 'left');
  if (S.mode === 'endless' && S.floors) { // 放課後は 何階まで 積めたかが 記録。いままでの 最高を こえたら 赤くする
    const best = Number(SAVE.endlessF) || 0, over = best > 0 && S.floors > best; txt(c, S.floors + '階', X + 15 + P.sub.length * fs, 34, fs, over ? '#d2452f' : '#2f5b4a', 'left');
  }
  txt(c, Math.floor(S.showScore).toLocaleString('ja-JP'), rb - 10, 27, 22 + clamp((S.score - S.showScore) / 90, 0, 5), '#d2452f', 'right'); // ふえている あいだ すこし 大きくなる
  // ねむりゲージ
  const tag = S.saved || (!easy() && !(S.newbie && S.period < 3)); // はじめての登校では、使うか 3時間目に なるまで 出さない。右に「二度寝」の 札。ゲージは その分 短くして、文字と 赤い印が かさならないようにする
  const fv = S.fever > 0, y = 54, w = R - X - (tag ? 104 : 0), p = fv ? clamp(S.fever / feverT(), 0, 1) : clamp(S.sleep / S.maxSleep * (1 - STIR_CUT * S.stir), 0, 1), low = !fv && p < 0.3; // S.stir：寝がえりの まえぶれで、ゲージが みるみる へって 見える
  const jig = low || S.stir > 0 ? Math.sin(S.t * 30) * 1.2 : 0;
  c.fillStyle = '#2d3a5c'; rr(c, X + jig, y, w, 20, 10); c.fill();
  if (!fv && S.gh > p + 0.005) { // いま へった ぶん：色の ぬけた 青に、左へ ながれる 白い 矢じるし。赤い 帯だと「危険な 範囲」に 見えた
    const a = X + 3 + jig + Math.max(10, (w - 6) * p), b = X + 3 + jig + Math.max(10, (w - 6) * S.gh);
    c.fillStyle = '#7683b4'; rr(c, X + 3 + jig, y + 3, b - X - 3 - jig, 14, 7); c.fill();
    const word = !low && b - a > 62; // 広く へった ときは「へった」と ことばでも 書く。右に「起きそう！」が 出る ときは 書かない
    c.save(); c.beginPath(); c.rect(a, y + 3, Math.max(0, b - a - 4), 14); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.2; c.lineJoin = 'round';
    if (!low) for (let x = a + 12 - (CALM ? 0 : (S.t * 26) % 12); x < b + 12; x += 12) { if (word && Math.abs(x - (a + b) / 2) < 27) continue; c.beginPath(); c.moveTo(x + 2, y + 6); c.lineTo(x - 2, y + 10); c.lineTo(x + 2, y + 14); c.stroke(); }
    c.restore(); if (word) txt(c, 'へった', (a + b) / 2, y + 10.5, 13, '#fff', 'center', '#2d3a5c', 3);
  }
  c.fillStyle = fv ? '#b79bff' : low ? '#ff5a3a' : p < 0.55 ? '#ffb43a' : '#8fd4f2'; if (p > 0.01) { rr(c, X + 3 + jig, y + 3, Math.max(10, (w - 6) * p), 14, 7); c.fill(); }
  if (S.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + S.flash + ')'; rr(c, X, y, w, 20, 10); c.fill(); }
  // 起きそうな ときの 文字は 右へ よせる。左に のこった 赤い ゲージと かさねない
  if (low) txt(c, S.phase === 'end' ? 'ねむり（休み時間は 起きない）' : '起きそう！ なでて', X + w - 12, y + 10.5, S.phase === 'end' ? 12 : 15, '#ffe48a', 'right', '#2d3a5c', 3);
  else if (fv) txt(c, '熟睡タイム　起きない・得点2倍', X + 12, y + 10.5, 14, '#fff', 'left', '#2d3a5c', 4);
  else txt(c, 'ねむり', X + 12, y + 10.5, 14, '#2d3a5c', 'left'); // 3割より 多い あいだは、文字の 下は いつも 明るい 色。ふちどりなしの こい 文字に する（白い 文字と 紺の ふちは、ゲージの 紺の わくと つながって にじんで 見えた）
  if (tag) { // 0に なっても 寝かしなおせるか
    const used = S.saved && !S.crisis; c.fillStyle = used ? '#a5321f' : '#fff8e6'; rr(c, R - 98, y - 1, 98, 22, 7); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 1.5; c.stroke();
    txt(c, S.crisis ? 'いま なでて！' : used ? 'つぎは 起きる' : '二度寝 あと1回', R - 49, y + 10.5, 13, used ? '#fff8e6' : S.crisis ? '#d2452f' : '#4a2a16');
  }
  // のこり部屋・チャイム
  const fin = S.phase === 'end' && !S.lunch && !S.clean && shownId !== 'perk'; // 授業が おわった ところ。ますを うめたまま「クリア！」を 見せる
  if (S.phase === 'build' || fin) {
    const left = Math.max(0, S.goal - S.placed), gp = Math.min(15, 90 / S.goal); // 部屋数が 多くても 右の チャイムに ぶつからない幅
    const nr = S.rooms[S.rooms.length - 1], hop = nr ? Math.sin(clamp(nr.sq, 0, 1) * Math.PI) * 4 : 0; // 積んだ しゅんかん、うまった ますが はねる
    for (let i = 0; i < S.goal; i++) {
      const on = i < S.placed, e = i === S.placed - 1 ? hop : 0; c.fillStyle = e > 0.5 ? '#ffd23c' : on ? '#d2452f' : 'rgba(255,248,230,.85)'; c.strokeStyle = '#6b3416'; c.lineWidth = 1.5;
      rr(c, X + i * gp, 82 - e, gp - 3, 14, 2); c.fill(); c.stroke();
    }
    if (fin) { // ボスが まだ のこっている ときは「できた」だけ
      const s = S.pd.boss && !S.boss ? S.goal + '部屋 できた！' : S.period + '時間目 クリア！';
      txt(c, s, X + S.goal * gp + 5, 89, 17 + Math.sin(clamp(S.itemT * 4, 0, 1) * Math.PI) * 5, '#2f5b4a', 'left', '#fff8e6', 5);
      if (S.tb && S.tb.late) txt(c, 'ちこく はやさ 0点', R, 89, 15, '#8a5a2c', 'right', '#fff8e6', 5); // チャイムが 鳴ってしまった 授業
      else if (S.tb) { // のこり時間が 得点に かわる ところ。「チャイムまで」と 同じ 場所で 数えおろし、さいごに 何点に なったかを 見せる
        const z = S.tb.end && !CALM ? Math.sin(clamp((S.t - S.tb.at) * 4, 0, 1) * Math.PI) * 3 : 0;
        txt(c, S.tb.end ? 'はやさ +' + S.tb.v.toLocaleString('ja-JP') : 'のこり ' + S.tb.sec + '秒', R, 89, 16 + z, S.tb.end ? '#d2452f' : '#4a2a16', 'right', '#fff8e6', 5);
      }
      return;
    }
    // ことばを みじかくして 大きく出す（左は 部屋数、右は チャイム。2つ あわせても 幅370に おさまる）
    const last = left === 1 && !lessonOn() && !lessonDue(); // 寝がえりと まえぶれの あいだは 落とせないので せかさない。ただし 部屋数は 消さず、ふつうの 色で 出しておく（消えると 固まったように 見える）
    txt(c, last ? 'ラスト1部屋！' : 'あと' + left + '部屋', X + S.goal * gp + 5, 89, last ? 16 + Math.sin(S.t * 7) * 0.5 : 16, last ? '#d2452f' : '#4a2a16', 'left', '#fff8e6', 5);
    const hot = S.time < 8;
    if (easy()) { if (!S.banner && !lessonOn() && S.stir <= 0.25) /* 黒板にも「れんしゅう。いそがなくて OK」と 書いてあるので、出ている あいだは くりかえさない */ txt(c, 'れんしゅう ゆっくりでOK', R, 89, 14, '#2f5b4a', 'right', '#fff8e6', 5); } // 時計が すすまないので、数字は 出さない。寝がえりと まえぶれの あいだは、プリンの 顔だけを 見せる
    else { // さいごの 5秒は、秒の 音に あわせて 赤と 白が 入れかわる（大きさは かえないので、左の 部屋数に ぶつからない）
      const beat = S.time > 0 && S.time < 5 && S.time % 1 > 0.55;
      txt(c, 'チャイムまで ' + Math.max(0, Math.ceil(S.time)), R, 89, 16, beat ? '#fff8e6' : hot ? '#d2452f' : '#4a2a16', 'right', beat ? '#d2452f' : '#fff8e6', beat ? 6 : 5);
    }
    // 「ぴったり」の 連続は 屋根の 旗の 横（deep.js の drawStreak）、マットは 校舎の 両わきの 絵（deep.js の drawWear）で 見せる。「しずか」などの のこりは 一時停止の 画面で 読める（main.js の nowTips）
  } else if (S.phase === 'boss' && !S.crisis && S.boss && S.boss.st === 'fight') { // やることと、あと いくつかを 1行で
    const b = S.boss, s = b.kind === 'jelly' ? '赤い声を 割れ！ あと' + (b.need - b.got) + 'こ（おやすみは そのまま）' : b.kind === 'sun' ? 'あいた窓に カーテン！ あと' + b.panes.filter(p => !p.on).length + 'まい' : '目覚ましに 布団！ あと' + b.hp + 'まい' + (b.hp === 1 && !b.snooze && S.period === 6 && S.mode !== 'endless' ? 'で 開校！' : '');
    txt(c, s, 0, 89, 15, '#d2452f', 'center', '#fff8e6', 5);
  }
}

/* ---------- とっておき・つぎ ---------- */
const chipZ = it => Math.min(26.5 / RH, 60 / it.w); // 札の 中の 部屋の 大きさ。高さ 26.5・幅 60 までに おさめる（上の「とっておき」「つぎ」の 文字に かからない）
function drawChip(c, x, y, label, it, glow, empty) {
  const w = 68, h = 56;
  if (glow) { c.fillStyle = 'rgba(255,214,60,' + (0.55 + Math.sin(S.t * 7) * 0.3) + ')'; rr(c, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 13); c.fill(); }
  c.fillStyle = '#fff8e6'; rr(c, x - w / 2, y - h / 2, w, h, 10); c.fill(); c.strokeStyle = '#6b3416'; c.lineWidth = 2; c.stroke();
  txt(c, label, x, y - h / 2 + 9.5, 12, '#7a4b22');
  if (it) {
    const s = chipZ(it), nm = ROOMS[it.type].n;
    c.save(); c.translate(x, y + h / 2 - 14); c.scale(s, s); drawRoom(c, it.type, 0, 0, { w: it.w, v: it.v, t: S.t, nt: 1 }); c.restore();
    c.font = '900 12px ' + FONT; txt(c, nm, x, y + h / 2 - 7.5, Math.min(12, 12 * 62 / c.measureText(nm).width), '#4a2a16');
  }
  else if (empty) { txt(c, 'タップで', x, y + 3, 12, '#4a2a16'); txt(c, 'とっておく', x, y + 17, 12, '#4a2a16'); }
}
// 画面の いちばん下（お皿の所）に 1行で出す 説明。校舎・寝顔・「とっておき」「つぎ」の どれにも かさならない
// z：出た しゅんかんに 一度だけ はねる 大きさ  hot：はじめの 少しの間だけ 黄色く 光る（0〜1）
function caption(c, name, s, isNew, dy, z, hot) {
  c.font = '900 15px ' + FONT;
  const h = 25, y = L.H - h - 1.5 + (dy || 0), pad = 10, gap = name ? 8 : 0, m = isNew ? 24 : 0, a = c.measureText(name).width, b = c.measureText(s).width;
  const k = Math.min(1, (Math.min(L.vw, 430) - 10 - pad * 2 - gap - m) / (a + b)), w = (a + b) * k + pad * 2 + gap + m, x = -w / 2, my = y + h / 2 + 0.5;
  c.save(); z = Math.min(z || 1, Math.max(1, (L.vw - 6) / w)); c.translate(0, L.H - 1.5); c.scale(z, z); c.translate(0, 1.5 - L.H); // 下の はしを 軸に ふくらむ
  c.fillStyle = 'rgba(255,253,243,.96)'; rr(c, x, y, w, h, 8); c.fill();
  if (hot > 0) { c.fillStyle = 'rgba(255,214,60,' + 0.75 * hot + ')'; c.fill(); }
  c.strokeStyle = '#6b3416'; c.lineWidth = isNew ? 2 : 1.2; c.stroke();
  if (isNew) { c.fillStyle = '#d2452f'; rr(c, x + 6, y + 3, 19, 19, 4); c.fill(); txt(c, '新', x + 15.5, my, 13, '#fff8e6'); }
  if (name) txt(c, name, x + pad + m, my, 15 * k, '#d2452f', 'left');
  txt(c, s, x + pad + m + a * k + gap, my, 15 * k, '#4a2a16', 'left');
  c.restore();
}
// 積んだ部屋の 名前と効果。はじめての部屋には「新」
function drawInfo(c) {
  const f = S.info; if (!f || S.cut || S.st !== 'play' || S.crisis || S.lunch || S.warnT > 0 || S.slipT > 0 || (!f.nw && isLow())) return;
  const p = Math.min(1, f.t / 0.15); c.globalAlpha = Math.min(p, clamp((f.d - f.t) / 0.3, 0, 1));
  const u = clamp(f.t / 0.36, 0, 1), z = CALM ? 1 : 1 + Math.sin(u * Math.PI) * (f.nw ? 0.2 : 0.1); // 上を 見て 遊んでいても 気づくように
  caption(c, f.n, f.e, f.nw, (1 - p) * 8, z, f.nw ? clamp(1 - f.t / 0.8, 0, 1) : 0); c.globalAlpha = 1;
}
// はじめての人への 落とす案内
function drawGuide(c, busy) { // busy：「つるっ」などの けっかを 読んでいる あいだ。矢印を 文字に かさねない
  if (!S.item) return;
  const q = topSpot(), off = Math.abs(S.spx - q.x), on = off <= snapW(q.n), ok = off <= dropLim(q, S.item.w), y0 = L.spoon + 64, y1 = q.y - 12, col = on ? '#ffd23c' : '#fff8e6'; // 色は 練習の わく（drawGhost）と そろえる：白＝のる 金＝ぴったり
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (!busy && ok) for (let i = 0; i < 4; i++) {
    const p = (S.t * 0.8 + i / 4) % 1, y = lerp(y0, y1, p); c.globalAlpha = Math.sin(p * Math.PI);
    for (const k of [[12, '#6b3416'], [7, col]]) { c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); c.moveTo(S.spx - 15, y - 11); c.lineTo(S.spx, y); c.lineTo(S.spx + 15, y - 11); c.stroke(); }
  }
  c.globalAlpha = 1; c.lineCap = 'butt';
  const lim = Math.max(0, L.safe / 2 - 90);
  txt(c, on ? 'いま タップ！' : ok ? 'タップで のる' : 'まだ まって', clamp(S.spx, -lim, lim), L.spoon + 40, on ? 23 : 18, ok ? '#d2452f' : '#4a2a16', 'center', '#fff8e6', 6);
}
function drawChips(c) {
  if (S.st !== 'play' || S.phase !== 'build' || S.crisis || !chipsOn()) return;
  const top = S.rooms.length ? S.rooms[S.rooms.length - 1].type : '', q = holdRect(), u = S.sw;
  drawChip(c, q.x, q.y, 'とっておき', u ? null : S.hold, holdNew() || S.holdQ || (S.hold && pairOf(S.hold.type, top)), !u);
  if (S.next) { // スプーンに 部屋が 出て「つぎ」が 入れかわった しゅんかん、札が 小さく はねる
    const z = CALM || u || !S.item ? 1 : 1 + Math.sin(clamp(S.itemT * 5, 0, 1) * Math.PI) * 0.08;
    c.save(); c.translate(-q.x, q.y); c.scale(z, z); drawChip(c, 0, 0, 'つぎ', { type: S.next, w: ROOMS[S.next].w }, false); c.restore();
  }
  if (!u) return;
  const e = u.t * u.t * (3 - 2 * u.t), fly = (it, k, d) => { // 「とっておき」と スプーンの あいだを、2つの 部屋が すれちがって 飛ぶ。k：0＝スプーン 1＝札  d：ふくらむ むき
    const s = lerp(1, chipZ(it), k), b = Math.sin(k * Math.PI) * 26 * d;
    c.save(); c.translate(lerp(S.spx, q.x, k) + b, lerp(L.spoon + 1, q.y + 14, k)); c.scale(s, s); drawRoom(c, it.type, 0, 0, { w: it.w, v: it.v, rot: b * 0.012, t: S.t, mood: 1, nt: 1 }); c.restore();
  };
  if (u.inn) fly(u.inn, 1 - e, 1);
  fly(u.out, e, -1);
}
/* ---------- 組み合わせのカットイン ---------- */
const CUT_IN = 0.16, CUT_OUT = 0.22, CUT_MIN = CUT_IN + 1.5 + CUT_OUT; // つぎの部屋を 落としても、名前は かならず 1.5秒 読める
function showCut(u) { // 前の 帯が まだ 読めていなければ、そのあとに 出す
  if (S.cut && S.cut.t < CUT_MIN - CUT_OUT) { trimCut(); S.cut.next = u; } else S.cut = u;
}
function trimCut() { if (S.cut) S.cut.d = Math.min(S.cut.d, Math.max(CUT_MIN, S.cut.t + CUT_OUT)); } // 早めに しまう。のばしは しない
function drawCut(c) {
  const u = S.cut; if (!u) return;
  // その場で ふわっと 出て、うすくなって 消える（横に すべらせない。文字が 画面の 外で 切れない）
  const a = clamp(u.t / CUT_IN, 0, 1), k = Math.min(a, clamp((u.d - u.t) / CUT_OUT, 0, 1)), h = u.brief ? 23 : 29; if (k <= 0) return; // h：帯の 高さの 半分。brief は 名前だけ
  const fit = (s, z) => { c.font = '900 ' + z + 'px ' + FONT; const w = Math.max(1, c.measureText(s).width), q = Math.min(1, (L.safe - 56) / w); return { z: z * q, w: w * q }; }; // 長い ことばは 画面の 幅に おさめる
  const name = u.p.raw ? u.p.n : (u.isNew ? '新発見「' : '「') + u.p.n + '」', A = fit(name, u.brief ? 22 : 20), B = u.brief ? null : fit(u.p.d, 16);
  const X = (Math.max(A.w, B ? B.w : 0) + 46) / 2, z = CALM ? 1 : 0.86 + 0.14 * a + Math.sin(a * Math.PI) * 0.05; // 帯は 文字の 長さに あわせる。空を ふさがない
  c.save(); c.globalAlpha = k; c.translate(0, L.spoon + 58); c.rotate(-0.035); c.scale(z, z);
  c.fillStyle = '#d2452f'; c.beginPath(); c.moveTo(-X, -h); c.lineTo(X, -h); c.lineTo(X - 10, 0); c.lineTo(X, h); c.lineTo(-X, h); c.lineTo(-X + 10, 0); c.closePath(); c.fill();
  box(c, -X + 1, -h, X * 2 - 2, 3, '#ffe48a'); box(c, -X + 1, h - 3, X * 2 - 2, 3, '#ffe48a');
  txt(c, name, 0, B ? -11 : 1, A.z, '#fff8e6'); if (B) txt(c, u.p.d, 0, 13, B.z, '#fff3cf');
  c.restore();
}
/* ---------- 記念写真（建てた部屋ぜんぶ） ---------- */
// o：校歌を 歌っているとき {e:はじめから 何拍め（8分音符）, k:いま 歌われている部屋, all:全員で 歌う行}
// up：廃校。校舎が ばらばらに 空を 飛んでいる 写真に する（開校は プリンの 上に まっすぐ 建っている）
function drawPhoto(cv, list, P, o, up) {
  const c = cv.getContext('2d'), W = 320, H = 136, n = list.length; up = !!up && n > 0; c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1;
  const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, up ? '#6fb4dc' : '#a9dcec'); gr.addColorStop(1, up ? '#e4f4f6' : '#fff1cf'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
  dot(c, 284, 24, 13, '#fff6cf'); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(40, 24, 8, 0, TAU); c.arc(52, 19, 11, 0, TAU); c.arc(65, 24, 8, 0, TAU); c.fill();
  if (up) { // 雲の 下から、起きた プリンが 見上げている
    const px = 286, py = H - 10, r = 23; drawPudIcon(c, P, px, py, r, 0.4);
    for (const d of [-1, 1]) { dot(c, px + d * r * 0.34, py - r * 0.54, r * 0.25, '#5a2c12'); dot(c, px + d * r * 0.34, py - r * 0.54, r * 0.2, '#fff'); dot(c, px + d * r * 0.34 - r * 0.06, py - r * 0.6, r * 0.1, '#3a1c0c'); }
    dot(c, px, py - r * 0.24, r * 0.12, '#a5372a');
    for (let i = 0; i < 11; i++) dot(c, i * 33, H + 4 + i % 2 * 3, 11 + i % 3 * 3, '#ffffff');
  } else {
    box(c, 0, H - 14, W, 14, P.body[1]); c.fillStyle = P.top[1]; c.beginPath(); c.moveTo(0, H - 15); c.lineTo(W, H - 15);
    for (let x = W; x >= 0; x -= 8) c.lineTo(x, H - 9 + Math.sin(x * 0.12) * 3); c.fill();
  }
  if (!n) { txt(c, '更地', W / 2, H / 2, 24, '#8a5a2c'); return; }
  const rows = n <= 35 ? 5 : n <= 72 ? 8 : 12, cols = Math.ceil(n / rows), s = Math.min(26 / RH, 300 / (cols * (PIC_W + 4)), 104 / (Math.min(n, rows) * RH)) * (up ? 0.84 : 1), cw = (PIC_W + 4) * s;
  const by = H - (up ? 21 : 15), jx = i => up ? Math.sin(i * 2.4) * 11 * s : 0, jy = i => up ? Math.cos(i * 1.7) * 7 * s : 0; // by：いちばん下の 階の 床  jx・jy：飛んでいる 部屋の ばらつき
  const hop = cx => o ? Math.abs(Math.sin((o.e + cx) * Math.PI / 2)) * 3 : 0, sway = ry => o ? Math.sin(o.e * Math.PI / 4) * ry * 1.3 : 0; // 列ごとに はねて、上の階ほど ゆれる
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(i / rows), ry = i % rows, on = !!o && (o.all || o.k === list[i]); c.save(); c.translate(W / 2 + (cx - (cols - 1) / 2) * cw + sway(ry) + jx(i), by - ry * RH * s - hop(cx) + jy(i)); c.scale(s, s);
    if (up) {
      c.rotate(Math.sin(i * 1.9) * 0.15);
      if (!ry) for (const q of [-30, 0, 30]) { c.fillStyle = q ? '#ff9a4e' : '#ffd24a'; c.beginPath(); c.moveTo(q - 11, -2); c.lineTo(q, 24 + Math.sin((o ? o.e * 3 : 0) + q + i) * 6); c.lineTo(q + 11, -2); c.closePath(); c.fill(); } // いちばん下の 階の 火
    }
    drawRoom(c, list[i], 0, 0, { w: PIC_W, t: 1 + i + (o ? o.e * 0.21 : 0), mood: on || up ? 1 : 0, nt: 1, day: 1 }); // day：昼に とった 写真。夜でも 生徒が いる
    if (on && !o.all) { c.strokeStyle = '#ffd23c'; c.lineWidth = 5; c.strokeRect(-PIC_W / 2 + 3, -RH + 3, PIC_W - 6, RH - 6); }
    c.restore();
  }
  if (o) { for (let i = 0; i < 6; i++) { const p = (o.e * 0.07 + i / 6) % 1; c.globalAlpha = Math.sin(p * Math.PI); note(c, 22 + i * 54 + Math.sin(o.e * 0.5 + i) * 6, 100 - p * 84, 5, o.all ? '#d2452f' : '#2f5b4a'); } c.globalAlpha = 1; }
  const tp = Math.min(n, rows), fx = W / 2 - (cols - 1) / 2 * cw + sway(tp) + jx(tp - 1), fy = by - tp * RH * s - hop(0) + jy(tp - 1); line(c, fx, fy, fx, fy - 13, '#6b3416', 1.4); c.fillStyle = '#d2452f'; c.beginPath(); c.moveTo(fx, fy - 13); c.lineTo(fx + 11, fy - 9.5); c.lineTo(fx, fy - 6); c.fill();
}

/* ---------- 黒板のお知らせ ---------- */
function drawBanner(c) {
  const b = S.banner; if (!b) return;
  const k = b.t < 0.25 ? b.t / 0.25 : b.t > b.d - 0.25 ? Math.max(0, (b.d - b.t) / 0.25) : 1;
  const e = 1 - Math.pow(1 - k, 3), w = Math.min(330, L.vw - 40), h = b.e || b.pic ? 164 : b.c ? 138 : 104;
  if (b.y === undefined) b.y = clamp(topSpot().y - h - 34, 112, Math.max(112, L.H * 0.34)); // 屋根より 上に。どこに 積むかを 見ながら 読める
  const y = b.y;
  c.save(); c.translate(0, lerp(-160, y, e)); c.rotate(-0.012);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-w / 2 + 4, 8, w, h);
  box(c, -w / 2, 0, w, h, '#b98149'); box(c, -w / 2 + 7, 7, w - 14, h - 14, '#2f5b4a');
  c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.ellipse(-30, 50, 110, 22, -0.1, 0, TAU); c.fill();
  txt(c, b.a, 0, 40, Math.min(29, (w - 30) / b.a.length), '#fbfdf4');
  if (b.art && c.measureText(b.a).width / 2 + 26 <= w / 2 - 34) drawChalk(c, b.art, w / 2 - 34); // 題の 両わきに 空きが あるときだけ（放課後の 長い 授業名では 出さない）
  txt(c, b.b, 0, 75, Math.min(14, (w - 30) / b.b.length), b.c ? '#dbe8dd' : '#ffe48a');
  if (b.c) txt(c, b.c, 0, b.pic ? 102 : 106, /* 102：下の 線を 文字の 下線に 見せない */Math.min(20, (w - 30) / b.c.length), '#ffe48a');
  if (b.pic) { line(c, -w / 2 + 22, 119.5, w / 2 - 22, 119.5, 'rgba(255,255,255,.3)', 1.5); drawLegend(c, 136); } /* 線：上の 題と 下の 見本を 分ける */ else if (b.e) txt(c, b.e, 0, 134, Math.min(14, (w - 30) / b.e.length), '#ffc9bd');
  if (S.st === 'play' && (S.phase === 'build' || b.go) && b.t > 0.5) tapTip(c, 'タップで はじめる', h + 21, 14); // 21：黒板の 影（h + 8）と、34下の 屋根の あいだに おさまる
  box(c, w / 2 - 60, h - 6, 22, 4, '#fff'); box(c, w / 2 - 34, h - 6, 14, 4, '#ffb0a0'); // チョークは 木の わくの 上に おく（文字の 下線に 見えないように）
  c.restore();
}

/* ---------- 通知表のはんこ ---------- */
function drawStamp(cv, rank) {
  const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 72, 72); c.clearRect(-36, -36, 72, 72);
  c.rotate(-0.16); c.strokeStyle = '#d2452f'; c.lineCap = 'round'; c.lineJoin = 'round';
  if (rank >= 3) { // 花まる
    c.lineWidth = 2.6; c.beginPath();
    for (let a = 0; a < TAU * 2.6; a += 0.15) { const r = 3 + a * 1.15; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (a) c.lineTo(x, y); else c.moveTo(x, y); }
    c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.arc(Math.cos(a) * 25, Math.sin(a) * 25, 7.5, a - 1.7, a + 1.7); c.stroke(); }
  } else if (rank === 2) { c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 24, 0.3, TAU + 0.1); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.stroke(); }
  else if (rank === 1) { c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 23, 0.3, TAU + 0.1); c.stroke(); }
  else { c.lineWidth = 4; c.beginPath(); c.moveTo(0, -20); c.lineTo(22, 17); c.lineTo(-22, 17); c.closePath(); c.stroke(); }
}
