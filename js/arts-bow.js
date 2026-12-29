// 弓と罠の絵。大きな矢、渦を巻いて穿つ矢、光の大弓、照準、狩りの印、羽根、影を縫う糸、闇の魔物、鉄の大顎、七色の帯。k は現れた割合（0〜1）、s は経過時間
import { RAMP, TAU, RAD, ease, clamp, mix, disc, glow, line as stroke } from './effects.js';
import { paint, tones, dotted, fbm, aimed } from './paint.js';

const snap = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const poly = (c, P, fill, edge, w = .75) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.stroke(); } };
const faded = (g, a, draw) => { if (a <= .01) return; const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, a); draw(); g.globalAlpha = o; };
const INK = '#17121f';
export const IRON = ['#ffffff', '#c8d4e6', '#7c88a4', '#3c4258', '#1c1a26'], HUNT = ['#fff4d8', '#ffc45c', '#f0702c', '#a02420', '#3c0c18'], SPIRIT = ['#f0fff4', '#a8f4cc', '#4cc090', '#1c6454', '#0c2c30'];

/**
 * 大きな矢。(x, y) は矢じりの先、a は進む向き（度。180 は左）。背後に、揺らぐ光の尾を引く
 * len は矢の長さ、w は光の太さ、tail は尾の長さ、head は矢じりの大きさ
 */
export function dart(g, x, y, { a = 180, len = 30, w = 4.5, ramp = RAMP.wind, tail = 46, head = 1, alpha = 1, roll = 0 } = {}, s = 0) {
  const A = a * RAD, L = len + tail, W = w * 2.6, C = Math.cos(A), D = Math.sin(A); faded(g, alpha, () => {
    glow(g, x - C * len * .4, y - D * len * .4, len * .8, ramp[2], .6); glow(g, x - C * 3, y - D * 3, w * 3 + 5, ramp[1], .8);
    if (tail > 0) aimed(g, x, y, A, () => paint(g, -L, -W, L + 5, W * 2, tones(ramp, { steps: 8, fade: .4, top: .95 }), (u, v) => { const p = (L - u) / L; if (p < -.06) return 0; const n = fbm(u * .055 + s / 46, v * .32 + 5), q = w * (p < .1 ? Math.sqrt(clamp((p + .06) / .16)) : (1 - (p - .1) / .9) ** .8) * (.55 + .8 * n) + .15, d = Math.abs(v - W); if (d > q * 1.7) return 0; return clamp(1.12 - d / q * .62 - p * .5 - Math.max(0, p - .3) * n * .7); }));
    const B = len + 7; dotted(g, x, y, [B, B, B, B], (c) => { c.rotate(A); const z = head, H = 11 * z, lw = Math.abs(Math.cos(roll)), hw = (2 + 3.2 * lw) * z;
      c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-H * .6, 0); c.lineTo(-len, 0); c.stroke(); c.strokeStyle = ramp[1]; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-H * .6, 0); c.lineTo(-len, 0); c.stroke();
      for (const d of [-1, 1]) { const f = (1.6 + 3 * Math.abs(Math.cos(roll + .5))) * Math.min(1.3, z) * d; poly(c, [[-len + 9, 0], [-len + 5, f], [-len - 3, f * 1.15], [-len, 0]], ramp[2], INK, .8); poly(c, [[-len + 8, 0], [-len + 5, f * .6], [-len - 1, f * .7], [-len + 1, 0]], ramp[0]); }
      poly(c, [[1, 0], [-H, hw + .9], [-H * .62, 0], [-H, -hw - .9]], INK); poly(c, [[0, 0], [-H * .92, -hw], [-H * .62, 0]], ramp[0]); poly(c, [[0, 0], [-H * .92, hw], [-H * .62, 0]], ramp[1]); c.strokeStyle = '#ffffff'; c.lineWidth = .6; c.beginPath(); c.moveTo(-.5, 0); c.lineTo(-H * .62, 0); c.stroke(); });
  });
}
/** 矢を包んで回る、錐のような渦。(x, y) は先端 */
export function gyre(g, x, y, { a = 180, len = 40, r = 13, ramp = RAMP.sky, turns = 1.6, alpha = 1, n = 3, front = true } = {}, s = 0) {
  const A = a * RAD, C = Math.cos(A), D = Math.sin(A), N = 22, o = g.globalAlpha; for (let j = 0; j < n; j++) { let P = null; for (let i = 0; i <= N; i++) { const p = i / N, t = p * turns * TAU - s / 24 + j / n * TAU, R = r * p ** .75, z = Math.cos(t), X = -p * len, Y = Math.sin(t) * R, q = [x + C * X - D * Y, y + D * X + C * Y]; if (P && (z > 0) === front) { g.globalAlpha = o * alpha * (1 - p * .75) * (front ? 1 : .5); stroke(g, ...P, ...q, 1 + p * 2.6, ramp[front ? 2 : 3]); stroke(g, ...P, ...q, .5 + p * 1.1, ramp[front ? 0 : 2]); } P = q; } } g.globalAlpha = o;
}
/**
 * 光の大弓。(x, y) は握り、a は狙う向き（度）。pull は弦を引いた量。羽のような刃が上下に並ぶ
 * 弦を番える位置は nock() で求める
 */
