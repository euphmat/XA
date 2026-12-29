// スキルごとの動き（基本の技は moves.js）。c は moves.js の playTurn が渡す、行動1回分の情報
import { RAMP, ease, dot, glow, arc, cut, star, ring, rays, circle, orb, flame, spikes, bolt, cloud, pillar, barrier, beam, whirl, gust, crackle, drawPic } from './effects.js';
import { crescent, crack, sunburst, rift, gloom, comet, blast, phoenix, sun, tornado, lance, flake, iceblock, link, storm, dragon, emblem, tower, fist, ribbon, worldtree, drop, skull, lotus } from './arts.js';
import { snd, rnd, pic, go, jump, rush, swing, aim, chant, release, lift, toss, soothe } from './motion.js';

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
/** 香炉を掲げ、煙を隊へ流す */
export async function burn(c, ramp, ms) {
  const { S, u } = c; u.bare = true; u.pose = 'cast'; snd('incense', u); S.to(u, { ax: -8 }, 130); S.to(S, { dim: .3 }, 220); const at = [u.cx - 15, u.my - 2]; S.show(pic, at, ms, { name: 'censer', pop: true }); S.show((g, x, y) => glow(g, x, y, 15, ramp[2], .8), at, ms);
  S.during(ms, () => { if (Math.random() < .5) S.grain({ kind: 'puff', x: at[0] + rnd(-2, 2), y: at[1] - 7, vx: rnd(-5, 14), vy: rnd(-34, -18), wave: 12, size: rnd(2, 4), ms: rnd(500, 900), ramp }); }); await S.wait(240);
  allies(S).forEach((a, i) => S.show(ribbon, [at[0], at[1] - 6], 900, { x1: a.cx, y1: a.my, amp: 8, w: 6, ramp, phase: i * 1.6, bend: 22, delay: i * 70 })); await S.wait(420);
}
/** 薬瓶を味方へ投げる。自分の場合は、その場で掲げる */
export async function pour(c, name, ramp) {
  const { S, u } = c, t = c.target() || u; u.bare = true; u.pose = 'cast'; snd('cork', u); S.to(u, { ax: -7 }, 110); S.show(pic, [u.cx - 14, u.my - 11], 240, { name, pop: true }); gather(S, () => [u.cx - 14, u.my - 11], 200, ramp, 15); await S.wait(230);
  if (t !== u) { u.pose = 'win'; snd('swing', u, { rate: 1.2, v: .6 }); await toss(S, [u.cx - 8, u.my - 9], [t.cx, t.my - 4], 290, 30, (g, x, y, k) => { drawPic(g, name, x, y, k * 8); S.grain({ x, y, vy: rnd(5, 20), size: 1.5, ms: 260, ramp }); }); } snd('glass', t, { v: .5, rate: 1.3 }); S.burst(t.cx, t.my, 14, { v: [20, 80], gy: 80, ramp }); u.bare = false; return t;
}
/** 薬瓶を敵へ投げる */
export async function hurl(c, name, to, ramp, h = 34) {
  const { S, u } = c; u.bare = true; u.pose = 'ready'; await S.to(u, { ax: -8, lean: -.12 }, 180); snd('cork', u); S.show(pic, [u.cx + 6, u.my - 8], 110, { name }); await S.wait(100); u.pose = 'strike'; snd('swing', u, { rate: .85 }); S.to(u, { lean: .18, ax: -16 }, 90);
  await toss(S, [u.cx - 9, u.my], to, 340, h, (g, x, y, k) => { drawPic(g, name, x, y, -k * 9); if (Math.random() < .5) S.grain({ x, y, vy: rnd(5, 20), size: 1.5, ms: 260, ramp }); }); S.burst(...to, 14, { v: [40, 130], gy: 220, ramp: RAMP.guard, size: [1, 2] });
}

/** 氷の槍を扇状に並べ、1本ずつ撃ち出す。固有装備で本数が増えた場合の、氷槍の術 */
async function volley(c) {
  const { S, u } = c, n = c.count, spot = (i) => [u.cx - 16 - Math.sin((i + .5) / n * Math.PI) * 14, u.my - 34 + i * 40 / n], gone = []; await chant(c, RAMP.ice, 240);
  for (let i = 0; i < n; i++) { const from = spot(i); snd('freeze', u, { v: .4, rate: 1.2 + i * .1 }); S.show((g, x, y, k, o, s) => { if (!gone[i]) lance(g, x, y + Math.sin(s / 90 + i) * .8, Math.min(1, s / 200), { len: 32, w: 4.5 }); }, from, 1600); S.burst(...from, 6, { v: [10, 50], ramp: RAMP.ice }); await S.wait(70); } await S.wait(130); release(S, u);
  await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 115); const t = c.target(i), a = spot(i); gone[i] = true; snd('shot', u, { rate: 1.4 + i * .06 }); await toss(S, a, [t.cx + 6, t.my], 160, 0, (g, x, y) => { lance(g, x, y, 1, { len: 34, w: 4.5 }); S.grain({ kind: 'streak', len: 7, x: x + rnd(4, 18), y: y + rnd(-4, 4), vx: rnd(60, 130), size: 1.25, ms: 220, ramp: RAMP.ice }); }); S.show(star, [t.cx, t.my], 260, { r: 16, points: 6, ramp: RAMP.ice }); S.show(spikes, [t.cx, t.fy], 380, { h: t.tall * .45 + 5, w: t.w * .26, n: 4 }); snd('shatter', t, { v: .7 }); S.burst(t.cx, t.my, 14, { a: 180, fan: 150, v: [50, 170], gy: 160, size: [1.5, 3], ms: [300, 560], ramp: RAMP.ice }); c.hit(i, { heavy: .5 }); })); await S.wait(300); lift(S);
}

