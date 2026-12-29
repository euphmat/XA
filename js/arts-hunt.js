// アーチャー、サモナー、双剣士の動きに使用する絵。引数の規則は effects.js と同じ（t は進み具合 0〜1、s は経過時間）
import { RAMP, RAD, TAU, ease, clamp, mix, quarter, dot, disc, glow, line } from './effects.js';
import { noise } from './gfx.js';

const shown = (t, a = 6, b = .8) => ease.out(clamp(t * a)) * (t > b ? (1 - t) / (1 - b) : 1);
const faded = (g, a, draw) => { const o = g.globalAlpha; g.globalAlpha = o * clamp(a); draw(); g.globalAlpha = o; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };

/* ---- 弓矢 ---- */
/** 矢。(x, y) は矢じりの先、a は進む向き（度。180 は左）。ramp を渡すと、矢じりと軌跡が光る */
export function arrow(g, x, y, t, { a = 180, len = 17, ramp, tail = 30, w = 2.5, fletch = '#e8dcc0' }) {
  const C = Math.cos(a * RAD), D = Math.sin(a * RAD), at = (d, o = 0) => [x - C * d - D * o, y - D * d + C * o];
  if (ramp) { glow(g, ...at(3), 8 + w * 2, ramp[2], .8); for (const [q, c] of [[1.7, 3], [1, 2], [.45, 1]]) for (let i = 0; i < 12; i++) line(g, ...at(3 + tail * i / 12), ...at(3 + tail * (i + 1) / 12), Math.max(.5, w * q * (1 - i / 12)), ramp[c]); }
  line(g, ...at(1), ...at(len), 2, '#1c1420'); line(g, ...at(2), ...at(len), .9, ramp ? ramp[1] : '#c89c64');
  for (const o of [-1, 1]) { line(g, ...at(len - 4.5, 0), ...at(len + 1, o * 2.4), 1.5, '#1c1420'); line(g, ...at(len - 4, 0), ...at(len + .5, o * 2), .9, ramp ? ramp[2] : fletch); }
  poly(g, [at(-.8), at(4.8, 2.7), at(3.4), at(4.8, -2.7)], '#1c1420'); poly(g, [at(0), at(4, 1.9), at(3), at(4, -1.9)], ramp ? ramp[0] : '#dce8f4');
}
/** 照準。輪が縮まり、対象に重なる */
export function sight(g, x, y, t, { r = 20, ramp = RAMP.gold, spin = 1 }) {
  const k = ease.out3(clamp(t * 2)), R = mix(r * 2.4, r, k), f = Math.min(1, t * 6) * (t > .85 ? (1 - t) / .15 : 1), b = (1 - k) * 2.4 * spin; faded(g, f, () => {
    for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + b; if (i % 16 < 3) continue; dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R, 2.25, '#17121f'); dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R, 1.25, ramp[1]); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + b + TAU / 16, C = Math.cos(a), D = Math.sin(a); line(g, x + C * R * .62, y + D * R * .62, x + C * R * 1.3, y + D * R * 1.3, 2.25, '#17121f'); line(g, x + C * R * .66, y + D * R * .66, x + C * R * 1.26, y + D * R * 1.26, 1.25, ramp[2]); }
  }); if (k > .95) { dot(g, x, y, 2.5, '#17121f'); dot(g, x, y, 1.5, ramp[0]); }
}
/** 星座の大弓。(x, y) は握りの位置。pull は弦を引く量（0〜1） */
export function starbow(g, x, y, t, { h = 120, pull = 0, ramp = RAMP.sky }, s) {
  const k = shown(t, 2.4, .9), n = 9, P = []; for (let i = 0; i < n; i++) { const p = i / (n - 1) * 2 - 1; P.push([x + (Math.abs(p) ** 1.8 * .34 - .02) * h * .8 + (Math.abs(p) > .9 ? -h * .05 : 0), y + p * h * .5]); }
  const m = Math.ceil(n * clamp(t * 3)), S = [x + h * (.24 + .3 * pull), y]; glow(g, x + h * .1, y, h * .6, ramp[3], .5 * k);
  faded(g, k, () => { for (let i = 1; i < m; i++) { line(g, ...P[i - 1], ...P[i], 3.25, ramp[3]); line(g, ...P[i - 1], ...P[i], 1.25, ramp[1]); } if (m >= n) { line(g, ...P[0], ...S, 1, ramp[1]); line(g, ...P[n - 1], ...S, 1, ramp[1]); } P.slice(0, m).forEach(([X, Y], i) => { const b = 1.1 + .5 * Math.sin(s / 110 + i * 2); glow(g, X, Y, 7 * b, ramp[1], .9); line(g, X - 4 * b, Y, X + 4 * b, Y, .75, ramp[0]); line(g, X, Y - 4 * b, X, Y + 4 * b, .75, ramp[0]); disc(g, X, Y, 1.5, '#ffffff'); }); });
}
/** 七色の帯の弧。(x, y) から (x1, y1) まで架かる */
export function rainbow(g, x, y, t, { x1, y1, h = 90, w = 3, ramps }) {
  const head = ease.out(clamp(t * 2.2)), f = t > .78 ? (1 - t) / .22 : 1, n = 60; faded(g, .82 * f, () => ramps.forEach((r, j) => { const o = (j - (ramps.length - 1) / 2) * w; for (let i = 0; i < n * head; i++) { const p = i / n, q = (i + 1) / n, Y = (v) => y + (y1 - y) * v - Math.sin(v * Math.PI) * h + o; line(g, x + (x1 - x) * p, Y(p), x + (x1 - x) * q, Y(q), w + .5, r[i % 9 === 0 ? 1 : 2]); } }));
  if (head < 1) glow(g, x + (x1 - x) * head, y + (y1 - y) * head - Math.sin(head * Math.PI) * h, 22, '#ffffff', 1);
}
/** 翼を畳んで急降下する鷹。左を向く。a は進む向き（度） */
export function falcon(g, x, y, t, { size = 1, a = 180, ramp = ['#fff6dc', '#d8a860', '#8c5a34', '#2c1a1e'], lit }, s) {
  const flap = Math.sin(s / 60) * .22, C = Math.cos((a - 180) * RAD), D = Math.sin((a - 180) * RAD), P = (u, v) => [x + (u * C - v * D) * size, y + (u * D + v * C) * size]; if (lit) glow(g, x, y, 26 * size, lit[2], .7);
  const wing = (ox, lift, L, tones) => { const tip = [ox + Math.sin(.62 + flap) * L, -Math.cos(.62 + flap) * L * lift], F = []; for (let i = 0; i <= 5; i++) { const q = i / 5; F.push([tip[0] * (1 - q) + (ox + 11) * q + Math.sin(q * 3.1) * 4 + (i % 2 ? 0 : 2.6), tip[1] * (1 - q) + 1 * q]); } const out = (m) => [[ox - 3 - m, 0 + m * .4], [ox - 1.5 - m, tip[1] * .5 - m * .6], [tip[0] - 1, tip[1] - m * 1.4], ...F.map(([u, v]) => [u + m, v + m * .7])].map(([u, v]) => P(u, v)); poly(g, out(1.5), ramp[3]); poly(g, out(0), tones[1]); poly(g, [P(ox - 3, 0), P(ox - 1.5, tip[1] * .5), P(tip[0] - 1, tip[1]), P(tip[0] * .62 + ox * .4 + 2.5, tip[1] * .5), P(ox + 5, 0)], tones[0]); for (const [u, v] of F.slice(0, 5)) line(g, ...P(ox + (u - ox) * .55, v * .6), ...P(u, v), .75 * size, ramp[3]); };
  wing(-3, 1.04, 25, [ramp[2], '#6a4028']); poly(g, [P(-12, -2.6), P(-4, -4.6), P(8, -2.6), P(20, -1.6), P(21, 4), P(8, 3.6), P(-5, 4.6), P(-12, 2)], ramp[3]); poly(g, [P(-11, -1.6), P(-4, -3.2), P(8, -1.4), P(18.6, -.4), P(19, 2.6), P(8, 2.4), P(-5, 3.2), P(-11, 1)], ramp[1]); poly(g, [P(-11, .6), P(-4, 1.4), P(6, 1.4), P(-4, 3.2)], ramp[0]); for (const v of [.2, 1.8]) line(g, ...P(13, v), ...P(19, v), .75 * size, ramp[2]);
  wing(1, .92, 24, [ramp[1], ramp[2]]); disc(g, ...P(-11, -.8), 4.1 * size, ramp[3]); disc(g, ...P(-11, -.8), 3.1 * size, ramp[0]); poly(g, [P(-13.6, -2), P(-18, 1.4), P(-13.4, 1.4)], '#f0b838'); dot(g, ...P(-12, -1.4), 1.25 * size, '#201018');
}
/** 噛み合う鉄の罠。(x, y) は地面の中央。左右の弧が起き上がり、歯が噛み合う */
export function jaws(g, x, y, t, { r = 17, ramp = ['#ffffff', '#c8d4e6', '#7c88a4', '#1c1a26'] }) {
  const k = ease.in3(clamp(t * 5)), f = t > .82 ? (1 - t) / .18 : 1, open = mix(1, .16, k), lift = mix(.2, 1.15, k); faded(g, f, () => {
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; dot(g, x + Math.cos(a) * r, y + 1 + Math.sin(a) * r * .28, 3, ramp[3]); } for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; dot(g, x + Math.cos(a) * r, y + 1 + Math.sin(a) * r * .28, 1.5, ramp[2]); }
    for (const d of [-1, 1]) { const at = (q) => { const a = Math.PI * q; return [x - Math.cos(a) * r * .94 + 0, y - Math.sin(a) * r * lift + d * Math.sin(a) * r * .5 * open]; }; for (const [w, c] of [[4, 3], [2.25, d > 0 ? 1 : 2]]) for (let i = 0; i < 16; i++) line(g, ...at(i / 16), ...at((i + 1) / 16), w, ramp[c]); for (let i = 2; i < 15; i += 2) { const [u, v] = at(i / 16), h = d > 0 ? -1 : 1, L = r * .3; poly(g, [[u - 2.6, v], [u + 2.6, v], [u, v + h * L * (k > .5 ? 1 : .8) - 1]], ramp[3]); poly(g, [[u - 1.4, v], [u + 1.4, v], [u, v + h * L * .8]], ramp[0]); } }
  });
}
/** 泡立つ沼。足元に広がる */
export function swamp(g, x, y, t, { r = 60, ramp = RAMP.poison, flat = .32 }, s) {
  const k = shown(t, 3.4, .84), R = r * k; for (const [q, c] of [[1.06, '#160a24'], [1, ramp[3]], [.86, ramp[2]], [.6, ramp[3]]]) { g.fillStyle = c; for (let j = -R * flat * q; j <= R * flat * q; j += .5) { const w = R * q * Math.sqrt(Math.max(0, 1 - (j / (R * flat * q)) ** 2)) + Math.sin(j * .34 + s / 260) * 2.4; if (w > 0) g.fillRect(quarter(x - w), quarter(y + j), quarter(w * 2), .75); } }
  for (let i = 0; i < 13; i++) { const q = (s / 700 + noise(i, 3)) % 1, a = noise(i, 1) * TAU, d = Math.sqrt(noise(i, 2)) * R * .85, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * flat; if (q > .84) { for (let n = 0; n < 5; n++) dot(g, X + Math.cos(n * 1.26) * 4, Y - 3 + Math.sin(n * 1.26) * 3, 1, ramp[0]); } else { disc(g, X, Y - q * 4, 1 + q * 3.4, ramp[3]); disc(g, X, Y - q * 4, .5 + q * 2.8, ramp[1]); dot(g, X - q, Y - q * 5, 1, '#ffffff'); } }
}

