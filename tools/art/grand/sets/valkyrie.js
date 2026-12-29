// 戦乙女。翼を広げて空から降り、槍を構えて急降下する。前方は、画面の左（-x）
import { V, clamp, smin, smax, ball, egg, rod, box, part, put, turned, under, elbow, lock, facing, hand, gripped, D } from '../shape.js';
import { VALHALLA } from '../mats.js';

/** 翼。A は付け根、X は翼の伸びる向き、Y は羽の垂れる向き。fold は 0 で開き、1 で畳む */
function wing(list, id, A, X, Y, fold, size = 1) {
  X = V.unit(X); Y = V.unit(V.sub(Y, V.mul(X, V.dot(Y, X)))); const N = V.cross(X, Y), at = (a, b, c = 0) => V.add(V.add(V.add(A, X, a * size), Y, b * size), N, c * size), w = 1 - fold * .55, arch = [at(0, 0), at(15 * w, -12 - fold * 6), at(34 * w, -11 - fold * 12), at(52 * w, -1 - fold * 16)];
  for (let i = 0; i < 3; i++) part(list, id, V.mix(arch[i], arch[i + 1], .5), 15 * size, (x, y, z) => rod(x, y, z, arch[i], arch[i + 1], [4.2, 3.8, 3][i] * size, [3.8, 3, 1.4][i] * size), 'plume');
  const spot = (k) => { const t = k * 3, i = Math.min(2, Math.floor(t)); return V.mix(arch[i], arch[i + 1], t - i); };
  // 羽を3段に重ねる
  for (const [row, n, l0, l1, wide, back] of [[0, 11, 26, 44, 4.8, 0], [1, 9, 18, 27, 4.2, 3.4], [2, 7, 10, 15, 3.8, 6]]) for (let i = 0; i < n; i++) {
    const k = (i + .6) / n, b = spot(Math.min(1, k * .98 + .02)), a = (-8 + k * 74 * (1 - fold * .5)) * D, d = V.unit(V.add(V.mul(Y, Math.cos(a)), X, Math.sin(a))), l = (l0 + (l1 - l0) * Math.sin(k * 2.1)) * size, e = V.add(V.add(b, d, l), N, (back + i * .5) * size), s = V.cross(d, N), q = V.add(b, N, (back + i * .5) * size);
    part(list, id + 1 + row, V.mix(q, e, .5), l * .5 + 5, (x, y, z) => { const p = V.sub([x, y, z], q), v = V.sub(e, q), m = clamp(V.dot(p, v) / V.dot(v, v)), g = V.sub(p, V.mul(v, m)), h = wide * size * (m < .7 ? .75 + m * .36 : (1 - (m - .7) * 2.6)); return (Math.hypot(V.dot(g, s), V.dot(g, d), V.dot(g, N) * 1.9) - Math.max(.2, h)) * .42; }, row === 0 ? (i % 2 ? 'plume' : 'plume2') : row === 1 ? 'plume' : i % 2 ? 'plume' : 'gilt');
  }
}
/** 体。pose は { at, B（胴の向き）, wings: [上げ, 畳み], spear: { at, d }, legs: [右, 左]（足先。胴の座標）, arm（左手の先）, head, wave } */
function maiden(list, { at = [0, 62, 0], yaw = -36, pitch = 0, roll = 0, flap = 0, fold = 0, spear, legs = [[-3, -47, 4], [4, -42, -10]], left = null, head = [0, 0], wave = 0 }) {
  const W = turned(yaw, 0, 0), B = under(turned(0, 0, roll), under(W, turned(0, pitch, 0))), o = { at, R: B }, P = (p) => put(at, B, p), H = under(B, turned(head[0], head[1], 0));
  // 胴。胸当てと、くびれた腰
  part(list, 10, [0, 6, 0], 26, (x, y, z) => { const X = Math.abs(x); let d = egg(x, y - 11, z, 8.8, 9.4, 6.6); d = smin(d, egg(x, y - 1, z, 5.8, 9, 5), 3); d = smin(d, egg(x, y + 7, z, 8.4, 6.6, 6.6), 3); return smin(d, egg(X - 3.9, y - 11.6, z - 4.8, 3.9, 3.9, 3.4), 1); }, (x, y, z) => (y > 4.6 ? (Math.abs(y - 5.6) < 1 || Math.abs(Math.hypot(Math.abs(x) - 4, y - 11.6) - 3.6) < .5 && z > 3 ? 'gold' : 'mail') : y > -3 ? 'cloth' : 'mail'), o);
  part(list, 11, [0, 21, 0], 7, (x, y, z) => rod(x, y, z, [0, 17, 0], [0, 25, .6], 2.7, 2.4), 'skin', o);
  // 頭。羽飾りの兜と、流れる金の髪
  const h = { at: P([0, 23, .6]), R: H }; part(list, 14, [0, 7, 0], 11, (x, y, z) => { let d = egg(x, y - 8, z, 5.8, 6.8, 6.2); d = smin(d, egg(x, y - 3.6, z - 1.8, 3.8, 3.2, 3.8), 2); return smin(d, egg(x, y - 6, z - 6, .8, 1.4, 1), .6); }, 'skin', h); for (const s of [1, -1]) part(list, 15, [s * 2.5, 7.6, 5.4], 1.8, (x, y, z) => egg(x - s * 2.5, y - 7.6, z - 5, 1.35, 1.1, 1), 'eye', h);
  part(list, 16, [0, 10, 0], 12, (x, y, z) => Math.max(Math.abs(egg(x, y - 8.6, z - .4, 7, 7.4, 7.2)) - .7, 8.8 - y - Math.abs(x) * .3 + (z > 0 ? 0 : 5), -9) * .8, (x, y, z) => (z > 0 && y < 10.6 + Math.abs(x) * -.3 || Math.abs(x) < .8 ? 'gold' : 'mail'), h); part(list, 17, [0, 12, 7], 4, (x, y, z) => egg(x, y - 11.6, z - 7.2, 1.3, 2, 1), 'gem', h);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) lock(list, 18, [s * 6.4, 9 + i * .8, -.6], [s * (9 + i), 13 + i * 3, -4], [s * (9.6 + i * .6), 18 + i * 4.6, -9 - i], 2.1 - i * .1, i % 2 ? 'gilt' : 'plume', h, s);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.7; lock(list, 20 + i % 2, [x, 8, -5], [x * 1.7 + wave * 3, 0, -13], [x * 2 + wave * 8, -13 - (i % 3) * 5, -21 - (i % 2) * 5], 3.3, i % 2 ? 'hair' : 'hair2', h, i + wave * 3); } for (const s of [1, -1]) lock(list, 20, [s * 4.6, 9, 4], [s * 6.6, 3, 4], [s * 6 + wave * 2, -7, 2], 1.7, 'hair', h, s);
  // 腰の鎧と、長い裾
  for (let i = 0; i < 7; i++) { const a = (-105 + i * 35) * D, x = Math.sin(a), z = Math.cos(a); const q = [x * 7, -5, z * 5.6], e = [x * 12, -17, z * 10]; part(list, 24 + i % 2, V.mix(q, e, .5), 11, (X, Y, Z) => { const p = V.sub([X, Y, Z], q), v = V.sub(e, q), m = clamp(V.dot(p, v) / V.dot(v, v)), g = V.sub(p, V.mul(v, m)), n = [x, .35, z], t = [z, 0, -x]; return (Math.hypot(V.dot(g, t), V.dot(g, n) * 2.6, g[1] * .7) - (m < .6 ? 4 : 4 * (1 - m) * 2.4 + .3)) * .6; }, (X, Y) => (Y > -7 ? 'gold' : 'mail'), o); }
  for (let i = 0; i < 11; i++) { const a = (-150 + i * 30) * D, x = Math.sin(a), z = Math.cos(a), l = z < -.1 ? 46 : 27; lock(list, 27 + i % 2, [x * 6, -7, z * 4.6], [x * 14 + wave * 3, -7 - l * .5, z * 10 - 4], [x * 14 + wave * 9, -7 - l, z * 11 - (z < -.1 ? 17 : 6)], 5.4, i % 2 ? 'cloth' : 'cloth2', o, i + wave * 2); }
  // 足。金の具足
  legs.forEach((f, i) => { const s = i ? 1 : -1, J = P([s * 4.4, -9, 0]), F = P(f), k = elbow(J, F, 20, 20, B[2]); part(list, 30 + i * 3, V.mix(J, k, .5), 15, (x, y, z) => rod(x, y, z, J, k, 5.4, 3.5), (x, y, z) => (V.len(V.sub([x, y, z], J)) > 9 ? 'skin' : 'cloth')); part(list, 31 + i * 3, V.mix(k, F, .5), 15, (x, y, z) => smin(rod(x, y, z, k, F, 4.2, 2.4), ball(x - k[0], y - k[1], z - k[2], 4.2), 1), (x, y, z) => (V.len(V.sub([x, y, z], k)) < 4.6 ? 'gold' : 'mail')); const T = V.add(V.add(F, B[1], -6), B[2], 3); part(list, 32 + i * 3, V.mix(F, T, .5), 7, (x, y, z) => rod(x, y, z, F, T, 2.4, 1.1), 'gold'); });
  // 翼
  for (const s of [1, -1]) { const A = P([s * 3, 14, -5]), up = flap * D, X = V.add(V.add(V.mul(B[0], s * Math.cos(up)), B[1], Math.sin(up)), B[2], -.42 - fold * 1.3), Y = V.add(V.add(V.mul(B[1], -Math.cos(up)), B[0], s * Math.sin(up)), B[2], -.35); wing(list, s > 0 ? 60 : 66, A, X, Y, fold, 1.06); }
  // 槍と腕
  const d = V.unit(put([0, 0, 0], B, spear.d)), m = P(spear.at), R = facing(d, [.1, .2, 1]), L = 58, w = { at: m, R };
  part(list, 80, [0, 0, 0], L + 4, (x, y, z) => Math.min(rod(x, y, z, [0, -L * .8, 0], [0, L * .8, 0], 1.25), rod(x, y, z, [0, -L * .8, 0], [0, -L * .92, 0], 2.2, .1)), (x, y) => (Math.abs(y) < 8 ? 'cloth2' : 'gold'), w);
  part(list, 81, [0, L * .8 + 17, 0], 23, (x, y, z) => { const X = Math.abs(x), y0 = y - L * .8, h2 = y0 < 6 ? 2 + y0 * .75 : 6.6 * (1 - (y0 - 6) / 30); return Math.min(Math.max(X + Math.abs(z) * 1.3 - h2, -y0, y0 - 36), rod(X, y, z, [1, L * .8 + 2, 0], [9, L * .8 + 11, 0], 1.6, .2)) * .55; }, (x, y) => (Math.abs(x) < 1 && y < L * .8 + 14 ? 'gold' : 'edge'), w); part(list, 82, [0, L * .8, 2], 4, (x, y, z) => ball(x, y - L * .8, z - 1.6, 2.6), 'gem', w);
  for (const [s, on, hint] of [[-1, spear.right ?? 4, spear.hint || [-1, -.4, -.6]], [1, left ? null : spear.left ?? -16, [1, -.5, -.6]]]) { const sh = P([s * 9.6, 17, 0]), g = on === null ? { at: P(left.at), R: facing(put([0, 0, 0], B, left.d), put([0, 0, 0], B, left.n || [0, -1, 0])), s: .5 } : gripped(V.add(m, d, on), V.mul(d, spear.flip || 1), sh, s, .54), e = elbow(sh, g.at, 15, 14, put([0, 0, 0], B, hint)); part(list, 40 + (s > 0 ? 4 : 0), sh, 8, (x, y, z) => Math.max(ball(x - sh[0], y - sh[1], z - sh[2], 5.6), -((y - sh[1]) * B[1][1] + (x - sh[0]) * B[1][0] + (z - sh[2]) * B[1][2]) - 2), 'gold'); part(list, 41 + (s > 0 ? 4 : 0), V.mix(sh, e, .5), 12, (x, y, z) => rod(x, y, z, sh, e, 3.2, 2.5), 'skin'); part(list, 42 + (s > 0 ? 4 : 0), V.mix(e, g.at, .5), 12, (x, y, z) => rod(x, y, z, e, g.at, 3.3, 2.1), (x, y, z) => (V.len(V.sub([x, y, z], e)) < 4 ? 'gold' : 'mail')); hand(list, 90 + (s > 0 ? 12 : 0), g, { curl: on === null ? .12 : .92, side: s, mat: on === null ? 'skin' : 'mail', thumb: on === null ? .1 : .9 }); }
  return { tip: put(m, R, [0, L * .8 + 35, 0]), mid: put(m, R, [0, L * .8, 0]), heart: P([0, 10, 0]), palm: left ? P(left.at) : P([0, 0, 0]), box: [-130, -30, 130, 170] };
}
const F = {}, f = (o) => (l) => maiden(l, o);
/* 羽ばたきながら浮かぶ。槍を立てて持つ */
for (let i = 0; i < 6; i++) { const w = i / 6 * Math.PI * 2; F[`hover${i}`] = f({ at: [0, 66 + 3 * Math.sin(w + 1), 0], flap: 18 + 34 * Math.sin(w), fold: .12 + .12 * Math.cos(w), pitch: 4, wave: Math.sin(w), spear: { at: [-13, 6, 10], d: [-.16, 1, .16], left: 0 }, left: { at: [18, 4, 8], d: [.6, -.5, .6] } }); }
/* 槍を天へ掲げる */
F.raise0 = f({ flap: 42, pitch: -4, wave: .4, spear: { at: [-12, 18, 10], d: [-.1, 1, .2] }, left: { at: [20, 8, 4], d: [.8, -.2, .5] }, head: [0, -8] }); F.raise1 = f({ at: [0, 70, 0], flap: 58, pitch: -8, wave: .9, spear: { at: [-10, 34, 8], d: [0, 1, .12] }, left: { at: [23, 14, 2], d: [1, .2, .3] }, head: [0, -20] });
/* 体を引き、翼を絞って突撃する */
const thrust = (k, o) => f({ yaw: -72, legs: [[-3, -44, -8], [4, -38, -20]], ...o, spear: { hint: [-1, -.2, -.8], ...k } });
F.dive0 = thrust({ at: [-9, 16, -8], d: [.05, -.12, 1], right: 0, left: 16 }, { pitch: 18, flap: 60, fold: .1, wave: .3, head: [0, -8] }); F.dive1 = thrust({ at: [-7, 14, 4], d: [.05, -.1, 1], right: -6, left: 12 }, { at: [0, 60, 0], pitch: 42, flap: 36, fold: .5, wave: -.4, head: [0, -26] }); F.dive2 = thrust({ at: [-4, 14, 16], d: [0, .02, 1], right: -12, left: 6 }, { at: [0, 54, 0], pitch: 56, flap: 18, fold: .85, wave: -.8, head: [0, -36] }); F.dive3 = thrust({ at: [-4, 14, 20], d: [0, .04, 1], right: -14, left: 4 }, { at: [0, 52, 0], pitch: 60, flap: 26, fold: .95, wave: -1, head: [0, -38] });
/* 突き抜けた後に、翼を開いて舞い上がる */
F.rise0 = thrust({ at: [-10, 10, 14], d: [-.1, .3, 1], right: -8, left: 8 }, { at: [0, 60, 0], pitch: 10, flap: 6, fold: 0, wave: -.4 }); F.rise1 = f({ at: [0, 66, 0], pitch: -12, flap: -18, fold: 0, wave: .6, spear: { at: [-14, 10, 12], d: [-.3, .8, .7] }, left: { at: [20, 10, 6], d: [.8, .2, .5] }, head: [0, -6] });
export default { valkyrie: { mats: VALHALLA, tilt: 4, zoom: .86, light: [-.45, .66, .6], frames: F } };
