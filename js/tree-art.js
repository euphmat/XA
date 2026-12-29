// スキルツリーの背景の描画。世界樹の幹から3つの系統の根が地の底へ伸び、習得した分だけ、根に葉と花が茂る。
// 上から下へ進むほど階級が上がる。座標は、画面の2分の1（幅 640）。全体の高さ（WH）は画面より大きいため、tree.js が見える範囲を上下に動かす
import { SKILLS, PATHS, COMMON, REAR, TIERS } from './data.js';
import { noise } from './gfx.js';
import { clamp, mix } from './effects.js';

export const TW = 640, WH = 1104, TAU = Math.PI * 2, view = { h: 640 };
const AX = 245, PX = [115, 245, 375], SIDE = [0, -32.5, 32.5, -32.5, 32.5, 0, -32.5, 32.5, 0, 0], STEP = [0, 1, 1, 2, 2, 3, 4, 4, 5, 6], ROW = [264, 382, 500, 618, 736, 856, 988], BACK = 187, REAR_X = [78, 180, 310, 411];
/** 階級が占める範囲（上端、下端）。階級の境目は、段の中間に置く */
export function bands() { const cut = (n) => Math.round((ROW[n] + ROW[n + 1]) / 2 + 10); return { 1: [0, cut(1)], 2: [cut(1), cut(3)], 3: [cut(3), cut(4)], 4: [cut(4), cut(5)], 5: [cut(5), WH] }; }
/** 系統の名札の位置 */
export const signs = () => PX.map((x) => [x, 84]);
/** 後衛スキルの名札の位置 */
export const REAR_SIGN = [AX, 140];
/** スキルの位置。{ id: [x, y] } */
export function places(job) {
  const o = {}; PATHS[job].forEach((p, n) => p.ids.forEach((id, i) => { o[id] = [PX[n] + SIDE[i], ROW[STEP[i]]]; }));
  COMMON[job].forEach((id, i) => { o[id] = [i % 2 ? 310 : 180, i < 2 ? 88 : ROW[3]]; }); REAR[job].forEach((id, i) => { o[id] = [REAR_X[i], BACK]; }); return o;
}
/** 根の一覧。from は根元側のスキル（幹から直接伸びる場合は null）、c は曲線の制御点、w は両端の太さ */
export function limbs(job) {
  const at = places(job), o = [];
  PATHS[job].forEach((p, n) => {
    const [root] = p.ids, [x, y] = at[root], d = n - 1;
    o.push({ from: null, to: root, path: n, w: [d ? 24 : 34, 12], c: d ? [AX + d * 10, 26, AX + d * 62, 48, x + d * 8, 44, x, y] : [AX, 30, AX - 5, 70, AX + 6, 110, x, y] });
    for (const id of p.ids) for (const f of Object.keys(SKILLS[id].req || {})) {
      const [x0, y0] = at[f], [x1, y1] = at[id], t = SKILLS[id].tier, dy = y1 - y0, bend = (noise(x0, y1) - .5) * 22;
      o.push({ from: f, to: id, path: n, w: t === 5 ? [7, 6] : t === 4 ? [8, 5] : t === 3 ? [6, 5] : t === 2 ? [7, 6] : [10, 7], c: [x0, y0, x0 + (x1 - x0) * .15 + bend, y0 + dy * .45, x1 - (x1 - x0) * .1 - bend, y1 - dy * .5, x1, y1] });
    }
  });
  COMMON[job].forEach((id, i) => {
    const [x, y] = at[id], d = i % 2 ? 1 : -1, [from] = Object.keys(SKILLS[id].req || {});
    if (from) { const [x0, y0] = at[from], dy = y - y0; o.push({ from, to: id, path: -1, w: [5, 5], c: [x0, y0, x0 + d * 27, y0 + dy * .38, x - d * 27, y0 + dy * .62, x, y] }); return; }
    o.push({ from: null, to: id, path: -1, w: [9, 5], c: [AX + d * 12, 52, AX + d * 34, 50, x - d * 4, 58, x, y] });
  });
  // 後衛スキルは、最も近い系統の根から枝分かれする
  REAR[job].forEach((id, i) => { const [x, y] = at[id], stem = o.find((l) => !l.from && l.path === [0, 1, 1, 2][i]), [x0, y0] = along(stem.c, [.62, .58, .58, .62][i]); o.push({ from: null, to: id, path: -2, w: [7, 4], c: [x0, y0, x0 + (x - x0) * .45, y0 + 5, x, y0 + 16, x, y] }); });
  return o;
}
export const along = (c, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t; return [a * c[0] + b * c[2] + d * c[4] + e * c[6], a * c[1] + b * c[3] + d * c[5] + e * c[7]]; };
/** 根の状態。0=条件が不足, 1=習得可能な状態, 2=習得済み */
export function flowOf(c, l) {
  const have = c.skills[l.to] || 0; if (have) return 2;
  return l.from ? (c.skills[l.from] || 0) >= SKILLS[l.to].req[l.from] && c.lv >= TIERS[SKILLS[l.to].tier].lv ? 1 : 0 : 1;
}
/** 幹から id までの根を、幹の側から順に返す */
export function route(job, id) {
  const all = limbs(job), o = []; let k = id;
  while (k) { const l = all.find((x) => x.to === k); o.unshift(l); k = l.from; } return o;
}