/* ---- 召喚 ---- */
/** 召喚の陣。大きな二重の円と、回る文字 */
export function sigil(g, x, y, t, { r = 30, ramp = RAMP.light, flat = .36, n = 8 }, s) {
  const k = shown(t, 4, .85), R = r * ease.back(clamp(t * 3)); if (R < 2) return; glow(g, x, y, R * 1.3, ramp[2], .55 * k); faded(g, k, () => {
    for (const [q, w, c, d] of [[1, 1.75, 2, 0], [.94, .75, 0, 0], [.7, 1, 1, 0], [.36, 1, 2, 0]]) for (let i = 0; i < 110; i++) { const a = i / 110 * TAU + d; dot(g, x + Math.cos(a) * R * q, y + Math.sin(a) * R * q * flat, w, ramp[c]); }
    for (const [v, o] of [[1, 0], [-1, TAU / 8]]) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + o + s / 900 * v, b = a + TAU / 4; line(g, x + Math.cos(a) * R * .7, y + Math.sin(a) * R * .7 * flat, x + Math.cos(b) * R * .7, y + Math.sin(b) * R * .7 * flat, 1, ramp[2]); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU - s / 1100, X = x + Math.cos(a) * R * .83, Y = y + Math.sin(a) * R * .83 * flat, m = noise(i, 7); line(g, X - 2, Y - 1.5, X + (m > .5 ? 2 : -2), Y + 1.5, .9, ramp[0]); line(g, X + 2, Y - 1.5, X, Y + (m - .5) * 3, .9, ramp[1]); }
  });
}
/** 開いた魔典から舞い上がる頁。(x, y) は本の位置 */
export function pages(g, x, y, t, { n = 9, r = 26, ramp = RAMP.light }, s) { for (let i = 0; i < n; i++) { const q = clamp(t * 1.5 - i / n * .5); if (q <= 0 || q >= 1) continue; const a = i * 2.4 + s / 260, d = r * q ** .7, X = x + Math.cos(a) * d, Y = y - q * r * 1.5 + Math.sin(a) * d * .35, w = 3.4 * Math.abs(Math.cos(s / 90 + i)) + .75; faded(g, (1 - q) * 2, () => { g.fillStyle = ramp[3]; g.fillRect(quarter(X - w - .5), quarter(Y - 3), w * 2 + 1, 6); g.fillStyle = '#fffbe8'; g.fillRect(quarter(X - w), quarter(Y - 2.5), w * 2, 5); g.fillStyle = ramp[2]; g.fillRect(quarter(X - w * .7), quarter(Y - 1), w * 1.4, .5); g.fillRect(quarter(X - w * .7), quarter(Y + .75), w * 1.1, .5); }); } }
/** 宝石。面の明暗を付けた八角形 */
export function gem(g, x, y, t, { r = 9, ramp = ['#ffffff', '#ff9cac', '#e83858', '#7a1430'], turn = 0 }, s) {
  const R = r * ease.back(clamp(t * 4)), sx = .72 + .28 * Math.cos(turn + s / 420), P = [[0, -1.25], [.62, -.72], [.86, 0], [.62, .72], [0, 1.25], [-.62, .72], [-.86, 0], [-.62, -.72]].map(([a, b]) => [x + a * R * sx, y + b * R]); if (R < 1) return; glow(g, x, y, R * 3, ramp[2], .8);
  poly(g, P.map(([a, b]) => [x + (a - x) * 1.16, y + (b - y) * 1.13]), '#200a18'); P.forEach((p, i) => poly(g, [p, P[(i + 1) % 8], [x, y]], ramp[[1, 2, 3, 3, 2, 2, 1, 0][i]])); poly(g, P.map(([a, b]) => [x + (a - x) * .46, y + (b - y) * .46]), ramp[1]); line(g, x - R * .2, y - R * .4, x + R * .15, y - R * .5, 1.25, '#ffffff');
}
/** 海竜。水面から弧を描いて跳ねる。p は先頭の進み具合（0〜1.4）、(x, y) は弧の起点、x1 は終点 */
export function serpent(g, x, y, t, { x1 = 20, h = 110, r = 13, ramp = ['#e8fbff', '#7cc8f0', '#2c6cc0', '#123058'] }, s) {
  const p = t * 1.5, n = 54, at = (q) => [mix(x, x1, q), y - Math.sin(Math.PI * clamp(q)) * h + Math.sin(q * 13 - s / 120) * 3]; let head = null;
  for (let i = n; i >= 0; i--) { const q = p - i * .0125; if (q < 0 || q > 1) continue; const [X, Y] = at(q), [u, v] = at(q + .012), a = Math.atan2(v - Y, u - X), R = r * (i > n * .55 ? 1 - (i - n * .55) / (n * .5) : i < 5 ? .82 + i * .03 : 1); disc(g, X, Y, R + 1.25, ramp[3]); disc(g, X, Y, R, ramp[2]); disc(g, X + Math.sin(a) * -R * .3, Y + Math.cos(a) * R * .3 * -1, R * .62, ramp[i % 3 ? 2 : 1]); if (i % 4 === 0) { const N = [Math.sin(a), -Math.cos(a)], F = N[1] > 0 ? -1 : 1; line(g, X + N[0] * R * F, Y + N[1] * R * F, X + N[0] * R * 1.75 * F + Math.cos(a) * -5, Y + N[1] * R * 1.75 * F + Math.sin(a) * -5, 2.5, ramp[1]); line(g, X - N[0] * R * .8 * F, Y - N[1] * R * .8 * F, X - N[0] * R * .4 * F + Math.cos(a) * 3, Y - N[1] * R * .4 * F, 2, ramp[0]); } if (i === 0) head = [X, Y, a]; }
  if (!head) return; const [X, Y, a] = head, C = Math.cos(a), D = Math.sin(a), up = C < 0 ? -1 : 1, P = (u, v) => [X + (C * u - D * v * up) * r / 10, Y + (D * u + C * v * up) * r / 10]; glow(g, X, Y, r * 2.4, ramp[1], .5);
  for (const [m, c] of [[1.16, 3], [1, 2]]) poly(g, [[-9, -9], [2, -10], [13, -6], [22, -3], [21, 1], [8, 2], [-9, 8]].map(([u, v]) => P(u * m, v * m)), ramp[c]); poly(g, [P(-6, -7), P(3, -8), P(14, -4), P(6, -3)], ramp[1]); for (const [m, c] of [[1.2, 3], [1, 1]]) poly(g, [[-6, 4], [8, 5], [17, 9], [14, 11], [2, 10], [-7, 9]].map(([u, v]) => P(u * m, v * m)), ramp[c]);
  for (const q of [9, 13, 17]) { line(g, ...P(q, 1), ...P(q + .5, 4.5), 1.25, '#ffffff'); line(g, ...P(q - 3, 8), ...P(q - 3, 5), 1, '#ffffff'); } disc(g, ...P(5, -4), 2, '#fff080'); dot(g, ...P(5.6, -4), 1.25, '#301020'); for (const v of [-12, -17]) line(g, ...P(-4, -7), ...P(-17, v), 3, ramp[0]); line(g, ...P(18, 0), ...P(12 + Math.sin(s / 70) * 4, 18), 1, ramp[0]);
}
/** 黒い太陽。縁だけが輝く */
export function eclipse(g, x, y, t, { r = 30, ramp = RAMP.dark, rim = RAMP.light, p = 1 }, s) {
  const k = shown(t, 3, .88), R = r * k; if (R < 2) return; glow(g, x, y, R * 2.9, ramp[2], .8); glow(g, x, y, R * 1.8, rim[2], .5 * (1 - p * .4)); faded(g, .8, () => { for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + s / 3200, h = R * (.18 + .5 * noise(i, Math.floor(s / 110)) * (i % 3 ? .5 : 1)); line(g, x + Math.cos(a) * R, y + Math.sin(a) * R, x + Math.cos(a) * (R + h), y + Math.sin(a) * (R + h), 2, i % 2 ? rim[1] : ramp[1]); } });
  disc(g, x, y, R + 1.5, '#ffffff'); disc(g, x, y, R, rim[1]); disc(g, x + (1 - p) * R * 2.1, y - (1 - p) * R * .5, R * (p > .97 ? .97 : 1), '#07030f'); if (p > .97) { const a = -.7; glow(g, x + Math.cos(a) * R, y + Math.sin(a) * R, 13 + 3 * Math.sin(s / 60), '#ffffff', 1); }
}
/** 天の槍。(x, y) は穂先。a は向き（90 は真下） */
export function spear(g, x, y, t, { len = 90, w = 5, a = 90, ramp = RAMP.light }, s) {
  const k = ease.out(clamp(t * 6)) * (t > .86 ? (1 - t) / .14 : 1), C = Math.cos(a * RAD), D = Math.sin(a * RAD), P = (d, o) => [x - C * d - D * o * k, y - D * d + C * o * k]; if (k < .05) return; glow(g, ...P(len * .2, 0), len * .5, ramp[2], .8 * k);
  for (const [m, c] of [[1.7, 3], [1, 2], [.45, 0]]) line(g, ...P(len * .3, 0), ...P(len, 0), w * .55 * m * k, ramp[c]); for (const [m, c] of [[1.28, 3], [1, 2], [.72, 1], [.34, 0]]) poly(g, [P(-2 * m, 0), P(len * .13, w * 1.5 * m), P(len * .34, w * .5 * m), P(len * .34, -w * .5 * m), P(len * .13, -w * 1.5 * m)], ramp[c]);
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const q = len * (.33 + i * .035); line(g, ...P(q, 0), ...P(q + 13 - i * 2, d * (w * 2.6 - i * 1.6)), 2.25, ramp[i % 2 ? 1 : 2]); }
}
/** 白い翼の戦乙女の影。左下へ突撃する */
export function valkyrie(g, x, y, t, { size = 1, ramp = RAMP.light }, s) {
  const k = size * shown(t, 8, .85), flap = Math.sin(s / 60) * .3, P = (u, v) => [x + u * k, y + v * k]; if (k < .05) return; glow(g, x, y, 34 * k, ramp[2], .7);
  for (const d of [-1, 1]) for (let i = 0; i < 7; i++) { const a = (d < 0 ? -2.0 : -.62) + i * .13 * -d + flap * d, L = 24 - i * 2.4, q = P(3 + (d > 0 ? 2 : 0), -4); line(g, ...q, q[0] + Math.cos(a + 1.1 * (d > 0 ? .4 : .6)) * L * k, q[1] + Math.sin(a) * L * k, 3 * k, ramp[i % 3 === 0 ? 0 : i % 3]); }
  line(g, ...P(2, -5), ...P(9, 9), 5.5 * k, ramp[3]); line(g, ...P(2, -5), ...P(8, 8), 4 * k, ramp[1]); for (let i = 0; i < 4; i++) line(g, ...P(6, 5), ...P(12 + i * 3, 13 + Math.sin(s / 70 + i) * 2), 2 * k, ramp[i % 2 + 1]); disc(g, ...P(0, -9), 3.4 * k, ramp[3]); disc(g, ...P(0, -9), 2.8 * k, '#fff4dc'); line(g, ...P(-1, -12), ...P(6, -11), 2 * k, ramp[2]); line(g, ...P(13, -14), ...P(-19, 10), 1.75 * k, ramp[3]); line(g, ...P(-10, 3.2), ...P(-23, 13), 3 * k, ramp[0]);
}
/** 四大の玉。色ごとの玉が輪になって回り、中央へ集まる。gap は輪の大きさ（0〜1） */
export function orbits(g, x, y, t, { ramps, r = 26, gap = 1, size = 5, flat = .5 }, s) { const l = ramps.map((ramp, i) => { const a = i / ramps.length * TAU + s / 210; return [x + Math.cos(a) * r * gap, y + Math.sin(a) * r * gap * flat, Math.sin(a), ramp]; }).sort((p, q) => p[2] - q[2]), k = shown(t, 6, .92); for (const [X, Y, d, ramp] of l) { const R = size * k * (1 + d * .16); glow(g, X, Y, R * 3.4, ramp[2], .85); disc(g, X, Y, R + 1, ramp[3]); disc(g, X, Y, R, ramp[1]); disc(g, X - R * .2, Y - R * .25, R * .5, ramp[0]); } }

