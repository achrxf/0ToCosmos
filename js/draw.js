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
export function label(ctx, text, x, y, { bg = '#000', fg = '#fff', size = 14, weight = 700, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "Red Hat Text", sans-serif`;
  const w = ctx.measureText(text).width + 14, h = size + 12;
  let bx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = bg; ctx.fillRect(bx, y - h + 4, w, h);
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.fillText(text, bx + 7, y - 4);
}
export function text(ctx, t, x, y, { c = '#fff', size = 14, weight = 500, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px "Red Hat Text", sans-serif`; ctx.fillStyle = c; ctx.textAlign = align; ctx.fillText(t, x, y);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
