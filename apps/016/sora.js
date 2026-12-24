/* 空の見立て:かいた雲がなにに見えるか、住人が言いあう。夜の線は星座になる。絵は「巨人の個展」に飾られる */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (x, a, b) => x < a ? a : x > b ? b : x, pick = a => a[(Math.random() * a.length) | 0];
  const works = [], sky = []; let path = null, T = 0, talk = null;

  /* ---- 見立て ---- */
  function box(p) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return { w: x1 - x0, h: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; }
  function nouns(kind, p) { // 絵のかたちに合うことばの候補。縦長・横長も見る
    const l = CW.MITATE[kind] || CW.MITATE.maru, b = box(p); if (kind !== 'maru' && kind !== 'moja') return l;
    return b.h > b.w * 1.35 ? CW.MITATE.tall : b.w > b.h * 1.5 ? CW.MITATE.wide : l;
  }
  let lastTheme = '';
  function theme() { let s = ''; do s = pick(CW.MITATE[pick(Object.keys(CW.MITATE))]); while (s === lastTheme); return lastTheme = s; } // お題のことば
  function looks(kind, p) { // 採点で、かいた線がどの形に見えるか。少し長いまるは「まる」でも「縦長・横長」でもよい。もじゃもじゃも、縦長・横長でかまわない
    if (kind !== 'maru' && kind !== 'moja') return [kind]; const b = box(p), l = [];
    if (kind === 'moja' || Math.max(b.w, b.h) < Math.min(b.w, b.h) * 2.2) l.push(kind);
    if (b.h > b.w * 1.35) l.push('tall'); else if (b.w > b.h * 1.5) l.push('wide'); return l;
  }
  const shapeFor = noun => Object.keys(CW.MITATE).find(k => CW.MITATE[k].indexOf(noun) >= 0) || 'maru'; // お題のことばの、もとの形
  const ways = noun => [shapeFor(noun)].concat(CW.MITATE_ALSO[noun] || []); // お題に合う形。はじめの1つが、もとの形
  const fits = (k, noun) => { const l = looks(k.kind, k.p); return ways(noun).some(w => l.indexOf(w) >= 0); }; // かいた線のかたちが、お題に合っているか
  function score(k, noun) { // 似てる度。もとの形なら70〜100、べつの かきかた(MITATE_ALSO)なら70〜94、ちがえば5〜60。どれも、線が近いほど高い
    const l = looks(k.kind, k.p), w = ways(noun), hit = w.find(x => l.indexOf(x) >= 0), v = CW.kumo.near(k.p, hit || w[0]);
    return hit ? 70 + Math.round(v * (hit === w[0] ? 30 : 24)) : 5 + Math.round(v * 55);
  }
  function judge(k, od) { // かいた雲を作品にする。od: お題の採点 { noun, full, score }
    const l = nouns(k.kind, k.p), a = od ? od.noun : pick(l), b = pick(l.filter(x => x !== a)), na = od ? 1 + Math.round(od.score / 14) : 2 + (Math.random() * 6 | 0), nb = 1 + (Math.random() * 6 | 0);
    const w = { k, p: k.p, kind: k.kind, a, b, na, nb, score: od ? od.score : 0, title: od ? od.full : pick(CW.ADJ) + (na >= nb ? a : b), note: pick(CW.CRITIC), price: pick(CW.PRICE) };
    works.push(w); if (works.length > 30) works.shift(); talk = { w, t: 0, n: 0 }; return w;
  }
  const WHEN = [1.4, 3.7, 6, 8.3]; // 吹き出しは1つずつなので、読みおわるころに次が話す
  // busy: 取組・合唱・結婚式のあいだは言いあわない。題が決まったら、その作品を返す / hold: お知らせが出ているあいだは待つ
  function update(dt, st, busy, hold) {
    T += dt; for (const o of sky) { o.t += dt; o.b += dt; o.r += (.006 + st.spinS * .5) * dt; }
    if (!talk || hold) return null; if (busy) { talk = null; return null; }
    talk.t += dt; if (talk.t < WHEN[talk.n]) return null; const w = talk.w, town = CW.town;
    switch (talk.n++) {
      case 0: town.hush(6); town.say(pick(['あの雲、#に見える', '見て! #が浮いてる', 'あれ、#だよね?']).replace('#', w.a)); return null;
      case 1: town.say(pick(['いや、どう見ても #', '#でしょ、あれは', 'わたしには #に見える', '#…だと いいな']).replace('#', w.b)); return null;
      case 2: town.say(w.note, town.named('画家のハケ')); return w;
      default: talk = null; if (CW.kumo.list.indexOf(w.k) >= 0 && !w.k.held && w.k.tagT <= 0) CW.kumo.poke(w.k, pick(['ちがう、雲です', 'まあ、それでいいや', 'てれるなあ', 'そう見える?', '題、気に入った'])); return null;
    }
  }

  /* ---- 星座:線のまがりかどが星になる ---- */
  function begin(x, y) { path = [[x, y]]; }
  function add(x, y) { if (!path || path.length > 500) return; const l = path[path.length - 1], d = Math.hypot(x - l[0], y - l[1]); if (d <= .008) return; const n = Math.ceil(d / .03); for (let i = 1; i <= n; i++) path.push([l[0] + (x - l[0]) * i / n, l[1] + (y - l[1]) * i / n]); }
  function away(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }
  function thin(p, e) { // まがりかどだけ残す
    if (p.length < 3) return p.slice(); let far = 0, at = 0; for (let i = 1; i < p.length - 1; i++) { const d = away(p[i], p[0], p[p.length - 1]); if (d > far) { far = d; at = i; } }
    return far <= e ? [p[0], p[p.length - 1]] : thin(p.slice(0, at + 1), e).slice(0, -1).concat(thin(p.slice(at), e));
  }
  function end() {
    const p = path; path = null; const r = CW.kumo.read(p); if (!r) return null;
    let s, e = .014; do { s = thin(r.pts, e); e *= 1.35; } while (s.length > 9);
    if (s.length < 4) s = [0, .22, .46, .74, 1].map(q => r.pts[Math.round(q * (r.pts.length - 1))]);
    if (r.closed && s.length > 3) s = s.slice(0, -1).concat([s[0]]);
    const noun = pick(nouns(r.kind, r.pts)), o = { s, noun, name: (Math.random() < .45 ? pick(CW.ADJ) : '') + noun + '座', myth: pick(CW.MYTH).replace('#', noun), t: 0, b: 0, r: 0, tune: s.map(q => clamp(Math.round((.9 - q[1]) / .8 * 9), 0, 9)) };
    if (sky.length >= 5) sky.shift(); sky.push(o); return o;
  }
  function spark(c, x, y, z) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? z * .3 : z; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
  function draw(c, cx, cy, r, st) {
    const px = q => cx + (q[0] - .5) * 2 * r, py = q => cy + (q[1] - .5) * 2 * r; c.save(); c.lineCap = c.lineJoin = 'round';
    if (path && path.length > 1) { c.strokeStyle = 'rgba(255,240,180,.75)'; c.lineWidth = r * .014; c.setLineDash([r * .002, r * .04]); c.beginPath(); for (const q of path) c.lineTo(px(q), py(q)); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff6d0'; const e = path[path.length - 1]; spark(c, px(e), py(e), r * .06); }
    const al = clamp((st.night - .04) * 9, 0, 1), fs = r > 210 ? 16 : 13, LH = fs + 5, used = []; // fs: 名前の字の大きさ / used: もう出した名前。つぎの名前は、重ならない高さへずらす
    if (al > .02) for (const o of sky) {
      const co = Math.cos(o.r), si = Math.sin(o.r), s = o.s.map(q => { const x = q[0] - .5, y = q[1] - .5; return [.5 + x * co - y * si, .5 + x * si + y * co]; }), f = clamp(o.t / 1.2, 0, 1) * (s.length - 1), n = Math.min(s.length - 1, f | 0);
      c.globalAlpha = al * .65; c.strokeStyle = '#cfd4ff'; c.lineWidth = Math.max(1.2, r * .009); c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(px(s[i]), py(s[i]));
      if (n < s.length - 1) { const t = f - n; c.lineTo(px([s[n][0] + (s[n + 1][0] - s[n][0]) * t]), py([0, s[n][1] + (s[n + 1][1] - s[n][1]) * t])); } c.stroke();
      let mx = 0, my = 0; for (let i = 0; i < s.length; i++) { mx += s[i][0] / s.length; my = Math.max(my, s[i][1]); if (i > n) continue; const x = px(s[i]), y = py(s[i]), w = .8 + Math.sin(T * 2.6 + i * 2.1) * .2, z = r * (i % 3 ? .042 : .06) * w * (1 + Math.max(0, 1 - Math.abs(o.b - i * .13) * 3)); c.globalAlpha = al * .25; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x, y, z * 1.1, 0, TAU); c.fill(); c.globalAlpha = al; c.fillStyle = '#fffbe6'; spark(c, x, y, z); }
      c.globalAlpha = al * clamp((o.t - .9) * 2, 0, 1); c.font = '700 ' + fs + 'px "Hiragino Mincho ProN","Yu Mincho","MS PMincho",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(16,10,34,.85)'; c.fillStyle = '#ffeeb8';
      const hw = c.measureText(o.name).width / 2, x = clamp(px([mx]), cx - r * .82 + hw, cx + r * .82 - hw); let y = Math.min(cy + r * .66, py([0, my]) + r * .1);
      const way = y > cy + r * .3 ? -1 : 1; for (let n = 0; n < 5; n++) { const u = used.find(q => Math.abs(q.x - x) < q.hw + hw + 4 && Math.abs(q.y - y) < LH - .5); if (!u) break; y = u.y + way * LH; } used.push({ x, y, hw }); // 下のほうの名前は上へ、ほかは下へずらす
      c.strokeText(o.name, x, y); c.fillText(o.name, x, y);
    }
    c.restore();
  }
  let turn = 0;
  function ring() { if (!sky.length) return null; const o = sky[turn++ % sky.length]; o.b = 0; return o.tune; } // ふちを鳴らすと、星座がひとつずつ光って歌う
  function clear() { path = null; talk = null; sky.length = 0; }

  /* ---- 巨人の個展(ポスターの画像) ---- */
  function poster(o) { // o: drink, grade, line
    const MIN = 'px "Hiragino Mincho ProN","Yu Mincho","MS PMincho",serif', RND = 'px "Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif', cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1440; const g = cv.getContext('2d');
    const text = (s, x, y, max, font, col, al) => { g.font = '700 ' + font; g.fillStyle = col; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y, max); };
    g.fillStyle = '#e9dbbd'; g.fillRect(0, 0, 1080, 1440); g.fillStyle = 'rgba(160,120,70,.1)'; for (let x = 0; x < 1080; x += 60) g.fillRect(x, 0, 30, 1190);
    g.fillStyle = '#7a4a2a'; g.fillRect(0, 1190, 1080, 250); g.strokeStyle = 'rgba(40,18,8,.35)'; g.lineWidth = 3; g.beginPath(); for (let i = -8; i < 9; i++) { g.moveTo(540 + i * 90, 1204); g.lineTo(540 + i * 190, 1440); } g.stroke(); g.fillStyle = '#fffaf0'; g.fillRect(0, 1182, 1080, 22);
    text('巨人の個展', 52, 126, 560, 104 + MIN, '#d23c26'); text('「ひと筆の空」', 1042, 84, 430, 52 + MIN, '#2a1a14', 'right'); text('全' + works.length + '点  主催 ' + o.grade + 'のみんな', 1032, 138, 440, 36 + RND, '#6b4d34', 'right');
    /* スマホではこの画像が3分の1くらいに縮むので、字は 30px より小さくしない(長い題だけは 28px まで)。点数が多いときは、字を小さくするかわりに「説」の行をはぶく
       S: 額の大きさ / tt: 題の字 / ft: ほかの字 / lh: 行の間 / cw: 説明の札のはば。札の下のはしは 1182(床の線)より上におさめる */
    const top = works.reduce((m, w) => w.score >= 70 && (!m || w.score >= m.score) ? w : m, null), last = works.slice(-4); if (top && last.indexOf(top) < 0) last[0] = top; // 新しい4点を飾る。お題にいちばん似た絵は、そのあと何枚かいても、はずさない
    const l = last, n = l.length, few = n < 3, [S, tt, ft, lh, cw] = n === 1 ? [570, 52, 40, 54, 770] : few ? [430, 42, 31, 43, 504] : [300, 40, 31, 41, 504], cap = tt + 14 + (few ? 4 : 2) * lh + 14, rows = few ? 1 : 2, rh = S + 26 + cap, y0 = 172 + (1000 - rows * rh) / (rows + 1);
    const half = S / 2, place = i => [i === n - 1 && n % 2 === 1 ? 540 : i % 2 ? 802 : 278, y0 + (i >> 1) * (rh + (rows > 1 ? (1000 - rows * rh) / 3 : 0))];
    l.forEach((w, i) => { const [x, y] = place(i); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x - 40, y - 34); g.lineTo(x + 40, y - 34); g.lineTo(x + half + 46, y + S + 14); g.lineTo(x - half - 46, y + S + 14); g.closePath(); g.fill(); }); // 照明。先にぜんぶ描いて、上の段の説明文にかからないようにする
    l.forEach((w, i) => {
      const [x, y] = place(i);
      g.fillStyle = 'rgba(60,34,14,.35)'; g.fillRect(x - half + 10, y + 14, S, S); g.fillStyle = '#6f4420'; g.fillRect(x - half, y, S, S); g.fillStyle = '#d3a558'; g.fillRect(x - half + 9, y + 9, S - 18, S - 18); g.fillStyle = '#8a5a2c'; g.fillRect(x - half + 22, y + 22, S - 44, S - 44); g.fillStyle = '#fffaf0'; g.fillRect(x - half + 28, y + 28, S - 56, S - 56);
      const m = S * .13, z = S - m * 2, sk = g.createRadialGradient(x, y + half, z * .08, x, y + half, z * .72); sk.addColorStop(0, o.drink.dot); sk.addColorStop(1, o.drink.edge); g.save(); g.beginPath(); g.rect(x - half + m, y + m, z, z); g.clip(); g.fillStyle = sk; g.fillRect(x - half, y, S, S); CW.kumo.portrait(g, x, y + half, z * 1.12, w, box(w.p)); g.restore();
      if (w.score) { const br = n === 1 ? 80 : 66, bx = x + half - 10, by = y + br - 8; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); g.fillStyle = '#d23c26'; g.beginPath(); g.arc(bx, by, br - 5, 0, TAU); g.fill(); text('似てる', bx, by - br * .2, br * 1.5, Math.round(br * .42) + RND, '#ffe9b8', 'center'); text(w.score + '%', bx, by + br * .46, br * 1.6, Math.round(br * .64) + RND, '#fff', 'center'); } // お題の絵には、額のかどに点数のシール
      const ty = y + S + 26, lx = x - cw / 2 + 18, mw = cw - 34; g.fillStyle = 'rgba(60,34,14,.2)'; g.fillRect(x - cw / 2 + 5, ty + 6, cw, cap); g.fillStyle = '#fffdf6'; g.fillRect(x - cw / 2, ty, cw, cap);
      const tz = Math.max(28, Math.min(tt, Math.floor(mw / (w.title.length + 2) * 1.08))); const one = n === 1, al = one ? 'center' : 'left'; text('「' + w.title + '」', one ? x : lx - tz * .3, ty + tt + 5, mw, tz + MIN, '#2a1a14', al); /* 長い題は、横につぶさず、字を小さくして入れる。1点だけのときは札が広いので、字をまん中にそろえる */ let py = ty + tt + 5; const row = (s, col) => { py += lh; text(s, one ? x : lx, py, mw, ft + RND, col, al); };
      if (few) { row('「' + w.a + '」説 ' + w.na + '人', '#17408f'); row('「' + w.b + '」説 ' + w.nb + '人', '#17408f'); } row('評 ' + w.note, '#6b4d34'); row('値段 ' + w.price, '#d23c26');
    });
    const hit = l.some(w => w.score >= 70); // 見にきた住人。遊び画面と同じ人たち(町の guestArt が、同じ服・帽子・顔で描く)。hit: お題によく似た絵があれば、みんなが両手をあげる
    for (let i = 0; i < 9; i++) CW.town.guestArt(g, i, 86 + i * 113, 1364 - (i % 2) * 10, 63 + (i * 5 % 3) * 3, hit, i === 2); // 頭のてっぺんは、ふきだしの下のはし(1238)より下
    g.font = '700 32' + RND; const bw = g.measureText(o.line).width + 40, bx = 312; g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(bx - 10, 1236); g.lineTo(bx + 12, 1236); g.lineTo(bx, 1252); g.closePath(); g.fill(); g.fillRect(bx - 60, 1192, bw, 46); text(o.line, bx - 40, 1227, 760, 32 + RND, '#2a1a14'); // しっぽは、3人めをさす
    text('会場 カップの中の天気   会期 この一杯を飲みほすまで', 540, 1412, 1000, 34 + RND, '#ffe9b8', 'center');
    return cv.toDataURL('image/jpeg', .92);
  }
  CW.sora = { theme, fits, shapeFor, score, works, judge, update, begin, add, end, draw, ring, clear, poster, myth: () => sky.length ? sky[sky.length - 1].myth : '' };
})(window.CW);
