// What is up tonight, worked out on your device from the date and your city.
import { drawMoon, moonMap } from './moon-art.js';
import { sim, bindRange } from './site.js';
import { sun, moon, planet, julian } from './ephem.js';
import { CITIES, homeCity, saveCity } from './cities.js';
import { award } from './passport.js';
import { text } from './draw.js';
const $ = id => document.getElementById(id), D = Math.PI / 180, MIN = 60000, DAY = 864e5, NOW = new Date();
let city = homeCity(), night;
const P = { mercury: ['Mercury', '#d8c8b8', 'Low, small and quick to set. Seeing it at all is an achievement.'], venus: ['Venus', '#fff4dc', 'The brightest “star” of all. If it is steady and dazzling, it is Venus.'], mars: ['Mars', '#ff9c6b', 'Look for the colour: a steady orange-red dot.'], jupiter: ['Jupiter', '#ffd9a0', 'Very bright, creamy white. Steady binoculars show up to four moons beside it.'], saturn: ['Saturn', '#f0dc90', 'A calm golden dot. A small telescope shows the rings.'] };

/* ---------- height above the horizon ---------- */
const lst = (t, lon) => (280.46061837 + 360.98564736629 * (julian(t) - 2451545) + lon) % 360;
function altaz(q, t) { const H = (lst(t, city[2]) - q.ra) * D, la = city[1] * D, d = q.dec * D; const alt = Math.asin(Math.sin(la) * Math.sin(d) + Math.cos(la) * Math.cos(d) * Math.cos(H)); const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(la) - Math.cos(d) * Math.cos(H) * Math.sin(la)); return [alt / D, (az / D + 360) % 360]; }
const pos = (k, t) => k === 'sun' ? sun(t) : k === 'moon' ? moon(t) : planet(k, t);
const WAY = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']; const way = az => WAY[Math.round(az / 45) % 8];
const f = (o, t) => new Intl.DateTimeFormat('en-GB', { timeZone: city[3], ...o }).format(t);
const hm = t => f({ hour: '2-digit', minute: '2-digit' }, t), dm = t => f({ day: 'numeric', month: 'long' }, t);

function compute() {
  // the last time the Sun was highest here: the night starts from there
  const ha = ((lst(NOW, city[2]) - sun(NOW).ra) % 360 + 360) % 360, noon = new Date(+NOW - ha / 360 * DAY), S = [], n = 288;
  for (let i = 0; i <= n; i++) { const t = new Date(+noon + i * 5 * MIN); S.push({ t, sun: altaz(sun(t), t)[0] }); }
  const cross = (h, down) => { for (let i = 1; i <= n; i++) { const a = S[i - 1].sun, b = S[i].sun; if (down ? a > h && b <= h : a < h && b >= h) return new Date(+S[i - 1].t + (h - a) / (b - a) * 5 * MIN); } return null; };
  night = { S, noon, set: cross(-0.83, true), rise: cross(-0.83, false), dark: cross(-15, true), dawn: cross(-15, false), tr: {} };
  for (const k of ['moon', ...Object.keys(P)]) night.tr[k] = S.map(s => altaz(pos(k, s.t), s.t));
  night.mid = new Date(+noon + DAY / 2);
}
function seen(k, minSun = -7) { // when is it up in a dark enough sky?
  const T = night.tr[k], I = night.S.map((s, i) => i).filter(i => night.S[i].sun < (k === 'moon' ? -1 : k === 'venus' || k === 'jupiter' ? -5 : minSun) && T[i][0] > (k === 'mercury' ? 4 : 8)); if (I.length < 3) return null;
  const best = I.reduce((a, b) => T[b][0] > T[a][0] ? b : a), S = night.S; return { from: S[I[0]].t, to: S[I[I.length - 1]].t, best: S[best].t, alt: T[best][0], az: T[best][1], all: I.length > 100 };
}

/* ---------- the Moon, shaded pixel by pixel from a real map ---------- */
let map = null; moonMap(d => { map = d; paintMoons(); });
function paintMoons() {
  if (!map || !night) return; const c = $('tnMoon'), when = +NOW > +(night.set || 0) && +NOW < +(night.rise || 0) ? NOW : (night.set || night.mid); drawMoon(c, Math.min(420, c.clientWidth || 300), moon(when), map, city[1] < 0);
  document.querySelectorAll('#tnMonth canvas').forEach(k => drawMoon(k, 64, moon(new Date(+k.dataset.t)), map, city[1] < 0));
}

