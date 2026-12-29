// 後衛スキルの動き。きっかけに応じて素早く手を貸すため、いずれも短い動きにまとめ、別々の仲間の動きが重なっても見分けられるよう、構図を変える。書き方の規則は skill-moves.js と同じ
import { AILS } from './data.js';
import { SPIRITS } from './spirits.js';
import { RAMP, ease, clamp, mix, glow, arc, cut, star, ring, rays, circle, orb, flame, cloud, pillar, barrier, beam } from './effects.js';
import { crescent, crack, emblem, tower, gloom, ribbon, blast, drop, link, sun } from './arts.js';
import { shards, clock } from './arts-grand.js';
import { elemHit } from './elem-fx.js';
import { crossed, sight, orbits, sigil } from './arts-hunt.js';
import { SOUL, scythe, wisp } from './arts-soul.js';
import { draw, loose, fly, thunk, stick } from './archer-moves.js';
import { stamp } from './item-moves.js';
import { drawFoe, beastOf } from './gfx.js';
import { snd, rnd, go, jump, rush, swing, aim, lift, toss, soothe } from './motion.js';

const PINK = RAMP.pink, DARK = RAMP.dark, BLOOD = RAMP.blood, GUARD = RAMP.guard;
/** 術の構え。手元に光を集めてから、前へ放つ */
async function cast(c, ramp, ms = 170) {
  const { S, u } = c; u.pose = 'cast'; S.to(u, { ax: -7 }, 90); S.show(circle, u, ms + 260, { ramp, foot: true, under: true, r: 12 }); S.show((g, x, y, k) => { const [X, Y] = S.hand(u, 6); glow(g, X, Y, 5 + k * 9, ramp[2], .9); }, u, ms);
  S.during(ms, () => { const [x, y] = S.hand(u, 6), a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * 15, y: y + Math.sin(a) * 15, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, ms: 220, size: 1.75, ramp }); }); await S.wait(ms); u.pose = 'strike'; return S.hand(u, 6);
}
/** 光の筋が、相手のもとへ流れる */
const stream = (S, from, t, ramp, i = 0) => S.show(ribbon, from, 420, { x1: t.cx, y1: t.my, amp: 7, w: 4.5, ramp, phase: i * 1.7, bend: 14 });
/** 命中する全員（重複なし）と、その中央 */
const crowd = (c) => [...new Set(c.beats.map((_, i) => c.target(i)))].filter(Boolean);
const middle = (l) => [l.reduce((n, t) => n + t.cx, 0) / l.length, l.reduce((n, t) => n + t.my, 0) / l.length];
/** 影に溶けて、対象の背後へ瞬時に移る */
function blink(S, u, x, y) { S.burst(u.cx, u.my, 8, { kind: 'puff', v: [10, 46], size: [2, 4], drag: 2, ramp: PINK }); u.ax = x - (u.x + u.dx + u.w / 2); u.ay = y - u.y; u.alt = 0; S.burst(u.cx, u.my, 8, { kind: 'puff', v: [10, 46], size: [2, 4], drag: 2, ramp: PINK }); }
/** 召喚獣の影絵。(x, y) は足元の中央 */
const shade = (g, id, x, y, tone, k = 1, a = 1) => { const n = (beastOf(id).size || 56) * k; g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(-k, k); drawFoe(g, id, -n / k / 2, 0, { tone }); g.restore(); };

