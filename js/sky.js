// THE NIGHT SKY — a 3D planetarium of 5,044 real stars (every star the eye can see), with names,
// constellations, the Milky Way, the sky from any city at any hour, and a mode that lets you
// leave Earth and fly between the stars at their real distances.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STARS, NAMES, CONS, LINES } from './sky-data.js';
import { INFO } from './sky-stars.js';
import { bloom, bvToTemp, tempToRGB } from './gl.js';
import { reduceMotion } from './site.js';
import { sun as sunPos, moon as moonPos, planet as planetPos } from './ephem.js';
import { planetMaterial, glowTexture } from './planets.js';

const D2R = Math.PI / 180, R = 1000;
const host = document.getElementById('skyGl'), labelsEl = document.getElementById('skyLabels');
const $ = id => document.getElementById(id);
const YEAR = new Date().getFullYear();

/* ---------------- renderer, scene, camera ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000);
host.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 60000);
camera.rotation.order = 'YXZ';
const sky = new THREE.Group(); scene.add(sky);            // everything fixed to the stars
const fx = bloom(renderer, scene, camera, { strength: 0.85, radius: 0.5, threshold: 0.35 });

/* ---------------- star data ---------------- */
const N = STARS.length;
const dir = new Float32Array(N * 3), p3 = new Float32Array(N * 3), col = new Float32Array(N * 3), mag = new Float32Array(N), absM = new Float32Array(N), phase = new Float32Array(N);
const hipIndex = new Map(), distLy = new Float32Array(N);
const unit = (ra, dec) => { const r = ra * D2R, d = dec * D2R; return [Math.cos(d) * Math.cos(r), Math.sin(d), -Math.cos(d) * Math.sin(r)]; };
// estimated absolute magnitude from colour, for stars without a listed distance (naked-eye red stars are mostly giants)
const guessM = bv => bv < -0.1 ? -2.5 : bv < 0.1 ? 0.3 : bv < 0.3 ? 1.8 : bv < 0.5 ? 2.8 : bv < 0.7 ? 4 : bv < 1.0 ? 0.6 : -0.4;
STARS.forEach(([ra, dec, m, bv, hip], i) => {
  const u = unit(ra, dec); dir.set(u, i * 3);
  const info = INFO[hip];
  let d = info ? info[0] : Math.min(3000, Math.max(40, 3.2616 * Math.pow(10, (m - guessM(bv) + 5) / 5)));
  distLy[i] = d; p3.set([u[0] * d, u[1] * d, u[2] * d], i * 3);
  absM[i] = m - 5 * Math.log10(d / 3.2616 / 10);
  mag[i] = m; phase[i] = Math.random() * 6.283;
  const c = tempToRGB(bvToTemp(bv)); const s = 0.72; // keep colours true but gentle
  col.set([1 - s + s * c[0], 1 - s + s * c[1], 1 - s + s * c[2]], i * 3);
  hipIndex.set(hip, i);
});

