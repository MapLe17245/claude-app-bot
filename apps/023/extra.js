'use strict';
// ===== 走る車・屋根のぼり・とくべつ通行者・海の底・住人の紹介・号外新聞 =====

// 今日のできごと（新聞のネタ）。保存はしない
const LOG = { t: 0, tr: {}, chg: 0, lift: 0, bug: 0, ride: 0, roof: 0, honk: 0, mix: 0, tower: 0, vis: '', no: 0, wish: 0, loc: '', locN: 0, dusk: 0, sig: 0, mine: 0, mineN: '', mineT: '', exam: 0, examS: 0, line: 0, lineN: '' };

// ---------- 乗りもの ----------
// top:屋根の高さ ex,ey:ヘッドライト（目）の位置 nw:車輪なし b:車体の絵
const VEH = [
  { n: '車', top: 45, ex: 31, ey: -20 },
  { n: 'のんびりバス', top: 52, ex: 34, ey: -20 },
  { n: 'おでん屋台', top: 61, ex: 31, ey: -18, say: ['大根、しみてます', 'たまご、残り1こ'], b(c) {
    c.strokeStyle = '#6b4636'; c.lineWidth = 3; seg(c, -34, -30, -34, -54); seg(c, 34, -30, 34, -54);
    box(c, '#a5613a', -39, -32, 78, 25, 4); box(c, '#c98a4d', -42, -35, 84, 6, 2);
    poly(c, '#d9342f', [-46, -51, 46, -51, 38, -62, -38, -62]);
    for (let i = 0; i < 5; i++) box(c, i % 2 ? '#fffdf5' : '#d9342f', -33 + i * 13.2, -52, 12.6, 9, 1);
    ball(c, '#f3e6c8', -18, -38, 4.5); box(c, '#d9a15a', -10, -42, 8, 7, 1); poly(c, '#b9b6c9', [2, -35, 11, -35, 6.5, -43]);
  } },
  { n: 'お風呂カー', top: 35, ex: 33, ey: -20, say: ['いい湯です', '42度です'], b(c) {
    c.strokeStyle = '#8f98ad'; c.lineWidth = 3; seg(c, -36, -30, -36, -62); seg(c, -36, -62, -22, -62); poly(c, '#8f98ad', [-27, -61, -17, -61, -14, -55, -30, -55]);
    box(c, '#f4f7fb', -43, -36, 86, 29, 13); oval(c, '#7fd3f0', 0, -34, 37, 5);
    ball(c, '#ffd640', 14, -38, 5); ball(c, '#ffd640', 18, -44, 3.6); poly(c, '#ff8a1f', [21, -45, 26, -43.5, 21, -42]);
    ball(c, '#fff', -14, -37, 4); ball(c, '#fff', -8, -38, 5); ball(c, '#fff', -2, -36, 3.4);
  } },
  { n: 'ソフトクリーム車', top: 58, ex: 31, ey: -18, say: ['とける前に、青に', 'バニラだけです'], b(c) {
    box(c, '#ffd0e4', -41, -36, 82, 29, 9); box(c, '#d8f4ff', 8, -32, 14, 13, 3); box(c, '#e6ab6c', -30, -41, 44, 7, 3);
    oval(c, '#fffaf0', -8, -45, 21, 7); oval(c, '#fff3df', -8, -53, 15, 6.5); oval(c, '#fffaf0', -8, -60, 9, 5.5); poly(c, '#fffaf0', [-14, -62, -5, -73, -2, -61]);
  } },
  { n: '芝生トラック', top: 34, ex: 32, ey: -19, say: ['芝生に入らないで', '毎朝、刈ってます'], b(c) {
    box(c, '#7b9cf0', 10, -46, 31, 39, 7); box(c, '#d8f4ff', 21, -41, 15, 13, 3);
    box(c, '#8a5a2c', -43, -27, 55, 20, 3); box(c, '#69bd5c', -43, -34, 55, 9, 4);
    box(c, '#6b4636', -35, -48, 4, 15, 1); ball(c, '#4aa35c', -33, -53, 9); ball(c, '#ff5b5b', -30, -51, 2); ball(c, '#ff5b5b', -37, -56, 2);
    ball(c, '#ffd640', -14, -36, 2.4); ball(c, '#fff', -4, -36, 2.4);
  } },
  { n: 'スリッパ', top: 20, ex: 34, ey: -21, say: ['片方だけです', 'もう片方、知りません？'], b(c) {
    box(c, '#39508f', -45, -15, 90, 9, 5); box(c, '#f3e6c8', -43, -19, 60, 6, 3);
    c.fillStyle = '#5a7fd0'; c.beginPath(); c.moveTo(-4, -14); c.bezierCurveTo(-2, -46, 42, -44, 45, -14); c.fill();
    for (let i = 0; i < 5; i++) ball(c, '#ffb7d8', 14 + Math.cos(i * TAU / 5) * 4, -28 + Math.sin(i * TAU / 5) * 4, 3); ball(c, '#ffd640', 14, -28, 2.6);
  } },
  { n: '月面車', top: 28, ex: 33, ey: -19, say: ['時速8キロです', '地球は右折です'], b(c) {
    box(c, '#d9dbe6', -42, -26, 84, 15, 5); box(c, '#ffb52e', -42, -18, 84, 4, 1);
    c.strokeStyle = '#8f98ad'; c.lineWidth = 3; seg(c, -30, -26, -30, -54); c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(-30, -56, 13, .3, Math.PI + .3); c.fill(); ball(c, '#ff5b5b', -25, -64, 2.6);
    box(c, '#8f6be0', -6, -42, 6, 17, 2); box(c, '#8f6be0', -6, -31, 20, 6, 2);
  } },
  { n: '潜水艦', top: 60, ex: 34, ey: -29, nw: 1, say: ['もう潜ってます', '浮上のしかた、忘れた'], b(c) {
    const s = Math.sin(clock * 14) * 9;
    c.strokeStyle = '#8f98ad'; c.lineWidth = 4; seg(c, -50, -28 - s, -50, -28 + s); c.lineWidth = 3; seg(c, 4, -56, 4, -70); seg(c, 4, -70, 13, -70);
    box(c, '#e8729d', -12, -60, 25, 18, 6); poly(c, '#e8729d', [-34, -38, -50, -48, -48, -20, -34, -20]); oval(c, '#ff8fb4', 0, -28, 46, 20);
    [-20, -2, 16].forEach(x => { ball(c, '#fffdf5', x, -30, 7); ball(c, '#7fd3f0', x, -30, 4.8); });
  } }
];
const VTALL = [45, 52, 62, 64, 74, 63, 38, 70, 72]; // 絵のてっぺんの高さ（煙突やクリームもふくむ）。吹き出しは、この上に出す。VEH と同じ順番
function nextKind() {
  const pool = [0, 1, 2, 3, 4, 5, 6].concat(stage === 2 ? [7, 7, 7] : stage === 3 ? [8, 8, 8] : []);
  return pick(pool.filter(n => CARS.every(k => k.kind !== n)));
}
function townCars() { CARS[0].kind = stage === 2 ? 7 : stage === 3 ? 8 : 0; if (CARS[1].kind > 6) CARS[1].kind = 1; }

