// 通常攻撃の続き。アーチャー、サモナー、双剣士、リーパーの型。組み立て方は combo-plain.js と同じ
import { RAMP, ease, clamp, glow, star, ring, pillar } from './effects.js';
import { shockwave } from './arts-epic.js';
import { sigil, pages, crossed } from './arts-hunt.js';
import { claws } from './elem-fx.js';
import { mist } from './arts-reaper.js';
import { wisp } from './arts-soul.js';
import { fang, rip, clout, pierce, wake } from './arts-edge.js';
import { drawChar } from './gfx.js';
import { snd, rnd, go, toss, lift } from './motion.js';
import { draw, loose, fly, stick, thunk } from './archer-moves.js';
import { book } from './spirit-moves.js';
import { PALE, NETHER } from './scythe-moves.js';
import { post, sweep, line, stab, sparks, bang, launch, hoist, quake, still, glint, whirling, blink, converge } from './combo-kit.js';

/* ---- アーチャー。跳び退いての2連射、滑り込みの低い射、宙返りからの貫通射 ---- */
const W = RAMP.wind, at = (t, dy = 0) => [t.cx + 2, t.my + dy], stay = (S, u, x, ms, e = ease.both, o = {}) => go(S, u, Math.min(286, Math.max(150, x)), u.fy, ms, e, o);
const pinned = (S, t, y, a) => stick(S, t, 3, y - t.my, a, 420);
const BOW = {
  /** 深く引き絞り、風を裂く1本を放つ */
  async shot(S, u, t, hit, q, last, n, c) { S.to(u, { ax: c.chain || n > 1 ? u.ax : -7 }, 90); await draw(c, 168 * q, { ramp: W, rate: 1.1 }); const to = at(t, 1), from = loose(c, { ramp: W, kick: 6 }); S.show(shockwave, [from[0] - 4, from[1]], 220, { r: 15, flat: 2, h: 0, ramp: W, w: 3 }); S.show(wake, from, 210, { x1: to[0], y1: to[1], w: 4, ramp: W, delay: 30 }); await fly(S, from, to, 96, 2, { tail: 30, ramp: W, w: 1.5 }); stab(S, ...to, 180, 230, { len: 56, w: 4, ramp: W }); thunk(S, t, ...to, { n: 9 }); pinned(S, t, to[1], 178); hit({ heavy: .2 }); },
  /** 跳び退きながら、宙で2本続けて放つ */
  async hop(S, u, t, hit, q, last, n, c) { u.pose = 'leap'; snd('leap', u, { rate: 1.25, v: .8 }); S.dust(u.cx, u.fy, 7); S.to(u, { alt: 30 }, 130, ease.out); stay(S, u, u.cx + 13, 150, ease.out); await S.wait(92 * q); const a = [at(t, 5), at(t, -5)]; for (const i of [0, 1]) { u.pose = 'aim'; snd('draw', u, { rate: 1.8, v: .5 }); await S.wait(46 * q); const f = loose(c, { rate: 1.15 + i * .1, kick: 2 }); fly(S, f, a[i], 92, 2, { tail: 22, ramp: W, w: 1.25 }).then(() => { stab(S, ...a[i], 168, 200, { len: 42, w: 3, ramp: W }); thunk(S, t, ...a[i], { n: 7 }); pinned(S, t, a[i][1], 168); }); if (!i) await S.wait(34 * q); } S.to(u, { alt: 0 }, 130, ease.in); await S.wait(93); hit({ heavy: .2 }); S.dust(u.cx, u.fy, 5); },
  /** 滑り込み、低い構えから射上げる */
  async slide(S, u, t, hit, q, last, n, c) { u.pose = 'kneel'; snd('dash', u, { rate: 1.3, v: .7 }); u.trail = true; const k = S.T; S.during(150, () => { if (S.T - k < 150) S.dust(u.cx + 7, u.fy, 1, { v: [10, 50] }); }); await stay(S, u, u.cx - (n > 1 ? 30 : 16), 128 * q, ease.out, { sy: .9 }); u.trail = false; await draw(c, 74 * q, { rate: 1.7, a: 172 }); const f = loose(c, { ramp: W, rate: 1.2, kick: 3 }), to = at(t, 4); await fly(S, f, to, 84, 0, { tail: 26, ramp: W, w: 1.5 }); stab(S, ...to, 190, 230, { len: 58, w: 4, ramp: W }); thunk(S, t, ...to, { n: 9, a: -130 }); u.sy = 1; if (last) S.dust(t.cx, t.fy, 6); else launch(S, t, 20, { ramp: W, ms: 130 }); hit({ heavy: .3 }); },
  /** 宙返りの頂点で風を集め、光の矢で撃ち抜く */
  async end(S, u, t, hit, q, last, n, c) {
    u.pose = 'leap'; snd('leap', u, { rate: 1.05 }); snd('spin', u, { rate: 1.6, v: .6 }); S.dust(u.cx, u.fy, 10); u.trail = true; S.to(u, { alt: 46 + n * 4 }, 210, ease.out); stay(S, u, u.cx + 10, 220, ease.out); u.turn = 0; await S.to(u, { turn: 360 }, 220 * q, ease.both); u.turn = 0; u.trail = false; const R = n > 2 ? RAMP.light : W;
    S.to(S, { dim: .28 }, 110); const tip = () => [u.cx - 13, u.fy - u.alt - 12]; converge(S, tip, 200 * q, { ramp: R, r: [12, 40], n: 3 }); if (n > 2) S.near(u.cx - 30, u.my + 14, 1.1, 180); await draw(c, 190 * q + 20, { ramp: R, rate: .9, len: 20, a: 158 }); S.show(star, tip(), 160, { r: 17, points: 4, ramp: R }); snd('gleam', u, { rate: 1.4 }); await S.wait(46);
    const f = loose(c, { ramp: R, rate: .8, kick: 8 }), to = at(t, 0), a = Math.atan2(to[1] - f[1], to[0] - f[0]) * 180 / Math.PI; snd('beam', u, { rate: 1.6, v: .6 }); S.show(shockwave, f, 260, { r: 24, flat: 1.6, h: 0, ramp: R, w: 4 }); S.show(wake, f, 380, { x1: to[0], y1: to[1], w: 6 + n, ramp: R }); await fly(S, f, to, 62, 0, { len: 26, tail: 60, ramp: R, w: 3 });
    if (n > 3) still(S, u, ...to, { tone: '#1a5a5a', color: '#4aa89a', draw: (g) => pierce(g, ...to, .3, { a, len: 250, w: 11, ramp: R, rings: 3 }) });
    stab(S, ...to, a, 380, { len: 120 + n * 16, w: 6 + n, ramp: R, rings: 3 }); bang(S, ...to, 24 + n * 4, { ramp: R, a, ms: 330 }); S.show(shockwave, to, 380, { r: 30 + n * 6, flat: 1, h: 0, ramp: R, w: 4 }); sparks(S, ...to, a, { ramp: R, n: 10 + n * 4, fan: 80, v: [90, 260], len: 10 }); S.burst(...to, 8 + n * 2, { kind: 'leaf', a, fan: 150, v: [40, 170], drag: 2, size: [3, 5], ms: [420, 860], ramp: RAMP.leaf }); S.shake(1.5 + n * .8); hit({ heavy: .4 + n * .17 }); S.to(u, { alt: 0 }, 220, ease.in).then(() => S.dust(u.cx, u.fy, 7)); hoist(S, t, 0, 190, ease.in); lift(S); await S.wait(120);
  },
};

