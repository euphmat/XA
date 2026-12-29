// 合体技の動き（ソードマン、ガード、メイジ、ヒーラー）。命中の時刻は skills-fuse.js の譜面が決め、ここでは、その時刻に向けて体と光を動かす。
// 書き方の規則: open(c) で譜面を開始し、k.at(段, 前) で「段の何ミリ秒前か」まで待ち、k.on(段, 処理) で命中の瞬間の光を定める。
import { RAMP, TAU, ease, clamp, mix, arc, cut, star, ring, rays, circle, orb, flame, spikes, bolt, crackle, cloud, pillar, barrier, beam, glow, dot, disc, drawPic } from './effects.js';
import { crescent, crack, sunburst, rift, blast, sun, lance, iceblock, link, storm, emblem, ribbon, worldtree, drop, lotus, flake } from './arts.js';
import { shards, drum, wreath } from './arts-grand.js';
import { geyser, gleam, vortex, boulders, bubble } from './elem-fx.js';
import { orbits, swamp } from './arts-hunt.js';
import { snd, rnd, aim, go, chant, release, toss, soothe, twirl, reach } from './motion.js';
import { PARTY, center, gather, aura, petals } from './skill-moves.js';
import { thud } from './score.js';
import { open, hoist, slash, coil, dash, impact, gash, runner, streaks, blade } from './fuse-kit.js';

const FIRE = RAMP.fire, HOLY = RAMP.holy, GOLD = RAMP.gold, WHITE = ['#ffffff', '#f4fbff', '#cfe4f4', '#7c9cc4'];
const ground = (l) => [l.reduce((n, t) => n + t.cx, 0) / l.length, l.reduce((n, t) => n + t.fy, 0) / l.length];

