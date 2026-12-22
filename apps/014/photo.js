// ---------- 画像でほぞん（分割の第11歩：window.WPHOTO） ----------
// 誕生カードの「📷 画像でほぞん」：巻いた形 → うまれた恐竜 を1枚のカード画像にして、長おし／ダウンロードでほぞん。
// egg.js などと同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.T … その時点の時間を読む（getter）
// 本体からは PHOTO.saveImg(dn) で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WPHOTO(A) が1回だけ呼ばれる。
window.WPHOTO=function(A){
'use strict';
const {$,toast,noise,tone,pop,hash,drawBody,drawDino,stripesOf,patName,lenOf,SPECIES,SPI,VOICE,TAU}=A;
const rr=(g,x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)};
function saveImg(dn){
 try{
  const Wc=720,Hc=900,c=document.createElement('canvas');c.width=Wc;c.height=Hc;const g=c.getContext('2d');
  const s=SPECIES[SPI[dn.sp]];
  const bg=g.createLinearGradient(0,0,0,Hc);bg.addColorStop(0,'#2b1540');bg.addColorStop(1,'#6a2c5e');g.fillStyle=bg;g.fillRect(0,0,Wc,Hc);
  for(let i=0;i<60;i++){g.fillStyle='rgba(255,255,255,'+(.15+hash(i,2)*.4)+')';g.beginPath();g.arc(hash(i,5)*Wc,hash(i,6)*Hc*.6,1+hash(i,7)*2.5,0,TAU);g.fill()}
  for(let i=0;i<5;i++){const x=Wc*(i+.5)/5,y=40;const gr=g.createRadialGradient(x,y,0,x,y,60);gr.addColorStop(0,'rgba(255,200,120,.45)');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(x-60,y-60,120,120);g.fillStyle='#ff9a6a';g.beginPath();g.ellipse(x,y,12,16,0,0,TAU);g.fill()}
  // 恐竜のうしろの明かり（主役がうかび上がるように）
  {const cx=Wc/2+60,cy=470,gr=g.createRadialGradient(cx,cy,0,cx,cy,280);gr.addColorStop(0,'rgba(255,190,235,.32)');gr.addColorStop(1,'rgba(255,190,235,0)');g.fillStyle=gr;g.fillRect(cx-280,cy-280,560,560)}
  // 枠
  g.strokeStyle='rgba(255,220,240,.7)';g.lineWidth=6;rr(g,18,18,Wc-36,Hc-36,30);g.stroke();
  // レア度で枠の角に★（★4以上は金色に光る）
  if(s&&s.r>=4){g.fillStyle='#ffe79a';g.font='bold 34px sans-serif';g.textAlign='center';[[44,56],[Wc-44,56],[44,Hc-30],[Wc-44,Hc-30]].forEach(([x,y])=>g.fillText('★',x,y))}
  g.textAlign='center';g.fillStyle='#ffe79a';g.font='bold 30px sans-serif';g.fillText('わたあめ恐竜工房',Wc/2,110);
  // 巻いた形（左上の小窓）→ 恐竜
  g.fillStyle='rgba(20,8,30,.55)';rr(g,40,140,200,210,20);g.fill();
  g.fillStyle='#d9b07a';g.fillRect(137,240,6,100);drawBody(g,dn.p,140,235,80,0);
  g.fillStyle='#fff';g.font='bold 20px sans-serif';g.fillText('巻いた形',140,170);
  {const st=dn.st||stripesOf(dn.p);if(st>=2){g.fillStyle='#ffd0ec';g.font='bold 18px sans-serif';g.fillText('🍥 '+patName(st),140,380)}}
  g.fillStyle='#ffe79a';g.font='bold 54px sans-serif';g.fillText('➜',290,260);
  // しっぽの先・頭・王冠まで枠の中に入る大きさと位置（横に長い子・背の高い子が枠からはみ出さないように）
  let S=190*(dn.zm||1),dx=Wc/2+60;const gy=640;
  try{const D=window.WDINO,fit=s=>{const b=D.fitBox(dn,580,460,s);if(b.S>0&&isFinite(b.x)){S=b.S;dx=100+b.x}};fit(S);
   // 大きい子の頭や背びれが、左上の「巻いた形」の小窓と矢印にかぶるときは、かぶらない大きさまで少しずつ小さく
   const hit=()=>{const cy=gy-D.footLine(dn,S),r=dn.p.r,n=r.length;for(let i=0;i<n;i++){const a=i/n*TAU,q=(r[i]*1.07+.17)*S;if(dx+Math.cos(a)*q<325&&cy+Math.sin(a)*q<355)return true}return false};
   for(let k=0;k<14&&S>140&&hit();k++)fit(S*.95)}catch(e){}
  // 影は、恐竜の中心ではなく2本の足のまん中に
  let fx=dx;try{const l=window.WDINO.legXs(dn.p,dn.f,S,S*.17);const m=(l[0]+l[1])/2;if(isFinite(m))fx=dx+m}catch(e){}
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(fx,gy,S*Math.max(.45,Math.min(.85,(dn.f.wid||.7)*1.1)),S*.1,0,0,TAU);g.fill();
  drawDino(g,dn,dx,gy-dn.f.footY*S,S,{t:A.T,stand:1});
  if(dn.shiny)for(let i=0;i<18;i++){const a=hash(i,3)*TAU,r=S*(.9+hash(i,4)*.6);g.fillStyle='#fff3a0';g.font=(18+hash(i,8)*18|0)+'px sans-serif';g.fillText('✦',dx+Math.cos(a)*r,gy-S*.6+Math.sin(a)*r*.8)}
  // 名前など
  g.fillStyle='rgba(255,250,253,.95)';rr(g,60,690,Wc-120,170,24);g.fill();
  g.fillStyle='#a0508a';g.font='bold 24px sans-serif';g.fillText((s?s.n:'')+'  '+(s?'★'.repeat(s.r):'')+(dn.shiny?'  ✨キラキラ':''),Wc/2,730,Wc-160);
  g.fillStyle='#4a1d4a';g.font='bold 44px sans-serif';g.fillText(dn.name||'',Wc/2,786,Wc-160);
  g.fillStyle='#7a4a70';g.font='22px sans-serif';const d=new Date();
  g.fillText('全長 '+(dn.len||lenOf(dn.f,0))+'cm ・ なき声「'+(VOICE[dn.sp]||'ガオッ')+'」',Wc/2,826);
  g.font='16px sans-serif';g.fillText(d.getFullYear()+'.'+(d.getMonth()+1)+'.'+d.getDate()+' うまれ'+(dn.no?' ・ 工房うまれ 第'+dn.no+'号':''),Wc/2,850);
  const url=c.toDataURL('image/png');
  let v=$('imgView');
  if(!v){v=document.createElement('div');v.id='imgView';v.className='scr';v.style.cssText='pointer-events:auto;background:rgba(20,8,30,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;z-index:8;padding:12px';document.body.appendChild(v);
   v.addEventListener('pointerdown',e=>e.stopPropagation())}
  v.innerHTML='<img alt="恐竜の画像" style="max-width:92%;max-height:68%;border-radius:16px;box-shadow:0 0 24px rgba(255,170,220,.6);-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto;animation:ivIn .35s ease-out"><div style="font-size:14px;text-align:center;line-height:1.5">スマホは画像を<b style="color:#ffe79a">長おし</b>でほぞん</div><div class="row" style="width:88%;max-width:360px"><button id="ivDl">💾 ダウンロード</button><button id="ivX">とじる</button></div>';
  v.querySelector('img').src=url;v.classList.remove('hide');
  $('ivX').onclick=e=>{e.stopPropagation();v.classList.add('hide');pop(.9)};
  $('ivDl').onclick=e=>{e.stopPropagation();try{const a=document.createElement('a');a.href=url;a.download='wataame-dino.png';document.body.appendChild(a);a.click();a.remove()}catch(_){toast('長おしでほぞんしてね')}};
  // カシャッ（シャッター音）
  noise(.12,5000,2000,.3);tone(1800,.05,'square',.06);
 }catch(e){toast('画像を作れなかったみたい…')}
}
return {saveImg};
};
