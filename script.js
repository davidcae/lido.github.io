'use strict';
const one=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const body=document.body, still=matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- hub ---------- */
const TAU=Math.PI*2;
const DISCS=3, SLOTS=DISCS*3, STEP=TAU/SLOTS, FRONT=-STEP/2, GAP=2.6; // each disc hangs on the ring three times; the picked one rests left of the mascot
const TIERS=[-.2,-.15,-.24];
const icons={
 prism:'M12 3L21 19H3Z M12 3V19 M12 11L21 19',
 space:'M12 3A9 9 0 1 0 21 12H12Z M15 2A8 8 0 0 1 22 9H15Z',
 volt:'M13 2L5 14H11L10 22L19 9H13Z',
 pictures:'M3 5H21V19H3Z M3 16L9 10L14 15L17 12L21 16',
 features:'M4 5H7V8H4Z M11 6.5H21 M4 11H7V14H4Z M11 12.5H21 M4 17H7V20H4Z M11 18.5H21',
 download:'M12 3V14 M7 10L12 15L17 10 M4 16V20H20V16',
 yummydev:'M4 7A3 3 0 0 1 10 7A3 3 0 0 1 4 7Z M14 7A3 3 0 0 1 20 7A3 3 0 0 1 14 7Z M2 20V17A5 5 0 0 1 12 17V20Z M12 20V17A5 5 0 0 1 22 17V20Z'
};
const sentences=s=>(s.match(/[^.!?]+[.!?]+(?=\s|$)/g)||[]).map(x=>x.trim());
const texts=(a,s)=>Array.from(a.querySelectorAll(s),e=>e.textContent);
/* the tower: one level per project, three discs on each, all read from the page below */
const levels=all('article[data-name]').map(a=>{
 const name=a.dataset.name, reel=Array.from(a.querySelectorAll('.shots a:not(.strip) img')), btn=a.querySelector('.btn');
 return{id:a.id,name,words:texts(a,'.tags li'),pick:0,pos:0,from:0,goal:0,discs:[
  {name,kind:a.dataset.kind,icon:a.id,reel,shot:reel[0],lines:[a.querySelector('.lead').textContent,...texts(a,'.copy>p:not(.lead):not(.links)').flatMap(sentences)]},
  reel.length?{name:'Pictures',kind:name,icon:'pictures',reel,shot:reel[1],sync:true,lines:reel.map(i=>i.alt+'.')}
   :{name:'Features',kind:name,icon:'features',reel,lines:Array.from(a.querySelectorAll('.list div'),d=>d.children[0].textContent+'. '+d.children[1].textContent+'.')},
  {name:'Download',kind:name+' '+a.querySelector('.plate').textContent.match(/[\d.]+/)[0],icon:'download',reel:[],link:btn,lines:texts(a,'details p').flatMap(sentences)}
 ]};
});
const N=levels.length;
let level=0, lev=0, nudge=0, nudgeTo=0; // lev is where the camera is, between levels while it travels
const lv=()=>levels[level], cur=()=>lv().discs[lv().pick];
const tower=one('.tower'), hub=one('.hub');
if(!matchMedia('(scripting:enabled)').matches)tower.classList.add('tall'); // browsers without that media query
const cv=one('#stage'), g=cv.getContext('2d'), ink=one('#ink'), t=ink.getContext('2d'); // lettering is smooth, on its own sharp layer
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let W,H,S,cx,cy,F,time=0,last=0,visible=true,noise=0;
const D=2.6;

function face(p,lit){ // etched disc: flat metal, mottled, with a barcode through the middle
 const c=make(104,76),x=c.getContext('2d'),etch=lit?'#06302c':'#14153c',pale=lit?'#c8efe2':'#a9addd';
 x.beginPath();x.ellipse(52,38,51,37,0,0,TAU);x.fillStyle=lit?'#3f9c8c':'#4a4e9c';x.fill();x.save();x.clip();
 x.fillStyle=lit?'#2a7a70':'#383b80';x.beginPath();x.ellipse(62,48,50,36,0,0,TAU);x.fill();
 x.fillStyle=lit?'#6cc4ae':'#7175bd';for(const [a,b,r] of [[24,20,9],[36,13,6],[17,31,5],[84,58,6]]){x.beginPath();x.ellipse(a,b,r*1.3,r*.8,-.5,0,TAU);x.fill()}
 x.fillStyle=pale;for(let i=0;i<32;i++){const l=i*3.4;if(l>30&&l<72)continue;const h=3+(i*7%5)*1.6;x.fillRect(l,40-h/2,i%3?1:2,h)}
 x.restore();
 x.save();x.translate(26,12);x.scale(2.16,2.16);x.lineJoin='round';const path=new Path2D(icons[p.icon]);
 x.strokeStyle=etch;x.lineWidth=4.2;x.stroke(path);x.fillStyle=lit?'#2a7a70':'#383b80';x.fill(path);x.strokeStyle=pale;x.lineWidth=1.5;x.stroke(path);x.restore();
 x.strokeStyle=etch;x.lineWidth=2;x.beginPath();x.ellipse(52,38,51,37,0,0,TAU);x.stroke();
 return c;
}
let band,bandInk;
function drawBand(){
 band=make(260,34);const x=band.getContext('2d'),f=x.createLinearGradient(0,0,260,0);
 f.addColorStop(0,'#3d3d4c');f.addColorStop(.35,'#74748a');f.addColorStop(.62,'#f3f3fa');f.addColorStop(.8,'#9a9aae');f.addColorStop(1,'#3d3d4c');
 x.fillStyle=f;x.beginPath();x.moveTo(0,12);x.lineTo(40,0);x.lineTo(220,0);x.lineTo(260,12);x.lineTo(260,22);x.lineTo(220,34);x.lineTo(40,34);x.lineTo(0,22);x.fill();
 const w=(bandInk=make(1040,136)).getContext('2d');w.scale(4,4);w.fillStyle='#15151f';w.font='30px "Lido Deck"';w.fillText('lido',138,27);
}
function drawDeck(n){
 const deck=make(190,56), x=deck.getContext('2d');
 x.fillStyle='#474cb4';x.beginPath();x.moveTo(0,0);x.lineTo(24,52);x.lineTo(166,52);x.lineTo(190,0);x.fill();
 x.fillStyle='#0a0b20';x.beginPath();x.moveTo(12,4);x.lineTo(30,46);x.lineTo(160,46);x.lineTo(178,4);x.fill();
 const deckInk=make(760,224), w=deckInk.getContext('2d');w.scale(4,4);w.font='22px "Lido Deck"';w.fillStyle='#f4ec7c';w.fillText('level',42,33);
 w.font='32px "Lido Deck"';w.fillStyle='#fff';w.fillText('0'+(n+1),106,37);
 return[deck,deckInk];
}

