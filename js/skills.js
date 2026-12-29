// スキルとスキルツリーの定義。職業ごとに、3つの道（系統）と共通のスキルを持つ。階級、強化と弱体の一覧は skill-kit.js
import { lv, TIERS, MODS, isGood } from './skill-kit.js';
import { MORE, MORE_PATHS, MORE_COMMON } from './skills-more.js'; // アーチャー、サモナー、双剣士、リーパー
import { REAR_SKILLS, REAR } from './skills-rear.js';
import { FUSE_SKILLS } from './skills-fuse.js'; // 合体技
export { TIERS, MODS, isGood, REAR };

/**
 * type: phys / magic / heal / tp / revive / miracle / guard / taunt / buff / debuff（攻撃を伴わない弱体） / again（味方の再行動） / trap（罠） / summon（召喚） / command（召喚獣の行動） / passive / rear（後衛スキル。skills-rear.js を参照）
 * power、cost などは、習得レベル（1〜max）に応じた関数。
 * 攻撃:  hits（段数）, scatter（1段ごとに無作為の敵を狙う）, chain（敵から敵へ移る回数）, pierce（防御を無視する割合）, crit（会心率の加算）,
 *        versus（特定の状態異常の敵に対する倍率）, giant（強敵とボスに対する倍率）, perail（敵の状態異常1種ごとの加算）, vengeance（自分のHPの減少に応じた加算）,
 *        ail（状態異常の確率）, weaken（敵に与える弱体）, drain（味方全員への還元）, leech（自分への還元）, self、rouse、span（使用した本人の強化、味方全員の強化、期間）,
 *        execute（HPが at 以下の敵に対する倍率）, elems（1段ごとの属性）, sure（必ず命中する）, consume（versus の状態異常を消費する）, hpcost（消費するHPの割合）,
 *        perspirit（召喚獣1体ごとの加算）, release（召喚獣をすべて還す）
 * 召喚:  spirit（spirits.js の id）, linger（とどまっている間の威力の倍率）, tend（攻撃に加えて行う味方全員の回復）, smite（回復に加えて行う攻撃）, wane（weaken の期間）
 * 補助:  mods（強化。キーは MODS）, imbue（enchant で武器に宿す属性）, turns（期間）, cure（状態異常の治療）, other（自分以外を対象とする）, tpall（自分以外の全員のTPの回復）
 * 常時:  fx（装備の付加性能と同じ形で合算する百分率）, value（個別に処理する値）
 */
