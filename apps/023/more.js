'use strict';
// ===== 夕方のきまり町・しゃべる信号機・住人ごとの投書・町からの通知表 =====

// ---------- 背景のうつりかわり（前の絵を重ねて、だんだん消す） ----------
const fadeC = document.createElement('canvas');
let fadeT = 0;
function fadeBG() {
  try { fadeC.width = bgC.width; fadeC.height = bgC.height; fadeC.getContext('2d').drawImage(bgC, 0, 0); fadeT = 1; } catch (e) { fadeT = 0; }
}

// ---------- 夕方（太陽をタップすると、沈んだりのぼったりする） ----------
let dusk = false, duskK = 0;
const SUN = { say: '', sayT: 0 };
const DUSK_TH = { s1: '#6a5299', s2: '#ffb877', walk: '#d0b196', tile: '#bf9d82', road: '#574f69', line: '#fff0dc', curb: '#a88d74' };
// 空がせまい画面（幅320pxなど）では、小さくして、上の看板と建物の間に顔が見えるようにする
const sunAt = () => L.hz < 185 ? { x: W * (dusk ? .8 : .82), y: dusk ? 118 : 112, r: dusk ? 22 : 16 } : dusk ? { x: W * .8, y: Math.max(108, L.hz - 88), r: 29 } : { x: W * .82, y: Math.max(106, L.hz - 98), r: 20 };
function drawSun(b) {
  const s = sunAt();
  if (dusk) { b.globalAlpha = .28; ball(b, '#ffdf9e', s.x, s.y, s.r * 1.9); ball(b, '#ffdf9e', s.x, s.y, s.r * 1.45); b.globalAlpha = 1; }
  ball(b, dusk ? '#ff7a4a' : '#ffe07a', s.x, s.y, s.r);
  b.save(); b.lineCap = 'round'; b.translate(s.x - 2.5 * s.r / 20, s.y - 2); b.scale(s.r / 20, s.r / 20); drawFace(b, dusk ? 'sleep' : 'happy', 0); b.restore();
}
function setDusk(v) {
  if (v === dusk) return;
  if (blinking) setBlink(false);
  dropLike(/^(この町は、|★の色)/); // 夕方と昼で変わる案内は、引っこめる
  dusk = v; if (v) LOG.dusk++;
  fadeBG(); drawBG(stage); dialDirty = true; dwell = 0; pickLocal(); SND.m = nowRule().mus;
  for (const p of P) { p.gt = 0; p.slp = p.sl2 = false; p.hx = clamp(p.x, -1, 1); p.hy = p.y; }
  plate(); if (v) wishDo('dusk');
}
function tapSun(x, y) {
  if (stage !== 0) return false;
  const s = sunAt(); if (Math.hypot(x - s.x, y - s.y) > s.r + 9) return false;
  sfx(dusk ? 'dawn' : 'dusk'); setDusk(!dusk);
  SUN.say = pick(dusk ? ['では、沈みます', '定時なので', '本日は早退します'] : ['やっぱり、のぼります', '忘れものをしました', '残業です']); SUN.sayT = 2.2;
  const rest = LOCAL.filter((l, i) => l.st === 0 && !locF.has(i)).length;
  if (dusk && rest) toast('★の色は、夕方だけの条例になる（あと' + rest + 'こ）');
  return true;
}

