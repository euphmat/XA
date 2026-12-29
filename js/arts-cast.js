// 術の絵。宙に描く紋、火や水の竜、竜巻、氷の槍、雪の結晶、雷の球、磁石の柱。k は現れた割合（0〜1）、s は経過時間
import { RAMP, TAU, ease, clamp, mix, disc, glow, line as stroke } from './effects.js';

const snap = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** 通過点をなめらかに結ぶ。戻り値の関数は、0から（点の数−1）までの位置を座標に変換する */
export const way = (P) => (t) => { const n = P.length - 1, i = clamp(Math.floor(t), 0, n - 1), q = clamp(t - i), [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(n, i + 2)]], f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * q * q + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * q * q * q); return [f(0), f(1)]; };
const poly = (g, P, color) => { g.fillStyle = color; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };

/**
 * 属性の竜。at(q) は、頭（0）から尾（1）までの位置を返す。範囲外の部分は null を返すと描かない
 */
export function drake(g, at, { ramp = RAMP.fire, size = 8, jaw = .5, alpha = 1, n = 26, mane = 1, dark = null } = {}, s = 0) {
  const [W, L, M, D] = [ramp[0], ramp[1], ramp[2], ramp[3] || ramp[2]], ink = dark || ramp[4] || D, A = g.globalAlpha, P = []; for (let i = 0; i <= n; i++) P.push(at(i / n)); g.globalAlpha = A * alpha;
  const R = (q) => size * (q < .12 ? .62 + q * 2.4 : (1 - q) ** .72 * 1.05); g.globalCompositeOperation = 'lighter'; for (let i = n; i >= 0; i -= 3) if (P[i]) glow(g, P[i][0], P[i][1], R(i / n) * 2.8, M, .34); g.globalCompositeOperation = 'source-over';
  // 背びれは、進む向きに対して後ろへ流れる
  for (let i = n - 1; i > 0; i--) { const p = P[i], a = P[i - 1], b = P[i + 1]; if (!p || !a || !b) continue; const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, f = ux < 0 ? -1 : 1, nx = uy * f, ny = -ux * f, r = R(i / n), h = r * (1.1 + .5 * Math.sin(s / 60 + i * 1.9)) * mane; if (i % 2) for (const [z, w, c] of [[1.35, .7, D], [1, .42, M]]) poly(g, [[p[0] + ux * r * w + nx * r * .5, p[1] + uy * r * w + ny * r * .5], [p[0] - ux * h * 1.1 * z + nx * (r + h * z), p[1] - uy * h * 1.1 * z + ny * (r + h * z)], [p[0] - ux * r * w + nx * r * .5, p[1] - uy * r * w + ny * r * .5]], c); }
  for (const [z, c, o] of [[1.16, ink, 0], [1, D, 0], [.82, M, .12], [.5, L, .3], [.22, W, .4]]) for (let i = n; i >= 1; i--) { const p = P[i], q = P[i - 1]; if (!p || !q) continue; const m = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / Math.max(1, R(i / n) * .5))); for (let j = 0; j < m; j++) { const e = R((i - j / m) / n); disc(g, mix(p[0], q[0], j / m), mix(p[1], q[1], j / m) - e * o, e * z, c); } }
  const h = P[0], b = P[2] || P[1]; if (h && b) { const a = Math.atan2(h[1] - b[1], h[0] - b[0]), z = size * 1.5; g.save(); g.translate(h[0], h[1]); g.rotate(a); if (Math.cos(a) < 0) g.scale(1, -1); g.scale(z, z); const J = .12 + jaw * .5, C = Math.cos(J), S = Math.sin(J), low = (l) => l.map(([x, y]) => [x * C - (y - .1) * S, x * S + (y - .1) * C + .1]);
    for (let i = 0; i < 5; i++) { const y = -.42 + i * .2, w = .2 * Math.sin(s / 50 + i * 2); poly(g, [[-.2, y - .12], [-1.25 - (i % 2) * .4, y * 1.5 - .1 + w], [-.2, y + .14]], i % 2 ? M : D); }
    const top = [[-.62, -.3], [-.15, -.52], [.22, -.5], [.5, -.3], [1.12, -.26], [1.3, -.1], [1.24, .06], [.5, .08], [-.4, .3]], jawl = low([[-.3, .06], [.2, .1], [.98, .1], [1.06, .22], [.55, .4], [-.1, .44]]);
    g.lineJoin = 'round'; g.lineWidth = .16; g.strokeStyle = ink; for (const l of [jawl, top]) { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.stroke(); } if (jaw > .2) { glow(g, .6, .14, .7, W, .9); } poly(g, jawl, D); poly(g, low([[-.1, .14], [.95, .12], [.9, .2], [.4, .3]]), M);
    for (const x of [.55, .75, .95]) poly(g, low([[x, .12], [x + .05, -.06], [x + .11, .12]]), W); poly(g, top, M); poly(g, [[-.5, -.28], [-.12, -.46], [.2, -.44], [.5, -.25], [1.1, -.22], [.4, -.12], [-.3, -.08]], L); for (const x of [.6, .84, 1.06]) poly(g, [[x, .04], [x + .05, .24], [x + .12, .04]], W);
    for (const [q, c] of [[0, ink], [.06, W]]) poly(g, [[.02 - q, -.44], [-.5, -.92 + q], [-1.22 + q * 3, -1.0 + q], [-.62, -.68 + q], [-.3 + q, -.36]], c); poly(g, [[.2, -.3], [.46, -.2], [.24, -.16]], ink); disc(g, .32, -.215, .055, '#ffffff'); disc(g, 1.12, -.14, .04, ink); g.restore(); }
  g.globalAlpha = A;
}

