// 真価の動き。23の型を、技の属性の色で描く。命中の刻みは型ごとに異なり、割合の小さい連撃から、重い一撃へつながるように定める
// どの型も、使用者の足元に金の輪が開く短い導入の後に始まる。繰り返し目にする演出のため、全長は1.5秒以内にとどめる
import { APEX } from './apex.js';
import { RAMP, TAU, RAD, ease, clamp, dot, glow, arc, cut, star, ring, rays, spikes, bolt, pillar, barrier, beam, orb, thrust, crackle } from './effects.js';
import { crescent, crack, sunburst, blast, comet, lance, emblem, link, lotus, drop, gloom } from './arts.js';
import { clock, shards, surge, prop } from './arts-grand.js';
import { vortex, slices, claws, gleam, boulders } from './elem-fx.js';
import { arrow, sight, sigil } from './arts-hunt.js';
import { wisp } from './arts-soul.js';
import { perform, thud } from './score.js';
import { gash, impact, runner, clone, bell, visible } from './fuse-kit.js';
import { snd, rnd } from './motion.js';
import { center, gather, aura, petals } from './skill-moves.js';

const GOLD = RAMP.gold;
/** 型ごとの譜面。gap は命中の間隔（命中数が多い場合は、先頭から繰り返す）、close は最後の命中までの間隔、big は最後の命中の重さ、ready は初撃までの時間 */
const BEAT = {
  fissure: { ready: 330, gap: [120, 90, 70], close: 260, big: 2 }, shards: { ready: 360, gap: [60], close: 280, big: 1 }, cross: { ready: 300, gap: [320], close: 320, big: 2 }, pillar: { ready: 360, gap: [210, 150, 110], close: 190, big: 2 },
  lance: { ready: 520, gap: [90], close: 200, big: 3 }, vortex: { ready: 340, gap: [130, 105, 85, 65], close: 230, big: 1 }, echo: { ready: 300, gap: [260, 170, 120], close: 170, big: 1 }, clock: { ready: 420, gap: [250], close: 250, big: 2 },
  petal: { ready: 330, gap: [160, 130, 100, 80, 60], close: 220, big: 1 }, volley: { ready: 300, gap: [55, 55, 210], close: 90, big: 1 }, wave: { ready: 380, gap: [180, 140], close: 180, big: 2 }, burst: { ready: 330, gap: [150, 110], close: 240, big: 2 },
  crash: { ready: 600, gap: [120], close: 480, big: 3 }, brand: { ready: 640, gap: [120], close: 300, big: 2 }, rain: { ready: 340, gap: [90, 60, 110, 50, 80], close: 170, big: 1 }, bolt: { ready: 320, gap: [140, 50, 220], close: 150, big: 2 },
  bell: { ready: 460, gap: [420], close: 420, big: 1 }, claw: { ready: 280, gap: [70, 230], close: 230, big: 1 }, soul: { ready: 400, gap: [240, 110], close: 200, big: 1 }, banner: { ready: 380 }, bulwark: { ready: 360 }, bless: { ready: 400 }, dew: { ready: 420, big: 1 },
};
/** 真価の譜面を定める。n は命中数。最後の段は、命中の後に表示する効果（回復、延焼など） */
export function scoreOf(look, n, cycle) {
  const { gap = [120], close = 200, big = 1 } = BEAT[look], out = []; let t = 0;
  for (let i = 0; i < n; i++) { if (i) t += i === n - 1 ? close : gap[(i - 1) % gap.length]; out.push({ t, big: i === n - 1 ? big : 0, ...(cycle ? { el: cycle[i % cycle.length] } : {}) }); }
  out.push({ t: n ? t + 250 : 0, gap: 40 }); return out;
}
const at = (t) => [t.cx, t.my], foot = (t) => [t.cx, t.fy], wideOf = (t) => clamp(t.w, 24, 70);
/** 使用者の動き。物理の職業は武器を振り、魔法の職業は手をかざす */
const act = (S, u, magic) => { u.lean = 0; if (magic) { u.pose = 'cast'; S.to(u, { lean: .1 }, 90); } else { u.pose = 'strike'; u.wa = 60; snd('swing', u, { rate: 1.15, v: .8 }); S.to(u, { wa: -112, lean: .14 }, 90, ease.out); } };

/** 渦。上へ広がる光の帯を重ね、中の敵が見えるように塗りつぶさない。回るほど速くなる */
function whirl(g, x, y, t, { r = 40, h = 58, ramp }, s) {
  const k = Math.sin(Math.PI * clamp(t)) ** .45, spin = s / 95 * (1 + t * .9); if (k < .05) return; glow(g, x, y, r * k, ramp[1], .28); g.save();
  for (let n = 0; n < 7; n++) { const q = n / 6, R = r * (.3 + .7 * q ** .8) * k, Y = y + h * (.5 - q) * k, N = Math.round(12 + R * .6); for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) {
    const p = i / (N - 1), a = spin * (1.5 - q * .5) + n * 1.9 + j * Math.PI + p * 1.9, near = Math.sin(a) > -.1; g.globalAlpha = (near ? .95 : .4) * p; dot(g, x + Math.cos(a) * R, Y + Math.sin(a) * R * .3, 1 + p * (near ? 2.6 : 1.6) * k, ramp[near ? (p > .8 ? 0 : 1) : 2]); } }
  g.restore();
}

