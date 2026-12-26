'use strict';
(function () {
  const $ = id => document.getElementById(id);
  const W = 400;
  const SAVE = 'raise_itodenwa_v1';
  const wrap = $('wrap'), cv = $('cv'), c = cv.getContext('2d');
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const shuffle = a => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const setup = (id, lv) => Object.assign({}, STAGES[id], LEVELS[clamp(lv, 0, LEVELS.length - 1)]);
  const GIFT_ALL = Object.keys(STAGES).reduce((n, k) => n + STAGES[k].gifts.length, 0);

  /* ---------- 状態 ---------- */
  // state: title / intro / play / reply / gift / giftend / pick / snap / ending / end
  let H = 720, px = 1, bg = null;
  let state = 'title', time = 0, stT = 0, paused = false, last = 0, freeze = 0;
  let mode = 'main', route = ['town'];
  let st = setup('town', 0), si = 0, mi = 0, msgs = [], cur = st.msgs[0], chars = [];
  let sent = 0, emitT = 0, letters = [], heard = [], pests = [], junks = [], waves = [], bolts = [];
  let came = {};                // 相手まで着いた自分の文字（話した順の番号）
  let parts = [], pops = [], hist = [];
  let pestT = 0, junkT = 0, boltT = 0, pluckCd = 0, creakT = 0, snipT = 0, shake = 0, flash = 0, talk = 0, combo = 0, lastIdx = 0;
  let score = 0, ptShow = 0, en = 100, enShow = 100, mods = null, threads = [], log = [];
  let T = 0, bow = 0, bowV = 0, cupVx = 0, prevX = 200, side = -1;
  let L = 360, zone = 0.13;
  let judge = null, gift = null, gotGifts = [], mood = 0, pickAt = 0, bookOpen = false;
  let okT = 0, soul = '', endSoul = 'hito', stats = freshStats(), note = '', bookTab = 'gift', best = null, countUp = false, sides = [];
  let sideDir = -1, overT = 0, fused = [];
  let chain = null;             // たらい回しの伝言ゲーム。o はいちばん最初の文、n は何人に伝わったか
  let biting = false;           // 張りすぎで、いま本当に縁がへっている
  let callId = 'town';          // 電話帳でかけている相手
  let hold = false;             // 混みあっていて、文字が逆もどりしている
  let zenG = 0, zen = 0;        // 帯のまん中を保つとたまる「以心伝心」と、その残り秒数
  let hintLow = false, hintY = 0, hintWas = ''; // 案内の札の高さ（出ていなければ 0）と、いま出している言葉
  let hintSide = 0; // まん中に出す案内の札を、糸のどちら横によせるか（-1 左 / 1 右 / 0 は横に入らないので まん中に1行 / 2 は まだ決めていない）
  let nap = false, napT = 3, napS = 0;    // 相手のいねむり
  const DOZE = () => (taught.nap ? 1.2 : 2.2); // 寝始めてから、文字が寝言にかわるまでの秒数。まだ起こしたことがない人には、案内を読む時間をとる
  let windT = 0, windY = 0, gust = 0;     // 風。windY は向き（-1 上 / 1 下）、gust は強さ 0〜1
  let cardLog = null, cardFile = null;    // 迷伝言カードにする通話
  const stars = n => '★'.repeat(n) + '☆'.repeat(BOND_MAX - n);
  const GRACE = 0.4; // 張りすぎてから、縁がへり始めるまでの秒数
  const taught = { en: false, own: false, fork: 0, pluck: false, bolt: false, gold: false, junk: false, hit: false, nap: false, wind: 0, jump: 0 }; // junk は ヘンな文字に会ったか、hit は はじけたか
  // Q の up は とびうつった高さ（-1〜1）、next は次の着地点、land は着地してからの残り秒数
  const P = { x: 200, y: 560 }, Q = { x: 200, y: 200, tx: 200, jt: 2, up: 0, next: null, land: 0, was: null, py: 200, dir: 1 }; // dir は とぶ向き（-1 上 / 1 下）、was は とびうつる前の場所、py は乗っている物の高さ
  let allies = [], ally = null; // さいごの伝言で、落ちた文字を1回ずつ拾ってくれる相手／いま出てきている相手
  const keys = {};
  const rec = { best: 0, eb: 0, open: false, gifts: {}, life: 1, soul: '', souls: {}, met: {}, fuse: {}, recent: [], mei: [], bond: {}, cb: {}, junk: {}, odai: 0, will: null };
  let odai = null, odaiHop = 0, odaiShow = 0; // 今回のお題（電話帳では出ない）。odaiShow は札を出しておく残り秒数
  let outT = 0, tautT = 0;      // 糸が帯から外れていた秒数／ピンと張れた瞬間の光の残り（1〜0）
  // 長い文でも、幅 w におさまる文字の大きさ
  const fitSz = (s, size, w) => Math.min(size, w / Math.max(1, Array.from(s).length));
  const JUNK_ALL = Object.keys(JUNK_NOTE).length;
  // 結び直し：縁が切れたとき、1回の電話につき1度だけ、連打で糸をつなげる
  const TIE_N = 8, TIE_T = 4;
  let tie = null, tieUsed = false, knot = false;
  let coins = [], coinT = 4; // ご縁玉：糸やコップで受けとめると、縁が回復する
  let streak = 0, beatT = 0;   // つづけて完ぺきに伝えた回数／ピンチの心音

  // 遊びかたの記録。来世の姿はこれで決まる
  function freshStats() { return { rescue: 0, fling: 0, gold: 0, junk: 0, he: 0, mochi: 0, creak: 0, slack: 0, miss: 0, eaten: 0, zap: 0, gift: 0, zen: 0, nap: 0, wind: 0, perfect: 0, coin: 0 }; }
  function freshMods() { return { tough: 1, zone: 1, tight: 1, grip: 1, speed: 1, reach: 1, heal: 0, web: 0, shine: 1, wave: 1, pest: 1, rod: 0, pack: 0, zen: 0, gust: 1, zenUp: 1 }; }
  mods = freshMods();

  try {
    const s = JSON.parse(localStorage.getItem(SAVE) || '{}') || {};
    rec.best = Number(s.best) || 0; rec.eb = Number(s.eb) || 0; rec.open = !!s.open; Snd.muted = !!s.muted;
    if (s.gifts && typeof s.gifts === 'object') Object.keys(s.gifts).forEach(k => { rec.gifts[k] = 1; });
    rec.life = Math.max(1, Math.floor(Number(s.life)) || 1);
    rec.odai = Math.max(0, Math.floor(Number(s.odai)) || 0);
    if (SOULS[s.soul]) rec.soul = s.soul;
    if (s.souls && typeof s.souls === 'object') Object.keys(s.souls).forEach(k => { if (SOULS[k]) rec.souls[k] = 1; });
    if (s.met && typeof s.met === 'object') Object.keys(s.met).forEach(k => { if (STAGES[k]) rec.met[k] = 1; });
    if (s.fuse && typeof s.fuse === 'object') COMBOS.forEach(q => { if (s.fuse[q.name]) rec.fuse[q.name] = 1; });
    Object.keys(STAGES).forEach(k => {
      const b = Math.floor(Number(s.bond && s.bond[k])) || 0, p = Number(s.cb && s.cb[k]) || 0;
      if (b > 0) rec.bond[k] = Math.min(BOND_MAX, b);
      if (p > 0) rec.cb[k] = p;
    });
    if (Array.isArray(s.recent)) rec.recent = s.recent.map(String).slice(-48);
    if (Array.isArray(s.mei)) rec.mei = s.mei.filter(q => q && q.h).map(q => ({ w: String(q.w), s: String(q.s), h: String(q.h), r: String(q.r), i: STAGES[q.i] ? q.i : '', k: String(q.k || ''), f: String(q.f || '') })).slice(0, 20);
    if (s.junk && typeof s.junk === 'object') Object.keys(JUNK_NOTE).forEach(k => { const n = Math.floor(Number(s.junk[k])) || 0; if (n > 0) rec.junk[k] = n; });
    // 家宝の伝言：h は届いた文、o はいちばん最初の文、n は何代つづいたか、f は来世の自分の姿
    const u = s.will;
    if (u && typeof u === 'object' && u.h && u.o) rec.will = { h: Array.from(String(u.h)).slice(0, 20).join(''), o: Array.from(String(u.o)).slice(0, 20).join(''), n: Math.max(1, Math.floor(Number(u.n)) || 1), f: String(u.f || '') };
  } catch (e) { /* 読めなければ最初から */ }
  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify(Object.assign({ muted: Snd.muted }, rec))); } catch (e) { /* 保存できなくてもよい */ }
  }
  function buzz(ms) {
    try { if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive && !Snd.muted) navigator.vibrate(ms); } catch (e) { /* 振動なしでもよい */ }
  }
  // 練習は、はじめの3回だけ
  const isTut = () => mode === 'main' && si === 0 && mi === 0 && st.id === 'town' && rec.life < 4 && (state === 'play' || state === 'intro');
  // 1人目の相手のあいだ（練習と、その次の伝言）
  const onFirst = () => mode === 'main' && si === 0;
  // コップを動かせる下限。自分の顔がいつも見える高さにする（低い画面では、糸を張れるように少し下げる）
  const maxY = () => H - clamp(46 + (H - 620) * 0.6, 46, 112);
  // はじめての1回。お題・以心伝心・ご縁玉の説明は出さず、基本だけで遊ぶ
  const novice = () => mode === 'main' && rec.life < 2;
  // はじめての回の1人目は、文字が落ちにくく、糸がゆるんでいるあいだは少し話すのを待つ
  const gentle = () => novice() && si === 0;
  // はじめての回の2人目の1件目。手助けが急になくならないよう、外れたときだけ助ける
  const bridge = () => novice() && si === 1 && mi === 0;
  // はじめての回の1人目で、外れた糸を張りなおしているあいだ（話すのを待つ時間が残っているときだけ）
  // じゃま者をふやさず、ヘンな文字もゆっくりにして、点線の丸だけを見てもらう
  const waitMax = () => (second() ? 2 : gentle() ? 9 : 4); // 糸がゆるんでいるあいだ、話すのを待ってくれる秒数の合計
  const learning = () => state === 'play' && gentle() && offT > 0.4 && waitT < waitMax();
  // コップを左右に動かせる はし。28 では、コップと うでが画面のふちに くっついて見えた
  const EDGE = 46;
  // 自分の体の横（画面の内がわ）にある、帯のまん中の向き（相手から見て）
  // 158 は、丸だけでなく 緑の置き場所も、自分の体と はしごに かからない はなれかた（150 では、紹介の緑が こしの手のひじに触れていた）
  const besideA = () => Math.acos(clamp((clamp(P.x + sideDir * 158, 58, W - 58) - Q.x) / L, -0.8, 0.8));
  // 帯の「置き場所」の まん中の向き（相手から見て）と、糸が外れているあいだ それを広げる度合い（0〜1）
  // bandH は、置き場所の長さの半分（まるい両はしをのぞく）。丸が出ているあいだは 0（丸そのものが置き場所。張れると、丸から帯へ のびる）
  let bandA = Math.PI / 2, bandOut = 0, bandH = 38;
  // タイトルの、置き場所の まん中の横の位置と、自分のコップの まん中の位置（顔は いつもコップの左がわ。右に置き場所の形が全部見える）
  const TITLE_PAD = 300, TITLE_CUP = 165, titleA = () => Math.acos(clamp((TITLE_PAD - Q.x) / L, -0.85, 0.85));
  function moveBand(dt) {
    // 丸が出ているあいだは丸の所、そのほかはコップのまわり
    // 練習の紹介では、このあと丸が出る所（体の横）に先に見せる。自分の顔と体に重ならない
    // コップのまわりに出すときは、顔のない側へ 28よせる（まん中だと 半分が頭のうしろに隠れて、体の飾りに見えた。コップは中におさまったまま）
    // タイトルでは、体の横の空いている側（右）に いつも出す（前は半分が頭とコップのうしろに隠れ、何の形か分からなかった）
    const to = goal || P, a = state === 'title' ? titleA() : state === 'intro' && isTut() ? besideA() : Math.atan2(to.y - Q.y, to.x - (goal ? 0 : side * 28) - Q.x);
    // コップが画面のはしにあるときは、半分が画面の外へ出てしまうので、少し内がわへよせる
    const lo = Math.acos(clamp((W - 58 - Q.x) / L, -1, 1)), hi = Math.acos(clamp((58 - Q.x) / L, -1, 1));
    // 丸が出ているあいだは、すばやくついていく（おそいと、丸が置き場所の まん中から 30ほど ずれて見えた）
    bandA += (clamp(a, lo, hi) - bandA) * Math.min(1, dt * (goal ? 30 : 12));
    bandOut += ((Math.abs(T) > 1 ? 1 : 0) - bandOut) * Math.min(1, dt * 7);
    // 画面のはしの近くでは、内がわ（自分の頭と体の側）へ のばさず、短くして コップのまわりに おさめる
    const mx = Q.x + Math.cos(clamp(a, lo, hi)) * L, side0 = Math.max(10, Math.min(mx, W - mx) - L * zone - 3);
    // タイトルの糸が短い画面では、曲がりすぎて コップに近づかないよう、糸の長さに合わせて短くする
    const want = goal ? 0 : Math.min(side0, state === 'title' ? Math.min(30, L * 0.17) : state === 'intro' && isTut() ? 30 : 38 + 14 * bandOut);
    bandH += (want - bandH) * Math.min(1, dt * 9);
  }
  // 以心伝心とお題は、2回目ではまだ出さない（新しいことが一度にふえないように。電話帳と たらい回しでも同じ）
  const early = () => rec.life < 3;
  // ふたごのUFOが文字の向きを変えられるのは、届くまで約1秒のこる所まで（文字が速くなる糸を持っていれば、もっと手前まで）
  const forkEnd = () => 1 - clamp(1.07 * st.speed * mods.speed, 0.3, 0.6);
  // 練習のあとの手助け（吸いつき・落ちにくさ）は、自分でコップを動かしている人にだけ はたらく。動かしてから HELP 秒のこる
  // （前は、何もしなくても2件目まで100%で届いてしまい、糸を張る手ごたえも、言葉がこわれる面白さも出なかった）
  // ときどき指でふれるだけで ずっと助かってしまわないよう、短めにする
  const HELP = 2;
  let handT = 0;
  // はじめての回の2件目。落ちやすさは ふつうと同じにする（外れて 約1.5秒ほうっておくと、文字が落ち始める）
  // 弱めると、コップを横へ遠く はなして置いただけで、1文字も落ちずに届いてしまう（ななめの糸には、相手の上下が効きにくい）
  // コップを帯へもどす吸いつきも はたらかない（適当に動かしているだけで、いつのまにか帯にのってしまうため）
  // そのかわり、落ちた文字は 糸を張りなおせば 吸いよせられる（updateLetters の easy）
  const second = () => gentle() && mi === 1;
  // はじめての回の2人目の2件目。帯が相手の上下とほぼ同じ広さで、まん中に置いておくだけで届いていたので、少しせまくする
  const stepUp = () => novice() && si === 1 && mi === 1;
  // 糸がゆるんでいるとき、文字の しがみつく力が へる速さ（1秒あたり。あとで 0.75倍する）
  // 3人目からは、少しのゆるみでも 約1.3秒で落ちる（はじめての回は そのまま。前は最長で約3.3秒もち、置きっぱなしでも届いていた）
  // 大きくゆるんだときの落ちやすさは、前と同じ。やさしくするなら 1.05 を下げる
  const slackLoss = () => clamp(-T - 0.6, si >= 2 && !novice() ? 1.05 : 0.4, 2);
  // 張りすぎが GRACE 秒をこえてつづくと、文字の しがみつく力が へる速さ（1秒あたり）。なくなると、糸から はね飛ぶ
  // （前は 張りすぎても文字は落ちなかったので、コップを横へ遠く はなして置くだけで、縁が少しへるだけで全部届いていた）
  // はじめての回の2件目は 約1.4秒、そのほかは 約2秒で1文字飛ぶ（GRACE こみの目安）。やさしくするなら 1.5 と 0.7 を下げる
  const tightLoss = () => (state !== 'play' || isTut() || T <= 1 || overT < GRACE ? 0
    : clamp((T - 1) * 0.9 + 0.45, 0, 1.6) * (second() ? 1.5 : 0.7) * mods.tight * (Q.land > 0 ? 0.5 : 1));
  const aided = () => isTut() || state !== 'play' || handT > 0;
  let swT = 0, swHold = false;   // 左右にゆれる相手の時計。swHold のあいだは、言葉の札が消えるまで上で待つ
  let touched = false;           // この相手になってから、自分でコップを動かしたか
  let waitT = 0, offT = 0;       // 話すのを待った秒数／帯から外れつづけている秒数
  let tagDir = 1, tagHold = 0;   // 糸のぐあいの札を出す側（-1 左 / 1 右）
  let keepT = 0;                 // 外れていた糸が帯にもどったあと、「そのままキープ」とほめる残り秒数
  let enTip = 0, enWas = 100;    // はじめて縁がへったときの説明の残り秒数／1コマ前の縁
  const EN_TIP = '縁がへった！ 0になると 糸が切れる';
  // 返事・おみやげ・エンディングを、タップで飛ばせるようになる秒数。「タップで次へ」の札も同時に出す
  const SKIP = { read: 2, reply: 1.4, gift: 1.2, ending: 4.4 };
  let harm = {}, slip = {}, advice = ''; // 縁をへらした原因の合計／この伝言での失敗の数／次の伝言の始めに出すひとこと
  const CALL = 1.25;             // 話し始めに、届ける言葉を大きく見せる秒数
  let callLen = CALL, callTop = '', callDir = 1; // この伝言で見せる秒数と、札の1行目の言葉、上へ飛ぶときに よける側
  let callT = 0, easeT = 0;      // その残り秒数／再開した直後の、動きがゆっくりな残り秒数
  let goalFar = 0;               // 点線の丸が出てから、いちばん遠かったときの距離
  const lead = { on: false, t: 0, k: 1, w: 1, at: 0 }; // 手のお手本：出しているか／始めてからの秒数／こさ／「ここへ」のこさ／前に描いた時刻
  let goalA = null, glideA = Math.PI / 2; // 点線の丸の、相手から見た向き／丸をタップして向かっている向き
  let goal = null, glideT = 0, tapN = 0; // いま出ている点線の丸の場所／丸をタップしてコップが向かっている残り秒数／糸が外れたままタップした回数
  let hello = false;             // 紹介のとき、相手がもう あいさつしたか
  // タイトルでは、会える相手が順番に顔を出す。DEMO は1人の秒数
  // 見本の伝言が こわれて届くと、相手がツッコむ。demoSay はツッコんでからの秒数、demoSide は ふきだしを出す側
  const DEMO = 8.2;
  let demos = ['town'], demoN = 0, demoT = 0, demoSay = 0, demoSide = 1;
  const demoWill = () => !!rec.will && demoN === 0; // 前の人生の伝言があれば、最初の1人には それが走る
  // いちばん大きい項目の名前
  const topKey = o => Object.keys(o).sort((a, b) => o[b] - o[a])[0] || '';
  const slipped = k => { slip[k] = (slip[k] || 0) + 1; };
  // 話し始めから帯の外にいるときは、丸と案内を待たずに出す。とちゅうで外れたときは wait 秒だけ待つ
  const strayed = wait => offT > (stT < 1.5 ? 0 : wait);
  let react = 0, reactT = 0;     // 文字が届いたときの、相手の顔（1 うれしい / 2 こまった）と残り秒数
  const face = (m, t) => { react = m; reactT = t; };
  let nod = 0;                   // 文字を受けとった相手の うなずき（1〜0）
  let midG = 0;                  // 帯のまん中を保っているときの、糸の光（0〜1）
  let dropT = 0, dropN = 0;      // 次の文字が落ちるまでの間かくの残り秒数／つづけて落ちた数（音がだんだん低くなる）
  let ease = 1;                  // 前の伝言がうまく伝わらなかったとき、次の伝言だけ帯を少し広げる倍率
  let byKey = false;             // いまキーボードで動かしているか（案内の言葉をかえる）
  let saidAt = -9;               // 自分が最後に1文字しゃべった時刻
  let meiAuto = true, tickN = 0; // 結果画面で、迷伝言をもう読み上げたか／点数が数え上がる音の回数
  // 返事の札と、おみやげの札の高さ。低い画面でも相手の顔に重ならないようにする
  const replyY = () => baseY() + 48 + wrapText(judge.reply, 15).length * 25 + 22;
  // （高さに余裕のある画面では、箱から出た絵が 相手のコップに触れないよう、もう少し下げる。620では 自分の頭に近づくので そのまま）
  const giftY = () => Math.max(H * 0.5, baseY() + 160 + clamp((H - 620) * 0.1, 0, 16));
  const ownCol = () => (threads.length ? threads[threads.length - 1].col : '#fff6e0');

  // 背景をかきかえる。前の背景は すぐ手放す（スマホでは、古い絵がメモリに残りつづけることがある）
  function setBg(id) {
    const old = bg;
    bg = Art.bg(id, W, H, px);
    if (old) old.width = old.height = 0;
  }

  /* ---------- 画面サイズ ---------- */
  let fine = 2.5, slowN = 0; // 絵の細かさの上限。動きが重い端末では、1度だけ下げる
  function resize() {
    const vw = window.innerWidth || 400, vh = window.innerHeight || 720;
    const sc = Math.min(vw / W, vh / 620);
    const oldH = H;
    H = clamp(vh / sc, 620, 1000);
    wrap.style.width = (W * sc) + 'px';
    wrap.style.height = (H * sc) + 'px';
    wrap.style.top = Math.max(0, (vh - H * sc) / 2) + 'px';
    wrap.style.fontSize = (16 * sc) + 'px';
    wrap.classList.toggle('tall', H >= 740); wrap.classList.toggle('low', H < 720);
    px = sc * Math.min(window.devicePixelRatio || 1, fine);
    cv.width = Math.round(W * px); cv.height = Math.round(H * px);
    P.y *= H / oldH; Q.y *= H / oldH;
    // スマホでは、大きさが同じままでも resize が何度も来る。そのたびに背景をかきなおすと、一瞬止まる
    if (!bg || bg.width !== cv.width || bg.height !== cv.height) setBg(st.id);
    setLen();
    ['ovPick', 'ovEnd', 'ovCard'].forEach(fit); logsLook();
  }
  // 画面の高さに入りきらないときは、文字とすき間を少しずつ小さくして、ボタンが切れないようにする
  // （動いているとちゅうでも正しくはかれるように、offset で見る）
  function fit(id) {
    const o = $(id);
    if (o.classList.contains('hide')) return;
    const end = e => e.offsetTop + e.offsetHeight, seen = e => Array.from(e.children).filter(q => q.offsetHeight > 0);
    const inside = () => {
      const k = seen(o), p = o.querySelector('.panel'), g = p ? seen(p) : [];
      if (!k.length) return true;
      return k[0].offsetTop >= 0 && end(k[k.length - 1]) <= o.clientHeight && (!g.length || end(g[g.length - 1]) <= end(p) - 6); // 6 は、ボタンがパネルのふちに くっつかないための すき間
    };
    o.style.fontSize = '';
    for (let k = 0.96; k > 0.68 && !inside(); k -= 0.04) o.style.fontSize = k.toFixed(2) + 'em';
  }
  // タイトル画面では、パネルに隠れないよう糸を短くして見せる
  let floorY = 0; // タイトルのパネルの上のふち。自分の顔が隠れないよう、ここを画面の下のはしとみなして描く
  let ropeY = -10; // タイトルでは、ブランコや つり板の綱を 題字の下から描く（題字のうしろを通ると読みにくい）
  function setLen() {
    floorY = H;
    if (state !== 'title') { L = H * 0.46; return; }
    const p = document.querySelector('#ovTitle .panel'), top = p ? p.offsetTop * W / (wrap.clientWidth || W) : 0;
    if (top > 0) floorY = top;
    const h1 = document.querySelector('#ovTitle h1');
    ropeY = h1 && h1.offsetHeight ? (h1.offsetTop + h1.offsetHeight) * W / (wrap.clientWidth || W) + 2 : -10;
    L = top > 0 ? clamp(top - baseY() - 48, 60, H * 0.22) : H * 0.22;
  }
  // 練習で はじめて糸が張れるまでは、相手のゆれを もっと小さくする（ゆれだけで糸が張れてしまうのも防ぐ）
  function swayY() { return state === 'title' ? 5 : st.ay * H / 720 * (isTut() ? (taught.own ? 0.5 : 0.25) : 1); }
  // 相手の紹介の帯の、まん中の高さ（帯は 上下に66ずつ）。低い画面とPCでは相手の位置が下がるので、
  // いちばん下までゆれても 顔とコップが札に隠れない高さにする
  const introY = () => Math.max(H * 0.5, baseY() + swayY() + 78);
  // 相手の頭が上の伝言らんに隠れない高さにする
  const HEAD = { thunder: 107, twin: 102, ghost: 96, next: 103, yest: 93, robo: 102, gran: 97, tengu: 94 };
  function baseY() { return state === 'title' ? H * 0.36 : Math.max(H * 0.32, 104 + (HEAD[st.partner] || 90) + st.ay * H / 720); }

  /* ---------- 糸 ---------- */
  function calcT() {
    zone = st.zone * mods.zone * ease * (isTut() ? 1.25 : second() ? 0.93 : stepUp() ? 0.9 : 1); // 2件目は、相手の上下（ay）より帯が少しせまくなるようにする
    T = (Math.hypot(P.x - Q.x, P.y - Q.y) / L - 1) / zone;
    // 返事を読むあいだは、張りすぎの赤いふるえを見せない（低い画面では、コップが下がって張りすぎになる）
    if (state === 'reply' || state === 'giftend') T = Math.min(T, 0.9);
  }
  // s=0 が自分、s=1 が相手
  function strPt(s) {
    const dx = Q.x - P.x, dy = Q.y - P.y, d = Math.hypot(dx, dy) || 1;
    const env = Math.sin(Math.PI * clamp(s, 0, 1));
    // 張りすぎの糸は、まっすぐに見せる（波うつとゆるんで見えるため）
    const soft = clamp(1 - (T - 0.8) * 1.4, 0.12, 1);
    let o = bow * env * soft;
    if (T < -1) o += Math.min(56, 8 + (-T - 1) * 30) * clamp((-T - 1) * 6, 0, 1) * env * Math.sin(s * 9.4 + time * 2.2);
    if (T > 1) o += env * Math.sin(time * 90 + s * 22) * Math.min(3, T - 1);
    if (st.gimmick === 'current') o += 22 * soft * env * Math.sin(time * 1.3 + s * 4);
    for (let i = 0; i < waves.length; i++) {
      const q = s - waves[i].p;
      if (Math.abs(q) < 0.24) o += 30 * soft *Math.min(1.5, mods.wave) * Math.min(1, env * 2.5) * Math.exp(-(q * q) / 0.007) * Math.cos(q * 25);
    }
    return { x: P.x + dx * s - dy / d * o, y: P.y + dy * s + dx / d * o };
  }
  function nearest(x, y) {
    let bd = 1e9, bs = 0;
    for (let i = 1; i < 32; i++) {
      const p = strPt(i / 32), d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; bs = i / 32; }
    }
    return { d: bd, s: bs };
  }
  function pluck() {
    if (pluckCd > 0 || (state !== 'play' && state !== 'intro' && state !== 'gift')) return;
    pluckCd = 0.4;
    waves.push({ p: 0 });
    Snd.pluck(T); buzz(8);
  }

  /* ---------- 演出 ---------- */
  // plate が true なら、濃い札にのせる（まん中に出す案内は、糸や文字の玉に重なっても読めるように）
  function pop(x, y, txt, col, size, plate) {
    const sz = size || 18, tall = sz + (plate ? 14 : 0), clear = () => { if (hintY && Math.abs(y - hintY) < 38 && Math.abs(x - W / 2) < 170) y = hintY - 40; }; // 案内の札とは重ねない
    clear();
    // 同じ言葉がつづくときは、ならべずに「×2」とまとめる
    const key = txt.replace(/[0-9]+/g, '#');
    let n = 1;
    pops = pops.filter(p => { if (p.key !== key || p.t > p.life - 0.25) return true; n = p.n + 1; return false; });
    const say = n > 1 && key === txt ? txt + ' ×' + n : txt, len = Array.from(say).length, w = len * sz;
    // 長い言葉が、画面のはしで切れないようにする
    const half = clamp(w / 2 + 8, 30, W / 2);
    x = clamp(x, half, W - half);
    // まだ出ているほかの言葉と重なるときは、その上へずらす
    for (let i = 0; i < 3; i++) {
      const hit = pops.filter(p => p.life - p.t > 0.2 && Math.abs(p.y - y) < (p.tall + tall) * 0.48 && Math.abs(p.x - x) < (p.w + w) / 2 - 4)[0];
      if (!hit) break;
      y = hit.y - (hit.tall + tall) * 0.56;
    }
    clear();
    // 長い言葉ほど、長く出しておく（6文字までは 0.95秒、16文字で約1.7秒）
    pops.push({ x: x, y: y, w: w, tall: tall, plate: !!plate, txt: say, key: key, n: n, col: col || '#fff', t: 0, size: sz, life: clamp(0.95 + (len - 6) * 0.07, 0.95, 1.9) });
    if (pops.length > 14) pops.shift();
  }
  // 糸の上で起きたことの言葉を、糸と文字の玉に いちばん重ならない場所に出す
  function popBy(x, y, txt, col, size) {
    const sz = size || 18, half = Array.from(txt).length * sz / 2, lim = Math.min(half + 8, W / 2);
    let top = null, max = -1e9;
    [[0, -38], [half + 30, -12], [-half - 30, -12], [half + 26, -40], [-half - 26, -40], [0, 40]].forEach((q, i) => {
      const cx = clamp(x + q[0], lim, W - lim), cy = y + q[1];
      let d = 60;
      [-1, -0.5, 0, 0.5, 1].forEach(k => {
        const px = cx + half * k;
        d = Math.min(d, nearest(px, cy).d);
        letters.forEach(l => { if (l.state !== 'on') d = Math.min(d, Math.hypot(l.x - px, l.y - cy)); });
        // 相手の顔とコップも よける（字は 消えるまでに 32のぼるので、のぼった先でも くらべる）
        [cy, cy - 32].forEach(v => { d = Math.min(d, Math.max(0, Math.hypot(px - Q.x, v - Q.y + 36) - 30)); });
      });
      d = Math.min(d, 34) - i * 0.5; // 34 より はなれていれば じゅうぶん。あとは近い場所を先にえらぶ
      if (d > max) { max = d; top = { x: cx, y: cy }; }
    });
    pop(top.x, top.y, txt, col, sz);
  }
  function burst(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3, v = rnd(40, 190);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: rnd(0.35, 0.8), col: col, r: rnd(2, 5) });
    }
    if (parts.length > 160) parts.splice(0, parts.length - 160);
  }
  // ヘンな文字が、その文字らしい物になって コップから飛び出す（形と音は data.js の JUNK_FX）。k は量
  // 相手の顔を隠さないよう、左右へ飛ばす
  function junkFx(ch, x, y, k) {
    const q = JUNK_FX[ch];
    if (!q) return;
    const n = Math.max(2, Math.round(q.n * k * (calm ? 0.5 : 1))), puff = q.k === 'puff';
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? 1 : -1, a = rnd(0.1, 1.05), v = puff ? rnd(35, 95) : rnd(90, 210);
      parts.push({ k: q.k, s: q.t, x: x + d * 12, y: y, vx: d * Math.cos(a) * v, vy: -Math.sin(a) * v, g: puff ? -40 : q.k === 'text' ? 40 : q.k === 'leaf' || q.k === 'conf' ? 130 : 330,
        t: 0, life: rnd(0.7, 1.15), col: q.c[i % q.c.length], r: puff ? rnd(7, 12) : rnd(6, 9), rot: q.k === 'drop' ? 0 : rnd(-0.6, 0.6), vr: q.k === 'drop' ? 0 : q.k === 'text' ? rnd(-1, 1) : rnd(-7, 7) });
    }
    if (parts.length > 160) parts.splice(0, parts.length - 160);
  }
  function junkSnd(ch, delay) {
    const q = JUNK_FX[ch];
    if (!q) return;
    if (q.s) Snd.tone(q.s[0], q.s[1], q.s[2], q.s[3], q.s[4], delay);
    if (q.z) Snd.noise(q.z[0], q.z[1], q.z[2], q.z[3], delay);
  }
  // junkFx で飛び出した物を1つ描く
  function drawBit(p) {
    const r = p.r;
    if (p.k === 'puff') { const z = r * (1 + p.t / p.life * 1.5); Art.el(c, p.x, p.y, z, z * 0.9, p.col); return; }
    c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
    if (p.k === 'text') Art.text(c, p.s, 0, 0, r * 2.4, p.col, 'center', INK);
    else if (p.k === 'hair') { c.beginPath(); c.moveTo(-r * 1.5, 0); c.quadraticCurveTo(0, -r * 1.8, r * 1.5, 0); c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = p.col; c.stroke(); }
    else if (p.k === 'drop') Art.el(c, 0, 0, r * 0.6, r, p.col, 2);
    else if (p.k === 'leaf') Art.el(c, 0, 0, r * 1.4, r * 0.55, p.col, 2);
    else if (p.k === 'blob') Art.el(c, 0, 0, r * 1.25, r * 0.95, p.col, 2.4);
    else if (p.k === 'conf') { c.fillStyle = p.col; c.fillRect(-r * 0.7, -r * 0.45, r * 1.4, r * 0.9); }
    else { const s = []; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, z = j % 2 ? r * 0.45 : r * 1.3; s.push([Math.cos(a) * z, Math.sin(a) * z]); } Art.poly(c, s, p.col, 2); }
    c.restore();
  }
  function heal(n) { en = clamp(en + n, 0, 100); }
  // why は へった原因（data.js の HARM の名前）
  function hurt(n, why) { const was = en; en = Math.max(0, en - n * mods.tough); harm[why] = (harm[why] || 0) + was - en; }
  function soulIcon(cvs, id, t) {
    const q = cvs.getContext('2d'); if (!q) return;
    const k = cvs.width / 112;
    q.setTransform(k, 0, 0, k, 0, 0); q.clearRect(0, 0, 112, 112);
    Art.soul(q, id, 56, 62, t, Math.max(0, Math.sin(t * 6)) * 0.6, false, 0, false);
  }
  // 小さならんに、相手の顔やおみやげを描く
  function partnerIcon(cvs, id, t, mood, form) {
    const q = cvs.getContext('2d'); if (!q) return;
    const s = cvs.width / 132 * (id === 'moon' ? 0.62 : 1.08), m = cvs.width / 2;
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cvs.width, cvs.height);
    q.setTransform(s, 0, 0, s, m - 200 * s, m - 148 * s);
    Art.partner(q, STAGES[id].partner, 200, 200, t, mood || 0, form);
  }
  function giftIcon(id) {
    const cvs = el('canvas'); cvs.width = cvs.height = 120;
    const q = cvs.getContext('2d'); if (q) Art.gift(q, id, 60, 60, 1.75, 1);
    return cvs;
  }

  /* ---------- 進行 ---------- */
  function show(id) { ['ovTitle', 'ovBook', 'ovTel', 'ovPick', 'ovEnd', 'ovCard', 'ovPause'].forEach(k => $(k).classList.toggle('hide', k !== id)); }

  function newGame(m, id) {
    mode = m === 'endless' || m === 'call' ? m : 'main';
    if (id && STAGES[id]) callId = id;
    easeT = 0; harm = {}; slip = {}; advice = ''; hitSong = ''; taught.own = false; enTip = 0;
    bookOpen = false; zenG = 0; zen = 0; tie = null; tieUsed = false; knot = false;
    score = 0; en = 100; enShow = 100; mods = freshMods(); threads = []; log = []; gotGifts = []; stats = freshStats(); note = ''; fused = []; streak = 0; chain = null;
    // お題は毎回かわる。2回目までは出さず、3回目は いちばんやさしいもの
    const was = odai ? odai.k : '';
    odai = mode === 'call' || early() ? null : Object.assign({ done: false, seen: 0 }, rec.life < 4 && mode === 'main' ? ODAI[0] : pick(ODAI.filter(q => q.k !== was)));
    odaiHop = 0;
    soul = rec.soul; Snd.pitch = 240;
    if (SOULS[soul]) { SOULS[soul].up(mods); Snd.pitch = SOULS[soul].pitch; note = rec.life + '回目の人生：' + SOULS[soul].name; }
    if (mode === 'main' && rec.will) note = '前世からの伝言「' + cut(rec.will.h, 10) + '」';
    taught.pluck = taught.bolt = taught.gold = taught.junk = taught.hit = mode === 'endless';
    if (mode === 'call') { // 電話帳：1人だけに3件かける。先に糸を1本えらぶ
      route = [callId]; si = -1; note = ''; clearField(); openPick();
      return;
    }
    if (mode === 'main') {
      // まだ会っていない相手を先に出す
      // はじめての回は、しくみの分かりやすい相手だけにする
      const use = shuffle(novice() ? ['shrine', 'sea', 'cloud'] : MIDDLE).sort((a, b) => (rec.met[a] || 0) - (rec.met[b] || 0)).slice(0, 2);
      // 1人目は、はじめての回は となりの子。2回目は おばあちゃん、そのあとは どちらか
      const top = novice() || !rec.met.town ? 'town' : !rec.met.gran ? 'gran' : pick(['town', 'gran']);
      route = [top].concat(MIDDLE.filter(k => use.indexOf(k) >= 0), ['next']);
    } else route = [];
    startStage(0);
  }
  // 二またの糸：いまコップがある側へ文字が進む（-1 左 / 1 右）
  const lane = () => (P.x < Q.x ? -1 : 1);
  // 同じ向きを2〜3文字ずつ続ける。いそがしすぎないように
  function makeSides() {
    sides = [];
    if (st.gimmick !== 'fork') return;
    let d = Math.random() < 0.5 ? -1 : 1;
    while (sides.length < chars.length) { for (let i = Math.random() < 0.5 ? 2 : 3; i > 0; i--) sides.push(d); d = -d; }
  }
  // 次に分かれ目へ着く文字
  function nextFork() {
    let top = null;
    letters.forEach(l => { if (l.state === 'on' && l.to && !l.junk && (!top || l.s > top.s)) top = l; });
    return top;
  }
  // 失敗がつづいて そのまま終わらないように、前の伝言の伝わり度で帯の広さを決める（ふつうの電話だけ）
  function mercy() {
    const l = mode === 'main' ? log[log.length - 1] : null;
    return !l || l.acc >= 0.75 ? 1 : l.acc >= 0.45 ? 1.08 : 1.18;
  }
  function clearField() { dropT = 0; dropN = 0; ease = state === 'title' ? 1 : mercy(); goal = null; glideT = 0; tapN = 0; ally = null; keepT = 0; coins = []; letters = []; came = {}; heard = []; pests = []; junks = []; waves = []; bolts = []; judge = null; mood = 0; reactT = 0; combo = 0; lastIdx = 0; overT = 0; waitT = 0; offT = 0; biting = false; hold = false; nap = false; napT = 2.8; windT = 0; gust = 0; hintY = 0; }
  function startStage(i) {
    while (route.length <= i) { // たらい回しは、どこまでも続く
      const add = shuffle(Object.keys(STAGES));
      if (add[0] === route[route.length - 1]) add.push(add.shift());
      route = route.concat(add);
    }
    si = i; mi = 0; touched = false;
    const bond = rec.bond[callId] || 0;
    st = setup(route[i], mode === 'call' ? bond : mode === 'endless' ? i + 1 : (novice() ? [0, 0, 1, 2] : rec.life < 4 ? [0, 1, 3, 4] : [1, 2, 3, 4])[i]); // 4回目からは、1人目も少し むずかしい
    st.n = mode === 'endless' ? 1 : mode === 'call' ? 3 : 2;
    if (novice() && i === 1) st.ax *= 0.75; // はじめての2人目は、左右の動きをひかえめにする
    if (mode === 'call' && bond >= BOND_MAX) { st.zone *= 0.92; st.pestEvery *= 0.85; } // ★5は本気の電話
    if (mode === 'endless' && i > 3) {
      const k = Math.pow(0.96, i - 3);
      st.zone *= Math.max(0.76, k); st.interval *= Math.max(0.75, k);
      st.pestEvery *= Math.max(0.55, k); st.junkEvery *= Math.max(0.55, k);
    }
    // 来世の自分は、仕掛けが毎回かわる。何が起きるかを、紹介の札で先に伝える。はじめての回は やさしい2つから
    if (st.gimmick === 'any') { st.gimmick = pick(novice() ? ['current', 'dark'] : ['current', 'dark', 'bolt', 'hold', 'wind']); st.hint = NEXT_HINT[st.gimmick]; }
    st.no = mode === 'call' ? '縁の深さ ' + stars(bond) : mode === 'endless' ? 'たらい回し ' + (i + 1) + '人目' : ORDER[i];
    clearField(); parts = []; pops = []; hist = []; gift = null; okT = 0;
    // 最近出ていない伝言からえらぶ（-1 は、まだ出ていないもの）
    const pool = shuffle(st.msgs).sort((a, b) => rec.recent.indexOf(a.t) - rec.recent.indexOf(b.t)), size = m => Array.from(m.t).length;
    msgs = pool.slice(0, st.n);
    // はじめての回の1人目は、練習を6文字まで、次を8文字までの伝言にする。言葉がこわれる面白さに、早く着けるように
    if (gentle()) msgs = [pool.filter(m => size(m) <= 6)[0] || msgs[0], pool.filter(m => size(m) > 6 && size(m) <= 8)[0] || msgs[1]];
    relay(i);
    msgs.forEach(m => { if (m.relay) return; rec.recent = rec.recent.filter(q => q !== m.t); rec.recent.push(m.t); });
    if (rec.recent.length > 48) rec.recent.splice(0, rec.recent.length - 48);
    if (mode === 'endless' && i > 0) {
      if (i % 5 === 0) { note = i + '人 たらい回し記念！ 縁が回復'; heal(30); score += 300; Snd.combo(); }
      else if (!note) note = (Math.random() < 0.6 && rumor()) || pick(HANDOVER);
    }
    rec.met[st.id] = 1;
    // 1人目でつまずいても、2人目を遊べるだけの縁はのこす
    if (mode === 'main' && i === 1 && en < 55) { en = 55; if (!note) note = '縁を ぎゅっと 結びなおした！'; }
    // 電話帳では、縁の深さごとにあいさつが変わる
    if (mode === 'call' && !note && bond > 0 && TALK[st.id] && TALK[st.id][bond - 1]) note = TALK[st.id][bond - 1];
    // 前の相手との こわれた伝言が、うわさになって届いている（来世の姿があるときは、姿へのひとことと 半々くらい）
    if (mode === 'main' && i > 0 && !note && (!SOULS[soul] || Math.random() < 0.6)) note = rumor();
    // 来世の姿を見た相手のひとこと
    if ((mode === 'call' || (mode === 'main' && i > 0)) && !note && SOULS[soul] && SEE[st.id]) note = SEE_SP[st.id + '/' + soul] || SEE[st.id].split('{s}').join(SOULS[soul].name);
    cur = msgs[0]; chars = Array.from(cur.t); sent = 0;
    setBg(st.id);
    state = 'intro'; stT = 0; hello = false; setLen();
    P.x = 200; prevX = 200; bow = 0; bowV = 0;
    Q.x = 200; Q.y = baseY(); Q.tx = 200; Q.jt = 2.4; Q.up = 0; Q.next = null; Q.land = 0; Q.was = null;
    P.y = clamp(Q.y + L, H * 0.52, maxY());
    // 練習は、わざと糸がゆるんだ所から始めて、自分で張ってもらう
    // 自分のコップが紹介の帯に隠れないよう、帯の下のふちから30あける（高さ620でも T は -1.4 くらいで、ゆるんだまま）
    if (isTut()) { P.x = prevX = 120; P.y = clamp(Math.max(Q.y + L * 0.55, introY() + 96), H * 0.52, maxY()); }
    if (st.gimmick === 'bolt') Snd.rumble();
    // 前の人生の さいごの伝言が、生まれてすぐに聞こえてくる
    if (mode === 'main' && i === 0 && rec.will) Array.from(rec.will.h).slice(0, 10).forEach((ch, j) => Snd.say(ch, 'next', 0.4 + j * 0.14));
    show(null);
  }
  // 家宝の伝言を1文字ずつに分ける。最初の文とちがう所は ok が false
  function willRun() {
    const list = Array.from(rec.will.h).map(ch => ({ ch: ch, ok: false }));
    grade(Array.from(rec.will.o), list);
    return list;
  }
  // さいごに届いた文を、次の人生へ残す。短すぎるときは、そこで とだえる
  function leaveWill() {
    const h = heard.map(q => q.ch).join('');
    rec.will = heard.length > 1 ? { h: h, o: cur.heir ? cur.o : cur.t, n: cur.heir ? cur.n : 1, f: cur.f || '' } : null;
    save();
  }
  // たらい回しは伝言ゲーム：こわれて届いた文を、そのまま次の人に伝える。正しく届けば そこで終わり、新しい伝言になる
  function relay(i) {
    const l = mode === 'endless' && i > 0 ? log[log.length - 1] : null, s = l && l.acc < 0.999 ? textOf(l) : '', n = Array.from(s).length;
    if (n < 4 || n > 12 || (chain && chain.n >= 4)) { chain = null; return; }
    chain = chain ? { o: chain.o, n: chain.n + 1 } : { o: l.sent, n: 1 };
    msgs = [Object.assign({}, msgs[0], { t: s, relay: true })];
    if (!note) note = (chain.n === 1 ? 'こわれたまま 次へ！ ' : '') + 'もとは「' + cut(chain.o, 9) + '」';
  }
  function startMsg() {
    clearField(); note = '';
    Q.next = null; Q.jt = Math.max(Q.jt, 2.2); // 届ける言葉を見せているあいだは、猫は とびうつらない
    Q.land = 0; // 返事のあいだの とびうつりで「ナイス ついてきた！」と ほめない（点と縁が、何もしなくても入っていた）
    advice = mi > 0 && !lastCall() && rec.life < 6 ? ADVICE[topKey(slip)] || '' : ''; slip = {};
    cur = msgs[mi]; chars = Array.from(cur.t); sent = 0; emitT = 0.5; makeSides();
    const first = mode === 'main' && si === 0;
    // 練習が終わったことは、大きな言葉の札の1行目で伝える（別の字を出すと、糸と火花に重なり、見る所もふえる）
    const real = first && mi === 1 && st.id === 'town' && rec.life < 4;
    // はじめての回の1人目は、ヘンな文字 → じゃま者 の順に、1つずつ見せる
    // （ヘンな文字は、糸まで5秒ほどかかる。おそく出すと、言葉がこわれる面白さを見ないまま終わってしまう）
    const slow = first && novice();
    coinT = novice() && si < 2 ? 99 : rnd(2.5, 5); // はじめての回の ご縁玉は、糸を張るのになれた3人目から
    pestT = first ? (slow ? 5.6 : 2.2) : rnd(2, 3.5); junkT = first ? (slow ? 1.1 : 4.5) : rnd(2.5, 4.5); boltT = 1.6;
    if (bridge()) { pestT = 4.5; junkT = 6.5; } // まず糸を張ることだけに集中してもらう
    state = 'play'; stT = 0; hist = []; handT = 0;
    // はじめての回の2件目は、相手がいちばん上にいる所から始めて、札が消えたら下がってくる
    // （コップを下げないと糸がゆるむ。始まる場所で、むずかしさが毎回かわらないようにもなる）
    swHold = gentle() && mi === 1;
    if (swHold) swT = Math.PI / (2 * st.spd);
    // 届ける言葉を まず大きく見せてから、話し始める（練習では、紹介の札にもう出ている）
    // さいごの伝言で 相手が拾ってくれることも、この札の1行目で言う（前は別の札を下に出していて、低い画面で自分のコップに重なっていた）
    allies = lastCall() ? helpers() : [];
    callLen = real || allies.length ? CALL + 0.5 : CALL;
    callTop = real ? '練習おわり！ ここから本番' : allies.length ? '落とした字は みんなが 拾ってくれる' : 'この言葉を 届けよう';
    callT = isTut() ? 0 : callLen;
    if (callT) { emitT = callLen - 0.3; Snd.tone(520, 0.08, 'triangle', 0.08); Snd.tone(780, 0.12, 'triangle', 0.05); }
    if (lastCall()) {
      // 大きく出る言葉（drawCall の札）の下に出す。上だと、低い画面で相手に重なる
      // （消えるまでに32のぼるので、そのぶんも あけておく）
      pop(W / 2, callY() + 86, 'さいごの伝言！', '#ffdf6b', 28, true); Snd.combo();
    }
  }
  // だいたい伝わった相手は、さいごの伝言で 落ちた文字を1回ずつ拾ってくれる
  function helpers() {
    return route.slice(0, si).filter(id => {
      const own = log.filter(l => l.id === id);
      return own.length > 0 && own.reduce((s, l) => s + l.acc, 0) / own.length >= 0.6;
    });
  }
  // もうコップの届かない低さまで落ちた文字を、相手が拾って投げ返す。後の文字より先に着く所へもどす
  function callAlly(l) {
    const id = allies.shift(), ahead = letters.reduce((m, q) => (q.state === 'on' && !q.junk && q.idx > l.idx ? Math.max(m, q.s) : m), 0);
    l.state = 'ride'; l.rt = 0; l.x0 = l.x; l.y0 = l.y; l.land = clamp(ahead + 0.075, 0.3, 0.94); // 0.075 は、玉どうしが重ならない間かく
    ally = { id: id, x: clamp(l.x, 76, W - 76), t: 0 };
    score += 100; Snd.partner(STAGES[id].partner); Snd.fling(); buzz(20);
  }
  function drawAlly() {
    if (!ally) return;
    const up = clamp(ally.t * 7, 0, 1) * clamp((1.8 - ally.t) * 5, 0, 1), k = 0.6, y = H + 74 - up * 72, who = STAGES[ally.id].partner;
    c.save(); c.translate(ally.x - 200 * k, y - 400 * k); c.scale(k, k);
    Art.partner(c, who, 200, 400, time, 1, who === 'kid' ? 'seat' : '');
    c.restore();
    if (up < 0.9) return;
    const s = ALLY[ally.id] || 'まかせて！', w = Art.wide(c, s, 15) + 24, x = clamp(ally.x, w / 2 + 6, W - w / 2 - 6);
    Art.poly(c, [[ally.x - 7, H - 74], [ally.x + 7, H - 74], [ally.x, H - 63]], '#fff', 2.6);
    Art.rr(c, x - w / 2, H - 101, w, 28, 12); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    Art.text(c, s, x, H - 86, 15, INK);
  }
  // 相手が乗っている物。猫は、つり板から つり板へ とびうつる（次の板は、とぶ前に見えてくる）
  // 返事のあいだは、相手だけが とびはねるように、乗っている物は動かさない
  function drawPerch() {
    const who = st.partner, rest = state === 'reply' || state === 'giftend', put = (x, y) => Art.perch(c, who, x, y, time, W + 16, baseY() + 14);
    let x = Q.x, y = Q.y;
    if (who === 'cat' && ['play', 'intro', 'gift', 'title'].indexOf(state) >= 0) {
      const at = up => baseY() + (up + Math.sin(time * 1.6) * 0.35) * swayY(), ty = at(Q.up), f = clamp(1 - Math.hypot(Q.x - Q.tx, Q.y - ty) / 34, 0, 1);
      if (Q.was) { c.globalAlpha = clamp(Q.was.t, 0, 1); put(Q.was.x, Q.was.y); }
      if (Q.next) { c.globalAlpha = clamp((0.8 - Q.jt) * 4, 0, 0.8); put(Q.next.x, at(Q.next.up)); }
      c.globalAlpha = 1;
      x = Q.tx + (Q.x - Q.tx) * f; y = ty + (Q.y - ty) * f;
    }
    Q.py = rest ? Q.py + (baseY() - Q.py) * 0.2 : y;
    put(x, Q.py);
  }
  // 次に とびうつる場所：足あとと、そのときの帯のまん中の線、動く向きの矢印
  function drawLanding() {
    if (!Q.next || (state !== 'play' && state !== 'gift')) return;
    const x = Q.next.x, y = baseY() + Q.next.up * swayY(), d = Q.next.up < Q.up ? -1 : 1;
    // 線は、コップのまわりだけに出す（画面のはしからはしまで引くと、緑の帯のつづきの点線と まぎれる）
    const da = 66 / L, mid = clamp(Math.atan2(P.y - y, P.x - x), 0.15 * Math.PI + da, 0.85 * Math.PI - da);
    c.save();
    c.beginPath(); c.arc(x, y, L, mid - da, mid + da); c.setLineDash([3, 11]); c.lineCap = 'round';
    c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe45c'; c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.6 + Math.sin(time * 16) * 0.25;
    Art.el(c, x, y + 6, 11, 9, '#ffe45c', 2.6);
    [[-13, -5], [-5, -12], [5, -12], [13, -5]].forEach(q => Art.el(c, x + q[0], y + q[1], 4.6, 5.4, '#ffe45c', 2.4));
    c.restore();
    const ax = Q.x + (Q.x > 330 ? -44 : 62), ay = Q.y - 74 + d * Math.abs(Math.sin(time * 9)) * 5;
    Art.poly(c, [[ax - 10, ay - d * 7], [ax + 10, ay - d * 7], [ax, ay + d * 11]], '#ffe45c', 3);
  }
  // 来世の自分への、いちばん最後の伝言
  const lastCall = () => mode === 'main' && si === route.length - 1 && mi === msgs.length - 1 && si > 0;
  // 伝えたい文と届いた文をくらべる。合っている文字には ok をつける
  function grade(src, list) {
    const a = src || chars, b = list || heard, n = a.length, m = b.length, dp = [];
    b.forEach(q => { q.ok = false; }); // 結び直したあとに、もう一度くらべることがある
    for (let i = 0; i <= n; i++) dp.push(new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      dp[i][j] = a[i - 1] === b[j - 1].ch ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
    let i = n, j = m;
    const got = []; // 伝えたい文の、どの文字が届いたか
    while (i > 0 && j > 0) {
      if (a[i - 1] === b[j - 1].ch && dp[i][j] === dp[i - 1][j - 1] + 1) { b[j - 1].ok = true; got[i - 1] = true; i--; j--; }
      else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
    }
    return { hit: dp[n][m], acc: dp[n][m] / Math.max(n, m, 1), got: got };
  }
  // 空耳：届いた文の中に、もとの文にはない言葉が ぐうぜんできていないか。いちばん長いものを返す
  function soraOf(list, sent) {
    const s = list.map(q => q.ch).join('');
    let top = null;
    Object.keys(SORA).forEach(w => {
      const i = s.indexOf(w);
      if (i >= 0 && sent.indexOf(w) < 0 && (!top || w.length > top.w.length)) top = { w: w, i: i };
    });
    return top;
  }
  // 勘ちがい：届いた文に いちばん似ている、この相手への別の伝言。2文字以上 同じ順番で合うものがなければ null
  // 来世の自分は姿ごとに話がちがうので、同じ姿の伝言からだけえらぶ
  function mishear() {
    let top = null, hit = 1;
    shuffle(st.msgs).forEach(m => {
      if (m.t === cur.t || m.f !== cur.f) return;
      const n = grade(Array.from(m.t), heard.map(q => ({ ch: q.ch }))).hit; // 写しでくらべる（届いた文の印を かえない）
      if (n > hit) { hit = n; top = m; }
    });
    return top;
  }
  // 返事は、いちばん長いあいだ出ていないものをえらぶ（同じ返事が つづかないように）
  let told = [];
  function pickSay(a) {
    const s = shuffle(a).sort((x, y) => told.indexOf(x) - told.indexOf(y))[0];
    told = told.filter(q => q !== s); told.push(s);
    if (told.length > 80) told.shift();
    return s;
  }
  // 長い文は、とちゅうで「…」にする
  const cut = (s, n) => { const a = Array.from(s); return a.length > n ? a.slice(0, n - 1).join('') + '…' : s; };
  // 返事は3行まで。はみ出すときは、いちばん長い「」の中を1文字ずつ短くする（4行になると、低い画面で自分の頭に重なる）
  function trimSay(s) {
    for (let i = 0; i < 30 && wrapText(s, 15).length > 3; i++) {
      const long = (s.match(/「[^「」]*」/g) || []).sort((a, b) => b.length - a.length)[0], n = long ? Array.from(long).length - 2 : 0;
      if (n < 5) break;
      s = s.split(long).join('「' + cut(long.slice(1, -1), n - 1) + '」');
    }
    return s;
  }
  // 返事のあいだに出す点の字の高さ。札と自分のあいだに入らない低い画面では、空いている上のらんに出す
  const bonusY = () => { const y = replyY(); return y + 182 < H * 0.77 - 36 ? y + 182 : 106; }; // 106 は、縁の説明（50〜78）と相手の頭のあいだ
  const textOf = l => l.heard.map(q => q.ch).join('');
  // こわれて届いた伝言のうち、いちばんひどいもの
  const worst = list => list.filter(l => l.heard.length > 1 && l.acc < 0.999).sort((a, b) => a.acc - b.acc)[0] || null;
  // うわさ：こわれた伝言は、次の相手に もう伝わっている。ぜんぶ正しく届いていれば、うわさは立たない
  function rumor() {
    const say = RUMOR[st.id];
    if (!say) return '';
    let h = '';
    if (st.id === 'yest') h = rec.mei.length ? rec.mei[0].h : ''; // 前の回の迷伝言
    else {
      const prev = log.length ? log[log.length - 1].id : '', l = worst(st.id === 'next' ? log : log.filter(q => q.id === prev));
      if (l) h = textOf(l);
    }
    return h ? pick(say).split('{h}').join(cut(h, 10)) : '';
  }
  function addLog(acc, reply) {
    const list = heard.map(q => ({ ch: q.ch, ok: !!q.ok }));
    let sent = cur.t;
    // 伝言ゲームのとちゅうで さらにこわれたときは、いちばん最初の文とくらべて残す
    // 家宝の伝言も同じ
    if (acc < 0.999 && (cur.heir || (cur.relay && chain))) { sent = cur.heir ? cur.o : chain.o; grade(Array.from(sent), list); }
    log.push({ id: st.id, f: cur.f, who: st.name, sent: sent, heard: list, acc: acc, reply: reply });
  }
  function finishMsg() {
    const g = grade(), acc = g.acc;
    const said = heard.map(q => q.ch).join('') || '……';
    const fill = s => s.replace('{h}', said);
    // fx は、届いた声を読み終わってから起こること
    let label, reply, fx;
    if (acc >= 0.999) { label = '完ぺき！'; reply = cur.relay && chain ? pick(RELAY_GOOD).split('{h}').join(said).split('{o}').join(cut(chain.o, 10)) : cur.good; fx = () => { mood = 1; heal(12 + mods.heal); score += 300; Snd.jingle(2); burst(Q.x, Q.y - 40, '#ffd23f', 34); }; }
    else if (acc >= 0.75) { label = 'だいたい伝わった'; reply = fill(pickSay(st.mid)); fx = () => { mood = 1; heal(3); Snd.jingle(1); }; }
    else if (acc >= 0.45) { label = 'あやしい…'; reply = fill(pickSay(st.mid)); fx = () => { mood = 2; hurt(10, 'word'); Snd.jingle(0); }; }
    else { label = '伝わってない！'; reply = fill(pickSay(st.bad)); fx = () => { mood = 2; hurt(20, 'word'); shake = 8; Snd.jingle(0); }; }
    if (gentle() && mi === 0 && acc >= 0.75) { // 練習の1件は、大きく祝う
      const base = fx;
      label = acc < 0.999 ? 'はじめて 伝わった！？' : 'はじめて 伝わった！';
      // こわれても失敗ではなく、それが面白い所だと知らせる
      fx = () => { base(); Snd.combo(); flash = 0.1; if (acc < 0.999) pop(W / 2, bonusY(), 'こわれても 話はつづく！', '#ffe45c', 20); for (let i = 0; i < 3; i++) burst(rnd(70, 330), H * rnd(0.25, 0.42), pick(['#ff6b57', '#ffd23f', '#8ee6a0', '#4d8df0']), 18); };
    }
    streak = acc >= 0.999 ? streak + 1 : 0;
    if (streak > 1) {
      const base = fx, n = streak, add = Math.min(5, n - 1) * 200;
      label = n + '回つづけて 完ぺき！';
      fx = () => { base(); score += add; pop(W / 2, bonusY(), 'れんぞく +' + add, '#8ef0b4', 22); };
    }
    if (acc >= 0.999 && heard.every(q => q.gold)) {
      const base = fx;
      label = '黄金の伝言！';
      fx = () => { base(); score += 500; Snd.combo(); flash = 0.15; for (let i = 0; i < 3; i++) burst(rnd(60, 340), H * rnd(0.3, 0.6), '#ffd23f', 22); pop(W / 2, bonusY(), '全部 金文字 +500', '#ffe45c', 24); };
    }
    let ear = null, mis = null; // 返事につかった空耳／相手が思いこんだ 別の伝言
    if (!heard.length) reply = SILENT[st.id] || '……いたずら電話？';
    else if (acc < 0.999) {
      const odd = heard.filter(q => q.junk && !q.ok && JUNK_REPLY[q.ch])[0];
      const clean = !heard.some(q => q.junk), less = chars.length - heard.length;
      // ちがうヘンな文字が2つ以上まざると、とくべつな返事になる
      const two = heard.filter(q => q.junk && !q.ok && JUNK_NOTE[q.ch]).map(q => q.ch).filter((ch, i, a) => a.indexOf(ch) === i);
      const own = heard.filter(q => q.junk && !q.ok && JUNK_SP[st.id + '/' + q.ch])[0]; // この相手だけの返事
      // はじめての回は、ヘンな文字が届いたら その文字への返事を先にする
      const near = novice() && odd ? null : soraOf(heard, cur.t);
      // さっきの伝言も こわれていたら、くらべられる（はじめての回は、ヘンな文字への返事が先）
      const was = log[log.length - 1], before = was && was.id === st.id && was.acc < 0.999 && was.heard.length > 1 ? textOf(was) : '';
      // ひどくこわれたときは、別の伝言だと思いこむことがある（家宝の伝言には、とくべつな返事があるので使わない）
      const wrong = acc < 0.65 && heard.length > 2 && !cur.heir && !(novice() && odd) && Math.random() < 0.45 ? mishear() : null;
      if (own && Math.random() < (wrong ? 0.5 : 0.85)) { const k = st.id + '/' + own.ch; reply = pickSay([JUNK_SP[k]].concat(JUNK_SP2[k] || [])); }
      else if (wrong) {
        const base = fx;
        mis = wrong; reply = pickSay(MISHEAR[st.id]).split('{w}').join(wrong.t).split('{r}').join(wrong.good);
        fx = () => { base(); pop(W / 2, bonusY(), '勘ちがいされた！', '#ffc27a', 22); };
      }
      else if (before && before !== said && AGAIN[st.id] && !(novice() && odd) && Math.random() < 0.4) reply = pickSay(AGAIN[st.id]).split('{p}').join(cut(before, 9)).split('{h}').join(cut(said, 12));
      else if (near && Math.random() < 0.85) { ear = near; reply = pickSay(SORA_SAY[st.id]).split('{w}').join(near.w).split('{r}').join(SORA[near.w]); }
      else if (two.length > 1 && Math.random() < 0.8) reply = pickSay(JUNK2_REPLY).split('{a}').join(two[0]).split('{b}').join(two[1]);
      else if (odd && (novice() || Math.random() < 0.6)) reply = pickSay(JUNK_REPLY[odd.ch]);
      else if (clean && less === 0 && Math.random() < 0.55) reply = fill(pickSay(SHUFFLE_REPLY[st.id]));
      else if (clean && less > 0 && Math.random() < 0.5) reply = fill(pickSay(LOST_REPLY[st.id])).replace('{n}', less);
    }
    if (cur.heir && heard.length) { // 家宝の伝言を、次の代へつないだ
      const base = fx, n = cur.n, add = Math.min(10, n) * 100;
      if (acc >= 0.999 || (!ear && Math.random() < 0.75)) reply = pick(acc >= 0.999 ? HEIR_GOOD : HEIR_ODD).split('{h}').join(cut(said, 12)).split('{o}').join(cut(cur.o, 12)).split('{n}').join(n);
      fx = () => { base(); score += add; pop(W / 2, bonusY(), n + '代 つづいた！ +' + add, '#ffdf6b', 24); };
    }
    if (ear) { // こわれた言葉が 別の言葉になったら、すこし得をする
      const base = fx;
      fx = () => { base(); score += 100; heal(4); Snd.rescue(); pop(W / 2, bonusY(), '空耳「' + ear.w + '」 +100', '#ffc27a', 22); };
    }
    reply = trimSay(reply);
    addLog(acc, reply);
    if (lastCall()) leaveWill();
    // 1文字ずつ読む時刻。こわれた所では、すこし間をおく
    const at = []; let rd = 0.35;
    heard.forEach(q => { if (!q.ok) rd += 0.08; at.push(rd); rd += q.ok ? 0.15 : 0.24; });
    judge = { label: label, reply: reply, acc: acc, said: 0, read: 0, open: false, openT: 0, at: at, end: rd + 0.35, fx: fx, got: g.got, ear: ear, pts: Math.round(g.hit * 50 * (0.5 + acc / 2)) }; // pts は、採点のときに入る点
    // 返事の中の こわれた言葉を赤くして、どこにツッコんでいるかを ひと目で分かるようにする
    judge.hot = acc >= 0.999 ? [] : hotMarks(reply, (heard.length > 1 ? [said] : []).concat(ear ? [ear.w] : [], mis ? [mis.t] : [], heard.filter(q => q.junk && !q.ok && JUNK_NOTE[q.ch] && (q.ch === 'ゑ' || q.ch > '一')).map(q => q.ch)));
    mood = 0; reactT = 0; nap = false; gust = 0; hold = false; hintY = 0; coins = [];
    pops.forEach(p => { p.t = Math.max(p.t, p.life - (p.key === '#連！' ? 0.35 : 0.6)); }); // 読み上げる顔に重ならないよう、早めに消す
    pests.forEach(fling); bolts = [];
    // のこったヘンな文字は、近いほうの外へ飛ばす（まっすぐ落とすと、返事の札のうしろから はみ出して見える）
    junks.forEach(q => { q.flung = true; q.vx = (q.x < W / 2 ? -1 : 1) * 300; q.vy = -200; });
    letters.forEach(l => burst(l.x, l.y, '#c38bea', 9)); letters = [];
    state = 'reply'; stT = 0;
  }
  // 読み上げが終わり、採点と返事を見せる
  function reveal() {
    if (judge.open) return;
    judge.open = true; judge.read = heard.length; judge.openT = stT; judge.fx(); score += judge.pts;
    if (judge.acc >= 0.999) stats.perfect++; // 採点のときに数える（先に数えると、読み上げの前に「お題 達成！」と出て、結果が分かってしまう）
    if (gentle()) en = Math.max(en, 30); // はじめての回の1人目では、縁は切れない
  }
  function afterReply() {
    if (en <= 0) { snap(); return; }
    mi++;
    if (mi >= msgs.length) startGift();
    else if (mode === 'main' && si === route.length - 1) openLast();
    else startMsg();
  }
  // いちばん最後の伝言は、3つの中から自分でえらぶ
  function openLast() {
    state = 'pick'; pickAt = performance.now(); parts = []; pops = []; waves = []; drag = null;
    $('pickHead').textContent = 'さいごの伝言';
    $('pickSub').textContent = '来世の自分に、なにを伝える？';
    const box = $('cards'); box.textContent = '';
    // 前の人生の伝言が こわれずに残っているときは、同じ言葉のふつうの札を ならべない
    const said = cur.t, rest = shuffle(st.msgs.filter(m => m.t !== said && !(rec.will && m.t === rec.will.h))), three = [];
    // なるべく ちがう姿の来世をならべる
    rest.forEach(m => { if (three.length < 3 && !three.some(q => q.f === m.f)) three.push(m); });
    // 前の人生から残った伝言は、こわれたまま もう一度えらべる。何代つづくかの伝言ゲームになる
    const u = rec.will, len = u ? Array.from(u.h).length : 0;
    if (len > 2 && len < 13) { three.length = Math.min(2, three.length); three.unshift({ t: u.h, o: u.o, n: u.n + 1, f: u.f, heir: true, good: '' }); }
    three.forEach(m => {
      const b = el('button', m.heir ? 'card hot' : 'card'), ic = el('canvas'), tx = el('div'); b.type = 'button';
      ic.width = ic.height = 132; partnerIcon(ic, 'next', 1, 0, m.f);
      tx.appendChild(el('b', '', '「' + m.t + '」'));
      tx.appendChild(el('span', '', m.heir ? '前世からの伝言' + (m.o === m.t ? '' : '。もとは「' + m.o + '」') : Array.from(m.t).length + '文字'));
      if (m.heir) tx.appendChild(el('div', 'fuse', 'えらぶと ' + m.n + '代目。ほかだと とだえる'));
      b.appendChild(ic); b.appendChild(tx);
      b.addEventListener('click', () => {
        if (state !== 'pick' || performance.now() - pickAt < 550) return;
        if (!m.heir) { rec.recent = rec.recent.filter(q => q !== m.t); rec.recent.push(m.t); }
        msgs[mi] = m; Snd.rescue(); show(null); startMsg();
      });
      box.appendChild(b);
    });
    show('ovPick'); fit('ovPick');
  }
  function startGift() {
    clearField();
    const all = st.gifts.map((g, i) => ({ id: st.id + i, name: g[0], desc: g[1] }));
    const fresh = all.filter(g => !rec.gifts[g.id]);
    const g = pick(fresh.length ? fresh : all);
    gift = { id: g.id, name: g.name, desc: g.desc, ch: Array.from(g.name), got: [], at: [], out: 0, full: false, isNew: false };
    Q.next = null; Q.land = 0; Q.jt = Math.max(Q.jt, 2); // 返事のあいだに決まった着地点は すてる（予告が短いまま とびうつらないように）
    hist = []; // 返事のあいだに下がったコップの動きを、「昨日の自分」がまねしないように
    state = 'gift'; stT = 0; emitT = 0.9; mood = 1; Snd.gift();
  }
  function endGift() {
    const n = gift.got.filter(Boolean).length;
    gift.full = n === gift.ch.length; gift.n = n;
    letters.forEach(l => burst(l.x, l.y, '#ffb3c6', 7)); letters = []; // もう すくえない文字は、はじけて消える
    if (gift.full) {
      gift.isNew = !rec.gifts[gift.id]; rec.gifts[gift.id] = 1; if (gift.isNew) save();
      gotGifts.push(gift.name); score += 200; stats.gift++; heal(4 + mods.pack); Snd.jingle(2); burst(200, H * 0.4, '#ffd23f', 40);
    } else { Snd.jingle(n ? 1 : 0); mood = n ? 0 : 2; }
    state = 'giftend'; stT = 0; hintY = 0; // もう出ていない案内の札を、とび出す言葉が よけないように
  }
  function nextStage() {
    if (mode === 'call') { endGame(true); return; }
    if (mode === 'endless') { if (si % 2 === 1) openPick(); else startStage(si + 1); return; }
    if (si < route.length - 1) openPick(); else startEnding();
  }
  function startEnding() {
    // 伝わり度で文が変わる。糸の上は、いちばんこわれた伝言が走る
    const avg = log.length ? log.reduce((s, l) => s + l.acc, 0) / log.length : 0;
    const odd = worst(log);
    state = 'ending'; stT = 0; parts = []; pops = [];
    // 出会った相手が、聞いた伝言を1人ずつ口にする。こわれたものが先、なければ正しく届いたもの
    const says = route.map(id => {
      const own = log.filter(l => l.id === id && l.heard.length), l = worst(own) || own[own.length - 1];
      return l ? { t: cut(textOf(l), 15), ok: l.acc >= 0.999 } : null;
    });
    judge = { n: 0, says: says, text: ENDINGS.filter(q => avg >= q[0])[0] || ENDINGS[0], run: odd ? odd.heard.slice(0, 9) : Array.from('らいせまで').map(ch => ({ ch: ch, ok: true })) };
    if (cur.heir && rec.will) judge.text = [0, judge.text[1], cur.n + '代目の伝言は、また 次の来世へ。'];
    // そのあと、いちばんこわれた伝言を みんなで歌う。t0 は歌い始め、fin は歌い終わって題の字が出る時刻
    const src = odd || log.filter(l => l.heard.length).pop();
    const list = (src ? src.heard : judge.run).slice(0, 14).map(q => ({ ch: q.ch, ok: q.ok }));
    const beat = list.length > 10 ? 0.27 : 0.33, t0 = 0.2 + (route.length + 1) * END_STEP + 0.5;
    hitSong = '「' + cut(list.map(q => q.ch).join(''), 8) + pick(SONGS) + '」';
    judge.song = { list: list, beat: beat, t0: t0, n: 0, at: -9, who: 0 };
    judge.fin = t0 + list.length * beat + 0.9; judge.done = false;
    letters = []; waves = []; setBg('next');
  }
  let hitSong = ''; // エンディングで歌った曲の名前
  const MELODY = [2, 2, 3, 2, 4, 4, 3, 1, 2, 3, 4, 5, 4, 2]; // 音階の番号。さいごの1文字は、いつも主音（4番）でしめる
  // 1文字ぶん歌う。1人ずつ順番に歌い、さいごの2文字は全員で合わせる
  function singNote(s) {
    const i = s.n++, ch = s.list[i].ch, left = s.list.length - s.n, all = left < 2 && s.list.length > 3, f = st.scale[left ? MELODY[i % MELODY.length] : 4], dur = s.beat * (left ? 1 : 2.6);
    s.at = time; s.who = all ? -1 : i % route.length;
    route.forEach((id, j) => { if (all || j === s.who) Snd.sing(ch, STAGES[id].partner, f, dur, all ? 0.2 : 0.36); });
    if (all) Snd.sing(ch, '', f, dur, 0.2);
    Snd.tone(st.scale[left ? (i % 2 ? 2 : 0) : 0] / 2, 0.3, 'triangle', 0.11);
    if (i % 2 || !left) Snd.noise(0.05, 0.06, 5200, 'highpass'); // 手びょうし
    const p = endPos(i % route.length);
    if (!s.list[i].ok) junkFx(ch, p.x, p.y - 10, 0.6);
    pop(p.x + (p.x < 200 ? 34 : -34), p.y - 58, '♪♫♬'.charAt(i % 3), pick(['#ff6b57', '#ffd23f', '#8ef0b4', '#9be7ff']), 24);
    if (!left) for (let k = 0; k < 3; k++) burst(rnd(70, 330), H * rnd(0.3, 0.6), pick(['#ff6b57', '#ffd23f', '#4d8df0', '#8ee6a0']), 12);
  }
  // 連打のたびに、切れた糸のはしが近づく。そろうと通話のつづきから再開
  function tieTap() {
    if (!tie || stT < 0.3) return;
    tie.n++; tie.hop = 1; shake = Math.max(shake, 2.5); buzz(12);
    Snd.tone(300 * Math.pow(1.09, tie.n), 0.14, 'triangle', 0.14);
    if (tie.n < TIE_N) return;
    const q = tie; tie = null; knot = true; en = 40; mood = 0; overT = 0;
    if (q.logged) log.pop();
    Snd.combo(); flash = 0.15; burst(W / 2, H * 0.5, '#ff4d6d', 30);
    pop(W / 2, H * 0.6, '結び直した！', '#ffe45c', 32, true);
    if (!q.live) { state = 'reply'; afterReply(); pickAt += 600; return; } // 連打のいきおいで えらんでしまわないように
    state = 'play'; stT = callLen + 0.3; callT = 0; emitT = 0.8; easeT = 0.9;
    // 連打のいきおいで糸をはじいて、つないだばかりの文字を落とさないようにする（ゆっくり動くあいだなので、約1秒）
    pluckCd = 0.42;
    // 仕掛けとじゃま者も、いったん仕切り直す
    napT = Math.max(napT, 2.4); windT = 0; gust = 0; boltT = Math.max(boltT, 1.6); pestT = Math.max(pestT, 1.8);
    pests.forEach(fling);
    letters.forEach(l => { l.free = Math.max(l.free, 0.2); });
    P.y = clamp(Q.y + Math.sqrt(Math.max(100, L * L - Math.pow(P.x - Q.x, 2))), H * 0.52, maxY());
  }
  function drawTie() {
    // 札は足もとに出す。まん中に出すと、切れた糸のはしが近づくようすが隠れてしまう
    const y = H - 58, k = 1 + tie.hop * 0.06;
    c.save(); c.translate(W / 2, y); c.scale(k, k);
    Art.rr(c, -160, -48, 320, 96, 18); c.fillStyle = 'rgba(42,33,64,.93)'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = '#ff4d6d'; c.stroke();
    Art.text(c, '連打で 結び直せ！', 0, -26, 23 +Math.sin(time * 14) * 1.2, '#ffe45c');
    // 結び目が1つずつうまる
    for (let i = 0; i < TIE_N; i++) Art.el(c, (i - (TIE_N - 1) / 2) * 28, 5, 9.5, 9.5, i < tie.n ? '#ff4d6d' : '#5d5280', 2.6);
    const f = clamp(1 - stT / TIE_T, 0, 1);
    Art.rr(c, -130, 24, 260, 11, 5.5); c.fillStyle = '#5d5280'; c.fill();
    if (f > 0.03) { Art.rr(c, -130, 24, 260 * f, 11, 5.5); c.fillStyle = f < 0.35 ? '#ff6b57' : '#8ef0b4'; c.fill(); }
    c.restore();
  }
  function snap() {
    tie = tieUsed ? null : { n: 0, hop: 0, live: state === 'play', logged: state === 'play' && sent > 0 };
    tieUsed = true; coins = []; hintY = 0;
    // とちゅうで切れた通話も、記録に残す
    if (state === 'play' && sent > 0) { const g = grade(); addLog(g.acc, null); }
    state = 'snap'; stT = 0; nap = false; shake = 14; mood = 2; bolts = []; Snd.snap(); buzz(120);
    const p = strPt(0.5); burst(p.x, p.y, ownCol(), 30);
    letters.forEach(l => { if (l.state === 'on') { const q = strPt(l.s); l.state = 'fall'; l.x = q.x; l.y = q.y; l.vx = rnd(-90, 90); l.vy = -60; } else if (l.state === 'ride') { l.state = 'fall'; l.vx = 0; l.vy = 0; } l.free = -9; });
  }
  function openPick() {
    state = 'pick'; pickAt = performance.now(); parts = []; pops = []; waves = []; drag = null;
    startPickCards();
    show('ovPick'); fit('ovPick');
  }
  // この糸を足すと合体できるか
  function fuseWith(id) {
    const has = k => threads.some(q => q.id === k);
    return COMBOS.filter(q => (q.a === id && has(q.b)) || (q.b === id && has(q.a)))[0] || null;
  }
  function startPickCards() {
    const nextName = mode === 'endless' ? '次の担当者' : STAGES[route[si + 1]].name;
    $('pickHead').textContent = mode === 'call' ? '「' + nextName + '」へ' : '次は「' + nextName + '」';
    // なれた人には、次の相手のクセを先に見せる。相手に合わせて糸をえらべる
    $('pickSub').textContent = novice() || mode === 'endless' ? 'よりあわせる糸を1本えらぶ。ずっと効く' : STAGES[route[si + 1]].hint;
    const box = $('cards'); box.textContent = '';
    // 合体できる糸があれば、だいたい1本はまぜる
    // はじめての回は、効き目の分かりやすい糸だけにする
    const all = shuffle(novice() ? THREADS.filter(q => ['wool', 'fish', 'natto', 'red', 'gum'].indexOf(q.id) >= 0) : THREADS), fuse = Math.random() < 0.75 ? all.filter(q => !threads.some(h => h.id === q.id) && fuseWith(q.id))[0] : null;
    const three = fuse ? shuffle([fuse].concat(all.filter(q => q !== fuse).slice(0, 2))) : all.slice(0, 3);
    three.forEach(th => {
      const b = el('button', 'card'); b.type = 'button';
      const sp = el('div', 'spool');
      sp.style.background = 'repeating-linear-gradient(8deg,' + th.col + ' 0 .22em,rgba(42,33,64,.35) .22em .28em)';
      const have = threads.filter(q => q.id === th.id).length;
      const tx = el('div'); tx.appendChild(el('b', '', th.name + (have ? '（' + (have + 1) + '本目）' : ''))); tx.appendChild(el('span', '', th.desc));
      const co = have ? null : fuseWith(th.id);
      if (co) { b.classList.add('hot'); tx.appendChild(el('div', 'fuse', '合体「' + co.name + '」：' + co.desc)); }
      b.appendChild(sp); b.appendChild(tx);
      b.addEventListener('click', () => {
        if (state !== 'pick' || performance.now() - pickAt < 550) return;
        th.up(mods, { heal: heal }); threads.push(th); Snd.rescue(); note = '';
        if (co) { co.up(mods); score += 200; Snd.combo(); note = '合体！「' + co.name + '」'; fused.push(co.name); rec.fuse[co.name] = 1; save(); }
        startStage(si + 1);
      });
      box.appendChild(b);
    });
  }
  function heardInto(box, list) {
    if (!list.length) box.appendChild(document.createTextNode('（無言）'));
    list.forEach(q => box.appendChild(el('span', q.ok ? '' : 'ng', q.ch)));
  }
  // 遊びかたから、来世の姿を決める。いまと同じ姿にはならない
  function nextSoul(win, avg) {
    const s = stats, spoke = log.some(l => l.heard.length);
    const pt = {
      daikon: 1.3, hito: win ? 1.4 : 0.5, todai: win && avg >= 0.95 ? 6 : 0,
      onara: s.he ? 3 + s.he : 0, mochi: s.mochi ? 3 + s.mochi : 0, ishi: spoke ? 0.4 : 7,
      radio: s.junk * 0.55, kingyo: s.rescue * 0.35, taiko: s.fling * 0.35, kinkan: s.gold * 0.09,
      posuto: s.miss * 0.8, bane: s.creak * 0.35, konbu: s.slack * 0.35,
      senbei: s.eaten * 0.6, hiraishin: s.zap * 1.3, furoshiki: s.gift > 1 ? Math.min(4.5, s.gift * 1.1) : 0,
      musubi: s.zen > 1 ? Math.min(6, s.zen * 1.1) : 0,
      makura: s.nap * 0.9, tako: Math.min(5, s.wind * 0.8)
    };
    let top = 'daikon', max = -1;
    Object.keys(pt).forEach(k => {
      if (k === soul || pt[k] <= 0) return;
      const v = pt[k] + Math.random() * 1.2 + (rec.souls[k] ? 0 : 1);
      if (v > max) { max = v; top = k; }
    });
    return top;
  }
  // こわれかたで、迷伝言に賞をつける（ずかんの古い記録にも使えるよう、文字だけで決める）
  function prize(l) {
    const h = l.heard.map(q => q.ch), n = Array.from(l.sent), clean = l.heard.every(q => q.ok);
    const odd = l.heard.filter(q => !q.ok && JUNK_NOTE[q.ch]).map(q => q.ch), has = s => odd.some(ch => s.indexOf(ch) >= 0);
    if (!h.length) return '無言賞';
    if (odd.length > 2) return '大混線賞';
    if (has('屁')) return 'におい立つ賞';
    if (odd.length > 1) return '具だくさん賞';
    if (has('餅肉芋鮭鍋')) return 'おいしそう賞';
    if (has('虎亀')) return '動物乱入賞';
    if (has('寿')) return 'おめでた賞';
    if (has('雷')) return 'しびれる賞';
    if (odd.length) return 'まぎれこみ賞';
    const ear = soraOf(l.heard, l.sent);
    if (ear) return '空耳・' + ear.w + '賞';
    if (h.length <= n.length * 0.4) return 'ほぼ行方不明賞';
    if (clean) return h.length === n.length - 1 ? 'あと1文字で賞' : '言葉たらず賞';
    if (h.slice().sort().join('') === n.slice().sort().join('')) return '順番まいご賞';
    return '空耳賞';
  }
  function copyResult() {
    const text = ['「来世まで糸電話」' + score + '点',
      best ? '本日の迷伝言【' + prize(best) + '】「' + best.heard.map(q => q.ch).join('') + '」（本当は「' + best.sent + '」）' : '',
      mode === 'main' && hitSong ? '来世のヒット曲は' + hitSong : '',
      mode === 'main' && rec.will && rec.will.n > 1 ? '家宝の伝言「' + rec.will.h + '」は ' + rec.will.n + '代つづいています' : '',
      mode === 'call' ? '「' + STAGES[callId].name + '」との縁の深さ ' + stars(rec.bond[callId] || 0)
        : 'わたしの来世は「' + SOULS[endSoul].name + '」でした'].filter(Boolean).join('\n');
    const done = ok => { $('btnCopy').textContent = ok ? 'コピーした！' : 'コピーできず…'; };
    const old = () => {
      let ok = false;
      try {
        const a = el('textarea'); a.value = text; a.readOnly = true;
        a.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text';
        document.body.appendChild(a); a.select(); a.setSelectionRange(0, text.length); ok = document.execCommand('copy'); a.remove();
      } catch (e) { /* コピーできない端末 */ }
      done(ok);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), old); else old();
    } catch (e) { old(); }
  }
  /* 迷伝言カード：いちばんこわれた伝言を、1枚の絵にする（端末の中だけで作る） */
  function drawCard(l, old) {
    const S = 450, k = 2, cvs = el('canvas'); cvs.width = cvs.height = S * k;
    const q = cvs.getContext('2d'); if (!q) return null;
    const who = STAGES[l.id], me = old || mode === 'call' ? soul : endSoul, odd = l.acc < 0.999;
    q.drawImage(Art.bg(l.id, S, S, k), 0, 0, S * k, S * k);
    q.setTransform(k, 0, 0, k, 0, 0);
    // 糸と、その上を走る届いた文字
    const A = { x: 345, y: 218 }, B = { x: 112, y: 168 }, at = u => ({ x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u + Math.sin(Math.PI * u) * 30 });
    const pts = []; for (let i = 0; i <= 24; i++) { const p = at(i / 24); pts.push([p.x, p.y]); }
    Art.perch(q, who.partner, B.x, B.y, 1, -16, B.y + 14);
    Art.partner(q, who.partner, B.x, B.y, 1, odd ? 2 : 1, l.f);
    Art.line(q, pts, INK, 8); Art.line(q, pts, '#fff6e0', 4);
    if (l.id !== 'moon') Art.cup(q, B.x, B.y, Math.atan2(at(0.9).y - B.y, at(0.9).x - B.x), '#4d8df0'); else Art.el(q, B.x, B.y, 7, 7, '#ffe45c', 3);
    Art.me(q, A.x, A.y, S, 1, 0.7, 1, l.id, false, me);
    Art.cup(q, A.x, A.y, Math.atan2(at(0.1).y - A.y, at(0.1).x - A.x), '#ff6b57');
    const run = l.heard.slice(0, 9);
    run.forEach((h, i) => { const p = at(0.86 - (i + 0.5) / run.length * 0.72); Art.chip(q, h.ch, p.x, p.y, 10.5, h.ok ? 'ok' : 'junk', 0); });
    const head = odd ? '★ ' + (old ? '歴代' : '本日') + 'の迷伝言「' + prize(l) + '」' : '★ 本日の名伝言 ★';
    Art.text(q, head, S / 2, 26, fitSz(head, 23, S - 36), '#ffdf6b', 'center', INK);
    // 相手の返事
    const ls = wrapText(l.reply || '（プツン）', 12), bw = Math.max.apply(null, ls.map(s => Art.wide(q, s, 16.5))) + 26, bh = ls.length * 23 + 18, bx = Math.min(204, S - 12 - bw), by = 52;
    Art.poly(q, [[bx + 5, by + 12], [bx + 5, by + 30], [bx - 22, by + 36]], '#fff', 3);
    Art.rr(q, bx, by, bw, bh, 14); q.fillStyle = '#fff'; q.fill(); q.lineWidth = 3; q.strokeStyle = INK; q.stroke();
    q.fillStyle = '#fff'; q.fillRect(bx - 2, by + 15, 6, 13);
    ls.forEach((s, i) => Art.text(q, s, bx + 13, by + 21 + i * 23, 16.5, INK, 'left'));
    // 届いた文と、本当の文
    Art.rr(q, 16, 300, S - 32, 100, 16); q.fillStyle = '#fff6e0'; q.fill(); q.lineWidth = 3.4; q.strokeStyle = INK; q.stroke();
    const hs = l.heard.length ? l.heard : Array.from('（無言）').map(ch => ({ ch: ch, ok: false }));
    const cs = [{ ch: '「', ok: true }].concat(hs, [{ ch: '」', ok: true }]), w = Math.min(36, (S - 64) / cs.length);
    cs.forEach((h, i) => Art.text(q, h.ch, S / 2 + (i - (cs.length - 1) / 2) * w, 336, w * 0.98, h.ok ? INK : '#e0392d'));
    const e = soraOf(l.heard, l.sent);
    if (e) { const x0 = S / 2 + (e.i + 1 - (cs.length - 1) / 2) * w; Art.line(q, [[x0 - w * 0.4, 336 + w * 0.6], [x0 + (e.w.length - 0.6) * w, 336 + w * 0.6]], '#ff8a2e', 3.4); }
    Art.text(q, odd ? '本当は「' + l.sent + '」' : l.who + 'に ぜんぶ伝わった！', S / 2, 377, 17, '#4a3f63');
    q.fillStyle = INK; q.fillRect(0, 411, S, 39);
    Art.text(q, '来世まで糸電話', 16, 431, 17, '#ffdf6b', 'left');
    Art.text(q, old ? l.who + 'との通話' : mode === 'call' ? '縁の深さ ' + stars(rec.bond[callId] || 0) : '来世は「' + SOULS[me].name + '」' + score + '点', S - 16, 431, 14.5, '#fff', 'right');
    return cvs;
  }
  function openCard(l, old) {
    if (!l) return;
    let url = '';
    cardFile = null;
    try {
      const cvs = drawCard(l, old); if (!cvs) return;
      url = cvs.toDataURL('image/png');
      // 共有には、ボタンを押す前にファイルを作っておく必要がある
      const bin = atob(url.split(',')[1]), a = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      cardFile = new File([a], 'itodenwa.png', { type: 'image/png' });
    } catch (e) { /* 共有できなくても、絵は見せる */ }
    if (!url) return;
    const img = $('cardImg'); img.src = url;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    $('cardHead').textContent = l.acc < 0.999 ? '迷伝言カード' : '名伝言カード';
    $('btnSave').textContent = canShare() ? '共有・保存する' : '画像を保存';
    $('ovCard').classList.remove('hide'); fit('ovCard');
    Snd.gift();
  }
  function canShare() {
    try { return !!(cardFile && navigator.share && navigator.canShare && navigator.canShare({ files: [cardFile] })); } catch (e) { return false; }
  }
  function saveCard() {
    const down = () => {
      try {
        const a = el('a'); a.href = $('cardImg').src; a.download = 'itodenwa.png';
        document.body.appendChild(a); a.click(); a.remove(); $('btnSave').textContent = '保存しました';
      } catch (e) { $('btnSave').textContent = '画像を 長おししてください'; }
    };
    if (!canShare()) { down(); return; }
    try { navigator.share({ files: [cardFile] }).catch(e => { if (!e || e.name !== 'AbortError') down(); }); } catch (e) { down(); }
  }
  // 電話帳の結果。伝わり度が高ければ、縁が1つ深まる
  function bondLook(win, avg) {
    const b0 = rec.bond[callId] || 0, up = win && avg >= BOND_LINE && b0 < BOND_MAX, b = b0 + (up ? 1 : 0), top = b >= BOND_MAX;
    rec.bond[callId] = b;
    $('soulCap').textContent = STAGES[callId].name + 'との 縁の深さ';
    const box = $('soulName'); box.textContent = '';
    for (let i = 0; i < BOND_MAX; i++) box.appendChild(el('i', up && i === b - 1 ? 'new' : '', i < b ? '★' : '☆'));
    $('soulWhy').textContent = top ? (up ? '最高の縁！ ひみつを 教えてくれた' : 'もう 切っても切れない縁')
      : up ? '次の電話は すこし むずかしくなる' : win ? '伝わり度70%以上で 縁が深まる' : '最後まで話して 70%伝われば 深まる';
    $('soulPerk').textContent = top ? SECRET[callId] : '★5になると ひみつを 教えてくれる';
    $('btnRetry').textContent = up && !top ? '次の深さで もう一度かける' : 'もう一度かける';
    return up;
  }
  // 来世が決まる。次の回はこの姿ではじまる
  function soulLook(win, avg) {
    endSoul = nextSoul(win, avg);
    const newSoul = !rec.souls[endSoul];
    rec.soul = endSoul; rec.souls[endSoul] = 1; rec.life++;
    $('soulCap').textContent = 'あなたの来世は…';
    $('soulName').textContent = SOULS[endSoul].name + (newSoul ? '（初）' : '');
    $('soulWhy').textContent = SOULS[endSoul].why;
    $('soulPerk').textContent = 'ちから：' +SOULS[endSoul].perk;
    $('btnRetry').textContent = SOULS[endSoul].name + 'で もう一度かける';
  }
  let gaveUp = false; // たらい回しを、自分でおわりにしたとき
  let cutOff = false; // 縁が切れて終わったか。結果画面のうしろでも、糸は切れたままにする
  const torn = () => state === 'snap' || (state === 'end' && cutOff);
  function endGame(win) {
    if (state === 'end') return;
    state = 'end'; stT = 0; cutOff = !win && !gaveUp; countUp = true; tickN = 0; meiAuto = false; pickAt = performance.now();
    letters = []; pests = []; junks = []; coins = []; // 結果画面のうしろで、落ちかけの文字が宙に止まって見えないようにする
    // たらい回しを とちゅうでやめたときは、雷・糸の波・いねむりも そのまま固まっていた
    bolts = []; waves = []; pops = []; nap = false; hold = false; gust = 0; drag = null;
    const left = win ? Math.round(en) * 20 : 0; // のこった縁は、点になる
    if (win) { score += left; Snd.jingle(2); }
    const endless = mode === 'endless', call = mode === 'call';
    const avg = log.length ? log.reduce((s, l) => s + l.acc, 0) / log.length : 0;
    const old = call ? rec.cb[callId] || 0 : endless ? rec.eb : rec.best, isBest = score > old;
    if (isBest) { if (call) rec.cb[callId] = score; else if (endless) rec.eb = score; else rec.best = score; }
    const opened = mode === 'main' && !rec.open && (win || si >= 2), firstEnd = mode === 'main' && rec.life === 1;
    if (opened) rec.open = true;
    $('ovEnd').classList.toggle('first', firstEnd); // はじめての結果は、迷伝言と来世だけを見せる
    let deeper = false;
    if (call) deeper = bondLook(win, avg); else soulLook(win, avg);
    $('btnCopy').textContent = '結果をコピー';
    $('soulBox').style.animation = 'none'; void $('soulBox').offsetWidth; $('soulBox').style.animation = '';
    Snd.reborn();
    $('endHead').textContent = win && call ? (deeper ? '縁が 深まった！' : 'また かけてね') : win ? '来世まで つながった！' : endless ? 'たらい回し 終了' : '縁が切れました';
    // 縁が切れたときは、いちばんの原因を出す。次にどうすればいいかが分かるように
    // 新しく遊べるようになったものは、つながった回は題の下に、切れた回は（敗因を隠さないよう）下の段に出す
    const news = opened && firstEnd ? '「電話帳」と「たらい回し」がタイトルに出た！'
      : opened ? '伝言ゲーム「たらい回し」がタイトルに出た！'
      : firstEnd ? '会った人にかけられる「電話帳」がふえた！' : '';
    // 縁が切れた回は、お題を達成していても 敗因を先に出す（お題のことは 下の段に出す）
    const stamp = odai && odai.done ? '★ お題 達成！ スタンプ ' + rec.odai + 'こめ' : '';
    $('endSub').textContent = win && news ? news
      : stamp && !cutOff ? stamp
      : win && call ? '「' + st.name + '」と ' + log.length + '件 話しました'
      : win ? 'のこった縁が 点になった！ +' + left : gaveUp ? '受話器を そっと おきました' : HARM[topKey(harm)] || '「' + st.name + '」との通話中にプツン';
    let rank = RANKS[RANKS.length - 1][1];
    for (let i = 0; i < RANKS.length; i++) if (avg >= RANKS[i][0]) { rank = RANKS[i][1]; break; }
    // 切れた回は、来世の自分まで あと何人だったかを見せる（もう1回 かけたくなるように）
    if (!win) rank = call ? 'とちゅうで プツン' : mode === 'main' ? '来世まで あと' + (route.length - si) + '人' : si ? si + '人と つながった' : 'まだ だれとも';
    $('endRank').textContent = '伝わり度 ' + Math.round(avg * 100) + '%「' + rank + '」';
    $('endScore').textContent = '0';
    $('endBest').textContent = isBest ? (old ? '自己ベスト！ +' + (score - old) : '自己ベスト！') : score < old ? 'ベストまで あと' + (old - score) + '点' : 'ベスト ' + old;
    $('endBest').classList.toggle('new', isBest);
    // さいごまで つながった回は、伝言が次の人生に残ることを知らせる
    $('endGift').textContent = !win && news ? news : cutOff && stamp ? stamp : win && mode === 'main' && rec.will ? '「' + cut(rec.will.h, 9) + '」は ' + (rec.will.n > 1 ? rec.will.n + '代つづいて 来世へ' : '来世へ のこります') : gotGifts.length ? 'おみやげ：' + gotGifts.slice(-2).join('・') + (gotGifts.length > 2 ? ' ほか' : '') : 'おみやげ：なし';

    // いちばんおかしかった伝言を大きく見せる
    const mei = $('mei'); mei.textContent = '';
    const odd = log.filter(l => l.heard.length && l.acc < 0.999).sort((a, b) => (a.reply ? 0 : 1) - (b.reply ? 0 : 1) || a.acc - b.acc)[0];
    mei.style.display = log.length ? '' : 'none';
    best = odd || null;
    cardLog = odd || log.filter(l => l.heard.length)[0] || null;
    $('btnCard').classList.toggle('hide', !cardLog);
    if (odd) {
      rec.mei.unshift({ w: odd.who, s: odd.sent, h: odd.heard.map(q => q.ch).join(''), r: odd.reply || '（プツン）', i: odd.id, f: odd.f || '', k: odd.heard.map(q => (q.ok ? '1' : '0')).join('') });
      if (rec.mei.length > 20) rec.mei.length = 20;
    }
    save();
    if (odd) {
      mei.appendChild(el('p', 'cap', '本日の迷伝言「' + prize(odd) + '」' + (hitSong ? '♪タップで歌う' : '♪もう一度きく')));
      const t = el('p', 'txt'); t.appendChild(document.createTextNode('「')); heardInto(t, odd.heard); t.appendChild(document.createTextNode('」')); mei.appendChild(t);
      const e = soraOf(odd.heard, odd.sent); // 空耳になった所に線を引く
      if (e) Array.from(t.children).slice(e.i, e.i + e.w.length).forEach(s => s.classList.add('ear'));
      mei.appendChild(el('p', 're', odd.reply ? odd.who + '＜ ' + odd.reply : odd.who + '＜（プツン）'));
    } else if (log.length) {
      mei.appendChild(el('p', 'cap', '★ 本日の迷伝言 ★'));
      mei.appendChild(el('p', 're', log.some(l => l.heard.length) ? 'なし。ちゃんと伝わりすぎです' : 'なし。だまっていました'));
    }
    const box = $('logs'); box.textContent = '';
    if (!log.length) box.appendChild(el('div', 'log', 'まだ何も伝えていない'));
    log.forEach(l => {
      const d = el('div', 'log');
      d.appendChild(el('div', 's', l.who + 'へ「' + l.sent + '」'));
      const h = el('div', 'h', '→ '); heardInto(h, l.heard);
      d.appendChild(h); box.appendChild(d);
    });
    $('logCap').textContent = '通話記録 ' + log.length + '件';
    show('ovEnd'); fit('ovEnd');
    box.scrollTop = 0; logsLook();
    $('logCap').textContent = '通話記録 ' + log.length + '件' + (box.classList.contains('more') ? '（指で上下に動かせます）' : '');
  }
  // 迷伝言を、相手の声でもう一度読み上げる
  let meiEnd = -9999;
  // sung なら、読むかわりに エンディングのふしで歌う
  function speak(l, sung) {
    if (performance.now() < meiEnd) return false;
    const n = l.heard.length, gap = sung ? 0.3 : 0.16, who = STAGES[l.id].partner, sc = STAGES.next.scale;
    meiEnd = performance.now() + n * gap * 1000 + (sung ? 700 : 300); Snd.init();
    l.heard.forEach((q, i) => {
      const at = 0.05 + i * gap, end = i === n - 1;
      if (!sung) { Snd.say(q.ch, who, at); if (!q.ok) junkSnd(q.ch, at + 0.1); return; }
      Snd.sing(q.ch, who, sc[end ? 4 : MELODY[i % MELODY.length]], end ? 0.7 : gap, 0.4, at);
      Snd.tone(sc[i % 2 && !end ? 2 : 0] / 2, 0.3, 'triangle', 0.1, 0, at);
    });
    return true;
  }
  // 最後まで つながった回は、タップすると歌ってくれる（はじめの自動の1回は、ふつうに読む）
  function playMei(tapped) {
    const sung = tapped === true && !!hitSong, gap = sung ? 0.3 : 0.16;
    if (state !== 'end' || !best || !speak(best, sung)) return;
    $('mei').querySelectorAll('.txt span').forEach((s, i) => { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = 'hop .32s ' + (0.05 + i * gap) + 's'; });
  }
  // 記録に続きがあるあいだは、下のはしをぼかす
  function logsLook() {
    const b = $('logs');
    b.classList.toggle('more', b.scrollTop + b.clientHeight < b.scrollHeight - 4);
  }
  function titleLook() {
    $('best').textContent = rec.best ? 'ベスト ' + rec.best + '点' + (rec.eb ? '／たらい回し ' + rec.eb + '点' : '') + (rec.odai ? '／お題★' + rec.odai : '') : '全4人・約3分（相手は毎回かわる）';
    $('life').textContent = SOULS[rec.soul] ? rec.life + '回目の人生：' + SOULS[rec.soul].name + '（' + SOULS[rec.soul].perk + '）' : '';
    const n = o => Object.keys(o).length;
    $('btnBook').textContent = 'ずかん ' + (n(rec.gifts) + n(rec.souls) + n(rec.fuse) + n(rec.junk)) + '/' + (GIFT_ALL + n(SOULS) + COMBOS.length + JUNK_ALL);
    $('btnEndless').textContent = 'たらい回し';
    $('btnEndless').classList.toggle('hide', !rec.open);
    // はじめての人には「もしもし する」だけを見せる（とちゅうで やめて もどったときも同じ。結果まで見たら ふえる）
    const fresh = rec.life < 2 || !n(rec.met);
    $('btnTel').classList.toggle('hide', fresh); $('btnBook').classList.toggle('hide', fresh);
  }
  // 電話帳：会ったことのある相手を1人えらんでかける
  function openTel() {
    const box = $('tel'); box.textContent = '';
    let sum = 0;
    Object.keys(STAGES).forEach(k => {
      const has = !!rec.met[k], b = rec.bond[k] || 0, s = STAGES[k], d = el('div', has ? 'bk' : 'bk no'), t = el('div');
      sum += b;
      if (!has) {
        d.appendChild(el('div', 'ic', '？'));
        t.appendChild(el('b', '', '？？？')); t.appendChild(el('span', '', k === 'robo' ? '「たらい回し」の どこかにいる' : 'まだ 縁がない'));
        d.appendChild(t); box.appendChild(d);
        return;
      }
      const q = el('canvas'); q.width = q.height = 132; partnerIcon(q, k, 1, b >= BOND_MAX ? 1 : 0); d.appendChild(q);
      const got = s.gifts.filter((g, i) => rec.gifts[k + i]).length;
      t.appendChild(el('b', '', s.name)); t.appendChild(el('span', 'star', stars(b)));
      t.appendChild(b >= BOND_MAX ? el('span', 'sec', SECRET[k]) : el('span', '', 'おみやげ ' + got + '/' + s.gifts.length + (rec.cb[k] ? '・' + rec.cb[k] + '点' : '')));
      const go = el('button', 'sub call', 'かける'); go.type = 'button';
      go.addEventListener('click', () => { if (state === 'title' && bookOpen && ready(300)) begin('call', k); });
      d.appendChild(t); d.appendChild(go); box.appendChild(d);
    });
    $('telSub').textContent = '伝わり度70%以上で 縁が深まる ★' + sum + '/' + Object.keys(STAGES).length * BOND_MAX;
    bookOpen = true; pickAt = performance.now(); show('ovTel'); box.scrollTop = 0;
  }
  function toTitle() {
    mode = 'main'; route = ['town']; si = 0; mi = 0; st = setup('town', 0); cur = st.msgs[0];
    clearField(); ease = 1; parts = []; pops = []; threads = []; fused = []; mods = freshMods(); gift = null; sent = 0; emitT = 0.4;
    soul = rec.soul; note = ''; knot = false; tie = null;
    state = 'title'; stT = 0; pickAt = performance.now(); setLen();
    setBg(st.id); demoInit();
    Q.x = 200; Q.y = baseY(); P.x = prevX = TITLE_CUP; P.y = Q.y + L; bow = 0; bowV = 0; side = -1;
    titleLook(); show('ovTitle');
    setLen(); P.y = Q.y + L; // パネルが出てから、高さをはかり直す
    bandA = titleA(); bandOut = 0;
  }
  // タイトルに顔を出す相手。まだ会った人が少ないうちは、はじめての回に出る相手を見せる
  function demoInit() {
    const met = Object.keys(rec.met).filter(k => k !== 'town');
    demos = ['town'].concat(shuffle(met.length > 2 ? met : ['shrine', 'sea', 'cloud'])); demoN = 0; demoT = 0; demoSay = 0;
  }
  function demoNext() {
    demoN++; demoT = 0; demoSay = 0;
    st = setup(demos[demoN % demos.length], 0); cur = st.msgs[0];
    clearField(); hist = []; sent = 0; emitT = 0.7;
    Q.tx = 200; Q.jt = 2; Q.up = 0; Q.next = null; Q.land = 0; Q.was = null;
    setBg(st.id);
  }
  const TABS = [['tabGift', 'gift'], ['tabSoul', 'soul'], ['tabFuse', 'fuse'], ['tabMei', 'mei'], ['tabJunk', 'junk']];
  // ずかんの記録を、通話の記録の形にもどす（古い記録には相手の印がないので、名前からさがす）
  function meiLog(m) {
    const id = m.i || Object.keys(STAGES).filter(k => STAGES[k].name === m.w)[0] || 'town';
    return { id: id, f: m.f, who: m.w, sent: m.s, reply: m.r, acc: 0, heard: Array.from(m.h).map((ch, i) => ({ ch: ch, ok: m.k ? m.k.charAt(i) === '1' : m.s.indexOf(ch) >= 0 })) };
  }
  function openBook(tab) {
    bookTab = tab || bookTab;
    const box = $('book'); box.textContent = '';
    TABS.forEach(q => $(q[0]).classList.toggle('on', q[1] === bookTab));
    bookOpen = true; show('ovBook'); box.scrollTop = 0;
    if (bookTab === 'soul') {
      Object.keys(SOULS).forEach(k => {
        const has = !!rec.souls[k], d = el('div', has ? 'bk' : 'bk no'), s = SOULS[k];
        if (has) { const q = el('canvas'); q.width = q.height = 120; soulIcon(q, k, 1); d.appendChild(q); } else d.appendChild(el('div', 'ic', '？'));
        const t = el('div'); t.appendChild(el('b', '', (has ? s.name : '？？？') + (k === rec.soul ? '（いまの姿）' : '')));
        t.appendChild(el('span', '', s.why)); if (has) t.appendChild(el('span', '', 'ちから：' + s.perk));
        d.appendChild(t); box.appendChild(d);
      });
      $('bookSub').textContent = '来世は、遊びかたで決まる ' + Object.keys(rec.souls).length + '/' + Object.keys(SOULS).length;
      return;
    }
    if (bookTab === 'fuse') {
      const th = id => THREADS.filter(q => q.id === id)[0];
      COMBOS.forEach(q => {
        const has = !!rec.fuse[q.name], a = th(q.a), b = th(q.b), d = el('div', has ? 'bk' : 'bk no'), ic = el('div', 'ic', has ? '' : '？');
        if (has) ic.style.background = 'repeating-linear-gradient(45deg,' + a.col + ' 0 .35em,' + b.col + ' .35em .7em)';
        const t = el('div'); t.appendChild(el('b', '', has ? q.name : '？？？'));
        t.appendChild(el('span', '', a.name + ' ＋ ' + (has ? b.name : '？？？'))); if (has) t.appendChild(el('span', '', q.desc));
        d.appendChild(ic); d.appendChild(t); box.appendChild(d);
      });
      $('bookSub').textContent = '2本そろうと合体する糸 ' + Object.keys(rec.fuse).length + '/' + COMBOS.length;
      return;
    }
    if (bookTab === 'mei') {
      if (rec.will) { // いま受けついでいる、家宝の伝言
        const u = rec.will, d = el('div', 'bk'), t = el('div', 'grow'), bs = el('div', 'mb'), hear = el('button', 'sub', 'きく'); hear.type = 'button';
        t.appendChild(el('b', 'q', '「' + u.h + '」')); t.appendChild(el('span', '', 'もとは「' + u.o + '」')); t.appendChild(el('span', 'pz', '★ 家宝の伝言・' + u.n + '代つづく'));
        hear.addEventListener('click', () => speak({ id: 'next', heard: willRun() }));
        bs.appendChild(hear); d.appendChild(t); d.appendChild(bs); box.appendChild(d);
      } else if (!rec.mei.length) box.appendChild(el('div', 'empty', 'まだありません。電話をかけて 言葉をこわしてきてください'));
      rec.mei.forEach(m => {
        const d = el('div', 'bk'), t = el('div', 'grow'), bs = el('div', 'mb'), l = meiLog(m);
        t.appendChild(el('b', 'q', '「' + m.h + '」')); t.appendChild(el('span', '', '本当は「' + m.s + '」'));
        t.appendChild(el('span', '', m.w + '＜ ' + m.r)); t.appendChild(el('span', 'pz', '★ ' + prize(l)));
        const hear = el('button', 'sub', 'きく'), card = el('button', 'sub hot', 'カード'); hear.type = card.type = 'button';
        hear.addEventListener('click', () => speak(l));
        card.addEventListener('click', () => { Snd.click(); openCard(l, true); });
        bs.appendChild(hear); bs.appendChild(card); d.appendChild(t); d.appendChild(bs); box.appendChild(d);
      });
      $('bookSub').textContent = '歴代の迷伝言（新しい20件）';
      return;
    }
    if (bookTab === 'junk') {
      Object.keys(JUNK_NOTE).forEach(k => {
        const n = rec.junk[k] || 0, d = el('div', n ? 'bk' : 'bk no'), t = el('div');
        d.appendChild(el('div', n ? 'ic jk' : 'ic', n ? k : '？'));
        t.appendChild(el('b', '', n ? n + '回 届けた' : '？？？')); t.appendChild(el('span', '', n ? JUNK_NOTE[k] : 'まだ 混線したことがない'));
        d.appendChild(t); box.appendChild(d);
      });
      const n = Object.keys(rec.junk).length;
      $('bookSub').textContent = n >= JUNK_ALL ? 'ぜんぶ混ざった！ もう言葉はいらない' : 'うっかり届けたヘンな文字 ' + n + '/' + JUNK_ALL;
      return;
    }
    Object.keys(STAGES).forEach(k => STAGES[k].gifts.forEach((g, i) => {
      const has = !!rec.gifts[k + i], d = el('div', has ? 'bk' : 'bk no');
      d.appendChild(has ? giftIcon(k + i) : el('div', 'ic', '？'));
      const t = el('div'); t.appendChild(el('b', '', has ? g[0] : '？？？'));
      t.appendChild(el('span', '', has ? g[1] : STAGES[k].name + 'が くれるらしい')); d.appendChild(t); box.appendChild(d);
    }));
    const n = Object.keys(rec.gifts).length;
    $('bookSub').textContent = n >= GIFT_ALL ? 'ぜんぶ集めた！ 来世に持っていこう' : '通話のあと、糸を走ってくる物を全文字うけとろう';
  }

  /* ---------- 更新 ---------- */
  function fling(p) {
    if (p.state === 'flung') return;
    p.state = 'flung'; p.vx = (Math.random() < 0.5 ? -1 : 1) * rnd(180, 300); p.vy = -rnd(230, 330); p.rot = 0;
    const l = p.load;
    if (!l) return;
    // 盗まれた文字は、パラシュートで もどってくる
    p.load = null; taught.steal = true; l.state = 'fall'; l.pull = false; l.x = clamp(p.x, 24, W - 24); l.y = p.y; l.free = 0; l.vy = -50; l.rot = 0; l.grip = 1;
    l.vx = (l.x > W / 2 ? -1 : 1) * 50; letters.push(l); score += 50;
    pop(p.x, p.y - 50, '取り返した！', '#8ef0b4', 20); Snd.rescue();
  }
  // とびうつる先をえらぶ。コップを動かさなかったときの糸の張り g（1 で帯のふち）を先に計算して、
  // 大きすぎる変化（追いつく前に文字がまとめて落ちる）と、矢印の向きと逆に糸がくるう場所をさける
  function planJump(ax, ay) {
    const far = novice() ? 0.45 : 0.65, lim = novice() ? 1.6 : 2.1, y0 = baseY() + Math.sin((time + 0.9) * 1.6) * 0.35 * ay;
    const d = Math.hypot(P.x - Q.x, P.y - Q.y) || 1, rx = Q.x + (P.x - Q.x) / d * L, ry = Q.y + (P.y - Q.y) / d * L; // いま帯のまん中にいる人の場所
    let best = null, low = 1e9;
    for (let i = 0; i < 50 && low > 0; i++) {
      const x = 200 + rnd(-ax, ax), up = rnd(-far, far), g = (Math.hypot(rx - x, ry - y0 - up * ay) / L - 1) / zone;
      const bad = Math.max(0, Math.abs(g) - lim) * 4 + Math.max(0, 0.5 - g * (up < Q.up ? 1 : -1)) * 2
        + (Math.abs(x - Q.tx) < 50 ? 0.5 : 0) + Math.max(0, far * 0.7 - Math.abs(up - Q.up)) * 3;
      if (bad < low) { low = bad; best = { x: x, up: up }; }
    }
    return best || { x: 200, up: 0 };
  }
  function movePartner(dt) {
    const ay = swayY(), ax = state === 'title' ? Math.min(34, st.ax * 0.5) : st.ax * (isTut() ? (taught.own ? 0.6 : 0.3) : 1); // タイトルの糸は短いので、大きく動かすと張りすぎになる
    let tx, ty = baseY(), k = 6;
    if (st.move === 'jump') {
      // とびうつると高さも変わるので、糸を張りなおすことになる。着地点は 0.8秒前に決めて、先に見せる
      // （高さの差とゆれを足しても ay をこえない。こえると頭が伝言らんに隠れる）
      Q.jt -= dt;
      // 紹介のあいだは とばない（着地点を見せないまま とぶと、糸がくるった所から始まってしまう）
      if (state === 'intro') Q.jt = Math.max(Q.jt, 2.2);
      if (Q.was && (Q.was.t -= dt * 2.6) <= 0) Q.was = null;
      if (Q.next === null && Q.jt < 0.8) { Q.next = planJump(ax, ay); Q.dir = Q.next.up < Q.up ? -1 : 1; }
      if (Q.jt <= 0 && Q.next) {
        Q.was = { x: Q.tx, y: ty + (Q.up + Math.sin(time * 1.6) * 0.35) * ay, t: 1 };
        Q.jt = rnd(2.2, 3.4); Q.tx = Q.next.x; Q.up = Q.next.up; Q.next = null; Q.land = 0.75;
        if (state === 'play') Snd.tone(420, 0.16, 'triangle', 0.09, 760);
      }
      if (Q.land > 0) {
        Q.land -= dt;
        if (Q.land <= 0 && state === 'play') taught.jump++;
        // とびうつりに ついていけたら、少し得をする
        if (Q.land <= 0 && state === 'play' && Math.abs(T) <= 1) { score += 40; heal(1); Snd.rescue(); pop(Q.x, Q.y + 46, 'ナイス ついてきた！', '#8ef0b4', 17); }
      }
      tx = Q.tx; ty += (Q.up + Math.sin(time * 1.6) * 0.35) * ay; k = 7;
    } else if (st.move === 'drift') {
      tx = 200 + (Math.sin(time * st.spd) * 0.65 + Math.sin(time * st.spd * 1.9 + 1) * 0.35) * ax;
      ty += Math.sin(time * st.spd * 1.4) * ay;
    } else if (st.move === 'echo') {
      // 1秒前の自分の動きを、左右も上下も あべこべにまねる（大きく動くほど、あとで糸がくるう）
      hist.push({ t: time, x: P.x, y: P.y });
      while (hist.length > 1 && hist[1].t < time - 0.9) hist.shift();
      tx = 200 + Math.sin(time * st.spd) * ax - (hist[0].x - 200) * 0.55;
      ty += Math.cos(time * st.spd * 1.7) * ay * 0.55 + clamp((baseY() + L - hist[0].y) * 0.45, -ay * 0.45, ay * 0.9); k = 5;
    } else {
      if (!(swHold && state === 'play' && callT > 0)) swT += dt;
      tx = 200 + Math.sin(swT * st.spd) * ax;
      ty += Math.cos(swT * st.spd * 2) * ay;
    }
    // 返事のあいだは その場にとどまり、うれしいと とびはね、こまると ふるえる
    if (state === 'reply' || state === 'giftend') {
      const rt = state === 'giftend' ? stT : judge && judge.open ? stT - judge.openT : -1;
      tx = 200 + (tx - 200) * 0.25; ty = baseY(); k = 10;
      if (rt >= 0 && mood === 1) ty -= Math.abs(Math.sin(rt * 7)) * 20;
      // 読み上げるときは、1文字ごとに ぴょこんとはずむ
      if (state === 'reply' && judge && !judge.open && judge.read > 0) { const q = heard[judge.read - 1]; ty -= Math.max(0, 1 - (time - (q.at || 0)) * 7) * (q.ok ? 16 : 28); }
      if (rt >= 0 && mood === 2) tx +=Math.sin(time * 38) * 16 * clamp(1.1 - rt, 0, 1);
    }
    const f = Math.min(1, dt * k);
    Q.x += (tx - Q.x) * f; Q.y += (ty - Q.y) * f;
  }
  // 練習のあいだは、コップが緑の帯に軽く吸いつく。1度も張れないまま8秒たったら、ゆっくり連れていく
  // （自分で動かしている人は、自分で張れるよう 12秒まで待つ）
  // はじめての回の2人目の1件目は、少し長く外れたときだけ、帯のふちまで ゆっくりもどす
  // それも、さいきん自分で動かした人だけ（置きっぱなしでは届かないようにする）。1人目の2件目は もどさない
  function assist(dt) {
    calcT();
    const tut = isTut(), br = bridge(), got = okT >= 0.4, lost = tut && !got && stT > (touched ? 12 : 8);
    if (Math.abs(T) < 0.55 || (tut && T < -1.25 && !got && !lost)) return;
    if (!tut && (!br || handT <= 0 || offT < 1.2)) return;
    // 練習でも、1度張れたあとは手助けを弱める。外れたときは、自分で直す時間を少しおく
    if (tut && got && Math.abs(T) > 1.1 && offT < 0.9) return;
    const dx = P.x - Q.x, dy = P.y - Q.y, d = Math.hypot(dx, dy) || 1;
    const go = (L * (1 + (T > 0 ? 0.5 : -0.5) * zone) - d) / d * Math.min(1, dt * (lost ? 1.6 : tut ? (okT < 1.5 ? 4 : 2) : 1.3));
    P.x = clamp(P.x + dx * go, EDGE, W - EDGE); P.y = clamp(P.y + dy * go, H * 0.52, maxY());
  }
  function moveCup(dt) {
    if (state === 'title') {
      const ty = Q.y + Math.sqrt(Math.max(100, L * L - Math.pow(P.x - Q.x, 2)));
      P.x = TITLE_CUP + Math.sin(time * 0.6) * 22; P.y += (ty - P.y) * Math.min(1, dt * 5);
    } else {
      const v = 340 * dt;
      if (keys.ArrowLeft || keys.a) P.x -= v;
      if (keys.ArrowRight || keys.d) P.x += v;
      if (keys.ArrowUp || keys.w) P.y -= v;
      if (keys.ArrowDown || keys.s) P.y += v;
      const byHand = !!drag || ['ArrowLeft', 'a', 'ArrowRight', 'd', 'ArrowUp', 'w', 'ArrowDown', 's'].some(k => keys[k]);
      handT = Math.max(0, handT - dt);
      if (byHand && !drag) { touched = true; glideT = 0; handT = HELP; }
      // 丸をタップしたとき：相手が動いても、いまの帯のまん中を追いかける
      if (glideT > 0) {
        glideT = state === 'play' || state === 'gift' ? glideT - dt : 0;
        const f = Math.min(1, dt * 7);
        if (glideT > 0) { P.x += (Q.x + Math.cos(glideA) * L - P.x) * f; P.y += (Q.y + Math.sin(glideA) * L - P.y) * f; }
      }
      // 返事を読むあいだは、札のうしろに顔が隠れない高さまで下がる
      if (state === 'reply' || state === 'giftend') {
        const low = state === 'giftend' ? giftY() + 150 : judge ? replyY() + 172 : 0;
        P.y += Math.max(0, Math.max(H * 0.77, low) - P.y) * Math.min(1, dt * 5);
      }
      // 返事のあいだに下がったぶんを、話し始めにもどす（低い画面で、張りすぎのまま始まらないように）
      if ((state === 'play' || state === 'gift') && stT < 0.5 && !isTut()) {
        // 指をはなしている人が画面のはしにいたら、内がわへ もどす（前の伝言のまま、はしで始まると見にくい）
        if (!byHand) P.x += (clamp(P.x, 100, W - 100) - P.x) * Math.min(1, dt * 7);
        const want = Q.y + Math.sqrt(Math.max(100, L * L - Math.pow(P.x - Q.x, 2)));
        // 指をはなしている人は、ゆるんでいるときも帯のまん中へもどす（返事を読むあいだに ずれたぶんで、失敗から始まらないように）
        if (P.y > want || !byHand) P.y += (want - P.y) * Math.min(1, dt * 9);
      }
      P.x = clamp(P.x, EDGE, W - EDGE); P.y = clamp(P.y, H * 0.52, maxY());
      if (state === 'play' && (isTut() || gentle() || bridge())) assist(dt);
    }
    const vx = (P.x - prevX) / Math.max(dt, 0.001); prevX = P.x;
    cupVx += (clamp(vx, -2000, 2000) - cupVx) * Math.min(1, dt * 14);
    bowV += (-bow * 90 - bowV * 9 - clamp(cupVx, -900, 900) * 2.6) * dt;
    bow = clamp(bow + bowV * dt, -46, 46);
    // 顔はコップの横に出す。まん中あたりでは向きを変えない
    if (state === 'title') sideDir = -1; else if (P.x < 165) sideDir = 1; else if (P.x > 235) sideDir = -1;
    side += (sideDir - side) * Math.min(1, dt * 7);
  }
  function newLetter(ch, idx, s, more) {
    const l = { ch: ch, idx: idx, s: s, dir: 1, state: 'on', grip: 1, hop: 0, free: 0, x: P.x, y: P.y, vx: 0, vy: 0, rot: 0, junk: false, gift: false, shine: 0, gold: false, sink: 0 };
    letters.push(Object.assign(l, more || {}));
  }
  // はじめての回の1人目：糸が外れているあいだの、落ちた文字。先に糸を張ってもらうため、うすく見せて ゆっくり落とす
  // （2人目の1件目も同じ。糸を張りなおす時間をとる）
  const later = l => (gentle() || bridge()) && !l.junk && Math.abs(T) > 1.2;
  // いまの糸で、落ちた文字をすくえるか。ゆるんだ（青い）糸では すくえない
  // （前は2人目から、ゆるんで波うつ糸が、すぐ横を落ちる文字を ひとりでに拾いなおしていた）
  const canScoop = () => (gentle() ? Math.abs(T) <= 1.2 : T >= -1);
  // コップをいちばん下まで下げても、もう すくえない低さまで落ちた文字
  // （相手が拾ってくれる高さ maxY + 30 より 下にする。上にすると、拾う前に 読み上げへ進んでしまう）
  // 糸へ吸いよせられている文字（pull）は、低くても まだ間に合う
  // sink は、沈み始めてから消えるまで（0〜1）。いちど沈み始めたら、もう すくえない（見た目と きまりを そろえる）
  const sinkY = () => maxY() + 10 + 24 * Math.max(1, mods.reach);
  const sunk = l => l.state === 'fall' && (l.sink > 0 || (!l.pull && l.y > sinkY()));
  // 落ちている自分の文字の「もうすぐ手おくれ」の度合い（0〜1）。沈む高さの 76手前から ふえる
  // （相手が拾ってくれるあいだは 手おくれにならないので 0）
  const late = l => (l.state !== 'fall' || l.junk || l.pull || (state === 'play' && allies.length) ? 0 : clamp((l.y - Math.min(sinkY(), H) + 76) / 76, 0, 1));
  // いま落ちていて、まだ すくえる自分の文字があるか
  const fallen = () => letters.some(l => l.state === 'fall' && !l.junk && !sunk(l));
  function dropLetter(l) {
    const p = strPt(l.s);
    l.state = 'fall'; l.x = p.x; l.y = p.y; l.free = 0; l.vy = -50; l.gold = false; l.shine = 0;
    l.pull = false; // 前に すくったときの「吸いよせられている」印を のこさない
    l.vx = (p.x > W / 2 ? -1 : 1) * rnd(20, 60);
    // ヘンな文字が落ちるのは よいこと。失敗に数えず、はじいて落としたときは ほめる
    if (l.junk) {
      const shook = time - (l.hitT || -9) < 0.6;
      l.vx = Math.sign(l.vx) * rnd(70, 100);
      if (shook) { taught.shake = true; score += 30; Snd.fling(); buzz(15); burst(p.x, p.y, '#e2b8ff', 9); } else Snd.drop(dropN);
      popBy(p.x, p.y, shook ? 'ふり落とした！' : 'ぽろっ', '#e2b8ff', shook ? 20 : 18);
      return;
    }
    // ゆるんで落ちたのか、はじきすぎて落ちたのかを、言葉と色で分ける
    // 張りすぎの糸からは、糸の下がわへ いきおいよく はね飛ぶ（上へ飛ばすと、ひとりでに糸へもどってしまう）
    const tight = tightLoss() > 0, over = !tight && T >= -1 && time - (l.hitT || -9) < 0.5;
    const word = tight ? 'はね飛んだ！' : over ? 'はじきすぎ！' : 'ぽろっ', col = tight ? '#ff9a86' : over ? '#ffd9a0' : '#bfe4ff';
    // 1人目は近くへ飛ばす。遠くへ飛ぶと、糸を張りなおしても 吸いよせられる近さ（95）に入らない
    // 横へ流れる長さは、だいたい 速さ÷0.7（75 で 約107、100 で 約143、160 で 約229）。はじめての回の2人目の1件目は、その中間にする
    if (tight) { l.vx = (P.x < Q.x ? 1 : -1) * (gentle() ? rnd(45, 75) : bridge() ? rnd(70, 100) : rnd(120, 160)); l.vy = -70; shake = Math.max(shake, 2.5); buzz(15); burst(p.x, p.y, '#ffd9a0', 7); Snd.tone(240, 0.2, 'triangle', 0.12, 900); }
    // はじきすぎて落ちた文字は、少し遠くへ。すぐ横に落ちると、張った糸に ひとりでに もどってしまう（ヘンな文字も同じ。上で きめている）
    else if (over) l.vx = Math.sign(l.vx) * rnd(35, 70);
    slipped(tight ? 'tight' : over ? 'pluck' : 'slack');
    // 1人目のあいだは、お手本のコップに重ならないよう横にずらす
    // 相手の近くで落ちたときは、相手の顔とコップに重ならない高さまで下げる（字は 消えるまでに 32のぼる）
    if (onFirst()) { const x = p.x + (p.x > W / 2 ? -84 : 84); pop(x, Math.abs(x - Q.x) < 80 ? Math.max(p.y - 44, Q.y + 72) : p.y - 44, word, col, 16); } else popBy(p.x, p.y, word, col);
    Snd.drop(dropN); combo = 0;
  }
  // 落ちている文字どうしが重なると読めないので、糸から遠いほうを 外がわへ はなす
  // （近いほうを動かすと、張った糸に ひとりでに もどってしまう。遠いほうが画面のはしにいるときだけ、近いほうを動かす）
  function spread(l, dt) {
    const x0 = P.x + (Q.x - P.x) * clamp((P.y - l.y) / Math.max(1, P.y - Q.y), 0, 1), d = Math.abs(l.x - x0), out = l.x < x0 ? -1 : 1;
    // まだ すくえないあいだは、糸の上の玉からも はなす（落ちたばかりの字が、糸の上の玉の真うしろに隠れて 読めなかった）
    // 向きは 飛んでいる向きのまま。自分のコップの近くでは、顔をよける動きと 押しあうので動かさない
    if ((l.free < 0.5 || !canScoop()) && l.y < P.y - 30) {
      const over = letters.some(q => { if (q.state !== 'on') return false; const p = strPt(q.s); return Math.hypot(p.x - l.x, p.y - l.y) < 32; });
      if (over) l.x += (l.vx < 0 ? -1 : 1) * 110 * dt;
    }
    letters.forEach(q => {
      if (q === l || q.state !== 'fall' || q.pull || Math.abs(q.x - l.x) >= 43 || Math.abs(q.y - l.y) >= 48) return; // 43 は、紙の色の太いふち（半径 約20）どうしが触れない間かく
      const e = Math.abs(q.x - x0);
      if (d > e || (d === e && l.idx > q.idx)) l.x += out * 90 * dt;
      else if (q.x < 20 || q.x > W - 20) l.x += (q.x < 20 ? 1 : -1) * 90 * dt;
    });
  }
  // はじめての回の1人目：落ちた文字は、緑の丸の「横」で待たせる。待ち終わったら、そのまま横を落ちる
  // （前は丸の真上で待たせていたが、そこは お手本の手がコップを運んでくる通り道で、コップが文字の玉に隠れていた）
  // 吸いよせられる近さ（95）の中なので、糸を張れば すくえる。2人目の1件目は 吸いよせがないので、糸の通り道（丸の真上）で待つ
  function waitBeside(l, dt) {
    const gx = l.x - goal.x, room = goal.r + 22, wide = d => Math.min(room, d > 0 ? W - 18 - goal.x : goal.x - 18); // wide は、その側で丸から はなせる長さ
    if (l.y < goal.y - room - 60 || l.y > goal.y + 95) return;
    let to = Math.abs(gx) > 26 ? Math.sign(gx) : sideDir;
    // 丸と自分の体のあいだが せまいときは、丸の上をこえて 外がわへ（あいだに置くと、自分の顔に重なる）
    if (to !== sideDir && Math.abs(goal.x - P.x) < 140 && l.y < goal.y - room * 0.5 && wide(sideDir) >= 48) to = sideDir;
    if (wide(to) < 48) to = -to;
    const lim = to === sideDir ? wide(to) : Math.min(54, wide(to));
    // 丸が あとから文字の上に出てきたとき（相手のゆれや、コップを動かしたあと）は、深く重なっているほど 速くどける
    // （いつも同じ速さだと、お手本のコップと手が しばらく文字の玉に隠れていた）
    const deep = Math.max(0, room - Math.hypot(gx, l.y - goal.y));
    if (gx * to < lim) l.x += to * Math.min((120 + deep * 10) * dt, lim - gx * to);
    if (l.free >= 4 || l.y > goal.y + 10) return; // もう丸より下にいる文字は、下から うき上がらせない
    // 同じ側で待つ文字は、先に落ちたものから 下へ順にならべる（48 は、玉とパラシュートが重ならない間かく）
    const k = letters.filter(q => q !== l && q.state === 'fall' && !q.junk && !q.sink && q.idx < l.idx && (q.x - goal.x) * to > 0).length;
    let low = goal.y - 14 - 48 * k;
    if (Math.abs(gx) < room) low = Math.min(low, goal.y - Math.sqrt(room * room - gx * gx)); // 丸の上をこえるあいだは、丸のふちの外を通る
    if (l.y > low) l.y += Math.max((low - l.y) * Math.min(1, dt * 6), -(110 + deep * 3) * dt);
  }
  // 糸につく文字が、前からある玉に重ならない場所。重なるときは、すぐ前か すぐ後ろへ ずらす（自分の文字どうしなら、正しい順番の側へ）
  function roomAt(s, l) {
    for (let i = 0; i < 4; i++) {
      const q = letters.filter(o => o !== l && o.state === 'on' && Math.abs(o.s - s) < 0.07)[0];
      if (!q) break;
      s = q.s + ((l.junk || q.junk || l.gift ? s >= q.s : l.idx < q.idx) ? 0.075 : -0.075);
    }
    return clamp(s, 0.06, 0.94);
  }
  function updateLetters(dt, hurry) {
    dropT = Math.max(0, dropT - dt);
    if (Math.abs(T) <= 1) dropN = 0;
    const lossT = tightLoss();
    // タイトルの見本は速く走らせて、相手のツッコミを早く見せる（読む前に始めてしまう人が多いため）
    const v = st.speed * mods.speed * (state === 'title' ? 1.4 : 1) * (T < -1 ? 0.35 : T > 1 ? 1.3 : 1);
    const center = Math.abs(T) < MID && (state === 'play' || state === 'gift') && !isTut();
    for (let i = 0; i < letters.length; i++) {
      const l = letters[i];
      l.hop = Math.max(0, l.hop - dt * 3);
      if (l.state === 'on') {
        const s0 = l.s;
        l.s += v * dt * l.dir;
        // 相手が拾った文字がもどってくるあいだ、後の文字は その手前で待つ（追いこすと、せっかく拾っても順番ちがいになる）
        const back = l.junk || l.gift ? null : letters.filter(q => q.state === 'ride' && q.idx < l.idx)[0];
        if (back) l.s = Math.min(l.s, Math.max(s0, back.land - 0.07));
        if (hold && state === 'play') l.s = Math.max(0.02, l.s - v * dt * 1.45); // 混みあい中は逆もどり
        if (T < -1) l.grip -= slackLoss() * 0.75 * mods.grip * (second() ? 1 : gentle() ? (aided() ? 0.3 : 0.85) : bridge() ? (aided() ? 0.7 : 0.95) : 1) * (Q.land > 0 ? 0.5 : 1) * dt; // とびうつった直後は、追いつくまで落ちにくい
        else if (lossT > 0) l.grip -= lossT * mods.grip * dt;
        else l.grip = Math.min(1, l.grip + 0.8 * dt);
        if (isTut()) l.grip = Math.max(l.grip, 0.3); // 練習では、ふるえるだけで落ちない
        if (center && !l.junk && !l.gift && !l.gold) {
          l.shine += dt * mods.shine * (zen > 0 ? 2.5 : 1);
          if (l.shine >= 1.2) { const p = strPt(l.s); l.gold = true; l.hop = 1; stats.gold++; Snd.gold(); burst(p.x, p.y, '#ffd23f', 6);
            if (!taught.gold) { taught.gold = true; pop(p.x + (p.x > W / 2 ? -88 : 88), p.y - 30, '金文字！ 点アップ', '#ffe45c', 18); }
          }
        }
        if (l.dir > 0 ? l.s >= 1 : l.s <= 0.03) {
          const n = heard.length; arrive(l);
          if (heard.length > n) heard[n].born = time; // 上の「届いた」らんで、ぽんと はずませる
        } else if (l.grip <= 0) {
          // ゆるんだ糸からは、1つずつ順番に落ちる。まとめて落ちると、立て直しても もう手おくれになる
          if (dropT > 0 && (T < -1 || lossT > 0)) l.grip = 0.01;
          else { dropLetter(l); dropN++; dropT = novice() ? 0.55 : 0.36; }
        }
      } else if (l.state === 'fall') {
        // 糸の上に文字がなくなったら早く落とす。はじめての回の1人目は、さいごの文字も すくう時間をとる
        // 糸が外れているあいだは すくえないので、張りなおすのを待つように ゆっくり落ちる（置きっぱなしの人を待たせすぎないよう、4秒まで）
        l.free += dt; l.vy = Math.min(later(l) && l.free < 4 ? 36 : hurry ? (gentle() ? 85 : 135) : gentle() ? 56 : 72, l.vy + 110 * dt); l.vx *= 1 - 0.7 * dt;
        l.x += (l.vx + Math.sin(time * 3 + i) * 14) * dt; l.y += l.vy * dt; l.rot = Math.sin(time * 4 + i) * 0.4;
        // ゆっくり落ちているあいだは 自分の顔に重なりつづけるので、顔の横へ そっと流す（どちらとも言えないときは、丸の出る側へ）
        if (later(l) && state === 'play') {
          const up = Art.lift(P.y, H), hx = P.x + side * (26 + up * 0.5), hy = P.y + 50 - up, gap = l.x - hx;
          // 画面のはしがわに よける場所がなければ、内がわへ
          const to = Math.abs(gap) < 12 || hx + Math.sign(gap) * 56 < 16 || hx + Math.sign(gap) * 56 > W - 16 ? sideDir : Math.sign(gap);
          if (Math.abs(gap) < 56 && l.y > hy - 62 && l.y < hy + 125) l.x += to * 85 * dt;
        }
        if (!l.pull) spread(l, dt);
        // 緑の丸の上には のせない。丸の上のふちで ふわっと待たせる（丸と お手本のコップが、文字の玉に隠れていた）
        // 糸を張ると ちょうど糸の通り道なので、そのまま すくいやすい。待つのは ゆっくり落ちている4秒のあいだだけ
        // （1人目では、落ちてすぐ どけ始める。0.4秒待っていたあいだ、丸の上のふちに 文字の玉がのって見えた）
        if (goal && !l.pull && later(l) && l.free > 0.12 && state === 'play' && gentle()) waitBeside(l, dt);
        else if (goal && !l.pull && later(l) && l.free > 0.4 && state === 'play') {
          const gx = l.x - goal.x, room = goal.r + 22;
          if (l.free < 4 && l.y < goal.y) {
            if (Math.abs(gx) < room) {
              const rim = goal.y - Math.sqrt(room * room - gx * gx);
              if (l.y > rim) l.y += (rim - l.y) * Math.min(1, dt * 6);
            }
          } else if (l.y > goal.y - room && l.y < goal.y + 95) {
            // 待ち終わって落ちるときと、丸より下にいるときは、丸の横へ流す（丸の中と お手本の手の上に、文字の玉がのっていた）
            // 95 は 手のひらの下まで。体のある側では 54 で止める（それより よせると、顔をよける動きと 押しあって ふるえる）
            let to = Math.abs(gx) > 26 ? Math.sign(gx) : sideDir;
            if (goal.x + to * room < 16 || goal.x + to * room > W - 16) to = -to; // 画面のはしで、よける場所がない側
            if (gx * to < (to === sideDir ? room : 54)) l.x += to * 120 * dt;
          }
        }
        if (l.x < 16) { l.x = 16; l.vx = Math.abs(l.vx); }
        if (l.x > W - 16) { l.x = W - 16; l.vx = -Math.abs(l.vx); }
        if (l.free > 0.5 && !l.sink) {
          const n = nearest(l.x, l.y), easy = gentle() && !l.junk && aided();
          // はじめての回の1人目は、コップを動かして糸をピンと張れば、近くの文字が糸へ吸いよせられる
          l.pull = easy && Math.abs(T) <= 1 && n.d < 95;
          if (l.pull) {
            const p = strPt(n.s), f = Math.min(1, dt * 3.4);
            l.x += (p.x - l.x) * f; l.y += (p.y - l.y) * f; l.vy = Math.min(l.vy, 20);
          }
          // 届く近さは、ゆるんだ糸では すくえなくしたぶん 少し広くした（前は 17）。はじめての回は もっと広い
          if (n.d < (easy || (novice() && !l.junk) ? 24 : l.junk ? 17 : 20) * mods.reach && canScoop()) {
            l.s = roomAt(n.s, l); l.state = 'on'; l.grip = 1; l.hop = 1; l.rot = 0;
            if (l.to && l.s > forkEnd()) l.to = lane(); // ふたごのすぐ近くで すくった文字は、いまコップがある側へ届く（動かしても間に合わないため）
            // ヘンな文字が また糸についたときは、ほめない（前は「すくった！」と出て、点も入っていた）
            if (l.junk) { l.hitT = -9; popBy(l.x, l.y, 'また ついた！', '#ffb3f0', 17); Snd.wrong(); }
            else { score += 20; stats.rescue++; popBy(l.x, l.y, 'すくった！', '#8ef0b4', 17); Snd.rescue(); buzz(10); burst(l.x, l.y, '#8ef0b4', 7); }
          }
        }
        if (l.state === 'fall' && state === 'play' && allies.length && !l.junk && l.y > maxY() + 30) callAlly(l);
        else if (sunk(l) || l.y > H + 8) {
          // もう すくえない高さまで落ちたら、その場で小さくなって消える
          // （前は 下のはしまで見えたまま落ちていて、まだ間に合うのか 手おくれなのかが 分からなかった）
          l.sink += dt / 0.4;
          if (l.sink >= 1 || l.y > H + 8) { l.state = 'lost'; burst(l.x, Math.min(l.y, H - 6), l.junk ? '#c38bea' : '#bfe4ff', 7); Snd.tone(170, 0.12, 'sine', 0.1, 90); }
        }
      } else if (l.state === 'ride') { // 相手が投げ返してくれた文字。金色になって糸へもどる
        l.rt += dt / 0.6;
        const p = strPt(l.land), u = clamp(l.rt, 0, 1);
        l.x = l.x0 + (p.x - l.x0) * u; l.y = l.y0 + (p.y - l.y0) * u - Math.sin(Math.PI * u) * 36; l.rot = u * Math.PI * 2;
        // もう相手のすぐ前まで来ていた後の文字があれば、その先へ着く
        if (u >= 1) { l.state = 'on'; l.s = Math.min(0.99, letters.reduce((m, q) => (q.state === 'on' && !q.junk && q.idx > l.idx ? Math.max(m, q.s + 0.075) : m), l.land)); l.grip = 1; l.hop = 1; l.rot = 0; l.gold = true; Snd.gold(); burst(p.x, p.y, '#ffd23f', 12); }
      }
    }
    letters = letters.filter(l => l.state === 'on' || l.state === 'fall' || l.state === 'ride');
  }
  function arrive(l) {
    l.state = 'done';
    if (!l.gift) nod = 1;
    if (state === 'title') { face(l.junk ? 2 : 1, l.junk ? 0.7 : 0.4); if (l.junk) junkFx(l.ch, Q.x, Q.y - 8, 0.8); return; }
    if (l.gift) {
      gift.got[l.idx] = true; gift.at[l.idx] = time; heal(1.5); score += 20; talk = 1;
      Snd.arrive(gift.got.filter(Boolean).length, st.scale); burst(P.x, P.y, '#ffb3c6', 8);
      return;
    }
    came[l.idx] = true;
    // いねむり中に届いた文字は、寝言になる
    // 寝入りばなは まだ聞こえている。波が相手に届くまで約0.5秒かかるので、すぐタップしても間に合わない文字を失敗にしない
    if (nap && napS > DOZE()) {
      heard.push({ ch: pick(['ぐ', 'す', 'む', 'ぴ'].filter(k => chars.indexOf(k) < 0).concat('ゅ')), junk: true, gold: false });
      stats.nap++; slipped('nap'); combo = 0; Snd.wrong(); pop(Q.x, Q.y + 14, 'むにゃ…', '#bfe4ff', 20);
      return;
    }
    // ふたごの反対側へ行った文字は、聞きまちがえられる
    if (l.to && !l.junk) {
      const d = lane(), cx = Q.x + d * 50, cy = Q.y - 20;
      if (d !== l.to) {
        heard.push({ ch: pick(KANA.filter(k => k !== l.ch)), junk: true, gold: false });
        face(2, 0.7); stats.miss++; slipped('fork'); combo = 0; Snd.wrong(); buzz(15); shake = Math.max(shake, 3); pop(cx, cy, '人ちがい！', '#ffb3f0', 20);
        return;
      }
      taught.fork++; score += 15; burst(cx, cy, d < 0 ? '#ff8f7d' : '#7db4ff', 8);
    }
    // 自分の文字が、話した順番どおりに届いたら正解
    const right = !l.junk && l.idx > lastIdx;
    if (right) lastIdx = l.idx;
    if (l.junk && JUNK_NOTE[l.ch]) {
      if (!rec.junk[l.ch] && !novice()) pop(Q.x, Q.y + 44, '混線ずかんに のった', '#e2b8ff', 16);
      rec.junk[l.ch] = (rec.junk[l.ch] || 0) + 1; save(); slipped('junk');
    }
    heard.push({ ch: l.ch, junk: l.junk, gold: l.gold, right: right });
    if (right) face(1, 0.45); else face(2, 0.8);
    if (l.junk) junkFx(l.ch, Q.x, Q.y - 8, 0.6);
    // 練習で届いたぶんは数えない（来世の姿が、いつも同じになってしまうため）
    if (l.junk && !isTut()) { stats.junk++; if (l.ch === '屁') stats.he++; if (l.ch === '餅') stats.mochi++; }
    if (right) {
      combo++; score += (l.gold ? 25 : 10) * combo * (zen > 0 ? 2 : 1); Snd.arrive(combo - 1, st.scale); burst(Q.x, Q.y, l.gold ? '#ffd23f' : '#fff1a8', l.gold ? 14 : 6);
      if (l.gold) heal(0.8);
      // 相手の顔とコップに重ならない、広いほうの横に出す（ふたごは左右にいるので下に出す）
      // 前の数は すぐ消す（相手がまん中を通ると左右が入れかわり、「5連！」と「6連！」が両がわにならんでしまう）
      pops = pops.filter(p => p.key !== '#連！');
      if (combo >= 3) pop(Q.x + (l.to ? 0 : Q.x < 200 ? 94 : -94), Q.y + (l.to ? 40 : 8), combo + '連！', l.gold ? '#ffe45c' : '#fff', 15 + Math.min(9, combo));
    // 自分の文字が、後の文字に追いこされて届いたとき。何がいけなかったかを言う（前は「あれ？」だけで、理由が分からなかった）
    } else { combo = 0; Snd.wrong(); pop(Q.x, Q.y + (l.junk ? 14 : 44), l.junk ? '混線！' : '順番ちがい！', l.junk ? '#ffb3f0' : '#ffc27a'); }
  }
  // ヘンな文字に波が届く近さ。輪を見てからタップしても間に合う広さにする（はじめての回の1人目は、もっと広い）
  const junkR = () => (gentle() ? 100 : 62) * mods.wave;
  function updateWaves(dt) {
    waves.forEach(w => {
      const a = w.p; w.p += 1.9 * dt;
      if (nap && a < 1 && w.p >= 1) wake(true);
      const crest = strPt(clamp(w.p, 0, 1));
      letters.forEach(l => {
        if (l.state === 'on' && l.s > a && l.s <= w.p) {
          if (l.dir > 0) l.s = Math.min(0.99, l.s + 0.02); else l.s = Math.max(0.05, l.s - 0.02);
          // ヘンな文字は、2回つづけて はじけば ふり落とせる（自分の文字は 2回までなら のこる）
          // （前は 自分の文字と同じだけしか へらず、はじくあいだに もどるので、ほとんど落とせなかった）
          // 0.85 なら、1回目から約0.8秒のうちに もう1回当てれば落ちる。ねばる糸（mods.grip）は、自分の文字だけを守る
          l.grip -= l.junk && !gentle() ? 0.85 : (T < -1 ? 0.7 : 0.4) * mods.grip * (gentle() ? 0.35 : 1); l.hop = 1; l.hitT = time;
        }
      });
      pests.forEach(p => {
        const m = 0.02 * mods.wave;
        const gap = Math.hypot(p.x - crest.x, p.y - crest.y);
        let near = false;
        if (p.state === 'sit') near = p.s > a - m && p.s <= w.p + m;
        else if (p.state === 'fly') near = gap < 30 * mods.wave;
        else if (p.state === 'carry') near = gap < 105 * mods.wave;
        if (near) {
          w.n = (w.n || 0) + 1;
          if (w.n > 1) { score += 100; Snd.combo(); pop(W / 2, H * 0.6, 'まとめて ' + w.n + '匹！ +100', '#ffe45c', 26); }
          fling(p); score += 30; stats.fling++; taught.pluck = true; freeze = 0.07; shake = Math.max(shake, 3);
          Snd.fling(); buzz(25); burst(p.x, p.y, '#fff', 12);
          pop(p.x, p.y - 26, 'ピンッ！', '#ffe45c', 24);
          if (mods.web) heal(mods.web);
        }
      });
      junks.forEach(j => {
        if (!j.flung && Math.hypot(j.x - crest.x, j.y - crest.y) < junkR()) {
          j.flung = true; taught.junk = taught.hit = true; j.vx = (j.x < crest.x ? -1 : 1) * 230; j.vy = -190;
          score += 15; freeze = 0.04; Snd.fling(); pop(j.x, j.y - 20, 'はじいた！', '#e2b8ff');
        }
      });
    });
    waves = waves.filter(w => w.p < 1.2);
  }
  // じゃま者が糸にとまってから、いたずらを始めるまでの秒数。このあいだは、頭の上に「！」を出す
  // （はじいた波が じゃま者へ着くまで 0.2〜0.4秒かかる。前は、とまった瞬間に通った文字を ふせげなかった）
  const PERCH = 0.6;
  function updatePests(dt) {
    snipT -= dt;
    pests.forEach(p => {
      p.t += dt;
      if (p.state === 'flung') { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 11 * dt; return; }
      const q = strPt(p.s), info = PESTS[p.type];
      if (p.state === 'carry') { // 文字を持って、画面の外へ逃げる
        p.x += p.vx * dt; p.y += (p.vy + Math.sin(p.t * 5) * 22) * dt;
        if (p.x < -26 || p.x > W + 26) {
          pop(p.x, p.y, '持っていかれた…', '#bfe4ff', 17); Snd.drop();
          p.load = null; p.x = -999; stats.eaten++; combo = 0;
        }
        return;
      }
      if (p.state === 'fly') {
        // はじめての回の1人目で 糸が外れているあいだは、ヘンな文字と同じく ゆっくり来る（糸を張りなおす場面に、別の説明を重ねない）
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, v = info.speed * (learning() ? 0.25 : 1) * dt;
        if (d <= v + 4) { p.state = 'sit'; p.x = q.x; p.y = q.y; p.sat = 0; } else { p.x += dx / d * v; p.y += dy / d * v; }
        return;
      }
      p.x = q.x; p.y = q.y; p.sat += dt; p.busy = Math.max(0, p.busy - dt);
      if (state !== 'play') return;
      if (zen > 0) { // 以心伝心のあいだは、じゃま者が糸にとまれない
        fling(p); score += 30; Snd.fling(); burst(p.x, p.y, '#ffb3d9', 10); pop(p.x, p.y - 26, 'まぶしい！', '#ffd9f0');
        return;
      }
      if (info.act === 'snip') {
        hurt(5 * dt, 'snip');
        if (snipT <= 0) { snipT = 0.5; Snd.snip(); pop(p.x + 24, p.y - 30, info.word, '#ff9a86', 15); }
      } else if (p.busy <= 0 && p.sat > PERCH) {
        for (let i = 0; i < letters.length; i++) {
          const l = letters[i];
          if (l.state !== 'on' || Math.abs(l.s - p.s) > 0.03 || l.mark === p) continue;
          if (info.act === 'flip') { if (!l.to || l.s > forkEnd()) continue; /* これより先で向きが変わると、動かしても間に合わない */ l.to = -l.to; l.mark = p; l.hop = 1; p.busy = 1.4; Snd.wrong(); }
          else if (info.act === 'steal') {
            if (l.junk) continue; // ヘンな文字は いらない
            l.state = 'eaten'; p.load = l; p.state = 'carry'; p.vx = (p.x < W / 2 ? -1 : 1) * 52; p.vy = -14; Snd.caw();
          } else if (info.act === 'eat') { l.state = 'eaten'; stats.eaten++; p.busy = 1.1; Snd.eat(); combo = 0; }
          // 同じ文字に「ばける」ことがないようにする
          else { l.ch = pick(KANA.filter(k => k !== l.ch)); l.junk = true; l.gold = false; l.mark = p; l.hop = 1; p.busy = 0.6; Snd.wrong(); }
          pop(p.x, p.y - 34, info.word, '#ffd9a0'); slipped('pest');
          break;
        }
      }
    });
    letters = letters.filter(l => l.state !== 'eaten');
    pests = pests.filter(p => p.y < H + 60 && p.x > -90 && p.x < W + 90);
  }
  function updateJunks(dt) {
    const slow = learning() ? 0.2 : 1; // 糸を張りなおしているあいだは、ゆっくり待ってくれる
    junks.forEach(j => {
      j.t += dt;
      if (j.flung) j.vy += 500 * dt;
      const m = j.flung ? dt : dt * slow * (j.near && isTut() ? 0.6 : 1); // 練習では、黄色い輪が出てから当たるまで 約2秒待つ
      if (j.lead && !j.flung) {
        // 黄色い輪が出る近さまで来たら、あとは まっすぐ進む（そこからは、よけることも はじくことも できる）
        if (j.near) j.lead = 0;
        else {
          j.lead = Math.max(1.2, j.lead - m);
          const p = strPt(0.55), dx = p.x - j.x, dy = p.y - j.y, v = Math.min(1 / j.lead, 75 / (Math.hypot(dx, dy) || 1)), f = Math.min(1, m * 2.5);
          j.vx += (dx * v - j.vx) * f; j.vy += (dy * v - j.vy) * f;
        }
      }
      j.x += j.vx * m; j.y += j.vy * m; j.rot = j.flung ? j.rot + 9 * dt : Math.sin(j.t * 2) * 0.3;
      // コップより下まで落ちたものは、もう糸に当たらない。その場で消して、よけられたことを知らせる
      // （前は、自分の体と はしごのうしろに半分隠れたまま、ゆっくり落ちつづけていた）
      if (!j.flung && !j.gone && j.y > P.y + 44) {
        j.gone = 0.01; j.near = false; taught.junk = true; // 練習に来るのは1つだけ。よけたあとに、もう1つ来ないようにする
        if (state === 'play' && Math.abs(T) <= 1) { // 糸を張ったまま よけた人だけを ほめる。自分の顔と体に重ならない横に出す
          const d = j.x < P.x ? -1 : 1;
          score += 10; pop(Math.abs(j.x - P.x) < 96 ? P.x + d * 96 : j.x, Math.min(j.y, H - 90), 'よけた！', '#8ef0b4', 17);
        }
      }
      if (j.gone) { j.gone += dt / 0.4; if (j.gone >= 1) j.dead = true; }
      if (!j.flung && !j.gone && state === 'play') {
        const n = nearest(j.x, j.y);
        j.near = n.d < junkR(); // いま糸をはじけば、波が届く近さ
        if (n.d < 15) {
          j.dead = true; taught.junk = true;
          newLetter(j.ch, -1, roomAt(n.s, { junk: true }), { hop: 1, junk: true });
          popBy(j.x, j.y, '混線！', '#ffb3f0'); Snd.wrong();
        }
      }
    });
    junks = junks.filter(j => !j.dead && j.y < H + 40 && j.x > -60 && j.x < W + 60);
  }
  function updateCoins(dt) {
    coins.forEach(q => {
      q.t += dt; q.y += 62 * H / 720 * dt; q.x = clamp(q.x + Math.sin(q.t * 2.4) * 26 * dt, 24, W - 24);
      const r = (zen > 0 ? 44 : 22) * Math.sqrt(mods.reach);
      if (q.t < 0.3 || (nearest(q.x, q.y).d > r && Math.hypot(P.x - q.x, P.y - q.y) > r + 12)) return;
      q.dead = true; stats.coin++; score += 50; heal(8);
      Snd.gold(); Snd.rescue(); buzz(15); burst(q.x, q.y, '#ffd23f', 14); pop(q.x, q.y - 24, 'ご縁 +8', '#ffe45c', 22);
    });
    coins = coins.filter(q => !q.dead && q.y < H + 30);
  }
  // くるくる回る、穴のあいた金色の玉
  function drawCoins() {
    coins.forEach(q => {
      const w = Math.max(0.25, Math.abs(Math.cos(q.t * 2.6)));
      Art.el(c, q.x, q.y, 25, 25, 'rgba(255,236,130,' + (0.3 + Math.sin(time * 8) * 0.12) + ')');
      Art.el(c, q.x, q.y, 16 * w, 16, '#ffd23f', 3); Art.el(c, q.x, q.y, 5.5 * w, 5.5, '#7a4b12', 2);
      Art.text(c, 'ご縁', q.x, q.y + 29, 14, '#ffe45c', 'center', INK);
    });
  }
  function updateBolts(dt) {
    bolts.forEach(b => {
      b.t += dt;
      if (b.hit || b.t < 1.25) return;
      b.hit = true; flash = 0.3; shake = 7; Snd.thunder();
      pests.forEach(p => { if (p.state !== 'flung' && Math.abs(p.x - b.x) < 40) { fling(p); score += 30; pop(p.x, p.y - 26, 'まきぞえ！', '#ffe45c'); } });
      if (Math.abs(P.x - b.x) < 44) {
        stats.zap++;
        if (mods.rod) heal(mods.rod); else hurt(12, 'bolt');
        buzz(60); pop(P.x, P.y - 34, mods.rod ? 'ごちそうさま！' : 'ビリッ！', '#ffe45c', mods.rod ? 20 : 26); burst(P.x, P.y, '#ffe45c', 18);
        const l = letters.filter(q => q.state === 'on' && !q.junk)[0];
        if (l) { l.ch = '雷'; l.junk = true; l.gold = false; l.hop = 1; }
      } else { taught.bolt = true; score += 25; pop(P.x, P.y - 34, 'よけた！', '#8ef0b4', 20); }
    });
    bolts = bolts.filter(b => b.t < 1.55);
  }
  function spawn(dt) {
    if (sent >= chars.length) return; // 話し終わったら増やさない
    if (isTut()) { // 練習に来るのは、はじめての回のヘンな文字1つだけ。糸が張れて2文字目を話したら、糸のまん中へ飛んでくる
      if (gentle() && !taught.junk && !junks.length && sent >= 2 && Math.abs(T) <= 1) {
        const left = P.x > 200, j = { ch: pick(FIRST_JUNK), x: left ? -18 : W + 18, y: H * 0.4, vx: 0, vy: 0, t: 0, rot: 0, flung: false, dead: false, near: false, lead: 2.6 };
        const p = strPt(0.55); j.vx = (p.x - j.x) / j.lead; j.vy = (p.y - j.y) / j.lead;
        junks.push(j); Snd.tone(330, 0.18, 'triangle', 0.08, 220);
      }
      return;
    }
    if (learning()) return; // 糸を張りなおすことだけに集中してもらう
    pestT -= dt; junkT -= dt; coinT -= dt;
    if (coinT <= 0) { coinT = rnd(8, 12); coins.push({ x: clamp(P.x + (P.x > 200 ? -1 : 1) * rnd(50, 130), 40, W - 40), y: H * 0.34, t: 0 }); }
    if (pestT <= 0) {
      pestT = st.pestEvery * mods.pest * rnd(0.8, 1.2);
      if (pests.filter(p => p.state !== 'flung').length < (si >= 3 ? 3 : 2)) {
        const left = Math.random() < 0.5;
        // ふたごのUFOは、向きを変えられる所にとまる
        pests.push({ type: pick(st.pests), state: 'fly', s: st.gimmick === 'fork' ? rnd(0.3, forkEnd() - 0.03) : rnd(0.35, 0.75), x: left ? -30 : W + 30, y: H * rnd(0.32, 0.5), t: Math.random() * 3, busy: 0, sat: 0, rot: 0, vx: 0, vy: 0 });
      }
    }
    if (junkT <= 0) {
      junkT = st.junkEvery * rnd(0.75, 1.25);
      const left = P.x > 200 ? Math.random() < 0.65 : Math.random() < 0.35;
      const ch = st.echoJunk && Math.random() < 0.6 ? pick(chars) : pick(JUNK);
      const j = { ch: ch, x: left ? -18 : W + 18, y: H * rnd(0.32, 0.44), vx: (left ? 1 : -1) * rnd(30, 46), vy: rnd(40, 56), t: Math.random() * 3, rot: 0, flung: false, dead: false, near: false };
      // はじめての回の最初の1つは、糸のまん中へ まっすぐ向かわせる。よける・はじく・言葉がこわれる、のどれかを必ず体験してもらう
      // 飛んでいるあいだに コップが動いても外れないよう、近づくまでは糸を追いかける（updateJunks の lead）
      // 練習で はじけなかった人には、2件目でも もう一度ねらわせる
      if (gentle() && !taught.hit) { const p = strPt(0.55); j.lead = 4.2; j.vx = (p.x - j.x) / 4.2; j.vy = (p.y - j.y) / 4.2; }
      junks.push(j);
    }
    if (st.gimmick === 'bolt') {
      boltT -= dt;
      if (boltT <= 0) { boltT = rnd(3.6, 4.8); bolts.push({ x: clamp(P.x + rnd(-14, 14), 45, W - 45), t: 0, hit: false }); Snd.rumble(); }
    }
  }
  // 帯のまん中を保つとゲージがたまり、「以心伝心」になる
  function updateZen(dt) {
    if (zen > 0) { zen = Math.max(0, zen - dt); return; }
    if (sent < 1 || early() || isTut()) return;
    zenG = clamp(zenG + (Math.abs(T) < MID ? dt / 3.3 * mods.zenUp : -dt / 7), 0, 1);
    if (zenG < 1) return;
    zenG = 0; zen = 5 + mods.zen; stats.zen++; score += 100; heal(3);
    flash = 0.12; freeze = 0.08; Snd.zen(); buzz(40);
    for (let i = 1; i < 6; i++) { const p = strPt(i / 6); burst(p.x, p.y, pick(['#ffb3d9', '#ffe45c', '#8ef0b4', '#9be7ff']), 8); }
    pop(W / 2, H * 0.6, '以心伝心！', '#ffe45c', 34); pop(W / 2, H * 0.6 + 32, '点2倍・じゃま者も平気', '#fff', 16, true);
  }
  // 混みあい：しばらく進むと、少しのあいだ文字が逆もどりする
  function updateHold() {
    const was = hold;
    hold = st.gimmick === 'hold' && stT % 5.4 > 4;
    if (hold) emitT = Math.max(emitT, 0.3);
    if (hold && !was) Snd.busy();
  }
  // いねむり：ときどき寝てしまう。波が相手まで届くと起きる
  function wake(mine) {
    nap = false; napT = rnd(3.4, 4.8);
    pop(Q.x + 46, Q.y - 74, 'はっ！', '#ffe45c', 24); shake = Math.max(shake, 2);
    if (mine) { score += 30; taught.nap = true; Snd.rescue(); burst(Q.x, Q.y - 50, '#fff1a8', 10); }
  }
  function updateNap(dt) {
    if (st.gimmick !== 'doze') return;
    if (nap) {
      if (zen > 0) { wake(false); return; } // 寝ているあいだに以心伝心になったら、すぐ起きる
      if (Math.floor(napS / 1.4) !== Math.floor((napS + dt) / 1.4)) Snd.snore();
      napS += dt;
      if (napS > 5) wake(false);
      return;
    }
    if (zen > 0) return; // 以心伝心のあいだは、目がさえる
    napT -= dt;
    if (napT <= 0) { nap = true; napS = 0; Snd.snore(); }
  }
  // 風：1秒ほど前に向きを知らせてから、コップを上か下へ流す
  function updateWind(dt) {
    if (st.gimmick !== 'wind') { gust = 0; return; }
    const was = windT; windT += dt;
    if (was < 3.1 && windT >= 3.1) { windY = P.y > H * 0.82 ? -1 : P.y < H * 0.62 ? 1 : Math.random() < 0.5 ? -1 : 1; Snd.wind(); }
    gust = windT > 4 ? Math.max(0, Math.sin(Math.PI * (windT - 4) / 1.4)) : 0;
    if (windT > 5.4) { windT = 0; gust = 0; taught.wind++; }
    if (gust <= 0) return;
    P.y = clamp(P.y + windY * 88 * H / 720 * gust * mods.gust * dt, H * 0.52, maxY());
    letters.forEach(l => { if (l.state === 'fall') l.y += windY * 46 * gust * dt; });
    junks.forEach(j => { if (!j.flung) j.y += windY * 46 * gust * dt; });
    if (Math.abs(T) > 1) stats.wind += dt;
  }
  // 張りすぎると縁がへる。floor より下にはへらない
  function tension(dt, floor) {
    biting = false;
    if (T <= 1) { overT = Math.max(0, overT - dt * 2); return; }
    if (isTut()) return; // 練習では縁はへらない
    overT += dt; creakT -= dt;
    if (creakT <= 0) { creakT = 0.17; Snd.creak(); }
    if (overT < GRACE || Q.land > 0.15) return; // 先に警告だけ出す（とびうつった直後は、少し長く待つ）
    const lim = Math.min(en, floor), was = en;
    stats.creak += dt;
    // 1人目は、なれるまで減りをゆるくする。はじめての回は、もっとゆるく
    // ただし2件目は少し上げる（張りすぎが ほとんど損にならないと、下へ引っぱりきるだけで全部届いてしまう）
    hurt((clamp(T - 1, 0, 2.5) + 0.3) * (second() ? 5 : gentle() ? 3 : onFirst() || bridge() ? 5 : 10) * mods.tight * dt, 'tight');
    if (en < lim) { harm.tight -= lim - en; en = lim; } // 下限でもどしたぶんは、敗因に数えない
    biting = en < was;
  }

  // 外れていた糸が帯にもどった瞬間を、音と光の輪で知らせる
  function updateTaut(dt) {
    tautT = Math.max(0, tautT - dt * 2.4);
    if (state !== 'play' && state !== 'gift') { outT = 0; return; }
    if (Math.abs(T) > 1) { outT += dt; return; }
    tapN = 0;
    // 落ちる寸前の文字を、張りなおして助けたとき。糸の上の文字が多いほど得をする（1人目は見る物をへらすため出さない）
    if (outT > 0.3 && state === 'play' && !onFirst()) {
      const weak = letters.filter(l => l.state === 'on' && !l.junk && l.grip < 0.4);
      if (weak.length) {
        const l = weak[0], p = strPt(l.s);
        weak.forEach(q => { q.hop = 1; q.grip = Math.max(q.grip, 0.5); });
        score += 20 * weak.length; Snd.rescue(); popBy(p.x, p.y, weak.length > 1 ? 'セーフ！ ' + weak.length + '文字' : 'セーフ！', '#8ef0b4', 20);
      }
    }
    if (outT > 0.45) {
      if (state === 'play' && rec.life < 4 && (onFirst() || bridge())) keepT = 1.6;
      tautT = 1; buzz(12); burst(P.x, P.y, '#8ef0b4', 7);
      Snd.tone(660, 0.1, 'triangle', 0.11); Snd.tone(990, 0.16, 'triangle', 0.07);
    }
    outT = 0;
  }
  function drawTaut() {
    if (tautT <= 0) return;
    const u = 1 - tautT;
    c.save(); c.globalAlpha = tautT;
    c.beginPath(); c.arc(P.x, P.y, 20 + u * 46, 0, Math.PI * 2); c.lineWidth = 7 * tautT + 1; c.strokeStyle = '#d6ffe4'; c.stroke();
    c.restore();
  }

  // お題のすすみ具合。達成すると点と縁がもらえて、スタンプがふえる
  function updateOdai(dt) {
    odaiHop = Math.max(0, odaiHop - dt * 3);
    odaiShow = state === 'intro' ? 1.5 : Math.max(0, odaiShow - dt);
    if (!odai || odai.done || LIVE.indexOf(state) < 0) return;
    const n = Math.min(odai.n, stats[odai.k] || 0);
    if (n > odai.seen) { odai.seen = n; odaiHop = 1; odaiShow = 2.2; }
    if (n < odai.n) return;
    odai.done = true; rec.odai++; save();
    score += 500; heal(15); Snd.combo(); buzz(30);
    // 低い画面では、返事とおみやげの札のうしろに隠れない高さに出す
    const y = state === 'reply' && judge ? bonusY() : state === 'giftend' ? Math.max(H * 0.74, giftY() + 142) : H * 0.74;
    burst(W / 2, H - 30, '#ffd23f', 26); pop(W / 2, y, 'お題 達成！ +500', '#ffe45c', 27);
  }
  function drawOdai() {
    if (!odai || isTut()) return;
    // 相手の紹介のときと、数が進んだときだけ出す。いつも出すと、足もとにかぶって じゃまになる
    const a = state === 'intro' ? 1 : clamp(odaiShow * 2, 0, 1);
    if (a <= 0) return;
    const s = odai.done ? '★ お題 達成！' : 'お題：' + odai.t + ' ' + odai.seen + '/' + odai.n;
    const w = Array.from(s).length * 13 + 20, k = 1 + odaiHop * 0.12;
    c.save(); c.globalAlpha = a; c.translate(W / 2, H - 15); c.scale(k, k);
    Art.rr(c, -w / 2, -11, w, 22, 11); c.fillStyle = odai.done ? '#ffdf6b' : 'rgba(42,33,64,.82)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = odai.done ? INK : '#ffdf6b'; c.stroke();
    Art.text(c, s, 0, 1, 13, odai.done ? INK : '#fff');
    c.restore();
  }

  function update(dt) {
    time += dt; stT += dt;
    updateOdai(dt);
    pluckCd = Math.max(0, pluckCd - dt); shake = Math.max(0, shake - dt * 24); flash = Math.max(0, flash - dt); talk = Math.max(0, talk - dt * 3.5); reactT = Math.max(0, reactT - dt);
    if (ally) { ally.t += dt; if (ally.t > 1.8) ally = null; }
    enShow += (en - enShow) * Math.min(1, dt * 6);
    // 右上の点は、するすると数え上がる。採点で大きく入ったときに、ふえたことが目で分かる
    ptShow = score <= ptShow ? score : Math.min(score, ptShow + Math.max(40, (score - ptShow) * 8) * dt);
    callT = Math.max(0, callT - dt); keepT = Math.max(0, keepT - dt); enTip = Math.max(0, enTip - dt); nod = Math.max(0, nod - dt * 4.5);
    midG += ((state === 'play' && Math.abs(T) < MID ? 1 : 0) - midG) * Math.min(1, dt * 7);
    if (!taught.en && en < enWas && en > 0 && mode === 'main' && rec.life < 4 && (state === 'play' || state === 'reply')) { taught.en = true; enTip = 3.6; }
    enWas = en;
    if (state !== 'end' && state !== 'pick' && state !== 'ending') {
      if (state !== 'snap') { movePartner(dt); moveCup(dt); }
      calcT();
      moveBand(dt);
      updateTaut(dt);
      updateWaves(dt);
    }
    if (state === 'title') {
      // ずかんや電話帳を見ているあいだは、かわらない
      if (bookOpen) demoT = Math.min(demoT, DEMO - 0.4); else demoT += dt;
      if (demoT >= DEMO) demoNext();
      emitT -= dt;
      // ふだんは、ヘンな文字のまざった見本を1回流す。前の人生の伝言は、くり返し走る（こわれた所は紫の玉）
      const will = demoWill(), run = will ? willRun().concat({ ch: '、', ok: true }) : Array.from(DEMO_TALK[st.id][0]).map(ch => ({ ch: ch, ok: !JUNK_NOTE[ch] }));
      if (emitT <= 0 && (will || sent < run.length)) {
        const q = run[sent++ % run.length];
        emitT = will ? 0.57 : 0.43; newLetter(q.ch, sent, 0.02, { junk: !q.ok }); talk = 1;
      }
      updateLetters(dt, false);
      if (!will && sent >= run.length && !letters.length) {
        if (!demoSay) { demoSide = Q.x > 200 ? -1 : 1; nod = 1; }
        demoSay += dt;
      }
    } else if (state === 'intro') {
      if (!hello && stT > 0.6) { // 相手が、自分の声で電話に出る（前世からの伝言が聞こえているときは、だまっている）
        hello = true;
        const s = novice() ? HELLO[st.id][0] : pick(HELLO[st.id]), twin = st.gimmick === 'fork';
        if (!(mode === 'main' && si === 0 && rec.will)) Array.from(s).filter(ch => '「」！？〜 '.indexOf(ch) < 0).slice(0, 7).forEach((ch, j) => Snd.say(ch, st.partner, j * 0.13));
        // 相手の体（羽や たいこは、まん中から 56 まで広がる）の横に、画面のはしまでの すき間に入る大きさで出す
        // （前は いつも同じ場所と大きさで、8文字以上だと 天狗の羽に字が重なっていた）
        const n = Array.from(s).length, sz = twin ? 19 : Math.min(19, 136 / n);
        if (!note) pop(twin ? 200 : Q.x + (Q.x < 200 ? 1 : -1) * (56 + n * sz / 2), Q.y - (twin ? 100 : 40), s, '#fff', sz);
      }
      if (stT > (note ? 3.2 : gentle() ? 2.3 : 2.6)) startMsg(); // はじめての1人目は、読む言葉が短いので少し早く始める
    } else if (state === 'play') {
      emitT -= dt;
      updateZen(dt); updateHold(); updateNap(dt); updateWind(dt);
      if (Math.abs(T) <= 1) okT += dt;
      // 練習で、はじめて糸が張れたとき。自分で動かした人だけを、はっきりほめる（運ばれただけなら、ほめない）
      if (isTut() && !taught.own && okT >= 0.4) {
        taught.own = true;
        if (touched) { pop(P.x + (P.x < 200 ? 104 : -104), P.y - 46, 'ピンと 張れた！', '#8ef0b4', 24); Snd.rescue(); burst(P.x, P.y, '#ffe45c', 14); }
      }
      if (isTut() && (okT < 0.4 || Math.abs(T) > 1.1)) emitT = Math.max(emitT, 0.4); // 糸が張れるまで待つ
      else if ((gentle() || bridge()) && T < -1.1 && waitT < waitMax()) { waitT += dt; emitT = Math.max(emitT, 0.35); }
      offT = Math.abs(T) > 1.1 ? offT + dt : 0;
      updateTag(dt);
      if (sent < chars.length && emitT <= 0) { emitT = st.interval * (isTut() || (mi > 0 && !novice() && st.gimmick !== 'fork') ? 0.86 : 1); const ch = chars[sent++]; newLetter(ch, sent, 0.02, { to: sides[sent - 1] || 0 }); talk = 1; saidAt = time; Snd.say(ch); }
      if (T < -1) stats.slack += dt;
      spawn(dt);
      const done = sent >= chars.length;
      updateLetters(dt, done && !letters.some(l => l.state === 'on'));
      updatePests(dt); updateJunks(dt); updateBolts(dt); updateCoins(dt);
      tension(dt, onFirst() ? 25 : 0);
      if (en < 30) { beatT -= dt; if (beatT <= 0) { beatT = 0.55 + en / 60; Snd.heart(); } }
      if (en <= 0) snap();
      // 落ちたヘンな文字や、もう すくえない文字だけが残ったときは、下まで落ちるのを待たずに読み上げへ進む
      else if (done && !letters.some(l => l.state === 'on' || (!l.junk && !sunk(l))) && !pests.some(p => p.state === 'carry')) finishMsg();
    } else if (state === 'reply') {
      updatePests(dt); updateJunks(dt);
      // まず相手が、届いたとおりに声に出して読む
      while (!judge.open && judge.read < heard.length && stT >= judge.at[judge.read]) {
        const q = heard[judge.read++]; q.at = time; Snd.say(q.ch, st.partner);
        if (!q.ok) { shake = Math.max(shake, 3); face(2, 0.5); if (q.junk) { junkFx(q.ch, Q.x, Q.y - 8, 1); junkSnd(q.ch, 0.1); } }
      }
      if (!judge.open && stT >= judge.end) reveal();
      if (judge.open) {
        const rt = stT - judge.openT;
        if (rt >= 0.32 && !judge.hit) { judge.hit = true; shake = Math.max(shake, 3.5); buzz(18); Snd.tone(95, 0.12, 'square', 0.12); } // はんこが つく
        const n = Math.min(Array.from(judge.reply).length, Math.floor((rt - 0.1) * 24) + 1);
        if (n > judge.said) { judge.said = n; if (n % 2 === 1) Snd.partner(st.partner); }
        // 短い返事は早く、長い返事はゆっくり次へ。はじめての回の練習だけは、少し早く2件目へ進む
        if (rt > clamp(2.2 + Array.from(judge.reply).length * 0.08, 3, 5.6) * (gentle() && mi === 0 && judge.acc >= 0.999 ? 0.87 : 1)) afterReply();
      }
    } else if (state === 'gift') {
      emitT -= dt;
      offT = Math.abs(T) > 1.1 ? offT + dt : 0;
      // はじめての回は、糸を張りなおすまで 次の文字を少し待ってくれる
      if (gentle() && T < -1.1 && waitT < 5) { waitT += dt; emitT = Math.max(emitT, 0.35); }
      if (gift.out < gift.ch.length && emitT <= 0) {
        emitT = 0.45; newLetter(gift.ch[gift.out], gift.out, 0.98, { dir: -1, gift: true }); Snd.say(gift.ch[gift.out], st.partner); gift.out++;
      }
      updateLetters(dt, gift.out >= gift.ch.length && !letters.some(l => l.state === 'on'));
      tension(dt, 10);
      if (gift.out >= gift.ch.length && letters.every(sunk)) endGift();
    } else if (state === 'giftend') {
      if (stT > 4.6) nextStage(); // 3行を読み終えられる長さ。急ぐ人はタップで進める
    } else if (state === 'snap') {
      // 結び直しているあいだは、文字だけでなく じゃま者と ヘンな文字も ゆっくりにする
      // （前は カラスだけ ふつうの速さで、連打しているうちに 文字を持って逃げきっていた）
      const slow = tie ? dt * 0.2 : dt;
      updateLetters(slow, true); updatePests(slow); updateJunks(slow);
      if (tie) {
        tie.hop = Math.max(0, tie.hop - dt * 6);
        if (stT > TIE_T) { tie = null; stT = 1; Snd.drop(); }
      } else if (stT > 1.9) endGame(false);
    } else if (state === 'ending') {
      const n = clamp(Math.floor((stT - 0.2) / END_STEP), 0, route.length), s = judge.song;
      if (n > judge.n) {
        judge.n = n;
        const p = endPos(n - 1), q = judge.says[n - 1]; Snd.arrive(n * 2 - 1, st.scale); burst(p.x, p.y - 20, '#ffd23f', 12);
        if (q) Array.from(q.t).slice(0, 4).forEach((ch, j) => Snd.say(ch, STAGES[route[n - 1]].partner, 0.08 + j * 0.15));
      }
      if (s.n < s.list.length && stT >= s.t0 + s.n * s.beat) singNote(s);
      if (!judge.done && stT >= judge.fin) {
        judge.done = true; Snd.jingle(2);
        for (let i = 0; i < 4; i++) burst(rnd(60, 340), H * rnd(0.1, 0.3), pick(['#ff6b57', '#ffd23f', '#4d8df0', '#8ee6a0']), 18);
      }
      if (stT > judge.fin + 4.5) endGame(true);
    } else if (state === 'end') {
      if (countUp) {
        const k = clamp(stT / 0.9, 0, 1), n = Math.floor(k * 11);
        $('endScore').textContent = String(Math.round(score * k)); countUp = k < 1;
        if (score && n > tickN) { tickN = n; Snd.tone(420 + n * 45, 0.05, 'square', 0.022); }
        if (score && !countUp) Snd.gold();
      }
      // 迷伝言は、結果が出そろったところで1度だけ、相手の声で読み上げる
      if (!meiAuto && stT > 1.5) { meiAuto = true; if ($('ovCard').classList.contains('hide')) playMei(); }
      if (mode === 'call') partnerIcon($('soulCv'), callId, time, (rec.bond[callId] || 0) >= BOND_MAX ? 1 : 0);
      else soulIcon($('soulCv'), endSoul, time);
    }
    Snd.soft = state === 'reply' && !!judge && !judge.open; // 読み上げのあいだは伴奏を小さくして、声を聞かせる
    const chorus = state === 'ending' && stT > judge.song.t0 - 0.4 && !judge.done; // みんなで歌うあいだは、いつもの伴奏を止める
    if (state !== 'end' && state !== 'pick' && state !== 'snap' && !chorus) Snd.music(state === 'play' && lastCall() ? dt * 1.2 : dt, st.song, st.scale, state === 'ending' ? 0 : T, state !== 'play' ? 0 : zen > 0 ? 2 : combo >= 4 ? 1 : 0);
    parts.forEach(p => { p.t += dt; p.vy += (p.k ? p.g : 260) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k) p.rot += p.vr * dt; });
    parts = parts.filter(p => p.t < p.life);
    pops.forEach(p => { p.t += dt; p.y -= 32 / p.life * dt; });
    pops = pops.filter(p => p.t < p.life);
  }

  /* ---------- 描画 ---------- */
  // 端末の設定で「動きをへらす」にしている人には、画面のゆれを止め、光もひかえめにする
  const calm = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  // 帯は、コップのまわりだけを、ふちどりした「置き場所」として描く。コップを左右に動かすと ついてくる
  // （前は画面のはしまで緑に塗っていて、背景の色が変わっただけに見え、どこへ置けばよいかも分かりにくかった）
  // 長さは moveBand の bandH。糸が外れているあいだは少し長くして、見つけやすくする
  function padShape() {
    const a0 = 0.12 * Math.PI, a1 = 0.88 * Math.PI, da = bandH / L, mid = clamp(bandA, a0 + da, a1 - da);
    // タイトルの糸は短いので、そのままだと細い棒になる。「ここへ」の字が入る太さにする
    return { a0: a0, a1: a1, r: state === 'title' ? Math.max(24, L * zone) : L * zone, mid: mid, u0: mid - da, u1: mid + da };
  }
  // 置き場所の形。帯の幅そのままなので、この中にコップがあれば 糸は張れている
  function padPath(g) {
    c.beginPath();
    c.arc(Q.x, Q.y, L + g.r, g.u0, g.u1);
    c.arc(Q.x + Math.cos(g.u1) * L, Q.y + Math.sin(g.u1) * L, g.r, g.u1, g.u1 + Math.PI);
    c.arc(Q.x, Q.y, L - g.r, g.u1, g.u0, true);
    c.arc(Q.x + Math.cos(g.u0) * L, Q.y + Math.sin(g.u0) * L, g.r, g.u0 + Math.PI, g.u0 + Math.PI * 2);
    c.closePath();
  }
  // 置き場所を どれだけ こく見せるか。糸が張れて落ちついているときは 0、帯のふちに近づくほど ふえて、外れると 1
  // （コップが中にあるあいだも こく塗っていると、自分の頭や うでの飾りのように見えた）
  const padInk = () => (Math.abs(T) > 1 ? 1 : Math.max(clamp((Math.abs(T) - 0.68) / 0.27, 0, 1), clamp(bandOut, 0, 1)));
  // 自分の体に隠れた所のふちを、体の手前に 細い点線でつなぐ。体の飾りではなく、うしろにある「場所」だと分かるようにする
  // （顔の上には引かない。糸と文字の玉がある コップより上にも引かない）
  function drawPadFront() {
    if (goal || ['intro', 'play', 'gift'].indexOf(state) < 0) return;
    if (state === 'intro' && isTut()) return; // 練習の紹介では、置き場所は体の横にある。ひじの所に 短い点線だけが残って、ごみのように見えた
    // 糸が張れて落ちついているあいだは、描かない（体に ひもが巻きついたように見えた。前は 2回目の人生からは うすく残していた）
    const k = padInk();
    if (k < 0.03) return;
    const up = Art.lift(P.y, H), hx = P.x + side * (26 + up * 0.5), hy = P.y + 50 - up;
    c.save();
    c.beginPath(); c.rect(Math.min(hx, P.x) - 46, P.y + 8, Math.abs(hx - P.x) + 92, 150); c.clip();
    c.beginPath(); c.rect(-20, -20, W + 40, H + 40); c.moveTo(hx + 33, hy); c.arc(hx, hy, 33, 0, Math.PI * 2); c.clip('evenodd');
    c.globalAlpha = k;
    padPath(padShape()); c.setLineDash([7, 6]);
    c.lineWidth = 5; c.strokeStyle = 'rgba(10,85,65,.5)'; c.stroke(); c.lineWidth = 2.6; c.strokeStyle = 'rgba(141,255,184,.9)'; c.stroke();
    c.restore();
  }
  function drawBand() {
    if (goal) return; // 点線の丸が出ているあいだは、丸そのものが緑の置き場所になる（drawTarget）。2つ重ねて出さない
    // light は 下のほうが明るい場所。warm は 下のほうが赤・茶・むらさきの場所（緑をそのまま重ねると、灰色や茶色に にごる）
    const on = T >= -1 && T <= 1, light = ['town', 'next', 'yest', 'gran', 'yama', 'cloud', 'moon'].indexOf(st.id) >= 0, warm = ['town', 'yama', 'yest'].indexOf(st.id) >= 0;
    const g = padShape(), a0 = g.a0, a1 = g.a1, r = g.r, cap = r / L, mid = g.mid, u0 = g.u0, u1 = g.u1;
    c.save();
    // 帯のつづきは、置き場所の両わきの 小さな点だけで見せる（横へ動かすときの道しるべ）。はなれるほど小さく うすくする
    // （前は点線が画面のはしからはしまで通り、自分の体と町に重なっていた）
    // 練習と、はじめての回の1人目では出さない（置き場所だけを見てもらう。片側だけに残った点が、自分の顔から出た 息のように見えた）
    if (state !== 'title' && !isTut() && !gentle()) {
      // 画面のはしで 3つならばない側には、1つも出さない（1つだけ残ると、ごみのように見えた）
      const room = [-1, 1].filter(d => {
        const a = d < 0 ? u0 - cap - 40 / L : u1 + cap + 40 / L, x = Q.x + Math.cos(a) * L;
        return a >= a0 && a <= a1 && x >= 8 && x <= W - 8;
      });
      for (let i = 0; i < 6; i++) room.forEach(d => {
        const a = d < 0 ? u0 - cap - (12 + i * 14) / L : u1 + cap + (12 + i * 14) / L, k = 1 - i / 7;
        if (a < a0 || a > a1) return;
        const x = Q.x + Math.cos(a) * L, y = Q.y + Math.sin(a) * L;
        if (x < 8 || x > W - 8) return; // 画面のはしで 半分に切れた点を のこさない
        Art.el(c, x, y, 1.6 + 3.4 * k, 1.6 + 3.4 * k, 'rgba(10,85,65,' + (0.7 * k).toFixed(2) + ')');
        Art.el(c, x, y, 0.6 + 2.4 * k, 0.6 + 2.4 * k, 'rgba(190,255,215,' + (0.95 * k).toFixed(2) + ')');
      });
    }
    padPath(g);
    // 張れているあいだは 塗りをほとんど消して、ふちだけにする（0.05 が いちばんうすいとき）
    // （前の 0.35 では、うすい緑が夕焼けや家なみの色とまざって、灰色や黄土色に にごって見えた）
    // タイトルでは「みどりへドラッグ」と書いてあるので、緑に見えるこさで塗る
    // 塗りは「ほとんどなし」か「はっきり緑」のどちらかに早く切りかえる（とちゅうの うすさが長くつづくと、
    // 話し始めや ふちの近くで、背景とまざった灰色のかたまりに見えた）
    const ink = padInk();
    // （0.85 と うすいほうの緑では、夕日に重なった所が黄土色に くすんでいた。紹介の画面と同じ緑にそろえる）
    const vivid = state === 'title' || !on;
    c.globalAlpha = Math.max(state === 'title' ? 1 : 0, 0.05 + 0.95 * clamp((ink - 0.45) / 0.35, 0, 1));
    // 町・山・昨日は、背景の色を先に うすい緑でおおって、緑をにごらせない
    if (warm) { c.fillStyle = 'rgba(215,255,225,.38)'; c.fill(); }
    // 糸が外れているあいだは、行き先として見つけてもらうために、張れているときより こくする
    c.fillStyle = warm ? (vivid ? 'rgba(50,240,130,.66)' : 'rgba(60,238,135,.52)') : light ? (vivid ? 'rgba(30,210,125,.55)' : 'rgba(30,205,125,.42)') : (vivid ? 'rgba(90,240,160,.44)' : 'rgba(90,240,160,.32)'); c.fill();
    c.globalAlpha = 1;
    // ふちは、こい線に明るい緑を重ねる。どの背景でも形が分かる。外れているあいだは、ゆっくり脈をうつ
    // 通話中に張れて落ちついているあいだは、ふちも少し細く うすくする（太いふちが 自分の頭の飾りに見えないように）
    // はじめての回では もっとうすくする（細い輪が、頭と うでを囲む 投げ輪のように見えた）。外れそうになると、もとのこさに もどる
    const beat = calm ? 0 : bandOut * (1 + Math.sin(time * 6)) * 0.9, firm = state === 'title' || (state === 'intro' && isTut()) ? 1 : ink, low = novice() ? 0.25 : 0.72, dark = novice() ? 0 : low;
    // うすくしているあいだは、下にしく こい線を消し、上の線も 白に近い緑にする（緑のまま うすくすると、夕焼けや家なみとまざって 灰色のよごれに見えた）
    // 外れそうになるほど（firm が 1 に近づくほど）、もとの緑にもどる
    const pale = novice() ? 1 - firm : 0, soft = 'rgb(' + Math.round(141 + 93 * pale) + ',255,' + Math.round(184 + 58 * pale) + ')';
    c.globalAlpha = dark + (1 - dark) * firm;
    c.lineJoin = 'round'; c.lineWidth = 5.6 + 1.4 * firm + beat; c.strokeStyle = 'rgba(10,85,65,.9)'; c.stroke();
    c.globalAlpha = low + (1 - low) * firm;
    c.lineWidth = 3 + 0.8 * firm + beat; c.strokeStyle = vivid ? '#35e885' : soft; c.stroke();
    c.globalAlpha = 1;
    // 外れそうになったら、近づいている側のふちだけを黄色く光らせる（上のふち＝ゆるむ、下のふち＝張りすぎ）
    // 外れてから札で知らせるだけだと、直すのが いつも一歩おくれる
    const risk = on && (state === 'play' || state === 'gift') ? clamp((Math.abs(T) - 0.68) / 0.27, 0, 1) : 0;
    if (risk > 0) {
      c.beginPath(); c.arc(Q.x, Q.y, L + (T > 0 ? r : -r), u0, u1); c.lineCap = 'round'; c.globalAlpha = risk;
      c.lineWidth = 9; c.strokeStyle = INK; c.stroke(); c.lineWidth = 5.4; c.strokeStyle = '#ffe45c'; c.stroke(); c.globalAlpha = 1;
    }
    // まん中のすじ。ここを保つと文字が金色になる
    // 練習では金文字を作らないので、すじも出さない（緑の帯だけを見てもらう）
    // 1人目で糸が外れているあいだも出さない（点線の丸だけを見てもらう）
    // おみやげの文字は金色にならないので、おみやげのあいだも出さない
    // タイトルでも出さない（「みどりへドラッグ」と書いてあるので、緑の形だけを見せる）
    // はじめての回の1人目でも出さない（すじの意味を まだ説明していないうえ、半分が頭のうしろに隠れて、手から出た棒のように見えた。
    // まん中を保っていることは、糸が金色に光ることで分かる）
    if (!isTut() && !gentle() && state !== 'gift' && state !== 'title' && !(state === 'play' && onFirst() && rec.life < 4 && Math.abs(T) > 1.1)) {
      // 細い線にする（前は 金色になる幅いっぱいに うすく塗っていて、すじではなく 黄色いかたまりに見えた）
      // まん中を保っているあいだは、線が太く明るくなる
      const mid0 = Math.abs(T) < MID;
      c.beginPath(); c.arc(Q.x, Q.y, L, u0, u1); c.lineCap = 'round';
      c.lineWidth = mid0 ? 8 : 6; c.strokeStyle = 'rgba(10,85,65,.45)'; c.stroke();
      c.lineWidth = mid0 ? 4.6 : 2.8; c.strokeStyle = mid0 ? '#ffe45c' : 'rgba(255,236,140,.9)'; c.stroke();
    }
    c.restore();
    // 練習の紹介では、緑の形が何かを 言葉でも教える（形だけだと、背景のもようのように見える）
    if (state === 'intro' && isTut()) Art.text(c, 'コップを ここへ', Q.x + Math.cos(mid) * L,Q.y + Math.sin(mid) * L, 16, '#fff', 'center', '#0a5541');
    // タイトルでも、説明の「みどり」が この形のことだと分かるようにする（電話のときの丸と同じ言葉）
    if (state === 'title') Art.text(c, 'ここへ', Q.x + Math.cos(mid) * L, Q.y + Math.sin(mid) * L, 15, '#fff', 'center', '#0a5541');
  }
  function tracePts(pts) {
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
    c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
  }
  function strokePts(pts) {
    const wide = Math.min(3, threads.length * 0.6);
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    // 張りすぎは細く、ゆるいときは太く見せる
    const fat = torn() ? 0 : T > 1 ? -1.4 : T < -1 ? 1.2 : 0;
    // まん中を保っているあいだは、糸のまわりが金色に光る
    if (midG > 0.04 && state === 'play' && zen <= 0) { tracePts(pts); c.lineWidth = 17 + Math.sin(time * 7) * 2; c.strokeStyle = 'rgba(255,224,90,' + (0.5 * midG).toFixed(3) + ')'; c.stroke(); }
    tracePts(pts); c.lineWidth = 7.5 + wide + fat; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 3.8 + wide + fat;
    if (!torn() && T > 1) { c.strokeStyle = Math.sin(time * 40) > 0 ? '#ff3b30' : '#ff9a86'; c.stroke(); }
    else {
      const love = zen > 0 && state === 'play';
      if (love) { c.lineWidth += 1.6; c.strokeStyle = 'hsl(' + Math.round(time * 320 % 360) + ',95%,74%)'; } else c.strokeStyle = T < -1 && !torn() ? '#8fc4f5' : '#fff6e0';
      c.stroke();
      // えらんだ糸が、よりあわさって見える
      c.lineCap = 'butt';
      const n = threads.length;
      if (!love) threads.forEach((th, i) => { c.setLineDash([9, 9 * n]); c.lineDashOffset = -i * 9 - (n > 0 ? 9 : 0); c.strokeStyle = th.col; c.stroke(); });
      c.setLineDash([]);
    }
    if (threads.some(q => q.id === 'wool')) {
      c.beginPath();
      for (let i = 2; i < pts.length - 1; i += 3) { const a = i * 2.4; c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[i].x + Math.cos(a) * 9, pts[i].y + Math.sin(a) * 6); }
      c.lineWidth = 1.6; c.strokeStyle = '#ff9f7a'; c.stroke();
    }
    if (threads.some(q => q.id === 'natto')) {
      c.beginPath();
      for (let i = 5; i < pts.length - 3; i += 9) { const h = 13 + Math.sin(time * 2 + i) * 6; c.moveTo(pts[i].x, pts[i].y); c.quadraticCurveTo(pts[i].x + 10, pts[i].y + h * 1.6, pts[i + 3].x, pts[i + 3].y); }
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(230,196,106,.9)'; c.stroke();
    }
    c.restore();
  }
  function drawString() {
    const a = [], b = [], N = 64;
    if (torn()) {
      const k = (state === 'end' ? 1 : Math.min(1, stT * 1.4)) * (tie ? 1 - tie.n / TIE_N * 0.9 : 1), cut = 0.5 * (1 - k * 0.8);
      for (let i = 0; i <= 20; i++) {
        const u = i / 20, wob = Math.sin(u * 9 + time * 12) * 26 * k * u;
        const p = strPt(u * cut), q = strPt(1 - u * cut);
        a.push({ x: p.x + wob, y: p.y + u * u * 60 * k }); b.push({ x: q.x - wob, y: q.y + u * u * 60 * k });
      }
      strokePts(a); strokePts(b);
      return;
    }
    waves.forEach(w => {
      if (w.p > 1) return;
      const p = strPt(w.p), r = 20 * Math.sqrt(mods.wave);
      // はじいた波は、糸を走る火花にする（まるい光だと、町の太陽と まぎらわしい）
      const ray = i => { const a = i * Math.PI / 4 + w.p * 5, r1 = r * (i % 2 ? 1.25 : 1.6); return [[p.x + Math.cos(a) * r * 0.8, p.y + Math.sin(a) * r * 0.8], [p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1]]; };
      for (let i = 0; i < 8; i++) Art.line(c, ray(i), INK, 6.4);
      for (let i = 0; i < 8; i++) Art.line(c, ray(i), '#ffe45c', 3.2);
      Art.el(c, p.x, p.y, r * 0.5, r * 0.5, '#fff7c0', 2.6);
    });
    for (let i = 0; i <= N; i++) a.push(strPt(i / N));
    strokePts(a);
    // 結び直した所には、結び目がのこる
    if (knot) { const p = strPt(0.5); [-1, 1].forEach(d => Art.poly(c, [[p.x, p.y], [p.x + d * 15, p.y - 9], [p.x + d * 15, p.y + 9]], '#ff4d6d', 2.6)); Art.el(c, p.x, p.y, 5, 5, '#ff4d6d', 2.6); }
    // 合体した糸は、星が流れる
    if (fused.length) for (let i = 0; i < 2 + fused.length; i++) {
      const p = strPt((time * 0.32 + i / (2 + fused.length)) % 1), r = 8 + Math.sin(time * 8 + i * 2) * 3, n = r * 0.3, s = [];
      for (let j = 0; j < 8; j++) { const q = j * Math.PI / 4 + time, k = j % 2 ? n : r; s.push([p.x + Math.cos(q) * k, p.y + Math.sin(q) * k]); }
      Art.poly(c, s, i % 2 ? '#fff7c0' : '#ffb3d9', 1.6);
    }
  }
  // 言葉のとちゅうで切れないよう、なるべく空白や「。」のうしろで改行する。それで4行以上になるときは、つめて改行する
  function wrapText(s, n) {
    const r = wrapBy(s, n, true);
    return r.length > 3 ? wrapBy(s, n, false) : r;
  }
  // 空白のあとの「…」は、次の言葉の頭（「となり！ …しゃべりすぎた」）。行の終わりに「…」だけ残さず、次の行へ送る
  function leadDots(q, i) {
    if (q[i] !== '…') return false;
    while (i > 0 && q[i - 1] === '…') i--;
    return i > 0 && q[i - 1] === ' ';
  }
  function wrapBy(s, n, soft) {
    const a = Array.from(s), r = [];
    while (a.length) {
      const q = a.splice(0, n);
      // 「」」や「、」が行の頭に来ないように、前の行へ入れる
      while (a.length && q.length < n + 2 && q[q.length - 1] !== ' ' && '」）！？。、…ーっゃゅょ〜'.indexOf(a[0]) >= 0) q.push(a.shift());
      if (soft && a.length && a[0] !== ' ' && (' 。！？」…'.indexOf(q[q.length - 1]) < 0 || leadDots(q, q.length - 1))) {
        let low = n - 7;
        for (let k = q.length - 2; k >= low && k > 0; k--) {
          if (leadDots(q, k)) { low = Math.min(low, k - 1); continue; } // この「…」の前の空白までは さがす
          if (' 。！？」…'.indexOf(q[k]) < 0 || (q[k] !== ' ' && '」）！？。、…ーっゃゅょ〜'.indexOf(q[k + 1]) >= 0)) continue;
          a.unshift.apply(a, q.splice(k + 1));
          break;
        }
      }
      if (a.length && q.length > 1 && q[q.length - 1] === '「') a.unshift(q.pop()); // 行の終わりに「 だけ残さない
      while (q.length > 1 && q[q.length - 1] === ' ') q.pop();
      if (a[0] === ' ') a.shift();
      r.push(q.join(''));
    }
    if (r.length > 1 && r[r.length - 1].length === 1) { const x = r.pop(); r[r.length - 1] += x; }
    return r;
  }
  // 返事の中で赤くする文字の印。words に出てくる所を true にする（空白は改行で消えるので、数えない）
  function hotMarks(s, words) {
    const a = Array.from(s).filter(ch => ch !== ' '), m = [];
    words.forEach(w => {
      const q = Array.from(w);
      for (let i = 0; q.length && i + q.length <= a.length; i++) if (q.every((ch, j) => a[i + j] === ch)) q.forEach((ch, j) => { m[i + j] = true; });
    });
    return m;
  }
  function bubble(s, x, y, tailX, tailY, shown, hot) {
    // 幅は、文字の本当の幅に合わせる（しっぽが はみ出さないよう、短い返事でも 164 はとる）
    const ls = wrapText(s, 15), tw = Math.max.apply(null, ls.map(q => Art.wide(c, q, 18))), w = Math.min(W - 16, Math.max(130, tw) + 34), h = ls.length * 25 + 22;
    const bx = clamp(x - w / 2, 8, W - 8 - w);
    Art.poly(c, [[tailX - 10, y + 6], [tailX + 10, y + 6], [tailX, tailY]], '#fff', 3);
    Art.rr(c, bx, y, w, h, 16); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = '#fff'; c.fillRect(tailX - 7, y + 2, 14, 7);
    let left = shown, n = 0; // n は、空白をのぞいて何文字目か
    ls.forEach((q, i) => {
      let tx = bx + (w - tw) / 2, run = '', red = false;
      // 同じ色がつづくぶんを、まとめて描く
      const put = () => { if (run) { Art.text(c, run, tx, y + 24 + i * 25, 18, red ? '#d92f25' : INK, 'left'); tx += Art.wide(c, run, 18); run = ''; } };
      Array.from(q).forEach(ch => {
        const r = ch === ' ' ? red : !!(hot && hot[n]);
        if (ch !== ' ') n++;
        if (left-- <= 0) return;
        if (r !== red) { put(); red = r; }
        run += ch;
      });
      put();
    });
    return h;
  }
  // cols を渡すと、その文字数ぶんの幅で左からならべる（上下の段の文字を、たてにそろえて見くらべやすくする）
  // tag（言葉と色）を渡すと、段の名前のかわりに 色つきの札を出す。同じ色の文字が何なのかを、言葉で教える
  function row(label, list, y, big, cols, tag) {
    const n = Math.max(1, cols || list.length), w = Math.min(big, 292 / n), x0 = 226 - w * (n - 1) / 2;
    if (tag) { Art.rr(c, 14, y - 11, 65, 21, 7); c.fillStyle = tag[1]; c.fill(); Art.text(c, tag[0], 46.5, y, fitSz(tag[0], 13.5, 59), '#fff'); }
    else Art.text(c, label, big > 20 ? 25 : 18, y, 14.5, '#4a3f63', 'left'); // 上下の段の名前も、左のはしをそろえる
    // はずんで大きくなった文字があるときは、大きくなったぶんだけ となりの字を よける
    // （前は 紙の色のふちをつけて上に描いていたが、読み上げの「いつ」の「い」が、「つ」のふちに けずられて欠けて見えた）
    // 全部がいっしょに はずむときは、よける場所がないので そのまま
    const sz = Math.min(big, w * 1.02), grow = q => Math.max(0, (q.s || 1) - 1) * sz / 2, all = list.every(q => grow(q) > 0.5);
    list.forEach((q, i) => {
      const dx = all ? 0 : clamp(list.reduce((m, o, j) => m + (j === i ? 0 : (j < i ? 1 : -1) * grow(o)), 0), -12, 12);
      Art.text(c, q.ch, clamp(x0 + i * w + dx, 80 + sz / 2, W - 18 - sz / 2), y, sz * (q.s || 1), q.col, 'center');
    });
  }
  // 「伝えたい」の i 番目の文字の色。いま落ちている（まだ すくえる）文字は青、なくした文字は うすい茶色にして、
  // 糸の下を落ちている玉が どの字なのかを、お手本の上でも分かるようにする（うすい茶色は、返事の札の「届かなかった文字」と同じ）
  const FALLING = '#1f66c0';
  function wantCol(i) {
    if (i >= sent) return INK;
    const l = letters.filter(q => q.idx === i + 1 && !q.gift)[0], held = pests.some(p => p.load && p.load.idx === i + 1);
    if (held || (l && l.state === 'fall' && !l.junk && !sunk(l))) return FALLING;
    return came[i + 1] || (l && l.state !== 'fall') ? '#6b5e82' : '#94805f';
  }
  function drawHUD() {
    const low = en < 30 && Math.sin(time * 10) > 0;
    Art.rr(c, 10, 10, 178, 28, 14); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 3; c.strokeStyle = low ? '#ff3b30' : INK; c.stroke();
    // 練習の紹介のあいだに、左上のゲージが何かを先に教える。上のらんは まだ「・」だけなので、かわりに出す
    const first = state === 'intro' && isTut();
    if (enTip > 0 || first) { Art.rr(c, 6, 6, 186, 36, 18); c.lineWidth = 3.5; c.strokeStyle = Math.sin(time * 12) > -0.3 ? '#ffe45c' : '#fff'; c.stroke(); } // はじめて縁がへったとき、ゲージを目立たせる
    Art.text(c, '縁', 27, 25, 17, '#c33a4b');
    Art.rr(c, 42, 18, 136, 12, 6); c.fillStyle = '#d9cbb0'; c.fill();
    if (enShow > 1) { Art.rr(c, 42, 18, 136 * enShow / 100, 12, 6); c.fillStyle = en < 30 ? '#ff3b30' : '#ff6b8a'; c.fill(); }
    // 練習のあいだは、点と「何人目か」を出さない。はじめて届いて点が入ったときに、いっしょに出る
    const gain = clamp((score - ptShow - 30) / 300, 0, 1); // 大きく ふえているあいだは、黄色く 少し大きくなる
    if (!isTut()) Art.text(c, Math.floor(ptShow) + '点', 342, 25, 17 * (1 + gain * 0.14), gain > 0 ? '#ffe45c' : '#fff', 'right', INK);
    // 採点のときは、点の下に「+○」を出す。右上の点へ入っていくぶんだけ、へっていく（上のらんを しまっているので空いている）
    if (state === 'reply' && judge && judge.open && gain > 0) Art.text(c, '+' + Math.ceil(score - ptShow), 342, 50, 17, '#8ef0b4', 'right', INK);
    // いま何人目か（電話帳では何件目か）。糸でつながった玉が、終わるたびにうまる
    // はじめての回は、玉は2人目から（1人目のあいだは、見る物をへらす）
    if (isTut() || gentle()) { /* 出さない */ } else if (mode === 'endless') Art.text(c, (si + 1) + '人目', 226, 25, 14, '#ffe45c', 'center', INK);
    else {
      const n = mode === 'call' ? msgs.length : route.length, k = mode === 'call' ? mi : si;
      if (n > 1) Art.line(c, [[204, 25], [204 + (n - 1) * 17, 25]], INK, 4);
      for (let i = 0; i < n; i++) { const r = i === k ? 6.4 + Math.sin(time * 5) * 0.7 : 5; Art.el(c, 204 + i * 17, 25, r, r, i < k ? '#ff6b8a' : i === k ? '#ffe45c' : '#8d80a8', 2.4); }
    }
    if (state === 'reply' || first) { // 返事の札に同じ文が出るので、上のらんは しまう。空いた所に、縁の説明を出す
      if (enTip > 0 || first) {
        const s = first ? 'これが「縁」。0になると 終わり' : EN_TIP, w = Art.wide(c, s, 14.5) + 26;
        Art.poly(c, [[20, 52], [36, 52], [28, 43]], '#ffdf6b', 2.6);
        Art.rr(c, 10, 50, w, 28, 10); c.fillStyle = '#ffdf6b'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
        Art.text(c, s, 10 + w / 2, 65, 14.5, INK);
      }
      return;
    }
    Art.rr(c, 10, 46, W - 20, 54, 12); c.fillStyle = 'rgba(255,246,224,.93)'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    if ((state === 'gift' || state === 'giftend') && gift) {
      // まだのぶんは、電話のときと同じ「・」。あと何文字かが分かる。うけとった文字は ぽんと はずむ
      row('おみやげ', gift.ch.map((ch, i) => (gift.got[i] ? { ch: ch, col: '#c33a4b', s: 1 + Math.max(0, 0.3 - (time - (gift.at[i] || 0))) * 2 } : { ch: '・', col: '#7d6c90' })), 61, 20);
      const over = state === 'giftend'; // 終わったあとまで「うけとろう」と言わない
      Art.text(c, !over ? '糸を張ったまま 全文字うけとろう' : gift.full ? 'ぜんぶ うけとった！' : gift.n + '/' + gift.ch.length + '文字 うけとった', 226, 86, 14, over && gift.full ? '#12805a' : '#4a3f63');
      return;
    }
    // 話し終えた文字も、お手本として読めるこさにする
    const cols = Math.max(chars.length, heard.length);
    // いま話した文字は、ぽんと はずむ。どこまで話したかが、お手本の上でも分かる
    // 大きく出た言葉が らんに着いたときも、全部の文字が1度はずむ
    // 札が着くまでは「・」にしておく（同じ言葉が2か所に出ると、どちらを見ればいいか迷う）
    const hide = state === 'intro' || callT > 0, t0 = isTut() ? 0 : callLen;
    const land = state === 'play' && stT >= t0 ? Math.max(0, 0.3 - (stT - t0)) : 0;
    const want = chars.map((ch, i) => (hide ? { ch: '・', col: '#a08fae' } : { ch: ch, col: wantCol(i), s: 1 + Math.max(land, i === sent - 1 ? Math.max(0, 0.3 - (time - saidAt)) * 1.4 : 0) }));
    // 青い文字があるあいだは、段の名前を 同じ青の札にかえて「落とした」と言う（カラスが持っているだけなら「とられた」）
    row('伝えたい', want, 61, 20, cols, want.some(q => q.col === FALLING) ? [fallen() ? '落とした' : 'とられた', FALLING] : null);
    // まだ届いていないぶんは「・」。あと何文字かが、ひと目で分かる
    const got = heard.map(q => ({ ch: q.ch, col: q.junk ? '#8a3bb5' : q.right ? '#12805a' : '#c9621a', s: 1 + Math.max(0, 0.3 - (time - (q.born || -9))) * (q.right ? 1.6 : 3) }));
    while (got.length < chars.length) got.push({ ch: '・', col: '#a08fae' });
    // まちがって届いた文字があれば、その文字と同じ色の札で 何がいけなかったかを しばらく言う
    const bad = heard.filter(q => !q.right && time - (q.born || -9) < 2.6).pop();
    row('届いた', got, 85, 20, cols, !bad ? null : !bad.junk ? ['順番ちがい', '#c9621a'] : [JUNK_NOTE[bad.ch] ? 'ヘンな字' : 'ちがう字', '#8a3bb5']);
  }
  // 届ける言葉の札の、まん中の高さ（札は 上下に31ずつ）。緑の置き場所とコップを隠さないよう、画面のまん中に出す
  // （前は H * 0.58 で、コップが画面のはしに寄っていると 置き場所の上半分が隠れていた）
  // 低い画面では、いちばん下までゆれた相手のコップより下にする
  const callY = () => Math.max(H * 0.5, baseY() + swayY() + 52);
  // 届ける言葉を まん中に大きく出し、上の「伝えたい」のらんへ飛ばす
  function drawCall() {
    if (callT <= 0) return;
    const t = callLen - callT, g = clamp(t * 7, 0, 1), f = clamp((t - callLen + 0.35) / 0.35, 0, 1), e = f * f, y0 = callY();
    const s = '「' + cur.t + '」', sz = fitSz(s, 27, 330), w = Math.max(Art.wide(c, callTop, 15) + 30, Array.from(s).length * sz + 26), z = (0.5 + g * 0.5 + Math.sin(Math.PI * g) * 0.1) * (1 - 0.55 * f);
    // 上のらんへ飛ぶときは、相手の顔を隠さないよう、空いている側へふくらんで よける
    if (f <= 0) callDir = Q.x < W / 2 ? 1 : -1;
    const hw = w / 2 * z + 4, x = clamp(W / 2 + 26 * e + callDir * 130 * Math.sin(Math.PI * e), hw, W - hw);
    c.save(); c.globalAlpha = g * (1 - e * 0.7); c.translate(x, y0 + (66 - y0) * e); c.scale(z, z);
    Art.rr(c, -w / 2, -31, w, 62, 16); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = INK; c.stroke();
    Art.text(c, callTop, 0, -16.5, 15, '#c33a4b');
    Art.text(c, s, 0, 10, sz, INK);
    c.restore();
  }
  function drawIntro() {
    // 練習では、帯のすぐ下に自分のコップがある。ひとことの札は出さず、帯の1行目に入れる
    const k = clamp(stT * 4, 0, 1), y = introY(), x = (1 - k) * -W, top = isTut() && note ? note : st.no;
    c.save(); c.translate(x, 0);
    c.fillStyle = 'rgba(42,33,64,.88)'; c.fillRect(0, y - 62, W, 124);
    c.fillStyle = '#ff6b57'; c.fillRect(0, y - 66, W, 5); c.fillRect(0, y + 61, W, 5);
    Art.text(c, top, W / 2, y - 38, fitSz(top, 16, 376), '#ffdf6b');
    Art.text(c, st.name + ' へ', W / 2, y - 4, 32, '#fff');
    const tip = isTut() ? '「' + cur.t + '」を 順番どおり届けよう' : st.hint;
    Art.text(c, tip, W / 2, y + 36, fitSz(tip, 16, 376), '#d9f7e6');
    c.restore();
    if (note && !isTut() && stT > 0.25) {
      const g = clamp((stT - 0.25) * 6, 0, 1), sz = Math.min(18, 340 / Array.from(note).length), w = Art.wide(c, note, sz) + 34, ny = y + 92;
      c.save(); c.translate(W / 2, ny); c.scale(1 + (1 - g) * 0.6, 1 + (1 - g) * 0.6); c.globalAlpha = g;
      Art.rr(c, -w / 2, -19, w, 38, 19); c.fillStyle = '#ffdf6b'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
      Art.text(c, note, 0, 1, sz, INK); c.restore();
    }
  }
  function drawReply() {
    const k = clamp((stT - 0.15) * 5, 0, 1);
    if (k <= 0 || !judge) return;
    c.save(); c.globalAlpha = k;
    const rt = judge.open ? stT - judge.openT : 0;
    // 相手が動いても、読む文は動かさない
    const top = baseY() + 30, y = replyY();
    if (judge.open && rt > 0.1) { // 空のふきだしを見せないよう、文字といっしょに ぽんと出す
      const g = clamp((rt - 0.1) * 7, 0, 1), z = 0.5 + g * 0.5 + Math.sin(Math.PI * g) * 0.08;
      c.save(); c.translate(Q.x, top); c.scale(z, z); c.translate(-Q.x, -top);
      bubble(judge.reply, W / 2, top, Q.x, Q.y + 8, judge.said, judge.hot);
      c.restore();
    } else if (!judge.open && judge.read > 0) drawVoice(y);
    Art.rr(c, 14, y, W - 28, 116, 16); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    // 届かなかった文字は、採点のときに うすくする
    const cols = Math.max(chars.length, heard.length);
    row('送った', chars.map((ch, i) => ({ ch: ch, col: judge.open && !judge.got[i] ? '#94805f' : INK })), y + 24, 23, cols);
    row('届いた', heard.length ? heard.map((q, i) => (i < judge.read
      ? { ch: q.ch, col: q.ok ? '#12805a' : '#e0392d', s: 1 + Math.max(0, 0.25 - (time - (q.at || 0))) * (q.ok ? 2 : 4) }
      : { ch: '・', col: '#a08fae' })) : [{ ch: '（無言）', col: '#e0392d' }], y + 55, 23, heard.length ? cols : 1);
    // 空耳になった所に、波線を引く（字の並びは row と同じ計算）
    if (judge.open && judge.ear && rt > 0.3) {
      const n = cols, w = Math.min(23, 292 / n), e = judge.ear, g = clamp((rt - 0.3) * 4, 0, 1), p = [];
      const x0 = 226 - w * (n - 1) / 2 + (e.i - 0.45) * w, len = (e.w.length - 0.1) * w * g;
      for (let i = 0; i <= 36; i++) p.push([x0 + len * i / 36, y + 70 + Math.sin(len * i / 36 * 0.55) * 1.8]);
      Art.line(c, p, '#ff8a2e', 3);
    }
    if (judge.open) {
      // 右に はんこが入るので、長い言葉は小さくして左へよせる
      const s = judge.label + '  ' + Math.round(judge.acc * 100) + '%', z = Math.min(21, 290 / Array.from(s).length);
      Art.text(c, s, 170, y + 91, z * (1 + Math.max(0, 0.2 - rt) * 2.5), judge.acc >= 0.75 ? '#12805a' : '#c33a4b');
      drawStamp(350, y + 93,clamp((rt - 0.14) / 0.18, 0, 1));
    } else Art.text(c, '相手が 読み上げています…', W / 2, y + 91, 16,'#4a3f63');
    if (rt > SKIP.reply) {
      tapTag(y + 132, tagX(y + 132)); // これより下げると、低い画面で自分の頭に近づきすぎる
    }
    c.restore();
  }
  // 「タップで次へ」の横の位置。背の高い来世の姿（避雷針など）で頭の先に重なるときは、札を反対がわへよせる
  function tagX(y) {
    const up = Art.lift(P.y, H), hx = P.x + side * (26 + up * 0.5), near = y + 16 > P.y + 50 - up - (soul && soul !== 'hito' ? 60 : 30);
    return near ? clamp(hx + (hx < W / 2 ? 110 : -110), 84, W - 84) : W / 2;
  }
  // 採点の はんこ。g は 0〜1（上から落ちてきて、1 で紙につく）
  function drawStamp(x, y, g) {
    if (g <= 0) return;
    const s = judge.acc >= 0.999 ? '満点' : judge.acc >= 0.75 ? '良' : judge.acc >= 0.45 ? '怪' : '謎', z = (2.6 - 1.6 * g) * 0.88, col = '#d92f25'; // 長い文の最後の文字や、札のふちに触れない大きさ
    c.save(); c.globalAlpha *= g; c.translate(x, y); c.rotate(-0.22); c.scale(z, z);
    [[22, 3], [18, 1.2]].forEach(q => { c.beginPath(); c.arc(0, 0, q[0], 0, Math.PI * 2); c.lineWidth = q[1]; c.strokeStyle = col; c.stroke(); });
    Art.text(c, s, 0, 1, s.length > 1 ? 15.5 : 24, col);
    c.restore();
  }
  // 相手がいま声に出している1文字を、大きなふきだしで見せる。こわれた所は とげとげになって ふるえる
  // 糸と相手のコップを隠さないよう、糸と反対がわの横に出す。下の札（上のふちが y）とは、すき間をあける
  function drawVoice(y) {
    const q = heard[judge.read - 1]; if (!q) return;
    if (!judge.vd) judge.vd = P.x < Q.x ? 1 : -1; // 読んでいるあいだに、左右が入れかわらないようにする
    const age = Math.max(0, time - (q.at || 0)), z = 1 + Math.max(0, 0.1 - age) * 3, bad = !q.ok, r = 27;
    const x = clamp(Q.x + judge.vd * 86, 48, W - 48), cy = Math.min(y - 48, baseY() + 54);
    // しっぽは、相手のほうへ向ける
    const tx = Q.x + judge.vd * 28 - x, ty = Q.y - cy, d = Math.hypot(tx, ty) || 1, ux = tx / d, uy = ty / d;
    const tail = (w, a, b) => [[ux * a - uy * w, uy * a + ux * w], [ux * a + uy * w, uy * a - ux * w], [ux * b, uy * b]];
    const jit = bad && !calm && !paused ? 2.5 : 0; // 「動きをへらす」の人と、ひとやすみのあいだは ふるわせない
    c.save(); c.translate(x + rnd(-jit, jit), cy + rnd(-jit, jit) * 0.8); c.scale(z, z);
    if (bad) {
      const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, k = i % 2 ? r * 0.98 : r * 1.32; p.push([Math.cos(a) * k * 1.15, Math.sin(a) * k]); }
      Art.poly(c, p, '#ffe45c', 3);
    } else { Art.poly(c, tail(9, r * 0.6, r + 19), '#fff', 3); Art.el(c, 0, 0, r * 1.2, r, '#fff', 3); Art.poly(c, tail(7, r * 0.5, r + 13), '#fff'); }
    Art.text(c, q.ch, 0, 1, r * 1.4,bad ? '#d92f25' : INK);
    c.restore();
  }
  // 「タップで次へ」。糸や背景と重なっても読めるように、濃い札にのせる
  function tapTag(y, x) {
    const k = 1 + Math.sin(time * 6) * 0.03;
    c.save(); c.translate(x || W / 2, y); c.scale(k, k);
    Art.rr(c, -68, -14, 136, 28, 14); c.fillStyle = INK; c.fill(); c.lineWidth = 2.4; c.strokeStyle = '#ffdf6b'; c.stroke();
    Art.text(c, 'タップで次へ', 0, 1, 15, '#fff');
    c.restore();
  }
  function drawGiftEnd() {
    const k = clamp(stT * 5, 0, 1), y = giftY() + (1 - k) * 40;
    c.save(); c.globalAlpha = k;
    Art.box(c, W / 2, y - 62, 1.25, gift.full ? clamp((stT - 0.25) * 4, 0, 1) : 0, time);
    Art.rr(c, 24, y - 18, W - 48, 112, 16); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    if (gift.full) {
      const got = '「' + gift.name + '」をもらった！';
      Art.text(c, got, W / 2, y + 14, fitSz(got, 21, 330), '#c33a4b');
      Art.text(c, gift.desc, W / 2, y + 45, fitSz(gift.desc, 16, 330), INK);
      const g = clamp((stT - 0.3) * 3.5, 0, 1), up = 1 + Math.sin(Math.PI * g) * 0.35;
      if (g > 0) Art.gift(c, gift.id, W / 2, y - 66 - 34 * g + Math.sin(time * 3) * 2, 1.3 * g * up, time);
      Art.text(c, gift.isNew ? 'おみやげ帳に はじめて のった' : 'もう持っているけど うれしい', W / 2, y + 73, 14, gift.isNew ? '#12805a' : '#4a3f63');
    } else {
      const s = gift.ch.map((ch, i) => (gift.got[i] ? ch : '')).join('');
      Art.text(c, s ? '「' + s + '」が届いた…' : '何も 届かなかった', W / 2, y + 14, 21, '#c33a4b');
      Art.text(c, s ? 'とちゅうで こわれたみたい' : '糸のとちゅうに 落ちてるはず', W / 2, y + 45, 16, INK);
      Art.text(c, '全文字そろえると おみやげ帳にのる', W / 2, y + 73, 14, '#4a3f63');
    }
    if (stT > SKIP.gift) tapTag(y + 111, tagX(y + 111));
    c.restore();
  }
  function endPos(i) {
    const n = Math.max(1, route.length - 1);
    return { x: 200 + (i === n ? 0 : i % 2 ? 88 : -88), y: H * 0.74 - i * (H * 0.36) / n };
  }
  const END_STEP = 0.75; // 1人ずつ出てくる間かく（秒）
  // 相手が聞いた伝言の ふきだし。糸を隠さないよう、画面の外がわに出す
  function drawSay(i) {
    const q = judge.says[i], p = endPos(i), g = clamp((stT - 0.2 - (i + 1) * END_STEP) * 5, 0, 1);
    if (!q || g <= 0) return;
    const top = i === route.length - 1, d = !top && p.x < 200 ? -1 : 1, per = top ? 7 : 5, a = Array.from(q.t), ls = [];
    while (a.length) ls.push(a.splice(0, per).join(''));
    const w = Math.max.apply(null, ls.map(s => Array.from(s).length)) * 13 + 14, h = ls.length * 16 + 11;
    // ふたごは横に広いので、足もとの外がわに出す
    const twin = route[i] === 'moon', ex = p.x + d * 30, cy = p.y + (twin ? 12 + h / 2 : -32), z = 0.4 + g * 0.6 + Math.sin(Math.PI * g) * 0.12;
    c.save(); c.translate(ex, cy); c.scale(z, z);
    const x = d < 0 ? -w : 0;
    if (!twin) Art.poly(c, [[d * 5, -7], [d * 5, 7], [-d * 7, 1]], '#fff', 2.6);
    Art.rr(c, x, -h / 2, w, h, 10); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    if (!twin) { c.fillStyle = '#fff'; c.fillRect(d < 0 ? -3 : -2, -5, 5, 10); }
    ls.forEach((s, j) => Art.text(c, s, x + w / 2, (j - (ls.length - 1) / 2) * 16 + 1, 13, q.ok ? '#12805a' : '#c33a4b'));
    c.restore();
  }
  function drawEnding() {
    const seg = [{ x: 200, y: H * 0.85 }], n = Math.min(judge.n, route.length);
    for (let i = 0; i < n; i++) seg.push(endPos(i));
    const pts = seg.map(p => [p.x, p.y]);
    if (pts.length > 1) { Art.line(c, pts, INK, 8); Art.line(c, pts, '#ff4d6d', 4); }
    for (let i = 0; i < n; i++) {
      const p = endPos(i), k = 0.62, s = STAGES[route[i]];
      // 歌う番の相手は、口をあけて はずむ
      const g = judge.song, age = time - g.at, sing = g.n > 0 && !judge.done && (g.who < 0 || g.who === i) && age < (g.n === g.list.length ? 0.8 : g.beat * 0.85);
      const hop = Math.abs(Math.sin(time * 4 + i)) * 5 + (sing ? Math.max(0, 1 - age * 5) * 12 : 0);
      c.save(); c.translate(p.x - 200 * k, p.y - hop - 400 * k); c.scale(k, k);
      if (['kid', 'twin', 'thunder', 'ghost'].indexOf(s.partner) < 0) Art.puff(c, 200, 392); // 乗る物のない相手は、雲にのせる
      Art.partner(c, s.partner, 200, 400, time + i, sing ? 3 : 1, s.partner === 'kid' ? 'seat' : cur.f);
      // ふたごは 左右に1つずつコップを持っているので、まん中には 糸の分かれ目の玉だけを描く（前は 3つ目のコップが出ていた）
      if (s.partner === 'twin') Art.el(c, 200, 400, 7, 7, '#ffe45c', 3); else Art.cup(c, 200, 400, Math.PI / 2, '#4d8df0');
      c.restore();
    }
    Art.me(c, 200, H * 0.85, H, 1, Math.abs(Math.sin(time * 5)), time, 'town', false, soul);
    Art.cup(c, 200, H * 0.85, -Math.PI / 2, '#ff6b57');
    if (n > 1) judge.run.forEach((r, j) => {
      const u = (time * 1.1 + 4 - j * 0.42) % (seg.length - 1), i = Math.floor(u), f = u - i;
      Art.chip(c, r.ch, seg[i].x + (seg[i + 1].x - seg[i].x) * f, seg[i].y + (seg[i + 1].y - seg[i].y) * f, 12, r.ok ? 'gold' : 'junk', 0);
    });
    for (let i = 0; i < n; i++) drawSay(i);
    drawSong();
    if (judge.done) {
      const g = clamp((stT - judge.fin) * 5, 0, 1);
      Art.text(c, judge.text[1], W / 2, Math.max(63, H * 0.09), Math.min(40, 350 / judge.text[1].length) * (2 - g), '#ffdf6b', 'center', INK);
      Art.text(c, judge.text[2], W / 2, H * 0.155, 18, '#fff', 'center', INK);
      if (stT > judge.fin + 0.8) tapTag(H * 0.155 + 29);
    }
  }
  // 曲名と歌詞の札。歌い終わると、同じ場所に題の字が出る（高さ620でも、上の相手の頭より上におさまる）
  function drawSong() {
    const s = judge.song, u = stT - s.t0 + 0.5;
    if (judge.done || u < 0) return;
    const g = clamp(u * 6, 0, 1), z = 0.6 + g * 0.4 + Math.sin(Math.PI * g) * 0.08, n = s.list.length, w = Math.min(27, 276 / n), age = time - s.at, name = '来世のヒット曲' + hitSong;
    c.save(); c.globalAlpha = g; c.translate(W / 2, Math.max(64, H * 0.1)); c.scale(z, z);
    Art.rr(c, -150, -32, 300, 64, 14); c.fillStyle = 'rgba(42,33,64,.92)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#ffdf6b'; c.stroke();
    Art.text(c, name, 0, -16, fitSz(name, 14.5, 280), '#ffdf6b');
    s.list.forEach((q, i) => {
      const k = i === s.n - 1 ? Math.max(0, 0.26 - age) * 2.4 : 0; // いま歌っている文字は、はずんで大きくなる
      Art.text(c, q.ch, (i - (n - 1) / 2) * w, 12 - k * 9, w * 0.94 * (1 + k), i >= s.n ? '#a79bc4' : q.ok ? '#8ef0b4' : '#ff9a86');
    });
    c.restore();
    if (stT > SKIP.ending) tapTag(H * 0.155 + 29);
  }
  // 糸が外れたときの案内。どう動かすかまで言う（18文字まで。札の幅は 340 で、画面の 400 におさまる）
  // はじめての回の1人目で 文字も落ちているときは、糸と文字の どちらが先かを言う
  const how = () => (byKey ? '矢印キー' : 'ドラッグ');
  // もう引っぱっている人には「ドラッグ」と言わず、指を動かす先だけを言う
  // まだ引っぱっていない人には「コップを」まで言う（前は「丸まで ドラッグ」だけで、何を動かすのかが 書いていなかった）
  const strayTip = () => {
    const first = state === 'play' && gentle() && fallen();
    if (drag && drag.moved > 14 && !byKey) return (first ? 'まず 糸を張ろう！ ' : T < 0 ? '糸がゆるい！ ' : '張りすぎ！ ') + '指を 丸のほうへ';
    return (first ? 'まず コップを ' : T < 0 ? 'ゆるい！ コップを ' : '張りすぎ！ ') + '丸まで ' + how();
  };
  function hintText() {
    if (state === 'gift') {
      if (stT < 1.6 && !(goal && offT > 0.4)) return 'おみやげが 糸を走ってくる！'; // ゆるんだままなら、早めに張りかたを出す
      return !goal || offT < 0.4 ? '' : tapN > 2 ? '指を つけたまま うごかそう' : strayTip();
    }
    if (enTip > 0) return EN_TIP;
    if (!taught.pluck && pests.some(p => p.state === 'sit' && p.sat > 0.2)) return 'タップで 糸をはじけ！';
    if (!taught.steal && pests.some(p => p.state === 'carry')) return 'カラスの近くで はじいて 取り返せ！';
    if (!taught.bolt && !mods.rod && bolts.some(b => !b.hit)) return '横に よけろ！';
    if (nap && !taught.nap) return 'タップで 糸をはじいて 起こせ！';
    if (st.gimmick === 'wind' && state === 'play' && taught.wind < 2 && windT > 3.1) return windY < 0 ? '上へ とばされる！ 下へ ひっぱれ' : '下へ とばされる！ 上へ もどせ';
    // 猫のとびうつりは、はじめの2回だけ、予告から着地まで どちらへ動かすかを言う
    if (st.move === 'jump' && state === 'play' && taught.jump < 2 && (Q.next || Q.land > 0)) return Q.dir < 0 ? '上へ とぶ！ コップも 上へ' : '下へ とぶ！ コップも 下へ';
    if (st.gimmick === 'fork' && taught.fork < 3) {
      const l = nextFork();
      if (l && l.s > 0.25) return l.to < 0 ? '◀の文字：コップを 左へ' : '▶の文字：コップを 右へ';
    }
    // 糸が外れたままタップをつづけている人には、指の使いかたを言葉で教える
    if (goal && tapN > 2) return '指を つけたまま うごかそう';
    if (isTut()) {
      if (Math.abs(T) > 0.9) return 'コップを 点線の丸まで ' + how();
      if (junks.some(j => !j.flung && !j.gone)) return junks.some(j => j.near && !j.flung) ? 'いま！ タップで はじける' : 'ヘンな字が来た！ 近づいたらタップ';
      if (okT < 2.5) return 'いい感じ！ そのままキープ';
      if (okT < 6 && heard.length < 2) return '文字が 相手に届けば 成功！';
    } else if (mode === 'main' && si === 0) {
      // 糸が外れたままなら、ほかの説明より先に、もどす場所を教える
      if (strayed(gentle() ? 0.4 : 1) && rec.life < 4) return strayTip();
      if (gentle() && fallen() && Math.abs(T) <= 1 && !junks.some(j => j.near && !j.flung)) return '次は 落ちた文字を 糸で すくおう';
      if (keepT > 0 && !junks.some(j => j.near && !j.flung)) return 'いいね！ そのままキープ';
      if (swHold && stT < callLen + 1.8 && !junks.some(j => j.near && !j.flung)) return '相手が下がる！ コップも下へ';
      if (!taught.hit && junks.some(j => !j.flung && !j.gone && j.t > 0)) return junks.some(j => j.near && !j.flung) ? 'いま！ タップで はじける' : '紫の字は 糸に当てない';
      if (!taught.gold && stT < 4 && !novice()) return 'みどりの まん中を保つと 金文字に';
    } else if (bridge() && state === 'play') {
      if (strayed(1)) return strayTip();
      if (keepT > 0) return 'いいね！ そのままキープ';
      if (stT < 3.2) return st.move === 'jump' ? '矢印が出たら そっちへ 動こう' : 'ここからは 自分で 糸を張ろう';
    } else if (mode === 'main' && rec.life < 4 && mi === 0 && state === 'play' && stT < 3.4) return st.move === 'jump' ? '矢印が出たら そっちへ 動こう' : st.move === 'echo' ? 'まねされる！ 小さく 動こう' : '相手の上下に あわせて 動こう';
    else if (advice && state === 'play' && stT < 3.8) return advice;
    // 糸についてしまった ヘンな文字の落としかた。1度できた人には出さない（相手のすぐ前まで来たものは、もう間に合わない）
    if (state === 'play' && !taught.shake && !gentle() && Math.abs(T) <= 1 && letters.some(l => l.state === 'on' && l.junk && l.s < 0.75)) return '紫の字は 2回はじくと 落ちる！';
    // まだ1度も すくっていない人に（何人目でも）。ゆるんだ糸では すくえないので、先に張ることを言う
    if (state === 'play' && mode === 'main' && rec.life < 4 && !stats.rescue && fallen()) return canScoop() ? '落ちた文字は 糸ですくえる！' : '糸を張れば 落ちた文字を すくえる';
    if (!stats.coin && coins.length && rec.life < 4) return '「ご縁」を 糸で受けると 縁が回復';
    if (state === 'play' && !novice() && !stats.zen && zen <= 0 && zenG > 0.45) return 'まん中を そのままキープ！';
    return '';
  }
  // 札は画面の内がわに出す。落ちてくる文字とぶつかるときは、反対がわへよける
  function updateTag(dt) {
    tagHold = Math.max(0, tagHold - dt);
    const fit = d => P.x + d * 84 > 66 && P.x + d * 84 < W - 66;
    const hit = d => letters.some(l => l.state === 'fall' && Math.abs(l.x - P.x - d * 84) < 80 && Math.abs(l.y - P.y + 26) < 48);
    if (tagHold > 0 && fit(tagDir)) return;
    let d = P.x < 200 ? 1 : -1;
    if (hit(d) && fit(-d) && !hit(-d)) d = -d;
    if (d !== tagDir) { tagDir = d; tagHold = 0.8; }
  }
  // 糸のぐあいを、コップの横の札で知らせる。青=ゆるい / だいだい=張りすぎ / 赤=縁がへっている
  function drawTension() {
    // 練習と、はじめての回の1人目は、点線の丸と案内の札だけで教える（縁がへるときだけ札を出す）
    if (Math.abs(T) <= 1 || isTut() || ((state === 'play' || state === 'gift') && (gentle() || (bridge() && strayed(1))) && !biting)) return;
    const slack = T < -1, bad = biting, w = 122, dir = slack ? 1 : -1;
    const jit = bad ? Math.sin(time * 70) * 2 : 0, wob = slack ? Math.sin(time * 3) * 2 : 0;
    const x = clamp(P.x + (state === 'play' ? tagDir : P.x < 200 ? 1 : -1) * 84, 66, W - 66) + jit, y = P.y - 16 - Art.lift(P.y, H) + wob;
    Art.rr(c, x - w / 2, y - 15, w, 30, 15); c.fillStyle = slack ? '#2f74c9' : bad ? '#d92f25' : '#d9741a'; c.fill();
    c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    Art.text(c, slack ? 'ゆるい 下へ' : bad ? '切れる！ 上へ' : '張りすぎ 上へ', x - 9, y + 1, 14, '#fff');
    const ax = x + 47, ay = y + dir * Math.abs(Math.sin(time * 7)) * 3;
    Art.poly(c, [[ax - 7, ay - dir * 5], [ax + 7, ay - dir * 5], [ax, ay + dir * 7]], '#ffe45c', 1.8);
    // 糸そのものにも、音を絵で出す。1人目では、見る物をへらすために出さない
    // （「ぽろっ」は画面の内がわに出るので、こちらは外がわに出す）
    if (onFirst()) return;
    const p = strPt(0.42), off = clamp(p.x + (p.x > 200 ? 42 : -42), 34, W - 34) - p.x;
    if (slack) Art.text(c, 'だるーん', p.x + off,p.y + Math.sin(time * 2.4) * 5, 15, '#bfe4ff', 'center', INK);
    else Art.text(c, 'ギギギ', p.x + off + rnd(-1.5, 1.5), p.y + rnd(-1.5, 1.5), 17, bad ? '#ff9a86' : '#ffd9a0', 'center', INK);
  }
  // 落ちた文字は、パラシュートでゆっくりおりてくる
  function drawChute(l) {
    const k = clamp(l.free * 2.5, 0, 1);
    if (k <= 0) return;
    const y = l.y - 11, top = y - 17 * k;
    Art.line(c, [[l.x - 15 * k, top], [l.x, y], [l.x + 15 * k, top]], INK, 1.8);
    c.beginPath(); c.arc(l.x, top, 17 * k, Math.PI, 0); c.closePath();
    c.fillStyle = l.junk ? '#c38bea' : '#8ef0b4'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
  }
  const HAND = 0.6; // 糸が外れてから、手のお手本を出すまでの秒数
  // 1人目のあいだは、コップを置く場所を「点線でかこんだ緑の丸」1つで教える（緑の帯は、そのあいだ しまう）。文字の玉より下に描く
  function drawTarget() {
    const tut = isTut();
    goal = null;
    // おみやげのあいだも、同じ丸で教える（始まってすぐは、コップがひとりでに帯へもどるので待つ）
    if ((state !== 'play' && !(state === 'gift' && stT > 0.6)) || !((onFirst() && rec.life < 4) || (bridge() && strayed(1))) || Math.abs(T) <= (tut ? 0.9 : 1.1)) { goalFar = 0; goalA = null; lead.on = false; lead.t = 0; lead.k = 1; return; }
    // 丸の向きは、出たときに1度だけ決める。ゆるんでいるときは コップの真下が自分の体なので、体の横（画面の内がわ）に出す
    // （前は丸がいつも体のうしろに隠れ、手のお手本も顔の上を通っていた）
    const beside = besideA();
    if (goalA === null) goalA = T < 0 ? beside : Math.atan2(P.y - Q.y, P.x - Q.x);
    // 丸は相手といっしょに動くので、指をはなしているあいだに 自分の足もとへ来てしまったら、体の横へ もどす
    // （コップを動かしている人の丸は、にげないように そのまま）
    else if (T < 0 && !drag && glideT <= 0 && !byKey && (Q.x + Math.cos(goalA) * L - P.x) * sideDir < 114) goalA += (beside - goalA) * 0.1;
    const vx = Math.cos(goalA), vy = Math.sin(goalA);
    const x = clamp(Q.x + vx * L, EDGE, W - EDGE), y = clamp(Q.y + vy * L, H * 0.52, maxY());
    // 丸は、緑の帯の幅に合わせた大きさ。緑の置き場所・丸・お手本のコップを、これ1つにまとめる
    // （前は 緑の形・点線の丸・うすいコップ・手が 同じ所に重なり、どれを見ればよいか分からなかった）
    const R = clamp(L * zone, 36, 46), far = Math.hypot(x - P.x, y - P.y), cx = x + vx * 10, cy = y + vy * 10, r = R + Math.sin(time * 6) * 1.5;
    goal = { x: cx, y: cy, r: R };
    // 指をのせていないときは、指の絵がコップを丸まで運んで見せる（練習ではすぐ、そのあとは しばらく外れたままのとき）
    // 指をのせている人には、丸だけを見せる（前は矢印も流していたが、見る物が多くて まぎらわしかった）
    const demo = (tut || offT > HAND) && !drag && glideT <= 0 && far > 40 && !byKey; // キーボードで動かしている人にも出さない
    c.globalAlpha = 1;
    c.save();
    // 中は明るい緑にする（暗いと、置く場所ではなく 穴のように見える）。点線の下に こい輪をしいて、どの背景でも見えるようにする
    // 緑の大部分は、自分の体のうしろに描いてある（drawField）。ここで こく塗ると、自分の顔が隠れる
    Art.el(c, cx, cy, r, r, 'rgba(120,255,175,.16)');
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.lineWidth = 6.6; c.strokeStyle = INK; c.stroke();
    c.setLineDash([9, 7]); c.lineDashOffset = -time * 16; c.lineWidth = 3.6; c.strokeStyle = '#ffe45c'; c.stroke(); c.setLineDash([]);
    // コップが丸へ近づくほど、ふちが緑の線でうまっていく。向きが合っているかが、動かしながら分かる
    // 丸が出たときの遠さを 0、帯のふちを 1 とする（どの高さの画面でも、からっぽから始まる）
    goalFar = Math.max(goalFar, far);
    const edge = L * zone, near = clamp(1 - (far - edge) / Math.max(24, goalFar - edge), 0, 1);
    if (near > 0.04) { c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * near); c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#3fe08c'; c.stroke(); }
    c.restore();
    const way = goalWay(x, y);
    if (!demo) { // 自分で動かしている人には、丸の中に うすいコップを出す
      lead.on = false; lead.t = 0; lead.k = 1;
      c.save(); c.globalAlpha = 0.75; Art.cup(c, x, y, Math.atan2(Q.y - y, Q.x - x), '#ff6b57'); c.restore();
      // コップから丸までの細い点線は、手のお手本が出ない人（キーボード）にだけ見せる。両方出すと、顔のまわりが混みあう
      if (byKey && glideT <= 0 && far > 40) drawWay(way, cx, cy, r);
      return;
    }
    // お手本：手が うすいコップを運んでくる。指先は コップの底に当てるので、手とコップは重ならない
    // コップは この1つだけ。着くまでは、丸の中に「ここへ」と出しておく
    // （道すじは少し先から始める。自分のコップの所から始めると、手のひらが自分の顔に重なる）
    // 手とコップが これから通る道に 落ちた文字があるあいだは、お手本をしまう。どいたら、はじめから見せなおす
    // （前は丸のまわりしか見ていなかったので、動き出す所、つまり自分のコップの近くで、手と文字のパラシュートが重なっていた）
    const step = clamp(time - lead.at, 0, 0.05); lead.at = time;
    const turn = () => (lead.t * 0.6) % 1, go = u => clamp((u - 0.15) / 0.55, 0, 1), path = m => way(0.2 + 0.8 * m * m * (3 - 2 * m));
    const busy = leadHit(path, go(turn()));
    if (busy && turn() < 0.06) lead.k = 0; // まだ動き出していなければ、一瞬だけ見せたりせずに待つ
    // しまうときは すぐ消す（ゆっくり消すと、落ちてきた文字の上に 手が うすく残って見えた）。出すときは ふわっと出す
    lead.k = clamp(lead.k + (busy ? -step * 24 : step * 7), 0, 1);
    if (busy && lead.k <= 0) lead.t = 0; else lead.t += step;
    // お手本をしまっているあいだも「ここへ」は残す（丸の上に落ちた文字があるときだけ消す）
    const over = letters.some(l => l.state === 'fall' && Math.abs(l.x - cx) < 46 && l.y > cy - 32 && l.y < cy + 58);
    lead.w = clamp(lead.w + (over ? -step : step) * 7, 0, 1);
    const u = turn(), m = go(u), h = path(m), show = clamp(Math.min(u * 9, (1 - u) * 6), 0, 1), o = outOf(h);
    c.save(); lead.on = true;
    // お手本をしまっているあいだは、自分のコップを 白い輪でかこむ（手がないと、どれを動かすのかを示す物が 画面から消えていた）
    // 行き先の丸（黄色い点線）と見分けられるよう、点線にはしない。輪の外に、丸のほうを向いた小さな矢印を1つつける
    if (lead.k < 0.98) {
      const q = outOf(P), rx = P.x + q.x * 12, ry = P.y + q.y * 12, ga = Math.atan2(cy - ry, cx - rx), gx = Math.cos(ga), gy = Math.sin(ga), bob = calm ? 0 : Math.sin(time * 6) * 2;
      // 矢印は 輪の中心から 40 の所。丸が自分の頭の向こうにあるときは、頭から 46 はなれる所まで 輪にそって上へずらす
      // （前は 髪の上に のって、頭に ささった白いかけらのように見えた）。向きは いつも丸のほう
      const lift = Art.lift(P.y, H), hx = P.x + side * (26 + lift * 0.5) - rx, hy = P.y + 50 - lift - ry, hd = Math.hypot(hx, hy) || 1, ha = Math.atan2(hy, hx);
      const wide = Math.acos(clamp((hd * hd + 40 * 40 - 46 * 46) / (2 * hd * 40), -1, 1)), low = v => Math.sin(v) - 0.5 * Math.sign(gx) * Math.cos(v);
      const pa = Math.cos(ga - ha) <= Math.cos(wide) ? ga : low(ha - wide) < low(ha + wide) ? ha - wide : ha + wide;
      const ax = rx + Math.cos(pa) * 40 + gx * bob, ay = ry + Math.sin(pa) * 40 + gy * bob;
      c.globalAlpha = 1 - lead.k;
      c.beginPath(); c.arc(rx, ry, 22, 0, Math.PI * 2);
      c.lineWidth = 6.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#fff'; c.stroke();
      // 軸のある矢印にする（前は 切れこみの入った三角で、マウスのカーソルのように見え、3つの先の どれが向きなのか分かりにくかった）
      // 数字は、向きにそった長さと、横への幅
      Art.poly(c, [[12, 0], [0, 9], [0, 3.6], [-10, 3.6], [-10, -3.6], [0, -3.6], [0, -9]].map(p => [ax + gx * p[0] - gy * p[1], ay + gy * p[0] + gx * p[1]]), '#fff', 3);
    }
    // 「ここへ」は、コップが丸に着く前に消し、次のお手本が始まるときに また出す（手の下に字が すけて見えていた）
    c.globalAlpha = lead.w * (1 - lead.k + lead.k * clamp(u * 9, 0, 1) * clamp(1.8 - m * 3, 0, 1)); Art.text(c, 'ここへ', cx, cy, 17, '#fff', 'center', '#0a5541');
    // お手本のコップは半透明にして、本物の自分のコップと見分けられるようにする。手は こいまま
    c.globalAlpha = 0.55 * show * lead.k; Art.cup(c, h.x, h.y, Math.atan2(-o.y, -o.x), '#ff6b57');
    c.globalAlpha = show * lead.k; Art.hand(c, h.x + o.x * 28, h.y + o.y * 28, u < 0.12 ? 1.25 - u * 2 : 1);
    c.restore();
  }
  // 相手から p へ向かう向き（長さ1）。お手本のコップの底と手は、この先につく
  function outOf(p) { const d = Math.hypot(p.x - Q.x, p.y - Q.y) || 1; return { x: (p.x - Q.x) / d, y: (p.y - Q.y) / d }; }
  // お手本が いまの場所（m は 0〜1）から丸へ着くまでに、落ちた文字と重なるか
  // コップ・指・手のひらを3つの円、文字を「玉からパラシュートの上まで（28）の たての線」として くらべる
  // 糸の上で いまにも落ちそうな文字も、落ちた文字と同じに数える（お手本が出ているところへ 落ちてきて、重なっていた）
  // 落ちたばかりの文字は まだ横へ動いているので、少し広めに あける（far）
  function leadHit(path, m) {
    const gap = lead.k > 0.5 ? 19 : 22, fall = []; // しまったあとは、少し余分にはなれるまで出さない（ちらつき防止）
    letters.forEach(l => {
      if (l.state === 'fall' && !l.sink) fall.push({ x: l.x, y: l.y, far: l.free < 0.6 ? 12 : 0 });
      else if (l.state === 'on' && T < -1 && l.grip < 0.3) { const p = strPt(l.s); fall.push({ x: p.x, y: p.y, far: 12 }); }
    });
    if (!fall.length) return false;
    for (let i = 0; i <= 14; i++) {
      const p = path(m + (1 - m) * i / 14), o = outOf(p), fx = p.x + o.x * 28, fy = p.y + o.y * 28;
      const body = [[p.x + o.x * 12, p.y + o.y * 12, 15], [fx + 3, fy + 12, 9], [fx + 15, fy + 32, 19]]; // Art.cup と Art.hand の形に合わせた、まん中と半径
      if (body.some(q => fall.some(l => Math.hypot(l.x - q[0], q[1] - clamp(q[1], l.y - 28, l.y)) < q[2] + gap + l.far))) return true;
    }
    return false;
  }
  // コップから点線の丸までの道すじ（t は 0〜1）。丸が自分の体のうしろにあるときは、体の横へふくらんで よける
  // 顔と体は、コップから見て sideDir の側の下にある
  function goalWay(cx, cy) {
    const gu = (cx - P.x) * sideDir, down = cy - P.y > 14;
    let ax = P.x + (cx - P.x) / 3, ay = P.y + (cy - P.y) / 3, bx = P.x + (cx - P.x) * 2 / 3, by = P.y + (cy - P.y) * 2 / 3;
    if (down && gu > -64 && gu < 80) {
      const out = P.x - sideDir * 70, back = gu > 25 || out < 0 || out > W; // うでの外がわに場所がなければ、背中がわを通る
      ax = bx = back ? P.x + sideDir * 112 : out; ay = P.y; by = cy;
    } else if (down && gu >= 80) { ax = P.x + sideDir * 80; ay = P.y - 130; bx = cx + sideDir * 14; by = P.y; } // 体の横に丸があるとき：顔の上をこえて、上から丸へおりる
    else if (!down) { ax -= sideDir * 36; bx -= sideDir * 36; } // 張りすぎのときは、糸と重ならないよう横へずらす
    return t => {
      const q = 1 - t, a = q * q * q, b = 3 * q * q * t, d = 3 * q * t * t, e = t * t * t;
      return { x: a * P.x + b * ax + d * bx + e * cx, y: a * P.y + b * ay + d * by + e * cy };
    };
  }
  // 道すじのうち、自分の顔と体・コップ・丸に重ならない所だけを点線で描く
  function drawWay(way, cx, cy, r) {
    const up = Art.lift(P.y, H), runs = [];
    let run = null;
    for (let i = 0; i <= 48; i++) {
      const p = way(i / 48), u = (p.x - P.x) * sideDir, v = p.y - P.y + up;
      const hid = (u > -27 && u < 72 && v > 12 && v < 186) || Math.hypot(p.x - P.x, p.y - P.y) < 24 || Math.hypot(p.x - cx, p.y - cy) < r + 6 || p.x < 5 || p.x > W - 5;
      if (hid) { run = null; continue; }
      if (!run) runs.push(run = []);
      run.push([p.x, p.y]);
    }
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([4, 9]); c.lineDashOffset = -time * 26; // 丸のほうへ流れる
    runs.forEach(q => {
      // 短い切れはしは描かない（丸が近いとき、丸の横に 点線のごみが残って見えた）
      if (q.length < 2 || q.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0), 0) < 48) return;
      c.beginPath(); q.forEach((p, i) => { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.lineWidth = 6.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffe45c'; c.stroke();
    });
    c.restore();
  }
  // 案内の言葉を、空白の所で2行に分ける（長いほうが いちばん短くなる分けかた）。空白がなければ null
  function twoLines(s) {
    let top = null, low = 99;
    Array.from(s).forEach((ch, i, a) => {
      const n = Math.max(i, a.length - i - 1);
      if (ch === ' ' && n < low) { low = n; top = [a.slice(0, i).join(''), a.slice(i + 1).join('')]; }
    });
    return top;
  }
  // 高さ y の札（幅 w、高さ 54）を糸の横に置けるか。置けるなら まん中の x、置けなければ 0（d は -1 左 / 1 右）
  function besideString(d, y, w) {
    let lo = W, hi = 0;
    for (let i = 0; i <= 32; i++) { const p = strPt(i / 32); if (Math.abs(p.y - y) < 46) { lo = Math.min(lo, p.x); hi = Math.max(hi, p.x); } }
    return (d < 0 ? lo : W - hi) - 24 < w ? 0 : d < 0 ? 5 + w / 2 : W - 5 - w / 2; // 24 は、文字の玉の半径と すき間
  }
  function drawGuide() {
    const s = hintText();
    hintY = 0;
    if (!s) { hintWas = ''; return; }
    const fresh = s !== hintWas;
    // 案内は足もとに出す。まん中に出すと、糸を走る文字が隠れるため。
    // コップが下がって自分の顔に重なるときだけ、まん中に出す
    const foot = H - 47;
    // （あごは コップの約78下。札の上のふちは foot - 19 なので、94 より近づくと 顔に かかり始める）
    // 同じ案内を出しているあいだは、1度まん中へ移したら 足もとへ もどさない（相手に合わせてコップを上下させると、読んでいるとちゅうで行ったり来たりしていた）
    if (P.y > foot - 94) hintLow = false; else if (P.y < foot - 108 && s !== hintWas) hintLow = true;
    // 大きく出る言葉の札（drawCall）が消えるまで待つ。読む物を1つずつにする
    if (callT > 0) { hintWas = ''; return; }
    hintWas = s;
    // まん中に出すときは、低い画面でも 相手のコップと「混みあっています」の札より下にする
    const mid = Math.max(H * 0.5, baseY() + swayY() + (st.gimmick === 'hold' ? 82 : 50));
    // 低い画面とPCでは、相手が下がったとき 点線の丸が足もとの札に隠れる。丸が出ているあいだは まん中に出す
    // （丸の いちばん下の高さで決めるので、相手がゆれても 札は行ったり来たりしない）
    const cover = goal && baseY() + swayY() + L + 10 + goal.r > foot - 19;
    const w = Art.wide(c, s, 17) + 38, y = hintLow && !ally && !cover ? foot : mid; // 下から相手が顔を出しているあいだも、まん中に出す
    hintY = y;
    // まん中に出すときは、2行にして 糸の横（広いほう）へよせる。糸の上に出すと、走ってくる文字の玉が札の字を隠す
    // 横に入らなくなったら 1行にもどし、同じ案内のあいだは そのまま（札が行ったり来たりしないように）
    const anew = fresh || hintSide === 2; // 新しい案内か、足もとから まん中へ移ったとき。ここで よせる側を決める
    if (anew) hintSide = strPt(0.5).x > W / 2 ? -1 : 1;
    if (y !== mid) hintSide = 2;
    const ls = y === mid && hintSide ? twoLines(s) : null;
    if (ls) {
      const w2 = Math.max(Art.wide(c, ls[0], 16), Art.wide(c, ls[1], 16)) + 24, y2 = y + 8;
      let x = besideString(hintSide, y2, w2);
      if (!x && anew) { hintSide = -hintSide; x = besideString(hintSide, y2, w2); }
      if (x) {
        hintY = y2;
        Art.rr(c, x - w2 / 2, y2 - 27, w2, 54, 16); c.fillStyle = 'rgba(42,33,64,.84)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#ffdf6b'; c.stroke();
        ls.forEach((q, i) => Art.text(c, q, x, y2 - 10 + i * 22, 16, '#fff'));
        return;
      }
      hintSide = 0;
    }
    // 札は、文字の玉より先（うしろ）に描く。重なっても、札も文字も読める
    c.save();
    Art.rr(c, W / 2 - w / 2, y - 19, w, 38, 19); c.fillStyle = 'rgba(42,33,64,.84)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#ffdf6b'; c.stroke();
    Art.text(c, s, W / 2, y + 1, 17, '#fff');
    c.restore();
  }
  function draw() {
    c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
    c.globalAlpha = 1; c.setLineDash([]);
    if (bg) c.drawImage(bg, 0, 0, W, H); else { c.fillStyle = '#f2a47a'; c.fillRect(0, 0, W, H); }
    Art.live(c, state === 'ending' ? 'next' : st.id, W, H, time);
    c.save();
    if (shake > 0 && !paused && !calm) c.translate(rnd(-shake, shake), rnd(-shake, shake)); // ひとやすみのあいだは ゆらさない
    if (state === 'ending') drawEnding(); else drawField();
    parts.forEach(p => {
      if (p.k) { c.globalAlpha = clamp((1 - p.t / p.life) * 2, 0, p.k === 'puff' ? 0.85 : 1); drawBit(p); return; }
      c.globalAlpha = 1 - p.t / p.life; Art.el(c, p.x, p.y, p.r, p.r, p.col);
    });
    c.globalAlpha = 1;
    pops.forEach(p => {
      const big = 1 + Math.max(0, 0.12 - p.t) * 4;
      c.globalAlpha = clamp((p.life - p.t) * 3, 0, 1);
      if (p.plate) {
        const w = Math.min(W - 8, Art.wide(c, p.txt, p.size) + 28), x = clamp(p.x, w / 2 + 4, W - w / 2 - 4);
        Art.rr(c, x - w / 2, p.y - p.tall / 2 - 1, w, p.tall, Math.min(16, p.tall / 2)); c.fillStyle = 'rgba(42,33,64,.9)'; c.fill();
      }
      Art.text(c, p.txt, p.x, p.y, p.size * big, p.col, 'center', INK);
    });
    c.globalAlpha = 1;
    if (state === 'play' || state === 'gift') drawTension();
    if (state === 'snap' && tie && stT > 0.45) drawTie();
    else if (state === 'snap') Art.text(c, 'プツン', W / 2, H * 0.5, 40 + Math.max(0, 0.3 - stT) * 160, '#fff', 'center', '#c33a4b');
    c.restore();
    if (flash > 0) { c.fillStyle = 'rgba(255,255,230,' + (flash * (calm ? 0.5 : 1.6)).toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
    if (state === 'play' && en < 30) {
      const a = (0.22 + 0.12 * Math.sin(time * 8)) * (1 - en / 30);
      c.lineWidth = 26; c.strokeStyle = 'rgba(255,40,40,' + clamp(a + 0.08, 0, 0.5) + ')'; c.strokeRect(0, 0, W, H);
    }
    // 場所が変わるとき、相手のコップから景色がひらく
    // タイトルで相手がかわるときは、とじてから ひらく
    const iris = state === 'intro' ? stT / 0.55 : state !== 'title' ? 1 : demoT > DEMO - 0.35 ? (DEMO - demoT) / 0.35 : demoN ? demoT / 0.55 : 1;
    if (iris < 1) {
      const u = Math.max(0, iris), r = 24 + u * u * H;
      c.beginPath(); c.rect(0, 0, W, H); c.arc(Q.x, Q.y, r, 0, Math.PI * 2, true); c.closePath(); c.fillStyle = INK; c.fill('evenodd');
      c.beginPath(); c.arc(Q.x, Q.y, r, 0, 7); c.lineWidth = 9; c.strokeStyle = '#ffdf6b'; c.stroke();
    }
    if (['play', 'reply', 'intro', 'snap', 'gift', 'giftend'].indexOf(state) >= 0) drawHUD();
    if (state === 'play' || state === 'intro' || state === 'gift') drawOdai(); // 返事のあいだは、足もとを空けておく
    if (state === 'title' && demoN && iris >= 1) Art.text(c, st.name, 72, Q.y + 50, 14, '#fff', 'center', INK); // いま電話に出ている相手の名前（右には緑の置き場所があるので、左に出す）
    if (state === 'title' && iris >= 1) drawDemoSay();
    if (state === 'title' && demoWill()) {
      const x = 78, y = Q.y + 36;
      Art.rr(c, x - 60, y - 13, 120, 26, 13); c.fillStyle = 'rgba(42,33,64,.88)'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#ffdf6b'; c.stroke();
      Art.text(c, '前世からの伝言', x, y + 1, 14, '#ffdf6b');
    }
    if (state === 'intro') drawIntro();
    if (state === 'play') drawCall();
    if (state === 'reply') drawReply();
    if (state === 'giftend') drawGiftEnd();
  }
  // タイトルで、こわれた見本の伝言に 相手がツッコむ。相手の顔の横（空いている側）に出す
  function drawDemoSay() {
    if (demoSay <= 0) return;
    const ls = DEMO_TALK[st.id][1], d = demoSide, g = clamp(demoSay * 6, 0, 1), z = 0.5 + g * 0.5 + Math.sin(Math.PI * g) * 0.12;
    const w = Math.max.apply(null, ls.map(s => Art.wide(c, s, 14))) + 24, h = ls.length * 19 + 15;
    const x = clamp(Q.x + d * ((st.partner === 'twin' ? 96 : 58) + w / 2), w / 2 + 6, W - w / 2 - 6), y = Q.y - 50;
    c.save(); c.translate(x, y); c.scale(z, z);
    Art.poly(c, [[-d * (w / 2 - 4), -7], [-d * (w / 2 - 4), 8], [-d * (w / 2 + 12), 3]], '#fff', 3);
    Art.rr(c, -w / 2, -h / 2, w, h, 13); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = '#fff'; c.fillRect(-d * w / 2 - 4, -4, 8, 9);
    ls.forEach((s, i) => Art.text(c, s, 0, (i - (ls.length - 1) / 2) * 19 + 1, 14, INK));
    c.restore();
  }
  // 分かれ目：いま通じている側を光らせ、次に受け取る子の上に矢印を出す
  function drawFork() {
    if (state === 'play') {
      const d = lane(), l = nextFork(), bad = l && l.s > 0.5 && l.to !== d;
      Art.line(c, [[Q.x, Q.y], [Q.x + d * 36, Q.y - 13]], bad ? '#ff3b30' : '#8ef0b4', 5);
      if (l) {
        const x = Q.x + l.to * 108, y = Q.y - 52, k = 1 + Math.sin(time * 9) * 0.12, w = 13 * k;
        Art.poly(c, [[x - l.to * w, y], [x + l.to * w * 0.6, y - w], [x + l.to * w * 0.6, y + w]], l.to < 0 ? '#ff8f7d' : '#7db4ff', 3);
      }
    }
    Art.el(c, Q.x, Q.y, 7, 7, '#ffe45c', 3);
  }
  // 文字の行き先。左は赤、右は青
  function drawTo(l, x, y) {
    if (!l.to || l.junk) return;
    const d = l.to;
    Art.poly(c, [[x + d * 28, y], [x + d * 16, y - 9], [x + d * 16, y + 9]], d < 0 ? '#ff6b57' : '#4d8df0', 2.4);
  }
  // 大きさを変えて描くコップ。糸のつけ根は動かさない
  function cupAt(x, y, ang, col, k) { c.save(); c.translate(x, y); c.scale(k, k); Art.cup(c, 0, 0, ang, col); c.restore(); }
  function drawField() {
    if (['title', 'intro', 'play', 'gift'].indexOf(state) >= 0) drawBand(); // 糸えらびと結果のうしろでは、使わないので出さない
    bolts.forEach(b => { if (!b.hit) Art.bolt(c, b.x, H, b.t, false); });
    const windy = st.gimmick === 'wind' && state === 'play' && windT > 3.1;
    Art.ropeTop = state === 'title' ? ropeY : -10;
    const said = state === 'reply' && judge && !judge.open && judge.read > 0 ? heard[judge.read - 1] : null;
    const greet = state === 'intro' && hello && stT < 1.5 && Math.sin(stT * 24) > 0;
    const joke = state === 'title' && demoSay > 0 && demoSay < 1.3 && Math.sin(demoSay * 24) > 0; // タイトルのツッコミ
    const voice = greet || joke || (said && time - (said.at || 0) < 0.1) ? 3 : 0; // 声を出しているあいだは、口をあける
    const gulp = Math.sin(Math.PI * nod); // 文字を受けとると うなずき、コップが ごくんと ふくらむ
    drawPerch();
    Art.partner(c, st.partner, Q.x, Q.y + gulp * 5, time, mood || (reactT > 0 ? react : voice), nap ? 'nap' : windy && st.partner === 'tengu' ? 'fan' : cur.f);
    Art.ropeTop = -10; // ずかんの小さな絵やカードでは、綱を上のはしまで描く
    if (nap) for (let i = 0; i < 3; i++) {
      const u = (time * 0.45 + i / 3) % 1;
      c.globalAlpha = Math.sin(Math.PI * u); Art.text(c, 'Z', Q.x + 34 + u * 34, Q.y - 62 - u * 40, 15 + u * 13, '#bfe4ff', 'center', INK);
    }
    c.globalAlpha = 1;
    if (windy && gust > 0) for (let i = 0; i < 14; i++) { // 風のすじ
      const m = H + 160, v = time * (520 + i % 4 * 90) * windY + i * 137, y = ((v % m) + m) % m - 80, x = (i * 89) % W + Math.sin(time * 3 + i) * 8;
      Art.line(c, [[x, y], [x + 5, y + 30], [x, y + 64]], 'rgba(255,255,255,' + 0.6 * gust + ')', 3);
    }
    if (st.move === 'jump' && Q.next && (state === 'play' || state === 'gift')) { drawLanding(); Art.text(c, '！', Q.x + 40, Q.y - 74, 34, '#ffe45c', 'center', INK); }
    if (st.gimmick === 'dark' && state === 'play') {
      c.fillStyle = 'rgba(12,5,32,' + (0.12 + 0.46 * clamp(Math.sin(time * 0.9) * 1.6, 0, 1)) + ')';
      c.fillRect(-20, -20, W + 40, H + 40);
    }
    junks.forEach(j => {
      if (j.near && !j.flung && state === 'play') { // 黄色い輪が出ているあいだは、タップではじける
        c.beginPath(); c.arc(j.x, j.y, 25 + Math.sin(time * 14) * 2.5, 0, Math.PI * 2);
        c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffe45c'; c.stroke();
      }
      // はじめての回の1人目で 糸が外れているあいだは、まだ遠いヘンな文字を うすくする（先に糸を張ることに集中してもらう）
      c.globalAlpha = (gentle() && !j.near && !j.flung ? 1 - 0.45 * bandOut : 1) * clamp(1 - (j.gone || 0), 0, 1);
      Art.chip(c, j.ch, j.x, j.y, 15, 'junk', j.rot);
      c.globalAlpha = 1;
    });
    drawCoins();
    drawString();
    const ang = Math.atan2(Q.y - P.y, Q.x - P.x);
    if (st.gimmick === 'fork') drawFork(); else cupAt(Q.x, Q.y, ang + Math.PI, '#4d8df0', 1 + gulp * 0.24);
    // 点線の丸の中（1コマ前の場所。輪は drawTarget が上に描く）。背景の色を うすい緑でおおってから塗り、にごらせない
    if (goal && (state === 'play' || state === 'gift')) { Art.el(c, goal.x, goal.y, goal.r, goal.r, 'rgba(215,255,225,.5)'); Art.el(c, goal.x, goal.y, goal.r, goal.r, 'rgba(50,235,130,.62)'); }
    // 返事のあいだは、自分も いっしょに笑ったり あわてたりする
    const told = state === 'reply' && judge, oops = told && (judge.open ? mood === 2 : reactT > 0 && react === 2);
    Art.me(c, P.x, P.y, state === 'title' ? floorY : H, side, told && judge.open && mood === 1 ? Math.abs(Math.sin(time * 9)) : talk, time, st.id, torn() || T > 1.6 || !!oops, soul);
    drawPadFront();
    cupAt(P.x, P.y, ang, '#ff6b57', 1 + talk * 0.16); // しゃべるたびに、コップが ぽんと はずむ
    drawTaut();
    drawTarget();
    // 以心伝心のゲージ（たまり具合と、のこり時間）
    if (state === 'play' && (zen > 0 || zenG > 0.04)) {
      const f = zen > 0 ? zen / (5 + mods.zen) : zenG, a0 = -Math.PI / 2;
      c.lineCap = 'round';
      c.beginPath(); c.arc(P.x, P.y, 23, a0, a0 + Math.PI * 2 * f); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
      c.lineWidth = 4.4; c.strokeStyle = zen > 0 ? 'hsl(' + Math.round(time * 320 % 360) + ',95%,74%)' : '#ffe45c'; c.stroke();
    }
    // 風の向きを知らせる矢印。左右のはしに出す
    if (windy) [30, W - 30].forEach(x => {
      const y = H * 0.55 + windY * ((time * 60) % 26), n = gust > 0 ? '#ff6b57' : '#ffe45c';
      [0, 1, 2].forEach(i => { const z = y - windY * i * 24; Art.poly(c, [[x - 16, z - windY * 8], [x + 16, z - windY * 8], [x, z + windY * 11]], n, 3); });
    });
    // 混みあい中の札
    if (hold && state === 'play') {
      const x = clamp(Q.x, 122, W - 122), y = Q.y + 42;
      Art.rr(c, x - 114, y - 16, 228, 32, 8); c.fillStyle = Math.sin(time * 9) > 0 ? '#d92f25' : '#a8242c'; c.fill(); c.lineWidth = 2.8; c.strokeStyle = INK; c.stroke();
      Art.text(c, 'ただいま 混みあっています', x, y + 1, 15.5, '#ffe45c');
    }
    if (state === 'play' || state === 'gift') drawGuide();
    if (state === 'play') drawAlly();
    letters.forEach(l => {
      if (l.state === 'on') {
        const p = strPt(l.s), weak = l.grip < 0.6, sh = weak ? Math.sin(time * 50) * 2.5 : 0;
        // 金色になるまでの たまり具合。帯のまん中を保つと、文字のまわりの輪がのびていく
        // まん中から外れているあいだは かくす（ゆるんだ糸の上に輪が残ると、文字が読みにくい）
        if (l.shine > 0.1 && midG > 0.05 && !l.gold && !l.junk && !l.gift && state === 'play') {
          c.globalAlpha = midG; c.beginPath(); c.arc(p.x + sh, p.y - l.hop * 9, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, l.shine / 1.2));
          c.lineCap = 'round'; c.lineWidth = 7.5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.stroke(); c.globalAlpha = 1;
        }
        drawTo(l, p.x + sh, p.y - l.hop * 9);
        Art.chip(c, l.ch, p.x + sh, p.y - l.hop * 9, 14, l.junk ? 'junk' : weak ? 'weak' : l.gift ? 'gift' : l.gold ? 'gold' : 'ok', sh * 0.06, 1 + l.hop * 0.25);
      } else {
        if (l.pull && l.free > 0.5 && (state === 'play' || state === 'gift')) { // 吸いよせられている文字と糸を、光の点線でつなぐ
          const p = strPt(nearest(l.x, l.y).s);
          c.save(); c.setLineDash([5, 6]); c.lineDashOffset = -time * 50; c.lineWidth = 3; c.strokeStyle = '#8ef0b4';
          c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(p.x, p.y); c.stroke(); c.restore();
        }
        const fall = l.state === 'fall', wait = fall && !canScoop() && (state === 'play' || state === 'gift'); // wait は、まだ すくえない。糸を張りなおすと はっきり見える
        const k = 1 - clamp(l.sink, 0, 1), hot = late(l), z = (1 - 0.14 * hot) * (0.3 + 0.7 * k);
        // 緑の丸に重なっているあいだ（どくまでと、おみやげのとき）は うすくして、下のお手本を見せる
        // （4 より広げると、画面のはしで 丸のすぐ横に待っている文字まで うすいままになる）
        // 手のお手本を出しているときは、お手本のほうを しまうので、文字は うすくしない
        const dim = wait && goal && !lead.on && Math.hypot(l.x - goal.x, l.y - goal.y) < goal.r + 4 ? 0.45 : 1;
        c.globalAlpha = (wait ? 0.5 : 1) * k * dim; // うすくするのは おもに パラシュート。文字は、明るい太陽の上でも読めるこさにする
        if (fall) drawChute(l);
        c.globalAlpha = (wait ? 0.88 : 1) * k * dim;
        drawTo(l, l.x, l.y);
        // はしごや家なみに重なっても読めるように、紙の色の太いふちをつける。沈む高さが近づくと、ふちが赤く点滅する
        if (fall && !l.junk) Art.el(c, l.x, l.y, 18.5 * z, 18.5 * z, hot > 0 && (calm || Math.sin(time * 20) > 0) ? '#ff5a45' : '#fff6e0', 2.4);
        Art.chip(c, l.ch, l.x, l.y, 14, l.junk ? 'junk' : fall ? 'weak' : 'gold', l.rot, z);
        c.globalAlpha = 1;
      }
    });
    pests.forEach(p => {
      if (p.load) {
        c.beginPath(); c.arc(p.x, p.y + 4, 40 + Math.sin(time * 9) * 3, 0, 7); c.setLineDash([7, 6]); c.lineWidth = 2.6; c.strokeStyle = '#ffe45c'; c.stroke(); c.setLineDash([]);
        Art.chip(c, p.load.ch, p.x, p.y + 20, 14, p.load.gold ? 'gold' : 'ok', Math.sin(time * 6) * 0.2);
      }
      Art.pest(c, p.type, p.x, p.y, p.t, p.rot, p.busy > 0);
      // とまったばかりの じゃま者。「！」が出ているあいだに はじけば、文字は無事（カニは とまるとすぐ糸を切るので出さない）
      if (p.state === 'sit' && p.sat < PERCH && state === 'play' && PESTS[p.type].act !== 'snip') Art.text(c, '！', p.x, p.y - 46, 24 + Math.max(0, 0.15 - p.sat) * 60, '#ffe45c', 'center', INK);
    });
    bolts.forEach(b => { if (b.hit) Art.bolt(c, b.x, H, b.t, true); });
  }

  let liveNow = false; // いま「ひとやすみ」のボタンを出しているか
  function loop(now) {
    requestAnimationFrame(loop);
    const raw = now - last;
    let dt = clamp(raw / 1000, 0, 0.034); last = now;
    if (raw > 36 && raw < 250) slowN++; else slowN = Math.max(0, slowN - 1);
    if (slowN > 70 && fine > 1.5) { fine = 1.5; slowN = 0; if ((window.devicePixelRatio || 1) > 1.5) resize(); }
    if (freeze > 0) { freeze -= dt; dt *= 0.08; } // 当たった瞬間だけ時間を止める
    // 「ひとやすみ」や結び直しから もどった直後は、コップを持ちなおせるよう、少しのあいだ ゆっくり動かす
    if (!paused && easeT > 0) { easeT -= dt; dt *= 0.4; }
    try {
      if (!paused) update(dt);
      // 電話のあいだは「ひとやすみ」、ほかの画面では音のボタンを出す
      const live = LIVE.indexOf(state) >= 0;
      if (live !== liveNow) { liveNow = live; $('menu').classList.toggle('hide', !live); $('mute').classList.toggle('hide', live); }
      draw(); errN = 0;
    } catch (e) {
      // 思わぬエラーが つづいたら、固まったままにせず タイトルへもどす（原因は1度だけ記録に出す）
      if (!errN) console.error(e);
      if (++errN % 40 === 0) { paused = false; try { toTitle(); } catch (x) { /* もどれなければ、40コマあとに また試す */ } }
    }
  }
  let errN = 0; // つづけてエラーになったコマの数

  /* ---------- 操作 ---------- */
  let drag = null;
  const LIVE = ['play', 'intro', 'reply', 'gift', 'giftend'];
  // ひとやすみ：電話を保留にして、遊び方・音・やめるボタンを出す。画面を離れたときも同じ
  function pause() {
    if (paused || LIVE.indexOf(state) < 0) return;
    paused = true; drag = null; pickAt = performance.now();
    Object.keys(keys).forEach(k => { keys[k] = false; });
    $('pauseMsg').textContent = state === 'gift' || state === 'giftend' ? st.name + 'から おみやげ' : st.name + 'へ「' + cur.t + '」';
    $('pauseHint').textContent = isTut() ? '' : st.hint; // 相手のクセを、ここで見なおせる
    quitAsk = false; $('btnQuit').textContent = mode === 'endless' ? 'ここで おわる' : 'タイトルへ';
    show('ovPause');
  }
  function resume() {
    if (!paused) return;
    paused = false; Snd.init(); Snd.click(); show(null);
    if (state === 'play' || state === 'gift') { easeT = 1.1; pop(W / 2, H * 0.47, 'つづきから！', '#8ef0b4', 24, true); }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  // とちゅうでやめる。まちがえて押しても消えないように、もう一度押してもらう
  let quitAsk = false;
  function quit() {
    if (!paused) return;
    Snd.init(); Snd.click();
    if (!quitAsk) { quitAsk = true; $('btnQuit').textContent = 'もう一度で おわる'; return; }
    paused = false; save();
    // たらい回しは終わりがないので、そこまでの点で結果を出す
    if (mode === 'endless') { gaveUp = true; endGame(false); gaveUp = false; } else toTitle();
  }
  function skip() {
    if (paused) { resume(); return true; }
    if (state === 'snap') { tieTap(); return true; }
    // はじめての人が、紹介を読む前に飛ばさないようにする
    if (state === 'intro' && stT > (novice() ? 1.3 : 0.7)) { startMsg(); return true; }
    if (state === 'reply') {
      // 糸をはじいた いきおいのタップで、読み上げをとばしてしまわないように少し待つ
      if (!judge.open) { if (stT > SKIP.read) reveal(); return true; }
      if (stT - judge.openT > SKIP.reply) {
        // 長い返事が まだ出きっていなければ、1回目のタップでは全部見せるだけにする
        const n = Array.from(judge.reply).length;
        if (judge.said < n) judge.said = n; else afterReply();
        return true;
      }
    }
    if (state === 'giftend' && stT > SKIP.gift) { nextStage(); return true; }
    if (state === 'ending' && stT > SKIP.ending) {
      // 歌のとちゅうなら、1回目のタップで題の字へ、もう1回で結果へ
      if (!judge.done) { judge.song.n = judge.song.list.length; stT = Math.max(stT, judge.fin); } else if (stT > judge.fin + 0.8) endGame(true);
      return true;
    }
    return false;
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); Snd.init(); byKey = false;
    const skipped = skip();
    // 2本目の指でもはじける（isPrimary なら新しい1本目なので、古いドラッグは捨てる）
    if (drag && drag.id !== e.pointerId && !e.isPrimary) { if (!skipped) pluck(); return; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: skipped ? 99 : 0 };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* 古い端末 */ }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const k = W / (wrap.clientWidth || W), dx = (e.clientX - drag.x) * k, dy = (e.clientY - drag.y) * k;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (paused || LIVE.indexOf(state) < 0) return;
    if (drag.moved > 14) { touched = true; glideT = 0; tapN = 0; handT = HELP; }
    P.x = clamp(P.x + dx * 1.15, EDGE, W - EDGE); P.y = clamp(P.y + dy * 1.15, H * 0.52, maxY());
  });
  // 点線の丸をタップしたら、コップがそこへ向かう。「丸へ」と言われて丸をタップする人も、立て直せるようにする
  function seek(e) {
    if (!goal || (state !== 'play' && state !== 'gift') || paused) return false;
    const b = cv.getBoundingClientRect(), k = W / (b.width || W);
    if (Math.hypot((e.clientX - b.left) * k - goal.x, (e.clientY - b.top) * k - goal.y) > 58) { tapN++; return false; }
    // はじめての回の1人目は、タップだけでも少しのあいだ張っていられる（2件目は短くする。長いと、2秒おきのタップだけで全部届く）
    if (goalA !== null) glideA = goalA;
    glideT = second() ? 1 : gentle() ? 2 : 0.7; tapN = 0; touched = true; handT = HELP; Snd.tone(440, 0.14, 'triangle', 0.1, 660); buzz(8);
    if (!taught.drag) { taught.drag = true; pop(W / 2, H * 0.47, 'ドラッグなら ずっと張れる', '#ffe45c', 19, true); }
    return true;
  }
  function up(e) {
    Snd.init(); // スマホでは、指をはなしたときだけ 止まった音を戻せることがある
    if (!drag || drag.id !== e.pointerId) return;
    // ゆっくりしたタップも受けつける。そのかわり、長めにふれたときは 少しでも動いていれば ドラッグとみなす（張りの微調整で はじけないように）
    const held = performance.now() - drag.t;
    if (e.type === 'pointerup' && drag.moved < (held < 260 ? 14 : held < 360 ? 7 : 0) && !seek(e)) pluck();
    drag = null;
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());

  window.addEventListener('keydown', e => {
    if (!e.key || e.ctrlKey || e.metaKey || e.altKey) return; // ブラウザのショートカットは じゃましない
    const k =e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = true;
    if (k.indexOf('Arrow') === 0 || (k.length === 1 && 'wasd'.indexOf(k) >= 0)) byKey = true;
    const onButton = e.target && e.target.tagName === 'BUTTON';
    if (paused) {
      if (!e.repeat && (k === 'Escape' || k === 'p' || ((k === ' ' || k === 'Enter') && !onButton))) { e.preventDefault(); resume(); }
      return;
    }
    if ((k === 'Escape' || k === 'p') && LIVE.indexOf(state) >= 0) { e.preventDefault(); if (!e.repeat) pause(); return; }
    if (state === 'title') {
      // ずかんの上に カードを開いているときは、カードだけを閉じる
      if (bookOpen) { if (k === 'Escape') { if ($('ovCard').classList.contains('hide')) closeBook(); else $('ovCard').classList.add('hide'); } return; }
      // ボタンで始めるときと同じ手順にする（前は、ずかんで「きく」を押した声が 次の画面まで残っていた）
      if ((k === ' ' || k === 'Enter') && !e.repeat && !onButton) { e.preventDefault(); if (ready(300)) begin('main'); }
      return;
    }
    // PC：糸や伝言は 1〜3 のキーでえらび、結果画面は Enter でやり直せる
    if (state === 'pick' && !e.repeat && '123'.indexOf(k) >= 0) { const b = $('cards').children[Number(k) - 1]; if (b) b.click(); return; }
    if (state === 'end' && k === 'Escape') { $('ovCard').classList.add('hide'); return; }
    if (state === 'end' && k === 'Enter' && !e.repeat && !onButton && ready(1200) && $('ovCard').classList.contains('hide')) { e.preventDefault(); begin(mode); return; }
    if (LIVE.indexOf(state) < 0 && state !== 'ending' && state !== 'snap') return;
    if (k === ' ' || k === 'Enter') { e.preventDefault(); Snd.init(); if (!e.repeat && !skip()) pluck(); }
    if (k.indexOf('Arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', e => { if (e.key) keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  window.addEventListener('blur', () => { Object.keys(keys).forEach(k => { keys[k] = false; }); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  function closeBook() { bookOpen = false; pickAt = performance.now(); show('ovTitle'); setLen(); } // 見ているあいだに画面の向きが変わったときのため、はかり直す
  const ready = ms => performance.now() - pickAt >= ms;
  // 迷伝言を読み上げているとちゅうで 次へ進んだとき、のこりの声が 次の画面にかぶらないように止める
  function hush() { Snd.hush(); meiEnd = -9999; }
  function begin(m, id) { Snd.init(); hush(); Snd.click(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); newGame(m, id); }
  $('btnTel').addEventListener('click', e => { e.stopPropagation(); if (state !== 'title' || !ready(300)) return; Snd.init(); Snd.click(); openTel(); });
  $('btnTelClose').addEventListener('click', () => { Snd.click(); closeBook(); });
  $('ovTitle').addEventListener('click', () => { if (state === 'title' && !bookOpen && ready(300)) begin('main'); });
  $('btnBook').addEventListener('click', e => { e.stopPropagation(); if (state !== 'title') return; Snd.init(); Snd.click(); openBook(); });
  $('btnEndless').addEventListener('click', e => { e.stopPropagation(); if (state === 'title' && ready(300)) begin('endless'); });
  $('logs').addEventListener('scroll', logsLook);
  TABS.forEach(q => $(q[0]).addEventListener('click', () => { Snd.click(); openBook(q[1]); }));
  $('mei').addEventListener('click', () => { if (ready(400)) playMei(true); });
  $('btnCard').addEventListener('click', () => { if (state === 'end' && ready(400)) { Snd.click(); openCard(cardLog); } });
  $('btnCardClose').addEventListener('click', () => { Snd.click(); $('ovCard').classList.add('hide'); });
  $('btnSave').addEventListener('click', () => { Snd.click(); saveCard(); });
  $('btnCopy').addEventListener('click', () => { if (state === 'end' && ready(400)) { Snd.click(); copyResult(); } });
  $('btnClose').addEventListener('click', () => { Snd.click(); closeBook(); });
  // 連打や「タップで次へ」の いきおいで、結果を見る前に消してしまわないように 0.9秒待つ
  $('btnRetry').addEventListener('click', () => { if (state === 'end' && ready(900)) begin(mode); });
  $('btnTitle').addEventListener('click', () => { if (state !== 'end' || !ready(900)) return; Snd.init(); hush(); Snd.click(); toTitle(); });
  function muteLook() { $('mute').classList.toggle('off', Snd.muted); $('btnSound').textContent = Snd.muted ? '音：なし' : '音：あり'; }
  function muteFlip() { Snd.setMuted(!Snd.muted); Snd.init(); muteLook(); save(); }
  $('mute').addEventListener('click', () => { muteFlip(); $('mute').blur(); });
  $('btnSound').addEventListener('click', () => { muteFlip(); Snd.click(); });
  $('menu').addEventListener('click', () => { $('menu').blur(); Snd.init(); Snd.click(); pause(); });
  $('btnResume').addEventListener('click', () => { if (ready(200)) resume(); });
  $('btnQuit').addEventListener('click', () => { if (ready(300)) quit(); });
  window.addEventListener('resize', resize);

  /* ---------- 起動 ---------- */
  soul = rec.soul;
  muteLook(); titleLook(); demoInit();
  resize();
  Q.y = baseY(); P.x = prevX = TITLE_CUP; P.y = Q.y + L;
  bandA = titleA(); // 置き場所も、はじめの1コマから体の横に出す
  pickAt = -9999;
  last = performance.now();
  requestAnimationFrame(loop);
})();
