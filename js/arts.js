// 上級の技などに使用する、大きな効果の絵。座標と引数の規則は effects.js と同じ
import { noise } from './gfx.js';
import { RAMP, TAU, RAD, ease, clamp, mix, quarter, dot, disc, line, glow, crackle } from './effects.js';

/** 現れて消えるまでの濃さ。a は現れる速さ、b は消え始める時点 */
const shown = (t, a = 6, b = .8) => ease.out(clamp(t * a)) * (t > b ? (1 - t) / (1 - b) : 1);
const faded = (g, a, draw) => { const o = g.globalAlpha; g.globalAlpha = o * clamp(a); draw(); g.globalAlpha = o; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };

/* ---- 剣と衝撃 ---- */
/** 左へ飛ぶ三日月形の斬撃 */
export function crescent(g, x, y, t, { r = 26, w = 12, ramp = RAMP.cut }) {
  glow(g, x - r * .5, y, r * 1.2, ramp[2], .6);
  for (let j = -r; j <= r; j++) { const u = j / r, X = x - Math.sqrt(1 - u * u) * r * .7, W = w * (1 - u * u); if (W < .5) continue; for (const [q, c] of [[1.35, 3], [1, 2], [.66, 1], [.3, 0]]) { g.fillStyle = ramp[c]; g.fillRect(quarter(X), quarter(y + j), quarter(W * q) || .5, 1); } }
}
/** 地割れ。y は地面の高さ。dark を渡すと、割れ目の内側を暗く塗る */
export function crack(g, x, y, t, { len = 60, n = 7, ramp = RAMP.fire, seed = 1, a0 = 0, fan = 360, w = 3 }) {
  const k = ease.out3(clamp(t * 4)), f = t > .7 ? (1 - t) / .3 : 1;
  for (let i = 0; i < n; i++) { let X = x, Y = y; const a = (a0 - fan / 2 + fan * (i + .5) / n) * RAD, L = len * (.6 + noise(i, seed) * .5) * k, m = 7; for (let j = 1; j <= m; j++) { const d = L * j / m, b = a + (noise(i * 9 + j, seed) - .5) * .7, u = x + Math.cos(b) * d, v = y + Math.sin(b) * d * .34, W = w * (1 - j / (m + 1)) * f; line(g, X, Y, u, v, W + 1.5, '#120a14'); line(g, X, Y, u, v, W, ramp[j < 3 ? 1 : 2]); if (j < 4) line(g, X, Y, u, v, W * .4, ramp[0]); X = u; Y = v; } }
  glow(g, x, y, len * .6 * k, ramp[2], .3 * f);
}
/** 回転する光の筋 */
export function sunburst(g, x, y, t, { r = 60, ramp = RAMP.holy, n = 10, alpha = .3 }, s) {
  const k = shown(t, 4, .7), o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; faded(g, alpha * k, () => { for (let i = 0; i < n; i++) { const a = i / n * TAU + s / 1600, R = r * (.7 + .3 * Math.sin(s / 160 + i * 2)) * ease.out(clamp(t * 5)); poly(g, [[x, y], [x + Math.cos(a - .1) * R, y + Math.sin(a - .1) * R], [x + Math.cos(a + .1) * R, y + Math.sin(a + .1) * R]], ramp[i % 2 ? 1 : 2]); } }); g.globalCompositeOperation = o; glow(g, x, y, r * .6 * k, ramp[2], .3);
}
/** 画面を縦に断つ光。y は上端 */
export function rift(g, x, y, t, { w = 9, ramp = RAMP.gold }) {
  const h = ease.in3(clamp(t * 5)) * (150 - y), k = t < .25 ? 1 : Math.max(0, 1 - (t - .25) / .75) ** 1.6, W = w * k; if (W < .3) return;
  for (const [q, c] of [[2.2, 3], [1.4, 2], [.8, 1], [.4, 0]]) { g.fillStyle = ramp[c]; for (let j = -8; j < h - 8; j += 2) { const v = W * q * (1 + .16 * Math.sin(j * .4 + t * 40)); g.fillRect(quarter(x - v / 2), y + j, quarter(v) || .25, 2); } } for (let j = 10; j < h; j += 26) glow(g, x, y + j, W * 3.2, ramp[2], .5);
}
/** 近付く影。上空から落ちる技の予告に使用する */
export function gloom(g, x, y, t, { r = 20 }) { faded(g, .55 * clamp(t * 2), () => { const R = r * ease.out(clamp(t * 1.1)); g.fillStyle = '#04080c'; for (let j = -4; j <= 4; j++) { const w = R * Math.sqrt(1 - (j / 4.6) ** 2); g.fillRect(quarter(x - w), quarter(y + j), quarter(w * 2), 1); } }); }
/** 尾を引く星。a は進む向き */
export function comet(g, x, y, t, { r = 6, a = 130, len = 34, ramp = RAMP.fire, rock = true }, s) {
  const dx = Math.cos(a * RAD), dy = Math.sin(a * RAD); glow(g, x, y, r * 4, ramp[2], .9);
  for (const [q, c] of [[1.5, 3], [1.15, 2], [.75, 1]]) for (let i = 0; i < 16; i++) { const p = i / 16, d = p * len * (.7 + q * .3), sway = Math.sin(i * .9 - s / 30) * 2.5 * p; disc(g, x - dx * d - dy * sway, y - dy * d + dx * sway, r * q * (1 - p) ** 1.2, ramp[c]); }
  if (rock) { disc(g, x, y, r * .8, '#5a2430'); disc(g, x - r * .15, y - r * .2, r * .5, '#a8482c'); dot(g, x + r * .2, y + r * .2, 1.5, '#ffe07a'); } else { disc(g, x, y, r * .8, ramp[1]); disc(g, x, y, r * .45, ramp[0]); }
}
/** 膨らんで弾ける火球 */
export function blast(g, x, y, t, { r = 34, ramp = RAMP.fire, flat = 1 }, s) {
  const k = ease.out3(clamp(t * 3)), R = r * k; glow(g, x, y, r * 2 * (1 - t), ramp[2], .9);
  if (t < .4) for (const [q, c] of [[1, 3], [.86, 2], [.64, 1], [.38, 0]]) disc(g, x, y, R * q * (1 - Math.max(0, t - .25)), ramp[c]);
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + noise(i) * .6, d = R * (.72 + noise(i, 2) * .5), u = clamp(t * 1.5 - noise(i, 5) * .35), q = r * .3 * Math.sin(Math.PI * clamp(u * 1.05 + .08)) * (.6 + noise(i, 3) * .7); if (q > .5) disc(g, x + Math.cos(a) * d, y + (Math.sin(a) * d * flat) - u * 9, q, ramp[Math.min(ramp.length - 1, 1 + Math.floor(u * 4))]); }
}

