// Fly free: an open-world trip through the real solar system and out to the real stars.
// Distances are true to scale (1 unit = 1 astronomical unit). The camera never moves:
// the universe is shifted around it, so there is no wobble even near a planet billions of km from the Sun.
import * as THREE from 'three';
import { STARS, NAMES, CONS } from './sky-data.js';
import { INFO } from './sky-stars.js';
import { bloom, bvToTemp, tempToRGB } from './gl.js';
import { helioAt, period, moon as moonPos, PLANET_KEYS } from './ephem.js';
import { planetMaterial, ringMesh, cloudShell, atmosphere, glowTexture } from './planets.js';

const AU_KM = 149597870.7, LY = 63241.077, PC = 206264.8, C = 299792.458 / AU_KM; // light speed in AU per second
const D2R = Math.PI / 180, EPS = 23.43928 * D2R;
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');

/* ---------- what you can visit ---------- */
const BODY = {
  sun: { n: 'The Sun', r: 696000, kind: 'Our star', day: '25 days at the equator', fact: 'It holds 99.8% of all the mass in the solar system. Every second it turns about 4 million tonnes of itself into light.' },
  mercury: { n: 'Mercury', r: 2440, kind: 'Rocky planet', day: '176 Earth days, sunrise to sunrise', fact: 'Days reach 430 °C and nights fall to −180 °C: with almost no air, nothing holds the heat.' },
  venus: { n: 'Venus', r: 6052, kind: 'Rocky planet', day: '117 Earth days, and the Sun rises in the west', fact: 'The hottest planet, at 465 °C, because its thick carbon dioxide air traps heat. The surface pressure equals being 900 m under the sea.' },
  earth: { n: 'Earth', r: 6371, kind: 'Rocky planet, our home', day: '24 hours', fact: 'The only place we know of with life. Seen from here, all of human history happened on that small ball.' },
  moon: { n: 'The Moon', r: 1737, kind: 'Earth’s moon', day: '29.5 Earth days', fact: '12 people have walked on it, between 1969 and 1972. It drifts 3.8 cm further from Earth every year.' },
  mars: { n: 'Mars', r: 3390, kind: 'Rocky planet', day: '24 h 37 min', fact: 'Home to Olympus Mons, a volcano nearly three times as tall as Everest. Robots have been driving on Mars since 1997.' },
  jupiter: { n: 'Jupiter', r: 69911, kind: 'Gas giant', day: '9 h 56 min, the shortest of any planet', fact: 'More than 1,300 Earths would fit inside. The Great Red Spot is a storm wider than Earth that has raged for centuries.' },
  saturn: { n: 'Saturn', r: 58232, kind: 'Gas giant', day: '10 h 33 min', fact: 'Its rings are 280,000 km across but mostly only about 10 m thick, made of chunks of ice from grains to houses.' },
  uranus: { n: 'Uranus', r: 25362, kind: 'Ice giant', day: '17 h 14 min', fact: 'It spins tipped on its side, probably knocked over by a giant collision long ago, so each pole gets 42 years of sunlight then 42 of darkness.' },
  neptune: { n: 'Neptune', r: 24622, kind: 'Ice giant', day: '16 h 6 min', fact: 'The windiest planet, with winds near 2,000 km/h. It was found in 1846 by mathematics before anyone saw it.' },
};
const TILT = { mercury: 0.03, venus: 177.4, earth: 23.44, mars: 25.19, jupiter: 3.13, saturn: 26.73, uranus: 97.77, neptune: 28.32, moon: 6.7, sun: 7.25 };
const ORBIT_COL = { mercury: '#b8a99a', venus: '#e8cf9a', earth: '#7fb6ff', mars: '#ff8a6b', jupiter: '#e7c89f', saturn: '#e9d38c', uranus: '#9ae6f0', neptune: '#7d9cff' };

