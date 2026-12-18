import * as THREE from 'three';
import { sim, pointer, bindRange, COL } from './site.js';
import { initHero, stage3d } from './heroes.js';
import { arrowTo, label, text, clamp } from './draw.js';

initHero('gravity');
const BG = '#0d0d0d';

/* ---------- 1. Newton's cannon (real units, km and s) ---------- */
{
  const cv = document.getElementById('cannonCv'), cap = document.getElementById('cCap');
  const GM = 398600, RE = 6371, H = 200; // km³/s², km
  let v0 = 5, shots = [], cur = null;
  const fire = v => { cur = { x: 0, y: RE + H, vx: v, vy: 0, pts: [], v, state: 'flying', t: 0 }; };
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const sc = (Math.min(w, h) * 0.24) / RE, cx = w / 2, cy = h * 0.55;
    // atmosphere and Earth
    ctx.fillStyle = 'rgba(147,241,247,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, (RE + 100) * sc, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f5fb0'; ctx.beginPath(); ctx.arc(cx, cy, RE * sc, 0, 7); ctx.fill();
    ctx.fillStyle = '#3f7a3a'; [[0.2, 0.3, 0.5], [-0.5, -0.1, 0.35], [0.1, -0.55, 0.3]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(cx + a * RE * sc, cy + b * RE * sc, r * RE * sc, 0, 7); ctx.fill(); });
    // mountain
    ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(cx - 26, cy - RE * sc + 6); ctx.lineTo(cx, cy - (RE + H) * sc); ctx.lineTo(cx + 26, cy - RE * sc + 6); ctx.fill();
    // physics: speed time up so one low orbit takes ~9 seconds
    if (cur && cur.state === 'flying') {
      const steps = 60, h0 = dt * 600 / steps;
      for (let i = 0; i < steps; i++) {
        const r = Math.hypot(cur.x, cur.y), a = -GM / (r * r * r);
        cur.vx += a * cur.x * h0; cur.vy += a * cur.y * h0; cur.x += cur.vx * h0; cur.y += cur.vy * h0; cur.t += h0;
        if (r < RE) { cur.state = 'landed'; break; }
        if (r > RE * 6) { cur.state = 'escaped'; break; }
        if (cur.t > 5600 && cur.pts.length > 50) { const [px, py] = cur.pts[0]; if (Math.hypot(cur.x - px, cur.y - py) < 300) { cur.state = 'orbiting'; } }
      }
      if (!cur.pts.length || Math.hypot(cur.x - cur.pts[cur.pts.length - 1][0], cur.y - cur.pts[cur.pts.length - 1][1]) > 60) cur.pts.push([cur.x, cur.y]);
      if (cur.state !== 'flying') {
        cap.innerHTML = cur.state === 'landed' ? `At ${cur.v.toFixed(1)} km/s the ball falls back and lands. Try faster.` : cur.state === 'escaped' ? `At ${cur.v.toFixed(1)} km/s it escapes Earth’s gravity for good.` : `At ${cur.v.toFixed(1)} km/s it keeps falling and missing: an orbit!`;
        if (cur.state !== 'orbiting') { shots.push(cur); shots = shots.slice(-6); cur = null; }
      }
    }
    if (cur && cur.state === 'orbiting') { // keep flying along the same path
      const steps = 60, h0 = dt * 600 / steps;
      for (let i = 0; i < steps; i++) { const r = Math.hypot(cur.x, cur.y), a = -GM / (r * r * r); cur.vx += a * cur.x * h0; cur.vy += a * cur.y * h0; cur.x += cur.vx * h0; cur.y += cur.vy * h0; }
    }
    const P = ([x, y]) => [cx + x * sc, cy - y * sc];
    shots.forEach(s => { ctx.strokeStyle = 'rgba(185,200,255,0.45)'; ctx.lineWidth = 2.5; ctx.beginPath(); s.pts.forEach((p, i) => { const [X, Y] = P(p); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
    if (cur) {
      ctx.strokeStyle = COL.gravity; ctx.lineWidth = 3; ctx.beginPath(); cur.pts.forEach((p, i) => { const [X, Y] = P(p); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.lineTo(...P([cur.x, cur.y])); ctx.stroke();
      const [X, Y] = P([cur.x, cur.y]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - 2, cy - (RE + H) * sc - 8, 22, 7);
  } });
  bindRange('cv0', v => v.toFixed(1) + ' km/s', v => v0 = v);
  document.getElementById('cFire').addEventListener('click', () => { if (cur) { shots.push(cur); cur = null; } fire(v0); cap.textContent = 'Flying…'; });
  document.getElementById('cOrbit').addEventListener('click', () => { const s = document.getElementById('cv0'); s.value = 7.8; s.dispatchEvent(new Event('input')); if (cur) { shots.push(cur); cur = null; } fire(7.8); });
  document.getElementById('cClear').addEventListener('click', () => { shots = []; cur = null; cap.textContent = 'Fired sideways from 200 km up. Time is sped up a lot.'; });
}

/* ---------- 2. inverse square ---------- */
{
  const cv = document.getElementById('invCv');
  let d = 2, drag = false, G = { cx: 0, cy: 0, R: 1 };
  const frac = x => { const f = 1 / (x * x); const n = Math.round(x * x); return Math.abs(x - Math.round(x)) < 0.05 ? `1/${n}` : (f * 100).toFixed(1) + '%'; };
  const s = sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const R = h * 0.13, cx = w * 0.14, cy = h * 0.5; G = { cx, cy, R };
    for (let k = 1; k <= 5; k++) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R * k, -1, 1); ctx.stroke(); if (k > 1) text(ctx, k + '×', cx + R * k, cy + R * 1.9, { c: '#666', size: 12, align: 'center' }); }
    ctx.fillStyle = '#1f5fb0'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    const mx = cx + d * R, my = cy;
    const F = 1 / (d * d), L = F * (w * 0.5);
    arrowTo(ctx, mx - 16, my, mx - 16 - Math.max(L, 6), my, COL.gravity, 6, 16);
    ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(mx, my, 14, 0, 7); ctx.fill();
    // bar chart of pull at whole-number distances
    const bx = w * 0.62, bw = w * 0.32, by = h * 0.12, bh = h * 0.34;
    for (let k = 1; k <= 5; k++) { const x0 = bx + (k - 1) * bw / 5, hh = bh / (k * k); ctx.fillStyle = Math.round(d) === k ? COL.gravity : '#333'; ctx.fillRect(x0, by + bh - hh, bw / 5 - 6, hh); text(ctx, k + '×', x0 + bw / 10 - 3, by + bh + 18, { c: '#a3a3a3', size: 12, align: 'center' }); }
    text(ctx, 'pull at each distance', bx, by - 10, { c: '#a3a3a3', size: 13 });
  } });
  const out = () => { document.getElementById('invD').textContent = d.toFixed(1) + ' radii'; document.getElementById('invF').textContent = frac(d); };
  out();
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); document.getElementById('invHint').style.opacity = 0; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const p = pointer(cv, e); d = clamp((p.x - G.cx) / G.R, 1.2, 5.5); out(); });
  cv.addEventListener('pointerup', () => drag = false);
}

