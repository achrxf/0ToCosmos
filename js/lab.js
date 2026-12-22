// The gravity lab: an N-body sandbox on a sheet that bends under every mass. Units: G = 1.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { reduceMotion, rng, paintRange } from './site.js';
import { bloom } from './gl.js';
import { planetMaterial, glowTexture, skyDome, imageTexture } from './planets.js';
import { award } from './passport.js';

const $ = id => document.getElementById(id), host = $('labGl'), phone = innerWidth < 760;
const MAX = 90, MAXD = phone ? 1500 : 3600, TR = phone ? 160 : 320, EDGE = 95, SOFT = 0.12;
const KIND = { // mass, drawn radius
  moon: { m: 0.02, r: 0.42, n: 'moon' }, planet: { m: 0.6, r: 0.85, n: 'planet' }, giant: { m: 14, r: 1.6, n: 'giant planet' },
  star: { m: 400, r: 2.3, n: 'star' }, hole: { m: 1800, r: 1.7, n: 'black hole' }, rock: { m: 0.15, r: 0.42, n: 'rock' },
};
const SKIN = ['earth', 'mars', 'venus', 'mercury', 'neptune', 'uranus'], TRAIL = { earth: '#7fb6ff', mars: '#ff8a6b', venus: '#e8cf9a', mercury: '#c9b8a8', neptune: '#7d9cff', uranus: '#9ae6f0', jupiter: '#ffcf9a', saturn: '#f0dc90', moon: '#cfccc5', star: '#ffd479', hole: '#ff8a6b' };

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.appendChild(renderer.domElement);
const cv = renderer.domElement, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.1, 3000);
scene.add(skyDome(1400, 0.32), new THREE.AmbientLight(0xffffff, 0.75));
const lamp = new THREE.PointLight(0xfff2dc, 4, 0, 0); lamp.position.set(0, 6, 0); scene.add(lamp);
camera.position.set(0, phone ? 78 : 44, phone ? 66 : 50);
const ctl = new OrbitControls(camera, cv); ctl.enableDamping = true; ctl.enablePan = false; ctl.minDistance = 14; ctl.maxDistance = 190; ctl.maxPolarAngle = 1.5; ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
const fx = bloom(renderer, scene, camera, { strength: 0.55, radius: 0.5, threshold: 0.72 });