/* ---- 双剣 ---- */
/** 花弁を重ねた薔薇。(x, y) は中央 */
export function rose(g, x, y, t, { r = 22, ramp = RAMP.blood }, s) {
  const k = ease.back(clamp(t * 2.2)) * (t > .84 ? (1 - t) / .16 : 1), R = r * k; if (R < 2) return; glow(g, x, y, R * 1.7, ramp[2], .7);
  for (let j = 0; j < 5; j++) { const q = 1 - j * .19, n = 7 - j; for (let i = 0; i < n; i++) { const a = i / n * TAU + j * .7 + s / 2400, X = x + Math.cos(a) * R * q * .62, Y = y + Math.sin(a) * R * q * .56, w = R * q * .44; disc(g, X, Y, w + 1, '#3a0818'); disc(g, X, Y, w, ramp[j % 2 ? 2 : 3]); disc(g, X - Math.cos(a) * w * .3, Y - Math.sin(a) * w * .3, w * .72, ramp[2]); disc(g, X + Math.cos(a) * w * .34, Y + Math.sin(a) * w * .34 - 1, w * .34, j > 2 ? ramp[0] : ramp[1]); } } disc(g, x, y, R * .16, '#3a0818'); disc(g, x, y - .5, R * .1, ramp[1]);
}
/** 満月。縁に暈をまとう */
export function moonrise(g, x, y, t, { r = 34, ramp = RAMP.blood }, s) {
  const k = shown(t, 2.6, .88), R = r * (.86 + .14 * k); glow(g, x, y, R * 2.6, ramp[2], .5 * k); glow(g, x, y, R * 1.5, ramp[1], .45 * k); faded(g, k, () => { disc(g, x, y, R + 1.5, ramp[3]); disc(g, x, y, R, ramp[2]); disc(g, x - R * .1, y - R * .1, R * .86, ramp[1]); disc(g, x - R * .2, y - R * .22, R * .6, ramp[0]); for (const [a, b, q] of [[-.4, .3, .17], [.32, .4, .12], [.1, -.44, .13], [-.52, -.24, .1], [.5, -.06, .16], [-.06, .12, .1]]) disc(g, x + a * R, y + b * R, R * q, ramp[a > 0 ? 2 : 1]); });
}
/** 終わりのない「∞」の軌跡 */
export function endless(g, x, y, t, { r = 40, h = 17, w = 4, ramp = RAMP.pink, speed = 95 }, s) { const k = shown(t, 5, .85); for (let i = 0; i < 64; i++) { const p = i / 64, a = s / speed - p * TAU, X = x + Math.cos(a) * r, Y = y + Math.sin(a * 2) * h; if (p < .72) dot(g, X, Y, w * k * (1 - p * 1.2) + .75, ramp[p < .1 ? 0 : p < .28 ? 1 : p < .5 ? 2 : 3]); } glow(g, x + Math.cos(s / speed) * r, y + Math.sin(s / speed * 2) * h, 13 * k, ramp[1], .9); }
/** 交差する2本の斬撃 */
export function crossed(g, x, y, t, { len = 50, w = 5, ramp = RAMP.cut, a = 45 }) { for (const [d, q] of [[a, 0], [180 - a, .14]]) { const C = Math.cos(d * RAD), D = Math.sin(d * RAD), u = clamp(t * 1.3 - q), h = ease.out3(clamp(u * 3)), f = ease.in(clamp(u * 1.5 - .5)); for (const [m, c] of [[2.2, 3], [1.5, 2], [.8, 0]]) for (let i = 0; i <= len; i++) { const p = i / len; if (p > h || p < f) continue; const v = Math.sin(Math.PI * p) * w * m * .6 * (1 - f * .7); if (v > .3) dot(g, x + C * (p - .5) * len, y + D * (p - .5) * len, v, ramp[c]); } } }
