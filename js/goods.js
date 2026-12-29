// アイテム（消耗品）の定義。装備と素材は含まない
//   group  分類（heal 回復, attack 攻撃, aid 補助, field 探索）
//   target 対象（ally 味方1人, allies 味方全員, dead 戦闘不能の味方, foe 敵1体, foes 敵全体, self 使用者）
//   heal / tp 回復量, cure 状態異常の治療, revive 復帰時のHPの割合, full HPとTPの全回復
//   elem, dmg [基本, 使用者のレベルごとの加算], ail 状態異常の確率, mods と turns 強化, escape 必ず逃走
//   field 探索中だけに使用する（return 帰還, scent 香）。scent: { steps 歩数, rate 敵との遭遇率の倍率, mf 発見率の加算 }
//   price のない品は、店に並ばない。find は宝箱と戦利品での [出現し始める階, 出現しなくなる階, 出やすさ]
export const GOODS = { heal: '回復', attack: '攻撃', aid: '補助', field: '探索' };
/** 1種類あたりの所持数の上限 */
export const BAG_MAX = 20;
const flask = (elem, name, price, unlock, tint, ail, text, find) => ({ group: 'attack', target: 'foe', name, price, unlock, tint, elem, dmg: [45, 5], ail, find, desc: `敵1体に${text}` });
const jar = (elem, name, price, unlock, tint, ail, text, dmg, find) => ({ group: 'attack', target: 'foes', name, price, unlock, tint, elem, dmg, ail, find, desc: `敵全体に${text}` });
const GROW = '与えます。ダメージは、使用者のレベルに応じて増加します。';