/* the sheet: a grid whose height is the gravitational potential, worked out on the graphics card */
const well = Array.from({ length: 12 }, () => new THREE.Vector4());
const DEPTH = `uniform vec4 uW[12]; float depth(vec2 p){ float d = 0.0; for (int i = 0; i < 12; i++) { float m = uW[i].z; if (m > 0.0) d += pow(m, 0.62) * uW[i].w / sqrt(dot(p - uW[i].xy, p - uW[i].xy) + 5.0 + uW[i].w * 2.0); } return -30.0 * d / (d + 30.0); }`;
const sheetMat = new THREE.ShaderMaterial({
  uniforms: { uW: { value: well }, uA: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `${DEPTH} varying vec2 vP; varying float vD; void main(){ vP = position.xz; vD = depth(vP); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, vD, position.z, 1.0); }`,
  fragmentShader: `uniform float uA; varying vec2 vP; varying float vD;
    float grid(vec2 p, float s){ vec2 q = p / s, f = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(f.x, f.y), 1.0); }
    void main(){ float g = grid(vP, 2.5) * 0.5 + grid(vP, 12.5) * 0.5; float fade = 1.0 - smoothstep(45.0, 92.0, length(vP)); float k = clamp(-vD / 16.0, 0.0, 1.0);
      vec3 c = mix(vec3(0.44, 0.52, 0.95), vec3(1.0, 0.55, 0.42), k); gl_FragColor = vec4(c, (g * (0.2 + k * 0.6) + k * 0.12) * fade * uA); }`,
});
const sg = new THREE.PlaneGeometry(190, 190, phone ? 130 : 220, phone ? 130 : 220); sg.rotateX(-Math.PI / 2);
const sheet = new THREE.Mesh(sg, sheetMat); sheet.frustumCulled = false; scene.add(sheet);
const wellAt = (x, z) => { if (!opt.sheet) return 0; let d = 0; for (const w of well) if (w.z > 0) d += Math.pow(w.z, 0.62) * w.w / Math.sqrt((x - w.x) ** 2 + (z - w.y) ** 2 + 5 + w.w * 2); return -30 * d / (d + 30); };

/* ---------- bodies ---------- */
let bodies = [], dust = null, thrown = [], uid = 1, playing = true, speed = 1, tool = 'planet', preset = 'system', time = 0;
const opt = { sheet: true, trail: true }, got = {};
const sph = new THREE.SphereGeometry(1, 48, 32), glow = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
const discTex = imageTexture('accretion-disc.jpg');
function look(b) {
  const g = new THREE.Group(); let mesh;
  if (b.k === 'hole') {
    mesh = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: 0x000000 }));
    const disc = new THREE.Mesh(new THREE.RingGeometry(1.25, 3.6, 96), new THREE.MeshBasicMaterial({ map: discTex, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })); disc.rotation.x = -Math.PI / 2 + 0.12; g.add(disc); b.disc = disc;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.03, 1.14, 96), new THREE.MeshBasicMaterial({ color: 0xffe2c0, side: THREE.DoubleSide })); g.add(ring); b.face = ring;
  } else if (b.k === 'star') {
    mesh = new THREE.Mesh(sph, planetMaterial('sun')); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffb45a, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(6.5); g.add(s);
  } else mesh = new THREE.Mesh(sph, planetMaterial(b.skin));
  g.add(mesh); b.ball = mesh;
  const n = TR, tg = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  b.line = new THREE.Points(tg, new THREE.PointsMaterial({ size: phone ? 1.1 : 0.8, map: glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); b.line.frustumCulled = false; b.path = []; b.tc = new THREE.Color(TRAIL[b.k === 'star' || b.k === 'hole' ? b.k : b.skin]);
  scene.add(g, b.line); b.g = g;
}
function add(k, x, z, vx, vz, o = {}) {
  if (bodies.length >= MAX) return null; const K = KIND[k];
  const b = { id: uid++, k, x, z, vx, vz, m: o.m || K.m, skin: o.skin || (k === 'giant' ? (uid % 2 ? 'jupiter' : 'saturn') : k === 'moon' || k === 'rock' ? 'moon' : SKIN[uid % SKIN.length]), mine: !!o.mine, turn: {}, ax: 0, az: 0 };
  b.r = o.r || K.r * Math.cbrt(b.m / K.m); look(b); bodies.push(b); return b;
}
function drop(b) { scene.remove(b.g, b.line); b.line.geometry.dispose(); b.line.material.dispose(); bodies = bodies.filter(x => x !== b); }
function clear() { bodies.slice().forEach(drop); if (dust) { scene.remove(dust.pts); dust.pts.geometry.dispose(); dust = null; } flashes.forEach(f => scene.remove(f.s)); flashes.length = 0; thrown = []; time = 0; }
function setDust(list, col) { // light particles: they feel gravity but do not pull
  const n = list.length, p = new Float32Array(n * 3), c = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const t = new THREE.Color(); list.forEach((d, i) => { t.set(col(d, i)); c.set([t.r, t.g, t.b], i * 3); });
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: phone ? 1.8 : 1.5, vertexColors: true, transparent: true, opacity: 1, map: glow, blending: THREE.AdditiveBlending, depthWrite: false })); pts.frustumCulled = false; scene.add(pts); dust = { list, pts };
}

