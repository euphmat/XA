// 属性の定義。属性を追加する場合は、ここに1行を加える。色、名札、装備の接頭辞、通常攻撃への追加ダメージ、状態異常の発生は、すべてこの表を参照する。
// 併せて必要なもの: アイコン（tools/art/icons.py の s_ + id）、命中時の効果（elem-fx.js の HIT_FX。省略時は、色だけを変えた汎用の効果）

/**
 * name: 表示名、kind: 区分（arms=武器, nature=自然, aether=天冥）、tint: 札と枠の色、ramp: 効果の色（明るい順）、prefix: 装備の接頭辞
 * ail: 属性のスキルが与える状態異常と、その発生率となる付加性能の id。sound: 追加ダメージの命中音、tone: 詠唱の音の高さ
 * 装備の付加性能は、p + id（ダメージの増加 %）と、e + id（通常攻撃への追加ダメージ。武器の属性を除く）を、自動で計算に反映する。
 */
export const ELEMENT = {
  cut: { name: '斬', kind: 'arms', tint: '#7fd8c4', ramp: ['#ffffff', '#d9fff0', '#7fe0c4', '#2f8f82'], prefix: '斬鉄の', sound: 'cut' },
  stab: { name: '突', kind: 'arms', tint: '#a8b8dc', ramp: ['#ffffff', '#eef4ff', '#a9bfe8', '#5468a0'], prefix: '穿孔の', sound: 'pierce' },
  bash: { name: '打', kind: 'arms', tint: '#e8b45c', ramp: ['#ffffff', '#fff6c8', '#ffb648', '#a8581f'], prefix: '破岩の', sound: 'bash' },
  fire: { name: '炎', kind: 'nature', tint: '#f0703c', ramp: ['#fffbe0', '#ffe07a', '#ff9a3c', '#e2502c', '#7a2030'], prefix: '焔の', ail: ['burn', 'burn'], sound: 'flare', tone: .8 },
  ice: { name: '氷', kind: 'nature', tint: '#6cc0ec', ramp: ['#ffffff', '#d4f4ff', '#7cc4e8', '#3f78c0'], prefix: '氷雪の', ail: ['freeze', 'freeze'], sound: 'freeze', tone: 1.26 },
  volt: { name: '雷', kind: 'nature', tint: '#b88cf4', ramp: ['#ffffff', '#fff7a8', '#ffd84a', '#a884e8'], prefix: '雷光の', ail: ['stun', 'shock'], sound: 'spark', tone: 1.12 },
  water: { name: '水', kind: 'nature', tint: '#4c94e8', ramp: ['#ffffff', '#c8f0ff', '#58b0f0', '#2458b0'], prefix: '流水の', ail: ['wet', 'soak'], sound: 'splash', tone: 1.05 },
  wind: { name: '風', kind: 'nature', tint: '#8cdc74', ramp: ['#ffffff', '#e4ffd0', '#94e884', '#2f9468'], prefix: '旋風の', ail: ['bleed', 'gash'], sound: 'slice', tone: 1.2 },
  earth: { name: '地', kind: 'nature', tint: '#c49058', ramp: ['#fff4d8', '#ecc88c', '#b8824c', '#6c4428', '#38241c'], prefix: '大地の', sound: 'rock', tone: .7 },
  light: { name: '光', kind: 'aether', tint: '#f8e48c', ramp: ['#ffffff', '#fffbdc', '#ffe88c', '#e0a83c'], prefix: '聖光の', ail: ['blind', 'dazzle'], sound: 'gleam', tone: 1.34 },
  dark: { name: '闇', kind: 'aether', tint: '#a05cc8', ramp: ['#f4d8ff', '#c870f0', '#7a34b8', '#381464', '#12061f'], prefix: '宵闇の', ail: ['curse', 'hex'], sound: 'gloom', tone: .6 },
};
/** 属性の id と表示名 */
export const ELEMENTS = Object.fromEntries(Object.entries(ELEMENT).map(([k, e]) => [k, e.name]));
/** 装備の付加性能として、通常攻撃に追加できる属性（武器の属性を除く） */
export const INFUSE = Object.keys(ELEMENT).filter((k) => ELEMENT[k].kind !== 'arms');
/** 属性のスキルによる、状態異常の発生率の付加性能。{ 付加性能の id: 状態異常 } */
export const AIL_FX = Object.fromEntries(Object.values(ELEMENT).filter((e) => e.ail).map(({ ail: [kind, fx] }) => [fx, kind]));

/** 敵ごとの、属性の倍率（1 より大きい=弱点、小さい=耐性）。enemies.js の mod に加える */
export const FOE_MOD = {
  wolf: { stab: 1.2 }, beetle: { stab: .8 }, mask: { stab: .75, earth: .7 }, moth: { wind: 1.3, earth: .5 }, guardian: { light: 1.25, earth: .7 }, stag: { dark: 1.25, water: .7 },
  frog: { water: .4 }, jelly: { stab: 1.3, water: .4 }, dragonfly: { stab: 1.3, wind: .6, earth: .5 }, croc: { stab: 1.2, water: .4 },
  pitcher: { wind: 1.2, water: .5 }, spider: { wind: .8 }, treant: { water: .5, earth: .6 }, bear: { stab: 1.25, earth: .75 },
  wisp: { water: 1.5, light: 1.3, stab: .7, dark: .4 }, owl: { light: 1.3, wind: .6, dark: .5 }, sentinel: { water: 1.2, stab: .6, earth: .6 }, golem: { light: 1.3, water: 1.2, stab: .7, dark: .6 },
  knight: { dark: 1.4, light: .4 }, lizard: { earth: 1.2, light: .6 }, serpent: { stab: 1.3, wind: .5 }, lion: { dark: 1.3, wind: .7 }, dragon: { dark: 1.3, light: .7, earth: .7, water: .8 },
};
