'use strict';
// 音はぜんぶ Web Audio で合成する
const Snd = (() => {
  let ac = null, master = null, bgm = null, noise = null;
  let muted = false, inh = null, timer = null, step = 0, nextT = 0, theme = 0, playing = false, voices = 0, mood = 0, heat = 0;

  const PENTA = [0, 2, 4, 7, 9];
  const THEMES = [
    { bpm: 104, root: 48, ch: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]] },
    { bpm: 112, root: 45, ch: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]] },
    { bpm: 100, root: 50, ch: [[0, 4, 7], [4, 7, 11], [9, 12, 16], [5, 9, 12]] },
    { bpm: 122, root: 43, ch: [[0, 3, 7], [5, 8, 12], [10, 14, 17], [3, 7, 10]] },
    { bpm: 92, root: 41, ch: [[0, 4, 7], [2, 5, 9], [9, 12, 16], [7, 11, 14]] },
    { bpm: 118, root: 47, ch: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]] },
    { bpm: 128, root: 42, ch: [[0, 3, 7], [1, 5, 8], [8, 12, 15], [7, 11, 14]] } // 裏銀河
  ];
  // 曲ごとの メロディー（4小節・8分音符 32こ）。数字は 音階の なんばんめか、「.」は 休み
  const MELO = [
    '3.234.3.2.0.2...4.345.4.3.2.1...',
    '0..23.2.4...32..3..45.4.2...1...',
    '2...4.3.5...4...3.4.2...1.2.....',
    '0.0.2.3.4.3.2...3.3.4.5.6.5.4...',
    '5.......4...3...2.......3.4.....',
    '2.3.5..53.2.3...1.2.4..42.1.2...',
    '0.3.2.0.4...3...5.4.3.2.1...0...'
  ];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // 連鎖の音や ごほうびの音を、いま 流れている曲の 調に あわせる
  const key = () => (THEMES[theme % THEMES.length].root + 6) % 12 - 6; // -6〜5
  const scale = k => (THEMES[theme % THEMES.length].ch[0][1] === 3 ? [0, 3, 5, 7, 10] : PENTA)[k % 5] + 12 * Math.floor(k / 5) + key();

  function init() {
    try {
      if (ac) {
        if (ac.state !== 'running') ac.resume().catch(() => {}); // iPhone は 電話などのあと 'interrupted' になる
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.8;
      const comp = ac.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ac.destination);
      bgm = ac.createGain();
      bgm.gain.value = 0.3;
      bgm.connect(master);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const a = noise.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
    } catch (e) { ac = null; }
  }
  const ok = () => ac && master && !muted && ac.state === 'running';

  function osc(type, f0, f1, t, dur, vol, out) {
    if (voices > 40) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(out || master);
    voices++;
    o.onended = () => { voices--; try { g.disconnect(); } catch (e) { /* 無視 */ } };
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function hiss(f0, f1, q, t, dur, vol, out) {
    if (voices > 40) return;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out || master);
    voices++;
    s.onended = () => { voices--; try { g.disconnect(); } catch (e) { /* 無視 */ } };
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  // くしゃみ：「ハッ」(息) →「クション」(破裂＋声)
  // voice は星の形。声の出しかたが それぞれ違う
  function sneeze(pitch, power, idx, voice) {
    if (!ok()) return;
    const t = ac.currentTime, d = 0.16 + power * 0.22;
    if (voice === 'robot') { // 5つの音に区切って「ハ・ク・シ・ョ・ン」
      for (let i = 0; i < 5; i++) osc('square', pitch * [1, 1.5, 1.25, 1.5, 0.75][i], pitch * [1, 1.5, 1.25, 1.5, 0.75][i], t + i * 0.055, 0.045, 0.09);
      hiss(3000, 2000, 4, t + 0.22, 0.12, 0.25);
    } else if (voice === 'cat') { // 「にゃ」と上がって下がる
      osc('sawtooth', pitch * 0.8, pitch * 1.5, t, 0.11, 0.09);
      osc('triangle', pitch * 1.5, pitch * 0.7, t + 0.1, 0.2, 0.17);
      hiss(5200, 1500, 1, t + 0.1, 0.16, 0.25);
    } else if (voice === 'ghost') { // 息だけの声
      osc('sine', pitch * 0.7, pitch * 1.6, t, 0.24, 0.15);
      osc('sine', pitch * 1.62, pitch * 0.8, t + 0.2, 0.3, 0.12);
      hiss(1500, 3800, 5, t, 0.35, 0.2);
    } else if (voice === 'fuse') { // ひゅ〜どん
      osc('sine', 90, 40, t, 0.35, 0.45);
      hiss(5000, 400, 0.6, t, 0.4, 0.5);
      for (let i = 0; i < 4; i++) hiss(6000, 7000, 5, t + 0.12 + i * 0.05, 0.03, 0.2);
    } else if (voice === 'kuchi') { // おじょう星「くちっ」：口を おさえた、みじかい音
      hiss(2600, 5200, 3, t, 0.04, 0.1);
      hiss(6500, 3800, 2, t + 0.05, 0.07, 0.34);
      osc('sine', pitch * 1.5, pitch * 2.1, t + 0.05, 0.08, 0.13);
    } else if (voice === 'pushi') { // あかちゃん星「ぷしっ」と、びっくりした「ひゃっ」
      hiss(3800, 7200, 1.5, t, 0.09, 0.3);
      osc('sine', pitch * 0.9, pitch * 1.9, t + 0.02, 0.1, 0.13);
      osc('sine', pitch * 1.3, pitch * 1.7, t + 0.15, 0.06, 0.06);
    } else if (voice === 'song') { // おんぷ星：いまの曲の 和音で 歌ってから くしゃみ
      THEMES[theme % THEMES.length].ch[0].forEach((n, i) => osc('triangle', mtof(72 + key() + n), mtof(72 + key() + n), t + i * 0.06, 0.14, 0.13));
      hiss(5200, 1400, 1, t + 0.17, 0.14, 0.26);
    } else if (voice === 'mogo') { // マスク星：マスクの 中で こもった声
      hiss(700, 260, 1.2, t + 0.03, 0.3, 0.6);
      osc('triangle', pitch * 1.1, pitch * 0.5, t + 0.04, 0.26, 0.2);
    } else if (voice === 'hold') { // ためる星「ハァーッ…クション!!」
      hiss(700, 2600, 2, t, 0.17, 0.18);
      osc('sawtooth', pitch * 0.9, pitch * 1.9, t, 0.17, 0.07);
      hiss(4600, 420, 0.6, t + 0.16, 0.48, 0.62);
      osc('sawtooth', pitch * 2, pitch * 0.5, t + 0.16, 0.42, 0.17);
    } else if (voice === 'buru') { // さむがり星：ふるえてから くしゃみ
      for (let i = 0; i < 4; i++) osc('triangle', pitch * (i % 2 ? 1.2 : 0.95), pitch * (i % 2 ? 1.2 : 0.95), t + i * 0.04, 0.035, 0.11);
      hiss(4200, 900, 0.8, t + 0.16, 0.2, 0.42);
      osc('sawtooth', pitch * 1.6, pitch * 0.7, t + 0.16, 0.18, 0.12);
    } else if (voice === 'chin') { // ティッシュ星：鼻をかんで、さいごに「ちーん」
      osc('sawtooth', pitch * 0.5, pitch * 0.64, t, 0.2, 0.11);
      hiss(900, 1700, 2, t, 0.2, 0.3);
      osc('sine', mtof(91 + key()), mtof(91 + key()), t + 0.2, 0.45, 0.13);
    } else {
      hiss(900, 1500, 2, t, 0.06, 0.12);
      hiss(4200, 700, 0.8, t + 0.05, d, 0.25 + power * 0.35);
      osc('sawtooth', pitch * 1.7, pitch * 0.65, t + 0.05, d * 0.9, 0.09 + power * 0.1);
      osc('triangle', pitch * 1.2, pitch * 0.5, t + 0.05, d, 0.14);
      if (voice === 'ring') { osc('sawtooth', pitch * 0.9, pitch * 0.8, t + d + 0.1, 0.07, 0.06); osc('sawtooth', pitch * 0.8, pitch * 0.55, t + d + 0.19, 0.14, 0.06); } // 小声の「ちくしょう」
    }
    if (idx > 0) {
      const f = mtof(60 + scale(Math.min(idx - 1, 22)));
      osc('triangle', f, f, t + 0.06, 0.32, 0.16);
      if (idx % 5 === 0) osc('sine', f * 1.5, f * 1.5, t + 0.12, 0.45, 0.08); // 5れんさごとに 5度上が ひびく
    }
  }
  // 連鎖の さいごの星の、ぼそっとした ひとこと
  function mumble(pitch) {
    if (!ok()) return;
    const t = ac.currentTime;
    [1, 1.14, 0.9, 0.78].forEach((k, i) => osc('triangle', pitch * k, pitch * k * 0.94, t + i * 0.075, 0.06, 0.09));
  }
  // atk：ボスの わざの名前。ボスごとに ちがう音を 1つ 重ねる
  function big(atk) {
    if (!ok()) return;
    if (atk === 'suck') osc('sawtooth', 90, 460, ac.currentTime, 0.28, 0.2); // つまっていた鼻が すぽーんと 通る
    else if (atk === 'pepper') for (let i = 0; i < 6; i++) hiss(6200, 7600, 6, ac.currentTime + 0.12 + i * 0.07, 0.05, 0.34); // 粉が とびちる
    else if (atk === 'mask') { hiss(420, 180, 1.4, ac.currentTime, 0.9, 0.7); osc('triangle', 170, 60, ac.currentTime, 0.8, 0.25); } // こもった声
    else if (atk === 'burr') osc('square', 130, 36, ac.currentTime, 0.7, 0.15); // だみ声
    else if (atk === 'yawn') osc('triangle', 460, 110, ac.currentTime, 1.3, 0.2); // あくびまじり
    else if (atk === 'all') osc('sine', 70, 24, ac.currentTime, 1.9, 0.5); // 宇宙が ゆれる
    const t = ac.currentTime, b = 60 + key(), m = THEMES[theme % THEMES.length].ch[0][1]; // いまの曲の 和音。ハモり（fx の hamo）も おなじ和音なので、いっしょに 鳴っても にごらない
    hiss(5000, 200, 0.5, t, 1.5, 0.9);
    osc('sawtooth', 240, 38, t, 1.1, 0.35);
    osc('sine', 120, 28, t, 1.4, 0.7);
    [0, m, 7, 12, 12 + m].forEach((n, i) => osc('triangle', mtof(b + n), mtof(b + n), t + 0.5 + i * 0.09, 0.7, 0.16));
  }
  // すいこみ音（v<0 で停止）
  function inhale(v) {
    if (!ac || !master) return;
    try {
      if (v < 0 || !ok()) {
        if (inh) {
          inh.g.gain.cancelScheduledValues(ac.currentTime);
          inh.g.gain.setTargetAtTime(0, ac.currentTime, 0.02);
          inh.s.stop(ac.currentTime + 0.15);
          inh = null;
        }
        return;
      }
      if (!inh) {
        const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = noise;
        s.loop = true;
        f.type = 'bandpass';
        f.Q.value = 3;
        g.gain.value = 0;
        s.connect(f);
        f.connect(g);
        g.connect(master);
        s.start();
        inh = { s, f, g };
      }
      inh.f.frequency.setTargetAtTime(400 + v * 1900, ac.currentTime, 0.04);
      inh.g.gain.setTargetAtTime(0.03 + v * 0.12, ac.currentTime, 0.04);
    } catch (e) { inh = null; }
  }
  let lastEat = 0, eatN = 0;
  function eat() {
    if (!ok()) return;
    const t = ac.currentTime;
    if (t - lastEat < 0.035) return;
    eatN = t - lastEat < 0.3 ? eatN + 1 : 0;
    lastEat = t;
    const f = mtof(72 + scale(Math.min(8, Math.floor(eatN / 3)))); // つづけて 食べるほど、いまの曲の 音階を 1段ずつ のぼる
    osc('sine', f, f * 1.06, t, 0.08, 0.1); // 高さが 分かるように、すべらせる はばは 小さく
  }
  // よそうの線が のびた時の 小さな音。n こめの星ほど 高い
  let lastLink = 0;
  function link(n) {
    if (!ok()) return;
    const t = ac.currentTime, k = Math.min(n - 1, 19);
    if (t - lastLink < 0.05) return;
    lastLink = t;
    const f = mtof(72 + scale(k));
    osc('sine', f, f, t, 0.07, 0.055);
  }
  // ボスに くしゃみが ひびいた時の「ムズッ」。q（0〜1）は たまった わりあいで、限界に 近いほど 高い
  let lastItch = 0;
  function itch(q) {
    if (!ok()) return;
    const t = ac.currentTime, f = 210 + q * 420;
    if (t - lastItch < 0.06) return;
    lastItch = t;
    osc('triangle', f, f * 1.35, t, 0.09, 0.13);
    osc('square', f * 0.5, f * 0.62, t + 0.03, 0.06, 0.035);
  }
  // 連鎖の さいごの しめの音。いまの曲の 和音で、長い連鎖ほど 高くまで のぼる
  function fin(n) {
    if (!ok()) return;
    const t = ac.currentTime + 0.03, b = 60 + key(), m = THEMES[theme % THEMES.length].ch[0][1];
    [0, m, 7, 12].concat(n >= 10 ? [12 + m] : [], n >= 15 ? [19, 24] : []).forEach((k, i) => osc('triangle', mtof(b + k), mtof(b + k), t + i * 0.045, 0.5, 0.12));
  }
  // ボスの大くしゃみの前の「ドクン」。q（0〜1）が 大きいほど 高く 強くなる
  function beat(q) {
    if (!ok()) return;
    const t = ac.currentTime;
    osc('sine', 95 + q * 60, 45 + q * 30, t, 0.16, 0.3 + q * 0.25);
    hiss(500 + q * 2600, 900 + q * 3600, 2, t + 0.02, 0.12, 0.04 + q * 0.14);
  }
  // 曲だけ 小さくする。v は ふだんを 1とした大きさ、sec 秒たつと もとに もどる（なければ そのまま）
  function duck(v, sec) {
    if (!ac || !bgm) return;
    try {
      const t = ac.currentTime, g = bgm.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.3 * v, t, 0.04);
      if (sec) g.setTargetAtTime(0.3, t + sec, 0.25);
    } catch (e) { /* 無視 */ }
  }
  function fx(name) {
    if (!ok()) return;
    const t = ac.currentTime, K = key(), M = THEMES[theme % THEMES.length].ch[0][1]; // K：いまの曲の 高さ、M：明るい曲は 4、暗い曲は 3。ごほうびの音が 曲と ぶつかって にごらないように
    if (name === 'hurt') { osc('square', 300, 90, t, 0.22, 0.14); hiss(1200, 300, 1, t, 0.15, 0.25); }
    else if (name === 'sad') { osc('triangle', 420, 300, t, 0.25, 0.18); osc('triangle', 330, 160, t + 0.25, 0.5, 0.18); }
    else if (name === 'zone') { const f = mtof(79 + K); osc('sine', f, f, t, 0.1, 0.12); osc('sine', f * 2, f * 2, t + 0.05, 0.08, 0.035); }
    else if (name === 'ui') { osc('triangle', 600, 900, t, 0.09, 0.16); }
    else if (name === 'boss') { osc('sawtooth', 70, 140, t, 0.9, 0.22); osc('sine', 55, 40, t, 1.1, 0.5); }
    else if (name === 'mask') { hiss(2500, 5000, 2, t, 0.12, 0.25); osc('sine', 700, 1200, t, 0.1, 0.12); }
    else if (name === 'cut') { hiss(400, 6000, 1, t, 0.28, 0.45); osc('sawtooth', 70, 140, t + 0.2, 0.8, 0.2); [0, 0, 0, 3].forEach((n, i) => osc('square', mtof(43 + n), mtof(43 + n), t + 0.22 + i * 0.16, i === 3 ? 0.6 : 0.12, 0.13)); } // ボスの とうじょう
    else if (name === 'peek') { osc('triangle', 180, 260, t, 0.16, 0.16); osc('triangle', 260, 170, t + 0.18, 0.22, 0.16); }
    else if (name === 'go') { [0, 0, 12].forEach((n, i) => osc('triangle', mtof(67 + K + n), mtof(67 + K + n), t + i * 0.13, i === 2 ? 0.5 : 0.1, 0.17)); }
    else if (name === 'yawn') { osc('triangle', 260, 420, t, 0.5, 0.16); osc('triangle', 420, 130, t + 0.5, 0.9, 0.16); }
    else if (name === 'chun') { osc('sine', 2200, 3200, t, 0.06, 0.12); osc('sine', 2600, 1900, t + 0.08, 0.08, 0.12); }
    else if (name === 'rank') { [0, M, 7, 12].forEach((n, i) => osc('triangle', mtof(72 + K + n), mtof(72 + K + n), t + i * 0.06, 0.22, 0.13)); }
    else if (name === 'goal') { [0, 7, 12, 12 + M, 19].forEach((n, i) => osc('triangle', mtof(60 + K + n), mtof(60 + K + n), t + i * 0.09, 0.5, 0.15)); }
    else if (name === 'over') { [7, 4, 2, 0].forEach((n, i) => osc('triangle', mtof(55 + n), mtof(55 + n), t + i * 0.2, 0.4, 0.17)); }
    else if (name === 'fever') { [0, M, 7, 12, 12 + M, 19, 24].forEach((n, i) => osc('square', mtof(60 + K + n), mtof(60 + K + n), t + i * 0.045, 0.16, 0.07)); hiss(800, 6000, 1, t, 0.45, 0.35); }
    else if (name === 'rage') { osc('sawtooth', 160, 60, t, 0.7, 0.22); osc('sawtooth', 168, 64, t + 0.05, 0.7, 0.18); hiss(400, 1600, 1, t, 0.5, 0.3); }
    else if (name === 'dash') { hiss(500, 4000, 1.2, t, 0.35, 0.4); }
    else if (name === 'warn') { osc('square', 440, 440, t, 0.07, 0.06); osc('square', 440, 440, t + 0.13, 0.07, 0.06); }
    else if (name === 'bowl') { const f = mtof(91 + K); osc('sine', f, f, t, 0.5, 0.16); osc('sine', f * 1.5, f * 1.5, t + 0.03, 0.4, 0.08); }
    else if (name === 'badge') { [0, M, 7, 12, 19].forEach((n, i) => osc('sine', mtof(72 + K + n), mtof(72 + K + n), t + i * 0.07, 0.3, 0.1)); }
    else if (name === 'wind') { hiss(300, 1100, 1.4, t, 1.1, 0.3); hiss(1100, 260, 1.4, t + 1, 1.4, 0.3); }
    else if (name === 'nose') { hiss(700, 2600, 2, t, 0.2, 0.4); osc('sine', 130, 260, t, 0.16, 0.3); }
    else if (name === 'meteor') { for (let i = 0; i < 6; i++) osc('sine', 1900 - i * 170, 1500 - i * 170, t + i * 0.09, 0.2, 0.08); }
    else if (name === 'alarm') { for (let i = 0; i < 9; i++) osc('square', i % 2 ? 1480 : 1860, i % 2 ? 1480 : 1860, t + i * 0.055, 0.05, 0.08); }
    else if (name === 'far') { osc('sine', 60, 130, t, 1.2, 0.5); osc('triangle', 110, 220, t + 0.1, 1.1, 0.14); hiss(300, 1400, 2, t, 1.2, 0.25); } // どんぶり惑星が 息をすう
    else if (name === 'don') { osc('sine', 110, 26, t, 1.1, 0.7); hiss(3600, 180, 0.5, t, 0.9, 0.7); [0, 7, 12, 19].forEach((n, i) => osc('sine', mtof(72 + K + n), mtof(72 + K + n), t + 0.12 + i * 0.05, 0.6, 0.1)); }
    else if (name === 'star') { osc('sine', mtof(84 + K), mtof(84 + K), t, 0.18, 0.13); osc('sine', mtof(91 + K), mtof(91 + K), t + 0.09, 0.4, 0.13); }
    else if (name === 'hamo') { [0, M, 7, 12, 12 + M].forEach(n => { const h = 67 + (K + 5) % 12 + n; osc('triangle', mtof(h), mtof(h), t, 0.9, 0.12); osc('sine', mtof(h + 12), mtof(h + 12), t + 0.16, 0.7, 0.06); }); } // ボスと ハモる
    else if (name === 'tour') { [0, 0, 7, M, 7].forEach((n, i) => osc('square', mtof(72 + K + n), mtof(72 + K + n), t + [0, 0.12, 0.24, 0.42, 0.54][i], 0.1, 0.06)); } // 団体さまの 笛
    else if (name === 'say') { for (let i = 0; i < 6; i++) osc('square', 150 + i % 3 * 26, 130 + i % 2 * 30, t + i * 0.07, 0.05, 0.05); }
    else if (name === 'vac') { hiss(300, 5200, 1.5, t, 0.7, 0.4); osc('sine', 180, 900, t, 0.6, 0.14); } // 大すいこみ
    else if (name === 'gulp') { osc('sine', 420, 120, t, 0.14, 0.4); osc('sine', 180, 520, t + 0.13, 0.12, 0.25); }
    else if (name === 'stop') { osc('square', 900, 180, t, 0.12, 0.12); [0, 7, 12].forEach((n, i) => osc('triangle', mtof(72 + K + n), mtof(72 + K + n), t + 0.08 + i * 0.05, 0.3, 0.15)); } // ボスの こうげきを 止めた
    else if (name === 'sniff') { hiss(1400, 3200, 3, t, 0.09, 0.22); osc('sine', 340, 520, t + 0.02, 0.08, 0.08); } // ちょん押しの「すん」
    else if (name === 'pop') { osc('sine', 620, 1500, t, 0.05, 0.2); hiss(4500, 6500, 2, t + 0.02, 0.05, 0.2); } // 鼻ちょうちんが われる
    else if (name === 'loom') { hiss(260, 620, 3, t, 0.32, 0.34); osc('triangle', 84, 132, t, 0.32, 0.2); hiss(620, 300, 3, t + 0.36, 0.26, 0.2); osc('triangle', 120, 70, t + 0.36, 0.3, 0.13); } // 遠くの ボスが 鼻を すする「ずび…」
    else if (name === 'tick') { osc('square', 1000, 1000, t, 0.04, 0.05); }
  }

  function tick() {
    if (!ac || !playing || ac.state !== 'running') return;
    const T = THEMES[theme % THEMES.length], sp = 60 / (T.bpm * [1, 1.14, 1.32, 1.28][mood]) / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.18) {
      if (!muted) {
        const s = step % 16, ch = T.ch[Math.floor(step / 16) % T.ch.length];
        if (s % 8 === 0) osc('sine', mtof(T.root + ch[0] - 12), mtof(T.root + ch[0] - 12), nextT, sp * 5, 0.5, bgm);
        if (s === 6 || s === 14) osc('sine', mtof(T.root + ch[2] - 12), mtof(T.root + ch[2] - 12), nextT, sp * 2, 0.35, bgm);
        if (s % 4 === 2) hiss(7000, 5000, 1, nextT, 0.05, 0.16, bgm);
        if (mood && s % 8 === 4) hiss(2600, 900, 0.7, nextT, 0.13, 0.42, bgm); // ボスと花粉警報では太鼓が入る
        if (mood === 3 && s % 4 === 0) osc('sine', 120, 45, nextT, 0.12, 0.42, bgm); // 大づめは 4つ打ち
        if ((mood === 1 || mood === 3) && s % 2 === 0) { const n = T.root - 12 + (s === 12 ? ch[1] : s === 14 ? ch[2] : ch[0]); osc('sawtooth', mtof(n), mtof(n), nextT, sp * 1.6, 0.17, bgm); }
        if (mood === 2) { const n = T.root + 24 + ch[s % 3] + (s % 6 > 2 ? 12 : 0); osc('square', mtof(n), mtof(n), nextT, sp * 1.1, 0.07, bgm); }
        // 連鎖がつづくほど 伴奏が はなやかに
        if (heat > 0 && s % 2 === 1) { const n = T.root + 24 + ch[(s >> 1) % 3]; osc('sine', mtof(n), mtof(n), nextT, sp * 1.8, 0.05 + Math.min(12, heat) * 0.014, bgm); }
        // メロディーは 4小節の 前奏のあとから。連鎖の あいだは 休んで、くしゃみの音階に 主役を ゆずる
        const bar = Math.floor(step / 16);
        if (s % 2 === 0 && bar % 12 > 3 && heat <= 0 && mood !== 2) {
          const q = MELO[theme % MELO.length][bar % 4 * 8 + s / 2];
          if (q !== '.') { const f = mtof(72 + scale(Number(q))); osc('triangle', f, f, nextT, sp * 3.4, 0.2, bgm); osc('sine', f, f, nextT + sp * 3, sp * 3, 0.05, bgm); } // うしろは こだま
        }
        if (bar % 8 === 7 && s === 8) hiss(800, 1700, 2, nextT, sp * 3, 0.3, bgm); // 8小節ごとに、曲も「ハッ…クション」と くしゃみをする
        if (bar % 8 === 7 && s === 12) { hiss(4200, 700, 0.8, nextT, 0.22, 0.7, bgm); osc('triangle', 420, 170, nextT, 0.18, 0.3, bgm); }
        if (s % 2 === 0 && (s * 7 + Math.floor(step / 16) * 3) % 5 !== 0) {
          const n = T.root + 12 + ch[(s / 2 + Math.floor(step / 16)) % 3] + (s % 8 === 4 ? 12 : 0);
          osc('triangle', mtof(n), mtof(n), nextT, sp * 2.4, 0.26, bgm);
        }
      }
      nextT += sp;
      step++;
    }
  }
  return {
    init, sneeze, mumble, big, inhale, eat, fx, link, itch, fin, beat, duck,
    mood(v) { mood = v; }, // 0:ふつう 1:ボス（米あつめの のこり10秒にも 使う） 2:花粉警報 3:ボス戦の 大づめ
    heat(v) { heat = v; }, // いまの連鎖の数
    music(on, th) {
      playing = on;
      if (th !== undefined && th !== theme) { theme = th; step = 0; }
      if (on && !timer) timer = setInterval(() => { try { tick(); } catch (e) { /* 無視 */ } }, 60);
      if (!on && timer) { clearInterval(timer); timer = null; }
    },
    mute(v) {
      muted = v;
      if (master) master.gain.value = v ? 0 : 0.8;
      if (v) inhale(-1);
    },
    hidden(h) {
      if (!ac) return;
      try { (h ? ac.suspend() : ac.resume()).catch(() => {}); } catch (e) { /* 無視 */ }
    }
  };
})();
