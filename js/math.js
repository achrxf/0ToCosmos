import { sim, pointer, bindRange, bindSeg, COL, sup, reduceMotion } from './site.js';
import { initHero } from './heroes.js';
import { arrowTo, label } from './draw.js';

initHero('math');

/* ---------- 1. powers of ten ---------- */
{
  const OBJ = [
    [1.7e-15, 'Proton', 'A proton, one of the pieces in the centre of every atom.'],
    [1.1e-10, 'Hydrogen atom', 'A hydrogen atom, the simplest atom there is.'],
    [2.5e-9, 'DNA strand', 'The width of a strand of DNA, the molecule that carries your genes.'],
    [1.2e-7, 'Flu virus', 'A flu virus, far too small for an ordinary microscope.'],
    [8e-6, 'Red blood cell', 'A red blood cell. You have about 25 trillion of them.'],
    [8e-5, 'Human hair', 'The width of a human hair.'],
    [4e-3, 'Ant', 'An ant.'],
    [1.7, 'You', 'You, about 1.7 metres tall.'],
    [25, 'Blue whale', 'A blue whale, the biggest animal that has ever lived.'],
    [330, 'Eiffel Tower', 'The Eiffel Tower, 330 metres tall.'],
    [8849, 'Everest', 'Mount Everest, 8.8 km above sea level.'],
    [3.474e6, 'Moon', 'The Moon, 3,474 km across.'],
    [1.2742e7, 'Earth', 'The Earth, 12,742 km across.'],
    [1.398e8, 'Jupiter', 'Jupiter, 11 Earths across.'],
    [1.3927e9, 'Sun', 'The Sun, 109 Earths across.'],
    [2.99e11, 'Earth’s orbit', 'Earth’s path around the Sun, about 300 million km across.'],
    [9.0e12, 'Neptune’s orbit', 'The orbit of Neptune, the outermost planet.'],
    [9.46e15, 'Light-year', 'One light-year: how far light travels in a year.'],
    [4.0e16, 'Nearest star', 'The distance to Proxima Centauri, the nearest star: 4.2 light-years.'],
    [9.5e20, 'Milky Way', 'Our galaxy, the Milky Way: about 100,000 light-years across.'],
    [2.4e22, 'To Andromeda', 'The distance to the Andromeda galaxy: 2.5 million light-years.'],
    [8.8e26, 'Observable universe', 'The observable universe: about 93 billion light-years across.'],
  ];
  const cols = [COL.math, COL.light, COL.space, COL.quantum, COL.motion, COL.gravity];
  const cv = document.getElementById('powersCv'), cap = document.getElementById('powCap');
  let e = 0, playing = false;
  const s = sim(cv, { animate: true, draw(ctx, w, h, t, dt) {
    if (playing) { e += dt * 2.6; if (e >= 27) { e = 27; playing = false; } slider.value = e; slider.dispatchEvent(new Event('input')); }
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const R0 = w * 0.3, cx = w / 2, cy = h / 2;
    let best = null, bd = 99;
    OBJ.forEach(([size, name], i) => {
      const r = R0 * size / Math.pow(10, e) / 2;
      const d = Math.abs(Math.log10(size) - e - 0.15); if (d < bd) { bd = d; best = i; }
      if (r < 1.5 || r > w * 2) return;
      ctx.globalAlpha = 0.16; ctx.fillStyle = cols[i % cols.length]; ctx.beginPath(); ctx.arc(cx, cy + R0 / 2 - r, r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = cols[i % cols.length]; ctx.lineWidth = 2.5; ctx.stroke();
      if (r > 10 && r < w * 0.6) { ctx.fillStyle = '#fff'; ctx.font = '500 14px "Inter Variable", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(name, cx, cy + R0 / 2 - 2 * r - 8); }
    });
    // ruler showing the current scale
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - R0 / 2, h - 34, R0, 6);
    ctx.font = '700 16px "Inter Variable", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`this bar = ${scaleName(e)}`, cx, h - 44);
    if (best !== null) cap.innerHTML = `<strong>${OBJ[best][1]}.</strong> ${OBJ[best][2]}`;
  } });
  const slider = bindRange('pow', v => `10${sup(Math.round(v))} m`, v => { e = v; s.redraw(); });
  slider.addEventListener('pointerdown', () => playing = false);
  document.getElementById('powPlay').addEventListener('click', () => { e = -15; playing = true; s.start(); });
  function scaleName(x) {
    const p = Math.round(x);
    const named = { '-15': 'a femtometre', '-12': 'a picometre', '-9': 'a nanometre', '-6': 'a micrometre', '-3': 'a millimetre', '-2': 'a centimetre', 0: '1 metre', 3: '1 kilometre', 6: '1,000 km', 9: '1 million km', 16: 'about 1 light-year', 21: 'about 100,000 light-years', 25: 'about a billion light-years' };
    return named[p] || `10${sup(p)} metres`;
  }
}

/* ---------- 2. pi ---------- */
{
  const cv = document.getElementById('piCv'), cap = document.getElementById('piCap');
  let mode = 'roll', size = 0.7, sides = 6, t0 = performance.now() / 1000;
  const easeInOut = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const s = sim(cv, { draw(ctx, w, h) {
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    if (mode === 'roll') {
      const d = Math.min(h * 0.5, (w - 60) / 3.9) * size, r = d / 2, x0 = 30, ground = h * 0.78;
      const T = Math.min(1, (performance.now() / 1000 - t0) / 3.2), th = (reduceMotion ? 1 : easeInOut(T)) * Math.PI * 2;
      const cx = x0 + r * th, cy = ground - r;
      // width marks
      for (let k = 1; k <= 4; k++) {
        const x = x0 + d * k; if (x > w - 10) break;
        ctx.fillStyle = '#444'; ctx.fillRect(x - 1.5, ground, 3, 18);
        ctx.fillStyle = '#a1a1a6'; ctx.font = '500 14px "Inter Variable", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${k} width${k > 1 ? 's' : ''}`, x, ground + 36);
      }
      ctx.fillStyle = '#333'; ctx.fillRect(0, ground, w, 4);
      ctx.fillStyle = COL.math; ctx.fillRect(x0, ground - 2, r * th, 8);
      // circle: remaining edge
      ctx.strokeStyle = COL.math; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI / 2 + th, Math.PI / 2 + Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#555'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
      // diameter bar
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(th); ctx.fillStyle = '#fff'; ctx.fillRect(-r, -2, d, 4); ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill();
      const ratio = th / Math.PI;
      cap.innerHTML = `Unrolled so far: <strong>${ratio.toFixed(3)} widths</strong>. ${T >= 1 ? 'One full turn is always π ≈ 3.14159 widths, whatever the size.' : ''}`;
      if (T < 1) requestAnimationFrame(() => s.redraw());
    } else {
      const cx = w / 2, cy = h / 2, R = h * 0.4, n = sides;
      ctx.fillStyle = 'rgba(255, 209, 92,0.12)'; poly(ctx, cx, cy, R / Math.cos(Math.PI / n), n); ctx.fill();
      ctx.strokeStyle = COL.light; ctx.lineWidth = 3; poly(ctx, cx, cy, R / Math.cos(Math.PI / n), n); ctx.stroke();
      ctx.strokeStyle = COL.math; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      ctx.strokeStyle = COL.space; ctx.lineWidth = 3; poly(ctx, cx, cy, R, n); ctx.stroke();
      const lo = n * Math.sin(Math.PI / n), hi = n * Math.tan(Math.PI / n);
      cap.innerHTML = `With ${n} sides: inside shape gives <strong style="color:${COL.space}">${lo.toFixed(4)}</strong>, outside gives <strong style="color:${COL.light}">${hi.toFixed(4)}</strong>. π is squeezed in between.`;
    }
  } , animate: false });
  function poly(ctx, cx, cy, R, n) { ctx.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2; i ? ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)) : ctx.moveTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); } }
  bindSeg('#piMode', v => { mode = v; document.getElementById('piSizeRow').hidden = v !== 'roll'; document.getElementById('piSidesRow').hidden = v === 'roll'; document.getElementById('piRoll').hidden = v !== 'roll'; t0 = performance.now() / 1000; s.redraw(); });
  bindRange('piSize', v => Math.round(v * 100) + '%', v => { size = v; t0 = performance.now() / 1000; s.redraw(); });
  bindRange('piSides', v => v, v => { sides = v; s.redraw(); });
  document.getElementById('piRoll').addEventListener('click', () => { t0 = performance.now() / 1000; s.redraw(); });
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { t0 = performance.now() / 1000; s.redraw(); } }, { threshold: 0.5 }).observe(cv);
}

