// The motion layer: weighted scrolling, soft entrances, scroll-linked scenes, the chapter bar and the rails.
// Everything here sits on top of a page that already works without it.
import Lenis from 'lenis';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

/* ---------- weighted scrolling on desktop; touch keeps the phone's own physics ---------- */
export let lenis = null;
if (!reduce && fine) {
  try {
    lenis = new Lenis({ lerp: 0.11, anchors: { offset: -70 }, prevent: n => !!n.closest && !!n.closest('[data-lenis-prevent], .sky, dialog') });
    root.classList.add('smooth');
    const tick = t => { lenis.raf(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  } catch (e) { lenis = null; }
}

/* ---------- entrances ---------- */
const rise = '.toc h2, .toc li, .lesson__text > *, .lesson__more > *, .lesson__stage, .story-field > *, .next > *, .sure-intro > *, .sec-head > *, .tile, .chap, .ways > *, .faq > h2, .faq details, .close > *, .rail, .skylearn > h2, .skylearn article, .scard, .pp-group h2, .play-notes > *, .worlds__pick, .stops li';
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { let k = 0; es.forEach(e => { if (!e.isIntersecting) return; e.target.style.setProperty('--d', Math.min(k++, 6)); e.target.classList.add('in'); io.unobserve(e.target); setTimeout(() => e.target.classList.remove('rise', 'in'), 2000); }); }, { rootMargin: '0px 0px -7% 0px' });
  const watch = el => { if (el.getBoundingClientRect().top < innerHeight * 0.9 && scrollY < 10) return; el.classList.add('rise'); io.observe(el); };
  $$(rise).forEach(watch);
}

/* ---------- scroll-linked scenes ---------- */
const scrolled = []; let ticking = false;
const run = () => { scrolled.forEach(f => f()); ticking = false; };
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
addEventListener('resize', run);
const through = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

if (!reduce) {
  const hero = document.querySelector('.ch-hero');
  if (hero) { const art = hero.querySelector('.ch-hero__art'), txt = hero.querySelector('.ch-hero__text');
    scrolled.push(() => { const p = clamp(scrollY / hero.offsetHeight); txt.style.transform = `translate3d(0, ${-p * 70}px, 0)`; txt.style.opacity = 1 - p * 1.6; art.style.transform = `translate3d(0, ${p * 110}px, 0) scale(${1 + p * 0.08})`; art.style.opacity = 1 - p; }); }
  // a bright page slides in as a card and settles edge to edge
  $$('.story-field').forEach(f => scrolled.push(() => { const r = f.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const k = 1 - ease(clamp((innerHeight - r.top) / (innerHeight * 0.75))); f.style.clipPath = k ? `inset(0 ${k * 5}% round ${k * 44}px)` : 'none'; }));
}

/* a sentence that lights up as you read it */
$$('[data-light]').forEach(el => {
  const words = []; const walk = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w.trim()) return f.append(w); const s = document.createElement('span'); s.textContent = w; words.push(s); f.append(s); }); c.replaceWith(f); } else walk(c); });
  if (reduce) return; walk(el);
  scrolled.push(() => { const r = el.getBoundingClientRect(), p = clamp((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.28)) * (words.length + 5); words.forEach((w, i) => { w.style.opacity = 0.16 + 0.84 * clamp((p - i) / 5); }); });
});

/* a picture that grows from a tile to the whole screen */
$$('[data-expand]').forEach(sec => {
  const pic = sec.querySelector('.expand__pic'), img = pic.querySelector('img'), cap = sec.querySelector('.expand__cap');
  if (reduce) { sec.classList.add('still'); return; }
  scrolled.push(() => { const p = through(sec), k = 1 - ease(clamp(p / 0.55)); pic.style.clipPath = `inset(${k * 14}% ${k * (innerWidth < 760 ? 6 : 19)}% round ${k * 36}px)`; img.style.transform = `scale(${1 + k * 0.16})`; const c = clamp((p - 0.45) / 0.25); cap.style.opacity = c; cap.style.transform = `translate3d(0, ${(1 - c) * 40}px, 0)`; });
});

/* ---------- chapter bar ---------- */
const bar = document.querySelector('.readbar'), local = document.querySelector('.localnav');
if (local) {
  const now = local.querySelector('[data-now]'), menu = local.querySelector('details'), links = $$('ol a', local), secs = links.map(a => document.querySelector(a.getAttribute('href')));
  scrolled.push(() => { const max = root.scrollHeight - innerHeight; bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    let k = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.45) k = i; });
    const t = k < 0 ? 'Lessons' : links[k].firstChild.textContent; if (now.textContent !== t) { now.textContent = t; links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); } });
  menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', e => { if (!e.target.closest('.localnav__m')) menu.open = false; });
  addEventListener('keydown', e => { if (e.key === 'Escape') menu.open = false; });
}

/* ---------- rails: swipe on touch, arrows and dots everywhere ---------- */
$$('.rail').forEach(rail => {
  const track = rail.querySelector('.rail__track'), prev = rail.querySelector('[data-prev]'), next = rail.querySelector('[data-next]'), dots = rail.querySelector('.rail__dots');
  const items = () => [...track.children]; let cur = 0;
  const at = i => { const t = items()[i]; if (t) track.scrollTo({ left: t.offsetLeft - items()[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' }); };
  const paint = () => { const x = track.scrollLeft, L = items(); if (!L.length) return; cur = L.reduce((b, t, i) => Math.abs(t.offsetLeft - L[0].offsetLeft - x) < Math.abs(L[b].offsetLeft - L[0].offsetLeft - x) ? i : b, 0);
    if (x > track.scrollWidth - track.clientWidth - 4) cur = Math.max(cur, dots ? L.length - 1 : cur);
    prev.disabled = x < 4; next.disabled = x > track.scrollWidth - track.clientWidth - 4; if (dots) [...dots.children].forEach((d, i) => d.setAttribute('aria-current', i === cur)); };
  const step = () => dots ? 1 : Math.max(1, Math.floor(track.clientWidth / (items()[0].offsetWidth + 20)));
  prev.addEventListener('click', () => at(Math.max(0, cur - step()))); next.addEventListener('click', () => at(Math.min(items().length - 1, cur + step())));
  if (dots) { dots.innerHTML = items().map((t, i) => `<button aria-label="Show ${i + 1} of ${items().length}"></button>`).join(''); dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target); if (i >= 0) at(i); }); }
  track.addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true }); new ResizeObserver(paint).observe(track); new MutationObserver(paint).observe(track, { childList: true }); paint();
});
run();
