// 後衛スキルのうち、死神の眼差し、死の刻限、精霊の宿りなど13種の動き。別々の仲間の動きが重なるため、1秒以内に収め、技ごとに主役となる絵を1つに絞る。他の後衛スキルは rear-moves.js に置く
import { SPIRITS } from './spirits.js';
import { ITEMS } from './goods.js';
import { RAMP, TAU, RAD, ease, clamp, mix, glow, disc, star, ring, orb, line as hair } from './effects.js';
import { drawChar } from './gfx.js';
import { blast, sunburst } from './arts.js';
import { shards } from './arts-grand.js';
import { sigil } from './arts-hunt.js';
import { SOUL, wisp } from './arts-soul.js';
import { shockwave } from './arts-epic.js';
import { gaze } from './arts-reaper.js';
import { fang, rip, coil } from './arts-edge.js';
import { way } from './arts-cast.js';
import { silk, bead, bud, wings, pond, taiko } from './arts-herb.js';
import { gyre, reticle } from './arts-bow.js';
import { phantom, crest } from './arts-spirit.js';
import { GRUDGE, CRIMSON, SPECTER, GLARE, grim, dial, chalice, glower, twinlight } from './arts-grim.js';
import { elemHit } from './elem-fx.js';
import { stamp } from './item-moves.js';
import { converge } from './epic-kit.js';
import { sparks, line, still, glint, whirling } from './combo-kit.js';
import { drop, pull, fire, bend, wing, thud, lodge, feathers } from './combo-bow.js';
import { streamer } from './combo-twin.js';
import { snd, rnd, go, lift, toss, soothe } from './motion.js';
import { aura } from './skill-moves.js';

const DARK = RAMP.dark, SKY = RAMP.sky, GOLD = RAMP.gold, HEAL = RAMP.heal, PINK = RAMP.pink;
const all = (c, o) => { for (let i = 0; i < Math.max(1, c.count); i++) c.hit(i, o); };
const kindOf = { wolf: ['fire', 'dark'], eagle: ['wind', 'light', 'volt'], bull: ['ice', 'earth', 'heal'] };