/* ---------- starting points ---------- */
const orb = (M, r) => Math.sqrt(M / r);
const PRE = {
  empty() {}, system() { add('star', 0, 0, 0, 0); [[9, 'mercury', 0.3], [14, 'venus', 0.55], [20, 'earth', 0.6], [27, 'mars', 0.4]].forEach(([r, skin, m], i) => { const a = i * 2.1 + 0.5, v = orb(400, r); add('planet', Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a) * v, Math.cos(a) * v, { skin, m }); }); const v = orb(400, 40); add('giant', -40, 0, 0, -v, { skin: 'jupiter', m: 6 }); },
  binary() { const v = Math.sqrt(400 / (4 * 6.5)); add('star', -6.5, 0, 0, -v); add('star', 6.5, 0, 0, v); [24, 34, 44].forEach((r, i) => { const a = i * 2 + 1, w = orb(800, r) * 1.01; add(i === 2 ? 'giant' : 'planet', Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a) * w, Math.cos(a) * w, i === 2 ? { m: 3 } : {}); }); },
  eight() { const L = 17, M = 400, V = Math.sqrt(M / L), p = [0.97000436, -0.24308753], q = [0.466203685, 0.43236573]; add('star', p[0] * L, p[1] * L, q[0] * V, q[1] * V); add('star', -p[0] * L, -p[1] * L, q[0] * V, q[1] * V); add('star', 0, 0, -2 * q[0] * V, -2 * q[1] * V); },
  build() { add('star', 0, 0, 0, 0); const r = rng(Math.floor(Math.random() * 1e6) + 1); for (let i = 0; i < 64; i++) { const d = 9 + Math.sqrt(r()) * 32, a = r() * 6.283, v = orb(400, d) * (1 + (r() - 0.5) * 0.06); add('rock', Math.cos(a) * d, Math.sin(a) * d, -Math.sin(a) * v, Math.cos(a) * v, { m: 0.12 + r() * 0.5, skin: ['moon', 'mercury', 'mars', 'venus'][i % 4] }); } },
  rings() { add('giant', 0, 0, 0, 0, { m: 160, r: 4, skin: 'saturn' }); const r = rng(5), L = []; for (let i = 0; i < MAXD; i++) { const d = 6 + r() * 9.5, a = r() * 6.283, v = orb(160, d); L.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, vx: -Math.sin(a) * v, vz: Math.cos(a) * v, d }); } setDust(L, d => d.d > 10.6 && d.d < 11.4 ? '#4b4333' : ['#f0dc90', '#d9c49a', '#fff3cf'][Math.floor(d.d * 3) % 3]); add('moon', 21, 0, 0, orb(160, 21), { m: 0.6, r: 0.6 }); },
  hole() { add('hole', 0, 0, 0, 0); const v = orb(1800, 36); add('star', 36, 0, 0, v * 0.3); add('star', -44, 6, 0, -v * 0.6); const r = rng(8), L = []; for (let i = 0; i < MAXD * 0.7; i++) { const d = 7 + Math.pow(r(), 0.8) * 26, a = r() * 6.283, w = orb(1800, d); L.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, vx: -Math.sin(a) * w, vz: Math.cos(a) * w, d }); } setDust(L, d => d.d < 13 ? '#ffd9a8' : d.d < 22 ? '#ff9a5c' : '#c24a2a'); },
  crash() { const r = rng(12), L = []; [[-27, -10, 2, 0.5, 1], [27, 10, -2, -0.5, -1]].forEach(([x, z, vx, vz, s], g) => { add('hole', x, z, vx, vz, { m: 300, r: 0.9 }); for (let i = 0; i < MAXD / 2; i++) { const d = 2.6 + Math.pow(r(), 0.7) * 14, a = r() * 6.283, v = orb(300, d) * s; L.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, vx: vx - Math.sin(a) * v, vz: vz + Math.cos(a) * v, g }); } }); setDust(L, d => d.g ? '#ffb0cf' : '#9fc0ff'); },
  chaos() { const s = 7.5; add('star', 1 * s, 3 * s, 0, 0, { m: 300 }); add('star', -2 * s, -1 * s, 0, 0, { m: 400 }); add('star', 1 * s, -1 * s, 0, 0, { m: 500 }); },
};
const HINT = { system: 'A star with five planets. Throw in a second star and see how long it lasts.', empty: 'Empty space. Start with a star in the middle: just tap.', binary: 'Two suns circling each other, with planets around both. Worlds like this really exist.', eight: 'Three equal stars chasing each other along a figure of eight. Found in 1993; one small push ruins it.', build: '64 rocks around a young star. Watch them collide and grow into a few planets.', rings: 'Saturn-style rings. Throw a moon through them.', hole: 'Two stars on their way in. Black holes only swallow what comes close.', crash: 'Two galaxies on a collision course. Stars miss each other; gravity pulls out long tails.', chaos: 'Three stars let go from rest. Nobody can predict this for long: usually one gets thrown out.' };
function load(p) { clear(); preset = p; (PRE[p] || PRE.system)(); $('labPreset').value = p in PRE ? p : 'system'; say(HINT[p] || ''); acc(); }

