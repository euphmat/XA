// 上級の技などに使用する、大きな効果の絵。座標と引数の規則は effects.js と同じ
import { noise } from './gfx.js';
import { RAMP, TAU, RAD, ease, clamp, mix, quarter, dot, disc, line, glow, crackle, jag, streak, puffs } from './effects.js';
import { paint, fbm, tones, aimed, dotted } from './paint.js';

/** 現れて消えるまでの濃さ。a は現れる速さ、b は消え始める時点 */
const shown = (t, a = 6, b = .8) => ease.out(clamp(t * a)) * (t > b ? (1 - t) / (1 - b) : 1);
const faded = (g, a, draw) => { const o = g.globalAlpha; g.globalAlpha = o * clamp(a); draw(); g.globalAlpha = o; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };

/* ---- 剣と衝撃 ---- */
/** 左へ飛ぶ三日月形の斬撃 */
export function crescent(g, x, y, t, { r = 26, w = 12, ramp = RAMP.cut }) {
  const X = r * .72 + w * 1.5, W = w * 1.35; glow(g, x - r * .5, y, r * 1.5, ramp[2], .6); glow(g, x - r * .62, y, r * .7, ramp[1], .45);
  paint(g, x - X, y - r, X + 4, r * 2, tones(ramp, { steps: 9, fade: .45 }), (a, b) => { const u = b / r - 1, e = 1 - u * u, q = a - X + Math.sqrt(e) * r * .7, T = W * e; if (q < -1.5 || q > T || T < .5) return 0; if (q < 0) return .5 * (1 + q / 1.5); const p = q / T, n = fbm(b * .16 + t * 3, q * .10 - t * 9); return p < .16 ? 1 : (1 - p) ** .8 * (.45 + n * .95); });
}
/** 地割れ。y は地面の高さ。dark を渡すと、割れ目の内側を暗く塗る */
export function crack(g, x, y, t, { len = 60, n = 7, ramp = RAMP.fire, seed = 1, a0 = 0, fan = 360, w = 3 }) {
  const k = ease.out3(clamp(t * 4)), f = t > .7 ? (1 - t) / .3 : 1; glow(g, x, y, len * .7 * k, ramp[2], .4 * f); const B = len * 1.15 + 6;
  dotted(g, x, y, [B, B * .4 + 5, B, B * .4 + 5], (c) => {
    const L = []; for (let i = 0; i < n; i++) { const a = (a0 - fan / 2 + fan * (i + .5) / n) * RAD, l = len * (.6 + noise(i, seed) * .5) * k, m = 9, P = [[0, 0]]; for (let j = 1; j <= m; j++) { const d = l * j / m, b = a + (noise(i * 9 + j, seed) - .5) * (.85 - j * .05); P.push([Math.cos(b) * d, Math.sin(b) * d * .34]); } L.push(P); for (const j of [3, 5]) if (noise(i, j + seed) > .4) { const [X, Y] = P[j], b = a + (noise(i, j) < .7 ? .8 : -.8), q = l * .28; L.push([[X, Y], [X + Math.cos(b) * q * .5, Y + Math.sin(b) * q * .17 + .6], [X + Math.cos(b) * q, Y + Math.sin(b) * q * .34]]); } }
    const run = (m, plus, col, dy = 0) => { c.strokeStyle = col; for (const P of L) for (let j = 1; j < P.length; j++) { c.lineWidth = Math.max(.25, (P.length > 4 ? w : w * .5) * m * (1 - j / (P.length + .5)) + plus); c.beginPath(); c.moveTo(P[j - 1][0], P[j - 1][1] + dy); c.lineTo(P[j][0], P[j][1] + dy); c.stroke(); } };
    c.globalAlpha = .55; run(1.15, 1.5, '#0c060c', -.25); c.globalAlpha = 1; run(1, .25, '#1c0c14'); c.globalAlpha = f; run(.86, 0, ramp[3], .3); run(.6, 0, ramp[2], .4); run(.36, 0, ramp[1], .45); run(.14, 0, ramp[0], .45);
  });
  for (let i = 0; i < 8; i++) { const a = (a0 - fan / 2 + fan * noise(i, 3)) * RAD, d = len * k * noise(i, 5), u = (t * 2.4 + noise(i, 7)) % 1; dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .34 - u * 13, 1.5 * (1 - u) * f + .1, ramp[i % 3]); }
}
/** 回転する光の筋 */
export function sunburst(g, x, y, t, { r = 60, ramp = RAMP.holy, n = 10, alpha = .3 }, s) {
  const k = shown(t, 4, .7), o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
  faded(g, Math.min(1, alpha * 1.7) * k, () => { for (let i = 0; i < n; i++) { const a = i / n * TAU + s / 1600, R = r * (.75 + .3 * Math.sin(s / 160 + i * 2)) * ease.out(clamp(t * 5)); if (R < 1) continue; const f = g.createRadialGradient(x, y, 0, x, y, R), c = ramp[i % 2 ? 1 : 2]; f.addColorStop(0, `${c}ff`); f.addColorStop(.35, `${c}88`); f.addColorStop(1, `${c}00`); for (const v of [.13, .06]) poly(g, [[x, y], [x + Math.cos(a - v) * R, y + Math.sin(a - v) * R], [x + Math.cos(a + v) * R, y + Math.sin(a + v) * R]], f); } });
  g.globalCompositeOperation = o; glow(g, x, y, r * .8 * k, ramp[2], .4); glow(g, x, y, r * .35 * k, ramp[0], .5);
}
/** 画面を縦に断つ光。y は上端 */
export function rift(g, x, y, t, { w = 9, ramp = RAMP.gold }) {
  const h = ease.in3(clamp(t * 5)) * (150 - y), k = t < .25 ? 1 : Math.max(0, 1 - (t - .25) / .75) ** 1.6, W = w * k, B = W * 1.8 + 1; if (W < .3 || h < 1) return; for (let j = 0; j < h; j += 24) glow(g, x, y + j, W * 4.5, ramp[2], .45);
  paint(g, x - B, y - 8, B * 2, h, tones(ramp, { steps: 10, fade: .5 }), (u, v) => { const q = Math.abs(u - B + (fbm(3, v * .06 - t * 12) - .5) * W * .5) / W; return Math.exp(-q * q * 2.2) * 1.05 + (fbm(u * .3, v * .035 - t * 9) - .5) * (.25 + q * .6) * (q < 1.5 ? 1 : 0); }); glow(g, x, y + h - 8, W * 5, ramp[1], .8);
}
/** 近付く影。上空から落ちる技の予告に使用する */
export function gloom(g, x, y, t, { r = 20 }) { const R = r * ease.out(clamp(t * 1.1)); if (R < 1) return; faded(g, .72 * clamp(t * 2), () => { const m = g.imageSmoothingEnabled; g.save(); g.translate(x, y); g.scale(1, .24); const f = g.createRadialGradient(0, 0, 0, 0, 0, R * 1.15); f.addColorStop(0, '#04080cff'); f.addColorStop(.6, '#04080cd0'); f.addColorStop(1, '#04080c00'); g.fillStyle = f; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); g.restore(); g.imageSmoothingEnabled = m; }); }
/** 尾を引く星。a は進む向き */
export function comet(g, x, y, t, { r = 6, a = 130, len = 34, ramp = RAMP.fire, rock = true }, s) {
  const L = len * 1.15 + r * 1.6, B = r * 1.9 + 1; glow(g, x, y, r * 5.5, ramp[2], .8); glow(g, x - Math.cos(a * RAD) * len * .4, y - Math.sin(a * RAD) * len * .4, len * .6, ramp[3], .5);
  aimed(g, x, y, a * RAD, () => paint(g, r * 1.6 - L, -B, L, B * 2, tones(ramp, { steps: 10, fade: .36 }), (u, v) => {
    const q = u - L + r * 1.6, o = v - B, d = Math.hypot(q, o) / r; if (q > 0 && d > 1.55) return 0; const p = clamp(-q / len), n = fbm(q * .085 + s / 110, o * .19 + 4), T = r * 1.5 * (1 - p) ** .75 * (.75 + n * .5), e = 1 - Math.abs(o + Math.sin(q * .16 + s / 60) * p * 2.4) / T; if (q <= 0 && e <= 0) return 0;
    return q > 0 ? clamp(1.62 - d) * 1.2 - (1 - n) * .3 : clamp(e * 1.5) * (1.06 - p * .75) + (n - .55) * (.35 + p * 1.1);
  }));
  if (rock) { const q = Math.max(1.5, r * .78); paint(g, x - q, y - q, q * 2, q * 2, tones(['#ffe08a', '#d8602c', '#7a2c28', '#3a1620'], { steps: 7, fade: .1 }), (u, v) => { const X = u / q - 1, Y = v / q - 1, d = X * X + Y * Y, n = fbm(u * .34 + 2, v * .34 + 8); return d > .82 + n * .3 ? 0 : .42 - X * .16 - Y * .22 + (n > .60 ? .55 : (n - .5) * .5); }); } else { disc(g, x, y, r * .72, ramp[1]); disc(g, x, y, r * .45, ramp[0]); }
}
/** 膨らんで弾ける火球 */
export function blast(g, x, y, t, { r = 34, ramp = RAMP.fire, flat = 1 }, s) {
  const k = ease.out3(clamp(t * 3)), R = r * k, P = [], heat = clamp(1.25 - t * 1.55); glow(g, x, y, r * 2.5 * (1 - t * .8), ramp[2], .9 * (1 - t * .6)); glow(g, x, y, r * 1.1, ramp[1], heat * .5);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + noise(i) * .6, d = R * (.22 + noise(i, 2) * .66), q = r * (.26 + noise(i, 3) * .22) * Math.sin(Math.PI * clamp(t * (.82 + noise(i, 5) * .25) + .12)); if (q > .5) P.push([Math.cos(a) * d, Math.sin(a) * d * flat - t * 10, q, noise(i, 7)]); } if (t < .55) P.push([0, 0, R * .55, .9]);
  if (!P.length) return; const B = r * 1.5, V = r * 1.5 * Math.max(.6, flat) + 6, m = tones([...ramp.slice(0, 3), ramp[ramp.length - 1]], { steps: 11, fade: .3 });
  paint(g, x - B, y - V - 4, B * 2, V * 2, m, (u, v) => {
    const X = u - B + (fbm(u * .11 + 5, v * .11 + s / 500) - .5) * r * .3, Y = v - V - 4 + (fbm(u * .11, v * .11 - s / 500 + 20) - .5) * r * .3; let z = 0, l = 0; for (const [a, b, q, c] of P) { const p = (X - a) / q, w = (Y - b) / q, e = 1 - p * p - w * w; if (e > 0) { const h = Math.sqrt(e) * q; if (h > z) { z = h; l = .30 - p * .20 - w * .30 + c * .12; } } }
    if (!z) return 0; const n = fbm(X * .10 - 3, Y * .10 + s / 420), d = Math.hypot(X, Y / flat) / r; return clamp(z / 2.4) * (l + (n - .5) * .7 + heat * (.66 - d * .56)) - clamp(t * 2.4 - 1.4) * (1.25 - n);
  });
  if (t < .3) { glow(g, x, y, r * 1.3 * (1 - t / .3), '#ffffff', .6); }
}

