/* SAR Labs v7 (v3_4: + data-build, Diaa 2026-12-08 "starting with lines building the tools of the lab, and in motion") · lab glassware drawn as rotating 3D wireframes (Diaa 2026-12-07, V754: "3D objects ... as this one, the lines one",
   reference grupposaida.it "Premium Glass Division"). Each <canvas data-wire="flask|beaker|dropper|jar|tube|cylinder"> gets its own
   small renderer: a lathe profile turned into a line mesh, slow turn, light tilt; renders only while on screen; reduced motion = still. */
import * as THREE from 'three';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const P = {
  // [radius, height] profiles, base at 0
  flask: [[0, 0], [44, 0], [50, 5], [50, 12], [15, 112], [15, 168], [20, 169], [20, 174], [14, 174]],
  beaker: [[0, 0], [40, 0], [44, 4], [44, 120], [47, 124], [47, 128]],
  dropper: [[0, 0], [38, 0], [44, 4], [46, 12], [46, 96], [42, 112], [30, 124], [16, 130], [12, 134], [12, 140], [18, 140], [18, 160], [12, 160], [12, 170], [10, 182], [6, 190], [0, 192]],
  jar: [[0, 0], [52, 0], [58, 4], [60, 12], [60, 70], [56, 76], [56, 82], [62, 84], [62, 106], [58, 110], [0, 110]],
  tube: [[0, 0], [10, 0], [12, 6], [12, 18], [24, 30], [26, 150], [22, 170], [0, 172]],
  cylinder: [[0, 0], [30, 0], [30, 6], [16, 8], [16, 190], [20, 194]],
};
const SEG = { flask: 28, beaker: 26, dropper: 30, jar: 32, tube: 24, cylinder: 22 };

function smooth(pts, step = 9) {
  // add midpoints so the wire has more horizontal rings, like a scanned glass object
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [r0, h0] = pts[i], [r1, h1] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(r1 - r0, h1 - h0) / step));
    for (let k = 0; k < n; k++) out.push(new THREE.Vector2(Math.max(0.01, r0 + (r1 - r0) * k / n), h0 + (h1 - h0) * k / n));
  }
  const l = pts[pts.length - 1]; out.push(new THREE.Vector2(Math.max(0.01, l[0]), l[1]));
  return out;
}

