// 装備の定義。通常の装備、無作為の付加性能、固有装備と固有効果を持つ。

export const TIER_MAX = 6;

/**
 * 装備の基本性能。tier は段階（1〜6）で、階層が深いほど高い段階が出現する（items.js の TIER_RATE）。
 * unlock がある品は、素材の納品後に店へ並ぶ。素材が未実装の品は、店には表示しない。
 */
export const GEAR = {
  /* ---- 武器 ---- */
  sword1: { name: '鉄の剣', slot: 'weapon', kind: 'sword', look: 'iron', tier: 1, atk: 13, price: 120 },
  sword2: { name: '狼牙の剣', slot: 'weapon', kind: 'sword', look: 'fang', tier: 2, atk: 18, price: 320, unlock: { fang: 5 } },
  sword3: { name: '翡翠の剣', slot: 'weapon', kind: 'sword', look: 'jade', tier: 3, atk: 24, price: 780, unlock: { shell: 8, resin: 2 } },
  sword4: { name: '琥珀の剣', slot: 'weapon', kind: 'sword', look: 'amber', tier: 4, atk: 31, price: 1700, unlock: { heartwood: 5, nectar: 3 } },
  sword5: { name: '月影の剣', slot: 'weapon', kind: 'sword', look: 'moon', tier: 5, atk: 40, price: 3400, unlock: { rune: 5, moonstone: 4 } },
  sword6: { name: '聖樹の剣', slot: 'weapon', kind: 'sword', look: 'holy', tier: 6, atk: 50, price: 6500, unlock: { whitebranch: 6, prism: 4 } },
  mace1: { name: '鉄の鎚矛', slot: 'weapon', kind: 'mace', look: 'iron', tier: 1, atk: 12, price: 120 },
  mace2: { name: '牙付きの鎚矛', slot: 'weapon', kind: 'mace', look: 'fang', tier: 2, atk: 17, price: 320, unlock: { fang: 4, shard: 2 } },
  mace3: { name: '翡翠の鎚矛', slot: 'weapon', kind: 'mace', look: 'jade', tier: 3, atk: 23, price: 780, unlock: { shell: 6, shard: 4 } },
  mace4: { name: '琥珀の鎚矛', slot: 'weapon', kind: 'mace', look: 'amber', tier: 4, atk: 30, price: 1700, unlock: { heartwood: 6, frogskin: 3 } },
  mace5: { name: '月影の鎚矛', slot: 'weapon', kind: 'mace', look: 'moon', tier: 5, atk: 39, price: 3400, unlock: { rune: 6, moonstone: 3 } },
  mace6: { name: '聖樹の鎚矛', slot: 'weapon', kind: 'mace', look: 'holy', tier: 6, atk: 49, price: 6500, unlock: { whitebranch: 7, prism: 3 } },
  staff1: { name: '若枝の杖', slot: 'weapon', kind: 'staff', look: 'iron', tier: 1, atk: 5, mat: 12, price: 120 },
  staff2: { name: '白骨の杖', slot: 'weapon', kind: 'staff', look: 'fang', tier: 2, atk: 7, mat: 17, price: 320, unlock: { dust: 5 } },
  staff3: { name: '翡翠の杖', slot: 'weapon', kind: 'staff', look: 'jade', tier: 3, atk: 9, mat: 23, price: 780, unlock: { dust: 8, resin: 2 } },
  staff4: { name: '琥珀の杖', slot: 'weapon', kind: 'staff', look: 'amber', tier: 4, atk: 12, mat: 30, price: 1700, unlock: { nectar: 5, jelly: 4 } },
  staff5: { name: '月影の杖', slot: 'weapon', kind: 'staff', look: 'moon', tier: 5, atk: 15, mat: 39, price: 3400, unlock: { soulember: 6, moonstone: 4 } },
  staff6: { name: '聖樹の杖', slot: 'weapon', kind: 'staff', look: 'holy', tier: 6, atk: 19, mat: 49, price: 6500, unlock: { prism: 6, whitebranch: 3 } },
  knife1: { name: '採集の小刀', slot: 'weapon', kind: 'knife', look: 'iron', tier: 1, atk: 9, mat: 7, price: 110 },
  knife2: { name: '牙の小刀', slot: 'weapon', kind: 'knife', look: 'fang', tier: 2, atk: 13, mat: 11, price: 300, unlock: { fang: 3, herb: 3 } },
  knife3: { name: '翡翠の小刀', slot: 'weapon', kind: 'knife', look: 'jade', tier: 3, atk: 17, mat: 15, price: 740, unlock: { shell: 5, herb: 8 } },
  knife4: { name: '琥珀の小刀', slot: 'weapon', kind: 'knife', look: 'amber', tier: 4, atk: 22, mat: 20, price: 1600, unlock: { silk: 4, wing: 4 } },
  knife5: { name: '月影の小刀', slot: 'weapon', kind: 'knife', look: 'moon', tier: 5, atk: 28, mat: 26, price: 3200, unlock: { plume: 5, moonstone: 3 } },
  knife6: { name: '聖樹の小刀', slot: 'weapon', kind: 'knife', look: 'holy', tier: 6, atk: 35, mat: 33, price: 6200, unlock: { skyfeather: 5, prism: 3 } },
  /* ---- 体 ---- */
  cloth1: { name: '旅人の服', slot: 'body', kind: 'light', tier: 1, def: 4, mdf: 3, price: 60 },
  cloth2: { name: '苔織りの外套', slot: 'body', kind: 'light', tier: 2, def: 7, mdf: 7, price: 240, unlock: { mossfur: 4 } },
  cloth3: { name: '燐光の長衣', slot: 'body', kind: 'light', tier: 3, def: 10, mdf: 12, price: 620, unlock: { mossfur: 6, dust: 6 } },
  cloth4: { name: '水紋の長衣', slot: 'body', kind: 'light', tier: 4, def: 14, mdf: 17, price: 1400, unlock: { jelly: 6, wing: 4 } },
  cloth5: { name: '夜羽の外套', slot: 'body', kind: 'light', tier: 5, def: 19, mdf: 23, price: 2800, unlock: { plume: 6, silk: 4 } },
  cloth6: { name: '風羽の聖衣', slot: 'body', kind: 'light', tier: 6, def: 24, mdf: 30, price: 5400, unlock: { skyfeather: 7, silk: 6 } },
  mail1: { name: '革の胴当て', slot: 'body', kind: 'heavy', tier: 1, def: 7, mdf: 1, price: 90 },
  mail2: { name: '甲殻の胴当て', slot: 'body', kind: 'heavy', tier: 2, def: 12, mdf: 3, price: 280, unlock: { shell: 5 } },
  mail3: { name: '石面の胸甲', slot: 'body', kind: 'heavy', tier: 3, def: 17, mdf: 6, price: 700, unlock: { shell: 8, shard: 6 } },
  mail4: { name: '霧鰐の胸甲', slot: 'body', kind: 'heavy', tier: 4, def: 23, mdf: 10, price: 1600, unlock: { mistscale: 1, frogskin: 6 } },
  mail5: { name: '石兵の甲冑', slot: 'body', kind: 'heavy', tier: 5, def: 30, mdf: 14, price: 3200, unlock: { rune: 7, moonstone: 3 } },
  mail6: { name: '晶鱗の聖鎧', slot: 'body', kind: 'heavy', tier: 6, def: 38, mdf: 19, price: 6200, unlock: { prism: 7, whitebranch: 4 } },
  /* ---- 頭 ---- */
  cap1: { name: '布の頭巾', slot: 'head', kind: 'light', tier: 1, def: 2, mdf: 2, price: 40 },
  cap2: { name: '毛皮の帽子', slot: 'head', kind: 'light', tier: 2, def: 4, mdf: 4, price: 160, unlock: { mossfur: 2 } },
  cap3: { name: '水蛙の頭巾', slot: 'head', kind: 'light', tier: 3, def: 6, mdf: 6, price: 420, unlock: { frogskin: 5 } },
  cap4: { name: '薄翅の飾り帽', slot: 'head', kind: 'light', tier: 4, def: 8, mdf: 9, price: 950, unlock: { wing: 6, silk: 3 } },
  cap5: { name: '幽灯の冠', slot: 'head', kind: 'light', tier: 5, def: 11, mdf: 12, price: 1900, unlock: { soulember: 5, plume: 3 } },
  cap6: { name: '翼蛇の羽冠', slot: 'head', kind: 'light', tier: 6, def: 14, mdf: 16, price: 3700, unlock: { skyfeather: 5, prism: 2 } },
  helm2: { name: '石面の兜', slot: 'head', kind: 'heavy', tier: 2, def: 7, mdf: 2, price: 190, unlock: { shard: 4 } },
  helm3: { name: '翡翠の兜', slot: 'head', kind: 'heavy', tier: 3, def: 10, mdf: 4, price: 480, unlock: { shell: 7, shard: 5 } },
  helm4: { name: '朽木の兜', slot: 'head', kind: 'heavy', tier: 4, def: 14, mdf: 6, price: 1100, unlock: { heartwood: 5, frogskin: 4 } },
  helm5: { name: '月影の兜', slot: 'head', kind: 'heavy', tier: 5, def: 18, mdf: 9, price: 2200, unlock: { rune: 5, moonstone: 3 } },
  helm6: { name: '守人の大兜', slot: 'head', kind: 'heavy', tier: 6, def: 23, mdf: 12, price: 4300, unlock: { whitebranch: 6, prism: 4 } },
  /* ---- 装飾 ---- */
  charm1: { name: '木彫りの護符', slot: 'acc', kind: 'any', tier: 1, hp: 8, price: 80 },
  charm2: { name: '牙の首飾り', slot: 'acc', kind: 'any', tier: 2, atk: 4, price: 220, unlock: { fang: 6 } },
  charm3: { name: '燐光の指輪', slot: 'acc', kind: 'any', tier: 2, mat: 4, price: 220, unlock: { dust: 4 } },
  charm4: { name: '琥珀の腕輪', slot: 'acc', kind: 'any', tier: 3, hp: 16, tp: 6, price: 520, unlock: { resin: 5 } },
  charm5: { name: '水蓮の耳飾り', slot: 'acc', kind: 'any', tier: 4, mat: 7, tp: 6, price: 1150, unlock: { lotus: 5, jelly: 3 } },
  charm6: { name: '紅爪の首飾り', slot: 'acc', kind: 'any', tier: 4, atk: 9, price: 1300, unlock: { redclaw: 1, silk: 2 } },
  charm7: { name: '月長石の指輪', slot: 'acc', kind: 'any', tier: 5, mat: 10, tp: 9, price: 2300, unlock: { moonstone: 6, soulember: 3 } },
  charm8: { name: '月核の腕輪', slot: 'acc', kind: 'any', tier: 5, hp: 36, def: 5, mdf: 5, price: 2600, unlock: { moonheart: 1 } },
  charm9: { name: '金鬣の首飾り', slot: 'acc', kind: 'any', tier: 6, atk: 15, hp: 20, price: 4600, unlock: { goldmane: 1 } },
  charm10: { name: '樹心の護符', slot: 'acc', kind: 'any', tier: 6, hp: 44, atk: 7, mat: 9, tp: 10, price: 7200, unlock: { amberheart: 1 } },
};

