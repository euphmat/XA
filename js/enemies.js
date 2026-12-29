// 敵の定義。能力、行動、段階の変化、戦利品
//
// 絵は assets/foes/＜id＞.png（tools/art/model/foe.py が出力）。size は枠の一辺（基準の画素。通常の敵 60、強敵 108、階層の主 160 が目安）、head は枠の左上から見た頭の中心、mouth は技の起点（省略時は head）。mod は属性ごとの倍率（1 より大きい=弱点、小さい=耐性）
// acts は [行動, 選ばれやすさ]。mats は [素材, 入手率]。drop は必ず落とす装備の条件（level を省くと、階の番号+1）
// boss は強敵とボス、lord は階層の主、hold は逃走できない敵
// phases は、HPの割合が at 以下になった際の変化。{ at, say（表示する文）, acts（以後の行動）, mods（永続の強化） }

import { FOE_MOD } from './elements.js';

export const ENEMIES = {
  /* ---- 地下1階　翠の回廊 ---- */
  wolf: { name: '苔狼', size: 54, head: [40, 20], hp: 66, atk: 22, def: 8, mat: 5, mdf: 6, agi: 13, exp: 15, gold: 9, mod: { fire: 1.5 }, acts: [['bite', 3], ['twin', 1]], mats: [['fang', .5], ['mossfur', .3]] },
  beetle: { name: '翡翠甲虫', size: 52, head: [38, 34], mouth: [43, 24], hp: 80, atk: 23, def: 15, mat: 5, mdf: 6, agi: 5, exp: 17, gold: 12, mod: { cut: .7, bash: 1.4, ice: 1.4 }, acts: [['horn', 3], ['harden', 1]], mats: [['shell', .55]] },
  mask: { name: '苔むした石面', size: 52, head: [29, 24], float: true, hp: 72, atk: 18, def: 15, mat: 21, mdf: 10, agi: 7, exp: 19, gold: 14, mod: { cut: .75, bash: 1.4, volt: 1.5 }, acts: [['pebble', 3], ['gaze', 1]], mats: [['shard', .55]] },
  moth: { name: '燐粉蝶', size: 60, head: [32, 27], float: true, hp: 50, atk: 19, def: 5, mat: 19, mdf: 10, agi: 16, exp: 15, gold: 10, mod: { fire: 1.5, volt: 1.2 }, acts: [['flap', 2], ['powder', 1]], mats: [['dust', .55]] },
  guardian: { name: '古の仮面', hold: true, size: 72, head: [40, 33], float: true, boss: true, hp: 1250, atk: 38, def: 19, mat: 35, mdf: 13, agi: 10, exp: 150, gold: 200, mod: { cut: .85, bash: 1.25, volt: 1.4 }, stun: .4, acts: [['pebble', 2], ['gaze', 1], ['ray', 2], ['crush', 2]], mats: [['shard', 1], ['relic', 1]], drop: { rarity: 2, unique: .3 } },
  stag: { name: '樹冠の大鹿', size: 112, head: [70, 49], boss: true, hp: 1900, atk: 56, def: 26, mat: 36, mdf: 16, agi: 14, exp: 340, gold: 350, mod: { fire: 1.4, ice: .8 }, stun: .3, acts: [['gore', 3], ['stomp', 2], ['bloom', 1]], mats: [['antler', 1]], drop: { rarity: 2, unique: .45 } },

  /* ---- 地下2階　霧雨の水郷 ---- */
  frog: { name: '水蛙', size: 58, head: [35, 32], mouth: [40, 34], hp: 195, atk: 34, def: 14, mat: 26, mdf: 14, agi: 13, exp: 34, gold: 18, mod: { volt: 1.5, ice: 1.2, fire: .8 }, acts: [['tongue', 3], ['mudspit', 2]], mats: [['frogskin', .55]] },
  jelly: { name: '浮き海月', size: 56, head: [32, 16], mouth: [31, 24], float: true, hp: 166, atk: 22, def: 10, mat: 34, mdf: 24, agi: 10, exp: 36, gold: 20, mod: { cut: 1.3, bash: .6, volt: 1.3 }, acts: [['tentacle', 3], ['foam', 1]], mats: [['jelly', .55]] },
  dragonfly: { name: '大蜻蛉', size: 62, head: [45, 32], float: true, hp: 150, atk: 37, def: 11, mat: 20, mdf: 13, agi: 24, exp: 34, gold: 18, mod: { ice: 1.5, bash: 1.2 }, acts: [['dive', 3], ['circle', 1]], mats: [['wing', .55]] },
  croc: { name: '霧纏いの大鰐', size: 108, head: [74, 77], mouth: [86, 80], boss: true, hp: 3300, atk: 72, def: 38, mat: 44, mdf: 24, agi: 13, exp: 760, gold: 620, mod: { volt: 1.4, bash: .75, fire: .9 }, stun: .3, acts: [['devour', 3], ['tailsweep', 2], ['submerge', 1]], phases: [{ at: .5, say: '大鰐が、霧の中で牙を剥きました。', acts: [['devour', 3], ['tailsweep', 2], ['submerge', 2]], mods: { haste: 1.25 } }], mats: [['mistscale', 1]], drop: { rarity: 2, unique: .45 } },

  /* ---- 地下3階　朽葉の根窟 ---- */
  pitcher: { name: '蜜壺草', size: 60, head: [36, 37], mouth: [33, 25], hp: 300, atk: 46, def: 20, mat: 44, mdf: 24, agi: 10, exp: 40, gold: 28, mod: { fire: 1.5, cut: 1.2, volt: .8 }, acts: [['dissolve', 2], ['vine', 3]], mats: [['nectar', .55]] },
  spider: { name: '琥珀蜘蛛', size: 64, head: [43, 41], mouth: [45, 45], hp: 265, atk: 50, def: 20, mat: 36, mdf: 18, agi: 22, exp: 39, gold: 26, mod: { fire: 1.4, bash: 1.3, ice: 1.1 }, acts: [['venomfang', 3], ['web', 2]], mats: [['silk', .55]] },
  treant: { name: '朽木の古株', size: 64, head: [33, 36], mouth: [34, 44], hp: 420, atk: 52, def: 32, mat: 30, mdf: 20, agi: 6, exp: 45, gold: 32, mod: { fire: 1.6, cut: 1.1, bash: .8, ice: .8 }, acts: [['mallet', 3], ['takeroot', 1]], mats: [['heartwood', .55]] },
  bear: { name: '紅葉熊', size: 104, head: [58, 35], mouth: [68, 41], boss: true, hp: 4900, atk: 94, def: 46, mat: 50, mdf: 32, agi: 17, exp: 900, gold: 950, mod: { fire: 1.4, ice: .9 }, stun: .3, acts: [['rend', 3], ['bearhug', 2], ['bellow', 1]], phases: [{ at: .4, say: '紅葉熊が、怒りに毛を逆立てています。', acts: [['rend', 4], ['bearhug', 2], ['leafstorm', 2]], mods: { might: 1.2, haste: 1.2 } }], mats: [['redclaw', 1]], drop: { rarity: 2, unique: .45 } },

  /* ---- 地下4階　月影の祭殿 ---- */
  wisp: { name: '幽灯', size: 60, head: [34, 32], float: true, hp: 335, atk: 30, def: 24, mat: 60, mdf: 38, agi: 19, exp: 50, gold: 38, mod: { ice: 1.5, fire: .3, cut: .8, bash: .8 }, acts: [['ghostfire', 3], ['lanterns', 1]], mats: [['soulember', .55]] },
  owl: { name: '月読みの夜梟', size: 64, head: [36, 22], float: true, hp: 375, atk: 62, def: 26, mat: 54, mdf: 34, agi: 26, exp: 52, gold: 38, mod: { volt: 1.4, fire: 1.2, ice: .7 }, acts: [['feathers', 2], ['frostwind', 2], ['talon', 2]], mats: [['plume', .55]] },
  sentinel: { name: '祭殿の石兵', size: 64, head: [33, 19], hp: 490, atk: 68, def: 48, mat: 34, mdf: 26, agi: 9, exp: 57, gold: 44, mod: { bash: 1.4, volt: 1.2, cut: .7, fire: .8 }, acts: [['spear', 3], ['shieldup', 1]], mats: [['rune', .55]] },
  golem: { name: '月影の巨像', size: 112, head: [64, 29], mouth: [70, 53], boss: true, hp: 5700, atk: 105, def: 66, mat: 86, mdf: 40, agi: 9, exp: 1250, gold: 1400, mod: { bash: 1.3, cut: .75, fire: .9 }, stun: .35, acts: [['fist', 3], ['tremor', 2], ['moongather', 2]], phases: [{ at: .5, say: '巨像の胸の月が、強く輝き始めました。', acts: [['fist', 3], ['tremor', 2], ['moongather', 3]], mods: { aegis: .85 } }], mats: [['moonheart', 1]], drop: { rarity: 3, unique: .45 } },

  /* ---- 地下5階　樹心の聖域 ---- */
  knight: { name: '白亜の守人', size: 66, head: [33, 22], hp: 640, atk: 80, def: 54, mat: 48, mdf: 38, agi: 15, exp: 58, gold: 54, mod: { volt: 1.3, bash: 1.2, cut: .85 }, acts: [['lance', 3], ['hymn', 1]], mats: [['whitebranch', .55]] },
  lizard: { name: '晶蜥蜴', size: 62, head: [44, 42], mouth: [51, 44], hp: 580, atk: 78, def: 46, mat: 64, mdf: 42, agi: 17, exp: 54, gold: 50, mod: { bash: 1.4, fire: 1.3, ice: .3 }, acts: [['crystalfang', 3], ['icebreath', 2]], mats: [['prism', .55]] },
  serpent: { name: '翼蛇', size: 76, head: [52, 30], mouth: [59, 32], float: true, hp: 510, atk: 76, def: 36, mat: 72, mdf: 40, agi: 30, exp: 56, gold: 52, mod: { ice: 1.4, cut: 1.2, volt: .3 }, acts: [['thunderbolt', 2], ['constrict', 3]], mats: [['skyfeather', .55]] },
  lion: { name: '翠角の獅子', size: 108, head: [71, 56], mouth: [81, 61], boss: true, hp: 8000, atk: 130, def: 62, mat: 108, mdf: 54, agi: 32, exp: 1500, gold: 1900, mod: { ice: 1.35, volt: .5 }, stun: .3, acts: [['pounce', 3], ['volley', 2], ['goldroar', 1]], phases: [{ at: .5, say: '獅子のたてがみに、雷光が走りました。', acts: [['pounce', 3], ['volley', 3], ['goldroar', 1]], mods: { haste: 1.2, might: 1.12 } }], mats: [['goldmane', 1]], drop: { rarity: 3, unique: .45 } },
  dragon: {
    name: '樹心の古竜', size: 162, head: [111, 64], mouth: [125, 73], boss: true, lord: true, hold: true, hp: 10800, atk: 117, def: 70, mat: 98, mdf: 58, agi: 20, exp: 4500, gold: 5000, mod: { fire: 1.35, ice: .8, volt: .9 }, stun: .2,
    acts: [['dragonclaw', 3], ['roots', 2], ['amberbreath', 2]],
    phases: [
      { at: .66, say: '古竜の体から、無数の根が伸び始めました。', acts: [['dragonclaw', 3], ['roots', 3], ['amberbreath', 2], ['rotmist', 2]], mods: { aegis: .9 } },
      { at: .33, say: '琥珀の心臓が、激しく脈打っています。', acts: [['dragonclaw', 3], ['roots', 2], ['amberbreath', 2], ['heartbeat', 1], ['gathering', 2]], mods: { might: 1.15, haste: 1.2 } },
    ],
    mats: [['amberheart', 1]], drop: { level: 15, rarity: 3, unique: .7 },
  },
};
for (const id in FOE_MOD) Object.assign(ENEMIES[id].mod, FOE_MOD[id]);

