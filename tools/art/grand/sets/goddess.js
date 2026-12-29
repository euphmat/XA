// 創世の女神。両手に光の種を抱き、息吹を吹きかけて大地に花を咲かせる。腰から上を大きく見せる。前方は、画面の左（-x）
import { V, clamp, smin, ball, egg, rod, part, put, turned, under, elbow, lock, facing, hand, D } from '../shape.js';
import { DAWN } from '../mats.js';

/** 波打つ髪の束。点をなめらかに結び、先へ向けて細くする */
function tress(list, id, Q, w, mat, o) { const n = 12, at = (t) => { const k = clamp(t) * (Q.length - 1), i = Math.min(Q.length - 2, Math.floor(k)), f = k - i, a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], d = Q[Math.min(Q.length - 1, i + 2)]; return [0, 1, 2].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3)); }, P = Array.from({ length: n + 1 }, (_, i) => at(i / n)), W = (t) => w * (t < .55 ? .72 + t * .5 : (1 - ((t - .55) / .45) ** 1.7)) + .15; for (let i = 0; i < n; i += 3) { const c = V.mix(P[i], P[i + 3], .5), r = V.len(V.sub(P[i + 3], P[i])) * .5 + w * 2 + 1; part(list, id, c, r, (x, y, z) => { let d = 1e3; for (let j = Math.max(0, i - 1); j < Math.min(n, i + 4); j++) d = Math.min(d, rod(x, y, z, P[j], P[j + 1], W(j / n), W((j + 1) / n))); return d; }, mat, o); } }
/** pose は { at, yaw, pitch, roll, head:[左右, 上下, 傾き], arms:[{at,d,n,hint}（右, 左。胴の座標）], wave, wind（髪の流れ）, purse（口をすぼめる）, seed（種の半径） } */
const lady = ({ at = [0, 66, 0], yaw = -38, pitch = 0, roll = 0, head = [0, 0, 0], arms, wave = 0, wind = 0, purse = 0, seed = 0 }) => (list) => {
  const W = turned(yaw, 0, 0), B = under(turned(0, 0, roll), under(W, turned(0, pitch, 0))), o = { at, R: B }, P = (p) => put(at, B, p), H = under(B, turned(head[0], head[1], head[2] || 0)), h = { at: P([0, 24, .8]), R: H, s: 1.18 };
  // 胴。胸元で合わせた衣と、金の帯
  part(list, 10, [0, 6, 0], 27, (x, y, z) => { const X = Math.abs(x); let d = egg(x, y - 11, z, 9, 9.6, 6.4); d = smin(d, egg(x, y - 1, z, 5.6, 10, 4.8), 3.4); d = smin(d, egg(x, y + 9, z, 9, 7, 7), 3.4); d = smin(d, rod(X, y, z, [3, 18, 0], [9.4, 17, 0], 3.4, 3.2), 2); return smin(d, egg(X - 3.9, y - 10.6, z - 4.6, 4, 4.2, 3.6), 1.2); }, (x, y, z) => { const v = 14.6 + Math.abs(x) * .62; if (z > -2 && y > v) return y < v + 1.1 ? 'gold' : 'skin'; if (y > 19 && Math.abs(x) < 7) return 'skin'; return Math.abs(y - 3.4) < 1.5 ? 'gold' : Math.sin(x * 1.5 + y * .25) > .72 ? 'robe2' : 'robe'; }, o);
  part(list, 11, [0, 21, 0], 8, (x, y, z) => rod(x, y, z, [0, 17, 0], [0, 26, .8], 2.7, 2.3), 'skin', o); part(list, 12, [0, 12.4, 8], 5, (x, y, z) => egg(x, y - 13.2, z - 7.6, 1.7, 2.2, 1.2), 'seed', o);
  // 頭。伏せた目と、花と若葉の冠
  part(list, 14, [0, 7, 0], 11, (x, y, z) => { let d = egg(x, y - 8, z, 5.7, 6.7, 6.1); d = smin(d, egg(x, y - 3.4, z - 1.7, 3.5, 3.2, 3.7), 2); return smin(d, egg(x, y - 5.8, z - 6, .7, 1.4, 1), .6); }, 'skin', h);
  for (const s of [1, -1]) { part(list, 15, [s * 2.5, 6.8, 5], 3, (x, y, z) => Math.min(rod(x, y, z, [s * 1.2, 7, 5.9], [s * 2.6, 6.5, 5.6], .42, .5), rod(x, y, z, [s * 2.6, 6.5, 5.6], [s * 4.1, 7.3, 4.6], .5, .34)), 'lash', h); part(list, 15, [s * 2.6, 9.6, 5], 3, (x, y, z) => rod(x, y, z, [s * 1.3, 9.5, 5.9], [s * 4, 9.8, 4.7], .3, .2), 'hair2', h); }
  part(list, 16, [0, 2.8, 5.4], 2.6, (x, y, z) => egg(x, y - 2.7, z - 5.4 - purse * .5, 1.35 - purse * .55, .62 + purse * .3, .7), 'lip', h);
  part(list, 17, [0, 9, -1], 12, (x, y, z) => Math.max(egg(x, y - 8.8, z + .7, 6.7, 7.3, 7), z > 0 ? 9.4 - y + Math.abs(x) * -.42 + z * .16 : y < 2 ? 2 - y : -9) * .8, (x) => (Math.sin(x * 2.2) > .5 ? 'hair2' : 'hair'), h);
  // 長い髪。背へ流れて大きく波打つ
  for (let i = 0; i < 17; i++) {
    const u = (i - 8) / 8, k = (i * 5) % 7, l = 52 + k * 4.6, a = wave + i * .9, z0 = -6.4 + Math.abs(u) * 3.4, sway = (q) => Math.sin(q * 5.2 - a) * 4.2 * q;
    tress(list, 20 + i % 2, [[u * 5.4, 10.6, z0 + 1.6], [u * 8.4, 3, z0 - 3 - wind * 3], [u * 11 + sway(.35), -.2 * l, z0 - 9 - wind * 11], [u * 13 + sway(.6) + wave * 2, -.46 * l + wind * 4, z0 - 13 - wind * 21 - k * .8], [u * 16 + sway(.85) + wave * 4, -.72 * l + wind * 11, z0 - 16 - wind * 32 - k * 1.8], [u * 20 + sway(1) + wave * 7, -.92 * l + wind * 21, z0 - 24 - wind * 43 - k * 3]], 3.5, i % 2 ? 'hair' : 'hair2', h);
  }
  for (const s of [1, -1]) { lock(list, 22, [s * 4.8, 10, 3.4], [s * 7.6 + wave, 2, 4 - wind * 4], [s * 7 + wave * 3, -15, 3 - wind * 14], 2.1, 'hair', h, s); lock(list, 22, [s * 2, 14, 4.4], [s * 6.6, 12.6, 5], [s * 6.4, 7, 3.4], 1.7, 'hair', h, s); }
  for (let i = 0; i < 15; i++) { const a = (-154 + i * 22) * D, x = Math.sin(a), z = Math.cos(a), c = [x * 7.2, 12.4 - z * .9, z * 7.4 - .7], u = [x * .8 + (i % 2 ? .3 : -.3), 1, z * .8], e = V.add(c, V.unit(u), 5.6 - (i % 2) * 1.2); part(list, 24, V.mix(c, e, .5), 5, (X, Y, Z) => { const p = V.sub([X, Y, Z], c), v = V.sub(e, c), m = clamp(V.dot(p, v) / V.dot(v, v)), g = V.sub(p, V.mul(v, m)); return (Math.hypot(V.dot(g, [z, 0, -x]), V.dot(g, [x, 0, z]) * 2, g[1] * .5) - 1.7 * Math.sin(Math.PI * (m * .86 + .1))) * .5; }, 'leaf', h); if (i % 3 === 1) part(list, 25, c, 4, (X, Y, Z) => { const q = [X - c[0] * 1.07, Y - c[1], Z - c[2] * 1.07], t = q[0] * z - q[2] * x, r = Math.hypot(t, q[1]), b = Math.atan2(q[1], t); return Math.max(r - 1.9 - .8 * Math.abs(Math.cos(b * 2.5)), Math.abs(q[0] * x + q[2] * z) - .9) * .6; }, (X, Y, Z) => (Math.hypot((X - c[0] * 1.07) * z - (Z - c[2] * 1.07) * x, Y - c[1]) < .9 ? 'seed' : 'bloom'), h); }
  // 裾へ広がる衣
  part(list, 28, [0, -34, 0], 46, (x, y, z) => { const k = clamp((-6 - y) / 56), a = Math.atan2(x, z), r = 8.4 + 22 * k ** 1.25 + Math.sin(a * 9 + y * .05 + wave) * (.8 + 3.4 * k); return Math.max(Math.hypot(x, z * 1.12) - r, y + 5, -64 - y) * .62; }, (x, y, z) => { const a = Math.atan2(x, z); return Math.sin(a * 9 + y * .05 + wave) < -.45 ? 'robe2' : 'robe'; }, o);
  for (let i = 0; i < 9; i++) { const a = (-150 + i * 34) * D, x = Math.sin(a), z = Math.cos(a); lock(list, 30 + i % 2, [x * 7.6, -4, z * 6.4], [x * 19 + wave * 2, -28, z * 16 - 4], [x * 31 + wave * 7, -58, z * 25 - 10], 6.4, i % 3 ? 'robe' : 'robe2', o, i + wave * 2); }
  // 腕と、羽衣のように垂れる袖
  arms.forEach((g0, i) => {
    const s = i ? 1 : -1, sh = P([s * 9.8, 16.6, 0]), g = { at: P(g0.at), R: facing(put([0, 0, 0], B, g0.d), put([0, 0, 0], B, g0.n)), s: .56 }, e = elbow(sh, g.at, 16, 15, put([0, 0, 0], B, g0.hint || [s, -.9, -.3])), n = 40 + i * 12;
    part(list, n, V.mix(sh, e, .5), 13, (x, y, z) => rod(x, y, z, sh, e, 3.7, 3), (x, y, z) => (V.len(V.sub([x, y, z], sh)) < 7 ? 'robe' : 'skin')); part(list, n + 1, V.mix(e, g.at, .5), 13, (x, y, z) => rod(x, y, z, e, g.at, 2.7, 1.8), (x, y, z) => { const k = V.len(V.sub([x, y, z], g.at)); return k > 2.4 && k < 5 ? 'gold' : 'skin'; });
    for (let j = 0; j < 4; j++) { const q = V.mix(V.mix(sh, e, .55), V.mix(e, g.at, .55), j / 3); lock(list, n + 2 + j % 2, q, V.add(q, [3 + wave * 3 + wind * 6, -13, -3]), V.add(q, [7 + wave * 9 + wind * 17 + j * 2, -29 + wind * 9 - j * 3, -5]), 4.2, j % 2 ? 'robe' : 'robe2', { at: [0, 0, 0], R: turned(0, 0, 0) }, j + wave * 2); }
    hand(list, n + 5, g, { curl: g0.curl ?? .16, spread: .12, side: s, mat: 'skin', thumb: .15 });
  });
  const palm = P(V.add(V.mix(arms[0].at, arms[1].at, .5), [0, 6.4, 3.4])); if (seed > 0) part(list, 80, palm, seed + 3, (x, y, z) => ball(x - palm[0], y - palm[1], z - palm[2], seed), 'seed');
  return { palm, lips: put(h.at, H, V.mul([0, 2.7, 6.6], 1.18)), brow: put(h.at, H, V.mul([0, 12, 0], 1.18)), heart: P([0, 10, 0]), box: [-150, -6, 170, 196] };
};
const F = {}, cup = (y, z, gap = 3.6) => [-1, 1].map((s) => ({ at: [s * gap, y, z], d: [-s * .42, .16, .9], n: [-s * .5, .84, -.1], curl: .3, hint: [s, -.8, -.2] }));
for (let i = 0; i < 4; i++) { const w = i / 4 * Math.PI * 2; F[`cradle${i}`] = lady({ at: [0, 66 + 1.4 * Math.sin(w), 0], head: [0, 16 + 2 * Math.sin(w), 0], wave: Math.sin(w), wind: .1 + .1 * Math.cos(w), arms: cup(8 + Math.sin(w), 15), seed: 3.4 }); }
F.lift0 = lady({ pitch: -5, head: [0, 2, 0], wave: .5, wind: .25, arms: cup(17, 17), seed: 4 }); F.lift1 = lady({ pitch: -8, head: [0, -7, 0], wave: .9, wind: .35, arms: cup(23, 18), seed: 4.6 });
F.breathe0 = lady({ pitch: 9, head: [0, 7, 0], wave: -.4, wind: .3, purse: 1, arms: cup(17, 21), seed: 4.6 }); F.breathe1 = lady({ pitch: 15, head: [0, 4, 0], wave: .3, wind: .52, purse: 1, arms: cup(16, 23, 5) }); F.breathe2 = lady({ pitch: 13, head: [0, 5, 0], wave: -.7, wind: .64, purse: 1, arms: cup(15, 22, 6.6) });
const wide = (w, k) => lady({ pitch: -4, head: [-6, -4, 0], wave: w, wind: .3, arms: [-1, 1].map((s) => ({ at: [s * (18 + 7 * k), 9 + 9 * k, 13 - 4 * k], d: [s * .7, .35 + .3 * k, .6], n: [-s * .1, .7, .6], curl: .1, hint: [s * .5, -1, -.3] })) });
F.open0 = wide(-.4, .3); F.open1 = wide(.3, .85); F.open2 = wide(.8, 1);
export default { goddess: { mats: DAWN, tilt: 3, zoom: 1.5, light: [-.5, .62, .62], frames: F } };
