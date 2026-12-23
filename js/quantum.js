import * as THREE from 'three';
import { sim, bindRange, bindSeg, COL } from './site.js';
import { initHero, stage3d, sampleOrbital, dotTexture } from './heroes.js';
import { label, text } from './draw.js';

initHero('quantum');
const BG = '#0e0e10';

/* ---------- 1. atoms in 3D ---------- */
{
  const host = document.getElementById('atomGl');
  const s = stage3d(host, { camPos: [0, 2, 11], autoRotate: 0.8, zoom: true });
  const geo = new THREE.BufferGeometry();
  const mat = new THREE.PointsMaterial({ color: COL.quantum, size: 0.055, map: dotTexture(), transparent: true, alphaTest: 0.5 });
  const cloud = new THREE.Points(geo, mat); s.scene.add(cloud);
  s.scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  const cache = {};
  bindSeg('#orb', k => {
    cache[k] = cache[k] || sampleOrbital(k, 16000, k === '1s' ? 0.75 : 1, 5);
    geo.setAttribute('position', new THREE.BufferAttribute(cache[k], 3)); geo.computeBoundingSphere();
    host.animate([{ opacity: 0.2, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'cubic-bezier(0.16,1,0.3,1)' });
  });
}

/* ---------- 2. photoelectric effect ---------- */
const nmColour = nm => {
  if (nm < 380) return '#c9a0ff';
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`;
};
{
  const cv = document.getElementById('phCv');
  let nm = 650, bright = 12, photons = [], electrons = [], count = 0, acc = 0;
  const W = 2.28;
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const E = 1240 / nm, col = nmColour(nm), plateX = w * 0.62;
    acc += dt * bright * 3;
    while (acc > 1) { acc--; photons.push({ x: 20, y: h * 0.15 + Math.random() * h * 0.2, tx: plateX, ty: h * 0.3 + Math.random() * h * 0.45 }); }
    ctx.fillStyle = '#9aa3ad'; ctx.fillRect(plateX, h * 0.22, 26, h * 0.62);
    text(ctx, 'sodium metal', plateX + 13, h * 0.92, { c: '#a1a1a6', size: 12, align: 'center' });
    // lamp
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(26, h * 0.24, 16, 0, 7); ctx.fill();
    photons = photons.filter(p => {
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), sp = 520 * dt;
      if (d < sp) {
        if (E > W) { const v = Math.sqrt(E - W) * 160; electrons.push({ x: plateX + 26, y: p.ty, vx: v * (0.6 + Math.random() * 0.4), vy: (Math.random() - 0.5) * v * 0.8 }); count++; }
        return false;
      }
      p.x += dx / d * sp; p.y += dy / d * sp;
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
      for (let k = 0; k < 14; k++) { const q = k / 13, X = p.x - dx / d * q * 22, Y = p.y - dy / d * q * 22 + Math.sin(q * 12 + t * 30) * 3; k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
      ctx.stroke(); return true;
    });
    electrons = electrons.filter(e => { e.x += e.vx * dt; e.y += e.vy * dt; ctx.fillStyle = COL.quantum; ctx.beginPath(); ctx.arc(e.x, e.y, 4, 0, 7); ctx.fill(); return e.x < w + 10 && e.y > -10 && e.y < h + 10; });
    if (E <= W) label(ctx, 'Each photon is too weak: no electrons', w - 16, 30, { align: 'right', bg: '#5a1f1f' });
    else label(ctx, 'Electrons knocked out!', w - 16, 30, { align: 'right', bg: COL.quantum, fg: '#000' });
    document.getElementById('phN').textContent = count;
  } });
  const fmt = v => v + ' nm' + (v < 380 ? ' (ultraviolet)' : '');
  bindRange('phL', fmt, v => { nm = v; count = 0; document.getElementById('phE').textContent = (1240 / v).toFixed(2) + ' eV'; });
  bindRange('phB', v => v, v => bright = v);
}

/* ---------- 3. spectral lines ---------- */
{
  const cv = document.getElementById('scCv'), cap = document.getElementById('scCap');
  const LINES = { // nm of the brightest visible lines
    H: [656, 486, 434, 410],
    He: [447, 471, 492, 502, 588, 668],
    Na: [589, 589.6, 568.8, 498.3],
  };
  let el = 'H', n = 2, target = 2, emitted = [], photon = null, wait = 0;
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const top = h * 0.08, ladH = h * 0.56, lx = 40, lw = w * 0.42;
    const yOf = k => top + ladH * (1 - (1 - 1 / (k * k)) / (1 - 1 / 36)) * 0.98 + (k === 1 ? 0 : 0);
    if (el === 'H') {
      for (let k = 1; k <= 6; k++) { const y = yOf(k); ctx.fillStyle = k === 2 ? '#666' : '#333'; ctx.fillRect(lx, y, lw, 4); if (k <= 3 || k === 6) text(ctx, k === 6 ? 'rungs 4, 5, 6…' : 'rung ' + k, lx + lw + 10, y + (k === 6 ? -4 : 6), { c: '#888', size: 12 }); }
      // electron
      if (wait > 0) { wait -= dt; if (wait <= 0 && n > 2) { const lam = 1240 / (13.6 * (1 / 4 - 1 / (n * n))); photon = { lam, x: lx + lw * 0.5, y: yOf(n), t: 0 }; emitted.push(Math.round(lam)); n = 2; cap.innerHTML = `Drop to rung 2: a photon of <strong>${Math.round(lam)} nm</strong>.`; } }
      const ey = yOf(n); ctx.fillStyle = COL.quantum; ctx.beginPath(); ctx.arc(lx + lw * 0.5, ey - 6, 9, 0, 7); ctx.fill();
    } else {
      text(ctx, el === 'He' ? 'Helium has its own ladder: a different set of colours.' : 'Sodium’s famous pair of yellow lines (street lights used to glow with them).', lx, top + 20, { c: '#a1a1a6', size: 14 });
      LINES[el].forEach((l, i) => { const y = top + 60 + i * 30; ctx.fillStyle = nmColour(l); ctx.fillRect(lx, y, (l - 380) / 320 * lw, 10); text(ctx, l + ' nm', lx + lw + 10, y + 10, { c: '#888', size: 12 }); });
    }
    if (photon) {
      photon.t += dt; const px = photon.x + photon.t * 500; const c = nmColour(photon.lam);
      ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 40; k++) { const X = px - k * 2, Y = photon.y + Math.sin((X) / 8) * 6; k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
      if (px > w + 60) photon = null;
    }
    // spectrum strip
    const sy = h * 0.74, sh = h * 0.18;
    ctx.fillStyle = '#050505'; ctx.fillRect(20, sy, w - 40, sh);
    const lines = el === 'H' ? emitted : LINES[el];
    lines.forEach(l => { const x = 20 + (l - 380) / 320 * (w - 40); ctx.fillStyle = nmColour(l); ctx.fillRect(x - 2, sy, 4, sh); });
    text(ctx, '380 nm (violet)', 24, sy + sh + 18, { c: '#888', size: 12 }); text(ctx, '700 nm (red)', w - 24, sy + sh + 18, { c: '#888', size: 12, align: 'right' });
  } });
  bindSeg('#el', v => { el = v; emitted = []; photon = null; n = 2; cap.textContent = v === 'H' ? 'Hydrogen’s visible lines: drops that end on rung 2.' : v === 'He' ? 'Helium’s barcode. Its yellow 588 nm line was first seen in the Sun in 1868.' : 'Sodium’s barcode is dominated by two yellow lines at 589 nm.'; document.querySelectorAll('#spectra [data-n]').forEach(b => b.disabled = v !== 'H'); });
  document.querySelectorAll('#spectra [data-n]').forEach(b => b.addEventListener('click', () => { if (el !== 'H') return; n = +b.dataset.n; wait = 0.7; cap.textContent = `Electron lifted to rung ${n}…`; }));
}

/* ---------- 4. double slit ---------- */
{
  const cv = document.getElementById('dsCv');
  let watch = false, rate = 30, hits = [], acc = 0, flying = [];
  const counts = new Float32Array(200);
  const sample = () => { // rejection-sample a landing spot (-1..1) from the pattern
    for (;;) {
      const y = Math.random() * 2 - 1, env = Math.exp(-y * y * 3.2);
      const p = watch ? (Math.exp(-((y - 0.22) ** 2) * 30) + Math.exp(-((y + 0.22) ** 2) * 30)) / 1.05 : env * Math.cos(y * 14) ** 2;
      if (Math.random() < p) return y;
    }
  };
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const gunX = 40, slitX = w * 0.32, scrX = w * 0.62, cy = h / 2;
    acc += dt * rate; while (acc > 1) { acc--; flying.push({ x: gunX, y: cy, ty: sample(), s: Math.random() < 0.5 ? -1 : 1 }); }
    ctx.fillStyle = '#555'; ctx.fillRect(slitX - 4, 0, 8, cy - 30); ctx.fillRect(slitX - 4, cy - 14, 8, 28); ctx.fillRect(slitX - 4, cy + 30, 8, h - cy - 30);
    if (watch) { ctx.fillStyle = COL.motion; ctx.fillRect(slitX - 16, cy - 30, 6, 16); ctx.fillRect(slitX - 16, cy + 14, 6, 16); text(ctx, 'detector on', slitX, 22, { c: COL.motion, size: 12, align: 'center', weight: 700 }); }
    ctx.fillStyle = '#222'; ctx.fillRect(scrX, 0, 8, h);
    ctx.fillStyle = '#fff'; ctx.fillRect(gunX - 20, cy - 10, 26, 20);
    flying = flying.filter(p => {
      p.x += dt * 700;
      const y = p.x < slitX ? cy + (p.s * 22) * (p.x - gunX) / (slitX - gunX) : cy + p.s * 22 + (p.ty * h * 0.45 - p.s * 22) * (p.x - slitX) / (scrX - slitX);
      if (p.x >= scrX) { hits.push(p.ty); counts[Math.min(199, Math.max(0, Math.floor((p.ty + 1) * 100)))]++; return false; }
      if (!watch && p.x > slitX) { ctx.globalAlpha = 0.25; ctx.fillStyle = COL.quantum; ctx.fillRect(p.x, cy - 22 + (p.ty * h * 0.45 + 22) * (p.x - slitX) / (scrX - slitX), 3, 3); ctx.globalAlpha = 1; }
      ctx.fillStyle = COL.quantum; ctx.beginPath(); ctx.arc(p.x, y, 3, 0, 7); ctx.fill(); return true;
    });
    if (hits.length > 6000) hits = hits.slice(-6000);
    // dots on the screen, and the histogram beside it
    ctx.fillStyle = COL.quantum;
    for (let i = 0; i < hits.length; i++) { const r = ((i * 2654435761) % 1000) / 1000; ctx.globalAlpha = 0.7; ctx.fillRect(scrX + 12 + r * 60, cy + hits[i] * h * 0.45, 2, 2); }
    ctx.globalAlpha = 1;
    let mx = 1; for (const c of counts) mx = Math.max(mx, c);
    for (let i = 0; i < 200; i++) { const y = cy + (i / 100 - 1) * h * 0.45, L = counts[i] / mx * (w - scrX - 110); ctx.fillStyle = 'rgba(79, 220, 134,0.7)'; ctx.fillRect(scrX + 84, y, L, h * 0.45 / 100 + 0.5); }
    document.getElementById('dsN').textContent = hits.length.toLocaleString('en-US') + ' electrons so far';
  } });
  const clear = () => { hits = []; counts.fill(0); flying = []; };
  bindSeg('#dsWatch', v => { watch = v === '1'; clear(); });
  bindRange('dsR', v => v + ' per second', v => rate = v);
  document.getElementById('dsClear').addEventListener('click', clear);
}

/* ---------- 5. uncertainty ---------- */
{
  const cv = document.getElementById('unCv');
  let a = 0.25, parts = [];
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const sx = w * 0.3, scr = w * 0.9, cy = h / 2, gap = a * h * 0.5;
    const spread = Math.min(1.2, 0.035 / a); // angular spread grows as the slit narrows
    for (let k = 0; k < 4; k++) parts.push({ x: 20, y: cy + (Math.random() - 0.5) * h * 0.4, ang: 0, passed: false });
    ctx.fillStyle = '#555'; ctx.fillRect(sx - 4, 0, 8, cy - gap / 2); ctx.fillRect(sx - 4, cy + gap / 2, 8, h);
    parts = parts.filter(p => {
      p.x += dt * 380 * Math.cos(p.ang); p.y += dt * 380 * Math.sin(p.ang);
      if (!p.passed && p.x >= sx - 4) { if (Math.abs(p.y - cy) > gap / 2) return false; p.passed = true; const g = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; p.ang = g * spread; }
      if (p.x > scr) return false;
      ctx.fillStyle = COL.quantum; ctx.fillRect(p.x, p.y, 3, 3); return true;
    });
    ctx.fillStyle = '#222'; ctx.fillRect(scr, 0, 6, h);
    const halfW = Math.min(h / 2, Math.tan(Math.min(1.2, spread)) * (scr - sx) * 0.6 + gap / 2);
    ctx.fillStyle = 'rgba(79, 220, 134,0.4)'; ctx.fillRect(scr + 8, cy - halfW, 14, halfW * 2);
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  } });
  bindRange('unW', v => Math.round(v * 100) + '%', v => {
    a = v; document.getElementById('unX').textContent = v < 0.12 ? 'Very precisely' : v < 0.3 ? 'Fairly well' : 'Roughly';
    document.getElementById('unP').textContent = 0.035 / v > 0.45 ? 'Very wide' : 0.035 / v > 0.15 ? 'Medium' : 'Narrow';
  });
}

/* ---------- 6. tunnelling ---------- */
{
  const cv = document.getElementById('tnCv');
  let W = 0.8, H = 1.6, fired = 0, through = 0, balls = [], acc = 0;
  const P = () => Math.exp(-2 * Math.sqrt(2 * (H - 1)) * W * 2.2); // energy fixed at 1 unit
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const bx = w * 0.5, bw = W * w * 0.08, ground = h * 0.8, unit = h * 0.28;
    // barrier and the energy level of the particles
    ctx.fillStyle = '#333'; ctx.fillRect(bx, ground - H * unit, bw, H * unit);
    ctx.setLineDash([6, 6]); ctx.strokeStyle = COL.quantum; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, ground - unit); ctx.lineTo(w, ground - unit); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, 'particle energy', 14, ground - unit - 8, { c: COL.quantum, size: 12 });
    // the wave: oscillating on the left, decaying inside, small on the right
    const p = P(), amp = 26, k = 0.12;
    ctx.strokeStyle = 'rgba(79, 220, 134,0.7)'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let x = 0; x < w; x += 2) {
      let y;
      if (x < bx) y = Math.sin(k * x - t * 6) * amp;
      else if (x < bx + bw) y = Math.sin(k * bx - t * 6) * amp * Math.exp(-(x - bx) / bw * Math.log(1 / Math.sqrt(Math.max(p, 1e-9))));
      else y = Math.sin(k * x - t * 6) * amp * Math.sqrt(p);
      const Y = h * 0.22 + y; x ? ctx.lineTo(x, Y) : ctx.moveTo(x, Y);
    }
    ctx.stroke(); text(ctx, 'the particle’s wave', 14, 22, { c: '#a1a1a6', size: 12 });
    acc += dt * 6; while (acc > 1) { acc--; balls.push({ x: 10, v: 260, decided: false, pass: false }); fired++; }
    balls = balls.filter(b => {
      if (!b.decided && b.x + b.v * dt >= bx - 8) { b.decided = true; b.pass = Math.random() < p; if (b.pass) { through++; b.x = bx + bw + 8; } else b.v = -b.v; }
      b.x += b.v * dt; ctx.fillStyle = b.pass ? '#fff' : COL.quantum; ctx.beginPath(); ctx.arc(b.x, ground - unit, b.pass ? 7 : 5, 0, 7); ctx.fill();
      return b.x > -10 && b.x < w + 10;
    });
    ctx.fillStyle = '#222'; ctx.fillRect(0, ground, w, h - ground);
    document.getElementById('tnC').textContent = `${through} / ${fired}`;
  } });
  const upd = () => { const p = P(); document.getElementById('tnP').textContent = p > 0.01 ? (p * 100).toFixed(1) + '%' : p > 1e-5 ? (p * 100).toFixed(4) + '%' : 'almost never'; fired = through = 0; };
  bindRange('tnW', v => v.toFixed(2), v => { W = v; upd(); });
  bindRange('tnH', v => v.toFixed(2) + '× the energy', v => { H = v; upd(); });
}