let snap=Math.round; // whole-pixel corners give the PlayStation wobble
const at=(x,y,z)=>{const k=F/(D-z);return[snap(cx+x*k),snap(cy+y*k),k]};
const onRing=(a,r,y)=>at(Math.sin(a)*r,y,Math.cos(a)*r);
function ring(r,y,rgb,w,front,tilt=0,phase=0,links=false){
 const n=56;g.lineCap='round';
 for(let i=0;i<n;i++){
  const a=i/n*TAU,b=(i+1)/n*TAU,z=Math.cos((a+b)/2);
  if(z>0!==front)continue;
  const p=onRing(a,r,y+Math.sin(a+phase)*tilt),q=onRing(b,r,y+Math.sin(b+phase)*tilt),l=.3+.7*(z+1)/2;
  g.strokeStyle=`rgb(${rgb.map(c=>c*l|0)})`;g.lineWidth=Math.max(1,w*p[2]);
  g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
  if(links&&i%14<2){g.lineWidth=Math.max(2,w*2.6*p[2]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();g.strokeStyle='#000';g.lineWidth=Math.max(1,w*.9*p[2]);g.stroke()}
 }
}
function wrap(tex,r,y,h,mid,span,front,to=g){ // wraps a texture around a ring, strip by strip
 const n=26,sw=tex.width/n;if(to!==g)snap=v=>v;
 for(let i=0;i<n;i++){
  const a=mid+(i/n-.5)*span,b=a+span/n;
  if(Math.cos(a)>0!==front)continue;
  const p=onRing(a,r,y),q=onRing(b,r,y),dx=q[0]-p[0],hh=h*p[2];
  if(front?dx<=0:dx>=0)continue;
  to.globalAlpha=front?1:.35;
  to.drawImage(tex,i*sw,0,sw,tex.height,Math.min(p[0],q[0]),p[1]-hh/2,Math.abs(dx)+(to===g?.7:0),hh);
 }
 to.globalAlpha=1;snap=Math.round;
}
function disc(f,a,y,size,dim,on){
 const c=Math.cos(a),p=onRing(a,1,y),w=Math.max(.06,Math.abs(c))*size*p[2],h=size*.73*p[2];
 g.save();g.transform(1,Math.sin(a)*Math.sign(c)*.12,0,1,p[0],p[1]);
 if(c<0||dim){
  g.fillStyle=dim&&c>0?'#2e326f':'#1a1b2c';g.beginPath();g.ellipse(0,0,w,h,0,0,TAU);g.fill();
  g.strokeStyle='#474a80';g.lineWidth=1;g.stroke();
 }else{
  g.drawImage(f[0],-w,-h,w*2,h*2);
  if(on){g.globalAlpha=body.classList.contains('paused')?1:.5+.5*Math.sin(time*4);g.drawImage(f[1],-w,-h,w*2,h*2)}
 }
 g.restore();
 return[p[0],p[1],w,h];
}

/* the mascot, holding a screen with the picked project. Her screen is a hole in the picture. */
const screen=make(96,72), sx=screen.getContext('2d',{willReadFrequently:true});
const body0=new Image(), eyes=new Image();
let poses=[], scale=0, her={x:0,y:0,k:1};
function pose(k,n){ // 0 open, 1 half, 2 closed, shrunk once per window size
 const c=make(Math.ceil(436*k)+12,Math.ceil(1070*k)+12),x=c.getContext('2d'),full=make(436,1070),f=full.getContext('2d');
 f.drawImage(body0,0,0);
 if(n){f.clearRect(122,110,120,50);f.drawImage(eyes,(n-1)*120,0,120,50,122,110,120,50)}
 x.imageSmoothingQuality='high';x.shadowColor='#2c8f80';x.shadowBlur=4;x.drawImage(full,6,6,436*k,1070*k);
 return c;
}
function mascot(){
 const phone=W*S<=820, k=phone?Math.min(H*.0009,W*.0021):H*.00132, x=Math.round(cx-k*200), y=Math.round(H*(phone?.2:.085)+Math.sin(Math.floor(time*8)/8*1.2)*.8-(lev-level)*H*.03);
 if(!body0.naturalWidth||!eyes.naturalWidth)return k*200;
 if(scale!==k){scale=k;poses=[0,1,2].map(n=>pose(k,n))}
 const b=time%5.2, turning=pt>.2&&pt<1, n=mode==='leave'?1:turning?(pt<.32||pt>.86?1:2):b>5.14||b>4.9&&b<4.98?1:b>4.9?2:0;
 const lean=turning?[0,1,2,2,1,0][Math.floor((pt-.2)*7.5)%6]*turnDir:0;
 g.save();g.transform(1,0,lean*.012,1,-lean*.012*H,0);
 her={x:x+k*121,y:y+k*414,k};
 g.save();g.transform(k*158/96,k*8/96,-k*6/72,k*136/72,x+k*42,y+k*344);g.drawImage(screen,0,0);g.restore();
 g.drawImage(poses[n],x-6,y-6);g.restore();
 return k*205;
}
for(const [i,src] of [[body0,'mascot.webp'],[eyes,'mascot-blink.webp']]){i.onload=()=>{scale=0;if(W&&body.classList.contains('paused'))frame()};i.src=src}
for(const {shot:i} of levels.flatMap(l=>l.discs))if(i){i.loading='eager';i.addEventListener('load',()=>{if(W&&body.classList.contains('paused'))frame()})}
function drawScreen(){
 const img=cur().shot;
 sx.fillStyle='#070820';sx.fillRect(0,0,96,72);
 if(img&&img.complete&&img.naturalWidth){
  const k=Math.max(96/img.naturalWidth,72/img.naturalHeight),w=img.naturalWidth*k,h=img.naturalHeight*k;
  sx.drawImage(img,(96-w)/2,(72-h)/2,w,h);
 }else{
  sx.save();sx.translate(26,14);sx.scale(1.85,1.85);sx.strokeStyle='#2bb389';sx.lineWidth=1.4;sx.stroke(new Path2D(icons[cur().icon]));sx.restore();
 }
 if(noise>0){
  const d=sx.getImageData(0,0,96,72);
  for(let i=0;i<d.data.length;i+=4)if(Math.random()<noise){const n=Math.random()*200;d.data[i]=n*.7;d.data[i+1]=n*.8;d.data[i+2]=n}
  sx.putImageData(d,0,0);
 }
 sx.fillStyle='#0002';for(let y=0;y<72;y+=2)sx.fillRect(0,y,96,1);
 sx.fillStyle='#aab2ff22';sx.fillRect(0,time*14%72,96,5);
}

const rnd=(a,b)=>a+Math.random()*(b-a);
const streaks=Array.from({length:34},()=>({a:rnd(0,TAU),y:rnd(-1.3,1.3),r:rnd(.6,3),l:rnd(.1,.5),v:rnd(.15,.6),c:['#8a8a96','#1a8f8a','#2b2bb0'][Math.random()*3|0]}));
const orbs=[0,2.1,4.2].map(o=>({o,y:rnd(-.4,.4),r:rnd(1.15,1.4)}));

function floor(l,y,low,front){
 const turn=(l.goal-l.pos)*STEP, spin=FRONT-l.pos*STEP, da=.42+turn, ba=(W*S<=820?.42:-.5)+turn*1.5, here=l===lv();
 let spot;
 ring(1.02,y-.86,[44,44,58],.008,front,0,0,true);
 if(!front)ring(.98,y-.3,[40,40,56],.006,front,0,0,true);
 ring(1.02,y+.86,[44,44,58],.008,front,0,0,true);
 ring(1.05,y-.46,[84,88,196],.013,front);
 ring(1,y+low,[96,96,116],.014,front,0,0,true);
 wrap(l.deck[0],1.05,y-.425,.115,da,.44,front);wrap(band,1,y+low,.085,ba,.95,front);
 if(front){wrap(l.deck[1],1.05,y-.425,.115,da,.44,true,t);wrap(bandInk,1,y+low,.085,ba,.95,true,t)}
 for(const [h,o] of [[-.74,.3],[.72,.1]])for(let i=0;i<7;i++){const a=o+i*TAU/7-time*.06;if(Math.cos(a)>0===front&&(!front||Math.abs(Math.sin(a))>.5))disc(null,a,y+h,.05,true)}
 const order=Array.from({length:SLOTS},(_,i)=>[i,spin+i*STEP]).filter(e=>Math.cos(e[1])>0===front).sort((a,b)=>Math.cos(a[1])-Math.cos(b[1]));
 for(const [i,a] of order){
  const on=here&&i===((l.goal%SLOTS)+SLOTS)%SLOTS,q=disc(l.discs[i%DISCS].face,a,y+TIERS[i%DISCS],.115,false,on);
  if(front&&here&&Math.abs(y)<.5)hits[i]=q;
  if(on)spot=q;
 }
 return spot;
}
function scene(){
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H);
 const glow=g.createLinearGradient(0,cy-H*.24,0,cy+H*.24);
 glow.addColorStop(0,'#00000a00');glow.addColorStop(.49,'#0b0b3c');glow.addColorStop(.5,'#2c2c86');glow.addColorStop(.51,'#0b0b3c');glow.addColorStop(1,'#00000a00');
 g.fillStyle=glow;g.fillRect(0,cy-H*.24,W,H*.48);
 for(const s of streaks){
  const y=((s.y-lev*GAP+1.3)%2.6+2.6)%2.6-1.3,r=.6+(s.r+time*s.v)%2.6,p=at(Math.sin(s.a)*r,y,Math.cos(s.a)*r*.6-.7),q=at(Math.sin(s.a)*(r+s.l),y*1.06,Math.cos(s.a)*(r+s.l)*.6-.7);
  g.strokeStyle=s.c;g.lineWidth=1;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke();
 }
 const low=W*S<=820?.62:.4; // keep the silver band below her screen on phones
 const near=levels.map((l,i)=>[l,(i-lev)*GAP]).filter(e=>Math.abs(e[1])<(W*S<=820?3:2.4));
 let spot;
 hits.fill(null);
 for(const front of [false,true]){
  if(front)half=mascot();
  else for(const x of [-.5,-.33,.33,.38,.55]){const p=at(x,0,-.5);g.fillStyle='#34343c';g.fillRect(p[0]|0,0,1,H)}
  if(!front)ring(.62,.17,[58,128,118],.008,front,.03,time*.7);
  for(const [l,y] of near)spot=floor(l,y,low,front)||spot;
  for(const o of orbs){
   const a=o.o+time*.35;if(Math.cos(a)>0!==front)continue;
   const p=onRing(a,o.r,o.y+Math.sin(time*.5+o.o)*.3),r=.12*p[2],f=g.createRadialGradient(p[0],p[1],0,p[0],p[1],r);
   f.addColorStop(0,'#fffbe0');f.addColorStop(.15,'#f0d878');f.addColorStop(.4,'#8a702c66');f.addColorStop(1,'#0000');
   g.fillStyle=f;g.fillRect(p[0]-r,p[1]-r,r*2,r*2);
  }
 }
 controls();
 if(spot)callout(spot);
 return spot;
}
let half=0;
const hits=[], tag=one('#pick-kind');

