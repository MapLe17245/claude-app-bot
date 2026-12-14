// かき氷登山鉄道 — 季節の演出（紅葉・粉雪・さくら・風鈴・季節の音）
// main.js のあとに読みこむ。ここの関数はループ（boot.js から動く）の中だけで呼ばれる。
// 使うもの（main.js / sound.js）：season, phase, seaFx, seaSnd, started, time, ctx, cssW, cssH, hash, tone
let furin = 0;
function updSea(dt) {
  if (seaFx > 0) seaFx -= dt;
  furin = Math.max(0, furin - dt);
  if (furinHint > 0) furinHint = season() === 0 ? Math.max(0, furinHint - dt) : 0;
  seaSnd -= dt;
  if (seaSnd > 0) return;
  seaSnd = 9 + Math.random() * 10;
  const z = season(), ph = phase();
  if (z === 0 && ph !== 3) { // 風鈴：ちりりん
    furin = 2.2;
    for (let k = 0; k < 3; k++) tone(2600 + Math.random() * 900, 1.3, { type: 'sine', vol: 0.025, when: k * (0.09 + Math.random() * 0.1) });
  } else if (z === 1 && ph >= 2) { // 鈴虫：リーンリーン
    for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) tone(4100, 0.035, { type: 'sine', vol: 0.014, when: r * 0.7 + k * 0.05 });
  } else if (z === 3 && ph <= 1) { // 春の小鳥
    tone(1150, 0.6, { to: 1500, type: 'sine', vol: 0.035, att: 0.1 });
    tone(1900, 0.12, { to: 1500, type: 'sine', vol: 0.035, when: 0.85 });
    tone(1700, 0.3, { to: 1250, type: 'sine', vol: 0.035, when: 1.02 });
  }
}
// 夏の風鈴はタップでも鳴る（ちりりん。たまに音がそろって「すずしい音」）
let furinN = 0, furinCool = 0, furinHint = 0;
// 風鈴の大きさ：スマホは少し大きめ、PCなど広い画面ではもっと大きく（小さすぎて何か分からなかった）
const furinS = () => Math.max(1.2, Math.min(2, cssW / 330));
function tapFurin(x, y) {
  const s = furinS();
  if (season() !== 0 || x < cssW - 26 - 20 * s || y > 44 * s) return false;
  const now = performance.now();
  if (now < furinCool) return true;
  furinCool = now + 180;
  furinN++;
  furinHint = 0;
  furin = 2.6;
  const lucky = furinN % 8 === 0;
  const base = lucky ? 2637 : 2400 + Math.random() * 1100;
  const n = lucky ? 5 : 3;
  for (let k = 0; k < n; k++) {
    const f = lucky ? base * Math.pow(2, [0, 4, 7, 12, 16][k] / 12) : base + Math.random() * 700;
    tone(f, lucky ? 1.8 : 1.3, { type: 'sine', vol: lucky ? 0.04 : 0.035, when: k * (lucky ? 0.11 : 0.08 + Math.random() * 0.08) });
  }
  return true;
}
function drawSea() {
  if (!started) return;
  const z = season(), burst = Math.max(0, Math.min(1, seaFx / 2));
  if (z === 0) { // 夏：右上に風鈴
    const s = furinS(), ax = cssW - 10 - 12 * s, sw = Math.sin(time * 7) * (0.05 + furin * 0.18);
    if (furinHint > 0) { // 何も触らずにいたときの「さわれるよ」の札（3.5秒）
      const al = Math.min(1, furinHint, 3.5 - furinHint) * 0.95, by = 20 * s + Math.sin(time * 6) * 2;
      ctx.save(); ctx.globalAlpha = Math.max(0, al);
      ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const t = '🎐 風鈴も鳴らせるよ 👉', w = ctx.measureText(t).width + 14;
      ctx.fillStyle = 'rgba(20,40,70,.82)'; rr(ax - 12 * s - w, by - 11, w, 22, 11); ctx.fill();
      ctx.fillStyle = '#fff6c0'; ctx.fillText(t, ax - 12 * s - 7, by + 1);
      ctx.restore();
    }
    ctx.save(); ctx.translate(ax, 0); ctx.scale(s, s); ctx.rotate(sw);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
    ctx.fillStyle = 'rgba(190,235,255,.75)';
    ctx.beginPath(); ctx.arc(0, 19, 7, Math.PI, 0); ctx.lineTo(7, 21); ctx.lineTo(-7, 21); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e23a5c'; ctx.fillRect(-4, 15, 2, 3); ctx.fillRect(2, 14, 2, 3);
    ctx.translate(0, 21); ctx.rotate(sw * 1.6);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 7); ctx.stroke();
    ctx.fillStyle = '#ffe08a'; ctx.fillRect(-3, 7, 6, 13);
    ctx.restore();
    return;
  }
  const n = Math.round((z === 2 ? 22 : 13) + burst * 26);
  for (let k = 0; k < n; k++) {
    const sp = z === 2 ? 16 + (k % 4) * 6 : 24 + (k % 5) * 7;
    const x = (hash(k + 0.21) * cssW + Math.sin(time * 0.9 + k * 1.7) * 22 + time * (z === 2 ? 4 : 14) + cssW * 2) % cssW;
    const y = (hash(k + 0.67) * cssH + time * sp) % (cssH + 16) - 8;
    if (z === 2) {
      ctx.fillStyle = `rgba(255,255,255,${0.55 + (k % 3) * 0.15})`;
      ctx.beginPath(); ctx.arc(x, y, 0.9 + (k % 3) * 0.55, 0, 7); ctx.fill();
      continue;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(time * (1 + (k % 3)) + k);
    ctx.scale(1, 0.55 + 0.45 * Math.sin(time * 3 + k));
    if (z === 1) {
      ctx.fillStyle = ['#e8452c', '#f08a1c', '#f2c21e', '#c8321e'][k % 4];
      ctx.beginPath();
      for (let j = 0; j < 5; j++) { // もみじ形（5つのとがり）
        const a = j * 1.2566 - 1.5708, b = a + 0.6283;
        ctx.lineTo(Math.cos(a) * 4.5, Math.sin(a) * 4.5); ctx.lineTo(Math.cos(b) * 1.8, Math.sin(b) * 1.8);
      }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = k % 3 ? 'rgba(255,190,210,.9)' : 'rgba(255,225,235,.95)';
      ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 2.1, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
}