/* ---- 炎と光 ---- */
/** 炎の鳥。左を向き、上下に広げた翼で羽ばたく */
export function phoenix(g, x, y, t, { size = 1, ramp = RAMP.fire }, s) {
  const k = size * ease.back(clamp(t * 4)), flap = Math.sin(s / 70); if (k < .05) return; glow(g, x + 6 * k, y, 46 * k, ramp[3], .55); glow(g, x, y, 24 * k, ramp[1], .4);
  for (let n = 0; n < 5; n++) { let X = x + 8 * k, Y = y; for (let i = 1; i <= 13; i++) { const v = (n - 2) * (i * .62) + Math.sin(i * .55 - s / 80 + n * .9) * i * .3, u = x + (8 + i * 3) * k, w = y + v * k; line(g, X, Y, u, w, (3 - i * .2) * k, ramp[i < 4 ? 1 : i < 9 ? 2 : 3]); X = u; Y = w; } if (n % 2 === 0) { disc(g, X, Y, 2.4 * k, ramp[3]); disc(g, X, Y, 1.4 * k, ramp[0]); } }
  for (const side of [1, -1]) {
    const span = (side < 0 ? 31 : 24) * (.78 + .22 * flap * side) * k, bone = (q) => [x + (1 - Math.sin(q * 2.3) * 7 + q * q * 17) * k, y + side * span * q], tip = (q, m) => { const [X, Y] = bone(q), a = side * (.12 + q * .75), L = (14 + Math.sin(q * 2.9) * 8) * k * m; return [X, Y, X + Math.cos(a) * L, Y + Math.sin(a) * L]; };
    for (const [m, w, c] of [[1, 3.6, 3], [.8, 2.9, 2], [.52, 2.2, 1]]) for (let i = 0; i <= 9; i++) line(g, ...tip(.08 + i * .102, m), w * k, ramp[c]);
    for (let i = 0; i < 10; i++) line(g, ...bone(i / 10), ...bone((i + 1) / 10), (3.6 - i * .22) * k, ramp[i < 7 ? 0 : 1]);
  }
  line(g, x + 9 * k, y, x - 5 * k, y - k, 7 * k, ramp[2]); line(g, x + 7 * k, y, x - 6 * k, y - k, 4.6 * k, ramp[1]); line(g, x - 5 * k, y - k, x - 13 * k, y - 3 * k, 4 * k, ramp[1]); line(g, x - 3 * k, y - k, x - 12 * k, y - 3 * k, 1.8 * k, ramp[0]);
  for (let i = 0; i < 3; i++) line(g, x - 13 * k, y - 4 * k, x - (6 - i * 2.6) * k, y - (12 - i * 2.4) * k, 1.6 * k, ramp[i === 1 ? 1 : 2]); disc(g, x - 14 * k, y - 3 * k, 3 * k, ramp[1]); disc(g, x - 14.4 * k, y - 3.4 * k, 1.7 * k, ramp[0]); poly(g, [[x - 16 * k, y - 5 * k], [x - 21.5 * k, y - 1.6 * k], [x - 16 * k, y - 1.2 * k]], '#ffc850'); dot(g, x - 15 * k, y - 3.8 * k, Math.max(1, 1.2 * k), '#7a2030');
}
/** 太陽。縁の炎が揺らぐ */
export function sun(g, x, y, t, { r = 30, ramp = RAMP.fire }, s) {
  const R = r * ease.out(clamp(t * 1.5)); if (R < 1) return; glow(g, x, y, R * 3.4, ramp[3], .9); glow(g, x, y, R * 2, ramp[1], .8);
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + s / 2400, h = R * (.2 + .24 * noise(i, Math.floor(s / 70)) + .1 * Math.sin(s / 60 + i * 2)); for (const [q, c] of [[1, 3], [.66, 2], [.36, 1]]) line(g, x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .9, x + Math.cos(a + .1) * (R + h * q), y + Math.sin(a + .1) * (R + h * q), Math.max(1, R * .12 * (1.3 - q * .7)), ramp[c]); }
  disc(g, x, y, R, ramp[2]); disc(g, x, y, R * .92, ramp[1]); for (let i = 0; i < 12; i++) { const a = noise(i, 1) * TAU + s / 1500, d = noise(i, 2) * R * .75; disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .9, R * .12 * (.6 + noise(i, 3)), i % 3 ? '#ffd060' : ramp[0]); } disc(g, x - R * .16, y - R * .2, R * .46, ramp[0]);
}
/** 渦を巻く柱 */
export function tornado(g, x, y, t, { h = 70, r = 20, ramp = RAMP.fire }, s) {
  const k = shown(t, 4, .78), N = Math.floor(h / 3); glow(g, x, y - h * .4, h * .8, ramp[3], .6 * k);
  for (let n = 0; n < N * k; n++) { const p = n / N, R = r * (.22 + p * .85) * k, X = x + Math.sin(s / 120 - n * .28) * (2 + p * 5), Y = y - n * 3; faded(g, .6, () => { g.fillStyle = ramp[3]; g.fillRect(quarter(X - R * .96), Y - 2, quarter(R * 1.92), 3); g.fillStyle = ramp[2]; g.fillRect(quarter(X - R * .6 + Math.sin(s / 60 - n * .7) * R * .3), Y - 2, quarter(R * .9), 3); }); for (let i = 0; i < 26; i++) { const q = i / 26, a = -s / 52 - n * .3 - q * 4.6, front = Math.sin(a) > 0; dot(g, X + Math.cos(a) * R, Y + Math.sin(a) * R * .3, (front ? 3.6 : 2) * (1 - q * .7), ramp[q < .16 ? 0 : q < .4 ? 1 : q < .72 ? 2 : 3]); } }
}

