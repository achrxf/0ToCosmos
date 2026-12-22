// The cinematic layer: letter-by-letter headlines, picture wipes, scroll-linked depth,
// magnetic buttons, a cursor that answers the hand, stacked chapter sheets, page transitions.
// Everything here is decoration on top of a page that already works without it.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
import Lenis from 'lenis';

/* ---------- 0. weighted, smooth scrolling on desktop (touch keeps the phone's own physics) ---------- */
export let lenis = null;
if (!reduce && fine) {
  try {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { offset: -80 }, prevent: n => !!n.closest && !!n.closest('[data-lenis-prevent], canvas, .sky, dialog') });
    root.classList.add('smooth');
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  } catch (e) { lenis = null; }
}

/* ---------- 1. headlines that build letter by letter ---------- */
function splitChars(el) {
  if (el.dataset.split) return; el.dataset.split = '1';
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(word => {
          if (!word) return;
          if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          [...word].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = c; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('term')) walk(n);
    });
  };
  walk(el);
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
  el.querySelectorAll('.w').forEach(w => w.setAttribute('aria-hidden', 'true'));
}
if (!reduce) {
  const heads = document.querySelectorAll('.mask, .lesson h2, .story-field h2, .sheets-head h2, .worlds__head, .toc h2, .stories-teaser h2, .faq h2, .tile--d h2, .next strong');
  heads.forEach(h => { h.classList.add('split'); splitChars(h.classList.contains('mask') ? h : h); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lit'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  heads.forEach(h => io.observe(h));
}

/* ---------- 2. stages open like a shutter ---------- */
if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('open'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.stage, .sheet__art, .stile, .tile').forEach(s => { s.classList.add('shutter'); io.observe(s); });
}

/* ---------- 3. scroll-linked depth ---------- */
const scrolled = [];
const onScroll = fn => scrolled.push(fn);
let ticking = false;
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { scrolled.forEach(f => f()); ticking = false; }); } }, { passive: true });
addEventListener('resize', () => scrolled.forEach(f => f()));

// reading progress
const bar = document.createElement('div'); bar.className = 'readbar'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar);
onScroll(() => { const max = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`; });

if (!reduce) {
  // chapter heroes: the text lifts away faster than the scene, the scene sinks and dims
  const hero = document.querySelector('.ch-hero');
  if (hero) {
    const art = hero.querySelector('.ch-hero__art'), txt = hero.querySelector('.ch-hero__text');
    onScroll(() => {
      const p = Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
      txt.style.transform = `translate3d(0, ${-p * 120}px, 0)`; txt.style.opacity = 1 - p * 1.2;
      art.style.transform = `translate3d(0, ${p * 140}px, 0) scale(${1 + p * 0.12})`; art.style.opacity = 1 - p * 0.7;
    });
  }
  // story fields open from a window to the full width as they arrive
  document.querySelectorAll('.story-field, .next').forEach(f => {
    const yr = f.querySelector('.year');
    onScroll(() => {
      const r = f.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.7)));
      const ins = (1 - p) * 9;
      f.style.clipPath = `inset(${ins * 0.6}% ${ins}% ${ins * 0.6}% ${ins}%)`;
      if (yr) yr.style.transform = `translate3d(${(1 - p) * -12}vw, 0, 0)`;
    });
  });
  // home: covered chapter sheets recede as the next one slides over
  const sheets = [...document.querySelectorAll('.sheet')];
  if (sheets.length && innerWidth > 860) onScroll(() => {
    sheets.forEach((s, i) => {
      const nxt = sheets[i + 1]; if (!nxt) return;
      const r = nxt.getBoundingClientRect(), top = parseFloat(getComputedStyle(nxt).top);
      const p = Math.min(1, Math.max(0, 1 - (r.top - top) / (innerHeight * 0.8)));
      const body = s.querySelector('.sheet__body'), art = s.querySelector('.sheet__art');
      body.style.transform = `scale(${1 - p * 0.06})`; body.style.opacity = 1 - p * 0.6;
      art.style.transform = `scale(${1 - p * 0.08}) translateY(${-p * 30}px)`;
    });
  });
  scrolled.forEach(f => f());
}

/* ---------- 4. magnetic buttons and a cursor that answers ---------- */
if (fine && !reduce) {
  document.querySelectorAll('.btn, .seg button, .nav__links a, .worlds__list button').forEach(b => {
    b.classList.add('mag');
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * Math.min(14, r.width * 0.12) + 'px'); b.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 8 + 'px'); });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  });
  const dot = document.createElement('div'); dot.className = 'cursor'; dot.setAttribute('aria-hidden', 'true'); document.body.appendChild(dot);
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, shown = false;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!shown) { shown = true; cx = x; cy = y; dot.classList.add('on'); } }, { passive: true });
  document.addEventListener('pointerleave', () => { shown = false; dot.classList.remove('on'); });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('a, button, input, summary, .term, canvas, [id$="Gl"], .hero__gl');
    dot.classList.toggle('big', !!t && !t.matches('canvas, [id$="Gl"], .hero__gl'));
    dot.classList.toggle('drag', !!t && t.matches('canvas, [id$="Gl"], .hero__gl, .hero__gl *'));
  });
  (function loop() { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; dot.style.transform = `translate3d(${cx}px, ${cy}px, 0)`; requestAnimationFrame(loop); })();

  // story tiles tilt towards the pointer
  document.querySelectorAll('.stile, .scard').forEach(t => {
    t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); const rx = ((e.clientY - r.top) / r.height - 0.5) * -6, ry = ((e.clientX - r.left) / r.width - 0.5) * 8; t.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`; });
    t.addEventListener('pointerleave', () => { t.style.transform = ''; });
  });
}

