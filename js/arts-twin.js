// 双剣士の技の絵。剣の群れ、大輪の花、風の壁、三日月、血の糸
import { RAMP, TAU, ease, clamp, mix, disc, glow } from './effects.js';
import { dotted } from './paint.js';

const poly = (g, P, color) => { g.fillStyle = color; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const faded = (g, a, draw) => { if (a <= .01) return; const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, a); draw(); g.globalAlpha = o; };
const noise = (i, j = 0) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 風と夜の配色。明るい順に5段階 */
export const GALE = ['#ffffff', '#e2ffd6', '#8ee494', '#3ea466', '#12483c'], NIGHT = ['#ffffff', '#e2c0ff', '#9a56e0', '#4a1c84', '#160626'], PETAL = ['#ffffff', '#ffe4ee', '#ffa8c8', '#d85a8c', '#6c1c48'], GORE = ['#ffe8dc', '#ff6450', '#cc1c28', '#7c0c24', '#26040e'];

/** 光の短剣。a は切っ先の向き（ラジアン） */
export function dagger(g, x, y, a, l, w, ramp = PETAL, al = 1) {
  const C = Math.cos(a), D = Math.sin(a), at = (p, q) => [x + C * p * l - D * q * w, y + D * p * l + C * q * w], o = g.globalAlpha; if (l < 1) return;
  g.globalAlpha = o * al * .55; poly(g, [at(.72, 0), at(.05, -1.7), at(-.62, -.7), at(-.62, .7), at(.05, 1.7)], ramp[3]); g.globalAlpha = o * al; poly(g, [at(.62, 0), at(.04, -1), at(-.42, -.4), at(-.42, .4), at(.04, 1)], ramp[2]); poly(g, [at(.6, 0), at(.05, -.55), at(-.36, -.12), at(-.36, .3)], ramp[0]); g.globalAlpha = o;
}
/**
 * 剣の群れ。魚の群れのように、道に沿って流れる。at(q) は道の座標、head は先頭の位置（1 + body で全体が通過）
 */
