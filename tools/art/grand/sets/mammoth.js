// 氷の巨獣（画面の左を向く）と、地面から育つ氷塊
import { V, clamp, smin, smax, ball, egg, rod, part, put, turned, under, elbow, lock, crystal, chance, grain, facing, D } from '../shape.js';
import { GLACIER } from '../mats.js';

/** 巨獣。前方は -x。pose は { at: 体の位置, pitch: 体の起き上がり, head: [上下, 左右], trunk: 鼻の曲がり, feet: [前の手前, 前の奥, 後の手前, 後の奥], open } */
function beast(list, { at = [0, 62, 0], pitch = 0, head = [0, 0], trunk = [[-10, -14], [-13, -30], [-8, -44], [-16, -52]], feet, open = .2, wave = 0, yaw = 24 }) {
  const W = turned(yaw, 0, 0), B = under(W, turned(0, 0, -pitch)), o = { at, R: B }, P = (p) => put(at, B, p), G = (p) => put([0, 0, 0], W, p);
  // 胴。肩が高く、背から腰へ下がる
  part(list, 10, [2, 4, 0], 58, (x, y, z) => { let d = egg(x + 14, y - 5, z, 27, 30, 21); d = smin(d, egg(x - 20, y + 2, z, 30, 24, 19), 9); return smin(d, egg(x + 18, y - 26, z, 15, 12, 11), 7) + Math.sin(x * .9 + Math.sin(y * .5) * 2) * .35; }, (x, y, z) => (grain(x * .22, y * .12, z * .22) > .42 ? 'fur2' : 'fur'), o);
  // 長い毛
  for (let i = 0; i < 30; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 14, x = -36 + k * 80, z = s * (16 + 5 * Math.sin(Math.PI * k)), y = -4 - 6 * k, l = 26 + 8 * chance(i); lock(list, 12 + i % 3, [x, y, z], [x + 2 + wave * 3, y - 16, z + s * 4], [x + 5 + wave * 8, y - l, z + s * 1], 6.4, i % 3 ? 'fur' : 'fur2', o, i); }
  // 背に育った氷の柱
  for (const [x, y, z, l, w, a, b] of [[-22, 34, 4, 27, 5, 6, 12], [-32, 28, -4, 19, 4, 26, -14], [-12, 32, -6, 22, 4.4, -12, -18], [-2, 27, 6, 17, 4, -24, 18], [12, 24, -2, 20, 4.4, -20, -8], [22, 21, 5, 13, 3.4, -34, 20], [32, 16, -3, 11, 3, -42, -10]]) part(list, 16, [0, 0, 0], l + 6, crystal(l, w, .5), 'ice', { at: P([x, y, z]), R: under(B, turned(0, b, a)) });
  // 頭
  const hp = P([-40, 14, 0]), H = under(B, turned(head[1], 0, -head[0])), h = { at: hp, R: H }, Q = (p) => put(hp, H, p);
  part(list, 20, [-6, 2, 0], 28, (x, y, z) => { const Z = Math.abs(z); let d = egg(x + 5, y - 6, z, 16, 18, 14); d = smin(d, egg(x + 12, y + 8, z, 11, 12, 10), 5); d = smin(d, egg(x + 3, y - 20, z, 9, 8, 8.4), 4); d = smin(d, egg(x + 14, y + 5, Z - 7, 6, 6, 4), 2); return smax(d, -egg(x + 16.4, y - 4.4, Z - 9.6, 2.6, 2, 2.4), .5); }, (x, y, z) => (y > 14 && grain(x * .3, y * .3, z * .3) > -.2 ? 'fur2' : 'hide'), h);
  for (const s of [1, -1]) {
    part(list, 21, [-15.4, 4.4, s * 9], 3, (x, y, z) => egg(x + 15.2, y - 4.4, z - s * 8.8, 1.8, 1.7, 1.6), 'eye', h); part(list, 22, [6, 5, s * 15], 15, (x, y, z) => egg(x - 6, y - 2, z - s * 15 - (x - 6) * s * .25, 8.4, 11, 2.2), (x, y) => (Math.hypot((x - 6) / 6, (y - 2) / 8) < 1 ? 'hide' : 'fur'), h);
    // 弧を描く牙
    const T = [[-14, -6, s * 7], [-26, -20, s * 13], [-44, -25, s * 17], [-59, -14, s * 13], [-62, 4, s * 5]]; for (let i = 0; i < 4; i++) part(list, 24 + (s > 0 ? 1 : 0), V.mix(T[i], T[i + 1], .5), 14, (x, y, z) => rod(x, y, z, T[i], T[i + 1], [5, 4.6, 3.7, 2.4][i], [4.6, 3.7, 2.4, .2][i]), 'tusk', h);
    for (let i = 0; i < 3; i++) lock(list, 26, [2 + i * 4, -8, s * 8], [3 + i * 4, -20, s * 11], [4 + i * 5 + wave * 5, -33 + i * 3, s * 8], 5, 'fur', h, i + s);
  }
  for (let i = 0; i < 6; i++) lock(list, 27, [-2 + (i % 3) * 3 - 4, 24, (i - 2.5) * 2.4], [-6, 32, (i - 2.5) * 4], [2 + wave * 6 - i % 2 * 5, 34 + i % 3 * 3, (i - 2.5) * 5], 4.4, 'fur2', h, i * 2);
  // 鼻
  { const base = [-18, -3, 0], N = [base]; for (const [a, b] of trunk) N.push([base[0] + a, base[1] + b, 0]); const M = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * (N.length - 1), k = Math.min(N.length - 2, Math.floor(t)), f = t - k, G2 = (j) => N[clamp(j, 0, N.length - 1)], [a, b, c, d] = [G2(k - 1), G2(k), G2(k + 1), G2(k + 2)]; M.push([0, 1, 2].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3))); } for (let i = 0; i < 14; i++) part(list, 28, V.mix(M[i], M[i + 1], .5), 12, (x, y, z) => rod(x, y, z, M[i], M[i + 1], 7.6 - i * .33, 7.3 - i * .33), (x, y, z) => { const v = V.sub(M[i + 1], M[i]), k = V.dot(V.sub([x, y, z], M[i]), v) / V.dot(v, v); return k > .7 ? 'hide2' : 'hide'; }, h); var tip = Q(M[14]); }
  // 口
  part(list, 23, [-11, -13 - open * 4, 0], 12, (x, y, z) => egg(x + 11, y + 12 + open * 4, z, 8, 4.4, 5.4), 'maw', h);
  // 足。前足は肩から、後足は腰から
  const F = feet || [[-22, 0, 14], [-14, 0, -14], [30, 0, 14], [38, 0, -14]]; F.forEach((f, i) => { const front = i < 2, near = i % 2 === 0, J = P([front ? -20 : 27, front ? -10 : -8, near ? 12 : -12]), e = G(f), a = V.add(e, [0, 9, 0]), k = elbow(J, a, 25, 25, G([front ? -1 : 1, 0, .2])), id = 30 + i * 3; part(list, id, V.mix(J, k, .5), 27, (x, y, z) => rod(x, y, z, J, k, 13, 9.4), 'fur', undefined); part(list, id, V.mix(k, a, .5), 27, (x, y, z) => smin(rod(x, y, z, k, a, 9.4, 9), rod(x, y, z, a, V.add(e, [0, 3.4, 0]), 9.6, 10.4), 2), (x, y, z) => (y < e[1] + 8 ? 'hide' : 'fur')); for (let j = 0; j < 4; j++) { const c = V.add(e, G([-7.4 + Math.abs(j - 1.5) * 1.5, 2.8, (j - 1.5) * 4.6])); part(list, id + 1, c, 4, (x, y, z) => ball(x - c[0], y - c[1], z - c[2], 2.7), 'tusk'); } for (let j = 0; j < 6; j++) { const b = j / 6 * 6.28, c = V.add(k, [Math.cos(b) * 8, -1, Math.sin(b) * 8]); lock(list, id + 2, c, V.add(c, [Math.cos(b) * 3, -9, Math.sin(b) * 3]), V.add(c, [Math.cos(b) * 2 + wave * 3, -19, Math.sin(b) * 2]), 4.4, j % 2 ? 'fur' : 'fur2', undefined, j); } });
  // 尾
  lock(list, 45, P([48, 8, 0]), P([58, -6, 0]), P([56 + wave * 6, -28, 0]), 4, 'fur2');
  return { tusk: Q([-62, 4, 0]), trunk: tip, eye: Q([-15, 4, 9]), top: P([-16, 60, 0]), feet: F.map(G), box: [-150, -14, 120, 214] };
}
const UP = [[-15, -8], [-27, -3], [-30, 14], [-24, 30]], REACH = [[-14, -8], [-30, -14], [-42, -6], [-50, 6]], f0 = [[-22, 0, 14], [-14, 0, -14], [30, 0, 14], [38, 0, -14]], ft = (...d) => f0.map((f, i) => (d[i] ? V.add(f, d[i]) : f)), b = (p) => (list) => beast(list, p);
const FRAMES = {
  walk0: b({ at: [0, 62, 0], feet: ft([-12, 0, 0], [12, 0, 0], [10, 0, 0], [-10, 0, 0]), wave: .3, head: [4, 0] }), walk1: b({ at: [0, 64, 0], feet: ft([0, 0, 0], [0, 10, 0], [0, 0, 0], [0, 9, 0]), wave: .6, head: [0, 0] }), walk2: b({ at: [0, 62, 0], feet: ft([12, 0, 0], [-12, 0, 0], [-10, 0, 0], [10, 0, 0]), wave: .3, head: [-4, 0] }), walk3: b({ at: [0, 64, 0], feet: ft([0, 10, 0], [0, 0, 0], [0, 9, 0], [0, 0, 0]), wave: 0, head: [0, 0] }),
  roar0: b({ head: [16, 4], trunk: REACH, open: .8, wave: .2, pitch: 3 }), roar1: b({ head: [26, 6], trunk: UP, open: 1.4, wave: .7, pitch: 6 }),
  near0: b({ at: [2, 63, 0], pitch: 7, head: [10, 0], feet: ft([-10, 26, 2]), trunk: REACH, wave: .3 }), near1: b({ at: [-3, 59, 0], pitch: -6, head: [-10, 0], feet: ft([-12, 0, 2]), wave: -.6, open: .8 }), far0: b({ at: [2, 63, 0], pitch: 7, head: [10, 0], feet: ft(null, [-14, 26, 0]), trunk: REACH, wave: -.3 }), far1: b({ at: [-3, 59, 0], pitch: -6, head: [-10, 0], feet: ft(null, [-16, 0, 0]), wave: .6, open: .8 }),
  gore0: b({ at: [6, 58, 0], pitch: -9, head: [-34, 0], trunk: [[-4, -12], [2, -24], [10, -30], [14, -24]], wave: -.3 }), gore1: b({ at: [-8, 60, 0], pitch: -4, head: [-20, 0], trunk: [[-6, -12], [-4, -24], [4, -32], [12, -28]], feet: ft([-14, 0, 0], [-6, 0, 0]), wave: -.7, open: .6 }), gore2: b({ at: [-12, 64, 0], pitch: 9, head: [18, 0], trunk: REACH, feet: ft([-14, 0, 0], [-6, 0, 0]), wave: .8, open: 1 }), gore3: b({ at: [-12, 66, 0], pitch: 15, head: [38, 0], trunk: UP, feet: ft([-14, 3, 0], [-6, 0, 0]), wave: .3, open: 1.3 }),
};
/* 後足で立ち上がり、前足で踏み砕く */
[[14, 6, .3], [30, 16, .8], [44, 24, 1.3], [48, 27, 1.4]].forEach(([p, l, o], i) => { const a = p * D, x = 12 + p * .16; FRAMES[`rear${i}`] = b({ at: [x, 60 + Math.sin(a) * 27, 0], pitch: p, head: [i < 2 ? 0 : 10, 0], trunk: i < 1 ? REACH : UP, open: o, wave: [.3, .7, .3, -.4][i], feet: [[-26 + p * .3, l + p * 1.05, 14], [-20 + p * .3, l * .7 + p * .85, -14], [32, 0, 14], [40, 0, -14]] }); });
FRAMES.down0 = b({ at: [-4, 64, 0], pitch: 16, head: [-6, 0], open: 1, wave: 1, feet: [[-38, 16, 14], [-34, 18, -14], [30, 0, 14], [38, 0, -14]] }); FRAMES.down1 = b({ at: [-8, 56, 0], pitch: -10, head: [-16, 0], open: 1, wave: -.9, feet: [[-38, 0, 14], [-34, 0, -14], [28, 0, 14], [36, 0, -14]], trunk: [[-12, -12], [-22, -22], [-34, -24], [-42, -16]] });

