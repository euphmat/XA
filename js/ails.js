// 状態異常の定義。効果の計算は battle.js、発生した瞬間の演出は moves.js の onset、継続中の表示は arena.js が、この表を参照する。

/**
 * name: 表示名、text: 効果の説明、turns: 継続するターン数、boss: 強敵とボスに対する発生率の倍率（stun は、敵ごとの値を使用する）
 * fate: 効果が終わる際に命を奪う（装備の付加性能には使用しない）、sound: 発生時の音、tone: 数字と文字の色（numbers.js の INK）、ramp: 粒の色（effects.js の RAMP）
 * tick: 継続するダメージの音、takes: 受けるダメージの倍率（属性ごと）、aids: ほかの状態異常の発生率の倍率（0 は発生しない）、clears: 発生時に消える状態異常
 * tint: 体の色付け [色, 基準の濃さ, 揺らぎの幅, 揺らぎの速さ]
 */
export const AILS = {
  poison: { name: '毒', text: 'ターンの終了時に、ダメージを受けます。', turns: 4, boss: .7, sound: 'poison', tick: 'seep', tone: 'poison', ramp: 'poison', tint: ['#8a2fc0', .2, .16, 4] },
  burn: { name: 'やけど', text: 'ターンの終了時に、炎のダメージを受けます。', turns: 3, boss: .7, sound: 'flare', tick: 'sear', tone: 'burn', ramp: 'fire', tint: ['#ff6a28', .16, .14, 11] },
  bleed: { name: '出血', text: '行動するたびに、ダメージを受けます。', turns: 4, boss: .7, sound: 'gash', tick: 'gash', tone: 'bleed', ramp: 'blood', tint: ['#c81e30', .12, .1, 5] },
  freeze: { name: '凍結', text: 'スピードが40%、与えるダメージが25%下がります。', turns: 3, boss: .7, sound: 'freeze', tone: 'freeze', ramp: 'ice', tint: ['#7cc4ff', .42, .06, 3] },
  wet: { name: 'ずぶ濡れ', text: '雷と氷のダメージが30%増え、凍結しやすくなります。やけどは消えます。', turns: 4, boss: 1, takes: { volt: 1.3, ice: 1.3 }, aids: { freeze: 1.5, burn: 0 }, clears: ['burn'], sound: 'splash', tone: 'wet', ramp: 'water', tint: ['#3c84e8', .16, .08, 2.4] },
  stun: { name: 'マヒ', text: '一定確率で、行動できません。', turns: 2, boss: 1, sound: 'shock', tone: 'volt', ramp: 'volt', tint: ['#ffe04a', .08, 0, 1] },
  blind: { name: '暗闇', text: '物理攻撃が、45%の確率で外れます。', turns: 3, boss: .7, miss: .45, sound: 'gloom', tone: 'blind', ramp: 'dark', tint: ['#1c1030', .3, .08, 2] },
  curse: { name: '呪い', text: 'ダメージを与えるたびに、その一部を自分も受けます。', turns: 4, boss: .7, sound: 'gloom', tick: 'gloom', tone: 'curse', ramp: 'nether', tint: ['#7a1c9c', .2, .14, 2.8] },
  doom: { name: '死の宣告', text: '3ターン後に倒れます。強敵とボスは、代わりに特大の闇ダメージを受けます。', turns: 3, boss: 1, fate: true, sound: 'toll', tick: 'toll', tone: 'curse', ramp: 'nether', tint: ['#1c0c2c', .24, .12, 1.6] },
};
/** 状態異常の id と表示名 */
export const AIL = Object.fromEntries(Object.entries(AILS).map(([k, a]) => [k, a.name]));
