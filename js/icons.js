// アイコンの表示。画像は assets/icons.png、位置は icon-map.js（いずれも tools/art/icons.py が出力）
import { MAP } from './icon-map.js';
import { RARITY, UNIQUES, ELEMENT, ELEMENTS } from './data.js';

const el = (cls, css) => { const e = document.createElement('span'); e.className = cls; e.style.cssText = css; e.setAttribute('aria-hidden', 'true'); return e; };
/** z は拡大の段階（1〜4、または切り捨ての '2s'）。1単位（2ドット）の実寸は、画面の倍率に応じて --p1〜--p4 に設定される */
export function icon(id, z = 2, cls = '') {
  const [x, y] = MAP[id] || MAP.m_quest;
  return el(`ic ${cls}`, `--x:${x};--y:${y};--n:${id.startsWith('s_') ? 12 : 24};--z:var(--p${z});--i:var(--i${z})`);
}
/** 枠付きのアイコン。o: color（枠と背景の色）, z, count（右下の個数）, cls */
export function slot(id, o = {}) {
  const e = el(`slot ${o.cls || ''}`, o.color ? `--c:${o.color}` : ''); e.append(typeof id === 'string' ? icon(id, o.z || 2) : id);
  if (o.count !== undefined) { const n = el('cnt', ''); n.textContent = o.count; e.append(n); }
  return e;
}

/* ---- 品物 ---- */
export const gearIcon = (it) => it.unique || it.base;
export const gearTint = (it) => (it.unique ? UNIQUES[it.unique].tint || '#ff8f7a' : RARITY[it.rarity].color);
export const gearSlot = (it, z = 2) => slot(gearIcon(it), { z, color: gearTint(it), cls: it.unique ? 'rare uniq' : it.rarity >= 3 ? 'rare' : it.rarity ? '' : 'plain' });
/** 空の装備欄 */
export const emptySlot = (kind, z = 2) => slot({ weapon: 'sword1', head: 'cap1', body: 'cloth1', acc: 'charm3' }[kind], { z, cls: 'void' });
export const weaponIcon = (c) => (c.equip.weapon ? gearIcon(c.equip.weapon) : { swordsman: 'sword1', guard: 'mace1', mage: 'staff1', healer: 'knife1' }[c.job]);
export const ITEM_TINT = { potion: '#e06a5a', potion2: '#e87898', tonic: '#58a0d8', antidote: '#5fb04c', salts: '#9468c8', bell: '#e0a83c' };
export const itemSlot = (id, o = {}) => slot(id, { color: ITEM_TINT[id] || '#8fb8a6', ...o });

/* ---- 技と属性 ---- */
export const ELEM_TINT = Object.fromEntries(Object.entries(ELEMENT).map(([k, e]) => [k, e.tint]));
const KIND_TINT = { heal: '#5cc06c', revive: '#f08cac', miracle: '#8ce8c0', guard: '#5a8ce0', taunt: '#e8a43c', buff: '#e8c05c', tp: '#58b4f4', passive: '#a8946c' };
export const skillTint = (s) => ELEM_TINT[s.elem] || KIND_TINT[s.type];
export const skillSlot = (id, s, o = {}) => slot(id, { color: skillTint(s), ...o });
export function elem(id) { const e = icon(`s_${id}`); e.removeAttribute('aria-hidden'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', ELEMENTS[id]); e.title = ELEMENTS[id]; return e; }
