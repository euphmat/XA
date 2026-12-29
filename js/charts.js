// グラフの部品。ステータスの五角形、項目ごとの帯、割合の円
import { h, bar } from './ui.js';
import { icon } from './icons.js';
import { STATS } from './data.js';
import { TERM, term } from './text.js';
import { derive, expToNext, MAX_LEVEL } from './chars.js';

const NS = 'http://www.w3.org/2000/svg', KEYS = Object.keys(STATS);
const s = (tag, p, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in p) e.setAttribute(k, p[k]); e.append(...kids); return e; };
/** ステータスの五角形。v は { str, vit, int, agi, luk }、max は外周の値、r は半径。頂点に、名称と値を添える */
export function radar(v, max, r = 84) {
  const w = r * 2 + 140, t = r * 1.81 + 96, cx = w / 2, cy = r + 48, at = (i, k) => { const a = -Math.PI / 2 + i * Math.PI * 2 / KEYS.length; return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]; };
  const ring = (k) => KEYS.map((_, i) => at(i, typeof k === 'function' ? k(i) : k).map((n) => n.toFixed(1)).join()).join(' '), share = (i) => Math.max(.06, Math.min(1, v[KEYS[i]] / max));
  const pic = s('svg', { class: 'radar', width: w, height: t, viewBox: `0 0 ${w} ${t}`, 'aria-hidden': 'true' }, s('polygon', { class: 'web out', points: ring(1) }), ...[.33, .66].map((k) => s('polygon', { class: 'web', points: ring(k) })), ...KEYS.map((_, i) => { const [x, y] = at(i, 1); return s('line', { class: 'web', x1: cx, y1: cy, x2: x, y2: y }); }), s('polygon', { class: 'now', points: ring(share) }), ...KEYS.map((_, i) => { const [x, y] = at(i, share(i)); return s('rect', { class: 'dot', x: x - 3, y: y - 3, width: 6, height: 6 }); }));
  return h('div', { class: 'radar-box', style: `width:${w}px;height:${t}px` }, pic, KEYS.map((k, i) => { const [x, y] = at(i, 1 + 26 / r), side = Math.sign(Math.round(x - cx)); return h('div', { class: `tip w-${TERM[k][1]}`, style: `left:${x + side * 12}px;top:${y}px` }, h('b', null, icon(TERM[k][0], 2, 'gl'), v[k]), h('span', { class: 'w', text: STATS[k] })); }));
}
/** 割合の円。v は 0〜100 */
export const ring = (v, { d = 92, color } = {}) => h('div', { class: 'ring', role: 'img', 'aria-label': `${v}%`, style: `--v:${v};--d:${d}px;${color ? `--w:${color}` : ''}` }, h('b', null, v, h('small', { text: '%' })));

/** 帯で示す項目。[キー, 名称] */
export const POWER = [['atk', '攻撃力'], ['mat', '魔法攻撃力'], ['def', '防御力'], ['mdf', '魔法防御力'], ['agi', 'スピード'], ['crit', 'クリティカル率']];
/** 項目ごとの帯。rows は [TERM の名前, 名称, 値, 最大, 値の表記] */
export const bars = (rows, cls = '') => h('div', { class: `power ${cls}` }, rows.map(([k, n, v, max, text = v]) => h('div', null, icon(TERM[k][0]), h('span', { class: `w w-${TERM[k][1]}`, text: n }), h('div', { class: `w-${TERM[k][1]}` }, bar(v, Math.max(1, max), 'stat')), h('b', { text }))));
/** 仲間1人のステータスの帯。list は、長さの基準とする仲間 */
export function powerBars(c, list = [c], cls = '') {
  const d = derive(c), all = list.map((x) => derive(x)), top = (k) => Math.max(d[k], ...all.map((x) => x[k])) * 1.08;
  return bars(POWER.map(([k, n]) => (k === 'crit' ? [k, n, Math.round(d.crit), 100, `${Math.round(d.crit)}%`] : [k, n, d[k], top(k)])), cls);
}
/** 仲間1人のステータスの五角形 */
export function statRadar(c, list = [c], r) { const d = derive(c), top = Math.max(...[c, ...list].flatMap((x) => { const e = derive(x); return KEYS.map((k) => e[k]); })); return radar(Object.fromEntries(KEYS.map((k) => [k, d[k]])), top, r); }
/** 残量と成長。HP、TP、経験値の帯に、残りのSPを添える */
export function vitals(c) {
  const d = derive(c), max = c.lv >= MAX_LEVEL, row = (k, n, v, m, cls, text) => h('div', null, h('div', { class: 'row sp' }, term(k, n), h('span', null, text ?? [h('b', { text: v }), h('small', { text: ` / ${m}` })])), bar(v, m, cls));
  return h('div', { class: 'vitals-box' }, row('hp', 'HP', c.hp, d.hp, ''), row('tp', 'TP', c.tp, d.tp, 'tp'), row('exp', '経験値', max ? 1 : c.exp, max ? 1 : expToNext(c.lv), 'exp', h('small', { text: max ? 'レベルは最大です。' : `次のLvまで ${expToNext(c.lv) - c.exp}` })), h('div', { class: 'row sp' }, term('sp', '残りSP'), h('b', { class: 'gold', text: c.sp })));
}
/** 推奨レベルの範囲と、メンバーの平均レベルの位置 */
export function levelScale(low, high, now) {
  const from = Math.max(0, Math.min(low, now) - 4), to = Math.max(high, now) + 4, x = (n) => `${(n - from) / (to - from) * 100}%`;
  return h('div', { class: 'scale', 'aria-hidden': 'true' }, h('i', { style: `left:${x(low)};right:calc(100% - ${x(high)})` }), h('s', { class: now < low ? 'under' : '', style: `left:${x(now)}` }));
}
