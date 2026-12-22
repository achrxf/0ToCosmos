// Fly free, the far places: big moons, Pluto, Voyager 1, nebulae, the central black hole, the Milky Way from outside, and Andromeda.
import * as THREE from 'three';
import { imageTexture, glowTexture } from './planets.js';
import { julian } from './ephem.js';
const D = Math.PI / 180;

/* ---------- moons and Pluto (radius and distance in km) ---------- */
export const MOONS = {
  io: { n: 'Io', of: 'jupiter', r: 1822, d: 421800, kind: 'Moon of Jupiter', day: '42 hours, one trip round Jupiter', fact: 'The most volcanic place in the solar system: over 400 active volcanoes, some throwing lava hundreds of kilometres high. Jupiter’s gravity kneads it like dough.' },
  europa: { n: 'Europa', of: 'jupiter', r: 1561, d: 671100, kind: 'Moon of Jupiter', day: '3.6 days', fact: 'Under its cracked ice there is probably an ocean with more water than all of Earth’s seas. NASA’s Europa Clipper is on its way and arrives in 2030.' },
  ganymede: { n: 'Ganymede', of: 'jupiter', r: 2634, d: 1070400, kind: 'Moon of Jupiter', day: '7.2 days', fact: 'The largest moon of all, bigger than the planet Mercury, and the only moon with its own magnetic field.' },
  callisto: { n: 'Callisto', of: 'jupiter', r: 2410, d: 1882700, kind: 'Moon of Jupiter', day: '16.7 days', fact: 'One of the most heavily cratered surfaces known. Almost nothing has changed there for four billion years.' },
  titan: { n: 'Titan', of: 'saturn', r: 2575, d: 1221900, air: 0xffb257, kind: 'Moon of Saturn', day: '16 days', fact: 'The only moon with thick air, and the only other world with rain, rivers and seas. They are liquid methane, at −179 °C. The Huygens probe landed here in 2005.' },
  triton: { n: 'Triton', of: 'neptune', r: 1353, d: 354800, kind: 'Moon of Neptune', day: '5.9 days', fact: 'It circles Neptune backwards, so it was probably captured from the Kuiper belt. Geysers of nitrogen shoot 8 km up from its ice.' },
  pluto: { n: 'Pluto', of: 'sun', r: 1188, at: pluto, kind: 'Dwarf planet', day: '6.4 Earth days', fact: 'It has a heart: a plain of nitrogen ice as wide as Texas, seen when New Horizons flew past in 2015. Pluto was called a planet from 1930 to 2006.' },
};
// Jupiter's moons: mean longitudes, good to about a degree; the others have no real phase here
const L0 = { io: [106.07947, 203.48895579], europa: [175.72938, 101.37472473], ganymede: [120.55434, 50.31760915], callisto: [84.44868, 21.57107087], titan: [40, 22.577], triton: [200, -61.257] };
export function moonAngle(k, date) { const [a, n] = L0[k]; return ((a + n * (julian(date) - 2443000.5)) % 360) * D; }
function pluto(date) { // JPL approximate elements
  const T = (julian(date) - 2451545) / 36525, a = 39.48211675 - 0.00031596 * T, e = 0.2488273 + 0.0000517 * T, I = 17.14001206 * D, L = 238.92903833 + 145.20780515 * T, w0 = 224.06891629 - 0.04062942 * T, O = (110.30393684 - 0.01183482 * T) * D, w = w0 * D - O, M = ((L - w0) % 360) * D;
  let E = M; for (let i = 0; i < 9; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E), c = Math.cos, s = Math.sin;
  return [(c(w) * c(O) - s(w) * s(O) * c(I)) * x + (-s(w) * c(O) - c(w) * s(O) * c(I)) * y, (c(w) * s(O) + s(w) * c(O) * c(I)) * x + (-s(w) * s(O) + c(w) * c(O) * c(I)) * y, s(w) * s(I) * x + c(w) * s(I) * y];
}
/* surfaces drawn in code, after spacecraft pictures */
const STYLE = {
  io: { base: [232, 205, 96], dark: [150, 84, 30], light: [255, 244, 196], f: 3.2, spots: [150, '#3a2010', 0.0012, 0.0065, 'rgba(200,84,34,0.55)'] }, europa: { base: [222, 212, 196], dark: [160, 128, 100], light: [250, 248, 242], f: 2.2, cracks: [70, 'rgba(140,72,40,0.5)'] },
  ganymede: { base: [140, 126, 112], dark: [78, 70, 64], light: [204, 196, 186], f: 4, cracks: [26, 'rgba(210,204,196,0.28)'], spots: [90, 'rgba(240,238,232,0.7)', 0.002, 0.008] }, callisto: { base: [92, 80, 70], dark: [48, 42, 38], light: [130, 116, 102], f: 6, spots: [900, 'rgba(226,220,208,0.6)', 0.0008, 0.0045] },
  titan: { base: [222, 160, 70], dark: [198, 134, 54], light: [240, 188, 104], f: 1.1 }, triton: { base: [214, 190, 180], dark: [168, 150, 146], light: [240, 226, 218], f: 5, spots: [60, 'rgba(70,50,50,0.4)', 0.002, 0.01] }, pluto: { base: [190, 158, 126], dark: [82, 46, 32], light: [234, 214, 186], f: 2.6, heart: true },
};
export function moonTexture(k) {
  const S = STYLE[k], W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), I = x.createImageData(W, H); let sd = 7 + k.length * 131 + k.charCodeAt(0); const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, ox = rnd() * 50;
  const hs = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); }, sm = t => t * t * (3 - 2 * t);
  const n3 = (a, b, c) => { const i = Math.floor(a), j = Math.floor(b), l = Math.floor(c), u = sm(a - i), v = sm(b - j), w = sm(c - l), m = (p, q, t) => p + (q - p) * t; return m(m(m(hs(i, j, l), hs(i + 1, j, l), u), m(hs(i, j + 1, l), hs(i + 1, j + 1, l), u), v), m(m(hs(i, j, l + 1), hs(i + 1, j, l + 1), u), m(hs(i, j + 1, l + 1), hs(i + 1, j + 1, l + 1), u), v), w); };
  for (let y = 0; y < H; y++) { const la = (0.5 - y / H) * Math.PI, cy = Math.cos(la), sy = Math.sin(la); for (let i = 0; i < W; i++) { const lo = i / W * 6.28318, a = Math.cos(lo) * cy * S.f + ox, b = sy * S.f + ox, c = Math.sin(lo) * cy * S.f; let v = 0, q = 0.5, g = 1; for (let o = 0; o < 6; o++) { v += n3(a * g, b * g, c * g) * q; q *= 0.5; g *= 2.07; } if (k === 'titan') v = 0.5 + (v - 0.5) * 0.5 + sy * 0.05; const t = (v - 0.5) * 2.6, C = t < 0 ? S.dark : S.light, w = Math.min(1, Math.abs(t)), p = (y * W + i) * 4; for (let z = 0; z < 3; z++) I.data[p + z] = S.base[z] + (C[z] - S.base[z]) * w; I.data[p + 3] = 255; } }
  x.putImageData(I, 0, 0); const at = () => { const la = Math.asin(rnd() * 2 - 1); return [rnd() * W, (0.5 - la / Math.PI) * H, 1 / Math.max(0.25, Math.cos(la))]; };
  if (S.cracks) { x.strokeStyle = S.cracks[1]; for (let i = 0; i < S.cracks[0]; i++) { let [px, py] = at(), a = rnd() * 6.28; x.lineWidth = 0.6 + rnd() * 2; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 46; s++) { a += (rnd() - 0.5) * 0.24; px += Math.cos(a) * 7; py += Math.sin(a) * 5; x.lineTo(px, py); } x.stroke(); } }
  if (S.spots) { const [n, col, lo, hi, halo] = S.spots; for (let i = 0; i < n; i++) { const [px, py, st] = at(), r = (lo + (hi - lo) * rnd() ** 3) * W; if (halo && rnd() < 0.14) { const g = x.createRadialGradient(px, py, r, px, py, r * 4.5); g.addColorStop(0, halo); g.addColorStop(1, 'rgba(200,84,34,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r * 4.5 * st, r * 4.5, 0, 0, 7); x.fill(); } x.fillStyle = col; x.beginPath(); x.ellipse(px, py, r * st, r, 0, 0, 7); x.fill(); } }
  if (S.heart) { x.fillStyle = 'rgba(248,240,226,0.94)'; x.filter = 'blur(5px)'; x.translate(W * 0.5, H * 0.42); x.scale(1.25, 1); x.beginPath(); x.moveTo(0, 84); x.bezierCurveTo(-96, 20, -84, -58, -34, -56); x.bezierCurveTo(-10, -55, 0, -34, 0, -24); x.bezierCurveTo(0, -34, 12, -58, 38, -52); x.bezierCurveTo(88, -42, 84, 26, 0, 84); x.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
}

/* ---------- far places. Sizes and distances in light-years ---------- */
const VOY = () => 173.1 + 3.57 * (Date.now() / 3.15576e10 + 1970 - 2026.87); // AU: passed one light-day in November 2026, moving 3.6 AU a year
const KMLY = 9.4607e12;
export const DEEP = {
  voyager: { n: 'Voyager 1', ra: 257.9, dec: 12.3, au: VOY, r: 0.6 / KMLY, stand: 2.1 / KMLY, near: 60 / KMLY, see: 0.02, kind: 'Space probe, launched in 1977', fact: 'The most distant thing humans have ever made. It carries a golden record with greetings in 55 languages, music, and the sound of a kiss, in case anyone finds it.', rows: [['Drawn', '100 times too big, so you can see it'], ['Speed', '61,000 km/h away from the Sun'], ['Next star', 'It drifts past one in about 40,000 years']] },
  orion: { n: 'The Orion Nebula', short: 'Orion Nebula', ra: 83.82, dec: -5.39, ly: 1344, r: 12, stand: 26, near: 12, see: 3500, soft: true, kind: 'A cloud where stars are born', fact: 'Four hot young stars in the middle, the Trapezium, light up the whole cloud. You can see it with your own eyes from Earth: the fuzzy “star” in Orion’s sword, below the belt.', rows: [['Size', '24 light-years across'], ['Enough gas for', 'about 2,000 Suns']] },
  crab: { n: 'The Crab Nebula', short: 'Crab Nebula', ra: 83.63, dec: 22.01, ly: 6500, r: 5.5, stand: 13, near: 8, see: 9000, soft: true, kind: 'What is left of an exploded star', fact: 'In July 1054 astronomers in China saw a “guest star” bright enough to see by day. This is its wreck, still flying apart at 1,500 km/s. In its heart a dead star spins 30 times a second.', rows: [['Size', '11 light-years across'], ['Exploded', 'seen in the year 1054']] },
  sgra: { n: 'Sagittarius A*', ra: 266.417, dec: -29.008, ly: 26700, r: 1.27e7 / KMLY, stand: 2.9e8 / KMLY, near: 9e8 / KMLY, see: 7e4, kind: 'The black hole at the centre of our galaxy', fact: 'Its real disc is thin and faint; the glow here is turned up so you can see it. The bright arch over the top is the far side of the disc: gravity bends its light up and over. The first real picture came in 2022.', rows: [['Weighs', '4.3 million Suns'], ['Size', '25 million km across']] },
  outside: { n: 'Above the Milky Way', ra: 266.417, dec: -29.008, ly: 26700, r: 2e4, stand: 1.05e5, near: 0, see: 0, ghost: true, from: 'pole', kind: 'Our galaxy, from outside', fact: 'Nobody has ever been here: this picture is pieced together from inside, like drawing a map of a forest while standing among the trees. The Sun is in a quiet spot about halfway out.', rows: [['Size', 'about 100,000 light-years across'], ['Stars', 'a few hundred billion']] },
  andromeda: { n: 'The Andromeda Galaxy', short: 'Andromeda', ra: 10.685, dec: 41.27, ly: 2.5e6, r: 7.6e4, stand: 1.9e5, near: 4e5, see: 9e6, soft: true, kind: 'The nearest big galaxy', fact: 'The light reaching Earth from here tonight left when our ancestors had just begun making stone tools. In four or five billion years it may merge with the Milky Way, or just miss: recent work puts it near a coin toss.', rows: [['Size', 'about 150,000 light-years across'], ['Stars', 'about a trillion']] },
};
const NOISE = `float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm(vec3 p){ return n3(p) * 0.52 + n3(p * 2.03 + 7.1) * 0.27 + n3(p * 4.1 + 3.7) * 0.14 + n3(p * 8.3) * 0.07; }`;
// a glowing cloud you can fly through: light is added up along each line of sight inside a ball
function nebula(kind, steps) {
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3() }, uA: { value: 1 }, uT: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uA; varying vec3 vP; ${NOISE}
      vec4 med(vec3 p){ float r = length(p); ${kind === 'crab' ? `
          float edge = 0.86 + 0.3 * (fbm(p * 2.6 + 4.0) - 0.5); float shell = smoothstep(edge, edge - 0.16, r); vec3 w = p + 0.22 * (vec3(n3(p * 3.0), n3(p * 3.0 + 5.0), n3(p * 3.0 + 9.0)) - 0.5);
          float f = 1.0 - abs(n3(w * 6.5) * 2.0 - 1.0), f2 = 1.0 - abs(n3(w * 13.0 + 3.0) * 2.0 - 1.0); f = pow(f, 9.0) + 0.7 * pow(f2, 10.0); f *= shell * smoothstep(0.12, 0.6, r); float g = n3(w * 7.0 + 9.0);
          vec3 c = mix(vec3(1.0, 0.3, 0.12), vec3(1.0, 0.62, 0.3), g); c = mix(c, vec3(0.3, 0.95, 0.7), smoothstep(0.66, 0.8, g) * 0.8); return vec4(c * f * 0.95 + vec3(0.3, 0.46, 0.95) * 0.1 * shell * exp(-r * r * 2.6), f * 1.6 + shell * 0.12);` : `
          vec3 w = p + 0.35 * (vec3(n3(p * 2.1), n3(p * 2.1 + 5.0), n3(p * 2.1 + 9.0)) - 0.5); float f = fbm(w * 2.7 + 1.3); float bowl = smoothstep(0.18, 0.62, length(p - vec3(0.12, 0.1, 0.1))); float e = smoothstep(1.0, 0.45, r + (f - 0.5) * 0.9); float d = smoothstep(0.46, 0.78, f) * e * mix(0.25, 1.0, bowl); float light = 1.0 / (0.3 + 2.6 * dot(p, p));
          vec3 c = mix(vec3(1.0, 0.3, 0.45), vec3(1.0, 0.62, 0.5), smoothstep(0.55, 0.75, f)); c = mix(c, vec3(0.32, 0.86, 0.95), exp(-r * r * 7.0) * 0.75); c = mix(c, vec3(0.45, 0.42, 1.0), smoothstep(0.55, 1.0, r) * 0.6); float dark = smoothstep(0.52, 0.66, fbm(w * 3.7 + 20.0)) * e; return vec4(c * d * light * 0.95, d * 1.5 + dark * 5.0);`} }
      void main(){ vec3 d = normalize(vP - uC); float b = dot(uC, d), c = dot(uC, uC) - 1.0, q = b * b - c; if (q < 0.0) discard; q = sqrt(q); float t0 = max(-b - q, 0.0), t1 = -b + q; if (t1 < t0) discard;
        float n = ${steps}.0, st = (t1 - t0) / n, t = t0 + st * h3(vec3(gl_FragCoord.xy, 1.0)); vec3 col = vec3(0.0); float tr = 1.0;
        for (int i = 0; i < ${steps}; i++) { vec4 m = med(uC + d * t); col += tr * m.rgb * st * 2.6; tr *= exp(-m.a * st * 2.2); if (tr < 0.03) break; t += st; } gl_FragColor = vec4(col * uA, (1.0 - tr) * uA);
        #include <tonemapping_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.02, 48, 32), m); mesh.frustumCulled = false; mesh.renderOrder = 3; return mesh;
}
// the black hole: light paths are bent step by step, on a card that always faces you
function hole(steps) {
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3(0, 0, 22) }, uT: { value: 0 }, uTex: { value: imageTexture('accretion-disc.jpg') } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vL; uniform vec3 uC; void main(){ vec3 z = normalize(uC), x = normalize(cross(vec3(0.0, 1.0, 0.001), z)), y = cross(z, x); vL = (x * position.x + y * position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(vL, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uT; uniform sampler2D uTex; varying vec3 vL;
      void main(){ vec3 p = uC, v = normalize(vL - uC); float tb = -dot(p, v); p += v * max(0.0, tb - 15.0); vec3 L = cross(p, v); float h2 = dot(L, L), glow = 1.0, a = 0.0; vec3 col = vec3(0.0);
        for (int i = 0; i < ${steps}; i++) { float r = length(p); if (r < 1.0) { a = 1.0; break; } if (r > 16.5 && dot(p, v) > 0.0) break; float dt = clamp((r - 0.9) * 0.13, 0.03, 0.8); vec3 q = p; v += -1.5 * h2 * p / pow(r, 5.0) * dt; p += v * dt;
          if (q.y * p.y < 0.0) { vec3 c = mix(q, p, q.y / (q.y - p.y)); float R = length(c.xz); if (R > 2.6 && R < 12.0) { float an = atan(c.z, c.x), sp = uT * 1.5 / pow(R / 3.0, 1.5); vec2 uv = vec2(cos(an - sp), sin(an - sp)) * (3.0 + (R - 2.6) * 0.745) / 10.0; vec3 k = texture2D(uTex, uv * 0.5 + 0.5).rgb; float dop = clamp(1.0 + 0.5 * dot(normalize(vec3(-c.z, 0.0, c.x)), -normalize(v)), 0.4, 1.7); k *= pow(dop, 2.2) * 1.5 * smoothstep(12.0, 8.0, R); col += (1.0 - a) * k; a += (1.0 - a) * min(1.0, max(k.r, k.g) * 0.75); } } }
        float edge = 1.0 - smoothstep(12.0, 14.5, length(vL)); gl_FragColor = vec4(col * edge, a * edge); }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(29, 29), m); mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
}
function probe() { // Voyager 1, about 4 m of dish and booms; one unit is a kilometre / 270
  const g = new THREE.Group(), M = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.35, emissive: c, emissiveIntensity: 0.16 + e, side: THREE.DoubleSide }), white = M(0xe9e6de), grey = M(0x8a8d94), gold = M(0xd9a441, 0.15);
  const pr = []; for (let i = 0; i <= 14; i++) pr.push(new THREE.Vector2(i / 14 * 0.5, (i / 14) ** 2 * 0.17)); const dish = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), white); g.add(dish);
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.13, 10), grey); bus.position.y = -0.09; g.add(bus); const rec = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 32), gold); rec.rotation.z = Math.PI / 2; rec.position.set(0.235, -0.09, 0); g.add(rec);
  const rod = (a, b, r, m) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(c); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  rod(V(0, -0.09, 0), V(-1.9, -0.2, 0.2), 0.008, white); rod(V(0, -0.09, 0), V(0.75, -0.2, -0.1), 0.014, grey); rod(V(0, -0.12, 0), V(0.3, -1.4, 1.1), 0.004, white); rod(V(0, -0.12, 0), V(0.3, -1.4, -1.1), 0.004, white); for (let i = 0; i < 3; i++) { rod(V(-0.42 - i * 0.12, -0.11, 0.05), V(-0.42 - i * 0.12, -0.3, 0.05), 0.045, grey); } rod(V(0, 0.02, 0), V(0, 0.3, 0), 0.02, grey); for (let i = 0; i < 3; i++) { const a = i * 2.094; rod(V(Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3), V(0, 0.3, 0), 0.005, grey); }
  const cam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), white); cam.position.set(0.8, -0.2, -0.1); g.add(cam); g.rotation.set(0.9, 0.3, 0.35); return g;
}
function galaxy(file, ly, seed, n) { // a rendered disc plus a haze of points that gives it thickness; radius 1
  const g = new THREE.Group(), tex = imageTexture(file), mats = []; for (const [y, o] of [[0, 1], [0.012, 0.3], [-0.012, 0.3]]) { const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); m.userData.o = o; mats.push(m); const p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), m); p.rotation.x = -Math.PI / 2; p.position.y = y; g.add(p); }
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, G = () => (r() + r() + r() + r() - 2) * 0.9, P = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const core = i < n * 0.3, d = core ? Math.abs(G()) * 0.16 : Math.min(1.05, 0.1 - Math.log(1 - r() * 0.985) * 0.24), a = r() * 6.283, y = core ? G() * 0.07 : G() * 0.014; P.set([Math.cos(a) * d, y, Math.sin(a) * d], i * 3); const k = Math.min(1, d * 2.4), b = 0.3 + r() * 0.7; C.set([(1 - 0.35 * k) * b, (0.86 - 0.1 * k) * b, (0.62 + 0.38 * k) * b], i * 3); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); const pm = new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }); pm.userData.o = 0.3; mats.push(pm); const pt = new THREE.Points(q, pm); g.add(pt);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,232,196,1)', 'rgba(255,210,150,0)'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0.5 })); core.material.userData.o = 0.5; core.scale.setScalar(0.5); mats.push(core.material); g.add(core);
  g.traverse(o => { o.frustumCulled = false; o.renderOrder = 1; }); g.scale.setScalar(ly / 2 * 63241.077); return { g, fade: a => { g.visible = a > 0.01; mats.forEach(m => { m.opacity = m.userData.o * a; }); } };
}

