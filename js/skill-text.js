// スキルの性能と習得の条件を、説明文に変換する
import { SKILLS, TIERS, AIL, ELEMENT, REAR_TEXT } from './data.js';
import { lookOf } from './arcana.js';
import { skillOf } from './powers.js';
import { growFx } from './growth.js';
import { BOOST, BP } from './rules.js';
import { LINGER } from './spirits.js';
import { skillCost } from './battle.js';
import { needs, readyOf } from './chars.js';
import { keepOf } from './skills-rear.js';
import { APEX } from './apex.js';
import { sumOf } from './rite.js';

const pc = (v) => `${Math.round(v * 100)}%`, up = (v) => `＋${pc(v)}`, off = (v) => `−${pc(v)}`, sign = (v) => (v < 0 ? off(-v) : up(v));
/** value を持つスキルの、値の意味と書式 */
const VALUE = {
  blade: ['物理の威力', up], lore: ['魔法の威力', up], chase: ['発生率', pc], armor: ['受けるダメージ', off], cover: ['受けるダメージ', off], spellward: ['受ける魔法のダメージ', off], oath: ['受けるダメージ', off], fortress: ['受けるダメージ', off], resolve: ['受けるダメージ', off],
  counter: ['発生率', pc], endure: ['発生率', pc], calm: ['TP回復', String], care: ['HP回復', pc], revive: ['復活時のHP', pc], miracle: ['復活時のHP', pc], brewing: ['アイテムの回復量', up], lasting: ['期間の延長', (v) => `${v}ターン`],
  fletch: ['物理の威力', up], ambi: ['物理の威力', up], scythelore: ['物理の威力', up], pact: ['魔法と召喚獣の威力', up], resonance: ['魔法の威力', up], soulguard: ['受けるダメージ', off], beastlore: ['召喚獣の効果', up], twinpact: ['同時に召喚できる数', (v) => `${v}体`], flurry: ['発生率', pc], counterstep: ['発生率', pc],
  zeal: ['TP回復', String], parry: ['発生率', pc], bastion: ['HPとTPの回復', pc], insight: ['魔法防御力の無視', pc], prelude: ['毎ターンのHP回復', pc], genesis: ['復活時のHP', pc],
};
export const FX = {
  agip: 'スピード', crit: 'クリティカル率', finish: '与えるダメージ', hpp: '最大HP', vstun: '与えるダメージ',
  tpp: '最大TP', pheal: 'HPの回復量', toxin: '毒のダメージ', vpoison: '与えるダメージ', burnmul: 'やけどのダメージ', bleedmul: '出血のダメージ', cursemul: '呪いのダメージ', ward: ['状態異常の防御率'], regen: ['毎ターンのHP回復'],
  evade: ['物理攻撃の回避率'], costp: ['消費TPの軽減'], weakp: '弱点へのダメージ', critd: 'クリティカルのダメージ', pall: '属性のダメージ', killtp: ['敵を倒した際のTP回復', String], killhp: ['敵を倒した際のHP回復'], mf: 'レア装備の発見率', double: ['発生率'], ramp: 'ターンごとの威力', boss: '強敵へのダメージ', perail: '状態異常1種ごとの威力', rage: '与えるダメージ', leech: ['HPの吸収'], vbleed: '与えるダメージ', vcurse: '与えるダメージ',
  defp: '防御力', matp: '魔法攻撃力', thorn: ['物理ダメージの反射'], healr: '受けるHPの回復量', thrifty: ['アイテムを消費しない確率'], flee: '逃走の成功率', crittp: ['クリティカル時のTP回復', String],
  ...Object.fromEntries(Object.entries(ELEMENT).flatMap(([k, e]) => [[`p${k}`, `${e.name}のダメージ`], ...(e.ail ? [[e.ail[1], [`${AIL[e.ail[0]]}の発生率`]]] : [])])),
};
const MOD = {
  might: ['威力', (v) => sign(v - 1)], aegis: ['受けるダメージ', (v) => sign(v - 1)], haste: ['スピード', (v) => sign(v - 1)], regen: ['毎ターンのHP回復', pc], evade: ['回避率', pc], charge: ['次の物理攻撃', (v) => `${v.toFixed(2)}倍`],
  enchant: ['属性の追加ダメージ', pc], thorn: ['ダメージの反射', pc], surge: ['次の魔法', (v) => `${v.toFixed(2)}倍`], counter: ['反撃', () => '必ず発生'], veil: ['攻撃の無効化', (v) => `${Math.floor(v)}回`], crit: ['クリティカル率', (v) => `＋${v}%`], deathless: ['HPの下限', String], mark: ['受ける攻撃のクリティカル率', (v) => `＋${v}%`],
};
/** 後衛スキルの数値の書式。REAR_TEXT の2番目の値に対応する */
const REAR_FORM = { p: pc, x: pc, n: String, '+p': up, '-p': off, '+n%': (v) => `＋${v}%` };
/** 能力の増加の表示。[項目, 値] */
const fxLine = (k, v) => { const t = FX[k]; return Array.isArray(t) ? [t[0], t[1] ? t[1](v) : `${v}%`] : [t, `＋${v}%`]; };
/** 強化の一覧の表示。who は対象、turns は期間 */
const modLine = (l, who, turns, n) => Object.entries(l).map(([k, f]) => { const [t, form] = MOD[k]; return [`${who}${t}`, `${form(typeof f === 'function' ? f(n) : f)}（${turns}ターン）`]; });
/** 習得レベル n での性能。[[項目, 値], ...]。s に skillOf の結果を渡すと、装備の効果を反映する。base は、装備の加算を除いたレベル（消費TPは、加算では増加しない） */
export function figures(id, n, s = SKILLS[id], base = n) {
  const o = [], put = (k, v) => o.push([k, v]), val = (f) => (typeof f === 'function' ? f(n) : f);
  if (s.fuse) { put('攻撃回数', `${s.score.filter((x) => x.p).length}回`); put('1体への威力の合計', pc(sumOf(s))); if (s.hpcost) put('消費HP', pc(s.hpcost(n))); put('消費TP', String(skillCost(s, n))); return o; }
  if (s.type === 'rear') { if (s.keep) put(`${s.keep[1]}の上限`, `${keepOf(s, n)}${id === 'backlash' ? '%' : ''}`); for (const k in REAR_TEXT) if (s[k] !== undefined && val(s[k])) put(REAR_TEXT[k][0], REAR_FORM[REAR_TEXT[k][1]](val(s[k]))); for (const k in s.ail) put(`${AIL[k]}の発生率`, pc(s.ail[k](n))); if (s.turns) put('期間', `${val(s.turns)}ターン`); return o; }
  if (s.power) { const p = s.power(n); if (s.type === 'tp') put('TP回復', `${Math.round(p)}`); else put(['phys', 'magic', 'trap'].includes(s.type) || (s.type === 'summon' && s.target !== 'allies') ? '威力' : '回復の威力', pc(p) + (s.hits ? `×${s.hits}回` : s.chain ? `×最大${s.chain}回` : '') + (s.repeat ? `×${s.repeat}` : '')); }
  if (s.smite) put('攻撃の威力', pc(s.smite(n))); if (s.tend) put('回復の威力', pc(s.tend(n))); if (s.boost) put('召喚獣の威力', pc(s.boost(n))); if (s.type === 'summon') put('とどまる間の効果', pc(s.linger ?? LINGER));
  if (s.execute) put(`HP${s.execute.at * 10}割以下の威力`, `${s.execute.mul}倍`); if (s.perspirit) put('召喚獣1体ごと', up(s.perspirit)); if (s.hpcost) put('消費HP', pc(s.hpcost(n)));
  if (s.vengeance) put('HP減少時の威力', `最大${up(s.vengeance(n))}`);
  if (s.perail) put('状態異常1種ごと', up(s.perail(n)));
  if (s.value) { const [k, f] = VALUE[id]; put(k, f(s.value(n))); }
  { const all = {}; for (const [k, v] of [...Object.entries(s.fx || {}).map(([k, f]) => [k, f(n)]), ...growFx(id, n)]) all[k] = (all[k] || 0) + v; for (const k in all) put(...fxLine(k, all[k])); }
  if (s.blast) put('周囲の敵への威力', pc(s.blast)); if (s.pierce) put('防御の無視', pc(s.pierce)); if (s.pry) put('シールドの追加減少', String(s.pry)); if (s.splash) put('ほかの味方の回復', pc(s.splash));
  for (const k in s.mods) { const [t, f] = MOD[k]; put(t, f(s.mods[k](n))); }
  for (const k in s.weaken) { const [t, f] = MOD[k]; put(k === 'mark' ? t : `敵の${k === 'might' ? '攻撃力' : k === 'aegis' ? '被ダメージ' : t}`, f(s.weaken[k](n))); }
  for (const k in s.ail) put(`${AIL[k]}の発生率`, pc(s.ail[k](n)));
  if (s.tpall) put('TP回復', String(s.tpall(n)));
  if (s.drain) put('HPの還元', pc(s.drain(n))); if (s.leech) put('HPの吸収', pc(s.leech(n)));
  if (s.turns) put('期間', `${val(s.turns)}ターン`);
  if (s.self) o.push(...modLine(s.self, '自分の', s.span || 3, n)); if (s.rouse) o.push(...modLine(s.rouse, '味方全員の', s.span || 3, n));
  if (s.rally) put('使用時の全員の回復', pc(s.rally)); if (s.gain) put('自分のBP', `＋${s.gain}`); if (s.boon) put('対象のBP', `＋${s.boon}`); if (s.reach) put('後衛の味方', '効果あり');
  if (s.cost) put('消費TP', String(skillCost(s, base)));
  return o;
}

