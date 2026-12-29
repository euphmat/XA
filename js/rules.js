// 隊列、ブレイク、ブーストの基本の数値。戦闘の計算（battle.js）と、画面の説明の両方で参照する

/** 前衛の人数。編成の枠は、0〜3が前衛、4〜7が後衛。同じ列（枠の番号の差が4）の2人が、交代の組になる */
export const FRONT = 4;
export const PARTY_MAX = FRONT * 2;
/** BP。start は戦闘開始時、gain は毎ターンの増加、most は1度に消費できる上限。ブーストを使用した次のターンは、gain による増加がない（スキルや装備による獲得は有効） */
export const BP = { start: 1, gain: 1, max: 5, most: 3 };
/** 弱点を突いた際の、ダメージの倍率 */
export const WEAK = 1.3;
/** ブレイク。mul は受けるダメージの倍率、turns は行動できない期間（ブレイクしたターンを含む） */
export const BREAK = { mul: 1.5, turns: 2 };
/** 後衛の、毎ターンの回復（最大値に対する割合） */
export const REST = { hp: .06, tp: .04 };
/** ブースト1段階ごとの強化。power=攻撃の威力, heal=回復とTPの回復, ail=状態異常の発生率, hold=次の威力（集中と魔力充填）, guard=軽減, spirit=召喚獣の効果 */
export const BOOST = { power: .8, heal: .5, ail: .25, hold: .15, guard: .06, spirit: .3 };
/** 強化と弱体を重ねられる段階 */
export const STAGES = 2;

/** 属性の倍率。弱点は一律、耐性は敵ごとの値を使用する */
export const matchup = (mod, el) => { const m = mod?.[el] ?? 1; return m > 1 ? WEAK : m; };
export const isFront = (slot) => slot < FRONT;
/** 同じ列の、もう一方の枠 */
export const across = (slot) => (slot + FRONT) % PARTY_MAX;
