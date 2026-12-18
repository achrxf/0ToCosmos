import * as THREE from 'three';
import { sim, pointer, bindRange, bindSeg, COL, rng } from './site.js';
import { stage3d } from './heroes.js';
import { planetTexture, ringMesh, glowTexture, starfield } from './planets.js';
import { createBlackHole } from './blackhole.js';
import { label, text, arrowTo } from './draw.js';

const BG = '#0d0d0d';

/* ---------- hero: live black hole ---------- */
const heroBH = createBlackHole(document.getElementById('bhHero'), { distance: 24, pitch: 0.12, yaw: 0.4, auto: 0.03, scale: 0.55 });
// fly in a little as you scroll down the hero
if (heroBH) addEventListener('scroll', () => { const y = Math.min(scrollY / innerHeight, 1); heroBH.tDist = 24 - y * 8; }, { passive: true });

/* ---------- 1. solar system ---------- */
{
  const host = document.getElementById('solarGl');
  const s = stage3d(host, { camPos: [0, 26, 44], autoRotate: 0.15, zoom: true, bloom: { strength: 0.8, radius: 0.55, threshold: 0.78 } });
  s.controls.minDistance = 12; s.controls.maxDistance = 120;
  s.scene.add(starfield(3000, 400, 21));
  s.scene.add(new THREE.AmbientLight(0xffffff, 0.08));
  const light = new THREE.PointLight(0xffffff, 3, 0, 0); s.scene.add(light);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(3, 64, 48), new THREE.MeshBasicMaterial({ map: planetTexture('sun') })); s.scene.add(sun);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,190,90,0.9)', 'rgba(255,140,40,0)'), blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(13); s.scene.add(glow);
  sun.material.color = new THREE.Color(1.25, 1.12, 0.95);
  const P = [ // name, texture, orbit radius (squeezed), size (exaggerated), period (days), fact
    ['Mercury', 'mercury', 6, 0.38, 87.97, 'Smallest planet. A year of 88 days, the fastest in the solar system.'],
    ['Venus', 'venus', 8.5, 0.9, 224.7, 'Hottest planet, about 465 °C, under a crushing carbon-dioxide sky.'],
    ['Earth', 'earth', 11, 0.95, 365.25, 'Our home: the only world known to have oceans of liquid water on its surface and life.'],
    ['Mars', 'mars', 14, 0.55, 687, 'The red planet. Rust in its soil gives the colour. Its year is 687 days.'],
    ['Jupiter', 'jupiter', 20, 2.3, 4333, 'The giant: over 300 times Earth’s mass. A year lasts almost 12 Earth years.'],
    ['Saturn', 'saturn', 27, 1.95, 10759, 'Famous for its rings of ice. A year lasts about 29 Earth years.'],
    ['Uranus', 'neptune', 33, 1.2, 30687, 'Tipped on its side, it rolls round the Sun. A year lasts 84 Earth years.'],
    ['Neptune', 'neptune', 38.5, 1.15, 60190, 'Windiest planet, and the furthest: a year lasts 165 Earth years.'],
  ];
  const meshes = [];
  P.forEach(([n, tex, r, size, per], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), new THREE.MeshStandardMaterial({ map: planetTexture(tex), roughness: 1, color: n === 'Uranus' ? 0xa8f0ff : 0xffffff }));
    m.userData = { i, r, per, a: i * 1.7 };
    if (n === 'Saturn') { const ring = ringMesh(size * 1.3, size * 2.3); ring.rotation.x = -Math.PI / 2 + 0.45; m.add(ring); }
    if (n === 'Uranus') m.rotation.z = 1.7;
    if (n === 'Earth' || n === 'Venus' || n === 'Neptune' || n === 'Uranus') { // a thin glowing atmosphere, brightest at the edge
      const atm = new THREE.Mesh(new THREE.SphereGeometry(size * 1.12, 48, 32), new THREE.ShaderMaterial({
        uniforms: { c: { value: new THREE.Color(n === 'Venus' ? 0xffd9a0 : 0x6fb6ff) } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.0); gl_FragColor = vec4(c * f * 1.4, f); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide }));
      m.add(atm);
    }
    s.scene.add(m); meshes.push(m);
    const pts = []; for (let k = 0; k <= 128; k++) { const a = k / 128 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
    s.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.13 })));
  });
  let speed = 40, days = 0, focus = -1;
  const cap = document.getElementById('soCap');
  const seg = document.getElementById('soPick');
  seg.innerHTML = '<button data-v="-1" aria-pressed="true">Whole system</button>' + P.map((p, i) => `<button data-v="${i}" aria-pressed="false">${p[0]}</button>`).join('');
  bindSeg(seg, v => {
    focus = +v;
    cap.innerHTML = focus < 0 ? 'Sizes and distances are squeezed so everything fits on screen. Orbit times are real.' : `<strong>${P[focus][0]}.</strong> ${P[focus][5]}`;
  });
  const want = new THREE.Vector3(), tgt = new THREE.Vector3();
  s.tick = (dt) => {
    days += dt * speed;
    sun.rotation.y += dt * 0.05;
    meshes.forEach(m => { const { r, per, a } = m.userData; const ang = a + days / per * Math.PI * 2; m.position.set(Math.cos(ang) * r, 0, -Math.sin(ang) * r); m.rotation.y += dt * 0.6; });
    if (focus >= 0) { tgt.copy(meshes[focus].position); s.controls.target.lerp(tgt, Math.min(1, dt * 4)); want.copy(tgt).add(new THREE.Vector3(0, 3 + P[focus][3] * 2, 7 + P[focus][3] * 4)); s.camera.position.lerp(want, Math.min(1, dt * 2)); s.controls.autoRotate = false; }
    else { s.controls.target.lerp(tgt.set(0, 0, 0), Math.min(1, dt * 3)); s.controls.autoRotate = true; }
  };
  // click a planet to follow it
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let downAt = null;
  s.renderer.domElement.addEventListener('pointerdown', e => downAt = [e.clientX, e.clientY]);
  s.renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
    const r = s.renderer.domElement.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(mouse, s.camera); const hit = ray.intersectObjects(meshes, false)[0];
    if (hit) seg.querySelectorAll('button')[hit.object.userData.i + 1].click();
  });
  bindRange('soSp', v => v ? v + ' Earth days per second' : 'paused', v => speed = v);
}

