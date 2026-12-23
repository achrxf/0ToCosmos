import { sim, bindRange, bindSeg, COL, sup, reduceMotion } from './site.js';
import { initHero } from './heroes.js';
import { label, text, globe } from './draw.js';

initHero('light');
const BG = '#0e0e10';

/* ---------- 1. waves ---------- */
{
  const cv = document.getElementById('waveCv');
  let mode = 't', lam = 0.4, amp = 0.6; const speed = 1; // screen-widths per... unit
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const N = mode === 't' ? 46 : 70, cy = h / 2, A = amp * h * 0.3, L = lam * w, ph = t * speed * w * 0.25;
    for (let i = 0; i < N; i++) {
      const x0 = 30 + i / (N - 1) * (w - 60), s = Math.sin((x0 - ph) / L * Math.PI * 2);
      const special = i === Math.floor(N / 3);
      if (mode === 't') {
        const y = cy - s * A; ctx.fillStyle = special ? COL.motion : COL.light;
        ctx.beginPath(); ctx.arc(x0, y, special ? 9 : 6, 0, 7); ctx.fill();
        if (special) { ctx.fillStyle = '#333'; ctx.fillRect(x0 - 1, cy - A - 10, 2, A * 2 + 20); }
      } else {
        const x = x0 - s * amp * 18;
        for (let k = 0; k < 9; k++) { ctx.fillStyle = special && k === 4 ? COL.motion : 'rgba(111, 214, 255,0.8)'; ctx.fillRect(x - 2, cy - h * 0.32 + k * h * 0.08, special && k === 4 ? 8 : 4, special && k === 4 ? 8 : 4); }
      }
    }
    text(ctx, mode === 't' ? 'The orange bead only moves up and down.' : 'Each air layer only shuffles back and forth.', 20, 28, { c: '#a1a1a6', size: 13 });
  } });
  const f = () => { document.getElementById('wvF').textContent = (speed * 0.25 / lam).toFixed(2) + ' crests per second'; };
  bindSeg('#wvMode', v => mode = v);
  bindRange('wvL', v => Math.round(v * 100) + '%', v => { lam = v; f(); });
  bindRange('wvA', v => Math.round(v * 100) + '%', v => amp = v);
}

/* ---------- 2. spectrum ---------- */
{
  const cv = document.getElementById('specCv'), cap = document.getElementById('spCap');
  const BANDS = [
    [-14, -11, 'Gamma rays', '#9d97ff', 'From exploding stars, lightning and radioactive atoms. The most energetic light of all.'],
    [-11, -8, 'X-rays', '#6fd6ff', 'Pass through skin but not bone, which is why hospitals use them. Hot gas around black holes glows in X-rays.'],
    [-8, Math.log10(3.8e-7), 'Ultraviolet', '#c9a0ff', 'Gives you sunburn. Bees can see some of it; flowers have patterns only in ultraviolet.'],
    [Math.log10(3.8e-7), Math.log10(7e-7), 'Visible light', '#ffffff', 'The tiny slice our eyes evolved to see, because the Sun is brightest here.'],
    [Math.log10(7e-7), -3, 'Infrared', '#ff7a55', 'Felt as heat. TV remotes, night-vision cameras and the James Webb Space Telescope use it.'],
    [-3, -0.5, 'Microwaves', '#ff9f45', 'Heat food and carry Wi-Fi and phone signals. The afterglow of the Big Bang is microwaves too.'],
    [-0.5, 4, 'Radio', '#ffd15c', 'Waves from centimetres to kilometres long. Radio, TV, and the hiss of distant galaxies.'],
  ];
  let L = -6.3;
  const visCol = nm => { // rough wavelength to colour
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    return `rgb(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0})`;
  };
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const x = v => 20 + (v + 12) / 15 * (w - 40), by = h * 0.62, bh = 46;
    BANDS.forEach(([a, b, n, c]) => {
      const x0 = x(Math.max(a, -12)), x1 = x(Math.min(b, 3));
      if (n === 'Visible light') { for (let px = x0; px < x1; px++) { ctx.fillStyle = visCol(380 + (px - x0) / (x1 - x0) * 320); ctx.fillRect(px, by, 1, bh); } }
      else { ctx.fillStyle = c; ctx.globalAlpha = 0.25; ctx.fillRect(x0, by, x1 - x0, bh); ctx.globalAlpha = 1; }
      text(ctx, n, (x0 + x1) / 2, by + bh + 20, { c: '#a1a1a6', size: 12, align: 'center' });
    });
    const band = BANDS.find(([a, b]) => L >= a && L < b);
    const mx = x(L); ctx.fillStyle = '#fff'; ctx.fillRect(mx - 2, by - 10, 4, bh + 20);
    // the wave itself, drawn with a squeezed or stretched wavelength
    const lamPx = 8 + (L + 12) / 15 * 180, col = band[2] === 'Visible light' ? visCol(Math.pow(10, L) * 1e9) : band[3];
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
    for (let px = 0; px < w; px += 1.5) { const y = h * 0.28 + Math.sin((px - t * 60) / lamPx * Math.PI * 2) * h * 0.13; px ? ctx.lineTo(px, y) : ctx.moveTo(px, y); }
    ctx.stroke();
    label(ctx, band[2], 20, 34, { bg: col, fg: '#000' });
    cap.innerHTML = `<strong>${band[2]}.</strong> ${band[4]}`;
  } });
  const fmtL = v => { const m = Math.pow(10, v); if (m >= 1) return m.toFixed(m < 10 ? 1 : 0) + ' m'; if (m >= 1e-3) return (m * 100).toFixed(1) + ' cm'; if (m >= 1e-6) return (m * 1e6).toFixed(1) + ' µm'; if (m >= 1e-9) return (m * 1e9).toFixed(0) + ' nm'; return `10${sup(Math.round(v))} m`; };
  bindRange('spL', fmtL, v => L = v);
}

