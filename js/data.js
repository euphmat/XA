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
    desc: '剣で前線を担います。一撃の威力、手数、炎の剣のいずれかを極められます。',
    base: { hp: 64, tp: 22, str: 13, vit: 9, int: 5, agi: 11, luk: 8 },
    grow: { hp: 9, tp: 2.4, str: 1.8, vit: 1.1, int: .4, agi: 1.2, luk: .8 },
  },
  guard: {
    name: '盾兵', row: 1, weapon: 'mace', armor: ['light', 'heavy'],
    desc: '攻撃を引き受け、味方を守ります。守護、反撃、打撃のいずれかを極められます。',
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
    desc: '味方の傷と状態異常を治療します。毒薬や、味方を強化する霊薬の道にも進めます。',
    base: { hp: 54, tp: 34, str: 8, vit: 8, int: 11, agi: 9, luk: 10 },
    grow: { hp: 7, tp: 4, str: 1.1, vit: 1, int: 1.5, agi: 1, luk: 1 },
  },
};

// スキルとスキルツリーの定義は skills.js
export { SKILLS, TIERS, PATHS, COMMON, MODS, isGood, skillsOf } from './skills.js';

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

// 装備、付加性能、固有装備の定義は gear.js
export { GEAR, AFFIXES, UNIQUES, TIER_MAX, touches } from './gear.js';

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