/**
 * 付加性能。range は [最小, 最大]（段階1）、step は段階ごとの加算。
 * kinds は、武器の場合に付く種類（省略時は全種）。from は出現する最低の段階、w は出やすさ（既定は1）。
 */
const PHYS = ['sword', 'mace', 'knife'], ARCANE = ['staff', 'knife'];
export const AFFIXES = {
  str: { label: '力', prefix: '剛力の', range: [1, 3], step: 1, slots: ['weapon', 'body', 'acc'], kinds: PHYS },
  vit: { label: '体', prefix: '堅牢な', range: [1, 3], step: 1, slots: ['head', 'body', 'acc'] },
  int: { label: '知', prefix: '叡智の', range: [1, 3], step: 1, slots: ['weapon', 'head', 'acc'], kinds: ARCANE },
  agi: { label: '速', prefix: '疾風の', range: [1, 3], step: 1, slots: ['weapon', 'head', 'body', 'acc'] },
  luk: { label: '運', prefix: '幸運の', range: [1, 4], step: 1, slots: ['head', 'acc'] },
  hpp: { label: '最大HP', unit: '%', prefix: '生命の', range: [4, 9], step: 2, slots: ['head', 'body', 'acc'] },
  tpf: { label: '最大TP', prefix: '清明な', range: [2, 5], step: 2, slots: ['head', 'body', 'acc'] },
  atkp: { label: '攻撃力', unit: '%', prefix: '鋭利な', range: [4, 9], step: 2, slots: ['weapon', 'acc'], kinds: PHYS },
  matp: { label: '術攻撃力', unit: '%', prefix: '輝く', range: [4, 9], step: 2, slots: ['weapon', 'acc'], kinds: ARCANE },
  defp: { label: '防御力', unit: '%', prefix: '重厚な', range: [5, 11], step: 2, slots: ['head', 'body'] },
  crit: { label: '会心率', unit: '%', prefix: '必中の', range: [3, 7], step: 1, slots: ['weapon', 'acc'] },
  critd: { label: '会心時の損害', unit: '%', prefix: '痛撃の', range: [8, 16], step: 5, slots: ['weapon', 'acc'], from: 2 },
  leech: { label: '与えた損害をHPとして吸収', unit: '%', prefix: '渇望の', range: [2, 4], step: 1, slots: ['weapon'] },
  efire: { label: '通常攻撃に炎の追加損害', prefix: '烈火の', range: [5, 10], step: 4, slots: ['weapon'], kinds: PHYS },
  eice: { label: '通常攻撃に氷の追加損害', prefix: '凍てつく', range: [5, 10], step: 4, slots: ['weapon'], kinds: PHYS },
  evolt: { label: '通常攻撃に雷の追加損害', prefix: '雷鳴の', range: [5, 10], step: 4, slots: ['weapon'], kinds: PHYS },
  elem: { label: '損害', unit: '%', prefix: '', range: [5, 10], step: 3, slots: ['weapon', 'head', 'acc'], from: 2 },
  burn: { label: '炎のスキルによる火傷の発生率', unit: '%', prefix: '燃え立つ', range: [6, 12], step: 3, slots: ['weapon'], kinds: ['sword', 'staff'], from: 2 },
  freeze: { label: '氷のスキルによる凍結の発生率', unit: '%', prefix: '霜降る', range: [6, 12], step: 3, slots: ['weapon'], kinds: ['staff'], from: 2 },
  shock: { label: '雷のスキルによる麻痺の発生率', unit: '%', prefix: '痺れる', range: [4, 8], step: 2, slots: ['weapon'], kinds: ['staff'], from: 2 },
  finish: { label: 'HPが半分以下の敵への損害', unit: '%', prefix: '追撃の', range: [6, 12], step: 3, slots: ['weapon'], kinds: ['sword'], from: 2 },
  vstun: { label: '麻痺した敵への損害', unit: '%', prefix: '粉砕の', range: [8, 15], step: 4, slots: ['weapon'], kinds: ['mace'], from: 2 },
  toxin: { label: '毒の損害', unit: '%', prefix: '猛毒の', range: [12, 24], step: 8, slots: ['weapon'], kinds: ['knife'], from: 2 },
  pheal: { label: 'スキルによるHPの回復量', unit: '%', prefix: '慈愛の', range: [5, 10], step: 3, slots: ['weapon', 'head'], kinds: ['knife'], from: 2 },
  boss: { label: '強敵への損害', unit: '%', prefix: '討伐者の', range: [4, 9], step: 3, slots: ['weapon', 'acc'], from: 2 },
  first: { label: '1ターン目の損害', unit: '%', prefix: '先駆けの', range: [8, 16], step: 4, slots: ['head', 'acc'], from: 2 },
  thorn: { label: '受けた物理損害の反射', unit: '%', prefix: '茨の', range: [15, 30], step: 10, slots: ['body'], from: 2 },
  dmgr: { label: '受ける損害', unit: '%', minus: true, prefix: '不壊の', range: [1, 3], step: .6, slots: ['head', 'body'], from: 2 },
  regen: { label: 'ターンごとのHP回復', unit: '%', prefix: '再生の', range: [1, 2], step: .3, slots: ['body'], from: 2 },
  costp: { label: 'スキルの消費TP', unit: '%', minus: true, prefix: '節制の', range: [3, 6], step: 1, slots: ['head', 'body', 'acc'], from: 2 },
  killtp: { label: '敵が倒れた際のTP回復', prefix: '狩人の', range: [1, 2], step: .6, slots: ['weapon', 'acc'], from: 2 },
  tpr: { label: '戦闘終了時のTP回復', prefix: '静謐な', range: [1, 2], step: 1, slots: ['head', 'body', 'acc'] },
  mf: { label: '良い装備の発見率', unit: '%', prefix: '探求者の', range: [8, 18], step: 4, slots: ['head', 'acc'] },
  goldp: { label: '獲得する所持金', unit: '%', prefix: '富豪の', range: [8, 16], step: 4, slots: ['head', 'acc'], from: 2 },
  xp: { label: '獲得経験値', unit: '%', prefix: '学び手の', range: [4, 9], step: 2, slots: ['head', 'acc'] },
  ward: { label: '状態異常を防ぐ確率', unit: '%', prefix: '清めの', range: [15, 30], step: 8, slots: ['head', 'body', 'acc'] },
  skill: { label: 'スキル', prefix: '継承の', range: [1, 1], step: 0, slots: ['weapon', 'body', 'acc'] },
  path: { label: '系統のスキル', prefix: '達人の', range: [1, 1], step: 0, slots: ['weapon', 'head'], from: 4, w: .6 },
};