export const nock = (x, y, { a = 180, h = 90, pull = 0 } = {}) => { const d = h * (.17 + .3 * pull); return [x - Math.cos(a * RAD) * d, y - Math.sin(a * RAD) * d]; };
export function arcbow(g, x, y, k, { a = 180, h = 90, pull = 0, ramp = RAMP.light, w = 5, alpha = 1, fins = 3, string = true } = {}, s = 0) {
  const q = ease.out(clamp(k)), B = h * .62 + 10; if (q < .03) return; const at = (p) => { const m = Math.abs(p); return [h * (.05 - .24 * m ** 1.7 - pull * .09 * m * m + .13 * clamp((m - .78) / .22) ** 1.5), p * h * .5 * (1 - pull * .07)]; }; glow(g, x - Math.cos(a * RAD) * h * .08, y - Math.sin(a * RAD) * h * .08, h * .5, ramp[2], .34 * alpha * q);
  faded(g, alpha * Math.min(1, k * 3), () => dotted(g, x, y, [B, B, B, B], (c) => { c.rotate(a * RAD); if (Math.cos(a * RAD) < 0) c.scale(1, -1); const N = 14;
    for (const d of [-1, 1]) { const L = [], R = []; for (let i = 0; i <= N * q; i++) { const p = i / N, [X, Y] = at(p * d), [U, V] = at(Math.min(1, p + .03) * d), l = Math.hypot(U - X, V - Y) || 1, t = w * (1 - p) ** .7 * (.9 + .25 * Math.sin(p * 9)) * .5 + .7; L.push([X - (V - Y) / l * t * d, Y + (U - X) / l * t * d]); R.unshift([X + (V - Y) / l * t * d, Y - (U - X) / l * t * d]); }
      for (let i = 0; i < fins; i++) { const p = .2 + i * .2, f = clamp(q * 2 - p * 1.6), [X, Y] = at(p * d), l = h * (.2 - i * .035) * f; if (f > 0) { const T = [X + l * .75, Y + l * .78 * d], M = [X + l * .2, Y + l * .56 * d]; poly(c, [[X, Y - 3 * d], T, M, [X - 1, Y + 4.4 * d]], ramp[1], INK, 1.1); poly(c, [[X, Y - 1.6 * d], T, [X + l * .3, Y + l * .5 * d]], ramp[0]); } }
      if (L.length > 1) { poly(c, L.concat(R), ramp[2], INK, 1.6); c.strokeStyle = ramp[0]; c.lineWidth = Math.max(.8, w * .24); c.beginPath(); for (let i = 0; i < L.length; i++) { const [X, Y] = at(i / N * d); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); } }
    if (q > .9 && string) { const n = -h * (.17 + .3 * pull); for (const [z, l] of [[ramp[2], 1.5], [ramp[0], .7]]) { c.strokeStyle = z; c.lineWidth = l; c.beginPath(); c.moveTo(...at(-1)); c.lineTo(pull > .02 ? n : at(1)[0], 0); c.lineTo(...at(1)); c.stroke(); } }
    c.fillStyle = INK; c.fillRect(h * .05 - w * .7, -w * .95, w * 1.4, w * 1.9); c.fillStyle = ramp[1]; c.fillRect(h * .05 - w * .45, -w * .7, w * .9, w * 1.4); disc(c, h * .05, 0, w * .32, '#ffffff'); }));
}

