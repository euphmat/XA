// 酒場の依頼の定義。
import { FLOORS } from './floors.js';

/** 報酬の金額。階の到達レベルに応じて増える。k は依頼の難しさ */
const pay = (floor, k) => { const { level: v } = FLOORS[floor]; return Math.round((120 + 26 * v + 1.9 * v * v) * k / 50) * 50; };
/**
 * 種類ごとの作成の手順。floor は、依頼が掲示板に並ぶ階（その階に到達すると受注できる）と、報酬の装備の水準を表す。
 * reward: gold 金額（省略すると、階と種類から求める）、gear 装備のレア度の下限、items アイテム
 */
const kill = (floor, enemy, need, name, from, text, reward = {}) => ({ name, from, text, kind: 'kill', enemy, floor, need, gold: pay(floor, need > 1 ? 1 : 2.2), ...reward });
const mat = (floor, id, need, name, from, text, reward = {}) => ({ name, from, text: `${text}報告時に納品します。`, kind: 'mat', mat: id, floor, need, gold: pay(floor, 1), ...reward });
const map = (floor, reward = {}) => ({ name: `地下${floor}階の地図作成`, from: 'ギルド', text: `地下${floor}階を6割以上探索してください。`, kind: 'map', floor, need: 60, gold: pay(floor, .9), ...reward });
const lord = (floor, enemy, name, text) => ({ name, from: 'ギルド', text, kind: 'kill', enemy, floor, need: 1, gold: pay(floor, 4.5), gear: 4 });

