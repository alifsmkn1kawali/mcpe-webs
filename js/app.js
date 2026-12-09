/* ====== SUARA BERGAYA MINECRAFT ======
   Semua suara dibuat langsung lewat kode (bukan file audio asli milik Mojang).
   Mau mematikan suara tertentu? Hapus barisnya di daftar SOUNDS. */
const SYN=(()=>{
let SR=44100;const R=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
const buf=d=>new Float32Array(Math.ceil(d*SR));
const noise=d=>{const b=buf(d);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;return b};
/* filter biquad, frekuensi boleh berubah terhadap waktu */
function filt(x,type,f,q=1){const y=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0,b0,b1,b2,a1,a2;for(let i=0;i<x.length;i++){if(i%32==0){const fr=Math.min(SR*.45,Math.max(20,typeof f=='function'?f(i/SR):f)),w=TAU*fr/SR,al=Math.sin(w)/(2*q),c=Math.cos(w),a0=1+al;if(type=='lp'){b0=(1-c)/2;b1=1-c;b2=b0}else if(type=='hp'){b0=(1+c)/2;b1=-(1+c);b2=b0}else{b0=al;b1=0;b2=-al}b0/=a0;b1/=a0;b2/=a0;a1=-2*c/a0;a2=(1-al)/a0}const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y}
function osc(d,f,w='sin'){const b=buf(d);let p=0;for(let i=0;i<b.length;i++){p+=(typeof f=='function'?f(i/SR):f)/SR;const q=p%1;b[i]=w=='sin'?Math.sin(TAU*q):w=='sq'?(q<.5?1:-1):w=='saw'?2*q-1:1-4*Math.abs(q-.5)}return b}
const shape=(x,fn)=>{for(let i=0;i<x.length;i++)x[i]*=fn(i/SR,i);return x};
const perc=(a,k)=>t=>Math.min(1,t/a)*Math.exp(-t*k);
const hump=(d,a=.06,r=.12)=>t=>Math.max(0,Math.min(1,t/a,(d-t)/r));
function mix(o,x,at=0,g=1){const s=Math.floor(at*SR);for(let i=0;i<x.length&&s+i<o.length;i++)o[s+i]+=x[i]*g;return o}
const hit=(d,type,f,q,k,a=.002)=>shape(filt(noise(d),type,f,q),perc(a,k));
const ping=(d,f,k,w='sin')=>shape(osc(d,f,w),perc(.002,k));
const lin=pts=>t=>{if(t<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(t<=pts[i][0]){const[a,b]=pts[i-1],[c,e]=pts[i];return b+(e-b)*(t-a)/(c-a)}return pts[pts.length-1][1]};
/* suara "mulut" untuk mob: nada dasar + beberapa resonansi (formant) */
function voice(d,pitch,forms,{rough=0,rate=30,breath=.08,a=.05,r=.12}={}){let j=0;const src=osc(d,t=>{j+=(Math.random()-.5)*.012;j*=.995;return pitch(t)*(1+j)},'saw');const nz=noise(d);for(let i=0;i<src.length;i++){const t=i/SR;src[i]=(src[i]+nz[i]*breath)*(1-rough*(.5+.5*Math.sin(TAU*rate*t+Math.sin(t*71)*2)))}const o=buf(d);for(const[f,q,g]of forms)mix(o,filt(src,'bp',f,q),0,g);return shape(o,hump(d,a,r))}
function grains(d,n,type,lo,hi,q,k,env){const o=buf(d);for(let i=0;i<n;i++){const at=Math.random()*(d-.04);mix(o,hit(.04,type,R(lo,hi),q,k),at,R(.4,1)*(env?env(at/d):1))}return o}
const bell=(o,at,f,g=1,k=9)=>{mix(o,ping(.6,f,k),at,g);mix(o,ping(.5,f*2.01,k*1.7),at,g*.35);mix(o,ping(.3,f*3.98,k*2.8),at,g*.15)};

const G={
/* --- UI --- */
klik(){const o=buf(.09);mix(o,hit(.05,'bp',2100,1.4,110),0,1);mix(o,ping(.07,t=>760-t*2600,70,'sq'),0,.35);mix(o,ping(.08,190,55,'tri'),0,.6);return o},
xp(){const o=buf(.4),f=R(1250,1900);mix(o,ping(.3,f,16),0,.8);mix(o,ping(.35,f*1.5,13),.035,.7);mix(o,ping(.25,f*2.67,24),.035,.25);return o},
levelup(){const o=buf(1.25);[523,659,784,1047,1319].forEach((f,i)=>bell(o,i*.085,f,.6,6));bell(o,.43,1568,.5,4);return o},
pop(){const o=buf(.14);mix(o,ping(.13,t=>340+t*7200,32),0,1);mix(o,hit(.02,'hp',3000,1,220),0,.25);return o},
pling(){const o=buf(.7),f=[392,440,523,587,659,784,880][Math.random()*7|0];bell(o,0,f*2,.9,7);return o},
harpa(){const f=[262,294,330,392,440,523][Math.random()*6|0],n=Math.round(SR/f),o=buf(.8),l=new Float32Array(n).map(()=>R(-1,1));for(let i=0;i<o.length;i++){const k=i%n;o[i]=l[k];l[k]=(l[k]+l[(k+1)%n])*.4975}return o},
petiBuka(){const o=buf(.55);const c=voice(.4,t=>R(60,64)+t*120,[[620,9,1],[1350,12,.7],[2500,10,.3]],{rough:.9,rate:34,a:.03,r:.1});mix(o,c,.05,1.3);mix(o,hit(.12,'lp',700,1,40),0,1);mix(o,ping(.15,150,30,'tri'),.38,.5);return o},
petiTutup(){const o=buf(.3);mix(o,hit(.16,'lp',900,1,34),0,1);mix(o,ping(.2,t=>170-t*220,24,'tri'),0,.9);mix(o,hit(.04,'bp',2400,3,100),.035,.5);return o},
anvil(){const o=buf(1);[[523,5],[1247,6],[1866,7],[2790,9],[4121,14]].forEach(([f,k],i)=>mix(o,ping(.95,f*R(.99,1.01),k),0,.5/(1+i*.35)));mix(o,hit(.05,'hp',2500,1,90),0,.8);return o},
panah(){const o=buf(.35);mix(o,ping(.25,t=>230*(1+.25*Math.sin(t*190)*Math.exp(-t*14)),17,'tri'),0,1);mix(o,shape(filt(noise(.28),'bp',t=>3200-t*8000,3),hump(.28,.02,.2)),.03,.7);return o},
/* --- BLOCK --- */
batu(){const o=buf(.3);[0,.045,.1].forEach((t,i)=>{mix(o,hit(.1,'lp',R(1700,2900),.9,48),t,1-i*.22);mix(o,hit(.05,'bp',R(500,900),2,80),t,.8)});return o},
kayu(){const o=buf(.28);[0,.075].forEach((t,i)=>{const f=R(150,210);mix(o,ping(.18,f,32),t,1-i*.35);mix(o,ping(.12,f*2.33,46),t,.55-i*.15);mix(o,hit(.03,'bp',1500,2,150),t,.5)});return o},
rumput(){return shape(grains(.3,46,'bp',1100,3800,1.1,95),hump(.3,.03,.14))},
kerikil(){return grains(.34,34,'bp',450,2600,2.2,120,p=>1-p*.6)},
pasir(){const o=buf(.34);mix(o,shape(filt(noise(.32),'bp',t=>3600-t*4200,.8),hump(.32,.04,.2)),0,.8);mix(o,grains(.3,20,'hp',3000,6000,1,140),0,.5);return o},
kaca(){const o=buf(.6);mix(o,hit(.1,'hp',3800,.8,42),0,1);for(let i=0;i<16;i++)mix(o,ping(.25,R(2300,7200),R(22,55)),R(0,.17),R(.12,.4));return o},
wol(){const o=buf(.22);mix(o,hit(.2,'lp',520,.8,30,.008),0,1);mix(o,hit(.1,'lp',300,1,45),.05,.6);return o},
air(){const o=buf(.6);mix(o,shape(filt(noise(.45),'bp',t=>2400*Math.exp(-t*4)+350,1.1),perc(.015,8)),0,1);for(let i=0;i<9;i++){const f=R(320,900);mix(o,ping(.07,t=>f+t*f*9,50),R(.08,.48),R(.2,.5))}return o},
ametis(){const o=buf(.9);for(let i=0;i<6;i++)bell(o,i*.05+R(0,.02),[1319,1568,1760,2093,2349,2637][Math.random()*6|0],.3,7);return o},
tnt(){const o=buf(1);mix(o,shape(filt(noise(1),'lp',t=>1600*Math.exp(-t*3.5)+90,.8),perc(.008,4.2)),0,1.4);mix(o,ping(.7,t=>95*Math.exp(-t*2)+30,6),0,1);return o},
/* --- MOB --- */
sapi(){const d=R(.75,.95),p=R(92,108);return voice(d,lin([[0,p*.85],[.18,p*1.18],[d*.7,p*1.1],[d,p*.8]]),[[lin([[0,260],[.22,520],[d,330]]),5,1],[lin([[0,800],[.25,980],[d,700]]),7,.6],[2300,9,.12]],{rough:.12,rate:24,a:.09,r:.22})},
babi(){const o=buf(.5);[[0,.17],[.21,.24]].forEach(([at,d])=>{const p=R(105,135);mix(o,voice(d,t=>p+Math.sin(t*38)*18+t*90,[[680,4,1],[1250,6,.8],[2650,7,.3]],{rough:.85,rate:R(38,52),breath:.5,a:.015,r:.06}),at,1)});return o},
domba(){const d=R(.6,.8),p=R(235,290);return voice(d,t=>p*(1-t*.12)*(1+.045*Math.sin(TAU*8.5*t)),[[720,5,1],[1750,8,.75],[2750,9,.35]],{rough:.55,rate:8.5,a:.03,r:.16})},
ayam(){const o=buf(.55);let at=0;const n=2+(Math.random()*2|0);for(let i=0;i<n;i++){const last=i==n-1,d=last?.17:.07,p=R(520,640);mix(o,voice(d,lin([[0,p],[d*.3,p*(last?1.7:1.35)],[d,p*.8]]),[[1150,5,1],[2600,7,.8],[3900,8,.3]],{rough:.25,rate:70,breath:.2,a:.008,r:.035}),at,1);at+=d+R(.035,.07)}return o},
kucing(){const d=R(.55,.72),p=R(480,600);return voice(d,lin([[0,p*.85],[d*.3,p*1.3],[d,p*.72]]),[[lin([[0,420],[d*.35,1250],[d,620]]),5,1],[lin([[0,2300],[d*.35,2050],[d,1050]]),7,.7],[3600,9,.2]],{rough:.08,rate:28,a:.07,r:.18})},
serigala(){const o=buf(.5);[0,.23].forEach((at,i)=>{const p=R(270,340);mix(o,voice(.16,lin([[0,p],[.04,p*1.55],[.16,p*.7]]),[[620,4,1],[1350,5,.8],[2600,7,.3]],{rough:.5,rate:62,breath:.5,a:.008,r:.07}),at,1-i*.2)});return o},
villager(){const d=R(.42,.62),p=R(125,160),up=Math.random()<.5;return voice(d,lin([[0,p],[d*.45,p*(up?1.08:1.32)],[d,p*(up?1.45:.82)]]),[[280,5,1],[1080,12,.55],[2250,14,.28]],{rough:.06,rate:20,breath:.04,a:.045,r:.12})},
zombie(){const d=R(.75,1),p=R(78,96);return voice(d,t=>p*(1.15-.35*t/d)+Math.sin(t*17)*7,[[lin([[0,420],[d*.4,700],[d,380]]),4,1],[lin([[0,950],[d*.5,1200],[d,850]]),6,.7],[2500,5,.2]],{rough:.72,rate:R(21,30),breath:.7,a:.09,r:.25})},
skeleton(){const o=buf(.5);let at=0;for(let i=0;i<9;i++){mix(o,hit(.05,'bp',R(1300,3400),7,95),at,R(.55,1));mix(o,ping(.045,R(700,1500),100),at,.3);at+=R(.022,.07)}return o},
creeper(){const o=buf(.95);mix(o,shape(filt(noise(.9),'hp',t=>2600+t*2600,.9),t=>Math.min(1,.25+t)*hump(.9,.04,.14)(t)*(.82+.18*Math.sin(TAU*43*t))),0,1);mix(o,hit(.03,'bp',1100,2,130),0,.7);return o},
enderman(){const d=.8,o=buf(d);mix(o,shape(osc(d,t=>170+520*Math.abs(Math.sin(t*5.3))+60*Math.sin(TAU*23*t),'saw'),hump(d,.06,.3)),0,.45);mix(o,shape(osc(d,t=>1500-t*1300+240*Math.sin(TAU*31*t)),hump(d,.02,.4)),0,.4);return filt(o,'lp',t=>3400-t*2500,2.2)},
slime(){const o=buf(.35);[0,.11].forEach((at,i)=>{mix(o,shape(filt(noise(.18),'lp',t=>260+1700*Math.exp(-t*24),5),perc(.006,22)),at,1-i*.3);mix(o,ping(.13,t=>260-t*1300,28),at,.6)});return o},
kelelawar(){const o=buf(.4);for(let i=0;i<4;i++){const f=R(3300,5200);mix(o,ping(.045,t=>f-t*26000,60),i*R(.06,.09),R(.5,1))}return o},
katak(){const o=buf(.5);[0,.24].forEach(at=>mix(o,voice(.17,lin([[0,135],[.17,190]]),[[520,5,1],[1450,7,.8]],{rough:1,rate:46,a:.012,r:.05}),at,1));return o},
lebah(){const d=.7,o=voice(d,t=>215+Math.sin(TAU*6*t)*14+Math.sin(TAU*1.4*t)*30,[[650,2,1],[1900,3,.6]],{rough:.45,rate:34,breath:.05,a:.15,r:.25});return o}
};
function render(name,sr){SR=sr;const b=G[name]();let m=0;for(const v of b)m=Math.max(m,Math.abs(v));const k=m?.9/m:0,fade=Math.min(b.length,Math.floor(sr*.008));for(let i=0;i<b.length;i++)b[i]*=k;for(let i=0;i<fade;i++)b[b.length-1-i]*=i/fade;return b}
return{render,names:Object.keys(G)}})();

/* nama: [volume, tulisan efek, warna efek, ikon] */
const SOUNDS={
klik:[.8,'Klik!','batu','pickaxe'],xp:[.55,'+XP','xp','orb'],levelup:[.6,'Level Up!','xp','star'],pop:[.7,'Pop!','salju','orb'],pling:[.55,'Pling ♪','emas','note'],harpa:[.7,'♫','ametis','note'],petiBuka:[.8,'Kreeek~','kayu','gem'],petiTutup:[.8,'Bruk!','kayu','gem'],anvil:[.45,'Klang!','batu','sword'],panah:[.65,'Syuut!','salju','sword'],
batu:[.85,'Krak!','batu','pickaxe'],kayu:[.8,'Tok tok!','kayu','pickaxe'],rumput:[.85,'Sreek','rumput','leaf'],kerikil:[.75,'Kresek','batu','pickaxe'],pasir:[.6,'Srrr','emas','spark'],kaca:[.55,'Prang!','diamond','gem'],wol:[1,'Buk!','salju','heart'],air:[.65,'Byur!','air','drop'],ametis:[.55,'Cling~','ametis','gem'],tnt:[.55,'BOOM!','api','flame'],
sapi:[.65,'Mooo!','salju','heart'],babi:[.7,'Oink!','pink','heart'],domba:[.55,'Mbeee~','salju','leaf'],ayam:[.6,'Petok!','emas','star'],kucing:[.5,'Meow!','pink','heart'],serigala:[.65,'Guk guk!','batu','heart'],villager:[.6,'Hrmm...','zamrud','gem'],zombie:[.75,'Grrr...','rumput','sword'],skeleton:[.65,'Klotak!','salju','sword'],creeper:[.45,'Sssss...','rumput','flame'],enderman:[.4,'Vwoop!','ametis','spark'],slime:[.8,'Plop!','zamrud','drop'],kelelawar:[.4,'Ciit!','ametis','spark'],katak:[.55,'Kwok!','rumput','leaf'],lebah:[.4,'Bzzz','emas','flame']};

/* pengacak: semua suara keluar bergiliran, tidak pernah sama dua kali berturut-turut */
let lastName='';
function bag(list){let q=[];return()=>{if(!q.length){q=list.slice();for(let i=q.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[q[i],q[j]]=[q[j],q[i]]}}let k=q.length-1;if(q[k]===lastName&&k>0)[q[k],q[k-1]]=[q[k-1],q[k]];let n=q.pop();if(n===lastName){const o=list.filter(x=>x!==lastName);n=o[Math.random()*o.length|0]}return n}}
const nextTap=bag(Object.keys(SOUNDS));
const nextScroll=bag(Object.keys(SOUNDS).filter(n=>!['levelup','anvil','tnt','petiBuka'].includes(n)));
const nextHover=bag(['klik','pop','kayu','wol','batu','rumput','kerikil','petiTutup']);

let AC,OUT,snd=true,primed=false;const cache={},voices=[];
try{snd=localStorage.getItem('zp_snd')!=='0'}catch(e){}
function unlock(){if(!snd)return;try{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const comp=AC.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=6;OUT=AC.createGain();OUT.gain.value=.55;OUT.connect(comp);comp.connect(AC.destination)}
if(AC.state!=='running')AC.resume().catch(()=>{});if(!primed){primed=true;const s=AC.createBufferSource();s.buffer=AC.createBuffer(1,1,AC.sampleRate);s.connect(AC.destination);s.start(0);warm()}}catch(e){}}
function getBuf(n){const c=cache[n]||(cache[n]=[]);if(c.length<2&&(!c.length||Math.random()<.3)){const d=SYN.render(n,AC.sampleRate),b=AC.createBuffer(1,d.length,AC.sampleRate);b.getChannelData(0).set(d);c.push(b)}return c[Math.random()*c.length|0]}
function warm(){/* hanya 8 suara tersering, sisanya dibuat saat dipakai */const l=Object.keys(SOUNDS).slice(0,8);const run=()=>{(function step(){const n=l.pop();if(!n)return;if(!cache[n])getBuf(n);setTimeout(step,120)})()};if(window.requestIdleCallback)requestIdleCallback(run,{timeout:2500});else setTimeout(run,900)}
function play(n,{vol=1,gesture=false}={}){if(!snd||!AC||document.hidden)return false;if(!gesture&&AC.state!=='running')return false;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=getBuf(n);s.playbackRate.value=.9+Math.random()*.22;g.gain.value=SOUNDS[n][0]*vol;s.connect(g);g.connect(OUT);s.start();lastName=n;const v={s,g};voices.push(v);s.onended=()=>{const i=voices.indexOf(v);if(i>=0)voices.splice(i,1);g.disconnect()};while(voices.length>4){const o=voices.shift();o.g.gain.setTargetAtTime(0,AC.currentTime,.02);o.s.stop(AC.currentTime+.1)}return true}catch(e){return false}}
['pointerup','touchend','click','keydown'].forEach(ev=>addEventListener(ev,unlock,{capture:true,passive:true}));
const sndBtn=$('#snd');
function drawSnd(){const t='Suara: '+(snd?'ON':'OFF');sndBtn.querySelector('.snd-t').textContent=t;sndBtn.title=t;sndBtn.setAttribute('aria-pressed',snd);const ss=$('#sheet-sound');if(ss){ss.setAttribute('aria-pressed',snd);const b=ss.querySelector('b');if(b)b.textContent=snd?'ON':'OFF'}}drawSnd();
sndBtn.onclick=()=>{snd=!snd;try{localStorage.setItem('zp_snd',snd?'1':'0')}catch(e){}drawSnd();if(snd){unlock();play(nextTap(),{gesture:true})}else voices.splice(0).forEach(v=>v.s.stop())};