/* ---------- 3. speed of light ---------- */
{
  const cv = document.getElementById('lsCv'), cap = document.getElementById('lsCap');
  const D = [ // km, seconds, label, note
    [40075, 40075 / 299792, 'Round the Earth', 'Light could circle the Earth about 7.5 times in one second.', COL.light],
    [384400, 384400 / 299792, 'The Moon', 'Shown in real time. Astronauts’ replies always arrived with a pause.', '#ccc'],
    [149.6e6, 149.6e6 / 299792, 'The Sun', 'Sped up. In real life: 8 minutes 19 seconds.', COL.math],
    [225e6, 225e6 / 299792, 'Mars (average)', 'Sped up. Between about 3 and 22 minutes depending on where the planets are, so Mars rovers can never be steered live.', COL.motion],
    [4.5e9, 4.5e9 / 299792, 'Neptune', 'Sped up. About 4 hours, each way.', COL.gravity],
    [4.0e13, 4.0e13 / 299792, 'Proxima Centauri', 'Sped up enormously. 4.2 years, at the fastest speed there is.', COL.space],
  ];
  let k = 1, start = null;
  const human = s => s < 60 ? s.toFixed(2) + ' s' : s < 3600 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : s < 86400 * 2 ? (s / 3600).toFixed(1) + ' hours' : (s / 31557600).toFixed(2) + ' years';
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const d = D[k], x0 = 60, x1 = w - 60, cy = h * 0.5;
    for (let i = 0; i < 70; i++) { ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.25; ctx.fillRect((i * 191) % w, (i * 83) % h, 1.5, 1.5); } ctx.globalAlpha = 1;
    globe(ctx, 'earth', x0, cy, 26, { lon: -15 });
    { const g = ['earth', 'moon', 'sun', 'mars', 'neptune'][k]; if (g) globe(ctx, g, x1, cy, k === 1 ? 16 : 26, { shade: g !== 'sun', back: d[4] }); else { ctx.fillStyle = d[4]; ctx.beginPath(); ctx.arc(x1, cy, 14, 0, 7); ctx.fill(); } }
    text(ctx, 'Earth', x0, cy + 50, { c: '#fff', size: 13, align: 'center' }); text(ctx, d[2], x1, cy + 50, { c: '#fff', size: 13, align: 'center' });
    ctx.fillStyle = '#222'; ctx.fillRect(x0 + 30, cy - 2, x1 - x0 - 54, 4);
    if (start !== null) {
      const dur = Math.min(d[1], 4); const el = (performance.now() / 1000 - start);
      const f = Math.min(el / dur, 1);
      const px = x0 + 30 + f * (x1 - x0 - 54);
      ctx.fillStyle = COL.light; ctx.fillRect(x0 + 30, cy - 3, px - x0 - 30, 6);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, cy, 7, 0, 7); ctx.fill();
      label(ctx, human(f * d[1]), px, cy - 22, { align: 'center', bg: COL.light, fg: '#000' });
    }
  } });
  const set = () => {
    const d = D[k];
    document.getElementById('lsD').textContent = d[0] >= 1e9 ? (d[0] / 1e9).toFixed(1) + ' billion km' : d[0] >= 1e6 ? (d[0] / 1e6).toFixed(1) + ' million km' : d[0].toLocaleString('en-US') + ' km';
    if (d[0] > 1e12) document.getElementById('lsD').textContent = '40 trillion km';
    document.getElementById('lsT').textContent = human(d[1]);
    cap.textContent = d[3];
  };
  bindSeg('#lsDest', v => { k = +v; start = null; set(); });
  document.getElementById('lsGo').addEventListener('click', () => { start = performance.now() / 1000; });
}

