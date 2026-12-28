// スキルとスキルツリーの定義。職業ごとに、3つの道（系統）と共通のスキルを持つ。

/** 階級。lv は、習得に必要な冒険者のレベル。階層の追加に合わせて調整する場合は、ここだけを変更する */
export const TIERS = { 1: { name: '初級', lv: 1 }, 2: { name: '中級', lv: 10 }, 3: { name: '上級', lv: 20 }, 4: { name: '奥義', lv: 30 } };

/**
 * type: phys / magic / heal / tp / revive / miracle / guard / taunt / buff / passive
 * power、cost などは、習得レベル（1〜max）に応じた関数。
 * 攻撃:  hits（段数）, scatter（1段ごとに無作為の敵を狙う）, chain（敵から敵へ移る回数）, pierce（防御を無視する割合）, crit（会心率の加算）,
 *        versus（特定の状態異常の敵に対する倍率）, vengeance（自分のHPの減少に応じた加算）, ail（状態異常の確率）, weaken（敵に与える弱体）, drain（味方全員への還元）
 * 補助:  mods（強化。キーは MODS）, turns（期間）, cure（状態異常の治療）, other（自分以外を対象とする）
 * 常時:  fx（装備の付加性能と同じ形で合算する百分率）, value（個別に処理する値）
 */
