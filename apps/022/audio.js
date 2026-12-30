'use strict';
/* 音はすべて Web Audio で合成 */
const Snd = (() => {
  let ac = null, out = null, on = true, timer = 0, next = 0, step = 0, noiseBuf = null, tr = 0, beat = .21;
  const PENTA = [0, 2, 4, 7, 9];
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  // 前から弾いても後ろから弾いても同じ曲(回文BGM)
  const HALF = [69, 0, 72, 76, 0, 74, 72, 0, 67, 0, 71, 74, 0, 72, 71, 0, 65, 0, 69, 72, 76, 0, 77, 76, 0, 74, 0, 71, 68, 0, 71, 76];
  const SONGS = [
    HALF,
    [64, 69, 72, 0, 69, 0, 72, 76, 74, 0, 71, 0, 67, 71, 74, 0, 72, 0, 69, 65, 0, 69, 72, 0, 71, 0, 68, 0, 64, 68, 71, 0], // はずむ
    [69, 69, 0, 69, 72, 0, 71, 69, 67, 67, 0, 67, 71, 0, 69, 67, 65, 65, 0, 65, 69, 0, 72, 69, 64, 0, 68, 0, 71, 0, 76, 0], // ボス
    [76, 0, 0, 72, 0, 0, 69, 0, 74, 0, 0, 71, 0, 0, 67, 0, 72, 0, 0, 69, 0, 0, 65, 0, 71, 0, 0, 68, 0, 64, 0, 0], // のんびり
    [69, 0, 76, 0, 74, 72, 0, 0, 67, 0, 74, 0, 71, 67, 0, 0, 65, 0, 72, 0, 69, 72, 0, 0, 64, 0, 71, 0, 68, 71, 0, 0], // 4 温泉: ゆらゆら
    [76, 0, 72, 76, 0, 72, 69, 0, 74, 0, 69, 74, 0, 69, 65, 0, 71, 0, 74, 71, 0, 74, 67, 0, 71, 0, 68, 71, 0, 68, 64, 0], // 5 市場: くるくる
    [69, 72, 76, 72, 0, 76, 0, 72, 65, 69, 72, 69, 0, 72, 0, 69, 67, 71, 74, 71, 0, 74, 0, 71, 64, 68, 71, 76, 0, 71, 0, 68], // 6 港: 寄せては返す波
    [76, 0, 76, 75, 76, 0, 72, 0, 71, 0, 71, 70, 71, 0, 68, 0, 72, 0, 72, 71, 72, 0, 69, 0, 74, 0, 74, 73, 74, 0, 71, 0], // 7 城: あやしい
    [0, 72, 0, 76, 0, 77, 76, 0, 0, 71, 0, 74, 0, 79, 74, 0, 0, 72, 0, 76, 0, 81, 76, 0, 0, 71, 0, 74, 76, 0, 71, 0], // 8 鏡のむこう: 拍が裏返る
    [69, 0, 69, 72, 76, 0, 74, 72, 67, 0, 67, 71, 74, 0, 72, 71, 72, 0, 72, 76, 81, 0, 79, 76, 76, 0, 74, 71, 68, 0, 71, 0], // 9 峠: かけ上がる
  ].map(h => h.concat(h.slice().reverse()));
  let song = 0, heat = 0; // heat: いま何人つづけて成功しているか
  // 低音も回文。曲の前半4小節ぶんを書く(曲を足す時は、小節の頭の音に合わせる)。書いていない曲は、いちばん上と同じ
  const LOW = { 0: [45, 43, 41, 40], 5: [45, 38, 43, 40], 6: [45, 41, 43, 40], 7: [45, 40, 41, 43], 8: [41, 43, 45, 40], 9: [45, 43, 45, 40] };
  const BASS = SONGS.map((h, i) => { const l = LOW[i] || LOW[0]; return l.concat(l.slice().reverse()); });

  function init() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        out = ac.createGain();
        out.gain.value = on ? .8 : 0;
        const comp = ac.createDynamicsCompressor();
        out.connect(comp); comp.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        next = ac.currentTime + .2;
        timer = setInterval(tick, 90);
      }
      // 電話などで止められた時(interrupted)も、次のタップで鳴り直す
      if (ac.state !== 'running') {
        const p = ac.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { ac = null; }
  }
  function tone(f, dur, vol, type, at, f2) {
    if (!ac || !on) return;
    const t = at || ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + .03);
  }
  /* 名前をしゃべる声。のこぎり波を、母音ごとの2つの響き(フォルマント)に通して作る。
     1文字ずつ順に鳴らすので、「ツナ」を裏返すと、耳でも「ナツ」になる。回文は、裏返しても同じに聞こえる */
  const KANA = {};
  [['アイウエオ', ''], ['カキクケコ', 'k'], ['サシスセソ', 's'], ['タチツテト', 't'], ['ナニヌネノ', 'n'], ['ハヒフヘホ', 'h'], ['マミムメモ', 'm'], ['ヤ ユ ヨ', 'y'], ['ラリルレロ', 'r'], ['ワ', 'w'],
    ['ガギグゲゴ', 'g'], ['ザジズゼゾ', 'z'], ['ダヂヅデド', 'd'], ['バビブベボ', 'b'], ['パピプペポ', 'p']].forEach(([r, k]) => Array.from(r).forEach((x, i) => { if (x !== ' ') KANA[x] = [k, i]; }));
  const VOWEL = [[780, 1250], [320, 2300], [350, 1250], [500, 1900], [500, 900]], LIFT = [0, 3, 1, 2, -1]; // あいうえおの響きと、声の高さのちがい(半音)
  const HISS = { k: 1900, s: 5200, t: 3400, h: 1300, p: 900, z: 4600 };                                    // 息の音で始まる文字
  const SOFT = { n: [280, 1400], m: [280, 900], b: [300, 800], g: [300, 2000], z: [300, 2100], d: [300, 1700], r: [400, 1500], y: [300, 2200], w: [320, 700] }; // 声のまま始まる文字の、出だしの響き
  let vox = null; // いましゃべっている声。新しい声が来たら、前の声はそこで止める
  function speak(s, base, vol, wait, ask) { // base: 声の高さ(Hz) / wait: 待つ秒数 / ask: 語尾を上げる
    if (!ac || !on || ac.state !== 'running') return;
    try {
      const n0 = ac.currentTime, a = Array.from(s), d = a.length > 4 ? .1 : .115, t0 = n0 + .02 + (wait || 0), end = t0 + a.length * d + .14;
      if (vox && vox.end > n0) { vox.m.gain.setTargetAtTime(0, n0, .008); vox.o.stop(n0 + .06); }
      const m = ac.createGain(), e = ac.createGain(), o = ac.createOscillator();
      const fs = [0, 1].map(j => { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = j ? 8 : 5; g.gain.value = j ? .8 : 1; o.connect(f); f.connect(g); g.connect(e); return f; });
      m.gain.value = vol * Math.sqrt(230 / base); e.gain.value = 0; e.connect(m); m.connect(out);
      o.type = 'sawtooth'; o.frequency.value = base;
      let last = 0;
      a.forEach((x, i) => {
        const t = t0 + i * d, nn = x === 'ン', K = KANA[x] || ['', last], to = nn ? [280, 1100] : VOWEL[K[1]], s0 = SOFT[K[0]], hs = HISS[K[0]]; // 「ー」は、前の母音をのばす
        last = K[1];
        if (hs) noise(K[0] === 's' || K[0] === 'z' ? .07 : .035, K[0] === 'z' ? .3 : .7, hs, t, m);
        fs.forEach((f, j) => { f.frequency.setTargetAtTime(s0 ? s0[j] : to[j], t, .008); if (s0) f.frequency.setTargetAtTime(to[j], t + .03, .015); });
        o.frequency.setTargetAtTime(base * Math.pow(2, (nn ? -2 : LIFT[K[1]]) / 12), t, .012);
        e.gain.setTargetAtTime(nn ? .7 : 1, t + (hs && !s0 ? .035 : 0), .01);
        e.gain.setTargetAtTime(.15, t + d - .02, .01);
      });
      if (ask) { e.gain.setTargetAtTime(.8, end - .15, .01); o.frequency.setTargetAtTime(base * 1.7, end - .17, .04); }
      e.gain.setTargetAtTime(0, end - .06, .012);
      o.start(t0); o.stop(end);
      vox = { o, m, end };
    } catch (er) { vox = null; /* 声なしで続行 */ }
  }
  function noise(dur, vol, freq, at, to) {
    if (!ac || !on) return;
    const t = at || ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(to || out);
    s.start(t); s.stop(t + dur);
  }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const n = SONGS[song][step % 64];
      const bs = BASS[song][(step / 8 | 0) % 8] + tr;
      if (n) { tone(hz(n + tr), .7, .035, 'triangle', next); tone(hz(n + tr + 12), .3, .012, 'sine', next); }
      if (step % 8 === 0) tone(hz(bs), 1.5, .06, 'sine', next);
      if (step % 8 === 4) tone(hz(bs + 19), .5, .022, 'triangle', next);
      if (beat < .18 && step % 2 === 0) { tone(hz(bs + 12), .12, .03, 'triangle', next); noise(.04, .035, 5200, next); }
      if (heat >= 3 && n && step % 2 === 0) tone(hz(n + tr + 7), .35, .014, 'triangle', next + beat / 2); // 連続成功中は、曲がだんだん豪華になる
      if (heat >= 5 && beat >= .18 && step % 4 === 2) noise(.05, .03, 5200, next);
      if (heat >= 8 && step % 8 === 0) tone(hz(bs + 36), .5, .02, 'sine', next + beat);
      step++; next += beat;
    }
  }
  const now = d => (ac ? ac.currentTime + d : 0);
  return {
    init, speak,
    get on() { return on; },
    mood(t, b, s) { tr = t; beat = b; s = SONGS[s] ? s : 0; if (s !== song) { song = s; step = 0; } }, // 夜ごとの調子・速さ・曲
    heat(n) { heat = n; },
    boop(i) { tone(300 + i * 28, .13, .13, 'sine', 0, 520 + i * 45); tone(520 + i * 45, .1, .07, 'sine', now(.1), 380 + i * 30); }, // 客をつついた音(人によって高さがちがう)
    snap() { noise(.05, .2, 1800); tone(330, .16, .1, 'triangle', now(.07), 220); }, // 口が空振りする音
    tip() { [96, 100, 103, 108].forEach((n, i) => tone(hz(n), .25, .06, 'sine', now(.25 + i * .05))); },
    gold() { [100, 105, 109, 112].forEach((n, i) => tone(hz(n), .5, .03, 'sine', now(.22 + i * .07))); }, // 客が金ピカになる、しゃらんという音
    warp() { tone(1500, .22, .1, 'sine', 0, 240); tone(240, .3, .1, 'sine', now(.1), 1700); },
    steam(on2) { noise(.4, .16, on2 ? 2600 : 1500); (on2 ? [81, 86] : [86, 81]).forEach((n, i) => tone(hz(n), .12, .1, 'triangle', now(.03 + i * .09))); }, // 点々の「ぽぽっ」
    title() { [84, 88, 91, 96, 91, 96].forEach((n, i) => tone(hz(n), .3, .07, 'triangle', now(.2 + i * .08))); },
    whirl() { tone(220, .8, .14, 'triangle', 0, 1400); noise(.45, .16, 1100); },
    medal(m) { [72, 76, 79, 84, 88].slice(0, 2 + m).forEach((n, i) => tone(hz(n), .6, .1, 'triangle', now(.3 + i * .1))); },
    set(v) { on = v; if (out) out.gain.value = v ? .8 : 0; },
    sleep(h) { try { if (ac) { const p = h ? ac.suspend() : ac.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* 音なしで続行 */ } },
    mirror(n, d) { // 反射のたびに高くなるガラスの音。さかさになると上がり、元にもどると下がる余韻がつく
      const k = Math.min(n - 1, 12), f = hz(76 + PENTA[k % 5] + 12 * (k / 5 | 0));
      tone(f, .9, .16); tone(f * 2.76, .35, .05); tone(f * 5.4, .12, .03);
      if (d) tone(f * (d > 0 ? 1.5 : .75), .4, .06, 'triangle', now(.08));
    },
    pop(i) { tone(380 + i * 80, .1, .07, 'sine', now(.14 + i * .09), 760 + i * 120); }, // 客が顔を出す
    noren() { [.03, .2].forEach(d => { tone(1850, .07, .1, 'triangle', now(d), 1500); noise(.03, .12, 2600, now(d)); }); noise(.4, .13, 850, now(.85)); }, // 開店の合図(拍子木)と、のれんが上がる音
    clear(p) { (p ? [67, 72, 76, 79, 84] : [67, 72, 76]).forEach(n => tone(hz(n), 1, .045, 'triangle', now(.5))); }, // 卓を片づけた時の和音。まちがいなしなら厚くなる
    wood(v) { tone(170, .09, .12 * v, 'triangle', 0, 90); noise(.05, .12 * v, 700); },
    pull(p) { tone(230 + 330 * p, .05, .045, 'triangle'); }, // 引くほど高くなる、きしみ
    lock() { tone(1320, .09, .05); tone(1760, .12, .05, 'sine', now(.05)); }, // 点線が注文どおりに届いた合図
    clink(v) { tone(2100, .1, .07 * v); tone(3300, .06, .05 * v); },
    shot(p) { tone(180, .16, .14, 'triangle', 0, 420 + 300 * p); noise(.12, .08, 1500); },
    crack() { noise(.3, .25, 4200); [2400, 3100, 1900].forEach((f, i) => tone(f, .25, .05, 'sine', now(i * .04))); },
    tear() { noise(.12, .22, 3200); noise(.2, .16, 2200, now(.07)); }, // 紙がやぶれる音
    gulp() { tone(420, .2, .2, 'sine', 0, 110); },
    ok(n, co) { const o = Math.max(0, Math.min((co || 1) - 1, 5)); for (let i = 0; i < 4 + Math.min(n, 4); i++) tone(hz(72 + PENTA[(i + o) % 5] + 12 * ((i + o) / 5 | 0)), .4, .1, 'triangle', now(i * .07)); }, // co: 何人つづけて成功しているか。1人ごとに、1段高い音から始まる
    growl(i) { const f = 175 + i * 9; tone(f, .22, .05, 'sawtooth', 0, f * .7); tone(f * .75, .24, .055, 'sawtooth', now(.2), f * 1.25); tone(f * 1.2, .4, .045, 'sawtooth', now(.42), f * .55); }, // 客のおなかが鳴る音
    spit() { noise(.25, .3, 900); tone(260, .3, .16, 'sawtooth', 0, 70); },
    hit(d) { noise(.2, .3, 500); tone(130, .3, .25, 'square', 0, 50); tone(500 + d * 90, .25, .1, 'triangle', now(.03), 200); },
    block() { tone(300, .12, .1, 'square', 0, 240); tone(200, .16, .1, 'square', now(.1), 160); },
    boom() { noise(.5, .4, 300); for (let i = 0; i < 10; i++) tone(hz(60 + PENTA[i % 5] + 12 * (i / 5 | 0)), .6, .08, 'triangle', now(.15 + i * .06)); },
    over() { [64, 60, 57, 52].forEach((n, i) => tone(hz(n), .6, .13, 'triangle', now(i * .2))); },
    count(p) { tone(700 + 700 * p, .05, .035, 'triangle'); }, // 結果画面で、得点が増えていく音
    thump() { tone(165, .13, .22, 'triangle', 0, 70); tone(140, .15, .15, 'triangle', now(.12), 60); }, // 決まる直前の、ドクンという胸の音
    taste(k) { // 食べた品に合わせた、短い音。名前をしゃべり終わるころに鳴る
      const a = 1.05;
      if (k === 'coin') { tone(1976, .1, .07, 'sine', now(a)); tone(2637, .35, .07, 'sine', now(a + .08)); }
      else if (k === 'heart') [0, .16].forEach(d => tone(240, .12, .16, 'sine', now(a + d), 150));
      else if (k === 'zzz') { tone(130, .4, .09, 'triangle', now(a), 210); tone(620, .35, .05, 'sine', now(a + .42), 380); }
      else if (k === 'fire') { noise(.45, .16, 900, now(a)); noise(.12, .12, 2600, now(a + .2)); }
      else if (k === 'snow') [100, 107, 103].forEach((n, i) => tone(hz(n), .3, .035, 'sine', now(a + i * .07)));
      else if (k === 'drop') { tone(420, .1, .12, 'sine', now(a), 1150); tone(560, .1, .08, 'sine', now(a + .14), 1500); }
      else if (k === 'bolt') { tone(1300, .16, .05, 'sawtooth', now(a), 160); noise(.1, .12, 3800, now(a)); }
      else if (k === 'note') [76, 79, 83, 88].forEach((n, i) => tone(hz(n), .16, .06, 'triangle', now(a + i * .08)));
      else if (k === 'sun') [79, 86].forEach((n, i) => tone(hz(n), .4, .06, 'triangle', now(a + i * .1)));
      else if (k) noise(.25, .07, 2400, now(a)); // 葉と花びら
    },
    tap() { tone(880, .06, .06); },
    buy() { [79, 84, 88].forEach((n, i) => tone(hz(n), .3, .09, 'sine', now(i * .06))); },
  };
})();
