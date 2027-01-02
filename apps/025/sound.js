/* 音：すべて Web Audio で合成 */
(function () {
  'use strict';
  let ac = null, master = null, worldBus = null, lp = null, noiseBuf = null, loopF = null, loopG = null;
  let muted = false;
  let pendingNoise = null, pendingOpen = 200;
  try { muted = localStorage.getItem('egg025_mute') === '1'; } catch (e) { /* 保存できなくても平気 */ }

  function resume() {
    if (!ac || ac.state === 'running') return;
    try { const p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 無音で続行 */ }
  }

  function init() {
    if (ac) { resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 5;
      comp.connect(ac.destination);
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(comp);

      lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = pendingOpen; lp.Q.value = 0.8;
      lp.connect(master);
      worldBus = ac.createGain(); worldBus.gain.value = 1;
      worldBus.connect(lp);
      // 外の世界だけ、少し響かせる
      const dl = ac.createDelay(0.6), fb = ac.createGain(), wet = ac.createGain();
      dl.delayTime.value = 0.21; fb.gain.value = 0.32; wet.gain.value = 0.28;
      worldBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(lp);

      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      const src = ac.createBufferSource();
      src.buffer = noiseBuf; src.loop = true;
      loopF = ac.createBiquadFilter(); loopF.type = 'bandpass';
      loopG = ac.createGain(); loopG.gain.value = 0;
      src.connect(loopF); loopF.connect(loopG); loopG.connect(lp);
      src.start();
      if (pendingNoise) setNoise(pendingNoise);
      resume();
    } catch (e) { ac = null; }
  }

  function bus(o) { return o.bus === 'w' ? worldBus : master; }

  // 音の時計が止まっている間は、予約をためない（戻った時に、まとめて大きく鳴るのを防ぐ）。最初のタップの音だけは通す
  let stopped = 0;
  function live() {
    if (!ac || muted) return false;
    if (ac.state === 'running') { stopped = 0; return true; }
    const n = performance.now(); if (!stopped) stopped = n;
    return n - stopped < 300;
  }

  function tone(o) {
    if (!live()) return;
    const t = ac.currentTime + (o.at || 0), d = o.d || 0.2;
    const os = ac.createOscillator(), g = ac.createGain();
    os.type = o.type || 'sine';
    os.frequency.setValueAtTime(Math.max(20, o.f), t);
    if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g || 0.1, t + Math.min(o.a || 0.004, d * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    os.connect(g); g.connect(bus(o));
    os.start(t); os.stop(t + d + 0.03);
  }

  function noise(o) {
    if (!live()) return;
    const t = ac.currentTime + (o.at || 0), d = o.d || 0.1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g || 0.1, t + Math.min(o.a || 0.002, d * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(bus(o));
    s.start(t, Math.random() * 1.5); s.stop(t + d + 0.03);
  }

  // 外の人の話し声（ことばではない）
  function voice(pitch, n) {
    if (!live()) return;
    for (let i = 0; i < n; i++) {
      const t = ac.currentTime + i * 0.105;
      const os = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      os.type = 'sawtooth';
      const p = pitch * (0.88 + Math.random() * 0.3);
      os.frequency.setValueAtTime(p, t);
      os.frequency.linearRampToValueAtTime(p * (0.9 + Math.random() * 0.2), t + 0.1);
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.value = 420 + Math.random() * 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      os.connect(f); f.connect(g); g.connect(worldBus);
      os.start(t); os.stop(t + 0.13);
    }
  }

  function setNoise(n) {
    pendingNoise = n;
    if (!ac) return;
    loopF.frequency.setTargetAtTime(n[0], ac.currentTime, 0.05);
    loopF.Q.setTargetAtTime(n[1], ac.currentTime, 0.05);
    loopG.gain.setTargetAtTime(n[2], ac.currentTime, 0.2);
  }

  // k: 0=密閉 〜 1=全開
  function setOpen(k) {
    pendingOpen = 190 * Math.pow(75, Math.max(0, Math.min(1, k)));
    if (ac) lp.frequency.setTargetAtTime(pendingOpen, ac.currentTime, 0.09);
  }

  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  let walk = 4;

  const SND = {
    init: init, tone: tone, noise: noise, voice: voice, setNoise: setNoise, setOpen: setOpen,
    // 合唱の拍をそろえるための時計（音が使えない時は、ふつうの時計）
    time: function () { return ac && ac.state === 'running' ? ac.currentTime : performance.now() / 1000; },
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      if (ac) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.02);
      try { localStorage.setItem('egg025_mute', muted ? '1' : '0'); } catch (e) { /* 平気 */ }
      return muted;
    },
    sleep: function (hidden) {
      if (!ac) return;
      if (hidden) { try { const p = ac.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 平気 */ } }
      else resume();
    },
    // mat: 殻の材質。つつくたびに音の高さが動き、なぞると曲のようになる
    peck: function (pw, mat) {
      const r = 0.9 + Math.random() * 0.25, v = Math.min(1.2, pw + 0.15);
      walk += [-2, -1, 1, 1, 2][Math.floor(Math.random() * 5)];
      if (walk < 0) walk = 2; if (walk >= PENT.length) walk = PENT.length - 3;
      const m = Math.pow(2, PENT[walk] / 12);
      if (mat === 'glass') { tone({ f: 784 * m, d: 0.55, g: 0.15 * v, type: 'sine' }); tone({ f: 784 * m * 2.76, d: 0.2, g: 0.05 * v }); noise({ f: 6200, q: 3, d: 0.02, g: 0.3 * v }); }
      else if (mat === 'bamboo') { tone({ f: 330 * m, f2: 300 * m, d: 0.13, g: 0.38 * v, type: 'triangle' }); noise({ f: 1300 * r, q: 6, d: 0.04, g: 0.5 * v }); }
      else if (mat === 'candy') { tone({ f: 523 * m, f2: 800 * m, d: 0.08, g: 0.07 * v, type: 'square' }); noise({ f: 5200 * r, q: 2, d: 0.03, g: 0.4 * v }); noise({ f: 4300 * r, q: 2, d: 0.03, g: 0.3 * v, at: 0.045 }); }
      else if (mat === 'senbei') { for (let i = 0; i < 4; i++) noise({ f: 1500 + Math.random() * 1700, q: 1, d: 0.03 + Math.random() * 0.03, g: 0.5 * v, at: i * 0.028 }); tone({ f: 210 * r, f2: 110, d: 0.07, g: 0.25 * v, type: 'triangle' }); }
      else if (mat === 'bell') { tone({ f: 1047 * m, d: 1, g: 0.11 * v }); tone({ f: 1047 * m * 2.41, d: 0.5, g: 0.04 * v }); tone({ f: 1047 * m * 1.006, d: 0.8, g: 0.06 * v }); }
      else if (mat === 'carton') { tone({ f: 150 * r, f2: 85, d: 0.13, g: 0.5 * v }); noise({ f: 520, q: 0.8, type: 'lowpass', d: 0.1, g: 0.7 * v }); }
      else {
        tone({ f: 330 * r, f2: 120, d: 0.09, g: 0.34 * Math.min(1.3, pw + 0.3), type: 'triangle' });
        noise({ f: 2300 * r, q: 2, d: 0.035, g: 0.4 * v });
      }
      if (pw > 1.5) {
        tone({ f: 130, f2: 38, d: 0.4, g: 0.8 });
        noise({ f: 500, q: 0.6, d: 0.22, g: 0.55, type: 'lowpass' });
      }
    },
    crackle: function (n) {
      for (let i = 0; i < n; i++) {
        noise({ f: 2600 + Math.random() * 4500, q: 5, d: 0.012 + Math.random() * 0.02, g: 0.35, at: 0.02 + i * 0.022 + Math.random() * 0.03 });
      }
    },
    shard: function (i) {
      const f = 1500 + Math.random() * 1700, at = 0.05 + (i || 0) * 0.05;
      noise({ f: 3800, q: 1.5, d: 0.05, g: 0.22, at: at });
      tone({ f: f, d: 0.16, g: 0.06, at: at + 0.16 });
      tone({ f: f * 1.47, d: 0.1, g: 0.035, at: at + 0.25 });
    },
    heart: function () {
      tone({ f: 62, f2: 40, d: 0.16, g: 0.5, a: 0.02 });
      tone({ f: 52, f2: 36, d: 0.2, g: 0.36, a: 0.02, at: 0.19 });
    },
    birth: function () {
      noise({ f: 900, f2: 5000, q: 0.5, d: 0.5, g: 0.6 });
      for (let i = 0; i < 14; i++) noise({ f: 2500 + Math.random() * 4000, q: 4, d: 0.03, g: 0.3, at: Math.random() * 0.35 });
      [392, 523, 659, 784, 1047].forEach(function (f, i) {
        tone({ f: f, d: 1.3 - i * 0.1, g: 0.13, type: 'triangle', at: 0.1 + i * 0.07 });
        tone({ f: f * 2.003, d: 0.7, g: 0.035, at: 0.1 + i * 0.07 });
      });
    },
    nested: function () {
      noise({ f: 1400, q: 0.6, d: 0.35, g: 0.5 });
      [330, 311, 294, 220].forEach(function (f, i) {
        tone({ f: f, f2: i === 3 ? f * 0.8 : f, d: i === 3 ? 0.7 : 0.22, g: 0.14, type: 'triangle', at: 0.25 + i * 0.2 });
      });
    },
    // notes: [[開始Hz, 終わりHz, 長さ], ...]
    cry: function (type, notes) {
      let at = 0;
      notes.forEach(function (n) {
        tone({ f: n[0], f2: n[1], d: n[2], g: type === 'sine' ? 0.26 : 0.12, type: type, at: at, a: 0.012 });
        at += n[2] * 0.85;
      });
    },
    stamp: function () {
      tone({ f: 150, f2: 60, d: 0.14, g: 0.6 });
      noise({ f: 700, q: 0.8, d: 0.06, g: 0.4 });
    },
    knock: function () {
      tone({ f: 210, f2: 95, d: 0.13, g: 0.6, type: 'triangle' });
      noise({ f: 750, q: 1.5, d: 0.05, g: 0.6 });
    },
    shutter: function () {
      noise({ f: 3200, q: 1.5, d: 0.03, g: 0.5 }); noise({ f: 2200, q: 1.5, d: 0.05, g: 0.45, at: 0.09 });
      tone({ f: 1568, d: 0.35, g: 0.08, at: 0.2 }); tone({ f: 2093, d: 0.45, g: 0.08, at: 0.28 });
    },
    cheer: function () {
      noise({ f: 1000, f2: 1900, q: 0.6, d: 1.2, g: 0.35, a: 0.3 });
      [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ f: f, d: 0.4, g: 0.13, type: 'triangle', at: i * 0.09 }); });
    },
    page: function () { noise({ f: 1800, f2: 4600, q: 0.7, d: 0.2, g: 0.3, a: 0.06 }); },
    hop: function () { tone({ f: 260, f2: 620, d: 0.13, g: 0.14 }); }
  };
  window.SND = SND;
})();
