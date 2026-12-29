// アーチャー、サモナー、双剣士の動きに使用する絵。引数の規則は effects.js と同じ（t は進み具合 0〜1、s は経過時間）
import { RAMP, RAD, TAU, ease, clamp, mix, quarter, dot, disc, glow, line } from './effects.js';
import { noise } from './gfx.js';
import { paint, fbm, tones, bands, dotted } from './paint.js';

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
  const head = ease.out(clamp(t * 2.2)), f = t > .78 ? (1 - t) / .22 : 1, L = Math.min(x, x1), D = Math.max(1, Math.abs(x1 - x)), T = w * ramps.length, m = T, top = Math.min(y, y1) - h - m, H = Math.max(y, y1) + m - top;
  faded(g, .86 * f, () => paint(g, L - m, top, D + m * 2, H, bands(ramps.flatMap((r) => [r[1], r[2]]), 1), (u, v) => {
    const q = (u - m) / D, p = x1 > x ? q : 1 - q; if (p < -.02 || p > head + .02) return 0; const Y = y + (y1 - y) * p - Math.sin(Math.PI * clamp(p)) * h, k = (y1 - y - Math.cos(Math.PI * clamp(p)) * Math.PI * h) / D, d = (v + top - Y) / Math.sqrt(1 + k * k) / T + .5; if (d < 0 || d > 1) return 0; const e = Math.min(d, 1 - d) * T, z = Math.min(p, head - p) * D; if (e < 1.5 && fbm(u * .3, v * .3) > .3 + e * .4) return 0; if (z < 14 && fbm(u * .22 + 9, v * .22) > z / 14 + .1) return 0; return .03 + d * .95;
  }, true)); if (head < 1) glow(g, x + (x1 - x) * head, y + (y1 - y) * head - Math.sin(head * Math.PI) * h, 22, '#ffffff', 1);
}
/** 翼を畳んで急降下する鷹。左を向く。a は進む向き（度） */
export function falcon(g, x, y, t, { size = 1, a = 180, ramp = ['#fff6dc', '#d8a860', '#8c5a34', '#2c1a1e'], lit }, s) {
  const B = 34 * size; if (lit) glow(g, x, y, 26 * size, lit[2], .7); dotted(g, x, y, [B, B, B, B], (q) => {
    q.rotate((a - 180) * RAD); q.scale(size, size); const flap = Math.sin(s / 60) * .22, shape = (P, c, e = 0) => { q.beginPath(); P.forEach(([u, v], i) => (i ? q.lineTo(u, v) : q.moveTo(u, v))); q.closePath(); if (e) { q.lineWidth = e; q.strokeStyle = ramp[3]; q.stroke(); } q.fillStyle = c; q.fill(); };
    const wing = (ox, lift, L, c) => { for (let i = 8; i >= 0; i--) { const p = i / 8, b = .62 + flap + p * .95, l = L * (1 - p * .48), X = ox + Math.sin(b) * l, Y = -Math.cos(b) * l * lift, n = [Math.cos(b) * 1.7, Math.sin(b) * 1.7]; shape([[ox - 2 + p * 6, 0], [ox + (X - ox) * .6 - n[0], Y * .6 - n[1]], [X, Y], [ox + (X - ox) * .7 + n[0], Y * .7 + n[1]]], c[i % 2 ? 1 : 0], 1); } shape([[ox - 3, 1], [ox - 1.4 + Math.sin(.5 + flap) * L * .3, -L * .5 * lift], [ox + Math.sin(.62 + flap) * L * .55, -Math.cos(.62 + flap) * L * lift * .62], [ox + 6, -L * .16], [ox + 6, 1.5]], c[2], .75); }; // 風切羽と雨覆
    wing(-2, 1.04, 26, ['#7a4a2c', '#5c3624', ramp[2]]); shape([[9, -2], [22, -3], [24, 0], [22.5, 4], [9, 3.4]], ramp[2], 1.5); for (const v of [-.8, 1.2]) { q.fillStyle = ramp[3]; q.fillRect(13, v, 9, .5); }
    shape([[-12, -2.4], [-5, -4.4], [6, -3], [13, -1.4], [13, 2.4], [4, 4.6], [-6, 4.4], [-12, 1.6]], ramp[1], 1.5); shape([[-11, .4], [-4, .6], [6, 1.8], [2, 4], [-6, 3.9]], ramp[0]); q.fillStyle = ramp[2]; for (let i = 0; i < 9; i++) q.fillRect(-7 + (i * 5) % 13, 1.4 + (i % 3) * .8, 1, .5); wing(1, .94, 25, [ramp[2], '#7a4a2c', ramp[1]]);
    q.fillStyle = ramp[3]; q.beginPath(); q.arc(-11.4, -1, 4, 0, TAU); q.fill(); q.fillStyle = ramp[1]; q.beginPath(); q.arc(-11.4, -1, 3.3, 0, TAU); q.fill(); q.fillStyle = ramp[0]; q.beginPath(); q.ellipse(-12, .4, 2.8, 1.9, 0, 0, TAU); q.fill(); shape([[-14, -2.2], [-17, -.8], [-17.6, 1.8], [-14, 1]], '#f0b838', 1); q.fillStyle = '#ffd860'; q.fillRect(-13.4, -2, 1.5, 1.5); q.fillStyle = '#1c0c14'; q.fillRect(-13.2, -1.9, 1, 1);
  });
}
/** 泡立つ沼。足元に広がる */
export function swamp(g, x, y, t, { r = 60, ramp = RAMP.poison, flat = .32 }, s) {
  const k = shown(t, 3.4, .84), R = r * k, H = R * flat; if (R < 2) return; glow(g, x, y, R * 1.1, ramp[2], .35 * k);
  paint(g, x - R * 1.12, y - H * 1.2, R * 2.24, H * 2.4, tones([ramp[0], ramp[1], ramp[2], '#1c0c30'], { steps: 8, fade: .22, top: .94 }), (u, v) => { const X = u / R - 1.12, Y = v / H - 1.2, d = Math.sqrt(X * X + Y * Y) + (fbm(X * 3 + 9, Y * 2.4 + s / 2400) - .5) * .28; if (d > 1) return 0; const a = d * 3 - s / 1500, n = fbm(X * 2.2 + Math.cos(a) * .3, Y * 1.7 + Math.sin(a) * .3 + s / 2600), m = Math.abs(fbm(X * 3.4 + n * 1.4, Y * 2.6 - s / 1900) - .5); return .16 + (n - .4) * .7 + (m < .05 ? .3 : 0) + (d > .9 ? .3 : 0); }, true);
  for (let i = 0; i < 13; i++) { const q = (s / 700 + noise(i, 3)) % 1, a = noise(i, 1) * TAU, d = Math.sqrt(noise(i, 2)) * R * .85, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * flat; if (q > .84) { for (let n = 0; n < 5; n++) dot(g, X + Math.cos(n * 1.26) * 4, Y - 3 + Math.sin(n * 1.26) * 3, 1, ramp[0]); } else { disc(g, X, Y - q * 4, 1 + q * 3.4, ramp[3]); disc(g, X, Y - q * 4, .5 + q * 2.8, ramp[1]); disc(g, X + .5, Y - q * 4 + .5, q * 2, ramp[2]); dot(g, X - q, Y - q * 5, 1, '#ffffff'); } }
}

