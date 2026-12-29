// 味方の通常攻撃。1回だけの攻撃は、行動のたびに型が変わる。ブーストなどで回数が増えると、つなぎの技と止めの一撃を含む連続技になる
import { RAMP, ease, glow, star, ring, orb, pillar, barrier, whirl, drawPic } from './effects.js';
import { link } from './arts.js';
import { shockwave } from './arts-epic.js';
import { sigil } from './arts-hunt.js';
import { fang, rip, clout, coil, wake, scar } from './arts-edge.js';
import { snd, rnd, reach, rush, lift } from './motion.js';
import { pace, post, slip, hew, sweep, line, stab, sparks, bang, launch, hoist, leap, quake, still, turnOf, glint, whirling, blink, converge, rest } from './combo-kit.js';
import { ARMS } from './combo-arms.js';


/** 技の並び。head は入りの型、mid はつなぎ、end は止め。命中の回数から、使用する技を決める */
const plan = (n, u, { solo, head, mid, end }) => (n < 2 ? [solo[turnOf(u, solo.length)]] : n < 3 ? [head[0], end] : [head[0], ...Array.from({ length: n - 2 }, (_, i) => mid[i % mid.length]), end]);
/** 対象が変わった場合に、間合いを詰め直す */
const meet = async (S, u, c, i, { far, ramp = RAMP.cut }) => { const t = c.target(i); if (i && t !== c.target(i - 1)) { const p = c.target(i - 1); if (p?.alt > 0) hoist(S, p, 0, 140, ease.in); if (!far) await slip(S, u, t, 110, { ramp, alt: 0 }); } return t; };

/* ---- 剣士。袈裟斬りから打ち上げ、すれ違い、兜割り ---- */
const SWORD = {
  /** 踏み込んで、右上から斬り下ろす */
  async cleave(S, u, t, hit, q) { const x = t.cx + 6, y = t.my; await hew(S, u, 84, -122, { back: 62 * q, step: 8 }); sweep(S, u, x + 5, y, 330, { r: 38, from: -66, to: -244, w: .6 }); sparks(S, x - 8, y + 4, 150, { n: 12 }); hit({ heavy: .3 }); },
  /** 沈み込んで、下から斬り上げる。敵が浮き上がる */
  async rise(S, u, t, hit, q, last) { const x = t.cx + 6, y = t.my, d = u.flip; u.sy = .9; await hew(S, u, -158, 26, { back: 58 * q, lean: -.12, step: 5, sink: .86, alt: 13, rate: 1.12 }); sweep(S, u, x + 5, y - 2, 330, { r: 38, from: 122, to: 292, w: .6 }); if (last) hoist(S, t, 9, 90).then(() => hoist(S, t, 0, 130, ease.in)); else launch(S, t, 24); sparks(S, x - 6, y - 8, d > 0 ? -115 : -65, { n: 12 }); hit({ heavy: .3 }); S.wait(70).then(() => S.to(u, { alt: 0 }, 120, ease.in)); },
  /** 体を回し、横一文字に薙ぐ */
  async round(S, u, t, hit, q) { const x = t.cx, y = t.my; u.pose = 'ready'; u.wa = 60; S.to(u, { sy: .92 }, 50 * q); await S.wait(50 * q); snd('spin', u, { rate: 1.3 }); u.pose = 'slash2'; u.wa = -88; u.sy = 1; whirling(S, u, 150, { side: 1 }); S.to(u, { ax: u.ax - 9 }, 150, ease.out); S.show(fang, [u.cx - 9, u.my + 2], 360, { r: 42, from: 40, to: -230, flat: .34, w: .6, delay: 20 }); await S.wait(105); sparks(S, x - 6, y, 180, { n: 12 }); line(S, x - 2, y, 178, 240, { len: 70, w: 3 }); hit({ heavy: .3 }); },
  /** 敵の脇を駆け抜ける。通り過ぎた後に、一閃が開く */
  async pass(S, u, t, hit, q) { const s = -u.flip, y = t.my; u.pose = 'ready'; u.wa = 74; S.to(u, { sy: .9, lean: -.16, ax: u.ax + 5 * u.flip }, 50 * q); await S.wait(56 * q); u.sy = 1; u.wa = -96; await slip(S, u, t, 74, { side: s, gap: 5, pose: 'strike', ramp: RAMP.cut, w: 9, turn: false, name: 'sweep', alt: t.alt * .45, e: ease.out }); line(S, t.cx, t.my, s > 0 ? 10 : -10, 320, { len: 104 + t.w * .3, w: 4 }); sparks(S, t.cx, t.my, s < 0 ? 195 : -15, { n: 14, fan: 50 }); hit({ heavy: .3 }); await S.wait(26); u.flip = s; },
  /** 高く跳び、真上から叩き割る */
  async end(S, u, t, hit, q, last, n) {
    const [x, y] = post(t, 1, -3), k = Math.min(1.3, .3 + n * .25); if (n > 2) S.near(t.cx, t.my - 8, 1.1 + n * .02, 200); leap(S, u, x + 3, y, 46 + n * 5, 185 * q + 30, { pose: 'win', wa: 40 }); S.wait(60).then(() => { u.flip = 1; S.to(u, { wa: 74 }, 100); }); await S.wait(165 * q + 34); glint(S, u, 15, { r: 12 }); await S.wait(50);
    snd('sweep', u, { rate: 1.2 }); u.pose = 'strike'; S.to(u, { alt: 0, wa: -132, lean: .26 }, 74, ease.in); hoist(S, t, 0, 74, ease.in); await S.wait(56); const X = t.cx + 4, Y = t.fy - t.tall * .42;
    if (n > 3) still(S, u, X, Y, { draw: (g) => { fang(g, X + 10, Y - 4, .34, { r: 60, from: -100, to: -262, w: .5 }); rip(g, X - 2, Y, .3, { a: 103, len: 210, w: 5 }); } });
    sweep(S, u, X + 9, Y - 4, 420, { r: 44 + n * 3, from: -96, to: -264, w: .66 }); line(S, X - 3, Y, 103, 380, { len: 92 + n * 12, w: 3 + n * .3, split: 4 }); quake(S, X - 4, t.fy, k, { ramp: RAMP.cut }); sparks(S, X - 4, Y, 180, { n: 12 + n * 3, fan: 200 }); if (n > 3) S.light('#d8fff0', .3, 130); hit({ heavy: .5 + n * .16 }); await S.wait(60);
  },
};

