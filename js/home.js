import { drawMoon, moonMap } from './moon-art.js';
import { moon } from './ephem.js';
import { homeCity } from './cities.js';
import { stamps } from './passport.js';
import { STAMPS } from './passport-data.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sim, reduceMotion, COL, rng } from './site.js';
import { planetTexture, planetMaterial, ringMesh, glowTexture, starfield, pointMaterial, imageTexture, skyDome, atmosphere, cloudShell } from './planets.js';
import { bloom } from './gl.js';
import { STORIES, storyArt, STORY_COL } from './stories-data.js';

/* ================= HERO: a galaxy you can turn and fly into ================= */
(function galaxy() {
  const host = document.getElementById('galaxy'); if (!host) return;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 2000);
  camera.position.set(0, 13, 30);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06; controls.enableZoom = false; controls.enablePan = false;
  controls.autoRotate = !reduceMotion; controls.autoRotateSpeed = 0.35; controls.rotateSpeed = 0.6;

  // the disc: a galaxy rendered in Blender, laid flat; stars and glowing clouds on top give it depth
  const galaxyGroup = new THREE.Group(); galaxyGroup.rotation.x = 0.15; scene.add(galaxyGroup);
  const RW = 18, PITCH = 0.45;
  const discTex = imageTexture('galaxy-spiral.jpg');
  const discMat = new THREE.MeshBasicMaterial({ map: discTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(RW * 2, RW * 2), discMat); disc.rotation.x = -Math.PI / 2; galaxyGroup.add(disc);
  // a second, softer copy just above and below makes the disc look thick from the side
  for (const dy of [-0.18, 0.18]) { const d2 = new THREE.Mesh(disc.geometry, new THREE.MeshBasicMaterial({ map: discTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.28, side: THREE.DoubleSide })); d2.rotation.x = -Math.PI / 2; d2.position.y = dy; d2.scale.setScalar(0.985); galaxyGroup.add(d2); }
  const N = innerWidth < 700 ? 14000 : 30000; document.getElementById('starCount').textContent = N.toLocaleString('en-US');
  const r = rng(42); const gauss = () => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const cCore = new THREE.Color('#ffe9c4'), cArm = new THREE.Color('#bcd3ff'), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, y, z, c;
    if (i < N * 0.15) { // bulge
      const rad = Math.abs(gauss()) * 1.3; const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1);
      x = rad * Math.sin(ph) * Math.cos(th); y = rad * Math.cos(ph) * 0.6; z = rad * Math.sin(ph) * Math.sin(th);
      c = tmp.copy(cCore); size[i] = 0.5 + r() * 1.1;
    } else { // stars along the two arms of the rendered disc
      const rn = 0.08 + Math.pow(r(), 0.8) * 0.62, rad = rn * RW;
      const th = Math.log(rn) / PITCH + (i % 2) * Math.PI + gauss() * 0.16;
      x = Math.cos(th) * rad + gauss() * 0.3; z = -Math.sin(th) * rad + gauss() * 0.3;
      y = gauss() * (0.1 + 0.25 * Math.exp(-rad / 4));
      c = tmp.copy(cCore).lerp(cArm, Math.min(1, rn * 2.2));
      size[i] = 0.35 + Math.pow(r(), 5) * 2.6;
    }
    const b = 0.55 + r() * 0.45; pos.set([x, y, z], i * 3); col.set([c.r * b, c.g * b, c.b * b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  galaxyGroup.add(new THREE.Points(g, pointMaterial(0.8)));
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,236,200,0.9)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false }));
  core.scale.setScalar(4.5); core.material.opacity = 0.6; galaxyGroup.add(core);
  scene.add(skyDome(900, 0.42));
  const fx = bloom(renderer, scene, camera, { strength: 0.55, radius: 0.5, threshold: 0.55 });

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); fx.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();

  // the galaxy leans gently towards the pointer
  let mx = 0, my = 0; addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  // scroll to fly in
  const hero = document.querySelector('.hero'), dive = document.getElementById('dive');
  let visible = true, last = performance.now(), dist = reduceMotion ? 33 : 78, raf = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }).observe(host);
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const rect = hero.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -rect.top / (rect.height - innerHeight + 64)));
    const target = 33 - p * 26; dist += (target - dist) * Math.min(1, dt * (dist > 40 ? 1.4 : 6));
    const dir = camera.position.clone().sub(controls.target).normalize();
    camera.position.copy(controls.target).addScaledVector(dir, dist);
    dive.classList.toggle('on', p > 0.45);
    if (!reduceMotion) { galaxyGroup.rotation.y += dt * 0.04; galaxyGroup.rotation.x += (0.15 + my * 0.25 - galaxyGroup.rotation.x) * dt * 2; galaxyGroup.rotation.z += (mx * 0.2 - galaxyGroup.rotation.z) * dt * 2; }
    controls.update(); fx.render();
    raf = visible ? requestAnimationFrame(loop) : 0;
  }
  raf = requestAnimationFrame(loop);
})();

