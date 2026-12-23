// 3D scenes for the top of each chapter. Drag to turn. Only render while on screen.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { reduceMotion } from './site.js';
import { planetTexture, ringMesh, starfield } from './planets.js';
import { bloom as makeBloom } from './gl.js';

export function dotTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
  const t = new THREE.CanvasTexture(cv); return t;
}

export function stage3d(host, { camPos = [0, 4, 10], fov = 45, controls = true, autoRotate = 0.4, target = [0, 0, 0], zoom = false, shift = 0, bloom = null } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.05, 2000); camera.position.set(...camPos);
  let ctl = null;
  if (controls) {
    ctl = new OrbitControls(camera, renderer.domElement); ctl.target.set(...target);
    ctl.enableDamping = true; ctl.enableZoom = zoom; ctl.enablePan = false; ctl.rotateSpeed = 0.6;
    ctl.autoRotate = !reduceMotion && autoRotate > 0; ctl.autoRotateSpeed = autoRotate;
    renderer.domElement.style.cursor = 'grab'; renderer.domElement.style.touchAction = 'pan-y';
  } else camera.lookAt(...target);
  const fx = bloom ? makeBloom(renderer, scene, camera, bloom) : null;
  if (fx) renderer.setClearColor(0x000000, 1);
  const api = { renderer, scene, camera, controls: ctl, t: 0, tick: null, fx };
  function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); fx && fx.setSize(w, h); camera.aspect = w / h;
    if (shift) camera.setViewOffset(w, h, 0, h * 0.165, w, h); else camera.clearViewOffset(); // the scene sits above the title
    camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let visible = false, raf = 0, last = 0;
  const loop = now => {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; api.t += dt;
    api.tick && api.tick(dt, api.t); ctl && ctl.update(); fx ? fx.render() : renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(loop) : 0;
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '100px' }).observe(host);
  api.renderOnce = () => renderer.render(scene, camera);
  return api;
}

const INK = new THREE.Color('#ffd15c');
const GLOW = { strength: 0.35, radius: 0.6, threshold: 0.35 };
const studio = (scene, tint) => { const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-5, 8, 6); const rim = new THREE.DirectionalLight(tint, 3.4); rim.position.set(6, 2, -6); scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.25)); };