let started = false, active = false;
export function setActive(on, root) {
  if (on && !started) { started = true; build(root); }
  active = on;
  const el = $('flyRoot'); if (el) el.hidden = !on;
  if (on) { resize(); last = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
}

let renderer, scene, camera, fx, host, labelsEl, raf = 0, last = 0;
const ship = new THREE.Vector3();           // where you are, in AU from the Sun (double precision)
const world = new THREE.Group();            // everything, shifted by −ship each frame
const ecl = new THREE.Group();              // the solar system, in ecliptic coordinates
const bodies = {};                          // key → { holder, r (AU), pos (AU, world frame) }
let starPts, starPos, starAbs, nearestStar = -1, nearestStarD = Infinity;
const starMesh = new THREE.Group();
let target = null, auto = null, sel = null;
const input = { f: 0, s: 0, u: 0, pad: 0, boost: 1, wheel: 0 };
const vel = new THREE.Vector3();

function build(root) {
  root.insertAdjacentHTML('beforeend', `
  <div class="fly" id="flyRoot" hidden>
    <div class="fly__gl" id="flyGl"></div>
    <div class="fly__labels" id="flyLabels"></div>
    <div class="fly__hud" aria-live="polite">
      <p class="fly__speed"><b id="flySpeed">0</b><span id="flySpeedC"></span></p>
      <p class="fly__near" id="flyNear"></p>
      <p class="fly__sun" id="flySun"></p>
    </div>
    <div class="fly__go">
      <label class="sr-only" for="flySearch">Travel to</label>
      <input type="search" id="flySearch" list="flyList" placeholder="Travel to a planet or star" autocomplete="off">
      <datalist id="flyList"></datalist>
      <div class="fly__quick" id="flyQuick"></div>
    </div>
    <aside class="fly__card" id="flyCard" hidden>
      <button class="sky__x" id="flyClose" aria-label="Close">Close</button>
      <h2 id="fcName"></h2><p class="fly__kind" id="fcKind"></p>
      <dl id="fcRows"></dl>
      <p class="sky__fact" id="fcFact"></p>
      <button class="btn" id="fcGo">Travel here <span class="arrow" aria-hidden="true">→</span></button>
    </aside>
    <div class="fly__pad" id="flyPad" aria-label="Throttle: drag up to fly forward, down to fly back" role="slider" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0" tabindex="0">
      <span class="fly__padTrack"></span><span class="fly__knob" id="flyKnob"></span>
      <span class="fly__padHint">Drag up to fly</span>
    </div>
    <p class="fly__help" id="flyHelp">Drag to look around. Drag the throttle up to fly, or use W and S (Shift for a boost). Scroll for a quick hop. Tap any name to travel there.</p>
  </div>`);
  host = $('flyGl'); labelsEl = $('flyLabels');
  renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  camera = new THREE.PerspectiveCamera(60, 1, 1e-9, 1e10);
  scene.add(world); world.add(ecl); ecl.rotation.x = EPS;
  fx = bloom(renderer, scene, camera, { strength: 0.6, radius: 0.5, threshold: 0.78 });
  buildMilkyWay(); buildSolarSystem(new Date()); buildStars(); buildUI();
  // start beside Earth, on its sunlit side
  const e = bodies.earth.pos, toSun = e.clone().negate().normalize();
  const up = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), EPS);
  ship.copy(e).addScaledVector(toSun, bodies.earth.r * 3.4).addScaledVector(up, bodies.earth.r * 0.9).addScaledVector(new THREE.Vector3().crossVectors(toSun, up).normalize(), bodies.earth.r * 1.2);
  camera.up.copy(up); camera.position.set(0, 0, 0); camera.lookAt(e.clone().sub(ship));
  new ResizeObserver(resize).observe(host);
  bindControls();
}

