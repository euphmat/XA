// 画像の読み込みと、人物・敵・効果の描画
import { JOBS, ENEMIES, GEAR, UNIQUES } from './data.js';

export const W = 320, H = 180;
const FILES = ['allies', 'weapons', 'enemies', 'npcs', 'objects', 'dungeon', 'bg_battle', 'bg_town', 'bg_guild', 'bg_shop', 'bg_inn', 'bg_clinic', 'bg_tavern'];
export const img = {};
export function loadImages(onProgress) {
  let done = 0;
  return Promise.all(FILES.map((f) => new Promise((ok, ng) => {
    const i = new Image(); i.onload = () => { onProgress?.(++done / FILES.length); ok(); }; i.onerror = () => ng(new Error(`画像を読み込めませんでした: ${f}`)); i.src = `assets/${f}.png`; img[f] = i;
  })));
}

/* ---- 外見の色替え。元の3色（暗・中・明）を別の3色へ置き換える ---- */
const HAIR = { swordsman: ['#6d2a1c', '#b8502a', '#ee8f45'], guard: ['#4a3524', '#7d5a38', '#b58a55'], mage: ['#54608a', '#8f9fc6', '#d5def2'], healer: ['#a8683a', '#e0a955', '#ffe39a'] };
const CLOTH = { swordsman: ['#1d3566', '#3463a8', '#6fa3dc'], guard: ['#1f4a3c', '#3b7f5c', '#79b980'], mage: ['#3a1f52', '#6b3a86', '#a569b4'], healer: ['#235548', '#3f8f6e', '#86cf97'] };
const C = {
  dark: ['#2c1c24', '#543440', '#8a5a62'], silver: ['#6f7684', '#a9b1ba', '#e6eaea'], navy: ['#1c2338', '#35426a', '#6478a8'], gold: ['#a8683a', '#e0a955', '#ffe39a'], rose: ['#6a2440', '#b04a6a', '#ee90a0'],
  red: ['#5a1a26', '#a5343c', '#e2705e'], green: ['#1f4a3c', '#3b7f5c', '#79b980'], teal: ['#16464e', '#2b8088', '#74c4bc'], ochre: ['#6b431c', '#b27c34', '#e6bd6c'], blue: ['#1d3566', '#3463a8', '#6fa3dc'], purple: ['#3a1f52', '#6b3a86', '#a569b4'],
};
export const LOOKS = {
  swordsman: [null, [C.dark, C.green], [C.silver, C.purple]], guard: [null, [C.gold, C.blue], [C.dark, C.ochre]],
  mage: [null, [C.rose, C.teal], [C.gold, C.red]], healer: [null, [C.dark, C.blue], [C.navy, C.rose]],
};
const cache = {};
function sheet(job, look) {
  const key = `${job}${look}`; if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = 192; c.height = 24;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.allies, 0, JOBS[job].row * 24, 192, 24, 0, 0, 192, 24);
  const v = LOOKS[job][look];
  if (v) {
    const n = (h) => parseInt(h.slice(1), 16), map = new Map();
    HAIR[job].forEach((h, i) => map.set(n(h), n(v[0][i]))); CLOTH[job].forEach((h, i) => map.set(n(h), n(v[1][i])));
    const d = x.getImageData(0, 0, 192, 24), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const t = map.get(a[i] << 16 | a[i + 1] << 8 | a[i + 2]); if (a[i + 3] && t !== undefined) { a[i] = t >> 16; a[i + 1] = t >> 8 & 255; a[i + 2] = t & 255; } }
    x.putImageData(d, 0, 0);
  }
  return (cache[key] = c);
}