/** 型ごとの描き方。x は { S, u, k, n（命中数）, R（段ごとの色）, ramp, T（初撃の対象）, all（全体が対象か）, go（使用者の動き）, l（画面の敵） } */
export const LOOKS = {
  /** 地を走る亀裂 */
  async fissure({ S, u, k, n, R, go }) {
    if (await k.at(0, 170)) { go(); snd('quake', u, { rate: 1.5, v: .7 }); const t = k.t(0); runner(S, [u.cx - 12, u.fy], foot(t), 160, R(0), { size: 4.5, h: 16 }); }
    for (let i = 0; i < n; i++) k.on(i, (t, l) => { for (const v of l) { const w = wideOf(v); S.show(crack, foot(v), 700, { len: 26 + i * 7, n: 6, w: 3.4, ramp: R(i), under: true, a0: i * 40 }); S.show(spikes, foot(v), 360, { h: i === n - 1 ? 40 : 22, n: 4 + i, w: w * .8, ramp: R(i), thick: 5 }); S.dust(v.cx, v.fy, i === n - 1 ? 9 : 4, { v: [30, 110] }); } snd('rock', t, { rate: 1.15 - i * .08, v: .7 }); if (i === n - 1) thud(t, 2); });
  },
  /** 敵を囲む破片が、次々に突き立つ */
  async shards({ S, u, k, n, R, go, T }) {
    snd('glass', u, { rate: 1.2, v: .7 }); const t0 = S.T, span = k.start - S.T; for (const t of T()) S.show((g, x, y, q, o, s) => { const cx = t.cx, cy = t.my; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s / 260, hit = clamp((s - span - i * 55) / 70, 0, 1), r = (34 + 8 * Math.sin(s / 90 + i)) * Math.min(1, s / 160) * (1 - hit); if (hit >= 1) continue; const X = cx + Math.cos(a) * r * 1.25, Y = cy + Math.sin(a) * r * .8; prop(g, X, Y, 0, { id: 'shard', turn: a + Math.PI, z: .1, lit: 0 }); glow(g, X, Y, 9, R(0)[2], .5); star(g, X, Y, .35, { r: 7, points: 4, ramp: R(i % n), turn: a }); } }, at(t), span + 420);
    if (await k.at(0, 60)) go();
    for (let i = 0; i < n; i++) k.on(i, (t, l) => { for (const v of l) { const a = i * 67 + 20; S.show(cut, at(v), 220, { a, len: 34 + (i === n - 1 ? 30 : 0), w: 3.4, ramp: R(i) }); if (i === n - 1) { S.show(shards, at(v), 420, { r: 38, n: 12, ramp: R(i) }); S.show(ring, at(v), 360, { r: 34, w: 3, ramp: R(i) }); } } snd('shatter', t, { rate: 1.5 - (i === n - 1 ? .45 : 0) + i * .04, v: .45 + (i === n - 1 ? .4 : 0) }); });
  },
  /** 十字に交わる太刀筋。1本目の後に、静かな間を置く */
  async cross({ S, u, k, n, R, go, all, l }) {
    if (await k.at(0, 70)) go(); const C = all ? center(l) : null;
    for (let i = 0; i < n; i++) k.on(i, (t, v) => { const p = C ? [C[0], C[1] - 18] : at(t), len = all ? 210 : 96, a = i % 2 ? 38 : 142; S.show(cut, p, 380, { a, len, w: i === n - 1 ? 8 : 5, ramp: R(i) }); S.show(crescent, p, 300, { r: all ? 56 : 30, w: all ? 18 : 12, ramp: R(i) }); for (const f of v) S.burst(...at(f), 7, { a: a + 180, fan: 50, v: [80, 230], kind: 'streak', len: 9, ramp: R(i) }); snd(i ? 'slash' : 'slice', t, { rate: 1 - i * .12 }); if (i === n - 1) { S.show(star, p, 340, { r: all ? 60 : 36, points: 4, ramp: R(i), turn: .78 }); thud(t, 2); } });
    if (n > 1 && await k.at(1, 250)) { S.to(S, { dim: .5 }, 110); u.pose = 'ready'; S.to(u, { wa: 70, lean: -.1 }, 130); snd('gleam', u, { rate: 1.4, v: .7 }); } if (n > 1 && await k.at(1, 70)) go();
  },
  /** 足元から立ち昇る柱 */
  async pillar({ S, u, k, n, R, go, T }) {
    for (const t of T()) S.show(sigil, foot(t), k.start - S.T + 320, { r: wideOf(t) * .62, flat: .34, n: 6, ramp: R(0), under: true }); snd('kindle', u, { rate: 1.1, v: .7 }); if (await k.at(0, 80)) go();
    for (let i = 0; i < n; i++) k.on(i, (t, l) => { const end = i === n - 1; for (const v of l) { const w = wideOf(v) * (end ? .62 : .3), dx = end ? 0 : (i % 2 ? 1 : -1) * v.w * .18; S.show(pillar, [v.cx + dx, v.fy], end ? 560 : 340, { w, ramp: R(i) }); S.show(ring, foot(v), 380, { r: w * 1.9, flat: .34, w: 4, ramp: R(i), under: true }); S.burst(v.cx + dx, v.fy, end ? 14 : 6, { a: -90, fan: 34, v: [90, 260], kind: 'streak', len: 9, ramp: R(i) }); } snd('beam', t, { rate: 1.25 - i * .1, v: .6 + (end ? .3 : 0) }); if (end) thud(t, 2); });
  },
  /** 溜めた力を、1本の槍に集めて貫く */
  async lance({ S, u, k, R, all }) {
    u.pose = 'ready'; S.to(u, { wa: 74, lean: -.14 }, 200); S.to(S, { dim: .55 }, 200); gather(S, () => S.hand(u, 14), 330, R(0), 26, .9); snd('gather', u, { rate: 1.2 });
    if (await k.at(0, 170)) { S.show(star, S.hand(u, 16), 200, { r: 22, points: 4, ramp: R(0) }); snd('lock', u, { rate: 1.3 }); }
    if (await k.at(0, 84)) { const t = k.t(0), [x, y] = S.hand(u, 10), [X, Y] = at(t); u.pose = 'thrust'; u.wa = -90; S.to(u, { lean: .22, ax: u.ax - 7 }, 70, ease.out); snd('ray', u, { rate: 1.3 }); S.show((g, a, b, q) => { const p = ease.in(Math.min(1, q * 1.05)); lance(g, x + (X - x) * p, y + (Y - y) * p, .3, { len: 40, w: 9, ramp: R(0) }); }, [0, 0], 84); }
    k.on(0, (t, l) => { S.to(S, { dim: 0 }, 260); for (const v of l) { S.show(thrust, at(v), 340, { len: all ? 110 : 84, ramp: R(0) }); S.show(sunburst, at(v), 320, { r: 34, n: 9, ramp: R(0) }); for (let i = 0; i < 3; i++) S.show(ring, [v.cx - 10 - i * 13, v.my], 320, { r: 12 + i * 6, w: 3, ramp: R(0), delay: i * 45 }); S.burst(...at(v), 14, { a: 180, fan: 34, v: [120, 320], kind: 'streak', len: 12, ramp: R(0) }); } thud(t, 2); snd('pierce', t, { rate: .8 }); });
  },
  /** 敵を巻き込む渦。回るほど速くなる */
  async vortex({ S, u, k, n, R, go, all, l, T }) {
    const C = all ? center(l) : null, span = k.score[n - 1].t + k.start - S.T, p = C ? [C[0], C[1] - 14] : at(T()[0] || k.main); go(); snd('gale', k.main, { rate: 1.1, v: .8 }); S.show(R(0) === RAMP.dark ? vortex : whirl, p, span + 260, { r: all ? 66 : 40, h: all ? 64 : 58, ramp: R(0) }); S.show(arc, p, span, { r: all ? 74 : 44, from: 0, to: 900, w: 7, flat: .5, ramp: R(n - 1) });
    for (let i = 0; i < n; i++) k.on(i, (t, v) => { for (const f of v) { const a = i * 73; S.show(arc, at(f), 200, { r: 24, from: a, to: a + 220, w: 8, flat: .6, ramp: R(i) }); if (i === n - 1) S.burst(...at(f), 12, { v: [90, 240], kind: 'streak', len: 9, ramp: R(i) }); } snd('sweep', t, { rate: 1 + i * .1, v: .6 }); if (i === n - 1) { S.show(ring, p, 420, { r: all ? 92 : 56, w: 5, flat: .6, ramp: R(i) }); S.show(sunburst, p, 300, { r: all ? 60 : 38, n: 10, ramp: R(i) }); snd('blast', t, { rate: 1.2, v: .7 }); } });
  },
  /** 残像が、遅れて同じ太刀筋をなぞる */
  async echo({ S, u, k, n, R, go }) {
    for (let i = 0; i < n; i++) { k.on(i, (t, l) => { for (const v of l) gash(S, ...at(v), [142, 40, 172, 96][i % 4], { len: 74 - i * 6, r: 28, ramp: R(i) }); snd('slice', t, { rate: 1.05 + i * .14, v: .85 - i * .12 }); if (i === n - 1) S.show(slices, at(t), 300, { r: 32, n: 5, ramp: R(i) }); }); }
    if (await k.at(0, 60)) go(); for (let i = 0; i < n; i++) if (await k.at(i, 140)) { const t = k.t(i), side = i % 2 ? -1 : 1, X = t.cx + side * (t.w * .42 + 9), sx = u.cx; clone(S, u, (q) => [sx + (X - sx) * ease.out(Math.min(1, q * 2.4)), u.fy + (t.fy + 2 - u.fy) * ease.out(Math.min(1, q * 2.4))], 330, { tone: R(i)[2], alpha: .75, flip: side, pose: q3(i) }); snd('dash', t, { rate: 1.4, v: .5 }); }
  },
  /** 時計の針が進み、鐘の音とともに時が動く */
  async clock({ S, u, k, n, R, l, all }) {
    const p = n ? (all ? [center(l)[0], center(l)[1] - 26] : [k.main.cx, k.main.my - 10]) : [u.cx, u.fy - 34], r = n ? 44 : 26; S.show(clock, p, k.start - S.T + 460, { r, spin: n ? 5 : 3, ramp: R(0) }); u.pose = 'summon'; u.wa = 0; for (let i = 0; i < 3; i++) S.wait(70 + i * 100).then(() => snd('lock', k.main, { rate: 1.3 + i * .12, v: .6 }));
    if (n && await k.at(0, 170)) S.to(S, { dim: .5 }, 120); k.on(0, (t, v) => { snd('toll', t, { rate: 1.5, v: .8 }); S.show(ring, p, 460, { r: r * 1.7, w: 4, ramp: R(0) }); for (const f of n ? v : []) { S.show(cut, at(f), 300, { a: 90, len: 80, w: 4, ramp: R(0) }); S.show(star, at(f), 280, { r: 28, points: 4, ramp: R(0) }); } S.to(S, { dim: 0 }, 260); if (!n) up(S, k, R(0)); });
  },
  /** 舞い散る花びらが刃に変わる */
  async petal({ S, u, k, n, R, go, l, T }) {
    const P = R(0) === RAMP.cut ? RAMP.pink : R(0); if (!n) { u.pose = 'summon'; petals(S, 620, [150, 300, 40, 110], P, { p: 1 }); snd('petal', u, { rate: .95 }); k.on(0, () => { up(S, k, P); snd('bloom', u, { rate: 1.1, v: .7 }); }); return; }
    const xs = l.map((f) => f.cx); petals(S, k.score[n - 1].t + 420, [Math.min(...xs) - 26, Math.max(...xs) + 60, S.top + 24, 120], P, { p: 1 }); snd('petal', u, { rate: 1 }); if (await k.at(0, 80)) go();
    for (let i = 0; i < n; i++) k.on(i, (t, v) => { for (const f of v) { S.show(cut, [f.cx + rnd(-6, 6), f.my + rnd(-7, 7)], 240, { a: [28, 152, 74, 118, 8, 98][i % 6], len: 40 + i * 5, w: 3, ramp: P }); S.burst(...at(f), 4, { kind: 'leaf', v: [30, 90], size: [3, 5], ms: [420, 700], ramp: P }); if (i === n - 1) { S.show(lotus, at(f), 460, { r: 30, ramp: P }); S.burst(...at(f), 12, { kind: 'leaf', v: [50, 150], size: [3, 6], ms: [500, 900], ramp: P }); } } snd(i === n - 1 ? 'slash' : 'slice', t, { rate: 1.3 + i * .05 - (i === n - 1 ? .35 : 0), v: .6 }); });
  },
  /** 2組に分けて放つ連射 */
  async volley({ S, u, k, n, R, magic }) {
    for (let i = 0; i < n; i++) { const T = i; (async () => { if (!await k.at(T, 110)) return; if (T % 3 === 0) { u.pose = magic ? 'cast' : 'strike'; u.lean = .14; S.to(u, { lean: 0 }, 130); } for (const t of k.all(T).slice(0, 5)) { const sx = u.cx - 10, sy = u.fy - u.alt - 16 - (T % 3) * 8, dx = rnd(-7, 7), dy = rnd(-9, 9); S.show((g, a, b, q) => { const X = sx + (t.cx + dx - sx) * q, Y = sy + (t.my + dy - sy) * q - Math.sin(q * Math.PI) * (10 + T * 3); arrow(g, X, Y, .4, { a: Math.atan2(t.my + dy - sy, t.cx + dx - sx) / RAD, len: 11, tail: 30, ramp: R(T) }, 0); }, [0, 0], 110); } snd('shot', u, { rate: 1.25 + (T % 3) * .12, v: .6 }); })(); }
    for (let i = 0; i < n; i++) k.on(i, (t, l) => { for (const v of l) { S.show(star, [v.cx + rnd(-8, 8), v.my + rnd(-9, 9)], 200, { r: i === n - 1 ? 30 : 15, points: 4, ramp: R(i) }); S.burst(...at(v), 5, { a: 180, fan: 70, v: [60, 200], kind: 'streak', len: 8, ramp: R(i) }); } if (i === n - 1) snd('blast', t, { rate: 1.4, v: .6 }); });
  },
  /** 右から左へ、寄せては返す波 */
  async wave({ S, u, k, n, R, l, elem }) {
    const y = center(l)[1], wet = ['water', 'ice', 'dark'].includes(elem);
    for (let i = 0; i < n; i++) (async () => { if (!await k.at(i, 240)) return; u.pose = 'strike'; u.wa = 60; S.to(u, { wa: -112 }, 100, ease.out); snd(wet ? 'splash' : 'sweep', k.main, { rate: 1.05 - i * .08, v: .7 }); const h = 30 + i * 12, r = R(i); S.show((g, a, b, q, o, s) => { const x = 214 - q * 190; if (wet) surge(g, x, y + 6, .3 + Math.abs(q - .5) * .5, { h, w: 58, ramp: r }, s); else { g.save(); g.globalAlpha *= Math.min(1, q * 6, (1 - q) * 5); crescent(g, x, y - 22, .28, { r: 30 + i * 9, w: 14 + i * 3, ramp: r }); crescent(g, x + 9, y - 22, .3, { r: 24 + i * 9, w: 8, ramp: r }); g.restore(); } }, [0, 0], 420); S.during(380, (q) => { for (let j = 0; j < 2; j++) S.grain({ x: 214 - q * 190 + rnd(-8, 12), y: y + rnd(-h, 4), vx: rnd(20, 90), vy: rnd(-60, 10), gy: 120, size: rnd(1.5, 3.4), end: .5, ms: rnd(200, 420), ramp: r }); }); })();
    for (let i = 0; i < n; i++) { k.set(i, { gap: 55 }); k.on(i, (t, v) => { for (const [j, f] of v.entries()) { S.show(cut, at(f), 280, { a: 176 - i * 14, len: 70, w: 4 + i, ramp: R(i), delay: j * 55 }); } if (i === n - 1) thud(t, 2); }); }
  },
  /** 連なって起きる爆発 */
  async burst({ S, u, k, n, R, go, T }) {
    for (const t of T()) { gather(S, () => at(t), k.start - S.T, R(0), 30, .8); S.show(orb, at(t), k.start - S.T, { r: 9, ramp: R(0) }); } snd('gather', u, { rate: 1.4, v: .7 }); if (await k.at(0, 70)) go();
    for (let i = 0; i < n; i++) k.on(i, (t, l) => { const end = i === n - 1; for (const v of l) { const dx = end ? 0 : (i % 2 ? -1 : 1) * v.w * .24, dy = end ? 0 : i % 2 ? -8 : 6; S.show(blast, [v.cx + dx, v.my + dy], end ? 480 : 340, { r: end ? 36 : 19, ramp: R(i) }); if (end) { S.show(ring, foot(v), 460, { r: 54, flat: .34, w: 5, ramp: R(i), under: true }); S.burst(...at(v), 16, { v: [80, 230], gy: 200, size: [2, 4], ramp: R(i) }); } } snd('blast', t, { rate: 1.35 - i * .14, v: .55 + (end ? .35 : 0) }); if (end) thud(t, 2); });
  },
  /** 天からの、重い一撃 */
  async crash({ S, u, k, n, R, magic }) {
    const t = k.t(0), p = foot(t); u.pose = magic ? 'summon' : 'ready'; u.wa = magic ? 0 : 40; S.to(S, { dim: .68 }, 260); S.show(sight, p, 560, { r: 30, ramp: R(0) }); snd('gather', u, { rate: .85 }); gather(S, () => [t.cx, S.top + 14], 430, R(0), 40, 1); S.show(orb, [t.cx, S.top + 14], 500, { r: 15, ramp: R(0) });
    if (await k.at(0, 190)) snd('fall', t, { rate: 1.6 }); if (await k.at(0, 110)) { act(S, u, magic); S.show((g, a, b, q) => comet(g, t.cx + 30 * (1 - q), S.top + 14 + (t.my - S.top - 14) * ease.in(q), .3, { r: 16, a: 104, len: 64, ramp: R(0) }), [0, 0], 110); }
    k.on(0, (v, l) => { S.to(S, { dim: .1 }, 300); S.show(sunburst, at(v), 380, { r: 54, n: 12, ramp: R(0) }); S.show(blast, at(v), 460, { r: 34, ramp: R(0) }); impact(S, v.cx, v.fy, { r: 96, len: 56, n: 9, ramp: R(0), dust: 16 }); S.show(boulders, foot(v), 480, { h: 30, n: 7, w: 60, ramp: RAMP.stone }); for (const f of l.slice(1)) S.show(ring, foot(f), 380, { r: 30, flat: .34, ramp: R(0), under: true }); S.shake(4); thud(v, 3); });
    for (let i = 1; i < n; i++) k.on(i, (v) => { S.show(blast, at(v), 420, { r: 30, ramp: R(i) }); thud(v, 2); });
  },
  /** 大きな盾が立ち上がる */
  async bulwark({ S, u, k, n, R }) {
    const l = k.mates(0).length ? k.mates(0) : [u]; u.pose = 'brace'; snd('brace', u, { rate: 1.1 }); for (const v of l) { gather(S, () => [v.cx, v.fy - 14], 260, R(0), 22, .5); }
    k.on(0, () => { snd('slab', u, { rate: 1.1 }); snd('ward', u, { rate: 1.05 }); S.shake(1.6); for (const [i, v] of l.entries()) { S.show(barrier, v, 620, { r: 21, ramp: R(0), delay: i * 45 }); S.show(ring, v, 420, { r: 28, flat: .36, foot: true, under: true, ramp: R(0), delay: i * 45 }); S.dust(v.cx - 8, v.fy, 4); } up(S, k, R(0)); });
    if (!n && visible(S).some((f) => k.all(0).includes(f))) for (const f of k.all(0)) S.show(ring, at(f), 420, { r: 24, ramp: R(0) });
  },
  /** 天から降りる光の祝福 */
  async bless({ S, u, k, R }) {
    const l = k.mates(0).length ? k.mates(0) : [u]; u.pose = 'summon'; u.wa = 0; S.to(S, { dim: .32 }, 200); S.show(emblem, [u.cx, S.top + 34], 760, { r: 20, ramp: R(0) }); snd('chant', u, { rate: 1.3, v: .7 }); aura(S, u, 300, R(0), 9);
    if (!k.has(0)) return S.wait(300); if (await k.at(0, 150)) for (const [i, v] of l.entries()) S.show((g, x, y, q) => beam(g, v.cx, v.fy, q, { x1: v.cx + 5, y1: S.top + 4, w: 7, ramp: R(0) }), [0, 0], 420, { delay: i * 40 });
    k.on(0, () => { S.to(S, { dim: 0 }, 300); snd('raise', u, { rate: 1.1 }); up(S, k, R(0)); for (const v of l) S.show(star, [v.cx, v.fy - 14], 320, { r: 20, points: 4, ramp: R(0) }); });
  },
  /** 一滴のしずくが落ち、癒やしの輪が広がる */
  async dew({ S, u, k, n, R }) {
    const end = n, l = k.mates(end), G = n ? R(0) : R(0) === RAMP.light ? GOLD : R(0), p = l.length ? [l.reduce((q, v) => q + v.cx, 0) / l.length, l.reduce((q, v) => q + v.fy, 0) / l.length] : [u.cx, u.fy], X = n ? k.main.cx : p[0], Y = n ? k.main.fy : p[1]; u.pose = 'summon'; u.wa = 0;
    S.show((g, a, b, q, o, s) => { const h = ease.in(clamp((q - .3) / .7, 0, 1)), y = S.top + 24 + (Y - 6 - S.top - 24) * h; drop(g, X, y, .4, { r: 7 * Math.min(1, q * 5), ramp: G }, s); glow(g, X, y, 20, G[2], .5); }, [0, 0], k.start - S.T); snd('gleam', u, { rate: 1.5, v: .7 });
    k.on(0, () => { snd('splash', u, { rate: 1.6, v: .6 }); for (let i = 0; i < 3; i++) S.show(ring, [X, Y], 620, { r: 24 + i * 22, flat: .34, w: 4, ramp: G, under: true, delay: i * 90 }); S.burst(X, Y - 4, 14, { a: -90, fan: 100, v: [40, 130], gy: 220, size: [1.5, 3], ramp: G }); for (const f of n ? k.all(0) : []) S.show(sunburst, at(f), 320, { r: 26, n: 8, ramp: G }); if (!n) mend(S, k, 0); }); if (n) k.on(n, () => mend(S, k, n));
  },
  /** 敵に焼き付く刻印 */
  async brand({ S, u, k, n, R, T, magic }) {
    u.pose = magic ? 'cast' : 'ready'; const l = T(), span = k.start - S.T; snd('lock', u, { rate: 1 }); for (const [i, t] of l.entries()) S.show((g, x, y, q) => { const z = 1 + (1 - ease.out(Math.min(1, q * 2.2))) * 1.4; g.save(); g.globalAlpha *= Math.min(1, q * 4); sigil(g, t.cx, t.my, .35, { r: 21 * z, flat: 1, n: 6, ramp: R(i) }, q * 900); glow(g, t.cx, t.my, 24 * z, R(i)[2], .3 + .3 * q); g.restore(); }, [0, 0], span + 40);
    if (await k.at(0, 230)) { S.to(S, { dim: .5 }, 140); snd('gleam', u, { rate: 1.1 }); } if (await k.at(0, 70)) act(S, u, magic);
    for (let i = 0; i < n; i++) k.on(i, (t, v) => { S.to(S, { dim: 0 }, 240); for (const f of v) { S.show(gleam, at(f), 420, { r: 34, ramp: R(i) }); S.show(ring, at(f), 380, { r: 36, w: 4, ramp: R(i) }); S.burst(...at(f), 10, { v: [60, 180], size: [1.5, 3.4], ramp: R(i) }); } snd('smash', t, { rate: 1.2, v: .8 }); });
  },
  /** 空から降り注ぐ雨。間隔は不ぞろい */
  async rain({ S, u, k, n, R, magic, elem }) {
    u.pose = magic ? 'summon' : 'aim'; u.wa = magic ? 0 : -30; snd(magic ? 'chant' : 'twang', u, { rate: 1.3, v: .7 }); const rock = elem === 'earth';
    for (let i = 0; i < n; i++) { (async () => { if (!await k.at(i, 170)) return; for (const t of k.all(i)) { const dx = rnd(-8, 8), a = 104; S.show((g, x, y, q) => { const d = (1 - ease.in(q)) * 150, X = t.cx + dx - Math.cos(a * RAD) * d, Y = t.my - Math.sin(a * RAD) * d; if (rock) comet(g, X, Y, .3, { r: i === n - 1 ? 10 : 6, a, len: 28, ramp: R(i), rock: true }); else if (elem === 'dark' || elem === 'water') { cut(g, X, Y - 8, .3, { a: a, len: 26, w: 3, ramp: R(i) }); drop(g, X, Y, .4, { r: 4, ramp: R(i) }, 0); } else arrow(g, X, Y, .4, { a, len: 14, tail: 36, ramp: R(i) }, 0); }, [0, 0], 170); } snd('fall', k.t(i), { rate: 2 + (i % 3) * .1, v: .35 }); })();
      k.on(i, (t, l) => { for (const v of l) { S.show(star, [v.cx + rnd(-6, 6), v.my], 220, { r: i === n - 1 ? 32 : 17, points: 5, ramp: R(i) }); S.show(ring, foot(v), 280, { r: i === n - 1 ? 34 : 18, flat: .34, ramp: R(i), under: true }); if (rock) S.dust(v.cx, v.fy, 4); } snd(rock ? 'rock' : elem === 'water' || elem === 'dark' ? 'splash' : 'pierce', t, { rate: 1.3 - (i === n - 1 ? .3 : 0), v: .5 }); }); }
  },
  /** 不規則に落ちる雷 */
  async bolt({ S, u, k, n, R, go, T, l }) {
    snd('spark', u, { rate: 1.1 }); S.to(S, { dim: .5 }, 180); for (const t of T()) S.show((g, x, y, q, o, s) => crackle(g, t.cx - t.w / 2, t.my - 18, t.w, 36, Math.floor(s / 50), R(0), 3), [0, 0], k.start - S.T); if (await k.at(0, 60)) go(); let from = null;
    for (let i = 0; i < n; i++) k.on(i, (t, v) => { const end = i === n - 1; for (const f of v) { S.show(bolt, foot(f), end ? 420 : 260, { top: S.top - 10, spread: end ? 16 : 9, w: end ? 6 : 3.4, ramp: R(i) }); S.show(star, at(f), 240, { r: end ? 34 : 20, points: 6, ramp: R(i) }); } if (from && from !== t) S.show(link, at(t), 240, { x1: from.cx, y1: from.my, ramp: R(i), w: 3 }); from = t; snd(end ? 'thunder' : 'zap', t, { rate: end ? 1.1 : 1.2 + i * .1, v: .7 }); if (end) { S.to(S, { dim: 0 }, 260); S.light(R(i)[1], .24, 160); } });
  },
  /** 弔いの鐘が鳴る */
  async bell({ S, u, k, n, R, l }) {
    const B = { a: 0, swing: 0 }, p = [center(l)[0], S.top + 26], span = k.start - S.T + k.score[Math.max(0, n - 1)].t + 420; S.to(S, { dim: .6 }, 260); S.to(B, { a: 1 }, 220); S.show((g) => bell(g, p[0], p[1], 0, { r: 15, swing: B.swing, a: B.a }), [0, 0], span); u.pose = 'summon'; u.wa = 0; S.wait(span - 200).then(() => S.to(B, { a: 0 }, 180));
    for (let i = 0; i < n; i++) { (async () => { if (await k.at(i, 150)) S.to(B, { swing: i % 2 ? -.42 : .42 }, 140, ease.in); })(); k.on(i, (t, v) => { S.to(B, { swing: 0 }, 260); snd('toll', t, { rate: 1.05 - i * .1 }); S.shake(1.6 + i); for (let j = 0; j < 2; j++) S.show(ring, [p[0], p[1] + 16], 620, { r: 70 + j * 46, w: 4, flat: .7, ramp: R(i), delay: j * 80 }); for (const f of v) { S.show(gloom, at(f), 420, { r: 24, ramp: R(i) }); S.burst(...at(f), 7, { a: -90, fan: 90, v: [30, 110], ramp: R(i) }); } if (i === n - 1) S.to(S, { dim: 0 }, 420); }); }
  },
  /** 獣の爪が、素早く2度、間を置いてもう1度裂く */
  async claw({ S, u, k, n, R, go }) {
    if (await k.at(0, 60)) go(); for (let i = 0; i < n; i++) k.on(i, (t, l) => { const end = i === n - 1, a = i % 2 ? 40 : 140; for (const v of l) { S.show(claws, [v.cx, v.my], end ? 420 : 300, { r: end ? 36 : 25, n: end ? 4 : 3, a, ramp: R(i) }); S.burst(...at(v), end ? 12 : 6, { a: i % 2 ? 210 : -30, fan: 60, v: [70, 210], kind: 'streak', len: 8, ramp: R(i) }); } snd(end ? 'gash' : 'cut', t, { rate: 1.15 - (end ? .2 : 0), v: .8 }); });
    if (n > 1 && await k.at(n - 1, 190)) { u.pose = 'ready'; S.to(u, { wa: 60, lean: -.1 }, 100); snd('growl', k.main, { rate: 1.5, v: .5 }); } if (n > 1 && await k.at(n - 1, 60)) go();
  },
  /** 魂が使用者を離れ、弧を描いて敵を打つ */
  async soul({ S, u, k, n, R }) {
    u.pose = 'summon'; u.wa = 0; aura(S, u, 300, R(0), 8); snd('howl', u, { rate: 1.5, v: .5 }); if (!n) { S.show(wisp, [u.cx, u.fy - 20], 720, { size: 2, ramp: R(0) }); k.on(0, () => { up(S, k, R(0)); snd('revive', u, { rate: 1.1, v: .7 }); S.show(sunburst, [u.cx, u.fy - 14], 420, { r: 34, n: 10, ramp: R(0) }); }); return; }
    for (let i = 0; i < n; i++) { (async () => { if (!await k.at(i, 330)) return; for (const [j, t] of k.all(i).entries()) { const sx = u.cx, sy = u.fy - 20, up1 = (i % 2 ? 1 : -1) * (30 + j * 8); S.show((g, x, y, q, o, s) => { const p = ease.in(q), X = sx + (t.cx - sx) * p, Y = sy + (t.my - sy) * p + Math.sin(p * Math.PI) * up1; wisp(g, X, Y, .4, { size: 1, ramp: R(i) }, s); }, [0, 0], 330); } })(); k.on(i, (t, l) => { for (const v of l) { S.show(gloom, at(v), 360, { r: i === n - 1 ? 34 : 22, ramp: R(i) }); S.show(ring, at(v), 300, { r: i === n - 1 ? 36 : 22, ramp: R(i) }); S.burst(...at(v), 7, { v: [40, 150], ramp: R(i) }); } snd('gloom', t, { rate: 1.3 - i * .08, v: .7 }); }); }
  },
  /** 光の旗印を掲げ、仲間を鼓舞する */
  async banner({ S, u, k, R }) {
    u.pose = 'summon'; u.wa = 0; aura(S, u, 380, R(0), 10); snd('kindle', u, { rate: 1.2 }); S.show(emblem, [u.cx, u.fy - 46], 760, { r: 17, ramp: R(0) }); if (await k.at(0, 90)) S.to(u, { alt: 4 }, 80);
    k.on(0, () => { S.to(u, { alt: 0 }, 90); snd('rouse', u, { rate: 1.1, v: .8 }); snd('raise', u, { rate: 1.2, v: .7 }); S.show(rays, u, 420, { r: 40, ramp: R(0) }); S.show(ring, u, 460, { r: 46, flat: .36, foot: true, under: true, w: 5, ramp: R(0) }); up(S, k, R(0)); });
  },
};
const q3 = (i) => ['strike', 'slash2', 'rise'][i % 3];
/** 味方への効果。足元の輪と、立ち昇る光 */
const up = (S, k, ramp) => { for (const [i, v] of k.mates(k.score.length - 1).entries()) { S.show(ring, v, 420, { r: 22, flat: .36, foot: true, under: true, ramp, delay: i * 45 }); aura(S, v, 260, ramp, 9); } };
/** 回復の光 */
const mend = (S, k, i) => { for (const v of k.mates(i)) { S.burst(v.cx, v.fy - 12, 8, { kind: 'plus', v: [10, 40], gy: -60, ms: [380, 700], ramp: RAMP.heal }); S.show(ring, v, 420, { r: 20, flat: .36, foot: true, under: true, ramp: RAMP.heal }); } };

