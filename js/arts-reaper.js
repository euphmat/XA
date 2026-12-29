// リーパーの大鎌の技の絵。大鎌、死神、冥王の連続した絵（assets/reaper）に、刃の軌跡、月、魂、彼岸花などを重ねる
import { img, drawFoe, noise } from './gfx.js';
import { RAMP, TAU, ease, clamp, mix, dot, disc, glow, line } from './effects.js';
import { paint, tones, fbm, dotted } from './paint.js';
import * as FRAMES from './reaper-frames.js';

const snap = (v) => Math.round(v * 4) / 4, SOULS = ['#ffffff', '#c8f4ff', '#70b8e8', '#30509c'];
const setOf = (set) => FRAMES[set.toUpperCase()];

/* ---- 連続した絵 ---- */
/** 1コマの位置の一覧。原点からの、刃の根元 root、中ほど mid、切っ先 tip、目 eye、胸 heart、手 right、left */
export const spot = (set, name) => setOf(set)[name];
/** 名前と番号で並ぶコマのうち、i 番目（小数は切り捨て）の名前 */
export const nth = (name, n, i) => `${name}${Math.max(0, Math.min(n - 1, Math.floor(i)))}`;
/** 番号が一巡するコマの名前 */
export const loop = (name, n, i) => `${name}${((Math.floor(i) % n) + n) % n}`;
const tints = new Map();
/** 絵の1枚を、単色で塗りつぶした複製。使用しなくなった古いものから破棄する */
function tinted(src, key, tone, [sx, sy, w, h]) {
  const k = `${key}|${tone}`; let c = tints.get(k); if (c) { tints.delete(k); tints.set(k, c); return c; }
  c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(src, sx, sy, w, h, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = tone; q.fillRect(0, 0, w, h);
  tints.set(k, c); if (tints.size > 24) tints.delete(tints.keys().next().value); return c;
}
/**
 * 1コマを描く。(x, y) は原点で、死神と冥王は衣の裾の中央、大鎌は柄を握る手の位置。
 * layer は、体（0）と大鎌（1）が分かれているコマの、描く側。tone は単色の影絵。reach は、原点からこの距離までを描く（大鎌が伸びる表現）
 */
export function still(g, set, name, x, y, { layer, tone, alpha = 1, flip = 1, reach } = {}) {
  const src = img.reaper[set], f = spot(set, name); if (!src || !f || alpha <= 0) return; const a = g.globalAlpha, m = g.imageSmoothingEnabled; g.save(); g.translate(snap(x), snap(y)); if (flip < 0) g.scale(-1, 1); if (reach !== undefined) { g.beginPath(); g.arc(0, 0, Math.max(.1, reach), 0, TAU); g.clip(); } g.globalAlpha = a * alpha; g.imageSmoothingEnabled = false;
  f.p.forEach((p, i) => { if (layer !== undefined && f.p.length > 1 && i !== layer) return; if (layer === 1 && f.p.length < 2) return; const [sx, sy, w, h, ox, oy] = p; if (tone) g.drawImage(tinted(src, `${set}${name}${i}`, tone, p), 0, 0, w, h, ox / 2, oy / 2, w / 2, h / 2); else g.drawImage(src, sx, sy, w, h, ox / 2, oy / 2, w / 2, h / 2); }); g.imageSmoothingEnabled = m; g.restore();
}

/* ---- 刃の軌跡 ---- */
const curve = (a, b, c, d, k) => .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
/** 連続したコマの間を滑らかにつなぎ、番号 i（小数も可）での [根元, 中ほど, 切っ先] を求める関数を作る。wrap は一巡するコマ */
export const track = (set, name, n, wrap = false) => course(Array.from({ length: n }, (_, i) => { const f = spot(set, `${name}${i}`); return [f.root, f.mid, f.tip]; }), wrap);
/** 3点の組の並び F から、番号 i（小数も可）での3点を求める関数を作る */
export function course(F, wrap = false) {
  const n = F.length, at = (i) => F[wrap ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))];
  return (i) => { const j = Math.floor(i), k = i - j, L = [at(j - 1), at(j), at(j + 1), at(j + 2)]; return [0, 1, 2].map((p) => [0, 1].map((e) => curve(L[0][p][e], L[1][p][e], L[2][p][e], L[3][p][e], k))); };
}
const pads = []; let pad = 0, buf = new Float32Array(1), grit = null;
/** 三角形を塗る。V は頂点の [x, y, 新しさ, 刃の上の位置]。重なる場所は、明るい方を残す */
function wedge(W, H, A, B, C) {
  const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1]))), D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < .01) return;
  const ux = (C[1] - A[1]) / D, uy = -(C[0] - A[0]) / D, vx = -(B[1] - A[1]) / D, vy = (B[0] - A[0]) / D, E = -.02;
  for (let y = y0; y <= y1; y++) { const Y = y + .5 - A[1]; for (let x = x0; x <= x1; x++) { const X = x + .5 - A[0], u = X * ux + Y * uy, v = X * vx + Y * vy; if (u < E || v < E || u + v > 1 - E) continue; const n = A[2] + (B[2] - A[2]) * u + (C[2] - A[2]) * v, b = A[3] + (B[3] - A[3]) * u + (C[3] - A[3]) * v, e = n * (.34 + .5 * b) * grit[Math.max(0, Math.min(95, b * 95 | 0))] + (b > .9 ? n * .55 : 0), k = y * W + x; if (e > buf[k]) buf[k] = e; } }
}
/** 刃が通った面を、筋のある光として描く。at は track の戻り値、from と to はコマの番号。to に近いほど明るい */
export function swath(g, x, y, at, from, to, table, { alpha = 1, side = 1 } = {}) {
  const span = to - from; if (span < .08 || alpha <= 0) return; const n = Math.min(64, Math.max(2, Math.ceil(span * 4))), P = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i <= n; i++) { const q = at(from + span * i / n); for (const e of q) { e[0] *= side; x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); } P.push(q); }
  x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; const W = Math.min(700, Math.ceil((x1 - x0 + 2) * 2)), H = Math.min(700, Math.ceil((y1 - y0 + 2) * 2)); if (!(W > 1 && H > 1)) return; if (buf.length < W * H) buf = new Float32Array(W * H); else buf.fill(0, 0, W * H); grit ||= Float32Array.from({ length: 96 }, (_, i) => .72 + .5 * noise(i >> 1, 31) - (noise(i, 47) > .86 ? .3 : 0));
  const V = (i, j) => [(P[i][j][0] - x0) * 2, (P[i][j][1] - y0) * 2, (i / n) ** 1.5, j / 2]; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = V(i, j), b = V(i + 1, j), c = V(i, j + 1), d = V(i + 1, j + 1); wedge(W, H, a, b, c); wedge(W, H, b, d, c); }
  const s = (pads[pad = (pad + 1) % 3] ||= document.createElement('canvas')), q = s.getContext('2d'); if (s.width !== W || s.height !== H) { s.width = W; s.height = H; } const d = q.createImageData(W, H); if (!d) return; const p = new Uint32Array(d.data.buffer); for (let i = 0; i < W * H; i++) if (buf[i] > .02) p[i] = table[Math.min(64, buf[i] * 64 | 0)]; q.putImageData(d, 0, 0);
  const a = g.globalAlpha, m = g.imageSmoothingEnabled; g.globalAlpha = a * alpha; g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, W, H, snap(x + x0), snap(y + y0), W / 2, H / 2); g.globalAlpha = a; g.imageSmoothingEnabled = m;
}

