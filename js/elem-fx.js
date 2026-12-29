// 属性ごとの、命中時の効果。装備による追加ダメージ、属性が変化した攻撃、武器に宿した属性の演出で共通に使用する。
// 属性を追加する場合は、ELEM_FX に同名の効果を加える。省略した場合は、elements.js の色を使用した汎用の効果になる。
import { AILS } from './ails.js';
import { ELEMENT } from './elements.js';
import { RAMP, RAD, TAU, ease, clamp, mix, quarter, dot, disc, glow, line, arc, cut, thrust, star, ring, flame, spikes, bolt, cloud, pillar, crackle } from './effects.js';
import { noise } from './gfx.js';
import { paint, fbm, tones } from './paint.js';
import { snd, rnd } from './motion.js';

/* ---- 水、風、地、光、闇の絵。引数の規則は effects.js と同じ ---- */
/** 噴き上がる水。(x, y) は水面の中央 */
export function geyser(g, x, y, t, { h = 34, w = 8, ramp = RAMP.water }, s) {
  const k = ease.out3(clamp(t * 3.4)) * (1 - ease.in(clamp(t * 2 - 1))), H = h * k * 1.1, B = w * 2.1; if (H < 1) return; glow(g, x, y - H * .5, h, ramp[2], .45 * k);
  paint(g, x - B, y - H, B * 2, H + 2, tones(ramp, { steps: 9, fade: .4, top: .95 }), (u, v) => { const p = (H - v) / H, up = clamp(p), n = fbm(u * .22, up * H * .045 + s / 150), m = fbm(u * .55 + 5, up * H * .09 + s / 90), W = w * (.62 + up ** 2 * 1.15 + (n - .5) * .5 * up), q = (u - B) / W, e = 1 - Math.abs(q); if (e <= 0) return 0; return clamp(e * 3) * (.30 + n * .55 + (m - .5) * .8 + .18 * (1 - Math.abs(q))) - up ** 3 * (1.15 - m) * .9; });
  for (let i = 0; i < 16; i++) { const a = (noise(i, 1) - .5) * 2.8, u = (t * 1.6 + noise(i, 2) * .5) % 1, d = w * 3 * u; if (t > .06 && t < .88) dot(g, x + Math.sin(a) * d, y - H * (.75 + .5 * noise(i, 3)) * (1 - (u * 1.5 - .35) ** 2) - 1, 2 * (1 - u) + .25, ramp[i % 3 ? 1 : 0]); }
  for (const [q, d] of [[1, 0], [.6, .15]]) ring(g, x, y, clamp(t * 1.2 - d), { r: w * 2.8 * q, w: 1.5, flat: .3, ramp });
}
/** 球になって渦巻く水 */
export function bubble(g, x, y, t, { r = 14, ramp = RAMP.water }, s) {
  const k = ease.back(clamp(t * 4)) * (t > .85 ? (1 - t) / .15 : 1), R = r * k, B = R * 1.12 + 1.5; if (R < 1) return; glow(g, x, y, R * 2, ramp[2], .45);
  paint(g, x - B, y - B, B * 2, B * 2, tones(ramp, { steps: 7, fade: .55, top: .92 }), (u, v) => { // 縁ほど明るく、内側に水の揺らぎが透けて見える球
    const a = u - B, b = v - B, e = 1 + (fbm(a * .05 + s / 500, b * .05 + 3) - .5) * .16, d = Math.sqrt(a * a + b * b) / R / e; if (d > 1) return 0; const X = a / R, Y = b / R, z = Math.sqrt(1 - d * d), w = Math.abs(fbm(X * 1.6 * (1.4 - z * .5) + s / 900, Y * 1.6 * (1.4 - z * .5) - s / 1300) - .5);
    const hi = 1 - Math.hypot(X + .42, Y + .46) / .24, lo = 1 - Math.abs(d - .84) / .09; return .20 + d ** 5 * .5 + (w < .045 ? .26 : 0) + (hi > 0 ? .3 + hi : 0) + (lo > 0 && X + Y > .55 ? lo * .42 : 0) - (Y > 0 ? 0 : .05);
  });
}
/** 交差して走る、風の刃 */
export function slices(g, x, y, t, { r = 15, n = 3, ramp = RAMP.wind }) {
  for (let i = 0; i < n; i++) { const u = clamp(t * 1.5 - i * .5 / n); if (u <= 0 || u >= 1) continue; const a = -35 + i * 73 + noise(i, 3) * 20; arc(g, x + (noise(i, 1) - .5) * 9, y + (noise(i, 2) - .5) * 11, u, { r: r * (.8 + noise(i, 5) * .4), from: a - 85, to: a + 85, w: 5, ramp, flat: .55, turn: a }); }
}
/** 地面から突き上がる、角張った岩。(x, y) は底の中央 */
export function boulders(g, x, y, t, { h = 26, n = 5, w = 14, ramp = RAMP.earth }) {
  const sink = ease.in(clamp(t * 3 - 2)), edge = ramp[4] || '#17121f', order = [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); // 外側から順に描き、中央を手前に置く
  for (const i of order) {
    const u = ease.back(clamp(t * 7 - Math.abs(i - (n - 1) / 2) * .5)) * (1 - sink); if (u <= .02) continue;
    const p = n > 1 ? i / (n - 1) - .5 : 0, X = x + p * 2 * w, H = h * (1 - Math.abs(p) * .95) * (.85 + noise(i, 6) * .3) * u, W = w * (.36 + .2 * noise(i, 8)) * (1 - Math.abs(p) * .3), tilt = p * .7 + (noise(i, 9) - .5) * .16, base = y + 1 + (1 - Math.abs(p) * 2) * 3, peak = .3 + noise(i, 5) * .4;
    for (let k = 0; k < H; k++) {
      const q = k / H, l = -W * (q < peak ? 1 - q * .18 : (1 - .18 * peak) * (1 - (q - peak) / (1 - peak)) ** .8), r = W * (q < .2 ? 1 : 1 - (q - .2) / .8 * .92), X0 = quarter(X + k * tilt + l), Y = quarter(base - k), L = r - l; if (L <= .4) continue;
      g.fillStyle = edge; g.fillRect(X0 - 1, Y - (k > H - 1.5 ? 1 : 0), L + 2, k > H - 1.5 ? 2 : 1); g.fillStyle = ramp[3]; g.fillRect(X0, Y, L, 1); const face = L * (.62 - q * .22); // 光の当たる面と、影の面に分ける
      g.fillStyle = ramp[2]; g.fillRect(X0, Y, face, 1); g.fillStyle = ramp[1]; g.fillRect(X0, Y, Math.max(.75, face * (.5 - q * .1)), 1); if ((k + i * 4) % 9 === 0) { g.fillStyle = edge; g.fillRect(X0 + face * .6, Y, L * .3, .75); }
    }
    if (H > 3) dot(g, X + H * tilt - 1, base - H + 1, 1.5, ramp[0]);
  }
}
/** 十字に伸びる光。中心の輝きと、斜めの細い光を伴う */
export function gleam(g, x, y, t, { r = 26, ramp = RAMP.light, turn = 0 }) {
  const k = ease.out3(clamp(t * 4)) * (1 - ease.in(clamp(t * 1.6 - .6))), R = r * k; if (R < .5) return;
  glow(g, x, y, r * 1.1 * k, ramp[2], .85); glow(g, x, y, r * .5 * k, ramp[0], .8);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + turn, L = R * (i % 2 ? .52 : 1), dx = Math.cos(a), dy = Math.sin(a);
    for (const [q, c] of [[1.5, 2], [.8, 1], [.35, 0]]) for (let j = 0; j < L; j++) dot(g, x + dx * j, y + dy * j, Math.max(.5, (i % 2 ? 2.2 : 3.6) * q * (1 - j / L)), ramp[c]);
  }
}
/** 一点に吸い込まれる闇 */
export function vortex(g, x, y, t, { r = 22, ramp = RAMP.dark }, s) {
  const k = Math.sin(Math.PI * clamp(t)) ** .55, R = r * k; if (R < 1) return; glow(g, x, y, R * 1.7, ramp[1], .5);
  for (let n = 0; n < 5; n++) for (let i = 0; i < 26; i++) { const p = i / 26, a = s / 90 + n / 5 * TAU + p * 3.4, d = R * (1.15 - p * .95); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .82, mix(.75, 3.4, p) * k, ramp[p < .3 ? 1 : p < .65 ? 2 : 3]); }
  disc(g, x, y, R * .42, ramp[4] || ramp[3]); for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; dot(g, x + Math.cos(a) * R * .42, y + Math.sin(a) * R * .42, 1.25, ramp[(i + Math.floor(s / 40)) % 9 < 2 ? 0 : 1]); }
}
/** 虚空から振り下ろされる爪の跡 */
export function claws(g, x, y, t, { r = 30, n = 3, ramp = RAMP.dark, a = 118 }) { for (let i = 0; i < n; i++) cut(g, x + (i - (n - 1) / 2) * r * .3, y + (i % 2 ? -2 : 1), clamp(t * 1.25 - i * .08), { a: a + (i - 1) * 5, len: r * 1.35, w: 3.2, ramp: [ramp[0], ramp[1], ramp[2], ramp[3]] }); }

