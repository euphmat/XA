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

// 敵とその行動の定義は enemies.js、階層と地図の定義は floors.js
export { ENEMIES, ENEMY_ACTS } from './enemies.js';
export { FLOORS, DEEPEST } from './floors.js';

export const MATERIALS = {
  fang: { name: '狼の牙', price: 11 }, mossfur: { name: '苔の毛皮', price: 15 }, shell: { name: '翡翠の甲殻', price: 14 },
  shard: { name: '石面の欠片', price: 15 }, dust: { name: '燐光の粉', price: 13 }, herb: { name: '薬草', price: 6 },
  resin: { name: '琥珀の樹液', price: 18 }, relic: { name: '古の核', price: 160 }, antler: { name: '樹冠の枝角', price: 260 },
  frogskin: { name: '水蛙の皮', price: 22 }, jelly: { name: '海月の雫', price: 26 }, wing: { name: '蜻蛉の薄翅', price: 28 }, lotus: { name: '水蓮の実', price: 24 }, mistscale: { name: '霧鰐の背鱗', price: 420 },
  nectar: { name: '蜜壺の甘露', price: 38 }, silk: { name: '琥珀の糸', price: 42 }, heartwood: { name: '朽木の芯材', price: 46 }, redclaw: { name: '紅葉熊の大爪', price: 640 },
  soulember: { name: '幽灯の残り火', price: 58 }, plume: { name: '夜梟の風切羽', price: 62 }, rune: { name: '石兵の刻印', price: 70 }, moonstone: { name: '月長石', price: 48 }, moonheart: { name: '巨像の月核', price: 900 },
  whitebranch: { name: '守人の白枝', price: 84 }, prism: { name: '晶鱗', price: 92 }, skyfeather: { name: '翼蛇の風羽', price: 100 }, goldmane: { name: '獅子の金鬣', price: 1250 }, amberheart: { name: '樹心の琥珀', price: 3000 },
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

// floor は、依頼が掲示板に並ぶ階（その階に到達すると受注できる）と、報酬の装備の水準を表す
export const QUESTS = {
  map: { name: '地下1階の地図作成', from: '組合', text: '地下1階の6割以上を踏破してください。', kind: 'map', floor: 1, need: 60, gold: 300, items: { bell: 2 } },
  wolves: { name: '苔狼の間引き', from: '猟師', text: '苔狼を6体討伐してください。', kind: 'kill', enemy: 'wolf', floor: 1, need: 6, gold: 220, gear: 1 },
  herbs: { name: '薬草の調達', from: '施療院', text: '薬草を3個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'herb', floor: 1, need: 3, gold: 180, items: { potion2: 3 } },
  stairs: { name: '下層への道', from: '組合', text: '地下2階へ続く階段を発見してください。', kind: 'flag', flag: 'stairs', floor: 1, need: 1, gold: 450, items: { tonic: 2 } },
  guardian: { name: '古の仮面の討伐', from: '学者', text: '遺跡の小部屋を守る、古の仮面を討伐してください。', kind: 'kill', enemy: 'guardian', floor: 1, need: 1, gold: 600, gear: 3 },
  stag: { name: '樹冠の大鹿の討伐', from: '組合', text: '回廊を巡回する強敵、樹冠の大鹿を討伐してください。', kind: 'kill', enemy: 'stag', floor: 1, need: 1, gold: 1200, gear: 4 },
  map2: { name: '地下2階の地図作成', from: '組合', text: '地下2階の6割以上を踏破してください。', kind: 'map', floor: 2, need: 60, gold: 700, items: { bell: 2, tonic: 2 } },
  lotus: { name: '水蓮の実の調達', from: '根宿', text: '水蓮の実を4個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'lotus', floor: 2, need: 4, gold: 600, items: { potion2: 4 } },
  croc: { name: '霧纏いの大鰐の討伐', from: '漁師', text: '水郷を泳ぎ回る強敵、霧纏いの大鰐を討伐してください。', kind: 'kill', enemy: 'croc', floor: 2, need: 1, gold: 2000, gear: 3 },
  spiders: { name: '琥珀蜘蛛の間引き', from: '仕立屋', text: '琥珀蜘蛛を8体討伐してください。', kind: 'kill', enemy: 'spider', floor: 3, need: 8, gold: 1100, gear: 2 },
  map3: { name: '地下3階の地図作成', from: '組合', text: '地下3階の6割以上を踏破してください。', kind: 'map', floor: 3, need: 60, gold: 1100, items: { bell: 2, salts: 2 } },
  bear: { name: '紅葉熊の討伐', from: '猟師', text: '根窟に棲む強敵、紅葉熊を討伐してください。', kind: 'kill', enemy: 'bear', floor: 3, need: 1, gold: 3000, gear: 3 },
  moonstone: { name: '月長石の採掘', from: '学者', text: '月長石を4個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'moonstone', floor: 4, need: 4, gold: 1500, items: { tonic: 4 } },
  map4: { name: '地下4階の地図作成', from: '組合', text: '地下4階の6割以上を踏破してください。', kind: 'map', floor: 4, need: 60, gold: 1600, items: { bell: 2, salts: 3 } },
  golem: { name: '月影の巨像の討伐', from: '学者', text: '祭殿を見張る強敵、月影の巨像を討伐してください。', kind: 'kill', enemy: 'golem', floor: 4, need: 1, gold: 4200, gear: 4 },
  lion: { name: '翠角の獅子の討伐', from: '組合', text: '聖域を巡る強敵、翠角の獅子を討伐してください。', kind: 'kill', enemy: 'lion', floor: 5, need: 1, gold: 5600, gear: 4 },
  dragon: { name: '樹心の古竜', from: '組合', text: '聖域の最奥に眠る、樹心の古竜を討伐してください。', kind: 'kill', enemy: 'dragon', floor: 5, need: 1, gold: 12000, gear: 4 },
};

export const FACILITIES = [
  { id: 'guild', name: '開拓者組合', npc: 0, mark: [30, 101], stand: 52, desc: '開拓者の登録、編成、スキルの習得、装備の変更を行います。', hello: '樹海へ挑む者は、皆ここから始まる。準備は念入りにな。' },
  { id: 'shop', name: '樹紋商店', npc: 1, mark: [83, 91], stand: 46, desc: '道具と装備を売買します。素材を納品すると、品揃えが増えます。', hello: 'いらっしゃいませ。珍しい素材がございましたら、ぜひお見せください。' },
  { id: 'inn', name: '根宿', npc: 2, mark: [213, 90], stand: 50, desc: '宿泊すると、全員のHPとTPが回復します。', hello: 'お疲れさまでございます。温かい食事をご用意しております。' },
  { id: 'clinic', name: '施療院', npc: 3, mark: [254, 93], stand: 67, desc: '戦闘不能となった仲間を治療します。', hello: '負傷者はこちらへ。手遅れということは、まずありません。' },
  { id: 'tavern', name: '木洩れ日の酒場', short: '酒場', npc: 4, mark: [297, 103], stand: 48, desc: '依頼を受注し、達成後に報酬を受け取ります。', hello: 'よう、依頼なら掲示板に貼ってある。腕に見合ったものを選びな。' },
];
