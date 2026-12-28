// 人物、敵、町の人の顔。立ち姿の画像から、頭の周辺を切り出して表示する
import { img, drawChar } from './gfx.js';
import { slot } from './icons.js';
import { QUESTS } from './data.js';

const dots = (w, h, z, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'px'; c.style.cssText = `width:calc(${w} * var(--p${z}));height:calc(${h} * var(--p${z}))`; c.setAttribute('aria-hidden', 'true'); draw(c.getContext('2d')); return c; };
// 敵の画像（assets/enemies.png）で切り出す位置
const FACE = { wolf: [8, 36], beetle: [38, 36], mask: [68, 34], moth: [99, 34], guardian: [132, 33], stag: [193, 6] };
export const foeFace = (id, z = 2) => dots(24, 24, z, (g) => g.drawImage(img.enemies, ...FACE[id], 24, 24, 0, 0, 24, 24));
export const charFace = (c, z = 3, pose = 'idle') => dots(18, 17, z, (g) => (pose === 'down' ? drawChar(g, { ...c, equip: {} }, 'down', 7, 19) : drawChar(g, { ...c, equip: {} }, pose, 1, pose === 'kneel' ? 20 : 24)));
export const npcFace = (n, z = 4) => dots(16, 15, z, (g) => g.drawImage(img.npcs, n * 16, 0, 16, 15, 0, 0, 16, 15));
export const questSlot = (id, o = {}) => { const q = QUESTS[id]; return slot(q.kind === 'kill' ? foeFace(q.enemy) : q.kind === 'map' ? 'm_map' : q.kind === 'mat' ? q.mat : 'm_stairs', { color: q.kind === 'kill' ? '#d8604c' : '#d0a050', ...o }); };
