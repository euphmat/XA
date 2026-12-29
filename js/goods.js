// アイテム（消耗品）の定義。装備と素材は含まない
//   group  分類（heal 回復, attack 攻撃, aid 補助, field 探索）
//   target 対象（ally 味方1人, allies 味方全員, dead 戦闘不能の味方, foe 敵1体, foes 敵全体, self 使用者）
//   heal / tp 回復量, cure 状態異常の治療, revive 復帰時のHPの割合, full HPとTPの全回復
//   elem, dmg [基本, 使用者のレベルごとの加算], ail 状態異常の確率, mods と turns 強化, escape 必ず逃走
//   field 探索中だけに使用する（return 帰還, scent 香）。scent: { steps 歩数, rate 敵との遭遇率の倍率, mf 発見率の加算 }
//   price のない品は、店に並ばない。find は宝箱と戦利品での [出現し始める階, 出現しなくなる階, 出やすさ]
export const GOODS = { heal: '回復', attack: '攻撃', aid: '補助', field: '探索' };
const flask = (elem, name, price, unlock, tint, ail, text, find) => ({ group: 'attack', target: 'foe', name, price, unlock, tint, elem, dmg: [45, 5], ail, find, desc: `敵1体に${text}` });
const jar = (elem, name, price, unlock, tint, ail, text, dmg, find) => ({ group: 'attack', target: 'foes', name, price, unlock, tint, elem, dmg, ail, find, desc: `敵全体に${text}` });

