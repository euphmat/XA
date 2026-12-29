// 合体技の動き（双剣士、リーパー）。書き方の規則は fuse-moves.js と同じ
import { RAMP, TAU, RAD, ease, clamp, mix, disc, glow, arc, cut, star, ring, whirl, gust, bolt } from './effects.js';
import { crescent, sunburst, rift, ribbon, blast } from './arts.js';
import { shards, clock } from './arts-grand.js';
import { vortex, slices } from './elem-fx.js';
import { rose, moonrise, crossed } from './arts-hunt.js';
import { SOUL, scythe, hands, wisp, guillotine } from './arts-soul.js';
import { sever, stark } from './arts-reaper.js';
import { drawChar, drawFoe, beastOf } from './gfx.js';
import { thud } from './score.js';
import { open, light, hoist, slash, coil, dash, impact, gash, streaks } from './fuse-kit.js';
import { snd, rnd, go, jump, twirl } from './motion.js';
import { center, gather, aura } from './skill-moves.js';
import { DARK, BLOOD, PALE, offer, reapSoul } from './scythe-moves.js';

const { cut: CUT, wind: WIND, pink: PINK } = RAMP, ANGLES = [128, 50, 168, 22, 98, 146, 74, 8];
/** 分身。at(進み, 経過) が足元の位置を返す */
const clone = (S, u, at, ms, { pose = 'strike', a = -96, b = -84, tone, alpha = .8, flip = 1 } = {}) => S.show((g, x, y, k, o, s) => { const [X, Y] = at(k, s), q = Math.min(1, k * 6, (1 - k) * 5); if (q <= 0) return; g.save(); g.globalAlpha *= alpha * q; g.translate(X, Y); g.scale(flip, 1); drawChar(g, u.src, pose, 0, 0, { t: s, angle: a, angle2: b, tone }); g.restore(); }, [0, 0], ms);
/** 1本の鋭い太刀筋と、その方向へ飛ぶ火花 */
const slit = (S, x, y, a, { len = 78, w = 4, ramp = CUT, n = 7, ms = 250 } = {}) => { S.show(cut, [x, y], ms, { a, len, w, ramp, delay: -30 }); S.burst(x, y, n, { a: a > 90 ? a : a + 180, fan: 46, v: [80, 220], kind: 'streak', len: 8, ms: [140, 280], ramp }); };
/** 双剣の構えを、左右入れ替えて振る */
const twin = (S, u, n, ms = 60) => { const f = n % 2; u.pose = f ? 'slash2' : 'strike'; u.wa = f ? -120 : 70; u.wa2 = f ? 70 : -120; snd('swing', u, { rate: 1.25 + (n % 4) * .08, v: .7 }); S.to(u, { wa: f ? 70 : -120, wa2: f ? -120 : 70 }, ms, ease.out); };
/** 命中の瞬間だけ、すべてを影絵にする */
const still = (S, l, ms = 26) => { if (!S.quiet) S.show(stark, [0, 0], ms, { draw: (g) => { for (const v of l) { if (v.side === 'f') { const id = v.src.id, z = beastOf(id).size; drawFoe(g, id, v.cx - z / 2, v.fy - v.alt, { tone: '#ffffff', t: 0 }); } else drawChar(g, v.src, 'harvest', v.cx, v.fy - v.alt, { t: 0, angle: v.wa, angle2: v.wa2, tone: '#ff5068' }); } } }); };
const visible = (S) => S.F.filter((f) => f.hp > 0 && !f.hide);

