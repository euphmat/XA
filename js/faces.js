// 人物、敵、町の人の顔。立ち姿の画像から、頭の周辺を切り出して表示する
import { img, DOT, drawChar, drawFoe, drawNpc, loadFoes, lowOf, beastOf } from './gfx.js';
import { slot } from './icons.js';
import { QUESTS } from './data.js';

/** w×h（基準の画素）の小さな絵。z は拡大の段階。draw には、基準の画素の座標で描ける描画先を渡す */
const dots = (w, h, z, draw) => { const c = document.createElement('canvas'); c.width = w * DOT; c.height = h * DOT; c.className = 'px'; c.style.cssText = `width:calc(${w} * var(--p${z}));height:calc(${h} * var(--p${z}));image-rendering:var(--i${z})`; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.scale(DOT, DOT); g.imageSmoothingEnabled = false; draw(g); return c; };
/** 敵の顔。enemies.js の head（枠の左上を原点とする、頭の中心）を中央に合わせて切り出す。大きな敵は、縮小して頭全体を収める */
function face(g, id, cx, cy, r) { const e = beastOf(id), n = e.size || 48, k = n > 100 ? .5 : n > 60 ? .7 : .85, [x, y] = e.head || [n / 2, n / 2]; g.save(); g.translate(cx, cy); g.scale(k, k); g.imageSmoothingEnabled = k !== .5; g.imageSmoothingQuality = 'high'; drawFoe(g, id, -x, n - y - lowOf(id)); g.restore(); }
const later = (id, draw) => { if (img.foe[id]) draw(); else loadFoes([id]).then(draw, () => {}); };
export function foeFace(id, z = 2) { return dots(24, 24, z, (g) => later(id, () => face(g, id, 12, 12, 12))); }
export const charFace = (c, z = 3, pose = 'idle') => dots(18, 17, z, (g) => (pose === 'down' ? drawChar(g, { ...c, equip: {} }, 'down', 4, 18) : drawChar(g, { ...c, equip: {} }, pose, 9, pose === 'kneel' ? 22 : 26.5)));
export const npcFace = (n, z = 4) => dots(16, 15, z, (g) => drawNpc(g, n, 7.5, 26));
export const questSlot = (id, o = {}) => { const q = QUESTS[id]; return slot(q.kind === 'kill' ? foeFace(q.enemy) : q.kind === 'map' ? 'm_map' : q.kind === 'mat' ? q.mat : 'm_stairs', { color: q.kind === 'kill' ? '#d8604c' : '#d0a050', ...o }); };

/* ---- 行動順の表示に使用する、ひし形の顔。青は味方、緑は召喚獣、赤は敵。同種の敵は、下端の文字で区別する ---- */
const R = 13, TONE = { a: ['#3f78c4', '#14264c', '#cfe6ff'], f: ['#b8483c', '#3a1220', '#ffd0bc'], s: ['#2f9c86', '#0e3430', '#c8fff0'] };
export const TOKEN = { w: R * 2 + 1, h: R * 2 + 3 };
/** u は戦闘中の1体（battle.js の allies、foes の要素）。now は、行動中の者を示す金色の枠 */
export function drawToken(c, u, now = false) {
  c.width = TOKEN.w * DOT; c.height = TOKEN.h * DOT; const g = c.getContext('2d'), [top, low, edge] = TONE[u.side], m = R + .5; g.scale(DOT, DOT); g.imageSmoothingEnabled = false;
  const rows = (r, fill) => { for (let y = -r * 2; y <= r * 2; y++) { g.fillStyle = fill(y / 2); const w = r - Math.abs(y / 2); g.fillRect(m - w - .25, m + y / 2 - .25, w * 2 + .5, .5); } }, diamond = (r) => { g.beginPath(); g.moveTo(m, m - r); g.lineTo(m + r, m); g.lineTo(m, m + r); g.lineTo(m - r, m); g.closePath(); };
  rows(R, () => '#050f10'); rows(R - .75, (y) => (now ? (y < 0 ? '#fff3c4' : '#f0b848') : y < 0 ? edge : top)); rows(R - 1.75, () => '#0a1416'); g.save(); diamond(R - 2); g.clip();
  const sky = g.createRadialGradient(m, m - 3, 1, m, m, R); sky.addColorStop(0, top); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(0, 0, TOKEN.w, TOKEN.h);
  const seal = g.getTransform(), body = () => { g.save(); g.setTransform(seal); diamond(R - 2); g.clip(); if (u.side === 'a') drawChar(g, { ...u.ref, equip: {} }, 'idle', m, m + 18.5); else face(g, u.id, m, m); g.restore(); mark(); };
  const mark = () => { const l = u.side === 'f' && /[A-H]$/.test(u.name) && u.name.at(-1); if (!l) return; g.fillStyle = '#050f10'; g.fillRect(m - 4, 20, 8, 9); g.fillStyle = now ? '#ffd873' : edge; g.fillRect(m - 3.5, 20.5, 7, 8); g.fillStyle = '#5a1420'; g.font = '700 8px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(l, m, 27.5); };
  g.restore(); if (u.side === 'a') body(); else later(u.id, body);
}
