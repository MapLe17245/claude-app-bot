'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d'), gEl = $('g');
  let W = 400, H = 700, S = 1, DPR = 1, bg = null;
  const TOP = 110, BOT = 52; // 上はHUDと お題の帯、下はムズムズゲージ
  const UNDER = TOP + 236; // ボス戦で、ボスの顔と ムズムズゲージの 下になる 高さ
  const mainY = k => G.boss ? UNDER + 26 : H * k; // 画面の 上の方に 大きく出す 文字の 高さ（ふだんは 画面の k 倍の所）。ボス戦では ボスの顔に かけず、ゲージと「◯れんさ」の あいだに 出す

  const G = {
    mode: 'title', kind: 'story', si: 0, st: STAGES[0], lv: 0,
    stars: [], rice: [], foes: [], pep: [], parts: [], waves: [], floats: [], chains: [], links: [],
    boss: null, got: 0, total: 0, goal: 70, time: 75, t: 0, perks: {}, shield: 0, best: 0,
    shake: 0, flash: 0, slow: 0, banner: null, spawnT: 0, foeT: {}, pred: 0, sneezes: 0,
    down: 0, downStep: 0, last: 0, autoT: 1, taught: 0, newSeen: 0, playT: 0, rank: 0, lastSec: 0,
    fever: 0, pol: 0, dark: 0, live: null, conf: [], toast: [], newBad: [], tally: {},
    perfs: 0, sads: 0, hurts: 0, bowls: 0, fevers: 0, taps: 0, bowlT: 9, endT: 0,
    gim: null, gimT: 0, wind: 0, windT: 0, windD: 1, nose: null, later: [], tunnels: 0, met: 0,
    mis: null, misLast: '', odai: 0, rides: 0, lastSn: 0, moraiT: 0,
    streak: 0, topStreak: 0, daily: false, rng: Math.random, lite: false, slowN: 0, card: null,
    dTop: 200, dBot: 450, dR: 154, moved: 0, fail: 0, t0: 0, bossAt: 0, newSkin: [],
    far: null, farCd: 0, fars: 0, zoom: 0, zx: 200, zy: 350, coachUp: false, ebosses: 0,
    miss: 0, misses: 0, bmiss: 0, half: false, // 星に とどかなかった くしゃみ（つづけて／合計）、ボスに とどかなかった連鎖、米が たまった所からの やり直し
    weak: 0, eatP: 0, eatSum: 0, eatIdle: 0, prac: false, pracT: 0, peek: null, peeked: false, peekHit: false, cut: null,
    vac: 0, vacN: 0, vacs: 0, sync: 0, hamos: 0, tour: null, tourT: 16, tours: 0, fest: null, types: null, newsT: '',
    predS: 0, predP: 0, // よそうの れんさ数の、この ための さいだいと、数字が はねる 強さ
    had: 0, tapRun: 0, // 銀河に 入った時の ★の数、つづけて「ちょん押し」した回数
    stops: 0, // ボスの こうげきを くしゃみで 止めた回数
    coachA: 0, coachB: 0, prev: null, // 上に出ている ヒントの 上のはしと 下のはし（出ていない時は 0）、まえの挑戦で どこまで 行けたか
    call: 0, hurry: 0, // 練習中に 星が よってくる のこり秒、のこり10秒の あわただしい曲
    rankT: 0, // 級が 上がったことを 左上に 出しておく のこり秒
    ready: false, readyT: 0, // 画面を おさえるまで 時計を とめて 待っているか（readyT 秒は おさえていても とめておく）
    hops: [], // くしゃみの しぶきが 星へ とんでいく（だれに うつったかを 見せる）
    capY: 0, cap: '', capT: 0, lift: 1, // タイトルの お手本：ことばの高さ、いまの ことば、出てからの秒数、ゆびの 上がりぐあい
    coachT: 1e9, // 下に出ている ヒントの 上のはし（出ていない時は とても大きい数）
    predB: 0, predM: false, // いま はなすと ボスの ムズムズが どれだけ ふえそうか、マスクが とれそうか
    slip: false, // 時間ぎれの時、おちている米で 目標に とどくので、すいこみおわるまで 待っているか
    tipH: null, tipA: 0, tipOff: 0, tipNow: false, // いま 出ている ヒントと こさ、ヒントが 消えてからの 秒数
    home: false, // 練習のあと、おにぎりを まん中へ もどしている とちゅうか
    demoOK: false, demoW: 0, // タイトルの お手本：星が 輪の中に そろったか、そろうのを 待った秒数
    demoTap: false, // タイトルで おにぎりを さわって 出した くしゃみか
    moraiN: 0, // 「もらいムズッ」の 文字を この回に 出した回数
    hz: 0, // ためるほど 画面が おにぎりへ じわっと よる 強さ（0〜1）
    lastW: 0, // 「さいごの 1ぱつ」で、おさえるのを 待つ のこり秒
    learn: false, // 練習のあと、みどりで はなして 星に うつせたか（うつせるまで「目標」の帯が そうさを 言いつづける）
    fa: 0.95, // タイトルの お手本の ゆびの こさ（くしゃみが うつっている間は うすくして、星を 見せる）
    bossM: 0, // ボス戦の 曲の いそぎぐあい（1:ふつう 3:あと1発か のこり10秒）
    beatT: 0, // ボスの大くしゃみの前の「ドクン」が つぎに鳴るまでの秒数
    warp: 0, // 銀河に とびこむ時の、ながれる星の のこり秒
    lostAt: '', lostN: 0, // さいごに 負けた銀河（s0・u1 など）と、つづけて 負けた回数
    sui: false, suiT: 9, // 第1銀河で 米が おちたままか（ヒント「おさえて 米を すう」を 出すか）、かわってからの 秒数
    tipLow: 0, tipTop: 0, // 星が 入らない所の 広さ：下の ヒントの板の分と、上の ヒントの板の分
    away: false // はじめての第1銀河で、おさえているのに とどく所に 星が いないか（「指を うごかして 星へ」と 矢印を 出す）
  };
  const WARP = 0.9;
  // つぎの銀河へ とんでいく 演出（背景だけ。「動きをへらす」の人と おそい端末では 音だけ）
  const warpIn = () => {
    if (!calm && !G.lite) { G.warp = WARP; punch(0.07, W / 2, H * 0.42); }
    Snd.fx('dash');
  };
  // 「みどり」の れんぞくが とぎれた時、まわっていた光が はじけて きえる
  const loseStreak = () => {
    if (G.streak >= 2 && !quiet()) burst(p.x, p.y, 4 + 2 * Math.min(5, G.streak), '#8dffb8', 130, 3);
    G.streak = 0;
  };
  const getReady = s => { G.ready = true; G.readyT = s; };
  const HALF_T = 999; // 米が たまった所からの やり直しで はじめて クリアした銀河の、秒数の かわりに 書く数（銀河ちずでは「クリアずみ」と 出す）
  const RETRY = 0.6; //ボスで 負けた人の やり直しは、米が この わりあいまで たまった所から
  Save.d.za = checkZa(Save.d.za);
  G.za = G.glow = null; // この回の いちばん大きい くしゃみ座と、できた時に 光らせる分
  // 端末で「動きをへらす」に している人には、画面の ゆれ・よりを 出さず、光も 弱くする
  const calm = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const mouse = (() => { try { return window.matchMedia('(hover:hover) and (pointer:fine)').matches; } catch (e) { return false; } })(); // マウスの ある PCか
  const BOOM = 2.6; //ボスの大くしゃみまでの秒数
  const PRAC_N = 8; // 練習中の 星の数。すくなくして、何が おきたか 分かるようにする
  // タイトルの お手本に 出す星。せまい所なので、輪のある 大きい星は 出さない
  const DEMO = { futsu: 5, ojou: 3, akachan: 3, kafun: 1 };
  const EASY = { futsu: 5, ojou: 3, akachan: 4, oyaji: 2, triple: 2, neko: 1.5, kafun: 1.2, shacho: 0.4 };
  // お手本で 星が ならぶ むき（ラジアン）。左右に 分け、ゆびの 絵がある 右下は あける
  const SLOTS = [180, -8, 222, -48, 138, 265, 97].map(d => d / 180 * Math.PI);
  const SLOTS5 = [188, -8, 234, -52, 142].map(d => d / 180 * Math.PI); // せまい画面（星が 5つ）の ならび。すこし 広く あける
  const slots = () => demoN() < 6 ? SLOTS5 : SLOTS;
  const typesNow = () => G.mode === 'title' ? DEMO : G.types || G.st.types;
  // 輪のある 大きい星は くしゃみが とても 遠くへ とどくので、いちどに たくさん 出さない（1発で おわってしまうのを ふせぐ。その星の おまつりは べつ）
  function spawnTypes() {
    const tb = typesNow();
    if (quiet() || G.one || (G.fest && TYPES[G.fest.id].shape === 'ring')) return tb;
    if (G.stars.filter(s => s.T.shape === 'ring' && s.state !== 'out' && !s.dead).length < (first() ? 2 : 4)) return tb;
    const o = {};
    Object.keys(tb).forEach(k => { if (TYPES[k].shape !== 'ring') o[k] = tb[k]; });
    return o;
  }
  // ボスの大くしゃみの あと、ふってきた米を おにぎりが ぜんぶ 吸いこんでいる間か
  const feast = () => G.mode === 'down' && !!G.boss && G.boss.boom && G.down > BOOM + 0.7;
  // 銀河ちずの ★（0〜3）。記録から そのつど数える
  const stKey = () => (G.kind === 'ura' ? 'u' : 's') + G.si;
  const medal = k => { const t = Save.d.tm[k], P = PARS[k]; return !t || !P ? 0 : 1 + (t <= P[0] ? 1 : 0) + ((Save.d.sc[k] || 0) >= P[1] ? 1 : 0); };
  const medalAll = () => Object.keys(PARS).reduce((a, k) => a + medal(k), 0);
  const starTxt = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  const punch = (v, x, y) => { if (v > G.zoom) { G.zoom = v; G.zx = x; G.zy = y; } }; // 画面が ぐっと よる
  // どこまで すすんだ人か（新しい要素を すこしずつ出すため）。0 は まだ第1銀河を こえていない人
  const know = () => Save.d.cleared ? 9 : Math.max(Save.d.stage, G.kind === 'endless' ? G.lv :G.kind === 'one' ? 9 : G.si);
  const feat = k => know() >= FEATS[k].at;
  const rookie = () => know() < 1;
  const first = () => G.kind === 'story' && G.si === 0; // 第1銀河。大きな しかけは 出さず、くしゃみと米だけに しぼる
  const stuck = () => G.kind === 'story' && G.si > 0 && G.fail > 0 && !Save.d.cleared; // 第2銀河から先で 負けて、やり直している人か（5つの銀河を クリアするまで）
  // おくれている人への 手だすけ（本編だけ）。目安の秒数より おくれているほど、星の出す米が すこし ふえる
  const done = () => G.half ? Math.max(0, G.got / G.goal - RETRY) / (1 - RETRY) : G.got / G.goal; // 米あつめの すすみぐあい。米が たまった所からの やり直しは、のこりの分だけで はかる（そうしないと、はじめの 30秒くらい 手だすけが 働かない）
  const help = () => G.kind !== 'story' || G.prac || G.boss || G.mode !== 'play' ? 0
    : first() ? clamp((G.playT - G.t0) / 20 - done() + 0.1 * Math.min(3, G.fail), 0, 0.8) * 2 : // 短いタップばかりの人でも、時間内に ボスまで とどくように、早くから 強く
      clamp((G.playT - G.t0) / (G.st.time * 0.7) - done(), 0, 0.5) * (0.7 + 0.25 * Math.min(3, G.fail)); // 負けるたびに すこし 強くなる
  // 第1銀河では、1つの連鎖で 目標の 3分の1を こえて 米を出したら、そこから先の星の米を へらす（1発だけで ボスまで 行ってしまわないように。おくれている人には 働かない）
  const riceCut = c => !quiet() && first() && help() <= 0 && (c.rice || 0) > G.goal * (G.prac ? 0.16 : 0.33) ? 0.4 : 1; // 練習の米は 本番へ もちこすので、もっと 早くから へらす
  // ボス戦が 20秒を こえたら、本編では くしゃみが すこしずつ よく きくようになる（さいだい 1.6倍）。負けるたびに、はじめから 1割ずつ よく きく
  // 「あと 1発!」と 出ている間は もっと よく きく（言ったとおりに、ほんとうに 1〜2発で 出るように）。時間ぎれの「さいごの 1ぱつ!」では さらに
  const bossHelp = () => (G.kind === 'story' ? 1 + clamp((G.playT - G.bossAt - 20) / 30, 0, 0.6) + 0.1 * Math.min(3, G.fail) : 1) * (nearWin() ? G.time <= 0 ? 2.2 : 1.5 : 1);
  // 星が動ける 上と下のはし。タイトルでは 文字やボタンに かくれない所だけ
  const yT = () => G.mode === 'title' ? G.dTop : TOP;
  const yB = () => G.mode === 'title' ? G.dBot : H - BOT;
  // 星の 頭の高さ（半径の 何倍か）。耳・アンテナ・導火線などが、上の帯に かくれないようにする
  const HEAD = { cat: 1.4, drop: 1.55, robot: 1.6, box: 1.6, fuse: 1.65 };
  const topOf = s => G.mode === 'title' ? yT() - 4 + s.r : yT() + G.tipTop + s.r * (HEAD[s.T.shape] || (s.T.special === 'gold' ? 1.55 : 1.2));
  const lowOf = s => yB() - s.r - G.tipLow; // 星が 止まる 下のはし。ヒントの板に かからない所まで
  const course = () => G.kind === 'ura' ? URA : STAGES;
  const isStory = () => G.kind === 'story' || G.kind === 'ura';
  const rg = (a, b) => a + G.rng() * (b - a); // 「きょうの星空」では 日付から決まる乱数になる
  const badN = () => Object.keys(BADGES).filter(k => Save.d.bad[k]).length;
  const skinOpen = K => K.ura ? Save.d.ura : badN() >= K.need;
  const skinNow = () => SKINS.find(s => s.id === Save.d.skin) || SKINS[0];
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function dayRng(salt) {
    const d = new Date();
    let s = ((d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()) * 31 + salt * 7919) % 2147483646 + 1;
    const f = () => { s = s * 16807 % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 8; i++) f();
    return f;
  }
  const p = { x: 200, y: 400, tx: 200, ty: 400, vx: 0, vy: 0, r: 18, m: 0, lim: 0, hold: false, snz: 0, sad: 0, happy: 0, inv: 0, rot: 0, zoned: false, mask: 0 };
  const quiet = () => G.mode === 'title';
  const lvOf = id => G.perks[id] || 0;
  const combo = id => COMBOS[id].need.every(k => lvOf(k) > 0);
  const gravR = () => quiet() ? G.dR : p.r + 128 * (1 + 0.25 * lvOf('konbu')) * (combo('shibu') ? 1.3 : 1);
  const buzz = v => { try { if (navigator.vibrate && !Save.d.mute) navigator.vibrate(v); } catch (e) { /* 無視 */ } };

  // ===== ごほうびバッジ =====
  function award(id) {
    if (quiet() || Save.d.bad[id] || !BADGES[id]) return;
    Save.d.bad[id] = 1;
    Save.write();
    G.newBad.push(BADGES[id][0]);
    // まだ出ていない バッジのおしらせが あれば 1まいに まとめる（画面の上を ふさぎつづけないように）
    const w = G.toast.find(o => o.bad && o.t === 0);
    if (w) {
      w.bad++;
      w.a = 'バッジ ' + w.bad + 'こ ゲット!';
      w.b = '「' + BADGES[id][0] + '」など。図鑑で 見られるよ';
    } else G.toast.push({ a: 'バッジ「' + BADGES[id][0] + '」', b: BADGES[id][1], t: 0, bad: 1, late: 1 });
    const n = badN();
    SKINS.forEach(K => { if (!K.ura && K.need > 0 && K.need === n) { G.newSkin.push(K.name); toast('きせかえ「' + K.name + '」', '図鑑の「きせかえ」で 着られるよ', 1); } });
  }
  // はじめて使える要素を 1回だけ しょうかいする
  function intro() {
    let hit = false, n = 0;
    Object.keys(FEATS).forEach(k => {
      if (Save.d.tip[k] || !feat(k) || G.toast.some(o => o.tip === k)) return;
      if (!Save.d.cleared && FEATS[k].a) { // はじめに 何枚も つづかないように、あいだを あけて 出す
        G.toast.push({ a: FEATS[k].a, b: FEATS[k].b, t: 0, late: 0, w: 7 + 9 * n++, tip: k }); // 「見せた」と 書くのは 本当に 出した時（updateToast）。出る前に やり直しても、つぎに ちゃんと 出る
        return;
      }
      Save.d.tip[k] = 1;
      hit = true;
    });
    if (hit) Save.write();
  }
  // late：いそがない おしらせ（バッジなど）。遊びの 大事な場面では 待たせる
  // wait：出すまでに 待つ秒数
  function toast(a, b, late, wait) { G.toast.push({ a, b, t: 0, late: late || 0, w: wait || 0 }); }
  // バッジなど（late）は、遊びの とちゅうでは 出さない（具を えらぶ画面・結果・エンディングで まとめて 知らせる）
  // 「あたらしい：お題」などの せつめい（tip）は、ボス戦では 出さない（お題は ボス戦の間 休みで、帯も ボスの顔に かかるため）。つぎの銀河で 出る
  const canToast = o => !G.banner && !(o.w > 0) && !(o.late && G.mode !== 'end') && !(o.tip && G.boss);
  // まだ見せていない バッジや きせかえを 1行に まとめて、おしらせの 列から 外す
  function badgeLine() {
    const nb = G.toast.reduce((q, o) => q + (o.bad || 0), 0), sk = G.toast.find(o => o.late && !o.bad);
    G.toast = G.toast.filter(o => !o.late);
    return nb || sk ? '\n' + [nb ? 'バッジ ' + nb + 'こ' : '', sk ? sk.a : ''].filter(Boolean).join(' ＋ ') + ' ゲット' + (sk ? '' : '（図鑑で 見られる）') : '';
  }
  function updateToast(dt) {
    if (!G.toast.length || G.prac || G.cut || (G.mode !== 'play' && G.mode !== 'down' && G.mode !== 'end')) return; // えらぶ画面や 名のりの あいだは 待たせる
    if (G.mode === 'down' && !toastOn()) return; // ボスの大くしゃみの あいだは、あたらしい おしらせを 出さない
    for (const o of G.toast) if (o.w > 0) o.w -= dt;
    if (G.toast[0].t === 0) { // いま 出してよいものを 先頭へ
      const i = G.toast.findIndex(canToast);
      if (i < 0) return;
      G.toast.unshift(G.toast.splice(i, 1)[0]);
      if (G.toast[0].tip) { Save.d.tip[G.toast[0].tip] = 1; Save.write(); }
      Snd.fx('badge');
    }
    const o = G.toast[0];
    o.t += dt;
    if (o.t > 2.4) G.toast.shift();
  }
  const toastOn = () => G.toast.length > 0 && G.toast[0].t > 0;

  // ===== 画面サイズ =====
  function resize() {
    const iw = Math.max(1, window.innerWidth), ih = Math.max(1, window.innerHeight);
    const w = Math.min(iw, ih * 0.66);
    gEl.style.width = w + 'px';
    gEl.style.height = ih + 'px'; // スマホで アドレスバーが 出入りしても、絵が のびちぢみしないように
    S = w / 400;
    gEl.style.setProperty('--u', S + 'px');
    H = Math.max(500, ih / S);
    DPR = Math.min(G.lite ? 1.2 : 2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * DPR);
    cv.height = Math.round(ih * DPR);
    bg = makeBg(G.st.bg, W, H, Math.min(1.5, S * DPR), G.st === STAGES[0], G.st.view);
    p.tx = clamp(p.tx, p.r, W - p.r);
    p.ty = clamp(p.ty, TOP, H - BOT);
    if (G.mode === 'title') layoutTitle();
  }
  const demoSway = () => { const h = G.dBot - G.dTop; return h < 180 ? h * 0.02 : h < 260 ? h * 0.025 : Math.min(16, h * 0.05); }; // せまい時は ほとんど ゆらさない（PCの画面は 約220。ゆれを へらした分、お手本の 輪を 大きくする）
  const demoSize = () => G.dR < 80 ? 20 : G.dR < 84 ? 26 : G.dR < 108 ? 29 : 32; // お手本の おにぎりの 大きさ。せまい時は 小さくして、星の ならぶ所を あける。たての 長い スマホでは 大きく見せる
  // タイトルのデモは、題名と説明の「あいだ」を測って その中におさめる
  function layoutTitle() {
    const b = document.querySelector('#title .space').getBoundingClientRect();
    let a = b.top / S, z = b.bottom / S;
    if (!(z - a > 60)) { a = H * 0.3; z = H * 0.56; }
    G.capY = z - a > 150 ? z - (z - a < 220 ? 11 : 14) : 0; // お手本の ことばを 出す高さ。せまい画面では 出さない（PCの画面では あいだが 約170）
    if (G.capY) z -= 32;
    G.dTop = a + 8; // 題名は ななめなので、左がわが すこし 下がっている。星が 題名に かからない所から
    G.dBot = z + 2;
    G.dR = clamp((z - a) / 2 - 18 - demoSway(), 46, 154); // ゆれる分と、点線の輪の はみ出し（+6）も ひいて、下の札に 輪が かからないようにする
  }
  function setStageBg(st) {
    G.st = st;
    bg = makeBg(st.bg, W, H, Math.min(1.5, S * DPR), st === STAGES[0], st.view);
  }

  // ===== 画面の切りかえ =====
  const OV = ['title', 'pick', 'over', 'pause', 'zukan', 'map', 'save'];
  function show(id) {
    document.querySelectorAll('.achoo').forEach(e => e.classList.remove('achoo')); // 右上のボタンも ふくむ。くしゃみの とちゅうで 画面を かえると おわりの 合図が 来ないので、つぎに ひらいた時に また くしゃみを しないように 外しておく
    OV.forEach(o => $(o).classList.toggle('show', o === id));
    $('bPause').hidden = !!id;
  }

  // ===== 小さな演出 =====
  // 文字の まん中が 来てよい 上と下のはし。上は お題の帯（108まで）、下は ムズムズゲージ（H-39から）に かからない所
  const topY = size => TOP + size * 0.5, botY = size => H - 44 - size * 0.5;
  // おにぎりの 下に出す ひとこと。下の はしに いる時は、ゲージに かくれないように「声」の さらに上へ 出す
  function floatLow(s, d, size, col, o) {
    const r = p.r * 1.3, up = p.y + r + d > Math.min(botY(size), G.coachT - size * 0.5); // r：自分の 目印の輪の すぐ内がわ
    if (up && !(o.vy < -20)) o.vy = -26; // 声と おなじ速さで 上がるので、追いついて 重ならない
    float(s, p.x, up ? p.y - r - 30 - d : p.y + r + d, size, col, o);
  }
  function float(s, x, y, size, col, o) {
    if (G.floats.length > 44) G.floats.shift();
    o = o || {};
    size = Math.min(size, (W - 20) / s.length);
    const w = textW(s, size), half = Math.min(W / 2 - 4, w / 2), life = o.life || 0.85, vy = o.vy === undefined ? -26 : o.vy, pad = o.tag ? 16 : Math.min(10, W / 2 - half); // pad：画面の はしとの すきま
    const lo = quiet() ? TOP - 6 : toastOn() ? 182 : topY(size), hi = !quiet() ? botY(size) : G.capY ? G.capY - 26 : H - 40; // おしらせの 帯が 出ている間は、その下に 出す
    // 画面の外に文字が はみ出さないように、幅のぶんだけ内側へ
    const f = { s, size, w, col, x: clamp(x, half + pad, W - half - pad), y: clamp(y, lo, hi), t: 0, life, amb: !!o.amb || life < 0.8, rot: o.rot === undefined ? rnd(-0.22, 0.22) : o.rot, vy, tag: !!o.tag, me: !!o.me, hush: !!o.hush, clear: !!o.clear, on: o.on || null, sx: o.on ? o.on.x : 0, sy: o.on ? o.on.y : 0 }; // on：この星に ついて うごく声
    // 文字どうしが 重ならないようにする。星の声などの 小さい文字（amb）は 大事な文字に ゆずり、大事な文字どうしは 上下に ずらす
    // おにぎり自身の声（me）の まわりは、星の声を 消して 1つだけにする。小さい声どうしも 重ねず、あとから 来た方を 出さない（消えかけの 文字とも 重ねない）
    if (f.me) G.floats = G.floats.filter(q => !q.amb || !hitBox(q, f, 1.35));
    if (f.amb) { if (G.floats.some(q => hitBox(q, f, q.me ? 1.35 : 1))) return; } else {
      G.floats = G.floats.filter(q => !q.amb || !hitText(q, f, 1));
      let dir = vy > 0 ? 1 : -1;
      for (let i = 0; i < 6; i++) {
        const q = G.floats.find(e => hitText(e, f, 1));
        if (!q) break;
        const gap = sep(q, f) + 2;
        let ny = q.y + dir * gap;
        if (ny < lo || ny > hi) { dir = -dir; ny = q.y + dir * gap; }
        f.y = clamp(ny, lo, hi);
      }
      // 消えかけの 古い文字は、あたらしい文字に かさなるなら すぐ しまう
      G.floats = G.floats.filter(q => q.t < q.life * 0.8 || Math.abs(q.x - f.x) > (q.w + w) * 0.5 || Math.abs(q.y - f.y) > (tall(q) + tall(f)) * 0.6);
    }
    const b = G.banner;
    if (b && b.n > 0 && f.me && !f.amb && onBanner(f, b)) b.dur = Math.min(b.dur, b.t + 0.12); // つぎの くしゃみを したら、前の「◯れんさ」は 場所を ゆずる
    G.floats.push(f);
  }
  // おにぎり自身の声（くしゃみ・すん・シーン…・会心）には me を つける。つぎの声を 出す前に これで 消して、そばに いくつも ならばないようにする
  const hushMe = () => { G.floats = G.floats.filter(f => !f.me); };
  // おにぎりの声を 出す高さ。上の はしに いる時は 下に出す
  const voiceY = () => p.y - p.r * 1.3 - 21 < TOP + 8 ? p.y + p.r * 1.3 + 21 : p.y - p.r * 1.3 - 21;
  // 文字どうしが 重なっているか。k を 小さくすると、すこしの 重なりは ゆるす
  const tall = f => f.tag ? f.size * 1.7 : f.size; // 板のある文字は、板の高さで 数える
  // 上下に あける きょり。かたむきが ちがう文字は、はしが ぶつかるので その分も あける
  const sep = (a, b) => (tall(a) + tall(b)) * 0.47 + Math.abs((a.rot || 0) - (b.rot || 0)) * Math.min(a.w, b.w) * 0.45;
  const hitBox = (a, b, k) => Math.abs(a.x - b.x) < (a.w + b.w) * 0.5 * k && Math.abs(a.y - b.y) < sep(a, b) * k;
  const hitText = (a, b, k) => a.t < a.life * 0.8 && hitBox(a, b, k); // 消えかけの 文字は 数えない
  // その場所に もう 文字が 出ているか（毎フレーム かく 文字のほうを ひっこめるため）
  const textAt = (x, y, w, size) => G.floats.some(f => hitText(f, { x, y, w, size }, 1));
  // その場所の 文字に かかる 星の数。m は 文字の 高さの 半分、go は 文字が 上がる分の 半分
  // R を わたすと、おにぎりの くしゃみで おされて とまる所（blast の いきおいの やく3分の1）に いる星を 1、いまだけ かかっている星を 0.5 と 数える
  function crowd(x, y, w, m, go, R) {
    let n = 0;
    for (const s of G.stars) {
      if (s.state === 'out' || s.dead) continue;
      const on = (sx, sy) => Math.abs(sx - x) < w / 2 + s.r && Math.abs(sy - y + go) < s.r + m + 6 + go, now = on(s.x, s.y);
      const dx = s.x - p.x, dy = s.y - p.y, d = Math.max(1, Math.hypot(dx, dy)), q = R && d <= R + s.r * 0.6 ? 50 * (1 - d / (R + s.r) * 0.6) : 0;
      if (q > 0 ? on(s.x + dx / d * q, clamp(s.y + dy / d * q, topOf(s), lowOf(s))) : now) n++;
      else if (now) n += 0.5;
    }
    return n;
  }
  // おにぎりへの ひとことを 出す高さ。おにぎりの 上下で、かくれる星が いちばん少ない所を えらぶ（星の顔を かくさないように）
  // R：いま 出す くしゃみの とどく きょり。わたすと、星が 外へ おされた あとの 場所でも 数える（文字を 出した あとに、星が 下へ もぐりこまないように）
  function freeY(w, size, R) {
    const x = clamp(p.x, w / 2 + 5, W - w / 2 - 5), m = (size || 18) * 0.55, out = p.r * 1.3 + 10 + m, up = p.y - out, dn = p.y + out, B = G.boss; // out：自分の 目印の輪に 文字が かからない きょり
    let best = up, bn = 1e9;
    for (const y of [up, dn, up - 24, dn + 24, up - 48]) {
      if (y < Math.max(TOP, G.coachB) + m || y > Math.min(H - BOT + 6, G.coachT) - m) continue; // お題の帯・ゲージ・ヒントの板に かからない所だけ
      const go = y < p.y ? 8 : 0; // 上に出す声は、出たあと 16ほど 上がる。その とちゅうで かかる星も 数える
      const n = crowd(x, y, w, m, go, R)
        + G.rice.filter(r => Math.abs(r.x - x) < w / 2 + 6 && Math.abs(r.y - y) < m + 5).length * 0.3 // おちている米とも なるべく 重ねない
        + (B && Math.abs(x - B.x) < w / 2 + B.r && y > B.y - B.r - m && y < B.y + B.r + 30 + m ? 4 : 0); // ボスの顔と ムズムズゲージも かくさない
      if (n < bn) { bn = n; best = y; }
    }
    return best;
  }
  function part(x, y, vx, vy, col, r, life) {
    if (G.parts.length > (G.lite ? 110 : 260)) return;
    G.parts.push({ x, y, vx, vy, col, r, t: life, life });
  }
  function burst(x, y, n, col, sp, r) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), v = rnd(sp * 0.3, sp);
      part(x, y, Math.cos(a) * v, Math.sin(a) * v, col, rnd(r * 0.5, r), rnd(0.35, 0.8));
    }
  }
  function wave(x, y, R, col, big) {
    if (G.waves.length > 40) G.waves.shift();
    G.waves.push({ x, y, R, col, t: 0, dur: 0.38 + R / 900, big: !!big, seed: rnd(0, 9) });
  }
  // n：れんさの数。わたすと、数に あわせて 文字の 大きさと 色が かわる
  function banner(text, sub, t, n) {
    // 出す高さは 出した時に きめる。おにぎりに かぶる時は、すこし 下に ずらす
    const a = G.boss ? Math.min(Math.max(H * 0.54, 426), H - BOT - 66) : H * 0.4, b = Math.min(a + 150, H - BOT - 75), far = y => Math.abs(p.ty - y - 12); // ボスがいる時は、ボスの ふきだしより 下に
    const B = { text, sub: sub || '', t: 0, dur: t || 1.8, x: W / 2, y: (far(a) < 75 && far(b) > far(a)) || (G.boss && G.floats.some(f => f.hush && Math.abs(f.y - a) < 34)) ? b : a, n: n || 0 }; // 「ムズムズ +◯%」が おにぎりの下に 出ている時も、下の がわに
    if (!G.boss) { // 星の顔・おにぎり・ほかの文字を いちばん かくさない所を えらぶ（おなじなら いつもの所）
      const half = Math.min(W / 2 - 8, Math.max(textW(text, bannerSize(B)), B.sub ? textW(B.sub, Math.min(19, 370 / B.sub.length)) : 0) / 2);
      const xs = B.n > 0 && B.n < 9 ? [0, -80, 80].map(d => clamp(W / 2 + d, half + 8, W - half - 8)) : [W / 2]; // 小さい連鎖の 文字は、左右にも ずらしてよい
      let best = 1e9;
      // 文字の 上のはしと 下のはし（下の 小さい行と、かたむきの分も ふくむ）。この中に 顔が 入る星と おにぎりを 数える
      const big = bannerSize(B), hiT = big * 0.6 + 4, loT = (B.sub ? big * 0.95 + 10 : big * 0.6) + 4, hit = (sy, r, y) => sy + r > y - hiT && sy - r < y + loT;
      const ys = [a,Math.max(200, H * 0.33), H * 0.47, b, Math.max(190, H * 0.26), Math.min(H * 0.66, H - BOT - 110)];
      if (B.n > 0 && B.n < 9 && !toastOn() && !G.coachB) ys.push(TOP + 42); // 小さい連鎖の 文字は、帯の すぐ下の あいた所も つかう
      for (const y of ys) for (const x of xs) {
        const v = G.stars.reduce((n, s) => n + (!s.dead && hit(s.y, s.r * 0.8, y) && Math.abs(s.x - x) < half + s.r * 0.8 ? s.state !== 'out' ? 1 : s.t > 0.35 ? 0.3 : 0 : 0), 0) // きえていく とちゅうの 星は、すこしだけ 数える
          + (G.stars.some(s => s.tail && Math.abs(s.y - y - 10) < 80 && Math.abs(s.x - x) < half + 60) ? 2 : 0) // しめの ひとことを 言う星の まわりも あける
          + (hit(p.ty, p.r * 1.3 + 8, y) && Math.abs(p.tx - x) < half + p.r * 1.3 ? 9 : 0) + G.floats.filter(f => !f.amb && Math.abs(f.y - y - 10) < 50 && Math.abs(f.x - x) < half + f.w / 2).length * 4 + (x === W / 2 ? 0 : 0.5);
        if (v < best) { best = v; B.x = x; B.y = y; }
      }
    }
    B.half = Math.max(textW(text, bannerSize(B)), B.sub ? textW(B.sub, Math.min(19, 370 / B.sub.length)) : 0) / 2;
    for (const f of G.floats) if (f.me && onBanner(f, B)) f.t = Math.max(f.t, f.life * 0.8); // おにぎりの声が くっつく時は、声を 早めに しまう
    G.banner = B;
  }
  // 大きい文字が 出たあとに おにぎりが 下へ もぐりこんだら、文字の ほうが 上か下へ すっと どく（banner は 出した時の 場所しか 見ないため）
  function dodge(b, dt) {
    const big = bannerSize(b), up = big * 0.6 + 8, dn = (b.sub ? big * 0.95 + 10 : big * 0.6) + 8; // かたむきの分も ふくむ
    const R = p.hold && p.sad <= 0 ? p.r * 1.25 + 37 : p.r * 1.3 + (G.ready && !G.prac && !p.hold ? 56 : 8); // ためている時は「いま はなせ!」など、始まりを 待っている時は「きみ」の 文字まで
    if (Math.abs(p.x - b.x) > b.half + p.r * 1.3 + 8 || p.y + R < b.y - up || p.y - R > b.y + dn) return;
    const lo = G.boss ? Math.max(H * 0.54, 426) : (toastOn() ? 162 : Math.max(TOP, G.coachB)) + up, hi = Math.min(H - BOT, G.coachT) - dn; // ボス戦では、ボスの ゲージや ふきだしの 高さへは 上がらない
    let to = null, best = 1e9;
    for (const y of [p.y - R - dn, p.y + R + up]) {
      if (y < lo || y > hi) continue;
      const v = Math.abs(y - b.y) + (G.floats.some(f => !f.amb && !f.me && Math.abs(f.x - b.x) < b.half + f.w / 2 && f.y > y - up - f.size * 0.5 && f.y < y + dn + f.size * 0.5) ? 400 : 0); // 「大すいこみ!」などの 大事な文字が ある がわは さける
      if (v < best) { best = v; to = y; }
    }
    if (to === null) return; // どちらにも 入らない時は、そのまま
    b.y += clamp(to - b.y, -460 * dt, 460 * dt);
    for (const f of G.floats) if (f.me && onBanner(f, b)) f.t = Math.max(f.t, f.life * 0.8);
  }
  // 文字 f が、大きい文字 b（下の 小さい行も ふくむ）に 重なるか、くっつくか
  const onBanner = (f, b) => {
    const big = bannerSize(b), m = f.size * 0.5 + 8;
    return Math.abs(f.x - b.x) < b.half + f.w / 2 + 4 && f.y > b.y - big * 0.6 - m && f.y < b.y + (b.sub ? big * 0.95 + 10 : big * 0.6) + m;
  };
  // 大きい文字の サイズ。「◯れんさ」は 小さい連鎖なら ひかえめに（星の顔を かくさない）、大きい連鎖ほど でかく する
  const bannerSize = b => b.n ? Math.min(56, 27 + b.n * 1.7) : Math.min(b.text.length > 7 ? 34 : 44, 372 / b.text.length);
  // その場所に 文字を 出すと、いくつの 星の顔が かくれるか（me は 数えない）
  const faces = (x, y, w, h, me) => G.stars.filter(s => s !== me && s.state !== 'out' && Math.abs(s.x - x) < w / 2 + s.r * 0.7 && Math.abs(s.y - y) < h / 2 + s.r * 0.7).length;
  // その場所の 文字が、星の体に すこしでも かかるか（消えていく とちゅうの星も 数える）。なくても こまらない 小さい文字は、かかるなら 出さない
  const hides = (x, y, w, h, me) => G.stars.some(s => s !== me && !s.dead && !(s.state === 'out' && s.t < 0.3) && Math.abs(s.x - x) < w / 2 + wide(s) + 2 && Math.abs(s.y - y) < h / 2 + s.r + 2);
  // すみの「◯れんさ」の 数字の 高さと、そこに 文字が かかるか（星の声が 数字の うしろに もぐって、どちらも 読めなくならないように）
  // up：すみが 両方とも ふさがっている時に、上へ ずらす 長さ（livePlace が きめる）
  const liveY = up => Math.min(H - 156, G.coachT - 58) - (up || 0); // 下に 2行の ヒントが 出ている時は、板に かからない所まで 上げる
  const onLive = (x, y, w, size) => { const L = G.live; if (!L || L.off || G.mode !== 'play') return false; const ly = liveY(L.up); return Math.abs(x - L.x) < w / 2 + 46 && y > ly - 36 - size / 2 && y < ly + 58 + size / 2; };
  // 「◯れんさ」の 数字を 出す所。右下と 左下が 先で、どちらも おにぎりか 星の顔に かかるなら、その 上の あいた所も つかう（ボス戦では 上が こみあうので、下の すみだけ）
  // いちど 出したら なるべく うごかさない。おにぎりが 来た時と、顔が かくれていて もっと よい所が ある時だけ（0.7秒に 1回まで）うつる
  function livePlace(old) {
    const cost = o => {
      const y = liveY(o.up) + 11; // 数字と「れんさ」を あわせた まん中
      return (Math.abs(p.x - o.x) < 90 && Math.abs(p.y - y) < 106 ? 99 : 0) + faces(o.x, y, 96, 84) + o.up * 0.003
        + G.floats.filter(f => Math.abs(f.x - o.x) < f.w / 2 + 46 && Math.abs(f.y - y) < 48 + f.size / 2).length * 1.5 // もう 出ている 星の声も さける
        + (o.up && G.foes.some(f => Math.abs(f.x - o.x) < 80 && Math.abs(f.y - y) < 80) ? 2 : 0)
        + (o.up && G.peek && o.x > W / 2 && Math.abs(G.peek.y - y) < 140 ? 3 : 0)
        + (o.up && G.banner && !(G.banner.n > 0) && onBanner({ x: o.x, y, w: 92, size: 84 }, G.banner) ? 3 : 0);
    };
    let best = null, bv = 1e9;
    for (const up of G.boss || G.ally ? [0] : [0, 110, 220]) {
      if (up && liveY(up) - 40 < Math.max(TOP + 60, G.coachB)) continue; // 上の帯や ヒントの板には かからない所だけ
      for (const x of [W - 62, 62]) { const v = cost({ x, up }); if (v < bv) { bv = v; best = { x, up, at: G.t }; } }
    }
    if (old && !old.off && !(G.boss && old.up)) {
      const v = cost(old);
      if (v < 99 && (v - bv < 0.9 || G.t - old.at < 0.7)) return { x: old.x, up: old.up, at: old.at };
    }
    return best;
  }
  // お茶わんなど x, y で おきたことの 文字を 出す場所。上・下・よこのうち、星の顔・おにぎり・ボス・ほかの文字を いちばん かくさない所
  function spot(s, x, y, size) {
    const w = textW(s, size), r = p.r * 1.3 + 6, B = G.boss;
    let best = [x, y - 24], bv = 1e9;
    [[0, -24], [0, 34], [w / 2 + 30, 0], [-w / 2 - 30, 0], [0, -54], [0, 62]].forEach((o, i) => {
      const X = clamp(x + o[0], w / 2 + 6, W - w / 2 - 6), Y = y + o[1];
      if (Y < Math.max(TOP, G.coachB) + size * 0.5 || Y > Math.min(H - BOT + 6, G.coachT) - size * 0.5) return; // 上の帯・ゲージ・ヒントの板に かからない所だけ
      const v = faces(X, Y, w + 6, size + 8) + i * 0.15 + (onLive(X, Y, w, size) ? 2 : 0)
        + (Math.abs(X - p.x) < w / 2 + r && Math.abs(Y - p.y) < size / 2 + r ? 3 : 0)
        + (B && Math.abs(X - B.x) < w / 2 + B.r && Y > B.y - B.r && Y < B.y + B.r + 34 + size / 2 ? 3 : 0)
        + G.floats.filter(f => !f.amb && Math.abs(f.x - X) < (f.w + w) / 2 && Math.abs(f.y - Y) < (tall(f) + size) * 0.6).length * 2;
      if (v < bv) { bv = v; best = [X, Y]; }
    });
    return best;
  }
  const floatAt = (s, x, y, size, col, life) => { const o = spot(s, x, y, size); float(s, o[0], o[1], size, col, { rot: rnd(-0.06, 0.06), life: life || 0.9, vy: -6 }); };
  function see(id) {
    if (quiet() || Save.d.seen[id]) return; // タイトルのデモでは登録しない
    Save.d.seen[id] = 1;
    G.newSeen++;
    Save.write();
    if (Object.keys(Save.d.seen).length >= 20) award('zukan');
  }

  // ===== 出現 =====
  function pickType(tb) {
    const ks = Object.keys(tb);
    let s = 0;
    ks.forEach(k => { s += tb[k]; });
    let r = G.rng() * s;
    for (const k of ks) { r -= tb[k]; if (r <= 0) return k; }
    return ks[0];
  }
  const edgeOf = T => T.shape === 'ring' ? T.r * 1.6 + 10 : T.r * 1.4 + 14; // 輪のある星は 輪のぶんだけ、ほかの星は くしゃみで 横に のびる分（1.4倍）だけ 内がわに。update の「とまる はし」より かならず 大きくする（小さいと、はしに はりつく）
  const wide = s => s.T.shape === 'ring' ? s.r * 1.5 : s.T.shape === 'twin' ? s.r * 1.38 : s.r; // 輪のある星は、輪が となりの星の 顔に かからないように すこし はなす。ふたご星は 横に 2つ ならんでいる分（draw.js の bodyPath）
  // 星どうしの 間を あける時の 半径。輪は ななめ（draw.js の -0.3）に 長いので、輪の のびている むき（ux, uy）では 輪の はしまで 数える
  const span = (s, ux, uy) => s.T.shape === 'ring' ? s.r * Math.max(1.5, 1.8 * Math.abs(ux * 0.955 - uy * 0.296)) : s.T.shape === 'twin' ? s.r * Math.max(1, 0.76 + 0.62 * Math.abs(ux)) : s.r; // ふたご星は よこだけ 広い
  // くしゃみを している間、星は 横に 1.4倍まで のびる（draw.js の drawStar の sx と おなじ）。のびた体が となりの星の 顔に かからないように、その分も あける
  const puffX = (s, ux) => s.state === 'sneeze' ? 1 + 0.4 * clamp(s.t / 0.35, 0, 1) * Math.abs(ux) : 1;
  // 画面を 上・中・下に 分けて、星が 1つ以下しか いない段が あれば その 上と下のはしを かえす（おにぎりが 引きよせつづけると、上の方が からっぽに なるため）
  function thinBand() {
    const a = yT(), h = (yB() - a) / 3, n = [0, 0, 0];
    for (const s of G.stars) if (s.state !== 'out' && !s.dead && !s.fall && !s.tour) n[clamp(Math.floor((s.y - a) / h), 0, 2)]++;
    const k = n.indexOf(Math.min(...n));
    return n[k] <= 1 ? [a + h * k, a + h * (k + 1)] : null;
  }
  // 大きい文字（「◯れんさ」など）が 出ている所か。連鎖が おわると 文字と おなじ時に 星を 足しはじめるので、文字の うしろに わいて 顔が かくれないようにする
  // いっぱつ勝負（きょうの星空）では 使わない（乱数を つかう回数が 変わると、ならびも 変わるため）
  function behindBanner(x, y, r) {
    const b = G.banner;
    if (!b || G.one || G.mode !== 'play') return false;
    const big = bannerSize(b);
    return Math.abs(x - b.x) < b.half + r + 4 && y + r > b.y - big * 0.6 - 4 && y - r < b.y + (b.sub ? big * 0.95 + 10 : big * 0.6) + 4;
  }
  function spawnStar(inside) {
    // 遊んでいる とちゅうで 足す星だけ、すいている段へ 出す（銀河の はじめ・花粉警報・いっぱつ勝負・ボス戦では 使わない）
    const thin = !inside && G.mode === 'play' && !G.ready && !G.prac && !G.boss && !G.one ? thinBand() : null, inThin = y => !thin || (y >= thin[0] && y <= thin[1]);
    let id = pickType(spawnTypes());
    if (quiet()) for (let i = 0; i < 6 && G.stars.filter(s => s.id === id && s.state !== 'out').length >= 2; i++) id = pickType(spawnTypes()); // お手本では、おなじ星ばかり ならばないようにする
    const T = TYPES[id];
    let x, y, push = 0, slot;
    if (quiet()) { // お手本：あいている ならび場所と おなじ がわに、ほかの星から はなして 出す
      const live = G.stars.filter(s => s.state !== 'out');
      slot = slots().find(a => !live.some(s => s.slot === a));
      if (slot === undefined) slot = slots()[0];
      let bd = -1;
      for (let i = 0; i < 8; i++) {
        const qx = clamp(W / 2 + (Math.cos(slot) < -0.1 ? -1 : 1) * rnd(98, 160), edgeOf(T), W - edgeOf(T)), qy = rnd(yT() + 20, yB() - 20);
        const d = live.reduce((a, s) => Math.min(a, Math.hypot(s.x - qx, s.y - qy)), 999);
        if (d > bd) { bd = d; x = qx; y = qy; }
      }
    } else if (inside || G.ready || Math.random() < 0.55) { // 始まりを 待っている間は、はしで 切れた 星を 見せないように 画面の中に 出す
      const qx = G.daily ? W / 2 : p.tx, qy = G.daily ? H * 0.62 : p.ty; // 銀河の はじめは おにぎりが 下から 入ってくるので、行く先で 見る
      for (let i = 0; i < 8; i++) {
        x = rg(edgeOf(T), W - edgeOf(T));
        const v = rg(0, 1);
        y = yT() + 20 + v * (yB() - yT() - 40);
        if (i < 4 && !inThin(y)) continue; // 4回 ためして だめなら、どの段でも よい
        if (i < 7 && behindBanner(x, y, T.r)) continue;
        if (Math.hypot(x - qx, G.daily ? (v - 0.61) * 598 : y - qy) > 110 && !(G.boss && Math.hypot(x - G.boss.x, y - G.boss.y) < G.boss.r + T.r + 34)) break; // ボスの 顔の上にも 出さない。 「きょうの星空」は、画面の たての長さが ちがっても 乱数を つかう回数が おなじに なるように（ちがうと、星の しゅるいも ならびも 変わってしまう）、高さ800の 画面として はかる
      }
    } else {
      x = Math.random() < 0.5 ? -24 : W + 24;
      let bd = -1e9; // 5回とも 大きい文字の 高さだった時も、かならず どれかに きまるように
      for (let i = 0; i < 5; i++) { // 入り口が ほかの星で ふさがっていない 高さを えらぶ（はしで つかえて、顔が 切れたままに ならないように）
        const qy = rnd(yT() + 20, yB() - 30), ex = x < 0 ? 40 : W - 40, d = G.stars.reduce((a, s) => Math.min(a, Math.hypot(s.x - ex, s.y - qy)), 999), v = d + (d > 50 && inThin(qy) ? 1000 : 0) - (behindBanner(x < 0 ? 60 : W - 60, qy, T.r) ? 2000 : 0); // すいている段を 先に えらぶ（入り口が ふさがっている 高さは のぞく）
        if (v > bd) { bd = v; y = qy; }
      }
      push = x < 0 ? 130 : -130; // 画面の中へ すべりこむ
    }
    const a = rg(0, TAU), v = rg(6, 18);
    G.stars.push({
      id, T, slot, x, y, r: T.r, vx: Math.cos(a) * v + push, vy: Math.sin(a) * v, dx: Math.cos(a) * v, dy: Math.sin(a) * v,
      state: 'idle', t: 0, t0: 1, age: 0, seed: rnd(0, 50), sleep: 0, mask: T.special === 'mask', chain: null, left: 1,
      cool: G.fever > 0 ? 0.9 : 0, // 花粉警報で わいた星が すぐ うつると連鎖が終わらないので、少し待つ
      hot: false, dead: false
    });
    if (G.mode === 'play') { // はじめから、星が いてよい 高さに 出す（出た つぎの 1コマで、板の外へ とばないように）
      const s = G.stars[G.stars.length - 1];
      s.y = clamp(s.y, topOf(s), lowOf(s));
    }
  }
  // from：米を 出した星の 半径。わたすと、星の ふちから まわりへ むらなく とび出す（星の上に 米が つもって、何なのか 分からなくならないように）
  function spawnRice(x, y, v, sp, from) {
    v = Math.round(v);
    if (v <= 0) return;
    const n = Math.min(v, G.rice.length > 200 ? 3 : 14), a0 = rnd(0, TAU);
    let rest = v;
    for (let i = 0; i < n; i++) {
      const val = i === n - 1 ? rest : Math.floor(v / n);
      rest -= val;
      const a = from ? a0 + (i + rnd(-0.3, 0.3)) / n * TAU : rnd(0, TAU), q = rnd(from ? 0.5 : 0.35, 1) * (sp || 110), d = (from || 0) * 0.7;
      G.rice.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * q, vy: Math.sin(a) * q, v: val, a: rnd(0, TAU), t: first() ? 15 : 11, age: 0 });
    }
  }
  function spawnFoe(kind, x, y, o) {
    const edge = Math.random() < 0.5 ? -26 : W + 26;
    const f = Object.assign({ kind, x: x === undefined ? edge : x, y: y === undefined ? rnd(TOP + 10, H * 0.7) : y, vx: 0, vy: 0, r: 13, rot: rnd(0, TAU), t: 0, stun: 0, flee: false, dead: false, life: 40 }, o || {});
    if (kind === 'burr' && !o) { f.vx = f.x < 0 ? rnd(25, 50) : -rnd(25, 50); f.vy = rnd(-15, 25); }
    if (kind === 'bowl' || kind === 'clock') { f.vx = f.x < 0 ? rnd(46, 62) : -rnd(46, 62); f.r = 20; f.y = G.boss ? rnd(TOP + 240, Math.max(TOP + 250, H - BOT - 60)) : rnd(TOP + 40, H - BOT - 120); }
    if (kind === 'hole') {
      f.x = rnd(60, W - 60);
      f.y = rnd(G.boss ? UNDER : TOP + 60, H - BOT - 90); // ボス戦では、ボスの うしろに かくれない 高さに
      if (Math.hypot(f.x - p.x, f.y - p.y) < 130) f.x = f.x > W / 2 ? f.x - 150 : f.x + 150;
      f.r = 20;
      f.life = 13;
    }
    G.foes.push(f);
    if (FOE_TIPS[kind] && !Save.d.tip[kind] && !G.toast.some(o => (!o.late && !(o.w > 0)) || o.t > 0) && !rookie() && !G.boss) { // ボス戦では、帯が ボスの顔に かかるので 言わない。 // おしらせが 重なる時は つぎの機会に
      Save.d.tip[kind] = 1;
      Save.write();
      toast(FOE_TIPS[kind][0], FOE_TIPS[kind][1]);
    }
  }

  // ===== 銀河ごとの しかけ =====
  function setGim(g) {
    G.gim = g || null;
    G.gimT = 7;
    G.gimTip = '';
    G.wind = G.windT = G.met = 0;
    G.nose = g === 'nose' ? [{ x: 0, y: 0, cool: 0, snz: 0 }, { x: 0, y: 0, cool: 0, snz: 0 }] : null;
    if (G.nose) moveNose();
    if (!g) return;
    const k = 'g_' + g, n = Number(Save.d.tip[k]) || 0; // おなじ しかけの せつめいは 2回まで（一時停止の画面で いつでも 読める）
    if (n >= 2) return;
    // 本編で はじめて会う しかけは、銀河の始めの ほかの せつめい（あたらしい要素・じゃまもの）が おわったころに、せつめいと いっしょに 始める
    if (!n && g !== 'nose' && G.kind === 'story' && !Save.d.cleared) { G.gimT = g === 'meteor' ? 26 : 19; G.gimTip = g; return; } // 流星の 第4銀河は、のりくしゃみ（7秒）と いがぐり（12秒）の せつめいが 先に あるので、もっと あとに
    gimTell(g);
  }
  function gimTell(g) {
    const k = 'g_' + g;
    Save.d.tip[k] = (Number(Save.d.tip[k]) || 0) + 1;
    Save.write();
    toast(GIMS[g][0], GIMS[g][1]);
  }
  function moveNose() {
    const h = H - TOP - BOT, t = G.t;
    G.nose[0].x = 58 + Math.sin(t * 0.5) * 18;
    G.nose[0].y = Math.max(G.boss ? UNDER + 26 : 0, TOP + h * 0.46 + Math.sin(t * 0.37) * h * 0.07); // 背の低い画面の ボス戦で、ボスの顔や ゲージに かからない高さまで さげる
    G.nose[1].x = W - 58 + Math.sin(t * 0.43 + 2) * 18;
    G.nose[1].y = TOP + h * 0.74 + Math.sin(t * 0.31 + 1) * h * 0.07;
  }
  function updateGim(dt) {
    if (G.nose) {
      moveNose();
      for (const n of G.nose) { n.cool = Math.max(0, n.cool - dt); n.snz = Math.max(0, n.snz - dt); }
    }
    if (G.ready) return; // 始まりを 待っている間は、風も 流星の列も 止めておく（一時停止から もどった時に、おにぎりだけ 流されないように）
    if (G.windT > 0) {
      G.windT -= dt;
      if (G.windT <= 0) { G.wind = 2.6; Snd.fx('wind'); }
    } else if (G.wind > 0) {
      G.wind -= dt;
      const a = G.windD * 175 * dt;
      for (const s of G.stars) if (s.state === 'idle') s.vx += a;
      for (const r of G.rice) r.vx += a;
      for (const e of G.pep) e.vx += a;
      p.tx += G.windD * 26 * dt;
    }
    if (G.met > 0) { // 流星が 1つずつ ならんで とんでくる
      const before = Math.ceil(G.met / 0.17);
      G.met -= dt;
      if (Math.ceil(Math.max(0, G.met) / 0.17) < before) {
        spawnStar(true);
        const s = G.stars[G.stars.length - 1];
        s.x = G.windD > 0 ? -24 : W + 24;
        s.y = G.metY;
        s.fall = { x: G.windD * 158, y: 62 };
        s.vx = s.fall.x;
        s.vy = s.fall.y;
        s.mask = false;
      }
    }
    if (!G.gim || G.gim === 'nose') return;
    G.gimT -= dt;
    if (G.gimTip && G.boss) { G.gimT = Math.max(G.gimT, 2); return; } // まだ せつめいしていない しかけは、ボス戦の とちゅうでは 始めない（せつめいの 帯が ボスの顔に かかり、おぼえることも ふえるため。つぎに 来た時に 出す）
    if (G.gimTip && G.gimT < 1.8) { gimTell(G.gimTip); G.gimTip = ''; } // しかけが 始まる すこし前に、なにが おきるかを 言う
    if (G.gimT > 0) return;
    if (G.fever > 0 || G.tour || G.far || G.peek) { G.gimT = 1.5; return; } // 大きな できごとは 一度に 1つだけ。おわるまで 待つ
    G.windD = Math.random() < 0.5 ? 1 : -1;
    if (G.gim === 'wind') {
      G.gimT = rnd(11, 14);
      G.windT = 1.1;
      float(G.windD > 0 ? '風が くるぞ →' : '← 風が くるぞ', W / 2, G.boss ? mainY() : TOP + 46, 20, '#ffd890', { rot: 0, life: 1.2 });
    } else if (G.gim === 'meteor') {
      G.gimT = rnd(12, 16);
      G.met = 0.17 * 8;
      G.metY = G.boss ? UNDER + rnd(10, 40) : rnd(TOP + 70, H * 0.5); // ボス戦では、列が ボスに ぶつかって くずれないように 下を とおす
      float('流星の列!', G.windD > 0 ? 80 : W - 80, G.metY - 30, 20, '#ffe36b', { rot: 0, life: 1.2 });
      Snd.fx('meteor');
    } else if (G.gim === 'clock') {
      G.gimT = rnd(13, 17);
      if (!G.foes.some(f => f.kind === 'clock')) spawnFoe('clock');
    }
  }
  // トンネルを通った くしゃみなど、少しおくれて おこること
  function updateLater(dt) {
    const L = G.later;
    if (!L.length) return;
    G.later = [];
    for (const o of L) {
      o.t -= dt;
      if (o.t > 0) { G.later.push(o); continue; }
      wave(o.x, o.y, o.R, '#ffb3a2', true);
      burst(o.x, o.y, 10, '#ffd0c4', o.R * 2, 3);
      float('ふんっ!', o.x, o.y - 32, 20, '#ffd0c4', { life: 0.7 });
      Snd.fx('nose');
      G.tunnels++;
      if (G.tunnels >= 6) award('nose');
      blast(o.x, o.y, o.R, o.c, false, null, true);
      o.c.live--;
    }
  }
  const tunnelR = R => Math.max(80, R * 0.9);

  // ===== 団体さま：同じ星が 旗をたてて 画面を よこぎる =====
  function startTour() {
    const ks = Object.keys(TOURS).filter(k => typesNow()[k]);
    if (!ks.length) { G.tourT = 20; return; }
    const id = ks[Math.floor(Math.random() * ks.length)], S0 = TYPES[id], n = Math.min(10, 6 + 2 * Math.floor(misLv() / 3));
    const d = Math.random() < 0.5 ? 1 : -1, one = { T: S0, r: S0.r }, gap = span(one, 1, 0) * 2 + 9, gapY = span(one, 0, 1) * 2 + 9; // よこと たての 間。「重なりをほどく」で はなす 幅より すこし 広くする（せまいと、列に もどる力と おしあって 列が くずれる）
    const T = { id, n, d, gap, x: d > 0 ? -20 : W + 20, y: rnd(H * 0.44, H * 0.68), t: 0, len: Math.ceil(n / 2) * gap, lead: null };
    G.tour = T;
    for (let i = 0; i < n; i++) {
      spawnStar(true);
      const s = G.stars[G.stars.length - 1];
      s.id = id;
      s.T = S0;
      s.r = S0.r;
      s.mask = false;
      s.tour = T;
      s.sx = -d * Math.floor(i / 2) * gap; // 2列で ならんで歩く
      s.sy = (i % 2 - 0.5) * gapY;
      s.x = T.x + s.sx;
      s.y = T.y + s.sy;
      s.vx = d * 42;
      s.vy = 0;
    }
    Snd.fx('tour');
    if (!Save.d.tip.tour) {
      Save.d.tip.tour = 1;
      Save.write();
      toast(TOURS[id] + '、ご到着!', '1回の連鎖で 全員に うつすと ボーナス');
    } else float(TOURS[id] + '、ご到着!', W / 2, T.y - gapY - 44, 19, '#ffd0d8', { rot: 0, life: 1.8, vy: -5 });
  }
  function updateTour(dt) {
    const T = G.tour;
    if (!T) {
      if (G.boss || G.peek) return; // ボスが 見えている間は、あたらしい団体さまを よばない
      G.tourT -= dt;
      if (G.tourT <= 0 && feat('grp') && G.fever <= 0 && G.met <= 0 && G.wind <= 0 && G.windT <= 0 && !G.far && G.time > 5) startTour();
      return;
    }
    T.t += dt;
    T.x += T.d * 42 * dt;
    const rest = G.stars.filter(s => s.tour === T && s.state === 'idle' && !s.dead);
    T.lead = rest[0] || null;
    const gone = T.d > 0 ? T.x - T.len > W + 30 : T.x + T.len < -30;
    if (rest.length && !gone) return;
    if (gone && rest.length) { // 見おくり
      rest.forEach(s => { s.dead = true; });
      float('また来るね〜', T.d > 0 ? W - 60 : 60, T.y, 17, '#ffd0d8', { rot: 0, life: 1.1 });
    }
    G.tour = null;
    G.tourT = rnd(19, 26);
  }
  function tourHit(s, c) {
    const T = s.tour;
    if (c.tour !== T) { c.tour = T; c.tourN = 0; }
    c.tourN++;
    if (c.tourN !== T.n || G.mode !== 'play') return;
    const n = 20 + misLv() * 5;
    G.tours++;
    G.time += 2;
    spawnRice(s.x, s.y, n, 200);
    wave(s.x, s.y, 170, '#ffd0d8', true);
    float('団体さま 全員スッキリ!', W / 2, mainY(0.3), 27, '#ffb3c4', { rot: -0.04, life: 1.7, vy: -8 });
    float('+' + n + 'つぶ +2秒', W / 2, mainY(0.3) + 34, 19, '#8dffb8', { rot: -0.04, life: 1.7, vy: -8 });
    punch(0.05, s.x, s.y);
    Snd.fx('goal');
    award('tour');
  }

  // ===== どんぶり惑星：大連鎖になると 背景にまで うつる =====
  const FAR_R = 57.6; // 背景の絵と 同じ大きさ
  function startFar(c) {
    if (G.far || G.farCd > 0 || G.mode !== 'play' || G.one || !bg || !bg.bowl || first() || !feat('far')) return;
    const B = bg.bowl;
    c.live++; // くしゃみが出るまで 連鎖を終わらせない
    G.far = { t: 0, c, x: clamp(B.x, 76, W - 76), y: B.y, rot: B.rot, st: 'muzu' };
    float('ん…? 背景が ムズムズしてる', W / 2, B.y - 84, 20, '#ffd0e4', { rot: 0, life: 1.3, vy: -6 });
    Snd.fx('far');
  }
  function updateFar(dt) {
    G.farCd = Math.max(0, G.farCd - dt);
    const f = G.far;
    if (!f) return;
    f.t += dt;
    if (f.st === 'muzu' && f.t >= TYPES.donburi.delay) {
      const T = TYPES.donburi, c = f.c, y = Math.min(f.y, H - BOT - 40);
      f.st = 'sneeze';
      f.t = 0;
      c.map.push({ x: f.x, y, k: 'donburi', p: c.map.length - 1, t: c.age });
      countUp(c);
      see('donburi');
      G.tally.donburi = (G.tally.donburi || 0) + 1;
      G.fars++;
      award('far');
      Snd.sneeze(T.pitch, 1, c.n, 'ring');
      Snd.fx('don');
      G.shake = Math.max(G.shake, 18);
      G.flash = Math.max(G.flash, 0.3);
      punch(0.07, f.x, f.y);
      buzz([40, 30, 90]);
      wave(f.x, y, T.range, '#ffd0e4', true);
      wave(f.x, y, T.range * 1.6, '#ffffff', true);
      burst(f.x, y - 30, 34, '#ffffff', 420, 5);
      float('ドンブラック', W / 2, H * 0.6, 44, '#ffd0e4', { rot: -0.06, life: 1.5, vy: -10 });
      float('ショイ!!', W / 2, H * 0.6 + 48, 50, '#ffe36b', { rot: -0.06, life: 1.5, vy: -10 });
      c.x = f.x;
      c.y = y;
      blast(f.x, y, T.range, c, false, null, true);
      const n = T.rice + misLv() * 6; // 山もりの ごはんが ふってくる
      for (let i = 0; i < 4; i++) spawnRice(clamp(f.x + (i - 1.5) * 46, 20, W - 20), y - 50 - (i % 2) * 24, n / 4, 210);
      c.live--;
    } else if (f.st === 'sneeze' && f.t > 0.5) { f.st = 'out'; f.t = 0; }
    else if (f.st === 'out' && f.t > 1.8) { G.far = null; G.farCd = 10; }
  }
  function drawFar(c, t) {
    const f = G.far, mz = f.st === 'muzu', d = TYPES.donburi.delay;
    c.save();
    c.translate(f.x, f.y - (f.st === 'sneeze' ? 14 * (1 - f.t / 0.5) : 0));
    c.rotate(f.rot * (f.st === 'out' ? Math.min(1, f.t) : Math.max(0, 1 - (mz ? f.t : 1) * 2)));
    drawStar(c, {
      T: TYPES.donburi, x: 0, y: FAR_R * 0.3, r: FAR_R, state: f.st, t: mz ? d - f.t : f.st === 'sneeze' ? 0.35 * (1 - f.t / 0.5) : 1, t0: d,
      age: 9, seed: 0, sleep: 0, mask: false, left: 1, fade: mz ? clamp(f.t * 4, 0, 1) : f.st === 'out' ? clamp((1.8 - f.t) * 1.2, 0, 1) : 1
    }, t);
    c.restore();
  }

  // ===== くしゃみ =====
  const zone = () => Math.max(0.6, 0.8 - 0.06 * lvOf('tarako'));
  function reach(m) {
    const perf = m >= zone();
    if (quiet()) return Math.min(G.dR + 6, p.r + 32 + 80 * m);
    // おくれている人は、くしゃみも すこし 遠くへ とどく（本編だけ。第1銀河で 最大 +29くらい）
    // ボスに 2回 つづけて とどかなかった人は、すこし 遠くへ とどく（だれが もらえるかは updateBoss）。5回目からは 大きく のばして、動かずに 短いくしゃみだけの人でも 当たるようにする
    // 8回目からは もっと のばす。11回目には、画面の 下のすみで 動かない人でも 当たる
    const n = G.boss && G.boss.aid || 0, aid = n >= 2 ? n * 12 + Math.max(0, n - 4) * 20 + Math.max(0, n - 7) * 20 : 0;
    return p.r + (32 + help() * 24 + aid + 80 * Math.min(1, m)) *(1 + 0.15 * lvOf('ume') + (combo('umeoka') ? 0.2 : 0) + 0.04 * Math.min(5, G.streak)) * (perf ? 1.22 : p.mask ? 0.45 : 1);
  }
  const starRange = s => s.T.range * (1 + 0.1 * lvOf('tuna') + (combo('tara') ? 0.15 : 0) + (G.fever > 0 ? 0.25 : 0));
  const burstsOf = T => T.special === 'triple' ? 3 : T.special === 'twin' ? 2 : 1;

  // ===== のりくしゃみ：つづいている連鎖に 自分のくしゃみで のっかる =====
  function rideChain() {
    if (G.mode !== 'play' || G.one || G.time <= 0 || !feat('ride')) return null;
    let best = null;
    for (const c of G.chains) if (!c.done && c.live > 0 && c.n >= 2 && c.ride < 3 && (!best || c.n > best.n)) best = c;
    return best;
  }

  // ===== お題 =====
  const misLv = () => G.kind === 'endless' ? Math.min(6, G.lv) : G.kind === 'ura' ? G.si + 3 : G.si;
  function newMis(first) {
    const k = misLv(), foes = G.st.foes || {};
    let ks = ['chain', 'perf', 'type', 'type', 'bowl'];
    if (feat('ride') && (k >= 1 || G.odai >= 2)) ks.push('ride');
    if (foes.burr || foes.sparrow || (G.kind === 'endless' && G.lv >= 1)) ks.push('foe');
    ks = ks.filter(q => q !== G.misLast);
    const easy = first && k <= 1; // はじめの お題は 分かりやすいもの
    const kind = easy ? 'chain' : ks[Math.floor(Math.random() * ks.length)], O = ODAI[kind];
    let id = null, n = O.n(k);
    if (easy) n = 3 + k;
    if (kind === 'type') { // その銀河で よく出る星だけを お題にする
      const T = typesNow(), c = Object.keys(T).filter(q => T[q] >= 2);
      id = c[Math.floor(Math.random() * c.length)] || 'futsu';
    }
    G.misLast = kind;
    G.mis = { kind, id, n, cur: 0, text: O.text(n, id ? TYPES[id].name : ''), done: false, t: 0 };
  }
  function mis(kind, v, id) {
    const m = G.mis;
    if (!m || G.boss || m.done || m.kind !== kind || G.mode !== 'play' || (m.id && m.id !== id)) return; // ボス戦の あいだは お題を 休みにする（ねらいを 1つに しぼるため）
    m.cur = Math.min(m.n, kind === 'chain' ? Math.max(m.cur, v) : m.cur + v);
    m.hit = 0.3;
    if (m.cur < m.n) return;
    m.done = true;
    m.t = 0;
    G.odai++;
    const sec = G.kind === 'endless' ? 3 : 5;
    G.time += sec;
    spawnRice(p.x, p.y - 30, 14 + misLv() * 6, 190);
    burst(p.x, p.y, 18, '#8dffb8', 210, 3);
    float('お題クリア! +' + sec + '秒', W / 2, TOP + 34, 23, '#8dffb8', { rot: 0, life: 1.4, vy: -8 });
    Snd.fx('rank');
    if (G.odai >= 6) award('odai');
  }
  function updateMis(dt) {
    const m = G.mis;
    if (!m || G.boss) return;
    m.t += dt;
    m.hit = Math.max(0, (m.hit || 0) - dt);
    if (m.done && m.t > 1.8) newMis(false);
  }

  // ===== 花粉警報（フィーバー）=====
  function addPollen(v) {
    if (G.mode !== 'play' || G.one || G.fever > 0 || !feat('pol')) return;
    G.pol = Math.min(1, G.pol + v * (combo('ten') ? 1.5 : 1));
    if (G.pol >= 1) startFever();
  }
  function startFever() {
    G.pol = 0;
    G.fever = 8;
    G.fevers++;
    G.time = Math.max(G.time, 3);
    G.flash = Math.max(G.flash, 0.35);
    G.shake = Math.max(G.shake, 8);
    for (const s of G.stars) { s.sleep = 0; s.mask = false; }
    p.mask = 0;
    G.dark = 0;
    for (let i = 0; i < 9; i++) spawnStar(true);
    banner('花粉警報!!', '時間ストップ! 8秒 くしゃみ しほうだい', 1.7);
    G.banner.keep = 1.3;
    Snd.fx('fever');
    Snd.mood(2);
    buzz([30, 40, 30]);
    award('fever');
    if (G.fevers >= 3) award('fever3');
  }
  function endFever() {
    G.fever = 0;
    float('ふぅ…おさまった', W / 2, mainY(0.4), 22, '#fff6b0', { rot: 0, life: 1.2 });
    G.hurry = 0;
    Snd.mood(G.boss ? 1 : 0);
  }

  // がまんできる 秒数（みどりの さいごまで たまってから、ひっこむまで）。練習中と、はじめての第1銀河では すこし 長く まつ
  const limT = () => G.prac ? 1.2 : first() && rookie() ? 0.8 : 0.45;
  // 練習で「そのまま 米を すいこめ!」「おさえたまま 指を動かすと いどう」と 言っている間と、練習のあと まん中へ もどる間か。
  // 言われた とおりに おさえつづけた人が ひっこんだり、「いま はなせ!」と 逆のことを 言われたり しないようにする
  const keepOn = () => G.mode === 'play' && ((G.prac && G.taught >= 2) || G.home);
  const EDGE = 0.22; // ひっこむ 直前の この秒数で はなすと「ぎりぎり!」：くしゃみが すこし 遠くへ とどき、米も ふえる（ねばった人への ごほうび。ひっこむ 危険と ひきかえ）
  function release() {
    if (!p.hold) return;
    p.hold = false;
    Snd.inhale(-1);
    if (p.sad > 0) return;
    if (G.mode === 'play' && !G.one && G.time <= 0 && (G.lastSn === 2 || G.overT > 0)) { // さいごの1ぱつの あとは もう出ない（連打で ひきのばせないように）
      p.m = p.lim = 0;
      p.zoned = false;
      return;
    }
    let m = p.m, tap = false;
    const perf = m >= zone(), edge = perf && G.mode === 'play' && p.lim > limT() - EDGE; // edge：「げんかい!」の 合図のあと、ひっこむ 直前で はなしたか
    p.m = 0;
    p.lim = 0;
    p.zoned = false;
    hushMe();
    if (m < (G.one && !quiet() ? 0.25 : 0.09)) { // ちょん押しでは出ない（3回しか うてない いっぱつ勝負では、うっかり はなした分を もっと 見のがす）。何をすればいいかを その場で伝える
      if (G.ready && !G.prac && G.mode === 'play') return; // 始まりを 待っている間は 何も言わない（「きみ」の 矢印を 消さないように）
      G.taps++;
      G.tapRun++;
      // はじめての第1銀河で、ちょん押しばかり つづく人にも、4回目からは 2秒に 1回まで 小さな くしゃみを 出してあげる（何も おきないまま 終わらないように）
      // 第2銀河からも、負けて やり直している人には おなじように 出す
      tap = ((first() && rookie()) || stuck()) && G.tapRun >= 4 && G.t - G.tapT > 2;
      if (!tap) {
        // つづけて 3回目からは、画面のヒントが おなじことを 言うので 出さない
        if (!quiet() && (G.prac || (rookie() ? G.tapRun < 3 && G.weak < 2 : G.taps <= 6 && !(stuck() && G.tapRun >= 3)))) float('もっと ながく おさえて!', p.x, freeY(214), 18, '#ffe36b', { rot: 0, life: 1.1, vy: -6, tag: true, me: true });
        else if (!quiet()) { p.snz = 0.16; Snd.fx('sniff'); } // 文字は 出さず、鼻を すする 顔と 音だけにする（小さい文字は 背景に まぎれて 読めないため）
        return;
      }
      G.tapT = G.t;
      m = 0.2;
    }
    let R = reach(m);
    if (quiet()) { // お手本が 空ぶりしないように、3番めに 近い星までは かならず とどかせる（集まる前に おにぎりを さわられた時など）
      const d = G.stars.filter(s => s.state === 'idle').map(s => Math.hypot(s.x - p.x, s.y - p.y) - s.r * 0.4).sort((a, b) => a - b)[2];
      if (d > R) R = Math.min(d, 190);
    } else {
      if (!G.boss && m >= 0.2 && (tap || (first() && rookie() && (G.miss >= 1 || G.weak >= 2)))) { // 空ぶりした つぎの1発と、短いくしゃみが 2回 つづいた あとは、あと すこしで とどく星が いれば とどかせる（手ごたえが とぎれないように）
        const d = Math.min(...G.stars.filter(s => s.state === 'idle' && s.cool <= 0).map(s => Math.hypot(s.x - p.x, s.y - p.y) - s.r * 0.4));
        if (d > R && d < R + 60) R = d;
      }
      if (edge) R += 16;
      p.tx = p.x; p.ty = p.y;
    } // くしゃみの輪と おにぎりが ずれないように、その場で ふんばる
    p.snz = 0.4;
    if (!tap) G.tapRun = 0; // ちょん押しの くしゃみでは、「みどりまで おさえて」の ヒントを 出したままにする
    G.sneezes++;
    if (perf) {
      G.perfs++;
      G.weak = 0;
      if (!quiet()) G.streak++; // つづけるほど 自分のくしゃみが 遠くへ（さいだい +20%）
      G.topStreak = Math.max(G.topStreak, G.streak);
      if (G.perfs >= 10) award('perf');
      if (G.streak >= 5) award('row5');
      mis('perf', 1);
      if (!quiet()) buzz(35); // タイトルの デモでは ふるわせない
    } else { loseStreak(); G.weak++; }
    if (p.mask) {
      p.mask = 0;
      G.conf.push({ kind: 'mask', x: p.x, y: p.y, vx: rnd(-90, 90), vy: -230, rot: 0, vr: rnd(-7, 7), s: 14, t: 1.6 });
      floatLow(perf ? 'マスク ふきとばした!' : 'ふがっ', 44, 17, '#dfe8ff', { rot: 0, vy: 10 });
      if (!quiet()) Snd.fx('mask');
    }
    if (G.one && !quiet()) G.one.st = 'chain';
    wave(p.x, p.y, R, perf ? '#ffe36b' : skinNow().wave, true);
    burst(p.x, p.y, perf ? 26 : 12, perf ? '#ffe36b' : '#d8f4ff', R * 2.2, 3.2);
    let under = false, vy0 = 0; // 「ハァックション!!」を おにぎりの 下に 出したか、出した高さ
    if (quiet()) float('ハァックション!!', p.x, Math.max(G.dTop + 12, p.y - Math.min(150, G.dR + 34)), 24, '#ffe36b', { rot: -0.04, life: 1, vy: -8, me: true }); // お手本では、ならんだ星の顔に かからない 輪の上に 出す
    else if (perf) {
      const y = vy0 = freeY(textW('ハァックション!!', 34), 34, R);
      under = y > p.y;
      float('ハァックション!!', p.x, y, 34, '#ffe36b', { rot: rnd(-0.1, 0.1), life: 1, vy: under ? 6 : -26, me: true });
    } else { // 小さい くしゃみの声は、となりの星の顔を かくさない がわに 出す
      const say = m > 0.5 ? 'おにックション!' : rookie() && !G.learn && !G.boss ? 'はやすぎ!' : 'くしゅん'; // 星の「ハクション!」と まちがえない、おにぎりだけの 声。みどりで まだ 成功していない人には、なにが たりなかったかを 目の前で 言う（くしゃみの声は 音で 鳴る。長い文にすると、出したあとに 動いてきた 星の顔に かかるので、短くする。ボス戦では、こうげきを 止める時に 短くても よいので 言わない）
      const size = m > 0.5 ? 25 : 18, y = freeY(textW(say, size), size, R);
      float(say, p.x, y, size, '#ffffff', { rot: rnd(-0.1, 0.1), life: 1, vy: y > p.y ? 6 : -16, me: true }); // 上がりすぎると、上の星の 顔に かかる（freeY の go と そろえる）
    }
    if (perf) { // 「みどりで はなす」と 教えているので、ほめる言葉も「みどり」に そろえる
      if (edge) { // まわりの星も 目を まるくする
        G.edges++;
        G.wow = 0.8;
        wave(p.x, p.y, R * 0.6, '#ffffff', true);
        burst(p.x, p.y, 14, '#8dffb8', R * 2.6, 3.6);
        Snd.fx('star');
      }
      const ok = edge ? 'ぎりぎり セーフ!' : G.streak > 1 ? 'みどり ×' + G.streak + '!' : 'みどり ばっちり!', os = 20 + Math.min(10, G.streak * 1.5);
      if (under) float(ok, p.x, p.y - p.r * 1.3 - 10 - os * 0.55, os, '#8dffb8', { rot: 0, vy: -14, me: true }); // 声が 下なら、ほめる言葉は 上に
      else if (!quiet()) { // ふだんは おにぎりの 下。そこに 星が いて、声の すぐ上の ほうが あいていれば、声の上に 2行に ならべる
        const w = textW(ok, os), x = clamp(p.x, w / 2 + 10, W - w / 2 - 10), m = os * 0.55, top = vy0 - 17 - os * 0.5 - 10;
        if (!G.boss && top > Math.max(TOP, G.coachB) + m + 26 /* 上がっていっても、上の帯で つかえて 2行が くっつかない分 */ && crowd(x, top, w, m, 8, R) < crowd(x, p.y + p.r * 1.3 + 24, w, m, 0, R)) float(ok, p.x, top, os, '#8dffb8', { rot: 0, vy: -26, me: true });
        else floatLow(ok, 24, os, '#8dffb8', { rot: 0, vy: 14, me: true });
      }
      G.shake = Math.max(G.shake, 9);
      G.slow = Math.max(G.slow, 0.1);
      if (!quiet()) { punch(0.05, p.x, p.y); Snd.duck(0.3, 0.3); } // 曲が 一瞬 ひいて、くしゃみの音が 前に出る
    } else G.shake = Math.max(G.shake, 3 + m * 3);
    if (!quiet()) Snd.sneeze(perf ? 170 : 240, perf ? 1 : m * 0.8, 0);
    let c = rideChain();
    if (c) { // 連鎖の とちゅうに のっかると、数が そのまま つづく
      c.ride++;
      c.perf = c.perf || perf;
      G.rides++;
      p.happy = 0.5;
      floatLow(c.ride > 1 ? 'のりくしゃみ ×' + c.ride + '!' : 'のりくしゃみ!', 50, 22, '#8fe4ff', { rot: 0, vy: 10, life: 1, me: true });
      wave(p.x, p.y, R * 0.7, '#8fe4ff', true);
      Snd.fx('zone');
      award('ride');
      if (c.ride >= 3) award('ride3');
      mis('ride', 1);
    } else {
      c = { n: 0, live: 0, age: 0, ride: 0, perf, done: false, x: p.x, y: p.y, map: [], root: -1, pred: G.pred, touch: quiet() && G.demoTap }; // さわって 出した時は、うつった星の 声も 鳴らす
      G.demoTap = false;
      G.chains.push(c);
    }
    c.now = perf; // いま 出した 1発が「みどり」か。c.perf は 連鎖ぜんたいの 分なので、短い のりくしゃみまで「みどり」の 効き目に ならないように 分ける（predict の 予想とも そろう）
    c.edge = c.edge || edge;
    c.map.push({ x: p.x, y: p.y, k: '', p: c.root, t: c.age });
    c.root = c.map.length - 1;
    blast(p.x, p.y, R, c, true, null);
  }

  function blast(x, y, R, c, mine, src, via) {
    const from = mine ? c.root : src ? src.node : c.map.length - 1; // だれから うつったか（くしゃみ座の線になる）
    if (G.nose && !via) { // 鼻の穴に入った くしゃみは もう片方から出る
      for (let i = 0; i < 2; i++) {
        const a = G.nose[i], b = G.nose[1 - i];
        if (a.cool > 0 || Math.hypot(a.x - x, a.y - y) > R + 16) continue;
        a.cool = b.cool = 0.6;
        a.snz = 0.15;
        b.snz = 0.45;
        c.live++; // 出てくるまで 連鎖を終わらせない
        G.links.push({ a: { x: a.x, y: a.y }, b, t: 0.5 });
        G.later.push({ t: 0.2, x: b.x, y: b.y, R: tunnelR(R), c });
        break;
      }
    }
    for (const s of G.stars) {
      if (s === src || s.dead) continue;
      const d = Math.hypot(s.x - x, s.y - y);
      if (d > R + s.r * 0.6) continue;
      const q = (mine ? 150 : 95) * (1 - d / (R + s.r) * 0.6), dd = Math.max(1, d);
      s.vx += (s.x - x) / dd * q;
      s.vy += (s.y - y) / dd * q;
      const free = s.state === 'idle';
      infect(s, c, mine && c.now, d / 650, from);
      if (free && s.state === 'muzu' && G.hops.length < (G.lite ? 14 : 50)) G.hops.push({ x, y, s, t: 0, dur: 0.12 + d / 650, bend: rnd(-22, 22) });
    }
    for (const f of G.foes) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d > R + f.r) continue;
      if (f.kind !== 'hole' || (mine && c.now)) c.felt = true; // じゃまものを とばした・お茶わんに うつした くしゃみは「シーン…」に しない
      const dd = Math.max(1, d);
      if (f.kind === 'burr') {
        if (f.stun <= 0) mis('foe', 1);
        f.vx = (f.x - x) / dd * 330;
        f.vy = (f.y - y) / dd * 330;
        f.stun = 1.3;
      } else if (f.kind === 'sparrow' && !f.flee) {
        f.flee = true;
        mis('foe', 1);
        f.vx = (f.x - x) / dd * 260;
        f.vy = (f.y - y) / dd * 260;
        float('ちゅん!?', f.x, f.y - 18, 15, '#ffe0b0', { life: 0.75 }); // 小さい声。こみあう時は 出さない
        spawnRice(f.x, f.y, 6);
        if (!quiet()) Snd.fx('chun');
      } else if (f.kind === 'bowl' && !f.dead) {
        f.dead = true;
        if (!quiet()) Save.d.tip.bowl = 1; // もう うつし方を 知っている人には、第2銀河で お茶わんの せつめいを 出さない（はじめの せつめいが つづきすぎるため）
        G.bowls++;
        mis('bowl', 1);
        if (G.bowls >= 4) award('bowl');
        floatAt('おかわり!', f.x, f.y, 22, '#fff3b0');
        burst(f.x, f.y, 14, '#ffffff', 170, 3);
        spawnRice(f.x, f.y, 14 + G.si * 5 + G.lv * 3, 150);
        if (!quiet()) Snd.fx('bowl');
      } else if (f.kind === 'clock' && !f.dead) {
        f.dead = true;
        G.time += 4;
        G.dark = 0;
        for (const s of G.stars) { // 全員 とびおきて、時計の方へ ふりむく
          s.sleep = 0;
          s.mask = false;
          if (s.state !== 'idle') continue;
          const sx = f.x - s.x, sy = f.y - s.y, sd = Math.max(1, Math.hypot(sx, sy));
          s.vx += sx / sd * Math.min(170, sd);
          s.vy += sy / sd * Math.min(170, sd);
        }
        if (G.boss && G.boss.atk === 'yawn' && G.boss.tele > 0) { G.boss.tele = 0; G.boss.atkT = 4; bossSay('あくび ひっこんだ', underBoss(G.boss), 18, '#cbb8ff', 1.1, 0); }
        floatAt('ジリリリ! +4秒', f.x, f.y, 23, '#ffb0b0', 1.1);
        wave(f.x, f.y, 200, '#ff8f8f', true);
        burst(f.x, f.y, 16, '#ffd84d', 190, 3);
        G.shake = Math.max(G.shake, 6);
        if (!quiet()) Snd.fx('alarm');
      } else if (f.kind === 'hole' && mine && c.now) {
        f.dead = true;
        mis('foe', 1);
        floatAt('ごましお!', f.x, f.y, 23, '#d8c8ff');
        burst(f.x, f.y, 22, '#8f6bff', 200, 4);
        spawnRice(f.x, f.y, 24, 170);
      }
    }
    for (const r of G.rice) {
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < R) { const q = 40 / Math.max(1, d); r.vx += (r.x - x) * q; r.vy += (r.y - y) * q; }
    }
    const b = G.boss;
    if (b && !b.down && b.y > 60 && Math.hypot(b.x - x, b.y - y) < R + b.r) hitBoss(c, mine);
    const k = G.peek;
    if (k && !k.hit && k.t > 0.3 && k.t < PEEK_T - 0.3 && Math.hypot(k.x - x, k.y - y) < R + k.r * 0.8) { // のぞいているボスに うつった
      k.hit = G.peekHit = true;
      k.t = Math.max(k.t, PEEK_T - 1.7);
      spawnRice(k.x - 40, k.y, 16 + misLv() * 5, 170);
      burst(k.x - 30, k.y, 16, '#ffd0d8', 200, 3);
      float('ムズッ!', k.x - 50, k.y - k.r - 14, 26, '#ffd0d8', { rot: -0.1, life: 1.2 });
      G.shake = Math.max(G.shake, 7);
      Snd.fx('nose');
      award('peek');
    }
  }

  // ===== 練習（はじめての人だけ。1発うって 米をすうまで 時間が止まっている）=====
  function updatePrac(dt) {
    if (!G.prac) return;
    if (G.taught < 2) { // さいしょの1発は かならず うつるように、とおくの星を よびよせる
      const idle = G.stars.filter(s => s.state === 'idle' && !s.dead);
      if (G.call <= 0 && p.hold && !G.chains.length && !idle.some(s => Math.hypot(s.x - p.x, s.y - p.y) < 130)) G.call = 1.4;
      if (G.call > 0) {
        G.call -= dt;
        for (const s of idle) {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.max(1, Math.hypot(dx, dy));
          if (d < 88) continue;
          const v = Math.min(260, (d - 70) * 2.4);
          s.vx = dx / d * v;
          s.vy = dy / d * v;
        }
      }
    } else if (G.taught === 2 && !G.chains.length && !G.rice.length) { // 米が もう のこっていない
      if (G.got > 0) G.taught = 3;
      else spawnRice(p.x, clamp(p.y - 80, TOP + 20, H - BOT - 20), 8, 70); // すえなかった人には もういちど 出す
    }
    if (G.taught >= 3) G.pracT += dt;
    if ((G.pracT > 0.8 && G.moved >= 140) || G.pracT > 4 || G.playT - G.t0 > 30) endPrac(); // t0：この練習を 始めた時。一時停止から やり直した時に、まえの分の 秒数で 早く 終わらないように
  }
  function endPrac() {
    if (!G.prac) return;
    G.prac = false;
    G.t0 = G.playT;
    G.lastSec = 99;
    Save.d.tip.prac = 1;
    Save.write();
    getReady(1.6); // この文字を 読むあいだは まだ 時間を へらさない
    G.home = true; // すみから 始まらないように、おにぎりを まん中へ もどす（のこった米も すいこんで、画面を かたづける）
    p.tx = W / 2;
    p.ty = H * 0.62;
    banner('よーい ハクション!', 'ここから ' + Math.ceil(G.time) + '秒! 米を ' + G.goal + 'つぶ ためよう', 2);
    Snd.fx('go');
  }
  // ===== のぞき見：米が 半分たまると、ボスが ようすを見に来る =====
  function updatePeek(dt) {
    if (!G.peek) {
      if (!feat('peek')) return; // 5つの銀河を クリアするまでは、ほかに おぼえることが 多いので 出さない（ボスの顔は 左上に 出ている）
      if (G.peeked || G.prac || G.ready || G.boss || G.banner || !isStory() || G.fever > 0 || G.tour || G.far || G.met > 0 || G.t < 5 || G.got < G.goal * 0.45) return; // やり直しの すぐあとは、題名と 重なるので 待つ
      G.peeked = true;
      G.peek = { id: G.st.boss, t: 0, r: 50, x: W - 16, y: TOP + (H - TOP - BOT) * 0.3, hit: false };
      Snd.fx('peek');
      return;
    }
    if (!G.ready) G.peek.t += dt; // 一時停止から もどって 待っている間は、ボスも 帰らない（おさえる前に いなくならないように）
    if (G.peek.t >= PEEK_T) G.peek = null;
  }
  // タイトルの お手本：ゆびの うごきと、いま していることの ひとこと
  function drawDemo(c, t) {
    const fz = clamp(G.dR / 125, 0.48, 0.8);
    c.save();
    c.translate(p.x + p.r * 1.25 + 14, p.y + Math.min(p.r + 8, G.dR - 83 * fz + 14)); // ムズムズの輪と 右の星に かからない 右下。せまい画面では、下の ことばの札に かからない所まで 上げる
    c.scale(fz, fz);
    drawFinger(c, 0, 0, G.lift, t, G.fa);
    c.restore();
    if (!G.capY || !G.cap) return;
    const go = G.cap === 'みどりで はなす!', z = 1 + Math.max(0, 0.16 - G.capT) * 1.2, w = textW(G.cap, 18) + 34;
    c.save();
    c.translate(W / 2, G.capY);
    c.scale(z, z);
    c.fillStyle = go ? '#7dffb0' : 'rgba(14,7,36,.78)'; // 白い ボタンと まちがえない色
    rr(c, -w / 2, -15, w, 30, 15);
    c.fill();
    txt(c, G.cap, 0, 1, 18, go ? '#0f4a30' : '#ffe36b', null);
    c.restore();
  }
  // 始まりを 待っている間：どれが 自分か 分かるように、光の輪と「きみ」の 矢印を つける
  function drawYou(c, t) {
    const up = p.y - p.r - 60 > TOP ? 1 : -1, b = Math.abs(Math.sin(t * 4)) * 6, q = t * 0.8 % 1;
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(255,227,107,.9)';
    c.beginPath(); c.arc(p.x, p.y, p.r * 1.3 + 4, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,227,107,' + (1 - q) * 0.8 + ')';
    c.beginPath(); c.arc(p.x, p.y, p.r * 1.3 + 4 + q * 26, 0, TAU); c.stroke();
    if (G.floats.some(f => f.me)) return; // 「すん」などの 声が 出ている間は、光の輪だけにする（おなじ所に 重なるため）
    drawArrow(c, p.x, p.y - up * (p.r * 1.3 + 17 + b), up * Math.PI / 2, 10);
    txt(c, 'きみ', p.x, p.y - up * (p.r * 1.3 + 39 + b), 20, '#ffe36b', '#3a1a4a');
  }
  // 遊んでいる間の「自分」の目印：クリーム色の うすい光（星より うしろ）と 細い輪（おにぎりの すぐ うしろ）。
  // おさえている間は、ムズムズの 太い輪（ピンクと みどり）と まぎれないように、細い輪は しまう
  function drawSelf(c, ring) {
    const R = p.r * 1.3 + 7;
    if (!ring) {
      const g = c.createRadialGradient(p.x, p.y, p.r * 0.6, p.x, p.y, R + 20);
      g.addColorStop(0, 'rgba(255,240,190,.34)');
      g.addColorStop(0.6, 'rgba(255,240,190,.13)');
      g.addColorStop(1, 'rgba(255,246,214,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(p.x, p.y, R + 20, 0, TAU); c.fill();
      return;
    }
    if (p.hold && p.sad <= 0) return;
    c.strokeStyle = 'rgba(255,246,214,.7)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
  }
  // 練習の お手本の ゆび
  function drawGuide(c, t) {
    const x = clamp(p.x + 58, 40, W - 60), y = Math.min(p.y + 50, H - BOT - 76);
    if (G.taught < 2) {
      if (G.chains.length) return; // くしゃみが つづいている間は じゃましない
      if (!p.hold) drawFinger(c, x, y, clamp(Math.sin(t * 3.4) * 1.6, 0, 1), t, 0.95);
      else if (p.m < zone()) drawFinger(c, x, y, 0, t, 0.6);
      else { drawFinger(c, x, y, 1, t, 1); drawArrow(c, x - 6, y - 14 - Math.abs(Math.sin(t * 9)) * 8, -Math.PI / 2, 11); }
    } else if (G.moved < 140) { // おさえたまま 左右へ
      const q = Math.sin(t * 2.6) * 34;
      drawFinger(c, x + q, y, 0, t, 0.95);
      drawArrow(c, x - 62, y, Math.PI, 10);
      drawArrow(c, x + 62, y, 0, 10);
    } else if (G.taught < 3 && !p.hold) drawFinger(c, x, y, 0, t, 0.95); // おさえて 米を すう お手本
  }

  function infect(s, c, strong, wait, from) {
    if (s.state !== 'idle' || s.cool > 0) return;
    if (s.sleep > 0) { // まずは起こす。会心なら そのまま うつる
      s.sleep = 0;
      c.felt = true; // うつらなくても、星に とどいてはいる（はずれに 数えない）
      if (!strong) { float('はっ', s.x, s.y - s.r - 8, 13, '#cfd6ff', { life: 0.7, on: s }); s.cool = 0.4; return; } // 星の ひとことは「小さい声」。こみあう時は、大事な文字に ゆずる
    }
    if (s.mask) {
      const bub = s.mask === 2;
      s.mask = false;
      c.felt = true;
      burst(s.x, s.y, 5, bub ? '#c8f4ff' : '#ffffff', 110, 4);
      if (!quiet()) Snd.fx('mask');
      if (!strong) { float(bub ? 'ぱちん' : 'ぷはっ', s.x, s.y - s.r - 8, 14, '#dfe8ff', { life: 0.7, on: s }); s.cool = 0.5; return; }
    }
    s.state = 'muzu';
    s.fall = null;
    s.t0 = s.t = (s.T.delay + rnd(0, 0.12)) * (G.fever > 0 ? 0.7 : 1) + wait;
    s.chain = c;
    s.par = from === undefined ? -1 : from;
    s.left = burstsOf(s.T);
    c.live++;
    if (s.T.special === 'rocket') { // まだ うつっていない 遠くの星へ 飛んでいく
      let best = null, bs = -1;
      for (const q of G.stars) {
        if (q === s || q.dead || q.state !== 'idle') continue;
        const d = Math.hypot(q.x - s.x, q.y - s.y), v = d < 90 ? d * 0.3 : 200 - Math.abs(d - 190) * 0.5 + rnd(0, 50);
        if (v > bs) { bs = v; best = q; }
      }
      const a = best ? Math.atan2(best.y - s.y, best.x - s.x) : rnd(0, TAU);
      const v = best ? clamp(Math.hypot(best.x - s.x, best.y - s.y) / s.t, 60, 330) : 200;
      s.fly = { x: Math.cos(a) * v, y: Math.sin(a) * v };
    }
  }
  // これまでの 最大れんさを こえたか（記録が まだ小さい人と、はじめての第1銀河では 言わない。なんども「新記録」に なるため）
  const chainRec = n => !rookie() && Save.d.chain >= 5 && n > Save.d.chain;
  function countUp(c) {
    c.n++;
    if (quiet()) return;
    Snd.heat(c.n);
    mis('chain', c.n);
    if (c.n < 2) return;
    if (G.banner && G.banner.n > 0) G.banner.dur = Math.min(G.banner.dur, G.banner.t + 0.12); // つぎの連鎖が はじまったら、前の「◯れんさ」は しまう（数字が 2つ ならばないように）
    const rec = !c.ally && chainRec(c.n);
    if (rec && !c.rec) { c.rec = true; Snd.fx('star'); } // これまでの 最大れんさを こえた しゅんかん（1つの連鎖で 1度だけ 鳴らす）
    const at = livePlace(G.live); // 数字を 出す所（おにぎりと 星の顔を かくさない）
    G.live = { n: c.n, t: 0, rec, x: at.x, up: at.up, at: at.at };
    if (c.n >= FAR_N) startFar(c);
    if (c.n % 10 === 0) {
      punch(0.04, c.x, c.y); // 10れんさごとに ぐっと ためる
      G.slow = Math.max(G.slow, 0.16);
      G.shake = Math.max(G.shake, 10);
      wave(p.x, p.y, 260, '#ffe36b', true);
      buzz(50);
    }
  }

  // はなとも：くしゃみの回数を かぞえ、きりのいい回数で なかよくなる（かざりは draw.js の drawFriend）。保存は 一時停止・クリア・結果の時に まとめて する
  function befriend(s) {
    const F = Save.d.frn;
    F[s.id] = (F[s.id] || 0) + 1;
    if (!frnNeed(s.id).includes(F[s.id])) return;
    G.newFrn.push(s.id);
    burst(s.x, s.y, 14, '#ffb0c8', 170, 3.4);
    Snd.fx('star');
    if (!rookie() && !G.boss) float('♥ なかよし', s.x, s.y - s.r * 1.3 - 13, 15, '#ffc2d6', { amb: true, life: 1.1, rot: 0, vy: -6, on: s });
    if (Object.keys(F).filter(k => frnLv(k) > 0).length >= 10) award('tomo');
  }
  // クリア画面と 結果画面で、なかよくなった星を 1行で 知らせる（いちばん なかよくなった星を えらぶ）
  function friendLine() {
    const L = G.newFrn.slice().sort((a, b) => frnLv(b) - frnLv(a)), id = L[0];
    G.newFrn = [];
    return id ? TYPES[id].name + ['', 'と はなともに なった!', 'が ハチマキを しめた!', 'の ピンが 金に なった!'][frnLv(id)] + (L.length > 1 ? ' ほか' + (L.length - 1) : '') : '';
  }
  function starSneeze(s) {
    const c = s.chain, T = s.T;
    if (T.special === 'hikkomu' && Math.random() < 0.42) {
      float('…あれ?', s.x, s.y - s.r - 10, 16, '#bff5e8', { life: 0.78, on: s });
      s.state = 'idle';
      s.cool = 1.4;
      c.felt = true;
      c.live--;
      return;
    }
    const last = s.left <= 1, first = s.left === burstsOf(T);
    // はじめて くしゃみを聞けた星は、声のかわりに 名前を 出す（1しゅるいに 1回だけ。はじめての第1銀河・ボス戦・いっぱつ勝負では 出さない。つづけて 出さないように 間も あける）
    const hello = first && G.mode === 'play' && !rookie() && !G.boss && !G.one && !Save.d.seen[s.id] && G.t - G.helloT > 1.5;
    if (hello) {
      G.helloT = G.t;
      floatAt('はじめまして! ' + T.name, s.x, s.y, 16, '#ffe36b', 1.3);
      Snd.fx('star');
    }
    if (first) {
      s.node = c.map.length;
      c.map.push({ x: s.x, y: s.y, k: s.id, p: s.par, t: c.age });
      countUp(c);
      see(s.id);
      if (!quiet()) { G.tally[s.id] = (G.tally[s.id] || 0) + 1; befriend(s); }
      addPollen(T.special === 'pollen' ? 0.14 : 0.027);
      mis('type', 1, s.id);
      if (s.tour) tourHit(s, c);
    }
    const k = (1 + RICE_UP * Math.min(RICE_MAX, c.n - 1)) * (G.fever > 0 ? 0.55 : 1) * (1 + help());
    const rv = T.rice * k * riceCut(c) * (c.edge ? 1.4 : c.perf ? 1.25 : 1) * (1 + 0.25 * lvOf('sake') + (combo('bento') ? 0.25 : 0));
    c.rice = (c.rice || 0) + rv;
    spawnRice(s.x, s.y, rv, quiet() ? 125 : 0, wide(s)); // お手本では、星の うしろに かくれないように すこし 遠くへ とばす
    const R = starRange(s) * (T.special === 'triple' ? (last ? 1.35 : 0.8) : 1);
    wave(s.x, s.y, R, T.col);
    burst(s.x, s.y, 5, T.col, R * 1.7, 3);
    // 文字だらけで 読めなくならないように、こみあっている時は 大きい くしゃみの声だけ出す
    // 声は 星の 上・下・左・右のうち、ほかの星の顔も 文字も かくれない所に 出す。どこも ふさがっていれば、大きい声でも 音だけにする
    // タイトルの お手本では 輪の外がわを 先に えらび、おにぎりの 顔に かぶる所には 出さない
    const say = T.special === 'triple' && last ? 'ハクション!' : T.say, ts = clamp(R * 0.23, 14, quiet() ? 19 : 32), vw = textW(say, ts), inX = x => clamp(x, vw / 2 + 10, W - vw / 2 - 10);
    const up = s.y - s.r * 1.15 - ts * 0.5, dn = s.y + s.r + 6 + ts * 0.5, floor = !quiet() ? Math.min(yB() - ts * 0.3, G.coachT - ts * 0.6) : G.capY ? G.capY - 26 : yB();
    const onMe = (x, y) => Math.abs(x - p.x) < vw / 2 + p.r * 0.9 && Math.abs(y - p.y) < (quiet() ? p.r + 22 : p.r * 1.3 + 4 + ts * 0.4);
    const xAt = y => { // おにぎりの 顔や 輪に かぶる声は、星から はなれすぎない 分だけ 外がわへ ずらす（かぶらない高さなら ずらさない）
      const x = inX(s.x), nx = inX(p.x + (s.x < p.x ? -1 : 1) * (vw / 2 + p.r + 4));
      return !quiet() && onMe(x, y) && Math.abs(nx - s.x) < vw / 2 + s.r ? nx : x;
    };
    const shout = (x, y) => quiet() && G.floats.some(f => f.me && Math.abs(f.y - y) < (f.size + ts) * 0.5 + 9 && Math.abs(f.x - x) < (f.w + vw) * 0.5); // お手本の「ハァックション!!」の すぐ下に くっつかないように
    const B = G.boss, onBoss = (x, y) => !!B && Math.abs(x - B.x) < vw / 2 + B.r + 14 && y > B.y - B.r && y < B.y + B.r + 34 + ts * 0.5; // ボスの顔と ムズムズゲージ
    const onOut = (x, y) => !quiet() && G.stars.some(q => q.state === 'out' && q.t > 0.25 && Math.abs(q.x - x) < vw / 2 + q.r * 0.7 && Math.abs(q.y - y) < ts / 2 + q.r * 0.7); // くしゃみを したばかりの、まだ こく見えている星の顔
    const free = (x, y) => inX(x) === x && y >= Math.max(yT(), G.coachB) + ts * 0.5 && y <= floor /* 上や下の ヒントの板にも かからない所 */ && !shout(x, y) && !onMe(x, y) && !onBoss(x, y) && !onOut(x, y) && !onLive(x, y, vw, ts)
      && !faces(x, y, vw + (quiet() ? 26 : 10), ts + (quiet() ? 14 : 10), s) && !G.floats.some(f => hitBox(f, { x, y, w: vw, size: ts, rot: 0 }, 1.05));
    const at = [[xAt(up), up, quiet() ? -8 : -16], [xAt(dn), dn, 10]]; // よこ、たて、動く はやさ
    if (quiet() && s.y > p.y) at.reverse();
    if (!quiet()) { // 上下が ふさがっていれば、星の よこも つかう（まん中に 近い側から）
      const d = s.r * (T.shape === 'ring' ? 1.6 : 1.15) + vw / 2 + 6, k = s.x > W / 2 ? -1 : 1;
      at.push([s.x + k * d, s.y, -5], [s.x - k * d, s.y, -5]);
    }
    // おにぎりの すぐ そばの星は、連鎖の 2こめから 音だけにする（自分の くしゃみの声と まざらないように）
    const close = !quiet() && Math.hypot(s.x - p.x, s.y - p.y) < p.r * 1.3 + 58 &&(c.n > 1 || G.floats.some(f => f.me));
    const same = G.floats.filter(f => f.s === say).length >= 2; // おなじ声の 文字は、いちどに 2つまで（3つめからは 音と 星の顔だけ。どこで 何が おきたかを 追えるように）。タイトルの お手本でも おなじ
    const o = !close && !hello && !same && (G.floats.length < (quiet() ? 4 : c.n >= 8 ? 4 : 6) || (R > 110 && !quiet())) ? at.find(q => free(q[0], q[1])) : null; // 大連鎖の時は 声を へらして、星の顔と 数字を 見せる
    if (o) float(say, o[0], o[1], ts, shade(T.col, 0.4), { life: 0.75, vy: o[2], on: s, rot: quiet() ? undefined : rnd(-0.08, 0.08) });
    G.shake = Math.max(G.shake, R > 110 ? 5 : 1.5);
    if (!quiet() || c.touch) Snd.sneeze(T.pitch * rnd(0.95, 1.05), clamp(R / 160, 0.15, 1), first ? c.n : 0, voiceOf(s.id));
    c.x = s.x;
    c.y = s.y;
    blast(s.x, s.y, R, c, false, s);
    // くしゃみは おにぎりにも うつる：ためている間に あびると ムズムズが すすむ（限界の手前まで）
    if (p.hold && p.sad <= 0 && p.m < 0.88 && G.mode === 'play' && Math.hypot(p.x - s.x, p.y - s.y) < R + p.r) {
      p.m = Math.min(0.88, p.m + 0.09);
      if (G.moraiT <= 0 && !rookie() && G.moraiN < 3) { G.moraiT = 0.5; G.moraiN++; float('もらいムズッ', p.x + p.r + 26, p.y - p.r, 14, '#8dffb8', { life: 0.6 }); }
    }
    special(s, R);
    if (T.special === 'ghost') {
      const far = G.stars.filter(q => q !== s && q.state === 'idle' && !q.dead && q.cool <= 0);
      for (let i = 0; i < 2 && far.length; i++) {
        const q = far.splice(Math.floor(Math.random() * far.length), 1)[0];
        G.links.push({ a: { x: s.x, y: s.y }, b: q, t: 0.6 });
        infect(q, c, true, 0.2, s.node);
      }
    }
    s.left--;
    if (s.left > 0) { s.t = s.t0 = 0.27; return; }
    s.state = 'sneeze';
    s.t = 0.35;
    c.live--;
    if (c.live <= 0 && c.n >= 6 && G.mode === 'play') lastOne(s, c);
    if (c.live <= 0 && c.n >= 3 && T.tail && G.mode === 'play' && !rookie() && !G.prac && !G.boss) s.tail = 1;
  }
  // 連鎖の さいごの 1こは、すこし のこって ひとこと 言ってから 消える（s.tail 1:これから言う 2:言った）。小さい声なので、こみあう時は 出ない
  function mutter(s, say) {
    if (G.mode !== 'play' || G.boss || rookie()) return; // 第1銀河を クリアするまでは、星の ひとことを 出さない（読む所を へらす）
    const size = 15, w = textW(say, size), x = clamp(s.x, w / 2 + 10, W - w / 2 - 10);
    const y = [s.y - s.r * 1.3 - 13, s.y + s.r + 15].find(y => !hides(x, y, w, size, s) && !(Math.abs(x - p.x) < w / 2 + p.r * 1.3 && Math.abs(y - p.y) < p.r * 1.3 + 14)
      && y > Math.max(TOP, G.coachB) + 10 && y < Math.min(H - BOT, G.coachT) - 10);
    if (y === undefined) return; // 上も 下も、ほかの星や おにぎりに かかるなら 言わない
    float(say, x, y, size, '#fff3d6', { amb: true, life: 1.15, rot: 0, vy: -3, on: s, clear: true });
    const f = G.floats[G.floats.length - 1];
    if (!f || f.on !== s || f.s !== say) return false; // こみあっていて 出なかった
    Snd.mumble(s.T.pitch);
    return true;
  }
  // 「おだいじに」：くしゃみが おわって しずかに なったら、のこっている 近くの星が 声を かけてくれる（はなともほど 言いやすい）。
  // ほかの 大事な文字が 出ている間は 待ち、2秒 たっても 空かなければ 言わない。第1銀河を クリアするまでは 出さない
  function careSoon() {
    if (rookie() || G.prac || G.boss || G.one || G.mode !== 'play' || G.t - G.careT < 8) return;
    G.care = 3;
  }
  function updateCare(dt) {
    if (!(G.care > 0)) return;
    G.care -= dt;
    if (G.care > 2) return; // はじめの 1秒は、くしゃみの 声と 数字に ゆずる
    if (G.boss || G.cut || G.prac || G.peek) { G.care = 0; return; }
    if (G.banner || toastOn() || G.tipA > 0.1 || G.chains.length || G.vac > 0 || p.sad > 0 || p.m > 0.6 || G.floats.some(f => !f.amb)) return;
    let best = null, bd = 220;
    for (const s of G.stars) {
      if (s.state !== 'idle' || s.dead || !s.T.care || s.sleep > 0 || s.mask || s.tour || s.fall || s.sigh > 0 || s.age < 1.5) continue;
      const d = Math.hypot(s.x - p.x, s.y - p.y) - frnLv(s.id) * 50;
      if (d < bd) { bd = d; best = s; }
    }
    if (!best || !mutter(best, best.T.care)) return;
    best.joy = 0.7;
    if (!p.hold) p.happy = Math.max(p.happy, 0.7);
    G.care = 0;
    G.careT = G.t;
    G.cares++;
  }
  // 6れんさ以上の さいごの 1こ：一瞬 ためて、しめの音を 鳴らし、のこった星が よろこんで はねる
  function lastOne(s, c) {
    G.slow = Math.max(G.slow, 0.12);
    punch(Math.min(0.07, 0.03 + c.n * 0.002), s.x, s.y);
    burst(s.x, s.y, 12, '#ffe36b', 230, 3.6);
    Snd.fin(c.n);
    hudCatch(c);
    for (const q of G.stars) if (q.state === 'idle' && q.sleep <= 0) q.joy = rnd(0.7, 1.1);
  }

  // 星ごとの とくべつな くしゃみ
  function special(s, R) {
    const kind = s.T.special;
    if (kind === 'rocket') {
      s.fly = null;
      ['#ffe36b', '#ff8fb0', '#8dffb8', '#7fd4ff'].forEach(col => burst(s.x, s.y, 9, col, R * 2.4, 3.4));
      wave(s.x, s.y, R * 0.6, '#ffe36b');
    } else if (kind === 'pollen') {
      burst(s.x, s.y, 16, '#fff07a', 130, 3.5);
      if (!quiet() && !G.one && G.fever <= 0 && feat('pol')) float('花粉 どばっ', s.x, s.y + s.r + 12, 14, '#fff07a', { vy: 12, life: 0.75 });
    } else if (kind === 'pull') {
      wave(s.x, s.y, 60, '#ffd0e6');
      for (const q of G.stars) {
        if (q === s || q.state !== 'idle' || q.dead) continue;
        const dx = s.x - q.x, dy = s.y - q.y, d = Math.max(1, Math.hypot(dx, dy));
        if (d < 210) { q.vx = dx / d * Math.min(260, d * 1.8); q.vy = dy / d * Math.min(260, d * 1.8); }
      }
    } else if (kind === 'cold') {
      burst(s.x, s.y, 10, '#dff6ff', 120, 3);
      if (G.mode === 'play' && !G.one) { G.time += 1; floatAt('+1秒', s.x, s.y, 18, '#bfeaff'); }
    } else if (kind === 'clean') {
      let n = 0;
      for (const f of G.foes) {
        if (f.dead || f.kind === 'bowl' || f.kind === 'clock' || Math.hypot(f.x - s.x, f.y - s.y) > 160) continue;
        f.dead = true;
        n++;
        if (!f.flee && !(f.stun > 0)) mis('foe', 1); // にげている すずめと、とばしたばかりの いがぐりは、もう 数えてある
        burst(f.x, f.y, 9, '#ffffff', 120, 3);
        spawnRice(f.x, f.y, 7);
      }
      for (const e of G.pep) if (Math.hypot(e.x - s.x, e.y - s.y) < 160) { e.t = 0; n += 0.2; }
      if (n >= 1) float('ふきふき!', s.x, s.y + s.r + 14, 17, '#c9ffd6', { rot: 0, vy: 12 });
    }
  }

  function chainBadges(n) {
    if (n >= 1) award('first');
    [5, 10, 15, 20, 28].forEach(k => { if (n >= k) award('c' + k); });
  }
  // この回で いちばん長い連鎖を「くしゃみ座」として のこす
  function keepZa(c) {
    if (c.n < 4 || (G.za && c.n <= G.za.n)) return false;
    G.za = makeZa(c.map, c.n);
    G.zaRec = !Save.d.za || c.n > Save.d.za.n;
    if (G.zaRec) { Save.d.za = G.za; Save.write(); }
    if (c.n >= 12) award('za');
    if (c.n < 8 || G.mode !== 'play' || G.prac) return false; // 練習中は 演出を へらす
    G.glow = { P: G.za.m, t: 0 }; // その場で 星座が 光る
    Snd.fx('star');
    return true;
  }
  // ===== 大すいこみ：10れんさ以上の あと、おさえると 画面じゅうの米を すいこめる =====
  function startVac() {
    if (G.mode !== 'play' || first() || !feat('vac')) return;
    if (G.vac <= 0) G.vacN = 0;
    G.vac = VAC_T;
    for (const r of G.rice) r.t = Math.max(r.t, 7); // すいこむ前に 消えないように
    const b = G.banner, low = b ? b.y + 90 : H * 0.56; // 「◯れんさ」の すぐ下。そこに おにぎりが いる時は 上に 出す
    float('大すいこみ! おさえろ!', W / 2, b && Math.abs(p.y - low) < p.r + 26 ? b.y - 58 : low, 26, '#8dffb8', { rot: 0, life: 1.7, vy: b ? 0 : -6 });
    Snd.fx('vac');
  }
  function updateVac(dt) {
    if (G.vac <= 0) return;
    G.vac -= dt * (p.hold && p.sad <= 0 ? 1 : 0.35); // おさえていない間は ゆっくり へる
    if (G.vac > 0) return;
    G.vac = 0;
    G.eatSum = 0;
    if (G.vacN < 10) { G.vacN = 0; return; }
    G.vacs++;
    floatLow('ごっくん! ' + G.vacN + 'つぶ', 34, 24, '#ffe36b', { rot: 0, life: 1.3, vy: 8 });
    burst(p.x, p.y, 16, '#ffffff', 170, 3);
    p.happy = 0.9;
    Snd.fx('gulp');
    if (G.vacN >= 120) award('vac');
    G.vacN = 0;
  }
  function drawVac(c, t) { // 画面のはしから おにぎりへ ながれる線
    const a = (G.slip || feast() ? 1 : Math.min(1, G.vac * 2)) * 0.55;
    c.strokeStyle = 'rgba(141,255,184,' + a + ')';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 26; i++) {
      const q = 1 - (t * 1.7 + i * 0.377) % 1, d = p.r + 24 + q * 420, b = i * 2.4 + q * 0.9, e = b + 0.05;
      c.moveTo(p.x + Math.cos(b) * d, p.y + Math.sin(b) * d);
      c.lineTo(p.x + Math.cos(e) * (d + 16 + q * 34), p.y + Math.sin(e) * (d + 16 + q * 34));
    }
    c.stroke();
  }
  // ボスの下に 出す文字の高さ。ふきだし（+48〜+80）より 下、「◯れんさ」の 大きい文字より 上
  const underBoss = b => Math.min(b.y + b.r + 98, Math.max(H * 0.54, 426) - 42);
  // ボスの下に 出す文字。ボスに ちかづいた おにぎりの 顔に かぶる時は、よこへ、よこも せまければ おにぎりの 下へ ずらす
  function bossSay(s, y, size, col, life, vy) {
    const b = G.boss, w = textW(s, size), r = p.r * 1.3 + 8, lo = w / 2 + 5, hi = W - w / 2 - 5;
    let x = clamp(b.x, lo, hi);
    if (Math.abs(x - p.x) < w / 2 + r && Math.abs(y - p.y) < size / 2 + r) {
      const side = [p.x - r - w / 2 - 2, p.x + r + w / 2 + 2].filter(q => q >= lo && q <= hi).sort((m, n) => Math.abs(m - b.x) - Math.abs(n - b.x));
      const under = p.y + r + size / 2 + 4;
      if (side.length) x = side[0];
      else if (under < Math.min(botY(size), G.coachT - size)) y = under;
    }
    float(s, x, y, size, col, { rot: 0, life, vy, hush: true }); // hush：この文字が 出ている間は、おなじ高さの ヒントの板を 待たせる
  }
  // こうげきの 止めかたを おしえている間か。この間は、ボスの下に ほかの文字を 出さない（ヒントの板と おなじ高さのため）
  const teaching = b => !!b.teach && b.tele > 0;
  // ボス戦で 上に出る ヒントの板と、ためている時に おにぎりの上に出る 文字が 重なる 高さか（背の低い画面だけで おきる）
  const tipHits = () => !!G.boss && G.coachUp && p.hold && p.y - p.r * 1.25 - 61 < TOP + 272 + (G.boss.low || 0);
  // ===== くしゃみは 画面にも うつる =====
  // タイトルの題名は 1文字ずつに 分けておき、お手本の 連鎖が おわると、右へ 右へと くしゃみが うつる
  const logo = [];
  document.querySelectorAll('#title h1 span, #title h1 b').forEach(e => {
    const s = e.textContent;
    e.textContent = '';
    for (const ch of s) {
      const i = document.createElement('i');
      i.textContent = ch;
      e.append(i);
      logo.push(i);
    }
  });
  // 文字や ボタンを、gap 秒ずつ ずらして くしゃみさせる（動きは style.css の achoo）
  function achoo(els, gap) {
    if (calm) return;
    els.forEach(e => e.classList.remove('achoo'));
    void els[0].offsetWidth; // もういちど はじめから 動かすため
    els.forEach((e, i) => { e.style.animationDelay = (i * gap).toFixed(2) + 's'; e.classList.add('achoo'); });
  }
  document.addEventListener('animationend', e => { if (e.animationName === 'achoo') e.target.classList.remove('achoo'); }); // のこしておくと、画面を ひらきなおすたびに また くしゃみを してしまう
  const HUD_N = 9, HUD_AT = 0.55, HUD_T = 1.1; // 左上の 表示に うつる れんさ数、ムズムズしている 秒数、もとに もどるまでの 秒数
  // 大きい連鎖の さいごに、左上の 表示と 右上のボタンにも うつる。ボス戦・のこり少ない時・ほかの表示が 出ている時は しない
  function hudCatch(c) {
    if (G.hud || c.n < HUD_N || c.ally || G.boss || G.prac || G.cut || G.fever > 0 || G.time < 12 || G.mode !== 'play') return;
    G.hud = { t: 0, done: false };
  }
  function updateHud(dt) {
    const h = G.hud;
    if (!h || G.mode !== 'play' || G.cut) return;
    h.t += dt;
    if (!h.done && h.t >= HUD_AT) {
      h.done = true;
      G.huds++;
      Snd.sneeze(230, 0.6, 0, 'robot');
      achoo([$('bPause'), $('bMute')], 0.09);
      burst(150, 80, 12, '#d8f4ff', 170, 3);
      if (!G.one) spawnRice(150, TOP + 8, 4 + misLv() * 2, 170); // 米のゲージから すこし こぼれる
    }
    if (h.t > HUD_T) G.hud = null;
  }
  function finishChain(c) {
    c.done = true;
    if (quiet()) {
      if (c.n >= 3) { achoo(logo, 0.06); if (c.touch) Snd.fx('pop'); }
      return;
    }
    if (c.ally) { // 前のボスたちの 連鎖は、自分の 記録（さいだい れんさ・★・くしゃみ座）には 数えない
      const b = G.boss;
      Snd.heat(0);
      if (!b || G.mode !== 'play') return;
      const q = Math.round((c.bd || 0) / b.max * 100);
      if (q > 0 && !teaching(b)) bossSay('ムズムズ +' + q + '%', underBoss(b), 20, '#ffd0d8', 1.3, 5);
      if (c.n < 2 || (G.banner && G.banner.keep > G.banner.t)) return;
      if (G.live) { G.live.off = true; G.live.t = Math.max(G.live.t, 1.1); }
      banner(c.n + 'れんさ', nearWin() ? 'さいごは きみの くしゃみで!' : 'みんなの くしゃみが うつった!', 1.5, c.n);
      p.happy = 0.8;
      return;
    }
    const born = keepZa(c), rec = chainRec(c.n);
    if (rec) G.chRec = true;
    Snd.heat(0);
    chainBadges(c.n);
    if (G.one) { oneResult(c.n, false); if (c.n > G.best) G.best = c.n; if (c.n > Save.d.chain) { Save.d.chain = c.n; Save.write(); } return; }
    careSoon();
    const B = G.boss;
    if (B && G.mode === 'play') { // この1発で ボスが どれだけ ムズムズしたかを 見せる
      const q = Math.round((c.bd || 0) / B.max * 100);
      if (c.hb) G.bmiss = 0;
      else if (c.age < B.t) G.bmiss++; // ボスが 来る前に 出した くしゃみは 数えない
      if (q > 0 && !B.masks && !c.capd && !teaching(B)) bossSay('ムズムズ +' + q + '%', underBoss(B), 20, '#ffd0d8', 1.3, 5);
    }
    if (c.n === 0) {
      if (c.hb || c.felt) return; // 星に うつらなくても、ボスや じゃまもの・お茶わんに 当たっていれば はずれではない
      if (G.glow && !G.boss) return; // 大連鎖の 星座が 光っている間は、まわりに 星が いなくて 当たり前。はずれに 数えず、「シーン…」で お祝いの じゃまも しない
      G.miss++;
      G.misses++;
      if (G.prac) G.call = 1.6; // 練習中に はずしたら、星の方から よってくる
      if (G.chains.some(q => q !== c && !q.done && q.age < c.age)) return; // もう つぎの くしゃみを している
      // 「くしゅん」を 消してから、おなじ所に「シーン…」を 出す（失敗の文字は 一度に 1つだけ）
      if (G.prac) { hushMe(); float('とどかなかった… 星を よぶよ!', p.x, voiceY(), 17, '#8dffb8', { rot: 0, life: 1.4, vy: -5, me: true }); }
      else if (!B || (G.mode === 'play' && !rookie() && !teaching(B) && !G.banner)) { // ボス戦でも 空ぶりは 知らせる（はじめての人には、かわりに ヒントの板が 出る）
        hushMe();
        if (G.banner && G.banner.n > 0) G.banner.dur = Math.min(G.banner.dur, G.banner.t + 0.12); // 前の「◯れんさ」と ならぶと、うつったのか はずれたのか 分からないので しまう
        float('シーン…', p.x, freeY(78), 19, '#cfd6ff', { rot: 0, life: 0.9, vy: -6, me: true });
      }
      return;
    }
    G.miss = 0;
    if (c.n >= 6 && !B) G.weak = 0; // 短いくしゃみでも 大きな連鎖に なったなら、うまくいっている。「みどりまで ためると…」とは 言わない
    // クリアずみの 銀河で、まだ取っていない「れんさ数の★」を いま 取ったか
    const need = isStory() && Save.d.tm[stKey()] ? PARS[stKey()][1] : 0, got = need > 0 && c.n >= need && (Save.d.sc[stKey()] || 0) < need;
    if (c.perf && !G.prac) G.learn = true;
    G.taught = Math.max(G.taught, 2);
    G.best = Math.max(G.best, c.n);
    if (c.n > Save.d.chain) { Save.d.chain = c.n; Save.write(); }
    if (isStory() && c.n > (Save.d.sc[stKey()] || 0)) { Save.d.sc[stKey()] = c.n; Save.write(); }
    if (got) {
      if (medalAll() >= 12) award('star12');
      if (G.mode === 'play') { Snd.fx('goal'); burst(c.x, c.y, 22, '#ffe36b', 260, 4); }
    }
    if (c.n >= 3 && G.mode === 'play') { // ボスの大くしゃみの あいだは「タップ!」の案内を じゃましない
      let w = c.n >= 20 ? '宇宙かぜ!!' : c.n >= 14 ? '銀河じゅう ズルズル!' : c.n >= 9 ? '大流行!' : c.n >= 6 ? 'うつりまくり!' : ''; // 小さい連鎖は 数字だけにして、星を かくさない
      if (!rookie() && !c.ride && c.n >= 5 && c.pred > 0) { // 星座の線で見えていた よそうと くらべる
        if (c.n === c.pred) w = 'よそう ぴったり!';
        else if (c.n >= c.pred + 4) w = 'よそうは ' + c.pred + '。うつりすぎ!';
      }
      // くしゃみした時に いた星が ひとつも のこらなかったら「ぜんいん スッキリ!」。1つだけ のこった時は、その星が さみしがる（連鎖の あとから わいた星と、通りすがりの 列は 数えない）
      const rest = G.prac || B || c.n < 6 ? null : G.stars.filter(s => s.state === 'idle' && !s.dead && !s.tour && !s.fall && s.age > c.age), all = !!rest && c.n >= 8 && !rest.length;
      if (all) {
        const n = 10 + misLv() * 5;
        G.alls++;
        w = 'ぜんいん スッキリ! 米 +' + n;
        spawnRice(c.x, c.y, n, 190);
        wave(c.x, c.y, 230, '#ffe36b', true);
        burst(c.x, c.y, 26, '#ffe36b', 300, 4);
        G.flash = Math.max(G.flash, 0.22);
        Snd.fx('goal');
        buzz([25, 30, 50]);
      } else if (rest && rest.length === 1) {
        rest[0].sigh = 1.8;
        rest[0].joy = 0;
        mutter(rest[0], 'ひとりだけ…？');
      }
      const hold = G.banner && G.banner.keep > G.banner.t; // ボスの本気や 花粉警報の せつめいを 読んでいる間は、まん中を ゆずる（数は すみの数字で 見える）
      if (G.live && !hold) { G.live.off = true; G.live.t = Math.max(G.live.t, 1.1); } // まん中に おなじ数が 大きく出るので、右下の数字は すぐ消す（off）。ふちの色だけ ふわっと 消える
      // 下の行は 1つだけ。★ → ぜんいん スッキリ → 新記録と くしゃみ座 → ひとこと の順で えらぶ
      const sub = got ? '★ ゲット! ' + need + 'れんさ たっせい' : all ? w : born ? (rec ? '新記録!「' + G.za.name + '」' : '「' + G.za.name + '」 たんじょう!') : rec ? '新記録!' : w;
      if (!hold) banner(c.n + 'れんさ', sub, got || born || all || rec ? 1.7 : w ? 1.25 : 0.95, c.n);
      p.happy = 0.8;
    }
    if (c.n >= VAC_N) startVac();
    if (c.n >= 5 && lvOf('ebi')) { spawnRice(c.x, c.y, 10 * lvOf('ebi') + c.n, 150); if (G.mode === 'play') floatAt('えびてんボーナス', c.x, c.y, 17, '#ffcf70'); } // ボスの大くしゃみの 間は、米だけ 出して 文字は 出さない
    let add = 0;
    // 1回の くしゃみに 5秒ほど かかるので、ふつうの連鎖では 時間が ふえすぎないようにする
    if (G.prac) add = 0; // 練習中は まだ 時間が へっていない
    else if (G.kind === 'endless') add = c.n >= 5 ? Math.min(5, (c.n - 3) * 0.4) / (1 + G.lv * 0.08) : 0;
    else if (c.n >= 8) add = Math.min(3, Math.floor((c.n - 4) / 4));
    if (add >= 0.5 && G.mode === 'play') { // ボスの大くしゃみが 始まったら、もう 時間は ふやさない（見せ場に「+◯秒」が まざらないように）
      G.time += add;
      const x = [54, 130, 206, 282].map(x => [x, faces(x, TOP + 26, 76, 34) + (B && Math.abs(x - B.x) < B.r + 40 ? 9 : 0)]).sort((a, b) => a[1] - b[1] || a[0] - b[0])[0][0]; // 星の顔に かからない所。できるだけ「のこり秒」の 近く
      float('+' + (Math.round(add * 10) / 10) + '秒', x, TOP + 26, 20, '#8dffb8', { rot: 0, life: 1.1, vy: -3, tag: true }); // 画面が 寄った時も「目標」の帯に つかない高さ
    }
  }

  // ===== 米つぶ・ダメージ =====
  function addRice(v) {
    G.got += v;
    if (quiet()) { if (G.got > 90) G.got = 0; return; }
    G.total += v;
    if (G.vac > 0) G.vacN += v;
    if (feast()) G.boss.ate = (G.boss.ate || 0) + v;
    G.eatP = 1;
    G.eatSum += v;
    G.eatIdle = 0;
    G.taught = Math.max(G.taught, G.got > 5 && G.taught >= 2 ? 3 : 0);
    const k = rankOf(G.total);
    if (k > G.rank) {
      G.rank = k;
      if (!G.prac) G.rankT = first() && rookie() && !G.boss ? 1.3 : 2.6; // はじめての第1銀河では、おなじ所の「米が たまると ボスが くる!」を 長く かくさない
      if (!first() && !toastOn() && !G.boss && G.mode === 'play') { // 上の方で、星の顔を いちばん かくさない高さに 出す（ボス戦では 左上の 表示だけにする）
        const say = RANKS[k][1] + '級に でかくなった!', w = textW(say, 20), y = [92, 48, 136, 180].map(d => [TOP + d, faces(W / 2, TOP + d, w, 26) + (Math.abs(p.y - TOP - d) < p.r * 1.3 + 14 ? 3 : 0)]).sort((m, n) => m[1] - n[1])[0][0];
        float(say, W / 2, y, 20, '#ffe36b', { rot: 0, life: 1.5, vy: -8 });
      }
      if (!G.prac) { // 体が ぷるんと ふくらみ、近くの星が 目を まるくする
        Snd.fx('rank');
        p.grow = GROW;
        G.wow = 0.8;
        wave(p.x, p.y, p.r + 48, '#fff6d6', true);
      }
      burst(p.x, p.y, 16, '#ffe36b', 170, 3);
      if (!p.hold) p.happy = Math.max(p.happy, 0.7); // ためている間は、ムズムズの顔の ままにする
      if (k >= 6) award('gym');
      if (k >= RANKS.length - 1) award('lunch');
    }
    if (G.kind === 'endless' && !G.recd && G.mode === 'play' && Save.d.best >= 100 && G.total > Save.d.best) { // 遊んでいる とちゅうで 記録を こえた しゅんかんを いわう（1回の遊びで 1度だけ）
      G.recd = true;
      float('じこベスト こえた!', W / 2, mainY(0.3), 30, '#ffe36b', { rot: -0.05, life: 1.7, vy: -6 });
      burst(p.x, p.y, 24, '#ffe36b', 240, 4);
      p.happy = 1;
      Snd.fx('goal');
    }
    if (G.mode === 'play' && !G.one && !G.boss && G.got >= G.goal) goalReached();
  }

  // ===== いっぱつ勝負（くしゃみ3回だけ）=====
  const ONE_N = [18, 24, 30];
  function oneRound() {
    const o = G.one;
    o.st = 'aim';
    G.time = 20;
    G.lastSec = 99;
    G.stars = [];
    G.rice = [];
    if (G.daily) G.rng = dayRng(o.round + 1);
    for (let i = 0; i < ONE_N[o.round]; i++) spawnStar(true);
    G.rng = Math.random;
    if (!o.round) return;
    banner((o.round + 1) + '発め', '星 ' + ONE_N[o.round] + 'こ', 1.3);
    if (pid !== null || keys[' ']) press(); // 星が ならぶ前から おさえて 待っていた人は、そのまま ためはじめられる（おしなおすまで 何も おきない、とならないように）
  }
  function oneResult(n, lost) {
    const o = G.one;
    if (!o || o.st === 'next') return;
    o.st = 'next';
    o.t = 1.9;
    o.score += n;
    o.log.push(n);
    p.happy = n >= 8 ? 1.5 : 0;
    const all = n >= ONE_N[o.round];
    if (G.live) { G.live.off = true; G.live.t = Math.max(G.live.t, 1.1); } // まん中に おなじ数が 大きく出るので、すみの数字は すぐ消す（finishChain と おなじ）
    banner(lost ? 'ふはつ…' : n + 'れんさ', all ? 'ぜんいん スッキリ!!' : n >= ONE_N[o.round] * 0.7 ? 'おみごと!' : n >= ONE_N[o.round] * 0.4 ? 'まずまず' : 'さみしい くしゃみ', 1.8, lost ? 0 : n);
    if (all) { G.flash = 0.6; Snd.fx('goal'); award('all'); }
    if (o.score >= 40) award('one40');
  }
  function updateOne(dt) {
    const o = G.one;
    if (o.st === 'aim') {
      G.time -= dt;
      const sec = Math.ceil(G.time);
      if (sec <= 5 && sec > 0 && sec < G.lastSec) Snd.fx('tick');
      G.lastSec = sec;
      if (p.sad > 0) oneResult(0, true); // ひっこんだら その1発は おしまい
      else if (G.time <= 0) {
        G.time = 0;
        if (p.hold) release();
        if (o.st === 'aim') oneResult(0, true);
      }
    } else if (o.st === 'next') {
      o.t -= dt;
      if (o.t <= 0) {
        o.round++;
        if (o.round >= ONE_N.length) finish(false);
        else oneRound();
      }
    }
  }
  function hurt(rate, min, word) {
    if (p.inv > 0 || G.mode !== 'play' || G.overT > 0 || G.slip) return; // 「すべりこみ!」と 言ったあとに 米を とられて 負けないように、吸いおわるまでは 当たらない
    p.inv = 1.3;
    if (G.shield > 0) {
      G.shield--;
      float('のりガード!', p.x, voiceY(), 20, '#9fe0b8');
      wave(p.x, p.y, p.r + 50, '#9fe0b8', true); // 星の波（big でない方）は おにぎりの まわりでは かかないので、大きい波で 出す
      return;
    }
    G.hurts++;
    buzz(60);
    const loss = Math.min(G.got, Math.max(min, Math.round(G.got * rate)));
    G.got -= loss;
    G.total = Math.max(0, G.total - loss);
    spawnRice(p.x, p.y, Math.round(loss * 0.6), 190);
    p.m *= 0.4;
    hushMe();
    float(word, p.x, freeY(textW(word, 22), 22), 22, '#ff9aa8', { rot: rnd(-0.1, 0.1), vy: -12, me: true });
    G.shake = 8;
    Snd.fx('hurt');
  }

  // ===== ボス =====
  function startBoss() {
    const wild = G.kind === 'endless'; // はてなし銀河では、とおりすがりのボスが 3レベルごとに来る
    const pool = ['hana', 'kosho', 'masuku', 'iga', 'akubi'].filter(k => k !== G.lastBoss);
    const id = wild ? pool[Math.floor(Math.random() * pool.length)] : G.st.boss, B = BOSSES[id];
    G.lastBoss = id;
    G.boss = { B, id,atk: B.atk === 'all' ? 'suck' : B.atk, x: W / 2, y: -80, r: B.atk === 'all' ? 60 : 54, hp: 0, said: 0, say: null, max: wild ? 90 + G.lv * 20 : Math.round(B.hp * (G.st.rage ? 1.45 : 1)), atkT: 4.5, tele: 0, masks: B.masks || 0, hit: 0, t: 0, down: 0, boom: false, mcool: 0, rage: false, suck: 0, dash: null, aim: null };
    Snd.mood(G.fever > 0 ? 2 : 1);
    G.bossM = 0;
    G.time += wild ? 30 : 45;
    G.bossAt = G.playT;
    if (G.st.rage) G.boss.rage = true;
    G.peek = G.hud = null;
    G.foes = G.foes.filter(f => f.kind !== 'hole' || f.y > UNDER); // ボスの 来る所にある ブラックごまは しまう（ボスの うしろに かくれて 見えないまま、星や米を 吸ってしまうため）
    if (G.tour) G.tour.y = Math.max(G.tour.y, UNDER + 60); // とちゅうの 団体さまは、ボスに ぶつかって 列が くずれないように、旗ごと ボスの下を とおる
    G.banner = null;
    if (toastOn()) G.toast.shift(); // 出ていた おしらせは ここで しまう
    G.floats = [];
    const early = G.peekHit && !wild; // のぞき見の時に うつしておくと、すこし ムズムズした所から はじまる
    if (early) G.boss.hp = Math.round(G.boss.max * 0.12);
    G.peekHit = false;
    G.bmiss = 0;
    G.cut = { // 名のりの あいだは 時間が止まる
      tip: early ? 'のぞき見の おかげで もう ムズムズしている' : '時間が ' + (wild ? 30 : 45) + '秒 ふえた!',
      B, t: 0, dur: 2.1, rage: !!G.st.rage, name: B.name + (G.st.rage ? ' 本気' : ''), line: B.shout, top: '米 ' + G.goal + 'つぶ たまった! ボスが きた!',
      sub: wild ? 'とおりすがりの ボスだ! くしゃみを うつせ!' : G.st.rage ? B.rage : B.atk === 'all' ? '宇宙で 2回目の くしゃみを 出させろ!' : B.masks ? 'まず みどりで はなして マスクを はがせ!' : B.intro || 'くしゃみを うつして ムズムズさせろ!'
    };
    p.hold = p.zoned = false; // 名のりの あいだに 指をはなしても、くしゃみを むだうち しない
    p.m = p.lim = 0;
    dropPred();
    Snd.inhale(-1);
    Snd.fx('cut');
    G.shake = 8;
  }
  // こうげきの 予告中に 自分のくしゃみを 当てると、こうげきが 止まって ボスが 目をまわす
  function stopAttack(b, c) {
    b.tele = 0;
    b.aim = null;
    b.atkT = b.rage ? 2.6 : 3.4;
    b.stun = 1.6;
    b.mcool = 0;
    b.say = null;
    c.stop = true;
    G.stops++;
    float('こうげき ストップ!', W / 2, Math.max(TOP + 24, b.y - b.r - 20), 29, '#8dffb8', { rot: -0.04, life: 1.4, vy: -5 });
    wave(b.x, b.y, 150, '#8dffb8', true);
    burst(b.x, b.y, 20, '#8dffb8', 260, 4);
    spawnRice(b.x, b.y + b.r, 10 + misLv() * 3, 170);
    G.slow = Math.max(G.slow, 0.14);
    G.shake = Math.max(G.shake, 10);
    p.happy = 0.7;
    for (const s of G.stars) if (s.state === 'idle' && s.sleep <= 0) s.joy = rnd(0.7, 1.1); // 星たちも よろこぶ
    Snd.fx('stop');
    buzz(45);
    award('stop');
  }
  // ===== 恩返し：スッキリさせた 前のボスが、ボス戦の 中ごろに 1回だけ お礼の くしゃみを しに来る =====
  // みんなで 1つの連鎖（c.ally）を 使うので、ボスの ムズムズの 上限も 1回ぶん。とどめは させない（さいごは 自分の くしゃみで 決める。連鎖に のった時は べつ）
  function callAllies(K) {
    const n = K.who.length, r = n > 1 ? 34 : 44, y1 = H - 150, d0 = p.x < W / 2 && n < 2 ? 1 : -1; // d：来る がわ（1：右はし、-1：左はし）。1体の時は、おにぎりの いない がわから 来る
    G.allied = true;
    G.helps++;
    // 文字を 先に おいて、来る ボスの 顔と ふきだしが 重ならないように する
    banner(n > 1 ? 'みんな 来てくれた!' : BOSSES[K.who[0]].name, n > 1 ? 'スッキリした ボスたちの 恩返し' : '恩返しに さんじょう!', 1.4);
    const T = G.banner, low = T.y > Math.max(H * 0.54, 426) + 20; // low：おにぎりを よけて、文字が 下の がわに 出たか
    T.keep = 1;
    if (n > 1) T.y = H - BOT - 75; // 両はしに 上から 順に 来るので、文字は いちばん下に
    else T.x = clamp(d0 > 0 ? W - 104 - T.half : 104 + T.half, T.half + 8, W - T.half - 8); // 来る ボスの 顔の ぶんだけ、反対がわへ よせる
    const y0 = n > 1 ? Math.max(385, H * 0.5) : low ? T.y - 119 : clamp(H * 0.62, 440, H - 132);
    const c = { n: 0, live: 1, age: 0, ride: 0, perf: false, done: false, ally: true, x: W / 2, y: y0, map: [{ x: W / 2, y: y0, k: '', p: -1, t: 0 }], root: 0, pred: 0, touch: false }; // live の 1は、さいごの ボスが くしゃみを するまで 連鎖を 終わらせない分
    G.ally = { t: 0, c, re: K.re, list: K.who.map((id, i) => { const d = i % 2 ? -d0 : d0; return { id, d, r, at: i * ALLY_GAP, x: d < 0 ? r + 4 : W - r - 4, y: n > 1 ? y0 + Math.max(0, y1 - y0) * i / (n - 1) : y0, done: false }; }) };
    G.chains.push(c);
    Snd.fx('peek');
    Snd.fx('rank');
  }
  function updateAlly(dt) {
    const A = G.ally, b = G.boss;
    if (!A) {
      const K = b && isStory() && !G.allied ? ALLIES[stKey()] : null;
      if (!K || G.cut || G.overT > 0 || G.time < 7 || (b.t < 18 && G.time > 22)) return; // ボスが 来てから 18秒か、のこり22秒で
      if (b.y < 62 || b.hp > b.max * 0.85 || b.tele > 0 || b.dash || b.suck > 0 || b.say || G.fever > 0 || G.far || G.banner || G.dark > 0) return; // ほかの できごとと 重ねない
      callAllies(K);
      return;
    }
    const was = A.t;
    A.t += dt;
    if (was < 0.35 && A.t >= 0.35 && b) { b.say = { s: A.re, t: 0 }; Snd.fx('say'); }
    for (const a of A.list) {
      const q = A.t - a.at;
      if (a.at > 0 && was < a.at && A.t >= a.at) Snd.fx('peek');
      if (a.done || q < ALLY_AT) continue;
      a.done = true;
      const B = BOSSES[a.id], R = A.list.length > 1 ? 135 : 175, c = A.c;
      for (const s of G.stars) if (Math.hypot(s.x - a.x, s.y - a.y) < R + s.r) { s.sleep = 0; s.mask = false; } // ボスの くしゃみなので、ねむった星も マスクの星も いっぺんに うつる
      c.map.push({ x: a.x, y: a.y, k: '', p: 0, t: c.age });
      c.x = a.x;
      c.y = a.y;
      Snd.sneeze(120, 1, 0, 'ring');
      wave(a.x, a.y, R, B.col, true);
      burst(a.x, a.y, 24, B.col, R * 2.4, 4);
      float(B.say, a.x, a.y - a.r - 20, 23, '#ffe36b', { rot: -a.d * 0.06, life: 1, vy: -8 });
      G.shake = Math.max(G.shake, 11);
      punch(0.035, a.x, a.y);
      buzz(40);
      if (G.boss && G.mode === 'play') { // 前のボスの くしゃみは、とおくの ボスにも かならず とどく（マスクも 1まい はがす。blast の 中の hitBoss より 先に）
        G.links.push({ a: { x: a.x, y: a.y }, b: G.boss, t: 0.6 });
        c.big = true;
        hitBoss(c, false);
        c.big = false;
      }
      blast(a.x, a.y, R, c, false, null, true);
      if (A.list.every(o => o.done)) c.live--;
    }
    if (A.t > A.list[A.list.length - 1].at + ALLY_T) G.ally = null;
  }
  // うまくいけば つぎの 1発で ボスの大くしゃみが 出るか
  const nearWin = () => { const b = G.boss; return !!b && G.mode === 'play' && !b.masks && b.hp > 0 && b.max - b.hp <= b.max * BOSS_CAP; };
  // 銀河の どこまで 進んだか（0〜1）。前の半分が 米あつめ、後ろの半分が ボス。マスクの ある ボスは、はがした分も 進んだことにする（結果画面の バーと「まえより」で 使う）
  const wayQ = () => {
    const b = G.boss, all = b && b.B.masks || 0;
    if (!b) return 0.5 * clamp(G.got / G.goal, 0, 1);
    const h = clamp(b.hp / b.max, 0, 1);
    return 0.5 + 0.5 * (all ? 0.3 * (all - b.masks) / all + 0.7 * h : h);
  };
  // いま はなせば、予告中の ボスに とどくか
  const canStop = () => !!(G.boss && G.boss.tele > 0 && G.mode === 'play' && p.hold && p.m >= 0.09 && Math.hypot(G.boss.x - p.x, G.boss.y - p.y) < reach(p.m) + G.boss.r);
  // マスク大臣の マスクが はがれる れんさ数。負けて やり直している人は、負けた回数だけ 少なくてよい（みどりで はなせない人が、ずっと 勝てないままに ならないように）
  const maskN = () => stuck() ? Math.max(2, 4 - G.fail) : 4;
  function hitBoss(c, mine) {
    const b = G.boss;
    c.hb = true; // ボスに とどいた（マスクに ふせがれた時も）。finishChain で「はずれ」に 数えないため
    if (mine) G.bmiss = 0; // 恩返しの 連鎖に のった くしゃみは finishChain で 数えないので、当たった その場で もどす（当てたのに「もっと ちかづいて」と 言わないように）
    const green = mine && c.now, halt = mine && b.tele > 0 && G.mode === 'play'; // green：この1発が みどりか、halt：この1発で こうげきを 止めたか
    if (halt) stopAttack(b, c);
    if (b.masks > 0) {
      if (b.mcool > 0 && !c.big) return; // 恩返しの くしゃみは 1回だけなので、自分が はがした すぐあとでも かならず 1まい はがす
      if (green || halt || c.big || c.n >= maskN()) {
        b.masks--;
        if (c.big) b.say = null; // 「マスク あと ◯まい」と おなじ高さなので
        b.mcool = 1;
        b.hit = 0.3;
        bossSay(b.masks ? 'マスク あと ' + b.masks + 'まい' : 'マスク ぜんぶ取れた!', b.y + b.r + 48, 21, '#ffffff', 1.1, -10);
        burst(b.x, b.y, 12, '#ffffff', 220, 5);
        Snd.fx('mask');
      } else { b.mcool = 0.3; if (!teaching(b) && (!b.tipT || b.t - b.tipT > 1.2)) { b.tipT = b.t; bossSay('みどりで はなすと マスクが とれる', b.y + b.r + 48, 18, '#dfe8ff', 1.5, -4); } }
      return;
    }
    // 1つの連鎖で たまる量には 上限がある。さいてい 3回は くしゃみが いる
    const left = b.max * (BOSS_CAP + BOSS_RIDE * c.ride + (c.stop ? BOSS_STOP : 0)) - (c.bd || 0);
    if (left <= 0.01) {
      if (!c.capd && b.hp < b.max) {
        c.capd = true;
        // ふきだし（+48〜+80）と 重ならない 下に出す
        if (!teaching(b)) bossSay(b.max - b.hp <= b.max * BOSS_CAP ? 'あと 1発で 出そう!' : 'ぐっと こらえた! もう1発!', underBoss(b), 20, '#ffd0d8', 1.5, 5);
        Snd.fx('zone');
      }
      return;
    }
    let a = Math.min(left, c.big ? b.max * 0.07 : (mine ? (green ? 11 : 4) : 4 + Math.min(20, c.n) * 0.7) * (G.fever > 0 ? 0.6 : 1) * bossHelp());
    if (c.ally && !c.ride) a = Math.min(a, b.max * 0.95 - b.hp); // 恩返しの くしゃみは、とどめの 手前まで
    if (a <= 0) return;
    c.bd = (c.bd || 0) + a;
    b.hp = Math.min(b.max, b.hp + a);
    b.hit = 0.14;
    Snd.itch(b.hp / b.max);
    if (mine) { // 自分のくしゃみが 当たると、ボスが のけぞる
      const dx = b.x - p.x, dy = b.y - p.y, d = Math.max(1, Math.hypot(dx, dy)), q = green ? 26 : 12;
      b.x = clamp(b.x + dx / d * q, 60, W - 60);
      b.y = Math.max(TOP + 62, b.y + dy / d * q * 0.6);
      b.hit = 0.3;
      burst(b.x, b.y, green ? 14 : 6, '#ffd0d8', 230, 4);
      if (green) G.slow = Math.max(G.slow, 0.12);
    }
    if (G.floats.length < 7) float('ムズ', b.x + rnd(-40, 40), b.y + rnd(-30, 30), 13 + a * 0.6, '#ffd0d8', { life: 0.5 });
    if (!b.rage && b.hp >= b.max * 0.5 && b.hp < b.max && G.mode === 'play') { // 半分ムズムズしたら 本気になる
      b.rage = true;
      b.tele = 0;
      b.atkT = 1.6;
      banner(b.B.name + ' 本気', b.B.rage, 2.2);
      G.banner.keep = 1.7; // よけかたを 読みおわる前に「◯れんさ」で 消えないように
      Snd.fx('rage');
      G.shake = Math.max(G.shake, 12);
      wave(b.x, b.y, 170, '#ff5f78', true);
    }
    const L = TALK[b.id];
    if (L && !(b.teach && b.tele > 0) && !(b.low > 12) && b.said < L.length && b.hp < b.max && b.hp >= b.max * [0.2, 0.72][b.said]) { // つよがりを 言う
      b.say = { s: L[b.said++], t: 0 };
      Snd.fx('say');
    }
    if (b.hp >= b.max && G.mode === 'play') {
      b.say = G.banner = G.ally = null;
      G.floats = G.floats.filter(f => f.me); // 「ムズ」や「こうげき ストップ!」を しまって、ボスの「は…」を 見せる（自分の くしゃみの声だけ のこす）
      G.sync = 0;
      award('boss');
      if (isStory() && G.time >= 70) award('fast');
      G.fever = 0;
      G.dark = 0;
      G.wind = G.windT = 0; // 見せ場の あいだに、風の線や こしょうを のこさない
      G.pep = [];
      if (G.far) { if (G.far.st === 'muzu') G.far.c.live--; G.far = null; }
      p.mask = 0;
      b.dash = b.aim = null;
      b.tele = 0;
      Snd.mood(0);
      Snd.duck(0.08); // 曲が ひいて、「ドクン」だけが 聞こえる
      G.mode = 'down';
      G.down = G.beatT = 0;
      G.downStep = 0;
      b.down = 0.01;
      p.hold = false;
      p.m = 0;
      Snd.inhale(-1);
      G.foes.forEach(f => { f.dead = true; burst(f.x, f.y, 6, '#ffffff', 90, 3); });
    }
  }
  const SHOUT = {};
  Object.keys(BOSSES).forEach(k => { SHOUT[BOSSES[k].atk] = BOSSES[k].shout; });
  function bossAttack(b) {
    const a = b.atk;
    if (a === 'suck') b.suck = 1.7;
    else if (a === 'pepper') {
      for (let i = 0; i < 16; i++) { const q = rnd(0, TAU), v = rnd(50, 170); G.pep.push({ x: b.x, y: b.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t: 9 }); }
      if (b.rage) { // すきまのある こしょうの雨
        const gap = rnd(70, W - 70);
        for (let i = 0; i < 34; i++) { const x = rnd(8, W - 8); if (Math.abs(x - gap) > 48) G.pep.push({ x, y: TOP - rnd(0, 90), vx: 0, vy: 150, t: 7, rain: true }); }
      }
    } else if (a === 'mask') {
      if (b.rage && G.fever <= 0) {
        p.mask = 1;
        float('もがっ', p.x, voiceY(), 20, '#dfe8ff'); // 自分の 目印の輪に かからない高さ
        G.links.push({ a: { x: b.x, y: b.y }, b: p, t: 0.5 });
        Snd.fx('mask');
      }
      G.stars.filter(s => s.state === 'idle' && !s.mask).sort(() => Math.random() - 0.5).slice(0, 4).forEach(s => {
        s.mask = true;
        G.links.push({ a: { x: b.x, y: b.y }, b: s, t: 0.5 });
      });
    } else if (a === 'burr' && b.aim) {
      b.dash = { x: b.aim.x, y: b.aim.y, t: 0.75 };
      b.aim = null;
      Snd.fx('dash');
      G.shake = Math.max(G.shake, 7);
    } else if (a === 'burr') {
      const n = 5, o = rnd(0, 1);
      for (let i = 0; i < n; i++) { const q = 0.35 + (i + o * 0.6) / n * (Math.PI - 0.6); spawnFoe('burr', b.x + Math.cos(q) * b.r, b.y + Math.sin(q) * b.r, { vx: Math.cos(q) * 105, vy: Math.sin(q) * 105, life: 9 }); }
    } else if (a === 'yawn') {
      const R = 240;
      wave(b.x, b.y, R, '#b79bff', true);
      Snd.fx('yawn');
      if (b.rage && G.fever <= 0) G.dark = 4.2;
      G.stars.forEach(s => { if (s.state === 'idle' && Math.hypot(s.x - b.x, s.y - b.y) < R) s.sleep = 6; });
      if (Math.hypot(p.x - b.x, p.y - b.y) < R && p.m > 0.1) { p.m *= 0.3; float('ふぁ…（うつった）', p.x, voiceY(), 17, '#cbb8ff'); }
    }
  }
  function updateBoss(b, dt) {
    b.t += dt;
    b.lag = (b.lag || 0) + (b.hp - (b.lag || 0)) * Math.min(1, dt * (b.hit > 0 ? 0.6 : 3.5)); // ゲージの 赤は おくれて おいつく。いま ふえた分が 白く 見える
    b.hit = Math.max(0, b.hit - dt);
    b.mcool = Math.max(0, b.mcool - dt);
    if (b.say) { b.say.t += dt; if (b.say.t > 2.4) b.say = null; }
    if (G.overT > 0) { // 時間ぎれ：すてぜりふを のこして、上へ にげていく
      b.tele = b.suck = b.stun = 0; // 目を まわしたまま にげないように
      b.dash = b.aim = null;
      b.y -= (30 + 620 * Math.max(0, G.overT - 0.35)) * dt;
      b.x += Math.sin(b.t * 16) * 60 * dt;
      return;
    }
    // 第1銀河では、くしゃみが とどかない人の方へ ボスが すこし おりてくる
    // 2回 つづけて とどかなかったら、そのボス戦の間は もどらない（動かない人は、当てるたびに もどると 時間が たりなくなるため）。くしゃみも すこし 遠くへ とどく（reach）
    // 第2銀河からも、負けて やり直している人（stuck）には おなじ手だすけをする。第1銀河は 1回、ほかは 2回 負けたら、はじめから すこし おりてくる
    const base = G.fail >= (first() ? 1 : 2) ? Math.min(4, G.fail * 2) : 0;
    if ((first() || stuck()) && (G.bmiss >= 2 || base)) b.aid = Math.max(b.aid || 0, Math.min(11, base + G.bmiss));
    const room = clamp(H * 0.62 - 376, 0, 44); // おりてくる 長さ。背の低い画面では はじめから 近いので おりない（まん中の おにぎりに ゲージが かぶらないように）
    b.low = (b.low || 0) + ((b.aid ? room : first() ? Math.min(2, G.bmiss) * room / 2 : 0) - (b.low || 0)) * Math.min(1, dt * 2);
    const ty = TOP + 100 + b.low + Math.sin(b.t * 0.7) * 26, tx = W / 2 + Math.sin(b.t * 0.45) * 95;
    if (b.dash) { // 番長の とっしん
      const q = Math.min(1, dt * 7);
      b.dash.t -= dt;
      b.x += (b.dash.x - b.x) * q;
      b.y += (b.dash.y - b.y) * q;
      if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.1 + p.r * 0.7) hurt(0.12, 6, 'ごつんっ!');
      if (Math.random() < dt * 60) part(b.x + rnd(-30, 30), b.y + rnd(-30, 30), 0, 0, '#ffcf8a', 4, 0.4);
      if (b.dash.t <= 0) b.dash = null;
    } else if (b.stun > 0) { // 目をまわしている間は 動かず、つぎの こうげきも ためない
      b.stun -= dt;
      return;
    } else {
      b.x += (tx - b.x) * Math.min(1, dt * 1.6);
      b.y += (ty - b.y) * Math.min(1, dt * 1.6);
    }
    if (b.suck > 0) {
      b.suck -= dt;
      if (b.suck <= 0 && b.rage) { // すったあとに ふき出して、星を鼻ちょうちんに
        wave(b.x, b.y, 190, '#c8f4ff', true);
        b.say = null; // ふきだしと おなじ高さに 出るので
        float('ふんっ!', b.x, b.y + b.r + 50, 26, '#dff8ff', { rot: 0 });
        Snd.fx('dash');
        let n = G.fever > 0 ? 0 : 4;
        for (const s of G.stars) {
          const d = Math.max(20, Math.hypot(s.x - b.x, s.y - b.y));
          if (d > 260 || s.state !== 'idle') continue;
          s.vx = (s.x - b.x) / d * 280;
          s.vy = (s.y - b.y) / d * 280;
          if (n > 0 && !s.mask) { s.mask = 2; n--; }
        }
      }
      for (const s of G.stars) {
        const d = Math.max(30, Math.hypot(b.x - s.x, b.y - s.y));
        s.vx += (b.x - s.x) / d * 190 * dt;
        s.vy += (b.y - s.y) / d * 190 * dt;
      }
      if (Math.random() < dt * 30) { const a = rnd(0, TAU), q = b.r + 70; part(b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, -Math.cos(a) * 130, -Math.sin(a) * 130, '#ffffff', 2, 0.5); }
    }
    b.atkT -= dt;
    if (G.ally) b.atkT = Math.max(b.atkT, 1); // 恩返しの あいだは、ボスも びっくりして こうげきを わすれる
    if (b.tele > 0) {
      b.tele -= dt;
      if (b.tele <= 0) { bossAttack(b); b.atkT = (5.5 - Math.min(1.6, G.si * 0.3)) * (b.rage ? 0.8 : 1); }
    } else if (b.atkT <= 0) {
      const told = Number(Save.d.tip.stop) || 0;
      b.teach = told < 3 && !Save.d.bad.stop; // 1回 止められるまで（3回まで）は 予告を ながくして、止めかたを おしえる
      b.tele = b.tn = b.teach ? 3 : b.rage ? 0.95 : 1.25;
      if (b.teach) { // 止めかたの ヒントと 重ならないように、ボスの下の 文字を しまう
        Save.d.tip.stop = told + 1;
        Save.write();
        b.say = null;
        G.floats = G.floats.filter(f => !f.hush);
      }
      b.turn = (b.turn || 0) + 1;
      if (b.B.atk === 'all') { // はじまりの鼻は、これまでの全員の わざを使う
        const L = ['suck', 'pepper', 'burr', 'mask', 'yawn'].filter(k => k !== b.atk);
        b.atk = L[Math.floor(Math.random() * L.length)];
      }
      if (b.atk === 'burr' && b.rage && b.turn % 2 === 0) b.aim = { x: clamp(p.x, 60, W - 60), y: clamp(p.y, TOP + 60, H - BOT - 60) };
      Snd.fx('warn');
      float(SHOUT[b.atk] || b.B.shout, b.x, b.y - b.r - 12, 23, '#ffd0d8', { rot: 0 });
    }
  }
  // ボスの大くしゃみに タップで あわせると、いっしょに ハモる
  function syncTap() {
    const b = G.boss;
    if (G.mode !== 'down' || !b || G.sync || G.down < BOOM - 1) return;
    // 大くしゃみの あとは 画面が スローに なるので、G.down ではなく 本当の秒数で はかる（おそい タップまで「ぴったり」に なるのを ふせぐ）
    // 見てから 押す分の おくれが あるので、あとの がわは 前より すこし 長く まつ
    const late = b.boom, a = late ? (performance.now() - b.boomAt) / 1000 : BOOM - G.down;
    if (a > (late ? 0.45 : 0.3)) {
      if (late) return;
      G.sync = -1;
      p.snz = 0.3;
      wave(p.x, p.y, 70, '#cfd6ff', true);
      float('くしゅん（はやかった）', p.x, p.y - p.r - 20, 18, '#cfd6ff', { rot: 0, life: 1 });
      Snd.sneeze(330, 0.2, 0);
      return;
    }
    G.sync = a < (late ? 0.16 : 0.12) ? 2 : 1;
    const n = (G.sync === 2 ? 60 : 30) + misLv() * 10;
    G.hamos++;
    p.snz = 0.5;
    wave(p.x, p.y, 240, '#8dffb8', true);
    wave(p.x, p.y, 150, '#ffe36b', true);
    burst(p.x, p.y, 30, '#8dffb8', 380, 4);
    const say = G.sync === 2 ? 'ぴったり ハモった!!' : 'いっしょに ハクション!';
    if (H < 760) float(say + ' 米 +' + n, W / 2, H - 58, 23, '#8dffb8', { rot: 0, life: 2, vy: 0 }); // 背の低い画面では、とばされた おにぎりに かからないように 下のはしに 1行で
    else {
      float(say, W / 2, H * 0.8, 30, '#8dffb8', { rot: -0.04, life: 2.2, vy: -5 });
      float('米 +' + n, W / 2, H * 0.8 + 38, 24, '#ffffff', { rot: -0.04, life: 2.2, vy: -5 });
    }
    Snd.fx('hamo');
    buzz([30, 30, 60]);
    addRice(n);
    if (G.sync === 2) award('hamo');
  }
  function drawSync(c, t) {
    const b = G.boss, R0 = b.r * 1.95, q = clamp((BOOM - G.down) / BOOM, 0, 1), ok = BOOM - G.down < 0.3;
    if (G.sync < 0) return;
    c.save();
    c.globalAlpha = clamp(G.down * 3, 0, 1);
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(141,255,184,.5)';
    c.beginPath(); c.arc(b.x, b.y, R0, 0, TAU); c.stroke();
    c.lineWidth = ok ? 7 : 4;
    c.strokeStyle = G.sync > 0 || (ok && Math.floor(t * 20) % 2) ? '#ffffff' : '#ffe36b';
    c.beginPath(); c.arc(b.x, b.y, R0 + q * 150, 0, TAU); c.stroke();
    c.restore();
  }
  // タップの 案内。星や 米に かくれないように、いちばん上に 板をしいて 出す
  function drawSyncText(c) {
    const b = G.boss, ok = BOOM - G.down < 0.3, s = ok ? 'いま タップ!' : '輪が かさなったら タップ!', size = ok ? 32 : 23, w = textW(s, size) + 34, y = b.y + b.r * 1.95 + 44;
    if (G.sync) return;
    c.save();
    c.globalAlpha = clamp(G.down * 3, 0, 1);
    c.fillStyle = 'rgba(12,6,32,.66)';
    rr(c, W / 2 - w / 2, y - size * 0.85, w, size * 1.7, size * 0.85);
    c.fill();
    txt(c, s, W / 2, y + 1, size, ok ? '#8dffb8' : '#ffffff', '#3a1a4a');
    c.restore();
  }
  // 大くしゃみの前は、まわりを 暗くして ボスに 目が いくようにする（星と おにぎりは この上に かくので、明るいまま）
  function drawHush(c, b) {
    const a = 0.62 * clamp(G.down / 1.1, 0, 1), g = c.createRadialGradient(b.x, b.y, b.r * 1.2, b.x, b.y, 330);
    g.addColorStop(0, 'rgba(8,3,24,0)');
    g.addColorStop(1, 'rgba(8,3,24,' + a + ')');
    c.fillStyle = g;
    c.fillRect(-30, -30, W + 60, H + 60);
  }
  // ボスがいる間は、空の 上半分が ボスの色に そまる。ムズムズするほど こくなる（星より うしろに かく）
  function drawBossAir(c, b) {
    const g = c.createLinearGradient(0, 0, 0, H * 0.62), col = b.rage ? '#ff5f78' : b.B.col;
    g.addColorStop(0, col);
    g.addColorStop(1, col + '00');
    c.globalAlpha = clamp(b.t, 0, 1) * (0.16 + 0.16 * clamp(b.hp / b.max, 0, 1));
    c.fillStyle = g;
    c.fillRect(-30, -30, W + 60, H * 0.62 + 30);
    c.globalAlpha = 1;
  }
  // ボスの下の ムズムズゲージ。星の うしろに かくれないように、星より あとに かく
  function drawBossBar(c, b, t) {
    const w = 136, x = b.x - w / 2, y = b.y + b.r + 9;
    c.fillStyle = 'rgba(10,5,30,.78)';
    rr(c, x - 3, y - 3, w + 6, 23, 11);
    c.fill();
    if (G.predB > 0) { // いま はなすと ここまで たまりそう
      c.save();
      c.globalAlpha = 0.6 + 0.3 * Math.sin(t * 10);
      c.fillStyle = '#ffd0d8';
      rr(c, x, y, Math.max(8, w * Math.min(1, (b.hp + G.predB) / b.max)), 17, 8);
      c.fill();
      c.restore();
    }
    const old = G.mode === 'play' ? Math.min(b.hp, b.lag || 0) : b.hp;
    if (b.hp > old) { c.fillStyle = '#fff3d6'; rr(c, x, y, Math.max(8, w * b.hp / b.max), 17, 8); c.fill(); }
    c.fillStyle = b.rage && Math.floor(t * 6) % 2 ? '#ffb03d' : '#ff5f78';
    if (old > 0) { rr(c, x, y, Math.max(8, w * old / b.max), 17, 8); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.7)';
    c.fillRect(b.x - 0.7, y - 1, 1.4, 19); // ここをこえると 本気
    if (b.hit > 0) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; rr(c, x - 2, y - 2, w + 4, 21, 10); c.stroke(); } // ひびいた時に 光る
    if (nearWin()) txt(c, 'あと 1発!', b.x, y + 9, 15 + Math.sin(t * 9), '#ffe36b', '#5a1030', 'center', 4); // うまくいけば つぎの1発で 出る
    else if (b.masks > 0 && G.mode === 'play') txt(c, 'マスク あと ' + b.masks + 'まい', b.x, y + 9, 13, '#fff', '#2a3a7a', 'center', 3.5); // マスクが ある間は ムズムズが たまらないので、なぜ ふえないのかを ここに 書く
    else if (rookie() || b.t < 5) txt(c, 'ボスのムズムズ', b.x, y + 9, 13, '#fff', '#5a1030', 'center', 3.5); // 左上にも 同じ文字が あるので、なれた人には はじめだけ
  }
  // ボスの大くしゃみの あいだ、おにぎりが いる高さ（さけび声の 3行より 下、背の低い画面で いちばん下に出る「ハモった!!」の 1行より 上）
  const downY = b => Math.min(Math.max(b.y + b.r + 238, H * 0.68), H - 70 - p.r * 0.86);
  // ボスの大くしゃみ
  function updateDown(dt) {
    const b = G.boss;
    G.down += dt;
    if (!b) { G.mode = 'play'; return; }
    b.hit = Math.max(0, b.hit - dt); // とどめの1発の「ふるえ」と 白い ふちを、のこしたままに しない
    const lines = [[0.05, 'は…', 26], [0.85, 'はっ…', 34], [1.7, 'はぁ…っ', 44]];
    if (G.downStep < 3 && G.down > lines[G.downStep][0]) {
      const L = lines[G.downStep++];
      float(L[1], b.x, b.y - b.r * 1.42 * (1 + 0.35 * clamp(G.down / BOOM, 0, 1)) - L[2] * 0.6, L[2], '#ffffff', { rot: 0, life: 0.8, vy: -8 }); // life は 0.8 より みじかくしない（「小さい声」あつかいに なり、ほかの文字が あると 出なくなる）。ふくらんでいく ボスの 王冠や フタに かからない高さ
      Snd.fx('zone');
    }
    if (!b.boom) {
      b.down = clamp(G.down / BOOM, 0.01, 1);
      b.x += (W / 2 - b.x) * dt * 2;
      b.y += (Math.max(H * 0.33, 215) - b.y) * dt * 2; // 背の低い画面では、上の「はぁ…っ」が ボスの顔に かからない高さまで さげる
      // ちかくで くしゃみした おにぎりが、ボス・タップの輪・案内の文字に かぶらないように、下へ さがって 見まもる
      p.tx += (W / 2 - p.tx) * Math.min(1, dt * 3);
      p.ty += (downY(b) - p.ty) * Math.min(1, dt * 3);
      const q = clamp(G.down / BOOM, 0, 1);
      G.shake = Math.max(G.shake, q * 4);
      G.beatT -= dt;
      if (G.beatT <= 0 && G.down < BOOM - 0.15) { // だんだん はやくなる「ドクン」。出る 直前だけ しんとする
        G.beatT = 0.42 - 0.3 * q;
        Snd.beat(q);
        punch(0.01 + 0.015 * q, b.x, b.y);
      }
      if (G.down > BOOM) {
        b.boom = true;
        b.boomAt = performance.now(); // ハモりの はんてい（syncTap）用
        see(b.id);
        Snd.big(b.B.atk);
        Snd.duck(0.05, 1.3);
        G.flash = 1;
        G.slow = 0.35; // いちばんの見せ場なので 一瞬 スローにする
        G.shake = 26;
        punch(0.12, b.x, b.y);
        achoo([$('bPause'), $('bMute')], 0.12);
        for (let i = 0; i < 4; i++) wave(b.x, b.y, 220 + i * 160, i % 2 ? '#ffe36b' : '#ffffff', true);
        burst(b.x, b.y, 80, '#ffe36b', 620, 6);
        burst(b.x, b.y, 60, '#ffffff', 480, 5);
        const say = b.B.say, cut = say.indexOf('クショ'), half = cut > 0 ? cut : Math.ceil(say.length / 2); // 「ハァァッ／クショォン!!」のように、声の 切れめで 2行に分ける
        float(say.slice(0, half), W / 2, b.y + b.r + 46, 42, '#ffe36b', { rot: -0.06, life: 2.3, vy: -4 });
        float(say.slice(half), W / 2, b.y + b.r + 101, 60, '#ffe36b', { rot: -0.06, life: 2.3, vy: -4 });
        float('「' + b.B.after + '」', W / 2, b.y + b.r + 156, 23, '#ffffff', { rot: 0, life: 2.5, vy: -4 });
        const kind = { suck: 'bub', pepper: 'grain', mask: 'mask', burr: 'kuri', yawn: 'star', all: 'star' }[b.B.atk];
        for (let i = 0; i < 54; i++) {
          const a = rnd(0, TAU), v = rnd(120, 520);
          G.conf.push({ kind, x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, rot: rnd(0, TAU), vr: rnd(-6, 6), s: rnd(7, 15), t: rnd(2, 3.2) });
        }
        buzz([80, 40, 160]);
        for (let i = 0; i < 3; i++) spawnRice(b.x + (i - 1) * 40, b.y, (42 + misLv() * 12) / 3, 380 + i * 130); // 1万年ぶんの 米が ふき出す
        for (const r of G.rice) r.t = Math.max(r.t, 6); // おちていた米も いっしょに 吸いこむ
        for (const s of G.stars) {
          const d = Math.max(20, Math.hypot(s.x - b.x, s.y - b.y));
          s.state = 'out';
          s.t = 1.4;
          s.vx = (s.x - b.x) / d * 480;
          s.vy = (s.y - b.y) / d * 480;
        }
      }
    } else {
      const q = G.down - BOOM, e = 1 - Math.pow(1 - clamp(q / 0.9, 0, 1), 2);
      b.down = Math.max(0.01, 1 - q * 4); // ふくらんだ体が、しゅーっと もとの大きさに しぼむ
      b.happy = q > 1.3; // 出しきって、すっきりした顔
      p.rot = TAU * 2 * e; // 吹きとばされて くるくる 2回まわり、
      p.happy = 0.2; // でも うれしそう
      p.tx = W / 2 + Math.sin(q * 7) * 80 * (1 - e);
      p.ty += (downY(b) + 22 * Math.sin(Math.PI * clamp(q / 0.9, 0, 1)) - p.ty) * Math.min(1, dt * 6); // ボスの さけび声の 下で、すこし おされてから ふんばって、
      if (q > 0.7 && !b.feast) { b.feast = true; Snd.fx('vac'); } // ふってきた米を ぜんぶ 吸いこむ
      if (q > 2.2 && !b.gulp) { // 吸いのこしも まとめて 食べて「ごっくん!」
        b.gulp = true;
        const rest = G.rice.reduce((a, r) => a + r.v, 0);
        G.rice = [];
        if (rest > 0) addRice(rest);
        floatLow('ごっくん! 米 +' + (b.ate || 0), 34, 27, '#ffe36b', { rot: 0, life: 1.1, vy: -5 });
        burst(p.x, p.y, 20, '#ffffff', 210, 3.4);
        wave(p.x, p.y, 120, '#ffe36b', true);
        punch(0.05, p.x, p.y);
        Snd.fx('gulp');
        buzz(40);
      }
      if (q > 3.1) {
        p.rot = 0;
        G.boss = null;
        stageClear();
      }
    }
  }

  // ===== 進行 =====
  function clearField() {
    ['stars', 'rice', 'foes', 'pep', 'parts', 'waves', 'floats', 'chains', 'links', 'conf', 'later', 'hops'].forEach(k => { G[k] = []; });
    G.ready = G.tipNow = G.slip = G.home = G.demoOK = G.sui = G.away = false;
    G.suiT = 9;
    G.demoW = 0;
    G.tipH = null;
    G.tipA = G.tipOff = G.coachA = G.coachB = G.capT = G.predB = 0;
    G.coachT = 1e9;
    G.tipLow = G.tipTop = 0;
    G.cap = '';
    G.lift = 1;
    G.predM = false;
    G.boss = G.nose = G.gim = G.tour = null;
    G.tourT = 16;
    G.sync = 0;
    G.wind = G.windT = G.met = 0;
    G.web = null;
    G.live = G.mis = G.cut = G.peek = G.glow = null;
    G.prac = G.peeked = G.peekHit = G.allied = false; // allied：この挑戦で もう 前のボスが 恩返しに 来たか
    G.ally = G.hud = null; // hud：左上の 表示に くしゃみが うつっている とちゅうか
    G.pracT = 0;
    G.lastSn = G.lastW = G.moraiT = G.call = G.hurry = G.rankT = 0;
    G.far = null;
    G.demoTap = false;
    G.farCd = G.zoom = G.hz = G.vac = G.vacN = G.eatSum = G.eatP = 0;
    G.shake = G.flash = G.slow = G.fever = G.dark = G.warp = 0;
    Snd.mood(0);
    Snd.heat(0);
    Snd.duck(1);
    G.signOn = false;
    G.signA = 0; // 「目標」の帯を しまっている 度合い（0：出している 1：しまっている）
    G.care = 0; // 近くの星が「おだいじに」と 言うまでの のこり秒（0 は 予定なし）
    G.careT = -99; // さいごに 言った時
    G.idleT = 0; // なにも さわっていない 秒数。5秒で おにぎりが いねむりを はじめる
    G.wow = 0; // おにぎりが でかくなって、星が びっくりしている のこり秒
    G.loom = G.loomT = 0; // 近づくボスの「ずび…」：左上の顔が ふくらんでいる のこり秒と、つぎに 鳴るまでの 秒数
    Object.assign(p, { grow: 0, doze: 0, mask: 0, m: 0, lim: 0, hold: false, snz: 0, sad: 0, happy: 0, inv: 0, rot: 0, zoned: false });
    Snd.inhale(-1);
  }
  function newRun(kind, from) {
    G.kind = kind;
    G.perks = {};
    G.total = 0;
    G.rank = 0;
    G.best = 0;
    G.lv = 0;
    G.newSeen = 0;
    G.playT = 0;
    G.recd = false; // この遊びで もう 記録を こえたか
    resetStats();
    G.pol = 0;
    G.fail = (kind === 'story' || kind === 'ura') && G.lostAt === (kind === 'ura' ? 'u' : 's') + (from || 0) ? G.lostN : 0; // 負けて タイトルへ もどった人が、おなじ銀河へ また 来た時は、おうえんと 手だすけを つづける
    if (!G.fail) G.prev = null; // おなじ銀河へ また 来た時は、「まえより +◯%」も つづける
    const gift = (kind === 'ura' ? 4 : 0) + (from || 0);
    if (gift > 0) { // つづきから・裏銀河は ランダムな具を もらって始める
      const ks = Object.keys(PERKS);
      for (let i = 0; i < gift; i++) { const k = ks[Math.floor(Math.random() * ks.length)]; G.perks[k] = lvOf(k) + 1; }
    }
    startStage(from || 0);
    if (G.fail > 0) toast('おうえん +' + 8 * Math.min(3, G.fail) + '秒', '時間が ふえたよ');
    if (gift > 0) toast('おみやげの 具つきで スタート!', Object.keys(G.perks).map(k => PERKS[k].name + (G.perks[k] > 1 ? '×' + G.perks[k] : '')).join('・')); // 頭に 乗っている具が 何なのか 分かるように
  }
  function resetStats() {
    G.edges = G.huds = G.helps = G.cares = G.alls = G.moraiN = G.best = G.miss = G.misses = G.bmiss = G.weak = G.tapRun = G.sneezes = G.perfs = G.sads = G.hurts = G.bowls = G.fevers = G.taps = G.tunnels = G.streak = G.topStreak = G.odai = G.rides = G.fars = G.ebosses = G.hamos = G.tours = G.vacs = G.stops = 0;
    G.learn = G.chRec = false; // chRec：この回で 最大れんさの 記録を こえたか
    G.tally = {};
    G.za = null;
    G.newBad = [];
    G.newSkin = [];
    G.newFrn = []; // この回で なかよくなった星
    G.toast = [];
  }
  function startStage(i) {
    clearField();
    G.fest = G.types = null;
    G.half = false;
    G.si = i;
    G.had = isStory() ? medal(stKey()) : 0;
    G.bowlT = 9;
    const st = G.kind === 'endless' ? ENDLESS : G.kind === 'one' ? ONESHOT : course()[i];
    G.one = G.kind === 'one' ? { round: 0, score: 0, log: [], st: 'aim', t: 0 } : null;
    setStageBg(st);
    if (G.kind === 'endless' && !Save.d.stage && !Save.d.cleared) G.types = EASY; // 本編より 先に ここへ 来た人には、レベル1は わかりやすい星だけにする
    G.got = 0;
    G.goal = st.goal;
    G.time = st.time + 10 * lvOf('okaka') + 8 * Math.min(3, G.fail);
    G.t0 = G.playT;
    G.shield = lvOf('nori');
    G.t = 0;
    G.helloT = -9; // さいごに「はじめまして!」を 出した時
    G.tapT = -9; // ちょん押しで さいごに 小さな くしゃみを 出した時
    G.spawnT = 0;
    G.foeT = {};
    G.overT = 0;
    G.lastSec = 99;
    G.miss = G.weak = G.tapRun = 0; // まえの銀河での 空ぶりや ちょん押しの 回数で、始まってすぐ ヒントを 出さない
    p.x = p.tx = W / 2;
    p.y = H + 60;
    p.ty = H * 0.62;
    p.r = 21;
    G.mode = 'play'; // 星を置く前に切りかえる（タイトルのままだと 星の動ける範囲が せまい）
    G.prac = first() && rookie() && !Save.d.tip.prac;
    if (G.prac) G.taught = 0; // 先に はてなし銀河で 遊んだ人や、練習の とちゅうで やめた人にも、はじめの 手順から 見せる（前の「できた」が のこると、何もしないうちに 練習が 終わってしまう）
    else if (Save.d.stage > 0 || Save.d.cleared) G.taught = 3; // 第1銀河を クリアした人が、ページを ひらきなおして また 第1銀河で 遊ぶ時は、「画面を おさえて…」からの せつめいを くりかえさない
    if (!G.one && !G.prac) getReady(0); // 銀河の 名前や しかけを 読んでから、自分の タイミングで はじめられる
    if (G.one) oneRound();
    else for (let k = 0; k < (G.prac ? PRAC_N : st.n); k++) spawnStar(true);
    if (first()) { // さいしょの1発は 気もちよく：まわりに 星を ならべておく
      G.stars.slice(0, 8).forEach((s, k) => {
        const a = k / 8 * TAU + 0.3, q = k % 2 ? 128 : 88;
        s.x = clamp(W / 2 + Math.cos(a) * q, 26, W - 26);
        s.y = clamp(H * 0.62 + Math.sin(a) * q, TOP + 30, H - BOT - 26);
      });
    }
    for (const s of G.stars) if (frnLv(s.id)) s.joy = rnd(1.2, 2.2); // はなともは、おにぎりが 来ると はねて むかえる
    show(null);
    setGim(G.one ||(st.late && !Save.d.cleared) ? null : st.gim); // late：5つの銀河を クリアするまでは、しかけを 出さない（ほかに おぼえることが 多い銀河）
    if (!G.one) { intro(); if (feat('mis')) newMis(true); }
    banner(G.daily ? 'きょうの星空' : st.name, G.daily ? 'きょうは みんな おなじ星空。くしゃみは 3回' : G.prac ? 'まずは れんしゅう。時間は へらないよ' : isStory() && Save.d.tm[stKey()] && G.had < 3 ? wish(stKey()) : st.sub, 2.4); // クリアずみの 銀河では、まだ取っていない ★の 取りかたを 言う
    Snd.music(true, G.kind === 'endless' ? 5 : G.kind === 'ura' ? 6 : G.one ? 3 : i);
    warpIn();
  }
  function goalReached() {
    endPrac();
    G.ready = G.slip = false;
    Snd.fx('goal');
    if (G.kind === 'endless' && G.lv % 3 !== 2) levelUp();
    else startBoss();
  }
  function levelUp() { // はてなし銀河の つぎのレベルへ
      G.lv++;
      const sec = Math.round(G.playT - G.t0), boss = G.lv % 3 === 2;
      if (G.lv + 1 > Save.d.elv) { Save.d.elv = G.lv + 1; Save.write(); }
      if (G.lv >= 6) award('elv7');
      // ぎりぎりで とっぱした人が、つぎのレベルで すぐ 終わらないように、はじまりの秒数に 下の はしを つける（レベルが 上がるほど みじかい。ボスに 勝った あとは すこし 長い）
      const next = Math.max(G.time + 10, Math.max(16, 30 - G.lv * 1.5) + (G.lv % 3 === 0 ? 6 : 0));
      openPick('銀河レベル ' + (G.lv + 1), 'レベル' + G.lv + 'を ' + sec + '秒で とっぱ!\nつぎ：米 ' + endGoal(G.lv) + 'つぶ' + (boss ? ' ＋ ボス' : '') + ' ／ のこり ' + Math.ceil(next) + '秒' + badgeLine(), () => {
        p.rot = 0;
        p.tx = W / 2;
        p.ty = H * 0.62;
        G.got = 0;
        G.goal = endGoal(G.lv);
        G.t0 = G.playT;
        G.shield = lvOf('nori');
        G.time = next + (G.lastPick === 'okaka' ? 10 : 0);
        G.lastSn = G.overT = 0;
        G.miss = G.weak = G.tapRun = 0; // startStage と おなじ
        G.vac = G.vacN = G.eatSum = G.care = 0; // まえのレベルの 大すいこみ・ボスの米の数・「おだいじに」の 予定を もちこさない
        G.hud = null; // 左上の 表示の くしゃみも、とちゅうなら やめる
        G.lastSec = 99;
        G.mode = 'play';
        getReady(0);
        setFest();
        Snd.music(true, (5 + G.lv) % 7);
        show(null);
        warpIn();
        intro();
        if (!G.mis && feat('mis')) newMis(true);
        else if (G.mis && !G.mis.done && G.mis.id && !(typesNow()[G.mis.id] >= 2)) newMis(false); // まえの おまつりの星（しゃちょう星など）の お題は、おまつりが かわると ほとんど 出会えず、ずっと おわらないので、べつの お題に かえる
        if (G.lv >= (Save.d.stage || Save.d.cleared ? 2 : 3)) setGim(['wind', 'meteor', 'nose', 'clock'][(G.lv - 2) % 4]); // レベルごとに しかけが かわる
        banner(G.fest.name, G.lv === 1 ? 'レベル2：すずめも 来るぞ' : G.lv === 2 ? 'レベル3：いがぐりと、さいごに ボスも 来るぞ' : boss ? 'レベル' + (G.lv + 1) + '：さいごに ボスが 来るぞ' : G.lv === 4 ? 'レベル5：ブラックごまも 来るぞ' : G.fest.sub, 2);
      });
  }
  // はてなし銀河の おまつり：レベル2から、1しゅるいの星が どっと ふえる
  function setFest() {
    const L = FESTS.filter(f => f !== G.fest), F = L[Math.floor(Math.random() * L.length)];
    G.fest = F;
    G.types = Object.assign({}, G.st.types, { [F.id]: F.w });
    for (const s of G.stars) { // いまいる星の 半分も いれかえる
      if (s.state !== 'idle' || s.tour || s.fall || Math.random() < 0.5) continue;
      s.id = F.id;
      s.T = TYPES[F.id];
      s.r = s.T.r;
      s.mask = s.T.special === 'mask';
      s.sleep = 0;
      s.age = 0;
    }
  }
  function stageClear() {
    Snd.heat(0); // ボスを たおした連鎖は とちゅうで おわるので、曲の もりあがりも ここで もどす
    if (G.kind === 'endless') {
      G.ebosses++;
      for (const c of G.chains) { // ボスを たおした連鎖も 記録に入れる（本編と おなじ）
        keepZa(c);
        if (chainRec(c.n)) G.chRec = true;
        G.best = Math.max(G.best, c.n);
        Save.d.chain = Math.max(Save.d.chain, c.n);
        chainBadges(c.n);
      }
      Save.write();
      G.chains = []; // 吹きとばされた星の 連鎖が のこらないように
      G.later = [];
      G.far = G.live = null;
      award('eboss');
      G.hurry = 0;
      Snd.mood(0);
      levelUp();
      return;
    }
    // ボスを たおした連鎖も 記録に入れる
    for (const c of G.chains) {
      if (c.ally) continue;
      keepZa(c);
      if (chainRec(c.n)) G.chRec = true; // 記録を 書きかえる前に くらべる（結果画面の「新記録!」が、ボスを たおした連鎖でも 出るように）
      G.best = Math.max(G.best, c.n);
      Save.d.chain = Math.max(Save.d.chain, c.n);
      Save.d.sc[stKey()] = Math.max(Save.d.sc[stKey()] || 0, c.n);
      chainBadges(c.n);
    }
    Save.write();
    const fast = Math.max(0, Math.floor(G.time)); // のこした秒数が そのまま 米になる
    if (fast) addRice(fast);
    // ボスまでの秒数と、銀河ごとの 最短記録
    const key = stKey(), old = Save.d.tm[key], had = G.had; // れんさの記録は 遊びの とちゅうで 書きかわるので、★は 銀河に 入った時の数と くらべる
    const a = Math.round(G.bossAt - G.t0), b = Math.round(G.playT - G.bossAt);
    const sum = G.half ? HALF_T : a + b, best = !old || sum < old; // 米が たまった所から やり直した回は、秒数の 記録にも ★にも 数えない（「クリアした」ことだけ のこす）
    if (best) { Save.d.tm[key] = sum; Save.write(); }
    const now = medal(key);
    if (medalAll() >= 12) award('star12');
    G.fail = 0;
    G.lostAt = '';
    if (G.si >= course().length - 1) {
      const ura = G.kind === 'ura', first = ura ? !Save.d.ura : !Save.d.cleared;
      Save.d[ura ? 'ura' : 'cleared'] = true;
      Save.write();
      award(ura ? 'ura' : 'clear');
      startEnding();
      if (first) toast(ura ? 'きせかえ「銀河むすび」' : '裏銀河が ひらいた!', ura ? '図鑑の「きせかえ」で 着られるよ' : 'タイトルの「銀河ちず」から いけるよ');
      return;
    }
    if (G.kind === 'ura' && G.si + 1 > Save.d.us) { Save.d.us = G.si + 1; Save.write(); }
    if (G.kind === 'story' && G.si + 1 > Save.d.stage) { Save.d.stage = G.si + 1; Save.write(); }
    const pal = friendLine(), got = (pal ? '\n' + pal : '') + badgeLine();
    const stars = now < 3 ? wish(key, G.half) : '★が ぜんぶ そろった!', big = RANKS[rankOf(G.total)][1] + '級';
    openPick(G.st.name + ' スッキリ!', (!old // はじめてのクリアは、できたことを 先に みじかく
      ? (G.half ? big + 'に 育った! ' + (a + b) + '秒で クリア（米' + RETRY * 100 + '%から）' : big + 'おにぎりに 育った! ' + (a + b) + '秒で クリア') + '\n' + stars
      : stars + (now > had ? '（★ ふえた!）' : '') + '\n' + (a + b) + '秒で クリア' + (G.half ? '（米' + RETRY * 100 + '%から）' : best ? ' 自己ベスト!' : '（ベスト ' + old + '秒）') + (fast ? '\nはやさの ごほうび 米 +' + fast : '')) + got, () => startStage(G.si + 1), 'つぎは「' + course()[G.si + 1].name + '」。具を 1つ えらぼう');
    clearDeco(now);
  }
  // クリア画面の ★と、つぎの銀河までの 道のり
  function clearDeco(n) {
    const R = $('pkR'), s = document.createElement('div'), r = document.createElement('div');
    s.className = 'stars';
    r.className = 'route';
    for (let i = 0; i < 3; i++) {
      const b = document.createElement('b');
      b.textContent = '★';
      if (i < n) {
        b.className = 'on';
        b.style.animationDelay = 0.25 + i * 0.3 + 's';
        setTimeout(() => { if (G.mode === 'pick') Snd.fx('star'); }, 400 + i * 300);
      }
      s.append(b);
    }
    course().forEach((st, i) => {
      const e = document.createElement('i');
      e.style.background = 'linear-gradient(' + st.bg[2] + ',' + st.bg[1] + ')';
      e.className = i <= G.si ? 'done' : i === G.si + 1 ? 'next' : '';
      e.textContent = i <= G.si ? '✓' : i + 1;
      r.append(e);
    });
    // スッキリした ボスの顔を となりに 出す
    const col = document.createElement('div'), v = document.createElement('canvas');
    col.className = 'medal';
    col.append(s, r);
    v.width = v.height = 168;
    drawBoss(v.getContext('2d'), { B: BOSSES[G.st.boss], x: 84, y: 92, r: 48, hp: 0, max: 1, hit: 0, down: 0, boom: false, happy: true, tele: 0, masks: 0 }, 1);
    R.append(v, col);
  }
  // まだ取っていない ★の 取りかた
  // half：米が たまった所から やり直した回か。この回の秒数は ★に 数えないので、「50秒で クリア」の すぐ下で「75秒いない」と 食いちがって 見えないように「米0から」と 書く
  function wish(k, half) {
    const P = PARS[k], w = [];
    if (!(Save.d.tm[k] <= P[0])) w.push((half ? '米0から ' : '') + P[0] + '秒いない');
    if ((Save.d.sc[k] || 0) < P[1]) w.push(P[1] + 'れんさ');
    return '次の★：' + w.join('・');
  }
  // ===== 銀河ちず =====
  function openMap() {
    clearField();
    G.mode = 'zukan';
    const L = $('mpL');
    L.textContent = '';
    const row = (k, name, open, ura, f) => {
      const b = document.createElement('button'), i = document.createElement('i'), d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span'), m = document.createElement('em');
      const st = ura ? URA[+k[1]] : STAGES[+k[1]], t = Save.d.tm[k], v = medal(k);
      i.style.background = open ? 'linear-gradient(' + st.bg[2] + ',' + st.bg[1] + ')' : '#5a5070';
      i.textContent = open ? (ura ? '裏' : '') + (+k[1] + 1) : '？';
      n.textContent = open ? name : '？？？';
      s.textContent = !open ? 'まえの銀河を クリアすると いける' : !t ? 'クリアで ★1つ' : (t >= HALF_T ? 'クリアずみ・' : 'ベスト ' + t + '秒・') +(Save.d.sc[k] || 0) + 'れんさ' + (v < 3 ? '　' + wish(k) : '');
      m.textContent = open ? starTxt(v) : '';
      d.append(n, s);
      b.append(i, d, m);
      if (!open) b.className = 'lock';
      b.addEventListener('click', () => {
        Snd.init();
        Snd.fx('ui');
        if (open) f();
      });
      L.append(b);
    };
    STAGES.forEach((st, i) => row('s' + i, st.name, i === 0 || i <= Save.d.stage || Save.d.cleared, false, () => newRun('story', i)));
    if (Save.d.cleared) URA.forEach((st, i) => row('u' + i, st.name, i === 0 || i <= Save.d.us || Save.d.ura, true, () => newRun('ura', i)));
    else {
      const e = document.createElement('p');
      e.textContent = '5つの銀河を クリアすると、この先に…？';
      L.append(e);
    }
    $('mpN').textContent = '★ ' + medalAll() + ' / ' + (Save.d.cleared ? 24 : 15);
    show('map');
    L.scrollTop = 0;
  }
  function openPick(title, sub, next, lead) {
    G.mode = 'pick';
    p.hold = false;
    p.m = 0;
    dropPred();
    Snd.inhale(-1);
    $('pkR').textContent = '';
    $('pkT').textContent = title;
    $('pkS').textContent = sub;
    $('pkM').textContent = lead || 'おにぎりに 入れる具を 1つ えらぼう';
    const L = $('pkL');
    L.textContent = '';
    const ks = Object.keys(PERKS).filter(k => k !== 'tarako' || zone() > 0.6).sort(() => Math.random() - 0.5).slice(0, 3); // みどりが もう いちばん長い時は、えらんでも 何も かわらない たらこを 出さない
    let done = false;
    const openAt = performance.now();
    ks.forEach(k => {
      const P = PERKS[k], b = document.createElement('button'), i = document.createElement('canvas'), d = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span');
      i.width = i.height = 144;
      drawPerk(i.getContext('2d'), k, 72, 72, 58);
      n.textContent = P.name + (lvOf(k) ? '（' + (lvOf(k) + 1) + 'こめ）' : '');
      s.textContent = P.desc;
      d.append(n, s);
      // この具で くみあわせが完成するなら 知らせる
      const made = lvOf(k) ? [] : Object.keys(COMBOS).filter(id => COMBOS[id].need.includes(k) && COMBOS[id].need.every(q => q === k || lvOf(q) > 0));
      made.forEach(id => {
        const e = document.createElement('span'), m = document.createElement('em');
        m.textContent = '★' + COMBOS[id].name + ' 完成! ' + COMBOS[id].desc;
        e.append(m);
        d.append(e);
      });
      b.append(i, d);
      b.addEventListener('click', () => {
        if (done || performance.now() - openAt < 550) return; // 遊んでいた指の うっかり押しをふせぐ
        done = true;
        G.perks[k] = lvOf(k) + 1;
        G.lastPick = k;
        Snd.fx('rank');
        next();
        made.forEach(id => toast('★ ' + COMBOS[id].name, COMBOS[id].desc));
        if (made.length) { made.forEach(id => { Save.d.cmb[id] = 1; }); Save.write(); award('combo'); }
      });
      L.append(b);
    });
    show('pick');
  }
  // いっぱつ勝負の えらび画面
  function openOne() {
    clearField();
    G.mode = 'zukan';
    const today = Save.d.day.k === dayKey() ? Save.d.day.s : 0, d = new Date();
    $('pkR').textContent = '';
    $('pkT').textContent = 'いっぱつ勝負';
    $('pkS').textContent = 'くしゃみは 3回だけ。合計の れんさ数で勝負';
    $('pkM').textContent = 'どっちの星空で あそぶ？';
    const L = $('pkL');
    L.textContent = '';
    [['きょうの星空', (d.getMonth() + 1) + '月' + d.getDate() + '日の ならび。' + (today ? 'きょうの最高 ' + today + 'れんさ' : 'まだ 遊んでいない'), '#ffcf33', () => { G.daily = true; newRun('one', 0); }],
      ['でたらめな星空', '毎回 ならびが かわる。最高 ' + Save.d.one + 'れんさ', '#7fd4ff', () => { G.daily = false; newRun('one', 0); }],
      ['もどる', 'タイトルへ', '#b9b0c8', goTitle]].forEach(o => {
      const b = document.createElement('button'), i = document.createElement('i'), v = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span');
      i.style.background = o[2];
      n.textContent = o[0];
      s.textContent = o[1];
      v.append(n, s);
      b.append(i, v);
      b.addEventListener('click', () => { Snd.fx('ui'); o[3](); });
      L.append(b);
    });
    show('pick');
  }
  function finish(win) {
    G.mode = 'over';
    p.hold = false;
    p.m = 0;
    Snd.inhale(-1);
    Snd.fx(win ? 'goal' : 'over');
    Snd.music(false);
    const day = Save.d.day.k === dayKey() ? Save.d.day.s : 0;
    const rec = G.one ? G.one.score > (G.daily ? day : Save.d.one) : G.total > Save.d.best;
    if (G.one) {
      Save.d.one = Math.max(Save.d.one, G.one.score);
      if (G.daily) { Save.d.day = { k: dayKey(), s: Math.max(day, G.one.score) }; award('day'); }
    } else if (rec) Save.d.best = G.total;
    Save.write();
    const rk = RANKS[rankOf(G.total)][1];
    $('ovT').textContent = win ? G.kind === 'ura' ? '宇宙の はじまり スッキリ!' : '宇宙ぜんぶ スッキリ!' : G.one ? 'ごうけい ' + G.one.score + 'れんさ' : G.boss && !G.boss.masks && G.boss.hp >= G.boss.max * (1 - BOSS_CAP) ? 'おしい! あと 1発' : G.kind === 'endless' ? 'はなみず ストップ' : !G.boss && G.got >= G.goal * 0.85 ? 'おしい! あと すこし' : 'じかんぎれ…';
    // 記録まで あと すこしだった時は、いくつ たりなかったかを 見せる（もう1回 やりたくなるように）
    const top = G.one ? (G.daily ? day : Save.d.one) : G.kind === 'endless' ? Save.d.best : 0, lack = rec || !top ? 0 : top + 1 - (G.one ? G.one.score : G.total);
    const near = lack > 0 && lack <= Math.max(3, top * 0.25) ? 'あと ' + lack + (G.one ? 'れんさ' : 'つぶ') + 'で 新記録だった!' : '';
    const mins = Math.floor(G.playT / 60), secs = Math.floor(G.playT % 60);
    $('ovS').textContent = '';
    const rows = G.one ? [G.one.log.join(' ＋ ') + (rec ? ' 新記録!' : ''), (G.daily ? 'きょうの最高 ' + Save.d.day.s : '最高 ' + Save.d.one) + 'れんさ（満点 ' + ONE_N.reduce((a, b) => a + b, 0) + '）'] : [rk +'級おにぎり（' + G.total + 'つぶ）' + (rec ? ' 新記録!' : ''), 'さいだい ' + G.best + 'れんさ' + (win ? ' ／ ' + mins + '分' + secs + '秒' : G.chRec ? ' 新記録!' : '')];
    const up = RANKS[rankOf(G.total) + 1];
    if (!G.one && !win && !rec && up && G.total > 0 && up[0] - G.total <= Math.max(15, G.total * 0.15)) rows[0] = rk + '級（' + G.total + 'つぶ） ／ ' + up[1] + 'まで あと ' + (up[0] - G.total); // もう すこしで 1つ上の 大きさだった時だけ。1行に おさまるように「おにぎり」は はぶく
    if (!G.one && G.topStreak >= 2) rows[1] += ' ／ みどり ' + G.topStreak + 'れんぞく';
    if (!win && isStory()) rows.push(G.boss && G.boss.masks > 0 ? G.boss.B.name + ' マスク のこり ' + G.boss.masks + 'まい' : G.boss ? G.boss.B.name + ' あと ' + Math.ceil((1 - G.boss.hp / G.boss.max) * 100) + '%' : 'あと ' + Math.max(1, G.goal - G.got) + 'つぶで ボスだった');
    if (!win && isStory()) { // おなじ銀河の まえの挑戦と くらべて、のびた分を 見せる
      const k = stKey(), q = Math.round(100 * wayQ()), o = G.prev;
      if (o && o.k === k && q > o.q) rows[rows.length - 1] += ' ／ まえより +' + (q - o.q) + '%!';
      G.prev = { k, q: o && o.k === k ? Math.max(o.q, q) : q };
    }
    if (G.kind === 'endless') rows.push('レベル ' + (G.lv + 1) + 'まで（最高 レベル' + Math.max(Save.d.elv, G.lv + 1) + '）' + (G.ebosses ? ' ／ ボス ' + G.ebosses + '体' : ''));
    if (near) rows.unshift(near);
    if (!win && !G.one) rows.unshift('ヒント：' + hint()); // つぎに どうするかを いちばん上に
    if (win && G.kind === 'story' && !Save.d.ura) rows.push('「銀河ちず」から 裏銀河に いけるよ');
    if (win && isStory()) rows.push('あつめた★ ' + medalAll() + ' / 24');
    const ex = [];
    if (G.alls) ex.push('ぜんいん スッキリ ' + G.alls + '回');
    if (G.edges) ex.push('ぎりぎり ' + G.edges + '回');
    if (G.odai) ex.push('お題 ' + G.odai + 'こ');
    if (G.rides) ex.push('のりくしゃみ ' + G.rides + '回');
    if (G.tours) ex.push('団体さま ' + G.tours + '組');
    if (G.hamos) ex.push('ハモり ' + G.hamos + '回');
    if (G.stops && ex.length < 4) ex.push('ストップ ' + G.stops + '回');
    if (G.vacs && ex.length < 4) ex.push('大すいこみ ' + G.vacs + '回');
    if (G.cares && ex.length < 4) ex.push('おだいじに ' + G.cares + '回');
    if (G.newSeen && ex.length < 4) ex.push('図鑑 +' + G.newSeen);
    if (ex.length && !rookie() && rows.length < 5) rows.push(ex.slice(0, 2).join(' ／ ')); // 1行に おさめる。はじめての人の 結果には 出さない
    if (G.newSkin.length) rows.push('きせかえ「' + G.newSkin[G.newSkin.length - 1] + '」が ふえた（図鑑へ）');
    else if (G.newBad.length) rows.push('バッジ「' + G.newBad[0] + '」' + (G.newBad.length > 1 ? 'など ' + G.newBad.length + 'こ' : '') + ' ゲット');
    const pals = G.newFrn.length, pal = friendLine();
    if (pal && rows.length < 6) rows.push(pal);
    const nx = SKINS.find(K => !K.ura && K.need > badN());
    if (nx && !win && !rookie() && rows.length < 6 && nx.need - badN() <= 3) rows.push('つぎの きせかえまで バッジ あと' + (nx.need - badN()) + 'こ');
    $('ovW').textContent = '';
    const tag = document.createElement('b');
    tag.textContent = '銀河速報';
    G.newsT = news(win, pals);
    $('ovW').append(tag, G.newsT);
    $('ovG').hidden = win || !isStory();
    $('ovG').style.setProperty('--q', Math.round(clamp(wayQ(), 0.02, 1) * 100) + '%');
    $('ovN').textContent = nick() + ' おにぎり';
    rows.forEach((t, i) => {
      if (i) $('ovS').append(document.createElement('br'));
      if (!t.startsWith('ヒント')) { $('ovS').append(t); return; }
      const e = document.createElement('em'); // つぎに どうすればいいかは 目立たせる
      e.textContent = t;
      $('ovS').append(e);
    });
    $('bRetry').textContent = win ? 'さいしょから' : !isStory() ? 'もういちど' : 'この銀河を もういちど';
    G.won = win;
    if (!win && isStory()) { G.lostAt = stKey(); G.lostN = G.fail + 1; }
    // くしゃみした星の 集合写真（多い順に5しゅるい）
    G.card = {
      st: win ? course()[course().length - 1] : G.st, // 背景に つかう 銀河。エンディングで 空が 第1銀河に かわっているので、クリアした 銀河に もどす
      crew: Object.keys(G.tally).sort((a, b) => G.tally[b] - G.tally[a]).slice(0, 5),
      good: win || rec, rec, t: 0, snz: 0, num: G.one ? G.one.score : G.total, unit: G.one ? 'れんさ' : 'つぶ',
      stamp: G.one ? (G.one.score >= 50 ? '神わざ' : G.one.score >= 30 ? 'おみごと' : 'いっぱつ') : rk + '級',
      head: G.daily ? dayKey().slice(5).replace('-', '月') + '日の星空' : G.kind === 'endless' ? 'はてなし銀河 レベル' + (G.lv + 1) : G.one ? 'いっぱつ勝負' : (G.kind === 'ura' ? '裏' : '') + '第' + (G.si + 1) + '銀河 ' + (win ? 'クリア!' : 'まで')
    };
    $('bZa').hidden = !G.za;
    setView(0);
    show('over');
  }
  // 結果カードの 表（きろく）と 裏（くしゃみ座）
  function setView(v) {
    const K = G.card, b = $('bZa');
    if (!K) return;
    K.view = v && G.za ? 1 : 0;
    K.zt = K.zi = 0;
    K.zq = false;
    if (K.view && !K.P) K.P = fitZa(G.za, 32, 52, 236, 134);
    b.textContent = '';
    b.append(K.view ? 'きろく' : '星座で', document.createElement('br'), K.view ? 'へ' : '見る');
  }
  const zaDur = () => 1 + Math.min(3, G.za.m.length * 0.13);
  function drawCardZa(c, K, dt, t) {
    const m = K.P, dur = zaDur(), len = Math.max(0.1, m[m.length - 1].t);
    K.zt += dt;
    if (K.zt > dur + 3.5) { K.zt = K.zi = 0; K.zq = true; } // 2回目からは 音なしで くりかえす
    const now = clamp((K.zt - 0.3) / dur, -0.01, 1) * len + Math.max(0, K.zt - 0.3 - dur) * len / dur;
    while (K.zi < m.length && m[K.zi].t <= now) {
      const o = m[K.zi++];
      if (!K.zq) Snd.sneeze(o.k ? TYPES[o.k].pitch : 240, 0.25, K.zi, o.k ? voiceOf(o.k) : '');
    }
    drawZaReplay(c, m, now, 0.35 * len / dur, t, G.perks);
    txt(c, G.za.name, 150, 213, Math.min(24, 268 / G.za.name.length), '#ffe36b', '#4b1d5e');
    txt(c, G.za.n + 'れんさの くしゃみ座' + (G.zaRec ? '（これまでで 最大!）' : ''), 150, 242, 13.5, '#ffffff', '#3a1a4a');
  }
  // 結果カード。さわると おにぎりと星が くしゃみをする
  function drawCard(dt, t) {
    const K = G.card;
    if (!K) return;
    const c = $('ovC').getContext('2d'), col = K.st.bg;
    K.t += dt;
    K.snz = Math.max(0, K.snz - dt);
    c.clearRect(0, 0, 600, 540);
    c.save();
    c.scale(2, 2);
    const g = c.createLinearGradient(0, 0, 300, 270);
    g.addColorStop(0, col[0]);
    g.addColorStop(0.6, col[1]);
    g.addColorStop(1, col[2]);
    rr(c, 4, 4, 292, 262, 20);
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    if (!K.bg) { // その銀河の けしき（1回だけ かいて 使い回す）。星たちが この上に ならぶ
      const v = document.createElement('canvas'), x = v.getContext('2d');
      v.width = 600;
      v.height = 540;
      x.scale(1.5, 1.5);
      drawView(x, K.st.view, 400, 360, col);
      K.bg = v;
    }
    c.drawImage(K.bg, 0, 0, 300, 270);
    c.translate(150, 104); // うしろの 後光
    c.rotate(t * 0.15);
    c.fillStyle = K.good ? 'rgba(255,227,107,.2)' : 'rgba(255,255,255,.07)';
    c.beginPath();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 260, Math.sin(a) * 260); c.lineTo(Math.cos(a + 0.24) * 260, Math.sin(a + 0.24) * 260); }
    c.fill();
    c.restore();
    c.fillStyle = '#fff';
    for (let i = 0; i < 24; i++) {
      c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i * 1.7);
      c.beginPath(); c.arc(14 + spreadX(i) * 272, 14 + spreadY(i) * 242, 0.8 + i % 3 * 0.5, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    rr(c, 4, 4, 292, 262, 20);
    c.lineWidth = 4;
    c.strokeStyle = K.good ? '#ffe36b' : 'rgba(255,255,255,.8)';
    c.stroke();
    txt(c, K.head, 18, 24, 13, '#ffffff', 'rgba(40,10,60,.7)', 'left');
    if (K.view) { drawCardZa(c, K, dt, t); c.restore(); return; }
    // くしゃみした星が 順番に もういちど くしゃみする
    const n = K.crew.length;
    K.crew.forEach((id, i) => {
      const x = 150 + (i - (n - 1) / 2) * 54, q = (t * 1.1 - i * 0.34) % (n * 0.34 + 1.4), sn = K.snz > 0 || (q > 0 && q < 0.3);
      drawStar(c, { T: TYPES[id], x, y: 214 - (sn ? 5 : 0), r: 14, state: sn ? 'sneeze' : 'out', t: sn ? 0.2 : 1, t0: 1, age: 9, seed: i, sleep: 0, mask: false, left: 1 }, t);
      c.globalAlpha = 1;
      txt(c, '×' + G.tally[id], x, 243, 12, '#ffffff', '#3a1a4a');
    });
    const kr = Math.min(64, 46 + rankOf(G.total) * 1.5);
    drawOnigiri(c, { x: 150, y: 98 + Math.sin(t * 2.2) * 3, r: kr, m: 0, snz: K.snz, sad: K.good ? 0 : 1, happy: K.good ? 1 : 0, inv: 0, rot: K.good ? Math.sin(t * 3) * 0.06 : 0 }, t, G.perks);
    if (!G.one && K.t > 0.5) { // おなじ大きさの ものと せくらべ
      const id = rankOf(G.total), nm = '≒ ' + RANKS[id][1], z = Math.min(1, (K.t - 0.5) * 5);
      drawThing(c, id, 48, 112 + Math.sin(t * 2.2 + 1) * 2, 25 * z);
      if (z >= 1) txt(c, nm, 50, 150, Math.min(13, 84 / nm.length), '#ffffff', '#3a1a4a');
    }
    const k = 1 - Math.pow(1 - clamp(K.t / 1.1, 0, 1), 3);
    txt(c, Math.round(K.num * k) + K.unit, 150, 174, 27, '#ffe36b', '#4b1d5e');
    if (K.t > 1.1) { // ぺたんと はんこ
      const z = Math.max(1, 2.2 - (K.t - 1.1) * 8), w = Math.max(56, K.stamp.length * 15 + 16);
      c.save();
      c.translate(284 - w / 2, 48);
      c.rotate(0.16);
      c.scale(z, z);
      c.globalAlpha = clamp((K.t - 1.1) * 6, 0, 1);
      rr(c, -w / 2, -15, w, 30, 8);
      c.fillStyle = 'rgba(255,250,240,.94)';
      c.fill();
      c.lineWidth = 2.5;
      c.strokeStyle = '#e2354a';
      c.stroke();
      txt(c, K.stamp, 0, 1, 14, '#e2354a', null);
      if (K.rec) txt(c, '新記録!', 0, 27, 14, '#ffe36b', '#4b1d5e');
      c.restore();
    }
    c.restore();
  }
  // 結果カードを 1まいの画像にする（端末の中だけで作る。どこにも送らない）
  function openSave() {
    if (G.mode !== 'over' || !G.card) return;
    try {
      G.card.t = Math.max(G.card.t, 3); // 数字と はんこが 出そろった絵にする
      G.card.snz = 0;
      if (G.card.view) { G.card.zt = zaDur() + 1; G.card.zi = 999; } // 星座が ぜんぶ つながった絵にする
      drawCard(0, 1.3);
      const v = document.createElement('canvas');
      v.width = 660;
      v.height = 780;
      const c = v.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 780);
      g.addColorStop(0, '#1b1440');
      g.addColorStop(1, '#4a2a78');
      c.fillStyle = g;
      c.fillRect(0, 0, 660, 780);
      c.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(spreadX(i) * 660, spreadY(i) * 780, 1 + i % 3 * 0.6, 0, TAU); c.fill(); }
      txt(c, 'くしゃみ銀河おにぎり', 330, 50, 44, '#ffe36b', '#4b1d5e');
      c.drawImage($('ovC'), 30, 90, 600, 540);
      const fit = (s, y, size, col) => txt(c, s, 330, y, Math.min(size, 610 / s.length), col, '#3a1a4a');
      fit(nick() + ' おにぎり', 664, 32, '#ffffff');
      fit('速報：' + G.newsT, 716, 27, '#ffd0e4');
      if (!G.one) fit('さいだい ' + G.best + 'れんさ', 755, 23, '#ffe36b');
      const url = v.toDataURL('image/png');
      $('svI').src = url;
      $('svA').href = url;
      show('save');
    } catch (e) { $('bSave').textContent = 'できない'; }
  }
  // 負けた時の、いまの遊びかたに あわせた ひとこと
  function hint() {
    const s = Math.max(1, G.sneezes);
    if (G.sneezes === 0) return '画面を おさえて、みどりで はなそう';
    if (G.taps > s * 1.5) return HOLD_TIP;
    if (G.sads >= 3) return 'みどりに なったら すぐ はなそう';
    if (G.moved < 140) return 'おさえたまま 指を動かすと いどうできる';
    if (G.misses >= 3 && G.misses / s > 0.35) return '星が 輪の中に 入ってから はなそう';
    if (G.perfs / s < 0.3) return 'みどりで はなすと 遠くまで とどく';
    if (G.boss && G.boss.masks > 0) return 'マスクは みどりで はなすと とれる';
    if (G.boss && !G.stops && G.fail % 2 === 0) return 'ボスが 赤く光ったら ちかくで くしゃみ!';
    if (G.boss) return G.boss.B.tip || 'ボスの ちかくに 星を あつめて くしゃみ'; // 2回めに 負けた時などは、そのボスだけの コツを 言う
    if (G.hurts >= 3) return 'じゃまものは くしゃみで ふきとばせる';
    if (G.best < 6) return '星を 5つ以上 あつめてから はなそう';
    if (feat('ride') && !G.rides) return '連鎖の とちゅうで もう1回 くしゃみ!';
    return '星の出した米は おさえて すいこもう';
  }
  // 銀河速報：この1回で おきたことが ニュースになる
  function news(win, pals) {
    const n = id => G.tally[id] || 0, all = Object.keys(G.tally).reduce((a, k) => a + G.tally[k], 0), s = [];
    if (win) return G.kind === 'ura' ? '宇宙、2つめが できる。置き場所は 未定' : '宇宙の鼻、1万年ぶりに 通る';
    if (G.sneezes === 0) return 'おにぎり、なにもせずに 帰宅';
    if (G.fars) s.push('背景の どんぶり、じつは 惑星だった', 'どんぶり惑星「ずっと がまんしていた」');
    if (G.za && G.za.n >= 8) s.push('新星座「' + G.za.name + '」見つかる');
    if (G.chRec) s.push('おにぎり、' + G.best + 'れんさの 新記録。鼻は かゆいまま');
    if (G.alls) s.push('近所の星 ぜんいん、いちどに 鼻が 通る', 'ティッシュ、銀河じゅうで 売り切れ');
    if (G.tours) s.push('団体さま アンケート「鼻が 通った」100%', '宇宙バスツアー、くしゃみ つきで 人気');
    if (G.hamos) s.push('ボスと おにぎり、くしゃみが ハモる');
    if (G.helps) s.push('もと ボス、くしゃみで 恩返し「お礼は 鼻から」', 'スッキリした ボス、ひまなので 手つだいに 来る');
    if (G.huds) s.push('画面まで くしゃみ「故障では ありません」', 'のこり時間の 数字にも、鼻が あった');
    if (pals) s.push('おにぎり型の ピン、星の あいだで 流行', '星と おにぎり、鼻水を こえた 友情');
    if (G.cares >= 3) s.push('おにぎり、「おだいじに」を ' + G.cares + '回 もらう', '星たち「おだいじに」と 言いながら つぎは 自分');
    if (G.edges >= 3) s.push('おにぎり「がまんは 体に わるい」と 語る', 'くしゃみ、あと 0.1秒で のみこまれる ところだった');
    if (G.stops >= 2) s.push('ボス「しゃべっている とちゅうで くしゃみは 失礼」');
    if (G.fest) s.push('「' + G.fest.name + '」、鼻水の うちに 閉幕');
    if (G.best >= 20) s.push(G.best + 'れんさの くしゃみ、となりの銀河も 起きる');
    if (G.sads >= 4) s.push('おにぎり、くしゃみを ' + G.sads + '回 のみこむ');
    if (G.hurts >= 5) s.push('宇宙すずめ「きょうの米は 当たり」');
    if (n('shacho') >= 2) s.push('しゃちょう星、米 ' + n('shacho') * 28 + 'つぶを 経費で 落とす');
    if (n('oyaji') >= 5) s.push('おやじ星の「ちくしょう」' + n('oyaji') + '回に 苦情');
    if (n('robot') >= 5) s.push('ロボ星、鼻が ないことに 気づく');
    if (n('neko') >= 4) s.push('ねこ星、よばれていないのに 来る');
    if (n('ojou') >= 6) s.push('おじょう星「いまのは わたくしでは ありません」');
    if (n('obake') >= 4) s.push('おばけ星、くしゃみで 自分が おどろく');
    if (n('tissue') >= 3) s.push('ティッシュ星、のこり ' + Math.max(1, 140 - n('tissue') * 9) + '枚');
    if (G.fevers) s.push('あすの花粉は「とても 多い」でしょう');
    if (G.ebosses) s.push('とおりすがりの ボス、スッキリして 帰る');
    if (G.bowls >= 3) s.push('空とぶ お茶わん、おかわりを 認める');
    if (G.topStreak >= 5) s.push('はなす名人 あらわる「コツは みどり」');
    if (G.boss) s.push(G.boss.B.name + '「あと ちょっと だったのに…」');
    if (!s.length) s.push(all >= 10 ? '近所の星 ' + all + 'こ、そろって ハクション' : 'けさの銀河、しずかな朝を むかえる', 'おにぎり、きょうも 食べられず', '天気は 晴れ、ところにより くしゃみ');
    return s[Math.floor(Math.random() * s.length)];
  }
  // 遊びかたで決まる 二つ名
  function nick() {
    const s = Math.max(1, G.sneezes);
    if (G.sneezes === 0) return 'まだ くしゃみを知らない';
    if (G.sads >= 4) return 'ひっこみ思案な';
    if (G.best >= 24) return '宇宙に名をのこす';
    if (G.topStreak >= 6) return 'はなし時を 知りつくした';
    if (G.edges >= 5) return 'ぎりぎりを 生きる';
    if (G.rides >= 8) return '人の くしゃみに のっかる';
    if (G.odai >= 8) return 'たのまれると ことわれない';
    if (G.hamos >= 4) return 'ボスと 息が あいすぎる';
    if (G.tours >= 4) return '団体さまを あんないする';
    if (G.tunnels >= 8) return '鼻の穴に くわしい';
    if (s >= 4 && G.perfs / s >= 0.7) return '鼻が ききすぎる';
    if (G.best >= 15) return '銀河かぜの みなもと';
    if (G.cares >= 5) return 'みんなに 心配される';
    if (G.hurts >= 5) return 'すずめに モテモテの';
    if (G.fevers >= 2) return '花粉に あいされた';
    if (G.bowls >= 3) return 'おかわり じょうずな';
    if (G.taps >= 6) return 'せっかちな';
    if (s >= 25 && G.perfs / s < 0.2) return '小くしゃみ 連発の';
    if (G.best >= 8) return 'なかなか ムズムズする';
    return 'まだ 鼻が ねぼけている';
  }

  // ===== エンディング：スッキリした みなさん =====
  function startEnding() {
    clearField();
    G.mode = 'end';
    G.endT = 0;
    G.banner = null;
    p.x = p.tx = W / 2;
    setStageBg(STAGES[0]);
    G.crew = Object.keys(TYPES).map(id => ({ id, T: TYPES[id], done: false })).concat(Object.keys(BOSSES).filter(id => id !== 'moto' || G.kind === 'ura').map(id => ({ B: BOSSES[id], done: false })));
    show(null);
    $('bPause').hidden = true;
    Snd.music(true, 0);
  }
  const END_SKIP = 4; // エンディングを タップで とばせるように なるまでの 秒数（ボスを 連打していた 指で、見る前に とばさないように）
  const crewY = i => H + 50 + i * 70 - G.endT * 118;
  function updateEnd(dt) {
    G.endT += dt;
    G.crew.forEach((o, i) => {
      if (o.done || crewY(i) > H * 0.5) return;
      o.done = true;
      o.at = G.endT;
      const x = i % 2 ? W - 78 : 78, D = o.T || o.B;
      wave(x, H * 0.5, 62, D.col);
      burst(x, H * 0.5, 8, D.col, 150, 3);
      Snd.sneeze(o.T ? o.T.pitch : 120, o.T ? 0.35 : 0.8, i + 1, o.T ? voiceOf(o.id) : '');
    });
    if (crewY(G.crew.length) < -H * 0.35) finish(true);
  }
  function drawEnd(c, t) {
    G.crew.forEach((o, i) => {
      const y = crewY(i), side = i % 2, x = side ? W - 78 : 78, D = o.T || o.B;
      if (y > H + 60 || y < 70) return;
      const al = clamp((y - 75) / 60, 0, 1), k = clamp(1 - (y - H * 0.5) / 170, 0, 1), sn = o.done && G.endT - o.at < 0.45;
      if (o.T) {
        drawStar(c, { T: o.T, x, y, r: 21, state: sn ? 'sneeze' : o.done ? 'out' : k > 0 ? 'muzu' : 'idle', t: sn ? 0.2 : o.done ? al * 0.6 : 1 - k, t0: 1, age: 9, seed: i, sleep: 0, mask: false, left: 1 }, t);
      } else if (al > 0.3) drawBoss(c, { B: o.B, x, y, r: 25, hp: o.done ? 0 : k, max: 1, hit: 0, down: 0, boom: sn, happy: o.done && !sn, tele: 0, masks: 0 }, t);
      c.globalAlpha = al;
      const tx = side ? W - 128 : 128, say = o.done ? D.say : '…';
      txt(c, D.name, tx, y - 11, 18, '#ffe36b', '#4b1d5e', side ? 'right' : 'left');
      txt(c, '「' + say + '」', tx, y + 13, Math.min(15, 250 / (say.length + 2)), '#ffffff', '#4b1d5e', side ? 'right' : 'left');
      c.globalAlpha = 1;
    });
    const y = crewY(G.crew.length + 1);
    if (y < H + 40) {
      const q = Math.max(H * 0.44, y);
      drawOnigiri(c, { x: W / 2, y: q, r: 62, m: 0, snz: 0, sad: 0, happy: 1, inv: 0, rot: Math.sin(t * 2) * 0.08 }, t, G.perks);
      txt(c, G.kind === 'ura' ? '2つめの 宇宙が できたらしい' : 'こうして 宇宙は スッキリした', W / 2, q + 100, 22, '#ffffff', '#4b1d5e');
    }
    txt(c, 'スッキリした みなさん', W / 2, 44, 24, '#ffe36b', '#4b1d5e');
    if (G.endT > END_SKIP) txt(c, 'タップで けっかへ', W / 2, H - 22, 15, 'rgba(255,255,255,.85)', null);
  }

  function goTitle() {
    clearField();
    G.toast = [];
    G.mode = 'title';
    G.kind = 'story';
    G.one = null;
    G.lv = 0;
    G.got = 0;
    G.perks = {};
    G.banner = null;
    G.autoT = 1;
    setStageBg(STAGES[0]);
    G.fest = G.types = null;
    G.daily = false;
    G.card = null;
    G.streak = 0;
    const map = Save.d.cleared || Save.d.stage >= 1;
    $('bMap').hidden = !map;
    $('bZukan').hidden = !Object.keys(Save.d.seen).length; // 図鑑は、1つでも くしゃみを 聞くまで しまっておく（はじめての人には まだ 中身が なく、タイトルの ボタンも へらせる）
    $('modes').className = map ? 'row four' : 'row';
    const cont = Save.d.stage >= 1, bc = $('bCont'), sp = document.createElement('span');
    bc.hidden = !cont;
    $('go').className = cont ? 'row two' : 'row';
    sp.textContent = STAGES[Save.d.stage].name;
    bc.textContent = 'つづきから';
    bc.append(sp);
    const nb = badN();
    const md = medalAll();
    $('best').textContent = (md ? '★' + md + '　' : '') + (Save.d.best ? '最高 ' + RANKS[rankOf(Save.d.best)][1] + '級・' + Save.d.chain + 'れんさ' : '') + (nb ? '　バッジ ' + nb + '/' + Object.keys(BADGES).length : '')
      || (mouse ? 'マウスでも、スペースと 矢印キーでも 遊べる' : ''); // まだ 記録が ない PCの人には、あいている行で 操作を 知らせる
    Snd.music(false);
    show('title');
    layoutTitle(); // ボタンの数が決まってから デモの場所を測る
    p.x = p.tx = W / 2;
    p.y = p.ty = (G.dTop + G.dBot) / 2;
    p.r = demoSize();
    for (let k = demoN(); k > 0; k--) spawnStar(true);
    for (const s of G.stars) { // ひらいた時から、星が おにぎりの まわりに 分かれて いるようにする
      const n = p.r * 1.25 + wide(s) + 42;
      s.x = clamp(p.x + Math.cos(s.slot) * n, edgeOf(s.T), W - edgeOf(s.T));
      s.y = clamp(p.y + Math.sin(s.slot) * n, yT() + s.r, yB() - s.r);
    }
  }
  const demoN = () => Math.round(clamp((G.dBot - G.dTop) / 45, 5, 7)); // 何が おきているか 見えるように、すくなくする
  // 「さいごの 1ぱつ」を ためている とちゅうで 止まった時（一時停止・画面の切りかえ）は、もどってから 6秒 うちなおせる（もどった とたんに 負けないように）
  const keepLast = () => { if (G.lastSn === 1 && G.time <= 0) G.lastW = 6; };
  // とちゅうで やめても、そこまでの 最高記録を のこす。now が false の時は 保存だけして、結果画面の「新記録!」は あとで ちゃんと 出るようにする
  function keepBest(now) {
    if (G.one || !(G.total > Save.d.best)) return;
    const old = Save.d.best;
    Save.d.best = G.total;
    Save.write();
    if (!now) Save.d.best = old;
  }
  // おさえたまま 画面が 止まる時（一時停止・ボスの 名のり・具の選択）に、よそうを 消す。「とどく」の 合図（ボスの まわりの 光や、星の ふるえ）が、止まった画面の うしろで 続かないように
  function dropPred() {
    G.pred = G.predB = 0;
    G.predM = false;
    G.web = null;
    for (const s of G.stars) s.hot = false;
  }
  function pause() {
    if (G.mode !== 'play' && G.mode !== 'down') return;
    G.back = G.mode;
    G.mode = 'pause';
    Save.write(); // ここで やめても、はなともの 回数が のこるように
    keepLast();
    pid = null;
    p.hold = false;
    p.m = p.lim = 0;
    dropPred();
    Snd.inhale(-1);
    Snd.music(false);
    const own = Object.keys(G.perks).map(k => PERKS[k].name + (G.perks[k] > 1 ? '×' + G.perks[k] : ''));
    const cm = Object.keys(COMBOS).filter(combo).map(id => '★' + COMBOS[id].name);
    const ps = [];
    if (own.length) ps.push('中の具：' + own.join('・') + (cm.length ? '　' + cm.join(' ') : ''));
    if (G.boss) ps.push('ボスの ちかくで くしゃみ。赤く光った時に\n当てると、こうげきが 止まる'); // ボス戦では、しかけより こちらを 先に 知りたい
    else if (G.gim) ps.push(GIMS[G.gim][0] + '\n' + GIMS[G.gim][1]);
    $('psL').textContent = ps.join('\n') || 'つづけて みどりで はなすと もっと 遠くへ とどく';
    $('bRedo').textContent = isStory() ? 'この銀河を やり直す' : 'さいしょから';
    show('pause');
  }
  // 一時停止から やり直す。負けたことには しないので、おうえんは つかない
  function redo() {
    if (G.mode !== 'pause') return;
    keepBest(true);
    if (!isStory()) { newRun(G.kind, 0); return; }
    const half = G.half; // 米が たまった所から はじめていた人は、やり直しても おなじ所から（負けるより 損に ならないように）
    G.total = Math.max(0, G.total - G.got);
    G.rank = rankOf(G.total);
    G.newSeen = 0;
    resetStats();
    startStage(G.si);
    if (half) headStart();
  }
  function resume() {
    if (G.mode !== 'pause') return;
    G.mode = G.back || 'play';
    // もどった とたんに 時間が へらないように、画面を おさえるまで 待つ（連鎖や ボスの とちゅうでは、有利に なりすぎるので 待たない）
    if (G.mode === 'play' && !G.one && !G.boss && !G.prac && !G.ready && G.fever <= 0 && G.vac <= 0 && G.time > 0 && !G.chains.length) getReady(0);
    Snd.music(true);
    show(null);
  }

  // ===== 図鑑 =====
  function setTab(id, cls) {
    ['zkA', 'zkB', 'zkC', 'zkE'].forEach(k => { $(k).className = k === id ? 'on' : ''; });
    const L = $('zkL');
    L.textContent = '';
    L.className = cls;
    L.scrollTop = 0;
    return L;
  }
  function openSkins() {
    const L = setTab('zkC', '');
    let n = 0;
    SKINS.forEach(K => {
      const got = skinOpen(K), b = document.createElement('button'), c = document.createElement('canvas');
      if (got) n++;
      c.width = 150;
      c.height = 130;
      const x = c.getContext('2d');
      const draw = snz => {
        x.clearRect(0, 0, 150, 130);
        drawOnigiri(x, { x: 75, y: 70, r: 48, m: 0, snz, sad: 0, happy: 0, inv: 0, rot: 0 }, 1, null, K.id);
        if (!got) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1a1036'; x.fillRect(0, 0, 150, 130); x.globalCompositeOperation = 'source-over'; txt(x, '?', 75, 72, 44, '#8f7fc0'); }
      };
      draw(0);
      if (Save.d.skin === K.id) b.classList.add('now', 'sel');
      b.append(c, got ? K.name : K.ura ? '裏銀河クリア' : 'バッジ' + K.need + 'こ');
      b.addEventListener('click', () => {
        L.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
        b.classList.add('sel');
        if (!got) {
          Snd.fx('ui');
          $('zkD').textContent = K.ura ? '裏銀河を クリアすると 着られる。' : 'バッジが ' + K.need + 'こで 着られる。いま ' + badN() + 'こ。';
          return;
        }
        L.querySelectorAll('.now').forEach(e => e.classList.remove('now'));
        b.classList.add('now');
        Save.d.skin = K.id;
        Save.write();
        $('zkD').textContent = '「' + K.name + '」に きがえた! ' + K.desc;
        draw(0.4);
        setTimeout(() => draw(0), 500);
        Snd.sneeze(240, 0.6, 1);
      });
      L.append(b);
    });
    $('zkN').textContent = n + ' / ' + SKINS.length;
    $('zkD').textContent = 'タップで きがえ。バッジを あつめると ふえるよ（強さは おなじ）';
  }
  function openCombos() {
    const L = setTab('zkE', 'bad'), ks = Object.keys(COMBOS);
    let n = 0;
    ks.forEach(id => {
      const C = COMBOS[id], got = !!Save.d.cmb[id], b = document.createElement('button');
      if (got) n++;
      b.className = got ? 'got' : 'no';
      b.textContent = (got ? '★ ' : '') + C.name;
      b.addEventListener('click', () => {
        L.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
        b.classList.add('sel');
        Snd.fx(got ? 'badge' : 'ui');
        $('zkD').textContent = C.need.map(k => PERKS[k].name).join(' ＋ ') + '： ' + C.desc;
      });
      L.append(b);
    });
    $('zkN').textContent = n + ' / ' + ks.length;
    $('zkD').textContent = '具は 2つの くみあわせで 特別な力が出る。タップで 中身を見よう';
  }
  function openZukan() {
    G.mode = 'zukan';
    clearField();
    const L = setTab('zkA', ''), fresh = !Save.d.stage && !Save.d.cleared;
    $('zkC').hidden = fresh && badN() < SKINS[1].need; // まだ 使えない「きせかえ」と「具の相性」は、第1銀河を こえるまで しまっておく（はじめての人に 一度に たくさん 見せない）
    $('zkE').hidden = fresh && !Object.keys(Save.d.cmb).length;
    const all = Object.keys(TYPES).map(id => ({ id, T: TYPES[id] })).concat(Object.keys(BOSSES).map(id => ({ id, B: BOSSES[id] })));
    let n = 0;
    all.forEach(o => {
      const got = !!Save.d.seen[o.id], D = o.T || o.B;
      if (got) n++;
      const b = document.createElement('button'), c = document.createElement('canvas');
      c.width = 150;
      c.height = 130;
      const x = c.getContext('2d');
      const draw = state => {
        x.clearRect(0, 0, 150, 130);
        x.save();
        if (o.T) {
          x.translate(75, 72);
          x.scale(2.1, 2.1);
          drawStar(x, { T: o.T, x: 0, y: 0, r: o.T.r, state, t: 0.3, t0: 1, age: 9, seed: 1, sleep: 0, mask: false }, 0.5);
        } else drawBoss(x, { B: o.B, x: 75, y: 74, r: 38, hp: 0, max: 1, hit: 0, down: 0, boom: state === 'sneeze', tele: 0, masks: 0 }, 1);
        x.restore();
        if (!got) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1a1036'; x.fillRect(0, 0, 150, 130); x.globalCompositeOperation = 'source-over'; txt(x, '?', 75, 72, 44, '#8f7fc0'); }
      };
      draw('idle');
      b.append(c, got ? D.name : '？？？');
      b.addEventListener('click', () => {
        L.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
        b.classList.add('sel');
        if (!got) {
          $('zkD').textContent = o.B ? 'まだ 見ぬ ボス。大くしゃみを させると とうろくされる。' : 'まだ 聞いたことのない くしゃみ。銀河を すすめて うつしてみよう。';
          return;
        }
        const lv = o.T && o.id !== 'donburi' ? frnLv(o.id) : -1; // どんぶり惑星と ボスは、はなともに ならない
        $('zkD').textContent = D.name + '「' + D.say + '」 ' + D.desc + (lv < 0 ? '' : ' はなとも' + '♥♥♥'.slice(0, lv) + '♡♡♡'.slice(0, 3 - lv) + (lv < 3 ? '（あと ' + (frnNeed(o.id)[lv] - (Save.d.frn[o.id] || 0)) + '回）' : ''));
        draw('sneeze');
        setTimeout(() => draw('idle'), 600);
        if (o.B) Snd.big(o.B.atk); else Snd.sneeze(o.T.pitch, clamp(o.T.range / 160, 0.2, 1), 1, voiceOf(o.id));
      });
      L.append(b);
    });
    $('zkN').textContent = n + ' / ' + all.length;
    $('zkD').textContent = 'タップすると くしゃみを聞けるよ。なんども うつした星は「はなとも」に なって、かざりが つく';
    show('zukan');
  }
  function openBadges() {
    const L = setTab('zkB', 'bad'), ks = Object.keys(BADGES);
    let n = 0;
    ks.forEach(k => {
      const got = !!Save.d.bad[k], b = document.createElement('button');
      if (got) n++;
      b.className = got ? 'got' : 'no';
      b.textContent = (got ? '★ ' : '') + BADGES[k][0];
      b.addEventListener('click', () => {
        L.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
        b.classList.add('sel');
        Snd.fx(got ? 'badge' : 'ui');
        $('zkD').textContent = (got ? '【ゲットずみ】' : '【まだ】') + BADGES[k][1];
      });
      L.append(b);
    });
    $('zkN').textContent = n + ' / ' + ks.length;
    $('zkD').textContent = 'タップすると もらいかたが 分かるよ';
  }

  // おにぎりの まわり（きょり R まで）の星が、いっしょに がっかりする。遠い星ほど すこし 長い
  function sighAll(R) {
    for (const s of G.stars) {
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (s.state === 'idle' && s.sleep <= 0 && d < R) { s.sigh = 1.1 + d / 400; s.joy = 0; }
    }
  }
  // ===== 星の 目線：くしゃみが 出そうな となりの星を「くるぞ…」と見つめる。いなければ おにぎりを 見る =====
  function gaze(s, mz, dt) {
    let o = null, bd = 135;
    const all = G.mode === 'down' && G.boss && !G.boss.boom; // ボスの大くしゃみの前は、みんなで ボスを 見つめる
    if (all) o = G.boss;
    else for (const m of mz) {
      const d = Math.hypot(m.x - s.x, m.y - s.y);
      if (d < bd) { bd = d; o = m; }
    }
    const L = s.look || (s.look = { x: 0, y: 0, w: false }), g = o || (Math.hypot(p.x - s.x, p.y - s.y) < 230 ? p : null), q = Math.min(1, dt * 9);
    const dx = g ? g.x - s.x : 0, dy = g ? g.y - s.y : 0, d = Math.max(20, Math.hypot(dx, dy));
    L.x += (dx / d - L.x) * q;
    L.y += (dy / d - L.y) * q;
    L.w = all ? G.down > 0.9 : (!!o && o.t < 0.6) || (G.wow > 0 && g === p);
  }

  // ===== 更新 =====
  function update(dt) {
    G.t += dt;
    const playing = G.mode === 'play', title = G.mode === 'title';
    if (title) {
      G.autoT -= dt;
      if (G.chains.length) G.autoT = Math.max(G.autoT, 0.5); // さいごの 波が 消えてから、つぎの お手本へ
      if (G.autoT <= 0 && !p.hold && !G.chains.length) { p.hold = true; G.demoOK = false; G.demoW = 0; } // うつりおわってから つぎを おさえる（ゆびと ことばが ずれないように、1つずつ 見せる）
      if (p.hold && !G.demoOK) { // 星が 3つ以上 輪の中に 入るまでは、みどりの 手前で 待つ（5秒で あきらめる）
        G.demoW += dt;
        const R = reach(1);
        G.demoOK = G.demoW > 5 || G.stars.filter(s => s.state === 'idle' && Math.hypot(s.x - p.x, s.y - p.y) < R + s.r * 0.55).length >= 3;
      }
      if (p.hold && p.m >= 1 && p.lim > 0.3) { release(); G.autoT = 2.6; } // みどりの所を すこし 見せてから はなす
      G.lift += ((p.hold ? 0 : 1) - G.lift) * Math.min(1, dt * 14);
      G.fa += ((!p.hold && G.chains.length ? 0.15 : 0.95) - G.fa) * Math.min(1, dt * 7);
      const cap = p.snz > 0 || G.chains.some(q => q.n > 0) ? 'くしゃみが うつると 米が 出る!' : !p.hold ? G.cap || 'おさえて 星を あつめる'
        : p.m >= zone() ? 'みどりで はなす!' : G.rice.length >= 5 ? 'おさえて 米を すう' : 'おさえて 星を あつめる';
      G.capT += dt;
      if (cap !== G.cap && (G.capT > 0.7 || cap === 'みどりで はなす!')) { G.cap = cap; G.capT = 0; } // 読めないほど はやく かわらないように
      p.tx = W / 2 + Math.sin(G.t * 0.6) * 12;
      p.ty = (G.dTop + G.dBot) / 2 + Math.sin(G.t * 0.9) * demoSway();
    }
    let home = false;
    if (playing) {
      if (!G.ready) G.playT += dt; // 待っている間は、記録の秒数にも 数えない
      else if (!G.prac) { // おさえるまで 時計は とまっている
        G.readyT -= dt;
        if (p.hold && G.readyT <= 0) {
          G.ready = false;
          wave(p.x, p.y, 100, '#8dffb8', true);
          if (!first() || !rookie()) Snd.fx('go');
        }
      }
      const kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
      p.tx += kx * 250 * dt;
      p.ty += ky * 250 * dt;
      if (kx || ky) { G.moved += 250 * dt; G.idleT = 0; }
      home = G.home = G.home && G.ready && G.readyT > 0;
      if (home) { p.tx = W / 2; p.ty = H * 0.62; }
    }
    // --- おにぎり ---
    if (G.mode !== 'down') {
      const mx = p.r * 1.25 + 22; // 体だけでなく、まわりの 光の輪と ムズムズの輪も 切れず、はしに すこし すきまが のこる所まで（はしの米は、磁石の はんい p.r + 34 で とどく）
      p.tx = clamp(p.tx, mx, W - mx);
      p.ty = clamp(p.ty, TOP + p.r * 1.25 + 4, H - BOT - p.r * 1.25 - 6); // 輪が 上の帯や 下のゲージに かくれない所まで
    }
    const q = 1 - Math.exp(-(home ? 6 : 13) * dt);
    p.x += (p.tx - p.x) * q;
    p.y += (p.ty - p.y) * q;
    G.idleT = playing && !p.hold && !G.boss && !G.chains.length && p.snz <= 0 && p.sad <= 0 && (G.ready || G.prac || G.time > 10) ? G.idleT + dt : 0;
    p.doze = clamp((G.idleT - 5) * 1.5, 0, 1);
    p.lean = playing ? clamp((p.tx - p.x) * 0.007, -0.3, 0.3) : 0; // 動く方へ かたむく
    const goalR = title ? demoSize() * (1 + Math.min(1, G.got / 90) * 0.4) : 21 + 19 * Math.sqrt(Math.min(1, G.got / G.goal)) + (feast() ? Math.min(H < 760 ? 8 : 16, (G.boss.ate || 0) * 0.2) : 0); // ボスの米を 食べると、ひとまわり でかくなる（背の低い画面では、上の「」の セリフに 頭が かからない分だけ）
    p.r += (goalR - p.r) * Math.min(1, dt * 5);
    p.snz = Math.max(0, p.snz - dt);
    p.happy = Math.max(0, p.happy - dt);
    p.inv = Math.max(0, p.inv - dt);
    if (p.sad > 0) p.sad -= dt;
    if (G.one && playing && G.one.st !== 'aim') p.hold = false;
    if (p.hold && p.sad <= 0) {
      p.m = Math.min(title && !G.demoOK && p.m < zone() ? zone() - 0.02 : 1, p.m + dt / 2.7 * (G.fever > 0 ? 2.1 : 1) * (G.st.muzu + G.lv * 0.03) / (1 + 0.15 * lvOf('takana')));
      if (!title) Snd.inhale(p.m);
      if (p.m >= zone() && !p.zoned) { p.zoned = true; if (!title) { Snd.fx('zone'); buzz(12); } } // 目を はなしていても はなし時が 分かるように
      else if (p.m < zone() - 0.03) p.zoned = false; // ダメージや あくびで みどりから 下がったら、つぎに みどりへ 入った時も 知らせる
      if (p.m >= 1 && !(G.fever > 0) && !(G.vac > 0) && !G.slip && !keepOn()) { // 花粉警報のあいだは ひっこまない。「大すいこみ! おさえろ!」と 言われて おさえている間も（言われた とおりにした人が、ひっこんで 損を しないように）
        p.lim += dt;
        if (p.lim > limT()) { // がまんしすぎ
          p.m = 0;
          p.lim = 0;
          p.zoned = false;
          p.sad = 1;
          loseStreak();
          hushMe();
          float('…ひっこんだ', p.x, voiceY(), 23, '#a9c4ff', { rot: 0, life: 1.3, me: true });
          Snd.inhale(-1);
          if (!title) {
            sighAll(gravR() + 60);
            Snd.fx('sad');
            G.sads++;
            if (G.sads <= 2) floatLow('みどりの うちに はなそう', 28, 17, '#8dffb8', { rot: 0, life: 1.5, vy: 6, me: true });
            if (G.sads >= 3) award('sad');
          }
        }
      } else p.lim = 0; // あくびや 花粉警報で 限界から もどったら、がまんの 秒数も はじめから
    }
    const pull = p.hold && p.sad <= 0;
    const gR = gravR();
    if (pull && playing && !G.lite && !calm && Math.random() < dt * (8 + p.m * 34)) { // 鼻へ すいこまれる 空気の つぶ。ためるほど ふえる
      const a = rnd(0, TAU), d = p.r * 1.25 + rnd(40, 95), v = d / 0.34;
      part(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, -Math.cos(a) * v, -Math.sin(a) * v, p.m >= zone() ? '#7dffb0' : '#cfe4ff', 2.2, 0.32);
    }
    G.dark = Math.max(0, G.dark - dt);
    if (G.fever > 0 && !G.ready) { G.fever -= dt; if (G.fever <= 0) endFever(); } // 始まりを 待っている間は へらさない（はてなし銀河で 花粉警報の とちゅうに レベルが 上がった時、おさえる前に おわってしまわないように）

    G.moraiT = Math.max(0, G.moraiT - dt);
    if (playing) { updateGim(dt); updateLater(dt); updateFar(dt); updateMis(dt); updatePrac(dt); updatePeek(dt); updateVac(dt); updateCare(dt); if (!G.one && !G.ready) updateTour(dt); }

    // --- 星 ---
    const mz = G.stars.filter(s => s.state === 'muzu');
    // 第1銀河で おくれている人には、おさえている間 遠くの星も よってくる。空ぶりや 短いくしゃみが つづく人には、おくれる前から よせる
    // 第2銀河から先で 負けて やり直している人（stuck）にも、おくれている時は おなじように よせる（動かない人でも 星が 足りるように）
    const lag = playing && (first() || stuck()) ? Math.max(help(), rookie() && (G.miss >= 2 || G.weak >= 2) ? 0.6 : 0) : 0;
    p.look = { x: clamp((p.tx - p.x) / 26, -1, 1), y: clamp((p.ty - p.y) / 26, -1, 1) }; // 行く先を 見る
    if (G.boss) { const b = G.boss, d = Math.max(60, Math.hypot(p.x - b.x, p.y - b.y)); b.look = { x: (p.x - b.x) / d, y: (p.y - b.y) / d, w: G.mode === 'play' && (G.predB > 0 || G.predM) }; if (G.mode === 'down') p.look = { x: -b.look.x, y: -b.look.y, w: !b.boom && G.down > 0.9 }; } // ボスは おにぎりを にらむ
    // ヒントの板の 前には 星を 入れない（板が 出ると、そこに いた星は すっと 外へ 出る）
    // はじめての第1銀河では 下の ヒントが なんども 出るので、出ていない間も あけておく（そのたびに 星が 上下しないように）
    const bandL = title ? 0 : Math.max(first() && rookie() && !G.boss && !G.coachUp ? 52 : 0, G.coachT < H ? yB() - G.coachT + 5 : 0), bandT = title || G.boss || !G.coachB ? 0 : G.coachB - TOP + 5;
    G.tipLow += clamp(bandL - G.tipLow, -160 * dt, 280 * dt);
    G.tipTop += clamp(bandT - G.tipTop, -160 * dt, 280 * dt);
    for (const s of G.stars) {
      s.age += dt;
      if (s.state === 'idle') gaze(s, mz, dt);
      s.cool = Math.max(0, s.cool - dt);
      s.sleep = Math.max(0, s.sleep - dt);
      s.joy = Math.max(0, (s.joy || 0) - dt);
      s.sigh = Math.max(0, (s.sigh || 0) - dt);
      s.hot = false;
      if (s.state === 'muzu') {
        s.t -= dt;
        s.vx *= Math.exp(-3 * dt);
        s.vy *= Math.exp(-3 * dt);
        if (s.fly) { // はなび星は 火花をひいて飛ぶ
          s.vx = s.fly.x;
          s.vy = s.fly.y;
          if (Math.random() < dt * 60) part(s.x, s.y, rnd(-25, 25), rnd(-25, 25), Math.random() < 0.5 ? '#ffe36b' : '#ff9a3d', 3, 0.4);
        }
        if (s.t <= 0) starSneeze(s);
      } else if (s.state === 'sneeze') {
        s.t -= dt;
        s.vx *= Math.exp(-4 * dt); // となりの くしゃみに おされても、画面の外まで とんでいかない
        s.vy *= Math.exp(-4 * dt);
        if (s.t <= 0) { s.state = 'out'; s.t = s.tail ? 1.6 : playing ? s.T.shape === 'ring' ? 0.6 : 0.8 : 1; s.vy = -40; } // 遊んでいる間は すこし 早く 消えて、つぎの星を 見やすくする（大きい 輪のある星は もっと 早く）
      } else if (s.state === 'out') {
        s.t -= dt;
        if (playing && !s.tail && G.rice.filter(r => Math.hypot(r.x - s.x, r.y - s.y) < wide(s)).length >= 2) s.t -= dt * 2; // 米が 重なってきたら、いそいで 消える（米の山と まざって 見えないように）
        if (s.tail) { // しめの ひとことを 言う星は、その場に すこし とどまる
          s.vx *= Math.exp(-5 * dt);
          s.vy = -9;
          if (s.tail === 1 && s.t < 1.18) { s.tail = 2; mutter(s, s.T.tail); } // 自分の くしゃみの声が 消えてから
        } else s.vy -= 70 * dt;
        if (s.t <= 0) { // さいごは きらっと 光って 消える
          s.dead = true;
          for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; part(s.x, s.y, Math.cos(a) * 42, Math.sin(a) * 42, '#fff3c4', 2.2, 0.32); }
        }
      } else {
        let tx = s.dx, ty = s.dy, k = 1.6;
        if (s.fall) { // 流星の列：まっすぐ 横切っていく
          tx = s.fall.x;
          ty = s.fall.y;
          k = 6;
          if (!G.lite && Math.random() < dt * 24) part(s.x, s.y, -s.vx * 0.15, -s.vy * 0.15, '#ffe9a8', 2.4, 0.45);
          if (s.x < -50 || s.x > W + 50 || s.y > H + 30) s.dead = true;
        }
        if (s.tour) { // 団体さまは 列に もどろうとする
          const q = s.tour;
          tx = clamp(q.d * 42 + (q.x + s.sx - s.x) * 2, -150, 150);
          ty = clamp((q.y + s.sy + Math.sin(q.t * 7 + s.sx * 0.1) * 4 - s.y) * 3, -120, 120);
          k = 5;
        }
        if (pull) {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.max(1, Math.hypot(dx, dy));
          const near = p.r * 1.25 + wide(s) + 15; // ムズムズの輪（drawArc）が 星の顔に かからない きょり
          if (title && s.slot !== undefined) { // タイトルの お手本では、きまった場所に ならぶ（かたよったり、ゆびの絵と 重なったり しないように）
            if (s.cool <= 0) {
              const n = Math.min(near, reach(1) + s.r * 0.2); // 背の低い画面でも、くしゃみの輪の 中に 入る所
              const a = Math.atan2(-dy, -dx), da = Math.atan2(Math.sin(s.slot - a), Math.cos(s.slot - a)), g = a + clamp(da, -0.6, 0.6); // おにぎりの 顔の上を 通らず、まわりを ぐるっと 回って ならぶ
              tx = clamp((p.x + Math.cos(g) * n - s.x) * 2.6, -100, 100);
              ty = clamp((p.y + Math.sin(g) * n - s.y) * 2.6, -100, 100);
              k = 4;
            }
          } else if (d < gR + s.r) {
            s.fall = null;
            const v = clamp((d - near) * 2.6, -80, 118) * (s.T.special === 'flee' ? 0.3 : 1) * (d > near && !G.one ? 1 + frnLv(s.id) * 0.08 : 1); // はなともは すこし いそいで よってくる（いっぱつ勝負では みんな おなじ）
            // おにぎりが 画面の はしに いる時は、はしとの せまい すきまに 星が かたまって 顔が 重ならないように、あいている がわへ 回りこませる
            const n = edgeOf(s.T), side = p.x - near < n ? 1 : p.x + near > W - n ? -1 : 0, up = dy / d, q = dx * side > 0 && Math.abs(up) < 0.25 ? (up < 0 ? -0.25 : 0.25) : up, tw = side ? -q * 75 * side : 38;
            tx = dx / d * v - up * tw;
            ty = dy / d * v + dx / d * tw;
            k = 4;
          } else if (lag > 0.1 && s.cool <= 0) {
            const v = 45 + Math.min(1, lag) * 60;
            tx = dx / d * v;
            ty = dy / d * v;
            k = 3;
          }
        }
        if (playing && G.ready && !G.one && !s.fall && !s.tour && (home || !p.hold)) { // 始まりを 待っている間は、おにぎりと「きみ」の まわりを あける
          const dx = s.x - p.tx, dy = s.y - (p.ty - (p.ty - p.r - 60 > TOP ? 24 : -24)), d = Math.max(1, Math.hypot(dx, dy)); // 「きみ」の文字がある がわを 広く あける
          if (d < 92 + s.r) { tx = dx / d * 120; ty = dy / d * 120; k = 5; }
        }
        if (G.peek && !pull && !s.fall && !s.tour && peekSayA(G.peek) > 0) { // のぞくボスの ふきだしの うしろからも 上下に よける
          const cy = G.peek.y + G.peek.r + 34;
          if (Math.abs(s.y - cy) < 22 + s.r && s.x + s.r > W - peekSay(G.peek).length * 15 - 32) { ty = s.y < cy ? -90 : 90; k = 5; }
        }
        if (G.boss && G.coachB && !pull && !s.fall && !s.tour) { // ボス戦で ボスの下に 出る ヒントの板の うしろからも、上下に よける（ボスの すぐ下にいる星は、ゲージに かからないように 下へ）
          const hi = G.coachA - 4 - s.r, lo = G.coachB + 4 + s.r;
          if (s.y > hi && s.y < lo) {
            const dir = s.y * 2 > hi + lo || Math.abs(s.x - G.boss.x) < G.boss.r + 30 ? 1 : -1;
            ty = dir * 100;
            s.dy = dir * Math.abs(s.dy); // よけたあとに、また 板へ もどってこないように
            k = 5;
          }
        }
        const e = edgeOf(s.T) - 4;
        if (!s.fall && !s.tour) { // はしに いる星は、全身が 見える所まで 入ってくる
          if (s.x < e) { tx = Math.max(tx, 150); k = Math.max(k, 5); } // 顔が 切れている 時間を みじかく
          else if (s.x > W - e) { tx = Math.min(tx, -150); k = Math.max(k, 5); }
          const L = G.live; // すみの「◯れんさ」の 数字の うしろからも 出てくる
          if (playing && L && !L.off && Math.abs(s.x - L.x) < 44 + s.r) {
            const ly = liveY(L.up);
            if (s.y > ly - 34 - s.r && (!L.up || s.y < ly + 11)) ty = Math.min(ty, -90);
            else if (L.up && s.y >= ly + 11 && s.y < ly + 56 + s.r) ty = Math.max(ty, 90); // 数字が 上に ずれている時は、下がわの 星は 下へ
          }
        }
        s.vx += (tx - s.vx) * Math.min(1, dt * k);
        s.vy += (ty - s.vy) * Math.min(1, dt * k);
        if (s.x < e) s.dx = Math.abs(s.dx);
        if (s.x > W - e) s.dx = -Math.abs(s.dx);
        // 下の「とまる高さ」より すこし 内がわで むきを かえる（そうしないと、上や下の はしに はりついたままに なる）
        if (s.y < topOf(s) + 3) s.dy = Math.abs(s.dy);
        if (s.y > lowOf(s) - 3) s.dy = -Math.abs(s.dy);
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if ((s.state === 'idle' && !s.fall) || s.state === 'muzu' || s.state === 'sneeze') {
        if (s.age > 3 && !s.tour) { const e = s.T.shape === 'ring' ? s.r * 1.6 + 5 : s.r * 1.4 + 8; s.x += (clamp(s.x, e, W - e) - s.x) * (s.fly ? 1 : Math.min(1, dt * 14)); } // 輪のある星は 輪まで 画面の中に
        else if (s.state !== 'idle') { const e = edgeOf(s.T) - 4; s.x += (clamp(s.x, e, W - e) - s.x) * Math.min(1, dt * 9); } // 入ってくる とちゅうで うつった星が、はしで 顔の 切れたまま くしゃみを しないように
        s.y = clamp(s.y, topOf(s), lowOf(s));
      }
    }
    // 重なりをほどく
    // おす強さは 秒数に あわせる（1コマごとに おなじ強さだと、コマ数の すくない おそい端末では、引きよせる力に おし負けて 星の顔が 重なる）。1秒に 60コマの時は 0.25 と 0.4
    const st = G.stars, apart = Math.min(0.42, dt * 15), off = Math.min(0.7, dt * 24);
    for (let i = 0; i < st.length; i++) {
      const a = st[i];
      if (a.state === 'out') continue;
      for (let j = i + 1; j < st.length; j++) {
        const b = st[j];
        if (b.state === 'out') continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 > 14400 || d2 < 0.01) continue; // 120より はなれていれば、くしゃみで のびた 輪のある星どうしでも とどかない
        const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, m = span(a, ux, uy) * puffX(a, ux) + span(b, ux, uy) * puffX(b, ux) + 8;
        if (d < m) {
          const o = (m - d) * apart;
          a.x -= dx / d * o; a.y -= dy / d * o;
          b.x += dx / d * o; b.y += dy / d * o;
        }
      }
      if ((G.mode === 'play' || (G.mode === 'down' && G.boss && !G.boss.boom)) && !a.fly) { // おにぎりの 顔に かぶった星は、そっと 外へ よける（どれが 自分か 見うしなわないように）
        const dx = a.x - p.x, dy = a.y - p.y, d = Math.max(1, Math.hypot(dx, dy)), m = p.r * 1.3 + wide(a) + 8; // 自分の 目印の輪（drawSelf）の 外まで
        if (d < m) {
          const e = edgeOf(a.T) + 2, o = (m - d) * Math.min(1, dt * 9), wall = (a.x < e && dx < 0) || (a.x > W - e && dx > 0); // 画面の はしに はさまれた星は、上下へ にがす
          const jam = dy > 0 ? lowOf(a) - p.y < m : p.y - topOf(a) < m; // 上や下の はし（ヒントの板も ふくむ）との すきまに 入りきらない時は、よこへ にがす
          a.x += wall ? 0 : jam ? (dx < 0 ? -o : o) : dx / d * o;
          a.y += wall ? ((dy < 0) === jam ? o : -o) : jam ? 0 : dy / d * o;
        }
      }
      if (G.boss && G.mode === 'play') {
        const dx = a.x - G.boss.x, dy = a.y - G.boss.y, d = Math.max(1, Math.hypot(dx, dy)), m = wide(a) + G.boss.r + 6; // 輪のある星の 輪が ボスの顔に かからない きょり
        if (d < m) { a.x += dx / d * (m - d) * off; a.y += dy / d * (m - d) * off; }
      } else if (G.boss && G.mode === 'down' && !G.boss.boom) { // 大くしゃみの前は、タップの 輪の 外まで 一歩 さがる
        const dx = a.x - G.boss.x, dy = a.y - G.boss.y, d = Math.max(1, Math.hypot(dx, dy)), m = wide(a) + G.boss.r * 1.95 + 8;
        if (d < m) { const o = (m - d) * Math.min(1, dt * 7); a.x += dx / d * o; a.y += dy / d * o; }
      }
      if (G.ally) for (const o of G.ally.list) { // 恩返しに 来た ボスの 顔の前も あける
        const dx = a.x - o.x, dy = a.y - o.y, d = Math.max(1, Math.hypot(dx, dy)), m = wide(a) + o.r + 8, q = G.ally.t - o.at;
        if (q > 0 && q < ALLY_T - 0.4 && d < m) { const v = (m - d) * Math.min(1, dt * 8); a.x += dx / d * v; a.y += dy / d * v; }
      }
      for (const f of G.foes) { // お茶わんと 時計の 前は、星が よける（かさなると 何なのか 分からないため）
        if (f.kind !== 'bowl' && f.kind !== 'clock') continue;
        const dx = a.x - f.x, dy = a.y - f.y, d = Math.max(1, Math.hypot(dx, dy)), m = wide(a) + 39; // お茶わんの 金の輪（やく36）の 外まで
        if (d < m) { const o = (m - d) * Math.min(1, dt * 9); a.x += dx / d * o; a.y += dy / d * o; }
        if (f.kind === 'bowl' && playing && signReady()) { // 下の「うつすと 米!」の札の 前も あける
          const u = f.up ? -1 : 1, ly = 50 + 14 + a.r - (a.y - f.y) * u; // 札が 上に 出ている時は、上へ よける
          if (ly > 0 && (a.y - f.y) * u > 20 && Math.abs(a.x - clamp(f.x, 58, W - 58)) < 54 + a.r) a.y += u * ly * Math.min(1, dt * 9);
        }
      }
    }
    G.stars = st.filter(s => !s.dead);

    // --- よそう（星座の線）---
    G.pred = G.predB = 0;
    G.predM = false;
    G.web = null;
    if (pull && p.m >= 0.09) predict();
    // はじめての第1銀河で、おさえているのに 星が とどく所に いないか。引きよせられる星も いなければ すぐ、よってくる とちゅうなら すこし 待ってから 知らせる
    G.away = pull && playing && first() && rookie() && !G.prac && !G.ready && !G.boss && !G.chains.length && !G.pred && p.m >= 0.1
      && (p.m > (G.sui ? 0.5 : 0.35) || !G.sui && !G.stars.some( // 米が おちている時は、「おさえて 米を すう」の とおりに 吸っている間を すこし 待つ
        s => s.state === 'idle' && Math.hypot(s.x - p.x, s.y - p.y) < Math.max(gR + s.r, reach(1) + s.r * 0.6)));
    // 線が のびるたびに 音が 1段ずつ 上がり、数字が はねる（この ためのあいだの 最大を こえた時だけ）
    G.predP = Math.max(0, G.predP - dt * 5);
    if (!pull) G.predS = 0;
    else if (G.pred > G.predS) {
      G.predS = G.pred;
      if (playing) { G.predP = 1; Snd.link(G.pred); }
    }

    // --- 米つぶ ---
    const eatR = p.r + 7, magnet = p.r + 34 + help() * 60, fe = feast(), vac = ((G.vac > 0 || G.slip || home) && playing) || fe, rg = vac ? 1200 : gR * (first() ? 1.7 : 1.35); // 第1銀河は 大すいこみが ないので、ふだんから 遠くの米まで すえる
    const drift = playing && !G.prac && !G.ready ? first() ? 70 + help() * 110 : stuck() ? help() * 110 : 0 : 0; // 第1銀河と やり直しの銀河では、とりのこした米が ゆっくり よってくる（おくれている人ほど はやい）
    for (const r of G.rice) {
      if (!G.ready && !G.slip) r.t -= dt; // 時計が とまっている間は、米も 消えない
      r.age += dt;
      const dx = p.x - r.x, dy = p.y - r.y, d = Math.max(1, Math.hypot(dx, dy));
      const f = Math.exp(-2.2 * dt);
      r.vx *= f;
      r.vy *= f;
      if (r.age > 0.25 && (G.mode !== 'down' || fe)) {
        if ((pull || G.slip || home || fe) && d < rg) {
          const v = vac ? 560 : 330, w = Math.min(1, dt * (vac ? 9 : 6));
          r.vx += (dx / d * v - r.vx) * w;
          r.vy += (dy / d * v - r.vy) * w;
        } else if (d < magnet) {
          r.vx += dx / d * 620 * dt;
          r.vy += dy / d * 620 * dt;
        } else if (drift > 0 && r.age > 1.6) {
          r.vx += dx / d * drift * dt;
          r.vy += dy / d * drift * dt;
        }
        if (playing && r.y > G.coachT - 4 && d > magnet) r.vy -= 260 * dt; // ヒントの うしろに かくれた米を 上へ
        else if (playing && G.coachB && r.y > G.coachA - 4 && r.y < G.coachB + 4 && d > magnet) r.vy += 260 * dt; // 上に出ている ヒントの うしろの米は 下へ（この時、おにぎりは 下に いる）
        if (d < eatR) {
          r.t = -1;
          addRice(r.v);
          if (!title) Snd.eat();
          part(r.x, r.y, rnd(-40, 40), rnd(-40, 40), '#ffffff', 2, 0.3);
        }
      }
      r.x = clamp(r.x + r.vx * dt, 5, W - 5);
      r.y = clamp(r.y + r.vy * dt, TOP + 4, H - BOT + 6); // 上の帯の うしろに かくれない所まで
    }
    G.rice = G.rice.filter(r => r.t > 0);
    // 第1銀河：米が おちている間は、下の ヒントで「おさえて 米を すう」と 言う（ちらつかないように、いちど かわったら 1秒は かえない）
    G.suiT += dt;
    // おにぎりの すぐそばの米（magnet）は、おさえなくても 入ってくるので 数えない（あと 1つぶ だけのために、「みどりまで おさえて」の ヒントを かくさないように）
    const lie = playing && first() && !G.boss && !G.prac && !G.home ? G.rice.reduce((a, r) => a + (Math.hypot(r.x - p.x, r.y - p.y) > magnet ? r.v : 0), 0) : 0, sui = G.sui ? lie >= 3 : lie >= 6;
    if (sui !== G.sui && (G.suiT > 1 || !lie)) { G.sui = sui; G.suiT = 0; }

    // --- こしょう ---
    for (const e of G.pep) {
      e.t -= dt;
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.max(1, Math.hypot(dx, dy)), f = Math.exp(-1.2 * dt);
      e.vx *= f;
      if (!e.rain) e.vy *= f;
      if (pull && d < gR) { e.vx += dx / d * 260 * dt; e.vy += dy / d * 260 * dt; }
      e.x += e.vx * dt;
      e.y += (e.vy + 9) * dt;
      if (d < p.r + 6) {
        e.t = 0;
        if (pull) p.m = Math.min(1, p.m + 0.1);
        float('ムズッ', p.x + rnd(-20, 20), p.y - p.r - 8, 13, '#ffc9a0', { life: 0.45 });
      }
    }
    G.pep = G.pep.filter(e => e.t > 0 && e.y < H + 20);

    if (!G.ready) updateFoes(dt, pull, gR);
    else G.foes = G.foes.filter(f => !f.dead); // 待っている間に、まえのレベルから つづく連鎖が うつった お茶わんなどは、すぐ しまう
    if (playing && G.mode === 'play') updateAlly(dt);
    if (G.boss) { if (G.mode === 'play') updateBoss(G.boss, dt); else if (G.mode === 'down') updateDown(dt); }

    // --- 連鎖の終わり ---
    for (const c of G.chains) {
      c.age += dt;
      if (!c.done && c.live <= 0 && c.age > (c.n || c.bd ? 0.3 : 0.6)) finishChain(c); // だれにも うつらなかった時は、「くしゅん」を 読めるだけ 待ってから「シーン…」
    }
    G.chains = G.chains.filter(c => !c.done);

    // --- 補充 ---
    if (G.one && playing) { updateOne(dt); return; }
    if (playing || title) {
      G.spawnT -= dt;
      const want = title ? demoN() : G.prac ? PRAC_N : Math.min(20, G.st.n + G.lv) + (G.fever > 0 ? 6 : 0);
      const alive = G.stars.filter(s => s.state === 'idle' && !s.tour).length;
      // 第1銀河では、連鎖の とちゅうに 星を たさない（わいた星に うつりつづけて、ねらわなくても 大連鎖に なるため）
      // タイトルでも、お手本の くしゃみが おわってから 足す
      const wait = title ? G.chains.length > 0 : first() && G.chains.some(c => c.age < 9);
      if (G.spawnT <= 0 && alive < want && !wait) {
        spawnStar(false);
        // 本編では、長い連鎖の とちゅうは ゆっくり 足す（1発だけで 目標に とどいてしまわないように）
        G.spawnT = G.fever > 0 ? 0.13 : isStory() && playing && G.chains.some(c => c.n >= 12) ? 0.7 : alive < want * 0.5 ? 0.13 : 0.32;
      }
    }
    if (playing && G.mode === 'play') { // この 1コマの とちゅうで ボスを たおした時や、レベルが 上がった時は、もう じゃまものを 出さず、時間も へらさない
      const foes = G.kind === 'endless'
        ? { sparrow: G.lv >= 1 ? 13 : 0, burr: G.lv >= 2 ? Math.max(3, 9 - G.lv * 0.6) : 0, pepper: G.lv >= 3 ? 3 : 0, hole: G.lv >= 4 ? 15 : 0 }
        : G.st.foes;
      for (const k in foes) {
        if (!foes[k] || G.ready) continue;
        if (G.foeT[k] === undefined) G.foeT[k] = Math.max(foes[k] * 0.7 + 1.5, G.kind === 'story' && !Save.d.tip[k] && FOE_FIRST[k] || 0); // はじめて会う じゃまものは、ほかの せつめいと 重ならないように おそめに 出す
        G.foeT[k] -= dt;
        if (G.foeT[k] <= 0) {
          G.foeT[k] = foes[k] * rnd(0.8, 1.2) * (G.boss ? 1.5 : 1);
          if (k === 'pepper') { const x = rnd(40, W - 40), y = rnd(TOP, H * 0.6); for (let i = 0; i < 5; i++) if (G.pep.length < 50) G.pep.push({ x: x + rnd(-24, 24), y: y + rnd(-18, 18), vx: rnd(-12, 12), vy: rnd(-6, 10), t: 11 }); }
          else if (G.foes.length < 9) spawnFoe(k);
        }
      }
      // ボスが 近いと、遠くから「ずび…」と 聞こえて、左上の 顔が ふくらむ（文字を ふやさずに、もうすぐ 来ると 分かるように）
      if (isStory() && !G.boss && !G.prac && !G.ready && !G.chains.length && G.time > 0 && G.got >= G.goal * 0.8 && (G.loomT -= dt) <= 0) {
        G.loomT = 4;
        G.loom = 0.6;
        G.shake = Math.max(G.shake, 3);
        Snd.fx('loom');
      }
      if (!G.prac && !G.ready) G.bowlT -= dt; // 練習中は 星と米だけに しぼる
      if (first() && rookie() && !G.learn && !Save.d.tip.bowl) G.bowlT = Math.max(G.bowlT, 4); // みどりで 1回 うつせるまでは お茶わんを 出さない（なにを する ものか 分からないため）。うつせたら 4秒ほどで 来る
      if (G.bowlT <= 0) { G.bowlT = rnd(13, 19) * (help() > 0.15 ? 0.6 : 1); spawnFoe('bowl'); }
      // --- 時間（花粉警報のあいだは 止まる）---
      if (!(G.fever > 0) && !G.prac && !G.ready) G.time -= dt;
      const sec = Math.ceil(G.time);
      if (sec <= 5 && sec > 0 && sec < G.lastSec) Snd.fx('tick');
      G.lastSec = sec;
      if (!G.boss && !(G.fever > 0) && G.hurry !== (G.time <= 10 ? 1 : 0)) { // のこり10秒で 曲が いそぎだす
        G.hurry = 1 - G.hurry;
        Snd.mood(G.hurry);
      }
      // ボス戦の 曲は、「あと 1発!」の時と のこり10秒で さらに いそぎだす。花粉警報の 間は さわらない（おわったら また 決めなおす）
      const bm = G.boss && G.mode === 'play' && !(G.fever > 0) ? nearWin() || G.time <= 10 ? 3 : 1 : 0;
      if (bm && bm !== G.bossM) Snd.mood(bm);
      G.bossM = bm;
      if (G.time <= 0) {
        G.time = 0;
        // ためている途中で 時間ぎれになったら、その1発だけは 出させてあげる
        // ボスが あと1発の 所まで 来ていたら、おさえていなくても 6秒だけ 待つ（目の前で 負けないように）
        // 「にげられた!」と 出たあと（overT）に おさえても、もう 始めない（にげた ボスが もどってきてしまうため）
        const now = p.hold && p.sad <= 0 && !(G.overT > 0), chance = nearWin() && !(G.overT > 0);
        if (G.lastSn === 0 && (now || chance)) {
          G.lastSn = 1;
          G.lastW = now && (p.m >= 0.09 || !chance) ? 0 : 6; // おさえた ばかりで まだ くしゃみが 出ない人も、ボスが あと1発なら 待つ（すぐ 指を はなしただけで 負けないように）
          banner('さいごの 1ぱつ!', chance ? 'ボスは あと 1発! みどりで はなせ!' : G.boss ? 'ボスに とどけ!' : G.mis ? '連鎖か お題で 時間が もどるかも' : '大きな連鎖で 時間が もどるかも', 1.6);
          Snd.fx('warn');
        } else if (G.lastSn === 1 && G.lastW > 0) { // おさえるのを 待っている。ちょん押しでは まだ うったことに しない
          G.lastW = now && p.m >= 0.09 ? 0 : G.lastW - dt;
          if (G.lastW <= 0 && !now) G.lastSn = 2;
        } else if (G.lastSn === 1 && !now) G.lastSn = 2;
        // すべりこみ：おちている米を 足せば 目標に とどく時は、ぜんぶ すいこんでから 決める（あと数つぶで 負けないように）
        const slip = G.mode === 'play' && !G.boss && !(G.overT > 0) && G.got < G.goal && G.got + G.rice.reduce((a, r) => a + r.v, 0) >= G.goal;
        if (slip && !G.slip) { banner('すべりこみ!', 'おちている米で とどくぞ!', 1.8); Snd.fx('vac'); }
        G.slip = slip;
        const busy = !(G.overT > 0) && (slip || G.lastSn === 1 || G.chains.length > 0 || G.rice.some(r => r.age < 0.8)); // 「じかんぎれ!」と いちど 出たら、もう もどらない
        if (!busy && !G.overT && G.mode === 'play') { // 結果の前に ひと呼吸おく
          banner(G.boss ? 'にげられた!' : 'じかんぎれ!', '', G.boss ? 1.8 : 1.2);
          if (G.boss) { // どれだけ おいつめたかで すてぜりふが かわる
            const q = G.boss.hp / G.boss.max;
            G.floats = G.floats.filter(f => !f.hush);
            G.boss.say = { s: q >= 0.65 ? 'あ、あぶな…は…は…セーフ!' : q >= 0.3 ? 'ちょっとだけ ムズッとしたぞ' : 'まだまだ 出ないよ〜だ', t: 0 };
            Snd.fx('say');
          }
          p.sad = Math.max(p.sad, 0.9);
          sighAll(9999);
          p.hold = false; // おさえたままの人の 吸いこむ音や ムズムズの輪が、「にげられた!」の あとに また 始まらないように
          p.m = p.lim = 0;
          p.zoned = false;
          Snd.inhale(-1);
          Snd.fx('sad');
        }
        G.overT = busy ? 0 : (G.overT || 0) + dt;
        if (G.overT > (G.boss ? 1.7 : 0.9) && G.mode === 'play') { finish(false); return; }
      } else {
        G.slip = false;
        if (G.lastSn > 0) {
          G.lastSn = 0;
          if (!G.cut) float('ふっかつ!!', W / 2, mainY(0.3), G.boss ? 32 : 40, '#8dffb8', { rot: -0.05, life: 1.3, vy: G.boss ? -6 : -26 }); // ボスの 名のりの うしろには 出さない
          award('last');
        }
        G.overT = 0;
      }
    }
  }

  function predict() {
    const R = reach(p.m), set = [], web = [], seen = new Set();
    let used = !G.nose;
    const tunnel = (o, r) => { // 鼻の穴トンネルの先も 予想に入れる
      for (let i = 0; i < 2 && !used; i++) {
        const a = G.nose[i], b = G.nose[1 - i];
        if (Math.hypot(a.x - o.x, a.y - o.y) > r + 16) continue;
        used = true;
        web.push([o, a]);
        for (const s of G.stars) {
          if (seen.has(s) || s.state !== 'idle' || s.sleep > 0 || s.mask) continue;
          if (Math.hypot(s.x - b.x, s.y - b.y) <= tunnelR(r) + s.r * 0.6) { seen.add(s); set.push(s); web.push([b, s]); }
        }
      }
    };
    const green = p.m >= zone(); // みどりなら、ねむった星や マスクの星にも 自分の くしゃみは うつる（infect と おなじ）。みどりに 入ったとたんに 線が つながるので、見て 分かる
    for (const s of G.stars) {
      if (s.state !== 'idle' || (!green && (s.sleep > 0 || s.mask)) || s.cool > 0) continue; // すこし 休んでいる星（cool）には まだ うつらないので、数えない
      if (Math.hypot(s.x - p.x, s.y - p.y) <= R + s.r * 0.6) { seen.add(s); set.push(s); s.hot = true; web.push([p, s]); }
    }
    tunnel(p, R);
    for (let i = 0; i < set.length; i++) {
      const a = set[i], ar = starRange(a) * 0.95;
      tunnel(a, ar);
      for (const s of G.stars) {
        if (seen.has(s) || s.state !== 'idle' || s.sleep > 0 || s.mask) continue;
        if (Math.hypot(s.x - a.x, s.y - a.y) <= ar + s.r * 0.6) { seen.add(s); set.push(s); web.push([a, s]); }
      }
    }
    const b = G.boss;
    if (b && G.mode === 'play' && b.y > 60) { // ボスに どれだけ ひびくかも よそうする（計算は hitBoss と おなじ）
      const perf = p.m >= zone(), mul = (G.fever > 0 ? 0.6 : 1) * bossHelp();
      let n = 0, sum = 0;
      const hit = (o, r, v) => {
        if (Math.hypot(o.x - b.x, o.y - b.y) >= r + b.r) return;
        n++;
        sum += v * mul;
        web.push([o, b]);
      };
      hit(p, R, perf ? 11 : 4);
      const own = n > 0, stop = own && b.tele > 0, ride = rideChain(), n0 = ride ? ride.n : 0; // のりくしゃみなら、その連鎖の つづきとして 数える
      set.forEach((s, i) => hit(s, starRange(s) * 0.95, (4 + Math.min(20, n0 + i + 1) * 0.7) * burstsOf(s.T)));
      if (b.masks > 0) G.predM = (own && (perf || stop)) || (n > 0 && n0 + set.length >= maskN());
      else G.predB = Math.max(0, Math.min(sum, b.max * (BOSS_CAP + (ride ? BOSS_RIDE * (ride.ride + 1) : 0) + (stop || (ride && ride.stop) ? BOSS_STOP : 0)) - (ride && ride.bd || 0), b.max - b.hp));
    }
    G.pred = set.length;
    G.web = web;
  }

  function updateFoes(dt, pull, gR) {
    for (const f of G.foes) {
      f.t += dt;
      const dx = p.x - f.x, dy = p.y - f.y, d = Math.max(1, Math.hypot(dx, dy));
      if (f.kind === 'burr') {
        f.rot += dt * (f.stun > 0 ? 12 : 1.6);
        f.stun = Math.max(0, f.stun - dt);
        if (f.stun <= 0 && pull && d < gR) {
          f.vx += (dx / d * 82 - f.vx) * Math.min(1, dt * 2);
          f.vy += (dy / d * 82 - f.vy) * Math.min(1, dt * 2);
        }
        if (f.stun <= 0 && d < p.r + f.r * 0.9) {
          hurt(0.15, 5, 'いてっ!');
          f.vx = -dx / d * 210;
          f.vy = -dy / d * 210;
          f.stun = 0.9;
        }
      } else if (f.kind === 'sparrow') {
        if (!f.flee) {
          const v = 64 + G.lv * 2;
          f.vx += (dx / d * v - f.vx) * Math.min(1, dt * 2);
          f.vy += (dy / d * v + Math.sin(f.t * 5) * 26 - f.vy) * Math.min(1, dt * 2);
          if (d < p.r + 12) {
            hurt(0.1, 4, 'つままれた!');
            f.vx = -dx / d * 150;
            f.vy = -dy / d * 150;
          }
          if (f.t > 16) f.flee = true;
        } else {
          f.vx += (f.vx < 0 ? -160 : 160) * dt;
          f.vy -= 70 * dt;
        }
      } else if (f.kind === 'bowl' || f.kind === 'clock') {
        f.vy = Math.sin(f.t * 1.7 + f.rot) * 34;
        if (f.kind === 'bowl' && signReady()) { // 「うつすと 米!」の札は、星の顔も おにぎりも かくさない がわに 出す（ばたつかないように、いちど かえたら 1秒は そのまま）
          const x = clamp(f.x, 58, W - 58), bad = k => faces(x, f.y + k, 108, 25) + (Math.abs(p.x - x) < 54 + p.r * 1.3 && Math.abs(p.y - f.y - k) < 16 + p.r * 1.3 ? 3 : 0) + (f.y + k + 14 >= G.coachT ? 9 : 0), room = f.y - 68 > Math.max(TOP, G.coachB) && !G.boss;
          f.upT = (f.upT || 0) - dt;
          if (f.up && !room) { f.up = false; f.upT = 1; }
          else if (f.upT <= 0 && room && bad(f.up ? -51 : 51) > bad(f.up ? 51 : -51)) { f.up = !f.up; f.upT = 1; }
        }
        const near = p.r * 1.3 + 48, tipB = G.coachB ? G.coachB + 36 : 0; // tipB：上に出ている ヒントの板の 下を とおる 高さ
        const low = Math.max(G.boss ? TOP + 236 + (G.boss.low || 0) : 0, p.y - near > tipB + 40 ? tipB : 0); // 板と おにぎりの あいだが せまい時は、板を よけない（おにぎりの 顔の上を 通ってしまうため）
        if (f.y < low) f.vy = 110; // ボス戦では、ボスの顔・ゲージ・ふきだしの 下を とおる
        else if (d < near) f.vy = (dy > 0 && f.y > Math.max(low, TOP) + 40 ? -1 : 1) * (near - d) * 5; // おにぎりの 顔の上は 通らず、上か 下へ よける
        if (f.y > Math.min(H - BOT - 40, G.coachT - 44)) f.vy = Math.min(f.vy, -20); // 下のゲージや ヒントの板には かからない
      } else if (f.kind === 'hole') {
        const R = 112;
        for (const s of G.stars) {
          if (s.state !== 'idle') continue;
          const hx = f.x - s.x, hy = f.y - s.y, h = Math.max(1, Math.hypot(hx, hy));
          if (h < R) {
            s.vx += hx / h * 95 * dt; s.vy += hy / h * 95 * dt;
            if (h < f.r * 0.8) { s.dead = true; burst(s.x, s.y, 6, s.T.col, 60, 3); float('すぽっ', f.x, f.y - 26, 14, '#c9b8ff', { life: 0.7 }); }
          }
        }
        if (!G.slip) for (const r of G.rice) { // 「すべりこみ!」の 間は、おにぎりの 米を よこどりしない
          const hx = f.x - r.x, hy = f.y - r.y, h = Math.max(1, Math.hypot(hx, hy));
          if (h < R) { r.vx += hx / h * 260 * dt; r.vy += hy / h * 260 * dt; if (h < f.r * 0.8) r.t = 0; }
        }
        if (d < p.r + f.r * 0.6) hurt(0.12, 5, 'すわれるっ!');
        if (f.t > f.life) { f.dead = true; burst(f.x, f.y, 10, '#8f6bff', 90, 3); }
      }
      if (f.kind !== 'hole') {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < -60 || f.x > W + 60 || f.y < -60 || f.y > H + 60 || f.t > f.life) f.dead = true;
      }
    }
    G.foes = G.foes.filter(f => !f.dead);
  }

  function updateFx(dt) {
    const drag = Math.pow(0.97, dt * 60); // 1秒に 120回 かく画面でも、つぶの とびかたが おなじに なるように
    for (const a of G.parts) { a.t -= dt; a.x += a.vx * dt; a.y += a.vy * dt; a.vx *= drag; a.vy *= drag; }
    G.parts = G.parts.filter(a => a.t > 0);
    for (const w of G.waves) w.t += dt;
    G.waves = G.waves.filter(w => w.t < w.dur);
    for (const f of G.floats) {
      f.t += dt;
      f.y += f.vy * dt;
      if (f.on) { // 星の声は、くしゃみで おされた星に ついていく（星だけが うごいて、顔が 声の下に もぐらないように）
        const s = f.on;
        f.x = clamp(f.x + s.x - f.sx, f.w / 2 + 10, W - f.w / 2 - 10);
        f.y += s.y - f.sy;
        f.sx = s.x;
        f.sy = s.y;
        if (quiet() && G.capY) f.y = Math.min(f.y, G.capY - 26); // お手本の 下の札には かからない
      }
      if (G.mode === 'play') f.y = clamp(f.y, topY(f.size), botY(f.size)); // 上がっていくうちに お題の帯へ、下がるうちに ゲージへ 重ならないように
    }
    // 動いているうちに ぶつかった 小さい声は、早めに 消す（大事な文字や、先に 出ていた声を のこす）
    G.floats.forEach((f, i) => { if (f.amb && f.t < f.life * 0.85 && G.floats.some((q, j) => q !== f && (!q.amb || (j < i && !f.me) || q.me) && hitBox(q, f, 0.9))) f.t = f.life * 0.85; });
    for (const f of G.floats) if (f.clear && f.t < f.life * 0.8 && hides(f.x, f.y, f.w, f.size, f.on)) f.t = f.life * 0.8; // 出したあとに 星が 来たら、顔を かくす前に 消えはじめる
    // 星の声も、あとから うごいてきた ほかの星の顔に かぶったら、早めに 消す（出した時は あいていても、連鎖で 星が はねて 重なることが ある）
    for (const f of G.floats) if (f.on && !f.clear && f.t > 0.15 && f.t < f.life * 0.8 && faces(f.x, f.y, f.w * 0.9, f.size * 0.8, f.on)) f.t = f.life * 0.8;
    for (const f of G.floats) if (f.amb && f.t < f.life * 0.8 && onLive(f.x, f.y, f.w * 0.9, f.size * 0.8)) f.t = f.life * 0.8; // 声が 出たあとに すみの「◯れんさ」が 出たら、声のほうを 早めに しまう
    G.floats = G.floats.filter(f => f.t < f.life);
    // 第1銀河の 米あつめでは、読む所を 1つに する：お茶わんの札や「◯れんさ」が 出ている間は、上の「目標」の帯を しまう
    const calmBand = rookie() && !G.boss && (G.signOn || (G.live && !G.live.off && G.live.n >= 3) || (G.banner && G.banner.n > 0));
    G.signA = clamp(G.signA + (calmBand ? dt * 6 : -dt * 5), 0, 1);
    for (const l of G.links) l.t -= dt;
    G.links = G.links.filter(l => l.t > 0);
    for (const h of G.hops) {
      h.t += dt;
      if (h.t >= h.dur && h.s.state === 'muzu') for (let i = 0; i < 3; i++) part(h.s.x, h.s.y, rnd(-70, 70), rnd(-70, 70), '#d8f4ff', 2.2, 0.3); // 星に ぴちゃっと つく
    }
    G.hops = G.hops.filter(h => h.t < h.dur);
    // ヒントは ふわっと 出して ふわっと 消す（おすたびに ちらつかないように）
    const tip = G.cut ? null : coach();
    G.tipNow = !!tip;
    if (tip) { G.tipH = tip; G.tipA = Math.min(1, G.tipA + dt * 7); G.tipOff = 0; } else { G.tipA = Math.max(0, G.tipA - dt * 6); G.tipOff += dt; }
    if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
    if (G.banner && G.mode === 'play' && !G.cut && !G.ally) dodge(G.banner, dt);
    for (const o of G.conf) {
      o.t -= dt;
      o.vy += (o.kind === 'bub' ? -30 : 230) * dt;
      o.vx *= Math.exp(-0.9 * dt);
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.rot += o.vr * dt;
    }
    G.conf = G.conf.filter(o => o.t > 0);
    if (G.live) { G.live.t += dt; if (G.live.t > 1.3) G.live = null; }
    if (G.glow) { G.glow.t += dt; if (G.glow.t > 2.2) G.glow = null; }
    updateToast(dt);
    updateHud(dt);
    G.eatP = Math.max(0, G.eatP - dt * 5);
    G.rankT = Math.max(0, G.rankT - dt);
    G.wow = Math.max(0, G.wow - dt);
    G.loom = Math.max(0, G.loom - dt);
    p.grow = Math.max(0, p.grow - dt);
    G.warp = Math.max(0, G.warp - dt);
    p.eat = quiet() ? 0 : G.eatP;
    if (G.eatSum > 0 && (G.eatIdle += dt) > 0.3) { // 食べおわったら、まとめて 何つぶ 入ったか 見せる
      if (G.eatSum >= 6 && G.mode === 'play' && !G.cut /* ボスの 名のりの うしろには 出さない */ && G.vac <= 0 && G.vacN === 0) {
        // おにぎりの 左右・ななめ・上下のうち、星に まったく かからない所にだけ 出す（画面の まん中の側の よこが 先）。どこも ふさがっていれば 出さない（米のバーが 光るので、入ったことは 分かる）
        const say = '+' + G.eatSum + 'つぶ', size = 15 + Math.min(10, G.eatSum * 0.12), w = textW(say, size), r = p.r * 1.3 + 12, d = r + w / 2, side = p.x > W / 2 ? -1 : 1, v = r + size * 0.6;
        const at = [[side * d, -4], [-side * d, -4], [side * d, -44], [-side * d, -44], [side * d, 40], [-side * d, 40], [0, -v], [0, v]].map(o => [p.x + o[0], p.y + o[1]])
          .find(o => o[0] > w / 2 + 10 && o[0] < W - w / 2 - 10 && o[1] > Math.max(topY(size), G.coachB + size) && o[1] < Math.min(botY(size), G.coachT - size) && !hides(o[0], o[1], w, size) && !onLive(o[0], o[1], w, size)
            && !G.foes.some(f => Math.abs(f.x - o[0]) < w / 2 + 40 && Math.abs(f.y - o[1]) < size / 2 + 40));
        if (at) float(say, at[0], at[1], size, '#ffffff', { rot: 0, life: 0.9, vy: -4, amb: true, clear: true });
      }
      G.eatSum = 0;
    }
    G.zoom = G.zoom < 0.001 ? 0 : G.zoom * Math.exp(-6 * dt);
    const hz = G.mode === 'play' && !G.cut && p.hold && p.sad <= 0 ? p.m : 0;
    G.hz += (hz - G.hz) * Math.min(1, dt * (hz > G.hz ? 5 : 16)); // ためると じわっと よって、はなすと ぱっと もどる
    G.shake = Math.max(0, G.shake - dt * 26);
    G.flash = Math.max(0, G.flash - dt * 1.1);
  }

  // ===== 描画 =====
  let glowCv = null;
  function riceGlow() { // 米の うしろの 金色の光。ふちが ぼけた絵を 1回だけ作って 使い回す
    if (glowCv) return glowCv;
    glowCv = document.createElement('canvas');
    glowCv.width = glowCv.height = 68;
    const c = glowCv.getContext('2d'), g = c.createRadialGradient(34, 34, 0, 34, 34, 34);
    // 紫の空に うすい黄色が 広く かさなると 茶色く にごるので、米の すぐまわりだけを こい金色で ふちどり、外がわは すぐに 消す
    g.addColorStop(0, 'rgba(255,214,64,.95)');
    g.addColorStop(0.34, 'rgba(255,214,64,.85)'); // ひろすぎると、米つぶが 目玉やきのように 見える
    g.addColorStop(0.5, 'rgba(255,220,90,.22)');
    g.addColorStop(1, 'rgba(255,226,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 68, 68);
    return glowCv;
  }
  function render(t) {
    const c = ctx, k = S * DPR;
    c.setTransform(k, 0, 0, k, 0, 0);
    if (bg) c.drawImage(bg, 0, 0, W, H); else { c.fillStyle = '#1b1440'; c.fillRect(0, 0, W, H); }
    if (G.mode === 'zukan') return;
    if (!G.lite) drawAmb(c, G.mode === 'title' ? 0 : G.kind === 'story' ? G.si : G.st.amb || 5, t, W, H);
    c.save();
    if (G.shake > 0.2 && !calm) c.translate(rnd(-1, 1) * G.shake * 0.6, rnd(-1, 1) * G.shake * 0.6);
    if (G.zoom > 0 && !calm) { c.translate(G.zx, G.zy); c.scale(1 + G.zoom, 1 + G.zoom); c.translate(-G.zx, -G.zy); }
    if (G.hz > 0.02 && !calm) { const z = 1 + G.hz * 0.025; c.translate(p.x, p.y); c.scale(z, z); c.translate(-p.x, -p.y); } // 板や ゲージは うごかさない
    const pull = p.hold && p.sad <= 0;

    if (G.warp > 0) drawWarp(c);
    if (G.boss && !G.lite && (G.mode === 'play' || G.mode === 'down')) drawBossAir(c, G.boss);
    if (G.far && G.mode !== 'over') drawFar(c, t);
    if (G.wind > 0) drawWind(c, t);
    if (G.mode === 'title' && Save.d.za && G.dBot - G.dTop > 150) drawTitleZa(c, t);
    if (G.glow && G.mode !== 'over') drawZaLines(c, G.glow.P, G.glow.t * 14, clamp((2.2 - G.glow.t) * 1.2, 0, 1) * 0.75, t, 1.15); // 星の顔や 米より 目立たないように、線は 細く うすめに
    if ((((pull && G.vac > 0) || G.slip) && G.mode === 'play') || (feast() && !G.boss.gulp)) drawVac(c, t);
    if (pull) drawPull(c, t);
    if (G.peek && G.mode !== 'over') drawPeek(c, G.peek, t, W);
    if (G.ally && G.mode !== 'over') for (const a of G.ally.list) drawAlly(c, a, G.ally.t - a.at, t);
    if (G.nose && G.mode !== 'down') for (const n of G.nose) drawNose(c, n, t); // ボスの大くしゃみの あいだは しまう（止まった 鼻の穴に さけび声が 重なるため）
    for (const f of G.foes) if (f.kind === 'hole') drawFoe(c, f, t);
    for (const l of G.links) {
      c.strokeStyle = 'rgba(230,220,255,' + clamp(l.t * 1.6, 0, 0.9) + ')';
      c.lineWidth = 2.5;
      c.setLineDash([4, 6]);
      c.beginPath();
      c.moveTo(l.a.x, l.a.y);
      c.quadraticCurveTo((l.a.x + l.b.x) / 2, Math.min(l.a.y, l.b.y) - 50, l.b.x, l.b.y);
      c.stroke();
      c.setLineDash([]);
    }
    if (G.mode === 'end') drawEnd(c, t);
    if (G.boss) {
      if (G.mode === 'down' && !G.boss.boom) drawHush(c, G.boss);
      if (G.boss.tele > 0) drawWarn(c, G.boss, t);
      if (G.predB > 0 || G.predM) { // くしゃみが とどく時は、ボスの まわりが 光る
        c.strokeStyle = 'rgba(255,208,216,' + (0.55 + 0.35 * Math.sin(t * 10)) + ')';
        c.lineWidth = 5;
        c.beginPath(); c.arc(G.boss.x, G.boss.y, G.boss.r * 1.32 + 5, 0, TAU); c.stroke();
      }
      drawBoss(c, G.boss, t);
      const b = G.boss;
      if (b.stun > 0 && G.mode !== 'down') for (let i = 0; i < 4; i++) { // 頭の上を 星が まわる
        const a = t * 5 + i / 4 * TAU;
        txt(c, '★', b.x + Math.cos(a) * b.r * 0.85, b.y - b.r * 0.95 + Math.sin(a) * 11, 17 + Math.sin(a) * 4, '#ffe36b', '#4b1d5e');
      }
      if (G.mode === 'down' && !b.boom) drawSync(c, t);
    }
    if (G.mode === 'play') drawSelf(c, false);
    for (const s of G.stars) if (s.state === 'out') drawStar(c, s, t); // スッキリして きえていく星は、まだ いる星と 米つぶの うしろに かく（出たばかりの米を かくさないように）
    // 米つぶ（はじめての人には、ひろうものだと 分かるように うしろを 光らせる）
    if (G.rice.length && G.mode === 'play' && rookie()) {
      const g = riceGlow();
      c.globalAlpha = 0.85 + 0.15 * Math.sin(t * 6); // 光を たさずに ぬる（米が かたまった所が 白く とばないように）
      for (const r of G.rice) c.drawImage(g, r.x - 17, r.y - 17, 34, 34);
      c.globalAlpha = 1;
    }
    if (G.rice.length && !G.lite) { // はやく とんでいる米は 尾をひく（すいこむ いきおいが 見えるように）
      c.strokeStyle = 'rgba(255,255,255,.4)';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      for (const r of G.rice) if (r.vx * r.vx + r.vy * r.vy > 32000) { c.moveTo(r.x, r.y); c.lineTo(r.x - r.vx * 0.055, r.y - r.vy * 0.055); }
      c.stroke();
    }
    for (const r of G.rice) {
      if (r.t < 2.5 && Math.floor(t * 10) % 2) continue;
      const z = r.v > 3 ? 1.5 : r.v > 1 ? 1.22 : 1;
      c.save();
      c.translate(r.x, r.y);
      c.rotate(r.a + t * 1.5);
      c.fillStyle = '#ffffff';
      c.strokeStyle = 'rgba(120,80,120,.55)';
      c.lineWidth = 0.9;
      c.beginPath();
      c.ellipse(0, 0, 5.6 * z, 3.1 * z, 0, 0, TAU);
      c.fill();
      c.stroke();
      c.restore();
    }
    for (const f of G.foes) if (f.kind === 'bowl') drawBowlGlow(c, f, t);
    // いま くしゃみしている星、ムズムズの星ほど 手前に かく（こみあっていても、だれが 何をしているか 分かるように）
    for (const st of ['idle', 'muzu', 'sneeze']) for (const s of G.stars) if (s.state === st) drawStar(c, s, t);
    if (G.hops.length) { // くしゃみの しぶきが、うつる星へ とんでいく
      c.fillStyle = '#d8f4ff';
      c.beginPath();
      for (const h of G.hops) for (let i = 0; i < 4; i++) {
        const q = h.t / h.dur - i * 0.13;
        if (q < 0) continue;
        const dx = h.s.x - h.x, dy = h.s.y - h.y, d = Math.max(1, Math.hypot(dx, dy)), k = Math.sin(q * Math.PI) * h.bend, x = h.x + dx * q - dy / d * k, y = h.y + dy * q + dx / d * k, r = 4.6 - i * 0.95;
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
      c.fill();
    }
    drawWaves(c); // おにぎり・ボスのゲージ・ふきだしは この上に かく（くしゃみの波で 自分や ゲージの ふえ方が かくれないように）
    if (G.boss && G.mode === 'play' && G.boss.y > 62 && !G.cut) drawBossBar(c, G.boss, t); // ボスが 画面に入ってから 出す
    if (G.tour && G.tour.lead && G.tour.lead.state === 'idle') drawFlag(c, G.tour.lead, t);
    if (G.peek && G.mode === 'play') drawPeekSay(c, G.peek, W);
    const menu = G.mode === 'pause' || G.mode === 'pick' || G.mode === 'over'; // 前に 説明や ボタンが 出ている時は、うしろの文字を 出さない（すけて 重なるため）
    if (G.boss && G.boss.say && !menu) { // にげる時の すてぜりふは、ボスが 上へ 消えても 読める所に のこす
      const o = G.boss.say, y = G.boss.y + G.boss.r + 48;
      drawSay(c, o.s, G.boss.x, G.overT > 0 ? Math.max(y, TOP + 78) : y, Math.min(o.t * 6, (2.4 - o.t) * 4), W);
    }
    if (G.ally && !menu) for (const a of G.ally.list) drawAllySay(c, a, G.ally.t - a.at, W);
    c.fillStyle = '#1d1214';
    c.strokeStyle = 'rgba(255,220,170,.75)';
    c.lineWidth = 0.9;
    for (const e of G.pep) {
      c.beginPath();
      c.arc(e.x, e.y, 3.3, 0, TAU);
      c.fill();
      c.stroke();
    }
    G.signOn = false; // お茶わんの札を いま 出しているか
    for (const f of G.foes) {
      if (f.kind === 'hole') continue;
      drawFoe(c, f, t);
      const ty = f.y + (f.up ? -51 : 51);
      if (f.kind === 'bowl' && f.x > 18 && f.x < W - 18 && signReady() && ty + 14 < G.coachT && ty - 14 > G.coachB && G.mode === 'play' && !G.cut && Math.hypot(f.x - p.x, ty - (f.up ? p.y : p.y - p.r)) > 105 && !textAt(clamp(f.x, 58, W - 58), ty, 100, 17)) { // はじめての人には 何なのか その場で 書く
        const x = clamp(f.x, 58, W - 58);
        G.signOn = true;
        c.fillStyle = '#ffe36b'; // 星の上に 来ても 読めるように、色のついた 札にする
        rr(c, x - 54, ty - 13, 108, 25, 12);
        c.fill();
        txt(c, 'うつすと 米!', x, ty, 16, '#4b1d5e', null);
      }
    }
    if (G.mode !== 'over' && G.mode !== 'end') {
      if (G.streak >= 2 && G.mode === 'play') drawStreak(c, t);
      if (G.mode === 'play' && !(G.ready && !G.prac)) drawSelf(c, true); // 始まりを 待つ間は drawYou の 輪が 出ている
      drawOnigiri(c, p, t, G.perks);
      if (G.shield > 0) { c.strokeStyle = 'rgba(159,224,184,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, p.r * 1.3, 0, TAU); c.stroke(); }
      if (pull) drawArc(c, t);
      if (G.prac && G.mode === 'play') drawGuide(c, t);
      else if (G.ready && G.mode === 'play' && !p.hold && !G.cut) drawYou(c, t);
      if (G.mode === 'title') drawDemo(c, t);
    }
    for (const a of G.parts) {
      c.globalAlpha = clamp(a.t / a.life, 0, 1);
      c.fillStyle = a.col;
      c.beginPath();
      c.arc(a.x, a.y, a.r, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    for (const o of G.conf) drawConf(c, o);
    if (G.dark > 0) drawDark(c);
    if (G.fever > 0) drawFever(c, t);
    else { drawHeat(c); drawLast(c); }
    if (!menu) for (const f of G.floats) {
      const q = f.t / f.life, al = q > 0.8 ? clamp((1 - q) / 0.2, 0, 1) : 1, z = (f.t < 0.1 ? 0.5 + f.t * 7 : Math.max(1, 1.2 - (f.t - 0.1) * 2)) * (0.5 + 0.5 * al); // 消える時は、こいまま 小さくなって、さいごに すばやく うすくなる（半とうめいの 黄色い字が 紫の空に 長く のこると、茶色く にごって 読みにくいため）
      if (f.amb && G.banner && onBanner(f, G.banner)) continue; // 「◯れんさ」などの 大きい文字の うしろには、小さい声を 出さない
      c.save();
      c.globalAlpha = Math.min(1, al * 2.5);
      c.translate(f.x, f.y);
      c.rotate(f.rot);
      c.scale(z, z);
      if (f.tag) { // 星の上に 来ても 読めるように、うしろに 板をしく
        c.fillStyle = 'rgba(12,6,32,.72)';
        rr(c, -f.w / 2 - 11, -f.size * 0.82, f.w + 22, f.size * 1.64, f.size * 0.8);
        c.fill();
      }
      txt(c, f.s, 0, 0, f.size, f.col, '#3a1a4a');
      c.restore();
    }
    if (G.mode === 'down' && G.boss && !G.boss.boom) drawSyncText(c);
    c.restore();
    c.globalAlpha = 1;
    if (G.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + clamp(G.flash, 0, 1) * (calm ? 0.35 : 1) + ')'; c.fillRect(0, 0, W, H); }
    if (G.mode !== 'title' && G.mode !== 'over' && G.mode !== 'end' && G.mode !== 'pick') drawHud(c, t);
    else if (G.mode === 'end') drawTalk(c, t); // バッジなどの おしらせだけ出す
    if (G.cut && G.mode !== 'pause') {
      drawCut(c, G.cut, t, W, H);
      if (canSkip()) txt(c, 'タップで とばす', W / 2, H * 0.42 + 172, 15, '#e2d9fa', '#2a0a2e');
    }
  }
  // ボスの 名のりは、前にも 会った人（やり直しの人や、スッキリさせたことが ある人）なら タップで とばせる
  const canSkip = () => !!G.cut && !!G.boss && G.mode === 'play' && G.cut.t > 0.6 && (G.fail > 0 || !!Save.d.seen[G.boss.id]);
  const skipCut = () => { if (canSkip()) G.cut.dur = Math.min(G.cut.dur, G.cut.t + 0.2); }; // 帯が しゅっと とじる分だけ のこす

  // くしゃみの波（自分や ボスは ギザギザの輪、星は 光る けむりの輪）。いちどに たくさん 出ている時は、星の波を うすくして 顔を 見せる
  // 星の波は さきに、おにぎりの 目印の輪の 中を ぬいて かく。そのあとで 自分の くしゃみなどの 大きい波を 上に かく
  function drawWaves(c) {
    if (!G.waves.length) return;
    c.save();
    if (G.mode === 'play') {
      c.beginPath();
      c.rect(-60, -60, W + 120, H + 120);
      c.moveTo(p.x + p.r * 1.3 + 10, p.y);
      c.arc(p.x, p.y, p.r * 1.3 + 10, 0, TAU);
      c.clip('evenodd');
    }
    drawWaveSet(c, false);
    c.restore();
    drawWaveSet(c, true);
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }
  // 星の くしゃみの波：ふちの ぼけた もくもくの輪。線で かくと、紫の空では 茶色い らくがきに 見えるので、光る けむりの 絵を 色ごとに 1回だけ作って 使い回す
  const PUFF_R = 58, puffs = {}; // PUFF_R：絵の中での 輪の 半径（ここが くしゃみの とどく所に あう）
  function puff(col) {
    if (puffs[col]) return puffs[col];
    const v = document.createElement('canvas');
    v.width = v.height = 160;
    const x = v.getContext('2d'), MIST = [205, 232, 255], own = (shade(col, 0.2).match(/\d+/g) || MIST).slice(0, 3), rgb = MIST.map((m, i) => Math.round(m * 0.68 + own[i] * 0.32)).join(','); // 黄色や ピンクの ままだと、紫の空で 茶色く にごる。水しぶきの 白っぽい 水色に、星の色を すこしだけ まぜる
    const dot = (a, b, r, al) => {
      const g = x.createRadialGradient(a, b, 0, a, b, r);
      g.addColorStop(0, 'rgba(' + rgb + ',' + al + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g;
      x.fillRect(a - r, b - r, r * 2, r * 2);
    };
    dot(80, 80, 60, 0.12);
    for (let i = 0; i < 17; i++) dot(80 + Math.cos(i / 17 * TAU) * 48, 80 + Math.sin(i / 17 * TAU) * 48, i % 2 ? 21 : 25, 0.36); // すきまなく 重ねる（まばらだと、光の つぶが ならんだ 輪に 見えるため）
    puffs[col] = v;
    return v;
  }
  function drawWaveSet(c, big) {
    const many = quiet() ? clamp(1.35 - G.waves.length * 0.05, 0.5, 1) : clamp(1.3 - G.waves.length * 0.08, 0.4, 1);
    for (const w of G.waves) {
      if (w.big !== big) continue;
      const q = w.t / w.dur, R = w.R * (1 - Math.pow(1 - q, 3));
      if (!big) {
        if (R < 2) continue;
        const near = !quiet() && Math.hypot(w.x - p.x, w.y - p.y) < w.R + p.r * 1.3 ? 0.5 : 1, z = R / PUFF_R; // おにぎりに かかる 星の波は、もっと うすくする
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = (1 - q) * Math.min(1, R / 36) * (quiet() ? 0.6 : 0.75) * many * near; // 出はじめの 小さい時は うすくして、くしゃみの顔を 見せる
        c.translate(w.x, w.y);
        c.rotate(w.seed + q * 0.3);
        c.scale(z, z);
        c.drawImage(puff(w.col), -80, -80, 160, 160);
        c.restore();
        continue;
      }
      if (R < 2) continue;
      // 大きい波：出た時は ギザギザ、ひろがるほど まるい輪になって、細くなって 消える
      // 黄色を 半とうめいで 紫の空に かさねると 茶色や ピンクに にごるので、色は こいままにして 太さで 消す（まるい輪なら、細くなっても ひびわれに 見えない）
      const n = Math.max(22, Math.round(w.R / 6)), k = Math.max(0, 1 - q * 2.2), dip = 1 - Math.min(0.14, 22 / R) * k, soft = quiet() ? 0.7 : 0.95;
      if (!quiet() && !G.lite) { // 輪の すぐ内がわだけ、白く ふわっと 光らせる（まん中の 星の顔は そのまま 見せる）
        const g = c.createRadialGradient(w.x, w.y, R * 0.62, w.x, w.y, R);
        g.addColorStop(0, 'rgba(255,250,240,0)');
        g.addColorStop(1, 'rgba(255,250,240,' + (0.24 * (1 - q)).toFixed(3) + ')');
        c.globalAlpha = 1;
        c.fillStyle = g;
        c.beginPath(); c.arc(w.x, w.y, R, 0, TAU); c.fill();
      }
      c.globalAlpha = soft * Math.min(1, (1 - q) * 3);
      c.strokeStyle = w.col;
      c.lineWidth = (quiet() ? 4 : w.R > 200 ? 9 : 7.5) * Math.pow(1 - q, 1.2) + 0.8;
      c.lineJoin = 'round';
      c.beginPath();
      if (k <= 0) c.arc(w.x, w.y, R, 0, TAU);
      else for (let i = 0; i < n * 2; i++) {
        const a = i / (n * 2) * TAU + w.seed, z = R * (i % 2 ? dip : 1); // 大きい輪は ギザギザを ふやして 浅くする（おなじ数の ままだと、切れた 折れ線に 見えるため）
        c.lineTo(w.x + Math.cos(a) * z, w.y + Math.sin(a) * z);
      }
      c.closePath();
      c.stroke();
    }
  }
  // これまでで いちばん大きい くしゃみ座は、タイトルの夜空に のこる
  let tz = null;
  function drawTitleZa(c, t) {
    const Z = Save.d.za, key = Math.round(G.dTop) + '/' + Math.round(G.dBot);
    if (!tz || tz.Z !== Z || tz.key !== key) tz = { Z, key, P: fitZa(Z, 40, G.dTop + 34, W - 80, G.dBot - G.dTop - 54) };
    drawZaLines(c, tz.P, 1e9, 0.4, t, 1);
    if (G.floats.some(f => f.me)) return; // お手本の「ハァックション!!」と 重なるので、その間は 名前を 出さない
    c.globalAlpha = 0.85;
    const s = 'あなたの「' + Z.name + '」' + Z.n + 'れんさ';
    txt(c, s, W / 2, G.dTop + 14, Math.min(13.5, 370 / s.length), '#cfe4ff', '#2a1a50');
    c.globalAlpha = 1;
  }
  // 銀河に とびこむ：星が 外へ ながれて、だんだん とまる
  function drawWarp(c) {
    const z = clamp(G.warp / WARP, 0, 1), k = 1 - z * z * z, x = W / 2, y = H * 0.42, far = Math.hypot(W / 2, H * 0.58);
    c.fillStyle = 'rgba(12,6,32,' + (0.7 * z).toFixed(3) + ')';
    c.fillRect(-30, -30, W + 60, H + 60);
    c.lineCap = 'round';
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = j ? G.st.bg[2] : '#ffffff';
      c.globalAlpha = Math.min(1, z * 1.6) * (j ? 0.75 : 0.6);
      c.lineWidth = j ? 3 : 1.8;
      c.beginPath();
      for (let i = j; i < 84; i += 2) {
        const a = i * 2.39996, d = 24 + (spreadX(i) + k * 1.5) % 1 * far, n = Math.min(d - 14, z * z * 190 * (d / far) + 1), cx = Math.cos(a), cy = Math.sin(a);
        c.moveTo(x + cx * d, y + cy * d);
        c.lineTo(x + cx * (d - n), y + cy * (d - n));
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  // 「みどり」が つづいている数だけ、おにぎりの まわりを 光がまわる（5つで さいだい。つづくほど くしゃみが 遠くへ とどく）
  function drawStreak(c, t) {
    const n = Math.min(5, G.streak), R = p.r * 1.25 + 20;
    if (n >= 5) {
      const g = c.createRadialGradient(p.x, p.y, p.r * 0.8, p.x, p.y, R + 14);
      g.addColorStop(0, 'rgba(125,255,176,' + (0.34 + 0.1 * Math.sin(t * 6)).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(125,255,176,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(p.x, p.y, R + 14, 0, TAU); c.fill();
    }
    for (let k = 3; k >= 0; k--) { // うしろに 短い 尾をひく
      c.fillStyle = k ? 'rgba(125,255,176,' + (0.4 - k * 0.1).toFixed(2) + ')' : '#c8ffdd';
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const a = t * 2.4 + i / n * TAU - k * 0.13, x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R, r = 4 - k * 0.7;
        c.moveTo(x + r, y);
        c.arc(x, y, r, 0, TAU);
      }
      c.fill();
    }
  }
  function drawWind(c, t) {
    const a = Math.min(1, G.wind * 2, (2.6 - G.wind) * 4);
    c.strokeStyle = 'rgba(255,226,170,' + 0.4 * clamp(a, 0, 1) + ')';
    c.lineWidth = 2;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const q = (spreadX(i) + t * (0.9 + i % 4 * 0.2)) % 1, x = G.windD > 0 ? q * (W + 160) - 120 : W + 120 - q * (W + 160), y = TOP + spreadY(i) * (H - TOP - BOT);
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 32 * G.windD, y - 8, x + 66 * G.windD, y + 3);
    }
    c.stroke();
  }
  // ボスのこうげきの 予告
  function drawWarn(c, b, t) {
    const q = 1 - clamp(b.tele / (b.tn || 0.95), 0, 1), a = b.atk;
    c.save();
    c.strokeStyle = 'rgba(255,95,120,' + (0.45 + 0.4 * Math.abs(Math.sin(t * 14))) + ')';
    c.fillStyle = 'rgba(255,95,120,.1)';
    c.lineWidth = 3;
    if (b.aim) {
      c.lineWidth = 5;
      c.setLineDash([12, 9]);
      c.lineDashOffset = -t * 90;
      c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.aim.x, b.aim.y); c.stroke();
      c.setLineDash([]);
      c.beginPath(); c.arc(b.aim.x, b.aim.y, b.r * (1.7 - q * 0.6), 0, TAU); c.fill(); c.stroke();
      txt(c, 'よけろ!', b.aim.x, b.aim.y, 20, '#ffd0d8', '#5a1030');
    } else {
      const R = a === 'yawn' ? 240 : a === 'suck' ? b.r + 110 * (1 - q) : b.r + 60 * q;
      c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.fill(); c.stroke();
    }
    c.restore();
    txt(c, '!', b.x + (b.x + b.r + 26 > W ? -1 : 1) * (b.r + 14), b.y - b.r * 0.5, 34 + Math.sin(t * 20) * 4, '#ff5f78', '#ffffff');
  }
  // あくびの夜：おにぎりの まわりだけ見える
  function drawDark(c) {
    const a = 0.86 * Math.min(1, G.dark * 1.6, (4.2 - G.dark) * 3 + 0.05), g = c.createRadialGradient(p.x, p.y, 70, p.x, p.y, 210);
    g.addColorStop(0, 'rgba(6,2,22,0)');
    g.addColorStop(1, 'rgba(6,2,22,' + clamp(a, 0, 1) + ')');
    c.fillStyle = g;
    c.fillRect(-20, -20, W + 40, H + 40);
  }
  // 連鎖が のびるほど、画面の ふちが 色づく（1つ うつるたびに ふわっと 明るくなる）
  function drawHeat(c) {
    const L = G.live;
    if (!L || L.n < 5 || G.mode !== 'play' || G.cut || G.lite || calm) return;
    const a = Math.min(0.32, (L.n - 4) * 0.028) * clamp((1.3 - L.t) * 2.5, 0, 1) * (1 + Math.max(0, 0.2 - L.t) * 2.5), col = L.n >= 14 ? '255,120,170' : L.n >= 9 ? '255,170,60' : '255,220,100';
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.62);
    g.addColorStop(0, 'rgba(' + col + ',0)');
    g.addColorStop(1, 'rgba(' + col + ',' + a.toFixed(3) + ')');
    c.fillStyle = g;
    c.fillRect(-30, -30, W + 60, H + 60);
  }
  // のこり5秒は、1秒ごとに ふちが 赤く 光る。「さいごの 1ぱつ!」の あいだは 金色のまま（左上の 数字を 見なくても 分かるように）
  function drawLast(c) {
    if (G.mode !== 'play' || G.ready || G.prac || G.cut || G.lite || calm || G.time > 5 || G.overT > 0 || (G.one && G.one.st !== 'aim')) return;
    const gold = G.time <= 0, a = gold ? 0.3 : 0.08 + 0.26 * (1 - (Math.ceil(G.time) - G.time)), col = gold ? '255,215,90' : '255,80,105';
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.62);
    g.addColorStop(0, 'rgba(' + col + ',0)');
    g.addColorStop(1, 'rgba(' + col + ',' + a.toFixed(3) + ')');
    c.fillStyle = g;
    c.fillRect(-30, -30, W + 60, H + 60);
  }
  function drawFever(c, t) {
    const a = Math.min(1, G.fever, (8 - G.fever) * 4), g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(255,225,60,' + 0.4 * a + ')');
    g.addColorStop(0.25, 'rgba(255,225,60,' + 0.06 * a + ')');
    g.addColorStop(0.75, 'rgba(255,225,60,' + 0.06 * a + ')');
    g.addColorStop(1, 'rgba(255,225,60,' + 0.4 * a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff07a';
    c.globalAlpha = 0.75 * a;
    c.beginPath();
    for (let i = 0; i < 38; i++) {
      const x = ((spreadX(i) + t * 0.09) % 1) * (W + 20) - 10 + Math.sin(t * 3 + i) * 8, y = ((spreadY(i) + t * (0.14 + (i % 5) * 0.03)) % 1) * H, r = 2 + i % 3;
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
    c.fill();
    c.globalAlpha = 1;
  }

  function drawPull(c, t) {
    const gR = gravR();
    const rings = quiet() ? 0 : 4; // お手本では、くしゃみが とどく 点線の輪だけを 見せる
    c.lineWidth = 1.5;
    for (let i = 0; i < rings; i++) { // 吸いこまれる輪
      const q = 1 - ((t * 0.8 + i / 4) % 1);
      c.strokeStyle = 'rgba(190,220,255,' + 0.34 * (1 - q) + ')';
      c.beginPath();
      c.arc(p.x, p.y, p.r + (gR - p.r) * q, 0, TAU);
      c.stroke();
    }
    if (p.m < 0.09) return;
    const perf = p.m >= zone(), R = reach(p.m);
    // 「みどりで はなす」と 教えているので、はなし時の 色は どこも みどりに そろえる
    c.fillStyle = perf ? 'rgba(93,255,160,.17)' : 'rgba(255,255,255,.08)';
    c.strokeStyle = perf ? '#7dffb0' : 'rgba(255,255,255,.75)';
    c.lineWidth = perf ? 3.5 : 1.8;
    c.setLineDash([7, 7]);
    c.lineDashOffset = -t * 30;
    c.beginPath();
    c.arc(p.x, p.y, R, 0, TAU);
    c.fill();
    c.stroke();
    c.setLineDash([]);
    if (G.web && !quiet()) { // うつる予想が 星座になる（タイトルの お手本では 線を 出さない）
      c.strokeStyle = perf ? 'rgba(190,255,215,.9)' : 'rgba(200,225,255,.6)';
      c.lineWidth = 1.6;
      c.beginPath();
      for (const e of G.web) { c.moveTo(e[0].x, e[0].y); c.lineTo(e[1].x, e[1].y); }
      c.stroke();
    }
  }
  function drawArc(c, t) {
    const R = p.r * 1.25 + 9, a0 = -Math.PI / 2, z = zone();
    c.lineCap = 'butt';
    c.lineWidth = 6;
    c.strokeStyle = 'rgba(10,5,30,.55)';
    c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
    c.strokeStyle = '#4fe08d'; // ここまで ためたら はなす
    c.beginPath(); c.arc(p.x, p.y, R, a0 + TAU * z, a0 + TAU); c.stroke();
    c.strokeStyle = p.m >= z ? (Math.floor(t * 12) % 2 ? '#eafff2' : '#5dffa0') : '#ff8fa0';
    c.lineWidth = p.m >= z ? 8.5 : 6;
    c.beginPath(); c.arc(p.x, p.y, R, a0, a0 + TAU * Math.min(0.999, p.m)); c.stroke();
    const ride = rideChain();
    if (ride) { // 連鎖に のれる間は 水色の輪で 知らせる（みどりは「はなす」の色なので 分ける）
      c.strokeStyle = 'rgba(143,228,255,' + (0.5 + 0.4 * Math.sin(t * 18)) + ')';
      c.lineWidth = 3;
      c.beginPath(); c.arc(p.x, p.y, R + 7, 0, TAU); c.stroke();
    }
    // 上や下の はしに いる時は、HUDや ゲージに かくれない がわへ 文字をうつす
    const B = G.mode === 'play' ? G.boss : null;
    const high = p.y - R - 26 < TOP || (!!B && p.y > B.y && p.y - R - 26 < B.y + B.r + 30 && Math.abs(p.x - B.x) < 150), bottom = p.y + R + 26 > Math.min(H - BOT, G.coachT); // 下に ヒントが 出ている時は、その板にも かからないように
    const yw = high ? p.y + R + 16 : p.y - R - 14, yp = high ? p.y + R + 39 : bottom ? p.y - R - 39 : p.y + R + 16;
    // （ボスの すぐ下に いる時も、ボスの ムズムズゲージに 重ならないように、文字は 下に 出す）
    if (B && teaching(B) && tipHits() && !canStop()) return; // 止めかたの ヒントを 読ませる
    if (B &&(G.predB > 0 || G.predM)) { // ボスに とどく時は、れんさ数より「どれだけ ひびくか」を 見せる
      const last = !G.predM && B.hp + G.predB >= B.max - 0.01, s = G.predM ? 'マスクが とれそう!' : last ? 'これで 出るかも!' : 'ボスに +' + Math.max(1, Math.round(G.predB / B.max * 100)) + '%?';
      txt(c, s, clamp(p.x, 92, W - 92), yp, 19 + G.predP * 4, last ? '#ffe36b' : '#ffc4d0', '#3a1a4a');
    } else if (B && rookie() && G.pred > 0 && B.y > 62) txt(c, 'ボスに とどかない', clamp(p.x, 78, W - 78), yp, 15, '#cfe0ff', '#3a1a4a');
    else if (G.pred > 0 && G.mode === 'play') txt(c, ride ? 'のれる! +' + G.pred : G.pred + 'れんさ?', clamp(p.x, 50, W - 50), yp, 14 + Math.min(8, G.pred * 0.5) + G.predP * 5, ride ? '#8fe4ff' : '#ffffff', '#3a1a4a');
    else if (rookie() && !first() && !G.prac && !G.boss && G.mode === 'play' && p.m > 0.35 && !G.chains.length) txt(c, '輪の中に 星が いない', clamp(p.x, 86, W - 86), yp, 15, '#cfe0ff', '#3a1a4a');
    // はじめての人が だれにも とどかない所で ためている時は、行く方を 矢印で 見せる（ボス戦では ボス、ふだんは いちばん近い星）
    if (rookie() && !G.prac && G.mode === 'play' && (G.away || p.m > 0.2) && !G.chains.length && (B ? B.y > 62 && !(G.predB > 0) && !G.predM : !G.pred)) {
      let to = B;
      if (!B) for (const s of G.stars) if (s.state === 'idle' && (!to || Math.hypot(s.x - p.x, s.y - p.y) < Math.hypot(to.x - p.x, to.y - p.y))) to = s;
      if (to) {
        const an = Math.atan2(to.y - p.y, to.x - p.x), sn = Math.sin(an), side = high ? sn > 0.5 : bottom ? sn < -0.5 : Math.abs(sn) > 0.5; // 「はっ…」や れんさ数の 文字が ある がわなら、文字の 外に出す
        const d = R + (side ? high || bottom ? 62 : 44 : 24) + Math.sin(t * 9) * 5;
        drawArrow(c, p.x + Math.cos(an) * d, p.y + Math.sin(an) * d, an, G.away ? 17 : 13);
      }
    }
    if (p.lim > 0.12 && G.mode === 'play' && !canStop()) { // もうすぐ ひっこむ。ふるえる文字で せかす
      txt(c, 'げんかい! はなせ!', clamp(p.x, 112, W - 112) + (calm ? 0 : Math.sin(t * 60) * 2), yw, 23, Math.floor(t * 14) % 2 ? '#ffffff' : '#8dffb8', '#3a1a4a');
      return;
    }
    // 大すいこみの 間は「おさえろ!」と 逆のことを 言わない
    // はじめての第1銀河で、まだ みどりで うつせていない人には、「はっ…」の かわりに、いつまで おさえるのかを おにぎりの すぐそばで 言う（下のゲージは 目から 遠いため）
    const till = first() && rookie() && !G.learn && !G.boss && !keepOn();
    const w = p.m >= z ? G.vac > 0.3 || (keepOn() && G.rice.length) ? 'すいこみ中!' : keepOn() ? '' : 'いま はなせ!' : till && p.m > 0.3 ? 'みどりまで…' : p.m > 0.55 ? 'はぁ…っ' : p.m > 0.3 ? 'はっ…' : p.m > 0.12 ? 'は…' : '';
    if (canStop()) txt(c, 'いま はなすと とまる!', clamp(p.x, 118, W - 118), yw, 21, Math.floor(t * 12) % 2 ? '#ffffff' : '#8dffb8', '#3a1a4a');
    else if (w && !G.away && G.mode === 'play' && (p.m >= z || !textAt(clamp(p.x, 66, W - 66), yw, Math.max(60, textW(w, 17)), 17))) txt(c, w, clamp(p.x, 66, W - 66), yw, p.m >= z ? 22 : 17, p.m >= z ? '#8dffb8' : '#fff', '#3a1a4a');
  }

  // 「目標」の帯の こさ。読む所を 1つに するため、ヒントが 出ている間は しまう
  // ヒントが すっかり 消えてから（tipA が 0 に なってから）出す。うすい文字が 上と下に 2つ ならばないように
  const bandA = () => G.tipA > 0 ? 0 : !first() || G.boss ? clamp((G.tipOff - 0.5) * 5, 0, 1) : clamp((G.tipOff - 0.17) * 9, 0, 1) * (1 - G.signA); // signA：お茶わんの札や「◯れんさ」に ゆずっている 度合い（updateFx）
  // お茶わんの「うつすと 米!」の札が 出る ところか。この間は、いそがない ヒントと ゲージの せつめいを 出さない
  // 出てきた お茶わんには、1つ うつせるまで いつも 札を 付ける（みどりで 1回 うつせるまでは、お茶わんの ほうを 出さない。update の G.bowlT）
  const signReady = () => rookie() && !G.bowls;
  const bowlSign = () => signReady() && G.foes.some(f => f.kind === 'bowl' && !f.dead && f.x > 18 && f.x < W - 18);
  function drawHud(c, t) {
    const hd = G.hud, hk = hd ? clamp(hd.t / HUD_AT, 0, 1) : 0, hs = hd && hd.done ? clamp(1 - (hd.t - HUD_AT) / (HUD_T - HUD_AT), 0, 1) : 0; // hk：ムズムズの 強さ、hs：くしゃみの いきおい
    c.save(); // 左上の 表示だけを うごかす
    if (hd && !calm) {
      c.translate(151, 44);
      if (hd.done) { c.rotate(-0.045 * hs * Math.cos((1 - hs) * 13)); c.scale(1 + 0.04 * hs, 1 - 0.15 * hs); } else { c.translate(rnd(-1, 1) * hk * 1.6, rnd(-1, 1) * hk * 1.6); c.scale(1 + 0.02 * hk, 1 + 0.06 * hk); }
      c.translate(-151, -44);
    }
    c.fillStyle = 'rgba(12,6,32,.55)';
    rr(c, 8, 8, 286, 72, 14);
    c.fill();
    const fv = G.fever > 0, low = G.time <= 10 && G.mode === 'play' && !fv;
    if (hd && !fv && !low) { // 数字の かわりに、一瞬だけ 顔が 出る
      c.save();
      c.translate(45, 36);
      c.fillStyle = '#fff0c4';
      c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.fill();
      face(c, 19, hd.done ? 'sneeze' : 'muzu', hd.done ? 1 : hk, false);
      c.restore();
    } else txt(c, String(Math.ceil(G.time)), 45, 38, low ? 34 + Math.sin(t * 12) * 2 : 31, fv ? '#fff07a' : low ? '#ff7d8c' : '#ffffff', null);
    const last = G.lastSn === 1 && G.time <= 0 && G.mode !== 'down'; // その1発で ボスに 勝ったら、もう「さいご!」とは 出さない
    if (hd && hd.done && !fv && !low) txt(c, 'ハクション!', 46, 67, 12, '#ffe36b', null);
    else txt(c, fv ? 'ストップ中' : G.prac ? 'れんしゅう' : G.ready ? 'まってるよ' : last ? 'さいご!' : 'のこり秒', 45, 66, 13, fv || last ? '#fff07a' : G.prac || G.ready ? '#8dffb8' : '#e2d9fa', null);
    if (!G.one && (fv || feat('pol'))) { // 花粉メーター
      const x = 302, w = 90, q = fv ? G.fever / 8 : G.pol, near = !fv && G.pol > 0.75;
      c.fillStyle = 'rgba(12,6,32,.6)';
      rr(c, x - 2, 57, w + 4, 23, 11);
      c.fill();
      c.fillStyle = fv || (near && Math.floor(t * 8) % 2) ? '#ffffff' : '#f2e23c';
      if (q > 0.01) { rr(c, x, 59, Math.max(10, w * q), 19, 9); c.fill(); }
      txt(c, fv ? '花粉 ' + Math.ceil(G.fever) : near ? 'もうすぐ花粉' : '花粉', x + w / 2, 69, 13, '#ffffff', '#5a4a10', 'center', 3.5);
    }
    if (G.one) {
      const o = G.one;
      txt(c, 'いっぱつ勝負 ' + Math.min(3, o.round + 1) + ' / 3 発め', 84, 25, 14, '#ffe36b', null, 'left');
      txt(c, 'ごうけい ' + o.score + 'れんさ', 84, 52, 21, '#ffffff', null, 'left');
    } else drawGoal(c, t);
    c.restore();
    drawGauge(c);
    if (G.mis && !G.boss) drawMis(c, G.mis);
    else if (G.prac) drawSteps(c, t);
    else if (!G.one && (G.boss || rookie()) && bandA() > 0 && (G.boss || first() || G.playT - G.t0 < 9 || G.got >= G.goal * 0.8)) { // はじめての人には、お題のかわりに 流れを見せる。第1銀河では、ヒントが ない間 ずっと 出しておく
      const b = G.boss, left = b ? Math.ceil((b.max - b.hp) / (b.max * BOSS_CAP) - 0.01) : 0; // 上限から 数えた、のこりの くしゃみの回数（いちばん うまくいった時）
      const s = b && G.mode === 'down' ? b.boom ? 'ボスを スッキリさせた!' : 'ボスの 大くしゃみが 出るぞ…!' : b ? b.masks > 0 ? 'マスクを はがそう! あと ' + b.masks + 'まい' : b.hp > 0 ? 'ボスは あと ' + Math.max(1, left) + '発で 出るかも!' : 'くしゃみを うつして ボスを ハクション!' : G.kind === 'endless' ? '米を ためて レベルアップ' : first() && p.hold && p.m >= zone() ? 'みどりで はなす!' : G.got >= G.goal * 0.8 ? 'あと すこしで ボスが くるぞ!' : first() && !G.learn ? 'おさえて みどりで はなす → 米を ためる' : first() && rookie() ? '' : '米を ためて ボスを よびだす'; // はじめての第1銀河では、左上に いつも「米が たまると ボスが くる!」と 出ている（drawGoal）ので くりかえさない。「おさえて 米を すう」は 下の ヒント（coachAll）だけで 言う
      if (s) {
        c.globalAlpha = clamp((bandA() - 0.6) * 2.5, 0, 1); // うすい 時間を みじかく
        pill(c, 8, '目標', s, 0, '#ffe36b', 14);
        c.globalAlpha = 1;
      }
    }
    if (G.mode !== 'pause') drawTalk(c, t);
  }
  function pill(c, x, tag, s, q, col, size) { // HUDの下の 細い帯
    const y = 84, w = Math.min(W - 16, textW(s, 14) + 62);
    c.fillStyle = 'rgba(12,6,32,.6)';
    rr(c, x, y, w, 24, 12);
    c.fill();
    if (q > 0) { c.fillStyle = 'rgba(141,255,184,.35)'; rr(c, x, y, Math.max(24, w * q), 24, 12); c.fill(); }
    txt(c, tag, x + 11, y + 12.5, 13, col, null, 'left');
    let sx = x + 44;
    for (const q of s.split(/(みどり|米を すう)/)) { // 「みどり」の 字は みどり色にして、下のゲージの「はなす所」と 結びつける。「米を すう」は 米の光と おなじ 黄色
      if (!q) continue;
      txt(c, q, sx, y + 12.5, Math.min(size, (W - 74) / s.length), q === 'みどり' ? '#7dffb0' : q === '米を すう' ? '#ffe36b' : '#ffffff', null, 'left');
      sx += c.measureText(q).width;
    }
  }
  // 練習の 3つの手順。いま やることが 黄色、できたことは みどりになる
  function drawSteps(c, t) {
    const k = G.taught >= 3 ? 3 : G.taught >= 2 || G.chains.some(q => q.n > 0) ? 2 : p.m >= zone() ? 1 : 0;
    let x = 8;
    [['おさえる', 96], ['みどりで はなす', 148], ['米を すう', 104]].forEach((o, i) => {
      const on = i === k, ok = i < k;
      c.fillStyle = on ? (Math.sin(t * 7) > 0 ? '#ffe36b' : '#ffd23d') : ok ? '#8dffb8' : 'rgba(12,6,32,.6)';
      rr(c, x, 84, o[1], 25, 12);
      c.fill();
      txt(c, (ok ? '✓' : i + 1) + ' ' + o[0], x + o[1] / 2, 97, 14, on ? '#4b1d5e' : ok ? '#14503a' : '#ffffff', null);
      x += o[1] + 5;
    });
  }
  function drawMis(c, m) {
    if (m.done) {
      c.fillStyle = 'rgba(141,255,184,.92)';
      rr(c, 8, 84, 116, 24, 12);
      c.fill();
      txt(c, 'お題クリア!', 66, 96.5, 14, '#14503a', null);
      return;
    }
    const k = Math.min(1, m.t * 5);
    pill(c, 8 - (1 - k) * W, 'お題', m.text + (m.n > 1 ? '　' + m.cur + '/' + m.n : ''), m.cur / m.n, '#8dffb8', m.hit > 0 ? 15 : 14);
  }
  function drawGoal(c, t) {
    // ふだんは 銀河の名前だけ。はじめての第1銀河では、名前のかわりに 目的を いつも 出しておく（名前は 始まりに 大きく 出る）。級が 上がった時だけ、おなじ場所に 大きさを 出す
    // クリアずみの 銀河で 秒数の★を まだ取っていない人には、名前のかわりに ★に まにあう のこり秒を 出す
    const par = isStory() && !G.half && G.mode !== 'down' ? PARS[stKey()][0] : 0, race = par && Save.d.tm[stKey()] > par ? Math.ceil(par - (G.playT - G.t0)) : 0;
    const up = G.rankT > 0, s = up ? RANKS[rankOf(G.total)][1] + '級に なった!' : first() && rookie() && !G.boss ? '米が たまると ボスが くる!' : race > 0 ? 'クリアで ★：あと ' + race + '秒' : G.kind === 'endless' ? 'レベル' + (G.lv + 1) + ' ' + (G.fest ? G.fest.name : G.st.name) : (G.kind === 'ura' ? '' : '第' + (G.si + 1) + ' ') + G.st.name;
    txt(c, s, 88, 31, Math.min(16, (up ? 180 : 200) / s.length), up ? '#ffffff' : '#ffe36b', null, 'left');
    if (up) drawThing(c, rankOf(G.total), 275, 27, 10); // どれくらい でかいのかを 小さい絵で
    // ボスが出たら、同じ場所が ボスのムズムズに かわる
    const b = G.boss, id = b ? b.id : isStory() ? G.st.boss : '', w = id ? 162 : 196, q = clamp(b ? b.hp / b.max : G.got / G.goal, 0, 1);
    if (id) { // バーの先で ボスが 待っている。たまるほど ムズムズした顔になる
      c.save();
      c.translate(272, 62);
      const near = 0.24 * (1 + 0.32 * Math.sin(Math.PI * clamp(G.loom / 0.6, 0, 1)));
      c.scale(near, near);
      drawBoss(c, { B: BOSSES[id], x: 0, y: 0, r: 54, hp: q, max: 1, hit: 0, down: 0, boom: false, tele: 0, masks: b ? b.masks : BOSSES[id].masks || 0, rage: false, happy: !!b && b.boom }, G.t);
      c.restore();
    }
    c.fillStyle = 'rgba(255,255,255,.2)';
    rr(c, 88, 52, w, 20, 10);
    c.fill();
    if (!b && G.rice.length && G.goal > 0) { // まだ 吸っていない米の分を うすく 見せる（ぜんぶ 吸えば ここまで たまる）
      const q2 = clamp((G.got + G.rice.reduce((a, r) => a + r.v, 0)) / G.goal, 0, 1);
      c.fillStyle = 'rgba(255,227,107,' + (0.42 + 0.12 * Math.sin(t * 6)) + ')';
      rr(c, 88, 52, Math.max(10, w * q2), 20, 10);
      c.fill();
    }
    if (q > 0) { c.fillStyle = b ? '#ff5f78' : '#f2a23c'; rr(c, 88, 52, Math.max(10, w * q), 20, 10); c.fill(); }
    if (!b && G.eatP > 0) { c.strokeStyle = 'rgba(255,227,107,' + G.eatP + ')'; c.lineWidth = 3; rr(c, 87, 51, w + 2, 22, 11); c.stroke(); } // 米が入ると ぴかっと光る
    txt(c, b && b.boom ? 'スッキリ! 米 +' + (b.ate || 0) : b ? 'ボスのムズムズ ' + Math.floor(q * 100) + '%' : '米 ' + G.got + ' / ' + G.goal, 88 + w / 2, 62.5, 14 + (b ? 0 : G.eatP * 1.5),'#ffffff', '#4b2a5e', 'center', 3.5);
  }
  function drawGauge(c) {
    // 下のムズムズゲージ。ためていない時も、ゲージの 形と、みどりの「はなす所」が 見えるように する
    const bw = 344, bh = 19, x = (W - bw) / 2, y = H - 36, z = zone(), go = p.m >= z, gx = x + bw * (z + 1) / 2;
    c.fillStyle = 'rgba(12,6,32,.72)';
    rr(c, x - 5, y - 5, bw + 10, bh + 10, 14);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.3)';
    c.lineWidth = 1.5;
    c.stroke();
    c.fillStyle = 'rgba(255,143,160,.2)'; // ここに たまっていく
    rr(c, x, y, bw * z - 3, bh, 8);
    c.fill();
    c.fillStyle = '#35b873';
    rr(c, x + bw * z, y, bw * (1 - z), bh, 8);
    c.fill();
    if (p.m > 0.02) {
      c.fillStyle = go ? p.lim > 0.12 && Math.floor(G.t * 14) % 2 ? '#d8ffe8' : '#5dffa0' : '#ff8fa0'; // 限界の 手前では ちかちかする
      rr(c, x, y, Math.max(8, bw * p.m), bh, 8);
      c.fill();
    }
    if (p.m <= 0.02 && rookie() && G.mode === 'play') { // ためていない時は、「ムズムズ」から「はなす所」へ 光る しるしが 流れて、右へ たまっていくことを 見せる
      const say = first() && !G.boss && !G.learn && !G.sui && !G.chains.length && G.tipA <= 0 && !bowlSign(), x0 = x + (say ? 210 : 88), n = Math.floor((bw * z - (x0 - x) - 12) / 20) + (say ? 1 : 0), m = y + bh / 2;
      if (say) txt(c, 'おさえると たまる', x + 82, m + 0.5, 14, '#ffd6de', '#3a1a4a', 'left', 3); // はじめての 第1銀河だけ、何の ゲージなのかを 帯の中に 書く（しるしは そのあとに つづく）。みどりで はなして うつせたら、もう 分かっているので しまう。ヒントや お茶わんの札が 出ている間、くしゃみが うつっている間、上の帯が「おさえて 米を すう」の間も、読む所を 1つに するため 出さない
      c.lineWidth = 3;
      c.lineCap = c.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const k = calm ? 0.4 : Math.max(0, 1 - Math.abs(G.t * 9 % (n + 5) - 2 - i) / 2.5), q = x0 + i * 20;
        c.strokeStyle = 'rgba(255,190,200,' + (0.22 + 0.7 * k) + ')';
        c.beginPath(); c.moveTo(q, m - 4.5); c.lineTo(q + 5, m); c.lineTo(q, m + 4.5); c.stroke();
      }
    }
    c.strokeStyle = go ? '#ffffff' : '#8dffb8';
    c.lineWidth = 2;
    rr(c, x + bw * z, y, bw * (1 - z), bh, 8);
    c.stroke();
    txt(c, 'ムズムズ', x + 40, y + bh / 2 + 0.5, 14, '#fff', '#4b2a5e', 'center', 3.5);
    // 「はなす!」は 本当に はなす時だけ。ふだんは、みどりが「はなす所」だと いつも 書いておく
    txt(c, go && !(G.vac > 0.3) && !keepOn() ? 'はなす!' : 'はなす所', gx, y + bh / 2 + 0.5, 15, G.streak > 1 ? '#ffe36b' : '#fff', '#14503a', 'center', 4);
    // みどりを さす 小さな矢印（はじめての人と、はなし時）。ボス戦で 下に ヒントが 出ている間は、重なるので 出さない
    if ((go || rookie()) && G.mode !== 'down' && !(G.boss && G.coachT < H)) drawArrow(c, gx, H - 51 - Math.abs(Math.sin(G.t * (go ? 12 : 3))) * 3, Math.PI / 2, 8, '#8dffb8');
  }
  const heatCol = (n, t) => n >= 20 ? 'hsl(' + Math.floor(t * 400) % 360 + ',100%,75%)' : n >= 14 ? '#ff8fb0' : n >= 9 ? '#ffb03d' : '#ffe36b'; // れんさの数の 色
  function drawTalk(c, t) {
    if (G.cut) return; // ボスの 名のりの あいだは、ほかの文字を 出さない
    if (G.live && !G.live.off && G.mode === 'play' && G.live.n >= (rookie() ? 3 : 2)) { // はじめての人には、3れんさから（小さい数字を へらす）。いま つながっている連鎖の数
      const L = G.live, n = L.n, z = 1 + Math.max(0, 0.16 - L.t) * 3.2;
      const col = n >= 5 ? heatCol(n, t) : '#ffffff';
      c.save();
      c.globalAlpha = clamp((1.3 - L.t) * 9, 0, 1); // 「◯れんさ」の 大きい文字と おなじ速さで 消える
      c.translate(L.x, liveY(L.up));
      c.rotate(-0.08);
      c.scale(z, z);
      txt(c, String(n), 0, 0, 40 + Math.min(26, n * 1.3), col, '#4b1d5e');
      txt(c, L.rec ? '新記録!' : 'れんさ', 0, 34 + Math.min(12, n * 0.6), 15, L.rec ? '#8dffb8' : '#ffffff', '#4b1d5e');
      c.restore();
    }
    const o = toastOn() ? G.toast[0] : null;
    if (o && G.mode !== 'pick') { // バッジなどの おしらせ
      const q = Math.min(1, o.t * 6, (2.4 - o.t) * 5), y = 114 - (1 - q) * 14; // お題の帯（84〜108）の すぐ下
      c.save();
      c.globalAlpha = clamp(q * 2.5, 0, 1);
      c.fillStyle = '#ffe36b';
      rr(c, 24, y, W - 48, 48, 15);
      c.fill();
      txt(c, o.a, W / 2, y + 16, Math.min(17, 330 / o.a.length), '#4b1d5e', null);
      txt(c, o.b, W / 2, y + 35, Math.min(14, 340 / o.b.length), '#7a4a2a', null);
      c.restore();
    }
    const h = G.tipA > 0 ? G.tipH : null;
    if (p.y > H - (G.boss ? 170 : 180)) G.coachUp = true; // おにぎりが 下にいる時は、ヒントを上へ
    else if (p.y < H - (G.boss && H < 715 ? 185 : 220)) G.coachUp = false; // 背の低い画面の ボス戦では、上の板が おにぎりに かかる前に 下へ もどす
    const top = o ? 80 : G.mis || G.prac ? 26 : -8; // 帯が 出ていない時は、帯の場所に そのまま 出す
    const up = G.boss ? 232 + (G.boss.low || 0) : top; // 上に出す時は 帯の すぐ下に つめて、星を なるべく かくさない。 ボスがいる時は、ボスと ゲージの 下に出す
    G.coachB = h && G.tipNow && G.coachUp ? TOP + up + (h[1] ? 40 : 18) : 0; // ヒントの板の 下のはし（おにぎりの声が 板に かからないように、freeY が 見る）
    G.coachA = G.coachB ? TOP + up - 18 : 0; // 板の 上のはし（ボス戦で、星が 板の うしろに 入らないように、update が 見る）
    const base = G.boss ? H - 66 : H - 80; // 下に出す ヒントの高さ。ボス戦のほかは、ゲージの上の 矢印の分だけ 上げる
    G.coachT = h && G.tipNow && !G.coachUp ? base - (h[1] ? 43 : 18) : 1e9;
    if (h) {
      const y = (G.coachUp ? TOP + up + (h[1] ? 25 : 0) : base) + Math.sin(t * 5) * 2;
      // 星や米と 重なっても 読めるように、うしろに うすい板をしく
      c.font = '900 20px ' + FONT;
      let w = c.measureText(h[0]).width;
      if (h[1]) { c.font = '900 16px ' + FONT; w = Math.max(w, c.measureText(h[1]).width); }
      w = Math.min(W - 8, w + 28);
      c.globalAlpha = Math.min(1, G.tipA * 2.5); // うすい 時間を みじかく（黄色い字が にごらないように）
      c.fillStyle = 'rgba(12,6,32,.5)';
      rr(c, (W - w) / 2, y - (h[1] ? 41 : 16), w, h[1] ? 54 : 32, 14);
      c.fill();
      if (h[1]) txt(c, h[1], W / 2, y, 16, '#ffffff', '#3a1a4a');
      txt(c, h[0], W / 2, h[1] ? y - 25 : y, 20, '#ffe36b', '#3a1a4a');
      c.globalAlpha = 1;
    }
    const b = G.banner;
    if (b) {
      const end = clamp((b.dur - b.t) * 9, 0, 1), inn = Math.min(1, b.t * 7), big = bannerSize(b), z = (0.75 + 0.25 * end) * (0.7 + 0.3 * inn); // 出る時（inn）も 消える時（end）も、うすくせずに 大きさで 見せる（半とうめいの 黄色い字が 紫の空に かさなると、茶色く にごって 読めないため）
      c.save();
      c.globalAlpha = clamp(Math.min(b.t * 40, end * 2.5), 0, 1);
      c.translate(b.x, b.y + (1 - inn) * 30);
      c.scale(z, z);
      if (b.n >= 9 && !G.lite) { // うしろに 光の すじが ひらく
        const R = (110 + Math.min(20, b.n) * 5) * Math.min(1, b.t * 5), g = c.createRadialGradient(0, 0, 0, 0, 0, R + 1);
        g.addColorStop(0, 'rgba(255,240,170,.5)');
        g.addColorStop(1, 'rgba(255,240,170,0)');
        c.fillStyle = g;
        c.beginPath();
        for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + b.t * 0.5; c.moveTo(0, 0); c.lineTo(Math.cos(q) * R, Math.sin(q) * R); c.lineTo(Math.cos(q + 0.22) * R, Math.sin(q + 0.22) * R); }
        c.fill();
      }
      c.rotate(-0.05);
      const pop = b.n >= 9 && !calm ? 1 + Math.max(0, 0.22 - b.t) * 1.8 : 1; // どんと 出て、すっと おさまる
      txt(c, b.text, 0, 0, big * pop, b.n ? heatCol(b.n, t) : '#ffe36b', '#4b1d5e');
      if (b.sub) txt(c, b.sub, 0, big * 0.95, Math.min(19, 370 / b.sub.length), '#ffffff', '#4b1d5e');
      c.restore();
    }
  }

  // はじめての人への ひとこと。できたことは もう言わない
  // 第1銀河の 米あつめでは、1行だけに する
  function coach() {
    const h = coachAll();
    return h && first() && !G.boss ? [h[0], ''] : h;
  }
  const HOLD_TIP = 'みどりまで おさえて はなそう'; // 短いくしゃみや ちょん押しが つづく人へ。結果画面の ヒントとも そろえる
  function coachAll() {
    if (G.mode !== 'play' || G.overT > 0 || (G.banner && (G.boss || G.banner.t < 0.5))) return null;
    if (G.one) return G.one.round === 0 && G.one.st === 'aim' && !Save.d.one ? ['おさえて あつめ、みどりで はなす!', '1発めは 20秒 いない'] : null;
    if (G.ready && !G.prac && !p.hold && G.readyT <= 0 && !G.banner) return ['画面を おさえると はじまるよ', ''];
    if (G.peek && !G.peek.hit && G.peek.t > 0.4 && !Save.d.bad.peek) return ['右はしの ボスに うつすと 米!', ''];
    if (G.ally) return null; // 前のボスの 恩返しを 見せる
    if (tipHits() && (!teaching(G.boss) || canStop())) return null; // 背の低い画面では、おにぎりの 上の文字（いま はなせ! など）に ゆずる
    if (G.boss && G.boss.teach && G.boss.tele > 0) return ['こうげきが くる! いま くしゃみ!', 'ボスに とどけば 止まる'];
    // 第2銀河からも、5つの銀河を クリアするまでは、ボスに 2回 つづけて とどかなかった時だけ 近づくように 言う
    if (!rookie() && G.kind === 'story' && !Save.d.cleared && G.boss && G.bmiss >= 2 && G.boss.y > 62 && !G.boss.say && !G.chains.length && !G.floats.some(f => f.hush)) return ['もっと ボスに ちかづいて くしゃみ', ''];
    // ボスが あと1発なのに 短いくしゃみが つづいている人へ（近づく ヒントが いる時は、そちらが 先）
    if ((rookie() || stuck()) && nearWin() && G.weak >= 2 && G.tapRun < 3 && G.bmiss < 2 && !G.boss.say && !G.chains.length && !G.floats.some(f => f.hush)) return [p.hold && p.m >= zone() ? 'いま はなす!' : 'あと 1発! みどりで はなそう', ''];
    // 第2銀河から先で 負けて やり直している人にも、ちょん押しが つづいたら 第1銀河と おなじ ヒントを 出す
    if (stuck() && G.tapRun >= 3 && !G.glow && !G.chains.some(q => q.n > 0) && (!G.boss || (G.boss.y > 62 && !G.boss.say && !G.floats.some(f => f.hush)))) return [p.hold ? p.m >= zone() ? 'いま はなす!' : 'そのまま! みどりまで まとう' : HOLD_TIP, ''];
    if (!rookie() && !(G.kind === 'story' && G.si === 0)) return null;
    const mv = G.moved < 140 ? 'おさえたまま 指を動かすと いどう' : '';
    if (G.boss && G.floats.some(f => f.hush)) return null; // ボスの下に「ムズムズ +◯%」が 出ている間は、重ならないように 待つ
    if (G.boss && rookie() && G.boss.suck > 0 && !G.boss.say && !G.chains.length) return ['チャンス! ボスの そばの星に うつせ', ''];
    if (G.boss && rookie() && G.tapRun >= 3 && G.boss.y > 62 && !G.boss.say) return [p.hold ? p.m >= zone() ? 'いま はなす!' : 'そのまま! みどりまで まとう' : HOLD_TIP, ''];
    if (G.boss && rookie() && G.bmiss >= 2 && G.boss.y > 62 && !G.boss.say && !G.chains.length) return ['もっと ボスに ちかづいて くしゃみ', ''];
    if (G.boss) return rookie() && G.boss.y > 62 && !G.boss.say && !G.chains.length && G.boss.hp < G.boss.max * 0.35 ? ['ボスか、そばの星に くしゃみ!', ''] : null;
    // 米が おちたままなら、くしゃみの しかたより 先に 言う（おさえれば「そのまま! みどりまで まとう」に つづく）
    // 連鎖の とちゅうでも おなじ場所で 言う（上の帯と 下の板を 行ったり来たり させない）
    if (first() && rookie() && !G.prac && !G.glow && !p.hold && G.sui) return ['おさえて 米を すう', ''];
    // 短いくしゃみや 空ぶりが つづく人の 立て直し。ほかの どのヒントよりも 先に 出し、だれにも うつっていない くしゃみの 間も 消さない
    // （大連鎖の 星座が 光っている間は、お祝いの じゃまを しない）
    if (rookie() && !G.prac && !G.glow && !G.chains.some(q => q.n > 0)) {
      const go = p.hold && p.m >= zone();
      if (G.away) return ['指を うごかして 星へ', '']; // とどく所に 星が いない。行く方は drawArc の 矢印
      // 「みどりまで おさえる → はなす」の 流れだけを 言う
      // まだ 指を 動かしたことが ない人には、おさえている間に「動ける」ことを 先に 言う（140ほど 動かしたら、みどりの話に もどる）
      if (G.tapRun >= 3 || G.weak >= 2) return [go ? 'いま はなす!' : p.hold ? G.moved < 140 ? 'おさえたまま 指で うごける!' : 'そのまま! みどりまで まとう' : HOLD_TIP, ''];
      if (G.miss >= 2) return ['星が 輪の中に 入ってから はなそう', ''];
    }
    if (G.taught < 3 && G.chains.length) { // くしゃみが つづいている間は、いま おきていることを 言う
      if (!G.chains.some(q => q.n > 0)) return null;
      return p.hold ? ['そのまま 米を すいこめ!', ''] : ['いいぞ! くしゃみが うつってる', '出てきた米は おさえて すいこもう'];
    }
    if (G.prac && G.call > 0 && !p.hold) return ['星が よってきた! 画面を おさえよう', 'みどりに なったら はなす'];
    if (G.taught < 2) return [!p.hold ? '画面を おさえて 星を あつめよう' : p.m >= zone() ? 'いま はなす!' : 'みどりに なったら はなす!', mv];
    if (G.taught < 3) return [p.hold ? 'そのまま 米を すいこめ!' : 'おさえると 米を すいこむよ', mv];
    if (mv) return [mv, '米や 星の ほうへ うごこう'];
    if (!rookie() || G.chains.length || bowlSign()) return null;
    // いまの 遊びかたを見て、つぎに ためすことを 1つだけ言う
    if (!p.hold && G.rice.length >= 6 && (!first() || G.prac)) return ['米が のこってる! おさえて すいこもう', ''];
    if (G.sneezes >= 3 && G.best < 6) return ['星を 5つ あつめてから はなそう', ''];
    return null; // 言うことが ない時は、「目標」の帯が 出る
  }

  // ===== 操作 =====
  const keys = {};
  let pid = null, lx = 0, ly = 0;
  function press() {
    if (G.mode !== 'play' || G.cut || G.overT > 0 || (G.one && G.one.st !== 'aim')) return;
    p.hold = true;
    p.zoned = false;
    if (p.doze > 0) { // いねむり中なら、鼻ちょうちんが ぱちんと われて 目をさます
      p.doze = G.idleT = 0;
      burst(p.x + 6, p.y + 6, 10, '#c8f4ff', 150, 3);
      wave(p.x, p.y, p.r + 26, '#c8f4ff', true);
      Snd.fx('pop');
    }
  }
  // タイトルの星や おにぎりは、さわると くしゃみをする
  function titleTap(e) {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / S, y = (e.clientY - b.top) / S;
    if (Math.hypot(p.x - x, p.y - y) < Math.max(42, p.r * 1.15)) {
      if (p.sad > 0 || p.snz > 0) return;
      p.hold = true;
      p.m = 1;
      p.lim = 0.31; // すぐ はなす
      G.demoTap = true;
      Snd.sneeze(240, 0.8, 1);
      return;
    }
    let best = null, bd = 46;
    for (const s of G.stars) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (s.state === 'idle' && d < bd) { bd = d; best = s; }
    }
    if (!best) { burst(x, y, 6, '#ffffff', 90, 2.4); return; }
    if (p.hold) { p.hold = false; p.m = p.lim = 0; } // お手本の 輪と くしゃみの波が 重ならないように、お手本は いったん やめて、あとで はじめから 見せる
    const c = { n: 0, live: 0, age: 0, ride: 0, perf: false, done: false, x: best.x, y: best.y, touch: true, map: [], root: -1 };
    best.cool = 0;
    G.chains.push(c);
    infect(best, c, true, 0);
    best.t = best.t0 = 0.18;
  }
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (G.mode === 'end' && G.endT > END_SKIP) { finish(true); return; }
    if (G.mode === 'title') { titleTap(e); return; }
    if (G.mode === 'down') { syncTap(); return; }
    if (pid !== null || G.mode !== 'play') return;
    pid = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    try { cv.setPointerCapture(pid); } catch (err) { /* 無視 */ }
    skipCut();
    press();
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) { up(e); return; } // マウスを はなした合図が とどかなかった時
    if (G.mode === 'play') {
      p.tx = clamp(p.tx + (e.clientX - lx) / S * 1.35, 0, W);
      p.ty = clamp(p.ty + (e.clientY - ly) / S * 1.35, TOP, H - BOT);
      G.moved += Math.hypot(e.clientX - lx, e.clientY - ly) / S;
    }
    lx = e.clientX;
    ly = e.clientY;
  });
  const up = e => {
    if (e.pointerId !== pid) return;
    pid = null;
    if (G.mode === 'play') release();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  // ボタンの上や 画面の外で はなした時も 気づけるように（pid が のこると、つぎの 指を うけつけなくなる）
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // iPhone の 長おしの 虫めがねや、2回タップの 拡大を 出さない
  document.addEventListener('pointerdown', () => Snd.init(), true);
  document.addEventListener('pointerup', () => Snd.init(), true); // iPhone では指を離した時に音が許可される
  window.addEventListener('keydown', e => {
    if (!e.key) return; // ブラウザの じどう入力などで 名前のない キーが とどくことがある
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = true;
    if (k === ' ' && G.mode === 'play') { e.preventDefault(); Snd.init(); if (!e.repeat) { skipCut(); press(); } }
    if (k === ' ' && G.mode === 'down') { e.preventDefault(); if (!e.repeat) syncTap(); return; }
    if (k === ' ' && G.mode === 'end' && G.endT > END_SKIP) { e.preventDefault(); finish(true); return; }
    if (k.startsWith('Arrow') && G.mode === 'play') e.preventDefault();
    if (k === 'Escape' && G.mode === 'zukan') { goTitle(); return; } // PC：図鑑・銀河ちず・いっぱつ勝負の えらび画面から もどる
    if (k === 'Escape' && $('save').classList.contains('show')) { show('over'); return; }
    if ((k === 'Escape' || k === 'p') && !e.repeat) { if (G.mode === 'pause') resume(); else pause(); }
    if (/^[123]$/.test(k) && !e.repeat && $('pick').classList.contains('show')) { const b = $('pkL').children[k - 1]; if (b) b.click(); } // PC：具は 1〜3キーでも えらべる
    // PC：ボタンを えらんでいなければ、スペースか Enter で はじめる・やり直す
    if ((k === ' ' || k === 'Enter') && !e.repeat && document.activeElement === document.body) {
      if (G.mode === 'title') { e.preventDefault(); $('bStart').click(); }
      else if (G.mode === 'pause') { e.preventDefault(); $('bResume').click(); }
      else if (G.mode === 'over' && G.card && G.card.t > 1 && $('over').classList.contains('show')) { e.preventDefault(); $('bRetry').click(); }
    }
  });
  window.addEventListener('keyup', e => {
    if (!e.key) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys[k] = false;
    if (k === ' ' && G.mode === 'play') { e.preventDefault(); release(); }
  });
  window.addEventListener('blur', () => { // キーを はなした合図が とどかないので、おさえっぱなしを ほどく
    for (const k in keys) keys[k] = false;
    if (G.mode === 'play' && p.hold && pid === null) { keepLast(); p.hold = false; p.m = p.lim = 0; Snd.inhale(-1); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
      if (G.mode === 'pause' || G.mode === 'pick' || G.mode === 'end') keepBest(false); // このまま 閉じられても 記録が のこるように（いっぱつ勝負の えらび画面は mode が ちがうので 入らない）
    }
    Snd.hidden(document.hidden);
  });
  window.addEventListener('resize', resize);

  const on = (id, f) => $(id).addEventListener('click', () => { Snd.init(); Snd.fx('ui'); $(id).blur(); f(); });
  on('bStart', () => newRun('story', 0));
  on('bCont', () => newRun('story', Save.d.stage));
  on('bEnd', () => newRun('endless', 0));
  on('bOne', openOne);
  on('bMap', openMap);
  on('bMpX', goTitle);
  on('zkC', openSkins);
  on('zkE', openCombos);
  on('bZa', () => { if (G.mode === 'over' && G.card) setView(G.card.view ? 0 : 1); });
  $('ovC').addEventListener('click', () => {
    if (G.mode === 'over' && G.card && G.card.view) { Snd.init(); setView(1); return; } // もういちど さいしょから
    if (G.mode !== 'over' || !G.card || G.card.snz > 0) return;
    G.card.snz = 0.45;
    Snd.init();
    Snd.sneeze(220, 0.8, 1 + Math.floor(Math.random() * 12));
    achoo([$('ovT'), $('ovN'), $('ovW')], 0.12); // 題名・二つ名・速報にも うつる
  });
  on('bSave', openSave);
  on('bSvX', () => show('over'));
  on('bZukan', openZukan);
  on('zkA', openZukan);
  on('zkB', openBadges);
  on('bZkX', goTitle);
  on('bPause', pause);
  on('bResume', resume);
  on('bRedo', redo);
  on('bQuit', () => { keepBest(true); goTitle(); });
  const tooSoon = () => G.mode !== 'over' || (G.card && G.card.t < 0.45); // 遊んでいた指の うっかり押しをふせぐ
  on('bHome', () => { if (!tooSoon()) goTitle(); });
  on('bRetry', () => { if (!tooSoon()) again(); });
  function headStart() { // 米が RETRY まで たまった所から はじめる
    G.half = true;
    if (G.banner) G.banner.sub = G.st.sub; // この回は 秒数の★に 数えないので、「次の★」とは 言わない
    G.got = Math.round(G.goal * RETRY);
    G.total += G.got;
    G.rank = rankOf(G.total);
  }
  function again() {
    if (!isStory() || G.won) { newRun(G.kind, 0); return; }
    // 同じ銀河から、具はそのまま
    G.total = Math.max(0, G.total - G.got);
    G.rank = rankOf(G.total);
    G.newSeen = 0;
    resetStats();
    G.pol = 0.3; // さいちょうせんの おうえん
    G.fail++;
    const half = !!G.boss || G.half; // ボスまで 行けた人は、米が RETRY まで たまった所から。その やり直しの とちゅうで 時間ぎれに なっても、0 には もどさない
    startStage(G.si);
    if (half) headStart();
    toast('おうえん +' + 8 * Math.min(3, G.fail) + '秒', half ? '米は ' + RETRY * 100 + '%から はじまるよ' : '時間が ふえたよ');
  }
  function setMute() {
    Snd.mute(Save.d.mute);
    $('bMute').classList.toggle('off', Save.d.mute);
  }
  on('bMute', () => { Save.d.mute = !Save.d.mute; setMute(); Save.write(); });

  // ===== メインループ =====
  let warned = false, errN = 0, cost = 0; // cost：まえの 1コマの 計算に かかった ミリ秒
  function loop(now) {
    requestAnimationFrame(loop);
    const began = performance.now();
    let dt = Math.min(0.05, Math.max(0, (now - G.last) / 1000));
    G.last = now;
    const real = dt;
    try {
      if (!G.lite) { // おそい端末では 自動で 描画を軽くする
        // 電池の 節約中の スマホは、力が あっても きっちり 1秒に 30回に なる。その時は 軽くしない（絵が ぼやけるだけなので）
        const saver = Math.abs(real - 1 / 30) < 0.003 && cost < 10;
        G.slowN = Math.max(0, G.slowN + (real > 0.027 && !saver ? 1 : -1));
        if (G.slowN > 100) { G.lite = true; resize(); }
      }
      if (G.slow > 0) { G.slow -= dt; dt *= 0.25; }
      if (G.cut && G.mode === 'play') { // ボスの 名のり。そのあいだは みんな 止まって見ている
        G.cut.t += real;
        if (G.cut.t >= G.cut.dur) {
          const tip = G.cut.tip;
          G.cut = null;
          banner('ハクション させろ!', tip, tip ? 1.8 : 1);
          if (pid !== null || keys[' ']) press(); // おさえたままの人は、そのまま つづけられる
        }
      } else if (G.mode === 'play' || G.mode === 'title' || G.mode === 'down') update(dt);
      else if (G.mode === 'end') updateEnd(dt);
      if (G.mode !== 'pause') updateFx(dt);
      render(now / 1000);
      if (G.mode === 'over') drawCard(real, now / 1000);
      cost = performance.now() - began;
      errN = 0;
    } catch (e) {
      if (!warned) { warned = true; console.warn('くしゃみ失敗:', e); }
      if (++errN > 45) { // ずっと つづく時は、画面が 止まったままに ならないように タイトルへ もどす
        errN = 0;
        try { resize(); goTitle(); } catch (err) { /* 無視 */ }
      }
    }
  }
  resize();
  setMute();
  goTitle();
  requestAnimationFrame(loop);
})();