const lv = (a, b) => (n) => +(a + b * (n - 1)).toFixed(3);
export const SKILLS = {
  /* ==== 剣士 ==== */
  blade: { job: 'swordsman', name: '剣の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '物理攻撃の威力が上昇します。' },
  footwork: { job: 'swordsman', name: '身のこなし', type: 'passive', max: 5, fx: { agip: lv(4, 3) }, desc: '「速」が上昇し、行動の順番が早まります。' },
  // 剛剣：一撃の威力
  power: { job: 'swordsman', name: '強撃', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.65, .17), cost: lv(4, .75), desc: '敵1体に強力な斬撃を与えます。' },
  guardbreak: { job: 'swordsman', name: '兜割り', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.3, .13), cost: lv(6, .75), weaken: { aegis: lv(1.2, .04) }, turns: 3, req: { power: 2 }, desc: '敵1体の頭上から斬り下ろし、守りを崩します。' },
  vital: { job: 'swordsman', name: '急所狙い', type: 'passive', max: 5, fx: { crit: lv(4, 3) }, req: { power: 1 }, desc: '会心の発生率が上昇します。' },
  charge: { job: 'swordsman', name: '気合溜め', type: 'buff', target: 'self', max: 3, mods: { charge: lv(2.1, .25) }, cost: lv(5, 1), req: { guardbreak: 2 }, desc: '気を練り、次に行う物理攻撃の威力を大幅に高めます。' },
  deathblow: { job: 'swordsman', name: '追い込み', type: 'passive', max: 5, fx: { finish: lv(10, 6) }, req: { vital: 2 }, desc: 'HPが半分以下の敵に与える損害が増加します。' },
  cleave: { job: 'swordsman', name: '断空剣', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(2.9, .25), pierce: .5, cost: lv(15, 1.5), req: { charge: 2, deathblow: 2 }, desc: '空を断つ斬撃を飛ばします。敵の防御の半分を無視します。' },
  heaven: { job: 'swordsman', name: '天地両断', type: 'phys', target: 'foe', elem: 'cut', max: 3, power: lv(5.2, .7), pierce: 1, crit: 50, cost: lv(30, 4), req: { cleave: 3 }, desc: '天地を分かつ必殺の一太刀です。防御を無視し、高い確率で会心となります。' },
  // 疾風：手数と速さ
  twinslash: { job: 'swordsman', name: '二段斬り', type: 'phys', target: 'foe', elem: 'cut', max: 5, hits: 2, power: lv(.84, .09), cost: lv(5, .75), desc: '敵1体を、続けて2度斬ります。' },
  whirl: { job: 'swordsman', name: '旋風斬り', type: 'phys', target: 'foes', elem: 'cut', max: 5, power: lv(.88, .1), cost: lv(8, 1), req: { twinslash: 2 }, desc: '敵全体に斬撃を与えます。' },
  chase: { job: 'swordsman', name: '追い討ち', type: 'passive', max: 5, value: lv(.12, .06), req: { twinslash: 1 }, desc: '通常攻撃の後、一定の確率でもう一度攻撃します。' },
  swallow: { job: 'swordsman', name: '燕返し', type: 'phys', target: 'foe', elem: 'cut', max: 5, hits: 3, power: lv(.82, .08), cost: lv(10, 1), req: { whirl: 2 }, desc: '燕のように身を翻し、敵1体を3度斬ります。' },
  swift: { job: 'swordsman', name: '疾風の構え', type: 'buff', target: 'self', max: 3, mods: { haste: lv(1.4, .1), evade: lv(.25, .08) }, turns: 4, cost: lv(6, 1), req: { chase: 2 }, desc: '風をまとい、「速」を高め、敵の攻撃を回避しやすくします。' },
  blossom: { job: 'swordsman', name: '花吹雪', type: 'phys', target: 'foes', elem: 'cut', max: 5, hits: 6, scatter: true, power: lv(.72, .06), cost: lv(17, 1.5), req: { swallow: 2, swift: 1 }, desc: '花びらと共に舞い、無作為の敵を6度斬ります。' },
  shadowless: { job: 'swordsman', name: '神速無影', type: 'phys', target: 'foes', elem: 'cut', max: 3, hits: 3, power: lv(1.15, .15), cost: lv(30, 4), req: { blossom: 3 }, desc: '目に映らぬ速さで駆け、敵全体を3度ずつ斬ります。' },
  // 炎剣：炎と火傷
  flame: { job: 'swordsman', name: '火炎剣', type: 'phys', target: 'foe', elem: 'fire', max: 5, power: lv(1.55, .17), cost: lv(5, .75), desc: '敵1体に炎の斬撃を与えます。' },
  flamewave: { job: 'swordsman', name: '炎波', type: 'phys', target: 'foes', elem: 'fire', max: 5, power: lv(.86, .1), cost: lv(9, 1), req: { flame: 2 }, desc: '地を走る炎の波で、敵全体を焼きます。' },
  ember: { job: 'swordsman', name: '残り火', type: 'passive', max: 5, fx: { burn: lv(15, 8) }, req: { flame: 1 }, desc: '炎のスキルが命中した敵を、一定の確率で火傷にします。' },
  aura: { job: 'swordsman', name: '炎の闘気', type: 'buff', target: 'self', max: 3, mods: { might: lv(1.2, .05), enchant: lv(.25, .08) }, turns: 4, cost: lv(8, 1), req: { flamewave: 2 }, desc: '炎をまとって攻撃力を高め、物理攻撃に炎の追加損害を加えます。' },
  blaze: { job: 'swordsman', name: '炎剣の極意', type: 'passive', max: 5, fx: { pfire: lv(8, 5) }, req: { ember: 2 }, desc: '炎属性の損害が増加します。' },
  phoenix: { job: 'swordsman', name: '鳳凰剣', type: 'phys', target: 'foe', elem: 'fire', max: 5, power: lv(2.7, .25), versus: { ail: 'burn', mul: 1.4 }, cost: lv(16, 1.5), req: { aura: 1, blaze: 2 }, desc: '炎の鳥を放ちます。火傷の敵には、威力が1.4倍になります。' },
  inferno: { job: 'swordsman', name: '紅蓮煉獄', type: 'phys', target: 'foes', elem: 'fire', max: 3, power: lv(2.5, .35), ail: { burn: lv(.8, .1) }, cost: lv(32, 4), req: { phoenix: 3 }, desc: '大地を割り、噴き上がる業火で敵全体を焼き尽くします。' },

  /* ==== 盾兵 ==== */
  armor: { job: 'guard', name: '盾の心得', type: 'passive', max: 5, value: lv(.06, .04), desc: '受ける損害を常に軽減します。' },
  stamina: { job: 'guard', name: '鋼の肉体', type: 'passive', max: 5, fx: { hpp: lv(4, 3) }, desc: '最大HPが上昇します。' },
  // 守護：味方を守る
  cover: { job: 'guard', name: '全体防御', type: 'guard', target: 'allies', max: 5, value: lv(.28, .06), cost: lv(6, .75), desc: '次に自分の番が来るまで、味方全員が受ける損害を軽減します。' },
  ward: { job: 'guard', name: '守りの加護', type: 'buff', target: 'ally', max: 5, mods: { aegis: lv(.75, -.04) }, turns: 4, cost: lv(5, .5), req: { cover: 2 }, desc: '味方1人に加護を与え、受ける損害を軽減します。' },
  spellward: { job: 'guard', name: '退魔の盾', type: 'passive', max: 5, value: lv(.06, .04), req: { cover: 1 }, desc: '味方全員が受ける術の損害を軽減します。' },
  prayer: { job: 'guard', name: '癒しの祈り', type: 'buff', target: 'allies', max: 5, mods: { regen: lv(.04, .01) }, turns: 4, cost: lv(12, 1), req: { ward: 2 }, desc: '祈りを捧げ、味方全員のHPをターンごとに回復します。' },
  oath: { job: 'guard', name: '守護の誓い', type: 'passive', max: 5, value: lv(.12, .05), req: { spellward: 2 }, desc: 'HPが半分以下の味方が受ける損害を軽減します。' },
  fortress: { job: 'guard', name: '城塞の陣', type: 'guard', target: 'allies', max: 5, value: lv(.5, .04), safe: true, cost: lv(16, 1.5), req: { prayer: 2, oath: 1 }, desc: '次に自分の番が来るまで、味方全員の損害を大幅に軽減し、状態異常を防ぎます。' },
  sanctuary: { job: 'guard', name: '聖樹の大盾', type: 'buff', target: 'allies', max: 3, mods: { veil: lv(1, 0), aegis: lv(.85, -.07) }, turns: 3, cost: lv(30, 2), req: { fortress: 3 }, desc: '聖樹の盾が、味方全員への攻撃を1人につき1度ずつ完全に防ぎます。さらに、受ける損害も軽減します。' },
  // 不動：攻撃を引き受け、反撃する
  taunt: { job: 'guard', name: '挑発', type: 'taunt', target: 'self', max: 3, turns: lv(3, 1), cost: lv(3, 0), desc: '数ターンの間、敵の攻撃を自分に引き付けます。' },
  counter: { job: 'guard', name: '反撃', type: 'passive', max: 5, value: lv(.2, .08), req: { taunt: 1 }, desc: '敵の物理攻撃で狙われた際、一定の確率で反撃します。' },
  endure: { job: 'guard', name: '不屈', type: 'passive', max: 3, value: lv(.5, .25), req: { taunt: 1 }, desc: '戦闘ごとに1度、倒れる攻撃を一定の確率で耐えます。' },
  revenge: { job: 'guard', name: '報復の鎚', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.25, .13), vengeance: lv(.8, .1), cost: lv(8, .75), req: { counter: 2 }, desc: '受けた痛みを込めて打ちます。自分のHPが減っているほど、威力が上昇します。' },
  resolve: { job: 'guard', name: '不動心', type: 'passive', max: 5, value: lv(.08, .05), req: { endure: 1 }, desc: '挑発の効果中に受ける損害を、さらに軽減します。' },
  diamond: { job: 'guard', name: '金剛の構え', type: 'buff', target: 'self', max: 3, mods: { aegis: lv(.7, -.06), counter: lv(1, 0) }, turns: 3, taunt: 3, cost: lv(15, 1), req: { revenge: 2, resolve: 2 }, desc: '敵の攻撃を引き付け、損害を軽減しながら、物理攻撃に必ず反撃します。' },
  titan: { job: 'guard', name: '巨神の裁き', type: 'phys', target: 'foes', elem: 'bash', max: 3, power: lv(2.1, .3), vengeance: lv(.5, .1), ail: { stun: lv(.35, .1) }, cost: lv(28, 4), req: { diamond: 2 }, desc: '巨神の拳を呼び、敵全体を打ち砕きます。自分のHPが減っているほど、威力が上昇します。' },
  // 破砕：打撃と麻痺
  smash: { job: 'guard', name: '盾打ち', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.4, .15), cost: lv(5, .75), ail: { stun: lv(.3, .07) }, desc: '敵1体を打撃し、一定の確率で麻痺させます。' },
  armbreak: { job: 'guard', name: '腕砕き', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.25, .12), weaken: { might: lv(.82, -.03) }, turns: 3, cost: lv(6, .75), req: { smash: 2 }, desc: '敵1体を打撃し、攻撃力を低下させます。' },
  macelore: { job: 'guard', name: '鎚の心得', type: 'passive', max: 5, fx: { pbash: lv(6, 4) }, req: { smash: 1 }, desc: '打属性の損害が増加します。' },
  quake: { job: 'guard', name: '大地割り', type: 'phys', target: 'foes', elem: 'bash', max: 5, power: lv(1.1, .11), cost: lv(11, 1), req: { armbreak: 2 }, desc: '大地を打ち割り、突き上げる岩で敵全体を打撃します。' },
  concuss: { job: 'guard', name: '追い崩し', type: 'passive', max: 5, fx: { vstun: lv(15, 8) }, req: { macelore: 2 }, desc: '麻痺している敵に与える損害が増加します。' },
  meteor: { job: 'guard', name: '流星鎚', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(2.6, .24), ail: { stun: lv(.4, .06) }, cost: lv(15, 1.5), req: { quake: 2, concuss: 1 }, desc: '高く跳び、流星となって敵1体に落下します。一定の確率で麻痺させます。' },
  mountain: { job: 'guard', name: '崩山連撃', type: 'phys', target: 'foe', elem: 'bash', max: 3, hits: 5, power: lv(1.05, .13), weaken: { aegis: lv(1.25, .05) }, turns: 3, cost: lv(30, 4), req: { meteor: 3 }, desc: '山をも崩す5連撃です。最後の一撃で、敵の守りを崩します。' },

  /* ==== 術師 ==== */
  lore: { job: 'mage', name: '術の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '術の威力が上昇します。' },
  calm: { job: 'mage', name: '瞑想', type: 'passive', max: 5, value: lv(2, 1), desc: '戦闘の終了時に、自分のTPが回復します。' },
  // 炎術：高い威力と火傷
  fire: { job: 'mage', name: '炎の術', type: 'magic', target: 'foe', elem: 'fire', max: 5, power: lv(1.6, .2), cost: lv(5, .9), desc: '敵1体に炎の損害を与えます。' },
  firestorm: { job: 'mage', name: '炎の嵐', type: 'magic', target: 'foes', elem: 'fire', max: 5, power: lv(1, .12), cost: lv(10, 1.25), req: { fire: 2 }, desc: '渦を巻く炎で、敵全体を包みます。' },
  kindling: { job: 'mage', name: '火種', type: 'passive', max: 5, fx: { burn: lv(15, 8) }, req: { fire: 1 }, desc: '炎のスキルが命中した敵を、一定の確率で火傷にします。' },
  explosion: { job: 'mage', name: '爆炎の術', type: 'magic', target: 'foe', elem: 'fire', max: 5, power: lv(2.5, .28), versus: { ail: 'burn', mul: 1.4 }, cost: lv(15, 1.5), req: { firestorm: 2 }, desc: '一点に集めた炎を炸裂させます。火傷の敵には、威力が1.4倍になります。' },
  pyre: { job: 'mage', name: '炎の極意', type: 'passive', max: 5, fx: { pfire: lv(8, 5) }, req: { kindling: 2 }, desc: '炎属性の損害が増加します。' },
  meteorfire: { job: 'mage', name: '流星火', type: 'magic', target: 'foes', elem: 'fire', max: 5, hits: 5, scatter: true, power: lv(1.15, .11), cost: lv(24, 2), req: { explosion: 2, pyre: 2 }, desc: '燃える星を降らせ、無作為の敵に5度の損害を与えます。' },
  sun: { job: 'mage', name: '灼陽', type: 'magic', target: 'foes', elem: 'fire', max: 3, power: lv(3.2, .45), ail: { burn: lv(.7, .15) }, cost: lv(46, 6), req: { meteorfire: 3 }, desc: '小さな太陽を生み出し、敵全体を灼き尽くします。高い確率で火傷にします。' },
  // 氷術：敵全体と凍結
  ice: { job: 'mage', name: '氷の術', type: 'magic', target: 'foes', elem: 'ice', max: 5, power: lv(.95, .12), cost: lv(9, 1.25), desc: '敵全体に氷の損害を与えます。' },
  icelance: { job: 'mage', name: '氷槍の術', type: 'magic', target: 'foe', elem: 'ice', max: 5, power: lv(1.75, .21), cost: lv(6, 1), req: { ice: 1 }, desc: '鋭い氷の槍で、敵1体を貫きます。' },
  frost: { job: 'mage', name: '凍気', type: 'passive', max: 5, fx: { freeze: lv(15, 7) }, req: { ice: 1 }, desc: '氷のスキルが命中した敵を、一定の確率で凍結させます。' },
  icewall: { job: 'mage', name: '氷壁の術', type: 'buff', target: 'allies', elem: 'ice', max: 5, mods: { aegis: lv(.82, -.03) }, turns: 3, cost: lv(14, 1), req: { icelance: 2 }, desc: '氷の壁を立て、味方全員が受ける損害を軽減します。' },
  icelore: { job: 'mage', name: '氷の極意', type: 'passive', max: 5, fx: { pice: lv(8, 5) }, req: { frost: 2 }, desc: '氷属性の損害が増加します。' },
  blizzard: { job: 'mage', name: '吹雪の術', type: 'magic', target: 'foes', elem: 'ice', max: 5, power: lv(1.9, .2), ail: { freeze: lv(.35, .06) }, cost: lv(25, 2), req: { icewall: 1, icelore: 2 }, desc: '荒れ狂う吹雪で敵全体を襲い、一定の確率で凍結させます。' },
  absolute: { job: 'mage', name: '絶対零度', type: 'magic', target: 'foes', elem: 'ice', max: 3, power: lv(3, .4), versus: { ail: 'freeze', mul: 1.3 }, ail: { freeze: lv(.8, .1) }, cost: lv(46, 6), req: { blizzard: 3 }, desc: '時をも凍らせる冷気です。敵全体を氷に閉じ込め、砕きます。凍結の敵には、威力が1.3倍になります。' },
  // 雷術：単体への威力と速さ
  volt: { job: 'mage', name: '雷の術', type: 'magic', target: 'foe', elem: 'volt', max: 5, power: lv(1.95, .24), cost: lv(8, 1.25), desc: '敵1体に強力な雷の損害を与えます。' },
  chain: { job: 'mage', name: '連鎖雷', type: 'magic', target: 'foe', elem: 'volt', max: 5, chain: 3, power: lv(1.1, .12), cost: lv(10, 1.25), req: { volt: 2 }, desc: '敵1体を撃った雷が、別の敵へ2度まで連鎖します。' },
  amp: { job: 'mage', name: '帯電', type: 'passive', max: 5, fx: { shock: lv(8, 5) }, req: { volt: 1 }, desc: '雷のスキルが命中した敵を、一定の確率で麻痺させます。' },
  haste: { job: 'mage', name: '迅雷の加護', type: 'buff', target: 'allies', elem: 'volt', max: 5, mods: { haste: lv(1.2, .05) }, turns: 4, cost: lv(13, 1), req: { chain: 2 }, desc: '雷の力で味方全員の「速」を高め、行動の順番を早めます。' },
  voltlore: { job: 'mage', name: '雷の極意', type: 'passive', max: 5, fx: { pvolt: lv(8, 5) }, req: { amp: 2 }, desc: '雷属性の損害が増加します。' },
  barrage: { job: 'mage', name: '万雷', type: 'magic', target: 'foes', elem: 'volt', max: 5, hits: 7, scatter: true, power: lv(.95, .09), cost: lv(26, 2), req: { haste: 1, voltlore: 2 }, desc: '空を覆う雷雲から、無作為の敵に7度の落雷を浴びせます。' },
  thor: { job: 'mage', name: '神鳴', type: 'magic', target: 'foe', elem: 'volt', max: 3, power: lv(6, .8), pierce: .5, ail: { stun: lv(.5, .15) }, cost: lv(46, 6), req: { barrage: 3 }, desc: '雷の龍を呼び、敵1体に落とします。防御の半分を無視し、高い確率で麻痺させます。' },

  /* ==== 薬師 ==== */
  care: { job: 'healer', name: '戦後の手当て', type: 'passive', max: 5, value: lv(.02, .015), desc: '戦闘の終了時に、味方全員のHPが少し回復します。' },
  mind: { job: 'healer', name: '深い集中', type: 'passive', max: 5, fx: { tpp: lv(5, 4) }, desc: '最大TPが上昇します。' },
  // 治癒：回復と復帰
  heal: { job: 'healer', name: '手当て', type: 'heal', target: 'ally', max: 5, power: lv(1.3, .25), cost: lv(5, .75), field: true, desc: '味方1人のHPを回復します。' },
  healall: { job: 'healer', name: '広域治療', type: 'heal', target: 'allies', max: 5, power: lv(.85, .15), cost: lv(12, 1.5), req: { heal: 3 }, field: true, desc: '味方全員のHPを回復します。' },
  revive: { job: 'healer', name: '蘇生術', type: 'revive', target: 'dead', max: 3, value: lv(.25, .25), cost: lv(12, 0), req: { heal: 2 }, field: true, desc: '戦闘不能の味方1人を復帰させます。' },
  purify: { job: 'healer', name: '清めの香', type: 'heal', target: 'allies', max: 5, power: lv(.5, .08), cure: true, cost: lv(12, 1), req: { healall: 2 }, field: true, desc: '澄んだ香りで、味方全員の状態異常を治療し、HPを少し回復します。' },
  grace: { job: 'healer', name: '癒しの極意', type: 'passive', max: 5, fx: { pheal: lv(8, 5) }, req: { revive: 1 }, desc: 'スキルによるHPの回復量が増加します。' },
  rain: { job: 'healer', name: '恵みの雨', type: 'heal', target: 'allies', max: 5, power: lv(1.5, .18), mods: { regen: lv(.04, .008) }, turns: 3, cost: lv(24, 2), req: { purify: 2, grace: 2 }, field: true, desc: '癒しの雨で味方全員のHPを大きく回復し、その後もターンごとに回復します。' },
  miracle: { job: 'healer', name: '世界樹の雫', type: 'miracle', target: 'allies', max: 3, power: lv(3, .6), value: lv(.5, .25), cost: lv(44, 5), req: { rain: 3 }, field: true, desc: '世界樹の雫が、戦闘不能の者を含む味方全員を癒し、状態異常も治療します。' },
  // 毒薬：毒と弱体
  venom: { job: 'healer', name: '毒薬瓶', type: 'magic', target: 'foe', elem: 'bash', max: 5, power: lv(.9, .1), cost: lv(5, .5), ail: { poison: lv(.6, .08) }, desc: '敵1体に損害を与え、一定の確率で毒にします。' },
  miasma: { job: 'healer', name: '毒霧', type: 'magic', target: 'foes', elem: 'bash', max: 5, power: lv(.45, .06), ail: { poison: lv(.55, .07) }, cost: lv(10, 1), req: { venom: 2 }, desc: '毒の霧で敵全体を包み、一定の確率で毒にします。' },
  toxin: { job: 'healer', name: '毒の知識', type: 'passive', max: 5, fx: { toxin: lv(20, 12) }, req: { venom: 1 }, desc: '毒によって敵が受ける損害が増加します。' },
  acid: { job: 'healer', name: '溶解薬', type: 'magic', target: 'foe', elem: 'bash', max: 5, power: lv(1.5, .16), weaken: { aegis: lv(1.25, .03) }, turns: 3, cost: lv(10, 1), req: { miasma: 2 }, desc: '強い酸で敵1体の殻や鎧を溶かし、守りを崩します。' },
  venomlore: { job: 'healer', name: '蝕みの極意', type: 'passive', max: 5, fx: { vpoison: lv(12, 7) }, req: { toxin: 2 }, desc: '毒にかかっている敵に与える損害が増加します。' },
  plague: { job: 'healer', name: '死毒の霧', type: 'magic', target: 'foes', elem: 'bash', max: 5, power: lv(1.5, .16), ail: { poison: lv(.7, .07) }, versus: { ail: 'poison', mul: 1.4 }, cost: lv(23, 2), req: { acid: 2, venomlore: 2 }, desc: '髑髏の形をした死の霧です。毒の敵には、威力が1.4倍になります。' },
  nether: { job: 'healer', name: '冥府の花', type: 'magic', target: 'foes', elem: 'bash', max: 3, power: lv(2.3, .35), versus: { ail: 'poison', mul: 1.5 }, drain: lv(.3, .1), cost: lv(44, 5), req: { plague: 3 }, desc: '冥府の花が敵全体の命を吸い、味方全員のHPを回復します。毒の敵には、威力が1.5倍になります。' },
  // 霊薬：味方の強化
  cheer: { job: 'healer', name: '鼓舞の香', type: 'buff', target: 'allies', max: 5, mods: { might: lv(1.12, .03) }, turns: 3, cost: lv(9, .75), desc: '香を焚き、味方全員の攻撃と術の威力を高めます。' },
  swiftherb: { job: 'healer', name: '俊足の薬', type: 'buff', target: 'ally', max: 5, mods: { haste: lv(1.35, .08) }, turns: 4, cost: lv(4, .5), req: { cheer: 1 }, desc: '味方1人の「速」を大きく高め、行動の順番を早めます。' },
  brewing: { job: 'healer', name: '調合の心得', type: 'passive', max: 5, value: lv(.15, .1), req: { cheer: 1 }, desc: '戦闘中に自分が使用するアイテムの回復量が増加します。' },
  vigor: { job: 'healer', name: '活力の薬', type: 'tp', target: 'ally', other: true, max: 5, power: lv(10, 4), cost: lv(10, 1), req: { swiftherb: 2 }, desc: '自分以外の味方1人のTPを回復します。' },
  lasting: { job: 'healer', name: '残り香', type: 'passive', max: 2, value: lv(1, 1), req: { brewing: 2 }, desc: '自分が味方に与えた強化の効果が、長く続きます。' },
  awaken: { job: 'healer', name: '覚醒の霊薬', type: 'buff', target: 'ally', max: 5, mods: { might: lv(1.4, .05), haste: lv(1.3, .05), crit: lv(20, 5) }, turns: 4, cost: lv(18, 1.5), req: { vigor: 2, lasting: 1 }, desc: '味方1人の力を目覚めさせ、威力、「速」、会心率を高めます。' },
  utopia: { job: 'healer', name: '桃源の香炉', type: 'buff', target: 'allies', max: 3, mods: { might: lv(1.3, .06), aegis: lv(.75, -.05), haste: lv(1.25, .05), regen: lv(.05, .015) }, turns: 5, cost: lv(42, 4), req: { awaken: 3 }, desc: '桃源郷の香りで味方全員を包み、威力、守り、「速」を高め、HPを回復し続けます。' },
};