/* ---------- how the disc game moves ----------
   hub:   letters fold into the first one, it flies to the next disc, then they unfold
   leave: the picked disc flies to her screen and shatters
   load:  spotlight and dotted bar while "the disc" is read
   movie: crosshair, blocky video, keywords, dot meter and subtitles */
let mode='hub', mt=0, pt=9, turnDir=1, oldName='', loadWord='Boot', loadFor=2.4, afterLoad=()=>{};
const clamp=v=>Math.max(0,Math.min(1,v)), smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const slide=()=>pt<.25?smooth(pt/.25):pt<1.05?1:1-smooth((pt-1.05)/.3);
function setMode(m){mode=m;mt=0;hub.dataset.mode=m;one('.pick').hidden=m!=='hub';one('.movie').hidden=m!=='movie';if(m==='hub'&&W)measure()}
const nameSize=()=>W*S>820?16:13;
function letters(name,x,y,open,lag){ // lag(i) shifts a letter while the name is flying
 t.font=nameSize()+'px "Lido Deck"';let off=0;
 const p=[...name].map((c,i)=>{const o=off;off+=t.measureText(c).width;const [lx,ly]=lag?lag(i):[x,y];return[c,lx+o*open,ly]});
 t.lineJoin='round';t.lineWidth=2.4;t.strokeStyle='#000';
 for(let i=p.length-1;i>=0;i--){const [c,a,b]=p[i];t.strokeText(c,a,b);t.fillStyle=i?'#f4ec7c':'#f09a30';t.fillText(c,a,b)}
}
const wide=s=>{t.font=nameSize()+'px "Lido Deck"';return t.measureText(s).width};
let nameAt=[0,0];
function callout(p){
 const now=cur().name, x=clampX(p[0]-wide(now)/2,now), y=p[1]+p[3]+nameSize()+2, s=slide();
 if(W*S>820){
  const ly=Math.round(y+5)+.5, o=Math.round(s*W*.5);
  g.strokeStyle='#8d95d8';g.lineWidth=1;g.beginPath();g.moveTo(-o,ly);g.lineTo(cx-half-o,ly);g.moveTo(cx+half+o,ly);g.lineTo(W*.86+o,ly);g.lineTo(W*.86+7+o,ly+7);g.lineTo(W+o,ly+7);g.stroke();
 }
 if(pt<.3)return letters(oldName||now,nameAt[0],nameAt[1],1-smooth(pt/.25));
 if(pt<1.05){
  const [ox,oy]=nameAt;
  return letters(now,x,y,0,i=>{const k=smooth((pt-.3-i*.035)/.45);return[ox+(x-ox)*k,oy+(y-oy)*k-Math.sin(k*Math.PI)*8]});
 }
 nameAt=[x,y];letters(now,x,y,smooth((pt-1.05)/.25));
}
const clampX=(x,t)=>Math.max(4,Math.min(W-wide(t)-4,x));