// 夕方だけの条例。LOCAL のうしろに足す（保存した番号がずれないように）
const DUSK_LAW = [
  { st: 0, c: 0, name: '夕日', law: '赤は夕日とみなす。座って、しみじみすること。', com: '拍手をすると、もう一度のぼることがあります。', words: ['きれいだ…', 'あれも信号かな', '明日も赤だね', 'おなかすいた', '（しみじみ）'], env: { shade: .38 },
    m: { bpm: 70, root: 62, sc: 'maj', lead: 'flute', mel: '4-------2---3---4---7---5-------', bas: '0---4---3---4---', dr: 'h.......h.......' },
    act(p, dt, i) {
      const n = Math.ceil(P.length / 5), r = i / 5 | 0, d = moveTo(p, (i % 5 - 2) * (rowGap() - .02) + (r & 1 ? .04 : -.04), -.3 + r * Math.min(.26, 1.15 / n), .7, dt);
      if (d < .05) { p.dir = 1; T.leg = 0; T.sit = 1; T.arm = i % 4 ? .8 : 1.7 + Math.sin(clock * 1.4 + i) * .2; T.arm2 = -.5; T.rot = (i & 1 ? -.13 : .13) + Math.sin(clock * .8 + i) * .04; T.face = i % 6 === 5 ? 'cry' : i % 3 ? 'happy' : 'n'; T.k = 7; }
    },
    draw(c) { const s = sunAt(); for (let j = 0; j < 7; j++) { c.globalAlpha = .34 - j * .035; oval(c, '#ffc27a', s.x - j * W * .045 + Math.sin(clock * 1.2 + j) * 5, L.hz + 12 + j * (L.bot - L.hz) * .13, 62 - j * 5, 4.5); } } },
  { st: 0, c: 4, name: '下校', law: 'まっすぐ帰ること。別れぎわは、長くてよい。', com: '「また明日」から、平均20分かかります。', words: ['また明日', 'ばいばい', 'まだいるの？', 'ばいばい（3回目）', '宿題、なんだっけ'], m: { bpm: 92, lead: 'flute' },
    act(p, dt, i) {
      const c = (clock / 7 + (i >> 1) * .23) % 1; T.k = 14;
      if (c < .5) { const d = pairUp(p, i, dt, .4, .12); if (d < .05) { T.leg = 0; T.arm = 2.7 + Math.sin(clock * 9 + i) * .35; T.face = 'happy'; T.z = Math.abs(Math.sin(beat * Math.PI)) * 4; } else if (d === 9) { go(p, .25, dt); T.leg = 1; } p.slp = true; }
      else { if (p.slp) { p.slp = false; retarget(p); } go(p, .24, dt); T.leg = 1; T.arm = Math.sin(clock * .9 + p.seed * 9) > -.2 ? 2.7 + Math.sin(clock * 9 + i) * .35 : .3; T.flip = Math.sin(clock * .7 + p.seed * 9) > .3; }
    } },
  { st: 0, c: 10, name: '盆おどり', law: 'やぐらを囲んで踊ること。やぐらは、もうある。', com: '太鼓は、ひとりでに鳴っています。', words: ['あ、ソレ', '手拍子ずれた', 'だれが建てたの', 'りんご飴どこ', 'もう1周！'], env: { dark: .16 }, m: { bpm: 104, root: 62, sc: 'jpn', lead: 'flute', mel: '4---4-3-2---3---4-3-2-1-2-------', bas: '0---0---3---0---', dr: 'k...k.k.b...k.h.' },
    act(p, dt, i) {
      const r = ringAt((i / P.length + clock * .032) * ringLay().len), q = beat % 4 | 0, f = beat % 1; moveTo(p, r.x, r.y, 1.1, dt); // 車の内がわを、同じ間かくで回る
      if (r.d) p.dir = r.d; T.leg = .7; T.k = 16; T.face = 'happy';
      if (q === 3) { T.arm = 1.55; T.arm2 = 1.45; T.z = f < .5 ? 6 : 0; } else { T.arm = q === 1 ? .8 : 2.6; T.arm2 = q === 1 ? -2.6 : -.7; T.rot = (q === 1 ? -1 : 1) * .13; }
    },
    prop: { y: .1, draw(c) {
      const hit = Math.max(0, 1 - (beat % 1) * 3);
      c.translate(toX(0), toY(.1)); c.scale(L.s, L.s); c.lineCap = 'round';
      c.strokeStyle = '#8a5a2c'; c.lineWidth = 5; seg(c, -32, 0, -26, -52); seg(c, 32, 0, 26, -52); c.lineWidth = 3; seg(c, -30, -8, 27, -46); seg(c, 30, -8, -27, -46);
      c.lineWidth = 4; seg(c, -27, -58, -27, -106); seg(c, 27, -58, 27, -106);
      box(c, '#a5703f', -37, -60, 74, 7, 2); for (let i = 0; i < 8; i++) box(c, i % 2 ? '#fffdf5' : '#d9342f', -36 + i * 9, -54, 9, 13, 0);
      ball(c, '#7c2f22', 0, -75, 14); ball(c, '#f6e7c8', 0, -75, 10.5 + hit * 1.5); c.strokeStyle = '#e6b883'; c.lineWidth = 3; seg(c, -20, -92 + hit * 8, -5, -80 + hit * 3); seg(c, 20, -84 - hit * 6, 6, -80);
      poly(c, '#d9342f', [-42, -102, -24, -122, 24, -122, 42, -102]); box(c, '#ffc928', -42, -104, 84, 4, 2);
      for (const k of [-1, 1]) {
        c.strokeStyle = '#4b3a44'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(k * 40, -103); c.quadraticCurveTo(k * 84, -78, k * 134, -96); c.stroke();
        for (let i = 0; i < 4; i++) { const u = .16 + i * .25, x = k * ((1 - u) * (1 - u) * 40 + 2 * u * (1 - u) * 84 + u * u * 134), y = (1 - u) * (1 - u) * -103 + 2 * u * (1 - u) * -78 + u * u * -96; c.globalAlpha = .35; ball(c, '#ffe48a', x, y + 9, 13); c.globalAlpha = 1; oval(c, i % 2 ? '#fff3cf' : '#ff6a4a', x, y + 9, 6.5, 8); box(c, '#4b3a44', x - 3, y, 6, 2.4, 1); box(c, '#4b3a44', x - 3, y + 15.5, 6, 2.4, 1); }
      }
    } } },
  { st: 0, c: 19, name: '卒業式', law: '卒業とみなす。なにからの卒業かは、各自で決める。', com: '来週、また入学します。', words: ['卒業です', 'なにから？', '留年した', '校長は、信号です', '第2ボタンください'], env: { amb: 'petal' }, m: { bpm: 80, root: 60, sc: 'maj', lead: 'brass', mel: '4---5---4---2---3---4---2-------', bas: '0---3---4---0---', dr: 'k.......s.....s.' },
    act(p, dt, i) {
      const n = Math.ceil(P.length / 5), d = moveTo(p, (i % 5 - 2) * rowGap(), -.24 + (i / 5 | 0) * Math.min(.25, 1.1 / n), .8, dt); T.paper = true; T.k = 14;
      if (d >= .05) return;
      const b = beat % 16; p.dir = p.x <= 0 ? 1 : -1; T.leg = 0;
      if (b < 10) { T.arm = 1.5; T.face = i % 3 ? 'cry' : 'n'; if (i % 3) tears(p, dt, 1.4); p.sl2 = true; }
      else if (b < 12.5) { T.rot = .95; T.arm = 1; T.face = 'shut'; }
      else {
        T.arm = 2.9; T.arm2 = -2.9; T.z = Math.abs(Math.sin(beat * Math.PI)) * 24; T.face = 'happy'; T.paper = false;
        if (p.sl2) { p.sl2 = false; const s = scr(p); puff('paper', s.x, s.y - 50 * L.s, { s: rnd(6, 9), vx: rnd(-50, 50), vy: rnd(-230, -150), g: 190, vr: rnd(-7, 7), life: 2 }); if (i < 3) sfx('launch'); }
      }
    },
    prop: { y: -.62, draw(c) {
      c.translate(toX(0), toY(-.62)); c.scale(L.s, L.s); c.strokeStyle = '#8a5a2c'; c.lineWidth = 4; seg(c, -46, 0, -46, -50); seg(c, 46, 0, 46, -50);
      box(c, '#26233a', -61.5, -53.5, 123, 31, 5); box(c, '#fffdf5', -60, -52, 120, 28, 4); box(c, '#d3202f', -56, -48, 23, 20, 3);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 15px ' + FONT; c.fillStyle = '#fff'; c.fillText('祝', -44.5, -37.5); c.fillStyle = '#26233a'; c.fillText('卒業（未定）', 13, -37.5, 86);
      for (const k of [-1, 1]) for (let i = 0; i < 5; i++) ball(c, '#ff9cc8', k * 60 + Math.cos(i * TAU / 5) * 5, -52 + Math.sin(i * TAU / 5) * 5, 4);
    } } }
];
DUSK_LAW.forEach(l => { const r = RULES[l.c]; l.col = r.col; l.env = l.env || r.env; l.mus = Object.assign({}, r.mus, l.m); LOCAL.push(l); });

