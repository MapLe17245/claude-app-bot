// かき氷登山鉄道 — 天気（夕立・雪・猛暑日・台風・オーロラ・にじ）
// main.js のあとに読みこむ。ここの名前（WX・wx・wxIs・wxFade など）はほかのファイルからも使うが、
// どれも関数の中（ループ・ボタン・時間帯の切りかわり）からだけなので、読みこみ順の問題はない。
// 使うもの（main.js / sound.js）：started, temp, meltGrace, day, photoN, toast, revealUI, led, $, cxB, innerTop, put, WATER, ICE,
//   W, H, T, F, EMPTY, mv, time, floatText, bowlTop, ctx, cssW, cssH, hash, sy, noise, tone
const WX = {
  rain: { n: '夕立', ic: '🌧', msg: '雨水がたまって、湖の駅ができるかも', led: '夕立です　足もとにご注意ください', dur: 22 },
  snow: { n: '雪', ic: '🌨', msg: '空から氷がふってくる！ペンギン客も来る', led: '雪のため　ゆっくり運転します', dur: 24 },
  heat: { n: '猛暑日', ic: '🥵', msg: 'いつもよりずっとはやく、とける…', led: '猛暑日です　駅のとけにご注意ください', dur: 25 },
  wind: { n: '台風', ic: '🌀', msg: '強風で山が横にふきよせられる！電車は徐行', led: '強風のため　徐行運転を行っています', dur: 20 },
  aurora: { n: 'オーロラ', ic: '🌌', msg: '夜空にオーロラ。金のお客さまが来やすい', led: 'ただいまオーロラが見えております', dur: 30 },
};
let wx = null, rainbowT = 0, wxAcc = 0, wxSnd = 0, wxCount = 0;
function wxFade() { return wx ? Math.max(0, Math.min(1, wx.t / 2, (wx.dur - wx.t) / 2)) : 0; }
function wxIs(k) { return !!wx && wx.k === k; }
function maybeWx(p) {
  if (wx || !started) return;
  let k = null;
  const r = Math.random();
  if (wxCount === 0 && p === 2) k = 'rain'; // はじめての天気は1日目の夕方の夕立
  else if (wxCount === 1 && p === 3) k = 'aurora'; // その夜はオーロラ
  else if (wxCount > 0 && Math.random() < 0.5) {
    if (p === 0) k = 'snow';
    else if (p === 1) k = r < 0.4 ? 'heat' : r < 0.7 ? 'rain' : 'wind';
    else if (p === 2) k = r < 0.6 ? 'rain' : 'wind';
    else k = r < 0.55 ? 'aurora' : 'snow';
  }
  if (k === 'heat' && (temp === 0 || meltGrace > 0)) k = 'rain';
  if (!k) return;
  wxCount++;
  if (day.wx.indexOf(WX[k].n) < 0) day.wx.push(WX[k].n);
  wx = { k, t: 0, dur: WX[k].dur, dir: Math.random() < 0.5 ? -1 : 1 };
  if (k === 'wind') WX.wind.msg = `強風で山が${wx.dir > 0 ? '右' : '左'}へふきよせられる！電車は徐行`;
  const X = WX[k];
  toast(`${X.ic} <b>${X.n}</b>になった！<br><small>${X.msg}</small>` + (photoN === 0 ? '<br><small>📷（右下）で記念写真がとれます</small>' : ''));
  if (photoN === 0) { revealUI(false); const b = $('bCam'); b.classList.add('glow'); setTimeout(() => b.classList.remove('glow'), 7000); }
  led(X.led);
  sfxWx(k);
}
function updWx(dt) {
  if (rainbowT > 0) rainbowT -= dt;
  if (!wx) return;
  wx.t += dt;
  const f = wxFade();
  if (wx.k === 'rain' || wx.k === 'snow') {
    wxAcc += dt * (wx.k === 'rain' ? 38 : 24) * f;
    while (wxAcc >= 1) {
      wxAcc--;
      const x = Math.round(cxB + (Math.random() * 2 - 1) * (innerTop - 2));
      put(x, 2 + ((Math.random() * 3) | 0), wx.k === 'rain' ? WATER : ICE, 0);
    }
  }
  if (wx.k === 'wind') { // 台風：表面の氷を風下へ吹き寄せる
    wxAcc += dt * 260 * f * (0.6 + 0.4 * Math.sin(time * 1.7) * Math.sin(time * 0.6));
    const d = wx.dir;
    while (wxAcc >= 1) {
      wxAcc--;
      const x = Math.max(1, Math.min(W - 2, Math.round(cxB + (Math.random() * 2 - 1) * (innerTop + 2))));
      let y = 1;
      while (y < H - 1 && T[y * W + x] === EMPTY) y++;
      const i = y * W + x;
      if (T[i] !== ICE || F[i] === 5) continue; // 練乳の氷は飛ばない
      if (T[i + d] === EMPTY) mv(i, i + d);
      else if (T[i - W + d] === EMPTY && Math.random() < 0.35) mv(i, i - W + d);
    }
    if (Math.random() < dt * 0.25 * f && started) floatText(cxB + (Math.random() - 0.5) * innerTop, bowlTop - 8 - Math.random() * 20, ['ビュオォ', 'ゴォォ', 'ヒュー'][(Math.random() * 3) | 0], '#e8f6ff');
  }
  wxSnd -= dt;
  if (wxSnd <= 0 && f < 0.05) wxSnd = 0.2;
  else if (wxSnd <= 0) {
    if (wx.k === 'rain') { wxSnd = 0.11; noise(0.22, { ft: 'highpass', freq: 3500 + Math.random() * 3000, vol: 0.03 * f }); }
    else if (wx.k === 'snow') { wxSnd = 0.9 + Math.random(); tone(1800 + Math.random() * 1400, 0.6, { type: 'sine', vol: 0.02 * f, att: 0.05 }); }
    else if (wx.k === 'wind') { wxSnd = 0.5 + Math.random() * 0.5; noise(1.1, { ft: 'bandpass', freq: 300 + Math.random() * 500, q: 3, vol: 0.12 * f, att: 0.3 }); }
    else if (wx.k === 'aurora') { wxSnd = 2.2 + Math.random(); const n = [0, 3, 7, 10, 14][(Math.random() * 5) | 0]; tone(330 * Math.pow(2, n / 12), 2.4, { type: 'sine', vol: 0.025 * f, att: 0.8 }); tone(495 * Math.pow(2, n / 12), 2.0, { type: 'sine', vol: 0.015 * f, att: 0.9, when: 0.3 }); }
    else { wxSnd = 1.4; noise(0.7, { ft: 'bandpass', freq: 5200, q: 6, vol: 0.05 * f }); }
  }
  if (wx.t >= wx.dur) {
    if (wx.k === 'rain') {
      rainbowT = 14;
      toast('🌈 雨あがり。にじが出た！');
      [0, 4, 7, 11, 14, 16, 19].forEach((n, i) => tone(660 * Math.pow(2, n / 12), 0.5, { type: 'sine', vol: 0.06, when: i * 0.09 }));
    } else if (wx.k === 'aurora') toast('🌌 オーロラが消えていった…');
    else if (wx.k === 'wind') toast('🌀 台風が去った。ふつうの速さで運転再開<br><small>ふきよせられた山に新しい駅ができたかも</small>');
    else toast(`${WX[wx.k].ic} ${WX[wx.k].n}がおさまった`);
    wx = null;
  }
}
function sfxWx(k) {
  if (k === 'rain') { noise(1.6, { freq: 140, vol: 0.45 }); noise(0.4, { freq: 600, vol: 0.2, when: 0.05 }); } // かみなり
  else if (k === 'snow') [0, 7, 12, 16].forEach((n, i) => tone(1046 * Math.pow(2, n / 12), 0.8, { type: 'sine', vol: 0.05, when: i * 0.15, att: 0.03 }));
  else if (k === 'wind') { noise(2.2, { ft: 'bandpass', freq: 420, q: 2, vol: 0.3 }); noise(1.6, { ft: 'bandpass', freq: 900, q: 4, vol: 0.12, when: 0.5 }); }
  else if (k === 'aurora') [0, 4, 7, 11, 14, 18, 21].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 1.6, { type: 'sine', vol: 0.045, when: i * 0.18, att: 0.2 }));
  else { tone(3600, 1.2, { type: 'square', vol: 0.01, to: 3300 }); tone(220, 0.6, { type: 'sawtooth', vol: 0.04, to: 160 }); }
}
function drawWx() {
  const f = wxFade();
  if (wx && f > 0) {
    if (wx.k === 'rain') {
      ctx.strokeStyle = `rgba(210,230,255,${0.55 * f})`; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let k = 0; k < 70; k++) {
        const sp = 420 + (k % 5) * 60;
        const x = (hash(k + 0.31) * (cssW + 40) + time * 60) % (cssW + 40) - 20;
        const y = (hash(k + 0.77) * cssH + time * sp) % (cssH + 20) - 10;
        ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12);
      }
      ctx.stroke();
    } else if (wx.k === 'snow') {
      ctx.fillStyle = `rgba(255,255,255,${0.9 * f})`;
      for (let k = 0; k < 50; k++) {
        const x = (hash(k + 0.13) * cssW + Math.sin(time * 0.8 + k) * 18 + cssW) % cssW;
        const y = (hash(k + 0.59) * cssH + time * (22 + (k % 4) * 8)) % (cssH + 10) - 5;
        ctx.beginPath(); ctx.arc(x, y, 1.4 + (k % 3) * 0.8, 0, 7); ctx.fill();
      }
    } else if (wx.k === 'wind') {
      const d = wx.dir, W2 = cssW + 120;
      ctx.lineCap = 'round';
      for (let k = 0; k < 26; k++) {
        const sp = 380 + (k % 6) * 90;
        const x = ((hash(k + 0.41) * W2 + time * sp) % W2) - 60;
        const px = d > 0 ? x : cssW - x;
        const y = hash(k + 0.93) * cssH * 0.85 + Math.sin(time * 4 + k) * 6;
        const L = 18 + (k % 4) * 14;
        ctx.strokeStyle = `rgba(235,245,255,${(0.25 + (k % 3) * 0.12) * f})`; ctx.lineWidth = 1 + (k % 2);
        ctx.beginPath(); ctx.moveTo(px, y); ctx.quadraticCurveTo(px - d * L * 0.5, y - 3, px - d * L, y + 1); ctx.stroke();
      }
      ctx.fillStyle = `rgba(255,255,255,${0.85 * f})`; // 飛ばされる氷のつぶ
      for (let k = 0; k < 30; k++) {
        const x = ((hash(k + 0.17) * W2 + time * (240 + (k % 5) * 70)) % W2) - 60;
        const px = d > 0 ? x : cssW - x;
        const y = sy(bowlTop) - hash(k + 0.66) * cssH * 0.3 + Math.sin(time * 6 + k * 2) * 10;
        ctx.fillRect(px, y, 2.2, 2.2);
      }
      ctx.lineCap = 'butt';
    } else if (wx.k === 'aurora') {
      // 描画は drawBg で空に
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, cssH);
      g.addColorStop(0, `rgba(255,120,40,${0.18 * f})`); g.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
      ctx.strokeStyle = `rgba(255,255,255,${0.12 * f})`; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const y0 = cssH * (0.25 + k * 0.08);
        ctx.beginPath();
        for (let x = 0; x <= cssW; x += 8) { const y = y0 + Math.sin(x * 0.05 + time * 3 + k) * 3; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      }
    }
  }
}
function drawRainbow() {
  if (rainbowT <= 0) return;
  const a = Math.max(0, Math.min(1, rainbowT / 3, (14 - rainbowT) / 2)) * 0.45;
  const cols = ['#ff4a4a', '#ff9a2a', '#ffe23a', '#5ad25a', '#3aa0ff', '#4a5ae0', '#a05ad0'];
  const cx = cssW * 0.5, cy = cssH * 0.7, R = Math.max(cssW * 0.62, 180);
  ctx.lineWidth = 7;
  cols.forEach((c, i) => {
    ctx.globalAlpha = a; ctx.strokeStyle = c;
    ctx.beginPath(); ctx.arc(cx, cy, R - i * 6.5, Math.PI, 0); ctx.stroke();
  });
  ctx.globalAlpha = 1;
}
