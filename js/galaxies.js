import * as THREE from 'three';
import { sim, pointer, bindRange, bindSeg, COL, rng, reduceMotion } from './site.js';
import { stage3d } from './heroes.js';
import { pointMaterial, imageTexture, skyDome } from './planets.js';
import { label, text } from './draw.js';

const BG = '#0e0e10', C = COL.galaxies;

/* a galaxy as a cloud of coloured points: returns Float32 arrays */
function galaxyCloud(type, N, seed = 1) {
  const r = rng(seed), g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * r()); };
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const core = new THREE.Color('#ffe8b8'), blue = new THREE.Color('#9fc4ff'), pink = new THREE.Color('#ff9fc4'), red = new THREE.Color('#ffc49a'), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    let x, y, z;
    if (type === 'elliptical') {
      const rad = Math.abs(g()) * 3.2, th = r() * 6.283, ph = Math.acos(2 * r() - 1);
      x = rad * Math.sin(ph) * Math.cos(th) * 1.4; y = rad * Math.cos(ph) * 0.8; z = rad * Math.sin(ph) * Math.sin(th);
      c.copy(core).lerp(red, Math.min(1, rad / 6));
    } else if (type === 'irregular') {
      const k = Math.floor(r() * 6), cx = Math.sin(k * 2.1) * 4, cz = Math.cos(k * 1.3) * 3.5;
      x = cx + g() * 2.2; y = g() * 0.8; z = cz + g() * 1.8;
      c.copy(blue).lerp(core, r() * 0.5); if (r() < 0.06) c.copy(pink);
    } else if (i < N * 0.2) {
      const rad = Math.abs(g()) * 1.3, th = r() * 6.283, ph = Math.acos(2 * r() - 1);
      x = rad * Math.sin(ph) * Math.cos(th) * (type === 'barred' ? 2.6 : 1); y = rad * Math.cos(ph) * 0.5; z = rad * Math.sin(ph) * Math.sin(th) * (type === 'barred' ? 0.55 : 1);
      c.copy(core);
    } else {
      // stars along the arms of the Blender-rendered disc (a logarithmic spiral, radius 12 units)
      const rn = 0.07 + Math.pow(r(), 0.85) * 0.62, rad = rn * 12, pitch = type === 'barred' ? 0.5 : 0.45, arm = (i % 2) * Math.PI;
      const th = Math.log(type === 'barred' ? Math.sqrt(rn * rn + 0.02) : rn) / pitch + arm + g() * 0.16;
      x = Math.cos(th) * rad + g() * 0.3; z = -Math.sin(th) * rad + g() * 0.3; y = g() * 0.15;
      c.copy(core).lerp(blue, Math.min(1, rn * 2.2)); if (r() < 0.04) c.copy(pink);
    }
    pos.set([x, y, z], i * 3); col.set([c.r, c.g, c.b], i * 3); size[i] = 0.5 + Math.pow(r(), 4) * 2.6;
  }
  return { pos, col, size };
}
function galaxyDisc(file, size, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: imageTexture(file), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity }));
  m.rotation.x = -Math.PI / 2; return m;
}
function cloudPoints({ pos, col, size }) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const p = new THREE.Points(geo, pointMaterial(1.1)); p.frustumCulled = false; return p;
}

/* ---------- hero: two galaxies ---------- */
{
  const host = document.getElementById('heroGl');
  const s = stage3d(host, { camPos: [0, 10, 30], autoRotate: 0.25, shift: 0.22, bloom: { strength: 0.5, radius: 0.5, threshold: 0.55 } });
  const a = cloudPoints(galaxyCloud('spiral', innerWidth < 700 ? 10000 : 18000, 3)); a.position.set(-5, 0, 0); a.rotation.set(0.5, 0, 0.2);
  const b = cloudPoints(galaxyCloud('barred', innerWidth < 700 ? 7000 : 12000, 7)); b.scale.setScalar(0.6); b.position.set(10, 4, -10); b.rotation.set(-0.9, 0.4, 0.6);
  s.scene.add(a, b);
  const discA = galaxyDisc('galaxy-spiral.jpg', 24); a.add(discA);
  const discB = galaxyDisc('galaxy-barred.jpg', 24); b.add(discB);
  s.scene.add(skyDome(500, 0.35));
  s.tick = dt => { if (!reduceMotion) { a.rotation.y += dt * 0.05; b.rotation.y += dt * 0.07; } };
}