/* ---- 属性ごとの命中 ---- */
/** size は効果の大きさ。追加ダメージでは .7、属性が変化した攻撃では 1 */
export const ELEM_FX = {
  cut(S, u, k, [x, y]) { S.show(cut, [x, y], 220, { a: 118, len: 42 * k }); S.burst(x, y, 8 * k, { v: [50, 130], kind: 'streak', len: 6 }); },
  stab(S, u, k, [x, y]) { S.show(thrust, [x, y], 220, { len: 44 * k, ramp: RAMP.stab }); S.show(star, [x - 3, y], 200, { r: 9 * k, points: 4, ramp: RAMP.stab }); S.burst(x, y, 8 * k, { a: 180, fan: 50, v: [70, 170], kind: 'streak', len: 7, ramp: RAMP.stab }); },
  bash(S, u, k, [x, y]) { S.show(star, [x, y], 260, { r: 18 * k }); S.burst(x, y, 9 * k, { v: [50, 130], ramp: RAMP.bash }); },
  fire(S, u, k, [x, y]) { S.show(flame, [x, u.fy + 1], 420, { h: (u.tall * .5 + 18) * k, w: 10 * k, lit: .45 }); S.burst(x, y, 11 * k, { a: -90, fan: 200, v: [40, 130], gy: 60, ms: [260, 560], ramp: RAMP.fire }); },
  ice(S, u, k, [x, y]) { S.show(spikes, [x, u.fy], 430, { h: (u.tall * .4 + 14) * k, n: 5, w: u.w * .3 }); S.burst(x, y, 11 * k, { v: [30, 100], gy: 160, ramp: RAMP.ice }); },
  volt(S, u, k, [x, y]) { S.show(bolt, [x, u.fy], 260, { w: 2.6 * k, top: y - 60 }); S.burst(x, y, 10 * k, { v: [50, 140], ramp: RAMP.volt, kind: 'streak', len: 6 }); },
  water(S, u, k, [x, y]) { S.show(geyser, [x, u.fy + 1], 480, { h: (u.tall * .5 + 16) * k, w: 7 * k }); S.burst(x, y, 13 * k, { a: -90, fan: 180, v: [40, 130], gy: 240, size: [1.5, 3], ms: [280, 560], ramp: RAMP.water }); },
  wind(S, u, k, [x, y]) { S.show(slices, [x, y], 340, { r: 19 * k }); S.burst(x, y, 9 * k, { v: [60, 160], kind: 'streak', len: 8, ramp: RAMP.wind }); S.burst(x, y, 4 * k, { kind: 'leaf', v: [30, 90], drag: 2, size: [3, 4], end: 1.5, ms: [360, 620], ramp: RAMP.leaf }); },
  earth(S, u, k, [x, y]) { S.show(boulders, [x, u.fy], 520, { h: (u.tall * .4 + 18) * k, w: 15 * k, n: 3 }); S.dust(x, u.fy, 7 * k); S.burst(x, y, 10 * k, { a: -90, fan: 150, v: [50, 130], gy: 260, size: [1.5, 3.5], ms: [280, 560], ramp: RAMP.earth }); },
  light(S, u, k, [x, y]) { S.show(gleam, [x, y], 380, { r: 30 * k }); S.show(pillar, [x, u.fy], 380, { w: 8 * k, ramp: RAMP.light }); S.burst(x, y, 10 * k, { kind: 'plus', v: [30, 100], drag: 2, size: [2, 4], ms: [320, 620], ramp: RAMP.light }); },
  dark(S, u, k, [x, y]) { S.show(vortex, [x, y], 440, { r: 21 * k }); S.show(claws, [x, y], 300, { r: 26 * k, delay: 60 }); S.burst(x, y, 9 * k, { kind: 'puff', v: [14, 60], drag: 2, gy: -30, size: [1.5, 3.5], ms: [360, 700], ramp: RAMP.dark }); },
};
const plain = (el) => (S, u, k, [x, y]) => { S.show(ring, [x, y], 320, { r: 24 * k, ramp: RAMP[el] }); S.burst(x, y, 10 * k, { ramp: RAMP[el] }); };
/** 属性 el の命中の効果を、u に重ねる */
export const elemHit = (S, u, el, k = 1) => (ELEM_FX[el] || plain(el))(S, u, k, [u.cx + rnd(-4, 4), u.my]);

