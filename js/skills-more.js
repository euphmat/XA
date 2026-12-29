// アーチャー、サモナー、双剣士、リーパーのスキルとスキルツリー。項目の意味は skills.js の冒頭を参照
import { lv } from './skill-kit.js';

const hit = (type) => (job, name, target, elem, max, power, cost, desc, o = {}) => ({ job, name, type, target, elem, max, power: lv(...power), cost: lv(...cost), ...o, desc });
const P = hit('phys'), M = hit('magic');
const own = (job, name, max, o, desc) => ({ job, name, type: 'passive', max, ...o, desc });
const aid = (job, name, type, target, max, cost, o, desc) => ({ job, name, type, target, max, cost: lv(...cost), ...o, desc });
/** 召喚。呼び出した直後の行動と、とどまっている間の毎ターンの行動の両方を表す。spirit は spirits.js の id */
const call = (name, target, elem, max, power, cost, turns, o, desc) => ({ job: 'summoner', name, type: 'summon', target, elem, max, power: lv(...power), cost: lv(...cost), turns, ...o, desc });

export const MORE = {
  /* ==== アーチャー ==== */
  fletch: own('archer', '矢の心得', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増加します。'),
  eagle: own('archer', '鷹の目', 5, { fx: { crit: lv(4, 3) } }, '会心の発生率が上昇します。'),
  windstep: own('archer', '軽やかな足取り', 5, { fx: { agip: lv(4, 3), evade: lv(2, 1) }, req: { fletch: 3 } }, '「速」と回避率が上昇します。'),
  quiver: own('archer', '矢筒の備え', 5, { fx: { costp: lv(4, 3) }, req: { eagle: 3 } }, 'スキルで消費するTPを軽減します。'),
  // 狙撃：1体への一撃と会心
  aimshot: P('archer', '狙い撃ち', 'foe', 'stab', 5, [1.65, .17], [4, .75], '狙いを定め、敵1体に突ダメージを与えます。会心が発生しやすくなります。', { crit: 15 }),
  pierceshot: P('archer', '貫通矢', 'foe', 'stab', 5, [1.5, .15], [6, .75], '敵1体に、突ダメージを与えます。敵の防御力の6割を無視します。', { pierce: .6, req: { aimshot: 2 } }),
  precision: own('archer', '弱点看破', 5, { fx: { weakp: lv(8, 5) }, req: { aimshot: 1 } }, '敵の弱点を突いた際に与えるダメージが増加します。'),
  markprey: aid('archer', '標的の印', 'debuff', 'foe', 5, [6, .5], { weaken: { mark: lv(15, 4), aegis: lv(1.15, .03) }, turns: 4, req: { pierceshot: 2 } }, '敵1体を標的に定め、防御力を低下させます。標的への攻撃は、会心が発生しやすくなります。'),
  steady: own('archer', '精密射撃', 5, { fx: { critd: lv(12, 7) }, req: { precision: 2 } }, '会心が発生した際のダメージが増加します。'),
  legshot: P('archer', '足止めの矢', 'foe', 'stab', 5, [1.8, .18], [10, 1], '足を射抜き、敵1体に突ダメージを与えます。さらに、「速」を低下させます。', { weaken: { haste: lv(.7, -.03) }, turns: 3, req: { markprey: 1 } }),
  snipe: P('archer', '必中の一矢', 'foe', 'stab', 5, [3, .26], [16, 1.5], '急所を射抜き、敵1体に大きな突ダメージを与えます。攻撃は外れず、会心が発生しやすくなります。', { sure: true, crit: 40, req: { markprey: 2, steady: 2 } }),
  holdbreath: aid('archer', '息を止める', 'buff', 'self', 3, [9, 1], { mods: { charge: lv(2.2, .25), crit: lv(25, 10) }, turns: 3, req: { legshot: 2 } }, '次に行う物理攻撃の威力を、大幅に高めます。さらに、会心率を上昇させます。'),
  starshot: P('archer', '流星一矢', 'foe', 'stab', 3, [5.6, .75], [32, 4], '流星と化した矢を放ち、敵1体に絶大な突ダメージを与えます。敵の防御力の半分を無視し、攻撃は外れません。', { pierce: .5, crit: 30, sure: true, req: { snipe: 3 } }),
  horizon: P('archer', '天穿つ星弓', 'foe', 'light', 3, [8.8, 1.1], [58, 6], '星座の弓を引き絞り、敵1体に絶大な光ダメージを与えます。防御力を無視し、必ず会心が発生します。', { pierce: 1, crit: 100, sure: true, req: { starshot: 2, holdbreath: 2 } }),
  // 魔弾：属性を宿した矢
  firearrow: P('archer', '火矢', 'foe', 'fire', 5, [1.5, .16], [5, .75], '敵1体に、炎ダメージを与えます。一定の確率で火傷を負わせます。', { ail: { burn: lv(.35, .06) } }),
  icearrow: P('archer', '氷結の矢', 'foe', 'ice', 5, [1.45, .15], [6, .75], '敵1体に、氷ダメージを与えます。一定の確率で凍結させます。', { ail: { freeze: lv(.35, .06) }, req: { firearrow: 2 } }),
  voltarrow: P('archer', '雷鳴の矢', 'foes', 'volt', 5, [.82, .09], [8, 1], '空へ放った矢が雷を呼び、敵全体に雷ダメージを与えます。一定の確率で麻痺させます。', { ail: { stun: lv(.15, .04) }, req: { firearrow: 1 } }),
  windarrow: P('archer', '風切り矢', 'foes', 'wind', 5, [1.15, .12], [12, 1], '風をまとった矢が敵全体を貫き、風ダメージを与えます。一定の確率で裂傷を負わせます。', { ail: { bleed: lv(.3, .05) }, req: { icearrow: 2 } }),
  elemlore: own('archer', '精霊の加護', 5, { fx: { pall: lv(8, 5) }, req: { voltarrow: 2 } }, '炎や氷など、斬、突、打を除くすべての属性で与えるダメージが増加します。'),
  lightarrow: P('archer', '破魔の矢', 'foe', 'light', 5, [2, .2], [11, 1], '敵1体に、光ダメージを与えます。一定の確率で暗闇にします。強敵とボスに対しては、威力が1.4倍になります。', { ail: { blind: lv(.4, .06) }, giant: 1.4, req: { windarrow: 1 } }),
  sevenarrow: P('archer', '七彩の矢', 'foes', 'light', 5, [.86, .08], [18, 1.5], '属性の異なる矢を続けて放ち、無作為に選ばれた敵に合計6回のダメージを与えます。', { hits: 6, scatter: true, elems: ['fire', 'ice', 'volt', 'water', 'wind', 'light'], req: { windarrow: 2, elemlore: 2 } }),
  runebow: aid('archer', '魔弾の刻印', 'buff', 'self', 3, [12, 1], { elem: 'light', imbue: 'light', mods: { enchant: lv(.35, .08), might: lv(1.2, .05) }, turns: 5, req: { lightarrow: 2 } }, '自分の攻撃力を上昇させ、物理攻撃に光の追加ダメージを付与します。'),
  elemstorm: P('archer', '元素の嵐', 'foes', 'volt', 3, [1.05, .14], [33, 4], '炎、氷、雷の矢を嵐のように降らせ、敵全体に3つの属性のダメージを1回ずつ与えます。', { hits: 3, elems: ['fire', 'ice', 'volt'], ail: { burn: lv(.3, .08), freeze: lv(.3, .08) }, req: { sevenarrow: 3 } }),
  rainbow: P('archer', '虹霓の大弓', 'foes', 'light', 3, [.82, .1], [60, 6], '虹を束ねた矢を放ち、敵全体に7つの属性のダメージを1回ずつ与えます。弱点の属性が含まれるため、多くの敵に有効です。', { hits: 7, elems: ['fire', 'earth', 'volt', 'wind', 'water', 'ice', 'light'], req: { elemstorm: 2, runebow: 2 } }),
  // 狩猟：連射と罠
  doubleshot: P('archer', '二連射', 'foe', 'stab', 5, [.85, .09], [5, .75], '敵1体に、突ダメージを2回与えます。', { hits: 2 }),
  arrowrain: P('archer', '矢の雨', 'foes', 'stab', 5, [.9, .1], [8, 1], '空から矢を降らせ、敵全体に突ダメージを与えます。', { req: { doubleshot: 2 } }),
  forage: own('archer', '狩りの収穫', 5, { fx: { killtp: lv(2, 1), mf: lv(6, 4) }, req: { doubleshot: 1 } }, '敵を倒すたびにTPを回復します。さらに、良い装備を発見しやすくなります。'),
  snare: aid('archer', 'とらばさみ', 'trap', 'self', 5, [7, .75], { elem: 'stab', power: lv(1.9, .2), ail: { stun: lv(.6, .07) }, req: { arrowrain: 2 } }, '罠を仕掛けます。次に行動する敵1体に突ダメージを与え、高い確率で麻痺させて行動を阻止します。'),
  venomtrap: aid('archer', '毒沼の罠', 'trap', 'foes', 5, [9, 1], { elem: 'earth', power: lv(1, .1), ail: { poison: lv(.7, .06) }, weaken: { haste: lv(.75, -.03) }, turns: 3, req: { forage: 2 } }, '罠を仕掛けます。次に敵が行動する際に、敵全体に地ダメージを与えます。さらに、高い確率で毒にし、「速」を低下させます。'),
  scattershot: P('archer', '乱れ撃ち', 'foes', 'stab', 5, [.72, .07], [12, 1], '無作為に選ばれた敵に、突ダメージを合計5回与えます。', { hits: 5, scatter: true, req: { snare: 1 } }),
  falcon: P('archer', '鷹の急襲', 'foe', 'wind', 5, [1.35, .13], [15, 1.5], '鷹を放ち、敵1体に風ダメージを2回与えます。裂傷の敵に対しては、威力が1.4倍になります。', { hits: 2, versus: { ail: 'bleed', mul: 1.4 }, ail: { bleed: lv(.4, .06) }, req: { snare: 2, venomtrap: 2 } }),
  blastrap: aid('archer', '爆裂罠', 'trap', 'foes', 5, [17, 1.5], { elem: 'fire', power: lv(2.5, .25), ail: { burn: lv(.5, .06) }, req: { scattershot: 2 } }, '罠を仕掛けます。次に敵が行動する際に爆発し、敵全体に大きな炎ダメージを与えます。一定の確率で火傷を負わせます。'),
  arrowstorm: P('archer', '千の矢', 'foes', 'stab', 3, [.72, .09], [32, 4], '空を覆うほどの矢を放ち、敵全体に突ダメージを5回ずつ与えます。', { hits: 5, req: { falcon: 3 } }),
  wildhunt: P('archer', '嵐の狩猟団', 'foes', 'wind', 3, [1.12, .15], [58, 6], '霊の狩猟団を率いて駆け抜け、敵全体に風ダメージを5回ずつ与えます。使用後は、味方全員の「速」が上昇します。', { hits: 5, ail: { bleed: lv(.4, .1) }, rouse: { haste: 1.3 }, span: 3, req: { arrowstorm: 2, blastrap: 2 } }),

  /* ==== サモナー ==== */
  pact: own('summoner', '契約の心得', 5, { value: lv(.05, .04) }, '術と召喚獣が与えるダメージが増加します。'),
  attune: own('summoner', '霊媒の素質', 5, { fx: { tpp: lv(5, 4) } }, '最大TPが上昇します。'),
  resonance: own('summoner', '共鳴', 5, { value: lv(.08, .05), req: { pact: 3 } }, '召喚獣がとどまっている間、自分の術の威力が上昇します。'),
  soulguard: own('summoner', '霊の守り', 5, { value: lv(.05, .03), req: { attune: 3 } }, '召喚獣がとどまっている間、味方全員が受けるダメージを軽減します。'),
  // 精霊：四大の精霊
  salamander: call('火精召喚', 'foe', 'fire', 5, [1.3, .15], [9, 1], 4, { spirit: 'spirit.salamander', ail: { burn: lv(.3, .05) } }, '火の精霊サラマンダーを召喚し、敵1体に炎ダメージを与えます。精霊は4ターンの間とどまり、自動で攻撃を続けます。'),
  undine: call('水精召喚', 'foe', 'water', 5, [1, .11], [10, 1], 4, { spirit: 'spirit.undine', tend: lv(.32, .05), ail: { wet: lv(.5, .07) }, req: { salamander: 2 } }, '水の精霊ウンディーネを召喚し、敵1体に水ダメージを与え、味方全員のHPを回復します。精霊は4ターンの間とどまり、行動を続けます。'),
  sylph: call('風精召喚', 'foes', 'wind', 5, [.7, .08], [10, 1], 4, { spirit: 'spirit.sylph', mods: { haste: lv(1.12, .03) }, span: 2, req: { salamander: 1 } }, '風の精霊シルフを召喚し、敵全体に風ダメージを与え、味方全員の「速」を上昇させます。精霊は4ターンの間とどまり、行動を続けます。'),
  gnome: call('地精召喚', 'foe', 'earth', 5, [1.7, .17], [14, 1.25], 4, { spirit: 'spirit.gnome', mods: { aegis: lv(.9, -.02) }, span: 2, req: { undine: 2 } }, '地の精霊ノームを召喚し、敵1体に地ダメージを与え、味方全員の防御力を上昇させます。精霊は4ターンの間とどまり、行動を続けます。'),
  spiritlore: own('summoner', '精霊の極意', 5, { fx: { pfire: lv(6, 4), pwater: lv(6, 4), pwind: lv(6, 4), pearth: lv(6, 4) }, req: { sylph: 2 } }, '炎、水、風、地の属性で与えるダメージが増加します。'),
  command: aid('summoner', '召喚獣への号令', 'command', 'self', 5, [12, 1], { boost: lv(1.2, .08), req: { gnome: 1 } }, 'とどまっている召喚獣が、威力を高めた攻撃を直ちに行います。'),
  fusion: M('summoner', '四大融合', 'foe', 'fire', 5, [.88, .09], [22, 2], '四大の力を束ね、敵1体に炎、水、風、地のダメージを1回ずつ与えます。とどまっている召喚獣1体につき、威力が25%上昇します。', { hits: 4, elems: ['fire', 'water', 'wind', 'earth'], perspirit: .25, req: { gnome: 2, spiritlore: 2 } }),
  twinpact: own('summoner', '二重契約', 1, { value: lv(2, 0), req: { command: 2 } }, '召喚獣を、同時に2体まで召喚できるようになります。'),
  elementalking: M('summoner', '精霊王の審判', 'foes', 'fire', 3, [.95, .13], [46, 6], '精霊王を招き、敵全体に炎、水、風、地のダメージを1回ずつ与えます。とどまっている召喚獣1体につき、威力が15%上昇します。', { hits: 4, elems: ['fire', 'water', 'wind', 'earth'], perspirit: .15, req: { fusion: 3 } }),
  gaia: M('summoner', '原初の四重奏', 'foes', 'earth', 3, [1.6, .2], [84, 9], '世界の始まりの力を解き放ち、敵全体に地、水、炎、風の絶大なダメージを1回ずつ与えます。使用後は、味方全員のHPがターンごとに回復します。', { hits: 4, elems: ['earth', 'water', 'fire', 'wind'], rouse: { regen: .08 }, span: 4, req: { elementalking: 2, twinpact: 1 } }),
  // 幻獣：獣と竜
  carbuncle: call('紅玉獣召喚', 'allies', undefined, 5, [.4, .06], [10, 1], 4, { spirit: 'spirit.carbuncle', mods: { aegis: lv(.88, -.02) }, span: 2, cure: true }, '紅玉獣カーバンクルを召喚し、味方全員のHPと状態異常を回復し、防御力を上昇させます。幻獣は4ターンの間とどまり、行動を続けます。'),
  fenrir: call('魔狼召喚', 'foe', 'ice', 5, [.72, .08], [11, 1], 4, { spirit: 'spirit.fenrir', hits: 2, ail: { freeze: lv(.15, .03) }, req: { carbuncle: 2 } }, '魔狼フェンリルを召喚し、敵1体に氷ダメージを2回与えます。幻獣は4ターンの間とどまり、自動で攻撃を続けます。'),
  beastlore: own('summoner', '獣使いの心得', 5, { value: lv(.08, .06), req: { carbuncle: 1 } }, '召喚獣が、とどまっている間に行う攻撃と回復の効果が上昇します。'),
  griffon: call('鷲獅子召喚', 'foes', 'volt', 5, [.95, .1], [16, 1.25], 4, { spirit: 'spirit.griffon', ail: { stun: lv(.12, .03) }, req: { fenrir: 2 } }, '鷲獅子グリフォンを召喚し、敵全体に雷ダメージを与えます。幻獣は4ターンの間とどまり、自動で攻撃を続けます。'),
  beastheart: aid('summoner', '獣心の分与', 'buff', 'allies', 5, [13, 1], { mods: { might: lv(1.14, .03), crit: lv(10, 3) }, turns: 4, req: { beastlore: 2 } }, '味方全員の攻撃力と会心率を上昇させます。'),
  stampede: M('summoner', '幻獣の疾走', 'foes', 'earth', 5, [.74, .07], [18, 1.5], '幻獣の群れが駆け抜け、無作為に選ばれた敵に地ダメージを合計6回与えます。', { hits: 6, scatter: true, req: { griffon: 1 } }),
  behemoth: call('巨獣召喚', 'foe', 'dark', 5, [2.5, .24], [26, 2], 4, { spirit: 'spirit.behemoth', weaken: { aegis: lv(1.15, .03) }, wane: 3, req: { griffon: 2, beastheart: 2 } }, '巨獣ベヒーモスを召喚し、敵1体に大きな闇ダメージを与え、防御力を低下させます。幻獣は4ターンの間とどまり、自動で攻撃を続けます。'),
  release: M('summoner', '還霊の輝き', 'foes', 'light', 5, [2, .2], [15, 1.5], 'とどまっているすべての召喚獣を光に還し、敵全体に大きな光ダメージを与えます。2体を還した場合は、威力が1.8倍になります。', { release: true, req: { stampede: 2 } }),
  leviathan: M('summoner', '海竜召喚', 'foes', 'water', 3, [3.3, .45], [46, 6], '海竜リヴァイアサンが大津波を起こし、敵全体に絶大な水ダメージを与えます。敵を濡れの状態にします。', { ail: { wet: lv(.9, .05) }, req: { behemoth: 3 } }),
  bahamut: call('竜王召喚', 'foes', 'fire', 3, [4.6, .55], [88, 9], 3, { spirit: 'spirit.bahamut', linger: .4, pierce: .5, req: { leviathan: 2, release: 2 } }, '竜王バハムートを召喚し、敵全体に絶大な炎ダメージを与えます。敵の術防御力の半分を無視します。竜王は3ターンの間とどまり、自動で攻撃を続けます。'),
  // 天冥：光と闇
  lightorb: M('summoner', '光霊の矢', 'foe', 'light', 5, [1.6, .19], [5, .9], '光の霊を放ち、敵1体に光ダメージを与えます。'),
  shadowbind: M('summoner', '影縛り', 'foe', 'dark', 5, [1.35, .15], [8, 1], '影の手で捕らえ、敵1体に闇ダメージを与えます。さらに、「速」を低下させます。', { weaken: { haste: lv(.75, -.03) }, turns: 3, req: { lightorb: 2 } }),
  duallore: own('summoner', '天冥の極意', 5, { fx: { plight: lv(8, 5), pdark: lv(8, 5) }, req: { lightorb: 1 } }, '光属性と闇属性で与えるダメージが増加します。'),
  angel: call('天使召喚', 'allies', 'light', 5, [.72, .09], [16, 1.25], 4, { spirit: 'spirit.angel', smite: lv(.8, .09), req: { shadowbind: 2 } }, '天使を召喚し、味方全員のHPを回復し、敵1体に光ダメージを与えます。天使は4ターンの間とどまり、行動を続けます。'),
  imp: call('冥魔召喚', 'foe', 'dark', 5, [1.35, .14], [13, 1.25], 4, { spirit: 'spirit.imp', ail: { curse: lv(.4, .06) }, drain: lv(.2, .04), req: { duallore: 2 } }, '冥魔を召喚し、敵1体に闇ダメージを与え、その一部で味方全員のHPを回復します。冥魔は4ターンの間とどまり、行動を続けます。'),
  eclipse: M('summoner', '日蝕', 'foes', 'dark', 5, [1.5, .15], [18, 1.5], '黒い太陽を浮かべ、敵全体に闇ダメージを与えます。一定の確率で暗闇にします。', { ail: { blind: lv(.4, .06) }, req: { angel: 1 } }),
  seraph: M('summoner', '聖槍降臨', 'foe', 'light', 5, [3.2, .32], [26, 2], '天から聖なる槍を降ろし、敵1体に大きな光ダメージを与えます。暗闇の敵に対しては、威力が1.4倍になります。', { versus: { ail: 'blind', mul: 1.4 }, req: { angel: 2, imp: 2 } }),
  abyss: M('summoner', '奈落の門', 'foes', 'dark', 5, [2.1, .21], [25, 2], '奈落へ続く門を開き、敵全体に大きな闇ダメージを与えます。呪いの敵に対しては、威力が1.4倍になります。', { versus: { ail: 'curse', mul: 1.4 }, req: { eclipse: 2 } }),
  valkyrie: M('summoner', '戦乙女の槍', 'foes', 'light', 3, [1.12, .15], [46, 6], '戦乙女の軍勢が舞い降り、敵全体に光ダメージを3回ずつ与えます。使用後は、味方全員の攻撃力が上昇します。', { hits: 3, rouse: { might: 1.25 }, span: 3, req: { seraph: 3 } }),
  armageddon: M('summoner', '天冥合一', 'foes', 'light', 3, [3, .38], [86, 9], '光と闇を衝突させ、敵全体に光と闇の絶大なダメージを1回ずつ与えます。敵の術防御力の半分を無視します。', { hits: 2, elems: ['light', 'dark'], pierce: .5, req: { valkyrie: 2, abyss: 2 } }),

  /* ==== 双剣士 ==== */
  ambi: own('dual', '双剣の心得', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増加します。'),
  nimble: own('dual', '身軽', 5, { fx: { agip: lv(5, 3) } }, '「速」が上昇し、行動の順番が早まります。'),
  flurry: own('dual', '連刃', 5, { value: lv(.15, .07), req: { ambi: 3 } }, '通常攻撃の後、一定の確率で追加の攻撃を行います。'),
  feint: own('dual', '残像の足捌き', 5, { fx: { evade: lv(4, 2) }, req: { nimble: 3 } }, '敵の物理攻撃を回避する確率が上昇します。'),
  // 乱舞：手数と会心
  crossslash: P('dual', '十文字斬り', 'foe', 'cut', 5, [.88, .09], [4, .75], '左右の剣を交差させ、敵1体に斬撃ダメージを2回与えます。', { hits: 2 }),
  bladedance: P('dual', '剣の舞', 'foes', 'cut', 5, [.6, .06], [7, 1], '舞うように斬り、無作為に選ばれた敵に斬撃ダメージを合計4回与えます。', { hits: 4, scatter: true, req: { crossslash: 2 } }),
  keenedge: own('dual', '鋭刃', 5, { fx: { crit: lv(3, 2), critd: lv(6, 4) }, req: { crossslash: 1 } }, '会心の発生率と、会心が発生した際のダメージが増加します。'),
  whirldance: P('dual', '円舞', 'foes', 'cut', 5, [.62, .07], [11, 1], '回転しながら駆け抜け、敵全体に斬撃ダメージを2回ずつ与えます。', { hits: 2, req: { bladedance: 2 } }),
  afterblade: own('dual', '残刃', 5, { fx: { double: lv(8, 4) }, req: { keenedge: 2 } }, '一定の確率で、通常攻撃をもう一度行います。'),
  crescendo: aid('dual', '昂りの舞', 'buff', 'self', 3, [9, 1], { mods: { might: lv(1.25, .06), crit: lv(15, 5) }, turns: 4, req: { whirldance: 1 } }, '自分の攻撃力と会心率を上昇させます。'),
  hundred: P('dual', '百花繚乱', 'foe', 'cut', 5, [.5, .045], [17, 1.5], '花びらが舞う中で斬り続け、敵1体に斬撃ダメージを8回与えます。', { hits: 8, req: { whirldance: 2, afterblade: 2 } }),
  frenzy: own('dual', '狂乱', 5, { fx: { ramp: lv(2, 1.2) }, req: { crescendo: 2 } }, 'ターンが経過するごとに、与えるダメージが増加します。増加は、5ターンが経過するまで続きます。'),
  thousand: P('dual', '千刃乱舞', 'foes', 'cut', 3, [.66, .09], [32, 4], '無数の刃と化して舞い、敵全体に斬撃ダメージを5回ずつ与えます。', { hits: 5, req: { hundred: 3 } }),
  infinity: P('dual', '無限刃・終曲', 'foe', 'cut', 3, [.62, .08], [58, 6], '終わりのない連撃を浴びせ、敵1体に斬撃ダメージを16回与えます。敵の防御力の半分を無視します。', { hits: 16, pierce: .5, req: { thousand: 2, frenzy: 2 } }),
  // 旋風：速さと回避
  gustslash: P('dual', '疾風刃', 'foe', 'wind', 5, [1.55, .16], [5, .75], '疾風とともに斬り抜け、敵1体に風ダメージを与えます。'),
  airdance: aid('dual', '空蝉', 'buff', 'self', 5, [6, .5], { mods: { evade: lv(.3, .05), haste: lv(1.2, .04) }, turns: 4, req: { gustslash: 2 } }, '自分の回避率と「速」を上昇させます。'),
  windwalk: own('dual', '風の歩み', 5, { fx: { pwind: lv(8, 5) }, req: { gustslash: 1 } }, '風属性で与えるダメージが増加します。'),
  cyclone: P('dual', '旋風刃', 'foes', 'wind', 5, [1.12, .12], [11, 1], 'つむじ風を起こし、敵全体に風ダメージを与えます。一定の確率で裂傷を負わせます。', { ail: { bleed: lv(.3, .05) }, req: { airdance: 1 } }),
  counterstep: own('dual', '見切り返し', 5, { value: lv(.4, .12), req: { windwalk: 2 } }, '敵の攻撃を回避した際に、一定の確率で反撃します。'),
  skyfall: P('dual', '天翔斬', 'foe', 'wind', 5, [2.1, .2], [13, 1], '空高く跳躍して斬り下ろし、敵1体に風ダメージを与えます。会心が発生しやすくなります。', { crit: 25, req: { cyclone: 1 } }),
  mirage: aid('dual', '分身', 'buff', 'self', 3, [16, 1], { mods: { veil: (n) => (n > 2 ? 2 : 1), might: lv(1.2, .05) }, turns: 4, req: { cyclone: 2, counterstep: 2 } }, '分身を生み出し、自分への攻撃を完全に防ぎます。さらに、攻撃力を上昇させます。'),
  galeforce: P('dual', '烈風陣', 'foes', 'wind', 5, [.92, .09], [18, 1.5], '荒れ狂う風で包み、敵全体に風ダメージを2回ずつ与えます。さらに、「速」を低下させます。', { hits: 2, weaken: { haste: lv(.75, -.03) }, turns: 3, req: { skyfall: 2 } }),
  tornado: P('dual', '双竜巻', 'foes', 'wind', 3, [1.5, .2], [33, 4], '2つの竜巻を呼び、敵全体に絶大な風ダメージを2回ずつ与えます。', { hits: 2, req: { mirage: 2 } }),
  zephyr: P('dual', '天翔無双', 'foes', 'wind', 3, [.88, .12], [58, 6], '風そのものとなって駆け巡り、敵全体に風ダメージを6回ずつ与えます。使用後は、自分の「速」と回避率が大きく上昇します。', { hits: 6, self: { haste: 1.4, evade: .35 }, span: 3, req: { tornado: 2, galeforce: 2 } }),
  // 血華：裂傷と吸血
  gashcut: P('dual', '裂き斬り', 'foe', 'cut', 5, [1.3, .13], [5, .75], '敵1体に、斬撃ダメージを与えます。高い確率で裂傷を負わせます。', { ail: { bleed: lv(.6, .07) } }),
  bloodmist: P('dual', '血霧', 'foes', 'cut', 5, [.78, .08], [9, 1], '敵全体に斬撃ダメージを与えます。一定の確率で裂傷を負わせます。', { ail: { bleed: lv(.4, .06) }, req: { gashcut: 2 } }),
  bloodscent: own('dual', '血の匂い', 5, { fx: { vbleed: lv(10, 6) }, req: { gashcut: 1 } }, '裂傷の敵に与えるダメージが増加します。'),
  leechblade: P('dual', '吸血刃', 'foe', 'cut', 5, [.88, .09], [10, 1], '敵1体に、斬撃ダメージを2回与えます。与えたダメージの一部で、自分のHPを回復します。', { hits: 2, leech: lv(.25, .04), req: { bloodmist: 2 } }),
  hemorrhage: own('dual', '深手', 5, { fx: { bleedmul: lv(25, 15) }, req: { bloodscent: 2 } }, '自分が負わせた裂傷のダメージが、大幅に増加します。'),
  nightfang: P('dual', '夜牙', 'foe', 'dark', 5, [.72, .07], [12, 1], '闇に紛れて喰らいつき、敵1体に闇ダメージを3回与えます。一定の確率で暗闇にします。', { hits: 3, ail: { blind: lv(.18, .03) }, req: { leechblade: 1 } }),
  bloodrose: P('dual', '血の薔薇', 'foe', 'cut', 5, [2.1, .19], [16, 1.5], '敵1体に、大きな斬撃ダメージを与えます。裂傷の敵に対しては、裂傷を消費して威力が2倍になります。', { versus: { ail: 'bleed', mul: 2 }, consume: true, req: { leechblade: 2, hemorrhage: 2 } }),
  bloodpact: own('dual', '血の契り', 5, { fx: { leech: lv(1.5, .7) }, req: { nightfang: 2 } }, '与えたダメージの一部で、自分のHPを回復します。'),
  crimsonmoon: P('dual', '紅月', 'foes', 'cut', 3, [1.35, .18], [32, 4], '紅い月の下で斬り裂き、敵全体に斬撃ダメージを2回ずつ与えます。裂傷の敵に対しては、威力が1.4倍になります。', { hits: 2, versus: { ail: 'bleed', mul: 1.4 }, ail: { bleed: lv(.6, .1) }, req: { bloodrose: 3 } }),
  asura: P('dual', '修羅血河', 'foes', 'dark', 3, [.85, .11], [58, 6], '修羅と化して斬り続け、敵全体に闇ダメージを6回ずつ与えます。与えたダメージの一部で、自分のHPを回復します。', { hits: 6, versus: { ail: 'bleed', mul: 1.3 }, leech: lv(.06, .02), req: { crimsonmoon: 2, bloodpact: 2 } }),

  /* ==== リーパー ==== */
  scythelore: own('reaper', '鎌の心得', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増加します。'),
  graveborn: own('reaper', '墓守の体', 5, { fx: { hpp: lv(4, 3) } }, '最大HPが上昇します。'),
  soulharvest: own('reaper', '魂の収穫', 5, { fx: { killtp: lv(2, 1), killhp: lv(4, 2) }, req: { scythelore: 3 } }, '敵を倒すたびに、自分のHPとTPを回復します。'),
  deathtouch: own('reaper', '死の気配', 5, { fx: { pdark: lv(6, 4), pcut: lv(4, 2) }, req: { graveborn: 3 } }, '闇属性と斬属性で与えるダメージが増加します。'),
  // 断罪：弱った敵へのとどめ
  reap: P('reaper', '刈り取り', 'foe', 'cut', 5, [1.6, .16], [4, .75], '敵1体に、斬撃ダメージを与えます。HPが4割以下の敵に対しては、威力が1.6倍になります。', { execute: { at: .4, mul: 1.6 } }),
  crescentcut: P('reaper', '三日月狩り', 'foes', 'cut', 5, [.95, .1], [8, 1], '大鎌を大きく振り抜き、敵全体に斬撃ダメージを与えます。', { req: { reap: 2 } }),
  coldeye: own('reaper', '死線の見切り', 5, { fx: { finish: lv(10, 6) }, req: { reap: 1 } }, 'HPが半分以下の敵に与えるダメージが増加します。'),
  guillotine: P('reaper', '断頭台', 'foe', 'cut', 5, [2.1, .21], [11, 1], '頭上から刃を落とし、敵1体に斬撃ダメージを与えます。HPが4割以下の敵に対しては、威力が1.6倍になります。', { execute: { at: .4, mul: 1.6 }, crit: 15, req: { crescentcut: 2 } }),
  nemesis: own('reaper', '強者殺し', 5, { fx: { boss: lv(8, 5) }, req: { coldeye: 2 } }, '強敵とボスに与えるダメージが増加します。'),
  gravedigger: P('reaper', '墓標', 'foe', 'earth', 5, [1.9, .19], [11, 1], '地面から墓標を突き上げ、敵1体に地ダメージを与えます。さらに、攻撃力を低下させます。', { weaken: { might: lv(.85, -.03) }, turns: 3, req: { guillotine: 1 } }),
  soulsever: P('reaper', '魂断ち', 'foe', 'dark', 5, [2.6, .24], [16, 1.5], '魂を直接斬り裂き、敵1体に大きな闇ダメージを与えます。防御力を無視します。', { pierce: 1, req: { guillotine: 2, nemesis: 2 } }),
  verdict: aid('reaper', '死の宣告', 'debuff', 'foe', 3, [20, -2], { elem: 'dark', ail: { doom: lv(.8, .1) }, req: { gravedigger: 2 } }, '敵1体に死を宣告します。3ターン後に、敵は倒れます。強敵とボスには、代わりに絶大な闇ダメージを与えます。'),
  execution: P('reaper', '終焉の大鎌', 'foe', 'cut', 3, [5.2, .7], [32, 4], '巨大な鎌を振り下ろし、敵1体に絶大な斬撃ダメージを与えます。HPが4割以下の敵に対しては、威力が1.8倍になります。', { execute: { at: .4, mul: 1.8 }, req: { soulsever: 3 } }),
  apocalypse: P('reaper', '黄泉送り', 'foes', 'dark', 3, [4.4, .55], [60, 6], '死神を招き、敵全体に絶大な闇ダメージを与えます。HPが4割以下の敵に対しては、威力が1.8倍になります。', { execute: { at: .4, mul: 1.8 }, pierce: .5, req: { execution: 2, verdict: 1 } }),
  // 呪詛：呪いと弱体
  hex: P('reaper', '呪縛', 'foe', 'dark', 5, [1.4, .14], [5, .75], '敵1体に、闇ダメージを与えます。高い確率で呪いの状態にします。', { ail: { curse: lv(.6, .07) } }),
  terror: aid('reaper', '恐怖の波動', 'debuff', 'foes', 5, [9, 1], { elem: 'dark', weaken: { might: lv(.85, -.025), haste: lv(.9, -.03) }, turns: 4, req: { hex: 2 } }, '敵全体の攻撃力と「速」を低下させます。'),
  malice: own('reaper', '怨念', 5, { fx: { cursemul: lv(25, 15), vcurse: lv(6, 4) }, req: { hex: 1 } }, '自分が負わせた呪いのダメージと、呪いの敵に与えるダメージが増加します。'),
  soulrot: P('reaper', '魂の腐蝕', 'foe', 'dark', 5, [1.6, .16], [10, 1], '敵1体に闇ダメージを与えます。さらに、防御力を低下させ、一定の確率で毒にします。', { weaken: { aegis: lv(1.22, .03) }, turns: 3, ail: { poison: lv(.5, .07) }, req: { terror: 2 } }),
  misery: own('reaper', '苦痛の連鎖', 5, { fx: { perail: lv(5, 3) }, req: { malice: 2 } }, '敵がかかっている状態異常の種類が多いほど、与えるダメージが増加します。'),
  phantom: P('reaper', '亡者の手', 'foes', 'dark', 5, [1.15, .12], [13, 1], '地面から亡者の手を呼び、敵全体に闇ダメージを与えます。一定の確率で麻痺させます。', { ail: { stun: lv(.2, .04) }, req: { soulrot: 1 } }),
  requiem: P('reaper', '鎮魂歌', 'foes', 'dark', 5, [1.35, .14], [19, 1.5], '死者の歌を響かせ、敵全体に闇ダメージを与えます。敵がかかっている状態異常の種類が多いほど、威力が上昇します。', { perail: lv(.35, .05), req: { soulrot: 2, misery: 2 } }),
  veilnight: aid('reaper', '常夜の帳', 'debuff', 'foes', 5, [18, 1.5], { elem: 'dark', ail: { blind: lv(.6, .07), curse: lv(.5, .07) }, weaken: { aegis: lv(1.15, .03) }, turns: 4, req: { phantom: 2 } }, '敵全体を夜の闇で包み、防御力を低下させます。さらに、一定の確率で暗闇と呪いの状態にします。'),
  pandemonium: P('reaper', '百鬼夜行', 'foes', 'dark', 3, [1.02, .13], [32, 4], '亡者の行列を呼び、敵全体に闇ダメージを3回ずつ与えます。一定の確率で呪いの状態にします。', { hits: 3, ail: { curse: lv(.4, .08) }, perail: lv(.15, .05), req: { requiem: 3 } }),
  styx: P('reaper', '三途の渡し', 'foes', 'dark', 3, [3.6, .45], [58, 6], '冥府の川へ沈め、敵全体に絶大な闇ダメージを与えます。敵がかかっている状態異常の種類が多いほど、威力が大きく上昇します。', { perail: lv(.4, .05), weaken: { might: lv(.75, -.05) }, turns: 3, req: { pandemonium: 2, veilnight: 2 } }),
  // 冥血：HPを力に変える
  bloodscythe: P('reaper', '血刃', 'foe', 'cut', 5, [2.05, .21], [3, .5], '自分のHPの一部を消費し、敵1体に強力な斬撃ダメージを与えます。', { hpcost: lv(.08, 0) }),
  drainsoul: P('reaper', '生命吸収', 'foe', 'dark', 5, [1.4, .14], [7, .75], '敵1体に、闇ダメージを与えます。与えたダメージの一部で、自分のHPを回復します。', { leech: lv(.4, .06), req: { bloodscythe: 2 } }),
  thirst: own('reaper', '渇き', 5, { fx: { leech: lv(1.5, .8) }, req: { bloodscythe: 1 } }, '与えたダメージの一部で、自分のHPを回復します。'),
  bloodtide: P('reaper', '血潮の薙ぎ', 'foes', 'cut', 5, [1.4, .14], [8, .75], '自分のHPの一部を消費し、敵全体に斬撃ダメージを与えます。一定の確率で裂傷を負わせます。', { hpcost: lv(.1, 0), ail: { bleed: lv(.3, .05) }, req: { drainsoul: 2 } }),
  pain: own('reaper', '痛みの悦び', 5, { fx: { rage: lv(12, 7) }, req: { thirst: 2 } }, '自分のHPが半分以下の際に、与えるダメージが増加します。'),
  bloodfeast: P('reaper', '血の饗宴', 'foes', 'dark', 5, [1.05, .11], [14, 1.25], '敵全体に闇ダメージを与えます。与えたダメージの一部で、味方全員のHPを回復します。', { drain: lv(.4, .06), req: { bloodtide: 1 } }),
  undying: aid('reaper', '不死の契約', 'buff', 'self', 3, [14, 1], { mods: { deathless: lv(1, 0), might: lv(1.2, .06) }, turns: 3, req: { bloodtide: 2, pain: 2 } }, '3ターンの間、自分のHPが1より減少しなくなります。さらに、攻撃力を上昇させます。'),
  crimsonarc: P('reaper', '紅の大鎌', 'foe', 'cut', 5, [3.1, .3], [12, 1], '自分のHPの一部を消費し、敵1体に大きな斬撃ダメージを与えます。自分のHPが減少しているほど、威力が上昇します。', { hpcost: lv(.12, 0), vengeance: lv(.5, .08), req: { bloodfeast: 2 } }),
  lifereaver: P('reaper', '命脈断ち', 'foe', 'cut', 3, [5.6, .75], [26, 3], '自分のHPの一部を消費し、敵1体に絶大な斬撃ダメージを与えます。与えたダメージの一部で、自分のHPを回復します。', { hpcost: lv(.18, 0), leech: lv(.2, .05), req: { undying: 2 } }),
  hadeslord: P('reaper', '冥王降臨', 'foes', 'dark', 3, [4.3, .55], [54, 5], '冥王の力を身に宿し、敵全体に絶大な闇ダメージを与えます。自分のHPが減少しているほど威力が上昇し、与えたダメージの一部で自分のHPを回復します。', { vengeance: lv(.6, .1), leech: lv(.12, .03), req: { lifereaver: 2, crimsonarc: 2 } }),
};

export const MORE_PATHS = {
  archer: [
    { name: '狙撃', color: '#f2c85c', leaf: 'gold', text: '1体を確実に射抜く道', ids: ['aimshot', 'pierceshot', 'precision', 'markprey', 'steady', 'legshot', 'snipe', 'holdbreath', 'starshot', 'horizon'] },
    { name: '魔弾', color: '#b49aff', leaf: 'volt', text: '属性を宿した矢を操る道', ids: ['firearrow', 'icearrow', 'voltarrow', 'windarrow', 'elemlore', 'lightarrow', 'sevenarrow', 'runebow', 'elemstorm', 'rainbow'] },
    { name: '狩猟', color: '#8fe06a', leaf: 'wind', text: '連射と罠で追い詰める道', ids: ['doubleshot', 'arrowrain', 'forage', 'snare', 'venomtrap', 'scattershot', 'falcon', 'blastrap', 'arrowstorm', 'wildhunt'] },
  ],
  summoner: [
    { name: '精霊', color: '#6fe0c0', leaf: 'wind', text: '四大の精霊と契約する道', ids: ['salamander', 'undine', 'sylph', 'gnome', 'spiritlore', 'command', 'fusion', 'twinpact', 'elementalking', 'gaia'] },
    { name: '幻獣', color: '#ff9a5c', leaf: 'fire', text: '獣と竜を従える道', ids: ['carbuncle', 'fenrir', 'beastlore', 'griffon', 'beastheart', 'stampede', 'behemoth', 'release', 'leviathan', 'bahamut'] },
    { name: '天冥', color: '#f4dc8c', leaf: 'light', text: '光と闇の力を束ねる道', ids: ['lightorb', 'shadowbind', 'duallore', 'angel', 'imp', 'eclipse', 'seraph', 'abyss', 'valkyrie', 'armageddon'] },
  ],
  dual: [
    { name: '乱舞', color: '#ff9cc0', leaf: 'pink', text: '手数と会心で圧倒する道', ids: ['crossslash', 'bladedance', 'keenedge', 'whirldance', 'afterblade', 'crescendo', 'hundred', 'frenzy', 'thousand', 'infinity'] },
    { name: '旋風', color: '#8cdc94', leaf: 'wind', text: '風をまとい、攻撃をかわす道', ids: ['gustslash', 'airdance', 'windwalk', 'cyclone', 'counterstep', 'skyfall', 'mirage', 'galeforce', 'tornado', 'zephyr'] },
    { name: '血華', color: '#f0506a', leaf: 'blood', text: '裂傷と吸血で戦い抜く道', ids: ['gashcut', 'bloodmist', 'bloodscent', 'leechblade', 'hemorrhage', 'nightfang', 'bloodrose', 'bloodpact', 'crimsonmoon', 'asura'] },
  ],
  reaper: [
    { name: '断罪', color: '#a8c0f0', leaf: 'sky', text: '弱った敵にとどめを刺す道', ids: ['reap', 'crescentcut', 'coldeye', 'guillotine', 'nemesis', 'gravedigger', 'soulsever', 'verdict', 'execution', 'apocalypse'] },
    { name: '呪詛', color: '#b878f0', leaf: 'dark', text: '呪いと弱体で敵を蝕む道', ids: ['hex', 'terror', 'malice', 'soulrot', 'misery', 'phantom', 'requiem', 'veilnight', 'pandemonium', 'styx'] },
    { name: '冥血', color: '#f0506a', leaf: 'blood', text: '自分のHPを力に変える道', ids: ['bloodscythe', 'drainsoul', 'thirst', 'bloodtide', 'pain', 'bloodfeast', 'undying', 'crimsonarc', 'lifereaver', 'hadeslord'] },
  ],
};
export const MORE_COMMON = { archer: ['fletch', 'eagle', 'windstep', 'quiver'], summoner: ['pact', 'attune', 'resonance', 'soulguard'], dual: ['ambi', 'nimble', 'flurry', 'feint'], reaper: ['scythelore', 'graveborn', 'soulharvest', 'deathtouch'] };