/* ---- 盾兵。盾の体当たり、回し槌、突き上げ、跳躍からの大槌 ---- */
const G = RAMP.guard, B = RAMP.bash;
export const MACE = {
  /** 小さく跳び、体重を乗せて槌を落とす */
  async hop(S, u, t, hit, q) { u.pose = 'ready'; u.wa = 60; S.to(u, { sy: .86, sx: 1.08 }, 60); await S.wait(66 * q); snd('leap', u, { rate: 1, v: .7 }); S.to(u, { sy: 1.06, sx: 1, alt: 24, wa: 88, lean: -.16 }, 110, ease.out); await S.wait(112); snd('swing', u, { rate: .75 }); u.pose = 'strike'; S.to(u, { alt: 0, wa: -124, lean: .24, sy: 1, ax: u.ax - 9 }, 70, ease.in); await S.wait(58); const x = t.cx + 2, y = t.fy - t.tall * .36; sweep(S, u, x + 12, y - 4, 280, { r: 32, from: -84, to: -236, w: .7, ramp: B }); bang(S, x - 4, y, 27, { a: 150 }); quake(S, x - 2, t.fy, .15, { n: 6 }); hit({ heavy: .7 }); },
  /** 盾を前に構え、体ごとぶつかる */
  async ram(S, u, t, hit, q) { const d = u.flip; u.bare = true; u.pose = 'guard'; S.to(u, { ax: u.ax + 11 * d, lean: -.12, sy: .92 }, 70 * q); S.show(barrier, u, 190, { r: 14 }); await S.wait(80 * q); snd('dash', u, { rate: .9 }); u.trail = true; await S.to(u, { ax: u.ax - 21 * d, lean: .28, sy: 1 }, 62, ease.in); u.trail = false; const x = t.cx + 5 * d, y = t.my + 2; bang(S, x, y, 31, { a: d > 0 ? 180 : 0, ramp: G, n: 13 }); S.show(shockwave, [x, y], 260, { r: 30, flat: 1.15, h: 0, ramp: G, w: 4 }); sparks(S, x, y, d > 0 ? 180 : 0, { ramp: G, n: 13, fan: 110 }); snd('clang', u, { rate: .8, v: .8 }); hit({ heavy: .7 }); S.wait(110).then(() => { u.bare = false; }); },
  /** 槌の重さに身を預け、ひと回りして打ち抜く */
  async round(S, u, t, hit, q) { u.bare = false; u.pose = 'ready'; u.wa = 70; S.to(u, { sy: .92, lean: -.1 }, 60 * q); await S.wait(64 * q); u.sy = 1; u.pose = 'slash2'; u.wa = -92; snd('spin', u, { rate: .95 }); whirling(S, u, 190, { side: 1 }); S.to(u, { ax: u.ax - 8 * u.flip }, 190); S.show(fang, [u.cx - 8, u.my + 3], 400, { r: 40, from: 30, to: -240, flat: .36, w: .75, ramp: B, delay: 20 }); await S.wait(138); bang(S, t.cx + 2, t.my + 2, 30, { a: 180 }); sparks(S, t.cx, t.my, 180, { ramp: B, n: 13 }); S.dust(u.cx, u.fy, 8); hit({ heavy: .7 }); },
  /** 沈み込み、盾の縁で真上へ突き上げる */
  async upper(S, u, t, hit, q) { const d = u.flip; u.bare = true; u.pose = 'kneel'; S.to(u, { sy: .84, ax: u.ax - 5 * d }, 64 * q); await S.wait(70 * q); u.pose = 'guard'; snd('leap', u, { rate: .8 }); S.to(u, { alt: 26, sy: 1.08, lean: -.2 }, 100, ease.out); await S.wait(46); launch(S, t, 34, { ramp: G, ms: 150 }); bang(S, t.cx + 5 * d, t.my + 2, 30, { a: -90, ramp: G }); sparks(S, t.cx + 5 * d, t.my, -90, { ramp: G, n: 14 }); snd('clang', u, { rate: 1.1, v: .7 }); hit({ heavy: .7 }); await S.wait(90); S.to(u, { alt: 0, sy: 1, lean: 0 }, 110, ease.in).then(() => { u.bare = false; }); },
  /** 高く跳び、大地ごと打ち砕く */
  async end(S, u, t, hit, q, last, n) {
    const [x, y] = post(t, 1, -1), k = Math.min(1.5, .4 + n * .28); u.bare = false; if (n > 2) S.near(t.cx, t.fy - 24, 1.1 + n * .02, 220); leap(S, u, x + 6, y, 58 + n * 5, 220 * q + 30, { pose: 'win', wa: 20 }); S.wait(80).then(() => { u.flip = 1; S.to(u, { wa: 96, lean: -.24 }, 120); }); converge(S, () => S.hand(u, 17), 200 * q, { ramp: B, r: [16, 40], n: 2 }); await S.wait(200 * q + 40); glint(S, u, 17, { r: 15, ramp: B, name: 'brace' }); await S.wait(66);
    snd('fall', u, { rate: 1.7, v: .7 }); u.trail = true; u.pose = 'strike'; S.to(u, { alt: 0, wa: -128, lean: .3 }, 82, ease.in3); hoist(S, t, 0, 82, ease.in); await S.wait(70); const X = t.cx + 2, Y = t.fy - t.tall * .3;
    if (n > 3) still(S, u, X, Y, { tone: '#7a4a12', color: '#d89a3a', draw: (g) => { fang(g, X + 14, Y - 8, .34, { r: 62, from: -88, to: -250, w: .5, ramp: B }); clout(g, X - 2, Y, .26, { r: 56, a: -90, n: 15, bias: .35 }); } });
    sweep(S, u, X + 13, Y - 8, 340, { r: 44 + n * 3, from: -84, to: -250, w: .75, ramp: B }); bang(S, X - 2, Y, 32 + n * 5, { a: -90, n: 15, bias: .35, ms: 360 }); quake(S, X - 2, t.fy, k, { n: 7 + n }); for (const a of [176, 8, 152]) S.show(scar, [X, t.fy + 2], 760, { a, len: 46 + n * 14, seed: a % 7 }); snd('quake', t, { rate: 1.1, v: .7 }); if (n > 3) S.light('#ffe0a0', .3, 130); hit({ heavy: .8 + n * .18 }); u.trail = false; await S.wait(90);
  },
};

