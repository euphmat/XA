// 一人称の迷宮表示。1列ずつ光線を飛ばし、64x64 の質感を引き伸ばして描く。
import { img, W, H, drawFoe, noise } from './gfx.js';
import { DIRS, cellAt, foePos, guardAlive } from './dungeon.js';
import { ENEMIES } from './data.js';

const T = { forest: [0, 1, 2], ruin: [3, 4], door: 5, gap: 6, grass: 7, paved: 8, canopy: 9 };
const OBJ = { chest: 0, chest_open: 1, herb: 2, herb_used: 3, spring: 4, spring_used: 5, down: 6, up: 7 };
const HZ = 76, PLANE = .8, PROJ = W / 2 / PLANE, BACK = .32;
let tex = null, buf = null;
function prepare() {
  const c = document.createElement('canvas'); c.width = img.dungeon.width; c.height = 64; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.dungeon, 0, 0);
  tex = []; for (let i = 0; i < c.width / 64; i++) tex.push(x.getImageData(i * 64, 0, 64, 64).data);
}
// 遠くほど明るい霧へ溶け込ませる（8段階）
const FOG = Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = [44, 98, 84], b = [168, 212, 164]; return a.map((v, k) => v + (b[k] - v) * t); });
const fogStep = (d) => Math.max(0, Math.min(8, Math.floor((d - 1) * 1.35)));
const FA = Array.from({ length: 9 }, (_, i) => Math.min(.94, i * .118));
const pick = (list, x, y) => list[Math.floor(noise(x * 3 + 1, y * 5 + 2) * list.length)];

/** cam: {x, y, a}。a は北を0とする時計回りの角度 */
export function renderView(g, game, cam, time) {
  if (!tex) prepare();
  buf ||= g.createImageData(W, H);
  const o = buf.data, sin = Math.sin(cam.a), cos = Math.cos(cam.a), fx = sin, fy = -cos, rx = cos, ry = sin, px = cam.x + .5 - fx * BACK, py = cam.y + .5 - fy * BACK, zb = new Float32Array(W);
  const put = (i, t, k, s, f) => { const F = FOG[f], a = FA[f], l = (1 - a) * s; o[i] = t[k] * l + F[0] * a; o[i + 1] = t[k + 1] * l + F[1] * a; o[i + 2] = t[k + 2] * l + F[2] * a; o[i + 3] = 255; };
  for (let c = 0; c < W; c++) {
    const q = (c + .5) / W * 2 - 1, dx = fx + rx * q * PLANE, dy = fy + ry * q * PLANE;
    let mx = Math.floor(px), my = Math.floor(py), side = 0, d = 0, ch = '#';
    const ax = Math.abs(1 / (dx || 1e-9)), ay = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    let tx = (dx < 0 ? px - mx : mx + 1 - px) * ax, ty = (dy < 0 ? py - my : my + 1 - py) * ay;
    for (let n = 0; n < 26; n++) { if (tx < ty) { d = tx; tx += ax; mx += sx; side = 1; } else { d = ty; ty += ay; my += sy; side = 0; } ch = cellAt(game, mx, my); if (ch === '#' || ch === '%' || ch === 'D' || ch === 'x') break; }
    d = Math.max(.06, d); zb[c] = d;
    let u = side ? py + dy * d : px + dx * d; u -= Math.floor(u); if (side ? dx < 0 : dy > 0) u = 1 - u;
    const t = tex[ch === 'D' ? T.door : ch === 'x' ? T.gap : ch === '%' ? pick(T.ruin, mx, my) : pick(T.forest, mx, my)], h = PROJ / d, top = HZ - h * .5, bot = HZ + h * .5, f = fogStep(d), s = side ? .8 : 1, U = Math.min(63, u * 64 | 0);
    for (let y = 0; y < H; y++) {
      const i = (y * W + c) * 4;
      if (y >= top && y < bot) put(i, t, (Math.min(63, (y - top) / h * 64 | 0) * 64 + U) * 4, s, f);
      else {
        const e = Math.abs(y + .5 - HZ) || .5, D = PROJ * .5 / e, X = px + dx * D, Y = py + dy * D, cx = Math.floor(X), cy = Math.floor(Y), F = fogStep(D), k = (((Y - cy) * 64 & 63) * 64 + ((X - cx) * 64 & 63)) * 4;
        if (y < HZ) put(i, tex[T.canopy], k, .78, F); else { const w = cellAt(game, cx, cy); put(i, tex[w === ',' || w === 'G' || w === 'C' || w === '>' || w === 'f' ? T.paved : T.grass], k, 1, F); }
      }
    }
  }
  g.putImageData(buf, 0, 0);

  /* 置物と強敵 */
  const list = [], r = game.run;
  for (let y = Math.floor(py) - 7; y <= py + 7; y++) for (let x = Math.floor(px) - 7; x <= px + 7; x++) {
    const c = cellAt(game, x, y), k = `${x},${y}`;
    if (c === 'c') list.push({ x, y, o: r.opened[k] ? OBJ.chest_open : OBJ.chest }); else if (c === 'C') list.push({ x, y, o: game.flags.special ? OBJ.chest_open : OBJ.chest });
    else if (c === 'g') list.push({ x, y, o: r.used[k] ? OBJ.herb_used : OBJ.herb, glow: !r.used[k] }); else if (c === 'f') list.push({ x, y, o: r.used[k] ? OBJ.spring_used : OBJ.spring, glow: !r.used[k] });
    else if (c === '<') list.push({ x, y, o: OBJ.up }); else if (c === '>') list.push({ x, y, o: OBJ.down }); else if (c === 'G' && guardAlive(game)) list.push({ x, y, foe: 'guardian' });
  }
  r.foes.forEach((f, i) => { if (f.alive) { const p = cam.foes?.[i] || foePos(game, i); list.push({ ...p, foe: f.enemy }); } });
  for (const s of list) { const X = s.x + .5 - px, Y = s.y + .5 - py; s.z = X * fx + Y * fy; s.h = X * rx + Y * ry; }
  list.filter((s) => s.z > .25 && s.z < 9).sort((a, b) => b.z - a.z).forEach((s) => sprite(g, s, zb, time));
}
const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d', { willReadFrequently: true });
function sprite(g, s, zb, time) {
  sg.clearRect(0, 0, 64, 64); let size = 1, lift = 0;
  if (s.foe) { const e = ENEMIES[s.foe], n = e.size || 32; drawFoe(sg, s.foe, (64 - n) / 2, 64, {}); size = e.size ? 1.12 : 1.25; lift = e.float ? .16 + Math.sin(time / 500) * .03 : 0; } else sg.drawImage(img.objects, s.o * 64, 0, 64, 64, 0, 0, 64, 64);
  const f = fogStep(s.z); if (f) { sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = `rgba(${FOG[f].map(Math.round)},${FA[f]})`; sg.fillRect(0, 0, 64, 64); sg.globalCompositeOperation = 'source-over'; }
  const p = PROJ / s.z * size, cx = W / 2 + s.h / s.z * PROJ, by = HZ + PROJ / s.z * (.5 - lift), x0 = Math.round(cx - p / 2), w = Math.round(p);
  for (let c = Math.max(0, x0); c < Math.min(W, x0 + w); c++) if (zb[c] > s.z - .3) g.drawImage(sc, Math.min(63, Math.floor((c - x0) / w * 64)), 0, 1, 64, c, Math.round(by - p), 1, Math.round(p));
  if (s.glow) for (let i = 0; i < 7; i++) { const t = (time / 1700 + noise(i)) % 1; if (t < .85) { g.fillStyle = i % 2 ? '#fffbe0' : '#a9f0c0'; const n = Math.max(1, Math.round(p / 90)), X = Math.round(cx + (noise(i, 3) - .5) * p * .5); if (zb[Math.max(0, Math.min(W - 1, X))] > s.z - .3) g.fillRect(X, Math.round(by - p * (.1 + t * .5)), n, n); } }
}

