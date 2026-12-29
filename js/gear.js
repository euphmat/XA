// 装備の素体の定義。武器は種類ごと、防具と装飾は部位ごとに、10種の素材（LOOKS）から成る。
// 付加性能は affixes.js、ごく稀に付与される固有効果は arcana.js に定義する。

/** 等級（★）の上限。現在の階層で出現するのは STAR_CAP まで。階層を追加した際は、LOOKS に素材を加え、STAR_CAP を引き上げる */
export const STAR_MAX = 10, STAR_CAP = 5;

/**
 * 素材。1つの等級につき2種あり、at は最も出現しやすい階を表す。
 * mark は、武器に備わる特性（付加性能とは別に、必ず働く）。[付加性能の id, 値, 属性など]。main は atk（攻撃力）か mat（術攻撃力）が中心の武器
 */
export const LOOKS = [
  { id: 'iron', name: 'アイアン', at: 1 },
  { id: 'fang', name: 'ウルフ', at: 3.5, mark: () => ['crit', 4] },
  { id: 'jade', name: 'エメラルド', at: 6, mark: () => ['agi', 4] },
  { id: 'mist', name: 'ミスリル', at: 8.5, mark: (main) => (main === 'mat' ? ['elem', 10, 'water'] : ['flat', 14, 'water']) },
  { id: 'amber', name: 'アンバー', at: 11, mark: () => ['hpp', 8] },
  { id: 'maple', name: 'クリムゾン', at: 13.5, mark: (main) => (main === 'mat' ? ['elem', 14, 'fire'] : ['flat', 24, 'fire']) },
  { id: 'moon', name: 'ムーン', at: 16, mark: (main) => (main === 'mat' ? ['elem', 16, 'dark'] : ['flat', 32, 'dark']) },
  { id: 'rune', name: 'ルーン', at: 18.5, mark: () => ['skillp', 10] },
  { id: 'holy', name: 'ホーリー', at: 21, mark: (main) => (main === 'mat' ? ['elem', 20, 'light'] : ['flat', 44, 'light']) },
  { id: 'prism', name: 'ドラゴン', at: 23.5, mark: () => ['pall', 14] },
];
export const RANKS = LOOKS.length;
/** 素材の順番（1〜）から、等級を求める */
export const starAt = (rank) => Math.ceil(rank / 2);

/* ---- 基本性能の曲線。素材の順番ごとの値で、定義のない先の段階は、最後の伸び方を延長する ---- */
const CURVE = {
  atk: [13, 18, 24, 30, 37, 45, 54, 64, 76, 90], heavy: [7, 12, 17, 22, 28, 34, 41, 48, 56, 65], heavym: [1, 3, 6, 9, 12, 15, 18, 22, 26, 31], light: [4, 7, 10, 13, 17, 21, 25, 30, 35, 41], lightm: [3, 7, 12, 16, 20, 25, 31, 37, 44, 52],
  hp: [8, 14, 21, 30, 40, 52, 66, 82, 100, 120], tp: [3, 5, 7, 9, 11, 14, 17, 20, 24, 28], might: [2, 4, 6, 8, 10, 13, 16, 19, 23, 28], agi: [1, 2, 2, 3, 4, 5, 6, 7, 8, 10], price: [120, 350, 1500, 3200, 6500, 10000, 16000, 23000, 33000, 46000],
};
export function curve(k, rank) { const l = CURVE[k], n = l.length; if (rank <= n) return l[rank - 1]; return l[n - 1] * (l[n - 1] / l[n - 2]) ** (rank - n); }
/** 基本性能。mix は { 能力: [曲線, 倍率] } */
export function statsOf(mix, rank) { const o = {}; for (const k in mix) { const v = Math.round(curve(mix[k][0], rank) * mix[k][1]); if (v) o[k] = v; } return o; }

/** 特性 [id, 値, 対象] を、付加性能と同じ形に変換する */
const asMark = (m) => { if (!m) return {}; const [id, v, of] = m; return { mark: { id, v, ...(of ? { [id === 'onhit' || id === 'vs' ? 'ail' : 'el']: of } : {}) } }; };

