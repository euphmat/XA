// サモナーと召喚獣の絵。床に開く召喚の門、半透明の獣、獣の紋章、霊の顎、光の鎖、岩、蝙蝠、羽の付いた槍、日蝕の光。k は現れた割合（0〜1）、s は経過時間
import { RAMP, TAU, RAD, ease, clamp, mix, disc, glow, line as stroke } from './effects.js';
import { paint, tones, dotted, fbm, lit } from './paint.js';
import { beastOf, lowOf, drawFoe } from './gfx.js';

const snap = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const poly = (c, P, fill, edge, w = .75) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); } };
const faded = (g, a, draw) => { if (a <= .01) return; const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, a); draw(); g.globalAlpha = o; };
const INK = '#17121f';
export const GOLD = ['#fffbe0', '#ffdc7c', '#d89a2c', '#7c4a10', '#2c1808'], FROST = ['#ffffff', '#bfe8ff', '#5aa8e8', '#24508c', '#0c1c40'], UMBRA = ['#f0d8ff', '#a868e0', '#5a2498', '#241048', '#0a0418'];

/**
 * 床に開く召喚の門。二重の輪と、属性の印が回り、縁から光の幕が立ち上がる
 * side は 'back' が奥の半分、'front' が手前の半分。召喚獣を挟んで描くと、門の中から出てくるように見える
 * kind は印の形（fire、water、wind、earth、ice、volt、light、dark、gem）、h は光の幕の高さ、well は底の深さ
 */
export function portal(g, x, y, k, { r = 30, flat = .36, ramp = RAMP.light, h = 40, kind = 'light', side = 'back', alpha = 1, well = 1 } = {}, s = 0) {
  const q = ease.out(clamp(k)), R = r * q, f = alpha * clamp(k * 3); if (R < 2 || f < .02) return; const back = side === 'back';
  if (back) { glow(g, x, y, R * 1.5, ramp[2], .3 * f); faded(g, f, () => { const W = R * 1.08, H = W * flat; paint(g, x - W, y - H, W * 2, H * 2, tones(ramp, { steps: 10, fade: .34 }), (u, v) => { const X = (u - W) / R, Y = (v - H) / (R * flat), d = Math.hypot(X, Y); if (d > 1.06) return 0; const a = Math.atan2(Y, X) / TAU, e = (c, w) => clamp(1 - Math.abs(d - c) / w); let z = Math.max(e(.98, .045), e(.7, .035) * .8); if (d > .73 && d < .94) z = Math.max(z, .1, mark(kind, ((a + s / 5200 + 1) * 12) % 1, (d - .73) / .21) * .85); if (d < .68) { const n = fbm(a * 24 + d * 3 - s / 700, d * 4 + s / 500), t = clamp((.68 - d) / .5); z = Math.max(z, well * (.06 + clamp(n - .34) * .9 + t * t * .34)); } return z; }); }); }
  const H = h * q * 1.15, V = R * flat; lit(g, () => faded(g, f * (back ? .7 : .5), () => paint(g, x - R, y - H - V, R * 2, H + V * 2, tones(ramp, { steps: 9, fade: .7, top: .85 }), (u, v) => { const X = (u - R) / R, D = Math.sqrt(Math.max(0, 1 - X * X)), a = Math.acos(clamp(X, -1, 1)) / Math.PI, b = H + V + (back ? -1 : 1) * D * V, t = (b - v) / H; if (t < 0 || t > 1) return 0; const n = fbm(a * 3 + (back ? 9 : 0), s / 420), e = t / (.3 + n * .9); if (e > 1) return 0; return (1 - e) ** 1.4 * (.34 + .5 * fbm(a * 15 + (back ? 3 : 0), t * .8 - s / 600)) * (.6 + .4 * D) + (t < .05 ? .25 : 0); })));
  if (!back) for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI, b = (i + 1) / 26 * Math.PI; stroke(g, x + Math.cos(a) * R * .98, y + Math.sin(a) * R * flat * .98, x + Math.cos(b) * R * .98, y + Math.sin(b) * R * flat * .98, 1, ramp[1]); }
}
/** 輪の中の印。p は印の中の横の位置、q は内側（0）から外側（1）までの位置 */
function mark(kind, p, q) {
  const a = Math.abs(p - .5) * 2, v = q - .5; switch (kind) {
    case 'fire': return a < (1 - q) * .62 ? 1 : 0; case 'water': return Math.abs(v - .26 * Math.sin(p * TAU)) < .13 ? 1 : 0; case 'wind': return Math.abs(v * 1.2 - (p - .5) * .8) < .12 && a < .7 ? 1 : 0; case 'earth': return a < .55 && Math.abs(v) < .3 && (a > .26 || Math.abs(v) > .12) ? 1 : 0;
    case 'ice': return a < .1 || (Math.abs(a * .5 - Math.abs(v)) < .1 && a < .7) ? 1 : 0; case 'volt': return Math.abs((v > 0 ? p - .36 : p - .64) + v * .5) < .1 ? 1 : 0; case 'dark': return a * .9 + Math.abs(v) < .5 && Math.hypot(a - .1, v) > .22 ? 1 : 0; case 'gem': return a + Math.abs(v) * 1.5 < .72 ? 1 : 0; default: return a < .1 || Math.abs(v) < .08 && a < .5 ? 1 : 0;
  }
}
/**
 * 召喚獣の、半透明の姿。(x, y) は足元の中心、id は 'fenrir' などの名称
 * tone を渡すと、その色の影絵になる。aura を渡すと、輪郭の外側に光をまとう。left が true なら左を向く
 */