export const ARTS = {
  /* ==== 剣士：剛剣 ==== */
  /** 頭上へ跳び、真下へ斬り下ろして守りを砕く */
  async guardbreak(c) {
    const { S, u } = c, t = c.target(); await rush(S, u, t, { ms: 200, gap: 12 }); u.pose = 'win'; u.wa = 0; await S.to(u, { sy: .84, sx: 1.08 }, 80); u.sy = 1; u.sx = 1; u.trail = true; snd('leap', u); S.dust(u.cx, u.fy, 8); S.to(u, { alt: 48, wa: 20 }, 190); await go(S, u, t.cx + 9, t.fy + 1, 200, ease.out); S.show(star, [u.cx - 3, u.my - 22], 170, { r: 9, points: 4, ramp: RAMP.gold }); await S.wait(90);
    snd('sweep', u, { rate: 1.3 }); u.pose = 'strike'; S.to(u, { wa: -150 }, 85); await S.to(u, { alt: 0 }, 85, ease.in3); u.trail = false; const [x, y] = [t.cx, t.my]; S.show(cut, [x, y - 4], 320, { a: 92, len: t.tall + 36, w: 6, ramp: RAMP.gold, delay: -30 }); S.show(star, [x, t.top + 6], 260, { r: 18, delay: -40 }); S.show(crack, [x, t.fy], 520, { len: 34, n: 6, ramp: RAMP.gold, w: 2, under: true }); S.dust(x, t.fy, 12);
    for (let i = 0; i < 9; i++) S.grain({ x: x + rnd(-6, 6), y: t.top + 6, vx: rnd(-90, 90), vy: rnd(-120, -30), gy: 380, size: rnd(2, 4), end: 2, ms: rnd(360, 620), ramp: RAMP.stone }); c.hit(0, { heavy: 1 }); t.sy = .82; S.to(t, { sy: 1 }, 260, ease.back); await S.wait(300);
  },
  /** 大地を踏みしめ、刀身に気を練り上げる */
  async charge(c) {
    const { S, u } = c; snd('focus', u, { rate: .8 }); u.pose = 'ready'; u.wa = 45; await S.to(u, { ax: -8, sy: .92, sx: 1.06 }, 130); S.to(S, { dim: .4 }, 240); u.shake = .7; S.show(circle, u, 1000, { foot: true, under: true, r: 20, ramp: RAMP.gold }); for (let i = 0; i < 3; i++) S.show((g, x, y, k, o) => ring(g, x, y, 1 - k, o), u, 300, { r: 40, flat: .36, foot: true, under: true, ramp: RAMP.gold, delay: i * 170 });
    aura(S, u, 760, RAMP.gold); gather(S, () => S.hand(u, 13), 640, RAMP.gold, 30, 1); S.during(700, () => { if (Math.random() < .3) S.grain({ x: u.cx + rnd(-22, 22), y: u.fy + rnd(-2, 4), vy: rnd(-40, -16), size: rnd(1.5, 3), end: 1.5, ms: 480, ramp: RAMP.stone }); }); S.show((g) => { const [x, y] = S.hand(u, 11); glow(g, x, y, 16, '#ffc850', .8); }, u, 780); await S.wait(700);
    u.shake = 0; u.pose = 'win'; u.wa = 0; S.to(u, { sy: 1, sx: 1 }, 80); const [x, y] = S.hand(u, 20); snd('raise', u); S.show(star, [x, y], 360, { r: 15, points: 4, ramp: RAMP.gold }); S.show(ring, u, 420, { r: 34, ramp: RAMP.gold }); S.light('#fff0b0', .2, 200); S.shake(1.5); c.hit(0); lift(S); await S.wait(320);
  },
  /** 三日月形の斬撃を飛ばし、空ごと断つ */
  async cleave(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .5 }, 180); snd('focus', u); u.pose = 'ready'; u.wa = 60; u.trail = true; await go(S, u, 214, t.fy * .5 + u.y * .5, 200, ease.both); u.trail = false; gather(S, () => S.hand(u, 14), 300, RAMP.cut, 28, 1); S.show((g) => { const [x, y] = S.hand(u, 12); glow(g, x, y, 18, '#7fe0c4', .9); }, u, 330); S.to(u, { wa: 92, lean: -.16, sy: .94 }, 280); await S.wait(300);
    snd('gale', u); u.pose = 'strike'; S.to(u, { wa: -120, lean: .24, sy: 1 }, 80); S.show(arc, [u.cx - 4, u.my], 260, { r: 30, from: -80, to: -260, w: 14, delay: -60 }); const p = { u: 0 }, x0 = u.cx - 16, y0 = u.my; S.show((g, x, y, k) => { const X = x0 + (t.cx - 60 - x0) * p.u, Y = y0 + (t.my - y0) * Math.min(1, p.u * 1.4); crescent(g, X + 22, Y, k, { r: 30, w: 15 }); for (let i = 0; i < 3; i++) S.grain({ kind: 'streak', len: 9, x: X + rnd(6, 22), y: Y + rnd(-27, 27), vx: rnd(60, 160), vy: rnd(-12, 12), size: 1.25, ms: rnd(160, 320) }); if (Math.random() < .5) S.dust(X, t.fy + 2, 2); }, [0, 0], 300); S.to(p, { u: 1 }, 300, ease.in); await S.wait(190);
    S.show(cut, [t.cx, t.my], 460, { a: 172, len: 130, w: 7, delay: -30 }); S.light('#eafff6', .3, 160); c.hit(0, { heavy: 1.8 }); S.burst(t.cx, t.my, 24, { a: 180, fan: 120, v: [80, 230], kind: 'streak', len: 12 }); S.show(gust, [t.cx - 6, t.my], 360, { ramp: RAMP.cut }); await S.wait(120); S.show(cut, [t.cx, t.my + 2], 380, { a: 176, len: 90, w: 2 }); await S.wait(260); lift(S); await S.wait(120);
  },
  /** 天を衝く光の剣を振り下ろし、天地を分かつ */
  async heaven(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .78 }, 260); snd('rumble', u); u.pose = 'win'; u.wa = 0; await go(S, u, 206, u.y, 240, ease.both); u.shake = .6; S.show(sunburst, u, 1000, { r: 74, ramp: RAMP.gold }); S.show(circle, u, 1000, { foot: true, under: true, r: 24, ramp: RAMP.gold }); aura(S, u, 860, RAMP.gold, 14); gather(S, () => S.hand(u, 16), 520, RAMP.gold, 42, 1);
    const p = { h: 8, a: 0 }; S.show((g, x, y, k, o, s) => { const [X, Y] = S.hand(u, 9), a = p.a * Math.PI / 180; beam(g, X, Y, .4, { x1: X + Math.sin(a) * p.h, y1: Y - Math.cos(a) * p.h, w: 9, ramp: RAMP.gold, lit: .22 }, s); }, u, 1130); await S.wait(240); snd('gather', u); S.to(p, { h: 170 }, 380, ease.in); S.shake(2); await S.wait(520);
    snd('gale', u, { rate: .8 }); u.shake = 0; u.pose = 'strike'; S.to(u, { wa: -112, lean: .2 }, 130, ease.in3); S.to(p, { a: -112 }, 130, ease.in3); await S.wait(140); S.show(rift, [t.cx, S.top], 900, { w: 12 }); S.light('#ffffff', .85, 260); S.stop(180); S.shake(7); S.show(crack, [t.cx, t.fy], 900, { len: 90, n: 9, ramp: RAMP.gold, w: 4, under: true }); c.hit(0, { heavy: 2.6 }); await S.wait(60);
    S.show(ring, [t.cx, t.fy], 620, { r: 96, flat: .3, under: true, ramp: RAMP.gold, w: 6 }); S.show(cut, [t.cx, t.my - 10], 520, { a: 90, len: 170, w: 7, ramp: RAMP.gold }); S.dust(t.cx, t.fy, 20, { v: [30, 110] }); S.burst(t.cx, t.my, 40, { v: [60, 240], ramp: RAMP.gold, kind: 'streak', len: 11, ms: [300, 720] }); S.during(600, () => { if (Math.random() < .7) S.grain({ x: t.cx + rnd(-44, 44), y: t.fy + rnd(-4, 6), vy: rnd(-120, -40), size: rnd(1.5, 3.5), ms: rnd(400, 760), ramp: RAMP.gold }); }); await S.wait(560); lift(S); await S.wait(160);
  },

  /* ==== 剣士：疾風 ==== */
  /** 踏み込みながら、斜め十字に斬る */
  async twinslash(c) {
    const { S, u } = c; await rush(S, u, c.target(), { ms: 190, gap: 3 });
    for (let i = 0; i < c.count; i++) { const t = c.target(i), [x, y] = aim(u, t); await swing(S, u, { back: i ? 34 : 56, down: 50, rise: i % 2 === 1 }); S.to(u, { ax: u.ax - 4 }, 50); S.show(arc, [x + 7, y], 230, { r: 25, from: i % 2 ? 100 : -65, to: i % 2 ? 285 : -235, w: 9, ramp: RAMP.jade, delay: -80 }); S.show(cut, [x - 6, y], 320, { a: i % 2 ? 52 : 128, len: 52, w: 3.5, ramp: RAMP.jade, delay: -30 }); S.burst(x - 6, y, 8, { a: i % 2 ? -130 : 140, fan: 70, v: [60, 150], kind: 'streak', len: 7, ramp: RAMP.jade }); c.hit(i, { heavy: i * .3 }); await S.wait(i < c.count - 1 ? 46 : 0); }
    const t = c.target(c.count - 1); S.show(star, [t.cx - 1, t.my], 220, { r: 14, points: 4, ramp: RAMP.jade }); await S.wait(200);
  },
  /** 斬り下ろし、斬り上げ、背後へ駆け抜ける一閃 */
  async swallow(c) {
    const { S, u } = c, t = c.target(); await rush(S, u, t, { ms: 180, gap: 4 }); const [x, y] = aim(u, t), bird = (dx, dy, ms) => S.show((g, X, Y, k) => { g.globalAlpha = 1 - k * .8; drawPic(g, 'swallow', X + dx * ease.out(k), Y + dy * ease.out(k) - Math.sin(k * 3.1) * 12, dy < 0 ? .5 : -.2); g.globalAlpha = 1; }, [x, y], ms);
    await swing(S, u, { back: 50, down: 46 }); S.show(arc, [x + 8, y], 260, { r: 28, from: -80, to: -250, w: 10, ramp: RAMP.sky, delay: -80 }); S.show(cut, [x - 5, y], 230, { a: 118, len: 48, ramp: RAMP.sky, delay: -30 }); bird(-34, 14, 420); c.hit(0); await S.wait(60);
    if (c.count > 1) { u.pose = 'ready'; u.wa = -160; S.to(u, { alt: 16, wa: 40 }, 95); snd('swing', u, { rate: 1.3 }); await S.wait(50); u.pose = 'win'; S.show(arc, [x + 4, y - 4], 280, { r: 31, from: 110, to: 300, w: 12, ramp: RAMP.sky, delay: -70 }); S.show(cut, [x - 5, y - 2], 240, { a: 60, len: 54, ramp: RAMP.sky, delay: -30 }); bird(-22, -44, 520); c.hit(1, { heavy: .3, toss: 9 }); await S.wait(130); S.to(u, { alt: 0 }, 70); await S.wait(75); }
    for (let i = 2; i < c.count; i++) { u.pose = 'ready'; u.wa = 80; await S.to(u, { ax: u.ax + 8, sy: .92, lean: -.14 }, 80); u.sy = 1; u.pose = 'strike'; u.wa = -90; u.trail = true; u.lean = .2; snd('dash', u, { rate: 1.3 }); go(S, u, t.cx - t.w * .5 - 13, t.fy + 1, 90, ease.line); await S.wait(56); S.show(cut, [t.cx, t.my], 340, { a: 178, len: 84, w: 5, ramp: RAMP.sky, delay: -40 }); S.burst(t.cx, t.my, 16, { a: 180, fan: 60, v: [80, 200], kind: 'streak', len: 10, ramp: RAMP.sky }); bird(-70, -20, 620); c.hit(i, { heavy: .8 }); await S.wait(130); u.trail = false; u.lean = 0; }
    u.wa = 0; await S.wait(150);
  },
  /** 風をまとい、残像を残す */
  async swift(c) {
    const { S, u } = c; snd('gale', u, { rate: 1.3, v: .7 }); u.pose = 'ready'; u.wa = 80; await S.to(u, { ax: -10, sy: .92, lean: .1 }, 150); S.show(whirl, u, 900, { r: 22, ramp: RAMP.jade }); S.show(ring, u, 460, { r: 38, flat: .34, foot: true, under: true, ramp: RAMP.jade }); S.during(820, () => { const a = S.R / 70; S.grain({ kind: 'leaf', x: u.cx + Math.cos(a) * 19, y: u.fy - ((S.R / 5) % 34), vx: -Math.sin(a) * 60, vy: -30, size: 3.5, end: 1.5, ms: 360, ramp: RAMP.jade }); }); u.trail = true;
    for (const x of [-22, 2, -14]) { snd('evade', u, { v: .5 }); await S.to(u, { ax: x }, 105, ease.both); await S.wait(45); } u.trail = false; S.to(u, { sy: 1, lean: 0 }, 90); u.pose = 'win'; u.wa = 0; S.show(gust, [u.cx - 12, u.my], 340, { ramp: RAMP.jade }); c.hit(0); await S.wait(380);
  },
  /** 花びらと共に敵の間を舞い、すれ違いざまに斬る */
  async blossom(c) {
    const { S, u } = c; S.to(S, { dim: .34 }, 220); snd('petal', u); petals(S, 520 + c.count * 170, [70, 300, 40, 110]); u.pose = 'ready'; u.wa = 70; S.show(whirl, u, 420, { r: 22, ramp: RAMP.pink }); await S.to(u, { ax: -14, alt: 10 }, 260); u.trail = true;
    for (let i = 0; i < c.count; i++) {
      const t = c.target(i), d = i % 2 ? 1 : -1; snd('dash', u, { rate: 1.4, v: .6 }); u.flip = -d; u.pose = 'strike'; u.wa = -90; S.to(u, { alt: 4 + (i % 3) * 9 }, 90); await go(S, u, t.cx + d * -(t.w * .4 + 10), t.fy + 1, i ? 95 : 170, ease.in); S.show(arc, [t.cx, t.my], 260, { r: 26, from: d > 0 ? 200 : -20, to: d > 0 ? 20 : -200, w: 9, ramp: RAMP.pink, delay: -60, flat: .7 }); S.show(cut, [t.cx, t.my], 260, { a: [150, 30, 100, 10, 60, 125][i % 6], len: 50, w: 3, ramp: RAMP.pink, delay: -30 });
      S.burst(t.cx, t.my, 12, { kind: 'leaf', v: [30, 120], drag: 2.4, gy: 40, size: [4, 6.5], end: 2.5, ms: [460, 900], ramp: RAMP.pink }); c.hit(i, { heavy: i === c.count - 1 ? .8 : 0 }); go(S, u, t.cx + d * (t.w * .4 + 12), t.fy + 1, 70, ease.out); await S.wait(74);
    }
    u.flip = 1; u.trail = false; u.pose = 'ready'; u.wa = 30; await S.to(u, { alt: 0 }, 110); S.dust(u.cx, u.fy, 5); petals(S, 380, [40, 200, 50, 90]); await S.wait(300); lift(S);
  },
  /** 姿を消し、無数の太刀筋だけが走る。納刀と同時に、すべての傷が開く */
  async shadowless(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l), per = Math.max(1, l.length); S.to(S, { dim: .72 }, 200); snd('focus', u, { rate: 1.3 }); u.pose = 'ready'; u.wa = 80; await S.to(u, { ax: -8, sy: .88, lean: -.14 }, 240); S.show(star, S.hand(u, 16), 240, { r: 13, points: 4, ramp: RAMP.jade }); await S.wait(190); snd('evade', u); S.burst(u.cx, u.my, 16, { v: [40, 130], kind: 'streak', len: 9, ramp: RAMP.jade }); S.show(cut, [(u.cx + mx) / 2, (u.my + my - 14) / 2], 260, { a: 176, len: u.cx - mx + 60, w: 3, ramp: RAMP.jade }); u.hide = true; u.sy = 1; u.lean = 0; await S.wait(130);
    S.during(80 * c.count + 160, () => { if (Math.random() < .55) S.show(cut, [mx + rnd(-64, 64), my - 14 + rnd(-34, 26)], 220, { a: rnd(0, 180), len: rnd(70, 150), w: rnd(1, 2.5), ramp: Math.random() < .3 ? RAMP.cut : RAMP.jade }); });
    for (let i = 0; i < c.count; i++) { const t = c.target(i); S.show(cut, [t.cx, t.my], 260, { a: 20 + (i * 67) % 160, len: 62, w: 3.5, ramp: RAMP.jade, delay: -30 }); if (Math.random() < .7) S.burst(t.cx, t.my, 6, { v: [60, 170], kind: 'streak', len: 8, ramp: RAMP.jade }); c.hit(i, { heavy: .1 }); await S.wait((i + 1) % per ? 36 : 88); }
    await S.wait(120); go(S, u, mx - 62, my + 4, 1); u.flip = 1; u.hide = false; u.pose = 'ready'; u.wa = 60; S.dust(mx - 62, my + 4, 8); await S.wait(260); snd('lock', u); u.wa = 100; S.show(star, [u.cx + 5, u.my], 260, { r: 10, points: 4 }); await S.wait(110); snd('gale', u); for (const t of l) { S.show(cut, [t.cx, t.my], 420, { a: 45, len: 78, w: 5, ramp: RAMP.jade }); S.show(cut, [t.cx, t.my], 420, { a: 135, len: 78, w: 5, ramp: RAMP.jade }); S.burst(t.cx, t.my, 18, { v: [70, 200], kind: 'streak', len: 10, ramp: RAMP.jade }); } S.light('#dffff2', .4, 200); S.shake(4); await S.wait(380); lift(S);
  },

  /* ==== 剣士：炎剣 ==== */
  /** 剣で地を払い、炎の波を走らせる */
  async flamewave(c) {
    const { S, u } = c, l = marks(c).sort((a, b) => b.cx - a.cx), x1 = Math.min(...l.map((t) => t.cx)) - 26; u.pose = 'ready'; u.wa = 60; u.trail = true; await go(S, u, 208, 112, 210, ease.both); u.trail = false; snd('kindle', u); S.during(300, () => { const [x, y] = S.hand(u, rnd(3, 15)); for (let i = 0; i < 2; i++) S.grain({ x, y, vx: rnd(-6, 14), vy: rnd(-46, -14), size: rnd(2, 4), end: .5, ms: rnd(160, 340), ramp: RAMP.fire }); }); S.to(S, { dim: .3 }, 200); await S.to(u, { wa: 95, lean: -.14, sy: .92 }, 270);
    snd('sweep', u); u.pose = 'strike'; S.to(u, { wa: -110, lean: .2, sy: 1 }, 90); S.show(arc, [u.cx - 4, u.my + 3], 300, { r: 31, from: 60, to: 250, w: 14, ramp: RAMP.fire, flat: .5, delay: -60 }); const p = { x: u.cx - 18 }; let n = 0; S.to(p, { x: x1 }, 520, ease.line);
    S.during(520, () => { while (n < (u.cx - 18 - p.x) / 9) { const x = u.cx - 18 - n * 9, w = 1 - n * .012; for (const [y, h] of [[90, 26], [106, 36], [122, 30]]) S.show(flame, [x + rnd(-3, 3), y + rnd(-2, 2)], 430, { h: h * w + rnd(-4, 6), w: 8, lit: .1, under: y < 100 }); n++; } S.grain({ x: p.x, y: rnd(86, 124), vx: rnd(-60, 10), vy: rnd(-70, -20), size: rnd(2, 3.5), ms: 420, ramp: RAMP.fire }); }); S.light('#ff9a3c', .16, 420);
    await Promise.all(c.beats.map(async (_, i) => { const t = c.target(i); await S.wait(Math.max(0, (u.cx - 18 - t.cx) / (u.cx - 18 - x1) * 520 - 20)); S.show(flame, [t.cx, t.fy + 1], 560, { h: t.tall * .8 + 20, w: 12, lit: .3 }); S.burst(t.cx, t.my, 14, { a: 200, fan: 120, v: [40, 130], gy: 60, ms: [320, 640], ramp: RAMP.fire }); c.hit(i, { heavy: .4 }); })); await S.wait(260); lift(S);
  },
  /** 炎を吸い込み、全身と剣にまとう */
  async aura(c) {
    const { S, u } = c; snd('kindle', u); S.to(S, { dim: .45 }, 200); u.pose = 'ready'; u.wa = 30; await S.to(u, { ax: -9, sy: .92 }, 130); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, p = { r: 34 }; S.to(p, { r: 4 }, 460, ease.in); S.show((g, x, y, k, o, s) => orb(g, x + Math.cos(a + s / 120) * p.r, y + Math.sin(a + s / 120) * p.r * .7, 1, { r: 2.6 }, s), u, 460); } aura(S, u, 900, RAMP.fire, 9); await S.wait(460);
    snd('flare', u); S.show(blast, u, 420, { r: 22 }); S.show(flame, u, 760, { h: 58, w: 15, foot: true, under: true }); S.show(ring, u, 420, { r: 40, flat: .34, foot: true, under: true, ramp: RAMP.fire }); S.light('#ff8a3c', .24, 260); S.shake(2); u.pose = 'win'; u.wa = 0; S.to(u, { sy: 1 }, 80); S.show((g, x, y, k, o, s) => { const [X, Y] = S.hand(u, 9); flame(g, X, Y, k * .7 + .1, { h: 24, w: 5 }, s); }, u, 620); c.hit(0); await S.wait(460); lift(S);
  },
  /** 炎の鳥が舞い上がり、弧を描いて敵へ突き抜ける */
  async phoenix(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .55 }, 220); snd('kindle', u); u.pose = 'ready'; u.wa = 45; S.to(u, { ax: -12 }, 160); gather(S, () => S.hand(u, 14), 380, RAMP.fire, 32, 1); S.show(circle, u, 620, { foot: true, under: true, r: 19, ramp: RAMP.fire }); S.show((g) => { const [x, y] = S.hand(u, 11); glow(g, x, y, 20, '#ff7a3c', .9); }, u, 420); await S.wait(400);
    snd('cry', u); u.pose = 'win'; u.wa = 0; S.to(u, { alt: 8 }, 120).then(() => S.to(u, { alt: 0 }, 160, ease.in)); const p = { u: 0 }, a = [u.cx - 8, u.my - 14], m = [168, 4], b = [t.cx, t.my], at = (k) => [0, 1].map((i) => (1 - k) ** 2 * a[i] + 2 * k * (1 - k) * m[i] + k * k * b[i]); S.show((g, x, y, k, o, s) => { const [X, Y] = at(p.u); phoenix(g, X, Y, k * 3, { size: .72 + p.u * .5 }, s); for (let i = 0; i < 2; i++) S.grain({ kind: Math.random() < .3 ? 'leaf' : 'dot', x: X + rnd(-4, 14), y: Y + rnd(-9, 9), vx: rnd(10, 60), vy: rnd(-16, 30), size: rnd(2, 4), end: .5, ms: rnd(260, 560), ramp: RAMP.fire }); }, u, 760); S.wait(300).then(() => { u.pose = 'strike'; S.to(u, { wa: -90 }, 120); }); await S.to(p, { u: .52 }, 380, ease.out); await S.to(p, { u: 1 }, 360, ease.in3);
    S.show(blast, [t.cx, t.my], 520, { r: 34 }); S.show(flame, [t.cx, t.fy + 2], 760, { h: t.tall + 44, w: t.w * .3 + 11 }); for (const d of [-1, 1]) S.show(flame, [t.cx + d * 17, t.fy + 3], 560, { h: 34, w: 8, delay: 70 }); S.light('#ffb060', .36, 260); S.burst(t.cx, t.my, 26, { kind: 'leaf', v: [40, 150], drag: 1.5, gy: 30, size: [3, 5], ms: [500, 1000], ramp: RAMP.fire }); c.hit(0, { heavy: 1.8 }); await S.wait(460); lift(S);
  },
  /** 剣を大地に突き立て、裂け目から業火を噴き上げる */
  async inferno(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); S.to(S, { dim: .7 }, 260); u.pose = 'win'; u.wa = 180; snd('leap', u); u.trail = true; await jump(S, u, 196, 112, 330, 46, ease.both); u.trail = false; u.pose = 'kneel'; snd('rumble', u); S.show((g, x, y) => { beam(g, x - 7, y - 22, .4, { x1: x - 7, y1: y + 1, w: 2.5, ramp: RAMP.fire }, S.T); }, u, 1500, { foot: true }); S.shake(3); S.dust(u.cx - 7, u.fy, 10);
    S.show(crack, [u.cx - 7, u.fy], 1500, { len: 122, n: 5, a0: 186, fan: 62, w: 5, under: true, seed: 4 }); S.during(900, () => { S.shake(1.2); S.grain({ x: rnd(mx - 60, 190), y: rnd(my - 18, my + 20), vy: rnd(-80, -30), size: rnd(1.5, 3.5), ms: rnd(400, 800), ramp: RAMP.fire }); }); await S.wait(300); for (const t of l) S.show(crack, [t.cx, t.fy], 1100, { len: 40, n: 8, w: 4, under: true, seed: t.i + 2 }); S.show((g, x, y, k) => { glow(g, mx, my, 92, '#ff5a28', k); }, u, 460, { under: true }); await S.wait(430);
    S.light('#ff6a28', .5, 420); for (let i = 0; i < 5; i++) S.show(flame, [mx + (i - 2) * 30 + rnd(-5, 5), my + rnd(-14, 14)], 900, { h: 80 + rnd(-16, 26), w: 15, lit: .14, delay: i * 40, under: i % 2 === 0 }); S.show(flame, [mx, my + 8], 1000, { h: 130, w: 26, lit: .4 }); await each(c, 110, (t, i) => { S.show(flame, [t.cx, t.fy + 2], 860, { h: t.tall + 74, w: t.w * .3 + 13, lit: .16 }); S.show(blast, [t.cx, t.my], 460, { r: 26 }); S.burst(t.cx, t.fy, 18, { a: -90, fan: 90, v: [70, 210], gy: 160, ms: [420, 860], ramp: RAMP.fire }); c.hit(i, { heavy: 1.7, toss: 14 }); });
    S.during(520, () => { for (let i = 0; i < 2; i++) S.grain({ x: rnd(mx - 70, mx + 80), y: rnd(20, my), vx: rnd(-14, 14), vy: rnd(-40, 12), size: rnd(1, 2.5), ms: rnd(420, 900), ramp: RAMP.fire }); }); await S.wait(620); lift(S);
  },

  /* ==== 盾兵：守護 ==== */
  /** 盾の紋章を、味方へ飛ばして重ねる */
  async ward(c) {
    const { S, u } = c, t = c.target() || u; u.pose = 'cast'; snd('ward', u); S.to(u, { ax: -8 }, 120); S.show(circle, u, 720, { foot: true, under: true, ramp: RAMP.sky }); const a = [u.cx - 13, u.my - 6]; S.show(emblem, a, 420, { r: 11, turn: 1 }); gather(S, () => a, 260, RAMP.sky, 20); await S.wait(300);
    if (t !== u) await toss(S, a, [t.cx, t.my], 260, 26, (g, x, y, k, s) => { emblem(g, x, y, .5, { r: 10, turn: 0 }, s); S.grain({ x, y, size: 2, ms: 300, ramp: RAMP.sky }); }); snd('brace', t); S.show(emblem, t, 860, { r: 21, turn: 1 }); S.show(ring, t, 420, { r: 28, ramp: RAMP.sky }); S.show(pillar, t, 620, { foot: true, w: 12, ramp: RAMP.sky }); S.burst(t.cx, t.my, 16, { r: 10, v: [15, 60], drag: 2, ramp: RAMP.sky }); await S.wait(240); c.hit(0);
    for (let i = 1; i < c.count; i++) { const v = c.target(i); S.wait(i * 90).then(async () => { await toss(S, [t.cx, t.my], [v.cx, v.my], 170, 14, (g, x, y, k, s) => emblem(g, x, y, .5, { r: 8, turn: 0 }, s)); snd('brace', v, { v: .6, rate: 1 + i * .06 }); S.show(emblem, v, 760, { r: 18, turn: 1 }); S.show(pillar, v, 520, { foot: true, w: 11, ramp: RAMP.sky }); c.hit(i); }); } await S.wait(420 + (c.count > 1 ? c.count * 90 + 80 : 0));
  },
  /** ひざまずいて祈り、光の柱と若葉で隊を包む */
  async prayer(c) {
    const { S, u } = c; u.bare = true; u.pose = 'kneel'; S.to(S, { dim: .45 }, 260); snd('toll', u); S.show(sunburst, [u.cx, u.my - 16], 1500, { r: 46, ramp: RAMP.heal, alpha: .24 }); S.show(circle, PARTY, 1500, { r: 52, under: true, oy: 20, ramp: RAMP.heal }); S.during(1100, () => { if (Math.random() < .5) S.grain({ kind: 'leaf', x: rnd(212, 296), y: rnd(20, 60), vx: rnd(-8, 8), vy: rnd(26, 50), wave: 20, size: 4, end: 2, ms: rnd(800, 1200), ramp: RAMP.heal }); if (Math.random() < .4) S.grain({ kind: 'plus', x: rnd(212, 296), y: rnd(90, 128), vy: rnd(-40, -18), size: rnd(2.5, 4), end: 1, ms: rnd(500, 900), ramp: RAMP.holy }); }); await S.wait(560);
    await each(c, 110, (t, i) => { snd('heal', t, { v: .6, rate: 1 + i * .06 }); S.show(pillar, t, 760, { foot: true, w: 13, ramp: RAMP.heal }); S.show(ring, t, 460, { r: 18, flat: .36, foot: true, under: true, ramp: RAMP.heal }); c.hit(i); }); await S.wait(420); u.bare = false; lift(S);
  },
  /** 大地から城壁をせり上げ、隊の前に陣を敷く */
  async fortress(c) {
    const { S, u } = c; u.pose = 'win'; u.wa = 0; await S.to(u, { ax: -12 }, 150); snd('rumble', u); await S.to(u, { alt: 9 }, 90); await S.to(u, { alt: 0 }, 60, ease.in); u.pose = 'cast'; S.shake(3.5); S.dust(u.cx - 5, u.fy, 12); S.show(crack, [u.cx - 6, u.fy], 700, { len: 36, n: 6, ramp: RAMP.sky, w: 2, under: true });
    for (let i = 0; i < 5; i++) { const x = 175 + i * 13, y = 74 + i * 15; S.show(tower, [x, y], 1250 - i * 60, { w: 15, h: 38 }); snd('rock', { cx: x }, { rate: .8 + i * .05 }); S.dust(x, y, 9, { v: [16, 60] }); S.shake(1.6); await S.wait(75); } S.show((g, x, y, k) => { g.globalAlpha = .5 * (1 - k); for (let i = 0; i < 5; i++) glow(g, 175 + i * 13, 60 + i * 15, 24, '#7ca8ff', 1); g.globalAlpha = 1; }, u, 700); S.light('#a8c4ff', .2, 260); snd('clang', u); for (const a of S.front()) if (a.hp > 0) { S.show(emblem, a, 760, { r: 14, turn: .5 }); S.burst(a.cx, a.my, 6, { r: 10, v: [8, 30], ramp: RAMP.sky }); } c.hit(0); await S.wait(640); for (let i = 1; i < c.count; i++) { soothe(S, c.target(i)); c.hit(i); await S.wait(80); } await S.wait(120);
  },
  /** 聖樹の紋を宿した大盾が隊の前にそびえ、金の葉を降らせる */
  async sanctuary(c) {
    const { S, u } = c; S.to(S, { dim: .68 }, 280); u.pose = 'cast'; await S.to(u, { ax: -12 }, 180); snd('toll', u, { rate: .8 }); S.show(circle, PARTY, 2100, { r: 60, under: true, oy: 20, ramp: RAMP.gold }); S.show(sunburst, [215, 92], 2000, { r: 96, ramp: RAMP.gold, n: 14, alpha: .26 }); gather(S, () => [215, 92], 420, RAMP.gold, 58, 1); await S.wait(430);
    snd('clang', u, { rate: .7 }); S.show(emblem, [213, 92], 1500, { r: 56, ramp: RAMP.gold, tree: true }); S.shake(4); S.light('#fff3c0', .5, 300); S.show(ring, [213, 92], 620, { r: 84, ramp: RAMP.gold, w: 5 }); S.during(1200, () => { if (Math.random() < .8) S.grain({ kind: 'leaf', x: rnd(196, 304), y: rnd(6, 60), vx: rnd(-12, 12), vy: rnd(28, 60), wave: 24, size: rnd(3, 5), end: 2, ms: rnd(800, 1300), ramp: RAMP.gold }); }); await S.wait(520);
    await each(c, 120, (t, i) => { snd('ward', t, { v: .7, rate: 1 + i * .08 }); S.show(emblem, t, 900, { r: 17, ramp: RAMP.gold, turn: 1 }); S.show(pillar, t, 760, { foot: true, w: 14, ramp: RAMP.holy }); S.burst(t.cx, t.my, 12, { r: 8, v: [12, 50], drag: 2, ramp: RAMP.gold }); c.hit(i); }); await S.wait(680); lift(S);
  },

  /* ==== 盾兵：不動 ==== */
  /** 受けた痛みを赤い気に変え、渾身の力で打ち付ける */
  async revenge(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .5 }, 200); snd('growl', u, { rate: .7 }); u.pose = 'kneel'; u.shake = 1; aura(S, u, 620, RAMP.blood, 12); for (let i = 0; i < 2; i++) S.show((g, x, y, k, o) => ring(g, x, y, 1 - k, o), u, 340, { r: 36, ramp: RAMP.blood, delay: i * 200 }); S.show((g, x, y, k) => glow(g, x, y, 26, '#d8302c', .9 * Math.sin(Math.PI * k)), u, 620); await S.wait(520); u.shake = 0; u.flashTone = '#ff5a48'; u.flash = .8; S.to(u, { flash: 0 }, 260);
    u.trailTone = '#d8302c'; await rush(S, u, t, { ms: 200, gap: 1 }); await swing(S, u, { back: 130, down: 60 }); const [x, y] = aim(u, t); S.show(arc, [x + 8, y - 2], 320, { r: 32, from: -95, to: -255, w: 15, ramp: RAMP.blood, delay: -100 }); S.show(star, [x - 4, y], 360, { r: 28, ramp: RAMP.blood, delay: -50 }); S.show(rays, [x - 4, y], 360, { r: 46, ramp: RAMP.blood }); S.show(crack, [x - 4, t.fy], 560, { len: 42, n: 7, ramp: RAMP.blood, w: 2.5, under: true }); S.burst(x - 4, y, 22, { v: [70, 200], ramp: RAMP.blood, kind: 'streak', len: 10 }); S.light('#ff5a48', .26, 180); S.dust(x, t.fy, 12); c.hit(0, { heavy: 1.7 }); await S.wait(320); lift(S);
  },
  /** 全身を金剛石に変え、敵の前に立ちはだかる */
  async diamond(c) {
    const { S, u } = c; u.pose = 'run'; await S.to(u, { ax: -24 }, 190); u.pose = 'cast'; S.to(S, { dim: .5 }, 200); snd('gather', u); gather(S, () => [u.cx, u.my], 420, RAMP.gold, 34, 1); S.to(u, { sy: .92 }, 200); await S.wait(380); snd('clang', u, { rate: .85 }); u.sy = 1; S.show(spikes, u, 900, { h: 32, n: 9, w: 19, foot: true, under: true, ramp: RAMP.gold }); S.show(emblem, u, 820, { r: 25, ramp: RAMP.gold }); S.show(star, [u.cx, u.my], 380, { r: 30, points: 6, ramp: RAMP.gold }); S.show(ring, u, 520, { r: 54, ramp: RAMP.gold, w: 4 }); S.light('#fff3b0', .34, 240); S.shake(3.5); u.flashTone = '#ffe9a0'; u.flash = 1; S.to(u, { flash: 0 }, 760);
    for (let i = 0; i < 5; i++) S.show(star, [u.cx + rnd(-9, 9), u.my + rnd(-11, 11)], 260, { r: 6, points: 4, delay: 160 + i * 90 }); await S.wait(240); snd('rouse', S.F.find((f) => f.hp > 0)); for (const f of S.F) if (f.hp > 0) S.show(pic, [f.cx + f.w * .15, f.top - 6], 560, { name: 'notice', pop: true }); c.hit(0); await S.wait(480); lift(S);
  },
  /** 巨神の拳を天から呼び、大地ごと打ち砕く */
  async titan(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); S.to(S, { dim: .74 }, 280); snd('roar', u); u.pose = 'win'; u.wa = 0; await S.to(u, { ax: -16 }, 200); u.shake = .8; S.show(circle, u, 1200, { foot: true, under: true, r: 26, ramp: RAMP.gold }); aura(S, u, 900, RAMP.gold, 13); S.show(gloom, [mx, my + 3], 940, { r: 74, under: true }); S.during(760, () => { S.shake(1); if (Math.random() < .6) S.grain({ x: rnd(mx - 66, mx + 66), y: rnd(my - 12, my + 16), vy: rnd(-60, -20), size: rnd(1.5, 3.5), end: 1.5, ms: 560, ramp: RAMP.stone }); });
    const p = { y: -30 }; S.show((g, x, y, k) => fist(g, mx, p.y, k, { z: 1.7, alpha: Math.min(1, k * 5, (1 - k) * 5) }), u, 1500, { delay: 260 }); await S.wait(300); S.to(p, { y: 34 }, 260); await S.wait(330); S.to(p, { y: 22 }, 110); await S.wait(110); snd('fall', u, { rate: 1.6 }); u.shake = 0; u.pose = 'strike'; S.to(u, { wa: -90, lean: .18 }, 110); await S.to(p, { y: my + 8 }, 120, ease.in3);
    snd('quake', { cx: mx }); S.light('#fff0c0', .6, 260); S.stop(140); S.shake(8); S.show(crack, [mx, my + 4], 1000, { len: 104, n: 11, ramp: RAMP.gold, w: 4.5, under: true }); S.show(ring, [mx, my + 4], 700, { r: 118, flat: .3, under: true, ramp: RAMP.dust, w: 6 }); S.show(ring, [mx, my + 4], 520, { r: 80, flat: .3, under: true, ramp: RAMP.gold, w: 5 }); S.dust(mx, my + 4, 26, { v: [40, 130] });
    for (let i = 0; i < 20; i++) S.grain({ x: mx + rnd(-50, 50), y: my + rnd(-4, 8), vx: rnd(-90, 90), vy: rnd(-190, -70), gy: 420, size: rnd(2.5, 5), end: 2.5, ms: rnd(500, 900), ramp: RAMP.stone }); await each(c, 45, (t, i) => c.hit(i, { heavy: 2, toss: 20 })); await S.wait(640); lift(S);
  },

  /* ==== 盾兵：破砕 ==== */
  /** 盾で武器をはね上げ、がら空きの腕を打つ */
  async armbreak(c) {
    const { S, u } = c, t = c.target(); await rush(S, u, t, { ms: 200, gap: 4 }); const [x, y] = aim(u, t); u.pose = 'ready'; await S.to(u, { sy: .88, ax: u.ax + 5 }, 90); u.sy = 1; snd('brace', u); S.to(u, { ax: u.ax - 7, alt: 6 }, 70); S.show(barrier, [x + 2, y + 2], 260, { r: 13, ramp: RAMP.sky }); S.show(arc, [x + 5, y], 230, { r: 20, from: 100, to: 270, w: 7, ramp: RAMP.sky, delay: -60 }); S.to(t, { turn: -8 }, 80); await S.wait(130); S.to(u, { alt: 0 }, 70);
    await swing(S, u, { back: 90, down: 54 }); S.show(star, [x - 5, y + 3], 340, { r: 21, delay: -50 }); S.show(cut, [x - 5, y + 3], 260, { a: 100, len: 40, w: 4, ramp: RAMP.bash, delay: -30 }); S.show((g, X, Y, k, o, s) => { if (k < .7) for (let i = 0; i < 4; i++) { const a = i * 1.7 + .4; for (let j = 0; j < 4; j++) dot(g, X + Math.cos(a + (j % 2) * .5) * (3 + j * 3.4), Y + Math.sin(a + (j % 2) * .5) * (3 + j * 3.4), 1.5, RAMP.bash[j < 2 ? 0 : 1]); } }, [x - 5, y + 3], 340); S.burst(x - 5, y + 3, 14, { v: [50, 150], gy: 200, ramp: RAMP.stone, size: [1.5, 3.5] }); c.hit(0, { heavy: .9 }); S.to(t, { turn: 0 }, 260, ease.back); for (let i = 1; i < c.count; i++) { await S.wait(70); await swing(S, u, { back: 60, down: 48, rise: i % 2 === 1 }); S.show(arc, [x + 6, y], 250, { r: 25, from: 100, to: 280, w: 10, ramp: RAMP.bash, delay: -70 }); S.show(star, [x - 5, y - 4], 320, { r: 20, delay: -50 }); S.burst(x - 5, y, 14, { v: [60, 170], gy: 160, ramp: RAMP.stone, size: [1.5, 3.5] }); c.hit(i, { heavy: 1 }); } await S.wait(280);
  },
  /** 大地を打ち割り、走る亀裂から岩を突き上げる */
  async quake(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); u.pose = 'win'; u.wa = 0; snd('leap', u); u.trail = true; await jump(S, u, 204, 112, 300, 40, ease.both); u.trail = false; u.pose = 'strike'; u.wa = -100; snd('quake', u, { v: .8 }); S.shake(5); S.stop(50); S.dust(u.cx - 10, u.fy, 14, { v: [20, 80] }); S.show(star, [u.cx - 12, u.fy - 2], 260, { r: 17 }); S.show(crack, [u.cx - 12, u.fy], 1100, { len: 130, n: 5, a0: Math.atan2(my - u.fy, mx - u.cx) * 57.3, fan: 58, ramp: RAMP.bash, w: 4, under: true, seed: 2 });
    S.during(300, (k) => { const x = u.cx - 14 + (mx - 20 - u.cx) * k; S.dust(x + rnd(-8, 8), my + rnd(-14, 14), 3, { v: [20, 70] }); S.shake(1.5); }); await S.wait(210); await each(c, 95, (t, i) => { snd('rock', t); S.show(spikes, [t.cx, t.fy + 1], 760, { h: t.tall * .8 + 18, w: t.w * .4 + 2, n: t.big ? 6 : 4, thick: 1.9, ramp: ['#f4ead0', '#c8b088', '#8a7458', '#4a3a30'] }); S.dust(t.cx, t.fy, 10, { v: [20, 80] }); for (let j = 0; j < 7; j++) S.grain({ x: t.cx + rnd(-10, 10), y: t.fy, vx: rnd(-70, 70), vy: rnd(-180, -80), gy: 420, size: rnd(2, 4.5), end: 2, ms: rnd(420, 760), ramp: RAMP.stone }); c.hit(i, { heavy: .8, toss: 16 }); }); await S.wait(420);
  },
  /** 天高く跳び、流星となって落下する */
  async meteor(c) {
    const { S, u } = c, t = c.target(); u.pose = 'ready'; await S.to(u, { sy: .8, sx: 1.12 }, 170); u.sy = 1; u.sx = 1; snd('leap', u, { rate: .8, v: 1.3 }); S.dust(u.cx, u.fy, 14, { v: [20, 80] }); S.show(ring, [u.cx, u.fy], 420, { r: 36, flat: .3, under: true, ramp: RAMP.dust }); u.pose = 'win'; u.wa = 0; u.trail = true; await S.to(u, { alt: 190 }, 260, ease.out); u.trail = false; go(S, u, t.cx + 6, t.fy + 1, 1); S.to(S, { dim: .5 }, 180); S.show(gloom, [t.cx, t.fy], 640, { r: 24, under: true }); S.show(star, [t.cx + 34, 10], 340, { r: 12, points: 4, ramp: RAMP.gold, delay: 120 }); await S.wait(330); snd('fall', t);
    const p = { u: 0 }, a = [t.cx + 64, -24], b = [t.cx + 3, t.my - 2]; S.show((g, x, y, k, o, s) => { const X = a[0] + (b[0] - a[0]) * p.u, Y = a[1] + (b[1] - a[1]) * p.u; comet(g, X, Y, .5, { r: 8, a: 118, len: 62, ramp: RAMP.gold, rock: false }, s); for (let i = 0; i < 2; i++) S.grain({ x: X + rnd(-6, 6), y: Y - 6, vx: rnd(0, 50), vy: rnd(-90, -20), size: rnd(1.5, 3.5), ms: 380, ramp: RAMP.gold }); }, u, 270); await S.to(p, { u: 1 }, 260, ease.in3);
    u.alt = 2; u.pose = 'strike'; u.wa = -110; snd('quake', t, { v: .7 }); S.show(blast, [t.cx, t.my], 480, { r: 32, ramp: ['#ffffff', '#fff3b0', '#ffc850', '#b8701c', '#4a3a30'] }); S.show(crack, [t.cx, t.fy], 900, { len: 66, n: 9, ramp: RAMP.gold, w: 3.5, under: true }); S.show(ring, [t.cx, t.fy], 620, { r: 82, flat: .3, under: true, ramp: RAMP.gold, w: 5 }); S.light('#fff0c0', .4, 220); S.shake(6); S.dust(t.cx, t.fy, 20, { v: [30, 110] }); c.hit(0, { heavy: 2.1 }); t.sy = .7; S.to(t, { sy: 1 }, 320, ease.back); for (let i = 1; i < c.count; i++) { const v = c.target(i); await S.wait(75); S.show(spikes, [v.cx, v.fy + 1], 560, { h: v.tall * .6 + 14, w: v.w * .36, n: 4, thick: 1.7, ramp: ['#fff6d0', '#ffd873', '#c0883c', '#5a4030'] }); S.dust(v.cx, v.fy, 8, { v: [20, 80] }); c.hit(i, { heavy: 1, toss: 14 }); } await S.wait(420); lift(S);
  },
  /** 左右から打ち据え、最後の一撃で大地ごと沈める */
  async mountain(c) {
    const { S, u } = c, t = c.target(), n = c.count; S.to(S, { dim: .5 }, 220); snd('roar', u, { rate: 1.15 }); aura(S, u, 420, RAMP.bash, 13); u.pose = 'win'; u.wa = 0; u.shake = .8; await S.wait(380); u.shake = 0; await rush(S, u, t, { ms: 190, gap: 2 }); const [x, y] = aim(u, t);
    for (let i = 0; i < n - 1; i++) { await swing(S, u, { back: 54, down: 46, rise: i % 2 === 1 }); S.show(arc, [x + 8, y], 250, { r: 27, from: i % 2 ? 100 : -80, to: i % 2 ? 280 : -245, w: 12, ramp: RAMP.bash, delay: -90 }); S.show(star, [x - 5 + rnd(-4, 4), y + rnd(-7, 7)], 280, { r: 17 + i * 2, delay: -50 }); S.show(ring, [x - 4, t.fy], 340, { r: 30 + i * 8, flat: .3, under: true, ramp: RAMP.dust, w: 3 + i * .5 }); S.show(crack, [x - 4, t.fy], 900, { len: 22 + i * 12, n: 6, ramp: RAMP.bash, w: 2, under: true, seed: i + 1 }); S.burst(x - 4, y, 12, { v: [60, 160], ramp: RAMP.bash, kind: 'streak', len: 8 }); for (let j = 0; j < 4; j++) S.grain({ x: x + rnd(-12, 8), y: t.fy, vx: rnd(-60, 60), vy: rnd(-170, -80), gy: 420, size: rnd(2, 4), end: 2, ms: 560, ramp: RAMP.stone }); c.hit(i, { heavy: .5 + i * .3 }); await S.wait(40); }
    u.pose = 'win'; u.wa = 10; snd('leap', u, { rate: .9 }); u.trail = true; await S.to(u, { alt: 58, ax: u.ax + 5 }, 210); S.show(star, S.hand(u, 16), 200, { r: 12, points: 4, ramp: RAMP.gold }); await S.wait(120); u.pose = 'strike'; S.to(u, { wa: -140 }, 90); await S.to(u, { alt: 0, ax: u.ax - 5 }, 95, ease.in3); u.trail = false; snd('quake', t); S.light('#fff0c0', .5, 240); S.stop(120); S.shake(8); S.show(star, [x - 6, y], 420, { r: 40, delay: -40 }); S.show(blast, [x - 6, y + 4], 460, { r: 34, ramp: ['#ffffff', '#fff6c8', '#ffb648', '#a8581f', '#4a3a30'] }); S.show(crack, [x - 6, t.fy], 1000, { len: 96, n: 11, ramp: RAMP.gold, w: 4, under: true, seed: 8 }); S.show(ring, [x - 6, t.fy], 640, { r: 104, flat: .3, under: true, ramp: RAMP.dust, w: 6 }); S.dust(x, t.fy, 24, { v: [40, 130] });
    for (let i = 0; i < 14; i++) S.grain({ x: x + rnd(-40, 34), y: t.fy, vx: rnd(-100, 100), vy: rnd(-210, -90), gy: 440, size: rnd(3, 5.5), end: 3, ms: rnd(560, 900), ramp: RAMP.stone }); c.hit(n - 1, { heavy: 2.4, toss: 12 }); await S.wait(520); lift(S);
  },

  /* ==== 術師：炎術 ==== */
  /** 炎の竜巻を起こし、敵の間を薙ぎ払う */
  async firestorm(c) {
    const { S, u } = c, l = marks(c).sort((a, b) => b.cx - a.cx); await chant(c, RAMP.fire, 340); release(S, u); snd('kindle', u); const p = { x: 176, y: l[0].fy + 4 }, ms = 260 + c.count * 170; S.show((g, x, y, k, o, s) => tornado(g, p.x, p.y, k, { h: 78, r: 24 }, s), u, ms + 220); S.during(ms + 100, () => { S.grain({ x: p.x + rnd(-24, 24), y: p.y + rnd(-6, 4), vx: rnd(-50, 50), vy: rnd(-110, -40), size: rnd(2, 4), ms: rnd(300, 620), wave: 30, ramp: RAMP.fire }); if (Math.random() < .5) S.show(flame, [p.x + rnd(-16, 16), p.y + rnd(-3, 4)], 340, { h: rnd(14, 28), w: 6 }); }); S.light('#ff8a3c', .16, ms);
    for (const t of l) { await S.to(p, { x: t.cx, y: t.fy + 3 }, 165, ease.both); const i = c.beats.findIndex((_, n) => c.target(n) === t); S.show(flame, [t.cx, t.fy + 1], 560, { h: t.tall * .7 + 20, w: t.w * .28 + 6 }); S.burst(t.cx, t.my, 12, { v: [40, 130], ramp: RAMP.fire, ms: [260, 560] }); c.hit(i, { heavy: .4, toss: 12 }); } S.to(p, { x: p.x - 36, y: p.y }, 300, ease.out); await S.wait(330); lift(S);
  },
  /** 炎を一点に圧縮し、静寂の後に炸裂させる */
  async explosion(c) {
    const { S, u } = c, t = c.target(), at = [t.cx, t.my - 4]; await chant(c, RAMP.fire, 260, .6); release(S, u); snd('gather', t, { rate: 1.1 }); const p = { r: 17 }; S.show((g, x, y, k, o, s) => orb(g, x, y, 1, { r: p.r }, s), at, 560); gather(S, () => at, 430, RAMP.fire, 52, 1); gather(S, () => at, 430, RAMP.fire, 36, 1); for (let i = 0; i < 3; i++) S.show((g, x, y, k, o) => ring(g, x, y, 1 - k, o), at, 260, { r: 46, ramp: RAMP.fire, delay: i * 130 }); S.to(p, { r: 1.6 }, 450, ease.in); await S.wait(470); S.to(S, { dim: .82 }, 70); await S.wait(110);
    S.dim = .3; S.light('#fff3d0', .7, 260); S.show(blast, at, 660, { r: 48 }); S.show(ring, at, 420, { r: 74, w: 6, ramp: RAMP.fire }); S.show(ring, [t.cx, t.fy], 560, { r: 88, flat: .3, under: true, ramp: RAMP.fire, w: 5 }); S.show(crack, [t.cx, t.fy], 800, { len: 46, n: 8, w: 3, under: true }); S.burst(...at, 36, { v: [80, 260], gy: 120, ms: [360, 820], size: [1.5, 4], ramp: RAMP.fire }); S.shake(6); c.hit(0, { heavy: 2 }); for (let i = 1; i < c.count; i++) { const v = c.target(i), b = [v.cx, v.my]; await S.wait(85); snd('blast', v, { v: .5, rate: 1.25 }); S.show(blast, b, 500, { r: 28 }); S.show(ring, [v.cx, v.fy], 420, { r: 44, flat: .3, under: true, ramp: RAMP.fire }); S.burst(...b, 18, { v: [60, 190], gy: 120, ms: [320, 640], ramp: RAMP.fire }); c.hit(i, { heavy: 1 }); } await S.wait(180); for (let i = 0; i < 5; i++) S.show(cloud, [t.cx + rnd(-22, 22), t.my + rnd(-20, 14)], 620, { r: 12, n: 6, ramp: ['#6a4a48', '#58343c', '#402430', '#2c1824'], delay: i * 50 }); await S.wait(330); lift(S);
  },
  /** 夜空から、燃える星を次々と降らせる */
  async meteorfire(c) {
    const { S, u } = c; await chant(c, RAMP.fire, 400, .66); u.pose = 'win'; u.wa = 0; snd('gather', u); S.show((g, x, y, k) => { glow(g, 110, -6, 130, '#e2502c', Math.sin(Math.PI * k) * .8); }, u, 700 + c.count * 170, { under: true }); for (let i = 0; i < 9; i++) S.show(star, [rnd(10, 230), rnd(6, 40)], 300, { r: rnd(4, 7), points: 4, ramp: RAMP.fire, delay: i * 45 }); await S.wait(330);
    await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 165); const t = c.target(i), b = [t.cx + rnd(-4, 4), t.my + 3], a = [b[0] + 86 + rnd(-12, 12), -18], p = { u: 0 }; snd('fall', t, { rate: 1.25 + i * .05, v: .6 }); S.show((g, x, y, k, o, s) => { const X = a[0] + (b[0] - a[0]) * p.u, Y = a[1] + (b[1] - a[1]) * p.u; comet(g, X, Y, k, { r: 6, a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3, len: 46 }, s); S.grain({ x: X, y: Y, vx: rnd(0, 60), vy: rnd(-60, 0), size: rnd(1.5, 3), ms: 360, ramp: RAMP.fire }); }, u, 330); await S.to(p, { u: 1 }, 320, ease.in);
      S.show(blast, b, 420, { r: 23 }); S.show(flame, [t.cx, t.fy + 1], 520, { h: t.tall * .6 + 18, w: 10 }); S.show(ring, [t.cx, t.fy], 380, { r: 40, flat: .3, under: true, ramp: RAMP.fire }); S.burst(...b, 14, { a: -90, fan: 200, v: [50, 170], gy: 160, ms: [320, 660], ramp: RAMP.fire }); S.light('#ff9a3c', .16, 140); c.hit(i, { heavy: .8 }); })); await S.wait(380); lift(S);
  },
  /** 小さな太陽を育て、敵の頭上へ落とす */
  async sun(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await chant(c, RAMP.fire, 380, .7); u.pose = 'win'; u.wa = 0; snd('gather', u, { rate: .7 }); const p = { r: 4, y: 34 }; S.show(sunburst, [mx, 34], 1500, { r: 150, ramp: RAMP.fire, n: 16, alpha: .2 }); S.show((g, x, y, k, o, s) => sun(g, mx, p.y, 1, { r: p.r }, s), u, 1420); gather(S, () => [mx, p.y], 760, RAMP.fire, 70, 1); S.to(p, { r: 33 }, 820, ease.both); S.during(820, () => { S.shake(.8); for (const t of l) if (Math.random() < .3) S.grain({ x: t.cx + rnd(-14, 14), y: t.fy, vy: rnd(-70, -30), size: rnd(1.5, 3), ms: 520, ramp: RAMP.fire }); }); await S.wait(900);
    snd('fall', { cx: mx }, { rate: .8 }); release(S, u); S.to(p, { y: my - 16, r: 38 }, 400, ease.in3); await S.wait(400); S.light('#fff6d8', .95, 420); S.stop(120); S.shake(8); S.show(blast, [mx, my - 14], 900, { r: 78 }); S.show(ring, [mx, my], 760, { r: 150, flat: .32, under: true, ramp: RAMP.fire, w: 7 }); S.show(ring, [mx, my - 14], 520, { r: 112, ramp: RAMP.fire, w: 6 }); S.show(crack, [mx, my], 1000, { len: 100, n: 10, w: 4, under: true }); await S.wait(70);
    await each(c, 60, (t, i) => { S.show(flame, [t.cx, t.fy + 2], 900, { h: t.tall + 62, w: t.w * .3 + 12, lit: .16 }); S.burst(t.cx, t.my, 20, { a: -90, fan: 220, v: [60, 220], gy: 90, ms: [420, 900], ramp: RAMP.fire }); c.hit(i, { heavy: 1.9 }); }); S.during(600, () => { for (let i = 0; i < 2; i++) S.grain({ x: rnd(mx - 80, mx + 80), y: rnd(20, my + 10), vy: rnd(-36, -8), size: rnd(1, 3), ms: rnd(420, 860), ramp: RAMP.fire }); }); await S.wait(680); lift(S);
  },

  /* ==== 術師：氷術 ==== */
  /** 宙に浮かべた氷の槍を、狙い澄まして放つ */
  async icelance(c) {
    if (c.count > 1) return volley(c); const { S, u } = c, t = c.target(); await chant(c, RAMP.ice, 220); const from = [u.cx - 22, u.my - 16], p = { u: 0, x: 0 }; snd('freeze', u, { v: .5, rate: 1.3 }); S.show((g, x, y, k, o, s) => { const q = p.u, X = from[0] + p.x + (t.cx + 6 - from[0]) * q, Y = from[1] + (t.my - from[1]) * q; lance(g, X, Y, Math.min(1, s / 260), { len: 40, w: 5.5 }); if (q > 0) for (let i = 0; i < 2; i++) S.grain({ kind: 'streak', len: 7, x: X + rnd(4, 20), y: Y + rnd(-5, 5), vx: rnd(60, 130), size: 1.25, ms: 240, ramp: RAMP.ice }); }, u, 530); gather(S, () => from, 240, RAMP.ice, 26, 1); await S.wait(230); S.to(p, { x: 10 }, 120); await S.wait(120); release(S, u); snd('shot', u, { rate: 1.5 }); await S.to(p, { u: 1, x: 0 }, 165, ease.in);
    S.show(spikes, [t.cx, t.fy], 420, { h: t.tall * .5 + 6, w: t.w * .3, n: 5 }); S.show(star, [t.cx, t.my], 280, { r: 19, points: 6, ramp: RAMP.ice }); S.show(cut, [t.cx - 8, t.my], 280, { a: 178, len: 74, w: 4, ramp: RAMP.ice, delay: -40 }); snd('shatter', t); S.burst(t.cx, t.my, 24, { a: 180, fan: 150, v: [50, 190], gy: 160, size: [1.5, 3.5], ms: [320, 640], ramp: RAMP.ice }); S.light('#d8f0ff', .2, 160); c.hit(0, { heavy: 1 }); await S.wait(300); lift(S);
  },
  /** 隊の前に氷の壁を立ち並べる */
  async icewall(c) {
    const { S, u } = c; await chant(c, RAMP.ice, 300); u.pose = 'win'; u.wa = 0; S.light('#bfe6ff', .18, 260); for (let i = 0; i < 6; i++) { const x = 184 + i * 13, y = 72 + i * 13; snd('freeze', { cx: x }, { v: .5, rate: .9 + i * .05 }); S.show(spikes, [x, y], 1300 - i * 50, { h: 46, w: 9, n: 4 }); S.dust(x, y, 5, { ramp: RAMP.ice }); await S.wait(52); } S.during(620, () => { if (Math.random() < .7) S.grain({ kind: 'plus', x: rnd(186, 300), y: rnd(40, 120), vx: rnd(-8, 8), vy: rnd(4, 18), size: rnd(2, 3.5), end: 1, ms: rnd(500, 900), ramp: RAMP.ice }); });
    await each(c, 80, (t, i) => { S.show(barrier, t, 760, { r: 18, ramp: RAMP.ice }); S.show(flake, t, 560, { r: 13 }); S.burst(t.cx, t.my, 8, { r: 10, v: [8, 34], ramp: RAMP.ice }); c.hit(i); }); await S.wait(460); lift(S);
  },
  /** 右から左へ吹き荒れる雪。敵を順に凍てつかせる */
  async blizzard(c) {
    const { S, u } = c; await chant(c, RAMP.ice, 420, .55); release(S, u); snd('howl', u); const ms = 760 + c.count * 130; S.during(ms, () => { for (let i = 0; i < 5; i++) S.grain({ kind: 'streak', len: rnd(8, 20), x: rnd(60, 260), y: rnd(20, 132), vx: rnd(-330, -190), vy: rnd(14, 60), size: rnd(1, 2), ms: rnd(260, 520), ramp: RAMP.ice }); if (Math.random() < .7) S.grain({ kind: 'puff', x: rnd(120, 230), y: rnd(60, 130), vx: rnd(-210, -120), vy: rnd(-6, 14), size: rnd(3, 7), ms: rnd(420, 720), ramp: ['#ffffff', '#d4f4ff', '#a8d4f0', '#7cb0d8'], under: Math.random() < .6 }); }); S.show((g, x, y, k) => { g.globalAlpha = .26 * Math.sin(Math.PI * k); g.fillStyle = '#d8f0ff'; g.fillRect(-8, S.top - 8, 336, 420); g.globalAlpha = 1; }, u, ms); for (let i = 0; i < 4; i++) S.show(flake, [rnd(20, 170), rnd(24, 90)], 700, { r: rnd(9, 17), delay: i * 150 }); S.during(ms - 100, () => { for (const t of marks(c)) t.shake = .7; }); await S.wait(520);
    await each(c, 130, (t, i) => { S.show(spikes, [t.cx, t.fy + 1], 700, { h: t.tall * .8 + 18, w: t.w * .44, n: t.big ? 11 : 7 }); S.burst(t.cx, t.my, 16, { a: 180, fan: 120, v: [50, 170], size: [1.5, 3.5], ramp: RAMP.ice }); c.hit(i, { heavy: .9 }); }); await S.wait(420); for (const t of marks(c)) t.shake = 0; for (const t of marks(c)) { snd('shatter', t, { v: .7 }); S.burst(t.cx, t.my, 16, { v: [30, 120], gy: 190, ramp: RAMP.ice, size: [1.5, 3.5] }); } await S.wait(180); lift(S);
  },
  /** 時が止まったような静寂の中、敵を氷塊に閉じ込め、一斉に砕く */
  async absolute(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await chant(c, RAMP.ice, 440, .78); u.pose = 'win'; u.wa = 0; snd('hush', u); S.light('#d8f4ff', .6, 420); S.show(flake, [mx, my - 22], 1500, { r: 74 }); S.show(ring, [mx, my], 900, { r: 160, flat: .34, under: true, ramp: RAMP.ice, w: 6 }); S.during(1500, () => { if (Math.random() < .6) S.grain({ kind: 'plus', x: rnd(6, 220), y: rnd(10, 130), vx: 0, vy: rnd(1, 5), size: rnd(2, 4), end: 1.5, ms: rnd(600, 1100), ramp: RAMP.ice }); }); await S.wait(380);
    l.forEach((t, i) => { S.wait(i * 90).then(() => { snd('freeze', t, { rate: .8 }); t.flashTone = '#bfe8ff'; t.flash = .75; }); S.show(iceblock, [t.cx, t.fy + 3], 960 - i * 90, { w: t.w * .52 + 3, h: t.tall + 12, delay: i * 90 }); S.dust(t.cx, t.fy, 8, { ramp: RAMP.ice }); }); await S.wait(760); S.to(S, { dim: .9 }, 120); await S.wait(200); release(S, u); snd('spark', u, { v: .4, rate: 1.6 }); S.show(star, [u.cx - 14, u.my - 6], 180, { r: 9, points: 4, ramp: RAMP.ice }); await S.wait(110); S.dim = .4; S.light('#ffffff', .8, 300); S.shake(7);
    for (const t of l) { S.to(t, { flash: 0 }, 200); S.burst(t.cx, t.my, 34, { v: [60, 230], gy: 170, size: [2, 5], end: 1.5, ms: [420, 900], ramp: RAMP.ice }); S.show(star, [t.cx, t.my], 420, { r: 34, points: 6, ramp: RAMP.ice }); for (const a of [25, 80, 140]) S.show(cut, [t.cx, t.my], 380, { a, len: 76, w: 3, ramp: RAMP.ice }); } await each(c, 0, (t, i) => c.hit(i, { heavy: 1.8 })); await S.wait(640); lift(S);
  },

  /* ==== 術師：雷術 ==== */
  /** 手元から放った雷が、敵から敵へ跳ね移る */
  async chain(c) {
    const { S, u } = c; await chant(c, RAMP.volt, 270, .5); release(S, u); let from = S.hand(u, 16);
    for (let i = 0; i < c.count; i++) { const t = c.target(i), to = [t.cx, t.my]; snd('spark', t, { rate: 1 + i * .12 }); S.show(link, from, 300, { x1: to[0], y1: to[1], w: 4 - i * .5 }); S.show((g, x, y, k, o, s) => crackle(g, x, y, t.w * 1.2, t.tall, Math.floor(s / 45), RAMP.volt, 4), t, 460); S.show(star, to, 260, { r: 18, points: 6, ramp: RAMP.volt }); S.burst(...to, 14, { v: [60, 170], ramp: RAMP.volt, kind: 'streak', len: 8 }); S.light('#fff8d0', .2, 130); c.hit(i, { heavy: .7 }); from = to; await S.wait(175); } await S.wait(170); lift(S);
  },
  /** 杖に受けた雷を分け、仲間の足元に宿す */
  async haste(c) {
    const { S, u } = c; await chant(c, RAMP.volt, 260, .5); u.pose = 'win'; u.wa = 0; await S.wait(60); snd('thunder', u, { v: .5, rate: 1.4 }); const [x, y] = S.hand(u, 20); S.show(bolt, [x, y], 320, { w: 3 }); S.light('#fff8d0', .28, 180); S.show(star, [x, y], 300, { r: 14, points: 6, ramp: RAMP.volt }); await S.wait(170);
    await each(c, 75, (t, i) => { snd('spark', t, { v: .5, rate: 1.2 + i * .08 }); if (t !== u) S.show(link, [x, y], 260, { x1: t.cx, y1: t.fy - 6, w: 2.5 }); S.show(ring, t, 420, { r: 21, flat: .36, foot: true, under: true, ramp: RAMP.volt }); S.show((g, X, Y, k, o, s) => crackle(g, X, Y + 6, 20, 18, Math.floor(s / 50), RAMP.volt, 3), t, 620); t.trail = true; if (t !== u) { t.pose = 'run'; S.to(t, { ax: -7 }, 90).then(() => S.to(t, { ax: 0 }, 120)).then(() => { t.trail = false; t.pose = null; }); } else S.wait(210).then(() => { t.trail = false; }); c.hit(i); }); await S.wait(460); lift(S);
  },
  /** 雷雲を呼び、降り止まない落雷を浴びせる */
  async barrage(c) {
    const { S, u } = c, ms = 760 + c.count * 135; await chant(c, RAMP.volt, 380, .74); u.pose = 'win'; u.wa = 0; snd('rumble', u); S.show(storm, [108, 16], ms, { w: 128, lit: 1 }); await S.wait(480);
    for (let i = 0; i < c.count; i++) { const t = c.target(i), x = t.cx + rnd(-5, 5); S.show(bolt, [x, t.fy], 400, { w: 3 + (i === c.count - 1 ? 1.5 : 0), top: 14 }); S.show(ring, [x, t.fy], 340, { r: 30, flat: .3, under: true, ramp: RAMP.volt }); S.show((g, X, Y, k, o, s) => crackle(g, X, Y, t.w, t.tall, Math.floor(s / 45), RAMP.volt, 3), t, 300, { delay: 80 }); S.burst(x, t.fy - 2, 12, { a: -90, fan: 170, v: [60, 170], gy: 160, ramp: RAMP.volt, kind: 'streak', len: 7 }); S.light(i % 2 ? '#e8d8ff' : '#fff8d0', .24, 120); if (i % 2) S.show(bolt, [rnd(16, 190), rnd(70, 126)], 260, { w: 1.5, top: 14, under: true }); c.hit(i, { heavy: .6 }); await S.wait(135); } await S.wait(380); lift(S);
  },
  /** 雷の龍が雲間から降り、神の一撃となって落ちる */
  async thor(c) {
    const { S, u } = c, t = c.target(), at = [t.cx, t.my]; await chant(c, RAMP.volt, 420, .84); u.pose = 'win'; u.wa = 0; snd('rumble', u); S.show(storm, [t.cx + 30, 15], 2100, { w: 140, lit: 1 }); await S.wait(420); snd('roar', t); S.show(dragon, at, 1000, {}); S.during(820, () => { S.shake(1.2); if (Math.random() < .22) S.light('#e8d8ff', .14, 90); }); S.show((g, x, y, k, o, s) => crackle(g, x, y, t.w * 1.4, 10, Math.floor(s / 45), RAMP.volt, 4), [t.cx, t.fy - 2], 880); await S.wait(850);
    release(S, u); S.light('#ffffff', .95, 380); S.stop(130); S.shake(9); S.show(rift, [t.cx, S.top], 620, { w: 15, ramp: RAMP.volt }); for (const [d, w] of [[0, 6], [-14, 3], [15, 3]]) S.show(bolt, [t.cx + d, t.fy], 620, { w, top: 12, spread: 24 }); S.show(blast, at, 560, { r: 40, ramp: ['#ffffff', '#fff7a8', '#ffd84a', '#a884e8', '#5a3ca0'] }); S.show(ring, [t.cx, t.fy], 700, { r: 122, flat: .3, under: true, ramp: RAMP.volt, w: 6 }); S.show(crack, [t.cx, t.fy], 1000, { len: 84, n: 10, ramp: RAMP.volt, w: 3.5, under: true }); S.burst(...at, 44, { v: [80, 280], ramp: RAMP.volt, kind: 'streak', len: 12, ms: [320, 760] }); c.hit(0, { heavy: 2.6 }); S.show((g, x, y, k, o, s) => crackle(g, x, y, t.w * 1.6, t.tall * 1.3, Math.floor(s / 40), RAMP.volt, 7), t, 760, { delay: 160 }); await S.wait(700); lift(S); await S.wait(120);
  },

  /* ==== 薬師：治癒 ==== */
  /** 澄んだ煙が隊を巡り、穢れを洗い流す */
  async purify(c) {
    const { S, u } = c, ramp = RAMP.ice; await burn(c, ramp, 1250); snd('purge', u); S.light('#e0f6ff', .2, 320); await each(c, 95, (t, i) => { S.show(ribbon, [t.cx - 12, t.fy], 620, { x1: t.cx + 12, y1: t.top - 4, amp: 11, w: 5, ramp }); S.show(ring, t, 420, { r: 19, ramp }); S.burst(t.cx, t.fy, 10, { a: -90, fan: 70, v: [20, 60], ramp, kind: 'plus', size: [2, 4] }); S.wait(120).then(() => c.hit(i)); }); await S.wait(520); u.bare = false; lift(S);
  },
  /** 癒しの雲から雨を降らせ、波紋と若葉で隊を満たす */
  async rain(c) {
    const { S, u } = c, ms = 1500; await chant(c, RAMP.heal, 380, .5); u.pose = 'win'; u.wa = 0; snd('soothe', u); S.show(storm, [242, 18], ms + 200, { w: 62, ramp: ['#f0fff0', '#c8f0d0', '#8cc8a8', '#5c9884'] }); S.show(circle, PARTY, ms, { r: 54, under: true, oy: 20, ramp: RAMP.heal });
    S.during(ms - 150, () => { for (let i = 0; i < 3; i++) { const x = rnd(204, 304); S.grain({ kind: 'streak', len: 11, x, y: 22, vx: -14, vy: rnd(230, 290), size: 1.25, ms: 390, ramp: ['#ffffff', '#d8fff0', '#8fe0c0'] }); } if (Math.random() < .3) S.show(ring, [rnd(212, 296), rnd(92, 130)], 420, { r: rnd(7, 12), flat: .34, w: 1.5, under: true, ramp: RAMP.heal }); if (Math.random() < .25) S.grain({ kind: 'leaf', x: rnd(212, 296), y: rnd(96, 128), vy: rnd(-40, -18), wave: 14, size: 4, end: 1.5, ms: 760, ramp: RAMP.heal }); }); await S.wait(560); snd('spring', { cx: 242 }, { v: .5 });
    await each(c, 120, (t, i) => { snd('heal', t, { v: .5, rate: 1 + i * .06 }); soothe(S, t, true); S.wait(140).then(() => c.hit(i)); }); await S.wait(620); lift(S);
  },
  /** 光の大樹が現れ、枝先の雫が隊へ落ちる */
  async miracle(c) {
    const { S, u } = c; S.to(S, { dim: .8 }, 320); u.pose = 'cast'; await S.to(u, { ax: -10 }, 200); snd('toll', u, { rate: 1.1 }); S.show(worldtree, [239, 140], 2700, { h: 128, under: true }); S.show(circle, PARTY, 2700, { r: 62, under: true, oy: 22, ramp: RAMP.holy }); S.during(2300, () => { if (Math.random() < .6) S.grain({ kind: 'leaf', x: rnd(190, 312), y: rnd(8, 70), vx: rnd(-10, 10), vy: rnd(20, 46), wave: 22, size: rnd(3, 5), end: 2, ms: rnd(800, 1300), ramp: Math.random() < .5 ? RAMP.heal : RAMP.holy }); }); await S.wait(950);
    const p = { y: 30, r: 3 }; S.show((g, x, y, k, o, s) => drop(g, 239, p.y, 1, { r: p.r }, s), u, 760); gather(S, () => [239, 30], 380, RAMP.heal, 40, 1); S.to(p, { r: 9 }, 420); await S.wait(470); snd('drip', u); await S.to(p, { y: 108 }, 260, ease.in3); S.light('#f4ffe0', .8, 460); S.show(ring, [239, 112], 760, { r: 92, flat: .4, under: true, ramp: RAMP.heal, w: 6 }); S.show(ring, [239, 112], 560, { r: 60, flat: .4, under: true, ramp: RAMP.holy, w: 5 }); S.burst(239, 110, 40, { a: -90, fan: 150, v: [50, 190], gy: 200, size: [1.5, 4], ms: [420, 860], ramp: RAMP.heal }); snd('revive', u);
    await each(c, 110, (t, i) => { S.show(pillar, t, 900, { foot: true, w: 17, ramp: RAMP.holy }); soothe(S, t, true); const down = t.hp <= 0; S.wait(150).then(() => { c.hit(i); if (down) { t.pose = 'kneel'; S.to(t, { alt: 8 }, 260).then(() => { t.pose = null; S.to(t, { alt: 0 }, 220, ease.in); }); } }); }); await S.wait(820); lift(S);
  },

  /* ==== 薬師：毒薬 ==== */
  /** 割れた瓶から、毒の霧が敵全体に広がる */
  async miasma(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await hurl(c, 'bottle', [mx, my - 4], RAMP.poison, 40); snd('glass', { cx: mx }); snd('poison', { cx: mx }, { v: .6 }); S.to(S, { dim: .35 }, 260); S.show(ring, [mx, my], 700, { r: 86, flat: .36, under: true, ramp: RAMP.poison, w: 4 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; S.show(cloud, [mx + Math.cos(a) * 34, my - 8 + Math.sin(a) * 15], 1050, { r: 19, delay: i * 40 }); } S.during(800, () => { S.grain({ kind: 'bubble', x: rnd(mx - 60, mx + 60), y: rnd(my - 20, my + 10), vx: rnd(-6, 6), vy: rnd(-30, -10), size: rnd(1.5, 3.5), ms: rnd(420, 860), ramp: RAMP.poison }); }); await S.wait(320); await each(c, 120, (t, i) => { S.show(cloud, t, 620, { r: t.w * .5 }); c.hit(i); }); await S.wait(380); u.bare = false; lift(S);
  },
  /** 酸の瓶を投げ、殻も鎧も溶かす */
  async acid(c) {
    const { S, u } = c, t = c.target(); await hurl(c, 'acid', [t.cx, t.top + 8], RAMP.acid); S.show(blast, [t.cx, t.top + 10], 420, { r: 16, ramp: [...RAMP.acid, '#22401a'] }); S.burst(t.cx, t.top + 8, 22, { a: -90, fan: 200, v: [30, 120], gy: 260, size: [1.5, 4], ms: [360, 720], ramp: RAMP.acid }); c.hit(0, { heavy: .6 }); snd('sear', t); S.during(620, () => { if (Math.random() < .6) S.grain({ x: t.cx + rnd(-.4, .4) * t.w, y: t.my - t.tall * .3 + rnd(-6, 8), vy: rnd(26, 60), size: rnd(1.5, 3.5), end: 2, ms: rnd(300, 520), ramp: RAMP.acid }); if (Math.random() < .5) S.grain({ kind: 'puff', x: t.cx + rnd(-.4, .4) * t.w, y: t.my + rnd(-10, 12), vy: rnd(-44, -20), size: rnd(2, 5), ms: rnd(360, 640), ramp: ['#e8ffc0', '#b8d890', '#7c9c64', '#4c6448'] }); }); t.flashTone = '#a8e03c'; t.flash = .8; S.to(t, { flash: 0 }, 640); S.to(t, { sy: .9, sx: 1.05 }, 260).then(() => S.to(t, { sy: 1, sx: 1 }, 260)); await S.wait(620); u.bare = false;
  },
  /** 毒の霧が巨大な髑髏となり、敵を呑み込む */
  async plague(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await chant(c, RAMP.poison, 380, .74); release(S, u); snd('hex', u, { rate: .6 }); for (let i = 0; i < 7; i++) S.show(cloud, [mx + rnd(-60, 60), my - 4 + rnd(-10, 14)], 1200, { r: 20, delay: i * 50, under: i % 2 === 0 }); S.during(900, () => { S.grain({ kind: 'puff', x: rnd(mx - 74, mx + 74), y: rnd(my - 10, my + 16), vx: rnd(-10, 10), vy: rnd(-44, -14), size: rnd(3, 7), ms: rnd(420, 800), ramp: RAMP.poison, under: true }); }); await S.wait(330); snd('roar', { cx: mx }, { rate: 1.2 }); const p = { y: my - 40, z: 1 }; S.show((g, x, y, k, o, s) => skull(g, mx, p.y, k, { r: 31 * p.z }, s), u, 1150); await S.wait(520); S.to(p, { y: my - 14, z: 1.35 }, 300, ease.in3); await S.wait(290);
    S.light('#c878f0', .4, 260); S.shake(5); await each(c, 85, (t, i) => { S.show(cloud, t, 660, { r: t.w * .6, n: 11 }); S.show(star, [t.cx, t.my], 300, { r: 22, points: 6, ramp: RAMP.nether }); S.burst(t.cx, t.my, 16, { kind: 'bubble', v: [20, 80], drag: 2, gy: -40, size: [1.5, 3.5], ms: [420, 860], ramp: RAMP.poison }); c.hit(i, { heavy: 1.1 }); }); await S.wait(520); lift(S);
  },
  /** 足元に冥府の花が咲き、吸い上げた命が隊へ降り注ぐ */
  async nether(c) {
    const { S, u } = c, l = marks(c), [mx, my] = center(l); await chant(c, RAMP.nether, 420, .84); release(S, u); snd('hex', u, { rate: .5 }); S.show(lotus, [mx, my + 4], 2000, { r: 86, under: true }); snd('bloom', { cx: mx }, { rate: .6 }); S.during(1500, () => { const a = rnd(0, 6.28); S.grain({ kind: Math.random() < .3 ? 'leaf' : 'dot', x: mx + Math.cos(a) * 70, y: my + Math.sin(a) * 26, vx: -Math.cos(a) * 26, vy: rnd(-70, -26), size: rnd(1.5, 4), ms: rnd(500, 900), ramp: RAMP.nether }); }); S.show((g, x, y, k) => { glow(g, mx, my - 8, 84, '#5a1c8c', Math.sin(Math.PI * k) * .5); }, u, 1700, { under: true }); await S.wait(800); S.to(S, { dim: .9 }, 120); for (const t of l) t.shake = 1.2; await S.wait(170);
    S.dim = .7; S.light('#e080ff', .55, 320); S.shake(6); for (const t of l) { S.show(spikes, [t.cx, t.fy + 1], 760, { h: t.tall + 26, w: t.w * .42, n: 8, ramp: RAMP.nether }); S.burst(t.cx, t.my, 22, { v: [50, 190], ramp: RAMP.nether, kind: 'streak', len: 9 }); t.shake = 0; }
    const to = allies(S); l.forEach((t, i) => to.forEach((a, n) => S.show(ribbon, [t.cx, t.my], 760, { x1: a.cx, y1: a.my, amp: 11, w: 4.5, ramp: RAMP.nether, phase: i * 2 + n, bend: 26 + n * 7, delay: 60 + i * 70 + n * 30 }))); await each(c, 70, (t, i) => c.hit(i, { heavy: 1.6 })); await S.wait(760); snd('soothe', to[0], { v: .6 }); for (const a of to) { S.show(pillar, a, 520, { foot: true, w: 11, ramp: RAMP.pink }); S.burst(a.cx, a.my, 8, { v: [10, 40], ramp: RAMP.pink }); } await S.wait(380); lift(S);
  },

  /* ==== 薬師：霊薬 ==== */
  /** 赤い香を焚き、隊の士気を高める */
  async cheer(c) {
    const { S, u } = c; await burn(c, ['#ffffff', '#ffe0a0', '#ff9a5c', '#c8482c'], 1200); await each(c, 90, (t, i) => { S.show(flame, t, 520, { h: 30, w: 8, foot: true, under: true, ramp: ['#fffbe0', '#ffe39a', '#ffb648', '#d8602c', '#7a2030'] }); S.show(ring, t, 380, { r: 17, flat: .36, foot: true, under: true, ramp: RAMP.bash }); if (t !== u) { t.pose = 'win'; S.to(t, { alt: 8 }, 120).then(() => S.to(t, { alt: 0 }, 120, ease.in)).then(() => S.wait(160)).then(() => { t.pose = null; }); } c.hit(i); }); await S.wait(460); u.bare = false; lift(S);
  },
  /** 薬を受けた仲間の足に、風の羽が宿る */
  async swiftherb(c) {
    const { S, u } = c, t = await pour(c, 'potion', RAMP.jade); snd('gale', t, { v: .5, rate: 1.5 }); S.show(whirl, t, 560, { r: 17, ramp: RAMP.jade }); S.burst(t.cx, t.fy - 4, 16, { kind: 'leaf', a: -90, fan: 160, v: [30, 90], drag: 2, gy: 20, size: [3, 5], ms: [420, 800], ramp: ['#ffffff', '#f0fff8', '#b8f0d8', '#6fe0c0'] }); if (t !== u) { t.trail = true; t.pose = 'run'; for (const x of [-9, 5, 0]) await S.to(t, { ax: x }, 85, ease.both); t.trail = false; t.pose = null; } else await S.wait(240); c.hit(0); for (let i = 1; i < c.count; i++) { const v = c.target(i); await S.wait(60); S.show(ribbon, [t.cx, t.my], 520, { x1: v.cx, y1: v.my, amp: 6, w: 5, ramp: RAMP.jade, phase: i, bend: 16 }); S.wait(190).then(() => { S.show(whirl, v, 460, { r: 15, ramp: RAMP.jade }); S.burst(v.cx, v.fy - 4, 10, { kind: 'leaf', a: -90, fan: 160, v: [30, 80], drag: 2, gy: 20, size: [3, 5], ms: [380, 700], ramp: RAMP.jade }); c.hit(i); }); } await S.wait(380 + (c.count > 1 ? 200 : 0));
  },
  /** 青い薬が、尽きた気力を満たす */
  async vigor(c) {
    const { S } = c, t = await pour(c, 'ether', RAMP.ice); snd('drip', t); S.show(drop, [t.cx, t.top - 9], 420, { r: 5, ramp: RAMP.ice }); S.show(circle, t, 760, { foot: true, under: true, r: 15, ramp: RAMP.ice }); S.show(pillar, t, 700, { foot: true, w: 12, ramp: RAMP.ice }); S.during(520, () => { if (Math.random() < .7) { const a = S.R / 90; S.grain({ x: t.cx + Math.cos(a) * 12, y: t.fy - ((S.R / 7) % 26), vy: -34, size: 2.5, ms: 360, ramp: RAMP.ice }); } }); await S.wait(260); c.hit(0); S.show(star, [t.cx, t.my], 300, { r: 13, points: 4, ramp: RAMP.ice }); await S.wait(420);
  },
  /** 秘薬が眠れる力を呼び覚まし、金の闘気が噴き上がる */
  async awaken(c) {
    const { S, u } = c, t = await pour(c, 'elixir', RAMP.gold); S.to(S, { dim: .62 }, 200); snd('focus', t, { rate: .9 }); if (t !== u) t.pose = 'kneel'; t.shake = .8; gather(S, () => [t.cx, t.my], 460, RAMP.gold, 40, 1); S.show(circle, t, 1300, { foot: true, under: true, r: 21, ramp: RAMP.gold }); await S.wait(470);
    snd('levelup', t, { v: .7 }); t.shake = 0; if (t !== u) t.pose = 'win'; S.to(t, { alt: 12 }, 160); S.show(sunburst, t, 900, { r: 58, ramp: RAMP.gold }); S.show(rays, t, 460, { r: 50, ramp: RAMP.gold }); S.show(ring, t, 520, { r: 46, ramp: RAMP.gold, w: 4 }); S.light('#fff3b0', .4, 260); S.shake(3); aura(S, t, 700, RAMP.gold, 10); t.flashTone = '#ffe08a'; t.flash = .9; S.to(t, { flash: 0 }, 520); c.hit(0); await S.wait(520); S.to(t, { alt: 0 }, 170, ease.in).then(() => { if (t !== u) t.pose = null; }); await S.wait(240); lift(S);
  },
  /** 桃源郷の花霞が隊を包み込む */
  async utopia(c) {
    const { S, u } = c, ramp = RAMP.pink; S.to(S, { dim: .5 }, 240); snd('toll', u, { rate: 1.3 }); petals(S, 2300, [190, 330, -6, 60], ramp, { p: .95 }); S.show(lotus, [PARTY[0], PARTY[1] + 22], 2350, { r: 56, ramp: ['#ffffff', '#ffb8d0', '#e8709c', '#8c3464'], under: true }); await burn(c, ramp, 1900); S.show(sunburst, PARTY, 1400, { r: 80, ramp, n: 12, alpha: .12 }); S.show(worldtree, [251, 136], 1650, { h: 116, ramp: ['#ffffff', '#ffd0e0', '#ff9cc0', '#7c3c50'], seed: 7, under: true }); snd('soothe', u); S.light('#ffe0ec', .4, 420);
    await each(c, 120, (t, i) => { S.show(pillar, t, 860, { foot: true, w: 15, ramp }); S.show(ring, t, 460, { r: 22, ramp }); S.burst(t.cx, t.my, 12, { kind: 'leaf', v: [20, 80], drag: 2, size: [3, 5], ms: [500, 900], ramp }); if (t !== u) S.to(t, { alt: 7 }, 260).then(() => S.to(t, { alt: 0 }, 300, ease.in)); c.hit(i); }); await S.wait(1050); u.bare = false; lift(S); await S.wait(160);
  },
};