/* ---- 種類ごとの配分と名称。names は素材の順。省略した位置は「素材の名称＋の＋種類の名称」になる ---- */
const W = (atk, mat) => ({ ...(atk ? { atk: ['atk', atk] } : {}), ...(mat ? { mat: ['atk', mat] } : {}) });
const armor = (t, k, more) => ({ def: [t, k], mdf: [`${t}m`, k], ...more });
export const KINDS = {
  sword: { slot: 'weapon', name: 'ソード', main: 'atk', mix: W(1), cost: 1 },
  mace: { slot: 'weapon', name: 'メイス', main: 'atk', mix: W(.96), cost: 1, names: [, 'ウルフメイス'] },
  staff: { slot: 'weapon', name: 'スタッフ', main: 'mat', mix: W(.4, .95), cost: 1, names: ['ウッドスタッフ', 'ボーンスタッフ'] },
  knife: { slot: 'weapon', name: 'ダガー', main: 'both', mix: W(.71, .6), cost: .95, names: ['アイアンダガー', 'ウルフダガー'] },
  bow: { slot: 'weapon', name: 'ボウ', main: 'atk', mix: W(1), cost: 1, names: ['ハンターボウ'] },
  tome: { slot: 'weapon', name: 'グリモア', main: 'mat', mix: W(.34, .95), cost: 1, names: ['ビギナーグリモア', 'レザーグリモア'] },
  twin: { slot: 'weapon', name: 'ツインソード', main: 'atk', mix: { ...W(.92), agi: ['agi', .8] }, cost: 1 },
  scythe: { slot: 'weapon', name: 'サイス', main: 'atk', mix: W(1.04, .4), cost: 1.05, names: ['アイアンサイス'] },
  cloth: { slot: 'body', kind: 'light', mix: armor('light', 1), cost: .75, names: ['トラベラーウェア', 'フォレストコート', 'バタフライローブ', 'アクアローブ', 'ハニーローブ', 'クリムゾンコート', 'ナイトコート', 'ゴーストローブ', 'フェザーローブ', 'クリスタルローブ'] },
  mail: { slot: 'body', kind: 'heavy', mix: armor('heavy', 1), cost: .85, names: ['レザーアーマー', 'ビートルアーマー', 'ストーンアーマー', 'クロコダイルアーマー', 'ウッドアーマー', 'レッドベアアーマー', 'ムーンアーマー', 'ソルジャーアーマー', 'ホワイトアーマー', 'ドラゴンアーマー'] },
  cap: { slot: 'head', kind: 'light', mix: armor('light', .58), cost: .5, names: ['トラベラーハット', 'ファーハット', 'フラワークラウン', 'フロッグフード', 'ウィングハット', 'クリムゾンリボン', 'ナイトハット', 'ゴーストクラウン', 'フェザークラウン', 'クリスタルクラウン'] },
  helm: { slot: 'head', kind: 'heavy', mix: armor('heavy', .58), cost: .55, names: ['レザーヘルム', 'ストーンヘルム', 'エメラルドヘルム', 'ミスリルヘルム', 'ウッドヘルム', 'レッドベアヘルム', 'ムーンヘルム', 'ソルジャーヘルム', 'ガーディアンヘルム', 'ドラゴンヘルム'] },
  glove: { slot: 'hand', kind: 'light', mix: armor('light', .36, W(.08, .1)), cost: .4, names: ['クロスグローブ', 'フォレストグローブ', 'バタフライグローブ', 'アクアグローブ', 'ハニーグローブ', 'クリムゾングローブ', 'ナイトグローブ', 'ゴーストグローブ', 'フェザーグローブ', 'クリスタルグローブ'] },
  gaunt: { slot: 'hand', kind: 'heavy', mix: armor('heavy', .36, W(.12)), cost: .45, names: ['レザーガントレット', 'ビートルガントレット', 'エメラルドガントレット', 'ミスリルガントレット', 'ウッドガントレット', 'レッドベアガントレット', 'ムーンガントレット', 'ソルジャーガントレット', 'ホワイトガントレット', 'ドラゴンガントレット'] },
  shoes: { slot: 'foot', kind: 'light', mix: armor('light', .36, { agi: ['agi', 1] }), cost: .4, names: ['クロスブーツ', 'ファーブーツ', 'バタフライブーツ', 'フロッグブーツ', 'ハニーブーツ', 'クリムゾンブーツ', 'ナイトブーツ', 'ゴーストブーツ', 'フェザーブーツ', 'クリスタルブーツ'] },
  greave: { slot: 'foot', kind: 'heavy', mix: armor('heavy', .36, { agi: ['agi', .5] }), cost: .45, names: ['レザーグリーブ', 'ビートルグリーブ', 'エメラルドグリーブ', 'ミスリルグリーブ', 'ウッドグリーブ', 'レッドベアグリーブ', 'ムーングリーブ', 'ソルジャーグリーブ', 'ホワイトグリーブ', 'ドラゴングリーブ'] },
};
/** 防具に備わる特性。胴と頭だけに付く。素材の順。[軽装, 重装] */
const GUARD_MARK = [null, null, [['matp', 3], ['vit', 2]], [['res', 10, 'water'], ['res', 10, 'water']], [['tpf', 5], ['regen', 1]], [['res', 14, 'fire'], ['str', 5]], [['agi', 5], ['ward', 18]], [['matp', 6], ['thorn', 24]], [['res', 18, 'light'], ['res', 18, 'light']], [['costp', 5], ['dmgr', 3]]];

