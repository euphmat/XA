// ゲームの定義データ。数値の調整は、原則としてこのファイルだけで行う。

/** レア度。affixes は付加性能の数、scale は基本性能の倍率。強さの段階を表す等級（★）とは別に決まる */
export const RARITY = [
  { name: '並', color: '#e6efe6', affixes: 0, scale: 1.0 },
  { name: '良', color: '#8fdc9a', affixes: 1, scale: 1.04 },
  { name: '優', color: '#7cc4e8', affixes: 2, scale: 1.08 },
  { name: '稀', color: '#c79bf0', affixes: 3, scale: 1.13 },
  { name: '極', color: '#ffb45c', affixes: 4, scale: 1.2 },
];

export const STATS = { str: '力', vit: '体', int: '知', agi: '速', luk: '運' };
export const SLOTS = { weapon: '武器', head: '頭', body: '体', hand: '腕', foot: '足', acc: '装飾' };
// 属性の定義は elements.js、状態異常の定義は ails.js
export { ELEMENT, ELEMENTS, INFUSE } from './elements.js';
export { AILS, AIL } from './ails.js';

// base=レベル1の値、grow=1レベルごとの上昇、weapon=装備できる武器の種類、elem=通常攻撃の属性
// ranged=後列でも威力が低下しない、plain=通常攻撃の内容（hits=段数、power=1段の威力、magic=術として扱う）、grip=武器の持ち方（gfx.js）
export const JOBS = {
  swordsman: {
    name: '剣士', row: 0, weapon: 'sword', elem: 'cut', armor: ['light', 'heavy'],
    desc: '剣で前線を担います。一撃の威力、手数、炎の剣のいずれかを極められます。',
    base: { hp: 64, tp: 22, str: 13, vit: 9, int: 5, agi: 11, luk: 8 },
    grow: { hp: 9, tp: 2.4, str: 1.8, vit: 1.1, int: .4, agi: 1.2, luk: .8 },
  },
  guard: {
    name: '盾兵', row: 1, weapon: 'mace', elem: 'bash', armor: ['light', 'heavy'],
    desc: '攻撃を引き受け、味方を守ります。守護、反撃、打撃のいずれかを極められます。',
    base: { hp: 80, tp: 20, str: 10, vit: 13, int: 5, agi: 6, luk: 7 },
    grow: { hp: 12, tp: 2, str: 1.3, vit: 1.9, int: .5, agi: .7, luk: .7 },
  },
  mage: {
    name: '術師', row: 2, weapon: 'staff', elem: 'bash', armor: ['light'],
    desc: '炎、氷、雷の術で弱点を突きます。打たれ弱いため、後列に適しています。',
    base: { hp: 46, tp: 38, str: 5, vit: 6, int: 14, agi: 8, luk: 8 },
    grow: { hp: 6, tp: 4.6, str: .5, vit: .7, int: 2, agi: 1, luk: .8 },
  },
  healer: {
    name: '薬師', row: 3, weapon: 'knife', elem: 'cut', armor: ['light'],
    desc: '味方の傷と状態異常を治療します。毒薬や、味方を強化する霊薬の道にも進めます。',
    base: { hp: 54, tp: 34, str: 8, vit: 8, int: 11, agi: 9, luk: 10 },
    grow: { hp: 7, tp: 4, str: 1.1, vit: 1, int: 1.5, agi: 1, luk: 1 },
  },
  archer: {
    name: 'アーチャー', row: 4, weapon: 'bow', elem: 'stab', armor: ['light'], ranged: true, grip: 'off',
    desc: '弓で敵を射抜きます。後列からでも威力が低下しません。狙撃、属性の矢、罠のいずれかを極められます。',
    base: { hp: 54, tp: 25, str: 12, vit: 7, int: 7, agi: 12, luk: 12 },
    grow: { hp: 7.4, tp: 2.8, str: 1.65, vit: .85, int: .7, agi: 1.25, luk: 1.2 },
  },
  summoner: {
    name: 'サモナー', row: 5, weapon: 'tome', elem: 'light', armor: ['light'], plain: { magic: true, power: .75 },
    desc: '精霊や幻獣を召喚します。召喚獣は数ターンの間とどまり、自動で行動します。打たれ弱いため、後列に適しています。',
    base: { hp: 45, tp: 40, str: 5, vit: 6, int: 13, agi: 8, luk: 9 },
    grow: { hp: 5.9, tp: 4.9, str: .5, vit: .7, int: 1.9, agi: .95, luk: .9 },
  },
  dual: {
    name: '双剣士', row: 6, weapon: 'twin', elem: 'cut', armor: ['light'], plain: { hits: 2, power: .58 }, grip: 'both',
    desc: '両手の剣で、続けざまに斬ります。通常攻撃は2回命中します。手数、回避、裂傷のいずれかを極められます。',
    base: { hp: 57, tp: 23, str: 12, vit: 7, int: 5, agi: 14, luk: 9 },
    grow: { hp: 7.9, tp: 2.5, str: 1.65, vit: .9, int: .4, agi: 1.45, luk: .95 },
  },
  reaper: {
    name: 'リーパー', row: 7, weapon: 'scythe', elem: 'cut', armor: ['light', 'heavy'],
    desc: '大鎌で弱った敵にとどめを刺します。呪いで敵を蝕む道や、自分のHPを力に変える道にも進めます。',
    base: { hp: 68, tp: 22, str: 14, vit: 8, int: 8, agi: 8, luk: 7 },
    grow: { hp: 9.6, tp: 2.4, str: 1.9, vit: 1, int: .8, agi: .9, luk: .75 },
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
  antidote: { name: '解毒草', price: 15, cure: true, target: 'ally', desc: '味方1人の状態異常を、すべて治療します。' },
  salts: { name: '気付け薬', price: 120, revive: .3, target: 'dead', desc: '戦闘不能の味方1人を復帰させます。' },
  bell: { name: '帰路の鈴', price: 60, field: 'return', desc: '探索中に使用すると、獲得品を保持したまま町へ戻ります。' },
};

// 装備の素体は gear.js、付加性能は affixes.js、固有効果は arcana.js（スキルの定義を参照するため、ここからは出力しない）
import { GEAR } from './gear.js';
export { GEAR };
export { AFFIXES } from './affixes.js';

// 納品の条件のうち、まだ入手できない素材は、手に入る素材で代用する。素材が MATERIALS に加わると、本来の条件に戻る
const STAND_IN = {
  mossfur: 'snakeskin', shell: 'scythe', resin: 'tusk', herb: 'spiritnut', relic: 'twinfang', frogskin: 'crabshell', wing: 'voltfin heronquill', jelly: 'mistdrop', lotus: 'reed lotusshell', mistscale: 'towershell',
  nectar: 'stinger', heartwood: 'digclaw legplate ore', silk: 'emberskin copperwing', redclaw: 'amberplate goldsilk sandjaw crimsonwing', rune: 'gargstone oldplate', plume: 'nightfur', moonstone: 'moonglass', soulember: 'shadowcloth', moonheart: 'riddlestone crescentfang nightmane reapersickle',
  skyfeather: 'sunfeather goldhalo songpetal', whitebranch: 'whitehorn', prism: 'ambercrystal', goldmane: 'whitecore seraphwing flameplume', amberheart: 'hydrahorn goldfruit',
};
for (const g of Object.values(GEAR)) if (g.unlock) {
  const o = {}; for (const [m, n] of Object.entries(g.unlock)) { const k = MATERIALS[m] ? m : Object.keys(STAND_IN).find((x) => STAND_IN[x].split(' ').includes(m)) || m; o[k] = Math.max(o[k] || 0, n); } g.unlock = o;
}

// floor は、依頼が掲示板に並ぶ階（その階に到達すると受注できる）と、報酬の装備の水準を表す
export const QUESTS = {
  map: { name: '地下1階の地図作成', from: 'ギルド', text: '地下1階の6割以上を踏破してください。', kind: 'map', floor: 1, need: 60, gold: 300, items: { bell: 2 } },
  wolves: { name: '苔狼の間引き', from: '猟師', text: '苔狼を6体討伐してください。', kind: 'kill', enemy: 'wolf', floor: 1, need: 6, gold: 220, gear: 1 },
  herbs: { name: '薬草の調達', from: '宿屋', text: '薬草を3個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'herb', floor: 1, need: 3, gold: 180, items: { potion2: 3 } },
  stairs: { name: '下層への道', from: 'ギルド', text: '地下2階へ続く階段を発見してください。', kind: 'flag', flag: 'stairs', floor: 1, need: 1, gold: 450, items: { tonic: 2 } },
  guardian: { name: '古の仮面の討伐', from: '学者', text: '遺跡の小部屋を守る、古の仮面を討伐してください。', kind: 'kill', enemy: 'guardian', floor: 1, need: 1, gold: 600, gear: 3 },
  stag: { name: '樹冠の大鹿の討伐', from: 'ギルド', text: '回廊を巡回する強敵、樹冠の大鹿を討伐してください。', kind: 'kill', enemy: 'stag', floor: 1, need: 1, gold: 1200, gear: 4 },
  map2: { name: '地下2階の地図作成', from: 'ギルド', text: '地下2階の6割以上を踏破してください。', kind: 'map', floor: 2, need: 60, gold: 700, items: { bell: 2, tonic: 2 } },
  lotus: { name: '水蓮の実の調達', from: '宿屋', text: '水蓮の実を4個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'lotus', floor: 2, need: 4, gold: 600, items: { potion2: 4 } },
  croc: { name: '霧纏いの大鰐の討伐', from: '漁師', text: '水郷を泳ぎ回る強敵、霧纏いの大鰐を討伐してください。', kind: 'kill', enemy: 'croc', floor: 2, need: 1, gold: 2000, gear: 3 },
  spiders: { name: '琥珀蜘蛛の間引き', from: '仕立屋', text: '琥珀蜘蛛を8体討伐してください。', kind: 'kill', enemy: 'spider', floor: 3, need: 8, gold: 1100, gear: 2 },
  map3: { name: '地下3階の地図作成', from: 'ギルド', text: '地下3階の6割以上を踏破してください。', kind: 'map', floor: 3, need: 60, gold: 1100, items: { bell: 2, salts: 2 } },
  bear: { name: '紅葉熊の討伐', from: '猟師', text: '根窟に棲む強敵、紅葉熊を討伐してください。', kind: 'kill', enemy: 'bear', floor: 3, need: 1, gold: 3000, gear: 3 },
  moonstone: { name: '月長石の採掘', from: '学者', text: '月長石を4個納めてください。報告時に引き取ります。', kind: 'mat', mat: 'moonstone', floor: 4, need: 4, gold: 1500, items: { tonic: 4 } },
  map4: { name: '地下4階の地図作成', from: 'ギルド', text: '地下4階の6割以上を踏破してください。', kind: 'map', floor: 4, need: 60, gold: 1600, items: { bell: 2, salts: 3 } },
  golem: { name: '月影の巨像の討伐', from: '学者', text: '祭殿を見張る強敵、月影の巨像を討伐してください。', kind: 'kill', enemy: 'golem', floor: 4, need: 1, gold: 4200, gear: 4 },
  lion: { name: '翠角の獅子の討伐', from: 'ギルド', text: '聖域を巡る強敵、翠角の獅子を討伐してください。', kind: 'kill', enemy: 'lion', floor: 5, need: 1, gold: 5600, gear: 4 },
  dragon: { name: '樹心の古竜', from: 'ギルド', text: '聖域の最奥に眠る、樹心の古竜を討伐してください。', kind: 'kill', enemy: 'dragon', floor: 5, need: 1, gold: 12000, gear: 4 },
};

// 町の施設。並び順は、町の画面の選択肢の順になる
export const FACILITIES = [
  { id: 'gate', name: '樹海' },
  { id: 'guild', name: 'ギルド', npc: 0, desc: '冒険者の登録と、メンバーの編成を行います。', hello: '樹海へ挑む者は、皆ここから始まる。準備は念入りにな。' },
  { id: 'shop', name: 'ショップ', npc: 1, desc: 'アイテムと装備を売買します。素材を納品すると、品揃えが増えます。', hello: 'いらっしゃいませ。珍しい素材がございましたら、ぜひお見せください。' },
  { id: 'inn', name: '宿屋', npc: 2, desc: '宿泊すると、全員のHPとTPが回復します。戦闘不能の仲間は、治療費を加えて治療します。', hello: 'お疲れさまでございます。温かい食事をご用意しております。' },
  { id: 'tavern', name: '木洩れ日の酒場', short: '酒場', npc: 4, desc: '依頼を受注し、達成後に報酬を受け取ります。', hello: 'よう、依頼なら掲示板に貼ってある。腕に見合ったものを選びな。' },
];
