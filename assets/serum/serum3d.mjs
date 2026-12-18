import * as THREE from 'three';

// Timeline in seconds; edit these boundaries to retime the five stages.
const TIME = Object.freeze({
  lineEnd: 2.4, sketchEnd: 4.4, wrapEnd: 6.4, solidEnd: 8.0,
  lifePeriod: 9.0, scanPeriod: 6.0, scanDuration: 2.0
});
const DIM = Object.freeze({ w: 50, d: 25, h: 72.5, total: 116,
  printW: 41.5, printH: 57, printY: 35.5, faceZ: 12.55 });
const INK = 0x342a48;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp(x); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x+2, 3)/2; };
const phase = (t, a, b) => ease((t-a)/(b-a));
const mix = (a, b, p) => a + (b-a)*p;
const mounted = new WeakMap();

// Rounded XZ perimeter, counterclockwise as seen from above.
function perimeter(w, d, r, y, segments = 10) {
  const points = [];
  for (let corner = 0; corner < 4; corner++) {
    const a = corner * Math.PI/2;
    const cx = (corner === 0 || corner === 3 ? 1 : -1)*(w/2-r);
    const cz = (corner < 2 ? 1 : -1)*(d/2-r);
    for (let j = 0; j <= segments; j++) {
      const angle = a + j/segments*Math.PI/2;
      points.push(new THREE.Vector3(cx+r*Math.cos(angle), y, cz+r*Math.sin(angle)));
    }
  }
  return points;
}

