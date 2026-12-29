// アーチャーの動き。1つのスキルに、専用の動きを1つ用意する。書き方の規則は skill-moves.js と同じ
import { RAMP, RAD, ease, dot, glow, cut, thrust, star, ring, rays, circle, orb, flame, spikes, bolt, cloud, pillar, beam, whirl, gust, line } from './effects.js';
import { crack, sunburst, rift, gloom, comet, blast, lance, flake, iceblock, storm } from './arts.js';
import { geyser, slices, gleam, elemHit } from './elem-fx.js';
import { arrow, sight, starbow, rainbow, falcon, jaws, swamp, sigil } from './arts-hunt.js';
import { drawFoe } from './gfx.js';
import { snd, rnd, go, jump, lift, toss } from './motion.js';
import { marks, center, each, gather, aura, petals } from './skill-moves.js';

const right = (l) => [...l].sort((a, b) => b.cx - a.cx);
/** 命中を、敵全体を一巡するごとに分ける */
const rounds = (c) => { const out = []; c.beats.forEach((_, i) => { const t = c.target(i), r = out.at(-1); if (!r || r.some((k) => c.target(k) === t)) out.push([i]); else r.push(i); }); return out; };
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
/** 空から降る矢。(x, y) は着地の位置 */
const falling = (S, x, y, ms, o = {}) => { const a = o.a ?? 112, L = 150; S.show((g, u, v, k, q, s) => { const d = (1 - ease.line(k)) * L; arrow(g, u - Math.cos(a * RAD) * d, v - Math.sin(a * RAD) * d, k, { a, len: 14, ...o }, s); }, [x, y], ms, { delay: o.delay || 0 }); };
/** 仕掛けた罠の位置を返し、地面から取り除く */
function spring(c) { const { S } = c, n = S.traps.findIndex((t) => t.id === c.act.sprung), [t] = n < 0 ? [{ x: 178, y: 118 }] : S.traps.splice(n, 1); return [t.x, t.y]; }

