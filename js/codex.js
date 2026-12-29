// 固有効果の図鑑。発見した効果の内容と、未発見の効果の手がかりを表示する
import { app } from './app.js';
import { h, plate, tabs, paint, bar } from './ui.js';
import { slot, gearSlot, emptySlot, skillSlot } from './icons.js';
import { foeFace } from './faces.js';
import { ARCANA, codexOf, touches } from './arcana.js';
import { JOBS, SKILLS, SLOTS, ENEMIES, FLOORS } from './data.js';
import { gearName, gearColor } from './items.js';
import { sheet, gearRank } from './panels.js';

/** 分類。職業向け、全職業共通、特定の敵の戦利品 */
const groupOf = (k) => (ARCANA[k].from ? 'foe' : ARCANA[k].job || 'all');
/** 装備できる職業が実装されている効果 */
const listed = () => Object.keys(ARCANA).filter((k) => !ARCANA[k].job || JOBS[ARCANA[k].job]);
export const codexCount = (g) => { const l = listed(); return [l.filter((k) => g.arcana?.[k]).length, l.length]; };

/** 強敵、番人、領域の主が待ち構えている階 */
const homeOf = (id) => +Object.keys(FLOORS).find((n) => { const f = FLOORS[n]; return f.boss === id || f.guard === id || f.foes?.some((x) => x.enemy === id); });
/** 未発見の効果の手がかり */
function hintOf(g, a) {
  if (!a.from) return a.floor <= g.depth ? '到達した階の敵、宝箱、掘り出し物から入手できる場合があります。' : `地下${a.floor}階以降で入手できる場合があります。`;
  return `${a.from.map((id) => { const n = homeOf(id); return g.kills[id] ? `${ENEMIES[id].name}（地下${n}階）` : n <= g.depth ? `地下${n}階の、討伐していない強敵` : 'まだ到達していない階の強敵'; }).join('、')}の戦利品に付く場合があります。`;
}

/** 未発見の効果の枠。付く部位の影を表示する */
const shade = (a, z = 2) => { const e = emptySlot(a.slots[0], z); e.classList.add('unknown'); return e; };

export function codexSheet(done) {
  let tab = groupOf(Object.keys(app.g.arcana || {}).find((k) => ARCANA[k]) || 'gale');
  sheet('固有効果の図鑑', (redraw) => {
    const g = app.g, all = listed(), has = (k) => !!g.arcana?.[k], [n, total] = codexCount(g), ids = all.filter((k) => groupOf(k) === tab), info = h('div', { class: 'box scroll' });
    const owned = [...g.gear.map((it) => [it, null]), ...g.roster.flatMap((c) => Object.values(c.equip).filter(Boolean).map((it) => [it, c]))];
    const see = (k) => {
      const a = codexOf(k), found = has(k), mine = owned.filter(([it]) => it.effect?.id === k), moves = touches(a);
      paint(info, [h('div', { class: 'row', style: 'gap:14px;margin-bottom:10px' }, found ? slot(a.art, { z: 3, color: a.tint, cls: 'rare uniq' }) : shade(a, 3), h('div', { class: 'grow' }, h('div', { style: `font-size:26px;line-height:1.3;color:${found ? '#ff8f7a' : 'var(--sub)'}`, text: found ? a.name : '未発見の固有効果' }), h('div', { class: 'row wrap', style: 'gap:4px 8px;margin-top:4px' }, a.job && h('span', { class: 'tag', text: `${JOBS[a.job].name}向け` }), a.slots.map((s) => h('span', { class: 'tag', text: SLOTS[s] }))))),
        found ? [h('p', { text: a.text }), a.note && h('p', { class: 'sub', style: 'margin-top:6px', text: a.note }), a.range && h('div', { class: 'row', style: 'gap:22px;margin-top:8px' }, h('span', { class: 'sub', text: '値の範囲' }), a.range.map((t) => h('span', { class: 'gold', text: t }))),
          moves.length > 0 && h('div', { class: 'touch', style: 'margin-top:12px' }, moves.map((id) => h('span', null, skillSlot(id, SKILLS[id]), h('span', { text: SKILLS[id].name })))),
          a.from && h('div', { class: 'row', style: 'gap:10px;margin-top:12px' }, a.from.map((id) => slot(foeFace(id), { color: '#c8503c' })), h('span', { class: 'sub', text: `${a.from.map((id) => ENEMIES[id].name).join('、')}の戦利品` })),
          h('div', { class: 'sec', style: 'margin-top:16px' }, '所持している装備', h('span', { class: 'r', text: `${mine.length}点` })), mine.length ? h('ul', null, mine.map(([it, c]) => h('li', { class: 'row', style: 'gap:12px;padding:4px 0' }, gearSlot(it), h('div', { class: 'grow' }, h('div', { style: `color:${gearColor(it)};line-height:1.3`, text: gearName(it) }), h('div', { class: 'row sub', style: 'gap:10px;font-size:16px' }, gearRank(it), c && `${c.name}が装備中`))))) : h('p', { class: 'sub', text: '所持していません。' })]
          : h('p', { class: 'sub', text: hintOf(g, a) })]);
    };
    const count = (t) => { const l = all.filter((k) => groupOf(k) === t); return `${l.filter(has).length}/${l.length}`; };
    see(ids[0]);
    return [h('div', { class: 'row', style: 'grid-column:1/-1;gap:18px' }, h('span', null, '発見した効果　', h('b', { class: 'gold', style: 'font-weight:400;font-size:26px', text: n }), ` / ${total}種`), h('div', { class: 'grow' }, bar(n, total, 'exp'))),
      h('div', { class: 'codex-tabs', style: 'grid-column:1/-1' }, tabs([...Object.keys(JOBS).filter((j) => all.some((k) => groupOf(k) === j)).map((j) => [j, JOBS[j].name]), ['all', '共通'], ['foe', '強敵']].map(([k, t]) => [k, `${t} ${count(k)}`]), tab, (k) => { tab = k; redraw(); })),
      h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 470px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'scroll grid2', style: 'align-content:start' }, ids.map((k) => { const a = codexOf(k), found = has(k); return plate(h('span', { style: found ? 'color:#ff8f7a' : 'color:var(--sub)', text: found ? a.name : '？？？' }), () => {}, { icon: found ? slot(a.art, { color: a.tint, cls: 'rare uniq' }) : shade(a), k: `a${k}`, se: null, burst: false, kind: 'slim', sub: a.slots.map((s) => SLOTS[s]).join('・'), onsee: () => see(k) }); })), info)];
  }, { back: done, pic: 'm_record', rows: 'auto auto minmax(0,1fr)', hint: '固有効果は、装備にごく稀に付いています。' });
}
