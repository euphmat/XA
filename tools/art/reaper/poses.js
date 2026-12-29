// 1コマごとの姿勢。原点は足元の中央、+x が右、+z が手前。角度は度
import { V, turned, under, put } from './solid.js';
import { aimed } from './figure.js';
const D = Math.PI / 180, bound = (v, m) => Math.max(-m, Math.min(m, v));

/** 斜めの面に沿った薙ぎ払い。a は円の上の角度で、0 が右奥、90 が手前、180 が左 */
function mow(a, { hip = [0, 54, 0], out = 40, s = 1.16, bend = 0, wind = 0, pitch = 10, jaw = .7, e1 = [.86, .44, -.26], e2 = [-.08, -.52, .85] } = {}) {
  const u = V.unit(e1), v = V.unit(V.sub(e2, V.mul(u, V.dot(e2, u)))), c = Math.cos(a * D), n = Math.sin(a * D), up = V.add(V.mul(u, c), v, n), to = V.add(V.mul(u, -n), v, c), yaw = 46 - (a + 35) * .56, core = [hip[0] + Math.sin(yaw * D) * 8, hip[1] + 30, hip[2] + 12];
  return { hip, turn: [yaw, pitch, 0], head: [bound(-18 - yaw, 58), 8, 0], jaw, wind: [wind, 0], scythe: { at: V.add(core, up, out), up, to, bend, s }, right: -44, left: -6 };
}
const guard = (phase, lift = 0, wind = 10) => ({ hip: [0, 54 + lift, 0], turn: [-24, 4, 0], head: [-14, 8, 0], jaw: .2 + lift * .04, wind: [wind, 0], phase, sag: 11, scythe: { at: [30, 74 + lift, 46], up: [.56, .82, .12], to: [-1, .1, .22], s: 1.16 }, right: -36, left: 12 });

/** 黄泉送りの死神。split を付けたコマは、体と大鎌を別の層に分ける */
export const DEATH = {
  guard0: guard(0), guard1: guard(.9, 1.4, 13), guard2: guard(1.8, 2.4, 15), guard3: guard(2.7, 1.2, 12),
  wind0: { ...mow(-6, { wind: -8, jaw: .4, pitch: 4 }), split: true }, wind1: { ...mow(-34, { hip: [6, 57, -4], wind: -14, jaw: .55, pitch: -4, bend: -.3 }), split: true }, wind2: { ...mow(-44, { hip: [8, 58, -6], wind: -10, jaw: .9, pitch: -8, bend: -.5 }), split: true },
  ...Object.fromEntries([[0, 0, 1, 1.18], [28, 6, 1.5, 1.24], [54, 14, 1.8, 1.32], [78, 22, 1.7, 1.38], [102, 28, 1.4, 1.38], [128, 32, 1, 1.32], [156, 32, .5, 1.24]].map(([a, wind, bend, s], i) => [`mow${i}`, { ...mow(a, { hip: [4 - i * 1.6, 56 - i * .8, i], wind, bend, s, jaw: 1, pitch: 10 + i }), split: true }])),
  after0: { ...mow(186, { hip: [-7, 50, 6], wind: 26, bend: 0, jaw: .8, pitch: 14, e1: [.84, .1, -.3] }), split: true }, after1: { ...mow(196, { hip: [-6, 50, 5], wind: 14, bend: -.3, jaw: .6, pitch: 13, e1: [.84, -.12, -.3] }), split: true },
  reach0: { hip: [0, 53, 0], turn: [-18, 10, 0], head: [-6, 12, 0], jaw: .6, wind: [16, 0], phase: .6, scythe: { at: [58, 76, 4], up: [.22, .97, -.05], to: [-.9, .1, .5], s: 1.16 }, left: -8, right: { at: [-50, 72, 52], d: [-.7, -.35, .62], n: [.1, -.9, .2], curl: .12 } },
  reach1: { hip: [0, 54, 0], turn: [-22, 8, 0], head: [-6, 12, 0], jaw: .75, wind: [20, 0], phase: 1.4, scythe: { at: [58, 77, 4], up: [.22, .97, -.05], to: [-.9, .1, .5], s: 1.16 }, left: -8, right: { at: [-44, 84, 50], d: [-.6, .5, .62], n: [.5, .1, -.6], curl: .5 } },
  seize: { hip: [0, 57, -2], turn: [-14, -2, 0], head: [-8, 2, 0], jaw: 1, wind: [26, 0], phase: 2.2, scythe: { at: [56, 82, 2], up: [.3, .94, -.05], to: [-.9, .1, .5], s: 1.16 }, left: -6, right: { at: [-26, 96, 44], d: [-.2, .97, .2], n: [.5, .1, -.9], curl: 1 } },
};

