/* SAR Labs hero v04, idea A (PROPOSED 2026-12-03): "Type your brand. We make it real."
   One real pack at full scale on a Lab Black stage, lit like a packshot. The label is the input: what the founder
   types prints on it live, letter by letter, with a Rust cursor (the one accent point). Serum / Cream / Tube swap the
   pack. three.js r170. Packs: GLB models from the approved blueprints (PKG-0041, PKG-0005, PKG-0022). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const hero = document.getElementById('pack'); // v06: the pack is a section now, not the hero
const canvas = document.getElementById('h4gl');
const input = document.getElementById('bn');
const tap = document.getElementById('h4tap');
const fmtBtns = Array.from(document.querySelectorAll('.fmt button'));

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = () => innerWidth <= 900;
  const BG = '#131313'; // r41 Lab Black stage (Diaa 2026-12-07: "make the block area solid black so the product looks more premium"); was Lab White (2026-12-03)

  /* ---------- renderer and studio ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.setClearColor(0x000000, 0); /* r42: transparent, so the grey icon drawn behind the stage shows through */
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(); scene.background = null; /* r42: the Lab Black (BG) now comes from the page behind the canvas */
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene((() => {
    // a bright studio: large soft boxes over a mid-grey room, so white packs stay white and glass keeps soft edges
    /* r122 (Diaa 2026-12-08: "make the 3D bottles look premium, and premium lighting"): a dark studio for the black stage.
       A low room, a big soft box overhead, two tall strip boxes left and right for clean edge highlights on glass, metal and tube,
       a weak front fill so labels stay readable, and a black flag behind */
    const env = new THREE.Scene(); env.background = new THREE.Color(0x1c1c1c);
    const box = (w, h, x, y, z, ry, rx, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); env.add(m); };
    box(9, 5, 0, 9, 0, 0, Math.PI / 2, 3.0);            // overhead soft box
    box(1.2, 10, -7, 3, 2, Math.PI / 2.6, 0, 7.0);       // strip left: the main edge highlight
    box(1.0, 10, 7, 3, -1.5, -Math.PI / 2.3, 0, 5.0);    // strip right
    box(8, 2.4, 0, 1.4, 9, Math.PI, 0, 2.2);             // front fill (r131 brighter)
    box(10, 3, 0, 2, -9, 0, 0, 0.02);                    // black flag behind: dark glass edges
    return env;
  })(), 0.02).texture;
  pm.dispose();

  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  renderer.toneMappingExposure = 1.32; /* r131 Diaa "this looks too dark": brighter exposure, key, top light, front fill and floor pool */
  const key = new THREE.DirectionalLight(0xfff8f0, 2.4); key.position.set(-3, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -2, near: 1, far: 25 });
  key.shadow.radius = 16; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004; scene.add(key);
  const rimL = new THREE.SpotLight(0xffffff, 70, 30, 0.5, 0.8); rimL.position.set(-5, 4, -4); scene.add(rimL);
  const rimR = new THREE.SpotLight(0xf2f0ff, 50, 30, 0.5, 0.8); rimR.position.set(5, 3, -4); scene.add(rimR);
  const top = new THREE.SpotLight(0xffffff, 95, 20, 0.5, 0.9); top.position.set(0, 9, 1.5); scene.add(top); /* r122 a soft top light: the pack stands in a pool of light */
  // r122: on the black stage the pack stands in a soft pool of light on the floor (light-pool plane per pack, see packs below),
  // with its contact shadow darker inside the pool
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.2 }) /* r134: back on Stone, the 0.5 shadow read as a hard mark on the floor */);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const blob = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.45)'); r.addColorStop(0.5, 'rgba(0,0,0,0.16)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.003; return m;
  });

  /* r122 light pool: a soft warm-white ellipse on the floor under the pack, added to the black stage (additive, no depth write) */
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,250,242,0.34)'); r.addColorStop(0.35, 'rgba(255,250,242,0.15)'); r.addColorStop(0.7, 'rgba(255,250,242,0.04)'); /* r131 brighter pool */ /* r123 quieter: the stage reads as one solid colour */ r.addColorStop(1, 'rgba(255,250,242,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const pool = s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.001; m.scale.set(s, s * 0.7, 1); m.renderOrder = -1; return m; };

  /* ---------- the label: what the founder types, printed live ---------- */
  let brand = '', typedAt = -10, lastLen = 0, demo = '', userTouched = false;
  /* until the visitor types, the label shows how it works: it types a name by itself, holds, erases, repeats */
  const DEMO = 'SARLABS'; /* r133 */
  function demoLoop() {
    if (userTouched || reduce) { demo = ''; return; }
    let i = 0;
    const type = () => { if (userTouched) { demo = ''; return; } demo = DEMO.slice(0, ++i); typedAt = now(); if (i < DEMO.length) setTimeout(type, 110); else setTimeout(erase, 1700); };
    const erase = () => { if (userTouched) { demo = ''; return; } demo = demo.slice(0, -1); if (demo.length) setTimeout(erase, 45); else setTimeout(demoLoop, 1400); };
    type();
  }
  const now = () => performance.now() / 1000;
  const F = (w, px, fam) => w + ' ' + Math.round(px) + 'px ' + (fam === 'mono' ? '"Geist Mono", ui-monospace, monospace' : 'Geist, "Helvetica Neue", Arial, sans-serif');
  function fit(g, text, w, maxPx, maxW, track) { let px = maxPx; for (;;) { g.font = F(w, px); g.letterSpacing = track * px + 'px'; if (g.measureText(text).width <= maxW || px < 10) return px; px -= 2; } }
  function txt(g, s, x, y, w, px, fam, color, align, track) { g.font = F(w, px, fam); g.letterSpacing = (track || 0) * px + 'px'; g.fillStyle = color; g.textAlign = align || 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); }
  /* name + Rust cursor; the newest letter prints in (fades up from below) */
  function nameLine(g, x, y, maxPx, maxW, color, align, t) {
    const name = (brand || demo).toUpperCase();
    const px = fit(g, name || 'M', 600, maxPx, maxW, -0.03);
    g.font = F(600, px); g.letterSpacing = -0.03 * px + 'px';
    const full = g.measureText(name).width;
    const x0 = align === 'center' ? x - full / 2 : x;
    const k = Math.min(1, (t - typedAt) / 0.22);
    if (name.length) {
      const head = name.slice(0, -1), last = name.slice(-1), hw = g.measureText(head).width;
      txt(g, head, x0, y, 600, px, 'sans', color, 'left', -0.03);
      g.save(); g.globalAlpha = lastLen <= name.length ? k : 1; txt(g, last, x0 + hw, y + (1 - k) * px * 0.35, 600, px, 'sans', color, 'left', -0.03); g.restore();
    }
    const on = Math.floor(t * 1.8) % 2 === 0 || t - typedAt < 0.6;
    if (on) { g.fillStyle = '#D2512F'; g.fillRect(x0 + full + px * 0.06, y - px * 0.78, Math.max(4, px * 0.08), px * 0.92); }
    return px;
  }
  /* the founder's colours (Diaa: change the label colour; for the tube, the tube and the cap colour) */
  /* r124 (Diaa 2026-12-08: "add a choice to change the font colour too on the products"): look.text per pack (serum, cream, tube);
     'auto' keeps the contrast rule; a chosen colour prints the name in it and the small lines in the same colour at 72 % */
  /* r133 Diaa: "for now just keep the tube, remove the cream and serum; white cap; the tube in the brand blue; it starts with the brand
     name SARLABS": tube Dusty Steel Blue #7A98B3 with Lab Black text (approved pair, design.yaml), white cap */
  const look = { label: ['#F2F1EE', '#CCD5BC'], tube: '#7A98B3', cap: 'white', text: ['auto', 'auto', '#EDEDEC'] }; /* r134 Diaa "make the texts on the tube white" (Lab White on Dusty Steel Blue, ~2.7:1, his call) */
  const lum = hex => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }; // linear
  const ink0 = (bg, dark, light) => lum(bg) > 0.18 ? dark : light;
  const soft = hex => { const c = new THREE.Color(hex); return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},0.72)`; };
  const PK = { dropper: 0, jar: 1, tube: 2 };
  let painting = 0; // which pack the painter is drawing (set in paint())
  const ink = (bg, dark, light, second) => { const t = look.text[painting]; if (!t || t === 'auto') return ink0(bg, dark, light); return second ? soft(t) : t; };
  const painters = {
    dropper(g, W, H, t) { // Lab White paper, full wrap; ~34 % faces the camera
      const bg = look.label[0], a = ink(bg, '#131313', '#EDEDEC'), b = ink(bg, '#5E5C59', '#B7B7B5', 1);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const rw = W * 0.34, x0 = W / 2 - rw / 2, pad = rw * 0.08, L = x0 + pad, R = x0 + rw - pad;
      txt(g, 'N° 01', L, H * 0.16, 500, H * 0.05, 'mono', b, 'left', 0.06); txt(g, 'SERUM', R, H * 0.16, 500, H * 0.05, 'mono', b, 'right', 0.06);
      nameLine(g, L, H * 0.5, H * 0.26, rw - 2 * pad - H * 0.04, a, 'left', t);
      if (!brand) txt(g, 'TYPE YOUR BRAND', L, H * 0.64, 500, H * 0.055, 'mono', b, 'left', 0.06);
      else txt(g, 'Face Serum', L, H * 0.64, 400, H * 0.075, 'sans', a, 'left', -0.01);
      txt(g, '30 mL · 1.0 fl oz', L, H * 0.8, 500, H * 0.048, 'mono', a, 'left', 0.02); txt(g, 'MADE IN ISTANBUL', L, H * 0.89, 500, H * 0.04, 'mono', b, 'left', 0.06);
    },
    jar(g, W, H, t) { // Olivine band, full wrap; ~22 % faces the camera
      const bg = look.label[1];
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      nameLine(g, W / 2, H * 0.6, H * 0.46, W * 0.17, ink(bg, '#131313', '#EDEDEC'), 'center', t);
      txt(g, brand ? 'FACE CREAM · 50 mL' : 'TYPE YOUR BRAND', W / 2, H * 0.86, 500, H * 0.11, 'mono', ink(bg, '#2A2929', '#D1CCC4', 1), 'center', 0.08);
    },
    tube(g, W, H, t) { // printed on the white tube, the name runs up the front
      const rw = W * 0.4, x0 = W / 2 - rw / 2;
      g.save(); g.translate(x0 + rw * 0.4, H * 0.9); g.rotate(-Math.PI / 2);
      const a = ink(look.tube, '#342A48', '#EDEDEC'), b = ink(look.tube, '#5E5C59', '#B7B7B5', 1);
      nameLine(g, 0, 0, rw * 0.4, H * 0.74, a, 'left', t);
      txt(g, brand ? 'FACE WASH · 50 mL' : 'TYPE YOUR BRAND', 0, rw * 0.16, 500, rw * 0.055, 'mono', b, 'left', 0.08);
      g.restore();
      txt(g, 'N° 03', x0 + rw * 0.92, H * 0.1, 500, rw * 0.055, 'mono', a, 'right', 0.06);
      /* r136 Diaa: "add an initial sample back label design": the back of the tube (centred on the wrap seam, drawn on both edges).
         Sample layout only: headings, text lines shown as rules, a barcode block; no ingredient or claim text is invented */
      /* r138 Diaa "make the back texts bigger": a wider back panel (0.44 of the wrap) and larger type, rewrapped to short lines */
      const bw = W * 0.44, back = cx => {
        const L = cx - bw / 2 + bw * 0.08;
        txt(g, (brand || demo || 'SARLABS').toUpperCase(), L, H * 0.12, 600, bw * 0.11, 'sans', a, 'left', -0.02);
        txt(g, 'FACE WASH · 50 mL', L, H * 0.165, 500, bw * 0.05, 'mono', b, 'left', 0.06);
        /* r137 real back texts: standard face-wash directions and caution; no INCI is invented */
        const para = (lines, y0) => lines.forEach((s, i) => txt(g, s, L, H * (y0 + i * 0.036), 400, bw * 0.05, 'sans', b, 'left', 0));
        const head = (s, y) => txt(g, s, L, H * y, 500, bw * 0.052, 'mono', a, 'left', 0.06);
        head('HOW TO USE', 0.23);
        para(['Wet your face. Work a small', 'amount into a light lather and', 'massage gently. Rinse well.', 'Use morning and evening.'], 0.27);
        head('CAUTION', 0.43);
        para(['For external use only. Avoid', 'the eyes; if contact occurs,', 'rinse with water. Keep out of', 'reach of children.'], 0.47);
        head('INGREDIENTS', 0.63);
        para(['Your formula’s INCI list', 'prints here.'], 0.67);
        g.fillStyle = a; for (let i = 0, x = L; x < L + bw * 0.4; i++) { const w = [2, 1, 3, 1, 2, 1, 1, 3][i % 8] * bw * 0.006; g.fillRect(x, H * 0.75, w, H * 0.075); x += w + bw * 0.008; }
        txt(g, 'MADE IN ISTANBUL · SAR LABS', L, H * 0.88, 500, bw * 0.042, 'mono', b, 'left', 0.06);
        txt(g, 'SAMPLE BACK LABEL', L, H * 0.92, 500, bw * 0.042, 'mono', b, 'left', 0.06);
      };
      back(0); back(W);
    }
  };
  function labelTex(w, h, kind) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.userData = { cv, kind }; return tex;
  }
  function paint(tex, t) { const { cv, kind } = tex.userData, g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); painting = PK[kind]; painters[kind](g, cv.width, cv.height, t); tex.needsUpdate = true; }

  /* ---------- materials ---------- */
  const S = 34; // scene units per metre
  /* r40 glass (Diaa 2026-12-07: "no logical reflections inside the bottles"): no transmission. Refraction re-drew the label upside down
     inside the shoulder and the base. Clear glass is now a thin, glossy see-through shell: it reflects the studio, and what is inside shows straight. */
  const glass = o => new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, specularIntensity: 1, envMapIntensity: 2.2, side: THREE.FrontSide }, o || {}));
  const parts = {};
  function dress(model, kind, tex) {
    let labMat = null;
    model.traverse(n => {
      if (!n.isMesh) return;
      const nm = (n.name || '').toLowerCase(); n.castShadow = true;
      let m;
      if (nm.startsWith('label')) { labMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.38, clearcoat: kind === 'jar' ? 0.5 : 0.2, clearcoatRoughness: 0.3, transparent: kind === 'tube' }); /* the tube print has no paper: only the ink shows */ n.material = labMat; n.castShadow = false; return; }
      /* r123 (Diaa 2026-12-08: "make the bottles without the fill ... make the bottle more premium and elegant"): empty clear glass.
         Both faces of the shell render, so the glass reads as a thick wall with an inner edge; low base opacity, strong studio reflections */
      if (nm.startsWith('body') && kind !== 'tube') m = glass({ color: 0x0c0c0c, opacity: kind === 'jar' ? 0.42 : 0.36, envMapIntensity: 4.5, side: THREE.DoubleSide, clearcoatRoughness: 0.02 }); /* clear glass read white-grey on black; a near-black tint keeps the empty inside dark and leaves only the bright edge highlights */
      else if (nm.startsWith('pipette')) { n.visible = false; n.castShadow = false; return; } /* r40 (Diaa 2026-12-07: 'no logical reflections inside the bottles'): the pipette sits inside a milky serum, so it is not seen; a faint see-through tube only made stray shapes */
      else if (nm.startsWith('liquid')) { n.visible = false; n.castShadow = false; return; } /* r123: no serum, no cream: the packs are shown empty */
      else if (nm.startsWith('liquid') && kind === 'dropper') { m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#E8DCC4'), roughness: 0.32, sheen: 0.4, sheenColor: new THREE.Color('#FFF6E6'), sheenRoughness: 0.6 }); /* r40: an opaque milky serum, so the glass shows one clean body of liquid and nothing floating behind it */ n.castShadow = false; }
      else if (nm.startsWith('body') && kind === 'tube') m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#F2F1EE'), roughness: 0.48, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5 });
      else { m = n.material.clone(); if ('envMapIntensity' in m) m.envMapIntensity = 1.4; if (nm.startsWith('lid')) m.roughness = Math.max(m.roughness, 0.2); }
      m.depthWrite = !(m.transmission || (m.transparent && m.opacity < 1)); n.material = m;
      if (kind === 'tube' && nm.startsWith('body')) parts.tubeBody = m;
      if (kind === 'tube' && nm.startsWith('cap')) (parts.caps = parts.caps || []).push(m);
    });
    model.scale.setScalar(S);
    return labMat;
  }

  const loader = new GLTFLoader();
  const load = url => new Promise((res, rej) => loader.load(url, g => res(g.scene), undefined, rej));
  return Promise.all(['assets/3d/PKG-0041.glb', 'assets/3d/PKG-0005.glb', 'assets/3d/PKG-0022.glb'].map(load)).then(models => {
    const kinds = ['dropper', 'jar', 'tube'];
    const texs = [labelTex(2048, 840, 'dropper'), labelTex(2048, 236, 'jar'), labelTex(1024, 840, 'tube')];
    // framing per pack: [camera distance, look-at height]
    const FR = [[12.5, 1.55], [11.5, 0.9], [19.5, 2.0]]; /* r136 tube a little smaller (16.5 to 19.5) */
    const packs = models.map((m, k) => {
      const g = new THREE.Group(); dress(m, kinds[k], texs[k]); g.add(m);
      const b = blob(); b.scale.set(k === 1 ? 3.0 : 2.0, k === 1 ? 2.6 : 1.6, 1); g.add(b);
      /* r134 Diaa "there is like a hard light on the ground, remove it": no light pool; only the soft contact shadow stays */
      g.userData = { o: k === 2 ? 1 : 0, b }; g.visible = k === 2; scene.add(g); return g; /* r133: the tube only */
    });
    let cur = 2, swapAt = now(), enterAt = now();

    /* ---------- loop ---------- */
    const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
    const pt = { x: 0, y: 0 }, px = { x: 0, y: 0 };
    hero.addEventListener('pointermove', e => { pt.x = e.clientX / innerWidth - 0.5; pt.y = e.clientY / innerHeight - 0.5; });
    let camR = FR[2][0] * 1.25, lookY = FR[2][1], visible = true, last = now(), aspect = 1, focused = false;

    function setOffset(w, h) {
      // desktop: the pack stands in the right part of the stage, the copy sits on the left
      if (narrow()) camera.setViewOffset(w, h, 0, h * 0.06, w, h);
      else camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
    }
    function resize() {
      const w = canvas.clientWidth || hero.clientWidth, h = canvas.clientHeight || hero.clientHeight;
      renderer.setSize(w, h, false); camera.aspect = aspect = w / h; setOffset(w, h); camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(hero); resize();

    const lab = new THREE.Vector3();
    function placeTap() {
      if (!tap) return;
      lab.set(0, 0, 0.6).add(packs[cur].position); lab.y = 0; lab.project(camera); /* r137 Diaa "this keeps moving": the pill follows the pack's place, not its turning front */
      const r = hero.getBoundingClientRect(); let x = (lab.x * 0.5 + 0.5) * r.width, y = (-lab.y * 0.5 + 0.5) * r.height;
      if (narrow()) { const tl = document.querySelector('.h4l').getBoundingClientRect(); x = r.width / 2; y = tl.top - r.top - 48 - 26; } // phone: just above the copy, under the pack
      // hold still: only move when the pack's place really changes (not with every camera breath)
      const nx = Math.round(x / 8) * 8, ny = Math.round((y + 22) / 8) * 8;
      if (Math.abs(nx - (tap._x || 0)) > 12 || Math.abs(ny - (tap._y || 0)) > 12) { tap._x = nx; tap._y = ny; tap.style.transform = `translate(${nx}px, ${ny}px) translate(-50%, 0)`; }
      tap.classList.add('on');
    }

    /* ---------- colour pickers ---------- */
    const SW = [['Lab White', '#F2F1EE'], ['Stone', '#D1CCC4'], ['Olivine', '#CCD5BC'], ['Steel', '#7A98B3'], ['Smoky Amethyst', '#342A48'], ['Lab Black', '#131313']];
    const SW2 = [['Lab White', '#F2F1EE'], ['Lab Black', '#131313']];
    const CAPS = { silver: ['Silver', '#D6D8DB', 0.9, 0.3], gold: ['Gold', '#C8A867', 0.95, 0.28], black: ['Black', '#1A1A1A', 0, 0.42], white: ['White', '#F2F1EE', 0, 0.45] };
    function applyCap() { const c = CAPS[look.cap]; (parts.caps || []).forEach(m => { m.color.set(c[1]); m.metalness = c[2]; m.roughness = c[3]; m.needsUpdate = true; }); }
    function applyTube() { if (parts.tubeBody) parts.tubeBody.color.set(look.tube); }
    const cust = document.getElementById('cust');
    function row(key, label, items, get, set) {
      const wrap = document.createElement('div'); wrap.className = 'sw'; wrap.dataset.for = key;
      wrap.innerHTML = `<span class="mono">${label}</span><div class="dots" role="radiogroup" aria-label="${label}"></div>`;
      const dots = wrap.querySelector('.dots');
      const sync = () => dots.querySelectorAll('[role=radio]').forEach(d => d.setAttribute('aria-checked', d.dataset.v === get() ? 'true' : 'false'));
      items.forEach(([name, val, hex]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.setAttribute('role', 'radio'); b.dataset.v = val; b.setAttribute('aria-label', name); b.innerHTML = `<i style="--c:${hex || val}"></i>`; b.addEventListener('click', () => { set(val); sync(); }); dots.appendChild(b); });
      if (key !== 'cap') { // any colour of their own brand
        const l = document.createElement('label'); l.className = 'dot pick'; l.innerHTML = '<i></i><span class="vh">Your own colour</span><input type="color" value="#ffffff">';
        const inp = l.querySelector('input'); inp.addEventListener('input', () => { set(inp.value); l.querySelector('i').style.setProperty('--c', inp.value); l.classList.add('on'); sync(); });
        dots.appendChild(l);
      }
      sync(); cust.appendChild(wrap); return wrap;
    }
    const rows = cust ? [
      /* r125 Diaa: "make this shorter: two choices of each, then the circle for any colour" */
      row('label', 'Label', SW2, () => look.label[cur === 1 ? 1 : 0], v => { look.label[cur === 1 ? 1 : 0] = v; }),
      row('tube', 'Tube', SW2, () => look.tube, v => { look.tube = v; applyTube(); }),
      row('cap', 'Cap', ['white', 'silver'].map(k => [CAPS[k][0], k, CAPS[k][1]]), () => look.cap, v => { look.cap = v; applyCap(); }),
      /* r124 text colour, for every pack; until one is picked the text keeps the readable contrast */
      row('text', 'Text', [['Lab Black', '#131313'], ['Lab White', '#EDEDEC']], () => look.text[cur], v => { look.text[cur] = v; })
    ] : [];
    const val = f => f === 'label' ? look.label[cur === 1 ? 1 : 0] : f === 'tube' ? look.tube : f === 'text' ? look.text[cur] : look.cap;
    function showRows() { rows.forEach(r => { const f = r.dataset.for; r.hidden = f === 'text' ? false : (f === 'label') === (cur === 2); r.querySelectorAll('[role=radio]').forEach(d => d.setAttribute('aria-checked', d.dataset.v === val(f) ? 'true' : 'false')); }); }
    applyCap(); applyTube(); showRows();

    function frame() {
      requestAnimationFrame(frame);
      const t = now(), dt = Math.min(0.05, t - last); last = t;
      if (!visible) return;
      px.x = ease(px.x, pt.x, dt, 3); px.y = ease(px.y, pt.y, dt, 3);
      const typing = focused || (userTouched && t - typedAt < 2.2); /* r137: the self-typing demo no longer zooms the camera in and out */
      packs.forEach((p, k) => {
        const on = k === cur ? 1 : 0, ud = p.userData;
        ud.o = ease(ud.o, on, dt, on ? 4 : 7);
        p.visible = ud.o > 0.01;
        // entrance: rises from below the floor line with a quarter turn; exit: sinks
        const e = on ? Math.min(1, (t - enterAt) / 1.1) : 1, ee = 1 - Math.pow(1 - e, 3);
        p.position.y = on ? (1 - ee) * -1.2 : (1 - ud.o) * -1.0;
        /* r136 Diaa: "make the product in motion, rotation 360 ... rotate in its place": a slow full turn on its own axis (one turn
           in about 14 s); while the visitor types it eases back to the front so the name can be read */
        const userTyping = focused || (userTouched && t - typedAt < 2.2); // the self-typing demo does not stop the turn
        if (on && !reduce && !userTyping && e >= 1) p.rotation.y += dt * 0.45;
        else { const base = Math.round(p.rotation.y / (2 * Math.PI)) * 2 * Math.PI;
          const target = base + px.x * 0.5 + (on ? (1 - ee) * 1.6 : 0);
          p.rotation.y = ease(p.rotation.y, target, dt, typing ? 6 : 2.5); }
      });
      const F_ = FR[cur];
      camR = ease(camR, F_[0] * (aspect < 0.8 ? 1.28 : 1) - (typing ? 1.2 : 0), dt, 2.2);
      lookY = ease(lookY, F_[1], dt, 3);
      camera.position.set(0, lookY + 0.6, camR); /* r137: the camera no longer follows the mouse; only the tube turns */
      camera.lookAt(0, lookY, 0);
      paint(texs[cur], t);
      renderer.render(scene, camera);
      placeTap();
      hero.classList.toggle('typing', focused || !!brand);
    }

    function show(k) {
      if (k === cur) return;
      cur = k; enterAt = now(); swapAt = now();
      packs[k].rotation.y = 1.6; packs[k].userData.o = 0.02;
      fmtBtns.forEach((b, i) => b.setAttribute('aria-pressed', i === k ? 'true' : 'false'));
      showRows();
    }
    fmtBtns.forEach((b, i) => b.addEventListener('click', () => { show(i); input.focus({ preventScroll: true }); }));
    input.addEventListener('input', () => { userTouched = true; demo = ''; const v = input.value.trim(); lastLen = brand.length; brand = v; typedAt = now(); });
    input.addEventListener('focus', () => { focused = true; userTouched = true; demo = '';
      // on a phone the keyboard covers the lower half: keep the pack (top of the hero) in view
      if (narrow()) setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 250); });
    input.addEventListener('blur', () => { focused = false; });
    if (tap) tap.addEventListener('click', () => input.focus());
    // on a computer, typing anywhere on the hero goes onto the label
    addEventListener('keydown', e => {
      if (document.activeElement === input || e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return;
      const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
      if (hero.getBoundingClientRect().bottom < innerHeight * 0.4) return;
      input.focus({ preventScroll: true });
    });
    new IntersectionObserver(es => es.forEach(x => { visible = x.isIntersecting; }), { threshold: 0.02 }).observe(hero);
    hero.classList.add('ready');
    if (!input.value) { brand = ''; } else { brand = input.value.trim(); }
    enterAt = now();
    setTimeout(demoLoop, 1600);
    requestAnimationFrame(frame);
  });
}

if (hero && canvas) {
  let ok = false;
  try { ok = !!canvas.getContext('webgl2'); } catch (e) { ok = false; }
  if (ok) Promise.resolve().then(start).catch(err => { hero.classList.add('no-gl'); });
  else hero.classList.add('no-gl');
}