const DUAL = {
  /** 天翔十字: 斬り上げと同時に宙へ舞い、風をまとって4回転。頂点で一瞬静止し、着地と同時に大きな十字を刻む */
  async skycross(c) {
    const k = open(c), { S, u, main: t } = k; k.set(1, { toss: 8 }); let spin = null;
    k.on(0, (v) => gash(S, v.cx, v.my, 62, { len: 72, r: 28 })); k.on(1, (v) => { gash(S, v.cx, v.my - 4, 118, { len: 72, r: 30 }); S.show(gust, [v.cx, v.fy], 380, { ramp: WIND }); S.burst(v.cx, v.fy, 10, { a: -90, fan: 70, v: [90, 230], kind: 'streak', len: 9, ramp: WIND }); });
    for (const n of [2, 3, 4, 5]) k.on(n, (v) => { const y = v.my; S.show(arc, [v.cx, y], 260, { r: 30 + n * 2, from: n % 2 ? 20 : 200, to: n % 2 ? 300 : 480, w: 11, ramp: n % 2 ? CUT : WIND, flat: .5, delay: -40 }); slit(S, v.cx, y, ANGLES[n], { len: 58, ramp: WIND, n: 6 }); });
    k.on(6, (v) => { S.show(cut, [v.cx, v.my], 420, { a: 128, len: 150, w: 7, ramp: CUT }); S.dust(v.cx, v.fy, 10); });
    k.on(7, (v) => { thud(v, 2); snd('slash', v, { rate: .8 }); S.show(crossed, [v.cx, v.my], 640, { len: 88, w: 7, ramp: WIND, a: 52 }); S.show(sunburst, [v.cx, v.my], 420, { r: 52, n: 12, ramp: WIND }); impact(S, v.cx, v.fy, { r: 92, len: 44, n: 7, ramp: WIND }); S.show(shards, [v.cx, v.my], 420, { r: 44, n: 10, ramp: WIND }); });
    u.pose = 'ready'; u.wa = 100; u.wa2 = 118; S.to(u, { sy: .86, lean: -.12 }, 110); await S.wait(118); u.sy = 1; await dash(S, u, t, 128, { gap: 1 });
    if (await k.at(0, 26)) { twin(S, u, 0, 50); u.pose = 'rise'; hoist(S, t, 34, 150); jump(S, u, u.cx - 1, u.fy, 60, 0); S.to(u, { alt: 40 }, 190, ease.out); u.trail = true; streaks(S, u, 190, WIND, 2); }
    // 宙での4回転。回るほど、間隔が詰まる
    if (await k.at(2, 130)) { u.pose = 'slash2'; spin = twirl(S, u, 330, { rate: 15 }); snd('spin', u, { rate: 1.3 }); S.show(whirl, [t.cx, t.my - 6], 420, { r: 40, ramp: WIND }); S.to(u, { alt: 50 }, 320); hoist(S, t, 40, 260); for (const n of [2, 3, 4, 5]) S.wait(k.start + k.score[n].t - S.T - 18).then(() => { if (k.has(n)) { snd('sweep', u, { rate: 1.2 + n * .1, v: .6 }); u.wa = -90; u.wa2 = 90; go(S, u, t.cx + (n % 2 ? -12 : 14), u.fy, 50); } }); }
    // 頂点の静止
    if (await k.at(6, 392)) { spin?.(); u.trail = false; u.pose = 'leap'; u.wa = 30; u.wa2 = -30; go(S, u, t.cx + 40, u.fy, 190, ease.out, { alt: 74, turn: 0, lean: 0 }); S.to(S, { dim: .55 }, 160); hoist(S, t, 30, 200); snd('hush', u, { rate: 1.3, v: .7 }); }
    if (await k.at(6, 170)) { u.pose = 'cross'; u.wa = 24; u.wa2 = -24; snd('gleam', u, { rate: 1.3 }); S.show(star, [u.cx - 3, u.fy - u.alt - 13], 220, { r: 26, points: 4, ramp: WIND }); gather(S, () => [u.cx, u.fy - u.alt - 12], 130, WIND, 24, .8); }
    if (await k.at(6, 74)) { u.pose = 'strike'; u.trail = true; snd('fall', u, { rate: 1.7 }); streaks(S, u, 74, WIND, 4); hoist(S, t, 0, 72, ease.in); go(S, u, t.cx + t.w * .32 + 9, t.fy + 2, 72, ease.in, { alt: 0 }); S.to(u, { wa: -124, wa2: -56, lean: .24 }, 70); }
    if (await k.at(6)) { u.trail = false; S.to(S, { dim: .1 }, 260); S.to(u, { sy: .88 }, 40); } if (await k.at(7, -160)) S.to(u, { sy: 1, lean: .06 }, 200);
    await k.done();
  },
  /** 幻影薔薇: 3体の分身と入り乱れ、間合いを外しながら6回斬る。散った血の花びらが敵を包み、納刀とともに大輪が開く */
  async phantomrose(c) {
    const k = open(c), { S, u, main: t } = k, seat = [[30, 4], [-32, 2], [16, -20], [-18, 14]], who = [0, 1, 2, 0, 3, 1], fly = [];
    const bleed = (v, n) => { for (let i = 0; i < n; i++) { const e = { a: rnd(0, TAU), r: rnd(4, 10), R: rnd(20, 40), y: rnd(-20, 16), v: rnd(.0036, .0062), z: rnd(1.4, 2.8), T: S.T }; fly.push(e); } };
    for (const n of [0, 1, 2, 3, 4, 5]) k.on(n, (v) => { slit(S, v.cx, v.my + (n % 3 - 1) * 5, ANGLES[n], { len: 70, ramp: n % 2 ? BLOOD : PINK, n: 6 }); snd('petal', v, { rate: 1 + n * .08, v: .6 }); bleed(v, 7); });
    k.on(6, (v) => { fly.length = 0; thud(v, 2); snd('bloom', v, { rate: .9, v: 1.3 }); S.light('#ff5070', .28, 260); S.show(rose, [v.cx, v.my], 900, { r: 42, ramp: BLOOD }); S.show(ring, [v.cx, v.my], 480, { r: 66, w: 4, ramp: PINK }); S.show(crossed, [v.cx, v.my], 380, { len: 62, w: 5, ramp: PINK, a: 40 }); for (let i = 0; i < 26; i++) S.grain({ kind: 'leaf', x: v.cx, y: v.my, vx: rnd(-170, 170), vy: rnd(-170, 60), gy: 120, drag: .95, size: rnd(2, 4), ms: rnd(600, 1100), ramp: i % 2 ? PINK : BLOOD }); for (let i = 0; i < 2; i++) S.show(ribbon, [v.cx, v.my], 560, { x1: u.cx, y1: u.my, amp: 12, w: 4, ramp: BLOOD, phase: i * 2.4, delay: 160 }); });
    S.show((g, x, y, q, o, s) => { for (const e of fly) { const z = clamp((S.T - e.T) / 260), a = e.a + (S.T - e.T) * e.v, r = mix(e.r, e.R * (k.tight || 1), ease.out(z)), X = t.cx + Math.cos(a) * r, Y = t.my + e.y * (k.tight || 1) + Math.sin(a) * r * .38; g.save(); g.translate(X, Y); g.rotate(a * 2); g.scale(1, .55); disc(g, 0, 0, e.z, Math.sin(a) > 0 ? '#ff9cb8' : '#d02848'); g.restore(); } }, [0, 0], 340 + 1300);
    // 分身が散る
    S.to(S, { dim: .5 }, 260); u.pose = 'cross'; u.wa = 30; u.wa2 = -30; aura(S, u, 200, PINK, 6); snd('vanish', u, { rate: 1.1 }); for (const [i, [dx, dy]] of seat.entries()) if (i) clone(S, u, (q) => { const e = ease.out(clamp(q * 3)); return [mix(u.cx, t.cx + dx * 1.5 + 26, e), mix(u.fy, t.fy + dy, e)]; }, 330, { pose: 'run', tone: i % 2 ? '#ff9cc0' : '#ffd0e4', alpha: .7 }); await S.wait(130); u.trail = true; snd('dash', u, { rate: 1.3 }); await go(S, u, t.cx + seat[0][0] + 16, t.fy + seat[0][1], 150, ease.both); u.trail = false;
    let side = 1; for (const n of [0, 1, 2, 3, 4, 5]) { if (!await k.at(n, n === 1 || n === 4 ? 34 : 60)) break; const i = who[n], [dx, dy] = seat[i], d = Math.sign(dx);
      if (!i) { twin(S, u, n, 50); u.trail = true; const x1 = t.cx - side * (t.w * .3 + 24); side = -side; go(S, u, x1, t.fy + dy, 100, ease.out).then(() => { u.trail = false; u.flip = x1 < t.cx ? -1 : 1; }); } else { snd('evade', { cx: t.cx + dx }, { rate: 1.3 + i * .1, v: .5 }); clone(S, u, (q) => [t.cx + mix(dx * 1.7, -dx * 1.5, ease.both(q)), t.fy + dy], 190, { flip: d > 0 ? 1 : -1, tone: ['', '#ff9cc0', '#ffd0e4', '#ffb0c8'][i], alpha: .9 }); } }
    // 花びらが敵を包み、使い手は背を向けて納刀する
    if (await k.at(6, 560)) { k.tight = 1; S.to(S, { dim: .78 }, 240); u.trail = true; snd('evade', u); go(S, u, t.cx + t.w * .5 + 36, t.fy + 3, 170, ease.out).then(() => { u.trail = false; u.flip = -1; u.pose = 'idle'; u.wa = 60; u.wa2 = 60; }); S.during(500, () => { k.tight = Math.max(.42, k.tight - .011); }); snd('gather', t, { rate: 1.2 }); S.show(vortex, [t.cx, t.my], 560, { r: 24, ramp: [...PINK, '#4a0818'] }); }
    if (await k.at(6, 210)) { S.to(u, { wa: 128, wa2: 128 }, 170, ease.in); snd('hush', u, { rate: 1.4 }); t.shake = .5; } if (await k.at(6, 34)) { snd('lock', u, { rate: 1.6 }); S.show(star, [u.cx + 4, u.fy - 11], 200, { r: 15, points: 4, ramp: PINK }); } if (await k.at(6)) { t.shake = 0; S.to(S, { dim: .1 }, 420); }
    await k.done();
  },
  /** 紅月千刃: 三、三、二、一の拍子で敵を移りながら斬り、紅い月を背に舞い上がる。月は最後の一閃で割れる */
  async crimsonthousand(c) {
    const k = open(c), { S, u } = k, l0 = visible(S), [mx, my] = center(l0), M = [mx + 44, S.top + 50], moon = { a: 0, r: 27, y: M[1] + 26, split: 0 }, side = { v: 1 };
    S.show((g, x, y, q, o, s) => { if (moon.a < .02) return; const d = moon.split; for (const e of d ? [-1, 1] : [0]) { g.save(); g.globalAlpha *= moon.a; if (e) { g.translate(e * d * 9, -e * d * 5); g.beginPath(); const n = [[-70, 28], [70, -40]]; g.moveTo(M[0] + n[0][0], moon.y + n[0][1]); g.lineTo(M[0] + n[1][0], moon.y + n[1][1]); g.lineTo(M[0] + (e > 0 ? 90 : 90), moon.y + (e > 0 ? 90 : -90)); g.lineTo(M[0] - 90, moon.y + (e > 0 ? 90 : -90)); g.closePath(); g.clip(); } moonrise(g, M[0], moon.y, .5, { r: moon.r, ramp: BLOOD }, s); g.restore(); } }, [0, 0], 340 + 2200, { under: true });
    const hit = (n, v) => { slit(S, v.cx, v.my + (n % 3 - 1) * 6, ANGLES[n % 8], { len: 82, ramp: n % 3 === 1 ? CUT : BLOOD, n: 7 }); S.burst(v.cx, v.my, 5, { v: [50, 150], gy: 300, size: [1.5, 3], ms: [300, 560], ramp: BLOOD }); };
    for (let n = 0; n < 8; n++) k.on(n, (v) => hit(n, v)); k.on(8, (v) => { hit(8, v); thud(v, 1); S.show(crossed, [v.cx, v.my], 420, { len: 58, w: 5, ramp: BLOOD, a: 48 }); });
    k.set(9, { gap: 34 }); k.on(9, (v, l) => { moon.split = .1; S.to(moon, { split: 2.2, a: 0 }, 620, ease.out); snd('glass', { cx: M[0] }, { rate: .7, v: 1.1 }); snd('slash', v, { rate: .65 }); S.light('#ff3048', .3, 280); S.show(shards, [M[0], moon.y], 760, { r: 74, n: 18, ramp: BLOOD }); S.show(cut, [M[0], moon.y], 460, { a: 151, len: 190, w: 5, ramp: ['#ffffff', '#ffd8d8', '#ff6070', '#b01c30'] }); for (const [i, f] of l.entries()) { S.show(cut, [f.cx, f.my], 460, { a: 151, len: 110, w: 6, ramp: BLOOD, delay: i * 34 }); S.burst(f.cx, f.my, 12, { v: [60, 210], gy: 300, size: [2, 4], ms: [380, 760], ramp: BLOOD }); S.show(ribbon, [f.cx, f.my], 440, { x1: u.cx, y1: u.my, amp: 14, w: 5, ramp: BLOOD, phase: i * 2, delay: 90 + i * 40 }); } });
    S.to(S, { dim: .62 }, 320); S.to(moon, { a: 1, y: M[1] }, 760, ease.out); snd('toll', { cx: M[0] }, { rate: .8, v: .8 }); u.pose = 'ready'; u.wa = 60; u.wa2 = 100; S.to(u, { sy: .88, lean: -.12 }, 180); await S.wait(200); u.sy = 1;
    // 同じ相手への連続の太刀は、左右へ通り抜けながら放つ
    const pass = (v, ms) => { u.trail = true; u.flip = side.v > 0 ? 1 : -1; const x = v.cx - side.v * (v.w * .34 + 16); side.v = -side.v; return go(S, u, x, v.fy + 2, ms, ease.out, { lean: .16 }); }, beat = async (n, ms) => { if (!await k.at(n, ms)) return; twin(S, u, n, ms); pass(k.t(n), ms + 14); };
    const gate = [[0, 124], [3, 170], [6, 150], [8, 130]]; for (const [g0, ms] of gate) { if (!await k.at(g0, ms)) break; const v = k.t(g0); side.v = u.cx >= v.cx ? 1 : -1; u.trail = true; u.pose = 'run'; snd('dash', u, { rate: 1.2 + g0 * .04 }); go(S, u, v.cx + side.v * (v.w * .34 + 20), v.fy + 2, ms - 52, ease.both); const e = [2, 5, 7, 8][gate.findIndex((x) => x[0] === g0)]; for (let n = g0; n <= e; n++) await beat(n, n === g0 ? 44 : 34); if (e === 8) { await S.wait(60); u.lean = .1; } }
    // 紅い月を背に
    if (await k.at(9, 500)) { u.trail = true; u.flip = 1; snd('leap', u, { rate: .9 }); S.dust(u.cx, u.fy, 8); S.to(S, { dim: .86 }, 240); u.pose = 'leap'; u.lean = 0; S.to(moon, { r: 33 }, 360); go(S, u, M[0], my + 18, 260, ease.out); await S.to(u, { alt: Math.max(20, my + 18 - M[1] - 13) }, 260, ease.out); u.trail = false; u.pose = 'cross'; u.wa = 34; u.wa2 = -34; snd('hush', u, { rate: .9 }); }
    if (await k.at(9, 130)) { snd('gleam', u, { rate: 1.1 }); S.show(star, [u.cx, u.fy - u.alt - 14], 240, { r: 28, points: 4, ramp: ['#ffffff', '#ffe0e0', '#ff7080', '#b01c30'] }); } if (await k.at(9, 46)) { twin(S, u, 1, 46); u.pose = 'slash2'; } if (await k.at(9, -120)) { S.to(S, { dim: .2 }, 460); await S.wait(180); u.pose = 'leap'; u.trail = true; await S.to(u, { alt: 0 }, 200, ease.in); u.trail = false; u.pose = 'ready'; S.dust(u.cx, u.fy, 6); }
    await k.done();
  },
};

