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

/* ---- 行動順の表示に使用する、丸い顔。縁の色は、青が味方、緑が召喚獣、赤が敵を表す ---- */
const TONE = { a: ['#6ea8e0', '#1d2f45'], f: ['#e0786a', '#40201e'], s: ['#5cc4a8', '#17382f'] };
/** 顔の幅（基準の画素数）と、描画の細かさ。表示の大きさによらず輪郭が滑らかになるように、大きく描いてから縮める */
const ROUND = 18, SHARP = 8;
/** u は戦闘中の1体（battle.js の allies、foes の要素）。now は、行動中の者を示す明るい縁 */
export function drawToken(c, u, now = false) {
  c.width = c.height = ROUND * SHARP; const g = c.getContext('2d'), [edge, base] = TONE[u.side], m = ROUND / 2, circle = (r, fill) => { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }; g.scale(SHARP, SHARP);
  circle(m, now ? '#fff6dc' : edge); circle(m - 1, base); const at = g.getTransform();
  const body = () => { g.save(); g.setTransform(at); g.beginPath(); g.arc(m, m, m - 1, 0, Math.PI * 2); g.clip(); g.imageSmoothingEnabled = false; if (u.side === 'a') drawChar(g, { ...u.ref, equip: {} }, 'idle', m, m + 17.5); else face(g, u.id, m, m); g.restore(); };
  if (u.side === 'a') body(); else later(u.id, body);
}
