// 冥王の装い。冠、高い襟、棘のある肩当て、手甲
import { clamp, smin, egg, rod, part } from './solid.js';
const TAU = Math.PI * 2;
function crown(list, id, o) {
  const ring = (x, y, z) => { const Z = (z + 2.2) / 1.14, q = Math.hypot(x, Z) - 9.4 - (y - 6) * .1; return Math.max(Math.abs(q) - .8, Math.abs(y - 7.4 - Math.max(0, z) * .06) - 2.5); };
  part(list, id, [0, 7, -2], 15, (x, y, z) => ring(x, y, z) * .8, (x, y, z) => { const a = Math.atan2(x, z + 2.2), k = ((a / TAU + 1) * 9) % 1; return Math.abs(y - 7.4 - Math.max(0, z) * .06) < 1.2 && Math.abs(k - .5) > .36 && z > -4 ? 'gem' : 'gold'; }, o);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = i === 0 ? 21 : i === 1 || i === 8 ? 16 : 13.5, sx = Math.sin(a), cz = Math.cos(a), p = [sx * 9.8, 8.6, cz * 11 - 2.2], q = [sx * 12, 8.6 + h * .55, cz * 13 - 2.2], r = [sx * 12.6, 8.6 + h, cz * 13 - 3.4]; part(list, id + 1, q, h * .6 + 4, (x, y, z) => smin(rod(x, y, z, p, q, 2.5, 1.5), rod(x, y, z, q, r, 1.5, .15), .6) * .85, 'gold', o); }
  // 後頭部を覆う布
  const cowl = (x, y, z) => smin(egg(x, y - .5, z + 5, 10.4, 12, 11.4), rod(Math.abs(x), y, z, [6, -8, -7], [10, -24, -8], 5, 7), 5), face = (x, y, z) => Math.max(2.4 - z - Math.abs(y + 2) * .16, Math.abs(x) - 12); part(list, id + 2, [0, -6, -5], 30, (x, y, z) => Math.max(cowl(x, y, z), -face(x, y, z) - 4.4, -egg(x, y, z + 2, 8.2, 10.4, 10.6)) * .75, (x, y, z) => (z > -2.2 - Math.abs(y + 2) * .16 + 4.4 - 1.6 ? 'trim' : 'robe'), o);
}
function pauldron(list, id, o) {
  // 首の後ろへ高く立つ襟
  const collar = (x, y, z) => { const k = clamp((y - 40) / 28), r = 11 + 15 * k * k + 3 * k, a = Math.abs(Math.atan2(x, -z - 2)), d = Math.hypot(x, z + 2) - r, top = 67 - a * a * 5.6 + Math.cos(a * 9) * 1.4; return { d, q: Math.max(Math.abs(d) - .9, 39 - y, y - top, (a - 1.95) * 12), top }; };
  part(list, id, [0, 54, -6], 34, (x, y, z) => collar(x, y, z).q * .6, (x, y, z) => { const c = collar(x, y, z); return y > c.top - 2 ? 'gold' : c.d < 0 ? 'cape' : 'robe'; }, o);
  for (const s of [1, -1]) {
    for (let i = 0; i < 3; i++) { const cx = s * (21 + i * 3.6), cy = 45.5 - i * 5.2, R = 13.4 - i * .8; part(list, id + 1 + i, [cx, cy, 0], 17, (x, y, z) => { const X = (x - cx) * s, d = egg(X, y - cy, z, R, 9.4, R * .98); return Math.max(d, -egg(X, y - cy + 1.6, z, R - 1.6, 8.6, R - 1.8), cy - 2.4 - y + X * .1); }, (x, y) => (y < cy - .2 + (x - cx) * s * .1 ? 'gold' : 'plate'), o); }
    const p = [[s * 25, 51, -1], [s * 34, 60, -3], [s * 37, 73, -2]]; part(list, id + 5, p[1], 20, (x, y, z) => smin(rod(x, y, z, p[0], p[1], 3.8, 2.7), rod(x, y, z, p[1], p[2], 2.7, .2), 1.4), 'horn', o); const q = [[s * 31, 47, 2], [s * 40, 52, 2], [s * 45, 61, 3]]; part(list, id + 5, q[1], 15, (x, y, z) => smin(rod(x, y, z, q[0], q[1], 3, 2.1), rod(x, y, z, q[1], q[2], 2.1, .2), 1.2), 'horn', o);
    part(list, id + 6, [s * 22, 46, 12.6], 4.4, (x, y, z) => egg(x - s * 22, y - 46, z - 12.4, 2.8, 2.8, 1.6), 'gem', o);
  }
}
export const CROWN = { crown, pauldron, heart: 'soul', guard: true, big: 1.24 };
