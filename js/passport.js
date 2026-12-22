// Awards stamps, remembers them on this device, and shows a small toast when one is earned.
import { STAMPS, TOTALS, COLS } from './passport-data.js';
const KEY = 'cfz-passport-v1', LIST = 'cfz-lists-v1';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const stamps = () => read(KEY, {});
const queue = []; let showing = false;
export function award(id) {
  const s = STAMPS.find(x => x[0] === id); if (!s) return false;
  const got = stamps(); if (got[id]) return false;
  got[id] = Date.now(); write(KEY, got);
  queue.push(s); if (!showing) next();
  dispatchEvent(new CustomEvent('stamp', { detail: id }));
  return true;
}
// remember items in a named list (stories read, places visited) and return how many are in it
export function collect(list, item) { const l = read(LIST, {}); const a = l[list] || (l[list] = []); if (!a.includes(item)) { a.push(item); write(LIST, l); } return a; }
export const collected = list => read(LIST, {})[list] || [];
export function lessonDone(progress) {
  award('first');
  for (const ch in TOTALS) if (Object.keys(progress).filter(k => k.startsWith(ch + '-')).length >= TOTALS[ch]) award('ch-' + ch);
}
function next() {
  const s = queue.shift(); if (!s) { showing = false; return; }
  showing = true;
  let el = document.getElementById('stampToast');
  if (!el) { el = document.createElement('a'); el.id = 'stampToast'; el.className = 'stamp-toast'; el.href = 'passport.html'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.style.setProperty('--sc', COLS[s[1]]);
  el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.2 5.2L20 7" fill="none" stroke="currentColor" stroke-width="3.6"/></svg><span><b>New stamp: ${s[2]}</b><span>${s[3]}</span></span>`;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  setTimeout(() => { el.classList.remove('in'); setTimeout(next, 420); }, 4200);
}