function leaving(p){
 const k=smooth(mt/.45), tx=her.x, ty=her.y;
 if(mt<.5&&p){
  const x=p[0]+(tx-p[0])*k,y=p[1]+(ty-p[1])*k-Math.sin(k*Math.PI)*18,q=1+k*.5, spin=Math.cos(k*TAU);
  g.drawImage(cur().face[1],x-p[2]*q*Math.abs(spin),y-p[3]*q,p[2]*2*q*Math.abs(spin)+1,p[3]*2*q);
 }else{
  const t=mt-.5, f=cur().face[0], n=9;
  if(t<.1){g.fillStyle='#eafff8';g.beginPath();g.ellipse(tx,ty,62*her.k*1.3,50*her.k*1.3,0,0,TAU);g.fill()}
  for(let i=0;i<n;i++){ // triangular pieces of the disc
   const a=i/n*TAU+.4, d=t*(95+i%3*45), x=tx+Math.cos(a)*d, y=ty+Math.sin(a)*d*.7+t*t*60, z=16+t*24;
   g.save();g.translate(x|0,y|0);g.rotate(a+t*(i%2?7:-6));g.scale(Math.cos(t*9+i),1);
   g.beginPath();g.moveTo(-z*.6,z*.5);g.lineTo(z*.7,z*.2);g.lineTo(-z*.1,-z*.7);g.closePath();g.fillStyle='#4a4e9c';g.fill();g.clip();
   g.drawImage(f,(i*23)%60,(i*17)%36,40,40,-z,-z,z*2,z*2);g.restore();
  }
 }
}

const egg=make(190,170);{const x=egg.getContext('2d'),d=x.createImageData(190,170);
 for(let i=0;i<190*170;i++){const a=(i%190-95)/92,b=((i/190|0)-85)/82,r=Math.hypot(a+b*.12,b*1.02),v=r<1?(1-r*.55)*70+Math.random()*34*(r+.3):0;d.data.set([v,v,v,Math.random()<(1-r)*7?255:0],i*4)}x.putImageData(d,0,0)}
const mark=new Path2D('M-22 34C-6 22 4 8 -2 -8C-6 -20 2 -30 12 -38C8 -28 4 -20 8 -8C14 10 2 26 -22 34Z');
function loader(){
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 const phone=W*S<=820, ex=W*(phone?.5:.4)+Math.sin(mt*.9)*10, ey=H*.42, turn=Math.cos(mt*2.1);
 g.drawImage(egg,ex-95,ey-85);
 t.fillStyle='#4a4c74';t.font='9px "Lido Deck"';
 ['lido system disc','track '+String(level*DISCS+lv().pick+2).padStart(2,'0')+' '+cur().name.toLowerCase(),'','keep this disc away','from sun and dust'].forEach((s,i)=>{if(!phone)t.fillText(s,ex+60,ey-20+i*13)});
 for(const [dx,dy,k,c] of [[16+turn*8,22,1.5,'#060606'],[0,0,1.15,'#f4f4f4']]){
  t.save();t.translate(ex-8+dx,ey+dy);t.scale(turn*k||.02,k);t.fillStyle=c;t.fill(mark);t.font='20px "Lido Deck"';t.fillText('li',12,-6);t.fillText('do',14,12);t.restore();
 }
 g.strokeStyle='#8a8a96';g.lineWidth=1;g.strokeRect(W-82.5,24.5,70,16);t.font='9px "Lido Deck"';t.fillStyle='#f09a30';t.fillText('lido',W-76,35.5);t.fillStyle='#8d92bd';t.fillText('CD-ROM',W-53,35.5);
 const bx=phone?14:W*.22, by=H-(phone?66:44), tw=phone?0:78, bw=phone?W-28:W*.46;
 t.fillStyle='#e6e6ea';t.font='20px "Lido Deck"';t.fillText(loadWord,bx,by+(phone?-8:9));
 g.strokeStyle='#8d92bd';g.beginPath();g.roundRect(bx+tw+.5,by-.5,bw,10,5);g.stroke();
 const step=Math.floor(mt*9)%Math.floor(bw/8+6);
 for(let i=0;i<6;i++){const q=bx+tw+5+(step-i)*8;if(q>bx+tw+3&&q<bx+tw+bw-4)poly(['#6f78ff','#4a52ff','#3b41d0','#2c31a0','#202474','#16184c'][i],q-2,by+5,q,by+3,q+2,by+5,q,by+7)}
}

