// 強化と弱体の重ね合わせ。同じ向きの効果は2段階まで重なり、逆向きの効果は、1段階を打ち消す
import { isGood } from './skill-kit.js';
import { STAGES } from './rules.js';

/** 重ねられる種類。[基準の値, 重ねた場合の下限, 重ねた場合の上限]。記載のない種類（集中、属性付与、聖樹の盾など）は、重ならない */
export const STACK = { might: [1, .4, 2.2], aegis: [1, .35, 2.2], haste: [1, .4, 2], regen: [0, 0, .3], evade: [0, 0, .7], thorn: [0, 0, .8], crit: [0, 0, 60], mark: [0, 0, 60] };
export const isBase = (k) => STACK[k]?.[0] ?? 0;
/** 段階ごとの値 on を合算した値。1段階だけの場合は、その値をそのまま使用する */
const total = (k, on) => { if (on.length < 2) return on[0]; const [base, lo, hi] = STACK[k], v = on.reduce((n, x) => n + x - base, base); return +Math.min(Math.max(hi, ...on), Math.max(Math.min(lo, ...on), v)).toFixed(3); };
/** 現在の段階 */
export const stageOf = (b) => (b ? b.on?.length || 1 : 0);

/**
 * 強化または弱体を重ねた結果を返す。old は現在の効果（ない場合は undefined）、el は enchant の属性。
 * 同じ向きの場合は1段階を追加し、最大の段階では、最も小さい値を置き換える。残りの期間は、長い方を採用する
 */
export function laid(old, k, v, turns, el) {
  const same = old && isGood(k, old.v) === isGood(k, v) && (k !== 'enchant' || old.el === el), extra = el && k === 'enchant' ? { el } : {};
  if (!STACK[k]) return { v: same ? Math.max(old.v, v) : v, turns: same ? Math.max(old.turns, turns) : turns, ...extra };
  const base = isBase(k), far = (x) => Math.abs(x - base), sort = (l) => l.sort((a, b) => far(b) - far(a)), on = old ? [...(old.on || [old.v])] : [];
  if (!old || !same && on.length < 2) return { v, turns, on: [v] };
  if (!same) { sort(on).pop(); return { v: total(k, on), turns: old.turns, on }; }
  sort(on.push(v) && on); on.length = Math.min(on.length, STAGES); return { v: total(k, on), turns: Math.max(old.turns, turns), on };
}
