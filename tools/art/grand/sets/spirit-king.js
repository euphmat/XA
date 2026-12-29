// 精霊王。古木の冠をかぶり、四大の宝珠を従えた巨大な王。身振りごとに、一つの精霊を呼ぶ
import { V, clamp, smin, smax, ball, egg, rod, box, part, put, turned, under, giant, visage, lock, grain, D, TAU } from '../shape.js';
import { SPIRIT } from '../mats.js';

const KIT = {
  mat: 'skin', bulk: .94, fist: 1.05, big: 1.16, skin: 'robe', hand: 'skin', reach: [25, 25],
  head(list, id, o, pose) {
    const w = pose.wave || 0; visage(list, id, o, { open: pose.open ?? .1, brow: 1.1, eye: 'eye', dark: 'dark', wide: .92 });
    // 古木の冠。枝と葉、中央の真珠
    part(list, id + 4, [0, 7, 0], 13, (x, y, z) => Math.max(Math.abs(Math.hypot(x, z - .4) - 9.4) - 1.1, Math.abs(y - 7.4 + z * -.12) - 1.7) * .8, 'gold', o); part(list, id + 5, [0, 9, 10], 4, (x, y, z) => egg(x, y - 9, z - 9.8, 2.2, 3, 1.6), 'pearl', o);
    for (let i = 0; i < 7; i++) { const a = (-96 + i * 32) * D, x = Math.sin(a), z = Math.cos(a), h = 15 + 9 * Math.abs(x), A = [[x * 9.4, 8, z * 9], [x * 12, 14 + h * .2, z * 9], [x * 15.4, 10 + h, z * 6], [x * 13, 16 + h * 1.3, z * 3]]; part(list, id + 6, A[1], 32, (X, Y, Z) => { let d = 1e3; for (let j = 0; j < 3; j++) d = smin(d, rod(X, Y, Z, A[j], A[j + 1], [1.9, 1.6, 1.1][j], [1.6, 1.1, .2][j]), .6); return Math.min(d, rod(X, Y, Z, V.mix(A[1], A[2], .5), [x * 20, 13 + h * .8, z * 5], 1.1, .2)); }, 'wood', o); for (const [k, r] of [[2, 2.4], [3, 2]]) part(list, id + 7, A[k], 4, (X, Y, Z) => egg(X - A[k][0], Y - A[k][1], Z - A[k][2], r, r * .8, r), 'leaf', o); }
    // 長い髪と髭
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.4; lock(list, id + 8 + i % 2, [x, 4 - Math.abs(i - 4) * .4, -6 + Math.abs(i - 4) * .7], [x * 1.9 + w * 4, -16, -10], [x * 2.4 + w * 12, -46 - (i % 3) * 7, -12], 5.4, i % 2 ? 'hair' : 'hair2', o, i + w * 2); } for (let i = 0; i < 7; i++) { const x = (i - 3) * 1.9; lock(list, id + 10 + i % 2, [x, -7.4, 6.6], [x * 1.2 + w * 2, -18, 9], [x * .8 + w * 6, -40 + Math.abs(i - 3) * 4.4, 6], 2.6, i % 2 ? 'hair' : 'hair2', o, i * 2 + w * 2); }
  },
  torso(list, id, { chest, hip }, pose) {
    const w = pose.wave || 0;
    // 肩の衣と、胸の飾り
    part(list, id, [0, 22, 0], 34, (x, y, z) => { const X = Math.abs(x), r = Math.hypot(x * .72, z * 1.1), a = Math.atan2(x, z); return Math.max(Math.abs(r - (8 + (32 - y) * .82)) - 1.3, y - 32, 9 + Math.abs(Math.sin(a * 5)) * 4 - X * .12 - y) * .6; }, (x, y, z) => { const a = Math.atan2(x, z), e = 9 + Math.abs(Math.sin(a * 5)) * 4 - Math.abs(x) * .12; return y < e + 2.6 || y > 29.6 ? 'gold' : y < e + 5 ? 'lining' : 'robe2'; }, chest);
    part(list, id + 1, [0, 14, 13], 9, (x, y, z) => egg(x, y - 14, z - 13, 4.6, 5.4, 3), (x, y) => (Math.hypot(x, y - 14) < 3.4 ? 'pearl' : 'gold'), chest);
    // 裾の長い衣。ひだと、金の縁。足元は精霊の光に溶ける
    part(list, id + 2, [0, -22, 0], 60, (x, y, z) => { const q = clamp((6 - y) / 62), a = Math.atan2(x, z), f = Math.sin(a * 9 + q * 3 + w) * (.6 + q * 3.4), r = 13 + 19 * q ** 1.3 + f; return Math.max(Math.hypot(x - w * 6 * q * q, z * 1.15) - r, y - 8, -y - 54 + 6 * Math.sin(a * 5 + w)) * .55; }, (x, y, z) => { const a = Math.atan2(x, z), e = -54 + 6 * Math.sin(a * 5 + w); return Math.abs(a) < .34 + (6 - y) * .003 ? (Math.abs(Math.abs(a) - .32) < .05 ? 'gold' : Math.abs((((y + 60) / 9) % 1) - .5) < .09 ? 'gold' : 'lining') : y < e + 4 ? 'gold' : y < e + 7 ? 'robe2' : 'robe'; }, hip); part(list, id + 3, [0, 4, 0], 17, (x, y, z) => Math.max(Math.abs(Math.hypot(x, z * 1.1) - 14) - 1.2, Math.abs(y - 4) - 2.6) * .8, 'gold', hip);
  },
  /** 広い袖 */
  arm(list, id, { e, w, f, side }, pose) { const m = V.mix(e, w, .55), L = V.len(V.sub(w, e)); part(list, id, m, 30, (x, y, z) => { const p = V.sub([x, y, z], e), t = V.dot(p, f) / L, k = clamp(t, -.1, 1), c = V.add(e, V.sub(w, e), k), r = 5.4 + 6.4 * Math.max(0, k) ** 1.3, d = V.sub([x, y, z], c), fall = d[1] < 0 ? .42 : 1, q = Math.hypot(d[0], d[1] * fall, d[2]) - r; return Math.max(q, -(q + 1.8) * (t > .5 ? 1 : 0) - (t > .5 ? 0 : 9), (t - .86) * L) * .5; }, (x, y, z) => { const p = V.sub([x, y, z], e), t = V.dot(p, f) / L, k = clamp(t, -.1, 1), c = V.add(e, V.sub(w, e), k), d = V.sub([x, y, z], c), q = Math.hypot(d[0], d[1] * (d[1] < 0 ? .42 : 1), d[2]) - (5.4 + 6.4 * Math.max(0, k) ** 1.3); return q < -1 && t > .5 ? 'robe2' : t > .74 ? 'gold' : t > .62 ? 'lining' : 'robe'; }); },
  /** 四大の水晶を抱く杖。+y が先 */
  weapon(list, id, w, pose) {
    const L = 92, o = { at: w.at, R: w.R, s: w.s || 1 }; part(list, id, [0, 10, 0], L, (x, y, z) => { const b = Math.sin(y * .11) * 1.2; return rod(x - b, y, z, [0, -76, 0], [0, L - 20, 0], 2, 2.6) * .85; }, (x, y) => (Math.abs(y) < 9 || Math.abs(y - 50) < 2 ? 'gold' : 'wood'), o);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .6, A = [[0, L - 22, 0], [Math.cos(a) * 11, L - 12, Math.sin(a) * 11], [Math.cos(a + .5) * 12, L + 3, Math.sin(a + .5) * 12], [Math.cos(a + 1) * 3, L + 15, Math.sin(a + 1) * 3]]; part(list, id + 1, [0, L - 2, 0], 24, (x, y, z) => { let d = 1e3; for (let j = 0; j < 3; j++) d = smin(d, rod(x, y, z, A[j], A[j + 1], [2.4, 2, 1.4][j], [2, 1.4, .2][j]), .8); return d; }, 'wood', o); }
    part(list, id + 2, [0, L - 3, 0], 10, (x, y, z) => ball(x, y - L + 3, z, 6.6), pose.gem || 'pearl', o); return { tip: put(w.at, w.R, [0, L - 3, 0], o.s) };
  },
};
/** 背後を巡る、四大の宝珠 */
const orbs = (list, t, pose) => { ['fire', 'water', 'wind', 'earth'].forEach((m, i) => { const a = t + i * TAU / 4, on = pose.gem === m, c = [Math.sin(a) * 58, 112 + Math.cos(a) * 34, -26]; part(list, 160 + i * 2, c, 10, (x, y, z) => ball(x - c[0], y - c[1], z - c[2], on ? 8.4 : 6), m); part(list, 161 + i * 2, c, 12, (x, y, z) => hoop3(x - c[0], y - c[1], z - c[2], 9.6), 'gold'); }); };
const hoop3 = (x, y, z, R) => { const q = Math.hypot(x, y) - R; return Math.hypot(q, z) - .8; };
const staff = (at, d, face = [0, 0, 1]) => { const y = V.unit(d), x = V.unit(V.cross(y, face)), z = V.cross(x, y); return { at, R: [x, y, z] }; };
const g = (pose, t = 0) => (list) => { const e = giant(list, { hip: [0, 56, 0], ...pose }, KIT); orbs(list, t, pose); return { eye: e.eye, tip: e.tip, heart: e.heart, palm: e.left, box: [-150, -12, 150, 226] }; };
const open = (o) => ({ side: 1, curl: .1, spread: .24, ...o });
const F = {};
for (let i = 0; i < 4; i++) { const w = Math.sin(i / 4 * TAU); F[`idle${i}`] = g({ hip: [0, 56 + 1.5 * w, 0], wave: w * .5, weapon: staff([-46, 78, 22], [-.06, 1, .08]), arms: [{ side: -1, on: 0, hint: [-1, -.7, -.2] }, open({ at: [44, 78, 26], d: [.55, .1, .8], n: [0, 1, -.2] })] }, i / 4 * TAU / 4); }
/* 火。杖を高く掲げる */
F.fire0 = g({ gem: 'fire', wave: -.4, chest: [10, -4, 0], head: [-6, -6, 0], weapon: staff([-44, 98, 20], [-.12, 1, .05]), arms: [{ side: -1, on: 0, hint: [-1, -.4, -.4] }, open({ at: [40, 72, 34], d: [.2, .3, 1], n: [0, -.6, 1] })] }, .5); F.fire1 = g({ gem: 'fire', wave: .7, open: .7, chest: [-14, 8, 0], head: [8, 4, 0], weapon: staff([-30, 92, 40], [-.5, .75, .5]), arms: [{ side: -1, on: 0, hint: [-1, -.2, -.4] }, open({ at: [52, 70, 6], d: [.8, -.2, .4], n: [0, -1, .3] })] }, .9);
/* 水。左の手のひらを、低い位置から掬い上げて横へ払う */
F.water0 = g({ gem: 'water', wave: .6, turn: [16, 0, 0], chest: [16, 10, 0], weapon: staff([-46, 76, 18], [-.1, 1, .05]), arms: [{ side: -1, on: 0, hint: [-1, -.7, -.2] }, open({ at: [46, 48, 30], d: [.6, -.5, .6], n: [-.6, .4, .4] })] }, 1.6); F.water1 = g({ gem: 'water', wave: -.8, open: .6, turn: [-14, 0, 0], chest: [-18, 0, 0], weapon: staff([-46, 76, 18], [-.14, 1, 0]), arms: [{ side: -1, on: 0, hint: [-1, -.7, -.2] }, open({ at: [-2, 84, 52], d: [-.8, .2, .5], n: [-.4, -.1, 1], turn: 1 })] }, 2);
/* 風。両腕を広げて胸を張る */
F.wind0 = g({ gem: 'wind', wave: .3, chest: [0, 10, 0], head: [0, 8, 0], weapon: staff([-26, 80, 36], [.1, 1, .1]), arms: [{ side: -1, on: 0, hint: [-1, -.5, -.2] }, open({ at: [20, 76, 40], d: [-.4, .6, .5], n: [-.6, 0, -.6], curl: .3 })] }, 2.6); F.wind1 = g({ gem: 'wind', wave: 1, open: .9, chest: [0, -10, 0], head: [0, -12, 0], weapon: staff([-62, 104, 4], [-.42, 1, -.05]), arms: [{ side: -1, on: 0, hint: [-1, -.3, -.4] }, open({ at: [64, 108, 6], d: [.7, .8, .1], n: [0, .1, 1] })] }, 3);
/* 地。両手で杖を持ち上げ、突き下ろす */
const two = (h, a = 6, b = -16) => [{ side: -1, on: a, hint: [-1, h, -.4] }, { side: 1, on: b, hint: [1, h, -.4] }];
F.earth0 = g({ gem: 'earth', wave: -.3, chest: [0, -8, 0], head: [0, -6, 0], weapon: staff([0, 112, 28], [0, 1, .05]), arms: two(-.1) }, 3.8); F.earth1 = g({ hip: [0, 52, 0], gem: 'earth', wave: .5, open: 1, chest: [0, 12, 0], head: [0, 8, 0], weapon: staff([0, 62, 36], [0, 1, .02]), arms: two(-.4) }, 4.2);
/* 審判。四つの力を、杖の先へ束ねる */
F.judge0 = g({ wave: .2, chest: [8, -6, 0], head: [-4, -8, 0], weapon: staff([-30, 108, 24], [0, 1, .1]), arms: [{ side: -1, on: 0, hint: [-1, -.2, -.4] }, open({ at: [40, 112, 26], d: [.1, 1, .3], n: [-.8, 0, .4] })] }, 5); F.judge1 = g({ wave: 1, open: 1.3, chest: [-16, 12, 0], head: [6, 6, 0], weapon: staff([-26, 84, 48], [-.62, .4, .8]), arms: [{ side: -1, on: 0, hint: [-1, -.1, -.4] }, open({ at: [56, 86, 0], d: [.9, .3, -.1], n: [0, -.2, 1] })] }, 5.4);
export default { spiritking: { mats: SPIRIT, tilt: 5, zoom: .84, light: [-.42, .62, .64], frames: F } };
