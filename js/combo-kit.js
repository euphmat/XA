// 連続技の部品。間合い、振り、打ち上げ、すれ違い、止めの一撃を、短い関数にまとめる。通常攻撃と、大技以外のスキルで使用する
import { RAMP, TAU, RAD, ease, ring, star } from './effects.js';
import { crack } from './arts.js';
import { stark } from './arts-reaper.js';
import { shockwave } from './arts-epic.js';
import { fang, rip, pierce, clout, coil, wake, saber, scar } from './arts-edge.js';
import { focuslines, shades, converge } from './epic-kit.js';
import { hoist } from './fuse-kit.js';
import { snd, rnd, go, rush } from './motion.js';

export { hoist, converge };
/** 間の長さ。命中の回数が多いほど、次の一撃までを短くする */
export const pace = (n) => Math.max(.6, 1.06 - n * .075);
/** 立ち位置。side が 1 なら敵の右側、-1 なら左側 */
export const post = (t, side = 1, gap = 0) => [Math.max(9, t.cx + side * (t.w * .3 + 11 + gap)), t.fy + 1];
/** 滑るように間合いを移す。ramp を渡すと、駆け抜けた跡が残る。向きは、到着後に敵の側へそろう */
export async function slip(S, u, t, ms, { side = 1, gap = 0, pose = 'run', lean = .22, alt, ramp, w = 7, dy = 0, e = ease.both, name = 'dash', turn = true } = {}) {
  const [x, y] = post(t, side, gap), x0 = u.cx, y0 = u.my; u.pose = pose; u.trail = true; u.lean = lean; if (name) snd(name, u, { rate: 1.15, v: .9 }); if (u.alt < 4) S.dust(x0 + 4 * Math.sign(x0 - x || 1), u.fy, 5);
  if (ramp) S.wait(ms * .4).then(() => S.show(wake, [x0, y0], 300, { x1: x, y1: y + (u.my - u.fy), w, ramp })); await go(S, u, x, y + dy, ms, e, alt === undefined ? {} : { alt }); u.trail = false; u.lean = 0; if (turn) u.flip = side;
}
/** 振りかぶり、a から b まで振り抜く。命中の瞬間に戻る。step は踏み込み */
export async function hew(S, u, a, b, { back = 60, down = 84, lean = .2, step = 6, pose = 'strike', ready = 'ready', name = 'swing', rate = 1, sink = .95, alt } = {}) {
  const d = u.flip || 1; if (back) { u.pose = ready; u.wa = a * .82; S.to(u, { wa: a, lean: -.13, sy: sink, sx: 2 - sink, ax: u.ax + 3 * d }, back, ease.out); await S.wait(back); } else u.wa = a;
  if (name) snd(name, u, { rate }); u.pose = pose; S.to(u, { wa: b, lean, sx: 1, sy: 1, ax: u.ax - step * d, ...(alt === undefined ? {} : { alt }) }, down * 1.5, ease.out); await S.wait(down * .55);
}
/** 太刀筋。使い手の向きに合わせて、左右を反転する */
export const sweep = (S, u, x, y, ms, { from = -62, to = -240, turn = 0, delay = -45, ...o } = {}) => { const m = u.flip < 0; S.show(fang, [x, y], ms, { from: m ? 180 - from : from, to: m ? 180 - to : to, turn: m ? -turn : turn, delay, seed: rnd(0, 9), ...o }); };
/** 一閃 */
export const line = (S, x, y, a, ms = 260, o = {}) => S.show(rip, [x, y], ms, { a, delay: -35, ...o });
export const stab = (S, x, y, a, ms = 240, o = {}) => S.show(pierce, [x, y], ms, { a, delay: -35, ...o });
/** 火花。a の向きへ、扇状に散る */
export const sparks = (S, x, y, a, { n = 10, ramp = RAMP.cut, v = [70, 190], fan = 70, len = 7, gy = 120 } = {}) => S.burst(x, y, n, { a, fan, v, gy, kind: 'streak', len, ramp, ms: [200, 420] });
/** 打撃の閃光 */
export const bang = (S, x, y, r = 26, { a = 180, ramp = RAMP.bash, ms = 280, ...o } = {}) => S.show(clout, [x, y], ms, { r, a, ramp, delay: -20, seed: Math.floor(rnd(1, 9)), ...o });
/** 敵を打ち上げる。上昇の螺旋と、地面の土煙を付ける */
export function launch(S, t, alt = 24, { ramp = RAMP.cut, ms = 120, r = Math.min(34, 12 + t.w * .3), spin = 1 } = {}) { S.show(coil, [t.cx, t.fy - 2], 420, { r, h: t.tall * .9 + alt, n: 1.7, w: 6, ramp, spin }); S.dust(t.cx, t.fy, 8, { v: [20, 80] }); S.show(ring, [t.cx, t.fy], 320, { r: r * 1.5, flat: .3, under: true, ramp }); return hoist(S, t, alt, ms); }
/** 使い手が跳ぶ。頂点の付近で戻る */
export async function leap(S, u, x, y, alt, ms, { pose = 'leap', wa, lean = -.1, name = 'leap' } = {}) { u.pose = pose; if (wa !== undefined) u.wa = wa; u.trail = true; u.lean = lean; if (name) snd(name, u, { rate: 1.1 }); S.dust(u.cx, u.fy, u.alt < 4 ? 7 : 0); S.to(u, { alt }, ms, ease.out); await go(S, u, x, y, ms, ease.out); }
/** 地面を砕く。k は規模（1 で大技の半分程度） */
export function quake(S, x, y, k = 1, { ramp = RAMP.bash, n = 8, a0, fan } = {}) { S.show(crack, [x, y], 760 + 200 * k, { len: 30 + 22 * k, n, w: 3 + k, ramp, under: true, a0, fan }); S.show(shockwave, [x, y], 420, { r: 34 + 34 * k, h: 8 + 6 * k, ramp, flat: .32, w: 5, under: true }); S.dust(x, y, Math.round(10 + 10 * k), { v: [40, 90 + 50 * k] }); S.burst(x, y - 2, Math.round(6 + 8 * k), { a: -90, fan: 120, v: [70, 150 + 60 * k], gy: 420, size: [1.5, 3.5], ms: [320, 620], ramp: RAMP.stone }); S.shake(1.5 + 2.5 * k); }
/** 止めの一瞬。背景を塗り替え、敵と使い手を影絵で表示する。draw で太刀筋を重ねる */
export function still(S, u, x, y, { tone = '#0a1620', color = '#2c6a6c', foe = '#ffffff', hero = '#e8fff6', n = 34, w = 5, r0 = 44, draw } = {}) { if (!S.quiet) S.show(stark, [0, 0], 12, { tone, draw: (g) => { focuslines(g, x, y, 0, { color, n, w, r0 }); shades(S, u)(g, foe, hero); draw?.(g); } }); }
/** 技のたびに、異なる型を順番に選ぶ */
export const turnOf = (u, n) => { u.form = (u.form ?? Math.floor(rnd(0, n))) + 1; return u.form % n; };
/** 手元の光。武器の先に、四方の輝きを灯す */
export const glint = (S, u, len = 14, { r = 11, ramp = RAMP.cut, ms = 200, name = 'gleam' } = {}) => { if (name) snd(name, u, { rate: 1.3, v: .7 }); S.show((g, x, y, q) => star(g, ...S.hand(u, len), q, { r, points: 4, ramp }), u, ms); };
/** 体を回す。ms の間に n 回転し、終了時の向きは side */
export function whirling(S, u, ms, { n = 1, side = u.flip || 1 } = {}) { const t0 = S.T; S.during(ms, () => { const q = Math.min(1, (S.T - t0) / ms); u.flip = q > .96 || Math.cos(q * n * TAU) >= 0 ? side : -side; }); return S.wait(ms).then(() => { u.flip = side; }); }
/** 残像を連れて、一瞬で姿を消し、別の位置に現れる */
export async function blink(S, u, x, y, { ms = 70, alt = 0, ramp = RAMP.volt, side = 1, name = 'warp' } = {}) { const puff = (d) => S.burst(u.cx, u.fy - u.alt - 11, 9, { r: 9, v: [10, 60], ramp, size: [1.5, 3], ms: [180, 360], gy: d }); puff(-60); if (name) snd(name, u, { rate: 1.5, v: .6 }); u.hide = true; await S.wait(ms); Object.assign(u, { ax: x - (u.x + u.dx + u.w / 2), ay: y - u.y, alt, flip: side, hide: false, flashTone: ramp[1], flash: 1 }); S.to(u, { flash: 0 }, 160); puff(40); }
/** 後始末。浮いた敵を下ろし、使い手の姿勢を戻す */
export function rest(S, u, list = []) { for (const t of new Set(list)) if (t.alt > 0) hoist(S, t, 0, 140, ease.in); u.trail = false; if (u.alt > 0) S.to(u, { alt: 0 }, 120, ease.in); S.to(u, { lean: 0, sx: 1, sy: 1 }, 100); }

