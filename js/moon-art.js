// The Moon as it is lit right now, painted from a surface map.
export function drawMoon(cv, size, m, map, south = false) {
  const n = Math.round(size * Math.min(devicePixelRatio || 1, 2)); cv.width = cv.height = n; const x = cv.getContext('2d'), I = x.createImageData(n, n), R = n / 2 - 1, i = Math.acos(1 - 2 * m.lit), side = (m.waxing ? 1 : -1) * (south ? -1 : 1), sx = Math.sin(i) * side, sz = -Math.cos(i), flip = south ? -1 : 1;
  for (let py = 0; py < n; py++) for (let px = 0; px < n; px++) {
    const u = (px - n / 2 + 0.5) / R, v = (n / 2 - py - 0.5) / R, r2 = u * u + v * v; if (r2 > 1.02) continue; const z = Math.sqrt(Math.max(0, 1 - r2)), mu0 = u * sx + z * sz; const l = mu0 > 0 ? 2 * mu0 / (mu0 + z + 1e-4) * Math.min(1, mu0 / 0.06) : 0;
    const lon = Math.atan2(u * flip, z), lat = Math.asin(Math.max(-1, Math.min(1, v * flip))), a = ((Math.floor((0.5 - lat / Math.PI) * 511)) * 1024 + Math.floor((lon / (2 * Math.PI) + 0.5) * 1023)) * 4, q = (py * n + px) * 4, k = l * 1.35 + 0.05;
    I.data[q] = map[a] * k; I.data[q + 1] = map[a + 1] * k; I.data[q + 2] = map[a + 2] * k * (l ? 1 : 1.25); I.data[q + 3] = 255 * Math.min(1, Math.max(0, (1.01 - Math.sqrt(r2)) * R / 1.2));
  } x.putImageData(I, 0, 0);
}
export function moonMap(done) { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 1024, 512); done(x.getImageData(0, 0, 1024, 512).data); }; im.src = new URL('../img/planets/moon.jpg', import.meta.url).href; }
