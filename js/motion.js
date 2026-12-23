import { sim, pointer, bindRange, bindSeg, COL } from './site.js';
import { initHero } from './heroes.js';
import { arrowTo, label, text, clamp } from './draw.js';

initHero('motion');
const BG = '#0e0e10';

/* ---------- 1. speed and acceleration ---------- */
{
  const cv = document.getElementById('carCv');
  let a = 2, v = 0, x = 0, T = 0, run = false, hist = [];
  const reset = () => { v = 0; x = 0; T = 0; run = false; hist = [[0, 0, 0]]; out(); };
  const out = () => {
    document.getElementById('carT').textContent = T.toFixed(1) + ' s';
    document.getElementById('carV').textContent = Math.round(v * 3.6) + ' km/h';
    document.getElementById('carX').textContent = Math.round(x) + ' m';
  };
  sim(cv, { draw(ctx, w, h, t, dt) {
    if (run && T < 20) {
      v = clamp(v + a * dt, 0, 45); x += v * dt; T += dt; hist.push([T, x, v]); out();
      if (T >= 20) run = false;
    }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    // road
    const ry = h * 0.2;
    ctx.fillStyle = '#222'; ctx.fillRect(0, ry - 26, w, 52);
    ctx.fillStyle = '#555'; const off = (x * 12) % 60; for (let k = -1; k < w / 60 + 1; k++) ctx.fillRect(k * 60 - off, ry - 2, 30, 4);
    const cx = w * 0.3; ctx.fillStyle = COL.motion; ctx.fillRect(cx - 34, ry - 22, 68, 22); ctx.fillRect(cx - 18, ry - 36, 36, 16);
    ctx.fillStyle = '#fff'; [cx - 20, cx + 20].forEach(wx => { ctx.beginPath(); ctx.arc(wx, ry + 2, 8, 0, 7); ctx.fill(); });
    if (a !== 0 && run) arrowTo(ctx, cx + (a > 0 ? 40 : -40), ry - 12, cx + (a > 0 ? 40 + a * 14 : -40 + a * 14), ry - 12, a > 0 ? COL.quantum : '#ff6b6b', 4);
    // graphs
    const gy = h * 0.4, gh = h * 0.5, gw = (w - 60) / 2;
    graph(ctx, 20, gy, gw, gh, 'distance (m)', hist.map(p => [p[0], p[1]]), 600, COL.motion);
    graph(ctx, 40 + gw, gy, gw, gh, 'speed (km/h)', hist.map(p => [p[0], p[2] * 3.6]), 160, COL.light);
  } });
  function graph(ctx, x0, y0, gw, gh, name, pts, ymax, c) {
    ctx.fillStyle = '#1a1a1c'; ctx.fillRect(x0, y0, gw, gh);
    ctx.fillStyle = '#444'; ctx.fillRect(x0, y0 + gh - 2, gw, 2); ctx.fillRect(x0, y0, 2, gh);
    text(ctx, name, x0 + 10, y0 + 20, { c: '#a1a1a6', size: 13 }); text(ctx, 'time →', x0 + gw - 8, y0 + gh - 10, { c: '#a1a1a6', size: 13, align: 'right' });
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath();
    pts.forEach(([t, y], i) => { const px = x0 + t / 20 * gw, py = y0 + gh - Math.min(y / ymax, 1) * (gh - 10); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.stroke();
  }
  bindRange('carA', v => (v > 0 ? '+' : '') + v.toFixed(1) + ' m/s²', val => a = val);
  document.getElementById('carGo').addEventListener('click', () => { if (T >= 20) reset(); run = true; });
  document.getElementById('carReset').addEventListener('click', reset);
  reset();
}

/* ---------- 2. inertia ---------- */
{
  const cv = document.getElementById('puckCv'), cap = document.getElementById('puckCap');
  let mu = 0.15, v = 0, x = 0, moving = false;
  sim(cv, { draw(ctx, w, h, t, dt) {
    if (moving) { const dec = mu * 9.8; v = Math.max(0, v - dec * dt); x += v * dt; if (v === 0) { moving = false; cap.innerHTML = `Stopped after <strong>${x.toFixed(1)} metres</strong>.`; } else if (mu === 0) cap.innerHTML = `No friction at all: still going after <strong>${x.toFixed(0)} m</strong>, and it will never stop.`; }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const surfCol = { 0.5: '#4a2f2a', 0.15: '#5a4126', 0.02: '#2b4d5a', 0: '#000' }[mu];
    const fy = h * 0.62; ctx.fillStyle = surfCol; ctx.fillRect(0, fy, w, h - fy);
    if (mu === 0) { for (let i = 0; i < 80; i++) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5; ctx.fillRect((i * 137 - x * 30) % w + (x * 30 > i * 137 ? w : 0) - 0, (i * 71) % (h * 0.9), 2, 2); } ctx.globalAlpha = 1; }
    const PX = 40; // pixels per metre
    const camX = Math.max(0, x - (w * 0.4) / PX);
    ctx.fillStyle = '#fff'; ctx.font = '500 13px "Inter Variable", sans-serif'; ctx.textAlign = 'center';
    for (let m = Math.floor(camX); m < camX + w / PX + 1; m++) { const sx = 30 + (m - camX) * PX; ctx.fillStyle = m % 5 ? '#888' : '#fff'; ctx.fillRect(sx - 1, fy + 6, 2, m % 5 ? 8 : 16); if (m % 5 === 0) ctx.fillText(m + ' m', sx, fy + 34); }
    const px = 30 + (x - camX) * PX;
    ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.ellipse(px, fy - 9, 26, 9, 0, 0, 7); ctx.fill(); ctx.fillRect(px - 26, fy - 18, 52, 9); ctx.beginPath(); ctx.ellipse(px, fy - 18, 26, 9, 0, 0, 7); ctx.fillStyle = '#ffd59a'; ctx.fill();
    if (moving && mu > 0) arrowTo(ctx, px - 30, fy - 12, px - 30 - mu * 160, fy - 12, '#ff6b6b', 4);
    if (moving) label(ctx, `${v.toFixed(1)} m/s`, px, fy - 40, { align: 'center' });
  } });
  bindSeg('#surf', v0 => { mu = +v0; });
  document.getElementById('puckGo').addEventListener('click', () => { v = 6; x = 0; moving = true; cap.textContent = 'Sliding…'; });
}

/* ---------- 3. F = ma ---------- */
{
  const cv = document.getElementById('fmaCv');
  let F = 40, m = 10, v = 0, x = 0, tt = 0, marks = [];
  const reset = () => { v = 0; x = 0; tt = 0; marks = []; };
  sim(cv, { draw(ctx, w, h, t, dt) {
    const a = F / m; v = Math.min(v + a * dt, 60); x += v * dt; tt += dt;
    if (Math.floor(tt) > marks.length - 1) marks.push(x);
    document.getElementById('fA').textContent = a.toFixed(1) + ' m/s²';
    document.getElementById('fV').textContent = v.toFixed(1) + ' m/s';
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const fy = h * 0.7, PX = 14, span = (w - 80) / PX;
    if (x > span) reset();
    ctx.fillStyle = '#222'; ctx.fillRect(0, fy, w, h - fy);
    marks.forEach((mx, i) => { const sx = 40 + mx * PX; ctx.fillStyle = COL.motion; ctx.fillRect(sx - 2, fy + 8, 4, 18); text(ctx, i + 's', sx, fy + 44, { c: '#a1a1a6', size: 12, align: 'center' }); });
    const size = 26 + Math.cbrt(m) * 12, bx = 40 + x * PX;
    ctx.fillStyle = '#fff'; ctx.fillRect(bx - size / 2, fy - size, size, size);
    text(ctx, m + ' kg', bx, fy - size / 2 + 5, { c: '#000', size: 13, weight: 700, align: 'center' });
    if (F > 0) arrowTo(ctx, bx - size / 2 - 8 - F * 1.4, fy - size / 2, bx - size / 2 - 6, fy - size / 2, COL.motion, 6, 16);
    text(ctx, 'Marks show where the box was at each second: the gaps grow because it keeps speeding up.', 20, 28, { c: '#a1a1a6', size: 13 });
  } });
  bindRange('fF', v => v + ' N', val => F = val);
  bindRange('fM', v => v + ' kg', val => m = val);
  document.getElementById('fReset').addEventListener('click', reset);
}

/* ---------- 4. third law ---------- */
{
  const cv = document.getElementById('skateCv');
  let m1 = 40, m2 = 80, v1 = 0, v2 = 0, x1 = 0, x2 = 0, push = 0;
  const J = 80; // the push, in newton-seconds
  sim(cv, { draw(ctx, w, h, t, dt) {
    if (push > 0) push -= dt;
    x1 -= v1 * dt; x2 += v2 * dt;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const fy = h * 0.75; ctx.fillStyle = '#cfe9ee'; ctx.globalAlpha = 0.15; ctx.fillRect(0, fy, w, h - fy); ctx.globalAlpha = 1;
    const PX = 40, c = w / 2;
    const draw1 = (xx, m, col, dir) => {
      const r = 10 + Math.cbrt(m) * 4, sx = c + xx * PX;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sx, fy - r * 3.2, r * 0.7, 0, 7); ctx.fill();
      ctx.fillRect(sx - r * 0.6, fy - r * 2.5, r * 1.2, r * 2.3); ctx.fillRect(sx - r * 0.8, fy - 4, r * 1.6, 4);
      text(ctx, m + ' kg', sx, fy + 26, { c: '#fff', size: 13, align: 'center', weight: 700 });
      return { sx, r };
    };
    const a = draw1(x1 - 0.6, m1, COL.motion), b = draw1(x2 + 0.6, m2, COL.light);
    if (push > 0) { arrowTo(ctx, c - 8, fy - 60, a.sx + a.r, fy - 60, COL.motion, 5); arrowTo(ctx, c + 8, fy - 60, b.sx - b.r, fy - 60, COL.light, 5); }
    if (Math.abs(x1) * PX > w / 2 + 60) { x1 = 0; x2 = 0; v1 = v2 = 0; }
  } });
  const out = () => {
    document.getElementById('sk1').textContent = v1.toFixed(2) + ' m/s';
    document.getElementById('sk2').textContent = v2.toFixed(2) + ' m/s';
    document.getElementById('skP').textContent = `${(m1 * v1).toFixed(0)} left, ${(m2 * v2).toFixed(0)} right → 0`;
  };
  bindRange('m1', v => v + ' kg', v => { m1 = v; });
  bindRange('m2', v => v + ' kg', v => { m2 = v; });
  document.getElementById('skGo').addEventListener('click', () => { x1 = x2 = 0; v1 = J / m1; v2 = J / m2; push = 0.5; out(); });
}