const SWORD = {
  /** 燕落とし: 燕の三連の斬り上げで敵を宙へ運び、頂点で静止した後、急降下の一撃で地へ落とす */
  async swallowfall(c) {
    const k = open(c), { S, u, main: t } = k, [x] = aim(u, t);
    const bird = (n) => { const a = [-24, 20, -6][n], b = [-58, -66, -84][n]; S.show((g, X, Y, q) => { g.globalAlpha = 1 - q * .85; const e = ease.out(q); drawPic(g, 'swallow', X + a * e, Y + b * e - Math.sin(q * 3.1) * 8, a > 0 ? 1.4 : 0, 1.25); g.globalAlpha = 1; }, [x - 4, t.my], 420); };
    for (const n of [0, 1, 2]) k.on(n, (v) => { gash(S, v.cx, v.my, [58, 118, 92][n], { len: 50 + n * 14, w: 3.4 + n * .5, arcs: false }); S.show(arc, [v.cx + 9, v.my - 2], 230, { r: 25 + n * 4, from: 95, to: 292, w: 9 + n * 2, delay: -80 }); bird(n); S.burst(v.cx, v.my, 7 + n * 2, { a: -80, fan: 60, v: [80, 190], kind: 'streak', len: 8 }); hoist(S, v, [16, 30, 48][n], 80); });
    k.on(3, (v) => { thud(v, 2); S.show(cut, [v.cx - 1, v.my - 6], 340, { a: 86, len: 128, w: 7, delay: -50 }); S.show(arc, [v.cx + 9, v.my - 4], 340, { r: 40, from: -80, to: -262, w: 17, delay: -110 }); impact(S, v.cx, v.fy, { r: 70, len: 56, n: 9 }); S.burst(v.cx, v.fy, 20, { a: -90, fan: 150, v: [80, 230], kind: 'streak', len: 10 }); });
    k.on(4, (v, l) => { for (const f of l) { S.show(boulders, [f.cx, f.fy + 2], 460, { h: 22, n: 5, w: f.w * .4 }); S.dust(f.cx, f.fy, 8); } });
    await dash(S, u, t, 240, { gap: 2 }); S.to(u, { sy: .88, lean: -.12 }, 70); u.pose = 'ready'; u.wa = -150;
    for (const n of [0, 1, 2]) { if (!await k.at(n, 45)) break; u.sy = 1.05; u.trail = true; slash(S, u, n % 2 ? 60 : -158, n % 2 ? -110 : 46, 80, { lean: n % 2 ? .1 : -.08, rate: 1.15 + n * .12 }); S.to(u, { alt: [8, 20, 34][n], ax: u.ax + [-2, 6, -4][n], sy: 1 }, 80, ease.out); }
    if (await k.at(3, 440)) { snd('leap', u, { rate: 1.1 }); S.dust(u.cx, u.fy, 6); u.pose = 'win'; u.wa = 20; S.to(u, { alt: 92, ax: u.ax + 7, wa: 68, lean: -.2 }, 250, ease.out3); }
    if (await k.at(3, 190)) { u.trail = false; S.to(S, { dim: .42 }, 90); S.show((g, X, Y, q) => star(g, ...S.hand(u, 15), q, { r: 19, points: 4 }), u, 200); snd('gleam', u, { rate: 1.5 }); hoist(S, t, 50, 120); } // 頂点で、すべてが静止する
    if (await k.at(3, 75)) { u.trail = true; snd('sweep', u, { rate: 1.25 }); snd('reave', u, { rate: 1.2, v: .7 }); S.to(u, { alt: 0, ax: u.ax - 9, wa: -132, lean: .26 }, 78, ease.in3); await S.wait(28); u.pose = 'strike'; hoist(S, t, 0, 46, ease.in); }
    if (await k.at(3)) { u.trail = false; S.to(S, { dim: 0 }, 160); S.to(u, { sy: .86, sx: 1.08 }, 60).then(() => S.to(u, { sy: 1, sx: 1, lean: .08 }, 220)); }
    if (await k.at(4, 150)) for (const f of k.all(4)) runner(S, [t.cx, t.fy], [f.cx, f.fy], 150, RAMP.dust, { h: 16 });
    await k.done();
  },
  /** 焔花葬: 舞うように斬り抜けて敵に火種を残し、納刀とともに、すべての火種を開花させる */
  async emberbloom(c) {
    const k = open(c), { S, u } = k, seeds = new Map(), l = S.F.filter((f) => f.hp > 0 && !f.hide), P = ['#fffdf0', '#ffd890', '#ff8a4a', '#d8402c'];
    k.on(undefined, (v, list, n) => { if (n > 6) return; const a = [150, 30, 100, 170, 60, 130, 10][n], had = seeds.get(v) || []; gash(S, v.cx, v.my, a, { len: 46 + v.w * .3, w: 3.4, ramp: FIRE, arcs: false }); S.burst(v.cx, v.my, 7, { v: [50, 150], kind: 'streak', len: 7, ramp: FIRE });
      const s = { t: v, dx: rnd(-.28, .28) * v.w, dy: rnd(-.3, .22) * v.tall, at: S.T, on: true }; had.push(s); seeds.set(v, had); S.show((g, X, Y, q, o, m) => { if (!s.on) return; const x = v.cx + s.dx, y = v.my + s.dy, r = 3 + Math.sin(m / 45 + n) * 1.1; glow(g, x, y, r * 4.5, '#ff7a30', .9); disc(g, x, y, r * .72, '#ffe8a0'); }, [0, 0], 2400); });
    k.on(7, (v, list) => { thud(v, 2); snd('blast', v, { rate: .85 }); snd('bloom', v, { rate: .8, v: 1.1 }); S.light('#ffb060', .3, 260); for (const f of list) { for (const s of seeds.get(f) || []) { s.on = false; const x = f.cx + s.dx, y = f.my + s.dy; S.show(star, [x, y], 260, { r: 15, points: 6, ramp: P }); S.show(shards, [x, y], 520, { r: 26, n: 6, ramp: P }); } S.show(lotus, [f.cx, f.fy - 2], 820, { r: 26 + (seeds.get(f)?.length || 1) * 3, ramp: P }); S.show(flame, [f.cx, f.fy + 2], 640, { h: f.tall + 24, w: Math.max(14, f.w * .4), ramp: FIRE }); S.show(ring, [f.cx, f.fy], 460, { r: 46, flat: .32, ramp: FIRE, under: true }); S.burst(f.cx, f.my, 16, { v: [60, 200], gy: -30, kind: 'leaf', size: [4, 7], ms: [500, 1000], ramp: P }); } });
    snd('kindle', u); S.to(S, { dim: .3 }, 200); streaks(S, u, 1000, FIRE, 2); u.pose = 'ready'; await S.to(u, { wa: 60, ax: 6, lean: -.12 }, 120);
    const spin = twirl(S, u, 1100, { rate: 34 });
    for (let n = 0; n < 7; n++) { if (!await k.at(n, n ? 74 : 200)) break; const v = k.t(n), side = n % 2 ? -1 : 1, X = v.cx + side * (v.w * .3 + 12); u.trail = true; snd('dash', u, { rate: 1.2 + n * .05, v: .6 }); go(S, u, X, v.fy + (n % 3) - 1, n ? 70 : 190, ease.both); S.to(u, { alt: n % 2 ? 9 : 2 }, 60); u.pose = 'strike'; S.to(u, { wa: n % 2 ? 60 : -130 }, 70); if (n) snd('swing', u, { rate: 1.1 + n * .06, v: .7 }); }
    spin(); if (await k.at(6, -70)) { u.trail = true; u.flip = 1; S.to(u, { alt: 0 }, 90); const [X, Y] = ground(l); u.pose = 'run'; await go(S, u, Math.max(...l.map((f) => f.cx + f.w / 2)) + 26, Y + 3, 180, ease.out); u.trail = false; }
    // 敵に背を向け、刃を納める。火種だけが、静かに脈打つ
    if (await k.at(7, 330)) { u.flip = -1; u.pose = 'ready'; u.lean = 0; S.to(S, { dim: .62 }, 160); S.to(u, { wa: 20 }, 60); await S.to(u, { wa: 118 }, 200, ease.both); }
    if (await k.at(7, 24)) { snd('lock', u, { rate: .9, v: 1.2 }); S.show(star, [u.cx + 5, u.my + 3], 220, { r: 10, points: 4, ramp: P }); u.bare = true; }
    if (await k.at(7)) { S.to(S, { dim: .15 }, 260); petals(S, 620, [20, 190, 70, 140], ['#ffe0a0', '#ff9a50', '#e85a30', '#8a2418'], { rate: .7 }); }
    await k.done(); u.bare = false; u.flip = 1;
  },
  /** 煉獄両断: 三度の火柱を剣が吸い、天を突く炎の刃となる。静寂の後、一太刀で断つ */
  async hellcleave(c) {
    const k = open(c), { S, u, main: t } = k, p = { v: 0 }, HOT = ['#fffbe8', '#ffd870', '#ff7a30', '#c02c1c'], [bx, by] = [t.cx + t.w * .3 + 30, t.fy + 2];
    for (const n of [0, 1, 2]) k.on(n, (v, l) => { snd('blast', v, { rate: 1.05 - n * .14, v: .8 + n * .1 }); for (const f of l) { S.show(flame, [f.cx, f.fy + 3], 520 + n * 120, { h: 42 + n * 24, w: 12 + n * 4, ramp: FIRE }); S.show(ring, [f.cx, f.fy], 380, { r: 34 + n * 8, flat: .32, ramp: FIRE, under: true }); S.burst(f.cx, f.fy, 7, { a: -90, fan: 60, v: [90, 220], gy: 120, ramp: FIRE, size: [2, 4] }); } });
    k.on(3, (v) => { thud(v, 3); snd('slash', v, { rate: .5, v: 1.3 }); snd('blast', v, { rate: .55 }); S.show(rift, [v.cx, S.top], 640, { w: 13, ramp: HOT }); S.show(cut, [v.cx, v.my - 10], 420, { a: 87, len: 190, w: 9, ramp: HOT, delay: -40 }); impact(S, v.cx, v.fy, { r: 96, len: 78, n: 11, ramp: FIRE, dust: 20 }); S.show(shards, [v.cx, v.my], 640, { r: 56, n: 14, ramp: HOT }); S.burst(v.cx, v.my, 26, { v: [90, 280], kind: 'streak', len: 13, ramp: HOT }); });
    k.on(4, (v) => { snd('flare', v, { rate: .9 }); S.show(cut, [v.cx, v.my], 460, { a: 62, len: 84, w: 5, ramp: FIRE }); }); k.on(5, (v) => { snd('flare', v, { rate: .7 }); S.show(cut, [v.cx, v.my], 520, { a: 118, len: 96, w: 6, ramp: FIRE }); S.show(flame, [v.cx, v.fy + 2], 700, { h: v.tall + 20, w: 16, ramp: FIRE }); });
    u.pose = 'run'; u.trail = true; snd('dash', u); await go(S, u, bx + 34, by, 230, ease.both); u.trail = false; u.pose = 'win'; u.wa = 0; S.to(u, { alt: 9 }, 70); if (await k.at(0, 60)) { S.to(u, { alt: 0, wa: 176, sy: .88 }, 58, ease.in); u.pose = 'kneel'; } S.to(S, { dim: .35 }, 200);
    if (await k.at(0)) { snd('clang', u, { rate: .6 }); impact(S, u.cx - 6, u.fy, { r: 40, len: 30, n: 6, ramp: FIRE, dust: 8 }); } u.sy = 1; streaks(S, u, 700, FIRE, 2);
    // 火柱の炎が、剣へ流れ込む
    if (await k.at(2, -120)) { snd('gather', u, { rate: .8 }); u.pose = 'win'; S.to(u, { wa: 6, lean: -.1 }, 300, ease.both); for (const [n, f] of k.all(2).entries()) S.show(ribbon, [f.cx, f.fy - 16], 560, { x1: u.cx, y1: u.my - 28, amp: 18, w: 7, ramp: FIRE, phase: n * 2 }); blade(S, u, p, 1500, HOT, 11); S.to(p, { v: 86 }, 460, ease.in); S.during(460, () => S.shake(1.1)); S.to(S, { dim: .72 }, 420); }
    if (await k.at(3, 430)) { snd('roar', u, { rate: .7, v: .8 }); S.show(ring, u, 420, { r: 44, flat: .34, foot: true, under: true, ramp: FIRE }); S.burst(u.cx, u.fy, 14, { a: -90, fan: 100, v: [80, 200], ramp: FIRE, kind: 'streak' }); S.to(u, { wa: 34, lean: -.22, ax: u.ax + 7, sy: .92 }, 240, ease.out); }
    if (await k.at(3, 170)) { S.to(S, { dim: .9 }, 90); snd('hush', u, { rate: .7, v: .7 }); } // 一太刀の直前に、火の粉まで止まる
    if (await k.at(3, 72)) { snd('reave', u, { rate: .6, v: 1.2 }); u.trail = true; u.pose = 'strike'; S.to(p, { v: 104 }, 60); S.to(u, { wa: -104, lean: .28, sy: 1, ax: u.ax - 26 }, 76, ease.in); S.show(arc, [u.cx - 22, u.my - 4], 380, { r: 92, from: -60, to: -200, w: 30, ramp: HOT, delay: -20 }); }
    if (await k.at(3)) { u.trail = false; S.to(S, { dim: .3 }, 240); S.to(p, { v: 0 }, 320, ease.in); S.to(u, { lean: .1 }, 320); }
    await k.done();
  },
};
const GUARD = {
  /** 閃光報復: 三度の閃光で目をくらませ、盾で押し込み、受けた痛みを鎚に乗せて返す */
  async glarecounter(c) {
    const k = open(c), { S, u, main: t } = k, face = () => [u.cx - 10, u.my + 1];
    for (const n of [0, 1, 2]) k.on(n, (v, l) => { const [x, y] = face(); snd('gleam', u, { rate: 1.1 - n * .12, v: .8 + n * .15 }); S.show(sunburst, [x, y], 330 + n * 120, { r: 30 + n * 26, n: 12 + n * 2, ramp: HOLY }); S.show(ring, [x, y], 340 + n * 60, { r: 60 + n * 44, w: 3 + n, ramp: HOLY }); S.light('#fff8d0', .16 + n * .16, 150 + n * 70); S.to(u, { sx: 1.1, sy: 1.06 }, 40).then(() => S.to(u, { sx: 1, sy: 1 }, 110)); for (const f of l) { f.flashTone = '#fff6c0'; S.show(gleam, [f.cx, f.my - 3], 300, { r: 12 + n * 3, ramp: HOLY }); } });
    k.on(3, (v) => { thud(v, 1); snd('clang', v, { rate: .75 }); S.show(star, [v.cx + 6, v.my], 260, { r: 26, points: 6, ramp: RAMP.guard }); S.show(ring, [v.cx + 4, v.my], 300, { r: 34, ramp: RAMP.guard }); S.burst(v.cx, v.my, 14, { a: 180, fan: 80, v: [80, 220], kind: 'streak', len: 9, ramp: RAMP.guard }); });
    k.on(4, (v) => { thud(v, 2); S.show(arc, [v.cx + 10, v.my - 4], 330, { r: 36, from: -80, to: -262, w: 17, ramp: RAMP.bash, delay: -100 }); S.show(star, [v.cx, v.my - 2], 340, { r: 36, points: 8, ramp: RAMP.blood }); impact(S, v.cx, v.fy, { r: 68, len: 50, ramp: RAMP.bash }); S.burst(v.cx, v.my, 18, { v: [80, 230], ramp: RAMP.blood, kind: 'streak', len: 9 }); });
    u.pose = 'run'; await S.to(u, { ax: -26 }, 160); u.pose = 'ready'; u.bare = false; S.to(S, { dim: .34 }, 160); S.to(u, { lean: -.1, sy: .94 }, 120); snd('gather', u, { rate: 1.4, v: .7 });
    S.show((g, X, Y, q, o, s) => { const [x, y] = face(); glow(g, x, y, 16 + Math.sin(s / 50) * 5, '#fff0b0', .9); }, u, 760);
    if (await k.at(3, 170)) { S.to(S, { dim: .08 }, 200); await dash(S, u, t, 150, { gap: 6, lean: .3 }); u.pose = 'strike'; u.trail = true; S.to(u, { ax: u.ax - 9 }, 20); }
    // 受けた痛みが、赤い光となって鎚に宿る
    if (await k.at(3, -30)) { u.trail = false; u.pose = 'ready'; S.to(u, { ax: u.ax + 14, wa: 70, lean: -.16, alt: 0 }, 110, ease.out); aura(S, u, 260, RAMP.blood, 11); snd('growl', u, { rate: .8, v: .6 }); }
    if (await k.at(4, 165)) { snd('leap', u); u.pose = 'win'; u.trail = true; S.to(u, { alt: 34, wa: 84, ax: u.ax - 6 }, 95, ease.out); }
    if (await k.at(4, 62)) { snd('sweep', u, { rate: .8 }); S.to(u, { alt: 0, wa: -126, lean: .24, ax: u.ax - 8 }, 62, ease.in3); u.pose = 'strike'; }
    if (await k.at(4, -120)) { u.trail = false; u.pose = 'ready'; u.wa = 30; S.to(u, { lean: 0, ax: u.ax + 10 }, 120); snd('brace', u); S.show(emblem, [u.cx - 4, u.my], 520, { r: 22, ramp: HOLY }); }
    await k.done();
  },
  /** 金剛岩牢: 左右から岩を呼び、金剛の牢に閉じ込めて、端から順に砕く */
  async crystaljail(c) {
    const k = open(c), { S, u } = k, DIA = ['#ffffff', '#dcf4ff', '#9cc8f0', '#4c70b8'], l = [...S.F.filter((f) => f.hp > 0 && !f.hide)], jail = new Set(l);
    k.on(0, (v, a) => { snd('rock', v, { rate: 1 }); S.shake(3); for (const f of a) { S.show(boulders, [f.cx - f.w * .32, f.fy + 2], 520, { h: f.tall * .7, n: 3, w: 12 }); S.dust(f.cx - f.w * .3, f.fy, 6, { ramp: RAMP.stone }); } });
    k.on(1, (v, a) => { thud(v, 1); snd('shell', v, { rate: .8 }); for (const f of a) { S.show(boulders, [f.cx + f.w * .32, f.fy + 2], 520, { h: f.tall * .8, n: 3, w: 12 }); S.show((g, X, Y, q, o, s) => { if (jail.has(f)) { iceblock(g, f.cx, f.fy + 3, Math.min(.5, .1 + s / 700), { w: f.w * .62 + 9, h: f.tall + 13, ramp: DIA }, s); if (s % 420 < 60) star(g, f.cx - f.w * .22, f.my - f.tall * .3, (s % 420) / 60, { r: 9, points: 4, ramp: DIA }); } }, [0, 0], 1500 + a.length * 150); S.show(ring, [f.cx, f.fy], 360, { r: f.w * .7 + 10, flat: .32, ramp: DIA, under: true }); f.shake = 0; } });
    k.on(2, (v, a) => { a.forEach(async (f, n) => { await S.wait(n * 150); jail.delete(f); snd('shatter', f, { rate: .8 + n * .16, v: 1.1 }); snd('smash', f, { rate: .8 + n * .1, v: .8 }); S.shake(4.5); S.show(shards, [f.cx, f.my], 700, { r: 54, n: 16, ramp: DIA }); S.show(star, [f.cx, f.my], 320, { r: 38, points: 8, ramp: DIA }); S.show(crack, [f.cx, f.fy], 800, { len: 46, n: 8, w: 4, ramp: RAMP.stone, under: true }); S.burst(f.cx, f.my, 22, { v: [70, 230], gy: 240, size: [2, 4.5], ms: [420, 860], ramp: DIA }); S.light('#e8f6ff', .16, 130); }); });
    u.pose = 'cast'; u.wa = 0; S.to(u, { ax: -14 }, 160); snd('gather', u, { rate: .7 }); S.show(circle, u, 520, { r: 18, foot: true, under: true, ramp: DIA }); S.to(S, { dim: .34 }, 220); await S.wait(260); u.pose = 'win'; u.wa = 20; S.to(u, { alt: 14 }, 90, ease.out);
    if (await k.at(0, 60)) { u.pose = 'strike'; S.to(u, { alt: 0, wa: -128, lean: .2 }, 60, ease.in); snd('swing', u, { rate: .7 }); } if (await k.at(0)) impact(S, u.cx - 14, u.fy, { r: 46, len: 34, n: 6, ramp: RAMP.stone, dust: 8 });
    if (await k.at(1)) { S.show(barrier, u, 520, { r: 18, ramp: DIA }); S.to(u, { lean: 0, wa: 40 }, 200); u.pose = 'ready'; } // 牢を成す金剛が、自分の身も包む
    if (await k.at(2, 440)) { S.to(S, { dim: .6 }, 200); const v = k.t(2); u.pose = 'run'; u.trail = true; u.wa = 60; snd('dash', u, { rate: .85 }); go(S, u, reach(u, v, 8)[0], v.fy + 2, 240, ease.both); }
    if (await k.at(2, 190)) { u.trail = false; u.pose = 'win'; u.wa = 20; S.to(u, { wa: 82, alt: 16, lean: -.18 }, 120, ease.out); S.show((g, x, y, q) => star(g, ...S.hand(u, 14), q, { r: 13, points: 4, ramp: DIA }), u, 180); }
    if (await k.at(2, 58)) { snd('sweep', u, { rate: .8 }); u.pose = 'strike'; S.to(u, { alt: 0, wa: -128, lean: .24 }, 58, ease.in3); } if (await k.at(2)) S.to(S, { dim: .1 }, 240);
    await k.done();
  },
  /** 聖樹崩山撃: 根で突き上げ、聖樹を背に鎚を重ね、しずくで前衛を癒やしながら、山を崩す一撃へ加速する */
  async treefall(c) {
    const k = open(c), { S, u, main: t } = k, JADE = ['#fbfff0', '#d4f8a8', '#7cc860', '#2c7048'], T = { a: 0 };
    k.on(0, (v) => { thud(v, 1); snd('raise', v, { rate: .6 }); S.show(spikes, [v.cx, v.fy + 2], 760, { h: v.tall * .7 + 20, n: 7, w: v.w * .42, ramp: ['#e8dcb0', '#a88850', '#6c5030', '#38281c'], thick: 1.5 }); S.burst(v.cx, v.fy, 14, { a: -90, fan: 80, v: [80, 200], gy: 220, ramp: RAMP.leaf, kind: 'leaf', size: [3, 5] }); S.dust(v.cx, v.fy, 14); hoist(S, v, 26, 120); S.wait(200).then(() => hoist(S, v, 0, 160, ease.in)); });
    for (const n of [1, 2, 3, 4]) k.on(n, (v) => { const a = n % 2 ? 128 : 50; thud(v, 1); S.show(arc, [v.cx + 9, v.my], 270, { r: 27 + n * 2, from: n % 2 ? -75 : 100, to: n % 2 ? -250 : 285, w: 12, ramp: JADE, delay: -85 }); S.show(star, [v.cx, v.my], 240, { r: 17 + n * 3, points: 6, ramp: RAMP.bash }); S.show(ring, [v.cx, v.fy], 300, { r: 30 + n * 6, flat: .3, ramp: JADE, under: true }); S.burst(v.cx, v.my, 7 + n * 2, { v: [60, 170], ramp: JADE, kind: n % 2 ? 'leaf' : 'streak', size: [3, 5], len: 7 }); for (const m of S.front()) if (m.hp > 0) { S.show(drop, [m.cx, m.top - 5], 420, { r: 3.5, ramp: JADE }); if (m.hp > 0) S.burst(m.cx, m.my, 3, { v: [5, 20], gy: -50, kind: 'plus', size: [2, 4], ramp: RAMP.heal }); } });
    k.on(5, (v) => { thud(v, 3); snd('rock', v, { rate: .6, v: 1.2 }); snd('blast', v, { rate: .6 }); S.show(arc, [v.cx + 12, v.my - 6], 420, { r: 52, from: -75, to: -262, w: 25, ramp: JADE, delay: -110 }); S.show(boulders, [v.cx, v.fy + 4], 820, { h: 52, n: 9, w: v.w * .5 + 22 }); impact(S, v.cx, v.fy, { r: 118, len: 92, n: 12, ramp: RAMP.stone, dust: 24 }); S.show(sunburst, [v.cx, v.my], 520, { r: 62, n: 16, ramp: JADE }); S.burst(v.cx, v.my, 30, { v: [80, 290], ramp: JADE, kind: 'leaf', size: [4, 7], ms: [500, 1100] }); });
    k.on(6, (v, l) => { for (const f of l) { S.show(boulders, [f.cx, f.fy + 2], 560, { h: 26, n: 5, w: f.w * .4 }); S.dust(f.cx, f.fy, 9); } });
    u.pose = 'cast'; u.wa = 0; snd('chant', u, { rate: .8 }); S.to(S, { dim: .3 }, 240); S.show(circle, u, 640, { r: 20, foot: true, under: true, ramp: JADE }); aura(S, u, 380, JADE, 10); await S.wait(350); u.pose = 'strike'; S.to(u, { wa: -128, sy: .9 }, 60, ease.in);
    const tree = [u.cx + 24, u.fy + 4]; snd('bloom', u, { rate: .7 }); S.show(worldtree, tree, 2500, { h: 92, ramp: JADE, under: true }); S.show((g, x, y, q) => glow(g, x, y - 52, 74, '#a8e878', .5 * Math.sin(Math.PI * clamp(q))), tree, 2500, { under: true });
    if (await k.at(1, 190)) { u.sy = 1; await dash(S, u, t, 150, { gap: 1 }); }
    for (const n of [1, 2, 3, 4]) { if (!await k.at(n, n > 2 ? 78 : 96)) break; u.pose = 'ready'; u.wa = n % 2 ? 60 : -150; const b = n > 2 ? 34 : 48; S.to(u, { wa: n % 2 ? 82 : -168, lean: -.1 }, b); await S.wait(b); slash(S, u, u.wa, n % 2 ? -122 : 42, 56, { rate: .8 + n * .07 }); }
    // 大きく跳び、葉と光が鎚に集まる
    if (await k.at(5, 470)) { snd('leap', u, { rate: .8 }); u.pose = 'win'; u.wa = 10; u.trail = true; S.dust(u.cx, u.fy, 10); S.to(u, { alt: 86, ax: u.ax + 10, wa: 76, lean: -.2 }, 270, ease.out3); S.to(S, { dim: .58 }, 260); snd('gather', u, { rate: .7 }); S.during(330, () => { const [x, y] = S.hand(u, 14), a = rnd(0, TAU), d = rnd(24, 46); S.grain({ kind: 'leaf', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 4, vy: -Math.sin(a) * d * 4, size: rnd(3, 5), ms: 240, ramp: JADE }); }); S.show((g, x, y, q) => { const [X, Y] = S.hand(u, 14); glow(g, X, Y, 10 + q * 26, '#c8ff90', .9); disc(g, X, Y, 2 + q * 4, '#fbffe0'); }, u, 400); }
    if (await k.at(5, 88)) { snd('sweep', u, { rate: .6, v: 1.2 }); S.to(u, { alt: 0, ax: u.ax - 12, wa: -130, lean: .28 }, 88, ease.in3); await S.wait(30); u.pose = 'strike'; }
    if (await k.at(5)) { u.trail = false; S.to(S, { dim: .12 }, 300); S.to(u, { sy: .82, sx: 1.1 }, 50).then(() => S.to(u, { sy: 1, sx: 1, lean: .05 }, 300)); }
    await k.done();
  },
};
/** 術師の立ち位置まで進み、杖を構える */
const stance = async (c, ramp, ms, dim = .4) => { const { S, u } = c; S.to(u, { ax: -14 }, 200); await chant(c, ramp, ms, dim); };
/** 杖の先 */
const tip = (S, u) => S.hand(u, u.src.job === 'mage' ? 15 : 4);
/** 杖を振って術を放つ */
const cast = (S, u, n = 0) => { u.pose = 'strike'; u.wa = -40 - (n % 2) * 50; S.to(u, { wa: -96 + (n % 2) * 60, lean: .12 }, 90, ease.out).then(() => S.to(u, { lean: 0 }, 120)); };
const MAGE = {
  /** 氷炎爆: 氷の槍と火球を交互に撃ち込み、二つの力を敵の周りで回しながら縮め、蒸気の爆発を起こす */
  async steamburst(c) {
    const k = open(c), { S, u, main: t } = k, two = [RAMP.ice, FIRE], held = [];
    for (const n of [0, 1, 2, 3]) k.on(n, (v) => { const ice = n % 2 === 0, r = two[n % 2]; if (ice) { S.show(spikes, [v.cx + rnd(-6, 6), v.fy], 420, { h: v.tall * .5 + 12, n: 4, w: v.w * .3, ramp: RAMP.ice }); S.show(shards, [v.cx, v.my], 380, { r: 26, n: 7, ramp: RAMP.ice }); } else { S.show(blast, [v.cx, v.my], 340, { r: 22, ramp: FIRE }); S.burst(v.cx, v.my, 9, { v: [60, 170], ramp: FIRE, size: [2, 4] }); } S.show(star, [v.cx, v.my], 200, { r: 14 + n * 2, points: ice ? 6 : 8, ramp: r }); held.push(r); });
    k.on(4, (v) => { thud(v, 2); snd('blast', v, { rate: .75, v: 1.2 }); snd('howl', v, { rate: 1.5, v: .8 }); S.light('#ffffff', .4, 240); S.show(blast, [v.cx, v.my], 520, { r: 50, ramp: WHITE }); for (let i = 0; i < 3; i++) S.show(ring, [v.cx, v.fy], 560, { r: 60 + i * 26, flat: .34, w: 6, ramp: i % 2 ? FIRE : RAMP.ice, under: true, delay: i * 45 }); S.show(cloud, [v.cx, v.my - 6], 760, { r: 38, n: 16, ramp: WHITE }); for (let i = 0; i < 26; i++) S.grain({ kind: 'puff', x: v.cx + rnd(-12, 12), y: v.my + rnd(-10, 10), vx: rnd(-150, 150), vy: rnd(-110, 20), drag: 3.2, size: rnd(5, 10), end: 12, ms: rnd(520, 980), ramp: WHITE }); impact(S, v.cx, v.fy, { r: 74, len: 40, n: 7, ramp: RAMP.ice }); });
    k.on(5, (v, l) => { for (const f of l) { S.show(cloud, [f.cx, f.my], 480, { r: 16, n: 7, ramp: WHITE }); S.show(geyser, [f.cx, f.fy + 2], 460, { h: 26, w: 12, ramp: RAMP.water }); } });
    await stance(c, RAMP.ice, 230, .3);
    for (const n of [0, 1, 2, 3]) { const ice = n % 2 === 0, fly = ice ? 95 : 130; if (!await k.at(n, fly)) break; cast(S, u, n); const from = tip(S, u), to = [t.cx, t.my + (ice ? 0 : -2)]; snd(ice ? 'freeze' : 'shot', u, { rate: 1.2 + n * .05, v: .6 }); const a = Math.atan2(to[1] - from[1], to[0] - from[0]) / Math.PI * 180;
      toss(S, from, to, fly, ice ? 2 : 14, (g, x, y, q, s) => { if (ice) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 180); for (const [w, m] of [[5, 2], [3, 1], [1.2, 0]]) { g.strokeStyle = RAMP.ice[m]; g.lineWidth = w; g.beginPath(); g.moveTo(-17, 0); g.lineTo(6, 0); g.stroke(); } g.restore(); S.grain({ x, y, vx: 20, size: 1.6, ms: 200, ramp: RAMP.ice }); } else { orb(g, x, y, 1, { r: 5.5, ramp: FIRE }, s); S.grain({ x, y, vx: rnd(0, 30), vy: rnd(-20, 10), size: 2.4, end: .5, ms: 220, ramp: FIRE }); } }); }
    // 残った冷気と熱が、敵の周りで回りながら縮む
    if (await k.at(3, -60)) { u.pose = 'cast'; u.wa = 0; S.to(S, { dim: .56 }, 180); snd('gather', t, { rate: 1.1 }); snd('spin', t, { rate: 1.3, v: .6 }); const p = { r: 40 }; S.show((g, x, y, q, o, s) => { orbits(g, t.cx, t.my, .3, { ramps: [RAMP.ice, FIRE, RAMP.ice, FIRE], r: p.r, gap: 90, size: 4.6, flat: .5 }, s * (1 + q * 3)); glow(g, t.cx, t.my, 8 + q * 22, q > .6 ? '#ffffff' : '#9ad8ff', .8 * q); }, [0, 0], 350); S.to(p, { r: 5 }, 340, ease.in); S.during(330, () => { const a = rnd(0, TAU), d = rnd(26, 44); S.grain({ x: t.cx + Math.cos(a) * d, y: t.my + Math.sin(a) * d * .6, vx: -Math.cos(a) * d * 5, vy: -Math.sin(a) * d * 3, ms: 190, size: 2, ramp: two[Math.random() < .5 ? 0 : 1] }); }); t.shake = .7; }
    if (await k.at(4, 40)) { u.pose = 'strike'; S.to(u, { wa: -110, lean: .16 }, 40); t.shake = 0; } if (await k.at(4)) S.to(S, { dim: .05 }, 320);
    await k.done();
  },
  /** 水鏡雷陣: 水面を敵の足元に広げ、不規則に落ちる雷の一つ一つが波紋を描き、最後に水面のすべてを雷が走る */
  async mirrorstorm(c) {
    const k = open(c), { S, u } = k, l = S.F.filter((f) => f.hp > 0 && !f.hide), [gx, gy] = ground(l), hitAt = [], VW = ['#ffffff', '#d8f4ff', '#8fb8ff', '#8468e0'];
    k.on(0, (v, a) => { snd('splash', v, { rate: .7, v: 1.1 }); snd('fall', v, { rate: 1.1, v: .7 }); for (const f of a) { S.show(geyser, [f.cx, f.fy + 2], 520, { h: f.tall * .6 + 12, w: 15, ramp: RAMP.water }); S.show(ring, [f.cx, f.fy], 520, { r: f.w + 12, flat: .32, w: 4, ramp: RAMP.water, under: true }); } });
    for (const n of [1, 2, 3, 4, 5, 6]) k.on(n, (v) => { const x = v.cx + rnd(-6, 6); snd('zap', v, { rate: 1 + n * .05, v: .75 }); S.show(bolt, [x, v.fy], 300, { ramp: RAMP.volt, top: S.top, w: 2.6 + (n % 3) * .4 }); S.light('#dfe4ff', .07, 70); for (let i = 0; i < 2; i++) S.show(ring, [x, v.fy + 1], 620, { r: 26 + i * 16, flat: .3, w: 2.5, ramp: VW, under: true, delay: i * 90 }); S.burst(x, v.fy, 6, { a: -90, fan: 100, v: [50, 130], gy: 260, ramp: RAMP.water, size: [1.5, 3] }); hitAt.push([x, v.fy]); });
    k.on(7, (v, a) => { thud(v, 2); snd('thunder', v, { rate: .85, v: 1.2 }); S.light('#f0ecff', .36, 240); for (const f of a) { S.show(bolt, [f.cx, f.fy], 460, { ramp: RAMP.volt, top: S.top, w: 5 }); S.show(pillar, [f.cx, f.fy], 420, { w: 14, ramp: VW }); S.show((g, x, y, q, o, s) => crackle(g, x, y, f.w * 1.5, f.tall * 1.1, Math.floor(s / 38), RAMP.volt, 6), f, 520); S.burst(f.cx, f.fy, 14, { a: -90, fan: 130, v: [80, 220], gy: 260, ramp: RAMP.water, size: [2, 4] }); } S.show(ring, [gx, gy], 640, { r: 130, flat: .3, w: 7, ramp: VW, under: true }); });
    await stance(c, RAMP.water, 250, .42); const spanX = Math.max(60, ...l.map((f) => Math.abs(f.cx - gx) + f.w * .8 + 20)); S.show(swamp, [gx, gy + 3], 2700, { r: spanX, flat: .34, ramp: ['#e8fbff', '#7cc8f4', '#2c70b8', '#123c70'], under: true }); S.show(storm, [gx, S.top + 16], 2500, { w: spanX * 1.5, ramp: ['#d8d8f8', '#8c8cc0', '#50507c', '#282840'], lit: RAMP.volt });
    if (await k.at(0, 40)) { cast(S, u); } if (await k.at(0, -120)) { u.pose = 'cast'; u.wa = 0; S.to(S, { dim: .52 }, 260); snd('rumble', u, { rate: 1.1, v: .7 }); aura(S, u, 900, RAMP.volt, 11); }
    for (const n of [1, 2, 3, 4, 5, 6]) { if (!await k.at(n, 52)) break; const v = k.t(n); S.show((g, x, y, q, o, s) => crackle(g, v.cx, v.fy, v.w * .8, 6, Math.floor(s / 30), RAMP.volt, 2), [0, 0], 60); S.to(u, { wa: n % 2 ? 24 : -24 }, 60); }
    // 静まった水面を、細い雷がつないでいく
    if (await k.at(7, 390)) { S.to(S, { dim: .76 }, 200); snd('hush', u, { rate: 1.2, v: .6 }); const p = l.map((f) => [f.cx, f.fy + 1]).concat(hitAt).slice(0, 7); for (let i = 0; i + 1 < p.length; i++) S.wait(i * 46).then(() => { snd('spark', { cx: p[i][0] }, { rate: 1.1 + i * .08, v: .5 }); S.show(link, p[i], 420 - i * 40, { x1: p[i + 1][0], y1: p[i + 1][1], ramp: RAMP.volt, w: 2 }); }); }
    if (await k.at(7, 70)) { u.pose = 'strike'; S.to(u, { wa: -120, lean: .18 }, 70, ease.in); } if (await k.at(7)) S.to(S, { dim: .15 }, 380);
    await k.done();
  },
  /** 日輪雷霆: 脈打つ太陽から熱と雷を降らせた後、その光を一点まで縮め、音の消えた一瞬の後に、白い光が貫く */
  async solarbolt(c) {
    const k = open(c), { S, u, main: t } = k, p = { r: 0, x: t.cx + 6, y: S.top + 30, a: 1 }, SUN = ['#fffef0', '#ffe890', '#ffa83c', '#d85820'];
    for (const n of [0, 2, 4]) k.on(n, (v, l) => { snd('flare', v, { rate: 1.05 - n * .08 }); S.to(p, { r: 19 + n * 3 }, 40).then(() => S.to(p, { r: 15 + n * 2 }, 120)); S.show(sunburst, [p.x, p.y], 420, { r: 50 + n * 14, n: 14, ramp: SUN }); for (const f of l) { S.show(beam, [p.x, p.y], 240, { x1: f.cx, y1: f.my, w: 3 + n * .6, ramp: SUN }); S.show(blast, [f.cx, f.my], 320, { r: 17 + n * 3, ramp: FIRE }); S.burst(f.cx, f.my, 7, { v: [50, 160], ramp: FIRE, size: [2, 4] }); } });
    for (const n of [1, 3]) k.on(n, (v) => { snd('thunder', v, { rate: 1.15, v: .8 }); S.show(bolt, [v.cx, v.fy], 380, { ramp: RAMP.volt, top: p.y + 8, w: 4 }); S.show(ring, [v.cx, v.fy], 380, { r: 44, flat: .32, ramp: RAMP.volt, under: true }); S.show((g, x, y, q, o, s) => crackle(g, x, y, v.w * 1.2, v.tall, Math.floor(s / 40), RAMP.volt, 4), v, 260); S.light('#fff8d0', .12, 90); });
    k.on(5, (v) => { thud(v, 3); snd('beam', v, { rate: .6, v: 1.3 }); snd('thunder', v, { rate: .6, v: 1.2 }); S.light('#ffffff', .62, 340); S.show(rift, [v.cx, S.top], 860, { w: 17, ramp: SUN }); S.show(bolt, [v.cx, v.fy], 560, { ramp: RAMP.volt, top: S.top, w: 7 }); S.show(rays, [v.cx, v.my], 480, { r: 70, ramp: SUN }); for (let i = 0; i < 3; i++) S.show(ring, [v.cx, v.fy], 720, { r: 90 + i * 40, flat: .32, w: 7, ramp: SUN, under: true, delay: 90 + i * 90 }); S.show(crack, [v.cx, v.fy], 1100, { len: 84, n: 12, w: 4, ramp: SUN, under: true }); S.burst(v.cx, v.my, 34, { v: [90, 320], kind: 'streak', len: 14, ramp: SUN }); });
    k.on(6, (v, l) => { snd('blast', v, { rate: .7 }); for (const f of l) { S.show(blast, [f.cx, f.my], 420, { r: 24, ramp: SUN }); S.dust(f.cx, f.fy, 7); } });
    S.to(u, { ax: -14 }, 200); S.show((g, x, y, q, o, s) => { if (p.r > .5) sun(g, p.x, p.y, .4, { r: p.r, ramp: SUN }, s); }, [0, 0], 2130); S.to(p, { r: 15 }, 460, ease.back); await chant(c, FIRE, 380, .5); u.pose = 'cast'; snd('roar', u, { rate: 1.3, v: .5 });
    for (const n of [0, 1, 2, 3, 4]) { if (!await k.at(n, 50)) break; S.to(u, { wa: n % 2 ? -36 : 18, lean: n % 2 ? .06 : -.06 }, 50); }
    // 太陽の光が一点へ縮み、音と色が消える
    if (await k.at(5, 860)) { snd('gather', u, { rate: .6, v: 1.1 }); u.pose = 'win'; S.to(u, { wa: 8, lean: -.12, alt: 5 }, 420); S.to(S, { dim: .84 }, 520); S.to(p, { x: t.cx, y: Math.max(S.top + 26, t.top - 42) }, 420, ease.both); S.during(520, () => { for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), d = rnd(34, 70); S.grain({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: -Math.cos(a) * d * 3.6, vy: -Math.sin(a) * d * 3.6, ms: 260, size: rnd(1.5, 3), ramp: SUN }); } }); await S.to(p, { r: 2.4 }, 560, ease.in); }
    if (await k.at(5, 260)) { S.to(S, { dim: .96 }, 60); snd('hush', u, { rate: .55 }); S.show((g, x, y, q) => { glow(g, p.x, p.y, 16 - q * 10, '#fff4c0', .9); disc(g, p.x, p.y, 1.6, '#ffffff'); }, [0, 0], 250); for (const f of k.all(5)) f.shake = .6; }
    if (await k.at(5, 60)) { p.r = 0; u.pose = 'strike'; S.to(u, { wa: -120, lean: .2, alt: 0 }, 60, ease.in); } if (await k.at(5)) S.to(S, { dim: .3 }, 460, ease.in);
    await k.done();
  },
};
const HEAL = {
  /** 薬毒転化: 酸の瓶を続けて割り、敵の体から毒のしずくを抜き取って、味方の薬に変える */
  async alchemy(c) {
    const k = open(c), { S, u, main: t } = k, ACID = RAMP.acid, d = { x: t.cx, y: t.my, r: 0, m: 0 };
    for (const n of [0, 1]) k.on(n, (v) => { snd('glass', v, { rate: 1.1 + n * .12 }); S.show(cloud, [v.cx, v.my], 460, { r: 18 + n * 4, n: 8, ramp: n ? RAMP.poison : ACID }); S.burst(v.cx, v.my, 12, { v: [50, 150], gy: 260, ramp: n ? RAMP.poison : ACID, size: [2, 3.5] }); S.burst(v.cx, v.my, 6, { v: [60, 150], gy: 240, ramp: RAMP.guard, size: [1, 2] }); });
    k.on(2, (v) => { snd('reave', v, { rate: 1.4, v: .7 }); snd('gleam', v); S.show(star, [v.cx, v.my], 300, { r: 24, points: 4, ramp: HOLY }); S.show(ring, [v.cx, v.my], 340, { r: 28, ramp: RAMP.poison }); S.burst(v.cx, v.my, 14, { a: 0, fan: 70, v: [60, 170], ramp: RAMP.poison, kind: 'streak', len: 7 }); });
    k.on(3, () => { snd('heal', u); snd('bloom', u, { rate: 1.3, v: .7 }); S.light('#e4ffc8', .16, 260); for (const a of k.mates(3)) soothe(S, a); });
    const throwAt = async (n) => { u.bare = true; u.pose = 'strike'; snd('swing', u, { rate: 1.1 + n * .1, v: .7 }); S.to(u, { ax: -14 - n * 3, lean: .16 }, 70); toss(S, [u.cx - 8, u.my - 2], [t.cx + (n ? 5 : -4), t.my + (n ? 2 : -4)], n ? 190 : 230, n ? 20 : 34, (g, x, y, q) => { drawPic(g, 'bottle', x, y, -q * 10); S.grain({ x, y, size: 1.5, vy: 12, ms: 240, ramp: n ? RAMP.poison : ACID }); }); };
    u.pose = 'ready'; u.bare = true; S.to(u, { ax: -8, lean: -.12 }, 100); snd('cork', u); if (await k.at(0, 230)) { throwAt(0); } if (await k.at(1, 190)) throwAt(1);
    // 毒が一つのしずくに集まり、敵の体から引き抜かれる
    if (await k.at(2, 400)) { u.pose = 'cast'; S.to(u, { lean: 0, ax: -10 }, 120); S.to(S, { dim: .46 }, 240); snd('seep', t, { rate: 1.1 }); S.show((g, x, y, q, o, s) => { const r = d.r * (1 + Math.sin(s / 60) * .08); if (r > .4) { glow(g, d.x, d.y, r * 3.4, d.m < .5 ? '#a050d8' : '#a8e868', .7); drop(g, d.x, d.y, .4, { r, ramp: d.m < .5 ? RAMP.poison : RAMP.heal }, s); } }, [0, 0], 790); S.during(320, () => { const a = rnd(0, TAU), q = rnd(18, 34); S.grain({ x: t.cx + Math.cos(a) * q, y: t.my + Math.sin(a) * q * .8, vx: -Math.cos(a) * q * 4, vy: -Math.sin(a) * q * 4, size: 2.4, ms: 240, ramp: RAMP.poison }); }); S.to(d, { r: 8.5 }, 340, ease.out); t.shake = .5; }
    if (await k.at(2)) { t.shake = 0; S.to(d, { x: u.cx - 12, y: u.my - 26 }, 270, ease.both); S.wait(120).then(() => { d.m = 1; snd('purge', u, { rate: 1.2, v: .8 }); S.show(star, [d.x, d.y], 260, { r: 20, points: 6, ramp: RAMP.heal }); }); }
    if (await k.at(3, 95)) { u.pose = 'win'; S.to(d, { r: 0 }, 90); S.to(S, { dim: .1 }, 240); for (const [n, a] of k.mates(3).entries()) S.show(ribbon, [d.x, d.y], 420, { x1: a.cx, y1: a.my, amp: 10, w: 4, ramp: RAMP.heal, phase: n }); }
    await k.done(); u.bare = false;
  },
  /** 明鏡滴下: 毒の霧を一点へ集め、不規則なしずくで水面を揺らし、静まりきった水面に、最後の一滴を落とす */
  async cleardrop(c) {
    const k = open(c), { S, u, main: t } = k, PV = RAMP.poison, CLEAR = ['#ffffff', '#e0fbff', '#98dcf0', '#4c8cc0'], rip = (v, r, n = 2, ramp = CLEAR) => { for (let i = 0; i < n; i++) S.show(ring, [v.cx, v.fy + 1], 640 + i * 60, { r: r + i * 15, flat: .3, w: 2.4, ramp, under: true, delay: i * 80 }); };
    for (const n of [0, 1]) k.on(n, (v, l) => { snd('incense', v, { rate: 1 + n * .15, v: .9 }); for (const f of l) { S.show(cloud, [f.cx, f.my], 620, { r: 19 + n * 5, n: 9, ramp: PV }); S.burst(f.cx, f.my, 5, { v: [10, 40], gy: -30, ramp: PV, kind: 'puff', size: [3, 6], ms: [400, 700] }); } });
    for (const n of [2, 3, 4, 5, 6]) k.on(n, (v) => { snd('splash', v, { rate: 1.3 + (n % 3) * .16, v: .55 }); snd('toll', v, { rate: 2 + (n % 3) * .3, v: .35 }); rip(v, 22 + (n % 3) * 7); S.show(star, [v.cx, v.my], 200, { r: 13, points: 4, ramp: CLEAR }); S.burst(v.cx, v.my, 6, { a: -90, fan: 120, v: [40, 120], gy: 260, ramp: CLEAR, size: [1.5, 2.5] }); });
    k.on(7, (v) => { thud(v, 2); snd('gleam', v, { rate: .7, v: 1.2 }); snd('toll', v, { rate: .9, v: 1.1 }); S.light('#f0ffff', .42, 300); S.show(rift, [v.cx, S.top], 520, { w: 5, ramp: CLEAR }); S.show(sunburst, [v.cx, v.my], 620, { r: 64, n: 16, ramp: HOLY }); S.show(star, [v.cx, v.my], 420, { r: 46, points: 4, ramp: CLEAR }); rip(v, 50, 4); S.burst(v.cx, v.fy, 24, { a: -90, fan: 130, v: [90, 240], gy: 280, ramp: CLEAR, size: [2, 4] }); });
    await stance(c, PV, 260, .34); if (await k.at(0, 40)) { u.pose = 'strike'; } if (await k.at(1, 60)) u.pose = 'cast';
    // 霧が敵の頭上の一点へ集まり、澄んだしずくに変わる
    const p = { r: 0 }, at = [t.cx, Math.max(S.top + 24, t.top - 30)]; if (await k.at(2, 360)) { S.to(S, { dim: .58 }, 300); snd('gather', t, { rate: 1.2, v: .8 }); S.during(330, () => { for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), d = rnd(26, 60); S.grain({ kind: 'puff', x: at[0] + Math.cos(a) * d, y: at[1] + Math.sin(a) * d * .7, vx: -Math.cos(a) * d * 3.6, vy: -Math.sin(a) * d * 2.6, size: rnd(3, 6), end: 1, ms: 260, ramp: PV }); } }); S.show((g, x, y, q, o, s) => { if (p.r > .3) { glow(g, ...at, p.r * 3.2, '#b8f0ff', .7); drop(g, ...at, .4, { r: p.r * (1 + Math.sin(s / 90) * .06), ramp: CLEAR }, s); } }, [0, 0], 1470); S.to(p, { r: 5 }, 320); }
    const fallen = (v, ms, r) => { const y0 = at[1] + 6; S.show((g, x, y, q) => { const Y = y0 + (v.my - y0) * q * q; drop(g, v === t ? at[0] : mix(at[0], v.cx, q), Y, .4, { r, ramp: CLEAR }); }, [0, 0], ms); };
    for (const n of [2, 3, 4, 5, 6]) { if (!await k.at(n, 115)) break; S.to(p, { r: 5.6 }, 40).then(() => S.to(p, { r: 4.4 + n * .2 }, 60)); fallen(k.t(n), 115, 3); }
    // すべての波紋が消えるのを待つ
    if (await k.at(7, 370)) { S.to(S, { dim: .88 }, 200); snd('hush', t, { rate: .9, v: .6 }); S.to(p, { r: 9 }, 220, ease.out); u.pose = 'win'; S.to(u, { alt: 3 }, 200); }
    if (await k.at(7, 105)) { p.r = 0; fallen(t, 105, 7); u.pose = 'cast'; S.to(u, { alt: 0 }, 90); } if (await k.at(7)) S.to(S, { dim: .15 }, 420);
    await k.done();
  },
  /** 桃源天涙: 神樹が三つの涙をこぼし、治療、守り、力を味方へ授ける。涙は光の槍となって敵へ注ぎ、桃源の光が満ちる */
  async paradisetear(c) {
    const k = open(c), { S, u } = k, PINK = ['#fffafc', '#ffd8e8', '#ff9cc0', '#c05888'], T = [PARTY[0] + 8, PARTY[1] + 26], tones = [RAMP.heal, HOLY, PINK], tree = 3300, mates = S.front().filter((a) => a.hp > 0), [cx, cy] = center(mates);
    for (const n of [0, 1, 2]) k.on(n, () => { snd('toll', u, { rate: [1.5, 1.2, 1][n], v: .7 }); snd(['heal', 'ward', 'raise'][n], u, { v: .9 }); S.light(tones[n][1], .1 + n * .05, 240); S.show(ring, [cx, cy + 12], 620, { r: 56 + n * 10, flat: .42, w: 4, ramp: tones[n], under: true }); for (const a of mates) { if (n === 0) soothe(S, a); else if (n === 1) S.show(barrier, a, 620, { r: 17, ramp: HOLY }); else S.show(pillar, a, 720, { foot: true, w: 13, ramp: PINK }); S.burst(a.cx, a.my, 5, { v: [10, 34], gy: -40, ramp: tones[n], kind: n === 2 ? 'leaf' : 'plus', size: [2, 4] }); } });
    for (const n of [3, 4, 5]) k.on(n, (v) => { snd('pierce', v, { rate: 1.1 + (n - 3) * .1 }); S.show(star, [v.cx, v.my], 280, { r: 24, points: 4, ramp: HOLY }); S.show(ring, [v.cx, v.fy], 380, { r: 34, flat: .32, ramp: tones[n - 3], under: true }); S.burst(v.cx, v.my, 11, { v: [70, 190], kind: 'streak', len: 9, ramp: tones[n - 3] }); });
    k.on(6, (v, l) => { thud(v, 2); snd('beam', v, { rate: .8 }); snd('bloom', v, { rate: .7 }); S.light('#fff0f4', .34, 320); for (const f of l) { S.show(pillar, [f.cx, f.fy], 620, { w: Math.max(18, f.w * .55), ramp: PINK }); S.show(sunburst, [f.cx, f.my], 520, { r: 44, n: 14, ramp: HOLY }); S.burst(f.cx, f.my, 14, { v: [50, 180], kind: 'leaf', size: [4, 7], ms: [600, 1200], gy: -20, ramp: PINK }); } });
    u.pose = 'cast'; snd('chant', u, { rate: .9 }); S.to(u, { ax: -12 }, 200); S.to(S, { dim: .36 }, 300); snd('bloom', u, { rate: .65 }); S.show(worldtree, T, tree, { h: 112, ramp: ['#fffdf4', '#ffd8e4', '#f090b4', '#8c4868'], under: true, seed: 3 }); S.show((g, x, y, q) => glow(g, T[0], T[1] - 64, 90, '#ffc8dc', .45 * Math.sin(Math.PI * clamp(q))), T, tree, { under: true }); petals(S, 3000, [40, 300, S.top + 20, 60], PINK, { rate: .45 }); aura(S, u, 420, PINK, 11);
    const src = [[T[0] - 30, T[1] - 66], [T[0] + 26, T[1] - 74], [T[0] - 2, T[1] - 92]], orbs = src.map(([x, y], n) => ({ x, y, r: 0, on: true, ramp: tones[n] })); S.show((g, x, y, q, o, s) => { for (const e of orbs) if (e.on && e.r > .3) { glow(g, e.x, e.y, e.r * 3.6, e.ramp[2], .8); drop(g, e.x, e.y, .4, { r: e.r, ramp: e.ramp }, s); } }, [0, 0], 2300);
    for (const n of [0, 1, 2]) { if (!await k.at(n, 270)) break; const e = orbs[n]; S.to(e, { r: 5.5 }, 150, ease.back).then(() => S.to(e, { x: cx + (n - 1) * 16, y: cy - 34 }, 115, ease.in)); }
    // 三つの涙が並んで浮かび、向きを変える
    if (await k.at(3, 380)) { S.to(S, { dim: .62 }, 240); snd('gather', u, { rate: 1.3, v: .8 }); u.pose = 'win'; orbs.forEach((e, n) => S.to(e, { x: u.cx - 26 + n * 14, y: u.my - 42 - (n % 2) * 9, r: 6 }, 260, ease.both)); }
    for (const n of [3, 4, 5]) { if (!await k.at(n, 88)) break; const e = orbs[n - 3], v = k.t(n), a = [e.x, e.y], b = [v.cx, v.my], an = Math.atan2(b[1] - a[1], b[0] - a[0]); e.on = false; u.pose = 'strike'; snd('shot', u, { rate: 1.3 + (n - 3) * .1, v: .7 }); S.show((g, x, y, q) => { const X = mix(a[0], b[0], q), Y = mix(a[1], b[1], q); for (const [w, m] of [[5, 2], [2.8, 1], [1.2, 0]]) { g.strokeStyle = e.ramp[m]; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(X - Math.cos(an) * 30, Y - Math.sin(an) * 30); g.lineTo(X, Y); g.stroke(); } glow(g, X, Y, 14, e.ramp[2], .8); }, [0, 0], 88); }
    if (await k.at(6, 200)) { u.pose = 'cast'; S.to(S, { dim: .3 }, 160); snd('raise', u, { rate: 1.2 }); } await k.done();
  },
};
export const FUSE_MOVES = { ...SWORD, ...GUARD, ...MAGE, ...HEAL };
