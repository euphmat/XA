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
// plain=通常攻撃の内容（hits=段数、power=1段の威力、magic=術として扱う）、grip=武器の持ち方（gfx.js）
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
    desc: '炎、氷、雷の術で弱点を突きます。打たれ弱いため、後衛でBPを蓄え、好機に前へ出る戦い方に適しています。',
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
    name: 'アーチャー', row: 4, weapon: 'bow', elem: 'stab', armor: ['light'], grip: 'off',
    desc: '弓で敵を射抜きます。後衛にいる間も、前の味方に合わせて必ず援護射撃を行います。狙撃、属性の矢、罠のいずれかを極められます。',
    base: { hp: 54, tp: 25, str: 12, vit: 7, int: 7, agi: 12, luk: 12 },
    grow: { hp: 7.4, tp: 2.8, str: 1.65, vit: .85, int: .7, agi: 1.25, luk: 1.2 },
  },
  summoner: {
    name: 'サモナー', row: 5, weapon: 'tome', elem: 'light', armor: ['light'], plain: { magic: true, power: .75 },
    desc: '精霊や幻獣を召喚します。召喚獣は数ターンの間とどまり、自動で行動します。呼び出した後は、後衛に下がっても行動を続けます。',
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
export { SKILLS, TIERS, PATHS, COMMON, REAR, MODS, isGood, skillsOf, fusesOf } from './skills.js';
export { REAR_TEXT } from './skills-rear.js';

// 敵とその行動の定義は enemies.js、階層と地図の定義は floors.js
export { ENEMIES, ENEMY_ACTS } from './enemies.js';
export { FLOORS, AREAS, DEEPEST } from './floors.js';

/** 素材。敵が落とす品と、採取できる品（各領域の先頭）。price は納品時の代金 */
export const MATERIALS = {
  // 翠の回廊
  herb: { name: '薬草', price: 6 }, resin: { name: '琥珀の樹液', price: 18 }, fang: { name: '狼の牙', price: 11 }, mossfur: { name: '苔の毛皮', price: 15 },
  shell: { name: '翡翠の甲殻', price: 12 }, shard: { name: '石面の欠片', price: 12 }, dust: { name: '燐光の粉', price: 12 }, snakeskin: { name: '蔦蛇の鱗皮', price: 25 },
  scythe: { name: '蟷螂の青鎌', price: 35 }, tusk: { name: '猪の根牙', price: 35 }, spiritnut: { name: '木霊の実', price: 47 }, relic: { name: '古の核', price: 190 },
  antler: { name: '樹冠の枝角', price: 350 }, queensting: { name: '女王蜂の翠針', price: 630 }, mossback: { name: '大猿の苔背', price: 850 }, twinfang: { name: '双頭蛇の毒牙', price: 1100 },
  jadefang: { name: '剣虎の翠牙', price: 1380 }, kingbark: { name: '樹王の冠枝', price: 3060 },
  // 霧雨の水郷
  lotus: { name: '水蓮の実', price: 60 }, reed: { name: '霧葦', price: 45 }, frogskin: { name: '水蛙の皮', price: 82 }, jelly: { name: '海月の雫', price: 82 },
  wing: { name: '蜻蛉の薄翅', price: 82 }, crabshell: { name: '沢蟹の甲', price: 94 }, heronquill: { name: '霧鷺の蓑羽', price: 94 }, voltfin: { name: '雷鰻の電鰭', price: 110 },
  lotusshell: { name: '蓮亀の甲羅', price: 130 }, mistdrop: { name: '水精の霧玉', price: 130 }, mistscale: { name: '霧鰐の背鱗', price: 1800 }, cloudfin: { name: '大エイの雲鰭', price: 2040 },
  towershell: { name: '宿借の塔殻', price: 2420 }, mirrorhoof: { name: '幻馬の鏡蹄', price: 2690 }, toadoil: { name: '大蝦蟇の霊油', price: 2970 }, queenveil: { name: '女王の水衣', price: 6280 },
  // 朽葉の根窟
  ore: { name: '根窟の琥珀鉱', price: 130 }, nectar: { name: '蜜壺の甘露', price: 160 }, silk: { name: '琥珀の糸', price: 160 }, heartwood: { name: '朽木の芯材', price: 160 },
  copperwing: { name: '蝙蝠の赤銅膜', price: 180 }, digclaw: { name: '土竜の掘爪', price: 180 }, stinger: { name: '蠍の紅針', price: 200 }, emberskin: { name: '山椒魚の熾皮', price: 220 },
  legplate: { name: '百足の節甲', price: 220 }, redclaw: { name: '紅葉熊の大爪', price: 3420 }, sandjaw: { name: '蟻地獄の大顎', price: 3740 }, crimsonwing: { name: '夜王の紅翼', price: 4080 },
  amberplate: { name: '大蠍の琥珀甲', price: 4430 }, rootcore: { name: '巨蟲の根核', price: 4790 }, goldsilk: { name: '織姫の金糸', price: 10240 },
  // 月影の祭殿
  moonstone: { name: '月長石', price: 240 }, soulember: { name: '幽灯の残り火', price: 270 }, plume: { name: '夜梟の風切羽', price: 270 }, rune: { name: '石兵の刻印', price: 270 },
  moonglass: { name: '月鏡の破片', price: 290 }, gargstone: { name: '魔像の翼石', price: 290 }, nightfur: { name: '黒豹の宵毛皮', price: 310 }, shadowcloth: { name: '神官の影布', price: 330 },
  oldplate: { name: '古鎧の鋼片', price: 330 }, moonheart: { name: '巨像の月核', price: 5360 }, reapersickle: { name: '刈手の鎌刃', price: 5760 }, crescentfang: { name: '双頭犬の三日月牙', price: 6180 },
  riddlestone: { name: '獅身像の謎石', price: 6610 }, nightmane: { name: '黒馬の夜鬣', price: 7050 }, eclipsecrown: { name: '巫王の月蝕冠', price: 14680 },
  // 樹心の聖域
  goldfruit: { name: '聖樹の金果', price: 340 }, whitebranch: { name: '守人の白枝', price: 380 }, prism: { name: '晶鱗', price: 380 }, skyfeather: { name: '翼蛇の風羽', price: 380 },
  ambercrystal: { name: '琥珀の結晶', price: 400 }, sunfeather: { name: '鷲獅子の陽羽', price: 400 }, whitehorn: { name: '一角獣の白角', price: 430 }, songpetal: { name: '歌い手の花弁', price: 440 },
  goldhalo: { name: '御使いの金環', price: 440 }, goldmane: { name: '獅子の金鬣', price: 7510 }, flameplume: { name: '霊鳥の焔羽', price: 7980 }, whitecore: { name: '守護者の白核', price: 8460 },
  hydrahorn: { name: '多頭竜の晶角', price: 8710 }, seraphwing: { name: '熾天の樹翼', price: 9220 }, amberheart: { name: '樹心の琥珀', price: 19360 },
};

import { ITEMS } from './goods.js';
export { ITEMS };

// 装備の素体は gear.js、付加性能は affixes.js、固有効果は arcana.js（スキルの定義を参照するため、ここからは出力しない）
import { GEAR } from './gear.js';
export { GEAR };
export { AFFIXES } from './affixes.js';

// 依頼の定義は quests.js
export { QUESTS } from './quests.js';

// 町の施設。並び順は、町の画面の選択肢の順になる
export const FACILITIES = [
  { id: 'gate', name: '樹海' },
  { id: 'guild', name: 'ギルド', npc: 0, desc: '冒険者の登録と、メンバーの編成を行います。', hello: '樹海へ挑む者は、皆ここから始まる。準備は念入りにな。' },
  { id: 'shop', name: 'ショップ', npc: 1, desc: 'アイテムと装備を売買します。素材を納品すると、品揃えが増えます。', hello: 'いらっしゃいませ。珍しい素材がございましたら、ぜひお見せください。' },
  { id: 'inn', name: '宿屋', npc: 2, desc: '宿泊すると、全員のHPとTPが回復します。戦闘不能の仲間は、治療費を加えて治療します。', hello: 'お疲れさまでございます。温かい食事をご用意しております。' },
  { id: 'tavern', name: '木洩れ日の酒場', short: '酒場', npc: 4, desc: '依頼を受注し、達成後に報酬を受け取ります。', hello: 'よう、依頼なら掲示板に貼ってある。腕に見合ったものを選びな。' },
];
