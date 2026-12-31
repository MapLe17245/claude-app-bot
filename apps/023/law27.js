'use strict';
// ===== 自作の「第27条」：3つのリールで条文を作り、町に公布する =====
// 本文は混色のしくみを使う（a:なにをする b:どんなふうに）。ただし書きで、1種類の住人だけが例外になる

let myL = null; // いま公布中の自作条文 { a, b, t, x }
const myLaws = [], MY_MAX = 8; // これまでに公布したもの（新しい順）

// s:条文名に入る短い言葉 l:ただし書き d:かけあい[ほかの人, 例外の人] act:例外の人の動き all:ほかの全員への追加の動き
const EXC = [
  { s: '王さま', d: ['急に偉くなったね', '自分が一番おどろいてる'],l: '王さまとして歩くこと', w: ['くるしゅうない', '急に偉くなった'], act(p, dt) { go(p, .17, dt); T.leg = 1; T.crown = true; T.sc = 1.35; T.arm = 2.6 + Math.sin(clock * 6) * .3; T.face = 'happy'; } },
  { s: '巨大', d: ['日かげ、助かります', '動いたら、ごめん'],l: '巨大になること', w: ['足もと、注意', '屋根が低いな'], act(p, dt) { go(p, .1, dt); T.leg = .8; T.sc = 2.5; T.z = Math.abs(Math.sin(p.ph)) * 3; T.face = 'happy'; T.arm = .7; T.arm2 = -.7; T.k = 5; } },
  { s: '熟睡', d: ['道で寝てるよ？', '（合法です）'],l: '寝ていてよい', w: ['すぴー', 'あと5分…'], act(p, dt) {
    T.rot = -1.5; T.z = -2; T.face = 'sleep'; T.arm = .3; T.arm2 = -.3; T.sy = 1 + Math.sin(clock * 1.8) * .06; T.k = 7;
    if (Math.random() < dt * .8) { const s = scr(p); puff('txt', s.x, s.y - 26 * L.s, { txt: 'Z', s: rnd(12, 21), vx: 9, vy: -22, life: 1.8, col: '#cfd6ff' }); } } },
  { s: '鬼ごっこ', d: ['なぜ逃げるの！', '追うからです！'],l: '全員に追われること', w: ['なんで！？', '来ないで！', '聞いてない！'],
    act(p, dt) { go(p, .52, dt); T.leg = 1.6; T.arm = 2.8 + Math.sin(clock * 20) * .3; T.arm2 = -T.arm; T.rot = .2; T.face = 'wow'; T.k = 18; },
    all(p, dt, i) {
      const q = P.find(o => o.type === myL.t); if (!q) return;
      const a = i * 2.4; if (Math.hypot(q.x - p.x, q.y - p.y) > .3) moveTo(p, q.x + Math.cos(a) * .2, clamp(q.y + Math.sin(a) * .2, -.98, 1), .46, dt);
      p.dir = q.x > p.x ? 1 : -1; T.arm = 1.6; T.arm2 = 1.3;
    } },
  { s: '逆さま', d: ['そっちは、どう？', '空に落ちそう'],l: '逆さまで過ごすこと', w: ['町が逆だ', '頭に血が…'], act(p, dt) { go(p, .12, dt); T.rot = 3.05; T.z = 3 + Math.abs(Math.sin(clock * 5)) * 7; T.leg = 1; p.ph += dt * 6; T.arm = 2.4; T.arm2 = -2.4; T.face = 'wow'; } },
  { s: '浮遊', d: ['降りられるの？', '法律が変われば'],l: '空にいること', w: ['降ろして', '雲、やわらかい'], act(p, dt) { go(p, .1, dt); T.z = 96 / STAGES[stage].grav + Math.sin(clock * 1.5 + p.seed * 9) * 9; T.rot = Math.sin(clock + p.seed * 9) * .35; T.arm = 2.1; T.arm2 = -2.1; T.leg = .5; T.face = 'happy'; T.k = 3; } },
  { s: '交通整理', d: ['信号と、どっちに従うの', '両方です'],l: 'まんなかで交通整理をすること', w: ['はい、進んで！', 'そこ、止まって！'], act(p, dt, i) {
    const d = moveTo(p, (i % 3 - 1) * .16, .04, .8, dt); if (d > .05) return;
    const b = beat / 2 | 0; p.dir = b % 4 < 2 ? 1 : -1; T.leg = 0; T.sc = 1.2; T.arm = b % 2 ? 1.57 : 2.95; T.arm2 = b % 2 ? -2.95 : -1.57; T.face = 'n'; T.k = 24; } },
  { s: '豆つぶ', d: ['あれ、どこにいるの', 'くつの横です'],l: '豆つぶになること', w: ['ふまないで', 'みんな大きい'], act(p, dt) { go(p, .16, dt); p.ph += dt * 14; T.sc = .3; T.leg = 1.3; T.arm = 2.7; T.arm2 = -2.7; T.face = 'happy'; T.k = 7; } },
  { s: '免除', d: ['ひとりだけ、ずるくない？', 'ふつうも、つらいよ'],l: '免除とし、ふつうに歩くこと', w: ['みんな、どうしたの', '私はふつうです'], act(p, dt) { go(p, .24, dt); T.leg = 1; p.look = Math.sin(clock * 2 + p.seed * 5) * 1.6; } }
];
const EXC_SAY = ['なぜ、私だけ', '名ざしだった', '例外、はじめてです'], ENVY = ['ただし書き、読んだ？', '例外、いいなあ', 'この条文、手づくり？'];
const N_MINE = (N_MIX - SPECIAL.length * 2) * TYPE_NAMES.length * EXC.length;