/* ---------- 4. interference ---------- */
{
  const cv = document.getElementById('ifCv');
  let gap = 0.22, lam = 0.06;
  const GW = 150, GH = 104; const off = document.createElement('canvas'); off.width = GW; off.height = GH; const octx = off.getContext('2d'); const img = octx.createImageData(GW, GH);
  sim(cv, { draw(ctx, w, h, t) {
    const ph = reduceMotion ? 0 : t * 4;
    const s1 = [0.05, 0.5 - gap / 2], s2 = [0.05, 0.5 + gap / 2], k = Math.PI * 2 / lam, asp = GW / GH;
    const scr = new Float32Array(GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = i / GW * asp, y = j / GH;
      const r1 = Math.hypot(x - s1[0] * asp, y - s1[1]), r2 = Math.hypot(x - s2[0] * asp, y - s2[1]);
      const v = Math.sin(k * r1 - ph) / Math.sqrt(r1 + 0.05) + Math.sin(k * r2 - ph) / Math.sqrt(r2 + 0.05);
      const q = (j * GW + i) * 4, c = Math.max(-1, Math.min(1, v * 0.45));
      img.data[q] = 147 * (c > 0 ? c : 0) + 10; img.data[q + 1] = 241 * (c > 0 ? c : 0) + 10; img.data[q + 2] = 247 * (c > 0 ? c : 0) + 12; img.data[q + 3] = 255;
      if (i === GW - 1) { const a = Math.cos(k * (r1 - r2) / 2); scr[j] = a * a; }
    }
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, w * 0.9, h);
    ctx.fillStyle = '#000'; ctx.fillRect(w * 0.9, 0, w * 0.1, h);
    for (let j = 0; j < GH; j++) { ctx.fillStyle = `rgba(111, 214, 255,${scr[j]})`; ctx.fillRect(w * 0.92, j / GH * h, w * 0.06, h / GH + 1); }
    [s1, s2].forEach(s => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s[0] * w * 0.9, s[1] * h, 6, 0, 7); ctx.fill(); });
  } });
  bindRange('ifD', v => Math.round(v * 100) + '%', v => gap = v);
  bindRange('ifL', v => Math.round(v * 1000) / 10 + '%', v => lam = v);
}