/* ---- 召喚 ---- */
/** 召喚の陣。大きな二重の円と、回る文字 */
export function sigil(g, x, y, t, { r = 30, ramp = RAMP.light, flat = .36, n = 8 }, s) {
  const k = shown(t, 4, .85), R = r * ease.back(clamp(t * 3)); if (R < 2) return; glow(g, x, y, R * 1.3, ramp[2], .5 * k); const B = R * 1.06 + 2, z = Math.max(1, R / 34);
  faded(g, k, () => dotted(g, x, y, [B, B * flat + 1, B, B * flat + 1], (q) => {
    q.scale(1, flat); const oval = (e, w, c, a = 1) => { q.globalAlpha = a; q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.arc(0, 0, R * e, 0, TAU); q.stroke(); }, spoke = (a, b, e, f, w, c) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(Math.cos(a) * R * e, Math.sin(a) * R * e); q.lineTo(Math.cos(b) * R * f, Math.sin(b) * R * f); q.stroke(); };
    const f = q.createRadialGradient(0, 0, R * .1, 0, 0, R); f.addColorStop(0, ramp[2]); f.addColorStop(1, ramp[3]); q.globalAlpha = .26; q.fillStyle = f; q.beginPath(); q.arc(0, 0, R, 0, TAU); q.fill(); oval(1, 3.2 * z, ramp[2], .55); oval(1, 1.5 * z, ramp[0]); oval(.78, 1.4 * z, ramp[1]); oval(.42, 1.6 * z, ramp[1]); oval(.36, .8 * z, ramp[2]);
    for (const [v, o, c] of [[1, 0, ramp[1]], [-1, TAU / 8, ramp[2]]]) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + o + s / 1400 * v; spoke(a, a + TAU / 4, .78, .78, 1.5 * z, c); } for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU + s / 1800; if (i % 2) spoke(a, a, .8, .85, 1.4 * z, ramp[2]); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU - s / 1500; q.save(); q.rotate(a); q.translate(R * .89, 0); q.scale(R * .052, R * .052); q.strokeStyle = ramp[0]; q.lineWidth = .55; q.beginPath(); for (let j = 0; j < 3; j++) { const [u, v, c, d] = [1, 2, 3, 4].map((m) => Math.round(noise(i, j * 4 + m) * 2 - 1)); q.moveTo(u, v); q.lineTo(c || -u, d || -v); } q.moveTo(-1, -1.2); q.lineTo(-1, 1.2); q.stroke(); q.restore(); }
  }));
}
/** 開いた魔典から舞い上がる頁。(x, y) は本の位置 */
export function pages(g, x, y, t, { n = 9, r = 26, ramp = RAMP.light }, s) { for (let i = 0; i < n; i++) { const q = clamp(t * 1.5 - i / n * .5); if (q <= 0 || q >= 1) continue; const a = i * 2.4 + s / 260, d = r * q ** .7, X = x + Math.cos(a) * d, Y = y - q * r * 1.5 + Math.sin(a) * d * .35, w = 3.4 * Math.abs(Math.cos(s / 90 + i)) + .75; faded(g, (1 - q) * 2, () => { g.fillStyle = ramp[3]; g.fillRect(quarter(X - w - .5), quarter(Y - 3), w * 2 + 1, 6); g.fillStyle = '#fffbe8'; g.fillRect(quarter(X - w), quarter(Y - 2.5), w * 2, 5); g.fillStyle = ramp[2]; g.fillRect(quarter(X - w * .7), quarter(Y - 1), w * 1.4, .5); g.fillRect(quarter(X - w * .7), quarter(Y + .75), w * 1.1, .5); }); } }
/** 宝石。面の明暗を付けた八角形 */
export function gem(g, x, y, t, { r = 9, ramp = ['#ffffff', '#ff9cac', '#e83858', '#7a1430'], turn = 0 }, s) {
  const R = r * ease.back(clamp(t * 4)), sx = .72 + .28 * Math.cos(turn + s / 420); if (R < 1) return; glow(g, x, y, R * 3, ramp[2], .8);
  dotted(g, x, y, [R + 2, R * 1.3 + 2, R + 2, R * 1.3 + 2], (q) => {
    const P = [[0, -1.25], [.62, -.72], [.86, 0], [.62, .72], [0, 1.25], [-.62, .72], [-.86, 0], [-.62, -.72]].map(([a, b]) => [a * R * sx, b * R]), I = P.map(([a, b]) => [a * .5, b * .52]), face = (L, c) => { q.beginPath(); L.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); q.closePath(); q.fillStyle = c; q.fill(); }; q.beginPath(); P.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); q.closePath(); q.lineWidth = 2.5; q.strokeStyle = '#200a18'; q.stroke();
    P.forEach((p, i) => { const j = (i + 1) % 8; face([p, P[j], I[j], I[i]], ramp[[1, 2, 3, 3, 3, 2, 1, 0][i]]); }); const f = q.createLinearGradient(-R * .4, -R * .6, R * .4, R * .6); f.addColorStop(0, ramp[0]); f.addColorStop(.35, ramp[1]); f.addColorStop(1, ramp[2]); face(I, f); q.strokeStyle = ramp[0]; q.lineWidth = .5; q.globalAlpha = .7; P.forEach((p, i) => { q.beginPath(); q.moveTo(...p); q.lineTo(...I[i]); q.stroke(); }); q.globalAlpha = 1; q.fillStyle = '#ffffff'; q.fillRect(-R * .24 * sx, -R * .44, R * .26, 1); q.fillRect(-R * .3 * sx, -R * .3, .75, R * .3);
  }); const z = Math.max(0, Math.sin(s / 170)) * R * .8; g.fillStyle = '#ffffff'; g.fillRect(quarter(x + R * .3 - z), quarter(y - R * .6), z * 2, .5); g.fillRect(quarter(x + R * .3), quarter(y - R * .6 - z), .5, z * 2);
}
/** 黒い太陽。縁だけが輝く */
export function eclipse(g, x, y, t, { r = 30, ramp = RAMP.dark, rim = RAMP.light, p = 1 }, s) {
  const k = shown(t, 3, .88), R = r * k, B = R * 2.3; if (R < 2) return; glow(g, x, y, R * 3.2, ramp[2], .6); const full = p > .97, ox = (1 - p) * 2.1, oy = -(1 - p) * .5;
  paint(g, x - B, y - B, B * 2, B * 2, tones([rim[0], full ? ramp[1] : rim[1], ramp[2], ramp[3]], { steps: 10, fade: .7, top: .95 }), (u, v) => { const X = u / R - 2.3, Y = v / R - 2.3, d = Math.sqrt(X * X + Y * Y); if (d < 1) return 0; const a = Math.atan2(Y, X) / TAU * 64, n = fbm(a * .28 + 3, (d - 1) * .5 - s / 1700), m = fbm(a * .9, (d - 1) * 1.1 - s / 700); return clamp(1 - (d - 1) * (3 - n * 2.4)) * (.5 + m * .75) + clamp(1 - (d - 1) * 14) * .5; }, true); // 縁から伸びる光の筋
  paint(g, x - R - 1, y - R - 1, R * 2 + 2, R * 2 + 2, tones([rim[0], rim[1], '#3a2458', '#07030f'], { steps: 12, fade: .02 }), (u, v) => { const X = (u - 1) / R - 1, Y = (v - 1) / R - 1, d = X * X + Y * Y; if (d > 1) return 0; const e = Math.hypot(X - ox, Y - oy); return e < 1 ? .03 + (e > .93 ? (e - .93) * 3 : 0) + Math.max(0, fbm(X * 1.4 + 4, Y * 1.4) - .55) * .3 : .84 + fbm(X * 3 + s / 900, Y * 3) * .3; }, true);
  if (full) { const a = -.7, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R, z = 13 + 3 * Math.sin(s / 60); glow(g, X, Y, z * 1.6, '#ffffff', 1); g.fillStyle = '#ffffff'; for (const [w, l] of [[.5, 1.5], [1, .8]]) { g.fillRect(quarter(X - z * l), quarter(Y - w / 2), z * l * 2, w); g.fillRect(quarter(X - w / 2), quarter(Y - z * l), w, z * l * 2); } }
}
/** 天の槍。(x, y) は穂先。a は向き（90 は真下） */
export function spear(g, x, y, t, { len = 90, w = 5, a = 90, ramp = RAMP.light }, s) {
  const k = ease.out(clamp(t * 6)) * (t > .86 ? (1 - t) / .14 : 1), C = Math.cos(a * RAD), D = Math.sin(a * RAD), P = (d, o) => [x - C * d - D * o * k, y - D * d + C * o * k]; if (k < .05) return; glow(g, ...P(len * .2, 0), len * .5, ramp[2], .8 * k);
  for (const [m, c] of [[1.7, 3], [1, 2], [.45, 0]]) line(g, ...P(len * .3, 0), ...P(len, 0), w * .55 * m * k, ramp[c]); for (const [m, c] of [[1.28, 3], [1, 2], [.72, 1], [.34, 0]]) poly(g, [P(-2 * m, 0), P(len * .13, w * 1.5 * m), P(len * .34, w * .5 * m), P(len * .34, -w * .5 * m), P(len * .13, -w * 1.5 * m)], ramp[c]);
  for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const q = len * (.33 + i * .035); line(g, ...P(q, 0), ...P(q + 13 - i * 2, d * (w * 2.6 - i * 1.6)), 2.25, ramp[i % 2 ? 1 : 2]); }
}
/** 白い翼の戦乙女の影。左下へ突撃する */
export function valkyrie(g, x, y, t, { size = 1, ramp = RAMP.light }, s) {
  const k = size * shown(t, 8, .85); if (k < .05) return; glow(g, x, y, 34 * k, ramp[2], .55); const B = 34 * k; dotted(g, x, y, [B, B, B, B], (q) => {
    q.scale(k, k); const ink = '#4a3018', flap = Math.sin(s / 60) * .22, shape = (P, c, e = 1.25) => { q.beginPath(); P.forEach(([u, v], i) => (i ? q.lineTo(u, v) : q.moveTo(u, v))); q.closePath(); if (e) { q.lineWidth = e; q.strokeStyle = ink; q.stroke(); } q.fillStyle = c; q.fill(); };
    const wing = (ox, oy, a0, c) => { for (let i = 7; i >= 0; i--) { const a = a0 + flap + i * .19, l = 27 - i * 2.3, C = Math.cos(a), D = Math.sin(a); shape([[ox, oy], [ox + C * l * .6 + D * 2, oy + D * l * .6 - C * 2], [ox + C * l, oy + D * l], [ox + C * l * .7 - D * 2, oy + D * l * .7 + C * 2]], i % 2 ? c[0] : c[1], .9); } shape([[ox, oy + 2], [ox + Math.cos(a0 + flap) * 13, oy + Math.sin(a0 + flap) * 13], [ox + Math.cos(a0 + flap + .7) * 13, oy + Math.sin(a0 + flap + .7) * 13]], c[2], .9); };
    wing(4, -5, -1.35, ['#d8c8a0', '#c0a878', '#e8dcb8']); shape([[-1, -2], [5, -1], [12, 9], [19, 15 + Math.sin(s / 70) * 2], [12, 16], [5, 13], [-2, 5]], '#e8dcf8'); shape([[2, 2], [9, 11], [13, 15], [6, 12]], '#b8a4d8', 0); // 腰布
    shape([[-3, -7], [3, -7], [5, -1], [2, 4], [-3, 2]], '#f0f4ff'); shape([[-2, -6], [1, -6], [1, 1], [-2, 1]], '#ffffff', 0); shape([[-2.4, -.4], [4, 0], [3.4, 2], [-2.6, 1.4]], ramp[2], .5); shape([[1, -12], [9, -10], [15, -3 + Math.sin(s / 80) * 2], [7, -6], [2, -7]], '#ffe090'); // 胸当てと髪
    shape([[-4, -13], [1, -14], [3, -10], [0, -7], [-4, -8]], '#ffe8cc'); shape([[-5, -12], [-3, -16], [2, -16], [4, -11], [1, -12]], ramp[1]); shape([[1, -14], [8, -19], [4, -12]], '#ffffff', .9); q.fillStyle = '#5048a0'; q.fillRect(-3, -10.6, .8, 1.2);
    wing(2, -4, -.95, ['#ffffff', '#f4ecd4', '#ffffff']); q.lineCap = 'butt'; for (const [w, c] of [[2.75, ink], [1.5, ramp[1]]]) { q.lineWidth = w; q.strokeStyle = c; q.beginPath(); q.moveTo(14, -13); q.lineTo(-17, 8); q.stroke(); } shape([[-15, 4.4], [-28, 15.4], [-13.4, 8]], '#ffffff'); shape([[-15, 6], [-26, 14], [-14, 7.6]], ramp[2], 0); shape([[-3, -4], [-8, 1], [-6, 3], [0, -1]], '#ffe8cc', 1);
  });
}
/** 四大の玉。色ごとの玉が輪になって回り、中央へ集まる。gap は輪の大きさ（0〜1） */
export function orbits(g, x, y, t, { ramps, r = 26, gap = 1, size = 5, flat = .5 }, s) {
  const l = ramps.map((ramp, i) => { const a = i / ramps.length * TAU + s / 210; return [x + Math.cos(a) * r * gap, y + Math.sin(a) * r * gap * flat, Math.sin(a), ramp, a]; }).sort((p, q) => p[2] - q[2]), k = shown(t, 6, .92);
  for (const [X, Y, d, ramp, a] of l) { const R = size * k * (1 + d * .16); if (R < .5) continue; for (let i = 9; i > 0; i--) { const b = a - i * .09; dot(g, x + Math.cos(b) * r * gap, y + Math.sin(b) * r * gap * flat, R * .9 * (1 - i / 10), ramp[i > 5 ? 3 : 2]); } glow(g, X, Y, R * 3.4, ramp[2], .8); paint(g, X - R - 1, Y - R - 1, R * 2 + 2, R * 2 + 2, tones(ramp, { steps: 7, fade: .1 }), (u, v) => { const p = (u - 1) / R - 1, q = (v - 1) / R - 1, e = p * p + q * q; if (e > 1) return 0; return .72 - (p + q) * .26 - e * .28 + (fbm(p * .8 + s / 500, q * .8 + d) - .5) * .5; }); }
}

