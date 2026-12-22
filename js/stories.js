import { award, collect, collected } from './passport.js';
import { listenButton } from './listen.js';
import { bindSeg } from './site.js';
import { STORIES, storyArt, STORY_COL } from './stories-data.js';

const CH_PAGE = { math: 'math.html', motion: 'motion.html', gravity: 'gravity.html', light: 'light.html', quantum: 'quantum.html', space: 'space.html', holes: 'holes.html', galaxies: 'galaxies.html', theories: 'theories.html' };
const CH_NAME = { math: 'Numbers', motion: 'Motion', gravity: 'Gravity', light: 'Light & Time', quantum: 'Quantum', space: 'Space', holes: 'Black holes', galaxies: 'Galaxies', theories: 'Big theories' };
const grid = document.getElementById('stGrid'), dlg = document.getElementById('stDlg');

grid.innerHTML = STORIES.map((s, i) => `
  <button class="scard" data-i="${i}" data-ch="${s.ch}" style="--sc:${STORY_COL[s.ch]}" aria-label="${s.title}">
    <div class="scard__pic">${storyArt(s)}</div>
    <div class="scard__strip"><div class="r1"><span>${s.year}</span><span>${s.place}</span></div><div class="r2">${s.title}</div></div>
  </button>`).join('');

// staggered arrival of the cards
const cards = [...grid.querySelectorAll('.scard')];
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const k = cards.indexOf(e.target) % 4;
    e.target.animate([{ opacity: 0, transform: 'translateY(32px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: k * 70, easing: 'cubic-bezier(0.16,1,0.3,1)', fill: 'backwards' });
  }), { rootMargin: '0px 0px -5% 0px' });
  cards.forEach(c => io.observe(c));
}

let cur = 0;
const hear = listenButton(() => { const s = STORIES[cur]; return [s.title, s.tell, ...s.body, s.twist].join('. ').replace(/<[^>]+>/g, ''); }, 'Listen to this story');
if (hear) document.getElementById('dlgTitle').after(hear);
function paintRead() { const r = collected('stories'); cards.forEach((c, i) => c.classList.toggle('read', r.includes(STORIES[i].id))); }
paintRead();
function fill(i) {
  cur = (i + STORIES.length) % STORIES.length; const s = STORIES[cur];
  dlg.style.setProperty('--sc', STORY_COL[s.ch]);
  document.getElementById('dlgPic').innerHTML = storyArt(s);
  document.getElementById('dlgMeta').innerHTML = [s.year, s.place, s.field].map(x => `<span>${x}</span>`).join('');
  document.getElementById('dlgTitle').textContent = s.title;
  document.getElementById('dlgTell').textContent = s.tell;
  document.getElementById('dlgText').innerHTML = s.body.map(p => `<p>${p}</p>`).join('');
  document.getElementById('dlgTwist').textContent = s.twist;
  const ch = document.getElementById('dlgCh'); ch.href = CH_PAGE[s.ch]; ch.textContent = `Learn the science: ${CH_NAME[s.ch]}`;
  history.replaceState(null, '', '#' + s.id);
  dlg.querySelector('.sdlg__inner').scrollTop = 0; hear?.stop();
  award('story-1'); if (collect('stories', s.id).length >= STORIES.length) award('story-all'); paintRead();
}
function open(i) {
  const go = () => { fill(i); if (!dlg.open) dlg.showModal(); };
  if (document.startViewTransition && !dlg.open) document.startViewTransition(go); else go();
}
dlg.addEventListener('close', () => hear?.stop());
function close() { dlg.close(); history.replaceState(null, '', location.pathname); }
grid.addEventListener('click', e => { const b = e.target.closest('.scard'); if (b) open(+b.dataset.i); });
document.getElementById('dlgClose').addEventListener('click', close);
document.getElementById('dlgNext').addEventListener('click', () => fill(cur + 1));
document.getElementById('dlgPrev').addEventListener('click', () => fill(cur - 1));
dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
dlg.addEventListener('cancel', () => history.replaceState(null, '', location.pathname));
addEventListener('keydown', e => { if (!dlg.open) return; if (e.key === 'ArrowRight') fill(cur + 1); if (e.key === 'ArrowLeft') fill(cur - 1); });
document.getElementById('stRandom').addEventListener('click', () => open(Math.floor(Math.random() * STORIES.length)));

bindSeg('#stFilter', v => cards.forEach(c => c.hidden = v !== 'all' && c.dataset.ch !== v));

const fromHash = STORIES.findIndex(s => '#' + s.id === location.hash);
if (fromHash >= 0) setTimeout(() => open(fromHash), 300);

addEventListener('hashchange', () => { const i = STORIES.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && !(dlg.open && i === cur)) open(i); });