/* ---------- 1. kinds of galaxy: one cloud that morphs ---------- */
{
  const host = document.getElementById('typeGl'), cap = document.getElementById('gTypeCap');
  const s = stage3d(host, { camPos: [0, 9, 22], autoRotate: 0.5, bloom: { strength: 0.5, radius: 0.5, threshold: 0.5 } });
  const N = innerWidth < 700 ? 12000 : 22000;
  const sets = {}; ['spiral', 'barred', 'elliptical', 'irregular'].forEach((k, i) => sets[k] = galaxyCloud(k, N, 11 + i));
  const pts = cloudPoints({ pos: sets.spiral.pos.slice(), col: sets.spiral.col.slice(), size: sets.spiral.size }); s.scene.add(pts);
  pts.material.uniforms.uScale.value *= 0.7;
  const discs = { spiral: galaxyDisc('galaxy-spiral.jpg', 24), barred: galaxyDisc('galaxy-barred.jpg', 24) };
  Object.values(discs).forEach(d => { d.material.opacity = 0; s.scene.add(d); }); discs.spiral.material.opacity = 1;
  s.scene.add(skyDome(500, 0.3));
  let want = 'spiral';
  const TXT = {
    spiral: 'Spiral: a flat, spinning disc with arms where gas is turned into new stars. The arms are not solid; they are traffic jams of stars and gas, slowly moving through the disc.',
    barred: 'Barred spiral: a bar of stars runs through the centre and the arms start from its ends. About two thirds of nearby spirals have bars, including the Milky Way.',
    elliptical: 'Elliptical: a smooth ball of mostly old, red stars, with little gas left to make new ones. The biggest galaxies of all are ellipticals, often built from many mergers.',
    irregular: 'Irregular: no tidy shape, often bursting with new stars. The Large and Small Magellanic Clouds, which orbit our galaxy, are examples you can see from the southern hemisphere.',
  };
  let from = null, to = sets.spiral, k = 1;
  s.tick = dt => {
    for (const [kk, d] of Object.entries(discs)) d.material.opacity += ((kk === want ? 1 : 0) - d.material.opacity) * Math.min(1, dt * 3);
    if (k < 1) {
      k = Math.min(1, k + dt * 0.7); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      const P = pts.geometry.attributes.position.array, Cc = pts.geometry.attributes.color.array;
      for (let i = 0; i < P.length; i++) { P[i] = from.pos[i] + (to.pos[i] - from.pos[i]) * e; Cc[i] = from.col[i] + (to.col[i] - from.col[i]) * e; }
      pts.geometry.attributes.position.needsUpdate = true; pts.geometry.attributes.color.needsUpdate = true;
    }
  };
  bindSeg('#gType', v => {
    cap.innerHTML = `<strong>${TXT[v].split(': ')[0]}.</strong> ${TXT[v].split(': ').slice(1).join(': ')}`;
    want = v;
    if (sets[v] === to) return;
    from = { pos: pts.geometry.attributes.position.array.slice(), col: pts.geometry.attributes.color.array.slice() }; to = sets[v]; k = reduceMotion ? 0.999 : 0;
  });
}

