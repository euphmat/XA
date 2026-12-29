// 戦闘の効果の絵。座標は画面基準（320×180）。描画先は4倍の細かさを持つため、1/4 画素の単位で滑らかに動く。
// t は効果の進み（0〜1）、s は経過時間（ミリ秒）
import { noise } from './gfx.js';
import { ELEMENT } from './elements.js';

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
export function disc(g, x, y, r, k) { g.fillStyle = k; for (let j = Math.ceil(-r); j <= r; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); if (w) g.fillRect(quarter(x) - w, quarter(y) + j, w * 2, 1); } }
/** 線を、等間隔の点で描く */
export function line(g, x0, y0, x1, y1, w, k) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(1, w * .5))); g.fillStyle = k; for (let i = 0; i <= n; i++) g.fillRect(quarter(x0 + (x1 - x0) * i / n - w / 2), quarter(y0 + (y1 - y0) * i / n - w / 2), w, w); }

/* ---- 光。段階のある円を、加算で重ねる ---- */
const glows = {};
export function glow(g, x, y, r, color, alpha = 1) {
  if (alpha <= 0 || r <= 0) return;
  const big = r > 48, k = big ? color + '+' : color, n = big ? 192 : 48, m = big ? 9 : 5; let c = glows[k]; // 大きな光は、粗く見えないように細かく描く
  if (!c) { c = glows[k] = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.globalAlpha = 1 / m; for (let i = m; i > 0; i--) disc(q, n / 2, n / 2, i * (n / 2 - 1) / m, color); }
  const o = g.globalCompositeOperation, a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * clamp(alpha); g.drawImage(c, quarter(x - r), quarter(y - r), r * 2, r * 2); g.globalCompositeOperation = o; g.globalAlpha = a;
}

