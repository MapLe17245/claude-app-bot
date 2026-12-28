/* 家具の絵と、呪文の表 */
window.Things = (function () {
  'use strict';
  const K = '#33261f', TAU = Math.PI * 2;

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function ink(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw !== 0) { c.strokeStyle = K; c.lineWidth = lw || 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function el(c, x, y, a, b) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); }
  function line(c, pts, col, lw) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.strokeStyle = col || K; c.lineWidth = lw || 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
  }

  /* どの絵も (0,0) が足もとの中心。w,h は大きさ、face は顔の位置（割合） */
  const LIST = [
    {
      id: 'moon', name: 'つき', spell: 'ツキヌス', x: 128, y: 218, w: 58, h: 58, face: [0, 0.52], air: 1,
      kind: 'bell', pat: [0, 12, 22], note: [7, 10, 5], hair: '#8a6a1c',
      say: ['家賃、はらってません', '38万km から 来ました', 'うらがわは 見ないで', '朝も 昼も います。ひまで'],
      draw: function (c) {
        el(c, 0, -29, 28, 28); ink(c, '#f6e6a4');
        el(c, -12, -40, 5, 4); ink(c, '#e3cb7c', 0);
        el(c, 13, -18, 7, 5); ink(c, '#e3cb7c', 0);
        el(c, 12, -44, 3, 3); ink(c, '#e3cb7c', 0);
      }
    },
    {
      id: 'clock', name: 'はしらどけい', spell: 'ハシラドケウス', x: 338, y: 196, w: 58, h: 78, face: [0, 0.64], air: 1,
      kind: 'tick', pat: [0, 4, 8, 12, 16, 20, 24, 28], note: [0],
      say: ['だいたい 合ってます', 'いま なんじ？', '3分 サバよんでる'],
      draw: function (c, t, o) {
        rr(c, -18, -38, 36, 36, 5); ink(c, '#7c4a2c');
        rr(c, -11, -30, 22, 22, 3); ink(c, '#e9d9b0', 2);
        const a = Math.sin(t * 3.0) * 0.32;
        line(c, [[0, -34], [Math.sin(a) * 18, -34 + Math.cos(a) * 18]], K, 2);
        el(c, Math.sin(a) * 18, -34 + Math.cos(a) * 18, 4.5, 4.5); ink(c, '#d9a63a', 2);
        el(c, 0, -50, 27, 27); ink(c, '#9a5f38');
        el(c, 0, -50, 20, 20); ink(c, '#f5ecd4', 2);
        const d = new Date(), fast = o && o.lv && o.lv.spin && o.vis > 0.5 ? t * o.lv.spin * 0.7 : 0; // まわる時計は 針も はやい
        const m = d.getMinutes() / 60 + fast, h = (d.getHours() % 12 + d.getMinutes() / 60 + fast) / 12;
        line(c, [[0, -50], [Math.sin(h * TAU) * 9, -50 - Math.cos(h * TAU) * 9]], K, 3.4);
        line(c, [[0, -50], [Math.sin(m * TAU) * 15, -50 - Math.cos(m * TAU) * 15]], K, 2.2);
      }
    },
    {
      id: 'lamp', name: 'でんきゅう', spell: 'マメデンキュリオ', x: 236, y: 152, w: 66, h: 40, face: [0, 0.55], air: 1, cord: 1,
      kind: 'bell', pat: [6, 14, 26], note: [12, 15, 10],
      say: ['まぶしかったら ごめん', '40ワットの ほこり', 'LEDには まけない'],
      draw: function (c) {
        el(c, 0, -10, 11, 11); ink(c, '#ffeeb0', 2.5);
        c.beginPath(); c.moveTo(-9, -39); c.lineTo(9, -39); c.quadraticCurveTo(12, -26, 32, -12); c.lineTo(-32, -12);
        c.quadraticCurveTo(-12, -26, -9, -39); c.closePath(); ink(c, '#f1ead8');
        line(c, [[-29, -14], [29, -14]], '#4d8a74', 4);
      }
    },
    {
      id: 'sock', name: 'くつした（片方）', spell: 'クツシタリス', x: 266, y: 262, w: 36, h: 50, face: [-0.05, 0.62], air: 1, late: 2,
      kind: 'pluck', pat: [3, 11, 19, 23], note: [12, 10, 7, 5],
      say: ['相方を さがしています', 'あなの話は やめて', '左です'],
      draw: function (c) {
        c.beginPath(); c.moveTo(-10, -48); c.lineTo(8, -48); c.lineTo(8, -22); c.quadraticCurveTo(18, -16, 16, -8);
        c.quadraticCurveTo(12, -1, 0, -3); c.quadraticCurveTo(-13, -6, -11, -20); c.closePath(); ink(c, '#d8604a');
        line(c, [[-9, -40], [7, -40]], '#f5ecd4', 4); line(c, [[-9, -30], [7, -30]], '#f5ecd4', 4);
        rr(c, -5, -55, 6, 13, 2); ink(c, '#e8c376', 2);
      }
    },
    {
      id: 'cactus', name: 'サボテン', spell: 'サボテヌス', x: 226, y: 372, w: 46, h: 66, face: [0, 0.62], air: 1, late: 1,
      kind: 'shake', pat: [2, 6, 10, 14, 18, 22, 26, 30], note: [0],
      say: ['だきしめても いいのよ', '水は 月いちで', 'ちくっと しますよ'],
      draw: function (c) {
        c.beginPath(); c.moveTo(-14, -22); c.lineTo(-14, -48); c.arc(0, -48, 14, Math.PI, 0); c.lineTo(14, -22); c.closePath(); ink(c, '#5f9153');
        for (let i = 0; i < 9; i++) {
          const x = (i % 3 - 1) * 8, y = -54 + Math.floor(i / 3) * 11;
          line(c, [[x - 2, y], [x + 2, y + 2]], '#e9efc8', 1.6);
        }
        el(c, 6, -62, 6, 4.5); ink(c, '#ec8f86', 2);
        c.beginPath(); c.moveTo(-19, -24); c.lineTo(19, -24); c.lineTo(14, -1); c.lineTo(-14, -1); c.closePath(); ink(c, '#bd6a42');
      }
    },
    {
      id: 'broom', name: 'ほうき', spell: 'ホウキウス', x: 172, y: 470, w: 36, h: 152, face: [0, 0.2], late: 5,
      kind: 'swish', pat: [4, 12, 20, 28], note: [0],
      say: ['とべません。はくだけ', '免許は しっこうした', 'すみっこが すき'],
      draw: function (c) {
        rr(c, -3.5, -150, 7, 106, 3); ink(c, '#c99b5a', 2.5);
        c.beginPath(); c.moveTo(-7, -52); c.lineTo(7, -52); c.lineTo(18, -2); c.lineTo(-18, -2); c.closePath(); ink(c, '#b98a3e');
        for (let i = -2; i <= 2; i++) line(c, [[i * 2.5, -42], [i * 6.4, -6]], '#7c5722', 1.6);
        line(c, [[-8, -45], [8, -45]], '#a83a2c', 5);
      }
    },
    {
      id: 'fridge', name: 'れいぞうこ', spell: 'レイゾコス', x: 334, y: 464, w: 86, h: 168, face: [0.04, 0.83],
      kind: 'bass', pat: [0, 6, 16, 22, 28], note: [0, 0, 5, 3, 0],
      say: ['中は 麦茶だけです', 'ブーン（鼻歌）', 'しめてから 話して'],
      draw: function (c) {
        rr(c, -34, -8, 14, 8, 2); ink(c, K, 0); rr(c, 20, -8, 14, 8, 2); ink(c, K, 0);
        rr(c, -42, -166, 84, 161, 13); ink(c, '#92bfae');
        c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-35, -156, 7, 142);
        line(c, [[-41, -110], [41, -110]], K, 3);
        rr(c, -31, -134, 6, 18, 3); ink(c, '#eee4cc', 2);
        rr(c, -31, -100, 6, 34, 3); ink(c, '#eee4cc', 2);
        c.save(); c.translate(14, -70); c.rotate(0.08);
        c.fillStyle = '#f7efd8'; c.fillRect(-14, -14, 28, 30);
        c.fillStyle = '#8b7a66'; c.fillRect(-9, -6, 18, 2); c.fillRect(-9, 0, 14, 2); c.fillRect(-9, 6, 17, 2);
        el(c, 0, -13, 4, 4); ink(c, '#d8604a', 0); c.restore();
      }
    },
    {
      id: 'tv', name: 'テレビ', spell: 'テレビウス', x: 74, y: 478, w: 104, h: 86, face: [-0.12, 0.5],
      kind: 'blip', pat: [0, 3, 6, 8, 11, 16, 19, 22, 24], note: [0, 7, 10, 12, 7, 0, 5, 10, 7],
      say: ['このあと すぐ！', 'たたけば なおる派', '砂あらしを 見ていって'],
      draw: function (c, t, o) {
        line(c, [[-6, -68], [-26, -90]], K, 2.5); line(c, [[-2, -68], [20, -92]], K, 2.5);
        rr(c, -40, -10, 12, 10, 2); ink(c, K, 0); rr(c, 28, -10, 12, 10, 2); ink(c, K, 0);
        rr(c, -51, -70, 102, 62, 9); ink(c, '#a5633b');
        rr(c, -44, -63, 66, 48, 12); ink(c, '#2f4a50');
        if (!(window.Life && window.Life.drawScreen(c, o))) { // 番組が ないときは 波だけ
          c.beginPath();
          for (let i = 0; i <= 14; i++) {
            const x = -39 + i * 4, y = -39 + Math.sin(i * 0.8 + t * 5) * 8 * Math.sin(t * 0.7 + 1);
            if (i) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.strokeStyle = '#a8dfc4'; c.lineWidth = 2.5; c.stroke();
        }
        el(c, 36, -52, 6, 6); ink(c, '#efe3c6', 2.5); el(c, 36, -34, 6, 6); ink(c, '#efe3c6', 2.5);
        line(c, [[30, -21], [42, -21]], K, 2);
      }
    },
    {
      id: 'table', name: 'ちゃぶだい', spell: 'チャブダリア', x: 206, y: 594, w: 172, h: 62, face: [0, 0.52],
      kind: 'wood', pat: [0, 3, 8, 11, 16, 20, 23, 28], note: [0, 0, 5, 0, 0, 3, 0, 7],
      say: ['ひっくり返すなよ？', '足は もともと ある', 'ひじ、つかないで'],
      draw: function (c) {
        c.beginPath(); c.moveTo(-60, -34); c.lineTo(-44, -34); c.lineTo(-50, 0); c.lineTo(-60, 0); c.closePath(); ink(c, '#7d4727');
        c.beginPath(); c.moveTo(60, -34); c.lineTo(44, -34); c.lineTo(50, 0); c.lineTo(60, 0); c.closePath(); ink(c, '#7d4727');
        rr(c, -66, -42, 132, 20, 4); ink(c, '#8f5530');
        rr(c, -85, -60, 170, 21, 10); ink(c, '#bd7b45');
        line(c, [[-68, -53], [22, -53]], '#d59a62', 3); line(c, [[34, -53], [60, -53]], '#d59a62', 3);
      }
    },
    {
      id: 'kettle', name: 'やかん', spell: 'ヤカニウム', x: 238, y: 540, w: 64, h: 54, face: [0.06, 0.36], on: 'table',
      kind: 'steam', pat: [4, 14, 20, 30], note: [0, 3, 5, 7],
      say: ['わいてません。まだ', 'ピーは がまんしてる', 'へこみは 味です'],
      draw: function (c, t) {
        c.beginPath(); c.arc(3, -34, 18, Math.PI, 0); c.strokeStyle = K; c.lineWidth = 5; c.stroke();
        c.beginPath(); c.moveTo(-18, -26); c.lineTo(-31, -34); c.lineTo(-33, -27); c.lineTo(-20, -10); c.closePath(); ink(c, '#d6ae45');
        c.beginPath(); c.moveTo(-22, -4); c.quadraticCurveTo(-24, -34, 3, -34); c.quadraticCurveTo(30, -34, 28, -4);
        c.quadraticCurveTo(3, 1, -22, -4); c.closePath(); ink(c, '#e4c05a');
        el(c, 3, -36, 5, 4); ink(c, K, 0);
        const y = (t * 14) % 20;
        c.strokeStyle = 'rgba(255,252,240,' + (0.55 * (1 - y / 20)).toFixed(2) + ')'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-34, -36 - y); c.quadraticCurveTo(-39, -42 - y, -34, -47 - y); c.stroke();
      }
    },
    {
      id: 'hat', name: 'とんがりぼうし', spell: 'トンガリア', x: 164, y: 540, w: 62, h: 54, face: [0, 0.28], on: 'table', late: 4,
      kind: 'pluck', pat: [0, 5, 10, 16, 21, 26], note: [15, 12, 10, 12, 7, 5],
      say: ['営業用です', 'かぶると 蒸れる', '中から ハト？ 出ません'],
      draw: function (c) {
        c.beginPath(); c.moveTo(-17, -10); c.quadraticCurveTo(-8, -34, 2, -46); c.lineTo(16, -53); c.lineTo(11, -38);
        c.quadraticCurveTo(14, -24, 18, -10); c.closePath(); ink(c, '#3f5673');
        el(c, 0, -8, 30, 7); ink(c, '#3f5673');
        line(c, [[-15, -15], [16, -15]], '#e0a93f', 5);
      }
    },
    {
      id: 'fan', name: 'せんぷうき', spell: 'センプウキオン', x: 350, y: 628, w: 78, h: 136, face: [0, 0.74], late: 3,
      kind: 'swish', pat: [0, 2, 8, 10, 16, 18, 24, 26], note: [0],
      say: ['ワレワレハ……', '冬でも 出しっぱなし', '首が こってます'],
      draw: function (c, t) {
        rr(c, -28, -13, 56, 13, 6); ink(c, '#e8dfc8');
        rr(c, -5, -62, 10, 50, 3); ink(c, '#d2c6a8');
        el(c, 0, -98, 37, 37); ink(c, 'rgba(240,238,222,.55)');
        c.save(); c.translate(0, -98); c.rotate(t * 7);
        for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); el(c, 0, -17, 9, 15); ink(c, '#5d9fa8', 2); }
        c.restore();
        for (let i = 0; i < 8; i++) {
          const a = i * TAU / 8;
          line(c, [[Math.cos(a) * 9, -98 + Math.sin(a) * 9], [Math.cos(a) * 36, -98 + Math.sin(a) * 36]], 'rgba(51,38,31,.55)', 1.5);
        }
        el(c, 0, -98, 8, 8); ink(c, '#d8604a', 2.5);
      }
    },
    {
      id: 'cat', name: 'ネコ', spell: 'ニャゴラス', x: 82, y: 634, w: 104, h: 56, face: [-0.26, 0.56],
      kind: 'mew', pat: [12, 28], note: [5, 7], hair: '#c98a4b',
      say: ['にゃ（家賃は？）', 'いま いそがしい。寝るのに', 'おまえが 居候な'],
      draw: function (c, t, o) {
        const b = Math.sin(t * 1.8) * 1.2;
        c.beginPath(); c.moveTo(40, -9); c.quadraticCurveTo(58, -14, 48, -28 + b * 2); c.strokeStyle = K; c.lineWidth = 12; c.lineCap = 'round'; c.stroke();
        c.strokeStyle = '#c98a4b'; c.lineWidth = 7; c.stroke();
        c.beginPath(); c.moveTo(-34, -3); c.quadraticCurveTo(-36, -38 - b, 4, -40 - b); c.quadraticCurveTo(46, -40 - b, 46, -3); c.closePath(); ink(c, '#f1e8d6');
        c.beginPath(); c.moveTo(8, -40 - b); c.quadraticCurveTo(14, -22, 30, -24); c.quadraticCurveTo(34, -34, 24, -37 - b); c.closePath(); ink(c, '#c98a4b', 0);
        c.beginPath(); c.moveTo(-46, -36); c.lineTo(-44, -54); c.lineTo(-33, -46); c.lineTo(-20, -46); c.lineTo(-9, -54); c.lineTo(-7, -36);
        c.quadraticCurveTo(-4, -14, -26, -13); c.quadraticCurveTo(-50, -14, -46, -36); c.closePath(); ink(c, '#f1e8d6');
        c.beginPath(); c.moveTo(-9, -52); c.lineTo(-20, -45); c.lineTo(-16, -34); c.lineTo(-8, -34); c.closePath(); ink(c, '#c98a4b', 0);
        if (!(o && o.lv && o.lv.dot && o.vis > 0.5)) {
          line(c, [[-40, -31], [-36, -29], [-32, -31]], K, 2.2); line(c, [[-22, -31], [-18, -29], [-14, -31]], K, 2.2);
        }
        line(c, [[-29, -25], [-27, -23], [-25, -25]], '#b8584a', 2.4);
      }
    },
    {
      id: 'daikon', name: 'だいこん', spell: 'ダイコニア', x: 268, y: 646, w: 44, h: 92, face: [0, 0.48], late: 6,
      kind: 'boing', pat: [2, 10, 18, 24, 27], note: [0, 3, 0, 7, 5],
      say: ['おでんは ことわった', '畑には もどれない', '色白でしょ'],
      draw: function (c) {
        for (let i = -1; i <= 1; i++) {
          c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(i * 24 - 6, -76, i * 17, -91); c.quadraticCurveTo(i * 10 + 9, -74, 0, -60); c.closePath(); ink(c, '#6b9a4c', 2.5);
        }
        c.beginPath(); c.moveTo(-16, -54); c.quadraticCurveTo(0, -67, 16, -54); c.quadraticCurveTo(20, -26, 3, -2); c.quadraticCurveTo(-1, 1, -4, -3);
        c.quadraticCurveTo(-21, -26, -16, -54); c.closePath(); ink(c, '#f6f1e2');
        line(c, [[-13, -36], [-6, -35]], '#c9bfa4', 2); line(c, [[5, -22], [10, -23]], '#c9bfa4', 2);
      }
    }
  ];

  function curve(n, f) { const a = []; for (let i = 0; i <= n; i++) a.push(f(i / n)); return a; }
  const star = [0, 2, 4, 1, 3, 0].map(function (i) { const a = -Math.PI / 2 + i * TAU / 5; return [Math.cos(a), Math.sin(a)]; });

  /* done: 1回目・2回目・3回目の結果 / note: ひとこと / sus: 大家さんの疑い */
  const SPELLS = [
    { id: 'dot', mark: '3回 つつく', name: 'めが あく', inc: 'パチクリーノ', up: 1, pts: [[0, 0], [0.02, 0.02]],
      done: ['めが あいた', 'めが ふえた', 'めが でかい'], note: ['つつかれて 目が さめた', 'まばたきが そろわない', '視線が 重い'], sus: 'さっき 目が あわなかった？' },
    { id: 'tall', mark: '上へ線', name: 'のびる', inc: 'ノビノビトス', up: 1, pts: [[0, 1], [0, -1]],
      done: ['すこし のびた', 'また のびた', 'のびきった'], note: ['せが高い。それだけ', '天井が 気になってきた', 'そうじが たいへん'], sus: 'こんなに 高かった？' },
    { id: 'short', mark: '下へ線', name: 'ちぢむ', inc: 'チヂミヌス', up: 0, pts: [[0, -1], [0, 1]],
      done: ['すこし ちぢんだ', 'また ちぢんだ', 'ぺたんこに なった'], note: ['場所は とらなくなった', '本人は 気にしている', 'ふまないように'], sus: 'なんだか 低くない？' },
    { id: 'wide', mark: 'よこ線', name: 'ふとる', inc: 'ドッシリオン', up: 0, pts: [[-1, 0], [1, 0]],
      done: ['ちょっと ふとった', 'だいぶ ふとった', 'でんと なった'], note: ['お正月明けの ようす', 'たたみが きしむ', '堂々として よい'], sus: 'こんなに 太かった？' },
    { id: 'tilt', mark: 'ななめ線', name: 'かたむく', inc: 'ナナメリウス', up: 1, pts: [[-0.8, 0.8], [0.8, -0.8]],
      done: ['かたむいた', 'もっと かたむいた', 'ほぼ たおれている'], note: ['直したく なる角度', '首を かしげて 見よう', '本人は まっすぐの つもり'], sus: '床、かたむいてる？' },
    { id: 'legs', mark: '山', name: 'あしが はえる', inc: 'ニョキラレッグ', up: 1, pts: [[-0.8, 0.9], [0, -0.9], [0.8, 0.9]],
      done: ['あしが はえた', 'あしが のびた', 'すごく あしながに'], note: ['にげる 気は ないらしい', 'くつは はいていない', 'モデルに なれる'], sus: '廊下で 足音が しなかった？' },
    { id: 'arms', mark: '谷', name: 'うでが はえる', inc: 'ニュルアームズ', up: 1, pts: [[-0.8, -0.9], [0, 0.9], [0.8, -0.9]],
      done: ['うでが はえた', 'うでが のびた', 'うでが 長すぎる'], note: ['手つだう 気は ない', 'せなかに 手が とどく', 'となりの 部屋まで とどきそう'], sus: 'いま 手を ふらなかった？' },
    { id: 'copy', mark: 'く の字', name: 'ふえる', inc: 'コブンコブント', up: 1, pts: [[0.6, -1], [-0.6, 0], [0.6, 1]],
      done: ['こぶんが できた', 'こぶんが ふえた', '大家族に なった'], note: ['小さい。役に 立たない', 'けんかは しない', '家賃は 1人分で お願いします'], sus: '何人で 住んでるの？' },
    { id: 'sing', mark: 'ぎゃくの く', name: 'うたう', inc: 'ラララバイエル', up: 1, pts: [[-0.6, -1], [0.6, 0], [-0.6, 1]],
      done: ['うたいだした', '声が でかくなった', '熱唱している'], note: ['歌詞は 考え中', 'となりの 人も 知ってる曲', 'アンコールは ない'], sus: '歌声が 外まで……？' },
    { id: 'flip', mark: 'くるりん', name: 'さかさま', inc: 'クルリンパドス', up: 0, pts: curve(40, function (k) {
      if (k < 0.3) return [k / 0.3 - 1, 0.5];
      if (k > 0.7) return [(k - 0.7) / 0.3, 0.5];
      const a = (k - 0.3) / 0.4 * TAU; return [Math.sin(a) * 0.5, Math.cos(a) * 0.5];
    }),
      done: ['さかさまに なった', 'さかさまの さかさまに', 'また さかさまに'], note: ['中身は こぼれない 魔法つき', 'つまり ふつう', 'もう どっちでも いい'], sus: '上下 これで あってる？' },
    { id: 'float', mark: 'まる', name: 'うく', inc: 'フワフワール', up: 1, pts: curve(30, function (k) { return [Math.sin(k * TAU), -Math.cos(k * TAU)]; }),
      done: ['すこし ういた', 'けっこう ういた', 'かなり ういた'], note: ['下を そうじしやすい', '本人は 高い所が にがて', '飛ぶとは 言っていない'], sus: '床から はなれて……？' },
    { id: 'hat', mark: '三角', name: 'ぼうしが のる', inc: 'ハッピバスデル', up: 1, pts: [[0, -0.9], [0.95, 0.75], [-0.95, 0.75], [0, -0.9]],
      done: ['ぼうしを かぶった', 'ぼうしが 2だんに', 'ぼうしが 3だんに'], note: ['誕生日では ない', 'めでたさは 変わらない', 'めでたさの 限界'], sus: '今日 だれかの 誕生日？' },
    { id: 'pixel', mark: '四角', name: 'カクカク', inc: 'アラビットス', up: 0, pts: [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85], [-0.85, -0.85]],
      done: ['カクカクに なった', 'もっと カクカクに', 'ほぼ 四角に'], note: ['容量が へった', '通信が 悪いわけではない', '心の目で 見てください'], sus: 'メガネが くもってる？' },
    { id: 'rainbow', mark: '星', name: 'にじいろ', inc: 'ギンギラギスト', up: 1, pts: star,
      done: ['にじいろに なった', '派手に なった', 'おちつかない色に'], note: ['性能は そのまま', '自分では 見えていない', '売り場で うくタイプ'], sus: 'なんか 光って なかった？' },
    { id: 'spin', mark: 'うずまき', name: 'まわる', inc: 'グルグリウス', up: 1, pts: curve(60, function (k) { const a = k * TAU * 2.6, r = 0.08 + k * 0.92; return [Math.cos(a) * r, Math.sin(a) * r]; }),
      done: ['ゆっくり まわりだした', '回転が はやまった', '目が まわる はやさに'], note: ['回っても 何も 起きない', '発電は していない', 'とめ方は 知らない'], sus: 'いま 回って なかった？' },
    { id: 'wobble', mark: '波', name: 'ぐにゃぐにゃ', inc: 'ナミナミナール', up: 0, pts: curve(40, function (k) { return [k * 2 - 1, -Math.sin(k * TAU * 1.5) * 0.34]; }),
      done: ['ゆらゆら しだした', 'ぐにゃぐにゃに', 'ほぼ ワカメに'], note: ['波の力を むだづかい', 'かたさは 気持ちの問題', 'だしは 出ない'], sus: 'なんか やわらかく ない？' },
    { id: 'shake', mark: 'いなずま', name: 'ふるえる', inc: 'ブルブルガタス', up: 0, pts: [[0.35, -1], [-0.5, 0.1], [0.45, -0.1], [-0.35, 1]],
      done: ['ふるえだした', 'ガタガタ しだした', '通知が 止まらない ようす'], note: ['さむい わけではない', 'マッサージには 弱い', '本人にも 理由は 不明'], sus: 'さっき 地震 あった？' },
    { id: 'hair', mark: 'ぐちゃぐちゃ', name: 'けが はえる', inc: 'モジャモジャハン', up: 1, pts: curve(12, function (k) { const i = Math.round(k * 12); return [i % 2 ? 0.95 : -0.95, i / 6 - 1]; }),
      done: ['うっすら 毛が はえた', '毛深く なった', 'もっさもさに なった'], note: ['さわると 意外と かたい', '冬は 助かる', 'シャンプー代が かかる'], sus: '毛が 落ちてるけど……？' },
    { id: 'ghost', mark: '8の字', name: 'すける', inc: 'スケスケルトン', up: 0, pts: curve(40, function (k) { const a = k * TAU; return [Math.sin(a * 2) * 0.55, -Math.cos(a)]; }),
      done: ['うっすら すけた', 'だいぶ すけた', 'ほとんど いない'], note: ['むこうが 見える。壁だった', 'ぶつかると ふつうに 痛い', '存在感は ある'], sus: 'ここ、何か 置いてた？' }
  ];

  /* adj: チラシでの呼び方 / talk: 家具どうしの世間話 / land: かけられた大家さんのひとこと */
  const EX = {
    dot: ['目が 多い', '世の中 よく見える', 'なんだか\nよく 見えるねえ'],
    tall: ['のっぽな', '天井が ちかい', 'この部屋\n天井 低いねえ'],
    short: ['ぺたんこな', '床が ちかい', '床が 近いねえ'],
    wide: ['ふとめの', 'ズボンが きつい', '最近 ごはんが\nおいしくてねえ'],
    tilt: ['かたむいた', 'まっすぐって なに？', 'この部屋\nかたむいてない？'],
    legs: ['あるきまわる', 'コンビニ 行ける', '足が 軽いねえ！'],
    arms: ['手を ふる', '拍手が できる', '肩が らくだねえ'],
    copy: ['子だくさんな', '子が できまして', 'うしろに\nだれか いる？'],
    sing: ['うるさい', 'のどが かれた', '♪や〜ちん〜\nら〜らら〜'],
    flip: ['さかさまの', '頭に 血が のぼる', '頭に 血が\nのぼるねえ'],
    float: ['地に足の つかない', '地面、冷たかったな', '腰が 軽いねえ！'],
    hat: ['めでたい', '帽子、似あう？', '頭が\nあったかいねえ'],
    pixel: ['画質の あらい', 'わたし、あらい？', '老眼かねえ……'],
    rainbow: ['まぶしい', 'まぶしくて ごめん', '今日は 顔色が\nいいって 言われる'],
    spin: ['目が まわる', '酔ってきた', '景色が よく\n変わるねえ'],
    wobble: ['ぐにゃぐにゃな', '骨が ない', '体が やわらかく\nなったねえ'],
    shake: ['ふるえる', '止め方 しらない？', '冷えるねえ\nこの部屋'],
    hair: ['毛深い', '床屋 どこ？', '毛布 いらず\nだねえ'],
    ghost: ['すけた', 'だれも 気づかない', '影が うすいって\n言われるよ']
  };
  SPELLS.forEach(function (s) { s.adj = EX[s.id][0]; s.talk = EX[s.id][1]; s.land = EX[s.id][2]; });

  /* 家具の ねがいごと（お手本の形と いっしょに出る） */
  const WISH = {
    dot: '外が 見たい', tall: '棚の上が 見たい', short: '目立ちたくない', wide: '貫禄が ほしい', tilt: 'ななめに かまえたい',
    legs: 'あるいて みたい', arms: 'だれかに 手を ふりたい', copy: 'ひとりは さみしい', sing: '1曲 歌いたい', flip: '人生を 変えたい',
    float: '床が 冷たい', hat: 'だれか 祝って', pixel: '細かいことは 忘れたい', rainbow: 'もっと 目立ちたい', spin: 'うしろも 見たい',
    wobble: '体が かたい', shake: '肩こりが ひどい', hair: 'さむい。毛が ほしい', ghost: 'きょうは 休みたい'
  };
  SPELLS.forEach(function (s) { s.wish = WISH[s.id]; });
  /* ねがいを かなえると もらえる、しょぼい お礼（家具ごとに1つ） */
  const GIFT = {
    moon: '月の じゃり', clock: '3分（サバの ぶん）', lamp: '40ワットの ぬくもり', sock: '右足の 思い出', cactus: 'とげ 1本', broom: 'ほこり ひとつかみ',
    fridge: '麦茶の 氷', tv: '録画した 砂あらし', table: 'だれかの ごはんつぶ', kettle: 'さゆ ひとくち', hat: 'ハトの 予約券', fan: 'ぬるい 風',
    cat: 'ぬけ毛 ひとたば', daikon: '葉っぱの はしっこ'
  };
  LIST.forEach(function (o) { o.gift = GIFT[o.id]; });

  /* テレビの見出し用の 短い名前（4文字まで。小さい画面でも読めるように） */
  const TV_O = { moon: '月', clock: 'とけい', lamp: '電球', sock: 'くつした', cactus: 'サボテン', broom: 'ほうき', fridge: '冷蔵庫', tv: 'テレビ', table: 'ちゃぶ台', kettle: 'やかん', hat: 'ぼうし', fan: '扇風機', cat: 'ネコ', daikon: '大根' };
  const TV_S = {
    dot: 'めざめる', tall: 'のびる', short: 'ちぢむ', wide: 'ふとる', tilt: 'かたむく', legs: 'あし発生', arms: 'うで発生', copy: 'ふえる', sing: 'うたう', flip: 'さかさま',
    float: 'うく', hat: 'めでたい', pixel: 'カクカク', rainbow: 'にじ色', spin: 'まわる', wobble: 'ゆらゆら', shake: 'ふるえる', hair: '毛深い', ghost: 'すける'
  };
  LIST.forEach(function (o) { o.tv = TV_O[o.id]; });
  SPELLS.forEach(function (s) { s.tv = TV_S[s.id]; });

  /* 合体魔法：2つの呪文が同じ相手に重なると起きる */
  const COMBOS = [
    { id: 'walk', a: 'legs', b: 'float', name: '空中さんぽ', note: 'あしを 動かす 意味は ない' },
    { id: 'taiso', a: 'legs', b: 'arms', name: 'あさの たいそう', note: 'ハンコは もらえない' },
    { id: 'disco', a: 'sing', b: 'rainbow', name: 'ひとりディスコ', note: '天井から 玉が 出た' },
    { id: 'choir', a: 'sing', b: 'copy', name: '家族がっしょう団', note: '指揮者は いない' },
    { id: 'fur', a: 'hair', b: 'spin', name: '毛玉たいふう', note: 'そうじは あなたの 担当' },
    { id: 'ufo', a: 'spin', b: 'float', name: '未確認飛行家具', note: 'すでに 確認されている' },
    { id: 'peek', a: 'dot', b: 'arms', name: 'いないいない ばあ', note: 'さっきから 見えている' },
    { id: 'rent', a: 'ghost', b: 'shake', name: 'うらめし家賃', note: 'はらえなかった 無念' },
    { id: 'party', a: 'hat', b: 'rainbow', name: 'おたんじょう会', note: 'だれのかは 不明' },
    { id: 'model', a: 'tall', b: 'legs', name: 'モデルあるき', note: '花道は たたみ 1枚ぶん' },
    { id: 'jelly', a: 'wobble', b: 'float', name: 'くらげ気分', note: 'さしません' },
    { id: 'cmd', a: 'pixel', b: 'arms', name: 'コマンド待ち', note: 'ろくな 選択肢が ない' },
    { id: 'orbit', a: 'copy', b: 'spin', name: 'こぶん衛星', note: '重力は 気持ちの問題' },
    { id: 'dog', a: 'dot', b: 'hair', name: 'いぬっぽい', note: 'お手は しない' },
    { id: 'enka', a: 'tilt', b: 'sing', name: 'しみじみ演歌', note: '部屋の中に 雪が ふる' },
    { id: 'sumo', a: 'wide', b: 'shake', name: 'どすこい', note: 'ふむたびに みんな はねる' },
    { id: 'break', a: 'flip', b: 'spin', name: '頭で まわる人', note: 'サングラスは 自前' },
    { id: 'scrub', a: 'short', b: 'hair', name: 'たわし', note: 'たたみが すこし きれいに' }
  ];

  return { LIST: LIST, SPELLS: SPELLS, COMBOS: COMBOS, rr: rr, ink: ink, el: el, line: line, K: K };
})();