/**
 * 敵の行動。type:
 *   phys / magic  攻撃。power=威力, target=one / all, hits=段数, elem=属性, ail=[状態異常, 確率], pierce=防御を無視する割合, mods=能力の低下 {種類: 値}, turns=その期間
 *   buff          自分の強化。stat, value（def の倍率）または mods, turns
 *   rally / mend  敵全体の強化（mods, turns）と回復（value=最大HPに対する割合）
 *   selfheal      自分の回復。mods があれば、同時に強化する
 *   charge        力を溜め、次の自分の番に next の技を使用する。麻痺で動けなくなると、溜めた力は失われる
 * need を指定した行動は、対象の誰かのHPが、その割合を下回っている場合だけ使用する
 */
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

  tongue: { name: '舌打ち', type: 'phys', power: 1, target: 'one' },
  mudspit: { name: '泥吐き', type: 'magic', power: .7, target: 'one', elem: 'bash', mods: { haste: .75 }, turns: 3 },
  tentacle: { name: '痺れる触手', type: 'magic', power: .7, target: 'one', elem: 'volt', ail: ['stun', .3] },
  foam: { name: '癒やしの泡', type: 'mend', value: .18, need: .85 },
  dive: { name: '急降下', type: 'phys', power: 1.1, target: 'one' },
  circle: { name: '高速旋回', type: 'buff', mods: { evade: .45 }, turns: 2, text: '素早く旋回し、物理攻撃を避けています。' },
  devour: { name: '噛み砕き', type: 'phys', power: 1.25, target: 'one' },
  tailsweep: { name: '尾の薙ぎ払い', type: 'phys', power: .7, target: 'all' },
  submerge: { name: '霧に潜む', type: 'charge', next: 'ambush', mods: { evade: .5 }, text: '大鰐は霧の中に身を沈め、獲物を狙っています。' },
  ambush: { name: '霧中の強襲', type: 'phys', power: 1.9, target: 'one' },

  dissolve: { name: '溶解液', type: 'magic', power: .65, target: 'one', elem: 'bash', mods: { aegis: 1.25 }, turns: 3 },
  vine: { name: '蔓の鞭', type: 'phys', power: .58, target: 'one', hits: 2 },
  venomfang: { name: '毒牙', type: 'phys', power: .9, target: 'one', ail: ['poison', .4] },
  web: { name: '琥珀の糸', type: 'magic', power: .4, target: 'all', elem: 'bash', mods: { haste: .8 }, turns: 3 },
  mallet: { name: '倒木', type: 'phys', power: 1.2, target: 'one' },
  takeroot: { name: '根を張る', type: 'selfheal', value: .14, need: .75, mods: { aegis: .8 }, turns: 3 },
  rend: { name: '爪の連撃', type: 'phys', power: .5, target: 'one', hits: 3 },
  bearhug: { name: '組み伏せ', type: 'phys', power: 1.15, target: 'one', ail: ['stun', .4] },
  bellow: { name: '山を揺らす咆哮', type: 'rally', mods: { might: 1.3 }, turns: 3 },
  leafstorm: { name: '紅葉の嵐', type: 'phys', power: .72, target: 'all' },

  ghostfire: { name: '鬼火', type: 'magic', power: .9, target: 'one', elem: 'fire', ail: ['burn', .35] },
  lanterns: { name: '灯火の輪', type: 'magic', power: .5, target: 'all', elem: 'fire' },
  talon: { name: '夜襲の爪', type: 'phys', power: 1.05, target: 'one' },
  feathers: { name: '羽の刃', type: 'phys', power: .55, target: 'all' },
  frostwind: { name: '凍てつく羽風', type: 'magic', power: .5, target: 'all', elem: 'ice', ail: ['freeze', .2] },
  spear: { name: '石槍の突き', type: 'phys', power: 1.05, target: 'one', pierce: .35 },
  shieldup: { name: '盾を構える', type: 'buff', stat: 'def', value: 1.6, turns: 3 },
  fist: { name: '巨腕の一撃', type: 'phys', power: 1.25, target: 'one' },
  tremor: { name: '祭殿の鳴動', type: 'phys', power: .66, target: 'all' },
  moongather: { name: '月光の収束', type: 'charge', next: 'moonray', text: '巨像の胸に、月の光が集まっています。' },
  moonray: { name: '月光の奔流', type: 'magic', power: 1.35, target: 'all', elem: 'ice' },

  lance: { name: '白槍の刺突', type: 'phys', power: 1.1, target: 'one', pierce: .2 },
  hymn: { name: '守りの聖歌', type: 'rally', mods: { might: 1.2, aegis: .85 }, turns: 3 },
  crystalfang: { name: '晶の牙', type: 'phys', power: 1, target: 'one' },
  icebreath: { name: '氷の息', type: 'magic', power: .55, target: 'all', elem: 'ice', ail: ['freeze', .25] },
  thunderbolt: { name: '天雷', type: 'magic', power: .95, target: 'one', elem: 'volt', ail: ['stun', .2] },
  constrict: { name: '巻き付き', type: 'phys', power: .52, target: 'one', hits: 2 },
  pounce: { name: '迅雷の跳撃', type: 'phys', power: .66, target: 'one', hits: 2 },
  volley: { name: '翠角の雷条', type: 'magic', power: .72, target: 'all', elem: 'volt' },
  goldroar: { name: '王者の咆哮', type: 'magic', power: .35, target: 'all', elem: 'bash', mods: { might: .8 }, turns: 3 },

  dragonclaw: { name: '古竜の爪', type: 'phys', power: 1.2, target: 'one' },
  roots: { name: '押し寄せる根', type: 'phys', power: .66, target: 'all', mods: { haste: .85 }, turns: 2 },
  amberbreath: { name: '琥珀の息吹', type: 'magic', power: .78, target: 'all', elem: 'fire', ail: ['burn', .2] },
  rotmist: { name: '朽ちる瘴気', type: 'magic', power: .35, target: 'all', elem: 'bash', ail: ['poison', .45] },
  heartbeat: { name: '琥珀の鼓動', type: 'selfheal', value: .035, mods: { aegis: .75 }, turns: 2 },
  gathering: { name: '樹心の共鳴', type: 'charge', next: 'worldfall', text: '古竜の胸に、聖域の力が集まっています。守りを固めてください。' },
  worldfall: { name: '万樹崩落', type: 'magic', power: 1.5, target: 'all', elem: 'bash' },
};
