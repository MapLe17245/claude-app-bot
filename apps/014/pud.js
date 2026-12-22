// ---------- 洞窟の水たまり「泉のおつげ」（分割の第8歩：window.WPUD） ----------
// 洞窟の床の水たまり。近くの恐竜が映りこみ、タップすると波紋とおつげ（運勢・ラッキー味・ヒント）が出る。
// boss.js / crystal.js と同じく、本体（index.html）から「部品の入れ物 A」を受け取る。
//   A.save / A.T / A.caveBg / A.caveD / A.parts … その時点の値を読む（getter）
// おつげの連打よけの待ち時間（cd）はこのファイルの中だけで持つ。
// 本体からは P.reset() / inPud(x,y) / fortune(x,y) / draw(g,dt) で触る。
// 読みこんだ瞬間には何も実行しない。本体の初期化中に WPUD(A) が1回だけ呼ばれる。
window.WPUD=function(A){
'use strict';
const {etone,noise,toast,store,checkBadges,pick,caveS,drawDino,flOpen,PLAYFL,FL,SPECIES,LUCK,ADV,TAU}=A;
let cd=0;
const pud=()=>A.caveBg&&A.caveBg.pud;
function inPud(x,y){const p=pud();if(!p)return false;const dx=(x-p.x)/(p.w*1.15),dy=(y-p.y)/(p.h*2.2);return dx*dx+dy*dy<=1}
function fortune(x,y){
 const p=pud();if(!p)return;const save=A.save;
 p.rip.push({x,y:p.y,r:0,big:1});p.rip.push({x,y:p.y,r:-.25,big:1});
 etone(330,.6,'sine',.12,0,true);etone(660,.3,'sine',.06,.03,true);noise(.2,900,300,.18);
 if(cd>0)return;
 cd=4;
 const op=PLAYFL.filter(i=>flOpen(i));const lf=FL[pick(op)].n;
 const un=SPECIES.filter(s=>!save.found[s.id]&&(s.id!=='cola'||flOpen(6))&&(s.id!=='matcha'||flOpen(7)));
 const hint=un.length&&Math.random()<.6?pick(un).h:pick(ADV);
 [784,988,1319,1568,1976].forEach((f,i)=>etone(f,.5,'sine',.05,.35+i*.09,true));
 const parts=A.parts;
 for(let i=0;i<14;i++){const a=-Math.PI*Math.random(),v=60+Math.random()*120;parts.push({x:x+(Math.random()-.5)*p.w,y:p.y,vx:Math.cos(a)*v*.5,vy:Math.sin(a)*v-60,l:1.2,c:2,star:1})}
 save.fort=(save.fort||0)+1;const nw=checkBadges();store();
 toast('🔮 泉のおつげ…「<b>'+pick(LUCK)+'</b>」<br><span style="font-size:13px">ラッキー味：<b>'+lf+'</b><br>'+hint+'</span>'+(nw.length?'<br>'+nw.join('<br>'):''));
}
function draw(g,dt){
 const p=pud();if(!p)return;const T=A.T;
 cd=Math.max(0,cd-dt);
 g.save();g.beginPath();g.ellipse(p.x,p.y,p.w,p.h,0,0,TAU);
 const gr=g.createLinearGradient(0,p.y-p.h,0,p.y+p.h);gr.addColorStop(0,'#1a2a52');gr.addColorStop(1,'#2c4a7a');g.fillStyle=gr;g.fill();
 g.clip();
 // 映りこみ（近くの恐竜・結晶）
 g.globalAlpha=.4;
 // 軽量化：映すのは水たまりに近い4ひきまで（恐竜が多くてもフレームが落ちないように）
 // 映るのは水たまりの「おく」に立つ子だけ。遠い子ほどうすく（手前の子や、はなれた子まで映ると、
 // 持ち主のいない逆さの恐竜が水に沈んでいるように見えた）
 const far=d=>(p.y-A.caveGround(d))/(caveS(d)*1.9),refl=A.caveD.filter(d=>{const f=far(d);return Math.abs(d.x-p.x)<=p.w*1.2&&f>-.02&&f<1});if(refl.length>4){refl.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));refl.length=4}
 for(const d of refl){const S=caveS(d);g.globalAlpha=.4*Math.min(1,(1-Math.max(0,far(d)))*1.6);
  // 逆さの絵は、その子の足もとの高さから下へのばす（いつも水たまりの上のはしから描いていたときは、
  // はなれて立つ子の足だけが、水の中にぽつんと見えていた）
  g.save();g.translate(d.x+Math.sin(T*2.2+d.x*.05)*1.5,A.caveGround(d)+d.jy*.3);g.scale(1,-.55);
  try{drawDino(g,d.dn,0,-d.dn.f.footY*S,S,{flip:d.dir<0,walk:0,t:T,keepAlpha:1,stand:1})}catch(e){}g.restore()}
 g.globalAlpha=1;
 // 水面のきらめき
 for(let i=0;i<6;i++){const xx=p.x+Math.sin(T*.7+i*2.1)*p.w*.7,yy=p.y+Math.sin(i*1.3)*p.h*.5;g.fillStyle='rgba(200,230,255,'+(.25+.2*Math.sin(T*3+i))+')';g.fillRect(xx-6,yy,12,1.5)}
 // 水たまりの中を歩く子の足もとに、小さな波紋（床の絵の上に足が乗っているだけに見えないように）
 for(const d of A.caveD){d.wt=(d.wt||0)-dt;if(d.wt>0||p.rip.length>9)continue;const gy=A.caveGround(d),dx=(d.x-p.x)/p.w,dy=(gy-p.y)/p.h;if(dx*dx+dy*dy>1||d.jy>2)continue;
  const go=!d.sleep&&(d.tgt!=null||d.rest<=0);d.wt=go?.45:1.8;p.rip.push({x:d.x,y:gy,r:.05})}
 // 波紋
 for(let i=p.rip.length-1;i>=0;i--){const r=p.rip[i];r.r+=dt*(r.big?.9:1.2);if(r.r>1){p.rip.splice(i,1);continue}if(r.r<0)continue;
  const rw=(r.big?p.w*1.1:p.w*.5)*r.r+3;g.strokeStyle='rgba(210,235,255,'+(1-r.r)*.7+')';g.lineWidth=1.4;g.beginPath();g.ellipse(r.x,r.y,rw,rw*p.h/p.w,0,0,TAU);g.stroke()}
 g.restore();
 g.strokeStyle='rgba(150,190,240,.35)';g.lineWidth=2;g.beginPath();g.ellipse(p.x,p.y,p.w,p.h,0,0,TAU);g.stroke();
}
return {reset:()=>{cd=0},inPud,fortune,draw};
};