/* ---------- 2. dark matter and rotation curves ---------- */
{
  const cv = document.getElementById('dmCv'), cap = document.getElementById('dmCap');
  let mode = 'seen';
  const r = rng(5), stars = Array.from({ length: 900 }, (_, i) => ({ rad: 0.08 + Math.pow(r(), 0.7) * 0.92, a: r() * 6.283, arm: i % 2 }));
  const a0 = 0.18;
  const vSeen = x => x / Math.pow(x * x + a0 * a0, 0.75) * Math.pow(a0, 0.5) * 1.6;
  const vReal = x => x / Math.sqrt(x * x + a0 * a0);
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.32, R = Math.min(w * 0.42, h * 0.28);
    stars.forEach(s => {
      const v = mode === 'seen' ? vSeen(s.rad) : vReal(s.rad);
      s.a += dt * v / s.rad * 0.5;
      const x = cx + Math.cos(s.a) * s.rad * R, y = cy + Math.sin(s.a) * s.rad * R * 0.42;
      ctx.fillStyle = s.rad < 0.25 ? '#ffe8b8' : '#bcd3ff'; ctx.globalAlpha = 0.85; ctx.fillRect(x, y, 2, 2);
    });
    ctx.globalAlpha = 1;
    if (mode === 'real') { ctx.strokeStyle = 'rgba(192, 139, 255,0.35)'; ctx.setLineDash([5, 7]); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.25, R * 0.55, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'dark matter halo', cx + R * 0.9, cy - R * 0.5, { c: C, size: 12, weight: 700 }); }
    // graph
    const gx = 50, gy = h * 0.92, gw = w - 80, gh = h * 0.34;
    ctx.fillStyle = '#1a1a1c'; ctx.fillRect(gx - 34, gy - gh - 16, gw + 50, gh + 40);
    ctx.fillStyle = '#444'; ctx.fillRect(gx, gy, gw, 2); ctx.fillRect(gx, gy - gh, 2, gh);
    text(ctx, 'distance from the centre →', gx + gw, gy + 18, { c: '#a1a1a6', size: 12, align: 'right' });
    text(ctx, 'orbit speed', gx + 6, gy - gh + 4, { c: '#a1a1a6', size: 12 });
    const curve = (f, c, lw) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 100; i++) { const x = i / 100, y = f(Math.max(x, 0.005)); const px = gx + x * gw, py = gy - y * gh * 0.9; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); };
    curve(vSeen, mode === 'seen' ? '#ffffff' : '#555', 3);
    curve(vReal, mode === 'real' ? C : '#555', 3);
    for (let i = 1; i <= 9; i++) { const x = i / 10; const y = vReal(x) * (1 + Math.sin(i * 3.1) * 0.03); ctx.fillStyle = C; ctx.beginPath(); ctx.arc(gx + x * gw, gy - y * gh * 0.9, 4, 0, 7); ctx.fill(); }
    text(ctx, '● measured stars', gx + gw - 6, gy - gh + 4, { c: C, size: 12, align: 'right', weight: 700 });
  } });
  bindSeg('#dmMode', v => { mode = v; cap.innerHTML = v === 'seen' ? '<strong>White line:</strong> the speeds that the visible stars and gas alone could produce. Outer stars should lag behind, but the green measurements do not fall.' : '<strong>Green line:</strong> add a large halo of unseen mass and the outer stars keep up, matching the measurements. That halo is dark matter.'; });
}

