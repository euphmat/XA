// 人物、敵、町の人の顔。立ち姿の画像から、頭の周辺を切り出して表示する
import { img, drawChar, drawFoe } from './gfx.js';
import { slot } from './icons.js';
import { QUESTS, ENEMIES } from './data.js';

const dots = (w, h, z, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'px'; c.style.cssText = `width:calc(${w} * var(--p${z}));height:calc(${h} * var(--p${z}))`; c.setAttribute('aria-hidden', 'true'); draw(c.getContext('2d')); return c; };
// 敵の絵で、行動順のひし形の中央に合わせる位置（頭の中心）。依頼の一覧などの四角い枠でも、この位置を基準に切り出す
export const HEAD = {
  wolf: [23, 12], beetle: [21, 15], mask: [16, 15], moth: [15, 15], guardian: [16, 17], stag: [49, 22],
  frog: [20, 13], jelly: [15, 11], dragonfly: [21, 14], pitcher: [15, 14], spider: [20, 16], treant: [14, 13], wisp: [15, 16], owl: [15, 11], sentinel: [12, 11], knight: [12, 11], lizard: [21, 15], serpent: [20, 11],
  croc: [48, 31], bear: [42, 18], golem: [32, 18], lion: [46, 23], dragon: [76, 29],
};
const FRAME = { wolf: [8, 4], beetle: [6, 4], mask: [4, 2], moth: [3, 2], guardian: [4, 1], stag: [33, 6] }; // 枠に合わせて、個別に調整した切り出し位置
export function foeFace(id, z = 2) { const e = ENEMIES[id], n = e.size || 32, at = FRAME[id] || HEAD[id].map((v) => Math.max(0, Math.min(n - 24, v - 12))); return dots(24, 24, z, (g) => g.drawImage(img.enemies, e.sprite[0] + at[0], e.sprite[1] + at[1], 24, 24, 0, 0, 24, 24)); }
export const charFace = (c, z = 3, pose = 'idle') => dots(18, 17, z, (g) => (pose === 'down' ? drawChar(g, { ...c, equip: {} }, 'down', 7, 19) : drawChar(g, { ...c, equip: {} }, pose, 1, pose === 'kneel' ? 20 : 24)));
export const npcFace = (n, z = 4) => dots(16, 15, z, (g) => g.drawImage(img.npcs, n * 16, 0, 16, 15, 0, 0, 16, 15));
export const questSlot = (id, o = {}) => { const q = QUESTS[id]; return slot(q.kind === 'kill' ? foeFace(q.enemy) : q.kind === 'map' ? 'm_map' : q.kind === 'mat' ? q.mat : 'm_stairs', { color: q.kind === 'kill' ? '#d8604c' : '#d0a050', ...o }); };

/* ---- 行動順の表示に使用する、ひし形の顔。青は味方、赤は敵。同種の敵は、下端の文字で区別する ---- */
const R = 13, TONE = { a: ['#3f78c4', '#14264c', '#cfe6ff'], f: ['#b8483c', '#3a1220', '#ffd0bc'] };
const LETTER = { A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'] };
export const TOKEN = { w: R * 2 + 1, h: R * 2 + 3 };
/** u は戦闘中の1体（battle.js の allies、foes の要素）。now は、行動中の者を示す金色の枠 */
export function drawToken(c, u, now = false) {
  c.width = TOKEN.w; c.height = TOKEN.h; const g = c.getContext('2d'), [top, low, edge] = TONE[u.side], rows = (r, fill) => { for (let y = -r; y <= r; y++) { g.fillStyle = fill(y); g.fillRect(R - r + Math.abs(y), R + y, (r - Math.abs(y)) * 2 + 1, 1); } };
  rows(R, () => '#000'); g.globalCompositeOperation = 'source-atop'; // 以降の描画は、ひし形の内側だけに反映される
  rows(R, () => '#050f10'); rows(R - 1, () => (now ? '#ffd873' : edge)); g.save(); g.beginPath(); for (let y = 2 - R; y <= R - 2; y++) g.rect(2 + Math.abs(y), R + y, (R - 2 - Math.abs(y)) * 2 + 1, 1); g.clip();
  const sky = g.createLinearGradient(0, 2, 0, R * 2 - 2); sky.addColorStop(0, top); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(0, 0, TOKEN.w, TOKEN.h);
  if (u.side === 'a') drawChar(g, { ...u.ref, equip: {} }, 'idle', 5, 31); else drawFoe(g, u.id, R - HEAD[u.id][0], R - HEAD[u.id][1] + (ENEMIES[u.id].size || 32));
  g.restore(); g.globalCompositeOperation = 'source-over'; const m = u.side === 'f' && LETTER[u.name.at(-1)]; if (!m) return;
  g.fillStyle = '#050f10'; g.fillRect(R - 3, 20, 7, 9); g.fillStyle = now ? '#ffd873' : edge; g.fillRect(R - 2, 21, 5, 7); g.fillStyle = '#5a1420'; m.forEach((r, y) => [...r].forEach((v, x) => v === '1' && g.fillRect(R - 1 + x, 22 + y, 1, 1)));
}
