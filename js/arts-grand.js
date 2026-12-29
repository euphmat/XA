// 上級と秘奥義の動きに使用する絵。引数の規則は effects.js と同じ（t は進み具合 0〜1、s は経過時間）
import { RAMP, RAD, TAU, ease, clamp, quarter, dot, disc, glow, line } from './effects.js';
import { paint, fbm, tones } from './paint.js';
import { img, noise } from './gfx.js';
import { MAP } from './icon-map.js';

const shown = (t, a = 6, b = .8) => ease.out(clamp(t * a)) * (t > b ? (1 - t) / (1 - b) : 1);
const faded = (g, a, draw) => { const o = g.globalAlpha; g.globalAlpha = o * clamp(a); draw(); g.globalAlpha = o; };
const poly = (g, pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };

/** アイコンと同じ絵を、小道具として表示する。turn は回転、z は大きさ */
export function prop(g, x, y, t, { id, turn = 0, z = 1, lit }) {
  const [u, v] = MAP[id], k = z * ease.back(clamp(t * 5)) * (t > .88 ? (1 - t) / .12 : 1); if (k <= .02) return; if (lit) glow(g, x, y, 26 * z, lit, .75);
  g.save(); g.translate(quarter(x), quarter(y)); g.rotate(typeof turn === 'function' ? turn(t) : turn); g.scale(k, k); g.drawImage(img.icons, u * 2, v * 2, 48, 48, -12, -12, 24, 24); g.restore();
}
/** 空間の裂け目。(x, y) を通る向き a の線が開き、内側に星空が見える */
export function abyss(g, x, y, t, { len = 180, w = 13, a = -24, ramp = RAMP.dark }, s) {
  const k = Math.sin(Math.PI * clamp(t)) ** .7, C = Math.cos(a * RAD), D = Math.sin(a * RAD), W = w * k, at = (p, o) => [x + C * p * len - D * o, y + D * p * len + C * o], edge = (q) => { const o = []; for (let i = 0; i <= 12; i++) o.push(at(i / 12 * 2 - 1, -Math.sqrt(1 - (i / 6 - 1) ** 2) * W * q + (noise(i, 4) - .5) * W * .3)); for (let i = 12; i >= 0; i--) o.push(at(i / 12 * 2 - 1, Math.sqrt(1 - (i / 6 - 1) ** 2) * W * q + (noise(i, 8) - .5) * W * .3)); return o; };
  glow(g, x, y, len * .5 * k, ramp[1], .5); poly(g, edge(1.35), '#ffffff'); poly(g, edge(1.12), ramp[1]); poly(g, edge(.92), '#0a0418');
  for (let i = 0; i < 46; i++) { const p = noise(i, 1) * 2 - 1, o = (noise(i, 2) * 2 - 1) * W * .8 * Math.sqrt(1 - p * p), [X, Y] = at(p, o), b = .5 + .5 * Math.sin(s / 90 + i * 3); dot(g, X, Y, i % 7 ? .75 : 1.5, b > .6 ? '#ffffff' : i % 3 ? '#b090ff' : '#70a0ff'); }
}
/** 割れて落ちる、空間の破片 */
export function shards(g, x, y, t, { r = 60, n = 16, ramp = ['#ffffff', '#c8b0ff', '#5a3aa0', '#1c0c3c'] }) {
  for (let i = 0; i < n; i++) { const a = noise(i, 1) * TAU, d = r * noise(i, 2) * (1 + t * .8), X = x + Math.cos(a) * d * 1.5, Y = y + Math.sin(a) * d * .7 + t * t * 80, q = (3 + noise(i, 3) * 6) * (1 - t * .6), b = noise(i, 4) * TAU + t * 5 * (i % 2 ? 1 : -1), P = [0, 2.3, 4].map((v) => [X + Math.cos(b + v) * q, Y + Math.sin(b + v) * q * .8]); faded(g, (1 - t) * 1.6, () => { poly(g, P, ramp[2 + (i % 2)]); line(g, ...P[0], ...P[1], 1, ramp[0]); line(g, ...P[1], ...P[2], .75, ramp[1]); }); }
}
/** 左へ押し寄せる波。先端が巻き込みながら崩れる。x は波頭の位置、y は足元 */
export function surge(g, x, y, t, { h = 34, w = 62, ramp = RAMP.water }, s) {
  const k = shown(t, 6, .75), H = h * k * (1 + .05 * Math.sin(s / 70)); if (H < 2) return; glow(g, x + w * .3, y - H * .4, w * .7, ramp[2], .3 * k); const L = 20, T = 9;
  paint(g, x - L, y - H - T, L + w + 12, H + T + 2, tones(ramp, { steps: 9, fade: .3 }), (u, v) => { // 手前へえぐれた面と、後ろへ続く斜面
    const p = (H + T - v) / H, X = u - L; if (p < -.03) return 0; const q = clamp(p), face = Math.sin(Math.PI * Math.min(1, q * 1.05)) * 9 - q ** 4 * 12, tail = 5 + w * (1 - q) ** 1.7, n = fbm(X * .09 + s / 260, v * .11 - s / 420), m = fbm(X * .2 - s / 150, v * .2 + 7), W = Math.max(1, tail - face), z = (X - face) / W;
    const crest = 1 - Math.hypot((X + 3 - (p - 1) * 5) / 11, (p - .97) * H / 6.5), back = X > 4 ? 1 - Math.abs(v - (H + T) + H * (1 - clamp((X - 5) / w) ** .59)) / 3.4 : 0, foam = Math.max(crest * 1.5, back) + (m - .5) * 1.5; // 波頭と背の泡
    if (foam > .28 && (crest > -.35 || back > 0)) return .66 + foam * .4; if (p > 1 || X < face || X > tail) return p < .12 ? (m - .38) * 2.6 * (1 - Math.abs(X - w * .4) / w * 1.4) : 0;
    const line = Math.abs(fbm(z * 1.6 + q * .7, q * 1.4 - s / 330) - .5); return .16 + (1 - z) ** 3 * .34 + (n - .5) * .5 + (line < .05 ? .3 : 0) + q * .1;
  });
  for (let i = 0; i < 14; i++) { const q = (s / 260 + noise(i, 5)) % 1; dot(g, x - 4 - q * 16 * noise(i, 6), y - H + q * q * H * .9 - 3 - noise(i, 2) * 5 * (1 - q), 1.75 * (1 - q * .6), ramp[i % 2]); } // 波頭から落ちるしぶき
}
/** 頭上に生まれる巨大な氷柱。(x, y) は先端 */
export function icefang(g, x, y, t, { h = 54, w = 12, ramp = RAMP.ice }, s) {
  const k = ease.back(clamp(t * 3)), H = h * k; if (H < 2) return; glow(g, x, y - H * .55, h * .8, ramp[3], .8); glow(g, x, y - H * .8, h * .4, ramp[1], .4);
  const fang = (X, Y, H, W, a) => { for (let j = 0; j < H; j += .5) { const p = j / H, v = W * (p < .8 ? (p / .8) ** .85 : 1 - (p - .8) * 1.8) * (1 + (noise(Math.floor(j / 4), a) - .5) * .2), l = quarter(X - v), Z = quarter(Y - j), R = quarter(v * 2), m = quarter(R * (.40 + .08 * Math.sin(j * .11 + a))); if (R < .25) continue; g.fillStyle = ramp[3]; g.fillRect(l - .5, Z, R + 1, .5); g.fillStyle = ramp[1]; g.fillRect(l, Z, m, .5); g.fillStyle = ramp[2]; g.fillRect(l + m, Z, R - m, .5); g.fillStyle = ramp[0]; g.fillRect(l + m - .25, Z, .5, .5); if ((j * 2 + a * 9) % 31 < 5) g.fillRect(l + .5, Z, m * .75, .5); if (fbm(l * .2 + 3, j * .16) > .72) g.fillRect(l + m, Z, (R - m) * .5, .5); } };
  for (const d of [-1, 1]) fang(x + d * w * .82 * k, y - H * .46, H * .5, w * .4 * k, 3 + d); fang(x, y, H, w * k, 3);
  const f = (s / 420) % 1.5; if (f < 1) line(g, x - w * .5, y - H * f, x + w * .4, y - H * f - 5, 1, '#ffffff');
}
/** 尾を引いて飛ぶ怨霊。左を向く。size は大きさ */
export function wraith(g, x, y, t, { size = 1, ramp = RAMP.dark, tail = [1, 0] }, s) {
  const R = 6 * size, k = shown(t, 8, .85); glow(g, x, y, R * 2.6, ramp[1], .6 * k);
  faded(g, .85 * k, () => { for (let i = 13; i > 0; i--) { const p = i / 13, X = x + tail[0] * i * 2.6 * size, Y = y + tail[1] * i * 2.6 * size + Math.sin(i * .7 - s / 60) * 3.4 * p * size; disc(g, X, Y, R * (1 - p) * .95 + .4, ramp[p > .6 ? 3 : 2]); } disc(g, x, y, R + 1, ramp[3]); disc(g, x, y, R, ramp[1]); disc(g, x - R * .2, y - R * .3, R * .55, ramp[0]); });
  for (const d of [-.52, .18]) disc(g, x + R * d, y - R * .1, R * .23, '#12061f'); g.fillStyle = '#12061f'; g.fillRect(quarter(x - R * .5), quarter(y + R * .32), quarter(R * .7), quarter(R * (.24 + .16 * Math.sin(s / 50))));
}
const PETAL = [['#ffffff', '#ffe0ec', '#ff9cc0', '#c04878'], ['#ffffff', '#fffbe0', '#ffe39a', '#e0a955'], ['#ffffff', '#e8dcff', '#b898f0', '#6848b0']];
/** 花の冠。頭上または体の周囲を回る。(x, y) は中央。front は手前側だけを描く */
export function wreath(g, x, y, t, { r = 15, flat = .36, n = 9, size = 1, front = true, back = true }, s) {
  const k = ease.back(clamp(t * 3)) * (t > .85 ? (1 - t) / .15 : 1), R = r * k; if (R < 1) return;
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, near = Math.sin(a) > 0; if (near ? front : back) dot(g, x + Math.cos(a) * R, y + Math.sin(a) * R * flat, 1.75, i % 3 ? '#4c9a3c' : '#a8d860'); }
  for (let i = 0; i < n; i++) { const a = i / n * TAU + s / 900, near = Math.sin(a) > 0; if (!(near ? front : back)) continue; const X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R * flat, P = PETAL[i % 3], q = size * (near ? 1.25 : .95) * k; for (let j = 0; j < 5; j++) { const b = j / 5 * TAU + s / 700; disc(g, X + Math.cos(b) * 1.9 * q, Y + Math.sin(b) * 1.7 * q, 1.5 * q, P[near ? 1 : 2]); } dot(g, X, Y, 1.75 * q, '#ffc850'); }
}
/** 時計の文字盤。spin は針の回転（0〜1 で一周） */
export function clock(g, x, y, t, { r = 30, spin = 0, ramp = RAMP.gold }, s) {
  const k = shown(t, 4, .82), R = r * ease.back(clamp(t * 3)); if (R < 2) return; glow(g, x, y, R * 1.4, ramp[2], .5 * k); faded(g, k, () => {
    for (const [q, w, c] of [[1, 2.5, 3], [1, 1.5, 1], [.8, .75, 2], [.36, .75, 2]]) for (let i = 0; i < 96; i++) { const a = i / 96 * TAU; dot(g, x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, w, ramp[c]); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; line(g, x + Math.cos(a) * R * .84, y + Math.sin(a) * R * .84, x + Math.cos(a) * R * (i % 3 ? .93 : .7), y + Math.sin(a) * R * (i % 3 ? .93 : .7), i % 3 ? 1 : 2, ramp[i % 3 ? 1 : 0]); }
    for (const [q, l, w] of [[spin * 12, .74, 1.25], [spin, .5, 2]]) { const a = q * TAU - Math.PI / 2; line(g, x, y, x + Math.cos(a) * R * l, y + Math.sin(a) * R * l, w + 1, ramp[3]); line(g, x, y, x + Math.cos(a) * R * l, y + Math.sin(a) * R * l, w, ramp[0]); } disc(g, x, y, 2.5, ramp[1]);
  });
}
/** 天から降りる羽根。揺れながら落ちる */
export function plume(g, x, y, t, { fall = 60, sway = 12, ramp = RAMP.light, seed = 1 }) { const X = x + Math.sin(t * 6 + seed) * sway, Y = y + fall * t, a = Math.cos(t * 6 + seed) * .7 + .6, C = Math.cos(a), D = Math.sin(a); faded(g, Math.min(1, t * 6, (1 - t) * 4), () => { for (let i = -5; i <= 5; i++) { const w = (1 - (i / 6) ** 2) * 2.4; dot(g, X + C * i, Y + D * i, w + .75, ramp[2]); dot(g, X + C * i, Y + D * i, w, ramp[i < 0 ? 1 : 0]); } line(g, X - C * 7, Y - D * 7, X + C * 5, Y + D * 5, .5, ramp[3]); }); }