/* ---- 氷 ---- */
/** 左を向いた氷の槍 */
export function lance(g, x, y, t, { len = 34, w = 5, ramp = RAMP.ice }) {
  const L = len * ease.back(clamp(t * 3)); glow(g, x, y, L * .7, ramp[3], .8);
  for (let i = 0; i < L; i++) { const p = i / len, W = w * (p < .42 ? p / .42 : 1 - (p - .42) / .58 * .85), X = quarter(x - L * .5 + i); g.fillStyle = ramp[3]; g.fillRect(X, quarter(y - W - .5), 1, quarter(W * 2 + 1)); g.fillStyle = ramp[1]; g.fillRect(X, quarter(y - W), 1, quarter(W)); g.fillStyle = ramp[2]; g.fillRect(X, quarter(y), 1, quarter(W)); g.fillStyle = ramp[0]; g.fillRect(X, quarter(y - W * .35), 1, .75); }
}
/** 雪の結晶 */
export function flake(g, x, y, t, { r = 30, ramp = RAMP.ice }, s) {
  const k = shown(t, 3, .8), R = r * k; if (R < 2) return; glow(g, x, y, R * 1.5, ramp[3], .7 * k); for (const [w, c] of [[2.75, 3], [1.75, 1], [.75, 0]]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s / 2600, C = Math.cos(a), D = Math.sin(a); line(g, x, y, x + C * R, y + D * R, w, ramp[c]); for (const q of [.38, .62, .84]) for (const v of [-1, 1]) { const b = a + v * .95, m = R * (1 - q) * .62 + 2; line(g, x + C * R * q, y + D * R * q, x + C * R * q + Math.cos(b) * m, y + D * R * q + Math.sin(b) * m, w * .8, ramp[c]); } }
}
/** 対象を閉じ込める氷塊。(x, y) は底の中央 */
export function iceblock(g, x, y, t, { w = 18, h = 40, ramp = RAMP.ice }, s) {
  const k = ease.back(clamp(t * 5)), H = h * k, P = [[-1, .06], [-.86, -.62], [-.42, -1], [.3, -.94], [.84, -.7], [1, -.1], [.6, .1], [-.5, .12]].map(([a, b]) => [x + a * w, y + b * H]); glow(g, x, y - H * .5, h * .9, ramp[3], .6);
  faded(g, .5, () => poly(g, P, ramp[2])); faded(g, .42, () => poly(g, [P[1], P[2], [x - w * .1, y - H * .3], P[0]], ramp[0])); faded(g, .3, () => poly(g, [P[3], P[4], P[5], [x + w * .3, y - H * .2]], ramp[3]));
  P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % 8]; line(g, a, b, c, d, 1.75, ramp[2]); line(g, a, b, c, d, .75, ramp[0]); }); for (const [i, j] of [[1, 3], [2, 7], [3, 6]]) faded(g, .6, () => line(g, ...P[i], ...P[j], .75, ramp[0]));
  const f = (s / 700) % 1.6; if (f < 1) faded(g, .7, () => line(g, x - w + f * w * 2, y - H, x - w * 1.3 + f * w * 2, y, 2, ramp[0]));
}

