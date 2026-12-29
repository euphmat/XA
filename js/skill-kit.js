// スキルの定義に使用する部品。階級と、強化および弱体の一覧

/** 習得レベルに応じて、a から b ずつ変化する値 */
export const lv = (a, b) => (n) => +(a + b * (n - 1)).toFixed(3);
/** 階級。lv は、習得に必要な冒険者のレベル。階層の追加に合わせて調整する場合は、ここだけを変更する */
export const TIERS = { 1: { name: '初級', lv: 1 }, 2: { name: '中級', lv: 10 }, 3: { name: '上級', lv: 22 }, 4: { name: '奥義', lv: 36 }, 5: { name: '秘奥義', lv: 52 } };

/**
 * 強化と弱体。up は値が上がる変化、down は下がる変化の表示名。low は小さいほど有利な値、bad は常に不利な変化
 * might=与えるダメージの倍率, aegis=受けるダメージの倍率, haste=「速」の倍率, regen=ターンごとのHPの回復, evade=回避率,
 * charge=次の物理攻撃の倍率, surge=次の術の倍率, enchant=属性の追加ダメージ（属性は el）, counter=必ず反撃, thorn=受けた物理ダメージの反射, veil=攻撃を完全に防ぐ回数, crit=会心率の加算, deathless=HPが1より減少しない, mark=受ける攻撃の会心率の加算（標的）
 */
export const MODS = {
  might: { up: '攻撃上昇', down: '攻撃低下', label: '威力' }, aegis: { up: '防御上昇', down: '防御低下', label: '受けるダメージ', low: true }, haste: { up: '加速', down: '減速', label: '速' },
  regen: { up: '再生', label: 'HP回復' }, evade: { up: '回避上昇', label: '回避率' }, charge: { up: '集中', label: '次の威力' }, surge: { up: '魔力充填', label: '次の術の威力' }, enchant: { up: '属性付与', label: '属性の追加' },
  counter: { up: '反撃態勢' }, thorn: { up: '反射', label: 'ダメージの反射' }, veil: { up: '聖樹の盾' }, crit: { up: '会心上昇', label: '会心率' }, deathless: { up: '不死' }, mark: { up: '標的', down: '標的', label: '受ける攻撃の会心率', bad: true },
};
export const isGood = (k, v) => (MODS[k].bad ? false : MODS[k].low ? v < 1 : MODS[k].down ? v > 1 : true);
