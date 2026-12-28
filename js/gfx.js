// 画像の読み込みと、人物・敵の描画
import { JOBS, ENEMIES } from './data.js';
import { WEAPON_ROW } from './weapon-map.js';

/** 基準の画素数。幅は固定。高さ H は、窓の縦横比に応じて H_MIN〜H_MAX の間で変わる（読み込んだ側の H も自動で更新される） */
export const W = 320, H_MIN = 320, H_MAX = 400;
export let H = H_MIN;
/** 画面の下側を占める情報欄の高さ（基準の画素数）。町は施設の札とメンバーの状態だけのため低い */
export const DECK = 140, DECK_TOWN = 85;
/** 戦闘の背景の、上端より上に続く樹冠の行数 */
export const CROWN = 120;
const FILES = ['allies', 'weapons', 'enemies', 'npcs', 'objects', 'dungeon', 'bg_battle', 'bg_battle_2', 'bg_battle_3', 'bg_battle_4', 'bg_battle_5', 'bg_battle_boss', 'bg_town', 'bg_guild', 'bg_shop', 'bg_inn', 'bg_tavern', 'icons'];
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
  const c = document.createElement('canvas'); c.width = img.allies.width; c.height = 24;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.allies, 0, JOBS[job].row * 24, c.width, 24, 0, 0, c.width, 24);
  const v = LOOKS[job][look];
  if (v) {
    const n = (h) => parseInt(h.slice(1), 16), map = new Map();
    HAIR[job].forEach((h, i) => map.set(n(h), n(v[0][i]))); CLOTH[job].forEach((h, i) => map.set(n(h), n(v[1][i])));
    const d = x.getImageData(0, 0, c.width, 24), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const t = map.get(a[i] << 16 | a[i + 1] << 8 | a[i + 2]); if (a[i + 3] && t !== undefined) { a[i] = t >> 16; a[i + 1] = t >> 8 & 255; a[i + 2] = t & 255; } }
    x.putImageData(d, 0, 0);
  }
  return (cache[key] = c);
}

/** 画像の輪郭を保ち、単色で塗りつぶした複製。閃光、残像、状態異常の色付けに使用する */
const tones = new Map();
export function toned(src, color) {
  let m = tones.get(src); if (!m) tones.set(src, m = {}); if (m[color]) return m[color];
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return (m[color] = c);
}

const POSES = ['idle', 'ready', 'strike', 'cast', 'hurt', 'kneel', 'down', 'win', 'run1', 'run2'];
const DIR = { ready: 0, strike: 1, win: 2 };
const READY = [[14, 7], [14, 6], [14, 7], [14, 7]];
const HAND = { ready: READY, run1: READY, run2: READY, strike: [[1, 14], [1, 15], [1, 16], [1, 15]], win: [[14, 3], [14, 3], [1, 5], [1, 4]], cast: [[2, 9], [1, 9], [1, 9], [2, 9]] };
/** 武器を持つ手の位置（人物の左上が原点） */
export const handOf = (c, pose) => HAND[pose]?.[JOBS[c.job].row];
export function shade(g, x, y, w) {
  g.fillStyle = 'rgba(4,14,14,.5)';
  for (let j = -2; j <= 2; j++) { const u = Math.round(w * Math.sqrt(1 - (j / 2.6) ** 2)); g.fillRect(Math.round(x) - u, Math.round(y) + j, u * 2, 1); }
}
/**
 * 人物を描く。(x, y) は足元の左端。左向き。breath は上半身の沈み（0〜1）。
 * o.angle を渡すと、武器を任意の角度で描く（0=真上、45=斜め後ろ、-90=前方）。o.tone を渡すと、単色の影絵になる
 */