/* ---- 状態異常 ---- */
/** 発生した瞬間の効果。表にないものは、輪と粒だけを表示する */
const ONSET = {
  poison(S, u) { S.show(cloud, u, 620, { r: 14 }); S.burst(u.cx, u.my, 16, { kind: 'bubble', v: [18, 60], drag: 3, size: [1, 3], ramp: RAMP.poison, ms: [420, 800] }); S.show(ring, u, 420, { r: 22, ramp: RAMP.poison }); },
  burn(S, u) { S.show(flame, u, 620, { h: u.tall * .9 + 10, w: u.w * .34, foot: true }); S.show(ring, u, 380, { r: 22, ramp: RAMP.fire }); S.burst(u.cx, u.my, 16, { a: -90, fan: 160, v: [30, 100], gy: 60, ms: [320, 640], ramp: RAMP.fire }); },
  freeze(S, u) { S.show(spikes, u, 640, { h: u.tall * .55, w: u.w * .4, n: 6, foot: true }); S.show(ring, u, 420, { r: 24, ramp: RAMP.ice }); S.burst(u.cx, u.my, 14, { kind: 'plus', v: [16, 60], drag: 3, size: [2, 4], ms: [420, 800], ramp: RAMP.ice }); },
  stun(S, u) { S.show(bolt, u, 300, { top: u.my - 60, w: 2, foot: true }); S.show(ring, u, 380, { r: 20, ramp: RAMP.volt }); S.show((g, x, y, t, o, s) => crackle(g, x, y, u.w * 1.1, u.tall, Math.floor(s / 45), RAMP.volt, 4), u, 460); S.burst(u.cx, u.my, 14, { kind: 'streak', len: 6, v: [50, 130], ramp: RAMP.volt }); u.shake = 1.5; S.wait(260).then(() => { u.shake = 0; }); },
  bleed(S, u) { for (const [a, d] of [[128, 0], [52, 70]]) S.show(cut, u, 300, { a, len: 34 + u.w * .3, w: 3, ramp: RAMP.blood, delay: d }); S.burst(u.cx, u.my, 20, { a: 90, fan: 220, v: [30, 120], gy: 260, size: [1.5, 3], ms: [320, 640], ramp: RAMP.blood }); },
  wet(S, u) { S.show(geyser, u, 560, { h: u.tall * .7 + 8, w: u.w * .22 + 3, foot: true }); S.burst(u.cx, u.my, 18, { a: -90, fan: 200, v: [40, 130], gy: 260, size: [1.5, 3], ms: [320, 640], ramp: RAMP.water }); },
  blind(S, u) {
    S.show((g, x, y, t, o, s) => { const k = Math.sin(Math.PI * clamp(t)) ** .5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + s / 500, d = o.r * (1.5 - .75 * k); disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .5, o.r * .42 * k, RAMP.dark[i % 3 ? 4 : 3]); } }, u, 640, { r: u.side === 'a' ? 9 : u.w * .3, oy: -u.tall * .26 });
    S.burst(u.cx, u.my - u.tall * .2, 12, { kind: 'puff', v: [12, 44], drag: 2, size: [2, 4], ms: [420, 760], ramp: RAMP.dark });
  },
  curse(S, u) {
    S.show((g, x, y, t, o, s) => { const k = ease.out(clamp(t * 3)) * (t > .75 ? (1 - t) / .25 : 1); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + s / 380, d = o.r * (1.7 - .7 * k), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .8; line(g, X, Y - 3.5 * k, X, Y + 3.5 * k, 1.25, RAMP.nether[1]); line(g, X - 2.4 * k, Y + (i % 2 ? -1 : 1), X + 2.4 * k, Y + (i % 2 ? 1 : -1), 1.25, RAMP.nether[0]); } }, u, 680, { r: 11 + u.w * .26 });
    S.show(vortex, u, 620, { r: 13 + u.w * .2 }); S.burst(u.cx, u.my, 12, { kind: 'puff', v: [14, 50], gy: -40, drag: 2, size: [1.5, 3], ms: [420, 760], ramp: RAMP.nether });
  },
  doom(S, u) {
    S.show((g, x, y, t, o, s) => { const k = ease.out(clamp(t * 4)) * (t > .7 ? (1 - t) / .3 : 1), Y = y - u.tall * .1; glow(g, x, Y, 26 * k, RAMP.nether[2], .8); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2, on = i / 12 < t * 1.5; line(g, x + Math.cos(a) * 15 * k, Y + Math.sin(a) * 15 * k, x + Math.cos(a) * 19 * k, Y + Math.sin(a) * 19 * k, 1.5, on ? RAMP.nether[0] : RAMP.nether[3]); } const a = -Math.PI / 2 + ease.in(clamp(t * 1.5)) * TAU; line(g, x, Y, x + Math.cos(a) * 14 * k, Y + Math.sin(a) * 14 * k, 1.75, '#ffffff'); disc(g, x, Y, 2, RAMP.nether[1]); }, u, 820);
    S.burst(u.cx, u.my, 14, { kind: 'puff', v: [14, 50], gy: -40, drag: 2, size: [1.5, 3], ms: [420, 760], ramp: RAMP.nether });
  },
};
export function onsetFx(S, u, kind) { const { tint, ramp } = AILS[kind]; if (ONSET[kind]) ONSET[kind](S, u); else { S.show(ring, u, 420, { r: 22, ramp: RAMP[ramp] }); S.burst(u.cx, u.my, 14, { ramp: RAMP[ramp] }); } u.flashTone = tint[0]; }