/* ---------- words ---------- */
function paint() {
  compute(); $('tnCity').textContent = city[0]; const m = moon(night.set || night.mid), mv = seen('moon'), list = Object.keys(P).map(k => [k, seen(k)]), up = list.filter(x => x[1]);
  $('tnLead').textContent = night.set && night.rise ? `Sunset is at ${hm(night.set)} and sunrise at ${hm(night.rise)}. ${up.length ? (up.length === 1 ? 'One planet is' : `${['', '', 'Two', 'Three', 'Four', 'Five'][up.length]} planets are`) + ' up tonight.' : 'No bright planets tonight, so it is a night for stars.'}` : night.S[144].sun > -0.83 ? 'The Sun does not set tonight. Midnight sun, no stars.' : 'The Sun does not rise today: polar night, with stars at noon.';
  $('tnPhase').textContent = m.phase; const mt = !mv ? 'It stays out of the night sky tonight, so the stars will be at their darkest.' : `${mv.all ? 'Up all night' : `Up from ${hm(mv.from)} to ${hm(mv.to)}`}, highest at ${hm(mv.best)} in the ${way(mv.az)}.`; $('tnMoonTxt').textContent = `${Math.round(m.lit * 100)}% lit and ${Math.round(m.km / 1000).toLocaleString('en-US')},000 km away. ${mt}`;
  $('tnPlanets').innerHTML = [...up.sort((a, b) => planet(a[0], NOW).mag - planet(b[0], NOW).mag), ...list.filter(x => !x[1])].map(([k, s]) => { const [n, c, d] = P[k], q = planet(k, NOW), h = s ? Math.round(s.alt) : 0; return `<article class="${s ? '' : 'off'}" style="--c:${c}"><h3>${n}</h3>${s ? `<p class="tn-when">${s.all ? 'All night' : `${hm(s.from)} to ${hm(s.to)}`}</p><p>Best at ${hm(s.best)}: face ${way(s.az)}, ${h}° up${h < 13 ? ' (about one fist at arm’s length)' : h < 23 ? ' (two fists at arm’s length)' : h > 65 ? ' (almost overhead)' : ''}. ${d}</p><p class="tn-dist">${Math.round(q.au * 149.6).toLocaleString('en-US')} million km away. You see it as it was ${Math.round(q.au * 8.317)} minutes ago.</p><a href="sky.html?find=${k}">See it in the 3D sky →</a>` : '<p>Too close to the Sun, or below the horizon while it is dark.</p>'}</article>`; }).join('');
  $('tnMonth').innerHTML = Array.from({ length: 30 }, (_, i) => { const t = new Date(+night.mid + i * DAY - 3 * 36e5), q = moon(t); return `<li><canvas data-t="${+t}" aria-hidden="true"></canvas><b>${f({ weekday: 'short' }, t)} ${f({ day: 'numeric' }, t)}</b><span>${Math.round(q.lit * 100)}%</span></li>`; }).join('');
  const e = ECL[city[0]]; $('tnEclCity').innerHTML = e ? e[0] >= 100 ? `<b>${city[0]} is in the path.</b> The Sun is covered completely at ${hm(new Date(Date.UTC(2027, 7, 2, ...e[1])))} for almost five minutes.` : `<b>From ${city[0]}: ${e[0]}% covered</b> at ${hm(new Date(Date.UTC(2027, 7, 2, ...e[1])))}.${e[0] >= 80 && city[3] === 'Africa/Casablanca' ? ' Go north to Tangier, Tétouan or Al Hoceïma and it is total.' : ''}` : `<b>Not visible from ${city[0]}.</b> Worth a trip.`;
  events(); paintMoons(); chart.redraw();
}