/* ---- サモナー。頁の刃、幼い霊獣の爪、天からの光、足元の印 ---- */
const T = RAMP.light, leafPage = (g, x, y, a, z = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(z * Math.max(.25, Math.abs(Math.cos(a * 1.7))), z); glow(g, 0, 0, 7, T[2], .5); g.fillStyle = '#fff8e0'; g.fillRect(-3, -4, 6, 8); g.fillStyle = '#c89a4a'; for (const i of [-2, 0, 2]) g.fillRect(-2, i - .25, 4, .6); g.restore(); };
const tome = (S, u, c, ms, rate = 1.4) => { u.pose = 'cast'; if (!u.ax && !c.chain) S.to(u, { ax: -7 }, 100); S.show(pages, book(u), ms + 160, { n: 6, r: 18, ramp: T }); snd('focus', u, { rate, v: .5 }); converge(S, () => book(u), ms, { ramp: T, r: [8, 24], n: 2 }); return S.wait(ms); };
const TOME = {
  /** 破いた頁が弧を描いて飛び、3方向から切り裂く */
  async cards(S, u, t, hit, q, last, n, c) { await tome(S, u, c, 150 * q); u.pose = 'strike'; snd('petal', u, { rate: 1.4 }); const f = book(u); [-34, 4, 38].forEach((h, i) => S.wait(i * 34).then(() => toss(S, f, [t.cx, t.my + (i - 1) * 6], 170, h, (g, x, y, k, s) => { leafPage(g, x, y, s / 34 + i, 1.1); if (Math.random() < .5) S.grain({ x, y, vx: rnd(10, 40), vy: rnd(-12, 12), size: 1.5, ms: 220, ramp: T }); }).then(() => { snd('slice', t, { rate: 1.4 + i * .1, v: .6 }); line(S, t.cx, t.my + (i - 1) * 4, [28, 176, 146][i], 260, { len: 62, w: 3, ramp: T }); sparks(S, t.cx, t.my, 180, { ramp: T, n: 5, fan: 160 }); }))); await S.wait(244); S.burst(t.cx, t.my, 6, { v: [20, 80], gy: 60, drag: 2, size: [2, 3], ms: [300, 600], ramp: T }); hit({ heavy: .15 }); },
  /** 開いた印から霊獣の前脚を呼び、爪で薙ぐ */
  async claw(S, u, t, hit, q, last, n, c) { await tome(S, u, c, 130 * q, 1.2); u.pose = 'strike'; const x = t.cx + t.w * .3 + 12, y = t.my - 12; S.show(sigil, [x, y], 420, { r: 15, flat: 1, ramp: T, n: 6 }); snd('growl', u, { rate: 1.6, v: .7 }); await S.wait(110 * q); S.show(claws, [t.cx + 2, t.my], 300, { r: 34 + t.w * .12, n: 4, ramp: T, a: 124 }); S.show(fang, [t.cx + 8, t.my], 280, { r: 34, from: -60, to: -220, w: .35, ramp: RAMP.amber, delay: -30 }); sparks(S, t.cx, t.my, 150, { ramp: T, n: 13, fan: 90 }); snd('slash', t, { rate: 1.1 }); hit({ heavy: .4 }); },
  /** 頭上の印から、光の槍を降らせる */
  async sky(S, u, t, hit, q, last, n, c) { u.pose = 'summon'; S.show(pages, book(u), 360, { n: 6, r: 18, ramp: T }); const y0 = Math.max(18, t.my - 76); S.show(sigil, [t.cx, y0], 460, { r: 21, flat: .36, ramp: T, n: 6 }); snd('levitate', u, { rate: 1.5, v: .6 }); converge(S, () => [t.cx, y0], 120, { ramp: T, r: [10, 28], n: 2 }); await S.wait(140 * q); snd('ray', t, { rate: 1.3, v: .7 }); stab(S, t.cx, t.my + 4, 90, 300, { len: 130, w: 9, ramp: T, rings: 1 }); await S.wait(34); S.show(shockwave, [t.cx, t.fy], 340, { r: 32, flat: .32, h: 8, ramp: T, w: 4, under: true }); sparks(S, t.cx, t.fy - 6, -90, { ramp: T, n: 12, fan: 130 }); hit({ heavy: .3 }); },
  /** 足元の印から光を噴き上げ、宙へ浮かせる */
  async seal(S, u, t, hit, q, last, n, c) { await tome(S, u, c, 90 * q, 1.6); u.pose = 'summon'; S.show(sigil, [t.cx, t.fy + 1], 560, { r: 20 + t.w * .25, ramp: T, under: true, n: 8 }); snd('chant', u, { rate: 1.7, v: .6 }); await S.wait(120 * q); S.show(pillar, [t.cx, t.fy], 380, { w: 12 + t.w * .2, ramp: T }); if (last) S.dust(t.cx, t.fy, 6); else launch(S, t, 24, { ramp: T, ms: 140 }); snd('ray', t, { rate: 1.1, v: .7 }); sparks(S, t.cx, t.fy - 6, -90, { ramp: T, n: 13, fan: 70, v: [90, 220] }); hit({ heavy: .3 }); },
  /** 全ての頁を放って敵を囲み、三重の印で押し潰す */
  async end(S, u, t, hit, q, last, n, c) {
    const X = t.cx, Y = t.my - 2, m = 5 + n * 2; u.pose = 'summon'; S.to(S, { dim: .3 }, 120); if (n > 2) S.near(X, Y, 1.08 + n * .02, 220); snd('petal', u, { rate: 1 }); snd('chant', u, { rate: 1.3, v: .7 }); hoist(S, t, 22, 200); const f = book(u), D = 330 * q + 60;
    S.show((g, a, b, k, o, s) => { for (let i = 0; i < m; i++) { const e = ease.out(clamp(s / 200 - i * .05)), w = i / m * 6.283 + s / 150, r = 40 * (1 - ease.in3(clamp((s - D * .72) / (D * .28)))) + 3; leafPage(g, f[0] + (X + Math.cos(w) * r - f[0]) * e, f[1] + (Y + Math.sin(w) * r * .45 - f[1]) * e - Math.sin(e * 3.14) * 16, s / 70 + i, 1.15); } }, [0, 0], D);
    [[t.fy + 1, 30, 0], [Y, 24, 60], [Y - 34, 18, 120]].forEach(([y, r, d]) => S.show(sigil, [X, y], D + 60 - d, { r: r + n * 2, flat: .34, ramp: T, n: 8, delay: d, under: y > t.my + 6 })); converge(S, () => [X, Y], D * .6, { ramp: T, r: [30, 70], n: 3 }); await S.wait(D - 40); u.pose = 'strike'; S.show(star, book(u), 200, { r: 16, points: 6, ramp: T }); snd('gleam', u, { rate: 1.2 }); await S.wait(56);
    if (n > 3) still(S, u, X, Y, { tone: '#8a5a14', color: '#e8b04a', draw: (g) => { claws(g, X, Y, .3, { r: 96, n: 4, ramp: T, a: 124 }); clout(g, X, Y, .26, { r: 44, n: 16, ramp: T, bias: .05 }); } });
    S.show(claws, [X, Y], 420, { r: 54 + n * 9, n: 4, ramp: T, a: 124 }); bang(S, X, Y, 28 + n * 4, { ramp: T, n: 16, bias: .05, ms: 340 }); S.show(shockwave, [X, t.fy], 460, { r: 40 + n * 10, h: 14, flat: .32, ramp: T, w: 5, under: true }); S.show(pillar, [X, t.fy], 420, { w: 18 + n * 4, ramp: T }); for (let i = 0; i < 6 + n * 2; i++) { const a = rnd(0, 6.283), v = rnd(60, 170); toss(S, [X, Y], [X + Math.cos(a) * v * .6, Y + Math.sin(a) * v * .3 + 16], rnd(420, 720), 14, (g, x, y, k, s) => { g.globalAlpha *= 1 - k; leafPage(g, x, y, s / 60 + i, .9); }); } S.burst(X, Y, 12 + n * 4, { v: [60, 210], drag: 2, size: [1.5, 3], ms: [320, 700], ramp: T }); S.shake(2 + n * .9); snd('growl', t, { rate: 1.1, v: .8 }); snd('blast', t, { rate: 1.4, v: .7 }); if (n > 3) S.light('#fff0c0', .32, 140); hit({ heavy: .5 + n * .17 }); hoist(S, t, 0, 180, ease.in); lift(S); await S.wait(110);
  },
};