export function shoal(g, at, head, { n = 52, body = .42, spread = 11, len = 11, w = 1.5, ramp = PETAL, alpha = 1, seed = 0 } = {}, s = 0) {
  const L = at(clamp(head)); if (head > 0 && head < 1.05) { glow(g, L[0], L[1], 17, ramp[2], .6 * alpha); glow(g, L[0], L[1], 7, ramp[0], .7 * alpha); }
  for (let i = n - 1; i >= 0; i--) { const v = noise(i, seed + 1), q = head - body * (i / n) ** 1.15; if (q <= 0 || q >= 1) continue; const p = at(q), e = at(Math.min(1, q + .012)), d = at(Math.max(0, q - .012)), a = Math.atan2(e[1] - d[1], e[0] - d[0]), z = spread * (.25 + .75 * Math.min(1, i / n * 2.4)) * (1 - i / n * .35), o = Math.sin(s / 75 + i * 2.4 + v * 6) * z * (.35 + v * .65), f = Math.min(1, q * 9, (1 - q) * 9) * (1 - i / n * .5) * alpha, deep = Math.cos(s / 75 + i * 2.4 + v * 6); dagger(g, p[0] - Math.sin(a) * o, p[1] + Math.cos(a) * o, a + Math.sin(s / 60 + i) * .12, len * (.7 + v * .5) * (.8 + deep * .2), w * (.8 + v * .4), ramp, f * (deep < -.3 ? .55 : 1)); }
}
/** 大輪の花。花弁が外側から順に開く。open は開いた割合、flat は奥行き */
export function peony(g, x, y, k, { r = 34, open = 1, ramp = PETAL, flat = 1, alpha = 1, turn = 0, rows = 5, heart = '#fff2a8' } = {}, s = 0) {
  const R = r * Math.min(1.12, k); if (R < 2 || alpha <= .01) return; glow(g, x, y, R * 1.7, ramp[2], .5 * alpha); const B = R * 1.2 + 3, F = B * Math.max(flat, .3) + 3;
  faded(g, alpha, () => dotted(g, x, y, [B, F, B, F], (c) => { c.scale(1, flat); c.lineJoin = 'round'; for (let j = 0; j < rows; j++) { const v = j / Math.max(1, rows - 1), n = [9, 8, 7, 6, 5, 5][j] || 5, u = clamp(open * (1 + rows * .22) - j * .22), q = mix(1, .3, v) * (.45 + .55 * u), W = mix(.36, .24, v) * R * (.5 + .5 * u), top = Math.max(0, 1 - Math.floor(v * 1.6)); for (let i = 0; i < n; i++) { const a = (i + (j % 2) * .5) / n * TAU + turn + j * .21 + Math.sin(s / 300 + i * 2 + j) * .03, L = R * q * (1 + .07 * Math.sin(i * 5.1 + j * 2)), sh = .5 + .5 * Math.sin(a - .7); c.save(); c.rotate(a);
    const path = (m, l) => { c.beginPath(); c.moveTo(L * .04, 0); c.bezierCurveTo(L * .22, -W * 1.05 * m, L * .72 * l, -W * 1.3 * m, L * .95 * l, -W * .5 * m); c.quadraticCurveTo(L * 1.03 * l, -W * .18 * m, L * .92 * l, 0); c.quadraticCurveTo(L * 1.03 * l, W * .22 * m, L * .93 * l, W * .55 * m); c.bezierCurveTo(L * .7 * l, W * 1.3 * m, L * .22, W * 1.05 * m, L * .04, 0); };
    const f = c.createLinearGradient(0, 0, L, 0); f.addColorStop(0, ramp[4]); f.addColorStop(.38, ramp[3]); f.addColorStop(.74, ramp[sh > .55 ? 1 : 2]); f.addColorStop(1, ramp[top]); path(1, 1); c.fillStyle = f; c.fill(); c.strokeStyle = ramp[4]; c.lineWidth = .8; c.stroke(); path(.5, .9); c.globalAlpha = .28; c.fillStyle = ramp[0]; c.fill(); c.globalAlpha = 1; c.restore(); } }
    if (heart) { const h = R * .09 * clamp(open * 2 - 1); if (h > .4) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + s / 900; c.fillStyle = heart; c.beginPath(); c.arc(Math.cos(a) * h * 1.7, Math.sin(a) * h * 1.7, Math.max(.6, h * .38), 0, TAU); c.fill(); } c.beginPath(); c.arc(0, 0, h * .9, 0, TAU); c.fill(); } } }));
}
/** 円形の風の壁。side に 'back' を渡すと奥の半分、'front' を渡すと手前の半分を描く */
export function galewall(g, x, y, k, { r = 80, h = 60, flat = .34, ramp = GALE, spin = 1, side = 'front', alpha = 1, n = 11, seed = 0 } = {}, s = 0) {
  if (k <= .02) return; const o = g.globalAlpha, H = h * Math.min(1.1, k), back = side === 'back'; g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const q = i / (n - 1), Y = y - H * q, R = r * (1 + .1 * q + .03 * Math.sin(s / 90 + i * 1.7)) * Math.min(1, .5 + k * .5), f = (1 - q * .72) * alpha * Math.min(1, k * 1.4); for (let j = 0; j < 4; j++) { const len = .7 + noise(i * 4 + j, seed) * .9, a0 = spin * (s / (150 + noise(i, seed + 2) * 90) + j * TAU / 4 + i * .83); for (let m = 0; m < 10; m++) { const u = m / 10, a = a0 + spin * u * len, D = Math.sin(a); if (D < 0 !== back) continue; const b = a + spin * len / 10 * 1.2; g.globalAlpha = o * f * (back ? .5 : .85) * (.15 + u * .85); g.strokeStyle = ramp[back ? (u > .7 ? 2 : 3) : u > .85 ? 0 : u > .5 ? 1 : 2]; g.lineWidth = Math.max(.5, (1.1 + 2.5 * (1 - q)) * (.3 + u * .7)); g.beginPath(); g.moveTo(x + Math.cos(a) * R, Y + D * R * flat); g.lineTo(x + Math.cos(b) * R, Y + Math.sin(b) * R * flat); g.stroke(); } } }
  g.globalAlpha = o;
}
/** 三日月の刃。a は弓なりの背が向く角度（ラジアン）。fat は太さ */
export function sickle(g, x, y, a, r, { ramp = GORE, fat = .42, alpha = 1, lit = 1 } = {}) {
  if (r < 1.5 || alpha <= .01) return; const o = g.globalAlpha; g.globalAlpha = o * alpha; if (lit) { glow(g, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * 1.5, ramp[2], .55 * lit); } g.save(); g.translate(x, y); g.rotate(a);
  const moon = (R, f, c) => { const h = 1.95, X = Math.cos(h) * R, Y = Math.sin(h) * R; g.fillStyle = c; g.beginPath(); g.arc(0, 0, R, -h, h); g.quadraticCurveTo(X + R * (1.9 - f * 2.1) * 1.5, 0, X, -Y); g.closePath(); g.fill(); };
  moon(r * 1.07, fat * 1.12, ramp[4] || ramp[3]); moon(r, fat, ramp[2]); g.save(); g.translate(r * .035, 0); moon(r * .955, fat * .72, ramp[1]); g.restore(); g.strokeStyle = ramp[0]; g.lineWidth = Math.max(.6, r * .045); g.beginPath(); g.arc(0, 0, r * .95, -1.5, 1.5); g.stroke(); g.restore(); g.globalAlpha = o;
}
/** 血の糸。(x, y) の傷口から (x1, y1) の刃まで、しずくが流れる。pull は張りの強さ */
export function thread(g, x, y, x1, y1, k, { ramp = GORE, w = 1.6, n = 5, pull = 0, alpha = 1, seed = 0 } = {}, s = 0) {
  if (k <= .01 || alpha <= .01) return; const L = Math.hypot(x1 - x, y1 - y) || 1, ux = -(y1 - y) / L, uy = (x1 - x) / L, o = g.globalAlpha, at = (q, i) => { const b = Math.sin(q * Math.PI) * (1 - pull), v = Math.sin(q * 7 + s / 90 + i * 2.1 + seed) * 5 * b + (i - (n - 1) / 2) * 3.4 * Math.sin(q * Math.PI) * (1 - pull * .7); return [mix(x, x1, q) + ux * v, mix(y, y1, q) + uy * v + 10 * b]; }; g.globalAlpha = o * alpha; g.lineCap = 'round';
  for (const [z, c] of [[2.4, 4], [1.4, 3], [.7, 2]]) for (let i = 0; i < n; i++) { g.strokeStyle = ramp[c]; g.lineWidth = w * z * (i % 2 ? .7 : 1); g.beginPath(); const m = 16, e = Math.min(1, k * (1.3 - i * .05)); for (let j = 0; j <= m; j++) { const p = at(j / m * e, i); j ? g.lineTo(...p) : g.moveTo(...p); } g.stroke(); }
  for (let i = 0; i < n * 2; i++) { const q = (s / 260 + noise(i, seed)) % 1; if (q > k) continue; const p = at(q, i % n), z = w * (.9 + noise(i, 4) * .9); disc(g, p[0], p[1], z + .6, ramp[3]); disc(g, p[0], p[1], z, ramp[1]); } g.globalAlpha = o;
}
/** 輪に並ぶ剣。中心に対して接線の向きを保ち、回転する */
export function bladering(g, x, y, k, { r = 40, n = 12, flat = .4, len = 16, w = 2.4, ramp = PETAL, spin = 1, inward = 0, alpha = 1, half = null } = {}, s = 0) {
  if (k <= .02) return; const L = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + spin * s / 150; L.push([a, Math.sin(a)]); } L.sort((p, q) => p[1] - q[1]); for (const [a, d] of L) { if (half !== null && (d < 0) !== (half === 'back')) continue; const X = x + Math.cos(a) * r * k, Y = y + d * r * k * flat, T = Math.atan2(Math.cos(a) * flat * spin, -d * spin), I = Math.atan2(-d * flat, -Math.cos(a)); let v = I - T; v = Math.atan2(Math.sin(v), Math.cos(v)); dagger(g, X, Y, T + v * inward, len * (.82 + d * .18), w, ramp, alpha * (d < 0 ? .7 : 1)); }
}
/** 斬撃で編んだ籠。n 本の弧が、中心を囲んで次々に現れる */
export function lattice(g, x, y, t, { r = 46, n = 10, ramp = PETAL, w = 2.6, seed = 0 }, s = 0) {
  const o = g.globalAlpha; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const q = clamp(t * 1.7 - i / n * .7); if (q <= 0 || q >= 1) continue; const tilt = noise(i, seed) * Math.PI, f = .16 + noise(i, seed + 3) * .5, a0 = noise(i, seed + 5) * TAU, h = ease.out(clamp(q * 2.4)), e = ease.in(clamp(q * 1.6 - .6)), C = Math.cos(tilt), D = Math.sin(tilt), at = (p) => { const a = a0 + p * 4.4, X = Math.cos(a) * r, Y = Math.sin(a) * r * f; return [x + X * C - Y * D, y + X * D + Y * C]; }; for (const [z, c] of [[2, 3], [1.1, 2], [.5, 0]]) { g.strokeStyle = ramp[c]; for (let m = 0; m < 16; m++) { const p = m / 16; if (p > h || p < e) continue; g.globalAlpha = o * (z > 1.5 ? .5 : 1); g.lineWidth = Math.max(.4, w * z * Math.sin(Math.PI * (p * .9 + .05)) * (1 - e * .6)); g.beginPath(); g.moveTo(...at(p)); g.lineTo(...at(p + 1 / 15)); g.stroke(); } } } g.globalAlpha = o;
}
/** 大きな「∞」。h まで描き、split で上下に割れる */
export function eternal(g, x, y, h, { r = 58, v = 22, w = 5, ramp = PETAL, split = 0, alpha = 1 } = {}, s = 0) {
  if (h <= 0 || alpha <= .01) return; const o = g.globalAlpha, at = (p) => { const a = p * TAU, X = Math.cos(a) * r, Y = Math.sin(a * 2) * v; return [x + X + split * 7, y + Y + (X * .16 + Y > 0 ? 1 : -1) * split * 15]; }; g.globalAlpha = o * alpha; g.lineCap = 'round';
  for (const [z, c] of [[2.6, 4], [1.8, 3], [1.1, 2], [.45, 0]]) { g.strokeStyle = ramp[c]; for (let i = 0; i < 72; i++) { const p = i / 72; if (p > h) break; const [a, b] = at(p), [d, e] = at(p + 1 / 72); if (split && Math.hypot(d - a, e - b) > 12) continue; g.lineWidth = Math.max(.5, w * z * (.65 + .35 * Math.sin(p * TAU * 2 - s / 50))); g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } } g.globalAlpha = o; if (h < 1) glow(g, ...at(h), 14, ramp[0], .9);
}
