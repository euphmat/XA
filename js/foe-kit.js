// 敵の技の動きの型。foe-acts.js の fx に [型, 設定] を指定すると、属性や色の異なる動きになる。専用の動きを作成する場合は foe-moves.js に登録する。
//
// 設定: el=色と効果の種類（effects.js の RAMP の名称。属性と同名の場合は、命中時にその属性の効果を重ねる）　trail=残像の色　heavy=衝撃の強さ
import { ELEMENT } from './elements.js';
import { elemHit, elemSound, geyser, slices, boulders, gleam, vortex } from './elem-fx.js';
import { RAMP, ease, TAU, clamp, dot, disc, glow, line, arc, cut, thrust, star, ring, rays, fangs, circle, orb, flame, spikes, bolt, cloud, pillar, barrier, beam, whirl, gust, crackle, drawPic } from './effects.js';
import { lowOf } from './gfx.js';
import { snd, rnd, reach, go, jump, lift, toss } from './motion.js';
import { ENEMIES, ENEMY_ACTS } from './data.js';

/** 技の起点（口や胸）の、画面上の位置。enemies.js の mouth、または head を使用する */
const mouthOf = (u) => { const { mouth, head } = ENEMIES[u.src.id], p = mouth || head; return [u.cx - u.size / 2 + p[0], u.fy - u.alt - u.size + p[1] + lowOf(u.src.id)]; };
const tone = (o) => RAMP[o.el] || RAMP.bash;
const targets = (c) => c.beats.map((_, i) => c.target(i));
const each = async (c, gap, fn) => { for (let i = 0; i < c.count; i++) { fn(c.target(i), i); await c.S.wait(gap); } };
const pull = (S, at, ms, ramp, r = 34, n = 2) => S.during(ms, () => { const [x, y] = at(); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = rnd(r * .6, r); S.grain({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 3.4, vy: -Math.sin(a) * d * 3.4, ms: 280, size: rnd(1.5, 2.5), ramp }); } });
/** 命中の効果。属性がある場合は、その効果を重ねる */
function land(S, t, o, k = .8) { if (ELEMENT[o.el] && !['cut', 'stab', 'bash'].includes(o.el)) elemHit(S, t, o.el, k); else S.burst(t.cx, t.my, 10, { v: [50, 140], ramp: tone(o), kind: 'streak', len: 6 }); }
/** 与えたダメージを、光の粒として自分へ吸い寄せる */
function sip(S, u, t, ramp) { for (let i = 0; i < 14; i++) { const ms = rnd(320, 560), k = 1000 / ms, x = t.cx + rnd(-6, 6), y = t.my + rnd(-8, 8); S.grain({ x, y, vx: (u.cx - x) * k, vy: (u.my - y) * k, size: rnd(1.5, 3), ms, ramp }); } S.wait(320).then(() => S.show(ring, u, 340, { r: u.w * .4, ramp })); }
const crouch = (S, u, ms = 170) => S.to(u, { ax: -8, lean: -.08, sy: .93, sx: 1.04 }, ms);
const still = (S, u, ms = 160) => S.to(u, { sx: 1, sy: 1, lean: 0, turn: 0 }, ms);
/** 踏み込む。大型の敵ほど、低い音で重く動く */
async function lunge(S, u, t, o, { ms = 190, gap = 0, up = 0 } = {}) {
  const [x, y] = reach(u, t, gap), pitch = u.huge ? .55 : u.big ? .75 : 1; u.trailTone = o.trail || tone(o)[2]; u.trail = true; snd('dash', u, { rate: pitch }); S.to(u, { sx: 1, sy: 1, lean: .12 }, ms * .7); S.during(ms * .8, () => { if (!u.float && Math.random() < .5) S.dust(u.cx - 8, u.fy, 1); });
  if (up) await jump(S, u, x, y, ms, up, ease.in); else await go(S, u, x, y, ms, ease.in); u.trail = false;
}
const impact = (S, t, o) => { const h = o.heavy || 0; if (h > .7) { S.show(ring, [t.cx, t.fy], 420, { r: 26 + h * 14, flat: .28, under: true, w: 4, ramp: RAMP.dust }); S.dust(t.cx, t.fy, 6 + h * 5); S.shake(1 + h * 2); } };