/* ================= small orbit tile ================= */
(function miniOrbit() {
  const cv = document.getElementById('miniOrbit'); if (!cv) return;
  const trail = [];
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = '#0d0d0d'; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.32;
    ctx.fillStyle = COL.gravity; ctx.beginPath(); ctx.arc(cx, cy, R * 0.34, 0, 7); ctx.fill();
    const a = t * 0.9, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.92;
    trail.push([x, y]); if (trail.length > 70) trail.shift();
    trail.forEach(([px, py], i) => { ctx.fillStyle = `rgba(255,255,255,${i / 140})`; ctx.fillRect(px - 1.5, py - 1.5, 3, 3); });
    // the fall towards the planet, and the sideways speed
    const ux = (cx - x) / R, uy = (cy - y) / R;
    arrow(ctx, x, y, x + ux * 34, y + uy * 34, COL.motion);
    arrow(ctx, x, y, x - Math.sin(a) * 40, y + Math.cos(a) * 40 * 0.92, COL.light);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
  } });
})();

export function arrow(ctx, x1, y1, x2, y2, c, wdt = 3) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2 + Math.cos(a) * 4, y2 + Math.sin(a) * 4); ctx.lineTo(x2 - Math.cos(a - 0.5) * 11, y2 - Math.sin(a - 0.5) * 11); ctx.lineTo(x2 - Math.cos(a + 0.5) * 11, y2 - Math.sin(a + 0.5) * 11); ctx.fill();
}

/* ================= worlds: weigh yourself ================= */
(function worlds() {
  const host = document.getElementById('worldGl'); if (!host) return;
  const W = [
    { k: 'sun', n: 'The Sun', g: 27.9, c: COL.motion, f: 'Holds 99.8% of all the mass in the solar system. The light leaving it now reaches you in about 8 minutes and 20 seconds. (There is no surface to stand on; this is the pull at its visible edge.)' },
    { k: 'mercury', n: 'Mercury', g: 0.378, c: COL.gravity, f: 'One full day, sunrise to sunrise, lasts 176 Earth days, which is longer than its 88-day year. Days reach about 430 °C and nights drop to about −180 °C.' },
    { k: 'venus', n: 'Venus', g: 0.904, c: COL.math, f: 'The hottest planet, about 465 °C at the surface, even though Mercury is closer to the Sun. Its thick carbon-dioxide air traps the heat. It also spins backwards.' },
    { k: 'earth', n: 'Earth', g: 1, c: COL.light, f: 'The only place we know of with life. Right now you are racing around the Sun at about 30 km every second, and you cannot feel a thing.' },
    { k: 'moon', n: 'The Moon', g: 0.165, c: COL.space, f: 'It drifts about 3.8 cm further from Earth every year. We know because astronauts left mirrors there, and we still bounce lasers off them.' },
    { k: 'mars', n: 'Mars', g: 0.377, c: COL.quantum, f: 'Home of Olympus Mons, a volcano about 22 km tall, roughly two and a half times the height of Everest. Sunsets on Mars are blue.' },
    { k: 'jupiter', n: 'Jupiter', g: 2.53, c: COL.light, f: 'More than twice as massive as all the other planets put together. Its Great Red Spot is a storm wider than the whole Earth.' },
    { k: 'saturn', n: 'Saturn', g: 1.065, c: COL.gravity, f: 'On average it is less dense than water. In a bathtub big enough, Saturn would float. Its rings are mostly chunks of ice, some as small as dust.' },
    { k: 'neptune', n: 'Neptune', g: 1.137, c: COL.motion, f: 'It has the fastest winds in the solar system, around 2,000 km/h. It was found in 1846 by maths before anyone saw it.' },
  ];
  const list = document.getElementById('worldList');
  W.forEach((w, i) => {
    const li = document.createElement('li'); const b = document.createElement('button');
    b.textContent = w.n.replace('The ', ''); b.setAttribute('aria-pressed', w.k === 'earth'); b.dataset.i = i;
    li.appendChild(b); list.appendChild(li);
  });

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50); camera.position.set(0, 0.35, 8.4);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(-4, 2.5, 4); scene.add(sun);
  const holder = new THREE.Group(); holder.rotation.z = 0.25; scene.add(holder);
  const geo = new THREE.SphereGeometry(1.55, 96, 64);
  let mesh = null, ring = null, cur = 3, spin = 0;

  function show(i) {
    cur = i; const w = W[i];
    if (mesh) { holder.remove(mesh); }
    if (ring) { holder.remove(ring); ring = null; }
    mesh = new THREE.Mesh(geo, planetMaterial(w.k)); holder.add(mesh);
    if (w.k === 'earth') mesh.add(cloudShell(geo.parameters.radius), atmosphere(geo.parameters.radius, 0x6fb0ff, 1));
    if (w.k === 'saturn') { ring = ringMesh(1.95 * 0.98, 1.95 * 1.97); ring.rotation.x = -Math.PI / 2 + 0.42; holder.add(ring); mesh.scale.setScalar(0.82); }
    mesh.scale.setScalar(w.k === 'saturn' ? 0.82 : 1);
    document.getElementById('worldDisc').style.setProperty('--wc', w.c);
    document.getElementById('worldName').textContent = w.n;
    document.getElementById('worldFact').textContent = w.f;
    list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
    weigh();
    host.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.22,1,0.36,1)' });
  }
  const input = document.getElementById('myMass'), out = document.getElementById('worldWeigh');
  function weigh() {
    const m = Math.max(0, +input.value || 0), w = W[cur];
    const kg = m * w.g; const jump = w.g ? 0.5 / w.g : 0;
    out.innerHTML = `<b>${kg < 10 ? kg.toFixed(1) : Math.round(kg)} kg</b>is what bathroom scales would read here. A 50 cm jump on Earth becomes ${jump >= 1 ? jump.toFixed(1) + ' m' : Math.round(jump * 100) + ' cm'}.`;
  }
  input.addEventListener('input', weigh);
  list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });

  function resize() { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(host); resize();
  let visible = false, last = 0, raf = 0;
  const loop = now => { const dt = Math.min((now - last) / 1000, 0.05); last = now; spin += dt * (reduceMotion ? 0.05 : 0.25); if (mesh) mesh.rotation.y = spin; renderer.render(scene, camera); raf = visible ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { rootMargin: '200px' }).observe(host);
  show(3);
})();

