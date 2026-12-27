/* 効果音とBGM（Web Audio だけで合成） */
(() => {
  'use strict';
  let ac = null, master = null, music = null, noiseBuf = null;
  let ran = false; // 一度でも音を出せる状態になったか
  let muted = false, playing = false, nextT = 0, step = 0, tempo = 108, key = 0, heat = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const SCALE = [0, 2, 4, 7, 9];
  const deg = d => SCALE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);

  function init() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        const comp = ac.createDynamicsCompressor();
        comp.connect(ac.destination);
        master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
        music = ac.createGain(); music.gain.value = 0.5; music.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { ac = null; }
  }

  function tone(f, d, type, v, when, to, dest) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const o = ac.createOscillator(), a = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, f), t);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.008);
    a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a); a.connect(dest || master);
    o.start(t); o.stop(t + d + 0.03);
  }
  function hiss(d, v, f0, f1, when, dest) {
    if (!ac) return;
    const t = ac.currentTime + (when || 0);
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    b.type = 'bandpass'; b.Q.value = 1.1;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d);
    a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b); b.connect(a); a.connect(dest || master);
    s.start(t); s.stop(t + d + 0.02);
  }

  const fx = {
    launch() { tone(210, 0.28, 'triangle', 0.22, 0, 620); hiss(0.25, 0.1, 500, 2200); },
    lap(n) { const b = 67 + key + deg(n); tone(midi(b), 0.32, 'triangle', 0.3); tone(midi(b + 12), 0.22, 'sine', 0.16, 0.05); for (let i = 0; i < 5; i++) tone(i % 2 ? 1700 : 2200, 0.03, 'square', 0.02, 0.04 + i * i * 0.022); }, // うしろで、時計の針がチチチッと進む
    fling() { hiss(0.22, 0.2, 2600, 500); tone(760, 0.16, 'square', 0.05, 0, 300); },
    lob() { tone(420, 1, 'sine', 0.1, 0.05, 1300); tone(1300, 1.2, 'sine', 0.09, 1.1, 380); },
    perfect(c) { const b = 67 + key + Math.min(9, c); [0, 4, 7, 12].forEach((n, i) => tone(midi(b + n), 0.4, 'triangle', 0.2, i * 0.055)); },
    // 続けて成功するほど、音が高くなる
    bull(n) { const k = Math.pow(2, Math.min((n || 1) - 1, 4) * 2 / 12); tone(1568 * k, 0.25, 'sine', 0.13, 0.2); tone(2093 * k, 0.4, 'sine', 0.13, 0.28); },
    meh() { tone(330, 0.16, 'triangle', 0.2); tone(294, 0.26, 'triangle', 0.2, 0.13); },
    no() { tone(190, 0.18, 'square', 0.08); tone(150, 0.26, 'square', 0.08, 0.13); },
    drop() { tone(180, 0.14, 'sine', 0.35, 0, 70); },
    gulp() { tone(320, 0.3, 'sine', 0.4, 0, 55); tone(90, 0.2, 'sine', 0.4, 0.28, 160); },
    sigh() { hiss(0.6, 0.12, 1400, 300); },
    burp() { tone(95, 0.45, 'sawtooth', 0.12, 0, 60); },
    flip() { tone(300, 0.5, 'sine', 0.2, 0, 1200); tone(1200, 0.5, 'sine', 0.1, 0.1, 300); },
    caw() { tone(620, 0.16, 'sawtooth', 0.07, 0, 420); tone(600, 0.2, 'sawtooth', 0.07, 0.2, 380); },
    clear() { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(midi(60 + key + n), 0.5, 'triangle', 0.18, i * 0.09)); },
    over() { tone(260, 2, 'sawtooth', 0.12, 0, 32); hiss(2, 0.28, 2400, 90); },
    ui() { tone(660, 0.09, 'triangle', 0.18); tone(990, 0.12, 'triangle', 0.14, 0.06); },
    fever() { for (let i = 0; i < 10; i++) tone(midi(60 + key + deg(i)), 0.22, 'triangle', 0.17, i * 0.045); hiss(0.7, 0.14, 400, 5200); tone(70, 0.8, 'sine', 0.35, 0, 160); },
    feverEnd() { tone(900, 0.5, 'triangle', 0.14, 0, 200); },
    boss() { [0, 0.2, 0.4].forEach(w => { tone(98, 0.16, 'sawtooth', 0.12, w); tone(104, 0.16, 'square', 0.06, w); }); tone(73, 0.7, 'sawtooth', 0.13, 0.62); },
    bag() { [12, 16, 19, 24].forEach((n, i) => tone(midi(72 + n), 0.14, 'square', 0.05, i * 0.05)); },
    rope() { tone(240, 0.4, 'triangle', 0.25, 0, 900); hiss(0.2, 0.12, 900, 3000); },
    ach() { [0, 5, 9, 12, 17].forEach((n, i) => tone(midi(72 + n), 0.35, 'sine', 0.13, 0.25 + i * 0.07)); },
    star() { [7, 12, 19].forEach((n, i) => tone(midi(76 + key + n), 0.22, 'sine', 0.15, i * 0.05)); },
    clock() { [14, 12, 9, 7, 4, 2].forEach((n, i) => tone(midi(72 + key + n), 0.16, 'triangle', 0.18, i * 0.05)); hiss(0.35, 0.08, 4200, 600); },
    mood() { tone(520, 0.12, 'triangle', 0.16, 0, 700); tone(700, 0.16, 'triangle', 0.16, 0.12, 480); },
    count() { tone(1320, 0.07, 'square', 0.06); },
    rate(n) { tone(midi(72 + key + [0, 4, 7][n || 0]), 0.4, 'triangle', 0.25); tone(midi(84 + key + [0, 4, 7][n || 0]), 0.5, 'sine', 0.13, 0.05); },
    tally(k) { tone(520 + 520 * (k || 0), 0.05, 'triangle', 0.12); },
    stamp() { tone(150, 0.16, 'sine', 0.4, 0, 70); hiss(0.07, 0.16, 1800, 700); },
    record() { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone(midi(72 + n), 0.3, 'triangle', 0.17, i * 0.08)); },
    final() { [0, 4, 7, 11, 14, 19].forEach((n, i) => tone(midi(72 + key + n), 0.45, 'sine', 0.12, i * 0.035)); hiss(0.4, 0.07, 3000, 8000); },
    wow() { [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(midi(48 + key + n), 1.1, 'triangle', 0.13, 0.14 + i * 0.07)); hiss(1.1, 0.08, 300, 4200, 0.1); },
    sweep() { hiss(0.5, 0.14, 500, 3200); tone(150, 0.3, 'sine', 0.2, 0.3, 420); },
    page() { hiss(0.1, 0.12, 2600, 5200); hiss(0.08, 0.1, 3400, 1800, 0.09); tone(midi(84 + key), 0.25, 'sine', 0.1, 0.14); },
    shutter() { hiss(0.04, 0.3, 5200, 2600); hiss(0.07, 0.22, 3000, 1400, 0.1); tone(midi(84), 0.3, 'sine', 0.1, 0.24); },
    wish() { [0, 7, 4, 12, 9, 16].forEach((n, i) => tone(midi(72 + key + n), 0.34, 'triangle', 0.16, 0.12 + i * 0.075)); tone(midi(96 + key), 0.6, 'sine', 0.08, 0.6); },
    combo(n) { const b = 67 + key + Math.min(8, (n || 1) * 2); [0, 4, 7, 12, 16, 12, 19].forEach((q, i) => tone(midi(b + q), 0.3, 'square', 0.045, 0.22 + i * 0.05)); hiss(0.6, 0.09, 800, 6000, 0.2); },
    ready() { tone(1760, 0.06, 'sine', 0.09); },
    core() { tone(2349, 0.09, 'sine', 0.08); },
    bonk() { tone(500, 0.12, 'square', 0.1, 0, 120); tone(740, 0.3, 'sawtooth', 0.06, 0.1, 260); },
    pick() { [0, 7, 12].forEach((n, i) => tone(midi(72 + n), 0.25, 'triangle', 0.18, i * 0.07)); }
  };

  // 大事な効果音のあいだだけ、曲を小さくする（値は秒）
  const DUCK = { perfect: 0.25, gulp: 0.4, fever: 0.6, boss: 0.9, ach: 0.5, final: 0.35, wow: 0.9 };
  function duck(sec) {
    const t = ac.currentTime, p = music.gain;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(0.24, t, 0.02);
    p.setTargetAtTime(0.5, t + sec, 0.18);
  }

  // オリジナルの4小節ループ（ちょっと浮いた和音）
  const ROOT = [0, 4, 5, -2];
  const THIRD = [4, 3, 4, 4];
  // 3回めのくり返しだけ、和音の進みを変える
  const ROOT_B = [-3, 5, 0, -5], THIRD_B = [3, 4, 4, 4];
  const MELS = [
    [4, -9, 6, 5, -9, 4, -9, 2, 3, -9, 3, 5, -9, 7, -9, -9, 6, -9, 5, 3, -9, 2, -9, 4, 1, -9, 3, -9, 5, 4, -9, -9],
    [-9, 4, -9, 4, 6, -9, 5, -9, 3, -9, 3, 5, -9, -9, 2, -9, 4, -9, 6, -9, 7, -9, 6, 5, 3, -9, 1, -9, 2, -9, -9, -9],
    [1, -9, -9, 3, -9, 4, -9, -9, 6, -9, 5, -9, 3, -9, -9, -9, 2, -9, -9, 4, -9, 6, -9, 7, -9, 5, -9, 4, -9, 2, 1, -9],
    [6, -9, 4, -9, 6, 4, -9, 3, 5, -9, 3, -9, 5, 3, -9, 1, 4, -9, 2, -9, 4, 6, -9, 8, 7, -9, 5, -9, 3, -9, -9, -9],
    [-9, -9, 1, 2, 4, -9, 4, -9, -9, -9, 2, 3, 5, -9, 5, -9, -9, -9, 3, 4, 6, -9, 8, -9, 7, 6, 5, -9, 3, -9, 2, -9],
    [4, 4, -9, 6, -9, 7, -9, 6, -9, 4, -9, 3, 5, -9, -9, -9, 3, 3, -9, 5, -9, 6, -9, 8, -9, 7, -9, 5, 4, -9, 2, -9]
  ];
  // 曜日ごとの低音のきざみ
  const BASS = [[0, 5], [0, 3, 6], [0, 5], [0, 4], [0, 3, 5], [0, 3, 6]];
  let BS = BASS[0];
  let MEL = MELS[0], baseKey = 0, fever = false, baseTempo = 108;
  function schedule(s, w) {
    const bar = Math.floor(s / 8) % 4, k = s % 8;
    const part = Math.floor(s / 32) % 4, alt = part === 2, third = (alt ? THIRD_B : THIRD)[bar];
    const root = 48 + key + (alt ? ROOT_B : ROOT)[bar];
    if (BS.includes(k)) tone(midi(root - 12), 0.32, 'triangle', 0.3, w, 0, music);
    if (k === 2 || k === 6) { tone(midi(root + 12), 0.14, 'sine', 0.11, w, 0, music); tone(midi(root + 12 + third), 0.14, 'sine', 0.11, w, 0, music); tone(midi(root + 19), 0.14, 'sine', 0.1, w, 0, music); }
    const m = MEL[s % 32];
    if (m > -9 && part !== 3) tone(midi(72 + key + deg(m - 1) + (bar === 3 && !alt ? -2 : 0)), 0.2, 'triangle', 0.13, w, 0, music);
    // 4回めは旋律を休んで、ゆっくりした鈴だけ
    if (part === 3 && (k === 0 || k === 3)) tone(midi(root + 36 + (k ? third : 7)), 0.7, 'sine', 0.07, w, 0, music);
    if (k % 2 === 1) hiss(0.035, 0.05, 7000, 6000, w, music);
    if (k === 4) hiss(0.09, 0.09, 1900, 1100, w, music);
    if (heat > 5 || fever) { if (k % 2 === 0) tone(110, 0.1, 'sine', 0.4, w, 45, music); }
    if (fever) { tone(midi(72 + key + deg([0, 2, 4, 5, 7, 5, 4, 2][k])), 0.1, 'square', 0.035, w, 0, music); if (k === 2 || k === 6) hiss(0.1, 0.12, 2400, 1500, w, music); }
    if (heat > 2 && k % 2 === 0) tone(midi(84 + key + deg(s % 5)), 0.09, 'square', 0.022, w, 0, music);
  }
  function tick() {
    if (!ac || !playing || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (nextT < now) nextT = now + 0.05;
    let guard = 0;
    while (nextT < now + 0.18 && guard++ < 8) {
      schedule(step, nextT - now);
      step++;
      nextT += 30 / tempo;
    }
  }

  window.Snd = {
    init, tick,
    play(name, arg) {
      if (!ac || muted) return;
      // 一度鳴ったあとで音が止められているあいだは、ためこまない（もどった瞬間に、まとめて鳴らないように）
      if (ac.state === 'running') ran = true; else if (ran) return;
      try { if (DUCK[name]) duck(DUCK[name]); fx[name](arg); } catch (e) { /* 音が出なくても続ける */ }
    },
    music(on, day) { playing = on; if (on) { baseTempo = 104 + (day || 0) * 6; baseKey = [0, 2, -3, 3, -2, 5][day || 0] || 0; MEL = MELS[(day || 0) % 6]; BS = BASS[(day || 0) % 6]; tempo = baseTempo; key = baseKey; step = 0; if (fever) window.Snd.fever(true); } else { fever = false; } },
    fever(v) { fever = v; key = baseKey + (v ? 3 : 0); tempo = baseTempo + (v ? 22 : 0); },
    heat(n) { heat = n; },
    mute(v) { muted = v; if (master && ac) master.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.02); },
    suspend() { if (ac && ac.state === 'running') { const p = ac.suspend(); if (p && p.catch) p.catch(() => {}); } },
    // 別のアプリからもどったとき。まだ一度もさわっていなければ（ac がなければ）何もしない
    wake() { if (ac && ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } }
  };
})();
