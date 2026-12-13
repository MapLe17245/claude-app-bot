// しゃっくり茸の森：アイテム（しずく・ホタル）の説明文の置き場所を選ぶ計算
// 画面には何も描かない（計算だけ）。game.js の dropTexts から呼ばれる
(function () {
  'use strict';

  // 文字の横幅 hw・高さの行 ty が、四角の並び rects のどれかにかかるか
  // ox / pw は遊ぶ範囲の左端と幅（はみ出す文字は内側に寄せてから調べる）
  function hits(x, hw, ty, rects, ox, pw) {
    x = Math.max(ox + hw, Math.min(ox + pw - hw, x));
    for (var i = 0; i < rects.length; i++) {
      var c = rects[i];
      // 傘の四角は上に「ヒック！」用の余白を含むので、ふくらみ中（c.g）以外は少しせまく見る
      if (x + hw > c.x0 && x - hw < c.x1 && ty + 4 > c.y0 + (c.g ? 0 : 24) && ty - 14 < c.y1) return true;
    }
    return false;
  }

  // 並べ方を選ぶ
  //  o.x, o.y: アイテムの位置 / o.ws: 行ごとの半分の幅 / o.caps: 傘 / o.stems: 柄
  //  o.ox, o.pw: 遊ぶ範囲 / o.topY, o.groundY: 破裂ラインと地面 / o.prev: 前回選んだ番号
  //  返り値: { i: 番号, ps: 行ごとの [x, y], hits: 行ごとに傘にかかるか, stems: 行ごとに柄にかかるか }
  function pickItem(o) {
    var x = o.x, y = o.y, ws = o.ws, hasSub = ws.length > 1;
    // 候補：上下 → 両方上 → 両方下 → もっと遠く → アイテムの右 → 左
    function side(dir) {
      var r = [], y0 = hasSub ? y - 8 : y + 4;
      for (var k = 0; k < ws.length; k++) r.push([x + dir * (32 + ws[k]), y0 + k * 22]);
      return r;
    }
    var opts = hasSub
      ? [[[x, y - 28], [x, y + 38]], [[x, y - 48], [x, y - 30]], [[x, y + 36], [x, y + 54]],
         [[x, y - 78], [x, y - 58]], [[x, y + 66], [x, y + 86]], side(1), side(-1)]
      : [[[x, y - 28]], [[x, y + 36]], [[x, y - 52]], [[x, y + 60]], [[x, y - 80]], [[x, y + 88]], side(1), side(-1)];
    var res = [], bestI = 0;
    for (var i = 0; i < opts.length; i++) {
      var hs = [], ss = [], n = 0;
      for (var k = 0; k < opts[i].length; k++) {
        var p = opts[i][k], hw = ws[k];
        // 横に置く時、画面の端で寄せられてアイテムにかぶるなら使わない
        var cx = Math.max(o.ox + hw, Math.min(o.ox + o.pw - hw, p[0]));
        // 破裂ラインより上・地面より下にはみ出すなら使わない
        var h = hits(p[0], hw, p[1], o.caps, o.ox, o.pw) || (i >= opts.length - 2 && Math.abs(cx - x) < hw + 22) ||
          p[1] < o.topY + 24 || p[1] > o.groundY - 2;
        hs.push(h);
        if (h) n += 10;
        // 柄は傘ほど大事ではないので、同点の時に柄にかからない並べ方を選ぶ程度
        var sh = !h && hits(p[0], hw, p[1], o.stems, o.ox, o.pw);
        ss.push(sh);
        if (sh) n += 1;
      }
      res.push({ i: i, ps: opts[i], hits: hs, stems: ss, n: n });
      if (n < res[bestI].n) bestI = i;
    }
    // 前と同じ並べ方で問題なければそのまま（文字が毎フレーム跳ねないように）
    if (o.prev != null && o.prev < res.length && res[o.prev].n === res[bestI].n) bestI = o.prev;
    return res[bestI];
  }

  window.HicLayout = { hits: hits, pickItem: pickItem };
})();