/* ---- 雷 ---- */
/** 2点を結ぶ雷 */
export function link(g, x, y, t, { x1, y1, ramp = RAMP.volt, w = 3.5 }, s) {
  const seed = Math.floor(s / 45), k = t > .6 ? (1 - t) / .4 : 1, d = Math.hypot(x1 - x, y1 - y), n = Math.max(3, Math.round(d / 11)), a = Math.atan2(y1 - y, x1 - x) + Math.PI / 2; glow(g, x, y, 14 * k, ramp[2], .8); glow(g, x1, y1, 18 * k, ramp[2], .9);
  let X = x, Y = y; for (let i = 1; i <= n; i++) { const p = i / n, o = i === n ? 0 : (noise(i, seed) - .5) * 17, u = x + (x1 - x) * p + Math.cos(a) * o, v = y + (y1 - y) * p + Math.sin(a) * o; for (const [q, c] of [[w + 2.5, 3], [w, 2], [w * .45, 0]]) line(g, X, Y, u, v, q * k, ramp[c]); if (noise(i, seed + 7) > .7) line(g, u, v, u + (noise(i, seed + 3) - .5) * 22, v + (noise(i, seed + 5) - .3) * 18, 1, ramp[1]); X = u; Y = v; }
}
/** 上空を覆う雲。(x, y) は雲の下端の中央 */
export function storm(g, x, y, t, { w = 90, ramp = RAMP.storm, lit = 0 }, s) {
  const k = shown(t, 4, .85); faded(g, k, () => { for (const [q, c, o] of [[1, 3, 0], [.8, 2, -3], [.5, 1, -6]]) for (let i = 0; i < 17; i++) { const p = i / 16 * 2 - 1, X = x + p * w + Math.sin(s / 900 + i) * 4, R = (9 + noise(i, 2) * 8) * (1 - p * p * .45) * q; disc(g, X, y - 7 + o + Math.sin(s / 500 + i * 1.7) * 1.5 - (1 - k) * 14, R, ramp[c]); } });
  if (lit && noise(Math.floor(s / 60), 3) > .55) glow(g, x + (noise(Math.floor(s / 60), 4) - .5) * w * 1.6, y - 6, 26, '#fff7a8', .8 * k);
}
/** 雷の龍。雲から身をくねらせて (x, y) へ降りる */
export function dragon(g, x, y, t, { ramp = RAMP.volt }, s) {
  const P = (q) => [x + (1 - q) * 96 + Math.sin(q * 9.4) * 30 * (1 - q * .55), -18 + (y + 18) * q ** .92], head = Math.min(1, ease.both(clamp(t * 1.12)) * 1.02), n = 44;
  for (let i = n; i > 0; i--) { const q = head - i * .0125; if (q < 0) continue; const [X, Y] = P(q), r = 5.6 * Math.sin(Math.PI * (1 - i / n) ** .5 * .5 + .22) * (i < 3 ? .9 : 1); if (i % 4 === 0) { glow(g, X, Y, 15, ramp[3], .55); const [u, v] = P(q + .012), a = Math.atan2(v - Y, u - X); for (const d of [-1, 1]) line(g, X, Y, X + Math.cos(a + d * 1.9) * r * 2, Y + Math.sin(a + d * 1.9) * r * 2, 1.5, ramp[i % 8 ? 2 : 1]); } disc(g, X, Y, r + .8, '#5a3ca0'); disc(g, X, Y, r, ramp[i % 2 ? 2 : 1]); disc(g, X - 1, Y - 1, r * .42, ramp[0]); }
  const [X, Y] = P(head), [u, v] = P(head - .02), a = Math.atan2(Y - v, X - u); g.save(); g.translate(quarter(X), quarter(Y)); g.rotate(a); glow(g, 2, 0, 24, ramp[1], .8);
  poly(g, [[-7, -6], [3, -6.4], [14, -3], [15, -.5], [4, 0], [-7, 1]], '#5a3ca0'); poly(g, [[-6, -5], [3, -5.2], [13, -2.4], [13.6, -1], [4, -1], [-6, 0]], ramp[2]); poly(g, [[-5, -4.4], [3, -4.6], [9, -3], [2, -2.6]], ramp[0]); poly(g, [[-6, 1], [4, 2], [12, 5], [11, 7], [2, 6], [-6, 5]], '#5a3ca0'); poly(g, [[-5, 2], [4, 3], [10.6, 5.4], [2, 5], [-5, 4]], ramp[2]);
  for (const [p, q] of [[-9, -13], [-14, -9]]) line(g, -3, -5, p, q, 1.75, ramp[1]); for (const q of [7, 10]) line(g, q, -.6, q + .6, 2, 1, '#ffffff'); disc(g, 3.4, -3.4, 1.3, '#d8302c'); line(g, 9, -2, 2 + Math.sin(s / 60) * 3, -13, .75, ramp[1]); g.restore(); crackle(g, X, Y, 34, 30, Math.floor(s / 40), ramp, 3);
}

