// しゃっくり茸の森：ルールの表（おだい・あだ名・リザルトのヒント）
// game.js から「いまの記録」（s）を受け取って判定するだけ。画面や音にはさわらない。
(function () {
  'use strict';

  // おだい（プレイ中に次々出るミッション）
  // k:'add' は出された時からの増えた分、'peak' は今の値そのもの / need: その性格を見たあとだけ出す
  var MISSIONS = [
    { t: 'PERFECTを{n}回', g: 4, k: 'add', v: function (s) { return s.perfects; } },
    { t: '{n}コンボをつなぐ', g: 8, k: 'peak', v: function (s) { return s.combo; } },
    { t: 'しゃっくりを{n}回止める', g: 8, k: 'add', v: function (s) { return s.cured; } },
    { t: 'いたずらを{n}回見切る', g: 2, k: 'add', v: function (s) { return s.dodged; }, need: 'trick' },
    { t: 'ついでに{n}回止める', g: 2, k: 'add', v: function (s) { return s.chains; } },
    { t: '{n}秒 破裂させない', g: 25, k: 'peak', v: function (s) { return s.calmSec; } },
    { t: 'しずくかホタルを{n}回とる', g: 1, k: 'add', v: function (s) { return s.drops + s.flyGot; } },
    { t: '崖っぷちで{n}回止める', g: 1, k: 'add', v: function (s) { return s.cliffs; } },
    { t: '森を{n}回光らせる', g: 1, k: 'add', v: function (s) { return s.fevers; } },
    { t: '神タイミングを{n}回', g: 1, k: 'add', v: function (s) { return s.gods; } }
  ];

  // おだいの目標の数（むずかしさは少しずつ上がるが、上がりすぎないよう上限つき）
  function missionGoal(M, n, combo) {
    var goal = Math.max(1, Math.round(M.g * (1 + Math.min(n, 6) * 0.3)));
    if (M.k === 'peak' && M.g > 10) goal = Math.min(60, Math.round(M.g + n * 5));
    if (M.k === 'peak' && M.g <= 10) goal = Math.max(goal, combo + 4);
    return goal;
  }

  // あだ名（プレイ内容でもらえる特別な称号）。上にあるものほど優先して表示
  var SPECIALS = [
    { n: 'ヌシの天敵', c: function (s) { return s.bossWins >= 3; } },
    { n: 'ヌシしずめ', c: function (s) { return s.bossWins >= 1; } },
    { n: '森の長老', c: function (s) { return s.elapsed >= 180; } },
    { n: 'パーフェクト魔', c: function (s) { return s.perfects >= 50; } },
    { n: 'コンボの森番', c: function (s) { return s.maxCombo >= 30; } },
    { n: '雨の申し子', c: function (s) { return s.rainBest >= 25; } },
    { n: 'ギリギリの魔術師', c: function (s) { return s.saves >= 5; } },
    { n: 'いたずら見破り名人', c: function (s) { return s.dodged >= 6; } },
    { n: '森を光らせる者', c: function (s) { return s.fevers >= 3; } },
    { n: 'ついで名人', c: function (s) { return s.chains >= 8; } },
    { n: 'ホタル使い', c: function (s) { return s.guardUsed >= 3; } },
    { n: 'しずくマニア', c: function (s) { return s.drops >= 4; } },
    { n: 'おだい名人', c: function (s) { return s.missionsDone >= 5; } },
    { n: 'よみがえらせ屋', c: function (s) { return s.revived >= 2; } },
    { n: '崖っぷちの達人', c: function (s) { return s.cliffs >= 4; } },
    { n: '流れ星に願う者', c: function (s) { return s.wishes >= 2; } },
    { n: '神の見切り', c: function (s) { return s.gods >= 5; } },
    { n: '0.05秒の見切り', c: function (s) { return s.bestGap <= 0.05; } },
    { n: '合唱の指揮者', c: function (s) { return s.choirAll >= 1; } },
    { n: 'だまされ上手', c: function (s) { return s.fooled >= 5; } },
    { n: '一瞬の夢', c: function (s) { return s.elapsed < 25; } }
  ];

  // リザルトの「次へのヒント」：いちばん多かった失敗から一言アドバイス
  function hint(s) {
    if (s.earlies >= 3 && s.earlies >= s.fooled && s.earlies >= s.whiffs) return 'ヒント：はやすぎ' + s.earlies + '回。ゲージが黄色になるまでガマン！';
    if (s.fooled >= 3 && s.fooled >= s.whiffs) return 'ヒント：ウインク中のいたずらキノコはさわらないで';
    if (s.whiffs >= 3) return 'ヒント：ふくらんでないキノコをさわると伸びちゃう';
    if (s.bossCount && s.bossWins < s.bossCount) return 'ヒント：ヌシはふくらむ速さが毎回ちがう。よく見て';
    if (s.cured >= 6 && s.perfects * 2 < s.cured) return 'ヒント：ヒックの直前まで待つとPERFECTで大きく縮む';
    if (s.elapsed > 45 && s.drops + s.flyGot === 0) return 'ヒント：落ちてくるしずくやホタルをタップすると助かる';
    if (s.elapsed > s.starFirst + 15 && !s.wishes) return 'ヒント：夜空の流れ星をタップするとPERFECTが取りやすい';
    return 'ヒント：おだいを3個こなすとライフが1回復するよ';
  }

  window.HicRules = { MISSIONS: MISSIONS, missionGoal: missionGoal, SPECIALS: SPECIALS, hint: hint };
})();
