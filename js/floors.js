// 階層の定義。地図と記号の説明は maps.js
//
// area: 領域（1〜5。迷宮の壁や背景の絵を決める）　title: 領域の名称　sub: 階の呼び名　level: 到達するレベルの目安（宝箱の金額の基準）
// mood: 階ごとの景観（光、霧、色調、漂うもの、通路の端の飾り）。省略した項目には、領域の設定を適用する。項目と名前の一覧は maze/README.md
// start: 上り口から入った際の位置　back: 下の階から戻った際の位置　gaps: 抜け道を切り開ける向き（0=北、1=東、2=南、3=西）
// pits: 崩れる床から落ちた先。[落下元の範囲 [左, 上, 右, 下], 次の階の x, y, 向き]。上から順に、範囲に含まれるものを使用する
// boss: 領域の主　relic: 主を倒した後に残るもの（触れると再戦）　guard: 番人
// foes: 地図上の強敵。over は、普通の床に加えて通れる記号
//   route は巡回路の角。1歩ごとに pace マス進む（every を指定した場合は、その歩数ごと）　hunt は巣の位置。sense 歩以内に近づくと追跡し、tire 歩以上離れるとあきらめる
//   gaze は立つ位置。1歩ごとに右回りに向きを変え、正面を監視する　dash は立つ位置。向き look の直線を見張り、入った者へ突進する
//   shy は巣の位置。視界の外にいる間だけ忍び寄る　post は立つ位置。動かずに、通路を塞ぐ
// groups の min: 0=入口付近から、1=入口を離れた後、2=メンバーの平均レベルが brave 以上
import { MAPS } from './maps.js';

/** 遭遇する敵の組み合わせ。'敵 敵 重み' の一覧を、入口付近、通常、brave 以上の順に指定する */
const wilds = (...tiers) => tiers.flatMap((l, min) => l.map((s) => { const p = s.split(' '), w = +p.pop(); return { min, list: [p, w] }; }));

