'use strict';
// ===== 音（すべて Web Audio で合成） =====
const SND = { ac: null, master: null, echo: null, noise: null, on: true, next: 0, step: 0, n: 0, m: RULES[4].mus, last: {}, lp: null, cut: 18000, st: 0, len: 0, onBar: null };
function sndTown(st) {
  SND.st = st;
  SND.cut = [18000, 18000, 4200, 1500][st] || 18000;
  if (SND.ac && SND.lp) SND.lp.frequency.setTargetAtTime(SND.cut, SND.ac.currentTime, .25);
}

function sndInit() {
  if (SND.ac) {
    if (SND.ac.state !== 'running') { try { const r = SND.ac.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const a = new AC();
    const comp = a.createDynamicsCompressor();
    comp.connect(a.destination); SND.out = comp; // 監視カメラの録音は、ここから分ける
    const m = a.createGain();
    m.gain.value = SND.on ? .8 : 0;
    const lp = a.createBiquadFilter(); // 町ごとの響き（海の底は、こもる）
    lp.type = 'lowpass'; lp.frequency.value = SND.cut; lp.Q.value = .5;
    m.connect(lp); lp.connect(comp); SND.lp = lp;
    const d = a.createDelay(1), fb = a.createGain(), eg = a.createGain();
    d.delayTime.value = .27; fb.gain.value = .32; eg.gain.value = .3;
    eg.connect(d); d.connect(fb); fb.connect(d); d.connect(m);
    const len = a.sampleRate * .5 | 0, buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    SND.ac = a; SND.master = m; SND.echo = eg; SND.noise = buf;
    SND.next = a.currentTime + .08; SND.step = 0;
    if (a.state !== 'running') { const r = a.resume(); if (r && r.catch) r.catch(() => {}); }
  } catch (e) { SND.ac = null; }
}

function sndMute(on) {
  SND.on = on;
  if (SND.ac) SND.master.gain.setTargetAtTime(on ? .8 : 0, SND.ac.currentTime, .03);
}

const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

function tone(f, t, d, type, v, f2, echo, atk) {
  const a = SND.ac; if (!a) return;
  const o = a.createOscillator(), g1 = a.createGain();
  const at = atk || .006;
  o.type = type;
  o.frequency.setValueAtTime(Math.max(20, f), t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
  g1.gain.setValueAtTime(.0001, t);
  g1.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + at);
  g1.gain.exponentialRampToValueAtTime(.0001, t + at + d);
  o.connect(g1); g1.connect(SND.master);
  if (echo) g1.connect(SND.echo);
  o.start(t); o.stop(t + at + d + .03);
}

function hiss(t, d, v, type, f, f2) {
  const a = SND.ac; if (!a) return;
  const s = a.createBufferSource(), fl = a.createBiquadFilter(), g1 = a.createGain();
  s.buffer = SND.noise; s.loop = true;
  fl.type = type; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
  g1.gain.setValueAtTime(v, t);
  g1.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(fl); fl.connect(g1); g1.connect(SND.master);
  s.start(t); s.stop(t + d + .02);
}

function lead(kind, f, t, d) {
  if (kind === 'pluck') { tone(f, t, .28, 'triangle', .17, 0, true); tone(f * 2, t, .09, 'sine', .05); }
  else if (kind === 'bell') { tone(f, t, .8, 'sine', .13, 0, true); tone(f * 3, t, .3, 'sine', .03, 0, true); }
  else if (kind === 'sq') tone(f, t, .13, 'square', .05, 0, true);
  else if (kind === 'brass') { tone(f, t, d * 1.1, 'sawtooth', .045, 0, true, .03); tone(f * 1.005, t, d * 1.1, 'square', .022, 0, false, .03); }
  else { tone(f, t, d * 2.2, 'sine', .11, 0, true, .06); tone(f * 2.003, t, d * 1.6, 'sine', .022, 0, true, .06); }
}

function degree(m, ch) {
  if (!ch || ch === '-') return null;
  const n = parseInt(ch, 16), s = SC[m.sc];
  if (isNaN(n)) return null;
  return s[n % s.length] + 12 * Math.floor(n / s.length);
}

function playStep(st, t) {
  const m = SND.m; if (!m) return;
  const sd = 15 / m.bpm;
  if (SND.st === 1 && st % 2) t += sd * .3; // 夜の大都会は、少しはねるリズム
  const a = degree(m, m.mel[st % 32]);
  if (a !== null && SND.st === 2 && st % 8 === 0) tone(mtof(m.root + 24 + a), t + sd * 3, 1.1, 'sine', .045, 0, true); // 月面は、遠くで鐘
  if (a !== null && SND.st === 3 && st % 4 === 0) tone(mtof(m.root + a) * 1.007, t, sd * 3, 'sine', .08, 0, true, .05); // 海の底は、低い声
  if (a !== null) lead(m.lead, mtof(m.root + 12 + a), t, sd * 2);
  // 曲の展開：そのまま → ハモり → 合いの手 → ハモり＋太鼓のおかず、の4つを回す
  const part = (SND.n >> 5) % 4;
  if (a !== null && part % 2 === 1 && st % 4 === 0) lead(m.lead, mtof(m.root + 24 + a), t, sd);
  if (part === 2 && a === null && st % 2 === 0) { // 低音の和音をくずした、小さな合いの手
    let c = null; for (let j = st % 16; j >= 0 && c === null; j--) { const n = parseInt(m.bas[j], 16); if (!isNaN(n)) c = n; }
    if (c !== null) { const s = SC[m.sc], n = c + [0, 2, 4, 2][(st >> 1) % 4]; tone(mtof(m.root + 12 + s[n % s.length] + 12 * Math.floor(n / s.length)), t, .16, 'sine', .055, 0, true); }
  }
  if (part === 3 && st % 32 > 27 && m.dr.includes('s')) { hiss(t, .09, .06 + (st % 4) * .025, 'bandpass', 1500 + (st % 4) * 350); tone(190 - (st % 4) * 26, t, .1, 'sine', .16, 70); }
  const b = degree(m, m.bas[st % 16]);
  if (b !== null) tone(mtof((m.root % 12) + 36 + b), t, sd * 1.7, 'triangle', .22);
  const d = m.dr[st % 16];
  if (d === 'k' || d === 'b') tone(135, t, .16, 'sine', .42, 46);
  if (d === 's' || d === 'b') hiss(t, .1, .13, 'bandpass', 1900);
  if (d === 'h') hiss(t, .035, .07, 'highpass', 7500);
}

function sndTick() {
  const a = SND.ac;
  if (!a || a.state !== 'running') return;
  const now = a.currentTime;
  if (SND.next < now - .2) SND.next = now + .04;
  while (SND.next < now + .13) {
    if (SND.len && SND.step >= SND.len) { SND.step = 0; if (SND.onBar) SND.onBar(); } // 自動信号：フレーズの変わり目で色を変える
    playStep(SND.step, SND.next);
    SND.next += 15 / SND.m.bpm;
    SND.step++; SND.n++;
  }
}

// 絵を音に合わせるための拍（音が動いていなければ null）
function sndBeat() {
  const a = SND.ac;
  if (!a || a.state !== 'running') return null;
  return Math.max(0, (SND.step - (SND.next - a.currentTime) * SND.m.bpm / 15) / 4);
}

function sfx(k, v) {
  const a = SND.ac;
  if (!a || a.state !== 'running' || !SND.on) return;
  const t = a.currentTime;
  if (SND.last[k] && t - SND.last[k] < .09) return;
  SND.last[k] = t;
  switch (k) {
    case 'lamp': { const f = mtof(60 + SC.pen[v % 5] + 12 * Math.floor(v / 5)); tone(f, t, .35, 'triangle', .2, 0, true); tone(f * 1.5, t + .05, .3, 'sine', .1, 0, true); break; }
    case 'mix': v.forEach((n, i) => { const f = mtof(60 + SC.pen[n % 12 % 5] + 12 * Math.floor(n % 12 / 5)); tone(f, t + i * .07, .4, i ? 'sine' : 'triangle', .17, 0, true); }); hiss(t, .16, .05, 'bandpass', 900, 3800); break;
    case 'join': [60, 64, 67, 71, 72, 76, 79].forEach((n, i) => tone(mtof(n), t + i * .05, .7, 'triangle', .13, 0, true)); tone(90, t, .3, 'sine', .4, 45); hiss(t + .3, .5, .07, 'highpass', 5000); break;
    case 'thanks': [67, 71, 74, 79, 78, 79, 83].forEach((n, i) => tone(mtof(n), t + i * .075, .45, 'triangle', .15, 0, true)); [.5, .62, .7, .82, .9].forEach(o => hiss(t + o, .05, .07, 'bandpass', 1500 + o * 900)); break;
    case 'launch': hiss(t, .5, .13, 'bandpass', 700, 5200); tone(200, t, .45, 'sine', .08, 1500); break;
    case 'lift': tone(340, t, .14, 'sine', .15, 760); break;
    case 'stack': { const f = mtof(60 + SC.pen[(v - 1) % 5] + 12 * Math.min(2, Math.floor((v - 1) / 5))); tone(150, t, .1, 'sine', .25, 70); tone(f, t, .3, 'triangle', .2, 0, true); tone(f * 2, t + .06, .25, 'sine', .1, 0, true); break; }
    case 'paint': { const k = (v - 1) % 16, n = k < 8 ? k : 15 - k; tone(mtof(67 + SC.pen[n % 5] + 12 * Math.floor(n / 5)), t, .16, 'triangle', .13, 0, true); hiss(t, .09, .05, 'bandpass', 1300, 2600); break; }
    case 'land': tone(170, t, .13, 'sine', .3, 60); hiss(t, .06, .1, 'lowpass', 1000); break;
    case 'snap': hiss(t, .04, .3, 'highpass', 3000); hiss(t + .09, .07, .24, 'bandpass', 2200); break;
    case 'meet': [0, 2, 1, 4].forEach((n, i) => tone(mtof(64 + (v || 0) + SC.pen[n]), t + i * .08, .3, 'triangle', .16, 0, true)); break;
    case 'bell': tone(1568, t, .3, 'sine', .11, 0, true); tone(1244, t + .13, .45, 'sine', .11, 0, true); break;
    case 'dusk': [76, 72, 69, 65, 60].forEach((n, i) => tone(mtof(n), t + i * .13, .7, 'triangle', .15, 0, true)); tone(330, t, .9, 'sine', .08, 110); break;
    case 'dawn': [60, 65, 69, 72, 77].forEach((n, i) => tone(mtof(n), t + i * .08, .5, 'triangle', .15, 0, true)); tone(150, t, .5, 'sine', .08, 480); break;
    case 'sig': [0, .11, .22].forEach((o, i) => tone(mtof(62 + (v || 0) * 2 + [0, 5, 3][i]), t + o, .08, 'square', .06, 0, true)); break;
    case 'off': tone(420, t, .35, 'sine', .25, 60); break;
    case 'stamp': tone(110, t, .18, 'square', .16, 50); hiss(t, .08, .3, 'lowpass', 900); [72, 76, 79, 84].forEach((n, i) => tone(mtof(n), t + .1 + i * .06, .3, 'triangle', .15, 0, true)); break;
    case 'hop': tone(300, t, .1, 'sine', .08, 620); break;
    case 'slip': tone(900, t, .22, 'sine', .1, 260); break;
    case 'bug': tone(190, t, .3, 'sawtooth', .07, 260); tone(196, t + .1, .3, 'sawtooth', .07, 150); break;
    case 'whistle': [0, .16].forEach(o => { tone(2300, t + o, .1, 'square', .035, 2450); tone(2380, t + o, .1, 'sine', .08); }); break;
    case 'honk': [349, 440].forEach(f => { tone(f, t, .13, 'square', .06); tone(f, t + .18, .24, 'square', .06); }); break;
    case 'set': tone(700, t, .08, 'square', .06, 1100); break;
    case 'ui': tone(520, t, .06, 'triangle', .14, 760); break;
    case 'poke': tone(mtof(72 + SC.pen[Math.random() * 5 | 0]), t, .15, 'sine', .12, 0, true); break;
    case 'move': [60, 64, 67, 72, 76].forEach((n, i) => tone(mtof(n), t + i * .07, .35, 'triangle', .14, 0, true)); break;
    case 'finale': [60, 64, 67, 72, 67, 72, 76, 84].forEach((n, i) => tone(mtof(n), t + i * .12, .6, 'triangle', .17, 0, true)); break;
  }
}