/* ---- 地図 ---- */
export function drawMap(g, game, ox, oy, s, view = null) {
  const seen = game.floor.seen, r = game.run, R = view || { x0: 0, y0: 0, x1: 20, y1: 19 };
  const B = (x, y, a, b, w, h, k) => { g.fillStyle = k; g.fillRect(ox + (x - R.x0) * s + a, oy + (y - R.y0) * s + b, w, h); };
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
    if (!seen[`${x},${y}`]) continue; const c = cellAt(game, x, y), k = `${x},${y}`, m = Math.floor(s / 4), n = s - m * 2;
    if (c === '#' || c === '%') { B(x, y, 0, 0, s, s, c === '%' ? '#4a5a5e' : '#1c4a3c'); continue; }
    B(x, y, 0, 0, s, s, game.floor.walked[k] ? '#8fcfa8' : '#5f9f86');
    if (c === 'D') { B(x, y, 0, 0, s, s, '#4a5a5e'); B(x, y, m, m, n, n, '#c98f5a'); } else if (c === 'x') { B(x, y, 0, 0, s, s, '#1c4a3c'); B(x, y, m, m, n, n, game.floor.shortcut ? '#c3f0a0' : '#3f7d5a'); }
    else if (c === '<') B(x, y, m, m, n, n, '#ffffff'); else if (c === '>') B(x, y, m, m, n, n, '#1b2a5a');
    else if (c === 'c') B(x, y, m, m, n, n, r.opened[k] ? '#6b5a3c' : '#f2c65c'); else if (c === 'C') B(x, y, m, m, n, n, game.flags.special ? '#6b5a3c' : '#ff8f5a');
    else if (c === 'g') B(x, y, m, m, n, n, r.used[k] ? '#5a7a5a' : '#f08ab4'); else if (c === 'f') B(x, y, m, m, n, n, r.used[k] ? '#5a7a8a' : '#4fd0e8'); else if (c === 'G' && guardAlive(game)) B(x, y, m, m, n, n, '#e8432c');
  }
  r.foes.forEach((f, i) => { if (!f.alive) return; const p = foePos(game, i); if (p.x < R.x0 || p.x > R.x1 || p.y < R.y0 || p.y > R.y1 || !seen[`${p.x},${p.y}`]) return; const m = Math.max(1, Math.floor(s / 8)); B(p.x, p.y, m, m, s - m * 2, s - m * 2, '#5a1420'); B(p.x, p.y, m + 1, m + 1, s - m * 2 - 2, s - m * 2 - 2, '#ff5a3c'); });
  const cx = ox + (r.x - R.x0 + .5) * s, cy = oy + (r.y - R.y0 + .5) * s, [dx, dy] = DIRS[r.dir], q = s * .42;
  g.fillStyle = '#17121f'; tri(g, cx, cy, dx, dy, q + 1.6); g.fillStyle = '#ffffff'; tri(g, cx, cy, dx, dy, q);
}
function tri(g, x, y, dx, dy, q) { g.beginPath(); g.moveTo(x + dx * q, y + dy * q); g.lineTo(x - dx * q * .8 - dy * q * .85, y - dy * q * .8 + dx * q * .85); g.lineTo(x - dx * q * .8 + dy * q * .85, y - dy * q * .8 - dx * q * .85); g.fill(); }