export const SKILLS = {
  /* ==== 剣士 ==== */
  blade: { job: 'swordsman', name: '剣の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '物理攻撃で与えるダメージが増加します。' },
  footwork: { job: 'swordsman', name: '身のこなし', type: 'passive', max: 5, fx: { agip: lv(4, 3) }, desc: '「速」が上昇し、行動の順番が早まります。' },
  zeal: { job: 'swordsman', name: '闘志', type: 'passive', max: 5, value: lv(2, 1), req: { blade: 3 }, desc: '通常攻撃を行うたびに、自分のTPを回復します。' },
  parry: { job: 'swordsman', name: '受け流し', type: 'passive', max: 5, value: lv(.1, .05), req: { footwork: 3 }, desc: '敵の物理攻撃を一定の確率で受け流し、受けるダメージを半減します。' },
  // 剛剣：一撃の威力
  power: { job: 'swordsman', name: '強撃', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.65, .17), cost: lv(4, .75), desc: '敵1体に、強力な斬撃ダメージを与えます。' },
  guardbreak: { job: 'swordsman', name: '兜割り', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.3, .13), cost: lv(6, .75), weaken: { aegis: lv(1.2, .04) }, turns: 3, req: { power: 2 }, desc: '頭上から斬り下ろし、敵1体に斬撃ダメージを与えます。さらに、防御力を低下させます。' },
  vital: { job: 'swordsman', name: '急所狙い', type: 'passive', max: 5, fx: { crit: lv(4, 3) }, req: { power: 1 }, desc: '会心の発生率が上昇します。' },
  charge: { job: 'swordsman', name: '気合溜め', type: 'buff', target: 'self', max: 3, mods: { charge: lv(2.1, .25) }, cost: lv(5, 1), req: { guardbreak: 2 }, desc: '次に行う物理攻撃の威力を、大幅に高めます。' },
  deathblow: { job: 'swordsman', name: '追い込み', type: 'passive', max: 5, fx: { finish: lv(10, 6) }, req: { vital: 2 }, desc: 'HPが半分以下の敵に与えるダメージが増加します。' },
  cleave: { job: 'swordsman', name: '断空剣', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(2.9, .25), pierce: .5, cost: lv(15, 1.5), req: { charge: 2, deathblow: 2 }, desc: '斬撃を飛ばし、敵1体に斬撃ダメージを与えます。敵の防御力の半分を無視します。' },
  heaven: { job: 'swordsman', name: '天地両断', type: 'phys', target: 'foe', elem: 'cut', max: 3, power: lv(5.2, .7), pierce: 1, crit: 50, cost: lv(30, 4), req: { cleave: 3 }, desc: '渾身の一太刀で、敵1体に絶大な斬撃ダメージを与えます。防御力を無視し、高い確率で会心が発生します。' },
  rend: { job: 'swordsman', name: '裂甲閃', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.95, .19), ail: { bleed: lv(.5, .07) }, cost: lv(10, 1), req: { charge: 1 }, desc: '鎧の隙間を斬り裂き、敵1体に斬撃ダメージを与えます。一定の確率で裂傷を負わせます。' },
  bossbane: { job: 'swordsman', name: '竜断ち', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(2.4, .22), giant: 1.5, cost: lv(16, 1.5), req: { rend: 2 }, desc: '敵1体に、大きな斬撃ダメージを与えます。強敵とボスに対しては、威力が1.5倍になります。' },
  voidblade: { job: 'swordsman', name: '虚空断絶', type: 'phys', target: 'foe', elem: 'cut', max: 3, power: lv(8.6, 1.1), pierce: 1, crit: 100, cost: lv(56, 6), req: { heaven: 2, bossbane: 2 }, desc: '空間ごと断ち切り、敵1体に絶大な斬撃ダメージを与えます。防御力を無視し、必ず会心が発生します。' },
  // 疾風：手数と速さ
  twinslash: { job: 'swordsman', name: '二段斬り', type: 'phys', target: 'foe', elem: 'cut', max: 5, hits: 2, power: lv(.84, .09), cost: lv(5, .75), desc: '敵1体に、斬撃ダメージを2回与えます。' },
  whirl: { job: 'swordsman', name: '旋風斬り', type: 'phys', target: 'foes', elem: 'cut', max: 5, power: lv(.88, .1), cost: lv(8, 1), req: { twinslash: 2 }, desc: '敵全体に斬撃ダメージを与えます。' },
  chase: { job: 'swordsman', name: '追い討ち', type: 'passive', max: 5, value: lv(.12, .06), req: { twinslash: 1 }, desc: '通常攻撃の後、一定の確率で追加の攻撃を行います。' },
  swallow: { job: 'swordsman', name: '燕返し', type: 'phys', target: 'foe', elem: 'cut', max: 5, hits: 3, power: lv(.82, .08), cost: lv(10, 1), req: { whirl: 2 }, desc: '敵1体に、斬撃ダメージを3回与えます。' },
  swift: { job: 'swordsman', name: '疾風の構え', type: 'buff', target: 'self', max: 3, mods: { haste: lv(1.4, .1), evade: lv(.25, .08) }, turns: 4, cost: lv(6, 1), req: { chase: 2 }, desc: '自分の「速」と回避率を上昇させます。' },
  blossom: { job: 'swordsman', name: '花吹雪', type: 'phys', target: 'foes', elem: 'cut', max: 5, hits: 6, scatter: true, power: lv(.72, .06), cost: lv(17, 1.5), req: { swallow: 2, swift: 1 }, desc: '無作為に選ばれた敵に、斬撃ダメージを合計6回与えます。' },
  shadowless: { job: 'swordsman', name: '神速無影', type: 'phys', target: 'foes', elem: 'cut', max: 3, hits: 3, power: lv(1.15, .15), cost: lv(30, 4), req: { blossom: 3 }, desc: '目に映らない速さで駆け、敵全体に斬撃ダメージを3回ずつ与えます。' },
  windblade: { job: 'swordsman', name: '風刃', type: 'phys', target: 'foes', elem: 'wind', max: 5, power: lv(1.2, .12), ail: { bleed: lv(.3, .05) }, cost: lv(13, 1), req: { swallow: 1 }, desc: '風の刃を放ち、敵全体に風ダメージを与えます。一定の確率で裂傷を負わせます。' },
  windlore: { job: 'swordsman', name: '風斬りの極意', type: 'passive', max: 5, fx: { pcut: lv(5, 3), pwind: lv(8, 5) }, req: { windblade: 2 }, desc: '斬属性と風属性で与えるダメージが増加します。' },
  tempest: { job: 'swordsman', name: '天嵐無双', type: 'phys', target: 'foes', elem: 'wind', max: 3, hits: 5, power: lv(.98, .13), self: { haste: 1.3 }, span: 3, cost: lv(56, 6), req: { shadowless: 2, windlore: 2 }, desc: '嵐をまとって駆け、敵全体に風ダメージを5回ずつ与えます。使用後は、自分の「速」が上昇します。' },
  // 炎剣：炎と火傷
  flame: { job: 'swordsman', name: '火炎剣', type: 'phys', target: 'foe', elem: 'fire', max: 5, power: lv(1.55, .17), cost: lv(5, .75), desc: '敵1体に、炎ダメージを与えます。' },
  flamewave: { job: 'swordsman', name: '炎波', type: 'phys', target: 'foes', elem: 'fire', max: 5, power: lv(.86, .1), cost: lv(9, 1), req: { flame: 2 }, desc: '炎の波を走らせ、敵全体に炎ダメージを与えます。' },
  ember: { job: 'swordsman', name: '残り火', type: 'passive', max: 5, fx: { burn: lv(15, 8) }, req: { flame: 1 }, desc: '炎のスキルを命中させた敵に、一定の確率で火傷を負わせます。' },
  aura: { job: 'swordsman', name: '炎の闘気', type: 'buff', target: 'self', max: 3, mods: { might: lv(1.2, .05), enchant: lv(.25, .08) }, turns: 4, cost: lv(8, 1), req: { flamewave: 2 }, desc: '自分の攻撃力を上昇させ、物理攻撃に炎の追加ダメージを付与します。' },
  blaze: { job: 'swordsman', name: '炎剣の極意', type: 'passive', max: 5, fx: { pfire: lv(8, 5) }, req: { ember: 2 }, desc: '炎属性で与えるダメージが増加します。' },
  phoenix: { job: 'swordsman', name: '鳳凰剣', type: 'phys', target: 'foe', elem: 'fire', max: 5, power: lv(2.7, .25), versus: { ail: 'burn', mul: 1.4 }, cost: lv(16, 1.5), req: { aura: 1, blaze: 2 }, desc: '炎の鳥を放ち、敵1体に大きな炎ダメージを与えます。火傷の敵に対しては、威力が1.4倍になります。' },
  inferno: { job: 'swordsman', name: '紅蓮煉獄', type: 'phys', target: 'foes', elem: 'fire', max: 3, power: lv(2.5, .35), ail: { burn: lv(.8, .1) }, cost: lv(32, 4), req: { phoenix: 3 }, desc: '大地から業火を噴き上げ、敵全体に絶大な炎ダメージを与えます。' },
  flamespin: { job: 'swordsman', name: '焔舞', type: 'phys', target: 'foes', elem: 'fire', max: 5, hits: 4, scatter: true, power: lv(.78, .07), cost: lv(12, 1), req: { aura: 1 }, desc: '無作為に選ばれた敵に、炎ダメージを合計4回与えます。' },
  scorch: { job: 'swordsman', name: '焦熱', type: 'passive', max: 5, fx: { burnmul: lv(25, 15) }, req: { flamespin: 2 }, desc: '自分が負わせた火傷のダメージが、大幅に増加します。' },
  ragnarok: { job: 'swordsman', name: '終焉の劫火', type: 'phys', target: 'foes', elem: 'fire', max: 3, power: lv(4.3, .55), versus: { ail: 'burn', mul: 1.4 }, self: { might: 1.25 }, span: 3, cost: lv(58, 6), req: { inferno: 2, scorch: 2 }, desc: '巨大な炎の剣を振り下ろし、敵全体に絶大な炎ダメージを与えます。火傷の敵に対しては、威力が1.4倍になります。使用後は、自分の攻撃力が上昇します。' },

  /* ==== 盾兵 ==== */
  armor: { job: 'guard', name: '盾の心得', type: 'passive', max: 5, value: lv(.06, .04), desc: '受けるダメージを常に軽減します。' },
  stamina: { job: 'guard', name: '鋼の肉体', type: 'passive', max: 5, fx: { hpp: lv(4, 3) }, desc: '最大HPが上昇します。' },
  bastion: { job: 'guard', name: '守勢の極意', type: 'passive', max: 5, value: lv(.05, .025), req: { armor: 3 }, desc: '「防御」を選択した際に、自分のHPとTPが回復します。' },
  sturdy: { job: 'guard', name: '強靭', type: 'passive', max: 5, fx: { ward: lv(10, 7) }, req: { stamina: 3 }, desc: '状態異常を、一定の確率で防ぎます。' },
  // 守護：味方を守る
  cover: { job: 'guard', name: '全体防御', type: 'guard', target: 'allies', max: 5, value: lv(.28, .06), cost: lv(6, .75), desc: '次に自分の番が来るまで、味方全員が受けるダメージを軽減します。' },
  ward: { job: 'guard', name: '守りの加護', type: 'buff', target: 'ally', max: 5, mods: { aegis: lv(.75, -.04) }, turns: 4, cost: lv(5, .5), req: { cover: 2 }, desc: '味方1人の防御力を上昇させ、受けるダメージを軽減します。' },
  spellward: { job: 'guard', name: '退魔の盾', type: 'passive', max: 5, value: lv(.06, .04), req: { cover: 1 }, desc: '味方全員が受ける術のダメージを軽減します。' },
  prayer: { job: 'guard', name: '癒しの祈り', type: 'buff', target: 'allies', max: 5, mods: { regen: lv(.04, .01) }, turns: 4, cost: lv(12, 1), req: { ward: 2 }, desc: '味方全員のHPを、ターンごとに回復します。' },
  oath: { job: 'guard', name: '守護の誓い', type: 'passive', max: 5, value: lv(.12, .05), req: { spellward: 2 }, desc: 'HPが半分以下の味方が受けるダメージを軽減します。' },
  fortress: { job: 'guard', name: '城塞の陣', type: 'guard', target: 'allies', max: 5, value: lv(.5, .04), safe: true, cost: lv(16, 1.5), req: { prayer: 2, oath: 1 }, desc: '次に自分の番が来るまで、味方全員が受けるダメージを大幅に軽減し、状態異常を防ぎます。' },
  sanctuary: { job: 'guard', name: '聖樹の大盾', type: 'buff', target: 'allies', max: 3, mods: { veil: lv(1, 0), aegis: lv(.85, -.07) }, turns: 3, cost: lv(30, 2), req: { fortress: 3 }, desc: '味方全員への攻撃を、1人につき1回ずつ完全に防ぎます。さらに、防御力を上昇させます。' },
  flashshield: { job: 'guard', name: '聖光の盾', type: 'phys', target: 'foe', elem: 'light', max: 5, power: lv(1.6, .16), ail: { blind: lv(.45, .07) }, cost: lv(8, .75), req: { prayer: 1 }, desc: '盾から光を放ち、敵1体に光ダメージを与えます。一定の確率で暗闇にします。' },
  purelight: { job: 'guard', name: '浄化の光陣', type: 'buff', target: 'allies', elem: 'light', max: 5, mods: { regen: lv(.05, .01), aegis: lv(.9, -.02) }, turns: 3, cure: true, cost: lv(20, 1.5), req: { flashshield: 2 }, desc: '味方全員の状態異常を治療します。さらに、防御力を上昇させ、HPをターンごとに回復します。' },
  yggward: { job: 'guard', name: '世界樹の守護', type: 'buff', target: 'allies', max: 3, mods: { veil: lv(2, 0), aegis: lv(.72, -.06), regen: lv(.05, .015) }, turns: 4, cost: lv(54, 4), req: { sanctuary: 2, purelight: 2 }, desc: '味方全員への攻撃を、1人につき2回ずつ完全に防ぎます。さらに、防御力を上昇させ、HPをターンごとに回復します。' },
  // 不動：攻撃を引き受け、反撃する
  taunt: { job: 'guard', name: '挑発', type: 'taunt', target: 'self', max: 3, turns: lv(3, 1), cost: lv(3, 0), desc: '数ターンの間、敵の攻撃を自分に引き付けます。' },
  counter: { job: 'guard', name: '反撃', type: 'passive', max: 5, value: lv(.2, .08), req: { taunt: 1 }, desc: '敵の物理攻撃の対象となった際に、一定の確率で反撃します。' },
  endure: { job: 'guard', name: '不屈', type: 'passive', max: 3, value: lv(.5, .25), req: { taunt: 1 }, desc: '戦闘ごとに1回、戦闘不能になる攻撃を一定の確率で耐えます。' },
  revenge: { job: 'guard', name: '報復の鎚', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.25, .13), vengeance: lv(.8, .1), cost: lv(8, .75), req: { counter: 2 }, desc: '敵1体に打撃ダメージを与えます。自分のHPが減少しているほど、威力が上昇します。' },
  resolve: { job: 'guard', name: '不動心', type: 'passive', max: 5, value: lv(.08, .05), req: { endure: 1 }, desc: '挑発の効果中に受けるダメージを、さらに軽減します。' },
  diamond: { job: 'guard', name: '金剛の構え', type: 'buff', target: 'self', max: 3, mods: { aegis: lv(.7, -.06), counter: lv(1, 0) }, turns: 3, taunt: 3, cost: lv(15, 1), req: { revenge: 2, resolve: 2 }, desc: '敵の攻撃を自分に引き付け、防御力を上昇させます。物理攻撃を受けた際は、必ず反撃します。' },
  titan: { job: 'guard', name: '巨神の裁き', type: 'phys', target: 'foes', elem: 'bash', max: 3, power: lv(2.1, .3), vengeance: lv(.5, .1), ail: { stun: lv(.35, .1) }, cost: lv(28, 4), req: { diamond: 2 }, desc: '巨神の拳を呼び、敵全体に絶大な打撃ダメージを与えます。自分のHPが減少しているほど、威力が上昇します。' },
  spikes: { job: 'guard', name: '返し棘', type: 'buff', target: 'self', max: 5, mods: { thorn: lv(.5, .12) }, turns: 4, cost: lv(7, .5), req: { revenge: 1 }, desc: '受けた物理攻撃のダメージの一部を、敵に反射します。' },
  vitality: { job: 'guard', name: '大地の鼓動', type: 'passive', max: 5, fx: { regen: lv(1.5, .7) }, req: { spikes: 2 }, desc: '自分のHPを、ターンごとに回復します。' },
  atlas: { job: 'guard', name: '大地の化身', type: 'buff', target: 'self', elem: 'earth', max: 3, mods: { aegis: lv(.5, -.06), might: lv(1.6, .15), counter: lv(1, 0), regen: lv(.08, .02) }, turns: 4, taunt: 4, cost: lv(46, 4), req: { titan: 2, vitality: 2 }, desc: '敵の攻撃を自分に引き付け、防御力を大幅に、攻撃力を中程度上昇させます。物理攻撃を受けた際は、必ず反撃します。' },
  // 破砕：打撃と麻痺
  smash: { job: 'guard', name: '盾打ち', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.4, .15), cost: lv(5, .75), ail: { stun: lv(.3, .07) }, desc: '敵1体に打撃ダメージを与えます。一定の確率で麻痺させます。' },
  armbreak: { job: 'guard', name: '腕砕き', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.25, .12), weaken: { might: lv(.82, -.03) }, turns: 3, cost: lv(6, .75), req: { smash: 2 }, desc: '敵1体に打撃ダメージを与え、攻撃力を低下させます。' },
  macelore: { job: 'guard', name: '鎚の心得', type: 'passive', max: 5, fx: { pbash: lv(6, 4) }, req: { smash: 1 }, desc: '打属性で与えるダメージが増加します。' },
  quake: { job: 'guard', name: '大地割り', type: 'phys', target: 'foes', elem: 'bash', max: 5, power: lv(1.1, .11), cost: lv(11, 1), req: { armbreak: 2 }, desc: '大地から岩を突き上げ、敵全体に打撃ダメージを与えます。' },
  concuss: { job: 'guard', name: '追い崩し', type: 'passive', max: 5, fx: { vstun: lv(15, 8) }, req: { macelore: 2 }, desc: '麻痺している敵に与えるダメージが増加します。' },
  meteor: { job: 'guard', name: '流星鎚', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(2.6, .24), ail: { stun: lv(.4, .06) }, cost: lv(15, 1.5), req: { quake: 2, concuss: 1 }, desc: '天高く跳び、敵1体に大きな打撃ダメージを与えます。一定の確率で麻痺させます。' },
  mountain: { job: 'guard', name: '崩山連撃', type: 'phys', target: 'foe', elem: 'bash', max: 3, hits: 5, power: lv(1.05, .13), weaken: { aegis: lv(1.25, .05) }, turns: 3, cost: lv(30, 4), req: { meteor: 3 }, desc: '敵1体に、打撃ダメージを5回与えます。最後の一撃で、防御力を低下させます。' },
  rockfall: { job: 'guard', name: '岩砕波', type: 'phys', target: 'foes', elem: 'earth', max: 5, power: lv(1.05, .1), weaken: { haste: lv(.8, -.03) }, turns: 3, cost: lv(13, 1), req: { quake: 1 }, desc: '岩の波を走らせ、敵全体に地ダメージを与えます。さらに、「速」を低下させます。' },
  earthlore: { job: 'guard', name: '大地の極意', type: 'passive', max: 5, fx: { pearth: lv(10, 6), pbash: lv(4, 2) }, req: { rockfall: 2 }, desc: '地属性と打属性で与えるダメージが増加します。' },
  cataclysm: { job: 'guard', name: '天変地異', type: 'phys', target: 'foes', elem: 'earth', max: 3, power: lv(4.1, .5), ail: { stun: lv(.4, .1) }, weaken: { aegis: lv(1.25, .05) }, turns: 3, cost: lv(56, 6), req: { mountain: 2, earthlore: 2 }, desc: '巨岩を降らせ、敵全体に絶大な地ダメージを与えます。さらに、防御力を低下させ、一定の確率で麻痺させます。' },

  /* ==== 術師 ==== */
  lore: { job: 'mage', name: '術の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '術で与えるダメージが増加します。' },
  calm: { job: 'mage', name: '瞑想', type: 'passive', max: 5, value: lv(2, 1), desc: '戦闘の終了時に、自分のTPを回復します。' },
  insight: { job: 'mage', name: '看破の術式', type: 'passive', max: 5, value: lv(.08, .06), req: { lore: 3 }, desc: '術を使用する際に、敵の術防御力の一部を無視します。' },
  manafont: { job: 'mage', name: '魔力の泉', type: 'passive', max: 5, fx: { tpp: lv(5, 4) }, req: { calm: 3 }, desc: '最大TPが上昇します。' },
  // 炎術：高い威力と火傷
  fire: { job: 'mage', name: '炎の術', type: 'magic', target: 'foe', elem: 'fire', max: 5, power: lv(1.6, .2), cost: lv(5, .9), desc: '敵1体に、炎ダメージを与えます。' },
  firestorm: { job: 'mage', name: '炎の嵐', type: 'magic', target: 'foes', elem: 'fire', max: 5, power: lv(1, .12), cost: lv(10, 1.25), req: { fire: 2 }, desc: '敵全体に炎ダメージを与えます。' },
  kindling: { job: 'mage', name: '火種', type: 'passive', max: 5, fx: { burn: lv(15, 8) }, req: { fire: 1 }, desc: '炎のスキルを命中させた敵に、一定の確率で火傷を負わせます。' },
  explosion: { job: 'mage', name: '爆炎の術', type: 'magic', target: 'foe', elem: 'fire', max: 5, power: lv(2.5, .28), versus: { ail: 'burn', mul: 1.4 }, cost: lv(15, 1.5), req: { firestorm: 2 }, desc: '炎を炸裂させ、敵1体に大きな炎ダメージを与えます。火傷の敵に対しては、威力が1.4倍になります。' },
  pyre: { job: 'mage', name: '炎の極意', type: 'passive', max: 5, fx: { pfire: lv(8, 5) }, req: { kindling: 2 }, desc: '炎属性で与えるダメージが増加します。' },
  meteorfire: { job: 'mage', name: '流星火', type: 'magic', target: 'foes', elem: 'fire', max: 5, hits: 5, scatter: true, power: lv(1.15, .11), cost: lv(24, 2), req: { explosion: 2, pyre: 2 }, desc: '燃える星を降らせ、無作為に選ばれた敵に炎ダメージを合計5回与えます。' },
  sun: { job: 'mage', name: '灼陽', type: 'magic', target: 'foes', elem: 'fire', max: 3, power: lv(3.2, .45), ail: { burn: lv(.7, .15) }, cost: lv(46, 6), req: { meteorfire: 3 }, desc: '小さな太陽を生み出し、敵全体に絶大な炎ダメージを与えます。高い確率で火傷を負わせます。' },
  embersoul: { job: 'mage', name: '灯火の祝福', type: 'buff', target: 'allies', elem: 'fire', imbue: 'fire', max: 5, mods: { enchant: lv(.24, .05) }, turns: 4, cost: lv(14, 1), req: { explosion: 1 }, desc: '味方全員の物理攻撃に、炎の追加ダメージを付与します。' },
  burnlore: { job: 'mage', name: '延焼の理', type: 'passive', max: 5, fx: { burnmul: lv(20, 12), burn: lv(4, 3) }, req: { embersoul: 2 }, desc: '自分が負わせた火傷のダメージと、火傷の発生率が増加します。' },
  supernova: { job: 'mage', name: '超新星', type: 'magic', target: 'foes', elem: 'fire', max: 3, power: lv(5.4, .7), pierce: .5, cost: lv(84, 9), req: { sun: 2, burnlore: 2 }, desc: '星を爆発させ、敵全体に絶大な炎ダメージを与えます。敵の術防御力の半分を無視します。' },
  // 氷術：敵全体と凍結
  ice: { job: 'mage', name: '氷の術', type: 'magic', target: 'foes', elem: 'ice', max: 5, power: lv(.95, .12), cost: lv(9, 1.25), desc: '敵全体に氷ダメージを与えます。' },
  icelance: { job: 'mage', name: '氷槍の術', type: 'magic', target: 'foe', elem: 'ice', max: 5, power: lv(1.75, .21), cost: lv(6, 1), req: { ice: 1 }, desc: '氷の槍を放ち、敵1体に氷ダメージを与えます。' },
  frost: { job: 'mage', name: '凍気', type: 'passive', max: 5, fx: { freeze: lv(15, 7) }, req: { ice: 1 }, desc: '氷のスキルを命中させた敵を、一定の確率で凍結させます。' },
  icewall: { job: 'mage', name: '氷壁の術', type: 'buff', target: 'allies', elem: 'ice', max: 5, mods: { aegis: lv(.82, -.03) }, turns: 3, cost: lv(14, 1), req: { icelance: 2 }, desc: '味方全員の防御力を上昇させ、受けるダメージを軽減します。' },
  icelore: { job: 'mage', name: '氷の極意', type: 'passive', max: 5, fx: { pice: lv(8, 5) }, req: { frost: 2 }, desc: '氷属性で与えるダメージが増加します。' },
  blizzard: { job: 'mage', name: '吹雪の術', type: 'magic', target: 'foes', elem: 'ice', max: 5, power: lv(1.9, .2), ail: { freeze: lv(.35, .06) }, cost: lv(25, 2), req: { icewall: 1, icelore: 2 }, desc: '吹雪を起こし、敵全体に大きな氷ダメージを与えます。一定の確率で凍結させます。' },
  absolute: { job: 'mage', name: '絶対零度', type: 'magic', target: 'foes', elem: 'ice', max: 3, power: lv(3, .4), versus: { ail: 'freeze', mul: 1.3 }, ail: { freeze: lv(.8, .1) }, cost: lv(46, 6), req: { blizzard: 3 }, desc: '敵全体を氷に閉じ込め、絶大な氷ダメージを与えます。凍結の敵に対しては、威力が1.3倍になります。' },
  waterfall: { job: 'mage', name: '水流の術', type: 'magic', target: 'foes', elem: 'water', max: 5, power: lv(1.2, .13), ail: { wet: lv(.75, .06) }, cost: lv(15, 1.25), req: { icewall: 1 }, desc: '激流を起こし、敵全体に水ダメージを与えます。高い確率で濡れの状態にします。' },
  icicle: { job: 'mage', name: '氷柱落とし', type: 'magic', target: 'foe', elem: 'ice', max: 5, power: lv(2.7, .28), versus: { ail: 'freeze', mul: 1.5 }, cost: lv(22, 2), req: { waterfall: 2 }, desc: '巨大な氷柱を落とし、敵1体に大きな氷ダメージを与えます。凍結の敵に対しては、威力が1.5倍になります。' },
  iceage: { job: 'mage', name: '氷河期', type: 'magic', target: 'foes', elem: 'ice', max: 3, hits: 3, power: lv(1.7, .22), weaken: { haste: lv(.6, -.05) }, turns: 3, ail: { freeze: lv(.4, .1) }, cost: lv(82, 9), req: { absolute: 2, icicle: 2 }, desc: '敵全体に、氷ダメージを3回ずつ与えます。さらに、「速」を大きく低下させ、一定の確率で凍結させます。' },
  // 雷術：単体への威力と速さ
  volt: { job: 'mage', name: '雷の術', type: 'magic', target: 'foe', elem: 'volt', max: 5, power: lv(1.95, .24), cost: lv(8, 1.25), desc: '敵1体に、強力な雷ダメージを与えます。' },
  chain: { job: 'mage', name: '連鎖雷', type: 'magic', target: 'foe', elem: 'volt', max: 5, chain: 3, power: lv(1.1, .12), cost: lv(10, 1.25), req: { volt: 2 }, desc: '敵1体に雷ダメージを与えます。その後、別の敵へ2回まで連鎖します。' },
  amp: { job: 'mage', name: '帯電', type: 'passive', max: 5, fx: { shock: lv(8, 5) }, req: { volt: 1 }, desc: '雷のスキルを命中させた敵を、一定の確率で麻痺させます。' },
  haste: { job: 'mage', name: '迅雷の加護', type: 'buff', target: 'allies', elem: 'volt', max: 5, mods: { haste: lv(1.2, .05) }, turns: 4, cost: lv(13, 1), req: { chain: 2 }, desc: '味方全員の「速」を上昇させます。' },
  voltlore: { job: 'mage', name: '雷の極意', type: 'passive', max: 5, fx: { pvolt: lv(8, 5) }, req: { amp: 2 }, desc: '雷属性で与えるダメージが増加します。' },
  barrage: { job: 'mage', name: '万雷', type: 'magic', target: 'foes', elem: 'volt', max: 5, hits: 7, scatter: true, power: lv(.95, .09), cost: lv(26, 2), req: { haste: 1, voltlore: 2 }, desc: '雷雲を呼び、無作為に選ばれた敵に雷ダメージを合計7回与えます。' },
  thor: { job: 'mage', name: '神鳴', type: 'magic', target: 'foe', elem: 'volt', max: 3, power: lv(6, .8), pierce: .5, ail: { stun: lv(.5, .15) }, cost: lv(46, 6), req: { barrage: 3 }, desc: '雷の龍を落とし、敵1体に絶大な雷ダメージを与えます。術防御力の半分を無視し、高い確率で麻痺させます。' },
  magnet: { job: 'mage', name: '磁雷の枷', type: 'magic', target: 'foe', elem: 'volt', max: 5, power: lv(1.7, .18), weaken: { haste: lv(.75, -.03), aegis: lv(1.15, .03) }, turns: 3, cost: lv(13, 1.25), req: { haste: 1 }, desc: '雷の輪で縛り、敵1体に雷ダメージを与えます。さらに、「速」と防御力を低下させます。' },
  overload: { job: 'mage', name: '魔力充填', type: 'buff', target: 'self', elem: 'volt', max: 3, mods: { surge: lv(2, .2) }, cost: lv(12, 2), req: { magnet: 2 }, desc: '次に使用する術の威力を、大幅に高めます。' },
  ragebolt: { job: 'mage', name: '雷神招来', type: 'magic', target: 'foes', elem: 'volt', max: 3, hits: 4, power: lv(1.45, .19), pierce: .5, ail: { stun: lv(.25, .07) }, cost: lv(86, 9), req: { thor: 2, overload: 1 }, desc: '雷神を呼び、敵全体に雷ダメージを4回ずつ与えます。術防御力の半分を無視し、一定の確率で麻痺させます。' },

  /* ==== 薬師 ==== */
  care: { job: 'healer', name: '戦後の手当て', type: 'passive', max: 5, value: lv(.02, .015), desc: '戦闘の終了時に、味方全員のHPを少し回復します。' },
  mind: { job: 'healer', name: '深い集中', type: 'passive', max: 5, fx: { tpp: lv(5, 4) }, desc: '最大TPが上昇します。' },
  prelude: { job: 'healer', name: '朝露の備え', type: 'passive', max: 5, value: lv(.03, .01), req: { care: 3 }, desc: '戦闘の開始から3ターンの間、味方全員のHPをターンごとに回復します。' },
  antibody: { job: 'healer', name: '抗体', type: 'passive', max: 5, fx: { ward: lv(10, 8) }, req: { mind: 3 }, desc: '状態異常を、一定の確率で防ぎます。' },
  // 治癒：回復と復帰
  heal: { job: 'healer', name: '手当て', type: 'heal', target: 'ally', max: 5, power: lv(1.3, .25), cost: lv(5, .75), field: true, desc: '味方1人のHPを回復します。' },
  healall: { job: 'healer', name: '広域治療', type: 'heal', target: 'allies', max: 5, power: lv(.85, .15), cost: lv(12, 1.5), req: { heal: 3 }, field: true, desc: '味方全員のHPを回復します。' },
  revive: { job: 'healer', name: '蘇生術', type: 'revive', target: 'dead', max: 3, value: lv(.25, .25), cost: lv(12, 0), req: { heal: 2 }, field: true, desc: '戦闘不能の味方1人を復帰させます。' },
  purify: { job: 'healer', name: '清めの香', type: 'heal', target: 'allies', max: 5, power: lv(.5, .08), cure: true, cost: lv(12, 1), req: { healall: 2 }, field: true, desc: '味方全員の状態異常を治療し、HPを少し回復します。' },
  grace: { job: 'healer', name: '癒しの極意', type: 'passive', max: 5, fx: { pheal: lv(8, 5) }, req: { revive: 1 }, desc: 'スキルによるHPの回復量が増加します。' },
  rain: { job: 'healer', name: '恵みの雨', type: 'heal', target: 'allies', max: 5, power: lv(1.5, .18), mods: { regen: lv(.04, .008) }, turns: 3, cost: lv(24, 2), req: { purify: 2, grace: 2 }, field: true, desc: '味方全員のHPを大きく回復します。その後も、HPをターンごとに回復します。' },
  miracle: { job: 'healer', name: '世界樹の雫', type: 'miracle', target: 'allies', max: 3, power: lv(3, .6), value: lv(.5, .25), cost: lv(44, 5), req: { rain: 3 }, field: true, desc: '戦闘不能の者を含む味方全員のHPを回復し、状態異常を治療します。' },
  judgment: { job: 'healer', name: '清めの光', type: 'magic', target: 'foe', elem: 'light', max: 5, power: lv(2, .22), ail: { blind: lv(.4, .07) }, cost: lv(10, 1), req: { purify: 1 }, desc: '天から光を降ろし、敵1体に光ダメージを与えます。一定の確率で暗闇にします。' },
  bloomveil: { job: 'healer', name: '花冠の守り', type: 'buff', target: 'ally', max: 5, mods: { veil: lv(1, 0), regen: lv(.08, .015) }, turns: 3, cost: lv(14, 1), req: { judgment: 2 }, desc: '味方1人への攻撃を、1回だけ完全に防ぎます。さらに、HPをターンごとに回復します。' },
  genesis: { job: 'healer', name: '創世の息吹', type: 'miracle', target: 'allies', max: 3, power: lv(5, .8), value: lv(1, 0), mods: { aegis: lv(.8, -.05), regen: lv(.08, .02) }, turns: 4, cost: lv(80, 8), req: { miracle: 2, bloomveil: 2 }, field: true, desc: '戦闘不能の者を含む味方全員を完全に回復し、状態異常を治療します。さらに、防御力を上昇させ、HPをターンごとに回復します。' },
  // 毒薬：毒と弱体
  venom: { job: 'healer', name: '毒薬瓶', type: 'magic', target: 'foe', elem: 'bash', max: 5, power: lv(.9, .1), cost: lv(5, .5), ail: { poison: lv(.6, .08) }, desc: '敵1体にダメージを与えます。一定の確率で毒にします。' },
  miasma: { job: 'healer', name: '毒霧', type: 'magic', target: 'foes', elem: 'bash', max: 5, power: lv(.45, .06), ail: { poison: lv(.55, .07) }, cost: lv(10, 1), req: { venom: 2 }, desc: '敵全体にダメージを与えます。一定の確率で毒にします。' },
  toxin: { job: 'healer', name: '毒の知識', type: 'passive', max: 5, fx: { toxin: lv(20, 12) }, req: { venom: 1 }, desc: '敵が毒によって受けるダメージが増加します。' },
  acid: { job: 'healer', name: '溶解薬', type: 'magic', target: 'foe', elem: 'bash', max: 5, power: lv(1.5, .16), weaken: { aegis: lv(1.25, .03) }, turns: 3, cost: lv(10, 1), req: { miasma: 2 }, desc: '敵1体にダメージを与え、防御力を低下させます。' },
  venomlore: { job: 'healer', name: '蝕みの極意', type: 'passive', max: 5, fx: { vpoison: lv(12, 7) }, req: { toxin: 2 }, desc: '毒の敵に与えるダメージが増加します。' },
  plague: { job: 'healer', name: '死毒の霧', type: 'magic', target: 'foes', elem: 'bash', max: 5, power: lv(1.5, .16), ail: { poison: lv(.7, .07) }, versus: { ail: 'poison', mul: 1.4 }, cost: lv(23, 2), req: { acid: 2, venomlore: 2 }, desc: '敵全体に大きなダメージを与えます。毒の敵に対しては、威力が1.4倍になります。' },
  nether: { job: 'healer', name: '冥府の花', type: 'magic', target: 'foes', elem: 'bash', max: 3, power: lv(2.3, .35), versus: { ail: 'poison', mul: 1.5 }, drain: lv(.3, .1), cost: lv(44, 5), req: { plague: 3 }, desc: '敵全体に絶大なダメージを与え、その一部で味方全員のHPを回復します。毒の敵に対しては、威力が1.5倍になります。' },
  hexflask: { job: 'healer', name: '呪詛の小瓶', type: 'magic', target: 'foe', elem: 'dark', max: 5, power: lv(1.7, .18), ail: { curse: lv(.6, .08) }, cost: lv(11, 1), req: { acid: 1 }, desc: '呪いを封じた小瓶を投げ、敵1体に闇ダメージを与えます。一定の確率で呪いの状態にします。' },
  outbreak: { job: 'healer', name: '病魔の宴', type: 'magic', target: 'foes', elem: 'dark', max: 5, power: lv(1.4, .15), perail: lv(.35, .05), cost: lv(22, 2), req: { hexflask: 2 }, desc: '敵全体に闇ダメージを与えます。敵がかかっている状態異常の種類が多いほど、威力が上昇します。' },
  pandora: { job: 'healer', name: 'パンドラの小瓶', type: 'magic', target: 'foes', elem: 'dark', max: 3, power: lv(3.3, .45), ail: { poison: lv(.9, .05), curse: lv(.6, .1), blind: lv(.6, .1), bleed: lv(.6, .1) }, cost: lv(82, 9), req: { nether: 2, outbreak: 2 }, desc: '災いを封じた小瓶を開き、敵全体に絶大な闇ダメージを与えます。毒、呪い、暗闇、裂傷を、それぞれ一定の確率で与えます。' },
  // 霊薬：味方の強化
  cheer: { job: 'healer', name: '鼓舞の香', type: 'buff', target: 'allies', max: 5, mods: { might: lv(1.12, .03) }, turns: 3, cost: lv(9, .75), desc: '味方全員の攻撃と術の威力を上昇させます。' },
  swiftherb: { job: 'healer', name: '俊足の薬', type: 'buff', target: 'ally', max: 5, mods: { haste: lv(1.35, .08) }, turns: 4, cost: lv(4, .5), req: { cheer: 1 }, desc: '味方1人の「速」を大きく上昇させます。' },
  brewing: { job: 'healer', name: '調合の心得', type: 'passive', max: 5, value: lv(.15, .1), req: { cheer: 1 }, desc: '戦闘中に自分が使用するアイテムの回復量が増加します。' },
  vigor: { job: 'healer', name: '活力の薬', type: 'tp', target: 'ally', other: true, max: 5, power: lv(10, 4), cost: lv(10, 1), req: { swiftherb: 2 }, desc: '自分以外の味方1人のTPを回復します。' },
  lasting: { job: 'healer', name: '残り香', type: 'passive', max: 2, value: lv(1, 1), req: { brewing: 2 }, desc: '自分が味方に与えた強化の効果が、長く続きます。' },
  awaken: { job: 'healer', name: '覚醒の霊薬', type: 'buff', target: 'ally', max: 5, mods: { might: lv(1.4, .05), haste: lv(1.3, .05), crit: lv(20, 5) }, turns: 4, cost: lv(18, 1.5), req: { vigor: 2, lasting: 1 }, desc: '味方1人の威力、「速」、会心率を上昇させます。' },
  utopia: { job: 'healer', name: '桃源の香炉', type: 'buff', target: 'allies', max: 3, mods: { might: lv(1.3, .06), aegis: lv(.75, -.05), haste: lv(1.25, .05), regen: lv(.05, .015) }, turns: 5, cost: lv(42, 4), req: { awaken: 3 }, desc: '味方全員の威力、防御力、「速」を上昇させ、HPをターンごとに回復します。' },
  focusherb: { job: 'healer', name: '明鏡の薬', type: 'buff', target: 'ally', max: 5, mods: { crit: lv(18, 4), evade: lv(.15, .03) }, turns: 4, cost: lv(8, .5), req: { vigor: 1 }, desc: '味方1人の会心率と回避率を上昇させます。' },
  hourglass: { job: 'healer', name: '時の砂時計', type: 'again', target: 'ally', other: true, max: 3, cost: lv(36, -5), req: { focusherb: 2 }, desc: '自分以外の味方1人が、直ちにもう一度行動できます。1人につき、1ターンに1回だけ有効です。' },
  ambrosia: { job: 'healer', name: '神々の美酒', type: 'buff', target: 'allies', max: 3, mods: { might: lv(1.45, .08), crit: lv(20, 5), haste: lv(1.3, .05), aegis: lv(.8, -.05) }, turns: 5, tpall: lv(15, 10), cost: lv(76, 6), req: { utopia: 2, hourglass: 1 }, desc: '味方全員の威力、会心率、「速」、防御力を上昇させ、自分以外のTPを回復します。' },
  ...MORE,
  ...REAR_SKILLS,
  ...FUSE_SKILLS,
};