/* ---- 斬撃と打撃 ---- */
/** 三日月形の軌跡。from から to（度。0=右、-90=上）へ振り抜く */
export function arc(g, x, y, t, { r = 22, from = -70, to = -250, w = 8, ramp = RAMP.cut, flat = 1, turn = 0 }) {
  const head = mix(from, to, ease.out(clamp(t * 1.9))), tail = mix(from, to, ease.both(clamp(t * 1.5 - .45))), span = Math.abs(head - tail), dir = Math.sign(to - from), c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  if (span < 2) return;
  const X = quarter(x), Y = quarter(y), R = Math.ceil(r), mid = tail + (head - tail) / 2;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const u = i * c + j * s, v = (j * c - i * s) / flat, d = Math.hypot(u, v); if (d > r || d < r - w) continue;
    let a = Math.atan2(v, u) / RAD; while (a - mid > 180) a -= 360; while (a - mid < -180) a += 360;
    const p = (a - tail) * dir / span; if (p < 0 || p > 1) continue;
    const thick = w * Math.sin(Math.PI * Math.min(1, p * .72 + .06)) ** .8; if (d < r - thick) continue;
    const e = (r - d) / thick; g.fillStyle = ramp[p > .86 || e < .3 ? 0 : e < .62 ? 1 : p < .35 ? 3 : 2]; g.fillRect(X + i, Y + j, 1, 1);
  }
}
/** 切り口の閃き。角度 a の直線が一瞬で走る */
export function cut(g, x, y, t, { a = 125, len = 44, w = 3, ramp = RAMP.cut }) {
  const dx = Math.cos(a * RAD), dy = Math.sin(a * RAD), h = ease.out3(clamp(t * 2.6)), k = ease.in(clamp(t * 1.5 - .5));
  for (const [more, c] of [[2.5, 3], [1.5, 2], [0, 0]]) for (let i = 0; i <= len; i++) { const p = i / len; if (p > h || p < k) continue; const m = Math.sin(Math.PI * p) * w * (1 - k * .7); if (m > .3) dot(g, x + dx * (p - .5) * len, y + dy * (p - .5) * len, m + more, ramp[c]); }
}
/** 突き。横一直線の光 */
export function thrust(g, x, y, t, { len = 38, ramp = RAMP.cut }) { const k = clamp(t * 1.3 - .3), h = ease.out3(clamp(t * 3)); for (let i = 0; i < len; i++) { const p = i / len; if (p > h || p < k) continue; const w = 3.5 * (1 - p) * (1 - k) + .75; g.fillStyle = ramp[p < .5 ? 0 : 1]; g.fillRect(quarter(x + len * .4 - i), quarter(y - w / 2), 1, w); g.fillStyle = ramp[2]; g.fillRect(quarter(x + len * .4 - i), quarter(y - w / 2 - 1), 1, .75); } }
/** 打撃の星形 */
export function star(g, x, y, t, { r = 15, ramp = RAMP.bash, points = 8, turn = .2 }) {
  const R = r * ease.out3(clamp(t * 3)), hole = r * ease.in(clamp(t * 1.4 - .25)); if (hole > R) return;
  for (let j = Math.ceil(-r); j <= r; j++) for (let i = Math.ceil(-r); i <= r; i++) { const d = Math.hypot(i, j), a = Math.atan2(j, i) + turn, e = R * (.42 + .58 * Math.abs(Math.cos(a * points / 2)) ** 5); if (d > e || d < hole) continue; g.fillStyle = ramp[d < e * .5 ? 0 : d < e * .78 ? 1 : 2]; g.fillRect(quarter(x) + i, quarter(y) + j, 1, 1); }
}
/** 広がる輪。flat を小さくすると地面の衝撃波になる */
export function ring(g, x, y, t, { r = 24, w = 3, flat = 1, ramp = RAMP.bash }) {
  const R = mix(3, r, ease.out(t)), W = Math.max(.75, w * (1 - t)), n = Math.ceil(R * 5);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; if (t > .6 && noise(i, 4) < (t - .6) * 2.5) continue; dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R * flat, W, ramp[t < .3 ? 0 : t < .6 ? 1 : 2]); }
}
/** 会心の放射線 */
export function rays(g, x, y, t, { ramp = RAMP.volt, r = 34 }) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + noise(i) * .4, b = r * (.6 + noise(i, 2) * .5), h = ease.out3(clamp(t * 2)), k = ease.in(clamp(t * 1.4 - .3)); if (k >= h) continue; line(g, x + Math.cos(a) * mix(9, b, k), y + Math.sin(a) * mix(9, b, k), x + Math.cos(a) * mix(9, b, h), y + Math.sin(a) * mix(9, b, h), i % 2 ? 1 : 1.75, ramp[i % 3 ? 1 : 0]); } }
/** 上下から噛み合う牙 */
export function fangs(g, x, y, t, { ramp = RAMP.bash, size = 1 }) {
  const gap = 15 * size * (1 - ease.in(clamp(t / .34))) + (t > .5 ? (t - .5) * 5 : 0); if (t > .78) return;
  for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const X = x + (i - 2) * 4.5 * size, h = (i % 2 ? 6 : 9) * size; for (let k = 0; k < h; k++) { const w = Math.max(1, (1 - k / h) * 4.5 * size), Y = y + d * (gap + h * .6 - k); g.fillStyle = '#17121f'; g.fillRect(quarter(X - w / 2 - .75), quarter(Y), w + 1.5, 1); } for (let k = 0; k < h - 1; k++) { const w = Math.max(.75, (1 - k / h) * 4 * size), Y = y + d * (gap + h * .6 - k); g.fillStyle = k < h * .4 ? ramp[1] : ramp[0]; g.fillRect(quarter(X - w / 2), quarter(Y), w, 1); } }
}