/** 竜巻。回り続ける帯を段に重ねる。k は立ち上がった割合 */
export function cyclone(g, x, y, k, { r = 22, h = 80, ramp = RAMP.wind, spin = 1, alpha = 1, n = 13, lean = 0 } = {}, s = 0) {
  if (k <= 0) return; const A = g.globalAlpha, H = h * Math.min(1.1, k), at = (i) => { const q = i / (n - 1); return [x + Math.sin(s / 170 + q * 4) * r * .16 * q + lean * q * r, y - H * q, r * (.26 + .74 * q ** 1.25) * Math.min(1, .4 + k * .6), q]; }; g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; glow(g, x, y - H * .5, r * 1.8, ramp[2], .3 * alpha); g.globalCompositeOperation = 'source-over';
  const veil = (o, c) => { g.globalAlpha = A * alpha * o; const L = [], Q = []; for (let i = 0; i < n; i++) { const [X, Y, R] = at(i); L.push([X - R, Y]); Q.unshift([X + R, Y]); } poly(g, L.concat(Q), c); };
  for (const back of [true, false]) { veil(back ? .3 : .16, ramp[back ? 3 : 1] || ramp[2]); for (let i = 0; i < n; i++) { const [X, Y, R, q] = at(i), w = (h / n) * (.55 + q * .5), sp = s / (52 + q * 34) * spin; for (let j = 0; j < 3; j++) { const a0 = sp + j * TAU / 3 + i * .9, len = 1.35; for (let m = 0; m < 9; m++) { const a = a0 + spin * m / 9 * len, S = Math.sin(a); if ((S < 0) !== back) continue; const u = m / 9, c = ramp[back ? (u > .5 ? 2 : 3) : u > .82 ? 0 : u > .5 ? 1 : 2] || ramp[2], b = a + spin * len / 9 * 1.25; g.globalAlpha = A * alpha * (back ? .55 : .9) * (.25 + u * .75); g.strokeStyle = c; g.lineWidth = Math.max(.5, w * (.3 + u * .7)); g.beginPath(); g.moveTo(X + Math.cos(a) * R, Y + S * R * .3); g.lineTo(X + Math.cos(b) * R, Y + Math.sin(b) * R * .3); g.stroke(); } } } }
  g.globalAlpha = A;
}