/* ---- スキルツリー ---- */
/** 系統。ids は、根元から順に [初級, 初級（左）, 初級（右）, 中級（左）, 中級（右）, 中級（中央）, 上級（左）, 上級（右）, 奥義, 秘奥義] */
export const PATHS = {
  swordsman: [
    { name: '剛剣', color: '#f2b84c', leaf: 'gold', text: '一撃の威力を極める道', ids: ['power', 'guardbreak', 'vital', 'charge', 'deathblow', 'rend', 'cleave', 'bossbane', 'heaven', 'voidblade'] },
    { name: '疾風', color: '#6fe0c0', leaf: 'wind', text: '手数と速さを極める道', ids: ['twinslash', 'whirl', 'chase', 'swallow', 'swift', 'windblade', 'blossom', 'windlore', 'shadowless', 'tempest'] },
    { name: '炎剣', color: '#ff7a3c', leaf: 'fire', text: '炎と火傷を操る道', ids: ['flame', 'flamewave', 'ember', 'aura', 'blaze', 'flamespin', 'phoenix', 'scorch', 'inferno', 'ragnarok'] },
  ],
  guard: [
    { name: '守護', color: '#7ca8ff', leaf: 'sky', text: '味方全員を守り抜く道', ids: ['cover', 'ward', 'spellward', 'prayer', 'oath', 'flashshield', 'fortress', 'purelight', 'sanctuary', 'yggward'] },
    { name: '不動', color: '#f2b84c', leaf: 'gold', text: '攻撃を引き受け、反撃する道', ids: ['taunt', 'counter', 'endure', 'revenge', 'resolve', 'spikes', 'diamond', 'vitality', 'titan', 'atlas'] },
    { name: '破砕', color: '#ff8c64', leaf: 'fire', text: '打撃と麻痺で圧倒する道', ids: ['smash', 'armbreak', 'macelore', 'quake', 'concuss', 'rockfall', 'meteor', 'earthlore', 'mountain', 'cataclysm'] },
  ],
  mage: [
    { name: '炎術', color: '#ff7a3c', leaf: 'fire', text: '高い威力と火傷を操る道', ids: ['fire', 'firestorm', 'kindling', 'explosion', 'pyre', 'embersoul', 'meteorfire', 'burnlore', 'sun', 'supernova'] },
    { name: '氷術', color: '#7cd0ff', leaf: 'ice', text: '敵全体を凍てつかせる道', ids: ['ice', 'icelance', 'frost', 'icewall', 'icelore', 'waterfall', 'blizzard', 'icicle', 'absolute', 'iceage'] },
    { name: '雷術', color: '#c49aff', leaf: 'volt', text: '雷の威力と速さを操る道', ids: ['volt', 'chain', 'amp', 'haste', 'voltlore', 'magnet', 'barrage', 'overload', 'thor', 'ragebolt'] },
  ],
  healer: [
    { name: '治癒', color: '#8fe06a', leaf: 'wind', text: '仲間の命をつなぐ道', ids: ['heal', 'healall', 'revive', 'purify', 'grace', 'judgment', 'rain', 'bloomveil', 'miracle', 'genesis'] },
    { name: '毒薬', color: '#c878f0', leaf: 'volt', text: '毒と酸で敵を蝕む道', ids: ['venom', 'miasma', 'toxin', 'acid', 'venomlore', 'hexflask', 'plague', 'outbreak', 'nether', 'pandora'] },
    { name: '霊薬', color: '#ff9cc0', leaf: 'pink', text: '仲間の力を引き出す道', ids: ['cheer', 'swiftherb', 'brewing', 'vigor', 'lasting', 'focusherb', 'awaken', 'hourglass', 'utopia', 'ambrosia'] },
  ],
  ...MORE_PATHS,
};
/** 系統に属さない、職業共通のスキル。[初級（左）, 初級（右）, 中級（左）, 中級（右）]。系統の間に配置する */
export const COMMON = {
  swordsman: ['blade', 'footwork', 'zeal', 'parry'], guard: ['armor', 'stamina', 'bastion', 'sturdy'], mage: ['lore', 'calm', 'insight', 'manafont'], healer: ['care', 'mind', 'prelude', 'antibody'], ...MORE_COMMON,
};
const TIER_OF = [1, 1, 1, 2, 2, 2, 3, 3, 4, 5];
for (const job in PATHS) { PATHS[job].forEach((p, n) => p.ids.forEach((id, i) => { SKILLS[id].tier = TIER_OF[i]; SKILLS[id].path = n; })); COMMON[job].forEach((id, i) => { SKILLS[id].tier = i < 2 ? 1 : 2; SKILLS[id].path = -1; }); }
for (const id in REAR_SKILLS) { SKILLS[id].tier ||= 1; SKILLS[id].path = -2; }
for (const id in FUSE_SKILLS) { SKILLS[id].tier = Math.max(...SKILLS[id].fuse.map((k) => SKILLS[k].tier)); SKILLS[id].path = -3; }
/** 職業のスキル。合体技は含まない */
export const skillsOf = (job) => Object.keys(SKILLS).filter((k) => SKILLS[k].job === job && !SKILLS[k].fuse);
/** 職業の合体技 */
export const fusesOf = (job) => Object.keys(FUSE_SKILLS).filter((k) => SKILLS[k].job === job);
