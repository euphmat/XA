// スキルツリーの背景の描画。根元から3つの系統の枝が伸び、習得した分だけ葉が茂る。座標は 640×360（画面の2分の1）
import { SKILLS, PATHS, COMMON, TIERS } from './data.js';
import { noise } from './gfx.js';
import { clamp, mix } from './effects.js';

export const TW = 640, TH = 360, TAU = Math.PI * 2;
const PX = [115, 245, 375], SIDE = [0, -32.5, 32.5, -32.5, 32.5, 0, 0], ROW = [277, 226, 226, 173, 173, 118, 57];
/** 階級の境目の高さと、霧で覆う範囲（上端、下端） */
export const BANDS = { 2: [154, 206], 3: [97, 154], 4: [0, 97] };
/** スキルの位置。{ id: [x, y] } */
export function places(job) {
  const o = {}; PATHS[job].forEach((p, n) => p.ids.forEach((id, i) => { o[id] = [PX[n] + SIDE[i], ROW[i]]; }));
  COMMON[job].forEach((id, i) => { o[id] = [i ? 310 : 180, 320]; }); return o;
}
/** 枝の一覧。from は根元側のスキル（幹から直接伸びる場合は null）、c は曲線の制御点、w は両端の太さ */
export function limbs(job) {
  const at = places(job), o = [];
  PATHS[job].forEach((p, n) => {
    const [root] = p.ids, [x, y] = at[root], d = n - 1;
    o.push({ from: null, to: root, path: n, w: [d ? 19 : 25, 11], c: d ? [245 + d * 6, 338, 245 + d * 52, 322, x - d * 14, 322, x, y] : [245, 352, 241, 326, 250, 300, x, y] });
    for (const id of p.ids) for (const f of Object.keys(SKILLS[id].req || {})) {
      const [x0, y0] = at[f], [x1, y1] = at[id], t = SKILLS[id].tier, dy = y0 - y1, bend = (noise(x0, y1) - .5) * 14;
      o.push({ from: f, to: id, path: n, w: t === 4 ? [6.5, 4] : t === 3 ? [5, 4] : t === 2 ? [6, 5] : [9, 6], c: [x0, y0, x0 + (x1 - x0) * .15 + bend, y0 - dy * .45, x1 - (x1 - x0) * .1 - bend, y1 + dy * .5, x1, y1] });
    }
  });
  COMMON[job].forEach((id, i) => { const [x, y] = at[id]; o.push({ from: null, to: id, path: -1, w: [9, 5], c: [245 + (i ? 10 : -10), 350, 245 + (i ? 30 : -30), 348, x - (i ? 22 : -22), 338, x, y] }); });
  return o;
}
export const along = (c, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; return [a * c[0] + b * c[2] + d * c[4] + e * c[6], a * c[1] + b * c[3] + d * c[5] + e * c[7]]; };
/** 枝の状態。0=条件が不足, 1=習得可能な状態, 2=習得済み */
export function flowOf(c, l) {
  const have = c.skills[l.to] || 0; if (have) return 2;
  return l.from ? (c.skills[l.from] || 0) >= SKILLS[l.to].req[l.from] && c.lv >= TIERS[SKILLS[l.to].tier].lv ? 1 : 0 : 1;
}
/** 幹から id までの枝を、根元から順に返す */
export function route(job, id) {
  const all = limbs(job), o = []; let k = id;
  while (k) { const l = all.find((x) => x.to === k); o.unshift(l); k = l.from; } return o;
}

/* ---- 葉。系統ごとに色と形が異なる。色は、暗い順 ---- */
const LEAF = {
  bud: ['#0c2a2c', '#143e3c', '#1d544c', '#29695c', '#3a8270'],
  fire: ['#4c1414', '#922818', '#dc4c1e', '#ff9034', '#ffd668'], gold: ['#4a3210', '#8c641a', '#cf9c30', '#f4d060', '#fff2b0'], wind: ['#0f4030', '#1c7050', '#36b080', '#78ecb0', '#d8ffd8'],
  ice: ['#16305c', '#2a64a8', '#58a8e4', '#a4e2ff', '#f2fdff'], volt: ['#2e1a56', '#5c32a4', '#9464e4', '#cca8ff', '#fbeaff'], pink: ['#561e3a', '#a43c6c', '#e4709e', '#ffaccc', '#fff2f6'], sky: ['#1a2858', '#30509c', '#5888e0', '#98c0ff', '#e8f4ff'],
};
export const rampOf = (leaf) => LEAF[leaf];
const SHAPE = {
  bud: [[0, 0], [1, 0], [1, -1], [2, -1]], fire: [[1, -2, 1], [0, -1], [1, -1, 1], [0, 0], [1, 0], [2, 0, -1], [1, 1, -1]], gold: [[0, 0], [1, 0, 1], [2, 0], [1, 1, -1], [0, -1, 1], [2, -1, 1]], wind: [[0, 0], [1, 0], [1, -1, 1], [2, -1], [3, -1, 1], [2, 0, -1]],
  ice: [[1, -1, 1], [0, 0], [1, 0, 1], [2, 0], [1, 1, -1]], volt: [[2, -2, 1], [1, -1], [0, 0], [1, 0, 1], [1, 1], [0, 2, -1]], pink: [[1, -1], [0, 0], [1, 0, 2], [2, 0], [1, 1, -1]], sky: [[0, 0], [1, 0], [1, -1, 1], [2, -1, 1], [2, 0, -1]],
};
export function leafAt(g, kind, x, y, tone, flip = 1) { const R = LEAF[kind]; for (const [i, j, d = 0] of SHAPE[kind]) { g.fillStyle = R[Math.max(0, Math.min(4, tone + d))]; g.fillRect(Math.round(x) + i * flip, Math.round(y) + j, 1, 1); } }

