// 装備の効果の表示。ステータス、追加効果、ユニーク効果、現在の装備との差を、色、アイコン、帯で示す。装備を表示する全ての画面で使用する
import { app } from './app.js';
import { h, sec } from './ui.js';
import { icon, slot, gearSlot, skillSlot } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, SLOTS, GEAR, AFFIXES, RARITY } from './data.js';
import { ARCANA, effectOf, touches, arcanaRange } from './arcana.js';
import { GROUPS } from './affixes.js';
import { STAR_MAX } from './gear.js';
import { STAT, affixArt } from './gear-art.js';
import { derive } from './chars.js';
import { gearName, gearColor, rarityName, affixParts, rangeOf, qualityOf, isTop, starOf, canEquip, BASE_LABEL } from './items.js';
import { party } from './state.js';

/* ---- 色とアイコン ---- */
const affixTint = (a) => GROUPS[AFFIXES[a.id].g].color;
/** 文字と同じ高さに並べる、小さいアイコン */
const mini = (id) => icon(id, id.startsWith('s_') ? 2 : 1);

/* ---- 帯 ---- */
const pct = (v, max) => Math.max(0, Math.min(100, v / max * 100));
/** 値の帯。was を渡すと、増加分を緑、減少分を赤で示す */
const span = (v, max, was = v) => { const lo = Math.min(v, was), hi = Math.max(v, was); return h('span', { class: 'gv-bar', 'aria-hidden': 'true' }, hi > lo && h('i', { class: v > was ? 'gain' : 'loss', style: `width:${pct(hi, max)}%` }), h('i', { style: `width:${pct(lo, max)}%` })); };
/** 取りうる範囲の中での位置を示す帯 */
const spot = (v, [a, b]) => h('span', { class: 'gv-bar spot', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(4, pct(v - a, b - a))}%` }));
const diff = (d, unit = '') => (d ? h('span', { class: `gv-diff ${d > 0 ? 'good' : 'bad'}`, text: `${d > 0 ? '▲' : '▼'}${Math.abs(d)}${unit}` }) : null);

/** 部位とステータスごとの、最も高い品の値。基本性能の帯の基準とする */
const PEAK = {}; for (const g of Object.values(GEAR)) for (const k in BASE_LABEL) if (g[k]) { const s = PEAK[g.slot] ||= {}; s[k] = Math.max(s[k] || 0, g[k] * RARITY[RARITY.length - 1].scale * 1.16); }

/* ---- 等級と、一覧に添える内容 ---- */
/** 等級。黄色い星の数で表す。short は、一覧に使用する短い表記 */
export const stars = (it, short = false) => { const n = starOf(it); return h('span', { class: 'stars', role: 'img', 'aria-label': `ランク${n}`, title: `ランク${n}（最大${STAR_MAX}）` }, short ? `★${n}` : [h('i', { text: '★'.repeat(n) }), h('s', { text: '★'.repeat(STAR_MAX - n) })]); };
/** 一覧に添える、等級、レア度、追加効果のアイコン。marks を false にすると、アイコンを省く */
export const gearRank = (it, marks = true) => h('span', { class: 'gv-rank' }, stars(it, true), h('span', { class: 'rar', style: `--c:${RARITY[it.rarity].color}`, text: rarityName(it) }), marks && it.affixes.length > 0 && h('span', { class: 'gv-marks', 'aria-hidden': 'true' }, it.affixes.map((a) => mini(affixArt(a)))));
/** 主なステータス。合計の大きいものを代表とする */
const chief = (it) => Object.entries(it.stats).sort(([, a], [, b]) => b - a)[0];
/** 一覧の右側に添える、主なステータスと、現在の装備との差。was は現在の装備 */
export function gearGain(it, was) { const [k, v] = chief(it) || []; if (!k) return null; return h('span', { class: 'gv-gain', style: `--c:${STAT[k][1]}`, title: BASE_LABEL[k] }, mini(STAT[k][0]), h('b', { text: v }), was !== undefined && (diff(v - (was?.stats[k] || 0)) || h('span', { class: 'gv-diff sub', text: '±0' }))); }

/** 装備の名称。折り返す場合は、追加効果、品名、ユニーク効果の境界で区切る */
export const gearTitle = (it) => { const s = gearName(it), n = GEAR[it.base].name, i = s.indexOf(n), l = [s.slice(0, i), n, s.slice(i + n.length)].filter(Boolean); return h('span', { class: 'gv-title', style: `color:${gearColor(it)}` }, l.flatMap((t, k) => (k ? [h('wbr'), t] : [t]))); };
/** 名称の下に表示する1行。左に等級などを、右に主なステータスを並べる。label は先頭に添える部位、was は比較する現在の装備 */
export const gearLine = (it, { label, marks = true, was } = {}) => h('span', { class: 'gv-line' }, label && h('span', { text: label }), gearRank(it, marks), gearGain(it, was));
/** 店の一覧に添える、等級と基本性能。list の中で最も上昇する仲間の差を加える */
export function gearBrief(it, list = []) {
  const [k, v] = chief(it) || [], best = k && Math.max(0, ...list.map((c) => v - (c.equip[GEAR[it.base].slot]?.stats[k] || 0)));
  return h('span', { class: 'gv-rank' }, stars(it, true), Object.keys(BASE_LABEL).filter((n) => it.stats[n]).map((n) => h('span', { class: 'gv-gain', style: `--c:${STAT[n][1]}`, title: BASE_LABEL[n] }, mini(STAT[n][0]), h('b', { text: it.stats[n] }), n === k && diff(best))));
}

/** 装備できる職業の表記 */
const wearers = (g) => { const l = Object.keys(JOBS).filter((j) => (g.slot === 'weapon' ? JOBS[j].weapon === g.kind : g.kind === 'any' || JOBS[j].armor.includes(g.kind))); return l.length === Object.keys(JOBS).length ? '全職業' : `${l.map((j) => JOBS[j].name).join('・')}${g.slot === 'weapon' ? '専用' : '用'}`; };

/* ---- 追加効果とユニーク効果 ---- */
/** 同じ内容の追加効果かを判定するための値 */
const sort = (a) => [a.id, a.el, a.ail, a.race, a.skill, a.job, a.path].join();
/** 特性を含む、全ての追加効果 */
const allOf = (it) => [GEAR[it.base].mark, ...it.affixes].filter(Boolean);
/** 追加効果1件。d は、現在の装備に付いている同じ追加効果との差 */
function affixRow(a, { it, tag, d = 0, full = true } = {}) {
  const { name, value, note } = affixParts(a), r = full && it ? rangeOf(it, a) : null, wide = r && r[1] > r[0], top = it && !a.up && isTop(it, a), unit = AFFIXES[a.id].unit || '';
  return h('div', { class: `affix ${a.up ? 'up' : top ? 'top' : ''}`, style: `--c:${affixTint(a)}` }, mini(affixArt(a)), h('span', { class: 'n' }, name, (note || tag) && h('small', { text: note || tag }), !full && (a.up || top) && h('small', { class: 'max', text: a.up ? '覚醒' : '最高値' })), h('b', { class: 'v' }, diff(d, unit), value),
    wide && h('div', { class: 'gv-range' }, spot(a.v, r), h('small', { text: a.up ? '覚醒' : top ? '最高値' : `${r[0]}〜${r[1]}${unit}` })));
}
/** 追加効果と特性の一覧。full を false にすると、範囲を省く */
export function affixRows(it, full = true, was) {
  const { mark } = GEAR[it.base], sum = (x, k) => allOf(x).reduce((n, a) => n + (sort(a) === k ? a.v : 0), 0), told = new Set();
  const gap = (a) => { const k = sort(a); if (!was || told.has(k)) return 0; told.add(k); const w = sum(was, k); return w && +(sum(it, k) - w).toFixed(1); }; // 同じ内容が重なる場合は、合計の差を最初の行だけに示す
  return allOf(it).map((a) => affixRow(a, { it: a === mark ? null : it, tag: a === mark ? '特性' : '', full, d: gap(a) }));
}

/** ユニーク効果の絵。小さい絵で表すものは、ほかの絵と同じ大きさまで拡大する */
export const arcanaSlot = (u, z = 2, cls = '') => slot(u.art, { z: u.art.startsWith('s_') ? z * 2 : z, color: u.tint, cls });

/** ユニーク効果によって変化するスキルの一覧。lost は、未習得のスキルかを判定する */
export const touchList = (ids, lost = () => false) => { const many = ids.length > 6; return ids.length > 0 && h('div', { class: many ? 'touch many' : 'touch' }, ids.map((k) => { const s = SKILLS[k], no = lost(k); return h('span', { class: no ? 'lost' : '', title: s.name }, skillSlot(k, s, many ? { z: 1 } : {}), !many && h('span', null, s.name, no && h('small', { text: '未習得' }))); })); };
/** ユニーク効果の値と、その等級で取りうる範囲の中での位置。値が決まっている効果は null */
export function arcanaSpot(it) { const v = it.effect.v, r = v && arcanaRange(it.effect.id, starOf(it)); return r && r[1] > r[0] ? h('div', { class: 'gv-range', style: `--c:${ARCANA[it.effect.id].tint}` }, spot(v, r), h('small', { text: v >= r[1] ? `${v}　最高値` : `${v}（${r[0]}〜${r[1]}）` })) : null; }
/** 図鑑に掲載する、等級ごとの値の範囲 */
export function arcanaScale(key) {
  const l = [1, 3, 5].map((n) => [n, arcanaRange(key, n)]); if (!l[0][1]) return null; const top = l[2][1][1];
  return h('div', { class: 'gv-stats base gv-scale', style: `--c:${ARCANA[key].tint}` }, l.map(([n, [a, b]]) => h('div', { class: 'gv-stat' }, h('span', { class: 'stars', text: `★${n}` }), h('span', { class: 'gv-bar', 'aria-hidden': 'true' }, h('i', { style: `left:${pct(a, top)}%;width:${Math.max(3, pct(b - a, top))}%` })), h('b', { text: `${a}〜${b}` }))));
}

/** ユニーク効果の説明。変化するスキルを並べ、c を渡すと、未習得のスキルを区別する */
export function effectBox(it, c) {
  const u = effectOf(it), ids = touches(u), only = u.job && JOBS[u.job].name;
  return h('div', { class: 'uniq-box', style: `--c:${u.tint}` }, h('div', { class: 'gv-uniq' }, arcanaSlot(u), h('div', { class: 'grow' }, h('div', { class: 'row sp' }, h('small', { text: 'ユニーク効果' }), only && h('span', { class: `tag ${c && c.job !== u.job ? 'ail' : ''}`, text: `${only}向け` })), h('b', { text: u.name }))), h('p', { rich: u.text }),
    arcanaSpot(it),
    touchList(ids, (k) => c && SKILLS[k].job === c.job && !c.skills[k] && !u.grant?.[k]));
}

/* ---- ステータスの比較 ---- */
const POWER = [['atk', '攻撃力'], ['mat', '魔法攻撃力'], ['def', '防御力'], ['mdf', '魔法防御力'], ['hp', '最大HP'], ['tp', '最大TP'], ['agi', 'スピード'], ['crit', 'クリティカル']];
const power = (c) => { const d = derive(c); return { ...d, crit: Math.round(d.crit) }; };
/** slot の欄を it に替えた仲間 */
const wearing = (c, key, it) => ({ ...c, equip: { ...c.equip, [key]: it } });
/** 帯の基準。仲間の中で最も高い値を、約9割の長さとする */
export const powerScale = (list) => { const l = list.map(power); return Object.fromEntries(POWER.map(([k]) => [k, Math.max(1, ...l.map((d) => d[k])) * 1.12])); };
/** ステータスの表。it を渡すと（外す場合は null）、key の欄を替えた場合の変化を、数値と帯で示す */
export function powerTable(c, max, key, it) {
  const now = power(c), then = it === undefined ? now : power(wearing(c, key, it));
  return h('div', { class: 'gv-stats' }, POWER.map(([k, n]) => { const u = k === 'crit' ? '%' : ''; return h('div', { class: `gv-stat ${then[k] === now[k] ? '' : 'move'}`, style: `--c:${STAT[k][1]}` }, mini(STAT[k][0]), h('span', { text: n }), span(then[k], Math.max(max[k], then[k]), now[k]), h('b', { text: `${then[k]}${u}` }), h('span', { class: 'd' }, diff(then[k] - now[k], u))); }));
}
/** 装備を替えた場合に変化するステータスの一覧。[キー, 名称, 差, 変化後の値] */
const change = (it, c) => { const a = power(c), b = power(wearing(c, GEAR[it.base].slot, it)); return POWER.filter(([k]) => a[k] !== b[k]).map(([k, n]) => [k, n, b[k] - a[k], k === 'crit' ? `${b[k]}%` : b[k]]); };
/** 購入の画面で使用する、仲間ごとの変化の一覧 */
export const changeList = (it, list) => list.length ? h('div', { class: 'swaps' }, sec('装備した場合の変化'), list.map((c) => { const l = change(it, c); return h('div', { class: 'swap' }, h('div', { class: 'who' }, charFace(c, 2), h('span', { text: c.name })), h('p', null, l.length ? l.map(([k, n, d, v]) => h('span', { style: `--c:${STAT[k][1]}` }, mini(STAT[k][0]), n, h('b', { text: v }), diff(d, k === 'crit' ? '%' : ''))) : h('span', { class: 'sub', text: c.equip[GEAR[it.base].slot]?.uid === it.uid ? '装備中' : '変化なし' }))); })) : h('p', { class: 'sub', style: 'margin-top:12px', text: '装備できるメンバーがいません。' });

/* ---- 装備の詳細 ---- */
/** 装備の詳細。c を渡すと、c が現在装備している品との差と、外れる効果を示す。key は装備する欄。stack を true にすると、幅の狭い欄のために、名称を絵の上の行へ移す */
export function gearCard(it, c, key = GEAR[it.base].slot, stack = false) {
  const g = GEAR[it.base], fx = effectOf(it), q = qualityOf(it), on = c && canEquip(c.job, it) ? c.equip[key] : undefined, was = on && on.uid !== it.uid ? on : null, versus = on === undefined || on?.uid === it.uid ? null : { stats: was?.stats || {} };
  const keys = Object.keys(BASE_LABEL).filter((k) => it.stats[k] || versus?.stats[k]), top = PEAK[g.slot], rows = affixRows(it, true, was), name = h('div', { class: `gv-name ${Math.max(g.name.length, (fx?.name.length || 0) + 2) > 10 ? 'long' : ''}` }, gearTitle(it)); // 長い名称は、途中で折り返されないように小さくする
  return h('div', { class: 'gv', style: `--c:${gearColor(it)}` },
    stack && name, h('div', { class: 'gv-head' }, gearSlot(it, 3), h('div', { class: 'grow' }, !stack && name, stars(it), h('div', { class: 'row wrap', style: 'gap:4px 8px;margin-top:4px' }, h('span', { class: 'tag rar', style: `--c:${RARITY[it.rarity].color}`, text: rarityName(it) }), h('span', { class: 'tag', text: SLOTS[g.slot] }), h('span', { class: 'tag', text: wearers(g) })))),
    q !== null && h('div', { class: `gv-qual ${q >= 80 ? 'fine' : ''}`, title: '追加効果とユニーク効果の値の、範囲の中での位置' }, h('span', { text: '品質' }), span(q, 100), h('b', { text: `${q}%` })),
    h('div', { class: 'gv-stats base' }, keys.map((k) => { const v = it.stats[k] || 0, w = versus ? versus.stats[k] || 0 : v; return h('div', { class: 'gv-stat', style: `--c:${STAT[k][1]}` }, mini(STAT[k][0]), h('span', { text: BASE_LABEL[k] }), span(v, Math.max(top[k] || 1, v, w), w), h('b', { text: v }), versus && h('span', { class: 'd' }, diff(v - w))); })),
    fx && effectBox(it, c), rows.length > 0 && h('div', { class: 'gv-affixes' }, rows), was && lost(it, was));
}
/** 付け替えると外れる、現在の装備の追加効果とユニーク効果 */
function lost(it, was) {
  const kept = allOf(it).map(sort), l = allOf(was).filter((a) => !kept.includes(sort(a))), u = effectOf(was), gone = u && effectOf(it)?.name !== u.name;
  return (l.length > 0 || gone) && h('div', { class: 'gv-lost' }, h('small', { text: '付け替えると外れる効果' }), gone && h('div', { class: 'affix uniq', style: `--c:${u.tint}` }, mini(u.art), h('span', { class: 'n', text: `ユニーク効果「${u.name}」` })), l.map((a) => affixRow(a, { full: false })));
}

/* ---- 獲得した装備 ---- */
/** 獲得時に、光の演出と効果音の対象とする品か */
export const isFine = (it) => !!it.effect || it.rarity >= 2;
/** 装備すると主なステータスが上昇するメンバー */
function gainers(it) {
  const key = GEAR[it.base].slot, [k, v] = chief(it) || [], l = k ? party(app.g).filter((c) => canEquip(c.job, it)).map((c) => [c, v - (c.equip[key]?.stats[k] || 0)]).filter(([, d]) => d > 0) : [];
  return l.length > 0 && h('div', { class: 'gv-up' }, mini(STAT[k][0]), l.map(([c, d]) => h('span', null, c.name, diff(d))));
}
/** 獲得した装備の詳細。レア度「レア」以上の品と、ユニーク効果の付いた品には、光の柱を添える。i は登場の順番、stack は gearCard と同じ */
export function lootCard(it, i = 0, stack = false) {
  const fresh = it.effect && app.g.arcana?.[it.effect.id] === it.uid;
  return h('div', { class: `box loot ${it.effect || it.rarity >= 3 ? 'glow' : ''}`, style: `--c:${gearColor(it)};--d:${i * 160}ms` }, h('div', { class: 'beam', 'aria-hidden': 'true' }), fresh && h('p', { class: 'fresh' }, h('b', { text: '新発見' }), 'ユニーク効果を図鑑に登録しました。'), gearCard(it, null, undefined, stack), gainers(it));
}
