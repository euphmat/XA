// 装備の生成と表示
import { GEAR, AFFIXES, RARITY, UNIQUES, SKILLS, JOBS, skillsOf } from './data.js';

const BASE_STATS = ['atk', 'mat', 'def', 'mdf', 'hp', 'tp'];
export const BASE_LABEL = { atk: '攻撃力', mat: '術攻撃力', def: '防御力', mdf: '術防御力', hp: '最大HP', tp: '最大TP' };

/** 店売りの品。変動のない「並」の装備を返す */
export function plainGear(id, uid) {
  const g = GEAR[id], it = { uid, base: id, rarity: 0, stats: {}, affixes: [] };
  for (const s of BASE_STATS) if (g[s]) it.stats[s] = g[s];
  return it;
}

export function affixRange(id, tier) {
  const a = AFFIXES[id];
  return [a.range[0] + a.step * (tier - 1), a.range[1] + a.step * (tier - 1)];
}

/** 無作為の装備を生成する。opts: level(1-3), minRarity, luck(%), unique(確率) */
export function rollGear(rng, uid, opts = {}) {
  const { level = 1, minRarity = 0, luck = 0, unique = 0 } = opts;
  if (unique && rng.chance(unique)) {
    const key = rng.pick(Object.keys(UNIQUES)), u = UNIQUES[key];
    const it = plainGear(u.base, uid);
    for (const s in it.stats) it.stats[s] = Math.round(it.stats[s] * rng.range(1.12, 1.3));
    return { ...it, rarity: 4, unique: key, affixes: u.fixed.map(([id, v]) => ({ id, v })) };
  }
  const tier = rng.weighted([[1, 6], [2, 3 + level * 2], [3, level]]);
  const base = rng.pick(Object.keys(GEAR).filter((k) => GEAR[k].tier === tier)), g = GEAR[base];
  const f = 1 + luck / 100;
  let rarity = rng.weighted([[0, 46], [1, 32 * f], [2, 15 * f], [3, 5.4 * f], [4, 1.6 * f]]);
  rarity = Math.max(rarity, minRarity);
  const it = plainGear(base, uid);
  it.rarity = rarity;
  for (const s in it.stats) it.stats[s] = Math.max(1, Math.round(it.stats[s] * RARITY[rarity].scale * rng.range(.9, 1.16)));
  const pool = Object.keys(AFFIXES).filter((k) => AFFIXES[k].slots.includes(g.slot));
  for (let i = 0; i < RARITY[rarity].affixes && pool.length; i++) {
    const id = pool.splice(rng.int(0, pool.length - 1), 1)[0], [lo, hi] = affixRange(id, tier), a = { id, v: rng.int(lo, hi) };
    if (id === 'skill') {
      const job = Object.keys(JOBS).find((j) => JOBS[j].weapon === g.kind) || rng.pick(Object.keys(JOBS));
      a.skill = rng.pick(skillsOf(job).filter((k) => SKILLS[k].tier <= (tier > 2 ? 2 : 1))); // 当面習得できない上級以上は対象外とする
    }
    it.affixes.push(a);
  }
  return it;
}

export function gearName(it) {
  if (it.unique) return `${UNIQUES[it.unique].name}（${GEAR[it.base].name}）`;
  const p = it.affixes[0] ? AFFIXES[it.affixes[0].id].prefix : '';
  return p + GEAR[it.base].name;
}
export const gearColor = (it) => (it.unique ? '#ff8f7a' : RARITY[it.rarity].color);
export const rarityName = (it) => (it.unique ? '固有' : RARITY[it.rarity].name);
export function affixText(a, tier) {
  if (a.id === 'skill') return `${SKILLS[a.skill].name} Lv+${a.v}（${JOBS[SKILLS[a.skill].job].name}）`;
  const d = AFFIXES[a.id], u = d.unit || '', r = tier ? affixRange(a.id, tier) : null;
  return `${d.label} +${a.v}${u}${r && a.v <= r[1] ? `　[${r[0]}〜${r[1]}]` : ''}`;
}
export const gearPrice = (it) => Math.round(GEAR[it.base].price * (1 + it.rarity * .55 + (it.unique ? 1.5 : 0)));
export const sellPrice = (it) => Math.max(5, Math.round(gearPrice(it) * .22));
export const canEquip = (job, it) => {
  const g = GEAR[it.base], j = JOBS[job];
  return g.slot === 'weapon' ? g.kind === j.weapon : g.kind === 'any' || j.armor.includes(g.kind);
};
