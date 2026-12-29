// 召喚獣の定義。性能はスキル（skills-more.js の type: 'summon'）、絵は assets/spirits/、動きは spirit-moves.js が担当する。敵と名前が重ならないよう、id の先頭に spirit. を付ける

/** name: 表示名、move: とどまっている間に行う行動の名称、float: 宙に浮いているか、tint: 顔の枠と残像の色、size: 絵の枠の一辺、head と mouth: 頭と技の起点（枠の左上が原点） */
export const SPIRITS = {
  'spirit.salamander': { name: 'サラマンダー', move: 'フレイムブレス', tint: '#e2602c', size: 64, head: [46, 44], mouth: [52, 46] },
  'spirit.undine': { name: 'ウンディーネ', move: 'ヒールウォーター', tint: '#3c84d8', float: true, size: 60, head: [31, 15], mouth: [36, 25] },
  'spirit.sylph': { name: 'シルフ', move: 'ウィンドダンス', tint: '#5cb464', float: true, size: 56, head: [29, 15], mouth: [34, 24] },
  'spirit.gnome': { name: 'ノーム', move: 'ロックフォール', tint: '#a8743c', size: 56, head: [30, 27], mouth: [38, 38] },
  'spirit.carbuncle': { name: 'カーバンクル', move: 'ルビーライト', tint: '#3fb08c', size: 52, head: [36, 28], mouth: [39, 25] },
  'spirit.fenrir': { name: 'フェンリル', move: 'アイスファング', tint: '#5c9cd8', size: 74, head: [55, 36], mouth: [63, 38] },
  'spirit.griffon': { name: 'グリフォン', move: 'サンダーウィング', tint: '#c89c3c', size: 80, head: [58, 37], mouth: [65, 40] },
  'spirit.behemoth': { name: 'ベヒーモス', move: 'ダークホーン', tint: '#7a4ca8', size: 126, head: [87, 76], mouth: [96, 80] },
  'spirit.bahamut': { name: 'バハムート', move: 'メガフレイム', tint: '#4c58b8', size: 140, head: [97, 51], mouth: [109, 57] },
  'spirit.angel': { name: 'エンジェル', move: 'ホーリーブレス', tint: '#d8b84c', float: true, size: 76, head: [41, 28], mouth: [50, 15] },
  'spirit.imp': { name: 'デビル', move: 'ソウルバイト', tint: '#8c3cb0', float: true, size: 56, head: [30, 22], mouth: [37, 30] },
};
/** とどまっている間の攻撃と回復の効果（召喚した時点に対する割合）。スキルの linger で個別に指定できる */
export const LINGER = .6;
/** 召喚獣を、戦闘の参加者として作成する。hp は、とどまる残りのターン数を表す */
export const makeSpirit = (a, id, skill, lv, turns, i) => ({ side: 's', i, id, skill, lv, owner: a, name: SPIRITS[id].name, e: { agi: a.d.agi }, hp: turns, max: turns, ail: {}, buff: {} });
