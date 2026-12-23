import * as THREE from 'three';
import { sim, pointer, bindRange, bindSeg, COL, rng, reduceMotion, sci } from './site.js';
import { stage3d } from './heroes.js';
import { label, text, clamp } from './draw.js';

const BG = '#0e0e10', C = COL.theories;

/* ---------- a Calabi–Yau slice (A. J. Hanson's construction, z1^n + z2^n = 1) ---------- */
function calabiYau(n = 5, steps = 14, color = 0x6fe0d0, opacity = 0.85, solid = false) {
  const group = new THREE.Group(), alpha = Math.PI / 4, P = 2 / n;
  const cpow = (re, im) => { const r = Math.pow(Math.hypot(re, im), P), a = Math.atan2(im, re) * P; return [r * Math.cos(a), r * Math.sin(a)]; };
  const pts = [], tri = [];
  for (let k1 = 0; k1 < n; k1++) for (let k2 = 0; k2 < n; k2++) {
    const p1 = 2 * Math.PI * k1 / n, p2 = 2 * Math.PI * k2 / n;
    const at = (xi, eta) => {
      const c = cpow(Math.cos(xi) * Math.cosh(eta), -Math.sin(xi) * Math.sinh(eta));
      const s = cpow(Math.sin(xi) * Math.cosh(eta), Math.cos(xi) * Math.sinh(eta));
      const z1 = [c[0] * Math.cos(p1) - c[1] * Math.sin(p1), c[0] * Math.sin(p1) + c[1] * Math.cos(p1)];
      const z2 = [s[0] * Math.cos(p2) - s[1] * Math.sin(p2), s[0] * Math.sin(p2) + s[1] * Math.cos(p2)];
      return [z1[0], z2[0], Math.cos(alpha) * z1[1] + Math.sin(alpha) * z2[1]];
    };
    const grid = [];
    for (let i = 0; i <= steps; i++) { grid[i] = []; for (let j = 0; j <= steps; j++) grid[i][j] = at((i / steps) * Math.PI / 2, (j / steps - 0.5) * 2.4); }
    for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps; j++) {
      if (i < steps) pts.push(...grid[i][j], ...grid[i + 1][j]);
      if (j < steps) pts.push(...grid[i][j], ...grid[i][j + 1]);
      if (solid && i < steps && j < steps) tri.push(...grid[i][j], ...grid[i + 1][j], ...grid[i + 1][j + 1], ...grid[i][j], ...grid[i + 1][j + 1], ...grid[i][j + 1]);
    }
  }
  if (solid) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); group.add(new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x9ff0e6, metalness: 0.35, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.15, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420], side: THREE.DoubleSide }))); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity })));
  return group;
}

/* ---------- hero ---------- */
{
  const host = document.getElementById('heroGl');
  const s = stage3d(host, { camPos: [0, 0.6, 4.6], autoRotate: 0.8, shift: 1 });
  const cy = calabiYau(5, 22, 0xffffff, 0.05, true); s.scene.add(cy);
  [[0xffffff, 3.2, -4, 6, 5], [0x6fe0d0, 4, 6, 1, -3], [0xc08bff, 2.4, -5, -4, -2], [0xffffff, 1.2, 2, -3, 6]].forEach(([c, i, x, y, z]) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); s.scene.add(l); }); s.scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  s.tick = (dt, t) => { if (!reduceMotion) { cy.rotation.x = Math.sin(t * 0.2) * 0.4; cy.rotation.z += dt * 0.05; } };
}

