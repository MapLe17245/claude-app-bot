'use strict';
// ===== 混色（2色を混ぜる）・混色条例・点滅のただし書き・店の人 =====
// 土台の色（cur）が「なにをするか」、混ぜた色（mixB）が「どんなふうに」を決める。24×23＝552通り
let mixOn = false, mixB = -1, mixR = null, mixSp = null;
const mixes = new Set(), spf = new Set();
const N_MIX = 24 * 23;

const SHORT = ['赤', 'みかん', '黄', 'カエル', '青', '王さま', 'プール', '本物の青', '真夜中', 'ぶどう', 'ディスコ', 'べに',
  'もも', 'パン', 'バナナ', 'わかば', 'ミント', 'ソーダ', 'そら', 'なみだ', 'ふじ', 'おばけ', 'さくら', 'ふせん'];
const DO = ['その場から動かない', '転がって渡る', 'となりの人を注意する', 'カエルのように跳ぶ', 'ふつうに渡る', '王さまをたたえる', '泳いで渡る', '進んでよいか悩む',
  '寝たまま渡る', 'うしろ向きで渡る', '整列して踊る', '一列につながる', 'となりの人に恋をする', 'パンとしてただよう', 'かならず一度すべる', 'その場で芽を出す',
  'まんなかで押しあう', '小さくなって渡る', '傘で飛んで渡る', 'もらい泣きをする', 'どうぞと譲りあう', 'おばけになって渡る', 'ここで花見をする', '原稿を持って走る'];
const HOW = ['止まったまま、', '高速で回りながら、', 'ガミガミ言いながら、', 'ぴょんぴょんしつつ、', '平常心をたもって、', '全員が王冠をかぶり、', 'バタ足をしながら、', '首をかしげながら、',
  'ぐっすり眠ったまま、', '前をいっさい見ずに、', 'ノリノリで、', '両手を前に出して、', '恋に落ちながら、', 'ふっくらした体で、', 'ときどきすべりつつ、', '頭に花を咲かせて、',
  'ブルブルふるえながら、', '豆つぶほどになって、', '傘で浮かびながら、', '号泣しながら、', 'ふかくおじぎしつつ、', '布をかぶって、', 'お茶を飲みながら、', '締め切り直前の顔で、'];

function mixCol(a, b) {
  const h = (s, i) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return 'rgb(' + [0, 1, 2].map(i => Math.round((h(a, i) + h(b, i)) / 2)).join(',') + ')';
}
function mixEnv(a, b, sp) {
  const e = { sheet: a.env.sheet || 0, ambs: [a.env.amb, b.env.amb].filter(Boolean) };
  ['water', 'dark', 'disco'].forEach(k => { e[k] = Math.max(a.env[k] || 0, b.env[k] || 0); });
  if (sp && sp.env) Object.assign(e, sp.env);
  return e;
}
function makeMix(ai, bi) {
  const a = RULES[ai], b = RULES[bi], sp = findSp(ai, bi), m = ai ? a.mus : b.mus, n = ai && bi ? b.mus : m;
  mixSp = sp;
  mixR = {
    name: sp ? sp.name : SHORT[ai] + '×' + SHORT[bi], law: sp ? sp.law : HOW[bi] + DO[ai] + 'こと。',
    cloth: ai === 21 || bi === 21 ? mixCol(ai === 21 ? b.col : a.col, '#ffffff') : '', // おばけの布の色
    col: mixCol(a.col, b.col), c1: a.col, c2: b.col, words: sp ? sp.words : a.words.concat(b.words), env: mixEnv(a, b, sp),
    // 曲も混ざる：メロディは土台、音色と太鼓は混ぜた色
    mus: { bpm: Math.round((m.bpm + n.bpm) / 2), root: m.root, sc: m.sc, lead: n.lead, mel: m.mel, bas: m.bas, dr: n.dr }
  };
}
const findSp = (a, b) => SPECIAL.find(s => (s.a === a && s.b === b) || (s.a === b && s.b === a)) || null;
// まだ成立していない条例の相手がいるか
const hasSecret = a => SPECIAL.some((s, i) => !spf.has(i) && (s.a === a || s.b === a));
const nowRule = () => mixR || locR || RULES[cur];