/* ---- 術師。瞬間移動で敵を囲み、刻んだ印を結んで爆発させる ---- */
const V = ['#ffffff', '#ecd0ff', '#b070f8', '#5426a0'], rune = (S, u, x, y, r = 13, ms = 900) => S.show(sigil, [x, y], ms, { r, ramp: V, flat: .9, n: 6, id: `rune${u.i}` });
const STAFF = {
  /** 杖の先に星を灯し、斜めに打ち据える */
  async strike(S, u, t, hit, q, last, n, c) { await hew(S, u, 76, -112, { back: 66 * q, step: 6, rate: 1.25 }); const x = t.cx + 2, y = t.my - 2; sweep(S, u, x + 8, y + 1, 300, { r: 30, from: -70, to: -230, w: .5, ramp: V }); rune(S, u, x - 4, y, 15, n > 1 ? 1500 : 420); (c.runes ||= []).push([x - 4, y]); S.show(star, [x - 4, y], 260, { r: 17, points: 6, ramp: V }); sparks(S, x - 4, y, 170, { ramp: V, n: 11, fan: 130 }); snd('spark', t, { rate: 1.3, v: .6 }); hit({ heavy: .2 }); },
  /** 杖を突き出し、至近の距離から光の槍を通す */
  async point(S, u, t, hit, q, last, n, c) { const d = u.flip; u.pose = 'ready'; u.wa = -70; S.to(u, { ax: u.ax + 8 * d, lean: -.1 }, 70 * q); converge(S, () => S.hand(u, 16), 80, { ramp: V, r: [10, 26], n: 2 }); await S.wait(82 * q); u.pose = 'strike'; u.wa = -88; S.to(u, { ax: u.ax - 9 * d, lean: .16 }, 60, ease.out); snd('beam', u, { rate: 1.9, v: .5 }); await S.wait(24); const x = t.cx + 4 * d, y = t.my - 1; stab(S, x - 14 * d, y, d > 0 ? 180 : 0, 300, { len: 96, w: 7, ramp: V }); S.show(ring, [x + 8 * d, y], 260, { r: 15, flat: 2.2, ramp: V }); rune(S, u, x, y, 14, n > 1 ? 1200 : 360); (c.runes ||= []).push([x, y]); sparks(S, x, y, d > 0 ? 180 : 0, { ramp: V, n: 13, fan: 60 }); hit({ heavy: .2 }); },
  /** 杖を頭上で回し、足元から光を噴き上げる */
  async twirl(S, u, t, hit, q, last, n, c) { u.pose = 'summon'; const t0 = S.T; S.during(190, () => { u.wa = (S.T - t0) * 2.6; }); S.show(whirl, [u.cx - 4, u.fy - 26], 210, { r: 15, ramp: V }); snd('spin', u, { rate: 1.5, v: .7 }); S.show(sigil, [t.cx, t.fy], 460, { r: 17 + t.w * .2, ramp: V, under: true }); await S.wait(170 * q); u.pose = 'strike'; u.wa = -96; S.show(coil, [t.cx, t.fy], 420, { r: 12 + t.w * .22, h: t.tall + 22, n: 2.4, w: 6, ramp: V }); S.show(pillar, [t.cx, t.fy], 380, { w: 8 + t.w * .14, ramp: V }); snd('ray', t, { rate: 1.5, v: .6 }); (c.runes ||= []).push([t.cx, t.fy - 4]); sparks(S, t.cx, t.fy - 6, -90, { ramp: V, n: 13, v: [90, 220] }); if (last) hoist(S, t, 8, 90).then(() => hoist(S, t, 0, 130, ease.in)); else hoist(S, t, 14, 110); hit({ heavy: .2 }); },
  /** 姿を消し、反対側から打つ */
  async cross(S, u, t, hit, q, last, n, c) { const s = -u.flip, [x, y] = post(t, s, 2); await blink(S, u, x, y, { side: s, ramp: V, ms: 56 * q }); u.pose = 'ready'; await STAFF.point(S, u, t, hit, q * .8, last, n, c); },
  /** 頭上へ現れ、光の球を落とす */
  async above(S, u, t, hit, q, last, n, c) { await blink(S, u, t.cx + 16, t.fy + 1, { alt: Math.min(74, t.tall + 26), side: 1, ramp: V, ms: 60 * q }); u.pose = 'cast'; u.wa = -40; snd('gather', u, { rate: 1.8, v: .5 }); S.show((g, x, y, k, o, s) => orb(g, u.cx - 12, u.fy - u.alt - 14, k * 1.4, { r: 6, ramp: V }, s), u, 90); await S.wait(90 * q); u.pose = 'strike'; u.wa = -110; S.show(wake, [u.cx - 12, u.fy - u.alt - 12], 220, { x1: t.cx, y1: t.my, w: 7, ramp: V }); await S.wait(50); bang(S, t.cx, t.my, 25, { ramp: V, a: 90 }); rune(S, u, t.cx, t.my - 6, 15, 1000); (c.runes ||= []).push([t.cx, t.my - 6]); hit({ heavy: .3 }); },
  /** 間合いを取って指を鳴らし、刻んだ印をまとめて爆発させる */
  async end(S, u, t, hit, q, last, n, c) {
    const x = Math.min(236, t.cx + t.w * .4 + 54), P = c.runes || [], X = t.cx, Y = t.my - 2; await blink(S, u, x, t.fy + 1, { side: 1, ramp: V, ms: 60 }); u.pose = 'cast'; u.wa = 0; if (n > 2) S.near(X, Y, 1.08 + n * .02, 220); S.to(S, { dim: .3 }, 120); snd('chant', u, { rate: 1.5, v: .7 }); hoist(S, t, 20, 160);
    S.show(sigil, [X, t.fy + 1], 640, { r: 26 + n * 4, ramp: V, under: true, n: 8 }); S.show((g, a, b, k, o, s) => { const l = [...P, ...P.length < 3 ? [[X - 24, Y + 14], [X + 24, Y + 14], [X, Y - 26]] : []]; l.forEach((p, i) => { const r = l[(i + 1) % l.length], h = Math.min(1, k * 2.4); link(g, p[0], p[1], .3, { x1: p[0] + (r[0] - p[0]) * h, y1: p[1] + (r[1] - p[1]) * h, w: 2, ramp: V }, s); }); }, [0, 0], 250); converge(S, () => [X, Y], 200, { ramp: V, r: [30, 70], n: 3 }); await S.wait(210 * q + 30); u.pose = 'strike'; u.wa = -92; glint(S, u, 16, { r: 14, ramp: V, name: 'gleam' }); await S.wait(50); S.fx = S.fx.filter((e) => e.o.id !== `rune${u.i}`);
    if (n > 3) still(S, u, X, Y, { tone: '#4a1c90', color: '#9a5ce8', draw: (g) => { clout(g, X, Y, .28, { r: 66, n: 16, ramp: V, bias: .1 }); } });
    bang(S, X, Y, 34 + n * 5, { ramp: V, n: 16, bias: .1, ms: 380 }); S.show(shockwave, [X, Y], 420, { r: 40 + n * 9, flat: .9, h: 0, ramp: V, w: 5 }); S.show(shockwave, [X, t.fy], 460, { r: 44 + n * 10, h: 14, flat: .32, ramp: V, w: 5, under: true }); S.burst(X, Y, 16 + n * 5, { v: [70, 230], drag: 2, size: [1.5, 3.5], ms: [360, 760], ramp: V }); S.shake(2 + n); snd('blast', t, { rate: 1.3, v: .8 }); if (n > 3) S.light('#e0c0ff', .32, 140); hit({ heavy: .5 + n * .18 }); hoist(S, t, 0, 180, ease.in); lift(S); await S.wait(110);
  },
};