/* ---- 双剣士。左右の刃、挟み斬り、回転、分身からの十字 ---- */
const P = RAMP.pink;
export const both = (u, a, b, pose) => { u.pose = pose; u.wa = a; u.wa2 = b; };
/** 片手を振り抜く。k が 0 なら右手、1 なら左手 */
export async function side(S, u, t, k, { back = 50, down = 46, r = 28, step = 4, ramp = P } = {}) { const d = u.flip; both(u, k ? -40 : 68, k ? 68 : -40, 'ready'); S.to(u, { lean: k ? .02 : -.1, ax: u.ax + (back ? 3 * d : 0) }, back || 1); if (back) await S.wait(back); snd('swing', u, { rate: 1.25 + k * .15 }); u.pose = k ? 'slash2' : 'strike'; S.to(u, k ? { wa2: -124, wa: 24, lean: .12, ax: u.ax - step * d } : { wa: -124, wa2: 24, lean: .18, ax: u.ax - step * d }, down * 1.5, ease.out); await S.wait(down * .7); const x = t.cx + 3 * d, y = t.my; sweep(S, u, x + 7 * d, y, 270, k ? { r, from: 118, to: 286, w: .5, ramp } : { r, from: -58, to: -236, w: .5, ramp }); sparks(S, x, y, d > 0 ? (k ? -140 : 150) : (k ? -40 : 30), { ramp, n: 7 }); }
const TWIN = {
  /** 右、左と続けて斬り、十字を刻む */
  async cross(S, u, t, hit, q, last, n, c) { await side(S, u, t, 0, { back: 56 * q, down: 40 }); if (c.count > 1) hit({}); await S.wait(16); await side(S, u, t, 1, { back: 0, down: 40 }); S.show(crossed, [t.cx, t.my], 260, { len: 58, w: 4, ramp: P }); hit({ heavy: .2 }); },
  /** 交差させた両の刃を、鋏のように開く */
  async shears(S, u, t, hit, q) { const d = u.flip; both(u, -60, -124, 'cross'); S.to(u, { lean: -.12, sy: .92, ax: u.ax + 6 * d }, 64 * q); glint(S, u, 12, { r: 9, ramp: P }); await S.wait(70 * q); snd('swing', u, { rate: 1.2 }); snd('slice', u, { rate: 1.3, v: .6 }); u.pose = 'strike'; S.to(u, { wa: -150, wa2: -40, lean: .2, sy: 1, ax: u.ax - 9 * d }, 60, ease.out); await S.wait(32); sweep(S, u, t.cx + 11 * d, t.my + 2, 300, { r: 36, from: -10, to: -170, w: .42, flat: .7, ramp: P }); sweep(S, u, t.cx + 11 * d, t.my - 2, 300, { r: 36, from: 10, to: 170, w: .42, flat: .7, ramp: P }); line(S, t.cx - 4 * d, t.my, 180, 220, { len: 66, w: 3, ramp: P }); sparks(S, t.cx, t.my, d > 0 ? 180 : 0, { ramp: P, n: 12 }); hit({ heavy: .3 }); },
  /** 独楽のように回りながら、敵の脇を斬り抜ける */
  async spin(S, u, t, hit, q) { const s = -u.flip; both(u, -96, -84, 'strike'); S.to(u, { sy: .9 }, 44 * q); await S.wait(46 * q); u.sy = 1; snd('spin', u, { rate: 1.5 }); whirling(S, u, 170 * q, { n: 1.5, side: u.flip }); u.trail = true; for (const i of [0, 1]) S.wait(i * 60).then(() => S.show((g, x, y, k) => fang(g, u.cx, u.my + 1 - i * 5, k, { r: 30, from: i * 180, to: i * 180 - 290, flat: .34, w: .5, ramp: P }), [0, 0], 240)); const [x, y] = post(t, s, 4); S.wait(74 * q).then(() => { line(S, t.cx, t.my + 2, 176, 250, { len: 84, w: 3.4, ramp: P }); line(S, t.cx, t.my - 5, 188, 240, { len: 70, w: 2.4, ramp: P, delay: 20 }); sparks(S, t.cx, t.my, s < 0 ? 180 : 0, { ramp: P, n: 13 }); hit({ heavy: .2 }); }); await go(S, u, x, y, 168 * q, ease.both); u.trail = false; u.flip = s; },
  async right(S, u, t, hit, q) { await side(S, u, t, 0, { back: 58 * q }); hit({ heavy: .1 }); },
  async left(S, u, t, hit, q) { await side(S, u, t, 1, { back: 12 }); hit({ heavy: .1 }); },
  /** 分身と共に四方から駆け抜け、最後に十字を開く */
  async end(S, u, t, hit, q, last, n) {
    const X = t.cx, Y = t.my - 2, s = -u.flip, m = Math.min(6, 1 + n), D = 46 * q + 6; if (n > 2) S.near(X, Y, 1.08 + n * .02, 200); launch(S, t, 14, { ramp: P }); both(u, -96, -84, 'ready'); S.to(u, { sy: .86, ax: u.ax + 5 * u.flip }, 60); glint(S, u, 12, { r: 13, ramp: P }); await S.wait(70); u.sy = 1; u.hide = true; snd('evade', u, { rate: 1.3 }); S.burst(u.cx, u.my, 9, { v: [20, 90], ramp: P });
    for (let i = 0; i < m; i++) { const a = [8, 152, -28, 188, 128, -62][i], c = Math.cos(a * .01745), d = Math.sin(a * .01745), L = 58; S.show((g, x, y, k, o, e) => { const w = ease.both(k), f = -L + 2 * L * w; g.save(); g.globalAlpha *= Math.min(1, (1 - k) * 4) * .85; g.translate(X + c * f, Y + 12 + d * f); g.scale(c > 0 ? -1 : 1, 1); drawChar(g, u.src, 'strike', 0, 0, { t: e, angle: -96, angle2: -84, tone: i % 2 ? '#ffd0e8' : undefined }); g.restore(); }, [0, 0], 130); await S.wait(D); snd('slice', t, { rate: 1.2 + i * .08, v: .75 }); line(S, X, Y, a, 260, { len: 112, w: 3, ramp: P }); sparks(S, X, Y, a, { ramp: P, n: 6, fan: 40 }); }
    await S.wait(30); const [x, y] = post(t, s, 8); Object.assign(u, { ax: x - (u.x + u.dx + u.w / 2), ay: y - u.y, hide: false, flip: -s }); both(u, -150, -40, 'strike'); u.lean = .16; S.dust(u.cx, u.fy, 9);
    if (n > 3) still(S, u, X, Y, { tone: '#7a1c50', color: '#e0609a', draw: (g) => { for (const a of [40, 140]) rip(g, X, Y, .3, { a, len: 230, w: 6, ramp: P }); } });
    S.show(crossed, [X, Y], 360, { len: 74 + n * 10, w: 4 + n * .6, ramp: P, a: 40 }); bang(S, X, Y, 20 + n * 3, { ramp: P, a: 0, ms: 280, bias: .1 }); S.show(ring, [X, Y], 380, { r: 30 + n * 5, ramp: P }); S.burst(X, Y, 10 + n * 3, { kind: 'leaf', v: [40, 170], drag: 2, gy: 40, size: [2.5, 4.5], ms: [420, 900], ramp: P }); sparks(S, X, Y, -90, { ramp: P, n: 8 + n * 3, fan: 330, v: [90, 240] }); S.shake(1.5 + n * .8); hit({ heavy: .4 + n * .16 }); hoist(S, t, 0, 180, ease.in); await S.wait(70); u.pose = 'idle'; u.wa = u.wa2 = 128; u.lean = 0; snd('clang', u, { rate: 1.7, v: .35 });
  },
};