/* ---- 炎と光 ---- */
/** 炎の鳥。左を向き、上下に広げた翼で羽ばたく */
export function phoenix(g, x, y, t, { size = 1, ramp = RAMP.fire }, s) {
  const k = size * ease.back(clamp(t * 4)), flap = Math.sin(s / 70); if (k < .05) return; glow(g, x + 6 * k, y, 56 * k, ramp[3], .6); glow(g, x, y, 32 * k, ramp[1], .45);
  for (const side of [1, -1]) { // 翼の先から流れる炎
    const span = (side < 0 ? 31 : 24) * (.78 + .22 * flap * side) * k, w = 36 * k, h = span * 1.25; paint(g, x - 4 * k, side < 0 ? y - h : y, w, h, tones(ramp, { steps: 9, fade: .4 }), (u, v) => { const q = (side < 0 ? h - v : v) / span, X = u / k - 4; if (q < 0) return 0; const lead = 1 - Math.sin(Math.min(1, q) * 2.3) * 7 + q * q * 17, L = 15 + Math.sin(Math.min(1.1, q) * 2.9) * 9, p = (X - lead) / L; if (p < -.05 || p > 1.5) return 0; const n = fbm(u * .10 - s / 170, v * .20 + side * 3), m = fbm(u * .3 - s / 100, v * .5); return clamp((1.12 - q) * 5) * clamp((p + .05) * 14) * (1.12 - p * .92 + (n - .5) * (.4 + p * 1.2) + (m - .5) * .4 + (Math.sin(q * 34 + p * 5) > .5 ? -.12 : .05)); });
  }
  dotted(g, x, y, [24 * k, 36 * k, 54 * k, 36 * k], (q) => {
    const L = (a, b, c, d, w, col) => { q.strokeStyle = col; q.lineWidth = w * k; q.beginPath(); q.moveTo(a * k, b * k); q.lineTo(c * k, d * k); q.stroke(); }, O = (a, b, r, col) => { q.fillStyle = col; q.beginPath(); q.arc(a * k, b * k, r * k, 0, TAU); q.fill(); };
    for (let n = 0; n < 5; n++) { let X = 8, Y = 0; for (let i = 1; i <= 13; i++) { const v = (n - 2) * (i * .62) + Math.sin(i * .55 - s / 80 + n * .9) * i * .3, u = 8 + i * 3; L(X, Y, u, v, 3.4 - i * .2, ramp[i < 4 ? 1 : i < 9 ? 2 : 3]); if (i < 8) L(X, Y, u, v, 1.2 - i * .1, ramp[0]); X = u; Y = v; } if (n % 2 === 0) { O(X, Y, 3, ramp[3]); O(X, Y, 2, ramp[1]); O(X, Y, 1, ramp[0]); } }
    for (const side of [1, -1]) { const span = (side < 0 ? 31 : 24) * (.78 + .22 * flap * side), bone = (p) => [1 - Math.sin(p * 2.3) * 7 + p * p * 17, side * span * p]; for (const [w, c] of [[4.4, 2], [2.6, 1], [1.2, 0]]) for (let i = 0; i < 10; i++) L(...bone(i / 10), ...bone((i + 1) / 10), w * (1 - i * .06), ramp[c]); }
    L(9, 0, -5, -1, 8, ramp[3]); L(9, 0, -5, -1, 6.6, ramp[2]); L(7, 0, -6, -1, 4.6, ramp[1]); L(5, -1, -5, -2, 1.8, ramp[0]); L(-5, -1, -13, -3, 4.6, ramp[2]); L(-5, -1, -13, -3, 3.4, ramp[1]); L(-3, -1, -12, -3.4, 1.6, ramp[0]);
    for (let i = 0; i < 3; i++) { L(-13, -4, -6 + i * 2.6, -12 + i * 2.4, 1.8, ramp[2]); L(-13, -4, -6 + i * 2.6, -12 + i * 2.4, .8, ramp[i === 1 ? 0 : 1]); } O(-14, -3, 3.3, ramp[2]); O(-14, -3.2, 2.7, ramp[1]); O(-14.6, -4, 1.4, ramp[0]);
    q.fillStyle = '#ffc850'; q.beginPath(); q.moveTo(-16 * k, -5 * k); q.quadraticCurveTo(-21 * k, -4.4 * k, -21.5 * k, -.8 * k); q.lineTo(-16 * k, -1.2 * k); q.fill(); O(-15, -3.6, .75, '#7a2030');
  });
}
/** 太陽。縁の炎が揺らぐ */
export function sun(g, x, y, t, { r = 30, ramp = RAMP.fire }, s) {
  const R = r * ease.out(clamp(t * 1.5)), B = R * 1.75; if (R < 1) return; glow(g, x, y, R * 3.4, ramp[3], .7); glow(g, x, y, R * 2.1, ramp[2], .4);
  paint(g, x - B, y - B, B * 2, B * 2, tones(ramp, { steps: 12, fade: .4 }), (u, v) => {
    const X = (u - B) / R, Y = (v - B) / R, d = Math.sqrt(X * X + Y * Y); if (d > 1.75) return 0;
    if (d < 1) { const z = 1 / (1 + Math.sqrt(1 - d * d) * .8), n = fbm(X * z * 3.4 + s / 1900, Y * z * 3.4 + 4), m = fbm(X * z * 7 - s / 1300, Y * z * 7 + 9), c = Math.abs(fbm(X * z * 2.4 + 5, Y * z * 2.4 + s / 2600) - .5); return .72 - d ** 4 * .16 + (n - .5) * .62 + (m - .5) * .34 - (c < .05 ? .30 * (1 - c / .05) : 0) - (X + Y) * .06; }
    const a = Math.atan2(Y, X), n = fbm(a * 2.55 + 20, (d - 1) * 2.2 - s / 420), q = fbm(a * 1.27 + 9, s / 900); return .72 - (d - 1) * (2.7 - q * 2.2) + (n - .55) * 1.1 * (d - .7);
  }); glow(g, x - R * .25, y - R * .3, R * .9, ramp[1], .3);
}
/** 渦を巻く柱 */
export function tornado(g, x, y, t, { h = 70, r = 20, ramp = RAMP.fire }, s) {
  const k = shown(t, 4, .78), W = r * 1.12 + 9, H = h * Math.min(1, k * 1.1); if (k < .04) return; glow(g, x, y - h * .45, h * .8, ramp[3], .4 * k); glow(g, x, y - 2, r * 1.3, ramp[3], .4 * k);
  paint(g, x - W, y - H - 4, W * 2, H + 8, tones(ramp, { steps: 10, fade: .5, top: .98 }), (u, v) => {
    const Y = H + 4 - v, p = Y / h; if (p < -.05) return 0; const R = r * (.2 + Math.max(0, p) ** .8 * .86) * k, X = (u - W - Math.sin(s / 130 - p * 6.5) * (2 + p * 6)) / R; if (X < -1.18 || X > 1.18) return 0; const c = clamp(X, -1, 1), a = Math.acos(c), top = Y > H - 5 ? 1 - (Y - H + 5) / 9 : 1;
    const n = fbm(a * 1.15 - s / 210 + p * 2.6, p * 5.2 - a * .45), m = fbm(a * 2.4 - s / 120, p * 13 + 6), e = 1 - Math.abs(X) ** 4; if (Math.abs(X) > 1) return (m - .62) * 1.6; return (n * .92 + (m - .5) * .62 - .04) * (.42 + .58 * e) * top + (n > .64 ? .14 : 0) - (1 - top) * .4;
  });
  for (let i = 0; i < 12; i++) { const u = (s / 700 + noise(i, 1)) % 1, a = s / 95 + i * 2.1, q = r * (.35 + u) * k * 1.12; dot(g, x + Math.cos(a) * q, y - u * h * k + Math.sin(a) * q * .25, 1.75 * (1 - u * .5), ramp[i % 2]); }
}

