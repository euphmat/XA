// 装備の生成と表示。素体は gear.js、付加性能は affixes.js、固有効果は arcana.js に定義する
import { GEAR, AFFIXES, RARITY, SKILLS, JOBS, PATHS, ELEMENT, ELEMENTS, INFUSE, AILS, AIL, ENEMY_ACTS, skillsOf } from './data.js';
import { LOOKS, STAR_CAP, STAR_MAX, starAt } from './gear.js';
import { RACES, affixRange } from './affixes.js';
import { ARCANA, arcanaRange, effectOf, fits } from './arcana.js';

const BASE_STATS = ['atk', 'mat', 'def', 'mdf', 'hp', 'tp', 'agi'];
export const BASE_LABEL = { atk: '攻撃力', mat: '魔法攻撃力', def: '防御力', mdf: '魔法防御力', hp: '最大HP', tp: '最大TP', agi: 'スピード' };
/** 固有効果の付いた装備の色 */
const ARCANE_COLOR = '#ff8f7a';

/** 装備できる職業が実装されている品か */
export const inUse = (g) => g.slot !== 'weapon' || Object.values(JOBS).some((j) => j.weapon === g.kind);
const wears = (job, g) => { const j = JOBS[job]; return g.slot === 'weapon' ? g.kind === j.weapon : g.kind === 'any' || j.armor.includes(g.kind); };
export const canEquip = (job, it) => wears(job, GEAR[it.base]);

/** 店売りの品。変動のない「並」の装備を返す */
export function plainGear(id, uid) {
  const g = GEAR[id], it = { uid, base: id, rarity: 0, stats: {}, affixes: [] };
  for (const s of BASE_STATS) if (g[s]) it.stats[s] = g[s];
  return it;
}
/** 強さの順番（素材の順）と、等級（★の数）。以前の版から引き継いだ装備は、素体と異なる値を rank に持つ場合がある */
export const rankOf = (it) => it.rank || GEAR[it.base].rank;
export const starOf = (it) => Math.min(STAR_MAX, starAt(rankOf(it)));

/** 付加性能が取りうる範囲。以前の版の値が範囲から外れている場合は null */
export function rangeOf(it, a) { const r = affixRange(a.id, starOf(it)); return a.up || (a.v >= r[0] && a.v <= r[1]) ? r : null; }
/** 範囲の上限に達しているか。範囲に幅がない付加性能は対象外とする */
export const isTop = (it, a) => { const r = rangeOf(it, a); return !!r && r[1] > r[0] && a.v >= r[1]; };
/** 付加性能と固有効果の値が、範囲のどの位置にあるか（0〜100%）。対象となる値がない場合は null */
export function qualityOf(it) {
  const l = it.affixes.map((a) => [a.v, rangeOf(it, a)]), e = it.effect; if (e?.v) l.push([e.v, arcanaRange(e.id, starOf(it))]);
  const k = l.filter(([, r]) => r && r[1] > r[0]).map(([v, r]) => Math.min(1, Math.max(0, (v - r[0]) / (r[1] - r[0])))); return k.length ? Math.round(k.reduce((a, b) => a + b, 0) / k.length * 100) : null;
}

/* ---- 生成 ---- */
/** 階に応じた素材の順番。素材ごとの中心の階（LOOKS の at）に近いほど出やすい。level は 1〜 の階の番号で、強敵の場合は大きくなる */
export const rankOdds = (level) => LOOKS.slice(0, STAR_CAP * 2).map(({ at }, i) => [i + 1, Math.exp(-(((level - at) / 2.7) ** 2))]);
const rollRank = (rng, level) => rng.weighted(rankOdds(Math.min(level, LOOKS[STAR_CAP * 2 - 1].at)));
/** 部位ごとの出やすさ */
const SLOT_RATE = { weapon: 30, body: 15, head: 14, hand: 13, foot: 13, acc: 15 };