/* the movie: each project's pictures, squeezed through a slow disc */
const vid=make(160,120), vx=vid.getContext('2d'), raw=make(160,120), rx=raw.getContext('2d'), tiny=make(20,15), ty0=tiny.getContext('2d');
let reel=[], lines=[], words=[], lineNo=0, lineAt=0, meter=[4,7], lastShot=-1, lastVid=0;
function openMovie(){
 const c=cur(), d=one('#details');
 reel=c.reel;reel.forEach(i=>{i.loading='eager'});lines=c.lines;words=lv().words;
 d.textContent=c.link?'Get it':'Details';d.href=c.link?c.link.href:'#'+lv().id;d.target=c.link?c.link.target:'';d.rel='noopener noreferrer';
 lineNo=-1;lineAt=0;lastShot=-1;
 vx.fillStyle='#000';vx.fillRect(0,0,160,120);
 setMode('movie');nextLine();one(c.link?'#back-hub':'#details').focus({preventScroll:true}); // a second Enter must not start a download
}
function nextLine(){
 if(lineNo>=lines.length)return;
 lineNo++;lineAt=mt;one('#subtitle').textContent=lines[lineNo]||'';if(lines[lineNo])sound.line();
}
function videoFrame(){
 if(time-lastVid<.085)return;lastVid=time;
 const sync=cur().sync, n=!reel.length?0:sync?Math.min(Math.max(lineNo,0),reel.length-1):Math.floor(mt/3.4)%reel.length, img=reel[n], age=sync?(lineNo<reel.length?mt-lineAt:3.4):mt%3.4, cutNow=n!==lastShot||!reel.length&&age<.1;lastShot=n;
 rx.fillStyle='#05060f';rx.fillRect(0,0,160,120);
 if(img&&img.complete&&img.naturalWidth){
  const w=img.naturalWidth,h=img.naturalHeight,z=1.04+Math.min(age,4)*.05,k=Math.max(160/w,120/h)*z,o=(n%2?1:-1)*age*2;
  rx.drawImage(img,80-w*k/2+o,60-h*k/2,w*k,h*k);
 }else if(body0.naturalWidth){ // no pictures yet: she fills in
  const f=rx.createLinearGradient(0,0,160,120);f.addColorStop(0,'#0c2a2a');f.addColorStop(1,'#0a0b30');rx.fillStyle=f;rx.fillRect(0,0,160,120);
  for(let i=0;i<4;i++){const x=(20+i*38+Math.sin(mt+i)*4)|0;rx.globalAlpha=.35+.6*(Math.floor(mt*2)%4===i);rx.drawImage(cur().face[i%2],x-14,20,44,32)}
  rx.globalAlpha=1;rx.drawImage(body0,60,0,300,300,38,34-age*2,96,96);
 }
 if(cutNow||age<.25){ty0.drawImage(raw,0,0,20,15);vx.imageSmoothingEnabled=false;vx.drawImage(tiny,0,0,160,120)}
 const keep=age<.6?.55:.16; // blocks that arrive late stay on screen
 for(let y=0;y<120;y+=8)for(let x=0;x<160;x+=8)if(age>=.25&&Math.random()>keep)vx.drawImage(raw,x,y,8,8,x,y,8,8);
}
const cubes=[[-1,-.6,0],[0,-.8,.5],[1,-.5,-.2],[-.7,.5,.4],[.3,.35,-.5],[1.1,.6,.4],[0,1.3,.1]];
function drawCubes(ox,oy,s){
 const a=Math.floor(time*12)/12*.5, faces6=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[4,5,1,0],[3,2,6,7]], out=[];
 cubes.forEach((c,i)=>{
  const t=a+i*.35, rot=([x,y,z])=>{const u=x*Math.cos(t)+z*Math.sin(t),w=z*Math.cos(t)-x*Math.sin(t),b=.5+i*.1;return[u,y*Math.cos(b)-w*Math.sin(b),w*Math.cos(b)+y*Math.sin(b)]};
  const v=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]].map(q=>{const [x,y,z]=rot(q.map(n=>n*.5)),k=s*4/(4.6-z-c[2]);return[Math.round(ox+(x+c[0])*k),Math.round(oy+(y+c[1])*k),z+c[2]]});
  faces6.forEach((f,n)=>{const q=f.map(m=>v[m]);if((q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])>0)out.push([q[0][2]+q[2][2],q,[96,60,40,74,118,28][n]])});
 });
 out.sort((p,q)=>p[0]-q[0]).forEach(([,q,l])=>{g.fillStyle=`rgb(${l},${l+6},${l+12})`;g.beginPath();q.forEach(p=>g.lineTo(p[0],p[1]));g.fill()});
}
function khaki(x,y,w,s,k){
 if(k<=0||!s)return;w=Math.round(w*Math.min(1,k*2));
 poly('#a5a27c',x+3,y,x+w-3,y,x+w,y+3,x+w,y+10,x+w-3,y+13,x+3,y+13,x,y+10,x,y+3);
 t.fillStyle='#0c0c0c';t.font='9.5px "Lido Deck"';t.fillText(s.slice(0,Math.floor(k*s.length)),x+6,y+9.7);
}
function movie(){
 g.fillStyle='#000';g.fillRect(0,0,W,H);
 const phone=W*S<=820, vw=Math.round(phone?W-34:Math.min(W*.46,H*.86)), vh=Math.round(vw*.75), x=Math.round(phone?26:W*.36), y=Math.round(phone?H*.3:H*.26), lx=phone?52:Math.round(W*.32), k=smooth(mt/.5);
 g.fillStyle='#77777f';g.fillRect(lx,H/2-H/2*k,1,H*k);g.fillRect(W/2-W/2*k,y-16,W*k,1);
 if(mt>.45){videoFrame();const s=clamp((mt-.45)/.5);g.save();g.beginPath(); // opens in strips
  for(let i=0;i<5;i++){const a=x+i*vw/5,f=clamp(s*2-i*.2);g.rect(Math.round(a),y+Math.round(vh*(1-f)/2),Math.ceil(vw/5*f),Math.round(vh*f))}g.clip();g.imageSmoothingEnabled=false;g.drawImage(vid,x,y,vw,vh);g.imageSmoothingEnabled=true;g.restore()}
 if(Math.floor(time*10)!==Math.floor((time-.05)*10)){const talk=lineNo>=0&&lineNo<lines.length&&mt-lineAt<lines[lineNo].length*.05;meter=meter.map((m,i)=>Math.max(0,Math.min(1,talk?.35+Math.random()*(i?.45:.6):m*.8)))}
 for(let c=0;c<2;c++){const n=Math.floor(H/11);for(let i=0;i<n;i++){const on=i/n<meter[c];if(!on)continue;g.fillStyle=c?'#7a5638':'#8c4708';g.beginPath();g.arc(c*12+2,H-5-i*11,4.4,0,TAU);g.fill()}}
 khaki(phone?34:Math.round(W*.19),y-22,phone?120:92,words[0],(mt-.7)*1.6);
 khaki(phone?66:x+Math.round(vw*.42),y+vh+(phone?-7:-9),110,words[1],(mt-1.6)*1.6);
 khaki(phone?48:x+Math.round(vw*.1),phone?y+vh+14:Math.round(H*.13),110,words[2],(mt-2.6)*1.6);
 if(phone)drawCubes(38,H-58,13);else drawCubes(Math.round(W*.15),Math.round(H*.68),22);
 const w=Math.round(phone?150:168), bx=W-w, by=12+(phone?20:14), part=clamp((lineNo+1)/lines.length);
 bar(bx,by,w,0,Math.max(1,Math.round(part*9)),(q)=>bx+12+q*(w-34)/9,9,cur().name);
 const said=lines[lineNo];if(said&&mt-lineAt>1.3+said.length*.052)nextLine();
}
function frame(){
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
 t.setTransform(1,0,0,1,0,0);t.clearRect(0,0,ink.width,ink.height);t.setTransform(ink.width/W,0,0,ink.height/H,0,0);
 if(mode==='load')loader();
 else if(mode==='movie')movie();
 else{drawScreen();const p=scene();if(mode==='leave')leaving(p)}
}
function load(word,seconds,then){loadWord=word;loadFor=seconds;afterLoad=then;setMode('load');sound.seek(seconds)}
function insert(){setMode('leave');sound.fly()}
function skip(){if(mode==='leave')load('Read',1.5,openMovie);else if(mode==='load'){sound.hush();afterLoad()}else if(mode==='movie')nextLine()}
function toHub(){one('#subtitle').textContent='';oldName='';pt=1.05;noise=1;setMode('hub');one('#go').focus({preventScroll:true})}