/* ---- リーパー。薙ぎ、引き寄せ、旋回、霧に紛れての背面からの刈り取り ---- */
const raise = async (S, u, ms) => { u.pose = 'reap'; u.wa = 40; S.to(u, { wa: 96, lean: -.15, sy: .93, ax: u.ax + 5 * u.flip }, ms, ease.out); await S.wait(ms); }, mow = async (S, u, { down = 60, to = -128, rate = 1 } = {}) => { snd('reave', u, { rate, v: .9 }); u.pose = 'strike'; S.to(u, { wa: to, lean: .22, sy: 1, ax: u.ax - 8 * u.flip }, down * 1.6, ease.out); await S.wait(down * .7); u.pose = 'harvest'; };
const soul = (S, u, t, k = 1) => { for (let i = 0; i < k; i++) toss(S, [t.cx + rnd(-6, 6), t.my], () => [u.cx, u.my], 360 + i * 60, 18 + i * 8, (g, x, y, q, s) => wisp(g, x, y, .5, { size: 5, ramp: PALE }, s)); };
const SCYTHE = {
  /** 大きく振りかぶり、三日月のひと薙ぎ */
  async reap(S, u, t, hit, q) { const d = u.flip; await raise(S, u, 92 * q); await mow(S, u, { down: 62 }); sweep(S, u, t.cx + 12 * d, t.my - 2, 330, { r: 43, from: -72, to: -258, w: .6, ramp: PALE }); line(S, t.cx - 2 * d, t.my + 3, d > 0 ? 162 : 18, 250, { len: 78, w: 3, ramp: PALE }); sparks(S, t.cx, t.my, d > 0 ? 165 : 15, { ramp: PALE, n: 12, fan: 90 }); hit({ heavy: .5 }); },
  /** 刃を敵の背に掛け、手前へ引き裂く */
  async hook(S, u, t, hit, q) { const d = u.flip; u.pose = 'strike'; u.wa = -60; S.to(u, { wa: -112, lean: .24, ax: u.ax - 9 * d }, 66 * q, ease.out); snd('swing', u, { rate: .9 }); await S.wait(74 * q); S.show(star, [t.cx - (t.w * .3 + 4) * d, t.my - 4], 180, { r: 11, points: 4, ramp: PALE }); snd('clang', u, { rate: 1.5, v: .4 }); await S.wait(34); u.pose = 'reap'; snd('reave', u, { rate: 1.15, v: .8 }); S.to(u, { wa: 60, lean: -.2, ax: u.ax + 19 * d }, 92, ease.out); await S.wait(28); sweep(S, u, t.cx + 4 * d, t.my + 2, 320, { r: 38, from: 212, to: 18, w: .5, flat: .55, ramp: PALE }); line(S, t.cx, t.my, d > 0 ? 6 : 174, 250, { len: 84, w: 3.4, ramp: PALE }); sparks(S, t.cx, t.my, d > 0 ? 0 : 180, { ramp: PALE, n: 13 }); hit({ heavy: .4 }); S.wait(20).then(() => S.to(t, { dx: 9 * d }, 60, ease.out)).then(() => S.to(t, { dx: 0 }, 160)); },
  /** 霧となって背後へ回り、刈り上げる */
  async behind(S, u, t, hit, q) { const s = -u.flip, [x, y] = post(t, s, 5); S.show(mist, [u.cx, u.fy], 420, { w: 46, h: 20, ramp: NETHER }); await blink(S, u, x, y, { side: s, ramp: PALE, ms: 84 * q, name: 'hush' }); S.show(mist, [x, y], 420, { w: 46, h: 20, ramp: NETHER }); u.pose = 'reap'; u.wa = 110; await S.wait(44 * q); snd('reave', u, { rate: 1.25, v: .9 }); u.pose = 'harvest'; S.to(u, { wa: -128, lean: .18 }, 90, ease.out); await S.wait(36); sweep(S, u, t.cx - 9, t.my, 330, { r: 42, from: 112, to: 292, w: .58, ramp: PALE }); sparks(S, t.cx, t.my, -60, { ramp: PALE, n: 13 }); soul(S, u, t); hit({ heavy: .5 }); },
  /** 大鎌を水平に構え、二重に旋回する */
  async wheel(S, u, t, hit, q) { u.pose = 'strike'; u.wa = -92; S.to(u, { sy: .9 }, 40 * q); await S.wait(42 * q); u.sy = 1; snd('spin', u, { rate: .85 }); whirling(S, u, 210 * q, { n: 2, side: u.flip }); S.to(u, { alt: 9 }, 100).then(() => S.to(u, { alt: 0 }, 110, ease.in)); for (const i of [0, 1]) S.show((g, x, y, k) => fang(g, u.cx - 4 * u.flip, u.my + 4 - i * 7, k, { r: 42 - i * 4, from: 60 + i * 170, to: -240 + i * 170, flat: .34, w: .55, ramp: PALE }), [0, 0], 320, { delay: i * 62 }); await S.wait(158 * q); line(S, t.cx, t.my, 176, 240, { len: 86, w: 3.4, ramp: PALE }); sparks(S, t.cx, t.my, u.flip > 0 ? 180 : 0, { ramp: PALE, n: 13 }); hit({ heavy: .4 }); },
  /** 闇に溶け、敵の背後に現れて魂ごと刈り取る */
  async end(S, u, t, hit, q, last, n) {
    const s = -u.flip, X = t.cx, Y = t.my - 2, [x, y] = post(t, s, 9); S.to(S, { dim: .42 }, 120); snd('hush', u, {}); S.show(mist, [u.cx, u.fy], 620, { w: 60, h: 26, ramp: NETHER }); await blink(S, u, x, y, { side: s, ramp: NETHER, ms: 150 * q + 20, alt: 12, name: '' }); S.show(mist, [X, t.fy + 3], 900, { w: 130, h: 30, ramp: NETHER, under: true }); if (n > 2) S.near(X, Y, 1.1 + n * .02, 220);
    u.pose = 'reap'; u.wa = 30; snd('toll', u, { rate: 1.3, v: .6 }); S.to(u, { wa: 104, lean: -.2 }, 190 * q, ease.out); S.show((g, a, b, k) => { for (const i of [-1, 1]) glow(g, u.cx + i * 2 + 3 * s, u.fy - u.alt - 18, 4 + k * 3, '#c0d0ff', 1 - k * .5); }, [0, 0], 230); converge(S, () => S.hand(u, 18), 180 * q, { ramp: PALE, r: [14, 40], n: 2 }); await S.wait(200 * q); glint(S, u, 20, { r: 17, ramp: PALE }); await S.wait(70); await mow(S, u, { down: 52, rate: .85 }); S.to(u, { alt: 0 }, 60);
    if (n > 3) still(S, u, X, Y, { tone: '#181038', color: '#5a48a8', foe: '#c8d4ff', draw: (g) => fang(g, X - 8 * -s, Y - 2, .36, { r: 74, from: s < 0 ? 252 : -72, to: s < 0 ? 440 : -258, w: .5, ramp: PALE }) });
    sweep(S, u, X + 9 * s, Y - 2, 440, { r: 52 + n * 5, from: -72, to: -264, w: .62, ramp: PALE }); line(S, X, Y, s > 0 ? 160 : 20, 380, { len: 110 + n * 14, w: 3 + n * .3, ramp: PALE, split: 4 }); bang(S, X, Y, 16 + n * 3, { ramp: PALE, a: s > 0 ? 180 : 0, ms: 260 }); sparks(S, X, Y, s > 0 ? 170 : 10, { ramp: PALE, n: 10 + n * 4, fan: 120, v: [90, 250] }); quake(S, X, t.fy, .2 + n * .12, { ramp: NETHER, n: 5 + n }); soul(S, u, t, n); S.shake(2 + n * .8); if (n > 3) S.light('#c8d4ff', .26, 130); hit({ heavy: .6 + n * .17 }); lift(S); await S.wait(110);
  },
};
export { SCYTHE as REAPS, raise, mow, soul };
export const ARMS = {
  archer: { far: true, enter: async () => {}, gap: 60, solo: [BOW.shot, BOW.hop, BOW.slide], head: [BOW.shot], mid: [BOW.hop, BOW.slide], end: BOW.end },
  summoner: { far: true, enter: async () => {}, gap: 60, solo: [TOME.cards, TOME.claw, TOME.sky], head: [TOME.cards], mid: [TOME.claw, TOME.seal, TOME.sky], end: TOME.end },
  dual: { ramp: P, gap: 58, solo: [TWIN.cross, TWIN.shears, TWIN.spin], duo: [TWIN.cross, TWIN.shears, TWIN.spin], head: [TWIN.right], mid: [TWIN.left, TWIN.spin, TWIN.shears], end: TWIN.end },
  reaper: { ramp: PALE, solo: [SCYTHE.reap, SCYTHE.hook, SCYTHE.behind], head: [SCYTHE.reap], mid: [SCYTHE.hook, SCYTHE.wheel, SCYTHE.behind], end: SCYTHE.end },
};