/** 素体を選ぶ。jobs（編成中の職業）を渡すと、8割の確率で、その職業が装備できる品に限る */
function rollBase(rng, rank, jobs, ok = () => true) {
  const all = Object.keys(GEAR).filter((k) => GEAR[k].rank === rank && inUse(GEAR[k]) && ok(GEAR[k])), own = jobs?.length ? all.filter((k) => jobs.some((j) => wears(j, GEAR[k]))) : [], l = own.length && rng.chance(.8) ? own : all; if (!l.length) return null;
  const slot = rng.weighted(Object.entries(SLOT_RATE).filter(([s]) => l.some((k) => GEAR[k].slot === s))); return rng.weighted(l.filter((k) => GEAR[k].slot === slot).map((k) => [k, GEAR[k].odd ? .6 : 1]));
}
/** 装備に付くスキルの職業。武器はその職業、ほかは装備できる職業から選び、編成中の職業を優先する */
function jobFor(rng, g, jobs) {
  const all = Object.keys(JOBS).filter((j) => wears(j, g)), own = all.filter((j) => jobs?.includes(j)); return rng.pick(own.length && rng.chance(.8) ? own : all);
}
/** 等級ごとに、対象となるスキルの階級（tier）の上限 */
const depth = (star) => (star >= STAR_CAP ? 9 : star);
const attacks = (j, star) => skillsOf(j).filter((k) => ['phys', 'magic'].includes(SKILLS[k].type) && SKILLS[k].tier <= depth(star));
/** 敵の攻撃に含まれる属性。耐性の付加性能は、この中から選ぶ */
const HARM = () => [...new Set(Object.values(ENEMY_ACTS).map((a) => a.elem).filter(Boolean))];
/** 職業ごとの、攻撃に使用する属性 */
const elemsOf = (j) => [...new Set([JOBS[j].elem, ...skillsOf(j).map((k) => SKILLS[k].elem)].filter(Boolean))];

/** 付加性能や固有効果の対象を決める。of の意味は affixes.js を参照 */
function rollOf(rng, of, g, star, jobs) {
  const job = () => jobFor(rng, g, jobs);
  switch (of) {
    case 'own': return { el: rng.pick(elemsOf(job())) };
    case 'magic': return { el: rng.pick(INFUSE) };
    case 'el': return { el: rng.pick(HARM()) };
    case 'ail': return { ail: rng.weighted(Object.keys(AILS).filter((k) => !AILS[k].fate).map((k) => [k, ['freeze', 'stun'].includes(k) ? .5 : 1])) };
    case 'race': return { race: rng.pick(Object.keys(RACES)) };
    case 'path': { const j = job(); return { job: j, path: rng.int(0, PATHS[j].length - 1) }; }
    default: return null;
  }
}
/** 付加性能を1つ生成する。ごく稀に「覚醒」し、値が範囲の上限を超える */
function rollAffix(rng, id, g, star, jobs, f = 1) {
  const [lo, hi] = affixRange(id, star), a = { id, v: rng.int(lo, hi), ...rollOf(rng, AFFIXES[id].of, g, star, jobs) };
  if (id === 'skill') a.skill = rng.pick(skillsOf(jobFor(rng, g, jobs)).filter((k) => SKILLS[k].tier <= depth(star)));
  if (id === 'onhit' && ['freeze', 'stun'].includes(a.ail)) a.v = Math.ceil(a.v * .6);
  if (rng.chance(.025 * f)) { a.up = true; a.v = Math.max(hi + 1, Math.round(hi * 1.35)); } return a;
}
/** 装備に付く可能性のある付加性能。[[id, 重み], ...] */
export const affixPool = (g, star) => Object.keys(AFFIXES).filter((k) => { const a = AFFIXES[k]; return a.w !== 0 && a.slots.includes(g.slot) && star >= (a.from || 1) && (g.slot !== 'weapon' || !a.kinds || a.kinds.includes(g.kind)); }).map((k) => [k, AFFIXES[k].w || 1]);

/** 素体に付く固有効果を選ぶ。from（敵の id）に由来する効果がある場合は、6割の確率でその中から選ぶ。jobs（編成中の職業）に含まれない職業の効果は、出にくくなる */
export function pickEffect(rng, level, from, ok = () => true, jobs = null) {
  const all = Object.keys(ARCANA).filter((k) => !ARCANA[k].job || JOBS[ARCANA[k].job]).filter(ok), own = all.filter((k) => ARCANA[k].from?.includes(from)), any = all.filter((k) => !ARCANA[k].from && ARCANA[k].floor <= Math.max(1, level));
  const l = own.length && (!any.length || rng.chance(.6)) ? own : any; return l.length ? rng.weighted(l.map((k) => [k, (ARCANA[k].w || 1) * (jobs?.length && ARCANA[k].job && !jobs.includes(ARCANA[k].job) ? .2 : 1)])) : null;
}
/** 固有効果の内容（値と対象）を決める */
export function makeEffect(rng, key, g, star, jobs) {
  const { of } = ARCANA[key], r = arcanaRange(key, star), e = { id: key, ...(r ? { v: rng.int(...r) } : {}) }; if (!of) return e;
  if (of !== 'skill') return Object.assign(e, rollOf(rng, of, g, star, jobs));
  const l = Object.keys(JOBS).filter((j) => wears(j, g) && attacks(j, star).length), own = l.filter((j) => jobs?.includes(j)); e.skill = rng.pick(attacks(rng.pick(own.length ? own : l), star)); return e;
}
/** 内容を指定して装備を生成する。effect は固有効果の id */
export function makeGear(rng, uid, base, { rarity = 0, effect, jobs, luck = 0 } = {}) {
  const g = GEAR[base], star = g.star, it = plainGear(base, uid), f = 1 + luck / 100; it.rarity = rarity;
  for (const s in it.stats) it.stats[s] = Math.max(1, Math.round(it.stats[s] * RARITY[rarity].scale * rng.range(.9, 1.16)));
  const pool = affixPool(g, star);
  for (let i = 0; i < RARITY[rarity].affixes && pool.length; i++) { const id = rng.weighted(pool); pool.splice(pool.findIndex(([k]) => k === id), 1); it.affixes.push(rollAffix(rng, id, g, star, jobs, f)); }
  if (effect) it.effect = makeEffect(rng, effect, g, star, jobs); return it;
}
/** レア度による、固有効果の付与率の加算 */
const MORE = [0, 0, .005, .02, .08];
/**
 * 無作為の装備を生成する。opts: level（階の番号。強敵は+1、ボスは+2）, minRarity（レア度の下限）, luck（発見率の補正 %）,
 * unique（固有効果が付与される確率）, from（入手元の敵の id）, jobs（編成中の職業。装備できる品が出やすくなる）, slot（部位を限定する場合に指定する）
 */
