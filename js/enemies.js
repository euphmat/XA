// 敵の定義。能力、行動、段階の変化、戦利品。技の定義は foe-acts.js
//
// 能力値は「レベルごとの基準値（BASE）× 区分の倍率（RANK）× 敵ごとの比率（r）」で求める。難易度の全体の調整は BASE と RANK、敵ごとの個性は r で行う。
// lv: 基準とするレベル（出現する階の到達レベルが目安）　r: [HP, 攻撃力, 術攻撃力, 防御力, 術防御力, 速] の比率　race: 種族（装備の特効の対象）
// 絵は assets/foes/＜id＞.png（tools/art/model/foe.py が出力）。size は枠の一辺（基準の画素。通常の敵 60、FOE 108、領域の主 160 が目安）、head は枠の左上から見た頭の中心、mouth は技の起点（省略時は head）
// mod は属性ごとの倍率（1 より大きい=弱点、小さい=耐性）。弱点の倍率は rules.js の WEAK に統一し、値の大きさは、狙いやすさの目安としてのみ使用する。全員が3種類以上の弱点（うち1つ以上は、斬、突、打のいずれか）を持つ。
// shield はシールドの値。省略時は、区分とレベルから求める。acts は [行動, 選ばれやすさ]。loot は落とす素材（通常の敵は55%、FOEとボスは必ず）
// boss は FOE とボス、lord は領域の主、hold は逃走できない敵、suite は主に付き従う敵、rise は倒れた後に一度だけ復活する際の、HPの割合と文
// phases は、HPの割合が at 以下になった際の変化。{ at, say（表示する文）, acts（以後の行動）, mods（永続の強化）, mod（属性の倍率の変更） }
import { ENEMY_ACTS } from './foe-acts.js';

export { ENEMY_ACTS };

/** レベルごとの基準値。[レベル, HP, 攻撃力, 防御力, 術防御力, 速, 経験値, 所持金]。間のレベルは、前後の値から求める */
const BASE = [
  [1, 66, 23, 8, 7, 10, 14, 9], [6, 182, 46, 18, 15, 14, 29, 20], [9, 285, 60, 25, 21, 17, 43, 30], [12, 360, 74, 32, 27, 19, 55, 40], [15, 515, 87, 39, 33, 21, 67, 50], [19, 545, 106, 47, 40, 24, 90, 62],
  [26, 950, 144, 62, 54, 28, 113, 84], [31, 1720, 168, 73, 63, 31, 136, 100], [36, 2570, 210, 84, 73, 34, 141, 116], [42, 3320, 260, 97, 84, 38, 153, 135], [52, 5850, 340, 119, 102, 44, 205, 165], [60, 7420, 385, 137, 117, 49, 250, 190], [70, 8820, 445, 159, 137, 55, 315, 220],
];
/** 区分ごとの倍率。項目の並びは BASE と同じ */
const RANK = { normal: [1, 1, 1, 1, 1, 1, 1], foe: [11.5, 1.5, 1.35, 1.25, 1, 20, 34], lord: [19, 1.3, 1.5, 1.35, 1, 62, 92], warden: [10, 1.15, 1.35, 1.1, 1, 7.5, 13] };
/** 区分とレベルごとの、シールドの値 */
const SHIELD = { normal: (lv) => 2 + Math.floor(lv / 15), foe: (lv) => 6 + Math.floor(lv / 7), lord: (lv) => 9 + Math.floor(lv / 6), warden: (lv) => 6 + Math.floor(lv / 7) };
/** 8人編成、ブレイク、ブーストを前提とした補正。HP、攻撃力（術を含む）、経験値、所持金の倍率 */
const SCALE = {
  hp: (lv, boss) => (boss ? 2.88 + Math.max(0, lv - 28) * .072 : lv < 16 ? 4.5 : lv < 40 ? 3.8 : 4.2),
  atk: (lv, boss) => (!boss ? 1.1 : lv < 8 ? 1.5 : lv < 40 ? 1.7 : 1.6),
  exp: (lv) => 1 + Math.min(.3, lv / 200), gold: (lv) => (lv < 20 ? 1.5 : 1.25),
};
export const baseAt = (lv) => { const k = Math.max(1, BASE.findIndex((b) => b[0] >= lv)), a = BASE[k - 1], b = BASE[k], p = (lv - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, i) => v + (b[i + 1] - v) * p); };

