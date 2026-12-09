/* SAR Labs "How we work" (r1, PROPOSED 2026-12-03). Diaa: put the process story here: the messages, the brief, the samples,
   stability and safety, packaging with the outline and the 3D product, the artwork rolling around the bottle, and many
   bottles in a box. Scroll drives one timeline (no autoplay, no slides from the sides): every beat is a pure function
   of scroll progress, so it scrubs both ways. Critics C1/C2 in structure_v01/trust_review_20261203/r2.
   three.js r170. Packs: GLB models from the approved blueprints. Label = the brand typed in the hero. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

const sec = document.getElementById('how');
const pin = sec && sec.querySelector('.pin');
const canvas = sec && sec.querySelector('#pgl');
const ease3 = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const clamp01 = x => Math.max(0, Math.min(1, x));
const R = (p, a, b) => ease3(clamp01((p - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;

/* stage windows on the scroll (0..1): brief, samples, testing, packaging, pilot, production, release */
const STAGES = [0, 0.17, 0.33, 0.45, 0.62, 0.72, 0.88, 1];
const stageAt = p => { for (let i = 6; i >= 0; i--) if (p >= STAGES[i] - 0.001) return i; return 0; };

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => innerWidth <= 900;
  const S = 24;
  const PAGE = '#EDEDEC';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(narrow() ? 1.5 : 2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(PAGE);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene((() => {
    const env = new THREE.Scene(); env.background = new THREE.Color(0x6a6a6a);
    const box = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); env.add(m); };
    box(10, 6, 0, 9, 0, 0, Math.PI / 2, 2.6); box(1.6, 9, -7, 3, 2, Math.PI / 2.6, 0, 4.2); box(1.6, 9, 7, 3, -1.5, -Math.PI / 2.3, 0, 3.2); box(8, 2.4, 0, 1.4, 9, Math.PI, 0, 1.3); box(8, 1.2, 0, 2, -9, 0, 0, 0.15);
    return env;
  })(), 0.02).texture;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 120);
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(-4, 9, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -6, near: 1, far: 40 });
  key.shadow.radius = 12; key.shadow.blurSamples = 16; key.shadow.bias = -0.0004; scene.add(key, key.target); key.target.position.set(1.5, 0, 0);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.15 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* ---------- labels: the brand typed in the hero ---------- */
  let brand = '';
  const texList = [];
  const F = (w, px, fam) => w + ' ' + Math.round(px) + 'px ' + (fam === 'mono' ? '"Geist Mono", ui-monospace, monospace' : 'Geist, "Helvetica Neue", Arial, sans-serif');
  const fit = (g, t, w, max, maxW, tr) => { let px = max; for (;;) { g.font = F(w, px); g.letterSpacing = tr * px + 'px'; if (g.measureText(t).width <= maxW || px < 10) return px; px -= 2; } };
  const txt = (g, s, x, y, w, px, fam, c, al, tr) => { g.font = F(w, px, fam); g.letterSpacing = (tr || 0) * px + 'px'; g.fillStyle = c; g.textAlign = al || 'left'; g.fillText(s, x, y); };
  const NAME = () => (brand || 'Your brand').toUpperCase();
  const painters = {
    dropper(g, W, H) { g.fillStyle = '#F2F1EE'; g.fillRect(0, 0, W, H); const rw = W * 0.34, x0 = W / 2 - rw / 2, pad = rw * 0.08, L = x0 + pad, Rr = x0 + rw - pad;
      txt(g, 'N° 01', L, H * 0.16, 500, H * 0.05, 'mono', '#5E5C59', 'left', 0.06); txt(g, 'SERUM', Rr, H * 0.16, 500, H * 0.05, 'mono', '#5E5C59', 'right', 0.06);
      const px = fit(g, NAME(), 600, H * 0.26, rw - 2 * pad, -0.03); txt(g, NAME(), L, H * 0.47, 600, px, 'sans', '#131313', 'left', -0.03);
      txt(g, 'Face Serum', L, H * 0.61, 400, H * 0.075, 'sans', '#2A2929'); txt(g, '30 mL · 1.0 fl oz', L, H * 0.8, 500, H * 0.048, 'mono', '#131313'); txt(g, 'MADE IN ISTANBUL', L, H * 0.89, 500, H * 0.04, 'mono', '#5E5C59', 'left', 0.06); },
    jar(g, W, H) { g.fillStyle = '#CCD5BC'; g.fillRect(0, 0, W, H); const px = fit(g, NAME(), 600, H * 0.46, W * 0.17, -0.02);
      txt(g, NAME(), W / 2, H * 0.6, 600, px, 'sans', '#131313', 'center', -0.02); txt(g, 'FACE CREAM · 50 mL', W / 2, H * 0.86, 500, H * 0.11, 'mono', '#2A2929', 'center', 0.08); },
    tube(g, W, H) { const rw = W * 0.4, x0 = W / 2 - rw / 2; g.save(); g.translate(x0 + rw * 0.4, H * 0.9); g.rotate(-Math.PI / 2);
      const px = fit(g, NAME(), 600, rw * 0.4, H * 0.74, -0.03); txt(g, NAME(), 0, 0, 600, px, 'sans', '#342A48', 'left', -0.03); txt(g, 'FACE WASH · 50 mL', 0, rw * 0.16, 500, rw * 0.055, 'mono', '#5E5C59', 'left', 0.08); g.restore(); },
    box(g, W, H) { g.fillStyle = '#F2F1EE'; g.fillRect(0, 0, W, H); const px = fit(g, NAME(), 600, H * 0.34, W * 0.86, -0.03);
      txt(g, NAME(), W * 0.07, H * 0.5, 600, px, 'sans', '#131313', 'left', -0.03); txt(g, 'QA RELEASED · 12 × FACE SERUM 30 mL', W * 0.07, H * 0.78, 500, H * 0.09, 'mono', '#5E5C59', 'left', 0.06); }
  };
  function labelTex(w, h, kind) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = kind === 'box'; t.anisotropy = 8; t.userData = { cv, kind }; texList.push(t); paint(t); return t; }
  function paint(t) { const { cv, kind } = t.userData, g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); painters[kind](g, cv.width, cv.height); t.needsUpdate = true; }
  function wrapMask() { const c = document.createElement('canvas'); c.width = 512; c.height = 2; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.47, '#fff'); gr.addColorStop(0.53, '#000'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 512, 2); const t = new THREE.CanvasTexture(c); t.repeat.set(0.5, 1); t.offset.set(0.5, 0); t.flipY = false; return t; }

  const glass = o => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, roughness: 0.015, transmission: 1, thickness: 0.35, ior: 1.52, dispersion: 0.35, envMapIntensity: 1.35, transparent: true }, o || {}));
  function dress(model, kind, tex) {
    const mats = []; let labMat = null, liquid = null;
    model.traverse(n => {
      if (!n.isMesh) return; const nm = n.name.toLowerCase(); n.castShadow = true; let m;
      if (nm.startsWith('label')) { labMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.42, clearcoat: 0.25, transparent: true, alphaMap: wrapMask() }); n.material = labMat; n.castShadow = false; n.renderOrder = 4; return; }
      if (nm.startsWith('body') && kind !== 'tube') { m = glass({ thickness: kind === 'jar' ? 0.5 : 0.16 }); n.renderOrder = 3; }
      else if (nm.startsWith('pipette')) { m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.22 }); n.castShadow = false; n.renderOrder = 2; }
      else if (nm.startsWith('liquid') && kind === 'dropper') { m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#E2D0A8'), roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.55 }); n.castShadow = false; n.renderOrder = 1; liquid = n; }
      else if (nm.startsWith('body') && kind === 'tube') m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#F2F1EE'), roughness: 0.48, clearcoat: 0.15 });
      else { m = n.material.clone(); if (nm.startsWith('liquid')) liquid = n; if (nm.startsWith('lid')) m.roughness = Math.max(m.roughness, 0.2); }
      m.depthWrite = !m.transmission; n.material = m; mats.push(m);
    });
    model.scale.setScalar(S);
    return { mats, labMat, liquid };
  }
  function silhouette(model, names) {
    model.updateMatrixWorld(true);
    const top = new THREE.Box3().setFromObject(model).max.y, B = 150, r = new Float32Array(B).fill(-1), v = new THREE.Vector3();
    model.traverse(n => { if (!n.isMesh || !names.some(k => n.name.toLowerCase().startsWith(k))) return; const pa = n.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(n.matrixWorld); const b = Math.min(B - 1, Math.max(0, Math.floor(v.y / top * B))); const rr = Math.abs(v.x); if (rr > r[b]) r[b] = rr; } });
    for (let i = 0; i < B; i++) if (r[i] < 0) r[i] = i ? r[i - 1] : 0;
    for (let k = 0; k < 2; k++) { const c = r.slice(); for (let i = 2; i < B - 2; i++) r[i] = [c[i - 2], c[i - 1], c[i], c[i + 1], c[i + 2]].sort((a, b) => a - b)[2]; }
    const pts = [[0, 0]]; for (let i = 0; i < B; i++) pts.push([r[i], (i + 0.5) / B * top]); pts.push([0, top]);
    return { pts, top, rmax: Math.max(...r) };
  }
  const lineMats = [];
  function drawing(prof, x, z) {
    const g = new THREE.Group();
    const mk = (pts, c, w, dashed) => { const lg = new LineGeometry(); lg.setPositions(pts.flat()); const m = new LineMaterial({ color: c, linewidth: w, transparent: true, opacity: 0, dashed: !!dashed, dashSize: 0.004, gapSize: 0.003 }); lineMats.push(m); const l = new Line2(lg, m); l.computeLineDistances(); g.add(l); return l; };
    const sides = [1, -1].map(sg => mk(prof.pts.map(p => [p[0] * sg, p[1], 0]), 0x131313, 2));
    const axis = mk([[0, -0.006, 0], [0, prof.top + 0.008, 0]], 0x5E5C59, 1.5, true);
    g.scale.setScalar(S); g.position.set(x, 0, z + 0.02); scene.add(g);
    return { g, sides, axis, segs: prof.pts.length - 1 };
  }

  const loader = new GLTFLoader();
  const load = u => new Promise((res, rej) => loader.load(u, g => res(g.scene), undefined, rej));
  return Promise.all(['assets/3d/PKG-0041.glb', 'assets/3d/PKG-0005.glb', 'assets/3d/PKG-0022.glb'].map(load)).then(([D, J, T]) => {
    const tex = { dropper: labelTex(2048, 840, 'dropper'), jar: labelTex(2048, 236, 'jar'), tube: labelTex(1024, 840, 'tube'), box: labelTex(1024, 360, 'box') };
    function pack(src, kind, names, x, z) {
      const g = new THREE.Group(), model = src.clone(true), d = dress(model, kind, tex[kind]);
      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
      d.mats.concat(d.labMat ? [d.labMat] : []).forEach(m => { m.clippingPlanes = [plane]; m.clipShadows = true; });
      const parts = {}; model.traverse(n => { if (n.isMesh) ['collar', 'bulb', 'pipette', 'lid'].forEach(k => { if (n.name.toLowerCase().startsWith(k)) parts[k] = { n, x: n.position.x, y: n.position.y, ry: n.rotation.y }; }); });
      g.add(model); g.position.set(x, 0, z); scene.add(g);
      return Object.assign(g, { d, plane, parts, top: new THREE.Box3().setFromObject(model).max.y, dr: drawing(silhouette(src, names), x, z), kind });
    }
    const serum = pack(D, 'dropper', ['body', 'collar', 'bulb'], -1.62, 0);
    const jar = pack(J, 'jar', ['body', 'lid'], -0.18, 0.75);
    const tube = pack(T, 'tube', ['body', 'cap'], 1.24, 0);

    /* stream of serum into the open bottle */
    const streamMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#E2D0A8'), roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0 });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0024, 1, 20, 1, true), streamMat); stream.geometry.translate(0, -0.5, 0); serum.children[0].add(stream);
    /* testing ring */
    // testing: a thin line of light with a faint plane passes through the glass (not a dark hoop)
    const ring = new THREE.Group(); ring.position.x = serum.position.x; scene.add(ring);
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#A3B6C8'), transparent: true, opacity: 0, toneMapped: false });
    const discMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7A98B3'), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.006, 8, 160), ringMat); halo.rotation.x = Math.PI / 2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.66, 96), discMat); disc.rotation.x = -Math.PI / 2;
    ring.add(halo, disc); ring.material = ringMat;

    /* ---------- the batch and the box (pilot, production, release) ---------- */
    const BX = 6.2, BZ = 0.2, COLS = 4, ROWS = 3, GAP = 0.86;
    const inner = { w: COLS * GAP + 0.1, d: ROWS * GAP + 0.1, h: 2.55 };
    const batch = new THREE.Group(); batch.position.set(BX, 0, BZ); scene.add(batch);
    const bplane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const inst = [];
    D.updateMatrixWorld(true);
    D.traverse(n => {
      if (!n.isMesh) return; const nm = n.name.toLowerCase(); if (nm.startsWith('pipette')) return;
      let m;
      if (nm.startsWith('label')) m = new THREE.MeshStandardMaterial({ map: tex.dropper, roughness: 0.45 });
      else if (nm.startsWith('body')) m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1 });
      else if (nm.startsWith('liquid')) m = new THREE.MeshStandardMaterial({ color: 0xE2D0A8, roughness: 0.2, transparent: true, opacity: 0.6 });
      else m = n.material.clone();
      m.clippingPlanes = [bplane];
      const im = new THREE.InstancedMesh(n.geometry, m, COLS * ROWS); im.castShadow = !nm.startsWith('body'); im.userData.local = n.matrixWorld.clone(); im.frustumCulled = false; inst.push(im); batch.add(im);
    });
    const tmp = new THREE.Matrix4(), place = new THREE.Matrix4(), pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(S, S, S), e = new THREE.Euler();
    function layoutBatch(drop, settle) {
      for (let i = 0; i < COLS * ROWS; i++) {
        const c = i % COLS, r = Math.floor(i / COLS);
        const wave = clamp01(drop * 1.6 - (c + r) * 0.08); // a wave from one corner
        const y = (1 - ease3(wave)) * 3.6 + Math.sin(clamp01(wave) * Math.PI) * 0.04 * settle;
        e.set(0, ((i * 37) % 7 - 3) * 0.02, (1 - wave) * 0.05); q.setFromEuler(e); // hand-packed: labels not all facing the same way
        pos.set((c - (COLS - 1) / 2) * GAP, y + 0.05, (r - (ROWS - 1) / 2) * GAP); place.compose(pos, q, sc);
        inst.forEach(im => { tmp.multiplyMatrices(place, im.userData.local); im.setMatrixAt(i, tmp); });
      }
      inst.forEach(im => { im.instanceMatrix.needsUpdate = true; });
    }
    /* corrugated box: base, 4 walls, 4 hinged flaps; Stone-kraft, matte, real board thickness */
    const board = new THREE.MeshStandardMaterial({ color: new THREE.Color('#CDBFA6'), roughness: 0.92, metalness: 0 });
    const T_ = 0.05, box = new THREE.Group(); box.position.set(BX, 0, BZ); scene.add(box);
    const slab = (w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), board); m.castShadow = m.receiveShadow = true; return m; };
    const base = slab(inner.w + 2 * T_, T_, inner.d + 2 * T_); base.position.y = T_ / 2; box.add(base);
    const walls = [];
    [[0, inner.d / 2 + T_ / 2, inner.w + 2 * T_, T_], [0, -inner.d / 2 - T_ / 2, inner.w + 2 * T_, T_], [inner.w / 2 + T_ / 2, 0, T_, inner.d], [-inner.w / 2 - T_ / 2, 0, T_, inner.d]].forEach(([x, z, w, d]) => {
      const piv = new THREE.Group(); piv.position.set(x, 0, z); const wl = slab(w, inner.h, d); wl.position.y = inner.h / 2; piv.add(wl); box.add(piv); walls.push(piv); });
    const front = walls[0];
    const flaps = [];
    // outer flaps (front/back) meet in the middle on top of the inner flaps (left/right); each lies flat toward the centre when closed
    [[0, inner.d / 2 + T_, inner.w + 2 * T_, inner.d / 2, 'x', 1], [0, -inner.d / 2 - T_, inner.w + 2 * T_, inner.d / 2, 'x', -1], [inner.w / 2 + T_, 0, inner.w / 2, inner.d, 'z', 1], [-inner.w / 2 - T_, 0, inner.w / 2, inner.d, 'z', -1]].forEach(([x, z, w, d, ax, sg], k) => {
      const piv = new THREE.Group(); piv.position.set(x, inner.h, z);
      const f = slab(w, T_ * 0.8, d); f.position.set(ax === 'z' ? -sg * w / 2 : 0, k < 2 ? 0.045 : 0, ax === 'x' ? -sg * d / 2 : 0);
      piv.add(f); piv.userData = { ax, sg, k }; box.add(piv); flaps.push(piv); });
    // the release label sits on the closed front flap
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.92), new THREE.MeshStandardMaterial({ map: tex.box, roughness: 0.5, transparent: true, opacity: 0 }));
    sticker.rotation.x = -Math.PI / 2; sticker.position.set(0, inner.h + 0.075, inner.d * 0.22); box.add(sticker);

    /* ---------- camera path: one continuous move ---------- */
    // [progress, focus x, focus y, distance, azimuth, height]
    // [progress, focus x, focus y, distance, azimuth, height]
    const CAM = [[0, -1.62, 1.4, 11.0, 0, 2.2], [0.14, -1.62, 1.3, 10.5, 0, 2.0], [0.24, -1.62, 2.55, 17.2, 0.14, 3.4], [0.34, -1.62, 2.2, 15.0, 0.3, 3.0],
      [0.47, -1.62, 1.3, 9.8, 0.05, 2.1], [0.6, -0.18, 1.15, 10.8, 0, 2.4], [0.7, 3.0, 0.9, 17.5, -0.12, 6.5], [0.79, BX, 0.5, 8.4, 0.3, 11.5], [0.88, BX, 0.8, 9.6, 0.32, 9.0], [1, 4.4, 1.0, 21.0, 0.06, 7.5]];
    const camPos = new THREE.CatmullRomCurve3(CAM.map(c => new THREE.Vector3(c[1] + Math.sin(c[4]) * c[3], c[5], Math.cos(c[4]) * c[3])), false, 'centripetal');
    const camTgt = new THREE.CatmullRomCurve3(CAM.map(c => new THREE.Vector3(c[1], c[2], 0)), false, 'centripetal');
    const cp = new THREE.Vector3(), ct = new THREE.Vector3();
    function camU(p) { let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++; const t = clamp01((p - CAM[i][0]) / (CAM[i + 1][0] - CAM[i][0])); return (i + t) / (CAM.length - 1); }
    function camAt(p) { const u = camU(p); camPos.getPoint(u, cp); camTgt.getPoint(u, ct); return null; }


    /* labels on the exploded parts (projected from 3D each frame) */
    const partEls = Array.from(sec.querySelectorAll('.parts3d li'));
    const PARTS = [['bulb', 0.112], ['collar', 0.1], ['pipette', 0.11], ['liquid', 0.025], ['body', 0.05]];
    const pv = new THREE.Vector3();
    function placeParts(e) {
      const on = e > 0.85 && curStage === 1; sec.classList.toggle('s-parts', on); if (!on) return; // part names in Samples; the test badges own Testing
      const r = canvas.getBoundingClientRect();
      PARTS.forEach(([k, y], i) => { const el = partEls[i]; if (!el) return;
        const lift = k === 'bulb' ? 0.1 : k === 'collar' ? 0.09 : k === 'pipette' ? 0.075 : 0;
        pv.set(0.024, (k === 'bulb' ? 0.085 : k === 'collar' ? 0.07 : k === 'pipette' ? 0.04 : y) + lift * e, 0).multiplyScalar(S).add(serum.position);
        pv.project(camera); el.style.transform = `translate(${(pv.x * 0.5 + 0.5) * r.width}px, ${(-pv.y * 0.5 + 0.5) * r.height}px) translate(0, -50%)`; });
    }

    /* ---------- one frame of the story at progress p ---------- */
    const TINTS = ['#D9CDB8', '#C8D3AE', '#BDB3CF', '#E2D0A8'].map(c => new THREE.Color(c));
    const tint = new THREE.Color();
    function applyPack(o, v) {
      const h = v.build * (o.top * S + 0.12);
      o.plane.constant = v.build > 0.995 ? 1e4 : h - 0.001; o.visible = v.build > 0.002;
      const dr = o.dr, lo = Math.min(1, v.draw * 8) * v.line; dr.g.visible = lo > 0.01;
      if (dr.g.visible) { const n = Math.max(1, Math.round(v.draw * dr.segs)); dr.sides.forEach(l => { l.geometry.instanceCount = n; l.material.opacity = lo; }); dr.axis.material.opacity = lo * clamp01((v.draw - 0.75) * 4) * 0.9; }
      const P = o.parts;
      // r2 exploded view (Diaa: "change it ... smoother"): the parts separate along the bottle's axis like a product drawing
      if (o.kind === 'dropper') { const e = v.open, off = { pipette: 0.075, collar: 0.09, bulb: 0.1 }; ['collar', 'bulb', 'pipette'].forEach(k => { if (P[k]) { P[k].n.position.y = P[k].y + e * off[k]; P[k].n.position.x = P[k].x; } }); }
      if (o.kind === 'jar' && P.lid) { P.lid.n.position.y = P.lid.y + v.open * 0.03; P.lid.n.rotation.y = P.lid.ry + v.open * 2.2; }
      if (o.d.liquid) { o.d.liquid.scale.y = Math.max(0.001, v.fill); o.d.liquid.visible = v.fill > 0.01 && v.build > 0.05; }
      if (o.d.labMat) { o.d.labMat.alphaMap.offset.x = (1 - v.label) / 2; o.d.labMat.visible = v.label > 0.005 && v.build > 0.3; }
      o.rotation.y = v.roll ? Math.PI * 2 * (1 - v.label) : 0; // the pack turns once while its label is laid on
    }
    layoutBatch(1, 0);
    function story(p) {
      // serum: drawn (brief), built + opened + filled (samples), tested, labelled (packaging)
      const s = { draw: R(p, 0.08, 0.16), line: 1 - R(p, 0.19, 0.23), build: R(p, 0.16, 0.22), open: R(p, 0.2, 0.26) - R(p, 0.42, 0.47), fill: R(p, 0.255, 0.31), label: R(p, 0.48, 0.56), roll: p > 0.475 && p < 0.565 };
      // the three packs step back (un-build) while the camera is on the box, and come back for the release shot
      const away = 1 - R(p, 0.735, 0.765) + R(p, 0.955, 0.99);
      s.build *= Math.min(1, away);
      applyPack(serum, s);
      // formula choices: the same bottle shows three tints, then the chosen one
      const tp = clamp01((p - 0.3) / 0.05) * 3, ti = Math.min(2, Math.floor(tp)); tint.copy(TINTS[ti]).lerp(TINTS[ti + 1], ease3(tp - ti));
      if (serum.d.liquid) serum.d.liquid.material.color.copy(p < 0.3 ? TINTS[0] : tint);
      const sOn = s.open > 0.9 && s.fill > 0.01 && s.fill < 0.99; streamMat.opacity = sOn ? 0.92 : 0; stream.visible = sOn;
      if (sOn) { const yTop = 0.078, yBot = 0.004 + s.fill * 0.054; stream.position.set(0, yTop, 0); stream.scale.set(1, Math.max(0.001, yTop - yBot), 1); }
      // jar + tube: drawn while the serum label rolls, then built, opened, filled, labelled
      [[jar, 0], [tube, 0.012]].forEach(([o, d]) => applyPack(o, { draw: R(p, 0.5 + d, 0.565 + d), line: 1 - R(p, 0.6 + d, 0.615 + d), build: R(p, 0.565 + d, 0.6 + d) * Math.min(1, away), open: o === jar ? R(p, 0.572, 0.58) - R(p, 0.597, 0.605) : 0, fill: o === jar ? R(p, 0.575, 0.598) : 1, label: R(p, 0.6 + d, 0.625 + d), roll: p > 0.598 + d && p < 0.627 + d, away }));
      // testing: a ring scans up and down the bottle twice
      const ro = R(p, 0.33, 0.345) - R(p, 0.41, 0.425); ringMat.opacity = ro * 0.95; discMat.opacity = ro * 0.16; ring.visible = ro > 0.01;
      const sp = clamp01((p - 0.335) / 0.085); ring.position.y = 0.12 + (1 - Math.cos(sp * Math.PI * 2)) * 0.68; // scans the glass body only
      // pilot: the first small batch builds up; production: it drops into the box, the box closes; release: the label
      bplane.constant = p < 0.62 ? -1 : (p > 0.70 ? 1e4 : R(p, 0.63, 0.7) * 2.7);
      batch.visible = p > 0.62;

      // the box is built around the batch: walls rise from the floor, then the flaps close
      const wb = R(p, 0.705, 0.74); box.visible = p > 0.7; walls.forEach(w => { w.scale.y = Math.max(0.001, wb); }); base.scale.set(1, 1, 1);
      // inner flaps close first, then the outer ones; open = standing up and leaning out
      const fold = [R(p, 0.825, 0.855), R(p, 0.835, 0.865), R(p, 0.79, 0.82), R(p, 0.8, 0.83)];
      flaps.forEach((f, k) => { const open = 1 - fold[k], ang = f.userData.sg * open * 1.95; if (f.userData.ax === 'x') f.rotation.x = ang; else f.rotation.z = -ang; f.visible = wb > 0.98; });
      sticker.material.opacity = R(p, 0.885, 0.93);
      // HTML overlays
      sec.style.setProperty('--msg', String(1 - R(p, 0.05, 0.075)));
      sec.classList.toggle('s-msg', p < 0.075); sec.classList.toggle('s-brief', p > 0.05 && p < 0.17); sec.classList.toggle('s-tests', p > 0.35 && p < 0.42);
      placeParts(s.open);
      const i = stageAt(p);
      if (i !== curStage) { curStage = i; texts.forEach((t, k) => t.classList.toggle('on', k === i)); ticks.forEach((t, k) => { t.classList.toggle('on', k === i); t.classList.toggle('done', k < i); t.setAttribute('aria-current', k === i ? 'step' : 'false'); }); }
      rail.style.setProperty('--fill', String(p));
      // camera
      camAt(p); camera.position.copy(cp); camera.lookAt(ct);
    }

    const texts = Array.from(sec.querySelectorAll('.pstage')), ticks = Array.from(sec.querySelectorAll('.rail button')), rail = sec.querySelector('.rail');
    let curStage = -1, prog = 0, target = 0, visible = false, dirty = true, aspect = 1;
    function progress() { const r = pin.getBoundingClientRect(), len = r.height - innerHeight; return clamp01(-r.top / Math.max(1, len)); }
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = aspect = w / h;
      if (narrow()) camera.setViewOffset(w, h, 0, 0, w, h); else camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
      camera.fov = aspect < 0.9 ? 34 : 24; camera.updateProjectionMatrix(); lineMats.forEach(m => m.resolution.set(w, h)); dirty = true;
    }
    new ResizeObserver(resize).observe(canvas); resize();
    addEventListener('scroll', () => { target = progress(); dirty = true; }, { passive: true });
    ticks.forEach((b, k) => b.addEventListener('click', () => { const r = pin.getBoundingClientRect(), len = r.height - innerHeight; const hold = (STAGES[k] + STAGES[k + 1]) / 2 + 0.02; scrollTo({ top: scrollY + r.top + hold * len, behavior: reduce ? 'auto' : 'smooth' }); }));
    const repaint = () => { texList.forEach(paint); dirty = true; };
    const bn = document.getElementById('bn');
    const pbn = sec.querySelector('.pbn');
    if (bn) bn.addEventListener('input', () => { brand = bn.value.trim(); if (pbn) pbn.textContent = brand || 'Yours'; repaint(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(repaint);
    new IntersectionObserver(es => es.forEach(x => { visible = x.isIntersecting; }), { rootMargin: '200px 0px' }).observe(pin);
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!visible) return;
      const np = reduce ? target : prog + (target - prog) * (1 - Math.exp(-dt * 6)); // a short, smooth follow of the scroll
      if (Math.abs(np - prog) < 1e-5 && !dirty) return;
      prog = np; dirty = Math.abs(target - prog) > 1e-4;
      story(prog); renderer.render(scene, camera);
    }
    target = prog = progress(); story(prog); renderer.render(scene, camera);
    sec.classList.add('ready');
    requestAnimationFrame(frame);
  });
}

if (sec && canvas && pin) {
  let ok = false; try { ok = !!canvas.getContext('webgl2'); } catch (e) { ok = false; }
  if (ok) Promise.resolve().then(start).catch(() => sec.classList.add('no-gl')); else sec.classList.add('no-gl');
}
