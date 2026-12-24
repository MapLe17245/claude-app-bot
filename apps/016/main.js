/* 進行・操作・カップの描画 */
(function (CW) {
  'use strict';
  const $ = id => document.getElementById(id), F = CW.fluid, town = CW.town, au = CW.audio, kumo = CW.kumo, sora = CW.sora;
  const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, pick = a => a[(Math.random() * a.length) | 0];
  const cv = $('cv'), c = cv.getContext('2d');
  const KEY = 'cw016';

  /* ---- 保存 ---- */
  const save = { guests: {}, found: {}, stains: {}, kinds: {}, hues: { milk: 1 }, plate: 'line', spoon: 'silver', hearts: 0, cups: 0, dom: 0, nite: 0, mute: false, drink: 'coffee' };
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); if (d && typeof d === 'object') { if (d.guests && typeof d.guests === 'object') for (const g of CW.GUESTS) if (d.guests[g.k]) save.guests[g.k] = 1; if (d.found && typeof d.found === 'object') for (const w of CW.WEATHER) if (d.found[w.id]) save.found[w.id] = 1; if (d.stains && typeof d.stains === 'object') for (const s of CW.STAINS) if (d.stains[s.id]) save.stains[s.id] = 1; if (d.kinds && typeof d.kinds === 'object') for (const s of CW.CLOUDS) if (d.kinds[s.k]) save.kinds[s.k] = 1; if (d.hues && typeof d.hues === 'object') for (const h in kumo.HUE) if (d.hues[h]) save.hues[h] = 1; save.hearts = Math.max(0, d.hearts | 0); if (CW.PLATES.some(p => p.id === d.plate && p.un <= save.hearts)) save.plate = d.plate; save.cups = Math.max(0, d.cups | 0); if (CW.SPOONS.some(p => p.id === d.spoon && p.un <= save.cups)) save.spoon = d.spoon; save.dom = Math.max(0, d.dom | 0); save.nite = clamp(d.nite | 0, 0, 100); save.mute = !!d.mute; if (CW.DRINKS.some(k => k.id === d.drink && k.un <= save.cups)) save.drink = d.drink; } } catch (e) { /* 保存なしで遊ぶ */ }
  /* 予報の答えあわせ:最後に飲んだ一杯の予報と日づけだけを覚えておき、べつの日に開いたら「当たった?」と聞く */
  save.fc = ''; save.day = 0; const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); if (d && typeof d.fc === 'string' && d.fc.length < 30 && d.day > 0) { save.fc = d.fc; save.day = d.day | 0; } } catch (e) { /* 答えあわせなしで遊ぶ */ }
  let recall = save.fc && save.day < today() ? (today() - save.day === 1 ? 'きのうの予報' : 'この前の予報') : '', askT = 0; const recallS = save.fc; // recall: 青い帯に出す見出し。空なら出さない
  save.found.black = 1; // 最初の空は見つけた扱い
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 無視 */ } }
  const count = () => Object.keys(save.found).length;
  const usable = t => count() >= t.un;
  const townSize = () => 10 + save.hearts + (count() >> 2); // 建っている建物の数。はじめは10軒だけにして、1軒ずつの形が分かるようにする
  let drink = CW.DRINKS[0];
  function setDrink(id) { drink = CW.DRINKS.find(d => d.id === id) || CW.DRINKS[0]; st.drink = drink.id; F.setBase(drink.base); Object.assign(CW.W_BY_ID.black, drink.sky); }
  /* 案内の文に出てくる道具の名前を、いまの飲みもののボタンの名前にそろえる(みそ汁の「ミルク」は「豆乳」など) */
  const WORD = { 'ミルク': 'milk', '角砂糖': 'sugar', 'レモン': 'lemon', 'シナモン': 'cinnamon', 'いちご': 'berry', 'ココア': 'cocoa' };
  const local = s => s.replace(/ミルク|角砂糖|レモン|シナモン|いちご|ココア/g, m => drink.names[WORD[m]] || m);
  CW.local = local; // 雲のせりふ(kumo.js)でも使う
  const masked = w => !!w.not && w.not.indexOf(drink.id) >= 0; // いまの飲みものでは出せない天気
  const hintOf = w => masked(w) ? 'コーヒーで、' + w.hint : w.d && w.d !== drink.id ? w.hint : local(w.hint); // ほかの飲みもの専用の天気は、もとの名前のまま
  let plateH = save.hearts, plateNews = ''; // plateNews: はじめの一杯で届いたお皿のお知らせ。結果画面で出す
  function grow() { // 町を広げて、できたことを知らせる
    const got = CW.PLATES.filter(p => p.un > plateH && p.un <= save.hearts).pop(); plateH = save.hearts;
    if (got) { save.plate = got.id; store(); paintBg(); const s = 'お皿が「' + got.n + '」になった! 図鑑で選べる'; if (firstStep()) plateNews = s; else { plateNews = ''; calmToast(s); } /* はじめの一杯では、おねがいの文に目が向くように、柄が変わるのと音だけ。文は、のみほしたあとの結果画面で出す */ au.play('clink'); }
    const was = $('grade').textContent, now = town.grade(townSize()), built = town.setSize(townSize());
    built.forEach(n => { if (!firstStep()) calmToast(n + 'が建った!'); au.play('build'); }); /* はじめの一杯では、建つ動きと音だけで伝える */
    if (now !== was) { $('grade').textContent = now; calmToast('「' + was + '」が「' + now + '」になった!'); }
  }

  /* ---- 状態 ---- */
  let rolls = [], petSum = 0, petDone = false;
  const st = { face: 0, sneeze: 0, seiza: 0, party: 0, ufo: 0, musubi: 0, tv: 0, bottom: false, sumo: 0, bout: false, choir: 0, ink: '', ride: 0, all: 0, shower: 0, arc: 0, drink: 'coffee', born: 0, family: 0, dom: 0, idle: 0, fall: 0, fest: 0, cloud: 0, dust: 0, soda: 0, berry: 0, night: 0, lemon: 0, wind: 0, spin: 0, spinS: 0, snow: 0, heat: 0, rain: 0, suns: 0, b: 0, weather: 'black' };
  const EMPTY = { seiza: 0, ufo: 0, musubi: 0, tv: 0, choir: 0, ink: '', ride: 0, all: 0, shower: 0, arc: 0, born: 0, family: 0, dom: 0, fall: 0, fest: 0, snow: 0, rain: 0, heat: 0, wind: 0, spin: 0, spinS: 0, night: 0, b: 0 }; // なにも起きていない空
  let mode = 'fill', modeT = 0, level = 0, snowCap = 0, melt = 0, T = 0;
  let tool = 'milk', cand = 'black', candT = 0, history = [], seen = [], things = [], strikeWait = 0, bellAt = null;
  const ptr = { house: null, hx: 0, hy: 0, nose: false, tilt: 0, draw: false, star: false, kumo: null, rim: false, had: false, di: 0, grab: null, pet: false, moved: 0, sx: 0, sy: 0, lift: 0, down: false, id: null, x: 0, y: 0, ux: .5, uy: .5, lx: .5, ly: .5, hold: 0 };
  const steam = [];

  /* ---- 配置と背景 ---- */
  let W = 1, H = 1, dpr = 1, cx = 0, cy = 0, R = 100, bg = null, box = { left: 0, right: 1, top: 0, bottom: 1 };
  const wideMq = window.matchMedia ? window.matchMedia('(min-width:760px) and (min-height:521px) and (orientation:landscape)') : { matches: false };
  /* 重い端末では、絵のこまかさ(fine)を 2 → 1.5 → 1.25 と下げて、なめらかさを先にとる。1秒に25コマを切る時間がつづいたときだけ。
     さわっている間は変えない。省電力で30コマの端末や、もともと粗い画面(PCなど)では、なにもしない */
  let fine = 2, heavy = 0;
  function lighten(raw) {
    heavy += ((raw > .04 ? 1 : 0) - heavy) * .02; if (heavy < .75 || T < 4 || ptr.down || mode !== 'play' || show || dpr <= 1.3) return;
    heavy = 0; fine = dpr > 1.6 ? 1.5 : 1.25; relay();
  }
  function layout() {
    const r = $('stage').getBoundingClientRect();
    W = Math.max(1, cv.clientWidth || window.innerWidth); H = Math.max(1, cv.clientHeight || window.innerHeight); dpr = Math.min(fine, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    box = r; cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    const fit = wideMq.matches ? .66 : .87; // 横長の画面では受け皿まで全部見せる
    R = Math.max(50, Math.min(r.width / 2 * fit, r.height / 2 * fit));
    paintBg();
  }
  // 受け皿の柄。r はカップの半径。柄は 1.13〜1.42 のあいだに入る
  function platePattern(g, id, x, y, r, col, sub) {
    g.save(); g.translate(x, y); g.scale(r, r); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = col;
    const rg = (q, w, k) => { g.strokeStyle = k || col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); };
    const around = (n, q, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.translate(0, -q); fn(i); g.restore(); } };
    const dot = (a, b, q, k) => { g.fillStyle = k || col; g.beginPath(); g.arc(a, b, q, 0, TAU); g.fill(); };
    switch (id) {
      case 'dot': rg(1.39, .014); around(26, 1.32, () => dot(0, 0, .032)); around(26, 1.225, () => dot(.148, .009, .02, sub)); break;
      case 'check': rg(1.385, .012); rg(1.215, .012); g.fillStyle = col; around(64, 1.3, i => g.fillRect(-.064, i % 2 ? -.075 : 0, .128, .075)); break;
      case 'flower': rg(1.39, .012); around(12, 1.29, i => { if (i % 2) { g.fillStyle = col; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * .07, 0, .07, .028, m * -.45, 0, TAU); g.fill(); } } else { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; dot(Math.cos(a) * .046, Math.sin(a) * .046, .036, sub); } dot(0, 0, .024, '#ffd24a'); } }); break;
      case 'fish': rg(1.395, .016); rg(1.17, .008); around(11, 1.285, () => { g.fillStyle = col; g.beginPath(); g.ellipse(-.03, 0, .13, .06, 0, 0, TAU); g.moveTo(.08, 0); g.lineTo(.19, -.06); g.lineTo(.19, .06); g.closePath(); g.fill(); dot(-.1, -.012, .014, '#fff'); g.strokeStyle = '#fff'; g.lineWidth = .01; g.beginPath(); g.arc(-.1, 0, .06, -.7, .7); g.stroke(); }); break;
      case 'wave': rg(1.4, .014); around(28, 1.24, () => { g.strokeStyle = col; g.lineWidth = .013; for (const q of [.135, .09, .045]) { g.beginPath(); g.arc(0, .03, q, Math.PI, 0); g.stroke(); } }); break;
      case 'star': rg(1.395, .008); around(20, 1.285, i => { const z = i % 2 ? .035 : .075; g.fillStyle = i % 2 ? sub : col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, q = z * (k % 2 ? .42 : 1); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }); break;
      case 'folk': rg(1.4, .012); rg(1.165, .012); around(18, 1.28, i => { g.lineWidth = .05; g.strokeStyle = i % 2 ? sub : col; g.beginPath(); g.moveTo(0, -.01); g.lineTo(0, .045); g.stroke(); g.lineWidth = .02; g.beginPath(); g.moveTo(-.085, i % 3 ? .03 : -.05); g.lineTo(0, 0); g.lineTo(.085, i % 3 ? .03 : -.05); g.moveTo(-.015, .05); g.lineTo(-.03, .095); g.moveTo(.015, .05); g.lineTo(.03, .095); g.stroke(); dot(0, -.062, .036); }); break;
      default: rg(1.35, .022); rg(1.3, .008);
    }
    g.restore();
  }
  function snack(g) { // 横長の画面で、道具の下があいているとき:ナプキンとクッキーと角砂糖
    const p = $('telop').getBoundingClientRect(), top = Math.max(p.bottom + 256, $('panel').getBoundingClientRect().bottom), gap = H - top; if (gap < 120) return; // 道具の欄の下のはしから。欄の高さは、画面の広さと道具の数で変わる
    const z = Math.min(gap * .36, p.width * .2, 84), rnd = town.rng(9), disc = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); };
    g.save(); g.translate(p.left + p.width / 2, top + gap / 2); g.scale(z, z); g.rotate(-.1);
    g.fillStyle = 'rgba(0,16,16,.35)'; g.fillRect(-1.84, -.86, 3.8, 1.9); g.fillStyle = '#f3e8cf'; g.fillRect(-1.9, -.95, 3.8, 1.9);
    g.fillStyle = '#d23c26'; for (const y of [-.86, .8]) g.fillRect(-1.9, y, 3.8, .06); for (const x of [-1.8, 1.74]) g.fillRect(x, -.95, .06, 1.9);
    for (const [x, y, r] of [[-.95, -.08, .6], [.22, .1, .62]]) {
      disc(x + .06, y + .1, r, 'rgba(80,50,20,.28)'); disc(x, y, r, '#a8652c'); disc(x - .01, y - .02, r * .93, '#d99a52');
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + rnd() * .5, q = r * (.12 + i * .078); disc(x + Math.cos(a) * q, y + Math.sin(a) * q, .06 + rnd() * .03, '#4a2616'); }
    }
    disc(.8, -.3, .2, '#f3e8cf'); disc(.62, -.46, .17, '#f3e8cf'); disc(.9, -.08, .15, '#f3e8cf'); // ひとくち かじったあと
    g.fillStyle = '#c98a48'; for (let i = 0; i < 9; i++) { const q = .025 + rnd() * .03; g.fillRect(.78 + rnd() * .5, -.62 + rnd() * .5, q, q); }
    for (const [x, y, a] of [[1.2, .32, .3], [1.38, -.02, -.25]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(80,50,20,.28)'; g.fillRect(-.12, -.1, .32, .32); g.fillStyle = '#d8c9b4'; g.fillRect(-.16, -.14, .32, .32); g.fillStyle = '#fffdf8'; g.fillRect(-.16, -.18, .32, .3); g.restore(); }
    g.restore();
  }
  /* カップの外は、遊んでいる人の本当の時刻。窓からの光の色と、最初のあいさつが変わる */
  function dayPart() { const h = new Date().getHours(); return h < 5 || h >= 19 ? 'yoru' : h < 10 ? 'asa' : h < 16 ? 'hiru' : 'yugata'; }
  function dayName() { const n = new Date(), m = n.getMonth(), d = n.getDate(); return m === 11 ? (d === 24 || d === 25 ? 'seiya' : d > 27 ? 'nenmatsu' : '') : m === 0 && d < 4 ? 'shogatsu' : ''; } // 特別な日。あいさつ、お守り、シミのひとことが変わる(見た目と文だけ)
  function greet() { const m = new Date().getMonth(), day = dayName(); if (day) return pick(CW.GREET[day]); return pick(CW.GREET[dayPart()].concat(CW.GREET[m < 2 || m === 11 ? 'fuyu' : m < 5 ? 'haru' : m < 8 ? 'natsu' : 'aki'])); }
  function paintBg() {
    bg = bg || document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0f3d3b'; g.fillRect(0, 0, W, H);
    const rnd = town.rng(5);
    for (let i = 0; i < W * H / 900; i++) { g.fillStyle = rnd() < .5 ? 'rgba(160,214,196,.1)' : 'rgba(0,14,14,.22)'; g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 1.4); }
    g.save(); g.translate(cx, cy); // 窓からの光
    const hour = dayPart(); if (hour === 'yoru') { g.fillStyle = 'rgba(2,14,30,.34)'; g.fillRect(-cx, -cy, W, H); const l = g.createRadialGradient(0, 0, R * .8, 0, 0, R * 2.5); l.addColorStop(0, 'rgba(255,186,92,.34)'); l.addColorStop(1, 'rgba(255,186,92,0)'); g.fillStyle = l; g.fillRect(-cx, -cy, W, H); } // 夜は、机のランプ
    g.rotate(-.5); g.fillStyle = { asa: 'rgba(255,244,196,.12)', hiru: 'rgba(255,236,180,.07)', yugata: 'rgba(255,142,66,.16)', yoru: 'rgba(176,206,255,.05)' }[hour]; g.fillRect(-R * 3, -R * 1.25, R * 6, R * .8); g.fillRect(-R * 3, -R * .3, R * 6, R * .8); g.restore();
    if (wideMq.matches && mode !== 'bottom') snack(g);
    const disc = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); };
    const ring =(r, w, col) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
    for (let i = 5; i > 0; i--) disc(cx + R * .06, cy + R * .1, R * (1.42 + i * .018), 'rgba(0,16,16,.12)');
    let q = g.createRadialGradient(cx - R * .3, cy - R * .4, R * .5, cx, cy, R * 1.43); q.addColorStop(0, drink.plate[0]); q.addColorStop(.8, drink.plate[1]); q.addColorStop(1, drink.plate[2]);
    disc(cx, cy, R * 1.42, q); platePattern(g, save.plate, cx, cy, R, drink.line, drink.ring);
    for (let i = 5; i > 0; i--) disc(cx + R * .05, cy + R * .08, R * (1.08 + i * .016), 'rgba(80,50,20,.09)');
    g.lineCap = 'round'; const ha = .82; // 取っ手
    if (drink.handle) for (const [o, w, col] of [[.05, .2, 'rgba(80,50,20,.25)'], [0, .19, drink.handle[0]], [-.012, .13, drink.handle[1]]]) { g.save(); if (o > .04) { g.beginPath(); g.arc(cx, cy, R * 1.42, 0, TAU); g.clip(); } /* 茶色い影は皿の上だけ。机にはみ出すと、茶色い丸い汚れに見える */ g.beginPath(); g.moveTo(cx + Math.cos(ha) * R + o * R, cy + Math.sin(ha) * R + o * R); g.lineTo(cx + Math.cos(ha) * R * 1.36 + o * R, cy + Math.sin(ha) * R * 1.36 + o * R); g.lineWidth = R * w; g.strokeStyle = col; g.stroke(); g.restore(); }
    q = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); q.addColorStop(0, drink.cup[0]); q.addColorStop(.5, drink.cup[1]); q.addColorStop(1, drink.cup[2]);
    disc(cx, cy, R * 1.085, q); ring(R * 1.045, R * .012, drink.ring);
    q = g.createRadialGradient(cx + R * .1, cy + R * .12, R * .45, cx, cy, R); q.addColorStop(0, drink.inner[0]); q.addColorStop(.7, drink.inner[1]); q.addColorStop(1, drink.inner[2]);
    disc(cx, cy, R, q);
  }

  const puff = document.createElement('canvas'); puff.width = puff.height = 64;
  { const g = puff.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,250,240,.5)'); q.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }

  /* ---- お知らせ ---- */
  const toasts = []; let toastT = 0;
  function toast(s) { if (!show && toasts.indexOf(s) < 0) toasts.push(s); } // 見本のあいだは出さない
  /* 急がないお知らせ(新しい道具、お皿、建物、ハートなど)。雷まつりの間は waits にためて、おわってから出す。まつりの最中は、見る所が多すぎるため */
  const waits = [];
  /* お知らせを待たせる、にぎやかな空か。雷まつりの間と、「まん中へ運ぼう」の手本の間(文が出てから手本が始まるまでも)、はじめの一杯では虹や雲の雨が出ている間も */
  const loudSky = () => st.fest > 0 || carryOn || (!show && wishDone > 0 && carryNext()) || (firstStep() > 0 && (st.arc > 0 || st.shower > 0));
  const calmS = new Set(); let toastAge = 0; // calmS: 急がないお知らせの文 / toastAge: いまのお知らせが出てからの秒数
  function calmToast(s) { calmS.add(s); if (show || !loudSky()) toast(s); else if (waits.indexOf(s) < 0) waits.push(s); }
  /* 先に出た(順番を待っている)急がないお知らせも、あとから空がにぎやかになったら引っこめて、おわってから出しなおす。1秒以上出ていたものは、読めたことにして早めに消す */
  function holdCalm() {
    if (show || mode !== 'play' || !loudSky()) return;
    for (let i = toasts.length - 1; i >= 0; i--) if (calmS.has(toasts[i])) { const s = toasts.splice(i, 1)[0]; if (waits.indexOf(s) < 0) waits.unshift(s); }
    const now = $('toast').textContent; if (toastT <= .01 || !calmS.has(now)) return;
    if (toastAge < 1) { toastT = .01; if (waits.indexOf(now) < 0) waits.unshift(now); } else toastT = Math.min(toastT, .3);
  }
  const told = {}; // 一度だけ出すコツ。見本では使いきらない
  function once(k, s) { if (show || told[k] || toasts.length > 2) return; told[k] = true; toast(local(s)); } // たてこんでいるときは、つぎの機会に
  function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  /* 待っているお知らせを捨てる。keep: 届いたお皿と、使えるようになった道具の分は waits にまわして、あとで出す(取組と結婚式の始まり・おわりで使う) */
  function hushToasts(keep) { if (show) return; if (keep) for (const s of toasts) if (/^お皿が「|」が使える。/.test(s) && waits.indexOf(s) < 0) waits.push(s); toasts.length = 0; }
  const tagged = () => kumo.list.some(k => k.tagT > 0), busyAir = () => toastT > 0 || toasts.length > 0 || tagged(); // このあいだ、住人のひとりごとは待つ
  const airText = () => (toastT > 0 ? 1 : 0) + (town.talking() && !introOn ? 1 : 0) + (guessK || (odai && !show) || kaoTag ? 1 : 0); // いま水面に出ている文字の数(雲の名札をのぞく)。案内の間の話は、吹き出しが出ないので数えない
  /* 「つまんで!」の札で、住人のつまみかたを案内している間か。出はじめの12秒は、ひとりごとと空のお客を待たせて、札だけに目が向くようにする。直前のお礼の吹き出しは、とちゅうで切らない */
  const picking = () => mode === 'play' && !st.bout && !show && !introOn && !!wish && wish.w[0] === 'hito' && wishDone <= 0 && !save.found.hito && tool !== 'bell' && !demoOn, pickNew = () => picking() && wishAge < 12, pickCalm = () => pickNew() && wishAge > 1.5 && !(wishAge < 6 && town.talking());
  const folkWish = () => !show && !!wish && wish.w[0] === 'hito' && wishDone <= 0; // 「住人を、まん中へ」のおねがい中か。この間は、雲のつまみかたのお知らせを出さない(どちらをつまむのか迷うため)
  function runToast(dt) {
    if (waits.length && !loudSky() && !show && !carryOn && mode === 'play') { // まつりの間にたまった分は、3枚まで。多いときは、数の知らせ(新しい天気、ハート)をはぶいて、使えるようになったものを先に伝える
      const l = waits.splice(0), main = l.filter(s => !/^(新しい天気|ハート)/.test(s)), out = l.length > 3 && main.length ? main : l, open = out.filter(s => s.indexOf('が使える') > 0);
      /* はじめの一杯では1枚だけ(新しい道具を先に)。何枚もつづくと、おわったあとに戻ってきた「次は …」の文に目が向かない */
      if (firstStep()) toast((open.length ? open : out).pop()); else out.slice(0, 3).forEach(s => toast(s));
    }
    holdCalm(); toastAge += dt;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').hidden = true; return; }
    if (toasts.length) { const e = $('toast'), s = toasts.shift(); e.textContent = s; e.hidden = false; toastAge = 0; toastT = Math.min(2.1, .8 + s.length * .05) + (toasts.length ? 0 : .5); } // 長い文ほど、長く出す
  }

  /* ---- 道具 ---- */
  const btns = {};
  CW.TOOLS.forEach(t => {
    const e = document.createElement('button'); e.type = 'button'; e.className = 'tool'; e.innerHTML = t.svg + '<span></span>';
    e.addEventListener('click', () => {
      au.unlock(); if (save.cups && mode === 'fill' && modeT < .4) return; /* 「もう一杯」をすばやく2回押すと、2回めが、同じ場所に出てくる道具のボタンに当たる。注ぎはじめの .4 秒は受けつけない */ endShow();
      if (!usable(t) && newsOn()) { btns[newsTool.id].click(); return; } /* 「◯◯が使える」と出ている帯を押したら、その道具を持つ */
      if (!usable(t)) { hushToasts(true); /* 順番を待っている「お皿が…」「…が使える」は、この返事のあとに出す */ toastT = Math.min(toastT, .01); toast('天気をあと' + (t.un - count()) + '種 見つけると開く'); return; }
      if (firstStep() && st.fest > .6 && t.id !== 'bell') st.fest = .6; /* はじめの一杯の雷まつりは、ほかの道具をえらぶと おひらき。待たずに次のおねがいへ進める */
      const fresh = e.classList.contains('fresh'); tool = t.id; st.idle = 0; e.classList.remove('fresh'); au.play('tick'); tray();
      if (t.id !== 'milk') { demoOn = false; endIntro(); } // 「絵のかきかた」の見本も、ほかの道具をえらんだら おわり。「なぞって絵をかこう」は、ミルクのときだけの案内。ほかの道具をえらんだら、おねがいのらんに切りかえる
      if (t.id !== 'milk' && t.id !== 'bell' && (fresh || save.cups < 2)) tipOf(t); else if (t.id === 'sugar' && !save.dom) once('dom', 'ふちをなぞると、ドミノも並べられる');
      if (t.id === 'bell') once('bell', 'ふちの丸をタップ。雷がおちる');
      if (fresh || save.cups < 2) startTry(t.id);
    });
    btns[t.id] = e; $('tray').appendChild(e);
  });
  /* はじめてえらんだ道具で、なにがおきるかを一度だけ出す。つぎつぎ持ちかえたときは、最後の道具の分だけ残す */
  let tip = null;
  function tipOf(t) {
    if (show || told['use' + t.id] || st.fest > 0) return; /* 雷まつりの間は、説明を出さない(おねがいも休んでいる)。まつりのあとに えらびなおしたときに出る */ if (tip) { const i = toasts.indexOf(tip.s); if (i >= 0) { toasts.splice(i, 1); told[tip.k] = false; } } if (toasts.length > 2) return;
    tip = { k: 'use' + t.id, s: (drink.names[t.id] || t.n) + ': ' + local(CW.TOOL_T[t.id]) }; told[tip.k] = true; toast(tip.s);
  }
  let catOn = false; // 雲ネコがいる間、「まぜる」は「なでる」になる
  let trayWide = null, trayMoved = false; // 次の道具の帯の高さが変わったら、カップの大きさも計算しなおす(sense)
  /* はじめの一杯で新しい道具が開いたら、黄色いお知らせのかわりに、次の道具の帯の文を7秒だけ「◯◯が使える」に変える。
     お知らせがお皿とカップにかぶらず、見る所もふえない。帯がせまいとき(2個ぶん以下)と、1列まるごとの低い帯のときは2行が入らないので、いままでどおりお知らせで出す */
  let newsTool = null, newsT = 0;
  const roomOf = next => next ? 6 - CW.TOOLS.indexOf(next) % 6 : 0, newText = t => [ '「' + (drink.names[t.id] || t.n) + '」が使える', CW.TOOL_NEW[t.id] || local(CW.TOOL_T[t.id]).split('。')[0] ];
  function tellTool(t) {
    const room = roomOf(CW.TOOLS.find(q => !usable(q))); if (firstStep() && room > 2 && room < 6) { newsTool = t; newsT = 7; } else calmToast(newText(t).join('。'));
  }
  /* 帯で新しい道具を知らせている間か。その道具を持ったら、用ずみ。虹、まつり、「まん中へ運ぼう」の案内の間は出さずに待ち、おわってから出す(いちどに1つずつ) */
  const newsOn = () => newsT > 0 && !!newsTool && tool !== newsTool.id && !loudSky();
  let newsShown = false; // いま帯に出ているか。変わったら、sense が tray を呼んで文を入れかえる
  function tray() {
    if (newsTool && !show && tool === newsTool.id) newsT = 0; /* 新しい道具を持ったら、そのあと別の道具に持ちかえても、文を戻さない */ newsShown = newsOn();
    const next = CW.TOOLS.find(t => !usable(t)), room = roomOf(next), news = newsOn(); // 次に開くものだけを、列の残りの幅(room 個ぶん)で見せる。その先の道具は出さない
    const teach = introOn && !save.cups && room === 6; // はじめての人がカップにさわるまでは、この帯で、道具の左上の青い札の意味を教える
    const goal = !next ? '' : teach ? '左上の青い札は、おこる天気' : news ? newText(newsTool).join('\n') : room > 3 ? '新しい天気 あと' + (next.un - count()) + '種で「' + (drink.names[next.id] || next.n) + '」' : room > 1 ? 'あと' + (next.un - count()) + '種で\n「' + (drink.names[next.id] || next.n) + '」' : '天気を\nあと' + (next.un - count()) + '種';
    const lines = Math.ceil(CW.TOOLS.filter(usable).length / 6) * 2 + (room === 6 ? 1 : 0); if (trayWide !== lines) { trayWide = lines; trayMoved = true; } // 道具の列の数。変わると、欄の高さも変わる
    CW.TOOLS.forEach(t => {
      const e = btns[t.id], ok = usable(t); e.classList.toggle('lock', !ok); e.classList.toggle('next', t === next); e.classList.toggle('wide', t === next && room === 6); e.classList.toggle('news', t === next && news); if (ok) e.removeAttribute('aria-label'); else e.setAttribute('aria-label', t === next && news ? newText(newsTool).join('。') : 'まだ使えない道具。天気をあと' + (t.un - count()) + '種見つけると開く'); e.classList.toggle('sel', ok && tool === t.id); e.setAttribute('aria-pressed', String(ok && tool === t.id));
      e.style.gridColumn = t === next ? 'span ' + room : ''; if (t === next) { const from = CW.TOOLS.filter(usable).pop().un; e.style.setProperty('--p', teach ? '0%' : Math.round((count() - from) / (t.un - from) * 100) + '%'); } // つぎの道具まで、どこまで来たか
      if (ok) e.setAttribute('data-sky', catOn && t.id === 'spoon' ? '猫' : CW.TOOL_W[t.id]); else e.removeAttribute('data-sky'); /* 左上の1文字:この道具で、どんな天気になるか */
      e.title = ok ? local(CW.TOOL_T[t.id]) : ''; /* PCでは、マウスをのせると何がおきるかが出る */ e.lastChild.textContent = !ok ? (t === next ? goal : '') : catOn && t.id === 'spoon' ? 'なでる' : drink.names[t.id] || t.n;
    });
    $('count').textContent = count(); const np = CW.PLATES.find(p => p.un > save.hearts);
    $('hearts').textContent = '\u2665\uFE0E' + save.hearts; $('toPlate').textContent = np && save.cups ? 'あと' + (np.un - save.hearts) + 'でお皿' : '';
    const n = firstStep(); $('wishHead').hidden = n > 0; $('step').hidden = !n; $('step').textContent = 'はじめの一杯 ' + n + '/4'; $('hearts').hidden = n === 1; /* まだ1つもないハートは出さない */ $('tray').classList.toggle('calm', n > 0 && !introOn); $('tray').classList.toggle('plain', !introOn && carryNext() && !passed); /* plain: 「住人を、まん中へ」(2/4)の間は、道具をえらばなくてよいので、左上の札をしまう(style.css の #tray.plain)。3/4 で戻る */ /* はじめの一杯では、最初の案内がおわったら、道具の左上の札をボタンになじむ色にする(style.css の #tray.calm)。青いまま残るのは「これ」の道具だけ。案内の間は「青い札」の話をしているので、かならず青 */ $('drink').classList.toggle('later', n > 0 && n < 4); // はじめの一杯の 1/4〜3/4 では「のみほす」を控えめな赤にして、おねがいと道具に目が向くようにする(押せるのは同じ)
  }

  /* ---- おねがい ---- */
  let wish = null, wishDone = 0;
  /* はじめの一杯の道しるべ:1 絵をかく → 2 つまむ → 3 やさしい天気 → 4 のみほす。ハートの数で進む。2杯めからは出ない */
  const LAST = 'さいごは「のみほす」。カップの底に、明日が見える', firstStep = () => save.cups || save.hearts >= 5 ? 0 : Math.min(4, save.hearts + 1); // まだ飲まずに遊びつづける人には、ふつうのおねがいに戻す
  const drinkTime = () => firstStep() === 4 && !!wish && !wish.aim;
  // いまの道具と飲みものでかなえられるおねがいか
  function canGrant(w) { return w.w.some(id => { const x = CW.W_BY_ID[id]; return (!x.d || x.d === drink.id) && !masked(x) && x.need.every(n => usable(CW.TOOLS.find(t => t.id === n))); }); }
  /* お題:「◯◯をかいて」。かいた線のかたちが、お題に合っているほど似てる度が高い。天気ではなく moveOdai がかなえる */
  function odaiWish() {
    const noun = sora.theme(), adj = pick(CW.ADJ), full = adj.length + noun.length <= 12 && Math.random() < .6 ? adj + noun : noun;
    return { w: ['rakugaki'], odai: noun, full, t: 'お題「' + full + '」\nミルクで、似せて かいて', ok: '' };
  }
  let odai = null; const COUNT = 1.3, ODAI_END = 3.6; // 数字が上がりきるまでの秒数・消えるまでの秒数
  function rate(k) { // 採点のはじまり
    odai = { noun: wish.odai, full: wish.full, score: sora.score(k, wish.odai), prev: wish.prev, high: k.y > .52, t: 0, n: -1, done: false }; return odai; // high: かいた雲が下のほうにいるときは、点数を上に出す(雲をかくさない)
  }
  /* 似ていなかったお題は、コツを見せて、もう一度だけ出す。わかった所で、すぐためせる */
  let retry = null;
  function retryWish(o) { return { w: ['rakugaki'], odai: o.noun, full: o.noun, prev: o.score, t: 'もういちど「' + o.noun + '」\nコツ: ' + howTo(o.noun), ok: '' }; }
  const howTo = noun => { const s = sora.shapeFor(noun), w = CW.CLOUDS.find(x => x.k === s); return s === 'tall' ? '縦長の まるを かく' : s === 'wide' ? '横長の まるを かく' : w.how; }; // お題のことばを、どの形でかくと似るか
  /* かいている線が、いま何の形に見えているか。はなす前に分かるので、ねらってかける */
  let guessK = '', guessT = 0, guessUp = false, guessH = .66; // guessH: 札の高さ(カップの中心から上へ、半径の何倍か)
  const guessY = () => Math.max(box.top + (toastT > 0 ? 62 : 18), cy - R * guessH);
  function drawGuess() {
    const k = ptr.draw && !clean && mode === 'play' ? kumo.guess() : ''; if (k !== guessK) { guessK = k; guessT = T; } if (!k) return;
    const fy = (ptr.y - cy) / R; if (fy < -.3) guessUp = true; else if (fy > -.1) guessUp = false; guessH += ((guessUp ? .98 : .66) - guessH) * .2; // 上のほうをかいている間は、指でかくれないように、札をもっと上へ逃がす
    const w = CW.CLOUDS.find(x => x.k === k), first = !show && births > 0 && !save.kinds[k], like = !show && wish && wish.odai && wishDone <= 0 && sora.fits({ kind: k, p: kumo.guessPts() }, wish.odai), z = 1 + Math.exp(-(T - guessT) * 14) * .22, y = guessY();
    c.save(); c.translate(cx, y); c.scale(z, z); c.translate(-cx, -y); town.label(like ? '「' + wish.odai + '」っぽい!' : (first ? '新しい形! ' : '') + w.n + 'かな?', cx, y, first || like ? '#ffd24a' : '#fff6e0', '#2a1a14', box.left, box.right); c.restore(); // like: お題の形に見えている
  }
  function moveOdai(dt) {
    const o = odai; if (!o || show) return; o.t += dt; if (o.done) { if (o.t > ODAI_END) odai = null; return; }
    const n = Math.min(12, Math.floor(o.t / COUNT * 12)); if (n !== o.n) { o.n = n; au.play('tok', n); } if (o.t < COUNT) return;
    o.done = true; const good = o.score >= 70, best = o.score > save.nite, had = save.nite > 0; au.play('drum', good ? 1 : .8); if (good) { au.play('cheer'); town.cheer(); town.ripple(.5, .5, .02); }
    if (best) save.nite = o.score; store(); // 途中で「ねらう」を押して、おねがいが変わっていたら、点数だけ出す
    const again = o.prev !== undefined, up = again ? o.score - o.prev : 0, mineNow = wish && wish.odai === o.noun && wishDone <= 0;
    if (mineNow) { if (!good && !again) retry = o; grant(pick(CW.ODAI[good ? 'good' : o.score >= 35 ? 'mid' : 'bad']).replace(/#/g, o.noun)); }
    if (again) toast(up > 0 ? 'さっきより ' + up + '% 似た!' : up < 0 ? 'さっきのほうが 似てたかも' : 'さっきと 同じ点。むしろすごい'); else if (!good && !mineNow) toast('「' + o.noun + '」のコツ: ' + howTo(o.noun)); /* もう一度出すときは、コツは下のらんに出る */ if (good && best && had) toast('似てる度の自己ベスト ' + o.score + '%');
  }
  const odaiY = o => cy + R * (o.high ? -.4 : .56), odaiZ = () => Math.max(38, R * .27);
  const odaiBox = () => { if (!odai || show) return null; const y = odaiY(odai), z = odaiZ(); return { x0: cx - R * .6, x1: cx + R * .6, y0: y - z * .5 - 34, y1: y + z * .6 }; }; // 点数の場所。住人の吹き出しがよける
  function drawOdai() {
    const o = odai; if (!o || show || clean) return; const good = o.score >= 70, base = odaiZ(), z = base * (o.done ? 1 + Math.exp(-(o.t - COUNT) * 9) * .5 : .86), k = clamp(o.t / COUNT, 0, 1), y = odaiY(o), s =Math.round(o.score * (1 - (1 - k) * (1 - k))) + '%';
    c.save(); c.globalAlpha = clamp((ODAI_END - o.t) * 3, 0, 1); town.label('「' + o.full + '」の似てる度', cx, y - base * .5 - (R > 210 ? 22 : 18), '#17408f', '#ffffff', box.left, box.right);
    c.font = '700 ' + Math.round(z) + 'px "Hiragino Mincho ProN","Yu Mincho","MS PMincho",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * .2; c.strokeStyle = '#2a1a14'; c.strokeText(s, cx, y); c.fillStyle = !o.done ? '#fff6e0' : good ? '#ffd24a' : '#ffab9c'; c.fillText(s, cx, y); c.restore();
  }
  function nextWish(draw) { // draw: かならず「お題」を出す
    const re = retry; retry = null; if (re && !draw) { wishAge = 0; wish = retryWish(re); $('wish').classList.remove('ok'); wishText(); wishUi(); nudge(); return; }
    const l = CW.WISHES.filter(w => w !== wish && w.w.indexOf(st.weather) < 0 && canGrant(w));
    // 最初の2つは「絵をかく」「つまむ」の案内。そのあとはまだ見ていない天気を優先する
    const fresh = l.filter(w => !w.w.some(id => save.found[id])), guide = CW.WISHES.slice(0, 2).find(w => !w.w.some(id => save.found[id]) && !(passed && firstStep() && w.w[0] === 'hito'));
    const soft = q => q.filter(w => ['ame', 'yuki', 'matsuri'].indexOf(w.w[0]) >= 0), easy = firstStep() === 2 || firstStep() === 3 ? (soft(fresh).length ? soft(fresh) : soft(l)) : []; // はじめの一杯の2つめ・3つめは、いまの道具ですぐできるもの
    const od = save.found.rakugaki && (draw || (!guide && !firstStep() && !(wish && wish.odai) && Math.random() < .3)); // はじめの一杯では出さない
    wishAge = 0; wish = od ? odaiWish() : guide || pick(easy.length ? easy : fresh.length && Math.random() < .7 ? fresh : l.length ? l : CW.WISHES); $('wish').classList.remove('ok'); wishText(); wishUi();
  }
  /* 手順のあるおねがいは、進みぐあいに合わせて「つぎにすること」を出す。
     t: 文 / k: 段階(0 は、まだ始めていない) / tool: いま使う道具。何も言うことがなければ null(もとの文のまま) */
  let stepKey = '';
  /* 雷まつりの間は、おねがいを休む:文は短い1行だけ、「見本」と「これ」の札もしまう。にぎやかな水面だけを見られるように。
     たのまれた天気がおきたときは、いままでどおり、まつりがおわってかなう(sense)。おわったら、文が光って戻る(resting) */
  const REST_T = '雷まつり! 見ていてね'; let resting = false, festWas = false;
  /* まだ自分で絵をかいていない人への文。空にいる雲がどこから来たかに合わせて、「できた、つぎはこれ」の形で言う。
     幅375pxで2行に入るよう、1行は15文字くらいまで */
  let origin = 'demo';
  const FIRST = { drop: ['しずくが雲になった!', '次は なぞって、好きな形をかいて'], demo: ['かいた絵は、雲になる!', 'なぞって、好きな形をかいて'], stray: ['まいごの雲が やってきた!', 'なぞって、友だちをかいて'],
    /* 絵にならなかったとき。なぜかと、どうすればよいかを言う(finishDrawing) */
    tap: ['タップだと、しずくだけ', '指をつけたまま、線をかいて'], small: ['線が、ちょっと短かった!', 'もっと大きく、かいてみて'] };
  const guiding = () => !show && wishDone <= 0 && !!wish && wish.w[0] === 'rakugaki' && !wish.odai && !save.found.rakugaki;
  const early = () => !save.cups && guiding(); // 最初の一杯で、まだ絵をかいていない間。星・お知らせ・音符をへらして、「ミルクでかく」に目が向くようにする
  const missed = () => origin === 'tap' || origin === 'small'; // いまの文は、絵にならなかった理由か
  const firstText = () => { const l = FIRST[missed() && tool !== 'milk' ? 'demo' : origin]; return l[0] + '\n' + (tool === 'milk' ? l[1] : '「ミルク」で、好きな形をかいて'); };
  function nudge() { const e = $('wishText'); e.classList.remove('step'); void e.offsetWidth; e.classList.add('step'); } // 文が変わったことを、光らせて知らせる
  const askText = () => wish.first && !wish.aim && firstStep() ? wish.first : wish.t; // はじめの一杯では、どの道具で何をするかまで書いた文にする
  function stepOf(id) {
    const l = kumo.list, n = l.length, has = k => l.some(o => o.kind === k), touch = tool === 'spoon' || tool === 'milk', by = touch ? '' : '「まぜる」で、', dark = st.night > .12, ring = rolls.filter(t => t > T - 3.5).length;
    const drawMore = (t, need) => ({ t: t + (n ? 'あと' + (need - n) + '匹 かいて' : '雲を' + need + '匹 かいて'), k: n, tool: 'milk' });
    switch (id) {
      case 'kekkon': return !has('heart') ? null : n < 2 ? { t: 'お相手がいない。雲をもう1匹 かいて', k: 1, tool: 'milk' } : { t: by + 'ハート雲をタップして', k: 2, tool: 'spoon' };
      case 'musubi': return has('sankaku') ? { t: by + 'おにぎり雲をタップして', k: 1, tool: 'spoon' } : null;
      case 'tv': return has('shikaku') ? { t: by + 'テレビ雲をタップして', k: 1, tool: 'spoon' } : null;
      case 'gassho': return n < 3 ? drawMore('雲の歌が聞きたい。', 3) : { t: by + (choirTaps.some(q => q.t > T - 6) ?'その調子。べつの雲も つづけて' : 'ちがう雲を3匹、つづけてタップ'), k: 3, tool: 'spoon' };
      case 'sumo': return n < 2 ? drawMore('雲のすもうが見たい。', 2) : { t: by + '雲を押したまま、べつの雲にぶつけて', k: 2, tool: 'spoon' };
      case 'hito': return ptr.grab && ptr.moved >= 12 ? { t: 'そのまま、まん中へ。\nついたら、指をはなして', k: 1 } : tool === 'bell' ? { t: '「まぜる」に持ちかえて、\n住人を まん中へ運ぼう', k: 2, tool: 'spoon' } : null; /* 「チンッ」では住人をつまめない。文だけでなく「これ」の札も出し、文をタップしても持ちかわるように、手順のひとつにする */
      case 'taxi': return !n ? { t: '雲で出勤したい。まず、雲をかいて', k: 0, tool: 'milk' } : ptr.grab && ptr.moved >= 12 ? { t: '雲の上で、はなして', k: 2 } : { t: (tool === 'bell' ? by : '') + '住人を押したまま、雲の上へ', k: 1, tool: tool === 'bell' ? 'spoon' : '' };
      case 'kazoku': return !n ? { t: '雲の家族が見たい。まず、雲をかいて', k: 0, tool: 'milk' } : { t: n < 4 ? '雲に角砂糖を。4匹まで あと' + (4 - n) + '匹' : '雲に、角砂糖をひとつ あげて', k: n, tool: 'sugar' };
      case 'seiza': return dark ? { t: '夜になった。ココアで、線をひいて', k: 1, tool: 'cocoa' } : { t: '自分の星座がほしい。まず、ココアで夜に', k: 0, tool: 'cocoa' };
      case 'hanabi': return !dark ? { t: '花火が見たい。まず、ココアで夜に', k: 0, tool: 'cocoa' } : { t: ring ? 'その調子。つづけて あと' + Math.max(1, 5 - ring) + '回' : '夜になった。「チンッ」で、ふちを5回つづけて', k: 1, tool: 'bell' };
      case 'ame': return n || st.cloud > (stepKey === 'ame1' ? .08 : .11) ? { t: (wish.aim ? '' : '畑がからから。雨がほしい\n') + '雲に、お湯を長めに そそいで', k: 1, tool: 'hot' } : { t: askText(), k: 0, tool: 'milk' }; /* 雲の子がいれば、お湯だけで雨になる。さかい目で文がちらつかないように、いちど進んだら、ミルクが少し減っても戻さない */
      case 'yuki': return (stepKey === 'yuki1' ? st.heat > .04 : st.rain > .15 && st.heat > .1) ? { t: '雨で、雪がとけちゃう。\nまず「ふーっ」で、冷まして', k: 1, tool: 'blow' } : null; /* お湯の雨がふっている間は、雨が先に選ばれて雪にならない。いちど出したら、冷めるまで文を変えない */
      case 'matsuri': return ring ? { t: 'その調子。つづけて あと' + Math.max(1, 5 - ring) + '回', k: 1, tool: 'bell' } : null;
      case 'domino': { const d = dom.filter(Boolean).length; return !d || domRun ? null : d < 16 ? { t: 'ふちに、角砂糖を あと' + (16 - d) + '個', k: 1, tool: 'sugar' } : { t: 'ならんだ。ひとつタップして、倒して', k: 2, tool: 'sugar' }; }
      case 'kushami': return st.face > .8 ? { t: (tool === 'bell' ? by : '') + '顔の鼻を、3回つついて', k: 1, tool: tool === 'bell' ? 'spoon' : '' } : { t: 'まず手をとめて、顔がうつるのを待って', k: 0 };
      case 'hirune': case 'parade': { const left = Math.ceil((id === 'parade' ? 40 : 20) - st.idle); return st.idle > 2 && left > 0 ? { t: 'そのまま、さわらずに あと' + left + '秒', k: 1 } : null; }
      default: return null;
    }
  }
  function wishText() { // 自分で絵をかく前に雲がいるときは、なぜまだ達成でないのかが分かる文にする
    if (!wish || wishDone > 0) return; if (show) { $('wishText').textContent = '見本の手が、やってみせています'; return; }
    if (st.fest > 0) { const s = wish.odai ? 'お題「' + wish.full + '」' : REST_T + (!firstStep() ? '' : drinkTime() ? '\nこのあとは「のみほす」' : '\nほかの道具をえらぶと、次へ'); /* はじめの一杯では、道しるべがとぎれないように、このあとのことも言う */ stepKey = ''; resting = true; if ($('wishText').textContent !== s) $('wishText').textContent = s; return; } if (resting) { resting = false; nudge(); }
    if (drinkTime()) { stepKey = ''; if ($('wishText').textContent !== LAST) $('wishText').textContent = LAST; return; } const e = $('wishText'), draw1 = wish.w[0] === 'rakugaki' && !save.found.rakugaki;
    const step = draw1 ? null : stepOf(wish.w[0]), k = step ? wish.w[0] + step.k : ''; if (k !== stepKey) { if (k && step.k) { e.classList.remove('step'); void e.offsetWidth; e.classList.add('step'); } stepKey = k; }
    /* 「ねらう天気: 」は、始める前の文にだけ付ける。とちゅうの文にも付けると、はば375pxで3行になる文がある */
    const s = local(step ? (wish.aim && !step.k ? 'ねらう天気: ' : '') + step.t : wish.aim ? 'ねらう天気: ' + wish.t : draw1 && (kumo.list.length || (missed() && tool === 'milk')) /* 最初のひと筆が短すぎたときは、まだ雲がいなくても理由を出す */ ? firstText() : draw1 && tool !== 'milk' ? '「ミルク」をえらんで、空に絵をかいて' : askText()); // ほかの道具では、なぞっても絵にならない
    if (e.textContent !== s) e.textContent = s;
  }
  /* こまったときの目じるし:おねがいに使う道具のボタンに札をつける。1つなら「これ」、いくつもあるときは使う順の数字(足りたら「済」)。
     最初の「絵をかいて」、図鑑でねらった天気、手順がすすんだとき、はじめの一杯ではすぐ、2杯めからのほかのおねがいは20秒たってから出す */
  function poured(q, id) { // その道具のぶんは、もう足りているか(札が「済」になる)
    switch (q) {
      case 'milk': return st.cloud > (id === 'neko' ? .28 : id === 'cappu' ? .16 : .11);
      case 'sugar': return st.snow > .2;
      case 'hot': return st.heat > .42;
      case 'ice': return st.heat < -.2;
      case 'lemon': return st.suns >= 1;
      case 'cinnamon': return st.dust > .09;
      case 'soda': return st.soda > .12;
      case 'berry': return st.berry > .1;
      case 'cocoa': return st.night > .17;
      default: return false; // まぜる・鳴らす・吹くは、その場かぎり
    }
  }
  let wishAge = 0, wantKey = '';
  /* いまのおねがいで使う道具の id の列。おねがいがない間(かなった直後、見本)は null、道具のいらないおねがいでは空。
     suits: その道具の手つきを出してよいか。おねがいとちがう道具の使い方を見せると、どちらに従えばよいか迷うので出さない。雷まつりの間も休む */
  function askTools() {
    if (!wish || wishDone > 0 || show) return null; if (drinkTime()) return [];
    if (wish.odai || (wish.w[0] === 'rakugaki' && !save.found.rakugaki)) return ['milk'];
    const step = stepOf(wish.w[0]); if (step) return step.tool ? [step.tool] : [];
    const id = wish.w.find(q => canGrant({ w: [q] })); return id ? CW.W_BY_ID[id].need : [];
  }
  function suits(id) { if (st.fest > 0 || (wishDone > 0 && !show && (firstStep() === 4 || carryNext()))) return false; /* はじめの一杯で「次は 住人を…」「次は『のみほす』」と言っている間も、べつの手つきは見せない */ const l = askTools(); return !l || l.indexOf(id) >= 0; }
  function wantUi() {
    if (wish && wish.odai && wishDone <= 0 && !introOn && st.fest <= 0) once('odai', 'お題に似せてかくと、似てる度が出る');
    let l = []; const draw1 = !!wish && wish.w[0] === 'rakugaki' && !save.found.rakugaki;
    const step = wish && wishDone <= 0 && !draw1 ? stepOf(wish.w[0]) : null; let id = '';
    if (wish && wishDone <= 0 && !show && !introOn && st.fest <= 0 && !drinkTime() && (draw1 || wish.aim || wish.odai || firstStep() /* はじめの一杯では、おねがいの文と同時に札を出す。お知らせが出ていても待たない */ || wishAge > 20 || (step && step.k))) {
      id = wish.w.find(q => canGrant({ w: [q] })) || '';
      if (step) l = !step.tool || (step.tool === 'spoon' && tool === 'milk') ? [] : [step.tool]; // 雲は「ミルク」でも さわれる
      else if (id) l = CW.W_BY_ID[id].need;
      if ((l.length === 1 && l[0] === tool) || (draw1 && busyAir())) l = []; // もう持っている。はじめの絵の案内では、お知らせや名札が消えてから「これ」を出す(いちどに1つずつ)
    }
    const mark = l.map((q, i) => l.length < 2 ? 'これ' : poured(q, id) ? '済' : String(i + 1)), key = l.join() + mark.join(); $('tray').classList.toggle('guide', l.length === 1 && firstStep() > 0); /* べつの道具に「これ」が付いている間は、いま持っている道具の黄色と、新しい道具の点滅を休ませる(はじめの一杯だけ) */ if (key === wantKey) return; wantKey = key;
    CW.TOOLS.forEach(t => { const i = l.indexOf(t.id), e = btns[t.id]; if (i < 0) e.removeAttribute('data-want'); else e.setAttribute('data-want', mark[i]); });
    if (l.length > 1) once('want', '数字の道具をじゅんに。たりたら「済」になる'); else if (l.length && !draw1 && !firstStep()) once('want1', '「これ」の道具で、おねがいがかなう');
  }
  /* おねがいの文をタップすると、つぎに使う道具を持つ。最初の「ミルクで かいて」も、文を押すだけで始められる */
  $('wish').addEventListener('click', e => {
    if (e.target.closest('#wishShow')) return; au.unlock(); if (mode !== 'play' || !wish || wishDone > 0 || show || introOn || st.fest > 0 || drinkTime()) return;
    let id = ''; if (wish.odai || (wish.w[0] === 'rakugaki' && !save.found.rakugaki)) id = 'milk';
    else { const step = stepOf(wish.w[0]), w = wish.w.find(q => canGrant({ w: [q] })); if (step) id = step.tool === 'spoon' && tool === 'milk' ? '' : step.tool; else if (w) id = CW.W_BY_ID[w].need.find(q => !poured(q, w)) || ''; }
    st.idle = 0; if (!id || id === tool || !btns[id]) { nudge(); return; }
    tool = id; btns[id].classList.remove('fresh'); au.play('tick'); tray(); wishText(); nudge(); if (save.cups < 2) startTry(id);
  });
  /* はじめの一杯で「住人を、まん中へ」のおねがい中に、先に道具で新しい天気を見つけた人は、それを1歩に数えて先へ進める(運びかたが分からなくても、2/4 で止まらない)。
     ミルクやスプーンだけの天気は、運びそこねた指で たまたま出るので数えない。運ぶおねがいは、2杯めからまた出る */
  let passed = false; // passed: この一杯では「住人を、まん中へ」をとばした
  function ownWay(fresh) {
    if (!fresh || wishDone > 0 || !wish || wish.aim || wish.w[0] !== 'hito' || firstStep() < 2 || firstStep() > 3) return false;
    const need = CW.W_BY_ID[st.weather].need; if (wish.w.indexOf(st.weather) >= 0 || !need.some(q => q !== 'milk' && q !== 'spoon')) return false;
    passed = true; grant('空が変わった! その調子'); return true;
  }
  /* はじめの一杯で「次は …」の文が出ている間(wishDone の 3.4 秒)に、もうそのとおりにした人も、1歩に数える。
     手本は文が出て約0.8秒で始まるので、すぐまねをすると、つぎのおねがいが出る前に終わる。数えないと、言われたとおりにしたのに 2/4 のまま、べつのおねがいに変わる。
     2つめは住人を運んだとき、3つめは雨か雪にしたとき(雷まつりは、鳴らしつづけただけでなるので数えない) */
  function quick(fresh) {
    if (!fresh || wishDone <= 0) return false; const n = firstStep(), id = st.weather;
    if (n === 2 && (id === 'hito' || id === 'taxi')) { grant(CW.WISHES.find(w => w.w[0] === id).ok); return true; }
    if ((n === 3 || (n === 2 && !carryNext())) /* 絵より先に住人を運んだ人には、2つめで「道具をかえて、天気を変えて」と出る(nextStep) */ && CW.WISHES.some(w => w.first && w.w[0] !== 'matsuri' && w.w.indexOf(id) >= 0)) { grant('空が変わった! その調子'); return true; }
    return false;
  }
  function checkWish(fresh) { // fresh: いま、はじめて見つけた天気
    if (quick(fresh) || ownWay(fresh) || wishDone > 0 || !wish || wish.odai || wish.w.indexOf(st.weather) < 0) return; grant(wish.aim ? wish.ok : local(wish.ok)); /* 「ねらう」の文は天気の名前なので、そのまま */
  }
  function grant(ok) { // おねがいがかなった
    save.hearts++; store(); wishDone = 3.4; town.love(.5, .56, 9); bump('hearts'); $('wishText').textContent = ok + (st.fest > 0 ? '' : nextStep()); /* まつりが始まったときは1行だけ。次にすることは、まつりのあとに出る */ $('wish').classList.add('ok'); wishUi();
    au.play('heart'); if (!firstStep()) calmToast(townSize() <= town.SLOTS ? 'ハート +1 町に建物がふえた' : 'ハート +1'); /* はじめの一杯では、下のらんのハートと「次は …」だけで伝える */ grow(); if (carryNext() && st.fest <= 0) { town.shut(); town.hush(4); } /* つぎが「住人を まん中へ」のときは、すぐ手本が始まるので、吹き出しを出さない。暗くしたカップに半分かかって、読みにくいため */ else town.say('ありがとう、巨人!', null, true, true); /* お礼は、お知らせと名札が消えてから言う */ tray();
  }
  /* はじめの一杯では、かなった文の下に、次にすることを必ずそえる。1行15文字くらいまで */
  function carryNext() { return firstStep() === 2 && !save.found.hito && !save.found.taxi; } // つぎの一歩が「住人を、まん中へ」か
  function nextStep() {
    const n = firstStep(); return n < 2 ? '' : '\n次は ' + (n === 4 ? '「のみほす」で、底を見て' : carryNext() ? '住人を まん中へ運ぼう' :'道具をかえて、天気を変えて');
  }

  /* ---- 天気 ---- */
  function newsOf(w) { // 雲の子がいるのに「雲もない」と言わないようにする
    if (recall && w.id === 'black') return (recallS.length > 14 ? '予報' : recall) + '「' + recallS + '」当たり?'; /* 幅360pxで1行に入る長さ。長い予報では、見出しを短くする(おわりの「当たり?」が切れないように) */
    const l = kumo.list; if (w.id !== 'black' || drink.id !== 'coffee' || !l.length) return w.news;
    return l.length === 1 ? '「' + l[0].name + '」が、ひとりで さんぽ中の晴れです。' : '雲の子が' + l.length + '匹、さんぽ中の晴れです。';
  }
  function telop() {
    const w = CW.W_BY_ID[st.weather]; $('wname').textContent = show ? showPart || '見本の空' : w.n;
    $('wnews').textContent = show ? 'おわると元のカップに戻る。図鑑にはのらない' : w.id === 'seiza' && sora.myth() ? sora.myth() : newsOf(w);
  }
  function setWeather(id) {
    const w = CW.W_BY_ID[id], fresh = !save.found[id]; if (id !== 'black' && !show) recall = ''; st.weather = id; telop();
    if (show) { town.say(pick(w.say), town.fan(w.m), true); return; } // 見本では、天気を見つけたことにしない
    if (history[history.length - 1] !== w.n) history.push(w.n);
    if (seen.indexOf(id) < 0) seen.push(id);
    if (id === 'hoshizora' || id === 'oboro') once('star', '夜に ココアで線をひくと、星座になる');
    if (id === 'neko') au.play('meow');
    if (id === 'shinkai' && !whaleTold) { au.play('whale'); once('whale', 'くじらをタップしてみて'); }
    if (id === 'hanabi') once('fire', 'ふちを鳴らすと、そこから花火が上がる');
    if (!save.found[id]) {
      const before = count(); save.found[id] = 1; store();
      if (id !== 'black') {
        cupNew++; CW.afure.burst(w.c, early() ? 0 : firstStep() ? 8 : 26); const e = $('telop'); e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); // はじめの一杯では星をへらす。まだ絵をかいていない人には、輪だけ
        au.play('find'); bump('bookBtn'); if (!toasts.length && !early() && !firstStep()) calmToast('新しい天気! ' + count() + ' / ' + CW.WEATHER.length); /* はじめの一杯では、天気の名前は青い帯だけで伝える。お知らせが何枚もつづくと、つぎにすることを見のがす */ // ほかのお知らせが待っているときは、青い帯と「図鑑」の動きだけで伝える
      }
      CW.TOOLS.forEach(t => { if (t.un > before && t.un <= count()) { if (!early()) tellTool(t); /* なにがおきる道具かも、いっしょに伝える(左上の「寒」や「陽」の意味が分かるように) */ btns[t.id].classList.add('fresh'); au.play('unlock'); } }); // 絵をかくまでは、ボタンの色だけで知らせる
      if (count() === CW.WEATHER.length) toast('図鑑コンプリート! あなたは空の店長');
      grow(); tray();
    }
    town.say(pick(w.say), town.fan(w.m), true); checkWish(fresh);
  }
  /* 手をとめて待つ天気。うす雲や夜の空だと、そちらが先に選ばれて出番がこないので、おねがいされている間は先に選ぶ。
     いちど始まったら、さわるまでつづける(昼寝 → パレードの順はそのまま) */
  const CALM = ['parade', 'hirune', 'kagami'].map(id => CW.W_BY_ID[id]);
  function calmSky() {
    const asked = wish && wishDone <= 0 && !show ? CALM.find(x => wish.w.indexOf(x.id) >= 0 && x.ok(st)) : null;
    return asked || (CALM.some(x => x.id === st.weather) && CALM.find(x => x.ok(st))) || null;
  }
  let senseT = 0, whaleTold = false;
  function sense(dt) {
    senseT += dt; if (senseT < .1) return; const d = senseT; senseT = 0; if (trayMoved) { trayMoved = false; relay(); } if (festWas !== st.fest > 0) { festWas = !festWas; wishUi(); } wishText(); wantUi(); $('drink').classList.toggle('call', drinkTime() && !show && wishDone <= 0 && st.fest <= 0);
    if (newsT > 0 && !show && !loudSky()) newsT -= d; if (!show && newsOn() !== newsShown) tray(); /* 帯の「◯◯が使える」を出し入れする。にぎやかな空と手本の間は、しまって時間も止める */
    const m = F.mean, mo = F.motion(), k = Math.min(1, d * 5);
    st.cloud = m.milk; st.dust = m.dust; st.soda = m.soda; st.berry = m.berry; st.night = m.cocoa; st.lemon = m.lemon;
    st.wind += (mo.wind - st.wind) * k; st.spinS += (mo.spin - st.spinS) * k; st.spin = Math.abs(st.spinS);
    st.suns = things.filter(t => t.k === 'lemon' && t.t > .4).length;
    if (town.catHere() !== catOn) { catOn = !catOn; tray(); btns.spoon.classList.toggle('fresh', catOn && tool !== 'spoon'); if (catOn && !petDone) once('cat', '「なでる」をえらんで、顔をなでて'); }
    if (st.fest > .6 && !show && wish && !wish.odai && wishDone <= 0 && wish.w[0] !== 'matsuri' && wish.w[0] !== 'hanabi' && wish.w.indexOf(CW.WEATHER.find(x => x.id !== 'matsuri' && x.id !== 'hanabi' && x.ok(st)).id) >= 0) st.fest = .6; // まつりがなければ、たのまれた天気(雨、雪、降ってきた人など)になるときは、まつりはおひらき。まつりが先に選ばれて、おきているのにかなわない、とならないように
    const w = calmSky() || CW.WEATHER.find(x => x.ok(st));
    if (w.id !== cand) { cand = w.id; candT = 0; } else candT += d;
    if (cand !== st.weather && (candT > (st.shower > 0 && st.rain > .15 ? .1 : .8) /* 雲が雨をふらせたら、天気の名前もすぐ変える */ || w.now || (st.b > .35 && w.need.indexOf('bell') >= 0))) setWeather(cand);
    if (st.weather === 'black' && !show && $('wnews').textContent !== newsOf(CW.W_BY_ID.black)) telop(); // 雲の数が変わった
    const temp = 18 + st.heat * 34 + st.suns * 5 - (st.night > .1 ? 7 : 0) - st.snow * 9;
    $('nums').textContent = firstStep() ? '' : '雲' + /* 数字は、はじめの一杯がおわってから */ Math.round(clamp(st.cloud, 0, 1) * 100) + '%  風' + (st.wind * 40).toFixed(0) + 'm  ' + temp.toFixed(0) + '℃';
  }

  /* ---- 落とすもの ---- */
  const SIZE = { sugar: .05, ice: .062, lemon: .092 }, LIFE = { sugar: 7, ice: 34, lemon: 38 }, MAX = { sugar: 9, ice: 5, lemon: 3 };
  function drop(k, x, y) {
    const same = things.filter(t => t.k === k); if (same.length >= MAX[k]) same[0].life = 0, things.splice(things.indexOf(same[0]), 1);
    things.push({ k, x, y, r: SIZE[k], rot: Math.random() * 6, t: 0, life: LIFE[k], wet: false });
  }
  function moveThings(dt) {
    let ice = 0;
    for (const o of things) {
      o.t += dt;
      if (o.t < .3) continue;
      if (!o.wet) { o.wet = true; if (o.k === 'sugar') st.snow = Math.min(1, st.snow + .07); town.ripple(o.x, o.y, .022); town.splash(o.x, o.y, 12); F.push(o.x, o.y, .1, (Math.random() - .5) * .5, (Math.random() - .5) * .5, .5); au.play(o.k === 'ice' ? 'clink' : 'plop'); if (Math.random() < .4) town.say(pick(['なにか降ってきた!', 'うわ、でかい!', '巨人の落としものだ'])); }
      const s = F.sample(o.x, o.y); o.x += s.u * dt * .8; o.y += s.v * dt * .8; o.rot += st.spinS * dt * 2.5 + .05 * dt;
      const dx = o.x - .5, dy = o.y - .5, d = Math.hypot(dx, dy), lim = .275 - o.r; /* 物のはしが、建物(中心から .24〜.3)のうしろに隠れない所まで。大きい物ほど、まん中寄り */ if (d > lim) { const f = 1 - (d - lim) / d * Math.min(1, dt * 6); o.x = .5 + dx * f; o.y = .5 + dy * f; }
      for (const p of things) if (p !== o && p.wet) { const ex = o.x - p.x, ey = o.y - p.y, l = Math.hypot(ex, ey) + 1e-4, m = (o.r + p.r) * .95; if (l < m) { const f = (m - l) * .25 / l; o.x += ex * f; o.y += ey * f; p.x -= ex * f; p.y -= ey * f; } }
      o.life -= dt * (o.k === 'ice' ? 1 + Math.max(0, st.heat) * 14 : 1);
      if (o.k === 'sugar') st.snow = Math.min(1, st.snow + dt * .04);
      if (o.k === 'lemon') F.addDye('lemon', o.x, o.y, .17, dt * 1.1);
      if (o.k === 'ice') ice++;
    }
    things = things.filter(o => o.life > 0);
    const target = -.3 * ice; if (ice) st.heat += (Math.max(-1, target) - st.heat) * Math.min(1, dt * .45); else st.heat -= Math.sign(st.heat) * Math.min(Math.abs(st.heat), dt * .035);
    st.snow = Math.max(0, st.snow - dt * (.011 + Math.max(0, st.heat) * .1));
    st.shower = Math.max(0, st.shower - dt); st.arc = Math.max(0, st.arc - dt);
    const rain = Math.max(st.shower > 0 ? .4 : 0, clamp((st.cloud - .04) * 3.2, 0, 1) * clamp((st.heat - .03) * 2.4, 0, 1)); st.rain += (rain - st.rain) * Math.min(1, dt * 1.6);
    snowCap += ((st.berry > .08 ? st.snow * .4 : st.snow) - snowCap) * Math.min(1, dt * .8);
    st.b = Math.max(0, st.b - dt * .25); st.fall = Math.max(0, st.fall - dt * .2); st.fest = Math.max(0, st.fest - dt); st.dom = Math.max(0, st.dom - dt); st.born = Math.max(0, st.born - dt); st.family = Math.max(0, st.family - dt);
    if (st.ink && st.shower > 0) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * .42; F.addDye(st.ink, .5 + Math.cos(a) * r, .5 + Math.sin(a) * r, .075, dt * 6); } else if (st.ink && st.rain < .05) st.ink = '';
    st.seiza = Math.max(0, st.seiza - dt); st.ufo = Math.max(0, st.ufo - dt); st.musubi = Math.max(0, st.musubi - dt); st.tv = Math.max(0, st.tv - dt);
    st.sumo = Math.max(0, st.sumo - dt); st.ride = Math.max(0, st.ride - dt); st.all = Math.max(0, st.all - dt);
    for (const v of kumo.update(dt, st, things)) {
      if (v.e === 'note') { if (st.choir <= 0) sing(v.k, v.i, 1, 0); continue; } // 自分の絵を読んで歌う
      if (v.e === 'tint') { // 雲がそまった
        au.play('tint', v.k.v); town.splash(v.k.x, v.k.y, 9, 'rgb(' + kumo.HUE[v.k.hue][0].join(',') + ')');
        if (!show && !save.hues[v.k.hue]) { save.hues[v.k.hue] = 1; store(); toast('「' + v.k.name + '」が ' + v.n + 'になった! ' + Object.keys(save.hues).length + ' / ' + Object.keys(kumo.HUE).length + '色'); }
        continue;
      }
      if (v.e === 'eat') { au.play('munch', v.k.v); town.splash(v.k.x, v.k.y, 5, '#fffdf6'); if (!save.found.kazoku || (wish && wishDone <= 0 && wish.w[0] === 'kazoku')) family(); } // もう満員で ふえないときも、大家族のおねがいがかなうように
      else { au.play('split', v.k.v); toast('雲がふえた! 「' + v.k.name + '」'); family(); }
    }
  }
  /* ---- らくがき雲 ---- */
  let births = 0, cupNew = 0; // cupNew: この一杯で、はじめて見つけた天気の数
  function family() { if (kumo.list.length >= 4) { st.family = 5; senseT = 1; } }
  function finishDrawing() {
    ptr.draw = false; const k = kumo.end();
    if (!k) {
      const m = ptr.moved < 12 && kumo.hit(ptr.ux, ptr.uy); if (m) { power(m); return; } // 雲の体をポンとタップ
      if (ptr.moved < 12) { // ミルクをひとたらし。雲がいれば寄ってくる
        au.play('plop'); town.splash(ptr.ux, ptr.uy, 14, '#fffaf0'); town.ripple(ptr.ux, ptr.uy, .022); town.cheer(); kumo.call(ptr.ux, ptr.uy);
        if (!kumo.list.length) { // 空にまだだれもいなければ、そのしずくが小さな雲になる
          const d = hatch('maru', ptr.ux, ptr.uy); d.s = .15; d.ts = .62; told.tap = true; origin = 'drop'; if (guiding()) { hushToasts(); wishText(); nudge(); } else { toast('しずくから「' + d.name + '」が生まれた'); toast('指でなぞると、かいた形の雲になる'); } return; // はじめての人には、下のらんの文だけで伝える(同じことを2か所に出さない)
        }
      }
      if (save.found.rakugaki) { if (!show && ptr.moved >= 12 && wish && wish.odai && wishDone <= 0 && !odai && toastT <= 0) toast('線が短いみたい。もっと大きく、かいてみて'); return; } /* お題の間は、採点が始まらない理由を伝える */
      if (guiding()) { origin = ptr.moved < 12 ? 'tap' : 'small'; wishText(); nudge(); return; } /* はじめの絵の案内の間は、下のらんの文で、なぜ絵にならないかを毎回伝える */
      if (ptr.moved < 12) once('tap', 'そのまま指でなぞると、雲が生まれる'); else once('small', 'もうすこし大きく、絵をかいてみて');
      return;
    }
    st.born = 4; senseT = 1; au.play('born', k.v); town.ripple(k.x, k.y, .02); town.splash(k.x, k.y, 12, '#fffaf0'); town.cheer();
    if (show) { family(); return; } // 見本の雲は、図鑑にも個展にものせない
    demoOn = false; births++; did('milk', 1.5); const fresh = !save.kinds[k.kind]; save.kinds[k.kind] = 1; store();
    const od = wish && wish.odai && wishDone <= 0 && !odai ? rate(k) : null; if (!od && births > 1 && (told.eat || folkWish() || (fresh && CW.CLOUDS.find(x => x.k === k.kind).tip))) toast(k.title + '「' + k.name + '」が生まれた'); /* 1匹めは、名札だけで伝える(すぐあとに「タップで とくぎ」が出る)。角砂糖と すもうの案内が2枚つづく回(told.eat がまだ)も、名札だけにして、お知らせを3枚つづけない */ sora.judge(k, od); // お題のときは、点数を先に見せる(名前は雲の名札に出る)
    const on = kao.wear(k); if (on) { toast('巨人の「' + on + '」になった!'); town.say(pick([on + 'だ! にあうよ、巨人', on + 'で、だれだか分からない', 'その' + on + '、どこで買ったの?']), null, false); did('hana', 1.5); }
    const tip = fresh && CW.CLOUDS.find(x => x.k === k.kind).tip;
    if (tip) toast(tip); else if (od) { family(); return; } else if (births === 1) toast('絵のかたちが歌になる。タップで とくぎ'); else if (firstStep()) { family(); return; } /* はじめの一杯では、つぎの遊びのコツ(角砂糖、すもう、合唱など)を出さず、下のらんのおねがいに目が向くようにする。コツは2杯めから出る */ else if (!told.eat && !folkWish()) { told.eat = true; toast((drink.names.sugar || '角砂糖') + 'をあげると食べる'); toast('雲を押したまま、べつの雲にぶつけると すもう'); }
    else if (births >= 3 && !save.found.gassho && !told.choirTip && kumo.list.length >= 3) once('choirTip', '3匹つづけてタップすると、合唱になる'); else if (births >= 4 && !told.taxiTip && !save.found.taxi && !folkWish()) once('taxiTip', '住人を押したまま、雲まで運んでみて');
    else if (fresh) toast('雲のかたち ' + Object.keys(save.kinds).length + ' / ' + CW.CLOUDS.length);
    family();
  }
  /* ---- 見立てと星座 ---- */
  function moveSora(dt) {
    const w = sora.update(dt, st, st.bout || st.choir > 0 || !!wed, !!show || busyAir() || loudSky() || carryOn || pickCalm()); /* 雷まつりの間、はじめの一杯の虹や雲の雨の間、住人を運ぶ案内の間は、絵の言いあいと作品名のお知らせを待たせる(見る所が多すぎるため) */ if (!w) return;
    toast('作品名「' + w.title + '」'); au.play('snap'); once('gallery', 'のみほすと、この絵の個展がひらく');
  }
  function finishStar() {
    ptr.star = false; const o = sora.end(); if (!o) { if (ptr.moved >= 12) once('starTip', 'もうすこし長くひくと、星座になる'); return; }
    st.seiza = 7; senseT = 1; did('seiza', 3); au.play('seiza', o.tune); town.cheer(); toast('「' + o.name + '」が生まれた'); if (st.weather === 'seiza') telop();
  }
  /* ---- 雲の合唱:3匹つづけてタップ。1小節ごとに、ひとりずつ声が重なる ---- */
  let choirTaps = [], choirW = 0, choirN = 0;
  function sing(k, i, n, bar) { const d = kumo.sing(k, i); if (d < 0) return; au.play('sing', { d, kind: k.kind, n, bar }); if (mode !== 'bottom') town.beat(d); } // 歌の高さに合わせて、町の家が光る
  function startChoir() {
    st.choir = 15.4; choirW = .45; choirN = 0; choirTaps = []; senseT = 1; kumo.list.forEach(k => { k.read = 99; k.hop = 1; }); town.cheer(); au.play('sparkle');
    once('choir', '雲を押したまま上げると、高い声になる');
  }
  function moveChoir(dt) {
    if (st.choir <= 0) return; const l = kumo.list; st.choir -= dt; st.idle = 0;
    if (st.choir <= 0 || !l.length) { st.choir = 0; town.cheer(); au.play('cheer'); town.say(town.line('encore')); return; }
    choirW -= dt; if (choirW > 0) return; choirW += .19;
    const s = choirN++, bar = s >> 3, on = l.slice(0, 1 + bar); on.forEach(k => { k.joy = Math.max(k.joy, .5); sing(k, s % 8, on.length, bar); if (s % 4 === 0 && k.hop <= 0) k.hop = .7; });
    if (s % 8 === 0) au.play('bass', bar); if (s % 4 === 2 && s > 8) au.play('clap');
  }
  /* ---- 雲ずもう:はなした雲が、べつの雲に当たると始まる ---- */
  let flung = null, yokozuna = false;
  function stopBout() { CW.sumo.stop(); odai = null; flung = null; st.bout = false; st.sumo = 0; endWed(); CW.kyaku.stop(); kao.reset(); st.sneeze = 0; }
  function pushBout() { if (!CW.sumo.tap()) return; did('sumo', .5); au.play('push'); town.splash(.5 + (Math.random() - .5) * .08, .5, 2, '#fffaf0'); }
  function moveBout(dt) {
    if (flung) {
      const k = flung.k; flung.t -= dt;
      if (flung.t <= 0 || k.held || kumo.list.indexOf(k) < 0) flung = null;
      else if (!ptr.down && st.choir <= 0 && !wed) {
        const near = Math.hypot(k.vx, k.vy) > .4 ? .16 : .125, foe = kumo.list.find(o => o !== k && Math.hypot(o.x - k.x, o.y - k.y) < near);
        if (foe && CW.sumo.start(k, foe)) { flung = null; choirTaps = []; au.play('hyoshi'); town.ripple(.5, .5, .02); hushToasts(true); once('sumo', 'カップを連打! 黄色い印が、きみの雲'); }
      }
    }
    const ev = CW.sumo.update(dt); st.bout = CW.sumo.on(); if (st.bout) { st.sumo = 5; st.idle = 0; }
    if (!ev) return;
    if (ev.e === 'go') { au.play('drum', 1); town.cheer(); town.ripple(.5, .5, .025); }
    else if (ev.e === 'end') {
      au.play('cheer'); au.play('drum', .8); town.cheer(); town.ripple(ev.z.x, ev.z.y, .025); town.splash(ev.z.x, ev.z.y, 14, '#fffaf0'); hushToasts(true);
      toast('「' + ev.w.name + '」の勝ち! ' + ev.waza); if (ev.win) toast(ev.rank === '横綱' ? '横綱になった! もう敵なし' : ev.rank + 'に 昇進!'); else toast(local('角砂糖で大きくすると、強くなる'));
      if (!show && ev.win && ev.rank === '横綱' && !yokozuna) { yokozuna = true; save.hearts++; store(); toast('横綱のごほうび ハート +1'); grow(); tray(); }
    }
  }
  /* ---- 雲の結婚式:ハート雲のとくぎ。近くの2匹が並んで、両親の絵をまぜた子が生まれる ---- */
  let wed = null; const WED = [1.3, 3, 4.6, 6, 8.6];
  function startWed(k) {
    const l = kumo.list.filter(o => o !== k && !o.held).sort((p, q) => Math.hypot(p.x - k.x, p.y - k.y) - Math.hypot(q.x - k.x, q.y - k.y)); town.love(k.x, k.y, 9); choirTaps = [];
    if (!l.length) { kumo.poke(k, 'だれか いないかな'); toast('雲がもう1匹いると、結婚式になる'); return; }
    let a = l[0], b = l[1]; if (!b) b = k; else { k.goal = [.5, .3]; k.tag = 'みなさん 静粛に'; k.tagT = 1.6; } if (a.x > b.x) { const t = a; a = b; b = t; }
    a.goal = [.405, .5]; b.goal = [.595, .5]; a.wed = 1; b.wed = 2; wed = { a, b, t: 0, n: 0 }; st.party = 1; senseT = 1; did('wed', 3); hushToasts(true); toast('「' + a.name + '」と「' + b.name + '」の結婚式!'); au.play('bells'); town.cheer();
  }
  function endWed() { if (!wed) return; wed = null; st.party = 0; for (const k of kumo.list) { k.goal = null; k.wed = 0; } }
  function moveWed(dt) {
    if (!wed) return; const a = wed.a, b = wed.b; if (kumo.list.indexOf(a) < 0 || kumo.list.indexOf(b) < 0) { endWed(); return; }
    wed.t += dt; st.party = 1; st.idle = 0; if (Math.random() < dt * 9) { const q = Math.random() * TAU; CW.kyaku.confetti(.5 + Math.cos(q) * .33, .5 + Math.sin(q) * .33, 1, [pick(['#ffc4d0', '#fff6e0', '#ff9db0'])]); }
    if (wed.n >= WED.length || wed.t < WED[wed.n]) return;
    switch (wed.n++) {
      case 0: kumo.poke(a, pick(['ずっと ふわふわで いよう', '雨の日も いっしょに', '毎朝 角砂糖を はこびます'])); au.play('pyu', a.v); break;
      case 1: kumo.poke(b, pick(['はい、よろこんで', '蒸発するまで いっしょ', '風の日は 手をつなごう'])); au.play('pyu', b.v); break;
      case 2: a.hop = b.hop = 1; a.joy = b.joy = 4; a.tag = b.tag = 'ちゅっ'; a.tagT = b.tagT = 1.2; au.play('chu', b.v); town.love((a.x + b.x) / 2, (a.y + b.y) / 2, 20); town.ripple(.5, .5, .022); town.cheer(); break;
      case 3: {
        const k = kumo.child(a, b); if (!k) { toast('空が満員。ふたりで なかよくね'); break; }
        k.goal = [.5, .66]; au.play('born', k.v); town.splash(k.x, k.y, 12, '#fffaf0'); town.ripple(k.x, k.y, .02); toast('「' + k.name + '」が生まれた!'); toast('形も歌も、両親に半分ずつ似てる'); family(); break;
      }
      default: au.play('cheer'); town.cheer(); endWed();
    }
  }
  /* テレビ雲:まだ見ていない天気の出し方を教える */
  function tvNews(k) {
    st.tv = 7; senseT = 1; au.play('news'); const l = CW.WEATHER.filter(w => !save.found[w.id] && w.id !== 'kami' && w.id !== 'tv' && canGrant({ w: [w.id] }));
    if (!l.length) { k.tag = '全国的に、もう見た天気'; k.tagT = 3; return; } const w = pick(l); k.tag = hintOf(w); k.tagT = 5;
    if (!show && (!wish || wish.w.indexOf('tv') < 0)) { target(w); toast('天気のコツを、下のらんに出した'); }
  }
  /* ---- 空のお客 ---- */
  function visit(o) {
    const g = CW.GUESTS.find(q => q.k === o.k), first = !save.guests[o.k]; did('visit', 2.4); town.ripple(o.x, o.y, .012);
    if (first) {
      save.guests[o.k] = 1; const n = Object.keys(save.guests).length; toast('空のお客「' + g.n + '」 ' + n + ' / ' + CW.GUESTS.length); au.play('find');
      if (n === CW.GUESTS.length) { save.hearts++; toast('お客が全員そろった! ハート +1'); grow(); tray(); } store();
    }
    if (o.k === 'tori') { au.play('chirp'); kumo.list.forEach(k => { k.joy = 1; k.hop = Math.max(k.hop, .6); }); }
    else if (o.k === 'kami') { au.play('whee', 500); toast('手紙「' + pick(CW.LETTERS) + '」'); }
    else if (o.k === 'ufo') { au.play('beam'); st.ufo = 7; senseT = 1; }
    else if (o.k === 'fusen') { au.play('bang'); town.cheer(); kumo.scare(); }
    else au.play('pyu', 520);
  }
  function moveGuests(dt) {
    const early = !save.found.rakugaki && T < 60; // はじめての人には、まず雲。お客は、絵をかいたあとか1分たってから来る
    const ev = CW.kyaku.update(dt, early || pickNew() || (wishDone > 0 && !!firstStep()) || introOn || !!show || st.bout || st.choir > 0 || st.fest > 0 || !!wed || ptr.draw, save.guests, wish && wishDone <= 0 && wish.w[0] === 'ufo' ? 'ufo' : '', things, !!show); if (!ev) return;
    if (ev.e === 'let') { au.play('whee', ev.f.v); if (ev.f.m === 'fall') town.say(town.line('back'), ev.f); return; }
    au.play('plop'); town.splash(ev.x, ev.y, 18, '#e0a864'); town.ripple(ev.x, ev.y, .026); town.cheer(); // ドーナツが落ちた。雲がみんなで食べる
    kumo.list.forEach(k => { k.hop = 1; k.joy = 1.3; k.tg = Math.min(1.5, k.tg + .1); k.tag = 'もぐもぐ'; k.tagT = 1.5; }); if (kumo.list.length) au.play('munch', kumo.list[0].v);
  }
  // はじめのうちに雲へ会えなかった人のところへは、まいごの雲がやってくる
  let strayT = 0;
  function moveStray(dt) {
    if (introOn || show || ptr.down || kumo.list.length) { strayT = 0; return; } strayT += dt; if (strayT < 4) return;
    strayT = 0; const k = hatch(pick(['nyoro', 'maru', 'giza']), .5, .42); origin = 'stray'; if (guiding()) { wishText(); nudge(); } else toast('まいごの「' + k.name + '」が やってきた');
  }
  // かたちごとの とくぎ。つづけて押したときは、自分の歌を歌う
  function power(k) {
    st.idle = 0; if (wed) { kumo.poke(k, 'おめでとう!'); au.play('pyu', k.v); return; }
    if (st.choir > 0) { kumo.poke(k, 'ラララ'); au.play('pyu', k.v); return; }
    choirTaps = choirTaps.filter(q => q.k !== k && q.t > T - 6 && kumo.list.indexOf(q.k) >= 0); choirTaps.push({ k, t: T });
    if (choirTaps.length >= 3) { kumo.poke(k, 'せーの!'); startChoir(); return; }
    if (k.cool > 0) { kumo.poke(k); k.read = -.5; return; } au.play('pyu', k.v);
    k.cool = 2.4; kumo.poke(k, CW.CLOUDS.find(x => x.k === k.kind).word); town.ripple(k.x, k.y, .016);
    const who = town.rider(k); if (who) town.say(town.line('ridepow'), who);
    switch (k.kind) {
      case 'maru': // そまった雲は、その色の雨をふらせて空までそめる
        st.shower = 4.5; st.ink = k.hue === 'milk' ? '' : k.hue; if (st.ink) once('ink', '色つきの雨が、空をそめる'); break;
      case 'nyoro': st.arc = 4.5; au.play('sparkle'); break;
      case 'giza': st.b = 1; senseT = 1; au.play(town.strike(st), .6); break;
      case 'guru': F.swirl(1.3); au.play('whee', k.v); break;
      case 'heart': if (!show && wish && wishDone <= 0 && wish.w[0] === 'gassho' && kumo.list.length >= 3) { kumo.poke(k, 'ラ…'); break; } startWed(k); break; // 合唱をたのまれている間は、3匹めを待つ(式が始まると合唱にならない)
      case 'sankaku': st.musubi = 7; senseT = 1; au.play('sparkle'); town.cheer(); town.splash(k.x, k.y, 14, '#ffffff'); break;
      case 'shikaku': tvNews(k); break;
      case 'hoshi': au.play(town.shoot()); town.splash(k.x, k.y, 14, '#ffe27a'); break;
      default: st.snow = Math.min(1, st.snow + .24); town.splash(k.x, k.y, 16, '#ffffff');
    }
  }

  /* ---- 水面にうつる巨人の顔 ---- */
  const kao = CW.kao; let noseTold = false;
  function moveKao(dt) {
    st.sneeze = Math.max(0, st.sneeze - dt);
    const ev = kao.update(dt, { drink: mode === 'drink', bite: modeT / GULP % 1, show: mode === 'play' && st.idle > 7 && st.wind < .25 && !ptr.down && !wantDemo(), block: introOn || !!show || st.bout || st.choir > 0 || st.fest > 0 || !!wed || catOn || st.weather === 'shinkai', sleep: st.idle > 20, x: (ptr.hx - cx) / R, y: (ptr.hy - cy) / R }); // ネコやくじらが いるときは出ない
    st.face = kao.alpha();
    if (mode === 'play' && !noseTold && st.face > .8 && st.idle > 7) { noseTold = true; if (!save.found.kushami) toast('水面に きみの顔。鼻をつついてみて'); }
    if (ev !== 'blast') return;
    au.play('achoo'); st.sneeze = 7; senseT = 1; did('hana', 4); town.blast(); F.radial(.5, .555, .46, 1.7);
    for (const r of [.03, .022, .014]) town.ripple(.5, .555, r); town.splash(.5, .56, 26, '#ffffff');
    for (const k of kumo.list) { if (k.held) continue; const dx = k.x - .5, dy = k.y - .55, d = Math.hypot(dx, dy) + .01; k.vx = dx / d * 1.5; k.vy = dy / d * 1.5; k.hop = 1; k.tag = pick(['ひゃ〜', 'とばされた', 'おだいじに']); k.tagT = 2; }
    for (let i = 0; i < 20; i++) { const a = Math.random() * TAU, q = Math.random() * R * .5; puffAt(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 1); }
  }
  function tickle() { const e = kao.tickle(); did('hana', 1); au.play(e); town.say(town.line(e)); if (e === 'inhale') F.radial(.5, .555, .46, -.5); }

  /* ---- 見本:指がなぞって、雲が生まれるところを見せる ---- */
  let demoOn = false, demoT = -.4;
  /* 最初にカップへふれるまでは、案内を1つにしぼる(おねがい・のみほす・吹き出しは出さない) */
  let introOn = true, greetT = 0; // greetT: 最初のあいさつまでの秒数。お知らせも名札も吹き出しも出ていない間だけ、へっていく
  function moveGreet(dt) {
    if (askT > 0 && !show && (askT -= dt) <= 0) { recall = ''; town.say('はずれか… つぎは 当てます', town.named(SORA), true); }
    if (greetT <= 0 || show || st.fest > 0 || busyAir() || town.talking() || st.bout || st.choir > 0 || wed) return; greetT -= dt; if (greetT <= 0 && !askForecast()) town.say(greet(), null, true);
  }
  const SORA = '予報士のソラ', HIT = ['当たった!? はじめてだ!', 'やった! 給料 上がるかも', 'ほらね! …え、ほんとに?'];
  function askForecast() { // べつの日に来た人への、最初のあいさつ。聞くのは一度だけ
    if (!save.fc || save.day >= today()) return false; save.fc = ''; store();
    if (!town.ask(SORA, 'この前の予報、当たってたら つついて!', HIT, 9)) { recall = ''; return false; } /* 予報士が空を飛んでいて聞けなかったときは、青い帯の「当たり?」もしまう。残すと、答えようのない問いかけがずっと出たままになる */ askT = 9; return true;
  }
  function hitForecast() { askT = 0; recall = ''; au.play('cheer'); town.cheer(); town.love(.5, .5, 9); }
  function tellShow() { // 手がとまった人に、見どころショーがあることを一度だけ知らせる
    if (told.show || introOn || show || st.fest > 0 || st.idle < 13 || !save.found.rakugaki || count() > 12 || busyAir()) return; once('show', '「?」から、見どころショーが見られる'); bump('helpBtn');
  }
  let teaseT = 0, teaseN = 0, teaseD = -1;
  function moveTease(dt) { // さわるまでの間、できることを1つずつ見せる。最初の文は、少し長く出す。文に合わせて、カップの中でも同じことがおきる
    if (!introOn || show) return; teaseT += dt; const now = CW.TEASE[teaseN % CW.TEASE.length];
    if (now.indexOf('家は') === 0) { const d = Math.floor(teaseT / .17); if (d !== teaseD && d < 10) { teaseD = d; town.beat(d); } } // 家が順に光ってはねる
    if (teaseT < (teaseN ? 3.4 : 5.5)) return;
    teaseT = 0; teaseD = -1; teaseN++; const e = $('tease'), s = CW.TEASE[teaseN % CW.TEASE.length]; e.textContent = local(s); e.classList.remove('turn'); void e.offsetWidth; e.classList.add('turn');
    $('tray').classList.toggle('tell', s.indexOf('道具を') === 0); // 「青い札」の文の間は、道具の左上の札がはずむ
    if (s.indexOf('住人は') === 0) town.spotlight(3.4); else if (s.indexOf('家は') !== 0) town.wave();
  }
  function endIntro() { if (!introOn) return; introOn = false; $('panel').classList.remove('first'); $('tray').classList.remove('tell'); tray(); /* 青い札の説明を、つぎの道具の案内に戻す */ town.shut(); greetT = .2; if (Math.abs($('stage').getBoundingClientRect().height - box.height) > 1) relay(); }
  /* はじめての一杯では、見本の手がかいた絵が、そのまま最初の一匹になる */
  let guest = false;
  function hatch(kind, x, y) { guest = true; const k = kumo.spawn(kind, x, y); town.ripple(x, y, .02); town.splash(x, y, 12, '#fffaf0'); town.cheer(); au.play('born', k.v); return k; }
  const wantDemo = () => !show && mode === 'play' && tool === 'milk' && !ptr.down && (demoOn || (!save.found.rakugaki && !(wish && /^(kagami|kushami)$/.test(wish.w[0])))); // 顔をねらっている間は、見本をひかえる
  let handCv = null; const HAND = .2; // HAND: 見本の手の大きさ(カップの半径の何倍か)。.25 では、手のひらが水面のまん中から右上をかくす
  function hand(x, y, s, flip) { // ゆびさきが (x, y)。1枚の絵にしておくと、半透明にしても骨がすけない。flip: 左下からのびる手(左右を裏がえす)
    if (!handCv) { handCv = document.createElement('canvas'); handCv.width = 280; handCv.height = 340; paintHand(handCv.getContext('2d')); }
    const k = s / 128; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(handCv, -48 * k, -48 * k, 280 * k, 340 * k); c.restore();
  }
  function paintHand(c) {
    c.save(); c.translate(48, 48); c.rotate(-.3); c.scale(128, 128); c.lineCap = c.lineJoin = 'round';
    const bones = [[.27, 0, .15, 0, 1], [.27, .27, .8, .28, 1.05], [.27, .53, .86, .54, 1.1], [.26, -.02, 1.25, -.34, .95], [.62, .2, 1.25, .34, 1.3]];
    for (const [o, col] of [[.15, '#2a1a14'], [0, '#fff3df']]) for (const b of bones) { c.strokeStyle = col; c.lineWidth = b[0] + o; c.beginPath(); c.moveTo(b[1], b[2]); c.lineTo(b[3], b[4]); c.stroke(); }
    c.strokeStyle = '#2a1a14'; c.lineWidth = .055; c.beginPath(); c.moveTo(.14, .72); c.lineTo(.14, 1.02); c.moveTo(.41, .78); c.lineTo(.41, 1.04); c.stroke();
    c.fillStyle = '#d23c26'; c.lineWidth = .08; c.beginPath(); c.rect(-.12, 1.6, .86, .34); c.fill(); c.stroke(); c.restore();
  }
  let demoTag = null; // 見本の札の場所。吹き出しがよける
  let kaoTag = null, boutTag = null; // うつった顔の札と、取組のかけ声の札の場所(1コマ前)。住人の吹き出しがよける
  function drawDemo() {
    demoTag = null; if (clean || !wantDemo() || demoT <= 0) return;
    const L = 4.4, t = demoT % L, kind = ['maru', 'heart', 'nyoro'][(Math.floor(demoT / L) + (guest ? 1 : 0)) % 3], p = kumo.sample(kind), X = q => cx + q[0] * 2 * R, Y = q => cy + (q[1] - .1) * 2 * R;
    let e = clamp((t - .25) / 1.8, 0, 1); e = e * e * (3 - 2 * e); const m = e * (p.length - 1), i = Math.min(p.length - 2, m | 0), tip = [p[i][0] + (p[i + 1][0] - p[i][0]) * (m - i), p[i][1] + (p[i + 1][1] - p[i][1]) * (m - i)];
    if (t < 2.25) {
      c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(p[0]), Y(p[0])); for (let n = 1; n <= i; n++) c.lineTo(X(p[n]), Y(p[n])); c.lineTo(X(tip), Y(tip));
      c.strokeStyle = 'rgba(40,18,8,.55)'; c.lineWidth = R * .1; c.stroke(); c.strokeStyle = '#fffdf6'; c.lineWidth = R * .055; c.stroke();
    } else if (kumo.list.length) { // もう雲がいるときは、線だけ見せて消す(見本の雲が増えたように見えないように)
      const k = 1 - (t - 2.25) / .7; if (k > 0) { c.globalAlpha = k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const q of p) c.lineTo(X(q), Y(q)); c.strokeStyle = '#fffdf6'; c.lineWidth = R * (.055 + (1 - k) * .05); c.stroke(); c.globalAlpha = 1; }
    } else { const k = t - 2.25, g = Math.min(1, (L - t) * 4) * (k < .3 ? .7 + k * 1.5 : 1 + Math.exp(-(k - .3) * 5) * .15); kumo.ghost(c, cx, cy, R, kind, .5, .4 - Math.abs(Math.sin(k * 5)) * .02, Math.max(.02, g), k < .9 ? 1 : 0); }
    if (t < 2.3) { const q = clamp((t - 2.05) / .25, 0, 1); c.globalAlpha = Math.min(1, t * 5) * (1 - q); hand(X(tip) + q * R * .12, Y(tip) + q * R * .16, R * HAND); c.globalAlpha = 1; } /* 線は 2.05 秒でかきおわる。手はすぐ引っこめて、雲が生まれる所を見せる */
    /* 札は、カップの上の皿に出す。水面に出すと、雲や建物をかくす。お知らせも同じ所に出るので、その間は休む */
    if (!introOn && toastT <= 0) demoTag = town.label(kumo.list.length ? 'きみも なぞって、絵をかいてね' : t < 2.25 ? '指でなぞって、絵をかいてね' : '絵が、歌う雲になる!', cx, Math.max(box.top + 15, cy - R * 1.16),'#ffd24a', '#2a1a14', box.left, box.right);
  }

  /* ---- 手つき:えらんだ道具の使い方(まわす・タップ・長押し・ふちをタップ)を、カップの上で手が短くやってみせる ----
     絵だけで、天気も記録も変えない。カップにさわると消える。その道具を一度使ったら、もう出ない */
  const TRY_HOW = { spoon: 'turn', sugar: 'tap', ice: 'tap', lemon: 'tap', bell: 'rim' }, TRY_SEC = 3.5;
  const TRY_COL = { spoon: '#fff6e0', sugar: '#ffffff', hot: '#ff9a5c', bell: '#ffe25a', blow: '#e4f6ff', ice: '#a9e2f5', lemon: '#ffd93a', cinnamon: '#e9b877', soda: '#6fd0f0', berry: '#ff6b7d', cocoa: '#b79cf0' };
  const handy = {}; let tryId = '', tryAt = 0, tryP = [.5, .5], tryBox = null; // handy: もう使った道具 / tryBox: 手の場所。吹き出しがよける
  function startTry(id) {
    tryId = ''; if (show || mode !== 'play' || id === 'milk' || handy[id] || st.bout || !suits(id) || (id === 'spoon' && (catOn || picking()))) return; // ミルクには、絵の見本がある。「なでる」の間と、住人を運ぶ案内の間は、まぜる手を見せない
    tryId = id; tryAt = T + .12; tryTurn = 0; aimTry();
  }
  /* 手を出す場所。指先と、手のひら(指先の右下。tryFlip なら左下)の両方が、雲の体ぜんぶと建物から、いちばん離れる所をえらぶ。
     少しかかる所しかなければ半透明(tryDim .5)、大きくかかる所しかなければ出さない(tryDim 0)。長さは水面の座標(カップの直径が1) */
  const TRY_S = .21, PALM = [.015, .13, .03, .215]; // TRY_S: 手の大きさ(カップの半径の何倍か) / PALM: 指先から見た手のひらの、うしろ・前・上・下
  let tryTurn = 0, tryFlip = false, tryDim = 1, tryK = null, tryD = [0, 0]; // tryTurn: 何回めのタップか / tryK, tryD: お湯をかける雲と、そこから指先までのずれ
  function roomFor(p, flip, blobs, homes, touch) { // まわりとのすき間。負なら、かかっている深さ。touch: 指先は雲にふれてよい
    const x0 = p[0] - (flip ? PALM[1] : PALM[0]), x1 = p[0] + (flip ? PALM[0] : PALM[1]), y0 = p[1] + PALM[2], y1 = p[1] + PALM[3]; let m = .06;
    for (const q of blobs) { m = Math.min(m, Math.hypot(q[0] - clamp(q[0], x0, x1), q[1] - clamp(q[1], y0, y1)) - q[2]); if (!touch) m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1]) - q[2] - .045); }
    for (const o of homes) m = Math.min(m, Math.max(o.x0 - x1, x0 - o.x1, o.y0 - y1, y0 - o.y1), Math.hypot(p[0] - clamp(p[0], o.x0, o.x1), p[1] - clamp(p[1], o.y0, o.y1)) - .03);
    return m;
  }
  function aimTry() {
    const blobs = kumo.body(), homes = town.homes(); let best = -9; tryP = [.47, .4]; tryFlip = false; tryDim = 1; tryK = null;
    if (tryId === 'bell') return; if (tryId === 'spoon') { tryDim = blobs.length ? .6 : 1; return; } // ふちをたたく手は、いつもカップのいちばん下。まぜる手は、ぐるっと回るので、雲がいれば透かす
    const go = (p, flip, touch) => { const m = roomFor(p, flip, blobs, homes, touch) - Math.hypot(p[0] - .5, p[1] - .45) * .02; if (m > best) { best = m; tryP = p; tryFlip = flip; } };
    if (tryId === 'hot' && kumo.list.length) { // お湯は、雲にかけると雨になる。指先は、雲のふちにふれる所
      const k = tryK = kumo.list[0]; for (const [a, flip] of [[.5, false], [.3, false], [.1, false], [.5, true], [.7, true], [.9, true]]) {
        const co = Math.cos(a * Math.PI), si = Math.sin(a * Math.PI); let d = .04; while (d < .3 && blobs.some(q => Math.hypot(k.x + co * d - q[0], k.y + si * d - q[1]) < q[2] - .012)) d += .01;
        go([k.x + co * d, k.y + si * d], flip, true);
      }
      tryD = [tryP[0] - k.x, tryP[1] - k.y];
    } else for (let y = .3; y < .6; y += .04) for (let x = .3; x < .71; x += .04) { go([x, y], false); go([x, y], true); }
    tryDim = best < -.055 ? 0 : best < -.02 ? .5 : 1;
  }
  function drawTry() {
    tryBox = null; if (!tryId || clean) return; if (T - tryAt < TRY_SEC - .33 && !suits(tryId)) tryAt = T - TRY_SEC + .33; /* とちゅうで、おねがいが べつの道具に変わったら、すっと消す */ const t = T - tryAt;
    if (t > TRY_SEC || ptr.down || show || mode !== 'play' || tool !== tryId || st.bout || (tryId === 'spoon' && (catOn || picking()))) { tryId = ''; return; } if (t < 0) return; /* 手つきのとちゅうで「住人を、まん中へ」に変わったら、まぜる手は引っこめる */
    const how = TRY_HOW[tryId] || 'hold'; if (tryK) { if (kumo.list.indexOf(tryK) < 0) aimTry(); else tryP = [tryK.x + tryD[0], tryK.y + tryD[1]]; } else if (how === 'tap' && Math.floor(t / 1.1) !== tryTurn) { tryTurn = Math.floor(t / 1.1); aimTry(); } /* 雲は動くので、お湯は雲についていき、タップは1回ごとに場所をえらびなおす */
    if (!tryDim) return; const a = clamp(Math.min(1, t * 5, (TRY_SEC - t) * 3), 0, 1) * tryDim, col = TRY_COL[tryId]; let x = cx + (tryP[0] - .5) * 2 * R, y = cy + (tryP[1] - .5) * 2 * R, lift = 0;
    c.save(); c.lineCap = 'round';
    const dot = (px, py, z, k) => { c.globalAlpha = a * k; c.beginPath(); c.arc(px, py, Math.max(.5, z), 0, TAU); c.fillStyle = col; c.fill(); }; // ふちの線は付けない。うすくなるとき、灰色の点に見える
    const spark = (i, q) => { // 指の先から出る粒。「ふーっ」だけは、上へ流れる
      const n = i / 8 * TAU + .3, d = R * (.07 + q * .2); if (tryId === 'blow') dot(x + (i - 3.5) * R * .035, y - R * (.05 + q * .34), R * .018, 1 - q); else dot(x + Math.cos(n) * d, y + Math.sin(n) * d, R * .022, 1 - q);
    };
    if (how === 'turn') {
      const g = t / 1.1 * TAU - Math.PI / 2, z = R * .24, my = cy - R * .08; x = cx + Math.cos(g) * z; y = my + Math.sin(g) * z;
      const len = Math.min(4.2, t / 1.1 * TAU); c.strokeStyle = col; for (let i = 0; i < 12; i++) { c.globalAlpha = a * .75 * (1 - i / 12); c.lineWidth = R * .05 * (1 - i / 16); c.beginPath(); c.arc(cx, my, z, g - len * (i + 1) / 12, g - len * i / 12); c.stroke(); }
    } else if (how === 'hold') {
      const k = Math.min(1, t / .3); lift = 1 - k; if (k >= 1) { for (let i = 0; i < 8; i++) spark(i, (t * .9 + (i * 5 % 8) / 8) % 1); c.globalAlpha = a * .9; c.strokeStyle = col; c.lineWidth = R * .022; c.beginPath(); c.arc(x, y, R * .085, -Math.PI / 2, -Math.PI / 2 + TAU * clamp((t - .3) / 2.2, 0, 1)); c.stroke(); } // 輪がのびる:押しつづける合図
    } else {
      if (how === 'rim') { const p = onEdge(.5 * Math.PI); x = p[0]; y = p[1]; } // カップのいちばん下。手は皿の上に出るので、町と住人をかくさない
      const k = t % (how === 'rim' ? .62 : 1.1) / (how === 'rim' ? .62 : 1.1); lift = k < .3 ? 1 - k / .3 : k < .5 ? 0 : (k - .5) / .5;
      if (how === 'tap') { // タップすると、角砂糖・氷・レモンが上から落ちてきて、とける。輪は、水に落ちたあとに1つだけ
        const s = (k - .3) * 1.1, q = (s - .3) / .47; if (s > 0) drawThing({ k: tryId, t: s, r: SIZE[tryId] * .8, x: tryP[0], y: tryP[1], rot: .3, life: { sugar: 6.5, ice: 17, lemon: 3 }[tryId] * (1 - clamp(q, 0, .98)) }, R);
        if (q > 0) { c.globalAlpha = a * (1 - q) * .8; c.strokeStyle = '#fff6e0'; c.lineWidth = R * .014; c.beginPath(); c.arc(x, y, R * (.1 + q * .1), 0, TAU); c.stroke(); }
      } else if (k > .3) { const q = (k - .3) / .7; for (let i = 0; i < 8; i++) spark(i, q); c.globalAlpha = a * (1 - q); c.strokeStyle = col; c.lineWidth = R * .02; c.beginPath(); c.arc(x, y, R * (.04 + q * .13), 0, TAU); c.stroke(); }
    }
    c.globalAlpha = a * .95; hand(x + lift * R * (tryFlip ? -.05 : .05), y + lift * R * .08, R * TRY_S, tryFlip); c.restore();
    tryBox = { x0: x - R * (tryFlip ? .3 : .1), x1: x + R * (tryFlip ? .1 : .3), y0: y - R * .1, y1: y + R * .44 };
  }

  /* ---- 「住人を まん中へ運ぼう」の手本 ----
     カップの中を少し暗くし、まん中の輪へ向かう点線の矢印と、うすい住人をつまんで運ぶ手を、CARRY 秒 × CARRY_N 回だけ見せる。
     文だけでは「まん中」がどこか伝わらないため。絵だけで、天気も住人も動かさない。さわっている間はかくれる。
     「次は 住人を…」の文が出て約0.8秒で始まる(虹や雲の雨の間も待たない。カップの中を暗くするので、虹にまぎれない)。おわると、住人を指す札(town.mark)に替わる。
     手本の間(carryOn)は、住人のひとりごと(town.quiet)、絵の言いあい(moveSora)、ためたお知らせ(runToast)も待たせる */
  const CARRY = 2.3, CARRY_N = 3; let carryT = 0, carryOn = false, carryBox = null, ghostCv = null, ghostI = -1; // carryBox: 手の行き先。吹き出しがよける
  const CARRY_WAIT = 2.6; let carryHold = 0, carryK = 0; // carryHold: 返事を待っている秒数 / carryK: 手本の見え方(0 → 1。待ったあとも、ふわっと出す)
  function moveCarry(dt) {
    const soon = mode === 'play' && !show && !introOn && !st.bout && !demoOn && tool !== 'bell' && wishDone > 0 && wishDone < 2.6 && carryNext() && !passed, end = CARRY * CARRY_N;
    if (show) { carryT = end; carryOn = false; return; } // 「見本」を見た人には、くりかえさない
    if (!soon && !picking()) { carryT = 0; carryOn = false; return; }
    if (ptr.grab && ptr.moved >= 12) carryT = end; // もう運べている
    if (st.fest > 0) { carryOn = false; return; }
    /* 雲や住人をタップした返事が出ている間は、手本をしまって待つ(長くても CARRY_WAIT 秒)。手本の間はひとりごとが休みなので、ここで出ている文字は返事だけ。重ねると、返事は暗くなって手にかくれ、どちらも読めない */
    const said = carryOn && !ptr.down && (town.talking() || kumo.list.some(k => k.tagT > .4)); carryHold = said ? carryHold + dt : 0; const wait = ptr.down || (said && carryHold < CARRY_WAIT);
    carryK = wait ? 0 : Math.min(1, carryK + dt * 5);
    if (wait) carryT = Math.min(end, Math.floor(carryT / CARRY) * CARRY); else if (carryT < end) carryT += dt; // さわったら、はなしたあとに はじめから
    const was = carryOn; carryOn = carryT < end; if (was || !carryOn) return;
    carryK = 0;
    /* 手本が始まるときに、もう出ている文字をかたづける。名札は輪に切られて読めず、お知らせは手本から目をそらすため。さわったときの返事は、このあとも出る */
    for (const k of kumo.list) k.tagT = Math.min(k.tagT, .4);
    if (toastT > 0) toastT = Math.min(toastT, Math.max(.3, 1.5 - toastAge)); // 出たばかりのお知らせは、1.5秒までは読めるように残す
  }
  function drawCarry() {
    carryBox = null; if (!carryOn || clean || ptr.down || carryT <= 0 || carryK <= 0) return; const f = town.marked(); if (!f) return;
    const end = CARRY * CARRY_N, t = carryT % CARRY, a = clamp(Math.min(t * 6, (CARRY - t) * 5), 0, 1), dx = cx - f.x, dy = cy - f.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
    let e = clamp((t - .55) / 1, 0, 1); e = e * e * (3 - 2 * e); const x = f.x + dx * e, y = f.y + dy * e, off = clamp((t - 1.75) / .35, 0, 1), lift = Math.max(1 - clamp(t / .3, 0, 1), off);
    c.save(); c.lineCap = c.lineJoin = 'round'; c.globalAlpha = clamp(Math.min(carryK, (end - carryT) * 5), 0, 1);
    /* カップの中を少し暗くして、運ぶ住人だけ明るいまま残す。虹や雲や名札が出ていても、「この人を、あの輪へ」だけが目に入るように */
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip(); c.fillStyle = 'rgba(20,9,4,.6)'; c.beginPath(); c.rect(cx - R, cy - R, R * 2, R * 2); c.moveTo(f.x + f.s * 1.5, f.y); c.arc(f.x, f.y, f.s * 1.5, 0, TAU); c.fill('evenodd'); c.restore();
    /* まん中の輪(運ぶ先)。矢印は輪の手前で止める。まん中までのばすと、そこにいる雲の顔に矢印がささって見える */
    const goal = R * (.18 + Math.sin(T * 4) * .008); c.beginPath(); c.arc(cx, cy, goal, 0, TAU); c.fillStyle = 'rgba(255,210,74,.2)'; c.fill(); for (const [w, col] of [[.05, '#2a1a14'], [.028, '#ffd24a']]) { c.strokeStyle = col; c.lineWidth = R * w; c.stroke(); }
    const h = R * .1, tx = cx - nx * R * .225, ty = cy - ny * R * .225, bx = tx - nx * h, by = ty - ny * h, sx = f.x + nx * f.s * 1.1, sy = f.y + ny * f.s * 1.1; // (tx, ty): 矢印の先
    c.setLineDash([.1, R * .085]); c.lineDashOffset = -T * R * .17; for (const [w, col] of [[.058, '#2a1a14'], [.034, '#ffd24a']]) { c.strokeStyle = col; c.lineWidth = R * w; c.beginPath(); c.moveTo(sx, sy); c.lineTo(bx - nx * h * .5, by - ny * h * .5); c.stroke(); }
    c.setLineDash([]); c.beginPath(); c.moveTo(tx, ty); c.lineTo(bx - ny * h * .75, by + nx * h * .75); c.lineTo(bx + ny * h * .75, by - nx * h * .75); c.closePath(); c.strokeStyle = '#2a1a14'; c.lineWidth = R * .03; c.stroke(); c.fillStyle = '#ffd24a'; c.fill();
    if (ghostI !== f.i) { ghostI = f.i; ghostCv = ghostCv || document.createElement('canvas'); ghostCv.width = 150; ghostCv.height = 170; town.guestArt(ghostCv.getContext('2d'), f.i, 75, 150, 60, true, true); } // 1枚の絵にしてから、うすく重ねる(体の線が すけて重ならないように)
    const k = f.s * 1.15 / 60; if (t > .3) { c.globalAlpha = a * .85; c.save(); c.translate(x, y); c.rotate(Math.sin(e * Math.PI) * -.16 * (nx < 0 ? -1 : 1)); c.drawImage(ghostCv, -75 * k, -102 * k, 150 * k, 170 * k); c.restore(); }
    if (off > 0) { c.globalAlpha = a * (1 - off); c.strokeStyle = '#fff6e0'; c.lineWidth = R * .02; c.beginPath(); c.arc(cx, cy, R * (.2 + off * .14), 0, TAU); c.stroke(); } // はなした合図の輪
    c.globalAlpha = a * .95; hand(x + lift * R * .06, y + lift * R * .09, R * HAND); c.restore();
    carryBox = { x0: cx - R * .16, x1: cx + R * .34, y0: cy - R * .2, y1: cy + R * .44 };
  }

  /* ---- 角砂糖ドミノ(カップのふちに並べて倒す) ---- */
  const DOM = 40, dom = new Array(DOM).fill(null); let domRun = null, domPrize = false;
  const onRim = () => { const d = Math.hypot(ptr.x - cx, ptr.y - cy); return d > R * .985 && d < R * 1.22; };
  const domIndex = () => Math.round(Math.atan2(ptr.y - cy, ptr.x - cx) / TAU * DOM + DOM) % DOM;
  function putDom(i) {
    if (dom[i]) return; dom[i] = { t: 0, f: -1, dir: 1 }; au.play('put');
    if (!domRun && dom.every(Boolean)) { toast('一周ならんだ! ひとつタップして倒そう'); town.say('巨人、押して押して!'); }
    else if (!domRun && dom.filter(Boolean).length === 16 && save.dom < 16) toast('もう倒せる。一周ならべてもいい');
  }
  function rimDrag() { // 指が速くても、すきまなく並べる
    if (Math.hypot(ptr.x - cx, ptr.y - cy) < R * .6) return;
    const to = domIndex(), way = (to - ptr.di + DOM * 1.5) % DOM - DOM / 2 < 0 ? -1 : 1;
    for (let k = 0; k < DOM && ptr.di !== to; k++) { ptr.di = (ptr.di + way + DOM) % DOM; putDom(ptr.di); }
  }
  function topple(i) {
    if (domRun || !dom[i] || dom[i].f >= 0) return;
    const next = (i + 1) % DOM, prev = (i + DOM - 1) % DOM, heads = [[i, dom[next] || !dom[prev] ? 1 : -1]];
    if (dom[next] && dom[prev] && !dom.every(Boolean)) heads.push([prev, -1]); // 列のまん中を押したら左右へ倒れる
    domRun = { heads, w: 0, n: 0 };
  }
  function clearDom() { dom.fill(null); domRun = null; st.dom = 0; }
  function moveDom(dt) {
    if (domRun) {
      domRun.w -= dt;
      while (domRun && domRun.w <= 0) {
        domRun.heads = domRun.heads.filter(h => { const d = dom[h[0]]; if (!d || d.f >= 0) return false; d.f = 0; d.dir = h[1]; domRun.n++; h[0] = (h[0] + h[1] + DOM) % DOM; return true; });
        const n = domRun.n; if (domRun.heads.length) { au.play('tok', n - 1); domRun.w += .058; } else { domRun = null; endDom(n); }
      }
    }
    for (let i = 0; i < DOM; i++) {
      const d = dom[i]; if (!d) continue; d.t += dt; if (d.f < 0) continue; d.f += dt;
      if (d.f > .42) { // カップの中へころがり落ちる
        const a = i / DOM * TAU, x = .5 + Math.cos(a) * .43, y = .5 + Math.sin(a) * .43; dom[i] = null; st.snow = Math.min(1, st.snow + .022);
        town.splash(x, y, 3, '#fffdf6'); F.push(x, y, .07, -Math.cos(a) * .5, -Math.sin(a) * .5, .5); if (i % 5 === 0) town.ripple(x, y, .015);
      }
    }
  }
  function endDom(n) {
    if (n < 2) return; did('dom', n * .3);
    if (!show && n > save.dom) { save.dom = n; store(); if (n >= 16) toast(n + '個たおれた! 自己ベスト'); else toast(n + '個たおれた。16個で何かおきる'); } else toast(n + '個たおれた!');
    if (n < 16) return;
    st.dom = 5; senseT = 1; town.cheer(); au.play('cheer');
    if (!show && n >= DOM && !domPrize) { domPrize = true; save.hearts++; store(); toast('一周パーフェクト! ハート +1'); grow(); tray(); }
  }
  function drawDom() {
    if (tool === 'sugar' && mode === 'play' && !clean) { c.fillStyle = 'rgba(150,110,60,.45)'; for (let i = 0; i < DOM; i++) if (!dom[i]) { const a = i / DOM * TAU; c.beginPath(); c.arc(cx + Math.cos(a) * R * 1.045, cy + Math.sin(a) * R * 1.045, R * .009, 0, TAU); c.fill(); } }
    for (let i = 0; i < DOM; i++) {
      const d = dom[i]; if (!d) continue;
      const a = i / DOM * TAU, k = d.f < 0 ? 0 : Math.min(1, d.f / .17), slide = d.f < .2 ? 0 : (d.f - .2) / .22, pop = d.t < .14 ? 1.5 - d.t / .14 * .5 : 1, r = R * (1.045 - slide * slide * .17);
      c.save(); c.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.rotate(a + slide * d.dir); c.scale(pop, pop * d.dir);
      const w = R * .1, th = R * .05, h = R * .13 * k * k; // 横がわが見えるほど倒れている
      c.fillStyle = 'rgba(60,34,14,.3)'; c.fillRect(-w / 2 + R * .014, -th / 2 + R * .018, w, th + h);
      c.fillStyle = '#e3d6c0'; c.fillRect(-w / 2, -th / 2, w, th + h); c.fillStyle = '#fffefa'; c.fillRect(-w / 2, -th / 2 + h, w, th);
      c.strokeStyle = 'rgba(110,76,44,.6)'; c.lineWidth = Math.max(.7, R * .005); c.strokeRect(-w / 2, -th / 2, w, th + h); c.restore();
    }
  }
  // ふちは場所ごとに音がちがう(上から時計まわりに8つ)
  const NOTE = [1, 1.125, 1.25, 1.5, 1.6667, 2, 2.25, 2.5], noteAt = a => Math.round((a + Math.PI / 2 + TAU) / TAU * 8) % 8;

  /* ---- 道具をつかう ---- */
  function toSurface() {
    let x = (ptr.x - cx) / (2 * R), y = (ptr.y - cy) / (2 * R); const d = Math.hypot(x, y); if (d > .46) { x *= .46 / d; y *= .46 / d; }
    ptr.ux = x + .5; ptr.uy = y + .5;
  }
  function useOnce() {
    if (!show) handy[tool] = true; const x = ptr.ux, y = ptr.uy; ptr.house = null; if (tool !== 'bell') rapTown(x, y, x, y); did(tool, tool === 'sugar' || tool === 'ice' || tool === 'lemon' || tool === 'bell' ? 1.2 : .4);
    if (tool === 'sugar' || tool === 'ice' || tool === 'lemon') drop(tool, x, y);
    else if (tool === 'bell') {
      if (strikeWait > 0) return;
      strikeWait = .16; const a = Math.atan2(ptr.y - cy, ptr.x - cx); bellAt = { a, t: 0, n: noteAt(a) };
      rolls.push(T); rolls = rolls.filter(t => t > T - 3.5);
      au.play('ting', NOTE[bellAt.n]); town.ripple(.5 + Math.cos(a) * .48, .5 + Math.sin(a) * .48, .02); if (st.fest > 0 && st.night > .12) { town.launch(a); au.play('launch'); } else au.play(town.strike(st), rolls.length > 1 ? .4 : 1);
      const tune = st.night > .1 ? sora.ring() : null; if (tune) au.play('seiza', tune);
      if (save.found.kami ? count() === CW.WEATHER.length && rolls.length === 3 : count() >= CW.WEATHER.length - 1) { st.all = 8; st.arc = 8; town.cheer(); au.play('cheer'); } // 図鑑をそろえた人への最後の天気
      st.b = 1; senseT = 1; kumo.scare();
      if (rolls.length >= 5) st.fest = firstStep() && !show ? 6.5 : 9; // はじめの一杯では短め。見ているだけの時間をへらして、次のおねがいへ進めるように
    } else if (tool !== 'spoon') {
      if (tool === 'milk') { ptr.draw = true; kumo.begin(x, y); }
      if (tool === 'cocoa' && st.night > .12) { ptr.star = true; sora.begin(x, y); } // もう夜なら、線が星座になる
      town.ripple(x, y, .012); // 一瞬のタップでも手ごたえを出す
      if (POUR[tool]) F.addDye(tool, x, y, .07, 1.3); else if (DUSTY[tool]) F.addDye(DUSTY[tool], x, y, .08, .8); else if (tool === 'hot') st.heat = Math.min(1, st.heat + .05);
    }
  }
  const POUR = { milk: 27, soda: 25, berry: 22 }, DUSTY = { cinnamon: 'dust', cocoa: 'cocoa' };
  let penT = -9, penD = -1, penN = 0, rapT = -9;
  /* 町の家にふれると、ゆれて鳴る。ぐるっとなぞると木琴になる。ふれたままでは鳴りつづけない。lx, ly からの道のりを見るので、速くなぞっても家をとばさない */
  function rapTown(x0, y0, x, y) {
    const n = Math.min(12, Math.ceil(Math.hypot(x - x0, y - y0) / .03) + 1);
    for (let i = 1; i <= n; i++) {
      const o = town.houseAt(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n); if (o === ptr.house) continue; ptr.house = o; if (!o) continue;
      const f = town.rap(o); if (T - rapT < .07 || st.spin > .3) continue; rapT = T; au.play('house', f); /* 嵐をおこすほど速く混ぜているときは、ゆれるだけ */ if (!ptr.draw && !ptr.star && !busyAir() && !town.talking() && Math.random() < .3) town.say(pick(['いま、家が鳴った!', 'ノックは 1回で けっこうです', 'タンスが 歩いた…', '屋根のそうじ、たのんだっけ?', 'うちの家、いい音でしょ']), null, true);
    }
  }
  function useHeld(dt) {
    toSurface(); const x = ptr.ux, y = ptr.uy, dx = x - ptr.lx, dy = y - ptr.ly, dist = Math.hypot(dx, dy); rapTown(ptr.lx, ptr.ly, x, y);
    if (ptr.draw && !ptr.asked && ptr.hold > .8) { ptr.asked = true; if (!show && save.found.rakugaki && !busyAir() && !town.talking() && Math.random() < .45) town.say(town.line('draw')); } // かいている間、見あげている住人がつぶやく
    ptr.hold += dt; if (tool !== 'bell') did(tool, dt); ptr.tilt += (clamp(dx / dt * .45, -.5, .5) - ptr.tilt) * Math.min(1, dt * 9); // 動かすと、道具がしなる
    if ((ptr.draw || ptr.star) && dist / dt > .15 && T - penT > .1) { // かいている指の高さが、そのまま音になる
      const d = clamp(Math.round((.88 - y) / .76 * 9), 0, 9); if (d !== penD || T - penT > .26) { penT = T; penD = d; town.beat(d); au.play('pen', ptr.star ? d + 5 : d); if (ptr.draw && ++penN % 2) kumo.jot(x, y); }
    }
    const f = tool === 'spoon' ? .75 : .16, rad = tool === 'spoon' ? .1 : .06;
    if (dist > .0004) { const n = Math.min(14, Math.ceil(dist / .03)), vx = clamp(dx / dt, -2.6, 2.6), vy = clamp(dy / dt, -2.6, 2.6); for (let i = 1; i <= n; i++) F.push(ptr.lx + dx * i / n, ptr.ly + dy * i / n, rad, vx, vy, f); }
    if (tool === 'spoon' && dist / dt > 1.1 && Math.random() < dt * 22) town.splash(x, y, 2);
    if (tool === 'spoon' && dist / dt > .2 && spoonNow().trail && Math.random() < dt * 30) town.splash(x, y, 1, pick(spoonNow().trail));
    if (POUR[tool]) {
      const n = Math.min(6, 1 + Math.floor(dist / .04)); for (let i = 1; i <= n; i++) F.addDye(tool, ptr.lx + dx * i / n, ptr.ly + dy * i / n, .058, 1.3);
      F.addSrc(x, y, .06, POUR[tool]); F.push(x, y, .05, Math.sin(T * 7) * .35, Math.cos(T * 5.3) * .35, .12);
      if (tool === 'soda' && Math.random() < dt * 30) town.addBubble(x, y);
    } else if (DUSTY[tool]) {
      for (let i = 0; i < 5; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * .13; F.addDye(DUSTY[tool], x + Math.cos(a) * r, y + Math.sin(a) * r, .04, .4); }
      F.addSrc(x, y, .1, 8);
    } else if (tool === 'hot') {
      st.heat = Math.min(1, st.heat + dt * .42); F.addSrc(x, y, .06, 9); if (Math.random() < dt * 5) town.ripple(x, y, .012); if (Math.random() < dt * 22) puffAt(ptr.x, ptr.y, .5);
    } else if (tool === 'blow') {
      F.addSrc(x, y, .11, 14); F.fade(x, y, .2, dt * 4.5); F.push(x, y - .06, .17, 0, -1, dt * 5); if (st.heat > -.12) st.heat -= dt * .22; if (Math.random() < dt * 3) town.ripple(x, y, .01);
    } else if ((tool === 'sugar' || tool === 'ice') && ptr.hold > .42) { ptr.hold = 0; drop(tool, x, y); }
    if (tool === 'hot' || tool === 'blow') { // 生きた雲に当てる
      const k = kumo.feel(tool, x, y, dt); if (k) { au.play('pshuu', k.v); town.splash(k.x, k.y, 18, '#dff1fb'); town.ripple(k.x, k.y, .024); town.cheer(); st.shower = 5; st.ink = k.hue === 'milk' ? '' : k.hue; once('puff', 'ふくらんだ雲が、雨になった!'); }
    }
    ptr.lx = x; ptr.ly = y;
  }
  function puffAt(x, y, s) { if (steam.length < 46) steam.push({ x, y, t: 0, l: 1.6 + Math.random() * 1.6, s: s * (.7 + Math.random() * .7), p: Math.random() * 9 }); }

  function busyTool() { return ptr.down && mode === 'play' && !ptr.grab && !ptr.pet && !ptr.rim && !ptr.kumo; }
  function letGo() { // 指をはなす。つまんでいた住人もはなす
    if (ptr.rim) { ptr.rim = false; if (ptr.had && ptr.moved < 12) topple(ptr.di); }
    if (ptr.nose) { ptr.nose = false; if (ptr.moved < 12 && mode === 'play') { if (ptr.draw) { ptr.draw = false; kumo.end(); } if (ptr.star) { ptr.star = false; sora.end(); } tickle(); } } // うつった鼻をつついた
    if (ptr.draw) finishDrawing(); if (ptr.star) finishStar();
    if (ptr.kumo) { const k = ptr.kumo; ptr.kumo = null; kumo.drop(k); if (ptr.moved < 12) power(k); else { au.play('pyu', k.v); flung = { k, t: .9 }; } }
    ptr.down = false; ptr.id = null; ptr.pet = false; const f = ptr.grab; ptr.grab = null; if (!f) return;
    if (ptr.moved < 12) { if (town.poke(f)) hitForecast(); return; }
    did('grab', 2.4); const how = town.release(f, things); if (how === 'home') { au.play('land', f.v); return; }
    if (how === 'cloud') { au.play('land', f.v); au.play('pyu', f.on.v); kumo.poke(f.on, 'のせたよ'); st.ride = 5; senseT = 1; return; }
    au.play(how === 'ride' ? 'land' : 'whee', f.v); st.fall = 1; senseT = 1;
  }
  function carry(dt) { // つまむ・なでる
    if (ptr.grab) { const y = ptr.y; ptr.lift += ((ptr.moved < 12 ? 0 : ptr.touch ? 34 : 0) - ptr.lift) * Math.min(1, dt * 12); ptr.y = y - ptr.lift; toSurface(); ptr.y = y; town.hold(ptr.grab, ptr.ux, ptr.uy, dt); }
    else if (ptr.kumo) { toSurface(); kumo.hold(ptr.kumo, ptr.ux, ptr.uy, dt); }
    else if (ptr.pet) {
      const x = ptr.ux, y = ptr.uy; toSurface(); if (!town.onCat(ptr.ux, ptr.uy)) return;
      if (Math.hypot(ptr.ux - x, ptr.uy - y) > .0015) {
        town.pet(ptr.ux, ptr.uy, dt); petSum += dt; did('pet', dt * 2);
        if (petSum > 1.6 && !petDone) { petDone = true; save.hearts++; store(); au.play('meow'); toast('ネコに好かれた! ハート +1'); grow(); tray(); town.say(town.line('pet')); }
      }
    }
  }
  /* 受け皿:置いてあるスプーンをさわると「まぜる」に持ちかえ、ほかの所はたたくと鳴って、町がおどろく */
  const REST = 2.15; let restK = 1, plateT = -9, plateN = 0;
  function tapPlate(e) {
    e.preventDefault(); if (st.bout) { pushBout(); return; } if (T - plateT < .12) return; plateT = T; st.idle = 0; au.play('clink');
    const a = Math.atan2(e.clientY - cy, e.clientX - cx); if (!introOn && restK > .4 && Math.abs(a - REST) < .42) { btns.spoon.click(); return; }
    town.ripple(.5 + Math.cos(a) * .46, .5 + Math.sin(a) * .46, .014); town.cheer();
    if (!introOn && plateN++ % 4 === 0) town.say(pick(['いま、地面が鳴った', '巨人、ノックした?', 'どなたですかー?', '皿です。そこは皿です', 'お店の人、呼んだ?']), null, true);
  }
  function drawRest() { // 使っている間は、皿からなくなる
    if (restK < .03) return; const s = R * .19, a = REST - Math.PI / 2 + Math.sin(T * 43) * .035 * clamp((st.spin - .28) * 4, 0, 1), /* 嵐のあいだは、皿の上でカタカタゆれる */ d = R * (1.275 + (1 - restK) * .06), o = s * 2.05;
    c.globalAlpha = restK; spoon(c, cx + Math.cos(REST) * d - Math.cos(a) * o, cy + Math.sin(REST) * d - Math.sin(a) * o, a, s, spoonNow()); c.globalAlpha = 1;
  }
  /* 結果画面で、ならんだ住人をなぞると、順に歌う。ひと筆で全員をなぞると、大合唱 */
  let sweep = null, tipN = 0;
  /* 底の青い帯の2行め:ひとつ試すと、つぎに試せることへ変わる(後もどりはしない)。1行26文字くらいまで */
  const BOTTOM = ['空を飲みほしました。底のシミを、つついてみて。', 'つぎは、住人をなぞってみて。順に歌います。', 'ひと筆で全員をなぞると、大合唱になります。', 'おみごと! つぎの空は「もう一杯」で。'];
  function bottomTip(n) { if (n && n <= tipN) return; tipN = n; $('wnews').textContent = BOTTOM[n]; }
  function sweepFolk(e) {
    const s = sweep, dx = e.clientX - s.x, dy = e.clientY - s.y, n = Math.min(40, Math.ceil(Math.hypot(dx, dy) / 10)); if (!n) return;
    for (let i = 1; i <= n; i++) { // 指が速くても、とばさない
      const f = town.hit(s.x + dx * i / n, s.y + dy * i / n); if (!f || f === s.f) continue;
      if (!s.on) { s.on = true; only('folk'); town.shut(); } // 歌っている間は、話をやめる
      s.f = f; s.all.add(f); const v = town.strum(f); au.play('house', v.f); kumo.jot((f.px - cx) / (1.96 * R) + .5, (f.py - cy) / (1.96 * R) + .5);
      if (s.all.size >= 3) bottomTip(2);
      if (!s.done && s.all.size >= v.of) { s.done = true; bottomTip(3); au.play('cheer'); town.cheer(); CW.afure.burst('#ffd24a'); toast(v.of + '人ぜんいんの 大合唱!'); }
    }
    s.x = e.clientX; s.y = e.clientY;
  }
  const press = e => { // 指でも、お手本の手(startShow)でも、ここを通る
    if (mode === 'bottom') { // 底にいる雲や住人も、さわると返事をする
      if (modeT < .5) return; // はやく飲もうとカップを連打していた人の、いきおいあまったタップ。シミが名のる前に、つついたことにしない
      const x = (e.clientX - cx) / (1.96 * R) + .5, y = (e.clientY - cy) / (1.96 * R) + .5, f = town.hit(e.clientX, e.clientY), k = f ? null : kumo.hit(x, y); town.look(x, y);
      sweep = { id: e.pointerId, x: e.clientX, y: e.clientY, f, all: new Set(f ? [f] : []), on: false, done: false };
      if (f) { const a = f.a; only('folk'); town.grab(f, x, y); town.poke(f); f.a = a; /* さわった位置へ立ちなおすと、並びがくずれて、となりの人に重なる */ } else if (k) { only('kumo'); kumo.poke(k); k.read = -.5; au.play('pyu', k.v); } else if (Math.hypot(x - .5, y - .5) < .36) pokeStain();
      else if (Math.hypot(x - .5, y - .5) < .74 && T - plateT > .12) { plateT = T; au.play('clink'); town.cheer(); if (plateN++ % 4 === 0) town.say(pick(['おかわりの合図?', '空っぽだと、よくひびく', '巨人、つぎは何味?', 'カンパーイ!']), null, true); } // 空のカップも、たたくと鳴る
      return;
    }
    if (mode === 'drink') { // のんでいる間にカップをたたくと、ごくごく進む
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < R * 1.22) { modeT += .18; town.ripple(clamp((e.clientX - cx) / (2 * R), -.4, .4) + .5, clamp((e.clientY - cy) / (2 * R), -.4, .4) + .5, .02); } return;
    }
    if (mode === 'fill' && level > .5) { mode = 'play'; level = 1; } // 注ぎおわるのを待たずにさわった人の、最初のひとさわりをむだにしない
    const far = Math.hypot(e.clientX - cx, e.clientY - cy); if (ptr.down || mode !== 'play') return;
    if (far > R * 1.22) { if (!show && far < R * 1.45) tapPlate(e); return; }
    if (st.bout) { e.preventDefault(); pushBout(); return; } // すもう中は、どこをたたいても応援になる
    if (st.idle > 20) { town.say(town.line('wake')); town.cheer(); } // 寝たふりがばれた
    const first = introOn && tool === 'milk'; endIntro(); demoT = -1.6; e.preventDefault(); st.idle = 0; ptr.down = true; ptr.id = e.pointerId; ptr.x = e.clientX; ptr.y = e.clientY; ptr.hx = ptr.x; ptr.hy = ptr.y; ptr.hold = 0; ptr.asked = false;
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 無視 */ }
    toSurface(); ptr.lx = ptr.ux; ptr.ly = ptr.uy; ptr.sx = ptr.x; ptr.sy = ptr.y; ptr.moved = 0; ptr.lift = 0; ptr.touch = e.pointerType === 'touch'; town.look(ptr.ux, ptr.uy);
    if (onRim() && (tool === 'sugar' || (tool !== 'bell' && dom[domIndex()]))) { // ドミノを並べる・倒す
      ptr.rim = true; ptr.di = domIndex(); ptr.had = !!dom[ptr.di]; if (!ptr.had) putDom(ptr.di); return;
    }
    const guestTap = show ? null : CW.kyaku.tap(ptr.ux, ptr.uy); if (guestTap) { ptr.down = false; ptr.id = null; visit(guestTap); return; }
    const near = town.hit(ptr.x, ptr.y), asked = askT > 0 && !show && far < R * .98 && near === town.named(SORA); // asked: 予報士が「当たってたら つついて!」と聞いている間は、「チンッ」を持っていても答えられる(ふちの丸をねらったタップは、のぞく)
    const man = tool === 'bell' && !asked ? null : near, f = first && man && man.star <= 0 ? null : man; // いちばん最初のひとさわりは、住人の上でも絵(しずく)にする。案内で「つまめる」と紹介している人だけは、すぐつまめる
    if (f) { ptr.grab = f; town.grab(f, ptr.ux, ptr.uy); return; }
    // 自分の雲をまだかいていないうちは、ミルクは雲の上からでも線をかく(タップなら とくぎ)
    ptr.nose = tool !== 'bell' && kao.onNose(ptr.ux, ptr.uy); kao.touch();
    const m = ptr.nose ? null : tool === 'spoon' || (tool === 'milk' && save.found.rakugaki) ? kumo.hit(ptr.ux, ptr.uy, tool === 'milk') : null; // 生きた雲もつまめる(ほかの道具は雲の上でも使える)
    if (m) { ptr.kumo = m; kumo.grab(m, ptr.ux, ptr.uy); return; }
    if (!ptr.nose && !folkWish() && !firstStep() && tool !== 'spoon' && tool !== 'milk' && kumo.hit(ptr.ux, ptr.uy)) once('hold', '「まぜる」に持ちかえると、雲を動かせる'); // はじめの一杯では、おねがいと別のことを言わない
    if (tool === 'spoon' && town.onCat(ptr.ux, ptr.uy)) { ptr.pet = true; return; }
    if (town.whaleHit(ptr.ux, ptr.uy) && town.spout()) { // くじらの潮ふき。道具はそのまま使える
      au.play('whale'); st.ink = ''; st.shower = 3.5; st.arc = 5; town.ripple(ptr.ux, ptr.uy, .02); if (!whaleTold) { whaleTold = true; toast('くじらが 潮をふいた!'); }
    }
    useOnce();
  };
  const drag = e => {
    ptr.hx = e.clientX; ptr.hy = e.clientY; // うつった顔の目が追う
    if (mode === 'bottom' && sweep && sweep.id === e.pointerId) sweepFolk(e);
    if (!ptr.down) { town.look((e.clientX - cx) / (2 * R) + .5, (e.clientY - cy) / (2 * R) + .5); return; }
    if (e.pointerId !== ptr.id) return;
    ptr.x = e.clientX; ptr.y = e.clientY; town.look((ptr.x - cx) / (2 * R) + .5, (ptr.y - cy) / (2 * R) + .5);
    const was = ptr.moved; ptr.moved = Math.max(was, Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy));
    if (ptr.draw || ptr.star) { // 1コマのあいだに動いた分も、ぜんぶ拾って なめらかにする
      const pen = ptr.draw ? kumo : sora, l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l) { ptr.x = q.clientX; ptr.y = q.clientY; toSurface(); pen.add(ptr.ux, ptr.uy); }
      ptr.x = e.clientX; ptr.y = e.clientY; toSurface(); pen.add(ptr.ux, ptr.uy); return;
    }
    if (ptr.rim) { if (tool === 'sugar' && ptr.moved >= 12) rimDrag(); return; }
    if (ptr.grab && was < 12 && ptr.moved >= 12) { au.play('yelp', ptr.grab.v); town.say(town.line('held'), ptr.grab); }
  };
  // 見本を止めるだけのタップで、戻ってきた自分のカップに物を落とさない。そのまま指を動かしたら、かき始める
  let woke = null;
  cv.addEventListener('pointerdown', e => { au.unlock(); if (show) { endShow(); woke = { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType, preventDefault() {} }; return; } woke = null; press(e); });
  cv.addEventListener('pointermove', e => { if (woke && e.pointerId === woke.pointerId && e.buttons && Math.hypot(e.clientX - woke.clientX, e.clientY - woke.clientY) >= 12) { const w = woke; woke = null; press(w); } drag(e); if (e.pointerType === 'mouse') hover(e); });
  /* マウスでは、つまめる住人と雲、つつける所の上で、カーソルの形を変える */
  let cursor = '';
  function hover(e) {
    let s = ''; const x = (e.clientX - cx) / (2 * R) + .5, y = (e.clientY - cy) / (2 * R) + .5;
    if (ptr.down) s = (ptr.grab || ptr.kumo) && ptr.moved >= 12 ? 'grabbing' : cursor;
    else if (mode === 'bottom') s = town.hit(e.clientX, e.clientY) || kumo.hit(x, y) || Math.hypot(x - .5, y - .5) < .36 ? 'pointer' : '';
    else if (mode === 'play' && !show && !st.bout) s = (tool !== 'bell' && !introOn && town.hit(e.clientX, e.clientY)) || (tool === 'spoon' && kumo.hit(x, y)) || (tool === 'milk' && save.found.rakugaki && kumo.hit(x, y, true)) ? 'grab' : '';
    if (s !== cursor) cv.style.cursor = cursor = s;
    town.point(mode === 'play' && !show && !st.bout && !introOn && !ptr.down && tool !== 'bell' ? town.hit(e.clientX, e.clientY) : null); // つまめる住人は、少し大きくなって立ちどまる
  }
  cv.addEventListener('pointerleave', () => town.point(null));
  const up = e => { au.unlock(); woke = null; if (sweep && sweep.id === e.pointerId) sweep = null; if (e.pointerId === ptr.id) letGo(); };
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  window.addEventListener('blur', () => { sweep = woke = null; letGo(); }); // 底で住人をなぞっている途中でも、窓をはなれたら終わりにする
  window.addEventListener('contextmenu', e => { if (e.target !== $('cardImg')) e.preventDefault(); }); // 画像だけは長押しで保存できる
  /* ほかの所のスクロールがまだ続いている間のさわりは、取り消せない(取り消そうとすると、ブラウザがエラーを出す)。かならず cancelable を見る */
  cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('card').hidden) { closeCard(); return; }
    if (e.key === 'Escape' && !$('book').hidden) { closeBook(); return; }
    if (e.key === 'Escape' && !$('help').hidden) { closeHelp(); return; }
    if (!$('book').hidden || !$('help').hidden || mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (st.bout && e.key === ' ') { e.preventDefault(); if (!e.repeat) pushBout(); return; }
    const i = '1234567890-^'.indexOf(e.key); if (i >= 0 && CW.TOOLS[i]) btns[CW.TOOLS[i].id].click();
  });

  /* ---- お手本:見本の手が、本物の操作で実演する。さわると止まる ---- */
  let show = null, showDt = 0, showHand = null, showSay = '', showPart = '', showTool = 'milk';
  const touchAt = p => ({ clientX: p[0], clientY: p[1], pointerId: -7, pointerType: 'mouse', preventDefault() {} });
  const onCup = (x, y) => [cx + (x - .5) * 2 * R, cy + (y - .5) * 2 * R], onEdge = a => [cx + Math.cos(a) * R * 1.045, cy + Math.sin(a) * R * 1.045], faceOf = k => { const h = kumo.face(k); return onCup(h[0], h[1]); };
  const useTool = id => { if (tool !== id) { tool = id; tray(); } };
  function lift() { if (ptr.down && ptr.id === -7) letGo(); }
  function* rest(s) { while (s > 0) { s -= showDt; yield; } }
  function* until(fn, max) { let t = 0; while (fn() && t < max) { t += showDt; yield; } }
  function* go(to, s) { const a = showHand || [cx + R * .3, cy + R * 1.1]; let t = 0; while (t < 1) { t = Math.min(1, t + showDt / s); const e = t * t * (3 - 2 * t), b = to(); showHand = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]; yield; } }
  function* tapOn(to, s) { yield* go(to, s || .4); showHand = to(); press(touchAt(showHand)); yield* rest(.1); lift(); }
  function* stroke(l, s) {
    yield* go(() => l[0], .45); press(touchAt(l[0])); let t = 0;
    while (t < 1) { t = Math.min(1, t + showDt / s); const m = t * (l.length - 1), i = Math.min(l.length - 2, m | 0); showHand = [l[i][0] + (l[i + 1][0] - l[i][0]) * (m - i), l[i][1] + (l[i + 1][1] - l[i][1]) * (m - i)]; drag(touchAt(showHand)); yield; }
    yield* rest(.1); lift(); yield* rest(.35);
  }
  function* paintCloud(kind, fresh) { // fresh: もう同じ形がいても、かく
    const old = !fresh && kumo.list.find(k => k.kind === kind); if (old) return old;
    showSay = 'ひと筆で、絵をかく'; useTool('milk'); const p = kumo.sample(kind);
    for (let n = 0; n < 2; n++) { // 雲の顔からかき始めると つまんでしまうので、いちばん空いている所をえらぶ
      const gap = s => kumo.list.reduce((m, k) => { const h = kumo.face(k); return Math.min(m, Math.hypot(h[0] - s[0] - p[0][0], h[1] - s[1] - p[0][1])); }, 9), s = [[.5, .42], [.38, .42], [.62, .42], [.4, .6], [.6, .6]].sort((a, b) => gap(b) - gap(a))[0], had = kumo.list.slice();
      yield* stroke(p.map(q => onCup(s[0] + q[0], s[1] + q[1])), 1.1); const k = kumo.list[kumo.list.length - 1]; if (k && k.kind === kind && had.indexOf(k) < 0) return k;
    }
    kumo.room(); return hatch(kind, .5, .42);
  }
  function* calm() { yield* until(() => wed || st.choir > 0 || st.bout, 20); } // 前の出しものがおわるまで待つ
  function* flock(n) { for (const kind of ['giza', 'maru', 'nyoro']) if (kumo.list.length < n) { yield* paintCloud(kind, true); yield* rest(.5); } }
  function* tapCloud(k, say) { showSay = say; useTool('spoon'); yield* tapOn(() => faceOf(k)); }
  const ACT = {
    *rakugaki() { yield* paintCloud(pick(['hoshi', 'heart', 'maru', 'giza']), true); yield* rest(1.5); },
    *hito() { // 住人を、押したまま まん中へ運んで、はなす
      useTool('spoon'); showSay = '押したまま、まん中へ'; const f = town.model(); if (!f) return; yield* rest(.3); yield* go(() => [f.px, f.py], .7); const from = showHand = [f.px, f.py]; press(touchAt(from)); yield* rest(.45); let t = 0;
      while (t < 1) { t = Math.min(1, t + showDt / 1.1); const e = t * t * (3 - 2 * t), q = onCup(.5, .47); showHand = [from[0] + (q[0] - from[0]) * e, from[1] + (q[1] - from[1]) * e]; drag(touchAt(showHand)); yield; }
      showSay = 'まん中で、はなす'; yield* rest(.7); lift(); yield* rest(.4); showHand = null; yield* rest(2.2);
    },
    *musubi() { const k = yield* paintCloud('sankaku'); yield* rest(.6); yield* tapCloud(k, 'おにぎり雲をタップ'); if (st.musubi <= 0) power(k); yield* rest(2.5); },
    *tv() { const k = yield* paintCloud('shikaku'); yield* rest(.6); yield* tapCloud(k, 'テレビ雲をタップ'); if (st.tv <= 0) power(k); yield* rest(2.5); },
    *kekkon() {
      yield* flock(1); const k = yield* paintCloud('heart'); if (kumo.list.length < 2) yield* paintCloud('maru', true); yield* rest(.8);
      yield* tapCloud(k, 'ハート雲をタップ'); if (!wed) startWed(k); showHand = null; showSay = '雲の結婚式'; yield* until(() => wed, 12); yield* rest(.8);
    },
    *gassho() {
      yield* calm(); for (let n = 0; n < 2 && kumo.list.filter(k => k.kind !== 'heart').length < 2; n++) { yield* paintCloud(n ? 'nyoro' : 'maru', true); yield* rest(.5); } // 結婚式の子もハートだと、2匹めで式が始まって合唱にならない
      yield* flock(3); yield* rest(.4); choirTaps = []; const l = kumo.list.slice().sort((a, b) => (a.kind === 'heart') - (b.kind === 'heart')).slice(0, 3); // ハートは最後(先に押すと結婚式になる)
      for (const k of l) if (st.choir <= 0) { yield* tapCloud(k, '3匹つづけてタップ'); yield* rest(.12); }
      if (st.choir <= 0 && !wed) startChoir(); showHand = null; showSay = '雲の合唱'; yield* until(() => st.choir > 0, 17); yield* rest(.6);
    },
    *sumo() {
      yield* calm(); yield* flock(2); yield* rest(.4); useTool('spoon'); const a = kumo.list[0], b = kumo.list[1]; showSay = '押したまま、ぶつける';
      for (let n = 0; n < 3 && !st.bout; n++) {
        yield* go(() => faceOf(a), .45); const from = showHand = faceOf(a); press(touchAt(from)); yield* rest(.15); let t = 0;
        while (t < 1) { t = Math.min(1, t + showDt / .55); const q = faceOf(b); showHand = [from[0] + (q[0] - from[0]) * t, from[1] + (q[1] - from[1]) * t]; drag(touchAt(showHand)); yield; }
        lift(); yield* until(() => !st.bout, .8);
      }
      if (!st.bout && CW.sumo.start(a, b)) { au.play('hyoshi'); yield* rest(.1); }
      showSay = 'カップを連打'; let w = 0, bob = 0; const at = onCup(.5, .86);
      yield* until(() => { w -= showDt; bob = Math.max(0, bob - showDt * 9); showHand = [at[0], at[1] + (1 - bob) * R * .07]; if (w <= 0 && st.bout) { w = .14; bob = 1; pushBout(); } return st.bout; }, 20); showHand = null; yield* rest(1.6);
    },
    *domino() {
      clearDom(); useTool('sugar'); showSay = 'ふちに、角砂糖をならべる'; const l = []; for (let i = 0; i <= 48; i++) l.push(onEdge(-Math.PI * .85 + i / 48 * TAU * .6));
      yield* stroke(l, 2.4); yield* rest(.4); showSay = 'はしを タップ'; yield* tapOn(() => l[0], .5); yield* rest(.4); showHand = null; yield* until(() => domRun, 6); yield* rest(1.6);
    },
    *ame() { // 雲をかいて、その雲にお湯をそそぐ。雨がふりだすまで、押したまま
      const k = yield* paintCloud('maru'); yield* rest(.8); useTool('hot'); showSay = '雲に、お湯をそそぐ'; yield* go(() => faceOf(k), .5); press(touchAt(showHand));
      yield* until(() => { showHand = faceOf(k); drag(touchAt(showHand)); return st.rain < .2; }, 5); lift(); showHand = null; showSay = '雨になった'; yield* rest(2.6);
    },
    *yuki() { useTool('sugar'); showSay = '角砂糖を、空に落とす'; for (const q of [[.42, .42], [.58, .46], [.46, .6], [.56, .36]]) { yield* tapOn(() => onCup(q[0], q[1]), .35); yield* rest(.25); } showHand = null; showSay = '雪になった'; yield* rest(3); },
    *matsuri() { useTool('bell'); showSay = 'ふちを、5回つづけて'; for (let i = 0; i < 5; i++) { yield* tapOn(() => onEdge(-Math.PI / 2 + i * TAU / 8), .25); yield* rest(.12); } showHand = null; yield* rest(3); },
    *all() { const l = [['kekkon', '雲の結婚式'], ['gassho', '雲の合唱'], ['sumo', '雲ずもう'], ['domino', '角砂糖ドミノ']]; for (let i = 0; i < l.length; i++) { showPart = (i + 1) + '/' + l.length + ' ' + local(l[i][1]); telop(); yield* ACT[l[i][0]](); } } // 青い帯に、いまの演目を出す
  };
  /* 「?」からえらんだ見どころは、見本のあと、そのままおねがいになる(つぎに何をするかが、下のらんに出る)。showNext: その天気の id */
  let showNext = '';
  function follow() {
    const id = showNext; showNext = ''; if (!id || save.found[id] || !save.found.rakugaki || firstStep() === 4 || !canGrant({ w: [id] })) return;
    const w = CW.WISHES.find(q => q.w[0] === id); if (!w) return; retry = null; wishDone = 0; wishAge = 0; wish = w; $('wish').classList.remove('ok');
  }
  function startShow(id, part) { // part: 青い帯に出す演目の名前(「?」からえらんだとき)
    if (show || !ACT[id]) return; if (mode !== 'play' || st.bout || wed || st.choir > 0 || domRun) { toast('いまのが おわってから、もう一度'); return; }
    letGo(); endIntro(); hushToasts(true); /* 届いたお皿と道具のお知らせは、見本がおわってから出す */ toastT = Math.min(toastT, .01); /* 前の「新しい天気!」が残ると、見本で見つけたように見える */ demoOn = false; showTool = tool; showHand = null; showSay = ''; showPart = part || ''; showNext = part ? id : ''; stash(); show = ACT[id](); telop(); wishText(); wishUi();
  }
  /* 見本は、別のカップで演じる。自分の空・雲・角砂糖・住人はしまっておき、おわったら元に戻す。図鑑やハートも動かさない */
  let mine = null, veil = null, veilT = 0; const VEIL = .28;
  function drape() { // いまの画面を写しておき、つぎの画面へとけるように切りかえる
    clean = true; try { draw(); } catch (e) { /* 写せなくても、切りかえは続ける */ } finally { clean = false; } // 吹き出しや名札は写さない(うすい字が次の画面に重なって読めないため)
    veil = veil || document.createElement('canvas'); veil.width = cv.width; veil.height = cv.height; veil.getContext('2d').drawImage(cv, 0, 0); veilT = VEIL;
  }
  function stash() {
    drape(); mine = { st: Object.assign({}, st), clouds: kumo.list.slice(), things, dom: dom.slice(), snowCap, guest, water: F.snap(), town: town.snap() };
    kumo.cancel(); kumo.list.splice(0, kumo.list.length, ...mine.clouds.map(kumo.copy)); things = []; dom.fill(null); snowCap = 0; choirTaps = []; rolls = []; flung = null; CW.sumo.stop();
    F.clear(); F.swirl(.14); Object.assign(st, EMPTY, { heat: .06, sumo: 0, sneeze: 0, cloud: 0, dust: 0, soda: 0, berry: 0, lemon: 0, suns: 0, weather: 'black' }); cand = 'black'; candT = 0;
  }
  function unstash() {
    const m = mine; if (!m) return; mine = null; drape(); CW.sumo.stop(); flung = null; wed = null; choirTaps = []; rolls = []; bellAt = null; domRun = null;
    kumo.cancel(); kumo.list.splice(0, kumo.list.length, ...m.clouds); things = m.things; m.dom.forEach((d, i) => { dom[i] = d; }); snowCap = m.snowCap; guest = m.guest;
    Object.assign(st, m.st); st.idle = 0; m.water(); m.town(); cand = st.weather; candT = 0;
  }
  function drawVeil() { if (veilT <= 0 || clean || !veil) return; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = clamp(veilT / VEIL, 0, 1); c.drawImage(veil, 0, 0, cv.width, cv.height); c.globalAlpha = 1; c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function moveShow(dt) { if (!show) return; showDt = dt; st.idle = 0; if (show.next().done) endShow(true); }
  function endShow(done) {
    if (!show) return; show = null; showHand = null; tool = showTool;
    if (ptr.down && ptr.id === -7) { ptr.down = ptr.draw = ptr.star = ptr.pet = ptr.rim = ptr.nose = false; ptr.grab = ptr.kumo = null; ptr.id = null; } // 見本の手がさわっている途中なら、はなすだけ
    unstash(); follow(); telop(); tray(); wishText(); wishUi(); if (done) toast('見本は おしまい。つぎは、きみの番');
  }
  function drawShow() {
    if (!show) return; if (showHand) hand(showHand[0], showHand[1], R * HAND); /* 最初の見本の手と同じ大きさ。雲や町をかくしすぎない */
    town.label((showSay ? local(showSay) + ' / ' : '') + 'さわると止まる', cx, Math.min(cy + R * 1.2, box.bottom - 20), '#17408f', '#ffffff', box.left, box.right);
  }
  function wishUi() { const on = !!show || (!!wish && !wish.odai && wishDone <= 0 && st.fest <= 0 && !drinkTime() && !!ACT[wish.w[0]]); $('wish').classList.toggle('can', on); $('wishShow').hidden = !on; $('wishShow').firstElementChild.textContent = show ? 'とめる' : '見本'; $('wishShow').setAttribute('aria-label', show ? '見本をとめる' : 'このおねがいの見本を見る'); } // 実演できるおねがいには「見本」を出す
  $('wishShow').addEventListener('click', () => { au.unlock(); if (show) { endShow(); return; } au.play('tick'); if (wish) startShow(wish.w[0]); });
  $('helpShow').addEventListener('click', () => { au.unlock(); au.play('tick'); closeHelp(); startShow('all'); });

  /* ---- のみほす / もう一杯 ---- */
  let stain = null, stainDef = CW.STAINS[0];
  // 飲む空の絵がらに合うシミをえらぶ。まだ見ていないものが出やすい
  function chooseStain() {
    const m = CW.W_BY_ID[st.weather].m.split(' '), hit = CW.STAINS.filter(s => s.m.split(' ').some(x => m.indexOf(x) >= 0)), l = hit.length ? hit : CW.STAINS, fresh = l.filter(s => !save.stains[s.id]);
    return pick(fresh.length && Math.random() < .8 ? fresh : l);
  }
  function makeStain(def, size) { // コーヒーのしみで形をかく。かわいたしみらしく、ふちを濃く、中をうすくする
    const N = size || 540, U = N / 360, sheet = () => { const s = document.createElement('canvas'); s.width = s.height = N; const x = s.getContext('2d'); x.translate(N / 2, N / 2); x.scale(112 * U, 112 * U); x.lineCap = x.lineJoin = 'round'; return x; };
    let g = null, hole = false, soft = false; const go = fn => { if (hole && soft) return; g.beginPath(); fn(); };
    const k = {
      e(x, y, rx, ry, q) { go(() => { g.ellipse(x, y, rx, ry, q || 0, 0, TAU); g.fill(); }); },
      r(x, y, w, h) { go(() => { g.rect(x, y, w, h); g.fill(); }); },
      p(l) { go(() => { l.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fill(); }); },
      l(l, w) { go(() => { g.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length - 1; i++) { const end = i === l.length - 2; g.quadraticCurveTo(l[i][0], l[i][1], end ? l[i + 1][0] : (l[i][0] + l[i + 1][0]) / 2, end ? l[i + 1][1] : (l[i][1] + l[i + 1][1]) / 2); } if (l.length === 2) g.lineTo(l[1][0], l[1][1]); g.lineWidth = w; g.stroke(); }); },
      b(x, y, rx, ry, a0, a1, w) { go(() => { g.ellipse(x, y, rx, ry, 0, a0, a1); if (w) { g.lineWidth = w; g.stroke(); } else g.fill(); }); },
      cut(v) { hole = v !== false; if (!soft) g.globalCompositeOperation = hole ? 'destination-out' : 'source-over'; }
    };
    const solid = x => { g = x; soft = hole = false; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = g.strokeStyle = '#8f5c36'; def.d(k); g.globalCompositeOperation = 'source-over'; }; // 中は明るいコーヒー色。ぜんたいが濃いと、しみではなく、かたまりに見える
    const body = sheet(); solid(body); // 1. 形
    let foot = .35; if (!size) try { const d = body.getImageData(0, 0, N, N).data; for (let i = d.length - 1; i > 0; i -= 4) if (d[i] > 60) { foot = (i >> 2) / N / N - .5; break; } } catch (e) { /* はかれないときは、いちばん長い形のつもりで */ } // foot: 絵の足もとの高さ(絵の大きさを1とした、まん中からの長さ)。吹き出しを、そのすぐ下に出す
    const out = sheet(); out.setTransform(1, 0, 0, 1, 0, 0); out.fillRect(0, 0, N, N); out.globalCompositeOperation = 'destination-out'; out.drawImage(body.canvas, 0, 0); // 形の外がわ。この影を内がわへ落として、ふちを濃くする
    body.globalCompositeOperation = 'source-atop'; // 2. 濃いところと薄いところ
    for (let i = 0; i < 40; i++) { body.globalAlpha = .08 + Math.random() * .14; body.fillStyle = Math.random() < .5 ? '#5e3018' : '#b98250'; const r = .06 + Math.random() * .26; body.beginPath(); body.ellipse((Math.random() - .5) * 2.1, (Math.random() - .5) * 2.1, r, r * .7, Math.random() * 3, 0, TAU); body.fill(); }
    body.setTransform(1, 0, 0, 1, 0, 0); body.globalAlpha = 1; body.shadowColor = '#2b0f05'; for (const w of [19, 6]) { body.shadowBlur = w * U; body.drawImage(out.canvas, 0, 0); } // 3. ふちの濃い線
    const fin = sheet(); g = fin; soft = true; hole = false; fin.fillStyle = fin.strokeStyle = '#6e3f20'; fin.shadowColor = 'rgba(122,69,34,.42)'; fin.shadowBlur = 24 * U; def.d(k); // 4. まわりのにじみ
    fin.shadowColor = 'rgba(0,0,0,0)'; fin.shadowBlur = 0; solid(fin); // 目や口の「抜き」から、にじみを取りのぞく
    fin.save(); fin.setTransform(1, 0, 0, 1, 0, 0); fin.drawImage(body.canvas, 0, 0); fin.restore();
    fin.fillStyle = fin.strokeStyle = '#4c2814';
    for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, d = .95 + Math.random() * .5; fin.globalAlpha = .35 + Math.random() * .4; fin.beginPath(); fin.arc(Math.cos(a) * d, Math.sin(a) * d, .006 + Math.random() * Math.random() * .035, 0, TAU); fin.fill(); }
    fin.lineWidth = .016; for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, d = 1.12 + Math.random() * .2, r = .04 + Math.random() * .035, x = Math.cos(a) * d, y = Math.sin(a) * d; fin.beginPath(); fin.arc(x, y, r, 0, TAU); fin.globalAlpha = .08; fin.fill(); fin.globalAlpha = .34; fin.stroke(); } // かわいたしずくの輪。濃いと、底にあいた穴に見える
    fin.canvas.foot = foot; return fin.canvas;
  }
  /* 底のシミは、つつくとぷるんとゆれて、ひとこと しゃべる */
  let stainFull = ''; // 「走りだす雲」のような、この一杯のシミの名前。下の欄と吹き出しで、同じ名前を出す
  let stainT = 9, stainSay = '', stainSayT = 0, stainN = 0, stainL = [], stainHi = 0; // stainHi: 名のるまでの秒数。しゃべると分かれば、つついてみたくなる
  function calmStain() { stainT = 9; stainSayT = 0; stainN = 0; stainL = []; stainHi = 1.3; }
  function only(who) { if (who !== 'stain') { stainSayT = 0; stainHi = 0; } if (who !== 'folk') town.shut(); kumo.mum(); } // 底で話すのは、シミ・住人・雲のうち、いつもひとりだけ
  function drawStainSay() { // シミの吹き出し。しっぽでシミを指し、名前も書いて、だれの話か分かるようにする
    if (mode !== 'bottom' || stainSayT <= 0) return; const FONT = '"Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif', who = stainFull, k = clamp(Math.min(stainSayT * 8, (3.4 - stainSayT) * 9), 0, 1);
    c.save(); c.globalAlpha = k; c.textAlign = 'center'; c.textBaseline = 'middle'; const z = R > 210 ? 1.25 : 1; /* PCでは字も大きく */ c.font = '700 ' + Math.round(13 * z) + 'px ' + FONT; let w = c.measureText(stainSay).width; c.font = '700 ' + Math.round(12 * z) + 'px ' + FONT; w = Math.min(box.right - box.left - 10, Math.max(w, c.measureText(who).width) + 26);
    const foot = R * 1.62 * (stain && stain.foot || .35), h = 45 * z, x = cx - w / 2, y = Math.min(cy + Math.max(foot + R * .1, Math.min(R * .7, R * .97 - h)), box.bottom - h - 5), r = 9, tip = Math.min(y - 9, cy + Math.max(foot + R * .03, y - cy - R * .16)); /* シミの足もと(foot)より下に出す。しっぽも、絵にかからない長さにする。左右の雲にかかるので、ふつうは .7 の高さ。小さい画面でだけ、カップのふちからはみ出さない所まで上げる */
    c.fillStyle = '#4c2814'; c.strokeStyle = '#fff6e0'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + r, y); c.lineTo(cx - 9, y); c.lineTo(cx, tip); c.lineTo(cx + 9, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd24a'; c.fillText(who, cx, y + 14 * z, w - 14); c.font = '700 ' + Math.round(13 * z) + 'px ' + FONT; c.fillStyle = '#fff6e0'; c.fillText(stainSay, cx, y + 31 * z, w - 14); c.restore();
  }
  const stainLine = s => s.replace('#', stainDef.n).replace('%', drink.n).replace('&', CW.W_BY_ID[st.weather].n);
  function helloStain() { town.shut(); /* 雲の名札は、話ではないので出したまま */ stainT = 0; stainSay = stainLine(CW.STAIN_SAY[0]); stainSayT = 3.4; au.play('shimi', 0); }
  function mineSay() { // この一杯でかいた絵や、雲の子のこと。長い題は1行に入らないので使わない
    const l = [], k = kumo.list.length ? pick(kumo.list) : null, w = sora.works.filter(q => q.title.length <= 9); if (w.length) { const t = pick(w).title; l.push('「' + t + '」、下から見てた', '「' + t + '」、うちに飾りたい'); }
    if (k) l.push('「' + k.name + '」、うらがわも かわいい', '「' + k.name + '」の歌、底まで ひびいた', '「' + k.name + '」と、目が合ってる'); if (k && k.wins > 0) l.push('「' + k.name + '」に、押しだされた しずくです'); return l;
  }
  function pokeStain() {
    only('stain'); bottomTip(1); stainT = 0; stainN++; if (!stainL.length) { stainL = CW.STAIN_SAY.slice(1).sort(() => Math.random() - .5); const l = mineSay().sort(() => Math.random() - .5); if (l.length) { stainL.push(l[0]); if (l[1]) stainL.splice(-4, 0, l[1]); } if (dayName()) stainL.splice(-1, 0, pick(CW.DAY_STAIN[dayName()])); } // うしろから話す。さいしょは、きみの絵の話。特別な日は、2つめにその日の話
    stainSay = stainLine(stainN % 7 ? stainL.pop() : CW.STAIN_TIRED); stainSayT = 3.4; au.play('shimi', stainN); town.cheer(); kumo.scare(); // 住人も雲も、おどろいてはねる
  }
  // のんでいる途中でもう一度おすと、空がもどる(まちがえて押したときのため)
  // ひと口ずつ、ごくっ、ごくっと空がさがる。カップをたたくと、はやく飲める
  const GULP = .44, GULPS = 4, DRUNK = GULP * GULPS + .16;
  let gulpN = -1, wishWas = '';
  function drinkUi(on) {
    $('panel').classList.toggle('gulp', on); // のんでいる間は、道具と「見本」を休ませる
    if (on) { wishWas = $('wishText').textContent; $('wishText').textContent = 'ごくごく… カップをたたくと、はやく飲める'; } else if (wishWas) { if (wishDone > 0) $('wishText').textContent = wishWas; wishWas = ''; wishText(); }
    $('drink').classList.remove('call'); $('drink').classList.toggle('stop', on); $('drinkT').textContent = on ? 'やめる' : 'のみほす'; $('drinkS').textContent = on ? '空をもどす' : '底で明日を見る';
  }
  $('drink').addEventListener('click', () => {
    au.unlock(); if (mode === 'drink') { if (modeT > .55 && modeT < GULP * GULPS - .06) spit(); return; } /* はじめの .55 秒は受けつけない。すばやく2回押した人が、気づかずに「やめる」を押したことにならないように */ if (mode !== 'play') return;
    endShow(); letGo(); if (odai && !odai.done) { odai.t = COUNT; moveOdai(0); } /* お題の採点のとちゅうで飲んでも、点数とハートをなくさない(すぐ下の stopBout が odai を消すので、その前に採点をおわらせる) */ recall = ''; askT = 0; try { takeShot(); } catch (e) { shot = null; } /* 記念写真がとれなくても、のみほせるように */ stopBout(); mode = 'drink'; modeT = 0; gulpN = -1; stainDef = chooseStain(); stain = makeStain(stainDef); drinkUi(true); endIntro();
    /* 飲む直前に届いたお皿のお知らせは、捨てずに結果画面へまわす(お題の採点で届いたときや、まつりの間に待っていたとき) */
    const isPlate = s => s.indexOf('お皿が「') === 0, news = toasts.concat(waits).filter(isPlate).pop();
    if (news) { plateNews = news; waits.splice(0, waits.length, ...waits.filter(s => !isPlate(s))); }
    hushToasts(); toastT = Math.min(toastT, .01); kumo.mum(); // のんでいる間は、巨人の顔が主役。前のお知らせ、名札、音符はしまう
    town.shut(); town.say(pick(['空が さがってくる!', '飲まれるー!', '巨人の口、でかい!', 'すわれるー!']), town.upper(), false); town.cheer();
  });
  function spit() {
    F.swirl(-modeT * 2.3); mode = 'fill'; modeT = 1.1 * (1 - Math.sqrt(1 - clamp(level, 0, 1))); // いまの高さから、つぎ足す
    drinkUi(false); au.play('fill'); town.cheer(); town.say(pick(['空が もどってきた!', 'いまの、なに?', '巨人、猫舌なの?', 'ふう… 助かった']));
  }
  /* 巨人のタイプ診断:なにをどれだけしたかを数えておく */
  let tally = {};
  function did(k, n) { if (!show) tally[k] = (tally[k] || 0) + n; }
  function giantType() {
    const l = Object.keys(tally).filter(k => CW.GIANTS[k]).sort((a, b) => tally[b] - tally[a]); if (!l.length || tally[l[0]] < 1) return 'idle';
    return CW.TOOLS.filter(t => tally[t.id] > .5).length >= 8 && tally[l[0]] < 14 ? 'mix' : l[0];
  }
  /* 明日の予報は、飲んだ空で決まる。天気の id か、絵がら(m)のことばで CW.FC_BY をさがす。前の一杯と同じ文は避ける */
  let lastSky = '';
  function forecast(w) {
    let l = CW.FC_BY[w.id] || []; if (!l.length) for (const m of w.m.split(' ')) l = l.concat(CW.FC_BY[m] || []);
    const day = dayName(); if (day && Math.random() < .35) l = CW.DAY_FC[day]; // 特別な日は、ときどき その日だけの予報になる
    const fresh = l.filter(s => s !== lastSky); return pick(fresh.length ? fresh : CW.FC_SKY);
  }
  function showResult() {
    mode = 'bottom'; save.cups++; st.fest = 0; /* まつりの途中で飲んでも、ここで届いたお皿や建物のお知らせが、つぎの一杯まで待たされないように */ toasts.length = waits.length = 0; clearDom(); drinkUi(false); $('ui').classList.add('done'); reviewsUi(false); calmStain(); kao.gone(); st.face = 0; au.play('stamp');
    if (!save.stains[stainDef.id]) {
      save.stains[stainDef.id] = 1; const n = Object.keys(save.stains).length; au.play('find'); CW.afure.burst('#b4703a'); toast('新しいシミ! ' + n + ' / ' + CW.STAINS.length);
      if (n % 4 === 0) { save.hearts++; toast('シミが' + n + '種。ハート +1'); grow(); tray(); }
    }
    if (save.cups === 1) toast('どの空を飲むかで、シミも明日も変わる'); if (plateNews) { toast(plateNews); plateNews = ''; } store();
    stainFull = pick(CW.STAIN_A) + stainDef.n; $('stainName').textContent = '「' + stainFull + '」'; $('fWhy').textContent = '「' + CW.W_BY_ID[st.weather].n + '」を飲んだ きみの明日は'; $('fSky').textContent = lastSky = forecast(CW.W_BY_ID[st.weather]); $('fYaru').textContent = (Math.random() * 11 | 0) * 10 + '%';
    save.fc = lastSky; save.day = today(); store();
    const gt = CW.GIANTS[giantType()]; $('giant').textContent = gt[0]; $('giantT').textContent = gt[1];
    $('fWarn').textContent = pick(CW.FC_WARN); $('fLucky').textContent = pick(dayName() ? CW.DAY_LUCKY[dayName()] : CW.FC_LUCKY);
    const h = history.slice(-3), log = $('log'); log.textContent = ''; // ひとかたまりずつ span に入れて、天気の名前の途中では折れないようにする
    [save.cups + '杯目の空' + (cupNew ? '(新しい天気 ' + cupNew + '種)' : '')].concat(h.map((n, i) => (i ? '→ ' : history.length > 3 ? '… ' : '') + n)).forEach(s => { const e = document.createElement('span'); e.textContent = s; log.append(e, ' '); });
    const rv = $('reviews'), list = town.reviews(seen); rv.textContent = '';
    const champ = kumo.list.find(k => k.wins > 0), kid = kumo.list.find(k => k.par);
    if (kid && (!champ || Math.random() < .5)) { list.unshift({ n: '雲の' + kid.name, s: 5, t: kid.par + 'の子です' }); list.length = Math.min(2, list.length); }
    else if (champ) { list.unshift({ n: '雲の' + champ.name, s: 5, t: pick(['すもうに勝った。ごはんがうまい', 'まげが似合うと言われた', '次の空でも負けません']) }); list.length = Math.min(2, list.length); }
    else if (kumo.list.length) { list.unshift({ n: '雲の' + pick(kumo.list).name, s: 5, t: pick(['生まれてきて よかった', 'また かいてほしい', '砂糖が おいしい空だった', '次の一杯でも 待ってる']) }); list.length = Math.min(2, list.length); }
    if (sora.works.length) { list.unshift({ n: '画家のハケ', s: 5, t: '「' + pick(sora.works).title + '」の前で 泣きました' }); list.length = Math.min(2, list.length); }
    visitor = pick(CW.VISITOR); { const ten = sora.works.length > 0, e = document.createElement('small'); $('cardBtn').textContent = ten ? '個展を見る' : '画像にする'; e.textContent = ten ? 'きみの絵' : '今日の空'; $('cardBtn').append(e); } sora.clear();
    list.forEach(r => { const p = document.createElement('p'), s = document.createElement('b'), n = document.createElement('small'); s.textContent = '★★★★★'.slice(0, r.s) + '☆☆☆☆☆'.slice(r.s); n.textContent = r.n; p.append(s, r.t, n); rv.appendChild(p); });
    if (CW.DRINKS.some(d => d.un && d.un === save.cups)) au.play('unlock'); // 新しい飲みものは、下のボタンの「新」の札とゆれで知らせる(お知らせで、底の案内をかくさない)
    CW.SPOONS.forEach(p => { if (p.un && p.un === save.cups) { save.spoon = p.id; store(); toast('「' + p.n + 'のスプーン」が届いた! 図鑑で選べる'); au.play('clink'); } });
    nextDrink = save.drink; cups();
    $('wname').textContent = '空っぽ'; bottomTip(0); $('nums').textContent = '';
    town.reset(); town.gather(kumo.aisle(0), kumo.aisle(1)); /* 雲の席は、あけておく */ town.look(.5, .5); F.clear(); things = []; choirTaps = []; Object.assign(st, EMPTY, { bottom: true });
    openResult();
  }
  function openResult() { mode = 'bottom'; modeT = 0; /* 結果が出てからの秒数。出た直後の連打を受けつけないため(press) */ st.bottom = true; $('ui').classList.add('done'); $('panel').hidden = true; $('result').classList.add('fresh'); $('result').hidden = false; layout(); kumo.perch(); }
  function reviewsUi(on) { $('more').hidden = !on; $('result').classList.toggle('rev', on); $('result').scrollTop = 0; /* 前に見ていた途中の高さを残さず、いつも上から見せる */ $('moreBtn').textContent = on ? 'もどる' : 'くわしく'; if (!on) { const e = document.createElement('small'); e.textContent = '巨人の診断'; $('moreBtn').append(e); } $('moreBtn').setAttribute('aria-expanded', String(on)); }
  $('moreBtn').addEventListener('click', () => { au.unlock(); if (mode !== 'bottom') return; au.play('tick'); $('result').classList.remove('fresh'); if ($('more').hidden) only(''); /* カップが小さくなるので、出ている吹き出しと名札はしまう */ reviewsUi($('more').hidden); layout(); });
  /* ---- 今日の一杯を画像にする(飲む直前の空+底のシミ+予報) ---- */
  let shot = null, shotName = '', shotNews = '';
  let clean = false; // 画像には、見本の手や「つまんで!」を写さない
  function takeShot() {
    const w = CW.W_BY_ID[st.weather], s = R * 1.09; shotName = w.n; shotNews = newsOf(w); /* 先に決める。写真がとれなかったときも、前の一杯の天気の名前が画像に残らないように */
    const back = town.pose(st); /* みんなでこっちを向いて、集合写真 */ clean = true; try { draw(); } finally { clean = false; back(); }
    shot = document.createElement('canvas'); shot.width = shot.height = 760; const g = shot.getContext('2d'); g.fillStyle = drink.plate[1]; g.fillRect(0, 0, 760, 760);
    g.imageSmoothingQuality = 'high'; g.drawImage(cv, (cx - s) * dpr, (cy - s) * dpr, s * 2 * dpr, s * 2 * dpr, 0, 0, 760, 760);
  }
  function skyBack(g, disc) { // 画像のうしろの机も、飲んだ空の色にそめて、雪や星をちらす
    const w = CW.W_BY_ID[st.weather], has = m => (' ' + w.m + ' ').indexOf(' ' + m + ' ') >= 0, rnd = town.rng(save.cups * 31 + 7), kind = ['petal', 'snow', 'star', 'rain', 'bubble', 'love', 'dust', 'ice'].find(has);
    g.globalAlpha = .3; g.fillStyle = w.c; g.fillRect(0, 0, 1080, 1440); g.globalAlpha = 1; if (!kind) return; g.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = rnd() * 1080, y = 300 + rnd() * 850, s = .6 + rnd() * .9, a = rnd() * TAU; if (Math.hypot(x - 540, y - 718) < 432 || Math.hypot(x - 886, y - 1130) < 180) continue; g.globalAlpha = .55 + rnd() * .4;
      if (kind === 'petal') { g.fillStyle = '#ffc4d0'; g.beginPath(); g.ellipse(x, y, 14 * s, 8 * s, a, 0, TAU); g.fill(); }
      else if (kind === 'star') { g.fillStyle = '#ffe9a0'; g.beginPath(); for (let k = 0; k < 8; k++) { const q = (k % 2 ? 4 : 14) * s; g.lineTo(x + Math.cos(k / 8 * TAU) * q, y + Math.sin(k / 8 * TAU) * q); } g.closePath(); g.fill(); }
      else if (kind === 'rain') { g.strokeStyle = '#d8ecf8'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9 * s, y + 34 * s); g.stroke(); }
      else if (kind === 'bubble') { g.strokeStyle = '#d6f2fa'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 13 * s, 0, TAU); g.stroke(); }
      else if (kind === 'love') { const q = 14 * s; g.fillStyle = '#ff9db0'; g.beginPath(); g.moveTo(x, y + q); g.bezierCurveTo(x - q * 1.6, y - q * .1, x - q * .7, y - q * 1.1, x, y - q * .3); g.bezierCurveTo(x + q * .7, y - q * 1.1, x + q * 1.6, y - q * .1, x, y + q); g.fill(); }
      else if (kind === 'dust') disc(x, y, 5 * s, '#e9b877'); else disc(x, y, 9 * s, kind === 'ice' ? '#bfe6f2' : '#ffffff');
    }
    g.globalAlpha = 1;
  }
  function makeCard() {
    const MIN = 'px "Hiragino Mincho ProN","Yu Mincho","MS PMincho",serif', RND = 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif', k = document.createElement('canvas'), band = kumo.list.slice(-3), more = band.length ? 196 : 0; k.width = 1080; k.height = 1440 + more; const g = k.getContext('2d');
    const text = (s, x, y, max, font, col, al) => { g.font = '700 ' + font; g.fillStyle = col; g.textAlign = al || 'left'; g.fillText(s, x, y, max); }, disc = (x, y, r, col) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); };
    g.fillStyle = '#0f3d3b'; g.fillRect(0, 0, 1080, 1440); skyBack(g, disc); g.save(); g.translate(540, 700); g.rotate(-.5); g.fillStyle = 'rgba(255,236,180,.08)'; g.fillRect(-1200, -420, 2400, 300); g.fillRect(-1200, -40, 2400, 300); g.restore();
    disc(556, 742, 412, 'rgba(0,16,16,.4)'); disc(540, 718, 410, drink.plate[0]); g.strokeStyle = drink.line; g.lineWidth = 8; g.beginPath(); g.arc(540, 718, 392, 0, TAU); g.stroke();
    if (shot) { g.save(); g.beginPath(); g.arc(540, 718, 366, 0, TAU); g.clip(); g.drawImage(shot, 540 - 368, 718 - 368, 736, 736); g.restore(); }
    text('カップの中の天気', 48, 84, 640, 50 + MIN, '#f6ecd9'); { const d = new Date(); text((d.getMonth() + 1) + '月' + d.getDate() + '日  ' + save.cups + '杯目 ' + drink.n, 1032, 82, 540, 32 + RND, '#ffd24a', 'right'); } /* 「明日は」が、いつの明日か分かるように */
    g.fillStyle = '#17408f'; g.fillRect(0, 118, 1080, 168); text(shotName, 52, 208, 976, 80 + MIN, '#0a1c44'); text(shotName, 48, 204, 976, 80 + MIN, '#fff'); text(shotNews, 50, 262, 980, 32 + RND, '#fff');
    g.fillStyle = '#f6ecd9'; g.fillRect(0, 1158, 1080, 282 + more);
    disc(886, 1130, 158, '#d23c26'); disc(886, 1130, 148, drink.inner[1]); if (stain) g.drawImage(stain, 886 - 138, 1130 - 138, 276, 276);
    text('底のシミは', 48, 1212, 400, 30 + RND, '#7d6654'); text($('stainName').textContent, 34, 1282, 680, 62 + MIN, '#d23c26');
    text('この空をつくったのは「' + $('giant').textContent + '」', 48, 1346, 984, 38 + RND, '#2a1a14'); text('明日は「' + $('fSky').textContent + '」 お守りは「' + $('fLucky').textContent + '」', 48, 1402, 984, 32 + RND, '#5c4636');
    if (more) { // 今日の歌:雲の絵を楽譜にする
      const y0 = 1444, x0 = 236, x1 = 1034, w = (x1 - x0) / band.length; text('今日の歌', 48, y0 + 62, 170, 38 + MIN, '#d23c26'); text('作曲 巨人', 50, y0 + 104, 170, 26 + RND, '#7d6654');
      g.strokeStyle = '#b9a184'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 5; i++) { g.moveTo(x0, y0 + 26 + i * 20); g.lineTo(x1, y0 + 26 + i * 20); } for (let i = 0; i <= band.length; i++) { g.moveTo(x0 + i * w, y0 + 26); g.lineTo(x0 + i * w, y0 + 106); } g.stroke(); g.lineCap = 'round';
      band.forEach((q, b) => {
        g.fillStyle = g.strokeStyle = ['#17408f', '#d23c26', '#2a1a14'][b]; g.lineWidth = 4;
        q.song.forEach((d, i) => { if (d < 0) return; const x = x0 + b * w + (i + .6) * w / 8.2, y = y0 + 116 - d * 10, up = d < 5 ? -1 : 1; g.beginPath(); g.ellipse(x, y, 12, 8.5, -.35, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - up * 10.5, y); g.lineTo(x - up * 10.5, y + up * 42); g.stroke(); });
        text('「' + q.name + '」', x0 + (b + .5) * w, y0 + 174, w - 8, 25 + RND, '#5c4636', 'center');
      });
    }
    return k.toDataURL('image/jpeg', .92);
  }
  function closeCard() { $('card').hidden = true; $('cardBtn').focus(); }
  let visitor = '';
  /* 画像カードの「今日の歌」:鳴っている音符を、光る玉がはねながらたどる。位置と速さは makeCard と audio.js の song に合わせる */
  let songAt = 0, songL = [], cardSky = false, cardAt = -999; // cardAt: 画像の画面を開いた時刻
  function playSong() { if (songAt || !kumo.list.length) return; songL = kumo.list.slice(-3); songAt = performance.now(); au.play('song', songL); } // 鳴っている間は、重ねて鳴らさない
  function moveSong() {
    if (!songAt) return; const s = ((performance.now() - songAt) / 1000 - .4) / .17, n = songL.length * 8, e = $('cardDot'); if (s > n + 2) songAt = 0;
    let i = Math.min(n - 1, Math.floor(s)); while (i >= 0 && songL[i >> 3].song[i % 8] < 0) i--; // 休みのあいだは、前の音で待つ
    const on = !!songAt && i >= 0 && cardSky && !$('card').hidden; e.hidden = !on; if (!on) return;
    const b = $('cardImg').getBoundingClientRect(), w = 798 / songL.length, z = b.width / 1080, age = s - i, x = b.left + (236 + (i >> 3) * w + (i % 8 + .6) * w / 8.2) * z, y = b.top + (1560 - songL[i >> 3].song[i % 8] * 10) * z;
    e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (.9 + .4 * Math.exp(-age * 2.2)).toFixed(2) + ')';
  }
  $('cardImg').addEventListener('click', () => { au.unlock(); if (cardSky) playSong(); });
  function showCard(ten) { // ten: 巨人の個展のポスター
    try {
      cardSky = !ten; $('cardDot').hidden = true; $('cardHint').textContent = !ten && kumo.list.length ? '飲む直前の集合写真。タップで歌、長押しで保存' : '画像を長押しすると保存できます';
      const url = ten ? sora.poster({ drink, grade: town.grade(townSize()), line: visitor }) : makeCard(), img = $('cardImg'); img.src = url; img.alt = ten ? '巨人の個展のポスター' : '今日の一杯と明日の予報'; img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      $('cardSave').href = url; $('cardSave').download = ten ? 'cup-gallery.jpg' : 'cup-weather.jpg'; $('cardTabs').hidden = !sora.works.length;
      document.querySelectorAll('#cardTabs button').forEach(e => { const on = (e.dataset.c === 'ten') === ten; e.classList.toggle('sel', on); e.setAttribute('aria-pressed', String(on)); });
      $('card').hidden = false; au.play('snap'); return true;
    } catch (e) { console.error('card:', e); toast('画像を作れませんでした'); return false; }
  }
  $('cardBtn').addEventListener('click', () => {
    au.unlock(); if (mode !== 'bottom') return;
    if (showCard(sora.works.length > 0)) { cardAt = performance.now(); playSong(); $('cardClose').focus(); } // 絵をかいた一杯では、個展から見せる
  });
  document.querySelectorAll('#cardTabs button').forEach(e => e.addEventListener('click', () => { au.unlock(); if (mode === 'bottom' && showCard(e.dataset.c === 'ten') && cardSky) playSong(); }));
  /* 「個展を見る」をすばやく2回押すと、2回めが、すぐ下に出てくる「保存する」「とじる」に当たる。開いてから .5 秒は受けつけない */
  const justOpened = () => performance.now() - cardAt < 500;
  $('cardSave').addEventListener('click', e => { if (justOpened()) e.preventDefault(); });
  $('cardClose').addEventListener('click', () => { if (!justOpened()) closeCard(); });

  // つぎの飲みもの
  let nextDrink = 'coffee';
  /* 一杯ごとに、まだ見ていない見どころを1つずつ紹介する。つぎの一杯の、最初のおねがいになる(どれも「見本」つき) */
  const FUN = [['sumo', '雲ずもう'], ['gassho', '雲の合唱'], ['kekkon', '雲の結婚式'], ['domino', '角砂糖ドミノ']];
  const aiming = () => !!wish && !!wish.aim && wishDone <= 0; // 図鑑でねらっている天気があれば、そちらを先に。もう見つけた(かなった直後の)ものは数えない
  function nextFun() { // 見なかったものは、また順番がまわってきたときに
    if (save.cups < 2 || !save.found.rakugaki || aiming()) return null; const l = FUN.filter(f => !save.found[f[0]] && canGrant({ w: [f[0]] })); return l.length ? l[(save.cups - 2) % l.length] : null;
  }
  function nextGoal() { // 「もう一杯」にそえる、つぎのお楽しみか、つぎに手に入るもの
    if (!save.found.rakugaki && !aiming()) return 'つぎは 絵をかこう'; /* まだ絵をかかずに飲んだ人には、いちばんの見どころを先にすすめる */ if (save.cups === 1 && !aiming()) return 'つぎは 絵のお題'; const f = nextFun(); if (f) return 'つぎは ' + f[1].replace('角砂糖', CW.DRINKS.find(d => d.id === nextDrink).names.sugar || '角砂糖');
    const t = CW.TOOLS.find(q => !usable(q)); if (t) return '天気あと' + (t.un - count()) + '種で' + (CW.DRINKS.find(d => d.id === nextDrink).names[t.id] || t.n);
    const p = CW.PLATES.find(q => q.un > save.hearts); if (p) return 'ハートあと' + (p.un - save.hearts) + 'でお皿';
    const s = CW.SPOONS.find(q => q.un > save.cups); if (s) return 'あと' + (s.un - save.cups) + '杯でスプーン';
    const n = CW.WEATHER.length - count(); return n ? '図鑑 あと' + n + '種' : 'つぎは、どんな空?';
  }
  function cups() {
    const box = $('cups'); box.textContent = ''; $('goal').textContent = nextGoal();
    const soon = CW.DRINKS.filter(d => save.cups < d.un).sort((a, b) => a.un - b.un)[0]; // まだ届いていないものは、つぎの1つだけ見せる
    CW.DRINKS.forEach(d => {
      if (save.cups < d.un && d !== soon) return; const e = document.createElement('button'), i = document.createElement('i'), ok = save.cups >= d.un; e.type = 'button'; e.className = 'cup' + (ok ? '' : ' lock') + (ok && nextDrink === d.id ? ' sel' : '') + (d.un && d.un === save.cups && nextDrink !== d.id ? ' fresh' : ''); // いま届いた飲みものは、ゆれて知らせる
      i.style.background = ok ? d.dot : 'transparent'; e.append(i, ok ? d.n : 'あと' + (d.un - save.cups) + '杯'); e.disabled = !ok; e.setAttribute('aria-pressed', String(ok && nextDrink === d.id));
      e.addEventListener('click', () => { au.unlock(); au.play('tick'); nextDrink = d.id; cups(); }); box.appendChild(e);
    });
  }
  function newCup(first) {
    demoOn = false; /* 「絵のかきかたを見る」の手と札が出たまま飲んだとき、つぎの一杯のお題に重ねない */ songAt = 0; au.hushSong(); /* 画像の画面で鳴らした「今日の歌」が、まだつづいていたら、新しい一杯に持ちこさない */
    origin = 'demo'; /* 「タップだと…」「しずくが雲になった!」「まいごの雲が…」の文は、つぎの一杯に持ちこさない */
    newsT = 0; wantKey = ''; CW.TOOLS.forEach(t => btns[t.id].removeAttribute('data-want')); $('tray').classList.remove('guide'); /* 前の一杯のおねがいの「これ」や数字の札も、注ぎはじめに残さない。いるときは、注ぎおわると wantUi が付けなおす */
    endShow(); stopBout(); retry = null; yokozuna = false; setDrink(save.drink); town.reset(); if (!first) town.scatter(); catOn = false; btns.spoon.classList.remove('fresh'); clearDom(); domPrize = false; st.idle = 0; tray(); if (!first && save.cups === 1 && save.found.rakugaki && !aiming()) { wishDone = 0; nextWish(true); } /* 2杯めは、お題から始まる */ else if (!first && nextFun()) { const f = nextFun()[0]; wishDone = 0; wishAge = 0; wish = CW.WISHES.find(w => w.w[0] === f); $('wish').classList.remove('ok'); wishText(); wishUi(); } /* 3杯めからは、まだ見ていない見どころ */ else if (wish && wishDone > 0) { wishDone = 0; nextWish(); } /* かなった直後に飲んだとき、前の一杯の「かないました。次は のみほす」の文を、新しい一杯に残さない */ else if (wish && (!canGrant(wish) || wish.prev !== undefined /* 前の一杯の「もういちど」のお題は、持ちこさない */ || (!wish.aim && wishAge > 60))) nextWish(); rolls = []; petSum = 0; petDone = false; seen = [];
    tally = {}; F.clear(); F.swirl(.14); if (!first || save.found.rakugaki) for (let i = 0; i < 44; i++) { const k = i / 43, a = k * TAU * 1.6, r = .03 + k * .15; F.addDye(drink.first, .5 + Math.cos(a) * r, .5 + Math.sin(a) * r, .034 - k * .012, .42); } // 最初のひとまわし
    cupNew = 0; snowCap = 0; things = []; steam.length = 0; history = []; kumo.settle(); kumo.mum(); /* 底で雲が話していた文と名札を、新しい空に持ちこさない */ if (!first && kumo.list.length) toast('「' + kumo.list[0].name + '」が待っていた'); demoT = first ? -.05 : -.4; choirTaps = []; sora.clear(); sora.works.length = 0; CW.afure.clear(); Object.assign(st, EMPTY, { bottom: false, heat: .06, cloud: 0, dust: 0, soda: 0, berry: 0, lemon: 0, suns: 0 }); /* 前の一杯の色が、注ぎはじめに残らないように */
    mode = 'fill'; modeT = 0; level = 0; cand = 'black'; candT = 0;
    $('panel').hidden = false; $('result').hidden = true; $('ui').classList.remove('done'); drinkUi(false); wishUi(); /* 前の一杯の「さいごは『のみほす』」でしまった「見本」を、おねがいが同じままでも出しなおす */ layout();
    setWeather('black'); if (!first) { au.play('fill'); town.say(pick(['底の #のシミ、どこ行った?', '#のシミなら、洗ったよ', 'おかえり、巨人。底で #のシミ見た?', '新しい空だ! #のシミは もういない']).replace('#', stainDef.n), null, false); }
    const known = Object.keys(save.kinds); if (first && known.length) { const k = hatch(pick(known), .5, .42); toast('常連の「' + k.name + '」が来ている'); } // 前にかいたことのある形の雲が、遊びにくる
  }
  $('again').addEventListener('click', () => { au.unlock(); if (mode === 'bottom') {
    /* すぐに「もう一杯」を押した人の画面に、前の一杯の結果のお知らせ(シミ、大合唱)を持ちこまない。お題の文に目が向くように。届いたスプーンやハートのお知らせは残す */
    toasts.splice(0, toasts.length, ...toasts.filter(s => !/^(新しいシミ|どの空を|お皿が「|\d+人ぜんいん)/.test(s))); toastT = Math.min(toastT, .01);
    save.drink = nextDrink; store(); newCup(false);
  } });

  /* ---- 図鑑 ---- */
  function motif(g, w, known) {
    const S = 78, r = 36; g.clearRect(0, 0, S, S); g.save(); g.translate(S / 2, S / 2); g.beginPath(); g.arc(0, 0, r + 2, 0, TAU); g.fillStyle = '#f6ecd9'; g.fill(); g.beginPath(); g.arc(0, 0, r - 1, 0, TAU); g.clip();
    g.fillStyle = known ? w.c : '#1d0f09'; g.fillRect(-r, -r, S, S);
    const rnd = town.rng(w.n.length * 77 + w.n.charCodeAt(0)), has = m => (' ' + w.m + ' ').indexOf(' ' + m + ' ') >= 0; g.lineCap = 'round';
    if (known) {
      if (has('horizon')) { const q = g.createRadialGradient(0, 0, 4, 0, 0, r); q.addColorStop(0, 'rgba(50,20,70,.6)'); q.addColorStop(1, 'rgba(255,214,110,.85)'); g.fillStyle = q; g.fillRect(-r, -r, S, S); }
      if (has('heat')) { g.strokeStyle = 'rgba(255,80,40,.6)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, 17 + k * 5, 0, TAU); g.stroke(); } }
      if (has('star')) { g.fillStyle = '#fff3c4'; for (let i = 0; i < 26; i++) { const z = 1 + rnd() * 1.6; g.fillRect(-28 + rnd() * 56, -28 + rnd() * 56, z, z); } }
      if (has('seiza')) { const l = [[-20, 8], [-9, -12], [3, 1], [15, -14], [21, 10]]; g.strokeStyle = '#cfd4ff'; g.lineWidth = 1.6; g.beginPath(); l.forEach(p => g.lineTo(p[0], p[1])); g.stroke(); g.fillStyle = '#ffe9a0'; l.forEach(p => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 1.6 : 5.5; g.lineTo(p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q); } g.closePath(); g.fill(); }); }
      if (has('dust')) { g.fillStyle = 'rgba(110,58,20,.6)'; for (let i = 0; i < 70; i++) g.fillRect(-32 + rnd() * 64, -32 + rnd() * 64, 1.8, 1.8); }
      if (has('aurora')) for (let k = 0; k < 6; k++) { g.strokeStyle = `hsla(${150 + k * 24},85%,62%,.65)`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = 19 - k * 2 + Math.sin(a * 4) * 3; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); }
      if (has('rainbow')) ['#e8503c', '#f5a03a', '#f7dc4a', '#58b86a', '#4a6fd8'].forEach((q, k) => { g.strokeStyle = q; g.lineWidth = 3; g.beginPath(); g.arc(0, 6, 21 - k * 3, Math.PI, 0); g.stroke(); });
      if (has('swirl')) { g.strokeStyle = 'rgba(255,250,238,.85)'; g.lineWidth = has('swirl2') ? 5 : 3; for (let l = 0; l < 2; l++) { g.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .17 + l * Math.PI, q = 3 + i * .58; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); } }
      if (has('wind')) { g.strokeStyle = 'rgba(255,240,214,.8)'; g.lineWidth = 2.2; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(0, 0, 8 + k * 6, k * 1.4, k * 1.4 + 3.4); g.stroke(); } }
      if (has('dohyo')) { g.fillStyle = '#dcb071'; g.strokeStyle = '#f6e5b8'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#2a1a20'; g.beginPath(); g.ellipse(0, -14, 5, 2.4, 0, 0, TAU); g.ellipse(1, -18, 2, 4, .3, 0, TAU); g.fill(); }
      if (has('cloud')) { g.fillStyle = has('rain') || has('bolt') ? '#c9c2ba' : '#fffaf0'; const big = has('cloud2') ? 1.45 : 1; [[-9, 2, 8], [0, -3, 10], [9, 2, 8], [0, 4, 8]].forEach(p => { g.beginPath(); g.arc(p[0] * big, p[1] * big, p[2] * big, 0, TAU); g.fill(); }); }
      if (has('face')) { g.fillStyle = g.strokeStyle = '#33222a'; g.lineWidth = 1.6; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 5, -1, 1.6, 2.2, 0, 0, TAU); g.fill(); } g.beginPath(); g.arc(0, 2, 2.2, .2, Math.PI - .2); g.stroke(); }
      if (has('love')) [[-20, -14, 6], [19, -16, 8], [17, 17, 5]].forEach(p => { const x = p[0], y = p[1], z = p[2]; g.fillStyle = '#ee4a66'; g.beginPath(); g.moveTo(x, y + z); g.bezierCurveTo(x - z * 1.6, y - z * .1, x - z * .7, y - z * 1.1, x, y - z * .3); g.bezierCurveTo(x + z * .7, y - z * 1.1, x + z * 1.6, y - z * .1, x, y + z); g.fill(); });
      if (has('note')) [[-20, -12, '#ffd24a'], [17, -17, '#9fe6d4'], [18, 20, '#ff9d8a']].forEach(p => { g.fillStyle = g.strokeStyle = p[2]; g.lineWidth = 1.8; g.beginPath(); g.ellipse(p[0], p[1], 3.6, 2.6, -.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(p[0] + 3.2, p[1]); g.lineTo(p[0] + 3.2, p[1] - 10); g.quadraticCurveTo(p[0] + 4, p[1] - 7, p[0] + 7.5, p[1] - 6); g.stroke(); });
      if (has('sun')) (has('suns') ? [[-10, 5, 8], [11, 5, 8], [0, -12, 8]] : [[0, 0, 11]]).forEach(p => { g.fillStyle = '#ffd83e'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); g.strokeStyle = '#fff6c0'; g.lineWidth = 1.6; g.stroke(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(p[0] + Math.cos(a) * p[2] * .7, p[1] + Math.sin(a) * p[2] * .7); g.lineTo(p[0] - Math.cos(a) * p[2] * .7, p[1] - Math.sin(a) * p[2] * .7); g.stroke(); } });
      if (has('ice')) { g.fillStyle = 'rgba(226,247,252,.8)'; [[-12, -8, .3], [3, -2, -.2], [-7, 5, .7]].forEach(p => { g.save(); g.translate(p[0], p[1]); g.rotate(p[2]); g.fillRect(-1, -1, 12, 12); g.restore(); }); }
      if (has('steam')) { g.strokeStyle = 'rgba(255,250,240,.75)'; g.lineWidth = 3.5; [-10, 0, 10].forEach(x => { g.beginPath(); g.moveTo(x, 13); g.bezierCurveTo(x - 9, 4, x + 9, -4, x, -14); g.stroke(); }); }
      if (has('bubble')) { g.strokeStyle = '#fff'; g.lineWidth = 1.3; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-22 + rnd() * 44, -22 + rnd() * 44, 1.5 + rnd() * 3.4, 0, TAU); g.stroke(); } }
      if (has('rain')) { g.strokeStyle = '#d8ecf8'; g.lineWidth = has('rain2') ? 2.6 : 1.5; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd() * .1, q = 10 + rnd() * 13; g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a) * (q + 6), Math.sin(a) * (q + 6)); } g.stroke(); }
      if (has('snow') || has('petal')) { g.fillStyle = has('petal') ? '#fff0f3' : '#fff'; for (let i = 0; i < 34; i++) { g.beginPath(); g.arc(-28 + rnd() * 56, -28 + rnd() * 56, (has('snow2') ? 2 : 1) + rnd() * 1.5, 0, TAU); g.fill(); } }
      if (has('shoot')) { g.strokeStyle = '#fffbe0'; g.lineWidth = 2; [[-14, -10], [2, 0], [-6, 10]].forEach(p => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 15, p[1] - 8); g.stroke(); }); }
      if (has('cat')) {
        g.fillStyle = '#fffaf0'; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * 20, -4); g.lineTo(m * 17, -23); g.lineTo(m * 5, -13); g.closePath(); g.fill(); } g.beginPath(); g.ellipse(0, 1, 21, 16, 0, 0, TAU); g.fill();
        g.strokeStyle = '#3a2a2a'; g.lineWidth = 1.8; for (const m of [-1, 1]) { g.beginPath(); g.arc(m * 9, 0, 3.6, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(m * 2.4, 6, 2.4, 0, Math.PI); g.stroke(); }
      }
      if (has('kao')) { g.save(); g.translate(0, 2); g.scale(23, 23); CW.kao.art(g, { eye: has('wind') ? 0 : 1, mouth: has('wind') ? 1 : 0, tw: 0, lx: 0, ly: .4, red: has('wind') }); g.restore(); }
      if (has('eclipse')) { g.strokeStyle = 'rgba(255,240,190,.9)'; g.lineWidth = 4; g.fillStyle = '#0e0a18'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.stroke(); }
      if (has('lantern')) { g.strokeStyle = '#1a0e09'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -34, 30, .5, Math.PI - .5); g.stroke(); [[-17, -9, '#e8503c'], [0, -3, '#fff0b0'], [17, -9, '#5fb0a8']].forEach(p => { g.fillStyle = p[2]; g.beginPath(); g.ellipse(p[0], p[1], 5, 6.5, 0, 0, TAU); g.fill(); }); }
      if (has('person')) [[-11, -4, '#e2573c'], [12, 0, '#5fb0a8'], [0, 14, '#f0b43c']].forEach(p => { g.fillStyle = p[2]; g.beginPath(); g.arc(p[0], p[1] - 7, 7.5, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(p[0] - 1.6, p[1], 3.2, 6); g.fillStyle = '#f3cfa6'; g.beginPath(); g.arc(p[0], p[1] - 2, 2.6, 0, TAU); g.fill(); });
      if (w.k) [[-11, -9, -.3], [12, -5, .4], [-1, 11, .1]].forEach((p, i) => { g.save(); g.translate(p[0], p[1]); g.rotate(w.k === 'kikyu' ? 0 : p[2]); g.scale(8.5, 8.5); town.icon(g, w.k, i); g.restore(); });
      if (has('sea')) { g.save(); g.translate(-2, 1); g.scale(20, 20); town.whaleShape(g, 0); g.restore(); }
      if (has('fire')) { g.lineWidth = 2.2; [[-9, -8, 13, '#ff8f6a'], [12, 2, 11, '#7fd4ff'], [-6, 15, 9, '#ffd76a']].forEach(p => { g.strokeStyle = p[3]; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.moveTo(p[0] + Math.cos(a) * p[2] * .45, p[1] + Math.sin(a) * p[2] * .45); g.lineTo(p[0] + Math.cos(a) * p[2], p[1] + Math.sin(a) * p[2]); } g.stroke(); }); }
      if (has('bolt')) { g.fillStyle = '#ffe14a'; g.beginPath(); [[4, -20], [-9, 3], [-1, 3], [-5, 21], [10, -4], [2, -4]].forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); }
    }
    g.fillStyle = known ? '#1a0e09' : '#3a2115'; for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * TAU); const h = 4 + rnd() * 6; g.fillRect(-4, r - h, 8, h + 2); g.restore(); }
    if (!known) { g.fillStyle = '#8a6a52'; g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 1); }
    g.restore();
  }
  function plate(g, known, col) { // 雲とシミの図鑑の、丸い下地
    g.beginPath(); g.arc(39, 39, 38, 0, TAU); g.fillStyle = '#f6ecd9'; g.fill(); g.beginPath(); g.arc(39, 39, 35, 0, TAU); g.fillStyle = known ? col : '#1d0f09'; g.fill();
    if (!known) { g.fillStyle = '#8a6a52'; g.font = '700 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 39, 40); }
  }
  function openBook(tab) {
    const grid = $('grid'); grid.textContent = ''; endShow(); letGo();
    const add = (name, note, paint, tap) => {
      const d = document.createElement(tap ? 'button' : 'div'), k = document.createElement('canvas'), n = document.createElement('div'), s = document.createElement('small');
      d.className = 'card'; k.width = k.height = 156; const g = k.getContext('2d'); g.scale(2, 2); paint(g); n.textContent = name; s.textContent = note; d.append(k, n, s); grid.appendChild(d);
      if (tap) { d.type = 'button'; const m = document.createElement('em'); m.textContent = 'ねらう'; d.appendChild(m); d.addEventListener('click', tap); }
    };
    const title = s => { const h = document.createElement('h3'); h.textContent = s; grid.appendChild(h); };
    let num = '';
    if (tab === 'cloud') {
      title('かいた雲'); CW.CLOUDS.forEach(w => { const known = !!save.kinds[w.k]; add(known ? w.n : '???', known ? 'とくぎ: ' + w.pow : w.how, g => { plate(g, known, '#a5673a'); if (known) kumo.ghost(g, 39, 39, 74, w.k, .5, .5, 1, 0); }); });
      title('空のお客'); CW.GUESTS.forEach(w => { const known = !!save.guests[w.k]; add(known ? w.n : '???', known ? w.t : '空を横切ったら タップ', g => { plate(g, known, '#6fa8c0'); if (known) { g.save(); g.translate(39, w.k === 'fusen' ? 33 : 40); g.scale(21, 21); CW.kyaku.art(g, w.k, 0); g.restore(); } }); });
      num = Object.keys(save.kinds).length + ' / ' + CW.CLOUDS.length + '種  ' + Object.keys(save.hues).length + ' / ' + Object.keys(kumo.HUE).length + '色' + (save.nite ? '  お題' + save.nite + '%' : '');
    } else if (tab === 'plate') { // おすと、受け皿がその柄になる
      title('お皿');
      CW.PLATES.forEach(p => {
        const ok = save.hearts >= p.un, on = ok && save.plate === p.id, e = document.createElement('button'), k = document.createElement('canvas'), n = document.createElement('div'), s = document.createElement('small'), g = k.getContext('2d');
        e.type = 'button'; e.className = 'card' + (on ? ' sel' : ''); e.disabled = !ok; e.setAttribute('aria-pressed', String(on)); k.width = k.height = 156; g.scale(2, 2);
        if (ok) {
          const disc = (r, col) => { g.beginPath(); g.arc(39, 39, r, 0, TAU); g.fillStyle = col; g.fill(); };
          disc(38, drink.plate[1]); platePattern(g, p.id, 39, 39, 26.5, drink.line, drink.ring); disc(28.5, drink.cup[1]); disc(26, drink.dot);
        } else plate(g, false, '');
        n.textContent = ok ? p.n : '???'; s.textContent = on ? '使用中' : ok ? 'これにする' : 'ハート あと' + (p.un - save.hearts); e.append(k, n, s);
        e.addEventListener('click', () => { au.unlock(); au.play('clink'); save.plate = p.id; store(); paintBg(); const y = grid.scrollTop; openBook('plate'); grid.scrollTop = y; /* えらんだお皿が画面の外へ行かないように、見ていた高さのままにする */ }); grid.appendChild(e);
      });
      title('スプーン');
      CW.SPOONS.forEach(p => {
        const ok = save.cups >= p.un, on = ok && save.spoon === p.id, e = document.createElement('button'), k = document.createElement('canvas'), n = document.createElement('div'), s = document.createElement('small'), g = k.getContext('2d');
        e.type = 'button'; e.className = 'card' + (on ? ' sel' : ''); e.disabled = !ok; e.setAttribute('aria-pressed', String(on)); k.width = k.height = 156; g.scale(2, 2); plate(g, ok, '#a5673a'); if (ok) spoon(g, 20, 56, -.75, 13, p);
        n.textContent = ok ? p.n : '???'; s.textContent = on ? '使用中' : ok ? 'これにする' : 'あと' + (p.un - save.cups) + '杯'; e.append(k, n, s);
        e.addEventListener('click', () => { au.unlock(); au.play('clink'); save.spoon = p.id; store(); const y = grid.scrollTop; openBook('plate'); grid.scrollTop = y; }); grid.appendChild(e);
      });
      num = 'ハート ' + save.hearts + '  ' + save.cups + '杯';
    } else if (tab === 'stain') {
      CW.STAINS.forEach(w => { const known = !!save.stains[w.id]; add(known ? w.n : '???', w.hint, g => { plate(g, known, '#eddfc4'); if (known) { g.imageSmoothingQuality = 'high'; g.drawImage(makeStain(w, 240), 5, 5, 68, 68); } }); });
      num = Object.keys(save.stains).length + ' / ' + CW.STAINS.length + '種  ' + save.cups + '杯';
    } else {
      tab = 'sky'; CW.WEATHER.slice().reverse().forEach(w => { const known = !!save.found[w.id]; add(known ? w.n : '???', hintOf(w), g => motif(g, w, known), !known && mode === 'play' && w.id !== 'kami' && canGrant({ w: [w.id] }) ? () => aim(w) : null); });
      num = count() + ' / ' + CW.WEATHER.length + '種' + (save.dom ? '  ドミノ' + save.dom : '');
    }
    document.querySelectorAll('#tabs button').forEach(e => { const on = e.dataset.t === tab; e.classList.toggle('sel', on); e.setAttribute('aria-pressed', String(on)); });
    $('bookNum').textContent = num; grid.scrollTop = 0; if ($('book').hidden) { $('book').hidden = false; $('bookClose').focus(); }
  }
  function aim(w) { // まだ見ていない天気を、つぎのおねがいにする
    au.unlock(); au.play('tick'); endIntro(); /* 最初の案内が出たままだと、ねらった天気の出し方がかくれる */ target(w); closeBook();
  }
  function target(w) {
    retry = null; wishDone = 0; wishAge = 0; wish = { w: [w.id], t: w.hint, ok: '「' + w.n + '」を見つけました', aim: true }; $('wish').classList.remove('ok'); wishText(); wishUi();
  }
  function closeBook() { $('book').hidden = true; $('bookBtn').focus(); }
  document.querySelectorAll('#tabs button').forEach(e => e.addEventListener('click', () => { au.unlock(); au.play('tick'); openBook(e.dataset.t); }));

  /* ---- 遊びかた(いつでも開ける) ---- */
  function openHelp() {
    endShow(); letGo(); const box = $('helpTools'); box.textContent = '';
    document.querySelectorAll('#helpBody li,#helpBody dt,#helpBody dd').forEach(e => { if (!e.dataset.t) e.dataset.t = e.textContent; const s = local(e.dataset.t); if (e.textContent !== s) e.textContent = s; }); // 道具の名前を、いまの飲みもののボタンにそろえる。もとの文は data-t に取っておく
    CW.TOOLS.forEach(t => {
      const ok = usable(t), d = document.createElement('div'), i = document.createElement('i'), n = document.createElement('b'), s = document.createElement('span');
      if (ok) i.innerHTML = t.svg; else { i.textContent = '?'; d.className = 'no'; } n.textContent = ok ? drink.names[t.id] || t.n : 'あと' + (t.un - count()) + '種'; s.textContent = ok ? local(CW.TOOL_T[t.id]) : '新しい天気を見つけると開く';
      d.append(i, n, s); box.appendChild(d);
    });
    const acts = $('helpActs'); acts.textContent = ''; // 見どころを1つずつえらぶボタン。まだのものが分かる
    FUN.forEach(f => {
      const e = document.createElement('button'), s = document.createElement('small'), name = local(f[1]); e.type = 'button'; s.textContent = save.found[f[0]] ? 'できた' : 'まだ'; e.append(name, s);
      e.addEventListener('click', () => { au.unlock(); au.play('tick'); closeHelp(); startShow(f[0], name); }); acts.appendChild(e);
    });
    $('helpDemo').hidden = $('helpShow').hidden = acts.hidden = mode !== 'play'; $('help').hidden = false; $('helpBody').scrollTop = 0; $('helpClose').focus();
  }
  function closeHelp() { $('help').hidden = true; $('helpBtn').focus(); }
  $('helpBtn').addEventListener('click', () => { au.unlock(); au.play('tick'); openHelp(); });
  $('helpClose').addEventListener('click', closeHelp);
  $('helpDemo').addEventListener('click', () => { au.play('tick'); endIntro(); tool = 'milk'; tray(); demoOn = true; demoT = -.2; st.idle = 0; closeHelp(); });
  $('bookBtn').addEventListener('click', () => { au.unlock(); au.play('tick'); openBook(); });
  $('bookClose').addEventListener('click', closeBook);
  function muteUi() { $('muteBtn').textContent = save.mute ? '音 なし' : '音 あり'; $('muteBtn').setAttribute('aria-pressed', String(save.mute)); au.mute(save.mute); }
  $('muteBtn').addEventListener('click', () => { au.unlock(); save.mute = !save.mute; store(); muteUi(); });

  /* ---- 描画 ---- */
  function drawThing(o, r) {
    const k = clamp(o.t / .3, 0, 1), s = o.r * 2 * r, z = s * (1 + (1 - k) * 1.1), x = cx + (o.x - .5) * 2 * r, y = cy + (o.y - .5) * 2 * r - (1 - k * k) * R * .7;
    c.save(); c.translate(x, y);
    if (o.k === 'lemon') {
      const a = Math.min(1, o.life / 3) * k; c.globalAlpha = a; c.globalCompositeOperation = 'lighter';
      const q = c.createRadialGradient(0, 0, z * .6, 0, 0, z * 3.4); q.addColorStop(0, 'rgba(255,196,60,.5)'); q.addColorStop(1, 'rgba(255,170,40,0)'); c.fillStyle = q; c.fillRect(-z * 3.4, -z * 3.4, z * 6.8, z * 6.8);
      c.rotate(T * .15); c.strokeStyle = 'rgba(255,214,100,.45)'; c.lineWidth = z * .1; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 12; i++) { const p = i / 12 * TAU, l = 1.55 + Math.sin(T * 3 + i * 2) * .15; c.moveTo(Math.cos(p) * z * 1.22, Math.sin(p) * z * 1.22); c.lineTo(Math.cos(p) * z * l, Math.sin(p) * z * l); } c.stroke();
      c.globalCompositeOperation = 'source-over'; c.rotate(o.rot - T * .15);
      c.fillStyle = '#f5bd1e'; c.beginPath(); c.arc(0, 0, z, 0, TAU); c.fill(); c.fillStyle = '#fff6cc'; c.beginPath(); c.arc(0, 0, z * .86, 0, TAU); c.fill(); c.fillStyle = '#fbd445';
      for (let i = 0; i < 8; i++) { const p = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(p + .39) * z * .1, Math.sin(p + .39) * z * .1); c.arc(0, 0, z * .76, p + .07, p + .72); c.closePath(); c.fill(); }
      const e = clamp((st.night - .08) * 9, 0, 1); if (e > 0) { c.globalAlpha = a * e; c.fillStyle = '#0e0a18'; c.beginPath(); c.arc(0, 0, z * 1.02, 0, TAU); c.fill(); c.strokeStyle = '#fff2c4'; c.lineWidth = z * .09; c.stroke(); } // 夜は日食
    } else if (o.k === 'ice') {
      const q = z * clamp(.35 + o.life / 26, .35, 1); c.rotate(o.rot); c.globalAlpha = .9; c.fillStyle = 'rgba(206,236,246,.55)'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = q * .1; c.lineJoin = 'round';
      c.beginPath(); c.rect(-q * .85, -q * .85, q * 1.7, q * 1.7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-q * .6, -q * .6, q * .75, q * .22); c.fillRect(-q * .6, -q * .3, q * .2, q * .5); c.fillStyle = 'rgba(90,150,180,.28)'; c.fillRect(-q * .1, q * .1, q * .8, q * .6);
    } else {
      const q = z * clamp(.15 + o.life / 6.5, .15, 1); c.rotate(o.rot); c.globalAlpha = clamp(o.life, 0, 1); c.fillStyle = '#d8c9b4'; c.fillRect(-q * .8 + q * .14, -q * .8 + q * .16, q * 1.6, q * 1.6); c.fillStyle = '#fffdf8'; c.fillRect(-q * .8, -q * .8, q * 1.6, q * 1.6);
      c.fillStyle = '#e6dccb'; for (let i = 0; i < 7; i++) c.fillRect(((i * 37) % 13 / 13 - .5) * q * 1.3, ((i * 53) % 11 / 11 - .5) * q * 1.3, q * .13, q * .13);
    }
    c.restore();
  }

  const spoonNow = () => CW.SPOONS.find(p => p.id === save.spoon) || CW.SPOONS[0];
  function spoon(c, x, y, a, s, p) {
    const q = p.c; c.save(); c.translate(x, y); c.rotate(a); c.lineCap = 'round';
    c.strokeStyle = 'rgba(20,8,2,.3)'; c.lineWidth = s * .16; c.beginPath(); c.moveTo(s * .5, s * .14); c.lineTo(s * 4.4, s * .5); c.stroke();
    c.strokeStyle = q[0]; c.lineWidth = s * .18; c.beginPath(); c.moveTo(s * .4, 0); c.lineTo(s * 4.4, 0); c.stroke();
    if (p.deco === 'stripe' || p.deco === 'rainbow') { const l = p.deco === 'stripe' ? ['#e2475c'] : p.trail; c.lineCap = 'butt'; for (let i = 0; i < 10; i++) { c.strokeStyle = l[i % l.length]; c.beginPath(); c.moveTo(s * (.7 + i * .37), 0); c.lineTo(s * (.7 + i * .37 + (l.length > 1 ? .38 : .18)), 0); c.stroke(); } c.lineCap = 'round'; }
    c.strokeStyle = q[1]; c.lineWidth = s * .06; c.beginPath(); c.moveTo(s * .5, -s * .03); c.lineTo(s * 4.3, -s * .03); c.stroke();
    if (p.deco === 'star') { c.fillStyle = '#ffd24a'; c.strokeStyle = '#2a1a14'; c.lineWidth = s * .05; c.beginPath(); for (let i = 0; i < 10; i++) { const b = i / 10 * TAU, z = s * (i % 2 ? .2 : .44); c.lineTo(s * 4.3 + Math.cos(b) * z, Math.sin(b) * z); } c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = q[2]; c.beginPath(); c.ellipse(0, 0, s * .6, s * .38, 0, 0, TAU); c.fill(); c.fillStyle = q[3]; c.beginPath(); c.ellipse(-s * .06, -s * .05, s * .42, s * .23, 0, 0, TAU); c.fill(); c.restore();
  }
  const INK = { milk: ['#fffaf0', '#fffdf6'], soda: ['#5fc4e8', '#bfe8f4'], berry: ['#ea4a60', '#f7a8b2'], hot: ['rgba(255,240,220,.75)', '#d9604c'], cinnamon: ['#b87432', '#e9b877'], cocoa: ['#3c2f63', '#6d5a9c'] };
  /* 音階の目じるし(ふちの8つの丸)。住人の吹き出しの字をかくさないように、吹き出しより先に描く。吹き出しのほうも bellBoxes をよける */
  const bellsOn = () => tool === 'bell' && mode === 'play' && !clean;
  const bellSpot = i => { const a = i / 8 * TAU - Math.PI / 2; return [cx + Math.cos(a) * R * 1.045, cy + Math.sin(a) * R * 1.045, Math.max(10.5, R * .064)]; };
  const bellBoxes = () => { const l = []; if (bellsOn()) for (let i = 0; i < 8; i++) { const [x, y, z] = bellSpot(i), q = z + 2; l.push({ x0: x - q, x1: x + q, y0: y - q, y1: y + q, k: 2.1 }); } return l; };
  function drawBells() {
    if (bellsOn()) for (let i = 0; i < 8; i++) {
      const hot = bellAt && bellAt.n === i, [x, y, z0] = bellSpot(i), z = z0 * (hot ? 1.35 : 1); c.fillStyle = hot ? '#fff6c0' : `hsl(${i * 42},80%,76%)`; c.strokeStyle = '#2a1a14'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, z, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#2a1a14'; c.font = '700 ' + Math.round(z * 1.12) + 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ドレミソラドレミ'[i], x, y + 1);
    }
  }
  function drawTool() {
    if (bellAt) { const k = Math.min(1, bellAt.t / .28), d = R * (1.16 - Math.sin(k * Math.PI) * .1); spoon(c, cx + Math.cos(bellAt.a) * d, cy + Math.sin(bellAt.a) * d, bellAt.a, R * .2, spoonNow()); }
    if (ptr.pet && ptr.down) { hand(ptr.x, ptr.y, R * .24); return; }
    if (!busyTool() || show) return;
    const x = ptr.x, y = ptr.y, s = R * .2;
    if (tool === 'spoon') { spoon(c, cx + (ptr.ux - .5) * 2 * R, cy + (ptr.uy - .5) * 2 * R, -.75 + Math.sin(T * 6) * .05 - ptr.tilt * .7, s, spoonNow()); return; }
    if (tool === 'blow') { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = R * .014; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { const k = (T * 1.9 + i * .37 + 2) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(x + i * s * (.35 + k * .5), y + s * (1.2 - k * 2)); c.lineTo(x + i * s * (.5 + k * .6), y + s * (.5 - k * 2)); c.stroke(); } c.globalAlpha = 1; return; }
    const ink = INK[tool]; if (!ink) return;
    const tx = x + s * .5, ty = y - Math.max(62, R * .5), dry = !!DUSTY[tool];
    if (dry) { c.fillStyle = ink[0]; for (let i = 0; i < 16; i++) { const k = (T * 2.4 + i * .231) % 1, o = ((i * 0.618) % 1 - .5) * s * 1.8 * k; c.fillRect(tx - s * .5 * k + o, ty + (y - ty) * k, 2.4, 2.4); } }
    else { c.strokeStyle = ink[0]; c.lineCap = 'round'; c.lineWidth = R * .045; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(x, ty + s * .4, x + Math.sin(T * 22) * 1.2, y); c.stroke(); }
    c.save(); c.translate(tx, ty); c.rotate((dry ? .35 + Math.sin(T * 26) * .14 : -.95) + ptr.tilt); c.fillStyle = ink[1]; c.strokeStyle = '#2a1a14'; c.lineWidth = 2; c.lineJoin = 'round';
    c.beginPath();
    if (dry) { c.moveTo(-s * .4, -s * 1.3); c.lineTo(s * .4, -s * 1.3); c.lineTo(s * .34, 0); c.lineTo(-s * .34, 0); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-s * .36, -s * .3); c.lineTo(s * .36, -s * .3); c.stroke(); }
    else { c.moveTo(0, 0); c.lineTo(s * 1.15, 0); c.lineTo(s * 1.05, s * 1.2); c.lineTo(s * .2, s * 1.2); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.arc(s * 1.12, s * .55, s * .3, -1.4, 1.5); c.stroke(); }
    c.restore();
  }

  function drawBottom() {
    if (level >= 1 || !stain || mode === 'fill') return;
    c.strokeStyle = 'rgba(120,70,34,.35)'; c.lineWidth = R * .012; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(cx, cy, R * (.97 - i * .11), 0, TAU); c.stroke(); }
    c.fillStyle = 'rgba(150,96,52,.25)'; c.beginPath(); c.arc(cx, cy, R * .74, 0, TAU); c.fill();
    if (mode === 'bottom') { const q = c.createRadialGradient(cx, cy, R * .1, cx, cy, R * .72); q.addColorStop(0, 'rgba(255,248,226,.75)'); q.addColorStop(.6, 'rgba(255,248,226,.42)'); q.addColorStop(1, 'rgba(255,248,226,0)'); c.fillStyle = q; c.fillRect(cx - R, cy - R, R * 2, R * 2); } // シミのうしろを明るくして、主役にする
    const s = R * 1.62, h = mode === 'bottom' && stainT < 1 ? Math.sin(stainT * 20) * Math.exp(-stainT * 5) * .17 : mode === 'bottom' ? Math.sin(T * 1.8) * -.009 * clamp(stainT - 1, 0, 1) : 0; // さわられていない間も、ゆっくり息をする
    c.save(); c.translate(cx, cy); c.rotate(stainT < 1 ? h * .45 : 0); c.scale(1 + h, 1 - h); c.drawImage(stain, -s / 2, -s / 2, s, s); c.restore();
  }
  /* 水面にうつる喫茶店の窓。混ぜるとゆがみ、夜と雨ではうすくなる。雲や町より奥に描く */
  let plainK = 1; // 雲が2匹以上のときは、うつった窓と湯気をへらして、雲を見やすくする(1 → .4)
  let festK = 0; // 雷まつりの間は、うつった窓と湯気を消す(0 → 1)
  function glare(r) {
    festK += ((st.fest > 0 ? 1 : 0) - festK) * .08;
    plainK += ((kumo.list.length > 1 ? .4 : 1) - plainK) * .04; st.far = (1 - plainK) / .6; // far: 町の建物の色を、背景へ下げる強さ(town.js の daylight)
    const k = .1 * plainK * (1 - festK) * (1 - clamp(st.night * 4, 0, 1) * .7) * (1 - clamp(st.rain * 1.6, 0, 1) * .6) * (1 - clamp(st.wind * 5, 0, .85)), /* 混ぜている間はうすくする。ゆがんだ窓は、割れた破片に見える */ wob = .003 + Math.min(.02, st.wind * .15), turn = st.spinS * .5 - .26, co = Math.cos(turn), si = Math.sin(turn);
    // 田の字の、まっすぐな四角4枚。カップの丸みに合わせて曲げると、扇の模様や汚れに見える
    const pt = (u, v) => { const x = u + Math.sin(T * 1.5 + v * 16) * wob, y = v + Math.sin(T * 1.2 + u * 14) * wob; c.lineTo(cx + (-.27 + x * co - y * si) * r, cy + (-.31 + x * si + y * co) * r); };
    c.fillStyle = 'rgba(255,246,222,' + k.toFixed(3) + ')';
    for (const u of [-.148, .012]) for (const v of [-.186, .012]) { const w = .136, h = .174; c.beginPath(); for (let i = 0; i < 4; i++) pt(u + w * i / 4, v); for (let i = 0; i < 4; i++) pt(u + w, v + h * i / 4); for (let i = 4; i > 0; i--) pt(u + w * i / 4, v + h); for (let i = 4; i > 0; i--) pt(u, v + h * i / 4); c.closePath(); c.fill(); }
  }
  /* 絵や星座をかいている間は、町を少し暗くして、かく場所(空)に目が向くようにする。focus: 0〜1。ただのタップでは暗くしない */
  let focus = 0;
  function shadeTown(r) {
    if (focus < .02 || clean) return; const q = c.createRadialGradient(cx, cy, r * .46, cx, cy, r * .74), k = (focus * .36).toFixed(3);
    q.addColorStop(0, 'rgba(30,14,6,0)'); q.addColorStop(1, 'rgba(30,14,6,' + k + ')'); c.fillStyle = q; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  // 住人の吹き出しが、雲の顔をかくさないように
  const mirror = r => { if (st.face < .45) return null; const f = r * (mode === 'drink' ? .62 : .42); return { x0: cx - f, x1: cx + f, y0: cy - f * .7, y1: cy + f * 1.05 }; }; // うつった巨人の顔も、吹き出しでかくさない
  const faces = r => { // 雲の顔と、いま出ている名札の四角(tagBox)。底では tagBox がないので、顔の上に札の分をとる
    const l = []; for (const k of kumo.list) { const h = kumo.face(k), x = cx + (h[0] - .5) * 2 * r, y = cy + (h[1] - .5) * 2 * r, tag = k.tagT > 0 && !k.tagBox, w = tag ? Math.max(r * .16, 44) : r * .16; l.push({ x0: x - w, x1: x + w, y0: y - r * (k.noted > 0 || (k.read >= 0 && k.read < 8) ? .42 : tag ? .34 : .15), y1: y + r * .13 }); if (k.tagT > 0 && k.tagBox) l.push(k.tagBox); } return l;
  };
  /* 湯気。雲の顔や、吹き出し・名札の字にかかると、すり傷や汚れに見えるので、かならずそれより先に描く。
     カップの中の分は、町の前にふつうの濃さで、町のあとにごくうすく描く(濃いと、住人の髪や帽子が色あせて見える)。カップの外へのぼった分は水面のあとに描く。
     hole: 描かない円の半径(0 なら全部描く) / al: 濃さ(1 がふつう) */
  function drawSteam(hole, al) {
    if (!steam.length || festK > .98) return; c.save(); if (hole) { c.beginPath(); c.rect(0, 0, W, H); c.moveTo(cx + hole, cy); c.arc(cx, cy, hole, 0, TAU); c.clip('evenodd'); }
    for (const p of steam) { const k = clamp(p.t / p.l, 0, 1), z = R * (.25 + k * .55) * p.s; c.globalAlpha = Math.sin(k * Math.PI) * .55 * (1 - festK) * al; c.drawImage(puff, p.x + Math.sin(T * 1.2 + p.p) * R * .06 - z, p.y - k * R * .75 - z, z * 2, z * 2); }
    c.restore();
  }
  /* 液体らしいふちの影と照り。town.town が、町の草地と建物のあと、住人より先に呼ぶ(住人の帽子や足を黒ずませないため) */
  function rimLight(r) {
    c.save(); c.globalAlpha = 1; const q = c.createRadialGradient(cx, cy, r * .94, cx, cy, r); q.addColorStop(0, 'rgba(30,12,4,0)'); q.addColorStop(1, 'rgba(30,12,4,.5)'); c.fillStyle = q; c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.strokeStyle = 'rgba(255,252,240,.34)'; c.lineCap = 'round'; c.lineWidth = r * .026; c.beginPath(); c.arc(cx, cy, r * .982, 3.6, 4.5); c.stroke(); c.beginPath(); c.arc(cx, cy, r * .982, 4.62, 4.74); c.stroke(); c.restore();
  }
  function draw() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(bg, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = R * (.6 + .4 * level), alpha = mode === 'bottom' ? 0 : clamp(level * 5, 0, 1);
    drawRest(); CW.afure.draw(c, cx, cy, R, W, H, drink.dot, box.top); if (mode !== 'bottom') { town.view(c, cx, cy, R); town.lanterns(toastT > 0); } drawBottom(); if (alpha <= 0) drawSteam(0, 1);
    if (alpha > 0) {
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip();
      c.fillStyle = drink.edge; c.fillRect(cx - r, cy - r, r * 2, r * 2); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(F.render(st), cx - r, cy - r, r * 2, r * 2); glare(r);
      town.view(c, cx, cy, r); town.sky(st, clean); kao.draw(c, cx, cy, r, dpr, st.night); sora.draw(c, cx, cy, r, st); for (const o of things) if (o.t >= .3) drawThing(o, r);
      CW.sumo.back(c, cx, cy, r); kumo.lights(c, cx, cy, r); town.rings(); /* 波紋。町と雲の下 */ drawSteam(0, .8); town.town(st, snowCap, () => rimLight(r)); shadeTown(r); drawSteam(0, .22); kumo.draw(c, cx, cy, r, st, ptr.hx, ptr.hy); town.flyers(st); town.front(st); /* 雲は町より手前。塔やアンテナが顔に刺さらない */ CW.sumo.front(c, cx, cy, r); CW.kyaku.draw(c, cx, cy, r, clean || airText() > 1 || (picking() && !ptr.grab) ? null : save.guests, !!show); /* お客の「!」も文字のひとつ。ほかの札が出ている間は付けない */
      if (alpha < 1) { // 残りが少なくなると底がすけてくる
        c.globalAlpha = 1 - alpha; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); drawBottom();
      }
      c.restore(); drawSteam(r, .6);
      if (alpha === 1) { for (const o of things) if (o.t < .3) drawThing(o, r); c.globalAlpha = 1; drawDom(); drawBells(); /* ふちの角砂糖と音階の丸は、吹き出しと札の下 */ town.view(c, cx, cy, r); if (!introOn && !clean) town.drawTalk(box.left, box.right, box.top, box.bottom, [demoTag, tryBox, carryBox, kaoTag, boutTag, show && showHand ? { x0: showHand[0] - R * .1, x1: showHand[0] + R * .5, y0: showHand[1] - R * .1, y1: showHand[1] + R * .62 } : null, /* 見本の手 */ mirror(r), odaiBox(), guessK ? { x0: cx - r * .5, x1: cx + r * .5, y0: guessY() - 16, y1: guessY() + 16 } : null, show ? null : CW.kyaku.where(cx, cy, r), toastT > 0 ? { x0: box.left, x1: box.right, y0: box.top, y1: box.top + 50 } : null].concat(faces(r), bellBoxes())); if (!clean) kumo.tags(box.left, box.right); if (!clean) kaoTag = kao.over(cx, cy, r, box.left, box.right); if (!clean) boutTag = CW.sumo.over(c, cx, cy, r, box.left, box.right); town.mark(!clean && picking() && (!!ptr.grab || (st.fest <= 0 && !carryOn)) /* まつりの間と、手本の手が出ている間は、札を休ませる */ && (!!ptr.grab || airText() + (tagged() ? 1 : 0) < (wishAge < 6 ? 1 : 2)), box.left, box.right, box.bottom, carryOn && !clean); }
    }
    if (mode === 'bottom') { // 飲みほしたあとの底
      kaoTag = boutTag = null; town.view(c, cx, cy, R * .98); town.people(st); kumo.draw(c, cx, cy, R * .98, st, cx, cy);
      // k: よけたさ。シミには少しかかってもよいが、住人の顔にはかけない
      town.drawTalk(box.left, box.right, box.top, box.bottom, [{ x0: cx - R * .5, x1: cx + R * .5, y0: cy - R * .6, y1: cy + R * .58, k: .2 }].concat(faces(R * .98)));
      kumo.tags(box.left, box.right); drawStainSay();
    }
    if (alpha < 1) drawDom(); drawTool(); drawGuess(); drawOdai(); drawDemo(); drawTry(); drawCarry(); drawVeil(); drawShow();
  }

  /* ---- 毎フレーム ---- */
  let trayRest = false; // 運び方の手本の間、道具の欄をうすくしているか(style.css の #tray.rest)
  let last = 0, slow = 0, skip = false, owed = 0, failed = 0, streak = 0, relaid = false;
  // 失敗したら記録に出し、軽い立て直しから順にためす。画面が固まったままにしない
  function trouble(e) {
    if (++failed <= 5) console.error('cup-weather:', e);
    streak++;
    try {
      cv.width = cv.width; // とちゅうで止まった描画の設定(切りぬきなど)を、まっさらにする
      if (show) endShow(); veilT = 0; CW.afure.clear();
      if (streak === 1) { sora.clear(); ptr.down = ptr.draw = ptr.star = ptr.pet = ptr.rim = false; ptr.grab = ptr.kumo = null; stopBout(); clearDom(); st.choir = 0; }
      else if (streak % 20 === 2) { kumo.list.length = 0; newCup(false); toast('カップを新しくしました'); }
    } catch (x) { /* 次のコマでもう一度 */ }
  }
  const PAGE = { page: true, fest: 0, choir: 0, weather: 'black' }; // 図鑑・遊びかたを開いているときの音
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = Math.min(.2, Math.max(.001, (now - last) / 1000)); last = now; if (relaid) { relaid = false; layout(); }
    if (!$('book').hidden || !$('help').hidden) { veilT = 0; au.tick(Math.min(raw, .04), Object.assign({}, st, PAGE, { rain: st.rain * .3, wind: st.wind * .25 }), false, false); return; } // 読んでいるあいだは、雨と風を小さくして、BGMだけつづける
    try { update(Math.min(raw, .04), raw); draw(); moveSong(); lighten(raw); streak = 0; } catch (e) { trouble(e); }
  }
  function update(dt, raw) {
    T += dt; modeT += dt; strikeWait -= dt; veilT = Math.max(0, veilT - dt);
    const reading = mode === 'bottom' && (!$('more').hidden || !$('card').hidden); /* 結果画面で「くわしく」か画像を見ている間。住人も雲もシミも、話しはじめない */
    town.quiet(mode === 'bottom' ? tagged() || stainSayT > 0 || stainHi > 0 || reading : busyAir() || carryOn || (wishDone > 0 && !show && carryNext()) || pickCalm() || st.fest > 0 /* まつりの間は、ひとりごとを休む */); /* 「くわしく」を読んでいる間も、住人はだまる(カップが小さく、吹き出しでうまるため) */ st.hush = !!show || !!guessK || carryOn || /* 見本の間、絵をかいている間、住人を運ぶ手本の間は、雲のひとりごとを待たせる */ town.talking() || (mode === 'bottom' ? stainSayT > 0 || stainHi > 0 || reading : toastT > 0 || toasts.length > 0); // 水面に出す文字は、なるべく1つずつ
    { const n = airText(), stage = mode === 'bottom' || st.bout || st.choir > 0; kumo.tidy(stage ? 9 : st.fest > 0 ? 1 - n + (toastT > 0 ? 1 : 0) : 2 - n, !stage && (n > 0 || tagged() || (carryOn && !ptr.down) /* 運び方の手本の間は、輪と矢印のまわりに音符を出さない(歌の音は、そのまま鳴る) */)); } /* まつりの間は、水面の文字を1つまでにする(お知らせは皿の上なので数えない) */ // 同時に出る文字は2つまで。文字が出ている間は、歌の音符も休む。底・取組・合唱は、それが主役なのでそのまま
    if (wantDemo()) { demoT += dt; if (!guest && !kumo.list.length && demoT >= 2.25) { const k = hatch('maru', .5, .4); origin = 'demo'; k.vx = -.3; k.vy = -.12; demoT = -3.4; } } // 歌いおわるまで、次の見本は待つ
    if (mode === 'fill') { level = clamp(modeT / 1.1, 0, 1); level = 1 - (1 - level) * (1 - level); if (modeT > 1.1) { level = 1; mode = 'play'; } }
    else if (mode === 'drink') {
      const g = Math.min(GULPS, modeT / GULP), n = Math.floor(g), f = g - n; level = clamp(1 - (n + f * f * (3 - 2 * f)) / GULPS, 0, 1); F.swirl(dt * 2.6);
      if (n !== gulpN) { gulpN = n; au.play('gulp', n < GULPS ? n : 6); if (n < GULPS) { kao.gulp(n); town.ripple(.5, .55, .016); } }
      if (modeT > DRUNK) { level = 0; try { showResult(); } catch (e) { console.error('result:', e); openResult(); } } /* 結果の準備で失敗しても、「もう一杯」を押せる画面までは必ず進む */
    }
    const inUse = !!bellAt || picking() /* 「まん中へ 運んで!」の札が、皿のスプーンに重なるので、しまっておく */ || (tool === 'spoon' && busyTool() && !show); restK += ((inUse ? 0 : 1) - restK) * Math.min(1, dt * (inUse ? 22 : 7));
    st.plain = early(); st.intro = introOn; st.first = firstStep() > 0 && !show; /* first: はじめの一杯か。皿の虹を休ませる(afure.js) */
    st.carry = carryOn; // 住人を運ぶ手本の間か。雲のおしゃべりの返事をやめる(kumo.js の chat)
    st.gulp = mode === 'drink'; // 雲が、巨人の顔の前からどく
    st.watch = ptr.draw || ptr.star; // 絵をかいている間、住人は立ちどまって指を見る
    focus += ((st.watch && ptr.moved >= 12 && mode === 'play' ? 1 : 0) - focus) * Math.min(1, dt * 6);
    // 重い端末では流体を1コマおきに計算する
    slow += ((raw > .027 ? 1 : 0) - slow) * .03; owed += dt; skip = slow > .5 && !skip;
    if (!skip && mode !== 'bottom') { const d = Math.min(owed, .066); owed = 0; if (busyTool()) useHeld(d); if (mode === 'play' && st.wind < .05) F.push(.5 + Math.cos(T * .13) * .24, .5 + Math.sin(T * .17) * .24, .17, Math.cos(T * .31) * .08, Math.sin(T * .23) * .08, d * 1.2); /* 手をとめていても、ミルクがゆっくり流れる(風の天気にはならない弱さ。混ぜたあとの渦は、弱めないように止めておく) */ F.step(d); }
    if (ptr.down) carry(dt);
    CW.afure.update(dt, st, snowCap);
    if (mode !== 'bottom') { moveKao(dt); moveThings(dt); town.update(dt, st); }
    else {
      stainT += dt; stainSayT -= dt; if (stainHi > 0 && !reading && (stainHi -= dt) <= 0 && !stainN) helloStain();
      town.bottom(dt, st); for (const v of kumo.update(dt, st, [])) if (v.e === 'note') sing(v.k, v.i, 1, 0); } // 雲も、底でシミをのぞきこむ
    if (mode === 'play') { st.idle = ptr.down || domRun ? 0 : st.idle + dt; if (st.idle > 10) did('idle', dt * .4); moveShow(dt); moveDom(dt); moveChoir(dt); moveBout(dt); moveWed(dt); moveGuests(dt); moveStray(dt); moveSora(dt); moveOdai(dt); moveGreet(dt); moveTease(dt); tellShow(); sense(dt); }
    if (!show && wishDone > 0) { if (mode !== 'drink') wishDone -= dt; /* 飲んでいる間は止める。「ごくごく…」の文が、つぎのおねがいで消えないように */ if (wishDone <= 0) nextWish(); } else if (!show && !introOn && mode === 'play' && st.fest <= 0) wishAge += dt; // 見本のあいだは、おねがいの時間もとめる
    moveCarry(dt);
    { const on = carryOn && carryK > 0 /* さわっている間と、返事を待っている間は、手本が消えている。欄だけうすいままだと、押せない道具に見える */ && (tool === 'spoon' || tool === 'milk'); if (on !== trayRest) { trayRest = on; $('tray').classList.toggle('rest', on); } } /* 運び方の手本の間は、下の道具をうすくして、カップに目が向くようにする(押せるのは同じ)。ほかの道具をえらんだら、すぐ戻す */
    if (bellAt) { bellAt.t += dt; if (bellAt.t > .3) bellAt = null; }
    if (mode !== 'bottom' && Math.random() < dt * (1.6 * plainK + Math.max(0, st.heat) * 14)) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R * .7; puffAt(cx + Math.cos(a) * r, cy + Math.sin(a) * r, .55 + Math.max(0, st.heat) * .6); }
    for (let i = steam.length - 1; i >= 0; i--) { steam[i].t += dt; if (steam[i].t > steam[i].l) steam.splice(i, 1); }
    if ($('card').hidden) runToast(raw); /* 画像か個展を見ている間は、お知らせの時間を止める。うしろで出て、読まれないまま消えないように */ au.tick(dt, st, busyTool() && (!!POUR[tool] || tool === 'hot'), town.petting());
  }

  /* ---- 開店 ---- */
  $('grade').textContent = town.grade(townSize()); town.setSize(townSize(), true); muteUi(); newCup(true); nextWish();
  const relay = () => { relaid = true; }; // 配置のやり直しは、つぎのコマの描く直前に(描いたあとにやると、1コマ画面が消える)
  window.addEventListener('resize', relay); window.addEventListener('orientationchange', relay);
  requestAnimationFrame(t => { last = t; layout(); requestAnimationFrame(frame); });
  CW.open = true; // ここまで来たら開店できた印。index.html が見て、なければ案内を出す
})(window.CW);