/* ================= chapter sheet art ================= */
const ART = {
  math(ctx, w, h, t) {
    const R = h * 0.28, cx = w * 0.25, cy = h / 2, a = t * 1.2;
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    const px = cx + Math.cos(a) * R, py = cy - Math.sin(a) * R;
    ctx.strokeStyle = COL.math; ctx.lineWidth = 4; ctx.beginPath();
    for (let x = 0; x < w * 0.68; x += 3) { const y = cy - Math.sin(a - x / (R * 0.9)) * R; x === 0 ? ctx.moveTo(cx + R + 20 + x, y) : ctx.lineTo(cx + R + 20 + x, y); }
    ctx.stroke();
    ctx.setLineDash([6, 8]); ctx.strokeStyle = '#777'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(cx + R + 20, py); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill();
    ctx.fillStyle = COL.math; ctx.beginPath(); ctx.arc(cx + R + 20, py, 8, 0, 7); ctx.fill();
  },
  motion(ctx, w, h, t) {
    const g = h * 0.9, vx = w * 0.32, vy = h * 0.95;
    for (let k = 0; k < 3; k++) {
      const T = (t + k * 0.7) % 2.1; const ang = 0.55 + k * 0.28;
      ctx.strokeStyle = k === 0 ? COL.motion : k === 1 ? '#fff' : COL.math; ctx.lineWidth = 3; ctx.beginPath();
      for (let s = 0; s <= T; s += 0.02) { const x = 30 + vx * Math.cos(ang) * s * 1.6, y = h - 30 - (vy * Math.sin(ang) * s * 1.6 - 0.5 * g * (s * 1.6) ** 2); if (y > h - 29) break; s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.fillStyle = '#333'; ctx.fillRect(0, h - 26, w, 26);
  },
  gravity(ctx, w, h, t) {
    const cx = w * 0.42, cy = h / 2, a = w * 0.34, e = 0.6, b = a * Math.sqrt(1 - e * e), fx = cx + a * e;
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, 7); ctx.stroke();
    let M = t * 1.1, E = M; for (let i = 0; i < 6; i++) E = M + e * Math.sin(E);
    const x = cx + a * Math.cos(E), y = cy + b * Math.sin(E);
    ctx.fillStyle = COL.gravity; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.moveTo(fx, cy);
    for (let k = 0; k <= 20; k++) { const EE = E - k * 0.03 * (1 - e * Math.cos(E)); ctx.lineTo(cx + a * Math.cos(EE), cy + b * Math.sin(EE)); }
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(fx, cy, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  },
  light(ctx, w, h, t) {
    const cols = ['#ff5a5a', COL.math, COL.quantum, COL.light, '#8a7dff'];
    cols.forEach((c, i) => {
      const lam = 120 - i * 18, y0 = h * (0.2 + i * 0.15);
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = 0; x < w; x += 3) { const y = y0 + Math.sin((x - t * 120) / lam * Math.PI * 2) * 12; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    });
  },
  quantum(ctx, w, h, t) {
    const r = rng(7); const cx = w / 2, cy = h / 2, s = Math.min(w, h) * 0.2;
    for (let i = 0; i < 1500; i++) {
      // a 2p-like dumbbell cloud: sample and wobble
      const u = r(), v = r(), z = (r() - 0.5) * 2; const lobe = z > 0 ? 1 : -1;
      const rad = s * (0.4 + Math.sqrt(-Math.log(u + 1e-6)) * 0.6);
      const x = cx + Math.cos(v * 6.283 + t * 0.4) * rad * 0.55, y = cy + lobe * (rad * 0.9) * Math.abs(z) ** 0.4 + Math.sin(t * 3 + i) * 1.5;
      ctx.fillStyle = i % 9 ? COL.quantum : '#fff'; ctx.globalAlpha = 0.5; ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1; ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
  },
  space(ctx, w, h, t) {
    const cx = w / 2, cy = h / 2, U = Math.min(w, h) * 0.075;
    const P = [[1.1, 4, '#a3a3a3'], [1.7, 6, '#ffcf8a'], [2.4, 6, '#93c4ff'], [3.1, 5, '#ff8a6b'], [4.3, 12, '#f0c89a'], [5.6, 10, '#f3ea7a']];
    P.forEach(([d, r, c], i) => { ctx.strokeStyle = '#262626'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, d * U * 1.6, d * U * 0.55, 0, 0, 7); ctx.stroke();
      const a = t * 1.4 / Math.pow(d, 1.5) + i * 1.7; const x = cx + Math.cos(a) * d * U * 1.6, y = cy + Math.sin(a) * d * U * 0.55;
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, 7); ctx.fill();
      if (i === 5) { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.4, -0.3, 0, 7); ctx.stroke(); } });
    ctx.fillStyle = COL.math; ctx.beginPath(); ctx.arc(cx, cy, U * 0.9, 0, 7); ctx.fill();
  },
  holes(ctx, w, h, t) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.14;
    for (let i = 0; i < 900; i++) { const a = i / 900 * 6.283 * 3 + t * (0.6 + (i % 7) * 0.05), rr = R * (1.7 + (i % 37) / 37 * 1.6); const x = cx + Math.cos(a) * rr * 1.5, y = cy + Math.sin(a) * rr * 0.32; if (Math.sin(a) < 0 && Math.abs(x - cx) < R * 1.05) continue; ctx.fillStyle = i % 5 ? COL.holes : '#ffe2b8'; ctx.globalAlpha = 0.6; ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1; ctx.strokeStyle = COL.holes; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.2, R * 1.35, R * 1.35, 0, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffe2b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R * 1.02, 0, 7); ctx.stroke();
  },
  galaxies(ctx, w, h, t) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.3;
    const r = rng(12); for (let i = 0; i < 260; i++) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.2 + r() * 0.5; ctx.fillRect(r() * w, r() * h, 1.5, 1.5); }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 4; k++) { const a0 = k * 1.57 + 0.3 + Math.sin(t * 0.5) * 0.08; ctx.strokeStyle = COL.galaxies; ctx.lineWidth = 6 - k; ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + 0.8 + k * 0.1); ctx.stroke(); }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.35); g.addColorStop(0, '#ffe8b8'); g.addColorStop(1, 'rgba(255,232,184,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.35, 0, 7); ctx.fill();
  },
  theories(ctx, w, h, t) {
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.26;
    [[1, 2, COL.theories, 4], [0.66, 3, '#fff', 3], [0.36, 5, COL.holes, 3]].forEach(([s, n, c, lw], k) => {
      ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath();
      for (let i = 0; i <= 200; i++) { const th = i / 200 * 6.283, rr = R * s * (1 + 0.16 * Math.sin(n * th) * Math.cos(t * (1.6 + k))); const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    });
  },
};
document.querySelectorAll('canvas[data-art]').forEach(cv => {
  const f = ART[cv.dataset.art];
  sim(cv, { draw(ctx, w, h, t) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); f(ctx, w, h, t); } });
});