/* ---- 氷 ---- */
/** 左を向いた氷の槍 */
export function lance(g, x, y, t, { len = 34, w = 5, ramp = RAMP.ice }) {
  const L = len * ease.back(clamp(t * 3)); if (L < 1) return; glow(g, x, y, L * .85, ramp[3], .8); glow(g, x - L * .4, y, w * 2.4, ramp[0], .6);
  for (let i = 0; i < L; i += .5) { const p = i / len, W = w * (p < .42 ? p / .42 : 1 - (p - .42) / .58 * .85), X = quarter(x - L * .5 + i); g.fillStyle = ramp[3]; g.fillRect(X, quarter(y - W - .5), .5, quarter(W * 2 + 1)); g.fillStyle = ramp[p < .3 ? 0 : 1]; g.fillRect(X, quarter(y - W), .5, quarter(W * .86)); g.fillStyle = ramp[p < .24 ? 1 : 2]; g.fillRect(X, quarter(y - W * .14), .5, quarter(W * 1.14)); g.fillStyle = ramp[0]; g.fillRect(X, quarter(y - W * .22), .5, .5); if ((i * 2 + 5) % 17 < 1) g.fillRect(X, quarter(y - W * .8), .5, W * .55); }
  for (let i = 0; i < 10; i++) { const u = (t * 2.2 + noise(i, 2)) % 1; dot(g, x + L * (.3 + u * .8), y + (noise(i, 5) - .5) * w * (1.5 + u * 2.4), 1.5 * (1 - u) + .25, ramp[i % 3]); }
}
/** 雪の結晶 */
export function flake(g, x, y, t, { r = 30, ramp = RAMP.ice }, s) {
  const k = shown(t, 3, .8), R = r * k; if (R < 2) return; glow(g, x, y, R * 1.5, ramp[3], .7 * k); for (const [w, c] of [[2.75, 3], [1.75, 1], [.75, 0]]) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + s / 2600, C = Math.cos(a), D = Math.sin(a); line(g, x, y, x + C * R, y + D * R, w, ramp[c]); for (const q of [.38, .62, .84]) for (const v of [-1, 1]) { const b = a + v * .95, m = R * (1 - q) * .62 + 2; line(g, x + C * R * q, y + D * R * q, x + C * R * q + Math.cos(b) * m, y + D * R * q + Math.sin(b) * m, w * .8, ramp[c]); } }
}
/** 対象を閉じ込める氷塊。(x, y) は底の中央 */
export function iceblock(g, x, y, t, { w = 18, h = 40, ramp = RAMP.ice }, s) {
  const k = ease.back(clamp(t * 5)), H = h * k, P = [[-1, .06], [-.86, -.62], [-.42, -1], [.3, -.94], [.84, -.7], [1, -.1], [.6, .1], [-.5, .12]].map(([a, b]) => [a * w, b * H]), C = [-w * .16, -H * .52], D = [w * .4, -H * .3]; glow(g, x, y - H * .5, h * .9, ramp[3], .5); if (H < 2) return;
  dotted(g, x, y, [w + 3, H + 3, w + 3, H * .14 + 3], (q) => {
    const face = (L, c, a) => { q.globalAlpha = a; q.fillStyle = c; q.beginPath(); L.forEach(([X, Y], i) => (i ? q.lineTo(X, Y) : q.moveTo(X, Y))); q.closePath(); q.fill(); }, seg = (a, b, c, l, o) => { q.globalAlpha = o; q.strokeStyle = c; q.lineWidth = l; q.beginPath(); q.moveTo(...a); q.lineTo(...b); q.stroke(); };
    face([P[1], P[2], C], ramp[0], .62); face([P[2], P[3], D, C], ramp[1], .5); face([P[3], P[4], D], ramp[2], .55); face([P[4], P[5], P[6], D], ramp[3], .62); face([P[0], P[1], C, P[7]], ramp[1], .42); face([C, D, P[6], P[7]], ramp[2], .4);
    q.globalCompositeOperation = 'source-atop'; paint(q, -w, -H, w * 2, H * 1.14, tones([ramp[0], ramp[0], ramp[1], ramp[1]], { steps: 3, fade: .8, top: .55 }), (u, v) => { const n = fbm(u * .07 + v * .05, v * .10 - u * .06), m = Math.abs(n - .52); return (m < .018 ? .9 : 0) + Math.max(0, fbm(u * .05, v * .05 + 9) - .62) * 2; }); // 内部のひびと曇り
    const f = (s / 700) % 1.8; q.save(); q.beginPath(); q.rect(-w, -H, w * 2, H * 1.14); q.clip(); if (f < 1.3) { const X = -w * 1.6 + f * w * 2.6; face([[X, 4], [X + w * .8, -H - 2], [X + w * 1.15, -H - 2], [X + w * .35, 4]], ramp[0], .4); } q.restore(); q.globalCompositeOperation = 'source-over';
    P.forEach((a, i) => seg(a, P[(i + 1) % 8], ramp[3], 1.5, .9)); P.forEach((a, i) => i < 5 && seg(a, P[i + 1], ramp[i > 2 ? 1 : 0], .5, 1)); for (const [a, b] of [[P[1], C], [P[2], C], [C, D], [P[3], D], [P[4], D], [C, P[7]], [D, P[6]]]) seg(a, b, ramp[0], .5, .8); q.globalAlpha = 1;
  });
  paint(g, x - w * 1.5, y - 4, w * 3, 9, tones(ramp, { steps: 5, fade: .9, top: .7 }), (a, b) => { const q = a / w / 1.5 - 1, d = 1 - q * q - ((b - 5) / 4.5) ** 2; return d <= 0 ? 0 : d * k * (.25 + fbm(a * .12 - s / 900, b * .25)) * .8; });
  for (let i = 0; i < 3; i++) { const q = (s / 900 + i * .37) % 1, z = Math.sin(Math.PI * q) * 3.5, X = x + (noise(i, 4) - .5) * w * 1.6, Y = y - H * (.3 + noise(i, 8) * .6); g.fillStyle = ramp[0]; g.fillRect(quarter(X - z), quarter(Y), z * 2, .5); g.fillRect(quarter(X), quarter(Y - z), .5, z * 2); }
}

