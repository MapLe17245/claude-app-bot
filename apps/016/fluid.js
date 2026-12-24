/* 水面の流体計算。座標はすべて 0..1 (カップの中心が .5, 半径 .5) */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  const M = 64, D = 160;
  let u = new Float32Array(M * M), v = new Float32Array(M * M);
  let u2 = new Float32Array(M * M), v2 = new Float32Array(M * M);
  const q = new Float32Array(M * M), div = new Float32Array(M * M), src = new Float32Array(M * M), curl = new Float32Array(M * M);

  // 速度マス:カップの内側だけ
  const cells = [], nR = new Int32Array(M * M), nL = new Int32Array(M * M), nU = new Int32Array(M * M), nD = new Int32Array(M * M);
  const inside = new Uint8Array(M * M);
  for (let j = 1; j < M - 1; j++) for (let i = 1; i < M - 1; i++) {
    if (Math.hypot((i + .5) / M - .5, (j + .5) / M - .5) < .488) { inside[i + j * M] = 1; cells.push(i + j * M); }
  }
  for (const k of cells) {
    nR[k] = inside[k + 1] ? k + 1 : k; nL[k] = inside[k - 1] ? k - 1 : k;
    nD[k] = inside[k + M] ? k + M : k; nU[k] = inside[k - M] ? k - M : k;
  }

  // 色マス
  const NAMES = ['milk', 'dust', 'soda', 'berry', 'cocoa', 'lemon'];
  const RATE = { milk: .012, dust: .02, soda: .017, berry: .017, cocoa: .014, lemon: .03 };
  const dye = {}, tmp = {}, active = {}, mean = {};
  NAMES.forEach(n => { dye[n] = new Float32Array(D * D); tmp[n] = new Float32Array(D * D); active[n] = false; mean[n] = 0; });
  const dc = [];
  for (let j = 2; j < D - 2; j++) for (let i = 2; i < D - 2; i++) {
    if (Math.hypot((i + .5) / D - .5, (j + .5) / D - .5) < .506) dc.push(i + j * D);
  }
  const DN = dc.length, dcell = new Int32Array(dc);
  const vi = new Int32Array(DN), vx = new Float32Array(DN), vy = new Float32Array(DN); // 速度の補間位置(固定)
  const bi = new Int32Array(DN), bx = new Float32Array(DN), by = new Float32Array(DN); // さかのぼり先
  const base = new Float32Array(DN * 3);
  // 飲みものごとの空の色
  function setBase(p) {
    for (let n = 0; n < DN; n++) {
      const k = dcell[n], r = Math.min(1, Math.hypot((k % D + .5) / D - .5, (((k / D) | 0) + .5) / D - .5) * 2), t = r * r * (3 - 2 * r), g = Math.pow(r, 5);
      for (let i = 0; i < 3; i++) base[n * 3 + i] = p[0][i] + p[1][i] * t + p[2][i] * g;
    }
  }
  for (let n = 0; n < DN; n++) {
    const k = dcell[n], i = k % D, j = (k / D) | 0;
    const gx = Math.min(M - 1.01, Math.max(0, (i + .5) / D * M - .5)), gy = Math.min(M - 1.01, Math.max(0, (j + .5) / D * M - .5));
    const ix = gx | 0, iy = gy | 0;
    vi[n] = ix + iy * M; vx[n] = gx - ix; vy[n] = gy - iy;
    // ブラックコーヒーの空:まん中は深い茶、地平線は琥珀色
    const r = Math.min(1, Math.hypot((i + .5) / D - .5, (j + .5) / D - .5) * 2), t = r * r * (3 - 2 * r), g = Math.pow(r, 5);
    base[n * 3] = 62 + 104 * t + 58 * g; base[n * 3 + 1] = 30 + 58 * t + 52 * g; base[n * 3 + 2] = 17 + 22 * t + 30 * g;
  }

  function clear() {
    [u, v, u2, v2, q, src].forEach(a => a.fill(0));
    NAMES.forEach(n => { dye[n].fill(0); tmp[n].fill(0); active[n] = false; mean[n] = 0; });
  }

  function snap() { // いまの水面をしまっておく。返した関数を呼ぶと、もとに戻る
    const a = u.slice(), b = v.slice(), d = {}, on = Object.assign({}, active), m = Object.assign({}, mean); NAMES.forEach(n => { d[n] = dye[n].slice(); });
    return () => { clear(); u.set(a); v.set(b); NAMES.forEach(n => { dye[n].set(d[n]); active[n] = on[n]; mean[n] = m[n]; }); };
  }

  function each(size, x, y, r, fn) {
    const x0 = Math.max(1, Math.floor((x - r) * size)), x1 = Math.min(size - 2, Math.ceil((x + r) * size));
    const y0 = Math.max(1, Math.floor((y - r) * size)), y1 = Math.min(size - 2, Math.ceil((y + r) * size));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const dx = (i + .5) / size - x, dy = (j + .5) / size - y, d = Math.hypot(dx, dy) / r;
      if (d < 1) fn(i + j * size, (1 - d * d) * (1 - d * d), dx, dy);
    }
  }
  function addDye(name, x, y, r, amt) {
    const a = dye[name]; active[name] = true;
    each(D, x, y, r, (k, f) => { a[k] += (1 - a[k]) * Math.min(1, f * amt); });
  }
  function fade(x, y, r, amt) {
    each(D, x, y, r, (k, f) => { const m = 1 - Math.min(1, f * amt); for (const n of NAMES) if (active[n]) dye[n][k] *= m; });
  }
  function addSrc(x, y, r, s) { each(M, x, y, r, (k, f) => { if (inside[k]) src[k] += s * f; }); }
  function push(x, y, r, pu, pv, amt) {
    each(M, x, y, r, (k, f) => { if (!inside[k]) return; const w = Math.min(1, f * amt); u[k] += (pu - u[k]) * w; v[k] += (pv - v[k]) * w; });
  }
  function radial(x, y, r, s) {
    each(M, x, y, r, (k, f, dx, dy) => { if (!inside[k]) return; const d = Math.hypot(dx, dy) + 1e-4; u[k] += dx / d * s * f; v[k] += dy / d * s * f; });
  }
  function swirl(s) {
    for (const k of cells) { const x = (k % M + .5) / M - .5, y = (((k / M) | 0) + .5) / M - .5; u[k] += -y * s; v[k] += x * s; }
  }

  function step(dt) {
    const damp = Math.exp(-.2 * dt), n = cells.length;
    // 自分自身の流れで運ぶ
    for (let c = 0; c < n; c++) {
      const k = cells[c], i = k % M, j = (k / M) | 0;
      let x = i - u[k] * dt * M, y = j - v[k] * dt * M;
      x = x < 0 ? 0 : x > M - 1.01 ? M - 1.01 : x; y = y < 0 ? 0 : y > M - 1.01 ? M - 1.01 : y;
      const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, p = ix + iy * M;
      const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), d = (1 - fx) * fy, e = fx * fy;
      u2[k] = (u[p] * a + u[p + 1] * b + u[p + M] * d + u[p + M + 1] * e) * damp;
      v2[k] = (v[p] * a + v[p + 1] * b + v[p + M] * d + v[p + M + 1] * e) * damp;
    }
    let t = u; u = u2; u2 = t; t = v; v = v2; v2 = t;
    // 小さな渦を残す
    for (let c = 0; c < n; c++) { const k = cells[c]; curl[k] = .5 * M * ((v[nR[k]] - v[nL[k]]) - (u[nD[k]] - u[nU[k]])); }
    for (let c = 0; c < n; c++) {
      const k = cells[c];
      const gx = Math.abs(curl[nR[k]]) - Math.abs(curl[nL[k]]), gy = Math.abs(curl[nD[k]]) - Math.abs(curl[nU[k]]);
      const l = Math.sqrt(gx * gx + gy * gy) + .5, f = 1.6 / M * dt * curl[k]; // .5: 静かな水面では働かせない(マス目の形にギザギザになるため)
      u[k] += gy / l * f; v[k] -= gx / l * f;
      const sp = Math.sqrt(u[k] * u[k] + v[k] * v[k]);
      if (sp > 3) { u[k] *= 3 / sp; v[k] *= 3 / sp; } else if (!(sp >= 0)) { u[k] = 0; v[k] = 0; }
    }
    // 湧き出しをのぞいて圧力でならす
    for (let c = 0; c < n; c++) {
      const k = cells[c];
      div[k] = .5 * ((u[k + 1] - u[k - 1]) + (v[k + M] - v[k - M])) - src[k] / M;
      q[k] *= .9; src[k] = 0;
    }
    for (let it = 0; it < 18; it++) for (let c = 0; c < n; c++) {
      const k = cells[c];
      q[k] = (q[nR[k]] + q[nL[k]] + q[nD[k]] + q[nU[k]] - div[k]) * .25;
    }
    for (let c = 0; c < n; c++) { const k = cells[c]; u[k] -= .5 * (q[nR[k]] - q[nL[k]]); v[k] -= .5 * (q[nD[k]] - q[nU[k]]); }

    // 色を運ぶ
    const s = dt * D;
    for (let m = 0; m < DN; m++) {
      const k = dcell[m], p = vi[m], fx = vx[m], fy = vy[m];
      const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), d = (1 - fx) * fy, e = fx * fy;
      let x = k % D - (u[p] * a + u[p + 1] * b + u[p + M] * d + u[p + M + 1] * e) * s;
      let y = ((k / D) | 0) - (v[p] * a + v[p + 1] * b + v[p + M] * d + v[p + M + 1] * e) * s;
      x = x < 2 ? 2 : x > D - 3.01 ? D - 3.01 : x; y = y < 2 ? 2 : y > D - 3.01 ? D - 3.01 : y;
      const ix = x | 0, iy = y | 0; bi[m] = ix + iy * D; bx[m] = x - ix; by[m] = y - iy;
    }
    for (const name of NAMES) {
      if (!active[name]) continue;
      const A = dye[name], B = tmp[name], dec = Math.exp(-RATE[name] * dt);
      let sum = 0;
      for (let m = 0; m < DN; m++) {
        const p = bi[m], fx = bx[m], fy = by[m];
        const top = A[p] + (A[p + 1] - A[p]) * fx, bot = A[p + D] + (A[p + D + 1] - A[p + D]) * fx;
        const val = (top + (bot - top) * fy) * dec;
        B[dcell[m]] = val; sum += val;
      }
      dye[name] = B; tmp[name] = A; mean[name] = sum / DN;
      if (mean[name] < .0004) { active[name] = false; mean[name] = 0; dye[name].fill(0); }
    }
  }

  const out = { u: 0, v: 0 };
  function sample(x, y) {
    let gx = x * M - .5, gy = y * M - .5;
    gx = gx < 0 ? 0 : gx > M - 1.01 ? M - 1.01 : gx; gy = gy < 0 ? 0 : gy > M - 1.01 ? M - 1.01 : gy;
    const ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, p = ix + iy * M;
    out.u = (u[p] * (1 - fx) + u[p + 1] * fx) * (1 - fy) + (u[p + M] * (1 - fx) + u[p + M + 1] * fx) * fy;
    out.v = (v[p] * (1 - fx) + v[p + 1] * fx) * (1 - fy) + (v[p + M] * (1 - fx) + v[p + M + 1] * fx) * fy;
    return out;
  }
  function dyeAt(x, y, o) { // その場所の色のこさを o に入れる
    const i = Math.min(D - 3, Math.max(2, (x * D) | 0)), j = Math.min(D - 3, Math.max(2, (y * D) | 0)), k = i + j * D;
    for (const n of NAMES) o[n] = active[n] ? dye[n][k] : 0;
    return o;
  }
  function motion() {
    let sp = 0, tan = 0;
    for (const k of cells) {
      const x = (k % M + .5) / M - .5, y = (((k / M) | 0) + .5) / M - .5, r = Math.hypot(x, y) + 1e-4;
      sp += Math.hypot(u[k], v[k]); tan += (-y * u[k] + x * v[k]) / r;
    }
    return { wind: sp / cells.length, spin: tan / cells.length };
  }

  /* 水面を塗る */
  const cv = document.createElement('canvas'); cv.width = cv.height = D;
  const cx = cv.getContext('2d'), img = cx.createImageData(D, D), px = img.data;
  function ss(a) { a = a > 1 ? 1 : a; return a * a * (3 - 2 * a); }
  function render(st) {
    const mk = dye.milk, du = dye.dust, so = dye.soda, be = dye.berry, co = dye.cocoa, le = dye.lemon;
    const aM = active.milk, aD = active.dust, aS = active.soda, aB = active.berry, aC = active.cocoa, aL = active.lemon;
    const gray = 1 - .42 * st.rain - .12 * Math.min(1, st.spin), cold = Math.max(0, -st.heat) * .35, warm = Math.max(0, st.heat) * .16, lit = 1 - .5 * Math.min(1, st.night * 2.2);
    const mr = 252 * gray * lit, mg = 243 * gray * lit, mb = (230 + 20 * st.rain) * gray * (lit * .8 + .2), shade = 95 * lit, gloss = 62 * lit * Math.min(1, Math.max(0, st.wind - .01) * 25);
    for (let m = 0; m < DN; m++) {
      const k = dcell[m], o = k * 4;
      let r = base[m * 3], g = base[m * 3 + 1], b = base[m * 3 + 2], a;
      if (cold) { r += (120 - r) * cold; g += (150 - g) * cold; b += (170 - b) * cold; }
      if (warm) { r += (255 - r) * warm; g += (120 - g) * warm; b += (50 - b) * warm; }
      if (aS) { a = ss(so[k]) * .95; const w = r * .22; r += (58 + w - r) * a; g += (158 + w - g) * a; b += (208 + w - b) * a; }
      if (aB) { a = ss(be[k]) * .85; const w = g * .3; r += (238 - r) * a; g += (66 + w - g) * a; b += (84 + w - b) * a; }
      if (aL) { a = ss(le[k]) * .75; r += (255 - r) * a; g += (204 - g) * a; b += (84 - b) * a; }
      if (aC) { a = ss(co[k]) * .93; r += (18 + r * .12 - r) * a; g += (17 + g * .1 - g) * a; b += (52 + b * .25 - b) * a; }
      if (aD) { a = ss(du[k]) * .82; r += (205 - r) * a; g += (146 - g) * a; b += (70 - b) * a; }
      if (aM) {
        const c = mk[k]; a = ss(c * 1.12) * .96;
        const h = (c - mk[k - 2 - 2 * D]) * shade;
        const w = ss(c * 2.6) * .5 * (1 - a); // うすいミルクは、下の空とまざってカフェオレ色の渦に見える
        r += (mr * .6 + r * .5 - r) * w; g += (mg * .5 + g * .45 - g) * w; b += (mb * .36 + b * .5 - b) * w;
        r += (mr - r) * a + h; g += (mg - g) * a + h; b += (mb - b) * a + h * 1.1;
      }
      if (gloss) { // 流れの向きで水面がかたむいて見える照り。ミルクがなくても、混ぜた渦が見える
        const p = vi[m], fx = vx[m], fy = vy[m];
        let s = -((u[p] + v[p]) * (1 - fx) * (1 - fy) + (u[p + 1] + v[p + 1]) * fx * (1 - fy) + (u[p + M] + v[p + M]) * (1 - fx) * fy + (u[p + M + 1] + v[p + M + 1]) * fx * fy) * gloss;
        s /= 1 + Math.abs(s) / 34; r += s; g += s * .85; b += s * .6;
      }
      px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv;
  }

  CW.fluid = { setBase, clear, snap, step, addDye, fade, addSrc, push, radial, swirl, sample, dyeAt, motion, render, mean, canvas: cv };
})(window.CW);
