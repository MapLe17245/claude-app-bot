'use strict';
// ===== はじめの1分のガイド =====（main.js から分けた。main.js・quest.js のあとに読みこむ）
// 使うもの（main.js / ui.js / sound.js / fx.js）：started, tool, total, time, ptr, stage, barEl, surf, trackL, trackR, cssW, cssH, mapOpen,
//   floats, renFx, laterQ, KEY, FLV, TOOLS, esc, $, sx, sy, surfAt, ctx, toast, sfxClick, sfxUnlock, sfxFlavor, fireworks, confetti,
//   buildBar, barShow（ui.js）
// ※ 読みこみ時にすぐ動くのは、最後の「ガイドを終えたか」の読み出しだけ（localStorage・try で囲む）
const tutCnt = { ice: 0, syr: 0 };
let tut = 0, tutT = 0, tutDone = false, tutRen = null, tutRenAt = 0, tutEndT = -99;
let tutIce0 = 0; // ガイド2/3がはじまったときの「けずった量」（2/3の間もけずりつづける人は先へ進める）
const TUT2_MAX = 18; // ガイド2/3は、いちごを使わなくてもこの秒数で3/3へ（ゲージも時間でのびる）
const tutRenTxt = () => `🎉 <b>${esc(tutRen.name)}駅</b> が誕生！<br><small>${tutRen.fl >= 8 ? 'のせたものが、そのまま駅の名前になる' : 'シロップの味が、そのまま駅の名前になる'}</small>`;
// ガイド2/3は、いま手に持っている道具をそのまま見る（シロップならその味で、ほかなら光る「いちご」へ案内）
let tutSyr = 'ice';
const isSyr = t => typeof t === 'number' && t >= 1 && t <= 7;
// シロップ以外を持っているときは「いまは○○」と道具の名前を出す（ガイドの文と手の道具がずれて見えないように）
function tutToolNow() {
  const t = TOOLS.find(o => o.id === tool);
  return t && t.id !== 1 && !isSyr(t.id) ? `いまは「${t.label}」。` : '';
}
// ガイドは3ステップ（けずる → シロップで改名 → 自由に）。5ステップは手数が多かったので、2/5と3/5、4/5と5/5をまとめた
const TUT = [
  { t: '👆 画面をこすって氷をけずろう<br><small>速くこするほど、どさっと降る</small>', ok: () => tutCnt.ice >= 120 || tutCnt.syr >= 30 || tutRen || tutT > 25 },
  // 2/3：シロップで駅のある山を染めて、駅名が変わる瞬間を見る（このアプリの見せ場）
  // もう別のシロップを持っている人には「いちごを押して」と言わず、その味でなぞるよう案内する
  { t: () => tutRen ? tutRenTxt()
      // 文は「なにで・どこを」＋「どうなる」の2つだけ（いちご以外の味でも同じ長さ）
      : isSyr(tool) ? `${tool === 1 ? '🍓' : '🍧'} 「${esc(FLV[tool].full)}」で駅のある山をなぞろう<br><small>→ <b>「${esc(FLV[tool].full)}○○駅」</b> に改名！</small>`
      // シロップ以外（けずる・白玉・スプーンなど）を持っているときは、光っている「いちご」ボタンと同じことを言う
      : `🍓 ${tool === 'ice' ? '' : tutToolNow()}下の「いちご」をタップして、駅のある山をなぞろう<br><small>→ <b>「いちご○○駅」</b> に改名！</small>`,
    // 指示どおりにしない人（こすりつづける・駅のない所を塗る）でも詰まらないよう、18秒たつか、たくさん塗る／けずりつづけたら先へ進む
    ok: () => (tutRen && tutT - tutRenAt > 4) || (!tutRen && (tutT > TUT2_MAX || (tutT > 10 && tutCnt.syr > 160) || (tutT > 8 && tutCnt.ice - tutIce0 > 260))) },
  { t: '🚃 電車が客を乗せると、新しい道具が出る<br><small>味をつけた駅ほど客がよく来るよ</small>', ok: () => tutT > 8 },
];
const hintEl = $('hint');
const arrowEl = $('arrow');
// ガイド2/3：いちごボタンの真上に、はねる矢印を出す
let tutBarFix = false;
function tutArrow() {
  const ichigo = barEl.children[1];
  const on = !!ichigo && started && !tutDone && tut === 1 && !tutRen && !isSyr(tool);
  // はじめの5秒は強く光らせ、そのあとはおだやかに（8秒ごとに1.2秒だけ強くはねて思い出させる）
  const calm = on && tutT > 5 && tutT % 8 > 1.2;
  if (ichigo) { ichigo.classList.toggle('glow', on); ichigo.classList.toggle('call', on); ichigo.classList.toggle('calm', calm); }
  arrowEl.classList.toggle('hide', !on);
  arrowEl.classList.toggle('calm', calm);
  barEl.classList.toggle('focus1', on && !!ichigo && ichigo.style.display !== 'none');
  if (!on) return;
  // 道具バーのページがかわっていちごボタンがかくれているときは、見えるページまで戻す
  if (!tutBarFix && ichigo.style.display === 'none') {
    tutBarFix = true; // 戻すのは1回だけ（自分でページを送って別の味を探す人のじゃまをしない）
    barShow(ichigo);
  }
  if (ichigo.style.display === 'none') { arrowEl.classList.add('hide'); barEl.classList.remove('focus1'); return; }
  barEl.classList.add('focus1');
  const r = ichigo.getBoundingClientRect();
  const rs = stage.getBoundingClientRect();
  arrowEl.style.left = `${r.left + r.width / 2 - rs.left}px`;
}
// 路線図・写真ボタンは、はじめはうすく。ガイドの最後で「新しい機能」として光らせる
let uiShown = false;
function revealUI(glow) {
  if (uiShown) return;
  uiShown = true;
  for (const id of ['bMap', 'bCam']) {
    const b = $(id); b.classList.remove('dim', 'hide');
    if (glow) { b.classList.add('glow'); setTimeout(() => b.classList.remove('glow'), 6000); }
  }
}
function tutShow() {
  tutArrow();
  if (tutDone) revealUI(false);
  else if (tut >= 2) revealUI(false); // 最後のステップで🗺📷を出す（光らせない：ガイドのあとは🎯お題ひとつに目を向ける）
  else if (!uiShown) { $('bMap').classList.add('dim'); $('bCam').classList.add('dim', 'hide'); } // ガイド中は📷をかくす
  if (tutDone || tut >= TUT.length) { hintEl.classList.add('off'); return; }
  tutRender();
  hintEl.classList.remove('off', 'pop'); void hintEl.offsetWidth; hintEl.classList.add('pop');
  hintY = -1; placeHint();
}
// 吹き出しの中身だけを書きかえる（道具を持ちかえたときにも使う）
function tutRender() {
  if (tutDone || tut >= TUT.length) return;
  const tt = TUT[tut].t;
  hintEl.innerHTML = `<span class="hn">${tut + 1}/${TUT.length}</span>${typeof tt === 'function' ? tt() : tt}` +
    (tut === 0 || (tut === 1 && !tutRen) ? '<span class="hbar"><i></i></span>' : '');
  tutBar();
}
// ガイド1/3・2/3は、こすった量・なぞった量のゲージを出す（さわると進むことが一目で分かる）
// 2/3は「改名」がゴールなので、なぞっただけでは9割で止める（改名したら吹き出しが「誕生！」に変わる）
function tutBar() {
  const b = hintEl.querySelector('.hbar i');
  if (!b) return;
  // 2/3は時間でもゆっくりのびる（指示どおりにしなくても、待てば進むことが見える）
  const v = tut === 0 ? Math.max(tutCnt.ice / 120, tutCnt.syr / 30) : Math.max(Math.min(0.9, tutCnt.syr / 50), tutT / TUT2_MAX);
  b.style.width = `${Math.round(Math.min(1, v) * 100)}%`;
}
// ガイドの吹き出しは、山と駅名標より上の空に出す。空がせまいときは画面の下（道具のすぐ上）に
let hintY = -1, signTopY = 1e9;
let hintSide = 0; // 吹き出しを器の左の空に出しているとき、その中心のx（0＝まんなか）
function placeHint() {
  if (!cssH || hintEl.classList.contains('off')) return;
  let mn = 1e9;
  if (surf) for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  const peak = mn < 1e9 ? sy(mn) - 8 : cssH;
  const hh = hintEl.offsetHeight || 50;
  const upper = Math.min(peak, signTopY) - 18; // 駅名標とのあいだに少しゆとり（画面の中ほどが混んで見えないように）
  const minTop = 44; // 車内案内（LED）の下
  let y, side = 0;
  if (upper - hh >= minTop) y = Math.max(minTop, Math.min(upper - hh, cssH * 0.5));
  else {
    // 横長の画面（PC）は、器の左の空があいていれば、そこに出す（画面の下に出すと器の脚や台にかぶって見えていた）
    const hw = hintEl.offsetWidth || 240, room = trackR > trackL ? sx(trackL) - 20 : 0;
    if (cssW > cssH * 1.1 && room > hw + 12) { side = Math.max(hw / 2 + 12, room / 2); y = Math.max(minTop + 40, Math.min(cssH * 0.34, cssH - hh - 120)); }
    else y = cssH - hh - (arrowEl.classList.contains('hide') ? 8 : 48); // 矢印が出ているときは矢印の上
  }
  if (side !== hintSide) { hintSide = side; hintEl.style.left = side ? `${Math.round(side)}px` : ''; hintY = -1; }
  // 上へ逃げるのはすぐ（駅名標や山にかからない）、下へ戻るのはゆっくり（ちらつかない）
  if (hintY < 0 || y < hintY - 2 || y - hintY > 14) { hintY = y; hintEl.style.bottom = 'auto'; hintEl.style.top = `${Math.round(y)}px`; }
}
// ガイド1/3・2/3で手がとまっていたら、空に「👆」がこする動きをして見せる（さわると進むことを伝える）
let tutIdle = 0;
function drawIdleHand() {
  // まだ一度もこすっていないときは、待たせずにすぐお手本を出す（電車が走るだけの「何も起きない時間」をなくす）
  const wait = tut === 0 && tutCnt.ice < 1 ? 0.4 : 3;
  if (!started || tutDone || tut > 1 || tutIdle < wait || mapOpen) return;
  if (tut === 1 && (!isSyr(tool) || tutRen)) return; // 2/3でシロップを持つ前は、いちごボタンの矢印にまかせる／改名したら出さない
  let mn = 1e9;
  if (surf) for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  if (mn >= 1e9) return;
  const u = time * 1.6;
  let cx = sx((trackL + trackR) / 2), w = Math.min(cssW * 0.28, 120);
  // 吹き出しの下・山の上の空（いちごのときは山の上をなぞる）
  let y = tut === 0 ? sy(mn) - 60 : sy(mn) + 6;
  const hb = hintEl.getBoundingClientRect(), b = stage.getBoundingClientRect();
  const hOn = !hintEl.classList.contains('off');
  if (hintSide && hOn) {
    // 吹き出しが器の左の空にあるとき（PC）は、まんなかの山の上の空でそのままお手本を見せる
    if (tut === 0) y = Math.max(96, Math.min(signTopY, sy(mn)) - 40);
  } else {
  if (hOn && y - 24 < hb.bottom - b.top) y = hb.bottom - b.top + 28;
  // 1/3（こする）は、吹き出しの下が駅名標でせまいときは、吹き出しの上の広い空でお手本を見せる（駅名標に👆が重ならない）
  if (tut === 0 && hOn && y + 34 > Math.min(signTopY, sy(mn))) {
    if (hb.top - b.top > 120) y = hb.top - b.top - 62;
    else {
      // 上もせまい（横長のPC画面など）ときは、吹き出しの左がわの空で、吹き出しと同じ高さにこすって見せる
      const room = hb.left - b.left - 24;
      if (room > 120) { w = Math.min(120, room * 0.4); cx = hb.left - b.left - 16 - w - 12; y = hb.top - b.top + hb.height / 2 - 16; }
    }
  }
  }
  const x = cx + Math.sin(u * Math.PI) * w;
  y = Math.min(y, cssH - 120) + Math.cos(u * Math.PI * 2) * 4;
  const a = Math.min(1, (tutIdle - wait) * 1.5) * 0.9;
  ctx.save();
  ctx.globalAlpha = a * 0.45;
  ctx.strokeStyle = tut === 0 ? '#fff' : '#ff5a7a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) { const v = u - i * 0.04, px = cx + Math.sin(v * Math.PI) * w, py = y + Math.cos(v * Math.PI * 2) * 4; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.stroke();
  ctx.globalAlpha = a;
  ctx.font = '30px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('👆', x, y - 4);
  ctx.restore();
}
function updTut(dt) {
  if (!started || tutDone) { if (!arrowEl.classList.contains('hide')) tutArrow(); return; }
  tutIdle = ptr.down ? 0 : tutIdle + dt;
  tutT += dt;
  if (((tutT * 4) | 0) !== (((tutT - dt) * 4) | 0)) {
    if (tut === 1) tutArrow();
    if (tut <= 1) tutBar();
    if (tool !== tutSyr) {
      tutSyr = tool;
      if (tut === 1 && !tutRen) tutRender();
    }
    placeHint();
  }
  if (!TUT[tut].ok()) return;
  tut++; tutT = 0;
  if (tut === 1) tutIce0 = tutCnt.ice;
  if (tut === 2) tutReveal();
  if (tut >= TUT.length) {
    tutDone = true;
    try { localStorage.setItem(KEY + '_tut', '1'); } catch (e) { /* noop */ }
    // ガイドを終えたしるしに、小さく花火（ここからは自由に遊ぶ時間だと伝える）
    fireworks(2);
    // 「次にやること」は🎯お題ひとつだけ。すぐ大きく出して（questFirst）、ほかの機能の案内はしばらく待たせる
    tutEndT = time; questFirst = 1; questT = Math.min(questT, 1.2);
    toast('🎆 <b>全線開通</b>おめでとう！');
    // ガイド中に後回しにしていた案内は、main.js の pumpTips が1つずつ間をあけて出す
  } else sfxClick();
  tutShow();
}
// ガイド3/3「電車が客を乗せると、新しい道具が出る」の瞬間に、ガイド中にとどいていた道具をバーに出して光らせる
// （ui.js の barHeld は tut < 2 のあいだだけ道具をかくす。ここで tut は 2 になっている）
function tutReveal() {
  const shown = new Set([...barEl.children].map(b => b.title));
  buildBar();
  let last = null;
  for (const b of barEl.children) {
    if (shown.has(b.title) || b.classList.contains('lock')) continue;
    last = b;
    b.classList.add('glow');
    setTimeout(() => b.classList.remove('glow'), 4000);
  }
  if (last) { barShow(last); sfxUnlock(); }
}
// シロップの味がついた駅ができた／改名したとき（はじめての1回は大きく祝う）
let renChain = 0, renChainT = -99;
function flavorFx(s) {
  s.cheerT = time + 0.6; // 光の輪と同時に、ホームの客が跳ねる
  if (tutDone || tutRen) { // ガイドのあとも、味の駅ができたら小さくお祝い
    // 改名れんさ：3秒以内につづけて改名すると、ジャーンの音が上がっていき、4れんさからは光の輪も大きく
    renChain = time >= renChainT && time - renChainT < 3 ? renChain + 1 : 1; renChainT = time;
    const ch = renChain;
    // 改名そのものの浮き文字だけは、改名の見せ場でも出す（ほかの浮き文字は renQuiet で止まる）
    if (s.renT && time - s.renT < 1) floats.push({ x: s.x, y: surfAt(s.x) - 24, text: `${s.mix ? `🍹${s.mix}に` : FLV[s.fl].full + (s.fl >= 8 ? 'の駅に' : '味に')}！${ch >= 2 ? ` れんさ×${ch}` : ''}`, color: s.mix ? '#9ff0ff' : ch >= 2 ? '#ffb0e0' : '#ffe08a', life: 1.6, st: s });
    renFx.push({ s, t0: time + 0.6, big: ch >= 4 });
    sfxFlavor(s, ch >= 4, Math.min(ch - 1, 7) * 2);
    if (ch >= 3) confetti(s.x, surfAt(s.x) - 12);
    if (ch === 5 && tutDone) toast(`🌈 改名<b>5れんさ</b>！ ${esc(s.name)}駅 まで一気に塗りかえた`);
    return;
  }
  tutRen = s; tutRenAt = tut === 1 ? tutT : 0;
  const y = surfAt(s.x);
  // 「○○味の駅！」の浮き文字は出さない（吹き出しが「🎉 ○○駅 が誕生！」に変わるので、同じことを2か所に書かない）
  confetti(s.x, y - 12); setTimeout(() => confetti(s.x, y - 16), 350);
  // はじめての改名は大きく：駅名標から味の色の光の輪＋ジャーン
  renFx.push({ s, t0: time + 0.6, big: true });
  sfxFlavor(s, true);
  sfxUnlock();
  if (tut === 1) { hintEl.innerHTML = `<span class="hn">2/${TUT.length}</span>${tutRenTxt()}`; hintEl.classList.remove('pop'); void hintEl.offsetWidth; hintEl.classList.add('pop'); tutArrow(); }
}
try { if (localStorage.getItem(KEY + '_tut') === '1') { tutDone = true; } } catch (e) { /* noop */ }