// ---------- 「どんなふうに」の動き ----------
const MOD = [
  () => {},
  () => { T.spin = 9; },
  (p, dt) => { T.arm = 1.5 + Math.sin(beat * TAU + p.seed * 6) * .35; T.arm2 = -.9; T.z += Math.abs(Math.sin(beat * Math.PI)) * 3; if (Math.random() < dt * .45) { const s = scr(p); puff('txt', s.x + p.dir * 12, s.y - 48 * L.s, { txt: '！', s: rnd(14, 20), vy: -20, life: .9, col: '#ffd21a' }); } },
  (p, dt, i) => { const s = Math.sin((beat + (i % 3) / 3) * TAU); T.z += Math.max(0, s) * 28; if (s < -.4) { T.sy *= .78; T.sx *= 1.14; } T.k = 24; },
  () => { T.rot *= .15; T.face = 'n'; T.leg = Math.max(T.leg, .7); },
  () => { T.crown = true; T.arm = 2.6 + Math.sin(clock * 6) * .3; T.face = 'happy'; },
  (p, dt) => { T.rot = 1.32; T.z += 6; T.arm = 3.1 + Math.sin(beat * Math.PI) * 1.3; T.arm2 = -3.1 + Math.sin(beat * Math.PI) * 1.3; T.leg = Math.max(T.leg, .7); if (Math.random() < dt) { const s = scr(p); puff('bubble', s.x, s.y - 14, { s: rnd(2, 5), vy: -26, life: .8 }); } },
  (p) => { T.rot += Math.sin(clock * 1.5 + p.seed * 9) * .32; T.arm = 2.45; p.look = Math.sin(clock * 2 + p.seed * 5) * 1.5; },
  (p, dt) => { T.face = 'sleep'; T.rot += Math.sin(clock * 1.2 + p.seed * 9) * .28; if (Math.random() < dt * .35) { const s = scr(p); puff('txt', s.x + 8, s.y - 44 * L.s, { txt: 'Z', s: rnd(10, 17), vx: 8, vy: -20, life: 1.8, col: '#cfd6ff' }); } },
  () => { T.flip = true; T.rot -= .13; },
  () => { const s = Math.sin(beat * Math.PI), up = (beat | 0) % 2; T.z += Math.abs(s) * 11; T.rot += s * .28; T.arm = up ? 2.8 : .7; T.arm2 = up ? -.7 : -2.8; T.face = 'happy'; T.k = 20; },
  () => { T.arm = 1.5; T.arm2 = 1.35; T.z += Math.abs(Math.sin(beat * Math.PI)) * 6; T.k = 18; },
  (p, dt) => { T.face = 'love'; if (Math.random() < dt * .6) { const s = scr(p); puff('heart', s.x, s.y - 46 * L.s, { s: rnd(4, 8), vy: -30, vx: rnd(-8, 8), life: 1.4, col: pick(['#ff4f8b', '#ff8fb4', '#f0306e']) }); } },
  (p) => { const w = Math.sin(clock * 3.4 + p.seed * 9) * .07; T.sx *= 1.75 + w; T.sy *= 1.38 - w; T.k = Math.min(T.k, 9); },
  (p, dt, i) => { const c = (clock / 2.6 + p.seed) % 1; if (c < .24) { T.spin = 0; T.rot = -1.55; T.z += c < .1 ? 16 : 0; T.face = 'wow'; T.arm = 2.8; T.arm2 = -2.8; T.k = 16; if (!p.sl2) { p.sl2 = true; if (i < 4) sfx('slip'); } } else p.sl2 = false; },
  (p, dt) => { p.gt = Math.min(1, p.gt + dt * (.5 + p.seed * .3)); T.grow = p.gt; },
  (p, dt, i) => { T.jx = Math.sin(clock * 46 + i * 2) * 1.7; T.arm = 1.3; T.arm2 = 1; T.face = 'shut'; },
  () => { T.sc *= .42; T.k = Math.min(T.k, 9); },
  (p, dt, i) => { T.umb = 1; T.z += 34 + (i % 4) * 14 + Math.sin(clock * 1.6 + p.seed * 9) * 8; T.arm = 2.95; T.k = Math.min(T.k, 5); },
  (p, dt) => { T.face = 'cry'; tears(p, dt, 5); },
  (p) => { T.rot += Math.max(0, Math.sin(clock * 3 + p.seed * 9)) * 1.05; T.arm = 1.1; },
  () => { T.ghost = 1; T.alpha = .78; T.z += 9; T.k = Math.min(T.k, 10); },
  (p, dt, i) => { T.cup = true; T.arm = Math.sin(clock * 1.7 + i) > .3 ? 2.4 : 1.2; T.face = 'happy'; },
  (p) => { T.paper = true; T.leg = 1.5; T.rot += .24; T.arm = 1.5; T.arm2 = -1.2; T.face = 'wow'; T.z += Math.abs(Math.sin(p.ph)) * 4; }
];
function tears(p, dt, n) {
  if (Math.random() > dt * n) return;
  const s = scr(p), k = Math.random() < .5 ? -1 : 1, z = p.sc;
  puff('dot', s.x + k * 7 * z, s.y + FIG[p.type].fy * L.s * z, { s: rnd(1.6, 3), vx: k * rnd(20, 48), vy: rnd(-70, -35), g: 210, life: .75, col: '#bfe6ff' });
}
function mixAct(p, dt, i) {
  if (mixSp) { mixSp.act(p, dt, i); return; }
  T.gc = mixR.cloth;
  if (cur === 0 || mixB === 0) { if (ringT < .6) apart(p, i, dt, 2); p.ph += dt * 12; MOD[cur || mixB](p, dt, i); return; } // 赤まじり：その場で全力
  ACT[cur](p, mixB === 23 ? dt * 1.9 : dt, i);
  MOD[mixB](p, dt, i);
  if (T.spin && (cur === 1 || mixB === 1)) spinHow(cur === 1 ? mixB : cur, p);
}
// みかんまじり：転がっている間はかたむきが見えないので、転がり方で相手の色を見せる
function spinHow(n, p) {
  switch (n) {
    case 7: T.spin *= Math.sin(clock * 2.2 + p.seed * 9) * 1.2; break; // 迷って、行ったり来たり
    case 8: T.spin *= .28; break; // 寝返り
    case 9: T.spin *= -1; break; // うしろ向き
    case 10: T.spin *= (beat | 0) % 2 ? 1.3 : -1.3; break; // 拍に合わせて逆回転
    case 15: T.spin *= .4; break;
    case 17: T.spin *= 1.7; break;
    case 19: T.spin *= .55; break;
    case 20: if (Math.sin(clock * 2.6 + p.seed * 9) > 0) { T.spin = 0; T.tuck = 0; T.leg = 0; T.rot = 1.05; T.arm = 1.1; T.arm2 = -.2; T.face = 'shut'; } break; // 止まって、おじぎ
    case 23: T.spin *= 2; break;
  }
}

