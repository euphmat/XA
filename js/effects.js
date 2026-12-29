// 戦闘の効果の絵。座標は画面基準（320×180）。描画先は4倍の細かさを持つため、1/4 画素の単位で滑らかに動く。
// t は効果の進み（0〜1）、s は経過時間（ミリ秒）
import { noise } from './gfx.js';
import { ELEMENT } from './elements.js';
import { paint, fbm, tones, lit, aimed } from './paint.js';

/** 属性や用途ごとの色。明るい順 */
export const RAMP = {
  ...Object.fromEntries(Object.entries(ELEMENT).map(([k, e]) => [k, e.ramp])), // 属性の色は elements.js
  heal: ['#fbffe8', '#d8ffb0', '#8fe06a', '#3f9a4c'],
  guard: ['#ffffff', '#dbe8ff', '#8fb0f0', '#4f6cc0'], poison: ['#f6dcff', '#d08cf0', '#9a4fc4', '#5a2a80'],
  holy: ['#ffffff', '#fffbe0', '#ffe39a', '#e0a955'], dust: ['#d9d3b4', '#a8a583', '#6f7a62', '#46543f'],
  stone: ['#e6efe0', '#a4b2a8', '#747f8a', '#4b5166'], scale: ['#fff3c0', '#e6b8ff', '#a86cd0', '#5a2a80'], jade: ['#ffffff', '#c8ffe0', '#5fe0a8', '#1f8a6a'],
  gold: ['#ffffff', '#fff3b0', '#ffc850', '#b8701c'], pink: ['#ffffff', '#ffe0ec', '#ff9cc0', '#c04878'], blood: ['#ffe0d0', '#ff8a6a', '#d8302c', '#6a1428'], acid: ['#fbffd0', '#d8f860', '#8cc82c', '#3c6a1c'],
  storm: ['#8a80b0', '#5c5484', '#3a3460', '#221e40'], sky: ['#ffffff', '#cfe8ff', '#7ca8ff', '#3c58b8'], nether: ['#f8d0ff', '#c050d8', '#6a2098', '#280c48'],
  ghost: ['#ffffff', '#c8f0ff', '#6aa8ff', '#4a50d0', '#241a68'], moon: ['#ffffff', '#dff0ff', '#8cc4ff', '#4a5cc8'], amber: ['#fffbe0', '#ffe08a', '#ffb030', '#b85a10'],
  wood: ['#d8b078', '#9a6c40', '#6a4428', '#3a2418'], leaf: ['#f0ffc0', '#a8d860', '#5c9a3c', '#2a5a2c'], autumn: ['#ffe07a', '#ff9a3c', '#d8482c', '#7a2020'], mud: ['#c8a878', '#8a6a48', '#5e4430', '#3a2a20'],
};
export const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * clamp(t);
export const quarter = (v) => Math.round(v * 4) / 4;
export const ease = { in: (t) => t * t, in3: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 2, out3: (t) => 1 - (1 - t) ** 3, both: (t) => (t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2), line: (t) => t, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };

export function dot(g, x, y, s, k) { g.fillStyle = k; g.fillRect(quarter(x - s / 2), quarter(y - s / 2), s, s); }
export function disc(g, x, y, r, k) { g.fillStyle = k; if (r < 1.5) { g.fillRect(quarter(x - r), quarter(y - r * .55), quarter(r * 2) || .25, quarter(r * 1.1) || .25); g.fillRect(quarter(x - r * .55), quarter(y - r), quarter(r * 1.1) || .25, quarter(r * 2) || .25); return; } const X = quarter(x), Y = quarter(y); for (let j = Math.ceil(-r * 2) / 2; j <= r; j += .5) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j + .25) ** 2)) * 2) / 2; if (w) g.fillRect(X - w, Y + j, w * 2, .5); } }
/** 線を、等間隔の点で描く */
export function line(g, x0, y0, x1, y1, w, k) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, w * .5))); g.fillStyle = k; for (let i = 0; i <= n; i++) g.fillRect(quarter(x0 + (x1 - x0) * i / n - w / 2), quarter(y0 + (y1 - y0) * i / n - w / 2), w, w); }

/* ---- 光。中心から滑らかに弱まる円を、加算で重ねる ---- */
const glows = {};
export function glow(g, x, y, r, color, alpha = 1) {
  if (alpha <= 0 || r <= 0) return; let c = glows[color];
  if (!c) { c = glows[color] = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), f = q.createRadialGradient(64, 64, 0, 64, 64, 63); for (const [p, a] of [[0, 'c0'], [.12, '94'], [.28, '5c'], [.48, '2e'], [.7, '12'], [.86, '05'], [1, '00']]) f.addColorStop(p, color + a); q.fillStyle = f; q.fillRect(0, 0, 128, 128); }
  const o = g.globalCompositeOperation, a = g.globalAlpha, m = g.imageSmoothingEnabled; g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.globalAlpha = a * clamp(alpha); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = o; g.globalAlpha = a; g.imageSmoothingEnabled = m;
}

