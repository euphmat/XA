// 世界樹の葉と、朝露が作る水の冠。葉は右から左へ伸び、露の重みでしなる
import { V, clamp, smin, ball, egg, rod, part, put, turned, D, TAU } from '../shape.js';
import { DEW } from '../mats.js';

/** 大きな葉。bow はしなり（度）、dew は露の位置（0が付け根、1が葉先。null で露なし）、r は露の半径 */
const leaf = (bow, dew = null, r = 9) => (list) => {
  const N = 16, L = 150, P = []; let p = [92, 0, 0], a = 172 * D; for (let i = 0; i <= N; i++) { P.push(p); a += (bow * (.35 + 1.3 * i / N) / N) * D; p = V.add(p, [Math.cos(a) * L / N, Math.sin(a) * L / N, 0]); }
  const T = turned(0, 34, 0), o1 = { at: [0, 0, 0], R: T }; const wide = (k) => 27 * Math.sin(Math.PI * clamp(k * .93 + .05) ** .74) ** .9 + .2, near = (x, y, z) => { let b = 1e9, o; for (let i = 0; i < N; i++) { const v = V.sub(P[i + 1], P[i]), q = V.sub([x, y, 0], P[i]), k = clamp(V.dot(q, v) / V.dot(v, v)), c = V.add(P[i], v, k), d = Math.hypot(x - c[0], y - c[1]); if (d < b) { const t = V.unit(v); b = d; o = { k: (i + k) / N, d: (x - c[0]) * t[1] - (y - c[1]) * t[0], e: d }; } } return o; };
  for (let i = 0; i < N; i += 2) { const c = V.mix(P[i], P[Math.min(N, i + 2)], .5); part(list, 10, c, 33, (x, y, z) => { const o = near(x, y, z), w = wide(o.k), lift = Math.abs(z) ** 1.5 * .055, rib = Math.sin(o.k * 40 - Math.abs(z) * .3) * .22; return Math.max((Math.abs(o.d + lift + rib) - 1.3) * .5, (Math.abs(z) - w + Math.abs(Math.sin(o.k * 60)) * .9) * .55, o.e - 30); }, (x, y, z) => { const o = near(x, y, z), rib = Math.sin(o.k * 40 - Math.abs(z) * .3); return Math.abs(z) < 1.9 || rib > .965 ? 'vein' : z > 0 ? 'leaf' : 'leaf2'; }, o1); part(list, 11, c, 14, (x, y, z) => { const o = near(x, y, z); return (Math.hypot(o.d - .4, z) - 2.3 * (1.15 - o.k)) * .7; }, 'vein', o1); }
  part(list, 12, [120, -10, 0], 34, (x, y, z) => rod(x, y, z, P[0], [150, -24, 0], 3, 4.6), 'vein', o1);
  const at = (k) => { const t = clamp(k) * N, i = Math.min(N - 1, Math.floor(t)); return V.mix(P[i], P[i + 1], t - i); }; let D0 = null; if (dew !== null) { const hang = clamp((dew - .9) * 10), b = V.add(put([0, 0, 0], T, at(dew)), [0, r * (.72 - 1.7 * hang), 3 + 5 * (1 - hang)]); D0 = b; part(list, 40, b, r * 2, (x, y, z) => { const X = x - b[0], Y = y - b[1], Z = z - b[2]; return smin(egg(X, Y, Z, r, r * (.86 + .3 * hang), r), rod(X, Y, Z, [0, 0, 0], [0, .1 + r * 1.5 * hang, 0], r * .8, r * .2), 2) * .8; }, 'dew'); }
  return { tip: put([0, 0, 0], T, P[N]), dew: D0, box: [-130, -110, 160, 70] };
};
/** 水の冠。k は 0〜1 の進み */
const crown = (k) => (list) => {
  const R = 12 + 34 * k ** .7, H = 40 * Math.sin(Math.PI * clamp(k * .82 + .12)) ** 1.1, n = 13, lean = 1 + .42 * k;
  part(list, 10, [0, H * .3, 0], R * 1.5 + H * .6 + 6, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), y1 = clamp(y / Math.max(1, H)), top = H * (.44 + .3 * Math.abs(Math.cos(a * n / 2)) ** 3); return Math.max((Math.abs(r - R * (1 + (lean - 1) * y1)) - 2.6 * (1 - y1 * .6)) * .6, (y - top) * .6, -y - 1); }, (x, y) => (y > H * .46 ? 'foam' : 'dew'));
  for (let i = 0; i < n; i++) { const a = i / n * TAU, h = H * (.74 + .34 * Math.abs(Math.sin(i * 2.7))), r0 = R * (1 + (lean - 1) * .5), r1 = R * lean * (1.02 + k * .2), A = [Math.sin(a) * r0, H * .5, Math.cos(a) * r0], B = [Math.sin(a) * r1, h, Math.cos(a) * r1]; part(list, 11, V.mix(A, B, .5), H * .4 + 6, (x, y, z) => smin(rod(x, y, z, A, B, 2.6, .9), ball(x - B[0], y - B[1], z - B[2], 2.3 * (1 - k * .3)), .8), 'foam'); if (k > .3) { const c = [B[0] * (1.1 + k * .2), h + 5 + 9 * k - 16 * Math.max(0, k - .7), B[2] * (1.1 + k * .2)]; part(list, 12, c, 4, (x, y, z) => ball(x - c[0], y - c[1], z - c[2], 2.1 - k * .8), 'dew'); } }
  const j = Math.sin(Math.PI * clamp((k - .25) / .85)) * 46; if (j > 3) { part(list, 13, [0, j * .5, 0], j * .5 + 9, (x, y, z) => smin(rod(x, y, z, [0, -2, 0], [0, j, 0], 5, 2), ball(x, y - j, z, 4.4), 2), 'dew'); }
  return { box: [-90, -30, 90, 90] };
};
const F = { rest: leaf(14, .3), roll0: leaf(26, .5), roll1: leaf(44, .74), roll2: leaf(66, .9), hang: leaf(82, 1, 10), spring0: leaf(-8), spring1: leaf(22) }; for (let i = 0; i < 6; i++) F[`crown${i}`] = crown((i + .3) / 6);
export default { dew: { mats: DEW, tilt: 18, light: [-.44, .7, .56], frames: F } };
