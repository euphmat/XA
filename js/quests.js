// 酒場の依頼の定義。
import { FLOORS } from './floors.js';

/** 報酬の金額。階の到達レベルに応じて増える。k は依頼の難しさ */
const pay = (floor, k) => { const { level: v } = FLOORS[floor]; return Math.round((120 + 26 * v + 1.9 * v * v) * k / 50) * 50; };
/**
 * 種類ごとの作成の手順。floor は、依頼が掲示板に並ぶ階（その階に到達すると受注できる）と、報酬の装備の水準を表す。
 * reward: gold 金額（省略すると、階と種類から求める）、gear 装備のレア度の下限、items アイテム
 */
const kill = (floor, enemy, need, name, from, text, reward = {}) => ({ name, from, text, kind: 'kill', enemy, floor, need, gold: pay(floor, need > 1 ? 1 : 2.2), ...reward });
const mat = (floor, id, need, name, from, text, reward = {}) => ({ name, from, text: `${text}報告時に引き取ります。`, kind: 'mat', mat: id, floor, need, gold: pay(floor, 1), ...reward });
const map = (floor, reward = {}) => ({ name: `地下${floor}階の地図作成`, from: 'ギルド', text: `地下${floor}階の6割以上を踏破してください。`, kind: 'map', floor, need: 60, gold: pay(floor, .9), ...reward });
const lord = (floor, enemy, name, text) => ({ name, from: 'ギルド', text, kind: 'kill', enemy, floor, need: 1, gold: pay(floor, 4.5), gear: 4 });

