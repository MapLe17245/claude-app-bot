'use strict';
/*
 * draw.js — 駅名標と電車の絵（main.js から分けた「描くだけ」の関数）
 *   signCol / signLabel / drawSign（大きな駅名標）/ miniW / drawMini（駅番号の丸い札）
 *   drawStations（駅名標の置き場所・ホーム・ポール・待ち客）
 *   FACE / drawDeco（先頭車のかざり）/ drawTrain（電車）/ drawSeaRoof（季節の屋根のかざり）
 * 読みこみは main.js のすぐあと。ここの関数は main.js の draw()・detect() など
 * 「ループや関数の中」からだけ呼ばれる（読みこみ時には呼ばれない）。
 */
function signCol(s) {
  if (s.kind.startsWith('term')) return '#3c4660';
  if (s.k2 === 'lake') return '#2882dc';
  if (s.k2 === 'bridge') return '#b0702a';
  if (s.fl === 0) return '#9fb7cc';
  return rgb(FLV[s.fl].c);
}
function subFs(fs) { return Math.max(11, fs * 0.62); }
function signLabel(s) { const st = starOf(s.used); return s.name + (st ? '★'.repeat(st) : ''); }
function drawSign(s, px, pb, fs, prev, next, alpha) {
  const p = s.pop;
  let k = 1 + p * 0.45;
  // 改名したばかりの駅名標は「パタッ」とめくれて新しい名前に（前半は旧駅名）
  const fu = s.renT ? (time - s.renT) / 0.7 : 9;
  let fy = 1, oldLbl = null;
  if (fu >= 0 && fu < 1) { fy = Math.max(0.06, Math.abs(Math.cos(Math.PI * fu))); if (fu < 0.5 && s.olds[0]) oldLbl = s.olds[0]; }
  else if (fu >= 1 && fu < 1.5) k *= 1 + Math.sin((fu - 1) * 2 * Math.PI) * 0.12;
  // タップされた駅名標はぽよんと弾む
  const tu = s.tapT ? time - s.tapT : 9;
  if (tu >= 0 && tu < 0.45) k *= 1 + Math.sin(tu / 0.45 * Math.PI) * 0.16;
  ctx.save();
  ctx.font = `bold ${fs}px system-ui,-apple-system,sans-serif`;
  const label = oldLbl || signLabel(s);
  let w = ctx.measureText(label).width + 12;
  // 前後の駅名は11px以上（スマホで読める大きさ）。スマホ縦は「次の駅▶」だけにして札を広げすぎない
  const sfs = subFs(fs);
  if (cssW < 520 && next) prev = null;
  let nb = '';
  if (p > 0.05) {
    ctx.font = `bold ${sfs}px system-ui,sans-serif`;
    const nw = (prev ? ctx.measureText('◀' + prev.name).width : 0) + (next ? ctx.measureText(next.name + '▶').width : 0) + 14;
    w = Math.max(w, nw * p + w * (1 - p));
    nb = 'y';
  }
  // 画面の端からはみ出さない
  const half = w * k / 2 + 3;
  if (cssW > half * 2) px = Math.max(half, Math.min(cssW - half, px));
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  const h = fs + 9 + (nb ? (sfs + 3) * p : 0);
  ctx.translate(px, pb - h * k / 2); // めくれる軸は駅名標のまんなか
  ctx.scale(k, k * fy);
  ctx.translate(0, h / 2);
  const bx = -w / 2, by = -h;
  ctx.fillStyle = p > 0.05 ? `rgba(0,0,0,${0.25 * p})` : 'rgba(0,0,0,0)';
  rr(bx + 1.5, by + 2, w, h, 3); ctx.fill();
  ctx.fillStyle = '#fff'; rr(bx, by, w, h, 3); ctx.fill();
  ctx.strokeStyle = '#2b3a4f'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = oldLbl && s.oldCol ? s.oldCol : signCol(s);
  const lineY = by + fs + 4.5;
  ctx.fillRect(bx + 2, lineY, w - 4, 3);
  // 🍹 ミックス駅は、まざった2つの味の色を半分ずつ（線の左右）
  const mr = !oldLbl && s.mix && s.k2 !== 'lake' && s.k2 !== 'bridge' ? MIX.find(r => r[2] === s.mix) : null;
  if (mr) {
    ctx.fillStyle = rgb(FLV[mr[0]].c); ctx.fillRect(bx + 2, lineY, (w - 4) / 2, 3);
    ctx.fillStyle = rgb(FLV[mr[1]].c); ctx.fillRect(bx + w / 2, lineY, (w - 4) / 2, 3);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `bold ${fs}px system-ui,-apple-system,sans-serif`;
  ctx.fillStyle = '#1b2533';
  ctx.fillText(label, 0, by + (fs + 5) / 2 + 0.5);
  // 札が広がりきる前（字がつぶれて見える間）は出さず、広がってからふわっと出す
  if (nb && p > 0.55) {
    ctx.globalAlpha = (alpha === undefined ? 1 : alpha) * Math.min(1, (p - 0.55) / 0.35);
    ctx.font = `bold ${sfs}px system-ui,sans-serif`;
    ctx.fillStyle = '#445';
    const ny = lineY + 3 + sfs / 2 + 1;
    // 前の駅・次の駅の名前がくっついて読めないように、片側は札の半分までにおさめる
    const sideW = prev && next ? Math.max(8, (w - 14) / 2) : Math.max(8, w - 8);
    if (prev) { ctx.textAlign = 'left'; ctx.fillText('◀' + prev.name, bx + 4, ny, sideW); }
    if (next) { ctx.textAlign = 'right'; ctx.fillText(next.name + '▶', bx + w - 4, ny, sideW); }
  }
  ctx.restore();
}
// 小さな駅は「駅番号の丸い札」（路線図と同じ番号・味の色）。文字は10px
// 札は22px・数字14px（スマホでも番号がひと目で読める大きさ）
const MINI_H = 22;
function miniW(s) { ctx.font = 'bold 14px system-ui,sans-serif'; return Math.max(MINI_H, ctx.measureText(String(s._no)).width + 11); }
function drawMini(s, px, pb, al) {
  const w = miniW(s), h = MINI_H;
  const half = w / 2 + 2;
  px = Math.max(half, Math.min(cssW - half, px));
  ctx.save();
  ctx.globalAlpha = al;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; rr(px - w / 2 + 1, pb - h + 1.5, w, h, h / 2); ctx.fill();
  ctx.fillStyle = signCol(s); rr(px - w / 2, pb - h, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 2;
  ctx.fillText(String(s._no), px, pb - h / 2 + 0.5);
  ctx.restore();
}
function drawStations() {
  const list = stations.slice().sort((a, b) => a.x - b.x);
  const fs = Math.max(10, Math.min(sc > 5 && cssW > cssH ? 17 : 13, sc * 3)); // 大きな字はPCなど横長だけ（スマホ縦の拡大では13pxのまま）
  let top = null;
  // 駅が多い・混み合うときは、停車中・電車の近く・改名したての駅だけ大きく、ほかは小さな駅名標に
  ctx.font = `bold ${fs}px system-ui,-apple-system,sans-serif`;
  let sumW = 0;
  for (const s of list) sumW += ctx.measureText(signLabel(s)).width + 16;
  // スマホ縦（せまい画面）は4駅から駅番号の札を使う
  const narrow = cssW < 520;
  // はじめの1分のガイド中（スマホ縦）は、大きな駅名標を1つだけに（吹き出しと駅名標で画面のまんなかが混まない）
  const tutN = narrow && guiding();
  // PC（広い画面）もガイド中は大きな駅名標を2つまで（吹き出しのまわりをすっきり）
  const tutW = !narrow && guiding();
  const crowd = list.length >= (narrow ? (tutN ? 3 : 4) : tutW ? 4 : 6) || sumW > cssW * 0.85;
  const nBig = narrow ? (tutN ? 1 : 2) : tutW ? 2 : 3;
  // 混み合うときは、大きな駅名標は同時に3つまで（停車中・改名したて・電車の近く）。
  // スマホ縦はもう一段きびしく：停車中（タップ・改名したて）の駅があれば、その駅だけ大きく。
  // 走っているあいだも、電車のすぐ近くの2駅まで。ほかは「駅番号の丸い札」（10px以上）
  const bfs = crowd ? Math.max(fs, Math.min(fs + 2, 14)) : fs;
  let bigSet = null;
  if (crowd) {
    const imp = s => s === train.at || s.pop > 0.05 || (s.renT && time - s.renT < 3) || (s.tapT && time - s.tapT < 3);
    const pri = s => (s === train.at ? 1000 : 0) + (s.pop > 0.05 ? 1000 : 0) + (s.renT && time - s.renT < 3 ? 500 : 0) + (s.tapT && time - s.tapT < 3 ? 800 : 0) + Math.max(0, (narrow ? 30 : 60) - Math.abs(s.x - train.head));
    if (narrow && list.some(imp)) bigSet = list.filter(imp).sort((a, b) => pri(b) - pri(a)).slice(0, nBig);
    else bigSet = list.filter(s => pri(s) > 0).sort((a, b) => pri(b) - pri(a)).slice(0, nBig);
  }
  list.forEach((s, i) => {
    s._no = i + 1;
    const tg = !bigSet || bigSet.includes(s) ? 1 : 0;
    s._fk = s._fk === undefined ? tg : s._fk + (tg - s._fk) * 0.12;
    s._mini = s._fk < 0.5;
    s._fs = s._mini ? 10 : Math.round(Math.max(10, fs - 2) + (bfs - Math.max(10, fs - 2)) * Math.min(1, (s._fk - 0.5) * 2));
  });
  // 駅名標が重ならないように、段をずらして置く
  const placed = [];
  // 混み合うとき、だいじな駅（停車中・タップ・改名したて）以外の大きな駅名標が2段以上つみ上がるなら、
  // 駅番号の札にかえて置き直す（細いポールが空に長くのびて、画面がごちゃつくのを防ぐ）
  const keepBig = s => s === train.at || s.pop > 0.05 || (s.tapT && time - s.tapT < 3) || (s.renT && time - s.renT < 3);
  // 大きな駅名標を先に置き、駅番号の札はそのすき間に置く（札に押されて大きな駅名標が上へ積み上がらない）
  const order = list.filter(s => !s._mini).concat(list.filter(s => s._mini));
  for (const s of order) {
   for (let pass = 0; pass < 2; pass++) {
    const f = s._fs, mini = s._mini, rowH = mini ? MINI_H + 4 : f + 12, sh = mini ? MINI_H : f + 9;
    ctx.font = `bold ${f}px system-ui,-apple-system,sans-serif`;
    const w = mini ? miniW(s) : ctx.measureText(signLabel(s)).width + 12;
    // 駅のまわりが坂なら、高いほうに合わせて駅名標を上げる（坂を走る電車と重ならない）
    let hy = surfAt(s.x);
    for (let d = -5; d <= 5; d += 2.5) hy = Math.min(hy, surfAt(s.x + d) + 1.5);
    // 停車中の大きな駅名標は、電車の屋根とくっつかないよう少し高めに
    // （パンタグラフの上にすき間ができるよう、横長の大きな画面ではもう少し上げる）
    const px = sx(s.x), base = sy(hy - (mini ? 5 : 9)) - (s.pop > 0.05 ? (cssW >= 520 ? 16 : 12) * s.pop : 0);
    let l = px - w / 2, r = px + w / 2;
    if (l < 3) { r += 3 - l; l = 3; }
    if (r > cssW - 3) { l -= r - (cssW - 3); r = cssW - 3; }
    // まず同じ高さで左右に少しずらして空きをさがす（ポールが駅名標にかかる範囲だけ）。だめなら1段上へ
    // → 段が高く積み上がって、細いポールが長くのびるのを減らす
    // 駅番号の札は、ななめの引き出し線でつなぐので、もっと横へずらしてよい（上へ積み上がらない）
    const d = mini ? 10 : Math.max(6, w * 0.22);
    const sl = mini ? [0, -d, d, -d * 2, d * 2, -d * 3, d * 3] : [0, -d, d, -d * 2, d * 2];
    let row = 0, pb = base, L = l, R = r;
    found: for (; row < 6; row++) {
      pb = base - row * rowH;
      const t = pb - sh;
      for (const o of sl) {
        let l2 = l + o, r2 = r + o;
        if (l2 < 3 || r2 > cssW - 3 || (!mini && (px < l2 + 5 || px > r2 - 5))) continue;
        if (!placed.some(q => l2 < q.r + 4 && r2 > q.l - 4 && t < q.b + 5 && pb > q.t - 5)) { L = l2; R = r2; break found; }
      }
    }
    if (row >= 6) { row = 5; pb = base - row * rowH; }
    if (pass === 0 && crowd && !mini && row >= (narrow ? 1 : 2) && !keepBig(s)) { s._mini = true; s._fs = 10; continue; }
    l = L; r = R;
    s._sx = (l + r) / 2;
    placed.push({ l, r, t: pb - sh, b: pb, s });
    s._pb = Math.max(sh + 4, pb);
    break;
   }
  }
  // いちばん上の駅名標の高さ（ガイドの吹き出しをこれより上に出す。停車中の大きな駅名標のぶんも見こむ）
  signTopY = 1e9;
  for (const q of placed) signTopY = Math.min(signTopY, q.t - (q.b - q.t) * 0.9);
  // 停車中の大きな駅名標の後ろにある駅名標はかくす（うすく重なると字が欠けて読めないため）
  // 大きな駅名標の範囲は drawSign と同じ計算で、少し余白をつけて求める
  const popS = list.find(s => s.pop > 0.05);
  let popR = null;
  if (popS) {
    const ix = list.indexOf(popS), nx = list[ix + 1], pv = narrow && nx ? null : list[ix - 1];
    const p = popS.pop, k = 1 + p * 0.45, f = popS._fs, sfs = subFs(f);
    ctx.font = `bold ${f}px system-ui,-apple-system,sans-serif`;
    let w = ctx.measureText(signLabel(popS)).width + 12;
    ctx.font = `bold ${sfs}px system-ui,sans-serif`;
    const nw = (pv ? ctx.measureText('◀' + pv.name).width : 0) + (nx ? ctx.measureText(nx.name + '▶').width : 0) + 14;
    w = Math.max(w, nw * p + w * (1 - p));
    const h = f + 9 + (sfs + 3) * p, half = w * k / 2 + 3;
    let cx = sx(popS.x);
    if (cssW > half * 2) cx = Math.max(half, Math.min(cssW - half, cx));
    popR = { l: cx - half - 6, r: cx + half + 6, t: popS._pb - h * k - 6, b: popS._pb + 6 };
    // ガイドの吹き出しは、大きく広がりきったときの駅名標の高さより上に（広がる途中で吹き出しとくっつかない）
    signTopY = Math.min(signTopY, popS._pb - (f + 9 + sfs + 3) * 1.45 - 8);
  }
  popSignR = popR;
  // どの駅に電車が止まっても（駅名標が大きく広がっても）とどかない高さ。ガイドの吹き出しはこれより上に置く
  // （電車が近づいて駅名標が大きくなってから吹き出しが逃げると、その0.6秒のあいだ重なって見えていた）
  {
    const sfs = subFs(bfs), hBig = (bfs + 9 + sfs + 3) * 1.45 + 8;
    for (const s of list) {
      let hy = surfAt(s.x);
      for (let d = -5; d <= 5; d += 2.5) hy = Math.min(hy, surfAt(s.x + d) + 1.5);
      signTopY = Math.min(signTopY, sy(hy - 9) - (cssW >= 520 ? 16 : 12) - hBig);
    }
  }
  // 駅名標の範囲（浮き文字がよけるのに使う。めくれて弾むぶん少し大きめ）
  for (const q of placed) q.s._sr = { l: q.l - 4, r: q.r + 4, t: q.t - 6, b: q.b + 4 };
  // 見えている駅名標ぜんぶ（大きな駅名標の後ろにかくれたものは除く）。駅に関係ない浮き文字（「もちっ」など）もよける
  signRs = placed.filter(q => !(popR && q.s !== popS && q.l < popR.r && q.r > popR.l && q.t < popR.b && q.b > popR.t)).map(q => q.s._sr);
  list.forEach((s, k) => {
    const gy = surfAt(s.x);
    const px = sx(s.x), pg = sy(gy), pb = s._pb;
    s._px = px; s._k = k;
    let al = 1;
    if (popR && s !== popS) {
      const q = placed.find(o => o.s === s);
      if (q && q.l < popR.r && q.r > popR.l && q.t < popR.b && q.b > popR.t) al = Math.max(0, 1 - popS.pop * 1.6);
    }
    const hideA = al; // 大きな駅名標の後ろにかくれる度合い（ポールの長さに使う）
    if (!s._mini && s._fk < 1) al *= 0.78 + 0.22 * s._fk; // 小さい駅名標は少しだけうすく（大きい駅名標を目立たせる）
    if (!started) al *= 0.45; // 開始カードの文字と競合しないよう、はじまる前の駅名標はうすく
    // ホーム
    ctx.fillStyle = 'rgba(90,90,100,.85)';
    ctx.fillRect(px - sc * 3, pg - sc * 0.6, sc * 6, sc * 0.9);
    ctx.fillStyle = '#ffd23a';
    ctx.fillRect(px - sc * 3, pg - sc * 0.6, sc * 6, Math.max(1, sc * 0.2));
    // ポール
    ctx.strokeStyle = '#3b4656'; ctx.lineWidth = Math.max(1, sc * 0.45);
    // かくれた駅名標のポールは短くする（駅名標のない棒だけが空にのびて見えないように）
    const pt = hideA < 1 && s.pop <= 0.05 ? pg + (pb - pg) * Math.max(0.15, hideA) : pb;
    if (s._mini && s._sx !== undefined && Math.abs(s._sx - px) > 2) {
      // 横へずらした駅番号の札は、ななめの細い引き出し線でホームとつなぐ
      const half = miniW(s) / 2 + 2, tx = Math.max(half, Math.min(cssW - half, s._sx));
      ctx.save();
      ctx.globalAlpha = Math.max(0.35, Math.min(1, al + 0.2));
      ctx.lineWidth = Math.max(1, sc * 0.3);
      ctx.beginPath(); ctx.moveTo(px, pg); ctx.lineTo(px + (tx - px) * 0.15, pg - (pg - pt) * 0.4); ctx.lineTo(tx, pt); ctx.stroke();
      ctx.restore();
    } else { ctx.beginPath(); ctx.moveTo(px, pg); ctx.lineTo(px, pt); ctx.stroke(); }
    if (s.pop > 0.05) top = s;
    else if (al > 0.02) {
      if (s._mini) drawMini(s, s._sx === undefined ? px : s._sx, pb, al);
      else drawSign(s, s._sx === undefined ? px : s._sx, pb, s._fs, list[k - 1], list[k + 1], al);
    }
    // 待ち客
    for (let j = 0; j < s.q.length; j++) {
      const xx = s.x + 1.6 + j * 1.3;
      const yy = surfAt(xx);
      if (s.q[j].mvT > time) continue;
      // 駅が味の名前になった瞬間は、ホームの客がぴょんぴょん跳ねてよろこぶ
      const cu = s.cheerT ? time - s.cheerT : 9;
      const jump = cu > 0 && cu < 1.8 ? Math.abs(Math.sin(cu * 9 + j * 0.9)) * sc * 2.2 * (1 - cu / 1.8) : 0;
      paxDraw(sx(xx), sy(yy) + Math.sin(time * 6 + j) * 0.4 - jump, s.q[j], sc);
    }
  });
  if (top) drawSign(top, top._px, top._pb, top._fs, list[top._k - 1], list[top._k + 1]);
}
// ===== 電車の絵 =====
const FACE = { pen: ['#1f2a3a', '#1f2a3a'], gold: ['#ffcf2a', '#fff2a0'], owl: ['#8a6a4a', '#a8845a'], biz: ['#2f3b55', '#ffe0c0'], stu: ['#24345e', '#ffe0c0'] };
// 先頭車のかざり（小旗・ヘッドマーク・名誉駅長の帽子）。車体の座標系で描く
function drawDeco(fx, dl) {
  ctx.lineWidth = 0.22;
  if (dk(1)) { // 小旗（進行方向のうしろへなびく）
    const px = -fx * 2.2, w = Math.sin(time * 9) * 0.35;
    ctx.strokeStyle = '#556'; ctx.beginPath(); ctx.moveTo(px, -5.6); ctx.lineTo(px, -9.2); ctx.stroke();
    ctx.fillStyle = '#e23a5c';
    ctx.beginPath(); ctx.moveTo(px, -9.2); ctx.lineTo(px - fx * 2.4, -8.5 + w); ctx.lineTo(px, -7.7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - fx * 0.8, -8.47 + w * 0.3, 0.28, 0, 7); ctx.fill();
  }
  if (dk(3)) { // ヘッドマーク（かき氷の絵）
    const hx = fx * 2.75;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e23a5c'; ctx.lineWidth = 0.3;
    ctx.beginPath(); ctx.arc(hx, -3.6, 1.0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7cc8ff'; ctx.beginPath(); ctx.moveTo(hx - 0.5, -3.45); ctx.lineTo(hx + 0.5, -3.45); ctx.lineTo(hx + 0.25, -2.95); ctx.lineTo(hx - 0.25, -2.95); ctx.fill();
    ctx.fillStyle = '#ff8fb0'; ctx.beginPath(); ctx.arc(hx, -3.55, 0.5, Math.PI, 0); ctx.fill();
  }
  if (dk(4)) { // 名誉駅長の帽子
    const hop = train.wave > 0 ? -Math.abs(Math.sin(time * 12)) * 0.9 * Math.min(1, train.wave) : 0;
    ctx.save();
    ctx.translate(fx * 1.75, -5.6 + hop);
    ctx.scale(1.35, 1.35);
    ctx.fillStyle = '#1d2b55';
    ctx.beginPath(); ctx.moveTo(-0.9, 0); ctx.lineTo(0.9, 0); ctx.lineTo(1.2, -1.45); ctx.quadraticCurveTo(0, -1.85, -1.2, -1.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-0.9, -1.5, 1.8, 0.25);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(-0.92, -0.55, 1.84, 0.32);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(fx * 0.95, -0.12, 0.85, 0.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.arc(0, -1.0, 0.3, 0, 7); ctx.fill();
    // ときどきキラッ
    const tw = (time * 1.3) % 2;
    if (tw < 0.4) {
      const a = Math.sin(tw / 0.4 * Math.PI), s = 0.7 * a;
      ctx.fillStyle = `rgba(255,250,200,${a})`;
      ctx.beginPath(); ctx.moveTo(-1.1, -2.2 - s); ctx.lineTo(-0.95, -2.2); ctx.lineTo(-1.1, -2.2 + s); ctx.lineTo(-1.25, -2.2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-1.1 - s, -2.2); ctx.lineTo(-1.1, -2.05); ctx.lineTo(-1.1 + s, -2.2); ctx.lineTo(-1.1, -2.35); ctx.fill();
    }
    ctx.restore();
  }
}
function drawTrain() {
  const n = train.n;
  const dl = dlNow = decoLv();
  const L = LV();
  const winC = rgb(mixA([159, 220, 255], [255, 228, 140], env.dark));
  const bodyC = rgb(mixA(L.b, L.b.map(v => v * 0.76 + 8), env.dark * 0.6));
  for (let i = 0; i < n; i++) {
    const x = carX(i);
    const y = surfAt(x);
    // 前後の台車の高さから傾きを決める（台車は線路の上にのる）
    const fy = surfAt(x + 1.8), ry = surfAt(x - 1.8);
    // 傾きは ±35° まで。急に変わらないよう、なめらかに追いかける
    // 向きは車体の長さぶん（±2.6）の線路から決める。峠で車両ごとの向きの差が小さくなり「へ」の字が目立たない
    const at = Math.max(-0.56, Math.min(0.56, Math.atan2(surfAt(x + 2.6) - surfAt(x - 2.6), 5.2) * 0.6 + Math.atan2(fy - ry, 3.6) * 0.4));
    if (!train.angs) train.angs = [];
    let a = train.angs[i];
    a = a === undefined || !isFinite(a) ? at : a + (at - a) * 0.18;
    train.angs[i] = a;
    // 台車の高さ：ふだんは線路の上。急な坂では低いほうの台車が浮きすぎないよう下げる
    let yb = Math.min(y, (fy + ry) / 2);
    const dyF = 1.8 * Math.sin(a), need = Math.max(fy - dyF, ry + dyF);
    if (need - yb > 1) yb = need - 1;
    ctx.save();
    ctx.translate(sx(x), sy(yb));
    ctx.rotate(a);
    ctx.scale(sc, sc);
    const cab = i === 0 || i === n - 1;
    // 車体
    ctx.fillStyle = bodyC;
    rr(-2.9, -5.6, 5.8, 4.6, 0.9); ctx.fill();
    ctx.lineWidth = 0.25; ctx.strokeStyle = '#334'; ctx.stroke();
    ctx.fillStyle = L.s1; ctx.fillRect(-2.9, -2.4, 5.8, 0.7);
    ctx.fillStyle = L.s2; ctx.fillRect(-2.9, -1.7, 5.8, 0.35);
    if (livI === 5) { // よぞら号は車体に小さな星
      ctx.fillStyle = 'rgba(255,240,170,.9)';
      for (let k = 0; k < 3; k++) { const tw = 0.5 + 0.5 * Math.sin(time * 3 + k * 2 + i); ctx.fillRect(-2.3 + k * 2.1, -5.35 + (k % 2) * 0.25, 0.22 * tw + 0.1, 0.22 * tw + 0.1); }
    }
    if (dk(2)) { // 金のライン（キラッと光が走る）
      ctx.fillStyle = '#ffd23a'; ctx.fillRect(-2.9, -1.33, 5.8, 0.24);
      const gx = -2.9 + ((time * 0.8 + i * 0.13) % 1) * 5.8;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(Math.min(2.6, gx), -1.36, 0.3, 0.3);
    }
    if (i === 0 && decoFx > 0) {
      ctx.strokeStyle = `rgba(255,215,90,${Math.min(1, decoFx / 2)})`; ctx.lineWidth = 0.5;
      rr(-3.5, -6.3 - (dk(4) ? 2.4 : 0), 7, 6.2 + (dk(4) ? 2.4 : 0), 1.4); ctx.stroke();
    }
    // 窓
    for (let w = 0; w < 3; w++) {
      ctx.fillStyle = winC;
      ctx.fillRect(-2.4 + w * 1.7, -4.9, 1.2, 1.5);
      const p = train.seats[i * SEAT + w];
      if (p && p.vis) {
        const hx = -1.8 + w * 1.7, bob = train.wave > 0 ? -Math.abs(Math.sin(time * 16 + w * 1.3 + i)) * 0.7 * Math.min(1, train.wave) : train.stop > 0 ? 0 : Math.sin(time * 14 + w + i) * 0.08;
        const fc = FACE[p.t] || [PAXC[p.c], '#ffe0c0'];
        const hr = p.t === 'kid' ? 0.34 : 0.42, hy = p.t === 'kid' ? -4.1 : -4.25;
        ctx.fillStyle = fc[0];
        ctx.fillRect(hx - 0.5, -3.85 + bob, 1, 0.45);
        ctx.fillStyle = fc[1];
        ctx.beginPath(); ctx.arc(hx, hy + bob, hr, 0, 7); ctx.fill();
        if (p.t === 'pen') { ctx.fillStyle = '#ff9a2a'; ctx.fillRect(hx + 0.25 * train.dir - 0.1, -4.25 + bob, 0.35, 0.15); }
        else if (p.t === 'owl') { ctx.fillStyle = '#fffbe0'; ctx.fillRect(hx - 0.3, -4.35 + bob, 0.2, 0.2); ctx.fillRect(hx + 0.1, -4.35 + bob, 0.2, 0.2); }
        else if (p.t === 'kid') { ctx.fillStyle = '#ffd23a'; ctx.fillRect(hx - 0.36, hy - 0.4 + bob, 0.72, 0.22); }
      }
    }
    drawSeaRoof(i);
    if (cab) {
      const fx = (i === 0 ? 1 : -1) * train.dir;
      ctx.fillStyle = i === 0 ? '#fff38a' : '#ff5050';
      ctx.beginPath(); ctx.arc(fx * 2.6, -1.9, 0.35, 0, 7); ctx.fill();
      // パンタグラフ
      ctx.strokeStyle = '#334'; ctx.lineWidth = 0.25;
      ctx.beginPath(); ctx.moveTo(-1, -5.6); ctx.lineTo(0, -6.8); ctx.lineTo(1, -5.6); ctx.moveTo(-1.2, -6.8); ctx.lineTo(1.2, -6.8); ctx.stroke();
      if (i === 0 && dl) drawDeco(fx, dl);
    }
    // 車輪
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(-1.8, -0.7, 0.7, 0, 7); ctx.arc(1.8, -0.7, 0.7, 0, 7); ctx.fill();
    ctx.restore();
  }
}
// 季節ごとの屋根のかざり（夏＝風鈴、秋＝もみじ、冬＝屋根の雪とつらら、春＝さくらの花びら）。車体の座標系で描く
function drawSeaRoof(i) {
  const z = season();
  if (z === 0) {
    if (i !== 0) return;
    const fx = train.dir, px = fx * 2.4, sw = Math.sin(time * 4) * 0.25;
    ctx.strokeStyle = '#556'; ctx.lineWidth = 0.12;
    ctx.beginPath(); ctx.moveTo(px, -5.6); ctx.lineTo(px + sw, -4.9); ctx.stroke();
    ctx.fillStyle = 'rgba(170,225,255,.95)';
    ctx.beginPath(); ctx.arc(px + sw, -4.75, 0.3, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e23a5c'; ctx.fillRect(px + sw * 1.4 - 0.08, -4.6, 0.16, 0.45);
  } else if (z === 1) {
    for (let k = 0; k < 2; k++) {
      const lx = -1.9 + k * 2.6 + (i % 2) * 0.5, ly = -5.75;
      ctx.fillStyle = k ? '#f08a1c' : '#d8322a';
      ctx.beginPath();
      for (let p = 0; p < 5; p++) {
        const an = -Math.PI / 2 + p * Math.PI * 2 / 5 + (k - 0.5) * 0.5;
        ctx.lineTo(lx + Math.cos(an) * 0.45, ly + Math.sin(an) * 0.45);
        ctx.lineTo(lx + Math.cos(an + 0.63) * 0.18, ly + Math.sin(an + 0.63) * 0.18);
      }
      ctx.fill();
    }
  } else if (z === 2) {
    ctx.fillStyle = 'rgba(250,253,255,.97)';
    rr(-2.95, -6.15, 5.9, 0.75, 0.37); ctx.fill();
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ix = -2.5 + k * 1.6 + (i % 2) * 0.3, ln = 0.35 + ((k + i) % 3) * 0.18;
      ctx.moveTo(ix - 0.14, -5.5); ctx.lineTo(ix, -5.5 + ln); ctx.lineTo(ix + 0.14, -5.5);
    }
    ctx.fillStyle = 'rgba(200,235,255,.9)'; ctx.fill();
  } else {
    ctx.fillStyle = '#ffb3cb';
    for (let k = 0; k < 4; k++) {
      const px = -2.4 + ((k * 37 + i * 13) % 50) / 10, py = -5.72 + (k % 2) * 0.1;
      ctx.beginPath(); ctx.ellipse(px, py, 0.26, 0.15, k, 0, 7); ctx.fill();
    }
  }
}