/* made with oscillators, off until asked for */
const sound=(()=>{
 let c,out,hum,on=false,seekGain;
 const tone=(f,d,v=.08,type='square',to=f,when=0)=>{if(!on)return;const t=c.currentTime+when,o=c.createOscillator(),a=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(out);o.start(t);o.stop(t+d)};
 const hiss=(d,f,v,when=0,to=out)=>{if(!on)return;const t=c.currentTime+when,n=c.createBufferSource(),b=c.createBuffer(1,Math.ceil(d*11025),11025),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;n.buffer=b;const l=c.createBiquadFilter(),a=c.createGain();l.type='bandpass';l.frequency.value=f;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(l).connect(a).connect(to);n.start(t)};
 return{
  toggle(){
   if(!c){c=new AudioContext();out=c.createGain();out.gain.value=.7;out.connect(c.destination);hum=c.createGain();hum.gain.value=.035;const l=c.createBiquadFilter();l.frequency.value=190;for(const f of [55,55.6,82.4]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(l);o.start()}l.connect(hum).connect(out)}
   on=!on;on?c.resume():c.suspend();if(on)tone(660,.12);return on;
  },
  rest(quiet){if(on)quiet?c.suspend():c.resume()},
  move(){tone(880,.05,.05);tone(440,.35,.04,'triangle',990,.3);tone(1320,.06,.04,'square',1320,1.05)},
  fly(){tone(300,.45,.06,'triangle',1200);hiss(.5,3200,.3,.5);[0,1,2,3].forEach(i=>tone(1900-i*260,.12,.04,'square',900,.5+i*.05))},
  seek(s){if(!on)return;seekGain=c.createGain();seekGain.connect(out);for(let t=0;t<s;t+=.11+Math.random()*.16)hiss(.05,900+Math.random()*1500,.35,t,seekGain)},
  hush(){if(seekGain){seekGain.disconnect();seekGain=null}},
  line(){tone(520,.04,.05);tone(780,.05,.04,'square',780,.05)}
 };
})();

