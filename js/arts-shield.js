// 盾兵のスキルで使用する絵。光の大盾、城壁、岩の柱、茨、金剛石の板を描く。(x, y) は、特に記載がない場合、底の中央
import { RAMP, TAU, ease, clamp, mix, glow, line, dot } from './effects.js';
import { paint, tones, fbm } from './paint.js';

const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, quarter = (v) => Math.round(v * 4) / 4;
const hex = (h) => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
/** 一度だけ描いて、以後は使い回す絵。fn(u, v) は、左上からの位置を受け取り、色を返す（なしは透明） */
const pics = new Map();
function baked(key, w, h, fn) {
  let c = pics.get(key); if (c) return c; c = document.createElement('canvas'); c.width = Math.ceil(w * 2); c.height = Math.ceil(h * 2); const g = c.getContext('2d'), d = g.createImageData(c.width, c.height); pics.set(key, c); if (!d) return c;
  const p = new Uint32Array(d.data.buffer), W = c.width, H = c.height; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = fn((i + .5) / 2, (j + .5) / 2); if (o) p[j * W + i] = hex(o); } g.putImageData(d, 0, 0); return c;
}
/** 絵を、地面から k（0〜1）の高さまで出して表示する */
const risen = (g, c, x, y, k, { alpha = 1, a = 0 } = {}) => { const w = c.width / 2, h = c.height / 2, H = Math.round(h * Math.min(1, k) * 2) / 2; if (H < .5) return; const A = g.globalAlpha, m = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = A * alpha; g.save(); g.translate(quarter(x), quarter(y - (k > 1 ? (k - 1) * h : 0))); if (a) g.rotate(a); g.drawImage(c, 0, 0, c.width, H * 2, -w / 2, -H, w, H); g.restore(); g.globalAlpha = A; g.imageSmoothingEnabled = m; };