/* ---- 葉。系統ごとに色と形が異なる。色は、暗い順 ---- */
const LEAF = {
  bud: ['#0c2a2c', '#143e3c', '#1d544c', '#29695c', '#3a8270'],
  fire: ['#4c1414', '#922818', '#dc4c1e', '#ff9034', '#ffd668'], gold: ['#4a3210', '#8c641a', '#cf9c30', '#f4d060', '#fff2b0'], wind: ['#0f4030', '#1c7050', '#36b080', '#78ecb0', '#d8ffd8'],
  rear: ['#0c343c', '#16666a', '#2ea49e', '#76e4d4', '#dcfff8'],
  light: ['#3e3820', '#8e7a38', '#dcc264', '#fff0a8', '#ffffff'], dark: ['#1a0e36', '#3a1e70', '#6a3ab4', '#a878ec', '#ecdaff'], blood: ['#38081a', '#7a1430', '#c22c48', '#f2667a', '#ffcaca'],
  ice: ['#16305c', '#2a64a8', '#58a8e4', '#a4e2ff', '#f2fdff'], volt: ['#2e1a56', '#5c32a4', '#9464e4', '#cca8ff', '#fbeaff'], pink: ['#561e3a', '#a43c6c', '#e4709e', '#ffaccc', '#fff2f6'], sky: ['#1a2858', '#30509c', '#5888e0', '#98c0ff', '#e8f4ff'],
};
export const rampOf = (leaf) => LEAF[leaf];
const SHAPE = {
  bud: [[0, 0], [1, 0], [1, -1], [2, -1]], fire: [[1, -2, 1], [0, -1], [1, -1, 1], [0, 0], [1, 0], [2, 0, -1], [1, 1, -1]], gold: [[0, 0], [1, 0, 1], [2, 0], [1, 1, -1], [0, -1, 1], [2, -1, 1]], wind: [[0, 0], [1, 0], [1, -1, 1], [2, -1], [3, -1, 1], [2, 0, -1]],
  light: [[1, -2, 1], [0, -1], [1, -1, 1], [2, -1], [1, 0], [0, 1, -1], [2, 1, -1]], dark: [[0, 0], [1, -1], [1, 0, 1], [2, -2, 1], [2, -1], [3, 0, -1], [1, 1, -1]], blood: [[0, 0], [1, -1, 1], [1, 0, 1], [2, -1], [2, 0], [1, 1, -1], [3, 1, -1]],
  ice: [[1, -1, 1], [0, 0], [1, 0, 1], [2, 0], [1, 1, -1]], volt: [[2, -2, 1], [1, -1], [0, 0], [1, 0, 1], [1, 1], [0, 2, -1]], pink: [[1, -1], [0, 0], [1, 0, 2], [2, 0], [1, 1, -1]], sky: [[0, 0], [1, 0], [1, -1, 1], [2, -1, 1], [2, 0, -1]], rear: [[0, 0], [1, 0, 1], [1, -1, 1], [2, -1], [2, 0, -1], [0, 1, -1]],
};
export function leafAt(g, kind, x, y, tone, flip = 1) { const R = LEAF[kind]; for (const [i, j, d = 0] of SHAPE[kind]) { g.fillStyle = R[Math.max(0, Math.min(4, tone + d))]; g.fillRect(Math.round(x) + i * flip, Math.round(y) + j, 1, 1); } }