export const ENEMIES = {
  /* ---- 地下1〜5階　翠の回廊 ---- */
  wolf: { name: 'フォレストウルフ', lv: 1, r: [1, 1, .23, 1, .9, 1.3], race: 'beast', size: 54, head: [40, 20], mod: { cut: 1.25, fire: 1.5, stab: 1.2 }, acts: [['bite', 3], ['twin', 1]], mats: [['fang', .5], ['mossfur', .3]] },
  beetle: { name: 'エメラルドビートル', lv: 1, r: [1.2, 1.05, .23, 1.9, .9, .5], race: 'insect', size: 52, head: [38, 34], mouth: [43, 24], mod: { fire: 1.25, cut: .7, stab: .8, bash: 1.4, ice: 1.4 }, acts: [['horn', 3], ['harden', 1]], loot: 'shell' },
  mask: { name: 'ストーンマスク', lv: 1, r: [1.1, .82, .95, 1.9, 1.4, .7], race: 'stone', size: 52, head: [29, 24], float: true, mod: { fire: 1.25, cut: .75, stab: .75, bash: 1.4, volt: 1.5, earth: .7 }, acts: [['pebble', 3], ['gaze', 1]], loot: 'shard' },
  moth: { name: 'ポイズンバタフライ', lv: 1, r: [.76, .86, .86, .6, 1.4, 1.6], race: 'insect', size: 60, head: [32, 27], float: true, mod: { stab: 1.25, fire: 1.5, volt: 1.2, wind: 1.3, earth: .5 }, acts: [['flap', 2], ['powder', 1]], loot: 'dust' },
  vinesnake: { name: 'グリーンスネーク', lv: 7, r: [1.09, .95, .5, .9, 1, 1.15], race: 'beast', size: 54, head: [34, 22], mouth: [42, 25], mod: { fire: 1.4, ice: 1.3, cut: 1.1, water: .7, earth: .8 }, acts: [['vinesnake.fang', 3], ['vinesnake.coil', 2]], loot: 'snakeskin' },
  mantis: { name: 'キラーマンティス', lv: 10, r: [1.01, 1.12, .4, .9, .9, 1.4], race: 'insect', size: 70, head: [37, 23], mouth: [40, 28], mod: { bash: 1.25, fire: 1.4, stab: 1.2, wind: .7 }, acts: [['mantis.sickle', 3], ['mantis.flurry', 2]], loot: 'scythe' },
  boar: { name: 'ワイルドボア', lv: 10, r: [1.43, 1.08, .3, 1.15, .8, .7], race: 'beast', size: 72, head: [41, 48], mouth: [55, 56], mod: { stab: 1.25, fire: 1.3, cut: 1.2, earth: .6 }, acts: [['boar.tusk', 3], ['boar.paw', 2]], loot: 'tusk' },
  kodama: { name: 'コダマ', lv: 13, r: [.79, .7, .95, .8, 1.4, 1.1], race: 'spirit', size: 54, head: [27, 26], float: true, mod: { cut: 1.25, fire: 1.5, dark: 1.3, earth: .6, light: .6, water: .7 }, acts: [['kodama.echo', 3], ['kodama.sprout', 2], ['kodama.bless', 1]], loot: 'spiritnut' },
  guardian: { name: 'エンシェントマスク', lv: 4, rank: 'warden', r: [1, 1, .92, 1, 1, .8], race: 'stone', size: 72, head: [40, 33], hold: true, float: true, mod: { cut: .85, bash: 1.25, volt: 1.4, light: 1.25, earth: .7 }, stun: .4, acts: [['pebble', 2], ['gaze', 1], ['ray', 2], ['crush', 2]], mats: [['shard', 1], ['relic', 1]], drop: { rarity: 2, unique: .3 } },
  stag: { name: 'キングディア', lv: 5, rank: 'foe', r: [.99, .86, .55, 1.2, .9, 1.05], race: 'beast', size: 112, head: [70, 49], mod: { stab: 1.25, fire: 1.4, ice: .8, dark: 1.25, water: .7 }, stun: .3, acts: [['gore', 3], ['stomp', 2], ['bloom', 1]], loot: 'antler' },
  hornet: {
    name: 'クイーンビー', lv: 7.5, rank: 'foe', r: [.92, .98, .6, .9, 1, 1.5], race: 'insect', size: 126, head: [80, 59], mouth: [31, 115], float: true, mod: { fire: 1.4, wind: 1.25, stab: 1.1, earth: .4 }, stun: .3, acts: [['hornet.sting', 3], ['hornet.swarm', 2], ['hornet.order', 1]], loot: 'queensting',
    phases: [{ at: .5, say: 'クイーンビーの羽音が大きくなりました。ここからスピードがアップし、毒針を全体に放ちます。', acts: [['hornet.sting', 3], ['hornet.swarm', 1], ['hornet.needles', 2]], mods: { haste: 1.25 } }],
  },
  ape: {
    name: 'フォレストコング', lv: 10.5, rank: 'foe', r: [.94, .95, .38, 1, .9, .85], race: 'beast', size: 94, head: [53, 31], mouth: [64, 39], mod: { cut: 1.25, fire: 1.35, stab: 1.2, earth: .7 }, stun: .3, acts: [['ape.pummel', 3], ['ape.boulder', 2], ['ape.drum', 1]], loot: 'mossback',
    phases: [{ at: .5, say: 'フォレストコングが怒りました。ここから攻撃力がアップし、全体への攻撃を行います。', acts: [['ape.pummel', 3], ['ape.boulder', 1], ['ape.quake', 2]], mods: { might: 1.15 } }],
  },
  amphis: {
    name: 'ツインサーペント', lv: 13.5, rank: 'foe', r: [.86, .95, .8, 1, 1, 1.05], race: 'beast', size: 100, head: [65, 52], mouth: [76, 58], mod: { cut: 1.25, ice: 1.35, fire: 1.25, water: .7, earth: .8 }, stun: .3, acts: [['amphis.twinfang', 3], ['amphis.crush', 2], ['amphis.miasma', 2]], loot: 'twinfang',
    phases: [{ at: .5, say: '2つの頭が、同時に起き上がりました。ここからスピードがアップします。', acts: [['amphis.twinfang', 4], ['amphis.crush', 2], ['amphis.miasma', 2]], mods: { haste: 1.3 } }],
  },
  tiger: {
    name: 'サーベルタイガー', lv: 16.5, rank: 'foe', r: [1.06, .87, .43, .95, .95, 1.4], race: 'beast', size: 108, head: [77, 65], mouth: [88, 73], mod: { stab: 1.25, fire: 1.35, dark: 1.2, wind: .7 }, stun: .3, acts: [['tiger.jadefang', 3], ['tiger.dash', 2], ['tiger.stalk', 1]], loot: 'jadefang',
    phases: [{ at: .5, say: 'サーベルタイガーの牙が、緑色に光りました。ここから攻撃力がアップします。', acts: [['tiger.jadefang', 3], ['tiger.dash', 2], ['tiger.stalk', 2]], mods: { might: 1.15 } }],
  },
  treelord: {
    name: 'キングトレント', lv: 18, rank: 'lord', r: [.65, .74, .7, 1, .95, .8], race: 'plant', size: 160, head: [79, 69], mouth: [57, 121], mod: { fire: 1.4, cut: 1.15, dark: 1.1, water: .5, earth: .5, light: .8 }, stun: .2, suite: ['kodama', 'kodama'], acts: [['treelord.branch', 3], ['treelord.rootwave', 2], ['treelord.seeds', 2]], loot: 'kingbark',
    phases: [
      { at: .66, say: 'キングトレントが、大地の栄養を吸い始めました。ここからHPを回復する技を使います。', acts: [['treelord.branch', 3], ['treelord.rootwave', 2], ['treelord.seeds', 2], ['treelord.drink', 2]], mods: { aegis: .92 } },
      { at: .33, say: 'キングトレントの葉が、強く光り始めました。ここから攻撃力がアップし、全体への大技を使います。', acts: [['treelord.branch', 3], ['treelord.rootwave', 2], ['treelord.seeds', 1], ['treelord.drink', 1], ['treelord.crown', 2]], mods: { might: 1.12 } },
    ],
  },

  /* ---- 地下6〜10階　霧雨の水郷 ---- */
  frog: { name: 'アクアフロッグ', lv: 19, r: [1.05, .95, .75, .85, .9, .95], race: 'aqua', size: 58, head: [35, 32], mouth: [40, 34], mod: { stab: 1.25, volt: 1.5, wind: 1.2, ice: 1.2, fire: .8, water: .4 }, acts: [['tongue', 3], ['mudspit', 2]], loot: 'frogskin' },
  jelly: { name: 'ジェリーフィッシュ', lv: 19, r: [.92, .6, .95, .6, 1.4, .75], race: 'aqua', size: 56, head: [32, 16], mouth: [31, 24], float: true, mod: { cut: 1.3, stab: 1.3, bash: .6, volt: 1.3, water: .4 }, acts: [['tentacle', 3], ['foam', 1]], loot: 'jelly' },
  dragonfly: { name: 'ドラゴンフライ', lv: 19, r: [.82, 1.02, .5, .65, .85, 1.7], race: 'insect', size: 62, head: [45, 32], float: true, mod: { ice: 1.5, stab: 1.3, bash: 1.2, volt: 1.2, wind: .6, earth: .5 }, acts: [['dive', 3], ['circle', 1]], loot: 'wing' },
  crab: { name: 'シザークラブ', lv: 22, r: [1.05, 1, .4, 1.6, .85, .6], race: 'aqua', size: 64, head: [38, 40], mouth: [39, 48], mod: { ice: 1.25, volt: 1.5, bash: 1.2, cut: .6, stab: .8, water: .4 }, acts: [['crab.pincer', 3], ['crab.froth', 1]], loot: 'crabshell' },
  heron: { name: 'ミストヘロン', lv: 22, r: [.85, 1.05, .8, .8, 1, 1.35], race: 'bird', size: 78, head: [46, 20], mouth: [61, 24], mod: { ice: 1.25, volt: 1.4, stab: 1.2, wind: .7, water: .6, earth: .8 }, acts: [['heron.bill', 3], ['heron.mist', 1]], loot: 'heronquill' },
  eel: { name: 'サンダーイール', lv: 25, r: [.95, .95, .95, .85, 1, 1.1], race: 'aqua', size: 70, head: [46, 37], mouth: [54, 39], float: true, mod: { earth: 1.5, stab: 1.2, wind: 1.1, volt: .2, water: .5 }, acts: [['eel.jaw', 3], ['eel.discharge', 2]], loot: 'voltfin' },
  turtle: { name: 'ロータスタートル', lv: 27, r: [1.3, .95, .5, 1.65, 1.1, .4], race: 'aqua', size: 64, head: [47, 39], mouth: [54, 41], mod: { volt: 1.4, bash: 1.3, wind: 1.1, cut: .7, stab: .8, water: .4 }, acts: [['turtle.shell', 3], ['turtle.shelter', 2]], loot: 'lotusshell' },
  nixie: { name: 'ミストフェアリー', lv: 27, r: [.75, .5, 1.05, .7, 1.4, 1.1], race: 'spirit', size: 52, head: [27, 13], mouth: [33, 25], float: true, mod: { cut: 1.25, volt: 1.5, wind: 1.2, dark: 1.1, water: .2, ice: .6, fire: .8 }, acts: [['nixie.sphere', 3], ['nixie.frost', 2]], loot: 'mistdrop' },
  croc: {
    name: 'ミストクロコダイル', lv: 20, rank: 'foe', r: [1.1, .96, .51, 1.1, .9, .85], race: 'aqua', size: 108, head: [74, 77], mouth: [86, 80], mod: { volt: 1.4, stab: 1.2, wind: 1.1, bash: .75, fire: .9, water: .4 }, stun: .3, acts: [['devour', 3], ['tailsweep', 2], ['submerge', 1]], loot: 'mistscale',
    phases: [{ at: .5, say: 'ミストクロコダイルが、霧の中で牙をむきました。ここからスピードがアップします。', acts: [['devour', 3], ['tailsweep', 2], ['submerge', 2]], mods: { haste: 1.25 } }],
  },
  manta: {
    name: 'クラウドマンタ', lv: 22.5, rank: 'foe', r: [.78, .98, .8, .9, 1.05, 1.2], race: 'aqua', size: 94, head: [68, 67], mouth: [74, 74], float: true, mod: { bash: 1.25, volt: 1.4, stab: 1.2, water: .4, earth: .6 }, stun: .3, acts: [['manta.wing', 3], ['manta.tail', 2], ['manta.rise', 1]], loot: 'cloudfin',
    phases: [{ at: .5, say: 'クラウドマンタが、雲をまといました。ここからスピードがアップし、空からの攻撃が増えます。', acts: [['manta.wing', 3], ['manta.tail', 2], ['manta.rise', 2]], mods: { haste: 1.2 } }],
  },
  hermit: {
    name: 'タワーヤドカリ', lv: 25, rank: 'foe', r: [.62, .85, .46, 1.3, 1, .55], race: 'aqua', size: 106, head: [61, 73], mouth: [71, 86], mod: { ice: 1.25, volt: 1.35, bash: 1.25, cut: .8, stab: .9, water: .5 }, stun: .3, acts: [['hermit.claw', 3], ['hermit.tower', 2], ['hermit.hide', 1]], loot: 'towershell',
    phases: [{ at: .5, say: '背中のタワーに、ひびが入りました。ここから攻撃力がアップし、受けるダメージが増えます。', acts: [['hermit.claw', 3], ['hermit.tower', 3]], mods: { might: 1.25, aegis: 1.15 } }],
  },
  kelpie: {
    name: 'ケルピー', lv: 27, rank: 'foe', r: [.95, 1.1, 1.01, .9, 1.15, 1.35], race: 'spirit', size: 114, head: [82, 42], mouth: [91, 54], mod: { stab: 1.25, volt: 1.4, wind: 1.25, water: .3, ice: .8 }, stun: .3, acts: [['kelpie.hoof', 3], ['kelpie.wave', 2], ['kelpie.mirage', 1]], loot: 'mirrorhoof',
    phases: [{ at: .5, say: 'ケルピーのたてがみが、凍りつきました。ここから全体を凍結させる技を使います。', acts: [['kelpie.hoof', 3], ['kelpie.wave', 2], ['kelpie.neigh', 2], ['kelpie.mirage', 1]], mods: { haste: 1.15 } }],
  },
  toad: {
    name: 'キングトード', lv: 29, rank: 'foe', r: [1.1, .94, .66, 1, 1, .65], race: 'aqua', size: 92, head: [43, 41], mouth: [65, 53], mod: { stab: 1.25, fire: 1.3, volt: 1.25, water: .5, earth: .8 }, stun: .3, acts: [['toad.tongue', 3], ['toad.oil', 2], ['toad.crouch', 2]], loot: 'toadoil',
    phases: [{ at: .5, say: 'キングトードの体が、大きくふくらみました。ここから攻撃力がアップします。', acts: [['toad.tongue', 3], ['toad.oil', 1], ['toad.crouch', 3]], mods: { might: 1.15 } }],
  },
  jellyqueen: {
    name: 'クイーンジェリー', lv: 30, rank: 'lord', r: [.68, .57, .8, .9, 1.15, .9], race: 'aqua', size: 174, head: [94, 80], mouth: [96, 105], float: true, mod: { wind: 1.35, cut: 1.2, dark: 1.1, bash: .7, volt: .7, water: .3 }, stun: .2, suite: ['jelly', 'jelly'], acts: [['jellyqueen.tentacles', 3], ['jellyqueen.wave', 3]], loot: 'queenveil',
    phases: [
      { at: .66, say: 'クイーンジェリーが、ベールを広げました。ここから受けるダメージを減らす技と、攻撃力を下げる歌を使います。', acts: [['jellyqueen.tentacles', 3], ['jellyqueen.wave', 3], ['jellyqueen.veil', 1], ['jellyqueen.lullaby', 2]], mods: { haste: 1.15 } },
      { at: .33, say: '霧の中に、雷雲が広がりました。ずぶ濡れの間は、雷のダメージが増えます。', acts: [['jellyqueen.tentacles', 3], ['jellyqueen.wave', 3], ['jellyqueen.lullaby', 1], ['jellyqueen.storm', 2]], mods: { might: 1.12 } },
    ],
  },

  /* ---- 地下11〜15階　朽葉の根窟 ---- */
  pitcher: { name: 'ハニープラント', lv: 31, r: [.98, .92, .95, .8, 1.05, .6], race: 'plant', size: 60, head: [36, 37], mouth: [33, 25], mod: { fire: 1.5, cut: 1.2, wind: 1.2, volt: .8, water: .5 }, acts: [['dissolve', 2], ['vine', 3]], loot: 'nectar' },
  spider: { name: 'アンバースパイダー', lv: 31, r: [.88, 1, .75, .8, .8, 1.25], race: 'insect', size: 64, head: [43, 41], mouth: [45, 45], mod: { fire: 1.4, bash: 1.3, stab: 1.1, ice: 1.1, wind: .8 }, acts: [['venomfang', 3], ['web', 2]], loot: 'silk' },
  treant: { name: 'トレント', lv: 31, r: [1.35, 1.03, .6, 1.25, .9, .4], race: 'plant', size: 64, head: [33, 36], mouth: [34, 44], mod: { wind: 1.25, fire: 1.6, cut: 1.1, bash: .8, ice: .8, water: .5, earth: .6 }, acts: [['mallet', 3], ['takeroot', 1]], loot: 'heartwood' },
  bat: { name: 'レッドバット', lv: 34, r: [.72, .98, .6, .7, .85, 1.6], race: 'beast', size: 70, head: [38, 31], mouth: [42, 35], float: true, mod: { light: 1.4, stab: 1.2, volt: 1.2, dark: .5, earth: .5, wind: .8 }, acts: [['bat.drain', 3], ['bat.screech', 1]], loot: 'copperwing' },
  mole: { name: 'ドリルモール', lv: 34, r: [1.15, 1.08, .4, 1.1, .8, .8], race: 'beast', size: 66, head: [36, 30], mouth: [44, 36], mod: { water: 1.3, ice: 1.3, stab: 1.1, earth: .4 }, acts: [['mole.claw', 3], ['mole.burrow', 2]], loot: 'digclaw' },
  scorpion: { name: 'レッドスコーピオン', lv: 36, r: [.95, 1.05, .5, 1.25, .9, 1], race: 'insect', size: 72, head: [37, 52], mouth: [43, 58], mod: { ice: 1.4, bash: 1.2, stab: 1.1, cut: .8, fire: .8, earth: .7 }, acts: [['scorpion.sting', 3], ['scorpion.claws', 2]], loot: 'stinger' },
  salamander: { name: 'フレイムリザード', lv: 38, r: [1.1, 1, .95, .9, 1, .75], race: 'beast', size: 64, head: [44, 44], mouth: [50, 47], mod: { water: 1.5, ice: 1.3, stab: 1.15, fire: .1 }, acts: [['salamander.jaw', 3], ['salamander.breath', 2]], loot: 'emberskin' },
  centipede: { name: 'センチピード', lv: 38, r: [.95, 1.05, .4, 1.15, .85, 1.25], race: 'insect', size: 68, head: [43, 26], mouth: [48, 29], mod: { ice: 1.25, fire: 1.4, bash: 1.2, cut: .8, earth: .7 }, acts: [['centipede.legs', 3], ['centipede.coil', 2]], loot: 'legplate' },
  bear: {
    name: 'レッドベア', lv: 32, rank: 'foe', r: [1.12, 1.05, .4, 1.05, .9, .9], race: 'beast', size: 104, head: [58, 35], mouth: [68, 41], mod: { cut: 1.25, fire: 1.4, stab: 1.25, ice: .9, earth: .75 }, stun: .3, acts: [['rend', 3], ['bearhug', 2], ['bellow', 1]], loot: 'redclaw',
    phases: [{ at: .4, say: 'レッドベアが怒りました。ここから攻撃力とスピードがアップし、全体への攻撃を行います。', acts: [['rend', 4], ['bearhug', 2], ['leafstorm', 2]], mods: { might: 1.2, haste: 1.2 } }],
  },
  antlion: {
    name: 'アントライオン', lv: 34, rank: 'foe', r: [.97, 1.08, .75, 1.2, .9, .7], race: 'insect', size: 108, head: [57, 64], mouth: [67, 68], mod: { water: 1.35, ice: 1.25, stab: 1.1, earth: .3, fire: .8 }, stun: .3, acts: [['antlion.jaws', 3], ['antlion.sand', 2], ['antlion.blind', 1]], loot: 'sandjaw',
    phases: [{ at: .5, say: '足元の砂が、はげしくうずまいています。ここから全体への攻撃が増えます。', acts: [['antlion.jaws', 3], ['antlion.sand', 3], ['antlion.blind', 2]], mods: { might: 1.12 } }],
  },
  vampbat: {
    name: 'ヴァンパイアロード', lv: 36, rank: 'foe', r: [1.06, .98, .92, .9, 1.1, 1.4], race: 'beast', size: 112, head: [60, 46], mouth: [66, 53], float: true, mod: { light: 1.45, stab: 1.2, fire: 1.1, dark: .3, earth: .4 }, stun: .3, acts: [['vampbat.feast', 3], ['vampbat.wing', 2], ['vampbat.night', 2]], loot: 'crimsonwing',
    phases: [{ at: .5, say: 'ヴァンパイアロードの翼が、赤く染まりました。ここから攻撃力がアップし、吸血が増えます。', acts: [['vampbat.feast', 4], ['vampbat.wing', 2], ['vampbat.night', 2]], mods: { might: 1.15 } }],
  },
  scorpking: {
    name: 'アンバースコーピオン', lv: 38, rank: 'foe', r: [1.2, 1.08, .5, 1.35, .95, .9], race: 'insect', size: 112, head: [62, 81], mouth: [70, 88], mod: { fire: 1.35, bash: 1.2, stab: 1.1, cut: .7, volt: .6 }, stun: .3, acts: [['scorpking.stinger', 3], ['scorpking.claws', 2], ['scorpking.amber', 1]], loot: 'amberplate',
    phases: [{ at: .5, say: 'アンバーのよろいがくだけました。ここから受けるダメージが増え、スピードがアップします。', acts: [['scorpking.stinger', 3], ['scorpking.claws', 3]], mods: { aegis: 1.2, haste: 1.35 } }],
  },
  rootworm: {
    name: 'ジャイアントワーム', lv: 40, rank: 'foe', r: [1.5, 1.06, .75, 1, .9, .7], race: 'insect', size: 108, head: [69, 59], mouth: [74, 63], mod: { cut: 1.25, fire: 1.4, stab: 1.25, earth: .4, water: .8 }, stun: .3, acts: [['rootworm.gulp', 3], ['rootworm.crawl', 2], ['rootworm.acid', 2]], loot: 'rootcore',
    phases: [{ at: .4, say: 'ジャイアントワームが、まわりの根を食べ始めました。ここからHPを回復する技を使います。', acts: [['rootworm.gulp', 3], ['rootworm.crawl', 2], ['rootworm.acid', 2], ['rootworm.feed', 1]], mods: { might: 1.12 } }],
  },
  arachne: {
    name: 'アラクネ', lv: 41, rank: 'lord', r: [.92, 1.06, 1.01, 1, 1.05, 1.1], race: 'insect', size: 156, head: [88, 61], mouth: [97, 114], mod: { fire: 1.4, stab: 1.15, ice: 1.1, cut: .8, earth: .7 }, stun: .2, suite: ['spider', 'spider'], acts: [['arachne.needle', 3], ['arachne.bind', 2], ['arachne.weave', 2]], loot: 'goldsilk',
    phases: [
      { at: .66, say: 'アラクネが、子どものクモを呼びました。ここから全体を毒にする技を使います。', acts: [['arachne.needle', 3], ['arachne.bind', 2], ['arachne.weave', 1], ['arachne.brood', 2]], mods: { haste: 1.12 } },
      { at: .33, say: '広間のすべての糸が、金色に光りました。ここから攻撃力がアップし、全体への大技を使います。', acts: [['arachne.needle', 3], ['arachne.bind', 1], ['arachne.weave', 1], ['arachne.brood', 2], ['arachne.loom', 2]], mods: { might: 1.12 } },
    ],
  },

  /* ---- 地下16〜20階　月影の祭殿 ---- */
  wisp: { name: 'ウィスプ', lv: 42, r: [.82, .5, 1, .8, 1.3, 1], race: 'spirit', size: 60, head: [34, 32], float: true, mod: { water: 1.5, ice: 1.5, light: 1.3, stab: .7, fire: .3, cut: .8, bash: .8, dark: .4 }, acts: [['ghostfire', 3], ['lanterns', 1]], loot: 'soulember' },
  owl: { name: 'ムーンオウル', lv: 42, r: [.92, 1, .88, .85, 1.1, 1.3], race: 'bird', size: 64, head: [36, 22], float: true, mod: { volt: 1.4, light: 1.3, fire: 1.2, bash: 1.1, ice: .7, wind: .6, dark: .5 }, acts: [['feathers', 2], ['frostwind', 2], ['talon', 2]], loot: 'plume' },
  sentinel: { name: 'ストーンソルジャー', lv: 42, r: [1.18, 1.06, .5, 1.45, .9, .5], race: 'stone', size: 64, head: [33, 19], mod: { bash: 1.4, volt: 1.2, water: 1.2, light: 1.1, cut: .7, stab: .6, fire: .8, earth: .6 }, acts: [['spear', 3], ['shieldup', 1]], loot: 'rune' },
  mirror: { name: 'ムーンミラー', lv: 45, r: [.85, .5, 1, 1.1, 1.8, .7], race: 'stone', size: 66, head: [34, 35], float: true, mod: { earth: 1.25, dark: 1.25, bash: 1.5, stab: .9, light: .2, fire: .4, ice: .4, volt: .4, water: .4, wind: .4 }, acts: [['mirror.beam', 3], ['mirror.refract', 1], ['mirror.polish', 1]], loot: 'moonglass' },
  gargoyle: { name: 'ガーゴイル', lv: 45, r: [1.1, 1.05, .7, 1.45, .95, .85], race: 'stone', size: 76, head: [46, 36], mouth: [52, 39], mod: { bash: 1.4, light: 1.2, water: 1.2, cut: .7, stab: .7, earth: .5, wind: .8 }, acts: [['gargoyle.dive', 3], ['gargoyle.petrify', 1], ['gargoyle.stone', 1]], loot: 'gargstone' },
  panther: { name: 'シャドウパンサー', lv: 47, r: [.88, 1.1, .4, .85, .9, 1.55], race: 'beast', size: 72, head: [49, 43], mouth: [55, 45], mod: { light: 1.45, bash: 1.1, fire: 1.2, dark: .3 }, acts: [['panther.claws', 3], ['panther.pounce', 2]], loot: 'nightfur' },
  priest: { name: 'ダークプリースト', lv: 49, r: [.82, .5, 1.05, .75, 1.3, .95], race: 'spirit', size: 74, head: [39, 29], float: true, mod: { fire: 1.25, light: 1.5, bash: 1.2, dark: .2 }, acts: [['priest.bolt', 3], ['priest.prayer', 2], ['priest.hex', 1]], loot: 'shadowcloth' },
  armor: { name: 'リビングアーマー', lv: 49, r: [1.12, 1.15, .3, 1.35, .8, .65], race: 'spirit', size: 86, head: [41, 29], mouth: [46, 33], mod: { light: 1.3, bash: 1.3, volt: 1.2, cut: .7, stab: .6, dark: .4 }, acts: [['armor.slash', 3], ['armor.cleave', 2]], loot: 'oldplate' },
  golem: {
    name: 'ムーンゴーレム', lv: 43, rank: 'foe', r: [.65, .85, .71, 1.25, .95, .5], race: 'stone', size: 112, head: [64, 29], mouth: [70, 53], mod: { bash: 1.3, light: 1.3, water: 1.2, cut: .75, stab: .7, fire: .9, dark: .6 }, stun: .35, acts: [['fist', 3], ['tremor', 2], ['moongather', 2]], loot: 'moonheart',
    phases: [{ at: .5, say: 'ムーンゴーレムの胸の月が、強く光り始めました。ここから受けるダメージが減り、大技が増えます。', acts: [['fist', 3], ['tremor', 2], ['moongather', 3]], mods: { aegis: .85 } }],
  },
  reaper: {
    name: 'ダークリーパー', lv: 45, rank: 'foe', r: [1.06, 1.24, 1.03, .85, 1.1, 1.2], race: 'spirit', size: 120, head: [64, 50], float: true, mod: { fire: 1.25, light: 1.5, bash: 1.15, stab: .7, ice: .7, dark: .2 }, stun: .3, acts: [['reaper.scythe', 3], ['reaper.mist', 2], ['reaper.fade', 1]], loot: 'reapersickle',
    phases: [{ at: .5, say: 'ダークリーパーの姿が、闇にとけ始めました。ここから攻撃を回避しやすくなり、大技が増えます。', acts: [['reaper.scythe', 3], ['reaper.mist', 2], ['reaper.fade', 2]], mods: { evade: .15 } }],
  },
  twinhound: {
    name: 'オルトロス', lv: 47, rank: 'foe', r: [1.2, 1.02, .85, .95, .95, 1.3], race: 'beast', size: 112, head: [66, 61], mouth: [77, 67], mod: { fire: 1.35, light: 1.2, bash: 1.2, ice: .3, dark: .7 }, stun: .3, acts: [['twinhound.fangs', 3], ['twinhound.frost', 2], ['twinhound.howl', 1]], loot: 'crescentfang',
    phases: [{ at: .5, say: 'オルトロスが、三日月の光をあびました。ここからスピードがアップし、全体への突進を行います。', acts: [['twinhound.fangs', 3], ['twinhound.frost', 2], ['twinhound.rush', 2]], mods: { haste: 1.2 } }],
  },
  sphinx: {
    name: 'スフィンクス', lv: 49, rank: 'foe', r: [.95, 1.08, .98, 1.03, 1.15, .6], race: 'stone', size: 112, head: [67, 52], mouth: [70, 57], mod: { bash: 1.3, dark: 1.25, water: 1.2, light: .4, cut: .75, stab: .7 }, stun: .3, acts: [['sphinx.paw', 3], ['sphinx.riddle', 2], ['sphinx.judge', 1]], loot: 'riddlestone',
    phases: [{ at: .5, say: 'スフィンクスの両目が、青白く光りました。ここから受けるダメージが減り、大技が増えます。', acts: [['sphinx.paw', 3], ['sphinx.riddle', 2], ['sphinx.judge', 2]], mods: { aegis: .88 } }],
  },
  nightmare: {
    name: 'ナイトメア', lv: 50, rank: 'foe', r: [.75, .77, .64, .95, 1, 1.4], race: 'spirit', size: 118, head: [75, 52], mouth: [83, 61], mod: { light: 1.45, bash: 1.1, ice: 1.1, dark: .3, fire: .8 }, stun: .3, acts: [['nightmare.hoof', 3], ['nightmare.gallop', 2], ['nightmare.terror', 2]], loot: 'nightmane',
    phases: [{ at: .5, say: 'ナイトメアのたてがみが、炎のように逆立ちました。ここから攻撃力とスピードがアップします。', acts: [['nightmare.hoof', 3], ['nightmare.gallop', 3], ['nightmare.terror', 1]], mods: { might: 1.12, haste: 1.15 } }],
  },
  moonpriest: {
    name: 'エクリプスキング', lv: 51, rank: 'lord', r: [.84, .83, .9, .95, 1.1, 1], race: 'spirit', size: 162, head: [78, 61], mouth: [83, 68], float: true, mod: { dark: 1.4, bash: 1.15, earth: 1.25, light: .3 }, stun: .2, acts: [['moonpriest.full', 3], ['moonpriest.blade', 2]], loot: 'eclipsecrown',
    phases: [
      { at: .66, say: '月が、半分に欠けました。弱点が炎に変わり、ここから氷の技を使います。', acts: [['moonpriest.half', 3], ['moonpriest.blade', 2], ['moonpriest.veil', 1]], mods: { haste: 1.12 }, mod: { fire: 1.4, bash: 1.15, volt: 1.25, ice: .2 } },
      { at: .33, say: '月食が始まりました。弱点が光に変わり、ここから闇の技と全体への大技を使います。', acts: [['moonpriest.eclipse', 3], ['moonpriest.blade', 2], ['moonpriest.total', 2]], mods: { might: 1.12 }, mod: { light: 1.5, bash: 1.15, cut: 1.25, dark: .1 } },
    ],
  },

  /* ---- 地下21〜25階　樹心の聖域 ---- */
  knight: { name: 'ホワイトナイト', lv: 52, r: [1.34, 1.03, .6, 1.35, .95, .7], race: 'plant', size: 66, head: [33, 22], mod: { dark: 1.4, volt: 1.3, bash: 1.2, cut: .85, light: .4 }, acts: [['lance', 3], ['hymn', 1]], loot: 'whitebranch' },
  lizard: { name: 'クリスタルリザード', lv: 52, r: [1.22, 1, .85, 1.15, 1.05, .8], race: 'dragon', size: 62, head: [44, 42], mouth: [51, 44], mod: { bash: 1.4, fire: 1.3, earth: 1.2, dark: 1.1, light: .6, ice: .3 }, acts: [['crystalfang', 3], ['icebreath', 2]], loot: 'prism' },
  serpent: { name: 'ウィングスネーク', lv: 52, r: [1.08, 1, .95, .9, 1, 1.35], race: 'dragon', size: 76, head: [52, 30], mouth: [59, 32], float: true, mod: { ice: 1.4, stab: 1.3, cut: 1.2, dark: 1.1, wind: .5, volt: .3 }, acts: [['thunderbolt', 2], ['constrict', 3]], loot: 'skyfeather' },
  crystal: { name: 'アンバークリスタル', lv: 55, r: [1.01, .4, 1.05, 1.5, 1.2, .8], race: 'stone', size: 74, head: [40, 33], float: true, mod: { earth: 1.25, dark: 1.5, bash: 1.3, light: .2, cut: .5, stab: .5, fire: .7 }, acts: [['crystal.ray', 3], ['crystal.scatter', 2]], loot: 'ambercrystal' },
  griffin: { name: 'サングリフォン', lv: 55, r: [1.2, 1.08, .85, .95, .95, 1.4], race: 'bird', size: 82, head: [49, 36], mouth: [56, 38], mod: { dark: 1.3, volt: 1.3, stab: 1.2, light: .6, wind: .3, earth: .5 }, acts: [['griffin.dive', 3], ['griffin.gale', 2]], loot: 'sunfeather' },
  unicorn: { name: 'ユニコーン', lv: 57, r: [1.26, 1.05, .8, 1, 1.15, 1.2], race: 'beast', size: 88, head: [57, 35], mouth: [63, 41], mod: { bash: 1.25, dark: 1.5, fire: 1.2, light: .2 }, acts: [['unicorn.horn', 3], ['unicorn.light', 1]], loot: 'whitehorn' },
  diva: { name: 'セイレーン', lv: 58, r: [.98, .4, 1, .8, 1.25, 1], race: 'plant', size: 76, head: [38, 27], mouth: [43, 31], mod: { dark: 1.4, fire: 1.4, cut: 1.1, water: .6, light: .6 }, acts: [['diva.petals', 2], ['diva.lullaby', 2], ['diva.lament', 1]], loot: 'songpetal' },
  angel: { name: 'アークエンジェル', lv: 58, r: [1.14, .95, 1.03, .95, 1.2, 1.15], race: 'spirit', size: 92, head: [47, 31], mouth: [50, 36], float: true, mod: { bash: 1.25, dark: 1.5, stab: 1.1, light: .1 }, acts: [['angel.rain', 3], ['angel.halo', 2], ['angel.aegis', 1]], loot: 'goldhalo' },
  lion: {
    name: 'エメラルドライオン', lv: 53, rank: 'foe', r: [.82, .83, .69, 1, 1, 1.4], race: 'beast', size: 108, head: [71, 56], mouth: [81, 61], mod: { bash: 1.25, ice: 1.35, dark: 1.3, wind: .7, volt: .5 }, stun: .3, acts: [['pounce', 3], ['volley', 2], ['goldroar', 1]], loot: 'goldmane',
    phases: [{ at: .5, say: 'エメラルドライオンのたてがみに、雷が走りました。ここから攻撃力とスピードがアップします。', acts: [['pounce', 3], ['volley', 3], ['goldroar', 1]], mods: { haste: 1.2, might: 1.12 } }],
  },
  phoenix: {
    name: 'フェニックス', lv: 55, rank: 'foe', r: [.54, .96, .94, .85, 1.1, 1.3], race: 'bird', size: 122, head: [69, 45], mouth: [77, 49], float: true, mod: { stab: 1.25, water: 1.45, ice: 1.2, dark: 1.2, fire: .1, wind: .6, earth: .5 }, stun: .3, acts: [['phoenix.wing', 3], ['phoenix.blaze', 3]], loot: 'flameplume', rise: { hp: .4, say: '灰の中から、フェニックスがよみがえりました。復活は、一度だけです。' },
    phases: [{ at: .5, say: 'フェニックスの羽が、白く燃えています。ここから全体への大技を使います。', acts: [['phoenix.wing', 3], ['phoenix.blaze', 2], ['phoenix.sun', 2]], mods: { might: 1.1 } }],
  },
  colossus: {
    name: 'コロッサス', lv: 57, rank: 'foe', r: [.68, .81, .65, 1.14, 1, .5], race: 'stone', size: 118, head: [58, 38], mod: { dark: 1.35, bash: 1.25, water: 1.1, light: .4, cut: .7, stab: .7 }, stun: .3, acts: [['colossus.hammer', 3], ['colossus.pulse', 2], ['colossus.mend', 1]], loot: 'whitecore',
    phases: [{ at: .5, say: 'コロッサスのコアが、見えるようになりました。ここから受けるダメージが増え、大技を使います。', acts: [['colossus.hammer', 3], ['colossus.pulse', 2], ['colossus.core', 2]], mods: { aegis: 1.12, might: 1.12 } }],
  },
  hydra: {
    name: 'クリスタルヒドラ', lv: 58, rank: 'foe', r: [1.1, 1.03, .95, 1.1, 1, .95], race: 'dragon', size: 118, head: [63, 68], mouth: [73, 72], mod: { dark: 1.35, volt: 1.2, stab: 1.1, ice: .7, water: .7, fire: .7 }, stun: .3, acts: [['hydra.heads', 3], ['hydra.frost', 2], ['hydra.flame', 2]], loot: 'hydrahorn',
    phases: [{ at: .5, say: 'なくなった首が、また生え始めました。ここからHPを回復する技を使います。', acts: [['hydra.heads', 3], ['hydra.frost', 2], ['hydra.flame', 2], ['hydra.regrow', 1]], mods: { haste: 1.2 } }],
  },
  seraph: {
    name: 'セラフィム', lv: 59, rank: 'foe', r: [1.12, 1.02, 1.02, .95, 1.2, 1.25], race: 'spirit', size: 118, head: [57, 47], mouth: [61, 53], float: true, mod: { bash: 1.25, dark: 1.55, stab: 1.1, light: .1 }, stun: .3, acts: [['seraph.lance', 3], ['seraph.wings', 2], ['seraph.hymn', 2]], loot: 'seraphwing',
    phases: [{ at: .5, say: '6枚の翼が、すべて開きました。ここから攻撃力がアップし、全体への大技を使います。', acts: [['seraph.lance', 3], ['seraph.wings', 2], ['seraph.judge', 2]], mods: { might: 1.12 } }],
  },
  dragon: {
    name: 'エンシェントドラゴン', lv: 60, rank: 'lord', r: [1.14, 1.01, .96, .93, 1.05, .85], race: 'dragon', size: 162, head: [111, 64], mouth: [125, 73], mod: { stab: 1.25, fire: 1.35, dark: 1.3, ice: .8, volt: .9, light: .7, earth: .7, water: .8 }, stun: .2, acts: [['dragonclaw', 3], ['roots', 2], ['amberbreath', 2]], loot: 'amberheart',
    phases: [
      { at: .66, say: 'エンシェントドラゴンの体から、たくさんの根がのび始めました。ここから毒の霧を使います。', acts: [['dragonclaw', 3], ['roots', 3], ['amberbreath', 2], ['rotmist', 2]], mods: { aegis: .9 } },
      { at: .33, say: 'アンバーの心臓が、はげしく動いています。ここから攻撃力とスピードがアップし、全体への大技を使います。', acts: [['dragonclaw', 3], ['roots', 2], ['amberbreath', 2], ['heartbeat', 1], ['gathering', 2]], mods: { might: 1.15, haste: 1.2 } },
    ],
  },
};

