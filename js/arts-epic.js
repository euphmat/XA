// 大技の絵。連続した絵（assets/epic、tools/art/grand で作成）を、拡大、傾き、影絵、地面での切り取りを加えて描く
import { epic } from './epic.js';
import { EPIC } from './epic-frames.js';
import { RAMP, TAU, ease, clamp, mix, glow, disc, line } from './effects.js';
import { noise } from './gfx.js';
import { storm } from './arts.js';

const snap = (v) => Math.round(v * 4) / 4;
/** 1コマの位置の一覧。原点からの、手、目、先端など。名称は、絵ごとに tools/art/grand/sets で定める */
export const at = (set, name) => EPIC[set][name];
const tints = new Map();
/** 絵の1枚を、単色で塗りつぶした複製。使用しなくなった古いものから破棄する */
function tinted(src, key, tone, [sx, sy, w, h]) {
  const k = `${key}|${tone}`; let c = tints.get(k); if (c) { tints.delete(k); tints.set(k, c); return c; }
  c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(src, sx, sy, w, h, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = tone; q.fillRect(0, 0, w, h);
  tints.set(k, c); if (tints.size > 16) tints.delete(tints.keys().next().value); return c;
}
/**
 * 1コマを描く。(x, y) は原点。layer は、奥（0）と手前（1）に分かれているコマの、描く側。tone は単色の影絵、lit は重ねる光の色と強さ [色, 0〜1]。
 * z は大きさ、sx と sy は縦横の伸び縮み、a は傾き（度）、floor はこの高さより下を描かない地面、ceil はこの高さより上を描かない境目
 */
export function art(g, set, name, x, y, { layer, tone, lit, alpha = 1, flip = 1, z = 1, sx = 1, sy = 1, a = 0, floor, ceil } = {}) {
  const src = epic[set], f = EPIC[set]?.[name]; if (!src || !f || alpha <= 0) return; const A = g.globalAlpha, m = g.imageSmoothingEnabled; g.save();
  if (floor !== undefined || ceil !== undefined) { const t = ceil ?? -200; g.beginPath(); g.rect(-60, t, 440, (floor ?? 260) - t); g.clip(); }
  g.translate(snap(x), snap(y)); if (a) g.rotate(a * Math.PI / 180); if (flip < 0 || z !== 1 || sx !== 1 || sy !== 1) g.scale(flip * z * sx, z * sy); g.imageSmoothingEnabled = z < .7; const L = f.p.length;
  for (let i = 0; i < L; i++) {
    if (!f.p[i] || (layer !== undefined && (L > 1 ? i !== layer : layer === 1))) continue; const p = f.p[i], [q, r, w, h, ox, oy] = p; g.globalAlpha = A * Math.min(1, alpha);
    if (tone) g.drawImage(tinted(src, `${set}${name}${i}`, tone, p), 0, 0, w, h, ox / 2, oy / 2, w / 2, h / 2); else g.drawImage(src, q, r, w, h, ox / 2, oy / 2, w / 2, h / 2);
    if (lit && lit[1] > .01) { g.globalAlpha = A * Math.min(1, alpha) * Math.min(1, lit[1]); g.drawImage(tinted(src, `${set}${name}${i}`, lit[0], p), 0, 0, w, h, ox / 2, oy / 2, w / 2, h / 2); }
  }
  g.imageSmoothingEnabled = m; g.restore(); g.globalAlpha = A;
}
/** 舞台を流れる無数の光の筋。落下や突進の速さを表す。a は進む向き（度） */
export function rushlines(g, x, y, t, { a = 90, r = 120, n = 16, len = 60, color = '#ffffff', seed = 1 } = {}) {
  const A = g.globalAlpha, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); for (let i = 0; i < n; i++) { const d = (noise(i, seed) - .5) * 2 * r, q = ((noise(i, seed + 3) + t * (1.4 + noise(i, seed + 5))) % 1) * 2 - 1, X = x - s * d + c * q * r, Y = y + c * d + s * q * r, l = len * (.4 + noise(i, seed + 7)); g.globalAlpha = A * Math.sin(Math.PI * Math.min(1, t)) * (.25 + .5 * noise(i, seed + 9)); line(g, X, Y, X + c * l, Y + s * l, i % 3 ? .5 : 1, color); } g.globalAlpha = A;
}
/** 地面を広がる衝撃の壁。土煙の帯が、輪になって外へ走る */
export function shockwave(g, x, y, t, { r = 120, h = 22, ramp = RAMP.dust, flat = .3, w = 8 } = {}) {
  const k = ease.out(t), R = r * k, A = g.globalAlpha, H = h * Math.sin(Math.PI * Math.min(1, t * 1.15 + .1)); if (H <= 0) return;
  const n = Math.max(24, Math.round(R * 3.3)), wave = (b, f, o) => { const q = b / TAU * f, i = Math.floor(q), e = q - i, m = e * e * (3 - 2 * e); return mix(noise(i % f, o), noise((i + 1) % f, o), m); };
  // 奥から手前へ、細い土煙の柱を隙間なく並べる。大きなうねりに細かな乱れを重ね、消え際は粒に散る
  for (let i = 0; i < n; i++) { const b = (i / n + .5) % 1 * TAU, c = Math.cos(b), s = Math.sin(b), q = wave(b, 22, 7) * .7 + wave(b, 61, 3) * .5, thin = noise(i, 5); if (thin < (t - .3) * 1.25) continue; const X = snap(x + c * R), Y = snap(y + s * R * flat), l = H * (.12 + .95 * q * q + .5 * noise(i, 9) * q), z = 2.25, d = w * .5 * (.5 + q); g.globalAlpha = A * Math.min(1, (1 - t) * 2.4) * (s > 0 ? .92 : .6); g.fillStyle = ramp[2]; g.fillRect(X, snap(Y - l * .6), z, snap(l * .6 + d * .5 * noise(i, 4))); g.fillStyle = ramp[1]; g.fillRect(X, snap(Y - l * .85), z, snap(l * .42)); g.fillStyle = ramp[0]; g.fillRect(X, snap(Y - l), z, snap(Math.max(1, l * .18))); if (thin > .82) g.fillRect(snap(X + c * 5), snap(Y - l * 1.35), 1.5, 1.5); } g.globalAlpha = A;
}
/** 空に開く光の門。平たい輪が幾重にも回り、中央から光が降りる。open は開き具合 */
export function gate(g, x, y, open, { r = 56, flat = .3, ramp = RAMP.gold, deep = '#fff6d0', fall = 90, turn = 0 } = {}) {
  if (open <= 0) return; const R = r * open, A = g.globalAlpha; g.save(); g.translate(x, y); g.scale(1, flat); for (const [q, c, o] of [[1.25, ramp[3], .25], [1, ramp[2], .45], [.8, ramp[1], .7], [.62, deep, 1]]) { g.globalAlpha = A * o * open; disc(g, 0, 0, R * q, c); }
  g.globalAlpha = A * open; for (const [q, n, d, w] of [[1.42, 24, 1, 1.4], [1.16, 12, -1.6, 2.4]]) { g.strokeStyle = ramp[1]; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R * q, 0, TAU); g.stroke(); g.fillStyle = ramp[0]; for (let i = 0; i < n; i++) { const b = i / n * TAU + turn * d; g.fillRect(Math.cos(b) * R * (q - .07) - 1.4, Math.sin(b) * R * (q - .07) - 1.4 / flat * .5, 2.8, 2.8); } } g.restore();
  if (fall > 0) { const G = g.createLinearGradient(0, y, 0, y + fall); G.addColorStop(0, ramp[1]); G.addColorStop(1, 'rgba(255,240,180,0)'); g.globalAlpha = A * .34 * open; g.fillStyle = G; g.beginPath(); g.moveTo(x - R * .8, y); g.lineTo(x + R * .8, y); g.lineTo(x + R * 1.15, y + fall); g.lineTo(x - R * 1.15, y + fall); g.fill(); } g.globalAlpha = A;
}
/** 地面に落ちる影。k が 1 に近いほど濃く、大きい */
export function shadow(g, x, y, k, { r = 60, flat = .3, color = '#0a0814' } = {}) { if (k <= 0) return; const A = g.globalAlpha; g.save(); g.translate(x, y); g.scale(1, flat); for (const [q, o] of [[1.2, .25], [1, .3], [.78, .35]]) { g.globalAlpha = A * o * k; disc(g, 0, 0, r * q * (.6 + .4 * k), color); } g.restore(); g.globalAlpha = A; }
const held = new Map();
/**
 * 動きの遅い背景を、every ミリ秒ごとに描き直し、その間は同じ絵を表示する。key は絵ごとの名前。範囲は左上が (l, t)、大きさが w × h。draw(q, s) は、元の座標のまま q に描く
 */
export function relay(g, key, [l, t, w, h], s, every, draw) {
  let o = held.get(key); if (!o) { if (held.size > 11) held.delete(held.keys().next().value); held.set(key, o = { c: document.createElement('canvas'), n: null }); } const n = Math.floor(s / every), W = Math.ceil(w * 2), H = Math.ceil(h * 2);
  if (o.c.width !== W || o.c.height !== H) { o.c.width = W; o.c.height = H; o.n = null; }
  if (o.n !== n) { o.n = n; const q = o.c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.setTransform(2, 0, 0, 2, -l * 2, -t * 2); q.imageSmoothingEnabled = false; draw(q, n * every); }
  const m = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(o.c, 0, 0, W, H, l, t, w, h); g.imageSmoothingEnabled = m;
}
/** 上空を覆う雲。描画の負荷を抑えるため、毎秒12回ほどの頻度で描き直す */
export const clouds = (g, key, x, y, { w = 90, ramp }, s) => relay(g, `cloud-${key}`, [x - w * 1.35, y - 62, w * 2.7, 82], s, 84, (q, z) => storm(q, x, y, .5, { w, ramp }, z));
