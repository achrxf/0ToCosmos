// Small drawing helpers shared by the simulations.
export function arrowTo(ctx, x1, y1, x2, y2, c, wdt = 3, head = 12) {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 2) return;
  const hx = x2 - Math.cos(a) * Math.min(head * 0.8, L * 0.5), hy = y2 - Math.sin(a) * Math.min(head * 0.8, L * 0.5);
  ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = wdt; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(hx, hy); ctx.stroke();
  const hs = Math.min(head, L * 0.6);
  ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.45) * hs, y2 - Math.sin(a - 0.45) * hs); ctx.lineTo(x2 - Math.cos(a + 0.45) * hs, y2 - Math.sin(a + 0.45) * hs); ctx.closePath(); ctx.fill();
}
export function label(ctx, text, x, y, { bg = '#000', fg = '#fff', size = 14, weight = 600, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "Inter Variable", sans-serif`;
  const w = ctx.measureText(text).width + 14, h = size + 12;
  let bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(bx, y - h + 4, w, h, Math.min(9, h / 2)); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.fillText(text, bx + 7, y - 4);
}
export function text(ctx, t, x, y, { c = '#fff', size = 14, weight = 500, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "Inter Variable", sans-serif`; ctx.fillStyle = c; ctx.textAlign = align; ctx.fillText(t, x, y);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* a real globe: a photographed map wrapped on a ball (drawn once, then reused), with light from the upper left.
   pole = true looks down on the north pole; turn rotates the picture. */
const BALLS = new Map();
function ball(key, lon, pole) {
  const id = key + lon + pole; if (BALLS.has(id)) return BALLS.get(id);
  const out = document.createElement('canvas'); BALLS.set(id, out); const im = new Image();
  im.onload = () => {
    const W = 1024, H = 512, S = 420, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H); const m = x.getImageData(0, 0, W, H).data;
    out.width = out.height = S; const o = out.getContext('2d'), I = o.createImageData(S, S), R = S / 2 - 1;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = (i - S / 2) / R, b = (S / 2 - j) / R, q = a * a + b * b; if (q > 1.012) continue; const z = Math.sqrt(Math.max(0, 1 - q)); const la = pole ? Math.asin(z) : Math.asin(Math.max(-1, Math.min(1, b))), lo = pole ? Math.atan2(b, a) : Math.atan2(a, z) + lon * Math.PI / 180;
      const u = ((Math.floor((lo / (2 * Math.PI) + 0.5) * W) % W) + W) % W, v = Math.min(H - 1, Math.max(0, Math.floor((0.5 - la / Math.PI) * H))), k = (v * W + u) * 4, p = (j * S + i) * 4; I.data[p] = m[k]; I.data[p + 1] = m[k + 1]; I.data[p + 2] = m[k + 2]; I.data[p + 3] = q > 0.99 ? Math.max(0, (1.012 - q) / 0.022) * 255 : 255; }
    o.putImageData(I, 0, 0); out.ready = true;
  };
  im.src = new URL(`../img/planets/${key}.jpg`, import.meta.url).href; return out;
}
export function globe(ctx, key, cx, cy, R, { lon = 0, pole = false, turn = 0, shade = true, back = '#1f3f6f' } = {}) {
  const b = ball(key, lon, pole); ctx.save(); ctx.translate(cx, cy);
  if (b.ready) { ctx.rotate(turn); ctx.drawImage(b, -R, -R, 2 * R, 2 * R); ctx.rotate(-turn); } else { ctx.fillStyle = back; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); }
  if (shade) { const g = ctx.createRadialGradient(-R * 0.45, -R * 0.5, R * 0.1, -R * 0.2, -R * 0.25, R * 1.35); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.78)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R + 0.5, 0, 7); ctx.fill(); }
  ctx.restore();
}