const HEROES = {
  // a rippling surface of dots: a function of two variables, drawn in 3D
  math(host) {
    const s = stage3d(host, { camPos: [0, 7, 13], autoRotate: 0.5, shift: 1, bloom: GLOW });
    const n = 90, size = 16, pos = new Float32Array(n * n * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: INK, size: 0.075, map: dotTexture(), transparent: true, alphaTest: 0.5 }));
    s.scene.add(pts);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 24, 96), new THREE.MeshBasicMaterial({ color: 0xffd15c }));
    ring.position.set(0, 3.2, 0); s.scene.add(ring);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    s.scene.add(ball);
    s.tick = (dt, t) => {
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i / (n - 1) - 0.5) * size, z = (j / (n - 1) - 0.5) * size, r = Math.hypot(x, z);
        const y = Math.sin(r * 1.1 - t * 1.6) * 0.7 * Math.exp(-r * 0.08);
        pos.set([x, y, z], (i * n + j) * 3);
      }
      geo.attributes.position.needsUpdate = true;
      const a = t * 1.1; ball.position.set(Math.cos(a) * 1.4, 3.2 + Math.sin(a) * 1.4, 0);
      ring.rotation.y = 0;
    };
    return s;
  },
  // balls thrown in different directions: every path is a parabola
  motion(host) {
    const s = stage3d(host, { camPos: [6, 5, 14], target: [3, 2, 0], autoRotate: 0.3, shift: 1, bloom: GLOW });
    studio(s.scene, 0xff9f45);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshBasicMaterial({ color: 0xff9f45, transparent: true, opacity: 0.02 }));
    floor.rotation.x = -Math.PI / 2; floor.position.x = 3; s.scene.add(floor);
    const balls = [], g = 9.8, trailN = 60;
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 16), new THREE.MeshStandardMaterial({ color: k % 2 ? 0xf5f5f7 : 0xff8a1f, roughness: 0.28 }));
      const tp = new Float32Array(trailN * 3); const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3));
      const tr = new THREE.Points(tg, new THREE.PointsMaterial({ color: k % 2 ? 0xf5f5f7 : 0xff9f45, size: 0.07, map: dotTexture(), transparent: true, alphaTest: 0.5 }));
      s.scene.add(m, tr);
      balls.push({ m, tp, tg, az: k / 6 * Math.PI * 2 * 0.5 - 0.6, el: 0.6 + (k % 3) * 0.25, v: 9 + (k % 2) * 2, phase: k * 0.55 });
    }
    s.tick = (dt, t) => balls.forEach(b => {
      const T = 2 * b.v * Math.sin(b.el) / g; const tt = (t + b.phase) % (T + 0.6);
      const at = u => { const h = b.v * Math.cos(b.el) * u; return [Math.cos(b.az) * h, Math.max(0, b.v * Math.sin(b.el) * u - 0.5 * g * u * u) + 0.28, Math.sin(b.az) * h]; };
      const p = at(Math.min(tt, T)); b.m.position.set(...p);
      for (let i = 0; i < trailN; i++) { const q = at(Math.min(tt, T) * i / (trailN - 1)); b.tp.set(q, i * 3); }
      b.tg.attributes.position.needsUpdate = true;
    });
    return s;
  },
  // a heavy ball dents a sheet; a marble rolls round the dent
  gravity(host) {
    const s = stage3d(host, { camPos: [0, 7, 12], autoRotate: 0.4, shift: 1, bloom: GLOW });
    studio(s.scene, 0x9d97ff);
    const N = 48, L = 18, depth = r => -3.2 / Math.sqrt(r * r * 0.35 + 1);
    const verts = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
      const a = (i / N - 0.5) * L, b1 = (j / N - 0.5) * L, b2 = ((j + 1) / N - 0.5) * L;
      verts.push(a, depth(Math.hypot(a, b1)), b1, a, depth(Math.hypot(a, b2)), b2);
      verts.push(b1, depth(Math.hypot(b1, a)), a, b2, depth(Math.hypot(b2, a)), a);
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    s.scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x9d97ff, transparent: true, opacity: 0.5 })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32), new THREE.MeshStandardMaterial({ color: 0x6a62ff, roughness: 0.3, metalness: 0.2 }));
    sun.position.y = depth(0) + 1.0; s.scene.add(sun);
    const marble = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
    s.scene.add(marble);
    s.tick = (dt, t) => { const a = t * 0.9, r = 4.2 + Math.sin(t * 0.9) * 0.9; marble.position.set(Math.cos(a) * r, depth(r) + 0.32, Math.sin(a) * r); };
    return s;
  },
  // light: an electric wave and a magnetic wave, at right angles, travelling together
  light(host) {
    const s = stage3d(host, { camPos: [5, 4, 11], target: [1, 0, 0], autoRotate: 0.35, shift: 1, bloom: GLOW });
    const N = 56, len = 16, lam = 5.5;
    const eArrows = [], bArrows = [];
    const eMat = new THREE.MeshBasicMaterial({ color: 0x6fd6ff }), bMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const stick = new THREE.CylinderGeometry(0.025, 0.025, 1, 6); stick.translate(0, 0.5, 0);
    for (let i = 0; i < N; i++) {
      const e = new THREE.Mesh(stick, eMat), b = new THREE.Mesh(stick, bMat);
      const x = (i / (N - 1) - 0.5) * len; e.position.x = x; b.position.x = x; b.rotation.x = Math.PI / 2;
      s.scene.add(e, b); eArrows.push(e); bArrows.push(b);
    }
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, len + 2, 8), eMat); axis.rotation.z = Math.PI / 2; s.scene.add(axis);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 16), eMat); cone.rotation.z = -Math.PI / 2; cone.position.x = len / 2 + 1.2; s.scene.add(cone);
    s.tick = (dt, t) => {
      for (let i = 0; i < N; i++) {
        const x = eArrows[i].position.x, v = Math.sin((x / lam - t * 0.45) * Math.PI * 2) * 2.4;
        const sc = Math.abs(v) < 0.02 ? 0.02 : v;
        eArrows[i].scale.y = sc; bArrows[i].scale.y = sc * 0.8;
      }
    };
    return s;
  },
  // an electron cloud: where an electron is likely to be found around a nucleus
  quantum(host) {
    const s = stage3d(host, { camPos: [0, 3, 12], autoRotate: 0.6, shift: 1, bloom: GLOW });
    const pts = sampleOrbital('3dz2', 14000, 1.0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x4fdc86, size: 0.045, map: dotTexture(), transparent: true, alphaTest: 0.5 }));
    s.scene.add(cloud);
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.scene.add(nuc);
    s.tick = (dt, t) => { cloud.rotation.z = Math.sin(t * 0.3) * 0.25; };
    return s;
  },
  // a ringed world in the dark
  space(host) {
    const s = stage3d(host, { camPos: [0, 1.6, 9], autoRotate: 0.25, shift: 1 });
    s.scene.add(starfield(5000, 300, 5));
    s.scene.add(new THREE.AmbientLight(0xffffff, 0.12)); const sun = new THREE.DirectionalLight(0xffffff, 3); sun.position.set(-6, 2, 3); s.scene.add(sun);
    const g = new THREE.Group(); g.rotation.z = 0.3; s.scene.add(g);
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1.8, 96, 64), new THREE.MeshStandardMaterial({ map: planetTexture('saturn'), roughness: 1 }));
    const ring = ringMesh(2.3, 4.1); g.add(planet, ring);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 16), new THREE.MeshStandardMaterial({ map: planetTexture('moon') })); s.scene.add(moon);
    s.tick = (dt, t) => { planet.rotation.y += dt * 0.15; const a = t * 0.25; moon.position.set(Math.cos(a) * 6, 0.6 + Math.sin(a) * 1.2, Math.sin(a) * 6); };
    return s;
  },
};