/* ---- 共通の部品 ---- */
/** 2点の間を結ぶ、折れ曲がった線。中点を繰り返しずらして作成する */
export function jag(x0, y0, x1, y1, amp, seed) { let P = [[x0, y0], [x1, y1]], q = 1; const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1); for (let l = L, a = amp; l > 5; l /= 2, a *= .56) { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const d = (noise(q++, seed) - .5) * 2 * a; o.push([(P[i - 1][0] + P[i][0]) / 2 + nx * d, (P[i - 1][1] + P[i][1]) / 2 + ny * d], P[i]); } P = o; } return P; }
/** 稲妻のように光る線。先端へ向かって細くなる */
export function streak(g, P, w, ramp) { const n = P.length - 1, W = (i) => w * (1 - i / n * .45), run = (m, c, plus) => { g.fillStyle = ramp[c]; for (let i = 0; i < n; i++) line(g, ...P[i], ...P[i + 1], Math.max(.25, W(i) * m + plus), ramp[c]); }, a = g.globalAlpha; g.globalAlpha = a * .3; run(1.6, 3, 2); g.globalAlpha = a * .75; run(1, 2, .75); g.globalAlpha = a; run(.62, 1, .25); run(.3, 0, .1); }
/** 陰影のある煙の塊。P は [中心からの x, y, 半径] の並び、thin は消えかけの度合い（0〜1） */
export function puffs(g, x, y, P, table, s, thin = 0, dim = 0) {
  if (!P.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b, r] of P) { x0 = Math.min(x0, a - r - 2); x1 = Math.max(x1, a + r + 2); y0 = Math.min(y0, b - r - 2); y1 = Math.max(y1, b + r + 2); }
  paint(g, x + x0, y + y0, x1 - x0, y1 - y0, table, (u, v) => {
    const p0 = u + x0, q0 = v + y0, X = p0 + (fbm(p0 * .16 + 7, q0 * .16 + s / 800) - .5) * 5, Y = q0 + (fbm(p0 * .16, q0 * .16 + s / 900 + 30) - .5) * 5; let z = 0, l = 0; for (const [a, b, r] of P) { const p = (X - a) / r, q = (Y - b) / r, e = 1 - p * p - q * q; if (e > 0) { const h = Math.sqrt(e) * r; if (h > z) { z = h; l = .52 - p * .24 - q * .38 + e * .10; } } }
    if (!z) return 0; const n = fbm(X * .13 + s / 1500, Y * .13 + s / 700); return clamp(z / 2.2) * (dim ? l * .62 + .12 - dim + (n - .5) * .5 : l + (n - .5) * .62) + .05 - thin * (1.35 - n) * .8;
  });
}
const sigils = {};
/** 魔法陣の模様。[外側の輪, 内側の星] の2枚。ramp ごとに1回だけ作成する */
function sigil(ramp) {
  return (sigils[ramp] ||= [0, 1].map((inner) => { const n = 192, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.translate(n / 2, n / 2); q.lineCap = 'round'; const R = n / 2 - 6, loop = (r, w, k) => { q.lineWidth = w; q.strokeStyle = k; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke(); }, seg = (l, w, k) => { q.lineWidth = w; q.strokeStyle = k; q.beginPath(); l.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); q.stroke(); }, at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    if (inner) { loop(R, 8, ramp[3]); loop(R, 3.5, ramp[1]); for (const o of [0, 1]) { const T = [0, 1, 2, 3].map((i) => at((i % 3) / 3 * TAU + o * TAU / 6, R)); seg(T, 8, ramp[3]); seg(T, 4, ramp[2]); } loop(R * .34, 6, ramp[2]); loop(R * .34, 2.5, ramp[1]); for (let i = 0; i < 6; i++) { const [a, b] = at(i / 6 * TAU, R); q.fillStyle = ramp[0]; q.beginPath(); q.arc(a, b, 7, 0, TAU); q.fill(); } return c; }
    loop(R, 8, ramp[3]); loop(R, 5, ramp[2]); loop(R, 2, ramp[0]); loop(R * .79, 5, ramp[3]); loop(R * .79, 2.5, ramp[1]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; q.save(); q.rotate(a); q.translate(0, -R * .895); for (const [w, k] of [[5, ramp[3]], [2.4, ramp[1]]]) { q.lineWidth = w; q.strokeStyle = k; q.beginPath(); for (let j = 0; j < 3; j++) { const u = (noise(i, j) - .5) * 8, v = (noise(i, j + 4) - .5) * 10, p = (noise(i, j + 8) - .5) * 8; q.moveTo(u, -5 + v * .3); q.lineTo(p, 5 - v * .2); } q.stroke(); } q.restore(); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; seg([at(a, R * .79), at(a, R * 1.03)], 8, ramp[1]); } return c; }));
}