/* ---------- 2. real scale ---------- */
{
  const cv = document.getElementById('scaleCv'), cap = document.getElementById('scCap');
  const k = 0.22 / 1.3927e9; // metres on the model per real metre
  const B = [ // name, distance (m), diameter (m), colour, analogy
    ['Mercury', 57.9e9, 4879e3, '#a9a9a9', 'a grain of sand'], ['Venus', 108.2e9, 12104e3, '#e8c98a', 'a peppercorn'], ['Earth', 149.6e9, 12742e3, '#3f7ad0', 'a peppercorn'],
    ['Mars', 227.9e9, 6779e3, '#d8703b', 'a pinhead'], ['Jupiter', 778.5e9, 139820e3, '#d9b48a', 'a large marble'], ['Saturn', 1432e9, 116460e3, '#f3e2b4', 'a marble'],
    ['Uranus', 2867e9, 50724e3, '#a8f0ff', 'a small bead'], ['Neptune', 4515e9, 49244e3, '#4f86e8', 'a small bead'],
  ];
  const MAX = 4515e9 * k * 1.04; let w0 = 0.05;
  const an = a => 'about the size of ' + a + ',';
  const sc = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const walked = w0 * MAX; // metres on the model
    const view = 30; // metres of model visible across the canvas
    const left = walked - view * 0.3, px = m => (m - left) / view * w, cy = h * 0.48;
    for (let m = Math.ceil(left); m < left + view; m++) { const x = px(m); ctx.fillStyle = m % 10 ? '#1d1d1d' : '#333'; ctx.fillRect(x, cy + 70, 2, m % 10 ? 8 : 16); if (m % 10 === 0) text(ctx, m + ' m', x, cy + 102, { c: '#888', size: 12, align: 'center' }); }
    ctx.fillStyle = '#1d1d1d'; ctx.fillRect(0, cy + 68, w, 2);
    // the Sun
    const sx = px(0); if (sx > -200 && sx < w + 200) { ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(sx, cy, 0.11 / view * w, 0, 7); ctx.fill(); text(ctx, 'Sun: a 22 cm football', sx, cy - 0.11 / view * w - 12, { c: '#fff', size: 13, align: 'center', weight: 700 }); }
    let near = null;
    B.forEach(([n, d, dia, c, an]) => {
      const x = px(d * k); const rr = Math.max(dia * k / 2 / view * w, 1.5);
      if (Math.abs(d * k - walked) < view) near = near || [n, d, dia, an];
      if (x < -40 || x > w + 40) return;
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, cy, rr, 0, 7); ctx.fill();
      ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, cy, rr + 10, 0, 7); ctx.stroke();
      text(ctx, n, x, cy - 26, { c: '#fff', size: 13, align: 'center', weight: 700 });
      text(ctx, (dia * k * 1000).toFixed(1) + ' mm', x, cy + 34, { c: '#a3a3a3', size: 12, align: 'center' });
    });
    label(ctx, `${walked.toFixed(walked < 100 ? 1 : 0)} m from the football`, 16, 34);
    cap.innerHTML = near ? `<strong>${near[0]}</strong> sits ${(near[1] * k).toFixed(1)} m from the football, and is ${an(near[3])} ${(near[2] * k * 1000).toFixed(1)} mm across.` : 'Empty space. Keep walking.';
  } });
  bindRange('scW', v => (v * MAX).toFixed(0) + ' m', v => { w0 = v; sc.redraw(); });
}

