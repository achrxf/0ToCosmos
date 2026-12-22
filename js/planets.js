// Procedural planet textures drawn on a canvas (equirectangular), so no image files are needed.
import * as THREE from 'three';

function hash(x, y, z) {
  let h = x * 374761393 + y * 668265263 + z * 1274126177;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = t => t * t * (3 - 2 * t);
export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0,0,0), c(1,0,0), xf), l(c(0,1,0), c(1,1,0), xf), yf),
           l(l(c(0,0,1), c(1,0,1), xf), l(c(0,1,1), c(1,1,1), xf), yf), zf);
}
export function fbm(x, y, z, oct = 5) {
  let a = 0.5, f = 1, s = 0, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f); n += a; a *= 0.5; f *= 2.03; }
  return s / n;
}
const mix = (a, b, t) => a + (b - a) * t;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// fn(x,y,z, lat) -> [r,g,b]
function paint(w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(w, h); const d = img.data;
  for (let j = 0; j < h; j++) {
    const lat = (0.5 - j / h) * Math.PI; const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let i = 0; i < w; i++) {
      const lon = (i / w) * Math.PI * 2;
      const c = fn(cl * Math.cos(lon), sl, cl * Math.sin(lon), lat / (Math.PI / 2));
      const k = (j * w + i) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { cv, ctx };
}
function craters(ctx, w, h, n, seed, dark = 'rgba(0,0,0,0.25)', light = 'rgba(255,255,255,0.18)') {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = h * 0.1 + r() * h * 0.8, rad = 2 + Math.pow(r(), 3) * 18;
    ctx.beginPath(); ctx.ellipse(x, y, rad * 1.4, rad, 0, 0, Math.PI * 2); ctx.fillStyle = dark; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x - rad * 0.3, y - rad * 0.3, rad * 1.1, rad * 0.75, 0, 0, Math.PI * 2); ctx.strokeStyle = light; ctx.lineWidth = 1.2; ctx.stroke();
  }
}

const RECIPES = {
  sun: () => paint(512, 256, (x, y, z) => {
    const n = fbm(x * 6, y * 6, z * 6, 4); const g = fbm(x * 22, y * 22, z * 22, 2);
    return mixc(hex('#ff8a1f'), hex('#fff1a8'), Math.min(1, n * 0.9 + g * 0.5));
  }),
  mercury: () => { const p = paint(512, 256, (x, y, z) => { const n = fbm(x * 4, y * 4, z * 4); const v = 90 + n * 110; return [v, v * 0.96, v * 0.92]; }); craters(p.ctx, 512, 256, 260, 7); return p; },
  venus: () => paint(512, 256, (x, y, z, lat) => {
    const t = fbm(x * 2 + fbm(x * 3, y * 3, z * 3) * 2, y * 6, z * 2);
    return mixc(hex('#c9a15a'), hex('#f6e2b0'), t);
  }),
  earth: () => paint(512, 256, (x, y, z, lat) => {
    const n = fbm(x * 2.2 + 3, y * 2.2, z * 2.2, 6);
    let c;
    if (n > 0.53) c = mixc(hex('#3f7a3a'), hex('#a68a5a'), Math.min(1, (n - 0.53) * 6 + Math.abs(lat) * 0.4));
    else c = mixc(hex('#0b2a66'), hex('#1f5fb0'), Math.min(1, (n - 0.3) * 3));
    if (Math.abs(lat) > 0.82) c = [235, 242, 248];
    const cl = fbm(x * 4 + 9, y * 5, z * 4, 5);
    if (cl > 0.56) c = mixc(c, [255, 255, 255], Math.min(1, (cl - 0.56) * 5));
    return c;
  }),
  moon: () => { const p = paint(512, 256, (x, y, z) => { const n = fbm(x * 2.5 + 5, y * 2.5, z * 2.5); const m = n < 0.45 ? 0.55 : 1; const v = (120 + fbm(x * 9, y * 9, z * 9) * 70) * m + 20; return [v, v, v * 0.98]; }); craters(p.ctx, 512, 256, 220, 3); return p; },
  mars: () => paint(512, 256, (x, y, z, lat) => {
    const n = fbm(x * 3, y * 3, z * 3, 6);
    let c = mixc(hex('#7a2f12'), hex('#d8703b'), n * 1.25 - 0.1);
    if (Math.abs(lat) > 0.88) c = [240, 236, 230];
    return c;
  }),
  jupiter: () => { const p = paint(512, 256, (x, y, z, lat) => {
    const turb = fbm(x * 3, y * 3, z * 3, 4) * 0.35;
    const b = Math.sin((lat + turb * 0.25) * 22) * 0.5 + 0.5;
    const c = mixc(hex('#a9784f'), hex('#f2e3c6'), b);
    return mixc(c, hex('#d9b48a'), fbm(x * 8, y * 30, z * 8, 3) * 0.4);
  }); p.ctx.fillStyle = 'rgba(190,80,50,0.85)'; p.ctx.beginPath(); p.ctx.ellipse(330, 168, 22, 11, 0, 0, Math.PI * 2); p.ctx.fill(); return p; },
  saturn: () => paint(512, 256, (x, y, z, lat) => {
    const b = Math.sin((lat + fbm(x * 2, y * 2, z * 2) * 0.05) * 18) * 0.5 + 0.5;
    return mixc(hex('#c8a86c'), hex('#f3e2b4'), b);
  }),
  neptune: () => { const p = paint(512, 256, (x, y, z, lat) => {
    const b = Math.sin((lat + fbm(x * 3, y * 3, z * 3) * 0.08) * 12) * 0.5 + 0.5;
    return mixc(hex('#1b3fa8'), hex('#4f86e8'), b * 0.8 + fbm(x * 6, y * 6, z * 6) * 0.2);
  }); p.ctx.fillStyle = 'rgba(10,20,70,0.8)'; p.ctx.beginPath(); p.ctx.ellipse(200, 165, 18, 9, 0, 0, Math.PI * 2); p.ctx.fill(); return p; },
};

