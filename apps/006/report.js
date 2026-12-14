'use strict';
// ===== 本日の運行報告 =====
// 1日が終わって朝になると出る日報カード。main.js の onPhase() から dayReport() を呼ぶ。
// （main.js のあとに読みこむ。main.js の変数・関数はそのまま使える）
const WORDS = [
  '本日もかき氷登山鉄道をご利用いただき、ありがとうございました。',
  '線路は今日も、ひんやりしていました。',
  '運転士より：あしたも削ってください。',
  '車掌より：スプーンには気をつけてください。',
  '駅長より：シロップの補充をおねがいします。',
];
// 評価ごとの駅長のひとこと（S〜D）。ふつうのひとこと（WORDS）とまぜて出す
const GWORDS = {
  S: ['駅長より：ホームに入りきらないほどの大にぎわい！', '運転士より：きょうは休むひまがありませんでした。'],
  A: ['駅長より：黒字です。シロップを1本おごります。', '車掌より：満員のお客さま、みんな笑顔でした。'],
  B: ['駅長より：まずまずの1日。あしたは味の駅をふやそう。', '運転士より：坂道にもなれてきました。'],
  C: ['駅長より：のんびりした1日でした。氷を盛ると客がふえます。', '車掌より：お客さまより雪だるまのほうが多かった気がします。'],
  D: ['駅長より：赤字です…。シロップで駅に味をつけてみて。', '運転士より：ずっとひとりで走っていました。さみしい。'],
};
const BEST_KEY = 'kakigori_rail_day';
let prevRide = -1, dayBest = 0;
try { const d = JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); dayBest = Math.max(0, d.b | 0); } catch (e) { /* noop */ }
let reportT = null;
function dayReport() {
  try {
    const el = $('report');
    if (!el || !started) return;
    let top = '', tv = 0;
    for (const k in day.by) if (day.by[k] > tv) { tv = day.by[k]; top = k; }
    const grade = day.ride >= 120 ? ['S', '大にぎわい'] : day.ride >= 60 ? ['A', '黒字です'] : day.ride >= 25 ? ['B', 'まずまず'] : day.ride >= 5 ? ['C', 'のんびり'] : ['D', '赤字…'];
    // きのうとくらべる・1日の最高記録
    let cmp = '';
    if (prevRide >= 0) {
      const df = day.ride - prevRide;
      cmp = df > 0 ? `<i class="up">きのうより +${df}⬆</i>` : df < 0 ? `<i class="dn">きのうより ${df}⬇</i>` : '<i>きのうと同じ</i>';
    }
    const newBest = day.ride > dayBest && day.ride >= 5;
    if (newBest) {
      dayBest = day.ride;
      try { localStorage.setItem(BEST_KEY, JSON.stringify({ b: dayBest })); } catch (e) { /* noop */ }
    }
    prevRide = day.ride;
    const gw = GWORDS[grade[0]], word = (dayN & 1) ? gw[(dayN >> 1) % gw.length] : WORDS[(dayN * 7) % WORDS.length];
    const rows = [
      ['🧍 のせた乗客', `${day.ride}人`],
      ['🚉 開業', `${day.open}駅`],
      ['💧 廃止', `${day.close}駅`],
    ];
    if (day.quest) rows.push(['🎯 お題たっせい', `${day.quest}回${day.qs >= 2 ? `（🔥${day.qs}連続）` : ''}`]);
    if (day.sea) rows.push([`${SEA[season() === 0 ? 3 : season() - 1].ic} 季節のお題`, `${day.sea}回`]);
    if (day.left) rows.push(['😢 積み残し', `${day.left}人`]);
    if (day.wx.length) rows.push(['🌦 天気', day.wx.join('・')]);
    el.innerHTML = `<div class="rcard"><div class="rh">${dayN - 1}日目 運行報告</div>` +
      `<div class="rg g${grade[0]}"><b>${grade[0]}</b><span>${grade[1]}</span></div>` +
      (newBest ? '<div class="rbest">🏆 1日の<br>最高記録</div>' : '') +
      rows.map(r => `<div class="rr"><span>${r[0]}</span><b>${esc(r[1])}</b></div>`).join('') +
      (cmp ? `<div class="rcmp">${cmp}${dayBest > 0 && !newBest ? `<i>最高 ${dayBest}人</i>` : ''}</div>` : '') +
      (top ? `<div class="rtop">👑 いちばん人気<br><b>${esc(top)}駅</b>（${tv}人）</div>` : '') +
      `<div class="rw">${word}</div><div class="rt">タップでとじる</div></div>`;
    el.classList.remove('hide');
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(reportT);
    reportT = setTimeout(() => el.classList.add('hide'), 7000);
    tone(523, 0.15, { type: 'triangle', vol: 0.08 }); tone(784, 0.3, { type: 'triangle', vol: 0.08, when: 0.12 });
    noise(0.08, { freq: 260, vol: 0.25, when: 0.5 });
    if (newBest) { // 最高記録のハンコは少しおくれて「ポン」＋小さなファンファーレ
      noise(0.06, { freq: 320, vol: 0.22, when: 0.95 });
      tone(659, 0.12, { type: 'square', vol: 0.04, when: 1.0 }); tone(784, 0.12, { type: 'square', vol: 0.04, when: 1.1 }); tone(1047, 0.3, { type: 'square', vol: 0.04, when: 1.2 });
    }
  } catch (e) { /* noop */ }
  day = { ride: 0, open: 0, close: 0, left: 0, by: {}, wx: [] };
}
$('report').addEventListener('pointerdown', e => {
  e.stopPropagation(); e.preventDefault();
  $('report').classList.add('hide'); clearTimeout(reportT);
});