/* ---- 背景 ---- */
const SKY = [[0, [30, 20, 74]], [70, [28, 38, 98]], [130, [22, 58, 100]], [196, [14, 60, 78]], [270, [10, 46, 50]], [330, [8, 34, 32]], [360, [6, 24, 22]]], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
let sky = null;
function paintSky() {
  if (sky) return sky; sky = document.createElement('canvas'); sky.width = TW; sky.height = TH; const g = sky.getContext('2d'), d = g.createImageData(TW, TH);
  for (let y = 0; y < TH; y++) {
    const i = SKY.findIndex(([v]) => v > y), [y0, a] = SKY[Math.max(0, i - 1)], [y1, b] = SKY[i], t = (y - y0) / (y1 - y0);
    for (let x = 0; x < TW; x++) {
      const veil = Math.max(0, Math.sin(x * .017 + Math.sin(y * .03) * 1.4) * Math.sin(x * .041 + 1)) * clamp(1 - Math.abs(y - 58) / 58) * .55, halo = clamp(1 - Math.hypot((x - 245) * .8, y - 96) / 190) * .3 + clamp(1 - Math.hypot((x - 245) * .7, y - 300) / 150) * .22, q = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * 9, p = (y * TW + x) * 4;
      for (let k = 0; k < 3; k++) d.data[p + k] = Math.round((mix(a[k], b[k], t) + veil * [30, 130, 120][k] + halo * [90, 120, 90][k] + q) / 7) * 7; d.data[p + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0);
  for (let i = 0; i < 230; i++) { const x = Math.floor(noise(i, 1) * TW), y = Math.floor(noise(i, 2) ** 1.6 * 190), b = noise(i, 3); g.fillStyle = b > .85 ? '#fff6d8' : b > .5 ? '#a8c8f0' : '#6888c0'; g.fillRect(x, y, 1, 1); if (b > .94) { g.fillStyle = '#8ca8e0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
  // 遠くの樹々と地面
  for (let n = 0; n < 3; n++) { g.fillStyle = ['#0d3c42', '#0a2e32', '#072224'][n]; for (let x = 0; x < TW; x++) { const t = Math.abs(((x + n * 37) % (46 - n * 6)) / (46 - n * 6) - .5) * 2, k = Math.floor((x + n * 37) / (46 - n * 6)), y = 268 + n * 24 - noise(k, n + 5) * 34 + t * (34 + n * 6) - Math.floor(noise(x >> 1, n) * 4); g.fillRect(x, Math.round(y), 1, TH); } }
  g.fillStyle = '#0c2c22'; for (let x = 0; x < TW; x++) { const y = Math.round(347 + Math.abs(x - 245) * .022 + Math.sin(x * .05) * 1.5 - noise(x, 9) * 2.5); g.fillRect(x, y, 1, TH); } for (let i = 0; i < 260; i++) { g.fillStyle = noise(i, 7) > .6 ? '#2c6a48' : '#184a36'; g.fillRect(Math.floor(noise(i, 8) * TW), 349 + Math.floor(noise(i, 9) * 11), 1 + (i % 2), 1); }
  return sky;
}

/* ---- 幹と枝 ---- */
const BARK = [['#060f10', '#1c2c2c', '#2c4240', '#48625a'], ['#0a0f0e', '#38302a', '#5c4a3a', '#947a5c']];
const blob = (g, x, y, r, k) => { g.fillStyle = k; const X = Math.round(x), Y = Math.round(y); for (let j = -Math.floor(r); j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); if (w) g.fillRect(X - w, Y + j, w * 2, 1); } };
function wood(g, l, live) {
  const R = BARK[live ? 1 : 0], N = 46, w = (t) => mix(l.w[0], l.w[1], t) / 2 * (1 + (noise(Math.floor(t * 9), l.c[6]) - .5) * .16), step = (fn) => { for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = along(l.c, t); fn(x, y, w(t), i); } };
  step((x, y, r) => blob(g, x, y, r + 1, R[0])); step((x, y, r) => blob(g, x, y, r, R[1])); step((x, y, r) => blob(g, x - r * .22, y - r * .12, r * .66, R[2])); step((x, y, r, i) => { if (i % 3 !== 1) blob(g, x - r * .5, y - r * .2, Math.max(1, r * .22), R[3]); });
  if (l.w[0] > 8) step((x, y, r, i) => { if (noise(i, l.c[7]) > .45) { g.fillStyle = R[0]; g.fillRect(Math.round(x + (noise(i, 3) - .3) * r), Math.round(y), 1, 2 + (i % 3)); } });
}
/** 根。幹の根元から、左右へ広がる */
function roots(g) { for (const [x, w, dx] of [[-1, 15, 74], [1, 15, 78], [-1, 11, 44], [1, 11, 40]]) wood(g, { w: [w, 3], c: [245 + x * 7, 336, 245 + x * dx * .3, 340, 245 + x * dx * .7, 350, 245 + x * dx, 356 + (dx % 5)] }, true); }

/** 葉の茂み。k（0〜1）の割合だけ、系統の色に染まる */
function crown(g, [x, y], kind, k, seed, size, front) {
  const n = Math.round(size * size * (front ? .1 : .34));
  for (let i = 0; i < n; i++) {
    const a = noise(i, seed) * TAU, d = Math.sqrt(noise(i, seed + 1)) * (front ? .5 : 1) + (front ? .52 : 0), dx = Math.cos(a) * d * size * 1.12, dy = Math.sin(a) * d * size * .82, live = noise(i, seed + 2) < k;
    leafAt(g, live ? kind : 'bud', x + dx, y + dy, Math.round(clamp(1.7 - dy / size * 1.5 - dx / size * .5 + (noise(i, seed + 3) - .5) * 1.8, 0, 4)), i % 2 ? 1 : -1);
  }
}
/** 動かない部分を描く。習得の状況が変化した際だけ、描き直す */
export function paintTree(g, c) {
  const at = places(c.job), all = limbs(c.job); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(paintSky(), 0, 0);
  const each = (front) => PATHS[c.job].forEach((p, n) => p.ids.forEach((id, i) => { const have = (c.skills[id] || 0) / SKILLS[id].max; if (!front || have) crown(g, at[id], p.leaf, have ? .35 + have * .65 : 0, n * 40 + i * 7, i === 0 ? 20 : i === 6 ? 40 : i === 5 ? 34 : 30, front); }));
  each(false); roots(g); const rank = (l) => (l.from ? 0 : l.path < 0 ? 1 : l.path === 1 ? 3 : 2); [...all].sort((a, b) => rank(a) - rank(b)).forEach((l) => wood(g, l, flowOf(c, l) === 2 || !l.from));
  for (const l of all) { const f = flowOf(c, l), col = l.path < 0 ? '#ffe9a0' : PATHS[c.job][l.path].color; if (f) vein(g, l, col, f === 2); }
  each(true); COMMON[c.job].forEach((id, i) => { const k = (c.skills[id] || 0) / SKILLS[id].max; crown(g, at[id], 'gold', k ? .35 + k * .65 : 0, 200 + i * 9, 21, false); });
}
/** 枝の中を通る光の筋。習得可能な段階では、点線とする */
function vein(g, l, col, solid) { const len = Math.hypot(l.c[6] - l.c[0], l.c[7] - l.c[1]), n = Math.ceil(len * 1.2); for (let i = 0; i <= n; i++) { if (!solid && i % 7 > 3) continue; const [x, y] = along(l.c, i / n); if (solid) { g.globalAlpha = .55; g.fillStyle = col; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.globalAlpha = 1; g.fillStyle = '#fff8dc'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } else { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); } } }

/* ---- 霧。レベルが不足している階級を覆い、到達すると晴れる ---- */
let mist = null;
function mistStrip() {
  if (mist) return mist; mist = document.createElement('canvas'); mist.width = 256; mist.height = 72; const g = mist.getContext('2d');
  for (const [n, tone] of [[34, '#24405c'], [30, '#34567a'], [22, '#4a7094']]) for (let i = 0; i < n; i++) { const r = 5 + noise(i, n) * 11, x = noise(i, n + 1) * 256, y = 14 + noise(i, n + 2) * 46 + (tone === '#24405c' ? 4 : 0); for (const o of [-256, 0, 256]) for (let j = -Math.floor(r * .6); j <= r * .6; j++) { const w = Math.round(Math.sqrt(1 - (j / (r * .6)) ** 2) * r * 1.5); g.fillStyle = tone; g.fillRect(Math.round(x + o - w), Math.round(y + j), w * 2, 1); } }
  return mist;
}
export function paintMist(g, c, now) {
  const m = mistStrip();
  for (const t of [4, 3, 2]) {
    const [y0, y1] = BANDS[t], shut = c.lv < TIERS[t].lv; g.globalAlpha = shut ? .5 : .16;
    for (let y = shut ? y1 - 60 : y1 - 34, n = 0; shut ? y > y0 - 50 : n < 1; y -= 34, n++) { const x = -((now / (90 + t * 14 + n * 9) + n * 97 + t * 40) % 256), h = Math.min(72, y1 + 8 - y); for (let k = 0; k < 4; k++) g.drawImage(m, 0, 0, 256, h, Math.round(x + k * 256), Math.round(y), 256, h); }
  }
  g.globalAlpha = 1;
}