/* ---- 画面全体に及ぶ絵 ---- */
/** 命中の一瞬。背景を闇に沈め、影絵だけを残す。draw は、影絵を描く関数 */
export function stark(g, x, y, t, { tone = '#0a0c1c', draw }) { g.fillStyle = tone; g.fillRect(-20, -140, 360, 340); draw(g, t); }
/** 画面を太刀筋で二つに断ち、互い違いにずらす。a は太刀筋の角度（度）、d はずれの大きさ */
export function sever(g, x, y, t, { a = 100, d = 5, ramp = RAMP.moon }) {
  const c = g.canvas, r = a * Math.PI / 180, X = Math.cos(r), Y = Math.sin(r), q = d * (t < .55 ? 1 - .12 * ease.out(t / .55) : .88 * (1 - ease.both((t - .55) / .45))), L = 420;
  if (c?.width) for (const e of [1, -1]) { g.save(); g.beginPath(); g.moveTo(x - X * L, y - Y * L); g.lineTo(x + X * L, y + Y * L); g.lineTo(x + X * L - Y * L * e, y + Y * L + X * L * e); g.lineTo(x - X * L - Y * L * e, y - Y * L + X * L * e); g.closePath(); g.clip(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(c, Math.round(X * q * e * 4), Math.round(Y * q * e * 4)); g.restore(); }
  const w = 2.6 * (1 - t) ** .7; if (w < .3) return; const o = g.globalAlpha; g.globalAlpha = o * Math.min(1, (1 - t) * 1.6); for (const [m, k] of [[2.6, ramp[3]], [1.6, ramp[2]], [.8, ramp[0]]]) line(g, x - X * 190, y - Y * 190, x + X * 190, y + Y * 190, Math.max(.5, w * m), k); g.globalAlpha = o;
}
/** 地面を這う霧。w は幅の半分、h は高さ */
export function mist(g, x, y, t, { w = 150, h = 34, ramp = ['#5a5488', '#3a3464', '#221c44', '#120e28'], top = .62 }, s) {
  const f = Math.min(1, t * 5, (1 - t) * 4); if (f <= 0) return; paint(g, x - w, y - h, w * 2, h * 1.5, tones(ramp, { steps: 6, fade: .7, top }), (u, v) => { const X = (u - w) / w, Y = (v - h) / (h * (v < h ? 1 : .5)), e = 1 - X * X - Y * Y; return e <= 0 ? 0 : f * Math.min(1, e * 1.5) * (fbm(u * .045 + s / 1500, v * .11 + s / 3600) * 1.05 + fbm(u * .11 - s / 1100, v * .2) * .35 - .18); });
}
/** 二つの目の光。P は目の位置 */
export function gaze(g, P, k, color = '#9ff0ff') { if (k <= 0) return; for (const [x, y] of P) { glow(g, x, y, 8 * k, color, .6); line(g, x - 8 * k, y, x + 8 * k, y, .4, color); disc(g, x, y, 1.5 * k, color); disc(g, x, y, .8 * k, '#ffffff'); } }

/* ---- 終焉の大鎌 ---- */
/** 満月が欠けていく。phase は欠け具合（0 は満月、1 は糸のように細い月）を返す関数 */
export function wane(g, x, y, t, { r = 36, ramp = ['#ffffff', '#e4ecff', '#9cacdc', '#3c4884'], phase = () => 0 }) {
  const p = clamp(phase()), f = Math.min(1, t * 5, (1 - t) * 6), R = r * (.92 + .08 * ease.out(clamp(t * 4))); if (f <= 0) return; const o = g.globalAlpha; g.globalAlpha = o * f; glow(g, x, y, R * 2.5, ramp[2], .55 - p * .25); disc(g, x, y, R, '#10142c');
  paint(g, x - R, y - R, R * 2, R * 2, tones(ramp, { steps: 5, fade: .12 }), (u, v) => { const X = (u - R) / R, Y = (v - R) / R, e = 1 - X * X - Y * Y; if (e <= 0) return 0; const edge = Math.sqrt(1 - Y * Y) * (1 - 1.86 * p); if (X > edge) return 0; const c = fbm(u * .11 + 3, v * .11 + 9), d = fbm(u * .05 + 20, v * .05); return .74 + .2 * Math.sqrt(e) - (c > .62 ? .3 : 0) - (d > .58 ? .17 : 0) - (edge - X < .07 && p > 0 ? .2 : 0); }); g.globalAlpha = o;
}
/** 地を走る、刃の形の衝撃波。dir は進む向き */
export function gale(g, x, y, t, { h = 46, w = 22, dir = -1, ramp = RAMP.moon }) {
  const f = Math.min(1, t * 8, (1 - t) * 3), R = h; paint(g, x - (dir < 0 ? w * .4 : w), y - R, w * 1.4, R, tones(ramp, { steps: 6, fade: .22 }), (u, v) => { const Y = 1 - v / R, X = (dir < 0 ? u - w * .4 : w - u) / w, back = Y * Y * .62; const e = X - back + .34; if (e < 0 || e > .92 - Y * .72) return 0; return f * (1.05 - e * 1.05 - Y * .15 + (fbm(u * .3, v * .08) - .5) * .5); });
}

/* ---- 黄泉送り ---- */
/** 敵の姿をした魂。k が 1 に近づくほど、to へ細く吸い寄せられる */
export function husk(g, t, k, to, { ramp = SOULS, s = 0, phase = 0, dy = 0 } = {}) {
  const q = ease.in(clamp(k)), up = Math.sin(clamp(k * 1.6) * Math.PI / 2) * 9, X = mix(t.cx, to[0], q), Y = mix(t.my - up + dy, to[1], q), z = 1 - q * .82, a = Math.atan2(to[1] - Y, to[0] - X), pull = 1 + 1.3 * Math.sin(q * Math.PI), o = g.globalAlpha; g.save(); g.globalAlpha = o * .85 * Math.min(1, k * 6 + .2); glow(g, X, Y, 30 * z + 6, ramp[2], .55); g.translate(snap(X), snap(Y)); g.rotate(a); g.scale(z * pull, z / pull ** .5); g.rotate(-a); g.translate(Math.sin(s / 70 + phase) * 1.2, t.fy - t.my); drawFoe(g, t.src.id, -t.size / 2, 0, { tone: ramp[1], t: 0 }); g.restore();
  for (let i = 0; i < 5; i++) { const b = i / 5; dot(g, X - Math.cos(a) * b * 22 * z + Math.sin(s / 60 + i * 2 + phase) * 3, Y - Math.sin(a) * b * 22 * z + Math.cos(s / 75 + i * 1.7) * 2, 2.4 * (1 - b) * z + .4, ramp[1 + (i > 2 ? 1 : 0)]); }
}
/** 斬られた後に開く傷。初めは細い線で、開くと光があふれる。open は開き具合を返す関数 */
export function gash(g, x, y, t, { a = 172, len = 90, w = 9, open = () => 1, ramp = SOULS }) {
  const q = open(), f = Math.min(1, (1 - t) * 4), r = a * Math.PI / 180, X = Math.cos(r), Y = Math.sin(r), o = g.globalAlpha; g.globalAlpha = o * f; if (q > .05) glow(g, x, y, len * .55 * q, ramp[2], .7 * q);
  dotted(g, x, y, [len * .55, len * .55, len * .55, len * .55], (c) => { for (const [m, k] of [[1.35, ramp[3]], [1, ramp[2]], [.66, ramp[1]], [.34, ramp[0]]]) { const W = Math.max(.28, w * q * m * .5); c.fillStyle = k; c.beginPath(); c.moveTo(-X * len / 2, -Y * len / 2); c.quadraticCurveTo(-Y * W * 2, X * W * 2, X * len / 2, Y * len / 2); c.quadraticCurveTo(Y * W * 1.4, -X * W * 1.4, -X * len / 2, -Y * len / 2); c.fill(); } }); g.globalAlpha = o;
}
/** 握り潰した魂の光。中心へ縮んでから、弾ける */
export function crush(g, x, y, t, { r = 44, ramp = SOULS }) {
  if (t < .3) { const k = 1 - t / .3; glow(g, x, y, r * k + 6, ramp[1], .9); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + noise(i, 3), d = r * (.5 + noise(i, 8) * .7) * k; line(g, x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d * 1.35, 1, ramp[1]); } return; }
  const k = (t - .3) / .7, f = 1 - k, R = r * 1.5 * ease.out(k); glow(g, x, y, r * 1.6 * f, ramp[1], .9 * f); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + noise(i, 5) * .3, d = R * (.7 + noise(i, 6) * .6), w = 5 * f * (i % 3 ? .6 : 1); for (let j = 0; j < 4; j++) dot(g, x + Math.cos(a) * d * (1 - j * .13), y + Math.sin(a) * d * (1 - j * .13), w * (1 - j * .22) + .2, ramp[Math.min(3, j)]); }
}

