/* 描いた一筆書きを見分ける。返すのは呪文のid
   指で描いた ゆがんだ線でも決まるように、角のとがり具合ではなく
   「向き」「交差」「わくの中の うまり具合」など、ゆがみに強いもので分ける */
window.Shape = (function () {
  'use strict';
  const DEG = 180 / Math.PI;

  function length(p) {
    let s = 0;
    for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return s;
  }
  function box(p) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }
    return { x: a, y: b, w: c - a, h: d - b, cx: (a + c) / 2, cy: (b + d) / 2, d: Math.hypot(c - a, d - b) };
  }
  /* 同じ間隔の n 点に打ち直す */
  function resample(p, n) {
    const total = length(p), step = total / (n - 1), out = [p[0].slice()];
    let acc = 0, want = step;
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L === 0) continue;
      while (acc + L >= want && out.length < n - 1) {
        const k = (want - acc) / L;
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
        want += step;
      }
      acc += L;
    }
    while (out.length < n) out.push(p[p.length - 1].slice());
    return out;
  }
  function smooth(p) {
    const q = p.map(function (a) { return a.slice(); });
    for (let i = 1; i < p.length - 1; i++) {
      q[i][0] = (p[i - 1][0] + 2 * p[i][0] + p[i + 1][0]) / 4;
      q[i][1] = (p[i - 1][1] + 2 * p[i][1] + p[i + 1][1]) / 4;
    }
    return q;
  }
  function angle(ax, ay, bx, by) { return Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * DEG; }

  /* 囲んだ広さ（8の字は 左右で打ち消しあって 小さくなる） */
  function area(p) {
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      s += a[0] * b[1] - a[1] * b[0];
    }
    return Math.abs(s) / 2;
  }
  /* 線が自分と交わるか */
  function crosses(p) {
    const side = function (a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); };
    for (let i = 0; i < p.length - 1; i++) {
      for (let j = i + 3; j < p.length - 1; j++) {
        const a = p[i], b = p[i + 1], c = p[j], d = p[j + 1];
        if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
      }
    }
    return false;
  }
  /* 右左に何回ゆれたか。向きの変化が 45度をこえて折り返したところだけ数える */
  function swings(t, n) {
    const TH = 45, out = [];
    let h = 0, lo = 0, hi = 0, dir = 0, base = 0, ext = 0;
    for (let i = 3; i < n - 3; i++) { // 両はしは、ゆびを離すときのハネなので見ない
      h += t[i];
      if (dir === 0) {
        lo = Math.min(lo, h); hi = Math.max(hi, h);
        if (h - lo > TH) { dir = 1; base = lo; ext = h; } else if (hi - h > TH) { dir = -1; base = hi; ext = h; }
      } else if ((h - ext) * dir > 0) ext = h;
      else if ((ext - h) * dir > TH) { out.push(Math.abs(ext - base)); base = ext; ext = h; dir = -dir; }
    }
    if (dir !== 0) out.push(Math.abs(ext - base));
    const big = Math.max.apply(null, out.concat([0]));
    return out.filter(function (a) { return a >= big * 0.45; }).length;
  }

  /* お手本の線と どれくらい ずれているか（大きさをそろえて、1 = 形の大きさ） */
  const N = 40, STRAIGHT = ['tall', 'short', 'wide', 'tilt'], ROUND = ['float', 'hat', 'pixel'];
  function normal(p) {
    const b = box(p), s = Math.max(b.w, b.h, 1e-6);
    return resample(p, N).map(function (q) { return [(q[0] - b.cx) / s, (q[1] - b.cy) / s]; });
  }
  function misfit(raw, tpl, oneWay) {
    const A = normal(raw), B = normal(tpl), z = tpl[tpl.length - 1];
    const closed = Math.hypot(tpl[0][0] - z[0], tpl[0][1] - z[1]) < 0.2;
    let best = 9;
    for (let rev = 0; rev < (oneWay ? 1 : 2); rev++) {
      for (let sh = 0; sh < (closed ? N : 1); sh += 2) { // とじた形は どこから かいてもよい
        let s = 0;
        for (let i = 0; i < N; i++) {
          const q = B[((rev ? N - 1 - i : i) + sh) % N];
          s += Math.hypot(A[i][0] - q[0], A[i][1] - q[1]);
        }
        best = Math.min(best, s / N);
      }
    }
    return best;
  }

  /* want：いま お手本に出ている形、tpl：その線。
     ふつうに見分けたあと、お手本を なぞれているなら お手本の形にする */
  function classify(raw, want, tpl) {
    const r = judge(raw, want);
    if (!want || !tpl || r.v === want || r.v === 'dot' || STRAIGHT.indexOf(r.v) >= 0) return r;
    if (ROUND.indexOf(r.v) >= 0 && ROUND.indexOf(want) >= 0) return r;
    if (misfit(raw, tpl, want === 'tall' || want === 'short') > (STRAIGHT.indexOf(want) >= 0 ? 0.05 : 0.13)) return r;
    const s = raw[0], e = raw[raw.length - 1];
    return { v: want, dir: want === 'tilt' && (e[0] - s[0]) * (e[1] - s[1]) > 0 ? -1 : 1 };
  }

  function judge(raw, want) {
    const b0 = box(raw), len0 = length(raw);
    if (raw.length < 2 || len0 < 14 || b0.d < 12) return { v: 'dot', dir: 1 };

    const n = Math.max(24, Math.min(96, Math.round(len0 / 4)));
    const p = smooth(smooth(resample(raw, n)));
    const len = length(p), b = box(p);
    const s = p[0], e = p[n - 1], dx = e[0] - s[0], dy = e[1] - s[1], gap = Math.hypot(dx, dy);

    // まっすぐ
    if (gap / len > 0.93) {
      const a = Math.atan2(Math.abs(dy), Math.abs(dx)) * DEG;
      if (a > 62) return { v: dy < 0 ? 'tall' : 'short', dir: 1 };
      if (a < 28) return { v: 'wide', dir: 1 };
      return { v: 'tilt', dir: dx * dy < 0 ? 1 : -1 };
    }

    // 曲がりぐあい
    const t = new Array(n).fill(0);
    let sum = 0, abs = 0, wave = 0;
    for (let i = 1; i < n - 1; i++) {
      t[i] = angle(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      sum += t[i];
      if (Math.abs(t[i]) >= 6) abs += Math.abs(t[i]);
    }
    for (let i = 1; i < n - 1; i++) wave += Math.abs(t[i - 1] + t[i] + t[i + 1]) / 3;
    const turn = Math.abs(sum);
    abs = Math.max(abs, turn, 1);

    // とがった角
    const sharp = new Array(n).fill(0);
    for (let i = 2; i < n - 2; i++) {
      sharp[i] = Math.abs(angle(p[i][0] - p[i - 2][0], p[i][1] - p[i - 2][1], p[i + 2][0] - p[i][0], p[i + 2][1] - p[i][1]));
    }
    let k = 0, mean = 0, conc = 0;
    for (let i = 2; i < n - 2; i++) {
      if (sharp[i] < 48) continue;
      let top = true;
      for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) {
        if (sharp[j] > sharp[i] || (sharp[j] === sharp[i] && j < i)) top = false;
      }
      if (!top) continue;
      k++;
      let a = 0;
      for (let j = Math.max(1, i - 2); j <= Math.min(n - 2, i + 2); j++) a += t[j];
      for (let j = Math.max(1, i - 1); j <= Math.min(n - 2, i + 1); j++) conc += Math.abs(t[j]) / abs;
      mean += Math.abs(a);
    }
    if (k) mean /= k;

    const oneWay = turn / abs > 0.7, wide = Math.max(b.w, b.h);
    // 星：同じ向きに 何度も するどく曲がって、もとの場所へ もどる
    if (turn > 430 && k >= 3 && conc > 0.5 && oneWay && gap < b.d * 0.45) return { v: 'rainbow', dir: 1 };
    // くるりん：とちゅうで 1回転して、そのまま通りぬける
    if (turn > 200 && turn < 500 && gap > wide * 0.72 && len / b.d < 5 && crosses(p)) return { v: 'flip', dir: 1 };
    if (turn > 500 && oneWay) return { v: 'spin', dir: sum > 0 ? 1 : -1 };
    if (len / b.d > 5.2) return { v: 'hair', dir: 1 };

    // とじた形
    if (gap < b.d * 0.36 || turn > 255) {
      const fill = area(p) / Math.max(1, b.w * b.h); // 三角 0.5、まる 0.79、四角 1.0
      if (wave > 260 && (turn < 190 || fill < 0.26)) return { v: 'ghost', dir: 1 };
      if (turn > 205) {
        if (k >= 6) return { v: 'rainbow', dir: 1 };
        if (fill > 0.88) return { v: 'pixel', dir: 1 };
        if (k === 0) return { v: 'float', dir: 1 };
        if (fill < 0.68 && (k >= 2 || conc > 0.3)) return { v: k >= 4 && mean < 100 ? 'pixel' : 'hat', dir: 1 };
        if (want === 'float' || want === 'hat' || want === 'pixel') return { v: want, dir: 1 };
        return { v: k === 1 || conc < 0.45 ? 'float' : 'pixel', dir: 1 }; // すこし傾いた四角は 0.75 くらい
      }
    }

    // 何度も ゆれる線：よこ向きなら波、たて向きなら いなずま
    if (swings(t, n) >= 2) return { v: b.h > b.w * 1.05 && Math.abs(dy) > Math.abs(dx) ? 'shake' : 'wobble', dir: 1 };

    // 1回だけ 曲がる線は、でっぱりの向きで きめる（とがっていても 丸くてもよい）
    let apex = 0, far = -1;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(dx * (s[1] - p[i][1]) - (s[0] - p[i][0]) * dy);
      if (d > far) { far = d; apex = i; }
    }
    const vx = p[apex][0] - (s[0] + e[0]) / 2, vy = p[apex][1] - (s[1] + e[1]) / 2;
    if (Math.abs(vx) > Math.abs(vy)) return { v: vx < 0 ? 'copy' : 'sing', dir: 1 };
    return { v: vy < 0 ? 'legs' : 'arms', dir: 1 };
  }

  return { classify: classify, box: box, length: length };
})();
