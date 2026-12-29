// 後衛スキル。後衛にいる間、または後衛から前に出た際に、自動で効果を発揮する。項目の意味は skills.js の冒頭も参照
import { lv } from './skill-kit.js';

/**
 * rear: 効果の種類
 *   follow = 前の味方の攻撃に続く追撃（rate の確率）, turn = ターンの開始時の行動, enter = 前に出た番の強化, swap = 交代して前に出た味方への効果,
 *   mate   = 前の味方が常に受ける効果, aura = 前衛の全員が受ける効果（同じ効果は、最も大きい値だけを適用する）, rest = 後衛での回復の強化,
 *   save   = 前の味方の戦闘不能の防止, avenge = 前の味方が戦闘不能になった際の反撃, kill = 前衛が敵を倒した際の効果, spirit = 自分の召喚獣の強化
 * act: turn の行動（shot=射撃, cast=術, heal=回復, cure=治療, tp=TPの回復, spirit=精霊の術, gaze=最もHPの少ない敵への術）
 * 数値の項目は、すべて習得レベルに応じた関数。physp、magicp などの割合は、0.1 が10%を表す
 */
const rear = (job, name, kind, max, o, desc) => ({ job, name, type: 'rear', rear: kind, max, ...o, desc });

export const REAR_SKILLS = {
  /* ==== 剣士 ==== */
  assist: rear('swordsman', '助太刀', 'follow', 5, { elem: 'cut', rate: lv(.4, .1), power: lv(.7, .1) }, '前の味方が攻撃した際に、一定の確率で駆けつけ、同じ敵に斬撃の追撃を加えます。'),
  iaido: rear('swordsman', '居合の備え', 'enter', 5, { physp: lv(.16, .06), critp: lv(5, 3), tier: 1 }, '後衛から前に出た番に行う物理攻撃の威力と会心率が上昇します。'),
  warcry: rear('swordsman', '闘気の鼓舞', 'aura', 5, { physp: lv(.04, .02), tier: 2 }, '前衛の全員が、物理攻撃で与えるダメージが増加します。'),
  avenge: rear('swordsman', '仇討ち', 'avenge', 3, { elem: 'cut', power: lv(1.5, .5), bpup: lv(1, 1), tier: 3 }, '前の味方が戦闘不能になると、ただちに前へ出て、倒した敵に斬撃の反撃を加えます。同時に、BPを得ます。'),

  /* ==== 盾兵 ==== */
  rearward: rear('guard', '後詰めの盾', 'mate', 5, { cutp: lv(.06, .03), tier: 1 }, '前の味方が受けるダメージが減少します。'),
  handover: rear('guard', '引き継ぐ守り', 'swap', 5, { aegisp: lv(.1, .04), turns: 2, tier: 1 }, '自分と交代して前に出た味方が受けるダメージを、一定の期間、減少させます。'),
  rearguard: rear('guard', '殿の備え', 'enter', 5, { cutp: lv(.12, .05), lure: true, tier: 2 }, '後衛から前に出たターンは、敵の注意を引きつけます。さらに、受けるダメージが減少します。'),
  aegisvow: rear('guard', '庇護の誓い', 'save', 3, { times: lv(1, 1), tier: 3 }, '前の味方が戦闘不能になる攻撃を受けた際に、代わりに受け止め、HPを1残します。使用回数は、戦闘ごとに回復します。'),

  /* ==== 術師 ==== */
  backcast: rear('mage', '後方詠唱', 'turn', 5, { act: 'cast', power: lv(.6, .12), tier: 1 }, 'ターンの開始時に、敵1体の弱点に合わせた術（炎、氷、雷）を放ちます。'),
  circulate: rear('mage', '魔力循環', 'turn', 5, { act: 'tp', tpp: lv(.02, .008), tier: 1 }, 'ターンの開始時に、前衛の全員のTPを回復します。'),
  spellaid: rear('mage', '術式支援', 'aura', 5, { magicp: lv(.04, .02), tier: 2 }, '前衛の全員が、術で与えるダメージが増加します。'),
  accumulate: rear('mage', '魔力蓄積', 'enter', 5, { magicp: lv(.1, .04), stack: 3, tier: 3 }, '後衛にいる間、魔力を蓄えます。後衛から前に出た番に行う術の威力が、蓄えたターン数（最大3）に応じて上昇します。'),

  /* ==== 薬師 ==== */
  backheal: rear('healer', '後方治療', 'turn', 5, { act: 'heal', power: lv(.5, .14), tier: 1 }, 'ターンの開始時に、最も傷ついた前衛の味方1人のHPを回復します。'),
  lifehand: rear('healer', '命の引き継ぎ', 'swap', 5, { hpp: lv(.08, .03), both: true, tier: 1 }, '交代した際に、前に出た味方と、後衛に下がった味方のHPを回復します。'),
  purifier: rear('healer', '浄化の祈り', 'turn', 5, { act: 'cure', rate: lv(.35, .13), tier: 2 }, 'ターンの開始時に、一定の確率で、前衛の味方1人の状態異常を治療します。'),
  blessing: rear('healer', '祈りの加護', 'rest', 5, { hpp: lv(.02, .01), tpp: lv(.01, .005), tier: 3 }, '後衛の全員が、ターンごとに回復するHPとTPの量が増加します。'),

  /* ==== アーチャー ==== */
  coverfire: rear('archer', '援護射撃', 'turn', 5, { act: 'shot', elem: 'stab', power: lv(.5, .04), shots: (n) => (n >= 5 ? 3 : n >= 3 ? 2 : 1), tier: 1 }, 'ターンの開始時に、必ず援護の矢を放ちます。前の味方が直前に攻撃した敵を、優先して狙います。'),
  linkshot: rear('archer', '連携の矢', 'follow', 5, { elem: 'stab', rate: lv(.4, .1), power: lv(.55, .09), tier: 1 }, '前の味方が攻撃した際に、一定の確率で、同じ敵に矢の追撃を加えます。'),
  deadeye: rear('archer', '狙撃の構え', 'enter', 5, { physp: lv(.1, .05), critp: lv(14, 6), tier: 2 }, '後衛から前に出た番に行う物理攻撃の威力と会心率が上昇します。会心率が大きく上昇します。'),
  sunder: rear('archer', '崩しの号令', 'aura', 5, { pryp: lv(.06, .035), tier: 3 }, '前衛の攻撃が弱点を突いた際に、一定の確率で、敵のシールドをさらに1減らします。'),

  /* ==== サモナー ==== */
  sprite: rear('summoner', '精霊の遣い', 'turn', 5, { act: 'spirit', power: lv(.6, .12), tier: 1 }, 'ターンの開始時に、小さな精霊を遣わし、敵1体に魔法のダメージを与えます。属性は、精霊によって異なります。'),
  farpact: rear('summoner', '遠隔の契約', 'spirit', 5, { spiritp: lv(.1, .05), tier: 1 }, '後衛にいる間、自分が呼び出した召喚獣の与えるダメージと回復量が増加します。'),
  omen: rear('summoner', '召喚の前触れ', 'enter', 5, { magicp: lv(.12, .05), backtp: lv(.2, .08), tier: 2 }, '後衛から前に出た番に使用する術と召喚の威力が上昇します。さらに、消費したTPの一部が戻ります。'),
  longpact: rear('summoner', '延命の契約', 'spirit', 5, { stay: lv(.2, .1), tier: 3 }, '後衛にいる間、自分が呼び出した召喚獣がとどまる期間が、一定の確率で減少しません。'),

  /* ==== 双剣士 ==== */
  shadowrun: rear('dual', '影走りの追撃', 'follow', 5, { elem: 'cut', rate: lv(.4, .1), power: lv(.34, .055), shots: () => 2, tier: 1 }, '前の味方が攻撃した際に、一定の確率で影から駆け抜け、同じ敵に2連の斬撃を加えます。'),
  entryblade: rear('dual', '入れ替わりの刃', 'enter', 5, { elem: 'cut', power: lv(.55, .1), shots: () => 2, tier: 1 }, '交代して前に出た瞬間に、敵1体に2連の斬撃を与えます。1回の番に1度だけ発動します。'),
  distance: rear('dual', '間合いの見極め', 'mate', 5, { evadep: lv(.04, .02), tier: 2 }, '前の味方の回避率が上昇します。'),
  tempo: rear('dual', '手数の蓄え', 'rest', 5, { bpp: lv(.15, .08), own: true, tier: 3 }, '後衛にいる間、ターンの開始時に、一定の確率でBPをさらに1得ます。'),

  /* ==== リーパー ==== */
  deathgaze: rear('reaper', '死神の眼差し', 'turn', 5, { act: 'gaze', elem: 'dark', power: lv(.55, .1), ail: { curse: lv(.1, .05) }, tier: 1 }, 'ターンの開始時に、残りのHPの割合が最も低い敵1体に、闇のダメージを与えます。一定の確率で、呪いも与えます。'),
  reapgift: rear('reaper', '魂の分け前', 'kill', 5, { hpp: lv(.06, .03), bpup: () => 1, tier: 1 }, '前衛が敵を倒すと、自分と前の味方のHPを回復します。さらに、自分のBPを1得ます。'),
  duskstep: rear('reaper', '宵闇の忍び', 'enter', 5, { critp: lv(8, 4), brokenp: lv(.15, .07), tier: 2 }, '後衛から前に出た番に行う攻撃の会心率が上昇します。ブレイク中の敵に対しては、威力も上昇します。'),
  deathmark: rear('reaper', '弱者の刻印', 'aura', 5, { ailp: lv(.05, .03), tier: 3 }, '前衛の全員が、状態異常またはブレイク中の敵に与えるダメージが増加します。'),
};
export const REAR = Object.fromEntries(['swordsman', 'guard', 'mage', 'healer', 'archer', 'summoner', 'dual', 'reaper'].map((job) => [job, Object.keys(REAR_SKILLS).filter((id) => REAR_SKILLS[id].job === job)]));
/** 数値の項目の表示名。[表示名, 書式]。書式は p=割合、x=威力、n=数、c=会心率 */
export const REAR_TEXT = {
  rate: ['発動率', 'p'], power: ['威力', 'x'], shots: ['攻撃回数', 'n'], physp: ['物理の威力', '+p'], magicp: ['術の威力', '+p'], critp: ['会心率', '+n%'], brokenp: ['ブレイク中の敵への威力', '+p'], ailp: ['弱った敵への威力', '+p'],
  cutp: ['受けるダメージ', '-p'], aegisp: ['受けるダメージ', '-p'], evadep: ['回避率', '+p'], hpp: ['HPの回復', 'p'], tpp: ['TPの回復', 'p'], bpp: ['BPの追加', 'p'], bpup: ['BPの獲得', 'n'], pryp: ['シールドの追加減少', 'p'], times: ['使用回数', 'n'], spiritp: ['召喚獣の威力', '+p'], stay: ['期間を維持する確率', 'p'], backtp: ['TPの返還', 'p'],
};