const ruleSet = () => mixB >= 0 ? [cur, mixB] : [cur];
// 待つ場所。せまい画面でも、車体がまるごと入る位置にする
const carHome = k => -k.dir * Math.min(L.car || .97,(W / 2 - 50 * sizeAt(k.y) * Math.max(1, k.sx) - 2) / L.rx);
// run: 0=待っている 1=渡っている 2=次の車が入ってくる
function driveCar(k, dt) {
  if (!k.run) { k.x = carHome(k); return; }
  const edge = W / 2 / L.rx + .42, home = carHome(k), rs = ruleSet(); let sp = .62;
  if (rs.includes(23)) sp = 1.2; if (rs.includes(8)) sp = .32; if (rs.includes(17)) sp = .42; if (rs.includes(20)) sp = .2;
  if (k.run === 2) {
    const left = (home - k.x) * k.dir; sp = Math.min(sp, .07 + left * 1.7);
    if (left < .015) { k.x = home; k.run = 0; k.v = 0; getOff(k); return; }
  }
  k.v += (sp - k.v) * (1 - Math.exp(-dt * 3.2)); k.x += k.dir * k.v * dt;
  if (k.run === 1 && k.x * k.dir > edge) { k.kind = nextKind(); k.x = -k.dir * edge; k.run = 2; k.rot = 0; k.sayT = 0; }
}
let carT = 4;
function autoCar(dt) {
  carT -= dt; if (carT > 0) return;
  if (orderOn() || calledWho() || (cur === 11 && mixB < 0 && !locR && !lineOn())) { carT = 1.5; return; } // べに色の列や、号令の整列、案内で指ししめしている人の所に、車が割りこまない（タップすれば走る）
  carT = rnd(8, 14);
  const k = pick(CARS.filter(q => !q.run)); if (!k) return;
  if (cur === 20) { k.say = 'お先にどうぞ'; k.sayT = 1.8; } else k.run = 1;
}
// 車が来たら、みんな行儀よく飛びこえる
function dodge(p, i) {
  for (const k of CARS) if (k.run && Math.abs(p.y - k.y) < .16) {
    const d = (p.x - k.x) * k.dir;
    if (d > -.3 && d < .42) {
      T.z += 72 / STAGES[stage].grav; T.face = 'wow'; T.arm = 2.7; T.arm2 = -2.7; T.k = Math.max(T.k, 15);
      if (!p.jp) { p.jp = true; if (i % 3 === 0) sfx('hop'); } return;
    }
  }
  p.jp = false;
}

// ---------- 車や屋根に乗る ----------
function board(p, k) {
  p.slot = [0, -1, 1][P.filter(q => q.ride === k).length % 3];
  p.ride = k; p.uv = p.tvx = p.tvy = 0; p.roofT = 0; LOG.ride++;
  if (!k.run) k.run = 1; k.hop = 1; sfx('honk');
  say(p, frozen() ? '赤なので、待ちます' : pick(['駅まで', '乗りました', '運賃は？', 'まっすぐお願いします']), 1.8); wishDo('ride', p);
}
function getOff(k) {
  for (const p of P) if (p.ride === k) { hopOff(p, k.dir * .38, k.y > 0 ? .55 : -.45); say(p, pick(['町をひとまわりした', '車、かわってた', '元の場所だ', 'お世話になりました']), 2); }
}
function hopOff(p, vx, vy) { p.ride = null; p.on = null; p.roofT = 0; p.uv = 190; p.tvx = vx; p.tvy = vy; p.bn = 2; p.cd = 1.4; p.up = Math.max(1, p.up); }
function onRoof(p, s) {
  p.ride = null; p.uv = p.tvx = p.tvy = 0; p.y = -.98; p.up = (toY(p.y) - s.top) / L.s; p.roofT = 6.5; LOG.roof++;
  p.sy = .62; p.sx = 1.35; sfx('land'); say(p, pick(['見晴らしがいい', '住所が変わった', 'ここでも守ります', s.nm + 'の上です']), 2); wishDo('roof', p);
}
const shopAt = (x, pad) => SHOPS.find(s => x > s.x - pad && x < s.x + s.w + pad);
// 指をはなした場所が車か建物なら、そのまま乗せる
const carAt = (x, y) => CARS.find(k => { const gy = toY(k.y) - k.z * L.s; return Math.abs(toX(k.x) - x) < 50 * L.s && y < gy + 4 && y > gy - (VEH[k.kind].top + 42) * L.s; });
const headAt = p => findStack(p, toX(p.x), toY(p.y) - p.up * L.s, 27 * L.s, 32 * L.s);
const roofAt = (p, y) => { if (y >= L.hz - 2) return null; const s = shopAt(toX(p.x), 0); return s && y > s.top - 46 * L.s ? s : null; };
function landOn(p, x, y) {
  const k = carAt(x, y); if (k) { board(p, k); return true; }
  const q = headAt(p); if (q) { stackOn(p, topOf(q)); return true; }
  const s = roofAt(p, y); if (s) { onRoof(p, s); return true; }
  return false;
}
// つまんでいる間、いま指をはなすと乗る場所（車・頭・屋上）を、黄色い線と矢印で示す
function landHint(c) {
  if (!grab || !grab.moved || EX.on || cheese > 0) return;
  const p = grab.p, k = carAt(grab.x, grab.y), q = k ? null : headAt(p), s = k || q ? null : roofAt(p, grab.y), o = k || q || s; let x, y, w;
  if (!o) { grab.at = null; return; }
  if (k) { x = toX(k.x); y = toY(k.y) - k.z * L.s - VEH[k.kind].top * sizeAt(k.y) * k.sy; w = 34 * L.s; }
  else if (q) { const t = topOf(q), u = headUp(t); x = toX(t.x) + u.dx; y = toY(t.y) - u.up * L.s; w = 13 * L.s; }
  else { x = s.x + s.w / 2 - 1.5; y = s.top; w = s.w / 2 - 6; }
  if (grab.at !== o) { grab.at = o; sfx('ui'); }
  const b = Math.abs(Math.sin(performance.now() / 170)), z = clamp(L.s, .8, 1.4);
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#26233a'; c.lineWidth = 8 * z; seg(c, x - w, y, x + w, y); c.strokeStyle = '#ffd21a'; c.lineWidth = 4.5 * z; seg(c, x - w, y, x + w, y);
  for (const e of [-1, 1]) { const ax = x + e * (w + 13 * z), ay = y - (3 + b * 5) * z; poly(c, '#26233a', [ax - 9 * z, ay - 9 * z, ax + 9 * z, ay - 9 * z, ax, ay + 5 * z]); poly(c, '#ffd21a', [ax - 5.5 * z, ay - 7 * z, ax + 5.5 * z, ay - 7 * z, ax, ay + 2 * z]); }
  c.restore();
}
// 投げられて落ちてくる途中で、車や屋根に着地する
function catchFall(p, f0) {
  if (p.uv > 0 || p.cd > 0) return false;
  const f1 = toY(p.y) - p.up * L.s, x = toX(p.x);
  for (const k of CARS) { const top = toY(k.y) - k.z * L.s - VEH[k.kind].top * sizeAt(k.y); if (Math.abs(x - toX(k.x)) < 40 * L.s && Math.abs(p.y - k.y) < .3 && f0 <= top + 6 && f1 >= top - 2) { board(p, k); return true; } }
  if (tryStack(p, x, f1, 16 * L.s, 13 * L.s)) return true;
  if (p.y < -.85) { const s = shopAt(x, -4); if (s && f0 <= s.top + 2 && f1 >= s.top) { onRoof(p, s); return true; } }
  return false;
}
function aboard(p, i, dt) {
  const stop = frozen(), k = p.ride;
  if (p.bug > 0) { p.bug -= dt; p.ph += dt * 9; }
  if (!stop) {
    p.ph += dt * 6; T.face = 'happy'; if (k) T.sit = 1;
    for (const r of ruleSet()) if (r < 24) MOD[r](p, dt, i); // 乗っていても、その場で守る
    T.z = Math.min(T.z, 26); ease(p, dt);
  }
  if (k) {
    p.x = k.x + p.slot * 21 * L.s / L.rx; p.y = k.y + .03;
    p.up = k.z + Math.sin(k.hop * Math.PI) * 14 + VEH[k.kind].top * k.sy * (1 + k.y * .15) + .03 * L.ry / L.s;
  } else if (!stop) {
    p.roofT -= dt;
    if (p.roofT <= 0) { hopOff(p, 0, .5); say(p, 'おります', 1.2); }
  }
}