/* ---- 紅の大鎌 ---- */
/** 彼岸花。咲いて揺れ、最後は花弁が散る。seed ごとに、茎の曲がりと花の向きが変わる */
export function lily(g, x, y, t, { h = 20, r = 9, seed = 1, ramp = ['#ffb0a0', '#f0383c', '#a81428', '#4c0818'] }, s) {
  const up = ease.out(clamp(t * 6)), q = ease.back(clamp(t * 5 - .45)), end = clamp((t - .74) / .26), lean = (noise(seed, 1) - .5) * 9 + Math.sin(s / 420 + seed) * 1.2, H = h * up; if (up <= 0) return; const o = g.globalAlpha; g.globalAlpha = o * (1 - end * end);
  if (q > .1) glow(g, x + lean, y - H, r * 2, ramp[1], .45 * q * (1 - end)); dotted(g, x, y, [r * 2 + 8, h + r * 2 + 4, r * 2 + 8, 3], (c) => {
    const P = (k, w) => { c.strokeStyle = k; c.lineWidth = w; }; P('#1c0c14', 1.7); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * .1, -H * .6, lean, -H); c.stroke(); P('#4c6a48', .8); c.stroke(); if (q <= .05) return; const X = lean, Y = -H, R = r * q * (1 + end * .5);
    const petal = (a, l, w, k, lift) => { const dx = Math.cos(a) * l, dy = Math.sin(a) * l * .5; P(k, w); c.beginPath(); c.moveTo(X, Y); c.bezierCurveTo(X + dx * .5, Y + dy * .4 - lift, X + dx * 1.2, Y + dy - lift * 1.15, X + dx * 1.12, Y + dy + lift * .3 + end * 5); c.stroke(); };
    for (let i = 0; i < 9; i++) petal(i / 9 * TAU + seed, R * 1.5, .5, i % 2 ? ramp[0] : ramp[1], R * 1.45); // 雄しべ
    for (const [m, k] of [[2.5, ramp[3]], [1.6, ramp[2]], [.8, ramp[1]]]) for (let i = 0; i < 6; i++) petal((i + .5) / 6 * TAU + seed * .7, R * (.95 + (i % 2) * .16), m, k, R * .75);
  }); g.globalAlpha = o;
}
/** 刃から落ちる血のしずくが作る、紅い輪の飛沫 */
export function splash(g, x, y, t, { r = 26, ramp = RAMP.blood, seed = 1 }) { const k = ease.out(t), f = 1 - t; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + noise(i, seed), d = r * k * (.6 + noise(i, seed + 3) * .6), h = Math.sin(Math.min(1, t * 1.3) * Math.PI) * (6 + noise(i, seed + 5) * 14); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d * .32 - h, 3 * f * (.5 + noise(i, 9)) + .3, ramp[1 + i % 3]); } }

