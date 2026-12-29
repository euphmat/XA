// 炎の巨人。黒い鎧の割れ目から火が漏れ、燃える大剣を振るう
import { V, clamp, smin, smax, ball, egg, rod, box, part, put, turned, giant, visage, lock, vein, D } from '../shape.js';
import { MUSPEL } from '../mats.js';

const hot = (x, y, z, f = .34, w = .2) => { const v = vein(x, y, z, f); return v < w * .5 ? 'lava2' : v < w ? 'lava' : null; };
const KIT = {
  mat: 'skin', bulk: 1.3, fist: 1.4, hand: 'plate', big: 1.3, skin: (x, y, z) => hot(x, y, z, .24, .2) || 'skin',
  head(list, id, o, pose) {
    const open = pose.open ?? .2, w = pose.blow || 0; visage(list, id, o, { open, brow: 2.4, wide: 1.05, eye: 'eye', dark: 'lava2', ears: false });
    for (const s of [1, -1]) { const P = [[s * 7, 6, 0], [s * 15, 9, 0], [s * 21, 17, 3], [s * 20, 28, 7]]; part(list, id + 4, P[1], 26, (x, y, z) => { let d = 1e3; for (let i = 0; i < 3; i++) d = smin(d, rod(x, y, z, P[i], P[i + 1], [3.6, 3, 1.9][i], [3, 1.9, .2][i]), .8); return d; }, (x, y) => (y > 20 ? 'lava' : Math.sin(y * 1.6 + x) > .8 ? 'iron2' : 'iron'), o); }
    part(list, id + 5, [0, 5, 0], 13, (x, y, z) => Math.max(Math.abs(egg(x, y - 3, z + 1, 9.8, 9.6, 10.4)) - .9, 3.4 - y + Math.max(0, 5 - Math.abs(x)) * -.3 + (z > 5 ? 0 : 3)) * .8, (x, y) => (Math.abs(x) < 1.2 ? 'gold' : 'iron'), o);
    for (let i = 0; i < 9; i++) { const a = (-90 + i * 22.5) * D, c = Math.sin(a), h = Math.cos(a), l = 18 + 9 * Math.abs(Math.sin(i * 2.1 + w * 3)); lock(list, id + 6 + i % 2, [c * 6, 7 + h * 3, -3], [c * 13 + w * 5, 12 + h * 13, -5], [c * 12 + w * 12, 14 + h * 12 + l * (.6 + .4 * h), -6], 4.6, i % 3 ? 'fire' : 'fire2', o, i * 2 + w * 4); }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 2.6; lock(list, id + 9 + i % 2, [x, -7 - open * 2.4, 6.4], [x * 1.4 + w * 2, -15 - open * 3, 8], [x * 1.6 + w * 6, -26 + Math.abs(i - 3) * 3.4 - open * 3, 6], 2.6, i % 2 ? 'fire' : 'fire2', o, i * 2.2 + w * 4); }
  },
  torso(list, id, { chest, hip }) {
    // 胸当て、肩当て、腰の鎧
    part(list, id, [0, 18, 0], 32, (x, y, z) => { const X = Math.abs(x); let d = egg(x, y - 16, z + .5, 25.6, 16.4, 16.4); d = smin(d, egg(X - 10, y - 21, z - 10, 12, 8.4, 6), 1); return Math.max(Math.abs(d) - 1.2, y - 27 - X * .18, 7 - y + X * .3) * .7; }, (x, y, z) => (Math.abs(y - 9.4 + -Math.abs(x) * .3) < 1.5 || y > 25 + Math.abs(x) * .18 ? 'gold' : hot(x, y, z, .3, .13) || 'iron'), chest);
    for (const s of [1, -1]) { const o = { at: put(chest.at, chest.R, [s * 30, 28, -1]), R: V && chest.R }; for (let i = 0; i < 3; i++) part(list, id + 1 + i, [s * i * 2.4, -i * 5.4, 0], 17, (x, y, z) => Math.max(Math.abs(egg(x - s * i * 2.4, y + i * 5.4, z, 14.6 - i, 11 - i, 14.4 - i)) - 1.1, -y - i * 5.4 - 1.4) * .8, (x, y) => (y + i * 5.4 < 1 ? 'gold' : 'iron'), o); for (const [a, l] of [[-30, 17], [0, 22], [30, 15]]) { const q = [s * 7 + Math.sin(a * D) * 3, 8, Math.sin(a * D) * 9], e = [s * (12 + l * .3), 8 + l, Math.sin(a * D) * 14]; part(list, id + 4, V.mix(q, e, .5), l * .7, (x, y, z) => rod(x, y, z, q, e, 2.7, .1), (x, y) => (y > 18 ? 'lava' : 'iron2'), o); } }
    part(list, id + 6, [0, -10, 0], 30, (x, y, z) => { const q = clamp((4 - y) / 24), a = Math.atan2(x, z), n = Math.round(a / .52), e = a - n * .52, r = 17.4 + 8 * q; return Math.max(Math.abs(Math.hypot(x, z * 1.2) - r) - 1.2, y - 4, -y - 21 + Math.abs(e) * 16, (Math.abs(e) - .23) * r) * .62; }, (x, y, z) => (y > 1 ? 'gold' : hot(x, y, z, .3, .16) || 'iron'), hip);
  },
  arm(list, id, { e, w, f, R }) { const m = V.mix(e, w, .55), o = { at: m, R: [R[0], R[1], R[2]] }; part(list, id, [0, 0, 0], 16, (x, y, z) => { const q = Math.hypot(x, z), r = 7.4 - y * .14; return Math.max(Math.abs(q - r) - 1.2, Math.abs(y) - 9.6) * .85; }, (x, y, z) => (Math.abs(y) > 7.6 ? 'gold' : hot(x, y, z, .4, .16) || 'iron'), o); },
  /** 燃える大剣。+y が切っ先 */
  weapon(list, id, w, pose) {
    const L = 104, o = { at: w.at, R: w.R, s: w.s || 1 }, wide = (y) => (y < 24 ? 9.5 : y < L - 20 ? 9.5 + (y - 24) * .035 : (12 * (L + 4 - y)) / 24), k = pose.blow || 0;
    part(list, id, [0, 62, 0], 62, (x, y, z) => { const h = wide(y), X = Math.abs(x); return Math.max(X + Math.abs(z) * 2.6 - h, 14 - y, y - L, Math.abs(z) - 3.4) * .5; }, (x, y) => { const X = Math.abs(x), h = wide(y); return X > h - 2.6 ? 'lava2' : X > h - 5 ? 'lava' : X < 1.2 && y < L - 22 ? 'lava' : Math.abs(Math.sin(y * .36)) < .16 && X < 4 ? 'lava2' : 'iron'; }, o);
    part(list, id + 1, [0, 12, 0], 26, (x, y, z) => { const X = Math.abs(x); return smin(rod(X, y, z, [0, 11, 0], [18, 15, 0], 4, 2.4), rod(X, y, z, [18, 15, 0], [20, 25, 0], 2.4, .2), 1); }, (x) => (Math.abs(x) > 13 ? 'lava' : 'gold'), o); part(list, id + 2, [0, 12, 3], 6, (x, y, z) => ball(x, y - 12, z - 3, 4.2), 'eye', o); part(list, id + 3, [0, -10, 0], 30, (x, y, z) => rod(x, y, z, [0, -28, 0], [0, 10, 0], 2.4), (x, y) => (Math.sin(y * 1.9) > .2 ? 'iron2' : 'gold'), o); part(list, id + 4, [0, -31, 0], 7, (x, y, z) => ball(x, y + 31, z, 4.6), 'gold', o);
    // 刃から立つ炎
    for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const y = 26 + i * 8.6, h = wide(y), l = 9 + 7 * Math.abs(Math.sin(i * 1.9 + s + k * 5)); lock(list, id + 5 + (i % 2), [s * (h - 2), y, -1], [s * (h + 3), y + 6, -1.5], [s * (h + 2 + l * .55), y + 5 + l, -1 + k * 3], 4, i % 2 ? 'fire' : 'fire2', o, i * 1.7 + k * 5 + s); }
    return { tip: put(w.at, w.R, [0, L, 0], o.s), mid: put(w.at, w.R, [0, 66, 0], o.s), low: put(w.at, w.R, [0, 26, 0], o.s) };
  },
};
/** 剣の置き方。grip は柄の中央、d は切っ先の向き、face は刃の平の向き */
const sword = (grip, d, face = [0, 0, 1]) => { const y = V.unit(d), x = V.unit(V.cross(y, face)), z = V.cross(x, y); return { at: V.add(grip, y, 9), R: [x, y, z] }; };
const both = (h1, h2, a = -4, b = -20) => [{ side: -1, on: a, hint: h1 || [-1, -.4, -.3] }, { side: 1, on: b, hint: h2 || [1, -.4, -.3] }];
const g = (pose) => (list) => { const e = giant(list, { hip: [0, 40, 0], ...pose }, KIT); return { eye: e.eye, heart: e.heart, tip: e.tip, mid: e.mid, low: e.low, box: [-190, -20, 190, 230] }; };
const F = {
  // 腕を組むように剣を立てて現れる
  idle0: g({ weapon: sword([0, 62, 34], [.04, 1, .1]), arms: both(), blow: 0 }), idle1: g({ hip: [0, 41, 0], weapon: sword([0, 63, 34], [.04, 1, .1]), arms: both(), blow: .5 }), roar: g({ turn: [0, -8, 0], chest: [0, -6, 0], head: [0, -12, 0], open: 1.3, weapon: sword([-26, 74, 30], [-.55, 1, -.1]), arms: [{ side: -1, on: -6, hint: [-1, -.5, -.3] }, { side: 1, at: [70, 74, 16], d: [.7, .7, .3], n: [-.4, .4, 1], curl: .55, spread: .4, hint: [.6, -.7, -.3] }], blow: .8 }),
};
/* 横一文字。剣は、巨人の右（画面の左）の後ろから、手前を通って反対側へ抜ける。sweep4 が正面 */
for (let i = 0; i < 9; i++) { const k = i / 8, a = (-118 + 236 * k) * D, r = 40, y = 64 - 22 * Math.sin(Math.PI * k), tw = 34 * Math.sin((k - .5) * Math.PI); F[`sweep${i}`] = g({ hip: [(k - .5) * 6, 39 - 4 * Math.sin(Math.PI * k), 0], turn: [tw * .5, 6 * Math.sin(Math.PI * k), (k - .5) * -6], chest: [tw * .7, 6, 0], head: [-tw * .5, 0, 0], open: .4 + Math.sin(Math.PI * k), blow: (.5 - k) * 2, weapon: sword([Math.sin(a * .72) * r, y, Math.cos(a * .72) * r * .9 + 4], [Math.sin(a), -.24 * Math.sin(Math.PI * k), Math.cos(a)], [0, 1, .5]), arms: both([-.8, -.6, -.4], [.8, -.6, -.4]) }); }
/* 頭上から、画面を斜めに断つ一撃。[握りの位置, 切っ先の角度（真上が0、右回りが正）, 手前への傾き, 口の開き, 体のひねり] */
const SLAM = [[14, 88, 22, 28, 0, .8, 14], [24, 100, 4, 58, -.35, 1, 24], [18, 106, 8, 34, -.1, 1.2, 20], [0, 104, 26, -16, .3, 1.3, 4], [-20, 78, 40, -66, .45, 1.3, -14], [-26, 48, 40, -108, .3, 1, -24], [-24, 42, 38, -120, .24, .8, -24]];
SLAM.forEach(([x, y, z, a, k, o, tw], i) => { const q = a * D; F[`slam${i}`] = g({ hip: [tw * -.1, 42 - Math.max(0, i - 2) * 2.2, 0], turn: [-tw * .5, Math.max(-6, (i - 2) * 4), -tw * .14], chest: [-tw * .8, Math.max(-6, (i - 2) * 3), -tw * .1], head: [tw * .5, -4, 0], open: o, blow: [0, .2, -.2, .5, .9, .4, 0][i], weapon: sword([x, y, z], [Math.sin(q), Math.cos(q), k], [Math.cos(q) * .8, -Math.sin(q) * .8, .55]), arms: both([-1, i < 4 ? .2 : -.4, -.3], [1, i < 4 ? .2 : -.4, -.3]) }); });
export default { surtr: { mats: MUSPEL, tilt: 6, zoom: .92, light: [-.4, .5, .76], frames: F } };