/** 狩人の照準。lock が進むほど、外側の輪と4本の牙が中心へ寄る */
export function reticle(g, x, y, k, { r = 20, ramp = RAMP.gold, lock = 1, alpha = 1, spin = 1 } = {}, s = 0) {
  const q = ease.out3(clamp(k * 2.5)), R = r * mix(1.9, 1, lock) * q, f = alpha * Math.min(1, k * 6), B = R * 1.6 + 4; if (R < 2) return; glow(g, x, y, R * 1.2, ramp[2], .22 * f); faded(g, f, () => dotted(g, x, y, [B, B, B, B], (c) => { const t = s / 700 * spin + (1 - lock) * 2.4 * spin; c.lineCap = 'butt';
    for (const [z, l, u] of [[INK, 3.2, .06], [ramp[1], 1.5, 0]]) { c.strokeStyle = z; c.lineWidth = l; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, R, t + i * TAU / 3 + .16 - u, t + (i + 1) * TAU / 3 - .16 + u); c.stroke(); } c.lineWidth = l * .7; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(0, 0, R * .66, -t * 1.6 + i * TAU / 4 + .3 - u, -t * 1.6 + (i + 1) * TAU / 4 - .3 + u); c.stroke(); } }
    for (let i = 0; i < 24; i++) { const b = i / 24 * TAU + t, e = i % 6 ? 1.1 : 1.2; c.strokeStyle = ramp[2]; c.lineWidth = .9; c.beginPath(); c.moveTo(Math.cos(b) * R * 1.05, Math.sin(b) * R * 1.05); c.lineTo(Math.cos(b) * R * e, Math.sin(b) * R * e); c.stroke(); }
    for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * TAU / 4 + TAU / 8 * (1 - lock)); const d = mix(1.5, .34, lock) * R, l = R * .5; poly(c, [[d, 0], [d + l, 2.6 + R * .05], [d + l * .74, 0], [d + l, -2.6 - R * .05]], ramp[0], INK, 1.3); poly(c, [[d, 0], [d + l * .9, 2 + R * .04], [d + l * .74, 0]], ramp[1]); c.restore(); } disc(c, 0, 0, 2, INK); disc(c, 0, 0, 1.1, ramp[0]); }));
}
/** 狩りの印。縦長の瞳と、上下の牙が、焼き付くように現れる */
export function brand(g, x, y, k, { r = 18, ramp = HUNT, alpha = 1 } = {}, s = 0) {
  if (k <= 0) return; const R = r * 1.25; glow(g, x, y, r * 1.5, ramp[2], .5 * alpha * Math.min(1, k * 2)); faded(g, alpha, () => paint(g, x - R, y - R, R * 2, R * 2, tones(ramp, { steps: 9, fade: .3 }), (u, v) => {
    const X = (u - R) / r, Y = (v - R) / r, d = Math.hypot(X, Y), n = fbm(X * 2.4 + 7, Y * 2.4 + 3), hot = clamp(k * 1.7 - d * .5 - n * .5); if (hot <= 0) return 0; let e = 0; const lid = .46 * (1 - (X / .96) ** 2), z = Math.abs(Math.abs(Y) - lid); if (Math.abs(X) < .96) e = Math.max(e, 1 - z / .085); e = Math.max(e, 1 - Math.hypot(X / .1, Y / .4) ** 3, Math.abs(d - .3) < .05 ? .7 : 0);
    for (const b of [-.5, 0, .5]) { const h = Math.abs(Y) - (.56 - Math.abs(b) * .3), t = h / (b ? .42 : .6); if (t > 0 && t < 1) e = Math.max(e, 1.1 - Math.abs(X - b * (1 + t * .5)) / (.13 * (1 - t) + .008)); } return e <= 0 ? 0 : Math.min(1, e) * (.45 + .55 * hot) + (hot < .25 ? .3 : 0) - (k > .99 ? 0 : Math.max(0, .4 - hot)); }));
}
/** 羽根。(x, y) は羽軸の根元、a は羽先の向き（ラジアン） */
export function quill(g, x, y, { a = 0, len = 16, w = 3.6, ramp = ['#fff6dc', '#d8a860', '#8c5a34', '#2c1a1e'], bend = .12, alpha = 1, lit } = {}) {
  const B = len + 4; if (lit) glow(g, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, len * .7, lit, .6 * alpha); faded(g, alpha, () => dotted(g, x, y, [B, B, B, B], (c) => { c.rotate(a); const m = bend * len; for (const [z, e] of [[ramp[3], 1], [ramp[1], 0]]) { c.fillStyle = z; c.beginPath(); c.moveTo(len * .14 - e, 0); c.quadraticCurveTo(len * .4, -w - e + m * .4, len + e, m); c.quadraticCurveTo(len * .6, w + e + m * .8, len * .14 - e, 0); c.fill(); }
    c.fillStyle = ramp[0]; c.beginPath(); c.moveTo(len * .2, 0); c.quadraticCurveTo(len * .45, -w * .8 + m * .4, len * .96, m); c.quadraticCurveTo(len * .55, m * .7, len * .2, 0); c.fill(); c.strokeStyle = ramp[2]; c.lineWidth = .7; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, m * .5, len * .92, m); c.stroke(); for (const p of [.45, .68]) { c.strokeStyle = ramp[2]; c.beginPath(); c.moveTo(len * p, m * p * .8); c.lineTo(len * (p + .14), w * .7 + m * p); c.stroke(); } }));
}
/** 影を縫う糸。P の点を順に結び、引き絞ると張り詰めて光る */
export function stitch(g, P, k, { ramp = SPIRIT, w = 1.4, tight = 0, alpha = 1, knots = true } = {}, s = 0) {
  const n = (P.length - 1) * clamp(k), o = g.globalAlpha; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const f = Math.min(1, n - i), [x0, y0] = P[i], [x1, y1] = P[i + 1], sag = (1 - tight) * 6 + Math.sin(s / 30 + i * 2) * tight * .8, X = x0 + (x1 - x0) * f, Y = y0 + (y1 - y0) * f, M = [(x0 + X) / 2, (y0 + Y) / 2 + sag * f]; for (const [z, l, u] of [[ramp[3], w * 3, .4], [ramp[1], w, .95], ['#ffffff', w * .4, 1]]) { g.globalAlpha = o * alpha * u; g.strokeStyle = z; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(...M, X, Y); g.stroke(); } if (f < 1) glow(g, X, Y, 6, ramp[1], 1); } g.globalAlpha = o * alpha; if (knots) for (let i = 0; i <= n; i++) { glow(g, ...P[i], 5 + tight * 5, ramp[1], .7); disc(g, ...P[i], 1.2, '#ffffff'); } g.globalAlpha = o;
}
/** 闇の魔物。煙の体に、角と2つの目だけが浮かぶ。(x, y) は体の下端 */
export function fiend(g, x, y, k, { r = 24, ramp = ['#ff9ce8', '#7c3c9c', '#2c1448', '#0c0618'], open = 1, alpha = 1, lean = 0, torn = 0 } = {}, s = 0) {
  const q = ease.out(clamp(k)), W = r * 1.35, H = r * 2.7; if (q < .04) return; glow(g, x, y - r * 1.4 * q, r * 1.3, ramp[1], .4 * alpha); faded(g, alpha, () => paint(g, x - W, y - H, W * 2, H, tones(ramp, { steps: 9, fade: .2, top: .94 }), (u, v) => {
    const Y = v / r, up = 2.7 * (1 - q), X = (u - W) / r - lean * (2.7 - Y) * .3; if (Y < up) return 0; const y1 = Y - up, n = fbm(X * 1.7 + 3, Y * 1.5 + s / 420), m = fbm(X * 3.2, Y * 2.8 + s / 260), wob = (n - .5) * .5; if (m < torn * 1.2) return 0; let e = 0; const h = Math.hypot(X / .56, (y1 - 1.06) / .54) + wob * .5; if (h < 1) e = Math.max(e, .5 - h * .16); const sh = (.34 + clamp((y1 - 1.35) / .36) ** .6 * .66) * (1 - clamp((y1 - 1.9) / .85) ** 1.3 * .8); if (y1 > 1.2) { const d = Math.abs(X) + wob * .7; if (d < sh && m > clamp((y1 - 1.95) / .75) * .62) e = Math.max(e, .38 + (n - .5) * .5 - d * .12); }
    for (const z of [0, 1, 2]) { const p = clamp((y1 - 1.62) / .62), f = Math.abs(X) - .82 - Math.sin(p * 2.6) * .3 - (z - 1) * .13 * clamp((p - .55) / .45), t = p < .55 ? .12 : .1 * (1 - (p - .55) / .45); if (y1 > 1.62 && p < 1 && Math.abs(f) < t) e = Math.max(e, .46 + (p > .8 ? .3 : 0)); }
    const a = Math.abs(X) - .34; if (a > 0 && a < .62) { const c = .74 - Math.sin(a * 2.9) * .5 - a * .3, t = .13 * (1 - a / .62) + .012, d = Math.abs(y1 - c); if (d < t) return .56 - d / t * .2; } if (!e) return 0;
    const ex = Math.abs(X) - .25, ey = y1 - 1.0 + ex * .75; if (Math.hypot(ex / .15, ey / (.075 * open + .001)) < 1) return 1; if (Math.hypot(ex / .22, ey / (.13 * open + .001)) < 1) return .74; const mo = y1 - 1.33 - Math.abs(Math.sin(X * 17)) * .05; if (Math.abs(X) < .27 && Math.abs(mo) < .035 * open) return .8; return e + (m - .5) * .22 + (Math.abs(n - .5) < .03 ? .14 : 0); }));
}
/**
 * 鉄の大顎。(x, y) は地面の中央、close は閉じた割合。左右の半円が足元を軸に起き上がり、歯がかみ合う。front が真なら手前の顎だけを描く
 */
