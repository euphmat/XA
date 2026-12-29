// 無作為の付加性能の定義。値の範囲は等級ごとに変わり、at（★1）から to（★5）まで等間隔で上昇する。

/** 武器の種類の区分。PHYS は攻撃力、ARCANE は術攻撃力を使用する武器 */
const PHYS = ['sword', 'mace', 'knife', 'bow', 'twin', 'scythe'], ARCANE = ['staff', 'knife', 'tome', 'scythe'], CLOSE = ['sword', 'mace', 'twin', 'scythe'];
/** 部位の略記。w=武器、h=頭、b=体、a=腕、f=足、r=装飾 */
const S = { w: 'weapon', h: 'head', b: 'body', a: 'hand', f: 'foot', r: 'acc' };
const on = (s) => [...s].map((c) => S[c]);

/** 付加性能の分類。装備の詳細で、印の色に使用する */
export const GROUPS = { stat: { name: 'ステータス', color: '#e6d9a8' }, atk: { name: '攻撃', color: '#ff9a72' }, def: { name: '防御', color: '#7cb8f0' }, skill: { name: 'スキル', color: '#d0a0f8' }, find: { name: '探索', color: '#8fdc9a' } };

/**
 * label 表示名（{} は、属性、状態異常、種族の名称に置き換わる）、unit 単位、minus 減少を表す効果
 * at / to   ★1 と ★5 での [最小, 最大]
 * slots     付く部位、kinds 武器の場合に付く種類（省略時は全種）、from 出現する最低の等級、w 出やすさ（既定は1）
 * of        対象の種類。el=属性、own=武器に合う属性、ail=状態異常、race=種族、skill=スキル、path=系統。対象は、装備の生成時に決まる
 * cap       装備の合計の上限。計算は gear-fx.js
 */