/* ---------- 5. light clocks ---------- */
{
  const cv = document.getElementById('ckCv');
  let beta = 0.6, ticksA = 0, ticksB = 0, pa = 0, pb = 0;
  sim(cv, { draw(ctx, w, h, t, dt) {
    const g = Math.sqrt(1 - beta * beta);
    const rate = 0.9; // ticks per second for the still clock
    pa += dt * rate; pb += dt * rate * g;
    if (pa >= 1) { pa -= 1; ticksA++; } if (pb >= 1) { pb -= 1; ticksB++; }
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const Lh = h * 0.28, half = w / 2;
    // still clock
    const draw = (cx, top, p, ticks, name, moving) => {
      ctx.fillStyle = '#555'; ctx.fillRect(cx - 40, top, 80, 6); ctx.fillRect(cx - 40, top + Lh, 80, 6);
      const up = p < 0.5, f = up ? p * 2 : (1 - p) * 2; const y = top + Lh - f * Lh + 3;
      ctx.fillStyle = COL.light; ctx.beginPath(); ctx.arc(cx, y, 8, 0, 7); ctx.fill();
      text(ctx, name, cx, top + Lh + 34, { c: '#fff', size: 14, align: 'center', weight: 700 });
      text(ctx, ticks + ' ticks', cx, top + Lh + 56, { c: COL.light, size: 16, align: 'center', weight: 700 });
    };
    draw(w * 0.16, h * 0.12, pa, ticksA, 'Your clock', false);
    // moving clock: drawn travelling across the right part, leaving its zig-zag path
    const span = w * 0.62, x0 = w * 0.34, cyc = 4; // the clock crosses the panel in `cyc` of its own ticks
    const pos = ((ticksB + pb) % cyc) / cyc, cx = x0 + pos * span;
    ctx.strokeStyle = 'rgba(111, 214, 255,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
    const n0 = Math.floor((ticksB + pb) / cyc) * cyc;
    for (let s = n0; s <= ticksB + pb; s += 0.02) { const pp = s % 1, f = pp < 0.5 ? pp * 2 : (1 - pp) * 2; const X = x0 + ((s - n0) / cyc) * span, Y = h * 0.12 + Lh - f * Lh + 3; s === n0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
    if (beta > 0.01) ctx.stroke();
    ctx.fillStyle = '#222'; ctx.fillRect(x0 - 10, h * 0.12 + Lh + 70, span + 20, 4);
    draw(beta > 0.01 ? cx : x0 + span / 2, h * 0.12, pb, ticksB, 'Clock on the train', true);
    if (beta > 0.01) text(ctx, '→ ' + Math.round(beta * 100) + '% of light speed', w - 20, h - 16, { c: COL.motion, size: 13, align: 'right', weight: 700 });
  } });
  bindRange('ckV', v => v.toFixed(2) + ' c', v => {
    beta = v; ticksA = ticksB = 0; pa = pb = 0;
    const g = Math.sqrt(1 - v * v);
    document.getElementById('ckR').textContent = Math.round(g * 100) + '% speed';
    const months = 12 * g; document.getElementById('ckY').textContent = months >= 11.95 ? '1 year' : months.toFixed(1) + ' months';
  });
}

/* ---------- 6. E = mc² ---------- */
{
  const cv = document.getElementById('emCv'), cap = document.getElementById('emCap');
  let lm = -3; // log10 of kg
  const REF = [
    [1e4, 'An AA battery', COL.gravity],
    [1.7e9, 'A full tank of petrol', COL.motion],
    [3.8e10, 'A home’s electricity for a year', COL.quantum],
    [1e9, 'A lightning bolt, roughly', '#ff6b6b'],
    [1.1e20, 'All the world’s electricity for a year', COL.math],
    [3.8e20, 'The Sun’s output in a millionth of a second', '#ffffff'],
  ];
  const fmtJ = E => { const e = Math.floor(Math.log10(E)); return `${(E / Math.pow(10, e)).toFixed(1)} × 10${sup(e)} J`; };
  const s = sim(cv, { animate: false, draw(ctx, w, h) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const m = Math.pow(10, lm), E = m * 9e16;
    const rows = [...REF.map(r => [...r, false]), [E, 'Your mass as pure energy', COL.light, true]].sort((a, b) => a[0] - b[0]);
    const x0 = 20, bw = w - 40, lo = 3, hi = 21.5, rh = (h - 40) / rows.length;
    rows.forEach(([v, n, c, me], i) => {
      const y = 20 + i * rh, L = Math.max(4, (Math.log10(v) - lo) / (hi - lo) * bw);
      ctx.fillStyle = me ? c : '#262626'; ctx.fillRect(x0, y + 4, L, rh - 22);
      if (!me) { ctx.fillStyle = c; ctx.fillRect(x0, y + 4, 6, rh - 22); }
      text(ctx, n, x0 + 14, y + rh / 2 - 2, { c: me ? '#000' : '#fff', size: 13, weight: 700 });
      text(ctx, fmtJ(v), x0 + L + 8 > w - 120 ? w - 24 : x0 + L + 8, y + rh / 2 - 2, { c: me && x0 + L + 8 > w - 120 ? '#000' : '#a1a1a6', size: 12, align: x0 + L + 8 > w - 120 ? 'right' : 'left' });
    });
    const homes = E / 3.8e10;
    cap.innerHTML = `<strong>${fmtJ(E)}</strong>. ${homes >= 1 ? `Enough to power about ${homes < 10 ? homes.toFixed(1) : Math.round(homes).toLocaleString('en-US')} homes for a year.` : `That would power one home for about ${(homes * 365 * 24).toFixed(homes * 365 * 24 < 10 ? 1 : 0)} hours.`}`;
  } });
  const fmtM = v => { const m = Math.pow(10, v); if (m >= 1) return m.toFixed(m < 10 ? 1 : 0) + ' kg'; if (m >= 1e-3) return (m * 1000).toFixed(m < 1e-2 ? 1 : 0) + ' g'; if (m >= 1e-6) return (m * 1e6).toFixed(0) + ' mg'; return (m * 1e9).toFixed(0) + ' µg'; };
  bindRange('emM', fmtM, v => { lm = v; s.redraw(); });
}