// ---------- 肩車（住人の頭に住人を乗せる。何段でも積める） ----------
let towerBest = 0, seal = null, cheese = 0; // seal：町のまんなかに押すハンコ ／ cheese：撮影までの残り秒数
const above = p => P.find(q => q.on === p);
const isUnder = (q, p) => { for (let a = q, n = 0; a && n < 40; a = a.on, n++) if (a === p) return true; return false; }; // q は p の上に積まれているか
const topOf = p => { let q = p; for (let a, n = 0; (a = above(q)) && n < 40; n++) q = a; return q; };
// 頭のてっぺんの位置。体のかたむきにも合わせる
function headUp(q) {
  const b = (1 + q.y * .15) * q.sc, h = -FIG[q.type].hd - 22 + 16 * q.grow, lie = Math.abs(q.rot) > 1.1;
  return { dx: lie ? 0 : Math.sin(q.rot) * q.dir * (q.flip ? -1 : 1) * h * b * L.s, up: q.z + q.up + (lie ? 30 : 20 + Math.cos(q.rot) * h) * b * q.sy };
}
function findStack(p, x, fy, rx, ry) { // 足もとが (x, fy) の時に、乗れる頭の持ち主（いなければ null）
  let best = null, bd = 1;
  for (const q of P) {
    if (q === p || q.held || q.bug > 0 || q.tuck > .5 || isUnder(q, p)) continue;
    const u = headUp(q), d = Math.hypot((toX(q.x) + u.dx - x) / rx, (toY(q.y) - u.up * L.s - fy) / ry);
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}
function tryStack(p, x, fy, rx, ry) {
  const q = findStack(p, x, fy, rx, ry); if (!q) return false;
  stackOn(p, topOf(q)); return true;
}
function stackOn(p, q) {
  p.on = q; p.ride = null; p.roofT = 0; p.uv = p.tvx = p.tvy = 0; p.bn = 0;
  const soft = !frozen(); if (soft) { p.sy = .6; p.sx = 1.35; } // 赤の間は形がもどらないので、つぶさない
  let n = 1, base = p; while (base.on && n < 40) { base = base.on; if (soft) base.sy *= .8; n++; }
  for (let a = above(p); a && n < 40; a = above(a)) n++;
  LOG.tower = Math.max(LOG.tower, n);
  const s = scr(p); burst('star', s.x, s.y, 6, ['#ffd640', '#fff']); sfx('stack', n);
  say(p, pick(['お邪魔します', '信号がよく見える', '重くないですか', '下は見ません', 'いい高さです']), 1.8);
  if (n > 3) say(base, pick(['重い…', '何人いるの', '信号、見えない', 'そろそろ、ひざが']), 2);
  for (let i = toasts.length - 1; i >= 0; i--) if (toasts[i].startsWith('肩車')) toasts.splice(i, 1);
  if (n > towerBest) {
    towerBest = n; save();
    toast(n === 2 ? '肩車、成立。もっと積める' : '肩車' + n + '段。町の新記録');
    if (n > 2) seal = { t: 0, txt: n + '段' };
  } else if (n > 2) toast('肩車' + n + '段（最高は' + towerBest + '段）');
  wishDo('stack', p);
}
function piggy(p, i, dt) {
  const q = p.on, stop = frozen(), u = headUp(q), tx = q.x + u.dx / L.rx, lag = (tx - p.x) * L.rx / L.s;
  if (p.bug > 0) p.bug -= dt;
  if (Math.abs(lag) > 200) p.x = tx; // 車ごと画面の反対がわへ移ったとき
  else if (q.bug > 0 || q.tuck > .5 || Math.abs(lag) > 36) { // 下が虫になる・転がる・急にゆれると、くずれる
    hopOff(p, clamp(lag * .02, -.7, .7) || rnd(-.5, .5), rnd(.05, .4)); say(p, pick(['くずれる！', 'おっとっと', '解散！']), 1.4); sfx('slip'); return;
  }
  if (!stop) {
    p.ph += dt * 5; T.face = 'happy';
    for (const r of ruleSet()) if (r < 24) MOD[r](p, dt, i); // 上でも、色はちゃんと守る
    if (seal || cheese > 0) T.arm = 2.55;
    T.spin = 0; T.z = Math.min(T.z, 7); T.rot = clamp(T.rot, -.3, .3); ease(p, dt);
  }
  p.x += (tx - p.x) * (1 - Math.exp(-dt * 15)); p.y = q.y + .002; p.dir = q.dir;
  p.up = Math.max(.1, p.up + (u.up - p.up) * (1 - Math.exp(-dt * 26)));
}

// ---------- 住人どうしのかけあい ----------
const DUO = [
  [0, 1, 'ネクタイ曲がってるよ', '君の帽子もだよ'], [0, 2, '席、どうぞ', 'ここ、道だよ'], [0, 3, 'いいな、会社なくて', 'ワン（ある）'], [0, 11, '書類、まだ来ない', 'いま、歩いてます'],
  [1, 7, '上の天気は？', 'だいたい信号'], [1, 9, 'さわっていい？', 'くずれます'], [1, 13, 'いつ噴火するの？', '給食のあと'], [1, 11, '切手、これでいい？', 'それはシール'],
  [2, 8, '寒くないかい', '暑いです'], [2, 6, '機械は苦手でね', 'ワタシモ、人ガ少シ'], [2, 10, 'どこから来たの', '3丁目の、ずっと上'],
  [3, 5, '（においをかぐ）', '刺さりましたね？'], [3, 11, '（見つめている）', 'そこは、だめです'], [3, 12, '（よだれ）', 'その目は何'],
  [4, 12, '注文、入ったよ', '聞こえません'], [4, 9, '今夜、あいてる？', '冷ややっこなら結構'], [4, 13, '火力、貸して', '弱火は無理です'],
  [5, 8, '握手しよう', '針と枝で？'], [5, 9, 'となり、いいですか', '3歩はなれて'], [6, 10, '言語ヲ解析中', '日本語です'], [6, 0, '残業ヲ検出', '見なかったことに'],
  [7, 8, '鼻、上から見えるよ', 'にんじんです'], [7, 11, '口、ずいぶん下だね', 'そちらが上すぎます'], [8, 13, '近くないですか', 'こちらも気まずい'],
  [9, 12, '衣、いいなあ', '重いよ、これ'], [10, 11, 'これは何の建物？', '私です'],
  [0, 4, '日替わり、まだある？', 'あるけど、昨日のです'], [0, 7, '電車、見える？', 'いま出ました'], [0, 10, '名刺です', 'おいしそうですね'], [1, 3, 'お手！', 'いま、横断中'],
  [1, 5, '握っていい？', 'おすすめしません'], [1, 12, '給食で会ったよね', '兄です'], [2, 1, '大きくなったねえ', '昨日も会ったよ'], [2, 12, '揚げたてかい', '今朝です'],
  [3, 9, '（なめる）', '味見しましたね？'], [3, 7, 'ワン（高い）', 'よく言われます'], [4, 8, '冷蔵庫、貸して', '私は家電ではない'], [5, 13, '乾燥、平気？', '得意です'],
  [6, 9, '硬度ヲ測定…ゼロ', '木綿なのに'], [6, 8, '室温ヲ上ゲマスカ', 'やめて'], [7, 10, '上空、混んでる？', 'ＵＦＯが3台'], [9, 13, '麻婆の話、していい？', '熱くなりますよ'],
  [10, 12, 'それは触角ですか', 'しっぽです'], [11, 13, '手紙、燃えない？', '速達だけ、気をつけて']
];
const RDUO = [null, ['どう止まるの？', '壁です'], ['注意が多すぎる！', 'その言い方に注意！'], ['着地、見てた？', '跳んでて見てない'], ['青だね', '緑だよね'], ['王さま、昨日は経理', 'いまも経理だ'],
  ['水、ないよね', '言うと沈むよ'], ['渡る？', 'まず、青とは？'], ['起きてる？', '寝てる'], ['どこ向かってるの', '家が遠ざかってる'], ['振りつけ、合ってる？', '全員まちがってる'], ['先頭、だれ？', '君のうしろ'],
  ['好きです', '信号が変わるまでなら'], ['こげてない？', 'これは焼き目'], ['皮、どこ？', '心の中'], ['何の花？', '咲いてから考える'], ['押した？', '押された'], ['声、ちいさいね', '君もね'],
  ['降りられる？', '考えてなかった'], ['なんで泣いてるの', '君が泣くから'], ['どうぞ', 'いえ、どうぞ'], ['どなた？', '布です'], ['桜は？', '来年までに'], ['何ページ書いた？', '表紙の色を決めた'], ['影、元気かな', '楽しそうだったよ']];
let conv = null, lastDuo = null;
function chat(free, stop) {
  if (lineOn() && Math.random() < .5) { // 白線の上を渡っているとき
    const o = free.filter(p => !p.on && !p.ride && !(p.roofT > 0) && !(myL && p.type === myL.t)); if (o.length) { say(pick(o), pick(lineWords(stop)), 2.1); return; }
  }
  if (myL && Math.random() < .4) { // 自作の条文の間は、例外の人とほかの人の会話がはさまる
    const ok = p => !p.on && !p.ride && !(p.roofT > 0), q = free.find(p => p.type === myL.t && ok(p)), o = pick(free.filter(p => p.type !== myL.t && ok(p)));
    if (q && o) { const d = EXC[myL.x].d; say(o, d[0], 2.7); conv = { p: q, txt: d[1], t: 1.2, rule: cur, law: myL }; return; }
  }
  if (!stop && mixB < 0 && free.length > 1 && Math.random() < .45) {
    // 近くにいて、横には体1つ分より離れている2人（たてに並ぶ2人だと、吹き出しが積み重なって、どちらの言葉か分からなくなる）
    const near = (a, b) => a !== b && Math.hypot(a.x - b.x, a.y - b.y) < .85 && Math.abs(a.x - b.x) * L.rx > 40 * L.s; let a = null, b = null, l = null;
    if (!locR && RDUO[cur] && RDUO[cur] !== lastDuo && Math.random() < .45) { a = pick(free); b = free.find(p => near(a, p)); l = RDUO[cur]; }
    if (!b) {
      const ok = [];
      for (const d of DUO) if (d !== lastDuo) { const p = free.find(o => o.type === d[0]), q = p && free.find(o => o.type === d[1] && near(p, o)); if (q) ok.push([p, q, d]); }
      if (ok.length) [a, b, l] = pick(ok);
    }
    if (b) { lastDuo = l; say(a, l[l.length - 2], 2.7); conv = { p: b, txt: l[l.length - 1], t: 1.2, rule: cur }; return; }
  }
  const p = pick(free), hi = highWords(p), ex = excWords(p);
  if (ex && !p.on && !p.ride) { say(p, pick(ex), 2.1); return; }
  if (hi && !stop && Math.random() < .6) { say(p, pick(hi), 2.1); return; }
  if (beniLoop() && !p.on && !p.ride && Math.random() < .5) { say(p, pick(LOOP_SAY), 2.3); return; }
  say(p, pick(!stop && !mixSp && Math.random() < .22 ? TYPE_INFO[p.type].w : nowRule().words), rnd(1.6, 2.3));
}

// ---------- とくべつ通行者 ----------
const feet = (c, xs, col, len, t) => { c.strokeStyle = col; c.lineWidth = 4.5; c.lineCap = 'round'; xs.forEach((x, i) => { const s = Math.sin(t * 8 + i * 2.2); seg(c, x, -len, x + s * 4, -2 - Math.max(0, Math.cos(t * 8 + i * 2.2)) * 3); }); };
function duck(c, x, s, col, t) {
  c.save(); c.translate(x, -Math.abs(Math.sin(t * 8 + x)) * 3); c.scale(s, s);
  c.strokeStyle = '#f08a2c'; c.lineWidth = 2.6; const w = Math.sin(t * 8 + x) * 4; seg(c, -4, -7, -4 + w, 0); seg(c, 3, -7, 3 - w, 0);
  poly(c, col, [-11, -18, -21, -23, -9, -8]); oval(c, col, -2, -14, 14, 9); ball(c, col, 9, -26, 7.5); poly(c, '#f08a2c', [15, -29, 24, -25, 15, -22]); ball(c, '#26233a', 11, -28, 1.7); c.restore();
}
const VIS = [
  { n: 'カルガモ一家', w: 70, h: 44, sp: .2, d: '横断歴、親子で8代。いちばん後ろの子は、よく遅れる。', say: ['ガア', '順番に渡っています', 'ひとり多い気がする'], b(c, t) { duck(c, 46, 1.25, '#b98a5a', t); [12, -12, -36, -62].forEach(x => duck(c, x, .66, '#ffd95a', t)); } },
  { n: '持ち家カタツムリ', w: 54, h: 70, sp: .12, d: '家つきで通行する。住宅ローンは、あと300年。', say: ['急いでいます', '家賃はゼロです', '庭つきがよかった'], b(c, t) {
    const s = Math.sin(t * 3) * 3; box(c, '#e8c79a', -50 - s, -13, 98 + s * 2, 13, 6.5); box(c, '#e8c79a', 32 + s, -40, 14, 34, 7);
    c.strokeStyle = '#e8c79a'; c.lineWidth = 3; seg(c, 36 + s, -38, 33 + s, -54); seg(c, 43 + s, -38, 47 + s, -53); ball(c, '#26233a', 33 + s, -55, 3); ball(c, '#26233a', 47 + s, -54, 3);
    ball(c, '#c9794a', -8, -36, 29); c.strokeStyle = '#8f4d2c'; c.lineWidth = 3; c.beginPath(); for (let a = 0; a < 13; a += .3) { const r = 1 + a * 2.05; c.lineTo(-8 + Math.cos(a) * r, -36 + Math.sin(a) * r); } c.stroke();
    box(c, '#6b4636', -4, -27, 12, 18, 3); ball(c, '#ffd640', 5, -18, 1.5); box(c, '#fff3a8', -27, -44, 12, 11, 2); box(c, '#d9342f', -20, -74, 8, 14, 1); } },
  { n: 'とても長いネコ', w: 124, h: 62, sp: .3, d: '通りすぎるまで目をはなさないこと。まんなかの足は、飾り。', say: ['にゃ', 'うしろは、まだ家です', 'しっぽ踏まないで'], b(c, t) {
    c.strokeStyle = '#f6efe4'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-112, -28); c.quadraticCurveTo(-130, -36, -122 + Math.sin(t * 3) * 6, -62); c.stroke();
    feet(c, [-104, -90, -56, -42, -8, 6, 40, 54, 78, 90], '#e9dfd0', 14, t); box(c, '#f6efe4', -118, -40, 216, 28, 14);
    box(c, '#f0a04b', -92, -40, 38, 15, 7); box(c, '#5c5262', -26, -40, 44, 13, 6); box(c, '#f0a04b', 42, -40, 26, 14, 6);
    poly(c, '#f0a04b', [86, -56, 88, -72, 100, -61]); poly(c, '#5c5262', [105, -61, 117, -71, 118, -55]); ball(c, '#f6efe4', 102, -46, 17);
    c.save(); c.translate(102, 0); drawFace(c, 'happy', -46); c.restore(); } },
  { n: 'シマウマ本人', w: 44, h: 80, sp: .28, d: '横断歩道のしましまは、自分のまねだと主張している。', say: ['しましまは、こちらが先', '使用料の件ですが', '寝ころぶと見えません'], b(c, t) {
    feet(c, [-24, -16, 10, 18], '#fffdf5', 24, t); c.save(); c.beginPath(); c.moveTo(-34, -40); c.quadraticCurveTo(-32, -50, -20, -49); c.lineTo(8, -49); c.lineTo(20, -76); c.lineTo(34, -80); c.lineTo(47, -66); c.lineTo(43, -59); c.lineTo(31, -61); c.lineTo(25, -26); c.lineTo(-30, -24); c.closePath();
    c.fillStyle = '#fffdf5'; c.fill(); c.clip(); c.strokeStyle = '#26233a'; c.lineWidth = 4.5; for (let i = 0; i < 9; i++) seg(c, -36 + i * 9, -20, -32 + i * 9, -52); for (let i = 0; i < 3; i++) seg(c, 8, -54 - i * 8, 34, -50 - i * 8); oval(c, '#5c5262', 46, -62, 6, 7); c.restore();
    poly(c, '#26233a', [6, -52, 14, -56, 24, -80, 17, -80]); poly(c, '#fffdf5', [23, -78, 24, -89, 30, -79]); ball(c, '#26233a', 33, -71, 2.3);
    c.strokeStyle = '#26233a'; c.lineWidth = 3; seg(c, -33, -40, -40, -26 + Math.sin(t * 5) * 3); } },
  { n: '移動するピアノ', w: 42, h: 66, sp: .24, d: '教室が遠いので、みずから通っている。黒鍵が日焼けぎみ。', say: ['ポロン', 'ただいま調律中', 'ドだけ留守です'], note: 1, b(c, t) {
    feet(c, [-26, -12, 12, 26], '#33291f', 14, t); box(c, '#5a3a30', -36, -64, 72, 52, 5); box(c, '#6f4a3d', -40, -66, 80, 6, 3); box(c, '#fffdf5', -40, -34, 80, 9, 1.5);
    for (let i = 0; i < 9; i++) if (i % 4 !== 3) box(c, '#26233a', -36 + i * 8.6, -34 + (Math.sin(t * 9 + i * 2) > .7 ? 1.5 : 0), 4, 5.4, 0);
    c.save(); c.translate(10, 0); drawFace(c, 'happy', -50, false, true); c.restore(); box(c, '#fff', -28, -58, 20, 15, 1); c.strokeStyle = '#8f98ad'; c.lineWidth = 1; for (let i = 0; i < 3; i++) seg(c, -25, -54 + i * 4, -11, -54 + i * 4); } },
  { n: 'コーンみこし', w: 64, h: 90, sp: .22, d: '工事用コーンをまつる祭り。起源は、だれかの置き忘れ。', say: ['わっしょい', 'ご神体、軽いです', '工事は、していません'], b(c, t) {
    const up = Math.abs(Math.sin(t * 6)) * 5;
    [-50, -24, 24, 50].forEach((x, i) => { c.save(); c.translate(x, -Math.abs(Math.sin(t * 6 + i * .4)) * 3); feet(c, [-3, 3], '#e8d5bd', 9, t + i); box(c, i % 2 ? '#3c5a96' : '#d95d4e', -7, -26, 14, 18, 4); ball(c, SKIN[i], 0, -33, 8); box(c, '#fffdf5', -8, -39, 16, 4, 1.5); ball(c, '#26233a', 1, -32, 1.2); ball(c, '#26233a', 5, -32, 1.2); c.restore(); });
    c.save(); c.translate(0, -up); box(c, '#8a5a2c', -64, -27, 128, 5, 2.5); box(c, '#d9342f', -22, -40, 44, 14, 2); box(c, '#ffc928', -25, -43, 50, 5, 2); box(c, '#ffc928', -22, -31, 44, 3, 1); box(c, '#e8622c', -18, -48, 36, 6, 2);
    poly(c, '#ff6a2b', [-13, -47, -3.5, -86, 3.5, -86, 13, -47]); poly(c, '#fff', [-9.6, -61, -7, -72, 7, -72, 9.6, -61]); c.restore(); } },
  { n: '歩くＵＦＯ', w: 46, h: 74, sp: .26, d: '燃料が高いので、歩いている。スニーカーは今日おろした。', say: ['飛ぶと高いので', '地球、坂が多い', 'スピード違反は、しません'], b(c, t) {
    feet(c, [-11, 11], '#5bb487', 30, t); [-11, 11].forEach((x, i) => { const s = Math.sin(t * 8 + i * 2.2) * 4; box(c, '#ff5b5b', x + s - 4, -6, 13, 6, 3); });
    c.fillStyle = '#c9f2ff'; c.beginPath(); c.arc(0, -44, 22, Math.PI, TAU); c.fill(); oval(c, '#94e6bb', 0, -50, 11, 10); c.save(); c.translate(-1, 0); drawFace(c, 'n', -51); c.restore();
    oval(c, '#8f98ad', 0, -37, 45, 12); oval(c, '#c3cce0', 0, -41, 43, 9); for (let i = 0; i < 5; i++) ball(c, (t * 4 | 0) % 5 === i ? '#ffd640' : '#ff86bd', -30 + i * 15, -36, 3.2); } },
  { n: '大きなたこ焼き', w: 36, h: 72, sp: .2, d: '8こ入りから独立した。中はまだ、たいへん熱い。', say: ['中、熱いです', '7人の兄弟がいます', 'ソース、足りてます？'], smoke: 1, b(c, t) {
    feet(c, [-9, 9], '#8a5a2c', 12, t); ball(c, '#d18f4b', 0, -36, 30); c.save(); c.beginPath(); c.arc(0, -36, 30, 0, TAU); c.clip(); ball(c, '#5c2f1c', -2, -62, 27); [-20, -6, 9, 20].forEach((x, i) => box(c, '#5c2f1c', x - 4, -48, 8, 10 + i % 2 * 7, 4)); c.restore();
    [[-14, -57], [-4, -62], [8, -58], [15, -52], [-19, -50], [2, -52]].forEach(q => ball(c, '#5fae4a', q[0], q[1], 1.9)); c.strokeStyle = '#fff3df'; c.lineWidth = 2; c.beginPath(); c.moveTo(-18, -55); c.lineTo(-9, -48); c.lineTo(0, -58); c.lineTo(9, -48); c.lineTo(17, -56); c.stroke();
    c.strokeStyle = '#e6c58f'; c.lineWidth = 3; seg(c, -10, -58, -22, -80); drawFace(c, 'happy', -30); } }
];
const visF = new Set();
let vis = null, visT = 13;
// 赤では通行者も止まるので、呼ばれた時は青にする（画面の外で止まったまま、出てこなくなるため）
function visGo() { if (cur === 0 && mixB < 0 && !locR && !blinking) { plainLight(); setRule(4, 'book', true); } }
function updVis(dt, want) { // want：法規集から呼ばれたとき
  if (!vis) {
    if (want === undefined && (EX.on || CO.on || !coLate() || frozen())) return; // 最初の案内が終わるまでと、赤で止まっている間は、来ない。試験中も、タップであいさつできないので来ない
    visT -= dt; if (visT > 0) return;
    const rest = VIS.map((v, i) => i).filter(i => !visF.has(i)), i = want !== undefined ? want : rest.length && Math.random() < .8 ? pick(rest) : Math.random() * VIS.length | 0, dir = Math.random() < .5 ? 1 : -1;
    vis = { i, dir, x: -dir * (W / 2 + VIS[i].w * L.s + 10) / L.rx, y: pick([-.5, .04, .52, L.deep ? .62 : .86]), z: 0, rot: 0, sx: 1, sy: 1, hop: 0, say: '', sayT: 0, met: false };
    toast(VIS[i].n + 'が通ります' + (visF.size < 2 ? '。タップであいさつ' : '')); LOG.vis = VIS[i].n; sfx('bell'); return;
  }
  const v = vis, V = VIS[v.i], rs = ruleSet();
  if (v.sayT > 0) v.sayT -= dt;
  if (v.hop > 0) v.hop = Math.max(0, v.hop - dt * 2.2);
  if (frozen()) return;
  v.x += v.dir * V.sp * dt * (rs.includes(23) ? 2.4 : rs.includes(8) || rs.includes(20) ? .5 : 1); carXf(v, 3, dt);
  if (V.note && Math.random() < dt * 2) puff('txt', toX(v.x) + rnd(-20, 20), toY(v.y) - 66 * L.s, { txt: '♪', s: rnd(14, 22), vy: -34, vx: rnd(-12, 12), life: 1.3, col: pick(['#ffe26b', '#9fe8ff', '#ffb7d8']) });
  if (V.smoke && Math.random() < dt * 3) puff('smoke', toX(v.x), toY(v.y) - 72 * L.s, { s: rnd(6, 10), vy: -26, life: 1.4 });
  if (v.x * v.dir > (W / 2 + V.w * L.s + 14) / L.rx) { vis = null; visT = rnd(16, 26); }
}
// 通行者の通り道にいる人は、奥か手前へよけて見送る（大きな通行者と、体が重ならないように）
// 並ぶ・組になるなど、立つ場所が決まっている色（T.at）と、その場から動かない色では、よけない
function makeWay(p, dt, i) {
  const v = vis; if (!v || T.at || p.inn || orderOn() || lineOn() || cur === 0 || mixB === 0 || cur === 15 || cur === 24) return;
  const V = VIS[v.i], s = L.s, w = V.w * s, dx = (toX(p.x) - toX(v.x)) * v.dir;
  if (dx < -w - 16 * s || dx > w + 90 * s) return;
  const up = p.y < v.y, need = ((up ? V.h * .62 : TALL[p.type]) + 4) * s / L.ry, gap = Math.abs(p.y - v.y);
  if (gap < need && (!up || p.y > yMin(p) + .02)) p.y += (up ? -1 : 1) * Math.min(.5 * dt, need - gap);
  if (cur === 4 && mixB < 0 && !locR && !seal && cheese <= 0 && gap < need + .25) { p.look = clamp((v.x - p.x) * 6, -1, 1) * 1.7 * p.dir; T.face = 'happy'; if (i % 2 && T.umb < .5) T.arm = 2.7 + Math.sin(clock * 9 + i) * .35; } // 青では、手をふって見送る
}
function tapVis(x, y) {
  if (!vis) return false;
  const v = vis, V = VIS[v.i], gy = toY(v.y) - v.z * L.s;
  if (Math.abs(toX(v.x) - x) > V.w * L.s + 8 || y > gy + 10 || y < gy - V.h * L.s - 12) return false;
  v.hop = 1; v.say = pick(V.say); v.sayT = 2; sfx('meet', v.i); burst('star', x, y, 7, ['#ffd640', '#fff', '#ff86bd']);
  if (!visF.has(v.i)) { visF.add(v.i); toast('あいさつした：' + V.n + '（' + visF.size + '/' + VIS.length + '）'); if (visF.size === VIS.length) toast('とくべつ通行者、全員と顔見知りになった'); save(); }
  return true;
}
function drawVis(c) {
  const v = vis, V = VIS[v.i], z = sizeAt(v.y);
  c.translate(toX(v.x), toY(v.y) - (v.z + Math.sin(v.hop * Math.PI) * 22) * L.s); c.scale(z * v.sx * v.dir, z * v.sy);
  c.translate(0, -V.h / 2); c.rotate(v.rot); c.translate(0, V.h / 2); c.lineCap = 'round'; c.lineJoin = 'round';
  V.b(c, frozen() ? 0 : clock);
}