// ---------- 混色条例の追加 ----------
SPECIAL.push(
  { a: 3, b: 20, name: '馬とび', law: '跳ぶ前に、背中をゆずること。ゆずりすぎないこと。', words: ['どうぞ、背中を', 'お借りします', '低めで！', 'いま、頭ふんだ？', '交代しましょう'],
    act(p, dt, i) {
      const q = P[i ^ 1]; if (noMate(q)) { ACT[3](p, dt, i); return; }
      const t = clock / 1.15 + (i >> 1) * .3, k = Math.floor(t), f = t - k, cx = (p.hx + q.hx) / 2 * .8, cy = (p.hy + q.hy) / 2 * .85, dr = k & 1 ? 1 : -1; T.k = 24;
      if (((k >> 2) + i) & 1) { moveTo(p, cx, cy, .8, dt); p.dir = -dr; T.leg = 0; T.rot = 1.25; T.arm = .3; T.arm2 = .2; T.face = f > .3 && f < .7 ? 'wow' : 'shut'; p.sl2 = false; return; } // 馬
      const u = clamp((f - .22) / .6, 0, 1), d = Math.abs(p.x - cx) + Math.abs(p.y - cy); // とぶ人
      if (d > .3) { moveTo(p, cx - dr * .18, cy + .01, 1, dt); return; }
      p.x += (cx + dr * .18 * (u * 2 - 1) - p.x) * Math.min(1, dt * 18); p.y += (cy + .01 - p.y) * Math.min(1, dt * 12); p.dir = dr;
      T.z = Math.sin(u * Math.PI) * 48; T.arm = u > 0 && u < 1 ? .5 : 1.8; T.arm2 = -T.arm; T.leg = u > 0 && u < 1 ? 1.5 : .3; T.face = 'happy'; T.sy = u === 0 ? .8 : 1;
      if (u > 0 && u < 1) { if (!p.sl2) { p.sl2 = true; if (i < 4) sfx('hop'); } } else p.sl2 = false;
    } },
  { a: 9, b: 23, name: '巻きもどし', law: '締め切りの前日まで、もどること。原稿も白紙になる。', words: ['るてっども', '昨日だ！', '白紙にもどった', '朝ごはん、2回目', 'もどしすぎた'], env: { ambs: ['paper'] },
    act(p, dt) {
      go(p, .95, dt, true); if (Math.random() < dt * .6) retarget(p);
      T.leg = 1.6; T.paper = true; T.rot = -.24; T.arm = 1.5; T.arm2 = -1.4; T.face = 'wow'; T.jx = Math.sin(clock * 50 + p.seed * 9) * 1.3; T.z = Math.abs(Math.sin(p.ph)) * 5; T.k = 20;
      if (Math.random() < dt * .5) { const s = scr(p); puff('txt', s.x, s.y - 58 * L.s, { txt: '≪', s: rnd(17, 24), vx: -p.dir * 30, vy: -8, life: .7, col: '#9fe8ff' }); }
    } },
  { a: 13, b: 16, name: '食パン一斤', law: '食パンとみなす。すき間なく並ぶこと。8枚切り。', words: ['耳がいいです', '袋、しめて', 'はしっこは、いやだ', '6枚切りがよかった', 'ジャム派？'], env: { ambs: ['smoke'] },
    act(p, dt, i) {
      const n = Math.ceil(P.length / 8), c = i % 8, r = i >> 3, m = Math.min(8, P.length - r * 8), d = moveTo(p, (c - (m - 1) / 2) * .135, .05 + (r - (n - 1) / 2) * .42, .8, dt);
      if (d < .05) { p.dir = 1; T.leg = 0; const w = Math.sin(beat * Math.PI - c * .55); T.z = Math.max(0, w) * 11; T.rot = Math.max(0, Math.sin(clock * .9)) * .16; }
      T.sx = 1.16; T.sy = 1.3; T.arm = .2; T.arm2 = -.2; T.face = i % 3 ? 'happy' : 'shut'; T.k = 14;
    },
  },
  { a: 2, b: 10, name: 'ラップ対決', law: '注意は、韻をふんで言うこと。先に照れたら負け。', words: ['その靴ひも、ほどけてるかも', 'ねぐせ、くせ、くせもの', '前みて、右みて、おまえ見て', '確認、かくにん、一人前', 'ヘイ、値札！'], env: { disco: 1, dark: .3 },
    act(p, dt, i) {
      const d = pairUp(p, i, dt, .5, .17); T.k = 20; if (d >= .05) { T.leg = 1; if (d === 9) { T.leg = 0; T.arm = 1.8; } return; }
      T.leg = 0; const my = (beat / 4 + (i >> 1) * .25 | 0) % 2 === (i & 1), s = Math.sin(beat * TAU);
      if (my) { T.arm = 1.5 + s * .5; T.arm2 = 2.3; T.rot = .16 + s * .1; T.z = Math.abs(Math.sin(beat * Math.PI)) * 8; T.face = 'wow'; }
      else { T.arm = .9; T.arm2 = -.9; T.rot = Math.sin(beat * Math.PI) * .13; T.face = 'shut'; }
    } }
);

