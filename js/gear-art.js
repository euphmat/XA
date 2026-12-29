// 装備のステータスと追加効果を表す、色とアイコンの対応表
import { PATHS } from './data.js';

/** ステータスの [アイコン, 色]。色は、攻撃はオレンジ、魔法は紫、防御は青、HPは赤、TPは水色、そのほかは緑とする */
export const STAT = { atk: ['s_cut', '#ff9a72'], mat: ['m_spell', '#d0a0f8'], def: ['s_shield', '#7cb8f0'], mdf: ['spellward', '#a8a4f4'], hp: ['s_hp', '#f47c74'], tp: ['s_tp', '#6cc4f0'], agi: ['footwork', '#8fdc9a'], crit: ['precision', '#f2cf7c'] };
/** 追加効果のアイコン。対象（属性、状態異常、スキル、系統）が決まるものは、対象の絵を使用する */
const ART = {
  str: 'power', vit: 'stamina', int: 'lore', agi: 'footwork', luk: 's_bp', allst: 's_buff', hpp: 's_hp', tpf: 's_tp', atkp: 's_cut', matp: 'm_spell', defp: 's_shield', rush: 'haste',
  crit: 'precision', critd: 'keenedge', pall: 'elemlore', atkn: 's_cut', skillp: 'm_skill', solo: 'aimshot', wide: 'whirl', pierce: 'pierceshot', double: 'twinslash', full: 'markprey', finish: 'deathblow', hale: 's_hp', rage: 'endure', first: 'flurry', ramp: 'zeal', boss: 'bossbane', weakp: 'insight', bane: 'hunter', leech: 's_bleed', drink: 's_tp',
  burn: 's_burn', freeze: 's_freeze', shock: 's_stun', toxin: 's_poison', burnmul: 's_burn',
  dmgr: 's_shield', physr: 'm_guard', magr: 'spellward', resall: 'ward', evade: 'nimble', block: 'armor', low: 'endure', thorn: 'spikes', riposte: 'counter', ward: 'antibody', regen: 'heal', healr: 'healall', guardhp: 'bastion', killhp: 's_ko', hate: 'taunt', hide: 's_blind', winhp: 'care',
  allsk: 'm_skill', pheal: 'heal', costp: 'mind', last: 'hourglass', itemp: 'm_bag', killtp: 's_tp', tpreg: 'manafont', tpr: 'calm',
  mf: 'm_chest', goldp: 'm_gold', xp: 'm_exp', drop: 'm_deliver', gather: 'forage', stealth: 'm_walk', trapr: 'snare', flee: 'm_flee',
};
export const affixArt = (a) => (a.skill || (a.id === 'path' ? PATHS[a.job][a.path].ids[0] : a.el || a.ail ? `s_${a.el || a.ail}` : ART[a.id]));