/** 並び順は、掲示板の表示の順になる（階ごとにまとめる）。id は保存データに記録されるため、変更しない */
export const QUESTS = {
  /* ---- 地下1〜5階　翠の回廊 ---- */
  map: map(1, { gold: 300, items: { bell: 2 } }),
  wolves: kill(1, 'wolf', 6, 'フォレストウルフ退治', 'ハンター', 'フォレストウルフを6体倒してください。', { gold: 220, gear: 1 }),
  herbs: mat(1, 'herb', 3, 'ハーブ集め', '宿屋', 'ハーブを3個納品してください。', { gold: 180, items: { potion2: 3 } }),
  stairs: { name: '地下2階への道', from: 'ギルド', text: '地下2階へ続く階段を見つけてください。', kind: 'flag', flag: 'stairs', floor: 1, need: 1, gold: 450, items: { tonic: 2 } },
  guardian: kill(1, 'guardian', 1, 'エンシェントマスク討伐', '学者', '遺跡の小部屋を守る、エンシェントマスクを倒してください。', { gold: 600, gear: 3 }),
  stag: kill(1, 'stag', 1, 'キングディア討伐', 'ギルド', '森を歩き回る強敵、キングディアを倒してください。', { gold: 1200, gear: 4 }),
  snakes: kill(2, 'vinesnake', 5, 'グリーンスネーク退治', 'ハンター', 'ハーブの採取場所に、グリーンスネークが住みつきました。5体倒してください。', { gear: 1 }),
  dusts: mat(2, 'dust', 5, 'バタフライの粉の納品', '服屋', '布を染めるために使います。バタフライの粉を5個納品してください。', { items: { tonic: 2 } }),
  hornet: kill(2, 'hornet', 1, 'クイーンビー討伐', 'ギルド', '花畑を飛び回る強敵、クイーンビーを倒してください。', { gear: 3 }),
  map3f: map(3, { items: { bell: 2, potion2: 2 } }),
  boars: mat(3, 'tusk', 4, 'ボアの牙の納品', '職人', '工具の持ち手に使います。ボアの牙を4本納品してください。', { items: { salts: 2 } }),
  ape: kill(3, 'ape', 1, 'フォレストコング討伐', 'ハンター', '森の広場にいる強敵、フォレストコングを倒してください。', { gear: 3 }),
  mantises: kill(4, 'mantis', 6, 'キラーマンティス退治', 'ギルド', 'キラーマンティスを6体倒してください。', { gear: 2 }),
  amphis: kill(4, 'amphis', 1, 'ツインサーペント討伐', 'ギルド', '十字路で待ちかまえる強敵、ツインサーペントを倒してください。', { gear: 3 }),
  kodamas: mat(5, 'spiritnut', 4, 'コダマの実の納品', '宿屋', '食後のデザートに使います。コダマの実を4個納品してください。', { items: { tonic: 3 } }),
  tiger: kill(5, 'tiger', 1, 'サーベルタイガー討伐', 'ハンター', '広間のまわりを走り回る強敵、サーベルタイガーを倒してください。', { gear: 3 }),
  treelord: lord(5, 'treelord', 'キングトレント', 'エメラルドフォレストのボス、キングトレントを倒し、次のエリアへの道を開いてください。'),

  /* ---- 地下6〜10階　霧雨の水郷 ---- */
  map2: map(6, { items: { bell: 2, tonic: 2 } }),
  lotus: mat(6, 'lotus', 4, 'ロータスの実集め', '宿屋', 'ロータスの実を4個納品してください。', { items: { potion2: 4 } }),
  croc: kill(6, 'croc', 1, 'ミストクロコダイル討伐', '漁師', '湖を泳ぎ回る強敵、ミストクロコダイルを倒してください。', { gear: 3 }),
  crabs: kill(7, 'crab', 6, 'シザークラブ退治', '漁師', 'しかけた網を切られて困っています。シザークラブを6体倒してください。', { gear: 2 }),
  reeds: mat(7, 'reed', 6, 'ミストリーフ集め', '服屋', 'マットを編む材料です。ミストリーフを6束納品してください。', { items: { tonic: 3 } }),
  manta: kill(7, 'manta', 1, 'クラウドマンタ討伐', '漁師', '島の上を飛び回る強敵、クラウドマンタを倒してください。', { gear: 3 }),
  map8f: map(8, { items: { bell: 2, salts: 2 } }),
  hermit: kill(8, 'hermit', 1, 'タワーヤドカリ討伐', '学者', '水門の通路をふさぐ強敵、タワーヤドカリを倒してください。', { gear: 3 }),
  eels: mat(9, 'voltfin', 4, 'イールの電気ヒレの納品', '学者', '雷の研究に使います。イールの電気ヒレを4枚納品してください。', { items: { tonic: 4 } }),
  kelpie: kill(9, 'kelpie', 1, 'ケルピー討伐', 'ギルド', '湖の上を走って追ってくる強敵、ケルピーを倒してください。', { gear: 3 }),
  nixies: kill(10, 'nixie', 6, 'ミストフェアリー退治', '漁師', '霧が濃くなり、船を出せません。ミストフェアリーを6体倒してください。', { gear: 2 }),
  toad: kill(10, 'toad', 1, 'キングトード討伐', '宿屋', 'ミストパレスを跳び回る強敵、キングトードを倒してください。', { gear: 3 }),
  jellyqueen: lord(10, 'jellyqueen', 'クイーンジェリー', 'ミストレイクのボス、クイーンジェリーを倒し、次のエリアへの道を開いてください。'),

  /* ---- 地下11〜15階　朽葉の根窟 ---- */
  spiders: kill(11, 'spider', 8, 'アンバースパイダー退治', '服屋', 'アンバースパイダーを8体倒してください。', { gear: 2 }),
  map3: map(11, { items: { bell: 2, salts: 2 } }),
  bear: kill(11, 'bear', 1, 'レッドベア討伐', 'ハンター', '洞窟にいる強敵、レッドベアを倒してください。', { gear: 3 }),
  moles: kill(12, 'mole', 6, 'ドリルモール退治', '職人', 'トンネルの壁がくずされています。ドリルモールを6体倒してください。', { gear: 2 }),
  antlion: kill(12, 'antlion', 1, 'アントライオン討伐', 'ギルド', 'さけ目の底で待ちぶせる強敵、アントライオンを倒してください。', { gear: 3 }),
  ores: mat(13, 'ore', 4, 'アンバー鉱石集め', '職人', 'アンバー鉱石を4個納品してください。', { items: { tonic: 4 } }),
  map13f: map(13, { items: { bell: 2, salts: 3 } }),
  vampbat: kill(13, 'vampbat', 1, 'ヴァンパイアロード討伐', '学者', '広い洞窟を飛び回る強敵、ヴァンパイアロードを倒してください。', { gear: 3 }),
  embers: mat(14, 'emberskin', 4, 'リザードの皮の納品', '宿屋', '冬のふとんに使います。リザードの皮を4枚納品してください。', { items: { potion2: 6 } }),
  scorpking: kill(14, 'scorpking', 1, 'アンバースコーピオン討伐', 'ハンター', 'アンバーヒルで待ちかまえる強敵、アンバースコーピオンを倒してください。', { gear: 3 }),
  centipedes: kill(15, 'centipede', 6, 'センチピード退治', 'ギルド', 'センチピードを6体倒してください。', { gear: 2 }),
  rootworm: kill(15, 'rootworm', 1, 'ジャイアントワーム討伐', '学者', '世界樹の根を食べてしまう強敵、ジャイアントワームを倒してください。', { gear: 3 }),
  arachne: lord(15, 'arachne', 'アラクネ', 'アンバーケイブのボス、アラクネを倒し、次のエリアへの道を開いてください。'),

  /* ---- 地下16〜20階　月影の祭殿 ---- */
  moonstone: mat(16, 'moonstone', 4, 'ムーンストーン集め', '学者', 'ムーンストーンを4個納品してください。', { items: { tonic: 4 } }),
  map4: map(16, { items: { bell: 2, salts: 3 } }),
  golem: kill(16, 'golem', 1, 'ムーンゴーレム討伐', '学者', '神殿を見張る強敵、ムーンゴーレムを倒してください。', { gear: 4 }),
  mirrors: mat(17, 'moonglass', 5, 'ミラーのかけらの納品', '服屋', '大きな鏡の材料です。ミラーのかけらを5枚納品してください。', { items: { tonic: 4 } }),
  reaper: kill(17, 'reaper', 1, 'ダークリーパー討伐', 'ギルド', 'うしろからしのび寄る強敵、ダークリーパーを倒してください。', { gear: 4 }),
  map18f: map(18, { items: { bell: 2, salts: 4 } }),
  panthers: kill(18, 'panther', 6, 'シャドウパンサー退治', 'ハンター', 'シャドウパンサーを6体倒してください。', { gear: 2 }),
  twinhound: kill(18, 'twinhound', 1, 'オルトロス討伐', 'ハンター', '鏡の床の先を見張る強敵、オルトロスを倒してください。', { gear: 4 }),
  priests: mat(19, 'shadowcloth', 5, 'ダークプリーストの布の納品', '服屋', 'ダークプリーストの布を5枚納品してください。', { gear: 3 }),
  sphinx: kill(19, 'sphinx', 1, 'スフィンクス討伐', '学者', '図書館を見張る強敵、スフィンクスを倒してください。', { gear: 4 }),
  armors: kill(20, 'armor', 6, 'リビングアーマー退治', 'ギルド', 'リビングアーマーを6体倒してください。', { gear: 3 }),
  nightmare: kill(20, 'nightmare', 1, 'ナイトメア討伐', 'ハンター', '祭壇のまわりを走り回る強敵、ナイトメアを倒してください。', { gear: 4 }),
  moonpriest: lord(20, 'moonpriest', 'エクリプスキング', 'ムーンテンプルのボス、エクリプスキングを倒し、次のエリアへの道を開いてください。'),

  /* ---- 地下21〜25階　樹心の聖域 ---- */
  goldfruit: mat(21, 'goldfruit', 4, 'ゴールドフルーツ集め', '宿屋', '町のお祭りで配ります。ゴールドフルーツを4個納品してください。', { items: { tonic: 5 } }),
  map21f: map(21, { items: { bell: 2, salts: 4 } }),
  lion: kill(21, 'lion', 1, 'エメラルドライオン討伐', 'ギルド', 'ゴールドロードを走り回る強敵、エメラルドライオンを倒してください。', { gear: 4 }),
  griffins: kill(22, 'griffin', 6, 'サングリフォン退治', 'ハンター', 'サングリフォンを6体倒してください。', { gear: 3 }),
  phoenix: kill(22, 'phoenix', 1, 'フェニックス討伐', '学者', '庭の上を飛び回る強敵、フェニックスを倒してください。一度倒しても、復活すると言われています。', { gear: 4 }),
  unicorns: mat(23, 'whitehorn', 4, 'ユニコーンの角の納品', '職人', 'ユニコーンの角を4本納品してください。', { gear: 3 }),
  map23f: map(23, { items: { bell: 2, salts: 5 } }),
  colossus: kill(23, 'colossus', 1, 'コロッサス討伐', '学者', '大聖堂を見張る強敵、コロッサスを倒してください。', { gear: 4 }),
  divas: kill(24, 'diva', 6, 'セイレーン退治', 'ギルド', '歌声を聞いた冒険者が、力をうばわれています。セイレーンを6体倒してください。', { gear: 3 }),
  hydra: kill(24, 'hydra', 1, 'クリスタルヒドラ討伐', 'ギルド', '迷路にいる強敵、クリスタルヒドラを倒してください。', { gear: 4 }),
  halos: mat(25, 'goldhalo', 5, 'エンジェルリングの納品', '学者', 'エンジェルリングを5個納品してください。', { gear: 4 }),
  seraph: kill(25, 'seraph', 1, 'セラフィム討伐', 'ギルド', 'うしろからしのび寄る強敵、セラフィムを倒してください。', { gear: 4 }),
  dragon: lord(25, 'dragon', 'エンシェントドラゴン', 'サンクチュアリの一番奥で眠る、エンシェントドラゴンを倒してください。'),
};