/* ---------- 5. leaving the page: a colour wipe in the destination chapter's colour ---------- */
const CH = { 'math.html': '#f3ea7a', 'motion.html': '#fbb65c', 'gravity.html': '#b9c8ff', 'light.html': '#93f1f7', 'quantum.html': '#9ae187', 'space.html': '#ffb0cf', 'holes.html': '#ff8a6b', 'galaxies.html': '#d4f07a', 'theories.html': '#e9d5b5', 'sky.html': '#0d0d0d', 'lab.html': '#b9c8ff', 'scale.html': '#f3ea7a', 'tonight.html': '#93f1f7', 'passport.html': '#9ae187', 'stories.html': '#ffffff', 'glossary.html': '#ffffff', 'quiz.html': '#93f1f7', 'index.html': '#93f1f7' };
const wipe = document.createElement('div'); wipe.className = 'wipe'; wipe.setAttribute('aria-hidden', 'true'); document.body.appendChild(wipe);
// arriving: the wipe from the previous page lifts away
if (!reduce && sessionStorage.getItem('cfz-wipe')) {
  wipe.style.background = sessionStorage.getItem('cfz-wipe'); wipe.classList.add('cover', 'instant');
  requestAnimationFrame(() => requestAnimationFrame(() => { wipe.classList.remove('instant'); wipe.classList.add('leave'); wipe.classList.remove('cover'); }));
  sessionStorage.removeItem('cfz-wipe');
}
if (!reduce) document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
  const file = url.pathname.split('/').pop() || 'index.html';
  e.preventDefault();
  const col = CH[file] || '#93f1f7';
  wipe.classList.remove('leave'); wipe.style.background = col; wipe.classList.add('cover');
  sessionStorage.setItem('cfz-wipe', col);
  setTimeout(() => { location.href = url.href; }, 560);
});
wipe.addEventListener('transitionend', () => { if (wipe.classList.contains('leave')) { wipe.classList.add('instant'); wipe.classList.remove('leave'); void wipe.offsetWidth; wipe.classList.remove('instant'); } });
addEventListener('pageshow', e => { if (e.persisted) { wipe.classList.remove('cover'); } });