const POSES = ['idle', 'ready', 'strike', 'cast', 'hurt', 'kneel', 'down', 'win'];
const WEAPONS = ['sword', 'mace', 'staff', 'knife'], LOOK = ['iron', 'fang', 'jade', 'relic'], DIR = { ready: 0, strike: 1, win: 2 };
const HAND = { ready: [[14, 7], [14, 6], [14, 7], [14, 7]], strike: [[1, 14], [1, 15], [1, 16], [1, 15]], win: [[14, 3], [14, 3], [1, 5], [1, 4]] };
export function shade(g, x, y, w) {
  g.fillStyle = 'rgba(4,14,14,.5)';
  for (let j = -2; j <= 2; j++) { const u = Math.round(w * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(Math.round(x) - u, Math.round(y) + j, u * 2, 1); }
}
/** 人物を描く。(x, y) は足元の左端。左向き */
export function drawChar(g, c, pose, x, y, breath = false) {
  x = Math.round(x); y = Math.round(y);
  const n = JOBS[c.job].row, s = sheet(c.job, c.look || 0), k = POSES.indexOf(pose) * 24, h = HAND[pose]?.[n], w = c.equip?.weapon;
  if (h && w) {
    const b = GEAR[w.base], row = WEAPONS.indexOf(b.kind) * 4 + LOOK.indexOf(w.unique ? UNIQUES[w.unique].look : b.look);
    g.drawImage(img.weapons, DIR[pose] * 32, row * 32, 32, 32, x + h[0] - 16, y - 24 + h[1] - 16, 32, 32);
  }
  if (breath) { g.drawImage(s, k, 0, 24, 14, x, y - 23, 24, 14); g.drawImage(s, k, 15, 24, 9, x, y - 9, 24, 9); } else g.drawImage(s, k, 0, 24, 24, x - (pose === 'down' ? 10 : 0), y - 24, 24, 24);
}

const tmp = document.createElement('canvas'); tmp.width = tmp.height = 64;
const tq = tmp.getContext('2d', { willReadFrequently: true });
const noise = (i, j = 0) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
export { noise };
/** 敵を描く。(x, y) は足元の左端 */
export function drawFoe(g, id, x, y, o = {}) {
  const e = ENEMIES[id], s = e.size || 32;
  tq.clearRect(0, 0, 64, 64); tq.drawImage(img.enemies, e.sprite * 32, 64 - s, s, s, 0, 0, s, s);
  if (o.white || o.gone || o.tint) {
    const d = tq.getImageData(0, 0, s, s), a = d.data;
    for (let p = 0; p < s * s; p++) {
      if (!a[p * 4 + 3]) continue;
      if (o.white) a[p * 4] = a[p * 4 + 1] = a[p * 4 + 2] = 255;
      else if (o.gone) {
        const r = noise(p % s >> 1, (p / s | 0) >> 1) * .75 + (1 - (p / s | 0) / s) * .25;
        if (r < o.gone) a[p * 4 + 3] = 0; else if (r < o.gone + .14) { a[p * 4] = 200; a[p * 4 + 1] = 255; a[p * 4 + 2] = 190; }
      } else { a[p * 4] = a[p * 4] * .7 + 40; a[p * 4 + 1] = a[p * 4 + 1] * .7 + 10; a[p * 4 + 2] = a[p * 4 + 2] * .7 + 60; }
    }
    tq.putImageData(d, 0, 0);
  }
  g.drawImage(tmp, 0, 0, s, s, Math.round(x), Math.round(y - s), s, s);
}

/* ---- 効果。t は 0〜1 ---- */
const dot = (g, x, y, s, k) => { g.fillStyle = k; g.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); };
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
export const TONE = { cut: ['#d9fff0', '#7fe0c4'], bash: ['#fff6c8', '#ffb648'], fire: ['#fff0b0', '#ee6a3c'], ice: ['#f0fbff', '#7cc4e8'], volt: ['#fffbd0', '#d8b8ff'], heal: ['#e6ffd0', '#76c04e'], guard: ['#dbe8ff', '#6f8fd0'], poison: ['#e6b8ff', '#8f4fb0'], hit: ['#ffffff', '#ff9a7a'] };
export const FX = {
  slash(g, x, y, t, [, b]) {
    const R = 17, a1 = lerp(-2.5, .9, t * 1.6), a0 = lerp(-2.5, .9, t * 1.6 - .75);
    for (let j = -20; j <= 20; j++) for (let i = -20; i <= 20; i++) { const d = Math.hypot(i, j), a = Math.atan2(j, i); if (d < R && Math.hypot(i + 5, j - 2) > R - 4.5 && a > -2.5 && a >= a0 && a <= a1) dot(g, x + i, y + j, 1, d > R - 2 ? '#ffffff' : d > R - 4 ? '#e9fff4' : b); }
  },
  spark(g, x, y, t, [a, b]) {
    for (let i = 0; i < 12; i++) { const q = i * Math.PI / 6 + .2, r = 4 + t * (i % 2 ? 20 : 14); dot(g, x + Math.cos(q) * r, y + Math.sin(q) * r, t < .4 ? 3 : t < .75 ? 2 : 1, i % 2 ? a : b); }
    if (t < .35) for (let i = -7; i <= 7; i++) { dot(g, x + i, y, Math.abs(i) < 3 ? 3 : 1, a); dot(g, x, y + i, Math.abs(i) < 3 ? 3 : 1, a); }
  },
  flame(g, x, y, t, [a, b]) { for (let i = 0; i < 26; i++) { const u = (t * 1.7 + noise(i)) % 1, w = 13 * (1 - u); dot(g, x + (noise(i, 2) - .5) * 2 * w, y + 14 - u * 40, u < .3 ? 4 : u < .65 ? 3 : 1, u < .25 ? '#fffbe0' : i % 2 ? a : b); } },
  ice(g, x, y, t, [a, b]) { for (let i = 0; i < 7; i++) { const u = Math.max(0, Math.min(1, t * 2.4 - i * .16)), X = x - 15 + i * 5 + (i % 2) * 2, h = 12 + noise(i) * 14; if (t < .78) for (let k = 0; k < h * u; k++) { const w = Math.max(1, Math.round(4 * (1 - k / h))); g.fillStyle = k % 5 < 2 ? '#ffffff' : i % 2 ? a : b; g.fillRect(Math.round(X - w / 2), Math.round(y + 14 - k), w, 1); } else dot(g, X + (noise(i, 5) - .5) * 30 * t, y + 8 - noise(i, 6) * 26 * t, 2, i % 2 ? a : b); } },
  bolt(g, x, y, t, [a, b]) { if (Math.floor(t * 9) % 3 === 2) return; const s = Math.floor(t * 9); let X = x; for (let Y = -10; Y < y + 12; Y += 4) { const n = x + (noise(Y, s) - .5) * 18; for (let k = 0; k < 4; k++) { const q = lerp(X, n, k / 4); dot(g, q, Y + k, 3, b); dot(g, q, Y + k, 1, '#ffffff'); } X = n; } for (let i = 0; i < 8; i++) dot(g, x + (noise(i, s) - .5) * 34, y + 10 - noise(i, s + 3) * 16, 2, a); },
  ring(g, x, y, t, [a, b]) { for (let i = 0; i < 14; i++) { const q = i * Math.PI / 7 + t * 5; dot(g, x + Math.cos(q) * 13, y + Math.sin(q) * 4, i % 3 ? 1 : 2, i % 2 ? a : b); const u = (t * 2 + noise(i)) % 1; dot(g, x - 9 + noise(i, 2) * 18, y - u * 28, u < .6 ? 2 : 1, i % 2 ? a : b); } },
  rise(g, x, y, t, [a, b]) { for (let i = 0; i < 10; i++) dot(g, x - 8 + noise(i) * 16, y + 10 - ((t + noise(i, 9)) % 1) * 26, i % 3 ? 1 : 2, i % 2 ? a : b); },
  shield(g, x, y, t, [a, b]) { for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2; if ((i + Math.floor(t * 24)) % 4) dot(g, x + Math.cos(q) * 12, y + Math.sin(q) * 14, 1, i % 2 ? a : b); } },
};

/* ---- 画素の粗さを合わせた描画先 ---- */
export function screen(canvas) { canvas.width = W; canvas.height = H; const g = canvas.getContext('2d', { alpha: false }); g.imageSmoothingEnabled = false; return g; }
/** 一覧用の小さな立ち姿 */
export function portrait(c, pose = 'idle', scale = 4) {
  const e = document.createElement('canvas'); e.width = 24; e.height = 26; e.className = 'px'; e.style.width = `${24 * scale}px`; e.style.height = `${26 * scale}px`; e.setAttribute('aria-hidden', 'true');
  const g = e.getContext('2d'); shade(g, 10, 23, 7); drawChar(g, c, pose, 3, 25); return e;
}
