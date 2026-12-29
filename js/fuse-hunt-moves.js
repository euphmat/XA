// 合体技の動き（アーチャー、サモナー）。書き方の規則は fuse-moves.js と同じ
import { SKILLS } from './data.js';
import { RAMP, TAU, RAD, ease, clamp, mix, dot, disc, glow, line, cut, star, ring, rays, fangs, orb, flame, spikes, bolt, cloud, pillar, beam, whirl } from './effects.js';
import { crack, crescent, sunburst, rift, comet, blast, tornado, link, lance, flake, ribbon } from './arts.js';
import { shards, plume } from './arts-grand.js';
import { geyser, slices, boulders, claws, vortex } from './elem-fx.js';
import { arrow, sight, sigil, pages, spear, valkyrie } from './arts-hunt.js';
import { beastOf, drawFoe } from './gfx.js';
import { LAIR } from './arena.js';
import { STAKES } from './trap-art.js';
import { perform, thud } from './score.js';
import { open, light, hoist, impact } from './fuse-kit.js';
import { snd, rnd, toss } from './motion.js';
import { PARTY, center, gather, aura } from './skill-moves.js';
import { draw, loose, fly, stick, thunk } from './archer-moves.js';

const { fire: FIRE, ice: ICE, volt: VOLT, wind: WIND, water: WATER, earth: EARTH, light: LIGHT, dark: DARK } = RAMP, WHITE = ['#ffffff', '#fffdf0', '#fff0b8', '#e8b850'];
const right = (l) => [...l].sort((a, b) => b.cx - a.cx);
/** 番えた矢の先端 */
const tip = (u) => [u.cx - 13, u.fy - u.alt - 12];
/** 空の一点から降る矢。(x, y) は着地の位置、a は矢の向き */
const drop = (S, x, y, ms, { a = 108, L = 160, ...o } = {}) => S.show((g, X, Y, k, q, s) => { const d = (1 - k) * L; arrow(g, X - Math.cos(a * RAD) * d, Y - Math.sin(a * RAD) * d, .4, { a, len: 15, tail: 34, ...o }, s); }, [x, y], ms);
/** from から to へ伸びる、二重のらせん */
const helix = (S, from, to, ms, { r = 9, ramp = WIND, turns = 5, tight } = {}) => S.show((g, x, y, k, o, s) => { const [x0, y0] = from(), [x1, y1] = to(), n = 34, L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, R = tight ? r * (1 - k * .8) : r, a = Math.min(1, k * 5, (1 - k) * 5);
  g.save(); g.globalAlpha *= a; for (const side of [0, Math.PI]) for (let i = 0; i < n; i++) { const p = i / n, w = Math.sin(p * turns * TAU + s / 34 + side) * R * (.35 + p * .65), h = Math.cos(p * turns * TAU + s / 34 + side); dot(g, mix(x0, x1, p) + nx * w, mix(y0, y1, p) + ny * w, 1 + (h + 1) * .8, ramp[h > .2 ? 0 : h > -.5 ? 1 : 2]); } g.restore(); }, [0, 0], ms);