// ---------- しゃべる信号機 ----------
const posts = () => [[-.7, -.66, .78], [.7, -.66, .78], [-L.px, .96, 1], [L.px, .96, 1]]; // [横, 縦, 大きさ]。手前の2本は、車の顔にかぶらない高さに置く
const SG = { i: -1, say: '', sayT: 0, hop: 0, n: 0, last: '' };
const SG_SAY = ['本当は、3色がよかった', 'この色、名前ありました？', 'みなさん、まじめすぎます', '渡ったことは、ありません', '電球は、気分で変えています', '立ちっぱなしで40年です', 'となりの信号とは、仲よしです', '目が合いましたね', '見ないでください。照れます', '色のことは、指に聞いてください'];
function sigWords() {
  const o = SG_SAY.slice();
  if (cur === 24) return ['（休憩中です）', 'おやすみなさい', '電気代の節約です'];
  if (mixB >= 0) o.push('2色は、腰にきます', '混ぜるなと書いてあります', '2色は、腰にきます');
  if (blinking) o.push('寝不足です', 'まばたきが止まりません', 'まばたきが止まりません');
  if (auto) o.push('働きづめです', '曲に合わせるの、大変です');
  if (cur === 0) o.push('止めているのは、私です', '止まりすぎです、みなさん');
  if (cur === 4) o.push('緑です。青ではありません', 'やっと、ふつうの仕事です');
  if (dusk) o.push('西日がまぶしい');
  if (stage === 2) o.push('空気がないので、これは心の声です');
  if (stage === 3) o.push('防水では、ありません');
  return o;
}
function tapPost(x, y) {
  const q = posts(); let at = -1;
  q.forEach((o, i) => { const s = postS(o); if (Math.abs(toX(o[0]) - x) < 19 * s + 6 && Math.abs(toY(o[1]) - 70 * s - y) < 21 * s + 6) at = i; });
  if (at < 0) return false;
  SG.i = at; SG.hop = 1; SG.sayT = 2.6; SG.n++; LOG.sig++; sfx('sig', at);
  const near = P.filter(p => p.bug <= 0 && !p.held && !(req && req.p === p) && !(guide && guide.p === p) && Math.abs(p.x) < 1);
  if (SG.n % 4 === 3 && near.length) { SG.say = '守らなくても、いいんですよ？'; conv = { p: pick(near), txt: pick(['それは、できません', '聞かなかったことにします', '試しているのですか', 'ワ、ワナだ…']), t: 1.3, rule: cur, law: myL }; talkT = 3; }
  else { let w, n = 0; do { w = pick(sigWords()); } while (w === SG.last && ++n < 9); SG.say = w; }
  SG.last = SG.say; wishDo('sig'); return true;
}
// しゃべっている間だけ、ランプに目がつく
function sigFace(c, o) {
  const s = postS(o);
  c.save(); c.translate(toX(o[0]), toY(o[1]) - 70 * s); c.scale(s, s); const bl = SG.sayT % 1.1 < .1;
  for (const k of [-1, 1]) if (bl) { c.strokeStyle = '#26233a'; c.lineWidth = 1.8; seg(c, k * 3.8 - 2, -1, k * 3.8 + 2, -1); } else { ball(c, '#fff', k * 3.8, -1, 3.2); ball(c, '#26233a', k * 3.8, -.6, 1.5); }
  c.fillStyle = '#26233a'; c.beginPath(); c.ellipse(0, 4.6, 2.2, .6 + Math.abs(Math.sin(SG.sayT * 13)) * 1.6, 0, 0, TAU); c.fill(); c.restore();
}

