'use strict';
// ===== 記念写真 =====
// 📷 ボタン／Pキーで、いまの画面をポラロイド風の画像にする（通信はしない）。
// （main.js のあとに読みこむ。main.js の変数・関数はそのまま使える）
let photoURL = '', photoN = 0;
function photoCaption() {
  const P = PH[phase()];
  const list = stations.filter(s => !s.kind.startsWith('term'));
  let st = null;
  for (const s of (list.length ? list : stations)) if (!st || s.used > st.used) st = s;
  const cond = wx ? `${WX[wx.k].n}の${P.n}` : rainbowT > 0 ? 'にじの出た' + P.n : temp === 0 ? `こおりつく${P.n}` : temp === 2 ? `猛暑の${P.n}` : P.n;
  const tail = ['', 'にて', 'の思い出', 'で一枚'][(Math.random() * 4) | 0];
  return st ? `${st.name}駅、${cond}${tail}` : `${BW().n}線、${cond}`;
}
function takePhoto() {
  if (!started) return;
  initAudio();
  $('bCam').classList.remove('glow');
  // シャッター音
  noise(0.04, { ft: 'highpass', freq: 2500, vol: 0.25 }); noise(0.06, { ft: 'bandpass', freq: 1400, vol: 0.2, when: 0.08 });
  tone(1800, 0.05, { type: 'square', vol: 0.03, when: 0.08 });
  const fl = $('flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
  try {
    draw();
    const s = Math.min(2, 760 / cssW);
    const iw = Math.round(cssW * s), ih = Math.round(cssH * s);
    const pad = Math.round(16 * s), cap = Math.round(84 * s);
    const pc = document.createElement('canvas');
    pc.width = iw + pad * 2; pc.height = ih + pad + cap;
    const g = pc.getContext('2d');
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, pc.width, pc.height);
    g.drawImage(cv, 0, 0, cv.width, cv.height, pad, pad, iw, ih);
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.strokeRect(pad + 0.5, pad + 0.5, iw - 1, ih - 1);
    // フィルムカメラ風の日付
    const P = PH[phase()], h = hour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
    const dt = `${dayN}日目 ${hh}:${mm ? mm : '00'}`;
    g.font = `bold ${Math.round(15 * s)}px ui-monospace,"Courier New",monospace`;
    g.textAlign = 'right'; g.textBaseline = 'bottom';
    g.shadowColor = 'rgba(255,120,0,.9)'; g.shadowBlur = 6 * s;
    g.fillStyle = '#ffa020'; g.fillText(dt, pad + iw - 12 * s, pad + ih - 10 * s);
    g.shadowBlur = 0;
    // お題をたっせいしてすぐの写真には、記念のハンコ
    if (qLast && time - qLast.t < 40) {
      const r = 46 * s, cx = pad + r + 12 * s, cy = pad + r + 12 * s;
      g.save();
      g.translate(cx, cy); g.rotate(-0.22);
      g.globalAlpha = 0.88;
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#e23a5c'; g.lineWidth = 4 * s;
      g.beginPath(); g.arc(0, 0, r - 2 * s, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 1.5 * s;
      g.beginPath(); g.arc(0, 0, r - 8 * s, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e23a5c'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${Math.round(11 * s)}px system-ui,sans-serif`;
      g.fillText('お題たっせい', 0, -r * 0.5);
      g.font = `${Math.round(24 * s)}px system-ui,sans-serif`;
      g.fillText(qLast.ic, 0, -r * 0.05);
      let f3 = 11 * s;
      g.font = `bold ${f3}px system-ui,sans-serif`;
      while (g.measureText(qLast.txt).width > r * 1.6 && f3 > 6) { f3 -= 0.5; g.font = `bold ${f3}px system-ui,sans-serif`; }
      g.fillText(qLast.txt, 0, r * 0.45);
      if (qStreak >= 2) { // 連続たっせい中ならリボン
        g.globalAlpha = 1;
        g.fillStyle = '#ff6a3a';
        g.beginPath(); g.moveTo(-r * 0.95, r * 0.72); g.lineTo(r * 0.95, r * 0.72); g.lineTo(r * 0.8, r * 1.02); g.lineTo(r * 0.95, r * 1.32); g.lineTo(-r * 0.95, r * 1.32); g.lineTo(-r * 0.8, r * 1.02); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.font = `bold ${Math.round(12 * s)}px system-ui,sans-serif`;
        g.fillText(`🔥${qStreak}連続たっせい`, 0, r * 1.02);
      }
      g.restore();
    }
    // 連続記録（右上）
    if (qBestStreak >= 2 || qStreak >= 2) {
      g.font = `bold ${Math.round(13 * s)}px ui-monospace,"Courier New",monospace`;
      g.textAlign = 'right'; g.textBaseline = 'top';
      g.shadowColor = 'rgba(255,120,0,.9)'; g.shadowBlur = 6 * s;
      g.fillStyle = '#ffa020';
      g.fillText(`🔥BEST ${qBestStreak}${qStreak >= 2 ? ` NOW ${qStreak}` : ''}`, pad + iw - 12 * s, pad + 10 * s);
      g.shadowBlur = 0;
    }
    // キャプション
    const capT = photoCaption();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#e23a5c';
    let fs = 22 * s;
    g.font = `bold ${fs}px system-ui,sans-serif`;
    while (g.measureText(capT).width > iw - 20 * s && fs > 10) { fs -= 1; g.font = `bold ${fs}px system-ui,sans-serif`; }
    g.fillText(capT, pc.width / 2, pad + ih + cap * 0.36);
    let ride = 0; for (const p of train.seats) if (p) ride++;
    const info = `🍧 かき氷登山鉄道 ${BW().n}線　${stations.length}駅・のべ乗客${total}人・${LV().n}${train.n}両編成` + (questN ? `・🎯お題${questN}回` : '');
    let fs2 = 13 * s;
    g.font = `${fs2}px system-ui,sans-serif`;
    while (g.measureText(info).width > iw - 20 * s && fs2 > 8) { fs2 -= 1; g.font = `${fs2}px system-ui,sans-serif`; }
    g.fillStyle = '#567'; g.fillText(info, pc.width / 2, pad + ih + cap * 0.72);
    photoURL = pc.toDataURL('image/png');
    photoN++;
    $('pImg').src = photoURL;
    setTimeout(() => { $('photo').classList.remove('hide'); }, 180);
    if (P) led(`📷 ${capT}`);
  } catch (e) { toast('📷 写真をつくれませんでした', true); }
}
function savePhoto() {
  if (!photoURL) return;
  try {
    const a = document.createElement('a');
    a.href = photoURL;
    a.download = `kakigori_rail_day${dayN}_${photoN}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    toast('💾 写真を保存しました', true);
  } catch (e) { toast('画像を長押しして保存してください', true); }
  sfxClick();
}
function closePhoto() { $('photo').classList.add('hide'); sfxClick(); }
$('bCam').addEventListener('click', () => { revealUI(false); takePhoto(); });
$('pSave').addEventListener('click', savePhoto);
$('pClose').addEventListener('click', closePhoto);
$('photo').addEventListener('click', e => { if (e.target === $('photo')) closePhoto(); });
window.addEventListener('keydown', e => {
  if ((e.key === 'p' || e.key === 'P') && started) { if ($('photo').classList.contains('hide')) takePhoto(); else closePhoto(); }
  else if (e.key === 'Escape' && !$('photo').classList.contains('hide')) closePhoto();
});