export const FLOORS = {
  /* ---- 翠の回廊：緑の樹海 ---- */
  1: {
    area: 1, sub: 'グリーンロード', level: 1, advice: '1〜5', brave: 3, near: 14, guard: 'guardian',
    desc: 'コケにおおわれた森の道です。奥には、古い遺跡の小部屋が残っています。',
    mood: { haze: .3, weather: ['fireflies', 'greens'], decor: ['stumps', 'mushrooms'] },
    start: { x: 9, y: 17, dir: 0 }, back: { x: 17, y: 2, dir: 3 }, gaps: { '18,7': 2 },
    foes: [{ enemy: 'stag', route: [[3, 8], [15, 8], [15, 13], [3, 13]], at: 6 }],
    groups: wilds(['wolf 3', 'beetle 2', 'moth 2', 'mask 2'], ['wolf wolf 3', 'beetle wolf 2'], ['moth moth wolf 2', 'beetle mask 2', 'wolf wolf wolf 2', 'mask mask moth 2', 'beetle beetle moth 2']),
  },
  2: {
    area: 1, sub: 'クイーンビーガーデン', level: 6, advice: '6〜8', brave: 7,
    desc: '大きな木を囲む花畑です。クイーンビーが、広場のまわりをすばやく飛び回っています。',
    arrive: '低い羽音がひびいています。クイーンビーは1歩ごとに2マス進みます。物陰でやり過ごしてください。',
    mood: { fog: ['#5a8060', '#f6d8c4'], haze: .35, tint: '#fff0ea', light: 1.15, weather: ['petals', 'fireflies'], decor: ['flowers'] },
    start: { x: 20, y: 1, dir: 3 }, back: { x: 20, y: 19, dir: 3 }, gaps: { '18,13': 3, '4,19': 3 },
    foes: [{ enemy: 'hornet', route: [[6, 7], [16, 7], [16, 13], [6, 13]], at: 14, pace: 2 }],
    groups: wilds(['wolf 2', 'beetle 2', 'moth 2', 'vinesnake 3'], ['wolf wolf 2', 'vinesnake wolf 3', 'beetle moth 2', 'mask moth 1'], ['vinesnake vinesnake 3', 'wolf wolf moth 2', 'vinesnake moth moth 2', 'beetle beetle mask 2', 'wolf wolf vinesnake 2']),
  },
  3: {
    area: 1, sub: 'コングフォレスト', level: 9, advice: '9〜11', brave: 10,
    desc: '段差の多い大きな木の森です。広場にいるフォレストコングは、近づくとどこまでも追いかけてきます。',
    arrive: '木が大きくゆれています。段差は、低い方へだけ飛び降りられます。フォレストコングから逃げるときに、役立つかもしれません。',
    mood: { fog: '#8ccc8c', haze: .55, tint: '#e4ffe8', light: .75, weather: ['greens', 'dust'], decor: ['stumps', 'mushrooms'] },
    start: { x: 2, y: 1, dir: 1 }, back: { x: 18, y: 19, dir: 1 }, gaps: { '4,3': 3, '20,19': 1 },
    foes: [{ enemy: 'ape', hunt: [10, 8], sense: 5, tire: 9 }],
    groups: wilds(['wolf 2', 'vinesnake 3', 'mantis 2', 'boar 2'], ['vinesnake wolf 2', 'mantis beetle 2', 'boar wolf 3', 'mask vinesnake 2'], ['mantis mantis 2', 'boar vinesnake 2', 'wolf wolf mantis 2', 'boar beetle beetle 2', 'vinesnake vinesnake mask 2']),
  },
  4: {
    area: 1, sub: 'スネーククロス', level: 12, advice: '12〜14', brave: 13,
    desc: '長い直線の道が交わる森です。ツインサーペントは、正面の直線に入った相手へ突進してきます。',
    arrive: '床に、ヘビが通ったあとが続いています。光る床に入ると、ツインサーペントが突進してきます。わき道へさそい込み、通り過ぎたすきに進んでください。',
    mood: { fog: '#b4c860', haze: .5, tint: '#f0ffc8', sky: '#e8f090', light: .6, weather: ['spores'], decor: ['mushrooms', 'bones', 'webs'] },
    start: { x: 20, y: 19, dir: 3 }, back: { x: 2, y: 1, dir: 1 }, gaps: {},
    foes: [{ enemy: 'amphis', dash: [8, 13], look: 1 }, { enemy: 'amphis', dash: [12, 7], look: 3 }],
    groups: wilds(['vinesnake 2', 'mantis 3', 'boar 3', 'kodama 1'], ['mantis vinesnake 3', 'boar kodama 3', 'mask mantis 2', 'beetle boar 2'], ['mantis mantis kodama 2', 'boar boar 2', 'mantis boar vinesnake 2', 'beetle beetle kodama 2', 'mask mask kodama 1']),
  },
  5: {
    area: 1, sub: 'キングトレントホール', level: 15, advice: '15〜18', brave: 16, boss: 'treelord', relic: '残されたキングの枝', rest: true,
    desc: 'エメラルドフォレストの一番奥です。中央の広間では、キングトレントが根を広げています。',
    arrive: '森全体が、静まり返っています。奥の扉の先に、このエリアのボスがいるようです。',
    mood: { fog: ['#4c7840', '#e8ec9c'], haze: .35, sky: '#fff0b8', light: 1.25, weather: ['greens', 'fireflies'], decor: ['statues', 'flowers'] },
    start: { x: 11, y: 21, dir: 0 }, back: { x: 11, y: 4, dir: 2 }, gaps: { '11,19': 2 },
    foes: [{ enemy: 'tiger', route: [[5, 9], [5, 13], [7, 13], [7, 14], [15, 14], [15, 13], [17, 13], [17, 9], [17, 13], [15, 13], [15, 14], [7, 14], [7, 13], [5, 13]], at: 2, pace: 2 }],
    groups: wilds(['mantis 3', 'boar 3', 'kodama 1', 'mask 1'], ['mantis kodama 3', 'boar mantis 3', 'mask boar 2'], ['mantis mantis boar 2', 'boar boar kodama 3', 'mask mantis kodama 2', 'mantis mantis mantis 1']),
  },

  /* ---- 霧雨の水郷：青緑の水辺 ---- */
  6: {
    area: 2, sub: 'ストリームレイク', level: 19, advice: '19〜21', brave: 20,
    desc: '霧につつまれた湖です。水の流れに乗ると、向こう岸まで運ばれます。水面には、ミストクロコダイルの影があります。',
    arrive: '湖の上を、水が川のように流れています。流れに乗ると、岸に着くまで止まれません。',
    mood: { haze: .55, weather: ['rain', 'dust'], decor: ['flowers', 'stumps'] },
    start: { x: 10, y: 16, dir: 0 }, back: { x: 20, y: 3, dir: 3 }, gaps: { '19,5': 2 },
    foes: [{ enemy: 'croc', route: [[7, 2], [15, 2], [15, 13], [7, 13]], at: 4, over: '~→←↓' }],
    groups: wilds(['frog 3', 'dragonfly 2', 'jelly 1'], ['frog frog 3', 'jelly frog 3', 'dragonfly dragonfly 2'], ['frog dragonfly jelly 3', 'frog frog jelly 2', 'dragonfly dragonfly frog 2', 'jelly jelly dragonfly 1']),
  },
  7: {
    area: 2, sub: 'クラウドアイランド', level: 21, advice: '21〜23', brave: 22,
    desc: '水の流れでつながった島々です。空を泳ぐクラウドマンタが、水面と島の上を回っています。',
    arrive: '霧の中を、大きな影が泳いでいます。流されている間に出会わないよう、タイミングを見て進んでください。',
    mood: { fog: ['#4c98a0', '#bce0dc'], haze: .5, tint: '#f0ffff', light: 1.2, weather: ['dust'], decor: ['flowers'] },
    start: { x: 3, y: 2, dir: 1 }, back: { x: 20, y: 18, dir: 3 }, gaps: {},
    foes: [{ enemy: 'manta', route: [[6, 4], [18, 4], [18, 10], [6, 10]], at: 0, over: '~↑→↓←' }],
    groups: wilds(['frog 2', 'crab 2', 'heron 2', 'dragonfly 1'], ['crab frog 3', 'heron dragonfly 2', 'jelly crab 2'], ['heron heron frog 2', 'crab crab jelly 3', 'dragonfly dragonfly heron 2', 'frog frog crab 2']),
  },
  8: {
    area: 2, sub: 'アクアゲート', level: 24, advice: '24〜25', brave: 25,
    desc: '水門で仕切られた古い街です。台座を操作すると、青と金の水門の開閉が入れ替わります。',
    arrive: '青と金の水門が並んでいます。光る台座を操作すると、開いている水門が入れ替わるようです。',
    mood: { fog: '#7cb0b8', haze: .5, tint: '#dcf0f4', light: .6, weather: ['rain', 'rain'], decor: ['pots', 'statues'] },
    start: { x: 2, y: 1, dir: 1 }, back: { x: 21, y: 18, dir: 0 }, gaps: {},
    foes: [{ enemy: 'hermit', post: [14, 19] }],
    groups: wilds(['crab 3', 'heron 2', 'eel 2'], ['crab heron 3', 'eel jelly 3', 'frog eel 2', 'dragonfly heron 1'], ['eel eel 2', 'crab crab heron 3', 'heron heron eel 2', 'jelly jelly eel 2', 'dragonfly dragonfly crab 1']),
  },
  9: {
    area: 2, sub: 'ミラーブリッジ', level: 26, advice: '26〜27', brave: 27,
    desc: '湖のまん中を、1本の橋が通っています。ケルピーは、水の上も自由に走って追ってきます。',
    arrive: '水面に、馬の影が映っています。ケルピーは水の上も走るため、橋の上では逃げ場がありません。',
    mood: { fog: ['#2c6c8c', '#94c4d8'], haze: .15, tint: '#e4f4ff', light: 1.1, weather: ['fireflies'], decor: ['crystals', 'flowers'] },
    start: { x: 12, y: 19, dir: 0 }, back: { x: 2, y: 1, dir: 1 }, gaps: { '4,7': 3, '20,7': 1 },
    foes: [{ enemy: 'kelpie', hunt: [12, 9], sense: 5, tire: 11, over: '~↑→↓←' }],
    groups: wilds(['heron 2', 'eel 2', 'turtle 1', 'nixie 2'], ['turtle eel 3', 'nixie heron 3', 'jelly nixie 2', 'crab turtle 2'], ['nixie nixie 2', 'turtle eel eel 3', 'heron heron nixie 2', 'crab jelly nixie 2']),
  },
  10: {
    area: 2, sub: 'ミストパレス', level: 28, advice: '28〜30', brave: 29, boss: 'jellyqueen', relic: 'ただようベール', rest: true,
    desc: 'ミストレイクの一番奥です。水の上の丸い広間に、クイーンジェリーがただよっています。',
    arrive: '湖の奥から、あわい光がもれています。水門と水の流れを利用し、中央のパレスを目指してください。',
    mood: { fog: ['#124858', '#58b4bc'], haze: .55, tint: '#e0f4ff', sky: '#a8f4f0', light: .65, weather: ['spores', 'rain'], decor: ['crystals', 'mushrooms', 'statues'] },
    start: { x: 12, y: 21, dir: 0 }, back: { x: 12, y: 1, dir: 2 }, gaps: {},
    foes: [{ enemy: 'toad', route: [[1, 15], [1, 21], [9, 21], [9, 19], [9, 21], [1, 21]], at: 4, pace: 2, every: 2 }, { enemy: 'toad', route: [[23, 3], [23, 7], [21, 7], [21, 9], [23, 9], [23, 11], [23, 9], [21, 9], [21, 7], [23, 7]], at: 6, pace: 2, every: 2 }],
    groups: wilds(['turtle 2', 'nixie 3', 'eel 2'], ['turtle nixie 3', 'eel nixie 2', 'heron turtle 2'], ['turtle nixie eel 3', 'nixie nixie jelly 2', 'heron heron eel 2', 'turtle turtle nixie 2']),
  },

  /* ---- 朽葉の根窟：紅葉色の洞窟 ---- */
  11: {
    area: 3, sub: 'レッドベアの巣', level: 31, advice: '31〜32', brave: 32,
    desc: '枯れ葉がつもる洞窟です。中央には、レッドベアの巣があります。トゲの先へは、レッドベアも追ってきません。',
    arrive: 'けもののにおいがします。トゲの床は、通るとダメージを受けますが、大きなモンスターもさけて通るようです。',
    mood: { weather: ['leaves', 'dust'], decor: ['mushrooms', 'bones'] },
    start: { x: 2, y: 1, dir: 1 }, back: { x: 15, y: 17, dir: 0 }, gaps: {},
    foes: [{ enemy: 'bear', hunt: [10, 12], sense: 6, tire: 10 }],
    groups: wilds(['spider 3', 'pitcher 2', 'treant 2'], ['spider spider 3', 'pitcher spider 3', 'treant pitcher 2'], ['spider spider pitcher 3', 'treant spider spider 2', 'treant treant 2', 'pitcher pitcher treant 2']),
  },
  12: {
    area: 3, sub: 'サンドホール', level: 33, advice: '33〜34', brave: 34,
    desc: 'ひび割れた床が広がる洞窟です。くずれる床に乗ると、下の階へ落ちます。',
    arrive: '床の砂が、さけ目へ流れ落ちています。ひびの入った床はくずれるため、落ちた先から戻る手間も考えて進んでください。',
    mood: { fog: '#ecc48c', haze: .6, tint: '#fff0d4', light: .9, weather: ['dust', 'dust'], decor: ['bones', 'pots'] },
    start: { x: 11, y: 19, dir: 1 }, back: { x: 21, y: 18, dir: 0 }, gaps: {},
    pits: [[[0, 0, 10, 10], 1, 3, 0], [[11, 0, 22, 10], 22, 12, 3], [[0, 11, 10, 20], 1, 8, 1], [[11, 11, 22, 20], 21, 9, 3]],
    foes: [{ enemy: 'antlion', post: [2, 19] }, { enemy: 'antlion', post: [20, 1] }],
    groups: wilds(['spider 2', 'pitcher 2', 'bat 3', 'mole 2'], ['bat spider 3', 'mole pitcher 3', 'treant bat 2'], ['bat bat mole 3', 'spider spider bat 2', 'treant mole 2', 'pitcher mole bat 2', 'treant treant bat 1']),
  },
  13: {
    area: 3, sub: 'ヴァンパイアケイブ', level: 35, advice: '35〜36', brave: 36,
    desc: 'とても広い洞窟です。ヴァンパイアロードは、くずれる床の上も飛び回ります。',
    arrive: '頭の上から、たくさんの羽音が聞こえます。広い洞窟では、ヴァンパイアロードの動きを先に見ておくことが大切です。',
    mood: { fog: ['#30141c', '#a4545c'], haze: .4, tint: '#ffe0e0', sky: '#ff9c80', light: .5, weather: ['embers'], decor: ['bones', 'crystals'] },
    start: { x: 12, y: 19, dir: 1 }, back: { x: 23, y: 3, dir: 0 }, gaps: {},
    pits: [[[0, 0, 7, 10], 5, 5, 1], [[17, 0, 24, 10], 19, 3, 1], [[0, 11, 7, 20], 7, 15, 1], [[17, 11, 24, 20], 19, 11, 1], [[0, 0, 24, 20], 11, 7, 2]],
    foes: [{ enemy: 'vampbat', route: [[7, 7], [17, 7], [17, 13], [7, 13]], at: 0, pace: 2, over: '!' }],
    groups: wilds(['bat 3', 'mole 2', 'scorpion 2', 'pitcher 1'], ['scorpion bat 3', 'mole scorpion 2', 'spider bat 2', 'treant scorpion 1'], ['bat bat scorpion 3', 'scorpion mole mole 2', 'pitcher scorpion bat 2', 'spider spider scorpion 2']),
  },
  14: {
    area: 3, sub: 'アンバーヒル', level: 37, advice: '37〜38', brave: 38,
    desc: '段差とトゲが続く丘です。アンバースコーピオンが、直線の道を見張っています。',
    arrive: 'あまいアンバーの香りがします。光る床へ入ると、アンバースコーピオンが突進してきます。段差の下へ飛び降りれば、追ってきません。',
    mood: { fog: '#ffc458', haze: .3, tint: '#fff0c8', sky: '#ffd070', light: 1.2, weather: ['embers', 'leaves'], decor: ['crystals', 'mushrooms'] },
    start: { x: 18, y: 19, dir: 0 }, back: { x: 2, y: 1, dir: 1 }, gaps: { '4,3': 3 },
    foes: [{ enemy: 'scorpking', dash: [9, 11], look: 1 }, { enemy: 'scorpking', dash: [10, 5], look: 3 }],
    groups: wilds(['scorpion 2', 'salamander 3', 'centipede 2', 'bat 1'], ['salamander bat 3', 'centipede scorpion 3', 'mole salamander 2', 'spider centipede 2'], ['salamander salamander 2', 'centipede centipede bat 2', 'scorpion salamander mole 3', 'centipede salamander 2']),
  },
  15: {
    area: 3, sub: 'アラクネホール', level: 39, advice: '39〜41', brave: 40, boss: 'arachne', relic: '残されたゴールドの糸', rest: true,
    desc: 'アンバーケイブの一番奥です。金色の糸がはりめぐらされた広間で、アラクネが獲物を待っています。',
    arrive: '木の根の間に、金色の糸が光っています。根を食べて進むジャイアントワームの進路にも、注意が必要です。',
    mood: { fog: ['#5c2c3c', '#d898a0'], haze: .5, tint: '#ffe8f0', sky: '#ffe0b0', light: .8, weather: ['gold', 'dust'], decor: ['webs', 'bones'] },
    start: { x: 14, y: 21, dir: 0 }, back: { x: 2, y: 1, dir: 1 }, gaps: {},
    foes: [{ enemy: 'rootworm', route: [[2, 8], [8, 8], [8, 10], [10, 10], [10, 16], [8, 16], [8, 18], [12, 18], [12, 20], [16, 20], [16, 18], [14, 18], [14, 16], [16, 16], [16, 14], [18, 14], [18, 10], [16, 10], [16, 5], [22, 5], [22, 8], [22, 5], [16, 5], [16, 10], [18, 10], [18, 14], [16, 14], [16, 16], [14, 16], [14, 18], [16, 18], [16, 20], [12, 20], [12, 18], [8, 18], [8, 16], [10, 16], [10, 10], [8, 10], [8, 8]], at: 40 }],
    groups: wilds(['salamander 3', 'centipede 3', 'scorpion 2'], ['centipede salamander 3', 'mole centipede 2', 'scorpion scorpion 2'], ['salamander salamander centipede 2', 'centipede centipede scorpion 2', 'scorpion salamander mole 2', 'mole mole salamander 2']),
  },

  /* ---- 月影の祭殿：月夜の石造りの神殿 ---- */
  16: {
    area: 4, sub: 'ゴーレムホール', level: 42, advice: '42〜43', brave: 43,
    desc: '月の光がさす、静かな神殿です。ワープの魔法陣が離れた部屋をつなぎ、ムーンゴーレムが見張りを続けています。',
    arrive: '床に、あわく光る魔法陣があります。同じもようの魔法陣へ移動できます。ムーンゴーレムの視線で光る床へは、入らないでください。',
    mood: { light: .9, weather: ['stars'], decor: ['statues', 'pots'] },
    start: { x: 11, y: 17, dir: 0 }, back: { x: 5, y: 2, dir: 1 }, gaps: { '17,14': 3 },
    foes: [{ enemy: 'golem', gaze: [11, 8], look: 3 }, { enemy: 'golem', gaze: [9, 2], look: 1 }],
    groups: wilds(['wisp 3', 'owl 2', 'sentinel 2'], ['wisp wisp 3', 'sentinel owl 3', 'owl wisp 2'], ['sentinel wisp wisp 3', 'owl owl wisp 2', 'sentinel sentinel 2', 'sentinel owl wisp 2']),
  },
  17: {
    area: 4, sub: 'ダークロード', level: 44, advice: '44〜45', brave: 45,
    desc: '明かりの届かない、まっ暗な通路です。闇の中の道は、地図に記録されません。',
    arrive: '闇の奥に、何かの気配があります。ダークリーパーは、こちらが目を離したすきに近づきます。見えている間は、動きません。',
    mood: { fog: ['#0c0c24', '#343470'], haze: .7, light: .35, weather: ['dust'], decor: ['bones', 'webs', 'statues'] },
    start: { x: 2, y: 1, dir: 1 }, back: { x: 18, y: 19, dir: 1 }, gaps: {},
    foes: [{ enemy: 'reaper', shy: [13, 11], sense: 9, tire: 16, over: ':' }],
    groups: wilds(['wisp 2', 'owl 2', 'mirror 2', 'gargoyle 3'], ['gargoyle wisp 3', 'mirror owl 3', 'sentinel gargoyle 2'], ['wisp wisp mirror 2', 'gargoyle gargoyle 2', 'owl owl gargoyle 2', 'sentinel mirror wisp 3']),
  },
  18: {
    area: 4, sub: 'ミラーフロア', level: 46, advice: '46〜47', brave: 47,
    desc: 'ピカピカの鏡の床が広がっています。一度すべり出すと、壁に当たるまで止まれません。',
    arrive: '月の光が、床に映っています。鏡の床では、何かに当たるまですべり続けます。止まる場所を選びながら進んでください。',
    mood: { fog: '#90a8f0', haze: .12, sky: '#ecf2ff', light: .9, weather: ['snow', 'stars'], decor: ['crystals'] },
    start: { x: 2, y: 19, dir: 1 }, back: { x: 20, y: 1, dir: 3 }, gaps: {},
    foes: [{ enemy: 'twinhound', dash: [21, 11], look: 3 }, { enemy: 'twinhound', dash: [1, 9], look: 1 }],
    groups: wilds(['gargoyle 2', 'mirror 2', 'panther 3', 'owl 1'], ['panther owl 3', 'mirror gargoyle 3', 'sentinel panther 2'], ['panther panther 2', 'gargoyle gargoyle mirror 2', 'wisp wisp panther 2', 'sentinel mirror panther 2', 'owl owl panther 1']),
  },
  19: {
    area: 4, sub: 'ムーンライブラリー', level: 48, advice: '48〜49', brave: 49,
    desc: '月の扉とワープの魔法陣が入り組んだ図書館です。スフィンクスが、通る者を見張っています。',
    arrive: '石のライオンが、静かにこちらを向いています。視線の届く床は光ります。月の扉の開閉と合わせて、進む道を考えてください。',
    mood: { fog: '#8c78cc', haze: .4, tint: '#f0e4ff', sky: '#e4d0ff', light: .8, weather: ['dust', 'stars'], decor: ['pots', 'statues'] },
    start: { x: 16, y: 19, dir: 3 }, back: { x: 20, y: 1, dir: 3 }, gaps: {},
    foes: [{ enemy: 'sphinx', gaze: [13, 5], look: 3 }, { enemy: 'sphinx', gaze: [3, 7], look: 1 }],
    groups: wilds(['panther 2', 'priest 2', 'armor 3', 'mirror 1'], ['armor priest 3', 'panther mirror 2', 'gargoyle priest 2'], ['armor armor 2', 'priest panther panther 2', 'mirror mirror priest 2', 'armor gargoyle priest 3', 'owl owl armor 1']),
  },
  20: {
    area: 4, sub: 'エクリプスホール', level: 50, advice: '50〜51', brave: 51, boss: 'moonpriest', relic: 'くだけたクラウン', rest: true,
    desc: 'ムーンテンプルの一番奥です。祭壇では、エクリプスキングが儀式を続けています。',
    arrive: '空気が冷え、月が欠けていくように見えます。ナイトメアの足音が近づいたら、すぐにわき道へかくれてください。',
    mood: { fog: ['#30103c', '#b04c6c'], haze: .45, tint: '#ffdce4', sky: '#ffb4a8', light: .7, weather: ['embers', 'stars'], decor: ['statues', 'crystals'] },
    start: { x: 12, y: 21, dir: 0 }, back: { x: 11, y: 1, dir: 2 }, gaps: {},
    foes: [{ enemy: 'nightmare', route: [[1, 9], [1, 15], [3, 15], [3, 17], [7, 17], [3, 17], [3, 15], [1, 15]], at: 3, pace: 2 }, { enemy: 'nightmare', route: [[23, 9], [23, 15], [21, 15], [21, 17], [17, 17], [21, 17], [21, 15], [23, 15]], at: 12, pace: 2 }],
    groups: wilds(['armor 3', 'priest 2', 'panther 2'], ['priest armor 3', 'panther priest 2', 'mirror armor 2'], ['armor armor priest 3', 'panther panther mirror 2', 'priest priest armor 2', 'panther armor mirror 2']),
  },

  /* ---- 樹心の聖域：黄金色の遺跡 ---- */
  21: {
    area: 5, sub: 'ゴールドロード', level: 52, advice: '52〜53', brave: 53,
    desc: '金色の葉がふりつもる道です。左右の通路を、2頭のエメラルドライオンが走り回っています。',
    arrive: '白い石の道が、奥へと続いています。エメラルドライオンは1歩ごとに2マス進みます。道を横切るときは、特に注意してください。',
    mood: { weather: ['gold', 'dust'], decor: ['statues', 'flowers'] },
    start: { x: 12, y: 19, dir: 0 }, back: { x: 22, y: 1, dir: 3 }, gaps: {},
    foes: [{ enemy: 'lion', route: [[1, 9], [6, 9]], at: 0, pace: 2 }, { enemy: 'lion', route: [[18, 9], [23, 9]], at: 0, pace: 2 }],
    groups: wilds(['lizard 3', 'serpent 2', 'knight 2'], ['lizard serpent 3', 'knight lizard 3', 'serpent serpent 2'], ['knight serpent lizard 3', 'lizard lizard serpent 2', 'knight knight 2', 'knight serpent serpent 2']),
  },
  22: {
    area: 5, sub: 'フェニックスガーデン', level: 54, advice: '54〜55', brave: 55,
    desc: '白い宮殿を、きれいな水路が囲んでいます。水路の上を、フェニックスが回っています。',
    arrive: '水面に、金色の炎が映っています。水の流れに乗る前に、フェニックスの位置を確かめてください。',
    mood: { fog: ['#7c9ca0', '#d4e8e4'], haze: .3, tint: '#eaf6ff', light: 1.1, weather: ['petals', 'embers'], decor: ['flowers', 'pots'] },
    start: { x: 12, y: 19, dir: 0 }, back: { x: 12, y: 1, dir: 2 }, gaps: {},
    foes: [{ enemy: 'phoenix', route: [[6, 5], [18, 5], [18, 15], [6, 15]], at: 6, pace: 2, over: '~' }],
    groups: wilds(['serpent 2', 'lizard 2', 'crystal 2', 'griffin 3'], ['griffin lizard 3', 'crystal serpent 3', 'knight griffin 2'], ['griffin griffin 2', 'crystal lizard lizard 2', 'knight crystal serpent 3', 'griffin serpent serpent 2']),
  },
  23: {
    area: 5, sub: 'ホワイトカテドラル', level: 56, advice: '56', brave: 57,
    desc: '左右が同じ形の大聖堂です。中央の通路には、鏡の床が広がっています。',
    arrive: '静けさの中で、コロッサスが見張りを続けています。鏡の床をすべる先に、視線の光がないかを確かめてください。',
    mood: { fog: ['#94908c', '#dcd8d0'], haze: .35, tint: '#f4f4ff', sky: '#fffaf0', light: .7, weather: ['dust'], decor: ['statues', 'crystals'] },
    start: { x: 12, y: 21, dir: 0 }, back: { x: 12, y: 2, dir: 2 }, gaps: {},
    foes: [{ enemy: 'colossus', gaze: [8, 19], look: 1 }, { enemy: 'colossus', gaze: [3, 13], look: 1 }, { enemy: 'colossus', gaze: [21, 13], look: 3 }],
    groups: wilds(['griffin 2', 'crystal 2', 'unicorn 3', 'lizard 1'], ['unicorn crystal 3', 'griffin knight 2', 'lizard unicorn 2'], ['unicorn unicorn 2', 'griffin griffin crystal 2', 'knight knight unicorn 2', 'crystal unicorn serpent 2']),
  },
  24: {
    area: 5, sub: 'ヒドララビリンス', level: 57, advice: '57〜58', brave: 58,
    desc: 'ワープの魔法陣、トゲ、光の扉が組み合わさった迷路です。中央の広間には、クリスタルヒドラがいます。',
    arrive: 'いくつものうなり声が、重なって聞こえます。クリスタルヒドラは、近づくと追いかけてきます。魔法陣を使えば、振り切れます。',
    mood: { fog: '#d0dc98', haze: .5, tint: '#f4ffdc', light: .7, weather: ['gold', 'greens'], decor: ['crystals', 'bones'] },
    start: { x: 2, y: 1, dir: 1 }, back: { x: 22, y: 19, dir: 3 }, gaps: { '8,19': 3 },
    foes: [{ enemy: 'hydra', hunt: [12, 11], sense: 5, tire: 9 }],
    groups: wilds(['unicorn 2', 'diva 2', 'angel 2', 'griffin 2'], ['diva unicorn 3', 'angel crystal 3', 'griffin diva 2', 'lizard angel 2'], ['angel angel 2', 'diva diva griffin 2', 'unicorn angel crystal 3', 'lizard lizard diva 2']),
  },
  25: {
    area: 5, sub: 'ハートルーム', level: 59, advice: '59〜60', brave: 60, boss: 'dragon', relic: '残されたアンバー', rest: true,
    desc: '白い遺跡と金色の葉に囲まれた、一番奥の部屋です。3つのランプが、ハートルームへ続く扉を封じています。',
    arrive: '奥に、固く閉ざされた扉があります。3つのランプに火をつけると、封印が解けるようです。',
    mood: { fog: '#ffd478', haze: .5, tint: '#fff0cc', sky: '#ffe08c', light: 1.3, weather: ['gold', 'fireflies'], decor: ['flowers', 'crystals', 'statues'] },
    start: { x: 11, y: 19, dir: 0 }, back: { x: 12, y: 1, dir: 3 }, gaps: {},
    foes: [{ enemy: 'seraph', shy: [3, 12], sense: 8, tire: 14 }, { enemy: 'seraph', shy: [19, 12], sense: 8, tire: 14 }],
    groups: wilds(['angel 3', 'diva 2', 'unicorn 2', 'crystal 1'], ['angel diva 3', 'unicorn angel 2', 'crystal diva 2'], ['angel angel diva 3', 'unicorn unicorn angel 2', 'crystal crystal angel 2', 'diva diva unicorn 2']),
  },
};
/** 領域の名称と、階の範囲 */
export const AREAS = { 1: { name: 'エメラルドフォレスト', from: 1, to: 5 }, 2: { name: 'ミストレイク', from: 6, to: 10 }, 3: { name: 'アンバーケイブ', from: 11, to: 15 }, 4: { name: 'ムーンテンプル', from: 16, to: 20 }, 5: { name: 'サンクチュアリ', from: 21, to: 25 } };

for (const [n, f] of Object.entries(FLOORS)) {
  f.map = MAPS[n]; f.title = AREAS[f.area].name; f.name = `地下${n}階　${f.title}`;
  if (f.pits) { // 崩れる床ごとに、落ちた先を定める
    f.falls = {}; f.map.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '!') return; const [, X, Y, dir] = f.pits.find(([[a, b, c, d]]) => x >= a && x <= c && y >= b && y <= d); f.falls[`${x},${y}`] = { x: X, y: Y, dir }; }));
  }
}
/** 実装済みの最も深い階 */
export const DEEPEST = Object.keys(FLOORS).length;