// ---------- 投書の追加（ty:投書する住人 m:混色条例の番号） ----------
WISH.push(
  { t: 'もっと、かちこちになりたい', ty: 8, m: 0 }, { t: '目線の合う友だちがほしい', ty: 7, m: 1 }, { t: '桜を、来年まで待てない', ty: 2, m: 2 }, { t: 'とげごと、愛されたい', ty: 5, m: 3 },
  { t: '王さまの、前の王さまに会いたい', ty: 0, m: 4 }, { t: '巨大なパンに追われたい', ty: 12, m: 5 }, { t: 'みんなで転べば、こわくない', ty: 3, m: 6 }, { t: '故郷まで、打ち上げてほしい', ty: 10, m: 7 },
  { t: '走ってるのに、進みたくない', ty: 4, m: 8 }, { t: '青と緑の話に、決着をつけて', ty: 1, m: 9 }, { t: '期限がくる前に、海を見たい', ty: 9, m: 10 }, { t: '冬のあいだ、休火山になりたい', ty: 13, m: 11 },
  { t: 'だれかの背中を、跳びたい', ty: 1, m: 12 }, { t: '昨日の締め切りに、間にあいたい', ty: 0, m: 13 }, { t: 'きちんと8枚に、並びたい', ty: 9, m: 14 }, { t: '韻をふんで、注意されたい', ty: 6, m: 15 },
  { t: '早く夕方になってほしい', k: 'dusk', need: 7 }, { t: '信号機と、話してみてほしい', k: 'sig', need: 4 }
);
let toldMix = false;
// 投書の答えになる色（輪で光らせる）
const wishTips = () => !started || !req || req.t < 13 || req.hold > 0 ? [] : req.w.c !== undefined ? [req.w.c] : req.w.m !== undefined ? [SPECIAL[req.w.m].a, SPECIAL[req.w.m].b] : [];