/* ---- 技の組み立て ---- */
/** 命中を、最初の標的（main）と、その他の標的（more）に分ける */
export const split = (c) => { const t = c.target(), main = [], more = []; for (let i = 0; i < c.count; i++) if (c.target(i)) (c.target(i) === t ? main : more).push(i); return { t, main, more, n: main.length }; };
/** 1回だけ命中を反映する。重ねて呼んでも、2回目以降は何もしない */
export const once = (c, i) => { let done = false; return (o) => { if (!done) { done = true; c.hit(i, o); } }; };
/** 残りの標的へ、余波を続けて届ける。人数が多いほど間隔を短くし、全体の長さを抑える */
export async function spill(c, more, fn, { gap = 74, max = 430, end = 150 } = {}) { if (!more.length) return; const d = Math.min(gap, max / more.length); await Promise.all(more.map(async (i, k) => { await c.S.wait(k * d); await fn(c.target(i), once(c, i), k, i); })); await c.S.wait(end); }
/** 連続技を進める。steps を順に使用し、最後の1撃は end とする。steps が足りない場合は、2つ目以降を繰り返す */
export async function chainOf(c, t, main, steps, end, { gap = 74, q = pace(main.length) } = {}) { const { S, u } = c, n = main.length; for (let k = 0; k < n; k++) { const last = k === n - 1, f = last ? end : steps[k < steps.length ? k : 1 + (k - 1) % Math.max(1, steps.length - 1)] || steps[0]; await f(S, u, t, once(c, main[k]), q, last, n, c, k); if (!last) await S.wait(gap * q); } }
/** (x, y) から見た、相手の向き（度）と距離 */
export const bear = (x, y, X, Y) => [Math.atan2(Y - y, X - x) / RAD, Math.hypot(X - x, Y - y)];
/** 武器に、闘気の大剣をまとわせる。振りの動きに合わせて、光の刃が追従する */
export const arm = (S, u, ms, { len = 70, w = 8, ramp = RAMP.cut, from = 5, wild = 1, id } = {}) => S.show((g, a, b, t, o, s) => { const [x, y] = S.hand(u, from), [x1, y1] = S.hand(u, from + 12); saber(g, x, y, t, { x1, y1, len, w, ramp, wild }, s); }, u, ms, { id });
/** 間合いを詰める。離れているときは走り込み、すでに近いときは滑り込む */
export const close = (S, u, t, { ramp = RAMP.cut, ms = 190 } = {}) => (Math.abs(u.cx - t.cx) > 70 ? rush(S, u, t, { ms }) : slip(S, u, t, 100, { ramp }));
/** 地面を走る衝撃が相手へ届き、足元から噴き上がる */
export async function runner(S, from, t, { ramp = RAMP.bash, w = 5, ms = 110 } = {}) { const [a, len] = bear(from[0], from[1], t.cx, t.fy); S.show(scar, from, 620, { a: Math.atan2((t.fy - from[1]) / .4, t.cx - from[0]) / RAD, len: Math.hypot(t.cx - from[0], (t.fy - from[1]) / .4), w, ramp, seed: Math.round(len) % 9 }); await S.wait(ms); return a; }
/**
 * 剣の型。R は光の色、trim(S, x, y, t) は命中時の飾り（炎や花びらなど）。
 * どの型も (S, u, t, hit, q, last, n) を受け取る
 */