/* ---- 薬師。短剣の突き、薬瓶、回転斬り。止めは、投げ上げた薬瓶をまとめて貫く ---- */
const L = RAMP.heal, FL = [RAMP.poison, RAMP.pink, RAMP.sky, RAMP.gold], vial = (g, x, y, a, ramp) => { glow(g, x, y, 9, ramp[2], .8); drawPic(g, 'bottle', x, y, a); };
const KNIFE = {
  /** 腰を落とし、素早く2度突く */
  async thrust(S, u, t, hit, q) { const d = u.flip, a = d > 0 ? 180 : 0; u.pose = 'ready'; u.wa = -90; S.to(u, { ax: u.ax + 8 * d, lean: -.12, sy: .93 }, 60 * q); await S.wait(66 * q); u.sy = 1; for (const k of [0, 1]) { snd('swing', u, { rate: 1.35 + k * .2, v: .8 }); u.pose = 'strike'; u.wa = -90 + k * 14; S.to(u, { ax: u.ax - 9 * d, lean: .22 }, 40, ease.out); await S.wait(30); stab(S, t.cx - 4 * d, t.my + (k ? -7 : 4), a + (k ? 7 : -4) * d, 230, { len: 62, w: 4.5, ramp: k ? L : RAMP.cut }); if (k) break; await S.to(u, { ax: u.ax + 6 * d }, 40); } sparks(S, t.cx, t.my, a, { n: 12, fan: 60, ramp: L }); hit({ heavy: .15 }); },
  /** 葉を散らして回り、薙ぎ払う */
  async whirl(S, u, t, hit, q) { u.pose = 'leap'; snd('evade', u, { rate: 1.3, v: .7 }); S.to(u, { alt: 11 }, 80).then(() => S.to(u, { alt: 0 }, 100, ease.in)); whirling(S, u, 170 * q, { side: u.flip }); S.during(170, () => { for (let i = 0; i < 2; i++) S.grain({ kind: 'leaf', x: u.cx + rnd(-10, 10), y: u.my + rnd(-8, 8), vx: rnd(-70, 40), vy: rnd(-50, 20), size: rnd(3, 5), end: 1.5, ms: rnd(320, 560), ramp: L }); }); await S.wait(110 * q); snd('swing', u, { rate: 1.4 }); u.pose = 'slash2'; u.wa = -100; S.show(fang, [u.cx - 8 * u.flip, u.my + 1], 340, { r: 36, from: u.flip > 0 ? 40 : 140, to: u.flip > 0 ? -220 : 400, flat: .4, w: .5, ramp: L }); await S.wait(56 * q); line(S, t.cx, t.my, 172, 230, { len: 64, w: 2.5, ramp: L }); sparks(S, t.cx, t.my, 180, { ramp: L, n: 9 }); hit({ heavy: .15 }); },
  /** 薬瓶を目前で放り、柄で打ち砕く */
  async flask(S, u, t, hit, q) { const d = u.flip, R = FL[turnOf(u, FL.length)], x = t.cx + (t.w * .3 + 3) * d, y0 = u.fy - 12, p = { y: 0 }; u.pose = 'summon'; u.wa = 30; snd('cork', u, { rate: 1.3, v: .7 }); S.to(p, { y: 24 }, 70 * q, ease.out).then(() => S.to(p, { y: 5 }, 60 * q, ease.in)); let on = true; S.show((g, a, b, k, o, s) => { if (on) vial(g, x + 3, y0 - p.y, s / 40, R); }, [0, 0], 260); await S.wait(112 * q); u.pose = 'strike'; u.wa = -96; S.to(u, { ax: u.ax - 7 * d, lean: .2 }, 40); snd('swing', u, { rate: 1.3 }); await S.wait(22); on = false; snd('glass', t, { v: .8, rate: 1.1 }); S.burst(x, t.my, 12, { a: d > 0 ? 180 : 0, fan: 120, v: [60, 170], gy: 260, size: [1, 2.5], ramp: G }); bang(S, t.cx + 3 * d, t.my, 25, { ramp: R, a: d > 0 ? 180 : 0 }); S.burst(t.cx, t.my, 12, { kind: 'bubble', v: [20, 80], drag: 2, gy: -40, size: [1.5, 3.5], ms: [360, 720], ramp: R }); hit({ heavy: .2 }); },
  /** 三色の薬瓶を投げ上げ、跳んですれ違いざまに貫く */
  async end(S, u, t, hit, q, last, n) {
    const s = -u.flip, m = Math.min(4, n + 1), X = t.cx, Y = t.my - 4, on = { v: true }; if (n > 2) S.near(X, Y, 1.08 + n * .02, 200); u.pose = 'summon'; u.wa = 20; S.to(u, { ax: u.ax + 8 * u.flip, lean: -.14 }, 80); snd('cork', u, { rate: 1.2 }); launch(S, t, 16, { ramp: L });
    S.show((g, a, b, k, o, w) => { if (!on.v) return; for (let i = 0; i < m; i++) { const r = Math.min(1, w / (170 * q + 40)), e = ease.out(r); vial(g, u.cx + (X + (i - (m - 1) / 2) * 17 - u.cx) * e, u.my + (Y - 8 - (i % 2) * 11 - u.my) * e - Math.sin(r * 3.14) * 20, w / 60 + i, FL[i % 4]); } }, [0, 0], 900); await S.wait(190 * q + 50); u.pose = 'ready'; u.wa = -90; S.to(u, { sy: .86, lean: .1 }, 60); glint(S, u, 10, { r: 11, ramp: L }); await S.wait(74); u.sy = 1; await slip(S, u, t, 84, { side: s, gap: 12, pose: 'strike', ramp: L, w: 8, turn: false, name: 'sweep', e: ease.out }); on.v = false;
    if (n > 3) still(S, u, X, Y, { tone: '#1c6a3c', color: '#5cc070', draw: (g) => { rip(g, X, Y, .3, { a: 0, len: 250, w: 5, ramp: L }); for (let i = 0; i < m; i++) clout(g, X + (i - (m - 1) / 2) * 24, Y - (i % 2) * 12, .3, { r: 27, ramp: FL[i % 4], seed: i, bias: .1 }); } });
    line(S, X, Y, s > 0 ? 6 : -6, 340, { len: 120 + n * 12, w: 3.4, ramp: L }); snd('glass', t, { v: .9 }); snd('glass', t, { rate: 1.3, delay: .06 }); for (let i = 0; i < m; i++) { const x = X + (i - (m - 1) / 2) * 17, y = Y - 6 - (i % 2) * 11, R = FL[i % 4]; S.wait(i * 34).then(() => { bang(S, x, y, 19 + n * 2, { ramp: R, bias: .1, ms: 320 }); S.show(ring, [x, y], 380, { r: 24 + n * 3, ramp: R }); S.burst(x, y, 9, { kind: 'bubble', v: [30, 130], drag: 2, gy: -50, size: [1.5, 4], ms: [400, 860], ramp: R }); S.burst(x, y, 7, { v: [60, 180], gy: 300, size: [1, 2.5], ramp: G }); }); } S.shake(1 + n); hit({ heavy: .4 + n * .16 }); await S.wait(50); u.flip = s; hoist(S, t, 0, 180, ease.in); await S.wait(70);
  },
};
/** 術師は、駆け寄らずに瞬間移動で間合いに入る */
const enter = async (S, u, t, c) => { const [x, y] = post(t, 1, 2); u.pose = 'cast'; await S.to(u, { ax: -6 }, 50); await blink(S, u, x, y, { ramp: V, ms: 70 }); };
const BOOK = {
  swordsman: { solo: [SWORD.cleave, SWORD.rise, SWORD.round], head: [SWORD.cleave], mid: [SWORD.rise, SWORD.pass], end: SWORD.end },
  guard: { solo: [MACE.hop, MACE.ram, MACE.round], head: [MACE.ram], mid: [MACE.round, MACE.upper], end: MACE.end },
  mage: { enter, ramp: V, solo: [STAFF.strike, STAFF.point, STAFF.twirl], head: [STAFF.strike], mid: [STAFF.cross, STAFF.above], end: STAFF.end },
  healer: { ramp: L, solo: [KNIFE.thrust, KNIFE.whirl, KNIFE.flask], head: [KNIFE.thrust], mid: [KNIFE.flask, KNIFE.whirl], end: KNIFE.end },
  ...ARMS,
};