/* ---------- 3. orbit sandbox ---------- */
{
  const cv = document.getElementById('sandCv'), count = document.getElementById('sandCount');
  let planets = [], aim = null, hinted = false;
  const cols = [COL.math, COL.light, COL.motion, COL.space, COL.quantum, '#fff'];
  const GM = 60000;
  let dims = { w: 1, h: 1 };
  sim(cv, { draw(ctx, w, h, t, dt) {
    dims = { w, h };
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    for (let i = 0; i < 120; i++) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.25; ctx.fillRect((i * 173) % w, (i * 97) % h, 1.5, 1.5); } ctx.globalAlpha = 1;
    const steps = 10, hh = dt / steps;
    planets.forEach(p => {
      for (let i = 0; i < steps; i++) {
        const dx = p.x - cx, dy = p.y - cy, r = Math.hypot(dx, dy), a = -GM / (r * r * r);
        p.vx += a * dx * hh; p.vy += a * dy * hh; p.x += p.vx * hh; p.y += p.vy * hh;
        if (r < 18) p.dead = 'fell';
      }
      if (Math.hypot(p.x - cx, p.y - cy) > Math.max(w, h) * 1.6) p.dead = 'gone';
      p.trail.push([p.x, p.y]); if (p.trail.length > 240) p.trail.shift();
    });
    planets = planets.filter(p => !p.dead);
    planets.forEach(p => {
      ctx.strokeStyle = p.c; ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.beginPath(); p.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill();
    });
    ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(cx, cy, 16, 0, 7); ctx.fill();
    if (aim) {
      arrowTo(ctx, aim.x, aim.y, aim.x2, aim.y2, '#fff', 3);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(aim.x, aim.y, 6, 0, 7); ctx.fill();
      // preview of the path
      let x = aim.x, y = aim.y, vx = (aim.x2 - aim.x) * 1.4, vy = (aim.y2 - aim.y) * 1.4;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 400; i++) { const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy); if (r < 18) break; const a = -GM / (r * r * r); vx += a * dx * 0.01; vy += a * dy * 0.01; x += vx * 0.01; y += vy * 0.01; if (i % 6 === 0) ctx.fillRect(x - 1, y - 1, 2, 2); }
    }
    count.textContent = planets.length ? `${planets.length} planet${planets.length > 1 ? 's' : ''} in play` : '';
  } });
  cv.addEventListener('pointerdown', e => { const p = pointer(cv, e); aim = { x: p.x, y: p.y, x2: p.x, y2: p.y }; cv.setPointerCapture(e.pointerId); if (!hinted) { hinted = true; document.getElementById('sandHint').style.opacity = 0; } });
  cv.addEventListener('pointermove', e => { if (!aim) return; const p = pointer(cv, e); aim.x2 = p.x; aim.y2 = p.y; });
  cv.addEventListener('pointerup', () => {
    if (!aim) return;
    planets.push({ x: aim.x, y: aim.y, vx: (aim.x2 - aim.x) * 1.4, vy: (aim.y2 - aim.y) * 1.4, trail: [], c: cols[planets.length % cols.length] });
    if (planets.length > 14) planets.shift();
    aim = null;
  });
  document.getElementById('sandClear').addEventListener('click', () => planets = []);
  document.getElementById('sandDemo').addEventListener('click', () => {
    const { w, h } = dims, cx = w / 2, cy = h / 2; planets = [];
    [60, 100, 150, 210].forEach((r, i) => { if (r > h / 2 - 10 && i > 1) r = h / 2 - 20 - (3 - i) * 30; const v = Math.sqrt(GM / r); planets.push({ x: cx + r, y: cy, vx: 0, vy: -v, trail: [], c: cols[i] }); });
    const r = 120, v = Math.sqrt(GM / r) * 1.25; planets.push({ x: cx - r, y: cy, vx: 0, vy: v, trail: [], c: '#fff' });
  });
}