export function chomper(g, x, y, k, { r = 26, close = 0, ramp = IRON, alpha = 1, front = true, lit } = {}) {
  const q = ease.back(clamp(k)), R = r * q, B = R * 2.3 + 6; if (R < 3) return; if (lit) glow(g, x, y - R * .9, R * 1.6, lit === true ? '#ffc040' : lit, .4 * alpha); faded(g, alpha, () => dotted(g, x, y, [B, B, B, R * .7 + 6], (c) => {
    if (!front) { c.save(); c.scale(1, .3); for (const [z, l] of [[ramp[4], 8], [ramp[2], 5], [ramp[1], 1.4]]) { c.strokeStyle = z; c.lineWidth = l; c.beginPath(); c.arc(0, 0, R * .9, 0, TAU); c.stroke(); } c.restore(); }
    for (const d of [-1, 1]) { c.save(); c.rotate(d * mix(1.24, 0, close) + (front ? 0 : d * .05)); const e = front ? 1 : .93, cy = -R * .98, at = (b, m) => [d * Math.sin(b) * R * m * e, cy + Math.cos(b) * R * m * e], O = [], I = [];
      for (let n = 0; n <= 16; n++) { const p = n / 16, b = p * 3.02; O.push(at(b, 1.02 - p ** 5 * .06)); I.unshift(at(b, .82 + p ** 3 * .14)); }
      for (let n = 0; n < 7; n++) { const p = (n + (front ? .75 : .3) + (d > 0 ? .5 : 0)) / 7.6, b = .34 + p * 2.6, w = .13, T = at(b + .06, .82 - .5 * (1 - Math.abs(p - .5) * .5)); poly(c, [at(b - w, .88), T, at(b + w, .88)], ramp[front ? 0 : 1], ramp[4], 1.4); poly(c, [at(b, .88), T, at(b + w, .88)], ramp[2]); }
      poly(c, O.concat(I), ramp[front ? 2 : 3], ramp[4], 2); const M = []; for (let n = 1; n <= 15; n++) M.push(at(n / 16 * 3, .97)); c.strokeStyle = ramp[front ? 1 : 2]; c.lineWidth = R * .06 + .6; c.beginPath(); M.forEach(([X, Y], n) => n ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.stroke(); if (front) { c.strokeStyle = ramp[0]; c.lineWidth = .7; c.beginPath(); M.slice(3, 12).forEach(([X, Y], n) => n ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.stroke(); for (const b of [.5, 1.2, 1.9, 2.5]) { disc(c, ...at(b, .92), 1.5, ramp[4]); disc(c, ...at(b, .92), .8, ramp[0]); } } c.restore(); }
    disc(c, 0, 0, R * .15 + 1.4, ramp[4]); disc(c, 0, 0, R * .15, ramp[2]); disc(c, -.7, -.7, R * .06, ramp[0]); }));
}
/** 七色の帯。at(q) に沿って、a から b までを滑らかに結ぶ */
export function prism(g, at, { a = 0, b = 1, w = 3, ramps, n = 30, alpha = 1, twist = 0 } = {}, s = 0) {
  if (b - a < .02) return; const o = g.globalAlpha, m = ramps.length; g.lineCap = 'round'; for (let j = 0; j < m; j++) { const f = j - (m - 1) / 2; for (const [z, l, u] of [[2, 1.9, .3], [1, 1.12, .95], [0, .34, .9]]) { g.globalAlpha = o * alpha * u; g.strokeStyle = ramps[j][z]; g.beginPath(); for (let i = 0; i <= n; i++) { const q = mix(a, b, i / n), [X, Y] = at(q), [U, V] = at(Math.min(1, q + .01)), [P, Q] = at(Math.max(0, q - .01)), L = Math.hypot(U - P, V - Q) || 1, e = Math.min(1, i / n * 7, (1 - i / n) * 7) ** .6, d = f * w * e * (twist ? Math.cos(q * twist * TAU + s / 200) : 1); const x = X - (V - Q) / L * d, y = Y + (U - P) / L * d; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineWidth = w * l; g.stroke(); } } g.globalAlpha = o;
}
/** 鼓動の波形。左から右へ走り、beat の位置だけが大きく跳ねる */
export function heartbeat(g, x, y, k, { w = 70, h = 16, ramp = RAMP.gold, beat = 1, alpha = 1 } = {}) {
  const at = (p) => { const d = (p - .5) * 13, e = beat * h; return [x + (p - .5) * w * 2, y - (Math.abs(d) < 1 ? Math.sin((d + 1) * Math.PI) * -e * (d < 0 ? .3 : 1) : d > 1 && d < 2.2 ? -Math.sin((d - 1) / 1.2 * Math.PI) * e * .34 : d > 3 && d < 4.4 ? Math.sin((d - 3) / 1.4 * Math.PI) * e * .22 : 0)]; }, N = 90, o = g.globalAlpha; for (let i = 0; i < N * Math.min(1, k); i++) { const p = i / N, f = clamp(1 - (k - p) * 1.6) * Math.min(1, p * 6, (1 - p) * 6); if (f <= 0) continue; g.globalAlpha = o * alpha * f; stroke(g, ...at(p), ...at(p + 1 / N), 2.4, ramp[2]); stroke(g, ...at(p), ...at(p + 1 / N), 1, ramp[0]); } g.globalAlpha = o; if (k < 1) glow(g, ...at(k), 9, ramp[1], alpha);
}
/** 静かな水鏡。波紋が輪になって広がり、amp が 0 に近づくほど凪ぐ */
export function mirror(g, x, y, k, { r = 46, ramp = RAMP.sky, amp = 1, alpha = 1 } = {}, s = 0) {
  const R = r * ease.out(clamp(k)), H = R * .3; if (R < 3) return; glow(g, x, y, R, ramp[2], .3 * alpha); faded(g, alpha, () => paint(g, x - R, y - H, R * 2, H * 2, tones(ramp, { steps: 9, fade: .4, top: .8 }), (u, v) => { const X = u / R - 1, Y = v / H - 1, d = Math.hypot(X, Y); if (d > 1) return 0; const e = Math.sin(d * 15 - s / 70) * amp * (1 - d * .5), n = fbm(X * 2 + 4, Y * 1.4 + s / 3000); return .2 + n * .14 + Math.max(0, e - .45) * .9 + (d > .94 ? .34 : 0) + (Math.abs(Y - X * .3 + .3) < .05 && n > .5 ? .3 : 0); }));
}