/* ---------- 5. falling ---------- */
{
  const cv = document.getElementById('dropCv');
  const G = { earth: 9.81, vacuum: 9.81, moon: 1.62, jupiter: 24.79 };
  let world = 'earth', st = null;
  const drop = () => { st = { t: 0, h: { y: 0, v: 0, done: 0 }, f: { y: 0, v: 0, done: 0 } }; document.getElementById('dH').textContent = '…'; document.getElementById('dF').textContent = '…'; };
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = world === 'moon' ? '#050505' : BG; ctx.fillRect(0, 0, w, h);
    const top = h * 0.12, ground = h * 0.86, PXM = (ground - top) / 2;
    ctx.fillStyle = world === 'moon' ? '#777' : world === 'jupiter' ? '#a9784f' : '#2b4a2b'; ctx.fillRect(0, ground, w, h - ground);
    for (let m = 0; m <= 2; m += 0.5) { const yy = top + m * PXM; ctx.fillStyle = '#333'; ctx.fillRect(16, yy, 12, 2); text(ctx, (2 - m).toFixed(1) + ' m', 34, yy + 5, { c: '#888', size: 12 }); }
    const g = G[world], air = world === 'earth';
    if (st) {
      for (let k = 0; k < 4; k++) {
        const ddt = dt / 4; st.t += ddt;
        [['h', 0.002], ['f', g / 0.45 / 0.45]].forEach(([key, kd]) => {
          const o = st[key]; if (o.done) return;
          const drag = air ? kd * o.v * o.v : 0; o.v += (g - drag) * ddt; o.y += o.v * ddt;
          if (o.y >= 2) { o.y = 2; o.done = st.t; document.getElementById(key === 'h' ? 'dH' : 'dF').textContent = st.t.toFixed(2) + ' s'; }
        });
      }
    }
    const hy = top + (st ? st.h.y : 0) * PXM, fyy = top + (st ? st.f.y : 0) * PXM, hx = w * 0.4, fx = w * 0.65;
    ctx.fillStyle = COL.motion; ctx.fillRect(hx - 4, hy - 46, 8, 46); ctx.fillRect(hx - 22, hy - 50, 44, 16);
    const sway = st && air && !st.f.done ? Math.sin(st.t * 5) * 14 : 0;
    ctx.save(); ctx.translate(fx + sway, fyy - 24); ctx.rotate(sway * 0.02);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(14, 0, 0, 24); ctx.quadraticCurveTo(-14, 0, 0, -24); ctx.fill();
    ctx.fillStyle = BG; ctx.fillRect(-1, -20, 2, 46); ctx.restore();
    text(ctx, 'hammer', hx, ground + 26, { c: '#fff', size: 13, align: 'center' }); text(ctx, 'feather', fx, ground + 26, { c: '#fff', size: 13, align: 'center' });
    text(ctx, `g = ${g} m/s²`, w - 16, 26, { c: COL.motion, size: 15, weight: 700, align: 'right' });
  } });
  bindSeg('#world', v => { world = v; st = null; document.getElementById('dH').textContent = '–'; document.getElementById('dF').textContent = '–'; });
  document.getElementById('dropGo').addEventListener('click', drop);
}

