'use strict';
// ===== 道具バー と 器えらび =====（main.js から分けた。main.js のすぐあとに読みこむ）
// 使うもの（main.js / sound.js / guide.js）：TOOLS, TOPPING, TIPS, FLV, total, tool, tipSeen, emitAcc, nextShape, makeShape, rgb,
//   toast, led, initAudio, sfxClick, sfxOpen, sfxUnlock, started, stations, bury, BOWLS, bowlI, BW, buildBowl, save, meltGrace,
//   quest, questT, questShow, seenBowl, startNow, tut, tutDone, tutRen, tutSyr, guiding, tutRender, placeHint, tutArrow
// ※ 読みこみ時にすぐ動くのは、ボタンへのイベントの登録だけ（buildBar の最初の呼び出しは boot.js）

// ===== 道具バー =====
const barEl = $('bar');
// ガイド1/3・2/3のあいだに解放された道具は、バーにまだ並べない（押すボタンを けずる・いちご・メロン にしぼる）。
// ガイド3/3「客を乗せると新しい道具が出る」の瞬間に、まとめて出して光らせる（guide.js の tutReveal）
const barHeld = t => !tutDone && tut < 2 && t.need > 0 && total >= t.need && t.id !== tool;
const heldTools = () => TOOLS.filter(barHeld);
function buildBar() {
  barEl.innerHTML = '';
  // ロック中の道具は「次に解放されるもの」1つだけ出し、残りは「？」の札1つにまとめる（グレーの丸を並べない）
  const lockedL = TOOLS.filter(t => total < t.need).sort((a, b) => a.need - b.need);
  for (const t of TOOLS) {
    const locked = total < t.need;
    if (locked && t !== lockedL[0]) continue;
    if (barHeld(t)) continue;
    const b = document.createElement('button');
    b.className = 'tool' + (tool === t.id ? ' sel' : '') + (locked ? ' lock' : '');
    const dot = document.createElement('div');
    dot.className = 'dot';
    if (t.id === 'ice') { dot.textContent = '🧊'; dot.style.background = '#cfeaff'; }
    else if (t.id === 'mochi') { dot.style.background = 'radial-gradient(circle at 35% 35%,#fff,#e6e6dc)'; }
    else if (t.id === 'fruit') { dot.textContent = '🍒'; dot.style.background = '#ffd9a0'; }
    else if (t.id === 'spoon') { dot.textContent = '🥄'; dot.style.background = '#e4e8f0'; }
    else if (t.id === 'wafer') { dot.style.background = 'repeating-linear-gradient(90deg,#d29a4e 0 3px,#b0782e 3px 4px)'; dot.style.borderRadius = '5px'; }
    else dot.style.background = rgb(FLV[t.id].c);
    if (t.id === 6) dot.textContent = '●';
    const lb = document.createElement('div');
    lb.textContent = t.label.length > 5 ? 'Bハワイ' : t.label;
    b.appendChild(dot); b.appendChild(lb);
    b.title = t.label;
    if (locked) {
      const lk = document.createElement('span'); lk.className = 'lk'; lk.textContent = '🔒'; b.appendChild(lk);
      const nd = document.createElement('small'); nd.className = 'need'; nd.textContent = `${t.need}人で解放`; b.appendChild(nd);
      // 解放までの進み具合のバー（客が1人ふえるたびに少しずつのびる。序盤も「何かが進んでいる」のが見える）
      if (t === lockedL[0]) {
        const pb = document.createElement('span'); pb.className = 'pbar'; pb.appendChild(document.createElement('i')); b.appendChild(pb);
        b.dataset.need = t.need;
        b.dataset.from = Math.max(0, ...TOOLS.filter(o => o.need < t.need).map(o => o.need));
      }
    }
    if (t.id === 1 && tut === 1 && started && !tutDone) b.classList.add('glow');
    b.addEventListener('click', () => {
      initAudio();
      if (total < t.need) {
        toast(`🔒「<b>${t.label}</b>」は のべ乗客 <b>${t.need}人</b> で解放<br><small>いま${total}人・あと${t.need - total}人。電車が客を乗せる／🎯お題たっせい／氷をけずると見物客が来て増える</small>`, true);
        sfxClick(); return;
      }
      b.classList.remove('glow');
      tool = t.id; emitAcc = 0; sfxClick();
      nextShape = TOPPING[tool] ? makeShape(tool) : null;
      if (TIPS[tool] && !tipSeen[tool]) { tipSeen[tool] = 1; toast(TIPS[tool], true); }
      // ガイド2/3の文は、いま持った道具にすぐ合わせる
      if (guiding() && tut === 1 && !tutRen) { tutSyr = tool; tutRender(); placeHint(); tutArrow(); }
      for (const c of barEl.children) c.classList.remove('sel');
      b.classList.add('sel');
      barShow(b);
      toolPop(b);
    });
    barEl.appendChild(b);
  }
  if (lockedL.length > 1) {
    const rest = lockedL.slice(1);
    const b = document.createElement('button');
    b.className = 'tool lock more';
    b.innerHTML = `<div class="dot" style="background:#3a5578;color:#ffd76a;font-weight:bold">？</div><div>あと${rest.length}種</div>`;
    b.title = 'まだかくれている道具';
    b.addEventListener('click', () => {
      initAudio(); sfxClick();
      // この先に何が出るかを3つまで見せる（全体の見通しがつくように）
      const nx = rest.slice(0, 3).map(t => `${t.label}<small>(${t.need}人)</small>`).join(' → ') + (rest.length > 3 ? ' → …' : '');
      toast(`🎁 かくれた道具が <b>あと${rest.length}種</b><br>${nx}<br><small>電車で客を運ぶ・🎯お題・氷をけずると増えるよ（ぜんぶは 🗺→❓遊び方）</small>`, true);
    });
    barEl.appendChild(b);
  }
  layoutBar();
  updLockBar();
}
// ロック中の道具の進み具合バーを、いまの のべ乗客に合わせる（updStats から呼ぶ。数がふえたら少し光る）
let lockP = -1;
function updLockBar() {
  const b = barEl.querySelector('.tool.lock[data-need]');
  const i = b && b.querySelector('.pbar i');
  if (!i) return;
  const need = +b.dataset.need, from = +b.dataset.from;
  const p = Math.max(0, Math.min(1, (total - from) / Math.max(1, need - from)));
  i.style.width = `${Math.round(p * 100)}%`;
  b.title = `${b.title.split('（')[0]}（あと${Math.max(0, need - total)}人）`;
  if (lockP >= 0 && p > lockP && b.animate) {
    try { i.animate([{ filter: 'brightness(2.2)' }, { filter: 'none' }], { duration: 600 }); } catch (e) { /* noop */ }
  }
  lockP = p;
}
// 道具を持ちかえたとき、ボタンの丸がぽよんと跳ねる（持ちかえた手ごたえ）
function toolPop(b) {
  const d = b.querySelector('.dot');
  if (!d || !d.animate) return;
  try { d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3) translateY(-4px)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); } catch (e) { /* noop */ }
}
// 道具バーの幅あわせ：はいりきるならボタンを細くして全部見せる。
// はいりきらないときは「ページ送り」：まるごと見える数（barK）だけを表示して、ほかは display:none。
// スクロールしないので、どんな画面幅・どんな操作でも、半分切れたボタンは出ない。左右の◀▶はバーの外の専用のすき間に置く
const BAR_GAP = 6, BAR_PAD = 8, BAR_ARW_L = 28, BAR_ARW_R = 30;
let barK = 0, barFirst = 0, barPaged = false;
function layoutBar() {
  const btns = [...barEl.children], n = btns.length;
  if (!n) return;
  const full = innerWidth >= 700 && innerWidth >= innerHeight ? 66 : 58;
  const avail = (barEl.parentNode ? barEl.parentNode.clientWidth : innerWidth) - BAR_PAD * 2;
  let w = full, tight = false;
  barK = n; barPaged = false;
  if (avail > 0 && n * full + (n - 1) * BAR_GAP > avail) {
    const fit = Math.floor((avail - (n - 1) * BAR_GAP) / n);
    if (fit >= 49) { w = fit; tight = fit < 56; }
    else {
      barPaged = true;
      const room = avail + BAR_PAD * 2 - BAR_ARW_L - BAR_ARW_R; // 左右のすき間は CSS の #bar.paged と同じ
      const k = Math.max(1, Math.floor((room + BAR_GAP) / (50 + BAR_GAP)));
      barK = Math.min(k, n);
      w = Math.min(full, Math.floor((room - (barK - 1) * BAR_GAP) / barK));
      tight = w < 56;
    }
  }
  barFirst = Math.max(0, Math.min(barFirst, n - barK));
  barEl.classList.toggle('tight', tight);
  barEl.classList.toggle('paged', barPaged);
  btns.forEach((b, i) => {
    b.style.width = `${w}px`;
    b.style.display = barPaged && (i < barFirst || i >= barFirst + barK) ? 'none' : '';
  });
  updBarMore();
}
// 選んだ道具・新しく出た道具が見えるページへ（いちばん少なく動かす）
function barShow(btn) {
  const i = [...barEl.children].indexOf(btn);
  if (i < 0 || !barPaged) return;
  let to = barFirst;
  if (i < barFirst) to = i;
  else if (i > barFirst + barK - 1) to = i - barK + 1;
  if (to === barFirst) return;
  barGo(to, to > barFirst ? 1 : -1);
}
// ページをかえる（ボタンが横からすっと入ってくる）
function barGo(to, dir) {
  barFirst = to;
  layoutBar();
  for (const b of barEl.children) {
    if (b.style.display === 'none' || !b.animate) continue;
    try { b.animate([{ transform: `translateX(${dir * 26}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' }); } catch (e) { /* noop */ }
  }
}
// ツールバーの左右に、まだ道具があることを知らせる矢印
const barMore = $('barMore'), barLess = $('barLess');
function updBarMore() {
  if (!barMore) return;
  const n = barEl.children.length;
  const rN = barPaged ? Math.max(0, n - barFirst - barK) : 0, lN = barPaged ? barFirst : 0;
  barMore.classList.toggle('off', !rN);
  // 矢印の下に、かくれている道具の数を小さく出す（「まだある」ことが一目で分かる）
  barMore.innerHTML = `▶<small>${rN}</small>`;
  if (barLess) { barLess.classList.toggle('off', !lN); barLess.innerHTML = `◀<small>${lN}</small>`; }
}
// ▶◀は「見えている数−1」ずつ送る（1つは前のページと重ねて、どこにいるか分かるように）
function barPage(dir) {
  initAudio(); sfxClick();
  const n = barEl.children.length;
  const to = Math.max(0, Math.min(n - barK, barFirst + dir * Math.max(1, barK - 1)));
  if (to !== barFirst) barGo(to, dir);
}
// バーを左右にはらっても、ページがかわる
let barSw = null, barSwAt = -1e9;
barEl.addEventListener('pointerdown', e => { barSw = { x: e.clientX, y: e.clientY }; }, { passive: true });
barEl.addEventListener('pointerup', e => {
  if (!barSw || !barPaged) { barSw = null; return; }
  const dx = e.clientX - barSw.x, dy = e.clientY - barSw.y;
  barSw = null;
  if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.3) { barSwAt = performance.now(); barPage(dx < 0 ? 1 : -1); }
}, { passive: true });
// はらった直後のクリックは道具えらびにしない（はらった指の下のボタンが選ばれないように）
barEl.addEventListener('click', e => { if (performance.now() - barSwAt < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
barEl.addEventListener('pointercancel', () => { barSw = null; }, { passive: true });
if (barMore) barMore.addEventListener('click', () => barPage(1));
if (barLess) barLess.addEventListener('click', () => barPage(-1));
window.addEventListener('resize', layoutBar);

// ===== 器えらび（作り直し） =====
const bowlEl = $('bowlSel'), blist = $('blist');
function bowlIcon(cv2, B) {
  const g = cv2.getContext('2d');
  cv2.width = 180; cv2.height = 100;
  g.clearRect(0, 0, 180, 100);
  const cx = 90, bot = B.legs ? 72 : 90, dep = Math.max(12, B.dep * 120), top = bot - dep;
  const wT = B.top * 1.8, wB = B.bot * 1.8;
  const path = () => {
    g.beginPath(); g.moveTo(cx - wT, top);
    if (B.shape === 'line') { g.lineTo(cx - wB, bot); g.lineTo(cx + wB, bot); }
    else { g.quadraticCurveTo(cx - wT, bot, cx - wB, bot); g.lineTo(cx + wB, bot); g.quadraticCurveTo(cx + wT, bot, cx + wT, top); }
    g.lineTo(cx + wT, top); g.closePath();
  };
  // 氷の山
  g.fillStyle = '#f4fbff'; g.strokeStyle = '#9cc4e4'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx - wT + 4, top + 2);
  for (let x = -wT + 4; x <= wT - 4; x += 4) g.lineTo(cx + x, top - 6 - 12 * Math.exp(-((x - wT * 0.25) ** 2) / (wT * 8)) - 7 * Math.exp(-((x + wT * 0.4) ** 2) / (wT * 5)));
  g.lineTo(cx + wT - 4, top + 2); g.closePath(); g.fill(); g.stroke();
  path();
  const col = { glass: 'rgba(170,215,250,.75)', cup: '#e63c50', dish: '#f6f6f0', tarai: '#a8b4c2' }[B.id];
  g.fillStyle = col; g.fill();
  g.strokeStyle = B.id === 'dish' ? '#3c6ec8' : 'rgba(40,60,90,.5)'; g.lineWidth = 2; g.stroke();
  if (B.id === 'cup') { g.fillStyle = '#fff'; for (let y = top + 6; y < bot - 3; y += 12) g.fillRect(cx - wT + 3 + (y - top) * (wT - wB) / dep, y, (wT - (y - top) * (wT - wB) / dep) * 2 - 6, 5); }
  if (B.legs) { g.fillStyle = 'rgba(170,215,250,.85)'; g.fillRect(cx - 5, bot, 10, 16); g.fillRect(cx - 26, bot + 14, 52, 5); }
  // 小さな電車
  g.fillStyle = '#fffaf0'; g.strokeStyle = '#e23a5c'; g.lineWidth = 1.5;
  g.fillRect(cx - wT * 0.55, top - 16, 18, 8); g.strokeRect(cx - wT * 0.55, top - 16, 18, 8);
}
function openBowls() {
  initAudio(); sfxClick();
  $('bReset').classList.remove('glow');
  blist.innerHTML = '';
  BOWLS.forEach((B, i) => {
    const b = document.createElement('button');
    const lock = total < B.need;
    b.className = 'bw' + (i === bowlI ? ' cur' : '') + (lock ? ' lock' : '');
    const c = document.createElement('canvas'); bowlIcon(c, B); b.appendChild(c);
    const nm = document.createElement('b'); nm.textContent = (lock ? '🔒 ' : '') + B.n; b.appendChild(nm);
    const d = document.createElement('small'); d.textContent = lock ? `のべ乗客 ${B.need}人で解放（あと${B.need - total}人）` : B.d; b.appendChild(d);
    b.addEventListener('click', () => {
      if (lock) { sfxClick(); toast(`🔒「<b>${B.n}</b>」は のべ乗客 <b>${B.need}人</b> で使えるようになるよ`, true); return; }
      resetBowl(i);
    });
    blist.appendChild(b);
  });
  bowlEl.classList.remove('hide');
}
function closeBowls() { bowlEl.classList.add('hide'); }
function resetBowl(i) {
  closeBowls();
  if (started) for (const s of stations) if (!s.kind.startsWith('term') && s.age > 3) bury(s, 2);
  const changed = i !== bowlI;
  bowlI = i; save();
  buildBowl();
  meltGrace = Math.max(meltGrace, 30);
  if (quest && !quest.ok && quest.t !== 'make') { quest = null; questT = 3; questShow(false); } // 高さ・駅数のお題は器が変わったら出し直す
  const B = BW();
  toast(changed ? `${B.ic} <b>${B.n}</b>のかき氷になった！<br><small>始発は「${B.term[0]}」駅</small>` : '🍧 新しいかき氷にしました', true);
  led(`${B.n}線　まもなく開通です`, true);
  sfxOpen();
  if (!started) startNow();
}
$('bReset').addEventListener('click', openBowls);
$('bClose').addEventListener('click', () => { sfxClick(); closeBowls(); });
$('bCancel').addEventListener('click', () => { sfxClick(); closeBowls(); });
bowlEl.addEventListener('click', e => { if (e.target === bowlEl) closeBowls(); });
function checkBowl() {
  let cnt = 0;
  for (const B of BOWLS) if (total >= B.need) cnt++;
  if (cnt <= seenBowl) return;
  const B = BOWLS[cnt - 1];
  seenBowl = cnt; save();
  setTimeout(() => {
    const m = `${B.ic} 新しい器「<b>${B.n}</b>」が使えるようになった！<br><small>上の 🍧 ボタンから選べるよ</small>`;
    if (guiding()) laterToast(m); else toast(m); // ガイド中は消さずに、ガイドのあとへ回す
    sfxUnlock();
    $('bReset').classList.add('glow');
    setTimeout(() => $('bReset').classList.remove('glow'), 8000);
  }, 1500);
}