/** 装飾品。素材の順に2種ずつ。mix の曲線は、武器と防具と共通 */
const M = (k) => ['might', k], HP = (k) => ['hp', k], TP = (k) => ['tp', k];
const CHARMS = [
  [1, 'ウッドアミュレット', { hp: HP(1) }], [1, 'リーフブレスレット', { tp: TP(1) }],
  [2, 'ファングネックレス', { atk: M(1) }], [2, 'バタフライリング', { mat: M(1) }],
  [3, 'アンバーブレスレット', { hp: HP(.8), tp: TP(.8) }], [3, 'ポーションリング', { mat: M(.7), hp: HP(.6) }],
  [4, 'ロータスピアス', { mat: M(.8), tp: TP(.7) }], [4, 'フェザーアンクレット', { agi: ['agi', 1.3], hp: HP(.5) }],
  [5, 'レッドクローネックレス', { atk: M(1.1) }], [5, 'ハニーポーチ', { hp: HP(.7), mat: M(.7) }],
  [6, 'クローストラップ', { atk: M(.8), agi: ['agi', 1] }], [6, 'ゴールドリボン', { tp: TP(1.1), mat: M(.5) }],
  [7, 'ムーンリング', { mat: M(1.1), tp: TP(.6) }], [7, 'ムーンブレスレット', { hp: HP(.8), def: M(.5), mdf: M(.5) }],
  [8, 'ブラッドブレスレット', { atk: M(.9), hp: HP(.5) }], [8, 'スターリング', { mat: M(.8), mdf: M(.9) }],
  [9, 'ライオンネックレス', { atk: M(1), hp: HP(.5) }], [9, 'ランプリング', { mat: M(1), tp: TP(.6) }],
  [10, 'ハートアミュレット', { hp: HP(.7), atk: M(.6), mat: M(.6), tp: TP(.5) }], [10, 'ドラゴンリング', { atk: M(.8), mat: M(.8), agi: ['agi', .8] }],
];

/**
 * 店に並べるために納品する素材。種類ごと、素材の順（2番目から）。素材が未実装の品は、店には表示しない。
 * 「素材の id:個数」を空白で区切る
 */
