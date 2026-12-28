// ゲームの定義データ。数値の調整は、原則としてこのファイルだけで行う。

export const RARITY = [
  { name: '並', color: '#e6efe6', affixes: 0, scale: 1.0 },
  { name: '良', color: '#8fdc9a', affixes: 1, scale: 1.04 },
  { name: '優', color: '#7cc4e8', affixes: 2, scale: 1.08 },
  { name: '稀', color: '#c79bf0', affixes: 3, scale: 1.13 },
  { name: '極', color: '#ffb45c', affixes: 4, scale: 1.2 },
];

export const STATS = { str: '力', vit: '体', int: '知', agi: '速', luk: '運' };
export const SLOTS = { weapon: '武器', head: '頭', body: '体', acc: '装飾' };
export const ELEMENTS = { cut: '斬', bash: '打', fire: '炎', ice: '氷', volt: '雷' };

// base=レベル1の値、grow=1レベルごとの上昇
export const JOBS = {
  swordsman: {
    name: '剣士', row: 0, weapon: 'sword', armor: ['light', 'heavy'],
    desc: '剣で前線を担います。単体への斬撃と、敵全体への斬撃を習得します。',
    base: { hp: 64, tp: 22, str: 13, vit: 9, int: 5, agi: 11, luk: 8 },
    grow: { hp: 9, tp: 2.4, str: 1.8, vit: 1.1, int: .4, agi: 1.2, luk: .8 },
  },
  guard: {
    name: '盾兵', row: 1, weapon: 'mace', armor: ['light', 'heavy'],
    desc: '攻撃を引き受け、味方を守ります。打撃で敵の動きを止める技も習得します。',
    base: { hp: 80, tp: 20, str: 10, vit: 13, int: 5, agi: 6, luk: 7 },
    grow: { hp: 12, tp: 2, str: 1.3, vit: 1.9, int: .5, agi: .7, luk: .7 },
  },
  mage: {
    name: '術師', row: 2, weapon: 'staff', armor: ['light'],
    desc: '炎、氷、雷の術で弱点を突きます。打たれ弱いため、後列に適しています。',
    base: { hp: 46, tp: 38, str: 5, vit: 6, int: 14, agi: 8, luk: 8 },
    grow: { hp: 6, tp: 4.6, str: .5, vit: .7, int: 2, agi: 1, luk: .8 },
  },
  healer: {
    name: '薬師', row: 3, weapon: 'knife', armor: ['light'],
    desc: '味方の傷と状態異常を治療します。毒薬による攻撃も習得します。',
    base: { hp: 54, tp: 34, str: 8, vit: 8, int: 11, agi: 9, luk: 10 },
    grow: { hp: 7, tp: 4, str: 1.1, vit: 1, int: 1.5, agi: 1, luk: 1 },
  },
};