export const REAR_MOVES = {
  /* ---- 剣士 ---- */
  /** 前衛の頭上を跳び越え、体勢を崩した敵へ、落下の勢いのまま斬り下ろす */
  async assist(c) {
    const { S, u } = c, t = c.target(); snd('leap', u, { rate: 1.1 }); u.trail = true; u.pose = 'win'; u.wa = 40; S.dust(u.cx, u.fy, 6); await jump(S, u, t.cx + t.w * .3 + 9, t.fy + 1, 260, 52, ease.both); u.trail = false; const [x, y] = aim(u, t);
    u.pose = 'strike'; u.wa = -122; u.lean = .2; snd('swing', u, { rate: .9 }); S.show(crescent, [x + 5, y - 3], 320, { r: 38, w: 15 }); S.show(cut, [x - 5, y], 280, { a: 104, len: 70, w: 5, delay: -30 }); S.show(crack, [x - 5, t.fy], 420, { len: 30, n: 5, w: 2, ramp: RAMP.cut, under: true }); S.dust(x - 5, t.fy, 11); S.burst(x - 5, y, 16, { v: [70, 190], kind: 'streak', len: 9 }); c.hit(0, { heavy: 1 }); await S.wait(200);
  },
  /** 鞘に手を添えて間合いを計り、一瞬で駆け抜ける。斬撃は、振り返る頃に届く */
  async iaido(c) {
    const { S, u } = c, t = c.target(), [x, y] = [t.cx, t.my]; S.to(S, { dim: .5 }, 110); u.pose = 'ready'; u.wa = 96; u.bare = false; S.to(u, { lean: -.14, sy: .92 }, 110); snd('focus', u, { rate: 1.5, v: .6 }); await S.wait(130); { const [X, Y] = S.hand(u, 7); S.show(star, [X, Y], 190, { r: 13, points: 4, turn: 0, ramp: RAMP.sky }); snd('gleam', u, { rate: 1.8, v: .5 }); } await S.wait(110);
    u.trail = true; u.sy = 1; u.pose = 'strike'; u.wa = -96; u.lean = .22; snd('dash', u, { rate: 1.6 }); await go(S, u, t.cx - t.w * .4 - 18, t.fy + 1, 85, ease.line); u.trail = false; u.lean = 0; u.pose = 'kneel'; S.show(cut, [x, y], 330, { a: 178, len: 104, w: 3.5, ramp: RAMP.sky }); await S.wait(110);
    lift(S); S.light('#e8f4ff', .3, 120); S.show(cut, [x, y], 240, { a: 160, len: 72, w: 5, delay: -30 }); S.burst(x, y, 14, { a: 180, fan: 60, v: [80, 210], kind: 'streak', len: 10, ramp: RAMP.sky }); c.hit(0, { heavy: .7 }); await S.wait(150);
  },
  /** 受け継いだ闘気が、炎となって立ちのぼる。数に応じて大きくなる */
  async warcry(c) {
    const { S, u, act } = c, n = act.val || 1, R = RAMP.fire; snd('rouse', u, { rate: 1.3 - n * .1 }); u.pose = 'win'; u.wa = 180; for (let i = 0; i < n; i++) { S.show(flame, [u.cx + (i % 2 ? 7 : -7) * (i ? 1 : 0), u.fy + 1], 420, { h: 40 + n * 6 - i * 5, w: 8, delay: i * 50, under: i < 1 }); S.show(ring, u, 380, { r: 20 + i * 10, flat: .36, foot: true, under: true, w: 4, ramp: R, delay: i * 60 }); }
    S.burst(u.cx, u.fy, 10 + n * 8, { a: -90, fan: 70, v: [50, 130 + n * 24], ramp: R }); u.flashTone = '#ffb060'; u.flash = .9; S.to(u, { flash: 0 }, 320); S.light('#ff9a4a', .1 + n * .06, 220); S.shake(n); await S.wait(200 + n * 40); u.pose = null;
  },
  /** 倒れた仲間の仇へ跳び、渾身の一太刀を浴びせる */
  async avenge(c) {
    const { S, u } = c, t = c.target(), R = BLOOD; snd('focus', u, { rate: .8 }); u.pose = 'ready'; u.wa = 60; S.show(ring, u, 360, { r: 28, ramp: R, w: 4 }); S.light('#ff8a6a', .22, 220); S.during(220, () => S.grain({ kind: 'streak', len: 9, x: u.cx + rnd(-9, 9), y: u.fy, vy: rnd(-120, -60), size: 1.5, ms: 320, ramp: R })); await S.wait(230);
    const x0 = t.cx + t.w * .3 + 10; u.trail = true; snd('leap', u); await jump(S, u, x0, t.fy + 1, 210, 30, ease.both); u.trail = false; const [x, y] = aim(u, t); await swing(S, u, { back: 30, down: 46 }); S.show(arc, [x + 9, y - 2], 320, { r: 34, from: -95, to: -260, w: 15, ramp: R, delay: -90 }); S.show(cut, [x - 5, y], 300, { a: 120, len: 66, w: 5, ramp: R, delay: -40 }); S.dust(x - 5, t.fy, 10); S.burst(x - 5, y, 18, { v: [70, 190], kind: 'streak', len: 9, ramp: R }); c.hit(0, { heavy: 1.2 }); await S.wait(220);
  },
  /* ---- 盾兵 ---- */
  /** 盾を打ち鳴らすと、前衛の盾の紋が鎖のように連なる */
  async spreadguard(c) {
    const { S, u } = c, l = crowd(c).sort((a, b) => a.fy - b.fy); u.pose = 'win'; snd('clang', u, { rate: .8 }); S.show(emblem, u, 340, { r: 13, turn: .4 }); await S.wait(120);
    for (let i = 0; i < l.length; i++) { const t = l[i]; if (i) S.show(link, [l[i - 1].cx, l[i - 1].my], 420, { x1: t.cx, y1: t.my, ramp: RAMP.sky, w: 2.5 }); snd('ward', t, { rate: 1 + i * .12, v: .6 }); S.show(emblem, [t.cx - 9, t.my], 520, { r: 12, turn: .5 }); S.show(barrier, t, 460, { r: 16, ramp: GUARD }); await S.wait(60); } for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(170);
  },
  /** 盾に蓄えた衝撃をまとい、体ごと打ち当てる。衝撃は波となって広がる */
  async backlash(c) {
    const { S, u } = c, t = c.target(); u.pose = 'ready'; u.wa = 20; snd('gather', u, { rate: 1.3, v: .7 }); S.show((g, x, y, k) => { glow(g, x - 8, y, 8 + k * 16, '#8fb0f0', .9); }, u, 220); S.show(ring, u, 240, { r: 8, w: 4, ramp: GUARD }); S.during(200, () => { const a = rnd(0, 6.28); S.grain({ x: u.cx + Math.cos(a) * 24, y: u.my + Math.sin(a) * 24, vx: -Math.cos(a) * 110, vy: -Math.sin(a) * 110, ms: 200, size: 2, ramp: GUARD }); }); await S.wait(220);
    await rush(S, u, t, { ms: 170, gap: -3 }); u.pose = 'strike'; u.lean = .24; const [x, y] = [t.cx + t.w * .2, t.my]; S.show(star, [x, y], 300, { r: 32, points: 10, ramp: GUARD }); for (let i = 0; i < 3; i++) S.show(ring, [x, y], 440, { r: 26 + i * 18, w: 5 - i, ramp: i ? RAMP.sky : GUARD, delay: i * 55 }); S.show(crack, [x, t.fy], 460, { len: 46, n: 8, w: 3, ramp: GUARD, under: true }); S.dust(x, t.fy, 14); S.light('#dbe8ff', .32, 180); S.shake(4); S.burst(x, y, 20, { a: 180, fan: 120, v: [90, 230], kind: 'streak', len: 10, ramp: GUARD }); c.hit(0, { heavy: 1.8 }); await S.wait(260);
  },
  /* ---- 術師 ---- */
  /** 味方の術の響きを杖で受け、山なりの光として重ねる */
  async backcast(c) {
    const { S, u } = c, t = c.target(), ramp = RAMP[c.act.elem] || RAMP.fire; snd('chant', u, { v: .5, rate: 1.3 }); for (let i = 0; i < 2; i++) S.show(ring, u, 340, { r: 30 - i * 11, w: 2, ramp, delay: i * 80 }); const from = await cast(c, ramp, 190); snd('shot', u, { v: .8, rate: 1.1 });
    await toss(S, from, [t.cx, t.my], 230, 34, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 4.4, ramp }, s); S.grain({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(10, 46), vy: rnd(-16, 16), size: rnd(1.5, 3), end: .5, ms: 260, ramp }); }); S.show(ring, [t.cx, t.my], 300, { r: 22, ramp }); elemHit(S, t, c.act.elem || 'fire', .7); c.hit(0); await S.wait(110);
  },
  /** 炉に集めた魔力が頭上で膨れ上がり、流星のように敵全体へ降り注ぐ */
  async circulate(c) {
    const { S, u } = c, l = crowd(c), ramp = RAMP[c.act.elem] || RAMP.fire, at = () => [u.cx - 4, u.my - 34]; S.to(S, { dim: .5 }, 200); u.pose = 'summon'; snd('gather', u, { rate: 1.1 }); S.show(sigil, u, 640, { foot: true, under: true, r: 24, ramp });
    S.show((g, x, y, k, o, s) => { const [X, Y] = at(); sun(g, X, Y, Math.min(.8, k), { r: 5 + ease.out(k) * 12, ramp }, s); }, u, 430); S.during(340, () => { const [X, Y] = at(), a = rnd(0, 6.28), r = rnd(26, 46); S.grain({ x: X + Math.cos(a) * r, y: Y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.6, vy: -Math.sin(a) * r * 3.6, ms: 270, size: rnd(1.5, 3), ramp }); }); await S.wait(400); u.pose = 'strike'; snd('blast', u, { rate: 1.3, v: .7 }); S.light(ramp[1], .35, 200);
    await Promise.all(l.map(async (t, i) => { await S.wait(i * 70); await toss(S, at(), [t.cx, t.my], 230, 26, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 7, ramp }, s); S.grain({ x, y, vx: rnd(20, 70), vy: rnd(-20, 20), size: rnd(2, 4), end: .5, ms: 300, ramp }); }); S.show(blast, [t.cx, t.my], 360, { r: 28, ramp }); elemHit(S, t, c.act.elem || 'fire', 1.1); c.beats.forEach((_, n) => { if (c.target(n) === t) c.hit(n, { heavy: .8 }); }); })); lift(S); await S.wait(170);
  },
  /** 異なる色の三つの光が敵の頭上で結び付き、連鎖して弾ける */
  async trichain(c) {
    const { S, u } = c, l = crowd(c), [x, y] = middle(l), ramp = RAMP[c.act.elem] || RAMP.fire, p = { gap: 1.4 }, ramps = [ramp, ...['fire', 'ice', 'volt'].filter((k) => k !== c.act.elem).slice(0, 2).map((k) => RAMP[k])]; u.pose = 'win'; u.wa = 0; snd('spark', u, { rate: 1.2 }); S.to(p, { gap: .1 }, 380, ease.in);
    S.show((g, X, Y, k, o, s) => orbits(g, x, y - 14, k, { ramps, r: 40, gap: p.gap, size: 6 }, s), u, 400); await S.wait(380); snd('blast', { cx: x }, { rate: .95 }); S.stop(60); ramps.forEach((r, i) => S.show(ring, [x, y - 8], 480, { r: 34 + i * 20, w: 5 - i, ramp: r, delay: i * 70 })); S.show(star, [x, y - 10], 300, { r: 34, points: 6, ramp }); S.shake(3.5); S.light(ramp[1], .35, 200);
    await Promise.all(l.map(async (t, i) => { await S.wait(60 + i * 60); S.show(blast, [t.cx, t.my], 380, { r: 26, ramp: ramps[i % 3] }); elemHit(S, t, c.act.elem || 'fire', 1); c.beats.forEach((_, n) => { if (c.target(n) === t) c.hit(n, { heavy: .8 }); }); })); await S.wait(170);
  },
  /* ---- 薬師 ---- */
  /** 傷ついた仲間へ駆け寄り、手のひらの光で傷をふさぐ */
  async backheal(c) {
    const { S, u } = c, t = c.target() || u; u.bare = true; if (t !== u) { u.pose = 'run'; snd('dash', u, { rate: 1.3, v: .6 }); await go(S, u, t.cx + 12, t.fy + 1, 130); } u.pose = 'cast'; S.show((g, x, y, k) => { glow(g, x + 4, y, 7 + k * 8, '#8fe06a', .9); }, t, 280); S.during(200, () => { if (Math.random() < .6) S.grain({ kind: 'leaf', x: t.cx + rnd(-10, 10), y: t.my + rnd(-8, 8), vy: rnd(-34, -8), size: 3.5, end: 1.5, ms: 360, ramp: RAMP.heal }); }); await S.wait(110); snd('heal', t, { v: .7, rate: 1.1 }); soothe(S, t); for (let i = 0; i < Math.max(1, c.count); i++) c.hit(i); await S.wait(170); u.bare = false;
  },
  /** 同じ薬をもう1つ調合し、必要とする仲間へ投げ渡す */
  async sharedose(c) {
    const { S, u, act } = c, t = c.target() || u, id = act.item || 'potion'; u.bare = true; u.pose = 'cast'; snd('cork', u, { rate: 1.3 }); const at = [u.cx - 13, u.my - 10]; S.show((g, x, y, k) => { glow(g, x, y, 11, '#8fe06a', .7); stamp(g, id, x - k * 5, y - 3, 11); if (k > .4) stamp(g, id, x + (k - .4) * 14, y - 3, 11 * ease.back(clamp((k - .4) * 3))); }, at, 250); await S.wait(250); snd('swing', u, { rate: 1.4, v: .5 }); u.pose = 'win';
    await toss(S, at, [t.cx, t.my], 230, 24, (g, x, y, k) => stamp(g, id, x, y, 11, -k * 9)); S.burst(t.cx, t.my - 3, 11, { v: [20, 80], gy: 80, ramp: RAMP.heal }); soothe(S, t); for (let i = 0; i < c.count; i++) { c.hit(i); if (i < c.count - 1) await S.wait(110); } await S.wait(140); u.bare = false;
  },
  /** 仲間から毒気を抜き取って薬瓶に詰め、受けた相手へ投げ返す */
  async purifier(c) {
    const { S, u, act } = c, t = c.target() || u, foe = act.from && S.unit(act.from), [tone] = AILS[act.ail]?.tint || ['#9a4fc4'], R = [...(RAMP[AILS[act.ail]?.ramp] || RAMP.poison)]; u.bare = true; u.pose = 'cast'; const at = [u.cx - 12, u.my - 8]; snd('seep', t, { rate: 1.4, v: .7 }); S.show(ribbon, [t.cx, t.my], 300, { x1: at[0], y1: at[1], amp: 6, w: 4, ramp: R, bend: -10 }); S.show(cloud, t, 260, { r: 11, ramp: R }); await S.wait(170); c.hit(0); S.show(pillar, t, 340, { w: 9, ramp: RAMP.holy, foot: true }); S.show((g, x, y) => { glow(g, x, y, 12, tone, .9); stamp(g, 'antidote', x, y, 12); }, at, 190); snd('cork', u, { rate: 1.2 }); await S.wait(190);
    if (foe && foe.hp > 0) { u.pose = 'win'; snd('swing', u, { rate: 1.2, v: .6 }); await toss(S, at, [foe.cx, foe.my], 250, 32, (g, x, y, k) => { stamp(g, 'antidote', x, y, 12, -k * 10); S.grain({ kind: 'puff', x, y, vy: rnd(-12, 0), size: 2, ms: 240, ramp: R }); }); snd('glass', foe, { rate: 1.1 }); S.show(cloud, foe, 480, { r: 20, ramp: R }); S.burst(foe.cx, foe.my, 14, { v: [30, 110], gy: 160, ramp: R }); } for (let i = 1; i < c.count; i++) c.hit(i); await S.wait(170); u.bare = false;
  },
  /** あふれた癒しの光を器に受け、大きな一滴として注ぐ */
  async blessing(c) {
    const { S, u } = c, t = c.target() || u, at = [t.cx, t.my - 34]; u.bare = true; u.pose = 'kneel'; snd('drip', u, { rate: .8 }); S.show(sigil, u, 460, { foot: true, under: true, r: 15, ramp: RAMP.heal }); S.during(220, () => { const a = rnd(0, 6.28); S.grain({ kind: 'plus', x: at[0] + Math.cos(a) * 26, y: at[1] + Math.sin(a) * 16, vx: -Math.cos(a) * 90, vy: -Math.sin(a) * 56, size: rnd(2, 3), end: 1, ms: 260, ramp: RAMP.heal }); }); S.show(drop, at, 260, { r: 7 }); await S.wait(240);
    await toss(S, at, [t.cx, t.my], 130, 0, (g, x, y) => drop(g, x, y, .5, { r: 7 })); snd('drip', t, { rate: 1.3 }); for (let i = 0; i < 2; i++) S.show(ring, t, 420, { r: 16 + i * 10, flat: .36, foot: true, under: true, ramp: RAMP.heal, delay: i * 80 }); S.burst(t.cx, t.my, 14, { a: -90, fan: 160, v: [30, 90], gy: 160, ramp: RAMP.heal }); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(160); u.bare = false;
  },
  /* ---- アーチャー ---- */
  /** 前衛の頭上を越える、山なりの援護射撃。段数に応じて、続けざまに放つ */
  async coverfire(c) {
    const { S, u } = c, R = RAMP.gold; S.to(u, { ax: -5 }, 80); await draw(c, 170, { a: 205, rate: 1.25 });
    await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 85); const t = c.target(i), to = [t.cx + 3 + (i % 2 ? 5 : 0), t.my + (i % 3) * 3 - 2], from = loose(c, { ramp: R, kick: i ? 0 : 3, rate: 1 + i * .08 }); await fly(S, from, to, 230, 36, { tail: 14, ramp: R, w: 1.5 }); thunk(S, t, ...to, { n: 7, a: 210, ramp: R }); stick(S, t, to[0] - t.cx, to[1] - t.my, 145, 260); c.hit(i); })); await S.wait(90);
  },
  /** 敵が踏み出す瞬間に狙いを合わせ、一直線の矢で出鼻をくじく */
  async intercept(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + 3, t.my - 2]; S.show(sight, [t.cx, t.my], 330, { r: 14, ramp: RAMP.sky }); S.to(u, { ax: -5 }, 60); await draw(c, 110, { rate: 1.5 }); const from = loose(c, { rate: 1.25 }); await fly(S, from, to, 105, 3, { tail: 26, w: 1.75, ramp: RAMP.sky }); snd('clang', t, { rate: 1.5, v: .6 }); S.show(star, to, 220, { r: 16, points: 4, ramp: RAMP.sky }); thunk(S, t, ...to, { n: 9 }); stick(S, t, 3, -2, 178, 260); c.hit(0, { heavy: .3 }); await S.wait(110);
  },
  /** 片膝をついて照準を絞り、身動きの取れない敵を射抜く */
  async deadeye(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + 2, t.my - 3], R = BLOOD; S.to(S, { dim: .45 }, 140); S.show(sight, to, 520, { r: 24, ramp: R }); snd('stare', u, { rate: 1.4, v: .5 }); S.to(u, { sy: .94 }, 120); const p = draw(c, 300, { ramp: RAMP.gold, rate: .95 }); await S.wait(60); S.show((g, x, y, k) => { const [X, Y] = [u.cx - 13, u.fy - 12]; for (let i = 0; i < 22; i++) { const q = i / 22; if ((i + Math.floor(k * 14)) % 3) glow(g, mix(X, to[0], q), mix(Y, to[1], q), 2.2, '#ff4a3a', .5); } }, u, 240); await p;
    const from = loose(c, { ramp: RAMP.gold, kick: 7, rate: .8 }); snd('thunder', u, { rate: 1.7, v: .3 }); await fly(S, from, to, 90, 0, { tail: 60, ramp: RAMP.gold, w: 3 }); lift(S); thunk(S, t, ...to, { n: 18, ramp: RAMP.gold }); S.show(ring, to, 320, { r: 30, ramp: RAMP.gold, w: 4 }); stick(S, t, 2, -3, 180, 340, { ramp: RAMP.gold }); c.hit(0, { heavy: 1.2 }); await S.wait(190);
  },
  /** 盾のわずかなひびを狙い、鋭い一矢をねじ込む */
  async sunder(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + 4, t.my]; S.show(emblem, to, 420, { r: 15, ramp: GUARD }); S.show(crack, to, 420, { len: 13, n: 4, w: 1.5, ramp: GUARD }); S.to(u, { ax: -6 }, 80); await draw(c, 210, { ramp: RAMP.sky, rate: 1.1 }); const from = loose(c, { ramp: RAMP.sky, rate: 1.05 }); await fly(S, from, to, 130, 7, { tail: 34, ramp: RAMP.sky, w: 2.25 }, (x, y) => S.grain({ x, y, vx: rnd(10, 40), vy: rnd(-24, 24), size: 1.75, ms: 220, ramp: RAMP.sky }));
    snd('shatter', t, { rate: 1.4, v: .7 }); S.show(shards, to, 420, { r: 34, n: 12, ramp: ['#ffffff', '#cfe0ff', '#7ca0e8', '#2c4488'] }); thunk(S, t, ...to, { n: 11, ramp: RAMP.sky }); stick(S, t, 4, 0, 172, 280); c.hit(0, { heavy: .6 }); await S.wait(150);
  },
  /* ---- サモナー ---- */
  /** 去りゆく召喚獣の幻が現れ、最後の力を解き放つ */
  async farewell(c) {
    const { S, u, act } = c, l = crowd(c), id = act.tint || 'spirit.sylph', tone = SPIRITS[id].tint, ramp = act.elem ? RAMP[act.elem] : RAMP.heal; u.pose = 'summon'; snd('summon', u, { rate: 1.3, v: .7 }); S.show(sigil, u, 560, { foot: true, under: true, r: 18, ramp }); if (!l.length) return S.wait(200);
    if (act.elem) { const [mx] = middle(l), fy = Math.max(...l.map((t) => t.fy)); S.show((g, x, y, k) => { const q = ease.both(k); shade(g, id, mix(218, mx - 6, q), mix(104, fy + 2, q) - Math.sin(k * Math.PI) * 18, tone, .8 + q * .35, .85 * Math.min(1, k * 5, (1 - k) * 5)); }, [0, 0], 440); S.during(360, (k) => { const q = ease.both(k); S.grain({ x: mix(218, mx, q) + rnd(-12, 12), y: mix(84, fy - 18, q) + rnd(-12, 12), vx: rnd(10, 60), size: rnd(2, 4), end: .5, ms: 340, ramp }); }); await S.wait(380); snd('blast', { cx: mx }, { rate: 1.15, v: .7 }); S.light(ramp[1], .3, 200); S.show(ring, [mx, fy], 480, { r: 74, flat: .36, under: true, w: 5, ramp }); }
    else { const fy = 116, mx = 236; S.show((g, x, y, k) => shade(g, id, mx, fy - 22 - k * 16, tone, 1, .8 * Math.min(1, k * 4, (1 - k) * 3)), [0, 0], 520); await S.wait(260); snd('soothe', { cx: mx }, { rate: 1.2 }); S.show(ring, [mx, fy], 520, { r: 60, flat: .36, under: true, w: 4, ramp }); }
    await Promise.all(l.map(async (t, i) => { await S.wait(i * 55); if (act.elem) elemHit(S, t, act.elem, 1); else soothe(S, t); c.beats.forEach((_, n) => { if (c.target(n) === t) c.hit(n, { heavy: act.elem ? .6 : 0 }); }); })); await S.wait(170);
  },
  /** 魔典から金の糸を放ち、召喚獣を奮い立たせる */
  async farpact(c) {
    const { S, u, act } = c, z = S.Z[act.spirit]; u.pose = 'summon'; snd('rouse', u, { rate: 1.5, v: .7 }); const at = [u.cx - 7, u.my - 6]; S.show(star, at, 240, { r: 12, points: 4, ramp: RAMP.gold }); S.show(sigil, u, 420, { foot: true, under: true, r: 16, ramp: RAMP.gold }); await S.wait(110); if (z && !z.hide) { S.show(link, at, 280, { x1: z.cx, y1: z.my, ramp: RAMP.gold, w: 2.5 }); S.show(pillar, z, 420, { foot: true, w: z.size * .2, ramp: RAMP.gold }); z.flashTone = '#ffe08a'; z.flash = .8; S.to(z, { flash: 0 }, 360); S.to(z, { sy: 1.09 }, 100).then(() => S.to(z, { sy: 1 }, 140)); snd('raise', z, { v: .6, rate: 1.2 }); } await S.wait(170);
  },
  /** 召喚獣が光の玉となって、入れ替わった仲間の武器へ宿る */
  async possess(c) {
    const { S, u, act } = c, t = act.target ? S.unit(act.target) : c.target() || u, z = S.Z[act.spirit], ramp = RAMP[act.elem] || RAMP.light, tone = z ? SPIRITS[z.src.id].tint : ramp[2]; u.pose = 'summon'; snd('chant', u, { rate: 1.4, v: .6 }); const [x0, y0] = z && !z.hide ? [z.cx, z.my] : [u.cx - 10, u.my - 20]; if (z && !z.hide) { z.flashTone = tone; z.flash = 1; S.to(z, { flash: 0 }, 520); } S.show(ring, [x0, y0], 300, { r: 20, ramp }); await S.wait(120);
    S.show((g, x, y, k, o, s) => { const q = ease.both(k), a = k * 9, r = (1 - k) * 12; wisp(g, mix(x0, t.cx - 5, q) + Math.cos(a) * r, mix(y0, t.my, q) + Math.sin(a) * r * .6 - Math.sin(k * Math.PI) * 16, .5, { size: 1.5, ramp: [...ramp, ramp[3]], tail: [1, .2] }, s); }, [0, 0], 320); await S.wait(310); if (z && !z.hide) S.show((g, x, y, k) => shade(g, z.src.id, t.cx + 2, t.fy, tone, .55 + k * .2, .6 * (1 - k)), [0, 0], 420); snd('raise', t, { rate: 1.1 }); S.show(pillar, t, 420, { foot: true, w: 11, ramp }); S.show(star, [t.cx - 7, t.my], 260, { r: 15, points: 6, ramp }); t.flashTone = ramp[1]; t.flash = .9; S.to(t, { flash: 0 }, 360); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(190);
  },
  /* ---- 双剣士 ---- */
  /** 影を引いて駆け抜け、行きと帰りに1度ずつ斬る */
  async shadowrun(c) {
    const { S, u } = c, t = c.target(); u.pose = 'run'; u.trail = true; snd('dash', u, { rate: 1.3 }); await go(S, u, t.cx + t.w * .36 + 14, t.fy + 1, 150);
    for (let i = 0; i < c.count; i++) { const side = i % 2 ? 1 : -1; u.pose = 'strike'; u.wa = -96; u.wa2 = -84; u.flip = side > 0 ? -1 : 1; snd('swing', u, { rate: 1.5 + i * .15 }); await go(S, u, t.cx + side * (t.w * .36 + 14), t.fy + 1, 85); S.show(cut, [t.cx, t.my], 230, { a: i % 2 ? 40 : 146, len: 50, w: 3.5, ramp: PINK, delay: -40 }); S.burst(t.cx, t.my, 7, { v: [60, 150], kind: 'streak', len: 7, ramp: PINK }); c.hit(i); await S.wait(30); } u.trail = false; u.flip = 1; await S.wait(50);
  },
  /** 入れ替わる勢いのまま跳び込み、左右の刃を交差させる */
  async entryblade(c) {
    const { S, u } = c, t = c.target(); u.trail = true; snd('leap', u, { rate: 1.3 }); await jump(S, u, t.cx + t.w * .3 + 10, t.fy + 1, 170, 22, ease.both); u.trail = false; u.pose = 'strike'; u.wa = -110; u.wa2 = -100; snd('swing', u, { rate: 1.4 }); S.show(crossed, [t.cx, t.my], 320, { len: 54, w: 5, ramp: PINK });
    for (let i = 0; i < c.count; i++) { S.burst(t.cx, t.my, 8, { v: [60, 160], kind: 'streak', len: 7, ramp: PINK }); c.hit(i, { heavy: .2 }); await S.wait(70); } await S.wait(90);
  },
  /** 空振りした敵の背後に音もなく現れ、振り向かせずに斬る */
  async distance(c) {
    const { S, u } = c, t = c.target(), x = t.cx - t.w * .36 - 12; snd('evade', u, { rate: 1.4 }); blink(S, u, x, t.fy + 1); u.flip = -1; u.pose = 'ready'; u.wa = 60; u.wa2 = 70; await S.wait(120); u.pose = 'strike'; u.wa = -110; u.wa2 = -96; snd('swing', u, { rate: 1.5 }); S.show(arc, [t.cx - 4, t.my], 260, { r: 26, from: -115, to: 70, w: 11, ramp: PINK, delay: -50 }); S.show(cut, [t.cx, t.my], 260, { a: 52, len: 58, w: 4, ramp: PINK, delay: -30 }); S.burst(t.cx, t.my, 12, { a: 0, fan: 90, v: [60, 170], kind: 'streak', len: 8, ramp: PINK }); c.hit(0, { heavy: .6 }); await S.wait(150); blink(S, u, u.x + u.dx + u.w / 2, u.y); u.flip = 1; u.pose = null;
  },
  /** 踏み鳴らした拍子が波となって重なり、仲間の力を引き出す */
  async tempo(c) {
    const { S, u } = c, t = c.target() || u; for (let i = 0; i < 3; i++) { u.pose = i % 2 ? 'ready' : 'win'; S.to(u, { alt: 5 }, 40).then(() => S.to(u, { alt: 0 }, 40, ease.in)); snd('clang', u, { rate: 1.5 + i * .3, v: .5 }); S.show(ring, u, 300, { r: 14 + i * 8, flat: .36, foot: true, under: true, w: 3, ramp: PINK }); S.show(crossed, [u.cx - 4, u.my - 8], 130, { len: 16, w: 2, ramp: PINK }); await S.wait(80); }
    if (t !== u) await toss(S, [u.cx, u.my - 6], [t.cx, t.my], 130, 10, (g, x, y) => { glow(g, x, y, 8, '#ffd070', .9); star(g, x, y, .3, { r: 6, points: 4, ramp: RAMP.gold }); }); S.show(rays, t, 280, { r: 20, ramp: RAMP.gold }); for (let i = 0; i < Math.max(1, c.count); i++) c.hit(i); await S.wait(110); u.pose = null;
  },
  /* ---- リーパー ---- */
  /** 弱った敵の背後に、死神の鎌が現れる */
  async deathgaze(c) {
    const { S, u } = c, t = c.target(); u.pose = 'cast'; snd('stare', u, { v: .8 }); S.show((g, x, y, k) => { for (const d of [-2, 3]) glow(g, u.cx - 2 + d, u.my - 5, 3 + k * 3, '#ff5ad0', 1); }, u, 330); S.show(gloom, [t.cx, t.my], 520, { r: 20 }); await S.wait(170); S.show(scythe, [t.cx + 6, t.my + 6], 380, { len: Math.min(64, 34 + t.tall * .4), a: -60 }); snd('reave', t, { v: .7, rate: 1.2 }); await S.wait(150);
    S.show(cut, [t.cx, t.my], 260, { a: 154, len: 56, w: 4, ramp: DARK, delay: -30 }); S.burst(t.cx, t.my, 10, { kind: 'puff', v: [20, 80], size: [2, 4], drag: 2, ramp: DARK }); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(130);
  },
  /** 刈り取られた魂が、2人のもとへ流れ込む */
  async reapgift(c) {
    const { S, u } = c, x0 = 110, y0 = 78; u.pose = 'cast'; snd('seep', u, { v: .6, rate: 1.3 }); const seen = new Set();
    for (let i = 0; i < c.count; i++) { const t = c.target(i) || u, first = !seen.has(t); seen.add(t); if (first) S.show((g, x, y, k, o, s) => { const q = ease.both(k); wisp(g, mix(x0, t.cx, q), mix(y0, t.my, q) - Math.sin(k * Math.PI) * 26, k, { size: .9, ramp: SOUL, tail: [-1, .3] }, s); }, [0, 0], 340); S.wait(320 + i * 30).then(() => { if (first) S.show(ring, t, 320, { r: 16, ramp: SOUL }); c.hit(i); }); } await S.wait(400);
  },
  /** 自らの腕を裂き、流れ出た血を魔力に変えて送る */
  async bloodtithe(c) {
    const { S, u } = c, t = c.target() || u; u.pose = 'cast'; u.shake = .6; S.to(u, { shake: 0 }, 180); u.flashTone = '#ff5a4a'; u.flash = .8; S.to(u, { flash: 0 }, 220); snd('gash', u, { rate: 1.4, v: .5 }); const at = [u.cx - 7, u.my - 2]; S.show(cut, at, 180, { a: 70, len: 18, w: 2, ramp: BLOOD }); S.burst(...at, 8, { v: [20, 80], gy: 220, ramp: BLOOD }); await S.wait(110); snd('seep', u, { rate: 1.2, v: .6 }); stream(S, at, t, BLOOD); await S.wait(230); S.show(ring, t, 340, { r: 15, flat: .36, foot: true, under: true, ramp: BLOOD }); S.burst(t.cx, t.my, 9, { v: [10, 50], gy: -60, ramp: BLOOD }); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(140);
  },
  /** 三つの刻印が時計の針を進め、刻限の鐘とともに、巨大な鎌が振り下ろされる */
  async deathmark(c) {
    const { S, u } = c, t = c.target(), R = RAMP.nether, p = { spin: .72 }, r = Math.min(50, 26 + t.tall * .4), at = [t.cx, t.my - 4]; S.to(S, { dim: .72 }, 200); u.pose = 'summon'; snd('toll', u, { rate: .8 }); S.show((g, x, y, k, o, s) => clock(g, x, y, k, { r, spin: p.spin, ramp: R }, s), at, 760, { under: true }); S.to(p, { spin: 1 }, 440, ease.in); S.show(gloom, at, 760, { r: r * .8 }); await S.wait(440); snd('toll', t, { rate: 1.1 });
    S.show(scythe, [t.cx + 14, t.my + 12], 360, { len: Math.min(96, 54 + t.tall * .5), a: -52 }); snd('reave', t, { rate: .8 }); await S.wait(150); lift(S); S.light('#e0a0ff', .4, 220); S.shake(5); S.show(crescent, at, 360, { r: r * 1.1, w: 18, ramp: DARK }); S.show(cut, at, 340, { a: 140, len: 100, w: 6, ramp: DARK, delay: -30 }); S.show(shards, at, 560, { r: r * 1.5, n: 18, ramp: R }); S.burst(...at, 22, { kind: 'puff', v: [30, 140], size: [2, 5], drag: 2, ramp: DARK }); c.hit(0, { heavy: 2 }); await S.wait(280);
  },
};

