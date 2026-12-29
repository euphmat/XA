// 術師と剣士の大技の絵。二点を結ぶ雷、画面の縁から這う霜、砕ける画面、恒星と超新星などを描く
import { RAMP, TAU, ease, clamp, mix, glow, disc, line, jag, streak } from './effects.js';
import { paint, tones, bands, fbm, lit } from './paint.js';
import { noise } from './gfx.js';

const snap = (v) => Math.round(v * 4) / 4;

/* ---- 雷 ---- */
/** (x, y) から (x1, y1) へ走る雷。走り抜けた後、枝を散らしながら明滅して消える。w は太さ、fork は枝の多さ */
export function zap(g, x, y, t, { x1, y1, w = 3, ramp = RAMP.volt, seed = 1, fork = .72, amp = .16 }, s) {
  const run = clamp(t / .12), k = t < .34 ? 1 : (1 - t) / .66, q = seed + Math.floor(s / 50) * 7, on = t < .3 || noise(q, 3) > .3 ? k : k * .3, L = Math.hypot(x1 - x, y1 - y); if (k < .04) return; let P = jag(x, y, x1, y1, Math.min(26, L * amp), q); if (run < 1) P = P.slice(0, Math.max(2, Math.ceil(P.length * run))); const [X, Y] = P.at(-1);
  glow(g, X, Y, (12 + w * 6) * on, ramp[2], .85); glow(g, (x + X) / 2, (y + Y) / 2, L * .42, ramp[3], .42 * on); streak(g, P, w * on, ramp); for (let i = 2; i < P.length - 2; i++) if (noise(i, q + 9) > fork) { const [a, b] = P[i], l = 12 + noise(i, q + 4) * L * .22, r = Math.atan2(y1 - y, x1 - x) + (noise(i, q + 5) - .5) * 2; streak(g, jag(a, b, a + Math.cos(r) * l, b + Math.sin(r) * l, l * .2, q + i), w * .4 * on, ramp); }
}
/** 空から大地へ貫く、太い雷の柱。芯は白く、縁は絶えず揺らぐ */
export function thunderhead(g, x, y, t, { top, w = 16, ramp = RAMP.volt }, s) {
  const k = ease.out(clamp(t * 7)) * (t > .5 ? (1 - t) / .5 : 1), h = y - top; if (k < .03) return; const W = w * k; glow(g, x, y, w * 4.4 * k, ramp[2], .8); glow(g, x, top + h * .5, w * 4 * k, ramp[3], .6);
  paint(g, x - W * 2, top, W * 4, h + 4, tones(ramp, { steps: 7, fade: .5 }), (u, v) => { const f = v / h, e = (fbm(v * .06, s / 60) - .5) * W * .9 + (fbm(v * .24 + 5, s / 40) - .5) * W * .35, a = Math.abs(u - W * 2 - e) / (W * (.62 + .5 * Math.max(0, f - .86) * 6)); return a > 1.3 ? 0 : 1.24 - a * .95; });
  for (let i = 0; i < 3; i++) { const q = Math.floor(s / 45) * 5 + i; streak(g, jag(x + (noise(q, 1) - .5) * W, top, x + (noise(q, 2) - .5) * W * 3.4, y, 15, q), 1.5 * k, ramp); }
}

