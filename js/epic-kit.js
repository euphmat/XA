// 大技の動きに共通する部品。連続した絵の配置、岩の破片、光の集束など。書き方の規則は skill-moves.js と同じ
import { RAMP, ease, clamp, glow, line } from './effects.js';
import { art } from './arts-epic.js';
import { tones } from './paint.js';
import { drawChar, drawFoe } from './gfx.js';
import { snd, rnd } from './motion.js';

/** 刃や槌の軌跡に使用する色の段階 */
export const trailOf = (ramp, fade = .32) => tones(ramp, { steps: 6, fade });
/** 状態 p に従って、連続した絵を舞台に置き続ける。p は { set, name(), x, y, a（不透明度）, alpha 以外の art の指定 }。cast を渡すと、絵の直後に重ねて描く */
export function place(S, p, { under = false, over } = {}) { S.show((g) => { if (p.a > 0) { const n = p.name(); p.now = n; art(g, p.set, n, p.x, p.y, { ...p, a: p.tilt || 0, alpha: p.a }); } over?.(g, p); }, [0, 0], 9e4, { id: 'epic', under }); return p; }
/** 置き続けた絵を、すべて片付ける */
export const clear = (S) => { S.fx = S.fx.filter((e) => e.o.id !== 'epic'); };
/** 岩の破片を撒き散らす。絵の揃った岩を、回転しながら飛ばす。floor を渡すと、その高さで跳ねて止まる */
export function chunks(S, x, y, n, { v = [80, 200], side = 90, z = [.18, .42], ms = [520, 900], gy = 460, spread = 40, kinds = 'abc', under } = {}) {
  for (let i = 0; i < n; i++) { const X = x + rnd(-spread, spread), vx = rnd(-side, side), vy = -rnd(...v), q = rnd(...z), T = rnd(...ms), k0 = Math.floor(rnd(0, 8)), kind = kinds[i % kinds.length], w = rnd(45, 90), Y = y + rnd(-3, 6); S.show((g, _x, _y, k, o, s) => { const t = s / 1000; let h = vy * t + gy * t * t / 2; if (h > 0) h = -Math.abs(Math.sin((t - 2 * -vy / gy) * 9)) * 5 * (1 - k); art(g, 'rocks', `${kind}${(k0 + Math.floor(s / w)) % 8}`, X + vx * t, Y + h - 8 * q, { z: q, alpha: Math.min(1, (1 - k) * 4) }); }, [0, 0], T, { under }); }
}
/** 一点へ集まる光の粒。at は、毎コマの行き先を返す関数 */
export function converge(S, at, ms, { ramp = RAMP.gold, r = [30, 90], n = 2, size = [1.5, 3], flat = 1 } = {}) { S.during(ms, () => { const [X, Y] = at(); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), d = rnd(...r), x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d * flat; S.grain({ x, y, vx: (X - x) * 3, vy: (Y - y) * 3, size: rnd(...size), end: .5, ms: 320, ramp, kind: i ? 'dot' : 'streak', len: 7 }); } }); }
/** 敵と使い手の影絵。命中の一瞬に使用する */
export const shades = (S, u) => (g, foe = '#ffffff', hero = '#ffffff') => { for (const t of S.F) if (!t.hide && !t.gone && t.hp > 0) drawFoe(g, t.src.id, t.cx - t.size / 2, t.fy - t.alt, { tone: foe, t: 0 }); if (hero) drawChar(g, u.src, u.pose || 'strike', u.cx, u.fy - u.alt, { tone: hero, bare: true }); };
/** 画面の中央から外へ走る、集中線 */
export function focuslines(g, x, y, t, { n = 40, r0 = 60, r1 = 260, color = '#ffffff', w = 3, squash = .8 } = {}) { const A = g.globalAlpha; for (let i = 0; i < n; i++) { const b = i / n * 6.283 + (i * 7 % 5) * .03, q = r0 * (.8 + (i * 13 % 7) * .09), c = Math.cos(b), s = Math.sin(b) * squash; g.globalAlpha = A * (1 - t); g.fillStyle = color; g.beginPath(); g.moveTo(x + c * q, y + s * q); g.lineTo(x + c * r1 - s * w, y + s * r1 + c * w); g.lineTo(x + c * r1 + s * w, y + s * r1 - c * w); g.fill(); } g.globalAlpha = A; }
/** 光の粒になって消える。p の不透明度を下げながら、box（幅、高さ）の範囲から粒を立ち上らせる */
export function dissolve(S, p, ms, { w = 60, h = 80, ramp = RAMP.gold, up = [30, 90] } = {}) { S.during(ms, () => { for (let i = 0; i < 3; i++) S.grain({ x: p.x + rnd(-w, w), y: p.y - rnd(0, h), vx: rnd(-12, 12), vy: -rnd(...up), size: rnd(1.5, 3.5), end: .5, ms: rnd(420, 800), ramp }); }); return S.to(p, { a: 0 }, ms); }
/** 重い一撃の共通の衝撃。音は呼び出し側で鳴らす */
export function thump(S, x, y, k = 1) { S.dust(x, y, Math.round(16 * k), { v: [40, 130 * k] }); S.shake(3 + 5 * k); }