/* ---------- gravity: leapfrog steps, close passes get smaller steps ---------- */
function acc() {
  for (const b of bodies) b.ax = b.az = 0;
  for (let i = 0; i < bodies.length; i++) { const a = bodies[i]; for (let j = i + 1; j < bodies.length; j++) { const b = bodies[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz + SOFT, f = 1 / (d2 * Math.sqrt(d2)); a.ax += dx * f * b.m; a.az += dz * f * b.m; b.ax -= dx * f * a.m; b.az -= dz * f * a.m; } }
}
function step(h) {
  for (const b of bodies) { b.vx += b.ax * h / 2; b.vz += b.az * h / 2; b.x += b.vx * h; b.z += b.vz * h; }
  acc(); for (const b of bodies) { b.vx += b.ax * h / 2; b.vz += b.az * h / 2; }
}
function stepDust(h) {
  const H = bodies.filter(b => b.m > 0.3), n = H.length; if (!n) return;
  for (const d of dust.list) { if (d.dead) continue; let ax = 0, az = 0; for (let i = 0; i < n; i++) { const b = H[i], dx = b.x - d.x, dz = b.z - d.z, r2 = dx * dx + dz * dz; if (r2 < b.r * b.r * 0.8) { d.dead = true; break; } const f = b.m / ((r2 + SOFT) * Math.sqrt(r2 + SOFT)); ax += dx * f; az += dz * f; } d.vx += ax * h; d.vz += az * h; d.x += d.vx * h; d.z += d.vz * h; }
}
function advance(dt) {
  let need = 0; for (const b of bodies) { const a = Math.hypot(b.ax, b.az); if (a > need) need = a; }
  const n = Math.max(2, Math.min(phone ? 16 : 36, Math.ceil(dt * Math.sqrt(need) * 5))), h = dt / n;
  for (let i = 0; i < n; i++) { step(h); merge(); if (opt.trail) for (const b of bodies) { const p = b.path[b.path.length - 1]; if (!p || Math.hypot(p[0] - b.x, p[1] - b.z) > 0.28) { b.path.push([b.x, b.z]); if (b.path.length > TR) b.path.shift(); } } } if (dust) { const m = 3; for (let i = 0; i < m; i++) stepDust(dt / m); } time += dt;
}
const flashes = [];
function flash(x, z, r, col) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.position.set(x, wellAt(x, z) + 1, z); scene.add(s); flashes.push({ s, r, t: 0 }); }
const RANK = { moon: 0, rock: 0, planet: 1, giant: 2, star: 3, hole: 4 };
function merge() {
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    let a = bodies[i], b = bodies[j]; const d = Math.hypot(a.x - b.x, a.z - b.z); const lim = a.k === 'hole' || b.k === 'hole' ? Math.max(a.r, b.r) + Math.min(a.r, b.r) * 0.5 : (a.r + b.r) * 0.72; if (d > lim) continue;
    if (RANK[b.k] > RANK[a.k] || (RANK[b.k] === RANK[a.k] && b.m > a.m)) [a, b] = [b, a];
    const M = a.m + b.m; a.x = (a.x * a.m + b.x * b.m) / M; a.z = (a.z * a.m + b.z * b.m) / M; a.vx = (a.vx * a.m + b.vx * b.m) / M; a.vz = (a.vz * a.m + b.vz * b.m) / M;
    a.r *= Math.cbrt(M / a.m); a.m = M; a.turn = {}; if (b.m > 0.05 || b.mine) flash(b.x, b.z, a.k === 'hole' ? 9 : 3 + b.r * 5, a.k === 'hole' ? 0xff9a6b : 0xffe2a8);
    if (b.k !== 'rock' || a.k === 'hole') say(a.k === 'hole' && b.k === 'hole' ? 'Two black holes became one.' : a.k === 'hole' ? `The black hole swallowed a ${KIND[b.k].n}.` : a.k === 'star' ? `A ${KIND[b.k].n} fell into a star.` : `Two worlds collided and became one.`);
    if (a.k === 'hole' && b.k === 'star') goal('lab-hole'); drop(b); acc(); j--; if (bodies[i] !== a) { i = -1; break; }
  }
}