/* ---- 斬撃と打撃 ---- */
/** 三日月形の軌跡。from から to（度。0=右、-90=上）へ振り抜く */
export function arc(g, x, y, t, { r = 22, from = -70, to = -250, w = 8, ramp = RAMP.cut, flat = 1, turn = 0 }) {
  const head = mix(from, to, ease.out(clamp(t * 1.9))), tail = mix(from, to, ease.both(clamp(t * 1.5 - .45))), span = Math.abs(head - tail), dir = Math.sign(to - from), c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  if (span < 2) return; const R = r + 2, mid = tail + (head - tail) / 2, W = w * 1.25, a0 = Math.min(1, span / 40);
  { const a = head * RAD, u = Math.cos(a) * (r - w * .3), v = Math.sin(a) * (r - w * .3) * flat; glow(g, x + u * c - v * s, y + u * s + v * c, w * 1.6, ramp[1], .55 * a0); glow(g, x, y, r * 1.5, ramp[2], .22 * a0); }
  paint(g, x - R, y - R, R * 2, R * 2, tones(ramp, { steps: 9, fade: .42 }), (px, py) => {
    const i = px - R, j = py - R, u = i * c + j * s, v = (j * c - i * s) / flat, d2 = u * u + v * v; if (d2 > (r + 1.5) ** 2 || d2 < (r - W) ** 2) return 0;
    const d = Math.sqrt(d2); let a = Math.atan2(v, u) / RAD; while (a - mid > 180) a -= 360; while (a - mid < -180) a += 360;
    const p = (a - tail) * dir / span; if (p < -.03 || p > 1.03) return 0;
    const thick = W * Math.sin(Math.PI * Math.min(1, clamp(p) * .72 + .05)) ** .8, e = (r - d) / thick; if (e > 1.05) return 0; if (e < 0) return .34 * (1 + e * thick / 1.5) * clamp(p * 1.4);
    const n = fbm(a * .035 + r, d * .8), blade = Math.max(0, 1 - Math.abs(e - .13) * 5.5), body = (1 - e) ** .9 * (.34 + .55 * p) * (.45 + n * 1.05);
    return Math.max(blade * (.55 + .45 * p), body + blade * .2) * clamp(p * 3.2) * (p > .9 ? 1.15 : 1);
  });
}
/** 切り口の閃き。角度 a の直線が一瞬で走る */
export function cut(g, x, y, t, { a = 125, len = 44, w = 3, ramp = RAMP.cut }) {
  const h = ease.out3(clamp(t * 2.6)), k = ease.in(clamp(t * 1.5 - .5)); if (k >= 1) return; const W = w * 1.7 + 2.5, A = a * RAD, m = h - .5;
  glow(g, x, y, len * .62, ramp[2], .5 * (1 - k)); glow(g, x + Math.cos(A) * m * len, y + Math.sin(A) * m * len, w * 4.5, ramp[1], .8 * (1 - clamp(t * 2.2 - .7)));
  aimed(g, x, y, A, () => paint(g, -len / 2, -W, len, W * 2, tones(ramp, { steps: 8, fade: .5 }), (u, v) => { const p = u / len; if (p > h || p < k) return 0; const q = Math.sin(Math.PI * p) ** .8 * w * .62 * (1 - k * .75) + .15, o = Math.abs(v - W); return o < q ? 1 - o / q * .18 : .72 * (1 - (o - q) / (q * 1.5 + .8)) * (.55 + .75 * fbm(u * .12, v * .7)); }));
}
/** 突き。横一直線の光 */
export function thrust(g, x, y, t, { len = 38, ramp = RAMP.cut }) {
  const k = clamp(t * 1.3 - .3), h = ease.out3(clamp(t * 3)), X = x - len * .6, W = 6; glow(g, x - len * .1, y, len * .55, ramp[2], .5 * (1 - k)); glow(g, x + len * (.4 - h), y, 11, ramp[1], .8 * (1 - k));
  paint(g, X, y - W, len, W * 2, tones(ramp, { steps: 8, fade: .5 }), (u, v) => { const p = 1 - u / len; if (p > h || p < k) return 0; const q = 2 * (1 - p) ** .8 * (1 - k) + .35, o = Math.abs(v - W); return o < q ? 1 - o / q * .15 : .7 * (1 - (o - q) / (q * 1.4 + 1)) * (.4 + fbm(u * .1 + t * 8, v * .9)); });
  for (const [q, z] of [[.34, 7], [.58, 5]]) { const b = clamp(h * 1.4 - q) * 1.6; if (b > 0 && b < 1) { g.fillStyle = ramp[1]; const X = x + len * (.4 - q), R = z * b; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.fillRect(quarter(X + Math.cos(a) * R * .3), quarter(y + Math.sin(a) * R), .5, .5 + (1 - b)); } } }
}
/** 打撃の星形 */
export function star(g, x, y, t, { r = 15, ramp = RAMP.bash, points = 8, turn = .2 }) {
  const R = r * 1.12 * ease.out3(clamp(t * 3)), hole = r * ease.in(clamp(t * 1.4 - .25)); if (hole > R) return; const B = Math.ceil(R) + 1, k = 1 - clamp(t * 1.5 - .5); glow(g, x, y, r * 1.9, ramp[2], .7 * k); glow(g, x, y, r * .9, ramp[0], .6 * k);
  paint(g, x - B, y - B, B * 2, B * 2, tones(ramp, { steps: 9, fade: .36 }), (px, py) => { const i = px - B, j = py - B, d = Math.hypot(i, j); if (d > R || d < hole) return 0; const a = Math.atan2(j, i) + turn, c = Math.abs(Math.cos(a * points / 2)), l = Math.floor(a * points / TAU + 40.5), e = R * (.30 + .70 * c ** 7 * (l % 2 ? .72 : 1)), v = d / e; return v > 1 ? 0 : (1 - v) ** .55 * 1.12 - (1 - k) * .3 * fbm(i * .2, j * .2); });
}
/** 広がる輪。flat を小さくすると地面の衝撃波になる */
export function ring(g, x, y, t, { r = 24, w = 3, flat = 1, ramp = RAMP.bash }) {
  const R = mix(3, r, ease.out(t)), W = Math.max(.5, w * (1 - t)), T = W * 2.6 + R * .10 * (1 - t), X = R + 2, Y = R * flat + 2, gone = clamp(t * 1.7 - .7), lo = Math.max(0, R - T) ** 2, hi = (R + 1.5) ** 2; if (R < 1) return;
  if (t < .8) glow(g, x, y, R * 1.35, ramp[2], .28 * (1 - t));
  paint(g, x - X, y - Y, X * 2, Y * 2, tones(ramp, { steps: 8, fade: .5, top: .95 }), (px, py) => { const u = px - X, v = (py - Y) / flat, q = u * u + v * v; if (q > hi || q < lo) return 0; const d = Math.sqrt(q), o = R - d, n = fbm(u * .16 + 3, v * .16 + 9); let a = o < 0 ? .8 * (1 + o / 1.5) : o < W ? 1 - o / W * .25 : .62 * (1 - (o - W) / (T - W)) * (.3 + n); a *= 1 - t * .35; return gone ? a - Math.max(0, gone * 1.5 - n) : a; });
}
/** 会心の放射線 */
export function rays(g, x, y, t, { ramp = RAMP.volt, r = 34 }) {
  const m = tones(ramp, { steps: 8, fade: .5 }), f = 1 - clamp(t * 1.8 - .5); glow(g, x, y, r * 1.2, ramp[2], .6 * f); glow(g, x, y, r * .5, ramp[0], .6 * f);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + noise(i) * .4, b = r * (.55 + noise(i, 2) * .6), h = ease.out3(clamp(t * 2)), k = ease.in(clamp(t * 1.4 - .3)); if (k >= h) continue; const u0 = mix(7, b, k), L = mix(7, b, h) - u0, W = i % 2 ? 1.6 : 2.6; if (L > 1) aimed(g, x, y, a, () => paint(g, u0, -W, L, W * 2, m, (u, v) => { const p = u / L, q = W * Math.sin(Math.PI * p ** .6) + .2; return 1.1 * (1 - Math.abs(v - W) / q); })); }
}
/** 上下から噛み合う牙 */
export function fangs(g, x, y, t, { ramp = RAMP.bash, size = 1 }) {
  const gap = 15 * size * (1 - ease.in(clamp(t / .34))) + (t > .5 ? (t - .5) * 5 : 0); if (t > .78) return;
  for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const X = x + (i - 2) * 4.5 * size, h = (i % 2 ? 6 : 9) * size; for (let k = 0; k < h; k++) { const w = Math.max(1, (1 - k / h) * 4.5 * size), Y = y + d * (gap + h * .6 - k); g.fillStyle = '#17121f'; g.fillRect(quarter(X - w / 2 - .75), quarter(Y), w + 1.5, 1); } for (let k = 0; k < h - 1; k++) { const w = Math.max(.75, (1 - k / h) * 4 * size), Y = y + d * (gap + h * .6 - k); g.fillStyle = k < h * .4 ? ramp[1] : ramp[0]; g.fillRect(quarter(X - w / 2), quarter(Y), w, 1); } }
}