/* ---------- 3. life of stars ---------- */
{
  const cv = document.getElementById('starCv');
  let lm = 0, play = -1, tt = 0;
  const kind = M => M < 0.5 ? 'small' : M < 8 ? 'sun' : M < 20 ? 'big' : 'huge';
  const colour = M => M < 0.5 ? '#ff7a5c' : M < 1.5 ? '#fff1a8' : M < 5 ? '#ffffff' : '#b9c8ff';
  const stages = M => {
    const c = colour(M), k = kind(M);
    if (k === 'small') return [['Red dwarf', c, 0.35, 'Sips its fuel for trillions of years. None in the universe has died yet.'], ['White dwarf (one day)', '#fff', 0.12, 'Eventually a dim white dwarf, long after every star alive today.']];
    if (k === 'sun') return [['Main-sequence star', c, 0.6, 'Fusing hydrogen into helium, steady and bright, like the Sun today.'], ['Red giant', '#ff8a5c', 1.5, 'Out of hydrogen in the core, it swells hugely. The Sun will grow past Venus’s orbit.'], ['Planetary nebula', COL.space, 1.2, 'Its outer layers drift away as a glowing shell of gas.'], ['White dwarf', '#fff', 0.12, 'The leftover core: Earth-sized, white hot, slowly cooling for billions of years.']];
    return [['Blue giant', c, 0.9, 'Huge, hot and blindingly bright. It burns through its fuel in a few million years.'], ['Red supergiant', '#ff6b5c', 1.8, 'Swollen enormously while it fuses heavier and heavier elements, all the way to iron.'], ['Supernova', '#fff', 2.2, 'Its core collapses in under a second and the star explodes, briefly outshining its whole galaxy.'], k === 'big' ? ['Neutron star', COL.light, 0.08, 'A ball of neutrons about 20 km across, heavier than the Sun, spinning fast.'] : ['Black hole', '#000', 0.25, 'The core collapses completely. Not even light escapes.']];
  };
  const s = sim(cv, { draw(ctx, w, h, t, dt) {
    const M = Math.pow(10, lm), st = stages(M);
    if (play >= 0) { tt += dt; if (tt > 2.2) { tt = 0; play++; if (play >= st.length) play = -1; } }
    const i = play >= 0 ? play : 0, [name, c, size, note] = st[i];
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    for (let k = 0; k < 90; k++) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.25; ctx.fillRect((k * 191) % w, (k * 97) % h, 1.5, 1.5); } ctx.globalAlpha = 1;
    const cx = w * 0.5, cy = h * 0.44, R = Math.min(w, h) * 0.17 * size * (play >= 0 ? Math.min(1, 0.6 + tt * 0.6) : 1);
    if (name === 'Supernova') { for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, L = R * (0.6 + (k * 37 % 11) / 11) * Math.min(1.4, tt); ctx.strokeStyle = k % 3 ? COL.math : '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2); ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); ctx.stroke(); } }
    else if (name === 'Planetary nebula') { [1, 0.8, 0.6].forEach((f, k) => { ctx.strokeStyle = k === 1 ? COL.light : COL.space; ctx.lineWidth = 10 - k * 3; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(cx, cy, R * f, R * f * 0.8, 0.4, 0, 7); ctx.stroke(); }); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); }
    else if (name === 'Black hole') { ctx.strokeStyle = COL.motion; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy, R * 2.2, R * 0.6, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, Math.max(R, 3), 0, 7); ctx.fill(); if (name === 'Neutron star') { ctx.strokeStyle = COL.light; ctx.lineWidth = 3; const a = t * 6; ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 120, cy - Math.sin(a) * 30); ctx.lineTo(cx + Math.cos(a) * 120, cy + Math.sin(a) * 30); ctx.stroke(); } }
    // timeline of stages
    const y = h * 0.86, x0 = 30, ww = w - 60;
    st.forEach(([n, cc], k) => { const x = x0 + k / Math.max(1, st.length - 1) * ww; ctx.fillStyle = k === i ? COL.space : '#333'; ctx.beginPath(); ctx.arc(x, y, k === i ? 9 : 6, 0, 7); ctx.fill(); text(ctx, n, x, y + 28, { c: k === i ? '#fff' : '#888', size: 12, align: k === 0 ? 'left' : k === st.length - 1 ? 'right' : 'center', weight: k === i ? 700 : 500 }); });
    ctx.fillStyle = '#333'; ctx.fillRect(x0, y - 1, ww, 2);
    label(ctx, name, 20, 34, { bg: COL.space, fg: '#000' });
    text(ctx, note, 20, 62, { c: '#a3a3a3', size: 13 });
  } });
  bindRange('stM', v => { const M = Math.pow(10, v); return (M < 1 ? M.toFixed(2) : M.toFixed(1)) + ' × the Sun'; }, v => {
    lm = v; play = -1; const M = Math.pow(10, v), T = 1e10 * Math.pow(M, -2.5);
    document.getElementById('stL').textContent = T > 1e12 ? 'over a trillion years' : T > 1e9 ? (T / 1e9).toFixed(1) + ' billion years' : Math.round(T / 1e6) + ' million years';
    document.getElementById('stE').textContent = { small: 'White dwarf (eventually)', sun: 'White dwarf', big: 'Neutron star', huge: 'Black hole' }[kind(M)];
  });
  document.getElementById('stPlay').addEventListener('click', () => { play = 0; tt = 0; s.start(); });
}

