// 音はすべてその場で合成する
window.Snd = (function () {
  'use strict';
  let ac = null, master = null, bgmBus = null, noiseBuf = null, sipNode = null;
  let muted = false, song = null, step = 0, nextT = 0, tense = false, hype = false, groove = 0;

  function init() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = muted ? 0 : 0.8;
        const comp = ac.createDynamicsCompressor();
        master.connect(comp); comp.connect(ac.destination);
        bgmBus = ac.createGain(); bgmBus.gain.value = 0.5; bgmBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        setInterval(tick, 60);
      }
      if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(function () {}); }
    } catch (e) { ac = null; }
  }

  function tone(f, at, dur, type, vol, to, bus) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, at);
    if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(bus || master);
    o.start(at); o.stop(at + dur + 0.03);
  }
  function noise(at, dur, freq, vol, bus) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(bus || master);
    s.start(at, Math.random() * 0.5, dur + 0.05);
  }

  const SE = {
    tap: function (t) { tone(620, t, 0.07, 'triangle', 0.16, 820); },
    grab: function (t) { tone(330, t, 0.06, 'sine', 0.13, 480); },
    pose: function (t) { noise(t, 0.13, 900, 0.16); tone(240, t, 0.1, 'triangle', 0.1, 360); },
    snap: function (t) { tone(1050, t, 0.05, 'triangle', 0.2, 1400); noise(t, 0.025, 4000, 0.16); },
    lock: function (t) { tone(1050, t, 0.05, 'triangle', 0.2, 1400); tone(1400, t + 0.06, 0.16, 'triangle', 0.2); noise(t + 0.05, 0.03, 3000, 0.2); },
    bite: function (t) { noise(t, 0.08, 1200, 0.4); tone(700, t, 0.16, 'square', 0.08, 260); },
    shoo: function (t) { noise(t, 0.12, 700, 0.4); tone(400, t, 0.26, 'sine', 0.22, 1500); },
    stare: function (t) { [0, 0.16, 0.32].forEach(function (d) { tone(196, t + d, 0.15, 'triangle', 0.24); tone(277, t + d, 0.15, 'triangle', 0.16); }); },
    // k が2なら「超ギリギリ」。もう1音、高くのぼる
    giri: function (t, k) { tone(1175, t + 0.1, 0.1, 'square', 0.07); tone(1760, t + 0.17, 0.2, 'square', 0.07); if (k > 1) tone(2349, t + 0.26, 0.3, 'square', 0.07); },
    bank: function (t) { tone(988, t, 0.07, 'triangle', 0.16); tone(1319, t + 0.06, 0.16, 'triangle', 0.16); },
    move: function (t) { [392, 440, 494, 587].forEach(function (f, i) { tone(f, t + i * 0.08, 0.12, 'triangle', 0.18); }); },
    face: function (t) { tone(520, t, 0.07, 'sine', 0.26, 1040); tone(780, t + 0.05, 0.07, 'sine', 0.16, 1300); },
    steam: function (t) { noise(t, 0.55, 3200, 0.22); },
    wipe: function (t) { noise(t, 0.09, 2200, 0.26); tone(900, t, 0.08, 'sine', 0.08, 1300); },
    twice: function (t) { tone(330, t, 0.09, 'square', 0.1); tone(660, t + 0.1, 0.16, 'square', 0.1); },
    fire: function (t) { tone(500, t, 0.16, 'sine', 0.1, 1500); noise(t + 0.12, 0.2, 2600, 0.14); },
    pick: function (t) { tone(440, t, 0.08, 'triangle', 0.24, 880); tone(1320, t + 0.07, 0.12, 'triangle', 0.18); },
    gong: function (t) { [110, 164, 277].forEach(function (f) { tone(f, t, 1, 'triangle', 0.2); }); noise(t, 0.35, 2400, 0.2); },
    paper: function (t) { noise(t, 0.12, 3600, 0.3); noise(t + 0.1, 0.16, 2400, 0.26); [523, 659, 784].forEach(function (f, i) { tone(f, t + 0.12 + i * 0.07, 0.14, 'triangle', 0.16); }); },
    shade: function (t) { tone(1568, t + 0.3, 0.07, 'square', 0.06); tone(2093, t + 0.38, 0.3, 'square', 0.06); },
    tick: function (t) { tone(1250, t, 0.045, 'square', 0.045); },
    drop: function (t) { tone(520, t, 0.15, 'sine', 0.38, 1500); tone(900, t + 0.07, 0.1, 'sine', 0.13, 2000); },
    land: function (t) { noise(t, 0.09, 900, 0.16); tone(300, t, 0.1, 'sine', 0.16, 620); },
    // 連続が続くほど、音階を1段ずつのぼる（k は連続の数）
    perfect: function (t, k) {
      const up = Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][Math.max(0, Math.min(7, (k || 1) - 1))] / 12);
      [784, 988, 1175, 1568].forEach(function (f, i) { tone(f * up, t + i * 0.055, 0.24, 'triangle', 0.2); });
    },
    good: function (t) { tone(659, t, 0.14, 'triangle', 0.2); tone(784, t + 0.08, 0.18, 'triangle', 0.18); },
    meh: function (t) { tone(330, t, 0.18, 'triangle', 0.22, 290); tone(311, t + 0.15, 0.25, 'triangle', 0.18, 250); },
    bad: function (t) { tone(190, t, 0.32, 'sawtooth', 0.16, 95); tone(201, t, 0.32, 'square', 0.07, 100); },
    warn: function (t) { tone(440, t, 0.09, 'square', 0.08); tone(440, t + 0.14, 0.09, 'square', 0.08); },
    caught: function (t) { noise(t, 0.3, 1800, 0.4); tone(880, t, 0.5, 'sawtooth', 0.15, 160); },
    safe: function (t) { tone(880, t, 0.1, 'sine', 0.16); tone(1320, t + 0.08, 0.16, 'sine', 0.16); },
    wake: function (t) { [262, 330, 392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.06, 0.32, 'sawtooth', 0.085); }); noise(t, 0.6, 5000, 0.08); },
    over: function (t) { [392, 370, 349, 233].forEach(function (f, i) { tone(f, t + 0.25 + i * 0.2, i === 3 ? 0.9 : 0.2, 'triangle', 0.26, i === 3 ? 110 : f); }); noise(t, 0.7, 500, 0.45); },
    clear: function (t) { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.12, 0.32, 'triangle', 0.22); tone(f / 2, t + i * 0.12, 0.28, 'sine', 0.14); }); },
    stamp: function (t) { noise(t, 0.09, 300, 0.8); tone(110, t, 0.13, 'sine', 0.45, 55); }
  };
  function se(n, k) {
    if (!ac || muted || !SE[n]) return;
    try { SE[n](ac.currentTime + 0.005, k); } catch (e) { /* 音が出なくても続ける */ }
  }

  function sip(on) {
    if (!ac) return;
    try {
      if (on && !sipNode) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
        s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 3;
        g.gain.value = 0.13; l.frequency.value = 6; lg.gain.value = 0.1;
        l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(master);
        s.start(); l.start(); sipNode = { s: s, l: l, g: g, f: f };
      } else if (!on && sipNode) {
        sipNode.s.stop(); sipNode.l.stop(); sipNode.g.disconnect(); sipNode = null;
      }
    } catch (e) { sipNode = null; }
  }

  // 持ち場ごとに速さ・音階・伴奏の形を変えた短い曲
  const SONGS = [
    { bpm: 104, root: 196, sc: [0, 2, 4, 7, 9], ch: [0, 9, 5, 7], mel: [0, -1, 2, -1, 3, 2, -1, 1, 0, -1, 4, -1, 3, -1, 2, -1] },
    { bpm: 92, root: 174.6, sc: [0, 2, 4, 7, 11], ch: [0, 5, 0, 7], mel: [2, -1, -1, 3, -1, -1, 4, -1, 3, -1, -1, 1, -1, 2, -1, -1] },
    { bpm: 126, root: 220, sc: [0, 2, 4, 5, 9], ch: [0, 7, 9, 5], mel: [4, -1, 3, -1, 2, -1, 4, 3, 0, -1, 2, -1, 1, -1, 3, -1] },
    { bpm: 112, root: 164.8, sc: [0, 1, 5, 7, 8], ch: [0, 0, 5, 7], mel: [0, -1, -1, 2, 3, -1, 4, -1, 3, -1, 2, -1, 1, 0, -1, -1] },
    { bpm: 118, root: 146.8, sc: [0, 3, 5, 6, 10], ch: [0, 0, 3, 5], mel: [0, -1, 1, 2, -1, 3, -1, -1, 4, -1, 2, -1, 3, 1, -1, 0] },
    { bpm: 130, root: 196, sc: [0, 3, 5, 7, 10], ch: [0, 5, 0, 10], mel: [3, -1, 0, 3, -1, 2, -1, 0, 4, -1, 1, -1, 2, 2, -1, -1] },
    { bpm: 136, root: 130.8, sc: [0, 1, 4, 7, 8], ch: [0, 0, 1, 8], mel: [0, 0, -1, 3, -1, 0, 4, -1, 0, 0, -1, 2, -1, 1, -1, 1] }
  ];
  function semi(root, n) { return root * Math.pow(2, n / 12); }
  function tick() {
    if (!ac || !song || ac.state !== 'running') return;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    try {
      while (nextT < ac.currentTime + 0.18) {
        const s = step % 16, bar = Math.floor(step / 16), ch = song.ch[bar % 4];
        const len = 60 / song.bpm / 4;
        if (s % 8 === 0) tone(semi(song.root / 2, ch), nextT, 0.28, 'triangle', 0.3, null, bgmBus);
        if (s % 8 === 4) { tone(semi(song.root, ch), nextT, 0.09, 'sine', 0.13, null, bgmBus); tone(semi(song.root, ch + 7), nextT, 0.09, 'sine', 0.1, null, bgmBus); }
        // 疑いが高いときは、心臓の音がまざる
        if (tense && (s % 8 === 0 || s % 8 === 2)) tone(82, nextT, 0.13, 'sine', s % 8 ? 0.4 : 0.6, 46, bgmBus);
        // ぴったりが3連続で低音がはずみ、5連続でメロディーにハモりがつく
        if (groove && (s % 8 === 3 || s % 8 === 6)) tone(semi(song.root / 2, ch + (s % 8 === 6 ? 7 : 0)), nextT, 0.12, 'triangle', 0.22, null, bgmBus);
        let m = song.mel[(s + (bar % 4 === 3 ? 5 : 0)) % 16];
        if (m >= 0) {
          if (bar % 2) m = (m + 1) % 5;
          tone(semi(song.root * 2, song.sc[m]), nextT, 0.2, 'sine', 0.2, null, bgmBus);
          tone(semi(song.root * 8, song.sc[m]), nextT, 0.04, 'sine', 0.035, null, bgmBus);
          if (groove > 1) tone(semi(song.root * (m > 2 ? 4 : 2), song.sc[(m + 2) % 5]), nextT, 0.16, 'triangle', 0.075, null, bgmBus);
        }
        // 覚醒中は、きらきらした分散和音がかさなる
        if (hype) tone(semi(song.root * 4, ch + [0, 7, 12, 19][s % 4]), nextT, 0.07, 'square', 0.035, null, bgmBus);
        if (s % 4 === 2 || (tense && s % 2 === 0)) noise(nextT, 0.03, 7000, tense ? 0.14 : 0.07, bgmBus);
        step++; nextT += len * (tense ? 0.88 : 1);
      }
    } catch (e) { /* 次の回で続ける */ }
  }

  return {
    init: init, se: se, sip: sip,
    // 長く飲むほど、すする音が高く速くなる（m は1〜2）
    sipUp: function (m) { if (!sipNode) return; try { sipNode.f.frequency.value = 700 + 800 * m; sipNode.l.frequency.value = 2 + 4 * m; } catch (e) { /* 音が変わらなくても続ける */ } },
    bgm: function (i) { const s = i == null ? null : SONGS[i % SONGS.length]; if (s !== song) { song = s; step = 0; nextT = 0; } },
    tense: function (b) { tense = !!b; },
    hype: function (b) { hype = !!b; },
    groove: function (n) { groove = n; },
    setMute: function (b) { muted = !!b; if (master) master.gain.value = muted ? 0 : 0.8; },
    sleep: function (b) {
      if (!ac) return;
      try { const p = b ? ac.suspend() : ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* なにもしない */ }
    }
  };
})();