// ---------- 海の底 ----------
Object.assign(SHOP_SAY, { 'サンゴ信金': ['利子は、真珠でお支払いします'], '竜宮前': ['次は、竜宮前。お出口は上です'], 'タコつぼ荘': ['8本足まで、入居できます'], '貝がら洋品': ['服は、2枚ひと組です'], '深海カフェ': ['アイスコーヒーが、しょっぱいです'], 'ひもの反対': ['干さないでください'],
  '横断歩道堂': ['しましまの品だけ、置いています'], 'ゆずりあい薬局': ['お先に、お大事に'], '指さし写真館': ['指の証明写真も、撮れます'], '白線ベーカリー': ['白いパンだけ、踏まないで'], '待ち時間書房': ['立ち読みは、赤のあいだだけ'], 'まわり道旅行': ['となり町まで、3泊4日です'],
  '徐行クリーニング': ['仕上がりは、来年です'], '青（緑）青果': ['青りんごは、緑です'], '止まれ整骨院': ['動かないでください。そのまま'], '点滅でんき': ['チカチカするのは、仕様です'], '右よし左よし': ['店の名前は、かくにん中です'], '三色だんご屋': ['赤・黄・青の順で、お食べください'],
  '寝ない布団店': ['眠れない布団が、人気です'], '月より明るい': ['月から、苦情が来ました'], '二次会規則': ['三次会は、条例で禁止です'], '黄信号カレー': ['中辛に、注意'], '夜間通用口': ['ここは、店ではありません'], '始発を待つ会': ['会員、募集中です'],
  '重力レンタル': ['返却は、落とさずに'], '月面銀行': ['金庫が、浮いています'], '足あと美術館': ['床が、展示です'], '地球の出': ['1日1回、のぼります'], '静かの理髪': ['切った髪が、降りてきません'], '宇宙服ほつれ直し': ['試着は、息を止めて'],
  'あわ電機': ['防水です。当然です'], 'イカすみ印刷': ['黒だけ、刷れます'], 'ふぐ風船店': ['さわると、ふくらみます'], 'かに歩道橋': ['横にだけ、渡れます'], 'わかめ美容室': ['ゆれる髪型、うけたまわります'], '海面不動産': ['日当たりは、ありません'] });
