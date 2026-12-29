// スキルごとの動き（基本の技は moves.js）。c は moves.js の playTurn が渡す、行動1回分の情報
import { RAMP, ease, glow, cut, star, ring, circle, flame, beam } from './effects.js';
import { crack, sunburst, rift, blast, sun } from './arts.js';
import { snd, rnd, go, jump, chant, release, lift } from './motion.js';

export const PARTY = [242, 110]; // 前衛の中央
/** 対象の一覧（重複を除く）と、その中央の足元 */
export const marks = (c) => [...new Set(c.beats.map((_, i) => c.target(i)))].filter(Boolean);
export const center = (l) => [l.reduce((n, t) => n + t.cx, 0) / l.length, l.reduce((n, t) => n + t.fy, 0) / l.length];
export const each = (c, gap, fn) => Promise.all(c.beats.map(async (_, i) => { await c.S.wait(i * gap); await fn(c.target(i), i); }));
/** 前衛の味方。隊に効果を及ぼす演出は、前衛を対象とする */
export const allies = (S) => S.front().filter((a) => a.hp > 0);
/** 手元に光を集める */
export const gather = (S, at, ms, ramp, r = 24, p = .8) => S.during(ms, () => { if (Math.random() > p) return; const [x, y] = at(), a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.6, vy: -Math.sin(a) * r * 3.6, ms: 260, size: 2, ramp }); });
/** 体から立ち上る闘気 */
export const aura = (S, u, ms, ramp, w = 11) => S.during(ms, () => { for (let i = 0; i < 2; i++) S.grain({ x: u.cx + rnd(-w, w), y: u.fy - u.alt + rnd(-3, 3), vx: rnd(-6, 6), vy: rnd(-95, -40), size: rnd(1.5, 3.5), end: .5, ms: rnd(240, 480), ramp }); });
/** 風に舞う花びら。範囲は [x0, x1, y0, y1] */
export const petals = (S, ms, [x0, x1, y0, y1], ramp = RAMP.pink, o = {}) => S.during(ms, () => { if (Math.random() < (o.p || .8)) S.grain({ kind: 'leaf', x: rnd(x0, x1), y: rnd(y0, y1), vx: rnd(-46, -8), vy: rnd(4, 30), wave: 26, size: rnd(3.5, 6), end: 3, ms: rnd(700, 1200), ramp, ...o }); });