/** 継続するダメージ（毒、火傷、裂傷、呪い）の効果 */
const TICK = {
  poison(S, u) { S.show(cloud, u, 420, { r: 9, n: 5 }); S.burst(u.cx, u.my, 10, { kind: 'bubble', v: [14, 44], size: [1, 2.5], ramp: RAMP.poison, ms: [280, 520] }); },
  burn(S, u) { S.show(flame, u, 460, { h: u.tall * .6 + 6, w: 7, foot: true }); S.burst(u.cx, u.my, 9, { a: -90, fan: 120, v: [20, 60], ramp: RAMP.fire, ms: [240, 480] }); },
  bleed(S, u) { S.show(cut, u, 240, { a: 60 + rnd(0, 60), len: 26 + u.w * .2, w: 2.4, ramp: RAMP.blood }); S.burst(u.cx, u.my, 14, { a: 60, fan: 160, v: [30, 100], gy: 280, size: [1.5, 3], ms: [280, 560], ramp: RAMP.blood }); },
  curse(S, u) { S.show(claws, u, 320, { r: 18 + u.w * .3, n: 3 }); S.show(vortex, u, 380, { r: 12 + u.w * .14 }); S.burst(u.cx, u.my, 10, { kind: 'puff', v: [14, 50], gy: -40, drag: 2, size: [1.5, 3], ms: [320, 620], ramp: RAMP.nether }); },
};
export function tickFx(S, u, kind) { TICK[kind]?.(S, u); u.flashTone = AILS[kind].tint[0]; }

