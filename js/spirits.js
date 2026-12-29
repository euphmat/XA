// 召喚獣の定義。性能はスキル（skills-more.js の type: 'summon'）、絵は assets/foes/、動きは spirit-moves.js が担当する

/** name: 表示名、move: とどまっている間に行う行動の名称、w と h: 体の幅と高さ（基準の画素）、float: 宙に浮いているか、tint: 顔の枠の色 */
export const SPIRITS = {
  salamander: { name: 'サラマンダー', move: '火炎の息', tint: '#e2602c' },
  undine: { name: 'ウンディーネ', move: '癒しの水弾', tint: '#3c84d8', float: true },
  sylph: { name: 'シルフ', move: '風の円舞', tint: '#5cb464', float: true },
  gnome: { name: 'ノーム', move: '岩石落とし', tint: '#a8743c' },
  carbuncle: { name: 'カーバンクル', move: '紅玉の輝き', tint: '#3fb08c' },
  fenrir: { name: 'フェンリル', move: '氷狼の牙', tint: '#5c9cd8' },
  griffon: { name: 'グリフォン', move: '雷鳴の翼', tint: '#c89c3c' },
  behemoth: { name: 'ベヒーモス', move: '暗黒の角', tint: '#7a4ca8' },
  bahamut: { name: 'バハムート', move: '竜王の業火', tint: '#4c58b8' },
  angel: { name: '天使', move: '聖なる祝福', tint: '#d8b84c', float: true },
  imp: { name: '冥魔', move: '魂喰らい', tint: '#8c3cb0', float: true },
};
/** 召喚獣を、戦闘の参加者として作成する。hp は、とどまる残りのターン数を表す */
export const makeSpirit = (a, id, skill, lv, turns, i) => ({ side: 's', i, id, skill, lv, owner: a, name: SPIRITS[id].name, e: { agi: a.d.agi }, hp: turns, max: turns, ail: {}, buff: {} });