/* controls: the metal is drawn in the scene, the real buttons sit on top of it */
let deckBox;
function measure(){
 if(mode!=='hub')return;
 const o=hub.getBoundingClientRect(), r=one('.deck').getBoundingClientRect();
 deckBox={x:Math.round((r.left-o.left)/S),y:Math.round((r.top-o.top)/S),w:Math.round(r.width/S)};
}
function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(Math.round(p[i]),Math.round(p[i+1]));g.fill()}
function steel(x,w,...c){const f=g.createLinearGradient(x,0,x+w,0);c.forEach((k,i)=>f.addColorStop(i/(c.length-1),k));return f}
function bar(x,y,w,shift,lit,dotX,count,text){ // the steel bar with its hanging tag, used by the hub and the movie
 const r=x+w, o=Math.round(shift), h=x+w*.5+o, e=r+o, RIM='#8d92bd', BLACK='#03030c';
 poly(RIM,h,y+27,h+4,y+23,e,y+23,e,y+42,h+11,y+42,h,y+32);
 poly(BLACK,h+2,y+28,h+5,y+25,e,y+25,e,y+41,h+12,y+41,h+2,y+31);
 poly(steel(x+w*.64,w*.36,'#8f97d2','#5c78b0','#3d5a8c'),x+w*.64,y+23,x+w*.64+3,y+17,r,y+17,r,y+24,x+w*.64,y+24);
 poly(steel(r-w*.16,w*.16,'#4a6496','#7088bc','#34507f'),r-w*.16,y+5,r-w*.16+8,y-3,r,y-3,r,y+20,r-8,y+20,r-8,y+5);
 poly(steel(x,w*.5,'#27406c','#46659a','#8a90c8'),x+1,y+5,x+5,y,x+w*.5,y,x+w*.5+4,y+5);
 poly(RIM,x,y+7,x+3,y+4,r-5,y+4,r-3,y+6,r-3,y+16,r-5,y+18,x+3,y+18,x,y+15);
 poly(BLACK,x+1,y+8,x+4,y+5,r-6,y+5,r-4,y+7,r-4,y+15,r-6,y+17,x+4,y+17,x+1,y+14);
 t.clearRect(x-1,y-4,w+2,48);
 for(let i=0;i<count;i++){
  const c=Math.round(dotX(i)), m=y+11, d=(q,k)=>poly(k,c-q,m,c,m-q,c+q,m,c,m+q);
  if(i>=lit){d(4,'#15173f');continue}
  d(5,'#1b1d6e');d(4,i===lit-1?'#4a52ff':'#2f33a8');if(i===lit-1){g.fillStyle='#8f97ff';g.fillRect(c-1,m-1,2,2)}
 }
 if(text){t.font='11px "Lido Deck"';t.fillStyle='#26a07c';t.fillText(text,h+17,y+37)}
}
function controls(){
 if(mode!=='hub')return;
 const {x,y,w}=deckBox, t=x+w*.5, s=slide()*w*.55, b=all('#slots button');
 poly('#8d92bd',x,y+23,t-13,y+23,t-4,y+32,t-4,y+35,t-11,y+42,x+6,y+42,x,y+36);
 poly('#03030c',x+1,y+24,t-13,y+24,t-5,y+32,t-5,y+35,t-12,y+41,x+6,y+41,x+1,y+36);
 bar(x,y,w,s,lv().pick+1,i=>x+(b[i].offsetLeft+b[i].offsetWidth/2)/S,DISCS);
 if(pt>.3&&tag.textContent!==cur().kind)tag.textContent=cur().kind;
 tag.style.transform=`translateX(${Math.round(s)*S}px)`;
}
function tick(now){
 requestAnimationFrame(tick);
 if(now-last<48||!visible||body.classList.contains('paused'))return;
 const dt=Math.min(.3,(now-last)/1000);last=now;time+=dt;
 mt+=dt;pt+=dt;const l=lv();l.pos=l.from+(l.goal-l.from)*smooth((pt-.3)/.65);
 lev+=(level+(time<nudge?nudgeTo:0)-lev)*(1-Math.exp(-dt*6));noise=Math.max(0,noise-dt*1.6);
 if(mode==='leave'&&mt>1.05)load('Read',1.5,openMovie);
 else if(mode==='load'&&mt>loadFor)afterLoad();
 frame();
}
let was='';
function size(){
 const w=hub.clientWidth,h=hub.clientHeight;
 if(was===(was=w+'x'+h+'x'+devicePixelRatio))return; // phones resize as the address bar hides
 S=Math.max(2,Math.round(h/330));if(w<=820)S=2;
 W=cv.width=Math.ceil(w/S);H=cv.height=Math.ceil(h/S);
 hub.style.setProperty('--s',S);measure();
 cv.style.width=W*S+'px';cv.style.height=H*S+'px';
 const px=Math.min(2,devicePixelRatio||1);ink.width=W*S*px;ink.height=H*S*px;ink.style.width=cv.style.width;ink.style.height=cv.style.height;
 cx=W/2;cy=H*(w<=820?.43:.5);F=Math.min(W*(w<=820?.6:.42),H*.6)/.417;
 frame();
}
const paused=()=>body.classList.contains('paused');
function refresh(){
 const c=cur(), l=lv();
 one('#go').href='#'+l.id;one('#go').setAttribute('aria-label',c===l.discs[0]?'Open '+c.name:'Open '+c.name+', '+l.name);
 all('#slots button').forEach((b,n)=>{b.title=l.discs[n].name;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(n===l.pick))});
 all('.floors button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===level)));
 noise=1;if(W)measure();
 if(paused())settle();
}
function settle(){const l=lv();l.pos=l.from=l.goal;lev=level;pt=9;noise=0;tag.textContent=cur().kind;if(W)frame()}
const say=()=>{one('#pick-live').textContent=lv().name+', '+cur().name};
function choose(i,turns=i-lv().pick){
 if(mode!=='hub')return;
 const l=lv();if(pt>=1.05)oldName=cur().name;
 l.from=l.pos;l.goal+=turns;turnDir=Math.sign(turns)||1;pt=turns?0:9;l.pick=(i%DISCS+DISCS)%DISCS;
 refresh();sound.move();say();
}
/* scrolling rides the tower: the hub stays pinned while the page passes its levels */
const rise=()=>(tower.offsetHeight-hub.offsetHeight)/(N-1);
const goLevel=n=>scrollTo(0,Math.round(tower.offsetTop+n*rise()));
function ride(){
 const raw=Math.max(0,Math.min(N-1,(scrollY-tower.offsetTop)/rise())), n=Math.round(raw);
 nudgeTo=(raw-n)*.3;nudge=time+.35;
 if(n===level)return;
 const gone=hub.getBoundingClientRect().bottom<innerHeight*.3;
 if(mode!=='hub'){const held=one('.movie').contains(document.activeElement);sound.hush();one('#subtitle').textContent='';setMode('hub');if(held)one('#go').focus({preventScroll:true})}
 if(pt>=1.05)oldName=cur().name;
 const l=lv();l.pos=l.from=l.goal;level=n;turnDir=0;pt=0;refresh();
 if(!gone){sound.move();say()}
}
addEventListener('scroll',ride,{passive:true});
function motion(stop){
 body.classList.toggle('paused',stop);
 one('#motion').textContent=stop?'Play':'Pause';one('#motion').setAttribute('aria-label',stop?'Play motion':'Pause motion');
 sound.rest(stop);
 if(stop&&W){if(mode==='leave'||mode==='load')setMode('hub');settle()}
}
for(let i=0;i<DISCS;i++){const b=document.createElement('button');b.onclick=()=>choose(i);one('#slots').append(b)}
levels.forEach((l,i)=>{const s=document.createElement('i');s.className='stop';s.style.top=i*60+'svh';tower.append(s)});
document.documentElement.classList.add('ride'); // only now: without the stops the browser would snap past the hub
levels.forEach((l,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1);b.title=l.name;b.setAttribute('aria-label','Level '+(i+1)+', '+l.name);b.onclick=()=>goLevel(i);one('.floors').append(b)});
one('#prev').onclick=()=>choose(lv().pick-1,-1);
one('#next').onclick=()=>choose(lv().pick+1,1);
one('#go').onclick=e=>{
 if(mode!=='hub'||body.classList.contains('paused')||e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();insert();
};
one('#back-hub').onclick=toHub;
one('#details').onclick=()=>{setTimeout(()=>{pt=1.05;setMode('hub')},0)};
one('#sound').onclick=e=>{const on=sound.toggle();e.currentTarget.textContent=on?'Sound on':'Sound off'};
document.addEventListener('visibilitychange',()=>sound.rest(document.hidden||body.classList.contains('paused')));
document.addEventListener('keydown',e=>{
 const free=e.target===body, r=hub.getBoundingClientRect();
 if(!free&&!hub.contains(e.target)||one('dialog').open||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||r.bottom<innerHeight-1)return;
 if(e.key==='Escape'&&mode==='movie')return toHub();
 if(e.key==='Enter'&&free&&!e.repeat)return mode==='hub'?one('#go').click():skip();
 if(mode!=='hub')return;
 if(e.key==='ArrowLeft')choose(lv().pick-1,-1);
 if(e.key==='ArrowRight')choose(lv().pick+1,1);
 const n=level+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0);
 if(n!==level&&levels[n]){e.preventDefault();goLevel(n)}
});
/* one swipe, one move: up and down ride a single level however hard the flick, sideways turns the ring */
let down=null;
hub.addEventListener('pointerdown',e=>{if(e.isPrimary)down={x:e.clientX,y:e.clientY,moved:false}});
hub.addEventListener('pointermove',e=>{
 if(!down||down.moved||e.pointerType!=='touch'||!e.isPrimary)return;
 const dx=e.clientX-down.x, dy=e.clientY-down.y;
 if(Math.abs(dy)<Math.abs(dx))return;
 nudgeTo=Math.max(-.3,Math.min(.3,-dy/200));nudge=time+.2; // the tower gives a little before it lets go
 if(Math.abs(dy)<45)return;
 down.moved=true;nudge=0;
 const n=level+(dy<0?1:-1);
 if(levels[n])goLevel(n);else if(dy<0)one('.rest').scrollIntoView({behavior:still.matches?'auto':'smooth'});
});
hub.addEventListener('pointercancel',()=>{down=null});
hub.addEventListener('pointerup',e=>{
 if(!down||!e.isPrimary)return;
 const {x:startX,moved}=down, dx=e.clientX-startX;down=null;
 if(moved||e.target!==cv&&e.pointerType!=='touch')return;
 if(Math.abs(dx)>40)return mode==='hub'?choose(lv().pick-Math.sign(dx),-Math.sign(dx)):undefined;
 if(e.target!==cv)return;
 if(mode!=='hub')return skip();
 const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/S,y=(e.clientY-r.top)/S;
 const hit=hits.findIndex(h=>h&&((x-h[0])/h[2])**2+((y-h[1])/h[3])**2<1);
 if(hit<0)return;
 const turns=((hit-lv().goal)%SLOTS+SLOTS*1.5)%SLOTS-SLOTS/2;
 if(turns)choose(lv().pick+turns,turns);else one('#go').click();
});
one('#motion').onclick=()=>motion(!body.classList.contains('paused'));
new IntersectionObserver(e=>{visible=e[0].isIntersecting;sound.rest(!visible||body.classList.contains('paused'))}).observe(hub);
function start(){
 levels.forEach((l,i)=>{l.deck=drawDeck(i);for(const d of l.discs)d.face=[face(d,false),face(d,true)]});drawBand();
 one('.pick').hidden=one('#motion').hidden=one('#sound').hidden=false;hub.classList.add('live');
 motion(still.matches);refresh();size();ride();settle();
 if(!still.matches&&!location.hash&&!scrollY)load('Boot',2.6,()=>{pt=1;setMode('hub')});
 addEventListener('resize',size);requestAnimationFrame(tick);
}
document.fonts.load('20px "Lido Deck"').then(start,start);