/* ---------- 3. circles to waves ---------- */
{
  const cv = document.getElementById('waveCv');
  let w0 = 1, size = 0.8, th = 0;
  sim(cv, { draw(ctx, w, h, t, dt) {
    th += dt * w0 * 2;
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const R = h * 0.36 * size, cx = h * 0.42, cy = h / 2, penX = cx + h * 0.42, v = 90;
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(penX, cy - 1, w - penX, 2);
    ctx.strokeStyle = '#444'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    const px = cx + Math.cos(th) * R, py = cy - Math.sin(th) * R;
    ctx.strokeStyle = COL.math; ctx.lineWidth = 4; ctx.beginPath();
    for (let x = 0; x < w - penX; x += 2) { const y = cy - Math.sin(th - (w0 * 2) * x / v) * R; x ? ctx.lineTo(penX + x, y) : ctx.moveTo(penX + x, y); }
    ctx.stroke();
    ctx.setLineDash([5, 7]); ctx.strokeStyle = '#888'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(penX, py); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#666'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 8, 0, 7); ctx.fill();
    ctx.fillStyle = COL.math; ctx.beginPath(); ctx.arc(penX, py, 8, 0, 7); ctx.fill();
  } });
  bindRange('wSpeed', v => v.toFixed(2) + '×', v => w0 = v);
  bindRange('wSize', v => Math.round(v * 100) + '%', v => size = v);
}