/* ---- 冥王降臨 ---- */
/** 大地の裂け目。(x, y) から x1, y1 へ、k（0〜1）まで走る。内側から光が漏れる */
export function fault(g, x, y, t, { x1, y1, w = 7, ramp, seed = 1 }) {
  const k = ease.out(clamp(t * 5)), f = Math.min(1, (1 - t) * 3), n = 11, P = []; for (let i = 0; i <= n; i++) { const q = i / n * k, o = i && i < n ? (noise(i, seed) - .5) * 15 : 0; P.push([mix(x, x1, q), mix(y, y1, q) + o * .5, w * (1 - i / n * .55)]); } const a = g.globalAlpha;
  for (const [m, dy, c] of [[1.5, -.5, '#0c0610'], [1.1, 0, ramp[3]], [.75, .4, ramp[2]], [.45, .6, ramp[1]], [.18, .6, ramp[0]]]) { g.globalAlpha = a * f; for (let i = 1; i < P.length; i++) { const [X0, Y0, W0] = P[i - 1], [X1, Y1, W1] = P[i], L = Math.max(1, Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / 1.5)); g.fillStyle = c; for (let j = 0; j <= L; j++) { const q = j / L, W = mix(W0, W1, q) * m; g.fillRect(snap(mix(X0, X1, q) - 1), snap(mix(Y0, Y1, q) + dy - W * .28), 2, Math.max(.5, snap(W * .56))); } } } g.globalAlpha = a; for (let i = 1; i < P.length; i += 2) glow(g, P[i][0], P[i][1], w * 3, ramp[1], .5 * f);
}
/** 裂け目から噴き上がる、冥府の炎の柱 */
export function pyre(g, x, y, t, { h = 90, w = 17, ramp, seed = 1 }, s) {
  const up = ease.out(clamp(t * 4)), f = clamp((1 - t) * 2.4), H = h * up * 1.12; if (H < 4) return; glow(g, x, y - H * .4, w * 3, ramp[2], .7 * f); glow(g, x, y, w * 2.2, ramp[1], .7 * f);
  paint(g, x - w * 1.5, y - H, w * 3, H + 5, tones(ramp, { steps: 6, fade: .2 }), (u, v) => {
    const Y = 1 - v / (H + 5), n = fbm(u * .1 + seed * 9, v * .05 + s / 190), m = fbm(u * .26 + seed * 5, v * .1 + s / 130), lick = Y + (fbm(u * .2 + seed * 3, s / 170) - .5) * .6 * Y, wide = w * (.55 + .5 * (1 - Y) + (Y < .1 ? .5 * Math.sqrt(Math.max(0, 1 - (1 - Y / .05) ** 2)) : 0)) * Math.max(0, 1 - lick ** 3) ** .7 * f ** .4; // 炎の先は、揺れる舌の形に細る
    if (wide < .4) return 0; const X = Math.abs(u - w * 1.5 + (n - .5) * 15 * Y) / wide; return X > 1 ? 0 : (1.16 - X * X * .8 - Y * .6 + (m - .5) * .9) * Math.min(1, f * 1.6);
  });
}
/** 冥王の冠の後ろに広がる、暗い光輪 */
export function halo(g, x, y, t, { r = 46, ramp, n = 24 }, s) {
  const k = ease.back(clamp(t * 4)), f = Math.min(1, (1 - t) * 4), R = r * k, a = g.globalAlpha; if (R < 2) return; g.globalAlpha = a * f; glow(g, x, y, R * 1.7, ramp[2], .5); for (let i = 0; i < n; i++) { const b = i / n * TAU + s / 5200, l = i % 4 === 0 ? 1.42 : i % 2 ? 1.1 : 1.22, X = Math.cos(b), Y = Math.sin(b); for (const [m, c] of [[2.4, ramp[3]], [1.2, i % 4 ? ramp[2] : ramp[1]]]) line(g, x + X * R, y + Y * R, x + X * R * l, y + Y * R * l, m, c); } for (const [q, c] of [[1, ramp[3]], [.97, ramp[1]], [.92, ramp[2]]]) for (let i = 0; i < 120; i++) { const b = i / 120 * TAU; dot(g, x + Math.cos(b) * R * q, y + Math.sin(b) * R * q, 1.6, c); } g.globalAlpha = a;
}
