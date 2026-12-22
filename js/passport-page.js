import { STAMPS, GROUPS, COLS, TOTALS } from './passport-data.js';
import { stamps, collected } from './passport.js';
import { getProgress, COL } from './site.js';
const $ = id => document.getElementById(id), KEYS = ['cfz-progress-v1', 'cfz-passport-v1', 'cfz-lists-v1', 'cfz-quiz-best', 'cfz-city', 'cfz-name'];
const NAME = { math: 'Numbers', motion: 'Motion', gravity: 'Gravity', light: 'Light & Time', quantum: 'Quantum', space: 'Space', holes: 'Black holes', galaxies: 'Galaxies', theories: 'Big theories' };
const total = Object.values(TOTALS).reduce((a, b) => a + b);
// a small drawing for each stamp, made from its position in the list so every one is different
function mark(id, i) {
  const n = 3 + i % 6, r = [], c = 'currentColor'; for (let k = 0; k < n; k++) { const a = k / n * 6.283 - 1.57; r.push([32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20]); }
  const V = [`<circle cx="32" cy="32" r="9" fill="${c}"/><ellipse cx="32" cy="32" rx="25" ry="9" fill="none" stroke="${c}" stroke-width="4" transform="rotate(${i * 37 % 180} 32 32)"/>`, `<circle cx="32" cy="32" r="16" fill="${c}"/><circle cx="54" cy="${14 + i % 5 * 6}" r="4.5" fill="${c}"/>`, r.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${c}"/>`).join('') + `<circle cx="32" cy="32" r="7" fill="${c}"/>`, `<path d="M${r.map(p => p.join(' ')).join('L')}Z" fill="none" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/><circle cx="32" cy="32" r="5" fill="${c}"/>`, `<path d="M8 ${40 + i % 3 * 3}C20 8 44 8 56 ${40 - i % 3 * 3}" fill="none" stroke="${c}" stroke-width="5"/><circle cx="32" cy="42" r="8" fill="${c}"/>`];
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${V[i % 5]}</svg>`;
}
const cert = $('ppCert'), x = cert.getContext('2d');
function paint() {
  const got = stamps(), pr = getProgress(), n = STAMPS.filter(s => got[s[0]]).length, L = Math.min(total, Object.keys(pr).length);
  $('ppStamps').textContent = n; $('ppOf').textContent = `of ${STAMPS.length} stamps`; $('ppLessons').textContent = L; $('ppStories').textContent = collected('stories').length;
  const nx = STAMPS.find(s => !got[s[0]]); $('ppNext').innerHTML = nx ? `<p>Next idea</p><b>${nx[3]}</b><a class="btn btn--ink" href="${nx[4]}">Go <span class="arrow" aria-hidden="true">→</span></a>` : '<p>Complete</p><b>You have every stamp. Zero to cosmos, all the way.</b>';
  $('ppGroups').innerHTML = Object.entries(GROUPS).map(([g, t]) => { const S = STAMPS.filter(s => s[1] === g); return `<section class="pp-group" style="--sc:${COLS[g]}"><h2>${t}</h2><ul>${S.map(s => { const d = got[s[0]]; return `<li class="${d ? 'got' : ''}"><a href="${s[4]}">${mark(s[0], STAMPS.indexOf(s))}<b>${s[2][0].toUpperCase() + s[2].slice(1)}</b><span>${d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : s[3]}</span></a></li>`; }).join('')}</ul></section>`; }).join('');
  drawCert(n, L, pr);
}
function drawCert(n, L, pr) {
  x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 1000); let sx = 0; Object.entries(TOTALS).forEach(([k, t]) => { const w = 1600 / 9, d = Math.min(1, Object.keys(pr).filter(q => q.startsWith(k + '-')).length / t); x.globalAlpha = 0.22; x.fillStyle = COL[k]; x.fillRect(sx, 700, w, 300); x.globalAlpha = 1; x.fillRect(sx, 1000 - 300 * d, w, 300 * d); x.font = '700 21px "Red Hat Text", sans-serif'; x.fillStyle = d > 0.12 ? '#000' : '#fff'; x.fillText(NAME[k], sx + 14, 984); sx += w; });
  let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.globalAlpha = 0.2 + r() * 0.7; x.fillStyle = '#fff'; x.beginPath(); x.arc(r() * 1600, r() * 690, r() ** 4 * 3 + 0.6, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.save(); x.translate(1340, 260); x.rotate(-0.49); x.fillStyle = '#9ae187'; x.beginPath(); x.arc(0, 0, 82, 0, 7); x.fill(); x.strokeStyle = '#9ae187'; x.lineWidth = 22; x.beginPath(); x.ellipse(0, 0, 200, 78, 0, 0, 7); x.stroke(); x.restore();
  x.fillStyle = '#fff'; let f = 150; const nm = ($('ppName').value.trim() || 'Explorer').toUpperCase(); do { x.font = `900 ${f}px "Red Hat Display", "Arial Black", sans-serif`; f -= 6; } while (x.measureText(nm).width > 1040 && f > 40); x.fillText(nm, 76, 360);
  x.fillStyle = '#9ae187'; x.font = '900 54px "Red Hat Display", "Arial Black", sans-serif'; x.fillText('ZERO TO COSMOS EXPLORER', 80, 160); x.fillStyle = '#fff'; x.font = '700 42px "Red Hat Text", sans-serif'; x.fillText(`${L} of ${total} lessons, ${n} of ${STAMPS.length} stamps, ${collected('stories').length} stories`, 80, 470); x.fillStyle = '#c9c9c9'; x.font = '500 32px "Red Hat Text", sans-serif'; x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 80, 530);
}
try { $('ppName').value = localStorage.getItem('cfz-name') || ''; } catch {}
$('ppName').addEventListener('input', e => { try { localStorage.setItem('cfz-name', e.target.value); } catch {} paint(); });
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
$('ppSave').addEventListener('click', () => cert.toBlob(b => save(b, 'zero-to-cosmos.png')));
$('ppExport').addEventListener('click', () => save(new Blob([JSON.stringify(Object.fromEntries(KEYS.map(k => [k, localStorage.getItem(k)]).filter(e => e[1] != null)))], { type: 'application/json' }), 'zero-to-cosmos-progress.json'));
$('ppImport').addEventListener('change', async e => { try { const o = JSON.parse(await e.target.files[0].text()); let n = 0; for (const k of KEYS) if (typeof o[k] === 'string') { if (/v1$|best$/.test(k)) JSON.parse(o[k]); localStorage.setItem(k, o[k]); n++; } $('ppMsg').textContent = n ? 'Loaded. Welcome back.' : 'That file has no progress in it.'; paint(); } catch { $('ppMsg').textContent = 'That file could not be read. Choose a file saved from this page.'; } e.target.value = ''; });
let armed = 0; $('ppReset').addEventListener('click', e => { if (Date.now() - armed > 4000) { armed = Date.now(); e.target.textContent = 'Tap again to erase'; setTimeout(() => { e.target.textContent = 'Erase everything'; }, 4000); return; } KEYS.forEach(k => localStorage.removeItem(k)); $('ppName').value = ''; $('ppMsg').textContent = 'Erased. A fresh start.'; armed = 0; e.target.textContent = 'Erase everything'; paint(); });
paint(); document.fonts?.ready.then(paint); addEventListener('stamp', paint);
