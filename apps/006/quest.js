'use strict';
// ===== お題・お題バッジ・電車のかざり・塗装 =====（main.js から分けた。main.js のすぐあとに読みこむ）
// 使うもの（main.js / sound.js / fx.js）：quest, questN, questT, questIntro, qBadges, qLast, qStreak, qBestStreak, qrArm, decoFx,
//   stations, total, time, started, tutDone, surfReady, surf, trackL, trackR, bowlBot, viewTop, train, temp, day, FLV, SEA, TOOLS,
//   season, phase, wxIs, pick, surfAt, floatText, toast, led, esc, $, tone, sfxClick, sfxHorn, initAudio, fireworks, confetti,
//   checkMilestone, checkUnlock, save
// ※ 読みこみ時にすぐ動くのは questEl のタップの準備だけ。ほかはループ・ボタン・load() から呼ばれる

// ===== お題（自分の手で駅をつくる目標を1つだけ出す） =====
const QK = { peak: '山頂', valley: '谷', lake: '湖', bridge: '鉄橋' };
const QHOW = {
  peak: '⛰ <b>山頂</b>＝まわりより高いところ。こすって山をもり、シロップをかけよう',
  valley: '🏞 <b>谷</b>＝山と山のあいだ。両側に山をつくって、谷をシロップで染めよう',
  lake: '💧 <b>湖</b>＝くぼみにたまった水。☀️を🔥にしてとかすか、🥄でほったくぼみに水をためよう',
  bridge: '🌉 <b>鉄橋</b>＝谷の上にウエハースを横にかけると駅ができる',
  height: '⛰ 氷をどんどんけずって、山を高くしよう（❄️にするととけない）',
  count: '🚉 山と谷をたくさんつくると、駅がふえる',
  ride: '🚃 駅に客がたまるほど たくさん乗る。駅を増やして、満員にならないよう走らせよう',
  gold: '✨ お題のあいだは<b>金のお客さま</b>が来やすい。駅にあらわれたら電車が着くのを待とう',
  pen: '🐧 ☀️ボタンで<b>❄️冷凍</b>にすると、ペンギン客が駅にやってくる',
  horn: '📣 走っている<b>電車をタップ</b>すると汽笛が鳴るよ',
  eat: '🥄 下の<b>スプーン</b>をえらんで、氷をなぞって食べよう',
  nstop: '🌙 夜のあいだに電車が駅に着くと1回。駅が多いほど早い',
  full: '🈵 駅に客をためてから乗せよう。客が多い朝や、駅の多い路線がねらい目',
  mix: '🍹 <b>味の駅</b>（いちご岳など）の山を、<b>ちがう味</b>のシロップでもう一度なぞろう。2つの味がまざった名前の駅になる',
  two: '🍓🍈 「いちご」と「メロン」で、<b>別々の駅の山</b>をなぞろう',
};
// お題バッジ（たっせいした種類）
const QBADGE = [
  ['peak', '⛰', '山頂'], ['valley', '🏞', '谷'], ['lake', '💧', '湖'], ['bridge', '🌉', '鉄橋'],
  ['height', '🗻', '高い山'], ['count', '🚉', '駅ふやし'], ['ride', '🚃', 'はこぶ'], ['full', '🈵', '満員'],
  ['gold', '✨', '金の客'], ['pen', '🐧', 'ペンギン'], ['horn', '📣', '汽笛'], ['eat', '🥄', '食べる'], ['nstop', '🌙', '夜の停車'],
];
// 電車のかざり（お題バッジの種類が増えると電車がにぎやかになる）
const DECO = [[3, '🚩', '先頭の小旗'], [6, '✨', '金のライン'], [9, '🍧', 'ヘッドマーク'], [13, '🎖', '名誉駅長の帽子']];
const nBadge = () => QBADGE.filter(b => qBadges[b[0]]).length;
const decoLv = () => { const n = nBadge(); return DECO.filter(d => n >= d[0]).length; };
// 電車の塗装（お題バッジの種類で増える着せかえ）
const LIVERY = [
  { n: 'いちご号', need: 0, b: [255, 250, 240], s1: '#e23a5c', s2: '#2a8cf0', w: 'いつもの赤い帯', p: 'いちごの駅に客が多い' },
  { n: 'メロン号', need: 1, b: [238, 255, 232], s1: '#2fae45', s2: '#f2c81e', w: 'さわやかな緑の帯', p: 'メロン・キウイの駅に客が多い' },
  { n: 'ブルーハワイ号', need: 2, b: [234, 247, 255], s1: '#1f6fd8', s2: '#4fd8f0', w: '南国の青', p: '湖とハワイの駅に客が多い' },
  { n: 'レモン号', need: 4, b: [255, 244, 176], s1: '#e89a00', s2: '#6a4a00', w: 'まっ黄色', p: '上り坂でもぐんぐん速い' },
  { n: '抹茶号', need: 7, b: [214, 232, 190], s1: '#3c7426', s2: '#b9874a', w: 'しぶい和風', p: '抹茶・あずき・白玉の駅に客が多い' },
  { n: 'よぞら号', need: 10, b: [52, 64, 112], s1: '#ffd23a', s2: '#9ae0ff', w: '星空の紺色', p: '夜の客が多い・フクロウ客が来やすい' },
  { n: '金のかき氷号', need: 13, b: [255, 222, 110], s1: '#e23a5c', s2: '#fffaf0', w: 'コンプの金色', p: '金のお客さまが2倍来やすい' },
];
// 塗装ごとの小さな特典：この駅は客が来やすいか（1より小さいほど早く客が来る）
function livBoost(s) {
  const f = s.fl, k = s.k2;
  switch (livI) {
    case 0: return f === 1 || f === 10 ? 0.55 : 1;
    case 1: return f === 2 || f === 11 ? 0.55 : 1;
    case 2: return f === 3 || k === 'lake' ? 0.55 : 1;
    case 4: return f === 6 || f === 7 || f === 8 ? 0.55 : 1;
    case 5: return phase() === 3 ? 0.65 : 1;
    default: return 1;
  }
}
let livI = 0, decoOff = 0, dlNow = 0;
const LV = () => LIVERY[livI] || LIVERY[0];
const dk = k => dlNow >= k && !((decoOff >> (k - 1)) & 1);
function livCheck(nb0) { // 新しい塗装がふえたか
  const nb = nBadge(), l = LIVERY.find(v => v.need > nb0 && v.need <= nb);
  if (l) setTimeout(() => { toast(`🎨 新しい塗装「<b>${l.n}</b>」がえらべる！<br><small>🎁${l.p}・🗺→📮スタンプ帳で着せかえ</small>`); $('bMap').classList.add('glow'); setTimeout(() => $('bMap').classList.remove('glow'), 8000); }, 5200);
}
const questEl = $('quest');
// ガイドが終わった直後の「次にやること」：はじめのお題を大きく光らせて出す（25秒・たっせい・タップで元の大きさに）
let questFirst = 0;
const qKey = q => q.t === 'make' ? q.k : q.t;
function qProg(t, n, s) { // 数えるお題を進める
  if (!quest || quest.ok || quest.t !== t) return;
  quest.c = (quest.c || 0) + n;
  if (s) quest.s = s;
  questT = Math.min(questT, 0);
}
function qAlt() {
  let mn = 1e9;
  for (let x = trackL; x <= trackR; x++) if (surf[x] < mn) mn = surf[x];
  return Math.max(0, Math.round((bowlBot - mn) * 4));
}
function qStations() { return stations.filter(s => !s.kind.startsWith('term')); }
function qMatch(s, q) { return !s.kind.startsWith('term') && s.k2 === q.k && (q.fl < 0 || s.fl === q.fl); }
// はじめての人のお題（ガイドのあと最初の1つ）：いちごとメロンを自分でかけて、2つの味の駅をつくる
// お題が出たあとに自分でかけた（開業・改名した）駅だけ数える → 自分の操作で結果が出る
function twoHits() {
  const mine = s => !s.kind.startsWith('term') && s.age > 1 && ((s.renT && s.renT >= quest.t0) || s.age < time - quest.t0 + 0.5);
  return [stations.find(s => s.fl === 1 && mine(s)) || null, stations.find(s => s.fl === 2 && mine(s)) || null];
}
function newQuest() {
  if (questN === 0 && !quest && !qBadges.two) {
    quest = { t: 'two', rw: 8, t0: time };
    questShow(true);
    if (!questIntro && !questFirst) { questIntro = 1; toast('🎯 さいしょの<b>お題</b>：いちごとメロンを山にかけて<br><b>2つの味の駅</b>をつくろう！<br><small>（できたら のべ乗客 +8人）</small>'); sfxClick(); }
    return;
  }
  const fls = TOOLS.filter(t => typeof t.id === 'number' && total >= t.need).map(t => t.id);
  const opts = [];
  // 🍁 季節のお題：季節の味×山頂/谷（季節がかわった朝は必ず・ふだんも時々）
  const Z = SEA[season()], sf = Z.fl.find(f => fls.includes(f) || f === 0);
  if (sf !== undefined && (seaQuest || Math.random() < 0.22)) {
    for (const k of Math.random() < 0.5 ? ['peak', 'valley'] : ['valley', 'peak']) {
      const q = { t: 'make', k, fl: sf, sea: season() + 1 };
      if (!stations.some(s => qMatch(s, q)) && !(quest && qKey(q) === qKey(quest) && q.fl === quest.fl)) { opts.push(q); break; }
    }
  }
  seaQuest = 0;
  for (let i = 0; i < 60 && opts.length < 3; i++) {
    const r = Math.random();
    let q;
    if (r < 0.55) {
      const k = Math.random() < 0.5 ? 'peak' : 'valley';
      let fl = pick(fls);
      const lf = [1, 2, 3, 4, 7][livI]; // 塗装と同じ味のお題が少し出やすい
      if (lf && fls.includes(lf) && Math.random() < 0.3) fl = lf;
      if (k === 'peak' && total >= 6 && Math.random() < 0.15) fl = 8; // 白玉岳
      q = { t: 'make', k, fl };
    } else if (r < 0.65) q = { t: 'make', k: 'lake', fl: -1 };
    else if (r < 0.75 && total >= 25) q = { t: 'make', k: 'bridge', fl: -1 };
    else if (r < 0.81) {
      // 🍹 ミックス駅のお題：使える味の組み合わせから、まだ見つけていないものをおすすめする
      const ok = MIX.filter(m => fls.includes(m[0]) && fls.includes(m[1]));
      if (!ok.length || !stations.some(s => s.fl > 0 && s.fl < 8 && !s.kind.startsWith('term')) && Math.random() < 0.5) continue;
      const nw = ok.filter(m => !mixFound[m[2]]);
      q = { t: 'mix', n: 1, c: 0, m: pick(nw.length ? nw : ok) };
    } else if (r < 0.85) {
      const a = qAlt(), cap = Math.floor((bowlBot - 35) * 4 / 10) * 10;
      const goal = Math.min(cap, Math.ceil((a + 40) / 10) * 10);
      if (goal < a + 20) continue;
      q = { t: 'height', n: goal };
    } else if (r < 0.89) {
      const c = qStations().length, room = Math.floor((trackR - trackL - 18) / 11) + 1;
      const goal = Math.min(8, room, c + 2);
      if (goal <= c) continue;
      q = { t: 'count', n: goal };
    } else {
      // 遊び方を広げる「やってみる」お題
      const r2 = Math.random();
      if (r2 < 0.2) q = { t: 'ride', n: 10 + Math.min(4, questN) * 5 };
      else if (r2 < 0.32) q = { t: 'gold', n: 1 };
      else if (r2 < 0.44) { if (temp === 2) continue; q = { t: 'pen', n: 1 }; }
      else if (r2 < 0.54) { if (qBadges.horn && Math.random() < 0.7) continue; q = { t: 'horn', n: 5 }; }
      else if (r2 < 0.68) { if (total < 18) continue; q = { t: 'eat', n: 300 }; }
      else if (r2 < 0.82) { if (phase() < 2) continue; q = { t: 'nstop', n: 3 }; }
      else q = { t: 'full', n: 1 };
      q.c = 0;
    }
    if (quest && qKey(q) === qKey(quest) && q.fl === quest.fl) continue;
    if (q.t === 'make' && stations.some(s => qMatch(s, q))) continue;
    opts.push(q);
  }
  // まだ持っていないバッジのお題が出やすい
  quest = (opts[0] && opts[0].sea ? opts[0] : null) || opts.find(q => !(q.t === 'mix' ? nMix() : qBadges[qKey(q)])) || opts[0] || { t: 'make', k: 'valley', fl: 2 };
  quest.rw = 4 + Math.min(6, questN) + (quest.t === 'gold' || quest.t === 'nstop' || quest.t === 'mix' ? 3 : 0) + (quest.sea ? 3 : 0);
  if (quest.t === 'horn') quest.rw = 3;
  quest.t0 = time;
  questShow(true);
  if (!questIntro) { questIntro = 1; toast('🎯 左下に<b>お題</b>が出た！ 地形とシロップで駅をつくろう<br><small>お題をタップでヒント・↻でかえる</small>'); sfxClick(); }
}
function questLabel(q) {
  if (q.t === 'make') {
    if (q.fl < 0) return `<b>${QK[q.k]}</b>の駅をつくろう`;
    const c = FLV[q.fl].c;
    if (q.sea) return `<span style="color:#ffc2d3">${SEA[q.sea - 1].ic}${SEA[q.sea - 1].w}の</span><b style="color:rgb(${Math.min(255, c[0] + 40)},${Math.min(255, c[1] + 40)},${Math.min(255, c[2] + 40)})">${FLV[q.fl].full}</b>×<b>${QK[q.k]}</b>駅`;
    return `<b style="color:rgb(${Math.min(255, c[0] + 40)},${Math.min(255, c[1] + 40)},${Math.min(255, c[2] + 40)})">${FLV[q.fl].full}</b>×<b>${QK[q.k]}</b>の駅をつくろう`;
  }
  if (q.t === 'two') {
    const h = twoHits();
    return `<b style="color:#ff9ab0">いちご</b>と<b style="color:#8fe39a">メロン</b>、2つの味の駅をつくろう <small>${h[0] ? '🍓✅' : '🍓…'} ${h[1] ? '🍈✅' : '🍈…'}</small>`;
  }
  if (q.t === 'mix') {
    const m = q.m || MIX[8], c1 = FLV[m[0]].c, c2 = FLV[m[1]].c;
    const cc = c => `rgb(${Math.min(255, c[0] + 40)},${Math.min(255, c[1] + 40)},${Math.min(255, c[2] + 40)})`;
    return `🍹<b>ミックス駅</b>をつくろう <small>たとえば<b style="color:${cc(c1)}">${FLV[m[0]].n}</b>＋<b style="color:${cc(c2)}">${FLV[m[1]].n}</b>${mixFound[m[2]] ? '' : '＝？'}</small>`;
  }
  if (q.t === 'height') return `山の高さを<b>${q.n}m</b>に <small>いま${qAlt()}m</small>`;
  if (q.t === 'count') return `駅を<b>${q.n}駅</b>に <small>いま${qStations().length}駅</small>`;
  const c = Math.min(q.n, q.c | 0);
  if (q.t === 'ride') return `電車でお客さんを<b>${q.n}人</b>はこぼう <small>${c}/${q.n}</small>`;
  if (q.t === 'gold') return `<b style="color:#ffd23a">金のお客さま</b>を乗せよう <small>いま来やすい</small>`;
  if (q.t === 'pen') return `<b>ペンギン客</b>を乗せよう <small>${temp === 0 || wxIs('snow') || (season() === 2 && temp !== 2) ? '来るよ' : '❄️にしてね'}</small>`;
  if (q.t === 'horn') return `電車をタップして<b>汽笛を${q.n}回</b> <small>${c}/${q.n}</small>`;
  if (q.t === 'eat') return `🥄スプーンで<b>${q.n}つぶ</b>食べよう <small>${c}/${q.n}</small>`;
  if (q.t === 'nstop') return `<b>夜</b>に<b>${q.n}回</b>停車しよう <small>${phase() === 3 ? c + '/' + q.n : '夜まで待とう'}</small>`;
  return `電車を<b>満員</b>にしよう <small>${train.seats.filter(p => p).length}/${train.seats.length}席</small>`;
}
function qPlain(q) { return questLabel(q).replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, '').replace(/をつくろう|にしよう|しよう|はこぼう|食べよう|乗せよう/g, '').trim(); }
let questHTML = '';
function questShow(pop) {
  if (!quest) { questEl.classList.add('hide'); return; }
  const h = quest.ok
    ? `<span class="qt">🎉 お題たっせい！ <b>+${quest.rw}人</b></span>${qStreak >= 2 ? `<span class="qs">🔥${qStreak}連続</span>` : ''}`
    // 文は1つの span にまとめる（flex の子がばらばらだと「いち/ご」のように細く折り返すため）
    : `<span class="qi">🎯お題</span>${qStreak >= 1 ? `<span class="qs" title="連続たっせい中">🔥${qStreak}</span>` : ''}<span class="qt">${questLabel(quest)}</span><span class="qr" title="お題をかえる">↻</span>`;
  questEl.classList.remove('hide');
  questEl.classList.toggle('ok', !!quest.ok);
  questEl.classList.toggle('first', !!questFirst && !quest.ok);
  if (h !== questHTML) { questHTML = h; questEl.innerHTML = h; }
  // 数えるお題・高さのお題は進み具合をバーで見せる
  let p = -1;
  if (!quest.ok) {
    if (quest.t === 'height') p = qAlt() / quest.n;
    else if (quest.t === 'count') p = qStations().length / quest.n;
    else if (quest.t !== 'make' && quest.n > 1) p = (quest.c | 0) / quest.n;
  }
  const bg = p >= 0 ? `linear-gradient(90deg,rgba(255,143,176,.42) ${Math.min(100, p * 100).toFixed(1)}%,rgba(0,0,0,0) ${Math.min(100, p * 100).toFixed(1)}%)` : '';
  if (questEl.style.backgroundImage !== bg) questEl.style.backgroundImage = bg;
  if (pop) { questEl.classList.remove('pop'); void questEl.offsetWidth; questEl.classList.add('pop'); }
}
function questClear(s) {
  quest.ok = true;
  questN++; day.quest = (day.quest || 0) + 1;
  // 連続たっせい・スピードたっせいのボーナス
  qStreak++;
  day.qs = Math.max(day.qs || 0, qStreak);
  const fast = time - (quest.t0 || 0) < 45;
  // 🍹 おすすめの組み合わせどおりのミックス駅なら +2（ねらいどおり）
  const aim = quest.t === 'mix' && quest.m && s && s.mix === quest.m[2];
  const bonus = (qStreak >= 2 ? Math.min(8, (qStreak - 1) * 2) : 0) + (fast ? 2 : 0) + (aim ? 2 : 0);
  quest.rw += bonus;
  const newBest = qStreak > qBestStreak && qStreak >= 2;
  if (qStreak > qBestStreak) qBestStreak = qStreak;
  const before = total;
  total += quest.rw;
  if (s && !stations.includes(s)) s = null;
  const x = s ? s.x : (trackL + trackR) / 2;
  const y = s ? surfAt(s.x) - 22 : viewTop + 30;
  const k = qKey(quest), bd = QBADGE.find(b => b[0] === k);
  const newB = bd && !qBadges[k];
  const lv0 = decoLv(), nb0 = nBadge();
  qBadges[k] = (qBadges[k] || 0) + 1;
  const lv1 = decoLv();
  if (newB) livCheck(nb0);
  qLast = { txt: qPlain(quest), t: time, ic: bd ? bd[1] : '🎯' };
  floatText(x, y, `🎯 お題たっせい +${quest.rw}人`, '#ffe08a');
  if (qStreak >= 2) floatText(x, y - 7, `🔥 ${qStreak}連続！`, '#ff9a5a');
  else if (fast) floatText(x, y - 7, '⚡ スピードたっせい！', '#9ae0ff');
  if (quest.sea) {
    const Z = SEA[quest.sea - 1];
    seaN++; day.sea = (day.sea || 0) + 1;
    floatText(x, y - 14, `${Z.ic} ${Z.w}の駅！ 季節ボーナス +3`, '#ffc2d3');
    seaFx = 5;
    setTimeout(() => { toast(`${Z.ic} <b>${Z.w}の名所</b>ができた！ 季節のお題 ${seaN}回目<br><small>季節は1日ごとに 夏→秋→冬→春 とかわる</small>`); led(`${s ? s.name + '駅は' : '沿線は'}${Z.w}の名所として大にぎわいです`); }, 3000);
  }
  const bl = [];
  if (qStreak >= 2) bl.push(`🔥${qStreak}連続 +${Math.min(8, (qStreak - 1) * 2)}`);
  if (fast) bl.push('⚡スピード +2');
  if (aim) bl.push('🍹ねらいどおり +2');
  toast(`🎯 <b>お題たっせい！</b>${s ? ` ${esc(s.name)}駅` : ''}<br><small>見物客が${quest.rw}人やってきた（のべ乗客 +${quest.rw}）${bl.length ? '<br>ボーナス ' + bl.join('・') : ''}</small>`);
  if (qStreak === 3 || qStreak === 5 || qStreak === 10 || (qStreak > 10 && qStreak % 5 === 0)) {
    const sk = qStreak;
    setTimeout(() => {
      toast(`🔥 <b>${sk}連続たっせい！</b> 見物客が行列に${newBest ? '<br><small>自己ベスト更新</small>' : ''}`);
      led(`${sk}連続たっせい　沿線は大にぎわいです`);
      fireworks(Math.min(6, 2 + Math.floor(sk / 2)));
    }, 2600);
  }
  if (lv1 > lv0) setTimeout(() => decoGet(lv1), newB ? 3400 : 1800);
  const cam = $('bCam');
  if (!cam.classList.contains('dim')) { cam.classList.add('glow'); setTimeout(() => cam.classList.remove('glow'), 9000); }
  if (newB) {
    const nb = nBadge(), nx = DECO.find(d => nb < d[0]);
    setTimeout(() => toast(`🏅 お題バッジ「${bd[1]} ${bd[2]}」をゲット！ <small>${nb}/${QBADGE.length}</small><br><small>${nx ? `あと${nx[0] - nb}種類で 電車に${nx[1]}${nx[2]}がつく` : '📮スタンプ帳で見られるよ'}</small>`), 1500);
  }
  led(`お題たっせい　おめでとうございます`);
  [0, 4, 7, 12, 16].forEach((n, i) => tone(784 * Math.pow(2, n / 12), 0.22, { type: 'square', vol: 0.035, when: i * 0.08 }));
  tone(1568, 0.6, { type: 'triangle', vol: 0.08, when: 0.42 });
  fireworks(3, s ? s.x : undefined);
  if (s) confetti(s.x, surfAt(s.x) - 12);
  checkMilestone(before);
  checkUnlock();
  save();
  questShow(true);
  questT = 4.5;
}
// 電車のかざりが増えた
function decoGet(lv) {
  const d = DECO[lv - 1];
  if (!d) return;
  decoFx = 3;
  train.wave = 2;
  const hx = train.head, hy = surfAt(hx) - 8;
  confetti(hx, hy);
  if (lv >= DECO.length) {
    // 名誉駅長の就任式
    toast('🎖 <b>お題バッジ コンプリート！</b><br>名誉駅長に任命します。帽子が電車に乗りました');
    led('名誉駅長が ご乗車です　沿線のみなさま 拍手でお迎えください');
    fireworks(6, hx);
    setTimeout(() => fireworks(5), 1800);
    setTimeout(() => { fireworks(5); confetti(hx, hy); }, 3600);
    [0, 4, 7, 12, 7, 12, 16, 19].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 0.3, { type: 'square', vol: 0.035, when: i * 0.13 }));
    tone(1047, 1.2, { type: 'triangle', vol: 0.09, when: 1.1 });
    setTimeout(() => sfxHorn(), 1600);
  } else {
    toast(`🚃 電車に <b>${d[1]} ${d[2]}</b> がついた！<br><small>お題バッジ${d[0]}種類のごほうび・次は${DECO[lv][0]}種類で${DECO[lv][1]}</small>`);
    led(`車両に${d[2]}を取り付けました`);
    fireworks(2, hx);
    [0, 7, 12].forEach((n, i) => tone(659 * Math.pow(2, n / 12), 0.25, { type: 'triangle', vol: 0.07, when: i * 0.1 }));
  }
}
function updQuest(dt) {
  if (!started || !tutDone || !surfReady) return;
  if (questFirst && (time - tutEndT > 25 || (quest && quest.ok))) { questFirst = 0; questShow(false); }
  questT -= dt;
  if (!quest || quest.ok) { if (questT <= 0) newQuest(); return; }
  if (questT > 0) return;
  questT = 0.5;
  let hit = null;
  if (quest.t === 'make') hit = stations.find(s => qMatch(s, quest) && s.age > 1.5);
  else if (quest.t === 'two') { const h = twoHits(); if (h[0] && h[1]) hit = h[1]; }
  else if (quest.t === 'height') { if (qAlt() >= quest.n) hit = stations.reduce((a, s) => (!a || surfAt(s.x) < surfAt(a.x) ? s : a), null) || true; }
  else if (quest.t === 'count') { if (qStations().length >= quest.n) hit = true; }
  else if ((quest.c | 0) >= quest.n) hit = quest.s || true;
  if (hit) questClear(hit === true ? null : hit);
  else questShow(false);
}
questEl.addEventListener('pointerdown', e => {
  e.stopPropagation(); e.preventDefault();
  initAudio();
  if (!quest || quest.ok) return;
  if (questFirst) { questFirst = 0; questShow(false); }
  if (e.target.classList && e.target.classList.contains('qr')) {
    sfxClick();
    // 連続たっせい中は、うっかり↻でとぎれないよう2回押しにする
    if (qStreak >= 2 && time - qrArm > 3) { qrArm = time; toast(`🔥${qStreak}連続がとぎれるよ<br><small>もう一度↻を押すと お題をかえる</small>`); return; }
    if (qStreak) { qStreak = 0; toast('🎯 お題をかえた（連続たっせいは 0 から）'); }
    qrArm = -99;
    newQuest(); return;
  }
  sfxClick();
  toast(`${quest.sea ? `${SEA[quest.sea - 1].ic}<b>季節のお題</b>（${SEA[quest.sea - 1].n}の味・ボーナス+3）<br>` : ''}${QHOW[qKey(quest)]}${quest.t === 'mix' && quest.m ? `<br>おすすめ：<b>${FLV[quest.m[0]].full}</b>の駅に<b>${FLV[quest.m[1]].full}</b>（ねらいどおりなら +2）` : ''}<br><small>できたら のべ乗客 +${quest.rw}人・↻でお題をかえる</small>`);
});
