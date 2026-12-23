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
const pic = new Image(); pic.onload = () => paint(); pic.src = 'img/art/galaxies.webp';
function drawCert(n, L, pr) {
  const F = (w, z) => `${w} ${z}px -apple-system, "Inter Variable", Inter, sans-serif`;
  x.fillStyle = '#000'; x.fillRect(0, 0, 1600, 1000); if (pic.width) x.drawImage(pic, 640, -60, 1060, 1060);
  const g = x.createLinearGradient(420, 0, 1150, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(420, 0, 760, 1000); const v = x.createLinearGradient(0, 640, 0, 860); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, '#000'); x.fillStyle = v; x.fillRect(0, 640, 1600, 360);
  x.fillStyle = '#f5f5f7'; x.font = F(600, 40); x.fillText('Zero to Cosmos', 90, 140);
  let f = 170; const nm = $('ppName').value.trim() || 'Explorer'; try { x.letterSpacing = '-6px'; } catch {} do { x.font = F(650, f); f -= 6; } while (x.measureText(nm).width > 1180 && f > 40); x.fillText(nm, 84, 420); try { x.letterSpacing = '-0.5px'; } catch {}
  x.fillStyle = '#d6d6db'; x.font = F(400, 42); x.fillText(`${L} of ${total} lessons`, 90, 520); x.fillText(`${n} of ${STAMPS.length} stamps`, 90, 578); x.fillText(`${collected('stories').length} stories`, 90, 636);
  const T = Object.entries(TOTALS), w = (1420 - 8 * 18) / 9; T.forEach(([k, t], i) => { const d = Math.min(1, Object.keys(pr).filter(q => q.startsWith(k + '-')).length / t), X = 90 + i * (w + 18), bar = (len, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, 846, len, 10, 5); x.fill(); }; bar(w, 'rgba(255,255,255,0.16)'); if (d) bar(Math.max(10, w * d), COL[k]); x.fillStyle = d ? '#f5f5f7' : '#8e8e93'; x.font = F(500, 21); x.fillText(NAME[k], X, 892); });
  x.fillStyle = '#8e8e93'; x.font = F(400, 24); x.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), 90, 950);
}
try { $('ppName').value = localStorage.getItem('cfz-name') || ''; } catch {}
$('ppName').addEventListener('input', e => { try { localStorage.setItem('cfz-name', e.target.value); } catch {} paint(); });
const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
$('ppSave').addEventListener('click', () => cert.toBlob(b => save(b, 'zero-to-cosmos.png')));
$('ppExport').addEventListener('click', () => save(new Blob([JSON.stringify(Object.fromEntries(KEYS.map(k => [k, localStorage.getItem(k)]).filter(e => e[1] != null)))], { type: 'application/json' }), 'zero-to-cosmos-progress.json'));
$('ppImport').addEventListener('change', async e => { try { const o = JSON.parse(await e.target.files[0].text()); let n = 0; for (const k of KEYS) if (typeof o[k] === 'string') { if (/v1$|best$/.test(k)) JSON.parse(o[k]); localStorage.setItem(k, o[k]); n++; } $('ppMsg').textContent = n ? 'Loaded. Welcome back.' : 'That file has no progress in it.'; paint(); } catch { $('ppMsg').textContent = 'That file could not be read. Choose a file saved from this page.'; } e.target.value = ''; });
let armed = 0; $('ppReset').addEventListener('click', e => { if (Date.now() - armed > 4000) { armed = Date.now(); e.target.textContent = 'Tap again to erase'; setTimeout(() => { e.target.textContent = 'Erase everything'; }, 4000); return; } KEYS.forEach(k => localStorage.removeItem(k)); $('ppName').value = ''; $('ppMsg').textContent = 'Erased. A fresh start.'; armed = 0; e.target.textContent = 'Erase everything'; paint(); });
paint(); document.fonts?.ready.then(paint); addEventListener('stamp', paint);