/* ---- 術 ---- */
/** 足元の陣。回転する目盛り付きの楕円 */
export function circle(g, x, y, t, { ramp = RAMP.guard, r = 16 }, s) {
  const k = ease.out(clamp(t * 4)) * (t > .85 ? (1 - t) / .15 : 1), R = r * k * 1.12; if (R < 2) return; const c = sigil(ramp), a = g.globalAlpha, m = g.imageSmoothingEnabled;
  glow(g, x, y, R * 1.5, ramp[2], .3 * k); g.imageSmoothingEnabled = true; for (const [q, v, z, o] of [[0, 1, 1, .95], [1, -1.5, .69, .9]]) { g.save(); g.translate(x, y); g.scale(1, .34); g.rotate(s / 1500 * v); g.globalAlpha = a * o * k; g.drawImage(c[q], -R * z, -R * z, R * z * 2, R * z * 2); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .35 * k; g.drawImage(c[q], -R * z, -R * z, R * z * 2, R * z * 2); g.restore(); } g.imageSmoothingEnabled = m;
  const H = R * .8 + 4; lit(g, () => paint(g, x - R, y - H, R * 2, H, tones(ramp, { steps: 8, fade: 1, top: .55 }), (u, v) => { const q = (u - R) / R, e = 1 - q * q; if (e <= 0) return 0; const up = (H - v) / H, w = Math.sqrt(e) * .34 * R / H; return up < w * .5 ? 0 : clamp(.62 - up) * k * (.25 + 1.1 * fbm(Math.asin(q) * 3.2 + s / 900, s / 1400)) * (.5 + .5 * Math.abs(q)); }));
}
/** 手元に育つ光の玉 */
export function orb(g, x, y, t, { ramp = RAMP.fire, r = 5 }, s) {
  const R = r * ease.back(clamp(t)) + Math.sin(s / 45) * .3; if (R < .4) return; const B = R * 1.9 + 1, a = s / 260; glow(g, x, y, R * 4.4, ramp[2], .75); glow(g, x, y, R * 2, ramp[1], .5);
  paint(g, x - B, y - B, B * 2, B * 2, tones(ramp, { steps: 10, fade: .4 }), (px, py) => { const u = (px - B) / R, v = (py - B) / R, d = Math.sqrt(u * u + v * v); if (d > 1.8) return 0; const n = fbm(u * .8 + a * 1.4 - v * .5, v * .8 - a + 5); return d < 1 ? 1.15 - d * .42 - (1 - n) * .42 * d + (u + v < -.5 ? .12 : 0) : .72 * n * (1.8 - d) / .8 * 1.25 - .1; });
}
/** 火柱 */
export function flame(g, x, y, t, { h = 40, w = 12, ramp = RAMP.fire, lit: k0 = .75 }, s) {
  const k = ease.out(clamp(t * 4)) * (1 - ease.in(clamp(t * 1.9 - .9))), H = h * k * 1.18, B = w * 1.35 + 3, q = x * .037; if (H < 1) return; glow(g, x, y - H * .4, H * .85 + 8, ramp[3], k0 * k); glow(g, x, y - 2, w * 2.2, ramp[2], .5 * k0 * k);
  paint(g, x - B, y - H, B * 2, H + 3, tones(ramp, { steps: 9, fade: .3 }), (u, v) => {
    const p = (H - v) / H, up = clamp(p), sway = (fbm(q + up * .9 - s / 420, 3.3) - .5) * 12 * up, X = (u - B - sway) / w, n = fbm(X * 1.15 + q * 7, up * (.8 + H / 26) + s / 170), n2 = fbm(X * 2.6 + 8, up * (2 + H / 14) + s / 95);
    const W = p < 0 ? Math.sqrt(Math.max(0, 1 - (v - H) ** 2 / 9)) : (1 - up) ** .7 * .62 + .38 * (1 - up * up), e = 1 - Math.abs(X) / (W + .02); if (e <= 0) return 0;
    return clamp(e * 1.05) * (.90 - up * .24) + (n - .5) * (.62 + up * 1.4) + (n2 - .5) * (.26 + up * .5) - up * .42 - .03;
  });
  for (let i = 0; i < 5; i++) { const u = (s / 520 + noise(i, 2)) % 1, X = x + (noise(i, 4) - .5) * w * 1.7 + Math.sin(u * 7 + i) * 2.5; if (k > .3) dot(g, X, y - H * (.35 + u * .95), 1.5 * (1 - u) + .25, ramp[u < .4 ? 0 : u < .75 ? 1 : 2]); }
}
/** 地面から突き出す氷柱。終わり際に砕ける */
export function spikes(g, x, y, t, { h = 30, n = 6, w = 15, ramp = RAMP.ice, thick = 1 }) {
  if (t > .74) return; const rock = thick > 1.5, f = 1 - clamp(t * 7 - 4.2), R0 = rock ? '#241812' : ramp[3]; if (!rock) { glow(g, x, y - h * .4, h * 1.25, ramp[3], .6 / thick); glow(g, x, y - 2, w * 1.7, ramp[1], .35 / thick); }
  const L = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (const i of L) {
    const u = ease.back(clamp(t * 6.5 - i * .22)); if (u <= 0) continue; const c = (i + .5) / n - .5, off = 1 - Math.abs(c) * 1.1, H = h * off * (.75 + noise(i, 7) * .4) * u, tilt = c * .55, W = 3.7 * thick * (.7 + off * .5), X = x + c * 2 * w, base = y + 2 + (i % 2) * 1.5, neck = (rock ? .7 : .62) + noise(i, 3) * .14, bias = .42 + noise(i, 5) * .16;
    for (let j = 0; j < H; j += .5) {
      const p = j / H, v = W * (p < neck ? 1 - p * .28 : (1 - neck * .28) * (1 - (p - neck) / (1 - neck) * (rock ? .8 : 1))) * (rock ? 1 + (fbm(i * 3, j * .22) - .5) * .4 : 1), l = quarter(X + j * tilt - v), R = quarter(v * 2), m = quarter(R * bias), Y = quarter(base - j); if (R < .25) continue; g.fillStyle = R0; g.fillRect(l - .5, Y, R + 1, .5);
      if (rock) { for (let q = 0; q < R; q += .5) { const a = fbm((l - X) * .1 + q * .14 + i * 5, j * .10), e = q < m ? 0 : 1, k = a > .74 ? 0 : a > .45 ? 1 : 2; g.fillStyle = e ? (k ? ramp[3] : ramp[2]) : q < .5 || p > .97 ? ramp[0] : ramp[Math.min(3, k + (p < .3 ? 1 : k ? 0 : 1))]; if (!e && a < .24) g.fillStyle = ramp[3]; g.fillRect(l + q, Y, .5, .5); } continue; }
      g.fillStyle = ramp[1]; g.fillRect(l, Y, m, .5); g.fillStyle = ramp[2]; g.fillRect(l + m, Y, R - m, .5); if (p > neck) { g.fillStyle = ramp[0]; g.fillRect(l, Y, quarter(m * .7) || .25, .5); g.fillStyle = ramp[1]; g.fillRect(l + m, Y, quarter((R - m) * .5), .5); } g.fillStyle = ramp[0]; g.fillRect(l + m - .25, Y, .5, .5); if ((j * 2 + i * 7) % 26 < 3) g.fillRect(l + .25, Y, m * .8, .5);
    }
    if (!rock && u > .9 && noise(i, Math.floor(t * 14)) > .6) { const Y = base - H * .7, Z = X + H * .7 * tilt - W * .3; dot(g, Z, Y, 1, '#ffffff'); g.fillRect(quarter(Z - 2), quarter(Y - .25), 4, .5); g.fillRect(quarter(Z - .25), quarter(Y - 2), .5, 4); }
  }
  paint(g, x - w * 1.5, y - 5, w * 3, 9, tones(rock ? RAMP.dust : ramp, { steps: 6, fade: .9, top: .8 * Math.ceil(f * 8) / 8 + .01 }), (a, b) => { const q = a / w / 1.5 - 1, d = 1 - q * q - ((b - 5) / 4.5) ** 2; return d <= 0 ? 0 : d * (.2 + fbm(a * .14 - t * 1.5, b * .3 + t * 2)) * .9; });
}
/** 落雷。形は短い間隔で変わる */
export function bolt(g, x, y, t, { ramp = RAMP.volt, top = -6, spread = 15, w = 3 }, s) {
  const seed = Math.floor(s / 55), on = t < .32 || (t > .4 && t < .56) || (t > .66 && t < .74), k = on ? (t < .32 ? 1 : .7) : .28 * (1 - t); if (k < .05) return;
  const X0 = x + (noise(seed, 1) - .5) * 26, P = jag(X0, top, x, y, spread * .8, seed), B = []; glow(g, x, y, 36 * k, ramp[3], .6); glow(g, x, y, 14 * k, ramp[1], .5);
  for (let i = 3; i < P.length - 3; i += 1) if (noise(i, seed + 9) > .8) { const [a, b] = P[i], d = noise(i, seed + 5) < .5 ? -1 : 1, l = 12 + noise(i, seed + 6) * 24; B.push(jag(a, b, a + d * l, b + l * .8, 6, seed + i)); }
  streak(g, P, w * k, ramp); for (const b of B) streak(g, b, w * .42 * k, ramp);
  for (let i = 0; i < 7; i++) { const a = (noise(i, seed) - .5) * 52; streak(g, jag(x, y, x + a, y + (noise(i, seed + 2) - .4) * 9, 4, seed + i * 3), .9 * k, ramp); }
}
/** 体を這う電流。麻痺の表示にも使用する */
export function crackle(g, x, y, w, h, seed, ramp = RAMP.volt, n = 2) {
  for (let i = 0; i < n; i++) { const X = x + (noise(seed, i) - .5) * w, Y = y + (noise(seed, i + 20) - .5) * h, a = noise(seed, i + 40) * TAU, l = .5 + noise(seed, i + 60) * .5; streak(g, jag(X, Y, X + Math.cos(a) * w * l, Y + Math.sin(a) * h * l * .8, 5, seed + i), .9, ramp); }
}
/** 立ち上る煙や毒霧 */
export function cloud(g, x, y, t, { r = 15, ramp = RAMP.poison, n = 9 }, s) {
  const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + noise(i) * 2, d = r * ease.out(clamp(t * 1.6)) * (.35 + noise(i, 3) * .65), R = r * .62 * Math.sin(Math.PI * clamp(t * 1.05 + .06)) ** .7 * (.7 + noise(i, 5) * .5); if (R > .6) P.push([Math.cos(a + s / 1400) * d, Math.sin(a + s / 1400) * d * .6 - t * 9, R]); }
  puffs(g, x, y, P, tones(ramp, { steps: 8, fade: .55, top: .92 }), s, clamp(t * 1.8 - .9));
}
/** 空から差す柔らかな光の柱。上に向かって薄くなる */
export function pillar(g, x, y, t, { w = 12, ramp = RAMP.heal }) {
  const k = Math.sin(Math.PI * clamp(t)) ** .6, H = y + 10, W = w * 1.15; if (k < .03) return; glow(g, x, y - 2, w * 2.4 * k, ramp[2], .6 * k);
  lit(g, () => paint(g, x - W, y - H, W * 2, H + 3, tones(ramp, { steps: 12, fade: 1, top: .78 }), (u, v) => { const X = (u - W) / W, up = (H - v) / H, W1 = k * (1 - .18 * clamp(up)), e = 1 - (X / W1) ** 2; if (e <= 0) return 0; if (v > H && (X * X + ((v - H) / 3) ** 2) > .9) return 0; return e ** .8 * k * (.26 + .62 * fbm(X * 2.6 + 4, v * .012 + t * 1.6) + .3 * fbm(X * 7, t * 2.4)) * (1 - clamp(up) * .55) * clamp(v / 44); }));
  g.fillStyle = ramp[0]; for (let i = 0; i < 9; i++) { const u = (t * 1.5 + noise(i, 1)) % 1, q = 1.25 * Math.sin(Math.PI * u) * k; if (q > .3) dot(g, x + (noise(i, 2) - .5) * w * 1.7, y - u * Math.min(H, 62), q, ramp[i % 2]); }
}
/** 六角の障壁 */
export function barrier(g, x, y, t, { ramp = RAMP.guard, r = 15 }, s) {
  const k = ease.back(clamp(t * 4)), fade = t > .7 ? (1 - t) / .3 : 1, R = r * k * 1.08, B = R + 1, a = g.globalAlpha, f = clamp(s / 300 - .25) * 2.6 - 1.3; if (R < 1 || fade <= 0) return; glow(g, x, y, r * 1.8 * k, ramp[2], .5 * fade); g.globalAlpha = a * fade;
  paint(g, x - B * .82, y - B, B * 1.64, B * 2, tones(ramp, { steps: 10, fade: 1 }), (px, py) => { const X = (px / .82 - B) / R, Y = (py - B) / R, d = Math.max(Math.abs(X), Math.abs(X) * .5 + Math.abs(Y) * .866) / .866; if (d > 1) return 0; const e = 1 - d; if (e < 1.1 / R) return 1; const c = 3.1, u = X * c, v = Y * c * 1.1547, q = Math.round(v), o = u - (q & 1) * .5, m = Math.max(Math.abs(o - Math.round(o)), Math.abs(o - Math.round(o)) * .5 + Math.abs(v - q) * .75), l = m > .43 ? .30 : 0, z = Math.abs(X + Y * .5 - f); return .16 + d ** 4 * .42 + l * (.35 + d) + (z < .16 ? .55 * (1 - z / .16) : 0); }); g.globalAlpha = a;
}
/** 光線。(x, y) から (o.x1, o.y1) まで */
export function beam(g, x, y, t, { x1, y1, w = 5, ramp = RAMP.jade, lit: k0 = .9 }, s) {
  const k = ease.out(clamp(t * 6)) * (t > .75 ? (1 - t) / .25 : 1), W = w * k * (1 + .12 * Math.sin(s / 22)); if (W < .4) return; const L = Math.hypot(x1 - x, y1 - y), B = W * 1.7 + 1.5; glow(g, x, y, W * 4, ramp[2], k0); glow(g, x1, y1, W * 6, ramp[2], k0); glow(g, x1, y1, W * 2.6, ramp[0], k0 * .8); for (let i = 1; i < 5; i++) glow(g, mix(x, x1, i / 5), mix(y, y1, i / 5), W * 4.5, ramp[2], .3 * k0);
  aimed(g, x, y, Math.atan2(y1 - y, x1 - x), () => paint(g, -W * .6, -B, L + W, B * 2, tones(ramp, { steps: 10, fade: .5 }), (u, v) => { const o = Math.abs(v - B) / W, e = u < W ? .6 + .4 * u / W : 1; if (o > 1.65) return 0; return Math.exp(-o * o * 2.1) * 1.02 * e + (fbm(u * .055 - s / 130, v * .34) - .5) * (.25 + o * .7) * (o < 1.4 ? 1 : .4); }));
}
/** 回転斬りを包む風 */
export function whirl(g, x, y, t, { ramp = RAMP.cut, r = 24 }, s) {
  const k = ease.out(clamp(t * 5)) * (t > .85 ? (1 - t) / .15 : 1), R = r * k, H = 34, W = R + 3; if (R < 2) return; glow(g, x, y - 2, r * 1.5 * k, ramp[2], .32);
  paint(g, x - W, y - 20, W * 2, H, tones(ramp, { steps: 8, fade: .55 }), (px, py) => { const u = px - W, v = py - 20; let b = 0; for (let n = 0; n < 4; n++) { const q = R * (1 - Math.abs(n - 1) * .17), X = u / q; if (X < -1 || X > 1) continue; const c = Math.sqrt(1 - X * X) * q * .3, cy = 9 - n * 7; for (const d of [-1, 1]) { const a = d > 0 ? Math.acos(X) : -Math.acos(X), z = ((a + s / 46 - n * 1.3) / TAU % 1 + 1) % 1, p = 1 - z, T = 3.6 * (1 - p) ** .7 * (d > 0 ? 1 : .72), o = Math.abs(v - cy - d * c); if (o < T) b = Math.max(b, (1 - o / T) ** .6 * (1.1 - p * 1.05) * (.62 + .6 * fbm(a * 1.6 + s / 90, v * .5 + n)) * (d > 0 ? 1 : .7)); } } return b * k; });
}
/** 風の刃 */
export function gust(g, x, y, t, { ramp = RAMP.scale }) { for (let i = 0; i < 2; i++) { const u = clamp(t * 1.35 - i * .22); if (u > 0 && u < 1) arc(g, x - 9 + u * 18, y + (i ? 6 : -5), .28 + u * .5, { r: 13, from: -75, to: 75, w: 5, ramp, flat: 1.2 }); } }