export const AID = {
  /* ---- 術師 ---- */
  /** 味方の術の余韻を、頭上に開いた陣で受け止める。3つの光に分かれ、螺旋を描いて飛び、敵の体で1つに重なって弾ける */
  async backcast(c) {
    const { S, u } = c, t = c.target(), R = RAMP[c.act.elem] || RAMP.fire, A = [u.cx - 9, u.my - 21]; u.pose = 'summon'; u.wa = -84; snd('chant', u, { v: .6, rate: 1.4 }); S.to(u, { alt: 6 }, 200, ease.out); S.show(sigil, u, 460, { foot: true, under: true, r: 17, ramp: R });
    for (let i = 0; i < 3; i++) S.show((g, x, y, k) => { const r = mix(46 - i * 6, 7, ease.in(k)); ring(g, x, y, .3, { r, w: 2.4, ramp: R }); }, A, 230, { delay: i * 45 }); S.show((g, x, y, k, o, s) => { const q = ease.back(clamp(k * 2.4)); star(g, x, y, .3 + .1 * Math.sin(s / 40), { r: 17 * q, points: 6, turn: s / 260, ramp: R }); orb(g, x, y, 1, { r: 5.5 * q, ramp: R }, s); }, A, 300); converge(S, () => A, 220, { ramp: R, r: [16, 48], n: 2 }); await S.wait(290);
    u.pose = 'strike'; u.wa = -80; S.to(u, { alt: 0, lean: .12 }, 90, ease.in); snd('shot', u, { rate: .95 }); S.show(shockwave, A, 240, { r: 20, flat: 1.6, h: 0, ramp: R, w: 4 }); const P = bend(A, [t.cx, t.my], 26), T = 270;
    S.show((g, x, y, k, o, s) => { const e = ease.both(k); for (let i = 0; i < 3; i++) for (let j = 7; j >= 0; j--) { const q = clamp(e - j * .03), [X, Y] = P(q), a = q * 13 + i * TAU / 3, r = 13 * Math.sin(Math.PI * Math.min(1, q * 1.02)); if (j) { glow(g, X + Math.cos(a) * r * .5, Y + Math.sin(a) * r, 7 - j * .6, R[2], .5 - j * .05); disc(g, X + Math.cos(a) * r * .5, Y + Math.sin(a) * r, 2.6 - j * .3, R[j > 3 ? 2 : 1]); } else orb(g, X + Math.cos(a) * r * .5, Y + Math.sin(a) * r, 1, { r: 3.8, ramp: R }, s + i * 90); } }, [0, 0], T); await S.wait(T);
    S.stop(50); S.light(R[1], .28, 130); S.shake(2.4); S.show(blast, [t.cx, t.my], 360, { r: Math.min(34, 20 + t.w * .2), ramp: R }); for (let i = 0; i < 2; i++) S.show(ring, [t.cx, t.my], 360, { r: 22 + i * 15, w: 4 - i, ramp: R, delay: i * 50 }); elemHit(S, t, c.act.elem || 'fire', 1.1); all(c, { heavy: .7 }); await S.wait(130);
  },
  /* ---- 薬師 ---- */
  /** 傷ついた仲間のもとへ、絹の帯を引いて駆け寄る。足元に開いた花から光が巻き上がり、傷を包む */
  async backheal(c) {
    const { S, u } = c, t = c.target() || u; u.bare = true; if (t !== u) { const a = [u.cx, u.my]; u.pose = 'run'; u.trail = true; snd('dash', u, { rate: 1.3, v: .6 }); await go(S, u, t.cx + 13, t.fy + 1, 140); u.trail = false; streamer(S, [a, [(a[0] + u.cx) / 2, a[1] - 12], [u.cx, u.my], [t.cx - 12, t.my + 4], [t.cx, t.my - 16]], 200, { ramp: HEAL, w: 5 }); }
    u.pose = 'cast'; snd('petal', t, { rate: 1.1 }); const B = { k: 0, open: 0, a: 1 }; S.to(B, { k: 1 }, 110, ease.out).then(() => S.to(B, { open: 1 }, 220, ease.back)); for (const front of [false, true]) S.show((g) => bud(g, t.cx, t.fy + 2, B.k, { r: 13, h: 30, open: B.open, front, alpha: B.a }), [0, 0], 520, { under: !front }); await S.wait(130);
    snd('heal', t, { rate: 1.05 }); S.show(coil, [t.cx, t.fy], 460, { r: 15, h: 48, n: 2, w: 5, ramp: HEAL }); S.show(ring, t, 380, { r: 26, flat: .34, foot: true, under: true, ramp: HEAL }); S.burst(t.cx, t.fy - 4, 14, { kind: 'leaf', a: -90, fan: 120, v: [30, 100], gy: 50, size: [3, 5], end: 2, ms: [420, 760], ramp: HEAL }); t.flashTone = '#d8ffb8'; t.flash = .7; S.to(t, { flash: 0 }, 340); all(c); await S.wait(170); S.to(B, { a: 0 }, 140); await S.wait(70); u.bare = false;
  },
  /** 瓶を指で弾くと2つに増える。投げた瓶は仲間の頭上で割れ、光の雨が降り注ぐ */
  async sharedose(c) {
    const { S, u, act } = c, t = c.target() || u, id = act.item || 'potion', tint = ITEMS[id]?.tint || '#8fe06a', R = ['#ffffff', tint, tint, '#2c4a3c'], A = [u.cx - 13, u.my - 12], p = { d: 0 }; u.bare = true; u.pose = 'cast'; snd('cork', u, { rate: 1.3 }); S.to(u, { ax: u.ax - 5 }, 90);
    S.show((g, x, y, k) => { const z = 13 * ease.back(clamp(k * 5)); glow(g, x, y, 15, tint, .7); stamp(g, id, x + p.d * 8, y - p.d * 3, z, p.d * .3); if (p.d > .02) stamp(g, id, x - p.d * 8, y - p.d * 3, z, -p.d * .3); }, A, 260); await S.wait(120); snd('glass', u, { rate: 1.8, v: .4 }); S.show(star, A, 220, { r: 19, points: 4, ramp: GOLD }); S.show(ring, A, 240, { r: 17, w: 2, ramp: R }); S.to(p, { d: 1 }, 110, ease.back); await S.wait(140);
    const B = [t.cx, t.top - 9]; u.pose = 'win'; snd('swing', u, { rate: 1.4, v: .6 }); await toss(S, A, B, 230, 24, (g, x, y, k) => { glow(g, x, y, 10, tint, .6); stamp(g, id, x, y, 13, -k * 12.5); S.grain({ x, y, vy: rnd(4, 24), size: rnd(1, 2.4), end: .4, ms: 260, ramp: R }); });
    snd('glass', t, { rate: 1.2, v: .6 }); snd('heal', t, { rate: 1.15, v: .7 }); S.show(shards, B, 340, { r: 17, n: 9, ramp: ['#ffffff', '#dcf2ff', '#9cc8e0', '#4c7898'] }); S.show(star, B, 220, { r: 17, points: 6, ramp: R }); S.during(230, () => { for (let i = 0; i < 2; i++) S.grain({ kind: 'streak', len: 6, x: B[0] + rnd(-13, 13), y: B[1] + rnd(-2, 4), vy: rnd(90, 160), size: 1.5, ms: 260, ramp: R }); }); S.show(pond, [t.cx, t.fy + 1], 460, { r: 21, ramp: R, alpha: .7, under: true }); soothe(S, t);
    for (let i = 0; i < Math.max(1, c.count); i++) { c.hit(i); if (i < c.count - 1) await S.wait(90); } await S.wait(170); u.bare = false;
  },
  /** あふれた癒しの光が、頭上で大きな雫となる。落ちた雫は足元に泉を広げ、仲間の背に光の羽が開く */
  async blessing(c) {
    const { S, u } = c, t = c.target() || u, D = { r: 0, y: t.top - 21 }, F = { k: 0, a: 1 }; u.bare = true; u.pose = 'summon'; snd('gather', u, { rate: 1.6, v: .5 }); converge(S, () => [t.cx, D.y], 250, { ramp: HEAL, r: [14, 44], n: 2 }); S.show((g) => bead(g, t.cx, D.y, D.r, { ramp: RAMP.holy, hot: .4 }), [0, 0], 9000, { id: 'dew' }); await S.to(D, { r: 9 }, 260, ease.back); snd('drip', t, { rate: .8 });
    await S.to(D, { y: t.my - 6 }, 110, ease.in); drop(S, 'dew'); snd('wings', t, { rate: 1.2, v: .7 }); S.stop(30); S.light('#f4ffe0', .22, 140); S.show(pond, [t.cx, t.fy + 1], 560, { r: 32, ramp: HEAL, alpha: .8, beat: 1, under: true }); S.burst(t.cx, t.my - 4, 18, { a: -90, fan: 170, v: [40, 130], gy: 220, size: [1.5, 3], ramp: HEAL }); S.show(ring, [t.cx, t.my], 300, { r: 26, ramp: RAMP.holy, w: 3 });
    S.show((g) => wings(g, t.cx, t.my - 2, F.k, { span: 32, ramp: RAMP.holy, alpha: F.a, gap: 2 }), [0, 0], 520, { under: true }); S.to(F, { k: 1 }, 200, ease.back); S.to(t, { alt: 6 }, 130, ease.out).then(() => S.to(t, { alt: 0 }, 190, ease.both)); all(c); await S.wait(260); feathers(S, t.cx, t.my - 8, 4, { ramp: ['#ffffff', '#e8ffd8', '#a8d888', '#4c7848'] }); S.to(F, { a: 0 }, 180); await S.wait(110); u.bare = false;
  },
  /* ---- アーチャー ---- */
  /** 天を仰いで弓を引き、前衛の頭上を越える弧を描いて矢を放つ。1本ごとに弧の高さと落ちる向きが変わり、最後の1本は渦をまとう */
  async coverfire(c) {
    const { S, u } = c, n = c.count; S.to(u, { ax: -6 }, 90); u.turn = 0; await pull(c, 200, { ramp: GOLD, a: 214, len: 24, rate: 1.25 }); glint(S, u, 12, { r: 12, ramp: GOLD, name: null });
    await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 95); const t = c.target(i), last = i === n - 1, P = [t.cx + 3 + (i % 2 ? 5 : -1), t.my - 2 + (i % 3) * 3], f = fire(c, { ramp: GOLD, kick: 4, rate: 1 + i * .1, r: last ? 17 : 12 }), path = bend(f, P, 40 + (i % 2) * 18), [q0, q1] = [path(.96), P], a = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]) * 57.3;
      await wing(S, path, 260, { ramp: GOLD, len: last ? 28 : 23, w: last ? 4 : 3, tail: last ? 44 : 28, head: last ? 1.1 : .9, e: (k) => k * (.72 + .28 * k), more: last ? (g, x, y, b, q, s, back) => { if (q > .45) gyre(g, x, y, { a: b, len: 34, r: 4 + q * 7, ramp: GOLD, front: !back, alpha: clamp((q - .45) * 4) }, s); } : null });
      thud(S, t, P, a, { ramp: GOLD, k: last ? 1.15 : .8 }); lodge(S, t, P[0] - t.cx, P[1] - t.my, a, 320, { ramp: GOLD, len: 18 }); if (last) { S.shake(1.8); S.show(shockwave, [P[0], P[1]], 260, { r: 22, flat: .5, h: 0, ramp: GOLD, w: 3 }); } c.hit(i, { heavy: last ? .6 : .2 }); })); await S.wait(110);
  },
  /** 踏み出した敵の急所へ照準が食い付き、渦を巻く矢が一直線に駆け抜ける。敵は大きくのけぞる */
  async intercept(c) {
    const { S, u } = c, t = c.target(), P = [t.cx + 3, t.my - 2], L = { k: 0 }; snd('lock', u, { rate: 1.6, v: .7 }); S.show((g, x, y, k, o, s) => reticle(g, P[0], P[1], clamp(s / 60), { r: 17, lock: L.k, ramp: SKY, alpha: Math.min(1, (1 - k) * 6) }, s), [0, 0], 380); S.to(L, { k: 1 }, 130, ease.out); u.pose = 'kneel'; S.to(u, { ax: -8 }, 70); await S.wait(50); await pull(c, 120, { ramp: SKY, len: 25, w: 4, rate: 1.6, gather: 3 });
    const f = fire(c, { ramp: SKY, kick: 8, rate: 1.15, r: 21, w: 4 }); snd('gale', u, { rate: 1.9, v: .5 }); await wing(S, bend(f, P), 90, { ramp: SKY, len: 30, w: 5, tail: 60, head: 1.3, more: (g, x, y, a, q, s, back) => gyre(g, x, y, { a, len: 48, r: 12, ramp: SKY, front: !back }, s) });
    snd('pierce', t, { rate: 1.4, v: .7 }); S.stop(80); S.shake(2.2); thud(S, t, P, 180, { ramp: SKY, k: 1.4 }); S.show(shockwave, [P[0] - 5, P[1]], 300, { r: 26, flat: 1.7, h: 0, ramp: SKY, w: 4 }); lodge(S, t, 3, -2, 180, 300, { ramp: SKY }); S.to(t, { ax: -11, lean: -.1 }, 70, ease.out).then(() => S.to(t, { ax: 0, lean: 0 }, 190, ease.both)); all(c, { heavy: .7 }); await S.wait(190);
  },
  /* ---- サモナー ---- */
  /** 召喚獣の幻が仲間へ向かって駆け、体を通り抜けて紋章に変わる。紋章は砕けて武器へ吸い込まれ、刃に光が宿る */
  async possess(c) {
    const { S, u, act } = c, t = act.target ? S.unit(act.target) : c.target() || u, z = S.Z[act.spirit], R = RAMP[act.elem] || RAMP.light, on = z && !z.hide, id = z?.src.id.replace('spirit.', ''), tint = z ? SPIRITS[z.src.id].tint : R[2], W = () => S.hand(t, 10); u.pose = 'summon'; snd('summon', u, { rate: 1.5, v: .6 }); S.show(sigil, u, 460, { foot: true, under: true, r: 16, ramp: R });
    const a = on ? [z.cx, z.fy] : [u.cx - 14, u.fy], b = [t.cx + 1, t.fy + 1], p = { q: 0 }, P = way([a, [mix(a[0], b[0], .5), Math.min(a[1], b[1]) - 30], b]); if (on) { z.flashTone = tint; z.flash = 1; S.to(z, { flash: 0 }, 420); } S.show(ring, [a[0], a[1] - 14], 300, { r: 26, ramp: R, w: 4 }); await S.wait(110); snd('leap', t, { rate: .9 });
    const left = b[0] < a[0]; if (id) S.show((g, x, y, k, o, s) => { for (let j = 4; j >= 0; j--) { const [X, Y] = P(clamp(p.q - j * .07) * 2); phantom(g, id, X, Y, { z: .62, tone: j ? R[2] : R[0], aura: j ? null : tint, alpha: (j ? .3 - j * .05 : .92) * Math.min(1, (1 - k) * 7), left }, s); } }, [0, 0], 290); S.during(260, () => { const [X, Y] = P(p.q * 2); for (let i = 0; i < 2; i++) S.grain({ x: X + rnd(-12, 12), y: Y - rnd(4, 26), vx: rnd(-20, 20), size: rnd(1.5, 3.5), end: .5, ms: 340, ramp: R }); }); await S.to(p, { q: 1 }, 270, ease.both);
    S.stop(40); S.light(R[1], .24, 140); snd('raise', t, { rate: 1.1 }); const kind = Object.keys(kindOf).find((k) => kindOf[k].includes(act.elem)) || 'wolf', C = { a: 1 }; S.show((g, x, y, k) => crest(g, t.cx, t.my - 7, clamp(k * 3), { r: 25, ramp: R, kind, alpha: C.a }), [0, 0], 430, { under: true }); S.show(sunburst, [t.cx, t.my], 380, { r: 34, ramp: R, alpha: .4 }); t.pose = 'win'; t.flashTone = R[1]; t.flash = .9; S.to(t, { flash: 0 }, 360); all(c); await S.wait(150);
    S.to(C, { a: 0 }, 200); converge(S, W, 200, { ramp: R, r: [16, 40], n: 3 }); await S.wait(190); snd('gleam', t, { rate: 1.2 }); S.show((g, x, y, k) => { star(g, ...W(), k, { r: 17, points: 4, ramp: R }); }, t, 260); S.show((g, x, y, k) => { const [X, Y] = W(); glow(g, X, Y, 15 * (1 - k), tint, .9); }, t, 420); await S.wait(110); t.pose = null;
  },
  /* ---- 双剣士 ---- */
  /** 足元に現れた太鼓を、舞いながら3度踏み鳴らす。拍子は絹の帯となって仲間へ届き、闘気の星に変わる */
  async tempo(c) {
    const { S, u } = c, t = c.target() || u, D = { k: 0, beat: 0, n: 0, a: 1 }; snd('leap', u, { rate: 1.4, v: .6 }); for (const under of [true]) S.show((g) => { const o = g.globalAlpha; g.globalAlpha = o * D.a; taiko(g, u.cx, u.fy + 5, D.k, { r: 17, beat: D.beat, n: D.n }); g.globalAlpha = o; }, [0, 0], 9000, { id: 'drum', under }); S.to(D, { k: 1 }, 110, ease.back); S.to(u, { alt: 20 }, 110, ease.out); u.pose = 'leap'; await S.wait(110);
    for (let i = 0; i < 3; i++) { u.pose = ['strike', 'cross', 'win'][i]; u.wa = [-96, 30, 0][i]; u.wa2 = [-84, 150, 0][i]; await S.to(u, { alt: 0 }, 50, ease.in); D.n = i + 1; D.beat = 1; S.to(D, { beat: 0 }, 130); snd('smash', u, { rate: 1.5 + i * .25, v: .45 }); snd('clang', u, { rate: 1.5 + i * .3, v: .4 }); S.show(ring, [u.cx, u.fy + 1], 320, { r: 22 + i * 13, flat: .34, under: true, w: 4, ramp: PINK }); S.burst(u.cx, u.fy, 6, { kind: 'leaf', a: -90, fan: 150, v: [40, 100], gy: 90, size: [3, 5], end: 2, ms: [360, 620], ramp: PINK }); S.shake(.8 + i * .4); if (i < 2) { S.to(u, { alt: 13 }, 60, ease.out); whirling(S, u, 80, { side: 1 }); await S.wait(66); } }
    if (t !== u) { streamer(S, [[u.cx, u.my], [mix(u.cx, t.cx, .35), u.my - 22], [mix(u.cx, t.cx, .7), t.my + 6], [t.cx, t.my - 4]], 130, { ramp: PINK, w: 5, hold: 160 }); await S.wait(130); } snd('rouse', t, { rate: 1.6, v: .6 }); S.show(star, [t.cx, t.top - 7], 340, { r: 15, points: 5, ramp: GOLD }); S.show(coil, [t.cx, t.fy], 380, { r: 14, h: 44, n: 1.6, w: 4, ramp: GOLD }); S.show(ring, t, 340, { r: 24, flat: .34, foot: true, under: true, ramp: GOLD }); all(c); S.to(D, { a: 0 }, 150); await S.wait(170); drop(S, 'drum'); u.pose = null;
  },
  /* ---- リーパー ---- */
  /** 姿を闇に溶かし、二筋の残光だけが敵の背後へ走る。闇に切れ長の目が開いて敵を射すくめ、大鎌の円弧とともに駆け抜ける。背を向けて目を閉じた瞬間に、斬撃が届く */
  async deathgaze(c) {
    const { S, u } = c, t = c.target(), n = Math.max(1, c.count), id = `gaze${u.i}`, r = clamp(12 + t.w * .13, 18, 28), X = Math.max(r * 2.4, t.cx), Y = Math.max(S.top + r * 1.2, t.top - r * .34), [x, y] = [t.cx, t.my], A = [u.cx - 3, u.my - 6], R = 32 + t.w * .32, V = { open: 0, pin: 1 }, K = { a: 0, b: 0 }, G = { a: 196, len: 0, al: 1 };
    /** 大鎌を握る位置。向きに合わせて左右を反転し、体に重ならないよう、柄の後ろ寄りを持つ */
    const grip = () => { const [a, b] = S.hand(u); return [u.cx + (a - u.cx) * u.flip + Math.cos(G.a * RAD) * 9, b + Math.sin(G.a * RAD) * 9]; };
    // 瞳に火がともり、体が闇に溶ける
    S.to(S, { dim: .86 }, 120); snd('stare', u, { rate: 1.25, v: .8 }); u.pose = 'cast'; u.bare = true; u.flashTone = '#0c0412'; S.to(u, { flash: 1 }, 70); S.show((g, i, j, k) => gaze(g, [[A[0] - 2, A[1]], [A[0] + 2, A[1]]], .8 * Math.sin(Math.PI * Math.min(1, k * 1.2)), GLARE[2]), u, 120); await S.wait(90);
    S.burst(u.cx, u.my, 12, { kind: 'puff', v: [14, 60], size: [2, 5], drag: 2, ramp: DARK }); u.hide = true; snd('dash', u, { rate: 1.5 });
    // 残光が弧を描いて敵の背後へ回り、そのまま巨大な目となって開く
    const W = way([A, [mix(A[0], x, .42), Math.max(S.top + 10, Math.min(A[1], y) - 30)], [x + t.w * .5 + 12, t.fy - 4], [x - t.w * .42, y + 2], [X, Y]]); S.show((g) => twinlight(g, (q) => W(q * 4), K.a, K.b, { w1: r * 1.3, w: 2.4 }), [0, 0], 270); S.to(K, { b: 1 }, 160, ease.both); S.wait(80).then(() => S.to(K, { a: 1 }, 170, ease.both)); await S.wait(145);
    S.show((g, i, j, k, o, s) => glower(g, X, Y + Math.sin(s / 170), V.open, { r, pin: V.pin }, s), [0, 0], 9000, { id, under: true }); snd('gleam', t, { rate: .7 }); snd('hush', t, { rate: 1.3, v: .7 }); t.shake = .8; await S.to(V, { open: 1 }, 100, ease.back); S.to(V, { pin: .5 }, 120); await S.wait(70);
    // 敵の背後から現れ、円弧を描いて正面へ駆け抜ける
    Object.assign(u, { ax: Math.max(12, x - t.w * .3 - 14) - (u.x + u.dx + u.w / 2), ay: t.fy - 4 - u.y, alt: 7, hide: false, flash: 1, flip: 1, pose: 'reap', lean: -.1 }); S.show((g) => { if (G.len > 6) grim(g, ...grip(), G.a, { len: G.len, alpha: G.al, flip: -1 }); }, [0, 0], 9000, { id }); S.to(G, { len: 44, a: 214 }, 60, ease.out); S.show(fang, [x, y + 4], 400, { r: R, from: 330, to: 180, flat: .36, turn: -10, w: .5, ramp: GLARE, under: true }); await S.wait(56);
    snd('reave', t, { rate: 1.1 }); u.pose = 'slash2'; u.trail = true; whirling(S, u, 90, { side: -1 }); S.to(G, { a: -32 }, 110, ease.out); S.show(fang, [x, y + 4], 440, { r: R + 4, from: 196, to: -24, flat: .36, turn: -10, w: .62, ramp: GLARE }); S.to(u, { flash: 0, alt: 0, lean: .16 }, 90); await go(S, u, x + t.w * .3 + 26, t.fy + 4, 90, ease.out); u.trail = false; u.flip = -1; u.pose = 'ready'; S.dust(u.cx, u.fy, 6);
    // 残心。一拍置いて目が閉じ、傷が開く
    S.to(u, { lean: 0, ax: u.ax + 5 }, 100, ease.out); S.show((g, i, j, k) => { const L = (50 + t.w * .5) * ease.out(clamp(k * 4)), a = 170 * RAD; hair(g, x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L, 1, GLARE[0]); }, [0, 0], 140); await S.wait(94); S.to(V, { open: 0 }, 44, ease.in); await S.wait(44);
    t.shake = 0; const hero = (g) => { g.save(); g.translate(u.cx, u.fy); g.scale(-1, 1); drawChar(g, u.src, u.pose, 0, 0, { tone: GLARE[1], bare: true }); g.restore(); }; still(S, u, x, y, { tone: '#0a0208', color: '#56082f', hero: null, draw: (g) => { hero(g); grim(g, ...grip(), G.a, { len: G.len, flip: -1, ramp: Array(5).fill(GLARE[1]), lit: 0 }); rip(g, x, y, .3, { a: 170, len: 210 + t.w, w: 7, ramp: GLARE }); } });
    S.stop(70); S.shake(2.8); snd('slash', t, { rate: 1.15, v: .8 }); line(S, x, y, 170, 340, { len: 110 + t.w, w: 7, ramp: GLARE, split: 4 }); S.show(shards, [x, y], 440, { r: R + 6, n: 12, ramp: GLARE }); S.burst(x, y, 12, { kind: 'puff', v: [24, 100], size: [2, 5], drag: 2, ramp: DARK }); sparks(S, x, y, 0, { n: 12, ramp: GLARE, v: [90, 240], fan: 60, len: 9 }); for (let i = 0; i < n; i++) c.hit(i, { heavy: i ? 0 : .9 });
    lift(S); await S.wait(90); S.to(G, { al: 0 }, 110); S.burst(...grip(), 8, { kind: 'puff', v: [10, 44], size: [2, 4], drag: 2, ramp: DARK }); await S.wait(90); drop(S, id);
  },
  /** 大鎌を回して、倒れた敵の魂を刃に巻き取る。振り抜くと魂は二手に分かれ、仲間の胸で灯となる */
  async reapgift(c) {
    const { S, u } = c, seen = [...new Set(c.beats.map((_, i) => c.target(i) || u))], M = () => S.hand(u, 24), N = 5, p = { q: 0 }; snd('spin', u, { rate: .9, v: .6 }); u.pose = 'reap'; S.to(S, { dim: .35 }, 140); aura(S, u, 260, SOUL, 9);
    const w0 = u.wa ?? 0; u.wa = w0; S.during(330, (k) => { u.wa = -30 + k * 400; }); S.show((g, x, y, k, o, s) => { const [X, Y] = M(); for (let i = 0; i < N; i++) { const q = ease.both(clamp(k * 1.5 - i * .1)), a = s / 90 + i * TAU / N, r = 10 * q; wisp(g, mix(112 + (i - 2) * 9, X + Math.cos(a) * r, q), mix(84 + (i % 2) * 10, Y + Math.sin(a) * r * .8, q) - Math.sin(q * Math.PI) * (16 + i * 5), k, { size: .85 + (i % 2) * .25, ramp: SOUL, tail: [q < 1 ? -1.2 : -.3, .3] }, s); } }, [0, 0], 350); await S.wait(340);
    u.pose = 'win'; u.wa = 20; S.to(u, { wa: -120, lean: .1 }, 130, ease.out); snd('reave', u, { rate: 1.3, v: .6 }); const [X, Y] = M(); S.show(ring, [X, Y], 260, { r: 22, ramp: SOUL, w: 3 }); S.to(p, { q: 1 }, 260, ease.both); S.show((g, x, y, k, o, s) => { seen.forEach((t, j) => { const P = bend([X, Y], [t.cx, t.my], 22 + j * 8, t === u ? -26 : 0); silk(g, P, { a: clamp(p.q * 1.4 - .6), b: p.q, w: 6, ramp: SPECTER, twist: 1.4 }, s); wisp(g, ...P(p.q), k, { size: 1.5, ramp: SOUL, tail: [.6, .2] }, s); }); }, [0, 0], 270); await S.wait(260);
    snd('soothe', u, { rate: 1.3, v: .7 }); for (const t of seen) { S.show(sunburst, [t.cx, t.my], 360, { r: 26, ramp: SOUL, alpha: .5 }); S.show(ring, t, 360, { r: 22, flat: .34, foot: true, under: true, ramp: SOUL, w: 4 }); S.show(coil, [t.cx, t.fy], 420, { r: 13, h: 42, n: 1.7, w: 4, ramp: SPECTER }); t.flashTone = '#c8f4ff'; t.flash = .7; S.to(t, { flash: 0 }, 300); } all(c); lift(S); await S.wait(190);
  },
  /** 自らの腕を裂き、流れ出た血を骨の杯に満たす。傾けた杯から、血が赤い絹となって仲間へ注がれる */
  async bloodtithe(c) {
    const { S, u } = c, t = c.target() || u, V = { k: 0, fill: 0, tilt: 0, a: 1, y: 0 }, A = [u.cx - 17, u.my - 17], w = [u.cx - 7, u.my - 2], d = t.cx < A[0] ? -1 : 1; u.pose = 'cast'; snd('gash', u, { rate: 1.4, v: .5 }); u.flashTone = '#ff5a4a'; u.flash = .8; S.to(u, { flash: 0 }, 240); line(S, ...w, 62, 220, { len: 24, w: 3, ramp: CRIMSON }); S.burst(...w, 8, { v: [30, 100], gy: 220, ramp: CRIMSON });
    S.show((g, x, y, k, o, s) => chalice(g, A[0], A[1] + V.y, V.k, { r: 12, fill: V.fill, tilt: V.tilt, alpha: V.a }, s), [0, 0], 9000, { id: 'cup' }); S.to(V, { k: 1 }, 120, ease.out); await S.wait(70); snd('drip', u, { rate: .7 }); const up = bend(w, [A[0], A[1] - 5], 14, 5); S.show((g, x, y, k, o, s) => silk(g, up, { a: ease.in(clamp(k * 1.5 - .5)), b: ease.out(clamp(k * 2.4)), w: 3.6, ramp: CRIMSON, twist: 1.2 }, s), [0, 0], 270); S.to(V, { fill: 1 }, 230); await S.wait(230);
    snd('gleam', u, { rate: .8, v: .6 }); S.show(star, [A[0], A[1] - 5], 200, { r: 14, points: 4, ramp: CRIMSON }); u.pose = 'win'; S.to(V, { tilt: d * 62, y: -5 }, 110, ease.both); await S.wait(70); S.to(V, { fill: 0 }, 220); const P = bend([A[0] + d * 8, A[1] - 8], [t.cx, t.my - 2], 10); S.show((g, x, y, k, o, s) => silk(g, P, { a: ease.in(clamp(k * 1.7 - .7)), b: ease.out(clamp(k * 2)), w: 7, ramp: CRIMSON, twist: 1.8 }, s), [0, 0], 360); await S.wait(170);
    snd('rouse', t, { rate: 1.2, v: .7 }); S.show(pond, [t.cx, t.fy + 1], 480, { r: 24, ramp: CRIMSON, alpha: .8, beat: 1, under: true }); S.show(coil, [t.cx, t.fy], 420, { r: 14, h: 44, n: 1.7, w: 5, ramp: CRIMSON }); t.flashTone = '#ff8a78'; t.flash = .7; S.to(t, { flash: 0 }, 320); all(c); S.to(V, { a: 0 }, 180); await S.wait(200); drop(S, 'cup');
  },
  /** 敵の背後に死の時計が浮かび、針の大鎌が刻限へ向けて巡る。鐘が鳴ると針は文字盤を離れ、巨大な刃となって振り下ろされる */
  async deathmark(c) {
    const { S, u } = c, t = c.target(), r = clamp(27 + t.tall * .3, 32, 54), X = Math.max(r * .7, t.cx), Y = Math.max(S.top + r * 1.02, t.my - r * .22), Z = { k: 0, a: 150, lit: 5, al: 1, hand: 1 }, G = { a: -90, len: r, x: X, y: Y, al: 0 }; S.to(S, { dim: .78 }, 180); u.pose = 'summon'; snd('toll', u, { rate: .85 }); aura(S, u, 420, RAMP.nether, 9);
    S.show((g, x, y, k, o, s) => dial(g, X, Y, Z.k, { r, a: Z.a, lit: Z.lit, alpha: Z.al, hand: Z.hand > .5 }, s), [0, 0], 9000, { id: 'fate', under: true }); S.show((g) => { if (G.al > 0) grim(g, G.x, G.y, G.a, { len: G.len, alpha: G.al }); }, [0, 0], 9000, { id: 'blade' }); await S.to(Z, { k: 1 }, 170, ease.out); t.shake = .7;
    for (let i = 0; i < 3; i++) { Z.lit = [7, 9, 12][i]; snd('lock', t, { rate: 1 + i * .22, v: .6 }); await S.to(Z, { a: 150 + (i + 1) * 40 }, 75, ease.back); await S.wait(22); } snd('toll', t, { rate: 1.05 }); S.show(ring, [X, Y], 420, { r: r * 1.5, w: 5, ramp: RAMP.nether }); S.light('#e0a0ff', .24, 140); await S.wait(80);
    Z.hand = 0; G.al = 1; u.pose = 'reap'; u.wa = 60; S.to(G, { len: r * 1.75, x: t.cx + 20, y: t.my + 14, a: -62 }, 170, ease.out); await S.wait(190); u.pose = 'strike'; u.wa = -90; snd('reave', t, { rate: .75 }); S.to(G, { a: -236 }, 130, ease.in); await S.wait(85);
    t.shake = 0; still(S, u, t.cx, t.my, { tone: '#1a0630', color: '#8c3cc8', draw: (g) => { dial(g, X, Y, 1, { r, lit: 12, hand: false }); rip(g, t.cx, t.my, .3, { a: 142, len: 230, w: 8, ramp: GRUDGE }); } }); S.stop(90); lift(S); S.light('#e0a0ff', .4, 150); S.shake(5); line(S, t.cx, t.my, 142, 420, { len: 130 + t.w, w: 11, ramp: GRUDGE }); S.show(shards, [X, Y], 600, { r: r * 1.6, n: 20, ramp: RAMP.nether }); drop(S, 'fate'); S.burst(t.cx, t.my, 20, { kind: 'puff', v: [30, 140], size: [2, 5], drag: 2, ramp: DARK }); sparks(S, t.cx, t.my, 142, { n: 16, ramp: RAMP.nether, v: [100, 280], fan: 50, len: 10 }); all(c, { heavy: 2 }); await S.wait(70); S.to(G, { al: 0 }, 190); await S.wait(230); drop(S, 'blade');
  },
};