/* ---- 氷 ---- */
/** 画面の縁から内側へ這う霜。k は 0〜1 で、1 に近いほど中央まで届く。top は画面の上端 */
export function frostveil(g, k, { top = -40, bottom = 150, ramp = ['#ffffff', '#d4f4ff', '#7cc4e8', '#2f5fa8'] } = {}) {
  if (k <= .01) return; const H = bottom - top, D = 78 * k; paint(g, 0, top, 320, H, tones(ramp, { steps: 8, fade: .75, top: .92 }), (u, v) => {
    const e = Math.min(u, 320 - u, (v) * 1.15, (H - v) * 1.4); if (e > D * 1.25) return 0; const n = fbm(u * .055, v * .055), m = Math.abs(fbm(u * .11 + 3, v * .11) - .5) * 2, r = Math.abs(fbm(u * .3 + 9, v * .3 + 4) - .5) * 2; const q = 1 - e / (D * (.45 + n * 1.0)); return q <= 0 ? 0 : clamp(q * 1.25 + (.34 - m) * .8 * (1 - q) + (.3 - r) * .28);
  });
}
/** 宙に散る氷の欠片。面の向きによって、明るさが変わりながら回る */
export function slivers(S, x, y, n, { v = [60, 240], fan = 360, a = -90, gy = 260, size = [3, 9], ms = [500, 1000], spread = 0, tall = 0, colors = ['#ffffff', '#c8f0ff', '#7cc4e8', '#3f78c0'], under } = {}) {
  const r = (p, q) => p + (q - p) * Math.random(); for (let i = 0; i < n; i++) { const b = (a + (Math.random() - .5) * fan) * Math.PI / 180, V = r(...v), z = r(...size), w0 = r(0, 6), w1 = r(-9, 9), X = x + r(-spread, spread), Y = y - r(0, tall), T = r(...ms), asp = r(.28, .6); S.show((g, _x, _y, k, o, s) => { const q = s / 1000, px = X + Math.cos(b) * V * q * (1 - .25 * k), py = Y + Math.sin(b) * V * q + gy * q * q / 2, c = Math.cos(w0 + w1 * q), d = Math.sin(w0 + w1 * q), f = Math.abs(Math.cos(w0 * 2 + w1 * 1.6 * q)), A = g.globalAlpha; g.globalAlpha = A * Math.min(1, (1 - k) * 3); const at = (m, l) => [px + c * m - d * l, py + d * m + c * l]; for (const [col, P] of [[colors[f > .6 ? 1 : 2], [[-z, 0], [0, -z * asp], [z * 1.2, 0], [0, z * asp]]], [colors[f > .8 ? 0 : f > .4 ? 1 : 3], [[-z, 0], [0, -z * asp], [z * 1.2, 0]]]]) { g.fillStyle = col; g.beginPath(); P.forEach(([m, l]) => g.lineTo(...at(m, l))); g.fill(); } g.globalAlpha = A; }, [0, 0], T, { under }); }
}
/**
 * 画面そのものを、硝子のように砕く。t の前半（0〜hold）はひびが走り、後半は破片が手前へ剥がれ落ちる。
 * keep には、技の間だけ保持する空のオブジェクトを渡す。開始時の画面を、その中に写し取る
 */
export function fracture(g, x, y, t, { keep, hold = .2, n = 13, ramp = RAMP.ice, seed = 1, fall = 210 }) {
  const c = g.canvas; if (!c?.width || !g.getTransform) return; const M = g.getTransform(), k = clamp(t / hold), f = clamp((t - hold) / (1 - hold)); if (t >= hold && !keep.pic) { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); keep.pic = q; keep.m = M; }
  const R = [0, 20, 52, 104, 178, 330], at = (i, j) => { const b = (i + (noise(i % n, seed + j) - .5) * .72) / n * TAU, d = R[j] * (.82 + noise(i % n, seed + j * 7 + 2) * .4); return [x + Math.cos(b) * d, y + Math.sin(b) * d * .86]; }, A = g.globalAlpha;
  if (f <= 0) { for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const q = clamp(k * 6.4 - j); if (q <= 0) continue; const [a, b] = at(i, j), [e, h] = at(i, j + 1); for (const [w, o] of [[1.6, ramp[2]], [.6, '#ffffff']]) { line(g, a, b, mix(a, e, q), mix(b, h, q), w, o); if (j && noise(i, j + seed) > .3) { const [p, r] = at(i + 1, j); line(g, a, b, mix(a, p, q), mix(b, r, q), w * .8, o); } } } glow(g, x, y, 40 * k, '#ffffff', .8); return; }
  const W = c.width / keep.m.a, H = c.height / keep.m.d, ox = -keep.m.e / keep.m.a, oy = -keep.m.f / keep.m.d; for (let j = 4; j >= 0; j--) for (let i = 0; i < n; i++) { const P = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], X = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4, Y = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4, d = Math.hypot(X - x, Y - y) || 1, z = noise(i, seed + j * 3 + 11), lag = clamp((f - j * .035) / (1 - j * .035)); const v = (34 + z * 70) * ease.out(lag), dy = fall * lag * lag * (.5 + z * .7), a = (z - .5) * 2.4 * lag, s = 1 + lag * (.12 + z * .3); const o = Math.min(1, (1 - lag) * 2.4); if (o <= 0) continue;
    g.save(); g.globalAlpha = A * o; g.translate(X + (X - x) / d * v, Y + (Y - y) / d * v * .7 + dy - 14 * Math.sin(Math.PI * Math.min(1, lag * 1.6))); g.rotate(a); g.scale(s * (1 - .55 * lag * Math.abs(Math.sin(z * 9 + lag * 5))), s); g.beginPath(); P.forEach(([p, q]) => g.lineTo(p - X, q - Y)); g.closePath(); g.save(); g.clip(); g.drawImage(keep.pic, ox - X, oy - Y, W, H); g.fillStyle = z > .66 ? '#ffffff' : ramp[z > .33 ? 1 : 3]; g.globalAlpha = A * o * (.12 + .4 * Math.max(0, Math.sin(z * 20 + lag * 9))); g.fillRect(-200, -200, 400, 400); g.restore(); g.globalAlpha = A * o * .9; g.strokeStyle = '#ffffff'; g.lineWidth = .7; g.stroke(); g.restore(); }
}