const BOW = {
  /** 螺旋貫: 間を詰めながら5本の矢を放って風の渦を育て、長く引き絞った1本で、渦の中心を貫く */
  async helixshot(c) {
    const k = open(c), { S, u, main: t } = k, p = { r: 8, on: 1 };
    for (const n of [0, 1, 2, 3, 4]) k.on(n, (v) => { snd('sweep', v, { rate: 1.3 + n * .09, v: .55 }); thunk(S, v, v.cx + 4, v.my + rnd(-8, 8), { ramp: WIND, n: 6 }); S.show(ring, [v.cx, v.my], 280, { r: 15 + n * 5, w: 2.4, ramp: WIND }); S.to(p, { r: 11 + n * 3.4 }, 70); });
    k.on(5, (v) => { thud(v, 2); snd('pierce', v, { rate: .7, v: 1.2 }); snd('gale', v, { rate: 1.3 }); S.show(sunburst, [v.cx, v.my], 420, { r: 48, n: 14, ramp: WIND }); S.show(cut, [v.cx, v.my], 380, { a: 180, len: 130, w: 7, ramp: WIND }); S.show(whirl, [v.cx, v.my], 420, { r: 40, ramp: WIND }); for (let i = 0; i < 3; i++) S.show(ring, [v.cx - i * 16, v.my], 380, { r: 18 + i * 8, flat: 1.6, w: 3, ramp: WIND, delay: i * 45 }); S.burst(v.cx - 6, v.my, 26, { a: 180, fan: 60, v: [120, 330], kind: 'streak', len: 12, ramp: WIND }); });
    k.on(6, (v, l) => { for (const f of l) { S.show(cut, [f.cx, f.my], 260, { a: 184, len: 60, w: 4, ramp: WIND }); S.show(slices, [f.cx, f.my], 300, { r: 20, n: 4, ramp: WIND }); } });
    S.show((g, x, y, q, o, s) => { if (!p.on) return; tornado(g, t.cx, t.fy + 3, .4, { h: t.tall + 14, r: p.r, ramp: WIND }, s); }, [0, 0], 1240, { under: true });
    S.to(u, { ax: 4 }, 120); await draw(c, 210, { ramp: WIND, rate: 1.25 });
    for (const n of [0, 1, 2, 3, 4]) { if (!await k.at(n, 78)) break; const from = loose(c, { ramp: WIND, rate: 1.2 + n * .06, kick: .6 }), v = k.t(n); fly(S, from, [v.cx + 4, v.my + (n % 3 - 1) * 6], 78, (n % 2 ? 7 : -5), { ramp: WIND, tail: 24 }); u.pose = n < 4 ? 'aim' : 'loose'; }
    // 長い引き絞り。渦が、矢の通り道に沿って細く締まる
    if (await k.at(5, 470)) { S.to(S, { dim: .62 }, 200); S.to(u, { ax: 9, sy: .95 }, 180); S.show(sight, [t.cx, t.my], 430, { r: 24, ramp: WIND, spin: 2 }); helix(S, () => tip(u), () => [t.cx, t.my], 450, { r: 15, tight: true }); S.to(p, { r: 9 }, 400, ease.in); await draw(c, 330, { ramp: WIND, rate: .7, len: 20 }); snd('gleam', u, { rate: 1.4, v: .8 }); S.show(star, tip(u), 200, { r: 17, points: 4, ramp: WIND }); }
    if (await k.at(5, 52)) { const from = loose(c, { ramp: WIND, rate: .7, kick: 9 }); u.sy = 1; p.on = 0; snd('gale', u, { rate: 1.7, v: .8 }); S.show(beam, from, 170, { x1: -20, y1: t.my + (t.my - from[1]) * .4, w: 4.5, ramp: WIND }); helix(S, () => from, () => [t.cx - 60, t.my], 260, { r: 11 }); S.dust(u.cx + 6, u.fy, 6); }
    if (await k.at(5)) S.to(S, { dim: .1 }, 260); await k.done();
  },
  /** 彩矢の陣: 属性の異なる5本の矢を、敵の周りの地面へ突き立て、光の線で結んで陣を作る */
  async arrowgarden(c) {
    const k = open(c), { S, u } = k, R = STAKES.ramps, [gx, gy] = LAIR.arrowgarden, at = STAKES.at(gx, gy), stand = [];
    for (const n of [0, 1, 2, 3]) k.on(n, (v) => { thunk(S, v, v.cx + 3, v.my, { ramp: R[n], n: 7, a: 160 }); S.show(ring, [v.cx, v.fy], 320, { r: 24, flat: .32, ramp: R[n], under: true }); });
    k.on(4, (v) => { snd('gleam', v, { rate: 1.1 }); thunk(S, v, v.cx + 3, v.my, { ramp: LIGHT, n: 12, a: 160 }); S.show(sigil, [gx, gy], 760, { r: 30, flat: .4, ramp: LIGHT, under: true }); for (let i = 0; i < 4; i++) S.show(link, at[i], 420, { x1: at[(i + 1) % 4][0], y1: at[(i + 1) % 4][1], ramp: R[i], w: 1.8 }); S.light('#fff4d0', .12, 160); });
    S.show((g, x, y, q, o, s) => { for (const [i, T] of stand) { const [X, Y] = at[i], z = clamp((S.T - T) / 90); glow(g, X, Y - 4, 9, R[i][2], .55 * z); arrow(g, X - 2, Y - 3, .4, { a: 112, len: 13, tail: 0, ramp: R[i] }, s); } }, [0, 0], 1420);
    u.pose = 'aim'; S.to(u, { ax: -5 }, 120); await draw(c, 220, { ramp: FIRE, a: 205 });
    for (const n of [0, 1, 2, 3, 4]) {
      if (n === 4 && await k.at(4, 215)) { S.to(S, { dim: .4 }, 140); draw(c, 100, { ramp: LIGHT, a: 215, rate: 1.1 }); }
      if (!await k.at(n, n === 4 ? 105 : 88)) break; const from = loose(c, { ramp: R[n], rate: 1.15 + n * .05, kick: .6 }), v = k.t(n), ms = n === 4 ? 105 : 88; fly(S, from, [v.cx + 3, v.my], ms, 16, { ramp: R[n], tail: 18 }); // 1本は敵へ、もう1本は地面へ
      fly(S, from, at[n], ms + 40, 26, { ramp: R[n], tail: 10 }); S.wait(ms + 40).then(() => { stand.push([n, S.T]); snd('lock', { cx: gx }, { rate: 1.5 + n * .1, v: .4 }); S.dust(...at[n], 3); }); if (n < 4) u.pose = 'aim';
    }
    await k.done();
  },
  /** 彩矢の陣の作動: 立てた順に矢が爆ぜ、残った五色の光が空で一つになり、敵の全員に降り注ぐ */
  async arrowgarden_go(c) {
    const { S, u } = c, i0 = S.traps.findIndex((x) => x.id === c.act.sprung), [w] = i0 < 0 ? [{ x: LAIR.arrowgarden[0], y: LAIR.arrowgarden[1] }] : S.traps.splice(i0, 1), R = STAKES.ramps, at = STAKES.at(w.x, w.y);
    const k = perform(c, { score: SKILLS.arrowgarden.snap, ready: 240, rest: 400 }), t = k.main, left = new Set([0, 1, 2, 3, 4]), sky = [t.cx + 10, Math.max(S.top + 26, t.top - 34)], shine = [];
    const act = [(v) => S.show(flame, [v.cx, v.fy], 480, { h: v.tall * .7 + 16, w: v.w * .3 + 5 }), (v) => { S.show(spikes, [v.cx, v.fy], 460, { h: v.tall * .6 + 12, n: 5, w: v.w * .36, ramp: ICE }); S.show(shards, [v.cx, v.my], 380, { r: 24, n: 8, ramp: ICE }); }, (v) => { S.show(bolt, [v.cx, v.fy], 340, { ramp: VOLT, top: S.top, w: 3.6 }); }, (v) => { S.show(slices, [v.cx, v.my], 360, { r: 26, n: 6, ramp: WIND }); S.show(whirl, [v.cx, v.my], 340, { r: 28, ramp: WIND }); }];
    for (const n of [0, 1, 2, 3]) k.on(n, (v) => { left.delete(n); act[n](v); S.show(blast, at[n], 300, { r: 13, ramp: R[n], flat: .8 }); S.show(beam, [at[n][0], at[n][1] - 6], 150, { x1: v.cx, y1: v.my, w: 2.6, ramp: R[n] }); S.show(ring, at[n], 340, { r: 24, flat: .34, ramp: R[n], under: true }); shine.push({ from: at[n], ramp: R[n], T: S.T }); });
    k.on(4, (v, l) => { thud(v, 2); snd('beam', v, { rate: 1.1 }); S.light('#fff8dc', .34, 240); for (const f of l) { S.show(pillar, [f.cx, f.fy], 460, { w: Math.max(15, f.w * .5), ramp: LIGHT }); S.show(sunburst, [f.cx, f.my], 380, { r: 34, n: 12, ramp: LIGHT }); for (let i = 0; i < 4; i++) S.burst(f.cx, f.my, 4, { v: [70, 200], kind: 'streak', len: 8, ramp: R[i] }); } });
    S.show(sigil, [w.x, w.y], 520, { r: 32, flat: .4, ramp: LIGHT, under: true }); snd('lock', { cx: w.x }, { rate: 1.2 }); snd('gather', { cx: w.x }, { rate: 1.6, v: .6 });
    S.show((g, x, y, q, o, s) => { for (const i of left) { arrow(g, at[i][0] - 2, at[i][1] - 3 + (i === 4 ? 0 : Math.sin(s / 24 + i) * .6), .4, { a: 112, len: 13, tail: 0, ramp: R[i] }, s); glow(g, at[i][0], at[i][1] - 4, 8 + Math.sin(s / 40 + i) * 2, R[i][2], .7); } for (const e of shine) { const z = ease.both(clamp((S.T - e.T - 60) / 240)); orb(g, mix(e.from[0], sky[0], z), mix(e.from[1] - 8, sky[1], z) - Math.sin(z * Math.PI) * 10, .5, { r: 3.4 * (1 - z * .4), ramp: e.ramp }, s); } }, [0, 0], 240 + 640);
    if (await k.at(4, 205)) { S.to(S, { dim: .5 }, 150); left.delete(4); fly(S, at[4], sky, 130, 0, { ramp: LIGHT, tail: 20 }); snd('raise', { cx: w.x }, { rate: 1.6, v: .7 }); }
    if (await k.at(4, 75)) { S.show(star, sky, 260, { r: 30, points: 8, ramp: LIGHT }); for (const [i, f] of k.all(4).entries()) drop(S, f.cx, f.my, 72, { a: 100 + i * 6, L: Math.max(40, f.my - sky[1]), ramp: LIGHT }); } await k.done();
  },
  /** 星墜の一矢: 天へ放った1本が星に届き、加速する矢の雨を呼ぶ。静けさの後、その星そのものが落ちる */
  async starfall(c) {
    const k = open(c), { S, u, main: t } = k, STAR = ['#ffffff', '#fff6c8', '#ffd860', '#d08828'], sky = [Math.min(250, t.cx + 74), S.top + 17], p = { r: 0, x: sky[0], y: sky[1], on: 1 };
    k.set(7, { toss: 16 }); for (const n of [0, 1, 2, 3, 4, 5, 6]) k.on(n, (v, l) => { snd('shot', v, { rate: 1.2 + n * .07, v: .5 }); for (const [i, f] of l.entries()) { const x = f.cx + rnd(-9, 9); S.show(star, [x, f.my], 180, { r: 11, points: 4, ramp: STAR }); S.burst(x, f.my, 4, { a: -70, fan: 80, v: [50, 150], kind: 'streak', len: 6, ramp: STAR }); if (n % 2 === i % 2) stick(S, f, x - f.cx, rnd(-6, 6), 112, 420, { ramp: STAR }); } });
    k.on(7, (v) => { p.on = 0; thud(v, 3); snd('blast', v, { rate: .6, v: 1.3 }); S.light('#fffbe8', .6, 320); S.show(blast, [v.cx, v.my], 620, { r: 52, ramp: STAR }); S.show(sunburst, [v.cx, v.my], 620, { r: 90, n: 20, ramp: STAR }); impact(S, v.cx, v.fy, { r: 130, len: 84, n: 12, ramp: STAR, dust: 22 }); S.show(ring, [v.cx, v.fy], 700, { r: 170, flat: .3, w: 6, ramp: STAR, under: true, delay: 90 }); S.burst(v.cx, v.fy, 34, { a: -90, fan: 150, v: [110, 340], gy: 300, ramp: STAR, size: [2, 5] }); for (let i = 0; i < 9; i++) S.show(star, [v.cx + rnd(-70, 70), v.my + rnd(-40, 20)], 420, { r: rnd(5, 11), points: 4, ramp: STAR, delay: 120 + i * 60 }); });
    k.on(8, (v, l) => { for (const f of l) { S.show(blast, [f.cx, f.my], 380, { r: 19, ramp: STAR }); S.dust(f.cx, f.fy, 6); } });
    // 天へ放つ1本
    S.to(S, { dim: .45 }, 300); const a0 = Math.atan2(sky[1] - (u.fy - 12), sky[0] - (u.cx - 13)) / RAD; S.to(u, { sy: .94, lean: -.12 }, 200); await draw(c, 330, { ramp: STAR, a: a0 < 0 ? a0 + 360 : a0, rate: .85, len: 18 }); u.sy = 1; const from = loose(c, { ramp: STAR, rate: .95, kick: 2 }); fly(S, from, sky, 170, 0, { ramp: STAR, tail: 40 }); u.lean = -.12;
    S.wait(170).then(() => { snd('gleam', { cx: sky[0] }, { rate: 1.6 }); S.show(star, sky, 420, { r: 26, points: 8, ramp: STAR }); S.show(ring, sky, 460, { r: 44, ramp: STAR }); p.r = 3; S.to(p, { r: 5 }, 600); });
    S.show((g, x, y, q, o, s) => { if (!p.on || p.r < .5) return; const b = 1 + Math.sin(s / 60) * .12; glow(g, p.x, p.y, p.r * 5 * b, '#ffdc80', .75); star(g, p.x, p.y, .35, { r: p.r * 2.2 * b, points: 8, ramp: STAR }, s); disc(g, p.x, p.y, p.r * .8, '#ffffff'); }, [0, 0], 760 + 1580);
    for (const n of [0, 1, 2, 3, 4, 5, 6]) { if (!await k.at(n, 105)) break; for (const f of k.all(n)) drop(S, f.cx + rnd(-8, 8), f.my, 105, { a: 104 + rnd(0, 12), ramp: STAR }); for (let i = 0; i < 2; i++) { const x = rnd(40, 170), y = rnd(96, 146); drop(S, x, y, 125, { a: 110, ramp: STAR }); S.wait(125).then(() => S.dust(x, y, 1)); } }
    // 静けさ。星だけが大きくなる
    if (await k.at(7, 800)) { S.to(S, { dim: .9 }, 260); snd('hush', u, { rate: .7 }); u.pose = 'idle'; S.to(u, { lean: -.06 }, 200); S.to(p, { r: 15 }, 520, ease.in); S.wait(260).then(() => { snd('gather', { cx: p.x }, { rate: .7 }); S.show(sight, [t.cx, t.my], 430, { r: 30, ramp: STAR, spin: 1 }); for (const f of [t]) S.to(f, { shake: .5 }, 40); }); }
    if (await k.at(7, 215)) { p.on = 0; const A = [p.x, p.y], B = [t.cx, t.my + 4], an = Math.atan2(A[1] - B[1], A[0] - B[0]) / RAD; snd('fall', t, { rate: .8, v: 1.2 }); S.show((g, x, y, q, o, s) => { const z = ease.in(q); comet(g, mix(A[0], B[0], z), mix(A[1], B[1], z), .5, { r: 15 + z * 5, a: an, len: 74, ramp: STAR }, s); }, [0, 0], 215); }
    if (await k.at(7)) { t.shake = 0; S.to(S, { dim: .15 }, 420); } await k.done();
  },
};

