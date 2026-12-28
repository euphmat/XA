// 敵の技の動き（地下2階以降）。enemies.js の ENEMY_ACTS と同じ名称で登録する。命中音は moves.js の HIT
import { RAMP, ease, TAU, clamp, dot, disc, line, glow, arc, cut, star, ring, rays, fangs, circle, orb, flame, spikes, bolt, cloud, pillar, barrier, beam, whirl, gust, crackle, drawPic } from './effects.js';
import { snd, rnd, reach, go, jump, lift, toss } from './motion.js';

/** 口や胸など、技の起点の位置。敵の絵の左上からの座標 */
const SPOT = { frog: [27, 15], jelly: [15, 18], pitcher: [16, 9], wisp: [15, 17], owl: [15, 13], sentinel: [27, 6], knight: [28, 14], lizard: [28, 17], serpent: [24, 12], croc: [58, 36], bear: [46, 20], golem: [32, 31], lion: [54, 26], dragon: [88, 36] };
const HEART = [55, 61], HORN = { lion: [48, 6], dragon: [80, 8] };
const from = (u, p = SPOT[u.src.id] || [u.w / 2, u.w / 2]) => [u.cx - u.w / 2 + p[0], u.fy - u.alt - u.w + p[1]];
const each = async (c, gap, fn) => { for (let i = 0; i < c.count; i++) { fn(c.target(i), i); await c.S.wait(gap); } };
const shut = (c) => { for (let i = 0; i < c.count; i++) c.hit(i); };
/** 周囲の光を (x, y) へ吸い寄せる。at は位置を返す関数 */
const absorb = (S, at, ms, ramp, r = 34, n = 2) => S.during(ms, () => { const [x, y] = at(); for (let i = 0; i < n; i++) { const a = rnd(0, TAU), d = rnd(r * .6, r); S.grain({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 3.4, vy: -Math.sin(a) * d * 3.4, ms: 270, size: rnd(1.5, 2.5), ramp }); } });
/** 起点から相手へ、粒を吹き付ける */
const spray = (S, [x, y], t, n, o) => { for (let i = 0; i < n; i++) { const ms = rnd(260, 420), k = 1000 / ms; S.grain({ x, y, vx: (t.cx + rnd(-8, 8) - x) * k, vy: (t.my + rnd(-9, 9) - y) * k, size: rnd(2, 4), ms, ...o }); } };
const roarOut = (S, u, [x, y], ramp, n = 3) => { for (let i = 0; i < n; i++) S.show(ring, [x, y], 620, { r: 60 + i * 34, w: 4, ramp, delay: i * 130 }); S.shake(4); for (const a of S.A) if (a.hp > 0) S.wait(180).then(() => S.dust(a.cx + 4, a.fy, 4)); };

/* ---- 専用の絵 ---- */
/** 波打つ帯。舌、触手、蔓、根に使用する。(x, y) から o.to まで伸び、終わり際に戻る */
function tendril(g, x, y, t, { to, w = 3, ramp, bend = 8, tip = 1.4, seed = 0 }, s) {
  const k = Math.min(ease.out3(clamp(t * 2.8)), 1 - ease.in(clamp(t * 2.2 - 1.2))); if (k < .03) return; const [X, Y] = typeof to === 'function' ? to() : to, n = Math.ceil(Math.hypot(X - x, Y - y) / 1.6);
  for (const [more, c] of [[1.75, 3], [0, 2], [-1.4, 1]]) for (let i = 0; i <= n * k; i++) { const p = i / n, q = Math.sin(p * Math.PI) * bend, v = w * (1 - p * .45) * (p > k - .07 ? tip : 1) + more; if (v > .4) dot(g, x + (X - x) * p + Math.sin(p * 9 + s / 60 + seed) * q * .25, y + (Y - y) * p - q + Math.sin(p * 7 + s / 48 + seed) * q * .35, v, ramp[c]); }
}
/** 前へ突き出す一閃。左から右へ伸びる */
function jab(g, x, y, t, { len = 46, w = 4, ramp = RAMP.cut }) { const k = clamp(t * 1.4 - .4), h = ease.out3(clamp(t * 3)); for (const [q, c] of [[1.7, 3], [1.1, 2], [.45, 0]]) for (let i = 0; i < len; i++) { const p = i / len; if (p > h || p < k) continue; const v = w * q * Math.sin(Math.PI * (p * .8 + .16)) * (1 - k); g.fillStyle = ramp[c]; g.fillRect(x - len * .6 + i, y - v / 2, 1, v); } }
/** 並んだ爪痕 */
const claws = (S, x, y, a, len, w, ramp, gap = 7) => { for (let i = -1; i <= 1; i++) { const q = (a + 90) * Math.PI / 180; S.show(cut, [x + Math.cos(q) * gap * i, y + Math.sin(q) * gap * i], 260, { a, len: len * (i ? .8 : 1), w, ramp, delay: (i + 1) * 16 - 30 }); } };
/** 落下する塊。琥珀、岩 */
function lump(g, x, y, t, { ramp, r = 9 }, s) { glow(g, x, y, r * 2.6, ramp[2], .7); g.save(); g.translate(x, y); g.rotate(s / 170); for (const [q, c] of [[1.16, '#1a1218'], [1, ramp[3]], [.8, ramp[2]], [.5, ramp[1]]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i / 6 * TAU) * r * q * (i % 2 ? .82 : 1), Math.sin(i / 6 * TAU) * r * q * (i % 3 ? 1 : .8)); g.fill(); } g.fillStyle = ramp[0]; g.fillRect(-r * .4, -r * .5, r * .35, r * .35); g.restore(); }
/** 胸の前で育つ月。欠けた部分を暗く残す */
function moon(g, x, y, t, { r = 9, ramp = RAMP.moon }, s) { const R = r * ease.back(clamp(t * 1.6)) * (t > .9 ? (1 - t) * 10 : 1) + Math.sin(s / 90) * .4; if (R < 1) return; glow(g, x, y, R * 2.7, ramp[2], .7); disc(g, x, y, R + 1.2, ramp[3]); disc(g, x, y, R, ramp[1]); disc(g, x + R * .28, y - R * .18, R * .72, ramp[0]); for (const [a, b, q] of [[-.35, .3, .2], [.2, .45, .14], [-.5, -.2, .13]]) disc(g, x + a * R, y + b * R, R * q, ramp[2]); }