/* ---- 守り ---- */
const SHIELD = [[0, -1], [.5, -.82], [.92, -.8], [.9, .1], [.56, .66], [0, 1], [-.56, .66], [-.9, .1], [-.92, -.8], [-.5, -.82]];
/** 盾の紋章。turn で、横方向に回転する。tree を渡すと、聖樹の紋を描く */
export function emblem(g, x, y, t, { r = 16, ramp = RAMP.sky, turn = 0, tree = false }, s) {
  const k = ease.back(clamp(t * 4)), f = t > .75 ? (1 - t) / .25 : 1, sx = turn ? Math.cos(Math.min(1, t * 1.6) * turn * TAU) : 1, P = SHIELD.map(([a, b]) => [x + a * r * k * sx * .86, y + b * r * k]); glow(g, x, y, r * 1.7 * k, ramp[2], .6 * f);
  faded(g, f, () => {
    faded(g, .42, () => poly(g, P, ramp[3])); faded(g, .34, () => poly(g, [...P.slice(5), P[0]], ramp[2])); const w = Math.max(1.75, r * .075); P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % 10]; line(g, a, b, c, d, w + 1.25, ramp[3]); line(g, a, b, c, d, w, ramp[2]); line(g, a, b, c, d, w * .4, ramp[0]); });
    if (tree) { const G = clamp(t * 2.4 - .25), B = (X, Y, a, l, n) => { const u = X + Math.cos(a) * l * G * sx, v = Y + Math.sin(a) * l * G; line(g, X, Y, u, v, Math.max(.75, n * r * .028), ramp[n > 2 ? 1 : 0]); if (n > 1) for (const d of [-.62, .1, .66]) B(u, v, a + d, l * .66, n - 1); else if (G > .7) disc(g, u, v, r * .05 + .5, i++ % 2 ? '#d8ffb0' : ramp[1]); }; let i = 0; B(x, y + r * .6 * k, -Math.PI / 2, r * .5, 4); } else { line(g, x, y - r * .5 * k, x, y + r * .5 * k, w, ramp[1]); line(g, x - r * .4 * k * sx, y - r * .1, x + r * .4 * k * sx, y - r * .1, w, ramp[1]); }
  });
}
/** 地面からせり上がる城壁の一部。(x, y) は底の中央 */
export function tower(g, x, y, t, { w = 15, h = 34 }) {
  const k = ease.back(clamp(t * 3.4)), f = t > .82 ? (1 - t) / .18 : 1, H = Math.round(h * k * f), X = Math.round(x - w / 2), Y = Math.round(y); if (H < 2) return; const [a, b, c, d] = RAMP.stone;
  g.fillStyle = '#17121f'; g.fillRect(X - 1, Y - H - 1, w + 2, H + 2); g.fillStyle = c; g.fillRect(X, Y - H, w, H); g.fillStyle = b; g.fillRect(X, Y - H, Math.round(w * .62), H); g.fillStyle = d; for (let j = 5; j < H; j += 5) { g.fillRect(X, Y - H + j, w, 1); for (let i = (j / 5 % 2) * 3 + 1; i < w; i += 6) g.fillRect(X + i, Y - H + j - 4, 1, 4); }
  g.fillStyle = a; g.fillRect(X, Y - H, w, 1); g.fillRect(X, Y - H, 1, H); for (let i = 0; i < 3; i++) { const u = X - 1 + i * Math.floor(w / 2 - 1); g.fillStyle = '#17121f'; g.fillRect(u - 1, Y - H - 5, 6, 5); g.fillStyle = b; g.fillRect(u, Y - H - 4, 4, 4); g.fillStyle = a; g.fillRect(u, Y - H - 4, 4, 1); }
}
let fistPic = null;
/** 巨神の拳。真下へ打ち下ろす。(x, y) は拳の下端 */
export function fist(g, x, y, t, { z = 1, alpha = 1 }) {
  if (!fistPic) {
    fistPic = document.createElement('canvas'); fistPic.width = 46; fistPic.height = 66; const q = fistPic.getContext('2d'), box = (X, Y, W, H, k) => { for (const [o, c] of [[0, '#3a1c14'], [1, k[2]], [2, k[1]]]) { q.fillStyle = c; q.fillRect(X + o + 1, Y + o, W - o * 2 - 2, H - o * 2); q.fillRect(X + o, Y + o + 1, W - o * 2, H - o * 2 - 2); } q.fillStyle = k[0]; q.fillRect(X + 3, Y + 2, Math.max(2, W * .34), Math.max(2, H * .3)); q.fillRect(X + 2, Y + 3, 2, H * .5); };
    const A = ['#d8dcc8', '#9aa498', '#5a6468'], B = ['#f0f0dc', '#b4bcaa', '#6c7674']; box(6, -4, 34, 26, A); box(9, 14, 28, 14, A); box(5, 17, 36, 8, ['#ffffff', '#f2b84c', '#9a5a24']); box(4, 24, 38, 28, B); [0, 1, 2, 3].forEach((i) => box(3 + i * 10, 40, 11, 25 - Math.abs(i - 1.4) * 2.4 | 0, B)); box(1, 32, 13, 20, A); box(4, 44, 25, 9, B);
    q.fillStyle = '#ffd86a'; for (const [X, Y, W, H] of [[22, 27, 2, 11], [18, 29, 10, 1], [16, 32, 14, 1], [19, 35, 8, 1], [12, 2, 1, 9], [12, 10, 5, 1], [33, 3, 1, 8], [29, 3, 5, 1], [22, 1, 2, 10], [8, 52, 1, 5], [18, 55, 1, 5], [28, 55, 1, 5], [38, 52, 1, 5]]) q.fillRect(X, Y, W, H); q.fillStyle = '#4a5458'; for (const [X, Y, W, H] of [[34, 28, 1, 6], [35, 33, 3, 1], [9, 26, 4, 1], [27, 13, 1, 4]]) q.fillRect(X, Y, W, H);
  }
  glow(g, x, y - 26 * z, 46 * z, '#ffc850', .6 * alpha); faded(g, alpha, () => g.drawImage(fistPic, quarter(x - 23 * z), quarter(y - 65 * z), 46 * z, 66 * z));
}