/* ---------- 1. the four forces ---------- */
{
  const cv = document.getElementById('forceCv'), cap = document.getElementById('fCap');
  const F = [
    { n: 'Strong', v: 1, c: '#ff7a55', carrier: 'gluons', range: 'about the width of a proton (10⁻¹⁵ m)', job: 'It glues quarks into protons and neutrons, and holds every atomic nucleus together against the electric push of its protons.' },
    { n: 'Electromagnetic', v: 1 / 137, c: '#6fd6ff', carrier: 'photons', range: 'unlimited, fading with distance', job: 'Light, electricity, magnetism, chemistry, the feel of a table under your hand: all electromagnetism.' },
    { n: 'Weak', v: 1e-6, c: '#4fdc86', carrier: 'W and Z bosons', range: 'about a thousandth of a proton’s width', job: 'It lets one kind of quark turn into another. That powers some radioactivity, and the first step of the fusion that makes the Sun shine.' },
    { n: 'Gravity', v: 6e-39, c: '#9d97ff', carrier: 'gravitons, if they exist (never detected)', range: 'unlimited, fading with distance', job: 'Between two protons it is about 10³⁸ times weaker than electromagnetism. It wins on large scales because masses only ever add up.' },
  ];
  let sel = 0, shown = F.map(() => 0);
  const s = sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const x0 = Math.min(150, w * 0.38), x1 = w - 24, rowH = (h - 70) / 4, X = v => x0 + (Math.log10(v) + 40) / 40 * (x1 - x0);
    for (let e = -40; e <= 0; e += 10) { const x = X(10 ** e); ctx.fillStyle = '#262626'; ctx.fillRect(x, 20, 1, h - 60); text(ctx, e === 0 ? '1' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`, x, h - 22, { c: '#8a8a8a', size: 12, align: 'center' }); }
    F.forEach((f, i) => {
      shown[i] += ((1) - shown[i]) * Math.min(1, dt * 4 + (reduceMotion ? 1 : 0));
      const y = 24 + i * rowH, bw = (X(f.v) - x0) * shown[i];
      text(ctx, f.n, x0 - 12, y + rowH * 0.42, { c: i === sel ? '#fff' : '#a1a1a6', size: w < 500 ? 11 : 14, weight: 700, align: 'right' });
      ctx.fillStyle = i === sel ? f.c : '#3a3a3a'; ctx.fillRect(x0, y + rowH * 0.18, Math.max(3, bw), rowH * 0.5);
    });
    text(ctx, 'strength, each mark 10 billion times stronger →', x1, h - 6, { c: '#8a8a8a', size: 12, align: 'right' });
  } });
  bindSeg('#fPick', v => { sel = +v; const f = F[sel]; cap.innerHTML = `<strong>${f.n}.</strong> ${f.job} Carried by ${f.carrier}; reaches ${f.range}.`; s.redraw(); });
}

/* ---------- 2. the Standard Model ---------- */
{
  const grid = document.getElementById('smGrid'), card = document.getElementById('smCard');
  const P = [
    ['u', 'Up quark', 'quark', '2.2 MeV', '1968', 'Two up quarks and one down make a proton. Charge +⅔.'],
    ['c', 'Charm quark', 'quark', '1.27 GeV', '1974', 'Found almost at once by two teams in November 1974, the “November Revolution” of physics.'],
    ['t', 'Top quark', 'quark', '173 GeV', '1995', 'The heaviest known fundamental particle, as heavy as a gold atom. It decays before it can form anything.'],
    ['g', 'Gluon', 'boson', '0', '1979', 'Carries the strong force. Gluons stick to each other too, which is why quarks can never be pulled out alone.'],
    ['H', 'Higgs boson', 'higgs', '125 GeV', '2012', 'A ripple in the Higgs field, the field that gives the other particles their mass.'],
    ['d', 'Down quark', 'quark', '4.7 MeV', '1968', 'One up and two downs make a neutron. Charge −⅓.'],
    ['s', 'Strange quark', 'quark', '93 MeV', '1947 (in “strange” particles); as a quark 1968', 'Named because the particles that contain it lived oddly long.'],
    ['b', 'Bottom quark', 'quark', '4.18 GeV', '1977', 'Studied in huge numbers today to look for tiny cracks in the Standard Model.'],
    ['γ', 'Photon', 'boson', '0', '1905 (Einstein’s light quanta); confirmed 1923', 'The particle of light. Carries the electromagnetic force.'],
    ['', '', 'gap'],
    ['e', 'Electron', 'lepton', '0.511 MeV', '1897', 'Discovered by J. J. Thomson. Every chemical reaction is electrons rearranging.'],
    ['μ', 'Muon', 'lepton', '105.7 MeV', '1936', 'A heavy electron. “Who ordered that?” asked the physicist I. I. Rabi. Muons from cosmic rays pass through you every second.'],
    ['τ', 'Tau', 'lepton', '1.777 GeV', '1975', 'The heaviest electron cousin, lasting under a trillionth of a second.'],
    ['Z', 'Z boson', 'boson', '91.2 GeV', '1983', 'Carries the weak force without changing charge.'],
    ['', '', 'gap'],
    ['νe', 'Electron neutrino', 'lepton', 'under about 1 eV', '1956', 'Trillions from the Sun pass through your body every second, almost none touching anything.'],
    ['νμ', 'Muon neutrino', 'lepton', 'under about 1 eV', '1962', 'Neutrinos change type as they travel, which proved they have some mass.'],
    ['ντ', 'Tau neutrino', 'lepton', 'under about 1 eV', '2000', 'The last matter particle of the Standard Model to be seen directly.'],
    ['W', 'W boson', 'boson', '80.4 GeV', '1983', 'Carries the weak force and can change one kind of quark into another.'],
    ['', '', 'gap'],
  ];
  const KIND = { quark: 'Quark', lepton: 'Lepton', boson: 'Force carrier', higgs: 'Scalar boson' };
  P.forEach(p => {
    if (p[2] === 'gap') { const g = document.createElement('span'); g.className = 'sm-gap'; g.setAttribute('aria-hidden', 'true'); grid.appendChild(g); return; }
    const b = document.createElement('button'); b.className = `sm-p sm-p--${p[2]}`; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', p[1]);
    b.innerHTML = `<span class="sm-p__s">${p[0]}</span><span class="sm-p__n">${p[1]}</span>`;
    b.addEventListener('click', () => show(p, b)); grid.appendChild(b);
  });
  function show(p, b) {
    grid.querySelectorAll('.sm-p').forEach(x => x.setAttribute('aria-pressed', x === b));
    card.innerHTML = `<p class="sm-card__k">${KIND[p[2]]}</p><h3>${p[1]}</h3><dl><div><dt>Mass</dt><dd>${p[3]}</dd></div><div><dt>Found</dt><dd>${p[4]}</dd></div></dl><p>${p[5]}</p>`;
  }
  show(P[0], grid.querySelector('.sm-p'));
}

/* ---------- 3. the Higgs field ---------- */
{
  const cv = document.getElementById('higgsCv'), cap = document.getElementById('hgCap');
  const T = {
    photon: [1, 0, 'Photon: no interaction with the field, no mass. It crosses at the speed of light.'],
    electron: [0.72, 0.15, 'Electron: a gentle interaction, a tiny mass (0.511 MeV). Light enough to orbit atoms in wide clouds.'],
    muon: [0.42, 0.5, 'Muon: the same charge as an electron but a stronger pull from the field, so about 207 times heavier.'],
    top: [0.12, 1, 'Top quark: the strongest interaction of all, about 340,000 times the electron’s mass.'],
  };
  let kind = 'photon', x = -0.1;
  const r = rng(4), dots = Array.from({ length: 520 }, () => ({ x: r(), y: r(), ox: 0, oy: 0 }));
  sim(cv, { draw(ctx, w, h, t, dt) {
    const [v, pull] = T[kind];
    x += dt * v * 0.35; if (x > 1.1) x = -0.1;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const px = x * w, py = h * 0.5;
    dots.forEach(d => {
      const dx = d.x * w - px, dy = d.y * h - py, dist = Math.hypot(dx, dy), near = Math.max(0, 1 - dist / (60 + pull * 70));
      const tx = -dx * near * pull * 0.45, ty = -dy * near * pull * 0.45;
      d.ox += (tx - d.ox) * Math.min(1, dt * 6); d.oy += (ty - d.oy) * Math.min(1, dt * 6);
      ctx.fillStyle = near > 0.05 && pull > 0 ? C : '#3d3d3d'; ctx.fillRect(d.x * w + d.ox - 1.5, d.y * h + d.oy - 1.5, 3, 3);
    });
    const rad = 7 + pull * 10;
    ctx.fillStyle = kind === 'photon' ? '#fff27a' : '#fff'; ctx.beginPath(); ctx.arc(px, py, rad, 0, 7); ctx.fill();
    if (kind === 'photon') { ctx.fillStyle = 'rgba(255,242,122,0.25)'; ctx.fillRect(px - 120, py - 2, 110, 4); }
    text(ctx, 'the Higgs field (an analogy)', 16, 24, { c: '#8a8a8a', size: 12 });
  } });
  bindSeg('#hgP', v => { kind = v; x = -0.1; cap.innerHTML = `<strong>${T[v][2].split(':')[0]}:</strong>${T[v][2].split(':').slice(1).join(':')}`; });
}

/* ---------- 4. the clash: size against mass ---------- */
{
  const cv = document.getElementById('clashCv'), cap = document.getElementById('clashCap');
  const O = [
    ['Electron', 3.9e-13, 9.1e-31, 'Tiny and light: quantum physics alone describes it perfectly.'],
    ['Proton', 8.4e-16, 1.67e-27, 'Quantum physics and the strong force. Gravity is utterly negligible.'],
    ['You', 1.7, 70, 'Everyday physics: neither theory’s strange effects show up.'],
    ['Earth', 6.4e6, 6e24, 'General relativity matters here: GPS satellites must correct for it.'],
    ['Sun', 7e8, 2e30, 'Relativity bends starlight around it, as measured in 1919.'],
    ['Milky Way’s black hole', 1.2e10, 8e36, 'On the black hole line: relativity rules. What lies inside needs quantum gravity.'],
    ['Observable universe', 4.4e26, 1.5e53, 'Relativity describes its expansion. Its very beginning needs quantum gravity.'],
    ['Planck scale', 1.6e-35, 2.2e-8, 'Where the two lines cross: about 10⁻³⁵ m. Here both theories matter, and we have no tested theory.'],
  ];
  let hover = -1, L = {};
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const gx = 44, gy = h - 34, gw = w - 60, gh = h - 60, xa = -36, xb = 28, ya = -32, yb = 54;
    const X = r => gx + (Math.log10(r) - xa) / (xb - xa) * gw, Y = m => gy - (Math.log10(m) - ya) / (yb - ya) * gh;
    L = { X, Y };
    // black hole line: M = R c^2 / 2G; quantum line: M = h / (c R)
    const bh = r => r * 6.7e26, qu = r => 2.2e-42 / r;
    ctx.beginPath(); ctx.moveTo(X(10 ** xa), Y(bh(10 ** xa))); ctx.lineTo(X(10 ** xb), Y(bh(10 ** xb))); ctx.lineTo(X(10 ** xa), Y(10 ** yb)); ctx.closePath(); ctx.fillStyle = 'rgba(157, 151, 255,0.10)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(10 ** xa), Y(qu(10 ** xa))); ctx.lineTo(X(10 ** xb), Y(qu(10 ** xb))); ctx.lineTo(X(10 ** xa), Y(10 ** ya)); ctx.closePath(); ctx.fillStyle = 'rgba(79, 220, 134,0.10)'; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(gx, gy - gh, gw, gh); ctx.clip();
    ctx.lineWidth = 3; ctx.strokeStyle = '#9d97ff'; ctx.beginPath(); ctx.moveTo(X(10 ** xa), Y(bh(10 ** xa))); ctx.lineTo(X(10 ** xb), Y(bh(10 ** xb))); ctx.stroke();
    ctx.strokeStyle = '#4fdc86'; ctx.beginPath(); ctx.moveTo(X(10 ** xa), Y(qu(10 ** xa))); ctx.lineTo(X(10 ** xb), Y(qu(10 ** xb))); ctx.stroke();
    ctx.restore();
    text(ctx, 'Relativity: heavier than this collapses into a black hole', X(1e-24), Y(bh(1e-24)) - 14, { c: '#9d97ff', size: 12, weight: 700 });
    text(ctx, 'Quantum: smaller than this, everything is a blur', X(1e-31), Y(qu(1e-31)) + 24, { c: '#4fdc86', size: 12, weight: 700 });
    ctx.fillStyle = '#444'; ctx.fillRect(gx, gy, gw, 2); ctx.fillRect(gx, gy - gh, 2, gh);
    text(ctx, 'size →', gx + gw, gy + 22, { c: '#8a8a8a', size: 12, align: 'right' });
    text(ctx, 'mass ↑', gx + 8, gy - gh + 12, { c: '#8a8a8a', size: 12 });
    O.forEach((o, i) => {
      const x = X(o[1]), y = Y(o[2]), on = i === hover, planck = i === O.length - 1;
      ctx.fillStyle = planck ? '#ff7a55' : on ? C : '#ffffff'; ctx.beginPath(); ctx.arc(x, y, on || planck ? 7 : 5, 0, 7); ctx.fill();
      text(ctx, o[0], x + (x > w * 0.6 ? -10 : 10), y + 4, { c: on ? C : planck ? '#ff7a55' : '#d4d4d4', size: w > 600 ? 12 : 11, weight: 700, align: x > w * 0.6 ? 'right' : 'left' });
    });
  } });
  const pick = e => {
    const p = pointer(cv, e); let best = -1, bd = 30;
    O.forEach((o, i) => { const d = Math.hypot(L.X(o[1]) - p.x, L.Y(o[2]) - p.y); if (d < bd) { bd = d; best = i; } });
    if (best !== hover) { hover = best; if (best >= 0) cap.innerHTML = `<strong>${O[best][0]}.</strong> ${O[best][3]}`; s.redraw(); }
  };
  cv.addEventListener('pointermove', pick); cv.addEventListener('pointerdown', pick);
}

/* ---------- 5. strings ---------- */
{
  const cv = document.getElementById('strCv'), cap = document.getElementById('strCap');
  let n = 2, type = 'closed', amp = 0;
  sim(cv, { draw(ctx, w, h, t, dt) {
    amp += (1 - amp) * Math.min(1, dt * 3);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.28, om = 2 + n * 0.9, ph = reduceMotion ? 1 : Math.cos(t * om);
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = C;
    // a faint ghost of the extreme shape
    for (const [k, a] of [[1, 0.12], [-1, 0.12], [ph, 1]]) {
      ctx.globalAlpha = a; ctx.beginPath();
      if (type === 'closed') for (let i = 0; i <= 240; i++) { const th = i / 240 * Math.PI * 2, rr = R * (1 + 0.22 * amp * k * Math.sin(n * th)); const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      else for (let i = 0; i <= 240; i++) { const u = i / 240, x = cx - R * 1.4 + u * R * 2.8, y = cy + R * 0.55 * amp * k * Math.cos(n * Math.PI * u); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (type === 'open') { for (const ex of [cx - R * 1.4, cx + R * 1.4]) { const y = cy + R * 0.55 * amp * ph * (ex > cx ? Math.cos(n * Math.PI) : 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, y, 7, 0, 7); ctx.fill(); } }
    text(ctx, 'drawn enormously enlarged: a real string would be near 10⁻³⁵ m', 16, h - 16, { c: '#8a8a8a', size: 12 });
  } });
  const say = () => cap.innerHTML = type === 'closed'
    ? `<strong>Closed loop, pattern ${n}.</strong> In string theory, closed loops include the graviton: the particle that would carry gravity. Each pattern of vibration has a different energy, and energy is mass, so each pattern would look to us like a different particle.`
    : `<strong>Open string, pattern ${n}.</strong> Open strings have free ends. In the theory, their vibrations include particles like the photon, and their ends can be stuck to surfaces called branes. Which patterns match our universe’s particles has never been worked out.`;
  bindRange('strN', v => v, v => { n = v; amp = 0.3; say(); });
  bindSeg('#strType', v => { type = v; amp = 0.3; say(); });
}

/* ---------- 6. extra dimensions ---------- */
{
  const host = document.getElementById('dimGl'), cap = document.getElementById('dimCap');
  const s = stage3d(host, { camPos: [0, 0, 80], controls: false });
  const hose = new THREE.Group(); s.scene.add(hose);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 400, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x9a8b70 }));
  tube.rotation.z = Math.PI / 2; hose.add(tube);
  const rings = new THREE.Group();
  for (let i = -200; i <= 200; i += 1.2) { const rgeo = new THREE.TorusGeometry(0.505, 0.012, 6, 48); const m = new THREE.Mesh(rgeo, new THREE.MeshBasicMaterial({ color: 0x3a332a })); m.rotation.y = Math.PI / 2; m.position.x = i; rings.add(m); }
  hose.add(rings);
  const ant = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff7a55 })); hose.add(ant);
  const trail = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.018, 6, 64, Math.PI * 1.6), new THREE.MeshBasicMaterial({ color: 0xff7a55, transparent: true, opacity: 0.6 }));
  trail.rotation.y = Math.PI / 2; hose.add(trail);
  const cy = calabiYau(5, 12, 0x6fe0d0, 0.8); cy.visible = false; s.scene.add(cy);
  let z = 0, shape = 'hose';
  const say = () => {
    if (shape === 'cy') cap.innerHTML = '<strong>A slice of a Calabi–Yau shape.</strong> String theory needs six extra dimensions curled into a shape like this one (a 3D shadow of a 6D object). Its holes and twists would decide which particles exist. Nobody knows which shape, if any, is ours.';
    else cap.innerHTML = z < 0.5 ? '<strong>From far away:</strong> a line. Only one direction to move: along it.' : '<strong>Up close:</strong> a tube. The ant can also walk round it. That direction was always there, just curled too small to see.';
  };
  s.tick = (dt, t) => {
    const d = 80 * Math.pow(1.6 / 80, z);
    if (shape === 'hose') { s.camera.position.set(d * 0.15, d * 0.35, d); s.camera.lookAt(0, 0, 0); }
    else { const dd = 9 - z * 5.5; s.camera.position.set(0, 0.4, dd); s.camera.lookAt(0, 0, 0); cy.rotation.y += dt * 0.25; cy.rotation.x = 0.4; }
    const a = t * 1.4; ant.position.set(Math.sin(t * 0.15) * 0.3, Math.cos(a) * 0.53, Math.sin(a) * 0.53); trail.rotation.x = a + 0.4;
  };
  bindRange('dimZ', v => Math.round(v * 100) + '%', v => { z = v; say(); });
  bindSeg('#dimShape', v => { shape = v; hose.visible = v === 'hose'; cy.visible = v === 'cy'; say(); });
}

/* ---------- 7. atoms of space ---------- */
{
  const cv = document.getElementById('loopCv'), cap = document.getElementById('lpCap');
  const r = rng(31), N = 700, nodes = Array.from({ length: N }, () => ({ x: r() * 2 - 1, y: r() * 2 - 1, s: ['½', '1', '³⁄₂'][Math.floor(r() * 3)] }));
  const links = [];
  nodes.forEach((a, i) => nodes.map((b, j) => [j, (a.x - b.x) ** 2 + (a.y - b.y) ** 2]).filter(([j]) => j > i).sort((p, q) => p[1] - q[1]).slice(0, 2).forEach(([j]) => links.push([i, j, ['½', '1', '³⁄₂'][Math.floor(r() * 3)]])));
  let z = 0.15;
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const scale = Math.min(w, h) * 0.5 * Math.pow(14, z), cx = w / 2, cy = h / 2, k = clamp((z - 0.35) / 0.4, 0, 1);
    // the smooth view: a soft continuous sheet that fades as the network appears
    ctx.globalAlpha = 1 - k; ctx.fillStyle = '#2a2722'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(111, 224, 208,0.25)'; ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) { ctx.beginPath(); for (let j = 0; j <= 40; j++) { const u = j / 40 * 2 - 1, x = cx + u * w, y = cy + i * h / 14 + Math.sin(u * 3 + i) * 6; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.globalAlpha = k;
    ctx.strokeStyle = C; ctx.lineWidth = 1 + k * 2;
    links.forEach(([i, j, sp]) => { const a = nodes[i], b = nodes[j], ax = cx + a.x * scale, ay = cy + a.y * scale, bx = cx + b.x * scale, by = cy + b.y * scale; if (Math.max(ax, bx) < -20 || Math.min(ax, bx) > w + 20 || Math.max(ay, by) < -20 || Math.min(ay, by) > h + 20) return; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); if (z > 0.8) text(ctx, sp, (ax + bx) / 2 + 4, (ay + by) / 2 - 4, { c: '#d4d4d4', size: 12 }); });
    nodes.forEach(n => { const x = cx + n.x * scale, y = cy + n.y * scale; if (x < -10 || x > w + 10 || y < -10 || y > h + 10) return; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2 + k * 5, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
  } });
  bindRange('lpZ', v => v < 0.35 ? 'everyday' : v < 0.75 ? 'far smaller' : 'Planck scale', v => {
    z = v; s.redraw();
    cap.innerHTML = v < 0.35 ? '<strong>Everyday scale:</strong> space looks perfectly smooth and continuous, as Einstein described it.' : v < 0.75 ? '<strong>Zooming in:</strong> in loop quantum gravity, the smoothness starts to break into a network.' : '<strong>Near the Planck scale:</strong> nodes are the smallest possible chunks of volume; the numbers on the links set the smallest possible areas between them. Space has no smaller pieces. (A picture of the idea, which is untested.)';
  });
}

/* ---------- 8. towards a theory of everything ---------- */
{
  const cv = document.getElementById('toeCv'), cap = document.getElementById('toeCap');
  let u = 0;
  const E0 = -13, E1 = 19, eAt = u => E0 + u * (E1 - E0);
  // schematic strengths against log10(energy in GeV)
  const lerp = (a, b, k) => a + (b - a) * clamp(k, 0, 1), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const strong = e => lerp(0.92, 0.62, sm((e + 13) / 29));
  const em = e => e < 2 ? lerp(0.22, 0.42, sm((e + 13) / 15)) : lerp(0.42, 0.62, sm((e - 2) / 14));
  const weak = e => e < 2 ? lerp(0.06, 0.42, sm((e + 13) / 15)) : em(e);
  const grav = e => e < 16 ? lerp(0.01, 0.12, sm((e + 13) / 29)) : lerp(0.12, 0.62, sm((e - 16) / 3));
  const STAGES = [
    [-13, 'Today', 'Today’s cold universe: four separate forces, with wildly different strengths.', 3],
    [2, 'About 100 GeV · 10⁻¹² seconds after the Big Bang', 'Electromagnetism and the weak force merge into one electroweak force. This is tested: the W and Z particles were found in 1983, and the Higgs in 2012.', 3],
    [16, 'About 10¹⁶ GeV · 10⁻³⁶ seconds', 'Grand unification: the strong force may join too. A guess, with some hints. Its predicted proton decay has never been seen.', 1],
    [19, 'About 10¹⁹ GeV · 10⁻⁴³ seconds, the Planck time', 'Gravity joins in, and all four forces would be one. This needs a theory of everything, which nobody has yet.', 1],
  ];
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const gx = 24, gw = w - 48, gy = h - 50, gh = h - 90, X = e => gx + (e - E0) / (E1 - E0) * gw, Y = v => gy - v * gh, cut = eAt(u);
    // the energies we have tested lie left of the LHC (about 10^4 GeV)
    ctx.fillStyle = '#161616'; ctx.fillRect(X(4), gy - gh, X(E1) - X(4), gh);
    text(ctx, 'beyond any experiment', X(4) + 10, gy - gh + 16, { c: '#8a8a8a', size: 12 });
    const line = (f, c, name) => {
      ctx.lineWidth = 4; ctx.strokeStyle = c; ctx.lineCap = 'round';
      for (const [a, b, dash, al] of [[E0, 4, false, 0.25], [4, E1, true, 0.25], [E0, Math.min(cut, 4), false, 1], [4, cut, true, 1]]) {
        if (b <= a) continue; ctx.globalAlpha = al; ctx.setLineDash(dash ? [6, 8] : []); ctx.beginPath();
        for (let e = a; e <= b + 1e-9; e += 0.1) { const x = X(e), y = Y(f(e)); e === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.setLineDash([]); text(ctx, name, X(E0) + 6, Y(f(E0)) - 10, { c, size: 12, weight: 700 });
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(cut), Y(f(cut)), 6, 0, 7); ctx.fill();
    };
    line(grav, '#9d97ff', 'Gravity'); line(weak, '#4fdc86', 'Weak'); line(em, '#6fd6ff', 'Electromagnetic'); line(strong, '#ff7a55', 'Strong');
    ctx.fillStyle = '#fff'; ctx.fillRect(X(cut) - 1, gy - gh, 2, gh);
    ctx.fillStyle = '#444'; ctx.fillRect(gx, gy, gw, 2);
    text(ctx, 'today', gx, gy + 22, { c: '#8a8a8a', size: 12 });
    text(ctx, 'hotter, closer to the Big Bang →', gx + gw, gy + 22, { c: '#8a8a8a', size: 12, align: 'right' });
    text(ctx, 'schematic, not to scale', X(4) + 10, gy - gh + 34, { c: '#8a8a8a', size: 12 });
  } });
  bindRange('toeT', v => { const e = eAt(v); return e < -1 ? 'today' : `10${e < 0 ? '⁻' : ''}${String(Math.round(Math.abs(e))).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')} GeV`; }, v => {
    u = v; s.redraw();
    const e = eAt(v); let st = STAGES[0]; STAGES.forEach(x => { if (e >= x[0] - 0.8) st = x; });
    cap.innerHTML = `<strong>${st[1]}.</strong> ${st[2]}`;
  });
}