/** 並び順は、掲示板の表示の順になる（階ごとにまとめる）。id は保存データに記録されるため、変更しない */
export const QUESTS = {
  /* ---- 地下1〜5階　翠の回廊 ---- */
  map: map(1, { gold: 300, items: { bell: 2 } }),
  wolves: kill(1, 'wolf', 6, '苔狼の間引き', '猟師', '苔狼を6体討伐してください。', { gold: 220, gear: 1 }),
  herbs: mat(1, 'herb', 3, '薬草の調達', '宿屋', '薬草を3個納めてください。', { gold: 180, items: { potion2: 3 } }),
  stairs: { name: '下層への道', from: 'ギルド', text: '地下2階へ続く階段を発見してください。', kind: 'flag', flag: 'stairs', floor: 1, need: 1, gold: 450, items: { tonic: 2 } },
  guardian: kill(1, 'guardian', 1, '古の仮面の討伐', '学者', '遺跡の小部屋を守る、古の仮面を討伐してください。', { gold: 600, gear: 3 }),
  stag: kill(1, 'stag', 1, '樹冠の大鹿の討伐', 'ギルド', '回廊を巡回する強敵、樹冠の大鹿を討伐してください。', { gold: 1200, gear: 4 }),
  snakes: kill(2, 'vinesnake', 5, '蔦蛇の駆除', '猟師', '薬草の採取場所に、蔦蛇が住み着きました。5体討伐してください。', { gear: 1 }),
  dusts: mat(2, 'dust', 5, '燐光の粉の納品', '仕立屋', '布の染料に使用します。燐光の粉を5個納めてください。', { items: { tonic: 2 } }),
  hornet: kill(2, 'hornet', 1, '翡翠の女王蜂の討伐', 'ギルド', '花園を飛び回る強敵、翡翠の女王蜂を討伐してください。', { gear: 3 }),
  map3f: map(3, { items: { bell: 2, potion2: 2 } }),
  boars: mat(3, 'tusk', 4, '猪の根牙の納品', '細工師', '工具の柄に使用します。猪の根牙を4本納めてください。', { items: { salts: 2 } }),
  ape: kill(3, 'ape', 1, '苔背の大猿の討伐', '猟師', '巨木林の広場に棲む強敵、苔背の大猿を討伐してください。', { gear: 3 }),
  mantises: kill(4, 'mantis', 6, '青鎌の蟷螂の間引き', 'ギルド', '青鎌の蟷螂を6体討伐してください。', { gear: 2 }),
  amphis: kill(4, 'amphis', 1, '双頭の蔦大蛇の討伐', 'ギルド', '十字路で待ち構える強敵、双頭の蔦大蛇を討伐してください。', { gear: 3 }),
  kodamas: mat(5, 'spiritnut', 4, '木霊の実の納品', '宿屋', '食後の菓子に使用します。木霊の実を4個納めてください。', { items: { tonic: 3 } }),
  tiger: kill(5, 'tiger', 1, '翠牙の剣虎の討伐', '猟師', '広間の周囲を駆け巡る強敵、翠牙の剣虎を討伐してください。', { gear: 3 }),
  treelord: lord(5, 'treelord', '翠冠の樹王', '翠の回廊の主、翠冠の樹王を討伐し、下の領域への道を開いてください。'),

  /* ---- 地下6〜10階　霧雨の水郷 ---- */
  map2: map(6, { items: { bell: 2, tonic: 2 } }),
  lotus: mat(6, 'lotus', 4, '水蓮の実の調達', '宿屋', '水蓮の実を4個納めてください。', { items: { potion2: 4 } }),
  croc: kill(6, 'croc', 1, '霧纏いの大鰐の討伐', '漁師', '湖を泳ぎ回る強敵、霧纏いの大鰐を討伐してください。', { gear: 3 }),
  crabs: kill(7, 'crab', 6, '沢蟹の駆除', '漁師', '仕掛けた網を切られて困っています。苔甲の沢蟹を6体討伐してください。', { gear: 2 }),
  reeds: mat(7, 'reed', 6, '霧葦の刈り取り', '仕立屋', '敷物を編む材料です。霧葦を6束納めてください。', { items: { tonic: 3 } }),
  manta: kill(7, 'manta', 1, '雲水の大エイの討伐', '漁師', '群島の上空を巡る強敵、雲水の大エイを討伐してください。', { gear: 3 }),
  map8f: map(8, { items: { bell: 2, salts: 2 } }),
  hermit: kill(8, 'hermit', 1, '廃塔の大宿借の討伐', '学者', '水門の通路を塞ぐ強敵、廃塔の大宿借を討伐してください。', { gear: 3 }),
  eels: mat(9, 'voltfin', 4, '雷鰻の電鰭の納品', '学者', '雷の研究に使用します。雷鰻の電鰭を4枚納めてください。', { items: { tonic: 4 } }),
  kelpie: kill(9, 'kelpie', 1, '水鏡の幻馬の討伐', 'ギルド', '湖面を駆けて追ってくる強敵、水鏡の幻馬を討伐してください。', { gear: 3 }),
  nixies: kill(10, 'nixie', 6, '霧の水精の間引き', '漁師', '霧が濃くなり、船を出せません。霧の水精を6体討伐してください。', { gear: 2 }),
  toad: kill(10, 'toad', 1, '千年大蝦蟇の討伐', '宿屋', '水殿を跳び回る強敵、千年大蝦蟇を討伐してください。', { gear: 3 }),
  jellyqueen: lord(10, 'jellyqueen', '霧海の女王', '霧雨の水郷の主、霧海の女王を討伐し、下の領域への道を開いてください。'),

  /* ---- 地下11〜15階　朽葉の根窟 ---- */
  spiders: kill(11, 'spider', 8, '琥珀蜘蛛の間引き', '仕立屋', '琥珀蜘蛛を8体討伐してください。', { gear: 2 }),
  map3: map(11, { items: { bell: 2, salts: 2 } }),
  bear: kill(11, 'bear', 1, '紅葉熊の討伐', '猟師', '根窟に棲む強敵、紅葉熊を討伐してください。', { gear: 3 }),
  moles: kill(12, 'mole', 6, '岩掘りの土竜の駆除', '細工師', '坑道の壁を崩されています。岩掘りの土竜を6体討伐してください。', { gear: 2 }),
  antlion: kill(12, 'antlion', 1, '流砂の蟻地獄の討伐', 'ギルド', '裂け目の底で待ち伏せる強敵、流砂の蟻地獄を討伐してください。', { gear: 3 }),
  ores: mat(13, 'ore', 4, '琥珀鉱の採掘', '細工師', '根窟の琥珀鉱を4個納めてください。', { items: { tonic: 4 } }),
  map13f: map(13, { items: { bell: 2, salts: 3 } }),
  vampbat: kill(13, 'vampbat', 1, '紅翼の夜王の討伐', '学者', '大空洞の上空を飛び回る強敵、紅翼の夜王を討伐してください。', { gear: 3 }),
  embers: mat(14, 'emberskin', 4, '山椒魚の熾皮の納品', '宿屋', '冬の寝具に使用します。山椒魚の熾皮を4枚納めてください。', { items: { potion2: 6 } }),
  scorpking: kill(14, 'scorpking', 1, '琥珀鎧の大蠍の討伐', '猟師', '段丘で待ち構える強敵、琥珀鎧の大蠍を討伐してください。', { gear: 3 }),
  centipedes: kill(15, 'centipede', 6, '朽葉百足の間引き', 'ギルド', '朽葉百足を6体討伐してください。', { gear: 2 }),
  rootworm: kill(15, 'rootworm', 1, '根喰いの巨蟲の討伐', '学者', '世界樹の根を食い荒らす強敵、根喰いの巨蟲を討伐してください。', { gear: 3 }),
  arachne: lord(15, 'arachne', '朽葉の織姫', '朽葉の根窟の主、朽葉の織姫を討伐し、下の領域への道を開いてください。'),

  /* ---- 地下16〜20階　月影の祭殿 ---- */
  moonstone: mat(16, 'moonstone', 4, '月長石の採掘', '学者', '月長石を4個納めてください。', { items: { tonic: 4 } }),
  map4: map(16, { items: { bell: 2, salts: 3 } }),
  golem: kill(16, 'golem', 1, '月影の巨像の討伐', '学者', '祭殿を見張る強敵、月影の巨像を討伐してください。', { gear: 4 }),
  mirrors: mat(17, 'moonglass', 5, '月鏡の破片の納品', '仕立屋', '姿見の材料です。月鏡の破片を5枚納めてください。', { items: { tonic: 4 } }),
  reaper: kill(17, 'reaper', 1, '宵闇の刈手の討伐', 'ギルド', '背後から忍び寄る強敵、宵闇の刈手を討伐してください。', { gear: 4 }),
  map18f: map(18, { items: { bell: 2, salts: 4 } }),
  panthers: kill(18, 'panther', 6, '宵闇の黒豹の間引き', '猟師', '宵闇の黒豹を6体討伐してください。', { gear: 2 }),
  twinhound: kill(18, 'twinhound', 1, '三日月の双頭犬の討伐', '猟師', '鏡の床の先を見張る強敵、三日月の双頭犬を討伐してください。', { gear: 4 }),
  priests: mat(19, 'shadowcloth', 5, '神官の影布の納品', '仕立屋', '神官の影布を5枚納めてください。', { gear: 3 }),
  sphinx: kill(19, 'sphinx', 1, '月詠みの獅身像の討伐', '学者', '書庫を見張る強敵、月詠みの獅身像を討伐してください。', { gear: 4 }),
  armors: kill(20, 'armor', 6, '彷徨う古鎧の討伐', 'ギルド', '彷徨う古鎧を6体討伐してください。', { gear: 3 }),
  nightmare: kill(20, 'nightmare', 1, '夜駆けの黒馬の討伐', '猟師', '祭壇の周囲を駆け巡る強敵、夜駆けの黒馬を討伐してください。', { gear: 4 }),
  moonpriest: lord(20, 'moonpriest', '月蝕の巫王', '月影の祭殿の主、月蝕の巫王を討伐し、下の領域への道を開いてください。'),

  /* ---- 地下21〜25階　樹心の聖域 ---- */
  goldfruit: mat(21, 'goldfruit', 4, '聖樹の金果の収穫', '宿屋', '町の祭りで振る舞います。聖樹の金果を4個納めてください。', { items: { tonic: 5 } }),
  map21f: map(21, { items: { bell: 2, salts: 4 } }),
  lion: kill(21, 'lion', 1, '翠角の獅子の討伐', 'ギルド', '参道を巡る強敵、翠角の獅子を討伐してください。', { gear: 4 }),
  griffins: kill(22, 'griffin', 6, '陽光の鷲獅子の間引き', '猟師', '陽光の鷲獅子を6体討伐してください。', { gear: 3 }),
  phoenix: kill(22, 'phoenix', 1, '金焔の霊鳥の討伐', '学者', '水庭の上空を舞う強敵、金焔の霊鳥を討伐してください。一度倒しても、復活すると伝えられています。', { gear: 4 }),
  unicorns: mat(23, 'whitehorn', 4, '一角獣の白角の納品', '細工師', '一角獣の白角を4本納めてください。', { gear: 3 }),
  map23f: map(23, { items: { bell: 2, salts: 5 } }),
  colossus: kill(23, 'colossus', 1, '白亜の大守護者の討伐', '学者', '大聖堂を見張る強敵、白亜の大守護者を討伐してください。', { gear: 4 }),
  divas: kill(24, 'diva', 6, '聖域の歌い手の間引き', 'ギルド', '歌声を聞いた冒険者が、力を奪われています。聖域の歌い手を6体討伐してください。', { gear: 3 }),
  hydra: kill(24, 'hydra', 1, '晶鱗の多頭竜の討伐', 'ギルド', '迷い路に棲む強敵、晶鱗の多頭竜を討伐してください。', { gear: 4 }),
  halos: mat(25, 'goldhalo', 5, '御使いの金環の納品', '学者', '御使いの金環を5個納めてください。', { gear: 4 }),
  seraph: kill(25, 'seraph', 1, '樹翼の熾天の討伐', 'ギルド', '背後から忍び寄る強敵、樹翼の熾天を討伐してください。', { gear: 4 }),
  dragon: lord(25, 'dragon', '樹心の古竜', '聖域の最奥に眠る、樹心の古竜を討伐してください。'),
};