/* Monte-Carlo sample of hydrogen orbitals (shapes only, arbitrary units) */
export function sampleOrbital(kind, n, scale = 1, seed = 9) {
  let sd = seed; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const out = new Float32Array(n * 3); let k = 0;
  const dens = {
    '1s': (x, y, z) => { const R = Math.hypot(x, y, z); return Math.exp(-2 * R); },
    '2s': (x, y, z) => { const R = Math.hypot(x, y, z); const f = (2 - R) * Math.exp(-R / 2); return f * f; },
    '2p': (x, y, z) => { const R = Math.hypot(x, y, z); const f = z * Math.exp(-R / 2); return f * f; },
    '3dz2': (x, y, z) => { const R = Math.hypot(x, y, z); const f = (3 * z * z - R * R) * Math.exp(-R / 3); return f * f; },
    '3dxy': (x, y, z) => { const R = Math.hypot(x, y, z); const f = x * y * Math.exp(-R / 3); return f * f; },
  }[kind];
  const ext = { '1s': 4, '2s': 12, '2p': 12, '3dz2': 20, '3dxy': 20 }[kind];
  let max = 0; for (let i = 0; i < 20000; i++) max = Math.max(max, dens((r() * 2 - 1) * ext, (r() * 2 - 1) * ext, (r() * 2 - 1) * ext));
  max *= 1.3;
  const s = 5 * scale / ext;
  while (k < n) {
    const x = (r() * 2 - 1) * ext, y = (r() * 2 - 1) * ext, z = (r() * 2 - 1) * ext;
    if (r() * max < dens(x, y, z)) { out[k * 3] = x * s; out[k * 3 + 1] = z * s; out[k * 3 + 2] = y * s; k++; }
  }
  return out;
}

export function initHero(kind) {
  const host = document.getElementById('heroGl'); if (!host) return null;
  try { return HEROES[kind](host); } catch (e) { console.warn('3D hero unavailable', e); return null; }
}
