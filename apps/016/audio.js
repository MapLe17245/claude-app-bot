/* 音はすべてその場で合成する */
window.CW = window.CW || {};
(function (CW) {
  'use strict';
  let ac = null, master, noise, rainG, windG, windF, pourG, pourF, purrG, musG, muted = false, beat = 0, wait = 1, chord = 0;

  function loop(filterType, freq, qv) {
    const s = ac.createBufferSource(); s.buffer = noise; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = qv;
    const g = ac.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(master); s.start(0, Math.random());
    return { f, g };
  }
  function unlock() {
    try {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        ac = new C();
        master = ac.createGain(); master.gain.value = muted ? 0 : .8;
        const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        rainG = loop('highpass', 2600, .4).g;
        const w = loop('bandpass', 420, 1.6); windG = w.g; windF = w.f;
        const p = loop('bandpass', 900, 3); pourG = p.g; pourF = p.f;
        // ネコのゴロゴロ
        const o = ac.createOscillator(), pf = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 26; pf.type = 'bandpass'; pf.frequency.value = 380; pf.Q.value = .7;
        purrG = ac.createGain(); purrG.gain.value = 0; o.connect(pf); pf.connect(purrG); purrG.connect(master); o.start();
        musG = ac.createGain(); musG.gain.value = .5; musG.connect(master);
      }
      if (ac.state !== 'running' && !document.hidden) { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) { ac = null; }
  }
  /* 「今日の歌」は、先の分まで一度に予約して鳴らす。とちゅうで止められるように、歌だけの音量つまみ(songG)を通す。out: いま予約している音の行き先。なければ master */
  let out = null, songG = null;
  function hushSong() { if (!songG) return; const g = songG; songG = null; wait = Math.min(wait, .8); try { g.gain.setTargetAtTime(0, ac.currentTime, .06); } catch (e) { /* 無視 */ } }
  const ready = () => ac && ac.state === 'running';
  function tone(f, t, len, vol, type, to, dest) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(dest || out || master); o.start(t); o.stop(t + len + .05);
  }
  function hiss(t, len, vol, type, f0, f1, qv) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true;
    f.type = type; f.Q.value = qv || 1; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.06, len * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f); f.connect(g); g.connect(out || master); s.start(t, Math.random()); s.stop(t + len + .05);
  }

  const FX = {
    plop(t) { tone(520, t, .1, .25, 'sine', 170); tone(260, t + .07, .16, .22, 'sine', 780); hiss(t, .09, .1, 'bandpass', 1500, 700); },
    clink(t) { [2310, 3620, 5140].forEach((f, i) => tone(f * (.97 + Math.random() * .06), t + i * .008, .22, .07)); tone(480, t + .05, .13, .14, 'sine', 210); },
    ting(t, k) { const m = (k || 1) * .8; [1047, 1053, 2476, 3930, 5630].forEach((f, i) => tone(f * m, t, 1.9 - i * .3, [.16, .1, .09, .06, .03][i])); },
    // 連打のときは小さく鳴らし、カップの音階を聞こえやすくする
    thunder(t, k) { const m = k || 1; hiss(t + .08, 1.7 * m, .55 * m, 'lowpass', 900, 60); hiss(t + .02, .18, .25 * m, 'highpass', 3000, 900); tone(75, t + .08, 1, .3 * m, 'triangle', 34); },
    voice(t, k) { const n = 3 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) tone(k * (.88 + Math.random() * .3), t + i * .075, .06, .03, 'triangle', k * (.8 + Math.random() * .4)); },
    yelp(t, k) { tone(k * .8, t, .28, .13, 'triangle', k * 2.1); },
    whee(t, k) { tone(k * 1.9, t, .75, .09, 'triangle', k * .7); hiss(t, .5, .05, 'bandpass', 1800, 700, 2); },
    muzu(t) { [0, .09, .18].forEach((d, i) => tone(230 + i * 40, t + d, .08, .12, 'triangle', 330 + i * 50)); },
    inhale(t) { [0, .5].forEach(d => { hiss(t + d, .42, .16, 'bandpass', 500, 2400, 1.5); tone(190, t + d, .4, .08, 'triangle', 420); }); },
    achoo(t) { hiss(t, .12, .3, 'highpass', 5200, 2600); hiss(t + .05, 1.3, .5, 'bandpass', 2600, 240, .6); tone(520, t + .03, .4, .2, 'triangle', 120); tone(95, t + .05, .5, .3, 'sine', 40); },
    land(t, k) { tone(180, t, .12, .2, 'sine', 80); tone(k, t + .09, .09, .09, 'triangle', k * 1.5); },
    meow(t) { tone(420, t, .22, .13, 'triangle', 760); tone(760, t + .2, .45, .13, 'triangle', 380); },
    build(t) { [0, .13, .26].forEach(d => { tone(320, t + d, .06, .16, 'square', 200); hiss(t + d, .05, .12, 'bandpass', 2200, 1200, 2); }); tone(784, t + .42, .5, .1, 'triangle'); },
    drum(t, k) { tone(150 * k, t, .22, .4, 'sine', 55 * k); hiss(t, .06, .14, 'bandpass', 900 * k, 400 * k, 1); },
    sparkle(t) { [1568, 2093, 2637, 3136, 2349].forEach((f, i) => tone(f, t + i * .07, .5, .05)); },
    find(t) { [523, 698, 880, 1175].forEach((f, i) => { tone(f, t + i * .1, .55, .15, 'triangle'); tone(f * 2, t + i * .1, .3, .04); }); },
    unlock(t) { [392, 587, 784, 988, 1175].forEach((f, i) => tone(f, t + i * .07, .4, .11, 'square')); },
    heart(t) { [659, 831, 988].forEach((f, i) => tone(f, t + i * .13, .5, .14, 'triangle')); },
    house(t, f) { tone(f, t, .34, .12, 'triangle'); tone(f * 3, t, .09, .03); hiss(t, .025, .06, 'bandpass', 1900, 1200, 2); }, // 町の家をたたく、木琴の音
    put(t) { tone(1250 + Math.random() * 120, t, .05, .09, 'triangle', 700); hiss(t, .03, .06, 'highpass', 3000, 2000); },
    // ドミノ:倒れるたびに音階をのぼって、おりる
    tok(t, n) { let m = n % 28; if (m > 14) m = 28 - m; const f = 330 * Math.pow(2, ([0, 2, 4, 7, 9][m % 5] + 12 * Math.floor(m / 5)) / 12); tone(f, t, .22, .13, 'triangle'); hiss(t, .03, .1, 'bandpass', 2600, 1500, 2); },
    cheer(t) { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, t + i * .06, .6, .1, 'triangle')); hiss(t + .1, 1.4, .12, 'bandpass', 1400, 2400, .6); },
    // らくがき雲:生まれる・鳴く・食べる・ふえる
    born(t, k) { hiss(t, .35, .09, 'bandpass', 500, 2600, 2); [1, 1.25, 1.5, 2].forEach((m, i) => tone(k * m, t + .12 + i * .08, .3, .1, 'triangle', k * m * 1.04)); },
    pyu(t, k) { tone(k, t, .13, .12, 'triangle', k * 1.7); tone(k * 1.6, t + .13, .16, .1, 'triangle', k * 1.2); },
    munch(t, k) { for (let i = 0; i < 3; i++) { hiss(t + i * .13, .06, .16, 'bandpass', 1700, 700, 2); tone(k * .6, t + i * .13, .06, .08, 'triangle', k * .4); } },
    split(t, k) { tone(k * .5, t, .16, .18, 'sine', k * 1.8); [1.5, 2, 2.5].forEach((m, i) => tone(k * m, t + .17 + i * .07, .28, .09, 'triangle')); },
    // 雲の歌。かたちごとに声がちがう。d: 高さ(0〜14) / n: 歌っている数 / bar: 何小節めか
    sing(t, a) {
      const f = DAY[(a.bar || 0) % 4][a.d % 5] * Math.pow(2, Math.floor(a.d / 5)), v = .17 / Math.sqrt(a.n || 1);
      switch (a.kind) {
        case 'giza': tone(f, t, .16, v * .4, 'square'); break;
        case 'guru': tone(f / 2, t, .34, v, 'triangle', f / 2 * 1.02); tone(f, t, .3, v * .4); break;
        case 'hoshi': tone(f * 2, t, .5, v * .5); tone(f * 4, t, .3, v * .12); break;
        case 'nyoro': tone(f * .94, t, .3, v * .9, 'triangle', f); break;
        case 'heart': tone(f, t, .42, v * .7); tone(f * 1.006, t, .42, v * .6); tone(f * 1.5, t + .03, .3, v * .22); break;
        case 'sankaku': tone(f, t, .2, v, 'triangle', f * .97); tone(f / 2, t, .1, v * .8); break;
        case 'shikaku': tone(f, t, .1, v * .32, 'square'); tone(f * 2, t + .07, .1, v * .2, 'square'); break;
        case 'moja': tone(f, t, .13, v * .8, 'triangle'); hiss(t, .06, v * .4, 'highpass', 4000, 6000); break;
        default: tone(f, t, .34, v); tone(f * 2, t, .22, v * .3);
      }
    },
    song(t, l) {
      wait = l.length * 1.36 + 1; out = songG = ac.createGain(); songG.connect(master);
      try { l.forEach((k, b) => k.song.forEach((d, i) => { if (d >= 0) FX.sing(t + .4 + (b * 8 + i) * .17, { d, kind: k.kind, n: 1, bar: b }); })); } finally { out = null; }
    }, // 画像カードの楽譜を順に鳴らす
    seiza(t, l) { l.forEach((d, i) => { const f = DAY[0][d % 5] * 2 * Math.pow(2, Math.floor(d / 5)); tone(f, t + i * .13, 1.1, .08); tone(f * 2.01, t + i * .13, .6, .025); }); }, // 星の高さが、そのまま音になる
    pen(t, d) { const f = DAY[0][d % 5] * Math.pow(2, Math.floor(d / 5)); tone(f, t, .3, .085, 'triangle'); tone(f * 2, t, .18, .025); }, // 絵をかいている指の音。どう動かしても和音になる
    // 結果画面:シミの名前のはんこ(CSS の stamp に合わせて、すこし遅らせる)・つつかれたシミの声
    stamp(t) { tone(130, t + .24, .16, .34, 'sine', 52); hiss(t + .24, .07, .16, 'bandpass', 900, 380, 1); },
    shimi(t, n) { const k = 1 + (n % 4) * .09; tone(165 * k, t, .13, .22, 'triangle', 98 * k); tone(120 * k, t + .13, .1, .18, 'triangle', 190 * k); tone(190 * k, t + .24, .16, .16, 'triangle', 130 * k); hiss(t, .06, .08, 'lowpass', 700, 200); },
    bass(t, b) { tone(DAY[(b || 0) % 4][0] / 2, t, 1.3, .17, 'triangle'); },
    clap(t) { hiss(t, .09, .14, 'bandpass', 1500, 1100, 1.2); hiss(t + .02, .07, .09, 'bandpass', 1900, 1300, 1.2); },
    // 雲ずもう:拍子木・ひと押し
    hyoshi(t) { [0, .34, .56, .7].forEach(d => { tone(1480, t + d, .09, .16, 'triangle', 1280); hiss(t + d, .04, .16, 'bandpass', 3200, 2200, 3); }); },
    push(t) { tone(170 + Math.random() * 60, t, .11, .26, 'sine', 75); hiss(t, .06, .09, 'bandpass', 900, 400, 1.5); },
    // 雲がそまる・花火・くじらの歌
    tint(t, k) { [1, 1.5, 1.25, 2].forEach((m, i) => tone(k * m, t + i * .06, .3, .08, 'sine', k * m * 1.1)); hiss(t, .3, .05, 'bandpass', 900, 2600, 3); },
    launch(t) { tone(480 + Math.random() * 120, t, .75, .045, 'sine', 1500); },
    pop(t, k) { const m = k || 1; hiss(t, .5, .3 * m, 'lowpass', 1300, 110); tone(110, t, .3, .22 * m, 'triangle', 45); hiss(t + .16, .7, .05 * m, 'highpass', 4200, 6500); },
    whale(t) { tone(210, t, 1.1, .2, 'sine', 118); tone(420, t, 1, .05, 'sine', 236); tone(150, t + .95, 1.4, .18, 'sine', 330); hiss(t + .1, .9, .2, 'highpass', 1600, 5200); },
    // 結婚式の鐘・キス、空のお客
    bells(t) { for (let i = 0; i < 6; i++) { const f = [784, 659, 988, 587, 880, 1047][i]; [1, 2.01, 2.98].forEach((m, k) => tone(f * m, t + i * .26, 1.5 - k * .4, [.13, .06, .03][k])); } },
    chu(t, k) { hiss(t, .07, .16, 'bandpass', 2600, 4200, 5); tone(k * 1.4, t, .09, .14, 'sine', k * 2.8); },
    visit(t, k) {
      if (k === 'tori') [1760, 2093, 1865].forEach((f, i) => tone(f, t + i * .13, .09, .05, 'sine', f * 1.25));
      else if (k === 'ufo') { for (let i = 0; i < 4; i++) tone(440 + (i % 2) * 180, t + i * .16, .17, .05, 'sine', 620 - (i % 2) * 180); }
      else if (k === 'kami') hiss(t, .7, .06, 'bandpass', 900, 3000, 2); else tone(523, t, .3, .07, 'triangle', 784);
    },
    chirp(t) { [1568, 1760, 2093, 1760, 2349, 2637, 2093].forEach((f, i) => tone(f, t + i * .09, .1, .07, 'sine', f * 1.18)); },
    beam(t) { for (let i = 0; i < 9; i++) tone(300 + i * 70, t + i * .17, .2, .06, 'sine', 620 + i * 90); },
    bang(t) { hiss(t, .09, .4, 'highpass', 1200, 3000); tone(300, t, .08, .2, 'square', 90); [1047, 1319, 1568].forEach((f, i) => tone(f, t + .1 + i * .06, .25, .07, 'triangle')); },
    news(t) { [880, 880, 1175, 880, 1319].forEach((f, i) => tone(f, t + i * .12, .11, .08, 'square')); },
    snap(t) { hiss(t, .05, .25, 'highpass', 2500, 4000); hiss(t + .09, .07, .2, 'bandpass', 1800, 900, 2); },
    tick(t) { tone(880, t, .06, .08, 'triangle', 660); },
    gulp(t, i) { if (i < 6) { hiss(t, .4, .3, 'bandpass', 500 + i * 60, 1900 + i * 150, 4); tone(190, t + .36, .1, .2, 'sine', 90); } else hiss(t, .7, .3, 'bandpass', 900, 3800, 6); }, // ひと口ずつ(途中でやめられる)
    // お湯でふくらんだ雲が、はじける
    pshuu(t, k) { tone(k, t, .1, .16, 'sine', k * 2.2); hiss(t + .08, .9, .24, 'highpass', 5200, 1500); tone(k * 1.8, t + .1, .7, .07, 'triangle', k * .6); },
    fill(t) { hiss(t, 1.1, .22, 'bandpass', 420, 1500, 4); }
  };
  // 手ごたえ:ふるえる端末では、音といっしょに短くふるえる(「音 なし」のあいだは止まる)。画面にさわる前に呼ぶとブラウザの警告が出るので、確かめてから
  const BUZZ = { thunder: 35, push: 12, achoo: [50, 40, 110], put: 6, land: 10, born: [8, 40, 14], clink: 8, bang: 25, yelp: 14, shimi: 10, gulp: 16 }; let buzzT = 0;
  function buzz(n) {
    const b = BUZZ[n], u = navigator.userActivation; if (!b || !navigator.vibrate || !u || !u.hasBeenActive) return;
    const t = Date.now(); if (t - buzzT < 60) return; buzzT = t; try { navigator.vibrate(b); } catch (e) { /* ふるえなくても遊べる */ }
  }
  function play(n, arg) { if (!ready() || muted || !FX[n]) return; buzz(n); try { FX[n](ac.currentTime + .005, arg); } catch (e) { /* 音が出なくても遊べる */ } }

  // のんびりした喫茶店の鉄琴(コードの音をでたらめに拾う)
  const DAY = [[262, 330, 392, 494, 587], [220, 262, 330, 392, 523], [294, 349, 440, 523, 659], [247, 294, 392, 440, 587]];
  const NIGHT = [[220, 262, 330, 415, 494], [175, 220, 262, 349, 440], [196, 233, 294, 349, 466], [165, 208, 247, 330, 415]];
  function tick(dt, st, pour, purr) {
    if (!ready()) return;
    const t = ac.currentTime;
    try {
      rainG.gain.setTargetAtTime(Math.min(.13, st.rain * .16), t, .3);
      windG.gain.setTargetAtTime(Math.min(.4, Math.max(0, st.wind - .05) * .8), t, .2);
      windF.frequency.setTargetAtTime(280 + Math.min(1, st.wind) * 800 + Math.sin(t * 1.7) * 90, t, .2);
      pourG.gain.setTargetAtTime(pour ? .16 : 0, t, .05);
      pourF.frequency.setTargetAtTime(pour ? 700 + Math.random() * 500 : 600, t, .04);
      purrG.gain.setTargetAtTime(purr ? .5 + Math.sin(t * 5) * .22 : 0, t, .12);
      wait -= dt;
      if (st.choir > 0) wait = .2; // 合唱のあいだは main.js が鳴らす
      else if (wait <= 0 && !muted && st.fest > 0) { // 雷まつりのあいだは太鼓
        beat++; const s = beat % 8;
        if ([0, 3, 4, 6].indexOf(s) >= 0) FX.drum(t + .01, s === 0 || s === 4 ? 1 : 1.5);
        if (s % 2 === 0) tone([587, 659, 880, 784, 587, 880, 988, 784][(beat >> 1) % 8], t + .01, .2, .05, 'triangle', 0, musG);
        wait = .17;
      } else if (wait <= 0 && !muted && st.weather === 'parade' && !st.bottom) { // 町内パレードの行進曲。飲みほしたら、おわる
        beat++; const s = beat % 16, n = [523, 0, 659, 0, 784, 784, 659, 0, 587, 0, 698, 0, 880, 698, 587, 494][s];
        if (s % 2 === 0) FX.drum(t + .01, s % 4 ? 1.7 : 1.1);
        if (n) tone(n, t + .01, .17, .035, 'square', 0, musG); if (n && s % 4 === 0) tone(n / 2, t + .01, .3, .07, 'triangle', 0, musG);
        wait = .2;
      } else if (wait <= 0 && !muted) {
        const snowy = st.snow > .12, wild = st.spin > .3; // 雪は高く、嵐は速く
        const set = st.night > .12 || st.rain > .3 ? NIGHT : DAY; beat++;
        if (beat % 8 === 0) chord = (chord + 1) % 4;
        const c = set[chord];
        if (beat % 8 === 0) tone(c[0] / 2, t + .01, 1.8, .1, 'triangle', 0, musG);
        const h = CW.kumo && !st.page ? CW.kumo.hum(beat, st) : -1; // 生きた雲がいれば、その子の絵がメロディーになる
        if (h >= 0) tone(c[h % 5] * Math.pow(2, Math.floor(h / 5)), t + .01, .9, .085, 'sine', 0, musG);
        else if (Math.random() < (CW.kumo && !st.page && CW.kumo.list.length ? .22 : .62)) tone(c[(Math.random() * 5) | 0] * (snowy ? 4 : Math.random() < .3 ? 2 : 1), t + .01, snowy ? 1.6 : 1.1, snowy ? .045 : .075, wild ? 'triangle' : 'sine', 0, musG);
        wait = (wild ? .17 : snowy ? .38 : st.night > .12 ? .42 : .3) * (beat % 2 ? 1.25 : .85);
      }
    } catch (e) { /* 無視 */ }
  }
  function mute(m) { muted = m; if (ac) { try { master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .03); } catch (e) { /* 無視 */ } } }
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    try { const r = document.hidden ? ac.suspend() : ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* 無視 */ }
  });
  CW.audio = { unlock, play, tick, mute, hushSong };
})(window.CW);