const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(dir.map(v => v * R), 3));
starGeo.setAttribute('p3', new THREE.BufferAttribute(p3, 3));
starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
starGeo.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
starGeo.setAttribute('absM', new THREE.BufferAttribute(absM, 1));
starGeo.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
const starMat = new THREE.ShaderMaterial({
  uniforms: { uFly: { value: 0 }, uZoom: { value: 1 }, uTime: { value: 0 }, uTwinkle: { value: 1 }, uPx: { value: Math.min(devicePixelRatio, 2) }, uLimit: { value: 6.5 } },
  vertexShader: `
    attribute vec3 p3; attribute float mag; attribute float absM; attribute float phase;
    uniform float uFly, uZoom, uTime, uTwinkle, uPx, uLimit;
    varying vec3 vC; varying float vA;
    void main(){
      vec3 pos = mix(position, p3, uFly);
      vec4 wp = modelMatrix * vec4(pos, 1.0);
      float dPc = max(length(wp.xyz - cameraPosition) / 3.2616, 0.02);
      float m = mix(mag, absM + 5.0 * log(dPc / 10.0) / log(10.0), uFly);
      float tw = 1.0 + uTwinkle * 0.18 * sin(uTime * (2.0 + fract(phase) * 3.0) + phase * 7.0);
      float b = pow(10.0, 0.4 * (6.0 - m) * 0.42);
      float size = clamp(1.7 * b * uZoom, 1.6, 54.0) * tw;
      vA = clamp((uLimit - m) / 1.8, 0.0, 1.0);
      vC = color;
      gl_PointSize = size * uPx;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: `
    varying vec3 vC; varying float vA;
    void main(){
      vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0;
      float core = exp(-r * r * 10.0);
      float halo = exp(-r * 5.0) * 0.5;
      float a = (core + halo) * vA;
      if (a < 0.003) discard;
      gl_FragColor = vec4(mix(vC, vec3(1.0), core * 0.6) * a, a);
    }`,
  vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const starPoints = new THREE.Points(starGeo, starMat); starPoints.frustumCulled = false; sky.add(starPoints);

/* the Sun, only visible once you leave Earth */
const sunGeo = new THREE.BufferGeometry();
sunGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
sunGeo.setAttribute('p3', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
sunGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 0.93, 0.8]), 3));
sunGeo.setAttribute('mag', new THREE.BufferAttribute(new Float32Array([40]), 1));
sunGeo.setAttribute('absM', new THREE.BufferAttribute(new Float32Array([4.83]), 1));
sunGeo.setAttribute('phase', new THREE.BufferAttribute(new Float32Array([0]), 1));
const sunPoint = new THREE.Points(sunGeo, starMat); sunPoint.frustumCulled = false; sky.add(sunPoint);

/* ---------------- constellation lines ---------------- */
const conKeys = Object.keys(LINES), conIdx = {};
conKeys.forEach((k, i) => conIdx[k] = i);
const lp = [], lp3 = [], lc = [], lk = [];
conKeys.forEach((k, ci) => LINES[k].forEach(seg => {
  for (let j = 0; j < seg.length - 1; j++) for (const v of [seg[j], seg[j + 1]]) {
    const u = unit(v[0], v[1]); lp.push(u[0] * R * 0.999, u[1] * R * 0.999, u[2] * R * 0.999);
    const si = hipIndex.get(v[2]); const d = si !== undefined ? distLy[si] : 300;
    lp3.push(u[0] * d, u[1] * d, u[2] * d); lc.push(ci); lk.push(INFO[v[2]] ? 1 : 0);
  }
}));
const lineGeo = new THREE.BufferGeometry();
lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
lineGeo.setAttribute('p3', new THREE.Float32BufferAttribute(lp3, 3));
lineGeo.setAttribute('con', new THREE.Float32BufferAttribute(lc, 1));
lineGeo.setAttribute('known', new THREE.Float32BufferAttribute(lk, 1));
const lineMat = new THREE.ShaderMaterial({
  uniforms: { uFly: { value: 0 }, uHi: { value: new THREE.Vector4(-1, -1, -1, -1) }, uAlpha: { value: 1 }, uOnlyHi: { value: 0 } },
  vertexShader: `attribute vec3 p3; attribute float con; attribute float known; uniform float uFly; uniform vec4 uHi; varying float vH; varying float vK;
    void main(){ vK = known; vH = (abs(con-uHi.x)<0.5||abs(con-uHi.y)<0.5||abs(con-uHi.z)<0.5||abs(con-uHi.w)<0.5) ? 1.0 : 0.0;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(position, p3, uFly), 1.0); }`,
  fragmentShader: `varying float vH; varying float vK; uniform float uAlpha, uOnlyHi; void main(){ if (uOnlyHi > 0.5 && (vH < 0.5 || vK < 0.999)) discard; vec3 c = mix(vec3(0.45,0.55,0.95), vec3(1.0,0.69,0.81), vH); gl_FragColor = vec4(c * uAlpha * (0.32 + vH * 0.55), 1.0); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const lines = new THREE.LineSegments(lineGeo, lineMat); lines.frustumCulled = false; sky.add(lines);

/* ---------------- the Milky Way ---------------- */
const mwTex = new THREE.TextureLoader().load('img/milkyway.jpg');
const mw = new THREE.Mesh(new THREE.SphereGeometry(1500, 96, 48), new THREE.ShaderMaterial({
  uniforms: { uTex: { value: mwTex }, uAmt: { value: 1 } },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D uTex; uniform float uAmt; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){ vec3 d = normalize(vP); float ra = atan(-d.z, d.x); float u = fract(ra / 6.2831853); float v = 0.5 + asin(d.y) / 3.1415926;
      float t = texture2D(uTex, vec2(u, v)).r;
      float cl = n(d * 9.0) * 0.55 + n(d * 23.0) * 0.3 + n(d * 60.0) * 0.15;
      float lum = t * (0.35 + 0.9 * cl) * uAmt;
      vec3 c = mix(vec3(0.30, 0.36, 0.62), vec3(0.95, 0.82, 0.70), smoothstep(0.35, 0.95, t));
      gl_FragColor = vec4(c * lum * lum * 0.34, 1.0); }`,
  side: THREE.BackSide, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
}));
sky.add(mw);

/* ---------------- ground and horizon (city mode) ---------------- */
const ground = new THREE.Group(); scene.add(ground);
const groundMesh = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32, 0, Math.PI * 2, Math.PI / 2 + 0.002, Math.PI / 2), new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vP; void main(){ float y = normalize(vP).y; vec3 c = mix(vec3(0.016,0.02,0.028), vec3(0.003,0.004,0.006), smoothstep(-0.01,-0.3,y)); gl_FragColor = vec4(c,1.0); }`,
  side: THREE.BackSide,
}));
const glowMesh = new THREE.Mesh(new THREE.SphereGeometry(880, 64, 16, 0, Math.PI * 2, Math.PI / 2 - 0.35, 0.35), new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vP; void main(){ float y = normalize(vP).y; float g = exp(-y * 14.0); gl_FragColor = vec4(vec3(0.10,0.14,0.26) * g * 0.35, 1.0); }`,
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}));
ground.add(groundMesh, glowMesh);

/* ---------------- state ---------------- */
const state = {
  mode: 'city', yaw: 0, pitch: 28 * D2R, fov: 75, tYaw: 0, tPitch: 28 * D2R, tFov: 75,
  fly: 0, tFly: 0, lines: true, names: true, milky: true, sel: -1, hover: -1, hiCons: [],
  timeOffset: 0, playing: false, city: null, interacted: false,
};
const CITIES = [
  ['Casablanca', 33.57, -7.59, 'Africa/Casablanca'], ['London', 51.51, -0.13, 'Europe/London'], ['Oslo', 59.91, 10.75, 'Europe/Oslo'], ['Paris', 48.86, 2.35, 'Europe/Paris'],
  ['Madrid', 40.42, -3.70, 'Europe/Madrid'], ['Berlin', 52.52, 13.40, 'Europe/Berlin'], ['Cairo', 30.04, 31.24, 'Africa/Cairo'], ['Dubai', 25.20, 55.27, 'Asia/Dubai'],
  ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'],
  ['Cape Town', -33.92, 18.42, 'Africa/Johannesburg'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi'], ['Rio de Janeiro', -22.91, -43.17, 'America/Sao_Paulo'], ['New York', 40.71, -74.01, 'America/New_York'],
  ['Los Angeles', 34.05, -118.24, 'America/Los_Angeles'], ['Mexico City', 19.43, -99.13, 'America/Mexico_City'], ['Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'], ['North Pole', 90, 0, 'UTC'], ['Equator (Quito)', -0.18, -78.47, 'America/Guayaquil'],
];
const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
const real = CITIES.filter(c => c[3] !== 'UTC');
state.city = real.find(c => c[3] === tz) || real.find(c => tz && c[3].split('/')[0] === tz.split('/')[0] && tz.includes('/')) || CITIES[1];
const citySel = $('skyCity');
citySel.innerHTML = CITIES.map((c, i) => `<option value="${i}" ${c === state.city ? 'selected' : ''}>${c[0]}</option>`).join('');

// start at tonight 22:00 in that city if it is daytime there now
function cityHour(date) { try { return +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: state.city[3] }).format(date); } catch { return date.getUTCHours(); } }
{ const h = cityHour(new Date()); if (h >= 6 && h < 19) state.timeOffset = ((22 - h + 24) % 24) * 3600e3; }

/* ---------------- sky orientation for a place and time ---------------- */
function lstDeg(date, lon) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const g = 280.46061837 + 360.98564736629 * (jd - 2451545.0);
  return ((g + lon) % 360 + 360) % 360;
}
function orientSky() {
  if (state.mode === 'city') {
    const date = new Date(Date.now() + state.timeOffset);
    const lst = lstDeg(date, state.city[2]) * D2R, lat = state.city[1] * D2R;
    sky.rotation.set(Math.PI / 2 - lat, Math.PI / 2 - lst, 0, 'XYZ');
  } else sky.rotation.set(0, 0, 0);
  sky.updateMatrixWorld(true);
}
function timeLabel() {
  const date = new Date(Date.now() + state.timeOffset);
  try { return new Intl.DateTimeFormat('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: state.city[3] }).format(date); } catch { return date.toUTCString().slice(0, 22); }
}

/* ---------------- camera control ---------------- */
let orbit = null;
function lookAtDir(v, fov) { // v: world direction
  state.tYaw = Math.atan2(-v.x, -v.z); state.tPitch = Math.asin(Math.max(-1, Math.min(1, v.y)));
  // take the short way round
  while (state.tYaw - state.yaw > Math.PI) state.tYaw -= Math.PI * 2;
  while (state.tYaw - state.yaw < -Math.PI) state.tYaw += Math.PI * 2;
  if (fov) state.tFov = fov;
}
const worldDirOfStar = i => new THREE.Vector3(dir[i * 3], dir[i * 3 + 1], dir[i * 3 + 2]).applyMatrix4(new THREE.Matrix4().extractRotation(sky.matrixWorld));
const worldDirOfRaDec = (ra, dec) => new THREE.Vector3(...unit(ra, dec)).applyMatrix4(new THREE.Matrix4().extractRotation(sky.matrixWorld));

let drag = null, lastHover = 0; const pointers = new Map();
const cv = renderer.domElement; cv.style.touchAction = 'none'; cv.style.cursor = 'grab';
cv.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, yaw: state.tYaw, pitch: state.tPitch, moved: false, fov: state.tFov, pinch: pointers.size === 2 ? pinchDist() : 0 };
  cv.style.cursor = 'grabbing'; firstTouch();
});
function pinchDist() { const p = [...pointers.values()]; return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); }
cv.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag && state.fly < 0.5) {
    if (pointers.size === 2 && drag.pinch) { state.tFov = clamp(drag.fov * drag.pinch / pinchDist(), 12, 100); drag.moved = true; return; }
    const k = state.fov / 70 * 0.0042;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    state.tYaw = drag.yaw + dx * k; state.tPitch = clamp(drag.pitch + dy * k, state.mode === 'city' ? -0.2 : -1.55, 1.55);
  } else if (!drag) { const t = performance.now(); if (t - lastHover > 60) { lastHover = t; hoverAt(e.clientX, e.clientY); } }
  else if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) drag.moved = true;
});
cv.addEventListener('pointerup', e => {
  pointers.delete(e.pointerId);
  if (drag && !drag.moved && pointers.size === 0) pickAt(e.clientX, e.clientY);
  if (pointers.size === 0) { drag = null; cv.style.cursor = 'grab'; }
});
cv.addEventListener('wheel', e => { if (state.fly > 0.5) return; e.preventDefault(); state.tFov = clamp(state.tFov * Math.exp(e.deltaY * 0.0012), 12, 100); firstTouch(); }, { passive: false });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function firstTouch() { if (!state.interacted) { state.interacted = true; document.querySelector('.sky').classList.add('touched'); } }


/* ---------------- the Sun, Moon and planets, where they really are tonight ---------------- */
const BR = 960; // between the ground (900) and the stars (1000)
// the Moon reflects sunlight almost evenly right up to its shadow line (Lommel–Seeliger law), unlike a matte ball
const moonMat = new THREE.ShaderMaterial({
  uniforms: { uMap: { value: planetMaterial('moon').map }, uSun: { value: new THREE.Vector3(1, 0, 0) } },
  vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
    void main(){ vec3 n = normalize(vN); float mu0 = dot(n, normalize(uSun)), mu = max(dot(n, vV), 0.0);
      float ls = mu0 > 0.0 ? 2.0 * mu0 / (mu0 + mu + 1e-4) : 0.0;
      ls *= smoothstep(-0.02, 0.06, mu0);
      vec3 tex = texture2D(uMap, vUv).rgb;
      vec3 c = tex * (ls * 0.95 + 0.02);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});
const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(Math.tan(0.75 * D2R) * BR, 96, 64), moonMat);
const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(220,230,255,0.5)', 'rgba(200,210,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
sky.add(moonMesh, moonGlow);
const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,250,235,1)', 'rgba(255,210,140,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
sunSprite.scale.setScalar(110); sky.add(sunSprite);
const PL = {
  mercury: { n: 'Mercury', c: '#e6d6c4', f: 'The smallest planet and the closest to the Sun. It never strays far from the Sun in our sky, so you only see it low down just after sunset or before sunrise.', what: 'The smallest planet, a rocky world closest to the Sun' },
  venus: { n: 'Venus', c: '#fff4dc', f: 'After the Moon, the brightest thing in the night sky. People often call it the evening or morning star, but it is a planet: thick clouds reflect most of the sunlight that hits them.', what: 'A rocky planet wrapped in bright clouds, the hottest planet of all' },
  mars: { n: 'Mars', c: '#ff9c6b', f: 'Its orange-red colour is real: rusty iron dust covers the ground. Every 26 months Earth overtakes Mars and it shines at its brightest.', what: 'The red planet, half Earth’s size, with the tallest volcano in the solar system' },
  jupiter: { n: 'Jupiter', c: '#ffe9c8', f: 'With binoculars held steady, you can see up to four of its moons as tiny dots in a line beside it. Galileo first saw them in 1610.', what: 'The largest planet, a giant ball of hydrogen and helium' },
  saturn: { n: 'Saturn', c: '#f6dfa8', f: 'Its rings are invisible to the eye, but even a small telescope shows them. It looks slightly golden and does not twinkle, which is a good way to tell a planet from a star.', what: 'The ringed giant, about 95 times Earth’s mass' },
};
Object.values(PL).forEach(p => { p.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(p.c.replace('#', 'rgba(').replace(/rgba\((..)(..)(..)/, (m, a, b, c) => `rgba(${parseInt(a, 16)},${parseInt(b, 16)},${parseInt(c, 16)}`) + ',1)', 'rgba(255,255,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false })); sky.add(p.sprite); });
const bodies = { moon: null, sun: null };
let bodyTick = -1;
function updateBodies(force) {
  const date = new Date(Date.now() + state.timeOffset), key = Math.round(date.getTime() / 60000);
  if (!force && key === bodyTick) return; bodyTick = key;
  const s = sunPos(date), m = moonPos(date);
  const sunDir = new THREE.Vector3(...unit(s.ra, s.dec)), moonDir = new THREE.Vector3(...unit(m.ra, m.dec));
  bodies.sun = { ...s, dir: sunDir }; bodies.moon = { ...m, dir: moonDir };
  sunSprite.position.copy(sunDir).multiplyScalar(BR);
  moonMesh.position.copy(moonDir).multiplyScalar(BR); moonGlow.position.copy(moonMesh.position);
  moonGlow.scale.setScalar(70); moonGlow.material.opacity = 0.08 + 0.3 * m.lit;
    sky.updateMatrixWorld(true); moonMesh.lookAt(sky.localToWorld(new THREE.Vector3(0, 0, 0))); moonMesh.rotateY(-Math.PI / 2);
  for (const [k, p] of Object.entries(PL)) {
    const q = planetPos(k, date); p.pos = q; p.dir = new THREE.Vector3(...unit(q.ra, q.dec));
    p.sprite.position.copy(p.dir).multiplyScalar(BR);
    p.sprite.scale.setScalar(Math.max(9, Math.min(34, 16 + (1 - q.mag) * 4.5)));
  }
}
const bodyWorld = (k, out) => {
  const p = k === 'moon' ? moonMesh.position : k === 'sun' ? sunSprite.position : PL[k].sprite.position;
  return out.copy(p).applyMatrix4(sky.matrixWorld);
};
const BODY_KEYS = ['moon', 'sun', ...Object.keys(PL)];
const bodyName = k => k === 'moon' ? 'The Moon' : k === 'sun' ? 'The Sun' : PL[k].n;
function nearestBody(cx, cy, maxPx = 26) {
  if (state.fly > 0.05) return null;
  const r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top; let best = null, bd = maxPx;
  BODY_KEYS.forEach(k => { bodyWorld(k, tmp); if (!aboveHorizon(tmp)) return; const sc = toScreen(tmp); if (!sc.ok) return; const d = Math.hypot(sc.x - x, sc.y - y); if (d < bd) { bd = d; best = k; } });
  return best;
}
function selectBody(k, look) {
  state.sel = -1; state.body = k; state.hiCons = []; applyHi(); updateBodies(true);
  const fmt = n => Math.round(n).toLocaleString('en-US');
  let sub, rows, fact, dot;
  if (k === 'moon') {
    const m = bodies.moon; dot = '#e8e4da';
    sub = `${m.phase} · ${Math.round(m.lit * 100)}% lit`;
    rows = [['Phase', `${m.phase}, ${m.waxing ? 'growing' : 'shrinking'} each night`], ['Days since New Moon', `about ${m.age.toFixed(1)} of 29.5`], ['Distance', `about ${fmt(m.km)} km; its light takes ${(m.km / 299792).toFixed(2)} seconds to reach you`], ['How it is drawn', 'Three times larger than it looks, so you can see its face. The lit side really faces the Sun.']];
    fact = 'The Moon always shows us the same face: it turns exactly once for every trip around Earth. Its phases are not Earth’s shadow; they are how much of its sunlit half we can see from here.';
  } else if (k === 'sun') {
    const s = bodies.sun; dot = '#fff2c4'; sub = 'Our star';
    rows = [['Distance', `about ${(s.au * 149.6).toFixed(1)} million km; its light takes ${(s.au * 499).toFixed(0)} seconds (about 8 minutes)`], ['What it is', 'A middle-aged yellow star, 4.6 billion years old'], ['Safety', 'Never look straight at it, even briefly, and never through binoculars or a telescope.']];
    fact = 'When the Sun is above the horizon its light, scattered by the air, turns the sky blue and hides the stars. They are all still there in the daytime.';
  } else {
    const p = PL[k], q = p.pos; dot = p.c; sub = 'A planet';
    rows = [['Distance from Earth', `about ${fmt(q.au * 149.6)} million km; its light takes ${(q.au * 8.317).toFixed(q.au < 2 ? 1 : 0)} minutes to arrive`], ['Brightness', `magnitude ${q.mag.toFixed(1)}${q.mag < -1 ? ', brighter than any star' : ''}`], ['What it is', p.what]];
    fact = p.f;
  }
  $('scName').textContent = bodyName(k); $('scSub').textContent = sub; $('scDot').style.background = dot;
  $('scRows').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('scFact').textContent = fact; $('scFly').hidden = true;
  const card = $('starCard'); card.hidden = false; requestAnimationFrame(() => card.classList.add('in'));
  if (look) {
    const v = (k === 'moon' ? bodies.moon.dir : k === 'sun' ? bodies.sun.dir : PL[k].dir).clone().applyMatrix4(new THREE.Matrix4().extractRotation(sky.matrixWorld));
    ensureVisible(v); orientSky(); updateBodies(true);
    lookAtDir((k === 'moon' ? bodies.moon.dir : k === 'sun' ? bodies.sun.dir : PL[k].dir).clone().applyMatrix4(new THREE.Matrix4().extractRotation(sky.matrixWorld)), k === 'moon' ? 30 : 50);
  }
}

/* ---------------- labels, picking, hover ---------------- */
const tmp = new THREE.Vector3();
function starWorld(i, out) {
  const f = state.fly;
  out.set(dir[i * 3] * R * (1 - f) + p3[i * 3] * f, dir[i * 3 + 1] * R * (1 - f) + p3[i * 3 + 1] * f, dir[i * 3 + 2] * R * (1 - f) + p3[i * 3 + 2] * f);
  return out.applyMatrix4(sky.matrixWorld);
}
function toScreen(v) {
  const p = v.clone().project(camera); const r = cv.getBoundingClientRect();
  return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, ok: p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 };
}
const aboveHorizon = v => state.mode !== 'city' || v.y > -0.01 * v.length();
function nearestStar(cx, cy, maxPx = 22) {
  const r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
  let best = -1, bd = maxPx;
  const lim = state.fly > 0.5 ? N : Math.min(N, state.fov < 35 ? N : 2600);
  for (let i = 0; i < lim; i++) {
    starWorld(i, tmp); if (!aboveHorizon(tmp)) continue;
    const s = toScreen(tmp); if (!s.ok) continue;
    const d = Math.hypot(s.x - x, s.y - y) - (6 - mag[i]) * 1.4;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
function hoverAt(cx, cy) { state.hoverBody = nearestBody(cx, cy, 20); state.hover = state.hoverBody ? -1 : nearestStar(cx, cy, 14); cv.style.cursor = state.hover >= 0 || state.hoverBody ? 'pointer' : 'grab'; }
function pickAt(cx, cy) { const b = nearestBody(cx, cy); if (b) { selectBody(b, false); return; } const i = nearestStar(cx, cy); if (i >= 0) select(i, false); else closeCard(); }

const labelPool = [];
function label(k) { if (!labelPool[k]) { const d = document.createElement('div'); d.className = 'sky-label'; labelsEl.appendChild(d); labelPool[k] = d; } return labelPool[k]; }
const brightNamed = []; STARS.forEach((s, i) => { const n = NAMES[s[4]]; if (n && n[0] && s[2] < 1.65) brightNamed.push(i); });
const curated = Object.keys(INFO).map(h => hipIndex.get(+h)).filter(i => i !== undefined);
const DSO = [['Andromeda Galaxy', 10.68, 41.27], ['Centre of our galaxy', 266.42, -29.0], ['Pleiades', 56.75, 24.12], ['Orion Nebula', 83.82, -5.39]];
function updateLabels() {
  let k = 0;
  const put = (txt, v, cls) => { if (!aboveHorizon(v)) return; const s = toScreen(v); if (!s.ok) return; const el = label(k++); el.textContent = txt; el.className = 'sky-label ' + (cls || ''); el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`; el.hidden = false; };
  const flying = state.fly > 0.5, transit = state.fly > 0.02 && state.fly < 0.98;
  if (!transit) {
    if (state.names) {
      (flying ? curated : brightNamed).forEach(i => { if (i === state.sel) return; if (flying) { starWorld(i, tmp); const dd = tmp.distanceTo(camera.position); if (absM[i] + 5 * Math.log10(dd / 3.2616 / 10) > 2.6) return; } put(NAMES[STARS[i][4]][0], starWorld(i, tmp)); });
      if (!flying) {
        Object.entries(CONS).forEach(([k2, c]) => { if (state.fov > 80 && !state.hiCons.includes(k2)) return; put(c.n, worldDirOfRaDec(c.ra, c.dec).multiplyScalar(R), 'con' + (state.hiCons.includes(k2) ? ' hi' : '')); });
        DSO.forEach(([n, ra, dec]) => put(n, worldDirOfRaDec(ra, dec).multiplyScalar(R), 'dso'));
      }
    }
    if (flying) put('The Sun · home', new THREE.Vector3(0, 0, 0), 'sun');
    else BODY_KEYS.forEach(k => { if (k === state.body) return; if (!state.names && k !== state.hoverBody) return; const v = bodyWorld(k, tmp).clone(); put(bodyName(k), v, 'body' + (k === 'moon' ? ' moon' : '') + (k === state.hoverBody ? ' hover' : '')); });
    if (!flying && state.body) { const v = bodyWorld(state.body, tmp).clone(); if (state.body !== 'moon') put('', v, 'ring'); put(bodyName(state.body), v, 'sel'); }
    if (state.mode === 'city' && !flying) [['N', 0, 0, 1], ['E', -1, 0, 0], ['S', 0, 0, -1], ['W', 1, 0, 0]].forEach(([t, x, y, z]) => put(t, new THREE.Vector3(x * 800, 8, z * 800), 'card'));
    if (state.hover >= 0 && state.hover !== state.sel) { const n = NAMES[STARS[state.hover][4]]; put(n ? (n[0] || `${n[1]} ${CONS[n[2]]?.g || ''}`.trim()) || 'A star' : 'A star', starWorld(state.hover, tmp), 'hover'); }
    if (state.sel >= 0) { const n = NAMES[STARS[state.sel][4]]; const v = starWorld(state.sel, tmp).clone(); put('', v, 'ring'); put(n && n[0] ? n[0] : cardName(state.sel), v, 'sel'); }
  }
  for (let j = k; j < labelPool.length; j++) labelPool[j].hidden = true;
}

/* ---------------- star card ---------------- */
const CONNAME = k => CONS[k]?.n || k;
function cardName(i) { const n = NAMES[STARS[i][4]]; if (!n) return 'An unnamed star'; return n[0] || (n[1] ? `${n[1]} ${CONS[n[2]]?.g || CONNAME(n[2])}` : 'An unnamed star'); }
const rank = i => i + 1; // STARS is sorted by brightness
function colourWord(T) { return T < 3700 ? 'red' : T < 5200 ? 'orange' : T < 6000 ? 'yellow' : T < 7500 ? 'yellow-white' : T < 10000 ? 'white' : 'blue-white'; }
function select(i, fly) {
  state.body = null; state.sel = i; const [ra, dec, m, bv, hip] = STARS[i]; const n = NAMES[hip], info = INFO[hip];
  const T = bvToTemp(bv), c = tempToRGB(T);
  $('scName').textContent = cardName(i);
  $('scSub').textContent = [n && n[0] && n[1] ? `${n[1]} ${CONS[n[2]]?.g || ''}` : '', n ? `in ${CONNAME(n[2])}` : ''].filter(Boolean).join(' · ');
  $('scDot').style.background = `rgb(${c.map(v => v * 255 | 0).join(',')})`;
  const rows = [];
  if (info) {
    const d = info[0], approx = info[1] ? 'about ' : '';
    rows.push(['Distance', `${approx}${d < 20 ? d : Math.round(d).toLocaleString('en-US')} light-years`]);
    rows.push(['Its light left', d < 30 ? `in ${YEAR - Math.round(d)}` : d < YEAR ? `around the year ${YEAR - Math.round(d)}${YEAR - d < 1000 ? ' AD' : ''}` : `around ${Math.round(d - YEAR).toLocaleString('en-US')} BC`]);
    const L = Math.pow(10, -0.4 * (absM[i] - 4.83));
    const round2 = x => { const e = Math.pow(10, Math.floor(Math.log10(x)) - 1); return (Math.round(x / e) * e).toLocaleString('en-US'); };
    rows.push(['Compared with the Sun', L >= 1.5 ? `about ${L < 100 ? L.toFixed(L < 10 ? 1 : 0) : round2(L)} times brighter` : L > 0.7 ? 'about as bright' : `about ${(1 / L).toFixed(1)} times dimmer`]);
    rows.push(['What it is', info[2]]);
  } else rows.push(['Distance', 'Not in our star notes']);
  rows.push(['Colour and heat', `${colourWord(T)}, about ${Math.round(T / 100) * 100 > 20000 ? '20,000+' : (Math.round(T / 100) * 100).toLocaleString('en-US')} °C at the surface`]);
  rows.push(['Brightness from Earth', `magnitude ${m.toFixed(2)}${i < 60 ? `, about the ${ord(rank(i))}-brightest star` : ''}`]);
  $('scRows').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('scFact').textContent = info ? info[3] : 'One of the 5,044 stars bright enough to see with your eyes on a dark night. Tap a brighter, named star for its story.';
  $('scFly').hidden = !info;
  const card = $('starCard'); card.hidden = false; requestAnimationFrame(() => card.classList.add('in'));
  state.hiCons = n ? [n[2]] : []; applyHi();
  if (fly && state.fly < 0.5) { lookAtDir(worldDirOfStar(i), Math.min(state.tFov, 45)); }
}
function ord(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function closeCard() { state.sel = -1; state.body = null; const c = $('starCard'); c.classList.remove('in'); setTimeout(() => { if (state.sel < 0) c.hidden = true; }, 300); state.hiCons = []; applyHi(); }
function applyHi() { const v = state.hiCons.map(k => conIdx[k] ?? -1); while (v.length < 4) v.push(-1); lineMat.uniforms.uHi.value.set(...v.slice(0, 4)); }
$('scClose').addEventListener('click', closeCard);

/* ---------------- modes ---------------- */
const tween = (obj, to, ms, done) => {
  const from = {}; for (const k in to) from[k] = obj[k];
  const t0 = performance.now();
  const step = now => { const t = Math.min(1, (now - t0) / ms), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; for (const k in to) obj[k] = from[k] + (to[k] - from[k]) * e; if (t < 1) requestAnimationFrame(step); else done && done(); };
  requestAnimationFrame(step);
};
let flyMod = null;
function setMode(m) {
  const prev = state.mode; state.mode = m;
  if (m === 'fly' || prev === 'fly') {
    const on = m === 'fly';
    (flyMod ? Promise.resolve(flyMod) : import('./fly.js').then(mod => (flyMod = mod))).then(mod => mod.setActive(state.mode === 'fly', document.querySelector('.sky')));
    if (on) { if (prev === 'space') leaveSpace(); ground.visible = false; document.querySelectorAll('#skyMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m)); document.querySelector('.sky').dataset.mode = m; closeCard(); $('tourBox').hidden = true; return; }
  }
  document.querySelectorAll('#skyMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === m));
  document.querySelector('.sky').dataset.mode = m;
  ground.visible = m === 'city';
  if (m === 'space') enterSpace(); else if (prev === 'space') leaveSpace();
  if (m === 'city') state.tPitch = Math.max(state.tPitch, 0.05);
}
function enterSpace() {
  orientSky(); // identity
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
  orbit = orbit || new OrbitControls(camera, cv);
  orbit.enabled = false; orbit.enableDamping = true; orbit.minDistance = 0.5; orbit.maxDistance = 4000; orbit.zoomSpeed = 0.8; orbit.rotateSpeed = 0.5;
  orbit.target.set(0, 0, 0);
  const anim = { f: state.fly, d: 0 };
  const start = camera.position.clone();
  tween(anim, { f: 1, d: 60 }, reduceMotion ? 10 : 2600, () => { orbit.enabled = true; });
  const ahead = fwd.clone().multiplyScalar(5);
  const tick = () => { state.fly = anim.f; camera.position.copy(start).addScaledVector(fwd, -anim.d); camera.lookAt(ahead); if (anim.f < 1) requestAnimationFrame(tick); else { orbit.target.set(0, 0, 0); camera.lookAt(0, 0, 0); } };
  tick();
  starMat.uniforms.uTwinkle.value = 0;
  $('skyNote').textContent = 'You have left Earth. Stars sit at their real distances (fainter ones are estimated from their colour and brightness). Drag to orbit, scroll or pinch to zoom, tap a named star and press “Fly there”.';
}
function leaveSpace() {
  if (orbit) orbit.enabled = false;
  const anim = { f: state.fly }; const start = camera.position.clone();
  tween(anim, { f: 0 }, reduceMotion ? 10 : 2000);
  const look = new THREE.Vector3(); camera.getWorldDirection(look);
  state.yaw = state.tYaw = Math.atan2(-look.x, -look.z); state.pitch = state.tPitch = Math.asin(clamp(look.y, -1, 1));
  const tick = () => { state.fly = anim.f; camera.position.copy(start).multiplyScalar(anim.f); if (anim.f > 0) requestAnimationFrame(tick); else { camera.position.set(0, 0, 0); } };
  tick();
  starMat.uniforms.uTwinkle.value = 1;
  $('skyNote').textContent = '';
}
function flyToPoint(target, camEnd, ms = 3600) {
  const a = { t: 0 }, c0 = camera.position.clone(), t0 = orbit.target.clone();
  orbit.enabled = false;
  tween(a, { t: 1 }, reduceMotion ? 10 : ms, () => { orbit.enabled = true; });
  const tick = () => { orbit.target.lerpVectors(t0, target, a.t); camera.position.lerpVectors(c0, camEnd, a.t); camera.lookAt(orbit.target); if (a.t < 1) requestAnimationFrame(tick); };
  tick();
}
function flyTo(i) {
  if (state.mode !== 'space') { setMode('space'); setTimeout(() => flyTo(i), 2700); return; }
  const target = new THREE.Vector3(p3[i * 3], p3[i * 3 + 1], p3[i * 3 + 2]);
  const d = target.length(), back = target.clone().normalize().multiplyScalar(-Math.max(6, d * 0.08));
  const camEnd = target.clone().add(back).add(new THREE.Vector3(0, Math.max(2, d * 0.03), 0));
  const a = { t: 0 }, c0 = camera.position.clone(), t0 = orbit.target.clone();
  orbit.enabled = false;
  tween(a, { t: 1 }, reduceMotion ? 10 : 3200, () => { orbit.enabled = true; });
  const tick = () => { orbit.target.lerpVectors(t0, target, a.t); camera.position.lerpVectors(c0, camEnd, a.t); camera.lookAt(orbit.target); if (a.t < 1) requestAnimationFrame(tick); };
  tick();
}
$('scFly').addEventListener('click', () => { if (state.sel >= 0) flyTo(state.sel); });
$('skyHome').addEventListener('click', () => { if (state.mode === 'space') { const a = { t: 0 }, c0 = camera.position.clone(), t0 = orbit.target.clone(), end = new THREE.Vector3(0, 8, 60); orbit.enabled = false; tween(a, { t: 1 }, 2600, () => orbit.enabled = true); const tick = () => { orbit.target.lerpVectors(t0, new THREE.Vector3(), a.t); camera.position.lerpVectors(c0, end, a.t); camera.lookAt(orbit.target); if (a.t < 1) requestAnimationFrame(tick); }; tick(); } });
document.querySelectorAll('#skyMode button').forEach(b => b.addEventListener('click', () => { if (b.dataset.v !== state.mode) setMode(b.dataset.v); }));

/* ---------------- toggles, time, city, search ---------------- */
const tog = (id, key, fn) => { const b = $(id); b.addEventListener('click', () => { state[key] = !state[key]; b.setAttribute('aria-pressed', state[key]); fn && fn(); }); };
tog('tLines', 'lines'); tog('tNames', 'names'); tog('tMilky', 'milky');
citySel.addEventListener('change', () => { state.city = CITIES[+citySel.value]; });
const tSlider = $('skyTime');
tSlider.addEventListener('input', () => { state.timeOffset = +tSlider.value * 3600e3 + baseOffset; state.playing = false; $('skyPlay').setAttribute('aria-pressed', false); });
const baseOffset = state.timeOffset;
$('skyNow').addEventListener('click', () => { state.timeOffset = 0; tSlider.value = Math.round(-baseOffset / 3600e3); });
$('skyPlay').addEventListener('click', e => { state.playing = !state.playing; e.currentTarget.setAttribute('aria-pressed', state.playing); });

const searchList = [];
STARS.forEach((s, i) => { const n = NAMES[s[4]]; if (n && n[0] && s[2] < 4.5) searchList.push([n[0], 's', i]); });
Object.entries(CONS).forEach(([k, c]) => searchList.push([c.n, 'c', k]));
['moon', ...Object.keys(PL), 'sun'].forEach(k => searchList.unshift([bodyName(k).replace('The ', ''), 'b', k]));
$('skyList').innerHTML = searchList.map(([n]) => `<option value="${n}">`).join('');
$('skySearch').addEventListener('change', e => {
  const q = e.target.value.trim().toLowerCase(); const hit = searchList.find(([n]) => n.toLowerCase() === q) || searchList.find(([n]) => n.toLowerCase().startsWith(q));
  if (!hit) return;
  if (hit[1] === 'b') { if (state.mode === 'space') setMode('city'); setTimeout(() => selectBody(hit[2], true), state.mode === 'space' ? 2800 : 0); e.target.value = ''; e.target.blur(); return; }
  if (hit[1] === 's') { if (state.mode === 'space') { select(hit[2]); flyTo(hit[2]); } else { ensureVisible(worldDirOfStar(hit[2])); select(hit[2], true); } }
  else { const c = CONS[hit[2]]; state.hiCons = [hit[2]]; applyHi(); if (state.mode !== 'space') { ensureVisible(worldDirOfRaDec(c.ra, c.dec)); lookAtDir(worldDirOfRaDec(c.ra, c.dec), 55); } }
  e.target.value = ''; e.target.blur();
});
function ensureVisible(v) {
  if (state.mode === 'city' && v.y < 0) { setMode('whole'); orientSky(); toast(`Below the horizon from ${state.city[0]} right now, so here is the whole sky.`); }
}
let toastT = 0; function toast(t) { const el = $('skyToast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 4200); }

/* ---------------- guided tours ---------------- */
const TOURS = {
  orion: { cons: ['Ori'], at: [83.8, 1], fov: 45, star: 27989, text: 'Orion the hunter. Three stars in a row make his belt. Top left, Betelgeuse glows orange-red; bottom right, Rigel shines blue-white. The colours are real: they are temperatures. Red stars are cooler, blue ones hotter.' },
  belt: { cons: ['Ori'], at: [83.9, -1.2], fov: 16, star: 26311, text: 'Orion’s Belt: Alnitak, Alnilam and Mintaka, left to right. All three names are Arabic: al-niṭāq, “the girdle”; al-niẓām, “the string of pearls”; al-minṭaqa, “the belt”. They look like neighbours, but Mintaka and Alnitak are about 1,200 light-years away and Alnilam about 2,000. Follow the belt down to the left to find Sirius, the brightest star of all; follow it up to the right to reach orange Aldebaran.' },
  north: { cons: ['UMa', 'UMi'], at: [130, 70], fov: 70, star: 11767, text: 'Find the North Star. Take the two stars at the end of the Big Dipper’s bowl (Merak and Dubhe), follow their line about five times further, and you land on Polaris. It barely moves all night, because Earth’s axis points at it: north is straight below it.' },
  triangle: { cons: ['Lyr', 'Cyg', 'Aql'], at: [295, 30], fov: 70, star: 91262, text: 'The Summer Triangle: Vega, Deneb and Altair. They look like neighbours, but Vega is 25 light-years away, Altair 17, and Deneb about 2,600. Deneb is so powerful that it still shines brightly from over a hundred times further away.' },
  cross: { cons: ['Cru', 'Cen'], at: [195, -60], fov: 50, star: 60718, text: 'The Southern Cross, with the two bright Pointers beside it. Extend the long bar of the cross about four and a half times and you are near the south pole of the sky, which has no bright pole star.' },
  cassiopeia: { cons: ['Cas', 'And'], at: [12, 52], fov: 55, star: 4427, text: 'Cassiopeia makes a W. Below it, a faint smudge is the Andromeda Galaxy: a trillion stars, 2.5 million light-years away, the furthest thing you can see with your own eyes.' },
  centre: { cons: ['Sgr', 'Sco'], at: [266, -29], fov: 60, star: 80763, text: 'The heart of the Milky Way. Behind Sagittarius (the Teapot) and Scorpius lies the centre of our galaxy, 26,000 light-years away, hidden by dust, with a black hole four million times the Sun’s mass.' },
  space: { cons: ['Ori'], fly: 26311, text: 'Now leave Earth and fly towards Orion. Watch the belt come apart: the three stars that look like a neat row are actually hundreds of light-years apart. Constellations are only patterns from where we happen to stand.' },
};
document.querySelectorAll('[data-tour]').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.tour === 'moon') { firstTouch(); document.querySelectorAll('[data-tour]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('tourBox').hidden = true; if (state.mode === 'space') setMode('city'); setTimeout(() => selectBody('moon', true), state.mode === 'space' ? 2800 : 50); return; }
  const t = TOURS[b.dataset.tour]; firstTouch();
  document.querySelectorAll('[data-tour]').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('tourText').textContent = t.text; $('tourBox').hidden = false;
  if (t.fly) {
    state.hiCons = t.cons; applyHi();
    const go = () => {
      const ids = [27989, 24436, 25336, 27366, 26311, 26727, 25930].map(h => hipIndex.get(h));
      const c = new THREE.Vector3(); ids.forEach(i => c.add(new THREE.Vector3(p3[i * 3], p3[i * 3 + 1], p3[i * 3 + 2]))); c.divideScalar(ids.length);
      const side = new THREE.Vector3().crossVectors(c, new THREE.Vector3(0, 1, 0)).normalize();
      flyToPoint(c, c.clone().add(side.multiplyScalar(1700)).add(c.clone().normalize().multiplyScalar(-600)).add(new THREE.Vector3(0, 250, 0)), 4200);
      select(hipIndex.get(26311));
    };
    if (state.mode !== 'space') { setMode('space'); setTimeout(go, 2700); } else go();
    return;
  }
  if (state.mode === 'space') setMode('whole');
  state.hiCons = t.cons; applyHi();
  orientSky();
  const v = worldDirOfRaDec(t.at[0], t.at[1]); ensureVisible(v); orientSky();
  lookAtDir(worldDirOfRaDec(t.at[0], t.at[1]), t.fov);
  if (t.star && innerWidth > 860) setTimeout(() => select(hipIndex.get(t.star)), 900);
}));
$('tourClose').addEventListener('click', () => { $('tourBox').hidden = true; document.querySelectorAll('[data-tour]').forEach(x => x.setAttribute('aria-pressed', false)); });

/* ---------------- loop ---------------- */
function resize() {
  const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); fx.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host); resize();
let visible = true, last = performance.now(), raf = 0, labelTick = 0;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }).observe(host);
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (state.mode === 'fly') { raf = visible ? requestAnimationFrame(loop) : 0; return; }
  if (state.playing) state.timeOffset += dt * 3600e3; // one hour per second
  if (state.mode === 'city') { $('skyClock').textContent = timeLabel(); }
  if (state.fly < 0.02) {
    orientSky();
    const k = Math.min(1, dt * 7);
    state.yaw += (state.tYaw - state.yaw) * k; state.pitch += (state.tPitch - state.pitch) * k; state.fov += (state.tFov - state.fov) * k;
    camera.rotation.set(state.pitch, state.yaw, 0); camera.position.set(0, 0, 0);
    if (Math.abs(camera.fov - state.fov) > 0.01) { camera.fov = state.fov; camera.updateProjectionMatrix(); }
    if (!state.interacted && !reduceMotion) state.tYaw += dt * 0.012;
    mw.position.set(0, 0, 0);
  } else {
    if (camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
    if (orbit && orbit.enabled) orbit.update();
    mw.position.copy(camera.position);
  }
  starMat.uniforms.uFly.value = state.fly; lineMat.uniforms.uFly.value = state.fly; lineMat.uniforms.uOnlyHi.value = state.fly > 0.3 ? 1 : 0;
  starMat.uniforms.uZoom.value = state.fly > 0.5 ? 1 : Math.pow(70 / state.fov, 0.55);
  starMat.uniforms.uTime.value = now / 1000;
  starMat.uniforms.uLimit.value = state.fly > 0.5 ? 7.5 : 6.2 + (70 - state.fov) / 40;
  sunPoint.visible = state.fly > 0.05;
  updateBodies(false);
  if (bodies.sun) moonMat.uniforms.uSun.value.copy(bodies.sun.dir).transformDirection(sky.matrixWorld);
  const onEarth = state.fly < 0.05;
  moonMesh.visible = moonGlow.visible = onEarth; sunSprite.visible = onEarth;
  Object.values(PL).forEach(p => { p.sprite.visible = onEarth; });
  lines.visible = state.lines; lineMat.uniforms.uAlpha.value = state.fly > 0.02 && state.fly < 0.98 ? 0.5 : 1;
  mw.visible = state.milky;
  ground.visible = state.mode === 'city' && state.fly < 0.02;
  fx.render();
  if (++labelTick % 2 === 0) updateLabels();
  raf = visible ? requestAnimationFrame(loop) : 0;
}
raf = requestAnimationFrame(loop);
setMode('city');
$('skyClock').textContent = timeLabel();
if (state.timeOffset) toast(`It is daytime in ${state.city[0]}, so this is tonight’s sky at 22:00.`);
