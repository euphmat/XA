// 装備の生成と表示
import { GEAR, AFFIXES, RARITY, UNIQUES, SKILLS, JOBS, PATHS, ELEMENTS, TIER_MAX, skillsOf } from './data.js';

const BASE_STATS = ['atk', 'mat', 'def', 'mdf', 'hp', 'tp'];
export const BASE_LABEL = { atk: '攻撃力', mat: '術攻撃力', def: '防御力', mdf: '術防御力', hp: '最大HP', tp: '最大TP' };

/** 店売りの品。変動のない「並」の装備を返す */
export function plainGear(id, uid) {
  const g = GEAR[id], it = { uid, base: id, rarity: 0, stats: {}, affixes: [] };
  for (const s of BASE_STATS) if (g[s]) it.stats[s] = g[s];
  return it;
}

/** 段階。固有装備は、元の装備より高い段階になる場合がある */
export const tierOf = (it) => it.tier || GEAR[it.base].tier;
export function affixRange(id, tier) {
  const a = AFFIXES[id];
  return a.range.map((v) => Math.round(v + a.step * (tier - 1)));
}

/** 付加性能が取りうる範囲。固有装備は、個別に定めた範囲（段階に応じて加算）になる */
export function rangeOf(it, a) {
  if (!it.unique) return affixRange(a.id, tierOf(it)); const u = UNIQUES[it.unique], f = u.fixed.find(([id]) => id === a.id), more = f && Math.round(AFFIXES[a.id].step * (tierOf(it) - GEAR[u.base].tier));
  return f ? [f[1] + more, f[2] + more] : null;
}
/** 範囲の上限に達しているか。範囲に幅がない付加性能は対象外とする */
export const isTop = (it, a) => { const r = rangeOf(it, a); return !!r && r[1] > r[0] && a.v >= r[1]; };

/** 出現する装備の段階と重み。階層（1〜5）ごと。6 は5階の強敵、7 は5階のボス */
const TIER_RATE = {
  1: [[1, 6], [2, 5], [3, 1]], 2: [[1, 2], [2, 6], [3, 5], [4, .6]], 3: [[2, 3], [3, 6], [4, 4], [5, .4]], 4: [[3, 3], [4, 6], [5, 3.5], [6, .3]],
  5: [[3, 1], [4, 4], [5, 6], [6, 2]], 6: [[4, 2], [5, 5], [6, 5]], 7: [[5, 3], [6, 8]],
};
const rollTier = (rng, level) => rng.weighted(TIER_RATE[Math.min(7, Math.max(1, Math.round(level)))]);
/** 武器の種類から、職業を求める。武器以外は無作為に選ぶ */
const jobFor = (rng, g) => Object.keys(JOBS).find((j) => JOBS[j].weapon === g.kind) || rng.pick(Object.keys(JOBS));
/** 装飾と頭の属性は無作為。武器は、その職業のスキルに含まれる属性に限る */
const ELEM_OF = { sword: ['cut', 'fire'], mace: ['bash'], staff: ['fire', 'ice', 'volt'], knife: ['bash', 'cut'] };

/** 付加性能を1つ生成する */
function rollAffix(rng, id, g, tier) {
  const [lo, hi] = affixRange(id, tier), a = { id, v: rng.int(lo, hi) };
  if (id === 'skill') a.skill = rng.pick(skillsOf(jobFor(rng, g)).filter((k) => SKILLS[k].tier <= (tier > 4 ? 3 : tier > 2 ? 2 : 1))); // 当面習得できない階級は、対象外とする
  if (id === 'path') { a.job = jobFor(rng, g); a.path = rng.int(0, PATHS[a.job].length - 1); }
  if (id === 'elem') a.el = rng.pick(ELEM_OF[g.kind] || Object.keys(ELEMENTS));
  return a;
}
/** 装備に付く可能性のある付加性能。[[id, 重み], ...] */
export const affixPool = (g, tier) => Object.keys(AFFIXES).filter((k) => { const a = AFFIXES[k]; return a.slots.includes(g.slot) && tier >= (a.from || 1) && (g.slot !== 'weapon' || !a.kinds || a.kinds.includes(g.kind)); }).map((k) => [k, AFFIXES[k].w || 1]);

