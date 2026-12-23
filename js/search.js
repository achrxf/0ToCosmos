// Site search: press / or Ctrl+K, or the search button. Looks through lessons, stories, words, places and pages.
import { INDEX } from './search-data.js';
import { GLOSSARY } from './glossary.js';
let dlg, input, list, items = [], cur = 0, all = null;
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '');
async function data() {
  if (all) return all;
  const { STORIES } = await import('./stories-data.js');
  all = [...INDEX,
    ...STORIES.map(s => ['Story', s.title, s.tell, 'stories.html#' + s.id]),
    ...Object.values(GLOSSARY).map(g => ['Word', g.t, g.d.replace(/<[^>]+>/g, ''), 'glossary.html?q=' + encodeURIComponent(g.t)]),
    ...['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Io', 'Europa', 'Ganymede', 'Callisto', 'Titan'].map(n => ['Fly to', n, 'Travel there in the open universe', 'sky.html?fly=' + n.toLowerCase()]),
    ['Fly to', 'Alpha Centauri', 'The nearest star system', 'sky.html?fly=alpha'], ['Fly to', 'Orion Nebula', 'A cloud where stars are being born', 'sky.html?fly=orion'],
    ['Fly to', 'Sagittarius A*', 'The black hole at the centre of the Milky Way', 'sky.html?fly=sgra'], ['Fly to', 'Andromeda', 'The nearest big galaxy', 'sky.html?fly=andromeda'],
  ].map(x => ({ k: x[0], t: x[1], d: x[2], h: x[3], n: norm(x[1]), nd: norm(x[2]) }));
  return all;
}
function rank(q) {
  const ws = norm(q).split(/\s+/).filter(Boolean); if (!ws.length) return all.filter(x => x.k === 'Page').slice(0, 9);
  return all.map(x => {
    let s = 0; for (const w of ws) { const i = x.n.indexOf(w); if (i === 0) s += 12; else if (i > 0) s += x.n[i - 1] === ' ' ? 9 : 5; else if (x.nd.includes(w)) s += 2; else return [0, x]; }
    return [s + (x.k === 'Page' ? 3 : x.k === 'Lesson' ? 2 : 0) - x.n.length / 100, x];
  }).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map(a => a[1]);
}
function paint() {
  if (!all) return;
  items = rank(input.value); cur = 0;
  list.innerHTML = items.length ? items.map((x, i) => `<li><a href="${x.h}" ${i ? '' : 'class="on"'}><span class="find__k">${x.k}</span><span class="find__t">${x.t}</span><span class="find__d">${x.d}</span></a></li>`).join('') : '<li class="find__none">Nothing found. Try a simpler word, like “star” or “time”.</li>';
}
function move(d) { const as = [...list.querySelectorAll('a')]; if (!as.length) return; as[cur]?.classList.remove('on'); cur = (cur + d + as.length) % as.length; as[cur].classList.add('on'); as[cur].scrollIntoView({ block: 'nearest' }); }
export async function openSearch() {
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'find'; dlg.setAttribute('aria-label', 'Search the site');
    dlg.innerHTML = '<div class="find__box"><input type="search" placeholder="Search lessons, stories, words, places" aria-label="Search" autocomplete="off" spellcheck="false"><button class="find__x">Close</button></div><ul class="find__list" data-lenis-prevent></ul>';
    document.body.appendChild(dlg); input = dlg.querySelector('input'); list = dlg.querySelector('ul');
    input.addEventListener('input', paint);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.find__x') || e.target.closest('a')) dlg.close(); });
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } if (e.key === 'Enter') { e.preventDefault(); list.querySelectorAll('a')[cur]?.click(); } });
  }
  dlg.showModal(); await data(); paint(); input.focus(); input.select();
}
document.querySelectorAll('[data-search]').forEach(b => b.addEventListener('click', openSearch));
addEventListener('keydown', e => {
  if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !e.target.matches('input, textarea, select'))) { e.preventDefault(); openSearch(); }
});
