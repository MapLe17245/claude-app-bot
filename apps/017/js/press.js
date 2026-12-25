// 遊んでいる最中に押すボタン用。ほかの指が画面にふれたままだと、スマホでは click が出ないので、指をはなした時に自分で受けとる
// マウスとキーボードは、ふつうの click のまま
window.press = function (el, fn) {
  'use strict';
  let id = null, at = -1e9;
  el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') id = e.pointerId; });
  el.addEventListener('pointercancel', function (e) { if (e.pointerId === id) id = null; });
  el.addEventListener('pointerup', function (e) {
    if (id === null || e.pointerId !== id) return;
    id = null;
    const r = el.getBoundingClientRect(), m = 10; // ボタンの外まで指をずらしてはなしたら、取り消し
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
    at = performance.now(); fn.call(el, e);
  });
  el.addEventListener('click', function (e) {
    if (e.isTrusted && performance.now() - at < 700) return; // 指をはなした時に、もう受けとったぶん
    fn.call(el, e);
  });
};
