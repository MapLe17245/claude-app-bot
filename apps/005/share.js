// しゃっくり茸の森：結果のコピー（ネット通信なし・クリップボードに文字を入れるだけ）
// game.js から HicShare として使う。読めなかった時はコピーボタンを押しても「コピーできませんでした」になるだけ。
(function () {
  'use strict';

  // d = { score, newBest, rank, special, cured, perfects, sec, bestGap }
  function text(d) {
    var t = '【しゃっくり茸の森】' + d.score + '点' + (d.newBest ? '（ベスト更新！）' : '') + '\n';
    t += '称号：' + (d.rank || '');
    if (d.special) t += '／あだ名：' + d.special;
    t += '\n止めたヒック ' + d.cured + '回・PERFECT ' + d.perfects + '回・' + d.sec + '秒生きのびた';
    if (d.bestGap < 9) t += '\nいちばんギリギリ：ヒックの' + d.bestGap.toFixed(2) + '秒前';
    t += '\n#しゃっくり茸の森';
    return t;
  }

  // 古い方法（見えないテキスト欄を選んでコピー）
  function legacyCopy(str) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;-webkit-user-select:text;user-select:text;';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, str.length);
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    return ok;
  }

  // done(ok) は結果が分かった時に呼ぶ（すぐ or 少しあと）
  function copy(str, done) {
    var fallback = function () { done(legacyCopy(str)); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
        done(true);
        navigator.clipboard.writeText(str).then(function () { done(true); }, fallback);
      } else fallback();
    } catch (e) { fallback(); }
  }

  window.HicShare = { text: text, copy: copy };
})();