/* ---- 小物 ---- */
const pic = (rows, pal) => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) { x.fillStyle = pal[k]; x.fillRect(i, j, 1, 1); } })); return c; };
const K = '#17121f', PICS = {
  bottle: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#d08cf0', b: '#9a4fc4' }],
  potion: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#b8f08a', b: '#4fae5c' }],
  rock: [['..kkkk..', '.kwaabk.', 'kwaaabbk', 'kaaabbbk', 'kaabbbbk', '.kbbbbk.', '..kkkk..'], { k: K, w: '#d6dcc0', a: '#a4b2a8', b: '#5f6a78' }],
  shield: [['.....kk.....', '..kkkaakkk..', 'kkwwwaabbbkk', 'kwwaaaabbbbk', 'kwaaaaabbbbk', 'kwaaaaabbbbk', 'kaaaaaabbbbk', 'kaaaaaabbbbk', '.kaaaaabbbk.', '.kaaaaabbbk.', '..kaaaabbk..', '...kaabbk...', '....kkkk....'], { k: K, w: '#dce8ff', a: '#5c86d8', b: '#38589c' }],
  crack: [['.....k......', '..kkkak.kkk.', 'kkwwak.kbbkk', 'kwaaak.kbbbk', 'kaaak.kbbbbk', 'kaaaak.kbbbk', 'kaaak.kbbbbk', 'kaaaak.kbbbk', '.kaak.kbbbk.', '.kaaak.kbbk.', '..kak.kbbk..', '...kak.kk...', '....k.k.....'], { k: K, w: '#ffd8c0', a: '#d86a4c', b: '#8c3a38' }],
  dizzy: [['...k...', '..kwk..', 'kkkakkk', 'kwaaakk', '.kaaak.', 'kakkkak', 'kk...kk'], { k: K, w: '#ffffff', a: '#ffe04a' }],
  notice: [['.kkkk.', 'kwwrrk', 'kwrrrk', 'kwrrrk', '.krrk.', '.krrk.', '..kk..', '.krrk.', '.krrk.', '..kk..'], { k: K, w: '#ffd0b8', r: '#ff5a3c' }],
  poison: [['....k....', '...kwk...', '...kak...', '..kaaak..', '.kwaaabk.', '.kwaaabk.', '.kaaabbk.', '..kbbbk..', '...kkk...'], { k: K, w: '#ffffff', a: '#c878f0', b: '#8038ac' }],
  burn: [['....k....', '...kwk...', '..kwak.k.', '..kaakkak', '.kaaaaaak', 'kaawaaabk', 'kawwwaabk', '.kbwwbbk.', '..kkkkk..'], { k: K, w: '#fff0a0', a: '#ff9a3c', b: '#d83c24' }],
  freeze: [['....k....', '.k.kwk.k.', 'kakwakkak', '.kaawaak.', 'kwwaaawwk', '.kaawaak.', 'kakwakkak', '.k.kwk.k.', '....k....'], { k: K, w: '#ffffff', a: '#8ad8ff' }],
  swallow: [['kk.........', 'kakk.....kk', '.kaakk.kkak', '..kaaakaak.', '...kaaaak..', 'kkkkaaak...', 'waaaaabk...', '.kkwwkaakk.', '...kk.kkaak', '........kkk'], { k: K, w: '#ffffff', a: '#4c78c0', b: '#ff8468' }],
  ether: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#8fd8ff', b: '#3878d8' }],
  elixir: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#fff3b0', b: '#ffb040' }],
  acid: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#e8ff70', b: '#8cc82c' }],
  censer: [['.....k.....', '....kyk....', '...kkkkk...', '..kyaaayk..', '..kakakak..', '.kyaaaaayk.', '.kbaaaaabk.', '..kbaaabk..', '...kkkkk...', '..kb.k.bk..', '..kk.k.kk..'], { k: K, y: '#fff3b0', a: '#f2b84c', b: '#9a5a24' }],
  bleed: [['....k....', '...krk...', '...krk...', '..kwrrk..', '..krrrk..', '.kwrrrRk.', '.krrrrRk.', '..krrRk..', '...kkk...'], { k: K, w: '#ffd0c8', r: '#f03848', R: '#9c1430' }],
  wet: [['..k......', '.kwk..k..', '.kak.kwk.', 'kwaakkak.', 'kaabkwaak', 'kabbkaabk', '.kkkkabbk', '.....kkk.', '.........'], { k: K, w: '#ffffff', a: '#6cb8ff', b: '#2c64c8' }],
  blind: [['..kkkkk..', '.kaaaaak.', 'kaawwwaak', 'kawkbkwak', 'kawbbbwak', 'kkkkkkkkk', '.kbk.kbk.', '.kbk.kbk.', '..k...k..'], { k: K, w: '#d8c8f0', a: '#7a60a8', b: '#38245c' }],
  curse: [['..kkkkk..', '.kaaaaak.', 'kawaaaabk', 'kakkakkbk', 'kakrakrbk', 'kaaakaabk', '.kaaaabk.', '.kakakbk.', '..kkkkk..'], { k: K, w: '#ffffff', a: '#d8a8e8', b: '#8a50a8', r: '#ff4090' }],
  doom: [['.kkkkkkk.', '.kwwwwwk.', '..kyyyk..', '...kyk...', '...kyk...', '..kwywk..', '.kwyyywk.', '.kwwwwwk.', '.kkkkkkk.'], { k: K, w: '#d8ccf0', y: '#c04ce8' }],
  stun: [['...kkkkk.', '..kwaak..', '..kwak...', '.kwaakkk.', '.kaaaaak.', '..kkwak..', '...kwk...', '..kak....', '..kk.....'], { k: K, w: '#ffffff', a: '#ffd84a' }],
};
// 強化と弱体の印（7×7）。上向きと下向きの矢印は、色だけを変える
const UP = ['...k...', '..kwk..', '.kwaak.', 'kwaaaak', 'kkkakkk', '..kak..', '..kkk..'], TINTS = { might: '#ff6a5c', aegis: '#6aa8ff', haste: '#7fe06a', crit: '#ffe04a', evade: '#6fe0c0' };
for (const k in TINTS) { PICS[`up_${k}`] = [UP, { k: K, w: '#ffffff', a: TINTS[k] }]; PICS[`down_${k}`] = [[...UP].reverse(), { k: K, w: '#c0b8d8', a: TINTS[k] }]; }
Object.assign(PICS, {
  up_regen: [['..kkk..', '..kak..', 'kkkakkk', 'kawwaak', 'kkkakkk', '..kak..', '..kkk..'], { k: K, w: '#ffffff', a: '#8fe06a' }], up_charge: [['...k...', '..kak..', 'kkkakkk', 'kaawaak', '.kaaak.', 'kaakaak', 'kkk.kkk'], { k: K, w: '#ffffff', a: '#ffc850' }],
  up_enchant: [['...k...', '..kak..', '.kaak.k', 'kawaakk', 'kawwaak', '.kwwak.', '..kkk..'], { k: K, w: '#fff0a0', a: '#ff7a3c' }], up_counter: [['..kkk..', '.kaaakk', 'kakkkak', 'kak.kkk', 'kakkk..', '.kaaak.', '..kkk..'], { k: K, a: '#ffb648' }],
  up_surge: [['..k.k..', '.kakak.', 'kakwkak', '.kwwwk.', 'kakwkak', '.kakak.', '..k.k..'], { k: K, w: '#ffffff', a: '#ffd84a' }], up_thorn: [['k..k..k', 'kk.k.kk', 'kakakak', '.kaaak.', 'kkaaakk', '.kaaak.', '..kkk..'], { k: K, a: '#e08850' }],
  up_veil: [['kkkkkkk', 'kawwwak', 'kwaaawk', 'kwaaawk', '.kwawk.', '..kwk..', '...k...'], { k: K, w: '#ffffff', a: '#ffd873' }],
  up_deathless: [['.kkkkk.', 'kwwwwwk', 'kwkwkwk', 'kwwwwwk', '.kwkwk.', '.kwwwk.', '..kkk..'], { k: K, w: '#ffe0f0' }], down_mark: [['..kkk..', '.krrrk.', 'krkrkrk', 'krrwrrk', 'krkrkrk', '.krrrk.', '..kkk..'], { k: K, w: '#ffffff', r: '#ff5a5a' }],
});
const pics = {};
export function drawPic(g, name, x, y, turn = 0, scale = 1) {
  const c = pics[name] ||= pic(...PICS[name]); g.save(); g.translate(quarter(x), quarter(y)); if (turn) g.rotate(turn); if (scale !== 1) g.scale(scale, scale); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}