/* ---------- 6. throwing ---------- */
{
  const cv = document.getElementById('cannonCv');
  let ang = 45, spd = 20, g = 9.8, shots = [], cur = null;
  const R = (v, a) => v * v * Math.sin(2 * a * Math.PI / 180) / g;
  sim(cv, { draw(ctx, w, h, t, dt) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const maxR = 30 * 30 / g * 1.05, ground = h * 0.88, ox = 40, sc = (w - 70) / maxR;
    ctx.fillStyle = '#222'; ctx.fillRect(0, ground, w, h - ground);
    for (let m = 0; m <= maxR; m += g > 5 ? 10 : 50) { const sx = ox + m * sc; ctx.fillStyle = '#444'; ctx.fillRect(sx, ground, 2, 8); if (m % (g > 5 ? 20 : 100) === 0) text(ctx, m + ' m', sx, ground + 24, { c: '#888', size: 12, align: 'center' }); }
    if (cur) { cur.t += dt * (g > 5 ? 1.5 : 6); const T = 2 * cur.v * Math.sin(cur.a * Math.PI / 180) / g; if (cur.t >= T) { cur.t = T; shots.push(cur); cur = null; } }
    const path = (s, col, lw, upto) => {
      const rad = s.a * Math.PI / 180, T = upto ?? 2 * s.v * Math.sin(rad) / g;
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
      for (let k = 0; k <= 60; k++) { const tt = T * k / 60, X = s.v * Math.cos(rad) * tt, Y = s.v * Math.sin(rad) * tt - 0.5 * g * tt * tt; const px = ox + X * sc, py = ground - Y * sc; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke();
      return [ox + s.v * Math.cos(rad) * T * sc, ground - (s.v * Math.sin(rad) * T - 0.5 * g * T * T) * sc];
    };
    shots.forEach((s, i) => { const end = path(s, i === shots.length - 1 ? COL.motion : '#5a4a2f', 3); text(ctx, s.a + '°', end[0], end[1] - 10, { c: '#fff', size: 12, align: 'center' }); });
    if (cur) { const p = path(cur, COL.motion, 3, cur.t); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fill(); }
    // cannon
    ctx.save(); ctx.translate(ox, ground - 6); ctx.rotate(-ang * Math.PI / 180); ctx.fillStyle = '#fff'; ctx.fillRect(0, -7, 44, 14); ctx.restore();
    ctx.fillStyle = COL.motion; ctx.beginPath(); ctx.arc(ox, ground - 4, 14, Math.PI, 0); ctx.fill();
    if (g < 5) text(ctx, 'Moon: shown 6× faster than real time', w - 16, 26, { c: '#a1a1a6', size: 13, align: 'right' });
  } });
  bindRange('cAng', v => v + '°', v => ang = v);
  bindRange('cSpd', v => v + ' m/s', v => spd = v);
  bindSeg('#cWorld', v => { g = +v; shots = []; cur = null; });
  document.getElementById('cFire').addEventListener('click', () => {
    cur = { a: ang, v: spd, t: 0 };
    const rad = ang * Math.PI / 180;
    document.getElementById('cR').textContent = R(spd, ang).toFixed(1) + ' m';
    document.getElementById('cH').textContent = ((spd * Math.sin(rad)) ** 2 / (2 * g)).toFixed(1) + ' m';
    document.getElementById('cT').textContent = (2 * spd * Math.sin(rad) / g).toFixed(2) + ' s';
  });
  document.getElementById('cClear').addEventListener('click', () => { shots = []; });
}