function mount(cv) {
  const kind = cv.dataset.wire in P ? cv.dataset.wire : 'flask';
  const color = cv.dataset.color || '#131313';
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene();
  const small = (cv.clientWidth || 300) < 140;
  const geo = new THREE.LatheGeometry(smooth(P[kind], small ? 24 : 9), small ? 12 : SEG[kind]);
  geo.computeBoundingBox();
  const h = geo.boundingBox.max.y;
  geo.translate(0, -h / 2, 0);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), new THREE.LineBasicMaterial({ color, transparent: true, opacity: small ? 0.35 : 0.55 }));
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  const g = new THREE.Group(); g.add(wire); g.add(outline); g.rotation.x = 0.32; g.rotation.z = (+cv.dataset.tilt || 0) * Math.PI / 180;
  scene.add(g);
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  const fit = () => {
    const w = cv.clientWidth || 300, hh = cv.clientHeight || 300;
    renderer.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix();
    const span = Math.max(h, 130) * 1.25 * (+cv.dataset.zoom || 1);
    cam.position.set(0, 0, span / (2 * Math.tan(THREE.MathUtils.degToRad(15))) / Math.min(1, cam.aspect * 0.9 + 0.1)); cam.lookAt(0, 0, 0);
  };
  fit(); addEventListener('resize', fit);
  if (cv.dataset.fx === 'scan') { scanFx(cv, renderer, scene, cam, g, geo, wire, outline, kind, h, color); return; }
  let on = false, last = performance.now(), t = Math.random() * 6;
  /* build: the outline draws first, ring by ring from the base, then the mesh lines fill in; data-build = start delay in ms */
  const build = cv.dataset.build !== undefined && !reduce, delay = +cv.dataset.build || 0;
  const nO = outline.geometry.attributes.position.count, nW = wire.geometry.attributes.position.count;
  let b0 = null, built = !build;
  /* v3_4 r73 (Diaa 2026-12-08: "start with a dot, then the line draws the shape"): a dot appears at the base, one line leaves it and
     draws the profile up both sides, then the outline and the mesh fill in around it and the flask keeps turning */
  const prof = smooth(P[kind], 6).map(v => new THREE.Vector3(v.x, v.y - h / 2, 0));
  const mk = s => { const gg = new THREE.BufferGeometry().setFromPoints(prof.map(v => new THREE.Vector3(v.x * s, v.y, 0)));
    const l = new THREE.Line(gg, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 })); g.add(l); return l; };
  const pr = build ? [mk(1), mk(-1)] : [];
  const dot = build ? new THREE.Mesh(new THREE.CircleGeometry(4.5, 32), new THREE.MeshBasicMaterial({ color, transparent: true })) : null;
  if (dot) { dot.position.copy(prof[0]); dot.scale.setScalar(0.001); }
  if (dot) g.add(dot);
  if (build) t = 0; /* face the drawing line to the viewer while it draws */
  if (build) { outline.geometry.setDrawRange(0, 0); wire.geometry.setDrawRange(0, 0); pr.forEach(l => l.geometry.setDrawRange(0, 0)); }
  const ease = x => 1 - Math.pow(1 - x, 3), clamp01 = x => Math.max(0, Math.min(1, x));
  const loop = now => { if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!built) { if (b0 === null) b0 = now + delay; const k = Math.max(0, (now - b0) / 1000);
      const pd = ease(clamp01(k / 0.45)), pl = ease(clamp01((k - 0.45) / 1.5)), po = ease(clamp01((k - 1.7) / 1.1)), pw = ease(clamp01((k - 2.1) / 2.2));
      dot.scale.setScalar(Math.max(0.001, pd * (1 + 0.35 * Math.sin(Math.min(1, k / 0.45) * Math.PI)))); dot.material.opacity = 1 - clamp01((k - 2.2) / 0.6);
      pr.forEach(l => { l.geometry.setDrawRange(0, Math.max(1, Math.ceil(prof.length * pl))); l.material.opacity = 1 - 0.6 * clamp01((k - 3.6) / 0.8); });
      outline.geometry.setDrawRange(0, Math.floor(nO * po / 2) * 2); wire.geometry.setDrawRange(0, Math.floor(nW * pw / 2) * 2);
      if (k > 4.6) { built = true; outline.geometry.setDrawRange(0, Infinity); wire.geometry.setDrawRange(0, Infinity); pr.forEach(l => g.remove(l)); g.remove(dot); }
      t += dt * (k < 2.1 ? 0.0 : 0.35); } else t += dt;
    g.rotation.y = reduce ? 0.6 : t * 0.28; renderer.render(scene, cam); if (!reduce) requestAnimationFrame(loop); };
  new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) { last = performance.now(); requestAnimationFrame(loop); } }).observe(cv);
  renderer.render(scene, cam);
}

/* v3_4 r74 (Diaa 2026-12-08, V761: "the animation looks weak, I want another animation and line motion").
   Build: a scan ring rises from the base and the flask appears under it (clip plane), the outline locks in after it.
   Then the lines keep moving: 18 meridian lines run up the glass with light pulses, a slow scan ring sweeps it every few seconds,
   and the mesh breathes between faint and full. Reduced motion: the finished flask, still. */