/* ---- 癒しと薬 ---- */
/** たなびく帯。(x, y) から (o.x1, o.y1) まで流れる */
export function ribbon(g, x, y, t, { x1, y1, amp = 9, w = 5, ramp = RAMP.heal, phase = 0, bend = 0 }, s) {
  const h = ease.out(clamp(t * 1.7)), k = clamp(t * 1.8 - .8), n = 46; for (const [q, c] of [[1, 2], [.62, 1], [.28, 0]]) for (let i = 0; i <= n; i++) { const p = i / n; if (p > h || p < k) continue; const a = p * 7 + phase - s / 190, W = w * q * Math.sin(Math.PI * clamp(.08 + p * .92)) * (.65 + .35 * Math.sin(a * 1.3)); if (W > .3) faded(g, .72, () => dot(g, x + (x1 - x) * p, y + (y1 - y) * p + Math.sin(a) * amp * Math.sin(Math.PI * p) - Math.sin(Math.PI * p) * bend, W, ramp[c])); }
}
const limbs = {};
/** 枝の並び（種ごとに同じ形になる）。[x0, y0, x1, y1, 太さ, 段, 段の中の開始] */
function grow(seed) {
  if (limbs[seed]) return limbs[seed]; const out = [], tips = []; let n = 0;
  const go = (x, y, a, l, d) => { const u = x + Math.cos(a) * l, v = y + Math.sin(a) * l; out.push([x, y, u, v, (6 - d) ** 1.35 * .011, d]); if (d >= 5) { tips.push([u, v]); return; } const k = d < 1 ? 3 : 2; for (let i = 0; i < k; i++) go(u, v, a + ((i + .5) / k - .5) * (d < 1 ? 1.7 : 1.15) + (noise(n++, seed) - .5) * .42 - (a + Math.PI / 2) * .1, l * (.72 + noise(n, seed + 1) * .14), d + 1); };
  go(0, 0, -Math.PI / 2, .3, 0); return (limbs[seed] = { out, tips });
}
/** 光る大樹。(x, y) は根元 */
export function worldtree(g, x, y, t, { h = 120, ramp = RAMP.heal, seed = 3 }, s) {
  const G = ease.out(clamp(t * 2.2)) * 6.4, { out, tips } = grow(seed), f = t > .8 ? (1 - t) / .2 : 1; glow(g, x, y - h * .62, h * .8, ramp[2], .38 * f);
  const at = ([a, b, c, d, w, n]) => { const k = clamp(G - n); return k && [x + a * h, y + b * h, x + mix(a, c, k) * h, y + mix(b, d, k) * h, Math.max(1, w * h)]; }, rise = clamp(G), H = -out[0][3] * h * rise, R = Math.max(2, out[0][4] * h * .62);
  const trunk = (q, c) => { for (let j = 0; j < H; j++) { const p = j / H, w = R * q * (1 + 1.5 * (1 - p) ** 5 + .1 * Math.sin(j * .5)); g.fillStyle = ramp[c]; g.fillRect(quarter(x - w), quarter(y - j - 1), quarter(w * 2), 1); } for (const [d, l, z] of [[-1, 3.8, .16], [-.5, 2.2, .5], [.45, 2, .46], [1, 3.5, .2], [-.8, 3, .34], [.75, 2.9, .36]]) for (let i = 0; i <= 14; i++) { const p = i / 14, v = R * q * 1.05 * (1 - p) ** .8 + .6; dot(g, x + d * R * (.5 + l * p * rise), y - 3 - R * .5 * (1 - p) ** 2 + p * R * z * 3 + Math.sin(p * 7 + d * 4) * R * .16, v, ramp[c]); } }; // 先へ向かって細くなる根
  faded(g, f * .92, () => {
    trunk(1.2, 3); for (const l of out) { const q = l[5] && at(l); if (q) { line(g, ...q.slice(0, 4), q[4] + 1.25, ramp[3]); disc(g, q[2], q[3], q[4] / 2 + .5, ramp[3]); } }
    trunk(.84, 2); trunk(.42, 1); for (const l of out) { const q = l[5] && at(l); if (q) { line(g, ...q.slice(0, 4), Math.max(.75, q[4] * .7), ramp[2]); if (l[5] < 4) line(g, q[0] - q[4] * .16, q[1], q[2] - q[4] * .16, q[3], Math.max(.5, q[4] * .3), ramp[1]); } }
    if (G > 5.4) tips.forEach(([a, b], i) => { const r = clamp(G - 5.4) * (2.6 + noise(i, 4) * 3) * Math.max(1, h / 85), X = x + a * h, Y = y + b * h + Math.sin(s / 300 + i) * .7; disc(g, X, Y + .75, r + .75, ramp[3]); disc(g, X, Y, r, ramp[2]); disc(g, X - r * .25, Y - r * .3, r * .6, ramp[1]); if (i % 3 === 0) dot(g, X - r * .4, Y - r * .4, 1.25, ramp[0]); });
  });
}
/** 光る雫。(x, y) は中央 */
export function drop(g, x, y, t, { r = 8, ramp = RAMP.heal }, s) { const R = r * ease.back(clamp(t * 4)); glow(g, x, y, R * 4, ramp[2], .9); for (const [q, c] of [[1.16, 3], [1, 2], [.76, 1]]) { disc(g, x, y + R * .2, R * q, ramp[c]); for (let j = 0; j < R * 1.5 * q; j++) { const w = R * q * .86 * (1 - j / (R * 1.5 * q)) ** 1.25; g.fillStyle = ramp[c]; g.fillRect(quarter(x - w), quarter(y - R * .3 * q - j), quarter(w * 2), 1); } } disc(g, x - R * .34, y - R * .02, R * .28, ramp[0]); dot(g, x + R * .4, y + R * .6 + Math.sin(s / 90) * .5, 1.5, ramp[0]); }
/** 髑髏の霧。open は口の開き（0〜1） */
export function skull(g, x, y, t, { r = 24, ramp = RAMP.poison }, s) {
  const k = shown(t, 3, .72), R = r * (.5 + .5 * ease.out(clamp(t * 2))), open = 3 + ease.both(clamp(t * 2.4 - .7)) * R * .42; if (k < .02) return; const X = x + Math.sin(s / 210) * 2;
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + s / 1300; faded(g, .4 * k, () => disc(g, X + Math.cos(a) * R * 1.12, y + Math.sin(a) * R * 1.05 + R * .2, R * (.24 + noise(i, 2) * .2), ramp[i % 2 ? 3 : 2])); }
  faded(g, .88 * k, () => {
    disc(g, X, y - R * .18, R + 1, '#2a1040'); disc(g, X, y - R * .18, R, ramp[1]); disc(g, X - R * .2, y - R * .42, R * .52, ramp[0]); g.fillStyle = ramp[1]; g.fillRect(quarter(X - R * .55), quarter(y + R * .4), R * 1.1, R * .45); g.fillStyle = ramp[2]; g.fillRect(quarter(X + R * .24), quarter(y + R * .4), R * .31, R * .45);
    g.fillStyle = '#2a1040'; for (let i = 0; i < 5; i++) g.fillRect(quarter(X - R * .5 + i * R * .24), quarter(y + R * .62), 1.25, R * .26); g.fillStyle = '#2a1040'; g.fillRect(quarter(X - R * .5), quarter(y + R * .85), R, open); g.fillStyle = ramp[1]; g.fillRect(quarter(X - R * .5), quarter(y + R * .85 + open), R, R * .3); g.fillStyle = '#2a1040'; for (let i = 0; i < 5; i++) g.fillRect(quarter(X - R * .42 + i * R * .21), quarter(y + R * .85 + open), 1.25, R * .14);
    for (const d of [-1, 1]) { disc(g, X + d * R * .4, y - R * .02, R * .29, '#1c0830'); glow(g, X + d * R * .4, y, R * .4, '#ff5ad0', 1); disc(g, X + d * R * .4, y + R * .02, R * .1, '#ffd0f4'); } poly(g, [[X, y + R * .2], [X - R * .13, y + R * .42], [X + R * .13, y + R * .42]], '#1c0830');
  });
}
/** 地面に咲く大輪の花。(x, y) は中央。open は開き具合を時間で決める */
export function lotus(g, x, y, t, { r = 40, ramp = RAMP.nether, flat = .42 }, s) {
  const k = shown(t, 1.9, .82); glow(g, x, y, r * 1.35 * k, ramp[2], .34);
  for (const [n, q, o, lo] of [[12, 1, 0, 3], [10, .78, .3, 2], [8, .52, .1, 1]]) for (let i = 0; i < n; i++) { const a = (i + o) / n * TAU + .13, L = r * q * k, rise = (1 - k * .8) * 18 + (1 - q) * 9; for (let j = 0; j <= L; j += 1.25) { const p = j / Math.max(1, L), w = r * .3 * q * Math.sin(Math.PI * p ** .72) * k; if (w < .4) continue; const X = x + Math.cos(a) * j, Y = y + Math.sin(a) * j * flat - rise * p; dot(g, X, Y, w * .62 + 1.25, n > 11 ? ramp[3] : ramp[2]); dot(g, X, Y, w * .62, ramp[p > .86 ? 0 : p < .3 ? Math.min(3, lo) : Math.max(1, lo - 1)]); } }
  disc(g, x, y - 5 * k, r * .13 * k, ramp[0]); glow(g, x, y - 5, r * .5 * (.8 + .2 * Math.sin(s / 90)), ramp[0], .7 * k);
}