/* ---------- 4. Kepler ---------- */
{
  const cv = document.getElementById('kepCv');
  let e = 0.6;
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const a = Math.min(w * 0.4, h * 0.55 / Math.sqrt(1 - e * e) * 0.8), b = a * Math.sqrt(1 - e * e), cx = w * 0.5 - a * e * 0.5, cy = h / 2, fx = cx + a * e;
    const N = 12, Tn = 1;
    const pos = M => { let E = M; for (let i = 0; i < 12; i++) E = M + e * Math.sin(E); return [cx + a * Math.cos(E), cy + b * Math.sin(E)]; };
    for (let k = 0; k < N; k++) {
      ctx.fillStyle = k % 2 ? 'rgba(185,200,255,0.18)' : 'rgba(185,200,255,0.36)';
      ctx.beginPath(); ctx.moveTo(fx, cy);
      for (let j = 0; j <= 20; j++) { const [x, y] = pos((k + j / 20) / N * Math.PI * 2); ctx.lineTo(x, y); }
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(fx, cy, 14, 0, 7); ctx.fill();
    ctx.fillStyle = '#444'; ctx.beginPath(); ctx.arc(cx - a * e, cy, 4, 0, 7); ctx.fill();
    const [px, py] = pos((t * 0.5) % (Math.PI * 2));
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill();
  } });
  bindRange('kE', v => v.toFixed(2), v => { e = v; document.getElementById('kR').textContent = ((1 + v) / (1 - v)).toFixed(1) + '×'; });
}