/* ---- 双剣 ---- */
/** 花弁を重ねた薔薇。(x, y) は中央 */
export function rose(g, x, y, t, { r = 22, ramp = RAMP.blood }, s) {
  const k = ease.back(clamp(t * 2.2)) * (t > .84 ? (1 - t) / .16 : 1), R = r * k; if (R < 2) return; glow(g, x, y, R * 1.7, ramp[2], .6); const P = []; for (let j = 4; j >= 0; j--) { const q = 1 - j * .19, n = 7 - j; for (let i = 0; i < n; i++) { const a = i / n * TAU + j * .7 + s / 2400; P.push([Math.cos(a) * q * .6, Math.sin(a) * q * .55, q * .46, Math.cos(a), Math.sin(a), j]); } }
  paint(g, x - R * 1.1, y - R * 1.1, R * 2.2, R * 2.2, tones([ramp[0], ramp[1], ramp[2], '#3a0414'], { steps: 9, fade: .04 }), (u, v) => { const X = u / R - 1.1, Y = v / R - 1.1; if (X * X + Y * Y < .016) return .1; for (const [a, b, w, C, D, j] of P) { const p = X - a, q = Y - b, d = Math.sqrt(p * p + q * q) / w; if (d > 1) continue; const o = (p * C + q * D) / w; return Math.max(.06, .20 + o * .32 + (d > .84 && o > 0 ? .24 : 0) - (o < -.35 ? .22 : 0) - (X + Y) * .1 + j * .02 + (fbm(X * 3, Y * 3 + j) - .5) * .16); } return 0; }); // 内側の花弁を優先し、縁を明るくする
}
/** 満月。縁に暈をまとう */
export function moonrise(g, x, y, t, { r = 34, ramp = RAMP.blood }, s) {
  const k = shown(t, 2.6, .88), R = r * (.86 + .14 * k); glow(g, x, y, R * 2.6, ramp[2], .5 * k); glow(g, x, y, R * 1.5, ramp[2], .4 * k);
  faded(g, k, () => paint(g, x - R - 1, y - R - 1, R * 2 + 2, R * 2 + 2, tones(ramp, { steps: 10, fade: .04 }), (u, v) => { const X = (u - 1) / R - 1, Y = (v - 1) / R - 1, d = X * X + Y * Y; if (d > 1) return 0; const z = 1 / (1 + Math.sqrt(1 - d) * .5), n = fbm(X * z * 2.2 + 11, Y * z * 2.2 + 5), m = fbm(X * z * 6 + 3, Y * z * 6); let c = 0; for (const [a, b, q] of [[-.4, .3, .17], [.32, .4, .12], [.1, -.44, .13], [-.52, -.24, .1], [.5, -.06, .16], [-.06, .12, .1]]) { const e = Math.hypot(X - a, Y - b) / q; if (e < 1) c = -.14 + (X - a + Y - b) / q * .1; else if (e < 1.25) c = .08; } return .62 - d ** 3 * .22 - (n > .54 ? .17 : 0) + (m - .5) * .22 + c - (X + Y) * .08; }));
}
/** 交差する2本の斬撃 */
export function crossed(g, x, y, t, { len = 50, w = 5, ramp = RAMP.cut, a = 45 }) { for (const [d, q] of [[a, 0], [180 - a, .14]]) { const C = Math.cos(d * RAD), D = Math.sin(d * RAD), u = clamp(t * 1.3 - q), h = ease.out3(clamp(u * 3)), f = ease.in(clamp(u * 1.5 - .5)); for (const [m, c] of [[2.2, 3], [1.5, 2], [.8, 0]]) for (let i = 0; i <= len; i++) { const p = i / len; if (p > h || p < f) continue; const v = Math.sin(Math.PI * p) * w * m * .6 * (1 - f * .7); if (v > .3) dot(g, x + C * (p - .5) * len, y + D * (p - .5) * len, v, ramp[c]); } } }
