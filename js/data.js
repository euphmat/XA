// ゲームの定義データ。数値の調整は、原則としてこのファイルだけで行う。

/** レア度。affixes は付加性能の数、scale は基本性能の倍率。強さの段階を表す等級（★）とは別に決まる */
export const RARITY = [
  { name: 'ノーマル', color: '#e6efe6', affixes: 0, scale: 1.0 },
  { name: 'グッド', color: '#8fdc9a', affixes: 1, scale: 1.04 },
  { name: 'レア', color: '#7cc4e8', affixes: 2, scale: 1.08 },
  { name: 'エピック', color: '#c79bf0', affixes: 3, scale: 1.13 },
  { name: 'レジェンド', color: '#ffb45c', affixes: 4, scale: 1.2 },
];

export const STATS = { str: 'パワー', vit: 'タフネス', int: 'マジック', agi: 'スピード', luk: 'ラック' };
export const SLOTS = { weapon: '武器', head: '頭', body: '体', hand: '腕', foot: '足', acc: 'アクセサリー' };
// 属性の定義は elements.js、状態異常の定義は ails.js
export { ELEMENT, ELEMENTS, INFUSE } from './elements.js';
export { AILS, AIL } from './ails.js';

// base=レベル1の値、grow=1レベルごとの上昇、weapon=装備できる武器の種類、elem=通常攻撃の属性
// plain=通常攻撃の内容（hits=段数、power=1段の威力、magic=術として扱う）、grip=武器の持ち方（gfx.js）
export const JOBS = {
  swordsman: {
    name: 'ソードマン', row: 0, weapon: 'sword', elem: 'cut', armor: ['light', 'heavy'],
    desc: '剣で前線に立つアタッカーです。一撃の威力、手数、炎の剣から、伸ばしたい力を選べます。',
    base: { hp: 64, tp: 22, str: 13, vit: 9, int: 5, agi: 11, luk: 8 },
    grow: { hp: 9, tp: 2.4, str: 1.8, vit: 1.1, int: .4, agi: 1.2, luk: .8 },
  },
  guard: {
    name: 'ホプリタイ', row: 1, weapon: 'mace', elem: 'bash', armor: ['light', 'heavy'],
    desc: '攻撃を引き受け、盾で味方を守ります。ガード、カウンター、メイスから、伸ばしたい力を選べます。',
    base: { hp: 80, tp: 20, str: 10, vit: 13, int: 5, agi: 6, luk: 7 },
    grow: { hp: 12, tp: 2, str: 1.3, vit: 1.9, int: .5, agi: .7, luk: .7 },
  },
  mage: {
    name: 'ウィザード', row: 2, weapon: 'staff', elem: 'bash', armor: ['light'],
    desc: '炎、氷、雷の魔法で弱点を突きます。打たれ弱いため、後衛でBPをため、チャンスに前へ出る戦い方が向いています。',
    base: { hp: 46, tp: 38, str: 5, vit: 6, int: 14, agi: 8, luk: 8 },
    grow: { hp: 6, tp: 4.6, str: .5, vit: .7, int: 2, agi: 1, luk: .8 },
  },
  healer: {
    name: 'ヒーラー', row: 3, weapon: 'knife', elem: 'cut', armor: ['light'],
    desc: '味方のHPと状態異常を回復します。毒で攻めたり、味方を強化したりすることもできます。',
    base: { hp: 54, tp: 34, str: 8, vit: 8, int: 11, agi: 9, luk: 10 },
    grow: { hp: 7, tp: 4, str: 1.1, vit: 1, int: 1.5, agi: 1, luk: 1 },
  },
  archer: {
    name: 'アーチャー', row: 4, weapon: 'bow', elem: 'stab', armor: ['light'], grip: 'off',
    desc: '弓で敵をうち抜きます。後衛にいる間も、前の味方に合わせて必ず援護射撃を行います。スナイプ、属性の矢、ワナから、伸ばしたい力を選べます。',
    base: { hp: 54, tp: 25, str: 12, vit: 7, int: 7, agi: 12, luk: 12 },
    grow: { hp: 7.4, tp: 2.8, str: 1.65, vit: .85, int: .7, agi: 1.25, luk: 1.2 },
  },
  summoner: {
    name: 'サモナー', row: 5, weapon: 'tome', elem: 'light', armor: ['light'], plain: { magic: true, power: .75 },
    desc: '精霊や幻獣を召喚します。召喚獣は数ターンの間、自動で行動します。呼び出した後は、後衛に下がっても行動を続けます。',
    base: { hp: 45, tp: 40, str: 5, vit: 6, int: 13, agi: 8, luk: 9 },
    grow: { hp: 5.9, tp: 4.9, str: .5, vit: .7, int: 1.9, agi: .95, luk: .9 },
  },
  dual: {
    name: 'ブレードダンサー', row: 6, weapon: 'twin', elem: 'cut', armor: ['light'], plain: { hits: 2, power: .58 }, grip: 'both',
    desc: '両手の剣で、連続で斬ります。通常攻撃は2回当たります。手数、回避、出血から、伸ばしたい力を選べます。',
    base: { hp: 57, tp: 23, str: 12, vit: 7, int: 5, agi: 14, luk: 9 },
    grow: { hp: 7.9, tp: 2.5, str: 1.65, vit: .9, int: .4, agi: 1.45, luk: .95 },
  },
  reaper: {
    name: 'リーパー', row: 7, weapon: 'scythe', elem: 'cut', armor: ['light', 'heavy'],
    desc: '大鎌で弱った敵にとどめを刺します。呪いで敵を弱らせたり、自分のHPを力に変えたりすることもできます。',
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
  herb: { name: 'ハーブ', price: 6 }, resin: { name: 'アンバーシロップ', price: 18 }, fang: { name: 'ウルフの牙', price: 11 }, mossfur: { name: 'フォレストファー', price: 15 },
  shell: { name: 'ビートルの殻', price: 12 }, shard: { name: 'ストーンのかけら', price: 12 }, dust: { name: 'バタフライの粉', price: 12 }, snakeskin: { name: 'スネークの皮', price: 25 },
  scythe: { name: 'マンティスのカマ', price: 35 }, tusk: { name: 'ボアの牙', price: 35 }, spiritnut: { name: 'コダマの実', price: 47 }, relic: { name: 'エンシェントコア', price: 190 },
  antler: { name: 'キングディアの角', price: 350 }, queensting: { name: 'クイーンビーの針', price: 630 }, mossback: { name: 'コングの毛皮', price: 850 }, twinfang: { name: 'サーペントの毒牙', price: 1100 },
  jadefang: { name: 'サーベルタイガーの牙', price: 1380 }, kingbark: { name: 'キングトレントの枝', price: 3060 },
  // 霧雨の水郷
  lotus: { name: 'ロータスの実', price: 60 }, reed: { name: 'ミストリーフ', price: 45 }, frogskin: { name: 'フロッグの皮', price: 82 }, jelly: { name: 'ジェリーのしずく', price: 82 },
  wing: { name: 'ドラゴンフライの羽', price: 82 }, crabshell: { name: 'クラブの甲羅', price: 94 }, heronquill: { name: 'ヘロンの羽', price: 94 }, voltfin: { name: 'イールの電気ヒレ', price: 110 },
  lotusshell: { name: 'タートルの甲羅', price: 130 }, mistdrop: { name: 'フェアリーのしずく', price: 130 }, mistscale: { name: 'クロコダイルのウロコ', price: 1800 }, cloudfin: { name: 'マンタのヒレ', price: 2040 },
  towershell: { name: 'ヤドカリの殻', price: 2420 }, mirrorhoof: { name: 'ケルピーのひづめ', price: 2690 }, toadoil: { name: 'トードのオイル', price: 2970 }, queenveil: { name: 'クイーンジェリーのベール', price: 6280 },
  // 朽葉の根窟
  ore: { name: 'アンバー鉱石', price: 130 }, nectar: { name: 'ハニーネクター', price: 160 }, silk: { name: 'アンバーの糸', price: 160 }, heartwood: { name: 'トレントの木材', price: 160 },
  copperwing: { name: 'バットの羽', price: 180 }, digclaw: { name: 'モールの爪', price: 180 }, stinger: { name: 'スコーピオンの針', price: 200 }, emberskin: { name: 'リザードの皮', price: 220 },
  legplate: { name: 'センチピードの殻', price: 220 }, redclaw: { name: 'レッドベアの爪', price: 3420 }, sandjaw: { name: 'アントライオンのアゴ', price: 3740 }, crimsonwing: { name: 'ヴァンパイアの翼', price: 4080 },
  amberplate: { name: 'アンバーの甲羅', price: 4430 }, rootcore: { name: 'ワームのコア', price: 4790 }, goldsilk: { name: 'アラクネの金糸', price: 10240 },
  // 月影の祭殿
  moonstone: { name: 'ムーンストーン', price: 240 }, soulember: { name: 'ウィスプの火', price: 270 }, plume: { name: 'オウルの羽', price: 270 }, rune: { name: 'ルーンのかけら', price: 270 },
  moonglass: { name: 'ミラーのかけら', price: 290 }, gargstone: { name: 'ガーゴイルの翼', price: 290 }, nightfur: { name: 'パンサーの毛皮', price: 310 }, shadowcloth: { name: 'ダークプリーストの布', price: 330 },
  oldplate: { name: 'アーマーのかけら', price: 330 }, moonheart: { name: 'ゴーレムのコア', price: 5360 }, reapersickle: { name: 'ダークリーパーの刃', price: 5760 }, crescentfang: { name: 'オルトロスの牙', price: 6180 },
  riddlestone: { name: 'スフィンクスの石', price: 6610 }, nightmane: { name: 'ナイトメアのたてがみ', price: 7050 }, eclipsecrown: { name: 'エクリプスクラウン', price: 14680 },
  // 樹心の聖域
  goldfruit: { name: 'ゴールドフルーツ', price: 340 }, whitebranch: { name: 'ホワイトブランチ', price: 380 }, prism: { name: 'クリスタルのウロコ', price: 380 }, skyfeather: { name: 'ウィングスネークの羽', price: 380 },
  ambercrystal: { name: 'アンバーの結晶', price: 400 }, sunfeather: { name: 'グリフォンの羽', price: 400 }, whitehorn: { name: 'ユニコーンの角', price: 430 }, songpetal: { name: 'セイレーンの花びら', price: 440 },
  goldhalo: { name: 'エンジェルリング', price: 440 }, goldmane: { name: 'ライオンのたてがみ', price: 7510 }, flameplume: { name: 'フェニックスの羽', price: 7980 }, whitecore: { name: 'コロッサスのコア', price: 8460 },
  hydrahorn: { name: 'ヒドラの角', price: 8710 }, seraphwing: { name: 'セラフィムの翼', price: 9220 }, amberheart: { name: 'ドラゴンハート', price: 19360 },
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
  { id: 'guild', name: 'ギルド', npc: 0, desc: '冒険者の登録と、メンバーの編成を行います。', hello: '樹海へ挑む者は、みんなここから始まる。準備はしっかりな。' },
  { id: 'shop', name: 'ショップ', npc: 1, desc: 'アイテムと装備を売買します。素材を納品すると、品揃えが増えます。', hello: 'いらっしゃいませ。珍しい素材がございましたら、ぜひお見せください。' },
  { id: 'inn', name: '宿屋', npc: 2, desc: '泊まると、全員のHPとTPが回復します。戦闘不能の仲間は、治療費を払うと復活します。', hello: 'お疲れさまでございます。温かい食事をご用意しております。' },
  { id: 'tavern', name: 'サンライト酒場', short: '酒場', npc: 4, desc: 'クエストを受け、達成すると報酬がもらえます。', hello: 'よう、クエストなら掲示板に貼ってある。腕に合ったものを選びな。' },
];