/* ---------- 3. gravitational lensing ---------- */
{
  const cv = document.getElementById('lensCv');
  let L = { x: 0.62, y: 0.5 }, m = 0.55, drag = false;
  const GW = 220, GH = 150, off = document.createElement('canvas'); off.width = GW; off.height = GH;
  const octx = off.getContext('2d'), img = octx.createImageData(GW, GH);
  // the background galaxy: a small spiral, centred, in normalised units (height = 1)
  const src = (x, y) => {
    const dx = x - 0.5 * GW / GH, dy = y - 0.5, rr = Math.hypot(dx, dy * 1.4), a = Math.atan2(dy * 1.4, dx);
    const arms = Math.max(0, Math.cos(2 * a - rr * 38)) ** 3;
    const v = Math.exp(-rr * 22) * 1.4 + arms * Math.exp(-rr * 9) * 0.9;
    return v;
  };
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    const asp = GW / GH, lx = L.x * asp, ly = L.y, tE = 0.02 + m * 0.16;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i / GH, y = j / GH, dx = x - lx, dy = y - ly, r2 = dx * dx + dy * dy + 1e-6;
      const bx = x - tE * tE * dx / r2, by = y - tE * tE * dy / r2; // lens equation for a point mass
      const v = Math.min(1, src(bx, by)), q = (j * GW + i) * 4;
      img.data[q] = 40 + v * 215; img.data[q + 1] = 50 + v * 180; img.data[q + 2] = 80 + v * 175; img.data[q + 3] = 255;
      const bg = 1 - v; img.data[q] *= 0.2 + 0.8 * (1 - bg * 0.85); img.data[q + 1] *= 0.2 + 0.8 * (1 - bg * 0.85); img.data[q + 2] *= 0.25 + 0.75 * (1 - bg * 0.8);
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, w, h);
    // the lens galaxy itself, a soft yellow glow
    const px = L.x * w, py = L.y * h, gr = ctx.createRadialGradient(px, py, 0, px, py, h * 0.06);
    gr.addColorStop(0, 'rgba(255,236,180,0.95)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, h * 0.06, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(192, 139, 255,0.6)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, tE * h, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  } });
  const move = e => { if (!drag) return; const p = pointer(cv, e), r = cv.getBoundingClientRect(); L = { x: Math.min(0.95, Math.max(0.05, p.x / r.width)), y: Math.min(0.95, Math.max(0.05, p.y / r.height)) }; s.redraw(); };
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); document.getElementById('lensHint').style.opacity = 0; move(e); });
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', () => drag = false);
  bindRange('lnM', v => Math.round(v * 100) + '%', v => { m = v; s.redraw(); });
}

