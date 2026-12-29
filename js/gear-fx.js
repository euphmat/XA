// 装備の付加性能と固有効果のうち、戦闘と能力値の計算に関わる部分。battle.js と chars.js から呼び出す。
import { AFFIXES } from './affixes.js';
import { isGood } from './skills.js';

/** 対象を持つ付加性能の、合算に使用する名前。p+属性=ダメージ、e+属性=通常攻撃の追加ダメージ、r+属性=耐性、v+状態異常=その敵へのダメージ、h+状態異常=通常攻撃での発生率、b+種族=その種族へのダメージ */
export function fxKey(a) {
  switch (a.id) { case 'elem': return `p${a.el}`; case 'flat': return `e${a.el}`; case 'res': return `r${a.el}`; case 'vs': return `v${a.ail}`; case 'onhit': return `h${a.ail}`; case 'bane': return `b${a.race}`; default: return a.id; }
}
const PHYSICAL = ['cut', 'stab', 'bash'];
/** 上限を適用した値 */
export const capped = (fx, k, cap = AFFIXES[k]?.cap ?? 1e9) => Math.min(cap, fx[k] || 0);
/** メンバー全員の合計。探索に関わる付加性能に使用する。l は derive の結果の一覧 */
export const total = (l, k) => Math.min(AFFIXES[k]?.cap ?? 1e9, l.reduce((s, d) => s + (d.fx[k] || 0), 0));

/** 能力値の変換。防御力を攻撃力に加えるなど、固有効果による加算。d は、変換前の能力値 */
export function convert(d) {
  const { fx } = d, add = (k, from, r) => { if (r) d[k] += Math.round(d[from] * r / 100); };
  const { def, hp, tp } = d; if (fx.def2atk) add('atk', 'def', fx.def2atk); if (fx.hp2atk) add('atk', 'hp', fx.hp2atk); if (fx.tp2mat) add('mat', 'tp', fx.tp2mat); if (fx.agi2crit) d.crit += Math.floor(d.agi / 10) * fx.agi2crit;
  if (fx.both) { const top = Math.max(d.atk, d.mat); d.atk = Math.max(d.atk, Math.round(top * fx.both / 100)); d.mat = Math.max(d.mat, Math.round(top * fx.both / 100)); }
  return Object.assign(d, { def, hp, tp });
}

/** 与えるダメージの加算（%）。a は味方、f は敵。o: elem, plain（通常攻撃か）, wide（敵全体への攻撃か）, weak（弱点か） */
export function boost(B, a, f, o) {
  const { fx } = a.d, own = a.ref.hp / a.d.hp, left = f.hp / f.max; let n = fx[`p${o.elem}`] || 0;
  if (!PHYSICAL.includes(o.elem)) n += fx.pall || 0;
  n += (o.plain ? fx.atkn : fx.skillp) || 0; n += (o.wide ? fx.wide : fx.solo) || 0;
  if (left >= .9) n += fx.full || 0; if (left <= .5) n += fx.finish || 0; if (own >= .9) n += fx.hale || 0; if (own <= .5) n += fx.rage || 0;
  if (B.turn === 1) n += fx.first || 0; else n += (fx.ramp || 0) * Math.min(5, B.turn - 1);
  if (f.e.boss) n += fx.boss || 0; if (o.weak) n += fx.weakp || 0; n += fx[`b${f.e.race}`] || 0;
  let ails = 0; for (const k in f.ail) { ails++; n += fx[`v${k}`] || 0; } n += (fx.perail || 0) * ails;
  if (fx.perbuff) n += fx.perbuff * Object.keys(a.buff).filter((k) => isGood(k, a.buff[k].v)).length;
  return n + (a.gain || 0) + (fx.reckless || 0);
}
/** 敵の防御を無視する割合 */
export const pierceOf = (a, own = 0) => Math.min(1, own + capped(a.d.fx, 'pierce') / 100);

/** 味方が受けるダメージの倍率。o: elem, magic。半減が発生した場合は block を true にする */
export function taken(a, o, rng) {
  const { fx } = a.d, cut = (k, cap) => 1 - capped(fx, k, cap) / 100; let n = cut('dmgr') * cut(o.magic ? 'magr' : 'physr') * cut('resall') * cut(`r${o.elem}`, AFFIXES.res.cap);
  if (a.ref.hp <= a.d.hp * .5) n *= cut('low'); if (fx.reckless) n *= 1.12; if (fx.block && rng.chance(capped(fx, 'block') / 100)) { o.block = true; n *= .5; } return n;
}
/** 敵に狙われやすさの倍率 */
export const lure = (a) => (1 + (a.d.fx.hate || 0) / 100) * (1 - capped(a.d.fx, 'hide') / 100);
/** 通常攻撃の属性。「千変」の効果がある場合は、敵の最も弱い属性に変化する */
export function fitElem(a, f, elem) {
  if (!a.d.fx.adapt) return elem; let best = elem, top = f.e.mod[elem] ?? 1; for (const k in f.e.mod) if (f.e.mod[k] > top) { top = f.e.mod[k]; best = k; } return best;
}
/** 名前が pre で始まる効果の一覧。[[残りの名前, 値], ...]。属性ごとの追撃（s+属性）と、ターン終了時のダメージ（n+属性）に使用する */
export const each = (fx, pre, names) => names.filter((k) => fx[pre + k]).map((k) => [k, fx[pre + k]]);
