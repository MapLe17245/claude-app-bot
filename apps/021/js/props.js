'use strict';
/* 授業の 道具：プリンの 両わきの 丘に、いまの 教科の 大きな 道具が はえてくる（いま 何の授業か、絵だけで 分かるように）。
   遊びの 決まりには かかわらない かざり。文字の 説明は 出さない。丘や 木と 同じ 奥に かくので、プリン・校舎・文字を かくさない。
   音楽の メトロノームと 太鼓だけは、プリンが はねる 拍（main.js の gimmick の 2.1秒）と あっている */

// 夕方と 夜は、丘と いっしょに 暗くする
const propCol = h => mixCol(h, '#3d4270', duskK() * 0.28 + clamp(S.sky - 6, 0, 1) * 0.27);
const propEdge = c => { c.strokeStyle = 'rgba(74,42,22,.5)'; c.lineWidth = 1.6; c.stroke(); };
const propBox = (c, x, y, w, h, r, col) => { rr(c, x, y, w, h, r); c.fillStyle = propCol(col); c.fill(); propEdge(c); };
const propPoly = (c, pts, col) => { c.beginPath(); pts.forEach((p, i) => { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = propCol(col); c.fill(); propEdge(c); };
const propBeat = () => S.st === 'play' && S.phase === 'build' && !S.banner && hasGim('choir'); // 合唱の 拍が すすんでいるか

// [左, 右]。足もとの まんなかが (0,0)、はば およそ ±20、高さ およそ 80
const PROPS = {
  国語: [
    c => { // えんぴつ
      c.rotate(0.07); propBox(c, -8, -12, 16, 12, 3, '#e79aa8'); box(c, -8, -17, 16, 6, propCol('#c3ced4'));
      propPoly(c, [[-8, -17], [-8, -60], [8, -60], [8, -17]], '#efbd4a'); box(c, -2.5, -59, 5, 42, propCol('#f7d47c'));
      propPoly(c, [[-8, -60], [0, -80], [8, -60]], '#f3dcb5'); propPoly(c, [[-3, -72.5], [0, -80], [3, -72.5]], '#4a3a32');
    },
    c => { // つんだ 本と、ひらいた 本
      [['#c9685a', 0], ['#5f86a8', 3], ['#6f9f7a', -2]].forEach((q, i) => { propBox(c, -19 + q[1], -12 - i * 12, 38, 12, 2, q[0]); box(c, -14 + q[1], -9 - i * 12, 28, 2, 'rgba(255,253,243,.6)'); });
      propPoly(c, [[0, -40], [-19, -46], [-19, -64], [0, -58], [19, -64], [19, -46]], '#fffaf0'); line(c, 0, -58, 0, -40, 'rgba(74,42,22,.5)', 1.6);
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) line(c, d * 4, -53 + i * 6, d * 15, -56.5 + i * 6, 'rgba(74,42,22,.35)', 1.3);
    }
  ],
  音楽: [
    c => { // メトロノーム：はりが はしに きた ときに 歌う
      const u = clamp(1 - S.gimT / 2.1, 0, 1), a = propBeat() ? -S.gimN * Math.cos(Math.PI * u) : Math.sin(S.t * 1.5) * 0.4;
      propPoly(c, [[-20, 0], [-11, -58], [11, -58], [20, 0]], '#a8673c'); propPoly(c, [[-13, -10], [-7, -52], [7, -52], [13, -10]], '#f3e2c2');
      c.save(); c.translate(0, -12); c.rotate(a * 0.42); line(c, 0, 0, 0, -60, propCol('#5a4636'), 2.6); propBox(c, -6, -44, 12, 9, 2, '#d8a83e'); c.restore();
      propBox(c, -20, -11, 40, 11, 2, '#8f5430');
    },
    c => { // 太鼓：歌う 拍で はねる
      const h = propBeat() && S.singD && S.gimT <= 2.1 ? Math.sin(Math.PI * clamp((2.1 - S.gimT) / 0.3, 0, 1)) : 0;
      line(c, -13, 0, 10, -14, propCol('#8a5327'), 4); line(c, 13, 0, -10, -14, propCol('#8a5327'), 4);
      c.translate(0, -36); c.scale(1 + h * 0.12, 1 + h * 0.12);
      dot(c, 0, 0, 23, 'rgba(74,42,22,.5)'); dot(c, 0, 0, 21.5, propCol('#c4584a')); dot(c, 0, 0, 16, propCol('#fbf1da'));
      for (let i = 0; i < 10; i++) dot(c, Math.cos(i * TAU / 10) * 18.8, Math.sin(i * TAU / 10) * 18.8, 1.4, propCol('#f3d27a'));
      if (h > 0.05) { c.globalAlpha *= h; c.strokeStyle = '#fff8e6'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 25 + h * 5, -2.3, -0.85); c.stroke(); }
    }
  ],
  体育: [
    c => { // 玉入れ
      line(c, 0, 0, 0, -58, propCol('#b9a488'), 4); dot(c, -5, -61, 5, propCol('#d86656')); dot(c, 5, -62, 5, propCol('#fffdf3')); dot(c, 0, -66, 5, propCol('#d86656'));
      propPoly(c, [[-15, -62], [15, -62], [9, -40], [-9, -40]], '#e9d9b4'); for (let i = -1; i < 2; i++) line(c, i * 8, -61, i * 5, -41, 'rgba(74,42,22,.35)', 1.2); line(c, -12, -51, 12, -51, 'rgba(74,42,22,.35)', 1.2);
      dot(c, -13, -4, 4.5, propCol('#fffdf3')); dot(c, 11, -4, 4.5, propCol('#d86656'));
    },
    c => { // とびばこ
      for (let i = 0; i < 4; i++) { const a = 20 - i * 2.4; propPoly(c, [[-a, -i * 13], [-a + 2.4, -i * 13 - 13], [a - 2.4, -i * 13 - 13], [a, -i * 13]], '#d3a063'); box(c, -5, -i * 13 - 8, 10, 3, 'rgba(74,42,22,.45)'); }
      propBox(c, -13, -62, 26, 10, 5, '#fbf4e4');
    }
  ],
  理科: [
    c => { // 三角フラスコ
      propPoly(c, [[-5, -56], [5, -56], [5, -38], [20, 0], [-20, 0], [-5, -38]], '#eef8f6'); propPoly(c, [[-11, -21], [11, -21], [18.6, -2], [-18.6, -2]], '#86cf74'); propBox(c, -7, -60, 14, 5, 2, '#dfeeee');
      for (let i = 0; i < 4; i++) { const p = (S.t * 0.45 + i / 4) % 1; dot(c, Math.sin(i * 2.3 + S.t * 1.6) * (5 - p * 2), -18 - p * 66, 3.6 * (1 - p * 0.7), 'rgba(134,207,116,' + (0.85 * (1 - p)).toFixed(3) + ')'); }
    },
    c => { // 丸い フラスコと 台
      line(c, -15, 0, -9, -16, propCol('#7f8c93'), 3); line(c, 15, 0, 9, -16, propCol('#7f8c93'), 3); line(c, -14, -15, 14, -15, propCol('#7f8c93'), 3);
      propPoly(c, [[-5, -72], [5, -72], [5, -46], [-5, -46]], '#eef8f6'); dot(c, 0, -34, 18.8, 'rgba(74,42,22,.5)'); dot(c, 0, -34, 17.2, propCol('#eef8f6'));
      c.fillStyle = propCol('#e58ec0'); c.beginPath(); c.arc(0, -34, 16.4, 0.08 + Math.sin(S.t * 2) * 0.08, Math.PI - 0.08 + Math.sin(S.t * 2) * 0.08); c.closePath(); c.fill(); dot(c, -7, -42, 3, 'rgba(255,255,255,.8)');
      for (let i = 0; i < 3; i++) { const p = (S.t * 0.5 + i / 3) % 1; dot(c, Math.sin(i * 2 + S.t * 2) * 4, -50 - p * 38, 3.4 * (1 - p * 0.6), 'rgba(229,142,192,' + (0.85 * (1 - p)).toFixed(3) + ')'); }
    }
  ],
  社会: [
    c => { // 地球儀
      propBox(c, -15, -7, 30, 7, 3, '#a8673c'); line(c, 0, -7, 0, -18, propCol('#8a5327'), 4);
      c.strokeStyle = propCol('#c79a3a'); c.lineWidth = 3; c.beginPath(); c.arc(0, -40, 23.5, -0.9, Math.PI * 0.62); c.stroke();
      c.save(); c.beginPath(); c.arc(0, -40, 20, 0, TAU); c.clip(); box(c, -21, -61, 42, 42, propCol('#7cb8d6')); c.translate(0, -40); c.rotate(-0.35); c.fillStyle = propCol('#8fbf7c');
      for (let i = 0; i < 4; i++) { const x = (i * 24 + S.t * 5) % 96 - 48; c.beginPath(); c.ellipse(x, [-7, 6, -2, 9][i], 9, [7, 6, 10, 5][i], 0.4, 0, TAU); c.fill(); }
      c.restore(); c.beginPath(); c.arc(0, -40, 20, 0, TAU); propEdge(c); dot(c, -8, -49, 3.4, 'rgba(255,255,255,.65)');
    },
    c => { // 地図の かけじく
      line(c, -12, 0, 0, -70, propCol('#8a5327'), 3); line(c, 12, 0, 0, -70, propCol('#8a5327'), 3); propBox(c, -20, -64, 40, 44, 1, '#fbf3df');
      c.save(); c.beginPath(); c.rect(-18, -60, 36, 38); c.clip(); box(c, -18, -60, 36, 38, propCol('#b9d9a6')); c.strokeStyle = propCol('#7cb8d6'); c.lineWidth = 5; c.beginPath(); c.moveTo(-20, -30); c.quadraticCurveTo(-4, -46, 4, -34); c.quadraticCurveTo(11, -26, 21, -40); c.stroke(); c.restore();
      propPoly(c, [[-13, -44], [-6, -56], [1, -44]], '#b98f66'); line(c, 7, -54, 13, -48, propCol('#d2452f'), 2.4); line(c, 13, -54, 7, -48, propCol('#d2452f'), 2.4);
      propBox(c, -22, -67, 44, 5, 2, '#a8673c'); propBox(c, -22, -22, 44, 5, 2, '#a8673c');
    }
  ],
  学活: [
    c => { // ランドセル
      c.strokeStyle = propCol('#9c3a30'); c.lineWidth = 3.5; c.beginPath(); c.arc(0, -48, 6, Math.PI, TAU); c.stroke();
      propBox(c, -23, -26, 8, 20, 3, '#b94c40'); propBox(c, 15, -26, 8, 20, 3, '#b94c40'); propBox(c, -18, -48, 36, 48, 8, '#c9574a'); propBox(c, -18, -48, 36, 32, 8, '#db6b5c');
      for (const d of [-1, 1]) line(c, d * 9, -22, d * 9, -9, propCol('#9c3a30'), 3); dot(c, 0, -13, 3.2, propCol('#f0c65a'));
    },
    c => { // たこ：風の むきに ながれる（main.js の tower と drawFlag の sin に あわせる）
      const f = S.st === 'play' && hasGim('wind') ? clamp(Math.sin(S.t * 0.8) * 1.6, -1, 1) : Math.sin(S.t * 0.7) * 0.3, x = f * 10, y = -70 + Math.sin(S.t * 2.3) * 3;
      line(c, -4, 0, 4, 0, propCol('#8a5327'), 4); c.strokeStyle = 'rgba(255,253,243,.85)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-x * 0.4, -34, x, y); c.stroke();
      c.translate(x, y); c.rotate(f * 0.35); c.strokeStyle = propCol('#d86656'); c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 17); c.quadraticCurveTo(-7 + f * 5, 26, Math.sin(S.t * 5) * 4 + f * 7, 34); c.stroke();
      propPoly(c, [[0, -17], [11, -2], [0, 17], [-11, -2]], '#fbf1da'); propPoly(c, [[0, -17], [11, -2], [0, -2]], '#d86656'); propPoly(c, [[0, 17], [-11, -2], [0, -2]], '#6f9fc4');
    }
  ]
};
// 放課後の 教科は、近い ものの 道具を かりる。掃除など、ここに ない ときは 出さない
const PROP_AS = { 補習: '国語', 部活: '体育', 委員会: '社会', 追試: '理科', 文化祭の準備: '音楽', 落とし物さがし: '学活' };