export const AFFIXES = {
  /* ---- 能力 ---- */
  str: { g: 'stat', label: 'パワー', prefix: '力強い', at: [1, 3], to: [9, 17], slots: on('wbar'), kinds: PHYS },
  vit: { g: 'stat', label: 'タフネス', prefix: '丈夫な', at: [1, 3], to: [9, 17], slots: on('hbfr') },
  int: { g: 'stat', label: 'マジック', prefix: '知恵の', at: [1, 3], to: [9, 17], slots: on('whar'), kinds: ARCANE },
  agi: { g: 'stat', label: 'スピード', prefix: 'すばやい', at: [1, 3], to: [6, 12], slots: on('wafr') },
  luk: { g: 'stat', label: 'ラック', prefix: 'ラッキーな', at: [1, 4], to: [8, 16], slots: on('hfr') },
  allst: { g: 'stat', label: '全ステータス', prefix: '万能の', at: [1, 1], to: [4, 8], slots: on('hr'), from: 2, w: .4 },
  hpp: { g: 'stat', label: '最大HP', unit: '%', prefix: '元気な', at: [4, 9], to: [12, 22], slots: on('hbfr') },
  tpf: { g: 'stat', label: '最大TP', prefix: '集中の', at: [2, 5], to: [16, 30], slots: on('hbr') },
  atkp: { g: 'stat', label: '攻撃力', unit: '%', prefix: '鋭い', at: [4, 9], to: [13, 24], slots: on('war'), kinds: PHYS },
  matp: { g: 'stat', label: '魔法攻撃力', unit: '%', prefix: 'マジカルな', at: [4, 9], to: [13, 24], slots: on('war'), kinds: ARCANE },
  defp: { g: 'stat', label: '防御力', unit: '%', prefix: '頑丈な', at: [5, 11], to: [14, 26], slots: on('hbaf') },

  /* ---- 攻撃 ---- */
  crit: { g: 'atk', label: 'クリティカル率', unit: '%', prefix: 'クリティカルな', at: [3, 7], to: [8, 15], slots: on('war') },
  critd: { g: 'atk', label: 'クリティカル時のダメージ', unit: '%', prefix: '痛快な', at: [8, 18], to: [32, 58], slots: on('war') },
  flat: { g: 'atk', of: 'magic', label: '通常攻撃に{}の追加ダメージ', prefix: '{}', at: [5, 10], to: [36, 66], slots: on('w'), kinds: PHYS, w: 1.4 },
  elem: { g: 'atk', of: 'own', label: '{}属性のダメージ', unit: '%', prefix: '{}', at: [5, 11], to: [16, 30], slots: on('whar'), w: 1.4 },
  pall: { g: 'atk', label: '炎や氷など魔法系の属性のダメージ', unit: '%', prefix: 'エレメントの', at: [4, 7], to: [11, 20], slots: on('wr'), from: 2, w: .5 },
  atkn: { g: 'atk', label: '通常攻撃のダメージ', unit: '%', prefix: 'ファイターの', at: [10, 20], to: [36, 64], slots: on('wa'), kinds: PHYS },
  skillp: { g: 'atk', label: 'スキルのダメージ', unit: '%', prefix: 'ベテランの', at: [4, 8], to: [12, 22], slots: on('wr') },
  solo: { g: 'atk', label: '敵1体を対象とする攻撃のダメージ', unit: '%', prefix: '一騎打ちの', at: [5, 10], to: [15, 27], slots: on('wa'), from: 2 },
  wide: { g: 'atk', label: '敵全体を対象とする攻撃のダメージ', unit: '%', prefix: 'なぎ払う', at: [5, 10], to: [15, 27], slots: on('wa'), from: 2 },
  pierce: { g: 'atk', label: '敵の防御を無視する割合', unit: '%', prefix: 'つらぬく', at: [4, 9], to: [14, 26], slots: on('wa'), cap: 70 },
  double: { g: 'atk', label: '通常攻撃が続けて発動する確率', unit: '%', prefix: 'ダブルの', at: [6, 12], to: [18, 32], slots: on('w'), kinds: PHYS, cap: 75 },
  full: { g: 'atk', label: 'HPが9割以上の敵へのダメージ', unit: '%', prefix: '先制の', at: [8, 16], to: [26, 46], slots: on('wfr') },
  finish: { g: 'atk', label: 'HPが半分以下の敵へのダメージ', unit: '%', prefix: 'とどめの', at: [6, 12], to: [18, 32], slots: on('wa') },
  hale: { g: 'atk', label: '自分のHPが9割以上のときのダメージ', unit: '%', prefix: '絶好調の', at: [6, 12], to: [16, 28], slots: on('hr') },
  rage: { g: 'atk', label: '自分のHPが半分以下のときのダメージ', unit: '%', prefix: 'ピンチに強い', at: [9, 18], to: [26, 46], slots: on('hbr') },
  first: { g: 'atk', label: '1ターン目のダメージ', unit: '%', prefix: '速攻の', at: [8, 16], to: [26, 46], slots: on('hfr') },
  ramp: { g: 'atk', label: '1ターン経過するごとのダメージ（最大5回）', unit: '%', prefix: 'のぼり調子の', at: [1, 2], to: [4, 7], slots: on('hr'), from: 2 },
  boss: { g: 'atk', label: '強敵へのダメージ', unit: '%', prefix: 'ボスハンターの', at: [4, 9], to: [16, 28], slots: on('war') },
  weakp: { g: 'atk', label: '弱点を突いたダメージ', unit: '%', prefix: '弱点ねらいの', at: [5, 11], to: [16, 30], slots: on('whr') },
  bane: { g: 'atk', of: 'race', label: '{}へのダメージ', unit: '%', prefix: '{}キラーの', at: [9, 18], to: [28, 48], slots: on('war'), w: 1.2 },
  vs: { g: 'atk', of: 'ail', label: '{}の敵へのダメージ', unit: '%', prefix: '追いうちの', at: [8, 16], to: [24, 42], slots: on('wa'), w: 1.2 },
  leech: { g: 'atk', label: '与えたダメージをHPとして吸収', unit: '%', prefix: '吸血の', at: [2, 4], to: [5, 10], slots: on('w') },
  drink: { g: 'atk', label: '通常攻撃が当たったときのTP回復', prefix: 'TP吸収の', at: [1, 1], to: [3, 5], slots: on('w') },

  /* ---- 状態異常 ---- */
  onhit: { g: 'atk', of: 'ail', label: '通常攻撃で{}にする確率', unit: '%', prefix: 'むしばむ', at: [6, 12], to: [16, 28], slots: on('w'), kinds: PHYS, w: 1.3 },
  burn: { g: 'skill', label: '炎のスキルによるやけどの確率', unit: '%', prefix: 'よく燃える', at: [6, 12], to: [18, 32], slots: on('wa'), kinds: ['sword', 'staff'], w: .5 },
  freeze: { g: 'skill', label: '氷のスキルによる凍結の確率', unit: '%', prefix: '凍りつく', at: [6, 12], to: [18, 32], slots: on('wa'), kinds: ['staff'], w: .5 },
  shock: { g: 'skill', label: '雷のスキルによるマヒの確率', unit: '%', prefix: 'しびれる', at: [4, 8], to: [12, 22], slots: on('wa'), kinds: ['staff'], w: .5 },
  toxin: { g: 'skill', label: '毒のダメージ', unit: '%', prefix: '猛毒の', at: [12, 24], to: [52, 92], slots: on('wa'), kinds: ['knife', 'twin', 'scythe'], w: .7 },
  burnmul: { g: 'skill', label: 'やけどのダメージ', unit: '%', prefix: '燃えさかる', at: [12, 24], to: [52, 92], slots: on('wa'), kinds: ['staff', 'sword', 'tome'], w: .7 },

  /* ---- 防御 ---- */
  dmgr: { g: 'def', label: '受けるダメージ', unit: '%', minus: true, prefix: 'タフな', at: [1, 3], to: [4, 7], slots: on('hb'), cap: 40 },
  physr: { g: 'def', label: '受ける物理のダメージ', unit: '%', minus: true, prefix: '鉄壁の', at: [2, 5], to: [7, 12], slots: on('baf'), cap: 40 },
  magr: { g: 'def', label: '受ける魔法のダメージ', unit: '%', minus: true, prefix: 'アンチマジックの', at: [2, 5], to: [7, 12], slots: on('hbr'), cap: 40 },
  res: { g: 'def', of: 'el', label: '受ける{}属性のダメージ', unit: '%', minus: true, prefix: '{}ガードの', at: [6, 13], to: [18, 32], slots: on('hbafr'), w: 1.6, cap: 70 },
  resall: { g: 'def', label: '受ける全属性のダメージ', unit: '%', minus: true, prefix: 'レインボーガードの', at: [2, 4], to: [7, 13], slots: on('br'), from: 2, w: .5, cap: 50 },
  evade: { g: 'def', label: '物理攻撃の回避率', unit: '%', prefix: 'ミラージュの', at: [2, 5], to: [6, 11], slots: on('hbf'), cap: 45 },
  block: { g: 'def', label: '受けるダメージを半分にする確率', unit: '%', prefix: 'ガード上手な', at: [4, 8], to: [13, 23], slots: on('ba'), cap: 60 },
  low: { g: 'def', label: '自分のHPが半分以下のときに受けるダメージ', unit: '%', minus: true, prefix: 'ふんばりの', at: [4, 8], to: [12, 21], slots: on('hbf'), cap: 50 },
  thorn: { g: 'def', label: '受けた物理ダメージの反射', unit: '%', prefix: 'トゲトゲの', at: [15, 30], to: [60, 110], slots: on('ba') },
  riposte: { g: 'def', label: '物理攻撃を受けたときのカウンターの確率', unit: '%', prefix: 'カウンターの', at: [4, 9], to: [14, 25], slots: on('wa'), kinds: CLOSE, cap: 80 },
  ward: { g: 'def', label: '状態異常を防ぐ確率', unit: '%', prefix: '健康な', at: [12, 26], to: [36, 60], slots: on('hbfr'), cap: 90 },
  regen: { g: 'def', label: 'ターンごとのHP回復', unit: '%', prefix: 'リジェネの', at: [1, 2], to: [3, 4], slots: on('bf') },
  healr: { g: 'def', label: '受けるHPの回復量', unit: '%', prefix: 'いやしの', at: [6, 13], to: [20, 36], slots: on('hbf') },
  guardhp: { g: 'def', label: '防御したときのHP回復', unit: '%', prefix: 'ひと息つく', at: [4, 8], to: [12, 20], slots: on('ba') },
  killhp: { g: 'def', label: '敵が倒れたときのHP回復', unit: '%', prefix: '食いしん坊な', at: [2, 4], to: [6, 11], slots: on('wa') },
  hate: { g: 'def', label: '敵に狙われる確率', unit: '%', prefix: '目立つ', at: [30, 60], to: [100, 180], slots: on('hb'), w: .6 },
  hide: { g: 'def', label: '敵に狙われる確率', unit: '%', minus: true, prefix: '忍びの', at: [12, 24], to: [30, 50], slots: on('hf'), w: .7, cap: 75 },

  /* ---- 技 ---- */
  skill: { g: 'skill', of: 'skill', label: 'スキル', prefix: 'スキルの', at: [1, 1], to: [1, 3], slots: on('wbahr'), w: 1.6 },
  path: { g: 'skill', of: 'path', label: '系統のスキル', prefix: 'マスターの', at: [1, 1], to: [1, 2], slots: on('whb'), from: 2, w: .7 },
  allsk: { g: 'skill', label: 'すべてのスキル Lv', prefix: '天才の', at: [1, 1], to: [1, 1], slots: on('wr'), from: 3, w: .2 },
  pheal: { g: 'skill', label: 'スキルによるHPの回復量', unit: '%', prefix: 'やさしい', at: [5, 11], to: [18, 32], slots: on('whr'), kinds: ['knife', 'tome'] },
  costp: { g: 'skill', label: 'スキルの消費TP', unit: '%', minus: true, prefix: 'エコな', at: [3, 6], to: [8, 14], slots: on('hbr'), cap: 60 },
  last: { g: 'skill', label: '自分が与える強化と弱体の長さ（ターン）', prefix: '長持ちの', at: [1, 1], to: [1, 1], slots: on('hr'), from: 2, w: .5 },
  itemp: { g: 'skill', label: '自分が使うアイテムの効果', unit: '%', prefix: 'アイテム上手な', at: [10, 22], to: [42, 74], slots: on('ar') },
  killtp: { g: 'skill', label: '敵が倒れたときのTP回復', prefix: 'ハンターの', at: [1, 2], to: [5, 9], slots: on('war') },
  tpreg: { g: 'skill', label: 'ターンごとのTP回復', prefix: 'わき出る', at: [1, 1], to: [3, 5], slots: on('hbr') },
  tpr: { g: 'skill', label: '戦闘終了時のTP回復', prefix: '静かな', at: [1, 3], to: [7, 13], slots: on('hbfr') },
  winhp: { g: 'def', label: '戦闘終了時のHP回復', unit: '%', prefix: 'やすらぎの', at: [2, 5], to: [8, 15], slots: on('bf') },

  /* ---- 探索。w が 0 のものは、迷宮側の処理が未実装のため、出現しない ---- */
  mf: { g: 'find', label: '良い装備の発見率', unit: '%', prefix: 'お宝探しの', at: [8, 18], to: [26, 46], slots: on('hafr') },
  goldp: { g: 'find', label: '手に入るゴールド', unit: '%', prefix: 'お金持ちの', at: [8, 16], to: [26, 46], slots: on('har') },
  xp: { g: 'find', label: '手に入る経験値', unit: '%', prefix: 'がんばり屋の', at: [4, 9], to: [12, 21], slots: on('hr') },
  drop: { g: 'find', label: '素材の入手率', unit: '%', prefix: '素材集めの', at: [8, 16], to: [24, 42], slots: on('ar'), cap: 100 },
  gather: { g: 'find', label: '採取量', unit: '%', prefix: '採取名人の', at: [15, 30], to: [40, 70], slots: on('af'), cap: 100 },
  stealth: { g: 'find', label: 'モンスターとの遭遇率', unit: '%', minus: true, prefix: 'しのび足の', at: [4, 8], to: [12, 21], slots: on('f'), cap: 50 },
  trapr: { g: 'find', label: 'ダンジョンの仕掛けのダメージ', unit: '%', minus: true, prefix: 'ワナに強い', at: [20, 40], to: [55, 90], slots: on('f'), cap: 90 },
  flee: { g: 'find', label: '逃げる成功率', unit: '%', prefix: '逃げ足の', at: [8, 16], to: [24, 42], slots: on('f'), w: .6 },
  rush: { g: 'stat', label: '1ターン目のスピード', unit: '%', prefix: '駆けだす', at: [10, 20], to: [30, 54], slots: on('fr') },
};

/** 指定した等級での値の範囲。★5 より上は、同じ割合で延長する */
export function affixRange(id, star) {
  const { at, to } = AFFIXES[id], k = (star - 1) / 4; return at.map((v, i) => Math.round(v + (to[i] - v) * k));
}

/** 敵の種族。enemies.js の race と対応する */
export const RACES = { beast: 'ビースト', bird: 'バード', insect: 'インセクト', plant: 'プラント', aqua: 'アクア', spirit: 'ゴースト', stone: 'ゴーレム', dragon: 'ドラゴン' };