/* ---- 節目とブーストの説明 ---- */
/** 習得の節目による変化の説明。a は growth.js の変更点 */
export function growthText(id, a) {
  const s = SKILLS[id], o = [], n = s.max, list = (l) => Object.entries(l).map(([k, v]) => `${MOD[k][0]}${MOD[k][1](v)}`).join('、');
  if (a.hits) o.push(s.scatter || !a.power ? `攻撃回数が${a.hits}回増加` : `攻撃回数が${a.hits}回増加し、合計の威力が上昇`); if (a.chain) o.push(`連鎖が${a.chain}回増加`);
  if (a.target) o.push(a.target === 'foes' ? '対象が敵全体に拡大' : '対象が味方全体に拡大'); if (a.reach) o.push('後衛の味方にも効果'); if (a.blast) o.push(`周囲の敵にも、威力の${pc(a.blast)}で命中`); if (a.splash) o.push(`ほかの味方も、回復量の${pc(a.splash)}を回復`);
  if (a.pry) o.push(`敵のシールドを、さらに${a.pry}減少`); if (a.pierce) o.push(`防御力を${pc(a.pierce)}無視`); if (a.ail) o.push(...Object.entries(a.ail).map(([k, v]) => `${AIL[k]}の発生率が${up(v)}`));
  if (a.mods) o.push(`${list(a.mods)}の効果を追加`); if (a.weaken) o.push(`敵の${list(a.weaken)}の効果を追加`); if (a.self) o.push(`自分の${list(a.self)}（${a.span}ターン）`); if (a.rouse) o.push(`味方全員の${list(a.rouse)}（${a.span || s.span || 3}ターン）`);
  if (a.turns) o.push(s.turns ? `期間が${a.turns}ターン延長` : `効果の期間は${a.turns}ターン`); if (a.gain) o.push(`使用時に、自分のBPが${a.gain}回復`); if (a.boon) o.push(`対象のBPが${a.boon}回復`); if (a.rally) o.push(`使用時に、味方全員のHPが${pc(a.rally)}回復`);
  if (a.cost) o.push(`消費TPが${Math.round((1 - a.cost) * 100)}%減少`); if (a.cure) o.push('状態異常も治療'); for (const k in a.fx) { const [t, v] = fxLine(k, a.fx[k]); o.push(v.startsWith('＋') ? t + v : `${t}＋${v}`); }
  return o;
}
/** n 段階のブーストを使用した場合の変化の説明。s は skillOf の結果 */
export function boostText(s, n) {
  if (!n) return ''; const o = [], x = (k) => `${(1 + k * n).toFixed(1)}倍`, helps = s.mods || s.weaken || s.rouse;
  if (s.plain) return `攻撃回数が${(s.hits || 1) * (1 + n)}回に増加します。`;
  if (['phys', 'magic', 'trap', 'command'].includes(s.type) || s.release) o.push(`威力${x(BOOST.power)}`); if (s.type === 'summon') o.push(`召喚獣の効果${x(BOOST.spirit)}`);
  if (['heal', 'tp', 'revive', 'miracle'].includes(s.type)) o.push(`回復量${x(BOOST.heal)}`); if (s.type === 'guard') o.push(`軽減＋${Math.round(BOOST.guard * n * 100)}%`); if (s.type === 'again') o.push(`対象のBPが${n}回復`);
  if (s.ail) o.push(`状態異常の確率＋${Math.round(BOOST.ail * n * 100)}%`); if (s.mods?.charge || s.mods?.surge) o.push(`次の威力${x(BOOST.hold)}`); if (s.turns && s.type !== 'guard') o.push(`期間＋${n}ターン`); if (helps && n >= BP.most) o.push('強化と弱体が2段階');
  return o.length ? `${o.join('、')}。` : '効果に変化はありません。';
}
/** スキルに影響を与えているユニーク効果の説明。c は冒険者、d は derive の結果。[{ key, name, text }] */
export const gearNotes = (c, d, id) => skillOf(d, id).gear.map((key) => { const { name, text } = lookOf(c, key); return { key, name, text }; });
export const needText = (x) => (x.lv ? `レベル ${x.need}` : `${SKILLS[x.id].name} Lv${x.need}`);
/** 習得できない理由。習得できる場合は null */
export function lockText(c, id) {
  const s = SKILLS[id], l = needs(c, id).filter((x) => !x.ok);
  if ((c.skills[id] || 0) >= s.max) return '最大まで習得済みです。';
  if (l.length) return l[0].lv ? `${TIERS[s.tier].name}のスキルは、レベル${l[0].need}から習得できます。` : `習得条件：${l.map(needText).join('、')}`;
  return c.sp > 0 ? null : 'SPが不足しています。レベルが上昇すると獲得できます。';
}