/* ---- 背景。地表の光が差し込む浅い層から、結晶、遺跡、星の泉、そして世界樹の種が眠る最深部へと深くなる ---- */
const DEEP = [[0, [70, 96, 58]], [.05, [44, 88, 66]], [.15, [18, 66, 64]], [.36, [12, 48, 70]], [.56, [18, 34, 78]], [.7, [32, 26, 86]], [.81, [46, 34, 104]], [.86, [38, 20, 74]], [.94, [74, 30, 72]], [1, [128, 70, 62]]], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const toneAt = (u) => { const i = Math.max(1, DEEP.findIndex(([v]) => v >= u)), [u0, a] = DEEP[i - 1], [u1, b] = DEEP[i], t = clamp((u - u0) / (u1 - u0)); return a.map((v, k) => mix(v, b[k], t)); };
const wave = (y, n) => Math.sin(y * .021 + n * 2.1) * 9 + Math.sin(y * .057 + n) * 5 + Math.sin(y * .13 + n * 5) * 2;
/** 結晶。根元 (x, y) から、傾き lean で伸びる */
function crystal(g, x, y, len, w, lean, R) { for (let i = 0; i <= len; i++) { const t = i / len, r = w * (t < .72 ? 1 : (1 - t) / .28) * .5, X = Math.round(x + lean * i), Y = Math.round(y - i), n = Math.max(1, Math.round(r)); g.fillStyle = R[0]; g.fillRect(X - n - 1, Y, n * 2 + 2, 1); g.fillStyle = R[2]; g.fillRect(X - n, Y, n, 1); g.fillStyle = R[1]; g.fillRect(X, Y, n, 1); if (i % 9 < 6) { g.fillStyle = R[3]; g.fillRect(X - n, Y, 1, 1); } } }
/** 崩れた石柱 */
function column(g, x, y0, y1, w, R) { for (let y = y0; y < y1; y++) { const cap = y - y0 < 8 || y1 - y < 9 ? 3 : 0, cut = y - y0 < 5 ? Math.floor(noise(y, x) * 5) : 0; g.fillStyle = R[0]; g.fillRect(x - cap + cut, y, w + cap * 2 - cut, 1); g.fillStyle = R[1]; for (let i = 2; i < w - 2; i += 4) if (noise(i + x, y >> 2) > .16) g.fillRect(x + i, y, 2, 1); g.fillStyle = R[2]; g.fillRect(x - cap + cut, y, 1, 1); } g.fillStyle = R[2]; g.fillRect(x - 3, y0 + 8, w + 6, 1); }
let sky = null;
function paintDeep() {
  const H = WH; if (sky) return sky; sky = document.createElement('canvas'); sky.width = TW; sky.height = H; const g = sky.getContext('2d'), d = g.createImageData(TW, H), B = bands(), POOL = B[5][0];
  for (let y = 0; y < H; y++) {
    const tone = toneAt(y / H); for (let x = 0; x < TW; x++) {
      const dx = x - AX, sun = clamp(1 - Math.hypot(dx * .8, y * 1.1) / 260) * .55, ray = clamp(Math.sin(dx / (y + 60) * 13 + 1) * 1.4 - .5) * clamp(1 - y / 300) * .3, pool = clamp(1 - Math.hypot(dx * .55, (y - POOL + 10) * (y > POOL ? 2.4 : 1)) / 150) * .5, a = Math.atan2(y - H - 20, dx), far = Math.hypot(dx * .8, y - H - 20), heart = y > POOL ? clamp(1 - far / 190) * .9 + clamp(Math.sin(a * 22 + 1) * 1.6 - .7) * clamp(1 - far / 230) * .3 : 0, q = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - .5) * 10, p = (y * TW + x) * 4;
      for (let k = 0; k < 3; k++) d.data[p + k] = Math.round((tone[k] + sun * [170, 180, 90][k] + ray * [150, 170, 110][k] + pool * [70, 110, 190][k] + heart * [210, 150, 70][k] + q) / 8) * 8; d.data[p + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0);
  // 奥の遺跡と、星の瞬く深部
  const [r0, r1] = B[3]; for (const [x, w, a, b] of [[34, 15, 12, 40], [76, 12, 44, 30], [168, 13, 26, 34], [306, 13, 34, 30], [408, 15, 8, 38], [440, 12, 50, 26]]) column(g, x, r0 + a, r1 + b, w, ['#1a2b5c', '#22376e', '#3a5490']);
  for (let i = 0; i < 300; i++) { const x = Math.floor(noise(i, 1) * TW), y = Math.floor(H - noise(i, 2) ** 1.5 * H * .5), b = noise(i, 3); g.fillStyle = b > .85 ? '#fff0ff' : b > .5 ? '#b8a8f8' : '#6a68c8'; g.fillRect(x, y, 1, 1); if (b > .93) { g.fillStyle = '#a090f0'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); } }
  // 星の泉。水面の光を、横線で表す。水面の下は、秘奥義の眠る最深部
  for (let y = POOL - 30; y < POOL + 6; y++) { const t = (y - POOL + 30) / 36, n = 2 + Math.round(t * 9); for (let i = 0; i < n; i++) { const a = noise(i, y), w = (6 + noise(y, i) * 34) * (.4 + t), x = AX + (a - .5) * (150 + t * 420); g.fillStyle = ['#4a50c0', '#6478e0', '#98b8ff', '#5a48b0'][Math.floor(noise(i + 9, y) * 4)]; g.globalAlpha = .25 + t * .4; g.fillRect(Math.round(x - w / 2), y, Math.round(w), 1); } } g.globalAlpha = 1;
  // 最深部に眠る、世界樹の種。黄金の光を放ち、周囲に根の跡を伸ばす
  const X = AX, Y = H + 12; for (let i = 0; i < 26; i++) { const a = -Math.PI * (.04 + i / 25 * .92), n = 70 + noise(i, 71) * 80; for (let d = 44; d < n; d += 1) { const w = Math.sin(d * .09 + i) * 3, t = (d - 44) / (n - 44); g.globalAlpha = (1 - t) * .8; g.fillStyle = t < .25 ? '#ffe8a0' : t < .6 ? '#e8a050' : '#a05068'; g.fillRect(Math.round(X + Math.cos(a) * d * 1.5 - Math.sin(a) * w), Math.round(Y + Math.sin(a) * d * .85 + Math.cos(a) * w), t < .3 ? 2 : 1, 1); } } g.globalAlpha = 1;
  for (const [r, k] of [[52, '#5a2438'], [50, '#a85838'], [46, '#e8984c'], [40, '#ffc868'], [31, '#ffe8a0'], [19, '#fffbe0']]) { g.fillStyle = k; for (let j = -r; j < 0; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * 1.35); g.fillRect(X - w, Y + Math.round(j * .92), w * 2, 1); } }
  // 洞窟の壁。手前ほど濃い
  for (let n = 0; n < 3; n++) for (let y = 0; y < H; y++) {
    const u = y / H, k = toneAt(u).map((v) => v * [.66, .46, .28][n]), jag = noise(y >> 2, n) * 7 + noise(y, n + 3) * 2, l = [34, 21, 9][n] + wave(y, n) * .8 + jag + Math.max(0, 26 - y) * .8, r = [30, 18, 6][n] + wave(y + 90, n + 4) * .8 + jag; g.fillStyle = `rgb(${k.map((v) => Math.round(v / 6) * 6).join()})`; g.fillRect(0, y, Math.max(0, Math.round(l)), 1); g.fillRect(Math.round(458 - r), y, TW, 1);
  }
  // 壁の苔と、光るきのこ。中級の層には結晶
  for (let i = 0; i < 520; i++) { const y = Math.floor(noise(i, 21) * B[1][1]), left = i % 2, x = left ? noise(i, 22) * 36 : 424 + noise(i, 22) * 34; g.fillStyle = ['#1f6a48', '#2f8a54', '#57b060', '#16503e'][i % 4]; g.globalAlpha = .75 * (1 - y / B[1][1] * .6); g.fillRect(Math.round(x), y, 1 + (i % 3), 1); } g.globalAlpha = 1;
  for (let i = 0; i < 12; i++) { const x = Math.round(i % 2 ? 6 + noise(i, 31) * 22 : 430 + noise(i, 31) * 18), y = Math.round(B[1][1] * (.42 + noise(i, 32) * .56)), k = i % 3 ? ['#2a7a80', '#58d0c0', '#c8fff0'] : ['#7a5a28', '#e8b050', '#fff0b8']; g.fillStyle = '#c8d8c0'; g.fillRect(x, y, 1, 4); g.fillStyle = k[0]; g.fillRect(x - 3, y - 1, 7, 1); g.fillStyle = k[1]; g.fillRect(x - 2, y - 2, 5, 1); g.fillStyle = k[2]; g.fillRect(x - 1, y - 3, 3, 1); }
  const ICE = ['#123a5c', '#2f7cae', '#6cc4e4', '#d8fbff'], VIO = ['#2a1c5c', '#5a42a8', '#9a7ce4', '#ecdcff'];
  for (const [f, x, len, w, lean, R] of [[.94, 10, 40, 9, .3, ICE], [.98, 24, 26, 7, .55, ICE], [.92, 2, 22, 6, .1, ICE], [.9, 446, 44, 10, -.35, ICE], [.97, 436, 24, 7, -.6, ICE], [1.9, 8, 34, 9, .35, VIO], [1.96, 22, 22, 6, .6, VIO], [1.94, 448, 36, 9, -.3, VIO], [1.98, 434, 20, 6, -.6, VIO]]) { const [a, b] = f > 1.5 ? B[4] : [B[1][1], ROW[3]], u = f > 1.5 ? f - 1 : f; crystal(g, x, a + (b - a) * u, len, w, lean, R); }
  return sky;
}