// type: phys / magic / heal / revive / guard / taunt / passive
// power と cost は習得レベル（1〜max）に応じた関数。hits を指定すると多段攻撃となり、1段ごとに power の威力で命中する
const lv = (a, b) => (n) => +(a + b * (n - 1)).toFixed(3);
export const SKILLS = {
  power: { job: 'swordsman', name: '強撃', type: 'phys', target: 'foe', elem: 'cut', max: 5, power: lv(1.65, .17), cost: lv(4, .75), desc: '敵1体に強力な斬撃を与えます。' },
  whirl: { job: 'swordsman', name: '旋風斬り', type: 'phys', target: 'foes', elem: 'cut', max: 5, power: lv(.88, .1), cost: lv(8, 1), req: { power: 2 }, desc: '敵全体に斬撃を与えます。' },
  flame: { job: 'swordsman', name: '火炎剣', type: 'phys', target: 'foe', elem: 'fire', max: 5, power: lv(1.55, .17), cost: lv(5, .75), req: { power: 1 }, desc: '敵1体に炎の斬撃を与えます。' },
  chase: { job: 'swordsman', name: '追い討ち', type: 'passive', max: 5, value: lv(.12, .06), desc: '通常攻撃の後、一定の確率でもう一度攻撃します。' },
  blade: { job: 'swordsman', name: '剣の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '物理攻撃の威力が上昇します。' },

  taunt: { job: 'guard', name: '挑発', type: 'taunt', target: 'self', max: 3, turns: lv(3, 1), cost: lv(3, 0), prio: 2, desc: '数ターンの間、敵の攻撃を自分に引き付けます。' },
  cover: { job: 'guard', name: '全体防御', type: 'guard', target: 'allies', max: 5, value: lv(.28, .06), cost: lv(6, .75), prio: 3, req: { taunt: 1 }, desc: 'そのターン、味方全員が受ける損害を軽減します。' },
  smash: { job: 'guard', name: '盾打ち', type: 'phys', target: 'foe', elem: 'bash', max: 5, power: lv(1.4, .15), cost: lv(5, .75), ail: { stun: lv(.3, .07) }, desc: '敵1体を打撃し、一定の確率で麻痺させます。' },
  armor: { job: 'guard', name: '盾の心得', type: 'passive', max: 5, value: lv(.06, .04), desc: '受ける損害を常に軽減します。' },
  endure: { job: 'guard', name: '不屈', type: 'passive', max: 3, value: lv(.5, .25), req: { armor: 2 }, desc: '戦闘ごとに1度、倒れる攻撃を一定の確率で耐えます。' },

  fire: { job: 'mage', name: '炎の術', type: 'magic', target: 'foe', elem: 'fire', max: 5, power: lv(1.6, .2), cost: lv(5, .9), desc: '敵1体に炎の損害を与えます。' },
  ice: { job: 'mage', name: '氷の術', type: 'magic', target: 'foes', elem: 'ice', max: 5, power: lv(.95, .12), cost: lv(9, 1.25), desc: '敵全体に氷の損害を与えます。' },
  volt: { job: 'mage', name: '雷の術', type: 'magic', target: 'foe', elem: 'volt', max: 5, power: lv(1.95, .24), cost: lv(8, 1.25), req: { fire: 2 }, desc: '敵1体に強力な雷の損害を与えます。' },
  lore: { job: 'mage', name: '術の心得', type: 'passive', max: 5, value: lv(.05, .04), desc: '術の威力が上昇します。' },
  calm: { job: 'mage', name: '瞑想', type: 'passive', max: 5, value: lv(2, 1), desc: '戦闘の終了時に、自分のTPが回復します。' },

  heal: { job: 'healer', name: '手当て', type: 'heal', target: 'ally', max: 5, power: lv(1.3, .25), cost: lv(5, .75), field: true, desc: '味方1人のHPを回復します。探索中も使用できます。' },
  healall: { job: 'healer', name: '広域治療', type: 'heal', target: 'allies', max: 5, power: lv(.85, .15), cost: lv(12, 1.5), req: { heal: 3 }, field: true, desc: '味方全員のHPを回復します。探索中も使用できます。' },
  revive: { job: 'healer', name: '蘇生術', type: 'revive', target: 'dead', max: 3, value: lv(.25, .25), cost: lv(12, 0), req: { heal: 2 }, field: true, desc: '戦闘不能の味方1人を復帰させます。' },
  venom: { job: 'healer', name: '毒薬瓶', type: 'magic', target: 'foe', elem: 'bash', max: 5, power: lv(.9, .1), cost: lv(5, .5), ail: { poison: lv(.6, .08) }, desc: '敵1体に損害を与え、一定の確率で毒にします。' },
  care: { job: 'healer', name: '戦後の手当て', type: 'passive', max: 5, value: lv(.02, .015), desc: '戦闘の終了時に、味方全員のHPが少し回復します。' },
};
export const skillsOf = (job) => Object.keys(SKILLS).filter((k) => SKILLS[k].job === job);

// 敵。weak/resist は属性の倍率。row は絵の番号
export const ENEMIES = {
  wolf: { name: '苔狼', sprite: 0, hp: 66, atk: 22, def: 8, mat: 5, mdf: 6, agi: 13, exp: 15, gold: 9, mod: { fire: 1.5 }, acts: [['bite', 3], ['twin', 1]], mats: [['fang', .5], ['mossfur', .3]] },
  beetle: { name: '翡翠甲虫', sprite: 1, hp: 80, atk: 23, def: 15, mat: 5, mdf: 6, agi: 5, exp: 17, gold: 12, mod: { cut: .7, bash: 1.4, ice: 1.4 }, acts: [['horn', 3], ['harden', 1]], mats: [['shell', .55]] },
  mask: { name: '苔むした石面', sprite: 2, float: true, hp: 72, atk: 18, def: 15, mat: 21, mdf: 10, agi: 7, exp: 19, gold: 14, mod: { cut: .75, bash: 1.4, volt: 1.5 }, acts: [['pebble', 3], ['gaze', 1]], mats: [['shard', .55]] },
  moth: { name: '燐粉蝶', sprite: 3, float: true, hp: 50, atk: 19, def: 5, mat: 19, mdf: 10, agi: 16, exp: 15, gold: 10, mod: { fire: 1.5, volt: 1.2 }, acts: [['flap', 2], ['powder', 1]], mats: [['dust', .55]] },
  guardian: { name: '古の仮面', sprite: 4, float: true, boss: true, hp: 1250, atk: 38, def: 19, mat: 35, mdf: 13, agi: 10, exp: 150, gold: 200, mod: { cut: .85, bash: 1.25, volt: 1.4 }, stun: .4, acts: [['pebble', 2], ['gaze', 1], ['ray', 2], ['crush', 2]], mats: [['shard', 1], ['relic', 1]], drop: { rarity: 2, unique: .3 } },
  stag: { name: '樹冠の大鹿', sprite: 5, size: 64, boss: true, hp: 1900, atk: 56, def: 26, mat: 36, mdf: 16, agi: 14, exp: 340, gold: 350, mod: { fire: 1.4, ice: .8 }, stun: .3, acts: [['gore', 3], ['stomp', 2], ['bloom', 1]], mats: [['antler', 1]], drop: { rarity: 2, unique: .45 } },
};

// 敵の行動
export const ENEMY_ACTS = {
  bite: { name: '噛みつき', type: 'phys', power: 1, target: 'one' },
  twin: { name: '連続噛み', type: 'phys', power: .65, target: 'one', hits: 2 },
  horn: { name: '角突き', type: 'phys', power: 1.1, target: 'one' },
  harden: { name: '殻を閉じる', type: 'buff', stat: 'def', value: 1.5, turns: 3 },
  pebble: { name: '石つぶて', type: 'magic', power: .95, target: 'one', elem: 'bash' },
  gaze: { name: '石化の視線', type: 'magic', power: .5, target: 'one', elem: 'volt', ail: ['stun', .35] },
  flap: { name: '羽ばたき', type: 'phys', power: .9, target: 'one' },
  powder: { name: '毒の燐粉', type: 'magic', power: .4, target: 'all', elem: 'bash', ail: ['poison', .35] },
  ray: { name: '翠の光線', type: 'magic', power: .75, target: 'all', elem: 'volt' },
  crush: { name: '押し潰し', type: 'phys', power: 1.35, target: 'one' },
  gore: { name: '角の突き上げ', type: 'phys', power: 1.15, target: 'one' },
  stomp: { name: '大地を踏む', type: 'phys', power: .7, target: 'all' },
  bloom: { name: '樹冠の恵み', type: 'selfheal', value: .06 },
};

// 階層
export const FLOORS = {
  1: {
    name: '地下1階　翠の回廊',
    // # 樹木　% 遺跡の壁　. 草地　, 石畳　D 扉　x 抜け道　< 入口　> 下り階段
    // c 宝箱　C 番人の宝箱　G 番人　g 採取場所　f 泉
    map: [
      '#####################',
      '#....c#.....#%%%%%%%#',
      '#.#####.###.#%,,,,>%#',
      '#.....#.#g#.D,,%%%%%#',
      '#####.#.#.#.#%,%f,,%#',
      '#####.#.#.#.#%,%%%,%#',
      '#####.#...#.#%,,,,,%#',
      '#####.#####.#%%%%%x%#',
      '###.............##.##',
      '###.###########.##.g#',
      '###.###########.##.##',
      '#c#.#####c#####.#c.##',
      '#.#.#####.#####.##.##',
      '#.#.............##.##',
      '#.#######.########.##',
      '#..................##',
      '#%%%D%%%#.######.####',
      '#%CG,,,%#.####c..####',
      '#%%%%%%%#<###########',
      '#####################',
    ],
    start: { x: 9, y: 17, dir: 0 },
    // 強敵の巡回路の角。1歩ごとに1マス進む
    foes: [{ enemy: 'stag', route: [[3, 8], [15, 8], [15, 13], [3, 13]], at: 6 }],
    // min 0=入口付近から、1=入口を離れた後、2=隊の平均がLv3以上
    groups: [
      { min: 0, list: [['wolf'], 3] }, { min: 0, list: [['beetle'], 2] }, { min: 0, list: [['moth'], 2] },
      { min: 1, list: [['wolf', 'wolf'], 3] }, { min: 1, list: [['beetle', 'wolf'], 2] }, { min: 0, list: [['mask'], 2] },
      { min: 2, list: [['moth', 'moth', 'wolf'], 2] }, { min: 2, list: [['beetle', 'mask'], 2] }, { min: 2, list: [['wolf', 'wolf', 'wolf'], 2] },
      { min: 2, list: [['mask', 'mask', 'moth'], 2] }, { min: 2, list: [['beetle', 'beetle', 'moth'], 2] },
    ],
    level: 1,
  },
};

export const MATERIALS = {
  fang: { name: '狼の牙', price: 11 }, mossfur: { name: '苔の毛皮', price: 15 }, shell: { name: '翡翠の甲殻', price: 14 },
  shard: { name: '石面の欠片', price: 15 }, dust: { name: '燐光の粉', price: 13 }, herb: { name: '薬草', price: 6 },
  resin: { name: '琥珀の樹液', price: 18 }, relic: { name: '古の核', price: 160 }, antler: { name: '樹冠の枝角', price: 260 },
};

export const ITEMS = {
  potion: { name: '傷薬', price: 20, heal: 45, target: 'ally', desc: '味方1人のHPを45回復します。' },
  potion2: { name: '良傷薬', price: 55, heal: 120, target: 'ally', unlock: { herb: 4 }, desc: '味方1人のHPを120回復します。' },
  tonic: { name: '気力の雫', price: 90, tp: 20, target: 'ally', unlock: { resin: 2 }, desc: '味方1人のTPを20回復します。' },
  antidote: { name: '解毒草', price: 15, cure: true, target: 'ally', desc: '味方1人の毒と麻痺を治療します。' },
  salts: { name: '気付け薬', price: 120, revive: .3, target: 'dead', desc: '戦闘不能の味方1人を復帰させます。' },
  bell: { name: '帰路の鈴', price: 60, field: 'return', desc: '探索中に使用すると、獲得品を保持したまま町へ戻ります。' },
};

// 装備の基本性能。unlock がある品は、素材の納品後に店へ並ぶ
export const GEAR = {
  sword1: { name: '鉄の剣', slot: 'weapon', kind: 'sword', look: 'iron', tier: 1, atk: 13, price: 120 },
  sword2: { name: '狼牙の剣', slot: 'weapon', kind: 'sword', look: 'fang', tier: 2, atk: 18, price: 320, unlock: { fang: 5 } },
  sword3: { name: '翡翠の剣', slot: 'weapon', kind: 'sword', look: 'jade', tier: 3, atk: 24, price: 780, unlock: { shell: 8, resin: 2 } },
  mace1: { name: '鉄の鎚矛', slot: 'weapon', kind: 'mace', look: 'iron', tier: 1, atk: 12, price: 120 },
  mace2: { name: '牙付きの鎚矛', slot: 'weapon', kind: 'mace', look: 'fang', tier: 2, atk: 17, price: 320, unlock: { fang: 4, shard: 2 } },
  mace3: { name: '翡翠の鎚矛', slot: 'weapon', kind: 'mace', look: 'jade', tier: 3, atk: 23, price: 780, unlock: { shell: 6, shard: 4 } },
  staff1: { name: '若枝の杖', slot: 'weapon', kind: 'staff', look: 'iron', tier: 1, atk: 5, mat: 12, price: 120 },
  staff2: { name: '白骨の杖', slot: 'weapon', kind: 'staff', look: 'fang', tier: 2, atk: 7, mat: 17, price: 320, unlock: { dust: 5 } },
  staff3: { name: '翡翠の杖', slot: 'weapon', kind: 'staff', look: 'jade', tier: 3, atk: 9, mat: 23, price: 780, unlock: { dust: 8, resin: 2 } },
  knife1: { name: '採集の小刀', slot: 'weapon', kind: 'knife', look: 'iron', tier: 1, atk: 9, mat: 7, price: 110 },
  knife2: { name: '牙の小刀', slot: 'weapon', kind: 'knife', look: 'fang', tier: 2, atk: 13, mat: 11, price: 300, unlock: { fang: 3, herb: 3 } },
  knife3: { name: '翡翠の小刀', slot: 'weapon', kind: 'knife', look: 'jade', tier: 3, atk: 17, mat: 15, price: 740, unlock: { shell: 5, herb: 8 } },
  cloth1: { name: '旅人の服', slot: 'body', kind: 'light', tier: 1, def: 4, mdf: 3, price: 60 },
  cloth2: { name: '苔織りの外套', slot: 'body', kind: 'light', tier: 2, def: 7, mdf: 7, price: 240, unlock: { mossfur: 4 } },
  cloth3: { name: '燐光の長衣', slot: 'body', kind: 'light', tier: 3, def: 10, mdf: 12, price: 620, unlock: { mossfur: 6, dust: 6 } },
  mail1: { name: '革の胴当て', slot: 'body', kind: 'heavy', tier: 1, def: 7, mdf: 1, price: 90 },
  mail2: { name: '甲殻の胴当て', slot: 'body', kind: 'heavy', tier: 2, def: 12, mdf: 3, price: 280, unlock: { shell: 5 } },
  mail3: { name: '石面の胸甲', slot: 'body', kind: 'heavy', tier: 3, def: 17, mdf: 6, price: 700, unlock: { shell: 8, shard: 6 } },
  cap1: { name: '布の頭巾', slot: 'head', kind: 'light', tier: 1, def: 2, mdf: 2, price: 40 },
  cap2: { name: '毛皮の帽子', slot: 'head', kind: 'light', tier: 2, def: 4, mdf: 4, price: 160, unlock: { mossfur: 2 } },
  helm2: { name: '石面の兜', slot: 'head', kind: 'heavy', tier: 2, def: 7, mdf: 2, price: 190, unlock: { shard: 4 } },
  helm3: { name: '翡翠の兜', slot: 'head', kind: 'heavy', tier: 3, def: 10, mdf: 4, price: 480, unlock: { shell: 7, shard: 5 } },
  charm1: { name: '木彫りの護符', slot: 'acc', kind: 'any', tier: 1, hp: 8, price: 80 },
  charm2: { name: '牙の首飾り', slot: 'acc', kind: 'any', tier: 2, atk: 4, price: 220, unlock: { fang: 6 } },
  charm3: { name: '燐光の指輪', slot: 'acc', kind: 'any', tier: 2, mat: 4, price: 220, unlock: { dust: 4 } },
  charm4: { name: '琥珀の腕輪', slot: 'acc', kind: 'any', tier: 3, hp: 16, tp: 6, price: 520, unlock: { resin: 5 } },
};

// 特殊効果。range は [最小, 最大]（tier 1）、step は tier ごとの加算
export const AFFIXES = {
  str: { label: '力', prefix: '剛力の', range: [1, 3], step: 1, slots: ['weapon', 'body', 'acc'] },
  vit: { label: '体', prefix: '堅牢な', range: [1, 3], step: 1, slots: ['head', 'body', 'acc'] },
  int: { label: '知', prefix: '叡智の', range: [1, 3], step: 1, slots: ['weapon', 'head', 'acc'] },
  agi: { label: '速', prefix: '疾風の', range: [1, 3], step: 1, slots: ['weapon', 'head', 'body', 'acc'] },
  luk: { label: '運', prefix: '幸運の', range: [1, 4], step: 1, slots: ['head', 'acc'] },
  hpp: { label: '最大HP', unit: '%', prefix: '生命の', range: [4, 9], step: 2, slots: ['head', 'body', 'acc'] },
  tpf: { label: '最大TP', prefix: '清明な', range: [2, 5], step: 2, slots: ['head', 'body', 'acc'] },
  atkp: { label: '攻撃力', unit: '%', prefix: '鋭利な', range: [4, 9], step: 2, slots: ['weapon', 'acc'] },
  matp: { label: '術攻撃力', unit: '%', prefix: '輝く', range: [4, 9], step: 2, slots: ['weapon', 'acc'] },
  defp: { label: '防御力', unit: '%', prefix: '重厚な', range: [5, 11], step: 2, slots: ['head', 'body'] },
  crit: { label: '会心率', unit: '%', prefix: '必中の', range: [3, 7], step: 1, slots: ['weapon', 'acc'] },
  leech: { label: '与えた損害をHPとして吸収', unit: '%', prefix: '渇望の', range: [2, 4], step: 1, slots: ['weapon'] },
  efire: { label: '通常攻撃に炎の追加損害', prefix: '烈火の', range: [5, 10], step: 4, slots: ['weapon'] },
  eice: { label: '通常攻撃に氷の追加損害', prefix: '凍てつく', range: [5, 10], step: 4, slots: ['weapon'] },
  evolt: { label: '通常攻撃に雷の追加損害', prefix: '雷鳴の', range: [5, 10], step: 4, slots: ['weapon'] },
  tpr: { label: '戦闘終了時のTP回復', prefix: '静謐な', range: [1, 2], step: 1, slots: ['head', 'body', 'acc'] },
  mf: { label: '良い装備の発見率', unit: '%', prefix: '探求者の', range: [8, 18], step: 4, slots: ['head', 'acc'] },
  xp: { label: '獲得経験値', unit: '%', prefix: '学び手の', range: [4, 9], step: 2, slots: ['head', 'acc'] },
  ward: { label: '状態異常を防ぐ確率', unit: '%', prefix: '清めの', range: [15, 30], step: 8, slots: ['head', 'body', 'acc'] },
  skill: { label: 'スキル', prefix: '継承の', range: [1, 1], step: 0, slots: ['weapon', 'body', 'acc'] },
};

// 固有品。effect はスキルの挙動を変える
export const UNIQUES = {
  gale: { name: '翠嵐', base: 'sword2', look: 'relic', fixed: [['agi', 4], ['atkp', 12]], tint: '#58d0a0', effect: 'whirl2', text: '旋風斬りが、続けて2回発動します。' },
  warden: { name: '樹守', base: 'mace2', look: 'relic', fixed: [['vit', 5], ['hpp', 12]], tint: '#e0844c', effect: 'coverheal', text: '全体防御の使用時に、味方全員のHPが回復します。' },
  firefly: { name: '蛍火', base: 'staff2', look: 'relic', fixed: [['int', 4], ['matp', 10]], tint: '#ffb040', effect: 'fireall', text: '炎の術が、敵全体に広がります（威力は7割）。' },
  dew: { name: '朝露', base: 'knife2', look: 'relic', fixed: [['int', 4], ['tpf', 10]], tint: '#68b8f0', effect: 'healcure', text: '手当てが、状態異常も治療します。' },
};

export const QUESTS = {
  map: { name: '地下1階の地図作成', from: '組合', text: '地下1階の6割以上を踏破してください。', kind: 'map', need: 60, gold: 300, items: { bell: 2 } },
  wolves: { name: '苔狼の間引き', from: '猟師', text: '苔狼を6体討伐してください。', kind: 'kill', enemy: 'wolf', need: 6, gold: 220, gear: 1 },
  herbs: { name: '薬草の調達', from: '施療院', text: '薬草を3個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'herb', need: 3, gold: 180, items: { potion2: 3 } },
  stairs: { name: '下層への道', from: '組合', text: '地下2階へ続く階段を発見してください。', kind: 'flag', flag: 'stairs', need: 1, gold: 450, items: { tonic: 2 } },
  guardian: { name: '古の仮面の討伐', from: '学者', text: '遺跡の小部屋を守る、古の仮面を討伐してください。', kind: 'kill', enemy: 'guardian', need: 1, gold: 600, gear: 3 },
  stag: { name: '樹冠の大鹿の討伐', from: '組合', text: '回廊を巡回する強敵、樹冠の大鹿を討伐してください。', kind: 'kill', enemy: 'stag', need: 1, gold: 1200, gear: 4 },
};

export const FACILITIES = [
  { id: 'guild', name: '開拓者組合', npc: 0, mark: [30, 101], stand: 52, desc: '開拓者の登録、編成、スキルの習得、装備の変更を行います。', hello: '樹海へ挑む者は、皆ここから始まる。準備は念入りにな。' },
  { id: 'shop', name: '樹紋商店', npc: 1, mark: [83, 91], stand: 46, desc: '道具と装備を売買します。素材を納品すると、品揃えが増えます。', hello: 'いらっしゃいませ。珍しい素材がございましたら、ぜひお見せください。' },
  { id: 'inn', name: '根宿', npc: 2, mark: [213, 90], stand: 50, desc: '宿泊すると、全員のHPとTPが回復します。', hello: 'お疲れさまでございます。温かい食事をご用意しております。' },
  { id: 'clinic', name: '施療院', npc: 3, mark: [254, 93], stand: 67, desc: '戦闘不能となった仲間を治療します。', hello: '負傷者はこちらへ。手遅れということは、まずありません。' },
  { id: 'tavern', name: '木洩れ日の酒場', short: '酒場', npc: 4, mark: [297, 103], stand: 48, desc: '依頼を受注し、達成後に報酬を受け取ります。', hello: 'よう、依頼なら掲示板に貼ってある。腕に見合ったものを選びな。' },
];