/* ---------- altitude chart ---------- */
const chart = sim($('tnChart'), { animate: false, draw(ctx, w, h) {
  ctx.fillStyle = '#0e0e10'; ctx.fillRect(0, 0, w, h); if (!night) return; const S = night.S, a0 = night.set ? Math.max(0, S.findIndex(s => s.t >= night.set) - 9) : 0, a1 = night.rise ? Math.min(S.length - 1, S.findIndex(s => s.t >= night.rise) + 9) : S.length - 1;
  const L = 8, R = w - 8, B = h - 34, T = 14, X = i => L + (i - a0) / (a1 - a0) * (R - L), Y = a => B - Math.max(0, a) / 90 * (B - T);
  for (let i = a0; i < a1; i++) { const s = S[i].sun, k = Math.max(0, Math.min(1, (s + 18) / 19)); ctx.fillStyle = `rgb(${8 + k * k * 120},${10 + k * k * 105},${22 + k * 118})`; ctx.fillRect(X(i), T, X(i + 1) - X(i) + 1, B - T); }
  for (const a of [30, 60]) { ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(L, Y(a), R - L, 1); text(ctx, a + '° up', R - 6, Y(a) - 6, { c: 'rgba(255,255,255,0.7)', size: 12, align: 'right' }); }
  const every = w < 600 ? 3 : 1; for (let i = a0; i <= a1; i++) { const m = +f({ minute: 'numeric' }, S[i].t), hh = +f({ hour: 'numeric', hourCycle: 'h23' }, S[i].t); if (m < 5 && hh % every === 0 && X(i) > 24 && X(i) < w - 24) text(ctx, String(hh).padStart(2, '0') + ':00', X(i), h - 12, { c: '#a1a1a6', size: 12, align: 'center' }); }
  const used = []; for (const [k, n, c] of [['moon', 'Moon', '#ffffff'], ...Object.entries(P).map(([k, v]) => [k, v[0], v[1]])]) {
    const tr = night.tr[k]; ctx.strokeStyle = c; ctx.lineWidth = k === 'moon' ? 5 : 3; ctx.lineCap = 'round'; ctx.beginPath(); let pen = false, bi = -1; for (let i = a0; i <= a1; i++) { const a = tr[i][0]; if (a > 0) { pen ? ctx.lineTo(X(i), Y(a)) : ctx.moveTo(X(i), Y(a)); pen = true; if (X(i) > 40 && X(i) < w - 60 && (bi < 0 || a > tr[bi][0])) bi = i; } else pen = false; } ctx.stroke();
    if (bi >= 0 && tr[bi][0] > 3) { let y = Y(tr[bi][0]) - 12, x = X(bi); while (used.some(u => Math.abs(u[0] - x) < 62 && Math.abs(u[1] - y) < 17)) y += 18; used.push([x, y]); text(ctx, n, x, Math.max(T + 14, y), { c, size: 14, weight: 700, align: 'center' }); }
  }
  ctx.fillStyle = '#0e0e10'; ctx.fillRect(L, B, R - L, 2); const ni = (+NOW - +S[0].t) / (5 * MIN); if (ni > a0 && ni < a1) { ctx.fillStyle = '#6fd6ff'; ctx.fillRect(X(ni) - 1, T, 2, B - T); text(ctx, 'now', X(ni) + 6, B - 8, { c: '#6fd6ff', size: 13, weight: 700 }); }
} });