function drawReef(b, k, x, w, h, hz, col, R) {
  const cx = x + w / 2 - 1.5;
  if (k % 3 === 0) { // 貝がら
    b.fillStyle = col; b.beginPath(); b.ellipse(cx, hz, w * .5, h * .85, 0, Math.PI, TAU); b.fill();
    b.strokeStyle = 'rgba(255,255,255,.55)'; b.lineWidth = 2.5; for (let i = -2; i < 3; i++) seg(b, cx + i * 3, hz, cx + i * w * .19, hz - h * .78 * Math.cos(i * .42)); return hz - h * .85;
  }
  if (k % 3 === 1) { // サンゴの塔
    for (let i = 0; i < 4; i++) { const px = x + w * (.14 + i * .22), ph = h * (.55 + R() * .4); box(b, col, px - 6, hz - ph, 13, ph + 4, 6.5); ball(b, col, px + 8, hz - ph * .7, 5); }
    box(b, col, x + 3, hz - h * .5, w - 9, h * .5, 9); for (let i = 0; i < 3; i++) ball(b, '#fff3a8', x + w * (.25 + i * .23), hz - h * .5 + 11, 4); return hz - h * .5;
  }
  b.fillStyle = col; b.beginPath(); b.ellipse(cx, hz - h * .36, w * .46, h * .42, 0, 0, TAU); b.fill(); // タコつぼ
  box(b, col, cx - w * .25, hz - h * .86, w * .5, h * .2, 3); box(b, 'rgba(255,255,255,.4)', cx - w * .3, hz - h * .88, w * .6, 6, 3); ball(b, '#fff3a8', cx - 8, hz - h * .46, 4.5); ball(b, '#fff3a8', cx + 8, hz - h * .46, 4.5);
  return hz - h * .88;
}
function drawSand(b, hz, R, inRoad) {
  for (let i = 0; i < 60; i++) {
    const x = R() * W, y = hz + 8 + R() * (H - hz), q = R(); if (inRoad(x, y)) continue;
    if (q < .5) oval(b, '#cdb67c', x, y, 5 + q * 8, 1.6);
    else if (q < .7) { b.strokeStyle = '#3f9a6a'; b.lineWidth = 3.5; b.lineCap = 'round'; for (let j = -1; j < 2; j++) { b.beginPath(); b.moveTo(x + j * 5, y); b.quadraticCurveTo(x + j * 5 + 6, y - 9, x + j * 7, y - 17 - (j ? 0 : 6)); b.stroke(); } }
    else if (q < .85) { const pts = []; for (let j = 0; j < 10; j++) { const r = j % 2 ? 3.4 : 8; pts.push(x + Math.sin(j * Math.PI / 5) * r, y - Math.cos(j * Math.PI / 5) * r * .7); } poly(b, '#ff8f6b', pts); }
    else { ball(b, '#fbf3e4', x, y, 4); ball(b, '#e9b8c4', x + 1, y, 2); }
  }
}
// 雲のかわりにクラゲ、鳥のかわりに魚
function drawSeaSky(c) {
  c.save(); c.fillStyle = '#d8fbff';
  for (let i = 0; i < 4; i++) { const x = W * (.1 + i * .28) + Math.sin(clock * .4 + i * 2) * 16; c.globalAlpha = .1 + .04 * Math.sin(clock + i); c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.lineTo(x - 30, L.hz); c.lineTo(x - 100, L.hz); c.fill(); }
  c.restore();
  for (const k of clouds) {
    const y = 110 + k.y * Math.max(10, L.hz - 190), q = Math.sin(clock * 2 + k.s * 9) * 2 * (flow > .1 ? 1 : 0);
    c.save(); c.globalAlpha = .75; c.translate(k.x * W, y + q); c.scale(k.s * .8, k.s * .8); c.strokeStyle = '#ffd0e4'; c.lineWidth = 2.4;
    for (let i = -1; i < 2; i++) { c.beginPath(); c.moveTo(i * 8, 0); c.quadraticCurveTo(i * 8 + 5 + q, 10, i * 8 - 2, 20); c.stroke(); }
    c.fillStyle = '#ffd0e4'; c.beginPath(); c.arc(0, 0, 16, Math.PI, TAU); c.fill(); drawFace(c, 'happy', -6); c.restore();
  }
  birds.forEach((k, i) => { const x = k.x * W, y = 104 + k.y * 50; poly(c, ['#ffb52e', '#ff7fa8', '#fffdf5'][i], [x - 7, y, x - 15, y - 6, x - 15, y + 6]); oval(c, ['#ffb52e', '#ff7fa8', '#fffdf5'][i], x, y, 10, 6); ball(c, '#26233a', x + 5, y - 1, 1.4); });
}

