// 固有効果の演出。発動の合図、属性の変化、倒れた敵から広がる効果。skill-moves.js のスキルの動きに重ねて使用する
import { MAP } from './icon-map.js';
import { lookOf } from './arcana.js';
import { img, DOT } from './gfx.js';
import { RAMP, ease, dot, glow, cut, star, ring, circle, flame, spikes, bolt, cloud, pillar, quarter, line } from './effects.js';
import { blast, crack, flake } from './arts.js';
import { snd, rnd, toss } from './motion.js';
import { elemHit } from './elem-fx.js';

/** 固有効果の発動の合図。頭上に、効果を表す絵が浮かび上がる */
export function flare(S, u, keys) {
  const x0 = u.cx + (u.side === 'a' ? 2 : 0), y0 = u.top - 13, n = keys.length;
  keys.forEach((key, i) => {
    const { art, tint } = lookOf(u.src, key), [ix, iy] = MAP[art] || MAP.s_sp, n0 = MAP[art] && !art.startsWith('s_') ? 24 : 12, x = x0 + (i - (n - 1) / 2) * 20;
    S.show((g, X, Y, k) => {
      const pop = k < .16 ? ease.back(k / .16) : 1, y = Y - ease.out(k) * 5, w = 18 * pop, a = g.globalAlpha; if (w < 1) return; glow(g, X, y, 17, tint, .95 * (1 - k)); g.globalAlpha = a * (k > .72 ? (1 - k) / .28 : 1);
      g.drawImage(img.icons, ix * DOT, iy * DOT, n0 * DOT, n0 * DOT, quarter(X - w / 2), quarter(y - w / 2), quarter(w) || 1, quarter(w) || 1); g.globalAlpha = a;
    }, [x, y0], 860);
    for (let j = 0; j < 9; j++) { const q = j / 9 * 6.283; S.grain({ x: x + Math.cos(q) * 7, y: y0 + Math.sin(q) * 7, vx: Math.cos(q) * 34, vy: Math.sin(q) * 34 - 6, drag: 2.6, size: 1.75, end: .5, ms: rnd(320, 560), ramp: ['#ffffff', '#fff6d8', tint, tint] }); }
  });
  snd('raise', u, { v: .45, rate: 1.5 });
}
/** 再誕の琥珀。光の柱の中で立ち上がる */
export function reborn(S, u) { S.keep(720); snd('revive', u); S.light('#fff0c0', .3, 260); S.show(pillar, u, 820, { foot: true, w: 17, ramp: RAMP.gold }); S.show(circle, u, 820, { foot: true, under: true, r: 19, ramp: RAMP.gold }); S.burst(u.cx, u.my, 20, { a: -90, fan: 220, v: [30, 110], drag: 1.6, ms: [420, 820], ramp: RAMP.gold, kind: 'plus', size: [2, 4] }); u.pose = 'kneel'; S.wait(460).then(() => { if (u.pose === 'kneel') u.pose = null; }); }

