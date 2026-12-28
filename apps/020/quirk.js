/* とくいわざ：家具ごとに1つだけある、相性のいい呪文。出っぱなしの つぶも ここで描く */
window.Quirk = (function () {
  'use strict';
  const T = window.Things, K = T.K, ink = T.ink, el = T.el, line = T.line, rr = T.rr, TAU = Math.PI * 2;
  const MAX = 90;

  /* o:家具 s:呪文 k:つぶの形 v:[よこの勢い, たての勢い, 重さ] every:出る間かく sus:大家さんの疑い */
  const LIST = [
    { o: 'fridge', s: 'shake', name: '製氷 はじめました', note: '四角い。冷たい。それだけ', say: '氷、いる？ いるよね？', sus: '床が ぬれてる けど……？', k: 'ice', col: ['#d5eef5', '#b7dfea'], v: [90, -190, 420], every: 0.5, snd: 'clink' },
    { o: 'kettle', s: 'shake', name: 'ついに わいた', note: 'お茶っぱは ありません', say: 'ピーーーーッ！', sus: 'いま お湯 わいてた？', k: 'steam', col: ['#fffdf5'], v: [26, -70, -20], every: 0.22, snd: 'whistle' },
    { o: 'table', s: 'flip', name: 'ちゃぶだい返し', note: '自分で 自分を 返した', say: 'だから 言ったのに', sus: 'ごはん中に なにか あった？', k: 'bowl', col: ['#d8604a', '#fffaf0', '#5d9fa8'], v: [110, -300, 620], every: 1.5, snd: 'crash' },
    { o: 'cat', s: 'copy', name: 'ネコの 集会', note: '議題は 「ごはん」', say: 'では はじめます。にゃ', sus: 'ネコ、1ぴき だったよね？', k: 'text', txt: ['にゃ', 'にゃ？', '賛成', '反対', 'zzz'], col: ['#fffaf0'], v: [24, -46, 0], every: 0.8, snd: 'mew' },
    { o: 'lamp', s: 'shake', name: '接触 わるい', note: '40ワットの 本気', say: 'バチッと いっちゃった', sus: '電気、チカチカ してない？', k: 'spark', col: ['#ffd84f', '#fff6c0'], v: [120, -20, 260], every: 0.3, snd: 'zap' },
    { o: 'tv', s: 'rainbow', name: 'カラー放送 開始', note: '中身は そのまま', say: 'きょうから カラーです！', sus: 'テレビ、買いかえた？', k: 'tile', col: ['#d8604a', '#e0a93f', '#6b9a4c', '#5d9fa8', '#f7efd9'], v: [60, -90, 60], every: 0.35, snd: 'pop' },
    { o: 'clock', s: 'sing', name: 'ハトどけいに 転職', note: 'ハトは 面接で 決めた', say: 'ポッポー。3分前です', sus: 'いま ポッポー って……？', k: 'bird', col: ['#fffaf0'], v: [70, -46, 0], every: 1.7, snd: 'cuckoo' },
    { o: 'moon', s: 'copy', name: 'お月見だんご', note: '月そのものが だんご', say: 'おひとつ どうぞ', sus: 'たたみに だんごが……？', k: 'ball', col: ['#fffdf0', '#f4c9c4', '#bcd59a'], v: [46, -60, 260], every: 0.7, snd: 'pop' },
    { o: 'sock', s: 'copy', name: '感動の 再会', note: 'ただし 相方も 左', say: '……きみも 左なの？', sus: 'くつした、ふえてない？', k: 'heart', col: ['#d8604a', '#ec8f86'], v: [30, -54, 0], every: 0.5, snd: 'pop' },
    { o: 'cactus', s: 'wide', name: '10年ぶりの 開花', note: 'あと 9年 咲きません', say: 'え、咲いてる？ わたし？', sus: 'なんか いい においが……？', k: 'petal', col: ['#ec8f86', '#f7c4bd', '#fffaf0'], v: [50, -60, 70], every: 0.35, snd: 'pop' },
    { o: 'broom', s: 'float', name: 'はじめての 飛行', note: '免許は しっこう中', say: 'とんでる！ 3センチ！', sus: 'ほうき、低空を とんでた？', k: 'star', col: ['#ffd84f', '#fffaf0'], v: [40, 24, 60], every: 0.25, snd: 'pop' },
    { o: 'hat', s: 'arms', name: 'たねのある 手品', note: 'たねは うで', say: 'ハトは 時計に 就職した', sus: '紙ふぶき、まいた？', k: 'tile', col: ['#d8604a', '#ffd84f', '#5d9fa8', '#fffaf0'], v: [70, -210, 240], every: 0.3, snd: 'pop' },
    { o: 'fan', s: 'sing', name: '自分で ワレワレハ', note: '相手が いなくても できる', say: 'ワ゛レ゛ワ゛レ゛ハ゛', sus: 'だれか ワレワレって……？', k: 'text', txt: ['ワ', 'レ', 'ワ', 'レ', 'ハ'], col: ['#cfe6e0', '#fffaf0'], v: [-90, -26, 0], every: 0.45, snd: 'robot' },
    { o: 'daikon', s: 'short', name: 'だいこんおろし', note: 'さんまは 各自 ごようい', say: 'おでんより ひどい', sus: 'なんか 白いのが 山に……？', k: 'ball', small: 1, col: ['#fffdf5', '#f0f3e2'], v: [44, -90, 260], every: 0.16, snd: 'sweep' }
  ];
  const map = {};
  LIST.forEach(function (q) { q.id = q.o + ':' + q.s; map[q.o] = q; });

  let bits = [];
  function get(o, spell) { const q = map[o.id]; return q && q.s === spell ? q : null; }
  function active(o) { const q = map[o.id]; return q && o.lv[q.s] > 0 ? q : null; }
  function emit(q, o, boost) {
    if (bits.length >= MAX) return;
    const r = function () { return Math.random() * 2 - 1; };
    const side = q.o === 'fan' ? 0.7 + Math.random() * 0.4 : r();
    bits.push({
      k: q.k, x: o.cx + r() * o.hw * 0.5, y: o.cy - o.hh * (q.v[1] > 0 ? -0.8 : 0.5), vx: q.v[0] * side * boost, vy: q.v[1] * (0.7 + Math.random() * 0.5) * boost, g: q.v[2],
      a: r() * 0.4, va: r() * (q.k === 'text' || q.k === 'heart' || q.k === 'bird' ? 0.4 : 5), s: (q.small ? 0.45 : 0.85) + Math.random() * 0.35,
      col: q.col[Math.floor(Math.random() * q.col.length)], txt: q.txt ? q.txt[(o.quirkN = (o.quirkN || 0) + 1) % q.txt.length] : '', t: 0, life: 1.5 + Math.random() * 0.5
    });
  }
  function burst(q, o, n) { for (let i = 0; i < (n || 12); i++) emit(q, o, 1.15); }
  function tick(dt, objs) {
    objs.forEach(function (o) {
      const q = o.on2 && o.vis > 0.6 ? active(o) : null;
      if (!q) return;
      o.quirkT = (o.quirkT || 0) + dt;
      if (o.quirkT > q.every / (0.7 + 0.3 * o.lv[q.s])) { o.quirkT = 0; emit(q, o, 0.8); }
    });
    bits = bits.filter(function (p) {
      p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      return p.t < p.life;
    });
  }
  function shape(c, p, t) {
    switch (p.k) {
      case 'ice': rr(c, -8, -8, 16, 16, 3); ink(c, p.col, 2); line(c, [[-4, -3], [-4, 2]], '#fffdf5', 2.5); break;
      case 'steam': { const r = 6 + p.t * 11; el(c, 0, 0, r, r); c.fillStyle = p.col; c.fill(); break; }
      case 'bowl': c.beginPath(); c.arc(0, 0, 11, 0, Math.PI); c.closePath(); ink(c, p.col, 2.5); line(c, [[-4, 12], [4, 12]], K, 3); break;
      case 'spark': line(c, [[-7, -6], [1, -2], [-2, 2], [7, 7]], K, 5); line(c, [[-7, -6], [1, -2], [-2, 2], [7, 7]], p.col, 2.5); break;
      case 'tile': rr(c, -5, -4, 10, 8, 1); ink(c, p.col, 1.8); break;
      case 'ball': el(c, 0, 0, 8, 7.5); ink(c, p.col, 2); break;
      case 'petal': el(c, 0, 0, 7, 4); ink(c, p.col, 1.8); break;
      case 'star': c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, r = i % 2 ? 3.4 : 8; c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } c.closePath(); ink(c, p.col, 1.8); break;
      case 'heart': c.beginPath(); c.moveTo(0, 7); c.bezierCurveTo(-15, -3, -6, -12, 0, -4); c.bezierCurveTo(6, -12, 15, -3, 0, 7); c.closePath(); ink(c, p.col, 2); break;
      case 'bird': {
        if (p.vx < 0) c.scale(-1, 1);
        const f = Math.sin(t * 16) * 7;
        el(c, 0, 0, 11, 7); ink(c, p.col, 2.2); el(c, 9, -7, 6, 6); ink(c, p.col, 2.2);
        c.beginPath(); c.moveTo(14, -8); c.lineTo(20, -6); c.lineTo(14, -4); c.closePath(); ink(c, '#e0a93f', 1.6);
        c.beginPath(); c.moveTo(-5, -2); c.lineTo(-6, -8 - f); c.lineTo(4, -2); c.closePath(); ink(c, '#cfe6e0', 2);
        el(c, 10, -8, 1.4, 1.4); ink(c, K, 0); break;
      }
      case 'text':
        c.font = '800 17px "Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.strokeStyle = K; c.lineWidth = 5; c.strokeText(p.txt, 0, 0); c.fillStyle = p.col; c.fillText(p.txt, 0, 0); break;
    }
  }
  function draw(c, t) {
    bits.forEach(function (p) {
      c.save();
      c.globalAlpha = Math.min(1, (p.life - p.t) * 2.5) * (p.k === 'steam' ? 0.6 : 1);
      c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.s, p.s);
      shape(c, p, t);
      c.restore();
    });
  }
  return { LIST: LIST, get: get, active: active, burst: burst, tick: tick, draw: draw, clear: function () { bits = []; } };
})();