export function buildDeep(world, { LY, AU_KM, unit, phone }) {
  const at = {}, V = (ra, dec) => new THREE.Vector3(...unit(ra, dec)); for (const k in DEEP) { const x = DEEP[k]; at[k] = V(x.ra, x.dec).multiplyScalar(x.au ? x.au() : x.ly * LY); }
  const pole = V(192.86, 27.13), UP = new THREE.Vector3(0, 1, 0);
  const orion = nebula('orion', phone ? 22 : 44); orion.scale.setScalar(12 * LY); orion.position.copy(at.orion); const crab = nebula('crab', phone ? 22 : 40); crab.scale.set(5.5 * LY, 5.5 * LY, 5.5 * LY); crab.position.copy(at.crab);
  const trap = new THREE.Group(); [[0, 0, 0], [0.5, 0.25, 0.1], [0.2, -0.5, 0.3], [-0.4, 0.3, -0.2], [2.5, 1.6, 1], [-2.6, 1, 2], [1.4, -2.7, -1.4], [-1.6, -2, 1.4]].forEach(([x, y, z], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(170,205,255,0)'), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); s.position.set(x, y, z).multiplyScalar(LY * 0.8); s.scale.setScalar(LY * (i < 4 ? 0.8 : 0.5)); s.renderOrder = 5; trap.add(s); }); trap.position.copy(at.orion);
  const pulsar = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,255,255,1)', 'rgba(190,215,255,0)'), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); pulsar.position.copy(at.crab); pulsar.scale.setScalar(LY * 0.5); pulsar.renderOrder = 5;
  const bh = hole(phone ? 110 : 190); bh.scale.setScalar(DEEP.sgra.r * LY); bh.position.copy(at.sgra); bh.quaternion.setFromUnitVectors(UP, pole.clone().add(new THREE.Vector3(0.12, 0.2, 0)).normalize());
  const S2 = new THREE.Group(); let q = 5; const rr = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 120; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pulsar.material.map, color: [0xbfd6ff, 0xffffff, 0xffd9a8][i % 3], blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, sizeAttenuation: false })); s.position.set(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize().multiplyScalar((0.004 + rr() ** 2 * 0.6) * LY); s.scale.setScalar(0.004 + rr() ** 6 * 0.022); s.renderOrder = 2; S2.add(s); } S2.position.copy(at.sgra);
  const v1 = probe(); v1.scale.setScalar(0.8 / AU_KM); v1.position.copy(at.voyager); const vl = new THREE.PointLight(0xffffff, 0.8, 0, 0); vl.position.copy(at.voyager).addScaledVector(at.voyager.clone().normalize(), -1e-4).add(new THREE.Vector3(5e-5, 6e-5, 0));
  const mw = galaxy('galaxy-barred.jpg', 1.0e5, 77, phone ? 9000 : 22000); mw.g.position.copy(at.sgra); mw.g.quaternion.setFromUnitVectors(UP, pole);
  const an = galaxy('galaxy-spiral.jpg', 1.5e5, 41, phone ? 9000 : 22000); an.g.position.copy(at.andromeda); const los = at.andromeda.clone().normalize(), side = new THREE.Vector3().crossVectors(los, UP).normalize(); an.g.quaternion.setFromUnitVectors(UP, side.multiplyScalar(0.96).addScaledVector(los, -0.24).normalize());
  world.add(orion, trap, crab, pulsar, bh, S2, v1, vl, mw.g, an.g);
  const L = new THREE.Vector3(), Q = new THREE.Quaternion(), local = (o, ship) => L.copy(ship).sub(o.position).applyQuaternion(Q.copy(o.quaternion).invert()).divide(o.scale);
  return {
    at, offPlane: p => Math.abs(p.clone().sub(at.sgra).dot(pole)), dir: () => pole.clone().multiplyScalar(0.82).addScaledVector(at.sgra.clone().normalize(), -0.57).normalize(),
    update(ship, cam, t, a) {
      const f = (k, near, far) => { const d = ship.distanceTo(at[k]) / LY; return d > far ? 0 : d < near ? 1 : 1 - (d - near) / (far - near); };
      for (const [m, k, R] of [[orion, 'orion', 420], [crab, 'crab', 260]]) { const v = f(k, R * 0.6, R); m.visible = v > 0; m.material.uniforms.uA.value = v; m.material.uniforms.uC.value.copy(local(m, ship)); } trap.visible = orion.visible; pulsar.visible = crab.visible; pulsar.scale.setScalar(LY * (0.42 + 0.12 * Math.abs(Math.sin(t * 6))));
      const db = ship.distanceTo(at.sgra) / LY; bh.visible = db < 0.004; if (bh.visible) { bh.material.uniforms.uC.value.copy(local(bh, ship)); bh.material.uniforms.uT.value = t; } S2.visible = db < 14; const dv = ship.distanceTo(at.voyager); v1.visible = vl.visible = dv < 1e-3;
      mw.fade(a * 0.95); const da = ship.distanceTo(at.andromeda) / LY; an.fade(da < 6e5 ? 0.95 : 0.35 + 0.6 * a);
    },
  };
}

