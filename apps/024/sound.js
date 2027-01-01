// 音はぜんぶ Web Audio で合成する
const Sound = (() => {
  'use strict';
  let ac = null, out = null, noiseBuf = null, muted = false, lastClack = 0, born = 0;
  // 音の準備ができていない間（スマホで、最初の指をはなす前や、ほかのアプリからもどった直後）は、音を予約しない。
  // 予約すると時計が止まったままたまり、準備ができた瞬間に全部いっしょに鳴ってしまう。最初のタップの鐘だけは、そのまま残す
  const live = () => !!ac && !muted && (ac.state === 'running' || performance.now() - born < 300);

  function unlock() {
    try {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        ac = new C(); born = performance.now();
        out = ac.createGain();
        out.gain.value = muted ? 0 : 0.8;
        const comp = ac.createDynamicsCompressor();
        out.connect(comp);
        comp.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') {
        const p = ac.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { ac = null; }
  }

  function tone(f, dur, vol, type, to, delay) {
    if (!live()) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }

  function noise(dur, freq, vol, type, to, delay) {
    if (!live()) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseBuf; s.loop = true;
      f.type = type || 'bandpass';
      f.frequency.setValueAtTime(freq, t);
      if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
    } catch (e) {}
  }

  // 福引きのカランカラン
  function bell(times) {
    for (let i = 0; i < times; i++) {
      const d = i * 0.13, f = i % 2 ? 1980 : 2210;
      tone(f, 0.5, 0.12, 'sine', 0, d);
      tone(f * 1.52, 0.35, 0.07, 'sine', 0, d);
      tone(f * 2.31, 0.2, 0.05, 'triangle', 0, d);
    }
  }

  // ---------- 商店街のBGM（オリジナル）。届いた異変で音色が変わる ----------
  const MEL = [
    67, 0, 72, 74, 76, 0, 74, 72,   69, 0, 72, 0, 76, 74, 72, 0,
    77, 0, 76, 74, 72, 0, 69, 72,   74, 0, 0, 71, 67, 0, 0, 0,
    79, 0, 76, 0, 72, 74, 76, 0,    81, 0, 79, 76, 72, 0, 76, 0,
    77, 76, 74, 0, 69, 0, 77, 0,    79, 0, 74, 0, 71, 0, 74, 71
  ];
  const ROOT = [48, 45, 41, 43, 48, 45, 50, 43];
  const CHORD = [[60, 64, 67], [60, 64, 69], [60, 65, 69], [59, 62, 67], [60, 64, 67], [60, 64, 69], [62, 65, 69], [59, 62, 67]];
  let mus = null, musF = null, stepN = 0, nextT = 0;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function note(m, t, dur, vol, type, from) {
    const o = ac.createOscillator(), g = ac.createGain(), f = hz(m);
    o.type = type;
    o.frequency.setValueAtTime(from ? f * from : f, t);
    if (from) o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.12, dur * 0.6));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(mus);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function playStep(n, t, d, m) {
    const fx = k => m.fx.indexOf(k) >= 0;
    const bar = n >> 3, s = n & 7, wait = Math.max(0, t - ac.currentTime);
    const minor = v => (fx('night') || m.boss) && (v % 12 === 4 || v % 12 === 9 || v % 12 === 11) ? v - 1 : v;
    let v = MEL[n];
    if (v) {
      v = minor(v);
      const type = fx('cat') ? 'sawtooth' : fx('moon') || fx('night') ? 'sine' : 'square';
      const vol = type === 'sine' ? 0.13 : 0.045;
      note(v + (fx('night') ? 12 : 0), t, d * (fx('moon') ? 3.2 : 1.5), vol, type, fx('cat') ? 0.84 : fx('wind') ? 1.12 : 0);
      if (fx('win')) note(v + 24, t, d * 2.2, 0.035, 'sine', 0); // 鈴のような高い音
      if (fx('hole')) note(v, t + d * 1.1, d * 1.4, 0.03, 'triangle', 0); // 穴のこだま
      if (fx('spring')) note(v + 12, t + d * 0.5, d * 0.6, 0.05, 'triangle', 0);
      if (m.fever) note(v + 12, t, d, 0.03, 'square', 0);
    }
    if (s === 0 || s === 4) note(ROOT[bar] + (s ? 7 : 0) - (ROOT[bar] + 7 > 55 && s ? 12 : 0), t, d * 1.7, 0.16, 'triangle', 0);
    if (s === 2 || s === 6) for (const q of CHORD[bar]) note(minor(q), t, d * 0.8, 0.035, 'triangle', 0);
    // 町が育つと、楽器がふえる（1:手拍子 2:分散和音 3:笛の重ね）
    const lv = m.lv || 0;
    if (lv >= 1 && (s === 2 || s === 6)) noise(0.07, 1700, 0.06, 'bandpass', 0, wait);
    if (lv >= 2) note(minor(CHORD[bar][[0, 1, 2, 1][n & 3]]) + 12, t, d * 0.8, 0.018, 'square', 0);
    if (lv >= 3 && v) note(v + 12, t, d * 1.3, 0.03, 'sine', 0);
    if (m.boss) { // 一等の山との勝負：低い音がせまってくる
      if (!(s & 1)) note(minor(ROOT[bar]) - 12 + (s === 6 ? 1 : 0), t, d * 1.2, 0.07, 'sawtooth', 0);
      if (s === 0 || s === 5) tone(105, 0.2, 0.24, 'sine', 48, wait);
    }
    if (s & 1) noise(0.035, 6500, 0.03, 'highpass', 0, wait);
    if ((fx('fes') || m.fever) && (s === 0 || s === 3 || s === 4 || s === 6)) tone(s === 3 ? 170 : 120, 0.16, 0.2, 'sine', 60, wait);
  }
  function music(m) { // 毎フレーム呼ぶ。少し先の音だけを予約する
    if (!ac || ac.state !== 'running') return;
    if (!m.on) { nextT = 0; stepN = 0; return; }
    try {
      if (!mus) {
        mus = ac.createGain(); musF = ac.createBiquadFilter();
        musF.type = 'lowpass'; musF.frequency.value = 3400;
        mus.connect(musF); musF.connect(out);
      }
      const t0 = ac.currentTime, sea = m.fx.indexOf('sea') >= 0;
      musF.frequency.setTargetAtTime(sea ? 620 + Math.sin(t0 * 2) * 220 : 3400, t0, 0.12);
      if (nextT < t0 - 0.1) nextT = t0 + 0.06;
      let d = 0.215;
      if (m.fx.indexOf('fes') >= 0) d *= 0.9;
      if (m.fx.indexOf('moon') >= 0) d *= 1.15;
      if (m.hurry) d *= 0.78;
      else if (m.boss) d *= 0.88;
      if (m.fever) d *= 0.74;
      if (m.slow) d *= 1.4;
      for (let guard = 0; guard < 8 && nextT < t0 + 0.13; guard++) {
        if (!muted) playStep(stepN, nextT, d, m);
        nextT += d * (stepN & 1 ? 0.86 : 1.14);
        stepN = (stepN + 1) % MEL.length;
      }
    } catch (e) {}
  }
  let lastRat = 0;

  return {
    unlock, tone, noise, bell, music,
    ratchet(w) { // ガラポンのガラガラ
      if (!ac || muted || ac.currentTime - lastRat < 0.05) return;
      lastRat = ac.currentTime;
      noise(0.05, 480 + Math.min(700, w * 90), Math.min(0.2, 0.04 + w * 0.02), 'bandpass');
      tone(210, 0.04, 0.06, 'triangle', 150);
    },
    react() { // 化学反応
      [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 0.15, 'triangle', f * 1.01, i * 0.055));
      noise(0.5, 900, 0.16, 'bandpass', 5000);
    },
    grow() { for (let i = 0; i < 3; i++) tone(150 + i * 60, 0.32, 0.2, 'triangle', 520 + i * 160, i * 0.2); bell(3); }, // 建物がにょきっと生える
    fever() { [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, i > 2 ? 0.35 : 0.1, 0.16, 'square', 0, i * 0.09)); bell(8); },
    plop(n) { tone(440 * Math.pow(2, (n % 12) / 12), 0.1, 0.16, 'triangle', 880 * Math.pow(2, (n % 12) / 12)); },
    rumble() { // 山が降ってくる
      noise(1.1, 90, 0.5, 'lowpass', 420); tone(46, 1.1, 0.35, 'sawtooth', 110); tone(1500, 1.05, 0.05, 'sine', 210);
    },
    quick() { tone(1047, 0.07, 0.13, 'square', 1568); tone(1568, 0.12, 0.12, 'square', 2093, 0.07); },
    talk(i) { for (let k = 0; k < 4; k++) tone([330, 262, 392, 440, 294][i] * (1 + (k % 2) * 0.12), 0.05, 0.06, 'square', 0, k * 0.07); },
    task() { [659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, 0.15, 'triangle', 0, 0.1 + i * 0.09)); },
    leave() { tone(620, 0.12, 0.14, 'square', 420); tone(420, 0.25, 0.14, 'square', 240, 0.13); },
    clack(v, wet) { // 玉のジャラッ
      if (!ac || muted) return;
      const n = ac.currentTime;
      if (n - lastClack < 0.022) return;
      lastClack = n;
      const f = (wet ? 380 : 1150) + Math.random() * (wet ? 200 : 900);
      tone(f, 0.045, Math.min(0.16, v), 'triangle', f * 0.7);
    },
    pop() { tone(320, 0.16, 0.3, 'sine', 1100); noise(0.06, 2400, 0.2); },
    hit(ok, n) { // 玉が出た瞬間の判定。連続で当てるほど、音が高くなる（n:何連続か）
      if (ok) {
        const k = Math.pow(2, Math.min(5, Math.max(0, (n || 1) - 1)) / 12);
        tone(988 * k, 0.09, 0.16, 'square'); tone(1319 * k, 0.3, 0.16, 'square', 0, 0.08);
        if (n > 2) tone(1976 * k, 0.4, 0.08, 'triangle', 0, 0.16);
      }
      else { tone(165, 0.13, 0.16, 'square'); tone(139, 0.28, 0.16, 'square', 0, 0.15); }
    },
    boom(big) {
      tone(big ? 95 : 150, big ? 1.1 : 0.45, 0.6, 'sine', 32);
      noise(big ? 1.2 : 0.35, big ? 500 : 700, 0.4, 'lowpass', 70);
    },
    arrive(k) { // 景品が町に着いたときの、景品ごとの音
      if (k === 'sea') { noise(0.9, 1500, 0.34, 'lowpass', 260); noise(0.5, 3000, 0.1, 'highpass', 1200, 0.1); tone(180, 0.3, 0.14, 'sine', 420, 0.25); }
      else if (k === 'moon') [523, 784, 1175].forEach((f, i) => tone(f, 0.9, 0.11, 'sine', f * 1.02, i * 0.12));
      else if (k === 'fes') [0, 0.16, 0.32, 0.4].forEach((d, i) => tone(i > 1 ? 165 : 120, 0.22, 0.34, 'sine', 55, d));
      else if (k === 'cat') { tone(430, 0.22, 0.13, 'sawtooth', 640); tone(640, 0.45, 0.12, 'sawtooth', 290, 0.2); }
      else if (k === 'tis') { noise(0.16, 3600, 0.16); noise(0.22, 2600, 0.12, 'bandpass', 5200, 0.16); }
      else if (k === 'wind') { noise(1.1, 300, 0.34, 'bandpass', 1900); noise(0.6, 1900, 0.16, 'bandpass', 420, 0.6); }
      else if (k === 'night') [0, 0.3, 0.44].forEach((d, i) => tone(i ? 330 : 392, i ? 0.13 : 0.24, 0.15, 'sine', i ? 320 : 370, d));
      else if (k === 'spring') [0, 0.12, 0.3, 0.42].forEach(d => tone(2100, 0.09, 0.08, 'sine', 2900, d));
      else if (k === 'win') [2637, 3136, 2637, 3520].forEach((f, i) => tone(f, 0.35, 0.06, 'sine', 0, i * 0.1));
      else if (k === 'hole') { tone(1300, 0.7, 0.13, 'sine', 110); tone(90, 0.3, 0.3, 'sine', 45, 0.72); }
    },
    morning() { // 次の日の朝。にわとり
      [[520, 0.09, 700, 0], [760, 0.09, 640, 0.13], [700, 0.1, 860, 0.27], [960, 0.6, 520, 0.41]].forEach(q => tone(q[0], q[1], 0.07, 'sawtooth', q[2], 0.75 + q[3]));
    },
    cheer(v) { noise(0.45, 700, 0.07 * v, 'bandpass', 1400); noise(0.9, 1300, 0.09 * v, 'bandpass', 800, 0.12); }, // 屋根の人たちの「わー」
    leap() { tone(380, 0.24, 0.13, 'triangle', 1150); },
    firework() { tone(110, 0.3, 0.2, 'sine', 45); noise(0.4, 2600, 0.1, 'bandpass', 700, 0.03); },
    shutDown() { // 店のシャッターがおりる
      for (let i = 0; i < 9; i++) noise(0.06, 900 + i * 90, 0.13, 'bandpass', 0, i * 0.085);
    },
    good(c) {
      const s = [523, 587, 698, 784, 880, 1047, 1175, 1397];
      for (let i = 0; i < 4; i++) tone(s[Math.min(s.length - 1, i + Math.min(c, 4))], 0.22, 0.16, 'triangle', 0, i * 0.08);
    },
    bad() { tone(300, 0.22, 0.16, 'triangle', 220); tone(230, 0.4, 0.16, 'triangle', 130, 0.2); },
    shutter() { noise(0.05, 3200, 0.3); noise(0.07, 2100, 0.26, 'bandpass', 0, 0.09); }, // カシャッ
    poke() { tone(700, 0.09, 0.16, 'square', 1300); },
    roll(k) { tone(150 + k * 45, 0.06, 0.07 + k * 0.05, 'triangle', 92); noise(0.03, 1900, 0.025 + k * 0.025); }, // ほしい玉が穴に近いときの、小さな太鼓の連打
    taiko() { tone(130, 0.28, 0.5, 'sine', 55); noise(0.05, 900, 0.18); },
    meow() { tone(560, 0.16, 0.12, 'sawtooth', 820); tone(820, 0.26, 0.1, 'sawtooth', 430, 0.15); },
    tick() { tone(1400, 0.05, 0.12, 'square'); },
    lid() { tone(500, 0.06, 0.14, 'square', 900); tone(1000, 0.07, 0.1, 'square', 0, 0.06); },
    close() { [659, 587, 494, 392].forEach((f, i) => tone(f, 0.5, 0.18, 'triangle', 0, i * 0.24)); },
    toggle() {
      muted = !muted;
      if (out) out.gain.value = muted ? 0 : 0.8;
      return muted;
    },
    isMuted() { return muted; }
  };
})();