/* ==== サモナー ==== */
/** 召喚獣の影。p は { x, y, a（濃さ）, z（大きさ）, flip, lean, lift }。S.to で動かす。敵と同じ右向きの絵のため、左を向く場合は flip を -1 にする */
const shade = (S, id, p, ms, { tone, glowOf, under } = {}) => { const size = beastOf(id).size; S.show((g, x, y, k, o, s) => { if (p.a <= .02) return; const Y = p.y - (p.lift || 0); if (glowOf) glow(g, p.x, Y - size * .4 * p.z, size * .55 * p.z, glowOf, .5 * p.a); g.save(); g.globalAlpha *= p.a; g.translate(p.x, Y); g.rotate(p.lean || 0); g.scale(p.flip * p.z, p.z); drawFoe(g, id, -size / 2, 0, { tone, t: s }); g.restore(); }, [0, 0], ms, { under }); };
const book = (u) => [u.cx - 7, u.fy - u.alt - 13];
/** 魔典を開く。譜面の開始に合わせるため、待たない */
const recite = (c, ramp, ms, dim = .45) => { const { S, u } = c; S.to(S, { dim }, 240); u.pose = 'summon'; S.to(u, { ax: -9 }, 150); snd('chant', u); S.show(sigil, u, ms + 500, { foot: true, under: true, r: 22, ramp }); S.show(pages, book(u), ms + 420, { ramp }); gather(S, () => book(u), ms, ramp, 26, .7); };
const call = (S, u, ramp) => { u.pose = 'strike'; u.lean = .1; S.to(u, { lean: 0 }, 240); S.show(ring, book(u), 240, { r: 18, ramp }); };
const CALL = {
  /** 氷炎双牙: 炎の獣と氷の獣が左右から交互に襲い、間合いを取り直した後、同時に牙を立てて交差する */
  async twinfang(c) {
    const k = open(c), { S, u, main: t } = k, gap = t.w * .5 + 34, sal = { x: t.cx - gap - 34, y: t.fy + 4, a: 0, z: .92, flip: 1 }, fen = { x: t.cx + gap + 34, y: t.fy + 5, a: 0, z: .92, flip: -1 }, who = [sal, fen], R = [FIRE, ICE], home = [t.cx - gap, t.cx + gap];
    for (const n of [0, 1, 2, 3]) k.on(n, (v) => { const i = n % 2; if (i) { snd('bite', v, { rate: 1.1, v: .7 }); S.show(fangs, [v.cx + 4, v.my], 260, { size: .8, ramp: ICE }); S.show(spikes, [v.cx + 4, v.fy], 380, { h: 26, n: 4, w: 14, ramp: ICE }); } else { snd('flare', v, { rate: 1.2 }); S.show(blast, [v.cx - 4, v.my], 320, { r: 19, ramp: FIRE }); S.show(flame, [v.cx - 4, v.fy], 420, { h: 30, w: 12 }); } S.burst(v.cx, v.my, 9, { a: i ? 180 : 0, fan: 70, v: [70, 190], kind: 'streak', len: 8, ramp: R[i] }); });
    k.on(4, (v) => { thud(v, 2); snd('bite', v, { rate: .7, v: 1.2 }); S.show(fangs, [v.cx - 5, v.my], 420, { size: 1.5, ramp: FIRE }); S.show(blast, [v.cx - 6, v.my], 420, { r: 28, ramp: FIRE }); });
    k.on(5, (v) => { snd('shatter', v, { rate: .9 }); S.light('#e8f4ff', .22, 180); S.show(fangs, [v.cx + 5, v.my], 420, { size: 1.5, ramp: ICE }); S.show(shards, [v.cx, v.my], 520, { r: 46, n: 14, ramp: ICE }); S.show(cut, [v.cx, v.my], 320, { a: 154, len: 104, w: 5, ramp: FIRE }); S.show(cut, [v.cx, v.my], 320, { a: 26, len: 104, w: 5, ramp: ICE }); S.show(ring, [v.cx, v.fy], 440, { r: 70, flat: .32, w: 5, ramp: ICE, under: true }); });
    recite(c, FIRE, 330); S.wait(150).then(() => { shade(S, 'spirit.salamander', sal, 1720, { glowOf: '#ff8a3c' }); shade(S, 'spirit.fenrir', fen, 1720, { glowOf: '#78c8ff' }); who.forEach((p, i) => { S.show(sigil, [home[i], p.y], 620, { r: 26, ramp: R[i], under: true }); snd('summon', { cx: p.x }, { rate: 1.1 + i * .2, v: .7 }); S.to(p, { a: 1, x: home[i] }, 210, ease.out); }); }); await S.wait(300); call(S, u, FIRE);
    // 交互の襲撃。飛び込む側と、引く側が入れ替わる
    for (const n of [0, 1, 2, 3]) { if (!await k.at(n, 92)) break; const i = n % 2, p = who[i], s = i ? 1 : -1; snd('dash', { cx: p.x }, { rate: 1.2 + n * .06, v: .6 }); S.to(p, { x: t.cx + s * (t.w * .28 + 14), lift: 7, lean: -s * .12 }, 90, ease.in).then(() => S.to(p, { x: home[i], lift: 0, lean: 0 }, 150, ease.out)); }
    if (await k.at(4, 370)) { S.to(S, { dim: .66 }, 160); snd('growl', t, { rate: 1.1 }); who.forEach((p, i) => { const s = i ? 1 : -1; S.to(p, { x: home[i] + s * 20, lean: s * .1, z: 1.02 }, 230, ease.out); S.during(230, () => S.grain({ x: p.x + rnd(-16, 16), y: p.y - rnd(0, 30), vy: -40, size: 2.4, ms: 260, ramp: R[i] })); }); t.shake = .4; }
    if (await k.at(4, 105)) { t.shake = 0; snd('roar', t, { rate: 1.4, v: .7 }); snd('leap', t); who.forEach((p, i) => { const s = i ? 1 : -1; S.to(p, { x: t.cx - s * (gap + 26), lift: 13, lean: -s * .16 }, 215, ease.both).then(() => S.to(p, { a: 0, lift: 0 }, 260)); }); }
    if (await k.at(4)) S.to(S, { dim: .15 }, 300); await k.done();
  },
  /** 巨獣聖槍: 巨獣の影が左右の足で大地を踏み鳴らし、動けない敵を、天からの光の槍が3本で囲み、最後の1本が貫く */
  async colossalance(c) {
    const k = open(c), { S, u, main: t } = k, top = S.top, H = ['#ffffff', '#fff4c8', '#ffd870', '#c89030'], b = { x: t.cx + 6, y: t.fy + 16, a: 0, z: 1.7, flip: 1, lift: 0, lean: 0 };
    for (const n of [0, 1]) k.on(n, (v) => { const x = v.cx + (n ? 15 : -15); thud(v, 2); snd('hoof', v, { rate: .6 }); S.shake(7); impact(S, x, v.fy + 2, { r: 74, len: 58, n: 9, ramp: EARTH, dust: 14 }); S.show(boulders, [x, v.fy], 520, { h: 34, n: 6, w: 34, ramp: EARTH }); S.show(claws, [v.cx, v.my], 340, { r: 34, n: 3, a: n ? 60 : 120, ramp: EARTH }); });
    k.set(1, { toss: 8 }); const sp = [[-24, 62], [26, 118], [2, 92]], pinned = [];
    for (const n of [2, 3, 4]) k.on(n, (v) => { const [dx, a] = sp[n - 2]; snd('pierce', v, { rate: 1.1 + n * .06 }); S.show(star, [v.cx + dx * .5, v.my], 240, { r: 20, points: 4, ramp: H }); S.show(ring, [v.cx + dx * .5, v.fy], 320, { r: 26, flat: .32, ramp: H, under: true }); S.burst(v.cx + dx * .5, v.my, 9, { a: -90, fan: 130, v: [60, 190], kind: 'streak', len: 8, ramp: H }); pinned.push([dx, a]); });
    k.on(5, (v) => { thud(v, 2); snd('beam', v, { rate: .75, v: 1.2 }); snd('toll', v, { rate: .8 }); S.light('#fff8dc', .42, 280); pinned.length = 0; S.show(rift, [v.cx, top], 620, { w: 13, ramp: H }); S.show(sunburst, [v.cx, v.my], 560, { r: 66, n: 18, ramp: H }); impact(S, v.cx, v.fy, { r: 104, len: 60, n: 10, ramp: H }); for (let i = 0; i < 8; i++) S.show(plume, [v.cx + rnd(-50, 50), v.my - rnd(10, 60)], 900, { fall: 40, sway: 8, ramp: H, seed: i }); });
    recite(c, EARTH, 380, .5); S.wait(170).then(() => { shade(S, 'spirit.behemoth', b, 1260, { tone: '#241628', glowOf: '#b07840', under: true }); snd('growl', t, { rate: .6 }); S.to(b, { a: .92 }, 260); }); await S.wait(360); call(S, u, EARTH);
    for (const n of [0, 1]) { if (n === 1 && !await k.at(1, 330)) break; if (!n && !await k.at(0, 190)) break; const s = n ? 1 : -1; S.to(b, { lift: 24, lean: s * .1, x: t.cx + 6 + s * 8 }, n ? 230 : 110, ease.out); if (await k.at(n, 78)) S.to(b, { lift: 0, lean: -s * .04 }, 76, ease.in3); }
    if (await k.at(2, 380)) { S.to(b, { a: 0 }, 260); S.to(S, { dim: .72 }, 260); snd('wings', u, { rate: .8 }); snd('ray', u, { rate: 1.2, v: .7 }); u.pose = 'win'; aura(S, u, 700, H, 11); S.show(sunburst, [t.cx, top + 6], 1500, { r: 120, ramp: H, n: 16, alpha: .4, under: true }); S.show((g) => glow(g, t.cx, top + 8, 60, '#ffe8a0', .7), [0, 0], 1500, { under: true }); }
    // 天に3本の槍が並び、順に落ちる
    const shot = (n, ms) => { const [dx, a] = sp[n - 2], L = 150, C = Math.cos(a * RAD), D = Math.sin(a * RAD); S.show((g, x, y, q, o, s) => { const d = (1 - q) * L; spear(g, t.cx + dx * .5 - C * d, t.my - D * d, .4, { len: 62, w: 4, a, ramp: H }, s); }, [0, 0], ms); };
    S.show((g, x, y, q, o, s) => { for (const [dx, a] of pinned) spear(g, t.cx + dx * .5, t.my + 8, .4, { len: 56, w: 3.4, a, ramp: H }, s); }, [0, 0], 2300);
    for (const n of [2, 3, 4]) { if (!await k.at(n, 82)) break; snd('shot', t, { rate: .9 + n * .08, v: .6 }); shot(n, 82); }
    if (await k.at(5, 400)) { S.to(S, { dim: .86 }, 180); snd('hush', t, { rate: .8 }); S.show(sigil, [t.cx, t.fy], 520, { r: 40, ramp: H, under: true }); S.show((g, x, y, q, o, s) => { spear(g, t.cx, top + 34 - ease.out(q) * 10, .4, { len: 96, w: 7, a: 90, ramp: H }, s); glow(g, t.cx, top + 24, 14 + q * 30, '#fff0b8', .7); }, [0, 0], 340); t.shake = .5; }
    if (await k.at(5, 62)) { t.shake = 0; u.pose = 'strike'; snd('fall', t, { rate: 1.6 }); S.show((g, x, y, q, o, s) => spear(g, t.cx, mix(top + 24, t.my + 14, ease.in(q)), .4, { len: 104, w: 8, a: 90, ramp: H }, s), [0, 0], 62); } if (await k.at(5)) S.to(S, { dim: .2 }, 420);
    await k.done();
  },
  /** 四元の戦列: 四色の戦乙女が、異なる足並みで敵陣を駆け抜ける。天に整列した四騎は、1体に向けて槍をそろえる */
  async elementline(c) {
    const k = open(c), { S, u, main: t } = k, R = [FIRE, WATER, WIND, EARTH], top = S.top, l = right(S.F.filter((f) => f.hp > 0 && !f.hide)), [gx, gy] = center(l), kn = R.map((ramp, i) => ({ x: 292 + (i % 2) * 14, y: top + 26 + i * 16, a: 0, z: .8, ramp, lean: 0 })), lane = [-10, 6, -2, 10], fx = [(f) => S.show(flame, [f.cx, f.fy], 420, { h: f.tall * .6 + 14, w: f.w * .24 + 5 }), (f) => S.show(geyser, [f.cx, f.fy], 460, { h: f.tall * .6 + 16, w: 13, ramp: WATER }), (f) => S.show(slices, [f.cx, f.my], 340, { r: 24, n: 6, ramp: WIND }), (f) => S.show(spikes, [f.cx, f.fy], 460, { h: f.tall * .6 + 12, n: 5, w: f.w * .36 + 4, ramp: EARTH, thick: 1.3 })];
    for (const n of [0, 1, 2, 3]) k.on(n, (v, a) => { for (const f of a) { fx[n](f); S.show(cut, [f.cx, f.my], 280, { a: 176 + (n % 2) * 14, len: 66, w: 4, ramp: R[n] }); } if (n === 3) thud(v, 1); });
    for (const n of [4, 5, 6, 7]) k.on(n, (v) => { const i = n - 4; snd('pierce', v, { rate: .9 + i * .1 }); S.show(star, [v.cx, v.my], 240, { r: 18 + i * 3, points: 4, ramp: R[i] }); S.burst(v.cx, v.my, 9, { a: -90, fan: 150, v: [80, 220], kind: 'streak', len: 9, ramp: R[i] }); if (i === 3) { thud(v, 2); snd('toll', v, { rate: .9 }); S.light('#fffbe8', .4, 260); S.show(sunburst, [v.cx, v.my], 560, { r: 78, n: 20, ramp: LIGHT }); impact(S, v.cx, v.fy, { r: 104, len: 58, n: 10, ramp: LIGHT }); R.forEach((ramp, j) => S.show(ring, [v.cx, v.fy], 560, { r: 46 + j * 26, flat: .32, w: 4, ramp, under: true, delay: j * 50 })); } });
    recite(c, LIGHT, 380, .56); S.show((g, x, y, q, o, s) => { for (const p of kn) if (p.a > .02) { g.save(); g.globalAlpha *= p.a; g.translate(p.x, p.y); g.rotate(p.lean); valkyrie(g, 0, 0, .4, { size: p.z, ramp: p.ramp }, s); g.restore(); } }, [0, 0], 480 + 1980);
    kn.forEach((p, i) => S.wait(130 + i * 55).then(() => { snd('summon', { cx: p.x }, { rate: 1.1 + i * .12, v: .5 }); S.show(star, [p.x, p.y], 240, { r: 16, points: 4, ramp: p.ramp }); S.to(p, { a: 1 }, 140); })); await S.wait(360); call(S, u, LIGHT);
    // 炎は鋭く、水は滑らかに、風は最も速く、土は一拍遅れて重く駆ける
    const run = [150, 190, 105, 235]; for (const n of [0, 1, 2, 3]) { if (!await k.at(n, run[n] * .55)) break; const p = kn[n]; snd(n === 3 ? 'hoof' : 'dash', { cx: p.x }, { rate: [1.1, .95, 1.4, .7][n], v: .8 }); S.to(p, { y: gy - 14 + lane[n], lean: -.18 }, run[n] * .4, ease.out); S.to(p, { x: -40 }, run[n] * 1.5, [ease.in, ease.both, ease.line, ease.in][n]).then(() => { p.a = 0; }); S.during(run[n] * 1.4, () => { for (let i = 0; i < 2; i++) S.grain({ x: p.x + rnd(0, 24), y: p.y + rnd(-10, 10), vx: rnd(20, 70), size: rnd(1.5, 3.5), end: .5, ms: rnd(180, 340), ramp: p.ramp }); }); }
    // 天に整列し、槍をそろえる
    if (await k.at(4, 480)) { S.to(S, { dim: .78 }, 220); snd('wings', u, { rate: .9 }); snd('ray', u, { v: .7 }); u.pose = 'win'; kn.forEach((p, i) => { p.x = t.cx + (i - 1.5) * 34; p.y = top + 6; p.lean = 0; p.z = .72; S.to(p, { a: 1, y: top + 26 + Math.abs(i - 1.5) * 4 }, 230, ease.out); }); S.wait(240).then(() => { snd('clang', t, { rate: 1.3, v: .6 }); for (const p of kn) S.show(star, [p.x, p.y + 6], 220, { r: 13, points: 4, ramp: p.ramp }); S.show(sigil, [t.cx, t.fy], 420, { r: 36, ramp: LIGHT, under: true }); }); }
    for (const n of [4, 5, 6, 7]) { if (!await k.at(n, 66)) break; const p = kn[n - 4], A = [p.x, p.y + 8], B = [t.cx, t.my + 6], a = Math.atan2(B[1] - A[1], B[0] - A[0]) / RAD; if (n === 4) u.pose = 'strike'; snd('shot', t, { rate: 1 + (n - 4) * .1, v: .6 }); S.show((g, x, y, q, o, s) => spear(g, mix(A[0], B[0], ease.in(q)), mix(A[1], B[1], ease.in(q)), .4, { len: 70, w: 4.4, a, ramp: p.ramp }, s), [0, 0], 66); S.show(beam, A, 190, { x1: B[0], y1: B[1], w: 2.6, ramp: p.ramp, delay: 40 }); S.wait(200).then(() => S.to(p, { a: 0, y: p.y - 14 }, 260)); }
    if (await k.at(7)) S.to(S, { dim: .15 }, 420); await k.done();
  },
};
export const FUSE_HUNT = { ...BOW, ...CALL };
