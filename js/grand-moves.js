// 階層の拡大に合わせて追加した、既存4職業のスキルの動き。書き方の規則は skill-moves.js と同じ
import { RAMP, ease, arc, cut, star, ring, whirl, line } from './effects.js';
import { rift, tornado } from './arts.js';
import { abyss, shards } from './arts-grand.js';
import { snd, rnd, go, lift } from './motion.js';
import { marks, center, gather } from './skill-moves.js';

/** 命中を、敵全体を一巡するごとに分ける */
const rounds = (c) => { const out = []; c.beats.forEach((_, i) => { const t = c.target(i), r = out.at(-1); if (!r || r.some((k) => c.target(k) === t)) out.push([i]); else r.push(i); }); return out; };

export const GRAND = {
  /* ==== 剣士：剛剣 ==== */
  /** 音も色も消えた世界で、一太刀だけが空間を断ち割る */
  async voidblade(c) {
    const { S, u } = c, t = c.target(); u.pose = 'guard'; u.wa = 120; await S.to(u, { ax: -12, sy: .92 }, 220); snd('hush', u); S.to(S, { dim: .94 }, 420); gather(S, () => S.hand(u, 8), 520, RAMP.dark, 60, 1); S.show((g, x, y, k) => ring(g, x, y, 1 - k, { r: 90, flat: .34, ramp: RAMP.dark, w: 2 }), u, 520, { foot: true, under: true }); await S.wait(480); S.show(star, S.hand(u, 13), 300, { r: 14, points: 4 }); await S.wait(240);
    const a = -20, [mx, my] = [t.cx, t.my - 2]; u.hide = true; snd('evade', u, { rate: .7 }); S.show((g, x, y, k) => { const l = 190 * ease.out3(k * 3 > 1 ? 1 : k * 3), C = Math.cos(a * .01745), D = Math.sin(a * .01745); line(g, mx + C * l, my + D * l, mx - C * l, my - D * l, k > .8 ? 2 : 1, '#ffffff'); }, [0, 0], 520); go(S, u, t.cx - t.w * .5 - 24, t.fy + 3, 1); u.flip = 1; await S.wait(170); u.hide = false; u.pose = 'strike'; u.wa = -96; await S.wait(330);
    snd('pierce', t, { rate: .6 }); snd('gloom', t); S.show(abyss, [mx, my], 760, { len: 200, w: 17, a }); S.show(shards, [mx, my], 900, { r: 78, n: 24, delay: 40 }); S.light('#ffffff', .8, 160); S.stop(220); S.shake(7); c.hit(0, { heavy: 2.8 }); S.during(420, () => { const d = rnd(-120, 120); S.grain({ x: mx + d, y: my + d * Math.tan(a * .01745) + rnd(-3, 3), vx: rnd(-30, 30), vy: rnd(-60, 60), size: rnd(1, 3), ms: rnd(300, 620), ramp: RAMP.dark }); }); await S.wait(420);
    S.light('#d8a8ff', .3, 240); S.show(cut, [mx, my], 460, { a: 180 + a, len: 230, w: 5, ramp: RAMP.dark }); S.show(ring, [mx, my], 520, { r: 100, w: 4, ramp: RAMP.dark }); snd('shatter', t, { rate: .7 }); await S.wait(120); u.wa = 120; u.pose = 'guard'; snd('lock', u); lift(S); await S.wait(300);
  },

  /* ==== 剣士：疾風 ==== */
  /** 嵐に身を投じ、竜巻の中から斬り続ける。最後は天から落ち、風を叩き付ける */
  async tempest(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), r = rounds(c), T = r.length * 175 + 640; S.to(S, { dim: .6 }, 240); u.pose = 'rise'; u.wa = 20; snd('howl', u); S.show(whirl, u, 620, { r: 27, ramp: RAMP.wind }); S.to(u, { alt: 26 }, 340); S.during(380, () => { const a = S.R / 60; S.grain({ kind: 'leaf', x: u.cx + Math.cos(a) * 24, y: u.fy - u.alt - 8 + Math.sin(a) * 8, vx: -Math.sin(a) * 90, vy: rnd(-60, -10), size: 4, end: 2, ms: 420, ramp: RAMP.wind }); }); await S.wait(380);
    snd('gale', u, { rate: .7 }); u.trail = true; u.pose = 'strike'; u.wa = -90; await go(S, u, mx, my - 6, 170, ease.in); u.trail = false; u.hide = true; S.show(tornado, [mx, my + 10], T, { h: 112, r: 44, ramp: RAMP.wind }); S.show(tornado, [mx - 46, my - 8], T - 160, { h: 70, r: 17, ramp: RAMP.wind, under: true, delay: 90 }); S.show(tornado, [mx + 50, my + 2], T - 200, { h: 78, r: 18, ramp: RAMP.wind, delay: 150 });
    S.during(T - 200, () => { S.shake(.8); const a = S.R / 90 + rnd(0, .6), d = rnd(40, 84); S.grain({ kind: Math.random() < .3 ? 'leaf' : 'streak', len: 11, x: mx + Math.cos(a) * d, y: my - 24 + Math.sin(a) * d * .4, vx: -Math.sin(a) * 200, vy: Math.cos(a) * 60 - 30, size: rnd(1, 3.5), ms: 300, ramp: RAMP.wind }); for (const t of l) if (t.hp > 0 && !t.hide) t.shake = 1; }); await S.wait(170);
    for (let n = 0; n < r.length - 1; n++) { snd('slice', { cx: mx }, { rate: 1 + n * .1 }); S.show(arc, [mx, my - 14], 260, { r: 58, from: n * 80, to: n * 80 + 210, w: 11, ramp: n % 2 ? RAMP.cut : RAMP.wind, flat: .42 }); for (const i of r[n]) { const t = c.target(i); S.show(cut, [t.cx, t.my], 250, { a: 30 + (n * 57 + i * 31) % 150, len: 60, w: 3.5, ramp: RAMP.wind, delay: -20 }); c.hit(i, { heavy: .2, toss: 6 }); await S.wait(18); } await S.wait(118); }
    go(S, u, mx + 4, my + 4, 1); u.alt = 170; u.hide = false; u.pose = 'leap'; u.wa = 20; S.show(star, [mx + 4, 14], 260, { r: 16, points: 4, ramp: RAMP.wind }); await S.wait(130); u.trail = true; u.pose = 'strike'; S.to(u, { wa: -150 }, 120); snd('fall', u, { rate: 1.5 }); await S.to(u, { alt: 0 }, 120, ease.in3); u.trail = false; u.pose = 'kneel';
    snd('gale', u, { rate: .55, v: 1.3 }); S.light('#e4ffd0', .5, 220); S.shake(7); S.stop(120); S.show(rift, [mx + 2, S.top], 460, { w: 8, ramp: RAMP.wind }); for (let i = 0; i < 3; i++) S.show(ring, [mx, my + 4], 520, { r: 70 + i * 30, flat: .32, under: i > 0, w: 6 - i, ramp: RAMP.wind, delay: i * 60 }); S.dust(mx, my + 4, 26, { v: [50, 150] }); S.burst(mx, my, 30, { kind: 'leaf', v: [60, 210], drag: 1.6, gy: 60, size: [3, 6], end: 2, ms: [500, 1000], ramp: RAMP.wind }); for (const i of r.at(-1)) c.hit(i, { heavy: 2, toss: 20 }); for (const t of l) t.shake = 0; await S.wait(560); lift(S);
  },
};
