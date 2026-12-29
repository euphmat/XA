// 雷神と、背後に並ぶ雷の太鼓
import { V, clamp, smin, ball, egg, rod, box, hoop, part, put, turned, under, giant, visage, lock, D, TAU } from '../shape.js';
import { STORM } from '../mats.js';

/** ばち。握った手から、親指の側へ伸びる */
const stick = (list, id, q, k) => { const d = V.unit(q.d), n = V.unit(V.sub(q.n, V.mul(d, V.dot(q.n, d)))), R = [V.cross(d, n), d, n], p = put(q.at, R, [0, 8.4, 3], k), ax = V.mul(R[0], q.side * (q.turn || 1)), a = V.add(p, ax, -10), b = V.add(p, ax, 27); part(list, id, V.mix(a, b, .5), 25, (x, y, z) => rod(x, y, z, a, b, 1.9, 2.5), 'gold'); part(list, id + 1, b, 8, (x, y, z) => ball(x - b[0], y - b[1], z - b[2], 5), 'spark'); return b; };
const tips = [];
const KIT = {
  mat: 'skin', bulk: 1.2, fist: 1.35, hand: 'skin', big: 1.24,
  head(list, id, o, pose) {
    const open = pose.open ?? .25; visage(list, id, o, { open, brow: 2.2, wide: 1.06, fang: 'horn', eye: 'eye' });
    // 角、逆立つ髪、髭
    for (const s of [1, -1]) { const a = [s * 4.4, 8, 5], b = [s * 8, 15, 7], c = [s * 7.6, 25, 4]; part(list, id + 4, b, 14, (x, y, z) => smin(rod(x, y, z, a, b, 2.5, 2), rod(x, y, z, b, c, 2, .15), .8), 'horn', o); }
    const w = pose.blow || 0; for (let i = 0; i < 13; i++) { const a = (-105 + i * 17.5) * D, c = Math.sin(a), h = Math.cos(a), l = 17 + 7 * Math.abs(Math.sin(i * 2.3 + 1)); lock(list, id + 6 + i % 3, [c * 7.6, 3 + h * 5.4, -2.5], [c * (13 + l * .3), 6 + h * 13, -5], [c * (14 + l * .8) + w * 5, 7 + h * (12 + l), -7 + Math.sin(i * 5) * 3], 4.4, i % 4 === 1 ? 'hair2' : 'hair', o, i * 1.7 + w * 2); }
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 3; lock(list, id + 9, [x, -8 - open * 2.6, 6.6], [x * 1.4, -14 - open * 3, 8], [x * 1.7 + w * 3, -22 + Math.abs(i - 2) * 3 - open * 3, 6], 2.4, 'hair', o, i * 2.2); }
  },
  torso(list, id, { chest, hip, at }, pose) {
    // 首飾り、帯、腰布
    for (let i = 0; i < 9; i++) { const a = (-72 + i * 18) * D, p = [Math.sin(a) * 16, 24.6 - Math.cos(a) * 9.4, 8.6 + Math.cos(a) * 5]; part(list, id, p, 5, (x, y, z) => ball(x - p[0], y - p[1], z - p[2], i === 4 ? 4 : 2.8), i === 4 ? 'spark' : 'gold', chest); }
    part(list, id + 2, [0, 2, 0], 20, (x, y, z) => Math.max(Math.abs(egg(x, y - 1, z, 15.8 * 1.2, 26, 13)) - 1.6, Math.abs(y - .4) - 3.4) * .8, (x, y) => (Math.abs(Math.sin(x * .8)) > .86 ? 'gold' : 'sash'), hip); for (const s of [1, -1]) part(list, id + 3, [s * 5, 0, 13.6], 9, (x, y, z) => egg(x - s * 5, y + s * .6, z - 13.6, 5.4, 3.1, 2.4), 'sash', hip);
    part(list, id + 4, [0, -14, 0], 28, (x, y, z) => { const q = clamp((2 - y) / 26), a = Math.atan2(x, z), r = 15.4 + 11 * q + Math.cos(a * 9 + 1) * 1.5 * q; return Math.max(Math.abs(Math.hypot(x, z * 1.24) - r) - 1, y - 1, -y - 23 - Math.cos(a * 5) * 3) * .62; }, (x, y) => (y < -19 ? 'gold' : Math.abs(((Math.atan2(x, 1) * 2 + y * .1) % 1)) > .8 ? 'cloth2' : 'cloth'), hip);
    // 肩から後ろへ流れる羽衣
    const w = pose.blow || 0; for (const s of [1, -1]) { const P = [[s * 14, 30, -7], [s * 38, 47, -13], [s * 56, 38 + w * 3, -14], [s * 63, 16 + w * 4, -10], [s * 72, 4 + w * 5, -12]].map(at); part(list, id + 6 + (s > 0 ? 1 : 0), V.mix(P[1], P[3], .5), 48, (x, y, z) => { let d = 1e3; for (let i = 0; i < 4; i++) d = smin(d, rod(x, y, z, P[i], P[i + 1], [3, 4.4, 4.2, 3.4][i], [4.4, 4.2, 3.4, .4][i]), 1.4); return d; }, 'veil'); }
  },
  arm(list, id, { e, w, f, R, i }, pose) {
    const b = V.mix(e, w, .84), a = V.mix(e, w, .12); for (const [p, r, h] of [[b, 5.4, 2.6], [a, 6.8, 1.4]]) part(list, id, p, 10, (x, y, z) => { const v = V.sub([x, y, z], p), t = V.dot(v, f), q = V.len(V.sub(v, V.mul(f, t))); return Math.max(Math.abs(q - r) - 1.1, Math.abs(t) - h); }, 'gold'); const q = pose.arms[i]; tips[i] = stick(list, 300 + i * 4, q, 1.35);
  },
};
const arm = (side, at, d, n = [side * -.2, -.3, 1], o = {}) => ({ side, at, d, n, curl: .93, ...o });
/** 構え。腕は、休めた形、振りかぶり、打ち込みの3通りを、左右で組み合わせる */
const hold = (s, at, ax, d = [0, 0, 1], o = {}) => { const x = V.unit(V.mul(ax, s)), y = V.unit(V.sub(d, V.mul(x, V.dot(d, x)))); return arm(s, at, y, V.cross(x, y), o); };
const REST = (s, j = 0) => hold(s, [s * 47, 70 + j, 24], [s * .55, .75, .3], [s * -.2, -.2, 1]), UP = (s) => hold(s, [s * 40, 112, 6], [s * -.35, .8, -.3], [s * .2, .3, 1], { hint: [s, .3, -.2] }), HIT = (s) => hold(s, [s * 47, 80, 16], [s, -.18, -.1], [0, -.1, 1], { hint: [s * .3, -.8, -.5] }), OUT = (s) => hold(s, [s * 58, 104, 8], [s * .5, .8, -.1], [0, 0, 1], { hint: [s * .3, -.5, -.6] }), DOWN = (s) => hold(s, [s * 36, 50, 34], [s * .75, -.6, .2], [s * -.3, -.3, 1], { hint: [s, .2, -.4] });
const g = (pose) => (list) => { tips.length = 0; const e = giant(list, { hip: [0, 40, 0], ...pose }, KIT); return { eye: e.eye, heart: e.heart, right: tips[0], left: tips[1], top: e.top }; };
const FRAMES = {
  idle0: g({ arms: [REST(-1), REST(1, 2)] }), idle1: g({ hip: [0, 41, 0], arms: [REST(-1, 3), REST(1, -1)], blow: .5 }),
  right0: g({ turn: [10, 2, 3], chest: [10, 0, 2], head: [8, 0, 0], arms: [UP(-1), REST(1)], open: .5, blow: .3 }), right1: g({ hip: [-2, 39, 0], turn: [-12, 5, 5], chest: [-10, 3, 5], head: [-20, 4, 4], arms: [HIT(-1), REST(1, 7)], open: 1, blow: 1 }),
  left0: g({ turn: [-10, 2, -3], chest: [-10, 0, -2], head: [-8, 0, 0], arms: [REST(-1), UP(1)], open: .5, blow: -.3 }), left1: g({ hip: [2, 39, 0], turn: [12, 5, -5], chest: [10, 3, -5], head: [20, 4, -4], arms: [REST(-1, 7), HIT(1)], open: 1, blow: -1 }),
  both0: g({ hip: [0, 43, -2], turn: [0, -8, 0], chest: [0, -6, 0], head: [0, -10, 0], arms: [UP(-1), UP(1)], open: 1.1, blow: .2 }), both1: g({ hip: [0, 42, 0], arms: [OUT(-1), OUT(1)], open: 1.2 }), both2: g({ hip: [0, 34, 4], turn: [0, 16, 0], chest: [0, 12, 0], head: [0, -14, 0], arms: [DOWN(-1), DOWN(1)], open: 1.3, blow: .6 }),
};
/** 太鼓。金の鋲と、渦の紋。hit は打たれて光る */
const drum = (yaw, hit) => (list) => { const o = { at: [0, 0, 0], R: turned(yaw, 6) }, r = 15; part(list, 1, [0, 0, -3], 21, (x, y, z) => { const q = Math.hypot(x, y); return Math.max(q - r - 1.6 * (1 - ((z + 4) / 8) ** 2), Math.abs(z + 4) - 8) * .85; }, (x, y, z) => (z > 1.4 || z < -9.4 ? 'gold' : 'lacquer'), o); part(list, 2, [0, 0, 4], 16, (x, y, z) => Math.max(Math.hypot(x, y) - r + 1.6, Math.abs(z - 4.4) - .9), (x, y) => { const q = Math.hypot(x, y), a = Math.atan2(y, x), k = (((a + q * .3) / TAU * 3) % 1 + 1) % 1; return q < 10.6 && q > 1.6 && k < .46 ? (hit ? 'spark' : 'mark') : hit ? 'flash' : 'hide'; }, o); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, p = [Math.cos(a) * (r + .1), Math.sin(a) * (r + .1), 3.6]; part(list, 3, p, 2.4, (x, y, z) => ball(x - p[0], y - p[1], z - p[2], 1.35), 'gold', o); } for (const s of [1, -1]) part(list, 4, [0, s * 17.6, -4], 5, (x, y, z) => { const p = hoop(y - s * 17.6, x, z + 4, 2.6, .9); return p; }, 'gold', o); return {}; };
const DRUM = {}; for (const [n, yaw] of [['a', 34], ['b', 0], ['c', -34]]) for (const k of [0, 1]) DRUM[`drum${n}${k}`] = drum(yaw, k);
export default { raijin: { mats: STORM, tilt: 4, zoom: .86, frames: { ...FRAMES, ...DRUM } } };