/* ---------- the Milky Way and faint stars, infinitely far away ---------- */
function buildMilkyWay() {
  const tex = new THREE.TextureLoader().load('img/milkyway.jpg');
  const mw = new THREE.Mesh(new THREE.SphereGeometry(5e8, 96, 48), new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uTex; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ vec3 d = normalize(vP); float u = fract(atan(-d.z, d.x) / 6.2831853); float v = 0.5 + asin(d.y) / 3.1415926;
        float t = texture2D(uTex, vec2(u, v)).r;
        float cl = n(d * 9.0) * 0.55 + n(d * 23.0) * 0.3 + n(d * 60.0) * 0.15;
        float lum = t * (0.35 + 0.9 * cl);
        vec3 c = mix(vec3(0.30, 0.36, 0.62), vec3(0.95, 0.82, 0.70), smoothstep(0.35, 0.95, t));
        // a dust of faint background stars
        vec3 q = d * 700.0; float s = step(0.9975, h(floor(q))) * smoothstep(0.35, 0.0, length(fract(q) - 0.5));
        gl_FragColor = vec4(c * lum * lum * 0.3 + vec3(0.55) * s, 1.0); }`,
    side: THREE.BackSide, depthWrite: false,
  }));
  mw.renderOrder = -2; scene.add(mw); // not in `world`: it stays put as you travel
}

/* ---------- the Sun, planets, orbits and the Moon ---------- */
const eclVec = (x, y, z) => new THREE.Vector3(x, z, -y); // ecliptic AU → this scene's ecliptic frame
function buildSolarSystem(date) {
  ecl.add(new THREE.PointLight(0xfff6ec, 2.1, 0, 0));
  scene.add(new THREE.AmbientLight(0xffffff, 0.025));
  const add = (key, mesh, rKm, at) => {
    const holder = new THREE.Group(), r = rKm / AU_KM;
    holder.scale.setScalar(r); holder.position.copy(at); holder.add(mesh);
    const tilt = new THREE.Group(); tilt.rotation.z = (TILT[key] || 0) * D2R; tilt.position.copy(at); tilt.scale.setScalar(r);
    holder.position.set(0, 0, 0); holder.scale.setScalar(1); tilt.add(holder); ecl.add(tilt);
    // a dot that keeps the body visible when it is far smaller than a pixel
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: key === 'sun' ? 0xfff2c8 : ORBIT_COL[key] || 0xdddddd, sizeAttenuation: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true }));
    dot.scale.setScalar(key === 'sun' ? 0.05 : 0.012); dot.position.copy(at); ecl.add(dot);
    bodies[key] = { tilt, holder, mesh, r, dot, local: at.clone(), pos: new THREE.Vector3() };
    return holder;
  };
  // Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMaterial('sun'));
  add('sun', sun, BODY.sun.r, new THREE.Vector3());
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,210,1)', 'rgba(255,170,70,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  corona.scale.setScalar(6); bodies.sun.holder.add(corona);
  // planets
  for (const k of PLANET_KEYS) {
    const [x, y, z] = helioAt(k, date), at = eclVec(x, y, z);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMaterial(k));
    const h = add(k, m, BODY[k].r, at);
    if (k === 'earth') { h.add(cloudShell(1)); h.add(atmosphere(1, 0x6fb0ff, 1.1)); }
    if (k === 'venus') h.add(atmosphere(1, 0xffd9a0, 0.8));
    if (k === 'uranus' || k === 'neptune') h.add(atmosphere(1, 0x8fd8ff, 0.7));
    if (k === 'saturn') h.add(ringMesh(1.22, 2.46));
    // orbit line
    const P = period(k), pts = [];
    for (let i = 0; i <= 360; i++) { const d = new Date(date.getTime() + (i / 360) * P * 365.25 * 86400e3); const [a, b, c] = helioAt(k, d); pts.push(eclVec(a, b, c)); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: ORBIT_COL[k], transparent: true, opacity: 0.32, depthWrite: false }));
    ecl.add(line); bodies[k].orbit = line;
  }
  // the Moon, around Earth
  const mp = moonPos(date), dKm = mp.km;
  const ml = mp.lon * D2R, mb = mp.lat * D2R;
  const moonAt = bodies.earth.local.clone().add(eclVec(Math.cos(mb) * Math.cos(ml), Math.cos(mb) * Math.sin(ml), Math.sin(mb)).multiplyScalar(dKm / AU_KM));
  const mm = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMaterial('moon'));
  add('moon', mm, BODY.moon.r, moonAt);
  ecl.updateMatrixWorld(true);
  for (const k in bodies) { bodies[k].tilt.getWorldPosition(bodies[k].pos); }
  mm.lookAt(bodies.earth.pos); mm.rotateY(-Math.PI / 2); // the near side faces Earth
}

/* ---------- the real stars, at their real distances ---------- */
const guessM = bv => bv < -0.1 ? -2.5 : bv < 0.1 ? 0.3 : bv < 0.3 ? 1.8 : bv < 0.5 ? 2.8 : bv < 0.7 ? 4 : bv < 1.0 ? 0.6 : -0.4;
const unit = (ra, dec) => { const r = ra * D2R, d = dec * D2R; return [Math.cos(d) * Math.cos(r), Math.sin(d), -Math.cos(d) * Math.sin(r)]; };
const starName = i => { const n = NAMES[STARS[i][4]]; if (!n) return null; return n[0] || null; };
const starCol = [];
function buildStars() {
  const N = STARS.length;
  starPos = new Float64Array(N * 3); starAbs = new Float32Array(N);
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), abs = new Float32Array(N);
  STARS.forEach(([ra, dec, m, bv, hip], i) => {
    const u = unit(ra, dec), info = INFO[hip];
    const dLy = info ? info[0] : Math.min(3000, Math.max(40, 3.2616 * Math.pow(10, (m - guessM(bv) + 5) / 5)));
    const d = dLy * LY;
    starPos.set([u[0] * d, u[1] * d, u[2] * d], i * 3); pos.set([u[0] * d, u[1] * d, u[2] * d], i * 3);
    abs[i] = starAbs[i] = m - 5 * Math.log10(dLy / 3.2616 / 10);
    const c = tempToRGB(bvToTemp(bv)); col.set(c, i * 3); starCol[i] = c;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('absM', new THREE.BufferAttribute(abs, 1));
  starPts = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uPx: { value: Math.min(devicePixelRatio, 2) }, uHide: { value: -1 } },
    vertexShader: `attribute float absM; attribute vec3 color; uniform float uPx; uniform float uHide; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float dPc = max(length(mv.xyz) / ${PC.toFixed(1)}, 1e-7);
        float m = absM + 5.0 * log(dPc / 10.0) / log(10.0);
        vA = clamp((7.2 - m) / 3.5, 0.0, 1.0); if (float(gl_VertexID) == uHide) vA = 0.0;
        vC = color * (1.0 + clamp(-m, 0.0, 3.0) * 0.4);
        gl_PointSize = clamp(2.0 + (5.5 - m) * 1.15, 1.6, 16.0) * uPx;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p); float a = smoothstep(0.5, 0.0, r); a = a * a * 1.4 + smoothstep(0.12, 0.0, r);
      gl_FragColor = vec4(vC * a * vA, 1.0); }`,
    depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  starPts.frustumCulled = false; starPts.renderOrder = -1; world.add(starPts);
  // the star you are near is drawn as a real glowing ball
  // the Sun's surface pattern, recoloured to the star's own colour (a blue star stays blue)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: planetMaterial('sun').map }, uCol: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: '#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;\n#include <logdepthbuf_vertex>\n}',
    fragmentShader: '#include <logdepthbuf_pars_fragment>\nuniform sampler2D uMap; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){\n#include <logdepthbuf_fragment>\n float l = dot(texture2D(uMap, vUv).rgb, vec3(0.3, 0.5, 0.2)); float limb = 0.55 + 0.45 * max(dot(vN, vV), 0.0); vec3 c = uCol * (0.55 + 0.9 * l) * limb; gl_FragColor = vec4(c, 1.0); }',
  }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.setScalar(4.2); halo.material.opacity = 0.7; starMesh.add(ball, halo); starMesh.userData = { ball, halo }; starMesh.visible = false; world.add(starMesh);
}
// a star's radius in AU, from its brightness and colour (L = 4πR²σT⁴)
function starRadius(i) { const L = Math.pow(10, (4.83 - starAbs[i]) / 2.5), T = bvToTemp(STARS[i][3]); return Math.sqrt(L) * Math.pow(5778 / T, 2) * 0.00465; }
const starWorld = (i, out) => out.set(starPos[i * 3], starPos[i * 3 + 1], starPos[i * 3 + 2]);

/* ---------- destinations ---------- */
const QUICK = [['sun'], ['mercury'], ['venus'], ['earth'], ['moon'], ['mars'], ['jupiter'], ['saturn'], ['uranus'], ['neptune'], ['star', 71683, 'Alpha Centauri'], ['star', 26311, 'Orion’s Belt'], ['star', 32349, 'Sirius'], ['star', 27989, 'Betelgeuse'], ['star', 11767, 'Polaris'], ['star', 91262, 'Vega'], ['star', 24436, 'Rigel']];
const hipIdx = new Map(); STARS.forEach((s, i) => hipIdx.set(s[4], i));
function buildUI() {
  const q = $('flyQuick');
  q.innerHTML = QUICK.map(([t, a, n]) => t === 'star' ? `<button data-star="${a}">${n}</button>` : `<button data-body="${t}">${BODY[t].n.replace('The ', '')}</button>`).join('');
  q.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.body ? { type: 'body', key: b.dataset.body } : { type: 'star', i: hipIdx.get(+b.dataset.star) }; showCard(t); travel(t); });
  const list = [], dl = $('flyList');
  Object.keys(BODY).forEach(k => list.push([BODY[k].n.replace('The ', ''), { type: 'body', key: k }]));
  STARS.forEach((s, i) => { const n = starName(i); if (n && s[2] < 4.5) list.push([n, { type: 'star', i }]); });
  dl.innerHTML = list.map(([n]) => `<option value="${n}"></option>`).join('');
  $('flySearch').addEventListener('change', e => { const v = e.target.value.trim().toLowerCase(); const hit = list.find(([n]) => n.toLowerCase() === v) || list.find(([n]) => n.toLowerCase().startsWith(v)); if (hit) { showCard(hit[1]); travel(hit[1]); e.target.value = ''; e.target.blur(); } });
  $('flyClose').addEventListener('click', () => { sel = null; $('flyCard').hidden = true; });
  $('fcGo').addEventListener('click', () => sel && travel(sel));
}
function targetPos(t, out) { return t.type === 'body' ? out.copy(bodies[t.key].pos) : starWorld(t.i, out); }
function targetR(t) { return t.type === 'body' ? bodies[t.key].r : starRadius(t.i); }
function targetName(t) { return t.type === 'body' ? BODY[t.key].n : starName(t.i) || 'A star'; }
function lightTime(au) {
  const s = au / C;
  if (s < 90) return `${s.toFixed(s < 10 ? 1 : 0)} seconds`;
  if (s < 5400) return `${(s / 60).toFixed(s < 600 ? 1 : 0)} minutes`;
  if (s < 2 * 86400) return `${(s / 3600).toFixed(1)} hours`;
  if (s < 3.15e7 * 1.5) return `${(s / 86400).toFixed(0)} days`;
  return `${fmt(s / 3.156e7)} years`;
}
function distText(au) {
  if (au < 0.01) return `${fmt(au * AU_KM)} km`;
  if (au < 5000) return `${(au * AU_KM / 1e6) < 1000 ? fmt(au * AU_KM / 1e6) + ' million km' : (au * AU_KM / 1e9).toFixed(1) + ' billion km'}`;
  return `${(au / LY).toFixed(au / LY < 10 ? 2 : 0)} light-years`;
}
function showCard(t) {
  sel = t; const tmp = new THREE.Vector3(); targetPos(t, tmp); const d = Math.max(0, tmp.distanceTo(ship) - targetR(t));
  let kind, rows, fact;
  if (t.type === 'body') {
    const b = BODY[t.key]; kind = b.kind; fact = b.fact;
    rows = [['From you', distText(d)], ['Light from here takes', lightTime(d)], ['Size across', `${fmt(b.r * 2)} km`], ['One day', b.day]];
    if (t.key !== 'sun') { const fromSun = bodies[t.key].pos.length(); rows.push(['From the Sun', `${distText(fromSun)}; sunlight takes ${lightTime(fromSun)}`]); }
  } else {
    const hip = STARS[t.i][4], info = INFO[hip], ly = tmp.length() / LY, R = starRadius(t.i) / 0.00465;
    kind = info ? info[2] : 'A star';
    fact = info ? info[3] : 'One of the thousands of stars you can see with your own eyes. Its distance here is estimated from its colour and brightness.';
    rows = [['From you', distText(d)], ['From the Sun', `${ly.toFixed(ly < 10 ? 1 : 0)} light-years${info ? '' : ' (estimated)'}`], ['Size', `about ${R < 10 ? R.toFixed(1) : fmt(R)} times the Sun across (estimated from its light)`], ['Its light left it', `${fmt(ly)} years before it reaches Earth`]];
  }
  $('fcName').textContent = targetName(t); $('fcKind').textContent = kind; $('fcFact').textContent = fact;
  $('fcRows').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('flyCard').hidden = false;
}

/* ---------- autopilot: a logarithmic glide, fast across the gaps and gentle on arrival ---------- */
function travel(t) {
  const tp = targetPos(t, new THREE.Vector3()), r = targetR(t);
  const stand = t.type === 'body' ? r * (t.key === 'sun' ? 5 : t.key === 'saturn' ? 6 : 3.2) : Math.max(r * 8, 0.02);
  const fromT = ship.clone().sub(tp); let d0 = fromT.length(); if (d0 < 1e-12) { fromT.set(0, 0, 1); d0 = stand * 2; }
  // arrive on the lit side for planets
  let endDir = fromT.clone().normalize();
  if (t.type === 'body' && t.key !== 'sun') { const lit = tp.clone().negate().normalize(); endDir = endDir.lerp(lit, 0.75).normalize(); }
  const ratio = Math.max(1.0001, d0 / stand), dur = Math.min(11, 2.6 + Math.log10(ratio) * 0.9);
  const q0 = camera.quaternion.clone();
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), tp.clone().sub(ship), camera.up);
  const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
  auto = { t, tp, d0, d1: stand, dir0: fromT.normalize(), dir1: endDir, q0, q1, start: performance.now(), dur: dur * 1000 };
  vel.set(0, 0, 0); target = t;
}
function stepAuto(now) {
  const a = auto, k = Math.min(1, (now - a.start) / a.dur);
  const turn = Math.min(1, k / 0.22), et = turn < 0.5 ? 2 * turn * turn : 1 - Math.pow(-2 * turn + 2, 2) / 2;
  const mv = k < 0.1 ? 0 : (k - 0.1) / 0.9, e = mv < 0.5 ? 4 * mv * mv * mv : 1 - Math.pow(-2 * mv + 2, 3) / 2;
  const d = Math.exp(Math.log(a.d0) + (Math.log(a.d1) - Math.log(a.d0)) * e);
  const dir = a.dir0.clone().lerp(a.dir1, e).normalize();
  ship.copy(a.tp).addScaledVector(dir, d);
  // keep facing the target as you arrive
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), a.tp.clone().sub(ship), camera.up);
  const qT = new THREE.Quaternion().setFromRotationMatrix(m);
  camera.quaternion.copy(a.q0).slerp(qT, et);
  if (k >= 1) auto = null;
}

/* ---------- controls: drag to look, throttle to fly ---------- */
function bindControls() {
  const cv = renderer.domElement; let drag = null;
  const look = (dx, dy) => {
    const s = 0.0032 * (camera.fov / 60);
    camera.rotateOnAxis(new THREE.Vector3(0, 1, 0), -dx * s); camera.rotateOnAxis(new THREE.Vector3(1, 0, 0), -dy * s);
  };
  const pts = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { x: e.clientX, y: e.clientY, moved: 0, btn: e.button }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId); const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); input.wheel += (d - pinch) * 0.02; pinch = d; return; }
    if (drag) drag.moved += Math.abs(dx) + Math.abs(dy);
    if (auto) return;
    if (drag && drag.btn === 2) { input.wheel += -dy * 0.03; return; } // right-drag: up/down to fly
    look(dx, dy);
  });
  const up = e => { const wasTap = drag && drag.moved < 6 && pts.size === 1; pts.delete(e.pointerId); if (wasTap) pick(e.clientX, e.clientY); drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); drag = null; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); input.wheel += -Math.sign(e.deltaY) * Math.min(3, Math.abs(e.deltaY) / 60); }, { passive: false });
  // throttle pad
  const pad = $('flyPad'), knob = $('flyKnob'); let padId = null;
  const setPad = v => { input.pad = Math.max(-1, Math.min(1, v)); knob.style.transform = `translate(-50%, ${-input.pad * 58}px)`; pad.setAttribute('aria-valuenow', input.pad.toFixed(2)); pad.classList.toggle('on', input.pad !== 0); };
  const padMove = e => { const r = pad.getBoundingClientRect(); setPad(((r.top + r.height / 2) - e.clientY) / (r.height / 2 - 22)); };
  pad.addEventListener('pointerdown', e => { padId = e.pointerId; pad.setPointerCapture(e.pointerId); padMove(e); if (auto) auto = null; });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padMove(e); });
  const padEnd = () => { padId = null; setPad(0); };
  pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);
  pad.addEventListener('keydown', e => { if (e.key === 'ArrowUp') setPad(input.pad + 0.25); if (e.key === 'ArrowDown') setPad(input.pad - 0.25); if (e.key === '0') setPad(0); });
  // keys
  const keys = {};
  addEventListener('keydown', e => {
    if (!active || e.target.matches('input, select, textarea')) return;
    keys[e.code] = true; if (['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) { e.preventDefault(); if (auto) auto = null; }
    if (e.code === 'Escape') { sel = null; $('flyCard').hidden = true; }
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  input.keys = keys;
}
function pick(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
  let best = null, bd = 28;
  for (const L of labelTargets) { const dd = Math.hypot(L.x - x, L.y - y); if (dd < bd) { bd = dd; best = L.t; } }
  if (best) showCard(best);
}

/* ---------- labels ---------- */
const pool = []; let labelTargets = [];
function label(i) { if (!pool[i]) { const el = document.createElement('button'); el.className = 'fly__label'; el.addEventListener('click', () => { const t = el._t; if (t) { showCard(t); } }); labelsEl.appendChild(el); pool[i] = el; } return pool[i]; }
const tv = new THREE.Vector3();
function project(rel) { tv.copy(rel).applyMatrix4(camera.matrixWorldInverse); if (tv.z > 0) return null; tv.applyMatrix4(camera.projectionMatrix); if (Math.abs(tv.x) > 1.05 || Math.abs(tv.y) > 1.05) return null; return { x: (tv.x + 1) / 2 * host.clientWidth, y: (1 - tv.y) / 2 * host.clientHeight }; }
let brightIdx = [];
function updateLabels() {
  let k = 0; labelTargets = [];
  const put = (txt, rel, t, cls) => { const s = project(rel); if (!s) return; const el = label(k++); el.textContent = txt; el.className = 'fly__label ' + (cls || ''); el._t = t; el.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`; el.hidden = false; labelTargets.push({ x: s.x, y: s.y, t }); };
  const fromSun = ship.length();
  for (const key in bodies) {
    if (key === 'moon' && ship.distanceTo(bodies.earth.pos) > 0.3) continue;
    if (key !== 'sun' && fromSun > 400) continue;
    const rel = bodies[key].pos.clone().sub(ship);
    put(BODY[key].n.replace('The ', ''), rel, { type: 'body', key }, 'body' + (sel && sel.key === key ? ' sel' : ''));
  }
  const w = new THREE.Vector3(), discs = [], fpx = host.clientHeight / (2 * Math.tan(camera.fov * D2R / 2));
  for (const key in bodies) { const rel = bodies[key].pos.clone().sub(ship), d = rel.length(), sc = project(rel); if (sc) discs.push([sc.x, sc.y, bodies[key].r / d * fpx * 1.1]); }
  const hidden = s => discs.some(([x, y, r]) => r > 4 && Math.hypot(s.x - x, s.y - y) < r);
  for (const i of brightIdx) { starWorld(i, w); const rel = w.sub(ship); const sc = project(rel); if (!sc || hidden(sc)) continue; put(starName(i), rel, { type: 'star', i }, sel && sel.i === i ? 'sel' : ''); }
  if (sel && sel.type === 'star' && !brightIdx.includes(sel.i)) { starWorld(sel.i, w); put(starName(sel.i) || 'A star', w.sub(ship), sel, 'sel'); }
  for (let j = k; j < pool.length; j++) pool[j].hidden = true;
}
// which named stars look bright from where you are (refreshed now and then)
function refreshBright() {
  const list = [], w = new THREE.Vector3(); let nd = Infinity, ni = -1;
  for (let i = 0; i < STARS.length; i++) {
    starWorld(i, w); const d = w.distanceTo(ship); if (d < nd) { nd = d; ni = i; }
    if (!starName(i)) continue;
    const m = starAbs[i] + 5 * Math.log10(Math.max(d / PC, 1e-7) / 10);
    if (m < 2.3) list.push([m, i]);
  }
  list.sort((a, b) => a[0] - b[0]); brightIdx = list.slice(0, innerWidth < 700 ? 14 : 28).map(x => x[1]);
  nearestStar = ni; nearestStarD = nd;
}

