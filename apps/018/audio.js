'use strict';
/* 音はすべてその場で合成する */

// かな1文字を「子音・母音」に分ける表。糸電話ごしの声を作るのに使う
const KMAP = (() => {
  const m = {};
  [['', 'あいうえお'], ['k', 'かきくけこ'], ['s', 'さしすせそ'], ['t', 'たちつてと'], ['n', 'なにぬねの'], ['h', 'はひふへほ'],
    ['m', 'まみむめも'], ['y', 'や ゆ よ'], ['r', 'らりるれろ'], ['w', 'わゐ ゑを'], ['g', 'がぎぐげご'], ['z', 'ざじずぜぞ'],
    ['d', 'だぢづでど'], ['b', 'ばびぶべぼ'], ['p', 'ぱぴぷぺぽ'], ['y', 'ゃ ゅ ょ'], ['', 'ぁぃぅぇぉ']
  ].forEach(r => Array.from(r[1]).forEach((ch, i) => { if (ch !== ' ') m[ch] = [r[0], i]; }));
  m['ん'] = ['n', 5];
  return m;
})();
const YOMI = { '屁': 'へ', '毛': 'け', '餅': 'もち', '肉': 'にく', '鼻': 'はな', '芋': 'いも', '汗': 'あせ', '謎': 'なぞ', '湯': 'ゆ', '亀': 'かめ', '腰': 'こし', '鮭': 'さけ', '眉': 'まゆ', '竹': 'たけ', '虎': 'とら', '鍋': 'なべ', '寿': 'じゅ', '雷': 'びり' };
// 母音ごとの、口の中のひびき（あ い う え お ん）
const VOWEL = [[800, 1250], [300, 2300], [360, 1300], [500, 1950], [480, 850], [250, 1000]];
// 子音ごとの、出だしのひびきと息の音 [ひびき1, ひびき2, 息の高さ, 息の長さ]
const CONS = {
  k: [0, 0, 1900, 0.03], s: [0, 0, 5200, 0.07], t: [0, 0, 3600, 0.03], h: [0, 0, 1400, 0.06], p: [0, 0, 900, 0.02],
  n: [250, 1500, 0, 0], m: [230, 900, 0, 0], y: [280, 2300, 0, 0], w: [300, 650, 0, 0], r: [300, 1400, 0, 0],
  g: [220, 1900, 0, 0], z: [230, 1700, 4600, 0.05], d: [220, 1700, 0, 0], b: [200, 800, 0, 0]
};
const VOICES = { kid: [330, 1.18], cat: [390, 1.25], octo: [125, 0.85], thunder: [88, 0.9], ghost: [270, 1.05], yest: [200, 1], twin: [460, 1.35], next: [430, 1.2], robo: [300, 0.95], gran: [235, 1.02], tengu: [145, 0.92] };

