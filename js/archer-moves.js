// アーチャーの動き。1つのスキルに、専用の動きを1つ用意する。書き方の規則は skill-moves.js と同じ
import { RAMP, RAD, ease, dot, glow, thrust, star, ring, rays, beam } from './effects.js';
import { crack, rift, blast } from './arts.js';
import { gleam } from './elem-fx.js';
import { arrow, sight, starbow } from './arts-hunt.js';
import { snd, lift, toss } from './motion.js';
import { gather } from './skill-moves.js';

/** 番えた矢の先端 */
const tip = (u) => [u.cx - 13, u.fy - u.alt - 12];
/** 弓を引き絞る。a は矢の向き。ramp を渡すと、矢に力が宿る */
export async function draw(c, ms, { ramp, a = 180, rate = 1, len = 15 } = {}) {
  const { S, u } = c; u.pose = 'aim'; u.lean = 0; snd('draw', u, { rate }); S.to(u, { lean: -.05, sx: 1.03 }, ms);
  const [C, D] = [Math.cos(a * RAD), Math.sin(a * RAD)]; S.show((g, x, y, k, o, s) => { const [X, Y] = tip(u); arrow(g, X + 1 + (1 - k) * -3 * C * -1, Y + D * 4, k, { a, len, ramp, tail: ramp ? 5 : 0 }, s); }, u, ms);
  if (ramp) { S.show((g, x, y, k) => { const [X, Y] = tip(u); glow(g, X, Y, 6 + k * 13, ramp[2], .8); }, u, ms); gather(S, () => tip(u), ms, ramp, 24, .8); } await S.wait(ms);
}
/** 弦を放す */
export function loose(c, { ramp = RAMP.cut, rate = 1, kick = 4 } = {}) { const { S, u } = c, [x, y] = tip(u); u.pose = 'loose'; u.sx = 1; u.lean = .04; snd('twang', u, { rate }); S.show(ring, [x - 2, y], 200, { r: 11, w: 1.75, ramp }); S.burst(x, y, 5, { a: 180, fan: 60, v: [50, 130], kind: 'streak', len: 6, ramp }); S.to(u, { ax: u.ax + kick }, 60); return [x, y]; }
/** 矢を飛ばす。山なりの場合も、進む向きに合わせて傾ける */
export const fly = (S, from, to, ms, h = 0, o = {}, more) => toss(S, from, to, ms, h, (g, x, y, k, s) => { const a = Math.atan2(to[1] - from[1] - Math.cos(k * Math.PI) * Math.PI * h, to[0] - from[0]) / RAD; arrow(g, x, y, k, { a, ...o }, s); more?.(x, y, k, g, s, a); });
/** 対象に刺さった矢。しばらく震えてから消える */
export const stick = (S, t, dx, dy, a, ms, o = {}) => S.show((g, x, y, k, q, s) => arrow(g, x, y, k, { a: a + Math.sin(s / 14) * 5 * Math.max(0, 1 - s / 160), len: 13, tail: 0, ...o }, s), t, ms, { ox: dx, oy: dy });
/** 矢の命中 */
export function thunk(S, t, x, y, { ramp = RAMP.cut, n = 10, a = 180 } = {}) { S.show(thrust, [x, y], 190, { len: 34, ramp, delay: -30 }); S.show(star, [x, y], 200, { r: 10, points: 4, ramp }); S.burst(x, y, n, { a, fan: 90, v: [50, 170], kind: 'streak', len: 7, ramp }); }

