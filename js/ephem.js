// Where the Sun, Moon and planets are in the sky at a given moment.
// Low-precision formulas (Astronomical Almanac for the Sun and Moon, JPL's approximate
// Keplerian elements for the planets): good to a fraction of a degree, plenty for the eye.
const D = Math.PI / 180;
const norm = a => ((a % 360) + 360) % 360;
const sind = a => Math.sin(a * D), cosd = a => Math.cos(a * D);

export function julian(date) { return date.getTime() / 86400000 + 2440587.5; }
const obliquity = d => 23.439 - 0.0000004 * d;

function eclToEq(lon, lat, eps) { // degrees in, degrees out
  const x = cosd(lat) * cosd(lon), y = cosd(lat) * sind(lon), z = sind(lat);
  const ye = y * cosd(eps) - z * sind(eps), ze = y * sind(eps) + z * cosd(eps);
  return { ra: norm(Math.atan2(ye, x) / D), dec: Math.atan2(ze, Math.hypot(x, ye)) / D };
}

export function sun(date) {
  const d = julian(date) - 2451545.0;
  const g = norm(357.528 + 0.9856003 * d), L = norm(280.460 + 0.9856474 * d);
  const lon = norm(L + 1.915 * sind(g) + 0.020 * sind(2 * g));
  const au = 1.00014 - 0.01671 * cosd(g) - 0.00014 * cosd(2 * g);
  return { lon, lat: 0, au, ...eclToEq(lon, 0, obliquity(d)) };
}

export function moon(date) {
  const d = julian(date) - 2451545.0, T = d / 36525;
  const lon = norm(218.32 + 481267.881 * T + 6.29 * sind(135.0 + 477198.87 * T) - 1.27 * sind(259.3 - 413335.36 * T)
    + 0.66 * sind(235.7 + 890534.22 * T) + 0.21 * sind(269.9 + 954397.74 * T) - 0.19 * sind(357.5 + 35999.05 * T) - 0.11 * sind(186.5 + 966404.03 * T));
  const lat = 5.13 * sind(93.3 + 483202.02 * T) + 0.28 * sind(228.2 + 960400.89 * T) - 0.28 * sind(318.3 + 6003.15 * T) - 0.17 * sind(217.6 - 407332.21 * T);
  const par = 0.9508 + 0.0518 * cosd(135.0 + 477198.87 * T) + 0.0095 * cosd(259.3 - 413335.36 * T) + 0.0078 * cosd(235.7 + 890534.22 * T) + 0.0028 * cosd(269.9 + 954397.74 * T);
  const km = 6378.14 / sind(par);
  const s = sun(date);
  const elong = Math.acos(cosd(lat) * cosd(lon - s.lon)) / D; // angle Moon–Earth–Sun
  const lit = (1 - cosd(elong)) / 2;
  const age = norm(lon - s.lon) / 360 * 29.53;
  const waxing = norm(lon - s.lon) < 180;
  return { lon, lat, km, lit, age, waxing, phase: phaseName(lit, waxing), ...eclToEq(lon, lat, obliquity(d)) };
}

function phaseName(lit, waxing) {
  if (lit < 0.03) return 'New Moon';
  if (lit > 0.97) return 'Full Moon';
  if (Math.abs(lit - 0.5) < 0.06) return waxing ? 'First quarter' : 'Last quarter';
  if (lit < 0.5) return waxing ? 'Waxing crescent' : 'Waning crescent';
  return waxing ? 'Waxing gibbous' : 'Waning gibbous';
}

