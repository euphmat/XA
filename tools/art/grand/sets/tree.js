// 世界樹。芽から大樹へ育つ連続した絵。色の違う3種（緑の世界樹、白銀の聖樹、桜）を、同じ形から作成する
import { V, clamp, smin, ball, egg, rod, part, put, turned, chance, vein, D } from '../shape.js';
import { LEAF, HOLY, SAKURA } from '../mats.js';

/** 枝を伸ばす。k は育ち具合（0〜1）。戻り値は、葉の茂る位置 [位置, 大きさ] の一覧 */
function limbs(k, tall = 1) {
  const seg = [], tips = [], grow = (p, d, L, r, n, seed, born) => {
    const g = clamp((k - born) / .34); if (g <= 0) return; const len = L * (1 - (1 - g) ** 2), P = [p]; let q = p, u = V.unit(d); const N = 3; for (let i = 1; i <= N; i++) { u = V.unit(V.add(u, [(chance(seed + i) - .5) * .5, .14, (chance(seed + i * 5) - .5) * .4])); q = V.add(q, u, len / N); P.push(q); } const R = r * (.35 + .65 * g), end = R * .58; for (let i = 0; i < N; i++) seg.push([P[i], P[i + 1], R + (end - R) * i / N, R + (end - R) * (i + 1) / N]);
    if (n === 0) { tips.push([q, g, seed]); return; } const m = n === 3 ? 5 : 3; for (let i = 0; i < m; i++) { const a = i / m * 6.28 + seed * 1.3, side = V.unit(V.cross(u, Math.abs(u[1]) > .9 ? [1, 0, .2] : [0, 1, 0])), nm = V.cross(side, u), w = n === 3 ? 1.02 : .72, dir = V.add(V.add(V.mul(u, .72), side, Math.cos(a) * w), nm, Math.sin(a) * w * .7); grow(V.mix(P[N - 1], q, n === 3 ? .3 + i * .16 : .9), [dir[0] * 1.25, dir[1], dir[2] * .8], L * (n === 3 ? .74 : .66), end * (n === 3 ? .8 : .74), n - 1, seed * 3 + i + 1, born + .15); } if (n < 3) tips.push([V.mix(P[1], q, .8), g * .8, seed + 50]);
  }; grow([0, -2, 0], [.04, 1, 0], 58 * tall, 16.5 * (.3 + .7 * k), 3, 2, -.02); return { seg, tips };
}
/** 育ち具合 k の大樹。leafy は葉の量、open は花や光の粒の量 */
function tree(list, k, { sway = 0, bloom = 0 } = {}) {
  const { seg, tips } = limbs(k), bend = ([x, y, z]) => [x + sway * (y / 120) ** 2 * 5, y, z], S = seg.map(([a, b, r, q]) => [bend(a), bend(b), r, q]);
  // 幹と太い枝は、滑らかにつなげる
  const thick = S.filter((s) => s[2] > 2.6), thin = S.filter((s) => s[2] <= 2.6), lit = (x, y, z) => vein(x * .5, y * .16, z * .5, .8) < .06 && y < 74 * k ? 'vein' : null;
  const mat = (x, y, z) => lit(x, y, z) || (Math.sin(Math.atan2(x, z) * 9 + y * .12 + Math.sin(y * .22) * 1.3) > .35 ? 'bark2' : 'bark');
  part(list, 1, [0, 46 * k, 0], 74 * k + 14, (x, y, z) => { let d = 1e3; for (const [a, b, r, q] of thick) d = smin(d, rod(x, y, z, a, b, r, q), 3.2); return (d + Math.sin(Math.atan2(x, z) * 7 + y * .1) * .5) * .8; }, mat); for (const [a, b, r, q] of thin) part(list, 2, V.mix(a, b, .5), V.len(V.sub(b, a)) * .5 + r + .6, (x, y, z) => rod(x, y, z, a, b, r, q), 'bark');
  // 地を掴む根
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .3, L = (26 + chance(i) * 20) * k, p = [0, 9 * k, 0], m = [Math.cos(a) * L * .45, 5 * k, Math.sin(a) * L * .3], e = [Math.cos(a) * L, -1, Math.sin(a) * L * .6]; part(list, 1, m, L * .7 + 8, (x, y, z) => smin(rod(x, y, z, p, m, 8 * k, 4.6 * k), rod(x, y, z, m, e, 4.6 * k, .8), 2), mat); }
  // 葉。丸い茂みの集まりで、表面に細かな起伏を付ける
  tips.forEach(([p, g, s], i) => { if (g < .25) return; const q = bend(p), r = (7 + chance(s * 3 + i) * 7) * clamp((g - .2) / .8) * (.55 + .45 * k), ax = [1.24, .78, 1]; if (r < 1.2) return; part(list, 4 + (i % 5), V.add(q, [0, 2, 0]), r * 1.36, (x, y, z) => { const X = x - q[0], Y = y - q[1] - 2, Z = z - q[2], w = Math.sin(X * .95 + i) * Math.sin(Y * 1.1 + i * 2) * Math.sin(Z * .95 + i * 3); return egg(X, Y, Z, r * ax[0], r * ax[1], r * ax[2]) * .7 - w * .75; }, (x, y, z) => { const c = Math.sin(x * 1.3 + i * 3) * Math.sin(y * 1.5 + i) * Math.sin(z * 1.2 + 1); return bloom > 0 && c > .82 - bloom * .2 ? 'bloom' : (i + (y < q[1] ? 1 : 0)) % 2 ? 'leaf' : 'leaf2'; }); });
  const top = tips.reduce((m, [p]) => (p[1] > m[1] ? p : m), [0, 6, 0]); return { box: [-190, -3, 190, 230], top: bend(top), heart: [0, 30 * k, 10], tips: tips.filter((_, i) => i % 3 === 0).map(([p]) => bend(p)) };
}
const N = 9, FRAMES = { ...Object.fromEntries(Array.from({ length: N }, (_, i) => [`grow${i}`, (list) => tree(list, [.1, .2, .32, .45, .58, .7, .82, .92, 1][i], { sway: [0, .2, -.2, .4, .8, 1, .6, .2, 0][i] })])), full0: (l) => tree(l, 1, { bloom: .5, sway: .3 }), full1: (l) => tree(l, 1, { bloom: 1, sway: .6 }), full2: (l) => tree(l, 1, { bloom: .7, sway: .1 }) };
export default { ygg: { mats: LEAF, tilt: 6, frames: FRAMES }, holy: { mats: HOLY, tilt: 6, frames: FRAMES }, sakura: { mats: SAKURA, tilt: 6, frames: FRAMES } };
