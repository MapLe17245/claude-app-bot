'use strict';
// ===== 起動 =====
// いちばん最後に読みこむ。ここより前のファイル（sound.js → main.js → quest.js → guide.js → fx.js → … → photo.js）の関数がそろってから動かす
load();
resize();
initGrid();
resize();
computeSurface(0);
detect();
buildBar();
$('bTemp').firstChild.textContent = TEMPS[temp][0];
// はじめての人（ガイドがまだ）だけ、右上のアイコンの下に名前を出す
// 開始カードの間から📷はかくし、路線図はうすく（最初にさわるものを「こする」だけに）
if (!tutDone) { document.body.classList.add('newbie'); $('bMap').classList.add('dim'); $('bCam').classList.add('hide'); }
window.addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (!AC) return;
  try {
    if (document.hidden) { if (shaveGain) shaveGain.gain.setValueAtTime(0, AC.currentTime); if (railGain) railGain.gain.setValueAtTime(0, AC.currentTime); AC.suspend().catch(() => {}); }
    else AC.resume().catch(() => {});
  } catch (e) { /* noop */ }
});
requestAnimationFrame(frame);