/* ---- 術 ---- */
/** 足元の陣。回転する目盛り付きの楕円 */
export function circle(g, x, y, t, { ramp = RAMP.guard, r = 16 }, s) {
  const k = ease.out(clamp(t * 4)) * (t > .85 ? (1 - t) / .15 : 1), R = r * k; if (R < 2) return;
  for (const [q, w, c] of [[1, 1, 1], [.74, .75, 2]]) for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; dot(g, x + Math.cos(a) * R * q, y + Math.sin(a) * R * q * .34, w, ramp[c]); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s / 420, b = a + TAU / 3; line(g, x + Math.cos(a) * R * .74, y + Math.sin(a) * R * .25, x + Math.cos(b) * R * .74, y + Math.sin(b) * R * .25, .75, ramp[2]); dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R * .34, 2, ramp[0]); }
  glow(g, x, y, R * 1.3, ramp[2], .5 * k);
}
/** 手元に育つ光の玉 */
export function orb(g, x, y, t, { ramp = RAMP.fire, r = 5 }, s) { const R = r * ease.back(clamp(t)) + Math.sin(s / 45) * .5; glow(g, x, y, R * 3.4, ramp[2], .8); disc(g, x, y, R + 1, ramp[ramp.length - 2]); disc(g, x, y, R, ramp[1]); disc(g, x - .5, y - .5, R * .55, ramp[0]); }
/** 火柱 */
export function flame(g, x, y, t, { h = 40, w = 12, ramp = RAMP.fire, lit = .75 }, s) {
  const k = ease.out(clamp(t * 4)) * (1 - ease.in(clamp(t * 1.9 - .9))), H = h * k; glow(g, x, y - H * .45, H * .9 + 6, ramp[3], lit * k);
  for (const [q, c] of [[1, 3], [.78, 2], [.52, 1], [.26, 0]]) for (let j = 0; j < H * (.5 + q * .5); j++) { const p = j / (H * (.5 + q * .5)), sway = Math.sin(j * .28 - s / 48) * 2.6 * p + Math.sin(j * .61 - s / 31) * 1.2 * p, W = w * q * k * (1 - p) ** .7 * (1 + .28 * Math.sin(j * .5 - s / 40)); if (W < .4) continue; g.fillStyle = ramp[c]; g.fillRect(quarter(x + sway - W), quarter(y - j), quarter(W * 2) || .5, 1); }
}
/** 地面から突き出す氷柱。終わり際に砕ける */
export function spikes(g, x, y, t, { h = 30, n = 6, w = 15, ramp = RAMP.ice, thick = 1 }) {
  if (t > .74) return; glow(g, x, y - h * .4, h, ramp[3], .5 / thick);
  for (let i = 0; i < n; i++) {
    const u = ease.back(clamp(t * 6.5 - i * .22)); if (u <= 0) continue; const X = x + ((i + .5) / n - .5) * 2 * w, off = 1 - Math.abs((i + .5) / n - .5) * 1.1, H = h * off * (.75 + noise(i, 7) * .4) * u, tilt = ((i + .5) / n - .5) * .42, W = 3.6 * thick * (.7 + off * .5), base = y + 2 + (i % 2) * 2;
    for (let k = 0; k < H; k++) { const p = k / H, v = W * (1 - p) ** .75; if (v < .3) continue; const l = quarter(X + k * tilt - v), Y = quarter(base - k); g.fillStyle = ramp[3]; g.fillRect(l - .5, Y, v * 2 + 1, 1); g.fillStyle = ramp[2]; g.fillRect(l, Y, v * 2, 1); g.fillStyle = ramp[(k + i * 3) % 11 < 3 ? 0 : 1]; g.fillRect(l, Y, Math.max(.5, v * .9), 1); }
  }
}
/** 落雷。形は短い間隔で変わる */
export function bolt(g, x, y, t, { ramp = RAMP.volt, top = -6, spread = 15, w = 3 }, s) {
  const seed = Math.floor(s / 55), on = t < .32 || (t > .4 && t < .56) || (t > .66 && t < .74); if (!on) return; const k = t < .32 ? 1 : .6;
  glow(g, x, y, 34 * k, ramp[3], .9); let X = x + (noise(seed, 1) - .5) * 26, Y = top;
  while (Y < y) { const n = Math.min(y, Y + 7 + noise(Y, seed) * 7), f = clamp((n - top) / (y - top)), m = x + (noise(n, seed + 3) - .5) * spread * (1 - f * f); for (const [q, c] of [[w + 2.5, 3], [w, 2], [w * .45, 0]]) line(g, X, Y, m, n, q * k, ramp[c]); if (noise(n, seed + 9) > .62) { const a = (noise(n, seed + 5) - .5) * 30; line(g, m, n, m + a, n + 12, 1.25, ramp[1]); line(g, m + a, n + 12, m + a * 1.3, n + 19, .75, ramp[2]); } X = m; Y = n; }
  for (let i = 0; i < 7; i++) { const a = (noise(i, seed) - .5) * 46; line(g, x, y, x + a, y + (noise(i, seed + 2) - .4) * 8, 1, ramp[i % 2 ? 1 : 3]); }
}
/** 体を這う電流。麻痺の表示にも使用する */
export function crackle(g, x, y, w, h, seed, ramp = RAMP.volt, n = 2) {
  for (let i = 0; i < n; i++) { let X = x + (noise(seed, i) - .5) * w, Y = y + (noise(seed, i + 20) - .5) * h; for (let k = 0; k < 4; k++) { const a = X + (noise(seed + k, i + 40) - .5) * w * .55, b = Y + (noise(seed + k, i + 60) - .5) * h * .5; line(g, X, Y, a, b, 1.75, ramp[3]); line(g, X, Y, a, b, .75, ramp[k % 2]); X = a; Y = b; } }
}
/** 立ち上る煙や毒霧 */
export function cloud(g, x, y, t, { r = 15, ramp = RAMP.poison, n = 9 }, s) {
  for (const [q, c] of [[1, 3], [.74, 2], [.42, 1]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + noise(i) * 2, d = r * ease.out(clamp(t * 1.6)) * (.35 + noise(i, 3) * .65), R = r * .5 * q * Math.sin(Math.PI * clamp(t * 1.05 + .06)) * (.7 + noise(i, 5) * .5); if (R > .6) disc(g, x + Math.cos(a + s / 1400) * d, y + Math.sin(a + s / 1400) * d * .6 - t * 9, R, ramp[c]); }
}
/** 空から差す柔らかな光の柱。上に向かって薄くなる */
export function pillar(g, x, y, t, { w = 12, ramp = RAMP.heal }) {
  const k = Math.sin(Math.PI * clamp(t)) ** .6, a = g.globalAlpha, o = g.globalCompositeOperation, H = y + 10, n = 10; g.globalCompositeOperation = 'lighter';
  for (const [q, c, al] of [[1, 2, .15], [.66, 2, .17], [.34, 1, .16]]) for (let i = 0; i < n; i++) { g.globalAlpha = a * al * k * (1 - i / n * .75); g.fillStyle = ramp[c]; const v = quarter(y - H * (i + 1) / n), u = quarter(y - H * i / n); g.fillRect(quarter(x - w * q * k), v, quarter(w * 2 * q * k), u - v); }
  g.globalAlpha = a; g.globalCompositeOperation = o; glow(g, x, y - 2, w * 1.6 * k, ramp[2], .5 * k);
}
/** 六角の障壁 */
export function barrier(g, x, y, t, { ramp = RAMP.guard, r = 15 }, s) {
  const k = ease.back(clamp(t * 4)), fade = t > .7 ? (1 - t) / .3 : 1, a = g.globalAlpha, P = [...Array(6)].map((_, i) => [x + Math.cos(i / 6 * TAU + TAU / 12) * r * k * .82, y + Math.sin(i / 6 * TAU + TAU / 12) * r * k]);
  g.globalAlpha = a * fade * .28; g.fillStyle = ramp[2]; g.beginPath(); P.forEach(([u, v], i) => (i ? g.lineTo(u, v) : g.moveTo(u, v))); g.fill(); g.globalAlpha = a * fade;
  P.forEach(([u, v], i) => { const [m, n] = P[(i + 1) % 6]; line(g, u, v, m, n, 1.75, ramp[2]); line(g, u, v, m, n, .75, ramp[0]); });
  const f = clamp(s / 260 - .25); if (f > 0 && f < 1) for (let j = -r * .7; j < r * .7; j++) { const X = x + mix(-r, r, f) - j * .5; if (Math.abs(X - x) < r * .66) { g.fillStyle = ramp[0]; g.fillRect(quarter(X), quarter(y + j), 2.5, 1); } } g.globalAlpha = a;
}
/** 光線。(x, y) から (o.x1, o.y1) まで */
export function beam(g, x, y, t, { x1, y1, w = 5, ramp = RAMP.jade, lit = .9 }, s) { const k = ease.out(clamp(t * 6)) * (t > .75 ? (1 - t) / .25 : 1), W = w * k * (1 + .18 * Math.sin(s / 22)); if (W < .4) return; for (const [q, c] of [[1.7, 3], [1.15, 2], [.7, 1], [.34, 0]]) line(g, x, y, x1, y1, Math.max(.5, W * q), ramp[c]); glow(g, x, y, W * 3, ramp[2], lit); glow(g, x1, y1, W * 4, ramp[2], lit); }
/** 回転斬りを包む風 */
export function whirl(g, x, y, t, { ramp = RAMP.cut, r = 24 }, s) { const k = ease.out(clamp(t * 5)) * (t > .85 ? (1 - t) / .15 : 1); for (let n = 0; n < 4; n++) { const Y = y + 9 - n * 7, R = r * k * (1 - Math.abs(n - 1) * .17); for (let i = 0; i < 54; i++) { const p = i / 54, a = -s / 46 - p * 4.2 + n * 1.3; dot(g, x + Math.cos(a) * R, Y + Math.sin(a) * R * .3, 3 * (1 - p) + .5, ramp[p < .2 ? 0 : p < .5 ? 1 : p < .8 ? 2 : 3]); } } }
/** 風の刃 */
export function gust(g, x, y, t, { ramp = RAMP.scale }) { for (let i = 0; i < 2; i++) { const u = clamp(t * 1.35 - i * .22); if (u > 0 && u < 1) arc(g, x - 9 + u * 18, y + (i ? 6 : -5), .28 + u * .5, { r: 13, from: -75, to: 75, w: 5, ramp, flat: 1.2 }); } }

/* ---- 小物 ---- */
const pic = (rows, pal) => { const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const x = c.getContext('2d'); rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) { x.fillStyle = pal[k]; x.fillRect(i, j, 1, 1); } })); return c; };
const K = '#17121f', PICS = {
  bottle: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#d08cf0', b: '#9a4fc4' }],
  potion: [['..kkk..', '..kyk..', '..kwk..', '.kwaak.', 'kwaabbk', 'kaabbbk', 'kabbbbk', '.kkkkk.'], { k: K, y: '#c98f5a', w: '#ffffff', a: '#b8f08a', b: '#4fae5c' }],
  rock: [['..kkkk..', '.kwaabk.', 'kwaaabbk', 'kaaabbbk', 'kaabbbbk', '.kbbbbk.', '..kkkk..'], { k: K, w: '#d6dcc0', a: '#a4b2a8', b: '#5f6a78' }],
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
  } else if (p.kind === 'puff') disc(g, p.x, p.y, p.size * Math.sin(Math.PI * Math.min(1, u * .85 + .15)), c); else if (p.kind === 'streak') { const l = p.len * (1 - u), v = Math.hypot(p.vx, p.vy) || 1; line(g, p.x, p.y, p.x - p.vx / v * l, p.y - p.vy / v * l, s, c); } else dot(g, p.x, p.y, Math.max(.5, s), c);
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
  const l = [...text].map((ch) => (ch === ' ' ? null : dots(ch))), r = ink(l.length * 17 - 1, 18, (i, j) => i % 17 < 16 && l[Math.floor(i / 17)]?.[j * 16 + i % 17], INK[tone], null, 2);
  if (document.fonts.check('16px DotGothic16')) glyphs[key] = r; return r;
}