/* ================= story tiles ================= */
(function tiles() {
  const box = document.getElementById('storyTiles'); if (!box) return;
  const pick = ['eratosthenes', 'galileo', 'newton', 'neptune', 'helium', 'hammer', 'penzias', 'paledot'];
  box.innerHTML = pick.map(id => {
    const s = STORIES.find(x => x.id === id);
    return `<a class="stile" href="stories.html#${s.id}" style="--sc:${STORY_COL[s.ch]}">
      <div class="stile__pic">${storyArt(s)}</div>
      <div class="stile__strip"><div class="r1"><span>${s.year}</span><span>${s.field}</span></div><div class="r2">${s.title}</div></div></a>`;
  }).join('');
  const more = document.querySelector('.stories-teaser .btn'); if (more) more.firstChild.textContent = `All ${STORIES.length} stories `;
})();

/* ================= the night sky teaser: real stars around Orion, drawn flat ================= */
(function skyTeaser() {
  const cv = document.getElementById('skyTeaser'); if (!cv) return;
  let data = null;
  new IntersectionObserver(async ([e], io) => { if (!e.isIntersecting) return; io.disconnect(); data = await import('./sky-data.js'); }, { rootMargin: '400px' }).observe(cv);
  const ORI = ['Ori', 'Tau', 'CMa', 'CMi', 'Gem', 'Lep'];
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    if (!data) return;
    const c0 = 92, d0 = 5, sc = Math.min(w, h) / 62; // degrees to pixels, centred near Orion
    const P = (ra, dec) => [w / 2 - (ra - c0) * sc * Math.cos(dec * Math.PI / 180), h / 2 - (dec - d0) * sc];
    ctx.lineWidth = 1.5;
    ORI.forEach(k => { ctx.strokeStyle = k === 'Ori' ? 'rgba(255,176,207,0.85)' : 'rgba(185,200,255,0.35)'; (data.LINES[k] || []).forEach(seg => { ctx.beginPath(); seg.forEach(([ra, dec], i) => { const [x, y] = P(ra, dec); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); }); });
    data.STARS.forEach(([ra, dec, m, bv], i) => {
      const [x, y] = P(ra, dec); if (x < -10 || x > w + 10 || y < -10 || y > h + 10) return;
      const tw = 1 + 0.15 * Math.sin(t * 2 + i);
      const r = Math.max(0.6, (6.5 - m) * 0.75) * tw;
      ctx.fillStyle = bv > 1.2 ? '#ffc9a8' : bv > 0.6 ? '#fff1d6' : bv < 0 ? '#c9d8ff' : '#ffffff';
      ctx.globalAlpha = Math.min(1, (6.8 - m) / 3); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    [['Betelgeuse', 88.79, 7.41], ['Rigel', 78.63, -8.2], ['Sirius', 101.29, -16.72], ['Aldebaran', 68.98, 16.51], ['Procyon', 114.83, 5.22]].forEach(([n, ra, dec]) => { const [x, y] = P(ra, dec); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '500 13px "Red Hat Text", sans-serif'; ctx.fillText(n, x + 10, y + 4); });
  } });
})();

