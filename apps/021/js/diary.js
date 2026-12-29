'use strict';
/* 学級日誌・教室のひとこと・新記録のお知らせ */

/* ---------- 学級日誌：その回に 起きたことを 通知表に のせる ---------- */
function diary(key, w, s) { // w：大事さ。同じ できごとは 1回だけ
  if (S.diary.some(q => q.k === key)) return;
  S.diary.push({ k: key, w: w, s: s, p: S.period, i: S.diary.length });
}
const BOSS_LOG = {
  alarm: '目覚まし時計に 布団を かけた。よく ねている。',
  sun: 'カーテンを しめて 日ざしに 勝った。まっくらで 字が 見えない。',
  jelly: 'となりの ゼリーが きた。あしたも くるらしい。'
};
function fillDiary(woke) {
  const box = $('rDiary'); box.textContent = ''; box.appendChild(el('b', '', '学級日誌'));
  const list = S.diary.slice().sort((a, b) => b.w - a.w || a.i - b.i).slice(0, 4).sort((a, b) => a.i - b.i);
  if (!list.length) list.push({ p: S.period, s: 'とくに なにも なかった。よい ことだ。' });
  list.push({ p: 0, s: woke ? 'プリンが 起きた。学校が なくなったので、休みに なった。' : 'みんな 帰った。プリンは まだ ねている。' });
  list.forEach(q => { const d = el('div', 'dl'); d.appendChild(el('i', '', q.p ? q.p + '時間目' : woke ? 'さいご' : '下校')); d.appendChild(el('span', '', q.s)); box.appendChild(d); });
}

/* ---------- 教室のひとこと：積んだ教室から 声が きこえる ---------- */
const CHAT = {
  class: ['黒板が ななめ', '席が すべる', 'いま 何階？', '床が あまい'], music: ['ラが でない', 'ピアノ すべった', 'いびきと 合奏'], gym: ['天井に ボール', 'とびばこ 逃げた', '床も はずむ'], science: ['それ のんだ？', 'けむりが ピンク', '成分は 卵'],
  library: ['いびき 禁止です', 'まくら 貸出中', '「起こさない本」'], nurse: ['満員です', 'プリンも 患者？', '熱は 冷蔵'], kitchen: ['きょうも プリン', '共食いでは？', 'カラメル 余った'], head: ['では さいごに', 'まだ 半分です', 'もうひとつだけ'],
  pool: ['なまぬるい', 'カラメル味だ', '波が 高い'], toilet: ['紙が ない', 'ノックして！', '3人 待ち'], radio: ['マイク 入ってた', 'いまの 消して', '小声で 放送中'], rabbit: ['（もぐもぐ）', '（ぴょん）', '（全員 出席）'],
  secret: ['……だれ？', '……いま 何年？', '……しめて'], club: ['なかまの 上だ', '寝顔 かわいい', 'ぷるぷる 練習中'], art: ['題名は「ゆれ」', '線が まがる', '黄色が たりない'], sewing: ['糸が プリン味', 'ボタン どこ？', '床と 縫った'],
  pc: ['まだ 3%', '4%に なった！', '3%に もどった'], staff: ['お茶 こぼれた', '採点が ずれた', 'もう 帰りたい'], roof: ['また 上が きた', 'もう 屋上じゃない', '空は どこ？'], stair: ['まだ 着かない', 'また 1階だ', '段が ふえた'],
  star: ['ひるで 見えない', '天井しか 見えない', '星だ！ …ほこり'], store: ['ボール ふえた', 'だれか いる', 'マット ふかふか']
};
const CHAT_SWAY = ['ゆれてます！', 'つくえが にげた', 'ゆか どっち？', 'うわばき 片方ない'];
function chatTick(dt) {
  if (S.chat) { S.chat.t -= dt; if (S.chat.t <= 0 || S.rooms.indexOf(S.chat.r) < 0) S.chat = null; }
  if (S.phase !== 'build' || S.banner || S.newbie || S.period < 2 || S.info || S.say || S.fever > 0 || S.talk > 0 || S.warnT > 0 || S.cut || S.pops.length || isLow()) return; // ほかに 読むものが あるときは だまる
  S.chatT -= dt; if (S.chatT > 0 || S.chat) return;
  // 落ちてくる部屋に かぶらないよう、上から3つめより 下の教室だけ
  const lo = firstAbove() + (hasGim('choir') || hasGim('run') ? 1 : 0), hi = S.rooms.length - 3; // 合唱の 生徒と 走る子が いる 授業では、いちばん下の 階から しゃべらせない（ふちの 生徒に ふきだしが かさなる）
  S.chatT = 6 + Math.random() * 4; if (hi < lo) return;
  const r = S.rooms[lo + Math.floor(Math.random() * (hi - lo + 1))], a = Math.abs(S.a) > 0.09 ? CHAT_SWAY : CHAT[r.type] || CHAT.class;
  S.chat = { r: r, s: a[(Math.random() * a.length) | 0], t: 2.3 }; tone(700 + Math.random() * 260, { to: 560, d: 0.07, v: 0.035, w: 'triangle' });
}
function drawChat(c) {
  const q = S.chat; if (!q || S.st !== 'play' || S.phase !== 'build' || S.crisis || S.dream || S.info || S.say || S.warnT > 0) return;
  const i = S.rooms.indexOf(q.r); if (i < 0) return;
  const p = roomPos(i), d = p.x > 0 ? -1 : 1; if (p.h < 4) return;
  c.font = '900 12px ' + FONT;
  const w = c.measureText(q.s).width + 16, lim = Math.max(0, L.safe / 2 - w / 2 - 5), ex = p.x + d * (q.r.w / 2 + 2), x = clamp(ex + d * (w / 2 + 8), -lim, lim), y = p.y - RH * 0.55;
  c.globalAlpha = clamp(Math.min(q.t, 2.3 - q.t) * 7, 0, 1);
  c.fillStyle = '#fffdf3'; c.strokeStyle = '#6b3416'; c.lineWidth = 1.6; rr(c, x - w / 2, y - 12, w, 24, 9); c.fill(); c.stroke();
  const bx = x - d * (w / 2 - 1); c.beginPath(); c.moveTo(bx, y - 5); c.lineTo(bx - d * 8, y + 1); c.lineTo(bx, y + 6); c.fill();
  c.beginPath(); c.moveTo(bx - d, y - 5); c.lineTo(bx - d * 8, y + 1); c.lineTo(bx - d, y + 6); c.stroke();
  txt(c, q.s, x, y + 1, 12, '#4a2a16'); c.globalAlpha = 1;
}

/* ---------- 最高点を こえた しゅんかん ---------- */
function recordTick() {
  if (S.beat || S.phase !== 'build' || S.banner || S.cut || (S.newbie && S.period < 3)) return; // はじめての登校の 2時間目までは 出さない（こえていれば 3時間目に 出る）
  const best = S.mode === 'daily' && SAVE.dKey !== todayKey() ? 0 : Number(SAVE[(BESTS[S.mode] || BESTS.story)[0]]) || 0;
  if (!best || S.score <= best) return;
  S.beat = 1; S.cut = { p: { n: '新記録', d: 'まえの 最高点を こえた！ ここから 先は 未知' }, t: 0, d: 1.9, isNew: false };
  SFX.pair(true); burst(0, L.spoon + 60, 18, ['#ffe48a', '#fff', '#ff9f8a'], 230, 'star'); diary('best', 5, '新記録が 出た。職員室が ざわついた。');
}
