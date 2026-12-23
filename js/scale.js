// The scale of everything: objects drawn at true relative size, from the Planck length to the observable universe.
import * as THREE from 'three';
import { reduceMotion, rng, sup, paintRange } from './site.js';
import { award } from './passport.js';
import { planetMaterial, atmosphere, cloudShell } from './planets.js';

const $ = id => document.getElementById(id);
const cv = $('zoomCv'), ctx = cv.getContext('2d');
const LY = 9.4607e15, TAU = Math.PI * 2;

/* ---------- drawings: each paints inside a circle of radius 1 ---------- */
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
const ball = (c, x, y, r, col, dark) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.25, col); g.addColorStop(1, dark); c.fillStyle = g; circ(c, x, y, r); c.fill(); };
const cloud = (c, col, r = 1, a = 0.8) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(0.5, col.replace('A', a * 0.35)); g.addColorStop(1, col.replace('A', 0)); c.fillStyle = g; circ(c, 0, 0, r); c.fill(); };
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const seeded = (n, s, fn) => { const r = rng(s); for (let i = 0; i < n; i++) fn(r, i); };
const D = {
  planck(c, t) { c.lineWidth = 0.03; for (let k = 0; k < 5; k++) { c.strokeStyle = `rgba(111, 224, 208,${0.9 - k * 0.16})`; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 0.92 - k * 0.17 + 0.07 * Math.sin(a * (5 + k) + t * (1 + k * 0.4)); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); } },
  quark(c, t) { cloud(c, 'rgba(255, 122, 85,A)', 1, 0.7); circ(c, 0, 0, 0.12); c.fillStyle = '#fff'; c.fill(); },
  proton(c, t) {
    circ(c, 0, 0, 1); c.fillStyle = '#2a1410'; c.fill();
    const P = [0, 1, 2].map(i => { const a = t * 0.9 + i * TAU / 3, r = 0.45 + 0.07 * Math.sin(t * 2 + i * 2); return [Math.cos(a) * r, Math.sin(a) * r]; });
    c.strokeStyle = '#ffd9a0'; c.lineWidth = 0.05; P.forEach((p, i) => { const q = P[(i + 1) % 3]; c.beginPath(); for (let k = 0; k <= 40; k++) { const u = k / 40, n = Math.sin(u * Math.PI) * 0.09 * Math.sin(u * 40 - t * 8); const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); c.lineTo(p[0] + dx * u - dy / L * n, p[1] + dy * u + dx / L * n); } c.stroke(); });
    P.forEach((p, i) => ball(c, p[0], p[1], 0.2, i < 2 ? '#ff7a55' : '#93c4ff', i < 2 ? '#8e2f18' : '#23508a'));
  },
  nucleus(c) { seeded(90, 5, (r, i) => { const a = i * 2.4, d = Math.sqrt((89 - i) / 90) * 0.84; ball(c, Math.cos(a) * d, Math.sin(a) * d, 0.17, r() < 0.4 ? '#ff7a55' : '#c9ccd6', r() < 0.4 ? '#8e2f18' : '#4a4e5e'); }); },
  atom(c, t) { cloud(c, 'rgba(79, 220, 134,A)', 1, 0.75); seeded(70, 8, (r) => { const a = r() * TAU + t * 0.2, d = Math.pow(r(), 0.7) * 0.85; c.fillStyle = `rgba(210,255,196,${0.15 + 0.4 * r()})`; circ(c, Math.cos(a) * d, Math.sin(a) * d, 0.012); c.fill(); }); circ(c, 0, 0, 0.006); c.fillStyle = '#fff'; c.fill(); },
  water(c) { ball(c, -0.52, 0.4, 0.4, '#e8edf5', '#7d8699'); ball(c, 0.52, 0.4, 0.4, '#e8edf5', '#7d8699'); ball(c, 0, -0.12, 0.66, '#ff7a5c', '#8e2214'); },
  dna(c, t) {
    c.save(); circ(c, 0, 0, 1); c.clip(); for (let i = -14; i <= 14; i++) { const y = i / 14, a = y * 5 + t * 0.7, x = Math.cos(a) * 0.72, x2 = -x; c.lineWidth = 0.035; c.strokeStyle = ['#ffd15c', '#6fd6ff', '#4fdc86', '#ff8fbf'][(i + 28) % 4]; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y); c.stroke(); }
    for (const s of [1, -1]) for (let i = -44; i <= 44; i++) { const y = i / 44, a = y * 5 + t * 0.7, z = Math.sin(a) * s; circ(c, Math.cos(a) * 0.72 * s, y, 0.06 + z * 0.018); c.fillStyle = z > 0 ? '#ffffff' : '#7e8797'; c.fill(); } c.restore();
  },
  virus(c) { c.fillStyle = '#d98ba8'; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; c.save(); c.rotate(a); c.fillRect(0.72, -0.022, 0.18, 0.044); circ(c, 0.93, 0, 0.065); c.fill(); c.restore(); } ball(c, 0, 0, 0.78, '#ff8fbf', '#6d2a46'); seeded(26, 3, r => { const a = r() * TAU, d = Math.sqrt(r()) * 0.62; c.fillStyle = 'rgba(255,228,238,0.5)'; circ(c, Math.cos(a) * d, Math.sin(a) * d, 0.05); c.fill(); }); },
  wave(c, t) { c.lineWidth = 0.07; c.strokeStyle = '#7dff8a'; c.beginPath(); for (let i = 0; i <= 80; i++) { const x = i / 40 - 1; c.lineTo(x, Math.sin(x * Math.PI + (reduceMotion ? 0 : -t * 3)) * 0.42); } c.stroke(); c.fillStyle = '#fff'; c.fillRect(-1, 0.6, 2, 0.02); c.fillRect(-1, 0.52, 0.02, 0.18); c.fillRect(0.98, 0.52, 0.02, 0.18); },
  bacterium(c, t) { c.strokeStyle = '#6fae62'; c.lineWidth = 0.018; for (let k = 0; k < 4; k++) { c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30; c.lineTo(0.55 + u * 0.45, (k - 1.5) * 0.09 + Math.sin(u * 12 + t * 6 + k) * 0.05 * u * 2); } c.stroke(); } const g = c.createLinearGradient(0, -0.32, 0, 0.32); g.addColorStop(0, '#c9f5b9'); g.addColorStop(0.5, '#7cc76a'); g.addColorStop(1, '#2f5d27'); c.fillStyle = g; c.beginPath(); c.roundRect(-0.98, -0.3, 1.62, 0.6, 0.3); c.fill(); c.strokeStyle = 'rgba(20,60,20,0.5)'; c.lineWidth = 0.03; c.beginPath(); for (let i = 0; i < 60; i++) c.lineTo(-0.15 + Math.sin(i * 1.7) * 0.42, Math.cos(i * 2.3) * 0.13); c.stroke(); },
  blood(c) { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#7d1713'); g.addColorStop(0.35, '#a7231c'); g.addColorStop(0.72, '#e8493d'); g.addColorStop(0.92, '#c2312a'); g.addColorStop(1, '#6e130f'); c.fillStyle = g; circ(c, 0, 0, 1); c.fill(); },
  gauge(c) { c.fillStyle = '#9aa3b0'; poly(c, [[-1, -1], [-0.5, -1], [-0.5, 1], [-1, 1]]); c.fill(); poly(c, [[0.5, -1], [1, -1], [1, 1], [0.5, 1]]); c.fill(); c.strokeStyle = '#5d6572'; c.lineWidth = 0.02; for (let i = -9; i < 10; i++) { c.beginPath(); c.moveTo(-1, i / 10); c.lineTo(-0.5, i / 10 + 0.06); c.moveTo(0.5, i / 10); c.lineTo(1, i / 10 + 0.06); c.stroke(); } c.fillStyle = '#ffd15c'; c.fillRect(-0.5, -0.02, 1, 0.04); poly(c, [[-0.5, 0], [-0.36, -0.08], [-0.36, 0.08]]); c.fill(); poly(c, [[0.5, 0], [0.36, -0.08], [0.36, 0.08]]); c.fill(); },
  hair(c) { c.save(); circ(c, 0, 0, 1); c.clip(); const g = c.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, '#2a1a10'); g.addColorStop(0.35, '#a9744a'); g.addColorStop(0.5, '#d29a6a'); g.addColorStop(1, '#2a1a10'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.strokeStyle = 'rgba(30,16,8,0.6)'; c.lineWidth = 0.02; for (let i = -9; i < 11; i++) { c.beginPath(); for (let k = 0; k <= 20; k++) c.lineTo(k / 10 - 1, i / 8 + Math.sin(k * 0.9 + i * 2) * 0.05 + Math.pow(k / 10 - 1, 2) * 0.16); c.stroke(); } c.restore(); },
  sand(c) { const P = []; seeded(11, 17, (r, i) => { const a = i / 11 * TAU, d = 0.8 + r() * 0.2; P.push([Math.cos(a) * d, Math.sin(a) * d]); }); P.forEach((p, i) => { const q = P[(i + 1) % 11]; c.fillStyle = `hsl(${38 + (i % 3) * 4} 55% ${46 + 24 * Math.max(0, Math.cos(i / 11 * TAU + 2.4))}%)`; poly(c, [p, q, [q[0] * 0.45 - 0.05, q[1] * 0.4], [p[0] * 0.45 - 0.05, p[1] * 0.4]]); c.fill(); }); c.fillStyle = '#eecf93'; poly(c, P.map(p => [p[0] * 0.46 - 0.05, p[1] * 0.41])); c.fill(); },
  ant(c, t) { c.strokeStyle = '#8c4a2c'; c.lineWidth = 0.04; c.lineJoin = 'round'; for (const s of [1, -1]) for (let k = -1; k <= 1; k++) { const w = Math.sin(t * 6 + k * 2 + s) * 0.05; c.beginPath(); c.moveTo(k * 0.12, 0); c.lineTo(k * 0.34 + w, s * 0.3); c.lineTo(k * 0.52 + w, s * 0.56); c.stroke(); } for (const s of [1, -1]) { c.beginPath(); c.moveTo(0.6, s * 0.08); c.lineTo(0.8, s * 0.26); c.lineTo(0.98, s * 0.18); c.stroke(); } c.save(); c.scale(1, 0.72); ball(c, -0.6, 0, 0.38, '#b5603a', '#47200f'); ball(c, 0, 0, 0.2, '#b5603a', '#47200f'); c.restore(); ball(c, 0.52, 0, 0.2, '#c06b42', '#47200f'); },
  football(c) { ball(c, 0, 0, 1, '#f4f4f4', '#8a8f99'); c.save(); circ(c, 0, 0, 1); c.clip(); c.fillStyle = '#16181d'; const pent = (x, y, r, a) => poly(c, [0, 1, 2, 3, 4].map(i => [x + Math.cos(a + i * TAU / 5) * r, y + Math.sin(a + i * TAU / 5) * r])); pent(0, 0, 0.3, -Math.PI / 2); c.fill(); c.strokeStyle = '#4b505b'; c.lineWidth = 0.02; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; c.beginPath(); c.moveTo(Math.cos(a) * 0.3, Math.sin(a) * 0.3); c.lineTo(Math.cos(a) * 0.6, Math.sin(a) * 0.6); c.stroke(); pent(Math.cos(a + 0.628) * 0.88, Math.sin(a + 0.628) * 0.88, 0.27, a + 0.628); c.fill(); } c.restore(); },
  human(c) { c.fillStyle = '#6fd6ff'; circ(c, 0, -0.86, 0.125); c.fill(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#6fd6ff'; c.beginPath(); c.roundRect(-0.17, -0.69, 0.34, 0.66, 0.1); c.fill(); c.lineWidth = 0.095; c.beginPath(); c.moveTo(-0.17, -0.62); c.lineTo(-0.29, -0.3); c.lineTo(-0.27, -0.02); c.moveTo(0.17, -0.62); c.lineTo(0.3, -0.36); c.lineTo(0.45, -0.62); c.stroke(); c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.095, -0.06); c.lineTo(-0.11, 0.93); c.moveTo(0.095, -0.06); c.lineTo(0.12, 0.93); c.stroke(); },
  whale(c) { c.fillStyle = '#5f86ad'; c.beginPath(); c.moveTo(-0.98, 0.02); c.bezierCurveTo(-0.9, -0.24, -0.3, -0.27, 0.2, -0.12); c.bezierCurveTo(0.5, -0.04, 0.7, -0.02, 0.84, -0.03); c.lineTo(1, -0.2); c.lineTo(0.98, 0.0); c.lineTo(1, 0.16); c.lineTo(0.84, 0.04); c.bezierCurveTo(0.4, 0.14, -0.1, 0.26, -0.55, 0.22); c.bezierCurveTo(-0.85, 0.2, -1, 0.12, -0.98, 0.02); c.fill(); c.fillStyle = '#c3d6e8'; c.beginPath(); c.moveTo(-0.96, 0.08); c.bezierCurveTo(-0.7, 0.12, -0.3, 0.1, 0.05, 0.16); c.bezierCurveTo(-0.3, 0.25, -0.9, 0.26, -0.96, 0.08); c.fill(); c.fillStyle = '#4a6d92'; poly(c, [[-0.4, 0.1], [-0.18, 0.36], [-0.26, 0.09]]); c.fill(); circ(c, -0.7, 0.05, 0.014); c.fillStyle = '#0b1420'; c.fill(); },
  iss(c) { c.fillStyle = '#c9a24a'; for (const x of [-0.98, -0.72, 0.5, 0.76]) for (const y of [-0.66, 0.08]) { c.fillRect(x, y, 0.2, 0.58); c.fillStyle = '#7d6220'; for (let i = 1; i < 8; i++) c.fillRect(x, y + i * 0.072, 0.2, 0.008); c.fillStyle = '#c9a24a'; } c.fillStyle = '#a9afba'; c.fillRect(-0.98, -0.035, 1.94, 0.07); c.fillStyle = '#e9ecf2'; c.beginPath(); c.roundRect(-0.075, -0.42, 0.15, 0.92, 0.05); c.fill(); c.beginPath(); c.roundRect(-0.3, 0.22, 0.6, 0.12, 0.04); c.fill(); c.fillStyle = '#dfe3ea'; c.fillRect(-0.4, -0.3, 0.12, 0.24); c.fillRect(0.28, -0.3, 0.12, 0.24); },
  tower(c) { c.fillStyle = '#aebfd2'; [[0.24, 0.98, 0.34], [0.19, 0.4, 0.02], [0.14, 0.06, -0.26], [0.095, -0.2, -0.5], [0.055, -0.44, -0.7]].forEach(([w, b, t2], i) => { c.fillStyle = ['#8fa6bf', '#9fb4ca', '#afc2d5', '#c1d1e0', '#d6e1ec'][i]; c.fillRect(-w, t2, w * 2, 1 - t2 - 0.02); }); c.fillStyle = '#eef3f8'; poly(c, [[-0.02, -0.66], [0, -1], [0.02, -0.66]]); c.fill(); c.fillStyle = 'rgba(20,40,60,0.4)'; for (let i = 0; i < 30; i++) c.fillRect(-0.24, -0.62 + i * 0.053, 0.48, 0.008); },
  everest(c) { c.fillStyle = '#4c5666'; poly(c, [[-1, 0.42], [-0.62, 0.02], [-0.44, 0.12], [-0.05, -0.46], [0.22, -0.12], [0.38, -0.2], [1, 0.42]]); c.fill(); c.fillStyle = '#333b48'; poly(c, [[-0.05, -0.46], [0.22, -0.12], [0.38, -0.2], [1, 0.42], [0.18, 0.42], [0.04, 0.02]]); c.fill(); c.fillStyle = '#f2f6fb'; poly(c, [[-0.05, -0.46], [-0.26, -0.15], [-0.15, -0.12], [-0.1, -0.2], [-0.01, -0.08], [0.06, -0.18], [0.2, -0.13]]); c.fill(); poly(c, [[-0.62, 0.02], [-0.73, 0.14], [-0.6, 0.11], [-0.52, 0.08]]); c.fill(); },
  neutron(c, t) { cloud(c, 'rgba(150,190,255,A)', 1.7, 0.5); c.save(); c.rotate(0.5); const g = c.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, 'rgba(160,200,255,0)'); g.addColorStop(0.5, 'rgba(200,225,255,0.7)'); g.addColorStop(1, 'rgba(160,200,255,0)'); c.fillStyle = g; c.globalAlpha *= 0.5 + 0.5 * Math.abs(Math.cos(t * 3)); poly(c, [[-0.1, 0], [-0.5, -4], [0.5, -4], [0.1, 0], [0.5, 4], [-0.5, 4]]); c.fill(); c.restore(); ball(c, 0, 0, 1, '#d7e6ff', '#6d8fd6'); },
  sgra(c) { bh(c, '#ffb27a'); }, m87(c) { bh(c, '#ff7d3c'); },
  betel(c, t) { cloud(c, 'rgba(255,120,60,A)', 1.5, 0.5); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#ffd08a'); g.addColorStop(0.6, '#ff7a3a'); g.addColorStop(1, '#a72c10'); c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 0.96 + 0.03 * Math.sin(a * 3 + t * 0.4) + 0.02 * Math.sin(a * 7 - t * 0.3); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); seeded(9, 6, r => { const a = r() * TAU, d = r() * 0.7; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.scale(0.28, 0.28); cloud(c, 'rgba(255,225,150,A)', 1, 0.5); c.restore(); }); },
  solar(c, t) { const O = [[0.0129, '#b8a99a', 88], [0.024, '#e8cf9a', 225], [0.0333, '#7fb6ff', 365], [0.0507, '#ff7a55', 687], [0.173, '#e7c89f', 4333], [0.319, '#e9d38c', 10759], [0.64, '#9ae6f0', 30687], [1, '#7d9cff', 60190]]; O.forEach(([r, col, P], i) => { c.strokeStyle = col; c.globalAlpha = 0.7; c.lineWidth = 0.005; circ(c, 0, 0, r); c.stroke(); c.globalAlpha = 1; const a = t * 300 / P + i * 1.9; c.fillStyle = col; circ(c, Math.cos(a) * r, Math.sin(a) * r, 0.014 + r * 0.008); c.fill(); }); cloud(c, 'rgba(255,240,190,A)', 0.06, 1); },
  oort(c) { seeded(900, 21, (r, i) => { const a = r() * TAU, d = Math.sqrt(0.1 + 0.9 * r()); c.fillStyle = `rgba(190,215,255,${0.15 + r() * 0.5})`; circ(c, Math.cos(a) * d, Math.sin(a) * d, 0.004 + r() * 0.004); c.fill(); }); cloud(c, 'rgba(157, 151, 255,A)', 1, 0.14); cloud(c, 'rgba(255,240,190,A)', 0.03, 1); },
  nebula(c) { [['rgba(255,110,160,A)', -0.2, 0.1, 0.8, 0.5], ['rgba(110,190,255,A)', 0.3, -0.2, 0.6, 0.42], ['rgba(255, 143, 191,A)', 0.05, 0.1, 0.42, 0.7], ['rgba(120,240,220,A)', -0.35, -0.3, 0.5, 0.3], ['rgba(255,150,90,A)', 0.25, 0.4, 0.5, 0.35]].forEach(([col, x, y, r, a]) => { c.save(); c.translate(x, y); cloud(c, col, r, a); c.restore(); }); seeded(26, 12, (r, i) => { const a = r() * TAU, d = Math.sqrt(r()) * 0.8; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.scale(1 + r(), 0.6); cloud(c, i % 2 ? 'rgba(255,170,200,A)' : 'rgba(20,8,20,A)', 0.16 + r() * 0.16, 0.35); c.restore(); }); seeded(60, 9, r => { const a = r() * TAU, d = Math.sqrt(r()) * 0.9; c.fillStyle = '#fff'; circ(c, Math.cos(a) * d, Math.sin(a) * d, 0.003 + Math.pow(r(), 5) * 0.012); c.fill(); }); },
  cluster(c) { cloud(c, 'rgba(255,235,190,A)', 0.7, 0.4); seeded(1500, 31, r => { const a = r() * TAU, d = Math.pow(r(), 2.1); c.fillStyle = ['#fff', '#ffe2a8', '#ffc58a', '#cfe0ff'][Math.floor(r() * 4)]; circ(c, Math.cos(a) * d, Math.sin(a) * d, 0.003 + Math.pow(r(), 6) * 0.01); c.fill(); }); },
  galaxy(c) { if (IMG.gal) { c.save(); c.globalCompositeOperation = 'lighter'; c.rotate(0.4); c.drawImage(IMG.gal, -1.25, -1.25, 2.5, 2.5); c.restore(); } else cloud(c, 'rgba(200,215,255,A)', 1, 0.6); },
  group(c) { [[-0.34, 0.12, 0.085, 0.5], [0.36, -0.2, 0.11, -0.7]].forEach(([x, y, s, a]) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s * 0.55); D.galaxy(c); c.restore(); }); seeded(48, 14, r => { const a = r() * TAU, d = Math.sqrt(r()) * 0.95; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.scale(1.5, 1); cloud(c, 'rgba(205,220,255,A)', 0.01 + r() * 0.012, 0.9); c.restore(); }); c.strokeStyle = 'rgba(192, 139, 255,0.3)'; c.lineWidth = 0.006; circ(c, 0, 0, 1); c.stroke(); },
  laniakea(c) { web(c, 41, 30, 5000, '#ffe2b0'); }, universe(c) { c.save(); circ(c, 0, 0, 1); c.clip(); web(c, 77, 150, 15000, '#d9e6ff'); c.restore(); const g = c.createRadialGradient(0, 0, 0.93, 0, 0, 1); g.addColorStop(0, 'rgba(255,150,90,0)'); g.addColorStop(1, 'rgba(255,150,90,0.85)'); c.fillStyle = g; circ(c, 0, 0, 1); c.fill(); },
};
function bh(c, col) { cloud(c, col.replace('#', 'rgba(').replace(/rgba\((..)(..)(..)/, (m, a, b, d) => `rgba(${parseInt(a, 16)},${parseInt(b, 16)},${parseInt(d, 16)}`) + ',A)', 2.6, 0.8); circ(c, 0, 0, 1.1); c.fillStyle = '#000'; c.fill(); c.strokeStyle = '#fff1dc'; c.lineWidth = 0.05; circ(c, 0, 0, 1.14); c.stroke(); }
function web(c, seed, n, pts, col) {
  const r = rng(seed), N = Array.from({ length: n }, () => { const a = r() * TAU, d = Math.sqrt(r()); return [Math.cos(a) * d, Math.sin(a) * d]; }), E = [];
  N.forEach((p, i) => N.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2]).filter(x => x[0] !== i).sort((a, b) => a[1] - b[1]).slice(0, 3).forEach(x => E.push([i, x[0]])));
  c.fillStyle = col; const w = 0.02 * Math.sqrt(26 / n);
  for (let i = 0; i < pts; i++) { const e = E[Math.floor(r() * E.length)], u = r(), a = N[e[0]], b = N[e[1]], g = () => (r() + r() + r() - 1.5) * w * 2; c.globalAlpha = 0.25 + r() * 0.6; const s = Math.max(0.0026, w * 0.16) * (1 + Math.pow(r(), 5) * 2.5) * (u < 0.1 || u > 0.9 ? 1.7 : 1); c.fillRect(a[0] + (b[0] - a[0]) * u + g(), a[1] + (b[1] - a[1]) * u + g(), s, s); }
  c.globalAlpha = 1;
}
/* real globes, rendered once from the surface maps */
const IMG = {};
{ const im = new Image(); im.onload = () => { IMG.gal = im; dirty = true; for (const k in cache) delete cache[k]; }; im.src = new URL('../img/galaxy-barred.jpg', import.meta.url).href; }
function globes() {
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); R.setSize(640, 640);
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.08, 1.08, 1.08, -1.08, 0.1, 10); cam.position.z = 4;
  const L = new THREE.DirectionalLight(0xffffff, 3); L.position.set(-2.4, 1.6, 2.4); sc.add(L, new THREE.AmbientLight(0xffffff, 0.12));
  const mesh = {};
  for (const k of ['moon', 'earth', 'jupiter', 'sun']) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), planetMaterial(k))); if (k === 'earth') g.add(cloudShell(1), atmosphere(1, 0x6fb0ff, 1)); g.rotation.set(0.25, k === 'earth' ? -1.4 : -1.57, 0); mesh[k] = g; }
  let n = 0;
  const shot = () => { for (const k in mesh) { sc.add(mesh[k]); R.render(sc, cam); sc.remove(mesh[k]); const c = document.createElement('canvas'); c.width = c.height = 640; c.getContext('2d').drawImage(R.domElement, 0, 0); IMG[k] = c; } dirty = true; if (++n < 7) setTimeout(shot, 700); else R.dispose(); };
  setTimeout(shot, 500);
}
const globe = k => c => { if (k === 'sun') cloud(c, 'rgba(255,200,110,A)', 1.5, 0.6); if (IMG[k]) c.drawImage(IMG[k], -1.08, -1.08, 2.16, 2.16); else { circ(c, 0, 0, 1); c.fillStyle = { moon: '#a7a39c', earth: '#3c6ea8', jupiter: '#c9a27a', sun: '#ffc861' }[k]; c.fill(); } };
Object.assign(D, { moon: globe('moon'), earth: globe('earth'), jupiter: globe('jupiter'), sun: globe('sun') });
const STATIC = new Set(['nucleus', 'oort', 'cluster', 'nebula', 'group', 'laniakea', 'universe', 'virus', 'galaxy']); // drawn once, then reused
const cache = {};

