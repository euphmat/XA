// 阿修羅。三つの顔と六本の腕を持ち、六振りの刀で斬り刻む。使い手の背後に立ち、画面の左を向く
import { V, clamp, smin, smax, ball, egg, rod, part, put, turned, under, facing, giant, visage, lock, gripped, D, TAU } from '../shape.js';
import { SHURA } from '../mats.js';

const K = 1.12, LEN = 62;
/** 反りのある刀。原点は柄の握りで、+y が切っ先 */
function katana(list, id, at, dir, side) {
  const R = facing(dir, [.15, .1, 1]), o = { at, R }, bend = (y) => side * 9 * clamp((y - 6) / LEN) ** 2, wide = (y) => { const k = clamp((y - 7) / LEN); return k > .82 ? 4.7 * Math.max(.02, (1 - k) / .18) ** .6 : 3 + 1.7 * k; };
  part(list, id, [side * 3, 7 + LEN / 2, 0], LEN / 2 + 8, (x, y, z) => { const X = x - bend(y); return Math.max(Math.abs(X) + Math.abs(z) * 1.5 - wide(y), 6 - y, y - 7 - LEN) * .5; }, (x, y) => ((x - bend(y)) * side < -wide(y) * .42 ? 'edge' : 'blade'), o);
  part(list, id + 1, [0, -2, 0], 12, (x, y, z) => Math.min(rod(x, y, z, [0, -10, 0], [0, 5, 0], 1.7, 1.7), Math.max(Math.hypot(x, z * .9) - 5.2, Math.abs(y - 6) - 1.2), ball(x, y + 10.6, z, 2.3)), (x, y) => (y > 4 || y < -8.4 ? 'gold' : Math.abs((y * .4) % 1) < .3 ? 'sash' : 'iron'), o);
  return put(at, R, [bend(LEN + 6), LEN + 6, 0]);
}
const KIT = {
  mat: 'skin', bulk: .92, fist: K, big: 1.26, reach: [27, 26],
  head(list, id, o, pose) {
    const w = pose.wave || 0; visage(list, id, o, { open: pose.open ?? .5, brow: 1.7, fang: 'fang' });
    for (const s of [1, -1]) visage(list, id + 3, { at: put(o.at, o.R, [s * 8.4, -.6, -3.6], o.s), R: under(o.R, turned(s * 74, 0, 0)), s: o.s * .86 }, { open: .25, brow: 1.5, ears: false }); // 左右の顔
    part(list, id + 6, [0, 6.6, 1.6], 3, (x, y, z) => egg(x, y - 6.2, z - 8.6, .9, 1.9, 1.2), 'eye', o); // 額の目
    part(list, id + 7, [0, 9, -1], 17, (x, y, z) => Math.max(Math.abs(Math.hypot(x * .82, z + 1.4) - 10.4) - 1.1, Math.abs(y - 9.4 - (z > 0 ? Math.max(0, 3 - Math.abs(x)) * .9 : 0)) - 1.5) * .7, 'gold', o); part(list, id + 8, [0, 11.6, 9.4], 4, (x, y, z) => egg(x, y - 11.6, z - 9.2, 1.7, 2.3, 1.4), 'gem', o);
    for (let i = 0; i < 13; i++) { const a = (-150 + i * 25) * D, x = Math.sin(a), z = Math.cos(a), h = 19 + (i % 3) * 6 - Math.abs(x) * 4; lock(list, id + 9 + i % 2, [x * 7.6, 11, z * 6 - 3], [x * (20 + 3 * Math.sin(w + i)) + w * 3, 14 + h * .36, z * 9 - 6], [x * 21 + w * 9 + Math.sin(w * 2 + i) * 4, 13 + h, z * 4 - 13], 4.9, i % 2 ? 'hair' : 'hair2', o, i + w * 2); }
  },
  torso(list, id, { chest, hip }, pose) {
    const w = pose.wave || 0;
    for (let i = 0; i < 11; i++) { const a = (-100 + i * 20) * D, c = [Math.sin(a) * 15, 21 - Math.cos(a) * 8.4, 5.4 + Math.cos(a) * 7]; part(list, id, c, 4, (x, y, z) => ball(x - c[0], y - c[1], z - c[2], i === 5 ? 3.2 : 2.2), i === 5 ? 'gem' : 'gold', chest); } // 首飾り
    { const A = [16, 26, 4], B = [-11, -4, 8], C = [2, 13, 13.4]; part(list, id + 1, [2, 12, 6], 25, (x, y, z) => smin(rod(x, y, z, A, C, 2.6, 2.8), rod(x, y, z, C, B, 2.8, 2.6), 1) * .8, 'sash', chest); } // 条帛
    part(list, id + 2, [0, 1, 0], 18, (x, y, z) => Math.max(Math.abs(Math.hypot(x, z * 1.16) - 13) - 1.8, Math.abs(y - 1) - 3) * .7, (x, y) => (Math.abs(y - 1) > 1.9 ? 'gold' : 'iron'), hip); part(list, id + 3, [0, 1, 11], 6, (x, y, z) => egg(x, y - 1, z - 11.6, 4.2, 4.2, 2.4), (x, y) => (Math.hypot(x, y - 1) < 2.3 ? 'gem' : 'gold'), hip);
    for (let i = 0; i < 13; i++) { const a = (-180 + i * 27.7) * D, x = Math.sin(a), z = Math.cos(a), l = 27 + (i % 3) * 5; lock(list, id + 4 + i % 2, [x * 11.4, 0, z * 9.6], [x * 20 + w * 3, -l * .5, z * 16], [x * 22 + w * 9, -l, z * 17 - 2], 7.4, i % 2 ? 'cloth' : 'cloth2', hip, i + w * 2); } // 裳
    // 背後で輪を描く天衣
    const P = Array.from({ length: 19 }, (_, i) => { const a = (-118 + i * 13.1) * D, r = 50 + Math.sin(w * 2 + i * 1.3) * 4; return [Math.sin(a) * r, 22 + Math.cos(a) * r * .94, -19 - Math.cos(a) * 4]; }); for (let i = 0; i < 18; i++) part(list, id + 6, V.mix(P[i], P[i + 1], .5), 15, (x, y, z) => { const v = V.sub(P[i + 1], P[i]), p = V.sub([x, y, z], P[i]), k = clamp(V.dot(p, v) / V.dot(v, v)), q = V.sub(p, V.mul(v, k)), n = V.unit(P[i].map((c, j) => (j === 2 ? 0 : c - (j ? 22 : 0)))); return (Math.hypot(V.dot(q, n) * .62, q[2] * 2.2, V.dot(q, V.unit(v))) - 2.6 * Math.min(1, (Math.min(i + k, 18 - i - k) + .4) * .34)) * .42; }, i % 2 ? 'sash' : 'sash', chest); for (const s of [1, -1]) lock(list, id + 7, [s * 44, -2, -18], [s * 52 + w * 6, -22, -12], [s * 40 + w * 16, -48, -8], 4, 'sash', chest, s + w * 2);
  },
  arm(list, id, { e, w, f, lb, R }) { const m = V.mix(e, w, .62); part(list, id, m, 12, (x, y, z) => rod(x, y, z, V.mix(e, w, .4), V.mix(e, w, .86), 6.6, 5) * .9, (x, y, z) => { const k = V.dot(V.sub([x, y, z], e), f) / lb; return k < .48 || k > .78 ? 'gold' : 'iron'; }); },
};
/** 腕。r は段（0が上）、p は握りの位置、b は切っ先の向き */
const blade = (side, r, p, b) => { const S = [side * 20, 97 - r * 7.4, -r * 4], g = gripped(p, b, S, side, K); return { side, row: r, at: g.at, d: g.R[1], n: g.R[2], curl: .92, thumbs: .9, hint: [side, r ? -.5 : -.3, -.5], blade: { p, b, side } }; };
/** 合掌する手 */
const pray = (side) => ({ side, row: 0, at: [side * 2.4 - 9, 84, 24], d: [-.12, 1, .1], n: [-side, 0, 0], curl: 0, spread: .02, thumbs: .1, hint: [side, -.8, .1] });
const s = (pose) => (list) => { const e = giant(list, { hip: [0, 57, 0], turn: [-30, 0, 0], feet: [[-21, 0, 12], [23, 0, -9]], ...pose }, KIT); const tips = pose.arms.filter((a) => a.blade).map((a, i) => katana(list, 300 + i * 2, a.blade.p, a.blade.b, a.blade.side)); return { eye: e.eye, heart: e.heart, tips, box: [-160, -46, 160, 226] }; };
const F = {}, fan = (w, o = {}) => ({ wave: w, open: .5, arms: [blade(-1, 0, [-44, 112 + w * 2, 14], [-.62, .8, .2]), blade(1, 0, [44, 114 + w * 2, 4], [.66, .8, .1]), blade(-1, 1, [-56, 84, 16], [-1, .22, .2]), blade(1, 1, [56, 86, 2], [1, .26, 0]), blade(-1, 2, [-44, 58, 22], [-.86, -.42, .3]), blade(1, 2, [46, 60, 10], [.9, -.4, .1])], ...o });
/* 合掌して現れる。残る四本の腕で刀を広げる */
F.pray = s({ wave: 0, open: 0, head: [0, 8, 0], arms: [pray(-1), pray(1), blade(-1, 1, [-52, 98, 8], [-.7, .74, .1]), blade(1, 1, [54, 98, -4], [.72, .74, 0]), blade(-1, 2, [-48, 62, 16], [-1, -.12, .2]), blade(1, 2, [50, 62, 4], [1, -.1, .1])] });
F.fan0 = s(fan(-.5)); F.fan1 = s(fan(.5, { open: 1, head: [0, -8, 0] }));
/* 右の三振りを振りかぶり、左下へ斬り払う */
const back = (o) => ({ hip: [6, 57, 0], turn: [-6, -4, 0], chest: [26, -4, 0], ...o }), forth = (o) => ({ hip: [-12, 53, 4], turn: [-42, 8, 0], chest: [-26, 10, 0], feet: [[-31, 0, 14], [26, 0, -10]], ...o });
F.a0 = s(back({ wave: -.8, open: .8, arms: [blade(-1, 0, [-6, 138, 20], [.7, .72, .1]), blade(1, 0, [44, 128, -6], [.94, .4, -.1]), blade(-1, 1, [-26, 118, 26], [.2, 1, .2]), blade(1, 1, [58, 96, -8], [1, .1, -.1]), blade(-1, 2, [-40, 74, 26], [-.6, .7, .3]), blade(1, 2, [50, 62, -4], [.8, -.6, 0])] }));
F.a1 = s(forth({ wave: 1, open: 1.4, arms: [blade(-1, 0, [-56, 84, 30], [-.94, -.36, .2]), blade(1, 0, [-22, 92, 44], [-1, .02, .3]), blade(-1, 1, [-60, 64, 24], [-.8, -.62, .2]), blade(1, 1, [-12, 72, 44], [-.96, -.28, .3]), blade(-1, 2, [-50, 46, 22], [-.5, -.86, .2]), blade(1, 2, [2, 54, 42], [-.8, -.6, .3])] }));
/* 左下から、右上へ斬り上げる */
F.b0 = s(forth({ wave: -.6, open: .6, hip: [-10, 49, 4], arms: [blade(-1, 0, [-46, 60, 30], [-.3, -.95, .2]), blade(1, 0, [-10, 66, 44], [-.5, -.86, .3]), blade(-1, 1, [-54, 50, 20], [-.62, -.78, .1]), blade(1, 1, [4, 54, 42], [-.2, -.97, .3]), blade(-1, 2, [-50, 44, 14], [-.9, -.4, .1]), blade(1, 2, [16, 46, 36], [.1, -1, .2])] }));
F.b1 = s({ hip: [-6, 60, 0], turn: [-14, -8, 0], chest: [14, -10, 0], feet: [[-29, 0, 12], [24, 0, -10]], wave: -1, open: 1.4, head: [0, -8, 0], arms: [blade(-1, 0, [-40, 134, 18], [-.5, .86, .1]), blade(1, 0, [22, 142, 10], [.24, .97, 0]), blade(-1, 1, [-58, 112, 16], [-.84, .54, .1]), blade(1, 1, [46, 122, 0], [.66, .74, 0]), blade(-1, 2, [-58, 86, 18], [-1, .12, .1]), blade(1, 2, [56, 92, 0], [.94, .32, 0])] });
/* 両側から挟み込んで斬る */
F.c0 = s({ wave: .3, open: .8, chest: [0, -8, 0], hip: [2, 58, 0], arms: [blade(-1, 0, [-50, 122, -4], [-.8, .6, -.3]), blade(1, 0, [52, 122, -8], [.8, .6, -.3]), blade(-1, 1, [-60, 92, -4], [-1, .06, -.3]), blade(1, 1, [60, 92, -10], [1, .06, -.3]), blade(-1, 2, [-52, 62, 2], [-.84, -.5, -.2]), blade(1, 2, [54, 62, -6], [.84, -.5, -.2])] });
F.c1 = s(forth({ wave: -.4, open: 1.5, turn: [-30, 10, 0], chest: [0, 14, 0], arms: [blade(-1, 0, [-30, 90, 44], [.5, .3, .8]), blade(1, 0, [-10, 98, 46], [-.9, .3, .4]), blade(-1, 1, [-34, 72, 44], [.72, -.1, .7]), blade(1, 1, [-4, 78, 46], [-.98, -.1, .4]), blade(-1, 2, [-32, 54, 40], [.6, -.5, .6]), blade(1, 2, [2, 58, 42], [-.86, -.5, .4])] }));
/* 六振りを天に束ね、一気に振り下ろす */
F.judge0 = s({ wave: .2, open: .9, hip: [4, 60, 0], turn: [-20, -8, 0], chest: [0, -12, 0], head: [0, -14, 0], arms: [blade(-1, 0, [-10, 144, 16], [.1, 1, 0]), blade(1, 0, [14, 146, 10], [.2, 1, -.1]), blade(-1, 1, [-28, 136, 14], [-.18, 1, 0]), blade(1, 1, [34, 138, 4], [.44, .9, -.1]), blade(-1, 2, [-46, 118, 14], [-.5, .86, .1]), blade(1, 2, [52, 118, 0], [.72, .7, 0])] });
F.judge1 = s(forth({ wave: 1.2, open: 1.6, hip: [-16, 47, 6], chest: [-10, 20, 0], arms: [blade(-1, 0, [-52, 62, 36], [-.86, -.5, .3]), blade(1, 0, [-30, 60, 48], [-.8, -.6, .4]), blade(-1, 1, [-56, 50, 28], [-.98, -.2, .2]), blade(1, 1, [-18, 50, 48], [-.6, -.8, .4]), blade(-1, 2, [-54, 38, 22], [-1, .06, .2]), blade(1, 2, [-6, 42, 44], [-.4, -.9, .3])] }));
export default { asura: { mats: SHURA, tilt: 5, zoom: .84, light: [-.44, .62, .64], frames: F } };
