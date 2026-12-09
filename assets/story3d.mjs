/* SAR Labs hero story (r3, PROPOSED 2026-12-03).
   Problem -> brief -> 7 stages -> released product carrying the founder's brand name.
   three.js r170 (ES modules): physical glass (transmission + IOR), studio environment, soft shadows,
   Neutral tone mapping. Packs = GLB models built by Codex in Blender from the approved blueprints
   (PKG-0041 dropper 30 ml, PKG-0005 jar 50 ml, PKG-0022 tube 50 ml). Labels are designed artwork drawn live
   on each model's `label` mesh (u = 0.5 faces the camera). Palette 06b, Geist. Copy: brand story v09 (APR-0180).
   Diaa 2026-12-03: "hyper realistic and premium, light and shadows, real design on the labels, background white
   like the header, all one part". */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

const root = document.getElementById('studio');
const canvas = root && root.querySelector('#gl');
const fail = () => { if (root) { root.classList.remove('gl'); root.classList.add('no-gl'); } };

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  const PAGE = '#EDEDEC';
  const STATES = [
    { key: 'Problem', cap: 'Every new brand has the same doubts. Here are our answers.' },
    { key: 'Brief', cap: 'Brief: your idea, your market, your quantity.' },
    { key: 'Samples', cap: 'Samples: you try them, you choose.' },
    { key: 'Testing', cap: 'Stability and safety testing.' },
    { key: 'Artwork', cap: 'Packaging and artwork, with your name on it.' },
    { key: 'Pilot', cap: 'Pilot: a first small batch.' },
    { key: 'Production', cap: 'Production: from 1,000 units.' },
    { key: 'Release', cap: 'QA release. Your product, ready.' }
  ];
  const capEl = root.querySelector('#cap'), stgN = root.querySelector('#stgN');
  const stepBtns = Array.from(root.querySelectorAll('#stg button'));
  const playBtn = root.querySelector('#sPlay');
  let brand = '';
  /* r4 (Diaa 2026-12-03): problem = messages only (typing dots, pop, typed line); brief = the dropper is drawn
     as an outline; samples = the outline becomes the 3D bottle; artwork = the label rolls around as the pack turns */
  const DUR = [5.4, 2.8, 4.4, 3.4, 4.0, 6.0, 3.6, 4.8];
  const ease3 = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const clamp01 = x => Math.max(0, Math.min(1, x));

  /* ---------- doubts: each one a founder brings is struck through and answered (r5) ---------- */
  const chatLis = Array.from(root.querySelectorAll('#chips li'));
  let chatTimers = [];
  const later = (f, ms) => chatTimers.push(setTimeout(f, ms));
  function chatPlay() {
    chatTimers.forEach(clearTimeout); chatTimers = [];
    chatLis.forEach(li => li.classList.remove('on', 'x', 'ans', 'out'));
    if (reduce) { chatLis.forEach(li => li.classList.add('on', 'x', 'ans')); return; }
    chatLis.forEach((li, k) => {
      const t = 150 + k * 600;
      later(() => li.classList.add('on'), t);
      later(() => li.classList.add('x'), t + 520);
      later(() => li.classList.add('ans'), t + 820);
    });
  }
  function chatOut() { chatTimers.forEach(clearTimeout); chatTimers = []; chatLis.forEach(li => { if (li.classList.contains('on')) li.classList.add('out'); }); }

  /* ---------- renderer, light, environment ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(small ? 1.75 : 2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAGE); // the stage is the page: no card, no edge
  const pm = new THREE.PMREMGenerator(renderer);
  /* r6 studio: softboxes ("lightformers") around a dark room, the way packshots are lit. They give glass and chrome
     long clean highlight strips and dark defining edges, the look of a real product photograph */
  scene.environment = pm.fromScene((() => {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x0e0e0e);
    const box = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); env.add(m); };
    box(7, 4, 0, 9, 0, 0, Math.PI / 2, 3.0);        // overhead softbox
    box(1.3, 9, -7, 3, 2, Math.PI / 2.6, 0, 7.0);    // tall key strip, left
    box(1.6, 9, 7, 3, -1.5, -Math.PI / 2.3, 0, 4.0); // rim strip, right back
    box(8, 2.2, 0, 1.4, 9, Math.PI, 0, 1.4);         // low front fill
    box(30, 30, 0, -2, 0, 0, -Math.PI / 2, 0.22);    // warm floor bounce
    return env;
  })(), 0.02).texture;
  scene.environmentIntensity = 1.0;
  pm.dispose();

  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-3.2, 7.5, 5.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, near: 1, far: 30 });
  key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.1); rim.position.set(5, 3.5, -4); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* contact shadow: a soft dark ellipse right under each pack, the grounding a studio shot has */
  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,0.55)'); r.addColorStop(0.45, 'rgba(0,0,0,0.22)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  function blob(w, d) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.scale.set(w, d, 1); m.renderOrder = -1; m.userData.base = 1; return m;
  }

  const world = new THREE.Group(); scene.add(world);

  /* ---------- label artwork (canvas, Geist) ---------- */
  const texList = [];
  function labelTex(w, h, painter) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.userData = { cv, painter }; texList.push(tex); paint(tex); return tex;
  }
  function paint(tex) { const { cv, painter } = tex.userData; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); painter(g, cv.width, cv.height); tex.needsUpdate = true; }
  const NAME = () => (brand || 'Your brand').toUpperCase();
  const F = (w, px, fam) => w + ' ' + Math.round(px) + 'px ' + (fam === 'mono' ? '"Geist Mono", ui-monospace, monospace' : 'Geist, "Helvetica Neue", Arial, sans-serif');
  function fitText(g, text, weight, maxPx, maxW, fam, track) {
    let px = maxPx; for (;;) { g.font = F(weight, px, fam); g.letterSpacing = (track || 0) * px + 'px'; if (g.measureText(text).width <= maxW || px < 8) return px; px -= 1; }
  }
  function txt(g, s, x, y, weight, px, fam, color, align, track) {
    g.font = F(weight, px, fam); g.letterSpacing = (track || 0) * px + 'px'; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y);
  }
  // dropper: Lab White paper label, full wrap (102.6 x 42 mm); ~34 % of the wrap faces the camera
  const paintDropper = (g, W, H) => {
    g.fillStyle = '#F2F1EE'; g.fillRect(0, 0, W, H);
    const rw = W * 0.34, x0 = W / 2 - rw / 2, pad = rw * 0.08, L = x0 + pad, R = x0 + rw - pad, cw = rw - 2 * pad;
    txt(g, 'N° 01', L, H * 0.16, 500, H * 0.05, 'mono', '#5E5C59', 'left', 0.06);
    txt(g, 'SERUM', R, H * 0.16, 500, H * 0.05, 'mono', '#5E5C59', 'right', 0.06);
    const px = fitText(g, NAME(), 600, H * 0.26, cw, 'sans', -0.03);
    txt(g, NAME(), L, H * 0.47, 600, px, 'sans', '#131313', 'left', -0.03);
    txt(g, 'Face Serum', L, H * 0.6, 400, H * 0.075, 'sans', '#2A2929', 'left', -0.01);
    txt(g, '30 mL · 1.0 fl oz', L, H * 0.84, 500, H * 0.048, 'mono', '#131313', 'left', 0.02);
    txt(g, 'MADE IN ISTANBUL', R, H * 0.84, 500, H * 0.04, 'mono', '#5E5C59', 'right', 0.06);
  };
  // jar: Lab Black band (175 x 20 mm); ~22 % faces the camera
  const paintJar = (g, W, H) => {
    g.fillStyle = '#131313'; g.fillRect(0, 0, W, H);
    const rw = W * 0.2, cw = rw * 0.9;
    const px = fitText(g, NAME(), 600, H * 0.42, cw, 'sans', -0.02);
    txt(g, NAME(), W / 2, H * 0.55, 600, px, 'sans', '#EDEDEC', 'center', -0.02);
    txt(g, 'FACE CREAM · 50 mL', W / 2, H * 0.82, 500, H * 0.12, 'mono', '#A29DAF', 'center', 0.08);
  };
  // tube: printed straight on the white tube (print area 110 x 90 mm), name runs up the front
  const paintTube = (g, W, H) => {
    const rw = W * 0.4, x0 = W / 2 - rw / 2;
    g.save(); g.translate(x0 + rw * 0.36, H * 0.9); g.rotate(-Math.PI / 2);
    const px = fitText(g, NAME(), 600, rw * 0.42, H * 0.8, 'sans', -0.03);
    txt(g, NAME(), 0, 0, 600, px, 'sans', '#342A48', 'left', -0.03);
    txt(g, 'FACE WASH · 50 mL', 0, px * 0.62, 500, rw * 0.06, 'mono', '#5E5C59', 'left', 0.08);
    g.restore();
    txt(g, 'N° 03', x0 + rw * 0.92, H * 0.1, 500, rw * 0.055, 'mono', '#342A48', 'right', 0.06);
  };

  /* wrap-on reveal: an alpha ramp that sweeps around the label (u 0 -> 1) */
  function wrapMask() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 2; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.47, '#fff'); gr.addColorStop(0.53, '#000'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 2);
    const t = new THREE.CanvasTexture(c); t.repeat.set(0.5, 1); t.offset.set(0.5, 0); t.flipY = false; return t;
  }

  /* ---------- materials ---------- */
  const glass = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, metalness: 0, roughness: 0.015, transmission: 1, thickness: 0.35, ior: 1.52, dispersion: 0.35, specularIntensity: 1, envMapIntensity: 1.35, transparent: true }, o || {}));
  function dress(model, kind, tex) {
    const mats = [], casters = []; let labMat = null, liquid = null;
    model.traverse(n => {
      if (!n.isMesh) return;
      const nm = (n.name || (n.parent && n.parent.name) || '').toLowerCase();
      n.castShadow = true; n.receiveShadow = false;
      let m;
      if (nm.startsWith('label')) {
        if (!tex) { n.visible = false; return; }
        labMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.42, clearcoat: kind === 'jar' ? 0.6 : 0.25, clearcoatRoughness: 0.25, transparent: true, alphaMap: wrapMask() });
        n.material = labMat; n.renderOrder = 4; n.castShadow = false; return;
      }
      if (nm.startsWith('body') && kind !== 'tube') { m = glass({ thickness: kind === 'jar' ? 0.5 : 0.16 }); n.renderOrder = 3; }
      // inside the glass: no transmission (three.js only refracts opaque objects), so the serum and pipette are drawn as tinted clear layers
      else if (nm.startsWith('pipette')) { m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.22 }); n.castShadow = false; n.renderOrder = 2; }
      else if (nm.startsWith('liquid') && kind !== 'jar') { m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#D8C49A'), roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.62 }); n.renderOrder = 1; n.castShadow = false; liquid = n; }
      else { m = n.material.clone(); if (nm.startsWith('liquid')) liquid = n; m.transparent = true; }
      m.userData.base = m.opacity; m.userData.dw = !m.transmission;
      m.depthWrite = !m.transmission; // what is inside the glass (serum, pipette, cream) must stay visible through it
      n.material = m; mats.push(m); if (n.castShadow) casters.push(n);
    });
    model.scale.setScalar(S);
    return { mats, labMat, casters, liquid };
  }
  const S = 24; // scene units per metre: the 98 mm dropper stands 2.35 units

  /* ---------- load packs ---------- */
  const loader = new GLTFLoader();
  const load = url => new Promise((res, rej) => loader.load(url, g => res(g.scene), undefined, rej));
  return Promise.all([load('assets/3d/PKG-0041.glb'), load('assets/3d/PKG-0005.glb'), load('assets/3d/PKG-0022.glb')]).then(([D, J, T]) => {
    renderer.localClippingEnabled = true;
    const dTex = labelTex(2048, 840, paintDropper);
    const jTex = labelTex(2048, 236, paintJar);
    const tTex = labelTex(1024, 840, paintTube);
    const ROLL = 1;

    /* front silhouette of a model, measured from its own geometry (|x| per height slice), for the drawn outline */
    function silhouette(model, names) {
      model.updateMatrixWorld(true);
      const top = new THREE.Box3().setFromObject(model).max.y, B = 150, r = new Float32Array(B).fill(-1), v = new THREE.Vector3();
      model.traverse(n => {
        if (!n.isMesh) return; const nm = n.name.toLowerCase();
        if (!names.some(k => nm.startsWith(k))) return;
        const pa = n.geometry.attributes.position;
        for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(n.matrixWorld); const b = Math.min(B - 1, Math.max(0, Math.floor(v.y / top * B))); const rr = Math.abs(v.x); if (rr > r[b]) r[b] = rr; }
      });
      for (let i = 0; i < B; i++) if (r[i] < 0) r[i] = i ? r[i - 1] : 0;
      for (let pass = 0; pass < 2; pass++) { const c = r.slice(); for (let i = 2; i < B - 2; i++) { const w = [c[i - 2], c[i - 1], c[i], c[i + 1], c[i + 2]].sort((x, y) => x - y); r[i] = w[2]; } }
      const pts = [[0, 0]]; for (let i = 0; i < B; i++) pts.push([r[i], (i + 0.5) / B * top]); pts.push([0, top]);
      return { pts, top, rmax: Math.max(...r) };
    }
    const lineMats = [];
    const lmat = (color, w, dashed) => { const m = new LineMaterial({ color, linewidth: w, transparent: true, opacity: 0, dashed: !!dashed, dashSize: 0.004, gapSize: 0.003, worldUnits: false }); lineMats.push(m); return m; };
    function drawing(prof) {
      const g = new THREE.Group();
      const line = (pts, color, w, dashed) => { const lg = new LineGeometry(); lg.setPositions(pts.flat()); const l = new Line2(lg, lmat(color, w, dashed)); l.computeLineDistances(); g.add(l); return l; };
      const sides = [1, -1].map(sg => line(prof.pts.map(p => [p[0] * sg, p[1], 0]), 0x131313, 2));
      const axis = line([[0, -0.006, 0], [0, prof.top + 0.008, 0]], 0x5E5C59, 1.5, true);
      const ground = line([[-prof.rmax - 0.012, 0, 0], [prof.rmax + 0.012, 0, 0]], 0x5E5C59, 1.5);
      g.scale.setScalar(S); g.visible = false; world.add(g);
      return { g, sides, axis, ground, segs: prof.pts.length - 1, prof };
    }

    /* a pack: model + clip plane (it builds from the base up) + drawing + parts that open */
    function pack(src, kind, tex, footprint, names, x, z) {
      const g = new THREE.Group(), model = src.clone(true);
      const d = dress(model, kind, tex);
      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
      d.mats.concat(d.labMat ? [d.labMat] : []).forEach(m => { m.clippingPlanes = [plane]; m.clipShadows = true; });
      const b = blob(footprint[0], footprint[1]); g.add(model, b);
      const parts = {};
      model.traverse(n => { if (!n.isMesh) return; const nm = n.name.toLowerCase(); ['collar', 'bulb', 'pipette', 'lid', 'cap'].forEach(k => { if (nm.startsWith(k)) parts[k] = { n, x: n.position.x, y: n.position.y, ry: n.rotation.y, rz: n.rotation.z }; }); });
      const top = new THREE.Box3().setFromObject(model).max.y;
      g.position.set(x, 0, z); world.add(g);
      const dr = drawing(silhouette(src, names)); dr.g.position.set(x, 0, z + 0.02);
      g.userData = Object.assign(d, { kind, blob: b, plane, parts, top, dr, v: { draw: 0, line: 0, build: 0, open: 0, fill: 0, label: 0 } });
      return g;
    }
    const serum = pack(D, 'dropper', dTex, [1.5, 1.5], ['body', 'collar', 'bulb'], -1.62, 0);
    const jar = pack(J, 'jar', jTex, [2.2, 2.0], ['body', 'lid'], -0.18, 0.75);
    const tube = pack(T, 'tube', tTex, [2.0, 1.4], ['body', 'cap'], 1.24, 0);
    const packs = [serum, jar, tube];

    /* serum stream while the bottle is open and filling */
    const streamMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#D8C49A'), roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0 });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0024, 1, 20, 1, true), streamMat);
    stream.geometry.translate(0, -0.5, 0); serum.children[0].add(stream);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.012, 16, 160), new THREE.MeshStandardMaterial({ color: new THREE.Color('#342A48'), metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0 }));
    ring.rotation.x = Math.PI / 2; ring.position.x = serum.position.x; world.add(ring);

    const dims = root.querySelector('#dims'), dimW = root.querySelector('#dimW'), dimH = root.querySelector('#dimH');
    const count = root.querySelector('#count'), countN = count && count.querySelector('b');
    const pW = new THREE.Vector3(), pH = new THREE.Vector3();
    function placeDims() {
      const r = canvas.getBoundingClientRect(), dr = serum.userData.dr;
      pW.set(0, -0.012, 0).applyMatrix4(dr.g.matrixWorld).project(camera);
      pH.set(dr.prof.rmax + 0.006, dr.prof.top * 0.45, 0).applyMatrix4(dr.g.matrixWorld).project(camera);
      dimW.style.transform = `translate(${(pW.x * 0.5 + 0.5) * r.width}px, ${(-pW.y * 0.5 + 0.5) * r.height}px) translate(-50%, 0)`;
      dimH.style.transform = `translate(${(pH.x * 0.5 + 0.5) * r.width}px, ${(-pH.y * 0.5 + 0.5) * r.height}px)`;
    }

    /* ---------- the story, one product at a time (r7, Diaa 2026-12-03):
       outline -> the 3D shape builds up inside it -> it opens and is filled -> the label rolls around it,
       and while it rolls the other two products are drawn and made the same way. No sliding in from the sides. */
    const R = (el, a, b) => ease3(clamp01((el - a) / (b - a)));
    function targets(i, el) {
      const done = { draw: 1, line: 0, build: 1, open: 0, fill: 1, label: 1 }, none = { draw: 0, line: 0, build: 0, open: 0, fill: 0, label: 0 };
      const S_ = Object.assign({}, none), J_ = Object.assign({}, none), T_ = Object.assign({}, none);
      if (i >= 1) Object.assign(S_, { draw: i === 1 ? R(el, 0.3, 2.1) : 1, line: 1 });
      if (i === 2) Object.assign(S_, { build: R(el, 0.1, 1.4), line: 1 - R(el, 1.2, 1.8), open: R(el, 1.6, 2.1) - R(el, 3.3, 3.8), fill: R(el, 2.0, 3.3) });
      if (i >= 3) Object.assign(S_, done);
      if (i === 3) S_.label = 0;
      if (i === 4) S_.label = R(el, 0.2, 2.4);
      [[J_, 0], [T_, 0.3]].forEach(([P, o]) => {
        if (i === 4) Object.assign(P, { draw: R(el, 0.9 + o, 2.7 + o), line: 1 });
        if (i === 5) Object.assign(P, { draw: 1, build: R(el, o, 1.3 + o), line: 1 - R(el, 1.1 + o, 1.7 + o), open: R(el, 1.4 + o, 1.9 + o) - R(el, 3.0 + o, 3.5 + o), fill: R(el, 1.8, 3.0), label: R(el, 3.5 + o, 5.3 + o) });
        if (i >= 6) Object.assign(P, done);
      });
      return [S_, J_, T_];
    }
    const FOCUS = [[-0.18, 10, 1.1], [-2.55, 8.2, 1.2], [-1.62, 10.3, 1.8], [-1.62, 7.4, 1.2], [-0.18, 10.6, 1.2], [-0.18, 10.4, 1.15], [-0.18, 10.0, 1.15], [-0.18, 10.4, 1.15]];
    const AZ2 = [0, 0, 0, 0.3, 0, 0, 0, 0];

    let cur = 0, stateAt = 0, playing = !reduce, visible = true, aspect = 1, camAz = 0, camR = 10, fx = -0.18, fy = 1.1;
    const now = () => performance.now() / 1000;
    const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
    let last = now();
    const pt = { x: 0, y: 0 }, px = { x: 0, y: 0 };
    root.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); pt.x = (e.clientX - r.left) / r.width - 0.5; pt.y = (e.clientY - r.top) / r.height - 0.5; });
    root.addEventListener('pointerleave', () => { pt.x = 0; pt.y = 0; });

    function setState(i) {
      if (i === 0) chatPlay(); else chatOut();
      root.dataset.state = i;
      capEl.classList.remove('swap'); void capEl.offsetWidth; capEl.textContent = STATES[i].cap; capEl.classList.add('swap');
      stgN.textContent = String(i + 1).padStart(2, '0') + ' / 08 · ' + STATES[i].key;
      stepBtns.forEach((b, k) => { b.classList.toggle('done', k < i); b.parentNode.classList.toggle('cur', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      root.classList.toggle('show-brief', i === 1); root.classList.toggle('show-tests', i === 3); root.classList.toggle('show-count', i === 6);
    }

    function apply(dt, instant) {
      const t = now(), el = instant ? 99 : t - stateAt;
      const tg = targets(cur, el);
      const K = instant ? 1e9 : 9;
      packs.forEach((o, k) => {
        const ud = o.userData, v = ud.v, T_ = tg[k];
        Object.keys(v).forEach(key => { v[key] = ease(v[key], T_[key], dt, K); });
        // build: a clip plane rises from the base; the pack exists only below it
        const h = v.build * (ud.top * S + 0.12);
        ud.plane.constant = v.build > 0.995 ? 1e4 : h - 0.001; o.visible = v.build > 0.002;
        ud.blob.material.opacity = v.build * 0.9;
        ud.casters.forEach(n => { n.castShadow = v.build > 0.5; });
        // drawing
        const dr = ud.dr, lo = Math.min(1, v.draw * 8) * v.line;
        dr.g.visible = lo > 0.01;
        if (dr.g.visible) {
          const n = Math.max(1, Math.round(v.draw * dr.segs)); dr.sides.forEach(l => { l.geometry.instanceCount = n; l.material.opacity = lo; });
          dr.axis.material.opacity = dr.ground.material.opacity = lo * clamp01((v.draw - 0.75) * 4) * 0.9;
        }
        // open: the dropper rises out of the neck, the jar lid unscrews and lifts
        const P = ud.parts, op = v.open;
        if (ud.kind === 'dropper') ['collar', 'bulb', 'pipette'].forEach(p => { if (P[p]) { const lift = clamp01(op / 0.6), aside = clamp01((op - 0.6) / 0.4); P[p].n.position.y = P[p].y + lift * 0.068 - aside * 0.02; P[p].n.position.x = P[p].x + aside * 0.045; /* lift clear of the neck, then set aside */ } });
        if (ud.kind === 'jar' && P.lid) { P.lid.n.position.y = P.lid.y + op * 0.03; P.lid.n.rotation.y = P.lid.ry + op * 2.2; }
        // fill
        if (ud.liquid) { ud.liquid.scale.y = Math.max(0.001, v.fill); ud.liquid.visible = v.fill > 0.01 && v.build > 0.05; }
        // label rolls on while the pack makes one full turn; the release shot sways gently
        if (ud.labMat) { ud.labMat.alphaMap.offset.x = (1 - v.label) / 2; ud.labMat.visible = v.label > 0.005 && v.build > 0.3; }
        const rolling = (cur === 4 && k === 0) || (cur === 5 && k > 0);
        const sway = cur === 7 && !reduce ? Math.sin(t * 0.55 + k) * 0.35 : 0;
        o.rotation.y = rolling && !reduce ? ROLL * Math.PI * 2 * (1 - v.label) : ease(o.rotation.y, sway, dt, 3);
      });
      // serum stream from the open neck down to the rising surface
      const sv = serum.userData.v, liqTop = 0.054;
      const sOn = cur === 2 && sv.open > 0.6 && sv.fill < 0.98;
      streamMat.opacity = ease(streamMat.opacity, sOn ? 0.92 : 0, dt, 12);
      stream.visible = streamMat.opacity > 0.02;
      if (stream.visible) { const yTop = 0.067, yBot = 0.004 + sv.fill * liqTop; stream.position.set(0, yTop, 0); stream.scale.set(1, Math.max(0.001, yTop - yBot), 1); }
      // testing ring
      const ringOn = cur === 3 ? 1 : 0;
      ring.material.opacity = ease(ring.material.opacity, ringOn, dt, 6); ring.visible = ring.material.opacity > 0.01;
      ring.position.y = 0.35 + (1 - Math.cos((((t - stateAt) * 0.55) % 1) * Math.PI)) * 0.95;
      // dimensions on the serum drawing
      const sd = serum.userData.dr; if (sd.g.visible) placeDims();
      dims.classList.toggle('on', cur === 1 && sv.draw > 0.92);
      // production counter
      if (countN) { const n = cur === 6 ? Math.round(R(el, 0.3, 2.2) * 1000) : 1000; countN.textContent = n.toLocaleString('en-US'); }
    }

    function frame() {
      requestAnimationFrame(frame);
      const t = now(), dt = Math.min(0.05, t - last); last = t;
      if (!visible) return;
      if (playing && t - stateAt > DUR[cur]) go((cur + 1) % STATES.length);
      px.x = ease(px.x, pt.x, dt, 3.5); px.y = ease(px.y, pt.y, dt, 3.5);
      const F_ = FOCUS[cur], el = t - stateAt;
      const push = cur === 6 && !reduce ? el * 0.12 : 0, orbit = cur === 7 && !reduce ? Math.sin(el * 0.45) * 0.24 : 0;
      fx = ease(fx, F_[0], dt, 1.6); fy = ease(fy, F_[2], dt, 1.6);
      camR = ease(camR, (F_[1] - push) * (aspect < 0.95 ? 1.35 : 1), dt, 1.6);
      camAz = ease(camAz, AZ2[cur] + orbit + px.x * 0.1, dt, 1.6);
      camera.position.set(fx + Math.sin(camAz) * camR, ease(camera.position.y, 2.0 - px.y * 0.5, dt, 2), Math.cos(camAz) * camR);
      camera.lookAt(fx, fy, 0);
      apply(dt, false);
      renderer.render(scene, camera);
      const sb = stepBtns[cur]; if (sb) sb.style.setProperty('--p', playing ? Math.min(1, el / DUR[cur]).toFixed(3) : 1);
    }
    function go(i) { cur = i; stateAt = now(); setState(i); }

    function resize() {
      const r = canvas.getBoundingClientRect(), w = Math.max(10, r.width), h = Math.max(10, r.height);
      renderer.setSize(w, h, false); camera.aspect = aspect = w / h; camera.updateProjectionMatrix();
      lineMats.forEach(m => m.resolution.set(w, h));
    }
    new ResizeObserver(resize).observe(canvas); resize();

    stepBtns.forEach((b, k) => b.addEventListener('click', () => go(k)));
    const setPlay = p => { playing = p; playBtn.textContent = p ? 'Pause' : 'Play'; stateAt = now() - (p ? 0 : 0); };
    playBtn.addEventListener('click', () => setPlay(!playing));
    if (reduce) playBtn.hidden = true;

    window.addEventListener('sar:brand', e => { brand = e.detail || ''; texList.forEach(paint); if (cur < 4) go(4); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => texList.forEach(paint));
    const bn = document.getElementById('bn'); if (bn && bn.value.trim()) { brand = bn.value.trim(); texList.forEach(paint); }

    new IntersectionObserver(es => es.forEach(x => { visible = x.isIntersecting; }), { threshold: 0.02 }).observe(root);
    camera.position.set(0, 2, 10);
    if (reduce) { go(7); apply(1, true); } else { go(0); apply(1, true); }
    root.classList.add('gl', 'ready');
    requestAnimationFrame(frame);
  });
}

if (root && canvas) {
  let ok = false;
  try { ok = !!(canvas.getContext('webgl2') || canvas.getContext('webgl')); } catch (e) { ok = false; }
  if (!ok) fail(); else { root.classList.add('gl'); Promise.resolve().then(start).catch(fail); }
}