const dots=one('.dots');
function progress(){
 const end=document.documentElement.scrollHeight-innerHeight, top=tower.offsetHeight-innerHeight*.4;
 const k=Math.max(0,Math.min(1,(scrollY-top)/(end-top)));
 dots.style.setProperty('--left',(k?Math.round((1-k)*innerHeight/28)*28+'px':'100%'));
}
addEventListener('scroll',progress,{passive:true});progress();

/* ---------- screenshot viewer ---------- */
const modal=one('dialog'), image=one('dialog img');
let items=[], current=0;
function show(delta){
 current=(current+items.length+delta)%items.length;
 image.src=items[current].src;image.alt=items[current].alt;
 one('#caption').textContent=items[current].alt;
 one('output').textContent=(current+1)+' / '+items.length;
}
for(const s of all('.shots')){
 const links=Array.from(s.querySelectorAll('a'));
 links.forEach((a,i)=>a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();items=links.map(l=>l.querySelector('img'));current=i;show(0);modal.showModal();
 });
}
one('#close').onclick=()=>modal.close();
one('#back-shot').onclick=()=>show(-1);
one('#next-shot').onclick=()=>show(1);
modal.onkeydown=e=>{if(e.key==='ArrowRight')show(1);if(e.key==='ArrowLeft')show(-1)};
modal.onclick=e=>{const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()};
let touch=null;
image.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0].clientX:null},{passive:true});
image.addEventListener('touchend',e=>{const x=e.changedTouches[0].clientX;if(touch!==null&&Math.abs(x-touch)>55)show(x<touch?1:-1);touch=null});

/* ---------- Prism dock demo ---------- */
const tray=one('#tray'), panels=all('.window>div'), dockIcons=all('#tray button');
function openPanel(n){
 panels.forEach((p,i)=>p.hidden=i!==n);
 dockIcons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
}
dockIcons.forEach((b,i)=>b.onclick=()=>openPanel(i));
all('[data-app]').forEach(b=>b.onclick=()=>{openPanel(+b.dataset.app);dockIcons[+b.dataset.app].focus()});
one('#edge').onclick=e=>{
 const up=one('.desktop').classList.toggle('upper');
 e.currentTarget.textContent=up?'Move down \u2193':'Move up \u2191';
};
all('[data-layout]').forEach(b=>b.onclick=()=>{
 tray.className=b.dataset.layout;
 all('[data-layout]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
});
one('#light').oninput=e=>one('.desk').style.setProperty('--blur',(100-e.target.valueAsNumber)*.55+'px');
one('#player').onclick=e=>e.target.textContent=one('.bars').classList.toggle('on')?'Pause':'Play';
/* ---------- Prism Space scan demo ---------- */
const data={
 'Sample drive':[['Games',120],['Media',78],['Projects',42]],
 Games:[['Worlds',62],['Textures',39],['Audio',19]],
 Media:[['Clips',46],['Photos',24],['Music',8]],
 Projects:[['Renders',25],['Assets',12],['Source',5]]
};
const back=one('#back'), list=one('#folders'), segments=all('.seg'), root='Sample drive';
let activeFolder=root, timer;
function renderDrive(folder){
 activeFolder=folder;
 const rows=data[folder],sum=rows.reduce((s,r)=>s+r[1],0);
 one('#where').textContent=folder;
 one('#total').textContent=sum+' GB';
 list.replaceChildren();
 let offset=0;
 rows.forEach(([name,size],i)=>{
 const share=100*size/sum;
 segments[i].setAttribute('stroke-dasharray',(share-1.3)+' 100');
 segments[i].setAttribute('stroke-dashoffset',String(-offset));
 offset+=share;
 const row=document.createElement(folder===root?'button':'div');
 row.className='row';
 row.textContent=name;
 const value=document.createElement('span');
 value.textContent=size+' GB'+(folder===root?'':'');
 row.append(value);
 if(folder===root)row.onclick=()=>{renderDrive(name);back.focus({preventScroll:true})};
 const seg=segments[i];
 function highlight(on){
 if(!row.isConnected)return;
 row.classList.toggle('hot',on);
 one('#where').textContent=on?name:folder;
 one('#total').textContent=(on?size:sum)+' GB';
 }
 seg.onpointerenter=()=>highlight(true);
 seg.onpointerleave=()=>highlight(false);
 seg.onclick=()=>{if(row.isConnected){if(folder===root)row.click();else highlight(true)}};
 row.onpointerenter=()=>highlight(true);
 row.onpointerleave=()=>highlight(false);
 list.append(row);
 });
 back.disabled=folder===root;
 back.textContent=back.disabled?'Choose a folder above':'\u2190 Back to sample drive';
}
back.onclick=()=>{renderDrive(root);list.firstChild.focus({preventScroll:true})};
one('#scan').onclick=()=>{
 clearInterval(timer);
 const target=activeFolder;
 let step=0;
 back.disabled=true;
 list.replaceChildren();
 one('#where').textContent='Scanning sample';
 segments.forEach(s=>s.setAttribute('stroke-dasharray','0 100'));
 one('#total').textContent='0%';
 timer=setInterval(()=>{
 step+=10;
 one('#total').textContent=step+'%';
 if(step>=100){clearInterval(timer);renderDrive(target)}
 },100);
};
renderDrive(root);