const GLYPH = { // 半径1の円の中の線
  fire: [[[0, -.86], [.74, .43], [-.74, .43], [0, -.86]], [[0, .43], [-.26, .02], [.02, -.06], [0, -.46], [.28, .02], [0, .43]]], ice: [0, 1, 2].map((i) => { const a = i * Math.PI / 3 + Math.PI / 2; return [[Math.cos(a) * .86, Math.sin(a) * .86], [-Math.cos(a) * .86, -Math.sin(a) * .86]]; }).concat([[0, 1, 2, 3, 4, 5, 6].map((i) => [Math.cos(i * Math.PI / 3 + .52) * .46, Math.sin(i * Math.PI / 3 + .52) * .46])]),
  volt: [[[.24, -.88], [-.36, .1], [.12, .06], [-.22, .88], [.42, -.16], [-.04, -.12], [.24, -.88]], [[-.86, -.1], [-.56, .04]], [[.86, .1], [.56, -.04]]], water: [[[-.8, -.2], [-.45, -.5], [-.1, -.2], [.25, -.5], [.6, -.2], [.84, -.36]], [[-.84, .22], [-.5, -.06], [-.15, .22], [.2, -.06], [.55, .22], [.84, .04]], [[-.6, .62], [-.28, .36], [.05, .62], [.38, .36], [.62, .56]]],
};
/** 宙に描く紋。円を引いた後、中の線を書き順に沿って表示する */
export function rune(g, x, y, k, { r = 17, kind = 'fire', ramp = RAMP.fire, alpha = 1, turn = .72 } = {}, s = 0) {
  const A = g.globalAlpha, q = clamp(k * 2), L = GLYPH[kind] || GLYPH.fire, all = L.reduce((n, l) => n + l.length - 1, 0); g.globalAlpha = A * alpha; g.save(); g.translate(x, y); g.scale(turn, 1); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, r * 1.7, ramp[2], .35 + .25 * k); g.globalCompositeOperation = 'source-over';
  for (const [w, c] of [[3, ramp[3] || ramp[2]], [1.5, ramp[1]], [.6, ramp[0]]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 - TAU * q, true); g.stroke(); if (k > .3) { g.lineWidth = w * .6; g.beginPath(); g.arc(0, 0, r * 1.2, s / 500, s / 500 + TAU * .7 * clamp(k * 1.6 - .5)); g.stroke(); g.lineWidth = w; }
    let left = clamp((k - .38) / .56) * all; for (const l of L) for (let i = 1; i < l.length && left > 0; i++, left--) { const e = Math.min(1, left), [a, b] = [l[i - 1], l[i]]; g.beginPath(); g.moveTo(a[0] * r, a[1] * r); g.lineTo(mix(a[0], b[0], e) * r, mix(a[1], b[1], e) * r); g.stroke(); } }
  for (let i = 0; i < 8; i++) if (k > i / 8 * .6 + .3) { const a = i / 8 * TAU + s / 900; disc(g, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, i % 2 ? .75 : 1.25, ramp[i % 2 ? 1 : 0]); }
  g.restore(); g.globalAlpha = A;
}