/* ---------- the stops: size in metres ---------- */
const O = [
  [1.6e-35, 'planck', 'The Planck length', 'The smallest length that means anything in today’s physics. Below it, space itself may stop being smooth. Nobody has ever seen anything close to this small.'],
  [1e-19, 'quark', 'A quark, at most', 'Quarks have no measured size. Experiments only show that they are smaller than this. They may be true points, or tiny strings.'],
  [1.7e-15, 'proton', 'A proton', 'Three quarks held together by gluons. Almost all of its mass is the energy of that binding.'],
  [1.4e-14, 'nucleus', 'The nucleus of a gold atom', '79 protons and 118 neutrons packed tight. It holds 99.98% of the atom’s mass.'],
  [1.06e-10, 'atom', 'A hydrogen atom', 'Mostly empty: if the nucleus were a marble in the centre of a stadium, the electron cloud would fill the stands.'],
  [2.8e-10, 'water', 'A water molecule', 'Two hydrogens and an oxygen. One glass of water holds more molecules than there are glasses of water in all the oceans.'],
  [2e-9, 'dna', 'The width of DNA', 'Only two billionths of a metre wide, but the DNA in one of your cells would stretch about two metres.'],
  [1e-7, 'virus', 'A flu virus', 'Too small for ordinary light to show: it is shorter than a single wave of visible light.'],
  [5.3e-7, 'wave', 'One wave of green light', 'This is why ordinary microscopes stop here. You cannot see details smaller than the waves you look with.'],
  [2.5e-6, 'bacterium', 'A gut bacterium', 'E. coli. Your body carries roughly as many bacteria as it has cells of its own.'],
  [7.5e-6, 'blood', 'A red blood cell', 'You have about 25 trillion of them, and you make over two million new ones every second.'],
  [1e-5, 'gauge', 'A hundredth of a millimetre', 'A common tolerance for precision-machined aircraft parts: a gap ten times thinner than a sheet of paper.'],
  [7e-5, 'hair', 'The width of a hair', 'Halfway! Counting in powers of ten, a hair sits almost exactly in the middle between the Planck length and the observable universe.'],
  [6e-4, 'sand', 'A grain of sand', 'Hold one at arm’s length: it covers a patch of sky with thousands of distant galaxies in it.'],
  [5e-3, 'ant', 'An ant', 'It can carry many times its own weight, partly because it is small: strength shrinks more slowly than weight.'],
  [0.22, 'football', 'A football', 'If this were the Sun, Earth would be a 2 mm seed about 24 metres away.'],
  [1.7, 'human', 'You', 'About 7 octillion atoms (a 7 with 27 zeros), most of them made inside stars.'],
  [27, 'whale', 'A blue whale', 'The largest animal known ever to have lived, with a heart about as heavy as a grand piano is not: closer to 180 kg.'],
  [109, 'iss', 'The International Space Station', 'As wide as a football pitch, circling Earth every 93 minutes at 28,000 km/h.'],
  [828, 'tower', 'The Burj Khalifa', 'The tallest building when it opened in 2010. From the top you see the Sun set about two minutes later than from the ground.'],
  [8849, 'everest', 'Mount Everest', 'Made partly of old sea floor: there are fossils of sea creatures near the top.'],
  [2.4e4, 'neutron', 'A neutron star', 'The crushed core of a dead star. As heavy as the Sun, but only as wide as a city. A teaspoon of it would weigh billions of tonnes.'],
  [3.475e6, 'moon', 'The Moon', 'A little narrower than Australia. Thirty Earths would fit in the gap between Earth and the Moon.'],
  [1.2742e7, 'earth', 'Earth', 'Shrink it to a billiard ball and its mountains would be too small to feel with a fingertip.'],
  [1.398e8, 'jupiter', 'Jupiter', 'Heavier than all the other planets put together, twice over.'],
  [1.391e9, 'sun', 'The Sun', 'A million Earths would fit inside. Light needs over four seconds to cross it.'],
  [2.5e10, 'sgra', 'Sagittarius A*', 'The black hole at the centre of our galaxy: four million Suns inside a space smaller than Mercury’s orbit.'],
  [1.05e12, 'betel', 'Betelgeuse', 'Orion’s red shoulder. In the Sun’s place it would swallow the orbits of Mercury, Venus, Earth and Mars.'],
  [8.99e12, 'solar', 'The solar system, to Neptune', 'Light takes over eight hours to cross it. A jet airliner would need about 1,100 years.'],
  [3.8e13, 'm87', 'The black hole M87*', 'The first black hole ever photographed. 6.5 billion Suns, and wider than the whole planetary system.'],
  [3e16, 'oort', 'The Oort cloud', 'A vast shell of icy lumps that is thought to surround the Sun, reaching towards the nearest stars. Long comets fall in from here.'],
  [24 * LY, 'nebula', 'The Orion Nebula', 'A cloud where new stars are forming now. You can see it with your own eyes, just below Orion’s Belt.'],
  [150 * LY, 'cluster', 'The Omega Centauri cluster', 'Ten million old stars in one ball. From a planet inside, the night would never get dark.'],
  [1e5 * LY, 'galaxy', 'The Milky Way', 'Our galaxy: a few hundred billion stars. Every star you have ever seen with your own eyes is inside it.'],
  [1e7 * LY, 'group', 'The Local Group', 'Our galaxy, Andromeda and at least 80 small ones, held together by gravity.'],
  [5.2e8 * LY, 'laniakea', 'Laniakea', 'Our supercluster: about 100,000 galaxies flowing the same way. The name is Hawaiian for “immense heaven”.'],
  [9.3e10 * LY, 'universe', 'The observable universe', 'Everything whose light has had time to reach us. Nobody knows how much more lies beyond.'],
].map(([s, d, n, f]) => ({ s, d, n, f, l: Math.log10(s) }));
O.find(o => o.d === 'whale').f = 'The largest animal known ever to have lived. Its tongue alone weighs about as much as an elephant.';