// ---------- 虫めがね（ソーダ色で小さくなった住人を、1人ずつ大きく見せる） ----------
const LENS = { k: 0, t: 9, p: null, x: 0, y: 0 };
function updLens(dt) {
  const on = (cur === 17 || mixB === 17) && !mixSp && !locR, bad = p => !p || p.held || p.bug > 0 || Math.abs(p.x) > .92;
  LENS.k += ((on ? 1 : 0) - LENS.k) * (1 - Math.exp(-dt * 6)); LENS.t += dt;
  if (on && (LENS.t > 5 || bad(LENS.p))) {
    const o = P.filter(p => !bad(p) && p !== LENS.p && p.up <= 0); LENS.t = 0;
    if (o.length) { const first = !LENS.p || LENS.k < .1; LENS.p = pick(o); if (first) { const s = scr(LENS.p); LENS.x = s.x; LENS.y = s.y; } } else if (bad(LENS.p)) LENS.p = null;
  }
  if (LENS.p) { const s = scr(LENS.p), e = 1 - Math.exp(-dt * 7); LENS.x += (s.x - LENS.x) * e; LENS.y += (s.y - 10 * L.s - LENS.y) * e; }
}
function drawLens(c) {
  const p = LENS.p, k = LENS.k, R = 37 * L.s * k; if (!p || k < .05) return;
  const x = clamp(LENS.x, R + 5, W - R - 5), y = clamp(LENS.y, bTop + R + 6, L.pan - R - 5), s = L.s * k * 1.05 * Math.min(1, 46 / -FIG[p.type].hd);
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#26233a'; c.lineWidth = 13 * k; seg(c, x + R * .78, y + R * .78, x + R * 1.45, y + R * 1.45); c.strokeStyle = '#c98a4d'; c.lineWidth = 8 * k; seg(c, x + R * .8, y + R * .8, x + R * 1.45, y + R * 1.45);
  ball(c, '#26233a', x, y, R + 5); ball(c, '#fffdf5', x, y, R + 2.5);
  c.beginPath(); c.arc(x, y, R - 1, 0, TAU); c.clip(); c.fillStyle = '#d5f7ea'; c.fillRect(x - R, y - R, R * 2, R * 2); c.fillStyle = '#7fb8a6'; c.fillRect(x - R, y + R * .5, R * 2, R);
  c.save(); c.translate(x + p.jx, y + R * .68 - Math.min(p.z, 12) * s * .6); c.scale(s * Math.min(1.3, p.sx) * (p.flip ? -p.dir : p.dir), s * Math.min(1.2, p.sy)); drawFigure(c, p); c.restore();
  c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = 4 * k; c.beginPath(); c.arc(x, y, R * .8, Math.PI * 1.08, Math.PI * 1.4); c.stroke(); c.restore();
  BB.push({ x: x - R, y: y - R, w: R * 2, h: R * 2 }); // 吹き出しは、虫めがねをよける
}

