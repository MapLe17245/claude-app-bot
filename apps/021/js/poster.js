'use strict';
/* 学校案内：結果を 1まいの画像にする（端末の中だけで作る。どこにも送らない） */

function fitTxt(c, s, x, y, size, max, col, al) {
  c.font = '900 ' + size + 'px ' + FONT; const w = c.measureText(s).width;
  txt(c, s, x, y, w > max ? size * max / w : size, col, al);
}
// a：アルバムと同じ形 {n:校名, s:点, f:階, ok:開校か, p:プリン, l:部屋の並び}
function drawPoster(a, quote, rank) {
  const W = 720, H = 1000, cv = el('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), P = PUDS.find(p => p.id === a.p) || PUDS[0], part = (w, h) => { const q = el('canvas'); q.width = w; q.height = h; return q; };
  box(c, 0, 0, W, H, '#b98149'); box(c, 12, 12, W - 24, H - 24, '#fff8e6');
  box(c, 12, 12, W - 24, 108, '#2f5b4a'); box(c, 12, 120, W - 24, 6, '#ffdf86');
  txt(c, a.ok ? '開校の お知らせ' : '廃校の お知らせ', W / 2, 68, 50, '#fbfdf4');
  // 校章と校名
  const cr = part(128, 128); drawCrest(cr, a.l); c.drawImage(cr, 36, 146, 124, 124);
  fitTxt(c, a.n, 178, 190, 42, 506, '#4a2a16', 'left');
  fitTxt(c, a.ok ? 'プリンは さいごまで 起きませんでした' : a.fly ? 'プリンが 起きて、高度 ' + a.fly + 'mまで 飛びました' : 'プリンが 起きたため 閉校します', 178, 240, 24, 506, '#8a5a2c', 'left');
  // 写真
  const ph = part(640, 272); drawPhoto(ph, a.l, P, null, !a.ok); box(c, 34, 290, 652, 284, '#d9c79c'); box(c, 32, 286, 656, 284, '#ffffff'); c.drawImage(ph, 40, 292, 640, 272);
  // 点数と はんこ
  fitTxt(c, a.s.toLocaleString('ja-JP') + '点', 40, 626, 60, 340, '#d2452f', 'left');
  fitTxt(c, a.f + '階建て', 400, 632, 34, 150, '#4a2a16', 'left');
  const st = part(144, 144); drawStamp(st, rank); c.drawImage(st, 566, 556, 124, 124);
  // 校歌
  const ly = songOf(a.l), y0 = 684;
  c.fillStyle = '#2f5b4a'; rr(c, 32, y0, W - 64, 186, 12); c.fill();
  txt(c, '校歌', 58, y0 + 28, 22, '#ffe48a', 'left');
  ly.forEach((l, i) => fitTxt(c, l.s, 124, y0 + 30 + i * 42, 26, 540, i === ly.length - 1 ? '#ffe48a' : '#e9f2e4', 'left'));
  // プリンの ひとこと
  drawPudIcon(c, P, 616, 966, 52, 0.4);
  fitTxt(c, quote, 40, 906, 25, 500, '#4a2a16', 'left');
  fitTxt(c, 'プリン校舎を起こすな', 40, 952, 34, 490, '#d2452f', 'left');
  return cv;
}
// 投稿用の 文章。端末の コピー機能に わたすだけで、どこにも 送らない
function posterText(a) {
  return '「' + a.n + '」を 建てた。\n' + a.f + '階建て・' + a.s.toLocaleString('ja-JP') + '点・' + (a.ok ? 'プリンは 最後まで 起きず、開校' : 'プリンが 起きて 廃校' + (a.fly ? '（校舎は 高度' + a.fly + 'mまで 飛んだ）' : '')) + '\n校歌「' + songOf(a.l)[0].s + '」\n#プリン校舎を起こすな';
}
function copyText(s, done) {
  const old = () => { // 新しい 方法が つかえない ときの コピー
    const t = el('textarea'); let ok = false; t.value = s; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text';
    document.body.appendChild(t); try { t.select(); t.setSelectionRange(0, s.length); ok = document.execCommand('copy'); } catch (e) {} t.remove(); done(ok);
  };
  try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(s).then(() => done(true), old); return; } } catch (e) {}
  old();
}
let copyT = 0;
function copyPoster(a) {
  copyText(posterText(a), ok => {
    const b = $('pCopy'); if (ok) SFX.stamp(); else SFX.no();
    b.textContent = ok ? 'コピーした！ はりつけて つかえます' : 'コピーできなかった…'; clearTimeout(copyT); copyT = setTimeout(() => { b.textContent = COPY_BTN; }, 2200);
  });
}
const COPY_BTN = '投稿用の 文章を コピー';
function openPoster(a, quote, rank) {
  try {
    const url = drawPoster(a, quote, rank).toDataURL('image/png');
    $('pImg').src = url; $('pSave').href = url;
    $('poster').classList.add('on'); $('poster').scrollTop = 0; SFX.stamp();
  } catch (e) { SFX.no(); }
}