export function rollGear(rng, uid, opts = {}) {
  const { level = 1, minRarity = 0, luck = 0, unique = 0, from, jobs, slot } = opts, f = 1 + luck / 100, rank = rollRank(rng, level), here = (g) => !slot || g.slot === slot;
  const rarity = Math.max(rng.weighted([[0, 46], [1, 32 * f], [2, 15 * f], [3, 5.4 * f], [4, 1.6 * f]]), minRarity);
  const has = rng.chance(Math.min(.95, (unique + (unique ? MORE[rarity] : 0)) * f)), party = Object.keys(GEAR).filter((k) => GEAR[k].rank === rank && here(GEAR[k]) && inUse(GEAR[k]) && (!jobs?.length || jobs.some((j) => wears(j, GEAR[k]))));
  const effect = has ? pickEffect(rng, level, from, (k) => party.some((id) => fits(k, GEAR[id])), jobs) : null, base = rollBase(rng, rank, jobs, (g) => here(g) && (!effect || fits(effect, g)));
  return makeGear(rng, uid, base, { rarity, effect, jobs, luck });
}

/* ---- 表示 ---- */
const fill = (s, name) => s.replace('{}', name);
/** 付加性能の対象の名称 */
const aimOf = (a) => (a.el ? ELEMENTS[a.el] : a.ail ? AIL[a.ail] : a.race ? RACES[a.race] : '');
/** 装備の名称。固有効果がある場合は、効果の名称を添える */
export function gearName(it) {
  const { name } = GEAR[it.base], a = it.affixes[0]; if (it.effect && ARCANA[it.effect.id]) return `${name}「${ARCANA[it.effect.id].name}」`; if (!a) return name;
  const p = AFFIXES[a.id].prefix; return (['elem', 'flat'].includes(a.id) ? ELEMENT[a.el].prefix : fill(p, aimOf(a))) + name;
}
export const gearColor = (it) => (effectOf(it) ? ARCANE_COLOR : RARITY[it.rarity].color);
export const rarityName = (it) => RARITY[it.rarity].name;
/** 付加性能の説明を、項目ごとに分けたもの。{ name 名称, value 値, note 対象の職業 } */
export function affixParts(a) {
  if (a.id === 'skill') return { name: SKILLS[a.skill].name, value: `Lv+${a.v}`, note: JOBS[SKILLS[a.skill].job].name };
  if (a.id === 'path') return { name: `${PATHS[a.job][a.path].name}のスキル`, value: `Lv+${a.v}`, note: JOBS[a.job].name };
  const d = AFFIXES[a.id]; return { name: fill(d.label, aimOf(a)), value: `${d.minus ? '−' : '+'}${a.v}${d.unit || ''}` };
}
/** 付加性能の説明。it を渡すと、取りうる範囲を添える */
export function affixText(a, it) {
  const r = it ? rangeOf(it, a) : null, { name, value, note } = affixParts(a); return `${name} ${value}${note ? `（${note}）` : ''}${r && r[1] > r[0] ? `　[${r[0]}〜${r[1]}]` : ''}`;
}
/** 素体に備わる特性の説明。ない場合は null */
export const markText = (it) => { const { mark } = GEAR[it.base]; return mark ? affixText(mark) : null; };
export const gearPrice = (it) => Math.round(GEAR[it.base].price * (1 + it.rarity * .55 + (it.effect ? 1.5 : 0)));
/** 売却額。深い階層の品ほど、価格に対する割合が下がる（1番目の素材で22%、10番目の素材で約5%） */
export const sellPrice = (it) => Math.max(5, Math.round(gearPrice(it) * .22 / (1 + (rankOf(it) - 1) * .35)));