/* ==== リーパー ==== */
/** 弔いの鐘。swing は傾き（ラジアン） */
function bell(g, x, y, t, { r = 17, swing = 0, a = 1 }) {
  if (a < .02) return; g.save(); g.globalAlpha *= a; glow(g, x, y + r * .6, r * 2.6, '#8040c0', .6); g.translate(x, y); g.rotate(swing); const INK = '#0e0818', C = ['#e8d8a8', '#a888c0', '#5c4080', '#2c1c48'], h = r * 1.7, W = (p) => r * (.3 + .36 * Math.sin(Math.min(1, p * 2.6) * Math.PI / 2) + .42 * p ** 5);
  g.fillStyle = INK; g.fillRect(-r * .16, -r * .36, r * .32, r * .4); for (let j = 0; j <= h; j += .5) { const w = W(j / h) + 1; g.fillStyle = INK; g.fillRect(-w, j, w * 2, .75); }
  for (let j = .75; j <= h - .75; j += .5) { const p = j / h, w = W(p); for (const [b, e, i] of [[-1, 1, 2], [-.82, .5, 1], [-.7, -.36, 0], [.62, 1, 3]]) { g.fillStyle = C[p > .8 && p < .86 ? 3 : p > .16 && p < .2 ? 3 : i]; g.fillRect(b * w, j, (e - b) * w, .75); } }
  disc(g, -Math.sin(swing) * r * .5, h + r * .12, r * .2, INK); disc(g, -Math.sin(swing) * r * .5, h + r * .1, r * .13, C[0]); g.restore();
}
/** 大鎌を引いて構える、振り抜く */
const wind = (S, u, ms, { wa = 92, lean = -.16, sy = .92 } = {}) => { u.pose = 'reap'; u.wa = 40; return S.to(u, { wa, lean, sy }, ms, ease.both); };
const mow = (S, u, ms = 80, { to = -128, rate = 1 } = {}) => { snd('reave', u, { rate }); u.pose = 'strike'; S.wait(ms * .55).then(() => { u.pose = 'harvest'; }); return S.to(u, { wa: to, lean: .22, sy: 1 }, ms, ease.in); };
const swathe = (S, t, { r = 40, w = 17, up, ramp = DARK, ms = 320 } = {}) => { S.show(arc, [t.cx + 9, t.my], ms, { r, from: up ? 100 : -80, to: up ? 270 : -262, w, ramp, delay: -70 }); S.show(cut, [t.cx, t.my], ms, { a: up ? 30 : 150, len: 100, w: 6, ramp, delay: -20 }); };
const REAP = {
  /** 亡者の断頭台: 地中の手が四度、敵をつかみ直しながら刑台へ引き据える。物音の絶えた後、刃だけが落ちる */
  async deadscaffold(c) {
    const k = open(c), { S, u, main: t } = k, p = { d: 0, on: 0 }, H = ['#e0fff0', '#8cd0c0', '#4a7c8c', '#1c2444'], h = Math.min(128, t.tall + 62), seen = new Set();
    for (const n of [0, 1, 2, 3]) { k.set(n, { gap: 16 }); k.on(n, (v, l) => { snd('gore', v, { rate: .7 + n * .08, v: .5 }); for (const f of l) { if (n % 2 === 0 || !seen.has(f)) S.show(hands, [f.cx + (n - 1.5) * 3, f.fy + 3], n ? 620 : 760, { n: 3 + n, h: 20 + n * 6 + f.tall * .16, w: f.w * .34 + 7, ramp: H }); seen.add(f); S.show(ring, [f.cx, f.fy], 260, { r: 22 + n * 4, flat: .3, ramp: H, under: true }); S.burst(f.cx, f.fy, 5, { a: -90, fan: 90, v: [40, 130], ramp: H }); S.to(f, { sy: .97 - n * .025 }, 50).then(() => (f === t ? null : S.to(f, { sy: 1 }, 160))); } }); }
    k.on(4, (v) => { v.sy = 1; v.shake = 0; thud(v, 3); snd('slash', v, { rate: .6, v: 1.2 }); snd('slab', v, { rate: .7 }); S.light('#e8d8ff', .4, 240); still(S, [v, u]); S.show(sever, [v.cx, v.my], 620, { a: 178, d: 6, ramp: RAMP.moon }); S.show(cut, [v.cx, v.my], 420, { a: 178, len: 170, w: 8, ramp: PALE }); impact(S, v.cx, v.fy, { r: 110, len: 62, n: 10, ramp: DARK, dust: 18 }); S.burst(v.cx, v.my, 26, { a: -90, fan: 150, v: [80, 260], gy: 340, size: [2, 4.5], ms: [420, 900], ramp: BLOOD }); for (let i = 0; i < 5; i++) S.show((g, X, Y, q, o, s) => wisp(g, X + (i - 2) * 11 + Math.sin(s / 130 + i * 2) * 5, Y - ease.out(q) * (46 + (i % 3) * 16), q, { size: .8 + (i % 2) * .3, ramp: SOUL, tail: [0, 1] }, s), [v.cx, v.my], 760, { delay: 90 + i * 60 }); });
    S.show((g, x, y, q, o, s) => { if (p.on < .02) return; g.save(); g.globalAlpha *= Math.min(1, p.on * 1.6); g.beginPath(); g.rect(t.cx - 60, t.fy + 4 - (h + 30) * p.on, 120, (h + 30) * p.on + 4); g.clip(); guillotine(g, t.cx, 0, .5, { h, w: Math.max(17, t.w * .42), drop: p.d, floor: t.fy + 3 }, s); g.restore(); }, [0, 0], 380 + 1180 + 640);
    // 石突きで大地を鳴らす
    S.to(S, { dim: .6 }, 260); wind(S, u, 170, { wa: 20, lean: -.06, sy: 1 }); S.to(u, { alt: 9 }, 190, ease.out); snd('gloom', u, { rate: .8 }); if (await k.at(0, 130)) { u.pose = 'kneel'; u.wa = 8; S.to(u, { alt: 0 }, 60, ease.in).then(() => { snd('quake', u, { rate: 1.3, v: .6 }); S.show(ring, [u.cx - 6, u.fy], 420, { r: 50, flat: .3, ramp: DARK, under: true }); S.dust(u.cx - 6, u.fy, 8); }); for (const f of k.all(0)) S.show(vortex, [f.cx, f.fy], 460, { r: 15, ramp: DARK }); }
    // 刑台がせり上がる
    if (await k.at(4, 720)) { S.to(S, { dim: .8 }, 260); snd('slab', t, { rate: .8 }); snd('rock', t, { rate: .7, v: .6 }); t.shake = .6; S.dust(t.cx, t.fy, 8); S.to(p, { on: 1 }, 330, ease.both).then(() => { snd('lock', t, { rate: .9 }); S.show(star, [t.cx, t.fy - h + 14], 260, { r: 16, points: 4, ramp: PALE }); }); S.show(hands, [t.cx, t.fy + 4], 760, { n: 6, h: 40, w: t.w * .3 + 8, ramp: H }); }
    if (await k.at(4, 300)) { S.to(S, { dim: .95 }, 200); snd('hush', t, { rate: .6 }); t.shake = 0; u.pose = 'cast'; S.to(u, { wa: 0 }, 160); if (c.act.score) S.show(clock, [t.cx, t.fy - h - 4], 420, { r: 11, spin: 1.5, ramp: DARK }); }
    if (await k.at(4, 72)) { u.pose = 'strike'; S.to(u, { wa: -112 }, 70); snd('fall', t, { rate: 1.9, v: 1.2 }); S.to(p, { d: 1 }, 70, ease.in3); } if (await k.at(4)) S.to(S, { dim: .25 }, 420); if (await k.at(4, -260)) S.to(p, { on: 0 }, 340, ease.in);
    await k.done();
  },
  /** 血宴の葬送歌: 鐘が三度鳴るごとに、血の帯が前衛へ流れる。最後の余韻に重ねて、葬送の刃が次々に通り過ぎる */
  async bloodrequiem(c) {
    const k = open(c), { S, u } = k, l = visible(S), [mx, my] = center(l), B = { x: mx + 34, y: S.top + 14, a: 0, swing: 0 };
    for (const n of [0, 1, 2]) { k.set(n, { gap: 30 }); k.on(n, (v, a) => { const X = B.x, Y = B.y + 24; S.show(ring, [X, Y], 620, { r: 120 + n * 34, w: 5 + n, ramp: n === 2 ? BLOOD : DARK }); S.show(ring, [X, Y], 520, { r: 70 + n * 24, w: 3, ramp: SOUL, delay: 90 }); if (n === 2) { snd('toll', v, { rate: .42, v: 1 }); S.light('#c02040', .24, 300); } for (const f of a) { S.show(rift, [f.cx, f.my - 22], 300, { w: 3, ramp: BLOOD }); S.show(vortex, [f.cx, f.my], 380, { r: 16 + n * 3, ramp: DARK }); S.burst(f.cx, f.my, 8, { v: [40, 140], gy: 240, size: [2, 3.5], ms: [320, 620], ramp: BLOOD }); } }); }
    // 癒やしは、敵から前衛へ流れる血の帯が運ぶ
    const front = S.front(); for (const n of [0, 1, 2]) k.on(n, (v, a) => { for (const [i, m] of front.entries()) { const f = a[i % Math.max(1, a.length)]; if (f && f.side === 'f') S.show(ribbon, [f.cx, f.my], 460, { x1: m.cx, y1: m.my, amp: 12 + n * 3, w: 3.5, ramp: BLOOD, phase: i * 1.7 + n, delay: 40 + i * 22 }); } });
    for (const n of [3, 4, 5, 6]) k.on(n, (v, a) => { for (const f of a) { swathe(S, f, { r: 32 + n, w: 13, up: n % 2 === 0, ramp: n % 2 ? BLOOD : DARK, ms: 280 }); S.burst(f.cx, f.my, 7, { a: n % 2 ? 160 : 20, fan: 60, v: [80, 210], kind: 'streak', len: 8, ramp: BLOOD }); } if (n === k.last) { thud(v, 1); for (const f of a) reapSoul(S, [f.cx, f.my], [B.x, B.y + 20], { n: 1, ms: 520, up: 6 }); } });
    S.show((g, x, y) => bell(g, B.x, B.y, 0, { r: 17, swing: B.swing, a: B.a }), [0, 0], 400 + 2140); S.to(S, { dim: .72 }, 320); S.to(B, { a: 1 }, 260); u.pose = 'summon'; u.wa = 0; S.to(u, { ax: -6 }, 160); snd('chant', u, { rate: .7 }); aura(S, u, 340, DARK, 9);
    // 鐘は、打つ前に大きく振れる
    const ringing = async (n, ms) => { if (!await k.at(n, ms)) return; const d = n % 2 ? -1 : 1; S.to(B, { swing: -.36 * d }, ms - 70, ease.both); if (await k.at(n, 66)) { S.to(B, { swing: .5 * d }, 66, ease.in).then(() => S.to(B, { swing: .12 * d }, 300, ease.out)); u.pose = 'cast'; S.to(u, { wa: n % 2 ? -14 : 14 }, 60); } if (await k.at(n)) snd('toll', { cx: B.x }, { rate: [.78, .7, .58][n], v: 1.2 }); if (n < 2) u.pose = 'summon'; };
    for (const [n, ms] of [[0, 230], [1, 300], [2, 250]]) await ringing(n, ms);
    if (await k.at(3, 250)) { S.to(S, { dim: .88 }, 160); S.to(B, { a: .35, swing: 0 }, 260); wind(S, u, 160); snd('hush', u, { rate: .9 }); }
    for (const n of [3, 4, 5, 6]) { if (!await k.at(n, 82)) break; if (n === 3) mow(S, u, 80, { rate: 1.1 }); snd('reave', k.t(n), { rate: 1.15 + (n - 3) * .1, v: .6 }); const up = n % 2 === 0; for (const f of k.all(n)) S.show((g, x, y, q, o, s) => { const a = up ? mix(60, -210, ease.both(q)) : mix(-60, -300, ease.both(q)); scythe(g, x + 26, y + 4, q, { len: 40, a, side: up ? 1 : -1, ramp: n % 2 ? BLOOD : DARK }, s); }, [f.cx, f.my], 210, { delay: 0 }); }
    S.to(B, { a: 0 }, 420); await k.done();
  },
  /** 命刈る紅刃: 血を通わせた大鎌の、重い二振り。そこから姿が消えるほど加速し、長い静寂を挟んで、一刀で命を刈る */
  async lifereap(c) {
    const k = open(c), { S, u, main: t } = k, low = k.has(6) || k.has(5), end = low ? 6 : 4;
    for (const n of [0, 1]) k.on(n, (v) => { snd('gash', v, { rate: .8 - n * .06 }); swathe(S, v, { r: 46, w: 21, up: n === 1, ramp: BLOOD, ms: 380 }); S.burst(v.cx, v.my, 14, { a: n ? 20 : 160, fan: 70, v: [80, 250], gy: 280, size: [2, 4], ms: [340, 720], ramp: BLOOD }); S.dust(v.cx, v.fy, 6); });
    for (const n of [2, 3, 4, 5, 6]) k.on(n, (v) => { const a = ANGLES[n], y = v.my + (n % 3 - 1) * 7; slit(S, v.cx, y, a, { len: 104, w: 5, ramp: n % 2 ? DARK : BLOOD, n: 8 }); S.show(crescent, [v.cx + 8, y], 220, { r: 30, w: 11, ramp: DARK, delay: -40 }); });
    k.on(7, (v) => { v.shake = 0; thud(v, 3); snd('gash', v, { rate: .55, v: 1.3 }); snd('reave', v, { rate: .6 }); S.light('#ff2840', .42, 300); still(S, [v, u]); swathe(S, v, { r: 64, w: 30, ramp: BLOOD, ms: 520 }); S.show(sever, [v.cx, v.my], 640, { a: 150, d: 8, ramp: BLOOD }); S.show(cut, [v.cx, v.my], 520, { a: 150, len: 210, w: 9, ramp: ['#ffffff', '#ffd8d8', '#ff5068', '#a01028'] }); impact(S, v.cx, v.fy, { r: 118, len: 62, n: 9, ramp: BLOOD, dust: 14 }); for (let i = 0; i < 34; i++) S.grain({ x: v.cx + rnd(-8, 8), y: v.my + rnd(-10, 10), vx: rnd(-230, 60), vy: rnd(-300, -40), gy: 460, size: rnd(2, 5), end: 1.4, ms: rnd(460, 980), ramp: BLOOD }); reapSoul(S, [v.cx, v.my], [u.cx, u.fy - 16], { n: 4, ms: 620 }); for (let i = 0; i < 2; i++) S.show(ribbon, [v.cx, v.my], 600, { x1: u.cx, y1: u.my, amp: 14, w: 5, ramp: BLOOD, phase: i * 2.2, delay: 200 }); });
    // 血を通わせる
    S.to(S, { dim: .5 }, 260); await offer(S, u, 190); wind(S, u, 90); if (await k.at(0, 120)) { await dash(S, u, t, 62, { gap: 13, pose: 'reap', lean: -.05 }); u.pose = 'reap'; u.wa = 96; } if (await k.at(0, 46)) mow(S, u, 58, { rate: .95 });
    if (await k.at(1, 330)) { await S.wait(30); u.pose = 'harvest'; S.to(u, { wa: -150, lean: .1, sy: .9 }, 170, ease.both); } if (await k.at(1, 64)) { snd('reave', u, { rate: .9 }); u.pose = 'rise'; S.to(u, { wa: 60, lean: -.1, sy: 1 }, 72, ease.in); streaks(S, u, 72, BLOOD, 2); }
    // 加速。姿は残像だけになる
    if (await k.at(2, 170)) { u.pose = 'reap'; S.to(u, { sy: .86, wa: 100, lean: -.2 }, 110); S.to(S, { dim: .72 }, 120); snd('gather', u, { rate: 1.5, v: .7 }); }
    let d = 1; for (let n = 2; n <= end; n++) { if (!await k.at(n, 40)) break; const x0 = u.cx, y0 = u.fy, x1 = t.cx + (d > 0 ? -1 : 1) * (t.w * .3 + 26), f0 = d; u.sy = 1; u.trail = true; snd('dash', u, { rate: 1.4 + n * .06, v: .6 }); clone(S, u, (q) => [mix(x0, x1, q * .7), y0], 150, { pose: 'harvest', a: -120, tone: '#a02038', alpha: .6, flip: f0 }); u.pose = 'strike'; u.wa = -110; u.flip = f0; go(S, u, x1, t.fy + 2 + (n % 2) * 5, 40, ease.line).then(() => { u.flip = -f0; }); d = -d; }
    // 長い静寂。大鎌だけが、ゆっくりと引かれる
    if (await k.at(7, 560)) { u.trail = false; u.flip = 1; snd('evade', u, { rate: .8 }); await go(S, u, t.cx + t.w * .36 + 26, t.fy + 2, 110, ease.out); S.to(S, { dim: .94 }, 260); snd('hush', u, { rate: .55 }); S.dust(u.cx, u.fy, 4); u.pose = 'reap'; u.wa = 30; S.to(u, { wa: 118, lean: -.24, sy: .88, ax: u.ax + 7 }, 370, ease.both); t.shake = .4; gather(S, () => S.hand(u, 18), 340, BLOOD, 34, .8); }
    if (await k.at(7, 150)) { const P = S.hand(u, 19); snd('gleam', u, { rate: .7 }); S.show(star, P, 240, { r: 26, points: 4, ramp: ['#ffffff', '#ffe0e0', '#ff7080', '#b01c30'] }); } if (await k.at(7, 58)) mow(S, u, 60, { to: -150, rate: .8 }); if (await k.at(7)) S.to(S, { dim: .2 }, 520); await k.done();
  },
};
export const FUSE_EDGE = { ...DUAL, ...REAP };
