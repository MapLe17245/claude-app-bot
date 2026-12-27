/* 屋上の備品：累計のお届け件数で増えていく（床の位置が原点） */
(() => {
  'use strict';
  const INK = '#33203d', TAU = Math.PI * 2;
  function line(g, c, w, pts) {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < pts.length; i += 2) { if (i) g.lineTo(pts[i], pts[i + 1]); else g.moveTo(pts[i], pts[i + 1]); }
    g.stroke();
  }
  function ell(g, x, y, rx, ry, c, s) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = c; g.fill();
    if (s) { g.strokeStyle = INK; g.lineWidth = s; g.stroke(); }
  }
  function box(g, x, y, w, h, c) { g.beginPath(); g.rect(x, y, w, h); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); }

  window.DECOS = [
    { at: 5, n: 'プランター', x: 84, draw(g, t) {
      for (let i = -1; i < 2; i++) { const s = Math.sin(t * 1.8 + i) * 1.5; line(g, '#3f9b4c', 2.4, [i * 11, -12, i * 11 + s, -24]); ell(g, i * 11 + s, -27, 5, 5, ['#ff8fb8', '#ffe14d', '#b98cff'][i + 1], 1.4); }
      box(g, -20, -13, 40, 13, '#c9764a');
    } },
    { at: 15, n: 'ガーランド', x: 0, draw(g, t) {
      line(g, 'rgba(51,32,61,.6)', 1.4, [0, -60, 49, -50, 98, -60, 147, -50, 195, -60, 244, -50, 293, -60, 341, -50, 390, -60]);
      const c = ['#f0446a', '#ffd23e', '#4aa3f0', '#59b95a'];
      for (let i = 0; i < 16; i++) {
        const x = 12 + i * 24.4, k = Math.abs(((x / 97.5) % 1) * 2 - 1), y = -50 - 10 * k, s = Math.sin(t * 3 + i) * 1.6;
        g.fillStyle = c[i % 4]; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x + s, y + 12); g.closePath(); g.fill();
      }
    } },
    { at: 30, n: 'ひまわり', x: 178, draw(g, t) {
      const s = Math.sin(t * 1.3) * 3;
      line(g, '#3f9b4c', 4, [0, 0, s * 0.4, -30, s, -56]);
      g.fillStyle = '#6fd06a'; g.beginPath(); g.ellipse(-8, -24, 9, 4, 0.5, 0, TAU); g.ellipse(9, -34, 9, 4, -0.5, 0, TAU); g.fill();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ell(g, s + Math.cos(a) * 11, -60 + Math.sin(a) * 11, 4.6, 4.6, '#ffd23e', 1); }
      ell(g, s, -60, 8.5, 8.5, '#8a5a3a', 1.4);
    } },
    { at: 55, n: '望遠鏡', x: 272, draw(g) {
      line(g, INK, 3, [-9, 0, 0, -26, 9, 0]); line(g, INK, 3, [0, 0, 0, -26]);
      g.save(); g.translate(0, -30); g.rotate(-0.6); box(g, -20, -5, 26, 10, '#8b6be0'); box(g, 6, -7, 14, 14, '#b79bff'); g.restore();
    } },
    { at: 90, n: '風見どり', x: 368, draw(g, t) {
      line(g, INK, 3, [0, 0, 0, -64]);
      g.save(); g.translate(0, -66); g.scale(Math.cos(t * 0.9), 1);
      line(g, INK, 2.4, [-16, 0, 16, 0]);
      g.fillStyle = '#e5506d'; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-12, -14); g.quadraticCurveTo(-10, 0, 2, -1); g.quadraticCurveTo(11, -2, 9, -14); g.lineTo(14, -12); g.lineTo(8, -18); g.quadraticCurveTo(3, -18, 2, -9); g.quadraticCurveTo(-5, -8, -12, -14); g.closePath(); g.fill(); g.stroke();
      g.restore();
    } },
    { at: 140, n: '桜の木', x: 12, draw(g, t) {
      line(g, '#7b4a2a', 9, [0, 0, 2, -40, -4, -74]); line(g, '#7b4a2a', 5, [2, -42, 20, -66]);
      const s = Math.sin(t) * 1.5;
      ell(g, -12 + s, -84, 24, 20, '#ff9cc2'); ell(g, 14 + s, -92, 25, 21, '#ffb6d2'); ell(g, 32 + s, -74, 17, 14, '#ffc6dc');
      g.fillStyle = '#ffc6dc';
      for (let i = 0; i < 5; i++) { const k = (t * 0.22 + i * 0.2) % 1; g.beginPath(); g.ellipse(6 + i * 10 + Math.sin(t * 2 + i) * 8 + k * 20, -72 + k * 72, 3.2, 1.8, t * 2 + i, 0, TAU); g.fill(); }
    } },
    { at: 200, n: '部長の気球', x: 350, draw(g, t) {
      g.save(); g.translate(Math.sin(t * 0.4) * 12, -196 + Math.sin(t * 0.9) * 7);
      line(g, INK, 1.4, [-10, 16, -6, 32]); line(g, INK, 1.4, [10, 16, 6, 32]);
      box(g, -7, 31, 14, 10, '#c98b4e');
      ell(g, 0, 0, 21, 22, '#1d1030', 2.4); ell(g, -7, -2, 4, 5, '#fff'); ell(g, 7, -2, 4, 5, '#fff'); ell(g, -7, 0, 2, 2, '#1d1030'); ell(g, 7, 0, 2, 2, '#1d1030');
      ell(g, 0, 8, 3, 2, '#ff6f8f');
      g.restore();
    } },
    { at: 300, n: 'ミニ観覧車', x: 225, draw(g, t) {
      line(g, INK, 3, [-16, 0, 0, -46, 16, 0]);
      g.strokeStyle = '#8b6be0'; g.lineWidth = 3; g.beginPath(); g.arc(0, -46, 30, 0, TAU); g.stroke();
      const c = ['#f0446a', '#ffd23e', '#4aa3f0', '#59b95a', '#ff9a2e', '#ff9cc2'];
      for (let i = 0; i < 6; i++) {
        const a = t * 0.4 + i / 6 * TAU, x = Math.cos(a) * 30, y = -46 + Math.sin(a) * 30;
        line(g, 'rgba(139,107,224,.7)', 1.4, [0, -46, x, y]); ell(g, x, y + 4, 6, 6, c[i], 1.4);
      }
      ell(g, 0, -46, 5, 5, '#fff', 1.6);
    } }
  ];

  // 町の異変：熟成しきった品をぴったり届けると、町がしばらくおかしくなる（見た目だけ）
  // [お知らせ, 部活日誌の結び, 町にあらわれた本人のひとこと]
  window.WOWS = {
    flower3: ['速報：町じゅうの花が満開', 'その日、町じゅうの花が満開になった。', ''],
    egg3: ['速報：長老どり、町内会長に', '帰り道、長老どりが町内会長になっていた。', 'コケ…ゴホン'],
    milk3: ['速報：青かび博士の公開講義', '町の人は、まだ博士の講義を聞いている。', 'では、次のページ'],
    flower4: ['速報：巨大な花じいさん出現', '花じいさんは、町じゅうに説教して帰った。', '近ごろの花は…'],
    egg4: ['速報：町に恐竜。草を食べる', '町の草むしりは、恐竜が終わらせた。', 'ガオー（草）'],
    milk4: ['速報：月がもう1つのぼる', '今夜から、月は2つになった。', 'こんばんは'],
    banana4: ['速報：バナナ王国、建国', '町はきょうから、バナナ王国になった。', '税はバナナで'],
    paper4: ['速報：宿題、国宝になる', '宿題は国宝なので、もう提出できない。', '返却できません'],
    stone4: ['速報：石ころ、惑星になる', '石ころは惑星になり、あいさつに来た。', 'おひさしぶり'],
    cat4: ['速報：ネコ神さま、降臨', '町の全員が、ネコ神さまを拝んでいた。', 'くるしゅうニャい'],
    ramen4: ['速報：麺大王、ゆげとともに現る', '町じゅうが、いいにおいになった。', 'すするな、敬え'],
    snow4: ['速報：町に大きな虹', 'その日、町に大きな虹がかかった。', ''],
    pig4: ['速報：ブタ銀行、町に開店', '空から小銭がふって、利子だと言われた。', '3時で閉めます']
  };
  const TINT = { flower3: '#ff9cc2', flower4: '#b79ad6', milk4: '#0d1440', stone4: '#0d1440', paper4: '#ffd23e', cat4: '#fff2a0', banana4: '#ffdf3d', pig4: '#ffb0c4' };
  // 空からふるもの
  function fall(g, W, RY, t, n, sp, draw) {
    for (let i = 0; i < n; i++) {
      const k = (t * sp * (0.7 + (i % 5) * 0.13) + i * 0.377) % 1;
      g.save(); g.translate((i * 71.3) % W + Math.sin(t * 2 + i) * 14, k * RY - 10); g.rotate(t * 2 + i); draw(i); g.restore();
    }
  }
  function beams(g, x, y, t, c, a) {
    g.save(); g.translate(x, y); g.rotate(t * 0.4); g.globalAlpha = a; g.fillStyle = c;
    for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(0, 0); g.lineTo(-46, -430); g.lineTo(46, -430); g.closePath(); g.fill(); }
    g.restore();
  }
  // w = { type, stage, t, d, x }。ビルのうしろに描くので、遊ぶ場所のじゃまをしない
  window.drawWow = (g, w, RY, W) => {
    const id = w.type + w.stage, t = w.t, k = Math.max(0, Math.min(1, t * 3, (w.d - t) * 2)), up = 1 - Math.pow(1 - Math.min(1, t * 2.2), 3), out = Math.max(0, 1 - (w.d - t) * 2);
    const sz = w.sz || 1; // 1 がふつう。クリアの場面では小さい
    let y = RY - 158 + (1 - up + out) * 190;
    g.save(); g.globalAlpha = k;
    if (TINT[id]) { g.globalAlpha = 0.34 * k; g.fillStyle = TINT[id]; g.fillRect(-20, -20, W + 40, RY + 20); g.globalAlpha = k; }
    if (id === 'snow4') {
      const cs = ['#f0446a', '#ff9a2e', '#ffe14d', '#59b95a', '#4aa3f0', '#9a6be0'];
      g.lineWidth = 9.5; g.lineCap = 'butt'; g.globalAlpha = 0.85 * k;
      for (let i = 0; i < 6; i++) { g.strokeStyle = cs[i]; g.beginPath(); g.arc(W / 2, RY - 40, 186 - i * 9, Math.PI, Math.PI * (1 + up)); g.stroke(); }
      g.restore(); return;
    }
    if (w.type === 'flower') {
      const c = w.stage === 4 ? ['#b79ad6', '#d2bde8', '#fff'] : ['#ff6fa3', '#ff9cc2', '#ffe3ee'];
      fall(g, W, RY, t, 34, 0.42, i => ell(g, 0, 0, 6.5, 3.8, c[i % 3]));
      if (w.stage === 3) { g.restore(); return; }
    }
    if (id === 'paper4' || id === 'cat4') beams(g, w.x, y, t, '#fff6c8', 0.42 * k);
    if (id === 'pig4') fall(g, W, RY, t, 20, 0.6, () => { ell(g, 0, 0, 6, 6, '#ffd23e', 1.5); line(g, '#b57a10', 1.6, [0, -2.5, 0, 2.5]); });
    if (id === 'banana4') fall(g, W, RY, t, 14, 0.5, () => window.drawItem(g, 'banana', 1, 0.6));
    if (id === 'egg3') fall(g, W, RY, t, 14, 0.3, () => ell(g, 0, 0, 7, 3, '#fff', 1));
    if (id === 'milk3') fall(g, W, RY, t, 12, 0.3, () => ell(g, 0, 0, 5, 5, '#8fb6e0'));
    if (id === 'stone4') for (let i = 0; i < 7; i++) { const q = (t * 0.9 + i * 0.31) % 1, x = (i * 83) % W + 90 - q * 150, v = q * RY * 0.7; line(g, '#ffe9a8', 2.6, [x, v, x + 20, v - 26]); }
    if (id === 'milk4') { g.globalAlpha = 0.3 * k; ell(g, w.x, y, 86 * sz, 86 * sz, '#fff6d0'); g.globalAlpha = k; }
    if (id === 'ramen4') { for (let i = 0; i < 8; i++) { const q = (t * 0.55 + i / 8) % 1; g.globalAlpha = 0.5 * k * (1 - q); ell(g, w.x - 70 + i * 20 + Math.sin(t * 2 + i) * 8, y - 40 - q * 150, 14 + q * 20, 12 + q * 16, '#fff'); } g.globalAlpha = k; }
    if (id === 'egg4') y -= Math.abs(Math.sin(t * 5)) * 16; // のしのし歩く
    g.translate(w.x + (id === 'egg4' ? t * 12 - 18 : 0), y);
    window.drawItem(g, w.type, w.stage, 3.3 * sz,Math.sin(t * 2.6) * 0.07);
    g.restore();
  };

  // 買い出しの道具の絵（中心が原点、半径16ほど）
  function shape(g, c, pts) {
    g.beginPath(); for (let i = 0; i < pts.length; i += 2) { if (i) g.lineTo(pts[i], pts[i + 1]); else g.moveTo(pts[i], pts[i + 1]); }
    g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
  }
  const UPS = {
    pat(g) { line(g, INK, 3, [-10, 3, -10, 12]); line(g, INK, 3, [10, 3, 10, 12]); for (const y of [-12, -5]) box(g, -14, y, 28, 5, '#ffe3b0'); box(g, -15, 3, 30, 5, '#fff3d6'); },
    slow(g) { shape(g, '#ffe14d', [-8, -14, 8, -14, 8, 14, 0, 7, -8, 14]); ell(g, 0, -4, 5.5, 5.5, '#fff', 1.4); line(g, INK, 1.5, [0, -8, 0, -4, 3, -3]); },
    fast(g) { for (const y of [-7, 0, 7]) line(g, '#fff', 2.4, [-15, y, -8, y]); ell(g, 3, 0, 11, 11, '#fff3d6', 1.8); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.save(); g.translate(3, 0); g.rotate(a); ell(g, 0, -5.6, 2.8, 4.4, '#e5506d', 1.2); g.restore(); } ell(g, 3, 0, 2.6, 2.6, INK); },
    belly(g) { box(g, -9, -6, 18, 19, '#fff'); box(g, -6, -13, 12, 7, '#e5506d'); line(g, '#e5506d', 3.4, [0, -1, 0, 8]); line(g, '#e5506d', 3.4, [-4.5, 3.5, 4.5, 3.5]); },
    bull(g) { ell(g, 0, 0, 14, 14, '#fff', 1.8); ell(g, 0, 0, 9.5, 9.5, '#e5506d'); ell(g, 0, 0, 5.5, 5.5, '#fff'); ell(g, 0, 0, 2.4, 2.4, '#e5506d'); },
    score(g) { for (const y of [9, 4, -1]) ell(g, -2, y, 12, 5, '#ffd23e', 1.6); line(g, '#fff', 3.6, [9, -14, 9, -4]); line(g, '#fff', 3.6, [4, -9, 14, -9]); },
    rope(g) { for (const r of [[11, INK], [11, '#ffe9a8']]) { g.strokeStyle = r[1]; g.lineWidth = r[1] === INK ? 7 : 4; g.beginPath(); g.arc(-1, -1, r[0], 0, TAU); g.moveTo(7, 7); g.quadraticCurveTo(8, 14, 15, 13); g.stroke(); } },
    grav(g) { ell(g, 0, 4, 10, 10, '#1d1030', 1.6); g.strokeStyle = '#ffb02e'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 4, 15, 5, -0.35, 0, TAU); g.stroke(); line(g, '#8be07a', 2.4, [0, -6, 0, -11]); ell(g, -4.5, -12, 4.5, 2.6, '#8be07a', 1); ell(g, 4.5, -12, 4.5, 2.6, '#8be07a', 1); },
    net(g) { line(g, INK, 5, [4, 4, 13, 14]); line(g, '#ffe3b0', 2.6, [4, 4, 13, 14]); ell(g, -3, -4, 10.5, 10.5, 'rgba(255,255,255,.65)', 2); for (const d of [-5, 0, 5]) { line(g, INK, 1, [-3 + d, -12, -3 + d, 4]); line(g, INK, 1, [-11, -4 + d, 5, -4 + d]); } },
    dew(g) { box(g, -8, -4, 16, 17, '#e5f8ff'); box(g, -8, 4, 16, 9, '#7fe3ff'); box(g, -4, -9, 8, 5, '#c98b4e'); ell(g, 10, -10, 3, 4, '#fff', 1.2); ell(g, -3, 1, 1.6, 4, '#fff'); }
  };
  window.drawUp = (g, id) => { if (UPS[id]) UPS[id](g); };

  // 称号
  window.ACHS = [
    ['first', 'はじめての配達', 'ぴったりで1回届ける'],
    ['combo', 'まわし名人', '10コンボつなぐ'],
    ['lob', '山なり職人', '上に投げて、山なりで届ける'],
    ['quiz', 'もの知り部員', 'なぞの注文にぴったり応える'],
    ['bag', '臨時収入', '飛んでいる部費袋に当てる'],
    ['fever', '重力の友だち', '超重力タイムに入る'],
    ['crow', '屋上の用心棒', '重い石かネコで、カラスを追いはらう'],
    ['boss', '視察、合格', '抜き打ち視察の注文を全部届ける'],
    ['nofat', '部長ダイエット', '1回も食べさせずに曜日をクリア'],
    ['star3', '三つ星部員', '星3つで曜日をクリア'],
    ['daily', '日替わり部員', '「今日のお題」を時間いっぱいやりきる'],
    ['gold', '金の部員', '「今日のお題」で金メダルをとる'],
    ['mood', '聞き上手', '気まぐれな注文にぴったり応える'],
    ['week', '皆勤賞', '月曜から金曜までやりきる'],
    ['sat', '居残りの星', '土曜日に30件届ける'],
    ['zukan', '時間の生き字引', '図鑑を全部うめる']
  ];
})();
