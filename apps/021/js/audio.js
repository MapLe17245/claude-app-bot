'use strict';
/* 音はぜんぶ Web Audio API で合成する */

const AU = { ctx: null, master: null, bus: null, song: null, muted: false, next: 0, step: 0, bgm: false, boss: false, fever: false, hurry: false, lay: 0, night: false, tense: 0, nbuf: null };
const SCALE = [0, 2, 4, 5, 7, 9, 11];
function degHz(d, base) {
  const o = Math.floor(d / 7), k = ((d % 7) + 7) % 7;
  return (base || 261.63) * Math.pow(2, o + SCALE[k] / 12);
}

function auInit() {
  if (AU.ctx) {
    if (AU.ctx.state !== 'running') { try { const p = AU.ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    return;
  }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = new C();
    AU.ctx = ctx;
    AU.master = ctx.createGain();
    AU.master.gain.value = AU.muted ? 0 : 0.8;
    const comp = ctx.createDynamicsCompressor();
    AU.master.connect(comp); comp.connect(ctx.destination);
    AU.bus = ctx.createGain(); AU.bus.gain.value = 0.55; AU.bus.connect(AU.master);
    const len = ctx.sampleRate;
    AU.nbuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = AU.nbuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.next = ctx.currentTime + 0.1;
    if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
  } catch (e) { AU.ctx = null; }
}

function auMute(m) {
  AU.muted = m;
  if (AU.ctx) AU.master.gain.setTargetAtTime(m ? 0 : 0.8, AU.ctx.currentTime, 0.02);
}

// 大事な 音が 鳴る あいだだけ、BGMを 小さくする（v：のこす 割合、sec：秒数）
function duck(v, sec) {
  if (!AU.ctx) return; const p = AU.bus.gain, t = AU.ctx.currentTime;
  p.cancelScheduledValues(t); p.setTargetAtTime(0.55 * v, t, 0.04); p.setTargetAtTime(0.55, t + sec, 0.3);
}

// 手ごたえの振動（対応している端末だけ。音を消しているときは 振動もしない）
function buzz(p) { if (AU.muted || !AU.ctx || !navigator.vibrate) return; try { navigator.vibrate(p); } catch (e) {} }

// 1音
function tone(f, o) {
  if (!AU.ctx) return;
  o = o || {};
  const c = AU.ctx, t = (o.at || c.currentTime) + (o.dl || 0), dur = o.d || 0.2, v = o.v === undefined ? 0.2 : o.v;
  const os = c.createOscillator(), g = c.createGain();
  os.type = o.w || 'sine';
  os.frequency.setValueAtTime(Math.max(20, f), t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + (o.a || 0.008));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  os.connect(g); g.connect(o.bus || AU.master);
  os.start(t); os.stop(t + dur + 0.03);
}
function noise(o) {
  if (!AU.ctx) return;
  o = o || {};
  const c = AU.ctx, t = c.currentTime + (o.dl || 0), dur = o.d || 0.2;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.nbuf; s.loop = true;
  f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f || 800, t);
  if (o.fto) f.frequency.exponentialRampToValueAtTime(o.fto, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + (o.a || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}

const STROKE_MEL = [4, 2, 0, 1, 2, 4, 5, 4, 2, 1, 2, 0]; // なでたときの 子守唄
const SFX = {
  drop() { tone(620, { to: 260, d: 0.28, v: 0.09, w: 'triangle' }); },
  land(q) { // q: ズレ 0〜1
    tone(150 - q * 40, { to: 62, d: 0.26, v: 0.34 });
    tone(230, { to: 120, d: 0.34, v: 0.1, w: 'triangle', dl: 0.04 });
    if (q > 0.25) noise({ d: 0.14, v: 0.12 + q * 0.15, f: 1400, fto: 300 });
  },
  perfect(n) {
    const d = Math.min(n, 12);
    tone(degHz(d, 523.25), { d: 0.5, v: 0.16 });
    tone(degHz(d + 2, 523.25), { d: 0.5, v: 0.12, dl: 0.07 });
    tone(degHz(d + 4, 523.25), { d: 0.7, v: 0.1, dl: 0.14 });
  },
  motif(mel, ok, n) { // 積んだ部屋の 校歌の ふし。ぴったりなら 4音、ズレたら 2音だけ 小さく。n連続：3から ハモリ、5から 低い声も 加わる
    for (let i = 0; i < (ok ? 4 : 2); i++) {
      if (mel[i] < 0) continue; const dl = 0.24 + i * 0.12;
      tone(degHz(mel[i], 523.25), { d: 0.24, v: ok ? 0.075 : 0.045, w: 'triangle', dl: dl });
      if (ok && n >= 3) tone(degHz(mel[i] + 2, 523.25), { d: 0.24, v: 0.04, w: 'triangle', dl: dl });
      if (ok && n >= 5) tone(degHz(mel[i], 261.63), { d: 0.3, v: 0.06, w: 'triangle', a: 0.03, dl: dl });
    }
  },
  plop() { tone(380, { to: 80, d: 0.3, v: 0.25 }); tone(120, { to: 340, d: 0.16, v: 0.12, dl: 0.2 }); },
  sink() { tone(170, { to: 68, d: 0.34, v: 0.13 }); tone(420, { to: 700, d: 0.08, v: 0.045, dl: 0.13 }); tone(540, { to: 880, d: 0.08, v: 0.035, dl: 0.22 }); }, // 教室が 沈む：ずぷっ、ぷく
  crash() { for (let i = 0; i < 4; i++) noise({ d: 0.18, v: 0.16, f: 1800 - i * 350, fto: 200, dl: i * 0.09 }); },
  stroke(d) { // d：音の高さ。なでつづけると 子守唄に なる。起きかけでは、寝かしつけが すすむほど 高くなる
    if (d === undefined) { tone(300 + Math.random() * 60, { to: 250, d: 0.12, v: 0.035 }); return; }
    tone(degHz(d, 261.63), { d: 0.42, v: 0.075, w: 'triangle', a: 0.02 }); tone(degHz(d, 523.25), { d: 0.25, v: 0.02, a: 0.02 });
  },
  breath(inn, deep) { const v = deep ? 0.05 : 0.028; if (inn) noise({ d: 1.6, v: v, f: 420, fto: 860, a: 1, ft: 'bandpass' }); else { noise({ d: 1.4, v: v, f: 760, fto: 300, a: 0.25, ft: 'bandpass' }); if (deep) tone(118, { to: 84, d: 0.9, v: 0.05, a: 0.2, w: 'triangle' }); } }, // 寝息
  poke() { tone(180, { to: 420, d: 0.12, v: 0.16 }); tone(420, { to: 170, d: 0.25, v: 0.12, dl: 0.1 }); },
  heal() { [4, 6, 8].forEach((d, i) => tone(degHz(d, 392), { d: 0.5, v: 0.09, dl: i * 0.09 })); },
  shh() { noise({ d: 0.5, v: 0.07, f: 4200, ft: 'highpass', a: 0.08 }); },
  howl() { tone(1500, { to: 2300, d: 0.55, v: 0.07 }); tone(1507, { to: 2320, d: 0.55, v: 0.05 }); },
  bubble() { for (let i = 0; i < 5; i++) tone(300 + i * 90, { to: 620 + i * 110, d: 0.09, v: 0.08, dl: i * 0.07 }); },
  chime(soft) { // オリジナルの4音×2
    const v = soft ? 0.12 : 0.22; duck(0.3, 2.1);
    [4, 1, 3, 0, 0, 3, 4, 2].forEach((d, i) => {
      tone(degHz(d, 392), { d: 0.9, v: v, dl: i * 0.26 });
      tone(degHz(d, 784), { d: 0.5, v: v * 0.3, dl: i * 0.26 });
    });
  },
  tick() { tone(1900, { d: 0.03, v: 0.05, w: 'square' }); },
  alarm() { duck(0.35, 0.7); for (let i = 0; i < 14; i++) tone(i % 2 ? 1320 : 1660, { d: 0.055, v: 0.1, w: 'square', dl: i * 0.05 }); },
  fluff() { noise({ d: 0.3, v: 0.22, f: 520, fto: 150 }); tone(190, { to: 90, d: 0.2, v: 0.14 }); },
  select() { tone(degHz(4, 523), { d: 0.14, v: 0.1, w: 'triangle' }); tone(degHz(7, 523), { d: 0.25, v: 0.1, w: 'triangle', dl: 0.07 }); },
  pair(isNew) { // 組み合わせ
    duck(0.4, isNew ? 0.9 : 0.4);
    [0, 4, 2, 7].forEach((d, i) => tone(degHz(d, 587.33), { d: 0.32, v: 0.11, w: 'triangle', dl: i * 0.07 }));
    if (isNew) [7, 9, 11, 14].forEach((d, i) => tone(degHz(d, 587.33), { d: 0.6, v: 0.09, dl: 0.3 + i * 0.08 }));
  },
  curtain() { noise({ d: 0.34, v: 0.2, f: 900, fto: 3200, ft: 'bandpass' }); tone(240, { to: 130, d: 0.2, v: 0.12 }); },
  shine() { [0, 2, 4, 6].forEach((d, i) => tone(degHz(d, 698.46), { d: 0.7, v: 0.07, w: 'sawtooth', dl: i * 0.03 })); noise({ d: 0.7, v: 0.09, f: 2600, ft: 'highpass', a: 0.1 }); },
  swap() { tone(330, { to: 560, d: 0.1, v: 0.12, w: 'triangle' }); tone(560, { to: 380, d: 0.12, v: 0.1, w: 'triangle', dl: 0.08 }); },
  coin() { tone(988, { d: 0.1, v: 0.1, w: 'triangle' }); tone(1319, { d: 0.4, v: 0.11, w: 'triangle', dl: 0.09 }); },
  creak() { tone(130, { to: 210, d: 0.22, v: 0.06, w: 'sawtooth' }); tone(180, { to: 105, d: 0.3, v: 0.06, w: 'sawtooth', dl: 0.2 }); },
  no() { tone(200, { to: 150, d: 0.18, v: 0.16, w: 'triangle' }); },
  stamp() { tone(110, { to: 50, d: 0.2, v: 0.4 }); noise({ d: 0.07, v: 0.2, f: 900 }); },
  wake() {
    tone(110, { to: 880, d: 0.7, v: 0.28, w: 'sawtooth' });
    tone(82, { to: 660, d: 0.7, v: 0.2, w: 'square' });
    noise({ d: 1.0, v: 0.25, f: 500, fto: 3000, dl: 0.1 });
    [0, 2, 4, 7].forEach((d, i) => tone(degHz(d, 523.25), { d: 0.9, v: 0.13, w: 'triangle', dl: 0.55 + i * 0.06 }));
  },
  clear() { duck(0.3, 1.5); [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => tone(degHz(d, 392), { d: 1.1, v: 0.12, dl: i * 0.13 })); }
};

// BGM：オルゴールの子守唄。眠りが浅いほど不安な低音がまざる
const BGM_MEL = [
  4, -1, 2, 0, -1, 2, 4, -1, 5, 4, -1, -1, 3, -1, 1, -1,
  2, -1, 4, 7, -1, 5, 4, -1, 2, 1, -1, -1, 0, -1, -1, -1
];
const BGM_MEL2 = [
  7, -1, 6, 5, -1, 4, 5, -1, 4, -1, 2, 4, -1, -1, 1, -1,
  3, -1, 4, 5, -1, 7, 5, -1, 4, 2, 1, -1, 0, -1, 4, -1
];
const BGM_BASS2 = [3, 4, 2, 5, 3, 4, 1, 0];
// ボスのとき：短調の追いかけっこ
const BOSS_MEL = [
  5, 5, 7, 5, -1, 4, 5, -1, 8, 7, 5, -1, 4, 2, 4, -1,
  5, 5, 7, 5, -1, 9, 8, -1, 7, 5, 4, 2, 5, -1, 5, -1
];
const BOSS_BASS = [5, 5, 3, 4, 5, 3, 4, 5];
const BGM_BASS = [0, 3, 4, 2, 5, 3, 4, 0];
// 午後の 授業の ふし（ラから はじまる しんみりした 3つめ・下校が 近い 明るい 4つめ）と、深夜補習の ふし（短調）
const BGM_MEL3 = [
  9, -1, 7, 5, 7, -1, 5, -1, 4, -1, 2, 4, 6, -1, 4, -1,
  5, -1, 7, 9, 7, 5, -1, 3, 4, -1, 6, 4, 7, -1, -1, -1
];
const BGM_BASS3 = [5, 3, 0, 4, 5, 3, 4, 0];
const BGM_MEL4 = [
  5, -1, 3, 5, 6, -1, 4, -1, 9, -1, 8, 6, 5, -1, -1, 7,
  7, -1, 5, 3, 4, -1, 6, 8, 7, -1, 4, 2, 0, -1, -1, -1
];
const BGM_BASS4 = [3, 4, 2, 5, 3, 4, 0, 0];
const NIGHT_MEL = [
  5, -1, -1, 4, 2, -1, 0, -1, 1, -1, 3, -1, 2, -1, -1, -1,
  3, -1, 5, -1, 4, -1, 2, -1, 2, -1, 4, -1, 5, -1, -1, -1
];
const NIGHT_BASS = [-2, -2, 1, -2, 3, 0, 2, -2];
const NIGHT_MEL2 = [
  5, -1, 7, -1, 5, -1, 3, -1, 3, -1, 5, -1, 4, -1, 2, -1,
  5, -1, 9, -1, 7, -1, 5, -1, 4, -1, 6, -1, 5, -1, -1, -1
];
const NIGHT_BASS2 = [-2, 3, 1, 2, -2, 3, 2, -2];
const TUNES = [[BGM_MEL, BGM_BASS], [BGM_MEL2, BGM_BASS2], [BGM_MEL3, BGM_BASS3], [BGM_MEL4, BGM_BASS4], [NIGHT_MEL, NIGHT_BASS], [NIGHT_MEL2, NIGHT_BASS2]];
// 何時間目に どの ふしを 鳴らすか（TUNES の 番号を 2回ずつ、じゅんばんに）。0番は タイトルと 通知表。7時間目からは 1時間目の ならびに もどる
const TUNE_OF = [[0, 1], [0, 1], [1, 0], [0, 2], [2, 1], [2, 3], [3, 2]];
let tuneKey = '';
function tuneNow() { // いまの ふしと 低音。授業が かわったら はじめから
  const key = (AU.boss ? 'b' : '') + (AU.night ? 'n' : '') + AU.lay; if (key !== tuneKey) { tuneKey = key; AU.step = 0; }
  if (AU.boss) return [BOSS_MEL, BOSS_BASS];
  const half = AU.step % 128 >= 64 ? 1 : 0; if (AU.night) return TUNES[4 + half];
  return TUNES[TUNE_OF[AU.lay > 0 ? (AU.lay - 1) % 6 + 1 : 0][half]];
}
function bgmTick() {
  if (!AU.ctx || AU.ctx.state !== 'running') return;
  const now = AU.ctx.currentTime;
  if (AU.next < now - 0.3) AU.next = now + 0.05;
  const dur = ((AU.boss ? 0.19 : 0.27) - AU.tense * 0.05) * (AU.hurry ? 0.82 : 1); // チャイムの 直前は せかす
  while (AU.next < now + 0.18) {
    if (AU.bgm && !AU.song) {
      const now2 = tuneNow(), i = AU.step % 32, at = AU.next, n = now2[0][i], BGM_BASS_NOW = now2[1]; // tuneNow が AU.step を 0に もどす ことが あるので、i より 先に よぶ
      if (AU.boss && i % 2 === 1) tone(i % 4 === 1 ? 2100 : 1700, { at: at, d: 0.03, v: 0.03, w: 'square', bus: AU.bus });
      if (n >= 0) {
        tone(degHz(n, 523.25), { at: at, d: 0.9, v: 0.1, bus: AU.bus });
        tone(degHz(n, 1046.5), { at: at, d: 0.3, v: 0.035, bus: AU.bus });
      }
      if (i % 4 === 0) {
        const b = BGM_BASS_NOW[Math.floor(i / 4)] - (AU.boss ? 7 : 0);
        tone(degHz(b, 130.81), { at: at, d: 1.0, v: 0.14, w: 'triangle', bus: AU.bus });
      }
      if (i % 4 === 2) tone(degHz(BGM_BASS_NOW[Math.floor(i / 4)] + 4, 261.63), { at: at, d: 0.4, v: 0.045, bus: AU.bus });
      if (!AU.boss && AU.lay >= 2 && i % 8 === 4) tone(880, { to: 620, at: at, d: 0.05, v: 0.05, w: 'triangle', bus: AU.bus }); // 2時間目から 木魚
      if (!AU.boss && AU.lay >= 3 && i % 8 === 7) tone(1180, { to: 900, at: at, d: 0.04, v: 0.035, w: 'triangle', bus: AU.bus });
      if (!AU.boss && AU.lay >= 4 && n >= 0) tone(degHz(n - 2, 523.25), { at: at, d: 0.6, v: 0.04, w: 'triangle', bus: AU.bus }); // 4時間目から ハモリ
      if (!AU.boss && AU.lay >= 6 && i % 8 === 0) { tone(92, { to: 50, at: at, d: 0.2, v: 0.2, bus: AU.bus }); tone(92, { to: 50, at: at + dur * 1.5, d: 0.16, v: 0.12, bus: AU.bus }); } // 6時間目は 太鼓。さいごの 授業だと 音でも 分かる
      if (AU.fever) tone(degHz(BGM_BASS_NOW[Math.floor(i / 4)] + [0, 2, 4, 7][i % 4], 1046.5), { at: at, d: 0.4, v: 0.035, bus: AU.bus }); // 熟睡タイムの きらきら
      if (AU.tense > 0.5 && i % 4 < 2) tone(i % 4 ? 58 : 70, { at: at, d: 0.16, v: 0.34, bus: AU.bus });
    }
    AU.step++;
    AU.next += dur;
  }
}

// 校歌：部屋ごとの旋律をつなぐ。1行の秒数を返す
const SONG_E = 0.21;
function playSong(lines) {
  stopSong();
  if (!AU.ctx) return;
  const c = AU.ctx, bus = c.createGain();
  bus.gain.value = 0.9; bus.connect(AU.master);
  AU.song = bus;
  const t0 = c.currentTime + 0.15;
  const N = lines.length, up = Math.pow(2, 2 / 12); // 最後の行は 1音あげて 全員で歌う
  lines.forEach((mel, li) => {
    const last = li === N - 1 && N > 1;
    const degHz = (d, b) => degHz0(d, b) * (last ? up : 1);
    mel.forEach((d, i) => {
      const at = t0 + (li * 8 + i) * SONG_E;
      if (i % 4 === 0) tone(120, { to: 48, at: at, d: 0.16, v: last ? 0.26 : 0.14, bus: bus }); // たいこ
      if (d >= 0) {
        const long = mel[i + 1] === -1 ? 1.9 : 0.95;
        if (li > 0) tone(degHz(d + 2, 261.63), { at: at, d: SONG_E * long, v: 0.05, w: 'triangle', a: 0.04, bus: bus });
        if (last) { tone(degHz(d, 523.25), { at: at, d: SONG_E * long + 0.1, v: 0.09, w: 'triangle', a: 0.02, bus: bus }); tone(degHz(d, 524.9), { at: at, d: SONG_E * long, v: 0.04, a: 0.03, bus: bus }); }
        tone(degHz(d, 261.63), { at: at, d: SONG_E * long + 0.08, v: 0.16, w: 'triangle', a: 0.03, bus: bus });
        tone(degHz(d, 262.9), { at: at, d: SONG_E * long + 0.08, v: 0.05, w: 'sawtooth', a: 0.04, bus: bus });
        tone(degHz(d - 2, 261.63), { at: at, d: SONG_E * long, v: 0.07, w: 'triangle', a: 0.03, bus: bus });
      }
      if (i % 4 === 0) tone(degHz([0, 3, 4, 3, 0][li % 5] + (i ? 4 : 0), 130.81), { at: at, d: 0.7, v: 0.16, w: 'triangle', bus: bus });
      if (i % 2 === 1) tone(degHz([0, 3, 4, 3, 0][li % 5] + 2, 261.63), { at: at, d: 0.14, v: 0.05, bus: bus });
    });
  });
  // おわりの和音
  [-7, 0, 2, 4, 7].forEach((d, i) => tone(degHz(d, 261.63) * (N > 1 ? up : 1), { at: t0 + N * 8 * SONG_E + i * 0.05, d: 1.4, v: 0.1, w: 'triangle', a: 0.02, bus: bus }));
}
const degHz0 = degHz;
function stopSong() {
  if (AU.song && AU.ctx) {
    try { AU.song.gain.setTargetAtTime(0, AU.ctx.currentTime, 0.03); const b = AU.song; setTimeout(function () { try { b.disconnect(); } catch (e) {} }, 300); } catch (e) {}
  }
  AU.song = null;
}