/* ====== EFEK VISUAL HP dan PC ====== */
/* Semua elemen interaktif: bingkai kursor + suara hover ikut menempel ke sini. */
const HOT='a[href],button,.poll-option,.rtab,.snd,.brand,.sheet-row,summary,select,input:not([type=checkbox]):not([type=radio]),[role="button"],[role="tab"],.tile,.med,.ft,.st,.rg,.addr,.faddr,#logo,.post-types label,.step code';
const FX=(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,mouseDevice=matchMedia('(hover:hover) and (pointer:fine)').matches,light=matchMedia('(max-width:899px)').matches;
const c=document.createElement('canvas');c.id='tapfx';c.setAttribute('aria-hidden','true');document.body.appendChild(c);const g=c.getContext('2d');
let w,h,P=[],run=false,last=0;const edge={a:0,dir:1};
function size(){const d=Math.min(devicePixelRatio||1,light?1.5:2);w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0);g.imageSmoothingEnabled=false}size();addEventListener('resize',()=>{size();wake()});
const TH={batu:['#a9abb6','#767885','#cfd1da'],rumput:['#6fcf45','#3f922b','#9a6a38'],kayu:['#c08a47','#8a5a2b','#e0ad68'],diamond:['#6ff6ee','#27bfc9','#e2fffd'],emas:['#ffd83d','#f29a0c','#fff4a8'],ametis:['#b98aff','#7c45d6','#ead6ff'],zamrud:['#45eb88','#12a355','#c2ffd9'],air:['#52adff','#1e6fe0','#cbe9ff'],api:['#ff8a1f','#ffd83d','#ff3d1f'],salju:['#ffffff','#bfe0ff','#8fc4f0'],pink:['#ff9ec4','#ff6aa2','#ffd3e4'],xp:['#c6ff3d','#6fe01e','#fbffb0']};
const MAP={heart:['.##..##.','#o######','#o######','########','.######.','..####..','...##...'],gem:['..####..','.#oo###.','#oo#####','########','.######.','..####..','...##...'],star:['....#....','...#o#...','...#o#...','###ooo###','.#######.','..#####..','..##.##..','.##...##.'],pickaxe:['.#####..','#ooo###.','....w##.','...w..##','..w...#.','.w....#.','w.......'],sword:['......oo','.....o##','....o##.','.w.o##..','..w##...','..ww....','.w..w...','w.......'],note:['...####.','...#oo#.','...#..#.','...#..#.','.###.###','####.###','.##.....'],orb:['..###..','.#ooo#.','#oo####','#o#####','#######','.#####.','..###..'],leaf:['.....###','...##o#.','..##o##.','.##o###.','.#o###..','.o###...','w.......'],drop:['...#...','..###..','..#o#..','.#o###.','.#o###.','.#####.','..###..'],flame:['...#....','...##...','..###.#.','.##o###.','.#ooo##.','##ooo##.','.#ooo#..','..###...'],spark:['...#...','...#...','..#o#..','##ooo##','..#o#..','...#...','...#...']};
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
function add(p){if(P.length>320)P.shift();p.t=0;P.push(p);wake()}
function wake(){if(!run){run=true;last=performance.now();requestAnimationFrame(loop)}}
function frags(x,y,th,n,pw=1){for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1.4,5)*pw;add({k:'frag',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,s:rnd(4,8)|0,c:pick(TH[th]),life:rnd(30,52)})}}
function tap(x,y,name,touch){if(calm)return;const[,label,th,icon]=SOUNDS[name];frags(x,y,th,touch?(light?9:18):(light?8:15));add({k:'ring',x,y,c:TH[th][0],life:26,max:touch?66:50});if(touch&&!light)add({k:'ring',x,y,c:'#ffffff',life:20,max:36});
add({k:'icon',x:x+rnd(-8,8),y:y-18,vy:-1.5,m:icon,c:TH[th][0],s:touch?4:3,life:52});add({k:'text',x:Math.min(w-52,Math.max(52,x)),y:Math.max(26,y-(touch?66:48)),vy:-.8,txt:label,c:TH[th][2],life:56})}
function big(x,y){if(calm)return;['emas','diamond','zamrud','ametis'].slice(0,light?2:4).forEach((t,i)=>setTimeout(()=>{const a=x+rnd(-70,70),b=y+rnd(-45,45);frags(a,b,t,light?10:18,1.3);add({k:'ring',x:a,y:b,c:TH[t][0],life:30,max:80})},i*90))}
function trail(x,y,touch){if(calm)return;const th=pick(['diamond','emas','salju','xp']);if(touch)add({k:'orb',x:x+rnd(-8,8),y:y+rnd(-8,8),vx:rnd(-.5,.5),vy:rnd(-1.2,.2),s:rnd(3,6),c:TH.xp[Math.random()*2|0],life:30});else add({k:'trail',x,y,vx:rnd(-.4,.4),vy:rnd(.2,1.1),s:rnd(3,7)|0,c:TH[th][0],life:28})}
let sacc=0,side=0;
function scroll(dy){if(calm||!dy)return;edge.dir=dy>0?1:-1;edge.a=Math.min(1,edge.a+Math.abs(dy)/160);sacc+=Math.abs(dy);const step=light?70:42;let n=0;while(sacc>step&&n<(light?2:3)){sacc-=step;n++;side^=1;add({k:'cube',x:side?w-rnd(8,30):rnd(8,30),y:dy>0?h+8:-8,vx:side?-rnd(0,.5):rnd(0,.5),vy:-edge.dir*rnd(2.4,5),s:rnd(10,17)|0,th:pick(['rumput','batu','kayu','diamond','emas','ametis','zamrud']),life:44})}sacc=Math.min(sacc,110);wake()}
function wheel(x,y,dy){if(calm)return;for(let i=0;i<3;i++)add({k:'frag',x:x+rnd(-14,14),y:y+rnd(-6,6),vx:rnd(-1.2,1.2),vy:-Math.sign(dy)*rnd(2,4.5),s:rnd(3,6)|0,c:pick(TH.diamond),life:26})}
/* bingkai bidik untuk mouse */
const M={x:-99,y:-99,on:false,el:null,box:null,moving:0};
function mouse(x,y,target){M.x=x;M.y=y;M.on=true;M.el=target&&target.closest?target.closest(HOT):null;wake()}
function leave(){M.on=false;M.box=null;wake()}
function frameTarget(){if(M.el&&M.el.isConnected&&M.el.getClientRects().length){const r=M.el.getBoundingClientRect();return[r.left-5,r.top-5,r.width+10,r.height+10]}return[M.x-5,M.y-5,26,26]}
function drawFrame(k){if(!mouseDevice||calm||!M.on){return false}const t=frameTarget();if(!M.box)M.box=t.slice();let diff=0;const e=1-Math.pow(.62,k);for(let i=0;i<4;i++){const d=t[i]-M.box[i];M.box[i]+=d*e;diff+=Math.abs(d)}const[x,y,bw,bh]=M.box.map(Math.round),L=Math.max(6,Math.min(14,bw/3,bh/3));g.globalAlpha=M.el?1:.65;for(const[cx,cy,sx,sy]of[[x,y,1,1],[x+bw,y,-1,1],[x,y+bh,1,-1],[x+bw,y+bh,-1,-1]]){g.fillStyle='#021019';g.fillRect(cx-(sx<0?L:0)-1,cy-(sy<0?4:0)-1,L+2,6);g.fillRect(cx-(sx<0?4:0)-1,cy-(sy<0?L:0)-1,6,L+2);g.fillStyle=M.el?'#ffd37a':'#3fe3ff';g.fillRect(cx-(sx<0?L:0),cy-(sy<0?4:0),L,4);g.fillRect(cx-(sx<0?4:0),cy-(sy<0?L:0),4,L)}g.globalAlpha=1;return diff>.6}
function sprite(m,x,y,s,col){const rows=MAP[m],ow=rows[0].length*s/2,oh=rows.length*s/2;g.fillStyle='#03121d';rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.')g.fillRect(x-ow+i*s-2,y-oh+j*s-2,s+4,s+4)}));rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='.')return;g.fillStyle=q==='o'?'#ffffff':q==='w'?'#b07a3c':col;g.fillRect(x-ow+i*s,y-oh+j*s,s,s)}))}
function loop(now){const k=Math.min(3,Math.max(.2,(now-last)/16.7));last=now;g.clearRect(0,0,w,h);
if(edge.a>.02){const H=70,y0=edge.dir>0?h:0,gr=g.createLinearGradient(0,y0,0,y0-edge.dir*H);gr.addColorStop(0,`rgba(63,227,255,${.5*edge.a})`);gr.addColorStop(1,'rgba(63,227,255,0)');g.fillStyle=gr;g.fillRect(0,edge.dir>0?h-H:0,w,H);edge.a*=Math.pow(.9,k)}else edge.a=0;
P=P.filter(p=>{p.t+=k;const q=p.t/p.life;if(q>=1)return false;const al=q<.65?1:(1-q)/.35;g.globalAlpha=al;
if(p.k==='frag'){p.vy+=.3*k;p.x+=p.vx*k;p.y+=p.vy*k;g.fillStyle=p.c;g.fillRect(p.x,p.y,p.s,p.s);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(p.x,p.y+p.s*.65,p.s,p.s*.35)}
else if(p.k==='ring'){const r=8+(p.max-8)*(1-Math.pow(1-q,3)),n=24,s=Math.max(2,6*(1-q));g.globalAlpha=1-q;g.fillStyle=p.c;for(let i=0;i<n;i++){const a=i/n*6.283;g.fillRect(Math.round((p.x+Math.cos(a)*r)/3)*3-s/2,Math.round((p.y+Math.sin(a)*r)/3)*3-s/2,s,s)}}
else if(p.k==='icon'){p.y+=p.vy*k;p.vy*=Math.pow(.96,k);const pop=q<.18?q/.18*1.25:q<.3?1.25-(q-.18)*2:1;sprite(p.m,p.x+Math.sin(p.t/6)*3,p.y,p.s*pop,p.c)}
else if(p.k==='text'){p.y+=p.vy*k;g.font="800 16px 'Plus Jakarta Sans',sans-serif";g.textAlign='center';g.lineWidth=5;g.lineJoin='round';g.strokeStyle='#03121d';g.strokeText(p.txt,p.x,p.y);g.fillStyle=p.c;g.fillText(p.txt,p.x,p.y)}
else if(p.k==='cube'){p.x+=p.vx*k;p.y+=p.vy*k;p.vy*=Math.pow(.97,k);const s=p.s,T=TH[p.th],x=p.x-s/2,y=p.y-s/2;g.globalAlpha=al;g.strokeStyle='#03121d';g.lineWidth=3;g.lineJoin='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+s*.4,y-s*.35);g.lineTo(x+s*1.4,y-s*.35);g.lineTo(x+s*1.4,y+s*.65);g.lineTo(x+s,y+s);g.lineTo(x,y+s);g.closePath();g.stroke();g.fillStyle=T[2];g.beginPath();g.moveTo(x,y);g.lineTo(x+s*.4,y-s*.35);g.lineTo(x+s*1.4,y-s*.35);g.lineTo(x+s,y);g.fill();g.fillStyle=T[1];g.beginPath();g.moveTo(x+s,y);g.lineTo(x+s*1.4,y-s*.35);g.lineTo(x+s*1.4,y+s*.65);g.lineTo(x+s,y+s);g.fill();g.fillStyle=T[0];g.fillRect(x,y,s,s)}
else if(p.k==='orb'){p.x+=p.vx*k;p.y+=p.vy*k;const r=p.s*(1-q*.5)*(1+.18*Math.sin(p.t/2));g.fillStyle=p.c;g.globalAlpha=al*.28;g.beginPath();g.arc(p.x,p.y,r*2.2,0,6.283);g.fill();g.globalAlpha=al;g.fillRect(p.x-r,p.y-r/2,r*2,r);g.fillRect(p.x-r/2,p.y-r,r,r*2);g.fillStyle='#fff';g.fillRect(p.x-r/3,p.y-r/3,r*.65,r*.65)}
else{p.x+=p.vx*k;p.y+=p.vy*k;const s=p.s*(1-q);g.fillStyle=p.c;g.fillRect(p.x-s/2,p.y-s/2,s,s)}
g.globalAlpha=1;return true});
const moving=drawFrame(k);if(P.length||edge.a||moving)requestAnimationFrame(loop);else run=false}
/* kursor pixel (buatan sendiri) untuk PC */
if(mouseDevice){const cur=(map,rot=0)=>{const cv=document.createElement('canvas');cv.width=cv.height=32;const x=cv.getContext('2d');x.translate(16,16);x.rotate(rot);x.translate(-16,-16);const col={k:'#03121d',a:'#7ff3ff',b:'#1fb5d6',h:'#ffffff',w:'#c08a47',d:'#6b4421',y:'#ffd37a'};map.forEach((r,j)=>[...r].forEach((q,i)=>{if(col[q]){x.fillStyle=col[q];x.fillRect(i*2,j*2,2,2)}}));return cv.toDataURL()};
const PICK=['kk..............','khkkkkkkk.......','.kaaaaaaakk.....','..kkkkkbaaak....','......kwkbaak...','.....kwdkkbak...','....kwdk..kbak..','...kwdk...kbak..','..kwdk.....kak..','.kwdk......kak..','kwdk........k...','kdk.............','kk..............','................','................','................'];
const BLADE=['kk..............','khkk............','khhak...........','.khaak..........','..kaaak.........','...kaaak........','....kaaak.kk....','.....kaaakyk....','......kaayk.....','.......kyyk.....','......kykkwk....','......kk..kwk...','...........kwk..','............kyyk','............kyyk','.............kk.'];
const a=cur(PICK),b=cur(BLADE),s=cur(PICK,-.38);const st=document.createElement('style');
st.textContent=`@media (hover:hover) and (pointer:fine){html,body,#gate{cursor:url(${a}) 1 1,auto}a,button,summary,select,.tile,.step code,#logo,#gate{cursor:url(${b}) 1 1,pointer!important}input[type=text],input[type=search]{cursor:text}html.mdown,html.mdown *{cursor:url(${s}) 1 12,pointer!important}}`;document.head.appendChild(st)}
return{tap,big,trail,scroll,wheel,mouse,leave,wake}})();

