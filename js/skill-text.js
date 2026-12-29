// スキルの性能と習得の条件を、説明文に変換する
import { SKILLS, TIERS, AIL, ELEMENT } from './data.js';
import { lookOf } from './arcana.js';
import { skillOf } from './powers.js';
import { skillCost } from './battle.js';
import { needs } from './chars.js';

const pc = (v) => `${Math.round(v * 100)}%`, up = (v) => `＋${pc(v)}`, off = (v) => `−${pc(v)}`, sign = (v) => (v < 0 ? off(-v) : up(v));
/** value を持つスキルの、値の意味と書式 */
const VALUE = {
  blade: ['物理の威力', up], lore: ['術の威力', up], chase: ['発生率', pc], armor: ['受けるダメージ', off], cover: ['受けるダメージ', off], spellward: ['受ける術のダメージ', off], oath: ['受けるダメージ', off], fortress: ['受けるダメージ', off], resolve: ['受けるダメージ', off],
  counter: ['発生率', pc], endure: ['発生率', pc], calm: ['TP回復', String], care: ['HP回復', pc], revive: ['復帰時のHP', pc], miracle: ['復帰時のHP', pc], brewing: ['アイテムの回復量', up], lasting: ['期間の延長', (v) => `${v}ターン`],
  zeal: ['TP回復', String], parry: ['発生率', pc], bastion: ['HPとTPの回復', pc], insight: ['術防御力の無視', pc], prelude: ['毎ターンのHP回復', pc], genesis: ['復帰時のHP', pc],
};
export const FX = {
  agip: '「速」', crit: '会心率', finish: '与えるダメージ', hpp: '最大HP', vstun: '与えるダメージ',
  tpp: '最大TP', pheal: 'HPの回復量', toxin: '毒のダメージ', vpoison: '与えるダメージ', burnmul: '火傷のダメージ', bleedmul: '裂傷のダメージ', cursemul: '呪いのダメージ', ward: ['状態異常の防御率'], regen: ['毎ターンのHP回復'],
  ...Object.fromEntries(Object.entries(ELEMENT).flatMap(([k, e]) => [[`p${k}`, `${e.name}のダメージ`], ...(e.ail ? [[e.ail[1], [`${AIL[e.ail[0]]}の発生率`]]] : [])])),
};
const MOD = {
  might: ['威力', (v) => sign(v - 1)], aegis: ['受けるダメージ', (v) => sign(v - 1)], haste: ['「速」', (v) => sign(v - 1)], regen: ['毎ターンのHP回復', pc], evade: ['回避率', pc], charge: ['次の物理攻撃', (v) => `${v.toFixed(2)}倍`],
  enchant: ['属性の追加ダメージ', pc], thorn: ['ダメージの反射', pc], surge: ['次の術', (v) => `${v.toFixed(2)}倍`], counter: ['反撃', () => '必ず発生'], veil: ['攻撃の無効化', (v) => `${v}回`], crit: ['会心率', (v) => `＋${v}%`],
};
/** 習得レベル n での性能。[[項目, 値], ...]。s に skillOf の結果を渡すと、装備の効果を反映する */
export function figures(id, n, s = SKILLS[id]) {
  const o = [], put = (k, v) => o.push([k, v]), val = (f) => (typeof f === 'function' ? f(n) : f);
  if (s.power) { const p = s.power(n); if (s.type === 'tp') put('TP回復', `${Math.round(p)}`); else put(s.type === 'phys' || s.type === 'magic' ? '威力' : '回復の威力', pc(p) + (s.hits ? `×${s.hits}回` : s.chain ? `×最大${s.chain}回` : '') + (s.repeat ? `×${s.repeat}` : '')); }
  if (s.vengeance) put('HP減少時の威力', `最大${up(s.vengeance(n))}`);
  if (s.perail) put('状態異常1種ごと', up(s.perail(n)));
  if (s.value) { const [k, f] = VALUE[id]; put(k, f(s.value(n))); }
  for (const k in s.fx) { const v = s.fx[k](n), t = FX[k]; if (Array.isArray(t)) put(t[0], `${v}%`); else put(t, `＋${v}%`); }
  for (const k in s.mods) { const [t, f] = MOD[k]; put(t, f(s.mods[k](n))); }
  for (const k in s.weaken) { const [t, f] = MOD[k]; put(`敵の${k === 'might' ? '攻撃力' : k === 'aegis' ? '被ダメージ' : t}`, f(s.weaken[k](n))); }
  for (const k in s.ail) put(`${AIL[k]}の発生率`, pc(s.ail[k](n)));
  if (s.tpall) put('TP回復', String(s.tpall(n)));
  if (s.drain) put('HPの還元', pc(s.drain(n)));
  if (s.turns) put('期間', `${val(s.turns)}ターン`);
  if (s.cost) put('消費TP', String(skillCost(s, n)));
  return o;
}
/** スキルに影響を与えている固有効果の説明。c は冒険者、d は derive の結果。[{ key, name, text }] */
export const gearNotes = (c, d, id) => skillOf(d, id).gear.map((key) => { const { name, text } = lookOf(c, key); return { key, name, text }; });
export const needText = (x) => (x.lv ? `レベル ${x.need}` : `${SKILLS[x.id].name} Lv${x.need}`);
/** 習得できない理由。習得できる場合は null */
export function lockText(c, id) {
  const s = SKILLS[id], l = needs(c, id).filter((x) => !x.ok);
  if ((c.skills[id] || 0) >= s.max) return '最大まで習得済みです。';
  if (l.length) return l[0].lv ? `${TIERS[s.tier].name}のスキルは、レベル${l[0].need}から習得できます。` : `習得条件：${l.map(needText).join('、')}`;
  return c.sp > 0 ? null : 'SPが不足しています。レベルが上昇すると獲得できます。';
}