// ---------- 混色条例（特別な組みあわせ） ----------
const SPECIAL = [
  { a: 0, b: 6, name: '氷まつり', law: '凍ること。作品名は、各自で考えておくこと。', words: ['カチーン', '作品名「通勤」', 'さわらないで', '（動けない）'], env: { water: .5, ambs: ['snow'] },
    act(p, dt, i) { if (ringT < 1 && !clearSpot(p)) apart(p, i, dt, 2.5); /* 凍って動けなくなる前に、重なっている人だけはなれる */ T.ice = 1; T.face = i % 3 ? 'wow' : 'shut'; T.arm = 1 + (i * 7 % 5) * .5; T.arm2 = -.6 - (i * 3 % 5) * .5; T.leg = .9; T.rot = ((i * 5 % 7) - 3) * .05; T.k = 10; } },
  { a: 11, b: 18, name: '人ばしご', law: '肩に乗ること。いちばん上は、信号を見る係。', words: ['重い！', '上のひと元気？', 'ゆれるな！', '見えた！', '下は見ない'],
    act(p, dt, i) {
      const n = P.length > 15 ? 3 : 2, c = i % n, r = i / n | 0, d = moveTo(p, (c - (n - 1) / 2) * .5, .3 + r * .002, 1, dt);
      T.sc = .74; T.k = 9; T.arm = 2.75; T.arm2 = -2.75; T.face = r % 3 === 1 ? 'shut' : 'happy';
      if (d < .3) { T.z = r * fitStep(23, .3, Math.ceil(P.length / n)) / STAGES[stage].grav; T.jx = Math.sin(clock * 1.7 + c * 2) * r * r * .55; T.rot = Math.sin(clock * 1.7 + c * 2) * r * .02; }
    } },
  { a: 15, b: 22, name: '満開', law: '桜の木を植えること。来年の予定だったが、早まった。', words: ['木がある！', '本物だ…', '予算は？', 'かんぱーい'], env: { sheet: 1, tree: 1, ambs: ['petal', 'petal'] },
    act(p, dt, i) { ACT[22](p, dt, i); } },
  { a: 12, b: 20, name: 'お見合い', law: 'お見合いとみなす。先に好きと言う権利を譲ること。', words: ['ご趣味は？', '横断を少々', 'お先に、好きを', 'いえいえ、そちらが', 'あとは若い二人で'],
    act(p, dt, i) {
      const d = pairUp(p, i, dt, .5, .15); T.face = 'love';
      if (d < .05) { T.leg = 0; const s = Math.sin(clock * 2 + (i & 1 ? Math.PI : 0)); if (s > 0) { T.rot = s; T.arm = 1; } else { T.cup = true; T.arm = 1.4; } }
    } },
  { a: 5, b: 21, name: '先代の王さま', law: '先代の王さまが出る。こわがりつつ、たたえること。', words: ['先代さま…！', '透けておられる', '王冠は本物だ', 'まだ在位中？'], env: { dark: .5, ambs: [] },
    act(p, dt, i) {
      if (i === 0) { go(p, .13, dt); T.sc = 2.7; T.ghost = 1; T.crown = true; T.alpha = .86; T.z = 5 + Math.sin(clock * 1.7) * 4; T.rot = Math.sin(clock) * .08; T.face = 'happy'; T.k = 5; return; }
      const k = P[0], d = Math.hypot(k.x - p.x, k.y - p.y); p.dir = k.x > p.x ? 1 : -1;
      if (d < .5) moveTo(p, p.x + (p.x - k.x), p.y + (p.y - k.y), .5, dt);
      T.jx = Math.sin(clock * 44 + i) * 1.1; T.rot = Math.sin(clock * 2.4) > 0 ? 1 : 0; T.arm = 1.8; T.arm2 = -1.8; T.face = T.rot ? 'shut' : 'wow';
    } },
  { a: 1, b: 13, name: '大玉ころがし', law: 'ひとりがパン生地になり、転がること。のこりは逃げること。', words: ['でかい！', '香ばしい！', 'こっち来た！', 'バターのにおい'], env: { ambs: ['smoke'] },
    act(p, dt, i) {
      if (i === 0) { go(p, .5, dt); T.tuck = 1; T.spin = 5; T.sc = 2.5; T.sx = 1.12; T.z = Math.abs(Math.sin(beat * Math.PI)) * 7; T.face = 'happy'; T.k = 7; return; }
      const k = P[0], ex = p.x - k.x, ey = p.y - k.y, d = Math.hypot(ex, ey) || 1; T.face = 'wow';
      if (d < .62) { moveTo(p, clamp(p.x + ex / d, -1.02, 1.02), clamp(p.y + ey / d + (Math.abs(p.x) > .95 ? (i & 1 ? .8 : -.8) : 0), -.96, .96), .72, dt); T.leg = 1.5; T.arm = 2.8; T.arm2 = -2.8; T.rot = .2; }
      else { p.dir = ex > 0 ? -1 : 1; T.arm = 1.5; T.z = Math.abs(Math.sin(beat * Math.PI + i)) * 5; }
    } },
  { a: 10, b: 14, name: '一斉すべり', law: '踊り、4拍目に全員で転ぶこと。そこが見せ場。', words: ['いま！', 'そろった！', '腰が…', 'もう一回！'],
    act(p, dt, i) {
      const b = beat % 4; ACT[10](p, dt, i);
      if (b > 2.9 && b < 3.9) { T.rot = -1.55; T.z = b < 3.25 ? 20 : 0; T.face = 'wow'; T.arm = 2.8; T.arm2 = -2.8; T.k = 22; if (i === 0 && !p.sl2) { p.sl2 = true; sfx('slip'); } }
      else if (i === 0) p.sl2 = false;
    } },
  { a: 17, b: 18, name: '打ち上げ', law: 'よく振ってから、打ち上がること。帰りは傘。', words: ['3、2、1', 'しゅわーっ', '振りすぎた', '月が見えた'], env: { ambs: [] },
    act(p, dt, i) {
      const c = (clock / 4.2 + (i % 6) * .11) % 1, gv = STAGES[stage].grav; T.k = 20;
      if (c < .28) { go(p, .1, dt); T.jx = Math.sin(clock * 60 + i) * 2.4 * c * 4; T.sy = .8; T.sx = 1.1; T.face = 'shut'; p.sl2 = true; }
      else if (c < .5) {
        T.z = (30 + 190 * Math.sin((c - .28) / .22 * Math.PI / 2)) / gv; T.sy = 1.25; T.sx = .85; T.arm = 3; T.arm2 = -3; T.face = 'wow';
        if (p.sl2) { p.sl2 = false; if (i < 4) sfx('launch'); }
        if (Math.random() < dt * 26) { const s = scr(p); puff('bubble', s.x + rnd(-5, 5), s.y, { s: rnd(2, 6), vy: rnd(50, 130), vx: rnd(-18, 18), life: .7 }); }
      } else { go(p, .16, dt); T.z = 220 * (1 - (c - .5) / .5) / gv; T.umb = 1; T.arm = 2.95; T.rot = Math.sin(clock * 2 + i) * .15; T.face = 'happy'; }
    } },
  { a: 0, b: 23, name: '進まない原稿', law: '全力で走り、1ミリも進まないこと。原稿と同じ。', words: ['進んでる！？', '気持ちは前へ', 'まだ1行目', '1文字も…'], env: { ambs: ['paper'] },
    act(p, dt, i) { if (ringT < 1 && !clearSpot(p)) apart(p, i, dt, 2.5); p.ph += dt * 24; T.leg = 1.6; T.rot = .36; T.paper = true; T.arm = 1.5; T.arm2 = -1.2; T.face = 'cry'; T.z = Math.abs(Math.sin(p.ph)) * 5; T.k = 20; tears(p, dt, 2.5); } },
  { a: 4, b: 7, name: '青緑会談', law: '緑と青、どちらが「青」か、話しあうこと。', words: ['これは青です', '緑です', '青りんごは？', '青のりは？', '休憩しませんか', '青ざめてきた'], env: { ambs: ['quest'] },
    act(p, dt, i) {
      const sd = i & 1 ? 1 : -1, r = i >> 1, d = moveTo(p, sd * (.2 + (r / 5 | 0) * rowGap() * .72), (r % 5 - 2) * .27, .9, dt);
      if (d < .05) { p.dir = -sd; T.leg = 0; const my = ((beat / 4 | 0) % 2 ? 1 : -1) === sd; T.arm = my ? 1.5 + Math.sin(beat * TAU) * .25 : -.5; T.arm2 = my ? -.9 : .6; T.face = my ? 'n' : 'shut'; T.z = my ? Math.abs(Math.sin(beat * Math.PI)) * 5 : 0; T.rot = my ? .12 : -.06; }
    } },
  { a: 6, b: 19, name: '海', law: '泣きすぎたので、海とみなす。魚にもゆずること。', words: ['しょっぱい', '全部、涙です', '魚がいる…', 'ぶくぶく'], env: { water: 1, sea: 1, dark: .08, ambs: ['bubble', 'bubble'] },
    act(p, dt, i) { ACT[6](p, dt, i); T.z = 16 + (i % 5) * 13 + Math.sin(clock * 1.6 + p.seed * 9) * 9; T.k = 5; T.face = i % 2 ? 'happy' : 'cry'; } },
  { a: 8, b: 16, name: '冬眠', law: '冬眠とみなす。春っぽい色になるまで起きないこと。', words: ['すぴー', 'はみ出てる…', '春になったら', 'むぎゅ'], env: { dark: .55, ambs: ['snow'] },
    act(p, dt, i) {
      ACT[16](p, dt * 1.4, i); T.jx = 0; T.leg = 0; T.rot = (i & 1 ? 1 : -1) * 1.45; T.z = 0; T.sy = 1 + Math.sin(clock * 1.7 + i) * .07; T.face = 'sleep'; T.arm = .3; T.arm2 = -.3; T.k = 6;
      if (Math.random() < dt * .3) { const s = scr(p); puff('txt', s.x, s.y - 26 * L.s, { txt: 'Z', s: rnd(11, 20), vx: 9, vy: -22, life: 1.9, col: '#cfd6ff' }); }
    } }
];