/* ---------- 4. galaxy collision (restricted three-body, after Toomre & Toomre 1972) ---------- */
{
  const host = document.getElementById('collideGl');
  const s = stage3d(host, { camPos: [0, 32, 46], autoRotate: 0.12, zoom: true, bloom: { strength: 0.7, radius: 0.6, threshold: 0.3 } });
  s.controls.minDistance = 15; s.controls.maxDistance = 140;
  const NP = innerWidth < 700 ? 2200 : 4200, pos = new Float32Array(NP * 2 * 3), vel = new Float32Array(NP * 2 * 3), col = new Float32Array(NP * 2 * 3), size = new Float32Array(NP * 2);
  const cores = [{ p: new THREE.Vector3(), v: new THREE.Vector3(), m: 1 }, { p: new THREE.Vector3(), v: new THREE.Vector3(), m: 0.8 }];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const pts = new THREE.Points(geo, pointMaterial(1.2)); pts.frustumCulled = false; s.scene.add(pts);
  const G = 40, soft = 0.6;
  let running = false;
  function reset() {
    running = false;
    cores[0].p.set(-16, 0, -6); cores[0].v.set(1.6, 0, 0.55); cores[1].p.set(16, 2, 6); cores[1].v.set(-2.0, -0.25, -0.7);
    const r = rng(9);
    for (let g = 0; g < 2; g++) {
      const c = cores[g], tilt = g ? new THREE.Euler(1.0, 0.3, 0.2) : new THREE.Euler(0.2, 0, 0), q = new THREE.Quaternion().setFromEuler(tilt);
      for (let i = 0; i < NP; i++) {
        const k = g * NP + i, rad = 1.2 + Math.pow(r(), 0.8) * (g ? 5.5 : 7), th = r() * 6.283;
        const p = new THREE.Vector3(Math.cos(th) * rad, (r() - 0.5) * 0.2, Math.sin(th) * rad).applyQuaternion(q);
        const vc = Math.sqrt(G * c.m / Math.sqrt(rad * rad + soft * soft) * rad * rad / (rad * rad + soft * soft));
        const v = new THREE.Vector3(-Math.sin(th) * vc, 0, Math.cos(th) * vc).applyQuaternion(q);
        pos.set([c.p.x + p.x, c.p.y + p.y, c.p.z + p.z], k * 3); vel.set([c.v.x + v.x, c.v.y + v.y, c.v.z + v.z], k * 3);
        const cl = g ? [1, 0.72, 0.82] : [0.72, 0.85, 1]; const b = 0.7 + r() * 0.3; col.set([cl[0] * b, cl[1] * b, cl[2] * b], k * 3); size[k] = 0.7 + Math.pow(r(), 5) * 2.4;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  }
  reset();
  const acc = (x, y, z, out) => { out[0] = out[1] = out[2] = 0; for (const c of cores) { const dx = c.p.x - x, dy = c.p.y - y, dz = c.p.z - z, d2 = dx * dx + dy * dy + dz * dz + soft * soft, f = G * c.m / (d2 * Math.sqrt(d2)); out[0] += dx * f; out[1] += dy * f; out[2] += dz * f; } };
  const a = [0, 0, 0];
  s.tick = dt => {
    if (!running) return;
    const steps = 4, h = Math.min(dt, 0.033) * 2.4 / steps;
    for (let st = 0; st < steps; st++) {
      // cores attract each other
      const d = cores[1].p.clone().sub(cores[0].p), d2 = d.lengthSq() + 1, f = G / (d2 * Math.sqrt(d2));
      cores[0].v.addScaledVector(d, f * cores[1].m * h); cores[1].v.addScaledVector(d, -f * cores[0].m * h);
      cores[0].p.addScaledVector(cores[0].v, h); cores[1].p.addScaledVector(cores[1].v, h);
      for (let k = 0; k < NP * 2; k++) {
        const i = k * 3; acc(pos[i], pos[i + 1], pos[i + 2], a);
        vel[i] += a[0] * h; vel[i + 1] += a[1] * h; vel[i + 2] += a[2] * h;
        pos[i] += vel[i] * h; pos[i + 1] += vel[i + 1] * h; pos[i + 2] += vel[i + 2] * h;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
  document.getElementById('coGo').addEventListener('click', () => { running = true; });
  document.getElementById('coReset').addEventListener('click', reset);
}

/* ---------- 5. the cosmic web ---------- */
{
  const host = document.getElementById('webGl');
  const s = stage3d(host, { camPos: [0, 0, 34], autoRotate: 0.4, zoom: true, bloom: { strength: 0.55, radius: 0.5, threshold: 0.55 } });
  s.controls.minDistance = 3; s.controls.maxDistance = 70;
  const r = rng(21), g = () => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283 * r()); };
  const nodes = Array.from({ length: 46 }, () => new THREE.Vector3((r() - 0.5) * 30, (r() - 0.5) * 30, (r() - 0.5) * 30));
  const edges = new Set();
  nodes.forEach((n, i) => nodes.map((m, j) => [j, n.distanceTo(m)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 3).forEach(([j]) => edges.add(i < j ? `${i}-${j}` : `${j}-${i}`)));
  const P = [], Cc = [], S = [];
  const add = (v, c, s0) => { P.push(v.x, v.y, v.z); Cc.push(...c); S.push(s0); };
  const N = innerWidth < 700 ? 30000 : 60000;
  const E = [...edges].map(e => e.split('-').map(Number));
  for (let i = 0; i < N; i++) {
    if (r() < 0.32) { const n = nodes[Math.floor(r() * nodes.length)]; add(n.clone().add(new THREE.Vector3(g(), g(), g()).multiplyScalar(0.7)), [1, 0.9, 0.75], 0.8 + r() * 1.8); }
    else { const [a0, b0] = E[Math.floor(r() * E.length)], t = r(); const v = nodes[a0].clone().lerp(nodes[b0], t).add(new THREE.Vector3(g(), g(), g()).multiplyScalar(0.35 + 0.3 * Math.sin(t * Math.PI))); add(v, [0.72, 0.85, 1], 0.5 + r() * 0.9); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.setAttribute('size', new THREE.Float32BufferAttribute(S, 1));
  const pts = new THREE.Points(geo, pointMaterial(0.55)); pts.frustumCulled = false; s.scene.add(pts);
}

/* ---------- 6. dark energy and the fate of the universe ---------- */
{
  const cv = document.getElementById('deCv'), cap = document.getElementById('deCap');
  let Om = 0.31, OL = 0.69;
  const HT = 13.97; // one Hubble time in billions of years, for 70 km/s/Mpc
  function solve() { // returns arrays of [t, a] in Hubble times; t=0 today
    const k = 1 - Om - OL, f = a => Om / a ** 3 + OL + k / a ** 2;
    const acc = a => -Om / (2 * a * a) + OL * a;
    const run = dir => { const out = []; let a = 1, v = 1, t = 0; const h = 0.002 * dir; for (let i = 0; i < 4000; i++) { v += acc(a) * h; a += v * h; t += h; if (a <= 0.003) { out.push([t, 0]); break; } if (a > 6) { out.push([t, a]); break; } out.push([t, a]); } return out; };
    const fwd = run(1), back = run(-1);
    return { fwd, back, bang: back[back.length - 1][1] === 0 ? back[back.length - 1][0] : null, crunch: fwd[fwd.length - 1][1] === 0 ? fwd[fwd.length - 1][0] : null, f };
  }
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const { fwd, back, bang, crunch } = solve();
    const gx = 50, gy = h - 40, gw = w - 70, gh = h - 80, t0 = -1.5, t1 = 2.5, amax = 4;
    const X = t => gx + (t - t0) / (t1 - t0) * gw, Y = a => gy - Math.min(a, amax) / amax * gh;
    ctx.fillStyle = '#333'; ctx.fillRect(gx, gy, gw, 2); ctx.fillRect(gx, gy - gh, 2, gh);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(X(0) - 1, gy - gh, 2, gh); text(ctx, 'today', X(0) + 6, gy - gh + 14, { c: '#a1a1a6', size: 12 });
    text(ctx, 'size of the universe', gx + 8, gy - gh - 6, { c: '#a1a1a6', size: 12 });
    text(ctx, 'time →', gx + gw, gy + 22, { c: '#a1a1a6', size: 12, align: 'right' });
    ctx.strokeStyle = C; ctx.lineWidth = 3.5; ctx.beginPath();
    [...back.slice().reverse(), ...fwd].forEach(([t, a], i) => { if (t < t0 || t > t1) return; i ? ctx.lineTo(X(t), Y(a)) : ctx.moveTo(X(t), Y(a)); }); ctx.stroke();
    if (bang !== null && bang > t0) label(ctx, 'Big Bang', X(bang), gy - 10, { align: 'center', bg: '#fff', fg: '#000' });
    if (crunch !== null && crunch < t1) label(ctx, 'Big Crunch', X(crunch), gy - 10, { align: 'center', bg: '#ff6b6b', fg: '#000' });
    const end = fwd[fwd.length - 1];
    let fate;
    if (crunch !== null) fate = `<strong>Big crunch.</strong> Gravity wins: the expansion stops and reverses, and everything falls back together about ${(crunch * HT).toFixed(0)} billion years from now.`;
    else if (OL > 0.01) fate = '<strong>Big freeze.</strong> Dark energy wins: the expansion speeds up forever. Galaxies drift out of sight, stars burn out, and the universe ends cold and dark. This is where the standard picture of our universe points.';
    else fate = '<strong>Slow coast.</strong> With no dark energy and not enough matter to stop it, the universe keeps expanding but ever more slowly, forever.';
    const age = bang !== null ? ` In this universe, the Big Bang was ${(-bang * HT).toFixed(1)} billion years ago.` : ' This universe never had a Big Bang: run backwards, it bounces. Our measurements rule this out.';
    cap.innerHTML = fate + age;
  } });
  const set = () => s.redraw();
  const sm = bindRange('deM', v => Math.round(v * 100) + '%', v => { Om = v; set(); });
  const sl = bindRange('deL', v => Math.round(v * 100) + '%', v => { OL = v; set(); });
  document.querySelectorAll('#darkenergy [data-p]').forEach(b => b.addEventListener('click', () => { const [m, l] = b.dataset.p.split(',').map(Number); sm.value = m; sl.value = l; sm.dispatchEvent(new Event('input')); sl.dispatchEvent(new Event('input')); }));
}

/* ---------- 7. the cosmic microwave background ---------- */
{
  const cv = document.getElementById('cmbCv'), cap = document.getElementById('cmbCap');
  const W = 360, H = 180, field = new Float32Array(W * H);
  const r = rng(77); const waves = Array.from({ length: 420 }, () => { const u = r() * 2 - 1, t = r() * 6.283, s = Math.sqrt(1 - u * u), kk = 6 + Math.pow(r(), 2) * 40; return [s * Math.cos(t) * kk, u * kk, s * Math.sin(t) * kk, r() * 6.283, 1 / Math.sqrt(kk)]; });
  let ready = false, contrast = 1;
  const build = () => {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      // Mollweide projection: invert to latitude/longitude
      const x = (i / W) * 2 - 1, y = 1 - (j / H) * 2; if (x * x + y * y > 1) { field[j * W + i] = NaN; continue; }
      const th = Math.asin(y), lat = Math.asin((2 * th + Math.sin(2 * th)) / Math.PI), lon = Math.PI * x / Math.cos(th);
      const nx = Math.cos(lat) * Math.cos(lon), ny = Math.sin(lat), nz = Math.cos(lat) * Math.sin(lon);
      let v = 0; for (const [a, b, c, p, amp] of waves) v += Math.cos(a * nx + b * ny + c * nz + p) * amp;
      field[j * W + i] = v;
    }
    ready = true;
  };
  const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'); const img = octx.createImageData(W, H);
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    if (!ready) return;
    for (let k = 0; k < W * H; k++) {
      const v = field[k], q = k * 4;
      if (Number.isNaN(v)) { img.data[q + 3] = 0; continue; }
      const z = Math.max(-1, Math.min(1, v * 0.18 * contrast / 100)), base = [255, 190, 120];
      const c = z > 0 ? [255, 190 - z * 150, 120 - z * 110] : [255 + z * 220, 190 + z * 60, 120 - z * 135];
      img.data[q] = c[0]; img.data[q + 1] = c[1]; img.data[q + 2] = c[2]; img.data[q + 3] = 255;
    }
    octx.putImageData(img, 0, 0);
    const mw = Math.min(w - 32, (h - 40) * 2); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, (w - mw) / 2, (h - mw / 2) / 2, mw, mw / 2);
    cap.innerHTML = contrast < 3 ? '<strong>The true contrast.</strong> At first sight the oldest light is perfectly even: 2.725 degrees above absolute zero in every direction. Turn up the contrast.' : `<strong>Contrast turned up ${contrast}×.</strong> Now the ripples show: hot and cold spots differing by about one part in 100,000. These were the seeds of every galaxy. (This map is a model; real maps come from the Planck and WMAP satellites.)`;
  } });
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => { build(); s.redraw(); }, 30); } }, { rootMargin: '300px' }).observe(cv);
  bindRange('cmbC', v => v + '×', v => { contrast = v; s.redraw(); });
}