/* ---------- 4. black hole lesson ---------- */
{
  const bh = createBlackHole(document.getElementById('bhLesson'), { distance: 22, pitch: 0.1, yaw: -0.3, auto: 0.02, scale: 0.6 });
  const cap = document.getElementById('bhCap');
  const OBJ = {
    you: ['You (70 kg)', 'Squeezed into a black hole, you would be 0.0000000000000000000000001 metres across: a hundred billion times smaller than a proton.'],
    earth: ['The Earth', 'The whole Earth would have to be crushed to about 9 mm across: the size of a marble.'],
    sun: ['The Sun', 'The Sun would have to fit in a ball about 6 km across, the size of a small town. (It never will: it is not heavy enough.)'],
    sgr: ['Sagittarius A*', 'The black hole at the centre of our galaxy weighs about 4 million Suns, with a horizon about 24 million km across. Stars whip around it in years.'],
  };
  bindSeg('#bhObj', v => cap.innerHTML = `<strong>${OBJ[v][0]}.</strong> ${OBJ[v][1]}`);
  if (bh) {
    bindRange('bhD', v => v.toFixed(0) + ' horizon sizes', v => bh.tDist = v);
    bindSeg('#bhDisk', v => bh.disk = v === '1');
  }
}

/* ---------- 5. expanding universe ---------- */
{
  const cv = document.getElementById('exCv');
  const r = rng(17), G = Array.from({ length: 46 }, () => ({ x: r() * 0.9 + 0.05, y: r() * 0.9 + 0.05, c: [COL.space, COL.light, COL.math, '#fff', COL.gravity][Math.floor(r() * 5)] }));
  let home = 20, a = 1, growing = false, dims = { w: 1, h: 1 };
  const s = sim(cv, { draw(ctx, w, h, t, dt) {
    dims = { w, h };
    if (growing) { a = Math.min(2.6, a + dt * 0.35); if (a >= 2.6) growing = false; }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const H0 = G[home], hx = H0.x * w, hy = H0.y * h;
    G.forEach((g, i) => {
      const x = hx + (g.x - H0.x) * w * a, y = hy + (g.y - H0.y) * h * a;
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;
      if (i !== home && growing) arrowTo(ctx, x, y, x + (g.x - H0.x) * w * 0.25, y + (g.y - H0.y) * h * 0.25, 'rgba(255,176,207,0.6)', 2, 8);
      ctx.fillStyle = g.c; ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.5, 0, 0, 7); ctx.fill(); ctx.restore();
    });
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 16, 0, 7); ctx.stroke();
    label(ctx, 'home', hx + 20, hy - 12);
    text(ctx, `Universe is ${a.toFixed(2)}× its starting size`, 16, h - 16, { c: '#a3a3a3', size: 13 });
  } });
  cv.addEventListener('click', e => {
    const p = pointer(cv, e), { w, h } = dims, H0 = G[home];
    let best = home, bd = 1e9;
    G.forEach((g, i) => { const x = H0.x * w + (g.x - H0.x) * w * a, y = H0.y * h + (g.y - H0.y) * h * a, d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = i; } });
    if (bd < 40) { home = best; a = 1; }
  });
  cv.style.cursor = 'pointer';
  document.getElementById('exPlay').addEventListener('click', () => { a = 1; growing = true; s.start(); });
  document.getElementById('exReset').addEventListener('click', () => { a = 1; growing = false; });
}