/* ---------- 4. graphs ---------- */
{
  const cv = document.getElementById('graphCv'), cap = document.getElementById('gCap');
  let mode = 'line', a = 1, b = 1, px = 2, drag = false;
  const f = x => mode === 'line' ? a * x + b : mode === 'sq' ? a * x * x / 3 + b : b + a * 3 * Math.sin(x);
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const U = w / 20, X = x => w / 2 + x * U, Y = y => h / 2 - y * U;
    ctx.fillStyle = '#1c1c1c'; for (let i = -10; i <= 10; i++) { ctx.fillRect(X(i), 0, 1, h); ctx.fillRect(0, Y(i), w, 1); }
    ctx.fillStyle = '#555'; ctx.fillRect(X(0) - 1, 0, 3, h); ctx.fillRect(0, Y(0) - 1, w, 3);
    ctx.fillStyle = '#a1a1a6'; ctx.font = '500 13px "Inter Variable", sans-serif'; ctx.textAlign = 'center';
    for (let i = -8; i <= 8; i += 2) if (i) { ctx.fillText(i, X(i), Y(0) + 18); ctx.fillText(i, X(0) - 14, Y(i) + 4); }
    ctx.fillText('x', w - 12, Y(0) - 10); ctx.fillText('y', X(0) + 14, 16);
    ctx.strokeStyle = COL.math; ctx.lineWidth = 4; ctx.beginPath();
    for (let x = -10; x <= 10; x += 0.05) { const yy = Y(f(x)); x === -10 ? ctx.moveTo(X(x), yy) : ctx.lineTo(X(x), yy); }
    ctx.stroke();
    const py = f(px);
    ctx.setLineDash([5, 6]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(px), Y(0)); ctx.lineTo(X(px), Y(py)); ctx.lineTo(X(0), Y(py)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(px), Y(py), 10, 0, 7); ctx.fill();
    label(ctx, `(${px.toFixed(1)}, ${py.toFixed(1)})`, X(px) + 14, Y(py) - 14);
    const rule = mode === 'line' ? `y = ${a.toFixed(1)}·x ${b < 0 ? '−' : '+'} ${Math.abs(b).toFixed(1)}` : mode === 'sq' ? `y = ${(a / 3).toFixed(2)}·x² ${b < 0 ? '−' : '+'} ${Math.abs(b).toFixed(1)}` : `y = ${b.toFixed(1)} + ${(a * 3).toFixed(1)}·sin(x)`;
    cap.innerHTML = `Rule: <strong>${rule}</strong>. Put in x = ${px.toFixed(1)}, get out y = ${py.toFixed(1)}. Drag the white dot.`;
  } });
  const move = e => { if (!drag) return; const p = pointer(cv, e); px = Math.max(-9.5, Math.min(9.5, (p.x - s.w / 2) / (s.w / 20))); s.redraw(); e.preventDefault(); };
  cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); move(e); });
  cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', () => drag = false);
  bindSeg('#gMode', v => { mode = v; s.redraw(); });
  bindRange('ga', v => v.toFixed(1), v => { a = v; s.redraw(); });
  bindRange('gb', v => v.toFixed(1), v => { b = v; s.redraw(); });
}

