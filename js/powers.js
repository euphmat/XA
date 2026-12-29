// 固有効果によるスキルの変化。画面と戦闘の計算の両方で、変化後の定義（skillOf）を使用する。
import { SKILLS, JOBS } from './data.js';

/** 通常攻撃。固有効果による変化を、スキルと同じ方法で扱うための定義 */
const strike = (job) => { const { elem, plain: { magic, hits, power = 1 } = {} } = JOBS[job]; return { job, name: '攻撃', type: magic ? 'magic' : 'phys', target: 'foe', elem, power: () => power, ...(hits ? { hits } : {}), plain: true }; };
const at = (f, n) => (typeof f === 'function' ? f(n) : f ?? 0);
const add = (f, v) => (n) => +(at(f, n) + v).toFixed(3), times = (f, k) => (n) => +(at(f, n) * k).toFixed(3);
/** 強化または弱体を合わせる。同じ種類がある場合は、固有効果の値を優先する */
const merge = (own, more) => ({ ...own, ...Object.fromEntries(Object.entries(more).map(([k, v]) => [k, () => v])) });

/**
 * 変更点の適用。
 * 倍率:   power（威力）, cost（消費TP）, hpcost（消費するHP）
 * 加算:   hits（段数）, chain（連鎖）, turns（期間）, value（個別の値）, pierce（防御の無視）, crit（会心率）, drain（隊への還元）, ail（状態異常の確率）
 * 置換:   target, elem, scatter, cure, versus, repeat（続けて発動する回数）
 * 追加:   weaken（敵の弱体）, mods（強化）, self（使用した本人の強化。期間は span）, rally（使用時の全員の回復）, splash（ほかの味方への回復の割合）,
 *         after（続けて発動するスキルと威力）, refund（会心時に戻るTPの割合）, as（置き換わるスキル）
 */
function apply(s, a) {
  if (a.power && s.power) s.power = times(s.power, a.power); if (a.cost && s.cost) s.cost = times(s.cost, a.cost); if (a.hpcost && s.hpcost) s.hpcost = times(s.hpcost, a.hpcost); if (a.value) s.value = add(s.value, a.value); if (a.turns) s.turns = typeof s.turns === 'function' ? add(s.turns, a.turns) : (s.turns || 0) + a.turns;
  if (a.hits) s.hits = (s.hits || 1) + a.hits; if (a.chain) s.chain += a.chain; for (const k of ['pierce', 'crit']) if (a[k]) s[k] = (s[k] || 0) + a[k]; if (a.drain) s.drain = add(s.drain, a.drain);
  if (a.elem && a.elem !== s.elem) { s.elem = a.elem; s.infuse = a.elem; delete s.elems; }
  if (a.ail) s.ail = { ...s.ail, ...Object.fromEntries(Object.entries(a.ail).map(([k, v]) => [k, add(s.ail?.[k], v)])) };
  if (a.weaken) s.weaken = merge(s.weaken, a.weaken); if (a.mods) s.mods = merge(s.mods, a.mods);
  for (const k of ['target', 'scatter', 'cure', 'versus', 'repeat', 'self', 'span', 'rally', 'splash', 'after', 'refund', 'as']) if (a[k] !== undefined) s[k] = a[k];
}

/** 装備の効果を反映したスキルの定義。d は derive の結果。s.gear は影響を与えている固有効果の一覧、s.by は after と as を与えている固有効果 */
export function skillOf(d, id) {
  const all = d.view ||= {}; if (all[id]) return all[id];
  const base = id === 'attack' ? strike(d.job) : SKILLS[id], s = { ...base, gear: [], by: {} };
  for (const { key, a } of d.alter[id] || []) { apply(s, a); s.gear.push(key); for (const k of ['after', 'as']) if (a[k]) s.by[k] = key; } if (d.grant[id]) s.gear.push(...d.grant[id].by.filter((k) => !s.gear.includes(k)));
  const k = (1 - Math.min(60, d.fx.costp || 0) / 100) * (d.fx.blood ? .5 : 1); if (s.cost && k < 1) { const f = s.cost; s.cost = (n) => Math.max(1, f(n) * k); }
  return (all[id] = s);
}