/* ---------- 6. cosmic calendar ---------- */
{
  const cv = document.getElementById('cyCv'), cap = document.getElementById('cyCap');
  const AGE = 13.8e9, YEAR = 365 * 86400;
  const EV = [
    [13.8e9, 'The Big Bang', COL.space], [13.6e9, 'The first stars switch on', COL.math], [8.8e9, 'The Milky Way’s disc takes shape', COL.gravity],
    [4.57e9, 'The Sun is born', COL.motion], [4.54e9, 'The Earth forms', COL.light], [4.5e9, 'A collision makes the Moon', '#ccc'],
    [3.7e9, 'The first life on Earth', COL.quantum], [2.4e9, 'Oxygen builds up in the air', COL.light], [1.8e9, 'Complex cells appear', COL.quantum],
    [538e6, 'Explosion of animal life (the Cambrian)', COL.math], [470e6, 'Plants move onto land', COL.quantum], [230e6, 'The first dinosaurs', COL.motion],
    [66e6, 'An asteroid ends the dinosaurs', '#ff6b6b'], [2.8e6, 'The first humans (genus Homo)', COL.space], [300e3, 'Our species, Homo sapiens', COL.space],
    [12e3, 'Farming begins', COL.math], [4.5e3, 'The Great Pyramid is built', COL.motion], [416, 'Galileo turns a telescope to the sky', COL.light], [0, 'Right now: midnight, 31 December', '#fff'],
  ];
  const frac = ago => (AGE - ago) / AGE;
  const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const dateOf = f => {
    let sec = Math.min(f, 0.99999999) * YEAR, day = Math.floor(sec / 86400), m = 0;
    while (day >= ML[m]) { day -= ML[m]; m++; }
    const rem = sec % 86400, hh = Math.floor(rem / 3600), mm = Math.floor(rem % 3600 / 60), ss = rem % 60;
    const time = m === 11 && day === 30 ? `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${ss.toFixed(ss > 59 ? 1 : 0).padStart(2, '0')}` : `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    return `${day + 1} ${M[m]}, ${time}`;
  };
  let x = 0, zoom = false;
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const x0 = 24, ww = w - 48, by = h * 0.42;
    const f0 = zoom ? 364 / 365 : 0, f1 = 1, P = f => x0 + (f - f0) / (f1 - f0) * ww;
    if (!zoom) { let acc = 0; M.forEach((m, i) => { const xa = P(acc / 365), xb = P((acc + ML[i]) / 365); ctx.fillStyle = i % 2 ? '#1a1a1a' : '#222'; ctx.fillRect(xa, by - 18, xb - xa, 36); text(ctx, m.slice(0, 3), (xa + xb) / 2, by + 5, { c: '#888', size: 12, align: 'center' }); acc += ML[i]; }); }
    else { for (let hr = 0; hr < 24; hr++) { const xa = P(f0 + hr / 24 / 365), xb = P(f0 + (hr + 1) / 24 / 365); ctx.fillStyle = hr % 2 ? '#1a1a1a' : '#222'; ctx.fillRect(xa, by - 18, xb - xa, 36); if (hr % 3 === 0) text(ctx, hr + ':00', xa + 4, by + 5, { c: '#888', size: 11 }); } text(ctx, '31 December, hour by hour', x0, by - 30, { c: '#a3a3a3', size: 13 }); }
    const cur = zoom ? f0 + x / 365 : x;
    let lastEv = EV[0];
    EV.forEach(([ago, n, c], i) => {
      const f = frac(ago); if (f <= cur + 1e-9) lastEv = [ago, n, c];
      if (f < f0) return;
      const px = P(f), up = i % 2;
      ctx.fillStyle = c; ctx.fillRect(px - 1.5, up ? by - 46 : by + 18, 3, 28);
      ctx.beginPath(); ctx.arc(px, up ? by - 50 : by + 50, 5, 0, 7); ctx.fill();
    });
    const mx = P(cur); ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, by - 30, 4, 60);
    label(ctx, dateOf(cur), Math.min(Math.max(mx, 90), w - 90), by - 64 > 30 ? by - 64 : 34, { align: 'center', bg: '#fff', fg: '#000' });
    const [ago, n] = lastEv;
    cap.innerHTML = `<strong>${n}</strong> on ${dateOf(frac(ago))}. ${ago >= 1e9 ? (ago / 1e9).toFixed(ago % 1e9 ? 2 : 1) + ' billion years ago.' : ago >= 1e6 ? Math.round(ago / 1e6) + ' million years ago.' : ago > 0 ? Math.round(ago).toLocaleString('en-US') + ' years ago.' : 'Today.'}`;
  } });
  const slider = document.getElementById('cyX');
  bindRange('cyX', v => zoom ? 'last day' : M[Math.min(11, Math.floor(v * 12))], v => { x = v; s.redraw(); });
  document.getElementById('cyZoom').addEventListener('click', e => { zoom = !zoom; e.target.textContent = zoom ? 'Back to the whole year' : 'Zoom into 31 December'; x = zoom ? 0.9 : 0.995; slider.value = x; slider.dispatchEvent(new Event('input')); });
}

/* ---------- 7. exoplanet transits ---------- */
{
  const cv = document.getElementById('xpCv');
  let rp = 0.1, curve = [];
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.3, R = h * 0.2, pr = rp * R;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#fff6d8'); g.addColorStop(0.8, '#ffc56b'); g.addColorStop(1, '#e8893a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    const ph = (t * 0.18) % 1, px = cx + (ph * 2 - 1) * R * 1.8, py = cy + R * 0.15;
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
    // fraction of the star covered (approximate overlap of two discs)
    const d = Math.abs(px - cx) / R + 0.0001, r2 = rp; let cover = 0;
    if (d < 1 - r2) cover = r2 * r2; else if (d < 1 + r2) { const a1 = Math.acos((d * d + r2 * r2 - 1) / (2 * d * r2)), a2 = Math.acos((d * d + 1 - r2 * r2) / (2 * d)); cover = (r2 * r2 * a1 + a2 - 0.5 * Math.sqrt(Math.max(0, (-d + r2 + 1) * (d + r2 - 1) * (d - r2 + 1) * (d + r2 + 1)))) / Math.PI; }
    curve.push([ph, 1 - cover]); if (curve.length > 600) curve.shift();
    const gy = h * 0.62, gh = h * 0.3, x0 = 30, ww = w - 60, depth = rp * rp;
    ctx.fillStyle = '#171717'; ctx.fillRect(x0, gy, ww, gh);
    text(ctx, 'brightness of the star', x0 + 10, gy + 20, { c: '#a3a3a3', size: 12 });
    const Y = v => gy + 30 + (1 - v) / (depth * 1.3) * (gh - 44);
    ctx.fillStyle = COL.space; curve.forEach(([p, v]) => ctx.fillRect(x0 + p * ww, Y(v), 2.5, 2.5));
    ctx.fillStyle = '#444'; ctx.fillRect(x0, Y(1) - 1, ww, 1);
    text(ctx, `−${(depth * 100).toFixed(depth < 0.01 ? 3 : 1)}%`, x0 + ww - 6, Y(1 - depth) + 4, { c: '#fff', size: 12, align: 'right', weight: 700 });
  } });
  bindRange('xpR', v => v <= 0.0095 ? 'Earth' : (v * 109 / 11.2).toFixed(1) + ' × Jupiter’s width', v => {
    rp = v; curve = [];
    const d = v * v * 100; document.getElementById('xpD').textContent = (d < 0.1 ? d.toFixed(3) : d.toFixed(2)) + '%';
  });
}
