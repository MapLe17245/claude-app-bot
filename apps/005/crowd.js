// しゃっくり茸の森：見物キノコ（PCなど横長の画面で、遊ぶ範囲の外の左右に並ぶ観客）
// game.js より先に読み込む。window.HicCrowd(g) で作る。
//   g.ctx / g.COLORS / g.roundRect と、g.get() が { OX, PW, W, groundY, state, clock } を返す
(function () {
  'use strict';

  var CHEERS = ['いいぞー!', 'わっ!', 'ナイス!', 'おみごと!', 'ヒュー♪', 'その調子!'];

  window.HicCrowd = function (g) {
    var ctx = g.ctx;
    var cheer = 0, scare = 0, say = null, side0 = 0;

    // kind: 'cheer'（ふつうの応援）/ 'big'（大はしゃぎ）/ 'scare'（ぎょっとする）
    function react(kind, text) {
      var v = g.get();
      if (v.OX < 100) return;
      if (kind === 'scare') { scare = 1.4; cheer = 0; }
      else { cheer = Math.max(cheer, kind === 'big' ? 1.2 : 0.6); }
      var t = text;
      if (!t && kind === 'cheer' && !say && Math.random() < 0.3) t = CHEERS[Math.floor(Math.random() * CHEERS.length)];
      if (!t) return;
      if (say && kind === 'cheer') return;
      side0 = 1 - side0;
      var life = kind === 'cheer' ? 1.1 : 1.6;
      say = { text: t, side: side0, t: life, life: life };
    }

    function update(dt) {
      if (cheer > 0) cheer = Math.max(0, cheer - dt);
      if (scare > 0) scare = Math.max(0, scare - dt);
      if (say) { say.t -= dt; if (say.t <= 0) say = null; }
    }

    function draw() {
      var v = g.get();
      var OX = v.OX, PW = v.PW, W = v.W, groundY = v.groundY, clock = v.clock;
      if (OX < 100) return;
      var roundRect = g.roundRect, COLORS = g.COLORS;
      // 大きめにして、遊ぶ範囲の近くに寄せる（奥の小さい子→手前の大きい子の順に描く）
      var s0 = Math.min(2.3, OX / 125);
      var SZ = [0.85, 1.25, 1], FX = [0.22, 0.5, 0.78];
      var cheerK = Math.min(1, cheer * 2.5), scareK = Math.min(1, scare * 2);
      var sad = v.state === 'over' && scareK < 0.05;
      // ヒック寸前のキノコがいると身を乗り出し、黄色の瞬間は息をのむ
      var tenseK = Math.max(0, Math.min(1, ((v.tense || 0) - 0.45) / 0.35));
      var holdK = v.now && cheerK < 0.05 && scareK < 0.05 ? 1 : 0;
      ctx.lineCap = 'round';
      for (var side = 0; side < 2; side++) {
        for (var j = 0; j < 3; j++) {
          var s = s0 * SZ[j], ph = side * 3 + j;
          var fx = side === 0 ? FX[j] : 1 - FX[j];
          var x = side === 0 ? OX * fx : OX + PW + (W - OX - PW) * fx;
          var hop = Math.abs(Math.sin(clock * 11 + ph * 1.7)) * 16 * s * cheerK;
          var jit = scareK > 0 ? (Math.random() - 0.5) * 3 * s * scareK : 0;
          var bob = Math.sin(clock * 2.2 + ph) * 1.5 * s * (1 - holdK);
          var stemH = 30 * s, cr = 22 * s, top = -stemH + bob;
          var dir = side === 0 ? 1 : -1;
          ctx.save();
          ctx.translate(x + jit, groundY + 2 - hop);
          ctx.rotate(dir * (0.06 + 0.12 * tenseK) + Math.sin(clock * 1.6 + ph) * 0.04 * (1 - tenseK));
          ctx.globalAlpha = 0.88;
          ctx.fillStyle = '#d9ccb0';
          roundRect(-7 * s, top, 14 * s, stemH - bob, 5 * s); ctx.fill();
          var col = COLORS[(ph + 1) % COLORS.length];
          ctx.fillStyle = col.cap;
          ctx.beginPath(); ctx.ellipse(0, top + 2 * s, cr, cr * 0.78, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(-cr * 0.4, top - cr * 0.38, 3.2 * s, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(cr * 0.38, top - cr * 0.25, 2.4 * s, 0, 7); ctx.fill();
          // 顔（遊ぶ範囲のほうを見る）
          var fy = top + 10 * s, ex = dir * (1.5 + tenseK) * s;
          // 見つめる先（ヒック寸前のキノコ）の高さに合わせて、黒目を上下に
          var gyK = Math.max(-1, Math.min(1, ((v.fy || groundY) - groundY + 60) / 200)) * tenseK;
          ctx.fillStyle = '#2a1a1a'; ctx.strokeStyle = '#2a1a1a'; ctx.lineWidth = Math.max(1.2, 1.3 * s);
          var e;
          if (holdK && !sad) {
            // 息をのむ顔：まんまるの目＋小さい「o」の口＋汗
            for (e = -1; e <= 1; e += 2) {
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + e * 3.6 * s, fy, 2.6 * s, 0, 7); ctx.fill();
              ctx.fillStyle = '#2a1a1a'; ctx.beginPath(); ctx.arc(ex + e * 3.6 * s + dir * 0.9 * s, fy + gyK * 1.1 * s, 1.3 * s, 0, 7); ctx.fill();
            }
            ctx.beginPath(); ctx.arc(ex, fy + 6.5 * s, 1.2 * s, 0, 7); ctx.stroke();
            ctx.fillStyle = 'rgba(160,220,255,0.9)';
            ctx.beginPath(); ctx.arc(-dir * cr * 0.55, fy - 1 * s + Math.abs(Math.sin(clock * 6 + ph)) * 2 * s, 1.6 * s, 0, 7); ctx.fill();
          } else if (scareK > 0.05) {
            for (e = -1; e <= 1; e += 2) {
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + e * 3.6 * s, fy, 2.8 * s, 0, 7); ctx.fill();
              ctx.fillStyle = '#2a1a1a'; ctx.beginPath(); ctx.arc(ex + e * 3.6 * s, fy, 1.1 * s, 0, 7); ctx.fill();
            }
            ctx.beginPath(); ctx.arc(ex, fy + 7 * s, 2 * s, 0, 7); ctx.stroke();
          } else if (cheerK > 0.05) {
            for (e = -1; e <= 1; e += 2) {
              ctx.beginPath(); ctx.arc(ex + e * 3.6 * s, fy + 1.2 * s, 2 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
            }
            ctx.fillStyle = '#7a2030';
            ctx.beginPath(); ctx.arc(ex, fy + 4.5 * s, 2.8 * s, 0, Math.PI); ctx.fill();
          } else if (sad) {
            for (e = -1; e <= 1; e += 2) {
              ctx.beginPath(); ctx.moveTo(ex + e * 3.6 * s - 1.8 * s, fy + 0.6 * s); ctx.lineTo(ex + e * 3.6 * s + 1.8 * s, fy + 0.6 * s); ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(ex, fy + 8 * s, 2.4 * s, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
          } else if ((clock + ph * 0.7) % 4 < 0.12) {
            for (e = -1; e <= 1; e += 2) {
              ctx.beginPath(); ctx.moveTo(ex + e * 3.6 * s - 1.6 * s, fy); ctx.lineTo(ex + e * 3.6 * s + 1.6 * s, fy); ctx.stroke();
            }
          } else {
            for (e = -1; e <= 1; e += 2) { ctx.beginPath(); ctx.arc(ex + e * 3.6 * s, fy + gyK * 0.8 * s, 1.5 * s, 0, 7); ctx.fill(); }
          }
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
      boards(v);
      // ふきだし
      if (say) {
        var sd = say.side, L = sd === 0 ? 0 : OX + PW, R = sd === 0 ? OX : W;
        var s1 = s0 * 1.25;
        var bx = (L + R) / 2;
        var byy = groundY - 30 * s1 - 22 * s1 - 16 * s1 - 30;
        var pk = Math.min(1, (say.life - say.t) / 0.12), a = Math.min(1, say.t / 0.25);
        var fs = Math.round(13 + 3 * s0);
        ctx.font = 'bold ' + fs + 'px sans-serif';
        var tw = Math.min(ctx.measureText(say.text).width, R - L - 36);
        var bw = tw + 20, bh = fs + 14;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(bx, byy); ctx.scale(0.6 + 0.4 * pk, 0.6 + 0.4 * pk);
        ctx.fillStyle = 'rgba(255,255,255,0.93)';
        roundRect(-bw / 2, -bh, bw, bh, 10); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6, -1); ctx.lineTo(6, -1); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3a2050'; ctx.textAlign = 'center';
        ctx.fillText(say.text, 0, -bh / 2 + fs * 0.36, tw);
        ctx.restore();
      }
    }

    // 左右の上の空きに、木の札（左：あそびかたの早見表／右：ベストとキー操作）
    function boards(v) {
      var OX = v.OX, PW = v.PW, W = v.W, H = v.H || 0, roundRect = g.roundRect;
      if (OX < 170 || !H) return;
      // PCでは札と文字を大きめに。札は見物キノコの少し上へ下げて、画面の上下のバランスをとる
      var bw = Math.min(270, OX * 0.84), fs = Math.max(13, Math.min(19, bw / 14));
      var lh = fs * 1.55, pad = fs * 0.9;
      // 見物キノコのふきだしにかからない高さまで
      var s1 = Math.min(2.3, OX / 125) * 1.25;
      var yMax = v.groundY - 68 * s1 - 30 - fs * 2.6;
      var bhL = pad * 2 + lh * 4.6;
      var y0 = Math.max(70, H * 0.2, Math.min(H * 0.34, yMax - bhL - 6));
      var top = v.state === 'title' ? 0.55 : 0.88;
      for (var side = 0; side < 2; side++) {
        var cx = side === 0 ? OX / 2 : OX + PW + (W - OX - PW) / 2;
        var bh = side === 0 ? pad * 2 + lh * 4.6 : pad * 2 + lh * 3.9;
        if (y0 + bh > yMax) return;
        var x = cx - bw / 2, y = y0;
        var sw = Math.sin(v.clock * 0.9 + side * 2) * 0.012;
        ctx.save();
        ctx.globalAlpha = top;
        ctx.translate(cx, y - 18); ctx.rotate(sw); ctx.translate(-cx, -(y - 18));
        // つるす紐
        ctx.strokeStyle = 'rgba(200,180,140,0.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + bw * 0.25, y); ctx.lineTo(cx, y - 18); ctx.lineTo(x + bw * 0.75, y); ctx.stroke();
        ctx.fillStyle = 'rgba(30,18,40,0.82)';
        roundRect(x, y, bw, bh, 12); ctx.fill();
        ctx.strokeStyle = 'rgba(190,160,110,0.75)'; ctx.lineWidth = 2;
        roundRect(x, y, bw, bh, 12); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var ty = y + pad + lh * 0.4, mw = bw - pad * 1.6;
        if (side === 0) {
          ctx.fillStyle = '#ffe14d'; ctx.font = 'bold ' + Math.round(fs * 1.1) + 'px sans-serif';
          ctx.fillText('あそびかた', cx, ty, mw);
          // 小さなゲージ：黄色でタップ
          ty += lh * 1.1;
          var gw = mw * 0.9, gh = fs * 0.9, gx = cx - gw / 2, gy = ty - gh / 2;
          ctx.fillStyle = 'rgba(255,255,255,0.12)'; roundRect(gx, gy, gw, gh, gh / 2); ctx.fill();
          ctx.fillStyle = '#7ad8ff'; ctx.fillRect(gx + gw * 0.5, gy, gw * 0.17, gh);
          var yk = 0.55 + 0.45 * Math.abs(Math.sin(v.clock * 3));
          ctx.fillStyle = 'rgba(255,225,77,' + yk.toFixed(2) + ')'; roundRect(gx + gw * 0.67, gy, gw * 0.33, gh, gh / 2); ctx.fill();
          ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; roundRect(gx + gw * 0.67, gy, gw * 0.33, gh, gh / 2); ctx.stroke();
          ctx.fillStyle = '#3a2050'; ctx.font = 'bold ' + Math.round(fs * 0.75) + 'px sans-serif';
          ctx.fillText('ここ', gx + gw * 0.835, ty + 1);
          ctx.font = 'bold ' + Math.round(fs) + 'px sans-serif';
          ty += lh * 1.1; ctx.fillStyle = '#fff';
          ctx.fillText('黄色で その列をタップ', cx, ty, mw);
          ty += lh; ctx.fillStyle = '#ffb3c1';
          ctx.fillText('早すぎ・空振りは のびる', cx, ty, mw);
          ty += lh; ctx.fillStyle = '#d8c8ff';
          ctx.fillText('3本破裂で おわり', cx, ty, mw);
        } else {
          ctx.fillStyle = '#ffe14d'; ctx.font = 'bold ' + Math.round(fs * 1.1) + 'px sans-serif';
          ctx.fillText('ベスト', cx, ty, mw);
          ty += lh * 1.05;
          var b = Math.max(v.best || 0, v.state === 'play' ? v.score || 0 : 0);
          ctx.fillStyle = (v.state === 'play' && v.best > 0 && v.score > v.best) ? '#ffe14d' : '#fff';
          ctx.font = 'bold ' + Math.round(fs * (b > 0 ? 1.5 : 1.15)) + 'px sans-serif';
          ctx.fillText(b > 0 ? String(b) : 'まだなし', cx, ty, mw);
          ty += lh * 1.2; ctx.fillStyle = '#bfe0ff'; ctx.font = 'bold ' + Math.round(fs) + 'px sans-serif';
          ctx.fillText('キー：1〜5 / A S D F G', cx, ty, mw);
          ty += lh; ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillText('P 一時停止　M 音', cx, ty, mw);
        }
        ctx.restore();
      }
      ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    }

    return { react: react, update: update, draw: draw };
  };
})();