// ---------- 点滅のただし書き（off＝ランプが消えている瞬間） ----------
const BLINK = [
  ['消えたすきに、少しずつ進むこと。', null],
  ['消えるたび、逆に転がること。', (p, off) => { T.spin = off ? -13 : 8; }],
  ['消えるたび、いま言ったことを謝ること。', (p, off) => { if (off) { T.rot = 1; T.arm = .6; T.arm2 = -.3; T.face = 'shut'; } }],
  ['2倍の高さで跳ぶこと。着地は各自。', () => { T.z *= 2.1; }],
  ['少し小走りで、平静をよそおうこと。', () => { T.face = 'n'; T.rot = .12; }],
  ['消えるたび、王さまを交代すること。', null],
  ['消えるたび、水面から飛び出すこと。', (p, off) => { if (off) { T.z = 34; T.rot = .5; T.arm = 2.8; T.arm2 = 2.4; T.face = 'happy'; } }],
  ['点いたら右、消えたら左に首をかしげること。', (p, off) => { T.rot = off ? -.5 : .5; }],
  ['目ざましとみなす。起きて、また寝ること。', (p, off) => { if (off) { T.face = 'wow'; T.rot = 0; T.z = 12; T.arm = 2.6; T.arm2 = -2.6; T.k = 22; } }],
  ['消えるたび、すこしだけ前を見てよい。', (p, off) => { T.flip = off; }],
  ['消えるたび、決めポーズで止まること。', (p, off) => { if (off) { T.z = 0; T.rot = .22; T.arm = 2.5; T.arm2 = -1.2; T.k = 30; } }],
  ['消えるたび、先頭と最後尾が入れかわること。', null],
  ['消えるたび、われに返ること。', (p, off) => { if (off) { T.face = 'n'; T.z = 0; T.rot = -.12; T.arm = .15; } }],
  ['消えるたび、しぼむこと。発酵からやり直し。', (p, off) => { if (off) { T.sx = .72; T.sy = .72; T.face = 'cry'; } T.k = 9; }],
  ['消えるたび、全員同時にすべること。', (p, off) => { T.rot = off ? -1.55 : 0; T.z = 0; T.face = off ? 'wow' : 'n'; T.arm = off ? 2.8 : .2; T.arm2 = -T.arm; T.k = 18; }],
  ['日の出と日没とみなす。咲いて、しぼむこと。', (p, off) => { T.grow = off ? .12 : 1; T.face = off ? 'sleep' : 'happy'; T.k = 7; }],
  ['消えるたび、全員でくしゃみをすること。', (p, off) => { if (off) { T.rot = .75; T.z = 9; T.face = 'wow'; T.k = 24; } }],
  ['大きくなったり、小さくなったりすること。', (p, off) => { T.sc = off ? 1.45 : .36; T.k = 10; }],
  ['消えるたび、傘をとじること。当然、落ちる。', (p, off) => { if (off) { T.umb = 0; T.z = 0; T.face = 'wow'; T.arm2 = -2.8; T.k = 9; } else T.k = 7; }],
  ['消えるたび、けろっと泣きやむこと。', (p, off) => { if (off) { T.face = 'happy'; T.arm = .2; T.arm2 = -.2; T.rot = 0; } }],
  ['おじぎの速さを競うこと。だれも渡れない。', () => { T.k = 24; }],
  ['消えるたび、布を取ってあいさつすること。', (p, off) => { if (off) { T.ghost = 0; T.alpha = 1; T.face = 'happy'; T.arm = 2.6; } T.k = 14; }],
  ['消えるたび、乾杯すること。何度でも。', (p, off) => { if (off) { T.arm = 2.9; T.z = 7; T.face = 'happy'; T.k = 18; } }],
  ['消えるたび、締め切りが延びたと思いこむこと。', (p, off) => { if (off) { T.rot = -.1; T.face = 'happy'; T.arm = 2.7; T.leg = .3; T.z = 0; } }]
];