/* ---------- events ---------- */
// share of the Sun covered on 2 August 2027 and the time of maximum (UTC), worked out per city with the astronomy-engine library
const ECL = { Casablanca: [97, [8, 44]], Tangier: [100, [8, 47]], Marrakesh: [89, [8, 43]], Agadir: [84, [8, 40]], London: [42, [9, 0]], Oslo: [14, [9, 13]], Paris: [51, [9, 1]], Madrid: [86, [8, 51]], Berlin: [34, [9, 13]], Cairo: [95, [9, 55]], Dubai: [53, [10, 43]], Mumbai: [32, [11, 11]], Nairobi: [31, [11, 1]], Reykjavik: [6, [8, 59]] };
const SHOW = [['Quadrantids', 1, 4, 'Short and sharp: up to 100 meteors an hour at the peak, for the northern half of the world.'], ['Lyrids', 4, 22, 'A gentle shower that people have recorded for 2,700 years.'], ['Eta Aquariids', 5, 6, 'Dust from Halley’s Comet, best before dawn and from the south.'], ['Perseids', 8, 13, 'The summer favourite: warm nights, bright meteors, up to 100 an hour.'], ['Orionids', 10, 21, 'More crumbs of Halley’s Comet, flying out of Orion.'], ['Leonids', 11, 17, 'Usually quiet, very fast, and once in a while a storm.'], ['Geminids', 12, 14, 'The best of the year: slow, colourful meteors, up to 120 an hour.']];
const FIX = [['2027-02-06T16:00Z', 'Ring of fire eclipse', 'An annular solar eclipse over the south Atlantic, touching South America and West Africa.'], ['2027-02-11T00:00Z', 'Jupiter at its best', 'Opposite the Sun: up all night and at its brightest of the year.'], ['2027-02-19T16:00Z', 'Mars at its best', 'Opposite the Sun and glowing orange all night, near Jupiter.'], ['2027-08-02T10:07Z', 'Total solar eclipse', 'The great one. See above.'], ['2027-10-18T00:00Z', 'Saturn at its best', 'Opposite the Sun, up all night, with its rings opening again.'], ['2028-01-12T04:13Z', 'Partial lunar eclipse', 'Earth’s shadow takes a small bite out of the Moon.'], ['2028-01-26T15:07Z', 'Ring of fire eclipse', 'Annular from the Galápagos across Brazil to Spain at sunset.'], ['2028-07-06T18:19Z', 'Partial lunar eclipse', 'Over a third of the Moon slips into Earth’s shadow.'], ['2028-07-22T02:55Z', 'Total solar eclipse', 'Across Australia, right over Sydney, and New Zealand.'], ['2028-12-31T16:52Z', 'Total lunar eclipse', 'A blood-red Moon on New Year’s Eve.'], ['2029-06-26T03:22Z', 'Total lunar eclipse', 'The Moon passes almost through the middle of Earth’s shadow and stays red for 100 minutes.']];
function events() {
  const E = FIX.map(([t, n, d]) => [new Date(t), n, d]);
  for (const y of [NOW.getUTCFullYear(), NOW.getUTCFullYear() + 1]) SHOW.forEach(([n, mo, da, d]) => { const t = new Date(Date.UTC(y, mo - 1, da, 0)), l = moon(t).lit; E.push([t, n + ' meteor shower', `${d} ${l < 0.3 ? 'The Moon stays out of the way this time.' : l > 0.7 ? 'Bright moonlight will hide the faint ones this time.' : 'Some moonlight this time.'}`]); });
  // solstices and equinoxes: when the Sun’s path reaches each quarter; full moons: when the Moon is opposite the Sun
  let a = sun(NOW).lon, em = null; const mdiff = t => ((moon(t).lon - sun(t).lon - 180) % 360 + 540) % 360 - 180; em = mdiff(NOW); let full = 0;
  for (let i = 1; i < 366 * 4; i++) { const t = new Date(+NOW + i * 6 * 36e5), b = sun(t).lon; for (const [q, n, d] of [[0, 'March equinox', 'Day and night are almost equal everywhere on Earth.'], [90, 'June solstice', 'The longest day in the north, the shortest in the south.'], [180, 'September equinox', 'Day and night are almost equal again.'], [270, 'December solstice', 'The longest night in the north, the longest day in the south.']]) if ((q === 0 ? a > 350 && b < 10 : a < q && b >= q)) E.push([t, n, d]); a = b; const c = mdiff(t); if (em < 0 && c >= 0 && c < 20 && full < 3) { full++; E.push([t, 'Full Moon', 'Rises at sunset, sets at sunrise. Look when it is low: it seems huge, a trick of your brain.']); } em = c; }
  const dn = t => { const [d, m, y] = f({ day: 'numeric', month: 'numeric', year: 'numeric' }, t).split('/').map(Number); return Date.UTC(y, m - 1, d) / DAY; }, days = t => Math.max(0, dn(t) - dn(NOW)); const L = E.filter(e => +e[0] > +NOW - DAY / 2).sort((x, y) => x[0] - y[0]).slice(0, 16);
  $('tnEvents').innerHTML = L.map(([t, n, d]) => `<li class="${/^Total solar/.test(n) && t.getUTCFullYear() === 2027 ? 'big' : ''}"><b>${dm(t)}${t.getUTCFullYear() !== NOW.getUTCFullYear() ? ' ' + t.getUTCFullYear() : ''}</b><span>${days(t) === 0 ? 'today' : days(t) === 1 ? 'tomorrow' : `in ${days(t)} days`}</span><div><h3>${n}</h3><p>${d}</p></div></li>`).join('');
}
$('tnIcs').addEventListener('click', () => {
  const e = ECL[city[0]] || [0, [10, 7]], z = n => String(n).padStart(2, '0'), at = (h, m) => `20270802T${z(h)}${z(m)}00Z`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zero to Cosmos//EN', 'BEGIN:VEVENT', 'UID:eclipse-2027-08-02@zero-to-cosmos', 'DTSTAMP:20261222T000000Z', `DTSTART:${at(e[1][0] - 1, e[1][1])}`, `DTEND:${at(e[1][0] + 1, e[1][1])}`, 'SUMMARY:Total solar eclipse', `DESCRIPTION:${e[0] ? `${e[0]}% of the Sun covered from ${city[0]}. ` : ''}Bring certified eclipse glasses (ISO 12312-2).`, 'BEGIN:VALARM', 'TRIGGER:-P14D', 'ACTION:DISPLAY', 'DESCRIPTION:Eclipse in two weeks: get glasses', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'solar-eclipse-2027.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

/* ---------- the eclipse picture ---------- */
let et = 0.3;
const ecl = sim($('tnEcl'), { draw(ctx, w, h, t) {
  const R = Math.min(w, h) * 0.2, cx = w / 2, cy = h / 2, x = (et - 0.5) * 2 * R * 2.3, d = Math.abs(x), r = R * 1.03, tot = Math.max(0, Math.min(1, (R * 0.06 - d) / (R * 0.03))), cov = Math.max(0, 1 - d / (2 * R)), sky = tot > 0 ? 0 : Math.pow(1 - cov, 0.7) * 0.9 + 0.08;
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgb(${10 + sky * 60},${14 + sky * 120},${34 + sky * 190})`); g.addColorStop(1, `rgb(${40 + sky * 130},${30 + sky * 150},${40 + sky * 170})`); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (tot > 0) { ctx.globalAlpha = tot; for (const [sx, sy, s] of [[0.2, 0.3, 2.6], [0.78, 0.22, 2], [0.86, 0.66, 1.6], [0.14, 0.72, 1.6], [0.62, 0.12, 1.4]]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx * w, sy * h, s, 0, 7); ctx.fill(); }
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, L = R * (1.5 + 0.7 * Math.abs(Math.sin(a * 2 + 0.5)) + 0.35 * Math.sin(i * 7.3) + 0.05 * Math.sin(t + i)); const q = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R + L); q.addColorStop(0, 'rgba(225,235,255,0.17)'); q.addColorStop(0.3, 'rgba(200,215,255,0.05)'); q.addColorStop(1, 'rgba(200,215,255,0)'); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R + L, a - 0.07, a + 0.07); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  if (tot < 1) { const q = ctx.createRadialGradient(cx, cy, R, cx, cy, R * 2.4); q.addColorStop(0, `rgba(255,240,200,${0.55 * (1 - cov * 0.8)})`); q.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = q; ctx.fillRect(0, 0, w, h); }
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  if (tot > 0) { ctx.fillStyle = '#ff7a8a'; for (const a of [0.7, 2.4, 4.4]) { ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R * 1.02, cy + Math.sin(a) * R * 1.02, R * 0.045, 0, 7); ctx.fill(); } }
  ctx.save(); ctx.beginPath(); if (tot <= 0) ctx.arc(cx, cy, R + 0.5, 0, 7); else ctx.rect(0, 0, w, h); ctx.clip(); ctx.fillStyle = tot > 0 ? '#05060a' : `rgb(${10 + sky * 70},${14 + sky * 125},${34 + sky * 190})`; ctx.beginPath(); ctx.arc(cx + x, cy, r, 0, 7); ctx.fill(); ctx.restore();
} });
const cover = v => { const R = 1, r = 1.03, d = Math.abs((v - 0.5) * 2 * 2.3); if (d >= R + r) return 0; if (d <= r - R) return 1; const a = R * R * Math.acos((d * d + R * R - r * r) / (2 * d * R)), b = r * r * Math.acos((d * d + r * r - R * R) / (2 * d * r)), c = 0.5 * Math.sqrt((-d + r + R) * (d + r - R) * (d - r + R) * (d + r + R)); return (a + b - c) / Math.PI; };
bindRange('tnT', v => { const c = cover(v); return c >= 1 ? 'Total' : c > 0.99 ? 'over 99%' : Math.round(c * 100) + '%'; }, v => { et = v; ecl.redraw(); });

$('tnSel').innerHTML = CITIES.map((c, i) => `<option value="${i}" ${c === city ? 'selected' : ''}>${c[0]}</option>`).join('');
$('tnSel').addEventListener('change', e => { city = CITIES[+e.target.value]; saveCity(city[0]); paint(); });
paint(); award('tonight');
