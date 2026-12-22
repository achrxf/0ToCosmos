import { GLOSSARY } from './glossary.js';
import { bindSeg, COL } from './site.js';

const PAGE = { math: 'math.html', motion: 'motion.html', gravity: 'gravity.html', light: 'light.html', quantum: 'quantum.html', space: 'space.html', holes: 'holes.html', galaxies: 'galaxies.html', theories: 'theories.html' };
const NAME = { math: 'Numbers', motion: 'Motion', gravity: 'Gravity', light: 'Light & Time', quantum: 'Quantum', space: 'Space', holes: 'Black holes', galaxies: 'Galaxies', theories: 'Big theories' };
const list = document.getElementById('glList'), q = document.getElementById('glQ'), empty = document.getElementById('glEmpty');
const items = Object.values(GLOSSARY).sort((a, b) => a.t.localeCompare(b.t));
list.innerHTML = items.map(g => `<article data-ch="${g.ch}" data-s="${(g.t + ' ' + g.d).toLowerCase()}" style="--gc:${COL[g.ch]}"><h2>${g.t}</h2><p>${g.d}</p><a href="${PAGE[g.ch]}">Learn it in ${NAME[g.ch]} →</a></article>`).join('');
const cards = [...list.children];
let ch = 'all';
function filter() {
  const s = q.value.trim().toLowerCase(); let n = 0;
  cards.forEach(c => { const show = (ch === 'all' || c.dataset.ch === ch) && (!s || c.dataset.s.includes(s)); c.hidden = !show; if (show) n++; });
  empty.hidden = n > 0;
}
q.value = new URLSearchParams(location.search).get('q') || '';
q.addEventListener('input', filter);
bindSeg('#glCh', v => { ch = v; filter(); });