export const FOE_MOVES = {
  /* ---- 段階の変化 ---- */
  async awaken(c) {
    const { S, u } = c, big = u.w > 64, ramp = big ? RAMP.amber : RAMP.blood, at = big ? () => from(u, HEART) : () => [u.cx, u.my]; S.to(u, { gone: 0 }, 120); S.to(S, { dim: big ? .6 : .4 }, 260); u.shake = 1.2; snd('gather', u, { rate: big ? .6 : .8 }); absorb(S, at, 560, ramp, big ? 70 : 46, big ? 4 : 2); await S.wait(620);
    snd('roar', u, { rate: big ? .62 : .85, v: 1.2 }); u.flashTone = ramp[1]; u.flash = 1; S.to(u, { flash: 0 }, 700); S.light(ramp[1], big ? .5 : .3, 420); S.to(u, { lean: .08, sx: 1.05, sy: 1.04 }, 110); S.show(rays, at(), 620, { r: big ? 96 : 60, ramp }); roarOut(S, u, at(), ramp, big ? 4 : 2); S.show(pillar, u, 900, { foot: true, w: u.w * .42, ramp }); S.burst(...at(), big ? 44 : 24, { v: [60, 210], drag: 1.4, ms: [420, 900], ramp, kind: 'streak', len: 9 });
    shut(c); await S.wait(big ? 900 : 620); u.shake = 0; S.to(u, { lean: 0, sx: 1, sy: 1 }, 200); await lift(S);
  },

  /* ---- 地下2階 ---- */
  /** 長い舌を伸ばして打つ */
  async tongue(c) {
    const { S, u } = c, t = c.target(); snd('croak', u); await S.to(u, { sy: .84, sx: 1.12 }, 170); S.to(u, { sy: 1.06, sx: .97, ax: 9, lean: .1 }, 80); const a = from(u); a[0] += 9; snd('leap', u, { rate: 1.7, v: .7 }); S.show(tendril, a, 430, { to: [t.cx - 2, t.my - 2], w: 3.4, ramp: RAMP.pink, bend: 9, tip: 2.1 }); await S.wait(150);
    S.show(star, [t.cx - 2, t.my - 2], 240, { r: 13, ramp: RAMP.pink }); S.burst(t.cx - 2, t.my, 8, { v: [40, 110], gy: 200, ramp: RAMP.water }); c.hit(0); await S.wait(230); S.to(u, { sy: 1, sx: 1, lean: 0 }, 120); await S.wait(90);
  },
  /** 頬を膨らませ、泥の塊を吐く */
  async mudspit(c) {
    const { S, u } = c, t = c.target(); snd('croak', u, { rate: .75 }); S.to(u, { sx: 1.2, sy: 1.06 }, 260); await S.wait(290); S.to(u, { sx: .93, sy: .95, lean: .14 }, 70); snd('shot', u, { rate: .8 }); const a = from(u);
    await toss(S, a, [t.cx, t.my], 330, 26, (g, x, y, k, s) => { disc(g, x, y, 5.5 + Math.sin(s / 40) * .6, RAMP.mud[3]); disc(g, x, y, 4.4, RAMP.mud[2]); disc(g, x - 1, y - 1.4, 2.6, RAMP.mud[1]); if (Math.random() < .7) S.grain({ x, y, vy: rnd(10, 40), gy: 160, size: rnd(1.5, 3), ms: 320, ramp: RAMP.mud }); });
    S.burst(t.cx, t.my, 20, { v: [40, 140], gy: 260, size: [2, 4.5], ms: [320, 640], ramp: RAMP.mud }); S.show(ring, [t.cx, t.fy], 380, { r: 24, flat: .3, under: true, ramp: RAMP.mud }); c.hit(0); S.to(u, { sx: 1, sy: 1, lean: 0 }, 160); await S.wait(260);
  },
  /** 発光しながら触手を伸ばし、電流を流す */
  async tentacle(c) {
    const { S, u } = c, t = c.target(); snd('levitate', u, { rate: 1.3 }); S.to(u, { alt: 14, sy: 1.08 }, 240); u.flashTone = '#fff7a8'; S.to(u, { flash: .55 }, 240); await S.wait(260); const a = from(u); snd('leap', u, { rate: 1.4, v: .7 });
    for (let i = 0; i < 3; i++) S.show(tendril, [a[0] + (i - 1) * 5, a[1]], 640, { to: [t.cx + (i - 1) * 4, t.my + (i - 1) * 6], w: 2, ramp: RAMP.sky, bend: (i - 1) * 18, seed: i * 2 }); await S.wait(210);
    snd('spark', t, { v: .7 }); S.show((g, x, y, k, o, s) => crackle(g, (a[0] + t.cx) / 2, (a[1] + t.my) / 2, Math.abs(t.cx - a[0]), 30, Math.floor(s / 45), RAMP.volt, 4), u, 300); S.show((g, x, y, k, o, s) => crackle(g, x, y, 24, 28, Math.floor(s / 40), RAMP.volt, 3), t, 330); c.hit(0); S.to(u, { flash: 0 }, 260); await S.wait(260); S.to(u, { alt: 0, sy: 1 }, 200); await S.wait(120);
  },
  /** 泡を漂わせ、群れの傷を癒やす */
  async foam(c) {
    const { S, u } = c; snd('soothe', u, { v: .75, rate: 1.1 }); S.to(u, { sy: .9, sx: 1.08 }, 200).then(() => S.to(u, { sy: 1, sx: 1 }, 260)); S.during(700, () => { for (const f of S.F) if (f.hp > 0 && !f.hide && Math.random() < .5) S.grain({ kind: 'bubble', x: f.cx + rnd(-f.w * .4, f.w * .4), y: f.fy - rnd(0, 8), vx: rnd(-6, 6), vy: rnd(-46, -20), size: rnd(1.5, 4), ms: rnd(500, 900), ramp: RAMP.water, wave: 8 }); }); await S.wait(380);
    await each(c, 110, (t, i) => { S.show(ring, t, 460, { r: 22, ramp: RAMP.heal }); S.show(pillar, t, 560, { foot: true, w: 12, ramp: RAMP.heal }); c.hit(i); }); await S.wait(300);
  },
  /** 高く舞い上がり、斜めに急降下する */
  async dive(c) {
    const { S, u } = c, t = c.target(); u.trailTone = '#a8e0e8'; snd('wings', u, { rate: 1.5 }); S.to(u, { turn: -16 }, 200); u.trail = true; await S.to(u, { alt: 58, ax: 16 }, 300); u.trail = false; await S.wait(70); S.to(u, { turn: 34 }, 70); const [x, y] = reach(u, t, -8); snd('dash', u, { rate: 1.5 }); u.trail = true; S.to(u, { alt: 9 }, 175, ease.in); await go(S, u, x, y, 175, ease.in);
    S.show(cut, [t.cx, t.my], 220, { a: 42, len: 50, w: 3.5, delay: -40 }); S.burst(t.cx, t.my, 12, { a: 40, fan: 90, v: [60, 170], kind: 'streak', len: 7 }); c.hit(0, { heavy: .3 }); S.to(u, { alt: 34, turn: -18, ax: u.ax + 16 }, 190); await S.wait(210); u.trail = false; S.to(u, { turn: 0 }, 120); await S.wait(60);
  },
  /** 円を描いて飛び回り、狙いを外す */
  async circle(c) { const { S, u } = c, p = { a: 0 }; u.trailTone = '#a8e0e8'; snd('wings', u, { rate: 1.7 }); snd('evade', u, { delay: .18 }); u.trail = true; S.show(whirl, u, 620, { r: 22, ramp: RAMP.jade }); S.during(620, (k) => { u.ax = Math.sin(k * TAU * 2) * 15; u.alt = 9 + Math.sin(k * Math.PI) * 16 - Math.cos(k * TAU * 2) * 5; }); await S.wait(420); shut(c); await S.wait(230); u.trail = false; S.to(u, { ax: 0, alt: 0 }, 160); await S.wait(170); },
  /** 大きく口を開けて突進し、噛み砕いて振り回す */
  async devour(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, 4); u.trailTone = '#6fa89a'; snd('growl', u, { rate: .6, v: 1.3 }); await S.to(u, { ax: -11, lean: -.09, sx: 1.05, sy: .94 }, 280); u.trail = true; snd('dash', u, { rate: .6 }); S.during(220, () => { S.dust(u.cx - 20, u.fy, 1); S.grain({ x: u.cx + rnd(-26, 20), y: u.fy, vx: rnd(-60, -10), vy: rnd(-70, -20), gy: 220, size: rnd(1.5, 3), ms: 420, ramp: RAMP.water }); });
    S.show(fangs, [t.cx, t.my], 400, { size: 1.9, delay: 110, ramp: RAMP.bash }); S.to(u, { sx: 1, sy: 1, lean: .1 }, 200); await go(S, u, x, y, 245, ease.in); u.trail = false; S.show(star, [t.cx, t.my], 300, { r: 25 }); S.burst(t.cx, t.my, 20, { v: [60, 180], ramp: RAMP.bash, kind: 'streak', len: 8 }); c.hit(0, { heavy: 1.5 }); for (let i = 0; i < 2; i++) { await S.to(u, { turn: -5 }, 60); await S.to(u, { turn: 5 }, 60); } S.to(u, { turn: 0, lean: 0 }, 90); await S.wait(110);
  },
  /** 体を反転させ、尾で水ごと薙ぎ払う */
  async tailsweep(c) {
    const { S, u } = c; snd('hoof', u, { rate: .6 }); await S.to(u, { ax: -8, sy: .93, lean: -.08 }, 200); snd('sweep', u, { rate: .72, v: 1.3 }); u.trailTone = '#6fa89a'; u.trail = true; S.to(u, { ax: 52, sy: 1 }, 200, ease.both); await S.to(u, { sx: .12 }, 80); u.flip = -1; await S.to(u, { sx: 1 }, 80); S.show(arc, [u.cx + 26, u.fy - 14], 420, { r: 78, from: -105, to: 78, w: 22, flat: .72, ramp: RAMP.water, delay: -60 }); snd('splash', u, { rate: .8 }); S.shake(3);
    S.during(300, (k) => { for (let i = 0; i < 2; i++) S.grain({ x: 150 + k * 110 + rnd(-14, 14), y: 78 + k * 52 + rnd(-10, 10), vx: rnd(20, 120), vy: rnd(-120, -30), gy: 300, size: rnd(1.5, 3.5), ms: rnd(320, 620), ramp: RAMP.water }); }); await each(c, 70, (t, i) => { S.show(ring, [t.cx, t.fy], 320, { r: 20, flat: .3, under: true, ramp: RAMP.water }); c.hit(i, { heavy: .6, toss: 9 }); }); u.trail = false; await S.wait(140); await S.to(u, { sx: .12 }, 70); u.flip = 1; S.to(u, { sx: 1, lean: 0 }, 80); await S.wait(90);
  },
  /** 霧を呼び、姿を薄れさせる */
  async submerge(c) { const { S, u } = c; snd('hush', u, { rate: .7 }); snd('splash', u, { rate: .6, delay: .1 }); S.to(S, { dim: .3 }, 240); S.during(900, () => { for (let i = 0; i < 2; i++) S.grain({ kind: 'puff', x: u.cx + rnd(-46, 46), y: u.fy - rnd(-4, 30), vx: rnd(-14, 14), vy: rnd(-9, 2), size: rnd(4, 9), ms: rnd(500, 900), ramp: ['#e8f8f8', '#b8dce0', '#7eb0ba', '#4a7c8c'] }); }); await S.wait(260); S.to(u, { gone: .5 }, 520, ease.line); await S.wait(330); shut(c); await S.wait(420); lift(S); },
  /** 霧の中から、足元を食い破って現れる */
  async ambush(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .45 }, 200); snd('rumble', t, { v: .8 }); S.during(420, () => { S.grain({ x: t.cx + rnd(-13, 13), y: t.fy + rnd(-2, 3), vx: rnd(-14, 14), vy: rnd(-46, -12), gy: 90, size: rnd(1.5, 3), ms: 380, ramp: RAMP.water }); }); S.to(u, { gone: .95 }, 240, ease.line); await S.wait(400);
    const [x, y] = reach(u, t, -10); go(S, u, x, y, 1); await S.wait(20); u.gone = 0; u.alt = -8; u.trailTone = '#d0f8ff'; snd('splash', t, { rate: .7, v: 1.4 }); S.show(fangs, [t.cx, t.my], 460, { size: 2.5, delay: -30, ramp: RAMP.water }); S.to(u, { alt: 14, turn: -13 }, 110); S.burst(t.cx, t.fy, 34, { a: -90, fan: 110, v: [90, 240], gy: 420, size: [2, 4.5], ms: [420, 840], ramp: RAMP.water }); await S.wait(75); S.light('#d0f8ff', .3, 220); S.show(rays, t, 360, { r: 46, ramp: RAMP.water }); c.hit(0, { heavy: 2.2, toss: 36 }); lift(S); await S.wait(210); S.to(u, { alt: 0, turn: 0 }, 150); await S.wait(170);
  },

  /* ---- 地下3階 ---- */
  /** 壺の中の溶解液を浴びせる */
  async dissolve(c) {
    const { S, u } = c, t = c.target(); snd('cork', u, { rate: .8 }); await S.to(u, { sy: 1.1, sx: .94, lean: -.12 }, 220); S.to(u, { lean: .26, sy: .95, sx: 1.04 }, 110); snd('splash', u, { rate: 1.2 }); const a = from(u); for (let n = 0; n < 6; n++) { for (let i = 0; i < 4; i++) { const ms = rnd(300, 380), k = 1000 / ms, dx = t.cx + rnd(-7, 7) - a[0], dy = t.my + rnd(-7, 7) - a[1], gy = 340; S.grain({ x: a[0], y: a[1], vx: dx * k, vy: dy * k - gy * ms / 2000, gy, size: rnd(2, 4.5), end: 2, ms, ramp: RAMP.acid }); } await S.wait(34); }
    await S.wait(130); S.show(cloud, [t.cx, t.my + 3], 640, { r: 14, ramp: RAMP.acid }); S.burst(t.cx, t.my, 14, { kind: 'bubble', v: [16, 60], gy: 90, ramp: RAMP.acid, ms: [320, 640], size: [1, 3] }); c.hit(0); S.to(u, { lean: 0, sx: 1, sy: 1 }, 220); await S.wait(260);
  },
  /** 左右の蔓を、続けて打ち付ける */
  async vine(c) {
    const { S, u } = c; for (let i = 0; i < c.count; i++) { const t = c.target(i); S.to(u, { lean: i % 2 ? .14 : -.14 }, 80); snd('swing', u, { rate: .9 + i * .15 }); await S.wait(70); S.show(tendril, [u.cx + 8, u.my - 6 + i * 6], 330, { to: [t.cx, t.my - 3 + i * 5], w: 2.8, ramp: RAMP.leaf, bend: i % 2 ? -22 : 24, tip: 1.6, seed: i }); await S.wait(115); S.show(cut, [t.cx, t.my], 210, { a: i % 2 ? 55 : 125, len: 40, w: 3, ramp: RAMP.leaf }); S.burst(t.cx, t.my, 7, { kind: 'leaf', v: [30, 90], gy: 90, size: 3.5, end: 1.5, ms: [320, 560], ramp: RAMP.leaf }); c.hit(i); await S.wait(i < c.count - 1 ? 90 : 190); } S.to(u, { lean: 0 }, 120);
  },
  /** 飛び乗って、毒の牙を突き立てる */
  async venomfang(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, -7); u.trailTone = '#d08c4c'; for (let i = 0; i < 3; i++) { S.to(u, { ax: i % 2 ? 3 : -3 }, 45); snd('hoof', u, { rate: 1.7 + i * .15, v: .6 }); await S.wait(52); } S.to(u, { sy: .84 }, 60); await S.wait(60); u.sy = 1; u.trail = true; snd('leap', u, { rate: 1.5 }); S.to(u, { turn: 20 }, 220); await jump(S, u, x, y, 260, 40, ease.both); u.trail = false; S.show(fangs, [t.cx, t.my], 270, { ramp: RAMP.poison, delay: -70 }); S.burst(t.cx, t.my, 11, { kind: 'bubble', v: [30, 90], drag: 2, ramp: RAMP.poison, size: [1, 2.5] }); c.hit(0); S.to(u, { turn: 0 }, 90); await S.wait(190);
  },
  /** 琥珀色の糸を広げ、隊を絡め取る */
  async web(c) {
    const { S, u } = c; S.to(u, { sy: .88, lean: -.12 }, 200); snd('chant', u, { rate: 1.6, v: .6 }); absorb(S, () => [u.cx - 8, u.my - 4], 260, RAMP.amber, 22); await S.wait(260); S.to(u, { sy: 1.05, lean: .1 }, 80); snd('gale', u, { rate: 1.4, v: .7 }); const a = [u.cx - 6, u.my - 6];
    S.show((g, x, y, k) => { const h = ease.out3(clamp(k * 2.4)), f = k > .7 ? (1 - k) / .3 : 1, X = 252, Y = 104, al = g.globalAlpha; g.globalAlpha = al * f; const P = (i, r) => [X + Math.cos(i / 10 * TAU) * 44 * r, Y + Math.sin(i / 10 * TAU) * 42 * r]; for (let i = 0; i < 10; i++) { const [p, q] = P(i, h); line(g, X, Y, p, q, .9, RAMP.amber[1]); for (const r of [.35, .65, .95]) { const [b, d] = P(i, r * h), [e, l] = P(i + 1, r * h); line(g, b, d, e, l, .8, RAMP.amber[r > .6 ? 2 : 1]); } } g.globalAlpha = al; }, a, 900); S.show((g, x, y, k) => { for (let i = 0; i < 5; i++) if (k < .5) line(g, x, y, x + (252 - x) * clamp(k * 5), y + (66 + i * 19 - y) * clamp(k * 5), .8, RAMP.amber[1]); }, a, 520);
    await S.wait(230); await each(c, 65, (t, i) => { S.show(ring, t, 300, { r: 16, ramp: RAMP.amber }); c.hit(i); }); S.to(u, { sy: 1, lean: 0 }, 160); await S.wait(330);
  },
  /** 歩み寄り、腕の丸太を振り下ろす */
  async mallet(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, 2); for (let i = 1; i <= 2; i++) { S.to(u, { alt: 3 }, 60).then(() => S.to(u, { alt: 0 }, 60, ease.in)); await go(S, u, u.x + u.w / 2 + (x - u.x - u.w / 2) * i / 2, u.y + (y - u.y) * i / 2, 125, ease.line); snd('hoof', u, { rate: .7 }); S.dust(u.cx, u.fy, 4); } await S.to(u, { turn: -22, sy: 1.08 }, 190); snd('sweep', u, { rate: .85 }); await S.to(u, { turn: 26, sy: .92 }, 85, ease.in3);
    S.show(arc, [t.cx - 6, t.my - 4], 300, { r: 27, from: -120, to: 40, w: 10, ramp: RAMP.wood, delay: -90 }); S.show(star, [t.cx, t.my + 2], 280, { r: 19 }); S.show(ring, [t.cx, t.fy], 380, { r: 34, flat: .3, under: true, ramp: RAMP.dust }); S.dust(t.cx, t.fy, 11); S.burst(t.cx, t.my, 9, { v: [50, 130], gy: 240, ramp: RAMP.wood, size: [2, 4] }); c.hit(0, { heavy: .9 }); await S.wait(200); S.to(u, { turn: 0, sy: 1 }, 160); await S.wait(80);
  },
  /** 地に根を下ろし、傷を塞ぐ */
  async takeroot(c) { const { S, u } = c; snd('rumble', u, { rate: 1.2, v: .7 }); S.to(u, { sy: .93, sx: 1.06 }, 180); S.show(spikes, u, 820, { h: 15, w: 26, n: 9, ramp: RAMP.wood, foot: true }); S.dust(u.cx, u.fy, 9); await S.wait(240); S.show(pillar, u, 620, { foot: true, w: 16, ramp: RAMP.heal }); S.during(480, () => S.grain({ kind: 'leaf', x: u.cx + rnd(-15, 15), y: u.fy - rnd(0, 20), vy: rnd(-50, -20), size: 4, end: 1.5, ms: 520, ramp: RAMP.leaf, wave: 9 })); await S.wait(160); shut(c); await S.wait(380); S.to(u, { sy: 1, sx: 1 }, 160); },
  /** 踏み込みながら、左右の爪を3度振るう */
  async rend(c) {
    const { S, u } = c, t0 = c.target(), [x, y] = reach(u, t0, 3); u.trailTone = '#c86a34'; snd('growl', u, { rate: .75 }); await S.to(u, { ax: -8, lean: -.08 }, 170); u.trail = true; snd('dash', u, { rate: .75 }); S.during(200, () => S.dust(u.cx - 14, u.fy, 1)); await go(S, u, x, y, 215, ease.in); u.trail = false;
    for (let i = 0; i < c.count; i++) { const t = c.target(i), odd = i % 2; S.to(u, { turn: odd ? 7 : -8, lean: odd ? .12 : 0 }, 60); snd('swing', u, { rate: .7 + i * .08 }); await S.wait(70); S.to(u, { turn: odd ? -6 : 8 }, 60); claws(S, t.cx, t.my, odd ? 55 : 122, 44 + i * 6, 3.5, RAMP.blood); S.burst(t.cx, t.my, 9, { v: [60, 150], ramp: RAMP.autumn, kind: 'streak', len: 6 }); c.hit(i, { heavy: i === c.count - 1 ? 1 : .3 }); await S.wait(110); } S.to(u, { turn: 0, lean: 0 }, 130); await S.wait(110);
  },
  /** 四つ足で突進し、覆いかぶさる */
  async bearhug(c) {
    const { S, u } = c, t = c.target(); u.trailTone = '#c86a34'; for (let i = 0; i < 2; i++) { snd('hoof', u, { rate: .55 }); S.dust(u.cx - 12, u.fy, 5); S.to(u, { ax: -5 - i * 4, sy: .9 }, 100); await S.wait(115); } u.trail = true; snd('leap', u, { rate: .6, v: 1.3 }); S.to(u, { sy: 1.05, turn: 12 }, 160); await jump(S, u, t.cx - 12, t.fy + 1, 330, 34, ease.both); u.trail = false; S.to(u, { turn: 16, sy: .88, sx: 1.08 }, 60); S.show(ring, [t.cx, t.fy], 460, { r: 50, flat: .3, under: true, w: 5, ramp: RAMP.dust }); S.show(star, [t.cx, t.my], 300, { r: 25 }); S.dust(t.cx, t.fy, 18, { v: [20, 80] }); S.burst(t.cx, t.my, 12, { kind: 'leaf', v: [40, 120], gy: 60, size: 4, end: 1.5, ms: [420, 760], ramp: RAMP.autumn }); c.hit(0, { heavy: 1.7 }); t.sy = .72; await S.wait(260); S.to(u, { turn: 0, sy: 1, sx: 1 }, 150); await S.wait(110);
  },
  /** 立ち上がって吠え、落ち葉を震わせる */
  async bellow(c) { const { S, u } = c; S.to(u, { sy: .92, lean: -.06 }, 200); snd('focus', u, { rate: .7 }); await S.wait(230); S.to(u, { sy: 1.08, lean: .06 }, 100); snd('roar', u, { rate: .95 }); u.shake = 1; roarOut(S, u, from(u), RAMP.autumn); S.during(620, () => S.grain({ kind: 'leaf', x: rnd(10, 300), y: rnd(20, 90), vx: rnd(20, 70), vy: rnd(20, 60), wave: 18, size: rnd(3, 5), end: 2, ms: rnd(520, 900), ramp: RAMP.autumn })); await S.wait(300); shut(c); await S.wait(420); u.shake = 0; S.to(u, { sy: 1, lean: 0 }, 160); },
  /** 紅葉の渦を巻き起こし、隊を切り裂く */
  async leafstorm(c) {
    const { S, u } = c; snd('gale', u, { rate: .85 }); S.to(S, { dim: .28 }, 200); u.trail = false; S.show(whirl, u, 520, { r: 40, ramp: RAMP.autumn }); S.to(u, { turn: -8 }, 120).then(() => S.to(u, { turn: 8 }, 180)); S.during(980, () => { for (let i = 0; i < 3; i++) S.grain({ kind: 'leaf', x: rnd(40, 180), y: rnd(56, 136), vx: rnd(130, 260), vy: rnd(-30, 30), wave: 26, size: rnd(3, 6), end: 2.5, ms: rnd(420, 760), ramp: RAMP.autumn }); }); await S.wait(400); snd('gale', u, { rate: 1.1 });
    await each(c, 85, (t, i) => { S.show(cut, [t.cx, t.my], 240, { a: 160 + i * 24, len: 48, w: 3.5, ramp: RAMP.autumn }); S.show(cut, [t.cx, t.my + 3], 240, { a: 20 - i * 18, len: 40, w: 2.5, ramp: RAMP.autumn, delay: 50 }); c.hit(i, { heavy: .3 }); }); S.to(u, { turn: 0 }, 140); await S.wait(280); lift(S);
  },

  /* ---- 地下4階 ---- */
  /** 青白い火の玉を、漂わせて放つ */
  async ghostfire(c) {
    const { S, u } = c, t = c.target(), a = from(u); snd('kindle', u, { rate: 1.3, v: .8 }); S.to(S, { dim: .3 }, 200); u.flashTone = '#8cc4ff'; S.to(u, { flash: .5 }, 260); S.show(orb, [a[0], a[1] - 20], 330, { r: 6, ramp: RAMP.ghost }); absorb(S, () => [a[0], a[1] - 20], 260, RAMP.ghost, 20); await S.wait(320); S.to(u, { flash: 0 }, 160); snd('shot', u, { rate: 1.2 });
    await toss(S, [a[0], a[1] - 20], [t.cx, t.my], 460, 18, (g, x, y, k, s) => { const Y = y + Math.sin(s / 55) * 6; orb(g, x, Y, 1, { r: 5, ramp: RAMP.ghost }, s); S.grain({ x: x + rnd(-2, 2), y: Y + rnd(-2, 2), vx: rnd(-34, 0), vy: rnd(-30, 6), size: rnd(2, 4), end: .5, ms: 320, ramp: RAMP.ghost }); }); S.show(flame, [t.cx, t.fy + 1], 620, { h: 36, w: 12, ramp: RAMP.ghost }); S.burst(t.cx, t.my, 16, { v: [40, 130], ramp: RAMP.ghost, ms: [320, 620] }); S.light('#8cc4ff', .2, 200); c.hit(0); lift(S); await S.wait(300);
  },
  /** 隊の頭上に灯火を並べ、一斉に落とす */
  async lanterns(c) {
    const { S, u } = c; S.to(S, { dim: .38 }, 220); snd('toll', u, { rate: 1.2, v: .8 }); S.to(u, { alt: 12 }, 260); const l = c.beats.map((_, i) => c.target(i)); l.forEach((t, i) => S.show((g, x, y, k, o, s) => { const d = k < .62 ? 0 : ease.in3((k - .62) / .38), h = 44 * ease.out(clamp(k * 3)); orb(g, x + Math.sin(s / 160 + i) * 3 * (1 - d), y - h + (h - 2) * d, 1, { r: 4.5, ramp: RAMP.ghost }, s); }, [t.cx, t.my], 760, { delay: i * 50 })); await S.wait(740);
    await each(c, 50, (t, i) => { S.show(flame, [t.cx, t.fy + 1], 520, { h: 28, w: 10, ramp: RAMP.ghost }); S.show(ring, [t.cx, t.fy], 340, { r: 20, flat: .3, under: true, ramp: RAMP.ghost }); S.burst(t.cx, t.my, 9, { v: [30, 100], ramp: RAMP.ghost }); c.hit(i); }); S.to(u, { alt: 0 }, 220); lift(S); await S.wait(300);
  },
  /** 音もなく舞い上がり、背後から爪を立てる */
  async talon(c) {
    const { S, u } = c, t = c.target(); u.trailTone = '#a8b8e8'; snd('wings', u, { rate: .8, v: .7 }); await S.to(u, { alt: 40, ax: 10 }, 260); snd('hush', u, { v: .5 }); u.trail = true; S.to(u, { alt: 86 }, 170, ease.in); await go(S, u, t.cx - 6, t.fy, 210, ease.both); await S.wait(110); snd('sweep', u, { rate: 1.4 }); S.to(u, { turn: 20 }, 60); await S.to(u, { alt: 12 }, 105, ease.in3); claws(S, t.cx, t.my, 100, 44, 3, RAMP.sky, 6); S.burst(t.cx, t.my, 7, { kind: 'leaf', v: [30, 80], gy: 40, size: 4, end: 2, ms: [420, 720], ramp: RAMP.sky }); c.hit(0, { heavy: .5 }); u.trail = false; S.to(u, { alt: 34, turn: 0 }, 170); await S.wait(200);
  },
  /** 羽ばたき、羽の刃を扇状に放つ */
  async feathers(c) {
    const { S, u } = c, a = from(u); snd('wings', u, { rate: 1.1 }); S.to(u, { alt: 14, sx: .88 }, 200); await S.wait(230); S.to(u, { sx: 1.16 }, 70); const l = c.beats.map((_, i) => c.target(i)); l.forEach((t, i) => { for (let k = 0; k < 4; k++) S.wait(i * 45 + k * 40).then(() => { if (!k) snd('swing', u, { rate: 1.7, v: .6 }); const q = rnd(-9, 9); S.show((g, x, y, p) => { const X = a[0] + (t.cx - a[0]) * p, Y = a[1] + (t.my + q - a[1]) * p; line(g, X - 7, Y - 7 * (t.my + q - a[1]) / (t.cx - a[0]), X, Y, 2.4, RAMP.sky[2]); line(g, X - 6, Y - 6 * (t.my + q - a[1]) / (t.cx - a[0]), X, Y, 1, RAMP.sky[0]); }, a, 210); }); }); await S.wait(250);
    await each(c, 60, (t, i) => { S.show(cut, [t.cx, t.my], 200, { a: 12 + i * 9, len: 34, w: 2.5, ramp: RAMP.sky }); S.burst(t.cx, t.my, 5, { kind: 'leaf', v: [20, 70], gy: 40, size: 3.5, end: 2, ms: [360, 620], ramp: RAMP.sky }); c.hit(i); }); S.to(u, { alt: 0, sx: 1 }, 200); await S.wait(230);
  },
  /** 羽ばたきに冷気を乗せ、隊に吹き付ける */
  async frostwind(c) {
    const { S, u } = c; snd('howl', u, { rate: 1.3, v: .7 }); S.to(u, { alt: 11 }, 180); S.to(S, { dim: .26 }, 200); const flap = async () => { for (let i = 0; i < 4; i++) { await S.to(u, { sx: .86 }, 90); await S.to(u, { sx: 1.12 }, 90); } }; flap(); const [x, y] = from(u); S.during(860, () => { for (let i = 0; i < 3; i++) S.grain({ kind: Math.random() < .4 ? 'plus' : 'puff', x: x + 12, y: y + rnd(-10, 12), vx: rnd(170, 300), vy: rnd(-34, 46), drag: .5, size: rnd(2, 5), ms: rnd(420, 760), ramp: RAMP.ice }); }); for (let i = 0; i < 3; i++) S.show(gust, [x + 46 + i * 34, y + 6 + i * 6], 340, { ramp: RAMP.ice, delay: i * 90 }); await S.wait(400);
    await each(c, 85, (t, i) => { S.burst(t.cx, t.my, 9, { kind: 'plus', v: [20, 70], drag: 2, size: [2, 4], ramp: RAMP.ice }); c.hit(i); }); await S.wait(220); S.to(u, { alt: 0, sx: 1 }, 200); lift(S); await S.wait(160);
  },
  /** 盾の陰から踏み込み、石槍を突き出す */
  async spear(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, 9); S.to(u, { ax: -5, lean: -.1 }, 170); snd('brace', u, { rate: .8 }); const a = from(u); S.show(star, a, 240, { r: 8, points: 4, ramp: RAMP.moon }); await S.wait(200); u.trailTone = '#8c98c8'; u.trail = true; snd('dash', u, { rate: .85 }); S.to(u, { lean: .14 }, 150); await go(S, u, x, y, 190, ease.in); u.trail = false; await S.to(u, { ax: u.ax + 8 }, 45, ease.in); S.show(jab, [t.cx, t.my], 260, { len: 58, w: 5.5, ramp: RAMP.moon, delay: -30 }); S.show(star, [t.cx + 4, t.my], 240, { r: 13, ramp: RAMP.moon }); S.burst(t.cx + 5, t.my, 12, { a: 0, fan: 50, v: [80, 210], kind: 'streak', len: 8, ramp: RAMP.moon }); c.hit(0, { heavy: .6 }); await S.wait(190); S.to(u, { lean: 0 }, 110); await S.wait(70);
  },
  /** 盾を地に突き立てる */
  async shieldup(c) { const { S, u } = c; S.to(u, { alt: 5 }, 110); await S.wait(120); await S.to(u, { alt: 0, sy: .92 }, 60, ease.in); snd('clang', u, { rate: .75 }); S.dust(u.cx + 6, u.fy, 6); S.show(barrier, u, 700, { r: 23, ox: 7, ramp: RAMP.moon }); S.show(ring, [u.cx + 7, u.my], 360, { r: 28, ramp: RAMP.moon }); shut(c); await S.wait(340); S.to(u, { sy: 1 }, 120); },
  /** 岩の巨腕を振り抜く */
  async fist(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, 5); snd('levitate', u, { rate: .7 }); S.to(u, { turn: -9, ax: -9 }, 300); absorb(S, () => [u.cx + 24, u.my + 6], 280, RAMP.moon, 30); await S.wait(330); u.trailTone = '#8c98c8'; u.trail = true; snd('sweep', u, { rate: .6, v: 1.3 }); S.to(u, { turn: 10 }, 200, ease.in); await go(S, u, x, y, 210, ease.in3); u.trail = false; S.show(star, [t.cx, t.my], 340, { r: 31, ramp: RAMP.moon, delay: -40 }); S.show(ring, [t.cx, t.my], 380, { r: 44, w: 5, ramp: RAMP.moon }); S.show(ring, [t.cx, t.fy], 460, { r: 52, flat: .28, under: true, w: 4, ramp: RAMP.dust }); for (let i = 0; i < 5; i++) S.grain({ kind: 'dot', x: t.cx, y: t.my, vx: rnd(-90, 140), vy: rnd(-170, -50), gy: 420, size: rnd(3, 5), end: 2, ms: rnd(420, 700), ramp: RAMP.stone }); S.dust(t.cx, t.fy, 14); c.hit(0, { heavy: 2 }); await S.wait(260); S.to(u, { turn: 0 }, 180); await S.wait(130);
  },
  /** 両腕を打ち付けて祭殿を揺らし、天井の石を落とす */
  async tremor(c) {
    const { S, u } = c; S.to(u, { alt: 15, sy: 1.05 }, 230); snd('levitate', u, { rate: .8 }); await S.wait(260); await S.to(u, { alt: 0, sy: .9 }, 80, ease.in3); snd('quake', u, { rate: .9 }); S.shake(6); S.stop(60); S.show(ring, [u.cx, u.fy], 560, { r: 110, flat: .26, under: true, w: 5, ramp: RAMP.dust }); S.dust(u.cx - 20, u.fy, 9); S.dust(u.cx + 20, u.fy, 9); S.to(u, { sy: 1 }, 200); const l = c.beats.map((_, i) => c.target(i)); l.forEach((t, i) => { const n = 1 + i % 2; for (let k = 0; k < n + 1; k++) S.show((g, x, y, p) => drawPic(g, 'rock', x + (k - .5) * 11, -10 + (y - 4 + 10) * ease.in(p), p * 6 + k, 1.3 - k * .3), [t.cx, t.my], 330, { delay: 90 + i * 70 + k * 40 }); }); await S.wait(410);
    await each(c, 70, (t, i) => { S.burst(t.cx, t.my - 5, 10, { v: [40, 130], gy: 300, ramp: RAMP.stone, size: [1.5, 3.5] }); S.dust(t.cx, t.fy, 6); c.hit(i, { heavy: .5 }); }); await S.wait(240);
  },
  /** 胸の宝珠に、月の光を集める */
  async moongather(c) {
    const { S, u } = c, at = () => from(u); snd('toll', u, { rate: .75 }); snd('gather', u, { rate: .8, delay: .1 }); S.to(S, { dim: .55 }, 320); S.show(moon, u, 1250, { r: 10, oy: from(u)[1] - u.my, ox: 0 }); S.show(pillar, [at()[0], at()[1] + 8], 1200, { w: 17, ramp: RAMP.moon }); absorb(S, at, 950, RAMP.moon, 62, 3); await S.wait(780); S.show(rays, at(), 520, { r: 44, ramp: RAMP.moon }); u.flashTone = '#b8d8ff'; u.flash = .7; S.to(u, { flash: 0 }, 460); shut(c); await S.wait(420); await lift(S);
  },
  /** 月光を束ね、隊の全体を焼き払う */
  async moonray(c) {
    const { S, u } = c, a = from(u), l = c.beats.map((_, i) => c.target(i)), ys = l.map((t) => t.my), p = { x: 262, y: Math.min(...ys) - 26 }; S.to(S, { dim: .65 }, 220); snd('gather', u, { rate: 1.1 }); S.show(moon, a, 520, { r: 14 }); absorb(S, () => a, 380, RAMP.moon, 50, 4); await S.wait(460); snd('ray', u, { rate: .72, v: 1.3 }); S.light('#e8f4ff', .45, 320); S.to(u, { ax: -8 }, 160);
    const ms = 260 + l.length * 125; S.show((g, x, y, k, o, s) => { beam(g, a[0], a[1], k, { x1: p.x + 60, y1: p.y + (p.y - a[1]) * .3, w: 13, ramp: RAMP.moon }, s); if (k < .85) for (const [r, c] of [[11, 3], [9, 2], [7, 1], [5, 0]]) disc(g, a[0], a[1], r + Math.sin(s / 40) * .7, RAMP.moon[c]); for (let i = 0; i < 2; i++) S.grain({ x: p.x - 10 + rnd(-10, 10), y: p.y + rnd(-6, 6), vx: rnd(-20, 110), vy: rnd(-90, 60), size: rnd(1.5, 3.5), ms: 360, ramp: RAMP.moon }); }, u, ms); S.during(ms, () => { S.shakes = Math.max(S.shakes, 2); }); await S.wait(110);
    for (let i = 0; i < l.length; i++) { await S.to(p, { y: l[i].my }, 105, ease.line); S.show(star, [l[i].cx, l[i].my], 300, { r: 22, ramp: RAMP.moon }); c.hit(i, { heavy: 1 }); } S.to(p, { y: p.y + 26 }, 160); await S.wait(300); S.to(u, { ax: 0 }, 200); await lift(S);
  },

  /* ---- 地下5階 ---- */
  /** 白槍を掲げ、隊列を駆け抜ける */
  async lance(c) {
    const { S, u } = c, t = c.target(), a = from(u); S.to(u, { lean: -.08, ax: -6 }, 180); snd('chant', u, { rate: 1.3, v: .6 }); S.show(star, a, 300, { r: 11, points: 4, ramp: RAMP.holy }); await S.wait(260); u.trailTone = '#f0e8c0'; u.trail = true; snd('dash', u, { rate: 1.2 }); S.to(u, { lean: .18 }, 90); const [x, y] = reach(u, t, 4); await go(S, u, x, y, 170, ease.in); S.show(jab, [t.cx + 4, t.my], 300, { len: 78, w: 5, ramp: RAMP.holy, delay: -40 }); S.burst(t.cx, t.my, 14, { a: 0, fan: 60, v: [90, 230], kind: 'streak', len: 9, ramp: RAMP.holy }); c.hit(0, { heavy: .7 }); await go(S, u, t.cx + 13, y, 90, ease.out); u.trail = false; S.dust(u.cx - 6, u.fy, 5); await S.wait(170); S.to(u, { lean: 0 }, 100); await S.wait(70);
  },
  /** 白い旗を掲げ、聖歌で群れを鼓舞する */
  async hymn(c) { const { S, u } = c; snd('toll', u); S.to(S, { dim: .28 }, 220); S.to(u, { alt: 4, sy: 1.05 }, 240); S.show(circle, u, 900, { foot: true, under: true, r: 24, ramp: RAMP.holy }); S.during(820, () => { if (Math.random() < .6) S.grain({ kind: 'leaf', x: u.cx + rnd(-60, 60), y: rnd(20, 60), vx: rnd(-10, 10), vy: rnd(24, 50), wave: 16, size: 4, end: 2, ms: rnd(520, 860), ramp: RAMP.holy }); }); await S.wait(380); await each(c, 120, (t, i) => { S.show(pillar, t, 620, { foot: true, w: 14, ramp: RAMP.holy }); c.hit(i); }); await S.wait(300); S.to(u, { alt: 0, sy: 1 }, 200); lift(S); },
  /** 晶の刃を閃かせ、低く走って噛みつく */
  async crystalfang(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, -3); S.to(u, { sy: .85, ax: -7 }, 170); snd('growl', u, { rate: 1.3, v: .7 }); await S.wait(190); u.trailTone = '#a8d8ff'; u.trail = true; snd('dash', u, { rate: 1.1 }); S.to(u, { sy: 1 }, 120); S.during(180, () => { S.show(spikes, [u.cx - 8, u.fy + 1], 320, { h: 11, n: 2, w: 4 }); }); await go(S, u, x, y, 195, ease.in); u.trail = false; S.show(fangs, [t.cx, t.my], 260, { ramp: RAMP.ice, delay: -70 }); S.show(spikes, [t.cx, t.fy], 420, { h: 20, n: 5, w: 11 }); S.burst(t.cx, t.my, 12, { v: [50, 140], gy: 200, ramp: RAMP.ice, size: [1.5, 3] }); c.hit(0, { heavy: .4 }); await S.wait(210);
  },
  /** 冷気の息を、扇状に吹き付ける */
  async icebreath(c) {
    const { S, u } = c; S.to(u, { sx: 1.1, sy: 1.05, lean: -.08 }, 230); snd('focus', u, { rate: 1.2, v: .7 }); absorb(S, () => from(u), 220, RAMP.ice, 22); await S.wait(250); S.to(u, { sx: .97, sy: .97, lean: .12 }, 90); snd('howl', u, { rate: 1, v: .8 }); const a = from(u); S.during(720, (k) => { for (let i = 0; i < 4; i++) { const q = rnd(-.42, .5), v = rnd(190, 300); S.grain({ kind: Math.random() < .25 ? 'plus' : 'puff', x: a[0], y: a[1], vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: .35, size: rnd(1.5, 3), end: rnd(5, 8), ms: rnd(420, 720), ramp: RAMP.ice }); } }); await S.wait(320);
    await each(c, 90, (t, i) => { S.show(spikes, [t.cx, t.fy], 480, { h: 17, n: 5, w: 10 }); c.hit(i); }); S.to(u, { sx: 1, sy: 1, lean: 0 }, 200); await S.wait(260);
  },
  /** 雲を呼び、頭上から雷を落とす */
  async thunderbolt(c) {
    const { S, u } = c, t = c.target(); S.to(S, { dim: .5 }, 220); snd('wings', u, { rate: .8 }); S.to(u, { alt: 18, turn: -8 }, 240); S.show((g, x, y, k, o, s) => crackle(g, x, y, 38, 34, Math.floor(s / 45), RAMP.volt, 4), u, 420); S.show(cloud, [t.cx, 34], 900, { r: 26, n: 11, ramp: RAMP.storm }); await S.wait(400); snd('spark', t, { v: .7 }); await S.wait(90); S.show(bolt, [t.cx, t.fy], 460, { w: 4.5, top: 34 }); S.show(ring, [t.cx, t.fy], 380, { r: 34, flat: .3, under: true, ramp: RAMP.volt }); S.burst(t.cx, t.fy - 2, 14, { a: -90, fan: 170, v: [60, 170], gy: 160, ramp: RAMP.volt, kind: 'streak', len: 7 }); S.light('#fff8d0', .32, 200); c.hit(0, { heavy: 1 }); await S.wait(330); S.to(u, { alt: 0, turn: 0 }, 200); lift(S); await S.wait(120);
  },
  /** 相手の周囲を巡り、締め上げる */
  async constrict(c) {
    const { S, u } = c, t = c.target(), [x, y] = reach(u, t, -8); u.trailTone = '#6ad8b0'; u.trail = true; snd('leap', u, { rate: 1.3 }); await jump(S, u, x, y, 210, 18, ease.both); const X = t.cx - u.x - u.w / 2, Y = t.fy - u.y, n = c.count, ms = 230 * n + 120; snd('gale', u, { rate: 1.5, v: .6 }); S.during(ms, (k) => { const a = Math.PI + k * TAU * (n + .5); u.ax = X + Math.cos(a) * 17; u.ay = Y + Math.sin(a) * 6; u.flip = Math.sin(a) > 0 ? 1 : -1; u.alt = 4 + Math.sin(k * Math.PI) * 9; }); S.show(whirl, t, ms, { r: 17, ramp: RAMP.jade });
    for (let i = 0; i < n; i++) { await S.wait(200); S.show(ring, c.target(i), 260, { r: 19, ramp: RAMP.jade }); S.burst(t.cx, t.my, 8, { v: [40, 110], ramp: RAMP.jade, kind: 'streak', len: 5 }); c.hit(i); } await S.wait(170); u.trail = false; u.flip = 1; await S.wait(60);
  },
  /** 稲妻の速さで往復し、2度斬り裂く */
  async pounce(c) {
    const { S, u } = c; u.trailTone = '#b8f0a0'; snd('growl', u, { rate: .9 }); S.to(u, { sy: .88, ax: -9 }, 190); S.show((g, x, y, k, o, s) => crackle(g, x, y, 54, 40, Math.floor(s / 45), RAMP.volt, 3), u, 260); await S.wait(220); u.sy = 1;
    for (let i = 0; i < c.count; i++) { const t = c.target(i), [x, y] = reach(u, t, i ? -34 : 0), x0 = u.cx, y0 = u.my; u.trail = true; snd('dash', u, { rate: 1.6 }); u.flip = i ? -1 : 1; S.to(u, { alt: 16 }, 65).then(() => S.to(u, { alt: 0 }, 60, ease.in)); if (i) await go(S, u, t.cx + 34, y, 80, ease.out); await go(S, u, i ? t.cx - 4 : x, y, i ? 90 : 135, ease.in); S.show((g, _x, _y, k, o, s) => { if (k < .7) for (let q = 0; q < 6; q++) line(g, x0 + (t.cx - x0) * q / 6, y0 + (t.my - y0) * q / 6 + rnd(-5, 5), x0 + (t.cx - x0) * (q + 1) / 6, y0 + (t.my - y0) * (q + 1) / 6 + rnd(-5, 5), 1.4, RAMP.volt[q % 2]); }, u, 170); claws(S, t.cx, t.my, i ? 52 : 126, 52, 4, i ? RAMP.volt : RAMP.jade); S.burst(t.cx, t.my, 13, { v: [70, 190], ramp: RAMP.volt, kind: 'streak', len: 8 }); c.hit(i, { heavy: .5 + i * .5 }); await S.wait(120); } u.trail = false; u.flip = 1; await S.wait(100);
  },
  /** 翠の角から雷を放ち、隊を順に撃つ */
  async volley(c) {
    const { S, u } = c, a = from(u, HORN[u.src.id]); S.to(S, { dim: .42 }, 200); snd('spark', u); S.to(u, { sy: 1.05, lean: -.05 }, 200); S.show(orb, a, 420, { r: 6, ramp: RAMP.jade }); S.show((g, x, y, k, o, s) => crackle(g, a[0], a[1], 34, 24, Math.floor(s / 40), RAMP.jade, 4), u, 460); absorb(S, () => a, 340, RAMP.jade, 34, 3); await S.wait(430); S.to(u, { lean: .08 }, 90);
    await each(c, 105, (t, i) => { snd('zap', u, { rate: 1 + i * .06, v: .6 }); S.show((g, x, y, k, o, s) => { if (k > .75) return; const m = Math.floor(s / 40); let X = a[0], Y = a[1]; for (let q = 1; q <= 9; q++) { const p = q / 9, nx = a[0] + (t.cx - a[0]) * p, ny = a[1] + (t.my - a[1]) * p + (q < 9 ? Math.sin(m * 7.3 + q * 5.1) * 9 : 0); line(g, X, Y, nx, ny, 3.6, RAMP.jade[3]); line(g, X, Y, nx, ny, 2, RAMP.jade[2]); line(g, X, Y, nx, ny, .9, '#ffffff'); X = nx; Y = ny; } }, a, 260); S.show(star, [t.cx, t.my], 260, { r: 17, ramp: RAMP.jade }); S.show((g, x, y, k, o, s) => crackle(g, x, y, 22, 26, Math.floor(s / 45), RAMP.jade, 3), t, 300); S.light('#c8ffe0', .12, 120); c.hit(i, { heavy: .4 }); }); await S.wait(220); S.to(u, { sy: 1, lean: 0 }, 160); lift(S); await S.wait(80);
  },
  /** 金色の咆哮で、隊の気勢をくじく */
  async goldroar(c) { const { S, u } = c; S.to(u, { sy: .94, lean: -.08 }, 210); snd('focus', u); await S.wait(250); S.to(u, { sy: 1.07, lean: .09 }, 90); snd('roar', u, { rate: 1.12 }); S.light('#ffe39a', .26, 300); roarOut(S, u, from(u), RAMP.gold, 4); S.show(rays, from(u), 460, { r: 50, ramp: RAMP.gold }); u.shake = .8; await S.wait(240); await each(c, 60, (t, i) => { S.show(ring, t, 260, { r: 16, ramp: RAMP.gold }); c.hit(i); }); await S.wait(260); u.shake = 0; S.to(u, { sy: 1, lean: 0 }, 160); },

  /* ---- 5階のボス　樹心の古竜 ---- */
  /** 巨体を乗り出し、大樹の爪で叩き伏せる */
  async dragonclaw(c) {
    const { S, u } = c, t = c.target(); snd('growl', u, { rate: .5, v: 1.4 }); S.to(u, { turn: -6, ax: -12, sy: 1.03 }, 320); await S.wait(350); snd('sweep', u, { rate: .6, v: 1.4 }); u.trailTone = '#c8a050'; u.trail = true; const [x, y] = reach(u, t, 6); S.to(u, { turn: 9, sy: .97 }, 210, ease.in); await go(S, u, x, y, 235, ease.in3); u.trail = false;
    for (let i = -1; i <= 1; i++) S.show(arc, [t.cx + 6 + i * 7, t.my - 4], 360, { r: 40 - Math.abs(i) * 4, from: -130, to: 62, w: 10, ramp: RAMP.amber, delay: -100 + (i + 1) * 20 }); claws(S, t.cx, t.my, 118, 74, 6, RAMP.amber, 10); S.show(ring, [t.cx, t.fy], 500, { r: 60, flat: .28, under: true, w: 6, ramp: RAMP.dust }); S.dust(t.cx, t.fy, 18, { v: [20, 90] }); S.burst(t.cx, t.my, 22, { v: [70, 220], ramp: RAMP.amber, kind: 'streak', len: 10 }); S.light('#ffe08a', .22, 180); c.hit(0, { heavy: 2.2, toss: 16 }); await S.wait(300); S.to(u, { turn: 0, sy: 1 }, 200); await S.wait(130);
  },
  /** 地を割って伸びる根が、隊を順に突き上げる */
  async roots(c) {
    const { S, u } = c; S.to(u, { alt: 9, turn: -4 }, 260); await S.wait(290); await S.to(u, { alt: 0, turn: 2 }, 90, ease.in3); snd('rumble', u, { v: 1.2 }); snd('quake', u, { v: .6 }); S.shake(5); S.dust(u.cx + 28, u.fy, 14); S.to(u, { turn: 0 }, 200); S.during(420, (k) => { const X = u.cx + 40 + (270 - u.cx - 40) * k; for (const y of [86, 108, 130]) { S.dust(X, y, 1, { ramp: RAMP.wood }); if (Math.random() < .3) S.show(spikes, [X, y], 420, { h: 17, n: 3, w: 6, ramp: RAMP.wood, thick: 1.2 }); } }); await S.wait(360);
    await each(c, 95, (t, i) => { S.show(spikes, [t.cx, t.fy + 1], 640, { h: 42, n: 7, w: 15, ramp: RAMP.wood, thick: 1.5 }); S.burst(t.cx, t.fy, 11, { a: -90, fan: 120, v: [50, 150], gy: 260, ramp: RAMP.wood, size: [2, 4] }); c.hit(i, { heavy: .8, toss: 18 }); }); await S.wait(380);
  },
  /** 胸の琥珀を燃やし、灼熱の息を吐き続ける */
  async amberbreath(c) {
    const { S, u } = c, heart = () => from(u, HEART), mouth = () => from(u); S.to(S, { dim: .42 }, 260); snd('gather', u, { rate: .65 }); S.show((g, x, y, k) => glow(g, ...heart(), 22 + Math.sin(k * 20) * 5, RAMP.amber[2], .95), u, 620); absorb(S, heart, 420, RAMP.amber, 40, 3); S.to(u, { turn: -7, sy: 1.03 }, 380); await S.wait(470); S.to(u, { turn: 6, sy: .98 }, 130); snd('roar', u, { rate: .7 }); snd('blast', u, { rate: .7, delay: .05 });
    S.during(900, (k) => { const [x, y] = mouth(), sweep = -.18 + k * .62; for (let i = 0; i < 6; i++) { const q = sweep + rnd(-.26, .26), v = rnd(200, 320); S.grain({ kind: 'puff', x: x + rnd(-2, 2), y: y + rnd(-3, 3), vx: Math.cos(q) * v, vy: Math.sin(q) * v, drag: .3, size: rnd(2, 4), end: rnd(7, 12), ms: rnd(440, 760), ramp: Math.random() < .3 ? RAMP.fire : RAMP.amber }); } S.shakes = Math.max(S.shakes, 1.6); }); S.light('#ffd070', .3, 420); await S.wait(330);
    await each(c, 120, (t, i) => { S.show(flame, [t.cx, t.fy + 1], 560, { h: 34, w: 13, ramp: RAMP.amber }); S.burst(t.cx, t.my, 10, { v: [40, 130], ramp: RAMP.amber }); c.hit(i, { heavy: .6 }); }); await S.wait(260); S.to(u, { turn: 0, sy: 1 }, 220); await lift(S);
  },
  /** 朽ちた樹皮の隙間から、瘴気を溢れさせる */
  async rotmist(c) { const { S, u } = c; S.to(S, { dim: .3 }, 240); snd('poison', u, { rate: .7 }); u.shake = .5; S.during(1100, (k) => { for (let i = 0; i < 2; i++) S.grain({ kind: 'puff', x: u.cx + rnd(-30, 40) + k * 90, y: rnd(66, 134), vx: rnd(60, 130), vy: rnd(-12, 12), size: rnd(4, 9), ms: rnd(560, 960), ramp: ['#b878d0', '#8a48b0', '#5c2c84', '#341a54'] }); }); await S.wait(560); u.shake = 0; snd('incense', c.target(), { rate: .7 }); await each(c, 100, (t, i) => { S.show(cloud, [t.cx, t.my + 4], 720, { r: 15 }); c.hit(i); }); await S.wait(320); lift(S); },
  /** 琥珀の心臓を強く脈打たせる */
  async heartbeat(c) { const { S, u } = c, at = () => from(u, HEART); S.to(S, { dim: .5 }, 240); for (let i = 0; i < 3; i++) { snd('pulse', u, { rate: 1 + i * .06, v: .8 + i * .2 }); S.show((g, x, y, k) => glow(g, ...at(), 14 + 26 * ease.out(k), RAMP.amber[2], (1 - k) * 1), u, 300); S.show(ring, at(), 420, { r: 26 + i * 12, ramp: RAMP.amber }); S.to(u, { sx: 1.025, sy: 1.02 }, 70).then(() => S.to(u, { sx: 1, sy: 1 }, 170)); if (i < 2) await S.wait(270); } S.show(pillar, u, 700, { foot: true, w: 38, ramp: RAMP.amber }); shut(c); await S.wait(460); await lift(S); },
  /** 聖域の光を、胸の琥珀へ吸い上げる */
  async gathering(c) {
    const { S, u } = c, at = () => from(u, HEART); S.to(S, { dim: .68 }, 380); snd('rumble', u, { rate: .8 }); snd('gather', u, { rate: .5, delay: .2 }); absorb(S, at, 1250, RAMP.amber, 96, 5); for (let i = 0; i < 5; i++) S.wait(i * 170).then(() => S.show(pillar, [130 + i * 40, 100 + (i % 3) * 14], 700, { w: 8, ramp: RAMP.amber })); S.show((g, x, y, k, o, s) => orb(g, ...at(), k, { r: 5 + 9 * k, ramp: RAMP.amber }, s), u, 1500); S.during(1250, () => { S.shakes = Math.max(S.shakes, 1); }); await S.wait(1050); snd('toll', u, { rate: .6 }); S.show(rays, at(), 620, { r: 80, ramp: RAMP.amber }); S.light('#ffe08a', .3, 360); shut(c); await S.wait(560); await lift(S);
  },
  /** 聖域そのものを崩し、琥珀と光を降り注がせる */
  async worldfall(c) {
    const { S, u } = c, at = () => from(u, HEART); S.to(S, { dim: .78 }, 300); snd('roar', u, { rate: .55, v: 1.3 }); S.to(u, { turn: -8, sy: 1.05 }, 300); S.show((g, x, y, k, o, s) => orb(g, ...at(), 1, { r: 14, ramp: RAMP.amber }, s), u, 420); await S.wait(400); S.to(u, { turn: 5, sy: .97 }, 120); S.show(beam, at(), 520, { x1: 214, y1: -14, w: 12, ramp: RAMP.amber }); S.light('#fff0c0', .5, 300); snd('ray', u, { rate: .6 }); await S.wait(420); snd('fall', c.target(), { rate: .6, v: 1.2 });
    const l = c.beats.map((_, i) => c.target(i)); for (let i = 0; i < 11; i++) { const t = i < l.length ? l[i] : null, x = t ? t.cx : rnd(196, 296), y = t ? t.my : rnd(70, 132); S.show((g, X, Y, k, o, s) => lump(g, X - 60 * (1 - ease.in(k)), -20 + (Y + 20) * ease.in(k), k, o, s), [x, y], 460, { ramp: i % 3 ? RAMP.amber : RAMP.wood, r: t ? 13 : rnd(5, 9), delay: t ? 60 + i * 110 : rnd(0, 520) }); } S.during(1000, () => { S.shakes = Math.max(S.shakes, 3); }); await S.wait(520);
    for (let i = 0; i < l.length; i++) { const t = l[i]; S.show(star, [t.cx, t.my], 380, { r: 32, ramp: RAMP.amber }); S.show(ring, [t.cx, t.fy], 520, { r: 54, flat: .3, under: true, w: 5, ramp: RAMP.amber }); S.show(pillar, t, 520, { foot: true, w: 20, ramp: RAMP.amber }); S.burst(t.cx, t.my, 22, { v: [70, 230], gy: 240, ramp: RAMP.amber, size: [2, 4.5], ms: [360, 760] }); S.dust(t.cx, t.fy, 9); S.light('#fff0c0', .2, 160); c.hit(i, { heavy: 1.7 }); await S.wait(110); } S.light('#ffffff', .55, 460); snd('quake', u, { rate: .6 }); await S.wait(460); S.to(u, { turn: 0, sy: 1 }, 260); await lift(S);
  },
};