/**
 * 強化と弱体。up は味方に有利な変化、down は不利な変化の表示名。good は、有利かどうかの判定。
 * might=与える損害の倍率, aegis=受ける損害の倍率, haste=「速」の倍率, regen=ターンごとのHPの回復, evade=回避率,
 * charge=次の物理攻撃の倍率, enchant=炎の追加損害, counter=必ず反撃, veil=攻撃を完全に防ぐ回数, crit=会心率の加算
 */
export const MODS = {
  might: { up: '攻撃上昇', down: '攻撃低下', label: '威力' }, aegis: { up: '守り上昇', down: '守り低下', label: '受ける損害', low: true }, haste: { up: '加速', down: '減速', label: '速' },
  regen: { up: '再生', label: 'HP回復' }, evade: { up: '回避上昇', label: '回避率' }, charge: { up: '集中', label: '次の威力' }, enchant: { up: '炎付与', label: '炎の追加' }, counter: { up: '反撃態勢' }, veil: { up: '聖樹の盾' }, crit: { up: '会心上昇', label: '会心率' },
};
export const isGood = (k, v) => (MODS[k].low ? v < 1 : MODS[k].down ? v > 1 : true);

/* ---- スキルツリー ---- */
/** 系統。ids は、根元から順に [初級, 初級（左）, 初級（右）, 中級（左）, 中級（右）, 上級, 奥義] */
export const PATHS = {
  swordsman: [
    { name: '剛剣', color: '#f2b84c', leaf: 'gold', text: '一撃の威力を極める道', ids: ['power', 'guardbreak', 'vital', 'charge', 'deathblow', 'cleave', 'heaven'] },
    { name: '疾風', color: '#6fe0c0', leaf: 'wind', text: '手数と速さを極める道', ids: ['twinslash', 'whirl', 'chase', 'swallow', 'swift', 'blossom', 'shadowless'] },
    { name: '炎剣', color: '#ff7a3c', leaf: 'fire', text: '炎と火傷を操る道', ids: ['flame', 'flamewave', 'ember', 'aura', 'blaze', 'phoenix', 'inferno'] },
  ],
  guard: [
    { name: '守護', color: '#7ca8ff', leaf: 'sky', text: '味方全員を守り抜く道', ids: ['cover', 'ward', 'spellward', 'prayer', 'oath', 'fortress', 'sanctuary'] },
    { name: '不動', color: '#f2b84c', leaf: 'gold', text: '攻撃を引き受け、反撃する道', ids: ['taunt', 'counter', 'endure', 'revenge', 'resolve', 'diamond', 'titan'] },
    { name: '破砕', color: '#ff8c64', leaf: 'fire', text: '打撃と麻痺で圧倒する道', ids: ['smash', 'armbreak', 'macelore', 'quake', 'concuss', 'meteor', 'mountain'] },
  ],
  mage: [
    { name: '炎術', color: '#ff7a3c', leaf: 'fire', text: '高い威力と火傷を操る道', ids: ['fire', 'firestorm', 'kindling', 'explosion', 'pyre', 'meteorfire', 'sun'] },
    { name: '氷術', color: '#7cd0ff', leaf: 'ice', text: '敵全体を凍てつかせる道', ids: ['ice', 'icelance', 'frost', 'icewall', 'icelore', 'blizzard', 'absolute'] },
    { name: '雷術', color: '#c49aff', leaf: 'volt', text: '雷の威力と速さを操る道', ids: ['volt', 'chain', 'amp', 'haste', 'voltlore', 'barrage', 'thor'] },
  ],
  healer: [
    { name: '治癒', color: '#8fe06a', leaf: 'wind', text: '仲間の命をつなぐ道', ids: ['heal', 'healall', 'revive', 'purify', 'grace', 'rain', 'miracle'] },
    { name: '毒薬', color: '#c878f0', leaf: 'volt', text: '毒と酸で敵を蝕む道', ids: ['venom', 'miasma', 'toxin', 'acid', 'venomlore', 'plague', 'nether'] },
    { name: '霊薬', color: '#ff9cc0', leaf: 'pink', text: '仲間の力を引き出す道', ids: ['cheer', 'swiftherb', 'brewing', 'vigor', 'lasting', 'awaken', 'utopia'] },
  ],
};
/** 系統に属さない、職業共通のスキル。幹の左右に配置する */
export const COMMON = { swordsman: ['blade', 'footwork'], guard: ['armor', 'stamina'], mage: ['lore', 'calm'], healer: ['care', 'mind'] };
const TIER_OF = [1, 1, 1, 2, 2, 3, 4];
for (const job in PATHS) { PATHS[job].forEach((p, n) => p.ids.forEach((id, i) => { SKILLS[id].tier = TIER_OF[i]; SKILLS[id].path = n; })); for (const id of COMMON[job]) { SKILLS[id].tier = 1; SKILLS[id].path = -1; } }
export const skillsOf = (job) => Object.keys(SKILLS).filter((k) => SKILLS[k].job === job);