/** 指定した段階での、装備の基本性能。武器と防具は、同じ種類の上位の品に合わせる */
function statsAt(id, tier) {
  const g = GEAR[id], up = g.slot === 'acc' ? null : Object.keys(GEAR).find((k) => GEAR[k].slot === g.slot && GEAR[k].kind === g.kind && GEAR[k].tier === tier), it = plainGear(up || id), k = up ? 1 : 1 + .38 * (tier - g.tier);
  for (const s in it.stats) it.stats[s] *= k; return it.stats;
}
/** 固有装備を生成する。level が深いほど、高い段階になる */
export function makeUnique(rng, uid, key, level = UNIQUES[key].floor) {
  const u = UNIQUES[key], low = GEAR[u.base].tier, tier = Math.min(TIER_MAX, Math.max(low, rollTier(rng, level))), stats = statsAt(u.base, tier);
  for (const s in stats) stats[s] = Math.round(stats[s] * rng.range(1.12, 1.3));
  return { uid, base: u.base, rarity: 4, stats, affixes: u.fixed.map(([id, lo, hi, el]) => { const more = Math.round(AFFIXES[id].step * (tier - low)), a = { id, v: rng.int(lo, hi) + more }; if (el) a.el = el; return a; }), unique: key, tier };
}
/** 固有装備を選ぶ。from（敵の id）だけが落とす品がある場合は、6割の確率でその中から選ぶ */
export function pickUnique(rng, level, from) {
  const all = Object.keys(UNIQUES), own = all.filter((k) => UNIQUES[k].from?.includes(from)), any = all.filter((k) => !UNIQUES[k].from && UNIQUES[k].floor <= Math.max(1, level));
  return rng.pick(own.length && rng.chance(.6) ? own : any);
}

/** 無作為の装備を生成する。opts: level（階層。強敵は+1、5階のボスは7）, minRarity, luck（%）, unique（固有装備の確率）, from（入手元の敵の id） */
export function rollGear(rng, uid, opts = {}) {
  const { level = 1, minRarity = 0, luck = 0, unique = 0, from } = opts, f = 1 + luck / 100;
  if (unique && rng.chance(Math.min(.95, unique * f))) return makeUnique(rng, uid, pickUnique(rng, level, from), level);
  const tier = rollTier(rng, level), base = rng.pick(Object.keys(GEAR).filter((k) => GEAR[k].tier === tier)), g = GEAR[base];
  const rarity = Math.max(rng.weighted([[0, 46], [1, 32 * f], [2, 15 * f], [3, 5.4 * f], [4, 1.6 * f]]), minRarity), it = plainGear(base, uid);
  it.rarity = rarity;
  for (const s in it.stats) it.stats[s] = Math.max(1, Math.round(it.stats[s] * RARITY[rarity].scale * rng.range(.9, 1.16)));
  const pool = affixPool(g, tier);
  for (let i = 0; i < RARITY[rarity].affixes && pool.length; i++) { const id = rng.weighted(pool); pool.splice(pool.findIndex(([k]) => k === id), 1); it.affixes.push(rollAffix(rng, id, g, tier)); }
  return it;
}

const ELEM_PREFIX = { cut: '斬鉄の', bash: '破岩の', fire: '焔の', ice: '氷雪の', volt: '雷光の' };
export function gearName(it) {
  if (it.unique) return `${UNIQUES[it.unique].name}（${GEAR[it.base].name}）`;
  const a = it.affixes[0], p = !a ? '' : a.id === 'elem' ? ELEM_PREFIX[a.el] : AFFIXES[a.id].prefix;
  return p + GEAR[it.base].name;
}
export const gearColor = (it) => (it.unique ? '#ff8f7a' : RARITY[it.rarity].color);
export const rarityName = (it) => (it.unique ? '固有' : RARITY[it.rarity].name);
/** 付加性能の説明。it を渡すと、取りうる範囲を添える */
export function affixText(a, it) {
  if (a.id === 'skill') return `${SKILLS[a.skill].name} Lv+${a.v}（${JOBS[SKILLS[a.skill].job].name}）`;
  if (a.id === 'path') return `${PATHS[a.job][a.path].name}のスキル Lv+${a.v}（${JOBS[a.job].name}）`;
  const d = AFFIXES[a.id], u = d.unit || '', r = it ? rangeOf(it, a) : null;
  return `${a.id === 'elem' ? `${ELEMENTS[a.el]}属性の` : ''}${d.label} ${d.minus ? '−' : '+'}${a.v}${u}${r && a.v <= r[1] ? `　[${r[0]}〜${r[1]}]` : ''}`;
}
const WORTH = [0, 1, 2.7, 6.5, 14, 28, 54]; // 段階ごとの価格の比率。元の装備より高い段階の固有装備に使用する
export const gearPrice = (it) => Math.round(GEAR[it.base].price * WORTH[tierOf(it)] / WORTH[GEAR[it.base].tier] * (1 + it.rarity * .55 + (it.unique ? 1.5 : 0)));
export const sellPrice = (it) => Math.max(5, Math.round(gearPrice(it) * .22));
export const canEquip = (job, it) => {
  const g = GEAR[it.base], j = JOBS[job];
  return g.slot === 'weapon' ? g.kind === j.weapon : g.kind === 'any' || j.armor.includes(g.kind);
};