/* ---------- 7. energy ---------- */
{
  const cv = document.getElementById('skaterCv');
  let mu = 0, x = -4.2, v = 0, E0 = null, drag = false, heat = 0;
  const g = 9.8, k = 0.22, f = x => k * x * x, fp = x => 2 * k * x; // half-pipe y = k x², x in metres
  E0 = g * f(x);
  let geo = { sc: 1, ox: 0, oy: 0 };
  sim(cv, { draw(ctx, w, h, t, dt) {
    if (!drag) for (let i = 0; i < 8; i++) {
      const d = dt / 8, th = Math.atan(fp(x));
      let acc = -g * Math.sin(th);
      if (mu && Math.abs(v) > 1e-3) acc -= Math.sign(v) * mu * g * Math.cos(th);
      v += acc * d; x += v * Math.cos(th) * d;
      if (mu && Math.abs(v) < 0.02 && Math.abs(x) < 0.05) { v = 0; }
      x = clamp(x, -4.6, 4.6);
    }
    const PE = g * f(x), KE = 0.5 * v * v; heat = Math.max(0, E0 - PE - KE);
    if (!mu) { // keep numerical drift out of a frictionless demo
      const want = E0 - PE; if (want > 0) v = Math.sign(v || 1) * Math.sqrt(2 * want);
    }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const sc = Math.min((w * 0.68) / 10, (h * 0.8) / 5), ox = w * 0.38, oy = h * 0.88; geo = { sc, ox, oy };
    ctx.fillStyle = '#262626'; ctx.beginPath(); ctx.moveTo(ox - 5 * sc, oy - f(5) * sc);
    for (let X = -5; X <= 5; X += 0.1) ctx.lineTo(ox + X * sc, oy - f(X) * sc);
    ctx.lineTo(ox + 5 * sc, oy + 20); ctx.lineTo(ox - 5 * sc, oy + 20); ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = 4; ctx.beginPath(); for (let X = -5; X <= 5; X += 0.1) { const px = ox + X * sc, py = oy - f(X) * sc; X === -5 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); } ctx.stroke();
    // skater
    const th = Math.atan(fp(x)), sx = ox + x * sc, sy = oy - f(x) * sc;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-th);
    ctx.fillStyle = COL.motion; ctx.fillRect(-16, -6, 32, 5); ctx.fillRect(-5, -36, 10, 30); ctx.beginPath(); ctx.arc(0, -44, 8, 0, 7); ctx.fill(); ctx.restore();
    // bars
    const bx = w - 150, bh = h * 0.62, by = h * 0.12, tot = Math.max(E0, 0.001);
    [['height', PE, COL.light], ['motion', KE, COL.motion], ['heat', heat, '#ff6b6b']].forEach(([n, val, c], i) => {
      const x0 = bx + i * 46; ctx.fillStyle = '#222'; ctx.fillRect(x0, by, 34, bh);
      const hh = clamp(val / tot, 0, 1) * bh; ctx.fillStyle = c; ctx.fillRect(x0, by + bh - hh, 34, hh);
      text(ctx, n, x0 + 17, by + bh + 20, { c: '#fff', size: 12, align: 'center' });
    });
  } });
  const toX = e => { const p = pointer(cv, e); return clamp((p.x - geo.ox) / geo.sc, -4.6, 4.6); };
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); x = toX(e); v = 0; document.getElementById('skHint').style.opacity = 0; });
  cv.addEventListener('pointermove', e => { if (drag) { x = toX(e); v = 0; E0 = g * f(x); } });
  cv.addEventListener('pointerup', () => { drag = false; E0 = g * f(x); });
  bindSeg('#fric', val => { mu = +val; E0 = g * f(x) + 0.5 * v * v; });
}