export function phantom(g, id, x, y, { z = 1, tone, alpha = 1, left = true, pose, turn = 0, aura, w = 1.5 } = {}, t = 0) {
  const n = `spirit.${id}`, size = beastOf(n)?.size; if (!size || alpha < .02) return; faded(g, alpha, () => { g.save(); g.translate(x, y - size * z * .42); g.rotate(turn * RAD); g.scale(left ? -z : z, z); const X = -size / 2, Y = size * .42, d = (o, dx = 0, dy = 0) => drawFoe(g, n, X + dx, Y + dy, { pose, t, ...o }); if (aura) { const a = g.globalAlpha; g.globalAlpha = a * .55; for (const [p, q] of [[-w, 0], [w, 0], [0, -w], [0, w]]) d({ tone: aura }, p / z, q / z); g.globalAlpha = a; } d(tone ? { tone } : {}); g.restore(); });
}
/** 召喚獣の中心の高さ */
export const heartOf = (id, z = 1) => (beastOf(`spirit.${id}`)?.size || 60) * z * .42 - lowOf(`spirit.${id}`) * z;

/** 獣の紋章。狼、鷲、牛の顔を、刃のような線で描く。k が進むと、中央から外側へ描かれる */
const CREST = {
  wolf: [[[0, 46], [7, 34], [4, 20], [0, 26]], [[6, 16], [20, 8], [30, -12], [12, 0], [5, 8]], [[9, -4], [30, -20], [34, -46], [20, -30], [8, -14]], [[0, 12], [5, -4], [4, -30], [0, -40]], [[12, 24], [30, 14], [38, -6], [40, 14], [24, 32], [10, 40]]],
  eagle: [[[0, 40], [8, 22], [6, 10], [0, 4]], [[8, 8], [24, 2], [18, -10], [6, -4]], [[6, -12], [26, -16], [46, -40], [24, -30], [4, -26]], [[10, 14], [34, 4], [54, -22], [50, 2], [30, 20], [12, 26]], [[0, -14], [5, -28], [0, -48]]],
  bull: [[[0, 44], [12, 38], [14, 26], [0, 30]], [[6, 20], [18, 14], [22, -2], [8, 4]], [[0, 20], [5, 0], [10, -14], [0, -20]], [[12, -12], [30, -16], [44, -32], [46, -52], [56, -30], [46, -10], [26, -2], [14, -4]], [[16, 32], [26, 16], [28, 4], [34, 16], [28, 30]]],
};
export function crest(g, x, y, k, { r = 30, ramp = RAMP.fire, kind = 'wolf', alpha = 1, beat = 0 } = {}) {
  const q = clamp(k), z = r / 50 * (1 + beat * .1), B = r * 1.24 + 3; if (q <= 0) return; glow(g, x, y, r * 1.5, ramp[2], .5 * alpha * q); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { c.scale(z, z); CREST[kind].forEach((P, i) => { const p = ease.out(clamp(q * 1.9 - i * .2)); if (p <= 0) return; for (const d of [-1, 1]) { const at = (e) => P.map(([a, b]) => { const [m, n] = [P[0][0], P[0][1]]; return [d * (mix(m, a, p) + e * Math.sign(a)), mix(n, b, p)]; }); poly(c, at(0), ramp[3], INK, 5.5); poly(c, at(0), ramp[2], ramp[3], 2); poly(c, at(0).map(([a, b], j) => [a * .97, b + (j % 2 ? 1.6 : -1)]), ramp[1]); } }); for (const d of [-1, 1]) if (q > .6) { const e = (q - .6) * 2.5; poly(c, [[d * 8, 3], [d * 19, -5 * e], [d * 17, 2], [d * 10, 6]], '#ffffff', INK, 1.4); } }));
}