export const swordplay = (R = RAMP.cut, trim = () => {}, { r = 38, heavy = .3 } = {}) => ({
  /** 右上から斬り下ろす */
  async down(S, u, t, hit, q) { const x = t.cx + 6 * u.flip, y = t.my; await hew(S, u, 84, -122, { back: 60 * q, step: 8 }); sweep(S, u, x + 5 * u.flip, y, 330, { r, from: -66, to: -244, w: .6, ramp: R }); sparks(S, x, y + 4, u.flip > 0 ? 150 : 30, { n: 12, ramp: R }); trim(S, x, y, t); hit({ heavy }); },
  /** 下から斬り上げる。敵が浮き上がる */
  async up(S, u, t, hit, q, last) { const x = t.cx + 6 * u.flip, y = t.my; await hew(S, u, -158, 26, { back: 56 * q, lean: -.12, step: 5, sink: .86, alt: 13, rate: 1.12 }); sweep(S, u, x + 5 * u.flip, y - 2, 330, { r, from: 122, to: 292, w: .6, ramp: R }); if (last) hoist(S, t, 9, 90).then(() => hoist(S, t, 0, 130, ease.in)); else launch(S, t, 24, { ramp: R }); sparks(S, x, y - 8, u.flip > 0 ? -115 : -65, { n: 12, ramp: R }); trim(S, x, y, t); hit({ heavy }); S.wait(70).then(() => S.to(u, { alt: 0 }, 120, ease.in)); },
  /** 体を回し、横一文字に薙ぐ */
  async round(S, u, t, hit, q) { const d = u.flip || 1, y = t.my; u.pose = 'ready'; u.wa = 60; S.to(u, { sy: .92 }, 50 * q); await S.wait(50 * q); snd('spin', u, { rate: 1.3 }); u.pose = 'slash2'; u.wa = -88; u.sy = 1; whirling(S, u, 150, { side: d }); S.to(u, { ax: u.ax - 9 * d }, 150, ease.out); S.show(fang, [u.cx - 9 * d, u.my + 2], 360, { r: r + 4, from: d > 0 ? 40 : 140, to: d > 0 ? -230 : 410, flat: .34, w: .6, ramp: R, delay: 20 }); await S.wait(104); sparks(S, t.cx, y, d > 0 ? 180 : 0, { n: 12, ramp: R }); line(S, t.cx, y, 178, 240, { len: 70, w: 3, ramp: R }); trim(S, t.cx, y, t); hit({ heavy }); },
  /** 敵の脇を駆け抜ける */
  async pass(S, u, t, hit, q) { const s = -u.flip; u.pose = 'ready'; u.wa = 74; S.to(u, { sy: .9, lean: -.16, ax: u.ax + 5 * u.flip }, 50 * q); await S.wait(54 * q); u.sy = 1; u.wa = -96; await slip(S, u, t, 74, { side: s, gap: 5, pose: 'strike', ramp: R, w: 9, turn: false, name: 'sweep', alt: t.alt * .45, e: ease.out }); line(S, t.cx, t.my, s > 0 ? 10 : -10, 320, { len: 104 + t.w * .3, w: 4, ramp: R }); sparks(S, t.cx, t.my, s < 0 ? 195 : -15, { n: 14, fan: 50, ramp: R }); trim(S, t.cx, t.my, t); hit({ heavy }); await S.wait(24); u.flip = s; },
  /** 腰だめから、まっすぐ突く */
  async lunge(S, u, t, hit, q) { const d = u.flip || 1, y = t.my - rnd(-5, 7); u.pose = 'ready'; u.wa = -84; S.to(u, { ax: u.ax + 7 * d, lean: -.12 }, 52 * q); await S.wait(56 * q); snd('swing', u, { rate: 1.5 }); u.pose = 'strike'; u.wa = -90; S.to(u, { ax: u.ax - 13 * d, lean: .2 }, 50, ease.out); await S.wait(28); stab(S, t.cx + 4 * d, y, d > 0 ? 180 : 0, 260, { len: 78 + t.w * .3, w: 5, ramp: R }); sparks(S, t.cx - 6 * d, y, d > 0 ? 180 : 0, { n: 9, fan: 40, ramp: R }); trim(S, t.cx, y, t); hit({ heavy }); },
});
