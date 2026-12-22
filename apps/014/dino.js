// わたあめ恐竜工房：形データと恐竜の描画（画面の状態を持たない処理だけ）
// data.js のあと・index.html の本体より先に読みこみ、window.WDINO で渡す
(function(){
'use strict';
const TAU=Math.PI*2, N=64;
const FL=window.WD.FL;
const NFL=FL.length;

// ---------- 光の粒の絵（味ごとに1枚作って使い回す） ----------
function mkSprite(c,a){const s=document.createElement('canvas');s.width=s.height=64;const g=s.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);const cs=c.join(',');gr.addColorStop(0,'rgba('+cs+','+a+')');gr.addColorStop(.45,'rgba('+cs+','+(a*.6)+')');gr.addColorStop(1,'rgba('+cs+',0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return s}
const SP=FL.map(f=>mkSprite(f.c,.9));
const SPW=mkSprite([255,255,255],.7);
// ツヤの粒：その向きの味の色を明るくした色（白や別の色がまざって見えないように）
const SPL=FL.map(f=>mkSprite(f.c.map(v=>Math.round(v+(255-v)*.6)),.75));
const rgb=(c,k)=>'rgb('+Math.round(c[0]*k)+','+Math.round(c[1]*k)+','+Math.round(c[2]*k)+')';

// ---------- 形データ ----------
function newProf(){const r=new Array(N).fill(.06);const cnt=[];for(let i=0;i<N;i++)cnt.push(new Array(NFL).fill(0));return {r,cnt,c:new Array(N).fill(5),L:Array.from({length:N},()=>[])}}
// 層（巻いた順の色の帯）：L[i]=[[外側の半径,味],...] 内側から順。なければ c[i] の1色
function colAt(p,i,r){const b=p.L&&p.L[i];if(b&&b.length){for(let j=0;j<b.length;j++)if(r<=b[j][0])return b[j][1];return b[b.length-1][1]}return p.c[i]}
function stripesOf(p){if(!p.L)return 1;const ls=p.L.map(b=>b.length).sort((a,b)=>b-a);return Math.max(1,ls[Math.floor(N/8)]||1)}
const PATN=['','ぷれーん','ふたいろ','しましま','マーブル','ミルフィーユ'];const patName=s=>PATN[Math.min(5,s)];
function updCol(p){for(let i=0;i<N;i++){let b=-1,bi=5;const k=p.cnt[i];for(let f=0;f<NFL;f++)if(k[f]>b&&k[f]>0.001){b=k[f];bi=f}p.c[i]=bi}}
// 巻いていない向き（ざらめ色の白）を、となりの味の色でうめる（ふ化した恐竜が白く欠けて見えないように）
function fillBlank(p,dom){const c=p.c.slice();if(c.every(v=>v===5))return;
 for(let i=0;i<N;i++){if(c[i]!==5||(p.L&&p.L[i]&&p.L[i].length))continue;let best=dom!==5?dom:5;
  for(let d=1;d<N/2;d++){const a=c[(i+d)%N],b=c[(i-d+N)%N];if(a!==5){best=a;break}if(b!==5){best=b;break}}p.c[i]=best}}
function hash(i,k){const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)}
function drawBody(g,p,x,y,S,shake){
 const lay=!!p.L&&p.L.some(b=>b.length);
 for(const k of (lay?[0.2,0.42,0.63,0.82,1.0]:[0.25,0.55,0.82,1.0])){
  for(let i=0;i<N;i++){
   const a=i/N*TAU, rr=p.r[i];
   const j1=(hash(i,k*10)-.5)*.06, j2=(hash(i,k*20)-.5)*.06;
   const px=x+(Math.cos(a)*rr*k+j1)*S+(shake?(Math.random()-.5)*shake:0), py=y+(Math.sin(a)*rr*k+j2)*S;
   const sz=S*(0.13+0.28*rr)*(1.25-k*0.45)*(lay?.92:1);
   // マーブル：帯の境目を角度でうねらせ、少しだけまだらに
   const lr=rr*k*(1+.17*Math.sin(a*3+k*7)+.08*Math.sin(a*8-k*5)+(hash(i,k*31)-.5)*.12);
   g.drawImage(SP[lay?colAt(p,i,lr):p.c[i]],px-sz/2,py-sz/2,sz,sz);
  }
 }
 // ツヤの白い粒：あまり巻いていない向きでは中心に重なって白い塊に見えるので出さない
 // 長くのびた向きでは粒が一列に重なって白いにじみに見えるので、光の当たる左上側だけ・間をあけて・最大6粒まで
 {const sz=S*.1,pl=[];const ga0=g.globalAlpha;g.globalAlpha=ga0*.8;
  for(let i=0;i<N&&pl.length<6;i+=2){if(p.r[i]<.3)continue;const a=i/N*TAU,d=a*180/Math.PI;if(d<150||d>320)continue;const rr=p.r[i]*.72;
   const gx=x+Math.cos(a-.3)*rr*S,gy=y+Math.sin(a-.3)*rr*S-S*.03;if(pl.some(q=>(q[0]-gx)**2+(q[1]-gy)**2<(sz*2.2)**2))continue;pl.push([gx,gy]);g.drawImage(SPL[lay?colAt(p,i,rr):p.c[i]]||SPW,gx-sz/2,gy-sz/2,sz,sz)}
  g.globalAlpha=ga0}
}
const CS=50,CC=170;
// 体のふちのうすいもや（やわらかい粒のすそ）を消して、輪郭をくっきりさせる（ピンクのにじみ・白っぽい塊に見えないように）
// すそ→不透明の切りかわりを細い幅にする（幅が広いと、ふ化・カードで大きく映したとき、ふちが数十pxのもやになる）
// 細かい絵（k>1）ほど切りかわりを細くして、画面上のふちの幅をそろえる
// 粒のふちのデコボコがそのまま線になって「ギザギザ」に見えないよう、しきい値の前に透明度だけを軽くならす（箱ぼかし2回）
// 箱ぼかし（横・縦を2回ずつ）。A をそのまま書きかえて返す。tmp は使い回しの作業用
function blurCh(A,tmp,w,h,r){
 const pass=(src,dst,horiz)=>{const L=horiz?w:h,M=horiz?h:w,st=horiz?1:w,ln=horiz?w:1,dv=2*r+1;
  for(let m=0;m<M;m++){const b=m*ln;let s=0;for(let t=-r;t<=r;t++)s+=src[b+Math.max(0,Math.min(L-1,t))*st];
   for(let t=0;t<L;t++){dst[b+t*st]=s/dv;s+=src[b+Math.min(L-1,t+r+1)*st]-src[b+Math.max(0,t-r)*st]}}};
 pass(A,tmp,true);pass(tmp,A,false);pass(A,tmp,true);pass(tmp,A,false);return A}
// 以前は「元の粒がうすい所（a0<.05）は消す」としていたため、ふちが粒のデコボコどおりの段々（ギザギザ）になっていた。
// いまは、ならした透明度だけでふちを決め、元の色がうすい所は「まわりの色の平均」でうめる（黒いふちも出ない）。
function crispen(c,k){k=k||1;const lo=.3,wd=.2/Math.max(1,k*.8);try{const g=c.getContext('2d'),w=c.width,h=c.height,im=g.getImageData(0,0,w,h),d=im.data;
 const n=w*h,r=Math.max(1,Math.round(2.1*k)),SA=new Float32Array(n),SR=new Float32Array(n),SG=new Float32Array(n),SB=new Float32Array(n),tmp=new Float32Array(n);
 for(let j=0,i=0;j<n;j++,i+=4){const a=d[i+3];SA[j]=a;if(a){SR[j]=d[i]*a;SG[j]=d[i+1]*a;SB[j]=d[i+2]*a}}
 blurCh(SA,tmp,w,h,r);blurCh(SR,tmp,w,h,r);blurCh(SG,tmp,w,h,r);blurCh(SB,tmp,w,h,r);
 for(let j=0,i=0;j<n;j++,i+=4){const a=SA[j]/255;if(a<lo){d[i+3]=0;continue}
  const a0=d[i+3]/255,t=Math.min(1,a0*2.5);
  if(t<1&&SA[j]>0){const q=1/SA[j];d[i]=Math.round(d[i]*t+SR[j]*q*(1-t));d[i+1]=Math.round(d[i+1]*t+SG[j]*q*(1-t));d[i+2]=Math.round(d[i+2]*t+SB[j]*q*(1-t))}
  d[i+3]=Math.min(255,Math.round((a-lo)/wd*255))}
 g.putImageData(im,0,0)}catch(e){}return c}
// 体のまわりに、こい色の細いふちどり（うまれた恐竜は「わたあめのもや」ではなく「生きもの」の輪郭に見えるように）
function outline(c,k){try{const sz=c.width,o=document.createElement('canvas');o.width=o.height=sz;const g=o.getContext('2d'),w=Math.max(1.1,1.45*k);
 // 12方向・小数のずらしで、ふちどりの線もなめらかに（8方向の整数ずらしだと角ばった段がつく）
 for(let i=0;i<12;i++){const a=i/12*TAU;g.drawImage(c,Math.cos(a)*w,Math.sin(a)*w)}
 // ふちどりは一色の紫ではなく、その場所の味の色をこくした色（ピンクの子はこいピンク）。背中やすそが紫の影に沈んで見えないように
 // （以前の rgba(48,12,56,.58) は紫が強く、ピンクの子のふちが「暗い紫の影」に見えた → 色みをほぼ変えずに明るさだけ落とす）
 g.globalCompositeOperation='source-atop';g.fillStyle='rgba(40,0,12,.22)';g.fillRect(0,0,sz,sz);g.globalCompositeOperation='source-over';
 // 体を3回重ねて、半透明の所（細い足もとや背中のすそ）をほぼ不透明に（下のこいふちどりが透けて「暗い紫の影」に見えないように）
 g.drawImage(c,0,0);g.drawImage(c,0,0);g.drawImage(c,0,0);
 // 仕上げ：半透明のすそを「消す」か「不透明」かに分ける。体の絵のまわりに残ったうすい暗いもやが、
 // 体の後ろに描く足・しっぽ・トゲの上にかぶって「暗い紫の影」に見えていた（ふ化直後に足だけ沈んで見えた原因）
 try{const im=g.getImageData(0,0,sz,sz),d=im.data,lo=110,hi=200;
  for(let i=3;i<d.length;i+=4){const a=d[i];if(a>=hi){d[i]=255}else if(a<=lo){d[i]=0}else d[i]=Math.round((a-lo)/(hi-lo)*255)}
  g.putImageData(im,0,0)}catch(e){}
 return o}catch(e){return c}}
// k：絵の細かさ（ふ化・カードで大きく映す子は2〜3倍の細かさで作り、引きのばしてぼやけないように）。表示の大きさは k によらず同じ
// 大きく映す子（ふ化・カード）用の体の絵。低い細かさの絵をそのまま引きのばすと、ふちの段々がギザギザに見えるので、
// 「なめらかにぼかした透明度」と「色」を別々に画面の大きさまで拡大してから、拡大後の細かさでふちを切り出す。
// 出来あがりは中まで不透明（_hi=1）。体の下のふち（_bot）もここで一緒に測っておく（visBot が読む）
function hiBody(p,k0){
 const k=Math.min(3,k0),sz=Math.round(CC*k),hz=Math.min(1100,Math.max(sz,Math.round(CC*k0*1.3)));
 const mk=(n,rd)=>{const c=document.createElement('canvas');c.width=c.height=n;let g=null;if(rd)try{g=c.getContext('2d',{willReadFrequently:true})}catch(e){}g=g||c.getContext('2d');g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high'}catch(e){}return [c,g]};
 const [c,g]=mk(sz,1);drawBody(g,p,sz/2,sz/2,CS*sz/CC,0);
 const im=g.getImageData(0,0,sz,sz),d=im.data,n=sz*sz,r=Math.max(1,Math.round(2.1*k));
 const SA=new Float32Array(n),SR=new Float32Array(n),SG=new Float32Array(n),SB=new Float32Array(n),tmp=new Float32Array(n);
 for(let j=0,i=0;j<n;j++,i+=4){const a=d[i+3];SA[j]=a;if(a){SR[j]=d[i]*a;SG[j]=d[i+1]*a;SB[j]=d[i+2]*a}}
 blurCh(SA,tmp,sz,sz,r);blurCh(SR,tmp,sz,sz,r);blurCh(SG,tmp,sz,sz,r);blurCh(SB,tmp,sz,sz,r);
 // 色の絵：ふちの少し外まで、まわりの色でうめて不透明にする
 const ma=g.createImageData(sz,sz),m=ma.data;
 for(let j=0,i=0;j<n;j++,i+=4){const s=SA[j];m[i+3]=Math.min(255,Math.round(s));if(s<2){d[i+3]=0;continue}
  const t=Math.min(1,d[i+3]/255*2.5);
  if(t<1){const q=1/s;d[i]=Math.round(d[i]*t+SR[j]*q*(1-t));d[i+1]=Math.round(d[i+1]*t+SG[j]*q*(1-t));d[i+2]=Math.round(d[i+2]*t+SB[j]*q*(1-t))}
  d[i+3]=255}
 g.putImageData(im,0,0);
 const [ac,ag]=mk(sz,1);ag.putImageData(ma,0,0);
 // ふちの型：なめらかな透明度を拡大してから、細い幅で切り出す
 const [M,mg]=mk(hz,1);mg.drawImage(ac,0,0,hz,hz);
 const mi=mg.getImageData(0,0,hz,hz),D=mi.data,bot=new Int16Array(hz).fill(-1),lo=.3,wd=.045;
 for(let y=0,i=3;y<hz;y++)for(let x=0;x<hz;x++,i+=4){const v=(D[i]/255-lo)/wd,a=v<=0?0:v>=1?255:Math.round(v*255);D[i]=a;if(a>140)bot[x]=y}
 mg.putImageData(mi,0,0);
 const [B,bg]=mk(hz);bg.drawImage(c,0,0,hz,hz);bg.globalCompositeOperation='destination-in';bg.drawImage(M,0,0);
 // ふちどり：味の色を少しこくした細い線
 const [o,og]=mk(hz),w=Math.max(1.2,.95*k*hz/sz);
 for(let i=0;i<16;i++){const a=i/16*TAU;og.drawImage(B,Math.cos(a)*w,Math.sin(a)*w)}
 og.globalCompositeOperation='source-atop';og.fillStyle='rgba(50,0,20,.27)';og.fillRect(0,0,hz,hz);og.globalCompositeOperation='source-over';
 og.drawImage(B,0,0);belly(o,B,p);shade(o,p);
 const bw=Math.round(w);for(let x=0;x<hz;x++)if(bot[x]>=0)bot[x]=Math.min(hz-1,bot[x]+bw);
 // 向きごとの「本当に見えているふち」までの半径（恐竜の大きさを1とした長さ）。腕の付け根・ふ化のひびの入り口に使う
 const edge=new Float32Array(N);for(let i=0;i<N;i++){const a=i/N*TAU,ca=Math.cos(a),sa=Math.sin(a);let q=hz/2-2;
  for(;q>0;q--){const px=Math.round(hz/2+ca*q),py=Math.round(hz/2+sa*q);if(D[(py*hz+px)*4+3]>140)break}
  edge[i]=(Math.max(0,q)+w)/hz*CC/CS}
 o._edge=edge;o._bot=bot;o._hi=1;return o}
function cacheBody(p,k){if(k>1.2)try{return hiBody(p,k)}catch(e){}k=Math.max(1,Math.min(3,k||1));const sz=Math.round(CC*k);const c=document.createElement('canvas');c.width=c.height=sz;let g=null;try{g=c.getContext('2d',{willReadFrequently:true})}catch(e){}if(!g)g=c.getContext('2d');drawBody(g,p,sz/2,sz/2,CS*sz/CC,0);const b=crispen(c,k),o=outline(b,k);return shade(o===b?o:belly(o,b,p),p)}
// おなかの色：のどからおなかの下まで、体のふちにそった明るいクリーム色の帯（体の形を左上へずらして引いた残り＝前と下がわ）。
// 体の形そのものから作るので、どんな形の子でも体からはみ出さず、しみのような形にもならない。B＝ふちどり前の体の絵（o と同じ大きさ）
function belly(o,B,p){try{const sz=o.width;let m=0;for(const v of p.r)m+=v;m=Math.max(.12,m/N)*CS*sz/CC;
 // 帯の内がわは、ずらす量を変えた5枚をうすく重ねてぼかす（1枚だけだと境目がくっきりして、ななめの子で「たすき」に見えた）
 const n=Math.min(sz,420),u=n/sz,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),q=o.getContext('2d');
 q.save();q.globalCompositeOperation='source-atop';q.globalAlpha=.1;
 for(const k of [.55,.8,1.05,1.3,1.55]){g.globalCompositeOperation='source-over';g.clearRect(0,0,n,n);g.drawImage(B,0,0,n,n);
  g.globalCompositeOperation='source-in';g.fillStyle='rgb(255,249,234)';g.fillRect(0,0,n,n);
  g.globalCompositeOperation='destination-out';g.drawImage(B,-m*.22*k*u,-m*.36*k*u,n,n);
  q.drawImage(c,0,0,sz,sz)}
 q.restore()}catch(e){}return o}
// 体の立体感：左上からの光（ふんわり明るく）と、おなかの下のかげ（のっぺり見えないように）。体の上だけに重ねる
function shade(c,p){try{const sz=c.width,g=c.getContext('2d'),s=CS*sz/CC;let m=0;for(const v of p.r)m+=v;m=Math.max(.12,m/N)*s;
 g.save();g.globalCompositeOperation='source-atop';
 const lg=g.createRadialGradient(sz/2-m*.35,sz/2-m*.45,0,sz/2-m*.35,sz/2-m*.45,m*1.1);lg.addColorStop(0,'rgba(255,255,255,.3)');lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.fillRect(0,0,sz,sz);
 // 下がわのかげは黒っぽい紫ではなく、下がわの味の色をこくした色（黒を重ねると、クリーム色のおなかと混ざって灰色に濁って見えた）
 const q=[0,0,0];let nq=0;for(let i=9;i<=23;i++){const k=limbCI(p,null,i);if(k===5)continue;nq++;for(let j=0;j<3;j++)q[j]+=FL[k].c[j]}
 const dt=deep(nq?q.map(v=>v/nq):[255,190,215],.86),dg=g.createLinearGradient(0,sz/2+m*.2,0,sz/2+m*1.2);dg.addColorStop(0,'rgba('+dt+',0)');dg.addColorStop(1,'rgba('+dt+',.38)');g.fillStyle=dg;g.fillRect(0,0,sz,sz);
 g.restore()}catch(e){}return c}
// 味の色を「あざやかなまま」こくする（黒を混ぜるのではなく、うすい成分ほど下げる）。deep はかげの色、footC は足の色
function deep(c,k){return c.map(v=>Math.round(v*v/255*k)).join(',')}
function footC(c){return c.map(v=>Math.round(v*(.55+.45*v/255)))}
// 恐竜の見た目の大きさ（しっぽ・手・背びれ・王冠・足先まで）を大きさ1で見つもり、w×h の枠に下をそろえて左右まん中に収める。
// 返り値：S＝大きさ（smax まで）、x・y＝恐竜の中心、l・r・u・d＝中心から左・右・上・足先までの長さ（大きさ1のとき）
function fitBox(dn,w,h,smax){const p=dn.p,f=dn.f,sp=dn.sp;let l=.1,r=.1,u=.1;
 for(let i=0;i<N;i++){const a=i/N*TAU,q=p.r[i]*1.07+.03,x=Math.cos(a)*q,y=Math.sin(a)*q;if(x>r)r=x;if(-x>l)l=-x;if(-y>u)u=-y}
 const ti=tailPos(p,f),tr=visR(p,Math.round(ti)%N)[0]*1.07+.03,hy=-Math.sin(f.headI/N*TAU)*p.r[f.headI]*.68;
 l=Math.max(l,-Math.cos(ti/N*TAU)*tr+Math.min(.4+tr*.16,.06+Math.max(tr,f.mean))+(sp==='shippo'?.2:sp==='king'?.15:0));r+=.18;u+=.08;
 if(sp==='pata'){const v=(f.wid||.5)*.6+.6;l=Math.max(l,v);r=Math.max(r,v);u=Math.max(u,.7)}
 u=Math.max(u,hy+(sp==='king'||sp==='matcha'?.27:sp==='oomofu'||sp==='gabu'?.2:.12));
 let fl=f.footY;try{fl=Math.max(fl,footLine(dn,1))}catch(e){}const d=fl+.09;
 const S=Math.min(smax||1e9,w/(l+r),h/(u+d));return {S,x:w/2+(l-r)/2*S,y:h-d*S,l,r,u,d}}
const degOf=i=>i/N*360;
// ---------- 形の特徴と種類の判定 ----------
function feats(p){
 const r=p.r;let sum=0;for(const v of r)sum+=v;const mean=sum/N;let vs=0;for(const v of r)vs+=(v-mean)*(v-mean);const sd=Math.sqrt(vs/N);
 const rng=(a,b)=>{let m=0;for(let i=0;i<N;i++){const d=degOf(i);const ok=a<b?(d>=a&&d<=b):(d>=a||d<=b);if(ok&&r[i]>m)m=r[i]}return m};
 const top=rng(240,300),bottom=rng(60,120),right=rng(330,30),left=rng(150,210);
 let head=0,hs=-1;for(let i=0;i<N;i++){const d=degOf(i);if(d>=250||d<=35){const s=r[i]*(1+0.25*Math.cos((d-330)*Math.PI/180));if(s>hs){hs=s;head=i}}}
 let foot=0;for(let i=0;i<N;i++){const d=degOf(i);if(d>=40&&d<=140){const v=Math.sin(i/N*TAU)*r[i]*.8;if(v>foot)foot=v}}
 const legI=[Math.round(70/360*N),Math.round(112/360*N)],lf={legI};
 // 足もとの線：足の位置で体のすそがもっと下まであるときは、そのすそより少し下に（足先が体の中にうまって
 // すねだけ体の上に浮いて見えないように）。洞窟・カード・ずかんの置き場所もこの線にそろう。下げすぎない
 let footY=foot+.2;{const f0=footY;for(const x of legXs(p,lf,1,.17*legK(p,lf))){const e=bodyBotAt(p,x,1);if(e!=null)footY=Math.max(footY,Math.min(e+.13,f0+.3))}}
 const tot=new Array(NFL).fill(0);if(p.cnt){for(const k of p.cnt)for(let f=0;f<NFL;f++)tot[f]+=(k[f]||0)}else{for(const c of p.c)if(c!==5)tot[c]++}
 tot[5]=0;const ts=tot.reduce((a,b)=>a+b,0)||1;const colors=tot.filter(v=>v/ts>0.14).length;
 let dom=5,dm=0;tot.forEach((v,f)=>{if(v>dm){dm=v;dom=f}});
 let wid=0;for(let i=0;i<N;i++){const v=Math.abs(Math.cos(i/N*TAU))*r[i];if(v>wid)wid=v}
 return {mean,sd,cv:sd/Math.max(mean,.01),top,bottom,right,left,headI:head,footY,legI,_lx:lf._lx,_ls:lf._ls,_li:lf._li,colors,dom,domR:dm/ts,wid};
}
function classify(f){
 const m=f.mean;
 if(f.colors>=5&&f.mean>=0.2)return 'ginga';
 if(f.mean>0.38&&f.cv>0.3&&f.colors>=3)return 'king';
 if(f.colors>=3)return 'niji';
 if(f.dom===6&&f.domR>.6&&m>=0.2)return 'cola';
 if(f.dom===7&&f.domR>.6&&m>=0.2)return 'matcha';
 if(m<0.2)return 'chibi';
 if(m>0.52)return 'oomofu';
 if(f.top>m*1.6&&f.top>0.45)return 'nobi';
 if(f.left>m*1.45&&f.right>m*1.45&&f.top<m*1.15)return 'pata';
 if(f.right>m*1.55)return 'gabu';
 if(f.left>m*1.55)return 'shippo';
 if(f.cv>0.36)return 'toge';
 if(f.top<m*0.75&&f.bottom<m*0.85)return 'petan';
 if(f.cv<0.16&&m>0.28)return 'manmaru';
 return 'futsu';
}

// ---------- 恐竜を描く ----------
// 足・しっぽ・トゲ・腕の味：その向きの「表面に見えている層」の味（体のふちの色と同じ。ぎゅっとへこませた所も表面の層）。
// 巻いていない向き（ざらめの白）は、その子の主な味に（しま模様の子で足だけ別の色・白っぽい色にならないように）
function limbCI(p,f,i){const b=p.L&&p.L[i];let c=b&&b.length?colAt(p,i,p.r[i]*.98):p.c[i];if((c===5||!FL[c])&&f&&f.dom!=null&&f.dom!==5&&FL[f.dom])c=f.dom;return FL[c]?c:0}
// 2本の足の横位置（体の中心から）。近すぎるときは、まん中を保ったまま lw の1.9倍まで広げる
// 足を出す横位置（大きさ1のとき）。角度だけで決めると、ななめの形では体の下のふちが高い所から足がのびて「柱」に見えた。
// 体の下のふちを横に調べて、2本とも「ふちが低くて高さのそろう所」へ寄せる（元の位置から離れすぎない）。1回だけ計算して f に覚える
function legSpot(p,f){if(f&&f._lx)return f._lx;
 const L=(f&&f.legI)||[Math.round(70/360*N),Math.round(112/360*N)];const b=L.map(i=>Math.cos(i/N*TAU)*(p.r[i]||0)*.75);
 // 体のふちは、点を結んだ形より粒のふくらみ（.03+.07r）だけ外がわに見える。下だけでなく横にも同じだけ広げて調べる
 // （横を広げないと、体のはしが「体の外」と判定されて足が内がわへ押され、反対の足がふちの高い所＝長い柱になっていた）
 // I：その横位置の下のふちが、どの向き（番号）のわたあめか。足の色をそこから決める
 const X0=-1.5,st=.02,nb=151,B=new Float32Array(nb).fill(-9),I=new Int16Array(nb).fill(-1),ex=i=>(p.r[i]||0)*1.07+.03;let mx=-9;
 for(let i=0;i<N;i++){const j=(i+1)%N,a=i/N*TAU,c=j/N*TAU,ri=ex(i),rj=ex(j),x0=Math.cos(a)*ri,y0=Math.sin(a)*ri,x1=Math.cos(c)*rj,y1=Math.sin(c)*rj;
  const e=Math.min(nb-1,Math.floor((Math.max(x0,x1)-X0)/st));
  for(let q=Math.max(0,Math.ceil((Math.min(x0,x1)-X0)/st));q<=e;q++){const t=Math.abs(x1-x0)<1e-6?0:(X0+q*st-x0)/(x1-x0),y=y0+(y1-y0)*t;if(y>B[q]){B[q]=y;I[q]=t<.5?i:j}if(y>mx)mx=y}}
 // 足の大きさ：体の下のほうの幅がせまい子は、足も小さく・間もせまく（せまいすそから足がはみ出さないように）
 let wl=0;for(let q=0;q<nb;q++)if(B[q]>mx-.15)wl+=st;const ls=Math.max(.68,Math.min(1,wl/.6)),gm=.323*ls;
 const qi=x=>Math.round((x-X0)/st),at0=x=>{const q=qi(x);return q<0||q>=nb?-9:B[q]};
 // 足の左右のはばの中で、いちばん高いふちを見る（足が体のはしから半分はみ出さないように）
 const drop=x=>Math.min(.6,mx-Math.min(at0(x-.04),at0(x),at0(x+.04)));
 const m0=(b[0]+b[1])/2,sg=b[1]>=b[0]?1:-1,g0=Math.max(gm,Math.abs(b[1]-b[0]));let best=1e9,bm=m0,bg=g0;
 for(let j=-16;j<=16;j++)for(const gp of [g0,(g0+gm)/2,gm]){const m=m0+j*.04,d0=drop(m-gp/2),d1=drop(m+gp/2);
  const cost=d0+d1+Math.abs(d0-d1)*.7+Math.abs(j)*.04*.35+(g0-gp)*.15;if(cost<best-1e-6){best=cost;bm=m;bg=gp}}
 const o=[bm-sg*bg/2,bm+sg*bg/2];
 if(f){f._lx=o;f._ls=ls;f._li=o.map((x,k)=>{const q=qi(x);return q>=0&&q<nb&&I[q]>=0?I[q]:L[k]})}return o}
// 足の大きさの倍率（legSpot が決める）と、足の味（足が出ている所の体のふちと同じ味。角度だけで決めると、
// 足の位置をずらしたとき「ピンクの体にむらさきの足」のように色がずれた）
function legK(p,f){legSpot(p,f);return f&&f._ls||1}
function legCI(p,f,li){legSpot(p,f);return limbCI(p,f,f&&f._li?f._li[li]:f.legI[li])}
function legXs(p,f,S,lw){const b=legSpot(p,f).map(v=>v*S);
 const gap=lw*1.9,d=b[1]-b[0];if(Math.abs(d)<gap){const m=(b[0]+b[1])/2,sg=d>=0?1:-1;b[0]=m-sg*gap/2;b[1]=m+sg*gap/2}return b}
// 足先：だ円に「3本の指のふくらみ」をつなげた1つの形。ふちどりは外がわだけ（中に線や点の列が入ると
// 「お皿」「ボタン」のように見えたため）。指の先に小さなクリーム色のつめ。(cx,cy)=足先の中心、w=足の太さ
// 体の「見えている下のふち」の高さ（横位置 x での）。形の点を結んだ線を x で切った一番下＋粒のふくらみ分。
// 手前の足をここから下へ出すと、足の付け根が体のまん中に重なって「体に足が貼りついた」ように見えない
// （粒のふくらみは legSpot と同じく、下だけでなく外がわ全体に .03+.07r 広げて見る）
function bodyBotAt(p,x,S){let y=-1e9;for(let i=0;i<N;i++){const j=(i+1)%N,a=i/N*TAU,b=j/N*TAU,ri=(p.r[i]*1.07+.03)*S,rj=(p.r[j]*1.07+.03)*S;
  const x0=Math.cos(a)*ri,y0=Math.sin(a)*ri,x1=Math.cos(b)*rj,y1=Math.sin(b)*rj;
  if((x0-x)*(x1-x)>0)continue;const t=Math.abs(x1-x0)<1e-6?0:(x-x0)/(x1-x0),yy=y0+(y1-y0)*t;if(yy>y)y=yy}
 return y<-1e8?null:y}
// 体の絵（dn.cache）の「本当に見えている下のふち」を、横位置 x（表示の大きさ S、恐竜の中心が 0）で測る。
// 形の点から計算した bodyBotAt は粒のふくらみ・ならし・ふちどりの分だけ実際より上になり、足先が体の上に浮いて
// 付け根が「柱」に見えていた。絵の透明度を列ごとに1回だけ調べて覚えておく。半径 hw の範囲で一番下を返す
function visBot(dn,x,S,hw){const c=dn&&dn.cache;if(!c||!c.width)return null;
 if(c._bot===undefined){c._bot=null;try{const w=c.width,d=c.getContext('2d').getImageData(0,0,w,w).data,b=new Int16Array(w).fill(-1);
  for(let px=0;px<w;px++)for(let py=w-1;py>=0;py--){if(d[(py*w+px)*4+3]>140){b[px]=py;break}}c._bot=b}catch(e){c._bot=null}}
 const b=c._bot;if(!b)return null;const w=c.width,dw=CC*S/CS,toP=v=>Math.round((v/dw+.5)*w);
 let m=-1;for(let px=Math.max(0,toP(x-(hw||0))),e=Math.min(w-1,toP(x+(hw||0)));px<=e;px++)if(b[px]>m)m=b[px];
 return m<0?null:(m/w-.5)*dw}
// 足もとの線（恐竜の中心からの高さ）：2本とも足先が体の見えているふちより下に出る高さ。下げすぎない。
// 影・札・カードの位置もこの線にそろえる。大きさに比例するので、体の絵ごとに1回だけ計算する
function footLine(dn,S){
 if(dn._fl==null||dn._flc!==dn.cache){const p=dn.p,f=dn.f,lw=17*legK(p,f);let m=-1e9;
  for(const x of legXs(p,f,100,lw)){let v=visBot(dn,x,100,lw*.45);if(v==null)v=bodyBotAt(p,x,100);if(v!=null&&v>m)m=v}
  // 小さい子は足が体のわりに長く「板」に見えたので、体の下に出る長さを足の太さくらいまでにする（いちばん低いすそよりは下に）
  const t=visBot(dn,0,100,100),cap=Math.max(m+lw*1.1,(t==null?m:t)+lw*.3);
  dn._fl=(m>-1e8?Math.min(Math.max(f.footY*100,m+lw*.6),f.footY*100+40,cap):f.footY*100)/100;dn._flc=dn.cache}
 return dn._fl*S}
// 歩いている恐竜（タイトル・洞窟）の体の絵を、あとからなめらかな絵（hiBody）に差しかえる。
// 1枚作るのに少し時間がかかるので、はじめは軽い絵で出しておき、順番待ちにして1ぴきずつ作る
// px＝画面の点で数えた恐竜の大きさ（S×画面の細かさ）。小さく映る子は差がないので作らない
const HQ=[];
function wantHi(dn,px){if(dn._hq||px<55||!dn.cache||dn.cache._hi)return;dn._hq=1;HQ.push([dn,px]);if(HQ.length>30)HQ.shift()[0]._hq=0}
function hiStep(){const q=HQ.shift();if(!q)return false;try{const c=cacheBody(q[0].p,Math.max(1.3,Math.min(2,q[1]/CS/1.3)));if(c._hi)q[0].cache=c}catch(e){}return true}
function drawFoot(g,cx,cy,w,fill,edge,col,lwd){
 const tx=[-.42,.02,.46],P=new Path2D();
 P.ellipse(cx-w*.08,cy-w*.04,w*.72,w*.36,0,0,TAU);
 for(let t=0;t<3;t++)P.arc(cx+w*tx[t],cy+w*(t===1?.14:.1),w*.25,0,TAU);
 // 外がわのふちだけ見せる（太い線をひいてから中をぬる）。小さい恐竜（洞窟・ずかん）は線を細く、指の切れこみ・つめは省く
 g.save();g.lineJoin='round';g.lineWidth=Math.max(1,Math.min(lwd*2,w*.2));g.strokeStyle=edge;g.stroke(P);g.fillStyle=fill;g.fill(P);
 if(w<9){g.restore();return}
 // 指の間の小さな切れこみ（短い線だけ）
 g.lineWidth=Math.max(1,lwd*.8);g.strokeStyle=edge;
 for(let t=0;t<2;t++){const mx=cx+w*(tx[t]+tx[t+1])/2;g.beginPath();g.moveTo(mx,cy+w*.08);g.lineTo(mx,cy+w*.3);g.stroke()}
 // つめ：指の下のはしに小さな三角（体の色をうんと明るくしたクリーム色）
 g.fillStyle='rgba('+col.map(v=>Math.round(v+(255-v)*.8)).join(',')+',.95)';
 for(let t=0;t<3;t++){const x0=cx+w*tx[t],y0=cy+w*(t===1?.14:.1)+w*.2;g.beginPath();g.moveTo(x0-w*.09,y0);g.lineTo(x0+w*.09,y0);g.lineTo(x0+w*.02,y0+w*.13);g.closePath();g.fill()}
 g.restore();
}
// しっぽ（頭と反対がわ）。(0,0)＝恐竜の中心、k＝のびぐあい（0〜1）、tw＝ふる角度。
// 恐竜のほか、つくる画面の巻き途中・ふ化の「ため」でも同じ形を使う（体のうしろに描くこと）
// その向きで「見えている体のふち」までの半径と、そのふちを作っている向き。あまり巻いていない向きでも、となりの太い所の
// ふくらみで体は外まであるので、p.r だけで付け根を決めると、しっぽや腕が体の中にうまって先だけのぞいていた（ななめの形の子）。
// 横にはなれたふくらみほど引いて数えるので、巻いている間もなめらかに変わる
function visR(p,i){let best=p.r[i],bi=i;for(let d=-9;d<=9;d++){if(!d)continue;const j=((i+d)%N+N)%N,t=d/N*TAU,r=p.r[j],v=r*Math.cos(t)-Math.max(0,Math.abs(Math.sin(t))*r-.1)*1.6;if(v>best){best=v;bi=j}}return [best,bi]}
// E：向きごとの「見えているふち」の半径（体の絵の _edge など。なければ形の点から見つもる）
// front=true：体を描いたあとに呼ぶ。付け根の所だけ体の上から同じ色でぬり、間に残る体のふちどりを消して1つづきの形にする
//   （うしろに描くだけだと、ふちの線で切れて「体から離れた薄い羽」に見えた）
// puff=true：巻き途中用。わたあめの体と同じもこもこのふちにする
// ti0：付け根の向き（番号。小数でもよい）。省くと tailPos で決める
// しっぽの付け根：まよこ（168度）に固定すると、背の高い子では体のまん中から生えて「羽」に見えた。
// 体の下から4割ほどの高さ（腰）で、体の左はしに近い所をえらぶ。形ごとに1回だけ計算して f に覚える
function tailPos(p,f){if(f&&f._ti!=null)return f._ti;let yb=.05,xm=.05;
 for(let i=0;i<N;i++){const a=i/N*TAU,r=p.r[i],y=Math.sin(a)*r,x=-Math.cos(a)*r;if(y>yb)yb=y;if(x>xm&&y>-.12)xm=x}
 let best=1e9,bi=30;for(let i=25;i<=31;i++){const a=i/N*TAU,r=visR(p,i)[0],c=Math.abs(Math.sin(a)*r-yb*.42)+Math.max(0,xm+Math.cos(a)*r)*.8;if(c<best-1e-6){best=c;bi=i}}
 if(f)f._ti=bi;return bi}
function drawTail(g,p,f,sp,S,k,tw,E,front,puff,ti0){if(!(k>0))return;
 const tf=ti0!=null?ti0:tailPos(p,f),t0=Math.round(tf)%N,a=tf/N*TAU,[vr,ti]=visR(p,t0);
 const sE=i=>(E[(i+N-1)%N]+E[i%N]*2+E[(i+1)%N])/4,b0=Math.floor(tf),er=E?Math.max(.08,sE(b0)+(sE(b0+1)-sE(b0))*(tf-b0)):vr*1.07+.03;
 // 小さく巻いた子では、しっぽも体に合わせて短く（体より大きなしっぽが付いて「部品の寄せ集め」に見えた）
 const sz=Math.max(er,f&&f.mean||0),Lo=S*(Math.min(.4+vr*.16,.06+sz)+(sp==='shippo'?.2:0)+(sp==='king'?.15:0))*k,Li=S*Math.min(er*.6,.24),th=S*Math.max(.045,Math.min(.122,er*.33))*(.65+.35*Math.min(1,k));
 const c0=FL[limbCI(p,f,ti)].c,tc=puff?c0.map(v=>Math.round(v+(255-v)*.1)):c0;
 // (0,0)＝体のふちの上、x＝外むき、＋y＝画面の上。根元は太く体の中から出て、先は少し上へはねる
 // 先を高くはね上げると「羽」に見えたので、ほぼ水平にのびて先へ細くなる形に（先だけ少し上がる）
 // 付け根は四角く切らず、体の中心へむかって細くすぼめる（I）。四角い切り口のままだと、すその細い子では
 // しっぽの根元が足の下や体の反対がわまでつきぬけ、「体の前に貼った三角の布」に見えていた
 const ex=Math.cos(a)*er*S,ey=Math.sin(a)*er*S,ro=Math.PI-.05+tw,cr=Math.cos(ro),sr=Math.sin(ro),I=[(-ex*cr-ey*sr)*.6,(ex*sr-ey*cr)*.6];
 const A=[0,-th],B=[Lo*.45,-th*.95],C=[Lo,th*.3],D=[Lo*.4,th*.24],F=[0,th],iq=-Math.min(th*.9,Li),path=()=>{g.beginPath();g.moveTo(I[0],I[1]);g.quadraticCurveTo(iq,-th,A[0],A[1]);g.quadraticCurveTo(B[0],B[1],C[0],C[1]);g.quadraticCurveTo(D[0],D[1],F[0],F[1]);g.quadraticCurveTo(iq,th,I[0],I[1]);g.closePath()};
 g.save();g.translate(ex,ey);g.rotate(ro);g.lineJoin='round';
 // 付け根のつなぎ：体のふちの上を中心にした丸いぼかしで、体のふちどりを消して1つづきにする。
 // 体のうしろに描いたしっぽと同じ形の中だけをぬるので、体の外へはみ出さない。ぼかしは体の中ですっかり消える（切り口の線が出ない）
 if(front){const cs=tc.join(','),rg=g.createRadialGradient(0,0,0,0,0,th*1.6);rg.addColorStop(0,'rgba('+cs+',1)');rg.addColorStop(.5,'rgba('+cs+',.96)');rg.addColorStop(.75,'rgba('+cs+',.5)');rg.addColorStop(1,'rgba('+cs+',0)');
  g.fillStyle=rg;path();g.fill();g.restore();return}
 // ふちどり：体の絵と同じ色・同じ太さ（先に太い線をひき、中をぬる＝外がわだけに残る）
 const ow=puff?Math.max(1.5,S*.013):Math.max(1,S*.019),ec=puff?rgb(c0,.6):'rgb('+[c0[0]*.73+13,c0[1]*.73,c0[2]*.73+5].map(Math.round).join(',')+')';
 const spk=sp==='king'||sp==='toge';
 if(spk){g.fillStyle=rgb(c0,.6);for(const u of [.62,.84]){g.beginPath();g.moveTo(Lo*(u-.1),th*.2);g.lineTo(Lo*(u+.04),th*1.65);g.lineTo(Lo*(u+.12),th*.3);g.closePath();g.fill()}}
 const q=(P,Q,R,t)=>[0,1].map(j=>(1-t)*(1-t)*P[j]+2*t*(1-t)*Q[j]+t*t*R[j]);
 for(const w of [ow,0]){g.fillStyle=g.strokeStyle=w?ec:rgb(tc,1);path();if(w){g.lineWidth=w*2;g.stroke()}g.fill();
  if(puff)for(let j=0;j<=6;j++){const t=.12+.88*j/6,r=S*(.062-.034*j/6)*Math.max(.55,Math.min(1,.3+er*1.6))*Math.min(1,.5+k*.5);for(const o of j<6?[q(A,B,C,t),q(F,D,C,t)]:[C]){g.beginPath();g.arc(o[0],o[1],r+w,0,TAU);g.fill()}}}
 // 体と同じ明暗（上がわに光、下がわにおなかの色とかげ）。一色のままだと、体と質感がちがって「あとから貼った」ように見えた
 // 付け根は、体の上から描くつなぎ（front）の丸いぼかしで、なめらかに体の色へもどる
 if(S>=24){const lg=g.createLinearGradient(0,th,0,-th);lg.addColorStop(0,'rgba(255,255,255,.28)');
  if(puff){lg.addColorStop(.45,'rgba(255,255,255,0)');lg.addColorStop(.6,'rgba(90,10,70,0)');lg.addColorStop(1,'rgba(90,10,70,.2)')}
  else{lg.addColorStop(.4,'rgba(255,255,255,0)');lg.addColorStop(.58,'rgba(255,249,234,0)');lg.addColorStop(.8,'rgba(255,249,234,.32)');lg.addColorStop(1,'rgba('+deep(c0,.86)+',.4)')}
  g.fillStyle=lg;path();g.fill()}
 g.restore()}
// 背びれ：しっぽの付け根から頭のうしろまで、体のふちにそって並ぶ小さなひれ（トゲトゲ・キングの子は大きくとがる）。
// 体の「うしろ」に描くこと。ふちの向きに垂直に立てるので、首の長い子・横長の子でも背中から生えて見える。
// 色：巻いた内がわの味が表面とちがえばその味、同じなら体の色を明るくした色。k＝のびぐあい、hp＝頭の位置（番号、なめらかに動かしたいとき）
function headPos(f){return f.headI<N/2?f.headI+N:f.headI}
// 顔の置き場所：中心から頭のふちまでの何割か。ふだんは .68。頭が細い子・横向きの子で、目が体のふちから
// はみ出すときだけ、体の内がわへ少し寄せる（.46 まで）。形ごとに1回だけ計算して f に覚える（ふ化前・ふ化後・カードで共通）
function faceK(p,f){if(!f)return .68;if(f._fk!=null)return f._fk;let bk=.68;
 try{const a=f.headI/N*TAU,r=p.r[f.headI],ca=Math.cos(a)*r,sa=Math.sin(a)*r;let best=1e9;
  for(let j=0;j<=11;j++){const k=.68-j*.02;let ov=0;
   for(const q of [[-.138,-.055],[.138,-.055],[-.075,-.118],[.075,-.118]]){const x=ca*k+q[0],y=sa*k+q[1],u=((Math.atan2(y,x)/TAU*N)%N+N)%N,i0=Math.floor(u)%N,i1=(i0+1)%N,e=(p.r[i0]+(p.r[i1]-p.r[i0])*(u-Math.floor(u)))*1.07+.01;ov+=Math.max(0,Math.hypot(x,y)-e)}
   const c=ov+j*.004;if(c<best-1e-6){best=c;bk=k}if(ov<=0)break}}catch(e){}
 f._fk=bk;return bk}
// E：見えているふちの半径（あれば、ひれの根元をそこに合わせる。形の点だけだと、体のふくらみにひれが埋もれて見えなかった）
function drawBack(g,p,f,sp,S,k,hp,E,ti0){if(!(k>0)||!f)return;
 const spiky=f.cv>0.3||sp==='toge'||sp==='king',i0=(ti0!=null?ti0:tailPos(p,f))+4,M=24;
 const rs=i=>{const q=((i%N)+N)%N,v=(p.r[(q+N-1)%N]+p.r[q]*2+p.r[(q+1)%N])/4*1.03+.02;return E?Math.max(v,(E[(q+N-1)%N]+E[q]*2+E[(q+1)%N])/4-.02):v};
 // 上のはし：左の目より後ろまで（目の真上に並ぶと「耳」に見える）。頭からの角度で決めていたときは、
 // 背の高い子では背中のまん中で終わり、横長の子では目の上まで来ていた。顔の横位置と比べて決める
 const h1=hp!=null?hp:headPos(f),hf=Math.floor(h1),hr=(p.r[hf%N]+(p.r[(hf+1)%N]-p.r[hf%N])*(h1-hf))*faceK(p,f),fx=Math.cos(h1/N*TAU)*hr-.17;
 let i1=h1-2.5;for(;i1-i0>=3;i1-=.25){const b=Math.floor(i1);if(Math.cos(i1/N*TAU)*(rs(b)+(rs(b+1)-rs(b))*(i1-b))<=fx)break}
 if(!(i1-i0>=3))return;
 const P=[],D=[0];for(let j=0;j<=M;j++){const u=i0+(i1-i0)*j/M,a=u/N*TAU,b=Math.floor(u),r=rs(b)+(rs(b+1)-rs(b))*(u-b);P.push([Math.cos(a)*r,Math.sin(a)*r,u]);if(j)D.push(D[j-1]+Math.hypot(P[j][0]-P[j-1][0],P[j][1]-P[j-1][1]))}
 // 背中が短い子は、ひれを小さくして数を並べるのではなく、数をへらして1枚ずつ大きく（小さなギザギザの線に見えた）
 const L=D[M];if(!(L>.12))return;const n=Math.max(3,Math.min(spiky?8:7,Math.round(L/.15))),fit=Math.min(1,L/(n*.15));
 // 1枚ずつ離れた三角ではなく、根元が低い帯でつながった「ひとつづきの背びれ」にする。
 // 先に全部のふちを太くひき、あとから全部の中をぬる＝ひれどうしの重なりに線が残らない
 g.save();g.lineJoin='round';const FS=[];
 for(let j=0;j<n;j++){const d=L*(j+.5)/n;let s=0;while(s<M-1&&D[s+1]<d)s++;
  const t=(d-D[s])/Math.max(1e-6,D[s+1]-D[s]),A=P[s],B=P[s+1],px=(A[0]+(B[0]-A[0])*t)*S,py=(A[1]+(B[1]-A[1])*t)*S;
  // 向きは前後の広い範囲でならす（首の付け根など、ふちが急に曲がる所で、となりのひれと重なって交差していた）
  const E=P[Math.max(0,s-4)],F=P[Math.min(M,s+5)],tl=Math.hypot(F[0]-E[0],F[1]-E[1])||1,tx=(F[0]-E[0])/tl,ty=(F[1]-E[1])/tl;
  // w＝となりと少し重なる半分の幅（すき間なし）、sh＝となりとつながる帯の高さ（両はしは0へ下げる）
  const z=(.62+.38*Math.sin(Math.PI*(j+.5)/n))*fit*(1-.22*j/(n-1)),w=S*L/n*.58,h=S*Math.min(spiky?.2:.16,L/n*1.3)*z*k,b=-S*.08,sh=Math.min(h*.45,S*.05*k),s0=j?sh:0,s1=j<n-1?sh:0;
  const at=(u,v)=>[px+tx*u+ty*v,py+ty*u-tx*v];
  const q=Math.round(A[2]+(B[2]-A[2])*t)%N,sf=limbCI(p,f,q),inn=p.bk!=null?p.bk:colAt(p,q,p.r[q]*.45);
  // ふちの線は、明るくする前の味の色から作る（明るくした色を暗くすると灰色になり、小さなひれが灰色のギザギザに見えた）
  // 1色の子は、根元＝体と同じ色、先＝足と同じこい色へ（体より白っぽい1色だと、紙の三角を貼りつけたように見えた）
  const two=inn!==sf&&inn!==5&&FL[inn],c=two?FL[inn].c:footC(FL[sf].c);let fc=rgb(c,1);
  if(!two&&S>=45){const a0=at(0,0),a1=at(0,Math.max(1,h));fc=g.createLinearGradient(a0[0],a0[1],a1[0],a1[1]);fc.addColorStop(0,rgb(FL[sf].c,1));fc.addColorStop(1,rgb(c,.97))}
  FS.push([()=>{g.beginPath();g.moveTo(...at(-w,b));g.lineTo(...at(-w,s0));
   if(spiky){g.quadraticCurveTo(...at(-w*.78,h*.55),...at(-w*.4,h));g.quadraticCurveTo(...at(w*.3,h*.55),...at(w,s1))}
   else{g.quadraticCurveTo(...at(-w*.98,h*.95),...at(-w*.2,h));g.quadraticCurveTo(...at(w*.72,h*.92),...at(w,s1))}
   g.lineTo(...at(w,b));g.closePath()},fc,rgb(two?c:FL[sf].c,two?.74:.66)])}
 g.lineWidth=Math.max(1,S*.016)*2;for(const q of FS){q[0]();g.strokeStyle=q[2];g.stroke()}
 for(const q of FS){q[0]();g.fillStyle=q[1];g.fill()}
 g.restore()}
function drawDino(g,dn,x,y,S,o){
 o=o||{};const p=dn.p,f=dn.f,gr=o.grow==null?1:o.grow;
 g.save();g.translate(x,y);if(o.flip)g.scale(-1,1);
 // 前の演出の半透明・重ね方・フィルタが残っていても、恐竜は必ず不透明でくっきり描く
 if(!o.keepAlpha){g.globalAlpha=1;g.globalCompositeOperation='source-over';try{if(g.filter&&g.filter!=='none')g.filter='none'}catch(e){}}
 const wk=o.walk||0;const bob=wk?Math.abs(Math.sin(wk))*S*.05:0;g.translate(0,-bob);
 // 2本の足が体のまん中に寄って1つの「ズボン」に見えないよう、左右のすき間を足の太さの1.9倍以上あける（後ろの足・手前の足で共通）
 const lk=legK(p,f),lw0=S*.17*lk*Math.min(1,.5+gr*.5);
 const lbx=legXs(p,f,S,lw0);
 // 足もとの線は footY（feats で体のすそより少し下に決めてある）。ebt＝足の横位置での体の下のふち
 // 大きく映す子（ふ化・カード）は体の絵から本当の下のふちを測る（足先が体の上に浮かないように）
 // hi：中まで不透明でふちのなめらかな体の絵（ふ化・カード、あとから差しかえたタイトル・洞窟の子）
 const hi=!!(dn.cache&&dn.cache._hi);
 // solid：体の絵がある子（軽い絵でも中は不透明）。足は体の「うしろ」に描けば、体のふちの形どおりに隠れる。
 // 軽い絵の間だけ足を体の上に重ねて描いていたので、洞窟の小さい子の足が「体に貼った柱」に見えた
 const solid=!!(dn.cache&&dn.cache.width);
 const ebt=lbx.map(x=>{const v=solid?visBot(dn,x,S,lw0*.45):null;return v!=null?v:bodyBotAt(p,x,S)});
 // 足もとの線は、両足とも足先が体のふちより下に出る高さまで下げる（下げすぎない）
 const fLine=solid?footLine(dn,S):f.footY*S;
 // o.stand：下げた分だけ恐竜ごと持ち上げて、足先を地面の線にそろえる（タイトル・洞窟・画像）
 if(o.stand)g.translate(0,f.footY*S-fLine);
 // 手前の足の付け根 y0 と足先 y1（後ろの足の足先も同じ y1 にそろえる。のびる途中で付け根の高さの差だけ
 // 足先がずれ、足が上下に2つ重なって見えていた）
 // のびる途中も2本の足先は同じ高さ（低いほうの付け根からのびる）。高さがずれると片足が手前に浮いて見えた
 const y0s=[0,1].map(li=>{const i=f.legI[li],a=i/N*TAU,rr=p.r[i],sy=Math.sin(a)*rr*S;let y0=Math.max(sy*.75,sy*.9);
  // 足の横位置は legSpot でずらすので、付け根は角度からではなく「その横位置の下のふち」から決める（体から離れない）
  if(ebt[li]!=null)y0=Math.min(ebt[li]-lw0*.6,fLine-lw0*.5);return y0});
 const yM=Math.max(y0s[0],y0s[1]);
 const legY=y0s.map(y0=>[y0,Math.max(y0+lw0*.4,yM+(fLine-yM)*gr)]);
 // hi の子は、すねを体の「うしろ」に1本だけ描けば、体のふちの形どおりに自然に隠れる
 // 歩くとき：足を前へ出す間は少し持ち上げ、うしろへ送る間は地面につける
 // 足先は付け根より少し外がわへ開く（「ハ」の字）。歩幅も足1つ分より小さくして、すその細い子でも2本の足が1つに重ならない
 const spl=li=>(lbx[li]>=lbx[1-li]?1:-1)*lw0*.28*gr;
 const stepX=li=>spl(li)+(wk?Math.sin(wk+li*Math.PI)*lw0*.45:0),stepY=li=>wk?Math.max(0,Math.cos(wk+li*Math.PI))*lw0*.4:o.pat?Math.max(0,Math.sin(o.pat+li*Math.PI))*lw0*.22:0;
 // しっぽの長さ・ふる角度（o.tw：ふ化の「ため」のときの角度）。体のうしろと、体の上の付け根の2回で同じ値を使う
 const E=hi&&dn.cache._edge||null,tlK=o.tail!=null?Math.max(o.tail,gr):gr,tlW=o.tw!=null?o.tw:Math.sin((o.t||0)*(wk?5:2.2))*.16;
 // 足
 if(gr>0){
  if(solid)for(let li=0;li<2;li++){
   const col=FL[legCI(p,f,li)].c,lw=lw0,bx=lbx[li],y1=legY[li][1],e0=ebt[li]!=null?ebt[li]:legY[li][0];
   // ななめの体で片足が長く見えるときは、まっすぐな柱ではなく「上が太い、ふともも」の形に。色も体の色から足の色へつなぐ
   const ex=Math.max(0,Math.min(1,((y1-e0)/Math.max(1,lw)-.7)/.8)),tw=Math.max(lw*.58,Math.min(lw*(.58+.34*ex),Math.abs(lbx[1]-lbx[0])*.46)),bw=lw*.46;
   // 付け根は、足の左右どちらの側でも体のふちより上（中）から始める。上は丸くして、はみ出しても平らな切り口が見えない
   let yt=legY[li][0];for(const q of [-1,1]){const v=visBot(dn,bx+tw*q,S,0);if(v!=null)yt=Math.min(yt,v-lw*.7)}
   yt=Math.min(Math.max(yt,legY[li][0]-lw*1.8),y1-tw);
   const fc=footC(col),lg=g.createLinearGradient(0,e0-lw*.1,0,e0+Math.max(lw*.6,(y1-e0)*.85*ex));lg.addColorStop(0,rgb(fc.map((v,j)=>v*.86+(col[j]*.94-v*.86)*ex),1));lg.addColorStop(1,rgb(fc,.98));
   g.fillStyle=lg;g.strokeStyle=rgb(col,.6);g.lineWidth=Math.max(1,Math.min(Math.max(1.5,S*.018),lw*.2));
   g.beginPath();g.arc(bx,yt+tw,tw,Math.PI,TAU);{const fx=bx+stepX(li),fy=y1-stepY(li),my=yt+tw+(fy-yt-tw)*.6;g.quadraticCurveTo(bx+tw,my,fx+bw,fy);g.lineTo(fx-bw,fy);g.quadraticCurveTo(bx-tw,my,bx-tw,yt+tw)}g.closePath();g.fill();g.stroke();
  }
  else for(let li=0;li<2;li++){
   const i=f.legI[li],a=i/N*TAU,rr=p.r[i];const bx=lbx[li],by=Math.sin(a)*rr*S*.75;
   const col=FL[legCI(p,f,li)].c;const len=Math.max(0,legY[li][1]-by);const lw=S*.14*lk;
   const sw=wk?Math.sin(wk+li*Math.PI)*.35:0;
   g.save();
   // 後ろの足は、体のふちより下だけ描く（体の絵のうすい所から「すねの柱」が透けて見えていた）。
   // 体の中の部分は手前の足（体のあと）がうけもつので、ここでは描かなくてよい
   if(ebt[li]!=null&&S>=40){g.beginPath();g.rect(bx-lw0*4,ebt[li]-lw0*.35,lw0*8,S*3);g.clip()}
   g.translate(bx,by);g.rotate(sw);
   // 足は体と同じ味の色をほんの少しだけ落とした明るさ＋同じ色みのこいふちどり
   // （以前は 0.56 倍のこい色＋紫のふちで、暗い背景では足や背中が紫の影に沈んで見えた）
   // ふちは .6 倍（.42 倍だと茶色っぽい紫の線になり、足が影のように沈んで見えた）。中身はほぼ体と同じ明るさ
   // さらに：足の中身は体と同じ明るさ（ほんの少し白をまぜる）・ふちは .72 倍（暗い背景で足が影の紫に見えないように）
   g.strokeStyle='rgba('+col.map(v=>Math.round(v*.72)).join(',')+','+(.85*Math.min(1,gr*2))+')';g.lineWidth=Math.max(1.5,S*.02);
   const lc=col.map(v=>Math.round(v+(255-v)*.06));
   g.fillStyle=rgb(lc,1);g.beginPath();g.roundRect?g.roundRect(-lw/2,0,lw,len,lw/2):g.rect(-lw/2,0,lw,len);g.fill();g.stroke();
   // 足のツヤ（すねの前側に細い明るい線）
   g.fillStyle='rgba('+col.map(v=>Math.round(v+(255-v)*.5)).join(',')+',.6)';g.beginPath();g.roundRect?g.roundRect(-lw*.22,lw*.3,lw*.16,Math.max(0,len-lw*.6),lw*.08):g.rect(-lw*.22,lw*.3,lw*.16,Math.max(0,len-lw*.6));g.fill();
   // 足先：指のふくらみ3つ＋つめ（drawFoot）
   drawFoot(g,lw*.3,len,lw,rgb(lc,1),g.strokeStyle,col,g.lineWidth);
   g.restore();
  }
  // 背びれ・トゲ（ふ化の「ため」から見えているので、割れた瞬間も縮めない）
  drawBack(g,p,f,dn.sp,S,o.back!=null?o.back:o.tail!=null?1:gr,null,E);
  // しっぽ（頭と反対がわ）
  // o.tail：割れた瞬間から、しっぽだけ先に長めに出す（足がのびる途中でも「かたまり」ではなく恐竜の形に見えるように）
  drawTail(g,p,f,dn.sp,S,tlK,tlW,E);
  // ツバサ（パタパタ）
  if(dn.sp==='pata'){
   // つばさ：体の色を明るくした膜＋こいふち＋骨のすじ（白い半透明のままだと、背景が透けて「もや」に見えた）
   const fl=Math.sin((o.t||0)*8)*.4,wc=(FL[f.dom]||FL[0]).c,wl=wc.map(v=>Math.round(v+(255-v)*.5));
   g.lineJoin='round';g.lineCap='round';
   for(const sd of [-1,1]){g.save();g.translate(sd*f.wid*S*.6,-S*.1);g.rotate(sd*(-.5+fl));g.scale(sd*gr,gr);
    g.fillStyle=rgb(wl,1);g.strokeStyle=rgb(wc,.68);g.lineWidth=Math.max(1,S*.018);
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(S*.3,-S*.5,S*.62,-S*.22);g.quadraticCurveTo(S*.5,-S*.16,S*.44,-S*.04);g.quadraticCurveTo(S*.34,-S*.08,S*.24,S*.06);g.quadraticCurveTo(S*.12,-S*.01,0,S*.08);g.closePath();g.fill();g.stroke();
    g.lineWidth=Math.max(1,S*.012);g.beginPath();g.moveTo(S*.05,-S*.04);g.lineTo(S*.44,-S*.06);g.moveTo(S*.05,-S*.02);g.lineTo(S*.24,S*.03);g.stroke();g.restore()}
   g.lineCap='butt';
  }
 }
 // 体
 const sc=S/CS;
 // 大きく引きのばすとき（ふ化・カード）は、なめらかな拡大にする（ふちが段々のギザギザに見えないように）
 if(dn.cache){const up=hi||CC*sc>dn.cache.width*1.05;if(up){g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality=S>=70?'high':'medium'}catch(e){}}g.drawImage(dn.cache,-CC/2*sc,-CC/2*sc,CC*sc,CC*sc);
  // 大きく映すとき（ふ化・カード）は体をもう1枚重ねて、うすい所を不透明に（体がすけて半透明に見えないように）
  // （hi の絵ははじめから不透明。重ねるとふちのなめらかさが消えるので1枚だけ）
  if(S>=70&&!hi)g.drawImage(dn.cache,-CC/2*sc,-CC/2*sc,CC*sc,CC*sc);if(up)try{g.imageSmoothingQuality='low'}catch(e){}}else drawBody(g,p,0,0,S,o.shake||0);
 if(gr>0){
  // しっぽの付け根を体とつなげる（半透明で描く水たまりの反射では、重なりが見えるのでしない）
  if(!o.keepAlpha)drawTail(g,p,f,dn.sp,S,tlK,tlW,E,true);
  // 足（手前）：体のすそに隠れて足だと分かりにくかったので、ふとももから先を体の前にも描く。
  // 体より少しこい色・太め・大きな足先で「ここが足」と一目で分かるように
  for(let li=0;li<2;li++){
   const i=f.legI[li],a=i/N*TAU,rr=p.r[i];const bx=lbx[li],sy=Math.sin(a)*rr*S;
   const col=FL[legCI(p,f,li)].c,dc=footC(col),ec='rgba('+col.map(v=>Math.round(v*.6)).join(',')+',.8)';
   // 付け根は「その横位置での体の下のふち」の少し上（体に重なるのは付け根の短い所だけ）
   const lw=lw0,y0=legY[li][0],y1=legY[li][1];
   // 体の絵がある子は、すねを体のうしろに描いてあるので、ここでは足先だけを手前に描く
   if(solid){const fx=bx+stepX(li),fy=y1-stepY(li);drawFoot(g,fx+lw*.25,fy,lw*1.08,rgb(dc,1),ec,col,Math.max(1.2,S*.018));
    g.fillStyle='rgba('+col.map(v=>Math.round(v+(255-v)*.6)).join(',')+',.5)';g.beginPath();g.ellipse(fx+lw*.05,fy-lw*.18,lw*.22,lw*.07,-.1,0,TAU);g.fill();continue}
   const sw=wk?Math.sin(wk+li*Math.PI)*.35:0;
   g.save();g.translate(bx,y0);
   // 体の中に入る付け根は、体のふちのすぐ上で切る（体の上に「すねの柱」がうすく重なって見えないように）
   let cv0=0;if(ebt[li]!=null){const cy=Math.min(ebt[li]-lw*.15,y1-lw*.5)-y0;if(cy>0){cv0=cy;g.beginPath();g.rect(-lw*4,cy,lw*8,S*3);g.clip()}}
   g.rotate(sw);const len=y1-y0;
   g.lineWidth=Math.max(1.5,S*.02);
   // すね：付け根は体のすその色（かげ込み）から、下へいくほど足の色に。付け根の丸い線（ふとももの丸）は描かない
   // （以前の「ふとももの楕円」は体より明るく、体の上に薄い丸が重なって見えた）
   // 形は「上が太く、足首へ細くなる」ふともも形（まっすぐな筒＋縦のツヤだと「柱」に見えた）
   const shin=()=>{const tw=lw*.62,bw=lw*.42;g.beginPath();g.moveTo(-tw,0);g.quadraticCurveTo(-tw*.98,len*.7,-bw,len);g.lineTo(bw,len);g.quadraticCurveTo(tw*.98,len*.7,tw,0);g.closePath()};
   const gy=Math.min(cv0,Math.max(0,len-lw*.3));
   const lgr=g.createLinearGradient(0,gy,0,gy+Math.max(1,Math.min(len-gy,lw*.9)));lgr.addColorStop(0,rgb(col.map(v=>Math.round(v*.9)),1));lgr.addColorStop(1,rgb(dc,1));
   g.fillStyle=lgr;shin();g.fill();
   // ふちの線は体のふちより下だけ（体の中に線が入らないように）
   g.save();g.beginPath();g.rect(-lw*2,Math.max(lw*.5,cv0+lw*.1),lw*4,len+lw*2);g.clip();g.strokeStyle=ec;shin();g.stroke();g.restore();
   // 体のすそが足に落とす小さな影（足が体の下から出ていると分かるように。体のふちのすぐ下だけ）
   if(cv0>0||ebt[li]!=null){const sy0=Math.max(0,cv0);const sg=g.createLinearGradient(0,sy0,0,sy0+lw*.45);sg.addColorStop(0,'rgba(0,0,0,.22)');sg.addColorStop(1,'rgba(0,0,0,0)');g.save();shin();g.clip();g.fillStyle=sg;g.fillRect(-lw,sy0,lw*2,lw*.45);g.restore()}
   // 足先（大きめ・前向き）：3本の指のふくらみ＋クリーム色のつめ。足先のこうに小さなツヤ
   drawFoot(g,lw*.32,len,lw*1.12,rgb(dc,1),ec,col,Math.max(1.5,S*.02));
   g.fillStyle='rgba('+col.map(v=>Math.round(v+(255-v)*.6)).join(',')+',.5)';g.beginPath();g.ellipse(lw*.1,len-lw*.16,lw*.22,lw*.07,-.1,0,TAU);g.fill();
   g.restore();
  }
  // 腕
  const ha=f.headI/N*TAU;const ha0=ha>Math.PI?ha-TAU:ha;
  // 頭の下の胸のあたりから前へ出る、短い腕（頭が低い子でも、おなかの下＝足の所まで回りこまない）
  const aa=Math.min(ha0+1.2,Math.max(ha0+.6,.45));const ai=Math.round(((aa/TAU)%1+1)%1*N)%N;
  // 付け根は体の見えているふち（r×1.07＋.03）のすぐ内がわ。大きい子ほど付け根が体の奥に入り、腕がまるごと体の上に
  // のって「貼りついたカプセル」に見えていた。向きも、その場所の外むきから離れすぎないようにして、必ず体の外へ手が出る
  // なめらかな体の絵（hi）は、絵から測った本当のふち（_edge）に合わせる
  const [av,ac0]=visR(p,ai),eg=hi&&dn.cache._edge?dn.cache._edge[ai]:0,ar=eg>.1?eg-.05:Math.max(av*.85,av*1.07-.06),arot=aa+Math.max(-.6,Math.min(.6,.45-aa));
  {const ac=FL[limbCI(p,f,ac0)].c,ak=o.arm!=null?Math.max(o.arm,gr):gr,al=S*.18*ak,at=S*.047,hd=S>=45&&ak>.45&&!o.fist;g.save();g.translate(Math.cos(aa)*ar*S,Math.sin(aa)*ar*S);g.rotate(arot+(wk?Math.sin(wk*2)*.3:Math.sin((o.t||0)*2.6)*.1));
   // 手：手のひら＋指3本（白いつめ2本だけだと、とげの付いた棒に見えた）。ふちを先にぬり、中を重ねて1つの形に
   // 指は丸を並べるのではなく、先の丸い短い棒3本を開いて出す（丸を並べると、でこぼこのかたまりに見えて手だと分からなかった）
   if(hd){const lo=Math.max(1,S*.014),fx=al+at*.2,fl=at*1.85;g.lineCap='round';
    for(const o of [lo,0]){g.fillStyle=g.strokeStyle=o?rgb(ac,.62):rgb(ac,.96);g.beginPath();g.arc(al+at*.1,0,at*.9+o,0,TAU);g.fill();
     g.lineWidth=at*.74+o*2;g.beginPath();for(const q of [-.85,0,.85]){g.moveTo(fx,0);g.lineTo(fx+Math.cos(q)*fl,Math.sin(q)*fl)}g.stroke()}}
   // 付け根は体の色へとけこませる（クリーム色のおなかの上に、丸い切り口がくっきり残って「貼りつけた」ように見えた）
   {const cs=ac.map(v=>Math.round(v*.96)).join(','),lg=g.createLinearGradient(-at*.1,0,at*1.4,0);lg.addColorStop(0,'rgba('+cs+',0)');lg.addColorStop(1,'rgba('+cs+',1)');g.fillStyle=lg}g.strokeStyle=rgb(ac,.62);g.lineWidth=Math.max(1,S*.015);
   // 形は「肩が太く、手首へ細くなる」腕（同じ太さの筒だと、体に刺した棒に見えた）
   const aw=at*1.4,ww=at*.82,mx=al*.45,my=at*.92;
   g.beginPath();g.moveTo(0,-aw);g.quadraticCurveTo(mx,-my,al,-ww);g.arc(al,0,ww,-Math.PI/2,Math.PI/2);g.quadraticCurveTo(mx,my,0,aw);g.arc(0,0,aw,Math.PI/2,Math.PI*1.5);g.closePath();g.fill();
   // ふちの線は付け根をあけておく（丸く閉じると、体の上に置いたカプセルに見えた）。bl(u,v)＝上の曲線の一部分だけを切り出す点
   const bl=(u,v)=>{const q=(1-u)*v+u*(1-v);return [q*mx+u*v*al,(1-u)*(1-v)*aw+q*my+u*v*ww]},t0=.24,t1=hd?.84:1,b0=bl(t0,t0),b1=bl(t0,t1),b2=bl(t1,t1);
   g.beginPath();g.moveTo(b0[0],-b0[1]);g.quadraticCurveTo(b1[0],-b1[1],b2[0],-b2[1]);
   if(hd)g.moveTo(b2[0],b2[1]);else g.arc(al,0,ww,-Math.PI/2,Math.PI/2);
   g.quadraticCurveTo(b1[0],b1[1],b0[0],b0[1]);g.stroke();g.restore()}
  // ふ化の「ため」：顔（つむった目）は本体が描き、王冠・ツノ・星などは生まれた瞬間のお楽しみに残す
  if(o.noFace){g.restore();return}
  // 顔
  const hr=p.r[f.headI]*faceK(p,f);let hx=Math.cos(ha)*hr*S,hy=Math.sin(ha)*hr*S;
  // o.eye：ふ化の瞬間など、体のパーツより先に目だけ大きく見せたいとき（目がいったん消えて「かたまり」に見えないように）
  const es=Math.max(S*.055,4)*(o.eye!=null?Math.max(o.eye,gr):gr);
  const blink=o.blink?.12:1;
  for(const ex of [-1.1,1.1]){
   // つむった目（まばたき・寝ているとき）は、下向きのまるい線に。つぶした白目のままだと、白い横線2本に見えた
   if(blink<.5){if(es>.5){g.strokeStyle='#2a1030';g.lineWidth=Math.max(1.3,es*.3);g.lineCap='round';g.beginPath();g.arc(hx+ex*es*1.2,hy-es*1.15,es*.62,.14*Math.PI,.86*Math.PI);g.stroke()}continue}
   // 白目のまわりにうすいふち（レモンやざらめのような明るい体で、白目がとけて見えないように）
   g.fillStyle='rgba(60,20,60,.38)';g.beginPath();g.ellipse(hx+ex*es*1.2,hy-es,es*1.13,es*1.13,0,0,TAU);g.fill();
   g.fillStyle='#fff';g.beginPath();g.ellipse(hx+ex*es*1.2,hy-es,es,es*blink,0,0,TAU);g.fill();
   g.fillStyle='#2a1030';g.beginPath();g.ellipse(hx+ex*es*1.2+es*.35,hy-es+es*.1,es*.62,es*.67*blink,0,0,TAU);g.fill();
   if(blink>.5){g.fillStyle='#fff';g.beginPath();g.arc(hx+ex*es*1.2+es*.5,hy-es-es*.2,es*.2,0,TAU);g.fill()}
  }
  g.fillStyle='rgba(255,100,150,.45)';g.beginPath();g.ellipse(hx-es*2.4,hy+es*.6,es*.6,es*.35,0,0,TAU);g.ellipse(hx+es*2.6,hy+es*.6,es*.6,es*.35,0,0,TAU);g.fill();
  const mo=o.mouth||0;const mw=es*(dn.sp==='gabu'?2.2:1.3);
  // 閉じかけの口は、つぶれた赤い横線になる前に、にっこりの線へもどす
  // あいた口は「笑った口」の形：上はほぼまっすぐ、下が丸い。中に舌と小さなきば2本
  // （横長のだ円に白い歯3本だと、閉じかけのときに赤いくちびるに見えた）
  // （.22 まで開いた口を描いていたときは、最後の一瞬が赤い横線のくちびるに見えた）
  if(mo>0.4){const mx=hx+es*.6,my=hy+es*.5,ww=mw*(.78+.22*Math.min(1,mo)),hh=es*(.5+1.2*mo);g.save();
   g.beginPath();g.moveTo(mx-ww,my);g.quadraticCurveTo(mx,my+es*.25,mx+ww,my);g.bezierCurveTo(mx+ww,my+hh*1.3,mx-ww,my+hh*1.3,mx-ww,my);g.closePath();g.fillStyle='#7a1838';g.fill();g.clip();
   g.fillStyle='#ff8aa8';g.beginPath();g.ellipse(mx,my+hh*1.02,ww*.62,hh*.42,0,0,TAU);g.fill();
   /* 閉じかけの小さな口では、きばを出さない（口がきばだけの「ｗ」に見えた） */if(mo>.45){g.fillStyle='#fff';const th=es*.12+Math.min(es*.55,hh*.42);for(const t of [-.5,.5]){g.beginPath();g.moveTo(mx+t*ww-es*.24,my-1);g.lineTo(mx+t*ww+es*.24,my-1);g.lineTo(mx+t*ww,my+th);g.closePath();g.fill()}}
   g.restore()}
  else{g.strokeStyle='#5a1838';g.lineWidth=Math.max(1.5,es*.25);g.lineCap='round';g.beginPath();g.arc(hx+es*.6,hy+es*.8,mw*.5,.2,Math.PI-.2);g.stroke()}
  // 王冠（キング）／ツノ（オオモフ・ガブ）
  if(dn.sp==='king'){const cw=es*3.2,cy0=hy-es*2.6,cx0=hx+es*.3;g.fillStyle='#ffd040';g.strokeStyle='#b07a00';g.lineWidth=Math.max(1,es*.15);g.beginPath();g.moveTo(cx0-cw/2,cy0);g.lineTo(cx0-cw/2,cy0-es*1.6);g.lineTo(cx0-cw/4,cy0-es*.8);g.lineTo(cx0,cy0-es*2);g.lineTo(cx0+cw/4,cy0-es*.8);g.lineTo(cx0+cw/2,cy0-es*1.6);g.lineTo(cx0+cw/2,cy0);g.closePath();g.fill();g.stroke();
   const tw=.5+.5*Math.sin((o.t||0)*4);g.fillStyle='rgba(255,80,160,'+(.7+tw*.3)+')';g.beginPath();g.arc(cx0,cy0-es*.5,es*.3,0,TAU);g.fill()}
  else if(dn.sp==='oomofu'||dn.sp==='gabu'){g.fillStyle='#fff6e0';for(const hx2 of [-1,1]){const bx=hx+hx2*es*1.3,by=hy-es*2.1;g.beginPath();g.moveTo(bx-es*.4,by+es*.3);g.lineTo(bx+hx2*es*.3,by-es*1.1);g.lineTo(bx+es*.4,by+es*.3);g.fill()}}
  else if(dn.sp==='matcha'){const lx=hx+es*.4,ly=hy-es*2.2,sw=Math.sin((o.t||0)*1.5)*.15;g.save();g.translate(lx,ly);g.rotate(-.5+sw);g.fillStyle='#4f8a2c';g.beginPath();g.ellipse(0,-es*1.1,es*.7,es*1.3,0,0,TAU);g.fill();g.strokeStyle='#a6d67a';g.lineWidth=Math.max(1,es*.15);g.beginPath();g.moveTo(0,es*.3);g.lineTo(0,-es*2.1);g.stroke();g.restore()}
  if(dn.sp==='ginga'){const t=o.t||0;g.fillStyle='rgba(20,10,60,.35)';g.beginPath();g.ellipse(0,0,f.mean*S*.75,f.mean*S*.65,0,0,TAU);g.fill();
   for(let i=0;i<14;i++){const a=hash(i,11)*TAU,rr=hash(i,12)*f.mean*.75;const tw=.5+.5*Math.sin(t*3+i*1.7);const sx=Math.cos(a)*rr*S,sy=Math.sin(a)*rr*S,ss=S*(.015+.03*hash(i,13))*(.6+tw*.6);g.fillStyle='rgba(255,255,230,'+(.4+tw*.6)+')';g.beginPath();g.moveTo(sx,sy-ss*2);g.lineTo(sx+ss*.5,sy);g.lineTo(sx,sy+ss*2);g.lineTo(sx-ss*.5,sy);g.fill();g.beginPath();g.moveTo(sx-ss*2,sy);g.lineTo(sx,sy+ss*.5);g.lineTo(sx+ss*2,sy);g.lineTo(sx,sy-ss*.5);g.fill()}}
  // キラキラの星は、体の見えているふちの外がわだけに出す（平均の太さで決めていたので、片がわへ長い子では目や体の上に星がのっていた）
  if(dn.shiny){const t=o.t||0;for(let i=0;i<6;i++){const ph=(t*.6+i/6)%1;const a=i*1.05+t*.4,wi=((Math.round(a/TAU*N)%N)+N)%N,rr=(Math.max(visR(p,wi)[0]*1.07+.03,E&&E[wi]||0)+.13+ph*.12)*S;const sx=Math.cos(a)*rr,sy=Math.sin(a)*rr;const ss=S*.05*Math.sin(ph*Math.PI);g.fillStyle='rgba(255,236,140,'+Math.sin(ph*Math.PI)+')';g.beginPath();g.moveTo(sx,sy-ss*2);g.lineTo(sx+ss*.4,sy);g.lineTo(sx,sy+ss*2);g.lineTo(sx-ss*.4,sy);g.fill();g.beginPath();g.moveTo(sx-ss*2,sy);g.lineTo(sx,sy+ss*.4);g.lineTo(sx+ss*2,sy);g.lineTo(sx,sy-ss*.4);g.fill()}}
  if(dn.sp==='cola'){const t=o.t||0;g.strokeStyle='rgba(255,240,220,.8)';g.lineWidth=Math.max(1,S*.012);for(let i=0;i<7;i++){const ph=(t*.45+i/7)%1;const bx=Math.sin(i*2.1+t)*f.wid*S*.45,by=f.footY*S*.4-ph*S*1.1;const br=S*(.02+.035*hash(i,3))*(1-ph*.4);g.globalAlpha=Math.min(1,(1-ph)*2);g.beginPath();g.arc(bx,by,br,0,TAU);g.stroke()}g.globalAlpha=1}
 }
 g.restore();
}

// ---------- 保存用の形（文字列化）と、保存から恐竜を組み立てる ----------
function serialize(p){const o={r:p.r.map(v=>Math.round(v*100)),c:p.c.slice()};
 try{if(p.L&&p.L.some(b=>b.length))o.L=p.L.map(b=>b.map(x=>x[1]+String(Math.max(0,Math.min(99,Math.round(x[0]*94)))).padStart(2,'0')).join(''))}catch(e){}return o}
function deser(o){const p={r:o.r.map(v=>v/100),c:o.c.slice()};
 try{if(Array.isArray(o.L)&&o.L.length===N)p.L=o.L.map(s=>{const b=[];s=String(s||'');for(let j=0;j+2<s.length;j+=3){const f=+s[j],r=+s.slice(j+1,j+3)/94;if(f>=0&&f<NFL&&r>=0)b.push([r,f])}return b})}catch(e){delete p.L}return p}
function makeDn(o){const p=deser(o.p);const f0=feats(p);fillBlank(p,f0.dom);const dn={p,f:f0,sp:o.sp,name:o.name,pers:o.pers,say:o.say,shiny:!!o.sh};dn.cache=cacheBody(p);return dn}

// デモ用ランダム恐竜（タイトル・やせいの恐竜）
// f0：味（省くとランダム）、kind：体つき（1＝首ながの子、2＝まるい子、ほか＝いままでの形）
function randProf(f0,kind){const p=newProf();const ph=Math.random()*TAU,f=f0==null?Math.floor(Math.random()*5):f0;const f2=Math.floor(Math.random()*5);for(let i=0;i<N;i++){const a=i/N*TAU;
  p.r[i]=kind===1?.3+.03*Math.sin(3*a+ph)+.34*Math.max(0,Math.cos(a+1.25))**8:kind===2?.4+.025*Math.sin(3*a+ph):.32+.08*Math.sin(2*a+ph)+.06*Math.sin(5*a)+.18*Math.max(0,Math.cos(a+.6))**3;p.c[i]=f;
  // 2色めは体にはぬらず、背びれの色（bk）にする（上下で分けると「2ひきが重なった」ように、内側にぬると「おなかの星形のしみ」に見えた）
  p.cnt[i][f]=1;p.L[i]=[[p.r[i],f]]}p.bk=f2===f?(f+2)%5:f2;return p}

window.WDINO={fitBox,footC,N,NFL,SP,SPW,rgb,limbCI,legXs,legK,legCI,bodyBotAt,visBot,footLine,wantHi,hiStep,drawFoot,tailPos,drawTail,headPos,faceK,drawBack,newProf,colAt,stripesOf,PATN,patName,updCol,fillBlank,hash,drawBody,CS,CC,cacheBody,degOf,feats,classify,drawDino,serialize,deser,makeDn,randProf};
})();
