'use strict';
// ===== 路線図・スタンプ帳（🗺 のシート） =====
// main.js のあとに読みこむ。ここの関数は、ループ（main.js の frame）やボタンから「動いている間」に呼ばれるだけ
// 共通の小物（esc・KLB・colOf）は main.js の「浮き文字・トースト・LED」の近くにある
const mapEl = $('map'), mlist = $('mlist'), mcv = $('mcv'), mctx = mcv.getContext('2d');
const WHY = ['とけて廃止', '地形が変わって廃止', '器ごと廃止'];
function fmt(sec) { sec = Math.max(0, Math.round(sec)); const m = (sec / 60) | 0; return m ? `${m}分${sec % 60}秒` : `${sec}秒`; }
function sortedStations() { return stations.slice().sort((a, b) => a.x - b.x); }
function renderMap(force) {
  if (!force && performance.now() - mapTouch < 900) return; // タップ中は書き換えない
  mcv.style.display = mapTab === 'map' ? '' : 'none';
  if (mapTab === 'stamp') { renderStamps(); return; }
  if (mapTab === 'help') { renderHelp(); return; }
  const list = sortedStations();
  let top = null;
  for (const s of list) if (!top || s.used > top.used) top = s;
  const P = PH[phase()];
  let h = (firstTip.map ? '' : '<div class="mtip">👋 <b>はじめての路線図</b><br>上の図＝かき氷の断面と走る電車。下の駅をタップすると発車メロディ。とけた駅は「廃駅の記録」に残ります。<br>ぜんぶの機能は <b>❓遊び方</b> のタブで見わたせます</div>') +
    `<div class="msum">${BW().ic} <b>${BW().n}線</b>${P.ic} ${dayN}日目（${SEA[season()].ic}${SEA[season()].n}）の${P.n}${wx ? `（${WX[wx.k].n}）` : ''}<br>営業中 <b>${list.length}</b>駅　開業 累計 <b>${opened}</b>駅　廃駅 <b>${graves.length}</b>` + (questN ? `　🎯お題 <b>${questN}</b>回` : '') + (seaN ? `　🍁季節のお題 <b>${seaN}</b>回` : '');
  if (top && top.used > 0) h += `<br>いちばん人気：<b>${esc(top.name)}駅</b>（${top.used}人）`;
  h += '</div><div class="mh">🚉 いまの路線 <small>タップで発車メロディ</small></div><div class="line">';
  list.forEach((s, i) => {
    const here = train.at === s;
    const st = starOf(s.used);
    const olds = s.olds.length ? `・旧 ${s.olds.map(esc).join('、')}` : '';
    const col = s.kind.startsWith('term') ? '#3c4660' : colOf(s.k2, s.fl);
    h += `<div class="st${here ? ' here' : ''}" data-m="${esc(s.name)}"><i style="--c:${col}">${i + 1}</i>` +
      `<div class="nm">${esc(s.name)}駅${st ? `<span class="sr">${'★'.repeat(st)}</span>` : ''}<small>${s.mix ? '🍹ミックス・' : ''}${KLB[s.k2] || ''}・待ち${s.q.length}人・営業${fmt(s.age)}${olds}</small></div>` +
      `<div class="us"><b>${s.used}</b>人${here ? '<em>🚃停車中</em>' : ''}</div></div>`;
    const nx = list[i + 1];
    if (!train.at && nx && train.head > s.x && train.head <= nx.x) h += `<div class="run">🚃 ${train.dir > 0 ? '▼' : '▲'} 走行中</div>`;
  });
  h += '</div><div class="mh">🪦 廃駅の記録 <small>思い出のメロディ</small></div>';
  if (!graves.length) h += `<div class="none">まだ廃駅はありません。<br>🔥猛暑にすると、駅はとけていきます…</div>`;
  else {
    h += '<div class="line dead">';
    for (const g of graves) {
      h += `<div class="st" data-m="${esc(g.n)}"><i style="--c:${colOf(g.k, g.f)}">廃</i>` +
        `<div class="nm">${esc(g.n)}駅<small>${KLB[g.k] || ''}・${WHY[g.w] || WHY[0]}・営業${fmt(g.s)}</small></div>` +
        `<div class="us"><b>${g.u | 0}</b>人</div></div>`;
    }
    h += '</div>';
  }
  if (h !== mapHTML) { mapHTML = h; mlist.innerHTML = h; }
}
function renderStamps() {
  const cnt = [0, 0, 0, 0, 0];
  for (const g of stamps) cnt[Math.min(4, g.r | 0)]++;
  const kinds = {};
  for (const g of stamps) kinds[g.k] = 1;
  const fls = {};
  for (const g of stamps) if (!(g.k || '').startsWith('term')) fls[g.f] = 1;
  let h = (firstTip.stamp ? '' : '<div class="mtip">👋 <b>はじめてのスタンプ帳</b><br>電車がはじめて着いた駅で、自動でスタンプが押されます。夜や雨の日はレアが出やすい！</div>') +
    `<div class="msum">集めたスタンプ <b>${stamps.length}</b>個　ふつう ${cnt[0] + cnt[1]}・<span style="color:${TIER[2].c}">レア ${cnt[2]}</span>・<span style="color:${TIER[3].c}">超レア ${cnt[3]}</span>・<span style="color:${TIER[4].c}">幻 ${cnt[4]}</span>` +
    `<br>味のコンプ <b>${Object.keys(fls).length}</b>/${FLV.length}　地形のコンプ <b>${['peak', 'valley', 'lake', 'bridge'].filter(k => kinds[k]).length}</b>/4` +
    `<br>季節限定 ${SEA.map((z, i) => `${z.ic}<b>${stamps.filter(g => g.z === i).length}</b>`).join(' ')}` +
    (seaAll ? ' <span style="background:#e0508a;color:#fff;border-radius:999px;padding:0 6px;font-weight:bold">🧳四季の旅人</span>' : `<small>（いまは${SEA[season()].ic}${SEA[season()].n}の駅名が出る・4季そろえると…）</small>`) + `</div>`;
  // 🍹 ミックス駅の図鑑（見つけた組み合わせだけ中身が見える）
  const nm = nMix();
  h += `<div class="mh">🍹 ミックス駅 <small>${nm}/${MIX.length}・味の駅にちがう味を重ねがけ</small></div><div class="qbg">` +
    MIX.map(r => mixFound[r[2]] ? `<div class="qb on" title="${esc(FLV[r[0]].full)}＋${esc(FLV[r[1]].full)}"><i>🍹</i>${esc(r[2])}<br><span style="font-weight:normal;font-size:9px">${esc(FLV[r[0]].n)}＋${esc(FLV[r[1]].n)}</span></div>`
      : `<div class="qb"><i>？</i>？？？${nm ? `<br><span style="font-weight:normal;font-size:9px">${esc(FLV[r[0]].n)}＋？</span>` : ''}</div>`).join('') + `</div>`;
  const nb = QBADGE.filter(b => qBadges[b[0]]).length;
  h += `<div class="mh">🏅 お題バッジ <small>${nb}/${QBADGE.length}種類・お題をたっせいすると集まる</small></div><div class="qbg">` +
    QBADGE.map(b => qBadges[b[0]] ? `<div class="qb on" title="${b[2]}"><i>${b[1]}</i>${b[2]}${qBadges[b[0]] > 1 ? `<u>×${qBadges[b[0]]}</u>` : ''}</div>` : `<div class="qb"><i>？</i>？？？</div>`).join('') +
    `</div>` +
    `<div class="deco">🚃 電車のかざり ${DECO.map((d, i) => nb >= d[0] ? `<span class="on${(decoOff >> i) & 1 ? ' off' : ''}" data-dc="${i}" title="タップでつける／はずす">${d[1]}${d[2]}</span>` : `<span>${d[1]}${d[0]}種類で</span>`).join('')}${nb >= 3 ? '<em>タップでつけはずし</em>' : ''}</div>` +
    `<div class="mh">🎨 電車の塗装 <small>タップで着せかえ・バッジがふえると色がふえる</small></div><div class="livs">` +
    LIVERY.map((l, i) => {
      const ok = nb >= l.need;
      return `<div class="lv${i === livI ? ' cur' : ''}${ok ? '' : ' lock'}" data-lv="${i}"><i style="background:rgb(${l.b.join(',')});border-color:${ok ? l.s1 : '#bcc'}"><s style="background:${ok ? l.s1 : '#bcc'}"></s><s style="background:${ok ? l.s2 : '#dde'}"></s></i>${ok ? l.n : '？？？'}<small>${ok ? l.w : `バッジ${l.need}種類で`}</small>${ok ? `<small class="lp">🎁${l.p}</small>` : ''}</div>`;
    }).join('') + `</div>` +
    (qBestStreak >= 2 ? `<div class="msum">🔥 連続たっせい 最高 <b>${qBestStreak}</b>連続${qStreak >= 1 ? `（いま${qStreak}連続中）` : ''}</div>` : '') +
    (nb >= QBADGE.length ? '<div class="mtip">🏆 <b>お題バッジ コンプリート！</b> 名誉駅長に任命します。電車に帽子が乗っています</div>' : '');
  h += `<div class="mh">📮 駅スタンプ帳 <small>電車が初めて着いた駅で押せる・タップでメロディ</small></div>`;
  if (!stamps.length) h += `<div class="none" style="padding-left:4px">まだスタンプがありません。電車が駅に着くのを待とう。<br>夜の駅・鉄橋・「二丁目」はレアかも…？</div>`;
  else {
    h += '<div class="sgrid">';
    for (const g of stamps) h += `<div class="sc" data-m="${esc(g.n)}">${stampHTML(g, false)}</div>`;
    h += '</div>';
  }
  h += `<div class="none" style="padding-left:4px">★レアのヒント：夜に押す・雨や雪の日・鉄橋・あずき/抹茶・温泉/岬/盆地・同じ名前がかぶると…</div>`;
  if (h !== mapHTML) { mapHTML = h; mlist.innerHTML = h; }
}
// ❓ 遊び方のまとめ（機能が多いので、全体像を1ページで見わたせるように。中身は読むだけ・新しい機能はなし）
function renderHelp() {
  const row = (ic, t, d) => `<div class="hl"><i>${ic}</i><div><b>${t}</b><small>${d}</small></div></div>`;
  let h = '<div class="mh">🍧 基本はこの3つだけ</div>' +
    row('👆', 'こする', '上のかき氷機が氷をけずって、山が高くなる') +
    row('🍓', 'シロップでなぞる', '山が染まって、駅の名前が味に変わる（いちご岳駅など）') +
    row('🚃', 'あとは見守る', '電車が客を運ぶ。のべ乗客がふえると新しい道具が出る') +
    '<div class="mh">🔘 ボタン</div>' +
    row('🗺', '路線図', '駅の一覧・廃駅の記録・スタンプ帳・お題バッジ・電車の塗装') +
    row('☀️', '気温', '夏・猛暑・冷凍を切りかえ。とけると地形が変わり、駅が廃止・改名') +
    row('📷', '記念写真', 'いまの画面を画像として保存') +
    row('🎯', 'お題', 'ときどき出る小さな目標。たっせいでバッジ') +
    row('🍧', '作り直し', '器をえらんで、新しいかき氷をつくる') +
    '<div class="mh">🎁 道具と器 <small>のべ乗客 ' + total + '人</small></div><div class="hg">' +
    TOOLS.filter(t => t.need > 0).map(t => `<span class="${total >= t.need ? 'on' : ''}">${total >= t.need ? '✅' : '🔒'}${esc(t.label)}<small>${t.need}人</small></span>`).join('') +
    BOWLS.filter(B => B.need > 0).map(B => `<span class="${total >= B.need ? 'on' : ''}">${B.ic}${esc(B.n)}<small>${B.need}人</small></span>`).join('') + '</div>' +
    '<div class="mh">✨ さわってみよう</div>' +
    '<div class="none" style="padding-left:4px">電車をタップ → 汽笛　駅名標をタップ → 発車メロディ　夏は右上の風鈴も鳴る<br>PCの広い画面では、器の左右のびん・旗・氷もタップできる<br>朝・昼・夕・夜がめぐり、1日ごとに季節が変わる。夕立・雪・にじなどの天気も</div>';
  if (h !== mapHTML) { mapHTML = h; mlist.innerHTML = h; }
}
// 路線図・スタンプ帳の「はじめて案内」：一度見たタブは、とじるときに既読にする
const firstTip = { map: 0, stamp: 0 }, tipLook = {};
try { const v = JSON.parse(localStorage.getItem(KEY + '_ft') || '{}'); firstTip.map = v.map | 0; firstTip.stamp = v.stamp | 0; } catch (e) { /* noop */ }
function markTips() {
  let ch = false;
  for (const k in tipLook) if (!firstTip[k]) { firstTip[k] = 1; ch = true; }
  if (ch) try { localStorage.setItem(KEY + '_ft', JSON.stringify(firstTip)); } catch (e) { /* noop */ }
}
function setTab(t) {
  tipLook[mapTab] = 1;
  mapTab = t; mapHTML = '';
  document.querySelectorAll('.mtab').forEach(b => b.classList.toggle('sel', b.getAttribute('data-t') === t));
  mlist.scrollTop = 0;
  renderMap(true);
}
document.querySelectorAll('.mtab').forEach(b => b.addEventListener('click', () => { sfxClick(); setTab(b.getAttribute('data-t')); }));
function drawMap() {
  if (mapTab !== 'map') return;
  const w = mcv.clientWidth, hh = mcv.clientHeight || 100;
  if (!w) return;
  const pw = Math.round(w * dpr), ph = Math.round(hh * dpr);
  if (mcv.width !== pw || mcv.height !== ph) { mcv.width = pw; mcv.height = ph; }
  const g = mctx;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, hh);
  let mn = 1e9;
  for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  const top = mn - 3, bot = bowlBot + 1;
  const X = x => 16 + (x - trackL) / (trackR - trackL) * (w - 32);
  const Y = y => 22 + (y - top) / Math.max(8, bot - top) * (hh - 32);
  // 氷の山（断面）
  const gr = g.createLinearGradient(0, Y(top), 0, hh);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#bfe2fb');
  g.fillStyle = gr;
  g.beginPath(); g.moveTo(X(trackL), hh);
  for (let x = trackL; x <= trackR; x++) g.lineTo(X(x), Y(surf[x]));
  g.lineTo(X(trackR), hh); g.closePath(); g.fill();
  // 線路
  g.strokeStyle = '#e23a5c'; g.lineWidth = 3; g.lineJoin = 'round';
  g.beginPath();
  for (let x = trackL; x <= trackR; x++) { if (x === trackL) g.moveTo(X(x), Y(rail[x])); else g.lineTo(X(x), Y(rail[x])); }
  g.stroke();
  // 高架橋の橋脚（断面図にも）
  g.strokeStyle = 'rgba(150,104,66,.8)'; g.lineWidth = 1.5;
  g.beginPath();
  for (let x = trackL; x <= trackR; x += 3) if (surf[x] - rail[x] > 1.6) { g.moveTo(X(x), Y(rail[x])); g.lineTo(X(x), Y(surf[x])); }
  g.stroke();
  // 駅
  const list = sortedStations();
  g.font = 'bold 10px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  list.forEach((s, i) => {
    const px = X(s.x), py = Y(surfAt(s.x));
    const here = train.at === s;
    g.fillStyle = '#fff';
    g.strokeStyle = s.kind.startsWith('term') ? '#3c4660' : colOf(s.k2, s.fl);
    g.lineWidth = 3;
    g.beginPath(); g.arc(px, py, here ? 9 : 7.5, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#234'; g.fillText(String(i + 1), px, py + 0.5);
  });
  // 電車
  const tx = X(train.head), ty = Y(surfAt(train.head)) - 12 - (train.stop > 0 ? Math.abs(Math.sin(time * 6)) * 2 : 0);
  const L = LV();
  g.fillStyle = rgb(L.b); g.strokeStyle = L.s1; g.lineWidth = 2;
  rrG(g, tx - 9, ty - 5, 18, 10, 3); g.fill(); g.stroke();
  g.fillStyle = '#9fdcff'; g.fillRect(tx - 6, ty - 3, 4, 3); g.fillRect(tx - 1, ty - 3, 4, 3); g.fillRect(tx + 4, ty - 3, 3, 3);
  g.fillStyle = L.s1;
  g.beginPath(); g.moveTo(tx + train.dir * 13, ty); g.lineTo(tx + train.dir * 10, ty - 3); g.lineTo(tx + train.dir * 10, ty + 3); g.fill();
}
function rrG(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function openMap() {
  initAudio(); sfxClick();
  mapOpen = true; mapHTML = '';
  mapEl.classList.remove('hide');
  mlist.scrollTop = 0;
  renderMap(true);
}
function closeMap() { tipLook[mapTab] = 1; markTips(); mapOpen = false; mapEl.classList.add('hide'); sfxClick(); }
$('bMap').addEventListener('click', () => { revealUI(false); openMap(); });
$('mClose').addEventListener('click', closeMap);
mapEl.addEventListener('click', e => { if (e.target === mapEl) closeMap(); });
mlist.addEventListener('pointerdown', () => { mapTouch = performance.now(); });
mlist.addEventListener('scroll', () => { mapTouch = performance.now(); }, { passive: true });
window.addEventListener('keydown', e => {
  if (!started && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startNow(); return; }
  if (e.key === 'Escape' && !bowlEl.classList.contains('hide')) closeBowls();
  else if (e.key === 'Escape' && mapOpen) closeMap();
  else if ((e.key === 'm' || e.key === 'M') && $('intro').style.display === 'none') { if (mapOpen) closeMap(); else openMap(); }
});
mlist.addEventListener('click', e => {
  if (!e.target.closest) return;
  mapTouch = performance.now();
  const lv = e.target.closest('[data-lv]');
  if (lv) {
    initAudio();
    const i = +lv.getAttribute('data-lv'), l = LIVERY[i];
    if (!l) return;
    if (nBadge() < l.need) { sfxClick(); toast(`🔒 ${l.n}は お題バッジ${l.need}種類で えらべる<br><small>いま${nBadge()}種類・🎯お題をたっせいしよう</small>`, true); return; }
    if (i !== livI) {
      livI = i; save();
      train.wave = 1.6; decoFx = 1.5;
      confetti(train.head, surfAt(train.head) - 8);
      [0, 4, 7, 12].forEach((n, k) => tone(659 * Math.pow(2, n / 12), 0.16, { type: 'triangle', vol: 0.06, when: k * 0.07 }));
      led(`本日は ${l.n} で運行します`, true);
      toast(`🎨 <b>${l.n}</b>で運行！<br><small>🎁 特典：${l.p}</small>`, true);
      mapHTML = ''; renderMap(true);
    }
    return;
  }
  const dc = e.target.closest('[data-dc]');
  if (dc) {
    initAudio(); sfxClick();
    const i = +dc.getAttribute('data-dc');
    decoOff ^= 1 << i; save();
    led(`${DECO[i][2]}を${(decoOff >> i) & 1 ? 'はずしました' : '取り付けました'}`, true);
    mapHTML = ''; renderMap(true);
    return;
  }
  const r = e.target.closest('[data-m]');
  if (!r) return;
  initAudio();
  const name = r.getAttribute('data-m') || '';
  playMelody(melody(name));
  led(`♪ ${name}駅 発車メロディ`, true);
  r.classList.add('ring');
  setTimeout(() => r.classList.remove('ring'), 800);
  mapTouch = performance.now();
});
