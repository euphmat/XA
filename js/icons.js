// アイコンの表示。画像は assets/icons.png、位置は icon-map.js（いずれも tools/art/icons.py が出力）
import { MAP } from './icon-map.js';
import { RARITY, JOBS, ELEMENT, ELEMENTS, ITEMS } from './data.js';
import { effectOf } from './arcana.js';

/** 専用の絵が完成するまで、似た品の絵で代用する素材 */
export const STAND_IN = Object.fromEntries(Object.entries({
  frogskin: 'snakeskin emberskin nightfur', fang: 'scythe twinfang jadefang stinger sandjaw crescentfang', antler: 'tusk whitehorn hydrahorn', resin: 'spiritnut toadoil', dust: 'queensting', mossfur: 'mossback nightmane', heartwood: 'kingbark', lotus: 'reed songpetal',
  shell: 'crabshell lotusshell towershell legplate amberplate', plume: 'heronquill sunfeather flameplume seraphwing', wing: 'voltfin cloudfin copperwing crimsonwing', jelly: 'mistdrop queenveil', redclaw: 'digclaw reapersickle', moonheart: 'mirrorhoof rootcore whitecore eclipsecrown',
  prism: 'moonglass ambercrystal ore', rune: 'gargstone riddlestone oldplate', silk: 'goldsilk shadowcloth', nectar: 'goldfruit', goldmane: 'goldhalo',
}).flatMap(([k, l]) => l.split(' ').map((id) => [id, k])));
const el = (cls, css) => { const e = document.createElement('span'); e.className = cls; e.style.cssText = css; e.setAttribute('aria-hidden', 'true'); return e; };
/** z は拡大の段階（1〜4、または切り捨ての '2s'）。1単位（2ドット）の実寸は、画面の倍率に応じて --p1〜--p4 に設定される */
export function icon(id, z = 2, cls = '') {
  const [x, y] = MAP[id] || MAP[STAND_IN[id]] || MAP.m_quest;
  return el(`ic ${cls}`, `--x:${x};--y:${y};--n:${id.startsWith('s_') ? 12 : 24};--z:var(--p${z});--i:var(--i${z})`);
}
/** 枠付きのアイコン。o: color（枠と背景の色）, z, count（右下の個数）, cls */
export function slot(id, o = {}) {
  const e = el(`slot ${o.cls || ''}`, o.color ? `--c:${o.color}` : ''); e.append(typeof id === 'string' ? icon(id, o.z || 2) : id);
  if (o.count !== undefined) { const n = el('cnt', ''); n.textContent = o.count; e.append(n); }
  return e;
}

/* ---- 品物 ---- */
export const gearIcon = (it) => it.base;
export const gearTint = (it) => effectOf(it)?.tint || RARITY[it.rarity].color;
export const gearSlot = (it, z = 2) => slot(gearIcon(it), { z, color: gearTint(it), cls: effectOf(it) ? 'rare uniq' : it.rarity >= 3 ? 'rare' : it.rarity ? '' : 'plain' });
/** 空の装備欄 */
export const emptySlot = (kind, z = 2) => slot({ weapon: 'sword1', head: 'cap1', body: 'cloth1', hand: 'glove1', foot: 'shoes1', acc: 'charm4' }[kind], { z, cls: 'void' });
export const weaponIcon = (c) => (c.equip.weapon ? gearIcon(c.equip.weapon) : `${JOBS[c.job].weapon}1`);
export const ITEM_TINT = Object.fromEntries(Object.entries(ITEMS).map(([k, x]) => [k, x.tint]));
export const itemSlot = (id, o = {}) => slot(id, { color: ITEM_TINT[id] || '#8fb8a6', ...o });

/* ---- 技と属性 ---- */
export const ELEM_TINT = Object.fromEntries(Object.entries(ELEMENT).map(([k, e]) => [k, e.tint]));
const KIND_TINT = { heal: '#5cc06c', revive: '#f08cac', miracle: '#8ce8c0', guard: '#5a8ce0', taunt: '#e8a43c', buff: '#e8c05c', tp: '#58b4f4', passive: '#a8946c' };
export const skillTint = (s) => ELEM_TINT[s.elem] || KIND_TINT[s.type];
export const skillSlot = (id, s, o = {}) => slot(id, { color: skillTint(s), ...o });
export function elem(id) { const e = icon(`s_${id}`); e.removeAttribute('aria-hidden'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', ELEMENTS[id]); e.title = ELEMENTS[id]; return e; }