// Loft actual fillets: vertical R3, bottom R3, shoulder R4. Flat faces remain
// exactly at z +/-12.5, including the entire 41.5 x 57 print rectangle.
function bodyGeometry() {
  const rows = [];
  const add = (y, inset) => rows.push(perimeter(DIM.w-2*inset, DIM.d-2*inset,
    Math.max(0.001, 3-inset), y));
  for (let i=0; i<=10; i++) {
    const a = i/10*Math.PI/2;
    add(3-3*Math.cos(a), 3-3*Math.sin(a));
  }
  for (const y of [16, 30, 44, 58, 68.5]) add(y, 0);
  for (let i=1; i<=12; i++) {
    const a = i/12*Math.PI/2;
    add(68.5+4*Math.sin(a), 4-4*Math.cos(a));
  }
  const n = rows[0].length, positions = [], indices = [];
  rows.forEach(row => row.forEach(p => positions.push(p.x,p.y,p.z)));
  for (let k=0; k<rows.length-1; k++) for (let j=0; j<n; j++) {
    const a=k*n+j, b=k*n+(j+1)%n, c=a+n, d=b+n;
    indices.push(a,c,b,b,c,d);
  }
  const bottom = positions.length/3;
  positions.push(0,0,0, 0,DIM.h,0);
  for (let j=0; j<n; j++) {
    const next=(j+1)%n, top=(rows.length-1)*n;
    indices.push(bottom,j,next, bottom+1,top+next,top+j);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const colours = [], top = new THREE.Color('#3B3B47'), base = new THREE.Color('#7A798F');
  const c = new THREE.Color();
  for (let i=0;i<positions.length;i+=3) {
    c.copy(base).lerp(top,positions[i+1]/DIM.h);
    colours.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  return { geometry, rows };
}

function segmentsGeometry(segments) {
  return new THREE.BufferGeometry().setFromPoints(segments.flat());
}
function contourSegments(points) {
  return points.flatMap((p,i) => [p,points[(i+1)%points.length]]);
}
function rectangleSegments(w,h) {
  const pts=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
  return pts.map((p,i)=>[new THREE.Vector3(...p,0),new THREE.Vector3(...pts[(i+1)%4],0)]);
}
// Subdivide strokes so drawRange produces a moving pen, not four sudden edges.
function penGeometry(segments, dashed = false) {
  const pts=[];
  for (const [a,b] of segments) {
    const length=a.distanceTo(b), step=dashed ? 2.4 : 0.35;
    const count=Math.ceil(length/step);
    for(let i=0;i<count;i++) {
      const from=dashed ? i*step/length : i/count;
      const to=dashed ? Math.min(1,(i*step+1.25)/length) : (i+1)/count;
      pts.push(a.clone().lerp(b,from),a.clone().lerp(b,to));
    }
  }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

export function mountSerum(canvas) {
  if (mounted.has(canvas)) return mounted.get(canvas);
  // Probe before constructing WebGLRenderer, avoiding its console error on
  // machines without WebGL2. Context and renderer belong to this canvas only.
  const options={alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true};
  let context;
  try { context=canvas.getContext('webgl2',options); } catch { return null; }
  if (!context) return null;
  let renderer;
  try { renderer=new THREE.WebGLRenderer({canvas,context,...options}); } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.NoToneMapping;
  renderer.localClippingEnabled=true;

  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-60,60,70,-70,0.1,600);
  camera.position.set(0,0,260);
  const root=new THREE.Group();
  root.position.y=-DIM.total/2;
  scene.add(root);
  const bottle=new THREE.Group();
  root.add(bottle);
  let fineWire=null;
  scene.add(new THREE.HemisphereLight(0xffffff,0x888193,2));
  function light(colour,intensity,x,y,z) {
    const l=new THREE.DirectionalLight(colour,intensity);
    l.position.set(x,y,z); scene.add(l);
  }
  light(0xffffff,2.2,-70,110,100);
  light(0xe6deff,1.6,60,40,-80);
  light(0xffffff,0.55,80,-10,90);

  const clipping=new THREE.Plane(new THREE.Vector3(0,-1,0),-DIM.total/2);
  const lineMaterial=new THREE.LineBasicMaterial({color:INK,transparent:true,opacity:0.8,
    depthWrite:false,clippingPlanes:[clipping]});
  /* r79 (Diaa: lines like the lab tools, visible on the purple gradient face): every line and the label art take Lab White
     above the face's mid-tone and Amethyst 950 below it, decided per pixel in screen space */
  const inkUniforms={uSplit:{value:-1e5},uBand:{value:1.5}, /* r127 Diaa "fix this gradient white mark": the 28 px blend turned the dense lines into a grey-white smear; the switch is now crisp */uLight:{value:new THREE.Color('#1E152D')}, /* r130 Diaa "I want all one colour, as the rest of it": every line is Amethyst 950, top to bottom (no split colour) */uDark:{value:new THREE.Color('#1E152D')}};
  function inkify(m) {
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,inkUniforms);
      sh.fragmentShader=`uniform float uSplit; uniform float uBand; uniform vec3 uLight; uniform vec3 uDark;
`+
        sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
          'vec4 diffuseColor = vec4( mix( uDark, uLight, smoothstep( uSplit - uBand, uSplit + uBand, gl_FragCoord.y ) ), opacity );');};
    m.customProgramCacheKey=()=>'sarlabs-ink'; m.needsUpdate=true; return m;
  }
  inkify(lineMaterial);
  const wireMaterial=inkify(lineMaterial.clone()); wireMaterial.opacity=0.16; wireMaterial.clippingPlanes=[clipping];
  const glass=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,
    roughness:0.25,metalness:0.05,clearcoat:0.55,clearcoatRoughness:0.2,
    transparent:true,opacity:0});
  const neckMaterial=new THREE.MeshPhysicalMaterial({color:0x3b3b47,roughness:0.24,
    clearcoat:0.5,transparent:true,opacity:0});
  const collarMaterial=new THREE.MeshStandardMaterial({color:0x121214,roughness:0.36,
    metalness:0.18,transparent:true,opacity:0});
  const rubberMaterial=new THREE.MeshStandardMaterial({color:0x101012,roughness:0.48,
    transparent:true,opacity:0});
  const solidMaterials=[glass,neckMaterial,collarMaterial,rubberMaterial];
  const solids=new THREE.Group(), drawing=new THREE.Group();
  bottle.add(solids,drawing);
  const body=bodyGeometry();
  solids.add(new THREE.Mesh(body.geometry,glass));
  const major=[], minor=[];
  for(const rowIndex of [0,10,15,27]) major.push(...contourSegments(body.rows[rowIndex]));
  for(const rowIndex of [6,11,12,13,14,21]) minor.push(...contourSegments(body.rows[rowIndex]));
  for(const j of [0,10,11,21,22,32,33,43]) for(let k=0;k<body.rows.length-1;k++) {
    major.push(body.rows[k][j],body.rows[k+1][j]);
  }
  drawing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(major),lineMaterial));
  drawing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(minor),wireMaterial));
  /* r76 (Diaa 2026-12-08: the first animation style like the flask): dense wire on every row and column of the glass, and Lab Black
     light pulses that run up the columns while the bottle is a drawing */
  const dense=[];
  body.rows.forEach(row=>dense.push(...contourSegments(row)));
  const nCol=body.rows[0].length;
  for(let j=0;j<nCol;j+=2) for(let k=0;k<body.rows.length-1;k++) dense.push(body.rows[k][j],body.rows[k+1][j]);
  drawing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(dense),wireMaterial));
  {const fine=[];const ring=(y,inset)=>perimeter(DIM.w-2*inset,DIM.d-2*inset,Math.max(0.001,3-inset),y,4);
    for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;fine.push(ring(3-3*Math.cos(a),3-3*Math.sin(a)));}
    for(let y=6;y<68.5;y+=3.4)fine.push(ring(y,0));
    for(let i=0;i<=5;i++){const a=i/5*Math.PI/2;fine.push(ring(68.5+4*Math.sin(a),4-4*Math.cos(a)));}
    const n=fine[0].length,pos=[],idx=[];fine.forEach(r=>r.forEach(q=>pos.push(q.x,q.y,q.z)));
    for(let k=0;k<fine.length-1;k++)for(let j=0;j<n;j++){const a0=k*n+j,b0=k*n+(j+1)%n;idx.push(a0,a0+n,b0,b0,a0+n,b0+n);}
    const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setIndex(idx);
    const fineMat=inkify(wireMaterial.clone());fineMat.opacity=0.5;fineMat.clippingPlanes=[clipping];
    const fw=new THREE.LineSegments(new THREE.WireframeGeometry(fg),fineMat);drawing.add(fw);fineWire=fw;}
  const pulseMaterial=inkify(new THREE.LineBasicMaterial({color:0x131313,transparent:true,opacity:0,depthWrite:false,clippingPlanes:[clipping]}));
  const pulses=[];
  for(let j=0;j<nCol;j+=3){
    const pts=body.rows.map(r=>r[j]);
    const g=new THREE.BufferGeometry().setFromPoints(pts);
    const l=new THREE.Line(g,pulseMaterial); l.userData={n:pts.length,ph:(j*0.173)%1,sp:0.22+(j%5)*0.035};
    g.setDrawRange(0,0); drawing.add(l); pulses.push(l);
  }

  /* r75 (Zeko): the dropper parts also get vertical silhouette lines, so the line drawing reads as a solid form, not only rims */
  function verticals(radiusAt,y0,y1,n=8,steps=10) {
    const pts=[];
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
      for(let k=0;k<steps;k++){const ya=y0+(y1-y0)*k/steps,yb=y0+(y1-y0)*(k+1)/steps,ra=radiusAt(ya),rb=radiusAt(yb);
        pts.push(new THREE.Vector3(c*ra,ya,s*ra),new THREE.Vector3(c*rb,yb,s*rb));}}
    drawing.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),lineMaterial));
  }
  function part(geometry,material,y,wireGeometry) {
    const mesh=new THREE.Mesh(geometry,material); mesh.position.y=y; solids.add(mesh);
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,28),lineMaterial);
    edges.position.y=y; drawing.add(edges);
    const wire=new THREE.LineSegments(new THREE.WireframeGeometry(wireGeometry),wireMaterial);
    wire.position.y=y; drawing.add(wire); wireGeometry.dispose();
  }
  part(new THREE.CylinderGeometry(9,9,3.5,48),neckMaterial,74.25,
    new THREE.CylinderGeometry(9,9,3.5,12,1));
  part(new THREE.CylinderGeometry(11.75,11.75,19,64),collarMaterial,85.5,
    new THREE.CylinderGeometry(11.75,11.75,19,16,2));
  const profile=[new THREE.Vector2(0,0),new THREE.Vector2(6,0),
    new THREE.Vector2(5.65,0.7),new THREE.Vector2(5.5,2),new THREE.Vector2(5.5,15.5)];
  for(let i=1;i<=16;i++) {
    const a=i/16*Math.PI/2;
    profile.push(new THREE.Vector2(5.5*Math.cos(a),15.5+5.5*Math.sin(a)));
  }
  profile[profile.length-1].x=0;
  part(new THREE.LatheGeometry(profile,48),rubberMaterial,95,
    new THREE.LatheGeometry(profile.filter((_,i)=>i<5 || i%4===0 || i===profile.length-1),12));
  verticals(()=>9,72.5,76,8,1);
  verticals(()=>11.75,76,95,10,2);
  verticals(y=>{const u=y-95;if(u<=15.5)return 5.5;const s=Math.min(1,(u-15.5)/5.5);return 5.5*Math.cos(Math.asin(s));},95,116,8,12);

  // r95 Diaa: "make the circle that builds the bottle like this one": one wide, flat, solid ellipse (a thin torus, so the stroke
  // keeps its weight all round), about 2.4x the bottle width, seen almost edge-on
  const ring=new THREE.Mesh(new THREE.TorusGeometry(DIM.w/2+1,0.3,8,200),
    inkify(new THREE.MeshBasicMaterial({color:INK,transparent:true,opacity:0.9,depthWrite:false})));
  ring.rotation.x=Math.PI/2-0.075;
  // r98 Diaa: "make it straight": the ring does not turn with the bottle, so it stays a level ellipse
  root.add(ring);
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced=media.matches, elapsed=0, last=null, frame=0, onScreen=false;
  let disposed=false, lost=false, width=0, height=0, aspect=1, solidMode=false;
  const textures=new Set(), pendingImages=new Set();

  // r78: after the wrap, the approved Blender render (v3c, Diaa V768) takes over from the line build.
  // Chrome/Firefox/Edge play the VP9 alpha loop; Safari/iOS and reduced motion get the still alpha poster.
  const RENDER_BOX={top:71/1300,bottom:1226/1300,cx:454.5/900,aspect:900/1300};
  const TAKE_START=TIME.wrapEnd-0.2, TAKE_END=TIME.wrapEnd+1.1;
  let renderEl=null, renderIsVideo=false;
  {
    const loopSrc=canvas.dataset.loop, posterSrc=canvas.dataset.poster, ua=navigator.userAgent;
    renderIsVideo=!!loopSrc && !reduced && /Chrome|Chromium|Firefox|Edg\//.test(ua) && !/iPhone|iPad|iPod|CriOS|FxiOS/.test(ua);
    if(renderIsVideo || posterSrc) {
      renderEl=document.createElement(renderIsVideo?'video':'img');
      renderEl.className='serum-render';renderEl.setAttribute('aria-hidden','true');
      if(renderIsVideo) {
        renderEl.muted=true;renderEl.loop=true;renderEl.playsInline=true;renderEl.preload='auto';
        renderEl.setAttribute('muted','');renderEl.setAttribute('playsinline','');
        if(posterSrc)renderEl.poster=posterSrc;
        renderEl.src=loopSrc;
      } else {renderEl.alt='';renderEl.decoding='async';renderEl.src=posterSrc;}
      renderEl.style.cssText='position:absolute;pointer-events:none;opacity:0;max-width:none;will-change:opacity,filter';
      canvas.insertAdjacentElement('afterend',renderEl);
    }
  }

  /* r86 Diaa 2026-12-08 (V777): "when it turns into the 3D premium visual, make points come from it like specifications:
     well-designed packaging, hygienic and modern, glass type, the gradient of colours; then make the one bottle become many
     bottles, then refer to the number 1,000 pieces". Runs after the render has taken over, on an 18 s cycle:
     callouts out of the bottle, then the one bottle becomes rows of the same turning bottle and the counter runs to 1,000. */
  const STORY={len:18, coIn:1.0, coOut:8.0, armyIn:8.6, armyHold:10.4, armyOut:15.0, armyEnd:16.4};
  const CALLOUTS=[
    /* r124 Diaa: "make the texts more convincing and direct for real customers, about the formulas and important things".
       Each line comes from facts already on the site: own R&D lab, stability and compatibility testing, market readiness (INCI, claims), ISO 22716 */
    {y:.13,side:1,t:'Formula from our own R&D lab',m:'Own R&D formula'},
    {y:.42,side:1,t:'Stability-tested with its pack',m:'Stability-tested'},
    {y:.62,side:-1,t:'Label ready for your market',m:'Market-ready label'},
    {y:.912,side:-1,t:'Made under ISO 22716 GMP',m:'ISO 22716 GMP'}];
  let coEl=null, armyCv=null, armyCtx=null, countEl=null;
  if(renderEl) {
    if(!document.getElementById('serum-story-css')) {
      const st=document.createElement('style'); st.id='serum-story-css';
      st.textContent=`.serum-co{position:absolute;pointer-events:none;z-index:3}
.serum-co .c{position:absolute;left:0;top:0;display:flex;align-items:center;gap:0;opacity:0;transition:opacity .5s cubic-bezier(.215,.61,.355,1)}
.serum-co .c.r{flex-direction:row}.serum-co .c.l{flex-direction:row-reverse}
.serum-co .c i{width:12px;height:12px;border-radius:50%;background:#EDEDEC;box-shadow:0 0 0 3px rgba(30,21,45,.55);flex:none;transform:scale(0);transition:transform .6s cubic-bezier(.34,1.56,.64,1)}
.serum-co .c b{display:block;height:2px;width:0;background:#EDEDEC;transition:width .7s cubic-bezier(.65,.05,0,1) .15s}
.serum-co .c span{font:500 12px/1.2 'Geist Mono',ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;color:#131313;background:#EDEDEC;border-radius:999px;padding:7px 11px;opacity:0;transform:translateX(calc(var(--s) * -8px));transition:opacity .5s .55s,transform .7s cubic-bezier(.65,.05,0,1) .5s}
.serum-co .c.on{opacity:1}.serum-co .c.on i{transform:scale(1)}.serum-co .c.on b{width:clamp(26px,3vw,48px)}.serum-co .c.on span{opacity:1;transform:none}
.serum-army{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
.serum-count{position:absolute;left:0;top:0;pointer-events:none;z-index:4;white-space:nowrap;font:500 11px/1.25 'Geist Mono',ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:#131313;background:#EDEDEC;border-radius:16px;padding:10px 13px 11px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;opacity:0;transition:opacity .5s}
.serum-count b{font:600 28px/1 Geist,system-ui,sans-serif;letter-spacing:-.035em;text-transform:none;color:#1E152D;min-width:3.1em;font-variant-numeric:tabular-nums}
.serum-count.on{opacity:1}
@media (max-width:600px){.serum-co .c span{font-size:10.5px;padding:6px 9px}}`;
      document.head.appendChild(st);
    }
    coEl=document.createElement('div'); coEl.className='serum-co'; coEl.setAttribute('aria-hidden','true');
    coEl.innerHTML=CALLOUTS.map(c=>`<div class="c ${c.side>0?'r':'l'}" style="--s:${c.side}"><i></i><b></b><span>${c.t}</span></div>`).join('');
    renderEl.insertAdjacentElement('afterend',coEl);
    armyCv=document.createElement('canvas'); armyCv.className='serum-army'; armyCv.setAttribute('aria-hidden','true');
    canvas.insertAdjacentElement('beforebegin',armyCv); armyCtx=armyCv.getContext('2d');
    countEl=document.createElement('div'); countEl.className='serum-count'; countEl.setAttribute('aria-hidden','true');
    countEl.innerHTML='<span>From</span><b>1</b><span>units per<br>product</span>';
    coEl.insertAdjacentElement('afterend',countEl);
  }
  const fmt=n=>n.toLocaleString('en-US');
  function story(t,k) {
    if(!renderEl) return;
    const box={x:renderEl.offsetLeft,y:renderEl.offsetTop,w:renderEl.offsetWidth,h:renderEl.offsetHeight};
    const ax=box.x+RENDER_BOX.cx*box.w, base=box.y+RENDER_BOX.bottom*box.h;
    const life=t-TAKE_END, on=life>0;
    // dark mode inverts .hqwire for the line art; invert the story layers back like the render
    const inv=document.documentElement.dataset.theme==='dark'?'invert(1) hue-rotate(180deg)':'';
    if(coEl.style.filter!==inv){coEl.style.filter=inv;countEl.style.filter=inv;armyCv.style.filter=inv;}
    const L=reduced ? 4 : (on ? life%STORY.len : -1);
    // 1 callouts: dots on the bottle's axis (stable while it turns), leaders out to both sides
    const coShow=on && L>=STORY.coIn && L<STORY.coOut;
    coEl.style.left='0px';coEl.style.top='0px';coEl.style.width='0px';coEl.style.height='0px';
    const shortL=canvas.parentElement.clientWidth<600;
    [...coEl.children].forEach((c,i)=>{
      const d=CALLOUTS[i], y=box.y+d.y*box.h;
      const sp=c.querySelector('span'), want=shortL?d.m:d.t; if(sp.textContent!==want) sp.textContent=want;
      const shown=coShow && L>=STORY.coIn+i*0.45;
      c.classList.toggle('on',shown);
      const cw=c.offsetWidth;
      c.style.transform=`translate(${d.side>0 ? ax-6 : ax+6-cw}px,${y-6-Math.max(0,(c.offsetHeight-12)/2)}px)`;
    });
    // 2 one bottle becomes many: rows of the same turning bottle, receding; the main bottle shrinks into the front row
    let a=0;
    if(on && !reduced) {
      if(L>=STORY.armyIn && L<STORY.armyHold) a=ease((L-STORY.armyIn)/(STORY.armyHold-STORY.armyIn));
      else if(L>=STORY.armyHold && L<STORY.armyOut) a=1;
      else if(L>=STORY.armyOut && L<STORY.armyEnd) a=1-ease((L-STORY.armyOut)/(STORY.armyEnd-STORY.armyOut));
    }
    // Diaa V778/V779: "9 small bottles will be enough", "make a space between them and make them 3x3":
    // a 3x3 grid with even gaps, centred on the bottle; the main bottle shrinks into the middle cell
    const bh=box.h*(RENDER_BOX.bottom-RENDER_BOX.top), midF=(RENDER_BOX.top+RENDER_BOX.bottom)/2;
    const gap=bh*0.09, S1=(bh-2*gap)/(3*bh), sMain=1-(1-S1)*a;
    const cy=box.y+midF*box.h, rowStep=bh*S1+gap, colStep=0.6*box.w*S1+gap*1.2;
    const Wf=canvas.parentElement.clientWidth, cwid=countEl.offsetWidth||110, gapC=14;
    let dx=0; if(ax+1.5*colStep+gapC+cwid>Wf-10) dx=((Wf-(3*colStep+gapC+cwid))/2+1.5*colStep)-ax;
    renderEl.style.transformOrigin=`${RENDER_BOX.cx*100}% ${midF*100}%`;
    renderEl.style.transform=a>0?`translateX(${(dx*a).toFixed(1)}px) scale(${sMain.toFixed(4)})`:'';
    const W=canvas.parentElement.clientWidth, H=canvas.parentElement.clientHeight, dpr=Math.min(devicePixelRatio||1,2);
    if(a>0) {
      if(armyCv.width!==Math.round(W*dpr)||armyCv.height!==Math.round(H*dpr)){armyCv.width=Math.round(W*dpr);armyCv.height=Math.round(H*dpr);}
      armyCtx.setTransform(dpr,0,0,dpr,0,0); armyCtx.clearRect(0,0,W,H);
      const src=renderEl, ready=renderIsVideo ? renderEl.readyState>=2 : renderEl.complete;
      if(ready) for(let r=-1;r<=1;r++) for(let c=-1;c<=1;c++) {
        if(!r && !c) continue;
        const p=clamp(a*1.6-(Math.abs(r)+Math.abs(c))*0.18);
        if(p<=0) continue;
        const sc=S1*(0.7+0.3*p), w=box.w*sc, h=box.h*sc;
        const x=ax+dx*a+c*colStep*(0.6+0.4*p), y=cy+r*rowStep*(0.6+0.4*p);
        armyCtx.globalAlpha=p;
        armyCtx.drawImage(src, x-RENDER_BOX.cx*w, y-midF*h, w, h);
      }
      armyCtx.globalAlpha=1; armyCv.style.opacity='1';
    } else if(armyCv.style.opacity!=='0'){armyCtx.clearRect(0,0,armyCv.width,armyCv.height);armyCv.style.opacity='0';}
    // 3 the counter runs to 1,000 with the multiplication, above the rows
    const cOn=a>0.05;
    countEl.classList.toggle('on',cOn);
    if(cOn) {
      const n=L<STORY.armyHold ? Math.max(1,Math.round(1000*ease((L-STORY.armyIn)/(STORY.armyHold-STORY.armyIn)))) : 1000;
      const b=countEl.querySelector('b'); const v=fmt(n); if(b.textContent!==v)b.textContent=v;
      // the counter sits beside the grid (right, or left when there is no room), centred on it
      countEl.style.left=(ax+dx+1.5*colStep+gapC)+'px'; countEl.style.top=(cy-countEl.offsetHeight/2)+'px';
    }
  }

  // The free band under the text is measured once per layout (resize, fonts), reserving room for the longest
  // question (3 lines) and answer (3 lines), so the bottle never changes size while the questions rotate.
  let bandTop=null;
  function measureBand() {
    const hq=canvas.closest('.hq'), f0=canvas.getBoundingClientRect();
    const textEl=hq && (width<600 ? hq.querySelector('.hq-foot') : hq.querySelector('#hqA'));
    if(!textEl) return 0;
    let extra=0;
    for(const [sel,lines] of [['#hqQ',3],['#hqA',width<600?3:2]]) {
      const el=hq.querySelector(sel); if(!el) continue;
      const lh=parseFloat(getComputedStyle(el).lineHeight)||0;
      extra+=Math.max(0,lines*lh-el.getBoundingClientRect().height);
    }
    return Math.max(0,textEl.getBoundingClientRect().bottom-f0.top+extra+(width<600?10:16));
  }
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{bandTop=null;requestFrame();});
  function placeRender(k,take) {
    if(!renderEl)return;
    const bottleH=DIM.total*k;
    const h=bottleH/(RENDER_BOX.bottom-RENDER_BOX.top), w=h*RENDER_BOX.aspect;
    const s=renderEl.style;
    s.width=w+'px';s.height=h+'px';
    s.top=(canvas.offsetTop+camera.top*k-bottleH/2-RENDER_BOX.top*h)+'px';
    s.left=(canvas.offsetLeft-camera.left*k-RENDER_BOX.cx*w)+'px';
    s.opacity=String(take);
    // The parent .hqwire is inverted in dark mode for the line art; invert the render back.
    const dark=document.documentElement.dataset.theme==='dark'?'invert(1) hue-rotate(180deg) ':'';
    s.filter=dark+(take<1?`blur(${((1-take)*8).toFixed(2)}px)`:'');
    canvas.style.opacity=String(1-take);
    if(renderIsVideo) {
      if(take>0 && onScreen && !document.hidden && renderEl.paused) renderEl.play().catch(()=>{});
      if((!onScreen || document.hidden) && !renderEl.paused) renderEl.pause();
    }
  }

  function panel(attribute) {
    const group=new THREE.Group(); bottle.add(group);
    const artMaterial=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,
      opacity:0,depthWrite:false,side:THREE.FrontSide,toneMapped:false}); inkify(artMaterial);
    const art=new THREE.Mesh(new THREE.PlaneGeometry(DIM.printW,DIM.printH),artMaterial);
    art.visible=false; art.renderOrder=3; group.add(art);
    const crop=[];
    for(const x of [-1,1]) for(const y of [-1,1]) {
      const cx=x*DIM.printW/2, cy=y*DIM.printH/2;
      crop.push([new THREE.Vector3(cx+x*1.1,cy,0),new THREE.Vector3(cx+x*3.5,cy,0)],
        [new THREE.Vector3(cx,cy+y*1.1,0),new THREE.Vector3(cx,cy+y*3.5,0)]);
    }
    const strokes=[
      penGeometry(rectangleSegments(DIM.printW,DIM.printH)),
      penGeometry(rectangleSegments(DIM.printW-3,DIM.printH-3),true),penGeometry(crop)
    ].map(g=>{
      const m=inkify(new THREE.LineBasicMaterial({color:INK,transparent:true,opacity:0,depthWrite:false}));
      const line=new THREE.LineSegments(g,m); line.position.z=0.012; line.renderOrder=4;
      group.add(line); return line;
    });
    const url=canvas.getAttribute(attribute);
    if(url) {
      const image=new Image(); pendingImages.add(image);
      image.crossOrigin='anonymous'; image.decoding='async';
      image.onload=()=>{
        pendingImages.delete(image);
        if(disposed) return;
        const texture=new THREE.Texture(image);
        texture.colorSpace=THREE.SRGBColorSpace;
        texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
        texture.needsUpdate=true; textures.add(texture);
        artMaterial.map=texture; artMaterial.needsUpdate=true; art.visible=true;
        requestFrame();
      };
      image.onerror=()=>{pendingImages.delete(image);};
      image.src=url;
    }
    return {group,art,strokes};
  }
  const front=panel('data-front'), back=panel('data-back');
  const frontStart=new THREE.Vector3(-(DIM.w/2+9+DIM.printW/2),DIM.printY,0);
  const backStart=new THREE.Vector3(DIM.w/2+9+DIM.printW/2,DIM.printY,0);
  const frontEnd=new THREE.Vector3(0,DIM.printY,DIM.faceZ);
  const backEnd=new THREE.Vector3(0,DIM.printY,-DIM.faceZ);
  const backPath=new THREE.CubicBezierCurve3(backStart,
    new THREE.Vector3(78,DIM.printY,-8),new THREE.Vector3(46,DIM.printY,-40),backEnd);

  function drawPanel(p,t,offset,fade) {
    const s=TIME.sketchEnd-TIME.lineEnd;
    const windows=[[0.04,0.35],[0.36,0.58],[0.59,0.74]];
    p.strokes.forEach((line,i)=>{
      const progress=phase(t,TIME.lineEnd+(windows[i][0]+offset)*s,
        TIME.lineEnd+(windows[i][1]+offset)*s);
      const count=line.geometry.attributes.position.count;
      line.geometry.setDrawRange(0,Math.floor(progress*count/2)*2);
      line.material.opacity=(i===1?0.55:0.8)*(1-fade);
      line.visible=t>=TIME.lineEnd && fade<1;
    });
    p.art.material.opacity=phase(t,TIME.lineEnd+0.78*s,TIME.sketchEnd)*(1);
  }

  function update(t) {
    // With the Blender render present, the three.js solid never shows; the render cross-fades in instead.
    const take=renderEl?phase(t,TAKE_START,TAKE_END):0;
    const solid=renderEl?0:phase(t,TIME.wrapEnd,TIME.solidEnd);
    const opaque=solid===1;
    if(opaque!==solidMode) {
      solidMode=opaque;
      solidMaterials.forEach(m=>{m.transparent=!opaque;m.needsUpdate=true;});
    }
    solids.visible=solid>0;
    solidMaterials.forEach(m=>{m.opacity=solid;});
    lineMaterial.opacity=mix(0.8,0.045,solid);
    if(fineWire) fineWire.material.opacity=mix(0.55,0.0,solid);
    wireMaterial.opacity=mix(0.42,0.012,solid);
    clipping.constant=t<TIME.lineEnd ? -DIM.total/2+DIM.total*clamp(t/TIME.lineEnd) : 200;
    const wrap=clamp((t-TIME.sketchEnd)/(TIME.wrapEnd-TIME.sketchEnd));
    front.group.position.copy(frontStart).lerp(frontEnd,ease(wrap/0.38));
    const bp=ease((wrap-0.05)/0.40);
    backPath.getPoint(bp,back.group.position);
    back.group.rotation.y=Math.PI*bp;
    // The rear panel lands at 5.84 s with the rear facing the viewer. Return
    // to the front before the solid reveal, so all stage boundaries are C1.
    bottle.rotation.y=wrap<0.45 ? 0 : Math.PI*2*ease((wrap-0.45)/0.55);
    drawPanel(front,t,0,solid); drawPanel(back,t,0.035,solid);
    const pv=(t<TIME.wrapEnd?1:1-solid)*phase(t,0.4,1.2);
    pulseMaterial.opacity=pv;
    pulses.forEach(l=>{const u=l.userData,len=Math.max(4,Math.floor(u.n*0.28));
      if(pv<=0){l.geometry.setDrawRange(0,0);return;}
      const ph=(t*u.sp+u.ph)%1,st=Math.floor((u.n+len)*ph)-len;
      l.geometry.setDrawRange(Math.max(0,st),Math.max(0,Math.min(len,u.n-Math.max(0,st),st+len)));});
    if(t<TIME.lineEnd) bottle.rotation.y=mix(0.75,0,ease(t/TIME.lineEnd));
    if(t>=TIME.solidEnd) {
      const life=t-TIME.solidEnd;
      const cycle=(life/TIME.lifePeriod+0.25)%1;
      bottle.rotation.y=THREE.MathUtils.degToRad(35)*
        (cycle<0.5 ? mix(-1,1,ease(cycle*2)) : mix(1,-1,ease((cycle-0.5)*2)));
    }
    // Build ring is linear; life scan only crosses the glass body once per 6 s.
    ring.visible=t<TIME.lineEnd;
    if(t<TIME.lineEnd) {
      ring.position.y=DIM.total*clamp(t/TIME.lineEnd);
      ring.material.opacity=0.6;
    } else if(t>=TIME.solidEnd) {
      const scan=(t-TIME.solidEnd)%TIME.scanPeriod;
      ring.visible=scan<TIME.scanDuration;
      ring.position.y=DIM.h*scan/TIME.scanDuration;
      ring.material.opacity=0.3*ease(Math.min(scan/0.18,(TIME.scanDuration-scan)/0.18));
    }
    if(reduced) {
      bottle.rotation.y=THREE.MathUtils.degToRad(25);
      ring.visible=false;
    }
    // Orthographic fit: full height + 8% per edge, and sufficient width for
    // every rotating body or travelling panel. Pull back only during sketches.
    const sketch=phase(t,TIME.lineEnd-0.4,TIME.lineEnd+0.35)*(1-phase(t,TIME.wrapEnd,TIME.solidEnd));
    void sketch;
    // The canvas covers the whole face. The bottle row (front | bottle | back) is centred in the free band under the text.
    if(bandTop===null) bandTop=measureBand();
    const bandBot=height-Math.max(10,height*0.02);
    const k=Math.max(0.2,Math.min((bandBot-bandTop)/(DIM.total+4),(width-24)/(2*(DIM.w/2+9+DIM.printW)+8)));
    const yc=bandBot-k*(DIM.total/2+2);
    camera.left=-width/2/k;camera.right=width/2/k;camera.top=yc/k;camera.bottom=-(height-yc)/k;camera.updateProjectionMatrix();
    {const f=canvas.parentElement.getBoundingClientRect(),c=canvas.getBoundingClientRect(),dark=document.documentElement.dataset.theme==='dark';
      inkUniforms.uSplit.value=dark?1e5:(c.height-(f.top+0.70*f.height-c.top))*renderer.getPixelRatio();}
    placeRender(k,take);
    story(t,k);
    return take;
  }

  function canRender() {
    return !disposed && !lost && onScreen && !document.hidden && width>0 && height>0;
  }
  function tick(now) {
    frame=0;
    if(!canRender()) {last=null;return;}
    if(!reduced && last!==null) elapsed+=(now-last)/1000;
    last=now;
    const take=update(reduced ? TIME.solidEnd : elapsed);
    if(take<1) renderer.render(scene,camera);
    if(!reduced) frame=requestAnimationFrame(tick);
  }
  function requestFrame() {
    if(canRender() && !frame) frame=requestAnimationFrame(tick);
  }
  function pause() {if(frame)cancelAnimationFrame(frame);frame=0;last=null;}
  function resize() {
    const rect=canvas.getBoundingClientRect();
    width=rect.width;height=rect.height;
    if(width>0 && height>0) {
      aspect=width/height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
      renderer.setSize(width,height,false); bandTop=null;
      requestFrame();
    } else pause();
  }
  const intersection=new IntersectionObserver(entries=>{
    onScreen=entries.some(e=>e.isIntersecting && e.intersectionRatio>0);
    if(onScreen)requestFrame();else pause();
  },{threshold:0});
  const resizer=new ResizeObserver(resize);
  function visibility() {if(document.hidden)pause();else requestFrame();}
  function motionChange() {
    reduced=media.matches;
    if(reduced)elapsed=TIME.solidEnd;
    pause();requestFrame();
  }
  function contextLost(event) {event.preventDefault();lost=true;pause();}
  function contextRestored() {lost=false;resize();requestFrame();}
  function pageHide(event) {if(event.persisted)pause();else dispose();}
  function pageShow() {last=null;requestFrame();}
  function dispose() {
    if(disposed)return;
    disposed=true;pause();intersection.disconnect();resizer.disconnect();
    media.removeEventListener('change',motionChange);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('pagehide',pageHide);window.removeEventListener('pageshow',pageShow);
    canvas.removeEventListener('webglcontextlost',contextLost);
    canvas.removeEventListener('webglcontextrestored',contextRestored);
    pendingImages.forEach(image=>{image.onload=null;image.onerror=null;});pendingImages.clear();
    const geometries=new Set(),materials=new Set();
    scene.traverse(object=>{
      if(object.geometry)geometries.add(object.geometry);
      if(object.material) for(const m of [].concat(object.material))materials.add(m);
    });
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    textures.forEach(texture=>texture.dispose());renderer.dispose();mounted.delete(canvas);
  }
  const api={dispose};mounted.set(canvas,api);
  media.addEventListener('change',motionChange);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',pageHide);window.addEventListener('pageshow',pageShow);
  canvas.addEventListener('webglcontextlost',contextLost);
  canvas.addEventListener('webglcontextrestored',contextRestored);
  resize();intersection.observe(canvas);resizer.observe(canvas);
  return api;
}

export function mountAllSerums(scope=document) {
  return Array.from(scope.querySelectorAll('canvas[data-serum]'),mountSerum).filter(Boolean);
}
if(document.readyState==='loading') {
  document.addEventListener('DOMContentLoaded',()=>mountAllSerums(),{once:true});
} else mountAllSerums();