export function drawChar(g, c, pose, x, y, breath = 0, o = {}) {
  x = Math.round(x); y = Math.round(y); breath = +breath;
  let s = sheet(c.job, c.look || 0); if (o.tone) s = toned(s, o.tone);
  const k = POSES.indexOf(pose) * 24, h = handOf(c, pose), w = c.equip?.weapon;
  if (h && w && (o.angle !== undefined || pose !== 'cast') && !o.bare) {
    const row = WEAPON_ROW[w.unique || w.base], src = o.tone ? toned(img.weapons, o.tone) : img.weapons;
    const X = x + h[0], Y = y - 24 + h[1], a = o.angle, still = a === undefined ? DIR[pose] ?? 0 : { 45: 0, [-90]: 1, 0: 2 }[a];
    if (still !== undefined) g.drawImage(src, still * 32, row * 32, 32, 32, X - 16, Y - 16, 32, 32);
    else { g.save(); g.translate(X + .5, Y + .5); g.rotate(a * Math.PI / 180); g.drawImage(src, 64, row * 32, 32, 32, -16.5, -16.5, 32, 32); g.restore(); }
  }
  if (breath) { g.drawImage(s, k, 14, 24, 10, x, y - 10, 24, 10); g.drawImage(s, k, 0, 24, 14, x, y - 24 + breath, 24, 14); } else g.drawImage(s, k, 0, 24, 24, x - (pose === 'down' ? 10 : 0), y - 24, 24, 24);
}

const tmp = document.createElement('canvas'); tmp.width = tmp.height = 96; // 最大の敵の大きさ
const tq = tmp.getContext('2d', { willReadFrequently: true });
const noise = (i, j = 0) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
export { noise };
const foes = {};
function foeSprite(id) {
  if (foes[id]) return foes[id]; const e = ENEMIES[id], n = e.size || 32, c = document.createElement('canvas'); c.width = c.height = n;
  c.getContext('2d').drawImage(img.enemies, ...e.sprite, n, n, 0, 0, n, n); return (foes[id] = c);
}
/** 敵を描く。(x, y) は足元の左端。o.gone（0〜1）は消滅の進み、o.tone は単色の影絵、o.breath は上半身の沈み（0〜1） */
export function drawFoe(g, id, x, y, o = {}) {
  let c = foeSprite(id); const s = c.width; x = Math.round(x); y = Math.round(y - s);
  if (o.gone) {
    tq.clearRect(0, 0, 96, 96); tq.drawImage(c, 0, 0); const d = tq.getImageData(0, 0, s, s), a = d.data;
    for (let p = 0; p < s * s; p++) {
      if (!a[p * 4 + 3]) continue; const r = noise(p % s >> 1, (p / s | 0) >> 1) * .75 + (1 - (p / s | 0) / s) * .25;
      if (r < o.gone) a[p * 4 + 3] = 0; else if (r < o.gone + .14) { a[p * 4] = 200; a[p * 4 + 1] = 255; a[p * 4 + 2] = 190; }
    }
    tq.putImageData(d, 0, 0); g.drawImage(tmp, 0, 0, s, s, x, y, s, s); return;
  }
  if (o.tone) c = toned(c, o.tone);
  if (o.breath) { const n = Math.round(s * .6); g.drawImage(c, 0, n, s, s - n, x, y + n, s, s - n); g.drawImage(c, 0, 0, s, n, x, y + o.breath, s, n); } else g.drawImage(c, x, y);
}

/* ---- 画素の粗さを合わせた描画先 ---- */
/** 町の背景などの細かい絵のため、内部の解像度は2倍とする。座標は基準の画素のまま指定できる */
export function screen(canvas) { canvas.width = W * 2; canvas.height = H * 2; const g = canvas.getContext('2d', { alpha: false }); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; return g; }
export function setHeight(n) { H = n; }
/** 一覧用の小さな立ち姿 */
export function portrait(c, pose = 'idle', scale = 4) {
  const e = document.createElement('canvas'); e.width = 24; e.height = 26; e.className = 'px'; e.style.width = `${24 * scale}px`; e.style.height = `${26 * scale}px`; e.setAttribute('aria-hidden', 'true');
  const g = e.getContext('2d'); shade(g, 10, 23, 7); drawChar(g, c, pose, 3, 25); return e;
}
/** 町と施設の背景。基準は下端で、縦長の絵（320×400）は上側を切り取る。従来の 320×180 の絵は、画面全体に広げる */
export function backdrop(g, id) {
  const i = img[`bg_${id}`], tall = i.height / i.width > 1; if (tall) { g.drawImage(i, 0, H - 400, W, 400); return; }
  const w = 180 * W / H; g.drawImage(i, (320 - w) / 2, 0, w, 180, 0, 0, W, H);
}