/** 粒。種類ごとの形で描く */
export function grain(g, p, u) {
  const c = p.ramp[Math.min(p.ramp.length - 1, Math.floor(u * p.ramp.length))], s = mix(p.size, p.end ?? p.size * .4, u);
  if (p.kind === 'plus') { const w = Math.max(.75, s / 3); g.fillStyle = c; g.fillRect(quarter(p.x - s / 2), quarter(p.y - w / 2), s, w); g.fillRect(quarter(p.x - w / 2), quarter(p.y - s / 2), w, s); } else if (p.kind === 'leaf') { const a = Math.sin(p.x * .4 + p.y * .23), w = Math.abs(a) * s + .75; g.fillStyle = c; g.fillRect(quarter(p.x - w / 2), quarter(p.y), w, 1); g.fillRect(quarter(p.x - w / 4), quarter(p.y - 1), w / 2, 3); } else if (p.kind === 'bubble') {
    const r = p.size * (u < .15 ? u / .15 : 1); if (u > .86) { for (let i = 0; i < 5; i++) dot(g, p.x + Math.cos(i * 1.26) * (r + 1.5), p.y + Math.sin(i * 1.26) * (r + 1.5), .75, p.ramp[1]); return; } disc(g, p.x, p.y, r + .75, p.ramp[3]); disc(g, p.x, p.y, r, p.ramp[2]); dot(g, p.x - r * .35, p.y - r * .4, Math.max(.75, r * .55), p.ramp[0]);
  } else if (p.kind === 'puff') { const r = p.size * Math.sin(Math.PI * Math.min(1, u * .85 + .15)), a = g.globalAlpha; g.globalAlpha = a * .38 * (1 - u * .5); disc(g, p.x, p.y, r, p.ramp[2]); g.globalAlpha = a * .6 * (1 - u * .6); disc(g, p.x - r * .16, p.y - r * .2, r * .68, p.ramp[1]); disc(g, p.x - r * .3, p.y - r * .36, r * .3, p.ramp[0]); g.globalAlpha = a; } else if (p.kind === 'streak') { const l = p.len * (1 - u), v = Math.hypot(p.vx, p.vy) || 1; line(g, p.x, p.y, p.x - p.vx / v * l, p.y - p.vy / v * l, s, c); } else dot(g, p.x, p.y, Math.max(.5, s), c);
}