export const ITEMS = {
  potion: { group: 'heal', name: 'ポーション', price: 20, heal: 45, target: 'ally', tint: '#e06a5a', find: [1, 6, 5], desc: '味方1人のHPを45回復します。' },
  potion2: { group: 'heal', name: 'ハイポーション', price: 55, heal: 120, target: 'ally', tint: '#e87898', unlock: { herb: 4 }, find: [1, 14, 6], desc: '味方1人のHPを120回復します。' },
  potion3: { group: 'heal', name: 'メガポーション', price: 170, heal: 280, target: 'ally', tint: '#c86ad8', unlock: { lotus: 5 }, find: [8, 99, 6], desc: '味方1人のHPを280回復します。' },
  potion4: { group: 'heal', name: 'ギガポーション', price: 460, heal: 600, target: 'ally', tint: '#58c8e8', unlock: { moonstone: 5 }, find: [16, 99, 6], desc: '味方1人のHPを600回復します。' },
  balm: { group: 'heal', name: 'ヒールアロマ', price: 220, heal: 80, target: 'allies', tint: '#6fc88a', unlock: { herb: 12, dust: 4 }, find: [3, 14, 3], desc: '味方全員のHPを80回復します。' },
  balm2: { group: 'heal', name: 'ホーリーアロマ', price: 780, heal: 260, target: 'allies', tint: '#f0d890', unlock: { rune: 4 }, find: [14, 99, 3], desc: '味方全員のHPを260回復します。' },
  tonic: { group: 'heal', name: 'エーテル', price: 90, tp: 20, target: 'ally', tint: '#58a0d8', unlock: { resin: 2 }, find: [1, 12, 4], desc: '味方1人のTPを20回復します。' },
  tonic2: { group: 'heal', name: 'ハイエーテル', price: 320, tp: 60, target: 'ally', tint: '#4c78e0', unlock: { nectar: 5 }, find: [10, 99, 4], desc: '味方1人のTPを60回復します。' },
  dewtea: { group: 'heal', name: 'モーニングティー', price: 480, tp: 25, target: 'allies', tint: '#7cd8d0', unlock: { jelly: 6 }, find: [8, 99, 2], desc: '味方全員のTPを25回復します。' },
  antidote: { group: 'heal', name: 'キュアハーブ', price: 15, cure: true, target: 'ally', tint: '#5fb04c', find: [1, 8, 2], desc: '味方1人の状態異常を、すべて治します。' },
  purebell: { group: 'heal', name: 'オールキュア', price: 110, cure: true, target: 'allies', tint: '#d8f0e0', unlock: { mossfur: 6 }, find: [5, 99, 2], desc: '味方全員の状態異常を、すべて治します。' },
  salts: { group: 'heal', name: 'リバイブソルト', price: 120, revive: .3, target: 'dead', tint: '#9468c8', find: [1, 16, 3], desc: '戦闘不能の味方1人を、HP30%で復活させます。' },
  ashfeather: { group: 'heal', name: 'フェニックスフェザー', price: 650, revive: 1, target: 'dead', tint: '#ff9a4c', unlock: { plume: 5 }, find: [12, 99, 2], desc: '戦闘不能の味方1人を、HPを全回復して復活させます。' },
  worlddew: { group: 'heal', name: 'エリクサー', full: true, cure: true, target: 'ally', tint: '#a8f0b0', find: [1, 99, .5], desc: '味方1人のHPとTPを全回復し、状態異常をすべて治します。店では買えません。' },

  fireflask: flask('fire', 'ファイアボトル', 70, { resin: 3 }, '#f4742c', { burn: .5 }, '炎属性のダメージを与え、50%の確率でやけどにします。', [1, 12, 2]),
  iceflask: flask('ice', 'アイスボトル', 70, { shard: 4 }, '#7cc4ec', { freeze: .25 }, '氷属性のダメージを与え、25%の確率で凍結にします。', [1, 12, 2]),
  voltflask: flask('volt', 'サンダーボール', 70, { dust: 5 }, '#c49aff', { stun: .2 }, '雷属性のダメージを与え、20%の確率でマヒにします。', [1, 12, 2]),
  firejar: jar('fire', 'ファイアボム', 340, { redclaw: 1 }, '#e84c28', { burn: .4 }, '炎属性のダメージを与え、40%の確率でやけどにします。', [50, 7], [9, 99, 2]),
  icejar: jar('ice', 'アイスボム', 340, { mistscale: 1 }, '#4888c8', { freeze: .2 }, '氷属性のダメージを与え、20%の確率で凍結にします。', [50, 7], [9, 99, 2]),
  voltjar: jar('volt', 'サンダーボム', 340, { wing: 6 }, '#8050d0', { stun: .15 }, '雷属性のダメージを与え、15%の確率でマヒにします。', [50, 7], [9, 99, 2]),
  lightjar: jar('light', 'ホーリーボム', 580, { whitebranch: 3 }, '#ffe08a', { blind: .3 }, '光属性のダメージを与え、30%の確率で暗闇にします。', [60, 9], [16, 99, 2]),
  darkjar: jar('dark', 'ダークボム', 580, { soulember: 5 }, '#6a4a98', { curse: .35 }, '闇属性のダメージを与え、35%の確率で呪いにします。', [60, 9], [16, 99, 2]),

  mightpill: { group: 'aid', name: 'パワーカプセル', price: 150, target: 'ally', tint: '#e0503c', mods: { might: 1.25 }, turns: 4, unlock: { fang: 8 }, find: [2, 99, 2], desc: '4ターンの間、味方1人の攻撃の威力を25%上げます。' },
  wardpill: { group: 'aid', name: 'ガードカプセル', price: 150, target: 'ally', tint: '#4c78d0', mods: { aegis: .75 }, turns: 4, unlock: { shell: 8 }, find: [2, 99, 2], desc: '4ターンの間、味方1人が受けるダメージを25%減らします。' },
  hastepill: { group: 'aid', name: 'スピードカプセル', price: 130, target: 'ally', tint: '#38a878', mods: { haste: 1.3 }, turns: 4, unlock: { frogskin: 5 }, find: [4, 99, 2], desc: '4ターンの間、味方1人のスピードを30%上げます。' },
  smoke: { group: 'aid', name: 'スモークボム', price: 80, target: 'self', tint: '#8a94a0', escape: true, unlock: { shard: 2 }, find: [1, 99, 2], desc: '戦闘から必ず逃げられます。逃げられない戦闘では使えません。' },

  bell: { group: 'field', name: 'リターンベル', price: 60, field: 'return', tint: '#e0a83c', find: [1, 99, 1], desc: '探索中に使うと、手に入れたものを持ったまま町へ戻ります。' },
  calmscent: { group: 'field', name: 'サイレントアロマ', price: 140, field: 'scent', tint: '#88b8d8', scent: { steps: 120, rate: .35 }, unlock: { herb: 8 }, find: [2, 99, 1.5], desc: '120歩の間、敵との遭遇率を65%下げます。' },
  lurescent: { group: 'field', name: 'モンスターアロマ', price: 200, field: 'scent', tint: '#c04c70', scent: { steps: 120, rate: 2.2, mf: 40 }, unlock: { mossfur: 8 }, find: [3, 99, 1.5], desc: '120歩の間、敵との遭遇率が2.2倍になり、良い装備の発見率が40%アップします。' },
  goldscent: { group: 'field', name: 'ラッキーアロマ', field: 'scent', tint: '#f0c040', scent: { steps: 150, rate: 1, mf: 100 }, find: [5, 99, .7], desc: '150歩の間、良い装備の発見率が100%アップします。店では買えません。' },
};

/** 宝箱と戦利品から出るアイテムを選ぶ。level は階（1〜25） */
export const findItem = (rng, level) => rng.weighted(Object.entries(ITEMS).filter(([, { find }]) => find && level >= find[0] && level <= find[1]).map(([k, { find }]) => [k, find[2]]));
/** 使用中の香の効果。使用していない場合は null */
export const scentOf = (run) => (run?.scent ? ITEMS[run.scent.id].scent : null);