/* ====== SAMBUNGAN KE SENTUHAN, MOUSE, SCROLL ====== */
let down=null,quietUntil=0;
function onTap(x,y,type,target){const touch=type!=='mouse';const isSnd=target.closest&&target.closest('#snd');const n=nextTap();if(!isSnd){unlock();play(n,{gesture:true});lastName=n}FX.tap(x,y,n,touch);if(touch&&snd&&navigator.vibrate)try{navigator.vibrate(12)}catch(e){}if(target.closest&&target.closest('#logo'))FX.big(x,y)}
addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button>0)return;down={x:e.clientX,y:e.clientY,t:performance.now()};if(e.pointerType==='mouse')document.documentElement.classList.add('mdown')},{capture:true,passive:true});
addEventListener('pointerup',e=>{document.documentElement.classList.remove('mdown');const d=down;down=null;if(!d||!e.isPrimary)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>12||performance.now()-d.t>800)return;onTap(e.clientX,e.clientY,e.pointerType,e.target)},{capture:true,passive:true});
addEventListener('pointercancel',()=>{down=null;document.documentElement.classList.remove('mdown')},{passive:true});
addEventListener('blur',()=>document.documentElement.classList.remove('mdown'));
addEventListener('click',e=>{if(e.detail!==0||!e.target.getBoundingClientRect)return;const r=e.target.getBoundingClientRect();onTap(r.left+r.width/2,r.top+r.height/2,'mouse',e.target)},{capture:true});
/* jari menggeser: jejak orb XP mengikuti */
let tx=0,ty=0;
addEventListener('touchstart',e=>{const t=e.touches[0];tx=t.clientX;ty=t.clientY},{passive:true});
addEventListener('touchmove',e=>{const t=e.touches[0];if(Math.hypot(t.clientX-tx,t.clientY-ty)>18){tx=t.clientX;ty=t.clientY;FX.trail(tx,ty,true);if(innerWidth>=900)FX.trail(tx,ty,true)}},{passive:true});
/* mouse: bingkai bidik, jejak pixel, roda scroll */
let mx0=0,my0=0,mouseXY=null;
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;mouseXY=[e.clientX,e.clientY];FX.mouse(e.clientX,e.clientY,e.target);if(Math.hypot(e.clientX-mx0,e.clientY-my0)>16){mx0=e.clientX;my0=e.clientY;FX.trail(mx0+10,my0+14,false)}},{passive:true});
document.documentElement.addEventListener('mouseleave',()=>{mouseXY=null;FX.leave()});
addEventListener('wheel',e=>{if(mouseXY)FX.wheel(mouseXY[0],mouseXY[1],e.deltaY)},{passive:true});
/* hover di PC: suara pelan yang juga acak */
let hv=0;
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const t=e.target.closest(HOT);if(!t||t.contains(e.relatedTarget))return;const n=performance.now();if(n-hv>140){hv=n;play(nextHover(),{vol:.28})}});
/* scroll: suara acak tiap jarak tertentu + efek blok melayang */
let ly=scrollY,acc=0,lastS=0;const pg=$('#prog');
addEventListener('scroll',()=>{const dy=scrollY-ly;ly=scrollY;pg.style.width=(scrollY/Math.max(1,document.body.scrollHeight-innerHeight)*100)+'%';const n=performance.now();if(n<quietUntil){acc=0;return}FX.scroll(dy);if(mouseXY){const el=document.elementFromPoint(mouseXY[0],mouseXY[1]);FX.mouse(mouseXY[0],mouseXY[1],el)}acc+=Math.abs(dy);if(acc>150&&n-lastS>320){acc=0;lastS=n;play(nextScroll(),{vol:.45})}},{passive:true});
/* geser daftar rank ke samping juga bersuara */
let rx=0,rl=0;$('#rtabs').addEventListener('scroll',e=>{const x=e.target.scrollLeft,n=performance.now();if(Math.abs(x-rx)>90&&n-rl>320&&n>quietUntil){rx=x;rl=n;play(nextScroll(),{vol:.4})}},{passive:true});
/* pindah tab rank */
$('#rtabs').addEventListener('click',e=>{const b=e.target.closest('.rtab');if(!b)return;quietUntil=performance.now()+700;goRank(+b.dataset.i)});