export const KIT = {
  /** 飛びかかって噛みつく */
  bite: (o) => async (c) => {
    const { S, u } = c; snd('growl', u, { rate: u.huge ? .55 : u.big ? .75 : 1.2, v: .8 }); await crouch(S, u); await S.wait(60);
    for (let i = 0; i < c.count; i++) { const t = c.target(i); if (i) { S.to(u, { ax: u.ax - 9, turn: i % 2 ? -8 : 8 }, 60); await S.wait(66); await S.to(u, { ax: u.ax + 9, turn: 0 }, 52, ease.in); } else await lunge(S, u, t, o, { gap: -2, up: u.float || u.big ? 0 : 9 }); S.show(fangs, [t.cx + rnd(-2, 2), t.my + (i % 2 ? 3 : -1)], 280, { size: u.big ? 1.6 : 1, ramp: tone(o), delay: -60 }); land(S, t, o, .7); impact(S, t, o); c.hit(i, { heavy: o.heavy || .3 }); if (o.drain) sip(S, u, t, RAMP.blood); await S.wait(c.count > 2 ? 70 : 120); }
    await S.wait(140); still(S, u);
  },
  /** 踏み込んで斬る。quick は、素早い連続 */
  slash: (o) => async (c) => {
    const { S, u } = c; await crouch(S, u, o.quick ? 120 : 200); await lunge(S, u, c.target(), o);
    for (let i = 0; i < c.count; i++) { const t = c.target(i), odd = i % 2, r = u.big ? 34 : 24; S.to(u, { turn: odd ? -8 : 8, lean: odd ? -.04 : .14 }, 55); snd(o.heavy ? 'sweep' : 'swing', u, { rate: (u.big ? .72 : 1.05) + i * .07 }); await S.wait(o.quick ? 40 : 78); S.show(arc, [t.cx + 2, t.my - 1], 280, { r, from: odd ? 70 : -120, to: odd ? -110 : 60, w: u.big ? 9 : 6, ramp: tone(o), delay: -50 }); S.show(cut, [t.cx, t.my], 220, { a: odd ? 55 : 126, len: r * 1.7, w: u.big ? 4.5 : 3, ramp: tone(o) }); land(S, t, o, .6); impact(S, t, o); c.hit(i, { heavy: o.heavy || .3 }); if (o.drain) sip(S, u, t, tone(o)); await S.wait(o.quick ? 58 : 105); }
    await S.wait(150); still(S, u);
  },
  /** 頭や体を低くして突進する。leap は、跳び上がって踏み付ける */
  ram: (o) => async (c) => {
    const { S, u } = c, t = c.target(), hard = o.heavy || 0; for (let i = 0; i < 2 + (hard > 1); i++) { snd('hoof', u, { rate: u.big ? .7 : 1 }); S.dust(u.cx - 10, u.fy, 3); S.to(u, { ax: -4 - i * 3, sy: .93 }, 70); await S.wait(82); }
    await lunge(S, u, t, o, { ms: hard > 1 ? 150 : 190, up: o.leap ? 34 : 0, gap: -4 }); S.show(star, [t.cx, t.my], 280, { r: 16 + hard * 8, ramp: tone(o) }); if (o.leap) S.show(ring, [t.cx, t.fy], 360, { r: 34, flat: .3, under: true, ramp: tone(o) }); land(S, t, o, .9); impact(S, t, o); c.hit(0, { heavy: .5 + hard, toss: hard > 1 ? 14 : 0 }); await S.wait(230); still(S, u);
  },
  /** 腕や脚を振り下ろす */
  pummel: (o) => async (c) => {
    const { S, u } = c, hard = o.heavy || .5; snd('growl', u, { rate: u.huge ? .5 : .7 }); await S.to(u, { turn: -8, ax: -9, sy: 1.04 }, u.huge ? 300 : 210); await S.wait(70); await lunge(S, u, c.target(), o, { ms: 200, gap: 3 });
    for (let i = 0; i < c.count; i++) { const t = c.target(i), odd = i % 2; S.to(u, { turn: odd ? -7 : 9 }, 70, ease.in); snd('sweep', u, { rate: .62 + i * .06, v: 1.2 }); await S.wait(74); S.show(arc, [t.cx - 2, t.my - 6], 320, { r: 26 + hard * 7, from: odd ? 200 : -130, to: odd ? 20 : 50, w: 9, ramp: tone(o), delay: -80 }); S.show(star, [t.cx, t.my], 300, { r: 16 + hard * 7, ramp: tone(o) }); S.burst(t.cx, t.my, 14, { v: [60, 180], ramp: tone(o), kind: 'streak', len: 8 }); impact(S, t, { heavy: Math.max(.8, hard) }); if (hard > 1) S.light(tone(o)[1], .14, 140); c.hit(i, { heavy: hard, toss: hard > 1.5 ? 14 : 0 }); await S.wait(150); }
    await S.wait(150); still(S, u);
  },
  /** 針、嘴、槍で突く */
  jab: (o) => async (c) => {
    const { S, u } = c; S.show(star, mouthOf(u), 260, { r: 8, points: 4, ramp: tone(o) }); await crouch(S, u, 190); await S.wait(50); await lunge(S, u, c.target(), o, { ms: 165, gap: 8 });
    for (let i = 0; i < c.count; i++) { const t = c.target(i); if (i) { await S.to(u, { ax: u.ax - 8 }, 60); } snd('swing', u, { rate: 1.35 + i * .1 }); await S.to(u, { ax: u.ax + 9 }, 46, ease.in); S.show(thrust, [t.cx + 2, t.my + (i % 2 ? 3 : -1)], 250, { len: u.big ? 62 : 46, ramp: tone(o), delay: -30 }); S.show(star, [t.cx - 3, t.my], 220, { r: 11, points: 4, ramp: tone(o) }); land(S, t, o, .6); impact(S, t, o); c.hit(i, { heavy: o.heavy || .4 }); await S.wait(110); }
    await S.wait(150); still(S, u);
  },
  /** 舞い上がり、斜めに急降下する */
  dive: (o) => async (c) => {
    const { S, u } = c, t = c.target(), h = u.big ? 74 : 54; snd('wings', u, { rate: u.big ? .8 : 1.2 }); u.trailTone = o.trail; S.to(u, { turn: -14, sy: 1.04 }, 180); u.trail = true; await S.to(u, { alt: h, ax: 10 }, 290); u.trail = false; await S.wait(o.heavy > 1 ? 160 : 70);
    S.to(u, { turn: 24 }, 70); const [x, y] = reach(u, t, -8); snd('leap', u, { rate: u.big ? .8 : 1.3 }); u.trail = true; S.to(u, { alt: 6 }, 165, ease.in); await go(S, u, x, y, 165, ease.in); if (o.stab) S.show(thrust, [t.cx, t.my], 240, { len: 50, ramp: tone(o), delay: -30 }); else S.show(cut, [t.cx, t.my], 240, { a: 42, len: u.big ? 66 : 48, w: 4, ramp: tone(o), delay: -40 }); land(S, t, o, u.big ? 1.1 : .8); impact(S, t, { heavy: o.heavy || .4 }); c.hit(0, { heavy: o.heavy || .5, toss: o.heavy > 1 ? 14 : 0 });
    S.to(u, { alt: 26, turn: -10, ax: u.ax + 10 }, 180); await S.wait(210); u.trail = false; still(S, u);
  },
  /** 姿を消して背後に回り、一撃を加える。fade、または単独で使用する */
  ambush: (o) => async (c) => {
    const { S, u } = c, t = c.target(), dig = o.el === 'earth'; S.to(S, { dim: .4 }, 180); snd(dig ? 'rumble' : 'hush', u, { rate: dig ? 1 : .8 }); await S.to(u, { gone: 1 }, 170); S.during(360, () => { if (dig) S.dust(t.cx + rnd(-10, 10), t.fy, 1, { ramp: tone(o) }); else S.grain({ kind: 'puff', x: t.cx + rnd(-16, 16), y: t.fy - rnd(0, 26), vx: rnd(-10, 10), vy: rnd(-26, -8), size: rnd(2, 4), ms: 420, ramp: tone(o) }); }); await S.wait(330);
    const [x, y] = reach(u, t, -10); await go(S, u, x, y, 1); u.gone = 0; u.trailTone = tone(o)[2]; snd(dig ? 'rock' : 'swing', u, { rate: dig ? .8 : .7, v: 1.3 }); if (dig) { S.show(boulders, [t.cx, t.fy + 1], 560, { h: 30, w: 17, ramp: tone(o) }); S.to(u, { alt: 16 }, 90).then(() => S.to(u, { alt: 0 }, 120, ease.in)); } else S.show(arc, [t.cx, t.my], 320, { r: 36, from: -150, to: 70, w: 10, ramp: tone(o), delay: -40 });
    land(S, t, o, 1.1); impact(S, t, { heavy: o.heavy || 1 }); S.light(tone(o)[1], .18, 160); c.hit(0, { heavy: o.heavy || 1.2, toss: dig ? 16 : 0 }); await S.wait(260); await lift(S); still(S, u);
  },
  /** 相手に巻き付く。far は、離れた場所から糸や蔓を伸ばす */
  bind: (o) => async (c) => {
    const { S, u } = c, t = c.target(); if (o.far) { snd('chant', u, { rate: 1.5, v: .7 }); const a = mouthOf(u); pull(S, () => a, 240, tone(o), 20); await S.wait(270); snd('gale', u, { rate: 1.5, v: .6 }); for (let i = -2; i <= 2; i++) S.show((g, x, y, k) => { const p = ease.out3(clamp(k * 3)); for (let j = 0; j < 30 * p; j++) { const q = j / 30; dot(g, a[0] + (t.cx - a[0]) * q, a[1] + (t.my + i * 5 - a[1]) * q + Math.sin(q * Math.PI) * i * 7, 1.6, tone(o)[j % 3 ? 1 : 0]); } }, u, 420); await S.wait(170); } else { await crouch(S, u); await lunge(S, u, t, o, { gap: -9 }); }
    const n = c.count, ms = 190 * n + 180; snd('sweep', u, { rate: 1.4, v: .6 }); S.show(whirl, t, ms, { r: 17, ramp: tone(o) }); for (let i = 0; i < n; i++) { await S.wait(170); S.show(ring, t, 280, { r: 19, ramp: tone(o) }); S.burst(t.cx, t.my, 9, { v: [40, 110], ramp: tone(o), kind: 'streak', len: 5 }); c.hit(i, { heavy: .4 }); } await S.wait(210); still(S, u);
  },
  /** 舌や触手を伸ばして打つ */
  lash: (o) => async (c) => {
    const { S, u } = c; await S.to(u, { sy: .9, sx: 1.07 }, 170); S.to(u, { sy: 1.04, sx: .98 }, 90); const a = mouthOf(u);
    for (let i = 0; i < c.count; i++) { const t = c.target(i), side = i % 2 ? 1 : -1; snd('leap', u, { rate: 1.3 + i * .12, v: .8 }); S.show((g, x, y, k) => { const p = Math.min(ease.out3(clamp(k * 3)), 1 - ease.in(clamp(k * 2.4 - 1.4))), n = 44; for (const [more, q] of [[2.2, 3], [.6, 2], [-1, 1]]) for (let j = 0; j <= n * p; j++) { const f = j / n; dot(g, a[0] + (t.cx - 3 - a[0]) * f, a[1] + (t.my - a[1]) * f + Math.sin(f * Math.PI) * 14 * side, 3.4 * (1 - f * .4) + more, tone(o)[q]); } }, u, 380); await S.wait(120); S.show(star, [t.cx - 2, t.my], 240, { r: 13, ramp: tone(o) }); land(S, t, o, .7); c.hit(i, { heavy: .5 }); await S.wait(110); }
    await S.wait(190); still(S, u);
  },
  /** 弾を放つ */
  bolt: (o) => async (c) => {
    const { S, u } = c, t = c.target(), R = tone(o); snd('gather', u, { rate: 1.3, v: .7 }); S.to(S, { dim: .3 }, 180); S.to(u, { alt: u.float ? 8 : 0, sy: 1.04, lean: -.06 }, 200); const a = mouthOf(u); S.show(orb, a, 330, { r: 6, ramp: R }); pull(S, () => a, 280, R, 24); await S.wait(330); S.to(u, { lean: .1, sy: .97 }, 80); snd('shot', u, { rate: .9 });
    await toss(S, a, [t.cx, t.my], 330, 14, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 5.5, ramp: R }, s); S.grain({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(-40, 0), vy: rnd(-16, 16), size: rnd(1.5, 3.5), ms: 280, ramp: R }); }); land(S, t, o, 1.1); S.show(ring, [t.cx, t.my], 320, { r: 26, ramp: R }); c.hit(0, { heavy: .7 }); await S.wait(240); S.to(u, { alt: 0 }, 180); still(S, u); await lift(S);
  },
  /** 光線を放つ。all は、全員を順に撃つ */
  ray: (o) => async (c) => {
    const { S, u } = c, R = tone(o), a = mouthOf(u); S.to(S, { dim: .4 }, 200); snd('gather', u, { rate: 1.2 }); S.show(gleam, a, 380, { r: 18, ramp: R }); pull(S, () => a, 320, R, 30, 3); await S.wait(370); snd('ray', u, { rate: 1.1, v: .9 }); S.light(R[1], .16, 180);
    await each(c, o.all ? 95 : 150, (t, i) => { S.show((g, x, y, k, p, s) => beam(g, a[0], a[1], k, { x1: t.cx, y1: t.my, w: o.all ? 3.4 : 6, ramp: R }, s), u, 300); S.show(star, [t.cx, t.my], 260, { r: 15, ramp: R }); land(S, t, o, .6); c.hit(i, { heavy: .5 }); }); await S.wait(230); await lift(S);
  },
  /** 光の輪や月輪を投げる */
  disc: (o) => async (c) => {
    const { S, u } = c, R = tone(o); S.to(u, { turn: -8, lean: -.08 }, 170); snd('levitate', u, { rate: 1.4, v: .7 }); await S.wait(190); S.to(u, { turn: 8, lean: .1 }, 90); const a = mouthOf(u);
    for (let i = 0; i < c.count; i++) { const t = c.target(i); snd('swing', u, { rate: 1.3 + i * .15 }); await toss(S, a, [t.cx, t.my], 250, i % 2 ? -26 : 26, (g, x, y, k, s) => { const q = s / 40; for (let j = 0; j < 40; j++) { const n = j / 40 * TAU; dot(g, x + Math.cos(n + q) * 8, y + Math.sin(n + q) * 4.6, j % 10 < 3 ? 2.6 : 1.6, R[j % 10 < 3 ? 0 : 1]); } glow(g, x, y, 15, R[2], .7); }); S.show(cut, [t.cx, t.my], 240, { a: i % 2 ? 40 : 140, len: 46, w: 3.5, ramp: R }); S.burst(t.cx, t.my, 10, { v: [60, 160], kind: 'streak', len: 7, ramp: R }); c.hit(i, { heavy: .5 }); await S.wait(40); }
    await S.wait(210); still(S, u);
  },
  /** 岩を掴み、投げつける */
  hurl: (o) => async (c) => {
    const { S, u } = c, t = c.target(); S.to(u, { sy: .86, lean: .1 }, 180); snd('rumble', u, { rate: 1.3 }); S.dust(u.cx + 12, u.fy, 8); await S.wait(210); S.to(u, { sy: 1.06, lean: -.12, ax: -6 }, 200); const a = [u.cx + 4, u.fy - u.tall - 6]; S.show((g, x, y) => drawPic(g, 'rock', x, y, 0, 2), a, 330); await S.wait(310); S.to(u, { lean: .2, ax: 5, sy: .97 }, 90, ease.in); snd('sweep', u, { rate: .7, v: 1.2 });
    await toss(S, a, [t.cx, t.my], 340, 30, (g, x, y, k) => drawPic(g, 'rock', x, y, k * 7, 2)); snd('rock', t); S.show(star, [t.cx, t.my], 300, { r: 24, ramp: tone(o) }); S.burst(t.cx, t.my, 18, { v: [60, 170], gy: 300, size: [2, 4.5], ms: [320, 620], ramp: tone(o) }); impact(S, t, { heavy: 1.1 }); c.hit(0, { heavy: 1.1 }); await S.wait(270); still(S, u);
  },
  /** 隊列を横切り、全員を薙ぎ払う */
  sweep: (o) => async (c) => {
    const { S, u } = c, hard = o.heavy || .5, l = targets(c), x = Math.min(...l.map((t) => t.cx)) - 30, y = l.reduce((s, t) => s + t.fy, 0) / l.length; snd('growl', u, { rate: u.big ? .7 : 1 }); await crouch(S, u, 210); await S.wait(60); u.trailTone = o.trail; u.trail = true; snd('dash', u, { rate: u.big ? .7 : 1.1 }); S.to(u, { sy: 1, lean: .16 }, 100); await go(S, u, x, y, 190, ease.in); snd('sweep', u, { rate: u.big ? .72 : 1, v: 1.2 }); go(S, u, x + 72, y, 60 * c.count + 130, ease.out);
    await each(c, 58, (t, i) => { S.show(arc, [t.cx, t.my], 300, { r: 27, from: -150, to: 60, w: 8, ramp: tone(o), delay: -50, flat: .8 }); land(S, t, o, .5); impact(S, t, { heavy: hard }); c.hit(i, { heavy: hard }); }); await S.wait(170); u.trail = false; still(S, u); await S.wait(70);
  },
  /** 羽虫や子蜘蛛の群れに襲わせる */
  swarm: (o) => async (c) => {
    const { S, u } = c, R = tone(o), l = targets(c), a = [u.cx, u.my]; snd(o.crawl ? 'hoof' : 'wings', u, { rate: 1.8 }); S.to(u, { alt: u.float ? 10 : 0, sy: 1.05 }, 200); await S.wait(210); const n = 26, ms = 760;
    S.show((g, x, y, k, p, s) => { for (let i = 0; i < n; i++) { const t = l[i % l.length], q = clamp(k * 1.5 - (i % 9) * .035), X = a[0] + (t.cx - a[0]) * ease.both(q) + Math.sin(s / 55 + i * 2.3) * 9, Y = (o.crawl ? u.fy - 3 + (t.fy - u.fy) * q - Math.abs(Math.sin(s / 40 + i)) * 4 : a[1] + (t.my - a[1]) * q + Math.cos(s / 47 + i * 1.7) * 10); if (q <= 0) continue; g.fillStyle = '#2a1420'; g.fillRect(X - 2, Y - 1.5, 4, 3); g.fillStyle = R[i % 3 ? 2 : 1]; g.fillRect(X - 1.5, Y - 1, 3, 2); if (!o.crawl) { g.fillStyle = 'rgba(255,255,255,.7)'; const f = Math.floor(s / 30 + i) % 2; g.fillRect(X - 1, Y - (f ? 3 : 2), 2, 1); } } }, u, ms); await S.wait(ms * .55);
    await each(c, 75, (t, i) => { snd('slap', t, { rate: 1.6, v: .5 }); S.burst(t.cx, t.my, 9, { v: [40, 110], ramp: R, kind: 'streak', len: 5 }); c.hit(i); }); await S.wait(220); S.to(u, { alt: 0, sy: 1 }, 180);
  },
  /** 息や霧を、扇状に吹き付ける */
  breath: (o) => async (c) => {
    const { S, u } = c, R = tone(o); S.to(u, { sx: 1.07, sy: 1.04, lean: -.08 }, 230); snd('focus', u, { rate: u.big ? .8 : 1.1, v: .8 }); pull(S, () => mouthOf(u), 230, R, 24); await S.wait(270); S.to(u, { sx: .97, sy: .98, lean: .12 }, 90); snd({ fire: 'flare', poison: 'seep', dark: 'gloom', earth: 'rumble' }[o.el] || 'howl', u, { rate: u.big ? .8 : 1 }); const a = mouthOf(u);
    S.during(720, () => { for (let i = 0; i < 4; i++) { const q = rnd(-.4, .5), v = rnd(190, 300); S.grain({ kind: Math.random() < .2 ? 'dot' : 'puff', x: a[0], y: a[1], vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: .35, size: rnd(1.5, 3), end: rnd(5, u.big ? 10 : 8), ms: rnd(420, 720), ramp: R }); } }); await S.wait(320); await each(c, 90, (t, i) => { land(S, t, o, .6); if (!ELEMENT[o.el]) S.show(cloud, [t.cx, t.my + 3], 480, { r: 12, ramp: R }); c.hit(i); }); still(S, u, 200); await S.wait(260);
  },
  /** 翼や腕で起こした風に、属性の力を乗せる */
  gale: (o) => async (c) => {
    const { S, u } = c, R = tone(o); S.to(S, { dim: .24 }, 200); snd('wings', u, { rate: u.big ? .75 : 1.1 }); S.to(u, { alt: 12 }, 180); (async () => { for (let i = 0; i < 4; i++) { await S.to(u, { sx: .9 }, 90); await S.to(u, { sx: 1.09 }, 90); } })(); const [x, y] = mouthOf(u); snd('gale', u, { rate: .95, delay: .12 });
    S.during(860, () => { for (let i = 0; i < 3; i++) S.grain({ kind: o.petal || Math.random() < .3 ? 'leaf' : 'puff', x: x + 10, y: y + rnd(-14, 18), vx: rnd(170, 310), vy: rnd(-34, 50), drag: .5, size: rnd(2, 5), ms: rnd(420, 760), ramp: R }); }); for (let i = 0; i < 3; i++) S.show(gust, [x + 46 + i * 34, y + 6 + i * 6], 340, { ramp: R, delay: i * 90 }); await S.wait(400); await each(c, 85, (t, i) => { S.show(slices, [t.cx, t.my], 320, { r: 16, ramp: R }); land(S, t, o, .5); c.hit(i); }); await S.wait(220); S.to(u, { alt: 0, sx: 1 }, 200); lift(S); await S.wait(160);
  },
  /** 声を波紋として広げる */
  song: (o) => async (c) => {
    const { S, u } = c, R = tone(o), a = mouthOf(u); S.to(S, { dim: .26 }, 200); S.to(u, { sy: .95, lean: -.05 }, 190); snd('focus', u, { rate: 1.2, v: .6 }); await S.wait(210); S.to(u, { sy: 1.05, lean: .06 }, 100); snd({ ice: 'howl', nether: 'hex', leaf: 'chant', pink: 'chant', holy: 'toll', gold: 'toll', sky: 'chant' }[o.el] || 'cry', u, { rate: u.big ? .85 : 1.2 }); for (let i = 0; i < 4; i++) S.show(ring, a, 620, { r: 54 + i * 30, w: 3.5, ramp: R, delay: i * 115 }); S.during(560, () => { if (Math.random() < .6) S.grain({ kind: o.el === 'ice' ? 'plus' : 'leaf', x: a[0] + 6, y: a[1] + rnd(-6, 6), vx: rnd(90, 210), vy: rnd(-50, 50), wave: 10, drag: 1, size: rnd(2.5, 4), ms: rnd(420, 760), ramp: R }); });
    await S.wait(340); await each(c, 80, (t, i) => { S.show(ring, t, 320, { r: 18, ramp: R }); land(S, t, o, .5); c.hit(i); }); await S.wait(250); still(S, u, 180); await lift(S);
  },
  /** 相手の足元から、属性の力を噴き上げる */
  erupt: (o) => async (c) => {
    const { S, u } = c, R = tone(o); S.to(S, { dim: .34 }, 200); snd('chant', u, { rate: u.big ? .8 : 1.1 }); S.to(u, { alt: 8, sy: 1.04 }, 230); S.show(circle, u, 760, { foot: true, under: true, r: u.big ? 34 : 20, ramp: R }); const l = targets(c); for (const t of l) S.show(circle, t, 620, { foot: true, under: true, r: 13, ramp: R, delay: 120 }); pull(S, () => [u.cx, u.my], 380, R, 36); await S.wait(420); S.to(u, { alt: 0, sy: .95 }, 80, ease.in); if (u.big) S.shake(3); snd(ELEMENT[o.el]?.sound || 'rumble', u, { rate: .85 });
    await each(c, 92, (t, i) => { if (o.shape === 'spikes') { S.show(spikes, [t.cx, t.fy + 1], 560, { h: 36, n: 6, w: 14, ramp: R, thick: 1.4 }); S.burst(t.cx, t.fy, 9, { a: -90, fan: 120, v: [50, 140], gy: 260, ramp: R, size: [2, 4] }); } else land(S, t, o, 1.15); c.hit(i, { heavy: .7, toss: u.huge ? 12 : 6 }); }); await S.wait(300); still(S, u); await lift(S);
  },
  /** 隊の頭上から降らせる。drop: needle、seed、ray、feather */
  rain: (o) => async (c) => {
    const { S, u } = c, R = tone(o), l = targets(c); S.to(S, { dim: .32 }, 200); snd(o.drop === 'ray' ? 'chant' : 'wings', u, { rate: 1.1 }); S.to(u, { alt: 14, sy: 1.04 }, 240); if (o.drop === 'ray') S.show(gleam, [u.cx, u.fy - u.alt - u.tall], 460, { r: 24, ramp: R }); await S.wait(300); S.to(u, { alt: 4, sy: .97 }, 100);
    l.forEach((t, i) => { for (let k = 0; k < 6; k++) { const X = t.cx + rnd(-15, 15), d = i * 70 + k * 38; if (o.drop === 'ray') { if (k < 2) S.show(pillar, [t.cx + (k - .5) * 9, t.fy], 420, { w: 6, ramp: R, delay: d }); } else S.show((g, x, y, p) => { const q = ease.in(clamp(p * 1.25)), Y = S.top + 10 + (y - S.top - 10) * q, len = o.drop === 'needle' ? 11 : 6; if (p < .8) { line(g, x - (1 - q) * 22, Y - len, x - (1 - q) * 22 + 3, Y, o.drop === 'seed' ? 3.4 : 2.4, R[2]); line(g, x - (1 - q) * 22 + 1, Y - len * .6, x - (1 - q) * 22 + 3, Y, 1.1, R[0]); } }, [X, t.fy - rnd(0, 14)], 330, { delay: d }); } });
    await S.wait(300); await each(c, 88, (t, i) => { snd(o.drop === 'ray' ? 'gleam' : 'pierce', t, { v: .5, rate: 1.1 + i * .05 }); if (o.drop === 'seed') S.show(spikes, [t.cx, t.fy + 1], 460, { h: 20, n: 5, w: 11, ramp: R }); land(S, t, o, .7); c.hit(i, { heavy: .4 }); }); await S.wait(250); S.to(u, { alt: 0, sy: 1 }, 180); await lift(S);
  },
  /** 糸の網を広げ、全員を絡め取る */
  net: (o) => async (c) => {
    const { S, u } = c, R = tone(o), l = targets(c), X = l.reduce((s, t) => s + t.cx, 0) / l.length, Y = l.reduce((s, t) => s + t.my, 0) / l.length; S.to(u, { sy: .93, lean: -.08 }, 200); snd('chant', u, { rate: 1.6, v: .6 }); pull(S, () => mouthOf(u), 260, R, 22); await S.wait(270); S.to(u, { sy: 1.03, lean: .08 }, 80); snd('gale', u, { rate: 1.4, v: .7 });
    S.show((g, x, y, k) => { const h = ease.out3(clamp(k * 2.4)), f = k > .7 ? (1 - k) / .3 : 1, al = g.globalAlpha; g.globalAlpha = al * f; const P = (i, r) => [X + Math.cos(i / 12 * TAU) * 58 * r * h, Y + Math.sin(i / 12 * TAU) * 46 * r * h]; for (let i = 0; i < 12; i++) { line(g, X, Y, ...P(i, 1), 1.4, R[1]); for (const r of [.35, .65, 1]) line(g, ...P(i, r), ...P(i + 1, r), 1.2, R[r > .6 ? 2 : 1]); } g.globalAlpha = al; }, u, 900);
    await S.wait(260); await each(c, 70, (t, i) => { S.show(ring, t, 300, { r: 16, ramp: R }); S.burst(t.cx, t.my, 6, { v: [20, 70], ramp: R }); c.hit(i); }); still(S, u); await S.wait(320);
  },
  /** 跳び上がり、または腕を打ち付けて、地面を揺らす。drop は、天井から石を落とす */
  quake: (o) => async (c) => {
    const { S, u } = c, R = tone(o), hard = o.heavy || .6; if (o.leap) { snd('leap', u, { rate: .55 }); await S.to(u, { sy: .84, sx: 1.08 }, 160); const l = targets(c), x = l.reduce((s, t) => s + t.cx, 0) / l.length - 34, y = l.reduce((s, t) => s + t.fy, 0) / l.length; S.to(u, { sy: 1.05, sx: .97 }, 100); await jump(S, u, x, y, 420, 96, ease.both); } else { S.to(u, { alt: 15, sy: 1.05 }, 230); snd('growl', u, { rate: .7 }); await S.wait(260); await S.to(u, { alt: 0, sy: .92 }, 80, ease.in3); }
    snd('quake', u, { rate: u.huge ? .8 : 1 }); S.shake(5 + hard * 2); S.stop(50); S.show(ring, [u.cx, u.fy], 560, { r: 110, flat: .26, under: true, w: 5, ramp: RAMP.dust }); S.dust(u.cx - 18, u.fy, 9); S.dust(u.cx + 18, u.fy, 9); S.to(u, { sy: 1, sx: 1 }, 200); const l = targets(c);
    if (o.drop) { l.forEach((t, i) => { for (let k = 0; k < 2; k++) S.show((g, x, y, p) => drawPic(g, 'rock', x + (k - .5) * 11, S.top + (y - 4 - S.top) * ease.in(p), p * 6 + k, 1.4 - k * .3), [t.cx, t.my], 330, { delay: 60 + i * 60 + k * 40 }); }); await S.wait(330); } else await S.wait(120);
    await each(c, 68, (t, i) => { if (o.drop) S.burst(t.cx, t.my - 5, 10, { v: [40, 130], gy: 300, ramp: RAMP.stone, size: [1.5, 3.5] }); else S.show(boulders, [t.cx, t.fy], 480, { h: 20, w: 12, n: 3, ramp: o.el === 'dust' ? RAMP.earth : R }); S.dust(t.cx, t.fy, 6); c.hit(i, { heavy: hard, toss: 10 }); }); await S.wait(260);
  },

  /* ---- 強化、回復、溜め ---- */
  /** 自分の強化 */
  aura: (o) => async (c) => {
    const { S, u } = c, R = tone(o); if (o.beat) for (let i = 0; i < 3; i++) { S.to(u, { sx: 1.06, turn: i % 2 ? 4 : -4 }, 60).then(() => S.to(u, { sx: 1, turn: 0 }, 60)); snd('bash', u, { rate: .6, v: .8 }); S.show(ring, u, 260, { r: u.w * .45, ramp: R }); await S.wait(125); } else { S.to(u, { sy: .94 }, 130); await S.wait(140); }
    snd(o.cry || 'ward', u, { rate: u.big ? .8 : 1.1 }); S.to(u, { sy: 1.05 }, 120).then(() => S.to(u, { sy: 1 }, 200)); S.show(o.cry === 'clang' || o.cry === 'gleam' || o.kind ? barrier : rays, u, 640, { r: u.w * .5 + 6, ramp: R }); S.show(ring, u, 420, { r: u.w * .6 + 8, ramp: R }); S.show(pillar, u, 560, { foot: true, w: u.w * .3 + 4, ramp: R }); S.during(520, () => { if (Math.random() < .7) S.grain({ kind: o.kind || 'dot', x: u.cx + rnd(-u.w * .5, u.w * .5), y: u.fy - rnd(0, u.tall * .6), vy: rnd(-60, -24), size: rnd(1.5, 3), ms: rnd(320, 620), ramp: R }); }); c.hit(0); for (let i = 1; i < c.count; i++) c.hit(i); await S.wait(420);
  },
  /** 群れ全体の強化 */
  rally: (o) => async (c) => {
    const { S, u } = c, R = tone(o); snd('chant', u, { rate: 1.1 }); S.to(S, { dim: .26 }, 200); S.to(u, { alt: 6, sy: 1.05 }, 220); S.show(circle, u, 860, { foot: true, under: true, r: u.big ? 32 : 22, ramp: R }); await S.wait(320); await each(c, 115, (t, i) => { snd('raise', t, { v: .6, rate: 1 + i * .08 }); S.show(pillar, t, 560, { foot: true, w: 13, ramp: R }); S.burst(t.cx, t.my, 7, { kind: 'leaf', v: [16, 60], gy: -40, size: 3.5, ms: [320, 620], ramp: R }); c.hit(i); }); await S.wait(280); S.to(u, { alt: 0, sy: 1 }, 190); lift(S);
  },
  /** 群れ全体の回復 */
  mend: (o) => async (c) => {
    const { S, u } = c, R = o.el === 'dark' ? RAMP.scale : RAMP.heal; snd('soothe', u, { rate: o.el === 'dark' ? .8 : 1.1 }); S.to(S, { dim: .2 }, 200); S.to(u, { sy: 1.05, alt: 4 }, 200); S.show(circle, u, 760, { foot: true, under: true, r: 20, ramp: tone(o) }); await S.wait(280); await each(c, 110, (t, i) => { S.show(pillar, t, 560, { foot: true, w: 12, ramp: R }); S.show(ring, t, 420, { r: 20, ramp: R }); S.burst(t.cx, t.my, 8, { kind: 'plus', v: [14, 50], gy: -50, size: [2, 4], ms: [360, 700], ramp: R }); c.hit(i); }); await S.wait(280); S.to(u, { alt: 0, sy: 1 }, 180); lift(S);
  },
  /** 周囲から力を吸い上げ、自分を回復する */
  drink: (o) => async (c) => {
    const { S, u } = c, R = tone(o); snd('rumble', u, { rate: 1.2, v: .7 }); S.to(u, { sy: .95, sx: 1.03 }, 200); pull(S, () => [u.cx, u.my], 520, R, u.w * .9, 3); S.show(circle, u, 900, { foot: true, under: true, r: u.w * .5, ramp: R }); await S.wait(420); snd('heal', u, { rate: .8 }); S.show(pillar, u, 620, { foot: true, w: u.w * .3 + 6, ramp: RAMP.heal }); S.to(u, { sy: 1.04, sx: 1 }, 160).then(() => S.to(u, { sy: 1 }, 200)); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(440);
  },
  /** 突進や跳躍の構え */
  brace: (o) => async (c) => { const { S, u } = c; snd('growl', u, { rate: u.big ? .6 : .9 }); for (let i = 0; i < 3; i++) { S.to(u, { ax: -3 - i * 2, sy: .94 - i * .02, sx: 1.03 }, 80); snd('hoof', u, { rate: u.big ? .6 : .9 }); S.dust(u.cx - 10, u.fy, 5); await S.wait(130); } S.show(rays, u, 420, { r: u.w * .6, ramp: RAMP.blood }); u.flashTone = '#ffb09a'; u.flash = .6; S.to(u, { flash: 0 }, 420); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(320); S.to(u, { ax: 0, sx: 1, sy: 1 }, 160); await S.wait(120); },
  /** 姿を隠す */
  fade: (o) => async (c) => {
    const { S, u } = c, R = tone(o); snd('hush', u, { rate: .8 }); S.to(S, { dim: .28 }, 220); if (o.sink) { snd('rumble', u, { rate: 1.2, v: .7 }); S.to(u, { sy: .5 }, 380); } S.during(760, () => { for (let i = 0; i < 2; i++) S.grain({ kind: 'puff', x: u.cx + rnd(-u.w * .55, u.w * .55), y: u.fy - rnd(-3, u.tall * .8), vx: rnd(-14, 14), vy: rnd(-18, 2), size: rnd(3, 6), end: 7, ms: rnd(420, 760), ramp: R }); }); await S.to(u, { gone: .55 }, 420); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(420); S.to(u, { gone: 0, sy: 1 }, 260); await lift(S);
  },
  /** 大技の前触れ。胸や頭上に、力の塊を育てる */
  gather: (o) => async (c) => {
    const { S, u } = c, R = tone(o), at = () => [u.cx, u.fy - u.alt - u.tall - 4]; snd('toll', u, { rate: .75 }); snd('gather', u, { rate: .75, delay: .1 }); S.to(S, { dim: .55 }, 320); S.to(u, { alt: 6, sy: 1.04 }, 420); S.show((g, x, y, k, p, s) => { const [X, Y] = at(), r = (4 + 13 * ease.out(clamp(k * 1.3))) * (k > .92 ? (1 - k) / .08 : 1); if (o.el === 'dark') vortex(g, X, Y, .5, { r: r * 1.4, ramp: R }, s); else { orb(g, X, Y, 1, { r: r * .8, ramp: R }, s); if (o.el === 'volt') crackle(g, X, Y, r * 3.4, r * 2.6, Math.floor(s / 45), R, 4); } }, u, 1250); pull(S, at, 950, R, 64, 3); S.show(pillar, u, 1150, { foot: true, w: u.w * .34, ramp: R }); await S.wait(800); S.show(rays, at(), 520, { r: 52, ramp: R }); S.light(R[1], .22, 300); u.flashTone = R[1]; u.flash = .7; S.to(u, { flash: 0 }, 460); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(420); S.to(u, { alt: 0, sy: 1 }, 200); await lift(S);
  },
  /** 大技。画面全体を覆う一撃 */
  ruin: (o) => async (c) => {
    const { S, u } = c, R = tone(o), l = targets(c), X = l.reduce((s, t) => s + t.cx, 0) / l.length, Y = Math.min(...l.map((t) => t.my)); S.to(S, { dim: .68 }, 240); snd('roar', u, { rate: u.huge ? .6 : .8 }); S.to(u, { sy: 1.07, lean: -.06, alt: 8 }, 260); const at = [u.cx, u.fy - u.tall - 10]; S.show(o.el === 'dark' ? vortex : orb, at, 480, { r: 20, ramp: R }); pull(S, () => at, 420, R, 74, 4); await S.wait(470); S.to(u, { sy: .96, lean: .1, alt: 0 }, 90, ease.in);
    if (o.cuts) { snd('gale', u, { rate: .8 }); for (let i = 0; i < 14; i++) S.show(cut, [X + rnd(-44, 44), Y + rnd(-20, 50)], 300, { a: rnd(0, 180), len: 130, w: 3, ramp: R, delay: i * 34 }); await S.wait(420); snd('slash', u, { v: 1.2, rate: .7 }); }
    else { snd('blast', u, { rate: .55, v: 1.2 }); const p = { u: 0 }; S.show((g, x, y, k, q, s) => { const e = p.u, x0 = at[0] + (X - at[0]) * e, y0 = S.top - 20 + (Y - S.top + 20) * ease.in(e); if (o.el === 'volt') { for (let i = 0; i < 3; i++) bolt(g, X + (i - 1) * 34, Y + 34, clamp(k * 1.2 - i * .1), { w: 5, top: S.top, ramp: R }, s); } else { glow(g, x0, y0, 60, R[2], .9); for (const [r, n] of [[24, 3], [19, 2], [13, 1], [7, 0]]) disc(g, x0, y0, r + Math.sin(s / 40), R[n]); } }, u, 430); await S.to(p, { u: 1 }, 400, ease.in); }
    S.light(R[0], .55, 380); S.shake(9); S.stop(80); S.show(ring, [X, Y + 26], 720, { r: 120, flat: .4, w: 8, ramp: R }); S.show(ring, [X, Y + 26], 620, { r: 80, w: 6, ramp: R, delay: 60 }); S.during(420, () => { for (let i = 0; i < 4; i++) S.grain({ x: X + rnd(-60, 60), y: Y + rnd(0, 60), vx: rnd(-60, 60), vy: rnd(-170, -40), gy: 90, size: rnd(2, 4.5), ms: rnd(380, 760), ramp: R }); if (o.drop) S.show((g, x, y, k) => drawPic(g, 'rock', x, S.top + (y - S.top) * ease.in(k), k * 7, 1.5), [X + rnd(-56, 56), Y + rnd(10, 50)], 320); });
    await each(c, 70, (t, i) => { land(S, t, o, 1.4); c.hit(i, { heavy: 1.8, toss: 18 }); }); await S.wait(480); still(S, u); await lift(S);
  },
};
/** 命中音。型ごとの既定の音と、高さの倍率 */
const SOUND = { bite: ['bite'], slash: ['slash', 1.1], ram: ['gore'], pummel: ['smash', .8], jab: ['pierce'], dive: ['cut', 1.05], ambush: ['gore', .75], bind: ['bash', .85], lash: ['slap', 1.1], bolt: ['blast'], ray: ['zap', 1.1], disc: ['cut', 1.3], hurl: ['rock', .8], sweep: ['hurt', .85], swarm: ['slap', 1.5], breath: ['hurt', 1.2], gale: ['slice'], song: ['hurt', 1.3], erupt: ['hurt', .8], rain: ['pierce', 1.2], net: ['slap', .7], quake: ['rock', .8], ruin: ['quake', .8] };
export const soundOf = (id) => { const act = ENEMY_ACTS[id]; if (!act?.fx) return null; const [kind, o = {}] = act.fx, el = ELEMENT[o.el]; return ['bolt', 'ray', 'breath', 'song', 'erupt', 'gale', 'rain'].includes(kind) && el ? [el.sound, kind === 'bolt' ? .9 : 1.05] : SOUND[kind]; };

/** 型を指定した技の動き。foe-moves.js に専用の動きがある技は、そちらを優先する */
export const KIT_MOVES = Object.fromEntries(Object.entries(ENEMY_ACTS).filter(([, a]) => a.fx).map(([id, a]) => [id, KIT[a.fx[0]](a.fx[1] || {})]));