/* ---- 雷 ---- */
/** 2点を結ぶ雷 */
export function link(g, x, y, t, { x1, y1, ramp = RAMP.volt, w = 3.5 }, s) {
  const seed = Math.floor(s / 45), k = t > .6 ? (1 - t) / .4 : 1; if (k < .04) return; glow(g, x, y, 17 * k, ramp[2], .8); glow(g, x1, y1, 24 * k, ramp[2], .9); glow(g, (x + x1) / 2, (y + y1) / 2, Math.hypot(x1 - x, y1 - y) * .5, ramp[3], .4 * k);
  const P = jag(x, y, x1, y1, 15, seed); streak(g, P, w * k, ramp); for (let i = 2; i < P.length - 2; i++) if (noise(i, seed + 7) > .8) { const [a, b] = P[i]; streak(g, jag(a, b, a + (noise(i, seed + 3) - .5) * 30, b + (noise(i, seed + 5) - .3) * 24, 5, seed + i), w * .4 * k, ramp); }
}
/** 上空を覆う雲。(x, y) は雲の下端の中央 */
export function storm(g, x, y, t, { w = 90, ramp = RAMP.storm, lit = 0 }, s) {
  const k = shown(t, 4, .85), seed = Math.floor(s / 60), hot = lit && noise(seed, 3) > .55 ? noise(seed, 4) * 2 - 1 : 9, m = tones(ramp, { steps: 9, fade: .5, top: .97 }), rise = (1 - k) * 16; if (k < .03) return;
  const P = []; for (let i = 0; i < 40; i++) { const p = (i + .5) / 40 * 2 - 1, q = noise(i, 2), low = i % 2; P.push([p * w * 1.08 + Math.sin(s / 1400 + i) * 3, -10 - q * 9 - (low ? 0 : 9) + p * p * -7 - rise + Math.sin(s / 700 + i * 1.7) * 1.2, (8 + noise(i, 5) * 8) * (1 - p * p * .3)]); }
  faded(g, k, () => { for (let c = 0; c < 5; c++) { const a = -w * 1.2 + c * w * .48, L = P.filter(([u, , r]) => u + r > a && u - r < a + w * .48); if (L.length) { g.save(); g.beginPath(); g.rect(quarter(x + a), y - 70, quarter(w * .48), 90); g.clip(); puffs(g, x, y, L, m, s, 0, .06); g.restore(); } } });
  if (hot < 9) { glow(g, x + hot * w * .8, y - 8, 36, '#fff7a8', .9 * k); glow(g, x + hot * w * .8, y - 8, 70, ramp[0], .5 * k); streak(g, jag(x + hot * w * .8 - 14, y - 8, x + hot * w * .8 + 16, y - 3, 7, seed), 1.1, RAMP.volt); }
}
/** 雷の龍。雲から身をくねらせて (x, y) へ降りる */
export function dragon(g, x, y, t, { ramp = RAMP.volt }, s) {
  const P = (q) => [x + (1 - q) * 96 + Math.sin(q * 9.4) * 30 * (1 - q * .55), -18 + (y + 18) * q ** .92], head = Math.min(1, ease.both(clamp(t * 1.12)) * 1.02), n = 56, D = '#4a2c90', B = []; for (let i = n; i >= 0; i--) { const q = head - i * .0098; if (q >= 0) B.push([...P(q), 6 * Math.sin(Math.PI * (1 - i / n) ** .5 * .5 + .2) * (i < 3 ? .92 : 1), i]); } if (B.length < 2) return;
  for (const [X, Y, , i] of B) if (i % 5 === 0) glow(g, X, Y, 20, ramp[3], .5); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [X, Y] of B) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
  dotted(g, x, y, [x - x0 + 18, y - y0 + 18, x1 - x + 18, y1 - y + 18], (c) => {
    c.translate(-x, -y); const run = (m, plus, col, o) => { c.strokeStyle = col; for (let j = 1; j < B.length; j++) { const [X, Y, r] = B[j], [u, v] = B[j - 1], a = Math.atan2(Y - v, X - u), dx = Math.sin(a) * r * o, dy = -Math.cos(a) * r * o; c.lineWidth = Math.max(.5, r * 2 * m + plus); c.beginPath(); c.moveTo(u + dx, v + dy); c.lineTo(X + dx, Y + dy); c.stroke(); } };
    for (let j = 2; j < B.length - 3; j += 2) { const [X, Y, r] = B[j], [u, v] = B[j - 1], a = Math.atan2(Y - v, X - u); for (const [d, l, col] of [[1, 2.2, D], [1, 1.95, ramp[0]], [-1, 1.5, D]]) { c.fillStyle = col; c.beginPath(); c.moveTo(X + Math.cos(a) * r * .5, Y + Math.sin(a) * r * .5); c.lineTo(X + Math.cos(a - d * 2.1) * r * l, Y + Math.sin(a - d * 2.1) * r * l); c.lineTo(X - Math.cos(a) * r * .5, Y - Math.sin(a) * r * .5); c.fill(); } }
    run(1, 1.5, D, 0); run(1, 0, '#c07a28', 0); run(.80, 0, ramp[2], .12); run(.42, 0, ramp[1], .36); run(.12, 0, ramp[0], .62); c.strokeStyle = '#b06a20'; c.lineWidth = .6; for (let j = 2; j < B.length - 2; j += 1) { const [X, Y, r] = B[j], [u, v] = B[j - 1], a = Math.atan2(Y - v, X - u); c.beginPath(); c.arc(X + Math.sin(a) * r * .1, Y - Math.cos(a) * r * .1, r * .62, a - 1.1, a + 1.1); c.stroke(); }
    const [X, Y] = P(head), [u, v] = P(head - .02); c.translate(X, Y); c.rotate(Math.atan2(Y - v, X - u)); if (X < u) c.scale(1, -1); const F = (pts, col) => poly(c, pts, col), L = (a, b, d, e, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + d) / 2 + 2, (b + e) / 2 - 2, d, e); c.stroke(); };
    for (const [p, q] of [[-13, -15], [-18, -10]]) { L(-3, -5, p, q, 3, D); L(-3, -5, p, q, 1.8, ramp[1]); L(-3, -5.4, p, q, .7, ramp[0]); } for (const [a, b] of [[-14, -2], [-13, 5], [-10, 9]]) { F([[-5, -5], [a, b], [-4, 6]], D); F([[-4, -4], [a + 2, b], [-3, 5]], ramp[2]); }
    F([[-7, 1], [5, 2], [13, 6], [12, 8.4], [2, 7.4], [-7, 6]], D); F([[-6, 2], [4, 3.2], [11.6, 6.4], [2, 6.2], [-6, 5]], ramp[2]); F([[-4, 1], [10, 1.4], [11, 5], [-3, 3]], '#7a1c30'); F([[-8, -6.6], [3, -7.4], [9, -5.6], [15.6, -4], [16.6, -.4], [4, 1.2], [-8, 2]], D); F([[-7, -5.4], [3, -6.2], [9, -4.4], [14.4, -3], [15, -1], [4, 0], [-7, 1]], ramp[2]); F([[-6, -4.8], [3, -5.4], [10, -3.4], [3, -3]], ramp[0]); F([[2, -5.4], [7, -6.8], [6, -4]], ramp[1]);
    c.fillStyle = '#ffffff'; for (const q of [7, 10, 13]) F([[q, -.6], [q + 1.6, -.8], [q + .9, 2.4]], '#ffffff'); for (const q of [6, 9]) F([[q, 4.4], [q + 1.4, 4.8], [q + .7, 2.4]], '#ffffff'); c.beginPath(); c.fillStyle = '#d8302c'; c.arc(4, -3, 1.5, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(4, -3.6, .7, .7); for (const w of [[1.4, D], [.7, ramp[0]]]) L(12, -3, 0 + Math.sin(s / 60) * 3, -15, ...w);
  }); const [X, Y] = P(head); glow(g, X, Y, 32, ramp[1], .7); crackle(g, X, Y, 34, 30, Math.floor(s / 40), ramp, 3);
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
  const h = ease.out(clamp(t * 1.7)), k = clamp(t * 1.8 - .8), n = Math.max(40, Math.hypot(x1 - x, y1 - y)); { const p = h; if (k < .9) glow(g, x + (x1 - x) * p, y + (y1 - y) * p + Math.sin(p * 7 + phase - s / 190) * amp * Math.sin(Math.PI * p) - Math.sin(Math.PI * p) * bend, w * 2.6, ramp[1], .6); }
  for (const [q, c, a] of [[1.5, 2, .22], [1, 2, .7], [.62, 1, .85], [.28, 0, .95]]) faded(g, a, () => { for (let i = 0; i <= n; i++) { const p = i / n; if (p > h || p < k) continue; const a = p * 7 + phase - s / 190, W = w * q * Math.sin(Math.PI * clamp(.08 + p * .92)) * (.65 + .35 * Math.sin(a * 1.3)); if (W > .3) { g.fillStyle = ramp[c]; g.fillRect(quarter(x + (x1 - x) * p - .75), quarter(y + (y1 - y) * p + Math.sin(a) * amp * Math.sin(Math.PI * p) - Math.sin(Math.PI * p) * bend - W / 2), quarter(Math.abs(x1 - x) / n) + .25, quarter(W) || .25); } } });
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
  const G = ease.out(clamp(t * 2.2)) * 6.4, { out, tips } = grow(seed), f = t > .8 ? (1 - t) / .2 : 1, rise = clamp(G), R = Math.max(2, out[0][4] * h * .62), top = -out[0][3] * h * rise; if (rise < .02) return; glow(g, x, y - h * .6, h * .95, ramp[3], .4 * f);
  const at = ([a, b, c, d, w, n]) => { const k = clamp(G - n); return k && [a * h, b * h, mix(a, c, k) * h, mix(b, d, k) * h, Math.max(.8, w * h)]; };
  faded(g, f * .95, () => dotted(g, x, y, [h * .82, h * 1.12, h * .82, R * 2.6 + 4], (q) => {
    const trunk = (m, c, o) => { q.fillStyle = c; q.beginPath(); for (const d of [-1, 1]) for (let i = 0; i <= 14; i++) { const p = (d < 0 ? i : 14 - i) / 14, w = R * m * (1 + 1.6 * (1 - p) ** 5 + .08 * Math.sin(p * 9 + d)), X = d * w + o, Y = -p * top; i || d > 0 ? q.lineTo(X, Y) : q.moveTo(X, Y); } q.fill(); for (const [d, l, z] of [[-1, 3.8, .16], [-.5, 2.2, .5], [.45, 2, .46], [1, 3.5, .2], [-.8, 3, .34], [.75, 2.9, .36]]) { q.beginPath(); for (let i = 0; i <= 48; i++) { const p = i / 48, X = d * R * (.4 + l * p * rise) + o * (1 - p), Y = -3 - R * .5 * (1 - p) ** 2 + p * R * z * 3 + Math.sin(p * 7 + d * 4) * R * .16; for (const e of [0]) { q.moveTo(X, Y); q.arc(X, Y, Math.max(.3, R * m * .55 * (1 - p) ** .8 + .25) + e, 0, TAU); } } q.fill(); } };
    const limb = (m, plus, c, max, o) => { q.strokeStyle = c; for (const l of out) { const p = l[5] && l[5] <= max && at(l); if (!p) continue; q.lineWidth = Math.max(.5, p[4] * m + plus); q.beginPath(); q.moveTo(p[0] - p[4] * o, p[1]); q.lineTo(p[2] - p[4] * o, p[3]); q.stroke(); } };
    trunk(1.18, ramp[3], 0); limb(1, 1.5, ramp[3], 9, 0); trunk(.88, ramp[2], -R * .06); limb(.74, 0, ramp[2], 9, .06); trunk(.42, ramp[1], -R * .22); limb(.32, 0, ramp[1], 4, .2); trunk(.13, ramp[0], -R * .34); limb(.12, 0, ramp[0], 3, .26); q.globalCompositeOperation = 'source-atop'; paint(q, -R * 4, -top * 1.9, R * 8, top * 1.9 + R * 2.6, tones([ramp[3], ramp[3], ramp[3], ramp[3]], { steps: 4, fade: 1, top: .62 }), (u, v) => (fbm(u * 24 / R / 8 + fbm(u * .1, v * .06) * .8, v * .03) - .56) * 3.4); q.globalCompositeOperation = 'source-over';
    if (G > 5.4) for (const [m, c, o] of [[1, 3, .8], [.86, 2, 0], [.5, 1, -.9], [.22, 0, -1.4]]) { q.fillStyle = ramp[c]; q.beginPath(); tips.forEach(([a, b], i) => { const r = clamp(G - 5.4) * (3 + noise(i, 4) * 3.4) * Math.max(1, h / 85), X = a * h + o * .6, Y = b * h + Math.sin(s / 300 + i) * .7 + o; for (let j = 0; j < 4; j++) { const e = noise(i, j + 20) * TAU, u = X + Math.cos(e) * r * .55, v = Y + Math.sin(e) * r * .45; q.moveTo(u + r * m * .7, v); q.arc(u, v, r * m * .7, 0, TAU); } }); q.fill(); }
  })); if (G > 5.4) for (let i = 0; i < 14; i++) { const [a, b] = tips[i * 3 % tips.length], u = (s / 1500 + noise(i, 8)) % 1; dot(g, x + a * h + Math.sin(u * 6 + i) * 4, y + b * h + u * h * .5, 1.5 * Math.sin(Math.PI * u) * f, ramp[i % 2]); }
}
/** 光る雫。(x, y) は中央 */
export function drop(g, x, y, t, { r = 8, ramp = RAMP.heal }, s) { const R = r * ease.back(clamp(t * 4)); glow(g, x, y, R * 4, ramp[2], .9); for (const [q, c] of [[1.16, 3], [1, 2], [.76, 1]]) { disc(g, x, y + R * .2, R * q, ramp[c]); for (let j = 0; j < R * 1.5 * q; j++) { const w = R * q * .86 * (1 - j / (R * 1.5 * q)) ** 1.25; g.fillStyle = ramp[c]; g.fillRect(quarter(x - w), quarter(y - R * .3 * q - j), quarter(w * 2), 1); } } disc(g, x - R * .34, y - R * .02, R * .28, ramp[0]); dot(g, x + R * .4, y + R * .6 + Math.sin(s / 90) * .5, 1.5, ramp[0]); }
/** 髑髏の霧。open は口の開き（0〜1） */
export function skull(g, x, y, t, { r = 24, ramp = RAMP.poison }, s) {
  const k = shown(t, 3, .72), R = r * (.5 + .5 * ease.out(clamp(t * 2))), open = R * (.10 + ease.both(clamp(t * 2.4 - .7)) * .42); if (k < .02) return; const X = x + Math.sin(s / 210) * 2, P = []; glow(g, X, y, R * 2.2, ramp[2], .4 * k);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + s / 1300; P.push([Math.cos(a) * R * 1.02, Math.sin(a) * R * 1.0 + R * .2, R * (.34 + noise(i, 2) * .22)]); } faded(g, .62 * k, () => puffs(g, X, y, P, tones(ramp, { steps: 6, fade: .7, top: .85 }), s, clamp(t * 1.6 - .8)));
  const B = R * 1.08, T = R * 1.28, H = T + R * 1.3 + open, dk = '#1c0830';
  faded(g, .94 * k, () => paint(g, X - B, y - T, B * 2, H, tones(ramp, { steps: 10, fade: .1 }), (u, v) => {
    const a = (u - B) / R, b = (v - T) / R, q = Math.abs(a), d = Math.hypot(a, b + .18), jaw = b - open / R; let l = 0; // l は面の明るさ
    if (d < 1) l = .56 - a * .20 - (b + .18) * .34 + (1 - d) * .22; if (b > .3 && b < .80 && q < .60 - (b - .3) * .16) l = Math.max(l, .44 - a * .18 - (b - .3) * .30); if (jaw > .80 && jaw < 1.16 && q < .50 - (jaw - .8) * .32) l = Math.max(l, .42 - a * .18 - (jaw - .8) * .5); if (!l) return 0;
    if (b < .3 && q > .60 && b > -.1) l -= .14; l += (fbm(a * 2.4 + 3, b * 2.4 + 1) - .5) * .26; const crackle = Math.abs(a - .28 - fbm(5, b * 2.2) * .34 + .1); if (b < -.42 && b > -1.05 && crackle < .022) l *= .35;
    if (b > .60 && b < .82 && Math.abs(((a * 4.6 + 50) % 1) - .5) > .40) l *= .3; if (jaw > .78 && jaw < .92 && Math.abs(((a * 5 + 50.5) % 1) - .5) > .40) l *= .3; if (d > .95 && b < .3) l *= .6; return Math.max(.12, l);
  }));
  faded(g, k, () => dotted(g, X, y, [B, T, B, H], (q) => { q.fillStyle = dk; for (const d of [-1, 1]) { q.beginPath(); q.ellipse(d * R * .41, R * .0, R * .29, R * .27, d * .25, 0, TAU); q.fill(); } q.beginPath(); q.moveTo(0, R * .18); q.lineTo(-R * .14, R * .44); q.lineTo(-R * .03, R * .38); q.lineTo(R * .03, R * .38); q.lineTo(R * .14, R * .44); q.fill(); }));
  for (const d of [-1, 1]) { glow(g, X + d * R * .41, y + R * .02, R * .5, '#ff5ad0', k); disc(g, X + d * R * .41, y + R * .03, R * .1, '#ffd0f4'); }
}
/** 地面に咲く大輪の花。(x, y) は中央。open は開き具合を時間で決める */
export function lotus(g, x, y, t, { r = 40, ramp = RAMP.nether, flat = .42 }, s) {
  const k = shown(t, 1.9, .82); if (k < .03) return; glow(g, x, y, r * 1.5 * k, ramp[2], .4); const top = 27 * (1 - k * .55) + r * flat + 6;
  dotted(g, x, y, [r * 1.12 + 2, top + 8, r * 1.12 + 2, r * flat + 8], (c) => {
    for (const [n, q, o, lo] of [[12, 1, 0, 2], [10, .78, .3, 1], [8, .52, .1, 0]]) { const L = Array.from({ length: n }, (_, i) => (i + o) / n * TAU + .13).sort((a, b) => Math.sin(a) - Math.sin(b)); // 奥の花弁から順に描く
      for (const a of L) { const l = r * q * k * (1 + .03 * Math.sin(s / 160 + a * 3)), rise = (1 - k * .8) * 18 + (1 - q) * 11, X = Math.cos(a) * l, Y = Math.sin(a) * l * flat - rise, W = r * .19 * q * k, px = -Math.sin(a) * W, py = Math.cos(a) * W * flat, petal = (m, e) => { c.beginPath(); c.moveTo(0, -1); c.bezierCurveTo(X * .3 + px * 1.5 * m, Y * .3 + py * 1.5 * m, X * .75 + px * 1.7 * m, Y * .8 + py * 1.7 * m, X * e, Y * e - 1); c.bezierCurveTo(X * .75 - px * 1.7 * m, Y * .8 - py * 1.7 * m, X * .3 - px * 1.5 * m, Y * .3 - py * 1.5 * m, 0, -1); };
        const f = c.createLinearGradient(0, 0, X, Y); f.addColorStop(0, ramp[Math.max(0, lo - 1)]); f.addColorStop(.45, ramp[Math.min(3, lo + 1)]); f.addColorStop(.85, ramp[lo]); f.addColorStop(1, ramp[0]); petal(1, 1); c.fillStyle = f; c.fill(); c.lineWidth = .75; c.strokeStyle = '#160426'; c.stroke(); petal(.42, .86); c.globalAlpha = .4; c.fillStyle = ramp[lo ? lo - 1 : 0]; c.fill(); c.globalAlpha = 1; } }
  }); const R = r * .13 * k; glow(g, x, y - 5, r * .6 * (.8 + .2 * Math.sin(s / 90)), ramp[1], .8 * k); disc(g, x, y - 6 * k, R, ramp[1]); disc(g, x, y - 6 * k, R * .7, ramp[0]); for (let i = 0; i < 10; i++) { const u = (s / 900 + noise(i, 3)) % 1, a = noise(i, 1) * TAU; dot(g, x + Math.cos(a) * r * .5 * (1 - u * .6), y - 6 - u * 34, 1.5 * (1 - u) * k + .1, ramp[i % 2]); }
}
/** 画面の幅いっぱいに広がる水面。top は水平線の位置、h は手前までの高さ */
export function sea(g, x, y, t, { top = y, h = 70, ramp = ['#e8fbff', '#58b0ec', '#1c62b4', '#0a2a66'], glint = 1, foam = true }, s) {
  if (h < 1) return; paint(g, -12, top, 344, h, tones(ramp, { steps: 9, fade: .04, top: .94 }), (u, v) => { const p = v / h, q = 1 / (p + .22), X = (u - 172) * q * .028, Y = q * 3.2 - s / 1500, n = fbm(X + s / 2600, Y), m = fbm(X * 2.1 - s / 1700, Y * 2.3 + 8), c = Math.abs(n + (m - .5) * .4 - .5); if (foam && v < 1.6) return .8; return .24 + (1 - p) * .10 + (n - .5) * .5 + (c < .035 ? .34 * glint : 0) + (m > .76 ? .3 * glint : 0) + (foam && v < 4 ? .16 : 0); }, true);
}