/* ---------- challenges ---------- */
const GOALS = [['lab-orbit', 'Launch a planet that survives 3 full orbits'], ['lab-moon', 'Put a moon around a giant (1 full loop)'], ['lab-binary', 'Make 2 stars circle each other'], ['lab-eject', 'Fling something out of the grid'], ['lab-hole', 'Feed a star to a black hole']];
const done = (() => { try { return JSON.parse(localStorage.getItem('cfz-passport-v1')) || {}; } catch { return {}; } })();
const paintGoals = () => $('labGoals').innerHTML = GOALS.map(([id, t]) => `<li class="${done[id] ? 'yes' : ''}">${t}</li>`).join('');
function goal(id) { if (done[id]) return; done[id] = 1; award(id); paintGoals(); }
function watch() {
  for (const b of bodies.slice()) {
    if (Math.hypot(b.x, b.z) > EDGE * 1.5) { const s = Math.hypot(b.vx, b.vz); let M = 0; bodies.forEach(o => { if (o !== b) M += o.m; }); const free = s * s / 2 > M / Math.hypot(b.x, b.z); if (free || Math.hypot(b.x, b.z) > EDGE * 4) { say(`A ${KIND[b.k].n} was thrown out for good. It is now a wanderer between the stars.`); if (thrown.length) goal('lab-eject'); drop(b); acc(); continue; } }
    if (!bodies.some(x => x.mine)) continue;
    for (const o of bodies) { // count loops around heavier neighbours
      if (o === b || o.m < b.m * 0.999 || (!b.mine && !o.mine)) continue; const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx), T = b.turn[o.id] || (b.turn[o.id] = { a, sum: 0 });
      const v2 = (b.vx - o.vx) ** 2 + (b.vz - o.vz) ** 2; if (v2 / 2 > (o.m + b.m) / d) { T.sum = 0; T.a = a; continue; } // not bound
      let da = a - T.a; da -= Math.round(da / 6.28318) * 6.28318; T.a = a; T.sum += da; const loops = Math.abs(T.sum) / 6.28318, big = o.k === 'star' || o.k === 'hole', small = b.k === 'planet' || b.k === 'giant' || b.k === 'moon';
      if (big && small && b.mine && loops > 3) goal('lab-orbit'); if (!big && small && o.m > b.m * 1.5 && loops > 1.05) goal('lab-moon'); if (o.k === 'star' && b.k === 'star' && loops > 1) goal('lab-binary');
    }
  }
}
const say = t => { $('labSay').textContent = t; };