/** 使用できるスキルの変化の説明。had は、操作の前の readyOf の結果。except は、説明から除くスキル。変化がない場合は空の文字列 */
export function changeText(c, had, except) {
  const now = readyOf(c), names = (l) => `${l.slice(0, 3).map((k) => `「${SKILLS[k].name}」`).join('')}${l.length > 3 ? `ほか${l.length - 3}種` : ''}`, lost = had.filter((k) => !now.includes(k) && k !== except && (SKILLS[k].fuse || c.skills[k])), back = now.filter((k) => !had.includes(k) && k !== except);
  return `${lost.length ? `${names(lost)}は、条件を満たさなくなったため、使用できません。` : ''}${back.length ? `${names(back)}を使用できます。` : ''}`;
}

/* ---- MAXボーナスの説明 ---- */
const WHOM = { self: '自分', mate: '真後ろの後衛', low: 'HPが最も少ない前衛', one: '対象の味方', front: '前衛全員', rear: '後衛全員', all: '味方全員' };
const AIM = { foe: '対象', foes: '敵全体', rest: 'ほかの敵', any: 'ランダムに選んだ敵' };
const WHEN = { broken: '対象がブレイク中の場合', sick: '状態異常の敵がいる場合', low: '自分のHPが半分以下の場合', doom: '死の宣告を受けた敵がいる場合', trap: '罠を仕掛けている場合', spirit: '召喚獣がとどまっている場合' };
/** MAXボーナスの内容の一部を、文の一覧に変換する。to は対象、el は属性の名前 */
function plan(x, to, el) {
  const o = [], n = x.h?.length || 0, mods = (l) => Object.entries(l).map(([k, v]) => MOD[k][0] + MOD[k][1](v)).join('、'), extra = [x.crit && `クリティカル率＋${x.crit}%`, x.pierce && `防御力を${pc(x.pierce)}無視`, x.execute && `HPが${x.execute.at * 10}割以下の敵には威力${x.execute.mul}倍`].filter(Boolean);
  if (n) o.push(`${AIM[to]}に、${el}${n > 1 ? `${n}連続の追撃` : '重い追撃'}${extra.length ? `（${extra.join('、')}）` : ''}`);
  if (x.pry) o.push(`シールドをさらに${x.pry}減少`); if (x.hold) o.push(`ブレイクが${x.hold}ターン延長`); if (x.ail) o.push(...Object.entries(x.ail).map(([k, v]) => `${pc(v)}の確率で${AIL[k]}`));
  if (x.weaken) o.push(`敵の${Object.entries(x.weaken).map(([k, v]) => `${k === 'might' ? '攻撃力' : k === 'aegis' ? '被ダメージ' : MOD[k][0]}${MOD[k][1](v)}`).join('、')}（${x.turns || 2}ターン）`); if (x.delay) o.push('敵の行動を後回しにする'); if (x.doom) o.push(`死の宣告が${x.doom}ターン早まる`);
  if (x.leech) o.push(`与えたダメージの${pc(x.leech)}を吸収`); if (x.spread) o.push(`状態異常が${pc(x.spread)}の確率でほかの敵に伝染`); if (x.burst) o.push(`${AIL[x.burst[0]]}を消費して炸裂`);
  for (const [who, a] of x.aid || []) { const l = [a.heal && 'HPを回復', a.hp && `HPが${pc(a.hp)}回復`, a.cure && '状態異常を治療', a.bp && `BPが${a.bp}回復`, a.tp && `TPが${pc(a.tp)}回復`, a.mods && `${mods(a.mods)}（${a.turns || x.turns || 2}ターン）`].filter(Boolean); o.push(`${WHOM[who]}：${l.join('、')}`); }
  if (x.stay) o.push(`召喚獣のとどまる期間が${x.stay}ターン延長`); if (x.again) o.push('続けてもう1度行動'); if (x.serve) o.push('召喚獣が続いて行動'); if (x.mate) o.push('真後ろの後衛が続いて攻撃'); if (x.spring) o.push('仕掛けた罠が直ちに作動');
  return o;
}
/** MAXボーナスの名称と説明。MAXボーナスを持たないスキルは null */
export function apexText(id) {
  const x = APEX[id], s = SKILLS[id]; if (!x) return null; const to = x.to || (s.target === 'foes' ? 'foes' : 'foe'), kind = x.el || s.elem, el = x.cycle ? '属性が変わる' : kind ? `${ELEMENT[kind].name}属性の` : '';
  const l = plan(x, to, el), [cond, more] = x.x || []; if (more) l.push(`${WHEN[cond]}、${plan(more, to, el).join('、')}`);
  return { name: x.name, text: `${l.join('。')}。` };
}
/** 合体技の進み具合。習得済みの場合は null */
export const fuseText = (l) => { const rest = l.filter((x) => !x.ok); return rest.length ? `あと、${rest.map((x) => `${SKILLS[x.id].name} Lv${x.need}（現在 ${x.now}）`).join('と')}` : null; };