/** 導入。足元に金の輪が開き、体が一瞬輝く */
async function enter(S, u, ramp) {
  snd('gleam', u, { rate: .82 }); snd('summon', u, { rate: 1.5, v: .5 }); S.num(u, 'MAXボーナス', { tone: 'crit', big: true, icon: 'new' }); u.flashTone = '#fff4c0'; u.flash = .9; S.to(u, { flash: 0 }, 240);
  S.show(ring, u, 420, { r: 34, flat: .36, w: 5, foot: true, under: true, ramp: GOLD }); S.show(sigil, foot(u), 760, { r: 24, flat: .36, n: 8, ramp: GOLD, under: true }); S.show(star, [u.cx, u.fy - u.alt - 13], 260, { r: 30, points: 4, ramp: GOLD }); S.burst(u.cx, u.fy - 4, 10, { a: -90, fan: 60, v: [40, 140], gy: -20, ramp }); await S.wait(110);
}
export const APEX_MOVES = {
  async apex(c) {
    const { S, u, act: a } = c, plan = APEX[a.apex], n = a.steps || 0, score = scoreOf(a.look, n, a.cycle), base = RAMP[a.elem] || RAMP.cut, kin = plan.tint ? RAMP[plan.tint] : base, R = (i) => (a.cycle ? RAMP[a.cycle[i % a.cycle.length]] : kin);
    await enter(S, u, kin); const k = perform(c, { score, ready: BEAT[a.look].ready, rest: n ? 230 : 320, ramp: kin }), l = visible(S), magic = u.src?.job && ['mage', 'healer', 'summoner'].includes(u.src.job);
    const x = { S, u, k, n, R, l: l.length ? l : [k.main], all: a.all, elem: a.elem, magic, go: () => act(S, u, magic), T: () => { const s = k.all(0); return s.length ? s : l.filter((f) => a.target && S.unit(a.target) === f); } };
    if (k.last >= 0 || !n) await LOOKS[a.look](x); await k.done();
  },
};