const rule = (phase, lift = 0, wind = 14) => ({ hip: [0, 56 + lift, 0], turn: [-26, 0, 0], head: [-16, 6, 0], jaw: .15, wind: [wind, 0], flare: 1.12, phase, sag: 10, scythe: { at: [54, 78, 26], up: [.1, .99, .03], to: [-1, .1, .3], s: 1.1 }, left: 4, right: { at: [-50, 82 + lift, 40], d: [-.8, .2, .5], n: [.1, .9, .3], curl: .22 } });
/** 冥王降臨の王 */
export const KING = {
  rule0: rule(0), rule1: rule(1, 1.4, 17), rule2: rule(2, .8, 20),
  wind0: { hip: [6, 55, -2], turn: [18, -4, 0], head: [-46, 6, 0], jaw: .5, wind: [6, 0], flare: 1.12, phase: 1, scythe: { at: [52, 104, 10], up: [.72, .66, -.2], to: [-.7, .7, .2], s: 1.1, bend: -.3 }, left: -2, right: -46 },
  wind1: { hip: [9, 54, -4], turn: [40, -8, 0], head: [-58, 6, 0], jaw: .8, wind: [2, 0], flare: 1.12, phase: 1.6, scythe: { at: [66, 98, -6], up: [.94, .28, -.2], to: [-.3, .95, .2], s: 1.1, bend: -.6 }, left: -4, right: -46 },
  hurl0: { hip: [-4, 53, 6], turn: [-40, 12, 0], head: [2, 6, 0], jaw: 1, wind: [26, 0], flare: 1.15, phase: 2.4, left: { at: [-34, 84, 62], d: [-.9, .05, .5], n: [0, -.9, .2], curl: .3, hint: [.4, -1, 0] }, right: { at: [-30, 66, 6], d: [-.3, -.9, .2], n: [.6, 0, .6], curl: .7 } },
  hurl1: { hip: [-6, 52, 8], turn: [-56, 16, 0], head: [10, 4, 0], jaw: 1, wind: [34, 0], flare: 1.15, phase: 3.1, left: { at: [-52, 78, 52], d: [-.98, -.1, .25], n: [0, -.95, .2], curl: .08, hint: [.4, -1, 0] }, right: { at: [-22, 58, -14], d: [.2, -.95, .1], n: [.6, 0, .6], curl: .7 } },
  sway0: { hip: [-1, 56, 2], turn: [-28, 2, 0], head: [-12, 8, 0], jaw: .7, wind: [22, 0], flare: 1.15, phase: 3.8, left: { at: [40, 74, 34], d: [.7, .1, .6], n: [0, .95, .2], curl: .35 }, right: { at: [-52, 92, 38], d: [-.7, .6, .4], n: [.5, .3, .6], curl: .3 } },
  sway1: { hip: [0, 58, 0], turn: [-14, -6, 0], head: [-16, 4, 0], jaw: .9, wind: [18, 0], flare: 1.2, phase: 4.5, left: { at: [58, 108, 22], d: [.55, .8, .2], n: [-.5, .3, .7], curl: .3 }, right: { at: [-54, 108, 30], d: [-.55, .8, .2], n: [.5, .3, .7], curl: .3 } },
  catch0: { hip: [5, 54, -2], turn: [10, -6, 0], head: [-34, 6, 0], jaw: .5, wind: [-10, 0], flare: 1.12, phase: 5, scythe: { at: [62, 96, 14], up: [.86, .5, .05], to: [-.5, .86, .2], s: 1.1, bend: .5 }, left: 0, right: { at: [-46, 80, 34], d: [-.7, .4, .5], n: [.4, .4, .6], curl: .5 } },
  lift0: { hip: [2, 58, -2], turn: [-16, -10, 0], head: [-14, 10, 0], jaw: .7, wind: [4, 0], flare: 1.1, phase: 5.6, scythe: { at: [6, 132, 24], up: [.16, .98, -.1], to: [-1, .1, .25], s: 1.1 }, left: -8, right: -40 },
  lift1: { hip: [2, 62, -3], turn: [-16, -14, 0], head: [-14, 14, 0], jaw: 1, wind: [0, 0], flare: 1.05, phase: 6, scythe: { at: [6, 148, 22], up: [.1, .99, -.12], to: [-1, .1, .25], s: 1.1 }, left: -14, right: -46 },
  slam0: { hip: [-1, 50, 4], turn: [-22, 16, 0], head: [-10, 6, 0], jaw: 1, wind: [6, 0], flare: 1.3, phase: 6.6, scythe: { at: [-6, 78, 52], up: [.04, 1, 0], to: [-1, .02, .3], s: 1.1, bend: .3 }, left: 10, right: -22 },
  slam1: { hip: [-1, 48, 4], turn: [-22, 20, 0], head: [-10, 2, 0], jaw: .8, wind: [16, 0], flare: 1.38, phase: 7.2, scythe: { at: [-6, 76, 52], up: [.04, 1, 0], to: [-1, .02, .3], s: 1.1 }, left: 10, right: -22 },
};