export const ARTS = {
  /* ==== 剣士：剛剣 ==== */
  /** 天を衝く光の剣を振り下ろし、天地を分かつ */
  async heaven(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .78 }, 260); snd('rumble', u); u.pose = 'win'; u.wa = 0; await go(S, u, 206, u.y, 240, ease.both); u.shake = .6; S.show(sunburst, u, 1000, { r: 74, ramp: RAMP.gold }); S.show(circle, u, 1000, { foot: true, under: true, r: 24, ramp: RAMP.gold }); aura(S, u, 860, RAMP.gold, 14); gather(S, () => S.hand(u, 16), 520, RAMP.gold, 42, 1);
    const p = { h: 8, a: 0 }; S.show((g, x, y, k, o, s) => { const [X, Y] = S.hand(u, 9), a = p.a * Math.PI / 180; beam(g, X, Y, .4, { x1: X + Math.sin(a) * p.h, y1: Y - Math.cos(a) * p.h, w: 9, ramp: RAMP.gold, lit: .22 }, s); }, u, 1130); await S.wait(240); snd('gather', u); S.to(p, { h: 170 }, 380, ease.in); S.shake(2); await S.wait(520);
    snd('gale', u, { rate: .8 }); u.shake = 0; u.pose = 'strike'; S.to(u, { wa: -112, lean: .2 }, 130, ease.in3); S.to(p, { a: -112 }, 130, ease.in3); await S.wait(140); S.show(rift, [t.cx, S.top], 900, { w: 12 }); S.light('#ffffff', .85, 260); S.stop(180); S.shake(7); S.show(crack, [t.cx, t.fy], 900, { len: 90, n: 9, ramp: RAMP.gold, w: 4, under: true }); c.hit(0, { heavy: 2.6 }); await S.wait(60);
    S.show(ring, [t.cx, t.fy], 620, { r: 96, flat: .3, under: true, ramp: RAMP.gold, w: 6 }); S.show(cut, [t.cx, t.my - 10], 520, { a: 90, len: 170, w: 7, ramp: RAMP.gold }); S.dust(t.cx, t.fy, 20, { v: [30, 110] }); S.burst(t.cx, t.my, 40, { v: [60, 240], ramp: RAMP.gold, kind: 'streak', len: 11, ms: [300, 720] }); S.during(600, () => { if (Math.random() < .7) S.grain({ x: t.cx + rnd(-44, 44), y: t.fy + rnd(-4, 6), vy: rnd(-120, -40), size: rnd(1.5, 3.5), ms: rnd(400, 760), ramp: RAMP.gold }); }); await S.wait(560); lift(S); await S.wait(160);
  },

  /* ==== 剣士：疾風 ==== */
  /** 姿を消し、無数の太刀筋だけが走る。納刀と同時に、すべての傷が開く */
  async shadowless(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), per = Math.max(1, l.length); S.to(S, { dim: .72 }, 200); snd('focus', u, { rate: 1.3 }); u.pose = 'ready'; u.wa = 80; await S.to(u, { ax: -8, sy: .88, lean: -.14 }, 240); S.show(star, S.hand(u, 16), 240, { r: 13, points: 4, ramp: RAMP.jade }); await S.wait(190); snd('evade', u); S.burst(u.cx, u.my, 16, { v: [40, 130], kind: 'streak', len: 9, ramp: RAMP.jade }); S.show(cut, [(u.cx + mx) / 2, (u.my + my - 14) / 2], 260, { a: 176, len: u.cx - mx + 60, w: 3, ramp: RAMP.jade }); u.hide = true; u.sy = 1; u.lean = 0; await S.wait(130);
    S.during(80 * c.count + 160, () => { if (Math.random() < .55) S.show(cut, [mx + rnd(-64, 64), my - 14 + rnd(-34, 26)], 220, { a: rnd(0, 180), len: rnd(70, 150), w: rnd(1, 2.5), ramp: Math.random() < .3 ? RAMP.cut : RAMP.jade }); });
    for (let i = 0; i < c.count; i++) { const t = c.target(i); S.show(cut, [t.cx, t.my], 260, { a: 20 + (i * 67) % 160, len: 62, w: 3.5, ramp: RAMP.jade, delay: -30 }); if (Math.random() < .7) S.burst(t.cx, t.my, 6, { v: [60, 170], kind: 'streak', len: 8, ramp: RAMP.jade }); c.hit(i, { heavy: .1 }); await S.wait((i + 1) % per ? 36 : 88); }
    await S.wait(120); go(S, u, mx - 62, my + 4, 1); u.flip = 1; u.hide = false; u.pose = 'ready'; u.wa = 60; S.dust(mx - 62, my + 4, 8); await S.wait(260); snd('lock', u); u.wa = 100; S.show(star, [u.cx + 5, u.my], 260, { r: 10, points: 4 }); await S.wait(110); snd('gale', u); for (const t of l) { S.show(cut, [t.cx, t.my], 420, { a: 45, len: 78, w: 5, ramp: RAMP.jade }); S.show(cut, [t.cx, t.my], 420, { a: 135, len: 78, w: 5, ramp: RAMP.jade }); S.burst(t.cx, t.my, 18, { v: [70, 200], kind: 'streak', len: 10, ramp: RAMP.jade }); } S.light('#dffff2', .4, 200); S.shake(4); await S.wait(380); lift(S);
  },

  /* ==== 剣士：炎剣 ==== */
  /** 剣を大地に突き立て、裂け目から業火を噴き上げる */
  async inferno(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); S.to(S, { dim: .7 }, 260); u.pose = 'win'; u.wa = 180; snd('leap', u); u.trail = true; await jump(S, u, 196, 112, 330, 46, ease.both); u.trail = false; u.pose = 'kneel'; snd('rumble', u); S.show((g, x, y) => { beam(g, x - 7, y - 22, .4, { x1: x - 7, y1: y + 1, w: 2.5, ramp: RAMP.fire }, S.T); }, u, 1500, { foot: true }); S.shake(3); S.dust(u.cx - 7, u.fy, 10);
    S.show(crack, [u.cx - 7, u.fy], 1500, { len: 122, n: 5, a0: 186, fan: 62, w: 5, under: true, seed: 4 }); S.during(900, () => { S.shake(1.2); S.grain({ x: rnd(mx - 60, 190), y: rnd(my - 18, my + 20), vy: rnd(-80, -30), size: rnd(1.5, 3.5), ms: rnd(400, 800), ramp: RAMP.fire }); }); await S.wait(300); for (const t of l) S.show(crack, [t.cx, t.fy], 1100, { len: 40, n: 8, w: 4, under: true, seed: t.i + 2 }); S.show((g, x, y, k) => { glow(g, mx, my, 92, '#ff5a28', k); }, u, 460, { under: true }); await S.wait(430);
    S.light('#ff6a28', .5, 420); for (let i = 0; i < 5; i++) S.show(flame, [mx + (i - 2) * 30 + rnd(-5, 5), my + rnd(-14, 14)], 900, { h: 80 + rnd(-16, 26), w: 15, lit: .14, delay: i * 40, under: i % 2 === 0 }); S.show(flame, [mx, my + 8], 1000, { h: 130, w: 26, lit: .4 }); await each(c, 110, (t, i) => { S.show(flame, [t.cx, t.fy + 2], 860, { h: t.tall + 74, w: t.w * .3 + 13, lit: .16 }); S.show(blast, [t.cx, t.my], 460, { r: 26 }); S.burst(t.cx, t.fy, 18, { a: -90, fan: 90, v: [70, 210], gy: 160, ms: [420, 860], ramp: RAMP.fire }); c.hit(i, { heavy: 1.7, toss: 14 }); });
    S.during(520, () => { for (let i = 0; i < 2; i++) S.grain({ x: rnd(mx - 70, mx + 80), y: rnd(20, my), vx: rnd(-14, 14), vy: rnd(-40, 12), size: rnd(1, 2.5), ms: rnd(420, 900), ramp: RAMP.fire }); }); await S.wait(620); lift(S);
  },

  /* ==== 術師：炎術 ==== */
  /** 小さな太陽を育て、敵の頭上へ落とす */
  async sun(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await chant(c, RAMP.fire, 380, .7); u.pose = 'win'; u.wa = 0; snd('gather', u, { rate: .7 }); const p = { r: 4, y: 34 }; S.show(sunburst, [mx, 34], 1500, { r: 150, ramp: RAMP.fire, n: 16, alpha: .2 }); S.show((g, x, y, k, o, s) => sun(g, mx, p.y, 1, { r: p.r }, s), u, 1420); gather(S, () => [mx, p.y], 760, RAMP.fire, 70, 1); S.to(p, { r: 33 }, 820, ease.both); S.during(820, () => { S.shake(.8); for (const t of l) if (Math.random() < .3) S.grain({ x: t.cx + rnd(-14, 14), y: t.fy, vy: rnd(-70, -30), size: rnd(1.5, 3), ms: 520, ramp: RAMP.fire }); }); await S.wait(900);
    snd('fall', { cx: mx }, { rate: .8 }); release(S, u); S.to(p, { y: my - 16, r: 38 }, 400, ease.in3); await S.wait(400); S.light('#fff6d8', .95, 420); S.stop(120); S.shake(8); S.show(blast, [mx, my - 14], 900, { r: 78 }); S.show(ring, [mx, my], 760, { r: 150, flat: .32, under: true, ramp: RAMP.fire, w: 7 }); S.show(ring, [mx, my - 14], 520, { r: 112, ramp: RAMP.fire, w: 6 }); S.show(crack, [mx, my], 1000, { len: 100, n: 10, w: 4, under: true }); await S.wait(70);
    await each(c, 60, (t, i) => { S.show(flame, [t.cx, t.fy + 2], 900, { h: t.tall + 62, w: t.w * .3 + 12, lit: .16 }); S.burst(t.cx, t.my, 20, { a: -90, fan: 220, v: [60, 220], gy: 90, ms: [420, 900], ramp: RAMP.fire }); c.hit(i, { heavy: 1.9 }); }); S.during(600, () => { for (let i = 0; i < 2; i++) S.grain({ x: rnd(mx - 80, mx + 80), y: rnd(20, my + 10), vy: rnd(-36, -8), size: rnd(1, 3), ms: rnd(420, 860), ramp: RAMP.fire }); }); await S.wait(680); lift(S);
  },
};