/** 岩の小面。近い点の組で面を分け、面ごとに明るさを変える。戻り値は [明るさ, 面の境目までの近さ] */
function cells(u, v, seed, size) {
  let a = 9, b = 9, id = 0, dx = 0, dy = 0; const X = u / size, Y = v / size, I = Math.floor(X), J = Math.floor(Y);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = I + i + seed * 13, q = J + j + seed * 7, x = I + i + noise(p, q) - X, y = J + j + noise(q, p + 5) - Y, d = Math.hypot(x, y * 1.15); if (d < a) { b = a; a = d; id = noise(p, q + 3); dx = x; dy = y; } else if (d < b) b = d; }
  return [clamp(.5 + (id - .5) * .7 + dx * .32 + dy * .3), b - a];
}
export const ROCK = ['#fff0cc', '#d8c090', '#a88a64', '#74594a', '#463640', '#201824'], BLACKROCK = ['#ffe0b8', '#c08a68', '#80564c', '#543a40', '#342832', '#181218'], CRYSTAL = ['#ffffff', '#fff2b0', '#f0c860', '#b88038', '#6a4430', '#2c1a20'];
/** 地面から突き出す岩の柱。k は出た割合（0〜1）、tilt は傾き */
export function crag(g, x, y, k, { h = 44, w = 20, seed = 1, tilt = 0, ramp = ROCK, moss = true, alpha = 1 } = {}) {
  if (k <= 0) return; const N = (i) => noise(seed, i), W = w * 1.5, path = (o, l) => (q) => { for (let i = 1; i < l.length; i++) if (q <= l[i][0]) { const [a, b] = l[i - 1], [c, d] = l[i]; return o * mix(b, d, (q - a) / (c - a || 1)); } return 0; };
  const c = baked(`crag|${h | 0}|${w | 0}|${seed}|${ramp[0]}|${moss}`, W, h, (u, v) => {
    // 左右の輪郭は、折れ線の段差で角張らせる
    const q = 1 - v / h, s1 = .38 + N(1) * .16, s2 = .56 + N(2) * .2, m = W / 2 + (N(9) - .5) * w * .34 * q, side = u - m, L = path(w * .5, [[0, 1.12], [s1, .9], [s1 + .03, .66], [.86, .4], [1.01, .06]])(q), R = path(w * .5, [[0, 1.2], [.2, 1], [s2, .82], [s2 + .03, .52], [.93, .3], [1.01, .04]])(q);
    const e = side < 0 ? L + side : R - side; if (e < 0 || q > 1) return null; if (e < .75) return ramp[5]; const [b, d] = cells(u + v * .22, v * .36, seed, Math.max(5, w * .3)), ridge = side - (fbm(v * .09, seed) - .5) * 7, z = clamp(.22 + (b - .5) * .62 + (ridge < 0 ? .36 : .04) + q * .14 - (fbm(u * .28, v * .1 + seed) - .5) * .34); if (d < .035) return ramp[4]; if (e < 1.6 && side < 0) return ramp[0]; if (Math.abs(ridge) < .5 && q > .25) return ramp[1];
    if (moss && q > .5 && z > .5 && fbm(u * .12 + seed * 3, v * .12) > .57) return z > .74 ? '#d0e880' : '#74a83c'; return ramp[Math.min(4, Math.floor((1 - z) * 5))];
  }); risen(g, c, x, y, k, { alpha, a: tilt });
}
/** せり上がる城壁。胸壁と旗を備える。k は出た割合 */
export function rampart(g, x, y, k, { w = 34, h = 46, seed = 1, flag = true, alpha = 1, lit = 0 } = {}, s = 0) {
  if (k <= 0) return; const S = ['#eef2ff', '#b8c4e0', '#8490b4', '#586288', '#363c5c', '#171828'], top = 7; const c = baked(`wall|${w}|${h}|${seed}`, w + 2, h, (u, v) => {
    const X = u - 1, m = X % 11.4; if (v < top && m > 6.2) return null; if (u < .75 || u > w + 1.25 || v < .75 || (v < top && (m < .6 || m > 5.6))) return S[5]; if (v < 1.6 || (v >= top && v < top + 1 && m > 6.2)) return S[0]; if (v > top + 2 && v < top + 3) return S[4];
    const r = Math.floor((v - top) / 5.6), o = (v - top) - r * 5.6, i = Math.floor((X + (r & 1) * 5) / 10), f = (X + (r & 1) * 5) - i * 10; if (o < .8 || f < .8) return S[4]; const b = noise(i + seed * 5, r + 3) * .5 + (1 - X / w) * .34 + (o < 1.6 || f < 1.6 ? .3 : 0) - (o > 4.8 ? .22 : 0) + (fbm(u * .3 + seed, v * .3) - .5) * .35 - (v / h) * .16; if (noise(i + 31, r + seed) > .93 && v > h * .4) return fbm(u * .5, v * .5) > .5 ? '#5a8a5c' : '#3a5c50'; return S[Math.min(4, Math.max(0, Math.round((1 - clamp(b)) * 4)))];
  }); if (lit) glow(g, x, y - h * k * .6, h * .9, '#7ca8ff', lit * alpha); risen(g, c, x, y, k, { alpha });
  if (flag && k > .7) { const A = g.globalAlpha; g.globalAlpha = A * alpha; const Y = y - h * k + 12, H = 23 * clamp((k - .7) / .3); for (let j = 0; j < H; j += .5) { const q = j / 23, d = Math.sin(s / 170 + q * 5 + seed) * 1.6 * q, half = 5.5, cut = q > .8 ? (q - .8) / .2 * 5.5 : 0; for (let i = -half; i < half; i += .5) { if (Math.abs(i) < cut * .98 && q > .8) continue; const e = half - Math.abs(i) < 1, m = Math.abs(i) < .8 && q > .16 && q < .66 || Math.abs(q - .34) < .035 && Math.abs(i) < 3; g.fillStyle = m || e ? '#ffd870' : Math.cos(s / 170 + q * 5 + seed + i * .3) > .2 ? '#4a7cf0' : '#2c4cb0'; g.fillRect(quarter(x + i + d), quarter(Y + j), .5, .5); } } g.fillStyle = '#ffe9a0'; g.fillRect(quarter(x - 7), quarter(Y - 1), 14, 1.25); g.globalAlpha = A; }
}
/** 光で形作る大盾。(x, y) は中央。turn は横向きの割合（1 で正面、0 で真横） */
export function aegis(g, x, y, t, { r = 22, ramp = RAMP.sky, turn = 1, alpha = 1, mark = 'cross', grow = 5 }, s) {
  const k = ease.back(clamp(t * grow)), f = (t > .76 ? (1 - t) / .24 : 1) * alpha, X = Math.max(.12, Math.abs(turn)), w = r * .82 * k * X, h = r * 1.08 * k; if (w < 1 || f <= 0) return; const A = g.globalAlpha; glow(g, x, y, r * 1.9 * k, ramp[2], .55 * f); g.globalAlpha = A * f; const sweep = (s / 520 % 1.7) * 2.6 - 1.3;
  paint(g, x - w - 1, y - h - 1, w * 2 + 2, h * 2 + 2, tones(ramp, { steps: 12, fade: .5, top: .96 }), (px, py) => {
    const u = (px - 1) / w - 1, v = (py - 1) / h - 1, a = Math.abs(u), half = v < .02 ? 1 - .05 * Math.sin(clamp((v + .9) / .9) * Math.PI) : Math.sqrt(Math.max(0, 1 - ((v - .02) / .98) ** 1.85)), roof = -1 + .13 * a * (1.5 - a) + (a > .86 ? (a - .86) * .9 : 0), e = Math.min((half - a) * X, v - roof) * r * .9; if (e < 0) return 0; if (e < 1) return .62; if (e < 2.6) return 1; if (e < 3.6) return .34;
    const q = Math.abs(u * .6 + v - sweep) < .13 ? .34 : 0, c = 3.4, U = u * c, V = v * c * 1.2, z = Math.round(V), o = U - (z & 1) * .5, m = Math.max(Math.abs(o - Math.round(o)), Math.abs(o - Math.round(o)) * .5 + Math.abs(V - z) * .75), n = m > .44 ? .24 : 0, M = mark === 'cross' ? (a < .09 && v > -.62 && v < .56) || (Math.abs(v + .2) < .075 && a < .5) : mark === 'star' ? a + Math.abs(v + .1) * .9 < .42 && a * Math.abs(v + .1) < .012 : 0; if (M) return 1; return .3 + n + q + (u < 0 ? .1 : 0) + (1 - v) * .06;
  }); g.globalAlpha = A;
}
/** しなりながら伸びる茨。a は向き（度）、bend は曲がり */
export function thorn(g, x, y, k, { a = -90, len = 30, w = 3.6, bend = 30, barbs = 4, ramp = ['#fff0c8', '#e0a058', '#8a4a34', '#2a1418'], seed = 1 } = {}) {
  if (k <= 0) return; const L = len * k, P = []; let X = x, Y = y; for (let j = 0; j <= L; j += .5) { const q = j / len, d = (a + bend * q * q + Math.sin(q * 7 + seed) * 5) * TAU / 360, W = w * (1 - (j / L) ** 1.6) + .35; X += Math.cos(d) * .5; Y += Math.sin(d) * .5; P.push([X, Y, W, d, q]); }
  const B = []; for (let i = 1; i <= barbs; i++) { const p = P[Math.floor(P.length * i / (barbs + 1))]; if (p) B.push([p, i % 2 ? 1 : -1]); } const spur = (o, c) => { for (const [[u, v, W, d], e] of B) { const z = d + e * 1.15, l = W * 1.5 + 2.4; for (let j = 0; j < l; j += .5) dot(g, u + Math.cos(z) * (W * .5 + j), v + Math.sin(z) * (W * .5 + j), Math.max(.5, W * .72 * (1 - j / l)) + o, c); } };
  for (const [u, v, W] of P) dot(g, u, v, W + 1.25, ramp[3]); spur(1.25, ramp[3]); for (const [u, v, W] of P) dot(g, u, v, W, ramp[2]); spur(0, ramp[1]); for (const [u, v, W, d] of P) dot(g, u + Math.sin(d) * W * .22 - .2, v - Math.cos(d) * W * .22 - .3, W * .46, ramp[1]); for (const [u, v, W, d, q] of P) if (W > 1.2 && (q * 9 + seed) % 1 < .5 || q > .86) dot(g, u + Math.sin(d) * W * .34, v - Math.cos(d) * W * .34, .5, ramp[0]);
}
/** 金剛石の板。(x, y) は中央、a は傾き、roll は面の回転（輝く面が移る） */
export function facet(g, x, y, r, a = 0, roll = 0, { ramp = CRYSTAL, alpha = 1, flat = .72 } = {}) {
  if (r < .8) return; const V = [[0, -1.15], [.62, -.38], [.5, .5], [0, 1.2], [-.5, .5], [-.62, -.38]], C = Math.cos(a), D = Math.sin(a), P = V.map(([u, v]) => { u *= flat / .72; return [x + (u * C - v * D) * r, y + (u * D + v * C) * r]; }), m = [x - r * .08, y - r * .12], A = g.globalAlpha; g.globalAlpha = A * alpha;
  g.fillStyle = ramp[4]; g.beginPath(); P.forEach(([u, v], i) => { const q = 1 + 1 / r; g[i ? 'lineTo' : 'moveTo'](x + (u - x) * q, y + (v - y) * q); }); g.fill(); P.forEach((p, i) => { const q = P[(i + 1) % 6], b = (Math.sin(i * 1.05 + roll) + 1) / 2; g.fillStyle = ramp[b > .86 ? 0 : b > .56 ? 1 : b > .26 ? 2 : 3]; g.beginPath(); g.moveTo(...m); g.lineTo(...p); g.lineTo(...q); g.fill(); }); line(g, ...P[5], ...P[0], .75, ramp[0]); line(g, ...P[0], ...P[1], .75, ramp[1]); g.globalAlpha = A;
}
/** 足元から半球に広がる守りの膜 */
export function dome(g, x, y, t, { r = 60, h = 1, ramp = RAMP.sky, alpha = 1, grow = 3.4 }, s) {
  const k = ease.out(clamp(t * grow)), f = (t > .72 ? (1 - t) / .28 : 1) * alpha, R = r * k, H = R * h; if (R < 3 || f <= 0) return; const A = g.globalAlpha; g.globalAlpha = A * f; const wave = clamp(t * 2.4 - .35) * 1.7;
  paint(g, x - R, y - H, R * 2, H + 4, tones(ramp, { steps: 10, fade: .7, top: .8 }), (px, py) => { const u = px / R - 1, v = (py - H) / H; if (v > 0) { const q = Math.abs(Math.hypot(u, v * H / 4 * .9) - .98); return q < .03 ? .5 : 0; } const d = Math.hypot(u, v); if (d > 1) return 0; const e = 1 - d, lat = Math.acos(clamp(-v, 0, 1)) * 5.2, z = Math.sqrt(Math.max(.02, 1 - v * v)), lon = Math.asin(clamp(u / z, -1, 1)) * 5.2 + s / 2600, q = Math.round(lat), o = lon - (q & 1) * .5, m = Math.max(Math.abs(o - Math.round(o)), Math.abs(o - Math.round(o)) * .5 + Math.abs(lat - q) * .75), w = Math.abs(-v - wave) < .09 ? .3 : 0; return (e < 1.4 / R ? .9 : e < .1 ? .3 - e : .07) + (m > .455 ? .12 + w : 0) + w * .35; }); g.globalAlpha = A;
}