const myName = m => TYPE_NAMES[m.t] + 'だけ' + EXC[m.x].s + '法';
const myText = m => HOW[m.b] + DO[m.a] + 'こと。ただし、' + TYPE_NAMES[m.t] + 'は' + EXC[m.x].l + '。';
const okPair = (a, b) => a !== b && !findSp(a, b); // 特別な混色条例は、自分で見つけてもらう
const okLaw = m => !!m && [[m.a, 24], [m.b, 24], [m.t, TYPE_NAMES.length], [m.x, EXC.length]].every(q => Number.isInteger(q[0]) && q[0] >= 0 && q[0] < q[1]) && okPair(m.a, m.b);

function myAct(p, dt, i) {
  if (p.type === myL.t) { EXC[myL.x].act(p, dt, i); return; }
  mixAct(p, dt, i);
  if (EXC[myL.x].all) EXC[myL.x].all(p, dt, i);
}
function excWords(p) { return !myL ? null : p.type === myL.t ? EXC[myL.x].w.concat(EXC_SAY) : Math.random() < .3 ? ENVY : null; }
// 例外の人の頭の上に「例外」の札を出す
function drawExc(c, overHead) {
  for (const p of P) if (p.type === myL.t && p.bug <= 0 && !(p.sayT > 0) && !(req && req.p === p) && !(guide && guide.p === p)) {
    const x = clamp(scr(p).x, 22, W - 22), y = Math.max(bTop + 12, overHead(p) - 10 + Math.sin(clock * 4) * 1.5);
    box(c, '#fffdf5', x - 18, y - 9, 36, 18, 5); box(c, '#d3202f', x - 16, y - 7, 32, 14, 3.5);
    c.fillStyle = '#fff'; c.font = '900 11px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('例外', x, y + .5);
  }
}

// 公布のとき、全員で採決する（結果がどうでも、かならず可決される）
const VT = { t: 0, self: true };
function holdVote() {
  VT.self = [0, 2, 8].includes(myL.x); VT.t = 2.8; // 得をする例外（王さま・熟睡・免除）は、本人だけが賛成
  const own = P.filter(p => p.type === myL.t).length, rest = P.length - own, yes = VT.self ? own : rest, no = P.length - yes;
  toast('採決：賛成' + yes + '、反対' + no + '。' + (no > yes ? '反対多数で、可決' : '賛成多数で、可決'));
}
function drawVote(c, overHead) {
  const k = Math.min(1, (2.8 - VT.t) * 5) * Math.min(1, VT.t * 5);
  for (const p of P) if (!p.held && p.bug <= 0) {
    const yes = (p.type === myL.t) === VT.self, x = clamp(scr(p).x + 9, 14, W - 14), y = Math.max(bTop + 14, overHead(p) - 13 + Math.sin(clock * 9 + p.seed * 9) * 1.5);
    c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = '#26233a'; c.fillRect(-1.5, 8, 3, 13); box(c, '#26233a', -12, -12, 24, 24, 6); box(c, '#fffdf5', -10, -10, 20, 20, 4.5);
    c.lineWidth = 3.4; c.lineCap = 'round'; if (yes) { c.strokeStyle = '#d3202f'; c.beginPath(); c.arc(0, 0, 5.6, 0, TAU); c.stroke(); } else { c.strokeStyle = '#2b5fd0'; seg(c, -4.6, -4.6, 4.6, 4.6); seg(c, 4.6, -4.6, -4.6, 4.6); }
    c.restore();
  }
}
// 本日の法律：日付から決まるので、同じ日ならだれが開いても同じ条文になる
function dailyLaw() {
  const d = new Date(), r = rng(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()); let a, b, n = 0; for (let i = 0; i < 5; i++) r();
  do { a = r() * 24 | 0; b = r() * 24 | 0; } while (!okPair(a, b) && ++n < 99);
  return { a, b, t: r() * 5 | 0, x: r() * EXC.length | 0 }; // はじめから町にいる5種類の中から選ぶ
}