/** 地面から放射状に育つ氷塊。k は育ち具合 */
const berg = (seed, n, k, tall = 70, wide = 34) => (list) => { for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1 + (chance(seed + i) - .5) * .25, front = chance(seed * 3 + i) > .5, l = tall * (1 - Math.abs(u) * .62) * (.72 + chance(seed * 5 + i) * .4), g = clamp(k * 1.5 - Math.abs(u) * .5); if (g <= .02) continue; part(list, 1 + i, [0, 0, 0], l * g + 14, crystal(l * g, 5.4 + l * .085 * (.5 + g * .5), .4), i % 4 === 1 ? 'ice2' : 'ice', { at: [u * wide, -5, front ? 7 : -7], R: turned(chance(seed + i * 9) * 50, front ? 14 : -10, -u * 40) }); } return { top: [0, tall * k, 0], box: [-90, -4, 90, 130] }; };
const B = {}; for (const [q, seed, n, tall, wide] of [['a', 3, 11, 96, 36], ['b', 8, 9, 66, 30], ['c', 14, 7, 44, 24]]) for (let i = 0; i < 4; i++) B[`${q}${i}`] = berg(seed, n, [.3, .6, .88, 1][i], tall, wide);
export default { mammoth: { mats: GLACIER, tilt: 5, zoom: .98, frames: FRAMES }, berg: { mats: GLACIER, tilt: 14, frames: B } };