export const ITEMS = {
  potion: { group: 'heal', name: '傷薬', price: 20, heal: 45, target: 'ally', tint: '#e06a5a', find: [1, 6, 5], desc: '味方1人のHPを45回復します。' },
  potion2: { group: 'heal', name: '良傷薬', price: 55, heal: 120, target: 'ally', tint: '#e87898', unlock: { herb: 4 }, find: [1, 14, 6], desc: '味方1人のHPを120回復します。' },
  potion3: { group: 'heal', name: '秘傷薬', price: 170, heal: 280, target: 'ally', tint: '#c86ad8', unlock: { lotus: 5 }, find: [8, 99, 6], desc: '味方1人のHPを280回復します。' },
  potion4: { group: 'heal', name: '霊傷薬', price: 460, heal: 600, target: 'ally', tint: '#58c8e8', unlock: { moonstone: 5 }, find: [16, 99, 6], desc: '味方1人のHPを600回復します。' },
  balm: { group: 'heal', name: '癒やしの香', price: 220, heal: 80, target: 'allies', tint: '#6fc88a', unlock: { herb: 12, dust: 4 }, find: [3, 14, 3], desc: '味方全員のHPを80回復します。' },
  balm2: { group: 'heal', name: '聖樹の香', price: 780, heal: 260, target: 'allies', tint: '#f0d890', unlock: { rune: 4 }, find: [14, 99, 3], desc: '味方全員のHPを260回復します。' },
  tonic: { group: 'heal', name: '気力の雫', price: 90, tp: 20, target: 'ally', tint: '#58a0d8', unlock: { resin: 2 }, find: [1, 12, 4], desc: '味方1人のTPを20回復します。' },
  tonic2: { group: 'heal', name: '気力の甘露', price: 320, tp: 60, target: 'ally', tint: '#4c78e0', unlock: { nectar: 5 }, find: [10, 99, 4], desc: '味方1人のTPを60回復します。' },
  dewtea: { group: 'heal', name: '朝露の茶', price: 480, tp: 25, target: 'allies', tint: '#7cd8d0', unlock: { jelly: 6 }, find: [8, 99, 2], desc: '味方全員のTPを25回復します。' },
  antidote: { group: 'heal', name: '解毒草', price: 15, cure: true, target: 'ally', tint: '#5fb04c', find: [1, 8, 2], desc: '味方1人の状態異常を、すべて治療します。' },
  purebell: { group: 'heal', name: '清めの鈴蘭', price: 110, cure: true, target: 'allies', tint: '#d8f0e0', unlock: { mossfur: 6 }, find: [5, 99, 2], desc: '味方全員の状態異常を、すべて治療します。' },
  salts: { group: 'heal', name: '気付け薬', price: 120, revive: .3, target: 'dead', tint: '#9468c8', find: [1, 16, 3], desc: '戦闘不能の味方1人を、HP30%で復帰させます。' },
  ashfeather: { group: 'heal', name: '霊鳥の羽根', price: 650, revive: 1, target: 'dead', tint: '#ff9a4c', unlock: { plume: 5 }, find: [12, 99, 2], desc: '戦闘不能の味方1人を、HPが全回復した状態で復帰させます。' },
  worlddew: { group: 'heal', name: '世界樹の雫', full: true, cure: true, target: 'ally', tint: '#a8f0b0', find: [1, 99, .5], desc: '味方1人のHPとTPを全回復し、状態異常をすべて治療します。店では購入できません。' },

  fireflask: flask('fire', '火炎瓶', 70, { resin: 3 }, '#f4742c', { burn: .5 }, `炎属性のダメージと、50%の確率で火傷を${GROW}`, [1, 12, 2]),
  iceflask: flask('ice', '氷結瓶', 70, { shard: 4 }, '#7cc4ec', { freeze: .25 }, `氷属性のダメージと、25%の確率で凍結を${GROW}`, [1, 12, 2]),
  voltflask: flask('volt', '雷光の玉', 70, { dust: 5 }, '#c49aff', { stun: .2 }, `雷属性のダメージと、20%の確率で麻痺を${GROW}`, [1, 12, 2]),
  firejar: jar('fire', '爆炎の壺', 340, { redclaw: 1 }, '#e84c28', { burn: .4 }, `炎属性のダメージと、40%の確率で火傷を${GROW}`, [50, 7], [9, 99, 2]),
  icejar: jar('ice', '氷嵐の壺', 340, { mistscale: 1 }, '#4888c8', { freeze: .2 }, `氷属性のダメージと、20%の確率で凍結を${GROW}`, [50, 7], [9, 99, 2]),
  voltjar: jar('volt', '雷雲の壺', 340, { wing: 6 }, '#8050d0', { stun: .15 }, `雷属性のダメージと、15%の確率で麻痺を${GROW}`, [50, 7], [9, 99, 2]),
  lightjar: jar('light', '聖光の灯', 580, { whitebranch: 3 }, '#ffe08a', { blind: .3 }, `光属性のダメージと、30%の確率で暗闇を${GROW}`, [60, 9], [16, 99, 2]),
  darkjar: jar('dark', '宵闇の壺', 580, { soulember: 5 }, '#6a4a98', { curse: .35 }, `闇属性のダメージと、35%の確率で呪いを${GROW}`, [60, 9], [16, 99, 2]),

  mightpill: { group: 'aid', name: '剛力の丸薬', price: 150, target: 'ally', tint: '#e0503c', mods: { might: 1.25 }, turns: 4, unlock: { fang: 8 }, find: [2, 99, 2], desc: '4ターンの間、味方1人の攻撃の威力を25%上昇させます。' },
  wardpill: { group: 'aid', name: '守護の丸薬', price: 150, target: 'ally', tint: '#4c78d0', mods: { aegis: .75 }, turns: 4, unlock: { shell: 8 }, find: [2, 99, 2], desc: '4ターンの間、味方1人が受けるダメージを25%減少させます。' },
  hastepill: { group: 'aid', name: '俊足の丸薬', price: 130, target: 'ally', tint: '#38a878', mods: { haste: 1.3 }, turns: 4, unlock: { frogskin: 5 }, find: [4, 99, 2], desc: '4ターンの間、味方1人の「速」を30%上昇させます。' },
  smoke: { group: 'aid', name: '煙玉', price: 80, target: 'self', tint: '#8a94a0', escape: true, unlock: { shard: 2 }, find: [1, 99, 2], desc: '戦闘から必ず逃走します。逃走できない戦闘では使用できません。' },

  bell: { group: 'field', name: '帰路の鈴', price: 60, field: 'return', tint: '#e0a83c', find: [1, 99, 1], desc: '探索中に使用すると、獲得品を保持したまま町へ戻ります。' },
  calmscent: { group: 'field', name: '静寂の香', price: 140, field: 'scent', tint: '#88b8d8', scent: { steps: 120, rate: .35 }, unlock: { herb: 8 }, find: [2, 99, 1.5], desc: '120歩の間、敵との遭遇率を65%減少させます。' },
  lurescent: { group: 'field', name: '魔寄せの香', price: 200, field: 'scent', tint: '#c04c70', scent: { steps: 120, rate: 2.2, mf: 40 }, unlock: { mossfur: 8 }, find: [3, 99, 1.5], desc: '120歩の間、敵との遭遇率が2.2倍になり、良い装備の発見率が40%上昇します。' },
  goldscent: { group: 'field', name: '福寄せの香', field: 'scent', tint: '#f0c040', scent: { steps: 150, rate: 1, mf: 100 }, find: [5, 99, .7], desc: '150歩の間、良い装備の発見率が100%上昇します。店では購入できません。' },
};

/** 宝箱と戦利品から出るアイテムを選ぶ。level は階（1〜25） */
export const findItem = (rng, level) => rng.weighted(Object.entries(ITEMS).filter(([, { find }]) => find && level >= find[0] && level <= find[1]).map(([k, { find }]) => [k, find[2]]));
/** 使用中の香の効果。使用していない場合は null */
export const scentOf = (run) => (run?.scent ? ITEMS[run.scent.id].scent : null);