/**
 * 固有装備。必ず固有効果を持ち、入手した階層が深いほど、基本性能と付加性能が高い段階になる。
 * base: 元になる装備、floor: 出現する最も浅い階、from: 特定の敵だけが落とす品の場合の、敵の id、job: 主に効果を発揮する職業
 * fixed: 必ず付く付加性能 [id, 最小, 最大]（base の段階での値）
 *
 * 固有効果は、次の3種類を組み合わせて指定する。
 * alter  スキルの挙動の変化。{ スキルの id: 変更点 }。attack は通常攻撃。変更点の意味は powers.js を参照
 * grant  未習得でも使用できるスキル。{ スキルの id: レベル }
 * on     常に働く効果。付加性能と同じ形で合算する。固有装備だけの項目は次のとおり
 *        immune 状態異常の無効, weakp 弱点を突いた損害の加算, burst 火傷の敵が倒れた際の爆発, spread 毒の敵が倒れた際の拡散, shatter 凍結の敵が倒れた際の氷片,
 *        echo スキルの再発動の確率, again 敵を倒した際の再行動, rebirth 復帰時のHPの割合, rise 不屈の発動時に回復するHPの割合, itemall 道具の全体化,
 *        blood 消費TPの半減と引き換えに失うHPの割合, chase 追い討ちの連続, burnmul 火傷の損害の倍率の加算
 * open   戦闘開始時の強化。{ 強化の種類: [値, ターン数] }
 */