/** 霊の顎。上下の牙が、close に応じて閉じる。(x, y) は噛み合う位置、a は口の向き（度。0 は右向き） */
export function maw(g, x, y, k, { r = 34, close = 0, ramp = FROST, alpha = 1, a = 0, n = 6 } = {}, s = 0) {
  const q = ease.back(clamp(k)), R = r * q, B = R * 1.9 + 4; if (R < 2) return; glow(g, x, y, R * 1.4, ramp[2], .4 * alpha); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { const flip = Math.abs(a) > 90; c.rotate(a * RAD); if (flip) c.scale(1, -1); const gap = (1 - close) * .62; for (const d of [-1, 1]) { c.save(); c.translate(-R * .9, 0); c.rotate(d * gap); c.translate(R * .9, 0); const at = (p, o) => [mix(-R * 1.05, R * 1.02, p), d * (R * (.1 + .3 * Math.sin(p * 2.7 + .25)) + o)];
    const top = [], low = []; for (let i = 0; i <= 14; i++) { const p = i / 14; top.push(at(p, R * (.1 + .13 * Math.sin(p * 3.14)) + (i % 2 ? 4.4 - p * 2.4 + 1.4 * Math.sin(s / 50 + i) : -.8) * R / 30)); low.unshift(at(p, 0)); } poly(c, top.concat(low), ramp[3], INK, 1.8); poly(c, top.map(([X, Y]) => [X * .97, Y - d * R * .05]).concat(low), ramp[2]); c.strokeStyle = ramp[1]; c.lineWidth = 1.2; c.beginPath(); low.forEach(([X, Y], i) => i ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.stroke();
    for (let i = 0; i < n; i++) { const p = .26 + i / (n - 1) * .7, big = i === n - 2 ? 1.7 : i % 2 ? .8 : 1.1, w = R * .085 * (big > 1.5 ? 1.2 : 1), [X, Y] = at(p, R * .02), l = -d * R * .3 * big; poly(c, [[X - w, Y], [X + w, Y], [X + w * .5, Y + l]], ramp[0], INK, 1.2); poly(c, [[X, Y], [X + w * .8, Y], [X + w * .5, Y + l * .9]], ramp[1]); }
    if (d < 0) { const [X, Y] = at(.42, R * .3); poly(c, [[X - R * .15, Y - R * .08], [X + R * .15, Y + R * .04], [X + R * .02, Y + R * .07]], '#ffffff', INK, 1); } c.restore(); } }));
}
/** 光の鎖。at(q) は道の座標。k の割合まで、輪を交互に描く。snapped が進むと、輪が離れて散る */
export function chain(g, at, k, { ramp = GOLD, size = 2.6, alpha = 1, snapped = 0, len = 100 } = {}, s = 0) {
  const n = Math.max(4, Math.round(len / (size * 1.7))), o = g.globalAlpha; for (let i = 0; i < n * clamp(k); i++) { const q = (i + .5) / n, [x, y] = at(q), [X, Y] = at(Math.min(1, q + .02)), a = Math.atan2(Y - y, X - x), e = snapped * (10 + 26 * snap(i, 3)), px = x + Math.cos(a + 1.57) * e * (i % 2 ? 1 : -1), py = y + Math.sin(a + 1.57) * e * (i % 2 ? 1 : -1) + snapped * snapped * 18; g.globalAlpha = o * alpha * (1 - snapped); g.save(); g.translate(px, py); g.rotate(a + snapped * 5 * (i % 2 ? 1 : -1)); for (const [z, w] of [[INK, 2.2], [ramp[i % 2 ? 2 : 1], 1.2]]) { g.strokeStyle = z; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, size, i % 2 ? size * .28 : size * .72, 0, 0, TAU); g.stroke(); } if (i % 3 === 0) { g.fillStyle = ramp[0]; g.fillRect(-.5, -size * .72 - .5, 1.5, 1); } g.restore(); } g.globalAlpha = o;
}
/** 岩の塊。a は回転（ラジアン）、seed は形 */
export function boulder(g, x, y, r, { a = 0, ramp = RAMP.earth, seed = 1, alpha = 1, squash = 1 } = {}) {
  if (r < 1) return; const B = r * 1.24; faded(g, alpha, () => paint(g, x - B, y - B * squash, B * 2, B * 2 * squash, tones([ramp[0], ramp[1], ramp[2], ramp[3]], { steps: 8, fade: .02 }), (u, v) => { const X = (u - B) / r, Y = (v / squash - B) / r, d = Math.hypot(X, Y); if (d > 1.24) return 0; const t = Math.atan2(Y, X) - a, e = .96 + .06 * Math.sin(t * 3 + seed) + .06 * Math.sin(t * 4 + seed * 2.3) + .04 * Math.sin(t * 7 + seed); if (d > e) return 0; if (d > e - 1.1 / r) return .03; const C = Math.cos(-a), D = Math.sin(-a), P = X * C - Y * D, Q = X * D + Y * C, n = fbm(P * 1.8 + seed * 3, Q * 1.8), m = Math.abs(fbm(P * 1.2 + seed * 7, Q * 1.2 + 4) - .5); return clamp(.5 - (X * .5 + Y * .62) * .55 + (n - .5) * .45 - (m < .035 ? .3 : 0), .08, 1); }));
}
/** 蝙蝠。flap は羽ばたきの位相 */
export function bat(g, x, y, { size = 7, flap = 0, tone = '#2a1040', rim = '#a868e0', eye = '#ff5c9c', turn = 0, alpha = 1 } = {}) {
  const B = size * 1.7, w = Math.sin(flap); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { c.rotate(turn); for (const d of [-1, 1]) { const e = -w * size * .7, P = [[0, -1], [d * size * .5, -size * .3 + e * .6], [d * size * 1.3, e - size * .1], [d * size * 1.02, e * .5 + size * .34], [d * size * .72, e * .3 + size * .12], [d * size * .5, size * .44 + e * .1], [d * size * .24, size * .16], [0, size * .34]]; poly(c, P, tone, rim, .8); } poly(c, [[-1.7, 1.8], [-1.9, -1.4], [-1.3, -3.2], [-.4, -1.8], [.4, -1.8], [1.3, -3.2], [1.9, -1.4], [1.7, 1.8], [0, 3]], tone, rim, .5); c.fillStyle = eye; c.fillRect(-1.2, -1, .9, .9); c.fillRect(.4, -1, .9, .9); }));
}
/** 体を包んだ白い翼。k で開き始め、羽先がほどける */
export function cocoon(g, x, y, k, { h = 46, w = 26, ramp = GOLD, alpha = 1 } = {}) {
  const B = h * .8, o = clamp(k); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { c.lineJoin = 'round'; for (const d of [1, -1]) for (let i = 0; i < 6; i++) { const q = i / 5, tx = d * (w * (-.16 + q * .2) + o * w * (.5 + q * .9)), ty = h * (.5 - q * .3) - o * h * .2 * q, bx = d * w * (.62 + o * .5 - q * .12), by = -h * (.16 + q * .1), W = w * .2; c.beginPath(); c.moveTo(d * w * .04, -h * .44 + q * 2); c.bezierCurveTo(bx * .9, -h * .52, bx + d * W * .6, by + h * .2, tx, ty); c.bezierCurveTo(bx - d * W * 1.5, by + h * .34, bx - d * W * 2, by, d * w * .04, -h * .44 + q * 2); c.fillStyle = ramp[i % 2 ? 1 : 0]; c.fill(); c.strokeStyle = ramp[i ? 2 : 3]; c.lineWidth = .8; c.stroke(); } }));
}
/** 羽の付いた光の槍。(x, y) は穂先、a は向き（度。90 は下） */
export function lance(g, x, y, k, { len = 110, w = 8, a = 90, ramp = GOLD, open = 1, alpha = 1, core = '#ffffff' } = {}, s = 0) {
  const q = clamp(k); if (q <= 0) return; const L = len * ease.out(q), A = a * RAD, B = len * 1.05 + 8, C = Math.cos(A), D = Math.sin(A); for (let i = 0; i < 4; i++) glow(g, x - C * L * i * .28, y - D * L * i * .28, w * 2.4 + 6, ramp[2], .4 * alpha); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { c.rotate(A); const H = Math.min(L, len * .34); poly(c, [[-L, -1], [-H * .7, -1.5], [-H * .7, 1.5], [-L, 1]], ramp[1], INK, 1.6);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const o = open * (1 - i * .18), X = -H * .86 - i * w * .55, l = w * (3.6 - i * .55) * clamp(q * 2 - .7); if (l > 1) { const e = d * l * (.28 + .72 * o); poly(c, [[X, d * 1.2], [X - l * .35, e * .55], [X - l * (1.25 - o * .45), e], [X - l * .62, e * .32], [X - w * .5, d * .8]], ramp[i % 2 ? 1 : 0], INK, .9); } }
    poly(c, [[1.5, 0], [-H * .42, -w - 1], [-H * .82, -w * .36], [-H, 0], [-H * .82, w * .36], [-H * .42, w + 1]], INK); poly(c, [[0, 0], [-H * .42, -w], [-H * .8, -w * .3], [-H * .9, 0]], core); poly(c, [[0, 0], [-H * .42, w], [-H * .8, w * .3], [-H * .9, 0]], ramp[1]); poly(c, [[-H * .16, 0], [-H * .42, -w * .4], [-H * .7, 0], [-H * .42, w * .4]], ramp[2]); disc(c, -H * .94, 0, w * .34, ramp[2]); disc(c, -H * .94, 0, w * .2, '#ffffff'); }));
}
/** 欠けた太陽の縁から伸びる光。a から fan の範囲へ、n 本の帯を伸ばす */
export function corona(g, x, y, k, { r = 28, len = 60, ramp = UMBRA, n = 26, alpha = 1, seed = 0 } = {}, s = 0) {
  const o = g.globalAlpha, m = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const a = i / n * TAU + s / 5200, v = fbm(i * .7 + seed, s / 380), l = len * (.25 + v * 1.1) * k, w = r * .15 * (.5 + v); for (const [z, u, p] of [[ramp[2], .5, 1], [ramp[1], .5, .5]]) { g.globalAlpha = o * alpha * u; g.fillStyle = z; const C = Math.cos(a), D = Math.sin(a), R = r * .96, E = R + l * p; g.beginPath(); g.moveTo(x + C * R - D * w, y + D * R + C * w); g.lineTo(x + C * E, y + D * E); g.lineTo(x + C * R + D * w, y + D * R - C * w); g.fill(); } } g.globalCompositeOperation = m; g.globalAlpha = o;
}
/** 影の刺。地面から a の向きへ突き出す黒い刃 */
export function barb(g, x, y, k, { h = 50, w = 8, lean = 0, ramp = UMBRA, seed = 1, alpha = 1 } = {}) {
  const q = ease.out3(clamp(k * 1.4)), H = h * q; if (H < 2) return; faded(g, alpha, () => dotted(g, x, y, [Math.abs(lean) + w * 2 + 3, H + 4, Math.abs(lean) + w * 2 + 3, 4], (c) => { const e = lean * q, b = (snap(seed, 1) - .5) * w; poly(c, [[-w, 1], [-w * .5 + b * .3, -H * .35], [e * .5 - w * .5 + b, -H * .62], [e, -H], [e * .5 + w * .36 + b, -H * .58], [w * .6 + b * .3, -H * .3], [w, 1]], ramp[4] || '#0a0418', ramp[1], 1.1); poly(c, [[-w * .4, 0], [-w * .1 + b * .3, -H * .35], [e * .94, -H * .93], [e * .5 + b, -H * .5], [w * .1, 0]], ramp[3]); stroke(c, -w * .2, 0, e * .9, -H * .88, .8, ramp[1]); }));
}