export const ARCHER = {
  /* ==== 狙撃 ==== */
  /** 照準が重なるのを待ち、まっすぐに射抜く */
  async aimshot(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + 3, t.my]; S.to(u, { ax: -7 }, 120); S.show(sight, t, 620, { r: 13, ramp: RAMP.gold }); snd('focus', u, { rate: 1.3, v: .6 }); await draw(c, 360); snd('lock', t, { rate: 1.5 }); await S.wait(70);
    const from = loose(c, { ramp: RAMP.gold }); await fly(S, from, to, 130, 0, { ramp: RAMP.gold, tail: 22, w: 1.75 }); S.stop(50); thunk(S, t, ...to, { ramp: RAMP.gold, n: 14 }); stick(S, t, 3, 0, 180, 420); c.hit(0, { heavy: .7 }); await S.wait(330);
  },
  /** 錐のように回る矢が、体を貫いて背後へ抜ける */
  async pierceshot(c) {
    const { S, u } = c, t = c.target(), y = t.my; S.to(u, { ax: -7 }, 100); await draw(c, 330, { ramp: RAMP.sky }); const from = loose(c, { ramp: RAMP.sky, kick: 8, rate: .85 }), end = [Math.max(-20, t.cx - 110), y + 2]; let hit = false; S.shake(1);
    await fly(S, from, end, 260, 0, { ramp: RAMP.sky, tail: 54, w: 2.5, len: 18 }, (x, v, k, g, s) => { for (let i = 0; i < 3; i++) { const a = s / 18 + i * 2.1; line(g, x + 6 + i * 7, v + Math.sin(a) * 6, x + 14 + i * 7, v + Math.sin(a + .9) * 6, 1.25, RAMP.sky[1]); } if (!hit && x < t.cx + 4) { hit = true; S.stop(80); snd('pierce', t, { v: .8 }); S.show(ring, [t.cx + 5, y], 300, { r: 24, flat: 1.6, ramp: RAMP.sky }); S.show(thrust, [t.cx - 16, y], 320, { len: 74, ramp: RAMP.sky }); S.burst(t.cx - 8, y, 24, { a: 180, fan: 46, v: [90, 260], kind: 'streak', len: 10, ramp: RAMP.sky }); c.hit(0, { heavy: 1 }); } }); if (!hit) c.hit(0); await S.wait(220);
  },
  /** 三段階に絞り込まれる照準を刻み、最後に印を焼き付ける */
  async markprey(c) {
    const { S, u } = c, t = c.target(), R = RAMP.blood; S.to(S, { dim: .5 }, 180); u.pose = 'aim'; S.to(u, { ax: -9, lean: -.05 }, 160); snd('draw', u, { v: .6 }); for (let i = 0; i < 3; i++) { S.show(sight, t, 520 - i * 90, { r: 34 - i * 10, ramp: i < 2 ? RAMP.gold : R, spin: i % 2 ? -1 : 1 }); snd('lock', t, { rate: 1.1 + i * .25 }); await S.wait(150); }
    const from = loose(c, { ramp: R, rate: 1.3, kick: 2 }); await fly(S, from, [t.cx, t.my], 120, 0, { ramp: R, tail: 26, w: 1.5 }); snd('sear', t); S.light('#ff6a5a', .16, 160); S.show((g, x, y, k, o, s) => { const q = ease.back(Math.min(1, k * 5)) * (k > .8 ? (1 - k) * 5 : 1); glow(g, x, y, 24 * q, R[2], .8); for (const r of [15, 9]) for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283; dot(g, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, 2, R[r > 10 ? 2 : 1]); } for (let i = 0; i < 4; i++) { const a = i * 1.5708 + s / 500; line(g, x + Math.cos(a) * 6 * q, y + Math.sin(a) * 6 * q, x + Math.cos(a) * 20 * q, y + Math.sin(a) * 20 * q, 2, R[1]); } disc2(g, x, y, 2.5 * q, '#ffffff'); }, t, 760); S.burst(t.cx, t.my, 14, { v: [30, 100], ramp: R }); c.hit(0); await S.wait(420); lift(S);
  },
  /** 片膝をつき、足元へ低く放って地面に縫い止める */
  async legshot(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + t.w * .16, t.fy - 5]; u.pose = 'kneel'; await S.to(u, { ax: -10 }, 130); u.sy = .84; await draw(c, 260, { a: 172 }); u.sy = .84; const from = loose(c), low = [from[0], from[1] + 4]; await fly(S, low, to, 170, 3, { tail: 0 });
    for (let i = 0; i < 2; i++) { S.show(arrow, [to[0] - 5 + i * 11, t.fy], 900, { a: 130 - i * 22, len: 14, tail: 0 }); } thunk(S, t, ...to, { n: 8 }); S.dust(to[0], t.fy, 9, { v: [20, 70] }); S.show(crack, [to[0], t.fy], 720, { len: 26, n: 5, w: 2, ramp: RAMP.dust, under: true }); snd('rock', t, { v: .5, rate: 1.3 }); S.to(t, { turn: 7, ay: 2 }, 70).then(async () => { await S.wait(170); S.to(t, { turn: 0, ay: 0 }, 200); }); c.hit(0, { heavy: .5 }); await S.wait(420); u.sy = 1;
  },
  /** 音が消え、一筋の光が結ばれた瞬間に決着する */
  async snipe(c) {
    const { S, u } = c, t = c.target(), to = [t.cx, t.my - 2]; S.to(S, { dim: .84 }, 300); u.pose = 'aim'; await S.to(u, { ax: -5, sy: .95 }, 180); snd('hush', u, { v: .7 }); S.show(sight, t, 980, { r: 9, ramp: RAMP.jade }); S.show((g, x, y, k) => { const [X, Y] = tip(u), q = Math.min(1, k * 1.8); line(g, X, Y, X + (to[0] - X) * q, Y + (to[1] - Y) * q, .5 + (k > .8 ? 1 : 0), k > .8 ? '#ffffff' : '#7ce8b8'); }, u, 860); await draw(c, 820, { ramp: RAMP.jade }); S.stop(60);
    const [x, y] = loose(c, { ramp: RAMP.jade, kick: 10, rate: .8 }); S.show(beam, [x, y], 260, { x1: to[0], y1: to[1], w: 4.5, ramp: RAMP.jade }); S.show(ring, [x, y], 300, { r: 22, ramp: RAMP.jade }); await S.wait(110); S.to(S, { dim: .3 }, 40); S.stop(120); S.light('#ffffff', .4, 130); S.shake(4); snd('pierce', t, { rate: .8 }); S.show(cut, to, 420, { a: 180, len: 170, w: 5, ramp: RAMP.jade }); S.show(rays, to, 420, { r: 56, ramp: RAMP.jade }); S.burst(to[0] - 4, to[1], 28, { a: 180, fan: 60, v: [90, 280], kind: 'streak', len: 12, ms: [260, 560], ramp: RAMP.jade }); c.hit(0, { heavy: 1.9 }); await S.wait(430); u.sy = 1; lift(S);
  },
  /** 鼓動が遅くなり、力が弓へ沈み込む */
  async holdbreath(c) {
    const { S, u } = c; S.to(S, { dim: .72 }, 320); u.pose = 'aim'; await S.to(u, { ax: -8 }, 160); snd('draw', u, { rate: .7 }); for (let i = 0; i < 3; i++) { snd('pulse', u, { rate: 1 - i * .14, v: 1 - i * .2 }); S.show((g, x, y, k) => ring(g, x, y, 1 - k, { r: 52 - i * 10, flat: .9, w: 2, ramp: RAMP.gold }), u, 300 + i * 70); S.to(u, { sy: .97, sx: 1.03 }, 90).then(() => S.to(u, { sy: 1, sx: 1 }, 140)); gather(S, () => tip(u), 260 + i * 60, RAMP.gold, 40, 1); await S.wait(270 + i * 70); }
    snd('hush', u); S.show(gleam, tip(u), 620, { r: 30, ramp: RAMP.gold }); S.show(circle, u, 640, { foot: true, under: true, r: 20, ramp: RAMP.gold }); u.flashTone = '#ffe08a'; u.flash = .8; S.to(u, { flash: 0 }, 480); c.hit(0); await S.wait(460); lift(S);
  },
  /** 天へ放った矢が星となり、尾を引いて落ちる */
  async starshot(c) {
    const { S, u } = c, t = c.target(), top = S.top; S.to(S, { dim: .8 }, 280); S.show((g) => { for (let i = 0; i < 46; i++) { const x = (i * 73) % 320, y = top + 6 + (i * 37) % (76 - top), b = .5 + .5 * Math.sin(S.R / 160 + i * 2); dot(g, x, y, i % 6 ? .75 + b * .5 : 1.75, b > .5 ? '#ffffff' : '#a8c8ff'); } }, [0, 0], 1700, { under: true }); S.to(u, { ax: -8, lean: -.3 }, 200); await draw(c, 480, { ramp: RAMP.gold, a: 238 });
    const from = loose(c, { ramp: RAMP.gold }); S.to(u, { lean: -.2 }, 80); snd('leap', u, { rate: 1.5, v: .6 }); const sky = [t.cx + 74, top + 20]; await fly(S, from, sky, 260, 0, { ramp: RAMP.gold, tail: 46 }); snd('gleam', { cx: sky[0] }); S.show(gleam, sky, 520, { r: 46, ramp: RAMP.gold }); S.show(sunburst, sky, 520, { r: 50, ramp: RAMP.gold }); for (let i = 0; i < 7; i++) S.show(star, [sky[0] + rnd(-60, 60), sky[1] + rnd(-10, 40)], 360, { r: 7, points: 4, ramp: RAMP.sky, delay: i * 40 }); S.show(gloom, [t.cx, t.fy], 460, { r: 24, under: true }); await S.wait(330);
    snd('fall', t, { rate: 1.3 }); const a = Math.atan2(t.my - sky[1], t.cx - sky[0]) / RAD; await toss(S, sky, [t.cx, t.my], 210, 0, (g, x, y, k, s) => { comet(g, x, y, k, { r: 8, a, len: 74, ramp: RAMP.gold, rock: false }, s); star(g, x, y, .35, { r: 15, points: 4, ramp: RAMP.gold }); S.grain({ kind: 'plus', x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(10, 60), vy: rnd(-60, 0), size: rnd(2, 5), end: 1, ms: 480, ramp: i2(RAMP.gold, RAMP.sky) }); });
    S.stop(130); S.shake(6); S.light('#fff3c0', .7, 220); S.show(blast, [t.cx, t.my], 560, { r: 44, ramp: RAMP.gold }); S.show(rays, [t.cx, t.my], 460, { r: 84, ramp: RAMP.gold }); for (let i = 0; i < 2; i++) S.show(ring, [t.cx, t.fy], 560, { r: 66 + i * 34, flat: .3, w: 6, under: true, ramp: RAMP.gold, delay: i * 80 }); S.burst(t.cx, t.my, 34, { kind: 'plus', v: [60, 230], drag: 1.6, size: [2, 6], ms: [460, 1000], ramp: RAMP.gold }); c.hit(0, { heavy: 2.4, toss: 14 }); await S.wait(560); lift(S);
  },
  /** 夜空に巨大な弓の星座が結ばれ、光の矢が地平を貫く */
  async horizon(c) {
    const { S, u } = c, t = c.target(), top = S.top, p = { pull: 0 }; S.to(S, { dim: .92 }, 420); snd('hush', u); u.pose = 'summon'; u.wa = 20; S.to(u, { ax: -10 }, 240); const bx = 246, by = 74;
    S.show((g, x, y, k, o, s) => { const f = Math.min(1, k * 3) * (k > .9 ? (1 - k) * 10 : 1); glow(g, 160, top + 40, 150, '#283c90', .7 * f); for (let i = 0; i < 90; i++) { const X = (i * 73 + s * .004) % 330, Y = top + (i * 41) % (150 - top), b = .5 + .5 * Math.sin(s / 190 + i * 2.3); dot(g, X, Y, (i % 8 ? .6 + b * .6 : 1.9) * f, i % 5 ? '#dce8ff' : '#ffe8a8'); } }, [0, 0], 2900, { under: true }); await S.wait(360);
    for (let i = 0; i < 3; i++) S.wait(i * 130).then(() => snd('gleam', u, { rate: .9 + i * .15, v: .5 })); S.show((g, x, y, k, o, s) => starbow(g, bx, by, k, { h: 150, pull: p.pull }, s), [0, 0], 2300, { delay: 60 }); await S.wait(560); u.pose = 'aim'; snd('draw', u, { rate: .55 }); S.to(p, { pull: 1 }, 700, ease.both); S.to(u, { ax: -4, lean: -.08 }, 700); const at = () => [bx - 22 + p.pull * 34, by]; gather(S, at, 640, RAMP.light, 90, 1); gather(S, at, 640, RAMP.sky, 60, 1);
    S.show((g, x, y, k, o, s) => { const [X, Y] = at(); arrow(g, X - 34, Y, k, { len: 74, w: 7, ramp: RAMP.light, tail: 74 }, s); glow(g, X - 34, Y, 20 + k * 34, '#fffbdc', .9); }, [0, 0], 760); S.show(sight, t, 760, { r: 24, ramp: RAMP.light }); S.during(700, () => S.shake(.5 + p.pull)); await S.wait(760);
    p.pull = 0; u.pose = 'loose'; snd('twang', u, { rate: .6 }); snd('beam', u, { rate: .7 }); S.light('#ffffff', .85, 200); S.stop(90); const y0 = by, a = Math.atan2(t.my - y0, t.cx - bx) / RAD, far = [t.cx + Math.cos(a * RAD) * 260, t.my + Math.sin(a * RAD) * 260]; S.show(beam, [bx - 20, y0], 760, { x1: far[0], y1: far[1], w: 15, ramp: RAMP.light }); S.show(beam, [bx - 20, y0], 700, { x1: far[0], y1: far[1], w: 5, ramp: RAMP.sky, delay: 40 }); S.show(ring, [bx - 26, y0], 460, { r: 60, flat: 1.5, w: 4, ramp: RAMP.sky }); await S.wait(90);
    S.shake(9); S.stop(200); snd('blast', t, { rate: .6 }); S.show(rift, [t.cx, top], 700, { w: 13, ramp: RAMP.light }); S.show(blast, [t.cx, t.my], 760, { r: 62, ramp: RAMP.light }); S.show(rays, [t.cx, t.my], 620, { r: 130, ramp: RAMP.light }); S.show(gleam, [t.cx, t.my], 760, { r: 88, ramp: RAMP.sky, delay: 60 }); S.show(crack, [t.cx, t.fy], 1000, { len: 96, n: 10, w: 4, ramp: RAMP.light, under: true }); for (let i = 0; i < 3; i++) S.show(ring, [t.cx, t.fy], 700, { r: 80 + i * 40, flat: .3, w: 7, under: true, ramp: i % 2 ? RAMP.sky : RAMP.light, delay: i * 80 }); S.burst(t.cx, t.my, 44, { kind: 'plus', v: [70, 300], drag: 1.3, size: [2, 6], ms: [520, 1200], ramp: RAMP.light }); c.hit(0, { heavy: 3, toss: 18 }); await S.wait(820); lift(S); await S.wait(120);
  },

  /* ==== 魔弾 ==== */
  /** 矢じりに火を灯し、山なりに放つ */
  async firearrow(c) {
    const { S, u } = c, t = c.target(), to = [t.cx, t.my]; S.to(u, { ax: -7 }, 100); snd('kindle', u); await draw(c, 340, { ramp: RAMP.fire, a: 196 }); const from = loose(c, { ramp: RAMP.fire }); await fly(S, from, to, 260, 18, { ramp: RAMP.fire, tail: 14 }, (x, y) => { for (let i = 0; i < 2; i++) S.grain({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(10, 50), vy: rnd(-40, 0), size: rnd(2, 4.5), end: .5, ms: rnd(200, 420), ramp: RAMP.fire }); });
    S.show(flame, [t.cx, t.fy + 1], 640, { h: t.tall * .7 + 26, w: t.w * .24 + 8 }); S.show(ring, to, 320, { r: 26, ramp: RAMP.fire }); S.burst(...to, 20, { v: [40, 150], gy: 100, ms: [320, 680], ramp: RAMP.fire }); S.light('#ff8a3c', .2, 200); stick(S, t, 2, 0, 190, 380, { ramp: RAMP.fire }); c.hit(0, { heavy: .7 }); await S.wait(360);
  },
  /** 氷の槍と化した矢が、着弾した箇所から凍り付かせる */
  async icearrow(c) {
    const { S, u } = c, t = c.target(), to = [t.cx, t.my]; S.to(u, { ax: -7 }, 100); snd('freeze', u, { v: .4, rate: 1.4 }); await draw(c, 360, { ramp: RAMP.ice }); const from = loose(c, { ramp: RAMP.ice, rate: 1.15 }); await toss(S, from, [to[0] + 8, to[1]], 180, 0, (g, x, y, k, s) => { lance(g, x, y, .5 + k, { len: 34, w: 4 }, s); S.grain({ kind: 'plus', x: x + rnd(0, 16), y: y + rnd(-5, 5), vx: rnd(5, 40), vy: rnd(-10, 20), size: rnd(1.5, 3.5), ms: 420, ramp: RAMP.ice }); });
    snd('shatter', t, { v: .7, rate: 1.2 }); S.show(flake, to, 560, { r: 28 }); S.show(iceblock, [t.cx, t.fy], 460, { w: t.w * .42, h: t.tall * .8 }); S.show(spikes, [t.cx, t.fy], 600, { h: t.tall * .5 + 8, w: t.w * .4, n: 6 }); S.burst(...to, 18, { v: [30, 120], gy: 180, size: [1.5, 3.5], ms: [320, 640], ramp: RAMP.ice }); S.light('#cfeeff', .16, 180); c.hit(0, { heavy: .7 }); await S.wait(460);
  },
  /** 雲を射抜き、敵の数だけ雷を呼び落とす */
  async voltarrow(c) {
    const { S, u } = c, l = marks(c), [mx] = center(l), top = S.top, r = right(l); S.to(S, { dim: .5 }, 200); S.to(u, { ax: -6, lean: -.26 }, 140); await draw(c, 300, { ramp: RAMP.volt, a: 226 }); const from = loose(c, { ramp: RAMP.volt }); await fly(S, from, [mx + 20, top + 18], 210, 0, { ramp: RAMP.volt, tail: 34 }); S.show(storm, [mx, top + 22], 900, { w: 96, lit: 1 }); S.light('#fff8d0', .16, 120); snd('rumble', { cx: mx }, { v: .7 }); await S.wait(240);
    for (const t of r) { snd('thunder', t, { v: .6, rate: 1.2 }); S.show(bolt, [t.cx, t.fy], 420, { w: 2.75, top: top + 24 }); S.show(arrow, [t.cx, t.fy - 2], 320, { a: 90, len: 20, ramp: RAMP.volt, tail: 40 }); S.show(ring, [t.cx, t.fy], 340, { r: 28, flat: .3, under: true, ramp: RAMP.volt }); S.burst(t.cx, t.fy - 3, 12, { a: -90, fan: 160, v: [60, 170], gy: 160, kind: 'streak', len: 7, ramp: RAMP.volt }); S.light('#fff8d0', .16, 110); c.beats.forEach((_, i) => { if (c.target(i) === t) c.hit(i, { heavy: .6 }); }); await S.wait(110); } await S.wait(260); lift(S);
  },
  /** 渦を巻く風の矢が、敵を右から順に貫いて抜ける */
  async windarrow(c) {
    const { S, u } = c, l = right(marks(c)), last = l.at(-1); S.show(whirl, u, 460, { r: 18, ramp: RAMP.wind }); S.to(u, { ax: -8 }, 120); await draw(c, 380, { ramp: RAMP.wind }); const from = loose(c, { ramp: RAMP.wind, kick: 8 }); snd('gale', u, { rate: 1.3 }); let p = from, end = [last.cx - 90, last.my];
    for (const t of [...l, null]) { const to = t ? [t.cx, t.my] : end, d = Math.hypot(to[0] - p[0], to[1] - p[1]); await fly(S, p, to, Math.max(50, d * 1.25), 0, { ramp: RAMP.wind, tail: 26 }, (x, y, k, g, s) => { for (let i = 0; i < 4; i++) { const a = s / 26 + i * 1.57; dot(g, x + 9 + i * 7, y + Math.sin(a) * (4 + i * 2.6), 2.5, RAMP.wind[i % 3]); dot(g, x + 9 + i * 7, y - Math.sin(a) * (4 + i * 2.6), 2, RAMP.wind[1]); } if (Math.random() < .5) S.grain({ kind: 'leaf', x, y, vx: rnd(20, 90), vy: rnd(-50, 50), size: 4, end: 2, ms: 480, ramp: RAMP.wind }); }); p = to; if (!t) break; S.show(slices, to, 380, { r: 20, n: 4 }); S.show(gust, to, 260, { ramp: RAMP.wind }); S.burst(...to, 12, { a: 180, fan: 110, v: [60, 190], kind: 'streak', len: 8, ramp: RAMP.wind }); c.beats.forEach((_, i) => { if (c.target(i) === t) c.hit(i, { heavy: .5 }); }); } await S.wait(160);
  },
  /** 聖なる光の矢が、内に潜む闇を焼き払う */
  async lightarrow(c) {
    const { S, u } = c, t = c.target(), to = [t.cx, t.my]; S.to(S, { dim: .55 }, 220); S.to(u, { ax: -7 }, 120); S.show(sigil, u, 700, { foot: true, under: true, r: 24, ramp: RAMP.light }); snd('toll', u, { rate: 1.6, v: .6 }); await draw(c, 520, { ramp: RAMP.light, len: 18 }); const from = loose(c, { ramp: RAMP.light }); S.light('#fffbdc', .3, 140); await fly(S, from, to, 150, 0, { ramp: RAMP.light, tail: 70, w: 3.5, len: 20 }); S.stop(70); S.shake(2.5); S.show(gleam, to, 620, { r: 46, ramp: RAMP.light }); S.show(sunburst, to, 620, { r: 58, ramp: RAMP.light, alpha: .45 }); S.show(pillar, [t.cx, t.fy], 560, { w: 16, ramp: RAMP.light });
    for (let i = 0; i < 16; i++) S.grain({ kind: 'puff', x: t.cx + rnd(-8, 8), y: t.my + rnd(-12, 12), vx: rnd(-90, 20), vy: rnd(-80, 20), drag: 2, size: rnd(2, 5), end: 0, ms: rnd(400, 760), ramp: RAMP.dark }); S.burst(...to, 18, { kind: 'plus', v: [40, 160], drag: 2, size: [2, 5], ms: [400, 820], ramp: RAMP.light }); c.hit(0, { heavy: 1 }); await S.wait(460); lift(S);
  },
  /** 七つの色の矢を宙に並べ、次々に放つ */
  async sevenarrow(c) {
    const { S, u } = c, n = c.count, el = c.beats.map((b) => b.events[0].elem || 'light'), gone = []; S.to(S, { dim: .5 }, 220); u.pose = 'cast'; await S.to(u, { ax: -8 }, 120); const at = (i) => { const a = (150 + i / Math.max(1, n - 1) * 150) * RAD; return [u.cx + Math.cos(a) * 30 + 2, u.my - 8 + Math.sin(a) * 25]; };
    S.show((g, x, y, k, o, s) => { for (let i = 0; i < n; i++) if (!gone[i] && s > i * 55) { const [X, Y] = at(i); arrow(g, X + Math.sin(s / 130 + i) * 1.5, Y, k, { a: 180, len: 15, ramp: RAMP[el[i]], tail: 4, w: 2 }, s); } }, u, 480 + n * 170); for (let i = 0; i < n; i++) { snd('gleam', u, { rate: .8 + i * .12, v: .35 }); await S.wait(55); } u.pose = 'aim'; await S.wait(150);
    await each(c, 128, async (t, i) => { gone[i] = true; u.pose = i % 2 ? 'aim' : 'loose'; snd('twang', u, { rate: 1 + i * .07, v: .8 }); const to = [t.cx + rnd(-5, 5), t.my + rnd(-6, 6)]; await fly(S, at(i), to, 170, 6 + (i % 3) * 5, { ramp: RAMP[el[i]], tail: 28 }); elemHit(S, t, el[i], .8); S.show(star, to, 220, { r: 11, points: 4, ramp: RAMP[el[i]] }); c.hit(i, { heavy: .3 }); }); await S.wait(320); lift(S);
  },
  /** 弓に光の文字を一つずつ刻む */
  async runebow(c) {
    const { S, u } = c, R = RAMP.light; S.to(S, { dim: .45 }, 200); u.pose = 'aim'; await S.to(u, { ax: -9 }, 140); S.show(sigil, u, 1100, { foot: true, under: true, r: 25, ramp: R }); const at = () => S.hand(u, 0, 1);
    S.show((g, x, y, k, o, s) => { const [X, Y] = at(), q = k > .8 ? (1 - k) * 5 : 1; for (let i = 0; i < 6; i++) { if (s < i * 100) continue; const f = Math.min(1, (s - i * 100) / 160), a = -1.9 + i * .52 + 3.14, r = 13 + (1 - f) * 26, A = X - Math.cos(a - 3.14) * r * .7, B = Y + Math.sin(a - 3.14) * r; glow(g, A, B, 8 * f * q, R[2], .9); line(g, A - 2.2, B - 2.2, A + 2.2, B + (i % 2 ? 2.2 : -1), 1.25 * q, R[0]); line(g, A + 2.2, B - 2.2, A - (i % 3), B + 2.4, 1 * q, R[1]); } }, u, 1050); for (let i = 0; i < 6; i++) { snd('gleam', u, { rate: .9 + i * .13, v: .45 }); await S.wait(100); } snd('ward', u); S.show(gleam, at(), 460, { r: 28, ramp: R }); S.show(ring, at(), 400, { r: 34, ramp: R }); S.burst(...at(), 14, { kind: 'plus', v: [20, 90], drag: 2, size: [2, 4], ms: [360, 700], ramp: R }); aura(S, u, 380, R, 9); c.hit(0); await S.wait(440); lift(S);
  },
  /** 天に開いた三つの陣から、炎、氷、雷の矢が順に降り注ぐ */
  async elemstorm(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), top = S.top, r = rounds(c), K = ['fire', 'ice', 'volt']; S.to(S, { dim: .7 }, 260); S.to(u, { ax: -8, lean: -.28 }, 160); for (let i = 0; i < 3; i++) { await draw(c, i ? 120 : 300, { ramp: RAMP[K[i]], a: 232 }); const from = loose(c, { ramp: RAMP[K[i]], rate: 1 + i * .1 }); const at = [mx + (i - 1) * 62, top + 26 + (i % 2) * 12]; fly(S, from, at, 200, 0, { ramp: RAMP[K[i]], tail: 40 }).then(() => { snd('gleam', { cx: at[0] }, { rate: .8 + i * .2, v: .6 }); S.show(sigil, at, 2100 - i * 160, { r: 38, ramp: RAMP[K[i]] }); S.show(ring, at, 320, { r: 44, flat: .4, ramp: RAMP[K[i]] }); }); await S.wait(60); } u.pose = 'win'; u.wa = 30; await S.wait(300);
    for (let n = 0; n < r.length; n++) { const k = K[n % 3], R = RAMP[k], at = [mx + (n % 3 - 1) * 62, top + 26 + (n % 2) * 12]; snd(['flare', 'freeze', 'thunder'][n % 3], { cx: mx }, { v: .9 }); for (let i = 0; i < 16; i++) { const x = mx + rnd(-92, 92), y = my + rnd(-20, 20), d = i * 13; S.show((g, X, Y, q, o, s) => arrow(g, at[0] + (x - at[0]) * q, at[1] + (y - at[1]) * q, q, { a: Math.atan2(y - at[1], x - at[0]) / RAD, len: 14, ramp: R, tail: 26 }, s), [0, 0], 210, { delay: d }); S.wait(d + 205).then(() => { S.show(star, [x, y], 180, { r: 7, points: 4, ramp: R }); S.burst(x, y, 3, { a: -90, fan: 120, v: [30, 110], ramp: R }); }); }
      await S.wait(210); S.light(R[2], .16, 160); S.shake(2 + n); for (const i of r[n]) { const t = c.target(i); if (n % 3 === 0) S.show(flame, [t.cx, t.fy], 520, { h: t.tall * .7 + 22, w: 11, lit: .3 }); else if (n % 3 === 1) S.show(spikes, [t.cx, t.fy], 520, { h: t.tall * .7 + 12, w: t.w * .4 + 4, n: 7 }); else S.show(bolt, [t.cx, t.fy], 420, { w: 3.5, top }); c.hit(i, { heavy: .5 + n * .4, toss: n === 2 ? 10 : 4 }); await S.wait(45); } await S.wait(150); } await S.wait(380); lift(S);
  },
  /** 虹が空に架かり、七色の波が端から順に敵陣を洗う */
  async rainbow(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), top = S.top, r = rounds(c), K = r.map((q) => c.beats[q[0]].events[0].elem || 'light'), ramps = K.map((k) => RAMP[k]); S.to(S, { dim: .78 }, 320); u.pose = 'aim'; S.to(u, { ax: -8, lean: -.2 }, 200); const at = () => tip(u); S.show((g, x, y, k, o, s) => { const [X, Y] = at(); ramps.forEach((R, i) => { const a = i / ramps.length * 6.283 + s / 200, d = 26 * (1 - k); glow(g, X + Math.cos(a) * d, Y + Math.sin(a) * d, 9, R[2], 1); dot(g, X + Math.cos(a) * d, Y + Math.sin(a) * d, 3, R[1]); }); }, u, 760); snd('draw', u, { rate: .6 }); snd('gather', u); await S.wait(740);
    const from = loose(c, { ramp: RAMP.light, kick: 9, rate: .7 }); S.light('#ffffff', .5, 160); snd('beam', u, { rate: 1.2 }); S.show((g, x, y, k, o, s) => rainbow(g, from[0], from[1], k, { x1: 14, y1: my - 14, h: 112 - top * .55, w: 4.5, ramps }, s), [0, 0], 1500 + r.length * 130); await S.wait(560); u.pose = 'win'; u.wa = 10;
    for (let n = 0; n < r.length; n++) { const R = ramps[n]; snd('gleam', { cx: mx }, { rate: .7 + n * .12, v: .6 }); for (let i = 0; i < 9; i++) falling(S, mx + rnd(-86, 86), my + rnd(-18, 20), 170, { ramp: R, a: 100 + rnd(-12, 12), tail: 44, w: 3, delay: i * 9 }); S.show(ring, [mx, my + 6], 420, { r: 64 + n * 8, flat: .32, w: 4, under: true, ramp: R, delay: 110 }); await S.wait(120); for (const i of r[n]) { const t = c.target(i); S.show(star, [t.cx, t.my], 220, { r: 15, points: 8, ramp: R }); if (n % 2 === 0) elemHit(S, t, K[n], .7); c.hit(i, { heavy: .25 + n * .1, toss: 3 }); await S.wait(14); } await S.wait(58); }
    S.stop(120); S.shake(8); S.light('#ffffff', .8, 240); snd('blast', { cx: mx }, { rate: .7 }); ramps.forEach((R, i) => S.show(ring, [mx, my], 760, { r: 70 + i * 17, flat: .5, w: 6, ramp: R, delay: i * 34 })); S.show(sunburst, [mx, my - 6], 760, { r: 130, ramp: RAMP.light, n: 14, alpha: .5 }); for (let i = 0; i < 46; i++) S.burst(mx, my, 1, { kind: 'plus', v: [60, 290], drag: 1.3, size: [2, 6], ms: [600, 1200], ramp: ramps[i % ramps.length] }); await S.wait(720); lift(S); await S.wait(100);
  },

  /* ==== 狩猟 ==== */
  /** 走りながら、間を置かずに二本を放つ */
  async doubleshot(c) {
    const { S, u } = c; snd('dash', u, { v: .6 }); u.trail = true; u.pose = 'run'; await go(S, u, u.cx - 12, u.fy - 4, 110, ease.both); u.trail = false;
    await each(c, 150, async (t, i) => { u.pose = 'aim'; snd('draw', u, { rate: 1.6, v: .6 }); S.to(u, { alt: i ? 8 : 0 }, 50); await S.wait(58); const from = loose(c, { rate: 1.1 + i * .12 }), to = [t.cx + 3, t.my + (i ? 5 : -5)]; await fly(S, from, to, 130, i ? -5 : 5, { ramp: RAMP.cut, tail: 18, w: 1.25 }); thunk(S, t, ...to, { n: 9 }); stick(S, t, 4, i ? 5 : -5, 180 + (i ? -14 : 12), 360); c.hit(i, { heavy: .2 }); }); S.to(u, { alt: 0 }, 80); await S.wait(240);
  },
  /** 空へ向けた一斉射が、雨となって降る */
  async arrowrain(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); S.to(u, { ax: -6, lean: -.3 }, 130); for (let i = 0; i < 3; i++) { await draw(c, i ? 60 : 190, { a: 240, rate: 1 + i * .3 }); const from = loose(c, { kick: 1, rate: 1 + i * .1 }); for (let k = -1; k <= 1; k++) fly(S, from, [mx + 70 + k * 26, S.top - 20], 210, 0, { tail: 0 }); } await S.wait(230); snd('fall', { cx: mx }, { v: .6, rate: 1.6 }); const T = 420;
    for (let i = 0; i < 28; i++) { const x = mx + rnd(-88, 88), y = my + rnd(-22, 24), d = i / 28 * T; falling(S, x, y, 190, { delay: d, tail: 12, ramp: i % 4 ? undefined : RAMP.cut }); S.wait(d + 188).then(() => { S.show(arrow, [x, y], 420, { a: 112, len: 12, tail: 0 }); S.dust(x, y, 2); }); } await S.wait(230); await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 95); const t = c.target(i); for (let k = 0; k < 3; k++) S.show(cut, [t.cx + rnd(-10, 10), t.my + rnd(-10, 10)], 200, { a: 112, len: 34, w: 2.5, delay: k * 30 }); S.burst(t.cx, t.my, 10, { a: -90, fan: 170, v: [40, 130], kind: 'streak', len: 6 }); c.hit(i, { heavy: .4 }); })); await S.wait(330);
  },
  /** 鉄の罠を放り、足元の草に隠す */
  async snare(c) {
    const { S, u } = c, to = [186, 122]; u.bare = true; u.pose = 'run'; await go(S, u, 214, 118, 190, ease.both); u.pose = 'ready'; await S.to(u, { lean: -.1 }, 90); u.pose = 'kneel'; snd('swing', u, { rate: .8 }); await toss(S, [u.cx - 8, u.my - 4], to, 230, 18, (g, x, y, k, s) => { g.save(); g.translate(x, y); g.rotate(s / 60); jaws(g, 0, 4, .05, { r: 11 }); g.restore(); }); snd('lock', { cx: to[0] }, { rate: .7 }); snd('clang', { cx: to[0] }, { v: .5, rate: 1.3 }); S.dust(...to, 8); c.hit(0); S.show(ring, to, 380, { r: 24, flat: .34, under: true, ramp: RAMP.gold }); S.during(260, () => { if (Math.random() < .6) S.grain({ kind: 'leaf', x: to[0] + rnd(-16, 16), y: to[1] - rnd(2, 16), vy: rnd(8, 26), size: 3.5, end: 2, ms: 420, ramp: RAMP.leaf }); }); await S.wait(380); u.bare = false;
  },
  /** 瓶の毒液を撒き、地面を沼に変える */
  async venomtrap(c) {
    const { S, u } = c, to = [172, 100]; u.bare = true; u.pose = 'ready'; await S.to(u, { ax: -10, lean: -.12 }, 170); snd('cork', u); await S.wait(110); u.pose = 'strike'; S.to(u, { lean: .16, ax: -16 }, 80); snd('swing', u, { rate: .9 }); await toss(S, [u.cx - 9, u.my], to, 300, 30, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 3.5, ramp: RAMP.poison }, s); if (Math.random() < .5) S.grain({ x, y, vy: rnd(10, 30), size: 1.75, ms: 300, ramp: RAMP.poison }); });
    snd('splash', { cx: to[0] }, { rate: .8 }); snd('poison', { cx: to[0] }, { v: .7 }); S.show(swamp, to, 620, { r: 30, under: true }); S.burst(to[0], to[1] - 2, 18, { a: -90, fan: 150, v: [40, 120], gy: 260, size: [1.5, 3], ms: [320, 620], ramp: RAMP.poison }); S.show(cloud, [to[0], to[1] - 6], 640, { r: 15 }); c.hit(0); await S.wait(420); u.bare = false;
  },
  /** 空中で身をひねり、扇状に矢を撒く */
  async scattershot(c) {
    const { S, u } = c, n = c.count; u.pose = 'leap'; snd('leap', u, { rate: 1.3 }); S.dust(u.cx, u.fy, 6); S.to(u, { alt: 34, ax: -14 }, 190); S.show(whirl, u, 260, { r: 15 }); await S.wait(170); S.during(n * 88, () => { u.alt = 34 + Math.sin(S.T / 60) * 1.5; });
    await each(c, 88, async (t, i) => { u.pose = i % 2 ? 'aim' : 'loose'; u.turn = -14 + i * 5; const from = tip(u), to = [t.cx + rnd(-8, 8), t.my + rnd(-9, 9)]; snd('twang', u, { rate: 1.05 + (i % 3) * .12, v: .8 }); S.show(star, from, 130, { r: 8, points: 4 }); for (const d of [-1, 1]) fly(S, from, [to[0] + d * rnd(24, 40), t.fy + rnd(-3, 5)], 170, 0, { tail: 8, len: 12 }).then(() => S.dust(to[0] + d * 30, t.fy, 2)); await fly(S, from, to, 150, 0, { ramp: RAMP.cut, tail: 20, w: 1.25 }); thunk(S, t, ...to, { n: 8 }); c.hit(i, { heavy: .15 }); });
    u.turn = 0; await S.to(u, { alt: 0 }, 120, ease.in); S.dust(u.cx, u.fy, 6); u.pose = 'kneel'; await S.wait(200);
  },
  /** 口笛に応えた鷹が、二度にわたって空から襲いかかる */
  async falcon(c) {
    const { S, u } = c, t = c.target(), size = 1.35; u.bare = true; u.pose = 'summon'; await S.to(u, { ax: -8 }, 120); snd('screech', u, { v: .8 }); S.show(ring, [u.cx - 4, u.my - 12], 300, { r: 16, ramp: RAMP.wind }); await S.wait(200); u.pose = 'cast'; const fall = async (from, mid, to, i) => { const p = { u: 0 }, a = Math.atan2(mid[1] - from[1], mid[0] - from[0]) / RAD, b = Math.atan2(to[1] - mid[1], to[0] - mid[0]) / RAD, flip = to[0] > from[0]; let hit = false; snd('wings', { cx: from[0] }, { rate: 1.4 });
      S.show((g, x, y, k, o, s) => { const q = p.u < .5 ? p.u * 2 : p.u * 2 - 1, A = p.u < .5 ? from : mid, B = p.u < .5 ? mid : to, X = A[0] + (B[0] - A[0]) * q, Y = A[1] + (B[1] - A[1]) * q, n = p.u < .5 ? a : b; g.save(); if (flip) { g.translate(X, 0); g.scale(-1, 1); g.translate(-X, 0); } falcon(g, X, Y, k, { size, a: flip ? 180 - n : n, lit: RAMP.wind }, s); g.restore(); if (Math.random() < .7) S.grain({ kind: 'streak', len: 10, x: X + rnd(-6, 6), y: Y + rnd(-6, 6), vx: (A[0] - B[0]) * .8, vy: (A[1] - B[1]) * .8, size: 1, ms: 220, ramp: RAMP.wind }); }, [0, 0], 430);
      S.to(p, { u: .5 }, 215, ease.in).then(() => { hit = true; S.stop(50); S.show(slices, mid, 360, { r: 22, n: 3 }); for (let k = -1; k <= 1; k++) S.show(cut, [mid[0] + k * 6, mid[1]], 260, { a: flip ? 50 : 130, len: 42, w: 3, ramp: RAMP.wind, delay: k * 16 }); for (let k = 0; k < 5; k++) S.grain({ kind: 'leaf', x: mid[0], y: mid[1], vx: rnd(-60, 60), vy: rnd(-70, -10), gy: 60, drag: 1, size: 4.5, end: 3, ms: 700, ramp: ['#fff6dc', '#d8a860', '#8c5a34'] }); c.hit(i, { heavy: .5 }); S.to(p, { u: 1 }, 215, ease.out); }); await S.wait(430); return hit; };
    await fall([t.cx + 130, S.top + 6], [t.cx, t.my], [t.cx - 120, t.my - 66], 0); if (c.count > 1) await fall([t.cx - 120, S.top + 24], [t.cx, t.my + 3], [t.cx + 120, S.top + 34], 1); for (let i = 2; i < c.count; i++) c.hit(i); await S.wait(160); u.bare = false;
  },
  /** 樽を転がし、導火線に火を付けて退く */
  async blastrap(c) {
    const { S, u } = c, to = [180, 140]; u.bare = true; u.pose = 'run'; await go(S, u, 206, 134, 200, ease.both); u.pose = 'kneel'; snd('hoof', u, { rate: .8, v: .7 }); await S.wait(70); c.hit(0); S.dust(...to, 6); snd('spark', { cx: to[0] }, { v: .6 }); S.during(460, () => { S.grain({ kind: 'streak', len: 5, x: to[0] + 1.5, y: to[1] - 7, vx: rnd(-60, 60), vy: rnd(-80, 0), gy: 180, size: 1, ms: 220, ramp: RAMP.volt }); S.grain({ x: to[0] + 1.5, y: to[1] - 7, vy: rnd(-40, -10), size: 2.5, end: .5, ms: 260, ramp: RAMP.fire }); }); await S.wait(200); u.pose = 'leap'; snd('evade', u); u.flip = -1; await jump(S, u, 236, u.y, 230, 16); u.flip = 1; S.dust(u.cx, u.fy, 5); await S.wait(120); u.bare = false;
  },
  /** 空を覆う陣から、途切れることのない矢の嵐が落ちる */
  async arrowstorm(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), top = S.top, r = rounds(c), at = [mx + 14, top + 24], R = RAMP.jade; S.to(S, { dim: .66 }, 260); S.to(u, { ax: -8, lean: -.28 }, 180); S.show(sigil, u, 1000, { foot: true, under: true, r: 27, ramp: R }); await draw(c, 460, { ramp: R, a: 236, rate: .8 }); const from = loose(c, { ramp: R, kick: 7 }); await fly(S, from, at, 190, 0, { ramp: R, tail: 50, w: 3 }); snd('gleam', { cx: mx }); const T = r.length * 180 + 260; S.show(sigil, at, T + 260, { r: 96, flat: .24, ramp: R, n: 14 }); S.show(ring, at, 420, { r: 110, flat: .26, ramp: R }); await S.wait(200); u.pose = 'summon'; u.wa = 10; snd('fall', { cx: mx }, { rate: 1.4 });
    S.during(T, () => { for (let i = 0; i < 3; i++) { const x = mx + rnd(-100, 100), y = my + rnd(-26, 28), x0 = at[0] + (x - mx) * .8; S.show((g, X, Y, k, o, s) => arrow(g, x0 + (x - x0) * k, at[1] + (y - at[1]) * k, k, { a: Math.atan2(y - at[1], x - x0) / RAD, len: 13, tail: 24, w: 1.5, ramp: i ? R : RAMP.cut }, s), [0, 0], 170); if (i === 0) S.wait(168).then(() => { S.show(arrow, [x, y], 260, { a: 96, len: 11, tail: 0 }); S.dust(x, y, 1); }); } S.shake(1.1); });
    await S.wait(170); for (let n = 0; n < r.length; n++) { for (const i of r[n]) { const t = c.target(i); S.show(cut, [t.cx + rnd(-9, 9), t.my + rnd(-9, 9)], 190, { a: 98 + rnd(-10, 10), len: 48, w: 3.5, ramp: R }); S.burst(t.cx, t.my, 8, { a: -90, fan: 200, v: [50, 160], kind: 'streak', len: 7, ramp: R }); c.hit(i, { heavy: n === r.length - 1 ? 1.3 : .2, toss: 4 }); await S.wait(26); } await S.wait(100); } await S.wait(420); lift(S);
  },
  /** 霊の猟犬の群れを率い、風となって敵陣を駆け抜ける */
  async wildhunt(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), r = rounds(c), T = 620 + r.length * 190; S.to(S, { dim: .8 }, 320); u.pose = 'summon'; u.wa = 0; S.to(u, { ax: -8 }, 160); snd('howl', u, { rate: .9 }); for (let i = 0; i < 3; i++) S.show(ring, [u.cx - 6, u.my - 12], 520, { r: 40 + i * 34, w: 3, ramp: RAMP.wind, delay: i * 120 }); S.show((g, x, y, k) => { const q = Math.sin(Math.PI * Math.min(1, k * 1.05)) ** .4; glow(g, 262, S.top + 46, 74, '#a8f0c0', .4 * q); glow(g, 262, S.top + 46, 40, '#e8fff0', .8 * q); }, u, T + 500, { under: true }); await S.wait(520);
    const pack = Array.from({ length: 11 }, (_, i) => ({ y: 84 + (i * 23) % 60, d: i * 74 + (i % 3) * 20, v: .92 + (i % 4) * .08, id: i % 5 === 2 ? 'spirit.fenrir' : 'wolf' })); snd('gale', { cx: 260 }, { rate: .8 }); snd('hoof', { cx: 260 }, { rate: .8 }); S.show((g, x, y, k, o, s) => { for (const p of pack) { const X = 350 - (s - p.d) * .5 * p.v; if (X < -60 || X > 350) continue; const a = g.globalAlpha, hop = Math.abs(Math.sin(s / 95 + p.d)) * 7, Y = p.y - hop, n = p.id === 'wolf' ? 24 : 37; for (const [dx, al] of [[26, .16], [13, .3], [0, .78]]) { g.save(); g.globalAlpha = a * al; g.translate(X + dx, Y); g.scale(-1, 1); drawFoe(g, p.id, -n, 0, { tone: dx ? '#5fe0a8' : '#c8ffe0', t: s * 3 + p.d, pose: 'hit' }); g.restore(); } g.globalAlpha = a; glow(g, X, Y - 10, 24, '#5fe0a8', .55); } }, [0, 0], T + 300);
    S.during(T, () => { S.shake(1); for (let i = 0; i < 2; i++) S.grain({ kind: Math.random() < .3 ? 'leaf' : 'streak', len: 15, x: rnd(120, 340), y: rnd(40, 150), vx: rnd(-420, -240), vy: rnd(-20, 20), size: rnd(1, 4), ms: rnd(300, 560), ramp: RAMP.wind }); }); u.pose = 'leap'; u.trail = true; u.trailTone = '#a8f0c0'; await S.wait(260); go(S, u, 206, 108, 300, ease.both); await S.wait(200); u.trail = false;
    for (let n = 0; n < r.length; n++) { snd('slice', { cx: mx }, { rate: .9 + n * .08 }); u.pose = n % 2 ? 'aim' : 'loose'; if (n % 2 === 0) snd('twang', u, { v: .6 }); for (const i of r[n]) { const t = c.target(i); S.show(n % 2 ? slices : cut, [t.cx, t.my], 280, n % 2 ? { r: 24, n: 4 } : { a: 172 + rnd(-14, 14), len: 74, w: 4, ramp: RAMP.wind }); S.burst(t.cx, t.my, 8, { a: 180, fan: 80, v: [80, 230], kind: 'streak', len: 9, ramp: RAMP.wind }); c.hit(i, { heavy: n === r.length - 1 ? 1.8 : .4, toss: 8 }); await S.wait(32); } await S.wait(94); } S.light('#e4ffd0', .4, 240); S.show(ring, [mx, my], 620, { r: 130, flat: .34, w: 6, under: true, ramp: RAMP.wind }); petals(S, 460, [0, 320, 30, 150], RAMP.wind); await S.wait(560); lift(S);
  },

  /* ---- 罠の作動 ---- */
  /** 鉄の歯が足を捕らえ、その場に引き留める */
  async snare_go(c) {
    const { S } = c, t = c.target(), [x, y] = spring(c); snd('lock', t, { rate: 1.4 }); await S.to(t, { ax: Math.min(26, Math.max(0, x - t.cx) * .3) }, 150); S.show((g, X, Y, k, o, s) => jaws(g, X, Y, k, { r: 21 }), [t.cx + 2, t.fy + 2], 820); S.show(line2, [x, y], 260, { x1: t.cx, y1: t.fy }); await S.wait(90); S.stop(80); S.shake(2.4); snd('clang', t, { rate: .8 }); S.show(star, [t.cx, t.fy - 6], 260, { r: 20 }); S.burst(t.cx, t.fy - 6, 16, { v: [50, 170], gy: 260, kind: 'streak', len: 6, ramp: RAMP.volt }); S.dust(t.cx, t.fy, 8); c.hit(0, { heavy: .9 }); await S.wait(440); S.to(t, { ax: 0 }, 160);
  },
  /** 沼が一気に広がり、毒の泡が弾ける */
  async venomtrap_go(c) {
    const { S } = c, l = marks(c), [mx, my] = center(l); const [x, y] = spring(c); snd('poison', { cx: x }); const p = { u: 0 }; S.to(p, { u: 1 }, 260); S.show((g, X, Y, k, o, s) => swamp(g, x + (mx - x) * p.u, y + (my - y) * p.u, k, { r: 30 + p.u * 66 }, s), [0, 0], 1200, { under: true }); S.during(760, () => { S.grain({ kind: 'bubble', x: mx + rnd(-90, 90), y: my + rnd(-20, 24), vy: rnd(-56, -22), size: rnd(1.5, 4), ms: rnd(460, 860), ramp: RAMP.poison, wave: 6 }); }); await S.wait(290);
    await each(c, 105, (t, i) => { snd('splash', t, { rate: .8 + i * .06, v: .7 }); S.show(geyser, [t.cx, t.fy + 1], 560, { h: t.tall * .8 + 12, w: 7, ramp: RAMP.poison }); S.show(cloud, t, 620, { r: 17 }); c.hit(i, { heavy: .4 }); }); await S.wait(420);
  },
  /** 導火線が尽き、爆風が敵陣を呑み込む */
  async blastrap_go(c) {
    const { S } = c, l = marks(c), [mx, my] = center(l), [x, y] = spring(c); snd('spark', { cx: x }); S.show((g, X, Y, k) => { const q = Math.sin(k * 34) > 0 ? 1 : .4; glow(g, x, y - 4, 24 * q, '#ff5a3c', 1); star(g, x, y - 9, k, { r: 9, points: 4, ramp: RAMP.fire }); }, [0, 0], 300); await S.wait(290); S.stop(110); S.shake(6); S.light('#ffd890', .6, 200); snd('blast', { cx: x }, { rate: .75 }); S.show(blast, [x, y - 6], 620, { r: 40 }); S.show(crack, [x, y], 900, { len: 90, n: 9, w: 4, under: true }); for (let i = 0; i < 2; i++) S.show(ring, [x, y], 560, { r: 96 + i * 40, flat: .32, w: 6, under: true, ramp: RAMP.fire, delay: i * 70 }); for (let i = 0; i < 14; i++) S.grain({ x, y: y - 6, vx: rnd(-200, 100), vy: rnd(-240, -80), gy: 460, size: rnd(2.5, 5), end: 2, ms: rnd(500, 900), ramp: RAMP.wood }); await S.wait(90);
    await each(c, 85, (t, i) => { snd('blast', t, { v: .6, rate: 1.1 + i * .08 }); S.show(blast, [t.cx, t.my], 520, { r: 30 }); S.show(flame, [t.cx, t.fy], 640, { h: t.tall * .7 + 26, w: 12, lit: .3 }); c.hit(i, { heavy: 1.2, toss: 16 }); }); S.burst(mx, my, 24, { a: -90, fan: 170, v: [60, 220], gy: 200, size: [2, 4.5], ms: [460, 900], ramp: RAMP.fire }); await S.wait(480);
  },
};
function disc2(g, x, y, r, k) { g.fillStyle = k; for (let j = -r; j <= r; j += .5) { const w = Math.sqrt(Math.max(0, r * r - j * j)); g.fillRect(x - w, y + j, w * 2, .5); } }
function i2(a, b) { return Math.random() < .6 ? a : b; }
function line2(g, x, y, t, { x1, y1 }) { const k = Math.min(1, t * 3); line(g, x, y, x + (x1 - x) * k, y + (y1 - y) * k, 2.25, '#1c1a26'); for (let i = 0; i < 9 * k; i++) dot(g, x + (x1 - x) * i / 9, y + (y1 - y) * i / 9, 2, i % 2 ? '#c8d4e6' : '#7c88a4'); }

/** 通常攻撃。歩みを止めずに、一本の矢を放つ */
export async function bowPlain(c, i) { const { S, u } = c, t = c.target(i), to = [t.cx + 3, t.my + (i % 2 ? 4 : -2)]; S.to(u, { ax: i || c.chain ? u.ax : -7 }, 90); await draw(c, i || c.chain ? 120 : 210, { rate: 1.2 }); const from = loose(c); await fly(S, from, to, 140, 4, { tail: 10, ramp: RAMP.cut, w: 1 }); thunk(S, t, ...to, { n: 8 }); stick(S, t, 4, to[1] - t.my, 176, 300); c.hit(i); }