const UNLOCK = {
  sword: ['fang:5', 'scythe:5 tusk:3', 'crabshell:5 voltfin:4', 'heartwood:5 silk:4', 'stinger:6 redclaw:1', 'rune:5 moonstone:4', 'oldplate:6 gargstone:4', 'whitebranch:6 sunfeather:4', 'prism:7 hydrahorn:1'],
  mace: ['fang:4 shard:2', 'tusk:6 shell:6', 'crabshell:6 towershell:1', 'heartwood:7', 'digclaw:5 emberskin:4', 'moonstone:5 gargstone:3', 'rune:7 oldplate:4', 'whitebranch:7 ambercrystal:3', 'ambercrystal:6 whitecore:1'],
  staff: ['dust:5', 'spiritnut:5 resin:3', 'jelly:5 mistdrop:4', 'nectar:6 silk:3', 'emberskin:5 crimsonwing:1', 'soulember:6 moonstone:4', 'moonglass:5 shadowcloth:5', 'whitehorn:5 whitebranch:4', 'prism:5 songpetal:6'],
  knife: ['fang:3 herb:3', 'scythe:4 snakeskin:4', 'wing:4 heronquill:4', 'silk:4 copperwing:4', 'stinger:5 legplate:4', 'plume:5 moonstone:3', 'nightfur:5 moonglass:4', 'skyfeather:5 goldhalo:3', 'prism:5 seraphwing:1'],
  bow: ['fang:3 mossfur:3', 'snakeskin:5 tusk:3', 'heronquill:6 reed:4', 'silk:5 heartwood:3', 'copperwing:5 legplate:4', 'plume:6 nightfur:3', 'gargstone:4 crescentfang:1', 'sunfeather:6 whitebranch:4', 'prism:5 flameplume:1'],
  tome: ['mossfur:4 dust:3', 'spiritnut:5 snakeskin:3', 'mistdrop:4 frogskin:4', 'nectar:5 silk:4', 'emberskin:4 copperwing:4', 'soulember:5 plume:4', 'shadowcloth:6 riddlestone:1', 'songpetal:5 goldhalo:4', 'ambercrystal:5 prism:5'],
  twin: ['fang:6', 'scythe:6', 'heronquill:4 crabshell:4', 'silk:5 digclaw:4', 'stinger:5 sandjaw:1', 'nightfur:4 plume:4', 'nightfur:6 moonglass:4', 'skyfeather:5 sunfeather:4', 'prism:6 hydrahorn:1'],
  scythe: ['fang:4 shell:3', 'scythe:7', 'crabshell:4 mistdrop:4', 'heartwood:4 digclaw:4', 'legplate:5 stinger:4', 'shadowcloth:4 reapersickle:1', 'oldplate:5 shadowcloth:5', 'whitehorn:4 skyfeather:4', 'prism:5 seraphwing:1'],
  cloth: ['mossfur:4', 'mossfur:6 dust:6', 'jelly:6 wing:4', 'nectar:6 silk:3', 'silk:6 copperwing:4', 'plume:6 soulember:3', 'shadowcloth:6 soulember:5', 'skyfeather:7 songpetal:4', 'songpetal:7 seraphwing:1'],
  mail: ['shell:5', 'shell:8 shard:6', 'mistscale:1 frogskin:6', 'heartwood:7 sandjaw:1', 'redclaw:1 legplate:5', 'moonstone:6 rune:4', 'rune:8 oldplate:5', 'whitebranch:8 whitehorn:3', 'prism:8 whitecore:1'],
  cap: ['mossfur:2', 'dust:7 spiritnut:3', 'frogskin:5', 'silk:3 copperwing:3', 'nectar:4 stinger:3', 'plume:5 nightfur:2', 'soulember:6 shadowcloth:3', 'skyfeather:5 sunfeather:3', 'goldhalo:6 songpetal:4'],
  helm: ['shard:4', 'shell:7 tusk:3', 'crabshell:5 lotusshell:3', 'heartwood:5 digclaw:3', 'legplate:4 emberskin:3', 'moonstone:4 gargstone:3', 'rune:5 oldplate:4', 'whitebranch:6 ambercrystal:3', 'prism:6 hydrahorn:1'],
  glove: ['mossfur:3', 'snakeskin:4 dust:4', 'jelly:4 reed:3', 'silk:3 nectar:3', 'copperwing:4 stinger:3', 'plume:4 nightfur:2', 'soulember:4 moonglass:3', 'skyfeather:4 songpetal:3', 'goldhalo:4 prism:3'],
  gaunt: ['shell:4', 'tusk:4 shard:4', 'crabshell:4 voltfin:3', 'digclaw:4 heartwood:3', 'emberskin:4 legplate:3', 'gargstone:4 moonstone:2', 'rune:4 oldplate:3', 'whitebranch:4 whitehorn:3', 'prism:5 ambercrystal:3'],
  shoes: ['mossfur:3 fang:2', 'snakeskin:5', 'frogskin:4 wing:3', 'copperwing:3 silk:3', 'emberskin:3 stinger:3', 'nightfur:3 plume:3', 'shadowcloth:4 nightfur:3', 'sunfeather:4 skyfeather:3', 'songpetal:4 prism:3'],
  greave: ['shell:3 fang:2', 'tusk:5', 'lotusshell:3 crabshell:3', 'heartwood:3 digclaw:3', 'legplate:4 stinger:2', 'gargstone:3 rune:3', 'oldplate:4 rune:3', 'whitehorn:3 whitebranch:3', 'prism:4 ambercrystal:4'],
  charm: [null, 'herb:4', 'fang:6', 'dust:4', 'resin:5', 'snakeskin:6 twinfang:1', 'lotus:5 jelly:3', 'crabshell:7', 'redclaw:1 silk:2', 'nectar:7 ore:3', 'stinger:7 amberplate:1', 'goldsilk:1', 'moonstone:6 soulember:3', 'moonheart:1', 'nightfur:6 nightmane:1', 'moonglass:7 riddlestone:1', 'goldmane:1', 'goldhalo:7 goldfruit:4', 'amberheart:1', 'prism:8 hydrahorn:1'],
};
const need = (s) => (s ? Object.fromEntries(s.split(' ').map((x) => x.split(':')).map(([k, n]) => [k, +n])) : undefined);

/**
 * 装備の素体。武器と防具の id は「種類＋素材の順番」（例：sword3 は翡翠の剣）、装飾は charm1〜。
 * kind は、武器の種類（職業の weapon）、または防具の区分（light、heavy、any）。star は等級、rank は素材の順番、mark は備わる特性
 */
