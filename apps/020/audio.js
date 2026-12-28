/* 音：すべて Web Audio で合成する */
window.Snd = (function () {
  'use strict';
  let ac = null, master = null, room = null, noiseBuf = null;
  let muted = false, nextT = 0, stepNo = 0, stepCb = null;
  const STEP = 60 / 104 / 4;

  function init() {
    if (ac) { resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 5;
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(comp);
      comp.connect(ac.destination);
      // せまい部屋の響き
      room = ac.createGain();
      room.gain.value = 0.22;
      const d = ac.createDelay(0.5), fb = ac.createGain(), lp = ac.createBiquadFilter();
      d.delayTime.value = 0.13;
      fb.gain.value = 0.42;
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      room.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(master);
      const n = Math.floor(ac.sampleRate * 1);
      noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
      const a = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
      nextT = ac.currentTime + 0.1;
      setInterval(tick, 50);
      resume();
    } catch (e) { ac = null; }
  }
  function resume() {
    if (ac && ac.state !== 'running') {
      try { const p = ac.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 無音で続行 */ }
    }
  }
  function sleep() {
    if (ac && ac.state === 'running') {
      try { const p = ac.suspend(); if (p && p.catch) p.catch(function () {}); } catch (e) { /* 無視 */ }
    }
  }
  function now() { return ac ? ac.currentTime : 0; }
  function setMute(m) {
    muted = m;
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.03);
  }
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.14) {
      if (stepCb) { try { stepCb(stepNo % 32, nextT); } catch (e) { /* 音だけ飛ばす */ } }
      stepNo++;
      nextT += STEP;
    }
  }

  function env(t, a, dur, vol) {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.02, dur));
    g.connect(bus || master);
    if (!bus) g.connect(room);
    return g;
  }
  /* 詠唱だけの 通り道。大家さんが 来たとき、となえかけの 声を すっと 止められる */
  let bus = null, voices = null;
  function hush() {
    if (!ac || !voices) return;
    voices.gain.setTargetAtTime(0, ac.currentTime, 0.02);
    voices = null; // つぎの 詠唱は 新しい 通り道で
  }
  function tone(type, f, t, dur, vol, f2) {
    if (!ac) return;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f), t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    o.connect(env(t, 0.006, dur, vol));
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function hiss(t, dur, vol, freq, q) {
    if (!ac) return;
    const s = ac.createBufferSource(), b = ac.createBiquadFilter();
    s.buffer = noiseBuf;
    b.type = 'bandpass';
    b.frequency.value = freq;
    b.Q.value = q || 1;
    s.connect(b);
    b.connect(env(t, 0.004, dur, vol));
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  /* 声：のこぎり波を母音の形にけずる */
  const FORM = { a: [780, 1250], i: [300, 2300], u: [330, 1150], e: [500, 1900], o: [480, 850], n: [260, 1000] };
  function voice(v, f0, t, dur, vol, f1) {
    if (!ac) return;
    const F = FORM[v] || FORM.a;
    const o = ac.createOscillator(), g = env(t, 0.018, dur, vol);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.linearRampToValueAtTime(f1, t + dur);
    for (let i = 0; i < 2; i++) {
      const b = ac.createBiquadFilter(), k = ac.createGain();
      b.type = 'bandpass';
      b.frequency.value = F[i];
      b.Q.value = i ? 9 : 6;
      k.gain.value = i ? 1.3 : 2.4;
      o.connect(b); b.connect(k); k.connect(g);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const ROW = {
    a: 'アカサタナハマヤラワガザダバパァャ', i: 'イキシチニヒミリギジヂビピィ',
    u: 'ウクスツヌフムユルグズヅブプゥュヴ', e: 'エケセテネヘメレゲゼデベペェ',
    o: 'オコソトノホモヨロヲゴゾドボポォョ', n: 'ン'
  };
  function vowel(ch) { for (const k in ROW) if (ROW[k].indexOf(ch) >= 0) return k; return ''; }

  const MORA0 = 0.092;
  /* quick：1 = ふつう。小さいほど 早口 */
  function chantLen(text, quick) { return Math.min(1.7, 0.25 + text.length * MORA0) * (quick || 1); }
  /* 荘厳な詠唱。2人のお坊さんのような声が重なる */
  /* up：何半音 高く となえるか（れんぞく詠唱で 和音に なる） */
  function chant(text, quick, up) {
    if (!ac) return;
    const t0 = ac.currentTime + 0.03, MORA = MORA0 * (quick || 1);
    const line = [0, 0, 0, 2, 0, 0, 5, 3];
    let last = 'a';
    if (!voices) { voices = ac.createGain(); voices.connect(master); voices.connect(room); }
    bus = voices;
    for (let i = 0; i < text.length && i < 16; i++) {
      const ch = text[i], t = t0 + i * MORA;
      if (ch === '・' || ch === 'ッ') continue;
      const v = vowel(ch) || last;
      last = v;
      const f = 110 * Math.pow(2, (line[i % line.length] + (up || 0)) / 12);
      voice(v, f, t, MORA * 1.7, 0.2);
      voice(v, f * 1.5, t, MORA * 1.7, 0.1);
      if ('カキクケコタチツテトパピプペポ'.indexOf(ch) >= 0) hiss(t, 0.025, 0.12, 2600, 1);
      if ('サシスセソハヒフヘホザジズゼゾ'.indexOf(ch) >= 0) hiss(t, 0.05, 0.07, 5200, 1.2);
    }
    tone('sine', 55, t0, chantLen(text, quick) + 0.2, 0.22, 110);
    bus = null;
  }

  const S = {
    /* しょぼい効果音。立派な詠唱のあとに「ぷすん」 */
    puff: function (up) {
      if (!ac) return;
      const t = ac.currentTime;
      hiss(t, 0.16, 0.22, 900, 0.8);
      tone('triangle', up ? 260 : 520, t + 0.03, 0.2, 0.25, up ? 700 : 170);
      tone('sine', 1320, t + 0.2, 0.12, 0.06);
    },
    newSpell: function () {
      if (!ac) return;
      const t = ac.currentTime + 0.18;
      [587, 784, 880, 1175].forEach(function (f, i) { tone('triangle', f, t + i * 0.07, 0.28, 0.13); });
    },
    poke: function (k) {
      if (!ac) return;
      tone('sine', 380 + k * 40, ac.currentTime, 0.12, 0.2, 620 + k * 40);
    },
    draw: function (k) {
      if (!ac) return;
      tone('sine', 300 * Math.pow(2, [0, 3, 5, 7, 10, 12][k % 6] / 12), ac.currentTime, 0.09, 0.05);
    },
    knock: function () {
      if (!ac) return;
      const t = ac.currentTime;
      [0, 0.2, 0.62, 0.82].forEach(function (d) {
        tone('sine', 210, t + d, 0.09, 0.5, 90);
        hiss(t + d, 0.03, 0.25, 700, 1);
      });
    },
    door: function () { if (ac) { hiss(ac.currentTime, 0.45, 0.16, 420, 0.7); tone('sine', 110, ac.currentTime + 0.4, 0.1, 0.3, 60); } },
    hm: function () { if (ac) voice('n', 170, ac.currentTime, 0.32, 0.4, 240); },
    thud: function () { if (ac) { tone('sine', 130, ac.currentTime, 0.2, 0.6, 45); hiss(ac.currentTime, 0.08, 0.2, 500, 0.8); } },
    /* 合体：どらの音と、えらそうな和音。最後に「ぷ」 */
    combo: function () {
      if (!ac) return;
      const t = ac.currentTime + 0.05;
      [98, 147, 233, 311].forEach(function (f, i) { tone('sine', f, t, 1.5 - i * 0.2, 0.2 - i * 0.03, f * 0.97); });
      hiss(t, 0.7, 0.1, 3800, 0.6);
      [392, 494, 587, 784].forEach(function (f, i) { tone('triangle', f, t + 0.1 + i * 0.06, 0.5, 0.12); });
      tone('square', 130, t + 0.85, 0.12, 0.06, 95);
    },
    promote: function () {
      if (!ac) return;
      const t = ac.currentTime + 0.05;
      [[523, 0], [523, 0.13], [523, 0.26], [698, 0.39], [880, 0.62], [1047, 0.78]].forEach(function (n) {
        tone('triangle', n[0], t + n[1], 0.24, 0.16); tone('square', n[0] / 2, t + n[1], 0.18, 0.04);
      });
    },
    shutter: function () { if (ac) { hiss(ac.currentTime, 0.04, 0.4, 3200, 1); hiss(ac.currentTime + 0.09, 0.05, 0.3, 1900, 1); } },
    stomp: function () { if (ac) { tone('sine', 95, ac.currentTime, 0.2, 0.4, 38); hiss(ac.currentTime, 0.05, 0.1, 400, 0.8); } },
    /* 長おしで 1つだけ もどす */
    undo: function () { if (ac) { tone('triangle', 700, ac.currentTime, 0.24, 0.2, 230); hiss(ac.currentTime + 0.1, 0.14, 0.14, 2400, 0.7); } },
    /* お知らせの はんこ */
    stamp: function () { if (ac) { tone('sine', 170, ac.currentTime, 0.12, 0.5, 60); hiss(ac.currentTime, 0.03, 0.25, 900, 0.8); } },
    drip: function () { if (ac) tone('sine', 620, ac.currentTime, 0.11, 0.09, 1500); },
    /* まばらな拍手 */
    clap: function () {
      if (!ac) return;
      for (let i = 0; i < 9; i++) hiss(ac.currentTime + i * 0.12 + Math.random() * 0.07, 0.035, 0.2 * (1 - i / 11), 1500 + Math.random() * 900, 1.4);
    },
    /* とくいわざ */
    quirk: function (k) {
      if (!ac) return;
      const t = ac.currentTime + 0.02;
      if (k === 'whistle') { tone('sine', 1500, t, 1.1, 0.12, 2350); tone('sine', 1890, t, 1.1, 0.06, 2960); hiss(t, 1, 0.08, 4200, 1.5); }
      else if (k === 'cuckoo') [0, 0.62].forEach(function (d) { tone('triangle', 784, t + d, 0.22, 0.24); tone('triangle', 622, t + d + 0.25, 0.32, 0.24); });
      else if (k === 'zap') [0, 0.07, 0.19, 0.24, 0.42].forEach(function (d) { hiss(t + d, 0.04, 0.26, 3400, 0.8); tone('square', 110, t + d, 0.04, 0.07, 60); });
      else if (k === 'crash') { tone('sine', 120, t, 0.25, 0.5, 40); [0.1, 0.22, 0.3, 0.5, 0.64, 0.7].forEach(function (d, i) { tone('triangle', 1400 + (i * 530) % 1300, t + d, 0.16, 0.12); hiss(t + d, 0.04, 0.12, 4200, 1); }); }
      else if (k === 'clink') [2100, 2600, 1900, 2900, 2300].forEach(function (f, i) { tone('sine', f, t + i * 0.09, 0.14, 0.11); });
      else if (k === 'mew') [0, 0.16, 0.38, 0.5].forEach(function (d, i) { voice('i', 520 + i * 70, t + d, 0.08, 0.14); voice('a', 600 + i * 70, t + d + 0.06, 0.22, 0.17, 440); });
      else if (k === 'robot') ['a', 'e', 'a', 'e', 'a'].forEach(function (v, i) { for (let j = 0; j < 3; j++) voice(v, 150, t + i * 0.18 + j * 0.05, 0.05, 0.3); });
      else if (k === 'sweep') for (let i = 0; i < 6; i++) hiss(t + i * 0.13, 0.1, 0.2, i % 2 ? 2600 : 1900, 1.2);
      else [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone('sine', f, t + i * 0.06, 0.16, 0.13, f * 1.2); });
    },
    sweep: function () {
      if (!ac) return;
      const t = ac.currentTime;
      [0, 0.17, 0.34].forEach(function (d) { hiss(t + d, 0.15, 0.2, 2400, 0.7); });
    }
  };

  /* 合奏：家具ごとの音色 */
  function play(kind, f, t, o) {
    if (!ac) return;
    const v = o.vol, w = o.square ? 'square' : null, q = o.square ? 0.4 : 1;
    const bend = o.bend ? f * 1.12 : 0;
    switch (kind) {
      case 'bass': tone(w || 'triangle', f / 2, t, 0.3, 0.3 * v * q, bend / 2); break;
      case 'wood': tone(w || 'sine', f * 1.5, t, 0.07, 0.3 * v * q, f); hiss(t, 0.02, 0.1 * v, 1400, 1); break;
      case 'bell': tone(w || 'sine', f * 2, t, 0.9, 0.12 * v * q, bend * 2); tone('sine', f * 5.4, t, 0.25, 0.03 * v); break;
      case 'pluck': tone(w || 'triangle', f, t, 0.22, 0.2 * v * q, bend); break;
      case 'tick': hiss(t, 0.025, 0.2 * v, o.square ? 1500 : 3600, 4); break;
      case 'swish': hiss(t, 0.16, 0.09 * v, 1500, 0.8); break;
      case 'shake': hiss(t, 0.05, 0.11 * v, 6400, 1.5); break;
      case 'mew': voice('i', f * 2, t, 0.09, 0.16 * v); voice('a', f * 2.3, t + 0.07, 0.2, 0.2 * v, f * 1.8); break;
      case 'blip': tone('square', f * 2, t, 0.06, 0.055 * v, bend * 2); break;
      case 'steam': tone('sine', f * 4, t, 0.24, 0.05 * v, f * 4.5); hiss(t, 0.2, 0.03 * v, 4200, 2); break;
      case 'kick': tone('sine', 150, t, 0.16, 0.42 * v, 45); break;
      case 'boing': tone(w || 'sine', f * 0.7, t, 0.25, 0.26 * v * q, f * 1.3); break;
    }
  }

  return {
    init: init, resume: resume, sleep: sleep, now: now, setMute: setMute, S: S, play: play, voice: voice,
    chant: chant, hush: hush, chantLen: chantLen,
    ready: function () { return !!ac && ac.state === 'running'; },
    onStep: function (cb) { stepCb = cb; }
  };
})();