export const ARCHER = {
  /* ==== 狙撃 ==== */
  /** 夜空に巨大な弓の星座が結ばれ、光の矢が地平を貫く */
  async horizon(c) {
    const { S, u } = c, t = c.target(), top = S.top, p = { pull: 0 }; S.to(S, { dim: .92 }, 420); snd('hush', u); u.pose = 'summon'; u.wa = 20; S.to(u, { ax: -10 }, 240); const bx = 246, by = 74;
    S.show((g, x, y, k, o, s) => { const f = Math.min(1, k * 3) * (k > .9 ? (1 - k) * 10 : 1); glow(g, 160, top + 40, 150, '#283c90', .7 * f); for (let i = 0; i < 90; i++) { const X = (i * 73 + s * .004) % 330, Y = top + (i * 41) % (150 - top), b = .5 + .5 * Math.sin(s / 190 + i * 2.3); dot(g, X, Y, (i % 8 ? .6 + b * .6 : 1.9) * f, i % 5 ? '#dce8ff' : '#ffe8a8'); } }, [0, 0], 2900, { under: true }); await S.wait(360);
    for (let i = 0; i < 3; i++) S.wait(i * 130).then(() => snd('gleam', u, { rate: .9 + i * .15, v: .5 })); S.show((g, x, y, k, o, s) => starbow(g, bx, by, k, { h: 150, pull: p.pull }, s), [0, 0], 2300, { delay: 60 }); await S.wait(560); u.pose = 'aim'; snd('draw', u, { rate: .55 }); S.to(p, { pull: 1 }, 700, ease.both); S.to(u, { ax: -4, lean: -.08 }, 700); const at = () => [bx - 22 + p.pull * 34, by]; gather(S, at, 640, RAMP.light, 90, 1); gather(S, at, 640, RAMP.sky, 60, 1);
    S.show((g, x, y, k, o, s) => { const [X, Y] = at(); arrow(g, X - 34, Y, k, { len: 74, w: 7, ramp: RAMP.light, tail: 74 }, s); glow(g, X - 34, Y, 20 + k * 34, '#fffbdc', .9); }, [0, 0], 760); S.show(sight, t, 760, { r: 24, ramp: RAMP.light }); S.during(700, () => S.shake(.5 + p.pull)); await S.wait(760);
    p.pull = 0; u.pose = 'loose'; snd('twang', u, { rate: .6 }); snd('beam', u, { rate: .7 }); S.light('#ffffff', .85, 200); S.stop(90); const y0 = by, a = Math.atan2(t.my - y0, t.cx - bx) / RAD, far = [t.cx + Math.cos(a * RAD) * 260, t.my + Math.sin(a * RAD) * 260]; S.show(beam, [bx - 20, y0], 760, { x1: far[0], y1: far[1], w: 15, ramp: RAMP.light }); S.show(beam, [bx - 20, y0], 700, { x1: far[0], y1: far[1], w: 5, ramp: RAMP.sky, delay: 40 }); S.show(ring, [bx - 26, y0], 460, { r: 60, flat: 1.5, w: 4, ramp: RAMP.sky }); await S.wait(90);
    S.shake(9); S.stop(200); snd('blast', t, { rate: .6 }); S.show(rift, [t.cx, top], 700, { w: 13, ramp: RAMP.light }); S.show(blast, [t.cx, t.my], 760, { r: 62, ramp: RAMP.light }); S.show(rays, [t.cx, t.my], 620, { r: 130, ramp: RAMP.light }); S.show(gleam, [t.cx, t.my], 760, { r: 88, ramp: RAMP.sky, delay: 60 }); S.show(crack, [t.cx, t.fy], 1000, { len: 96, n: 10, w: 4, ramp: RAMP.light, under: true }); for (let i = 0; i < 3; i++) S.show(ring, [t.cx, t.fy], 700, { r: 80 + i * 40, flat: .3, w: 7, under: true, ramp: i % 2 ? RAMP.sky : RAMP.light, delay: i * 80 }); S.burst(t.cx, t.my, 44, { kind: 'plus', v: [70, 300], drag: 1.3, size: [2, 6], ms: [520, 1200], ramp: RAMP.light }); c.hit(0, { heavy: 3, toss: 18 }); await S.wait(820); lift(S); await S.wait(120);
  },
};