/* ---- 大鎌だけのコマ。原点は、柄を握る位置 ---- */
const held = (up, to, { s = 1, bend = 0, hand = -44, tip = 0 } = {}) => { let R = aimed(up, to); if (tip) R = under(turned(tip, 0, 0), R); return { R, s, bend, at: put([0, 0, 0], R, [0, -hand, 0], s) }; }, polar = (a) => [Math.cos(a * D), Math.sin(a * D), 0];
/** 終焉の大鎌。右奥から頭上を越えて、左下へ振り下ろす。数値は、柄が指す角度（0 が右、90 が真上） */
export const MOON = Object.fromEntries([[2, -.2, 34], [14, -.35, 32], [26, -.5, 30], [40, -.2, 26], [56, .5, 22], [72, 1, 18], [88, 1.3, 14], [104, 1.4, 10], [120, 1.4, 6], [136, 1.2, 3], [152, .9, 0], [168, .6, 0], [184, .2, 0], [198, -.5, 0], [206, -.2, 0], [212, .15, 0]].map(([a, bend, tip], i) => [`cleave${i}`, held(polar(a), polar(a + 90), { bend, tip, s: .94 })]));
/** 紅の大鎌。turn は水平に回る12コマ、rise は右下から左を通って真上へすくい上げる */
const flat = (n, pitch) => { const a = n / 12 * 360 * D, B = turned(0, pitch, 0); return under(B, aimed([Math.cos(a), Math.sin(a), 0], [Math.sin(a), -Math.cos(a), 0])); };
export const BLOOD = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => { const R = flat(i, -64); return [`turn${i}`, { R, s: .6, bend: -.5, at: put([0, 0, 0], R, [0, 26, 0], .6) }]; })),
  ...Object.fromEntries([[-28, .2], [-52, -.4], [-78, -1], [-106, -1.4], [-134, -1.4], [-162, -1.2], [-190, -.9], [-216, -.4], [-240, .2], [-254, .4]].map(([a, bend], i) => [`rise${i}`, held(polar(a), polar(a - 90), { s: .72, bend, hand: -40 })])),
};
/** 冥王が投じて、宙を回る大鎌。原点は柄の中央 */
export const SPIN = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`spin${i}`, { R: flat(-i, -58), s: .86, at: [0, 0, 0], middle: true }]));
