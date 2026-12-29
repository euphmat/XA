// 迷宮の部品。壁は、x が -0.5〜0.5、y=0 が通路との境、y が正の側が壁の内側。床は、中央が原点の1×1
import { M, rgb, blend, wob, random } from './mesh.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
/** 樹皮の色。場所によって、暗い色と明るい色を混ぜる */
export const barky = ([a, b]) => { const A = rgb(a), B = rgb(b); return (p) => blend(A, B, clamp(wob(p[0] * 5 + 9, p[1] * 5 + 9, p[2] * 1.6 + 9) * 1.7 - .35)); };
/** 幹と根。near は、手前へ伸びる根の限界 */
export function trunk(m, x, y, r, h, cols, { lean = 0, roots = 6, near = -.17, n = 11, seg = 5, bump = .26, mat = M.bark, flare = 1.7 } = {}) {
  const { r: R } = m, col = barky(cols), s = R() * 9; m.tube([[x, y, -.08], [x + lean * .1, y, h * .10], [x + lean * .45 + R.u(-.03, .03), y, h * .5], [x + lean, y, h]], [r * flare, r * 1.1, r * .92, r * .82], mat, col, { n, seg, bump, seed: s });
  for (let i = 0; i < roots; i++) { const a = i / roots * TAU + R.u(-.4, .4), L = r * R.u(2.1, 3.6), X = Math.cos(a), Y = Math.sin(a); if (Y > .55) continue; const k = Y < 0 ? Math.min(1, (y - near) / (-Y * L)) : 1, l = L * k; m.tube([[x + X * r * .5, y + Y * r * .5, r * 1.7], [x + X * r * 1.1, y + Y * r * 1.1, r * .75], [x + X * l * .62, y + Y * l * .62, r * .20], [x + X * l, y + Y * l, -.03]], [r * .44, r * .38, r * .26, r * .08], mat, col, { n: 7, seg: 3, bump: .2, seed: i }); }
}
/** 枝。複数の点を結ぶ */
export const limb = (m, pts, a, b, cols, o = {}) => m.tube(pts, pts.map((_, i) => a + (b - a) * i / (pts.length - 1)), M.bark, barky(cols), { n: 7, seg: 3, bump: .2, ...o });
/** 壁の奥の暗がり。隙間から背後が見えないようにする */
export const backing = (m, col, z = 3.4, y = .2, x = .5) => { m.poly([[-x, y, 0], [x, y, 0], [x, y, z], [-x, y, z]], M.soft, rgb(col), { n: [0, -1, 0] }); m.poly([[-x, -.01, -.004], [x, -.01, -.004], [x, y, -.004], [-x, y, -.004]], M.soft, rgb(col), { n: [0, 0, 1] }); };
/** 樹木の並ぶ壁 */
export function woods(m, { cols, leaf, dark, fern, trunks = [[-.3, .12], [.22, .16]], h = 3, shroom, vine = 3, bush = 300, top = 460, size = .052, flower }) {
  const { r } = m; backing(m, dark, h - .35, .24);
  for (const [x, q] of trunks) trunk(m, x, .1 + q * .35 + r.u(0, .05), q, h, cols, { lean: r.u(-.1, .1) });
  for (let i = 0; i < 3; i++) m.tube([[r.u(-.5, .5), .2, 0], [r.u(-.5, .5), .2, h * .5], [r.u(-.5, .5), .2, h]], [.04, .035, .03], M.bark, barky(cols), { n: 5, seg: 2 });
  for (let i = 0; i < 4; i++) m.leaves([-.4 + i * .27, .12, r.u(.08, .34)], [.17, .11, .20], bush / 4 | 0, size, leaf.slice(0, -1)); // 根元の茂み
  for (let i = 0; i < 5; i++) m.leaves([-.45 + i * .225, r.u(-.08, .14), r.u(1.75, 2.6)], [.24, .22, .22], top / 5 | 0, size * 1.15, leaf, { droop: .08 }); // 張り出す枝葉
  for (let i = 0; i < 2; i++) m.leaves([r.u(-.45, .45), .1, r.u(.8, 1.4)], [.15, .09, .16], 60, size, leaf);
  for (let i = 0; i < vine; i++) m.vine(r.u(-.48, .48), r.u(-.1, .08), r.u(1.5, 2.3), r.u(.4, 1.1), leaf.slice(1), { flower });
  for (let i = 0; i < 2; i++) m.fern(r.u(-.45, .45), r.u(-.03, .04), 0, r.u(.15, .24), fern || leaf.slice(1), 7, true);
  for (let i = 0; i < 9; i++) m.tuft(-.48 + i * .12, r.u(-.13, .02), 5, r.u(.06, .13), leaf.slice(1, 4));
  if (shroom) { const x = r.u(-.4, .4); for (const [d, s] of [[0, .10], [.07, .065], [-.05, .05]]) m.shroom(x + d, -.08 - Math.abs(d) * .4, 0, s, shroom, .8); }
}
/** 石積みの壁 */
export function masonry(m, { cols, z1 = 2.5, h = .21, w = .36, y = 0, miss = 0, mat = M.stone, crown = 0, out = .035, base = true, back = '#0c1418', b = .014, hole, top = .04 }) {
  const { r } = m; backing(m, back, z1 + top - crown * .6, y + .06); const N = Math.round(1 / w), W = 1 / N;
  for (let j = 0, z = 0; z < z1; j++, z += h) for (let i = 0; i < N + j % 2; i++) { const x = -.5 + (i - (j % 2) * .5) * W, end = i === N; if (hole && hole(x + W / 2, z + h / 2) || crown && z > z1 - crown && r() < (z - z1 + crown) / crown) continue; if (r() < miss) { m.poly([[x, y + .055, z], [x + W, y + .055, z], [x + W, y + .055, z + h], [x, y + .055, z + h]], mat, m.c(cols[0], .05).map((v) => v * .42), { n: [0, -1, 0] }); continue; } const o = y + (hole && Math.hypot(x + W / 2, z + h / 2 - .6) < .62 ? .045 : 0) - (end ? -.012 : r() * out) - (base && !j ? .03 : 0); m.box(x + .006, x + (end ? W / 2 : W - .006), o, y + .07, z + .005, z + h - .005, mat, m.c(r.pick(cols), .1), { b, skip: 'y+', jit: .012 }); }
}
/** 角の石柱 */
export function pilaster(m, { cols, z1 = 2.5, w = .17, h = .26, mat = M.stone, cap = true, trim }) { const { r } = m; m.box(-w + .02, w - .02, -w + .02, w - .02, 0, z1, mat, rgb(cols[0]).map((v) => v * .35), { b: 0, skip: 'z-' }); for (let z = 0, j = 0; z < z1; z += h, j++) { const q = w + (j ? 0 : .035) + r.u(-.006, .010); m.box(-q, q, -q, q, z + .005, Math.min(z1, z + h) - .005, mat, m.c(r.pick(cols), .08), { b: .016, skip: 'z-', jit: .01 }); } if (cap) { m.box(-w - .05, w + .05, -w - .05, w + .05, z1, z1 + .09, mat, m.c(cols[0]), { b: .02 }); if (trim) m.box(-w - .03, w + .03, -w - .03, w + .03, z1 - .05, z1 - .01, M.gold, rgb(trim), { b: .008 }); } }
/** 円柱 */
export function column(m, x, y, r, h, cols, { mat = M.stone, cap = true, broken = false, flute = 0, base = true, trim, n = 14 } = {}) {
  const { r: R } = m; m.at({ x, y }, () => {
    if (base) { m.box(-r * 1.45, r * 1.45, -r * 1.45, r * 1.45, 0, r * .5, mat, m.c(cols[0], .05), { b: .014, skip: 'z-' }); m.lathe([[r * 1.3, r * .5], [r * 1.34, r * .72], [r * 1.08, r * .95], [r, r * 1.1]], mat, cols[0], { n }); }
    m.lathe([[r, r * 1.0], [r * .97, h * .5], [r * .9, h]], mat, cols[1 % cols.length], { n }); for (let i = 0; i < flute; i++) { const a = i / flute * TAU, c = Math.cos(a), s = Math.sin(a); m.tube([[c * r * .96, s * r * .96, r * 1.2], [c * r * .87, s * r * .87, h]], [r * .11, r * .09], mat, m.c(cols[1 % cols.length], .05), { n: 5, seg: 1 }); }
    if (broken) for (let i = 0; i < 6; i++) { const a = R() * TAU, q = R.u(.2, .8) * r, b = r * R.u(.3, .5); m.at({ x: Math.cos(a) * q, y: Math.sin(a) * q, z: h - .02, rz: R.u(0, 90), rx: R.u(-14, 14) }, () => m.box(-b, b, -b, b, -.05, b * R.u(.5, 1.7), mat, m.c(R.pick(cols), .1), { jit: .01 })); }
    else if (cap) { m.lathe([[r * .9, h], [r * 1.18, h + r * .2], [r * 1.12, h + r * .4], [r * 1.5, h + r * .75]], mat, cols[0], { n }); m.box(-r * 1.65, r * 1.65, -r * 1.65, r * 1.65, h + r * .75, h + r * 1.25, mat, m.c(cols[0], .05), { b: .014 }); if (trim) m.lathe([[r * 1.0, h - r * .3], [r * 1.05, h - r * .2], [r * .98, h - r * .1]], M.gold, trim, { n }); }
  });
}
/** 石のアーチ。w は内側の半分の幅、h は円弧が始まる高さ、r は石の厚み */
export function arch(m, { w = .34, h = .9, r = .13, d = .09, y = 0, cols, mat = M.stone, trim, n = 11, legs = true, miss = [] }) {
  const { r: R } = m; m.at({ y }, () => { if (legs) for (const s of [-1, 1]) for (let z = 0, j = 0; z < h - .01; z += h / 5, j++) m.box(Math.min(s * w, s * (w + r + (j % 2) * .03)), Math.max(s * w, s * (w + r + (j % 2) * .03)), -d - (j ? 0 : .02), d, z + .004, z + h / 5 - .004, mat, m.c(R.pick(cols), .08), { b: .012 });
    for (let i = 0; i < n; i++) { if (miss.includes(i)) continue; const a0 = Math.PI * i / n + .012, a1 = Math.PI * (i + 1) / n - .012, e = i === n >> 1 ? .035 : 0, P = [[a0, w], [a0, w + r + e], [a1, w + r + e], [a1, w]].map(([a, q]) => [Math.cos(a) * q, h + Math.sin(a) * q]), F = P.map(([a, b]) => [a, -d - e * .6, b]), B = P.map(([a, b]) => [a, d, b]), c = e && trim ? rgb(trim) : m.c(R.pick(cols), .08), q = e && trim ? M.gold : mat; m.poly(F, q, c, { n: [0, -1, 0] }); m.poly(B, q, c, { n: [0, 1, 0] }); const am = (a0 + a1) / 2; m.poly([F[3], F[0], B[0], B[3]], q, c, { n: [-Math.cos(am), 0, -Math.sin(am)] }); m.poly([F[1], F[2], B[2], B[1]], q, c, { n: [Math.cos(am), 0, Math.sin(am)] }); m.poly([F[0], F[1], B[1], B[0]], q, c); m.poly([F[2], F[3], B[3], B[2]], q, c); } });
}
export function rubble(m, x, y, n, s, cols, spread = .12, mat = M.stone) { const { r } = m; for (let i = 0; i < n; i++) { const b = s * r.u(.35, 1.1); m.at({ x: x + r.n() * spread, y: y + r.n() * spread, z: -b * .2, rz: r.u(0, 90), rx: r.u(-20, 20), ry: r.u(-20, 20) }, () => m.box(-b, b, -b * .7, b * .7, 0, b * r.u(.7, 1.2), mat, m.c(r.pick(cols), .1), { b: b * .14, jit: b * .2 })); } }
/** 地面の1マス。色は a から b の範囲で、模様に応じて変化する */
export const soil = (m, col, mat = M.ground, z = 0, s = .5) => m.poly([[-s, -s, z], [s, -s, z], [s, s, z], [-s, s, z]], mat, rgb(col), { n: [0, 0, 1], uv: [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]] });
/** 石畳。マスの境目で模様がつながる。seam は境目の石の並びを決める値 */
export function cobbles(m, { cols, n = 3, miss = 0, mat = M.stone, lift = .022, gap = .012, seam = 7, jit = .3, keep }) {
  const S = random(seam), { r } = m, J = Array.from({ length: n * n }, () => [(S() - .5) * jit / n, (S() - .5) * jit / n]), own = Array.from({ length: n * n }, () => [(r() - .5) * jit / n, (r() - .5) * jit / n]), at = (i, j) => { const e = i % n === 0 || j % n === 0, o = (e ? J : own)[(j % n) * n + i % n]; return [-.5 + i / n + o[0] + (Math.floor((j % n)) % 2 ? .5 / n * 0 : 0), -.5 + j / n + o[1]]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (r() < miss) continue; const P = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], c = P.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); if (keep && !keep(...c)) continue; const cut = []; P.forEach((p, k) => { const q = P[(k + 1) % 4], e = r.u(.14, .30); cut.push([p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e], [p[0] + (q[0] - p[0]) * (1 - e), p[1] + (q[1] - p[1]) * (1 - e)]); });
    const inset = (d) => cut.map((p) => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]); return [c[0] + (p[0] - c[0]) * (1 - d / l), c[1] + (p[1] - c[1]) * (1 - d / l)]; }), A = inset(gap), B = inset(gap + .022), z = lift * r.u(.5, 1.2), col = m.c(r.pick(cols), .12); m.poly(B.map((p) => [...p, z]), mat, col, { n: [0, 0, 1] }); A.forEach((p, k) => { const k2 = (k + 1) % 8, d = [p[0] + A[k2][0] - 2 * c[0], p[1] + A[k2][1] - 2 * c[1]], l = Math.hypot(...d) || 1; m.poly([[...p, -.004], [...A[k2], -.004], [...B[k2], z], [...B[k], z]], mat, col, { n: [d[0] / l * .75, d[1] / l * .75, .66] }); }); }
}
/** 磨かれた石の床 */
export function slabs(m, { cols, n = 2, mat = M.polish, gap = .008, lift = .012 }) { const { r } = m, q = gap * 1.6; for (let k = 0; k <= n; k++) { const v = -.5 + k / n; m.poly([[v - q, -.5, -.006], [v + q, -.5, -.006], [v + q, .5, -.006], [v - q, .5, -.006]], M.plain, rgb('#141a3c'), { n: [0, 0, 1] }); m.poly([[-.5, v - q, -.006], [.5, v - q, -.006], [.5, v + q, -.006], [-.5, v + q, -.006]], M.plain, rgb('#141a3c'), { n: [0, 0, 1] }); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m.box(-.5 + i / n + gap, -.5 + (i + 1) / n - gap, -.5 + j / n + gap, -.5 + (j + 1) / n - gap, -.05, lift * r.u(.3, 1), mat, m.c(r.pick(cols), .08), { b: .008, skip: 'z-' }); }
/** 落ち葉 */
export function litter(m, n, cols, { size = .035, x = .5, y0 = -.5, y1 = .5, z = .006, mat = M.leaf } = {}) { const { r } = m; for (let i = 0; i < n; i++) { const X = r.u(-x, x), Y = r.u(y0, y1), a = r() * TAU, s = size * r.u(.6, 1.4), u = [Math.cos(a) * s, Math.sin(a) * s, r.u(-.2, .5) * s], v = [-Math.sin(a) * s * .6, Math.cos(a) * s * .6, r.u(-.2, .5) * s], Z = z + r() * .02; m.poly([[X - u[0], Y - u[1], Z - u[2] * .3], [X - v[0], Y - v[1], Z], [X + u[0], Y + u[1], Z + Math.abs(u[2])], [X + v[0], Y + v[1], Z + Math.abs(v[2])]], mat, m.c(r.pick(cols), .14), { n: [r.n() * .3, r.n() * .3, .93] }); } }
/** 炎。青白い灯火や、松明に使用する */
export function flame(m, x, y, z, s, outer, core) { m.at({ x, y, z, s }, () => { m.lathe([[.001, 0], [.34, .22], [.25, .52], [.001, 1.15]], M.glow, outer, { n: 8, glow: .8, sway: .8 }); m.lathe([[.001, .05], [.40, .20], [.12, .42], [.001, .78]].map(([a, b]) => [a * .6, b]), M.glow, core, { n: 7, glow: 1, sway: .6 }); }); }
/** 結晶 */
export function crystal(m, x, y, z, r, h, col, core, { rx = 0, ry = 0, rz = 0, glow = .5 } = {}) { m.at({ x, y, z, rx, ry, rz }, () => { m.lathe([[r * .7, 0], [r, h * .3], [r * .84, h * .72], [.001, h]], M.crystal, col, { n: 6, flat: true, glow }); if (core) m.lathe([[r * .75, h * .18], [r * .5, h * .5], [.001, h * .86]], M.glow, core, { n: 6, flat: true, glow }); }); }
/** 三日月の紋の垂れ幕 */
export function banner(m, x, y, z, w, h, col, trim) { const n = 7, F = (u, v) => [x + u * w, y - .012 * Math.sin(v * 5 + u * 4), z - v * h + (v === 1 ? Math.abs(u) * .18 * h : 0)], V = [0, .25, .5, .75, 1], C = [rgb(col), rgb(trim)]; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const a = i / n - .5, b = (i + 1) / n - .5; m.poly([F(a, V[j]), F(b, V[j]), F(b, V[j + 1]), F(a, V[j + 1])], M.cloth, C[i === 0 || i === n - 1 || j === 3 && i % 2 ? 1 : 0], { n: [Math.sin(a * 6) * .3, -.95, 0], sway: j * .06 }); } m.tube([[x - w * .62, y, z], [x + w * .62, y, z]], [.012, .012], M.gold, rgb(trim), { n: 6, seg: 1 });
  for (let i = 0; i < 9; i++) { const a = .9 + i * .5, b = a + .5, R = .27 * w, q = .20 * w, o = .12 * w, Z = z - h * .42; m.poly([[x + Math.cos(a) * R, y - .026, Z + Math.sin(a) * R], [x + Math.cos(b) * R, y - .026, Z + Math.sin(b) * R], [x + o + Math.cos(b) * q, y - .026, Z + Math.sin(b) * q], [x + o + Math.cos(a) * q, y - .026, Z + Math.sin(a) * q]], M.gold, rgb('#ffe08c'), { n: [0, -1, 0] }); } }