/* ---- 星 ---- */
const SOLAR = ['#5a1210', '#b8341a', '#f07820', '#ffc23c', '#fff0a0', '#ffffff'], GIANT = ['#2c0610', '#7a1420', '#c83420', '#f4682c', '#ffb060', '#ffe8b0'];
/** 自転する恒星。表面には粒状の濃淡と黒点が流れ、縁から紅炎が立つ。old は、赤く膨らんだ老いた星への変化（0〜1） */
export function stella(g, x, y, r, { old = 0, flare = 1, seed = 0 } = {}, s) {
  if (r < .6) return; const E = old > .5 ? GIANT : SOLAR; glow(g, x, y, r * 3.6, E[1], .7); glow(g, x, y, r * 2.1, E[2], .75); if (r < 5) { disc(g, x, y, r, '#ffffff'); return; }
  const h = r * .5 * flare, B = r + h; paint(g, x - B, y - B, B * 2, B * 2, tones([E[5], E[4], E[3], E[2]], { steps: 7, fade: .8, top: .95 }), (u, v) => { const X = u - B, Y = v - B, d = Math.hypot(X, Y); if (d < r - 1.5 || d > B) return 0; const a = Math.atan2(Y, X) / TAU * 16 + 16, l = h * clamp(fbm(a + s / 1500, s / 900 + seed) * 1.7 - .42) ** 1.2; return l < .3 ? 0 : clamp(1 - (d - r) / l) * .95; });
  paint(g, x - r, y - r, r * 2, r * 2, bands(E), (u, v) => { const X = (u - r) / r, Y = (v - r) / r, d = X * X + Y * Y; if (d > 1) return 0; const z = Math.sqrt(1 - d), lon = Math.atan2(X, z) * 1.6, lat = Math.asin(clamp(Y, -1, 1)) * 1.8, n = fbm(lon * 1.8 + s / 900 + 20, lat * 1.8 + seed + 20), m = fbm(lon * 5 + s / 620 + 8, lat * 5 + 6), spots = clamp((.3 - fbm(lon * 1.2 + s / 900 + 40, lat * 1.4 + 9)) * 5); return clamp(.2 + .62 * z ** .7 + (n - .5) * .75 + (m - .5) * .34 - spots * .55 - (1 - z) ** 3 * .3, .03, 1); }, r < 34);
  lit(g, () => glow(g, x - r * .3, y - r * .35, r * .9, E[3], .35));
}
/** 恒星から敵へ伸びる、弧を描く紅炎 */
export function prominence(g, x, y, t, { x1, y1, w = 6, bow = 30, ramp = RAMP.fire, seed = 1 }, s) {
  const run = ease.out(clamp(t / .35)), tail = clamp((t - .4) / .6), n = 34; for (const [m, c, o] of [[2.6, 3, .35], [1.7, 2, .8], [1, 1, 1], [.45, 0, 1]]) { const A = g.globalAlpha; g.globalAlpha = A * o * Math.min(1, (1 - t) * 2.5); for (let i = 0; i <= n; i++) { const q = i / n; if (q > run || q < tail) continue; const e = Math.sin(Math.PI * q), X = mix(x, x1, q) + (fbm(q * 4 + seed, s / 160) - .5) * 14 * e, Y = mix(y, y1, q) - e * bow + (fbm(q * 5 + 7, s / 130 + seed) - .5) * 14 * e; disc(g, X, Y, Math.max(.4, w * m * .5 * (.55 + .45 * Math.sin(Math.PI * clamp((q - tail) / Math.max(.05, run - tail) * .9 + .1)))), ramp[c]); } g.globalAlpha = A; }
  if (run < 1) glow(g, mix(x, x1, run), mix(y, y1, run) - Math.sin(Math.PI * run) * bow, w * 4, ramp[1], .8);
}
const NOVA = ['#ffffff', '#fff2b8', '#ffa040', '#c0302c'], VEIL = ['#f0fbff', '#7ce0f0', '#6a5ae0', '#3a1468'];
/** 超新星の爆発。球殻が広がり、繊維状の残骸を引き延ばしながら、熱い色から星雲の色へ冷えていく */
export function nova(g, x, y, t, { r = 170, top = -60, seed = 0 }, s) {
  const R = r * (.12 + .88 * ease.out3(clamp(t * 1.12))), f = clamp((1 - t) * 1.7), x0 = Math.max(-6, x - R * 1.12), x1 = Math.min(326, x + R * 1.12), y0 = Math.max(top, y - R * 1.12), y1 = Math.min(182, y + R * 1.12); if (x1 <= x0 || y1 <= y0) return; const cool = clamp((t - .12) * 2.2);
  glow(g, x, y, R * 1.5, t < .3 ? NOVA[2] : VEIL[2], .8 * f); const shell = (back) => (u, v) => { const X = u + x0 - x, Y = v + y0 - y, d = Math.hypot(X, Y) / R; if (d > 1.1) return 0; const a = Math.atan2(Y, X) / TAU * 8 + 8, e = 1 + (fbm(a, 3 + seed) - .5) * .28, q = d / e, rib = 1 - Math.abs(fbm(X * .045 / (.35 + t) + 20, Y * .045 / (.35 + t) + 20 + seed) - .5) * 5.4, thin = Math.max(0, rib) ** 1.4; return back ? clamp(Math.exp(-(((q - .93) / .1) ** 2)) * .95 + thin * (q < 1 ? .62 : 0) * clamp(q * 1.6)) * f : clamp((1 - q * 1.1) * 1.5 + Math.exp(-(((q - .8) / .13) ** 2)) * .8 + thin * .5 * clamp(1 - q)) * f * (1 - cool * .72); };
  if (cool > .02) { const A = g.globalAlpha; g.globalAlpha = A * Math.min(1, cool * 1.5); paint(g, x0, y0, x1 - x0, y1 - y0, tones(VEIL, { steps: 9, fade: .5 }), shell(true)); g.globalAlpha = A; } paint(g, x0, y0, x1 - x0, y1 - y0, tones(NOVA, { steps: 9, fade: .42 }), shell(false)); lit(g, () => glow(g, x, y, 26 * f + 14, '#ffffff', f));
}
/** 爆発の跡に残る中性子星。両極から放つ光の帯が、灯台のように回る */
export function pulsar(g, x, y, k, { r = 90 } = {}, s) {
  if (k <= 0) return; const a = s / 170, A = g.globalAlpha; for (const e of [0, Math.PI]) { const c = Math.cos(a + e) , d = Math.sin(a + e) * .3 - .95 * (e ? -1 : 1) * .55; for (const [w, o, col] of [[7, .22, '#6a5ae0'], [3.4, .5, '#7ce0f0'], [1, 1, '#ffffff']]) { g.globalAlpha = A * k * o; g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * r - d * w, y + d * r + c * w); g.lineTo(x + c * r + d * w, y + d * r - c * w); g.fill(); } } g.globalAlpha = A; glow(g, x, y, 20 * k, '#7ce0f0', .9); disc(g, x, y, 2.6 * k, '#ffffff');
}
/** 夜空の星。技の間、背景に広がる */
export function starfield(g, k, { top = -60, bottom = 90, n = 70, seed = 3 } = {}, s = 0) {
  const A = g.globalAlpha; for (let i = 0; i < n; i++) { const x = noise(i, seed) * 320, y = mix(top, bottom, noise(i, seed + 1) ** 1.3), z = noise(i, seed + 2); g.globalAlpha = A * k * (.35 + .65 * Math.abs(Math.sin(s / (300 + z * 700) + i))) * (1 - .7 * noise(i, seed + 1)); g.fillStyle = z > .8 ? '#ffe0b0' : z > .6 ? '#b0d8ff' : '#ffffff'; const w = z > .92 ? 1.5 : z > .5 ? 1 : .5; g.fillRect(snap(x), snap(y), w, w); if (z > .95) { g.fillRect(snap(x - 1.5), snap(y + .5), 4.5, .5); g.fillRect(snap(x + .5), snap(y - 1.5), .5, 4.5); } } g.globalAlpha = A;
}
