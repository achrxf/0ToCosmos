// ZERO TO COSMOS — shared behaviour: nav, reveals, glossary tips, guess-first, checks, progress, canvas stages.
import { GLOSSARY } from './glossary.js';
import { lessonDone } from './passport.js';
import './search.js';
import './listen.js';

document.documentElement.classList.add('js');
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- progress ---------------- */
const KEY = 'cfz-progress-v1';
export function getProgress() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function markDone(id) {
  if (!id) return;
  const p = getProgress(); p[id] = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
  paintProgress(); lessonDone(p);
}
function paintProgress() {
  const p = getProgress();
  document.querySelectorAll('[data-done-for]').forEach(el => {
    el.classList.toggle('yes', !!p[el.dataset.doneFor]);
    el.setAttribute('aria-label', p[el.dataset.doneFor] ? 'Done' : 'Not done yet');
  });
  document.querySelectorAll('[data-progress-ch]').forEach(el => {
    const ch = el.dataset.progressCh, total = +el.dataset.total;
    const n = Object.keys(p).filter(k => k.startsWith(ch + '-')).length;
    const out = el.querySelector('[data-n]'); if (out) out.textContent = Math.min(n, total);
    const bar = el.querySelector('[data-bar]'); if (bar) bar.style.transform = `scaleX(${Math.min(n / total, 1)})`;
  });
}

/* ---------------- nav drawer ---------------- */
function initNav() {
  const nav = document.querySelector('.nav'), drawer = document.querySelector('.drawer');
  const btns = document.querySelectorAll('.nav__menu, .nav__chapters');
  if (!drawer) return;
  const set = open => {
    nav.classList.toggle('open', open); drawer.classList.toggle('open', open);
    btns.forEach(b => b.setAttribute('aria-expanded', open));
    document.body.style.overflow = open && innerWidth < 760 ? 'hidden' : '';
    if (open) drawer.querySelector('a')?.focus({ preventScroll: true });
  };
  btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); set(!drawer.classList.contains('open')); }));
  drawer.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', e => { if (drawer.classList.contains('open') && !e.target.closest('.drawer')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
}

/* ---------------- reveals ---------------- */
function initReveal() {
  const els = document.querySelectorAll('[data-reveal], .mask');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  els.forEach(e => io.observe(e));
}

/* ---------------- glossary tips ---------------- */
function initTips() {
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); tip.id = 'tip';
  document.body.appendChild(tip);
  let current = null, hideT = 0;
  const show = el => {
    clearTimeout(hideT);
    const key = (el.dataset.term || el.textContent).toLowerCase().trim();
    const g = GLOSSARY[key];
    if (!g) return;
    tip.innerHTML = `<b>${g.t}</b>${g.d}`;
    const r = el.getBoundingClientRect();
    const tw = Math.min(340, innerWidth - 32);
    let x = r.left + scrollX; x = Math.max(16 + scrollX, Math.min(x, scrollX + innerWidth - tw - 16));
    let y = r.bottom + scrollY + 10;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.classList.add('show'); current = el; el.setAttribute('aria-describedby', 'tip');
    // flip above if off-screen
    requestAnimationFrame(() => {
      const tr = tip.getBoundingClientRect();
      if (tr.bottom > innerHeight - 8) tip.style.top = (r.top + scrollY - tr.height - 10) + 'px';
    });
  };
  const hide = () => { tip.classList.remove('show'); if (current) current.removeAttribute('aria-describedby'); current = null; };
  document.querySelectorAll('.term').forEach(el => {
    if (el.tagName !== 'BUTTON') { el.setAttribute('tabindex', '0'); el.setAttribute('role', 'button'); }
    el.addEventListener('click', e => { e.stopPropagation(); current === el ? hide() : show(el); });
    el.addEventListener('focus', () => show(el));
    el.addEventListener('blur', () => { hideT = setTimeout(hide, 120); });
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      el.addEventListener('mouseenter', () => show(el));
      el.addEventListener('mouseleave', () => { hideT = setTimeout(hide, 160); });
    }
  });
  tip.addEventListener('mouseenter', () => clearTimeout(hideT));
  tip.addEventListener('mouseleave', () => { hideT = setTimeout(hide, 160); });
  document.addEventListener('click', e => { if (!e.target.closest('.tip')) hide(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
}

/* ---------------- guess first & checks ---------------- */
function initQuestions() {
  document.querySelectorAll('.predict').forEach(box => {
    const btns = box.querySelectorAll('.predict__opts button'), ans = box.querySelector('.predict__a');
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => { x.disabled = true; if (x.hasAttribute('data-ok')) x.classList.add('right'); });
      if (!b.hasAttribute('data-ok')) b.classList.add('wrong');
      ans.classList.add('show');
    }));
  });
  document.querySelectorAll('.check').forEach(box => {
    const btns = box.querySelectorAll('.check__opts button'), ans = box.querySelector('.check__a');
    const id = box.dataset.lesson;
    if (id && getProgress()[id]) {
      btns.forEach(x => { x.disabled = true; if (x.hasAttribute('data-ok')) x.classList.add('right'); });
      ans.classList.add('show');
    }
    btns.forEach(b => b.addEventListener('click', () => {
      if (b.hasAttribute('data-ok')) {
        btns.forEach(x => x.disabled = true);
        b.classList.add('right'); ans.classList.add('show'); markDone(id);
      } else {
        b.classList.add('wrong'); b.disabled = true;
      }
    }));
  });
}