// ---------- 町ごとの絵の追加 ----------
function drawTree(c, k) {
  const s = sizeAt(-.4) * (.3 + .7 * k), sw = Math.sin(clock * 1.1) * 2.5;
  c.globalAlpha = Math.min(1, k * 1.6); c.translate(toX(0), toY(-.4)); c.scale(s, s * k);
  poly(c, '#6b4636', [-11, 0, -7, -70, -30, -98, -24, -102, 0, -82, 22, -106, 28, -101, 8, -66, 12, 0]);
  [[-46, -98, 27], [42, -102, 29], [-20, -122, 32], [20, -128, 33], [0, -98, 30], [-62, -80, 17], [62, -84, 18]].forEach((b, i) => ball(c, i % 2 ? '#ffb7d8' : '#ff9fcb', b[0] + sw, b[1], b[2]));
  [[-34, -112, 14], [10, -138, 16], [38, -112, 13], [-6, -106, 14]].forEach(b => ball(c, '#ffd9ec', b[0] + sw, b[1], b[2]));
}
function drawSea(c, k) {
  const top = L.hz + 10 - 44 * k;
  c.save(); c.globalAlpha = .4 * k; c.fillStyle = '#1590d8';
  c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 14; x += 14) c.lineTo(x, top + Math.sin(x * .03 + clock * 2) * 5); c.lineTo(W + 14, H); c.fill();
  const cols = ['#ff9b4a', '#ffd640', '#ff7fa8', '#9fe8ff', '#c9a6ff', '#ff6b5b'];
  for (let i = 0; i < 6; i++) {
    const d = i % 2 ? 1 : -1, sp = 26 + i * 9, w = W + 120, x = ((((clock * sp * d + i * 171) % w) + w) % w) - 60, y = top + 40 + (i * .618 % 1) * (L.bot - top - 60) + Math.sin(clock * 2 + i) * 6, z = L.s * (.8 + i % 3 * .25);
    c.save(); c.globalAlpha = .95 * k; c.translate(x, y); c.scale(d * z, z);
    poly(c, cols[i], [-10, 0, -21, -8 + Math.sin(clock * 12 + i) * 2, -21, 8 + Math.sin(clock * 12 + i) * 2]); oval(c, cols[i], 0, 0, 14, 8.5); ball(c, '#fff', 7, -2, 3); ball(c, '#26233a', 7.8, -2, 1.5);
    c.restore();
  }
  c.restore();
}