/* 比率から、実際の能力値と、区分ごとの既定の項目を求める */
const r2 = (v) => (v > 1000 ? Math.round(v / 10) * 10 : Math.round(v));
for (const e of Object.values(ENEMIES)) {
  const rank = (e.rank ||= 'normal'), [hp, atk, def, mdf, agi, exp, gold] = baseAt(e.lv).map((v, i) => v * RANK[rank][i]), [a, b, c, d, f, g] = e.r, fit = (k) => SCALE[k](e.lv, rank !== 'normal');
  Object.assign(e, { hp: r2(hp * a * fit('hp')), atk: r2(atk * b * fit('atk')), mat: r2(atk * c * fit('atk')), def: r2(def * d), mdf: r2(mdf * f), agi: r2(agi * g), exp: r2(exp * fit('exp')), gold: r2(gold * fit('gold')) });
  e.shield ??= SHIELD[rank](e.lv) + (e.r[3] >= 1.3 ? 1 : 0); // 守りの堅い敵は、1多い
  if (rank !== 'normal') e.boss = true; if (rank === 'lord') e.lord = e.hold = true;
  e.mats ||= [[e.loot, e.boss ? 1 : .55]]; if (e.boss) e.drop ||= { rarity: e.lord || e.lv > 30 ? 3 : 2, unique: e.lord ? .7 : .45 }; // drop は、必ず落とす装備の条件
}