// 公布する
function enact(m) {
  if (!okLaw(m)) return;
  $('maker').hidden = true; $('book').hidden = true;
  if (auto) setAuto(false);
  mixOn = false; $('hint').classList.remove('on'); // 「混ぜる」にはしない。色の輪をなぞれば、ふつうの信号にもどる
  setRule(m.a, 'book', true); setMix(m.b, 'book');
  myL = { a: m.a, b: m.b, t: m.t, x: m.x };
  mixR.name = myName(m); mixR.law = myText(m);
  const key = m.a * 24 + m.b; if (!mixes.has(key)) { mixes.add(key); LOG.mix++; }
  LOG.mine++; LOG.mineN = mixR.name; LOG.mineT = TYPE_NAMES[m.t];
  const at = myLaws.findIndex(q => q.a === m.a && q.b === m.b && q.t === m.t && q.x === m.x);
  if (at >= 0) myLaws.splice(at, 1);
  myLaws.unshift(myL); if (myLaws.length > MY_MAX) myLaws.length = MY_MAX;
  plate(true); lampUI(); sfx('join'); seal = { t: 0, txt: '公布' }; conv = null; talkT = 2.4;
  burst('conf', W / 2, L.hz + 20, 34, [mixR.c1, mixR.c2, '#fff', '#ffd21a']);
  const who = P.find(p => p.type === m.t); if (who && !who.held) say(who, pick(['え、私だけ？', '名ざし！？', '（自分の名前があった）']), 2.4);
  holdVote();
  if (LOG.mine === 1) toast('色の輪をなぞると、ふつうの信号にもどる');
  lawUI(); wishDo('mine'); save();
}
// 公布が終わったとき（ほかの色にしたとき）、例外だった人がひとこと
let toldBack = false;
function lawEnd(m) {
  const who = P.find(p => p.type === m.t && p.bug <= 0 && !p.held && !(req && req.p === p));
  if (who) say(who, pick(['例外、終わりですか', 'みんなと同じに、もどった', '短い法律だった', 'もう少し、特別でいたかった']), 2.2);
  dropLike(/^(採決：|色の輪をなぞると、ふつう)/); // もう終わった法律のお知らせは、引っこめる
  if (!toldBack) { toldBack = true; toast('第27条は、「法律を作る」から何度でも公布できる'); }
}
// 町の画面の「法律を作る」ボタン。3条施行するか、一度でも公布すると出る（はじめて出す時機は guide.js が決める）
function lawUI(tell) {
  const b = $('bmake'); if (!b.hidden || (found.size < 3 && !myLaws.length)) return;
  b.hidden = false;
  if (tell) { b.classList.add('new'); setTimeout(() => b.classList.remove('new'), 8000); toast('「法律を作る」ボタンが出た'); }
}