// ---------- 町からの通知表（その回の遊び方で、肩書きと成績が決まる） ----------
const FINGER = [
  ['聞きすぎる神さま', 'お願いをかなえるのが早すぎて、住人が次の投書を考えるひまがありません。'],
  ['過保護なクレーン', '歩ける住人まで、つい運んでしまうタイプ。「足がなまった」との声が届いています。'],
  ['魔をさす専門家', 'つつくだけで、まじめな住人を虫に変えます。本人たちは、少し楽しそうです。'],
  ['住人の建築士', '住人を見ると、積みたくなるタイプ。耐震の基準は、まだありません。'],
  ['色のまぜ魔', '1色では満足できないタイプ。信号の説明書が、552ページになりました。'],
  ['落ちつきのない太陽', '色を変えるのが早すぎて、住人は準備運動だけで一日を終えています。'],
  ['運転席のない運転手', '車を見ると、鳴らすか、乗せるか。免許のことは、だれも聞けずにいます。'],
  ['屋上の不動産屋', '住人をどんどん屋上へ案内するタイプ。家賃は、気持ちで受けとっています。'],
  ['出張しがちな町長', '町ごとの条例に、やけにくわしいタイプ。自分の町の名前は、忘れました。'],
  ['信号機の話し相手', '信号機のぐちを聞くタイプ。信号機は、あなたにだけ敬語をやめたいそうです。'],
  ['ひとすじの職人', 'ほかの色には見向きもしないタイプ。住人は、もう体で覚えてしまいました。'],
  ['見守るだけの電柱', 'ほとんど手を出さないタイプ。町は平和ですが、少しさびしがっています。']
];
const CARD_SAY = ['指示が早くて助かります。変更は、もっと早い。', '学校の通知表より、いい紙です。', '指は、冷やさないようにね。', 'ワン（5点満点で、12点です）', '火加減もまかせたい。鍋は、もうあきらめた。', 'つまむ時、痛かったでしょう。すみません。', '評価ヲ計算中。答エハ、ダイタイ良イ。',
  '上から見ても、よい指でした。', 'あたたかい指でした。おかげで、少しとけました。', '持ち方がやさしい。くずれずに済みました。', '故郷の星にも、1本ほしい指です。', 'この通知表は、私が運びました。歩いて。', '衣ごしにも、やる気が伝わりました。', '何度か噴火しかけましたが、おおむね満足です。'];