// a, e, I, L, long. perihelion, long. node, each with its change per century (JPL, 1800–2050)
const EL = {
  mercury: [[0.38709927, 0.00000037], [0.20563593, 0.00001906], [7.00497902, -0.00594749], [252.25032350, 149472.67411175], [77.45779628, 0.16047689], [48.33076593, -0.12534081]],
  venus: [[0.72333566, 0.00000390], [0.00677672, -0.00004107], [3.39467605, -0.00078890], [181.97909950, 58517.81538729], [131.60246718, 0.00268329], [76.67984255, -0.27769418]],
  earth: [[1.00000261, 0.00000562], [0.01671123, -0.00004392], [-0.00001531, -0.01294668], [100.46457166, 35999.37244981], [102.93768193, 0.32327364], [0, 0]],
  mars: [[1.52371034, 0.00001847], [0.09339410, 0.00007882], [1.84969142, -0.00813131], [-4.55343205, 19140.30268499], [-23.94362959, 0.44441088], [49.55953891, -0.29257343]],
  jupiter: [[5.20288700, -0.00011607], [0.04838624, -0.00013253], [1.30439695, -0.00183714], [34.39644051, 3034.74612775], [14.72847983, 0.21252668], [100.47390909, 0.20469106]],
  uranus: [[19.18916464, -0.00196176], [0.04725744, -0.00004397], [0.77263783, -0.00242939], [313.23810451, 428.48202785], [170.95427630, 0.40805281], [74.01692503, 0.04240589]],
  neptune: [[30.06992276, 0.00026291], [0.00859048, 0.00005105], [1.77004347, 0.00035372], [-55.12002969, 218.45945325], [44.96476227, -0.32241464], [131.78422574, -0.00508664]],
  saturn: [[9.53667594, -0.00125060], [0.05386179, -0.00050991], [2.48599187, 0.00193609], [49.95424423, 1222.49362201], [92.59887831, -0.41897216], [113.66242448, -0.28867794]],
};
export function helio(name, T) {
  const [a, e, I, L, wp, O] = EL[name].map(([v, r]) => v + r * T);
  const M = norm(L - wp) * D, w = (wp - O) * D, o = O * D, i = I * D;
  let E = M + e * Math.sin(M); for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return [
    (Math.cos(w) * Math.cos(o) - Math.sin(w) * Math.sin(o) * Math.cos(i)) * xp + (-Math.sin(w) * Math.cos(o) - Math.cos(w) * Math.sin(o) * Math.cos(i)) * yp,
    (Math.cos(w) * Math.sin(o) + Math.sin(w) * Math.cos(o) * Math.cos(i)) * xp + (-Math.sin(w) * Math.sin(o) + Math.cos(w) * Math.cos(o) * Math.cos(i)) * yp,
    Math.sin(w) * Math.sin(i) * xp + Math.cos(w) * Math.sin(i) * yp,
  ];
}
const H = { mercury: -0.4, venus: -4.4, mars: -1.5, jupiter: -9.4, saturn: -8.9 };
export function planet(name, date) {
  const d = julian(date) - 2451545.0, T = d / 36525;
  const p = helio(name, T), e = helio('earth', T);
  const g = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
  const dist = Math.hypot(...g), r = Math.hypot(...p);
  const lon = norm(Math.atan2(g[1], g[0]) / D), lat = Math.asin(g[2] / dist) / D;
  // brightness: distance from Sun and Earth, plus a rough dimming when we see it partly unlit
  const cosPh = (r * r + dist * dist - Math.hypot(...e) ** 2) / (2 * r * dist), phase = Math.acos(Math.max(-1, Math.min(1, cosPh))) / D;
  const mag = H[name] + 5 * Math.log10(r * dist) + (name === 'mercury' ? 0.038 * phase - 0.000273 * phase ** 2 + 0.000002 * phase ** 3 : name === 'venus' ? 0.0009 * phase + 0.000239 * phase ** 2 - 0.00000065 * phase ** 3 : name === 'mars' ? 0.016 * phase : 0.005 * phase);
  return { lon, lat, au: dist, mag, ...eclToEq(lon, lat, 23.43928) };
}

// heliocentric ecliptic position in AU (x towards the March equinox, z towards ecliptic north)
export function helioAt(name, date) { return helio(name, (julian(date) - 2451545.0) / 36525); }
// orbital period in years
export function period(name) { return 36000 / EL[name][3][1]; }
export const PLANET_KEYS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