/* ---------- 5. doubling ---------- */
{
  const cv = document.getElementById('chessCv');
  let n = 1, running = false, acc = 0;
  const big = k => (1n << BigInt(k - 1));
  const tot = k => (1n << BigInt(k)) - 1n;
  const short = v => { const s = v.toString(); if (s.length <= 7) return Number(v).toLocaleString('en-US'); return `${s[0]}.${s[1]}×10${sup(s.length - 1)}`; };
  const s = sim(cv, { animate: true, draw(ctx, w, h, t, dt) {
    if (running) { acc += dt; if (acc > 0.14) { acc = 0; if (n < 64) { n++; paintText(); } else running = false; } }
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const m = 12, S = (w - m * 2) / 8;
    for (let i = 0; i < 64; i++) {
      const r = Math.floor(i / 8), c = i % 8, x = m + c * S, y = m + r * S;
      ctx.fillStyle = (r + c) % 2 ? '#1d1d1d' : '#262626'; ctx.fillRect(x, y, S, S);
      if (i < n) {
        const f = (i + 1) / 64; ctx.globalAlpha = 0.25 + f * 0.75; ctx.fillStyle = COL.math;
        const k = Math.max(0.18, Math.min(1, (i + 1) / 64 * 1.1)); ctx.fillRect(x + S * (1 - k) / 2, y + S * (1 - k) / 2, S * k, S * k); ctx.globalAlpha = 1;
        ctx.fillStyle = i + 1 > 20 ? '#000' : '#fff'; ctx.font = `700 ${Math.max(10, S * 0.2)}px "Inter Variable", sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(short(big(i + 1)), x + S / 2, y + S / 2 + S * 0.07);
      }
    }
  } });
  function paintText() {
    document.getElementById('chSq').textContent = n;
    document.getElementById('chOn').textContent = short(big(n));
    document.getElementById('chTot').textContent = short(tot(n));
    const grams = Number(tot(n)) * 0.025; // a grain of rice weighs about 25 mg
    let d;
    if (grams < 1) d = 'Less than a gram of rice so far.';
    else if (grams < 1000) d = `About ${Math.round(grams)} grams: a bowl of rice at most.`;
    else if (grams < 1e6) d = `About ${Math.round(grams / 1000).toLocaleString('en-US')} kg of rice.`;
    else if (grams < 5e14) d = `About ${Math.round(grams / 1e6).toLocaleString('en-US')} tonnes. A big lorry carries about 20.`;
    else d = `About ${(grams / 1e6 / 1e9).toFixed(0)} billion tonnes: roughly ${Math.round(grams / 5e14)} years of the whole world’s rice harvest.`;
    document.getElementById('chCap').textContent = d;
    s.redraw();
  }
  document.getElementById('chessStep').addEventListener('click', () => { if (n < 64) n++; paintText(); });
  document.getElementById('chessRun').addEventListener('click', () => { running = true; s.start(); });
  document.getElementById('chessReset').addEventListener('click', () => { n = 1; running = false; paintText(); });
  paintText();
}

/* ---------- 6. infinity ---------- */
{
  const cv = document.getElementById('infCv');
  let N = 1, shown = 1;
  sim(cv, { draw(ctx, w, h, t, dt) {
    shown += (N - shown) * Math.min(1, dt * 6);
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const bx = 24, bw = w - 48, by = 34, bh = 56;
    ctx.fillStyle = '#262626'; ctx.fillRect(bx, by, bw, bh);
    let x = 0;
    for (let k = 1; k <= Math.ceil(shown); k++) {
      const piece = Math.pow(0.5, k) * bw * Math.min(1, shown - k + 1);
      ctx.fillStyle = k % 2 ? COL.math : '#fff'; ctx.fillRect(bx + x, by, piece, bh); x += piece;
    }
    ctx.fillStyle = '#fff'; ctx.font = '500 14px "Inter Variable", sans-serif'; ctx.textAlign = 'left'; ctx.fillText('0', bx, by + bh + 20); ctx.textAlign = 'right'; ctx.fillText('1', bx + bw, by + bh + 20);
    // the race
    const ty = h * 0.72, L = w - 48, sc = L / 2.05;
    ctx.fillStyle = '#262626'; ctx.fillRect(24, ty, L, 6);
    const ach = 2 - Math.pow(0.5, shown - 1), tor = 2 - Math.pow(0.5, shown);
    ctx.fillStyle = COL.quantum; ctx.beginPath(); ctx.ellipse(24 + tor * sc, ty - 14, 18, 11, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24 + ach * sc, ty - 22, 10, 0, 7); ctx.fill(); ctx.fillRect(24 + ach * sc - 3, ty - 14, 6, 14);
    ctx.font = '500 14px "Inter Variable", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Achilles', 24 + ach * sc, ty + 30); ctx.fillStyle = COL.quantum; ctx.fillText('tortoise', 24 + tor * sc, ty - 34);
    ctx.fillStyle = COL.motion; ctx.fillRect(24 + 2 * sc - 2, ty - 40, 4, 52);
    ctx.fillStyle = '#a1a1a6'; ctx.fillText('they meet here', 24 + 2 * sc - 40, ty + 52);
  } });
  bindRange('infN', v => v, v => {
    N = v; const gap = Math.pow(0.5, v);
    document.getElementById('infSum').textContent = (1 - gap).toFixed(Math.min(12, v + 1)).replace(/0+$/, '') || '0';
    document.getElementById('infGap').textContent = gap < 1e-6 ? gap.toExponential(2) : String(+gap.toFixed(10));
  });
}

/* ---------- 7. vectors ---------- */
{
  const cv = document.getElementById('vecCv');
  let A = { x: 0, y: 3 }, B = { x: 4, y: 0 }, drag = null, hinted = false, gU = 1, gO = { x: 0, y: 0 };
  const s = sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h);
    const U = Math.min(w, h) / 10, O = { x: w * 0.16, y: h * 0.86 }, P = v => ({ x: O.x + v.x * U, y: O.y - v.y * U });
    ctx.fillStyle = 'rgba(111, 214, 255,0.10)'; ctx.fillRect(0, h * 0.12, w, h * 0.7);
    ctx.fillStyle = '#2b4a2b'; ctx.fillRect(0, h * 0.82, w, h * 0.18); ctx.fillRect(0, 0, w, h * 0.12);
    // current ripples
    ctx.strokeStyle = 'rgba(111, 214, 255,0.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 18; i++) { const yy = h * 0.16 + (i % 6) * h * 0.11, xx = ((i * 97 + t * 40 * Math.max(0.3, Math.abs(B.x))) % (w + 60)) - 30; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 24, yy); ctx.stroke(); }
    const pa = P(A), pc = P({ x: A.x + B.x, y: A.y + B.y });
    arrowTo(ctx, O.x, O.y, pc.x, pc.y, '#fff', 5);
    arrowTo(ctx, O.x, O.y, pa.x, pa.y, COL.motion, 5);
    arrowTo(ctx, pa.x, pa.y, pc.x, pc.y, COL.light, 5);
    // the boat moving along the real path
    const k = (t * 0.25) % 1; const bx = O.x + (pc.x - O.x) * k, by = O.y + (pc.y - O.y) * k;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(bx, by, 14, 8, Math.atan2(pa.y - O.y, pa.x - O.x), 0, 7); ctx.fill();
    [[pa, COL.motion], [pc, COL.light]].forEach(([p, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, 7); ctx.stroke(); });
    gU = U; gO = O;
  } });
  const set = () => {
    document.getElementById('vA').textContent = Math.hypot(A.x, A.y).toFixed(1) + ' km/h';
    document.getElementById('vB').textContent = Math.hypot(B.x, B.y).toFixed(1) + ' km/h';
    document.getElementById('vC').textContent = Math.hypot(A.x + B.x, A.y + B.y).toFixed(1) + ' km/h';
  };
  set();
  cv.addEventListener('pointerdown', e => {
    const p = pointer(cv, e), U = gU, O = gO;
    const pa = { x: O.x + A.x * U, y: O.y - A.y * U }, pc = { x: O.x + (A.x + B.x) * U, y: O.y - (A.y + B.y) * U };
    if (Math.hypot(p.x - pc.x, p.y - pc.y) < 30) drag = 'B'; else if (Math.hypot(p.x - pa.x, p.y - pa.y) < 30) drag = 'A'; else return;
    cv.setPointerCapture(e.pointerId);
    if (!hinted) { hinted = true; document.getElementById('vecHint').style.opacity = 0; }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const p = pointer(cv, e), U = gU, O = gO;
    const v = { x: Math.round((p.x - O.x) / U * 2) / 2, y: Math.round((O.y - p.y) / U * 2) / 2 };
    if (drag === 'A') A = { x: Math.max(-1, Math.min(8, v.x)), y: Math.max(0.5, Math.min(7, v.y)) };
    else B = { x: Math.max(-6, Math.min(9, v.x - A.x)), y: Math.max(-3, Math.min(3, v.y - A.y)) };
    set();
  });
  cv.addEventListener('pointerup', () => drag = null);
}