function fingerType() {
  const G = LOG; let top = 4, tv = 0, tot = 0, kinds = 0;
  for (const n in G.tr) { tot += G.tr[n]; if (G.tr[n] > .3) kinds++; if (G.tr[n] > tv) { tv = G.tr[n]; top = +n; } }
  const s = [G.wish / 4, G.lift / 9, G.bug / 5, G.tower > 2 ? G.tower / 4 : 0, G.mix / 13, G.chg / 130, (G.ride * 1.5 + G.honk) / 6, G.roof / 3, G.locN / 3, G.sig / 6, tot > 20 && tv / tot > .55 ? 1.1 : 0, .3, G.mine / 3, G.exam / 2, G.line / 4, G.cam / 2.5];
  const i = s.indexOf(Math.max(...s)), t = FINGER[i];
  return { name: (i === 10 ? SHORT[top] || '消灯' : '') + t[0], d: t[1], top, kinds };
}
function mark(c, x, y, n) { // 花まる・まる・さんかく
  c.save(); c.translate(x, y); c.strokeStyle = '#d3202f'; c.lineWidth = 4.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  if (n > 1) { for (let a = 0; a < 11; a += .25) c.lineTo(Math.cos(a) * (2 + a * 1.25), Math.sin(a) * (2 + a * 1.25)); c.stroke(); c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, r = 21 + Math.abs(Math.sin(a * 3.5)) * 7; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
  else if (n) c.arc(0, 0, 18, 0, TAU); else { c.moveTo(0, -18); c.lineTo(19, 15); c.lineTo(-19, 15); c.closePath(); }
  c.stroke(); c.restore();
}
function makeCard(ty) {
  const o = document.createElement('canvas'), c = o.getContext('2d'), G = LOG, ink = '#26233a', f = fingerType(), r = RULES[f.top], F = (w, n) => { c.font = w + ' ' + n + 'px ' + FONT; };
  o.width = 900; o.height = 1200;
  c.fillStyle = '#fffdf5'; c.fillRect(0, 0, 900, 1200); c.strokeStyle = ink; c.lineWidth = 8; c.strokeRect(18, 18, 864, 1164);
  c.fillStyle = ink; c.fillRect(18, 18, 864, 88); c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillStyle = '#fff'; F(900, 44); c.fillText('信号がかり 通知表', 50, 64); F(700, 25); c.textAlign = 'right'; c.fillText(STAGES[stage].name + ' 発行', 852, 66); c.textAlign = 'left';
  c.fillStyle = '#6d6884'; F(800, 28); c.fillText('空の指さん、あなたは', 54, 146);
  c.fillStyle = ink; F(900, 70); c.fillText(f.name, 50, 208, 800);
  F(700, 30); wrapText(c, f.d, 790).slice(0, 3).forEach((l, i) => c.fillText(l, 54, 278 + i * 44));
  // 色にたとえる
  box(c, '#f1ead8', 46, 384, 808, 138, 18); ball(c, ink, 124, 453, 51); ball(c, r.col, 124, 453, 44);
  c.fillStyle = '#6d6884'; F(800, 23); c.fillText('信号の色でいうと', 200, 412); c.fillStyle = ink; F(900, 42); c.fillText(r.name, 200, 454, 630); F(700, 23); c.fillText(r.law, 200, 496, 636);
  // 成績
  const lv = (v, a, b) => v >= b ? 2 : v >= a ? 1 : 0;
  const row = [['信号を、よく変える', lv(G.chg, 10, 40)], ['変な色にも、ひるまない', lv(f.kinds, 5, 13)], ['住人の願いをきく', lv(G.wish, 1, 4)], ['住人を、ていねいに運ぶ', G.lift ? (G.bug > G.lift + 2 ? 0 : 2) : 1], ['住人を、まっすぐ積む', lv(G.tower, 2, 4)]];
  row.forEach((q, i) => {
    const y = 562 + i * 66; F(800, 30); c.fillStyle = ink; c.textAlign = 'left'; c.fillText(q[0], 60, y, 430);
    F(700, 24); c.fillStyle = '#6d6884'; c.fillText(['がんばりましょう', 'ふつう', 'たいへんよい'][q[1]], 540, y); mark(c, 806, y, q[1]);
    c.fillStyle = '#ddd4bf'; c.fillRect(54, y + 32, 792, 2);
  });
  // 住人代表のひとこと
  c.save(); c.translate(132, 1108); c.scale(2.9, 2.9); drawFigure(c, Object.assign({}, T0, { type: ty, skin: ty % 4, tint: ty % 6, seed: .3, ph: 0, blink: 1, look: 0, face: 'happy', arm: 2.5 })); c.restore(); c.globalAlpha = 1;
  box(c, ink, 226, 904, 446, 168, 22); box(c, '#fff', 231, 909, 436, 158, 18); poly(c, ink, [230, 970, 230, 1008, 200, 994]); poly(c, '#fff', [234, 976, 234, 1002, 211, 992]);
  c.fillStyle = ink; c.textAlign = 'left'; F(800, 29); const ls = wrapText(c, CARD_SAY[ty], 396).slice(0, 3); ls.forEach((l, i) => c.fillText(l, 252, 989 + (i - (ls.length - 1) / 2) * 42));
  c.fillStyle = '#6d6884'; F(700, 24); c.fillText('住人代表：' + TYPE_NAMES[ty], 236, 1098);
  // ハンコ
  c.save(); c.translate(768, 992); c.rotate(-.16); c.strokeStyle = c.fillStyle = '#d3202f'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 78, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 69, 0, TAU); c.stroke();
  c.textAlign = 'center'; F(900, 27); ['たいへん', 'よく守らせ', 'ました'].forEach((l, i) => c.fillText(l, 0, (i - 1) * 34, 126)); c.restore();
  c.fillStyle = ink; c.textAlign = 'left'; F(900, 28); c.fillText('守りすぎる交差点', 54, 1148); c.textAlign = 'right'; F(700, 22); c.fillText('あすも、変な色でお願いします', 846, 1148);
  return o.toDataURL('image/png');
}
let mailT = 80, mailV = 0, cardTy = -1; // mailT：届くまでの秒数 ／ mailV：お届けのボタンを、出しておく残り秒数
function openCard() {
  try {
    let t, n = 0; do { t = pick(P).type; } while (t === cardTy && ++n < 12); cardTy = t;
    const url = makeCard(t); shot = { card: true, url, news: false };
    showShot(url); $('photo').hidden = false; $('mail').hidden = true; mailT = 150; sfx('stamp');
  } catch (e) { toast('通知表を書きまちがえた。もう一度どうぞ'); }
}

// 毎フレームの更新（main.js から呼ばれる）
function updMore(dt, open) {
  if (fadeT > 0) fadeT = Math.max(0, fadeT - dt * 1.7);
  duskK += ((dusk ? 1 : 0) - duskK) * (1 - Math.exp(-dt * 3));
  if (SUN.sayT > 0) SUN.sayT -= dt;
  if (SG.sayT > 0) SG.sayT -= dt;
  if (SG.hop > 0) SG.hop = Math.max(0, SG.hop - dt * 2.8);
  if (!started || !open) return;
  LOG.t += dt;
  if (!$('mail').hidden) { if ((mailV -= dt) <= 0) { $('mail').hidden = true; mailT = 150; } } // 押されないまま、町の手前をふさぎつづけない（通知表は、法規集からも開ける）
  else if (mailT > 0 && !CO.on && (mailT -= dt) <= 0) { $('mail').hidden = false; mailV = 20; sfx('bell'); }
}