/* ====== layar masuk, langit, efek kartu ====== */
/* layar masuk: hanya sekali per sesi, tidak menahan lama */
const gate=$('#gate');
if(gate){
  let gd=0;
  const endGate=()=>{if(gd)return;gd=1;gate.classList.add('out');FX.leave();setTimeout(()=>gate.remove(),650)};
  let seen=false;try{seen=sessionStorage.getItem('zp_gate')==='1'}catch(e){}
  if(seen||calm){gate.remove()}
  else{
    try{sessionStorage.setItem('zp_gate','1')}catch(e){}
    gate.onclick=endGate;
    setTimeout(()=>{const l=$('#gate .ld');if(l)l.hidden=true;const en=$('#enter');if(en)en.hidden=false},650);
    setTimeout(endGate,1500);
  }
}
const sky=document.createElement('div');sky.className='sky';sky.setAttribute('aria-hidden','true');sky.innerHTML=Array.from({length:6},(_,i)=>`<i class="cl" style="--t:${8+i*15}%;--s:${.6+(i%3)*.5};--d:${-i*11}s;--w:${52+i*8}s"></i>`).join('');document.body.prepend(sky);
if(!calm)setInterval(()=>{if(document.hidden)return;const s=document.createElement('i');s.className='ss';s.style.cssText=`left:${20+Math.random()*70}%;top:${Math.random()*30}%`;sky.appendChild(s);s.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate(-280px,190px)',opacity:0}],{duration:900,easing:'ease-in'}).onfinish=()=>s.remove()},innerWidth<900?6500:3600);
const TL='.tile,.ft,.st,.med';
document.addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||calm)return;const t=e.target.closest(TL);if(!t)return;const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;t.style.transform=`perspective(700px) rotateX(${-y*7}deg) rotateY(${x*9}deg) translateY(-4px)`});
document.addEventListener('pointerout',e=>{const t=e.target.closest(TL);if(t&&!t.contains(e.relatedTarget))t.style.transform='' });