/** 氷の槍。a は穂先の向き。(x, y) は穂先 */
export function icelance(g, x, y, { a = 180, len = 46, w = 7, ramp = RAMP.ice, alpha = 1 } = {}, s = 0) {
  const A = g.globalAlpha; g.save(); g.globalAlpha = A * alpha; g.translate(x, y); g.rotate(a / 57.2958); if (Math.cos(a / 57.2958) < 0) g.scale(1, -1); glow(g, -len * .4, 0, len * .5, ramp[2], .5); const T = [[0, 0], [-len * .26, -w], [-len * .36, -w * .55], [-len * .8, -w * .42], [-len, 0], [-len * .8, w * .42], [-len * .36, w * .55], [-len * .26, w]]; g.lineJoin = 'miter'; g.strokeStyle = ramp[3] || '#2f5fa8'; g.lineWidth = 1.75; g.beginPath(); T.forEach(([X, Y], i) => i ? g.lineTo(X, Y) : g.moveTo(X, Y)); g.closePath(); g.stroke(); poly(g, T, ramp[2]); poly(g, [[0, 0], [-len * .26, -w], [-len * .36, -w * .55], [-len * .8, -w * .42], [-len, 0], [-len * .3, -w * .08]], ramp[1]); poly(g, [[0, 0], [-len * .25, -w * .92], [-len * .31, -w * .2]], ramp[0]); poly(g, [[-len * .4, -w * .34], [-len * .78, -w * .24], [-len * .5, -w * .06]], '#ffffff');
  for (const [q, l, d] of [[.42, 9, -1], [.55, 7, 1], [.66, 8, -1], [.8, 6, 1]]) poly(g, [[-len * q, d * w * .3], [-len * q - l, d * (w * .4 + l * .5)], [-len * q - l * .45, d * w * .3]], d < 0 ? ramp[1] : ramp[3] || ramp[2]); const f = (s / 260) % 1; disc(g, -len * f, -w * .2, 1, '#ffffff'); g.restore(); g.globalAlpha = A;
}

/** 雪の結晶。枝は中心から伸びる。flat を下げると地面に寝る */
export function crystal(g, x, y, k, { r = 24, a = 0, ramp = RAMP.ice, alpha = 1, flat = 1, w = 1, turn = 1 } = {}) {
  if (k <= 0) return; const A = g.globalAlpha, R = r * Math.min(1.1, k); g.globalAlpha = A * alpha; g.save(); g.translate(x, y); g.scale(turn, flat); g.rotate(a); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, R * 1.35, ramp[2], .42); g.globalCompositeOperation = 'source-over';
  for (const [z, c] of [[3.4, ramp[3] || '#2f5fa8'], [2, ramp[2]], [1, ramp[0]]]) { g.strokeStyle = c; g.lineWidth = z * w * Math.max(.6, r / 26); g.beginPath(); for (let i = 0; i < 6; i++) { const b = i * TAU / 6, C = Math.cos(b), S = Math.sin(b), P = (q, o) => [C * q - S * o, S * q + C * o]; g.moveTo(...P(R * .12, 0)); g.lineTo(...P(R, 0)); for (const [q, l] of [[.42, .3], [.62, .26], [.8, .15]]) if (k > q) for (const d of [-1, 1]) { g.moveTo(...P(R * q, 0)); g.lineTo(...P(R * (q + l * .62), R * l * d)); } const e = P(R * .3, 0), f = [Math.cos(b + TAU / 6) * R * .3, Math.sin(b + TAU / 6) * R * .3]; g.moveTo(...e); g.lineTo(...f); } g.stroke(); }
  for (let i = 0; i < 6; i++) { const b = i * TAU / 6, q = R * 1.02; g.save(); g.rotate(b); poly(g, [[q + r * .11, 0], [q, -r * .06], [q - r * .11, 0], [q, r * .06]], '#ffffff'); g.restore(); } g.restore(); g.globalAlpha = A;
}

