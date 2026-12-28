/* 部屋のくらし：まどの外（時間と天気）、雨もり、テレビの番組、家具どうしの寸劇 */
window.Life = (function () {
  'use strict';
  const T = window.Things, K = T.K, ink = T.ink, el = T.el, line = T.line, rr = T.rr, TAU = Math.PI * 2;
  const GOT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif';
  function hash(n) { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s); }

  /* ---------- 時間と天気 ---------- */
  const SKY = [
    { n: 'よる', top: '#1d3350', bot: '#33506e', hill: '#162538', win: '#f0b65a', tint: [24, 30, 70, 0.08], beam: 0, bc: '255,255,255', say: 'よるに なった', sub: '月が ようやく 本業' },
    { n: 'あさ', top: '#8fc3d8', bot: '#f8dcae', hill: '#5d7f86', win: '#46646b', tint: [255, 232, 180, 0.1], beam: 0.2, bc: '255,240,190', say: 'あさに なった', sub: '月は まだ 帰らない' },
    { n: 'ひる', top: '#6fb4d6', bot: '#d5ebe2', hill: '#5f8a5c', win: '#3f6040', tint: [255, 250, 225, 0.15], beam: 0.3, bc: '255,250,220', say: 'ひるに なった', sub: '月は 残業している' },
    { n: 'ゆうがた', top: '#d9694a', bot: '#f4c06c', hill: '#6a3a44', win: '#f7dc8a', tint: [240, 110, 50, 0.16], beam: 0.24, bc: '255,176,96', say: 'ゆうがたに なった', sub: 'なにも していないのに' }
  ];
  const WEATHER = [
    { n: 'はれ', sub: '' },
    { n: '雨', sub: '外は 雨。中も すこし 雨' },
    { n: '雪', sub: '外は 雪。中も さむい' },
    { n: 'くつした', sub: '外は くつした。左だけ ふっている' },
    { n: '落ち葉', sub: '外は 落ち葉。はくのは あなた' }
  ];
  const st = { p: 0, w: 0, pp: 0, pw: 0, mix: 1, drop: 0, ring: 1, wind: 0 };
  function set(p, w, now) {
    st.pp = st.p; st.pw = st.w; st.p = p; st.w = w; st.mix = now ? 1 : 0;
  }
  function roll() {
    const r = Math.random();
    return r < 0.3 ? 0 : r < 0.52 ? 1 : r < 0.68 ? 2 : r < 0.86 ? 3 : 4;
  }
  function tick(dt, wind, onDrop) {
    st.mix = Math.min(1, st.mix + dt * 0.7);
    st.wind += ((st.w === 4 ? 0.6 : 0.06) + wind - st.wind) * Math.min(1, dt * 2);
    st.ring = Math.min(1, st.ring + dt * 2.2);
    if (st.w !== 1) { st.drop = 0; return; }
    const b = st.drop;
    st.drop = (st.drop + dt / 1.5) % 1;
    if (st.drop < b) { st.ring = 0; onDrop(); }
  }

  function outside(c, p, w, t) {
    const S = SKY[p], g = c.createLinearGradient(0, 118, 0, 262);
    g.addColorStop(0, S.top); g.addColorStop(1, S.bot);
    c.fillStyle = g; c.fillRect(34, 118, 148, 150);
    if (p === 0) {
      c.fillStyle = '#f3e9c0';
      for (let i = 0; i < 24; i++) {
        const s = 1.4 + 0.8 * Math.sin(t * (1 + hash(i)) + i);
        c.fillRect(38 + hash(i) * 140, 122 + hash(i + 50) * 100, s, s);
      }
    } else {
      c.fillStyle = p === 3 ? 'rgba(255,214,160,.7)' : 'rgba(255,255,255,.75)';
      for (let i = 0; i < 3; i++) {
        const x = 20 + ((i * 63 + t * (2 + i)) % 180), y = 146 + i * 27;
        el(c, x, y, 17, 6); c.fill(); el(c, x - 6, y - 5, 8, 6); c.fill(); el(c, x + 5, y - 6, 9, 7); c.fill();
      }
    }
    if (w === 1 || w === 2) { c.fillStyle = 'rgba(70,82,96,.42)'; c.fillRect(34, 118, 148, 150); }
    c.fillStyle = S.hill;
    c.beginPath(); c.moveTo(34, 268); c.lineTo(34, 243); c.lineTo(58, 230); c.lineTo(84, 244); c.lineTo(84, 236); c.lineTo(118, 236);
    c.lineTo(118, 248); c.lineTo(150, 234); c.lineTo(182, 247); c.lineTo(182, 268); c.fill();
    c.fillStyle = S.win; c.fillRect(95, 245, 7, 8); c.fillRect(148, 249, 7, 8);
    if (w === 1) {
      c.strokeStyle = 'rgba(222,240,250,.75)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < 30; i++) {
        const x = 32 + hash(i) * 156, y = 112 + ((t * 210 + hash(i + 9) * 160) % 160);
        c.moveTo(x, y); c.lineTo(x - 3, y + 11);
      }
      c.stroke();
    } else if (w === 2) {
      c.fillStyle = '#fffdf5';
      for (let i = 0; i < 28; i++) { el(c, 34 + hash(i) * 150 + Math.sin(t + i) * 6, 114 + ((t * (18 + hash(i) * 12) + hash(i + 9) * 158) % 158), 2.3, 2.3); c.fill(); }
      c.beginPath(); c.moveTo(34, 243); c.lineTo(58, 230); c.lineTo(84, 244); c.moveTo(84, 236); c.lineTo(118, 236); c.moveTo(118, 248); c.lineTo(150, 234); c.lineTo(182, 247);
      c.strokeStyle = '#fffdf5'; c.lineWidth = 5; c.stroke();
    } else if (w === 3) {
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate(44 + hash(i) * 128 + Math.sin(t * 1.4 + i) * 5, 104 + ((t * (24 + hash(i) * 14) + i * 41) % 176));
        c.rotate(Math.sin(t * 1.7 + i) * 0.6);
        c.beginPath(); c.moveTo(-4, -9); c.lineTo(3, -9); c.lineTo(3, 0); c.quadraticCurveTo(9, 2, 7, 6); c.quadraticCurveTo(0, 9, -4, 3); c.closePath();
        ink(c, ['#d8604a', '#e0a93f', '#5d9fa8', '#f7efd9'][i % 4], 1.8);
        c.restore();
      }
    } else if (w === 4) {
      for (let i = 0; i < 12; i++) {
        c.save();
        c.translate(24 + ((t * (46 + hash(i) * 30) + i * 37) % 170), 122 + hash(i + 3) * 118 + Math.sin(t * 3 + i) * 9);
        c.rotate(t * 3 + i); el(c, 0, 0, 5, 2.6); ink(c, i % 2 ? '#d98a3a' : '#c9563a', 1.2);
        c.restore();
      }
    }
  }

  function win(c, t) {
    c.save();
    c.beginPath(); c.rect(34, 118, 148, 150); c.clip();
    if (st.mix < 1) outside(c, st.pp, st.pw, t);
    c.globalAlpha = st.mix; outside(c, st.p, st.w, t);
    c.restore();
    c.strokeStyle = '#5a3825'; c.lineWidth = 9; c.lineJoin = 'miter'; c.strokeRect(34, 118, 148, 150);
    c.fillStyle = '#7a5036'; c.fillRect(24, 268, 168, 9);
    [[30, 1], [186, -1]].forEach(function (q, i) {
      const f = Math.sin(t * 2.6 + i * 1.3) * 11 * st.wind + 7 * st.wind, d = q[1];
      c.beginPath(); c.moveTo(q[0], 114); c.lineTo(q[0] + 30 * d, 114); c.quadraticCurveTo(q[0] + 26 * d + f * 0.4, 190, q[0] + 8 * d + f * 0.5, 214);
      c.lineTo(q[0] + 15 * d + f, 280 - Math.abs(f) * 0.4); c.lineTo(q[0] - 4 * d + f, 280 - Math.abs(f) * 0.4); c.closePath(); ink(c, '#c96a4c', 2.5);
    });
  }
  /* 部屋の明るさと、たたみに さす光 */
  function light(c, R) {
    const a = SKY[st.pp], b = SKY[st.p], m = st.mix, mixed = b.tint.map(function (v, i) { return a.tint[i] + (v - a.tint[i]) * m; });
    c.fillStyle = 'rgba(' + Math.round(mixed[0]) + ',' + Math.round(mixed[1]) + ',' + Math.round(mixed[2]) + ',' + mixed[3].toFixed(3) + ')';
    c.fillRect(R.x0 - 2, R.y0 - 2, R.x1 - R.x0 + 4, R.y1 - R.y0 + 4);
    const cloud = st.w === 1 || st.w === 2 ? 0.35 : 1, k = b.beam * m * cloud;
    if (k > 0.01) {
      c.fillStyle = 'rgba(' + b.bc + ',' + k.toFixed(3) + ')';
      [[112, 176], [184, 248]].forEach(function (q) {
        c.beginPath(); c.moveTo(q[0], 454); c.lineTo(q[1], 454); c.lineTo(q[1] + 74, 640); c.lineTo(q[0] + 74, 640); c.closePath(); c.fill();
      });
    }
  }
  /* 雨もりと せんめんき */
  function leak(c) {
    if (st.w !== 1) return;
    const a = st.mix, x = 281;
    c.save(); c.globalAlpha = a;
    el(c, x, 101, 13, 5); c.fillStyle = 'rgba(70,50,30,.5)'; c.fill();
    const k = st.drop, y = k < 0.55 ? 104 + k * 8 : 108 + Math.pow((k - 0.55) / 0.45, 2) * 388, r = k < 0.55 ? 2 + k * 5 : 4.6;
    c.beginPath(); c.moveTo(x, y - r * 1.7); c.quadraticCurveTo(x + r * 1.5, y + r, x, y + r); c.quadraticCurveTo(x - r * 1.5, y + r, x, y - r * 1.7); c.closePath(); ink(c, '#a9dcec', 2);
    c.beginPath(); c.moveTo(x - 22, 498); c.lineTo(x + 22, 498); c.lineTo(x + 16, 515); c.lineTo(x - 16, 515); c.closePath(); ink(c, '#e8c13f', 2.5);
    el(c, x, 498, 22, 5); ink(c, '#a9dcec', 2.5);
    if (st.ring < 1) {
      c.globalAlpha = a * (1 - st.ring);
      for (let i = -1; i <= 1; i++) { el(c, x + i * 16 * st.ring, 494 - Math.sin(st.ring * Math.PI) * (16 - Math.abs(i) * 5), 2.6, 2.6); ink(c, '#a9dcec', 1.5); }
    }
    c.restore();
  }

  /* ---------- テレビ ---------- */
  const tv = document.createElement('canvas'), tc = tv.getContext('2d');
  tv.width = 198; tv.height = 144;
  let news = null, ready = false;
  const EXPERT = ['専門家「しょぼい」', '近所の声「べつに」', '株価に 影響なし', '政府は 未確認', '被害は ありません', '続報は ありません'];
  let onAir = '';
  /* 速報を流す。text は つついたときに 下に出す文、head は 画面の見出し [だれ, どうした] */
  function report(o, text, head) {
    const ex = EXPERT[Math.floor(Math.random() * EXPERT.length)];
    news = { o: o, text: '速報　' + text + '　' + ex, head: head, t: 0 };
    onAir = news.text;
  }
  /* 画面いっぱいの 見出し（うごかない・大きい・2行まで）。小さい画面でも 読めるように */
  function headline(c, a, b, back, col) {
    c.fillStyle = back; c.fillRect(0, 0, 66, 48);
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (!b) { c.font = '800 26px ' + GOT; c.fillText(a, 33, 25, 58); return; }
    c.font = '800 ' + (a.length > 3 ? 15 : 18) + 'px ' + GOT; c.fillText(a, 33, 15, 58);
    c.font = '800 ' + (b.length > 3 ? 15 : 18) + 'px ' + GOT; c.fillText(b, 33, 35, 60);
  }
  /* 左上の 札（中継・料理 など） */
  function tag(c, text) {
    const w = text.length * 13 + 5;
    c.fillStyle = '#c93a1e'; c.fillRect(2, 2, w, 16);
    c.fillStyle = '#fffaf0'; c.font = '800 13px ' + GOT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 2 + w / 2, 10.5);
  }
  /* figure(c, o)：家具を1つ描く関数。魔法のかかった姿で 生中継する */
  function screen(t, dt, figure) {
    const c = tc;
    ready = true;
    c.setTransform(3, 0, 0, 3, 0, 0);
    c.globalAlpha = 1;
    if (news) {
      // 「速報」→ 見出し → 生中継 の順に、1枚ずつ 見せる
      const o = news.o, s = Math.min(40 / o.w, 28 / o.h);
      news.t += dt;
      if (news.t < 0.7) { headline(c, '速報', '', '#c93a1e', '#fffaf0'); return; }
      if (news.t < 4.4) { headline(c, news.head[0], news.head[1], '#fffaf0', '#c93a1e'); return; }
      c.fillStyle = '#4f7f96'; c.fillRect(0, 0, 66, 48);
      c.fillStyle = '#78a9b8'; for (let i = 0; i < 6; i++) c.fillRect(i * 16 - 16 + (t * 6) % 16, 0, 7, 48);
      c.save(); c.translate(39, 45 - o.lift * s); c.scale(s, s); figure(c, o); c.restore();
      c.globalAlpha = 1;
      tag(c, '中継');
      if (news.t > 8) news = null;
      return;
    }
    const n = Math.floor(t / 8) % 4, k = t % 8;
    if (k < 0.25) { // チャンネルが かわる
      for (let y = 0; y < 48; y += 3) for (let x = 0; x < 66; x += 3) { c.fillStyle = Math.random() < 0.5 ? '#2f4a50' : '#c9d3c6'; c.fillRect(x, y, 3, 3); }
      return;
    }
    if (n === 1) { // 天気予報
      onAir = 'あすの 天気は あす 発表します';
      if (k < 4) headline(c, '天気', WEATHER[st.w].n, '#8fc3d8', K); else headline(c, 'あすは', 'あす発表', '#8fc3d8', K);
    } else if (n === 2) { // 料理番組
      onAir = 'きょうは だいこんを 見ます';
      c.fillStyle = '#f0d9a0'; c.fillRect(0, 0, 66, 48);
      rr(c, 10, 36, 46, 8, 2); ink(c, '#bd7b45', 1.5);
      c.save(); c.translate(56, 31); c.rotate(-1.45 + Math.sin(t * 6) * 0.08); c.scale(0.48, 0.48); T.LIST[T.LIST.length - 1].draw(c); c.restore();
      tag(c, '料理');
    } else if (n === 3) { // 走るネコ
      onAir = '大自然　この ネコは 動きません';
      c.fillStyle = '#a9ae6c'; c.fillRect(0, 0, 66, 48); c.fillStyle = '#cfe6e0'; c.fillRect(0, 0, 66, 28);
      c.save(); c.translate(34, 45); c.scale(0.46, 0.46); T.LIST.forEach(function (o) { if (o.id === 'cat') o.draw(c, t); }); c.restore();
      tag(c, '大自然');
    } else {
      onAir = 'ただいま 波だけを お送りしています';
      c.fillStyle = '#2f4a50'; c.fillRect(0, 0, 66, 48);
      const pts = [];
      for (let i = 0; i <= 14; i++) pts.push([5 + i * 4, 24 + Math.sin(i * 0.8 + t * 5) * 9 * Math.sin(t * 0.7 + 1)]);
      line(c, pts, '#a8dfc4', 2.5);
    }
  }
  function drawScreen(c, o) {
    if (!ready || (o && o.vis < 0.5)) return false;
    c.save(); rr(c, -43, -62, 64, 46, 11); c.clip();
    c.drawImage(tv, -44, -63, 66, 48);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(-40, -63); c.lineTo(-22, -63); c.lineTo(-38, -15); c.lineTo(-46, -15); c.closePath(); c.fill();
    c.restore();
    rr(c, -44, -63, 66, 48, 12); ink(c, null);
    return true;
  }

  /* ---------- 寸劇：同じ魔法が ふたりに かかると 始まる ----------
     q.say(秒, 0か1, セリフ) / q.act(秒, すること) / q.a q.b は出演者 */
  const HAND = ['グー', 'チョキ', 'パー'];
  function talk(lines) { return function (q) { lines.forEach(function (s, i) { q.say(i * 1.7, i % 2, s); }); }; }
  const SKITS = [
    { id: 'janken', need: 'arms', name: 'じゃんけん', note: '勝っても なにも ない', run: function (q) {
      const x = Math.floor(Math.random() * 3), y = Math.floor(Math.random() * 3), d = (y - x + 3) % 3;
      q.say(0, 0, 'じゃん けん……'); q.say(0.1, 1, 'じゃん けん……');
      q.act(1.4, function () { q.a.jump = q.b.jump = 1; q.S.poke(3); });
      q.say(1.4, 0, HAND[x] + '！'); q.say(1.45, 1, HAND[y] + '！');
      if (d === 0) { q.say(3.1, 0, '気が あうね'); q.say(4.3, 1, '……つづきは また 今度'); }
      else { q.say(3.1, d === 1 ? 0 : 1, '勝った！'); q.say(4.3, d === 1 ? 1 : 0, 'なにも あげないよ'); }
    } },
    { id: 'stare', need: 'dot', name: 'にらめっこ', note: 'ふたりとも 顔は 目だけ', run: function (q) {
      const w = Math.random() < 0.5 ? 0 : 1, o = w ? q.b : q.a;
      q.gaze(5.5);
      q.say(0, 0, 'にらめっこ しましょ'); q.say(1.2, 1, '……'); q.say(2.2, 0, '……');
      q.act(3.3, function () { o.poke = 1; o.jump = 1; q.S.poke(6); });
      q.say(3.3, w, 'ぷっ'); q.say(4.7, 1 - w, '口、ないのに？');
    } },
    { id: 'race', need: 'legs', name: 'たたみ かけっこ', note: '全長 1畳', run: function (q) {
      q.say(0, 0, 'よーい……'); q.say(0.9, 1, 'どん！');
      q.act(1.1, function () { q.run(q.a, 1); q.run(q.b, 1.25); q.S.poke(5); });
      q.act(2.5, function () { q.a.goal = q.b.goal = 0; });
      q.say(2.6, 0, 'はやかった？'); q.say(4.1, 1, 'もう 帰ってきたの？');
    } },
    { id: 'duet', need: 'sing', name: '二重唱', note: '作詞・作曲：家具', run: function (q) {
      q.say(0, 0, '♪ 四畳半の〜'); q.say(1.7, 1, '♪ 「半」の ほう〜');
      q.act(3.4, function () { q.a.jump = q.b.jump = 1; });
      q.say(3.4, 0, '♪ 家賃は〜'); q.say(3.5, 1, '♪ きかないで〜');
    } },
    { id: 'high', need: 'float', name: 'どっちが 高い', note: '差は 1センチ', run: function (q) {
      talk(['3センチ ういてる', '4センチ ういてる', 'いま 5センチ いった', 'ジャンプは ずるい'])(q);
      q.act(3.3, function () { q.a.jump = 1; q.S.poke(4); });
    } },
    { id: 'hide', need: 'ghost', name: 'みえない 会話', note: '会話だけ 見える', run: talk(['ぼく、見える？', '見えない', 'きみも 見えないよ', 'だれと 話してるの？']) },
    { id: 'bday', need: 'hat', name: 'だれかの 誕生会', note: '主役は 来なかった', run: talk(['おめでとう！', 'ありがとう……？', 'え、きみの？', 'ちがうけど']) },
    { id: 'quake', need: 'shake', name: 'ゆれてるのは どっち', note: '震源は この部屋', run: talk(['地震だ！', 'きみが ゆれてる', 'きみも ゆれてる', '……たしかに']) },
    { id: 'fluff', need: 'hair', name: '毛の じまん', note: 'さわり心地は 有料', run: talk(['それ、冬毛？', '地毛です', 'さわって いい？', '10円']) },
    { id: 'data', need: 'pixel', name: 'データの おすそわけ', note: '返品は できません', run: talk(['1マス あげる', 'いらない', 'もう 送った', 'わ、カクカクする']) },
    { id: 'level', need: 'tilt', name: 'まっすぐ 論争', note: '結論：床が わるい', run: talk(['こっちが まっすぐ', 'いや、こっちが', 'じゃあ 床が へん', 'それだ']) },
    { id: 'hunt', need: '', name: 'ネコの 狩り', note: '本能より 眠気', run: function (q) {
      q.gaze(5);
      q.say(0, 0, '（じーっ）');
      if (q.b.air) { q.act(1.4, function () { q.a.jump = 1; q.S.poke(2); }); q.say(1.5, 0, 'にゃ！（とどかない）'); q.say(3.2, 1, 'こないで'); q.say(4.7, 0, '……ねる'); return; }
      q.act(1.3, function () { q.chase(); });
      q.act(1.9, function () { q.a.jump = 1; q.b.jump = 1; q.b.poke = 1; q.S.poke(5); });
      q.say(1.4, 0, 'にゃ！'); q.say(1.9, 1, 'わーっ！');
      q.act(3.7, function () { q.a.goal = 0; q.b.goal = 0; }); q.say(3.8, 0, '……あきた');
    } }
  ];

  return { st: st, SKY: SKY, WEATHER: WEATHER, SKITS: SKITS, set: set, roll: roll, tick: tick, win: win, light: light, leak: leak, report: report, onAir: function () { return onAir; }, screen: screen, drawScreen: drawScreen };
})();