function scanFx(cv, renderer, scene, cam, g, geo, wire, outline, kind, h, color) {
  renderer.localClippingEnabled = true;
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), -h / 2);
  [wire, outline].forEach(o => { o.material.clippingPlanes = [clip]; });
  wire.material.opacity = 0.42;
  const prof = smooth(P[kind], 5).map(v => [Math.max(0.01, v.x), v.y - h / 2]);
  const N = 18, merid = [], pulses = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, pts = prof.map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    const base = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.0 }));
    base.material.clippingPlanes = [clip]; g.add(base); merid.push(base);
    const pg = new THREE.BufferGeometry().setFromPoints(pts);
    const pl = new THREE.Line(pg, new THREE.LineBasicMaterial({ color: '#131313', transparent: true, opacity: 1 }));
    const pl2 = new THREE.Line(pg, new THREE.LineBasicMaterial({ color: '#131313', transparent: true, opacity: 1 })); pl2.scale.set(1.012, 1, 1.012); pl.add(pl2);
    pl.userData = { n: pts.length, ph: (i * 0.37) % 1, sp: 0.18 + (i % 5) * 0.03 };
    pg.setDrawRange(0, 0); g.add(pl); pulses.push(pl);
  }
  const ringR = y => { let r = 0.01; for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    if ((y - y0) * (y - y1) <= 0 && y1 !== y0) { r = Math.max(r, r0 + (r1 - r0) * (y - y0) / (y1 - y0)); } } return r; };
  const ringPts = Array.from({ length: 97 }, (_, i) => new THREE.Vector3(Math.cos(i / 96 * Math.PI * 2), 0, Math.sin(i / 96 * Math.PI * 2)));
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 }));
  const ring2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 }));
  g.add(ring); g.add(ring2);
  const setRing = (rg, y, grow = 1.0) => { const r = ringR(y) * grow + 1.5; rg.scale.set(r, 1, r); rg.position.y = y; };
  const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = x => 1 - Math.pow(1 - x, 3), c01 = x => Math.max(0, Math.min(1, x)), inout = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const bottom = -h / 2, top = h / 2 + 2;
  let on = false, last = performance.now(), t0 = null, rot = 0;
  if (reduceM) { clip.constant = 1e4; ring.visible = ring2.visible = false; pulses.forEach(p => p.visible = false); merid.forEach(m => m.material.opacity = .5); g.rotation.y = .6; renderer.render(scene, cam); return; }
  const loop = now => { if (!on) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; if (t0 === null) t0 = now; const k = (now - t0) / 1000;
    /* build: 0 - 2.4 s the scan ring climbs, the glass appears under it */
    const pb = inout(c01(k / 2.4)), yb = bottom + (top - bottom) * pb;
    clip.constant = k < 2.4 ? yb : 1e4;
    if (k < 2.6) { setRing(ring, Math.min(yb, top - 1), 1.06); ring.material.opacity = 1 - c01((k - 2.2) / 0.4); ring2.material.opacity = .35 * (1 - c01((k - 2.2) / 0.4)); setRing(ring2, Math.max(bottom, yb - 10), 1.1); }
    /* settle: meridians appear, then the line motion runs for good */
    const ps = ease(c01((k - 2.0) / 1.0));
    merid.forEach(m => m.material.opacity = .32 * ps);
    wire.material.opacity = 0.42 - 0.28 * ps + (k > 3 ? 0.05 * Math.sin(k * 1.1) : 0);
    pulses.forEach(p => { const u = p.userData; if (k < 2.6) { p.geometry.setDrawRange(0, 0); return; }
      const ph = ((k - 2.6) * u.sp + u.ph) % 1, len = Math.max(4, Math.floor(u.n * 0.22)), st = Math.floor((u.n + len) * ph) - len;
      p.geometry.setDrawRange(Math.max(0, st), Math.max(0, Math.min(len, u.n - Math.max(0, st), st + len))); });
    if (k >= 2.6) { const cyc = ((k - 2.6) % 5.5) / 5.5, ys = bottom + (top - bottom) * inout(c01(cyc / 0.55));
      ring.visible = cyc < 0.6; setRing(ring, Math.min(ys, top - 1), 1.05); ring.material.opacity = 0.9 * Math.sin(Math.PI * c01(cyc / 0.6));
      ring2.visible = false; }
    rot += dt * (k < 2.4 ? 0.12 : 0.26); g.rotation.y = 0.5 + rot;
    renderer.render(scene, cam); requestAnimationFrame(loop); };
  new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) { last = performance.now(); requestAnimationFrame(loop); } }).observe(cv);
  clip.constant = bottom; renderer.render(scene, cam);
}

document.querySelectorAll('canvas[data-wire]').forEach(cv => { try { mount(cv); } catch (e) { cv.remove(); } });