// 建物をタップすると、屋上に店の人が出てくる
const SHOP_SAY = {
  'まもる書店': ['「信号の守り方」全88巻、入荷'], 'きまり食堂': ['日替わりは、毎日おなじです'], '直進堂': ['曲がったものは、売っていません'],
  '右左折そば': ['麺は、左に曲がっています'], '一時停止カフェ': ['お客さまも、一時停止で'], '左右確認眼科': ['右よし、左よし、視力0.8'],
  '二十四時間守屋': ['24時間、守っております'], 'ネオン規則': ['光りすぎも、規則です'], '徐行ビル': ['エレベーターも徐行します'],
  '終電食堂': ['終電は、もう食べられました'], '規則ホテル': ['消灯は、信号に合わせます'], '深夜の直進堂': ['夜も、曲がりません'],
  '月支店': ['本店は、地球です'], '無重力そば': ['つゆが、どこかへ行きました'], 'うさぎ警備': ['もちは、ついていません'],
  '酸素': ['酸素、あります'], '地球みやげ': ['「ふつうの石」が人気です'], 'クレーター荘': ['全室、くぼんでいます']
};
let peek = null;
const PEEK = 3.3, peekZ = () => .92 * clamp(L.s, 1, 1.35); // 出ている秒数 ／ 大きさ（広い画面では、住人に合わせて大きくする）
function tapShop(x, y) {
  for (const s of SHOPS) if (x > s.x && x < s.x + s.w && y > s.top - 26 && y < L.hz) {
    peek = { s, t: 0, type: (s.k * 5 + stage * 3 + 4) % FIG.length, say: pick(SHOP_SAY[s.nm] || ['いらっしゃい']) };
    sfx('bell'); wishDo('shop'); return true;
  }
  return false;
}
function drawPeek(c) {
  if (!peek) return;
  const s = peek.s, z = peekZ(), k = clamp(peek.t / .22, 0, 1) * clamp((PEEK - peek.t) / .22, 0, 1), b = 1 + Math.sin(Math.min(1, peek.t / .4) * Math.PI) * .25;
  const p = Object.assign({}, T0, { type: peek.type, skin: s.k % 4, tint: s.k % 6, seed: .3, ph: 0, blink: 1, look: 0, arm: 2.5 + Math.sin(clock * 11) * .35, face: 'happy' });
  c.save(); c.beginPath(); c.rect(s.x - 20, 0, s.w + 40, s.top + 1); c.clip();
  c.translate(s.x + s.w / 2, s.top + (52 - 37 * k * b) * z); c.scale(z, z); drawFigure(c, p); c.restore();
}
// 店の人の吹き出しは、顔のすぐ横に出す（顔・店の看板・お知らせをかくさない）。横に場所がなければ、店の足もとに出す
function peekSay(c) {
  const s = peek.s, z = peekZ(), hx = s.x + s.w / 2, top = s.top + (15 + FIG[peek.type].hd) * z, gap = 17 * z + 8, fs = Math.round(12 * clamp(L.s, 1, 1.25)), h = fs + 10;
  const a = clamp((peek.t - .15) * 8, 0, 1) * clamp((PEEK - .1 - peek.t) * 6, 0, 1), y0 = Math.max(bTop, (top + s.top) / 2 - h / 2);
  c.save(); c.font = '700 ' + fs + 'px ' + FONT; const w = c.measureText(peek.say).width + 16; c.restore();
  let dir = 0, x = 0, y = 0;
  for (const d of [1, -1]) {
    const X = d > 0 ? hx + gap : hx - gap - w; let Y = y0; if (X < 4 || X + w > W - 4) continue;
    const hit = r => X < r.x + r.w + 4 && X + w + 4 > r.x && Y < r.y + r.h + 5 && Y + h + 5 > r.y;
    for (const r of BB) if (hit(r)) Y = r.y + r.h + 6; // お知らせなどが出ていたら、その下へずらす
    if (Y - y0 > 26 || Y + h > L.hz - 26 || BB.some(hit)) continue; // 店の看板の列にかかる高さなら、置かない
    dir = d; x = X; y = Y; break;
  }
  SB.push({ x: hx - 15 * z, y: top, w: 30 * z, h: s.top - top, k: 70 }); // ほかの吹き出しも、店の人の顔をよける
  if (!dir) { bubble(c, hx, L.hz + 34, peek.say, a, true); return; }
  const e = dir > 0 ? x : x + w, ty = clamp((top + s.top) / 2, y + 8, y + h - 8); // e：店の人に近いほうのはし
  c.save(); c.globalAlpha = a; box(c, '#26233a', x - 1.5, y - 1.5, w + 3, h + 3, 9); poly(c, '#26233a', [e + dir, ty - 5.5, e + dir, ty + 5.5, e - dir * 8, ty]);
  box(c, '#fffdf5', x, y, w, h, 8); poly(c, '#fffdf5', [e + dir, ty - 4, e + dir, ty + 4, e - dir * 5, ty]);
  c.fillStyle = '#26233a'; c.font = '700 ' + fs + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(peek.say, x + w / 2, y + h / 2 + .5); c.restore();
  BB.push({ x, y, w, h });
}