/* ---------- 7. looking back in time ---------- */
{
  const cv = document.getElementById('lbCv'), cap = document.getElementById('lbCap');
  const year = new Date().getFullYear();
  const OBJ = [ // light travel time in seconds, name, colour, note
    [1.28, 'The Moon', '#ccc', 'You see the Moon as it was 1.3 seconds ago.'],
    [499, 'The Sun', COL.math, 'The sunlight on your skin left the Sun about 8 minutes ago.'],
    [2600, 'Jupiter', COL.motion, 'Jupiter as it was roughly 35 to 52 minutes ago, depending on where it is in its orbit.'],
    [4.24 * 3.156e7, 'Proxima Centauri', '#ff6b6b', `The nearest star, as it was 4.2 years ago: its light set off around ${year - 4}.`],
    [550 * 3.156e7, 'Betelgeuse', '#ff7a55', `A red supergiant in Orion, roughly 550 light-years away (the distance is uncertain). Its light left around the year ${year - 550}. It will explode one day; it may even have done so already.`],
    [26000 * 3.156e7, 'Centre of the Milky Way', COL.space, 'The heart of our galaxy, with its giant black hole: light from 26,000 years ago, during the last ice age.'],
    [2.5e6 * 3.156e7, 'Andromeda galaxy', COL.gravity, 'The most distant thing you can see with your bare eyes: light that left 2.5 million years ago, before our species existed.'],
    [1.3e10 * 3.156e7, 'The first galaxies', COL.quantum, 'The James Webb Space Telescope sees galaxies as they were over 13 billion years ago, when the universe was young.'],
    [1.38e10 * 3.156e7, 'Afterglow of the Big Bang', '#fff', 'The oldest light of all: released 380,000 years after the Big Bang, still arriving from every direction as faint microwaves.'],
  ];
  let X = 0;
  const human = s => s < 60 ? s.toFixed(1) + ' seconds' : s < 3600 ? Math.round(s / 60) + ' minutes' : s < 3.156e7 ? (s / 86400).toFixed(0) + ' days' : s < 3.156e10 ? Math.round(s / 3.156e7).toLocaleString('en-US') + ' years' : s < 3.156e16 ? (s / 3.156e13).toFixed(1).replace('.0', '') + ' million years' : (s / 3.156e16).toFixed(1) + ' billion years';
  sim(cv, { draw(ctx, w, h, t) {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, w, h);
    const sc = (w - 120) / 8, cy = h * 0.5;
    const camX = X;
    for (let i = 0; i < 200; i++) { const sx = ((i * 137.5 - camX * 160) % (w + 20) + w + 20) % (w + 20); ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.3; ctx.fillRect(sx, (i * 53) % h, 1.5, 1.5); } ctx.globalAlpha = 1;
    // each object sits at its index along the track
    OBJ.forEach(([s, n, c], i) => {
      const x = 60 + (i - camX + 0.0) * sc * 1.0 + 0;
      if (x < -60 || x > w + 60) return;
      const near = Math.abs(i - X) < 0.5;
      ctx.fillStyle = c; ctx.globalAlpha = near ? 1 : 0.45; ctx.beginPath(); ctx.arc(x + w * 0.35, cy, near ? 22 : 12, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      text(ctx, n, x + w * 0.35, cy + (near ? 48 : 36), { c: near ? '#fff' : '#888', size: near ? 15 : 12, align: 'center', weight: near ? 700 : 500 });
    });
    const i = Math.round(Math.min(OBJ.length - 1, X)); const o = OBJ[i];
    label(ctx, `Light from ${human(o[0])} ago`, w / 2, 40, { align: 'center', bg: COL.light, fg: '#000', size: 16 });
    cap.innerHTML = `<strong>${o[1]}.</strong> ${o[3]}`;
  } });
  bindRange('lbX', v => OBJ[Math.round(Math.min(OBJ.length - 1, v))][1], v => X = v);
}
