'use strict';
/*
 * かき氷登山鉄道 sound.js — 音（Web Audio でぜんぶ生成。外部の音声ファイルは使わない）
 * main.js より先に読みこむ。ここの名前（tone・noise・sfx○○・muted など）は main.js から使う。
 * ゲームの状態には触らない「音を鳴らすだけ」の関数だけを置く。
 * （WAFER など main.js の定数を使う効果音は main.js の「音」の見出しに残している）
 */
let AC = null, master = null, muted = false, noiseBuf = null, shaveGain = null, shaveFilt = null, railGain = null, railFilt = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    AC = new C();
    master = AC.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(AC.destination);
    const len = AC.sampleRate;
    noiseBuf = AC.createBuffer(1, len, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    shaveFilt = AC.createBiquadFilter(); shaveFilt.type = 'bandpass'; shaveFilt.frequency.value = 3000; shaveFilt.Q.value = 0.9;
    shaveGain = AC.createGain(); shaveGain.gain.value = 0;
    src.connect(shaveFilt); shaveFilt.connect(shaveGain); shaveGain.connect(master);
    src.start();
    // 走行音（ゴトゴト…という低いうなり）
    const src2 = AC.createBufferSource(); src2.buffer = noiseBuf; src2.loop = true;
    railFilt = AC.createBiquadFilter(); railFilt.type = 'lowpass'; railFilt.frequency.value = 160; railFilt.Q.value = 2;
    railGain = AC.createGain(); railGain.gain.value = 0;
    src2.connect(railFilt); railFilt.connect(railGain); railGain.connect(master);
    src2.start(0, 0.37);
  } catch (e) { AC = null; }
}
function tone(f, dur, o) {
  if (!AC) return;
  o = o || {};
  try {
    const t = AC.currentTime + (o.when || 0);
    const osc = AC.createOscillator(), g = AC.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
    const v = o.vol || 0.15;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  } catch (e) { /* noop */ }
}
function noise(dur, o) {
  if (!AC || !noiseBuf) return;
  o = o || {};
  try {
    const t = AC.currentTime + (o.when || 0);
    const src = AC.createBufferSource(); src.buffer = noiseBuf;
    const fl = AC.createBiquadFilter(); fl.type = o.ft || 'lowpass'; fl.frequency.value = o.freq || 800; fl.Q.value = o.q || 1;
    const g = AC.createGain();
    g.gain.setValueAtTime(o.vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  } catch (e) { /* noop */ }
}
function sfxDrip(f) { tone(700 + f * 60 + Math.random() * 200, 0.09, { to: 260, vol: 0.08 }); }
function sfxClack() { noise(0.05, { freq: 900, vol: 0.12 }); noise(0.05, { freq: 700, vol: 0.1, when: 0.09 }); }
function sfxBridge() { tone(150, 0.12, { to: 95, vol: 0.07, type: 'triangle' }); noise(0.06, { freq: 420, vol: 0.1 }); tone(140, 0.1, { to: 90, vol: 0.06, type: 'triangle', when: 0.1 }); noise(0.05, { freq: 380, vol: 0.08, when: 0.1 }); }
function sfxDepart() {
  noise(0.35, { ft: 'highpass', freq: 2600, vol: 0.07 }); // ドアがしまる「プシュー」
  tone(880, 0.12, { type: 'square', vol: 0.05, when: 0.3 }); tone(880, 0.35, { type: 'square', vol: 0.05, when: 0.46 });
}
function sfxBrake() { tone(2350, 0.32, { to: 1900, type: 'sine', vol: 0.018, att: 0.05 }); noise(0.25, { ft: 'bandpass', freq: 1400, q: 3, vol: 0.05 }); }
function playMelody(m, delay) {
  delay = delay || 0;
  m.notes.forEach((n, i) => {
    const f = m.base * Math.pow(2, n / 12);
    tone(f, 0.28, { type: m.wave, vol: 0.13, when: delay + i * 0.13 });
    tone(f * 2, 0.18, { type: 'sine', vol: 0.03, when: delay + i * 0.13 });
  });
}
function sfxChime() { tone(1318, 0.45, { type: 'triangle', vol: 0.07 }); tone(1046, 0.6, { type: 'triangle', vol: 0.07, when: 0.22 }); }
function sfxPop() { tone(500 + Math.random() * 300, 0.06, { to: 900, vol: 0.05 }); }
function sfxGold() { [0, 7, 12, 16, 19, 24].forEach((n, i) => tone(1046 * Math.pow(2, n / 12), 0.2, { type: 'sine', vol: 0.06, when: i * 0.04 })); }
function sfxOpen() { [0, 4, 7, 12].forEach((n, i) => tone(660 * Math.pow(2, n / 12), 0.2, { type: 'triangle', vol: 0.1, when: i * 0.07 })); }
function sfxClose() { [7, 4, 0, -5].forEach((n, i) => tone(440 * Math.pow(2, n / 12), 0.25, { type: 'sine', vol: 0.09, when: i * 0.12 })); }
// 改名：めくれはじめの「カタ」→ 駅名標が裏返る瞬間（0.35秒）に「パタッ」→ 新しい駅名の発車メロディの頭3音を小さく
function sfxRename(s) {
  noise(0.04, { ft: 'bandpass', freq: 2200, q: 2, vol: 0.07 });
  noise(0.07, { ft: 'bandpass', freq: 1100, q: 1.5, vol: 0.16, when: 0.34 });
  tone(180, 0.08, { to: 110, vol: 0.09, type: 'triangle', when: 0.34 });
  const m = s && s.mel;
  if (m) m.notes.slice(0, 3).forEach((n, i) => tone(m.base * 2 * Math.pow(2, n / 12), 0.16, { type: 'triangle', vol: 0.06, when: 0.5 + i * 0.09 }));
  else tone(780, 0.15, { type: 'square', vol: 0.04, when: 0.45 });
}
// シロップの味で駅が改名したときの「ジャーン！」（駅名標がめくれ終わるころに鳴る）。big ははじめての1回
// up：改名れんさで上げる半音の数（れんさするほど高く明るくなる）
function sfxFlavor(s, big, up) {
  const d = 0.72, b = (s && s.mel ? s.mel.base * 2 : 784) * Math.pow(2, (up || 0) / 12);
  [0, 4, 7, 12].forEach(n => tone(b * Math.pow(2, n / 12), big ? 0.9 : 0.5, { type: 'triangle', vol: big ? 0.07 : 0.05, when: d }));
  tone(b / 2, big ? 0.7 : 0.4, { type: 'sine', vol: 0.09, when: d });
  for (let i = 0; i < (big ? 8 : 4); i++) tone(b * 4 * Math.pow(2, ((i * 5) % 12) / 12), 0.12, { type: 'sine', vol: 0.025, when: d + 0.08 + i * 0.06 });
}
function sfxUnlock() { [0, 4, 7, 11, 14, 19].forEach((n, i) => tone(784 * Math.pow(2, n / 12), 0.3, { type: 'triangle', vol: 0.1, when: i * 0.06 })); }
function sfxMochi() { tone(260, 0.18, { to: 150, vol: 0.16 }); tone(520, 0.1, { to: 380, vol: 0.06, when: 0.03 }); }
function sfxFruit() { tone(1100, 0.07, { to: 1700, vol: 0.08 }); noise(0.05, { ft: 'highpass', freq: 2500, vol: 0.06, when: 0.02 }); }
function sfxWafer() { noise(0.09, { ft: 'highpass', freq: 3000, vol: 0.16 }); noise(0.07, { ft: 'bandpass', freq: 1800, vol: 0.12, when: 0.07 }); noise(0.05, { ft: 'highpass', freq: 4000, vol: 0.08, when: 0.13 }); }
function sfxStamp(r) {
  noise(0.08, { freq: 260, vol: 0.32 }); tone(120, 0.12, { to: 60, vol: 0.2 });
  if (r >= 2) [0, 5, 9, 12].forEach((n, i) => tone(880 * Math.pow(2, n / 12), 0.18, { type: 'triangle', vol: 0.07, when: 0.12 + i * 0.07 }));
  if (r >= 4) sfxGold();
}
function sfxClick() { tone(1200, 0.05, { type: 'square', vol: 0.04 }); }
function sfxPhase(p) {
  if (p === 0) { // 朝：のぼる和音＋小鳥
    [0, 4, 7, 12, 16].forEach((n, i) => tone(660 * Math.pow(2, n / 12), 0.35, { type: 'triangle', vol: 0.08, when: i * 0.09 }));
    for (let k = 0; k < 3; k++) tone(2300 + k * 200, 0.07, { to: 3100, vol: 0.04, when: 0.6 + k * 0.12 });
  } else if (p === 1) {
    tone(1046, 0.5, { type: 'triangle', vol: 0.08 }); tone(1318, 0.6, { type: 'triangle', vol: 0.08, when: 0.18 });
  } else if (p === 2) {
    [12, 9, 7, 4, 2, 0].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 0.45, { type: 'sine', vol: 0.09, when: i * 0.2 }));
  } else {
    [0, 7, 12, 19].forEach((n, i) => tone(294 * Math.pow(2, n / 12), 1.2, { type: 'sine', vol: 0.08, when: i * 0.28, att: 0.08 }));
    tone(1760, 0.8, { type: 'sine', vol: 0.025, when: 1.1 });
  }
}