/* ---------- streaks of light when you go fast ---------- */
export function streaks(cam) {
  const n = 260, p = new Float32Array(n * 6), c = new Float32Array(n * 6), S = Array.from({ length: n }, () => { const a = Math.random() * 6.283, r = 3 + Math.random() * 22; return [Math.cos(a) * r, Math.sin(a) * r, -Math.random() * 120]; }), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; cam.add(m); let k = 0;
  return { update(dt, _, rate, dir) { k += (rate - k) * Math.min(1, dt * 4); m.visible = k > 0.02; if (!m.visible) return; const v = 30 + 260 * k, len = 1 + 16 * k; S.forEach((s, i) => { s[2] += v * dt * dir; if (s[2] > 2) s[2] -= 122; if (s[2] < -120) s[2] += 122; const b = k * 0.6 * Math.min(1, (s[2] + 120) / 60); p.set([s[0], s[1], s[2], s[0], s[1], s[2] - len], i * 6); c.set([b * 0.8, b * 0.9, b, 0, 0, 0], i * 6); }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; } };
}

/* ---------- a low engine hum, off until asked for ---------- */
export const hum = { on: false, a: null,
  toggle() {
    if (!this.a) { const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0; out.connect(A.destination); const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.connect(out);
      for (const [f, g] of [[41, 0.5], [61.7, 0.3], [82.4, 0.16]]) { const o = A.createOscillator(), q = A.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = Math.random() * 9; q.gain.value = g * 0.35; o.connect(q).connect(lp); o.start(); }
      const b = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = l; } const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.connect(lp); s.start(); this.a = { A, out, lp }; }
    this.on = !this.on; this.a.A.resume(); this.set(0); return this.on; },
  set(r) { if (!this.a) return; const t = this.a.A.currentTime; this.a.out.gain.setTargetAtTime(this.on ? 0.05 + r * 0.16 : 0, t, 0.25); this.a.lp.frequency.setTargetAtTime(130 + r * 900, t, 0.3); },
  stop() { if (this.a) this.a.out.gain.setTargetAtTime(0, this.a.A.currentTime, 0.1); } };
