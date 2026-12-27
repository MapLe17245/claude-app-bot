/* 品物・人物の絵（すべてコードで描く） */
(() => {
  'use strict';
  const INK = '#33203d';
  const TAU = Math.PI * 2;
  const cache = {};
  const path = s => cache[s] || (cache[s] = new Path2D(s));

  // --- 描画の小道具 ---
  function paint(g, f, s, w) {
    if (f) { g.fillStyle = f; g.fill(); }
    if (s) { g.strokeStyle = s; g.lineWidth = w || 2; g.stroke(); }
  }
  function C(g, x, y, r, f, s, w) { g.beginPath(); g.arc(x, y, r, 0, TAU); paint(g, f, s, w); }
  function E(g, x, y, rx, ry, rot, f, s, w) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); paint(g, f, s, w); }
  function D(g, d, f, s, w) {
    const p = path(d);
    if (f) { g.fillStyle = f; g.fill(p); }
    if (s) { g.strokeStyle = s; g.lineWidth = w || 2; g.lineJoin = g.lineCap = 'round'; g.stroke(p); }
  }
  // かんたんな顔  mood: 0ふつう 1にっこり 2むすっ 3びっくり
  function face(g, x, y, d, mood, col) {
    col = col || INK;
    g.lineCap = 'round';
    if (mood === 1) {
      g.strokeStyle = col; g.lineWidth = 1.8;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * d, y + 1, 2.4, Math.PI, TAU); g.stroke(); }
    } else {
      C(g, x - d, y, mood === 3 ? 2.4 : 1.8, col); C(g, x + d, y, mood === 3 ? 2.4 : 1.8, col);
    }
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath();
    if (mood === 2) g.arc(x, y + 7, 2.6, Math.PI * 1.1, Math.PI * 1.9);
    else if (mood === 3) g.arc(x, y + 5, 2, 0, TAU);
    else g.arc(x, y + 2.5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  }
  function beard(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    D(g, 'M-8,0 Q-9,9 0,17 Q9,9 8,0 Q4,3 0,1 Q-4,3 -8,0Z', '#fff', INK, 1.5);
    g.restore();
  }
  function brows(g, x, y, d) {
    D(g, `M${x - d - 4},${y + 2} Q${x - d},${y - 3} ${x - d + 4},${y + 1}`, null, '#fff', 3);
    D(g, `M${x + d - 4},${y + 1} Q${x + d},${y - 3} ${x + d + 4},${y + 2}`, null, '#fff', 3);
  }
  function crown(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    D(g, 'M-9,5 L-10,-5 L-4,0 L0,-8 L4,0 L10,-5 L9,5Z', '#ffd23e', INK, 1.8);
    C(g, 0, 1.5, 1.6, '#f0446a');
    g.restore();
  }

  // --- 花 ---
  function petals(g, n, r, pr, c1, c2) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      E(g, Math.cos(a) * r, Math.sin(a) * r, pr * 1.25, pr * 0.85, a, i % 2 ? c1 : c2, INK, 1.6);
    }
  }
  const flower = [
    g => { D(g, 'M0,-13 Q14,2 8,11 Q0,18 -8,11 Q-14,2 0,-13Z', '#b9773f', INK, 2); D(g, 'M-1,-7 Q-7,2 -4,9', null, '#e0ab70', 2); face(g, 1, 4, 3.6, 0); },
    g => { D(g, 'M0,14 Q1,4 0,-3', null, '#3f9b4c', 4); D(g, 'M0,-2 Q-4,-15 -18,-11 Q-15,1 0,-2Z', '#6fd06a', INK, 2); D(g, 'M0,-2 Q4,-15 18,-11 Q15,1 0,-2Z', '#8be07a', INK, 2); D(g, 'M-12,16 Q0,7 12,16Z', '#8a5a3a', INK, 2); },
    g => { D(g, 'M0,18 Q2,8 0,0', null, '#3f9b4c', 4); D(g, 'M1,13 Q10,2 16,7 Q12,15 1,13Z', '#6fd06a', INK, 1.8); D(g, 'M0,-18 Q14,-6 7,4 Q0,9 -7,4 Q-14,-6 0,-18Z', '#ff8fb8', INK, 2); D(g, 'M0,-16 Q-3,-5 1,4', null, '#ffc6dc', 2); D(g, 'M-8,1 Q0,12 8,1 Q4,5 0,2 Q-4,5 -8,1Z', '#59b95a', INK, 1.6); },
    g => { petals(g, 8, 12, 7, '#ff6fa3', '#ff9cc2'); C(g, 0, 0, 9, '#ffd95a', INK, 1.8); face(g, 0, -1, 3.4, 1); },
    g => { petals(g, 8, 13, 7, '#b79ad6', '#d2bde8'); C(g, 0, 0, 10, '#f4dfb0', INK, 1.8); face(g, 0, -1, 3.6, 0); brows(g, 0, -5, 4); beard(g, 0, 4, 0.9); }
  ];

  // --- タマゴ ---
  function hen(g, body, elder) {
    D(g, 'M-6,15 L-8,20 M5,15 L7,20', null, '#f39a2e', 2.6);
    D(g, 'M-17,-3 Q-22,-11 -14,-10 Q-6,2 1,-9 Q4,-19 12,-14 Q17,-9 13,2 Q12,16 -2,16 Q-16,15 -17,-3Z', body, INK, 2);
    D(g, 'M2,-13 Q1,-20 6,-17 Q9,-23 12,-17 Q17,-18 14,-11Z', elder ? '#c77a86' : '#f0405c', INK, 1.6);
    D(g, 'M14,-8 L21,-5 L14,-3Z', '#ffb02e', INK, 1.5);
    C(g, 9, -8, 1.8, INK);
    D(g, 'M-9,3 Q-4,11 3,4', null, INK, 1.8);
  }
  const egg = [
    g => { D(g, 'M0,-17 Q13,-6 13,4 Q12,17 0,17 Q-12,17 -13,4 Q-13,-6 0,-17Z', '#fff4dc', INK, 2); C(g, -5, -4, 2, '#efcf9b'); C(g, 6, 9, 2.4, '#efcf9b'); C(g, 5, -7, 1.5, '#efcf9b'); face(g, 0, 3, 4, 0); },
    g => { D(g, 'M-4,13 L-5,18 M4,13 L5,18', null, '#f39a2e', 2.4); C(g, 0, 0, 14, '#ffe053', INK, 2); D(g, 'M-3,-13 Q-2,-19 1,-14 Q4,-19 4,-13', null, INK, 1.8); C(g, -5, -3, 1.9, INK); C(g, 5, -3, 1.9, INK); D(g, 'M-3,0 L3,0 L0,5Z', '#ff9a2e', INK, 1.4); D(g, 'M-14,1 Q-19,5 -12,8 M14,1 Q19,5 12,8', '#ffe053', INK, 1.8); },
    g => hen(g, '#ffffff', false),
    g => { hen(g, '#cfc8d4', true); beard(g, 14, -3, 0.62); D(g, 'M4,-11 L12,-13', null, '#fff', 3); D(g, 'M20,19 L20,2 Q20,-3 15,-1', null, '#8b5a34', 2.6); },
    g => {
      D(g, 'M-20,12 Q-14,4 -10,-2 Q-4,-20 10,-18 Q21,-15 20,-6 Q19,0 9,0 Q13,14 4,17 L-8,17 Q-14,15 -20,12Z', '#58c08a', INK, 2);
      D(g, 'M-12,1 L-16,-5 L-8,-6 L-9,-13 L-2,-12 L0,-20 L6,-17', '#f0405c', INK, 1.6);
      C(g, 10, -11, 2.4, '#fff', INK, 1.4); C(g, 10.6, -11, 1, INK);
      D(g, 'M8,-3 L10,-6 L12,-3 L14,-6 L16,-3 L18,-5', null, '#fff', 1.8);
      D(g, 'M8,5 Q13,4 13,8', null, INK, 1.8); C(g, -4, 7, 2, '#3c9a6b'); C(g, 1, 11, 1.6, '#3c9a6b');
    }
  ];

  // --- バナナ ---
  const BN = 'M-13,-16 L-8,-18 Q-3,2 17,3 Q20,7 15,11 Q-14,17 -13,-16Z';
  const banana = [
    g => { D(g, BN, '#8fd15a', INK, 2); D(g, 'M-9,-7 Q-6,8 11,8', null, '#6bb040', 1.8); },
    g => { D(g, BN, '#ffdf3d', INK, 2); D(g, 'M-9,-7 Q-6,8 11,8', null, '#e6b820', 1.8); face(g, -3, 1, 3, 1); },
    g => { D(g, BN, '#6b4a35', INK, 2); C(g, -7, -4, 2, '#3c2a22'); C(g, 2, 7, 2.6, '#3c2a22'); C(g, 10, 6, 1.6, '#3c2a22'); D(g, 'M-6,-20 Q-9,-24 -5,-27 M4,-8 Q1,-12 5,-16', null, '#b98cff', 2); },
    g => {
      D(g, 'M-3,18 Q0,4 -2,-6 L4,-6 Q4,6 5,18Z', '#a87545', INK, 2);
      D(g, 'M1,-7 Q-10,-20 -20,-6 Q-9,-10 1,-7Z', '#54b65a', INK, 1.8); D(g, 'M1,-7 Q12,-20 21,-6 Q10,-10 1,-7Z', '#6fd06a', INK, 1.8);
      D(g, 'M1,-7 Q-4,-20 6,-22 Q8,-12 1,-7Z', '#8be07a', INK, 1.8);
      D(g, 'M5,-4 Q14,-2 12,8 Q8,7 5,-4Z', '#ffdf3d', INK, 1.5); D(g, 'M-1,-4 Q-10,-2 -9,8 Q-4,7 -1,-4Z', '#ffdf3d', INK, 1.5);
    },
    g => {
      D(g, 'M-9,-4 Q-24,14 -12,19 L16,19 Q22,10 9,-4Z', '#e8365d', INK, 2);
      D(g, 'M-7,-14 Q-10,8 -4,17 Q2,21 8,15 Q12,0 6,-14 Q0,-18 -7,-14Z', '#ffdf3d', INK, 2);
      crown(g, 0, -17, 0.95); face(g, 0, -3, 3.4, 0); D(g, 'M-5,2 Q-2,0 0,2 Q2,0 6,2', null, INK, 2);
    }
  ];

  // --- 宿題プリント ---
  function sheet(g, c) { g.save(); g.rotate(-0.1); g.beginPath(); g.rect(-13, -16, 26, 32); paint(g, c, INK, 2); }
  const paper = [
    g => { sheet(g, '#ffffff'); face(g, 0, -1, 4, 0, '#b8b3c2'); g.restore(); },
    g => { sheet(g, '#ffffff'); D(g, 'M-9,-10 L4,-10 M-9,-4 L9,-4 M-9,2 L9,2 M-9,8 L3,8', null, '#8791b5', 1.8); g.restore(); D(g, 'M4,14 L15,-2 L19,1 L8,16 L3,18Z', '#ffc83d', INK, 1.6); },
    g => { sheet(g, '#ffffff'); D(g, 'M-9,8 L9,8 M-9,12 L5,12', null, '#8791b5', 1.6); D(g, 'M-6,-10 Q3,-14 1,-7 L-3,-5 Q5,-5 1,1 Q-2,4 -7,1', null, '#ee2f45', 2.6); D(g, 'M-9,5 L8,4', null, '#ee2f45', 1.8); g.restore(); D(g, 'M12,-12 Q16,-6 12,-4 Q8,-6 12,-12Z', '#7cc8ff', INK, 1.3); },
    g => { g.beginPath(); g.rect(-11, -13, 22, 27); paint(g, '#d9b878', INK, 2); D(g, 'M-5,-8 L-5,8 M0,-8 L0,4 M5,-8 L5,9', null, '#5d3d24', 1.8); for (const y of [-15, 15]) { E(g, 0, y, 15, 3.6, 0, '#c29a56', INK, 1.8); C(g, -16, y, 2.4, '#7b4a2a', INK, 1.2); C(g, 16, y, 2.4, '#7b4a2a', INK, 1.2); } },
    g => {
      for (let i = 0; i < 10; i++) { g.save(); g.rotate(i / 10 * TAU); D(g, 'M-2.5,-17 L0,-25 L2.5,-17Z', '#fff2a0'); g.restore(); }
      g.beginPath(); g.rect(-16, -18, 32, 36); paint(g, '#f3b929', INK, 2); g.beginPath(); g.rect(-11, -13, 22, 26); paint(g, '#fff8e2', INK, 1.5);
      D(g, 'M-7,-8 L6,-8 M-7,-3 L7,-3', null, '#8791b5', 1.6); C(g, 0, 5, 5, '#ee2f45'); D(g, 'M0,2 L0,8 M-3,5 L3,5', null, '#fff', 1.6);
    }
  ];

  // --- 石 ---
  const ST = 'M-15,9 Q-19,-4 -7,-10 Q4,-15 13,-6 Q19,4 13,11 Q0,15 -15,9Z';
  const stone = [
    g => { g.save(); g.scale(0.8, 0.8); D(g, ST, '#a9a7b5', INK, 2.4); D(g, 'M-9,-3 Q-4,-8 3,-7', null, '#d5d3de', 2.4); g.restore(); face(g, 0, 1, 4, 0); },
    g => { D(g, ST, '#a9a7b5', INK, 2); D(g, 'M-14,-2 Q-9,-12 0,-12 Q10,-12 14,-3 Q9,-1 7,-5 Q3,2 -1,-4 Q-6,3 -14,-2Z', '#76b84d', INK, 1.6); D(g, 'M3,-12 L3,-18 M3,-16 Q8,-21 9,-16 Q7,-13 3,-15', '#9adf62', '#4b8b36', 1.6); face(g, 0, 4, 4, 1); },
    g => { D(g, 'M-14,3 L-12,18 L12,18 L14,3Z', '#c98b4e', INK, 2); D(g, 'M-14,9 L14,9 M-13,14 L13,14', null, '#8b5a34', 2); g.save(); g.translate(0, -5); g.scale(0.92, 0.86); D(g, ST, '#8d8a9c', INK, 2.2); g.restore(); face(g, 0, -6, 4, 2); },
    g => { D(g, 'M-17,-5 L-9,-14 L9,-14 L17,-5 L0,16Z', '#8be9ff', INK, 2); D(g, 'M-17,-5 L17,-5 M-9,-14 L-5,-5 L0,16 L5,-5 L9,-14', null, '#e9fcff', 1.8); D(g, 'M15,-19 L17,-14 L22,-12 L17,-10 L15,-5 L13,-10 L8,-12 L13,-14Z', '#fff'); },
    g => { C(g, 0, 0, 13, '#f2895b', INK, 2); D(g, 'M-12,-4 Q0,-1 12,-5 M-12,4 Q0,8 12,3', null, '#ffc08a', 3); g.save(); g.rotate(-0.35); g.beginPath(); g.ellipse(0, 0, 22, 6, 0, -0.15, Math.PI + 0.15); g.strokeStyle = INK; g.lineWidth = 5.5; g.stroke(); g.strokeStyle = '#ffe38a'; g.lineWidth = 3; g.stroke(); g.restore(); face(g, 0, -4, 4, 0); }
  ];

  // --- ネコ ---
  function catHead(g, c, y, r, mood) {
    D(g, `M${-r},${y - r * 0.2} L${-r * 0.9},${y - r * 1.35} L${-r * 0.2},${y - r * 0.9}Z`, c, INK, 1.8);
    D(g, `M${r},${y - r * 0.2} L${r * 0.9},${y - r * 1.35} L${r * 0.2},${y - r * 0.9}Z`, c, INK, 1.8);
    E(g, 0, y, r * 1.1, r * 0.95, 0, c, INK, 1.8);
    face(g, 0, y - 1, r * 0.42, mood);
    D(g, `M${-r * 0.8},${y + 2} L${-r * 1.5},${y} M${r * 0.8},${y + 2} L${r * 1.5},${y}`, null, INK, 1.2);
  }
  const cat = [
    g => { E(g, 0, 10, 7, 6, 0, '#ffb765', INK, 1.8); catHead(g, '#ffb765', -2, 9, 3); },
    g => { D(g, 'M9,14 Q20,12 17,2', null, INK, 6); D(g, 'M9,14 Q20,12 17,2', null, '#ffb765', 3); E(g, 0, 9, 10, 9, 0, '#ffb765', INK, 1.8); catHead(g, '#ffb765', -6, 10, 0); D(g, 'M-2,-14 L-2,-11 M2,-14 L2,-11', null, '#d9802e', 2); },
    g => { E(g, 0, 5, 19, 15, 0, '#ffb765', INK, 2); E(g, 0, 9, 11, 9, 0, '#fff0d8'); catHead(g, '#ffb765', -7, 10, 1); },
    g => { D(g, 'M9,14 Q20,12 17,2', null, INK, 6); D(g, 'M9,14 Q20,12 17,2', null, '#ddd6e2', 3); E(g, 0, 9, 11, 9, 0, '#ddd6e2', INK, 1.8); catHead(g, '#ddd6e2', -6, 10, 0); brows(g, 0, -10, 4.5); beard(g, 0, 0, 0.8); },
    g => { E(g, 0, -21, 10, 3, 0, null, '#ffe14d', 2.6); E(g, -11, 15, 9, 5, 0, '#fff', INK, 1.5); E(g, 11, 15, 9, 5, 0, '#fff', INK, 1.5); E(g, 0, 8, 10, 9, 0, '#ffe58a', INK, 1.8); E(g, 0, 16, 11, 5, 0, '#fff'); catHead(g, '#ffe58a', -6, 10, 1); C(g, 0, 4, 2.8, '#f0405c', INK, 1.2); }
  ];

  // --- カップ麺 ---
  function cup(g) {
    D(g, 'M-13,-6 L-9,17 L9,17 L13,-6Z', '#fff6e6', INK, 2);
    D(g, 'M-12,-1 L-11.4,3 L11.4,3 L12,-1Z M-10,11 L-9.6,14 L9.6,14 L10,11Z', '#f0644a');
  }
  const ramen = [
    g => { cup(g); E(g, 0, -7, 14, 4.5, 0, '#ffd23e', INK, 2); D(g, 'M12,-8 L19,-11 L17,-5Z', '#ffd23e', INK, 1.5); face(g, 0, 5, 4, 0); },
    g => { cup(g); E(g, 0, -7, 14, 5, 0, '#ffd98a', INK, 2); D(g, 'M-10,-7 Q-7,-12 -4,-7 Q-1,-12 2,-7', null, '#e0a444', 1.8); C(g, 6, -9, 4, '#fff', INK, 1.4); C(g, 6, -9, 1.6, '#ff8fb8'); D(g, 'M-6,-15 Q-10,-19 -6,-23 M2,-16 Q-2,-20 2,-24', null, '#fff', 2.2); face(g, 0, 6, 4, 1); },
    g => { cup(g); D(g, 'M-15,-4 Q-21,-18 -5,-18 Q2,-25 10,-18 Q21,-14 15,-3 Q13,8 9,-1 Q5,10 1,-1 Q-4,14 -8,-1 Q-13,9 -15,-4Z', '#ffd98a', INK, 1.8); D(g, 'M-13,-9 Q-7,-15 -1,-9 Q5,-3 12,-10 M-7,-15 Q0,-19 8,-14', null, '#e0a444', 1.8); face(g, 0, -7, 4.5, 2); },
    g => { D(g, 'M-9,-6 L-10,-16 M0,-6 L0,-20 M9,-6 L10,-15', null, '#e0a444', 4); C(g, -11, -15, 7, '#8be07a', INK, 1.6); C(g, 11, -14, 7, '#6fd06a', INK, 1.6); C(g, 0, -20, 8.5, '#a6e86e', INK, 1.6); cup(g); E(g, 0, -7, 14, 4, 0, '#ffd98a', INK, 1.8); C(g, -3, -22, 1.6, '#ff6f8f'); C(g, 12, -16, 1.6, '#ff6f8f'); C(g, -12, -13, 1.6, '#ff6f8f'); face(g, 0, 6, 4, 0); },
    g => {
      D(g, 'M17,18 L19,-20 M22,18 L25,-19', null, '#b5623a', 2.8);
      D(g, 'M-13,0 Q-19,20 -9,18 Q-5,22 0,18 Q5,22 9,18 Q19,20 13,0Z', '#ffd98a', INK, 1.8);
      D(g, 'M-9,8 Q-11,14 -8,16 M-3,9 Q-4,15 -2,17 M3,9 Q4,15 2,17 M9,8 Q11,14 8,16', null, '#e0a444', 1.8);
      C(g, 0, -3, 13, '#ffe6b0', INK, 2); face(g, 0, -4, 4.4, 0); D(g, 'M-9,3 Q-4,-1 0,3 Q4,-1 9,3', null, '#e0a444', 3); crown(g, 0, -18, 1);
    }
  ];

  // --- 雪だるま ---
  function bucket(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(r || 0); D(g, 'M-7,4 L-5,-6 L5,-6 L7,4Z', '#e5506d', INK, 1.6); g.restore(); }
  const snow = [
    g => { C(g, 0, 0, 13, '#f4fbff', INK, 2); D(g, 'M8,7 Q3,11 -4,9', null, '#bcdcf0', 2.4); face(g, -1, -1, 4, 0); },
    g => { D(g, 'M-9,6 L-20,-1 M9,6 L20,-1', null, '#8a5a3a', 2.6); C(g, 0, 8, 12, '#f4fbff', INK, 2); C(g, 0, -7, 9.5, '#f4fbff', INK, 2); bucket(g, 0, -18, 0); face(g, 0, -8, 3.6, 1); D(g, 'M0,-6 L7,-4.500 L0,-3.500Z', '#ff9a2e', INK, 1); C(g, 0, 6, 1.5, INK); C(g, 0, 12, 1.5, INK); },
    g => { D(g, 'M-9,-6 Q-10,-17 0,-17 Q9,-17 10,-5 Q21,2 19,13 Q10,19 0,16 Q-12,20 -19,12 Q-18,1 -9,-6Z', '#e2f4ff', INK, 2); bucket(g, 4, -18, 0.4); face(g, -1, -7, 3.8, 2); D(g, 'M-13,5 Q-10,10 -13,12 Q-16,10 -13,5Z M12,3 Q15,8 12,10 Q9,8 12,3Z', '#8fd3ff'); C(g, 1, 8, 1.5, INK); },
    g => { E(g, 0, 8, 21, 9, 0, '#8fd3ff', INK, 2); D(g, 'M-14,6 Q-8,2 -2,3', null, '#e9fcff', 2.4); bucket(g, 9, 0, 0.7); face(g, -4, 8, 3.8, 0); },
    g => {
      const cs = ['#f0446a', '#ff9a2e', '#ffe14d', '#59b95a', '#4aa3f0', '#9a6be0'];
      g.lineCap = 'butt';
      g.beginPath(); g.arc(0, 8, 21, Math.PI, TAU); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0, 8, 21 - i * 2.6, Math.PI, TAU); g.strokeStyle = cs[i]; g.lineWidth = 2.9; g.stroke(); }
      for (const s of [-1, 1]) { E(g, s * 14, 10, 9, 6.5, 0, '#fff', INK, 1.6); face(g, s * 14, 8, 2.8, 1); }
    }
  ];

  // --- 牛乳 ---
  const milk = [
    g => { D(g, 'M-10,-7 L-10,17 L10,17 L10,-7 L5,-15 L-5,-15Z', '#ffffff', INK, 2); D(g, 'M-10,-7 L10,-7', null, INK, 1.8); D(g, 'M-6,-19 L6,-19 L5,-15 L-5,-15Z', '#4aa3f0', INK, 1.6); D(g, 'M-9,10 Q-5,6 0,10 Q5,14 9,10 L9,16 L-9,16Z', '#4aa3f0'); face(g, 0, 1, 4, 0); },
    g => { D(g, 'M6,-10 L15,-24', null, INK, 5); D(g, 'M6,-10 L15,-24', null, '#d5d3de', 2.6); D(g, 'M-14,-7 L-10,16 L10,16 L14,-7Z', '#ffc6dc', INK, 2); D(g, 'M-15,-7 Q-12,-15 -4,-12 Q2,-19 7,-12 Q15,-13 15,-7Z', '#ffffff', INK, 1.8); C(g, -4, -14, 3, '#f0405c', INK, 1.3); face(g, 0, 3, 4, 1); },
    g => { D(g, 'M-19,2 L12,-14 Q19,-8 19,2Z', '#ffe98a', INK, 2); D(g, 'M-19,2 L19,2 L19,15 L-19,15Z', '#ffd23e', INK, 2); C(g, -12, 9, 2.6, '#e0a020'); C(g, 13, 11, 2, '#e0a020'); C(g, 9, -5, 2.4, '#e0b840'); face(g, 0, 7, 4, 0); },
    g => { D(g, 'M-19,4 L12,-12 Q19,-6 19,4Z', '#f3f0dc', INK, 2); D(g, 'M-19,4 L19,4 L19,17 L-19,17Z', '#e6e6cf', INK, 2); for (const q of [[-13, 12, 2.6], [14, 13, 2.2], [9, -3, 2.6], [15, 7, 1.6]]) C(g, q[0], q[1], q[2], '#5f8fc4'); face(g, 0, 9, 5, 0); C(g, -5, 9, 4, null, INK, 1.4); C(g, 5, 9, 4, null, INK, 1.4); D(g, 'M-1,9 L1,9', null, INK, 1.4); D(g, 'M-14,-12 L0,-18 L14,-12 L0,-6Z', '#3d3459', INK, 1.6); D(g, 'M11,-12 L13,-4', null, '#ffd23e', 2); },
    g => { D(g, 'M6,-18 Q-17,-18 -17,2 Q-16,18 4,18 Q12,18 16,11 Q0,12 -1,-2 Q-1,-13 6,-18Z', '#ffe98a', INK, 2); C(g, -10, 8, 2.4, '#e0b840'); C(g, -2, 13, 1.8, '#e0b840'); g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.arc(-8, -2, 2.6, 0.1, Math.PI - 0.1); g.stroke(); D(g, 'M12,-10 L13.500,-5.500 L18,-4 L13.500,-2.500 L12,2 L10.500,-2.500 L6,-4 L10.500,-5.500Z', '#fff', INK, 1); }
  ];

  // --- 貯金箱 ---
  function pigBody(g, c, w, mood) {
    D(g, 'M-7,11 L-7,17 M7,11 L7,17', null, INK, 6);
    D(g, `M${-w * 0.75},-7 L${-w * 0.7},-17 L${-w * 0.2},-11Z M${w * 0.75},-7 L${w * 0.7},-17 L${w * 0.2},-11Z`, c, INK, 1.8);
    E(g, 0, 2, w, 13, 0, c, INK, 2);
    face(g, 0, -3, 7, mood);
    E(g, 0, 3, 5.5, 4, 0, '#ff8fa8', INK, 1.5); C(g, -2, 3, 1, INK); C(g, 2, 3, 1, INK);
    D(g, 'M-4,-9.500 L4,-9.500', null, INK, 2.4);
  }
  function coin(g, x, y) { C(g, x, y, 5, '#ffd23e', INK, 1.5); D(g, `M${x},${y - 2} L${x},${y + 2}`, null, '#b57a10', 1.6); }
  const pig = [
    g => pigBody(g, '#ffc6d4', 14, 0),
    g => { coin(g, 0, -15); pigBody(g, '#ffb0c4', 15, 1); coin(g, -15, 15); },
    g => { coin(g, -6, -15); coin(g, 6, -16); coin(g, 0, -20); pigBody(g, '#ff9cb6', 21, 2); },
    g => { pigBody(g, '#ffd23e', 17, 1); D(g, 'M-12,-3 Q-11,-7 -7,-8', null, '#fff6c8', 2.6); },
    g => {
      D(g, 'M-20,-6 L0,-21 L20,-6Z', '#ff9cb6', INK, 2); D(g, 'M-20,13 L20,13 L20,18 L-20,18Z', '#d9cfe0', INK, 1.8);
      for (const x of [-15, 15]) { g.beginPath(); g.rect(x - 3, -6, 6, 19); paint(g, '#fff6e6', INK, 1.6); }
      E(g, 0, 4, 10, 9, 0, '#ffb0c4', INK, 1.8); face(g, 0, 0, 5, 1); E(g, 0, 5, 4, 3, 0, '#ff8fa8', INK, 1.2); coin(g, 0, -12);
    }
  ];

  window.ITEMS = {
    milk: { name: '牛乳', col: '#fff3c0', draw: milk, st: ['牛乳', 'ヨーグルト', 'チーズ', '青かび博士', 'お月さま'], say: ['', 'おなかにいい！', 'のび〜るやつだ', '講義が始まった', '夜が明るくなる'] },
    pig: { name: '貯金箱', col: '#ffb0c4', draw: pig, st: ['貯金箱', '小銭ブタ', '満腹ブタ', '金のブタ', 'ブタ銀行'], say: ['', 'ちゃりん♪', 'おもくなったね', 'まぶしいブタだ', '口座つくれた'] },
    flower: { name: '花', col: '#ff8fb8', draw: flower, st: ['たね', 'ふたば', 'つぼみ', '満開', '花じいさん'], say: ['', '育てるぞ〜！', '咲くとこ見たい', '満開だ〜！', '花に説教された'] },
    egg: { name: 'タマゴ', col: '#ffe053', draw: egg, st: ['タマゴ', 'ひよこ', 'にわとり', '長老どり', '先祖がえり'], say: ['', 'ぴよぴよ！', '朝が早くなる', '鳥に敬語使った', 'うちで飼えるかな'] },
    banana: { name: 'バナナ', col: '#ffdf3d', draw: banana, st: ['青バナナ', 'バナナ', '黒バナナ', 'バナナの木', 'バナナ王'], say: ['', '食べごろだ！', '逆にあまい', '家に植えよう', 'ひれふしました'] },
    paper: { name: '宿題', col: '#ffffff', draw: paper, st: ['白紙', '宿題', '赤点', '古文書', '国宝'], say: ['', 'やらなきゃ…', '見なかったことに', '読めない…', '宿題が国宝に!?'] },
    stone: { name: '石', col: '#8be9ff', draw: stone, st: ['石ころ', 'こけ石', '漬物石', 'ダイヤ', '惑星'], say: ['', 'しっとりしてる', '漬けるぞー！', 'まぶしっ！', '重力がすごい'] },
    cat: { name: 'ネコ', col: '#ffb765', draw: cat, st: ['子ネコ', 'ネコ', 'もちネコ', '長老ネコ', 'ネコ神さま'], say: ['', 'にゃーん', 'もっちもちだ', '人生相談した', '拝んどこ'] },
    ramen: { name: 'カップ麺', col: '#ffc46b', draw: ramen, st: ['カップ麺', '食べごろ', 'のびのび麺', '麺の森', '麺大王'], say: ['', 'いただきます！', 'スープが消えた', '森林浴してくる', 'すすれません…'] },
    snow: { name: '雪玉', col: '#cfeeff', draw: snow, st: ['雪玉', '雪だるま', 'とけかけ', '水たまり', '虹'], say: ['', '冷蔵庫あけて！', 'がんばれ…！', 'さっきまで彼が…', '虹が届いた!?'] }
  };
  window.ITEM_KEYS = ['flower', 'egg', 'milk', 'banana', 'snow', 'paper', 'stone', 'ramen', 'cat', 'pig'];

  window.drawItem = (g, type, stage, s, rot) => {
    const it = window.ITEMS[type];
    if (!it) return;
    g.save();
    if (rot) g.rotate(rot);
    g.scale(s, s);
    it.draw[Math.max(0, Math.min(4, stage))](g);
    g.restore();
  };

  // 図鑑の説明文
  window.ITEM_MEMO = {
    milk: ['賞味期限はきょうまで。部長の前では無意味', 'スプーンは最初から刺さっていた', 'ネズミの部活から入部届がとどいた', '専門は自分。講義は長く、かおりは強い', '月がチーズ、ではない。チーズが月になった'],
    pig: ['まだ空っぽ。ふると部員の夢の音がする', '利子が1円ついた。ものすごく喜んでいる', '入れたのは10円。あとは時間がかせいだ', '割るに割れない。いちばん困る貯金箱', '窓口は鼻のところ。3時に閉まる'],
    flower: ['まだ何者でもない。いちばん自由な時期', '葉が2枚。どちらが先輩かでもめている', '咲く直前。話しかけると照れてひらく', '今がいちばん。本人もわかっている', '「最近の花は水をほしがりすぎる」が口ぐせ'],
    egg: ['中で寝ている。起こすと5分だけ待たされる', '生後1周。もう部長を親だと思っている', '毎朝4時に鳴く。屋上なので町じゅう起きる', 'つえは近所の人が勝手にくれた', '熟成しすぎて一周した。草しか食べない'],
    banana: ['かたい。くぎは打てなかった', '食べごろは、部長の時間で0.8秒', '見た目で損をしている。味は最高', '食べそびれた結果、増えた', '国民はすべてバナナ。税もバナナ'],
    paper: ['名前だけ書いた。今日はよくやった', '提出は、きのうだったらしい', '点数より、紙のやぶれが気になる', '解読班いわく「連立方程式」', '展示のため、返却できません'],
    stone: ['ひろった場所に帰りたがっている', '水やり不要。でも霧吹きはよろこぶ', '白菜の上が定位置。腰は強い', 'ひとまわしで値段が8けたふえた', '住民がいるかもしれないので、投げないで'],
    cat: ['まわっても酔わない。ひげが優秀', '注文した人のひざを、即日占領', '重さは変わらず、やわらかさだけ3倍', '3丁目の道はぜんぶ知っている', 'おさい銭はかつおぶしで受けつけ中'],
    ramen: ['お湯はまだ。夢だけ入っている', 'ふたの上の重しは、部長が食べた', '麺のほうが、スープを飲んだ', 'きのこも生えた。ほぼ里山', '「すするな、敬え」とおっしゃる'],
    snow: ['手が冷たい。投げるなら今', 'バケツは園芸部の備品。返してほしい', '本人は「やせただけ」と言っている', 'バケツだけが、彼を覚えている', '水たまりが空にのぼった。いい話']
  };

  // 何周するとどれだけ時間が進むか [画面に出すことば, 年]（1周〜4周）
  const DAY = 1 / 365;
  window.ITEM_AGE = {
    flower: [null, ['1週間後', 7 * DAY], ['2か月後', 60 * DAY], ['3か月後', 90 * DAY], ['80年後', 80]],
    egg: [null, ['3週間後', 21 * DAY], ['半年後', 0.5], ['30年後', 30], ['1億年後', 1e8]],
    milk: [null, ['8時間後', DAY / 3], ['半年後', 0.5], ['20年後', 20], ['45億年後', 45e8]],
    banana: [null, ['5日後', 5 * DAY], ['2週間後', 14 * DAY], ['3年後', 3], ['300年後', 300]],
    snow: [null, ['10分後', 0], ['2時間後', 0], ['半日後', DAY / 2], ['翌朝', DAY]],
    paper: [null, ['翌日', DAY], ['1週間後', 7 * DAY], ['800年後', 800], ['1200年後', 1200]],
    stone: [null, ['10年後', 10], ['100年後', 100], ['10億年後', 10e8], ['46億年後', 46e8]],
    ramen: [null, ['3分後', 0], ['1時間後', 0], ['50年後', 50], ['500年後', 500]],
    cat: [null, ['1年後', 1], ['5年後', 5], ['20年後', 20], ['1000年後', 1000]],
    pig: [null, ['1年後', 1], ['10年後', 10], ['50年後', 50], ['200年後', 200]]
  };
  // 年の数を「46億83年」のように読めることばにする
  window.yearText = y => {
    if (!(y >= 1)) {
      const d = Math.round((y || 0) * 365);
      return d >= 60 ? Math.round(d / 30) + 'か月' : d >= 1 ? d + '日' : '数時間';
    }
    const n = Math.floor(y + 1e-6), a = Math.floor(n / 1e8), b = Math.floor((n % 1e8) / 1e4), c = n % 1e4;
    return (a ? a.toLocaleString() + '億' : '') + (b ? b + '万' : '') + (c ? c : '') + '年';
  };

  // 回しているあいだ、部長の名札に出す年数。lap は小数つきの周回数（2.5 なら、2周めと3周めのまん中）
  // 周の変わり目では ITEM_AGE と同じ長さになり、そのあいだは、けたがどんどん上がるように進む
  const MIN = 1 / 525600; // 1分（年の単位）
  const SHORT = { snow: [0, 10 * MIN, 120 * MIN], ramen: [0, 3 * MIN, 60 * MIN] }; // ITEM_AGE では 0 にしている、短い時間
  window.meterText = (type, lap) => {
    const at = n => {
      const s = SHORT[type] && SHORT[type][n], a = window.ITEM_AGE[type][n];
      return Math.max(MIN, s || (a ? a[1] : 0));
    };
    const s = Math.max(0, Math.min(4, Math.floor(lap))), f = Math.max(0, Math.min(1, lap - s));
    let y = at(4);
    if (s === 0) y = at(1) * Math.pow(f, 8);
    else if (s < 4) y = at(s) * Math.pow(at(s + 1) / at(s), f);
    const m = y / MIN + 1e-4 + y * 1e-3, d = m / 1440; // ちょうどの数が、計算の誤差で1つ小さく出ないように、少しだけ足す
    if (m < 60) return Math.floor(m) + '分';
    if (d < 1) return Math.floor(m / 60) + '時間';
    if (d < 60) return Math.floor(d) + '日';
    if (y < 0.9999) return Math.floor(d / 30) + 'か月';
    const n = y * (1 + 1e-9) + 1e-6;
    return n < 1e4 ? Math.floor(n) + '年' : n < 1e8 ? Math.floor(n / 1e4) + '万年' : Math.floor(n / 1e8) + '億年';
  };
  // 遊んでいたほんとうの時間（「1分12秒」）
  window.clockText = sec => {
    const n = Math.max(1, Math.round(sec || 0)), m = Math.floor(n / 60), s = n % 60;
    return (m ? m + '分' : '') + (s || !m ? s + '秒' : '');
  };

  // 進んだ年の長さを、身近なことにたとえる（20年より短いときは空）
  const YEAR_NOTE = [
    [20, '赤ちゃんが、大人になる時間'],
    [70, '人の一生ぶんの時間'],
    [300, '町が、まるごと入れかわる時間'],
    [1000, '千年杉ができあがる時間'],
    [1e8, '恐竜の時代までもどれる時間'],
    [45e8, '地球が、もう1つできる時間'],
    [138e8, '宇宙を、はじめからやり直せる時間']
  ];
  window.yearNote = y => {
    let s = '';
    for (const q of YEAR_NOTE) if (y >= q[0]) s = q[1];
    return s;
  };

  // お客さんが来たときに言う、ほしい理由（1周〜4周）
  window.ITEM_ASK = {
    milk: ['', 'おなかの調子が…', 'パンだけ焼いた', '講義を受けたい', '今夜、暗くて'],
    pig: ['', 'おつりがほしい', '旅行に行きたい', '玄関がさびしい', '近所に銀行がない'],
    flower: ['', 'いちから育てたい', '咲く瞬間が見たい', 'きょう記念日で', '人生相談したい'],
    egg: ['', 'ふわふわがほしい', '目覚ましが壊れた', '敬語の練習に', '博物館の者です'],
    banana: ['', 'おやつ忘れた', 'ケーキに使うの', '日かげがほしい', '王に会いにきた'],
    paper: ['', '今夜やるから…', '反省したい', '研究してるんだ', '提出、まにあう？'],
    stone: ['', 'いやされたい', '白菜を買いすぎた', 'プロポーズ用に', '引っこし先に'],
    cat: ['', 'ネコをください', '枕がほしい', '道に迷ってて', 'お願いごとが…'],
    ramen: ['', '3分も待てない', '量をふやしたい', '森に行きたい', '弟子入りしたい'],
    snow: ['', '友だちがほしい', '見守りたい', '顔を洗いたい', '空がさびしい']
  };

  // 買い出し画面に届く、お客さんからの手紙（1周〜4周の品の、その後）
  window.LETTERS = {
    milk: ['スプーンが、どうしても抜けません', 'ネズミが、行儀よく列を作っています', '講義が3時間目に入りました。助けて', 'ベランダで満ち欠けします。洗たく物が困ります'],
    pig: ['1日1円、まじめに働いています', '入れたお金より、ごはん代が高いです', 'まぶしいので、毛布をかけて寝かせています', '家に行列ができました。みんな通帳を持っています'],
    flower: ['3枚めの葉を出すか、会議中だそうです', '朝5時に咲きました。寝てて見のがしました', '記念日は、花のほうが喜んでいました', 'うちの門限が5時になりました。花が決めました'],
    egg: ['ずっとついてきます。会社にも来ました', '毎朝4時に鳴きます。止めるボタンはどこですか', '食卓で、いちばんいい席にすわっています', '散歩のひもが足りません。あと40メートルください'],
    banana: ['帰り道で食べました。おいしかったです', 'ケーキが真っ黒です。でも大好評です', '床を抜けました。下の階の人も収かく中です', '家来になりました。わりと楽しいです'],
    snow: ['冷蔵庫をあけると、手をふってくれます', '会うたびに小さくなります。本人は前向きです', 'バケツに毎朝「おはよう」と言っています', '玄関から空まで出ています。すべって出社します'],
    paper: ['ちゃんともらったのに、まだやっていません', '冷蔵庫に貼ったら、家族会議になりました', '先生が「読めないので満点」と言いました', '提出できません。先生が、入場券を買って見に来ます'],
    stone: ['毎晩、霧吹きをしています。きのう笑いました', '白菜が、ひと晩で400年ぶん漬かりました', '指輪にしたら、重くて手が上がりません', '小さな月が回りはじめました。名前を募集中です'],
    ramen: ['食べごろすぎて、もったいなくて見ています', 'どんぶりを7つ使いました。まだあります', 'きのこ狩りに来ませんか。うちの台所です', '弟子入りしました。まず湯をわかせと言われました'],
    cat: ['ひざから動きません。3日立てていません', '枕にしたら、朝には床までのびていました', '駅への道を聞いたら、人生の道を教わりました', 'おさい銭箱がいっぱいです。全部かつおぶしです']
  };

  // 続けてぴったり届けたときの、部長のひとこと（名前はアルファベット順でつなぐ）
  window.DUOS = {
    'egg+milk': 'プリンの予感がする', 'egg+ramen': '月見にしよう', 'banana+milk': 'それ、混ぜていい？',
    'cat+paper': '宿題、ふまれるよ', 'cat+milk': 'ネコがそっちを見てる', 'cat+cat': 'ネコが2ひき…平和だ',
    'paper+pig': '宿題は貯金できないよ', 'snow+stone': '雪合戦に石はだめ', 'ramen+snow': '冷やし中華かな',
    'paper+paper': '宿題、多すぎない？', 'banana+snow': 'かき氷バナナ味だね', 'paper+stone': '重しにちょうどいい',
    'cat+pig': 'ネコに小判だ', 'ramen+stone': 'ふたの重し、助かる', 'milk+ramen': 'まろやかになりそう',
    'pig+stone': 'どっちも重い。親近感', 'pig+pig': '景気がいいね', 'egg+egg': 'うみたて？ うみ昔？',
    'egg+flower': 'お花見弁当だね', 'flower+milk': '花にはお水でいいよ', 'milk+milk': '背がのびそう。背、ないけど',
    'banana+banana': 'すべらないでね', 'banana+egg': 'ホットケーキの気分', 'egg+snow': '冷やしすぎると、かえらないよ',
    'snow+snow': '重ねたら、雪だるまだ', 'ramen+ramen': '替え玉、いっちょう', 'stone+stone': '積むと、いいことあるかも',
    'paper+ramen': '宿題中の夜食だね', 'cat+stone': '日なたの石、ネコが好き', 'cat+ramen': 'ネコ舌、気をつけて', 'banana+pig': 'おやつは300円まで'
  };

  // 育ち具合ごとの動き。[縦のゆれ, 横の伸び, 縦の伸び, かたむき]
  const HOP = { egg: [1, 2, 3], cat: [1, 3], snow: [1], ramen: [4], pig: [1, 3] };
  const SOFT = { cat: [2], ramen: [2], snow: [2, 3], banana: [2], milk: [1, 2], pig: [2] };
  window.itemMotion = (type, stage, t) => {
    if (HOP[type] && HOP[type].includes(stage)) { const h = Math.abs(Math.sin(t * 8)); return [-h * 5, 1 + (1 - h) * 0.09, 1 - (1 - h) * 0.09, 0]; }
    if (SOFT[type] && SOFT[type].includes(stage)) { const k = Math.sin(t * 7) * 0.1; return [0, 1 + k, 1 - k, 0]; }
    if (stage === 4) return [Math.sin(t * 3) * 2.5, 1, 1, 0];
    if (type === 'flower' && stage > 0) return [0, 1, 1, Math.sin(t * 5) * 0.14];
    return [0, 1, 1, 0];
  };
  // 品物のうしろに出る光（最終段階だけ）
  window.drawRays = (g, t) => {
    g.save(); g.rotate(t * 0.9); g.fillStyle = 'rgba(255,236,130,.55)';
    for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, -36); g.lineTo(6, -36); g.closePath(); g.fill(); }
    g.restore();
  };
  function spark(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
  // 品物の手前に出る小さな動き
  window.drawAura = (g, type, stage, t) => {
    g.save();
    if (((type === 'stone' || type === 'pig') && stage === 3) || (stage === 4 && type !== 'flower' && type !== 'egg')) {
      for (let i = 0; i < 3; i++) { const k = (t * 1.3 + i / 3) % 1, a = i * 2.3 + Math.floor(t * 1.3 + i / 3) * 1.7; spark(g, Math.cos(a) * 19, Math.sin(a) * 17, 7 * Math.sin(k * Math.PI), '#fff'); }
    } else if (type === 'flower' && stage >= 3) {
      for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; g.globalAlpha = 1 - k; E(g, -8 + i * 8 + Math.sin(t * 4 + i) * 5, 6 + k * 26, 3.6, 2.2, t * 3 + i, stage === 4 ? '#d2bde8' : '#ff9cc2'); }
    } else if (type === 'snow' && stage === 2) {
      for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; g.globalAlpha = 1 - k; E(g, -11 + i * 11, 12 + k * 18, 2, 3.2, 0, '#8fd3ff'); }
    } else if (type === 'banana' && stage === 2) {
      for (let i = 0; i < 2; i++) { const a = t * (5 + i) + i * 3; C(g, Math.cos(a) * 20, -6 + Math.sin(a * 1.7) * 13, 1.9, INK); }
    } else if (type === 'ramen' && stage === 1) {
      for (let i = 0; i < 3; i++) { const k = (t * 0.9 + i / 3) % 1; g.globalAlpha = (1 - k) * 0.8; C(g, -7 + i * 7 + Math.sin(t * 4 + i) * 2, -14 - k * 18, 2 + k * 3.5, '#fff'); }
    } else if (type === 'egg' && stage === 2) {
      for (let i = 0; i < 2; i++) { const k = (t * 0.8 + i / 2) % 1; g.globalAlpha = 1 - k; E(g, -12 + i * 20 + Math.sin(t * 3 + i) * 6, k * 26, 4, 1.8, Math.sin(t * 4 + i), '#fff', INK, 0.8); }
    } else if (type === 'paper' && stage === 3) {
      for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; g.globalAlpha = (1 - k) * 0.7; C(g, -10 + i * 10, 14 + k * 14, 2.2, '#c29a56'); }
    }
    g.restore();
  };
  // 動きつきで描く。bare のときは、うしろの光を描かない（光だけ先に、別の所で描くとき）
  window.drawAlive = (g, type, stage, s, t, rot, bare) => {
    const m = window.itemMotion(type, stage, t);
    g.save(); g.scale(s, s);
    if (stage === 4 && !bare) window.drawRays(g, t);
    g.save(); g.translate(0, m[0]); g.rotate((rot || 0) + m[3]); g.scale(m[1], m[2]); window.drawItem(g, type, stage, 1); g.restore();
    window.drawAura(g, type, stage, t);
    g.restore();
  };

  // --- お客さん（足もとが原点、高さ約64） ---
  const SK = '#ffdcbf';
  function body(g, c) { D(g, 'M-6,-6 L-6,0 M6,-6 L6,0', null, INK, 5); D(g, 'M-12,-5 Q-14,-28 0,-30 Q14,-28 12,-5Z', c, INK, 2); }
  const people = [
    (g, m) => { D(g, 'M-17,-30 Q-20,-66 0,-66 Q20,-66 17,-30Z', '#5b3a5c', INK, 2); body(g, '#4a5fb0'); C(g, 0, -44, 14, SK, INK, 2); D(g, 'M-14,-46 Q-8,-60 2,-53 Q10,-52 14,-45 Q14,-61 0,-61 Q-14,-61 -14,-46Z', '#5b3a5c'); D(g, 'M-5,-29 L0,-22 L5,-29', '#ff6f8f', INK, 1.4); face(g, 0, -43, 5, m); },
    (g, m) => { body(g, '#3b4a63'); C(g, 0, -44, 14, SK, INK, 2); D(g, 'M-15,-45 L-17,-56 L-9,-56 L-6,-66 L1,-59 L9,-66 L10,-57 L17,-55 L14,-45 Q4,-54 -15,-45Z', '#e08a3a', INK, 1.8); face(g, 0, -42, 5, m); },
    (g, m) => { body(g, '#7d6b58'); C(g, 0, -44, 14, SK, INK, 2); D(g, 'M-14,-47 Q-12,-60 0,-60 Q12,-60 14,-47 Q8,-54 0,-54 Q-8,-54 -14,-47Z', '#8f8a96', INK, 1.6); face(g, 0, -43, 6, m); C(g, -6, -43, 5, null, INK, 1.6); C(g, 6, -43, 5, null, INK, 1.6); D(g, 'M-1,-43 L1,-43', null, INK, 1.6); D(g, 'M0,-29 L-3,-24 L0,-12 L3,-24Z', '#d9455f'); },
    (g, m) => { D(g, 'M-6,-6 L-7,0 M5,-6 L6,0', null, '#ff7f6b', 3.4); D(g, 'M-20,-12 Q-14,-34 -8,-46 Q-2,-62 9,-56 Q17,-50 12,-36 Q18,-6 -2,-5 Q-12,-5 -20,-12Z', '#a6b2cc', INK, 2); D(g, 'M-6,-38 Q4,-31 13,-37 L13,-31 Q4,-25 -9,-32Z', '#6cc79d'); D(g, 'M14,-48 L22,-44 L13,-42Z', '#f0c26a', INK, 1.5); C(g, 7, -49, 3.4, '#ff9a4d', INK, 1.4); C(g, 7, -49, m === 3 ? 2.2 : 1.4, INK); if (m === 1) D(g, 'M-16,-20 Q-30,-32 -26,-14', '#a6b2cc', INK, 1.8); D(g, 'M-10,-20 Q-2,-12 6,-20', null, INK, 1.8); },
    (g, m) => { D(g, 'M-16,-4 Q-20,-62 0,-62 Q20,-62 16,-4 Q11,-12 6,-4 Q0,-12 -6,-4 Q-11,-12 -16,-4Z', '#f1f3ff', INK, 2); face(g, 0, -42, 6, m); E(g, -10, -36, 3, 2, 0, '#ffb7c9'); E(g, 10, -36, 3, 2, 0, '#ffb7c9'); },
    (g, m) => { D(g, 'M-6,-8 L-6,0 M6,-8 L6,0', null, INK, 5); g.beginPath(); g.rect(-12, -29, 24, 23); paint(g, '#8fb6c4', INK, 2); C(g, 0, -18, 4, m === 2 ? '#ff5a5a' : '#ffe14d', INK, 1.5); D(g, 'M0,-58 L0,-66', null, INK, 2.4); C(g, 0, -67, 3, '#ff6f8f', INK, 1.5); g.beginPath(); g.rect(-16, -58, 32, 27); paint(g, '#c4dde5', INK, 2); g.beginPath(); g.rect(-12, -53, 24, 17); paint(g, '#22384a'); face(g, 0, -47, 5, m, '#7dffcf'); },
    // 視察の人（ボス）
    (g, m) => {
      body(g, '#2c2a3a'); D(g, 'M-5,-30 L0,-22 L5,-30Z', '#fff', INK, 1.2); D(g, 'M0,-24 L-2.500,-14 L0,-10 L2.500,-14Z', '#e5506d');
      C(g, 0, -44, 14, SK, INK, 2); face(g, 0, -43, 6, m);
      D(g, 'M-12,-48 L-1,-47 L-2,-40 L-9,-40Z M12,-48 L1,-47 L2,-40 L9,-40Z', '#1b1626', INK, 1.4); D(g, 'M-9,-46 L-6,-46 M4,-46 L7,-46', null, '#fff', 1.4);
      E(g, 0, -55, 19, 4, 0, '#3d3459', INK, 1.8); D(g, 'M-12,-56 Q-12,-68 0,-66 Q12,-68 12,-56Z', '#3d3459', INK, 1.8); D(g, 'M-11,-58 L11,-58', null, '#ffd23e', 2.4);
      g.save(); g.translate(-17, -18); g.rotate(-0.2); g.beginPath(); g.rect(-7, -10, 14, 19); paint(g, '#c98b4e', INK, 1.6); g.beginPath(); g.rect(-5, -7, 10, 14); paint(g, '#fff'); D(g, 'M-3,-3 L3,-3 M-3,1 L3,1 M-3,5 L1,5', null, '#8791b5', 1.2); g.restore();
    }
  ];
  window.PEOPLE_N = 6; // 最後の1人は視察専用
  window.drawPerson = (g, skin, mood) => people[skin % people.length](g, mood);

  // 園芸部員（プレイヤー）
  window.drawMember = (g, t, armsUp) => {
    D(g, 'M-6,-6 L-6,0 M6,-6 L6,0', null, INK, 5);
    // ぼうしの外を通して、頭の上で品物をささえる
    if (armsUp) D(g, 'M-10,-24 L-23,-46 L-13,-72 M10,-24 L23,-46 L13,-72', null, INK, 7);
    if (armsUp) D(g, 'M-10,-24 L-23,-46 L-13,-72 M10,-24 L23,-46 L13,-72', null, SK, 4);
    D(g, 'M-12,-5 Q-14,-28 0,-30 Q14,-28 12,-5Z', '#fff6e6', INK, 2);
    D(g, 'M-8,-5 L-7,-24 L7,-24 L8,-5Z', '#4fae62', INK, 1.6);
    C(g, 0, -41, 12, SK, INK, 2);
    face(g, 0, -39, 4.4, armsUp ? 0 : 1);
    E(g, 0, -47, 20, 5, 0, '#f0cc74', INK, 2);
    D(g, 'M-11,-48 Q-10,-60 0,-60 Q10,-60 11,-48Z', '#f0cc74', INK, 2);
    D(g, 'M-11,-49 Q0,-45 11,-49', null, '#e5506d', 3);
  };
})();
