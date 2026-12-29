// 竜王。翼を打って夜空を横切り、舞い降りて咆哮する。頭は左（敵の側）を向く。原点は、足元の中央
import { V, clamp, rod, part, lock, D, TAU } from '../shape.js';
import { trail, wyrm } from '../wyrm.js';
import { KING } from '../mats.js';

/** 三角形の膜までの距離 */
function sheet(p, a, b, c) {
  const ab = V.sub(b, a), bc = V.sub(c, b), ca = V.sub(a, c), n = V.cross(ab, V.sub(c, a)), pa = V.sub(p, a), pb = V.sub(p, b), pc = V.sub(p, c), in3 = (e, q) => V.dot(V.cross(e, n), q);
  if (in3(ab, pa) <= 0 && in3(bc, pb) <= 0 && in3(ca, pc) <= 0) return Math.abs(V.dot(n, pa)) / V.len(n); const seg = (q, e) => V.len(V.sub(q, V.mul(e, clamp(V.dot(q, e) / V.dot(e, e))))); return Math.min(seg(pa, ab), seg(pb, bc), seg(pc, ca));
}
/** 皮膜の翼。S は付け根、q は左右、up は羽ばたきの角度（度）、fold は畳む割合 */
function wing(list, id, S, q, up, { fold = 0, sweep = 0, L = 1.12, yaw = 22 } = {}) {
  const a = up * D, b = (up * .62 - 14 - fold * 40) * D, Y = yaw * D, dir = (an, l, fwd) => [fwd + q * Math.cos(an) * Math.sin(Y) * l, Math.sin(an) * l, q * Math.cos(an) * Math.cos(Y) * l], E = V.add(S, dir(a + .5, 30 * L, 8 + sweep * .3)), W = V.add(E, dir(a + .1, 40 * L * (1 - fold * .5), -20 + sweep)), tips = [0, 1, 2, 3].map((i) => V.add(W, [[-26, 34, 62, 78][i] + sweep * .6, 0, 0], 1)).map((p, i) => V.add(p, dir(b - [.1, .34, .62, 1.0][i], [86, 78, 58, 30][i] * L * (1 - fold * .55), 0))), root = V.add(S, [58, -8 - Math.sin(a) * 6, q * 3]), T = [...tips, root];
  const bone = (m, n, r0, r1, k) => part(list, id, V.mix(m, n, .5), V.len(V.sub(m, n)) / 2 + 6, (x, y, z) => rod(x, y, z, m, n, r0, r1) * .9, k); bone(S, E, 6.4, 4.4, 'scale'); bone(E, W, 4.4, 3.2, 'scale'); part(list, id + 1, W, 16, (x, y, z) => rod(x, y, z, W, V.add(W, [-9, 11, q * 2]), 2.4, .2), 'horn'); tips.forEach((t) => bone(W, t, 2.6, .8, 'scale2'));
  for (let i = 0; i < 4; i++) { const m = V.mix(V.mix(T[i], T[i + 1], .5), W, i === 3 ? .16 : .26), mm = [m[0], m[1] - 3, m[2]]; for (const [A, B] of [[T[i], mm], [mm, T[i + 1]]]) { const c = V.mul(V.add(V.add(W, A), B), 1 / 3), r = Math.max(...[W, A, B].map((p) => V.len(V.sub(p, c)))) + 4; part(list, id + 2 + i, c, r, (x, y, z) => (sheet([x, y, z], W, A, B) - 1.5) * .8, (x, y, z) => { const d = V.len(V.sub([x, y, z], W)) / 90; return (d * 3 + i * .5) % 1 < .5 ? 'web' : 'web2'; }); } }
  { const c = V.mul(V.add(V.add(W, S), root), 1 / 3), r = Math.max(...[W, S, root].map((p) => V.len(V.sub(p, c)))) + 4; part(list, id + 7, c, r, (x, y, z) => (Math.min(sheet([x, y, z], W, E, S), sheet([x, y, z], W, S, root)) - 1.5) * .8, 'web2'); }
}
const grow = (k) => (k < .3 ? .56 + .1 * Math.sin(k / .3 * Math.PI) + Math.max(0, k - .2) * 6 : k < .5 ? 1.16 + .34 * Math.sin((k - .3) / .2 * Math.PI) : Math.max(.1, 1.16 * (1 - (k - .5) / .5) ** 1.25 + .08));
const box = [-190, -20, 200, 236];
const fly = (t, up, { open = .2, sweep = 0, fold = 0 } = {}) => (list) => {
  const w = Math.sin(t * TAU), dy = -w * 5, way = trail([[190, 74 + w * 12, 4], [140, 60 - w * 6, -4], [90, 66 + w * 2 + dy, 2], [36, 82 + dy, 0], [-6, 88 + dy, 0], [-40, 104 + dy, 4], [-68, 122 + dy, 10], [-100, 116 + dy, 18], [-130, 100, 22]]), e = wyrm(list, way, way.len - 34, { len: 262, r: 14, grow, open, wave: t, legs: [.36, .52] }), S = [2, 100 + dy, 0]; wing(list, 100, [S[0], S[1], -8], -1, up + 4, { sweep, fold }); wing(list, 120, [S[0], S[1], 8], 1, up - 6, { sweep, fold }); return { ...e, box };
};
/* 降り立つ姿勢。体を起こし、翼を大きく広げて咆哮する */
const stand = (t, up, open, o = {}) => (list) => { const w = Math.sin(t * TAU), way = trail([[150, 12, 26], [104, 4, 20], [60, 12, 4], [30, 40, -4], [14, 78, 0], [-2, 112, 6], [-26, 136 + w * 2, 14], [-58, 134 + w * 3, 24], [-90, 116, 30]]), e = wyrm(list, way, way.len - 34, { len: 246, r: 15, grow, open, wave: t, legs: [.36, .52] }); wing(list, 100, [22, 84, -8], -1, up + 8, { L: 1.3, yaw: 56, ...o }); wing(list, 120, [22, 84, 10], 1, up, { L: 1.3, yaw: 56, ...o }); return { ...e, box }; };
const F = {}; [58, 34, 2, -26, -40, -22, 10, 42].forEach((up, i) => { F[`fly${i}`] = fly(i / 8, up, { fold: i > 4 ? .45 : 0, open: .15 }); });
F.land0 = stand(0, 64, .3); F.land1 = stand(.2, 14, .5); F.land2 = stand(.3, 34, .3, { fold: .25 }); F.roar0 = stand(.5, 46, 1.2); F.roar1 = stand(.7, 50, 1.5);
export default { bahamut: { mats: KING, zoom: .8, tilt: 6, light: [-.5, .7, .5], frames: F } };