/* ---------- 5. tides ---------- */
{
  const cv = document.getElementById('tideCv');
  let sp = 1, day = 0, hist = [];
  sim(cv, { draw(ctx, w, h, t, dt) {
    day += dt * sp * 0.18; // days
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const cx = w * 0.4, cy = h * 0.4, R = h * 0.17;
    const moonA = day / 27.3 * Math.PI * 2, sunA = Math.PI; // Sun to the left
    const spin = day * Math.PI * 2;
    // the Sun’s direction
    text(ctx, '← to the Sun', 14, 24, { c: COL.math, size: 13, weight: 700 });
    // ocean shape: sum of two stretches
    ctx.fillStyle = 'rgba(31,95,176,0.55)'; ctx.beginPath();
    for (let k = 0; k <= 120; k++) { const th = k / 120 * Math.PI * 2; const r = R * (1.12 + 0.2 * Math.cos(2 * (th - moonA)) + 0.09 * Math.cos(2 * (th - sunA))); const x = cx + Math.cos(th) * r, y = cy - Math.sin(th) * r; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.fill();
    ctx.fillStyle = '#3f7a3a'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f5fb0'; [[0.4, 0.5], [2.6, 0.6], [4.3, 0.45]].forEach(([a0, s0]) => { ctx.beginPath(); ctx.arc(cx + Math.cos(a0 + spin) * R * 0.5, cy - Math.sin(a0 + spin) * R * 0.5, R * s0 * 0.5, 0, 7); ctx.fill(); });
    // town
    const town = spin, tx = cx + Math.cos(town) * R, ty = cy - Math.sin(town) * R;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, 7); ctx.fill();
    // Moon
    const mr = R * 2.4, mx = cx + Math.cos(moonA) * mr, my = cy - Math.sin(moonA) * mr;
    ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, mr, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(mx, my, R * 0.27, 0, 7); ctx.fill();
    // water level at the town
    const lvl = 0.2 * Math.cos(2 * (town - moonA)) + 0.09 * Math.cos(2 * (town - sunA));
    hist.push(lvl); if (hist.length > 400) hist.shift();
    const gy = h * 0.82, gh = h * 0.12; ctx.fillStyle = '#171717'; ctx.fillRect(14, gy - gh, w - 28, gh * 2);
    ctx.strokeStyle = COL.light; ctx.lineWidth = 3; ctx.beginPath(); hist.forEach((v, i) => { const x = 14 + i / 400 * (w - 28), y = gy - v / 0.3 * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
    text(ctx, 'water height at the town', 22, gy - gh + 18, { c: '#a3a3a3', size: 12 });
    const align = Math.abs(Math.cos(moonA - sunA));
    label(ctx, align > 0.92 ? 'Sun and Moon lined up: spring tides' : align < 0.25 ? 'Sun and Moon at right angles: neap tides' : `Day ${Math.floor(day) + 1} of the Moon’s month`, w - 16, 30, { align: 'right', bg: align > 0.92 ? COL.gravity : '#000', fg: align > 0.92 ? '#000' : '#fff' });
  } });
  bindRange('tSp', v => v.toFixed(1) + '×', v => sp = v);
}

/* ---------- 6. spacetime sheet (3D) ---------- */
{
  const host = document.getElementById('sheetGl');
  const s = stage3d(host, { camPos: [0, 9, 13], autoRotate: 0.15, zoom: false });
  s.scene.add(new THREE.AmbientLight(0xffffff, 0.7)); const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(-5, 10, 6); s.scene.add(dl);
  let M = 1.2, V = 1, marble = null;
  const N = 60, L = 22;
  const depth = (x, z) => -M * 3 / Math.sqrt((x * x + z * z) * 0.3 + 1);
  const geo = new THREE.BufferGeometry(); const lineCount = (N + 1) * N * 2; const arr = new Float32Array(lineCount * 2 * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: COL.gravity }));
  s.scene.add(lines);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({ color: COL.motion, roughness: 0.5 }));
  s.scene.add(ball);
  const mb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
  s.scene.add(mb);
  const trailN = 300, tp = new Float32Array(trailN * 3), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setDrawRange(0, 0);
  s.scene.add(new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffffff })));
  let trailLen = 0;
  function rebuild() {
    let k = 0;
    for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) {
      const a = (i / N - 0.5) * L, b1 = (j / N - 0.5) * L, b2 = ((j + 1) / N - 0.5) * L;
      arr.set([a, depth(a, b1), b1, a, depth(a, b2), b2, b1, depth(b1, a), a, b2, depth(b2, a), a], k); k += 12;
    }
    geo.attributes.position.needsUpdate = true;
    ball.scale.setScalar(0.5 + M * 0.45); ball.position.y = depth(0, 0) + ball.scale.x * 0.9;
  }
  rebuild();
  const launch = () => { marble = { x: -9, z: 3.2, vx: 2.2 * V, vz: 0, alive: true }; trailLen = 0; };
  s.tick = dt => {
    if (marble && marble.alive) {
      for (let i = 0; i < 6; i++) {
        const h0 = dt / 6, r2 = marble.x * marble.x + marble.z * marble.z, r = Math.sqrt(r2);
        const acc = -M * 7 / (r2 + 0.6);
        marble.vx += acc * marble.x / r * h0; marble.vz += acc * marble.z / r * h0;
        marble.x += marble.vx * h0; marble.z += marble.vz * h0;
        if (r < 0.9 + M * 0.3) marble.alive = false;
        if (Math.abs(marble.x) > L / 2 || Math.abs(marble.z) > L / 2) marble.alive = false;
      }
      const y = depth(marble.x, marble.z) + 0.3; mb.position.set(marble.x, y, marble.z);
      if (trailLen < trailN) { tp.set([marble.x, y, marble.z], trailLen * 3); trailLen++; } else { tp.copyWithin(0, 3); tp.set([marble.x, y, marble.z], (trailN - 1) * 3); }
      tg.setDrawRange(0, trailLen); tg.attributes.position.needsUpdate = true;
    }
    mb.visible = !!marble && marble.alive;
  };
  bindRange('sM', v => v.toFixed(2) + '×', v => { M = v; rebuild(); });
  bindRange('sV', v => v.toFixed(2) + '×', v => V = v);
  document.getElementById('sGo').addEventListener('click', launch);
  launch();
}