/* ---------- layout: each object sits beside everything smaller ---------- */
{ let E = 0; O.forEach((o, i) => { const r = o.s / 2, a = i * 2.399963 + 0.6, d = i ? r + E * 1.12 : 0; o.x = Math.cos(a) * d; o.y = Math.sin(a) * d * 0.8; if (i) { const k = Math.max(d * 0.995, Math.hypot(o.x, o.y)) / Math.hypot(o.x, o.y); o.x *= k; o.y *= k; } E = Math.hypot(o.x, o.y) + r; }); }
const VIEW = 2.3; // the view is this many times wider than the object in focus
let z = 0.6, tz = 0.6, w = 0, h = 0, dirty = true, ride = null, near = -1, vis = true;
const zMin = -34.4, zMax = 27.3;
const zOf = o => o.l + Math.log10(VIEW);
function camAt(zz) {
  let i = 0; while (i < O.length - 2 && zOf(O[i + 1]) < zz) i++;
  const a = O[i], b = O[i + 1], sa = 10 ** zOf(a), sb = 10 ** zOf(b), k = Math.max(0, Math.min(1, (10 ** zz - sa) / (sb - sa)));
  return [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
}
function resize() { const r = cv.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2); w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); dirty = true; }
new ResizeObserver(resize).observe(cv);
function sprite(o) { // big static drawings are painted once
  if (cache[o.d]) return cache[o.d]; const n = 1100, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.setTransform(n / 2.6, 0, 0, n / 2.6, n / 2, n / 2); D[o.d](x, 0); return cache[o.d] = c;
}
function draw(t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  const small = w < 760, base = Math.min(w, h * 1.25) * (small ? 1 : 0.92), px = base / 10 ** z, [cx, cy] = camAt(z), ox = small ? w / 2 : w * 0.62, oy = h * (small ? 0.42 : 0.47);
  // rings mark each power of ten
  for (let e = Math.ceil(z - 2.2); e <= z + 0.8; e++) { const r = 10 ** e / 2 * px; if (r < 14) continue; ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.1 * Math.min(1, r / 90); ctx.lineWidth = 1; circ(ctx, ox, oy, r); ctx.stroke(); }
  ctx.globalAlpha = 1; let best = 1e9, bi = 0;
  O.forEach((o, i) => {
    const r = o.s / 2 * px, x = ox + (o.x - cx) * px, y = oy + (o.y - cy) * px;
    const f = Math.abs(zOf(o) - z); if (f < best) { best = f; bi = i; }
    if (r < 0.8 || r > w * 14 || x + r * 2.7 < 0 || x - r * 2.7 > w || y + r * 2.7 < 0 || y - r * 2.7 > h) return;
    const big = Math.max(w, h); ctx.save(); ctx.globalAlpha = Math.min(1, (r - 0.8) / 4) * Math.max(0, Math.min(1, 1 - (r / big - 0.8) / 2.4)); if (ctx.globalAlpha <= 0.01) { ctx.restore(); return; }
    ctx.translate(x, y); ctx.scale(r, r);
    if (STATIC.has(o.d)) { if (o.d === 'galaxy') ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(sprite(o), -1.3, -1.3, 2.6, 2.6); } else D[o.d](ctx, reduceMotion ? 0 : t);
    ctx.restore();
    if (r > 9 && r < base * 0.36 && i !== near) { ctx.globalAlpha = Math.min(1, (r - 9) / 12); ctx.font = '700 14px "Inter Variable", sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(o.n, x, y + r + 20); ctx.globalAlpha = 1; }
  });
  if (bi !== near) { near = bi; card(); }
}
const NAMES = [[1e3, 'thousand'], [1e6, 'million'], [1e9, 'billion'], [1e12, 'trillion']];
const n3 = v => v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? String(+v.toFixed(0)) : String(+v.toPrecision(2));
const big = v => { if (v < 1e6) return n3(v); const k = [...NAMES].reverse().find(x => v >= x[0]); return v / k[0] >= 1e4 ? `10${sup(Math.round(Math.log10(v)))}` : `${n3(v / k[0])} ${k[1]}`; };
function human(m) {
  if (m >= 0.5 * LY) return `${big(m / LY)} light-years`;
  if (m >= 1e3) return `${big(m / 1e3)} km`;
  if (m >= 1) return `${n3(m)} m`;
  for (const [u, n] of [[1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'micrometres'], [1e-9, 'nanometres'], [1e-12, 'picometres'], [1e-15, 'femtometres']]) if (m >= u * 0.9995) return `${n3(m / u)} ${n}`;
  const e = Math.floor(Math.log10(m)); return `${(m / 10 ** e).toFixed(1)} × 10${sup(e)} m`;
}
function card() {
  const o = O[near], y = 1.7, k = o.s / y; $('zName').textContent = o.n; $('zSize').textContent = `${human(o.s)} ${o.d === 'human' || o.d === 'tower' || o.d === 'everest' ? 'tall' : 'across'}`; $('zFact').textContent = o.f;
  $('zCmp').textContent = o.d === 'human' ? 'Every size on this page is compared with you.' : k > 1 ? `${big(k)} times your height.` : `You are ${big(1 / k)} times bigger.`;
  $('zPrev').disabled = near === 0; $('zNext').disabled = near === O.length - 1;
  if (near === 0) award('scale-small'); if (near === O.length - 1) award('scale-big');
  try { history.replaceState(null, '', '#' + o.d); } catch {}
}
const range = $('zRange');
function hud() { $('zWidth').textContent = 'This view is ' + human(10 ** z) + ' wide'; const e = Math.round(z); $('zPow').textContent = `10${sup(e)} metres`; range.value = z; paintRange(range); }
let last = performance.now(), hudT = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (vis) {
    if (ride) { ride.t += dt; const k = Math.min(1, ride.t / ride.d); tz = z = ride.a + (ride.b - ride.a) * k; dirty = true; if (k >= 1) stopRide(); }
    const dz = tz - z; if (Math.abs(dz) > 0.0004) { z += dz * (reduceMotion ? 1 : Math.min(1, dt * 5)); dirty = true; }
    draw(now / 1000); if (dirty && now - hudT > 60) { hudT = now; hud(); dirty = false; }
  }
  requestAnimationFrame(loop);
}
const setZ = v => { tz = Math.max(zMin, Math.min(zMax, v)); stopRide(); };
const goTo = i => setZ(zOf(O[Math.max(0, Math.min(O.length - 1, i))]));
function stopRide() { if (!ride) return; ride = null; $('zRide').textContent = 'Take the ride'; }
$('zPrev').addEventListener('click', () => goTo(near - 1)); $('zNext').addEventListener('click', () => goTo(near + 1));
range.addEventListener('input', () => setZ(+range.value));
$('zRide').addEventListener('click', () => { if (ride) { stopRide(); tz = z; return; } const a = z > 26 ? zMin : z; ride = { a, b: zMax, t: 0, d: (zMax - a) * 1.5 }; $('zRide').textContent = 'Stop'; });
cv.addEventListener('wheel', e => { e.preventDefault(); setZ(tz + Math.max(-60, Math.min(60, e.deltaY)) * 0.0045); }, { passive: false });
const P = new Map(); let pd = 0, moved = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (P.size === 2) { const [a, b] = [...P.values()]; pd = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
cv.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId), dy = e.clientY - p[1]; moved += Math.abs(dy); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); setZ(tz - Math.log10(d / pd) * 1.6); pd = d; } else setZ(tz - dy * 0.007); });
['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, e => P.delete(e.pointerId)));
cv.addEventListener('keydown', e => { if (['ArrowUp', 'ArrowRight'].includes(e.key)) { e.preventDefault(); goTo(near + 1); } if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); goTo(near - 1); } });
new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(cv);
const from = O.find(o => '#' + o.d === location.hash); if (from) z = tz = zOf(from);
resize(); globes(); hud(); requestAnimationFrame(loop);