export const UNIQUES = {
  /* ==== 剣 ==== */
  gale: { name: '翠嵐', base: 'sword2', floor: 1, job: 'swordsman', tint: '#58d0a0', fixed: [['agi', 3, 6], ['atkp', 9, 15]], alter: { whirl: { repeat: 2 } }, text: '旋風斬りが、続けて2回発動します。' },
  crag: { name: '断岩', base: 'sword3', floor: 1, job: 'swordsman', tint: '#d8b070', fixed: [['str', 4, 7], ['critd', 20, 35]], alter: { power: { pierce: .5, weaken: { aegis: 1.15 }, turns: 3 } }, text: '強撃が敵の防御の半分を無視し、守りを崩します（受ける損害が15%増加）。' },
  moonrise: { name: '残月', base: 'sword4', floor: 2, job: 'swordsman', tint: '#a8c8ff', fixed: [['agi', 4, 8], ['crit', 6, 11]], alter: { twinslash: { hits: 2, power: .75 } }, text: '二段斬りが、4連撃に変化します（1段の威力は75%）。' },
  wildfire: { name: '不知火', base: 'sword4', floor: 2, job: 'swordsman', tint: '#ff8a3c', fixed: [['atkp', 12, 20], ['burn', 15, 25]], alter: { flame: { target: 'foes', power: .75 }, flamewave: { cost: .5 } }, text: '火炎剣が、敵全体に広がります（威力は75%）。炎波の消費TPが半減します。' },
  crimson: { name: '紅葉狩り', base: 'sword5', floor: 3, from: ['bear'], job: 'swordsman', tint: '#ff5a48', fixed: [['agi', 5, 9], ['elem', 14, 24, 'fire']], alter: Object.fromEntries(['twinslash', 'whirl', 'swallow', 'blossom'].map((k) => [k, { elem: 'fire', ail: { burn: .2 } }])), text: '二段斬り、旋風斬り、燕返し、花吹雪が炎属性に変化し、命中した敵を20%の確率で火傷にします。' },
  jadehorn: { name: '翠角', base: 'sword6', floor: 5, from: ['lion'], job: 'swordsman', tint: '#4ce0a0', fixed: [['agi', 7, 12], ['atkp', 14, 22]], alter: { swallow: { hits: 2 } }, open: { haste: [1.3, 2] }, text: '燕返しが、5連撃に変化します。戦闘開始時に2ターンの間、「速」が30%上昇します。' },
  dragonfang: { name: '古竜の牙', base: 'sword6', floor: 5, from: ['dragon'], job: 'swordsman', tint: '#ffb83c', fixed: [['str', 8, 14], ['critd', 40, 60]], grant: { cleave: 1 }, alter: { cleave: { repeat: 2, power: .8 } }, text: '未習得でも、断空剣を使用できます。断空剣が、続けて2回発動します（威力は80%）。' },
  /* ==== 鎚矛 ==== */
  warden: { name: '樹守', base: 'mace2', floor: 1, job: 'guard', tint: '#e0844c', fixed: [['vit', 4, 7], ['hpp', 9, 15]], alter: { cover: { rally: .08 } }, text: '全体防御の使用時に、味方全員のHPが8%回復します。' },
  thunderous: { name: '震天', base: 'mace3', floor: 1, job: 'guard', tint: '#f0c050', fixed: [['str', 4, 7], ['vstun', 18, 30]], alter: { smash: { target: 'foes', power: .7 } }, text: '盾打ちの衝撃が、敵全体に広がります（威力は70%）。' },
  jaws: { name: '大鰐の顎', base: 'mace4', floor: 2, from: ['croc'], job: 'guard', tint: '#58b8a0', fixed: [['hpp', 14, 22], ['leech', 4, 7]], alter: { armbreak: { hits: 1, power: .75, drain: .3 } }, text: '腕砕きが2連撃に変化し（1段の威力は75%）、与えた損害の30%を味方全員で分け合ってHPを回復します。' },
  payback: { name: '応報', base: 'mace4', floor: 2, job: 'guard', tint: '#d85060', fixed: [['vit', 6, 10], ['thorn', 40, 60]], grant: { counter: 1 }, alter: { counter: { value: .15, as: 'revenge' } }, text: '未習得でも、反撃が発生します。反撃の発生率が15%上昇し、報復の鎚に変化します（TPは消費しません）。' },
  moonbreak: { name: '月砕き', base: 'mace5', floor: 4, from: ['golem'], job: 'guard', tint: '#88a8f8', fixed: [['str', 7, 11], ['boss', 14, 22]], alter: { quake: { repeat: 2, power: .75, ail: { stun: .2 } } }, text: '大地割りが、続けて2回発動し（威力は75%）、命中した敵を20%の確率で麻痺させます。' },
  dragonhorn: { name: '古竜の角', base: 'mace6', floor: 5, from: ['dragon'], job: 'guard', tint: '#ffb83c', fixed: [['vit', 8, 14], ['atkp', 16, 26]], grant: { meteor: 1 }, alter: { meteor: { target: 'foes', power: .8 } }, text: '未習得でも、流星鎚を使用できます。流星鎚が、敵全体に広がります（威力は80%）。' },
  /* ==== 杖 ==== */
  firefly: { name: '蛍火', base: 'staff2', floor: 1, job: 'mage', tint: '#ffb040', fixed: [['int', 3, 6], ['matp', 8, 14]], alter: { fire: { target: 'foes', power: .7 } }, text: '炎の術が、敵全体に広がります（威力は70%）。' },
  sleet: { name: '氷雨', base: 'staff3', floor: 1, job: 'mage', tint: '#8cd8ff', fixed: [['int', 4, 7], ['freeze', 14, 22]], alter: { icelance: { hits: 3, scatter: true, target: 'foes', power: .45 } }, text: '氷槍の術が4本に分かれ、無作為の敵を貫きます（1本の威力は45%）。' },
  distant: { name: '遠雷', base: 'staff4', floor: 2, job: 'mage', tint: '#c49aff', fixed: [['matp', 12, 20], ['shock', 10, 16]], alter: { chain: { chain: 3 } }, text: '連鎖雷の連鎖の回数が、3回増加します。' },
  triad: { name: '三彩', base: 'staff5', floor: 3, job: 'mage', tint: '#ff9cd0', fixed: [['int', 6, 10], ['costp', 6, 10]], alter: { fire: { after: { id: 'ice', k: .5 } }, ice: { after: { id: 'volt', k: .5 } }, volt: { after: { id: 'fire', k: .5 } } }, text: '炎の術には氷の術、氷の術には雷の術、雷の術には炎の術が、続けて発動します（威力は50%、TPは消費しません）。' },
  witchlight: { name: '幽灯', base: 'staff5', floor: 4, job: 'mage', tint: '#70e8d8', fixed: [['matp', 16, 25], ['burn', 18, 28]], alter: { explosion: { target: 'foes', power: .65 } }, on: { burnmul: 60 }, text: '爆炎の術が、敵全体に広がります（威力は65%）。火傷の損害が60%増加します。' },
  dragoneye: { name: '古竜の瞳', base: 'staff6', floor: 5, from: ['dragon'], job: 'mage', tint: '#ffb83c', fixed: [['int', 8, 14], ['matp', 16, 26]], grant: { meteorfire: 1 }, alter: { meteorfire: { hits: 3 } }, text: '未習得でも、流星火を使用できます。流星火の星が、3つ増加します。' },
  /* ==== 小刀 ==== */
  dew: { name: '朝露', base: 'knife2', floor: 1, job: 'healer', tint: '#68b8f0', fixed: [['int', 3, 6], ['tpf', 8, 14]], alter: { heal: { cure: true } }, text: '手当てが、状態異常も治療します。' },
  viper: { name: '蛇牙', base: 'knife3', floor: 1, job: 'healer', tint: '#b060e0', fixed: [['int', 4, 7], ['toxin', 40, 70]], alter: { venom: { versus: { ail: 'poison', mul: 2.6 } } }, text: '毒薬瓶が、毒にかかっている敵の毒を炸裂させます（威力が2.6倍）。' },
  mercy: { name: '慈悲の刃', base: 'knife4', floor: 2, job: 'healer', tint: '#ff90b0', fixed: [['agi', 4, 8], ['atkp', 14, 22]], alter: { attack: { hits: 1, power: .8, drain: .6 } }, text: '通常攻撃が2連撃に変化し（1段の威力は80%）、与えた損害の60%を味方全員で分け合ってHPを回復します。' },
  requiem: { name: '葬花', base: 'knife5', floor: 3, job: 'healer', tint: '#d070d8', fixed: [['matp', 14, 22], ['toxin', 50, 80]], alter: { miasma: { power: 1.8 } }, on: { spread: 1 }, text: '毒にかかっている敵が倒れると、毒が敵全体に広がります。毒霧の威力が1.8倍になります。' },
  dragonclaw: { name: '古竜の爪', base: 'knife6', floor: 5, from: ['dragon'], job: 'healer', tint: '#ffb83c', fixed: [['int', 8, 14], ['pheal', 18, 30]], grant: { rain: 1 }, alter: { rain: { cost: .6 } }, text: '未習得でも、恵みの雨を使用できます。消費TPは40%減少します。' },
  /* ==== 頭 ==== */
  wreath: { name: '癒し手の花冠', base: 'cap2', floor: 1, job: 'healer', tint: '#a8e070', fixed: [['int', 3, 6], ['pheal', 10, 16]], alter: { heal: { splash: .4 } }, text: '手当ての効果の40%が、ほかの味方全員にも届きます。' },
  pure: { name: '無垢の仮面', base: 'cap2', floor: 1, from: ['guardian'], tint: '#f0f0e0', fixed: [['vit', 3, 6], ['mf', 14, 24]], on: { immune: 1 }, text: '毒、麻痺、火傷、凍結を、すべて無効化します。' },
  tailwind: { name: '追風の鉢金', base: 'helm3', floor: 2, job: 'swordsman', tint: '#70e8c0', fixed: [['agi', 4, 7], ['first', 18, 28]], grant: { chase: 1 }, alter: { chase: { value: .15 } }, on: { chase: 1 }, text: '未習得でも、追い討ちが発生します。発生率が15%上昇し、発生する限り、最大5回まで繰り返します。' },
  vow: { name: '守り人の兜', base: 'helm3', floor: 2, job: 'guard', tint: '#80b0ff', fixed: [['vit', 4, 7], ['tpf', 9, 15]], alter: { ward: { target: 'allies' } }, text: '守りの加護が、味方全員に広がります。' },
  rime: { name: '霜の冠', base: 'cap4', floor: 2, job: 'mage', tint: '#b0f0ff', fixed: [['int', 5, 9], ['elem', 12, 20, 'ice']], alter: Object.fromEntries(['ice', 'icelance', 'blizzard'].map((k) => [k, { ail: { freeze: .2 } }])), on: { shatter: 1 }, text: '氷の術、氷槍の術、吹雪の術の凍結の発生率が20%上昇します。凍結した敵が倒れると砕け散り、ほかの敵に氷の損害を与えます。' },
  roar: { name: '咆哮の兜', base: 'helm5', floor: 3, from: ['bear'], job: 'swordsman', tint: '#ff7038', fixed: [['str', 6, 10], ['defp', 15, 24]], alter: { charge: { after: { id: 'power', k: 1 } } }, text: '気合溜めの直後に、強撃を自動で放ちます（TPは消費しません）。' },
  riches: { name: '黄金郷の兜', base: 'helm4', floor: 3, tint: '#ffd850', fixed: [['mf', 24, 40], ['luk', 6, 11]], on: { goldp: 100 }, text: '戦闘で獲得する所持金が、2倍になります。' },
  sage: { name: '賢者の片眼鏡', base: 'cap5', floor: 4, tint: '#c8a8ff', fixed: [['int', 6, 10], ['xp', 12, 20]], on: { costp: 25 }, text: 'スキルの消費TPが、25%減少します。' },
  /* ==== 体 ==== */
  verdure: { name: '苔の大鎧', base: 'mail3', floor: 1, job: 'guard', tint: '#90c850', fixed: [['vit', 4, 7], ['hpp', 12, 19]], alter: { taunt: { turns: 2, mods: { regen: .07 } } }, text: '挑発の期間が2ターン延び、効果中は、ターンごとにHPが7%回復します。' },
  emberrobe: { name: '燠火の長衣', base: 'cloth3', floor: 1, job: 'mage', tint: '#ff9050', fixed: [['tpf', 9, 15], ['costp', 4, 8]], alter: Object.fromEntries(['fire', 'firestorm'].map((k) => [k, { versus: { ail: 'burn', mul: 1.35 } }])), on: { burnmul: 60, burn: 12 }, text: '火傷の損害が60%増加し、炎のスキルによる火傷の発生率が12%上昇します。火傷の敵には、炎の術と炎の嵐の威力が1.35倍になります。' },
  brier: { name: '茨の鎧', base: 'mail4', floor: 2, tint: '#70a848', fixed: [['vit', 5, 9], ['defp', 14, 22]], on: { thorn: 150 }, text: '受けた物理損害の1.5倍を、攻撃した敵に返します。' },
  mistveil: { name: '霧纏い', base: 'cloth4', floor: 2, from: ['croc'], tint: '#a0d8e0', fixed: [['agi', 5, 9], ['ward', 38, 55]], open: { evade: [.4, 3] }, text: '戦闘開始時に霧をまとい、3ターンの間、敵の攻撃を40%の確率で回避します。' },
  censer: { name: '香炉守の衣', base: 'cloth4', floor: 2, job: 'healer', tint: '#ffb0d0', fixed: [['tpf', 11, 18], ['agi', 4, 8]], alter: { swiftherb: { target: 'allies' }, cheer: { turns: 2 } }, text: '俊足の薬が、味方全員に効果を発揮します。鼓舞の香の期間が、2ターン延びます。' },
  flamemail: { name: '焔纏いの胸甲', base: 'mail5', floor: 3, job: 'swordsman', tint: '#ff6a30', fixed: [['str', 6, 10], ['regen', 3, 4]], alter: { aura: { turns: 3, mods: { aegis: .75 } } }, text: '炎の闘気の期間が3ターン延び、効果中は、受ける損害が25%減少します。' },
  moonshell: { name: '月影の巨殻', base: 'mail5', floor: 4, from: ['golem'], job: 'guard', tint: '#a8b8ff', fixed: [['vit', 7, 11], ['dmgr', 5, 8]], alter: { cover: { value: .12, self: { counter: 1 }, span: 2 } }, text: '全体防御の軽減率が12%上昇し、使用後は次の番まで、狙われた物理攻撃に必ず反撃します。' },
  starcloak: { name: '星読みの外套', base: 'cloth6', floor: 5, job: 'mage', tint: '#90a0ff', fixed: [['tpf', 16, 26], ['ward', 40, 60]], grant: { barrage: 1 }, alter: { barrage: { cost: .7 } }, text: '未習得でも、万雷を使用できます。消費TPは30%減少します。' },
  whiteguard: { name: '白亜の聖鎧', base: 'mail6', floor: 5, job: 'guard', tint: '#fff0c0', fixed: [['hpp', 18, 28], ['vit', 8, 13]], grant: { fortress: 1 }, alter: { fortress: { rally: .1 } }, text: '未習得でも、城塞の陣を使用できます。城塞の陣の使用時に、味方全員のHPが10%回復します。' },
  /* ==== 装飾 ==== */
  hunter: { name: '狩人の牙飾り', base: 'charm2', floor: 1, tint: '#e8c890', fixed: [['agi', 3, 5], ['crit', 4, 8]], on: { killtp: 6 }, text: '敵が倒れるたびに、自分のTPが6回復します。' },
  alchemy: { name: '調合師の指輪', base: 'charm3', floor: 1, tint: '#70e0a0', fixed: [['int', 2, 5], ['tpf', 5, 10]], on: { itemall: 1 }, text: '戦闘中に自分が使用する回復のアイテムが、味方全員に効果を発揮します。' },
  crown: { name: '樹冠の角飾り', base: 'charm4', floor: 1, from: ['stag'], tint: '#c8e878', fixed: [['str', 3, 6], ['int', 3, 6]], on: { first: 45 }, text: '戦闘の1ターン目に与える損害が、45%増加します。' },
  relicring: { name: '古の核環', base: 'charm4', floor: 1, from: ['guardian'], tint: '#60e8f0', fixed: [['int', 3, 6], ['crit', 5, 9]], on: { weakp: 30 }, text: '弱点を突いた際の損害が、30%増加します。' },
  unbowed: { name: '不屈の証', base: 'charm4', floor: 1, job: 'guard', tint: '#ff7060', fixed: [['vit', 3, 6], ['hpp', 8, 14]], grant: { endure: 1 }, on: { rise: .5 }, text: '未習得でも、不屈が発動します。発動すると、HPが半分まで回復します。' },
  swiftband: { name: '韋駄天の足環', base: 'charm5', floor: 2, tint: '#80f0c8', fixed: [['agi', 6, 10], ['luk', 5, 9]], open: { haste: [1.4, 3] }, text: '戦闘開始時に3ターンの間、「速」が40%上昇します。' },
  prairie: { name: '燎原の指輪', base: 'charm5', floor: 2, tint: '#ff7a2c', fixed: [['matp', 9, 15], ['atkp', 9, 15]], on: { burst: 1 }, text: '火傷の敵が倒れると爆発し、ほかの敵に炎の損害を与え、火傷を広げます。' },
  bloodpact: { name: '血盟の腕輪', base: 'charm6', floor: 3, tint: '#d83048', fixed: [['atkp', 11, 18], ['matp', 11, 18]], on: { blood: .04 }, text: 'スキルの消費TPが半減する代わりに、使用のたびに最大HPの4%を失います。' },
  redclaws: { name: '紅熊の爪飾り', base: 'charm6', floor: 3, from: ['bear'], tint: '#ff5038', fixed: [['str', 5, 9], ['crit', 7, 12]], on: { critd: 60 }, text: '会心時の損害が、60%増加します。' },
  stormeye: { name: '雷獣の眼', base: 'charm7', floor: 3, job: 'mage', tint: '#ffe860', fixed: [['int', 6, 10], ['elem', 14, 22, 'volt']], alter: Object.fromEntries(['volt', 'chain'].map((k) => [k, { crit: 25, refund: .5 }])), text: '雷の術と連鎖雷の会心率が25%上昇し、会心が発生すると、消費したTPの半分が戻ります。' },
  twins: { name: '双子の護符', base: 'charm7', floor: 4, tint: '#ffa8e8', fixed: [['tpf', 13, 21], ['luk', 7, 12]], on: { echo: 18 }, text: 'スキルを使用すると、18%の確率で、もう一度発動します（TPは消費しません）。' },
  mane: { name: '獅子王の鬣', base: 'charm9', floor: 5, from: ['lion'], tint: '#ffc848', fixed: [['agi', 7, 12], ['atkp', 14, 22]], on: { again: 1 }, text: '自分の行動で敵を倒すと、続けてもう一度行動できます（1ターンに1度）。' },
  rebirth: { name: '再誕の琥珀', base: 'charm10', floor: 5, from: ['dragon'], tint: '#ffb040', fixed: [['hpp', 18, 28], ['vit', 7, 12]], on: { rebirth: .5 }, text: '戦闘ごとに1度、戦闘不能になると、直ちにHPの半分で復帰します。' },
};
/** 固有装備が影響するスキルの id（通常攻撃は含まない） */
export const touches = (key) => { const u = UNIQUES[key]; return [...new Set([...Object.keys(u.alter || {}), ...Object.values(u.alter || {}).flatMap((a) => [a.as, a.after?.id]), ...Object.keys(u.grant || {})])].filter((k) => k && k !== 'attack'); };