/* ---------------- canvas stage helper ----------------
   sim(canvas, { draw(ctx, w, h, t, dt), resize(w, h), animate: true })
   Only animates while visible; redraw() for static sims. */
export function sim(canvas, opts) {
  const ctx = canvas.getContext('2d');
  const api = { w: 0, h: 0, t: 0, ctx, canvas, playing: true };
  let visible = false, raf = 0, last = 0;
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    api.w = r.width; api.h = r.height;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    opts.resize && opts.resize(api.w, api.h);
    paint(0);
  }
  function paint(dt) { if (api.w) opts.draw(ctx, api.w, api.h, api.t, dt); }
  function loop(now) {
    const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
    if (api.playing) api.t += dt;
    paint(api.playing ? dt : 0);
    raf = visible && opts.animate !== false ? requestAnimationFrame(loop) : 0;
  }
  api.redraw = () => paint(0);
  api.start = () => { if (!raf && visible && opts.animate !== false) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) api.start(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: '120px' }).observe(canvas);
  resize();
  return api;
}

/* pointer position inside a canvas, in CSS pixels */
export function pointer(canvas, e) {
  const r = canvas.getBoundingClientRect();
  const p = e.touches ? e.touches[0] : e;
  return { x: p.clientX - r.left, y: p.clientY - r.top };
}

/* bind a range input to an <output> and a callback */
export function bindRange(id, fmt, cb) {
  const el = document.getElementById(id); if (!el) return null;
  const out = document.querySelector(`output[for="${id}"]`);
  const up = () => { const v = +el.value; if (out) out.textContent = fmt ? fmt(v) : v; paintRange(el); cb && cb(v); };
  el.addEventListener('input', up); up();
  return el;
}

/* the filled part of a slider track */
export function paintRange(el) { const lo = +el.min || 0, hi = +el.max || 100; el.style.setProperty('--fill', ((+el.value - lo) / (hi - lo) * 100) + '%'); }
document.addEventListener('input', e => { if (e.target.matches?.('input[type="range"]')) paintRange(e.target); });
requestAnimationFrame(() => document.querySelectorAll('input[type="range"]').forEach(paintRange));

/* segmented buttons: one pressed at a time, with a block that slides to the chosen one */
export function segIndicator(box) {
  if (!box || box.querySelector(':scope > .seg__ind')) return;
  const ind = document.createElement('span'); ind.className = 'seg__ind'; ind.setAttribute('aria-hidden', 'true'); box.prepend(ind);
  let first = true;
  const place = () => {
    const on = box.querySelector('button[aria-pressed="true"]'); if (!on) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1;
    if (first) { ind.style.transition = 'none'; }
    ind.style.width = on.offsetWidth + 'px'; ind.style.height = on.offsetHeight + 'px';
    ind.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    if (first) { ind.getBoundingClientRect(); ind.style.transition = ''; first = false; }
  };
  new MutationObserver(place).observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'], childList: true });
  new ResizeObserver(place).observe(box);
  box.classList.add('seg--ready'); place();
}
export function bindSeg(container, cb) {
  const box = typeof container === 'string' ? document.querySelector(container) : container;
  if (!box) return;
  const btns = [...box.querySelectorAll('button')];
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', x === b));
    cb(b.dataset.v, b);
  }));
  const on = btns.find(b => b.getAttribute('aria-pressed') === 'true') || btns[0];
  if (on) { btns.forEach(x => x.setAttribute('aria-pressed', x === on)); cb(on.dataset.v, on); }
  segIndicator(box);
}
requestAnimationFrame(() => document.querySelectorAll('.seg').forEach(segIndicator));

/* palette from CSS */
export function accent() { return getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#93f1f7'; }
export const COL = { math: '#f3ea7a', motion: '#fbb65c', gravity: '#b9c8ff', light: '#93f1f7', quantum: '#9ae187', space: '#ffb0cf', holes: '#ff8a6b', galaxies: '#d4f07a', theories: '#e9d5b5', ink: '#ffffff', muted: '#a3a3a3', s2: '#171717', s3: '#232323', s4: '#333333' };

/* pretty numbers */
export function fmt(n, d = 0) { return n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }); }
export function sci(n, d = 1) {
  if (n === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(n))); const m = n / Math.pow(10, e);
  return `${m.toFixed(d)} × 10${sup(e)}`;
}
export function sup(n) { const m = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }; return String(n).split('').map(c => m[c]).join(''); }

/* tiny seeded random for stable starfields */
export function rng(seed = 1) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

/* offline copy and fresh files: the worker always asks the server first, so updates show at once */
if ('serviceWorker' in navigator && (/\.github\.io$/.test(location.hostname) || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

function init() { initNav(); initReveal(); initTips(); initQuestions(); paintProgress(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