/** 通常攻撃を再生する */
export async function plain(c) {
  const { S, u } = c, n = c.count, t0 = c.target(), book = BOOK[u.src.job]; if (!t0) return;
  if (book.enter && !(c.chain && Math.hypot(u.ax, u.ay) > 24)) await book.enter(S, u, t0, c); else if (c.chain) { const [x] = reach(u, t0); glint(S, u, 12, { r: 8 }); if (Math.abs(x - u.cx) > 24) await rush(S, u, t0, { ms: 170 }); } else await rush(S, u, t0, { ms: 210 });
  if (n === 2 && book.duo && c.target(1) === t0) { let k = 0; const hit = (o) => { if (k < 2) c.hit(k++, o); }; await book.duo[turnOf(u, book.duo.length)](S, u, t0, hit, 1, true, 1, c); while (k < 2) { await S.wait(64); hit({}); } await S.wait(110); rest(S, u, [t0]); return; }
  const l = plan(n, u, book), q = pace(n), seen = [];
  for (let i = 0; i < n; i++) { const t = await meet(S, u, c, i, book), last = i === n - 1; seen.push(t); let done = false; await l[i](S, u, t, (o) => { if (!done) { done = true; c.hit(i, o); } }, q, last, n, c, i); await S.wait(last ? (n > 1 ? 170 : 120) : (book.gap ?? 88) * q); }
  rest(S, u, seen);
}