/* ---------- throwing ---------- */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v3 = new THREE.Vector3();
const spot = e => { const r = cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); return ray.ray.intersectPlane(plane, v3) && Math.hypot(v3.x, v3.z) < EDGE ? { x: v3.x, z: v3.z } : null; };
const PN = 260, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3));
const guide = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffffff, size: phone ? 2 : 1.5, map: glow, transparent: true, depthWrite: false, depthTest: false })); guide.frustumCulled = false; guide.visible = false; scene.add(guide);
const ghost = new THREE.Mesh(sph, new THREE.MeshBasicMaterial({ color: 0xb9c8ff, transparent: true, opacity: 0.85 })); ghost.visible = false; scene.add(ghost);
let aim = null; const POWER = 0.62;
function predict() { // where will it go? the new body as a light particle, everything else moving as it does now
  const B = bodies.map(b => ({ x: b.x, z: b.z, vx: b.vx, vz: b.vz, m: b.m, r: b.r })), p = { x: aim.x, z: aim.z, vx: aim.vx, vz: aim.vz }, a = pg.attributes.position.array; let n = 0; const h = 0.022, sub = 3;
  for (; n < PN; n++) {
    let hit = false; for (let s = 0; s < sub; s++) {
      if (B.length < 14) for (const b of B) { let ax = 0, az = 0; for (const o of B) if (o !== b) { const dx = o.x - b.x, dz = o.z - b.z, d2 = dx * dx + dz * dz + SOFT, f = o.m / (d2 * Math.sqrt(d2)); ax += dx * f; az += dz * f; } b.vx += ax * h; b.vz += az * h; }
      let ax = 0, az = 0; for (const b of B) { b.x += b.vx * h; b.z += b.vz * h; const dx = b.x - p.x, dz = b.z - p.z, d2 = dx * dx + dz * dz + SOFT, f = b.m / (d2 * Math.sqrt(d2)); if (d2 < b.r * b.r) hit = true; ax += dx * f; az += dz * f; } p.vx += ax * h; p.vz += az * h; p.x += p.vx * h; p.z += p.vz * h;
    } a.set([p.x, wellAt(p.x, p.z) + 0.6, p.z], n * 3); if (hit || Math.hypot(p.x, p.z) > EDGE * 1.4) { n++; break; }
  } pg.setDrawRange(0, n); pg.attributes.position.needsUpdate = true;
}
cv.addEventListener('pointerdown', e => { if (tool === 'look' || e.button !== 0 || !e.isPrimary) return; const p = spot(e); if (!p) return; cv.setPointerCapture(e.pointerId); aim = { ...p, vx: 0, vz: 0, id: e.pointerId }; ghost.visible = guide.visible = true; ghost.scale.setScalar(KIND[tool].r); predict(); });
cv.addEventListener('pointermove', e => { if (!aim || e.pointerId !== aim.id) return; const p = spot(e); if (!p) return; let dx = p.x - aim.x, dz = p.z - aim.z; const L = Math.hypot(dx, dz); if (L < 0.8) dx = dz = 0; const k = POWER * Math.min(1, 40 / (L || 1)); aim.vx = dx * k; aim.vz = dz * k; });
const cancel = () => { aim = null; ghost.visible = guide.visible = false; };
cv.addEventListener('pointerup', e => { if (!aim || e.pointerId !== aim.id) return; const a = aim; cancel(); const b = add(tool, a.x, a.z, a.vx, a.vz, { mine: true }); if (!b) { say('That is as many bodies as this lab can hold.'); return; } thrown.push(b.id); acc(); const sp = Math.hypot(a.vx, a.vz); say(sp < 0.3 ? `A ${KIND[tool].n}, let go from rest.` : `A ${KIND[tool].n}, on its way.`); share(); });
cv.addEventListener('pointercancel', cancel); cv.addEventListener('contextmenu', e => e.preventDefault());
function setTool(k) { tool = k; ctl.enableRotate = true; const lk = k === 'look'; ctl.mouseButtons = { LEFT: lk ? THREE.MOUSE.ROTATE : null, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }; ctl.touches = { ONE: lk ? THREE.TOUCH.ROTATE : null, TWO: THREE.TOUCH.DOLLY_ROTATE }; document.querySelectorAll('#labTools button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('labHint').textContent = lk ? 'Drag to turn the view. Scroll or pinch to zoom.' : k === 'star' || k === 'hole' ? `Tap to place a ${KIND[k].n}, or drag to throw it.` : matchMedia('(pointer: fine)').matches ? 'Drag on the grid and let go to throw. Right-drag turns the view.' : 'Drag on the grid and let go to throw. Two fingers turn the view.'; }
addEventListener('pointerdown', e => { if (aim && e.pointerId !== aim.id) cancel(); }, true); // a second finger means “turn the view”

/* ---------- controls ---------- */
$('labTools').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTool(b.dataset.k); });
$('labPreset').addEventListener('change', e => { load(e.target.value); share(); });
$('labReset').addEventListener('click', () => load(preset));
$('labUndo').addEventListener('click', () => { const id = thrown.pop(), b = bodies.find(x => x.id === id); if (b) { drop(b); acc(); say('Taken back.'); } });
$('labPlay').addEventListener('click', e => { playing = !playing; e.target.textContent = playing ? 'Pause' : 'Play'; e.target.setAttribute('aria-pressed', !playing); });
$('labSpeed').addEventListener('input', e => { speed = +e.target.value; paintRange(e.target); });
$('labSheet').addEventListener('click', e => { opt.sheet = !opt.sheet; e.target.setAttribute('aria-pressed', opt.sheet); });
$('labTrail').addEventListener('click', e => { opt.trail = !opt.trail; e.target.setAttribute('aria-pressed', opt.trail); bodies.forEach(b => { b.path = []; }); });
addEventListener('keydown', e => { if (e.target.matches('input, select, textarea, button, a')) return; if (e.code === 'Space') { e.preventDefault(); $('labPlay').click(); } });
/* a link that rebuilds what you made (up to 24 bodies, at their current places) */
const KS = ['moon', 'planet', 'giant', 'star', 'hole', 'rock'];
function share() { const u = new URL(location.href); u.search = ''; u.hash = ''; if (preset !== 'system') u.searchParams.set('p', preset); return u; }
$('labShare').addEventListener('click', async e => {
  const u = share(); u.searchParams.delete('p'); u.searchParams.set('b', bodies.slice(0, 24).map(b => [KS.indexOf(b.k), ...[b.x, b.z, b.vx, b.vz, b.m].map(v => +v.toFixed(2))].join('_')).join('~'));
  try { await navigator.clipboard.writeText(u.href); e.target.textContent = 'Copied'; } catch { prompt('Copy this link', u.href); } setTimeout(() => { e.target.textContent = 'Copy link'; }, 1600);
});
function fromLink() {
  const q = new URLSearchParams(location.search), b = q.get('b'); if (!b) { load(q.get('p') in PRE ? q.get('p') : 'system'); return; }
  load('empty'); b.split('~').slice(0, 24).forEach(s => { const [k, x, z, vx, vz, m] = s.split('_').map(Number); if ([x, z, vx, vz].every(Number.isFinite) && KS[k]) add(KS[k], x, z, vx, vz, m > 0 && m < 1e5 ? { m } : {}); }); acc(); say('Someone built this for you. Now change it.');
}

