// リーパーなど、闇と魂の技に使用する絵。引数の規則は effects.js と同じ（t は進み具合 0〜1、s は経過時間）
import { RAMP, RAD, TAU, ease, clamp, mix, quarter, dot, disc, glow, line } from './effects.js';
import { noise } from './gfx.js';

const shown = (t, a = 6, b = .8) => ease.out(clamp(t * a)) * (t > b ? (1 - t) / (1 - b) : 1);
const faded = (g, a, draw) => { const o = g.globalAlpha; g.globalAlpha = o * clamp(a); draw(); g.globalAlpha = o; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
export const SOUL = ['#ffffff', '#c8f4ff', '#70b8e8', '#30509c', '#141c48'];
const BONE = ['#fffbea', '#e4d8c0', '#a8947c', '#4a3a40'];

/** 巨大な鎌。(x, y) は柄の握り、a は柄の先が向く角度（度。-90 は真上）。side は刃の付く側（1 か -1） */
export function scythe(g, x, y, t, { len = 90, a = -90, side = -1, ramp = RAMP.dark, blade = .82, hold = false }, s) {
  const k = hold ? 1 : shown(t, 7, .88), C = Math.cos(a * RAD), D = Math.sin(a * RAD), P = (d, o) => [x + C * d - D * o * side, y + D * d + C * o * side], B = len * blade; if (k < .04) return;
  faded(g, k, () => {
    glow(g, ...P(len * .92, B * .4), len * .6, ramp[2], .6); line(g, ...P(-len * .34, 0), ...P(len * 1.02, 0), 5.5, '#120a1c'); line(g, ...P(-len * .33, 0), ...P(len, 0), 3, '#5a4a5c'); line(g, ...P(-len * .33, .8), ...P(len, .8), 1, '#a894a8'); for (const q of [0, .3, .62]) line(g, ...P(len * q, -2.2), ...P(len * q, 2.2), 2, ramp[2]);
    const edge = (w) => { const o = []; for (let i = 0; i <= 14; i++) { const p = i / 14; o.push(P(len * (.98 + .2 * Math.sin(Math.PI * p * .62) - p * p * .46), B * p)); } for (let i = 14; i >= 0; i--) { const p = i / 14; o.push(P(len * (.98 + .2 * Math.sin(Math.PI * p * .62) - p * p * .46) - B * w * Math.sin(Math.PI * (p * .86 + .14)) ** .8, B * p * .97)); } return o; };
    poly(g, edge(.33), '#120a1c'); poly(g, edge(.29), ramp[3]); poly(g, edge(.21), ramp[2]); poly(g, edge(.12), ramp[1]); poly(g, edge(.045), ramp[0]); disc(g, ...P(len * .98, 0), 4.5, '#120a1c'); disc(g, ...P(len * .98, 0), 3, ramp[1]);
    const f = (s / 620) % 1.5; if (f < 1) { const [X, Y] = P(len * (.98 + .2 * Math.sin(Math.PI * f * .62) - f * f * .46), B * f); line(g, X - 5, Y, X + 5, Y, 1, '#ffffff'); line(g, X, Y - 5, X, Y + 5, 1, '#ffffff'); glow(g, X, Y, 9, ramp[1], .9); }
  });
}
/** 死神。外套と髑髏の姿。(x, y) は裾の中央、左を向く */
export function deathgod(g, x, y, t, { h = 120, ramp = RAMP.dark, eye = '#ff5ad0' }, s) {
  const k = shown(t, 2.6, .86), H = h, top = y - H; if (k < .03) return; glow(g, x, y - H * .55, H * .75, ramp[2], .5 * k);
  faded(g, .94 * k, () => {
    for (let j = 0; j < H * .86; j++) { const p = j / (H * .86), w = H * (.4 - .27 * p ** .8) * (1 + .07 * Math.sin(j * .16 - s / 130) * (1 - p)), X = x + Math.sin(j * .05 + s / 260) * 5 * (1 - p), rag = p < .16 ? (noise(Math.floor(j / 2), 3) * .3) : 0, Y = quarter(y - j); g.fillStyle = '#0a0614'; g.fillRect(quarter(X - w - 1), Y, quarter(w * 2 + 2), 1.25); g.fillStyle = '#1c1230'; g.fillRect(quarter(X - w * (1 - rag)), Y, quarter(w * 2 * (1 - rag)), 1.25); for (let n = 0; n < 5; n++) { const q = -.8 + n * .4 + Math.sin(j * .07 + n + s / 340) * .08; g.fillStyle = n % 2 ? '#34224e' : '#120a20'; g.fillRect(quarter(X + w * q), Y, quarter(w * .15), 1.25); } g.fillStyle = ramp[2]; g.fillRect(quarter(X - w), Y, 1.25, 1.25); }
    const cy = top + H * .17, R = H * .135; disc(g, x - H * .02, cy, R * 1.5, '#0a0614'); disc(g, x - H * .02, cy, R * 1.36, '#2a1a42'); disc(g, x - H * .045, cy + R * .1, R * 1.08, '#07040e'); disc(g, x - H * .06, cy, R * .86, BONE[2]); disc(g, x - H * .066, cy - R * .08, R * .78, BONE[1]); disc(g, x - H * .08, cy - R * .24, R * .42, BONE[0]); g.fillStyle = BONE[2]; g.fillRect(quarter(x - H * .06 - R * .5), quarter(cy + R * .6), quarter(R * .9), quarter(R * .42)); g.fillStyle = '#1c0c24'; for (let i = 0; i < 4; i++) g.fillRect(quarter(x - H * .06 - R * .42 + i * R * .24), quarter(cy + R * .62), 1, quarter(R * .34));
    for (const d of [-.4, .28]) { disc(g, x - H * .066 + d * R, cy, R * .24, '#12061c'); glow(g, x - H * .066 + d * R, cy, R * .55, eye, .9); disc(g, x - H * .066 + d * R, cy, R * .1, '#ffffff'); }
  });
}
/** 地面から伸びる亡者の手。(x, y) は地面の中央 */
export function hands(g, x, y, t, { n = 5, h = 34, w = 20, ramp = ['#e0fff0', '#8cd0c0', '#4a7c8c', '#1c2444'] }, s) {
  for (let i = 0; i < n; i++) {
    const q = clamp(t * 3.4 - i * .22), k = ease.back(q) * (t > .76 ? (1 - t) / .24 : 1), H = h * (.7 + noise(i, 2) * .5) * k, X = x + ((i + .5) / n - .5) * 2 * w, Y = y + (i % 2) * 3 - 1, b = Math.sin(s / 150 + i * 1.7) * 3 + ((i + .5) / n - .5) * 9; if (H < 3) continue; let u = X, v = Y; disc(g, X, Y, 4 * k, '#0c0818');
    const P = Array.from({ length: 7 }, (_, j) => { const p = j / 6; return [X + b * p * p, Y - H * .72 * p]; }); for (const [m, c] of [[5, '#0c0818'], [3.5, ramp[2]], [1.5, ramp[1]]]) for (let j = 1; j < 7; j++) line(g, ...P[j - 1], ...P[j], m * (1 - j * .03), c); [u, v] = P[6]; for (const [m, c] of [[1.25, '#0c0818'], [0, ramp[1]]]) disc(g, u, v - 1.5, 3 + m, c);
    for (let f = 0; f < 5; f++) { const a = -2.75 + f * .56 + b * .03, L = (f === 0 || f === 4 ? 4.5 : 7) * (.9 + .16 * Math.sin(s / 90 + f + i)), mx = u + Math.cos(a) * (3 + L * .5), my = v - 1.5 + Math.sin(a) * (3 + L * .5), ex = mx + Math.cos(a + (f < 2 ? .5 : -.5)) * L * .55, ey = my + Math.sin(a + (f < 2 ? .5 : -.5)) * L * .55; for (const [o, c] of [[2.75, '#0c0818'], [1.35, ramp[f % 2 ? 0 : 1]]]) { line(g, u + Math.cos(a) * 2, v - 1.5 + Math.sin(a) * 2, mx, my, o, c); line(g, mx, my, ex, ey, o * .85, c); } }
  }
}
/** 石の墓標。地面から突き上がる */
export function tomb(g, x, y, t, { h = 46, w = 13, cross = false }) {
  const k = ease.back(clamp(t * 4)), f = t > .82 ? (1 - t) / .18 : 1, H = h * k; if (H < 2) return; const [a, b, c, d] = ['#d8dce8', '#98a0b8', '#646c88', '#2c3048'];
  faded(g, f, () => { if (cross) { for (const [o, m] of [['#14101e', 1.5], [c, 0], [b, -1.5]]) { g.fillStyle = o; g.fillRect(quarter(x - w * .22 - m), quarter(y - H - m), quarter(w * .44 + m * 2), quarter(H + m)); g.fillRect(quarter(x - w * .72 - m), quarter(y - H * .74 - m), quarter(w * 1.44 + m * 2), quarter(w * .42 + m * 2)); } return; }
    for (const [o, m] of [['#14101e', 1.5], [c, 0], [b, -1.5]]) { g.fillStyle = o; for (let j = 0; j < H + m; j++) { const q = Math.max(0, (j - H + w) / w), W = (w + m) * (q > 0 ? Math.sqrt(Math.max(0, 1 - q * q)) : 1); if (W > .4) g.fillRect(quarter(x - W), quarter(y - j), quarter(W * 2), 1); } }
    g.fillStyle = a; g.fillRect(quarter(x - w + 2), quarter(y - H * .72), 1.25, quarter(H * .66)); g.fillStyle = d; for (const [q, l] of [[.74, .5], [.6, .8], [.5, .62], [.4, .72]]) g.fillRect(quarter(x - w * l), quarter(y - H * q), quarter(w * l * 2), 1.25); g.fillStyle = '#5c8c4c'; for (let i = 0; i < 6; i++) g.fillRect(quarter(x - w + i * w * .36), quarter(y - 1 - noise(i, 4) * 6), 2.5, quarter(1 + noise(i, 4) * 6)); });
}
/** 冥府の川。y は水面の中央、h は川幅。人魂が流れる */
export function river(g, x, y, t, { h = 56, ramp = ['#c8f4ff', '#5c98c8', '#2c4488', '#141c44'], lamp = ['#e8fdff', '#8cd8ff', '#70d8ff'] }, s) {
  const k = shown(t, 2.6, .86), H = h * k / 2; if (H < 1) return; faded(g, .93, () => { for (let j = -H; j < H; j++) { const p = j / H, q = Math.sin(j * .35 + s / 240) * 4; g.fillStyle = Math.abs(p) > .93 ? ramp[1] : ramp[3]; g.fillRect(-10, quarter(y + j), 340, 1); for (let i = 0; i < 8; i++) { const X = ((i * 47 + j * 13 + noise(i, Math.floor(j / 2)) * 60 - s * (.045 + (i % 3) * .015)) % 350 + 350) % 350 - 14; g.fillStyle = ramp[i % 3 === 0 ? 1 : 2]; g.fillRect(quarter(X + q), quarter(y + j), 8 + (i % 4) * 7, 1); } } });
  for (let i = 0; i < 12; i++) { const X = ((noise(i, 1) * 340 - s * (.04 + noise(i, 2) * .04)) % 340 + 340) % 340 - 10, Y = y + (noise(i, 3) * 1.6 - .8) * H - 3 + Math.sin(s / 190 + i) * 2; glow(g, X, Y, 9, lamp[2], .8 * k); disc(g, X, Y, 1.75, lamp[0]); dot(g, X + 2.5, Y - 1, 1.5, lamp[1]); }
}
/** 渡し舟と、灯火を掲げた渡し守。左へ進む */
export function ferry(g, x, y, t, { size = 1 }, s) {
  const k = shown(t, 5, .88), P = (u, v) => [x + u * size, y + v * size + Math.sin(s / 260) * 1.5]; faded(g, k, () => {
    for (const [m, c] of [[1.5, '#0a0614'], [0, '#4a2c38'], [-2, '#7a4c48']]) poly(g, [P(-34 - m, -9 - m), P(-26, -1), P(26, -1), P(36 + m, -11 - m), P(28 + m, 7 + m), P(-24 - m, 7 + m)], c); line(g, ...P(-31, -6), ...P(32, -6), 1.5, '#c08c68'); for (const [m, c] of [[1.75, '#0a0614'], [0, '#2a1c44']]) { poly(g, [P(4 - 8 - m, 0), P(4 - 4 - m, -25 - m), P(4 + 4 + m, -25 - m), P(4 + 10 + m, 0)], c); disc(g, ...P(3.4, -28), (5.6 + m) * size, c); } disc(g, ...P(1.4, -27.4), 3.4 * size, '#07040e'); dot(g, ...P(0, -28), 1.5, '#8cf0ff'); dot(g, ...P(2.8, -28), 1.5, '#8cf0ff');
    line(g, ...P(15, -40), ...P(23, 14), 2.75, '#0a0614'); line(g, ...P(15, -40), ...P(23, 14), 1.25, '#a87c58'); line(g, ...P(-4, -17), ...P(-20, -22), 2, '#5a4470'); line(g, ...P(-20, -22), ...P(-20, -17), .75, '#c8b890'); }); glow(g, ...P(-20, -13), 24 * size * k * (.9 + .1 * Math.sin(s / 80)), '#70f0e0', 1); faded(g, k, () => { disc(g, ...P(-20, -13), 3.4 * size, '#0a2c34'); disc(g, ...P(-20, -13), 2.6 * size, '#a8fff0'); });
}
/** 両開きの冥府の門。open は開き具合（0〜1） */
export function gate(g, x, y, t, { h = 86, w = 34, open = 0, ramp = RAMP.nether }, s) {
  const k = shown(t, 3.4, .87), rise = (1 - ease.out(clamp(t * 3))) * h * .5, Y0 = y + rise, H = h - rise; glow(g, x, y - h * .5, h * .7, ramp[1], (.3 + open * .5) * k); faded(g, k, () => {
    g.save(); g.beginPath(); g.rect(x - w * 2, y - h * 1.4, w * 4, h * 1.4 + 2); g.clip(); g.fillStyle = '#0c0616'; g.fillRect(quarter(x - w - 5), quarter(Y0 - h), w * 2 + 10, h); for (let i = 0; i < 26; i++) { const q = (s / 500 + noise(i, 4)) % 1, a = noise(i, 5) * TAU, d = (1 - q) * w * open; dot(g, x + Math.cos(a) * d, Y0 - h * .5 + Math.sin(a) * d * 1.2, 1 + q * 2.5, ramp[i % 3 ? 1 : 0]); } if (open > .05) glow(g, x, Y0 - h * .46, w * 1.3 * open, ramp[1], 1);
    for (const d of [-1, 1]) { const W = w * (1 - open * .72), x0 = d < 0 ? x - w : x + w - W; g.fillStyle = '#1c1430'; g.fillRect(quarter(x0), quarter(Y0 - h), quarter(W), h); g.fillStyle = '#3c2c5c'; g.fillRect(quarter(x0 + 1.5), quarter(Y0 - h + 2), quarter(Math.max(.5, W - 3)), h - 3); g.fillStyle = '#5c4888'; for (let j = 0; j < 4; j++) g.fillRect(quarter(x0 + W * .18), quarter(Y0 - h + 7 + j * h * .235), quarter(W * .64), quarter(h * .16)); g.fillStyle = '#241a3c'; for (let j = 0; j < 4; j++) g.fillRect(quarter(x0 + W * .26), quarter(Y0 - h + 9 + j * h * .235), quarter(W * .48), quarter(h * .16 - 4)); disc(g, x0 + (d < 0 ? W - 3.5 : 3.5), Y0 - h * .46, 2, '#ffd86a'); }
    for (const d of [-1, 1]) { const X = x + d * (w + 5); g.fillStyle = '#120a1e'; g.fillRect(quarter(X - 6), quarter(Y0 - h - 5), 12, h + 7); g.fillStyle = '#7c6c98'; g.fillRect(quarter(X - 4.5), quarter(Y0 - h - 3.5), 9, h + 5); g.fillStyle = '#b8a8d0'; g.fillRect(quarter(X - 4.5), quarter(Y0 - h - 3.5), 2.5, h + 5); g.fillStyle = '#4c3c68'; for (let j = 0; j < h; j += 9) g.fillRect(quarter(X - 4.5), quarter(Y0 - j - 2), 9, 1); disc(g, X, Y0 - h - 8, 4.5, '#120a1e'); disc(g, X, Y0 - h - 8, 3.2, ramp[1]); }
    g.fillStyle = '#120a1e'; g.fillRect(quarter(x - w - 14), quarter(Y0 - h - 9), w * 2 + 28, 9); g.fillStyle = '#9484b0'; g.fillRect(quarter(x - w - 12), quarter(Y0 - h - 7.5), w * 2 + 24, 6); g.fillStyle = '#d0c4e4'; g.fillRect(quarter(x - w - 12), quarter(Y0 - h - 7.5), w * 2 + 24, 1.5); disc(g, x, Y0 - h - 10, 7, '#120a1e'); disc(g, x, Y0 - h - 10, 5.6, BONE[1]); for (const d of [-2, 2]) { disc(g, x + d, Y0 - h - 10.5, 1.4, '#120a1e'); dot(g, x + d, Y0 - h - 10.5, 1, ramp[1]); } g.restore();
  });
}
/** 尾を引く人魂 */
export function wisp(g, x, y, t, { size = 1, ramp = SOUL, tail = [1, .2] }, s) { const R = 3.6 * size; glow(g, x, y, R * 3.4, ramp[2], .85); for (const [q, c] of [[1.3, 3], [1, 2], [.6, 1]]) for (let i = 9; i >= 0; i--) disc(g, x + tail[0] * i * 1.7 * size + Math.sin(i * .8 - s / 55) * i * .28, y + tail[1] * i * 1.7 * size + Math.cos(i * .7 - s / 65) * i * .24, R * q * (1 - i / 10), ramp[c]); disc(g, x - R * .15, y - R * .15, R * .42, ramp[0]); }
/** 落ちる断頭台の刃。y は刃の下端、top は枠の上端 */
export function guillotine(g, x, y, t, { h = 96, w = 21, drop = 0, floor }) {
  const k = shown(t, 5, .86), y0 = floor - h, Y = mix(y0 + 15, floor - 7, drop); faded(g, k, () => { for (const d of [-1, 1]) { g.fillStyle = '#120a14'; g.fillRect(quarter(x + d * w - 3.5), quarter(y0), 7, h); g.fillStyle = '#6a4434'; g.fillRect(quarter(x + d * w - 2.25), quarter(y0 + 1), 4.5, h - 1); g.fillStyle = '#a87850'; g.fillRect(quarter(x + d * w - 2.25), quarter(y0 + 1), 1.5, h - 1); } g.fillStyle = '#120a14'; g.fillRect(quarter(x - w - 6), quarter(y0 - 6), w * 2 + 12, 8); g.fillStyle = '#8a5c40'; g.fillRect(quarter(x - w - 5), quarter(y0 - 5), w * 2 + 10, 5.5); g.fillStyle = '#c89468'; g.fillRect(quarter(x - w - 5), quarter(y0 - 5), w * 2 + 10, 1.5); line(g, x, y0, x, Y - 15, 1, '#d8c8a0');
    poly(g, [[x - w + 1, Y - 17], [x + w - 1, Y - 17], [x + w - 1, Y - 4], [x - w + 1, Y + 7]], '#120a14'); poly(g, [[x - w + 2.5, Y - 15.5], [x + w - 2.5, Y - 15.5], [x + w - 2.5, Y - 5], [x - w + 2.5, Y + 5]], '#8c9cbc'); poly(g, [[x - w + 2.5, Y - 1], [x + w - 2.5, Y - 9], [x + w - 2.5, Y - 5], [x - w + 2.5, Y + 5]], '#f0f8ff'); g.fillStyle = '#3a4460'; g.fillRect(quarter(x - w + 2.5), quarter(Y - 15.5), w * 2 - 5, 3); }); glow(g, x, Y, 26, '#a8c8ff', .6 * k);
}
/** 心臓の鼓動。beat は拍の進み（0〜1） */
export function heart(g, x, y, t, { r = 9, ramp = RAMP.blood }, s) { const b = 1 + .22 * Math.max(0, Math.sin(s / 85)) ** 4, R = r * b * shown(t, 5, .85); if (R < 1) return; glow(g, x, y, R * 2.8, ramp[2], .8); for (const [m, c, o] of [[1.18, '#2a0412', 0], [1, ramp[2], 0], [.62, ramp[1], -.12]]) for (let j = -R * 1.1; j <= R * 1.3; j += .75) { const v = j / R; for (const d of [-1, 1]) { const w = v < 0 ? Math.sqrt(Math.max(0, .3 - (v + .32) ** 2 * .9)) * 1.05 : (1 - v / 1.3) * .98, X0 = v < 0 ? d * .5 : d * .02; if (w <= .03) continue; g.fillStyle = c; const a = v < 0 ? X0 - w : d > 0 ? 0 : -w, z = v < 0 ? w * 2 : w; g.fillRect(quarter(x + (a + o) * R * m), quarter(y + j * m), quarter(z * R * m), 1); } } dot(g, x - R * .5, y - R * .5, Math.max(1, R * .24), '#ffffff'); }