/* ====== router antar halaman (path-based, hash fallback) ====== */
const PAGES=MENU.map(m=>m[0]);let cur=null,curFocus='';
/* ID postingan dari link share: /news/ID, #news/ID, atau ?post=ID */
function newsFocusId(){
  const match=(location.pathname||'').match(/\/news\/([^/?#]+)/)||(location.hash||'').match(/^#\/?news\/([^/?#]+)/);
  let id=(match&&match[1])||new URLSearchParams(location.search).get('post')||'';
  try{id=decodeURIComponent(id)}catch(e){}
  return String(id||'').trim();
}
function pageFromLocation(){
  // dukung link lama: #beranda / #news/POST_ID
  const hash=(location.hash||'').replace(/^#\/?/,'');
  if(hash){ const h=hash.split('/')[0]; if(PAGES.includes(h)) return h; }
  const parts=(location.pathname||'/').replace(/\/+$/,'').split('/').filter(Boolean);
  const seg=parts[0]||'';
  if(PAGES.includes(seg)) return seg; // dukung /news/<postId>
  const last=parts.pop()||'';
  if(PAGES.includes(last)) return last;
  // file:// atau index.html
  if(!seg || seg.toLowerCase()==='index.html') return 'beranda';
  return 'beranda';
}
/* news + Firebase hanya diunduh saat halaman News dibuka (hemat ±500 KB di halaman lain) */
let newsEngine=null;
function ensureNewsEngine(){
  if(newsEngine)return newsEngine;
  const urls=[
    '/js/firebase-config.js?v=20261209b',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js',
    '/js/news.js?v=20261209e'
  ];
  newsEngine=urls.reduce((chain,src)=>chain.then(()=>new Promise((ok,fail)=>{
    const s=document.createElement('script');
    s.src=src;s.defer=true;
    s.onload=ok;
    s.onerror=()=>fail(new Error('Gagal memuat '+src));
    document.head.appendChild(s);
  })),Promise.resolve()).catch(err=>{
    newsEngine=null;
    const host=$('#public-news');
    if(host)host.innerHTML='<p class="empty-news">News gagal dimuat. Periksa koneksi lalu buka ulang halaman ini.</p>';
    throw err;
  });
  return newsEngine;
}
function route(){
  const p=pageFromLocation();
  const focus=p==='news'?newsFocusId():'';
  if(p===cur&&focus===curFocus)return;
  $$('.page').forEach(s=>s.hidden=s.dataset.p!=p);
  $$('.nav a').forEach(a=>{const href=(a.getAttribute('href')||'').replace(/\/+$/,'');const on=href==='/'+p || href==='#'+p; a.classList.toggle('act',on); on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  const mb=$('#tabmore');if(mb)mb.classList.toggle('act',p==='tim'||p==='aturan');
  if(cur!==null){quietUntil=performance.now()+700;scrollTo({top:0,behavior:'instant'});FX.leave()}
  cur=p;curFocus=focus;
  if(p!=='news'&&typeof resetNewsTitle==='function')resetNewsTitle();
  // normalisasi URL ke path bersih (kecuali file://)
  if(location.protocol!=='file:' && PAGES.includes(p)){
    const legacyHashRaw=location.hash.replace(/^#\/?/,'');
    const legacyHash=legacyHashRaw.split('/')[0];
    const legacyPostId = legacyHash==='news' ? (legacyHashRaw.split('/')[1]||'') : '';
    const parts=(location.pathname||'/').replace(/\/+$/,'').split('/').filter(Boolean);
    const hasPostId = p==='news' && parts.length>1; // /news/<postId>
    if(PAGES.includes(legacyHash)){
      const postId = legacyPostId || (hasPostId ? parts.slice(1).join('/') : '');
      history.replaceState(null,'', postId ? '/'+p+'/'+encodeURIComponent(decodeURIComponent(postId)) : '/'+p);
    } else if(!hasPostId && location.pathname!=='/'+p){
      history.replaceState(null,'','/'+p);
    }
  }
  if(p==='news'){
    if(typeof loadNews==='function')loadNews();
    else ensureNewsEngine().then(()=>{if(typeof loadNews==='function'&&cur==='news')loadNews()}).catch(()=>{});
  }
}
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
  const a=e.target.closest('a[data-nav], .brand[href^="/"], .fnav a[href^="/"], .tile[href^="/"], a.btn[href^="/"]');
  if(!a||a.target==='_blank') return;
  const href=a.getAttribute('href')||'';
  if(!href.startsWith('/')) return;
  const seg=href.replace(/\/+$/,'').split('/').filter(Boolean).pop()||'';
  if(!PAGES.includes(seg)) return;
  const postIdMatch=href.match(/^\/news\/([^/?#]+)/);
  if(postIdMatch){ e.preventDefault(); history.pushState(null,'',href); route(); return; }
  e.preventDefault();
  if(location.pathname!=='/'+seg) history.pushState(null,'','/'+seg);
  route();
});
addEventListener('popstate',route);
addEventListener('hashchange',route);
let started=false;
function startApp(){if(started)return;started=true;route()}
history.scrollRestoration='manual';
/* dock: baris logo menyingkir saat scroll ke bawah (HP), muncul lagi saat scroll ke atas */
(()=>{const h=document.querySelector('header');let y=scrollY;addEventListener('scroll',()=>{const n=scrollY;if(innerWidth>=900){h.classList.remove('min');y=n;return}if(n>y+6&&n>150)h.classList.add('min');else if(n<y-6||n<=150)h.classList.remove('min');y=n},{passive:true})})();

/* ====== shell mobile: chip status, tab bar, sheet Lainnya ====== */
(()=>{
  const chip=$('#srvchip');
  chip?.addEventListener('click',()=>{
    if(pageFromLocation()!=='beranda'){history.pushState(null,'','/beranda');route()}
    requestAnimationFrame(()=>$('#srv')?.scrollIntoView({block:'center',behavior:'smooth'}));
  });
  const sheet=$('#more-sheet'),more=$('#tabmore');
  const openSheet=()=>{if(!sheet||!more)return;if(!sheet.open){sheet.showModal();more.setAttribute('aria-expanded','true')}};
  const closeSheet=()=>{if(sheet&&sheet.open){sheet.close();if(more)more.setAttribute('aria-expanded','false')}};
  more?.addEventListener('click',openSheet);
  $('#more-close')?.addEventListener('click',closeSheet);
  sheet?.addEventListener('close',()=>{if(more)more.setAttribute('aria-expanded','false')});
  sheet?.addEventListener('click',e=>{if(e.target===sheet){closeSheet();return}if(e.target.closest('a[data-nav]'))closeSheet()});
  $('#sheet-sound')?.addEventListener('click',()=>sndBtn.click());
  document.querySelector('.tabbar')?.addEventListener('click',e=>{
    const a=e.target.closest('a[data-nav]');if(!a)return;
    const seg=(a.getAttribute('href')||'').replace(/\/+$/,'').split('/').filter(Boolean).pop();
    if(seg&&seg===cur)scrollTo({top:0,behavior:'smooth'});
  });
})();

/* ====== boot ====== */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startApp,{once:true});
else startApp();

/* ====== muat pengaturan server dari Firestore (IP/port/status) ====== */
const SITE_SETTINGS_URL='https://firestore.googleapis.com/v1/projects/minecraft-80bb0/databases/(default)/documents/settings/site?key=AIzaSyAbJ1uagwTEquR7hVVL2iOvsrMb2BeDhbc';
async function loadSiteSettings(){
  try{
    const r=await fetch(SITE_SETTINGS_URL);
    if(!r.ok)return;
    const d=await r.json(),f=d.fields||{};
    const get=k=>f[k]?.stringValue??'';
    const num=k=>{const v=f[k]?.integerValue??f[k]?.doubleValue;return v!=null?Number(v):NaN};
    const ip=get('ip')||CFG.ip;
    const port=Number.isFinite(num('port'))?num('port'):(+get('port')||CFG.port);
    const bport=Number.isFinite(num('bport'))?num('bport'):(+get('bport')||CFG.bport);
    const ver=get('ver')||CFG.ver;
    const mc=get('mc')||CFG.mc;
    const mode=get('statusMode')||'auto';
    CFG.ip=ip;CFG.port=port;CFG.bport=bport;CFG.ver=ver;CFG.mc=mc;
    const nb=s=>`<i class="nb">${s}</i>`,ipSeg=()=>CFG.ip.replace(/^([^.]+)(\..+)$/,(m,x,y)=>nb(x)+'<wbr>'+nb(y));
    const set=(s,h)=>{const e=document.querySelector(s);if(e)e.innerHTML=h};
    set('#ip',ipSeg());set('#jip',ipSeg()+'<wbr>'+nb(':'+CFG.port));
    const pe=document.querySelector('#port');if(pe)pe.textContent=CFG.port;
    set('#fjip',ipSeg()+'<wbr>'+nb(':'+CFG.port));
    set('#fbip',ipSeg());
    const be=document.querySelector('#fbport');if(be)be.textContent=CFG.bport;
    const me=document.querySelector('#mc');if(me)me.textContent=CFG.mc;
    const ve=document.querySelector('#ver');if(ve)ve.textContent=CFG.ver;
    const tk=document.querySelector('#tk');if(tk)tk.innerHTML=(a=>a+a+a+a)(ANN.map(t=>`<span>${t.replace('{ip}',CFG.ip)}</span>`).join(''));
    const steps=document.querySelector('#steps');if(steps)steps.innerHTML=JOIN.map((j,i)=>`<div class="step slab" data-step="${i}" ${i?'hidden':''}><h3>${pix(i?'devices':'server')}${j[0]}</h3><ol>${j[1].map(t=>`<li>${t.replace('{ip}:{port}.',`<code class="full" data-copy="j"><span>${CFG.ip}</span><wbr><span>:${CFG.port}</span></code>`).replace('{ip}',`<code data-copy="b">${CFG.ip}</code>`).replace('{port}',`<code data-copy="p">${CFG.bport}</code>`)}</li>`).join('')}</ol></div>`).join(''));
    if(mode==='on')setStatus('on','Server online (manual)');
    else if(mode==='off')setStatus('off','Server sedang offline (manual)');
    else if(typeof checkServer==='function')checkServer();
  }catch(e){}
}
setTimeout(loadSiteSettings,0);