/** 継続中に、体の周囲へ現れる粒。[間隔（大型、それ以外）, 粒の作成]。wide は体の半分の幅、low は足元の高さ */
export const AIL_GRAIN = {
  poison: [110, 210, (u, wide, low) => ({ kind: 'bubble', x: u.cx + rnd(-wide, wide), y: low - rnd(2, u.tall * .55), vx: rnd(-3, 3), vy: rnd(-20, -11), size: rnd(1, 2.6), ms: rnd(620, 1000), ramp: RAMP.poison, wave: 5 })],
  burn: [60, 95, (u, wide, low) => ({ x: u.cx + rnd(-wide, wide), y: low - rnd(0, u.tall * .6), vx: rnd(-5, 5), vy: rnd(-46, -22), size: rnd(1.5, 3.5), end: .5, ms: rnd(260, 520), ramp: RAMP.fire, wave: 7 })],
  freeze: [120, 170, (u, wide, low) => ({ kind: Math.random() < .3 ? 'puff' : 'plus', x: u.cx + rnd(-wide, wide), y: low - rnd(3, u.tall * .85), vx: rnd(-6, 6), vy: rnd(4, 16), size: rnd(1.5, 3), ms: rnd(420, 800), ramp: RAMP.ice })],
  stun: [130, 130, (u, wide, low) => ({ kind: 'streak', len: 4, x: u.cx + rnd(-wide, wide), y: low - rnd(3, u.tall * .8), vx: rnd(-46, 46), vy: rnd(-46, 20), size: 1, ms: rnd(110, 200), ramp: RAMP.volt })],
  bleed: [110, 230, (u, wide, low) => ({ x: u.cx + rnd(-wide, wide) * .7, y: low - rnd(u.tall * .25, u.tall * .7), vx: rnd(-3, 3), vy: rnd(4, 14), gy: 190, size: rnd(1.25, 2.25), end: 1, ms: rnd(260, 420), ramp: RAMP.blood })],
  wet: [90, 160, (u, wide, low) => ({ x: u.cx + rnd(-wide, wide), y: low - rnd(u.tall * .3, u.tall * .9), vx: 0, vy: rnd(8, 20), gy: 150, size: rnd(1, 2), end: 1, ms: rnd(320, 520), ramp: RAMP.water })],
  blind: [120, 200, (u, wide, low) => ({ kind: 'puff', x: u.cx + rnd(-wide, wide) * .8, y: low - u.tall * rnd(.65, .95), vx: rnd(-10, 10), vy: rnd(-6, 2), size: rnd(1.5, 3.25), ms: rnd(420, 760), ramp: RAMP.dark })],
  curse: [110, 190, (u, wide, low) => ({ kind: 'puff', x: u.cx + rnd(-wide, wide), y: low - rnd(0, u.tall * .5), vx: rnd(-4, 4), vy: rnd(-26, -12), size: rnd(1, 2.5), ms: rnd(520, 900), ramp: RAMP.nether, wave: 9 })],
  doom: [150, 260, (u, wide, low) => ({ kind: 'plus', x: u.cx + rnd(-wide, wide), y: low - rnd(u.tall * .3, u.tall), vx: rnd(-3, 3), vy: rnd(10, 22), size: rnd(1.5, 3), ms: rnd(420, 760), ramp: RAMP.nether })],
};
/** 命中音。追加ダメージと、属性が変化した攻撃で使用する */
export const elemSound = (el, u, o) => snd(ELEMENT[el].sound, u, o);
