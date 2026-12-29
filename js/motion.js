// 戦闘の動きの部品。移動、武器の振り、術の構え、投てきなど、複数の行動で共通に使用する
import { RAMP, ease, circle, pillar, drawPic } from './effects.js';
import { ELEMENT } from './elements.js';
import { se } from './sound.js';

/** 戦闘の音を鳴らすか。スキルの画面の小さな実演では、false にする */
export const voice = { on: true };
/** 効果音を鳴らす。u の画面上の位置を、左右の聞こえ方に反映する */
export const snd = (name, u, o) => { if (voice.on) se(name, { x: u?.cx, ...o }); };
const TONE = { heal: 1, holy: .9, poison: .75, pink: 1.1, ...Object.fromEntries(Object.entries(ELEMENT).filter(([, e]) => e.tone).map(([k, e]) => [k, e.tone])) }; // 詠唱の音の高さ
export const rnd = (a, b) => a + (b - a) * Math.random();
export const pic = (g, x, y, t, o) => drawPic(g, o.name, x, y, (o.spin || 0) * t, o.pop ? ease.back(Math.min(1, t * 5)) : 1);

/* ---- 移動 ---- */
/** 攻撃が届く位置。味方は敵の右側、敵は味方の左側に立つ */
export const reach = (u, t, gap = 0) => (u.side !== 'f' ? [t.cx + t.w * .3 + (u.side === 'a' ? 11 : 4 + u.w * .4) + gap, t.fy + 1] : [t.cx - 6 - u.w * .4 - gap, t.fy + 1]);
export const go = (S, u, x, y, ms, e = ease.both, more = {}) => S.to(u, { ax: x - (u.x + u.dx + u.w / 2), ay: y - u.y, ...more }, ms, e);
export async function jump(S, u, x, y, ms, h, e = ease.line) { S.to(u, { alt: h }, ms * .5, ease.out).then(() => S.to(u, { alt: 0 }, ms * .5, ease.in)); await go(S, u, x, y, ms, e); }
/** 味方が、対象の目前まで駆け寄る */
export async function rush(S, u, t, { ms = 230, gap = 0, trail = true } = {}) {
  const [x, y] = reach(u, t, gap), far = Math.hypot(x - u.cx, y - u.fy); u.pose = 'run'; u.trail = trail; u.lean = .16; snd('dash', u); S.dust(u.cx + 4, u.fy, 5); S.during(ms * .8, () => { if (Math.random() < .3) S.dust(u.cx + 5, u.fy, 1); });
  await go(S, u, x, y, Math.max(90, Math.min(ms, far * 2.2)), ease.both); u.trail = false; u.lean = 0;
}
export function home(S, u) {
  if (u.side === 'a' ? u.hp <= 0 : u.hide || u.hp <= 0) return; const far = Math.hypot(u.ax, u.ay); u.trail = false; u.wa = u.wa2 = undefined; u.flip = u.side === 's' ? -1 : 1; u.turn = 0; u.wince = (u.wince || 0) + 1; u.bare = false; S.to(u, { sx: 1, sy: 1, lean: 0, dx: 0 }, 120);
  if (far < 2) { u.pose = null; S.to(u, { ax: 0, ay: 0, alt: 0 }, 60); return; }
  const ms = Math.min(300, 130 + far * .9); u.pose = u.side === 'a' && far > 20 ? 'ready' : null; S.to(u, { alt: Math.min(16, far * .12) }, ms * .5).then(() => S.to(u, { alt: 0 }, ms * .5, ease.in)); S.to(u, { ax: 0, ay: 0 }, ms, ease.both).then(() => { if (u.pose === 'ready') u.pose = null; }); S.keep(ms - 60);
}
/** 振りかぶりから振り下ろしまで。振り下ろしの途中で戻るため、続けて命中を表示する */
export async function swing(S, u, { back = 80, down = 62, rise = false } = {}) {
  u.pose = 'ready'; u.wa = rise ? -150 : 55; S.to(u, { wa: rise ? -165 : 78, lean: -.1, sx: 1.04, sy: .95 }, back); await S.wait(back); snd('swing', u, { rate: { guard: .8, mage: 1.1 }[u.src.job] });
  S.to(u, { wa: rise ? 40 : -118, lean: .17, sx: 1, sy: 1 }, down * 1.7, ease.out); if (!rise) { u.pose = 'win'; await S.wait(down * .35); } u.pose = 'strike'; await S.wait(down * .65);
}
/** その場で体を回転させる。戻り値の関数で終了し、side の向きに戻す */
export function twirl(S, u, ms, { side = u.side === 's' ? -1 : 1, rate = 22 } = {}) { const t0 = S.R; let on = true; const stop = () => { if (on) u.flip = side; on = false; }; S.during(ms, () => { if (on) u.flip = Math.cos((S.R - t0) / rate) > 0 ? side : -side; }); return stop; }
export const aim = (u, t) => [t.cx + (u.side !== 'f' ? 5 : -5), t.my];

/* ---- 術と投てき ---- */
/** 術の構え。陣を広げ、手元に力を集める */
export async function chant(c, ramp, ms, dim = .38) {
  const { S, u } = c; snd('chant', u, { rate: TONE[Object.keys(TONE).find((k) => RAMP[k] === ramp)] }); S.to(u, { ax: -10 }, 130); u.pose = 'cast'; u.wa = u.src.job === 'mage' ? 0 : undefined; S.to(S, { dim }, 200); S.show(circle, u, ms + 260, { ramp, foot: true, under: true });
  S.during(ms, () => { if (Math.random() < .75) { const [x, y] = S.hand(u, u.wa === 0 ? 13 : 0), a = rnd(0, 6.28), d = rnd(16, 26); S.grain({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * d * 3.4, vy: -Math.sin(a) * d * 3.4, ms: 270, size: 2, ramp }); } if (Math.random() < .4) S.grain({ x: u.cx + rnd(-13, 13), y: u.fy + rnd(-3, 3), vy: rnd(-55, -25), ms: rnd(260, 460), size: 1.5, ramp }); }); await S.wait(ms);
}
/** 術を放つ姿勢 */
export function release(S, u) { u.pose = 'strike'; u.wa = u.src.job === 'mage' ? -80 : undefined; u.lean = .12; S.to(u, { lean: 0 }, 260); }
export const lift = (S) => S.to(S, { dim: 0 }, 260);
/** 物を投げる。山なりに飛び、到着時に戻る */
export async function toss(S, from, to, ms, h, draw) { const p = { u: 0 }, at = () => [from[0] + (to[0] - from[0]) * p.u, from[1] + (to[1] - from[1]) * p.u - Math.sin(p.u * Math.PI) * h]; S.show((g, x, y, t, o, s) => { const [X, Y] = at(); draw(g, X, Y, t, s); }, from, ms); await S.to(p, { u: 1 }, ms, ease.line); }
export const soothe = (S, u, big) => { S.show(pillar, u, 620, { foot: true, w: big ? 15 : 11 }); S.show(circle, u, 640, { foot: true, under: true, ramp: RAMP.heal, r: 13 }); S.during(430, () => { if (Math.random() < .55) S.grain({ kind: Math.random() < .45 ? 'plus' : 'leaf', x: u.cx + rnd(-10, 10), y: u.fy - rnd(0, 8), vx: rnd(-7, 7), vy: rnd(-52, -24), size: rnd(2.5, 4.5), end: 1, ms: rnd(420, 720), ramp: RAMP.heal, wave: 8 }); }); };