const Snd = {
  ctx: null, master: null, lim: null, muted: false, soft: false, stepT: 0, step: 0, nbuf: null, pitch: 240, lastV: 0,

  // 糸電話の声で1文字しゃべる。who がなければ自分の声
  say(ch, who, delay) {
    if (!this.ctx || this.muted) return;
    const v = VOICES[who] || [this.pitch, 1], ys = Array.from(YOMI[ch] || ch), dur = ys.length > 1 ? 0.1 : 0.15;
    ys.forEach((q, i) => this.syl(q, v, (delay || 0) + i * dur * 0.9, dur));
  },
  // 決まった高さ f で1文字歌う。声の高さに合うオクターブへ なおすので、低い声の相手も同じふしを歌える
  sing(ch, who, f, dur, vol, delay) {
    if (!this.ctx || this.muted) return;
    const v = VOICES[who] || [this.pitch, 1], ys = Array.from(YOMI[ch] || ch);
    while (f > v[0] * 1.45) f /= 2;
    while (f < v[0] * 0.7) f *= 2;
    ys.forEach((q, i) => this.syl(q, [f, v[1]], (delay || 0) + i * dur / ys.length, dur / ys.length, vol));
  },
  // vol を渡すと歌声になる（高さをゆらさない）
  syl(q, v, delay, dur, vol) {
    const code = q.charCodeAt(0);
    if (code >= 0x30a1 && code <= 0x30f6) q = String.fromCharCode(code - 0x60);
    if ('っ、。…・ 　'.indexOf(q) >= 0) return;
    const k = q === 'ー' ? ['', this.lastV] : KMAP[q] || ['', 4];
    this.lastV = k[1];
    try {
      const t = this.ctx.currentTime + delay, F = VOWEL[k[1]], C = CONS[k[0]], base = v[0] * (vol ? 1 : 0.97 + Math.random() * 0.08), loud = vol || 0.42;
      const breath = C ? C[3] : 0, st = t + breath * 0.7;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * (vol ? 0.97 : 1.06), st); o.frequency.linearRampToValueAtTime(base * (vol ? 1 : 0.95), st + (vol ? 0.04 : dur));
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(loud, st + 0.018);
      g.gain.setValueAtTime(loud, st + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, st + dur + 0.05);
      [0, 1].forEach(i => {
        const f = this.ctx.createBiquadFilter(), a = this.ctx.createGain(), to = F[i] * v[1];
        f.type = 'bandpass'; f.Q.value = i ? 9 : 6;
        f.frequency.setValueAtTime(C && C[i] ? C[i] * v[1] : to, st);
        f.frequency.linearRampToValueAtTime(to, st + 0.05);
        a.gain.value = i ? 0.9 : 0.75;
        o.connect(f); f.connect(a); a.connect(g);
      });
      g.connect(this.master);
      o.start(st); o.stop(st + dur + 0.08);
      if (breath) this.noise(breath, 0.09, C[2], 'bandpass', delay);
    } catch (e) { /* 声が出なくてもゲームは続ける */ }
  },

  init() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        // 声・伴奏・効果音が重なっても、音が割れないようにおさえる
        const lim = this.ctx.createDynamicsCompressor();
        lim.threshold.value = -14; lim.ratio.value = 6; lim.attack.value = 0.004; lim.release.value = 0.18;
        this.master.connect(lim); lim.connect(this.ctx.destination); this.lim = lim;
      }
      if (this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
        const p = this.ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { this.ctx = null; }
  },

  // もう予約してある音（読み上げのつづきなど）を、全部止める。音の出口を新しいものに取りかえる
  hush() {
    if (!this.ctx || !this.lim) return;
    try {
      const old = this.master, g = this.ctx.createGain();
      g.gain.value = this.muted ? 0 : 0.8; g.connect(this.lim);
      this.master = g; old.disconnect();
    } catch (e) { /* 止められなくてもゲームは続ける */ }
  },

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.8;
  },

  tone(f, dur, type, vol, to, delay) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'triangle';
      o.frequency.setValueAtTime(Math.max(20, f), t);
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* 音が出なくてもゲームは続ける */ }
  },

  // 文字が届いた音。その相手の伴奏と同じ音階を1つずつ上がるので、つづけて届くと ふしになる
  arrive(n, scale) {
    const sc = scale.filter(f => f < scale[0] * 1.97), k = Math.min(n, sc.length * 2);
    const f = sc[k % sc.length] * 2 * Math.pow(2, Math.floor(k / sc.length));
    this.tone(f, 0.35, 'triangle', 0.13);
    this.tone(f * 2, 0.18, 'sine', 0.05);
  },
  wrong() { this.tone(210, 0.28, 'sawtooth', 0.06, 130); },
  pluck(T) {
    const f = 330 * Math.pow(1.22, Math.max(-2, Math.min(2, T)));
    this.tone(f * 1.06, 0.45, 'triangle', 0.17, f);
    this.tone(f * 3, 0.12, 'sine', 0.06);
  },
  // n は、つづけて落ちた数。だんだん低くなる
  drop(n) { const f = 620 * Math.pow(0.89, Math.min(n || 0, 5)); this.tone(f, 0.3, 'sine', 0.09, f * 0.39); },
  rescue() { this.tone(520, 0.1, 'triangle', 0.12); this.tone(780, 0.16, 'triangle', 0.12, 0, 0.07); },
  fling() { this.tone(300, 0.32, 'square', 0.05, 1400); },
  eat() { this.tone(180, 0.08, 'square', 0.07); this.tone(150, 0.1, 'square', 0.07, 0, 0.1); },
  snip() { this.tone(2200, 0.05, 'square', 0.035); this.tone(1700, 0.05, 'square', 0.035, 0, 0.06); },
  creak() { this.tone(95 + Math.random() * 40, 0.13, 'sawtooth', 0.05, 150); },
  snap() { this.tone(1500, 0.5, 'sawtooth', 0.13, 60); this.tone(90, 0.9, 'triangle', 0.2, 40, 0.12); },
  jingle(ok) {
    const a = ok === 2 ? [523, 659, 784, 1047, 1319] : ok === 1 ? [523, 659, 784] : [330, 294, 220];
    a.forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.12, 0, i * 0.09));
  },
  busy() { [0, 0.22, 0.44].forEach(d => this.tone(420, 0.14, 'square', 0.045, 0, d)); },
  zen() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { this.tone(f, 0.6, 'sine', 0.08, 0, i * 0.045); this.tone(f / 2, 0.5, 'triangle', 0.05, 0, i * 0.045); }); },
  heart() { this.tone(74, 0.13, 'sine', 0.24, 48); this.tone(66, 0.15, 'sine', 0.18, 42, 0.17); },
  caw() { [0, 0.2].forEach(d => { this.tone(620, 0.15, 'sawtooth', 0.05, 430, d); this.noise(0.12, 0.05, 1300, 'bandpass', d); }); },
  click() { this.tone(700, 0.08, 'triangle', 0.1, 900); },

  // ザーッという音（雷・破裂）
  noise(dur, vol, freq, kind, delay) {
    if (!this.ctx || this.muted) return;
    try {
      if (!this.nbuf) {
        this.nbuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
        const d = this.nbuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const t = this.ctx.currentTime + (delay || 0), s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      s.buffer = this.nbuf; f.type = kind || 'lowpass'; f.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(this.master);
      s.start(t); s.stop(t + dur);
    } catch (e) { /* 音が出なくてもゲームは続ける */ }
  },
  thunder() { this.noise(0.8, 0.4, 900); this.tone(120, 0.7, 'sawtooth', 0.1, 35); },
  rumble() { this.noise(0.9, 0.16, 160); this.tone(58, 0.8, 'triangle', 0.12, 46); },
  snore() { this.tone(95, 0.45, 'sawtooth', 0.045, 62); this.tone(520, 0.4, 'sine', 0.03, 760, 0.5); },
  wind() { this.noise(0.8, 0.1, 500, 'bandpass'); this.noise(1.5, 0.22, 950, 'bandpass', 0.75); },
  gold() { this.tone(1568, 0.12, 'sine', 0.06); this.tone(2093, 0.2, 'sine', 0.06, 0, 0.06); },
  combo() { [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.1, f * 1.01, i * 0.05)); },
  reborn() { [330, 392, 494, 587, 659, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.5, 'sine', 0.07, 0, 0.2 + i * 0.07)); },
  gift() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.2, 'square', 0.035, 0, i * 0.08)); },

  // 相手の声。だれと話しているかで声がちがう
  partner(type) {
    const r = 0.9 + Math.random() * 0.25;
    if (type === 'kid') this.tone(560 * r, 0.07, 'square', 0.03, 640 * r);
    else if (type === 'cat') this.tone(430 * r, 0.1, 'sawtooth', 0.03, 620 * r);
    else if (type === 'octo') this.tone(170 * r, 0.09, 'sine', 0.12, 330 * r);
    else if (type === 'thunder') this.tone(105 * r, 0.09, 'sawtooth', 0.06, 90 * r);
    else if (type === 'ghost') this.tone(500 * r, 0.16, 'sine', 0.06, 380 * r);
    else if (type === 'robo') this.tone(r > 1.02 ? 880 : 740, 0.06, 'square', 0.028);
    else if (type === 'gran') this.tone(350 * r, 0.1, 'triangle', 0.07, 300 * r);
    else if (type === 'tengu') this.tone(150 * r, 0.09, 'sawtooth', 0.05, 125 * r);
    else if (type === 'yest') this.tone(290 * r, 0.07, 'square', 0.03, 260 * r);
    else { this.tone(660 * r, 0.09, 'triangle', 0.05); this.tone(990 * r, 0.09, 'sine', 0.03); }
  },

  // 相手ごとの伴奏。糸がゆるむと音程もゆるむ。hot は、つづけて届いているときの にぎやかさ（0〜2）
  music(dt, song, scale, T, hot) {
    if (!this.ctx || this.muted) return;
    this.stepT -= dt;
    if (this.stepT > 0) return;
    this.stepT = song.beat;
    const s = this.step++, n = song.tune.length;
    const bend = T < -1 ? 0.95 : T > 1 ? 1.04 : 1, v = this.soft ? 0.35 : 1;
    if (s % 8 === 0) this.tone(scale[0] / 2 * bend, 0.9, 'triangle', 0.075 * v);
    if (s % 8 === 4) this.tone(scale[(s >> 3) % 2 ? 2 : 3] / 2 * bend, 0.7, 'triangle', 0.06 * v);
    if (song.drum && (s % 4 === 0 || s % 8 === 3)) this.tone(110, 0.16, 'triangle', 0.13 * v, 48);
    // 2回に1回は後半だけ少しくずして、あきないようにする
    let k = song.tune[s % n];
    if (k >= 0 && (Math.floor(s / n) % 2) && s % n >= n / 2) k = Math.max(0, Math.min(scale.length - 1, k + (s % 3) - 1));
    if (k >= 0) this.tone(scale[k] * bend, 0.3, song.lead, (song.lead === 'square' ? 0.018 : 0.045) * v);
    if (!hot) return;
    if (s % 2) this.noise(0.035, 0.03, 6500, 'highpass');
    if (k >= 0) this.tone(scale[k] * 2 * bend, 0.16, 'sine', 0.022);
    if (hot > 1 && s % 2 === 0) this.tone(scale[(s >> 1) % scale.length] * 2, 0.14, 'triangle', 0.022);
  }
};