/* ---------- the frame ---------- */
function resize() {
  if (!host) return; const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); fx.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
let tick = 0;
function nearestSurface() {
  let best = Infinity, key = null;
  for (const k in bodies) { const d = ship.distanceTo(bodies[k].pos) - bodies[k].r; if (d < best) { best = d; key = k; } }
  if (nearestStar >= 0) { const d = nearestStarD - starRadius(nearestStar); if (d < best) { best = d; key = 'star'; } }
  return { d: Math.max(best, 1e-9), key };
}
function loop(now) {
  if (!active) { raf = 0; return; }
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (tick++ % 15 === 0) refreshBright();
  const near = nearestSurface();
  // free flight: speed grows with the distance to the nearest thing, so a planet takes seconds and a star a minute
  if (auto) stepAuto(now);
  else {
    const K = input.keys || {};
    const f = input.pad + (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
    const s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), u = (K.KeyR || K.Space ? 1 : 0) - (K.KeyF ? 1 : 0);
    const boost = K.ShiftLeft || K.ShiftRight ? 6 : 1;
    const base = near.d * 0.9 * boost;
    const want = new THREE.Vector3(s, u, -f).multiplyScalar(base);
    vel.lerp(want, Math.min(1, dt * 3.5));
    if (input.wheel) { vel.z += -input.wheel * near.d * 0.9; input.wheel = 0; }
    const move = vel.clone().multiplyScalar(dt).applyQuaternion(camera.quaternion);
    ship.add(move);
    vel.multiplyScalar(f || s || u ? 1 : Math.pow(0.12, dt)); // coast to a stop
  }
  // never fly into a planet or star
  for (const k in bodies) { const b = bodies[k], d = ship.distanceTo(b.pos); if (d < b.r * 1.06) ship.copy(b.pos).addScaledVector(ship.clone().sub(b.pos).normalize(), b.r * 1.06); }
  // shift the universe so the camera stays at the origin
  world.position.copy(ship).negate();
  // spin the planets gently
  for (const k in bodies) if (k !== 'moon') bodies[k].holder.rotation.y += dt * (k === 'sun' ? 0.01 : 0.05);
  // the nearest star becomes a real ball when you are close
  if (nearestStar >= 0 && nearestStarD < 3000) {
    const R = starRadius(nearestStar), c = starCol[nearestStar];
    starWorld(nearestStar, starMesh.position); starMesh.scale.setScalar(R); starMesh.visible = true;
    starMesh.userData.ball.material.uniforms.uCol.value.setRGB(c[0], c[1], c[2]);
    starMesh.userData.halo.material.color.setRGB(c[0], c[1], c[2]);
    starPts.material.uniforms.uHide.value = nearestStarD < 200 ? nearestStar : -1;
  } else { starMesh.visible = false; starPts.material.uniforms.uHide.value = -1; }
  // dots that mark far-off planets fade as the real ball grows
  for (const k in bodies) { const b = bodies[k], d = ship.distanceTo(b.pos), px = (b.r / d) * host.clientHeight / (2 * Math.tan(camera.fov * D2R / 2)); b.dot.material.opacity = px > 3 ? 0 : 1; b.dot.visible = !(k === 'moon' && d > 0.3) && !(k !== 'sun' && ship.length() > 400); if (b.orbit) b.orbit.material.opacity = ship.length() > 400 ? 0.12 : near.d < 0.02 ? 0.1 : 0.32; }
  fx.render();
  if (tick % 2 === 0) updateLabels();
  if (tick % 6 === 0) hud(near);
  raf = requestAnimationFrame(loop);
}
let cardTick = 0;
function hud(near) {
  if (sel && !$('flyCard').hidden && (++cardTick % 5 === 0)) showCard(sel);
  const sp = auto ? null : vel.length();
  let speedTxt, cTxt;
  if (auto) { speedTxt = 'Autopilot'; cTxt = ` to ${targetName(auto.t)}`; }
  else { const kms = sp * AU_KM; speedTxt = kms < 1 ? `${(kms * 1000).toFixed(0)} m/s` : `${fmt(kms)} km/s`; const xc = sp / C; cTxt = xc >= 0.01 ? ` · ${xc < 10 ? xc.toFixed(2) : fmt(xc)}× the speed of light` : ''; }
  $('flySpeed').textContent = speedTxt; $('flySpeedC').textContent = cTxt;
  const nm = near.key === 'star' ? (starName(nearestStar) || 'a star') : BODY[near.key].n;
  $('flyNear').textContent = `Nearest: ${nm.replace(/^The /, 'the ').replace(/^./, c => c.toUpperCase())}, ${distText(near.d)} away`;
  const ds = ship.length();
  $('flySun').textContent = ds < 2000 ? `Sunlight takes ${lightTime(ds)} to reach you` : `The Sun is ${distText(ds)} away: just one star among many`;
}