// ---------- 住人の紹介 ----------
const TYPE_INFO = [
  { d: '遅刻しそうでも、信号を守る。だいたい遅刻する。', w: ['会議が始まる…', '電車、行ったな', '直帰していい？'] },
  { d: '白線だけを踏んで登校中。落ちたらサメ、と決めている。', w: ['白いとこだけ！', '宿題わすれた', '落ちたらサメ！'] },
  { d: '町でいちばん長く守っている。実は、いちばん足が速い。', w: ['昔は手旗だった', 'あめちゃん食べる？', 'まだ若いね、この信号'] },
  { d: '色の区別はつかないが、まわりを見てちゃんと合わせる。', w: ['ワン', '今、何色？', '散歩の途中です'] },
  { d: '火にかけた鍋を気にしている。帰れたことは、まだない。', w: ['鍋、火にかけたまま', '塩、入れたっけ', '隠し味は、信号'] },
  { d: '動くのは年に1度の予定だった。人にさわると謝る。', w: ['近づくと刺さります', '水は月1で', 'ごめん、刺さった？'] },
  { d: '条文を全文、暗記している。それでも、色で少し迷う。', w: ['了解シマシタ', '例外ヲ検出', 'ジュウデン、12％'] },
  { d: '信号機と目が合う。上のランプは、熱いらしい。', w: ['信号と目が合う', '遠くも赤です', '首が寝ちがえた'] },
  { d: '夏の信号待ちが苦手。青になると、少しほっとする。', w: ['日陰はどこ', '鼻、落としてない？', '待つほど減ります'] },
  { d: '賞味期限は今日。くずれないよう、横断は慎重に。', w: ['今日までです', 'かどに気をつけて', '木綿です'] },
  { d: '故郷の星には信号が400色ある。ここは少なくて楽。', w: ['故郷は400色です', 'これが交差点か', '観光です'] },
  { d: '動くポスト。手紙を出したい人が、いつも後ろを追っている。', w: ['次の回収は16時', '切手、はがれてます', '手紙が重い'] },
  { d: '衣は毎朝、つけなおす。しっぽを残すかは、聞かないこと。', w: ['さくっ', '衣がずれた', 'ソース派です'] },
  { d: '噴火は青信号のときだけ、と決めている。まだ噴いていない。', w: ['今日はがまん', '頭が熱い', '深呼吸、深呼吸'] }
];
function figIcon(cnv, fn, w, h) {
  const q = Math.min(2, window.devicePixelRatio || 1) , c = cnv.getContext('2d'), s = Math.min(50 / w, 50 / h);
  cnv.width = cnv.height = 56 * q; c.scale(q, q); c.translate(28, 28 + h * s / 2); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round'; fn(c);
}

