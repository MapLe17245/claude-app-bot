// しゃっくり茸の森：音と振動（Web Audio でその場で作る・外部ファイルなし）
// game.js より先に読み込む。window.HicAudio だけを外に出す。
(function () {
  'use strict';

  var AC = null, master = null, noiseBuf = null, muted = false;
  var muteBtn = document.getElementById('mute');
  var CHOIR_NOTES = [523, 587, 659, 784, 880, 1046];
  try { muted = localStorage.getItem('hic_mute') === '1'; } catch (e) {}
  if (muteBtn) muteBtn.textContent = muted ? '×' : '♪';

  function initAudio() {
    if (AC) { try { if (AC.state === 'suspended') AC.resume(); } catch (e) {} return; }
    try {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      AC = new A();
      master = AC.createGain(); master.gain.value = muted ? 0 : 0.8;
      master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 1, AC.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; }
  }
  // スマホのブルッ（音を消している時は鳴らさない・タップ後だけ）
  function buzz(p) {
    if (muted || !AC) return;
    try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {}
  }
  function env(g, t, a, peak, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + rel);
  }
  function tone(type, f0, f1, dur, vol, delay) {
    if (!AC) return;
    var t = AC.currentTime + (delay || 0);
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, 0.008, vol, dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, filt, f0, f1) {
    if (!AC) return;
    var t = AC.currentTime;
    var s = AC.createBufferSource(); s.buffer = noiseBuf;
    var f = AC.createBiquadFilter(); f.type = filt;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = AC.createGain(); env(g, t, 0.005, vol, dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t); s.stop(t + dur + 0.05);
  }
  var SND = {
    hic: function (p) { tone('triangle', 260 * p, 720 * p, 0.09, 0.35); noise(0.05, 0.25, 'bandpass', 1800, 900); },
    inhale: function (p, dur) { noise(dur * 0.9, 0.035, 'bandpass', 500 * p, 1500 * p); },
    scare: function () { tone('sawtooth', 220, 70, 0.22, 0.22); noise(0.15, 0.3, 'lowpass', 3000, 300); },
    perfect: function (c) { var b = 1 + Math.min(c, 20) * 0.03; tone('sine', 1046 * b, 1046 * b, 0.18, 0.18, 0.04); tone('sine', 1568 * b, 1568 * b, 0.25, 0.14, 0.1); },
    good: function () { tone('sine', 784, 784, 0.15, 0.14, 0.04); },
    early: function () { tone('square', 200, 150, 0.12, 0.08); },
    miss: function () { tone('triangle', 400, 900, 0.12, 0.12); },
    burst: function () { noise(0.6, 0.5, 'lowpass', 2500, 80); tone('sine', 160, 40, 0.5, 0.4); },
    level: function () { tone('square', 523, 523, 0.1, 0.08); tone('square', 659, 659, 0.1, 0.08, 0.1); tone('square', 784, 784, 0.2, 0.08, 0.2); },
    over: function () { tone('triangle', 440, 220, 0.4, 0.2); tone('triangle', 330, 110, 0.7, 0.2, 0.35); },
    sigh: function () { noise(0.5, 0.12, 'lowpass', 1200, 200); tone('sine', 500, 300, 0.4, 0.06); },
    giggle: function () { for (var i = 0; i < 4; i++) tone('triangle', 900 - i * 60, 700 - i * 60, 0.06, 0.12, i * 0.08); },
    fever: function () { var n = [523, 659, 784, 1046, 1318]; for (var i = 0; i < n.length; i++) tone('square', n[i], n[i], 0.12, 0.07, i * 0.07); },
    chime: function () { tone('sine', 1318, 1318, 0.3, 0.08); tone('sine', 1760, 1760, 0.4, 0.06, 0.08); },
    change: function () { tone('sine', 300, 900, 0.18, 0.1); tone('sine', 900, 450, 0.18, 0.1, 0.18); },
    tsura: function (p) { tone('sine', 500 * p, 800 * p, 0.08, 0.08); tone('sine', 800 * p, 600 * p, 0.08, 0.06, 0.08); },
    drop: function () { tone('sine', 1800, 900, 0.12, 0.08); },
    gulp: function () { for (var i = 0; i < 3; i++) { tone('sine', 220 + i * 30, 120, 0.1, 0.2, i * 0.16); noise(0.08, 0.08, 'lowpass', 600, 200); } tone('sine', 660, 1320, 0.3, 0.1, 0.5); },
    rain: function () { for (var i = 0; i < 6; i++) tone('sine', 1500 + Math.random() * 900, 900, 0.07, 0.04, 0.3 + i * 0.12); },
    rumble: function () { noise(1.0, 0.45, 'lowpass', 260, 50); tone('sine', 70, 38, 1.2, 0.4); tone('sawtooth', 55, 45, 1.0, 0.08, 0.2); },
    bossHic: function () { tone('triangle', 110, 330, 0.16, 0.5); tone('sine', 70, 40, 0.3, 0.4); noise(0.12, 0.35, 'bandpass', 700, 300); },
    bossHit: function () { tone('square', 196, 98, 0.18, 0.12); noise(0.2, 0.3, 'lowpass', 1600, 200); },
    bossDown: function () { var n = [392, 523, 659, 784, 1046, 1318, 1568]; for (var i = 0; i < n.length; i++) tone('square', n[i], n[i], 0.14, 0.07, i * 0.08); tone('sine', 1046, 2093, 0.6, 0.1, 0.6); },
    combo2: function () { tone('square', 784, 784, 0.08, 0.07, 0.12); tone('square', 1175, 1175, 0.14, 0.07, 0.2); },
    flyGet: function () { var n = [1568, 1976, 2349, 3136]; for (var i = 0; i < n.length; i++) tone('sine', n[i], n[i] * 1.02, 0.12, 0.06, i * 0.06); },
    flySave: function () { tone('sine', 2093, 1568, 0.15, 0.08); tone('triangle', 1318, 1760, 0.2, 0.08, 0.08); noise(0.15, 0.08, 'highpass', 4000, 8000); },
    rainStart: function () { var n = [784, 988, 1175, 1568, 1976]; for (var i = 0; i < n.length; i++) tone('sine', n[i], n[i], 0.2, 0.08, i * 0.09); noise(1.2, 0.05, 'highpass', 3000, 6000); },
    rainCatch: function (k) { var f = 880 * Math.pow(2, (k % 12) / 12); tone('sine', f, f * 1.5, 0.08, 0.1); },
    mission: function () { var n = [659, 880, 1109, 1319]; for (var i = 0; i < n.length; i++) tone('triangle', n[i], n[i], 0.12, 0.1, i * 0.06); tone('sine', 1760, 2637, 0.35, 0.07, 0.26); },
    cliff: function () { tone('sawtooth', 120, 600, 0.18, 0.08); tone('sine', 1568, 2093, 0.3, 0.1, 0.12); },
    star: function () { for (var i = 0; i < 5; i++) tone('sine', 2637 - i * 180, 2349 - i * 180, 0.1, 0.05, i * 0.07); },
    wish: function () { var n = [784, 1046, 1318, 1568, 2093, 2637]; for (var i = 0; i < n.length; i++) { tone('sine', n[i], n[i], 0.25, 0.08, i * 0.06); tone('triangle', n[i] * 2, n[i] * 2, 0.15, 0.03, i * 0.06 + 0.03); } },
    choirStart: function () { var n = [392, 523, 659, 784]; for (var i = 0; i < n.length; i++) { tone('triangle', n[i], n[i], 0.22, 0.09, i * 0.12); tone('sine', n[i] * 2, n[i] * 2, 0.18, 0.03, i * 0.12); } },
    choirNote: function (k) { var f = CHOIR_NOTES[Math.min(CHOIR_NOTES.length - 1, Math.max(0, k - 1))]; tone('triangle', f, f, 0.32, 0.13, 0.05); tone('sine', f * 1.5, f * 1.5, 0.28, 0.05, 0.05); tone('sine', f * 2, f * 2.01, 0.25, 0.04, 0.05); },
    bravo: function () { var ch = [523, 659, 784, 1046]; for (var i = 0; i < ch.length; i++) tone('triangle', ch[i], ch[i], 0.7, 0.07, 0.02 * i); var n = [1046, 1175, 1318, 1568, 2093]; for (var j = 0; j < n.length; j++) tone('sine', n[j], n[j], 0.14, 0.06, 0.4 + j * 0.07); },
    tick: function (p) { var f = 700 + 900 * p; tone('square', f, f, 0.03, 0.035); },
    stamp: function (v) { tone('sine', 150, 55, 0.22, 0.38 * v); noise(0.12, 0.22 * v, 'lowpass', 1400, 200); tone('triangle', 1318, 1318, 0.12, 0.05 * v, 0.06); },
    rainEnd: function () { tone('sine', 1046, 1046, 0.2, 0.08); tone('sine', 1318, 1318, 0.2, 0.08, 0.1); tone('sine', 2093, 2093, 0.4, 0.08, 0.2); }
  };

  function toggleMute() {
    muted = !muted;
    if (muteBtn) muteBtn.textContent = muted ? '×' : '♪';
    try { localStorage.setItem('hic_mute', muted ? '1' : '0'); } catch (err) {}
    initAudio();
    if (master) master.gain.value = muted ? 0 : 0.8;
  }
  if (muteBtn) {
    muteBtn.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); e.preventDefault();
      toggleMute();
    });
  }

  window.HicAudio = {
    init: initAudio,
    buzz: buzz,
    SND: SND,
    toggleMute: toggleMute,
    ready: function () { return !!AC; },
    isMuted: function () { return muted; }
  };
})();