/* ---- 数字と短い文字 ---- */
const DIGITS = [
  '.####.|##..##|##..##|##..##|##..##|##..##|##..##|##..##|.####.', '..##..|.###..|####..|..##..|..##..|..##..|..##..|..##..|######', '.####.|##..##|....##|....##|...##.|..##..|.##...|##....|######', '.####.|##..##|....##|....##|..###.|....##|....##|##..##|.####.', '...##.|..###.|.####.|##.##.|##.##.|######|...##.|...##.|...##.',
  '######|##....|##....|#####.|....##|....##|....##|##..##|.####.', '.####.|##..##|##....|#####.|##..##|##..##|##..##|##..##|.####.', '######|##..##|....##|...##.|...##.|..##..|..##..|..##..|..##..', '.####.|##..##|##..##|##..##|.####.|##..##|##..##|##..##|.####.', '.####.|##..##|##..##|##..##|.#####|....##|....##|##..##|.####.',
].map((s) => s.split('|'));
/** 数字と文字の色。[明, 主, 暗]。弱点=赤、耐性=青、会心=黄 */
export const INK = { normal: ['#ffffff', '#f4f8f2', '#c3d2d0'], weak: ['#ffb09a', '#ff4a38', '#d81e24'], resist: ['#bfe6ff', '#4fa0ff', '#2a68e0'], crit: ['#fffde0', '#ffee4a', '#ffd21e'], heal: ['#eaffd8', '#a4f58c', '#4fc464'], poison: ['#f6dcff', '#cf80f4', '#9440cc'], volt: ['#fffbd0', '#ffe04a', '#e09a20'], burn: ['#ffe8b0', '#ff9a3c', '#e2502c'], freeze: ['#ffffff', '#9ce0ff', '#4c98e0'], bleed: ['#ffd0c8', '#ff5a5a', '#c01830'], wet: ['#e8f8ff', '#6cb8ff', '#2c6cd8'], blind: ['#e0d0f8', '#9880c8', '#58448c'], curse: ['#ffd8ff', '#e060e0', '#9020a0'], up: ['#ffffff', '#ffe08a', '#f0a83c'], down: ['#e8d8ff', '#a890e8', '#6c50b8'] };
/** 1画素ずつの配置（on）に、縁取りと濃淡を付けた画像を作成する。rim を渡すと、暗い縁の内側に色の縁を加える */
function ink(w, h, on, tone, rim, dark = 1) {
  const m = (rim ? 1 : 0) + dark, c = document.createElement('canvas'); c.width = w + m * 2; c.height = h + m * 2; const x = c.getContext('2d');
  const grow = (n, k) => { x.fillStyle = k; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.abs(a) + Math.abs(b) < n * 2 || n === 1) x.fillRect(i + m + a, j + m + b, 1, 1); };
  grow(m, '#17121f'); if (rim) grow(1, rim);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) { x.fillStyle = tone[j < h * .3 ? 0 : j < h * .7 ? 1 : 2]; x.fillRect(i + m, j + m, 1, 1); }
  return c;
}
const glyphs = {};
export function digit(n, tone, rim) { return (glyphs[`${n}${tone}${rim}`] ||= ink(6, 9, (i, j) => DIGITS[n][j][i] === '#', INK[tone], rim && INK[rim][2])); }
/** 文字を 16×18 の点の配置に変換する。8倍の大きさで描き、点の中心が最もよく揃う位置で読み取る */
function dots(ch) {
  const N = 8, c = document.createElement('canvas'); c.width = 16 * N + N; c.height = 18 * N + N; const x = c.getContext('2d', { willReadFrequently: true }); x.font = `${16 * N}px DotGothic16, sans-serif`; x.fillText(ch, N / 2, 15 * N);
  const d = x.getImageData(0, 0, c.width, c.height).data, at = (i, j) => d[(j * c.width + i) * 4 + 3] / 255; let best = null;
  for (let oy = 0; oy < N; oy++) for (let ox = 0; ox < N; ox++) { let clear = 0; const m = []; for (let j = 0; j < 18; j++) for (let i = 0; i < 16; i++) { const X = ox + i * N, Y = oy + j * N, v = (at(X + 2, Y + 2) + at(X + 5, Y + 2) + at(X + 2, Y + 5) + at(X + 5, Y + 5)) / 4; clear += Math.abs(v - .5); m.push(v > .5); } if (!best || clear > best.clear) best = { clear, m }; }
  return best.m;
}
/** 画面と同じ書体の短い文字。暗い縁を付ける */
export function word(text, tone) {
  const key = `w${text}${tone}`; if (glyphs[key]) return glyphs[key];
  const cols = [...text].flatMap((ch) => { const m = ch === ' ' ? null : dots(ch), n = /[!-~]/.test(ch) ? 8 : 16; return Array.from({ length: n + 1 }, (_, i) => (m && i < n ? [m, i] : null)); }), r = ink(cols.length - 1, 18, (i, j) => cols[i]?.[0][j * 16 + cols[i][1]], INK[tone], null, 2); // 半角の文字は、幅を半分にして詰める
  if (document.fonts.check('16px DotGothic16')) glyphs[key] = r; return r;
}