/* ---------- frame ---------- */
function resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); fx.setSize(w, h); camera.aspect = w / h; if (w > 900) camera.setViewOffset(w, h, 110, 10, w, h); else camera.setViewOffset(w, h, 0, h * 0.06, w, h); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(host);
let last = performance.now(), vis = true, tk = 0;
new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(host);
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.033, (now - last) / 1000); last = now; if (!vis || document.hidden) return;
  if (playing && !aim) { advance(dt * speed * 1.15); watch(); }
  // the 12 heaviest bodies bend the sheet
  const heavy = bodies.filter(b => b.m > 0.05).sort((a, b) => b.m - a.m); sheetMat.uniforms.uA.value += ((opt.sheet ? 1 : 0) - sheetMat.uniforms.uA.value) * 0.15; sheet.visible = sheetMat.uniforms.uA.value > 0.02;
  well.forEach((w, i) => { const b = heavy[i]; if (b) w.set(b.x, b.z, b.m, b.r); else w.set(0, 0, 0, 1); });
  let L = null; for (const b of bodies) {
    const y = wellAt(b.x, b.z) + b.r * 0.55; b.g.position.set(b.x, y, b.z); b.g.scale.setScalar(b.r); b.ball.rotation.y += dt * 0.5; if (b.disc) b.disc.rotation.z += dt * 1.4; if (b.face) b.face.quaternion.copy(camera.quaternion);
    if (b.k === 'star' && (!L || b.m > L.m)) L = b;
    const P = b.line.geometry.attributes.position, C = b.line.geometry.attributes.color, n = opt.trail ? b.path.length : 0; for (let i = 0; i < n; i++) { const q = b.path[i], f = (i / n) ** 1.8 * 0.6; P.array[i * 3] = q[0]; P.array[i * 3 + 1] = wellAt(q[0], q[1]) + 0.35; P.array[i * 3 + 2] = q[1]; C.array[i * 3] = b.tc.r * f; C.array[i * 3 + 1] = b.tc.g * f; C.array[i * 3 + 2] = b.tc.b * f; }
    b.line.geometry.setDrawRange(0, n); P.needsUpdate = C.needsUpdate = true;
  }
  if (L) lamp.position.set(L.x, L.g.position.y + 4, L.z); else lamp.position.set(-20, 40, 30);
  if (dust) { const a = dust.pts.geometry.attributes.position; dust.list.forEach((d, i) => { a.array[i * 3] = d.x; a.array[i * 3 + 1] = d.dead ? -9999 : wellAt(d.x, d.z) + 0.3; a.array[i * 3 + 2] = d.z; }); a.needsUpdate = true; }
  for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t += dt * 1.5; f.s.scale.setScalar(f.r * (0.5 + f.t * 2)); f.s.material.opacity = Math.max(0, 1 - f.t); if (f.t >= 1) { scene.remove(f.s); f.s.material.dispose(); flashes.splice(i, 1); } }
  if (aim) { ghost.position.set(aim.x, wellAt(aim.x, aim.z) + KIND[tool].r * 0.6, aim.z); if (tk++ % 2 === 0) predict(); }
  ctl.update(); fx.render();
}
paintGoals(); setTool('planet'); resize(); fromLink(); paintRange($('labSpeed')); requestAnimationFrame(frame);
window.__lab = { fast: s => { for (let i = 0; i < s * 40; i++) { advance(0.025); watch(); } }, bodies: () => bodies, add, load, acc, stats: () => bodies.map(b => [b.k, +b.x.toFixed(1), +b.z.toFixed(1), +b.m.toFixed(1)]) };