/* ---- 幹と根 ---- */
const BARK = [['#060f10', '#1c2c2c', '#2c4240', '#48625a'], ['#0a0f0e', '#38302a', '#5c4a3a', '#947a5c']];
const blob = (g, x, y, r, k) => { g.fillStyle = k; const X = Math.round(x), Y = Math.round(y); for (let j = -Math.floor(r); j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); if (w) g.fillRect(X - w, Y + j, w * 2, 1); } };
function wood(g, l, live) {
  const R = BARK[live ? 1 : 0], N = 46, w = (t) => mix(l.w[0], l.w[1], t) / 2 * (1 + (noise(Math.floor(t * 9), l.c[6]) - .5) * .16), step = (fn) => { for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = along(l.c, t); fn(x, y, w(t), i); } };
  step((x, y, r) => blob(g, x, y, r + 1, R[0])); step((x, y, r) => blob(g, x, y, r, R[1])); step((x, y, r) => blob(g, x - r * .22, y - r * .12, r * .66, R[2])); step((x, y, r, i) => { if (i % 3 !== 1) blob(g, x - r * .5, y - r * .2, Math.max(1, r * .22), R[3]); });
  if (l.w[0] > 8) step((x, y, r, i) => { if (noise(i, l.c[7]) > .45) { g.fillStyle = R[0]; g.fillRect(Math.round(x + (noise(i, 3) - .3) * r), Math.round(y), 1, 2 + (i % 3)); } });
}
/** 世界樹の幹。画面の上端から降り、根へ分かれる */
function trunk(g) {
  for (const [x, w, dx] of [[-1, 17, 150], [1, 17, 146], [-1, 12, 84], [1, 12, 92]]) wood(g, { w: [w, 2.5], c: [AX + x * 20, -6, AX + x * 40, 16, AX + x * dx * .7, 14, AX + x * dx, 34 + (dx % 9)] }, true);
  for (let y = 0; y < 78; y++) { const r = 26 + 34 * Math.exp(-y / 13) - y * .13; for (let x = -Math.round(r); x <= r; x++) { const u = x / r, v = noise((x + 60) >> 1, 5) * .5 + noise(x + 60, y >> 4) * .5, edge = Math.abs(u) > .94; g.fillStyle = BARK[1][edge ? 0 : u + v * .5 < -.2 ? 3 : u + v * .7 < .52 ? 2 : 1]; if (v > .82 && !edge) g.fillStyle = BARK[1][0]; g.fillRect(AX + x, y, 1, 1); } }
  for (let i = 0; i < 90; i++) { const x = AX + (noise(i, 41) - .5) * 104, y = noise(i, 42) ** 2 * 46; g.fillStyle = ['#2f7a44', '#58a850', '#98d468'][i % 3]; g.fillRect(Math.round(x), Math.round(y), 2, 1); }
}
/** 根から垂れる細い根。習得済みの根では、淡く光る */
function hairs(g, l, live, col) {
  const len = Math.hypot(l.c[6] - l.c[0], l.c[7] - l.c[1]), n = Math.round(len / 15); for (let i = 1; i < n; i++) {
    const t = i / n, [x, y] = along(l.c, t), s = noise(i, l.c[7]) > .5 ? 1 : -1, m = 9 + noise(l.c[6], i) * 17; let X = x + s * mix(l.w[0], l.w[1], t) * .4, Y = y;
    for (let k = 0; k < m; k++) { X += s * (.75 - k / m * .6) + Math.sin(k * .5 + i) * .25; Y += .35 + k / m * .7; g.fillStyle = k > m - 3 && live ? col : BARK[live ? 1 : 0][k < m * .5 ? 2 : 1]; g.fillRect(Math.round(X), Math.round(Y), 1, 1); }
  }
}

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
  const at = places(c.job), all = limbs(c.job); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(paintDeep(), 0, 0);
  const each = (front) => PATHS[c.job].forEach((p, n) => p.ids.forEach((id, i) => { const have = (c.skills[id] || 0) / SKILLS[id].max; if (!front || have) crown(g, at[id], p.leaf, have ? .35 + have * .65 : 0, n * 40 + i * 7, [30, 38, 38, 38, 38, 38, 46, 46, 54, 64][i], front); }));
  each(false); trunk(g); const lit = (l) => (l.path === -2 ? '#8ff0e0' : l.path < 0 ? '#ffe9a0' : PATHS[c.job][l.path].color); for (const l of all) if (l.from || l.path !== 1) hairs(g, l, flowOf(c, l) === 2, lit(l)); const rank = (l) => (l.from || l.path === -2 ? 0 : l.path < 0 ? 1 : l.path === 1 ? 3 : 2); [...all].sort((a, b) => rank(a) - rank(b)).forEach((l) => wood(g, l, flowOf(c, l) === 2 || (!l.from && l.path !== -2)));
  for (const l of all) { const f = flowOf(c, l); if (f) vein(g, l, lit(l), f === 2); }
  each(true); COMMON[c.job].forEach((id, i) => { const k = (c.skills[id] || 0) / SKILLS[id].max; crown(g, at[id], 'gold', k ? .35 + k * .65 : 0, 200 + i * 9, i < 2 ? 28 : 32, false); }); REAR[c.job].forEach((id, i) => { const k = (c.skills[id] || 0) / SKILLS[id].max; crown(g, at[id], 'rear', k ? .35 + k * .65 : 0, 260 + i * 9, 27, false); });
}
/** 根の中を通る光の筋。習得可能な段階では、点線とする */
function vein(g, l, col, solid) { const len = Math.hypot(l.c[6] - l.c[0], l.c[7] - l.c[1]), n = Math.ceil(len * 1.2); for (let i = 0; i <= n; i++) { if (!solid && i % 7 > 3) continue; const [x, y] = along(l.c, i / n); if (solid) { g.globalAlpha = .55; g.fillStyle = col; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.globalAlpha = 1; g.fillStyle = '#fff8dc'; g.fillRect(Math.round(x), Math.round(y), 1, 1); } else { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), 1, 1); } } }

