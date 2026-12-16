// ===== カビ拓：最後の棚をハンコのような小さな絵にして結果画面に出す（index.html から分割） =====
// 使い方：KabiPrint.draw(写し取った盤面, {covNew, prevCov, bestCov, tone})
(function(){
'use strict';
function hash(i){return (((i+1)*2654435761)>>>0)/4294967296;}
let tokN=0;
function draw(P,o){
  o=o||{};
  const box=document.getElementById('printBox'),c=document.getElementById('overPrint'),cap=document.getElementById('printCap');
  if(!box||!c||!P){if(box)box.classList.add('hidden');return;}
  try{
    const S=Math.max(3,Math.min(Math.floor(120/P.cols),Math.floor(150/P.rows),12));
    const w=P.cols*S,h=P.rows*S,dp=Math.min(2,window.devicePixelRatio||1);
    c.width=w*dp;c.height=h*dp;c.style.width=w+'px';c.style.height=h+'px';
    const g=c.getContext('2d');g.setTransform(dp,0,0,dp,0,0);
    const ord=P.ord&&P.ord.length?P.ord:[];
    const paint=n=>{ // n：何マス目まで描くか（伸びた順）
      g.fillStyle=P.wall;g.fillRect(0,0,w,h);
      for(let i=0;i<P.tile.length;i++){if(P.tile[i])continue;const x=i%P.cols,y=(i/P.cols)|0;g.fillStyle=P.bg||'#eef4f5';g.fillRect(x*S,y*S,S,S);}
      {const x=P.exitI%P.cols,y=(P.exitI/P.cols)|0;g.fillStyle=P.exitOpen?'#5fe07a':'#c9a96a';g.fillRect(x*S,y*S,S,S);} // 出口：開いていたら緑
      const on=new Uint8Array(P.mold.length);for(let k=0;k<n&&k<ord.length;k++)on[ord[k]]=1;
      const M=(x,y)=>x>=0&&y>=0&&x<P.cols&&y<P.rows&&on[y*P.cols+x];
      g.fillStyle=P.body;
      for(let i=0;i<on.length;i++){if(!on[i])continue;const x=i%P.cols,y=(i/P.cols)|0,m=S*0.5;
        g.beginPath();g.arc(x*S+m,y*S+m,S*0.46,0,Math.PI*2);g.fill();
        if(M(x+1,y))g.fillRect(x*S+m,y*S+S*0.2,S,S*0.6);
        if(M(x,y+1))g.fillRect(x*S+S*0.2,y*S+m,S*0.6,S);}
      g.fillStyle=P.hi;
      for(let i=0;i<on.length;i++){if(!on[i])continue;const x=i%P.cols,y=(i/P.cols)|0;
        if(hash(i)<0.45){g.beginPath();g.arc(x*S+S*(0.3+hash(i+7)*0.4),y*S+S*(0.3+hash(i+3)*0.4),S*0.16,0,Math.PI*2);g.fill();}}
      if(n>0&&n<ord.length){const i=ord[n-1],x=i%P.cols,y=(i/P.cols)|0;g.fillStyle='rgba(255,255,200,.95)';g.beginPath();g.arc(x*S+S/2,y*S+S/2,S*0.36,0,Math.PI*2);g.fill();} // 伸びている先端
      if(n>=ord.length){
        for(let i=0;i<P.frozen.length;i++){if(P.frozen[i]>0&&!P.tile[i]){const x=i%P.cols,y=(i/P.cols)|0;g.fillStyle='rgba(110,190,245,.95)';g.fillRect(x*S+1,y*S+1,S-2,S-2);}} // 凍ったマス
      }
      for(const i of P.foods){const x=i%P.cols,y=(i/P.cols)|0;g.fillStyle='#ff7a4a';g.beginPath();g.arc(x*S+S/2,y*S+S/2,S*0.34,0,Math.PI*2);g.fill();} // 食べ残し
      g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);
    };
    const play=delay=>{ // タイムラプス：広がった順に描き直す（タップでもう一度）
      const tok=++tokN,t0=performance.now()+(delay||0),DUR=Math.min(2200,600+ord.length*18);let lastN=-1;
      const stepP=now=>{
        if(tok!==tokN)return;
        const k=Math.max(0,Math.min(1,(now-t0)/DUR)),n=Math.round(ord.length*k*(2-k));
        if(n!==lastN){lastN=n;try{paint(n);}catch(e){}}
        if(k<1)requestAnimationFrame(stepP);
      };
      paint(0);requestAnimationFrame(stepP);
      setTimeout(()=>{if(tok===tokN)try{paint(ord.length);}catch(e){}},DUR+(delay||0)+500); // 念のため完成形を出す
    };
    c.onclick=e=>{e.stopPropagation();const ov=document.getElementById('over');if(ov&&!ov.classList.contains('hidden')){play(0);try{if(o.tone)o.tone(660,0.06,'sine',0.04,1.6);}catch(er){}}};
    play(450); // 札が出てくる動きが終わってから伸び始める
    const cv2=P.cov;
    const word=cv2>=70?'ほぼカビの棚':cv2>=50?'半分以上カビ色':cv2>=30?'しっかり根づいた':cv2>=15?'じわじわ侵食中':'まだ様子見…';
    cap.innerHTML='<div class="pcT">🦠 カビ拓（'+P.lv+'段目）</div>'+
      '<div class="pcN">棚の<b>'+cv2+'%</b>を占領</div>'+
      '<div class="pcW">「'+word+'」</div>'+
      (o.covNew?'<div class="pcB">🏆 占領率 自己ベスト！'+(o.prevCov>0?'（前回'+o.prevCov+'%）':'')+'</div>':'<div class="pcS">自己ベスト '+(o.bestCov||0)+'%</div>')+
      (ord.length>1?'<div class="pcS">▶ 絵をタップで増殖を再生</div>':'');
    box.classList.remove('hidden');
  }catch(e){box.classList.add('hidden');}
}
window.KabiPrint={draw};
})();
