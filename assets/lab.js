/* SAR Labs · The lab (r146). One scroll value drives everything: the 3D camera frames, the labels on the instruments,
   the floor plan, the file cards and the lights at the end. */
(()=>{
const R=document.documentElement;if(!R.classList.contains('live'))return;
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const walk=$('#walk'),stage=$('#stage'),cv=$('#cv'),cx=cv.getContext('2d'),lhT=$('#lhT'),tab=$('#winTab'),plan=$('#plan');

/* scroll units (one unit = one screen) → camera frame */
/* the room opens in the dark and the lights come on before the camera moves */
const LIT=[[.22,.42],[.55,.75],[.9,1.25]];
const KEYS=[[0,0],[1.15,0],[1.6,22],[2.3,84],[3.4,128],[3.9,176],[4.7,222],[5.3,268],[6.1,350],[7.2,404],[7.58,440],[7.96,446],[8.3,494],[9.35,545],[10.5,654],[12.2,719],[12.5,719]],END=12.5;
/* between the sample library and the pilot room the camera passes through the wall: the cut edge of the wall sweeps the screen */
const WALL=[7.58,7.96];
const look=(K,u)=>{if(u<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(u<=K[i][0]){const a=K[i-1],b=K[i];return lerp(a[1],b[1],(u-a[0])/(b[0]-a[0]))}return K[K.length-1][1]};
const frameAt=u=>look(KEYS,u);

const touch=matchMedia('(hover:none)').matches,save=!!(navigator.connection&&navigator.connection.saveData);
let tabH=48,W=0,H=0,D=1,por=false,unit=1,y0=0,tour=null,u=0,tu=0,last=0,dirty=true,vis=true,step=2,set='d';
let imgs=new Map(),order=[],busy=0,gen=0;
const name=f=>`assets/lab/${set}/f${String(f).padStart(4,'0')}.webp`;
/* no frames, no walk: fall back to the plain photos and cards */
let bad=0,dead=false;const plainPage=()=>{if(dead)return;dead=true;R.classList.remove('live')};
setTimeout(()=>{if(!imgs.size&&!old)plainPage()},9000);
const frames=()=>{const a=[];for(let f=0;f<=719;f+=step)a.push(f);return a};
let old=null,net=false;
const queue=()=>{gen++;old=imgs.size?imgs:old;imgs=new Map();busy=0;const all=frames(),seen=new Set();order=[];
  for(const s of net?[32]:[32,16,8,4])for(const f of all)if(!seen.has(f)&&(f%s===0)){seen.add(f);order.push(f)}pump()};
const pump=()=>{const g=gen;while(busy<8&&order.length){
    /* the coarse pass first, then whatever is closest to the camera */
    let k=0;if(imgs.size>24){const c=frameAt(u);let best=1e9;for(let i=0;i<order.length;i++){const d=Math.abs(order[i]-c);if(d<best){best=d;k=i}}}
    const f=order.splice(k,1)[0],im=new Image();im.decoding='async';busy++;
    im.onload=()=>{if(g!==gen)return;busy--;imgs.set(f,im);if(Math.abs(f-frameAt(u))<40)dirty=true;pump()};
    im.onerror=()=>{if(g!==gen)return;busy--;bad++;if(bad>20&&!imgs.size)return plainPage();pump()};im.src=name(f)}};
const nearest=f=>{let b=null,d=1e9;const r=Math.min(Math.floor(719/step)*step,Math.round(f/step)*step);if(imgs.has(r))return imgs.get(r);
  for(const[k,im]of(imgs.size?imgs:old||imgs)){const e=Math.abs(k-f);if(e<d){d=e;b=im}}return b};

/* ---- the camera film: short closed groups of frames, decoded by the graphics card, reachable in both directions ---- */
const clip=(()=>{
  let m=null,dir='',off=null,segs=[],want=[],dec=null,cache=new Map(),have=new Set(),work=null,ok=false,tok=0,last=0,fails=0;
  const G=()=>m.gop,ng=()=>Math.ceil(m.f.length/m.gop),SG=()=>m.seg/m.gop;
  const drop=g=>{for(let i=g*G();i<(g+1)*G();i++){const b=cache.get(i);if(b){b.close();cache.delete(i)}}have.delete(g)};
  const stop=()=>{tok++;ok=false;try{dec&&dec.state!=='closed'&&dec.close()}catch(e){}dec=null;work=null;for(const b of cache.values())b.close();cache.clear();have.clear();m=null};
  const make=t=>{dec=new VideoDecoder({output:async v=>{const i=Math.round(v.timestamp/1000);if(t!==tok){v.close();return}
        try{const b=await createImageBitmap(v);v.close();if(t!==tok){b.close();return}const o=cache.get(i);o&&o.close();cache.set(i,b);if(Math.abs(i-last)<=2)dirty=true}catch(e){v.close()}},
      error:()=>{if(t!==tok)return;work=null;if(++fails>3){ok=false;return}try{make(t)}catch(e){ok=false}}});
    dec.configure({codec:m.codec,codedWidth:m.w,codedHeight:m.h,optimizeForLatency:true,hardwareAcceleration:'no-preference'})};
  const load=async(k,t)=>{segs[k]=1;try{const q=await fetch(`assets/lab/${dir}/s${String(k).padStart(2,'0')}.bin?v=${m.v||1}`);if(!q.ok)throw 0;const b=new Uint8Array(await q.arrayBuffer());if(t===tok){segs[k]=b;dirty=true;next(t)}}catch(e){if(t===tok)segs[k]=0}};
  let flying=0,seg0=-1;const next=t=>{if(t!==tok||!m)return;const n=segs.length,c=Math.floor(last/m.seg);
    while(flying<2){let b=-1,d=1e9;for(let k=0;k<n;k++)if(!segs[k]&&Math.abs(k-c-.2)<d){d=Math.abs(k-c-.2);b=k}if(b<0||d>2.6)return;/* only the stretch around the visitor */flying++;load(b,t).finally(()=>{flying--;next(t)})}};
  const pumpG=async t=>{if(work||!ok)return;const g=want.find(g=>!have.has(g)&&segs[Math.floor(g/SG())]&&segs[Math.floor(g/SG())]!==1);if(g===undefined)return;
    work=g;const a=g*G(),b=Math.min(m.f.length,a+G()),sg=segs[Math.floor(g/SG())],base=off[Math.floor(a/m.seg)*m.seg];
    try{for(let i=a;i<b;i++)dec.decode(new EncodedVideoChunk({type:i===a?'key':'delta',timestamp:i*1000,data:sg.subarray(off[i]-base,off[i+1]-base)}));await dec.flush();if(t===tok)have.add(g)}catch(e){}
    if(t===tok){work=null;pumpG(t)}};
  return{async open(d){stop();dir=d;const t=tok;if(!('VideoDecoder'in window)||!('createImageBitmap'in window)||save)return false;
      try{const q=await fetch(`assets/lab/${d}/clip.json?v=30`);if(!q.ok)return false;const j=await q.json();j.v=30;const c=await VideoDecoder.isConfigSupported({codec:j.codec,codedWidth:j.w,codedHeight:j.h});if(t!==tok||!c.supported)return false;
        m=j;off=[0];for(const z of m.z)off.push(off[off.length-1]+z);segs=new Array(Math.ceil(m.f.length/m.seg)).fill(0);make(t);ok=true;next(t);return true}catch(e){return false}},
    /* the frame for camera position f, or null while it is still on its way */
    get(f,v){if(!ok||!m)return null;const F=m.f;let a=0,b=F.length-1;while(a<b){const c=(a+b)>>1;F[c]<f?a=c+1:b=c}if(a&&f-F[a-1]<F[a]-f)a--;last=a;
      const g=Math.floor(a/G()),d=v<0?-1:1,keep=touch?[g,g+d,g-d]:[g,g+d,g-d,g+2*d];want=keep.filter(x=>x>=0&&x<ng());if(Math.floor(a/m.seg)!==seg0){seg0=Math.floor(a/m.seg);next(tok)}for(const x of[...have])if(!want.includes(x))drop(x);pumpG(tok);
      let im=cache.get(a);if(im)return im;for(let e=1;e<=3;e++){im=cache.get(a-e)||cache.get(a+e);if(im)return im}return null},
    on:()=>ok,info:()=>({ok,frames:m&&m.f.length,cached:cache.size,segs:segs.filter(x=>x&&x!==1).length+'/'+segs.length})}})();

/* ---- draw ---- */
const wall={};const wallLoad=n=>{const k=set+n;if(wall[k])return;wall[k]=1;fetch(`assets/lab/${set}/${n}.webp?v=30`).then(r=>r.blob()).then(createImageBitmap).then(b=>{wall[k]=b;dirty=true}).catch(()=>{wall[k]=0})};
const nightImg=()=>{const n=['o0','o1','o2'];n.forEach(wallLoad);const v=n.map(x=>wall[set+x]);return v.every(x=>x&&x!==1)?v:null};
const wallImg=()=>{wallLoad('w1');wallLoad('w2');const a=wall[set+'w1'],b=wall[set+'w2'];return a&&b&&a!==1&&b!==1?[a,b]:null};
const cover=(im,x,y,w,h)=>{const s=Math.max(w/(im.naturalWidth||im.width),h/(im.naturalHeight||im.height)),iw=(im.naturalWidth||im.width)*s,ih=(im.naturalHeight||im.height)*s;return[x+(w-iw)/2,y+(h-ih)/2,iw,ih]};
let box=[0,0,1,1];
const pt=(k,f)=>{const a=tour&&tour[por?'m':'d'][k];if(!a)return null;const st=por?4:2,i=clamp(f/st,0,a.length-1),q=Math.floor(i),b=a[Math.min(a.length-1,q+1)],c=a[q],e=i-q;return[box[0]+lerp(c[0],b[0],e)*box[2],box[1]+lerp(c[1],b[1],e)*box[3],c[2]]};
const pins=$$('.pin').map(el=>({el,k:el.dataset.p,r:el.dataset.r.split(',').map(Number),w:0})),cards=$$('.rm').map(el=>({el,r:el.dataset.u.split(',').map(Number)}));
const rects=$$('#planR rect'),btns=$$('.plan button');
const draw=t=>{
  const f=frameAt(u),k=ss(0,1.15,u),im=clip.get(f,tu-u)||nearest(f)||(wall[set+'o0']!==1&&wall[set+'o0'])||null;
  cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
  /* the window is a folder when it opens and again when the tour ends */
  const e2=ss(END-.4,END,u),q2=Math.max(1-k,e2),x=12*q2,y=y0*(1-k),w=W-2*x,h=H-y-12*q2,r=28*q2,rt=28*(1-k);
  if(im){box=cover(im,x,y,w,h);cx.save();cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+w-rt,y);cx.arcTo(x+w,y,x+w,y+rt,rt);cx.lineTo(x+w,y+h-r);cx.arcTo(x+w,y+h,x+w-r,y+h,r);cx.lineTo(x+r,y+h);cx.arcTo(x,y+h,x,y+h-r,r);cx.closePath();cx.clip();
    cx.imageSmoothingQuality='high';cx.drawImage(im,...box);
    if(u<LIT[2][1]){const N=nightImg();if(!N){cx.fillStyle='#131313';cx.fillRect(x,y,w,h);const o=wall[set+'o0'];if(o&&o!==1&&u<LIT[0][0])cx.drawImage(o,...box)}else{const z=LIT.map(q=>ss(q[0],q[1],u));
        /* each lamp group catches with one short dip, as a tube does */
        const dip=x=>x<=0||x>=1?x:clamp(x-.45*Math.exp(-Math.pow((x-.42)/.12,2)));
        cx.globalAlpha=1;cx.drawImage(N[0],...box);for(let i=1;i<3;i++){const al=dip(z[i-1]);if(al>0){cx.globalAlpha=al;cx.drawImage(N[i],...box)}}if(z[2]>0){cx.globalAlpha=z[2];cx.drawImage(im,...box)}cx.globalAlpha=1}}
    cx.restore();
    const wi=u>4.5&&u<10&&wallImg();if(wi&&!wall.warm){wall.warm=1;cx.globalAlpha=.004;cx.drawImage(wi[0],0,0,W,H);cx.drawImage(wi[1],0,0,W,H);cx.globalAlpha=1}if(wi&&u>WALL[0]&&u<WALL[1]){const q=(u-WALL[0])/(WALL[1]-WALL[0]),e=q*q*(3-2*q),bw=W*(por?.34:.13),X=lerp(W+4,-bw-4,e);
      cx.drawImage(wi[0],...box);cx.save();cx.beginPath();cx.rect(X+bw,0,W,H);cx.clip();cx.drawImage(wi[1],...box);cx.restore();cx.fillStyle='#131313';cx.fillRect(X,0,bw,H)}}
  lhT.style.transform=`translateY(${-k*90}px)`;{const o=1-clamp(k*2.2);lhT.style.opacity=o;lhT.style.pointerEvents=o<.3?'none':''}document.body.classList.toggle('at-hero',u<.35&&vis);
  tab.style.transform=`translate(${x}px,${y-tabH+1}px)`;tab.style.visibility=k>.8?'hidden':'';
  /* labels on the instruments */
  
  let cardOn=null;for(const c of cards)if(u>=c.r[0]-.15&&u<=c.r[1]){const h=c.el.offsetHeight+50,b=por?74:30;cardOn={t:H-b-h-10,l:c.el.offsetLeft-10,r:c.el.offsetLeft+c.el.offsetWidth+10}}
  for(const p of pins){const on=f>=p.r[0]&&f<=p.r[1],q=on&&pt(p.k,f);let o=0;
    if(q){p.w=p.w||p.el.offsetWidth;const left=q[0]+26+p.w>W-10;const X=left?q[0]-23-p.w:q[0]+23;
      const hid=q[0]<14||q[0]>W-14||q[1]<96||X<8||(cardOn&&q[1]>cardOn.t&&X<cardOn.r&&X+p.w>cardOn.l)||(!por&&q[1]>H-290&&X+p.w>W-270);
      o=hid?0:Math.min(1,(f-p.r[0])/5,(p.r[1]-f)/5);p.el.classList.toggle('l',left);p.el.style.transform=`translate(${X.toFixed(1)}px,${(q[1]-17).toFixed(1)}px)`}
    p.el.style.opacity=clamp(o).toFixed(2)}
  for(const c of cards)c.el.classList.toggle('on',u>=c.r[0]&&u<=c.r[1]);
  plan.classList.toggle('on',u>1.45&&u<END+.02);
  const room=f<322?1:f<437?2:f<600?3:4;rects.forEach(e=>e.classList.toggle('on',+e.dataset.k===room));btns.forEach(e=>{const on=+e.dataset.k===room;e.classList.toggle('on',on);on?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current')});
};
const size=()=>{W=stage.clientWidth;H=stage.clientHeight;D=Math.min(devicePixelRatio||1,1.75);const cw=Math.round(W*D),ch=Math.round(H*D);if(cv.width!==cw||cv.height!==ch){cv.width=cw;cv.height=ch}tabH=tab.offsetHeight;unit=(walk.offsetHeight-H)/END;
  const p=W<H;if(p!==por||!imgs.size&&!busy){por=p;set=p?'m':'d';step=4;net='VideoDecoder'in window&&!save;queue();clip.open(set).then(v=>{if(!v&&net){net=false;queue()}})}
  lhT.style.transform='';const b=$('.wrap',lhT).getBoundingClientRect().bottom-stage.getBoundingClientRect().top;y0=Math.min(H*.8,b+tabH+(W<900?22:34));pins.forEach(p=>p.w=0);dirty=true};
const read=()=>{const r=walk.getBoundingClientRect();tu=clamp(-r.top/unit,0,END);vis=r.bottom>-50&&r.top<innerHeight+50};
const tick=t=>{if(dead)return;requestAnimationFrame(tick);const dt=Math.min(64,t-last||16);last=t;read();
  if(vis){const d=tu-u;if(Math.abs(d)>3)u=tu;else if(Math.abs(d)>.0004)u+=d*(1-Math.pow(.0016,dt/1000*2.1));else u=tu;
    if(dirty||Math.abs(d)>.0004){dirty=false;try{draw(t)}catch(e){}}}};

/* plan buttons fly the camera to a room */
let fly=0;const goTo=v=>{const s=scrollY,e=walk.offsetTop+v*unit,n=++fly,t0=performance.now(),T=clamp(Math.abs(e-s)/unit*260,700,2400);
  const f=t=>{if(n!==fly)return;const k=clamp((t-t0)/T),q=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;scrollTo({top:lerp(s,e,q),behavior:'instant'});if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
btns.forEach(b=>b.addEventListener('click',()=>goTo(+b.dataset.go)));
['wheel','touchstart'].forEach(e=>addEventListener(e,()=>fly++,{passive:true}));
addEventListener('keydown',e=>{if(/^(Arrow|Page|Home|End)/.test(e.key)||e.key===' '&&!e.target.closest('button,a,summary'))fly++});
lhT.addEventListener('focusin',()=>{if(tu>.5)scrollTo({top:walk.offsetTop,behavior:'instant'})});

/* plain words: each word lands as it is reached */
const ph=$('[data-fill]');[...ph.childNodes].forEach(n=>{if(n.nodeType===3){const f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(w=>{if(!w.trim())f.append(w);else{const s=document.createElement('span');s.className='w';s.textContent=w;f.append(s)}});n.replaceWith(f)}});
const ws=$$('.w,.cap',ph),ffs=$$('.ff'),fin=$('#fin');
const rest=()=>{const r=ph.getBoundingClientRect(),V=innerHeight,p=clamp((V*.86-r.top)/(r.height+V*.36));ws.forEach((w,i)=>w.classList.toggle('on',p*ws.length*1.04>i+.5));
  const g=fin.getBoundingClientRect(),q=clamp(-g.top/(g.height-V));fin.dataset.s=g.top>V?0:q>.5?4:q>.36?3:q>.22?2:q>.08?1:0;fin.style.setProperty('--fi',clamp(g.top/V).toFixed(3))};
addEventListener('scroll',rest,{passive:true});
fin.addEventListener('focusin',()=>{if(fin.dataset.s!=='4')scrollTo({top:fin.offsetTop+fin.offsetHeight-innerHeight,behavior:'instant'})});

fetch('assets/lab/tour.json?v=1').then(r=>r.ok?r.json():null).then(j=>{if(j&&j.d&&j.m&&j.cam){tour=j;dirty=true}}).catch(()=>{});
size();read();u=tu;rest();addEventListener('resize',()=>{size();rest()});if(document.fonts)document.fonts.ready.then(size);
requestAnimationFrame(tick);
if(new URLSearchParams(location.search).has('debug'))window.__lab={jump:v=>{scrollTo({top:walk.offsetTop+v*unit,behavior:'instant'});read();u=tu;dirty=true},state:()=>({u,f:frameAt(u),n:imgs.size,clip:clip.info()})};
})();
