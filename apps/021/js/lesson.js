'use strict';
/* 寝がえり（1時間目に1回だけの なでる練習）と、はじめて見る遊びの 説明の黒板 */

/* ---------- 寝がえり：さいごの 1部屋（4部屋目）の 前に、プリンが 大きく 寝がえりを うって 起きかける。なでると おさまる。
   「起こしたら 廃校」の こわさと、なでる操作を いっしょに おぼえてもらう。練習なので、ほんとうには 起きない ---------- */
const LES_T = 9; // さわらなくても 9秒で 授業に もどる
const LES_IN = 0.7; // 「ん… んん……？」と 寝がえりを うつ ところ。このあとに「なでて」を 出す
const STIR_CUT = 0.5; // まえぶれの あいだに、ねむりの ゲージが へって 見える 割合
const lessonOn = () =>!!(S.les && S.les.on);
const lessonWant = () => !S.les && !SAVE.les && teach() && S.phase === 'build' && S.rooms.length > 1 && S.placed < S.goal; // まだ 寝がえりを 見ていない（もう 自分で なでた人にも 1回は 見せる）
const lessonDue = () => lessonWant() && S.placed === S.goal - 1; // さいごの 1部屋の 前。ここで スプーンを 待たせて、いそいで 落とす人にも かならず 練習を 見せる（main.js の play）
// 着地の すぐあと（組み合わせの 帯が 空に 出ている あいだ）に まえぶれが はじまり、1.1秒ほどで 寝がえりを うつ。帯は 空、まえぶれは 顔なので かさならない。「なでて」が 出るまで あわせて 1.8秒。待ちきれずに なでたら、すぐ 寝がえりに すすむ（lessonRub）
// まえぶれ：プリンの 寝顔が くもり、体が 小きざみに ふるえ、ねむりの ゲージも 半分まで へっていく（S.stir：0〜1。1に なったら 寝がえり。ゲージは draw.js の drawHud で 見た目だけ）
// S.gloom：寝顔の くもり。このあいだは 生徒も あわてる
// S.rest：スプーンが 上へ ひっこんで 消える 度合い（0〜1）。空の スプーンを のこすと「なぜ 落とせないのか」と 思わせるので、いまは プリンの 番だと 絵で 分かるように する
function stirTick(dt) {
  const on = lessonDue() && !S.banner && !S.fall;
  S.gloom = on ? Math.min(1, S.gloom + dt * 2.2) : Math.max(0, S.gloom - dt * 5);
  S.rest = on || lessonOn() ? Math.min(1, S.rest + dt * 4) : Math.max(0, S.rest - dt * 5);
  const b4 = S.stir;
  S.stir = on ? Math.min(1, S.stir + dt * 0.9) : Math.max(0, S.stir - dt * 4);
  if (on) S.sayT = Math.max(S.sayT, 2); // ふつうの 寝言を かさねない
  if (b4 < 0.1 && S.stir >= 0.1) S.parts.forEach(p => { if (p.k === 'z') p.l = Math.min(p.l, 0.2); }); // 寝息の「Z」を「あれ…？」の 文字に かさねない
  if (b4 < 0.3 && S.stir >= 0.3) SFX.creak();
  if (!CALM && S.stir > 0) S.sqv += Math.sin(S.t * 26) * 800 * S.stir * dt; // 見た目だけ。ねむりは へらない
}
function lessonCheck() {
  if (!lessonDue() || S.banner || S.fall) return;
  if (S.stir < 1) return; // まえぶれを 見せてから
  const d = S.a < 0 ? -1 : 1; // かたむいている 側へ 寝がえる
  if (S.cut) { S.cut.next = null; S.cut.d = Math.min(S.cut.d, S.cut.t + LES_IN - 0.05); } // 帯は「寝がえり！？」の あいだまで 読める。「起こしたら 廃校！」が 出る 前に しまう
  if (S.info && S.info.nw && S.info.k && S.info.t < 1.5) S.unread[S.info.k] = 1; // 読めなかった 部屋の 説明は、その部屋を また 積んだときに 出す
  S.les = { on: true, t: 0, g: 0, d: d, s0: S.sleep, b: LES_IN }; S.info = null; S.chat = null;
  S.sleep *= 1 - STIR_CUT; S.stir = 0; // まえぶれで へって 見えていた ゲージの つづきから。s0 まで あとで もどす
  S.av += d * 0.14; S.sqv -= 160; S.shake = CALM ? 0 : 7; SFX.creak(); tone(150, { to: 420, d: 0.7, v: 0.2, w: 'triangle' }); buzz([30, 40, 60]);
  say('ん… んん……？', LES_IN);
}
function lessonRub(n) {
  if (lessonOn()) S.les.g = Math.min(1, S.les.g + n);
  else if (S.stir > 0.3 && lessonDue()) S.stir = 1; // まえぶれの あいだに もう なでた 人は、待たせない（つぎの こまで 寝がえりが はじまる）
}
function lessonTick(dt) {
  const q = S.les; q.t += dt; S.sayT = Math.max(S.sayT, 4);
  q.b -= dt; if (q.b <= 0 && q.g < 1) { q.b = 0.45 + q.g * 0.4; tone(66, { to: 44, d: 0.18, v: 0.34 }); tone(60, { to: 40, d: 0.16, v: 0.24, dl: 0.14 }); } // どきどき。「起きかけ！」と 同じ 音で、なでて おちつくほど ゆっくりに なる
  S.av += Math.cos(S.t * 3.3) * 0.3 * (1 - q.g) * dt; // なでるまで ゆれつづける（1時間目なので くずれない）
  // 体ごと 横へ かたむき、ねむりの ゲージも 起きる すんぜんまで へる。なでた ぶんだけ もどる
  S.s = lerp(S.s, q.d * ((CALM ? 12 : 24) + Math.sin(q.t * 3.2) * (CALM ? 0 : 7)) * (1 - q.g), 1 - Math.exp(-7 * dt)); S.sv *= 0.5;
  S.sleep = lerp(S.sleep, lerp(S.maxSleep * 0.14, q.s0, q.g), 1 - Math.exp(-5 * dt));
  const ok = q.g >= 1 && q.t > LES_IN + 0.3; if (!ok && q.t <= LES_T) return; // 連打していた人にも、何が 起きたのかは 見せる
  q.on = false; S.sleep = Math.min(S.maxSleep, Math.max(q.s0 + (ok ? 12 : 0), S.maxSleep * 0.5)); S.say = null; S.sv = -q.d * 130; S.av *= 0.2; S.lock = 0.5; // 練習なので、へった ねむりは ぜんぶ もどす
  if (ok) {
    S.stroked = true; S.petT = 1; SAVE.les = 1; save(); S.sew = 0.8; SFX.heal(); SFX.perfect(3); buzz(20); S.punch = 1.2; hopAll(8); // 寝かしなおせた 手ごたえ：画面が すこし 寄って、校舎の 中みも はねる
    burst(0, L.top + 40, 14, ['#ffe48a', '#fff', '#ffb0a0'], 170, 'star'); S.rooms.forEach(r => { r.joy = 1.4; });
  }
  pop(ok ? 'ふう… また ねむった' : '…じぶんで 寝なおした', 0, roofY(), '#2f5b4a', 21);
  S.info = { n: 'ゆれたら なでる', e: '起こしたら 廃校', nw: false, t: 0, d: 2.6 }; // いちばん下の 1行で ふりかえる
}
function drawLesson(c) {
  if (S.st === 'play' && S.stir > 0.25 && !lessonOn()) { // まえぶれの 文字は 顔の すぐ上に。下に「なでる じゅんび！」を そえて、固まったのでは なく、つぎに なでるのだと 伝える
    const dy = clamp(lerp(L.top, L.plate, 0.62) - 116 - L.top, 0, 18); // 顔の 上に 空きが ある 画面では、カラメルの たれ（L.top + 40 まで）に かさならない 所まで 下げる
    c.globalAlpha = clamp((S.stir - 0.25) * 6, 0, 1); txt(c, 'あれ…？ プリンが…', 0, L.top + 33 + dy, 21, '#d2452f', 'center', '#fff8e6', 6);
    txt(c, 'なでる じゅんび！', 0, L.top + 56 + dy, 16, '#4a2a16', 'center', '#fff8e6', 5); c.globalAlpha = 1; // 56：下の たての 線（draw.js の drawFace。L.top + 66 から）に かからない 高さ
  }
  if (!lessonOn() || S.st !== 'play') return;
  const q = S.les, W = L.vw, y = L.top + 52, k = Math.min(1, q.t * 5), rub = !!(ptr && ptr.st);
  const gr = c.createRadialGradient(0, L.top + 90, 150, 0, L.top + 90, L.H * 0.75); gr.addColorStop(0, 'rgba(62,26,104,0)'); gr.addColorStop(1, 'rgba(62,26,104,' + (0.58 * (1 - 0.8 * q.g)).toFixed(3) + ')'); // あやしい むらさき（茶色は 水色の 空と まざって 灰色に にごった）。なでた ぶんだけ 空が 明るく もどる
  c.globalAlpha = k; c.fillStyle = gr; c.fillRect(-W / 2 - 10, 0, W + 20, L.H);
  if (q.t < LES_IN) { txt(c, '寝がえり！？', 0, y, 26, '#d2452f', 'center', '#fff8e6', 7); c.globalAlpha = 1; return; } // はじめは びっくりだけ。口もとには 寝言が 出ている
  c.globalAlpha = Math.min(1, (q.t - LES_IN) * 5);
  if (q.g < 0.6) txt(c, '起こしたら 廃校！', 0, Math.max(L.spoon + 60, topSpot().y - 42), 22 + Math.sin(S.t * 14), '#ffe48a', 'center', '#a5321f', 7); // 屋根の 上に
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const d of [-1, 1]) for (const p of [[11, '#6b3416'], [6, '#ffe48a']]) {
    const x = d * (118 + Math.sin(S.t * 8) * 6), y2 = y + 44; c.strokeStyle = p[1]; c.lineWidth = p[0]; c.beginPath(); c.moveTo(x - d * 9, y2 - 12); c.lineTo(x, y2); c.lineTo(x - d * 9, y2 + 12); c.stroke();
  }
  c.lineCap = 'butt';
  txt(c, rub ? 'その ちょうし！' : q.g >= 0.6 ? 'もう ひといき！ なでて！' : '起きちゃう！ ここを なでて！', 0, y, // 0.6：ここまで なでると 寝顔も ゲージも ほぼ もどっているので、「起きちゃう」とは 言わない
 21, rub ? '#2f5b4a' : '#d2452f', 'center', '#fff8e6', 7);
  if (!rub) drawHand(c, Math.sin(S.t * 5) * 78, y + 48);
  rubGauge(c, L.plate - 36, 18, q.g); // extra.js
  c.globalAlpha = 1;
}

/* ---------- 説明の黒板：はじめて見る遊びだけ 長く出して、コツも書く。タップで はじまる ---------- */
// ボスは、1回 寝かせるまで「はじめて」と 同じ 手かげんと コツを のこす。負けて 再挑戦した ときに、かえって むずかしく ならないように（記録は main.js の bossDown）
const bossWon = k => !!SAVE.mini['won_' + k] || (k === 'alarm' && SAVE.clears > 0); // 完走した 人は、かならず 時計を 寝かせている
function board(key, b, tip) {
  const first = !SAVE.mini[key], again = !!S.boss && !bossWon(key); // again：まだ 勝っていない ボス
  if (first) { SAVE.mini[key] = 1; save(); }
  if (first || again) { b.e = tip; b.d = first ? 6 : 3.5; b.go = 1; } // 2回目からの コツは 短めに
  if (again) S.boss.first = 1; // ねむりの へりを 4割 へらす（main.js の hurt）
  S.banner = b;
}
function closeBoard() { // 黒板が 出ているあいだの タップは、黒板を とじるだけ
  const b = S.banner; if (!b) return false;
  if (b.t > 0.3) b.t = Math.max(b.t, b.d - 0.25);
  return true;
}
