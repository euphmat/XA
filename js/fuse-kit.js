// 合体技の動きに共通の部品。元の2つの技の特徴を1つの流れにまとめるため、体の運び、剣の光、敵の吹き飛びなどを、短い関数にまとめる
import { SKILLS } from './data.js';
import { RAMP, TAU, ease, cut, arc, star, ring, line, dot, glow } from './effects.js';
import { crack, crescent } from './arts.js';
import { perform } from './score.js';
import { snd, rnd, go, reach } from './motion.js';

/** 技の譜面を再生する */
export const open = (c, more) => { const s = SKILLS[c.act.skill]; return perform(c, { score: s.score, ready: s.ready, rest: s.rest, ...more }); };
/** 大きな敵ほど、浮き上がる高さを小さくする */
export const light = (t) => (t.big ? .3 : t.w > 50 ? .6 : 1);
/** 敵を持ち上げる、または落とす */
export const hoist = (S, t, alt, ms = 90, e = ease.out) => S.to(t, { alt: alt * light(t) }, ms, e);
/** 武器を a から b まで振る。lean は体の傾き */
export function slash(S, u, a, b, ms = 80, { lean = .16, pose = 'strike', name = 'swing', rate = 1.1 } = {}) { u.pose = pose; u.wa = a; if (name) snd(name, u, { rate, v: .8 }); return S.to(u, { wa: b, lean }, ms, ease.out); }
/** 力をためる構え。体を沈め、手元の一点が光る */
export function coil(S, u, ms, { ramp = RAMP.cut, wa = 62, pose = 'ready', sy = .9, ax = 6, len = 14, r = 12 } = {}) {
  u.pose = pose; S.to(u, { wa, sy, lean: -.14, ax: u.ax + ax }, Math.min(ms, 170), ease.out); S.during(ms, () => { if (Math.random() > .8) return; const [x, y] = S.hand(u, len), a = rnd(0, TAU); S.grain({ x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, vx: -Math.cos(a) * 95, vy: -Math.sin(a) * 95, ms: 200, size: 2, ramp }); });
  return S.wait(Math.max(0, ms - 90)).then(() => { S.show((g, x, y, q) => star(g, ...S.hand(u, len), q, { r, points: 4, ramp }), u, 200); snd('gleam', u, { rate: 1.3, v: .7 }); return S.wait(90); });
}
/** 対象の右側へ、地面をけって移動する */
export async function dash(S, u, t, ms, { gap = 0, pose = 'run', lean = .18, dy = 1 } = {}) { const [x] = reach(u, t, gap); u.pose = pose; u.trail = true; u.lean = lean; snd('dash', u, { rate: 1.1 }); S.dust(u.cx + 4, u.fy, 5); await go(S, u, x, t.fy + dy, ms, ease.both); u.trail = false; u.lean = 0; }
/** 大地を打つ衝撃。亀裂、輪、土煙 */
export function impact(S, x, y, { r = 60, ramp = RAMP.bash, len = 46, n = 8, dust = 14, a0, fan } = {}) { S.show(crack, [x, y], 900, { len, n, w: 4, ramp, under: true, a0, fan }); S.show(ring, [x, y], 460, { r, flat: .32, w: 5, ramp, under: true }); if (dust) S.dust(x, y, dust, { v: [30, 120] }); }
/** 太刀筋。鋭い線と、三日月の光を重ねる */
export function gash(S, x, y, a, { len = 60, w = 4, ramp = RAMP.cut, r = 26, arcs = true, ms = 260 } = {}) { S.show(cut, [x, y], ms, { a, len, w, ramp, delay: -45 }); if (arcs) S.show(crescent, [x + 5, y], ms * .8, { r, w: r * .4, ramp, delay: -40 }); }
/** 地を走る力。from から to まで、土煙と光が ms の間に進む */
export function runner(S, from, to, ms, ramp, { size = 4, h = 12 } = {}) { S.during(ms, (q) => { const x = from[0] + (to[0] - from[0]) * q, y = from[1] + (to[1] - from[1]) * q; for (let i = 0; i < 2; i++) S.grain({ x: x + rnd(-4, 4), y: y + rnd(-2, 2), vx: rnd(-20, 20), vy: rnd(-h * 9, -h * 2), gy: 180, size: rnd(1.5, size), end: .5, ms: rnd(200, 380), ramp }); }); }
/** 残像。u の動きに、色の付いた尾を付ける */
export const streaks = (S, u, ms, ramp, n = 1) => S.during(ms, () => { for (let i = 0; i < n; i++) { const [x, y] = S.hand(u, rnd(4, 18)); S.grain({ x, y, vx: rnd(-10, 26), vy: rnd(-40, 6), size: rnd(1.5, 3.2), end: .5, ms: rnd(160, 340), ramp }); } });
/** 手元から伸びる光の剣。p.v が長さ */
export function blade(S, u, p, ms, ramp, w = 5) { S.show((g, x0, y0, q, o, s) => { const len = p.v; if (len < 2) return; const [x, y] = S.hand(u, 5), [X, Y] = S.hand(u, 5 + len), f = 1 + Math.sin(s / 28) * .14; glow(g, (x + X) / 2, (y + Y) / 2, len * .6 + 6, ramp[2], .45); for (const [m, c] of [[1.15, 2], [.68, 1], [.3, 0]]) for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1.3) / 12, T = Math.min(1, (1 - a) * 2.6) ** .7; line(g, x + (X - x) * a, y + (Y - y) * a, x + (X - x) * Math.min(1, b), y + (Y - y) * Math.min(1, b), Math.max(.6, w * f * m * T), ramp[c]); } dot(g, X, Y, w * .22, ramp[0]); }, u, ms); }
/** 弧の太刀筋。手元からの大振りに使用する */
export const sweepArc = (S, u, t, { from = -95, to = -260, r = 34, w = 14, ramp = RAMP.cut, ms = 300, delay = -90, dx = 8, dy = -2 } = {}) => S.show(arc, [t.cx + dx + 5, t.my + dy], ms, { r, from, to, w, ramp, delay });