/** 雷の球。周囲へ細い放電が走る */
export function plasma(g, x, y, r = 7, { ramp = RAMP.volt, alpha = 1 } = {}, s = 0) {
  const A = g.globalAlpha; g.globalAlpha = A * alpha; g.globalCompositeOperation = 'lighter'; glow(g, x, y, r * 3.4, ramp[2], .8); g.globalCompositeOperation = 'source-over'; const e = Math.floor(s / 45); g.lineCap = 'round'; for (let i = 0; i < 6; i++) { let a = snap(e, i) * TAU, X = x + Math.cos(a) * r * .7, Y = y + Math.sin(a) * r * .7; for (let j = 0; j < 3; j++) { a += (snap(e + i, j + 9) - .5) * 1.9; const l = r * (.5 + snap(e, i * 7 + j) * .6), X1 = X + Math.cos(a) * l, Y1 = Y + Math.sin(a) * l; stroke(g, X, Y, X1, Y1, 1.6 - j * .4, ramp[1]); stroke(g, X, Y, X1, Y1, .6, '#ffffff'); X = X1; Y = Y1; } }
  disc(g, x, y, r, ramp[2]); disc(g, x, y, r * .8, ramp[1]); disc(g, x - r * .12, y - r * .12, r * .55, '#ffffff'); g.globalAlpha = A;
}

/** 磁石の柱。宙に浮く黒鉄の角柱で、tone の色の帯が光る */
export function pylon(g, x, y, { h = 46, w = 11, tone = '#ff5a4a', tilt = 0, alpha = 1, lit = .5 } = {}, s = 0) {
  const A = g.globalAlpha; g.save(); g.globalAlpha = A * alpha; g.translate(x, y); g.rotate(tilt); glow(g, 0, 0, h * .8, tone, .25 + lit * .4); const H = h / 2, B = w / 2, T = [[0, -H], [B, -H * .62], [B, H * .62], [0, H], [-B, H * .62], [-B, -H * .62]]; g.strokeStyle = '#0c0a14'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); T.forEach(([X, Y], i) => i ? g.lineTo(X, Y) : g.moveTo(X, Y)); g.closePath(); g.stroke(); poly(g, T, '#3a3a52'); poly(g, [[0, -H], [-B, -H * .62], [-B, H * .62], [0, H], [-B * .1, H * .5], [-B * .1, -H * .5]], '#6c7090'); poly(g, [[0, -H], [-B, -H * .62], [-B * .1, -H * .5]], '#b4bcd8'); poly(g, [[0, H], [B, H * .62], [-B * .1, H * .5]], '#22202e');
  for (const q of [-.36, 0, .36]) { const u = .55 + .45 * Math.sin(s / 90 + q * 6); g.globalAlpha = A * alpha * (.5 + lit * .5 * u); g.fillStyle = tone; g.fillRect(-B, H * q - 1.6, w, 3.2); g.fillStyle = '#ffffff'; g.globalAlpha = A * alpha * lit * u; g.fillRect(-B, H * q - .6, w, 1.2); } g.restore(); g.globalAlpha = A;
}
/** 砕けて飛び散る大きな氷の破片。(x, y) は中心。面ごとに明るさを変え、回りながら放物線を描いて落ちる */
export function smash(g, x, y, t, { r = 40, h = 44, n = 13, ramp = RAMP.ice, seed = 1, fall = 56 }) {
  const A = g.globalAlpha, e = 1 - (1 - t) ** 3; g.globalAlpha = A * clamp((1 - t) * 2.6); g.lineJoin = 'round';
  for (let i = 0; i < n; i++) { const b = (i + snap(i, seed) * .8) / n * 6.283, d = r * (.35 + snap(i, seed + 3)) * e, X = x + Math.cos(b) * (d + 5), Y = y + Math.sin(b) * d * .8 + (snap(i, seed + 9) - .5) * h * .7 * (1 - t) + fall * t * t, z = (5 + snap(i, seed + 5) * 9) * (1 - t * .45), a = b + t * (snap(i, seed + 7) - .5) * 11, P = [0, 1, 2, 3].map((j) => { const q = a + j * 1.571 + snap(i * 5 + j, seed) * .7, l = z * (j % 2 ? .5 : 1.15); return [X + Math.cos(q) * l, Y + Math.sin(q) * l]; }), lit = Math.sin(a * 2) > 0;
    poly(g, P, ramp[lit ? 1 : 2]); poly(g, [P[0], P[1], P[2]], ramp[lit ? 0 : 3] || ramp[2]); }
  g.globalAlpha = A;
}