function propTick(dt) { // 教科が かわったら、前の 道具が 丘に ひっこんでから、つぎが はえてくる
  const choir = !!S.pd && hasGim('choir') && S.mode !== 'night'; // ふちに 合唱の 生徒が いる 授業では、道具を 出さない。校舎を ゆらしているのが「合唱」だと、すぐ 目に 入るように（メトロノームと 太鼓は、生徒の いない 深夜音楽だけ）
  const s = S.st === 'title' || !S.pd || choir ? '' : S.pd.sub.replace('深夜', ''), want = PROPS[s] ? s : PROP_AS[s] || '';
  if (want === S.propK) { S.propT = Math.min(1, S.propT + dt * 2); return; }
  S.propT = Math.max(0, S.propT - dt * 4); if (S.propT <= 0) S.propK = want;
}
function drawProps(c) { // 空と 丘の すぐ手前。プリンより 奥
  const list = PROPS[S.propK]; if (!list || S.propT <= 0) return;
  const x0 = Math.min(L.vw / 2 - 23, 205); if (x0 < 150) return; // 横が せまくて、プリンの うしろに かくれてしまう ときは 出さない
  const z = S.propT + (CALM ? 0 : Math.sin(S.propT * Math.PI) * 0.18); // 地面から にょきっと のびる
  S.propF = lerp(S.propF || 0, S.st === 'play' && S.slipT > 0 ? 1 : 0, 0.18); // 「つるっ」を 読んでいる あいだは、道具を うすくして 目を ひかない
  list.forEach((f, i) => {
    const x = (i ? 1 : -1) * x0; c.save(); c.globalAlpha = 1 - 0.6 * S.propF; c.translate(x, hillB(x) + 14);
    c.fillStyle = 'rgba(28,62,44,.22)'; c.beginPath(); c.ellipse(0, 1, 23, 5, 0, 0, TAU); c.fill();
    c.scale(1, z); c.lineCap = 'round'; c.lineJoin = 'round'; f(c); c.restore();
  });
}
