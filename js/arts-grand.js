// 上級と秘奥義の動きに使用する絵。引数の規則は effects.js と同じ（t は進み具合 0〜1、s は経過時間）
import { RAMP, RAD, TAU, ease, clamp, mix, quarter, dot, disc, glow, line, ring } from './effects.js';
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
/** 巨大な剣。(x, y) は鍔の位置、a は切っ先の向き（度。90 は真下） */
export function greatsword(g, x, y, t, { len = 80, w = 9, ramp = RAMP.fire, a = 90, grip = true }, s) {
  const k = ease.out(clamp(t * 4)) * (t > .85 ? (1 - t) / .15 : 1), L = len * k, C = Math.cos(a * RAD), D = Math.sin(a * RAD); if (L < 2) return; glow(g, x + C * L * .5, y + D * L * .5, len * .55, ramp[2], .5 * k);
  const at = (d, o) => [x + C * d - D * o, y + D * d + C * o], side = (q) => [at(0, -w * q), at(L * .82, -w * q * .82), at(L * (q > .9 ? 1.03 : 1), 0), at(L * .82, w * q * .82), at(0, w * q)];
  poly(g, side(1.3), ramp[ramp.length - 1]); poly(g, side(1), ramp[2]); poly(g, [at(0, -w), at(L * .82, -w * .82), at(L, 0), at(0, 0)], ramp[1]); poly(g, [at(0, -w * .22), at(L * .9, 0), at(0, w * .22)], ramp[0]);
  for (let i = 0; i < 9; i++) { const d = L * (.1 + i * .09), [X, Y] = at(d, (i % 2 ? 1 : -1) * w * (.95 + .25 * Math.sin(s / 50 + i * 2))); dot(g, X, Y, 2.5, ramp[1]); }
  if (grip) { line(g, ...at(-1, -w * 1.7), ...at(-1, w * 1.7), 4, RAMP.gold[3]); line(g, ...at(-1, -w * 1.6), ...at(-1, w * 1.6), 2, RAMP.gold[1]); line(g, ...at(-2, 0), ...at(-w * 1.6, 0), 3.5, RAMP.wood[2]); disc(g, ...at(-w * 1.7, 0), 2.5, RAMP.gold[2]); }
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
/** 上空から落ちる滝。(x, y) は水面の中央、top は上端 */
export function cascade(g, x, y, t, { w = 30, top = -10, ramp = RAMP.water }, s) {
  const fall = ease.in(clamp(t * 4.5)), dry = ease.in(clamp(t * 3.4 - 2.4)), y0 = mix(top, y, dry), y1 = mix(top, y, fall); if (y1 - y0 < 2) return; glow(g, x, (y0 + y1) / 2, w * 1.7, ramp[2], .35);
  for (let j = y0; j < y1; j += 1) { const q = w * (1 + .05 * Math.sin(j * .16 - s / 60)); g.fillStyle = ramp[3]; g.fillRect(quarter(x - q - 1), quarter(j), quarter(q * 2 + 2), 1); g.fillStyle = ramp[2]; g.fillRect(quarter(x - q), quarter(j), quarter(q * 2), 1); }
  for (let i = 0; i < w * 2.6; i++) { const X = x + (noise(i, 1) * 2 - 1) * w, v = (s * (.42 + noise(i, 2) * .3) + noise(i, 3) * 300) % Math.max(20, y1 - y0 + 30), L = 9 + noise(i, 4) * 22, Y = y0 + v - 20; const a = Math.max(y0, Y), b = Math.min(y1, Y + L); if (b > a) { g.fillStyle = ramp[i % 4 === 0 ? 3 : i % 3 ? 1 : 0]; g.fillRect(quarter(X), quarter(a), i % 4 === 1 ? 1.75 : 1, quarter(b - a)); } }
  if (fall >= 1 && t < .92) for (let i = 0; i < 16; i++) { const p = i / 15 * 2 - 1, r = 4 + 3 * Math.abs(Math.sin(s / 55 + i * 1.7)); disc(g, x + p * w * 1.25, y - Math.abs(Math.sin(s / 70 + i * 2)) * 4 + (1 - p * p) * 2, r * (1 - dry), ramp[i % 3 === 0 ? 1 : 0]); }
}
/** 左へ押し寄せる波。先端が巻き込みながら崩れる。x は波頭の位置、y は足元 */
export function surge(g, x, y, t, { h = 34, w = 62, ramp = RAMP.water }, s) {
  const k = shown(t, 6, .75), H = h * k * (1 + .05 * Math.sin(s / 70)); if (H < 2) return; glow(g, x + w * .3, y - H * .4, w * .7, ramp[2], .3 * k);
  const face = (p) => x + Math.sin(Math.PI * Math.min(1, p * 1.05)) * 9 - p ** 4 * 12, tail = (p) => x + 5 + w * (1 - p) ** 1.7; // 手前へえぐれた面と、後ろへ続く斜面
  for (let j = 0; j < H; j += .5) { const p = j / H, L = face(p), R = Math.max(L + 1, tail(p)), Y = quarter(y - j), W = R - L, fill = (a, b, c) => { if (b > a) { g.fillStyle = c; g.fillRect(quarter(L + W * a), Y, quarter(W * (b - a)) || .25, .5); } }; g.fillStyle = ramp[3]; g.fillRect(quarter(L - 1), Y, quarter(W + 2), .5); fill(.16 * (1 - p), 1, ramp[2]); for (let n = 0; n < 5; n++) { const a = (n / 5 + noise(n, 3) * .1 + p * .16 + Math.sin(j * .3 + s / 60 + n) * .012) % 1, v = .05 + .03 * Math.sin(s / 50 + n * 2 + j * .2); fill(a, a + v, n % 2 ? ramp[1] : ramp[3]); } fill(0, .045, ramp[1]); }
  for (let i = 0; i < 22; i++) { const q = i / 21, X = q < .4 ? face(1) + q * 16 : x + 6 + (q - .4) * w * 1.35, p = q < .4 ? 1 : 1 - ((X - x - 5) / w) ** .59, r = (q < .4 ? 3.6 : 2.4 * (1 - q) + 1) * k * (.7 + .5 * noise(i, Math.floor(s / 60))); disc(g, X, y - H * clamp(p) + Math.sin(s / 45 + i) * 1.2, r, ramp[i % 3 === 0 ? 1 : 0]); }
  for (let i = 0; i < 9; i++) { const q = (s / 260 + noise(i, 5)) % 1; dot(g, face(1) - 2 - q * 14 * noise(i, 6), y - H + q * q * H * .9 - 3, 2.25 * (1 - q * .5), ramp[i % 2]); } // 波頭から落ちるしぶき
}
/** 頭上に生まれる巨大な氷柱。(x, y) は先端 */
export function icefang(g, x, y, t, { h = 54, w = 12, ramp = RAMP.ice }, s) {
  const k = ease.back(clamp(t * 3)), H = h * k; if (H < 2) return; glow(g, x, y - H * .55, h * .6, ramp[3], .8);
  for (let j = 0; j < H; j++) { const p = j / H, W = w * k * (p < .8 ? (p / .8) ** .85 : 1 - (p - .8) * 1.8) * (1 + (noise(Math.floor(j / 5), 3) - .5) * .18), Y = quarter(y - j); g.fillStyle = ramp[3]; g.fillRect(quarter(x - W - 1), Y, quarter(W * 2 + 2), 1); g.fillStyle = ramp[2]; g.fillRect(quarter(x - W), Y, quarter(W * 2), 1); g.fillStyle = ramp[1]; g.fillRect(quarter(x - W), Y, quarter(W * .95), 1); g.fillStyle = ramp[0]; g.fillRect(quarter(x - W * .62), Y, Math.max(.75, W * .28), 1); }
  for (const d of [-1, 1]) for (let j = 0; j < H * .45; j++) { const p = j / (H * .45), W = w * .34 * p, X = x + d * w * .86 * k, Y = quarter(y - H * .5 - j); g.fillStyle = ramp[3]; g.fillRect(quarter(X - W - .5), Y, quarter(W * 2 + 1), 1); g.fillStyle = ramp[d < 0 ? 1 : 2]; g.fillRect(quarter(X - W), Y, quarter(W * 2), 1); }
  const f = (s / 420) % 1.5; if (f < 1) line(g, x - w * .5, y - H * f, x + w * .4, y - H * f - 5, 1.5, '#ffffff');
}
/** 雷神の太鼓。beat は直前に打たれてからの進み具合（0〜1） */
export function drum(g, x, y, t, { r = 9, beat = 1, ramp = RAMP.volt }) {
  const k = ease.back(clamp(t * 5)) * (t > .9 ? (1 - t) / .1 : 1), hot = 1 - clamp(beat), R = r * k * (1 + hot * .28); if (R < 1) return; glow(g, x, y, R * (1.8 + hot * 1.6), ramp[2], .45 + hot * .5);
  disc(g, x, y, R + 1.5, '#1a1030'); disc(g, x, y, R, '#b03048'); disc(g, x, y, R * .8, RAMP.gold[2]); disc(g, x, y, R * .7, hot > .3 ? '#ffffff' : '#f4e8c8'); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + t * 3, q = R * .34; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, R * .19, ramp[3]); dot(g, x + Math.cos(a + .8) * q * 1.4, y + Math.sin(a + .8) * q * 1.4, R * .14, ramp[3]); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dot(g, x + Math.cos(a) * R * .9, y + Math.sin(a) * R * .9, 1.25, '#fff3b0'); } if (hot > .05) ring(g, x, y, beat, { r: r * 2.6, w: 2.5, ramp });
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
/* 大地の巨人。体の部分ごとに、岩の割れ目と面の明暗を計算して描く（x は -0.5〜0.5、y は足元からの高さ） */
const BODY = [[[-.24, .02], [.24, .02], [.3, .2], [.2, .36], [-.2, .36], [-.3, .2]], [[-.27, .3], [.27, .3], [.36, .52], [.28, .7], [-.28, .7], [-.36, .52]], ...[-1, 1].flatMap((d) => [[[d * .24, .72], [d * .46, .7], [d * .52, .54], [d * .38, .44], [d * .26, .52]], [[d * .36, .47], [d * .52, .5], [d * .56, .24], [d * .5, .1], [d * .36, .13], [d * .33, .3]], [[d * .32, .15], [d * .56, .15], [d * .57, .02], [d * .46, -.03], [d * .33, .01]]]), [[-.13, .66], [.13, .66], [.16, .8], [.1, .92], [-.08, .93], [-.16, .8]]];
const inside = (l, x, y) => { let r = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, d] = l[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; }, stones = {};
function stoneArt(h) {
  if (stones[h]) return stones[h]; const N = Math.round(h * 2), c = document.createElement('canvas'), g = c.getContext('2d'), R = [...RAMP.earth].map((v) => v), hex = (v) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)); c.width = Math.round(N * 1.2); c.height = N + 8; const im = g.createImageData(c.width, c.height), put = (X, Y, v) => { const k = (Y * c.width + X) * 4, q = hex(v); im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255; };
  BODY.forEach((l, n) => {
    const xs = l.map((v) => v[0]), ys = l.map((v) => v[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), seeds = Array.from({ length: 5 + Math.round((x1 - x0) * (y1 - y0) * 90) }, (_, i) => [x0 + (x1 - x0) * noise(i, n + 11), y0 + (y1 - y0) * noise(i, n + 31), noise(i, n + 51)]);
    for (let Y = 0; Y < c.height; Y++) for (let X = 0; X < c.width; X++) {
      const x = (X + .5) / N - .6, y = 1 - (Y + .5) / N; if (x < x0 - .02 || x > x1 + .02 || y < y0 - .02 || y > y1 + .02) continue; const w = (noise(Math.floor(x * 46), Math.floor(y * 46) + n) - .5) * .012; if (!inside(l, x + w, y + w)) continue; if (!inside(l, x + w - .012, y + w) || !inside(l, x + w + .012, y + w) || !inside(l, x + w, y + w - .012) || !inside(l, x + w, y + w + .012)) { put(X, Y, R[4]); continue; }
      let a = 9, b = 9, k = 0; seeds.forEach(([u, v], i) => { const d = Math.hypot(u - x, (v - y) * 1.15); if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); if (b - a < .008) { put(X, Y, R[4]); continue; } const s = seeds[k], lit = .5 + (s[2] - .5) * .5 + (s[0] - x) * 5 + (y - s[1]) * 5 + (.5 - (x + .5)) * .35 + (y - .5) * .3 + ((X >> 1) + (Y >> 1)) % 2 * .06; put(X, Y, R[lit > .98 ? 0 : lit > .68 ? 1 : lit > .36 ? 2 : 3]);
      if (n !== 1 && y > y1 - .035 - .03 * noise(Math.floor(X / 5), n)) put(X, Y, ['#2f6a3c', '#58a850', '#98d468'][Math.floor(noise(X >> 1, Y >> 1) * 2.99)]);
    }
  }); g.putImageData(im, 0, 0); return (stones[h] = c);
}
/** 大地の巨人。(x, y) は足元の中央。地面からせり上がる */
export function colossus(g, x, y, t, { h = 96, ramp = RAMP.earth }, s) {
  const k = ease.out3(clamp(t * 2.6)), f = t > .8 ? (1 - t) / .2 : 1, c = stoneArt(h), W = c.width / 2, H = c.height / 2, v = Math.max(1, Math.round(c.height * k)), P = (a, b) => [x + a * h, y + (1 - k) * h - b * h]; glow(g, x, y - h * .55, h * .85, ramp[2], .45 * f);
  faded(g, .96 * f, () => g.drawImage(c, 0, 0, c.width, v, quarter(x - W / 2), quarter(y - H * k), W, v / 2)); const pulse = .7 + .3 * Math.sin(s / 90); if (k < .6) return;
  for (const d of [-.055, .055]) { const [X, Y] = P(d, .81); faded(g, f, () => { disc(g, X, Y, 4.5, '#38241c'); }); glow(g, X, Y, 11, '#ffc850', f * pulse); faded(g, f, () => { dot(g, X, Y, 4, '#ffc850'); dot(g, X, Y, 2.5, '#ffffff'); }); }
  for (let i = 0; i < 7; i++) { let [X, Y] = P(noise(i, 1) * .5 - .25, .3 + noise(i, 2) * .38); glow(g, X, Y, 7, '#ffb040', .6 * f * pulse); for (let j = 0; j < 4; j++) { const a = X + (noise(i, j + 3) - .5) * 9, b = Y + 3; line(g, X, Y, a, b, 1.25, j % 2 ? '#ffc850' : '#fff3b0'); X = a; Y = b; } }
}
/** 天から降りる羽根。揺れながら落ちる */
export function plume(g, x, y, t, { fall = 60, sway = 12, ramp = RAMP.light, seed = 1 }) { const X = x + Math.sin(t * 6 + seed) * sway, Y = y + fall * t, a = Math.cos(t * 6 + seed) * .7 + .6, C = Math.cos(a), D = Math.sin(a); faded(g, Math.min(1, t * 6, (1 - t) * 4), () => { for (let i = -5; i <= 5; i++) { const w = (1 - (i / 6) ** 2) * 2.4; dot(g, X + C * i, Y + D * i, w + .75, ramp[2]); dot(g, X + C * i, Y + D * i, w, ramp[i < 0 ? 1 : 0]); } line(g, X - C * 7, Y - D * 7, X + C * 5, Y + D * 5, .5, ramp[3]); }); }