// ---------- リールの画面 ----------
const RL = { m: { a: 10, b: 8, t: 0, x: 1 }, show: null, lock: [false, false, false], run: 0 };
function roll() { // 固定していない所だけ、引きなおす
  const o = Object.assign({}, RL.m), here = TYPE_NAMES.map((_, i) => i).filter(i => P.some(p => p.type === i));
  let n = 0;
  do {
    if (!RL.lock[0]) o.b = Math.random() * 24 | 0;
    if (!RL.lock[1]) o.a = Math.random() * 24 | 0;
  } while (!okPair(o.a, o.b) && ++n < 200);
  if (!okPair(o.a, o.b)) { o.a = RL.m.a; o.b = RL.m.b; }
  if (!RL.lock[2]) { o.t = pick(here); o.x = Math.random() * EXC.length | 0; }
  return o;
}
function reelUI(m, spin) {
  const rows = document.querySelectorAll('.reel'), txt = [HOW[m.b], DO[m.a] + 'こと。', 'ただし、' + TYPE_NAMES[m.t] + 'は' + EXC[m.x].l + '。'];
  rows.forEach((r, i) => {
    r.querySelector('b').textContent = txt[i]; r.classList.toggle('lock', RL.lock[i]); r.classList.toggle('spin', !!spin && spin(i));
    r.querySelector('em').textContent = RL.lock[i] ? '固定中' : '固定';
  });
  rows[0].querySelector('i').style.background = RULES[m.b].col; rows[1].querySelector('i').style.background = RULES[m.a].col;
  const q = Object.assign({}, T0, { type: m.t, skin: m.t % 4, tint: m.t % 6, seed: .3, ph: 0, blink: 1, look: 0, face: 'happy', arm: 2.4, crown: m.x === 0, rot: m.x === 4 ? 3.1 : 0 });
  figIcon(rows[2].querySelector('canvas'), c => drawFigure(c, q), 40, -FIG[m.t].hd + (m.x === 0 ? 20 : 8));
  const all = RL.lock.every(Boolean), busy = RL.run > 0;
  $('mspin').disabled = busy; $('mspin').textContent = all ? '固定をはずす' : 'まわす';
  $('mgo').disabled = busy; $('mname').textContent = busy ? '審議中…' : '「' + myName(m) + '」';
}
function spinReels() {
  if (RL.run || RL.lock.every(Boolean)) return;
  const id = RL.run = Date.now(), end = roll(), free = [0, 1, 2].filter(i => !RL.lock[i]), stop = [0, 0, 0]; let n = 0;
  free.forEach((i, k) => { stop[i] = 9 + k * 7; });
  const last = Math.max(...stop);
  const step = () => {
    if (RL.run !== id) return;
    n++;
    if (n >= last || $('maker').hidden) { RL.run = 0; RL.m = end; reelUI(end); if (!$('maker').hidden) sfx('thanks'); return; }
    const r = { a: Math.random() * 24 | 0, b: Math.random() * 24 | 0, t: Math.random() * TYPE_NAMES.length | 0, x: Math.random() * EXC.length | 0 };
    if (n >= stop[0]) r.b = end.b; if (n >= stop[1]) r.a = end.a; if (n >= stop[2]) { r.t = end.t; r.x = end.x; }
    reelUI(r, i => n < stop[i]); const k = free.findIndex(i => stop[i] === n); if (k >= 0) sfx('stack', k + 2); else if (n % 2) sfx('ui');
    setTimeout(step, 60);
  };
  step();
}
function openMaker() {
  $('maker').hidden = false; $('book').hidden = true; RL.run = 0;
  if (!P.some(p => p.type === RL.m.t)) RL.m.t = P[0].type;
  $('mnum').textContent = '組みあわせは' + N_MINE.toLocaleString('ja-JP') + '通り。気に入った行は、タップで固定できる。';
  const l = $('mlist'), now = new Date(); l.textContent = '';
  const head = (t, s) => { const h = document.createElement('div'), b = document.createElement('b'), p = document.createElement('p'); h.className = 'bsec'; b.textContent = t; p.textContent = s; h.append(b, p); l.append(h); };
  const day = dailyLaw();
  [day].concat(myLaws).forEach((m, no) => {
    if (no === 0) head('本日の法律（' + (now.getMonth() + 1) + '月' + now.getDate() + '日）', 'きょうは、だれの町でも同じ条文。タップで公布。');
    if (no === 1) head('これまでに公布した条文', 'タップで、もう一度公布。');
    const b = document.createElement('button'), i = document.createElement('i'), d = document.createElement('div'), t = document.createElement('b'), p = document.createElement('p');
    b.className = 'ent'; i.style.background = 'linear-gradient(90deg,' + RULES[m.a].col + ' 50%,' + RULES[m.b].col + ' 50%)'; t.textContent = myName(m) + (m === myL ? '（公布中）' : ''); p.textContent = myText(m);
    d.append(t, p); b.append(i, d); b.addEventListener('click', () => { sndInit(); enact(m); }); l.append(b);
  });
  reelUI(RL.m); if (!myLaws.length || !RL.lock.some(Boolean)) spinReels();
}
document.querySelectorAll('.reel').forEach((r, i) => r.addEventListener('click', () => { if (RL.run) return; RL.lock[i] = !RL.lock[i]; sfx(RL.lock[i] ? 'set' : 'ui'); reelUI(RL.m); }));
document.getElementById('mspin').addEventListener('click', () => {
  sndInit();
  if (!RL.run && RL.lock.every(Boolean)) { RL.lock.fill(false); sfx('ui'); reelUI(RL.m); return; }
  spinReels();
});
document.getElementById('mgo').addEventListener('click', () => { sndInit(); if (!RL.run) enact(RL.m); });
document.getElementById('mclose').addEventListener('click', () => { $('maker').hidden = true; sfx('ui'); });
document.getElementById('maker').addEventListener('click', e => { if (e.target === $('maker')) $('maker').hidden = true; });

// 投書と通知表にも、自作の条文を足す
WISH.push({ t: '新しい法律を、作ってほしい', k: 'mine', need: 5 });
FINGER.push(['ひとり国会', '思いつきを、その場で法律にするタイプ。審議の時間は、平均2秒です。']);