// ---------- 号外新聞 ----------
const zen = n => String(n).replace(/\d/g, d => String.fromCharCode(65296 + +d));
const PAPER = ['きまり新聞', '深夜規則新聞', '月面新聞', '海底新聞'];
function vtext(c, txt, x, y, h, fs, pitch, minX) { // 縦書き。x は右はし
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let cx = x - pitch / 2, cy = y;
  for (const ch of txt) {
    if (cy + fs > y + h + 2 && !'、。」ー'.includes(ch)) { cx -= pitch; cy = y; if (cx - fs / 2 < minX) return cx; }
    c.save(); c.translate(cx, cy + fs / 2);
    if ('、。'.includes(ch)) c.translate(fs * .6, -fs * .6);
    else if ('ー〜…「」『』（）'.includes(ch)) c.rotate(Math.PI / 2);
    else if ('ぁぃぅぇぉっゃゅょァィゥェォッャュョ'.includes(ch)) c.translate(fs * .1, -fs * .1);
    c.fillText(ch, 0, 0); c.restore(); cy += fs * 1.04;
  }
  return cx - pitch / 2;
}
function newsItems() {
  const G = LOG, o = [], add = (w, h, s, b) => o.push({ w: w + Math.random() * 2, h, s, b }), who = TYPE_NAMES[pick(P).type];
  if (G.lift) add(5 + Math.min(4, G.lift), '住民、' + zen(G.lift) + '回つままれる', '「歩けます」', '空から大きな指が現れ、住民をのべ' + zen(G.lift) + '回つまんだ。被害にあった' + who + 'は「信号は守っていた。指は守っていない」と話した。');
  if (G.bug) add(4 + Math.min(4, G.bug), '信号ムシ、' + zen(G.bug) + 'ぴき確認', '全員すぐ反省', '信号をムシした住民が、虫になった。７秒後に元へもどり「魔がさした。足が６本あるのは便利だった」と反省している。');
  if (G.ride) add(5 + Math.min(4, G.ride * 2), '住民、屋根に乗って一周', '着いたら別の車', '車の屋根に' + zen(G.ride) + '人が乗り、町を一周した。画面の外で車が別の車に変わったが、くわしいことは、だれも語らない。');
  if (G.roof) add(5 + Math.min(4, G.roof * 2), '屋上に住民、' + zen(G.roof) + '人', '住所変更も検討', '建物の屋上に' + who + 'らが現れた。信号は、上からでも守れることが分かった。店側は「家賃をもらうか悩んでいる」という。');
  if (G.tower > 1) add(4 + Math.min(7, G.tower), '肩車' + zen(G.tower) + '段、信号より高く', '下の人「見えない」', '交差点で住民が' + zen(G.tower) + '段に積み重なった。いちばん上の住民は「信号がよく見えた」、いちばん下の' + who + 'は「何色でしたか」と話した。');
  if (G.wish) add(5 + Math.min(5, G.wish), '投書、' + zen(G.wish) + '通かなう', '指の像に行列', '住民の投書が' + zen(G.wish) + '通、かなえられた。かなえたのは空の大きな指とみられ、町は像を建てて感謝している。' + who + 'は「次は週休３日と書く」と話した。');
  if (G.loc) add(6.5, '町条例「' + G.loc + '」施行', 'ほかの町では通じず', 'この町だけの条例「' + G.loc + '」が施行された。となり町の住民は「同じ色なのに、なぜ」と首をかしげている。');
  if (G.mine) add(8 + Math.min(3, G.mine), '指、法律を手づくり', G.mineT + 'だけ例外に', '大きな指が、新しい第２７条「' + G.mineN + '」を公布した。名ざしされた' + G.mineT + 'は「心あたりがない」と話し、ほかの住民は、うらやましそうに見ていた。');
  if (G.exam) add(8.5, '指、路上試験で' + zen(G.examS) + '点', G.examS >= 80 ? '町民、胸をなでおろす' : '町民、そっと目をそらす', 'いつも命令ばかりの大きな指が、' + zen(G.exam) + '回の路上試験を受けた。見守った' + who + 'は「守るのは意外とむずかしいと、分かってくれたはず」と話した。');
  if (G.line) add(6 + Math.min(4, G.line), '指、勝手に白線を引く', '町民、うたがわず渡る', '大きな指が道をなぞり、「' + G.lineN + '」などを' + zen(G.line) + '本引いた。届け出はないが、' + who + 'は「白線なので渡った。行き先は知らない」と話した。');
  if (G.cam) add(7.5, '監視カメラ、町民を見張る', G.camB ? '違反' + zen(G.camB) + '件、すぐ反省' : '守りすぎしか映らず', '交差点の監視カメラが、' + zen(G.cam) + '回にわたり町民を見張った。映っていたのは、信号を守る姿ばかり。' + who + 'は「カメラがなくても守る。あると、もっと守る」と話した。');
  if (G.dusk) add(5, '太陽、' + zen(G.dusk) + '回も早退', '月「聞いていない」', '空の太陽が、指につつかれて予定より早く沈んだ。太陽は「定時だと思った」と説明。あわてて下校した' + who + 'は、まだ昼食の途中だった。');
  if (G.sig) add(4 + Math.min(4, G.sig), '信号機、ついに口を開く', '「渡ったことがない」', '交差点の信号機が、' + zen(G.sig) + '回にわたり心の内を語った。「本当は３色がよかった」という。聞いていた' + who + 'は、念のため敬礼した。');
  if (G.vis) add(6,G.vis + '、堂々と通過', '町民、見送る', '本日、' + G.vis + 'が交差点を横断した。信号はきちんと守っており、町は「あの方を見習いたい」とコメントした。');
  if (G.mix) add(4 + Math.min(4, G.mix / 2), '混色、' + zen(G.mix) + '通りに困惑', '混ぜるな、の声', '信号が２色を同時に光らせた。住民は両方を守ろうと努力し、' + who + 'は「体がひとつでは足りない」ともらした。');
  if (G.chg > 5) add(3 + Math.min(5, G.chg / 12), '信号、' + zen(G.chg) + '回も変わる', '町民、ややつかれ', '交差点の信号が、短時間に' + zen(G.chg) + '回も変わった。担当者は「輪をなぞると気持ちがよく、止められなかった」と説明した。');
  if (G.honk) add(3 + Math.min(3, G.honk), 'クラクション、' + zen(G.honk) + '回', '用事は、とくになし', '車のクラクションが' + zen(G.honk) + '回鳴った。運転手はおらず、車本人は「押されたので鳴った」と主張している。');
  let top = 4, tv = 0; for (const n in G.tr) if (G.tr[n] > tv && +n < 24) { tv = G.tr[n]; top = +n; }
  if (tv > 4) add(4, '町じゅう「' + SHORT[top] + '」に従う', '' + zen(Math.round(tv)) + '秒間つづく', 'きょう最も長く光ったのは「' + SHORT[top] + '」だった。町は「' + DO[top] + '」を徹底し、' + who + 'は「慣れてきた」と胸を張った。');
  if (G.tr[0] > 3) add(5, '全員、' + zen(Math.round(G.tr[0])) + '秒の静止', '鳥も空中で停止', '赤信号で町が完全に止まった。途中でくしゃみが出そうになった' + who + 'は、今も出るのを待っている。');
  add(.5, 'きょうも交差点、守られる', '事故ゼロ、理解もゼロ', '町の全員が、すべての信号を守った。意味が分かった人は、ひとりもいなかった。あすも守る予定だという。');
  add(.4, '焼きたてパン色、審議へ', '結論は、ふっくら', '町議会は、パン色の信号について話しあった。食パン派とあんパン派が対立し、昼食のあと、全員が忘れた。');
  add(.3, '左右確認、右から派が優勢', '左派は巻き返し', '町の調査で、左右を確認する順番は「右から」が多かった。「上から」と答えたキリンは、集計にふくまれていない。');
  add(.2, '尋ね人　影をさがしています', '特徴　黒い', '消灯のとき出かけた影が、まだ帰らない。見かけた方は、足もとを確認のうえ、交差点までお連れください。');
  return o.sort((a, b) => b.w - a.w);
}
function makeNews(s) {
  const o = document.createElement('canvas'), c = o.getContext('2d'), ink = '#2b2733', it = newsItems(), F = (w, n) => { c.font = w + ' ' + n + 'px ' + FONT; };
  o.width = 900; o.height = 1250;
  c.fillStyle = '#f3ecda'; c.fillRect(0, 0, 900, 1250);
  c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(18, 18, 864, 1214);
  // 題字
  const pn = PAPER[stage], fs = Math.min(100, 540 / pn.length / 1.04);
  c.fillStyle = ink; c.fillRect(742, 40, 122, 590); c.fillStyle = '#f3ecda'; F(900, fs); vtext(c, pn, 742 + 61 + fs / 2, 40 + (590 - pn.length * fs * 1.04) / 2, 590, fs, fs, 0);
  c.fillStyle = '#d3202f'; c.fillRect(742, 644, 122, 74); c.fillStyle = '#fff'; F(900, 44); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('号外', 803, 682);
  c.fillStyle = ink; F(700, 20); c.fillText('本日 第' + LOG.no + '号', 803, 742);
  // 大見出し
  F(900, 74); vtext(c, it[0].h, 726, 44, 712, 74, 90, 538);
  // 写真
  const ar = 484 / 452, ih = s.img.height, iw = Math.min(s.img.width, ih * ar), jh = iw / ar;
  c.drawImage(s.img, (s.img.width - iw) / 2, (ih - jh) / 2, iw, jh, 40, 44, 484, 452); c.lineWidth = 3; c.strokeRect(40, 44, 484, 452);
  c.textAlign = 'left'; F(800, 24); c.fillText('写真：' + (s.mine ? '「' + s.name + '」' : s.name + 'の信号') + 'に従う住民', 42, 520, 482);
  // 自作の条文は長いので、文字を小さくして3行まで入れる
  F(700, s.mine ? 19 : 21); wrapText(c, '条文「' + s.law + '」', s.mine ? 468 : 480).slice(0, s.mine ? 3 : 2).forEach((l, i) => c.fillText(l, 42, s.mine ? 547 + i * 23 : 552 + i * 28));
  // 信号予報
  c.strokeRect(40, 610, 484, 144); c.fillRect(40, 610, 484, 34); c.fillStyle = '#f3ecda'; F(900, 22); c.fillText('あすの信号予報', 54, 628);
  const f = [0, 1, 2].map(() => Math.random() * 24 | 0);
  f.forEach((n, i) => { ball(c, ink, 78 + i * 160, 682, 25); ball(c, RULES[n].col, 78 + i * 160, 682, 21); c.fillStyle = ink; F(800, 20); c.textAlign = 'left'; c.fillText(['朝', '昼', '夜'][i], 110 + i * 160, 672); c.fillText(SHORT[n], 110 + i * 160, 696, 84); });
  F(700, 19); c.fillText('降水確率：なみだ色のときだけ100％', 54, 734, 456);
  // 記事3本
  c.fillStyle = ink; c.fillRect(40, 774, 824, 4);
  for (let i = 0; i < 3; i++) {
    const r = 864 - i * 279, l = r - 266; F(900, 36);
    const x = vtext(c, it[i].s, r, 800, 384, 36, 50, l); 
    // 記事が最後まで入る大きさに、文字をちぢめる（見出しが2行になると、本文の場所がせまくなるため）
    let fs2 = 23, pt = 36; const room = f => (Math.floor((x - 6 - l - (pt + f) / 2) / pt) + 1) * (Math.floor((378 - f) / (f * 1.04)) + 1);
    while (fs2 > 15 && room(fs2) < it[i].b.length) { fs2--; pt = Math.round(fs2 * 1.5); }
    F(600, fs2); vtext(c, it[i].b, x - 6, 802, 376, fs2, pt, l);
    if (i) c.fillRect(r + 6, 798, 1.5, 392);
  }
  c.fillRect(40, 1200, 824, 2); F(800, 19); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('守りすぎる交差点', 42, 1217); c.textAlign = 'right'; c.fillText('この新聞も、信号を守って配達しています', 862, 1217);
  return o.toDataURL('image/png');
}
