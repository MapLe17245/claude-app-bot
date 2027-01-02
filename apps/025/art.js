/* 絵：外の世界と、自分の姿。よこ幅は常に400、たては H */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const EV = { id: '', t: 0 }; // いま起きている「大さわぎ」（toy.js が書きこむ）
  const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic","Meiryo",sans-serif';

  function fr(n) { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  function circ(c, x, y, r, col) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = col; c.fill(); }
  function ell(c, x, y, rx, ry, col, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, TAU); c.fillStyle = col; c.fill();
  }
  function box(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function rr(c, x, y, w, h, r, col) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath(); c.fillStyle = col; c.fill();
  }
  function poly(c, p, col) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath(); c.fillStyle = col; c.fill();
  }
  function line(c, p, col, w) {
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function arc(c, x, y, r, a, b, col, w) {
    c.beginPath(); c.arc(x, y, r, a, b); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
  }
  function txt(c, s, x, y, size, col) {
    c.font = 'bold ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function grad(c, H, stops) {
    const g = c.createLinearGradient(0, 0, 0, H);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    c.fillStyle = g; c.fillRect(-20, -20, 440, H + 40);
  }

  /* ---------- 自分の姿（足もとが原点、高さ約100） ---------- */
  function face(c, x, y, s, t, col) {
    const blink = (t % 3.1) < 0.12;
    const k = col || '#2b1a14';
    [-1, 1].forEach(function (d) {
      if (blink) line(c, [x + d * 11 * s - 4 * s, y, x + d * 11 * s + 4 * s, y], k, 2.2 * s);
      else {
        ell(c, x + d * 11 * s, y, 4 * s, 5.2 * s, k);
        circ(c, x + d * 11 * s + 1.3 * s, y - 1.8 * s, 1.5 * s, '#fff');
      }
      ell(c, x + d * 19 * s, y + 8 * s, 4.5 * s, 2.8 * s, 'rgba(255,110,110,.45)');
    });
    arc(c, x, y + 5 * s, 4.5 * s, 0.2, Math.PI - 0.2, k, 2 * s);
  }
  function legs(c, x, h, col) {
    line(c, [x - 12, -h, x - 12, -2, x - 18, -2], col, 4.5);
    line(c, [x + 12, -h, x + 12, -2, x + 18, -2], col, 4.5);
  }

  const SELVES = [
    { id: 'hiyoko', name: 'ひよこ', say: 'ピ…ピヨで合ってる？', dream: 'ふつうに、にわとり',
      cry: ['triangle', [[1900, 2600, 0.1], [2500, 1800, 0.16]]],
      d: function (c, t) {
        legs(c, 0, 12, '#f08a24');
        ell(c, 0, -42, 40, 34, '#ffd93b'); circ(c, 0, -70, 28, '#ffe25e');
        const f = Math.sin(t * 9) * 0.25;
        ell(c, -38, -44, 9, 18, '#f7c41f', 0.5 + f); ell(c, 38, -44, 9, 18, '#f7c41f', -0.5 - f);
        line(c, [-3, -97, -7, -106], '#f7c41f', 3); line(c, [2, -98, 5, -108], '#f7c41f', 3);
        face(c, 0, -74, 0.95, t); poly(c, [-8, -66, 8, -66, 0, -55], '#f08a24');
      } },
    { id: 'kairan', name: '回覧板', say: 'つぎ、おとなりへ', dream: '1日で町を一周する',
      cry: ['square', [[500, 480, 0.09], [700, 690, 0.09], [500, 480, 0.14]]],
      d: function (c, t) {
        legs(c, 0, 14, '#3b5a46');
        rr(c, -36, -98, 72, 88, 6, '#3f8f68'); box(c, -29, -84, 58, 68, '#fffdf2');
        rr(c, -17, -106, 34, 16, 4, '#b9c2c9'); circ(c, 0, -102, 4, '#6d7880');
        for (let i = 0; i < 3; i++) line(c, [-22, -36 + i * 7, 22 - i * 7, -36 + i * 7], '#c9c6b8', 2);
        face(c, 0, -62, 1, t);
      } },
    { id: 'cone', name: '三角コーン', say: 'ここから先、通れません', dream: 'だれかを通してあげる',
      cry: ['sawtooth', [[220, 215, 0.14], [220, 330, 0.2]]],
      d: function (c, t) {
        rr(c, -44, -12, 88, 12, 4, '#d94d17');
        poly(c, [-8, -106, 8, -106, 34, -12, -34, -12], '#ff6a26');
        poly(c, [-14, -84, 14, -84, 18.5, -68, -18.5, -68], '#fff');
        poly(c, [-27, -36, 27, -36, 31, -22, -31, -22], '#fff');
        face(c, 0, -53, 0.8, t);
      } },
    { id: 'kyusu', name: 'きゅうす', say: 'あつっ。自分があつい', dream: '毎回、茶柱を立てる',
      cry: ['sine', [[900, 1500, 0.22], [1500, 1650, 0.25]]],
      d: function (c, t) {
        poly(c, [-30, -50, -66, -76, -60, -84, -24, -66], '#7c4029');
        line(c, [32, -42, 62, -58], '#6b3421', 12);
        ell(c, 0, -38, 44, 36, '#9a5234'); ell(c, 0, -70, 27, 9, '#7c4029'); circ(c, 0, -82, 7, '#6b3421');
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.7 + i / 3) % 1;
          circ(c, -66 - k * 8, -86 - k * 28, 4 + k * 6, 'rgba(255,255,255,' + (0.5 * (1 - k)) + ')');
        }
        face(c, 0, -42, 1.1, t, '#26100a');
      } },
    { id: 'haniwa', name: 'はにわ', say: '…あと1500年、寝る', dream: '大事に掘りおこされる',
      cry: ['sine', [[300, 290, 0.2], [380, 250, 0.45]]],
      d: function (c, t) {
        rr(c, -24, -62, 48, 62, 8, '#c98a55'); ell(c, 0, -76, 27, 30, '#d89a63');
        const a = Math.sin(t * 3) * 6;
        line(c, [-22, -48, -42, -58 - a, -44, -78 - a], '#c98a55', 11);
        line(c, [22, -48, 42, -38 + a, 40, -20 + a], '#c98a55', 11);
        ell(c, -10, -80, 5, 6.5, '#3a1d0e'); ell(c, 10, -80, 5, 6.5, '#3a1d0e'); ell(c, 0, -63, 5, 6, '#3a1d0e');
        line(c, [-22, -20, 22, -20], '#a86d3c', 4); line(c, [-22, -28, 22, -28], '#a86d3c', 2);
      } },
    { id: 'daikon', name: '大根', say: '土のほうじゃないの！？', dream: 'おでんの主役',
      cry: ['triangle', [[260, 520, 0.12], [520, 480, 0.2]]],
      d: function (c, t) {
        const s = Math.sin(t * 4) * 4;
        ell(c, -14 + s, -100, 7, 20, '#4fa63a', -0.6); ell(c, 14 + s, -100, 7, 20, '#4fa63a', 0.6); ell(c, s, -104, 7, 22, '#66bf4b');
        c.beginPath(); c.moveTo(-28, -76); c.quadraticCurveTo(0, -98, 28, -76);
        c.quadraticCurveTo(34, -36, 6, -4); c.quadraticCurveTo(0, 2, -6, -4); c.quadraticCurveTo(-34, -36, -28, -76);
        c.fillStyle = '#fbfbf3'; c.fill();
        ell(c, 0, -82, 24, 7, '#d6ecb8');
        line(c, [-24, -36, -14, -35], '#dcdccb', 2); line(c, [12, -26, 21, -27], '#dcdccb', 2);
        face(c, 0, -60, 1, t);
      } },
    { id: 'chikuwa', name: 'ちくわ', say: 'むこうがよく見えるよ', dream: '望遠鏡に転職',
      cry: ['sine', [[420, 800, 0.28], [800, 420, 0.28]]],
      d: function (c, t) {
        legs(c, 0, 12, '#b57a3c');
        rr(c, -25, -96, 50, 86, 12, '#f6e4c0'); rr(c, -25, -80, 50, 52, 8, '#cf8f48');
        for (let i = 0; i < 5; i++) ell(c, -16 + fr(i) * 32, -76 + fr(i + 9) * 42, 6, 3, '#a9682c');
        ell(c, 0, -96, 25, 9, '#fbeed2'); ell(c, 0, -96, 11, 4, '#5c3a1c');
        face(c, 0, -56, 1, t);
      } },
    { id: 'clock', name: '目ざまし時計', say: 'おはようございます！！', dream: '一度でいいから寝坊',
      cry: ['square', [[1400, 1400, 0.06], [1750, 1750, 0.06], [1400, 1400, 0.06], [1750, 1750, 0.06], [1400, 1400, 0.1]]],
      d: function (c, t) {
        const s = Math.sin(t * 40) * ((t % 2) < 0.5 ? 2 : 0);
        // 四角い胴に、ベルは1つ
        line(c, [-26, -10, -32, -1], '#37507a', 6); line(c, [26, -10, 32, -1], '#37507a', 6);
        line(c, [-15, -84, -15, -106, 15, -106, 15, -84], '#37507a', 4.5); ell(c, s, -89, 13, 9, '#ffcf45');
        rr(c, -42, -88, 84, 80, 15, '#4b78c4'); circ(c, 0, -46, 33, '#fffef6');
        for (let i = 0; i < 12; i++) circ(c, Math.sin(i / 12 * TAU) * 28, -46 - Math.cos(i / 12 * TAU) * 28, 1.5, '#9ab');
        line(c, [0, -46, 0, -68], '#d35', 2.5); line(c, [0, -46, Math.sin(t) * 14, -46 - Math.cos(t) * 14], '#445', 3);
        face(c, 0, -46, 0.85, t);
      } },
    { id: 'tamago', name: 'たまご（また）', say: '…もう1回やるの？', dream: '今度こそ中身になる',
      cry: ['sine', [[600, 400, 0.14], [400, 700, 0.2]]],
      d: function (c, t) {
        c.save(); c.rotate(Math.sin(t * 2.4) * 0.07);
        c.beginPath(); c.moveTo(0, -104); c.bezierCurveTo(32, -104, 42, -58, 42, -40);
        c.bezierCurveTo(42, -12, 24, 0, 0, 0); c.bezierCurveTo(-24, 0, -42, -12, -42, -40);
        c.bezierCurveTo(-42, -58, -32, -104, 0, -104); c.fillStyle = '#fff3df'; c.fill();
        ell(c, -17, -72, 6, 13, 'rgba(255,255,255,.9)', 0.4);
        face(c, 0, -46, 1.15, t); c.restore();
      } },
    { id: 'taiyo', name: 'ちいさい太陽', say: 'まぶしくて、ごめんね', dream: '夜ふかし',
      cry: ['triangle', [[523, 530, 0.12], [659, 665, 0.12], [784, 1046, 0.35]]],
      d: function (c, t) {
        const g = c.createRadialGradient(0, -52, 20, 0, -52, 75);
        g.addColorStop(0, 'rgba(255,220,90,.7)'); g.addColorStop(1, 'rgba(255,180,40,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, -52, 75, 0, TAU); c.fill();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * TAU + t * 0.5, a1 = a - 0.16, a2 = a + 0.16, r = 51 + (i % 2) * 5;
          poly(c, [Math.cos(a1) * 36, -52 + Math.sin(a1) * 36, Math.cos(a) * r, -52 + Math.sin(a) * r, Math.cos(a2) * 36, -52 + Math.sin(a2) * 36], '#ff9a1f');
        }
        circ(c, 0, -52, 35, '#ffc62e'); face(c, 0, -54, 1.15, t);
      } },
    { id: 'kotatsu', name: 'こたつ', say: '…入ってく？', dream: '夏にも会いたがられる',
      cry: ['sine', [[240, 260, 0.3], [300, 220, 0.4]]],
      d: function (c, t) {
        poly(c, [-40, -62, 40, -62, 60, 0, -60, 0], '#c9404a');
        for (let i = 0; i < 4; i++) line(c, [-26 + i * 17, -60, -39 + i * 26, -2], 'rgba(255,230,190,.5)', 3);
        line(c, [-52, -24, 52, -24], 'rgba(255,230,190,.5)', 3);
        rr(c, -52, -72, 104, 13, 4, '#a9713f');
        ell(c, -14, -81, 12, 10, '#ff9d2e'); ell(c, -14, -91, 4, 2, '#4f9a3b'); // みかんと、湯のみ
        rr(c, 12, -88, 17, 17, 4, '#5f8fa8'); box(c, 12, -81, 17, 3, '#e9f3f6');
        face(c, 0, -42, 1.15, t);
      } },
    { id: 'post', name: 'ポスト', say: '手紙、食べていい？', dream: '自分あての手紙',
      cry: ['triangle', [[330, 300, 0.1], [200, 190, 0.22]]],
      d: function (c, t) {
        rr(c, -33, -9, 66, 9, 3, '#8f1f1f'); rr(c, -27, -88, 54, 82, 5, '#dc3a32');
        ell(c, 0, -88, 33, 13, '#c22c26'); circ(c, 0, -102, 5, '#c22c26');
        rr(c, -18, -72, 36, 7, 3, '#3a0c0c');
        const k = Math.max(0, Math.sin(t * 2)) * 8; rr(c, -11, -78 - k, 22, 11, 1, '#fff');
        box(c, -27, -71, 9, 4, '#dc3a32'); box(c, 18, -71, 9, 4, '#dc3a32');
        face(c, 0, -46, 1, t); rr(c, -13, -28, 26, 14, 2, '#fbe9d5');
      } },
    { id: 'kyoryu', name: '小さい恐竜', say: 'がお。…声、ちいさっ', dream: '今度こそ、長生き',
      cry: ['sawtooth', [[180, 320, 0.16], [320, 130, 0.38]]],
      d: function (c, t) {
        const s = Math.sin(t * 4) * 6;
        poly(c, [18, -44, 70, -20 + s, 20, -8], '#4c9aa0'); legs(c, 0, 12, '#3b7f86');
        for (let i = 0; i < 3; i++) poly(c, [-22 + i * 15, -90 - (i === 1 ? 6 : 0), -14 + i * 15, -111 - (i === 1 ? 4 : 0), -6 + i * 15, -90 - (i === 1 ? 6 : 0)], '#ff9d4a');
        ell(c, 0, -38, 33, 31, '#5fb3b8'); ell(c, 0, -34, 20, 23, '#eaf4c8'); ell(c, 0, -74, 34, 25, '#6cc1c5');
        line(c, [-27, -46, -37, -38 + s * 0.5], '#4c9aa0', 7); line(c, [27, -46, 37, -38 - s * 0.5], '#4c9aa0', 7);
        face(c, 0, -76, 1.05, t); poly(c, [-9, -65, -4, -65, -6.5, -59], '#fff'); poly(c, [4, -65, 9, -65, 6.5, -59], '#fff');
      } },
    { id: 'sentaku', name: '洗濯機', say: 'ポケット、空にした？', dream: '靴下を、両方かえす',
      cry: ['triangle', [[140, 200, 0.2], [200, 140, 0.2], [140, 230, 0.2], [880, 880, 0.16]]],
      d: function (c, t) {
        const s = Math.sin(t * 30) * 0.8;
        rr(c, -32, -8, 16, 8, 2, '#73838e'); rr(c, 16, -8, 16, 8, 2, '#73838e');
        rr(c, -39 + s, -100, 78, 94, 8, '#f2f6f8'); rr(c, -39 + s, -100, 78, 18, 8, '#c3d2db');
        circ(c, 25 + s, -91, 5, '#ff8b5c'); circ(c, 11 + s, -91, 3.5, '#5fb36a'); rr(c, -31 + s, -95, 27, 8, 2, '#4a5a66');
        circ(c, s, -45, 31, '#9db0bc'); circ(c, s, -45, 26, '#7ccdf0');
        c.save(); c.translate(s, -45); c.rotate(t * 2.4);
        ell(c, 11, -11, 13, 6, '#ff9db0', 0.7); ell(c, -12, 9, 12, 6, '#ffe08a', 0.9); ell(c, 9, 14, 8, 5, '#fff', -0.5); c.restore();
        face(c, s, -47, 1, t);
      } },
    { id: 'purin', name: 'プリン', say: 'ゆらさないで。ゆれるから', dream: 'スプーンと和解する',
      cry: ['sine', [[500, 700, 0.1], [700, 480, 0.1], [480, 640, 0.1], [640, 520, 0.2]]],
      d: function (c, t) {
        ell(c, 0, -5, 58, 9, '#dfe8ee'); ell(c, 0, -7, 48, 6, '#c3d0d9');
        c.save(); c.transform(1, 0, Math.sin(t * 7) * 0.07, 1, 0, 0);
        poly(c, [-29, -84, 29, -84, 43, -9, -43, -9], '#ffd866'); ell(c, 0, -9, 43, 6, '#ffd866');
        poly(c, [-29, -84, 29, -84, 32, -68, 20, -61, 9, -69, -5, -60, -18, -68, -32, -65], '#8a4a1c'); ell(c, 0, -84, 29, 8, '#a55c26');
        face(c, 0, -40, 1.15, t); c.restore();
      } },
    { id: 'denkyu', name: '電球', say: 'ひらめいた！ …忘れた', dream: 'だれかの頭の上で光る',
      cry: ['triangle', [[880, 880, 0.07], [1320, 1320, 0.3]]],
      d: function (c, t) {
        const on = (t % 2.6) > 0.18, g = c.createRadialGradient(0, -68, 15, 0, -68, 66);
        g.addColorStop(0, on ? 'rgba(255,240,140,.75)' : 'rgba(255,240,140,.1)'); g.addColorStop(1, 'rgba(255,230,100,0)');
        c.fillStyle = g; c.beginPath(); c.arc(0, -68, 66, 0, TAU); c.fill();
        ell(c, 0, -6, 9, 6, '#4b5660'); rr(c, -15, -34, 30, 26, 5, '#aab5bc');
        line(c, [-14, -26, 14, -23], '#7f8c95', 2.5); line(c, [-14, -18, 14, -15], '#7f8c95', 2.5);
        poly(c, [-28, -52, 28, -52, 14, -32, -14, -32], on ? '#fff0a0' : '#dcd6b0'); circ(c, 0, -70, 34, on ? '#fff3a8' : '#e4deba');
        ell(c, -17, -86, 5, 10, 'rgba(255,255,255,.95)', 0.6); face(c, 0, -66, 1, t);
      } },
    { id: 'edamame', name: 'えだまめ', say: 'あ、3人います', dream: '同時に、別の方向へ飛ぶ',
      cry: ['triangle', [[700, 900, 0.08], [880, 1100, 0.08], [1050, 1400, 0.14]]],
      d: function (c, t) {
        line(c, [0, -104, 5, -114], '#4d7d2b', 5);
        rr(c, -21, -106, 42, 104, 21, '#5f9d35');
        [[-85, 18], [-54, 21], [-22, 18]].forEach(function (b, i) {
          const s = Math.max(0, Math.sin(t * 3 - i * 0.9)) * 3;
          circ(c, 0, b[0], b[1] + 5, '#6fb040'); circ(c, 0, b[0] - s * 0.5, b[1] + s * 0.4, '#a5dc62'); face(c, 0, b[0] - 2 - s * 0.5, 0.68, t + i * 0.8);
        });
      } },
    { id: 'ishi', name: 'ただの石', say: '…………', dream: '（返事がない）',
      cry: ['sine', [[95, 60, 0.3]]],
      d: function (c, t) {
        poly(c, [-44, -2, -54, -26, -36, -58, 4, -70, 40, -52, 54, -20, 44, -2], '#9a9da3');
        poly(c, [-36, -58, 4, -70, 40, -52, 8, -46], '#b9bcc2'); poly(c, [54, -20, 44, -2, -4, -2, 16, -20], '#7f828a');
        line(c, [-30, -24, -20, -30, -16, -22], '#85888f', 2); circ(c, 28, -36, 2.5, '#85888f');
        if (t % 5 < 0.8) face(c, -4, -34, 1, 1); // たまに、起きる
      } }
  ];

  /* ---------- 外の世界 ---------- */
  function person(c, x, y, r, o, t, born) {
    const happy = born >= 0;
    const by = y + Math.sin(t * (happy ? 9 : 2) + x) * (happy ? 4 : 1.5);
    if (o.body) { rr(c, x - r * 1.35, by + r * 0.75, r * 2.7, r * 3, r * 0.9, o.body); }
    circ(c, x, by, r, o.skin || '#f3c9a0');
    c.beginPath(); c.arc(x, by - r * 0.08, r * 1.03, Math.PI * 1.02, Math.PI * 1.98); c.fillStyle = o.hair || '#3b2a24'; c.fill();
    const k = '#33211b';
    [-1, 1].forEach(function (d) {
      if (happy) arc(c, x + d * r * 0.38, by + r * 0.2, r * 0.15, Math.PI, TAU, k, r * 0.08);
      else circ(c, x + d * r * 0.38, by + r * 0.14, r * 0.1, k);
    });
    if (happy) { c.beginPath(); c.arc(x, by + r * 0.42, r * 0.25, 0, Math.PI); c.fillStyle = '#a33'; c.fill(); }
    else line(c, [x - r * 0.12, by + r * 0.5, x + r * 0.12, by + r * 0.5], k, r * 0.07);
    if (happy && o.clap) {
      const a = Math.abs(Math.sin(t * 13 + x)) * r * 0.5;
      circ(c, x - a - r * 0.18, by + r * 1.35, r * 0.27, o.skin || '#f3c9a0'); circ(c, x + a + r * 0.18, by + r * 1.35, r * 0.27, o.skin || '#f3c9a0');
    }
    return by;
  }
  // ふわっとした湯気（1回だけ描いて使いまわす）
  const puff = (function () {
    const k = document.createElement('canvas'); k.width = k.height = 64;
    const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return k;
  })();
  function steam(c, x, y, n, t, h, size) {
    c.save();
    for (let i = 0; i < n; i++) {
      const k = (t * 0.22 + i / n + fr(i) * 0.1) % 1, r = size * (0.8 + k * 1.6);
      c.globalAlpha = 0.5 * Math.sin(k * Math.PI);
      c.drawImage(puff, x + Math.sin(k * 5 + i * 2) * 18 + (fr(i + 3) - 0.5) * 50 - r, y - k * h - r, r * 2, r * 2);
    }
    c.restore();
  }
  function eggGuy(c, x, y, s, t, born, col) {
    const j = born >= 0 ? Math.abs(Math.sin(t * 7 + x)) * 12 : 0;
    c.save(); c.translate(x, y - j); c.scale(s, s); c.rotate(Math.sin(t * (born >= 0 ? 7 : 1.6) + x) * 0.06);
    c.beginPath(); c.moveTo(0, -104); c.bezierCurveTo(32, -104, 42, -58, 42, -40);
    c.bezierCurveTo(42, -12, 24, 0, 0, 0); c.bezierCurveTo(-24, 0, -42, -12, -42, -40);
    c.bezierCurveTo(-42, -58, -32, -104, 0, -104); c.fillStyle = col; c.fill();
    ell(c, -18, -74, 6, 13, 'rgba(255,255,255,.8)', 0.4); face(c, 0, -46, 1.1, t + x); c.restore();
  }

  const WORLDS = [
    { id: 'hanabi', name: '花火大会のどまんなか', light: '#ffd27a', pitch: 210, step: 1, noise: [500, 0.5, 0.05],
      lines: ['つぎの玉、まだかな', 'この玉、なんか動いてない？', 'せーの、で言うよ'],
      born: 'たーまごー！！',
      amb: function (s, i) {
        s.noise({ f: 220, f2: 60, q: 0.7, type: 'lowpass', d: 0.9, g: 0.9, bus: 'w' });
        s.tone({ f: 95, f2: 38, d: 0.5, g: 0.6, bus: 'w' });
        s.noise({ f: 5200, q: 0.8, d: 0.7, g: 0.08, at: 0.25, bus: 'w' });
        if (i % 2) s.tone({ f: 700, f2: 1700, d: 0.7, g: 0.035, at: 0.2, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#0c1038'], [0.55, '#2a2260'], [0.75, '#5a3468'], [1, '#1a1030']]);
        for (let i = 0; i < 40; i++) circ(c, fr(i) * 400, fr(i + 50) * H * 0.5, 0.8 + fr(i + 90), 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(t * 2 + i)) + ')');
        poly(c, [-10, H * 0.66, 70, H * 0.54, 150, H * 0.62, 250, H * 0.52, 340, H * 0.61, 410, H * 0.55, 410, H * 0.76, -10, H * 0.76], '#171338');
        c.save(); c.globalCompositeOperation = 'lighter';
        const cols = ['#ff6a5c', '#ffd34d', '#67e0ff', '#ff8be0', '#8dff8a', '#ffb050'];
        for (let k = 0; k < 4; k++) {
          const tt = t - k + 1 + 40, cyc = Math.floor(tt / 4), p = tt - cyc * 4, sd = cyc * 7 + k * 13;
          const x = 60 + fr(sd) * 280, y = H * (0.12 + fr(sd + 1) * 0.28), col = cols[Math.floor(fr(sd + 2) * 6)], col2 = cols[Math.floor(fr(sd + 4) * 6)];
          if (p < 1) { const yy = H * 0.68 + (y - H * 0.68) * (1 - (1 - p) * (1 - p)); line(c, [x, yy + 16, x, yy], '#ffe2a0', 2.5); }
          else if (p < 3) {
            const q = (p - 1) / 2, e = 1 - Math.pow(1 - q, 3), R = 75 + fr(sd + 3) * 55;
            c.globalAlpha = Math.max(0, 1 - q * q);
            if (q < 0.15) circ(c, x, y, 60 * (1 - q / 0.15), 'rgba(255,255,240,.7)');
            for (let r = 0; r < 3; r++) {
              const n = 10 + r * 6, rad = R * e * (0.4 + r * 0.3);
              for (let j = 0; j < n; j++) {
                const a = j / n * TAU + r, px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad + q * q * 42;
                circ(c, px, py, 2.9 - q * 1.5, r === 1 ? col2 : col);
              }
            }
            c.globalAlpha = 1;
          }
        }
        c.restore();
        box(c, -20, H * 0.74, 440, H * 0.3, '#241a3c');
        for (let i = 0; i < 16; i++) { const x = fr(i + 5) * 400, y = H * (0.66 + fr(i + 7) * 0.07); circ(c, x, y + (born >= 0 ? -Math.abs(Math.sin(t * 7 + i)) * 9 : 0), 12 + fr(i) * 5, '#120d26'); }
        line(c, [-10, H * 0.05, 100, H * 0.085, 200, H * 0.095, 300, H * 0.085, 410, H * 0.05], '#3a2c50', 2);
        for (let i = 0; i < 5; i++) {
          const x = 40 + i * 80, y = H * (0.1 - Math.abs(i - 2) * 0.008) + 8;
          ell(c, x, y + 8, 15, 19, i % 2 ? '#fff0d0' : '#ff5a45'); box(c, x - 8, y - 13, 16, 4, '#2a1a1a'); box(c, x - 8, y + 25, 16, 4, '#2a1a1a');
        }
      } },
    { id: 'sento', name: '銭湯の、いちばん湯', light: '#fff0c8', pitch: 130, step: 1.1, noise: [900, 0.4, 0.05],
      lines: ['いい湯だねえ', '温泉たまごには、まだ早いか', 'お、産湯の出番かい'],
      born: '産湯なら、わいてるよ！',
      amb: function (s, i) {
        if (i % 4 === 1) { s.tone({ f: 520, f2: 500, d: 0.5, g: 0.4, type: 'triangle', bus: 'w' }); s.noise({ f: 900, q: 6, d: 0.12, g: 0.5, bus: 'w' }); }
        s.tone({ f: 900 + Math.random() * 500, f2: 1700, d: 0.07, g: 0.12, at: Math.random() * 0.8, bus: 'w' });
        if (i % 3 === 0) s.noise({ f: 700, f2: 1500, q: 0.6, d: 0.8, g: 0.13, a: 0.2, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#fdf6e4'], [1, '#d9efee']]);
        const wy = H * 0.07, wh = H * 0.31;
        c.save(); c.beginPath(); c.rect(0, wy, 400, wh); c.clip();
        box(c, 0, wy, 400, wh, '#7cc8f0');
        ell(c, 70, wy + wh * 0.25, 40, 9, '#fff'); ell(c, 330, wy + wh * 0.18, 50, 10, '#fff'); circ(c, 335, wy + wh * 0.42, 15, '#ff7b5a');
        poly(c, [20, wy + wh * 0.78, 170, wy + wh * 0.14, 212, wy + wh * 0.14, 370, wy + wh * 0.78], '#3c74b8');
        poly(c, [133, wy + wh * 0.3, 170, wy + wh * 0.14, 212, wy + wh * 0.14, 250, wy + wh * 0.3, 228, wy + wh * 0.38, 210, wy + wh * 0.29, 190, wy + wh * 0.41, 170, wy + wh * 0.29, 152, wy + wh * 0.37], '#fff');
        box(c, 0, wy + wh * 0.74, 400, wh * 0.3, '#2f8fb5');
        for (let i = 0; i < 9; i++) line(c, [i * 48 + 5, wy + wh * (0.82 + (i % 2) * 0.08), i * 48 + 28, wy + wh * (0.82 + (i % 2) * 0.08)], '#a8e0ee', 2.5);
        line(c, [30, wy + wh, 42, wy + wh * 0.5], '#6a4326', 8); ell(c, 44, wy + wh * 0.5, 38, 11, '#2f7a3e'); ell(c, 24, wy + wh * 0.62, 30, 10, '#3a8c49');
        c.restore();
        c.strokeStyle = 'rgba(120,170,175,.35)'; c.lineWidth = 1; c.beginPath();
        for (let y = H * 0.38; y < H * 0.52; y += 20) { c.moveTo(0, y); c.lineTo(400, y); }
        for (let x = 0; x <= 400; x += 20) { c.moveTo(x, H * 0.38); c.lineTo(x, H * 0.52); } c.stroke();
        const ys = H * 0.47;
        [[75, '#f3c9a0', '#8a8a8a'], [200, '#eab98c', '#d8d8d8'], [325, '#f6d2ae', '#3b2a24']].forEach(function (p, i) {
          const y = person(c, p[0], ys + (i === 1 ? -8 : 4), 33, { skin: p[1], hair: p[2] }, t, born);
          rr(c, p[0] - 21, y - 47, 42, 15, 5, '#fff'); line(c, [p[0] - 12, y - 40, p[0] + 12, y - 40], '#7ab6e8', 2);
        });
        for (let j = 0; j < 3; j++) {
          c.beginPath(); c.moveTo(-10, H + 20);
          for (let x = -10; x <= 410; x += 20) c.lineTo(x, H * (0.52 + j * 0.06) + Math.sin(x * 0.03 + t * (1.2 + j * 0.3) + j * 2) * 5);
          c.lineTo(410, H + 20); c.closePath(); c.fillStyle = ['#8fdcd8', '#74cfcc', '#5cc0c0'][j]; c.fill();
        }
        const bx = 330 + Math.sin(t * 0.7) * 10, byy = H * 0.57 + Math.sin(t * 1.6) * 4;
        poly(c, [bx - 24, byy - 16, bx + 24, byy - 16, bx + 19, byy + 12, bx - 19, byy + 12], '#ffcf3e'); ell(c, bx, byy - 16, 24, 6, '#d99f1c');
        steam(c, 100, H * 0.55, 7, t, H * 0.4, 30); steam(c, 300, H * 0.55, 7, t + 3, H * 0.4, 30);
      } },
    { id: 'kaigi', name: '大事な会議の、机の上', light: '#eaf6ff', pitch: 115, step: 0.5, noise: [250, 0.5, 0.05],
      lines: ['では議題1、この卵について', '割れてから考えませんか', '資料の3ページ、全部たまごです'],
      born: '全会一致で、おめでとう！',
      amb: function (s, i) {
        s.noise({ f: i % 2 ? 3000 : 2400, q: 8, d: 0.03, g: 0.35, bus: 'w' });
        if (i % 9 === 4) s.noise({ f: 1800, q: 0.7, d: 0.25, g: 0.12, a: 0.08, bus: 'w' });
        if (i % 14 === 9) s.tone({ f: 180, f2: 140, d: 0.25, g: 0.2, type: 'triangle', bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#dfe7ec'], [0.5, '#c6d2d9'], [1, '#aebcc4']]);
        box(c, 0, H * 0.05, 88, H * 0.27, '#9fd4f5'); box(c, 312, H * 0.05, 88, H * 0.27, '#9fd4f5');
        for (let i = 0; i < 4; i++) { box(c, 4 + i * 21, H * (0.32 - 0.05 - fr(i) * 0.1), 17, H * (0.05 + fr(i) * 0.1), '#7c98ab'); box(c, 316 + i * 21, H * (0.27 - fr(i + 5) * 0.1), 17, H * (0.05 + fr(i + 5) * 0.1), '#7c98ab'); }
        rr(c, 98, H * 0.06, 204, H * 0.2, 5, '#8b979e'); rr(c, 103, H * 0.06 + 5, 194, H * 0.2 - 10, 3, '#fff');
        txt(c, '本日の議題', 200, H * 0.105, 15, '#456'); txt(c, born >= 0 ? '祝・誕生' : 'この卵について', 200, H * 0.155, born >= 0 ? 30 : 22, born >= 0 ? '#d8352a' : '#223');
        line(c, [130, H * 0.2, 165, H * 0.215, 200, H * 0.19, 235, H * 0.21, 270, H * 0.18], '#3a7bd0', 3);
        const o = [['#f3c9a0', '#3b2a24', '#2e3f5e'], ['#eab98c', '#777', '#4a4a52'], ['#f6d2ae', '#6a4326', '#5e2e40'], ['#d9a070', '#222', '#2e5448']];
        o.forEach(function (q, i) {
          const x = 55 + i * 97, y = H * 0.38 + (i % 2) * 8;
          person(c, x, y, 32, { skin: q[0], hair: q[1], body: q[2], clap: true }, t, born);
          if (born < 0) { poly(c, [x - 9, y + 27, x + 9, y + 27, x, y + 54], '#fff'); poly(c, [x - 4, y + 29, x + 4, y + 29, x + 5, y + 56, x, y + 62, x - 5, y + 56], ['#d44', '#48c', '#da3', '#7a5'][i]); }
        });
        poly(c, [-10, H * 0.5, 410, H * 0.5, 470, H + 20, -70, H + 20], '#9b6b42'); box(c, -10, H * 0.5, 420, 6, '#b98658');
        for (let i = 0; i < 4; i++) { const x = 55 + i * 97; poly(c, [x - 23, H * 0.52, x + 17, H * 0.52, x + 21, H * 0.56, x - 27, H * 0.56], '#fff'); ell(c, x - 3, H * 0.54, 6, 7, '#f2dfc0'); }
        if (born >= 0) for (let i = 0; i < 40; i++) { const k = (born * 0.25 + fr(i)) % 1; box(c, fr(i + 20) * 400 + Math.sin(born * 3 + i) * 12, k * H, 6, 9, ['#ff5d5d', '#ffd03d', '#4cc3ff', '#7ddc6a'][i % 4]); }
      } },
    { id: 'densha', name: '各駅停車の、座席の上', light: '#fff6dc', pitch: 160, step: 0.62, noise: [160, 0.5, 0.35],
      lines: ['つぎは〜、たん…たん…', 'お忘れもの？ …たまご？', 'となり、あいてますか'],
      born: 'つぎは〜、誕生〜、誕生〜',
      amb: function (s, i) {
        if (i % 2 === 0) [0, 0.13].forEach(function (a, j) {
          s.noise({ f: 300 - j * 60, q: 1, type: 'lowpass', d: 0.1, g: 0.8, at: a, bus: 'w' }); s.tone({ f: 110 - j * 20, f2: 55, d: 0.1, g: 0.5, at: a, bus: 'w' });
        });
        if (i % 16 === 11) { s.tone({ f: 880, d: 0.6, g: 0.14, bus: 'w' }); s.tone({ f: 698, d: 0.8, g: 0.14, at: 0.35, bus: 'w' }); }
      },
      draw: function (c, H, t, born) {
        const j = Math.abs(Math.sin(t * 5.07)) > 0.96 ? 1.5 : 0;
        grad(c, H, [[0, '#f4f1e6'], [1, '#d9d4c2']]);
        const wy = H * 0.15, wh = H * 0.23;
        c.save(); c.beginPath(); c.rect(18, wy, 364, wh); c.clip();
        box(c, 0, wy, 400, wh, '#ffb877'); box(c, 0, wy, 400, wh * 0.45, '#ffd9a0'); circ(c, 290, wy + wh * 0.45, 26, '#fff3c4');
        for (let i = 0; i < 9; i++) { const x = ((i * 70 - t * 40) % 630 + 630) % 630 - 90; const h = wh * (0.2 + fr(i) * 0.3); box(c, x, wy + wh - h - 8, 52, h + 20, '#c27a68'); }
        for (let i = 0; i < 7; i++) { const x = ((i * 100 - t * 170) % 700 + 700) % 700 - 110; const h = wh * (0.15 + fr(i + 30) * 0.28); poly(c, [x - 6, wy + wh - h, x + 34, wy + wh - h - 20, x + 74, wy + wh - h], '#5d4155'); box(c, x, wy + wh - h, 68, h, '#7d586a'); box(c, x + 12, wy + wh - h + 9, 12, 12, '#ffe08a'); box(c, x + 42, wy + wh - h + 9, 12, 12, '#ffe08a'); }
        const px = ((-t * 420) % 800 + 800) % 800 - 200; box(c, px, wy, 9, wh, '#3a2c38');
        if (born >= 0 && EV.id === 'densha') { // 大さわぎ：トンネルをぬけると海
          if (EV.t < 2.3) { box(c, 0, wy, 400, wh, '#15131c'); for (let i = 0; i < 4; i++) rr(c, ((i * 160 - t * 900) % 640 + 640) % 640 - 90, wy + wh * 0.3, 74, 8, 4, '#ffd98a'); }
          else {
            box(c, 0, wy, 400, wh, '#8fdcff'); circ(c, 300, wy + wh * 0.28, 22, '#fff6cf'); ell(c, 90 - (EV.t - 2.3) * 8, wy + wh * 0.25, 46, 10, '#fff');
            box(c, 0, wy + wh * 0.5, 400, wh * 0.5, '#1f93cf'); box(c, 0, wy + wh * 0.82, 400, wh * 0.2, '#f0dca4');
            for (let i = 0; i < 22; i++) { const x = ((fr(i) * 460 - t * (20 + fr(i + 3) * 60)) % 460 + 460) % 460 - 30, y = wy + wh * (0.53 + fr(i + 9) * 0.26); line(c, [x, y, x + 12 + fr(i + 5) * 16, y], 'rgba(255,255,255,' + (0.4 + 0.5 * Math.abs(Math.sin(t * 3 + i))) + ')', 2.5); }
            const sx = 330 - (EV.t - 2.3) * 42; poly(c, [sx - 24, wy + wh * 0.55, sx + 24, wy + wh * 0.55, sx + 15, wy + wh * 0.64, sx - 15, wy + wh * 0.64], '#fff'); poly(c, [sx, wy + wh * 0.24, sx, wy + wh * 0.52, sx + 24, wy + wh * 0.52], '#ff7a5c');
            for (let i = 0; i < 3; i++) { const x = 60 + i * 50 + Math.sin(t + i) * 9, y = wy + wh * (0.34 + i * 0.05), k = Math.sin(t * 7 + i) * 4; line(c, [x - 10, y - k, x, y + 2, x + 10, y - k], '#fff', 2.5); }
          }
        }
        c.restore();
        box(c, 130, wy, 9, wh, '#cfcabb'); box(c, 261, wy, 9, wh, '#cfcabb');
        c.strokeStyle = '#a9a594'; c.lineWidth = 5; c.strokeRect(18, wy, 364, wh);
        rr(c, 75, H * 0.035, 250, 40, 5, '#191a1e'); txt(c, born >= 0 ? 'つぎは　誕生' : 'つぎは　……', 200, H * 0.035 + 21, 21, '#ffb52e');
        box(c, -10, H * 0.105, 420, 5, '#b3b7ba');
        for (let i = 0; i < 6; i++) { const x = 35 + i * 66, a = Math.sin(t * 2.3 + i * 0.25) * 0.14; c.save(); c.translate(x, H * 0.107); c.rotate(a); line(c, [0, 0, 0, 30], '#e7e2d2', 5); arc(c, 0, 42, 12, 0, TAU, '#fff', 5); c.restore(); }
        rr(c, -20, H * 0.43 + j, 440, H * 0.15, 12, '#3d7f62'); rr(c, -20, H * 0.55 + j, 440, H * 0.1, 10, '#4c9976');
        [[62, '#8a8a8a', '#7a5a8c'], [335, '#4a2f22', '#3f6fa8']].forEach(function (p) { person(c, p[0], H * 0.42 + j, 32, { hair: p[1], body: p[2] }, t, born); });
        box(c, -20, H * 0.65, 440, H * 0.4, '#a7a295'); for (let i = 0; i < 5; i++) line(c, [-20 + i * 110, H * 0.66, -70 + i * 135, H], '#98937f', 2);
      } },
    { id: 'tsuki', name: '月のうら側', light: '#dfe8ff', pitch: 420, step: 1.6, noise: [120, 1, 0.06],
      lines: ['地球からの荷物、これ？', 'もちじゃないよね？', 'ここ、空気ないけど…'],
      born: '空気ないけど、だいじょうぶ？',
      amb: function (s, i) {
        const n = [261, 392, 330, 494, 440, 294][i % 6];
        s.tone({ f: n, d: 2.6, g: 0.13, a: 0.7, bus: 'w' }); s.tone({ f: n * 1.503, d: 2.2, g: 0.07, a: 0.8, bus: 'w' });
        if (i % 2) s.tone({ f: 140, f2: 70, d: 0.14, g: 0.45, at: 0.5, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#05060f'], [0.6, '#141a38'], [1, '#1b2040']]);
        for (let i = 0; i < 80; i++) circ(c, fr(i) * 400, fr(i + 100) * H * 0.6, 0.6 + fr(i + 200) * 1.3, 'rgba(255,255,255,' + (0.5 + 0.4 * Math.sin(t * 1.5 + i * 2)) + ')');
        const ex = 285, ey = H * 0.19; circ(c, ex, ey, 74, 'rgba(110,180,255,.15)'); circ(c, ex, ey, 62, '#2f7fe0');
        c.save(); c.beginPath(); c.arc(ex, ey, 62, 0, TAU); c.clip();
        for (let i = 0; i < 6; i++) { const x = ((i * 55 + t * 5) % 220) - 110; ell(c, ex + x, ey - 35 + fr(i) * 75, 22 + fr(i + 2) * 14, 12 + fr(i + 4) * 9, '#4fb267', fr(i)); }
        ell(c, ex - 20, ey - 18, 42, 5, 'rgba(255,255,255,.75)'); ell(c, ex + 24, ey + 22, 36, 4, 'rgba(255,255,255,.75)'); circ(c, ex + 45, ey + 30, 72, 'rgba(0,8,40,.3)'); c.restore();
        c.beginPath(); c.moveTo(-10, H * 0.53); c.quadraticCurveTo(200, H * 0.43, 410, H * 0.53); c.lineTo(410, H + 20); c.lineTo(-10, H + 20); c.fillStyle = '#c9ccd8'; c.fill();
        [[60, 0.6, 38], [330, 0.66, 50], [180, 0.77, 60], [60, 0.88, 45], [340, 0.9, 40], [225, 0.52, 22]].forEach(function (p) { ell(c, p[0], H * p[1], p[2], p[2] * 0.32, '#a3a7b8'); ell(c, p[0], H * p[1] + 4, p[2] * 0.9, p[2] * 0.25, '#b6bac9'); });
        [[85, 1], [225, -1]].forEach(function (p, i) {
          const x = p[0], y = H * 0.48 - (born >= 0 ? Math.abs(Math.sin(t * 3 + i)) * 34 : 0);
          ell(c, x, y - 18, 24, 29, '#fff'); circ(c, x, y - 55, 21, '#fff');
          const e = Math.sin(t * 2 + i) * 0.08; ell(c, x - 9, y - 89, 6, 21, '#fff', -0.12 + e); ell(c, x + 9, y - 89, 6, 21, '#fff', 0.12 + e); ell(c, x - 9, y - 88, 3, 14, '#ffb8c6', -0.12 + e); ell(c, x + 9, y - 88, 3, 14, '#ffb8c6', 0.12 + e);
          circ(c, x - 7, y - 57, 3, '#c23'); circ(c, x + 7, y - 57, 3, '#c23'); ell(c, x, y - 49, 3, 2, '#f8a');
        });
        poly(c, [135, H * 0.455, 175, H * 0.455, 169, H * 0.5, 141, H * 0.5], '#8d6038'); ell(c, 155, H * 0.455, 20, 6, '#fff');
        const m = born >= 0 ? 0 : Math.max(0, Math.sin(t * 3.93)) * 34; line(c, [188, H * 0.45 - m, 155, H * 0.44 - m], '#a87846', 6); rr(c, 145, H * 0.44 - 16 - m, 20, 27, 4, '#bd8a55');
      } },
    { id: 'umi', name: '深めの海の、ひろい砂地', light: '#a8f4ff', pitch: 85, step: 0.8, noise: [300, 0.6, 0.12],
      lines: ['うちの子…じゃない？', 'いや、目もとが似てる', 'えらは？ えらはある？'],
      born: 'うん、もう、うちの子でいい！',
      amb: function (s, i) {
        for (let k = 0; k < 3; k++) { const f = 300 + Math.random() * 500; s.tone({ f: f, f2: f * 2.1, d: 0.09, g: 0.14, at: Math.random() * 0.7, bus: 'w' }); }
        if (i % 7 === 3) s.tone({ f: 170, f2: 95, d: 2, g: 0.25, a: 0.5, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#4fd6e8'], [0.4, '#1e8fc4'], [1, '#0e3f7c']]);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) { const x = 20 + i * 90 + Math.sin(t * 0.5 + i) * 22; poly(c, [x, -10, x + 34, -10, x + 90, H * 0.75, x - 20, H * 0.75], 'rgba(170,240,255,' + (0.07 + 0.04 * Math.sin(t + i * 2)) + ')'); }
        c.restore();
        for (let i = 0; i < 12; i++) { const x = ((t * 34 + i * 26 + fr(i) * 30) % 480) - 40, y = H * 0.1 + fr(i + 9) * 62 + Math.sin(t * 2 + i) * 5; ell(c, x, y, 11, 5, '#ffe27a'); poly(c, [x - 9, y, x - 18, y - 6, x - 18, y + 6], '#ffc94a'); }
        box(c, -20, H * 0.55, 440, H * 0.5, '#d9c48e'); ell(c, 200, H * 0.55, 270, 26, '#d9c48e');
        for (let i = 0; i < 14; i++) ell(c, fr(i + 2) * 400, H * (0.57 + fr(i + 4) * 0.4), 14, 2.5, '#c4ac74');
        [18, 46, 372, 395].forEach(function (x, i) { const p = [x, H * 0.58]; for (let k = 1; k < 8; k++) p.push(x + Math.sin(t * 1.5 + k * 0.7 + i) * k * 2.2, H * 0.58 - k * H * 0.032); line(c, p, i % 2 ? '#2f9a5c' : '#3fb56c', 9); });
        [[118, 1, '#ff8f5a', '#e06a38'], [284, -1, '#8f8be8', '#6a62cc']].forEach(function (f, i) {
          c.save(); c.translate(f[0], H * 0.37 + Math.sin(t * 1.6 + i * 2) * 9); c.scale(f[1], 1); if (born >= 0) c.rotate(Math.sin(t * 8 + i) * 0.12);
          poly(c, [-54, 0, -98, -36 + Math.sin(t * 6) * 8, -98, 36 + Math.sin(t * 6) * 8], f[3]);
          ell(c, 0, 0, 68, 50, f[2]); ell(c, -8, -48, 30, 13, f[3]); ell(c, -14, 12, 19, 11 + Math.sin(t * 5) * 3, f[3], 0.4);
          circ(c, 31, -10, 18, '#fff'); circ(c, 36, -3, 9, '#1b2233'); circ(c, 39, -7, 3, '#fff'); ell(c, 62, 15, 8, born >= 0 ? 10 : 5, '#c44a4a'); c.restore();
        });
        for (let i = 0; i < 12; i++) { const k = (t * 0.16 + fr(i)) % 1; arc(c, fr(i + 30) * 400 + Math.sin(t * 2 + i) * 6, H * (1 - k), 3 + fr(i + 8) * 7, 0, TAU, 'rgba(255,255,255,.55)', 1.6); }
      } },
    { id: 'senpuki', name: '木の上の巣（親は扇風機）', light: '#f2ffd0', pitch: 145, step: 0.45, noise: [420, 0.7, 0.3],
      lines: ['あ゛た゛た゛か゛い゛？', 'ご゛め゛ん゛、風しか出ない', '首ふりで、見守ってるよ'],
      born: 'う゛ま゛れ゛た゛ー！！',
      amb: function (s, i) {
        s.tone({ f: 98, d: 0.42, g: 0.13, type: 'triangle', bus: 'w' });
        if (i % 6 === 2) { const f = 2300 + Math.random() * 700; for (let k = 0; k < 3; k++) s.tone({ f: f, f2: f * 1.25, d: 0.07, g: 0.12, at: k * 0.11, bus: 'w' }); }
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#6fc8f7'], [0.6, '#d4f2e4'], [1, '#a9dc92']]);
        for (let i = 0; i < 4; i++) { const x = ((i * 140 + t * 14) % 560) - 80, y = H * (0.07 + fr(i) * 0.2); ell(c, x, y, 42, 14, '#fff'); circ(c, x - 12, y - 9, 17, '#fff'); circ(c, x + 13, y - 7, 14, '#fff'); }
        line(c, [-20, H * 0.7, 120, H * 0.63, 260, H * 0.65, 420, H * 0.56], '#7b5332', 34); line(c, [300, H * 0.62, 352, H * 0.42, 372, H * 0.3], '#7b5332', 15);
        for (let i = 0; i < 16; i++) { const a = Math.sin(t * 5 + i) * 0.15; ell(c, 332 + fr(i) * 80, H * 0.25 + fr(i + 6) * H * 0.2, 19, 9, i % 2 ? '#4fa845' : '#6cc457', fr(i) * 3 + a); ell(c, -8 + fr(i + 40) * 52, H * (0.52 + fr(i + 41) * 0.17), 18, 8, i % 2 ? '#4fa845' : '#6cc457', fr(i) * 3 + a); }
        const fx = 185, fy = H * 0.27, tw = Math.sin(t * 0.9) * 0.3;
        line(c, [fx, fy + 30, fx, H * 0.58], '#e7eef0', 15); rr(c, fx - 48, H * 0.565, 96, 18, 8, '#c8d5d8');
        c.save(); c.translate(fx, fy); c.transform(Math.cos(tw), Math.sin(tw) * 0.15, 0, 1, Math.sin(tw) * 14, 0); if (born >= 0) c.translate(0, -Math.abs(Math.sin(t * 7)) * 8);
        circ(c, 0, 0, 88, 'rgba(255,255,255,.35)');
        for (let i = 0; i < 4; i++) { const a = t * (born >= 0 ? 22 : 13) + i * TAU / 4; ell(c, Math.cos(a) * 42, Math.sin(a) * 42, 37, 23, 'rgba(80,175,225,.62)', a + 0.3); }
        c.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); c.lineTo(Math.cos(a) * 88, Math.sin(a) * 88); } c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; c.stroke();
        arc(c, 0, 0, 88, 0, TAU, '#f4fafb', 6); arc(c, 0, 0, 60, 0, TAU, 'rgba(255,255,255,.7)', 1.5); circ(c, 0, 0, 30, '#f4fafb'); face(c, 0, -3, 1.05, t); c.restore();
        for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i * 0.2) % 1, y = fy + 60 + k * H * 0.25, x = 90 + i * 48; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y + 12, x, y + 24); c.strokeStyle = 'rgba(255,255,255,' + Math.sin(k * Math.PI) * 0.8 + ')'; c.lineWidth = 3; c.stroke(); }
        ell(c, 200, H * 0.69, 158, 44, '#8a6236'); ell(c, 200, H * 0.665, 130, 25, '#5c3e20');
        for (let i = 0; i < 34; i++) { const a = fr(i) * TAU, x = 200 + Math.cos(a) * 138, y = H * 0.685 + Math.sin(a) * 30; line(c, [x - 24, y + (fr(i + 3) - 0.5) * 18, x + 24, y + (fr(i + 5) - 0.5) * 18], ['#b88a4e', '#a0723a', '#cfa465'][i % 3], 3); }
      } },
    { id: 'ramen', name: 'らーめん屋の、仕上げ台', light: '#ffdf9a', pitch: 125, step: 0.24, noise: [3200, 0.5, 0.05],
      lines: ['味玉いっちょう！', '…この味玉、なんか中で鳴ってる', 'お客さん、少々お待ちを'],
      born: 'へい、おま…ええっ！？',
      amb: function (s, i) {
        if (i % 8 < 5) { s.tone({ f: 420, f2: 210, d: 0.05, g: 0.3, type: 'triangle', bus: 'w' }); s.noise({ f: 1500, q: 2, d: 0.025, g: 0.3, bus: 'w' }); }
        if (i % 12 === 7) s.noise({ f: 4200, q: 0.5, d: 1, g: 0.2, a: 0.06, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#f0c27a'], [0.5, '#d99a52'], [1, '#8a4a24']]);
        for (let i = 0; i < 5; i++) { const x = 30 + i * 76; box(c, x, H * 0.16, 32, H * 0.13, '#fff6dc'); txt(c, ['塩', '味', '麺', '玉', '湯'][i], x + 16, H * 0.2, 20, '#7a2618'); line(c, [x + 9, H * 0.25, x + 23, H * 0.25], '#b06a4a', 2.5); }
        for (let i = 0; i < 4; i++) { const w = 100, x = i * 100, s = Math.sin(t * 1.4 + i) * 5; poly(c, [x + 1, -10, x + w - 1, -10, x + w - 2 + s, H * 0.12, x + 2 + s, H * 0.12], '#b8281e'); txt(c, 'らーめん'[i], x + 50 + s * 0.6, H * 0.06, 40, '#fff4dc'); }
        rr(c, 8, H * 0.36, 92, H * 0.16, 8, '#a9b2b8'); ell(c, 54, H * 0.36, 46, 11, '#d5dbde'); rr(c, 308, H * 0.39, 84, H * 0.13, 8, '#a9b2b8'); ell(c, 350, H * 0.39, 42, 10, '#d5dbde');
        const y = person(c, 203, H * 0.38, 56, { skin: '#eab98c', hair: '#2b211d', body: '#fff' }, t, born);
        rr(c, 145, y - 40, 116, 17, 6, '#fff'); for (let i = 0; i < 9; i++) line(c, [153 + i * 12, y - 27, 159 + i * 12, y - 36], '#8fb0dc', 2.5); poly(c, [256, y - 38, 282, y - 52, 278, y - 30], '#fff');
        line(c, [172, y - 12, 190, y - 7], '#2b211d', 6); line(c, [216, y - 7, 234, y - 12], '#2b211d', 6);
        box(c, -20, H * 0.52, 440, H * 0.5, '#7b4220'); box(c, -20, H * 0.52, 440, 10, '#a8632f');
        ell(c, 200, H * 0.72, 196, 70, '#c9302a'); ell(c, 200, H * 0.7, 190, 62, '#fff3dc'); ell(c, 200, H * 0.7, 172, 53, '#d98a35');
        for (let i = 0; i < 11; i++) { c.beginPath(); c.ellipse(200, H * 0.7 + i * 3.4 - 18, 148 - Math.abs(i - 5) * 10, 20, 0, 0.3 + i * 0.05, 2.8); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.stroke(); }
        for (let i = 0; i < 12; i++) arc(c, 60 + fr(i) * 280, H * 0.68 + fr(i + 4) * 44, 6, 0, TAU, i % 2 ? '#6fb33f' : '#a4d96c', 3);
        poly(c, [300, H * 0.6, 350, H * 0.58, 365, H * 0.68, 318, H * 0.7], '#1f3324'); circ(c, 92, H * 0.68, 25, '#fff'); arc(c, 92, H * 0.68, 12, 0.3, 5.4, '#ff7f9a', 4);
        steam(c, 60, H * 0.38, 5, t, H * 0.3, 22); steam(c, 340, H * 0.4, 5, t + 2, H * 0.3, 22); steam(c, 200, H * 0.66, 6, t + 4, H * 0.3, 24);
      } },
    { id: 'reizoko', name: '冷蔵庫の、たまご置き場', light: '#e6faff', pitch: 260, step: 0.7, noise: [120, 1, 0.3],
      lines: ['先輩、うごいてません？', '今日の晩ごはん、オムライスだって', 'しっ、ドアが開くぞ'],
      born: '先輩！ 出られるんですか！？',
      amb: function (s, i) {
        s.tone({ f: 100, d: 0.68, g: 0.12, type: 'triangle', bus: 'w' });
        if (i % 5 === 2) s.tone({ f: 1500 + Math.random() * 300, f2: 1100, d: 0.06, g: 0.16, bus: 'w' });
        if (i % 13 === 8) { s.tone({ f: 120, f2: 60, d: 0.2, g: 0.5, bus: 'w' }); s.noise({ f: 900, q: 1, d: 0.15, g: 0.25, bus: 'w' }); }
      },
      draw: function (c, H, t, born) {
        if (EV.id === 'reizoko') born = -1; // ドアが開いている間は、じっとする
        grad(c, H, [[0, '#ffffff'], [0.3, '#dff2f9'], [1, '#aacfdf']]);
        rr(c, 130, H * 0.015, 140, 20, 8, '#fff6c9');
        const s = H * 0.31;
        // 上の段：牛乳、昨日のカレー、赤いびん
        const mj = born >= 0 ? Math.abs(Math.sin(t * 6)) * 7 : 0;
        poly(c, [272, s - 88 - mj, 338, s - 88 - mj, 326, s - 112 - mj, 284, s - 112 - mj], '#3f8fd0'); rr(c, 284, s - 121 - mj, 42, 11, 2, '#e9f3fa');
        rr(c, 272, s - 88 - mj, 66, 88, 3, '#fff'); box(c, 272, s - 22 - mj, 66, 15, '#3f8fd0'); txt(c, '牛乳', 305, s - 71 - mj, 20, '#2f6fa8'); face(c, 305, s - 46 - mj, 0.85, t + 1);
        rr(c, 124, s - 46, 118, 46, 8, 'rgba(255,255,255,.85)'); rr(c, 130, s - 32, 106, 28, 6, '#c98736'); rr(c, 118, s - 54, 130, 12, 5, '#62b98c'); txt(c, '昨日のカレー', 183, s - 19, 13, '#fff8e6');
        rr(c, 48, s - 78, 42, 78, 12, '#d8402f'); poly(c, [57, s - 76, 81, s - 76, 73, s - 104, 65, s - 104], '#f3efe2'); rr(c, 54, s - 52, 30, 28, 4, '#fff2d8');
        box(c, -20, s, 440, 9, 'rgba(255,255,255,.95)'); box(c, -20, s + 9, 440, 5, '#8fbccd');
        // ぶらさがったネギ
        for (let i = 0; i < 4; i++) line(c, [352 + i * 9, s + 14, 356 + i * 9 + Math.sin(t + i) * 2, s + 62], i % 2 ? '#5cab4c' : '#7cc866', 7);
        // たまごの後輩たち
        const y = H * 0.515;
        eggGuy(c, 122, y - 14, 0.62, t, born, '#f0d3b4'); eggGuy(c, 282, y - 14, 0.62, t, born, '#fdf3e4');
        eggGuy(c, 48, y, 0.86, t, born, '#fff6e8'); eggGuy(c, 352, y, 0.86, t, born, '#ecc8a4');
        box(c, -20, y - 9, 440, H, '#d3e9f1'); box(c, -20, y - 9, 440, 7, '#f7fdff');
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { ell(c, 50 + i * 100, H * (0.62 + j * 0.13), 38, 17, '#a4cbda'); ell(c, 50 + i * 100, H * (0.62 + j * 0.13) + 4, 33, 12, '#8ab8ca'); }
        steam(c, 90, H * 0.66, 6, t * 0.6, H * 0.16, 36); steam(c, 310, H * 0.66, 6, t * 0.6 + 3, H * 0.16, 36);
      } },
    { id: 'toshokan', name: '図書館の、いちばん静かな席', light: '#ffe6b4', pitch: 150, step: 1, noise: [200, 0.5, 0.03],
      lines: ['（しーっ。お静かに）', '（割る音は、なるべく小さく）', '（この卵、返却日すぎてます）'],
      born: '（小声で）…おめでとう…！',
      amb: function (s, i) {
        s.noise({ f: i % 2 ? 2600 : 2100, q: 9, d: 0.03, g: 0.3, bus: 'w' });
        if (i % 4 === 2) s.noise({ f: 2200, f2: 5200, q: 0.7, d: 0.32, g: 0.16, a: 0.1, bus: 'w' });
        if (i % 11 === 6) [0, 0.22].forEach(function (a) { s.noise({ f: 480, q: 1.4, d: 0.13, g: 0.4, at: a, bus: 'w' }); });
      },
      draw: function (c, H, t, born) {
        grad(c, H, [[0, '#6b4329'], [0.55, '#8a5a36'], [1, '#4e2f1c']]);
        const cols = ['#b8473d', '#3f6f9c', '#d9a441', '#4e8a63', '#7a5a94', '#e3d5b4', '#c9743c', '#40586a'], rh = H * 0.125;
        for (let r = 0; r < 4; r++) {
          const y = r * rh; box(c, -20, y, 440, rh, '#4a2c1a');
          let x = -6;
          for (let i = 0; x < 400; i++) {
            const k = fr(r * 40 + i), w = 13 + k * 12, h = rh * (0.6 + fr(r * 40 + i + 7) * 0.24);
            box(c, x, y + rh - 9 - h, w, h, cols[Math.floor(fr(r * 40 + i + 3) * 8)]); box(c, x + 3, y + rh - 9 - h * 0.78, w - 6, 3, 'rgba(255,245,215,.7)'); x += w + 1.5;
          }
          box(c, -20, y + rh - 9, 440, 9, '#9a6a42');
        }
        rr(c, 138, H * 0.155, 124, 42, 5, '#fff8e4'); txt(c, born >= 0 ? 'おめでとう' : 'しずかに', 200, H * 0.155 + 22, born >= 0 ? 20 : 24, born >= 0 ? '#c9372c' : '#4a3020');
        // 司書さん
        let y = person(c, 72, H * 0.41, 38, { skin: '#f3c9a0', hair: '#5b4636', body: '#52705f' }, t, born);
        arc(c, 72 - 14, y + 6, 10, 0, TAU, '#a8323a', 2.5); arc(c, 72 + 14, y + 6, 10, 0, TAU, '#a8323a', 2.5); line(c, [68, y + 5, 76, y + 5], '#a8323a', 2.5);
        line(c, [84, y + 62, 73, y + 20], '#f3c9a0', 9); circ(c, 86, y + 64, 11, '#f3c9a0');
        // 本で顔をかくす人
        y = person(c, 332, H * 0.42, 36, { skin: '#eab98c', hair: '#2b211d', body: '#8a4a5e' }, t, born);
        const o = born >= 0 ? 42 : 6 + Math.max(0, Math.sin(t * 0.9)) * 8;
        poly(c, [286, y + o, 332, y + 8 + o, 378, y + o, 378, y + 56 + o, 332, y + 64 + o, 286, y + 56 + o], '#3f6f9c'); line(c, [332, y + 9 + o, 332, y + 63 + o], '#2c5072', 3); txt(c, 'たまご', 308, y + 32 + o, 12, '#fff3d0'); txt(c, '入門', 355, y + 32 + o, 12, '#fff3d0');
        box(c, -20, H * 0.54, 440, H * 0.5, '#a8733f'); box(c, -20, H * 0.54, 440, 8, '#c8935a');
        for (let i = 0; i < 6; i++) line(c, [-10, H * (0.6 + i * 0.07), 410, H * (0.605 + i * 0.07)], 'rgba(90,50,20,.22)', 2);
        poly(c, [40, H * 0.64, 200, H * 0.66, 200, H * 0.8, 16, H * 0.78], '#fffbee'); poly(c, [360, H * 0.64, 200, H * 0.66, 200, H * 0.8, 384, H * 0.78], '#f5eeda');
        for (let i = 0; i < 6; i++) { line(c, [56 - i * 3, H * (0.665 + i * 0.018), 182, H * (0.68 + i * 0.018)], '#c9bfa6', 2); line(c, [218, H * (0.68 + i * 0.018), 344 + i * 3, H * (0.665 + i * 0.018)], '#c9bfa6', 2); }
        const g = c.createRadialGradient(200, H * 0.55, 10, 200, H * 0.55, 230); g.addColorStop(0, 'rgba(255,225,150,.38)'); g.addColorStop(1, 'rgba(255,225,150,0)'); c.fillStyle = g; c.fillRect(-20, 0, 440, H);
      } },
    { id: 'undokai', name: '運動会、おたまリレーの途中', light: '#fff3bd', pitch: 230, step: 0.5, noise: [1300, 0.4, 0.09],
      lines: ['落とすな、落とすなーっ！', 'なんか、重くなってない？', 'あと半周！ 割れるなー！'],
      born: 'バトンが、生まれましたー！',
      amb: function (s, i) {
        [0, 0.25].forEach(function (a) { s.noise({ f: 260, q: 1, type: 'lowpass', d: 0.07, g: 0.6, at: a, bus: 'w' }); });
        s.tone({ f: [392, 440, 523, 587, 659, 784][Math.floor(Math.random() * 6)], d: 0.16, g: 0.08, type: 'triangle', at: (i % 2) * 0.25, bus: 'w' });
        if (i % 12 === 5) s.tone({ f: 2300, f2: 2450, d: 0.3, g: 0.14, bus: 'w' });
        if (i % 8 === 3) s.noise({ f: 1100, f2: 1700, q: 0.7, d: 1, g: 0.25, a: 0.35, bus: 'w' });
      },
      draw: function (c, H, t, born) {
        const bob = Math.abs(Math.sin(t * TAU)) * 7;
        grad(c, H, [[0, '#4fb4f0'], [0.38, '#d3f0fb'], [1, '#e2bd85']]);
        for (let i = 0; i < 3; i++) { const x = ((i * 190 - t * 16) % 570 + 570) % 570 - 80; ell(c, x, H * (0.17 + fr(i) * 0.06), 44, 12, '#fff'); circ(c, x - 8, H * (0.17 + fr(i) * 0.06) - 10, 17, '#fff'); }
        line(c, [-10, H * 0.03, 200, H * 0.085, 410, H * 0.03], '#fff', 2.5);
        for (let i = 0; i < 11; i++) { const x = 10 + i * 38, y = H * (0.085 - 0.055 * Math.pow((x - 200) / 210, 2)), w = Math.sin(t * 5 + i) * 4; poly(c, [x - 13, y, x + 13, y, x + w, y + 25], ['#ff5d5d', '#ffd03d', '#4cc3ff', '#7ddc6a'][i % 4]); }
        poly(c, [-20, H * 0.29, 60, H * 0.23, 140, H * 0.29], '#fff'); poly(c, [30, H * 0.253, 60, H * 0.23, 90, H * 0.253, 84, H * 0.29, 36, H * 0.29], '#e8574c'); box(c, 128, H * 0.29, 5, H * 0.08, '#d9dde0');
        for (let i = 0; i < 22; i++) { const x = ((i * 21 - t * 46) % 462 + 462) % 462 - 30, j = Math.abs(Math.sin(t * (born >= 0 ? 10 : 5) + i * 1.7)) * (born >= 0 ? 14 : 6); circ(c, x, H * 0.345 - j + fr(i) * 8, 10, ['#f3c9a0', '#eab98c', '#d9a070'][i % 3]); ell(c, x, H * 0.345 - j + fr(i) * 8 - 6, 10.5, 6, i % 2 ? '#f5f5f5' : '#e5493e'); }
        box(c, -20, H * 0.36, 440, 12, '#4f9a5f'); box(c, -20, H * 0.36 + 12, 440, H, '#dfb67c');
        for (let j = 0; j < 4; j++) { const y = H * (0.42 + j * 0.05 + j * j * 0.022); for (let i = 0; i < 5; i++) { const x = ((i * 120 - t * (170 + j * 70)) % 600 + 600) % 600 - 110; line(c, [x, y, x + 70, y], '#fff7e6', 3 + j * 1.5); } }
        [[72, '#3b2a24', '#f4f4f0', '#e5493e'], [330, '#6a4326', '#f4f4f0', '#fff']].forEach(function (p, i) {
          const b = Math.abs(Math.sin(t * TAU + i)) * 14, y = person(c, p[0], H * 0.43 - b, 35, { hair: p[1], body: p[2], clap: true }, t, born);
          rr(c, p[0] - 35, y - 20, 70, 11, 4, p[3]); poly(c, [p[0] + 32, y - 16, p[0] + 58, y - 24 + Math.sin(t * 12) * 5, p[0] + 54, y - 8 + Math.sin(t * 12) * 5], p[3]);
          for (let k = 0; k < 2; k++) { const q = (t * 1.5 + k * 0.5 + i * 0.3) % 1; if (born < 0) ell(c, p[0] - 38 - q * 20, y - 12 - q * 16, 3, 5, 'rgba(90,190,240,' + (1 - q) + ')', -0.6); }
        });
        line(c, [215, H * 0.68 + bob, 345, H + 40], '#98a5ae', 32); line(c, [211, H * 0.68 + bob, 339, H + 40], '#d5dde2', 15);
        ell(c, 200, H * 0.655 + bob, 188, 66, '#8e9ca6'); ell(c, 200, H * 0.64 + bob, 188, 60, '#eef3f6'); ell(c, 200, H * 0.645 + bob, 172, 50, '#b9c6ce'); ell(c, 185, H * 0.66 + bob, 120, 27, '#cfd9df');
        ell(c, 70, H * 0.63 + bob, 9, 20, 'rgba(255,255,255,.85)', 0.9);
      } }
  ];

  // 生まれたあとに話しかけられる相手：[よこ, たて(Hに対する割合), 返事…]
  const SPOTS = {
    hanabi: [[88, 0.3, 'ドーン！（お祝いだよ）', 'ヒュルル…（照れ）'], [316, 0.25, 'パラパラ…（拍手）', 'もう1発、いっとく？'], [330, 0.53, 'やっほー…やっほー…', '山です。特等席です']],
    sento: [[72, 0.46, '背中、ながそうか？', 'まず、かけ湯な'], [328, 0.46, '肩まで つかりな', '…肩、どこ？'], [335, 0.2, 'じつは、絵です', '毎日、夕方です']],
    kaigi: [[55, 0.38, '議事録に「誕生」と…', '異議なーし！'], [346, 0.39, 'では次回、名前を決めます', '名刺、つくる？'], [200, 0.15, '（右肩あがりです）', '（書いた人、字がうまい）']],
    densha: [[62, 0.42, '席、ゆずりましょうか', '終点まで、いっしょだね'], [335, 0.42, '切符は…1日目なら無料', 'まあ、かわいい'], [200, 0.25, '夕日です。並走してます', '急いで沈みまーす']],
    tsuki: [[85, 0.41, 'もち、食べる？', 'ぺったん係、募集中'], [262, 0.42, 'ようこそ、裏へ', 'ここ、電波ないよ'], [290, 0.19, 'おーい、きこえるー？', '地球です。丸いです']],
    umi: [[112, 0.37, '晩ごはん、プランクトンよ', '目もと、私にそっくり'], [290, 0.37, 'パパって呼んでいいぞ', '泳ぎは、ゆっくりでいい'], [200, 0.16, '（ぜんいん）こんにちは', '（ぜんいん）かわいい']],
    senpuki: [[185, 0.26, '寒゛く゛な゛い゛？', 'す゛く゛す゛く゛育゛て゛'], [356, 0.35, 'さわさわ…（よろしく）', '葉っぱです。多いです'], [45, 0.2, '雲です。通りすがりです', 'この子、風に強くなるよ']],
    ramen: [[203, 0.32, '…チャーシュー、いる？', 'のびる前に、育てよ'], [52, 0.4, 'ぐつぐつ（大歓迎）', 'ことこと（感動）'], [350, 0.43, 'ぶくぶく（拍手）', 'しゅー（うれし泣き）']],
    reizoko: [[46, 0.44, '外って、どんな味でした？', '自分も、つぎ いきます！'], [354, 0.44, '賞味期限、気にしないで', 'サイン、ください'], [305, 0.23, '牛乳です。仲間だね', 'ドア、すぐ閉めてね']],
    toshokan: [[72, 0.42, '（…かわいい。小声です）', '（貸出カード、作ります？）'], [334, 0.44, '（いま、3章で泣いてる）', '（のってた、あなたのこと）'], [200, 0.18, '（看板も、小声です）', '（木です）']],
    undokai: [[72, 0.42, 'はぁ、はぁ…、おめでと', '自分で走れる！？'], [330, 0.42, 'バトンが重いわけだ', 'いっしょにゴールしよ！'], [205, 0.34, 'わあああーーっ！', 'たーまーご！ たーまーご！']]
  };
  WORLDS.forEach(function (w) { w.spots = SPOTS[w.id] || []; });

  // 姿×世界の、特別な出会い
  const COMBO = {
    hiyoko_senpuki: 'いちばん普通の誕生。親いがいは', hiyoko_undokai: 'よちよちなのに、もうアンカー',
    kairan_tsuki: 'おとなりさんが、38万キロ先', cone_densha: '座席が、通行止めになった',
    cone_kaigi: '話が、ここから先へ進まない', kyusu_kaigi: '全員のお茶が、すぐ入った',
    haniwa_toshokan: '「郷土の歴史」の棚に、親せきがいた', daikon_ramen: '店主が、そっとおろし金をしまった',
    chikuwa_umi: 'ほぼ、里帰り', clock_toshokan: 'いちばん来ちゃいけない所に来た',
    clock_densha: '乗客ぜんいん、寝過ごさずにすんだ', tamago_reizoko: '先輩、もどってきたんですか',
    tamago_ramen: '味玉に、逆もどり', taiyo_tsuki: '月のうら側に、はじめての朝',
    taiyo_reizoko: '氷たちが、ざわついている', kotatsu_umi: 'あたたかい海流の、正体',
    kotatsu_sento: 'もう、だれも外に出られない', post_hanabi: '花火に「速達」のはんこを押した',
    kyoryu_toshokan: '図鑑に自分がのっていて、照れた', sentaku_sento: 'タオルが、ぜんぶきれいになった',
    purin_reizoko: 'さっそく、ふたに名前を書かれた', purin_undokai: 'ゆれる。とにかく、ゆれる',
    denkyu_hanabi: '負けじと光ったが、気づかれない', denkyu_kaigi: 'この会議、はじめてのひらめき',
    edamame_hanabi: '夏の夜に、いちばん歓迎された', ishi_tsuki: 'まわりと、見分けがつかない',
    ishi_umi: 'だれにも気づかれず、10年たった'
  };

  // 外も、たまごの中（特別）
  const INNER = { id: 'inner', inner: true, name: 'もっと大きいたまごの中', light: '#ffe9c9', pitch: 300, step: 1, noise: [110, 1, 0.1],
    lines: ['…そっちも、せまい？', 'こっちも、くらいよ', '外って、ほんとに外？'], born: '…あれ？',
    amb: function (s, i) { if (i % 3 === 0) s.tone({ f: 196, f2: 185, d: 1.6, g: 0.16, a: 0.4, bus: 'w' }); s.noise({ f: 800, q: 3, d: 0.04, g: 0.25, at: 0.3, bus: 'w' }); },
    draw: function (c, H, t, born, tex) {
      if (tex) c.drawImage(tex, -8, -8, 416, H + 16); else box(c, -20, -20, 440, H + 40, '#6a3a24');
      const g = c.createRadialGradient(200, H * 0.4, 10, 200, H * 0.4, 260);
      g.addColorStop(0, 'rgba(255,240,210,' + (0.38 + 0.12 * Math.sin(t * 3)) + ')'); g.addColorStop(1, 'rgba(255,240,210,0)');
      c.fillStyle = g; c.fillRect(-20, -20, 440, H + 40);
    } };

  window.ART = { ev: EV, SELVES: SELVES, WORLDS: WORLDS, INNER: INNER, COMBO: COMBO, rr: rr, circ: circ, ell: ell, line: line, arc: arc, poly: poly, txt: txt, FONT: FONT };
})();
