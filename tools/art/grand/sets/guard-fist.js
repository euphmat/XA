// 巨神の腕。天の裂け目から伸び、開いた手を握り締めて、拳を打ち下ろす。原点は、拳が地面に触れる位置
import { V, clamp, smin, box, ball, egg, rod, hoop, part, put, facing, hand, vein, D } from '../shape.js';
import { DIVINE } from '../mats.js';
const K = 6.5, A0 = 4.5;
/** 前腕の籠手。w は手首、f は手首から肘への向き、R は [横, 腕の軸, 手の甲の向き] */
function vambrace(list, id, o) {
  const q = (y) => 3.3 + y * .085 - Math.max(0, y - 24) * .06, bulge = (y) => q(y) + 1.1 * Math.exp(-(((y - 13) / 9) ** 2));
  part(list, id, [0, 22, 0], 27, (x, y, z) => (Math.hypot(x, z * 1.12) - bulge(y) * .86) * .8 + Math.max(0, -y) , 'dark', o);
  // 手首側から重なる、3枚の環
  for (let i = 0; i < 3; i++) { const y0 = .6 + i * 1.75; part(list, id + 1, [0, y0 + 1, 0], 6.4, (x, y, z) => { const r = Math.hypot(x, z * 1.1), R = 3.55 + i * .34 + (y - y0) * .22; return Math.max(Math.abs(r - R) - .42, Math.abs(y - y0 - .9) - 1.05) * .85; }, (x, y) => (y - y0 < .42 ? 'gold' : i === 1 ? 'stone' : 'plate'), o); }
  // 大きな籠手。中央に稜線、縁に金の帯、腹に刻印
  const shell = (x, y, z) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z * 1.08), R = bulge(y) + .55 + Math.max(0, 1 - Math.abs(a) * 1.3) * 1.3 * clamp((y - 5) / 7) * clamp((31 - y) / 8); return { a, r, R }; }, low = (a) => 5.4 + Math.abs(a) * .55, high = (a) => 27 - Math.abs(a) * 2.2 + Math.max(0, 1 - Math.abs(a) * 1.6) * 5;
  part(list, id + 2, [0, 17, 0], 20, (x, y, z) => { const { a, r, R } = shell(x, y, z); return Math.max(Math.abs(r - R) - .5, low(a) - y, y - high(a)) * .75; }, (x, y, z) => {
    const b = shell(x, y, z).a, a = Math.abs(b) > 1.57 ? (b > 0 ? b - Math.PI : b + Math.PI) : b, A = Math.abs(a), l = y - low(b), h = high(b) - y; if (l < 1.3 || h < 1.4) return 'gold'; if (l < 1.75 || h < 1.9) return 'deep'; if (Math.abs(A - .66) < .07) return 'gold'; if (A > .66 && Math.abs((y % 5.2) - 1) < .22) return 'deep'; const c = Math.hypot(a * 5.4, y - 18); if (c < 1.5) return 'gem'; if (c < 2.5) return 'gold'; if (A < .5 && ((Math.abs(c - 3.5) < .28 && Math.abs(Math.sin(Math.atan2(a, y - 18) * 4)) > .35) || (Math.abs(a) < .035 && (y < 14 || y > 22)))) return 'rune';
    if (A > .84 && A < 1.4 && (y % 5.2) > 2.2 && (y % 5.2) < 4.4) { const s = (y % 5.2) - 3.3, t = A - 1.12, n = Math.floor(y / 5.2) + (b > 0 ? 3 : 0); if (n % 3 === 0 ? Math.abs(Math.hypot(t * 5.4, s) - .8) < .22 || Math.abs(t) < .03 : n % 3 === 1 ? Math.abs(t * 5.4 + s) < .22 || Math.abs(t * 5.4 - s) < .22 : Math.abs(t) < .035 || Math.abs(Math.abs(s) - .7) < .2) return 'rune'; } return A > .66 ? 'stone' : 'plate';
  }, o);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const y = 10 + i * 6.4, r = bulge(y) + .5, p = [s * r * .92, y, .6], e = [s * (r + 4.6 - i * .5), y + 6.6, 1.8]; part(list, id + 3, V.mix(p, e, .5), 6, (x, Y, z) => rod(x, Y, z * 1.3, p, [e[0], e[1], e[2] * 1.3], 1.35, .1) * .85, 'gold', o); }
  // 肘の側の、布と鎖
  part(list, id + 4, [0, 34, 0], 14, (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z * 1.05); return Math.max(Math.abs(r - 5.4 - (y - 27) * .12 - Math.sin(a * 7) * .35) - .4, 26 - y, y - 46) * .7; }, (x, y, z) => (Math.abs(((y + Math.sin(Math.atan2(x, z) * 7) * .4) % 7) - 1) < .5 ? 'gold' : 'cloth'), o);
}
/** curl は指の曲げ、yaw は腕をひねる角度、lean は腕の傾き、drop は原点から手首までの距離 */
function arm(list, { curl = 1, yaw = 0, lean = 10, thumb, spread = .16, bend = 0 }) {
  const d = [-Math.sin(lean * D), -Math.cos(lean * D), 0], a = (yaw + 24) * D, n0 = [-Math.sin(a), 0, Math.cos(a)], n = V.unit(V.sub(n0, V.mul(d, V.dot(n0, d)))), c = Array.isArray(curl) ? curl.reduce((s, v) => s + v, 0) / 4 : curl, reach = (11.8 + (1 - c) * 5.8) * K, w = V.mul(d, -reach);
  const turn = bend * D, h = V.unit(V.add(V.mul(d, Math.cos(turn)), n, Math.sin(turn))), m = V.unit(V.add(V.mul(n, Math.cos(turn)), d, -Math.sin(turn))); hand(list, 20, { at: w, R: [V.cross(h, m), h, m], s: K }, { curl, thumb, spread, side: -1, mat: 'plate', plate: true, joint: 'dark', back: 'gold', inner: (x, y, z) => { const r = Math.hypot(x, y - 4.6), a = Math.atan2(x, y - 4.6); return z < .3 ? 'plate' : Math.abs(r - 2.7) < .24 || (r < 2.7 && r > .9 && Math.abs(Math.sin(a * 2)) < .16) || Math.abs(r - .9) < .2 ? 'rune' : r < 3.6 && y > 1 ? 'dark' : 'plate'; } });
  const u = V.mul(d, -1); vambrace(list, 1, { at: V.add(w, u, -1.2 * K), R: [V.cross(u, n), u, n], s: A0 }); const g = (x, y, z) => V.add(V.add(V.add(w, V.cross(h, m), x * K), h, y * K), m, z * K);
  // 手の甲の宝玉
  part(list, 34, g(0, 4.6, -2.9), 2.2 * K, (x, y, z) => ball(x - g(0, 4.6, -2.7)[0], y - g(0, 4.6, -2.7)[1], z - g(0, 4.6, -2.7)[2], 1.5 * K), 'gem');
  return { palm: g(0, 4.4, 2), wrist: w, far: V.mul(d, -(reach + 40 * A0)), box: [-110, -30, 110, 210] };
}
const f = (o) => (list) => arm(list, o);
export default { fist: { mats: DIVINE, tilt: -8, frames: {
  open0: f({ curl: [.3, .24, .22, .3], thumb: .2, bend: 14, spread: .14 }), open1: f({ curl: [.12, .06, .08, .16], thumb: 0, bend: 4, spread: .3 }), open2: f({ curl: [.06, 0, .02, .08], thumb: 0, bend: -6, spread: .36 }),
  clench0: f({ curl: [.26, .22, .28, .4], thumb: .06, spread: .3 }), clench1: f({ curl: [.46, .46, .56, .7], thumb: .2, spread: .24 }), clench2: f({ curl: [.72, .78, .88, .98], thumb: .5 }), clench3: f({ curl: [.94, .98, 1, 1], thumb: .85 }), clench4: f({ curl: 1.03, thumb: 1.05, bend: 4 }),
  turn0: f({ curl: 1.03, thumb: 1.05, yaw: -34, lean: 6 }), turn1: f({ curl: 1.03, thumb: 1.05, yaw: -78, lean: 0 }), turn2: f({ curl: 1.03, thumb: 1.05, yaw: -128, lean: -8 }), left: f({ curl: 1.03, thumb: 1.05, yaw: 40, lean: 26 }),
} } };
