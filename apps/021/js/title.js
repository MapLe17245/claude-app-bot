'use strict';
/* タイトル：プリンの頭に 学校が 建っていく（なにを する ゲームか、絵だけで 分かるように） */

const TITLE_ROOMS = ['class', 'pool', 'library', 'head', 'rabbit', 'gym', 'kitchen', 'music', 'roof', 'nurse', 'art', 'club'];

// ボタンの下に あいている 高さから、見せる 階数を きめる（せまい画面では 出さない）
function titleUp() {
  let b = 0;
  $('title').querySelectorAll('.btn,.best').forEach(q => { const r = q.getBoundingClientRect(); if (r.height > 0) b = Math.max(b, r.bottom); });
  const gap = L.top - b / L.sc; return b > 0 && gap >= RH + 4 ? clamp(Math.floor((gap - 20) / RH), 1, 3) : 0;
}
// 校舎を 何階まで プリンの上に 出すか
const maxUp = () => S.st === 'title' ? (S.demo ? S.demo.up : 3) : L.max;

// まえに 建てた 学校が あれば、その 部屋を 同じ 順番で 積む（じぶんの 学校が タイトルに のる）。まだなら 見本の 並び
function titleType() {
  const D = S.demo; if (!D.list) { const a = SAVE.album[0], l = a ? a.l.filter(k => Object.prototype.hasOwnProperty.call(ROOMS, k)) : []; D.list = l.length > 2 ? l : TITLE_ROOMS; }
  return D.list[D.n++ % D.list.length];
}
function titleDrop(tap) {
  const D = S.demo; if (!D || S.fall || D.wk !== null) return;
  D.up = titleUp(); D.t = S.rooms.length + 1 < D.up ? 0.4 : (D.hit < 1 ? 2.4 : 3.2) + Math.random() * 1.4; if (!D.up) return; // 飛んでいった あとは、もとの 高さまで すぐ 建てなおす
  const k = titleType(), q = topSpot();
  S.fall = { type: k, w: ROOMS[k].w, v: newV(), x: q.x + (Math.random() - 0.5) * 30, y: q.y - 240, vy: 90, rot: 0 }; // ボタンの うしろから 落ちてくる
  D.snd = tap; if (tap) SFX.drop();
}
// 教室が のった 音で、プリンが 片目を うすく あける。生徒は かたまる。少しして また ねむる（「起こすな」が 絵だけで 分かるように）
const PEEK = 1.8, PEEK_SAY = ['ん…？', '……だれか いる？', 'いま… おとが した…？'];
function peekStart() {
  S.peekT = PEEK + 0.3; const s = PEEK_SAY[S.demo.pk++ % PEEK_SAY.length];
  after(0.55, () => { if (S.st === 'title' && !S.say) say(s, PEEK - 0.5); });
}
// 2つめに のった ときは、ほんとうに 起きて、校舎が ぜんぶ 飛んでいく。「起こしたら 廃校」が、遊ぶ前に 絵だけで 分かるように。
// S.demo.wk：目が さめてからの 秒数（マイナスは 片目を あけている あいだ。null は ねている）。目と 腕は 起床の 場面と 同じ 絵（S.wakeT で うごく）。音は、タップで 落とした ときだけ
const TW_END = 2.9;
const titleAwake = () => S.st === 'title' && !!S.demo && S.demo.wk > 0;
function titleWake() { S.demo.wk = -1.1; S.peekT = PEEK + 0.3; }
function titleBlast(k) { // 上の 階から 1つずつ。タイトルの ボタンの 下の せまい 空でも 見えるよう、ゆっくり 飛びたつ（fa：上へ むかう 強さ）
  if (!titleAwake() || !S.rooms.length) return;
  const p = roomPos(S.rooms.length - 1), r = S.rooms.pop();
  S.debris.push({ type: r.type, w: r.w, v: r.v, x: p.x, y: p.y, vx: (Math.random() - 0.5) * 70, vy: -50, rot: p.rot, vr: (Math.random() - 0.5) * 0.8, fly: true, fa: 620 });
  if (S.demo.snd) tone(degHz(k * 2, 261.63), { to: degHz(k * 2 + 7, 261.63), d: 0.34, v: 0.07, w: 'triangle' });
}
function titleWakeTick(dt) {
  const D = S.demo, b4 = D.wk; D.wk += dt; const at = t => b4 < t && D.wk >= t;
  S.wakeT = Math.max(0, D.wk); if (D.wk > 0) S.peekT = 0.05; // peekT：寝息と「Z」を 止めておく
  if (at(0)) { S.say = null; S.sqv -= 120; }
  if (at(WAKE_AT)) {
    S.sqv = -620; S.sv = 170; S.shake = 6; pop('起きちゃった！', 0, L.top - 46, '#d2452f', 30); burst(0, L.top - 6, 18, ['#ffdc78', '#8f4a1f', '#fff'], 260);
    S.rooms.forEach((r, i) => after(i * 0.11, () => titleBlast(i)));
  }
  if (D.wk < TW_END) return;
  D.wk = null; S.wakeT = 0; S.rooms = []; S.sink = 0; S.sqv += 130; D.t = 1.5;
  after(0.3, () => { if (S.st === 'title' && !S.say) say('…なんだ… ゆめか…', 1.8); });
}
function titleTick(dt) {
  if (S.st !== 'title' || !$('title').classList.contains('on')) return;
  S.peekT = Math.max(0, S.peekT - dt); S.peek = S.peekT < PEEK ? clamp(Math.min(PEEK - S.peekT, S.peekT) * 5, 0, 1) : 0;
  if (!S.demo) { // 開いた ときから 学校が のっている
    S.demo = { up: 0, n: 0, t: 1.8, snd: false, hit: 0, pk: 0, wk: null }; S.demo.up = titleUp(); S.itemT = 1;
    for (let i = 0; i < S.demo.up; i++) { const k = titleType(); S.rooms.push({ type: k, w: ROOMS[k].w, v: newV(), x: [-5, 6, -2][i], sq: 0 }); }
  }
  const D = S.demo, f = S.fall; S.itemT += dt;
  if (D.wk !== null) { titleWakeTick(dt); return; }
  if (!f) { D.t -= dt; if (D.t <= 0) titleDrop(false); return; }
  f.vy += 1500 * dt; f.y += f.vy * dt;
  const q = topSpot(); if (f.y < q.y) return;
  const dx = f.x - q.x, base = q.n ? S.rooms[q.n - 1].x : 0;
  S.fall = null; S.itemT = 0.2;
  S.rooms.push({ type: f.type, w: f.w, v: f.v, x: clamp(base + dx, -20, 20), sq: 1 });
  S.av += dx / 46 * 0.2; S.sqv += 95; poke(f.x, 130); burst(f.x, q.y, 5, ['#e8d3a4', '#fff8e6'], 80);
  hopAll(6); if (D.snd) SFX.land(0); 
  if (S.rooms.length >= D.up) { const h = D.hit++ % 4; if (h === 1 && !CALM) { titleWake(); return; } if (h % 2 === 0 && S.peekT <= 0) peekStart(); } // 1つめは 片目、2つめは 起きて 飛んでいく、3つめは 片目、4つめは なにも おきない。建てなおしている あいだは 数えない
  if (S.rooms.length > D.up + 5) { S.rooms.shift(); S.sink = Math.max(0, S.sink - RH); } // 底まで 沈んだ部屋から かたづける
}