/** 値を蓄えた瞬間の印。u は、値が増えた者。e.val はたまった数（3まで） */
export const SIGNS = {
  /** 解析の光が体を上から下まで読み取り、たまった数だけ照準の輪が締まる */
  analyze(S, u, e) {
    const n = e.val, full = n >= (e.max || 3), R = full ? GOLD : SKY, r = clamp(13 + u.w * .16, 15, 26), id = `lens${u.cx}`; snd('beam', u, { rate: 1.7, v: .35 }); snd('lock', u, { rate: 1.1 + n * .2, v: .5 }); drop(S, id);
    S.show((g, x, y, k, o, s) => { const q = ease.both(clamp(s / 260)), Y = mix(u.top - 3, u.fy, q), W = u.w * .5 + 8, o0 = g.globalAlpha; if (q < 1) { glow(g, u.cx, Y, W, SKY[2], .35); g.fillStyle = SKY[1]; g.globalAlpha = o0 * .85; g.fillRect(u.cx - W, Y - .5, W * 2, 1); g.globalAlpha = o0 * .16; g.fillRect(u.cx - W, u.top - 3, W * 2, Y - u.top + 3); g.globalAlpha = o0; } reticle(g, u.cx, u.my, clamp(s / 120), { r: r + (3 - n) * 3, lock: ease.back(clamp((s - 60) / 200)), ramp: R, alpha: Math.min(1, (1 - k) * 5) }, s); for (let i = 0; i < 3; i++) { const a = (-90 + (i - 1) * 32) / 57.3, d = r * 1.75, X = u.cx + Math.cos(a) * d, V = u.my + Math.sin(a) * d, f = Math.min(1, k * 8, (1 - k) * 5); if (i < n) star(g, X, V, .35, { r: 5 * f, points: 4, ramp: R }); else disc(g, X, V, 1.2 * f, SKY[3]); } }, [0, 0], full ? 640 : 520, { id }); if (full) S.show(ring, [u.cx, u.my], 360, { r: r * 1.8, w: 4, ramp: GOLD, delay: 240 });
  },
  /** 死の時計が一瞬浮かび、針の大鎌が、たまった数だけ刻限へ近づく */
  deathmark(S, u, e) {
    const n = e.val, r = clamp(15 + u.w * .16, 18, 28), id = `hour${u.cx}`, Y = Math.max(S.top + r + 2, u.my - 5), a1 = 150 + n * 40; snd('hex', u, { rate: 1.3, v: .5 }); snd('toll', u, { rate: 1.3 + n * .1, v: .4 }); drop(S, id);
    S.show((g, x, y, k, o, s) => dial(g, u.cx, Y, clamp(s / 130), { r, a: mix(a1 - 40, a1, ease.back(clamp((s - 130) / 170))), lit: s > 260 ? [5, 7, 9, 12][Math.min(3, n)] : [5, 5, 7, 9][Math.min(3, n)], alpha: Math.min(1, (1 - k) * 4) * .92 }, s), [0, 0], 640, { id }); S.burst(u.cx, Y, 8, { kind: 'puff', v: [12, 46], size: [2, 3.5], ramp: RAMP.nether }); if (n >= 3) S.show(ring, [u.cx, Y], 340, { r: r * 1.5, w: 4, ramp: RAMP.nether, delay: 260 });
  },
};