export const GEAR = {};
for (const [k, d] of Object.entries(KINDS)) LOOKS.forEach((look, i) => {
  const rank = i + 1, mark = d.slot === 'weapon' ? look.mark?.(d.main) : ['body', 'head'].includes(d.slot) ? GUARD_MARK[i]?.[d.kind === 'light' ? 0 : 1] : null;
  GEAR[k + rank] = { name: d.names?.[i] || `${look.name}${d.name}`, slot: d.slot, kind: d.kind || k, set: k, look: look.id, rank, star: starAt(rank), mix: d.mix, ...statsOf(d.mix, rank), price: Math.round(curve('price', rank) * d.cost / 10) * 10, unlock: need(UNLOCK[k][i - 1]), ...asMark(mark) };
});
CHARMS.forEach(([rank, name, mix], i) => { GEAR[`charm${i + 1}`] = { name, slot: 'acc', kind: 'any', set: 'charm', look: LOOKS[rank - 1].id, rank, star: starAt(rank), mix, ...statsOf(mix, rank), price: Math.round(curve('price', rank) * .7 / 10) * 10, unlock: need(UNLOCK.charm[i]) }; });

/**
 * 変わり種。同じ素材の品とは、性能の配分と特性が異なる。店には並ばず、探索と依頼だけで入手できる。
 * [id, 種類, 素材の順番, 名称, 配分の変更, 特性]
 */
const G = (k) => ['agi', k];
const ODD = [
  ['warden', 'mace', 2, 'エルダーメイス', { ...W(.88), hp: HP(.8) }, ['regen', 1]],
  ['viper', 'knife', 3, 'バイパーダガー', W(.76, .54), ['onhit', 14, 'poison']],
  ['thunderous', 'mace', 4, 'サンダーハンマー', W(.9), ['flat', 18, 'volt']],
  ['wildfire', 'sword', 5, 'フレイムブレード', W(.92, .3), ['flat', 22, 'fire']],
  ['distant', 'staff', 5, 'ストームスタッフ', W(.36, .94), ['elem', 14, 'volt']],
  ['moonrise', 'sword', 7, 'クレセントブレード', { ...W(.94), agi: G(.7) }, ['critd', 26]],
  ['triad', 'staff', 8, 'トリニティスタッフ', { ...W(.34, .9), tp: TP(.5) }, ['pall', 10]],
  ['jadehorn', 'sword', 9, 'ディアホーンソード', { ...W(.95), hp: HP(.4) }, ['solo', 16]],
  ['verdure', 'mail', 4, 'フォレストアーマー', { ...KINDS.mail.mix, hp: HP(.9) }, ['healr', 16]],
  ['pure', 'cap', 3, 'ピュアマスク', { ...KINDS.cap.mix, hp: HP(.5) }, ['ward', 24]],
  ['riches', 'helm', 6, 'ゴールドヘルム', KINDS.helm.mix, ['goldp', 25]],
  ['sage', 'cap', 7, 'セージモノクル', { ...KINDS.cap.mix, mat: M(.5) }, ['skillp', 8]],
  ['hunter', 'charm', 3, 'ハンターファング', { atk: M(.9) }, ['killtp', 2]],
  ['crown', 'charm', 4, 'フォレストクラウン', { atk: M(.5), mat: M(.5), hp: HP(.6) }, ['first', 10]],
  ['unbowed', 'charm', 5, 'ウォリアーバッジ', { hp: HP(.8), def: M(.8) }, ['low', 8]],
  ['stormeye', 'charm', 7, 'サンダーアイ', { mat: M(.9), agi: G(.6) }, ['crit', 5]],
  ['twins', 'charm', 8, 'ツインアミュレット', { tp: TP(1), mat: M(.5), atk: M(.5) }, ['costp', 5]],
  ['mane', 'charm', 9, 'ライオンテイル', { atk: M(.9), agi: G(.9) }, ['rush', 20]],
  ['rebirth', 'charm', 10, 'フェニックスクリスタル', { hp: HP(1.3), mdf: M(.5) }, ['regen', 2]],
];
for (const [id, set, rank, name, mix, mark] of ODD) {
  const d = KINDS[set] || { slot: 'acc', kind: 'any', cost: .7 };
  GEAR[id] = { name, slot: d.slot, kind: d.kind || set, set, look: LOOKS[rank - 1].id, rank, star: starAt(rank), mix, ...statsOf(mix, rank), price: Math.round(curve('price', rank) * d.cost * 1.15 / 10) * 10, odd: true, ...asMark(mark) };
}