/** 値を蓄えた瞬間の印。u は、値が増えた者 */
export const KEEPS = {
  /** 前の味方の闘気が、後ろの剣士へ流れ込む */
  warcry(S, u, e) { snd('kindle', u, { rate: 1.4, v: .5 }); S.show(flame, [u.cx, u.fy + 1], 380, { h: 18 + e.val * 7, w: 6 }); S.show(ring, u, 340, { r: 12 + e.val * 4, flat: .36, foot: true, under: true, ramp: RAMP.fire }); },
  /** 解析の照準が、敵の弱みを示す */
  analyze(S, u, e) { snd('beam', u, { rate: 1.8, v: .3 }); for (let i = 0; i < e.val; i++) S.show(sight, u, 460, { r: 11 + i * 6, ramp: RAMP.sky, spin: i % 2 ? -1 : 1, delay: i * 50 }); S.show(beam, [u.cx - 16, u.my - 14], 260, { x1: u.cx + 16, y1: u.my - 14, w: 1.5, ramp: RAMP.sky }); },
  /** 死の刻印。数に応じて、時計の針が進む */
  deathmark(S, u, e) { snd('hex', u, { rate: 1.3, v: .5 }); S.show(clock, [u.cx, u.my - 4], 520, { r: 13, spin: e.val / 3, ramp: RAMP.nether }); S.burst(u.cx, u.my - 4, 7, { kind: 'puff', v: [10, 40], size: [2, 3], ramp: RAMP.nether }); },
};
/** 後衛の仲間が、前衛 u へのダメージを防いだ瞬間。m は防いだ仲間 */
export const VOWS = {
  /** 盾兵が割り込み、敵と味方の間で盾を構える */
  shelter(S, u, m) { if (!m) return; S.keep(560); m.trail = true; m.pose = 'ready'; go(S, m, u.cx - 11, u.fy + 1, 60).then(async () => { m.trail = false; await S.wait(260); m.pose = null; S.to(m, { ax: 0, ay: 0 }, 210, ease.both); }); S.show(emblem, [u.cx - 14, u.my], 420, { r: 14, ramp: GUARD }); S.burst(u.cx - 15, u.my, 9, { a: 180, fan: 120, v: [40, 130], kind: 'streak', len: 6, ramp: GUARD }); },
  /** 天から大盾が降り、致命の一撃を遮る */
  aegisvow(S, u, m) { S.keep(760); snd('ward', u, { rate: .7 }); S.show(tower, [u.cx - 13, u.fy + 1], 640, { w: 17, h: 38 }); S.show(emblem, [u.cx - 13, u.my - 4], 620, { r: 20, ramp: RAMP.gold }); S.light('#ffe9a0', .3, 260); S.show(pillar, u, 560, { foot: true, w: 13, ramp: RAMP.gold }); if (m) { S.show(ring, m, 460, { r: 22, ramp: RAMP.gold }); S.show(link, [m.cx, m.my], 360, { x1: u.cx, y1: u.my, ramp: RAMP.gold, w: 2.5 }); } },
  standin(S, u) { S.keep(480); S.show(barrier, u, 420, { r: 18, ramp: RAMP.jade }); S.show(star, [u.cx - 12, u.my], 260, { r: 16, points: 6, ramp: RAMP.jade }); },
};
/** 召喚獣が、仲間の代わりに衝撃を受け止める */
export function sacrifice(S, z) { const tone = SPIRITS[z.src.id].tint; z.flashTone = tone; z.flash = 1; S.to(z, { flash: 0 }, 420); z.trail = true; S.to(z, { ax: -14 }, 70).then(async () => { z.trail = false; await S.wait(110); S.to(z, { ax: 0 }, 200, ease.both); }); S.show(ring, z, 380, { r: z.size * .5, ramp: ['#ffffff', tone, tone, '#1c2430'] }); S.burst(z.cx, z.my, 12, { a: 180, fan: 140, v: [40, 130], kind: 'streak', len: 7, ramp: ['#ffffff', tone, tone, tone] }); }
