'use strict';
// ===== 監視カメラ：9秒間、町を見張って動画にする。録画中も、ふつうに町をさわれる =====
// 枠や札は町のキャンバスに直接かき、それを条文の看板といっしょに別のキャンバスへ写して録画する
const CAM = { on: false, t: 0, len: 9, cv: null, c: null, ph: 0, th: 0, key: '', rec: null, W0: 0, bad: new Set(), chg: 0, last: null, slot: [], res: null, url: '', hush: false };
LOG.cam = 0; LOG.camB = 0;
const CAM_OK = ['遵守 100%', '遵守 120%', '守りすぎ', '違反なし', 'まじめ', '疑い、晴れる', '前科なし', '見本にしたい', '白', '本日も異常なし'];
const CAM_TYPES = ['video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];

const camCrop = () => { const top = 92, sh = Math.max(60, L.bot - top), sw = Math.min(W, Math.max(sh * 1.75, L.rx * 2.4)); return { top, sh, sw, sx: clamp(L.cx - sw / 2, 0, W - sw) }; };

function camStart() {
  if (CAM.on || EX.on) return;
  sndInit(); $('photo').hidden = true; camTidy(); cheese = 0; // 撮影の合図の途中なら、やめる（録画中に、写真の画面が開かないように）
  const q = camCrop(), w = q.sw > q.sh * 1.2 ? 720 : 540, o = document.createElement('canvas');
  CAM.ph = 124; CAM.th = Math.round(w * q.sh / q.sw / 2) * 2; o.width = w; o.height = CAM.ph + CAM.th + 40;
  Object.assign(CAM, { on: true, t: 0, cv: o, c: o.getContext('2d'), key: '', rec: null, W0: W, chg: 0, last: nowRule(), slot: [], res: null });
  CAM.bad.clear(); camGrab(); camRec(o);
  LOG.cam++; sfx('set'); wishDo('cam');
  toasts.length = 0; toast('監視中。色を変えても、つまんでもいい');
  const o2 = P.filter(p => p.bug <= 0 && !p.held && !(req && req.p === p) && Math.abs(p.x) < 1); if (o2.length) say(pick(o2), pick(['見られてる気がする', 'カメラ、あった？', '（いつもより、まじめに）', '映ってます？']), 2.2);
}
// 録画の準備。録画できないブラウザでは、最後の1枚を写真にする
function camRec(o) {
  let dest = null;
  try {
    if (!window.MediaRecorder || !o.captureStream) return;
    const st = o.captureStream(30), parts = [];
    if (SND.ac && SND.out && SND.on && SND.ac.createMediaStreamDestination) { dest = SND.ac.createMediaStreamDestination(); SND.out.connect(dest); dest.stream.getAudioTracks().forEach(t => st.addTrack(t)); }
    const ty = CAM_TYPES.find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(st, ty ? { mimeType: ty, videoBitsPerSecond: 4e6 } : {});
    const close = () => { if (dest) { try { SND.out.disconnect(dest); } catch (e) {} dest = null; } st.getTracks().forEach(t => t.stop()); };
    r.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
    r.onerror = () => { close(); if (CAM.rec === r) CAM.rec = null; };
    r.onstop = () => {
      close(); if (!r.want) return; // 途中でやめたとき
      r.want = false;
      const type = (r.mimeType || ty || 'video/webm').split(';')[0], b = new Blob(parts, { type });
      if (b.size < 2000) camShow('', ''); else camShow(URL.createObjectURL(b), type.includes('mp4') ? 'mp4' : 'webm');
    };
    r.start(); CAM.rec = r;
  } catch (e) { CAM.rec = null; if (dest) { try { SND.out.disconnect(dest); } catch (_) {} } }
}
function camCancel() {
  const r = CAM.rec; CAM.on = false; CAM.rec = null;
  if (r && r.state !== 'inactive') { try { r.stop(); } catch (e) {} }
}
function camEnd() {
  const r = CAM.rec; CAM.on = false; CAM.rec = null; sfx('snap');
  if (r && r.state !== 'inactive') {
    r.want = true;
    try {
      r.stop();
      setTimeout(() => { if (!r.want) return; r.want = false; if (!CAM.on) camShow('', ''); }, 4000); // 録画の終わりの知らせが来ない端末では、写真にして結果を見せる
      return;
    } catch (e) { r.want = false; }
  }
  camShow('', '');
}

// ---------- 結果の画面 ----------
// 写真と動画の表示を入れかえる（showShot からも呼ばれる）
function camView(mov) {
  $('pimg').hidden = mov; $('pvid').hidden = !mov;
  $('pcam').hidden = !shot || !!(shot.exam || shot.card || shot.mov);
  $('pnote').textContent = mov ? '「保存」で、動画をのこせます' : '画像を長押し、または「保存」でのこせます';
}
function camShow(url, ext) {
  if (EX.on || !CAM.cv) return;
  const still = CAM.cv.toDataURL('image/png'), v = $('pvid');
  shot = { mov: true, url: url || still, news: false };
  camView(!!url); $('pimg').src = still; $('pnews').textContent = 'もう一度、監視する';
  $('psave').href = url || still; $('psave').download = url ? 'kanshi_camera.' + ext : 'kanshi_camera.png';
  $('book').hidden = $('maker').hidden = true; // 録画中に法規集などを開いていた時は、とじてから見せる（「町にもどる」で、かならず町にもどれるように）
  $('photo').hidden = false;
  if (!url) return;
  CAM.url = url; camHush(true); // 動画の音と、町の曲が重ならないようにする
  v.poster = still; v.muted = false; v.onerror = () => { camView(false); $('pnote').textContent = 'ここでは再生できませんが、「保存」はできます'; };
  v.src = url;
  const go2 = () => { const p = v.play(); return p && p.catch ? p : Promise.resolve(); };
  go2().catch(() => { if (CAM.url !== url) return; v.muted = true; go2().catch(() => {}); });
}
function camHush(on) {
  CAM.hush = on; if (SND.ac && SND.master) SND.master.gain.setTargetAtTime(on || !SND.on ? 0 : .8, SND.ac.currentTime, .05);
}
function camTidy() { // 動画の画面をとじたら、曲をもどして片づける
  if (!CAM.url) return;
  const u = CAM.url, v = $('pvid'); CAM.url = ''; v.onerror = null;
  try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
  setTimeout(() => { try { URL.revokeObjectURL(u); } catch (e) {} }, 30000); // 保存の途中かもしれないので、少し待つ
  camHush(false);
}

// ---------- 見張る ----------
function camTarget() { // まだ見ていない住人や通行者を選ぶ
  const q = camCrop(), used = CAM.slot.map(s => s.o), inn = x => x > q.sx + 26 && x < q.sx + q.sw - 26;
  if (vis && !used.includes(vis) && inn(toX(vis.x))) return vis;
  const o = P.filter(p => !used.includes(p) && inn(toX(p.x))), bug = o.filter(p => p.bug > 0);
  return bug.length ? pick(bug) : o.length ? pick(o) : null;
}
function camBox(o) {
  if (o === vis) { const V = VIS[vis.i]; return { x: toX(vis.x), y: toY(vis.y) - (vis.z + V.h / 2) * L.s, w: V.w * 2 * L.s, h: V.h * L.s + 8 }; }
  if (!P.includes(o)) return null; // 通りすぎた通行者
  const s = scr(o), z = sizeAt(o.y) * o.sc, h = (o.bug > 0 ? 34 : -FIG[o.type].hd) * z;
  return { x: s.x, y: s.y - h / 2, w: Math.max(24, 46 * z * Math.min(1.5, o.sx)), h: Math.max(24, h * Math.min(1.3, o.sy) + 10) };
}
function camLabel(s) {
  const o = s.o; if (o === vis) return VIS[vis.i].n + '：登録なし';
  const n = TYPE_NAMES[o.type] + '：';
  return n + (o.bug > 0 ? '違反！' : o.held ? '指に連行中' : o.on ? '積まれている' : o.ride ? '乗車中' : o.roofT > 0 ? '屋上で遵守' : myL && o.type === myL.t ? '例外（合法）' : cur === 24 ? '影だけ外出' : frozen() ? '完全停止' : s.txt);
}
function camVerdict() {
  const n = CAM.bad.size;
  return ['監視結果　違反' + n + '件', n > 3 ? 'ほぼ、虫' : n ? '魔がさした' : CAM.chg > 6 ? '信号の方が、落ちつきがない' : cur === 24 ? '影だけが、守っていた' : frozen() ? '全員、止まりすぎ' : myL ? '法律の方が、あやしい' : lineOn() ? '白線を、信じすぎ' : mixB >= 0 ? '全員、2色とも守りすぎ' : '全員、守りすぎ'];
}
function updCam(dt) {
  if (CAM.url && $('photo').hidden) camTidy();
  $('app').classList.toggle('cam', CAM.on); // 録画中は、町の上のお届けボタンをかくす
  if (!CAM.on) return;
  if (EX.on || W !== CAM.W0 || document.hidden) { camCancel(); if (!EX.on && !document.hidden) toast('画面の幅が変わったので、録画をやめた'); return; }
  CAM.t += dt;
  const r = nowRule(); if (r !== CAM.last) { CAM.last = r; CAM.chg++; }
  for (const p of P) if (p.bug > 0) CAM.bad.add(p);
  for (let i = CAM.slot.length - 1; i >= 0; i--) {
    const s = CAM.slot[i], b = camBox(s.o); s.t += dt;
    if (!b || s.t > s.life) { CAM.slot.splice(i, 1); continue; }
    const e = 1 - Math.exp(-dt * 11); for (const k of ['x', 'y', 'w', 'h']) s[k] += (b[k] - s[k]) * e;
  }
  if (CAM.slot.length < 3 && CAM.t > .4 + CAM.slot.length * .45) {
    const o = camTarget(), b = o && camBox(o);
    if (b) CAM.slot.push({ o, t: 0, life: rnd(2, 3.4), txt: pick(CAM_OK), x: b.x, y: b.y, w: b.w * 2.6, h: b.h * 2.2 }); // 大きな枠が、ちぢんでつかまえる
  }
  if (!CAM.res && CAM.t > CAM.len - 2.4) { CAM.res = camVerdict(); LOG.camB = CAM.bad.size; sfx(CAM.bad.size ? 'whistle' : 'stamp'); }
  if (CAM.t >= CAM.len) camEnd();
}

// ---------- 絵 ----------
function camCorners(c, x, y, w, h, n) {
  c.beginPath();
  for (const a of [0, 1]) for (const b of [0, 1]) { const px = x + a * w, py = y + b * h, ax = a ? -n : n, ay = b ? -n : n; c.moveTo(px + ax, py); c.lineTo(px, py); c.lineTo(px, py + ay); }
  c.stroke();
}
function camTag(c, txt, x, y, bg, fg, al) { // al: -1=左よせ 0=まんなか 1=右よせ
  c.font = '800 12px ' + FONT; const w = c.measureText(txt).width + 12, l = al < 0 ? x : al ? x - w : x - w / 2;
  box(c, bg, l, y - 9, w, 18, 4); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, l + w / 2, y + .5);
}
function camHud(c) {
  const q = camCrop(), x0 = q.sx, x1 = q.sx + q.sw, bot = L.bot;
  c.save(); c.globalAlpha = 1; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of CAM.slot) {
    const bad = s.o.bug > 0, col = bad ? '#ff5b5b' : s.o === vis ? '#9fe8ff' : '#ffd21a', x = s.x - s.w / 2, y = s.y - s.h / 2, n = Math.min(11, s.w * .3);
    c.globalAlpha = Math.min(1, s.t * 6) * clamp((s.life - s.t) * 6, 0, 1);
    c.strokeStyle = '#26233a'; c.lineWidth = 5.5; camCorners(c, x, y, s.w, s.h, n); c.strokeStyle = col; c.lineWidth = 2.8; camCorners(c, x, y, s.w, s.h, n);
    if (s.t > .22) {
      const t = camLabel(s); c.font = '800 12px ' + FONT; const hw = c.measureText(t).width / 2 + 8;
      camTag(c, t, clamp(s.x, x0 + hw, x1 - hw), Math.min(bot - 40, y + s.h + 13), bad ? '#d3202f' : '#26233a', bad ? '#fff' : col, 0);
    }
  }
  c.globalAlpha = 1;
  const left = Math.max(0, Math.ceil(CAM.len - CAM.t));
  camTag(c, '監視中 あと' + left + '秒', x0 + 24, bot - 16, '#26233a', '#fff', -1);
  if (CAM.t % 1 < .6) { ball(c, '#26233a', x0 + 14, bot - 16, 8); ball(c, '#ff3b3b', x0 + 14, bot - 16, 5.5); }
  camTag(c, 'カメラ1号', x1 - 8, bot - 16, '#26233a', '#fff', 1);
  if (CAM.res) {
    const k = Math.min(1, (CAM.t - CAM.len + 2.4) / .16), z = 1.7 - .7 * k, w = Math.min(q.sw - 24, 292), big = CAM.res[1];
    c.globalAlpha = k; c.translate(q.sx + q.sw / 2, Math.max(q.top + 60, L.pan - 72)); c.rotate(-.035); c.scale(z, z);
    box(c, '#26233a', -w / 2 - 3, -39, w + 6, 78, 13); box(c, '#fffdf5', -w / 2, -36, w, 72, 10); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#6d6884'; c.font = '800 13px ' + FONT; c.fillText(CAM.res[0], 0, -19);
    c.fillStyle = '#d3202f'; c.font = '900 ' + (big.length > 10 ? 21 : 28) + 'px ' + FONT; c.fillText(big, 0, 11, w - 20);
  }
  c.restore();
}
// 動画の上の看板と、下の帯。文字が変わったときだけ、かきなおす
function camPlate() {
  const c = CAM.c, w = CAM.cv.width, h = CAM.ph, y = h + CAM.th, r = nowRule(), ink = '#26233a';
  c.fillStyle = '#fffdf5'; c.fillRect(0, 0, w, h); c.fillStyle = ink; c.fillRect(0, h - 4, w, 4); c.fillRect(0, y, w, 40);
  ball(c, ink, 58, 59, 40); ball(c, mixR ? mixR.c1 : r.col, 58, 59, 35);
  if (mixR) { c.fillStyle = mixR.c2; c.beginPath(); c.arc(58, 59, 35, -Math.PI / 2, Math.PI / 2); c.fill(); }
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#6d6884'; c.font = '700 14px ' + FONT; c.fillText($('pno').textContent, 114, 17);
  c.fillStyle = ink; c.font = '900 27px ' + FONT; c.fillText($('pname').textContent, 113, 42, w - 126);
  const n = myL ? 15 : 18; c.font = '700 ' + n + 'px ' + FONT; wrapText(c, $('plaw').textContent, w - 138).slice(0, myL ? 3 : 2).forEach((l, i) => c.fillText(l, 114, (myL ? 69 : 74) + i * (n + 5)));
  c.fillStyle = '#fff'; c.font = '900 18px ' + FONT; c.fillText('守りすぎる交差点', 16, y + 21); c.textAlign = 'right'; c.font = '700 14px ' + FONT; c.fillText((dusk ? '夕方の' : '') + STAGES[stage].name, w - 16, y + 21);
}
function camGrab() {
  if (!CAM.on) return;
  try {
    const q = camCrop(), k = [$('pno'), $('pname'), $('plaw')].map(e => e.textContent).join() + stage + dusk;
    CAM.c.drawImage(cv, q.sx * DPR, q.top * DPR, q.sw * DPR, q.sh * DPR, 0, CAM.ph, CAM.cv.width, CAM.th);
    if (k !== CAM.key) { CAM.key = k; camPlate(); }
  } catch (e) { camCancel(); toast('カメラが、目をつぶった。もう一度どうぞ'); }
}
document.getElementById('pcam').addEventListener('click', () => camStart());
document.addEventListener('visibilitychange', () => { if (document.hidden && CAM.on) { camCancel(); toast('目をはなしたので、録画をやめた'); } });

// 投書と通知表にも足す
WISH.push({ t: '監視カメラに、映ってみたい', k: 'cam', need: 6 });
FINGER.push(['町の監視員', 'まじめな住人を、念のため見張るタイプ。録画を見返して、いちばん笑うのも本人です。']);