/** 倒れた敵の位置。効果の起点となる */
const from = (c) => { const u = c.act.from ? c.S.unit(c.act.from) : c.u; return [u.cx, u.my, u.fy, u]; };
/** 地面から伸び、しなって敵を打つ茨 */
function vine(g, x, y, t, { x1, y1, bend = 0 }, s) {
  const grow = ease.out3(Math.min(1, t * 2.6)), gone = t > .72 ? (t - .72) / .28 : 0, n = 34;
  for (let i = 0; i <= n * grow; i++) { const p = i / n; if (p < gone) continue; const X = x + (x1 - x) * p, Y = y + (y1 - y) * p - Math.sin(p * Math.PI) * 20 + Math.sin(p * 9 + s / 60) * 2 + bend * Math.sin(p * Math.PI), w = 3 * (1 - p * .6); dot(g, X, Y, w + 1.5, '#17301c'); dot(g, X, Y, w, i % 5 < 2 ? '#9fd45c' : '#4f9440'); if (i % 4 === 1) { const d = i % 8 === 1 ? -1 : 1; line(g, X, Y, X - 1.5, Y + d * (w + 2.5), 1, '#e8f4b0'); } }
}
export const GEAR_MOVES = {
  /** 光環。使用者を中心に属性の輪が広がり、敵全体を打つ */
  async halo(c) {
    const { S, u } = c, el = c.act.elem, R = RAMP[el] || RAMP.gold; S.to(S, { dim: .25 }, 120); snd('gather', u, { rate: 1.3, v: .6 }); S.show(circle, u, 620, { foot: true, under: true, r: 20, ramp: R }); S.burst(u.cx, u.my, 14, { v: [20, 80], drag: 2, ms: [260, 520], ramp: R }); await S.wait(200);
    S.show(ring, [u.cx, u.fy], 560, { r: 150, flat: .3, under: true, ramp: R, w: 6 }); await Promise.all(c.beats.map(async (_, i) => { const t = c.target(i); if (!t) return; await S.wait(90 + i * 70); elemHit(S, t, el, 1); c.hit(i, { heavy: .4 }); })); await S.wait(240); S.to(S, { dim: 0 }, 220);
  },
  /** 茨の反射。攻撃を受けた者の足元から茨が伸び、敵を打つ */
  async thorns(c) {
    const { S, u } = c, t = c.target(); if (!t) return; snd('sweep', u, { rate: 1.4, v: .7 }); S.show(ring, u, 340, { r: 17, flat: .36, foot: true, under: true, ramp: RAMP.jade }); for (const b of [-9, 0, 9]) S.show(vine, [u.cx - 7, u.fy - 2], 520, { x1: t.cx + b * .4, y1: t.my + b * .6, bend: b, delay: Math.abs(b) * 3 });
    await S.wait(215); S.show(star, [t.cx, t.my], 260, { r: 14, points: 6, ramp: RAMP.acid }); S.burst(t.cx, t.my, 12, { kind: 'leaf', v: [40, 120], drag: 2, gy: 60, size: [3, 5], end: 2, ms: [360, 700], ramp: RAMP.heal }); for (let i = 0; i < c.count; i++) c.hit(i, { heavy: .2 }); await S.wait(260);
  },
  /** 延焼。倒れた敵の火傷が爆ぜ、火の玉がほかの敵へ飛び移る */
  async burst(c) {
    const { S } = c, [x, y, fy] = from(c); S.to(S, { dim: .3 }, 100); snd('gather', { cx: x }, { rate: 1.4, v: .7 }); S.during(200, () => { const a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * 24, y: y + Math.sin(a) * 24, vx: -Math.cos(a) * 110, vy: -Math.sin(a) * 110, ms: 200, size: 2.5, ramp: RAMP.fire }); }); await S.wait(200);
    snd('blast', { cx: x }); S.show(blast, [x, y], 560, { r: 34 }); S.show(ring, [x, fy], 520, { r: 80, flat: .3, under: true, ramp: RAMP.fire, w: 5 }); S.show(crack, [x, fy], 700, { len: 40, n: 7, w: 2.5, under: true }); S.burst(x, y, 30, { v: [70, 220], gy: 130, ms: [320, 760], size: [1.5, 4], ramp: RAMP.fire }); S.light('#ffb060', .34, 200); S.shake(4.5);
    await Promise.all(c.beats.map(async (_, i) => { const t = c.target(i); await S.wait(60 + i * 70); await toss(S, [x, y], [t.cx, t.my], 210, 22, (g, X, Y) => { glow(g, X, Y, 13, '#ff7a3c', .8); dot(g, X, Y, 5, '#ffe07a'); S.grain({ x: X, y: Y, vy: rnd(-30, 0), size: 3, end: .5, ms: 280, ramp: RAMP.fire }); }); S.show(flame, [t.cx, t.fy + 1], 560, { h: t.tall * .8 + 18, w: t.w * .24 + 7 }); c.hit(i, { heavy: .7 }); })); await S.wait(240); S.to(S, { dim: 0 }, 240);
  },
  /** 砕氷。凍った体が砕け、鋭い氷片が四方へ飛ぶ */
  async shatter(c) {
    const { S } = c, [x, y, fy, u] = from(c); S.show(spikes, [x, fy], 420, { h: u.tall * .8 + 10, w: u.w * .4, n: 7 }); S.show(flake, [x, y], 420, { r: 17 }); await S.wait(230); snd('shatter', { cx: x }); S.light('#d8f0ff', .34, 180); S.shake(3.5); S.show(star, [x, y], 300, { r: 26, points: 8, ramp: RAMP.ice }); S.show(ring, [x, y], 420, { r: 58, w: 4, ramp: RAMP.ice }); S.burst(x, y, 34, { v: [60, 230], gy: 170, size: [1.5, 4], ms: [340, 760], ramp: RAMP.ice });
    await Promise.all(c.beats.map(async (_, i) => { const t = c.target(i), a = Math.atan2(t.my - y, t.cx - x); await S.wait(i * 60); for (const d of [-5, 0, 5]) toss(S, [x, y], [t.cx, t.my + d], 170, 0, (g, X, Y) => { line(g, X - Math.cos(a) * 9, Y - Math.sin(a) * 9, X, Y, 3, RAMP.ice[2]); line(g, X - Math.cos(a) * 7, Y - Math.sin(a) * 7, X, Y, 1.25, '#ffffff'); }); await S.wait(170); S.show(cut, [t.cx, t.my], 240, { a: a * 57.3, len: 46, w: 3.5, ramp: RAMP.ice }); S.burst(t.cx, t.my, 14, { a: a * 57.3, fan: 130, v: [50, 160], gy: 150, ramp: RAMP.ice }); c.hit(i, { heavy: .6 }); })); await S.wait(260);
  },
  /** 毒の拡散。倒れた敵に紫の花が開き、毒の花粉が漂う */
  async spread(c) {
    const { S } = c, [x, y, fy] = from(c); snd('petal', { cx: x }, { rate: .7 }); S.to(S, { dim: .3 }, 140); S.show((g, X, Y, k) => { const o = ease.back(Math.min(1, k * 3)), f = k > .75 ? (1 - k) / .25 : 1; g.globalAlpha = f; for (const [q, r, w, col] of [[7, 17, 5.5, '#5a2a80'], [7, 15, 4, '#a04cc8'], [5, 9, 3.5, '#e08cf0']]) for (let i = 0; i < q; i++) { const a = i / q * 6.283 + k * .5 + r; for (let j = 0; j < 9; j++) { const p = j / 8; dot(g, X + Math.cos(a) * r * o * p, Y + Math.sin(a) * r * o * p * .72, Math.max(1, w * Math.sin(Math.PI * Math.min(1, p * .8 + .18))), col); } } dot(g, X, Y, 4, '#ffe89a'); g.globalAlpha = 1; }, [x, fy - 14], 900); S.show(ring, [x, fy], 640, { r: 70, flat: .34, under: true, ramp: RAMP.poison }); await S.wait(300);
    await Promise.all(c.beats.map(async (_, i) => { const t = c.target(i) || c.u; await S.wait(i * 80); await toss(S, [x, fy - 14], [t.cx, t.my], 300, 14, (g, X, Y) => { glow(g, X, Y, 9, '#c060e0', .7); for (let j = 0; j < 2; j++) S.grain({ kind: 'puff', x: X + rnd(-3, 3), y: Y + rnd(-3, 3), size: rnd(2, 3.5), ms: 420, ramp: RAMP.poison }); }); S.show(cloud, [t.cx, t.my + 3], 620, { r: t.w * .45 }); c.hit(i); })); await S.wait(280); S.to(S, { dim: 0 }, 240);
  },
};