/* ---- 霧。レベルが不足している階級を覆い、到達すると晴れる ---- */
let mist = null;
function mistStrip() {
  if (mist) return mist; mist = document.createElement('canvas'); mist.width = 256; mist.height = 72; const g = mist.getContext('2d');
  for (const [n, tone] of [[34, '#24405c'], [30, '#34567a'], [22, '#4a7094']]) for (let i = 0; i < n; i++) { const r = 5 + noise(i, n) * 11, x = noise(i, n + 1) * 256, y = 14 + noise(i, n + 2) * 46 + (tone === '#24405c' ? 4 : 0); for (const o of [-256, 0, 256]) for (let j = -Math.floor(r * .6); j <= r * .6; j++) { const w = Math.round(Math.sqrt(1 - (j / (r * .6)) ** 2) * r * 1.5); g.fillStyle = tone; g.fillRect(Math.round(x + o - w), Math.round(y + j), w * 2, 1); } }
  return mist;
}
export function paintMist(g, c, now) {
  const m = mistStrip(), B = bands();
  for (const t of [2, 3, 4, 5]) {
    const [y0, y1] = B[t], shut = c.lv < TIERS[t].lv; g.globalAlpha = shut ? .5 : .14;
    for (let y = y0 - (shut ? 16 : 34), n = 0; shut ? y < y1 - 20 : n < 1; y += 34, n++) { const x = -((now / (90 + t * 14 + n * 9) + n * 97 + t * 40) % 256), h = Math.min(72, WH - y); for (let k = 0; k < 4; k++) g.drawImage(m, 0, 0, 256, h, Math.round(x + k * 256), Math.round(y), 256, h); }
  }
  g.globalAlpha = 1;
}
