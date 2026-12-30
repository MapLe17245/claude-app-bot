'use strict';
/* 開発用。index.html#check(点検)か index.html#play(自動プレイ)を開いた時だけ動く(遊ぶ人の画面には出ない)。
   ここから下は、点検の説明。
   どの卓でも「どの玉を、どの客へ、どの姿で」届ける注文が来ても解けるかを、本番と同じ物理計算の試し打ちで調べる。
   条件は、いちばんきびしい形: 強化なし・ほかの玉は全部はじめの場所・ほかの客も全員まだ待っている。
   打数は「玉の数×2+2」なので、全部の注文が2打以内で届けば、その卓は打数の中で必ず解ける。
   動く鏡や湯気は、4つの時刻で止めて調べる(ゲームでも、2回しくじると店主が止める)。 */
(() => {
  const D = window.SKDEV, h = 1 / 240, TAU = Math.PI * 2;
  if (location.hash.startsWith('#play')) { play(); return; }

  /* ---------- 自動プレイ(#play) ----------
     本番の画面のまま、機械が打って先へ進む。ボス戦・結果画面・360×640などを、手で遊ばずに見たり撮ったりするため。
     #play=3 … 第3夜の1卓目から最後まで / #play=3,boss … ボス戦から / #play=3,win … 最後の卓と、体力1のボスだけで、勝ちの結果へ / #play=3,lose … 1卓だけ片づけて、負けの結果へ(「この卓からつづける」も出る)
     進みぐあいは、ページの題名に出す(画面には何も足さない) */
  function play() {
    const a = (location.hash.split('=')[1] || '').split(','), night = Math.min(D.NIGHTS.length, Math.max(1, +a[0] || 1)) - 1, how = a[1] || '', last = D.NIGHTS[night].t.length;
    Object.assign(D.save, { g: 0, up: {}, n: D.NIGHTS.slice(0, night).map(() => ({ s: 3000, st: 2 })), best: 0, bestK: 0, seen: {}, nw: {}, lab: {}, ach: {}, vis: {}, ic: {} }); // はじめてその夜まで来た人と同じ状態
    D.startRun('night', night);
    const loseAt = night ? 1 : 3; // 負ける卓。第1夜の3卓目までは、店主が最後のハートを守るので、負けられない
    const jump = { boss: last, win: last - 1, lose: loseAt - 1 }[how]; // 勝ち・負けは、1卓だけふつうに片づけてから。結果画面に、品の絵と「今夜の一打」も出るように
    if (jump) { D.get().ti = jump; D.loadTable(); }
    let wait = 0;
    const id = setInterval(() => {
      const G = D.get();
      if (!G || G.demo) { clearInterval(id); return; } // タイトルへもどった
      if (G.phase === 'done') { document.title = `自動プレイおわり: 第${night + 1}夜 ${G.boss && G.boss.dead ? '勝ち' : '負け'} ${G.score}点`; clearInterval(id); return; }
      document.title = `自動プレイ: 第${night + 1}夜 ${G.boss ? `ボス 体力${G.boss.hp}` : `${G.ti + 1}卓目`} のこり${G.st}打 ハート${G.hearts}`;
      if (D.resting() || G.phase !== 'aim') { wait = 0; return; }
      if (++wait < 14) return; // 打つ前の画面を、0.8秒ほど見せる
      if (how === 'win' && G.boss && G.boss.hp > 1) G.boss.hp = 1;
      if (how === 'lose' && G.ti >= loseAt) { G.hearts = G.st = 1; D.shoot(G.ms.find(m => !m.dead), 0, D.vel(0)); wait = 0; return; } // 弱く下へ打って、打数切れにする
      const r = G.boss ? toBoss(G) : toHole(G);
      if (!r) return; // お手本をさがしている途中
      D.shoot(r.m, Math.cos(r.a) * r.v, Math.sin(r.a) * r.v); wait = 0;
    }, 60);
  }
  function blind(G) { return { m: G.ms.find(m => !m.dead && G.holes.some(q => !q.done && q.w === m.w)) || G.ms.find(m => !m.dead), a: Math.random() * TAU, v: D.vel(.3) }; } // 届く道が見つからない時: 適当に少し動かして、さがし直す。const で書くと、上の return より後ろなので使えない
  function toHole(G) { // 本番のお手本と同じ計算で、届く打ち方をえらぶ
    let r = null;
    if (D.helpOn()) { // お手本が出る卓では、その線のとおりに打つ
      const u = G.guide;
      if (!u || !u.end || u.shift) return null;
      r = u.res;
    } else {
      const g = D.solve(), t0 = performance.now();
      while (performance.now() - t0 < 1500) { const n = g.next(); if (n.done) { r = n.value; break; } }
    }
    return r && r.m && !r.m.dead ? { m: r.m, a: r.a, v: D.vel(r.p) } : blind(G);
  }
  function toBoss(G) { // でたらめに試した中で、いちばん効く打ち方(ボスの点検の「なれた人」と同じ)
    let best = null;
    for (let i = 0; i < 90; i++) {
      const m = G.ms[i % G.ms.length], a = Math.random() * TAU, v = D.vel(.7 + Math.random() * .3), r = shot(G, m, a, v);
      if (r.d && (!best || r.d > best.d)) best = { m, a, v, d: r.d };
    }
    return best || blind(G);
  }

  const TIMES = [0, 1.3, 2.9, 4.7], out = document.createElement('pre');
  out.style.cssText = 'position:fixed;inset:0;margin:0;padding:14px;overflow:auto;background:#10231f;color:#f3e6c8;font:14px/1.7 monospace;white-space:pre-wrap;z-index:99;touch-action:pan-y;user-select:text;-webkit-user-select:text';
  document.body.appendChild(out);
  const top = document.createElement('div'); // 結果は、いつも画面の先頭に出す(1枚の画像で、合否と赤い卓が分かるように)
  top.style.cssText = 'position:sticky;top:-14px;margin:-14px -14px 10px;padding:12px 14px;background:#23403a;font-weight:700';
  const head = (s, col) => { top.textContent = s; top.style.color = col || '#fff'; document.title = s; };
  head('点検中…'); out.appendChild(top);
  const line = (s, col) => { const d = document.createElement('div'); d.textContent = s; if (col) d.style.color = col; out.appendChild(d); return d; };

  const state = D.trial; // 試し打ちの盤面。ゲームの中の「出す前の点検」(game.js の fitGen)と同じ物を使う

  /* ---------- ボスの点検 ----------
     打ち方の手本を2人用意して、本番と同じ物理で最後まで戦わせる(強化なし)。
     ふつうの人 = 1反射の打ち方だけをねらい、向きが少しずれる / なれた人 = 試した中で、いちばん効く打ち方をえらぶ
     省いた物: 八つ当たりの紙(号外)と、打っている途中で本気になる動き。どちらも、次の1打からの扱いにしている */
  function shot(G, m, a, v) { // 1打の結果 { d: 与えたダメージ, 止まった場所, 姿, 時刻 }。盤面は変えない(動く板の位置だけは、次の1打で計算し直す)
    const b = G.boss, g = { x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, form: m.form };
    let t = G.t, ph = b.ph, cnt = 0, d = 0, cd = 0;
    const cb = (k, s, x, y, sp) => {
      if (sp < 18) return;
      if (k === 'd') { if (m.w.dot) g.form ^= 2; } else if (D.isMir(k)) { cnt++; g.form ^= 1; }
    };
    for (let i = 0; i < 2600 && (g.vx || g.vy); i++) {
      t += h;
      for (const s of G.segs) D.moveSeg(s, t);
      for (const o of G.dots) o.x = o.cx + (o.mx ? Math.sin(t * o.sp) * o.mx : 0);
      ph += h * D.bossSp(b, t); cd -= h;
      const [bx, by] = D.bossAt(b, ph, t);
      D.phys(g, h, cb);
      for (let n = 0; n < b.orb; n++) { const e = t * 1.3 + n * TAU / b.orb, l = D.orbR(b, t); D.bounceOff(g, bx + Math.cos(e) * l, by + Math.sin(e) * l, 31, .9); }
      const sp = D.bounceOff(g, bx, by, 17 + b.r, .95);
      if (sp >= 30 && cd <= 0) {
        cd = .15;
        const hot = b.d.act === 'steam' && (g.form & 2) > 0;
        if (cnt && !(b.d.act === 'need' && (g.form & 1) !== b.need)) { d += cnt * (hot ? 2 : 1); cnt = 0; if (hot) g.form ^= 2; }
      }
      if (G.ms.some(o => o !== m && Math.hypot(o.x - g.x, o.y - g.y) < 34 && (o.x - g.x) * g.vx + (o.y - g.y) * g.vy > 0)) break; // ほかの玉に当たったら、そこで終わりとみなす(少なめに見積もる)
    }
    return { d, x: g.x, y: g.y, form: g.form, t, ph };
  }
  function* fight(bs, night, pro, hurt = 0) { // 1回の勝負。{ win, used: 使ったハート, n: 打った数, d: 合計ダメージ } / hurt: 負けて「この卓からつづける」を押した回数(ハート2コで始まり、ボスの体力が減る。game.js の loadTable と cont と同じ)
    const G = state(bs.lay, 0, false, -1, -1, 0, 0), R = Math.random, hp = Math.max(1, bs.hp * D.HURT[hurt] | 0), hearts = hurt ? 2 : 3;
    const b = G.boss = { d: bs, x: 180, y: 150, r: bs.r, hp, max: hp, need: 1, dir: R() < .5 ? 1 : -1, orb: bs.orbit || 0, ph: 0, rage: 0, rt: 0, dead: 0 };
    G.ms.forEach(m => { m.form = R() < .5 ? 1 : 0; });
    D.set(G);
    let st = 9 + (night ? 0 : 1), used = 0, n = 0, sum = 0;
    const take = (m, r) => { m.x = r.x; m.y = r.y; m.form = r.form; G.t = r.t; b.ph = r.ph; b.hp -= r.d; sum += r.d; if (!b.rage && b.hp > 0 && b.hp <= b.max / 2) { b.rage = 1; b.rt = G.t; st += 2; } };
    while (b.hp > 0) {
      if (st <= 0) { if (++used >= hearts) return { win: false, used, n, d: sum }; if (used === (hurt ? 1 : 2)) b.tire = 1; st = 3; } // 最後の1コになるまでは、ハートとひきかえに3打のびる
      for (let w = .5 + R() * 2; w > 0; w -= h) { G.t += h; b.ph += h * D.bossSp(b, G.t); } // ねらっている時間
      let best = null;
      for (let i = 0; i < (pro ? 70 : 50); i++) {
        const m = G.ms[i % G.ms.length], a = R() * TAU, v = D.vel(pro ? .7 + R() * .3 : .55 + R() * .45), r = shot(G, m, a, v);
        yield;
        if (r.d && (!best || (pro ? r.d > best.d : r.d === 1 && best.d !== 1))) best = { m, a, v, d: r.d };
        if (!pro && best && best.d === 1) break;
      }
      st--; n++;
      const m = best ? best.m : G.ms[0], e = pro ? .012 : .035;
      take(m, shot(G, m, (best ? best.a : R() * TAU) + (R() * 2 - 1) * e, best ? best.v : D.vel(.6)));
      if (b.hp <= 0) break;
      // 1打ごとの、ボスのじゃま(settle と同じ)
      const act = bs.act;
      if (act === 'fog') { G.fog = Math.floor(R() * 4); G.fog2 = b.rage ? (G.fog + 1 + Math.floor(R() * 3)) % 4 : -1; }
      else if (act === 'need') { if (R() < .65) b.need ^= 1; }
      else if (act === 'wind') { const q = b.rage ? 640 : 520, w = G.wind[0]; [w.ax, w.ay] = b.rage ? [[0, -q], [0, q], [q, 0], [-q, 0]][Math.floor(R() * 4)] : [0, w.ay < 0 ? q : -q]; }
      else if (act === 'steam') { const o = G.dots[0]; o.cx = b.rage ? 120 + R() * 120 : 85 + R() * 190; if (b.rage) { o.mx = 48; o.sp = 1.3; } }
      else if (act === 'ink') { G.goo = G.goo.concat([[75 + R() * 210, 285 + R() * 135, b.rage ? 48 : 38]]).slice(-3); }
      else if (act === 'peck') for (let i = 0; i < (b.rage ? 2 : 1); i++) { const o = G.ms[(n + i) % G.ms.length]; take(o, shot(G, o, R() * TAU, 200 + R() * 140)); }
      yield;
    }
    return { win: true, used, n, d: sum };
  }
  function* bosses(sum) {
    sum.boss = [];
    line('ボスの点検: ふつうの人(1反射だけ)が半分以上、なれた人が9割以上勝てて、負けた人も「つづける」8回以内に全員勝てれば緑');
    for (let k = 0; k < D.NIGHTS.length; k++) {
      const bs = D.BOSSES[D.NIGHTS[k].boss], row = line(`${bs.name} …`), res = [];
      head(`ボスを点検中 ${k + 1}/${D.NIGHTS.length}`);
      let most = 0, stuck = 0; // 勝つまでに「つづける」を押した最大の回数 / 8回押しても勝てなかった人の数
      for (const [pro, N] of [[false, 20], [true, 10]]) {
        let win = 0, clean = 0, n = 0, d = 0;
        for (let i = 0; i < N; i++) {
          let r = yield* fight(bs, k, pro);
          if (r.win) { win++; if (!r.used) clean++; }
          n += r.n; d += r.d;
          for (let go = 1; !r.win; go++) { // 負けたら、勝てるまで「つづける」
            if (go > 8) { stuck++; break; }
            most = Math.max(most, go); r = yield* fight(bs, k, pro, Math.min(go, D.HURT.length - 1));
          }
        }
        res.push([win / N, `${pro ? 'なれた人' : 'ふつうの人'} ${win}/${N}勝(ハートを使わず ${clean}) 1打あたり ${(d / Math.max(1, n)).toFixed(2)}`]);
      }
      const ok = res[0][0] >= .5 && res[1][0] >= .9 && !stuck;
      if (!ok) sum.boss.push(bs.name);
      row.textContent = `${ok ? 'OK' : 'NG'} 第${k + 1}夜 ${bs.name} 体力${bs.hp}: ${res.map(r => r[1]).join(' / ')} / 負けても「つづける」最大${most}回で勝ち${stuck ? `(8回でも勝てない ${stuck}人)` : ''}`;
      row.style.color = ok ? '#8ff0c0' : '#ff9d8a';
    }
  }

  function* run() {
    const only = (location.hash.split('=')[1] || '').split(',').filter(Boolean); // #check=w1,w2: その卓だけ / #check=boss: ボスだけ。直したあとの確かめを早く終わらせる
    const keys = Object.keys(D.LAY).filter(k => D.LAY[k].h.length && D.LAY[k].m.length && (!only.length || only.includes(k))), sum = { t: 0, one: 0, two: 0, ng: 0, bad: [], boss: [] };
    if (only.some(k => k !== 'boss' && !keys.includes(k))) { head(`その名前の卓はない: ${only.filter(k => k !== 'boss' && !keys.includes(k)).join(', ')}`, '#ff9d8a'); return; }
    for (const key of keys) {
      const L = D.LAY[key], mv = L.s.some(s => s[5] && (s[5].rot || s[5].mx)) || (L.d || []).some(d => d[3]);
      const dsOf = i => (L.k ? [L.k[i % L.k.length]] : L.d ? [2] : [0, 1]) /* 湯気の卓では、玉ごとに注文の作り方が決まっている(build と同じ) */, fs = L.w ? [0, 1] : [0], brs = L.s.some(s => s[4] === 'c') ? [false, true] : [false];
      const row = line(`${key} … (${sum.t + 1}/${keys.length}卓目)`);
      let one = 0, two = 0, part = 0;
      const ng = [];
      for (const br of brs) for (let i = 0; i < L.m.length; i++) for (let j = 0; j < L.h.length; j++) for (const d of dsOf(i)) for (const f0 of fs) {
        let best = 9, miss = 0;
        for (const t of mv ? TIMES : [0]) {
          D.set(state(key, t, br, i, j, f0, d));
          const g = D.solve();
          let r = g.next();
          while (!r.done) { yield; r = g.next(); }
          const n = !r.value ? 9 : r.value.set ? 2 : 1;
          if (n === 9) miss++;
          best = Math.min(best, n);
        }
        if (best === 1) one++; else if (best === 2) two++; else ng.push(`玉${i + 1}→客${j + 1}(${['そのまま', 'さかさ', '点々', '両方'][d]}${f0 ? '・はじめがさかさ' : ''}${br ? '・ひび割れ後' : ''})`);
        if (miss && best < 9) part++; // 止めた時刻によっては届かない注文(待ってから打てば届く)
      }
      sum.t++; sum.one += one; sum.two += two; sum.ng += ng.length;
      if (ng.length) sum.bad.push(key);
      row.textContent = `${key} ${ng.length ? 'NG' : 'OK'}  1打 ${one} / 2打 ${two}${part ? ` / 時刻しだい ${part}` : ''}${ng.length ? ` / 見つからない ${ng.length}: ${ng.join('、')}` : ''}`;
      row.style.color = ng.length ? '#ff9d8a' : two ? '#ffe6a6' : '#8ff0c0';
      head(`点検中 ${sum.t}/${keys.length}卓 ― 見つからない ${sum.ng}${sum.bad.length ? ` (${sum.bad.join(', ')})` : ''}`, sum.ng ? '#ff9d8a' : '');
    }
    const bs = !only.length || only.includes('boss');
    if (bs) yield* bosses(sum);
    const s = `${!bs ? 'ボスは調べていない / ' : sum.boss.length ? `きびしいボス ${sum.boss.join(', ')} / ` : 'ボスは8体とも合格 / '}${!sum.t ? '卓は調べていない' : `${sum.t}卓: 1打で届く ${sum.one} / 2打で届く ${sum.two} / 見つからない ${sum.ng}${sum.bad.length ? ` (${sum.bad.join(', ')})` : ' ― 調べた卓は全部、打数の中で解ける'}`}`;
    head(`点検おわり。${s}`, sum.ng || sum.boss.length ? '#ff9d8a' : '#8ff0c0');
    window.SKCHECK = sum;
    console.info('全卓の点検', s);
  }

  line('全部の卓の点検(開発用)。緑=1打で届く / 黄=2打いる注文がある / 赤=届く打ち方が見つからない');
  const g = run();
  (function tick() {
    const t0 = performance.now();
    try { while (performance.now() - t0 < 30) if (g.next().done) return; } catch (e) { head(`点検が止まった: ${e && e.message}`, '#ff9d8a'); return; }
    setTimeout(tick, 0);
  })();
})();