const cache = {};
const loader = new THREE.TextureLoader();
const base = new URL('../img/planets/', import.meta.url).href;
const FILES = { sun: 'sun', mercury: 'mercury', venus: 'venus', earth: 'earth', moon: 'moon', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune' };
const NORMALS = { earth: 1.2, moon: 1.6, mars: 1.4, mercury: 1.6, venus: 0.6 };
function tex(file, srgb = true) {
  if (!cache[file]) {
    const t = loader.load(base + file); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    cache[file] = t;
  }
  return cache[file];
}
/* real surface maps (Solar System Scope, CC BY 4.0); unknown names fall back to the drawn recipes */
export function planetTexture(name) {
  if (FILES[name]) return tex(FILES[name] + '.jpg');
  if (!cache[name]) {
    const { cv } = RECIPES[name]();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    cache[name] = t;
  }
  return cache[name];
}
/* a lit material with relief where a normal map exists */
export function planetMaterial(name, opts = {}) {
  if (name === 'sun') return new THREE.MeshBasicMaterial({ map: planetTexture('sun'), color: 0xfff2dd });
  const m = new THREE.MeshStandardMaterial({ map: planetTexture(name), roughness: name === 'earth' ? 0.75 : 0.95, metalness: 0, ...opts });
  if (NORMALS[name]) { m.normalMap = tex(name + '_normal.jpg', false); m.normalScale.set(NORMALS[name], NORMALS[name]); }
  if (name === 'earth') { m.roughnessMap = tex('earth_spec.jpg', false); m.roughness = 1; }
  return m;
}
/* Earth's clouds as a slightly larger transparent shell */
export function cloudShell(radius) {
  const m = new THREE.MeshStandardMaterial({ map: tex('earth_clouds.png'), transparent: true, depthWrite: false, roughness: 1 });
  return new THREE.Mesh(new THREE.SphereGeometry(radius * 1.012, 96, 64), m);
}
/* a thin glowing rim of atmosphere, brightest on the sunlit edge */
export function atmosphere(radius, color = 0x6fb0ff, strength = 1) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uS: { value: strength } },
    vertexShader: `#include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz);
      vW = normalize((modelMatrix * vec4(position,1.0)).xyz - (modelMatrix * vec4(0.,0.,0.,1.)).xyz); gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>
    uniform vec3 uC; uniform float uS; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main(){
      #include <logdepthbuf_fragment>
      float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0);
      gl_FragColor = vec4(uC * f * uS * 1.6, f * uS); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius * 1.035, 64, 48), mat);
}
/* Saturn's rings from a measured brightness profile */
export function ringMesh(inner = 1.3, outer = 2.3) {
  const geo = new THREE.RingGeometry(inner, outer, 192, 1);
  const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5); }
  const mat = new THREE.MeshStandardMaterial({ map: tex('saturn_ring.png'), transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2;
  return m;
}
/* the real sky as a backdrop sphere */
export function skyDome(radius = 900, brightness = 0.55) {
  const t = loader.load(new URL('../img/starfield.jpg', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, color: new THREE.Color(brightness, brightness, brightness), depthWrite: false }));
  m.renderOrder = -1; return m;
}
/* image texture helper for Blender renders */
export function imageTexture(file) { const t = loader.load(new URL('../img/' + file, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/* A soft round sprite texture for glows and star points */
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); const a0 = +inner.match(/([\d.]+)\)$/)[1];
  for (let k = 0; k <= 16; k++) { const x = k / 16, f = Math.pow(1 - x, 2.4) * (1 / (1 + 5 * x)) ; g.addColorStop(x, k === 16 ? outer : inner.replace(/[\d.]+\)$/, (a0 * f).toFixed(4) + ')')); }
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Starfield: points on a big sphere */
export function starfield(n = 4000, radius = 400, seed = 3) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
  const tints = [[1, 1, 1], [0.75, 0.85, 1], [1, 0.9, 0.75], [1, 0.8, 0.85]];
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, rr = Math.sqrt(1 - u * u);
    pos.set([radius * rr * Math.cos(th), radius * u, radius * rr * Math.sin(th)], i * 3);
    const t = tints[Math.floor(r() * tints.length)]; const b = 0.4 + r() * 0.6;
    col.set([t[0] * b, t[1] * b, t[2] * b], i * 3); size[i] = 0.6 + Math.pow(r(), 6) * 3.5;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  return new THREE.Points(g, pointMaterial(1.5, false));
}

/* Point material: round soft points with per-vertex size and colour */
export function pointMaterial(scale = 1, attenuate = true) {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: scale * Math.min(devicePixelRatio || 1, 2) } },
    vertexShader: `attribute float size; varying vec3 vC; uniform float uScale;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = size * uScale * ${attenuate ? '(60.0 / -mv.z)' : '1.0'}; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); a = a*a; gl_FragColor = vec4(vC * a, a); }`,
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