/** 床に刻まれた光の環 */
export function rune(m, r, col, { n = 12, z = .02, w = .012, glow = .6 } = {}) { const c = rgb(col); for (const [q, k] of [[r, w], [r * .74, w * .7]]) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU, p = (t, e) => [Math.cos(t) * e, Math.sin(t) * e, z]; m.poly([p(a, q - k), p(a, q + k), p(b, q + k), p(b, q - k)], M.rune, c, { n: [0, 0, 1], glow }); } for (let i = 0; i < n; i++) m.at({ rz: i / n * 360, x: 0 }, () => m.at({ x: r * .87, z, rz: 0 }, () => { const s = r * .07; for (const [x, y, a, b] of [[0, 0, s, .006], [(i % 3 - 1) * s * .6, 0, .006, s * .9]]) m.poly([[x - a, y - b, 0], [x + a, y - b, 0], [x + a, y + b, 0], [x - a, y + b, 0]], M.rune, c, { n: [0, 0, 1], glow }); })); }
/** 奥から漏れる光。下端から上端へ、色を段階的に変える。w は高さごとの幅の割合 */
export function glimmer(m, w, z0, z1, y, low, high, shape = (t) => Math.sqrt(Math.max(0, 1 - Math.max(0, t - .55) ** 2 * 4.9)), n = 12) {
  const A = rgb(low), B = rgb(high), V = [], k = 8; for (let j = 0; j <= n; j++) for (let i = 0; i <= k; i++) { const t = j / n, x = i / k * 2 - 1; V.push(m.vert([x * w * shape(t), y, z0 + (z1 - z0) * t], [0, -1, 0], blend(A, B, clamp(t * .9 + x * x * .45 - .1)), M.glow, [0, 0], 0, .06 * clamp(1 - t - x * x * .5))); }
  for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) { const a = V[j * (k + 1) + i], b = V[j * (k + 1) + i + 1], c = V[(j + 1) * (k + 1) + i], d = V[(j + 1) * (k + 1) + i + 1]; m.i.push(a, b, d, a, d, c); }
}
/** 凹凸のある岩肌。左右の端は、隣のマスとつながるように高さだけで形を決める */
export function cliff(m, cols, { z1 = 2.8, deep = .16, y = .10, nx = 9, nz = 22, f = 3.2, seed = 1, mat = M.rock, moss } = {}) {
  const A = rgb(cols[0]), B = rgb(cols[1]), V = [], p = (i, j) => { const x = -.5 + i / nx, z = z1 * j / nz, e = Math.min(1, (.5 - Math.abs(x)) * 5), h = (wob(x * f + seed * 7, z * f, 3) - .5) * e + (wob(4.2, z * f, 3) - .5) * (1 - e) + (wob(x * f * 2.6 + seed, z * f * 2.6, 9) - .5) * .4 * e; return [x, y - h * deep * 2 - (j ? 0 : .03), z]; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const q = p(i, j), a = p(Math.max(0, i - 1), j), b = p(Math.min(nx, i + 1), j), c = p(i, Math.max(0, j - 1)), d = p(i, Math.min(nz, j + 1)), u = [b[0] - a[0], b[1] - a[1], 0], w = [0, d[1] - c[1], d[2] - c[2]], n = [u[1] * w[2], -u[0] * w[2], u[0] * w[1]], l = Math.hypot(...n) || 1; V.push(m.vert(q, n.map((k) => k / l), blend(A, B, clamp((y + deep - q[1]) / deep / 2)), mat, [0, 0])); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = V[j * (nx + 1) + i], b = V[j * (nx + 1) + i + 1], c = V[(j + 1) * (nx + 1) + i], d = V[(j + 1) * (nx + 1) + i + 1]; m.i.push(a, b, d, a, d, c); } backing(m, cols[0], z1 - .02, y + deep + .04);
}
/** 洞窟の天井。マスの境目の高さをそろえる */
export function vault(m, cols, { z = 2.3, deep = .34, n = 7, f = 3, seed = 1, hole = 0 } = {}) { const A = rgb(cols[0]), B = rgb(cols[1]), V = [], p = (i, j) => { const x = -.5 + i / n, y = -.5 + j / n, e = Math.min(1, (.5 - Math.max(Math.abs(x), Math.abs(y))) * 5); return [x, y, z + .10 - (wob(x * f + seed * 5, y * f + seed, 3) * e + .5 * (1 - e)) * deep]; }; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const q = p(i, j), u = p(Math.min(n, i + 1), j)[2] - p(Math.max(0, i - 1), j)[2], w = p(i, Math.min(n, j + 1))[2] - p(i, Math.max(0, j - 1))[2], N = [u * n * .5, w * n * .5, -1], l = Math.hypot(...N); V.push(m.vert(q, N.map((k) => k / l), blend(A, B, clamp((z + .1 - q[2]) / deep)), M.rock)); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (hole && Math.hypot(i - n / 2 + .5, j - n / 2 + .5) < hole) continue; const a = V[j * (n + 1) + i], b = V[j * (n + 1) + i + 1], c = V[(j + 1) * (n + 1) + i], d = V[(j + 1) * (n + 1) + i + 1]; m.i.push(a, b, d, a, d, c); } }
/** 太い根。壁や天井を伝う */
export const root = (m, pts, r0, r1, cols, o = {}) => m.tube(pts, pts.map((_, i) => r0 + (r1 - r0) * i / (pts.length - 1)), M.bark, barky(cols), { n: 9, seg: 5, bump: .28, seed: m.r() * 9, ...o });
/** 根から下がる琥珀の灯り */
export function amber(m, x, y, z, top, s = .05) { m.tube([[x, y, top], [x + .01, y, (z + top) / 2], [x, y, z + s]], [.006, .005, .005], M.bark, rgb('#5a3a2c'), { n: 5, seg: 2, sway: .3 }); m.at({ x, y, z }, () => m.lathe([[.001, -s * 1.1], [s * .42, -s * .7], [s * .62, -s * .1], [s * .42, s * .5], [.001, s * 1.1]], M.glow, '#ffb43c', { n: 9, glow: .75, sway: .3 })); m.light([x, y - .05, z], .75, '#ffa040', 1.5); }
/** 細い滝。壁を伝って落ちる */
export function trickle(m, x, z1, y = -.03, w = .10) {
  for (let i = 0; i < 5; i++) { const a = x + w * (i / 4 * 2 - 1) * .9, e = w * .34, d = y - m.r.u(0, .025), c = m.c(i % 2 ? '#c8f0f4' : '#90d4e0', .06), P = [[z1 + m.r.u(-.06, .03), d + .04], [z1 * .5, d], [0, d - .03]]; for (let k = 0; k < 2; k++) m.poly([[a - e, P[k + 1][1], P[k + 1][0]], [a + e, P[k + 1][1], P[k + 1][0]], [a + e, P[k][1], P[k][0]], [a - e, P[k][1], P[k][0]]], M.fall, c, { n: [0, -1, 0] }); }
  for (let i = 0; i < 9; i++) m.ball(x + m.r.u(-w, w) * 1.4, y - m.r.u(.02, .09), m.r.u(-.01, .02), m.r.u(.012, .026), M.soft, rgb('#c8ecf0'), { n: 6 });
}
/** 頭上を斜めに横切る枝。先端が細く、途中で分かれる */
export function bough(m, a, b, cols) { const { r } = m, y = r.u(-.35, .35), k = r.u(-.5, .5), z = r.u(2.0, 2.5), P = [[-.62, y - k * .6, z - .2], [-.25, y - k * .25 + r.u(-.06, .06), z + .06], [.15, y + k * .15 + r.u(-.06, .06), z + .12], [.6, y + k * .6, z + r.u(.1, .5)]]; limb(m, P, a, b * .5, cols); for (const i of [1, 2]) limb(m, [P[i], [P[i][0] + r.u(.1, .2), P[i][1] + r.u(-.3, .3), P[i][2] + r.u(-.2, .25)], [P[i][0] + r.u(.25, .4), P[i][1] + r.u(-.45, .45), P[i][2] + r.u(-.2, .4)]], b * .8, b * .2, cols, { n: 5 }); }