/* ---------- go and play: the live tiles ---------- */
{ const cv = document.getElementById('playMoon');
  if (cv) { const m = moon(new Date()), c = homeCity(); document.getElementById('playMoonText').textContent = `Right now the Moon is ${Math.round(m.lit * 100)}% lit and ${m.waxing ? 'growing' : 'shrinking'}. See which planets are up over ${c[0]}, and when to look.`;
    new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); moonMap(map => drawMoon(cv, cv.clientWidth || 200, m, map, c[1] < 0)); }, { rootMargin: '300px' }).observe(cv); }
  const got = stamps(), n = STAMPS.filter(s => got[s[0]]).length, d = document.getElementById('playDots'); if (d) { d.innerHTML = STAMPS.map(s => `<i class="${got[s[0]] ? 'on' : ''}"></i>`).join(''); if (n) document.getElementById('playPass').textContent = `${n} of ${STAMPS.length} stamps so far. ${n < STAMPS.length ? 'Which one is next?' : 'All of them. Extraordinary.'}`; }
  const sc = document.getElementById('playScale'); // circles inside circles, each ten times wider than the last, zooming for ever
  if (sc) sim(sc, { draw(x, w, h, t) { x.clearRect(0, 0, w, h); const cx = w / 2, cy = h, z = (reduceMotion ? 0.35 : t * 0.16) % 1; for (let k = 4; k >= -3; k--) { const r = Math.pow(10, (k - z) * 0.42) * w * 0.17; if (r > w * 3) continue; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = ((k + Math.floor(reduceMotion ? 0 : t * 0.16)) & 1) ? '#9ae187' : '#000'; x.fill(); } } });
}
