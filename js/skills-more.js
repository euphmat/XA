// アーチャー、サモナー、双剣士、リーパーのスキルとスキルツリー。項目の意味は skills.js の冒頭を参照
import { lv } from './skill-kit.js';

const hit = (type) => (job, name, target, elem, max, power, cost, desc, o = {}) => ({ job, name, type, target, elem, max, power: lv(...power), cost: lv(...cost), ...o, desc });
const P = hit('phys'), M = hit('magic');
const own = (job, name, max, o, desc) => ({ job, name, type: 'passive', max, ...o, desc });
const aid = (job, name, type, target, max, cost, o, desc) => ({ job, name, type, target, max, cost: lv(...cost), ...o, desc });
/** 召喚。呼び出した直後の行動と、とどまっている間の毎ターンの行動の両方を表す。spirit は spirits.js の id */
const call = (name, target, elem, max, power, cost, turns, o, desc) => ({ job: 'summoner', name, type: 'summon', target, elem, max, power: lv(...power), cost: lv(...cost), turns, ...o, desc });

export const MORE = {
  /* ==== アーチャー ==== */
  fletch: own('archer', 'ボウマスタリー', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増えます。'),
  eagle: own('archer', 'ホークアイ', 5, { fx: { crit: lv(4, 3) } }, 'クリティカル率が上がります。'),
  windstep: own('archer', 'ライトステップ', 5, { fx: { agip: lv(4, 3), evade: lv(2, 1) }, req: { fletch: 3 } }, 'スピードと回避率が上がります。'),
  quiver: own('archer', 'TPセーブ', 5, { fx: { costp: lv(4, 3) }, req: { eagle: 3 } }, 'スキルで消費するTPを減らします。'),
  // 狙撃：1体への一撃と会心
  aimshot: P('archer', 'エイムショット', 'foe', 'stab', 5, [1.65, .17], [4, .75], '狙いを定め、敵1体に突きダメージを与えます。クリティカルが出やすくなります。', { crit: 15 }),
  pierceshot: P('archer', 'ピアスアロー', 'foe', 'stab', 5, [1.5, .15], [6, .75], '敵1体に突きダメージを与えます。敵の防御力の6割を無視します。', { pierce: .6, req: { aimshot: 2 } }),
  precision: own('archer', 'ウィークポイント', 5, { fx: { weakp: lv(8, 5) }, req: { aimshot: 1 } }, '敵の弱点を突いたときに与えるダメージが増えます。'),
  markprey: aid('archer', 'ロックオン', 'debuff', 'foe', 5, [6, .5], { weaken: { mark: lv(15, 4), aegis: lv(1.15, .03) }, turns: 4, req: { pierceshot: 2 } }, '敵1体を標的に定め、防御力を下げます。標的への攻撃は、クリティカルが出やすくなります。'),
  steady: own('archer', 'シャープシューター', 5, { fx: { critd: lv(12, 7) }, req: { precision: 2 } }, 'クリティカルのダメージが増えます。'),
  legshot: P('archer', 'レッグショット', 'foe', 'stab', 5, [1.8, .18], [10, 1], '足を射抜き、敵1体に突きダメージを与えます。さらに、スピードを下げます。', { weaken: { haste: lv(.7, -.03) }, turns: 3, req: { markprey: 1 } }),
  snipe: P('archer', 'スナイプアロー', 'foe', 'stab', 5, [3, .26], [16, 1.5], '急所を射抜き、敵1体に大きな突きダメージを与えます。攻撃は外れず、クリティカルが出やすくなります。', { sure: true, crit: 40, req: { markprey: 2, steady: 2 } }),
  holdbreath: aid('archer', 'ホールドブレス', 'buff', 'self', 3, [9, 1], { mods: { charge: lv(2.2, .25), crit: lv(25, 10) }, turns: 3, req: { legshot: 2 } }, '次に行う物理攻撃の威力を、大きく高めます。さらに、クリティカル率を上げます。'),
  starshot: P('archer', 'シューティングスター', 'foe', 'stab', 3, [5.6, .75], [32, 4], '流星と化した矢を放ち、敵1体に特大の突きダメージを与えます。敵の防御力の半分を無視し、攻撃は外れません。', { pierce: .5, crit: 30, sure: true, req: { snipe: 3 } }),
  horizon: P('archer', 'ゾディアックアロー', 'foe', 'light', 3, [8.8, 1.1], [58, 6], '星座の弓を引き絞り、敵1体に特大の光ダメージを与えます。防御力を無視し、必ずクリティカルになります。', { pierce: 1, crit: 100, sure: true, req: { starshot: 2, holdbreath: 2 } }),
  // 魔弾：属性を宿した矢
  firearrow: P('archer', 'ファイアアロー', 'foe', 'fire', 5, [1.5, .16], [5, .75], '敵1体に炎ダメージを与えます。一定確率でやけどにします。', { ail: { burn: lv(.35, .06) } }),
  icearrow: P('archer', 'アイスアロー', 'foe', 'ice', 5, [1.45, .15], [6, .75], '敵1体に氷ダメージを与えます。一定確率で凍結させます。', { ail: { freeze: lv(.35, .06) }, req: { firearrow: 2 } }),
  voltarrow: P('archer', 'サンダーアロー', 'foes', 'volt', 5, [.82, .09], [8, 1], '空へ放った矢が雷を呼び、敵全体に雷ダメージを与えます。一定確率でマヒさせます。', { ail: { stun: lv(.15, .04) }, req: { firearrow: 1 } }),
  windarrow: P('archer', 'ウィンドアロー', 'foes', 'wind', 5, [1.15, .12], [12, 1], '風をまとった矢が敵全体を貫き、風ダメージを与えます。一定確率で出血させます。', { ail: { bleed: lv(.3, .05) }, req: { icearrow: 2 } }),
  elemlore: own('archer', 'エレメントパワー', 5, { fx: { pall: lv(8, 5) }, req: { voltarrow: 2 } }, '炎や氷など、魔法系の属性（斬、突、打以外）で与えるダメージが増えます。'),
  lightarrow: P('archer', 'ホーリーアロー', 'foe', 'light', 5, [2, .2], [11, 1], '敵1体に光ダメージを与えます。一定確率で暗闇にします。強敵とボスには威力が1.4倍になります。', { ail: { blind: lv(.4, .06) }, giant: 1.4, req: { windarrow: 1 } }),
  sevenarrow: P('archer', 'レインボーアロー', 'foes', 'light', 5, [.86, .08], [18, 1.5], '属性の異なる矢を続けて放ち、ランダムな敵に合計6回ダメージを与えます。', { hits: 6, scatter: true, elems: ['fire', 'ice', 'volt', 'water', 'wind', 'light'], req: { windarrow: 2, elemlore: 2 } }),
  runebow: aid('archer', 'ルーンエンチャント', 'buff', 'self', 3, [12, 1], { elem: 'light', imbue: 'light', mods: { enchant: lv(.35, .08), might: lv(1.2, .05) }, turns: 5, req: { lightarrow: 2 } }, '自分の攻撃力を上げ、物理攻撃に光の追加ダメージをつけます。'),
  elemstorm: P('archer', 'エレメントストーム', 'foes', 'volt', 3, [1.05, .14], [33, 4], '炎、氷、雷の矢を嵐のように降らせ、敵全体に3つの属性のダメージを1回ずつ与えます。', { hits: 3, elems: ['fire', 'ice', 'volt'], ail: { burn: lv(.3, .08), freeze: lv(.3, .08) }, req: { sevenarrow: 3 } }),
  rainbow: P('archer', 'プリズムアロー', 'foes', 'light', 3, [.82, .1], [60, 6], '虹を束ねた矢を放ち、敵全体に7つの属性のダメージを1回ずつ与えます。弱点の属性が含まれるため、多くの敵に有効です。', { hits: 7, elems: ['fire', 'earth', 'volt', 'wind', 'water', 'ice', 'light'], req: { elemstorm: 2, runebow: 2 } }),
  // 狩猟：連射と罠
  doubleshot: P('archer', 'ダブルショット', 'foe', 'stab', 5, [.85, .09], [5, .75], '敵1体に突きダメージを2回与えます。', { hits: 2 }),
  arrowrain: P('archer', 'アローレイン', 'foes', 'stab', 5, [.9, .1], [8, 1], '空から矢を降らせ、敵全体に突きダメージを与えます。', { req: { doubleshot: 2 } }),
  forage: own('archer', 'ハンティング', 5, { fx: { killtp: lv(2, 1), mf: lv(6, 4) }, req: { doubleshot: 1 } }, '敵を倒すたびにTPを回復します。さらに、良い装備を発見しやすくなります。'),
  snare: aid('archer', 'スネアトラップ', 'trap', 'self', 5, [7, .75], { elem: 'stab', power: lv(1.9, .2), ail: { stun: lv(.6, .07) }, req: { arrowrain: 2 } }, 'ワナを仕掛けます。次に行動する敵1体に突きダメージを与え、高確率でマヒさせて行動を阻止します。'),
  venomtrap: aid('archer', 'ポイズントラップ', 'trap', 'foes', 5, [9, 1], { elem: 'earth', power: lv(1, .1), ail: { poison: lv(.7, .06) }, weaken: { haste: lv(.75, -.03) }, turns: 3, req: { forage: 2 } }, 'ワナを仕掛けます。次に敵が行動するときに、敵全体に地属性ダメージを与えます。さらに、高確率で毒にし、スピードを下げます。'),
  scattershot: P('archer', 'ラピッドショット', 'foes', 'stab', 5, [.72, .07], [12, 1], 'ランダムな敵に突きダメージを合計5回与えます。', { hits: 5, scatter: true, req: { snare: 1 } }),
  falcon: P('archer', 'ファルコンダイブ', 'foe', 'wind', 5, [1.35, .13], [15, 1.5], '鷹を放ち、敵1体に風ダメージを2回与えます。出血の敵には威力が1.4倍になります。', { hits: 2, versus: { ail: 'bleed', mul: 1.4 }, ail: { bleed: lv(.4, .06) }, req: { snare: 2, venomtrap: 2 } }),
  blastrap: aid('archer', 'ブラストトラップ', 'trap', 'foes', 5, [17, 1.5], { elem: 'fire', power: lv(2.5, .25), ail: { burn: lv(.5, .06) }, req: { scattershot: 2 } }, 'ワナを仕掛けます。次に敵が行動するときに爆発し、敵全体に大きな炎ダメージを与えます。一定確率でやけどにします。'),
  arrowstorm: P('archer', 'サウザンドアロー', 'foes', 'stab', 3, [.72, .09], [32, 4], '空を覆うほどの矢を放ち、敵全体に突きダメージを5回ずつ与えます。', { hits: 5, req: { falcon: 3 } }),
  wildhunt: P('archer', 'ワイルドハント', 'foes', 'wind', 3, [1.12, .15], [58, 6], '霊の狩猟団を率いて駆け抜け、敵全体に風ダメージを5回ずつ与えます。使った後は、味方全員のスピードが上がります。', { hits: 5, ail: { bleed: lv(.4, .1) }, rouse: { haste: 1.3 }, span: 3, req: { arrowstorm: 2, blastrap: 2 } }),

  /* ==== サモナー ==== */
  pact: own('summoner', 'サモンマスタリー', 5, { value: lv(.05, .04) }, '魔法と召喚獣が与えるダメージが増えます。'),
  attune: own('summoner', 'スピリットアップ', 5, { fx: { tpp: lv(5, 4) } }, '最大TPが上がります。'),
  resonance: own('summoner', 'レゾナンス', 5, { value: lv(.08, .05), req: { pact: 3 } }, '召喚獣がいる間、自分の魔法の威力が上がります。'),
  soulguard: own('summoner', 'ソウルガード', 5, { value: lv(.05, .03), req: { attune: 3 } }, '召喚獣がいる間、味方全員が受けるダメージを減らします。'),
  // 精霊：四大の精霊
  salamander: call('サラマンダー', 'foe', 'fire', 5, [1.3, .15], [9, 1], 4, { spirit: 'spirit.salamander', ail: { burn: lv(.3, .05) } }, '火の精霊サラマンダーを召喚し、敵1体に炎ダメージを与えます。4ターンの間、自動で攻撃を続けます。'),
  undine: call('ウンディーネ', 'foe', 'water', 5, [1, .11], [10, 1], 4, { spirit: 'spirit.undine', tend: lv(.32, .05), ail: { wet: lv(.5, .07) }, req: { salamander: 2 } }, '水の精霊ウンディーネを召喚し、敵1体に水ダメージを与え、味方全員のHPを回復します。4ターンの間、行動を続けます。'),
  sylph: call('シルフ', 'foes', 'wind', 5, [.7, .08], [10, 1], 4, { spirit: 'spirit.sylph', mods: { haste: lv(1.12, .03) }, span: 2, req: { salamander: 1 } }, '風の精霊シルフを召喚し、敵全体に風ダメージを与え、味方全員のスピードを上げます。4ターンの間、行動を続けます。'),
  gnome: call('ノーム', 'foe', 'earth', 5, [1.7, .17], [14, 1.25], 4, { spirit: 'spirit.gnome', mods: { aegis: lv(.9, -.02) }, span: 2, req: { undine: 2 } }, '地の精霊ノームを召喚し、敵1体に地属性ダメージを与え、味方全員の防御力を上げます。4ターンの間、行動を続けます。'),
  spiritlore: own('summoner', 'スピリットマスタリー', 5, { fx: { pfire: lv(6, 4), pwater: lv(6, 4), pwind: lv(6, 4), pearth: lv(6, 4) }, req: { sylph: 2 } }, '炎、水、風、地の属性で与えるダメージが増えます。'),
  command: aid('summoner', 'サモンオーダー', 'command', 'self', 5, [12, 1], { boost: lv(1.2, .08), req: { gnome: 1 } }, '場にいる召喚獣が、威力を高めた攻撃をすぐに行います。'),
  fusion: M('summoner', 'フュージョン', 'foe', 'fire', 5, [.88, .09], [22, 2], '四大の力を束ね、敵1体に炎、水、風、地のダメージを1回ずつ与えます。場にいる召喚獣1体につき、威力が25%上がります。', { hits: 4, elems: ['fire', 'water', 'wind', 'earth'], perspirit: .25, req: { gnome: 2, spiritlore: 2 } }),
  twinpact: own('summoner', 'ダブルサモン', 1, { value: lv(2, 0), req: { command: 2 } }, '召喚獣を、同時に2体まで召喚できるようになります。'),
  elementalking: M('summoner', 'スピリットキング', 'foes', 'fire', 3, [.95, .13], [46, 6], '精霊王を招き、敵全体に炎、水、風、地のダメージを1回ずつ与えます。場にいる召喚獣1体につき、威力が15%上がります。', { hits: 4, elems: ['fire', 'water', 'wind', 'earth'], perspirit: .15, req: { fusion: 3 } }),
  gaia: M('summoner', 'ビッグバン', 'foes', 'earth', 3, [1.6, .2], [84, 9], '世界の始まりの力を解き放ち、敵全体に地、水、炎、風の特大のダメージを1回ずつ与えます。使った後は、味方全員のHPがターンごとに回復します。', { hits: 4, elems: ['earth', 'water', 'fire', 'wind'], rouse: { regen: .08 }, span: 4, req: { elementalking: 2, twinpact: 1 } }),
  // 幻獣：獣と竜
  carbuncle: call('カーバンクル', 'allies', undefined, 5, [.4, .06], [10, 1], 4, { spirit: 'spirit.carbuncle', mods: { aegis: lv(.88, -.02) }, span: 2, cure: true }, '宝石の獣カーバンクルを召喚し、味方全員のHPと状態異常を回復し、防御力を上げます。4ターンの間、行動を続けます。'),
  fenrir: call('フェンリル', 'foe', 'ice', 5, [.72, .08], [11, 1], 4, { spirit: 'spirit.fenrir', hits: 2, ail: { freeze: lv(.15, .03) }, req: { carbuncle: 2 } }, '魔狼フェンリルを召喚し、敵1体に氷ダメージを2回与えます。4ターンの間、自動で攻撃を続けます。'),
  beastlore: own('summoner', 'ビーストマスタリー', 5, { value: lv(.08, .06), req: { carbuncle: 1 } }, '召喚獣の攻撃と回復の効果が上がります。'),
  griffon: call('グリフォン', 'foes', 'volt', 5, [.95, .1], [16, 1.25], 4, { spirit: 'spirit.griffon', ail: { stun: lv(.12, .03) }, req: { fenrir: 2 } }, 'グリフォンを召喚し、敵全体に雷ダメージを与えます。4ターンの間、自動で攻撃を続けます。'),
  beastheart: aid('summoner', 'ビーストハート', 'buff', 'allies', 5, [13, 1], { mods: { might: lv(1.14, .03), crit: lv(10, 3) }, turns: 4, req: { beastlore: 2 } }, '味方全員の攻撃力とクリティカル率を上げます。'),
  stampede: M('summoner', 'スタンピード', 'foes', 'earth', 5, [.74, .07], [18, 1.5], '幻獣の群れが駆け抜け、ランダムな敵に地属性ダメージを合計6回与えます。', { hits: 6, scatter: true, req: { griffon: 1 } }),
  behemoth: call('ベヒーモス', 'foe', 'dark', 5, [2.5, .24], [26, 2], 4, { spirit: 'spirit.behemoth', weaken: { aegis: lv(1.15, .03) }, wane: 3, req: { griffon: 2, beastheart: 2 } }, '巨大な獣ベヒーモスを召喚し、敵1体に大きな闇ダメージを与え、防御力を下げます。4ターンの間、自動で攻撃を続けます。'),
  release: M('summoner', 'ソウルリリース', 'foes', 'light', 5, [2, .2], [15, 1.5], '場にいるすべての召喚獣を光に変え、敵全体に大きな光ダメージを与えます。2体を変えた場合は、威力が1.8倍になります。', { release: true, req: { stampede: 2 } }),
  leviathan: M('summoner', 'リヴァイアサン', 'foes', 'water', 3, [3.3, .45], [46, 6], '海のドラゴン、リヴァイアサンが大津波を起こし、敵全体に特大の水ダメージを与えます。敵をずぶ濡れにします。', { ail: { wet: lv(.9, .05) }, req: { behemoth: 3 } }),
  bahamut: call('バハムート', 'foes', 'fire', 3, [4.6, .55], [88, 9], 3, { spirit: 'spirit.bahamut', linger: .4, pierce: .5, req: { leviathan: 2, release: 2 } }, 'ドラゴンの王バハムートを召喚し、敵全体に特大の炎ダメージを与えます。敵の魔法防御力の半分を無視します。3ターンの間、自動で攻撃を続けます。'),
  // 天冥：光と闇
  lightorb: M('summoner', 'ライトオーブ', 'foe', 'light', 5, [1.6, .19], [5, .9], '光の霊を放ち、敵1体に光ダメージを与えます。'),
  shadowbind: M('summoner', 'シャドウバインド', 'foe', 'dark', 5, [1.35, .15], [8, 1], '影の手で捕らえ、敵1体に闇ダメージを与えます。さらに、スピードを下げます。', { weaken: { haste: lv(.75, -.03) }, turns: 3, req: { lightorb: 2 } }),
  duallore: own('summoner', 'カオスマスタリー', 5, { fx: { plight: lv(8, 5), pdark: lv(8, 5) }, req: { lightorb: 1 } }, '光属性と闇属性で与えるダメージが増えます。'),
  angel: call('エンジェル', 'allies', 'light', 5, [.72, .09], [16, 1.25], 4, { spirit: 'spirit.angel', smite: lv(.8, .09), req: { shadowbind: 2 } }, '天使を召喚し、味方全員のHPを回復し、敵1体に光ダメージを与えます。4ターンの間、行動を続けます。'),
  imp: call('デビル', 'foe', 'dark', 5, [1.35, .14], [13, 1.25], 4, { spirit: 'spirit.imp', ail: { curse: lv(.4, .06) }, drain: lv(.2, .04), req: { duallore: 2 } }, '悪魔を召喚し、敵1体に闇ダメージを与え、その一部で味方全員のHPを回復します。4ターンの間、行動を続けます。'),
  eclipse: M('summoner', 'エクリプス', 'foes', 'dark', 5, [1.5, .15], [18, 1.5], '黒い太陽を浮かべ、敵全体に闇ダメージを与えます。一定確率で暗闇にします。', { ail: { blind: lv(.4, .06) }, req: { angel: 1 } }),
  seraph: M('summoner', 'ホーリーランス', 'foe', 'light', 5, [3.2, .32], [26, 2], '天から聖なる槍を降ろし、敵1体に大きな光ダメージを与えます。暗闇の敵には威力が1.4倍になります。', { versus: { ail: 'blind', mul: 1.4 }, req: { angel: 2, imp: 2 } }),
  abyss: M('summoner', 'アビスゲート', 'foes', 'dark', 5, [2.1, .21], [25, 2], '地獄へ続く門を開き、敵全体に大きな闇ダメージを与えます。呪いの敵には威力が1.4倍になります。', { versus: { ail: 'curse', mul: 1.4 }, req: { eclipse: 2 } }),
  valkyrie: M('summoner', 'ヴァルキリー', 'foes', 'light', 3, [1.12, .15], [46, 6], 'ヴァルキリーの軍団が舞い降り、敵全体に光ダメージを3回ずつ与えます。使った後は、味方全員の攻撃力が上がります。', { hits: 3, rouse: { might: 1.25 }, span: 3, req: { seraph: 3 } }),
  armageddon: M('summoner', 'アルマゲドン', 'foes', 'light', 3, [3, .38], [86, 9], '光と闇を衝突させ、敵全体に光と闇の特大のダメージを1回ずつ与えます。敵の魔法防御力の半分を無視します。', { hits: 2, elems: ['light', 'dark'], pierce: .5, req: { valkyrie: 2, abyss: 2 } }),

  /* ==== 双剣士 ==== */
  ambi: own('dual', 'ツインマスタリー', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増えます。'),
  nimble: own('dual', 'クイックムーブ', 5, { fx: { agip: lv(5, 3) } }, 'スピードが上がり、行動の順番が早まります。'),
  flurry: own('dual', 'ダブルアタック', 5, { value: lv(.15, .07), req: { ambi: 3 } }, '通常攻撃の後、一定確率で追加の攻撃を行います。'),
  feint: own('dual', 'フェイント', 5, { fx: { evade: lv(4, 2) }, req: { nimble: 3 } }, '敵の物理攻撃を回避する確率が上がります。'),
  // 乱舞：手数と会心
  crossslash: P('dual', 'クロススラッシュ', 'foe', 'cut', 5, [.88, .09], [4, .75], '左右の剣を交差させ、敵1体に斬撃ダメージを2回与えます。', { hits: 2 }),
  bladedance: P('dual', 'ソードダンス', 'foes', 'cut', 5, [.6, .06], [7, 1], '舞うように斬り、ランダムな敵に斬撃ダメージを合計4回与えます。', { hits: 4, scatter: true, req: { crossslash: 2 } }),
  keenedge: own('dual', 'シャープエッジ', 5, { fx: { crit: lv(3, 2), critd: lv(6, 4) }, req: { crossslash: 1 } }, 'クリティカル率と、クリティカルのダメージが増えます。'),
  whirldance: P('dual', 'ブレードワルツ', 'foes', 'cut', 5, [.62, .07], [11, 1], '回転しながら駆け抜け、敵全体に斬撃ダメージを2回ずつ与えます。', { hits: 2, req: { bladedance: 2 } }),
  afterblade: own('dual', 'リピートエッジ', 5, { fx: { double: lv(8, 4) }, req: { keenedge: 2 } }, '一定確率で、通常攻撃をもう一度行います。'),
  crescendo: aid('dual', 'クレッシェンド', 'buff', 'self', 3, [9, 1], { mods: { might: lv(1.25, .06), crit: lv(15, 5) }, turns: 4, req: { whirldance: 1 } }, '自分の攻撃力とクリティカル率を上げます。'),
  hundred: P('dual', 'ブロッサムダンス', 'foe', 'cut', 5, [.5, .045], [17, 1.5], '花びらが舞う中で斬り続け、敵1体に斬撃ダメージを8回与えます。', { hits: 8, req: { whirldance: 2, afterblade: 2 } }),
  frenzy: own('dual', 'ボルテージアップ', 5, { fx: { ramp: lv(2, 1.2) }, req: { crescendo: 2 } }, 'ターンが進むごとに、与えるダメージが増えます。5ターン目まで増え続けます。'),
  thousand: P('dual', 'サウザンドエッジ', 'foes', 'cut', 3, [.66, .09], [32, 4], '無数の刃と化して舞い、敵全体に斬撃ダメージを5回ずつ与えます。', { hits: 5, req: { hundred: 3 } }),
  infinity: P('dual', 'インフィニティエッジ', 'foe', 'cut', 3, [.62, .08], [58, 6], '終わりのない連撃を浴びせ、敵1体に斬撃ダメージを16回与えます。敵の防御力の半分を無視します。', { hits: 16, pierce: .5, req: { thousand: 2, frenzy: 2 } }),
  // 旋風：速さと回避
  gustslash: P('dual', 'ウィンドスラッシュ', 'foe', 'wind', 5, [1.55, .16], [5, .75], '風のように駆け抜け、敵1体に風ダメージを与えます。'),
  airdance: aid('dual', 'エアステップ', 'buff', 'self', 5, [6, .5], { mods: { evade: lv(.3, .05), haste: lv(1.2, .04) }, turns: 4, req: { gustslash: 2 } }, '自分の回避率とスピードを上げます。'),
  windwalk: own('dual', 'ウィンドフォース', 5, { fx: { pwind: lv(8, 5) }, req: { gustslash: 1 } }, '風属性で与えるダメージが増えます。'),
  cyclone: P('dual', 'サイクロン', 'foes', 'wind', 5, [1.12, .12], [11, 1], 'つむじ風を起こし、敵全体に風ダメージを与えます。一定確率で出血させます。', { ail: { bleed: lv(.3, .05) }, req: { airdance: 1 } }),
  counterstep: own('dual', 'カウンターステップ', 5, { value: lv(.4, .12), req: { windwalk: 2 } }, '敵の攻撃を回避すると、一定確率で反撃します。'),
  skyfall: P('dual', 'スカイダイブ', 'foe', 'wind', 5, [2.1, .2], [13, 1], '空高く跳躍して斬り下ろし、敵1体に風ダメージを与えます。クリティカルが出やすくなります。', { crit: 25, req: { cyclone: 1 } }),
  mirage: aid('dual', 'ミラージュ', 'buff', 'self', 3, [16, 1], { mods: { veil: (n) => (n > 2 ? 2 : 1), might: lv(1.2, .05) }, turns: 4, req: { cyclone: 2, counterstep: 2 } }, '分身を生み出し、自分への攻撃を完全に防ぎます。さらに、攻撃力を上げます。'),
  galeforce: P('dual', 'ハリケーン', 'foes', 'wind', 5, [.92, .09], [18, 1.5], '激しい風で包み、敵全体に風ダメージを2回ずつ与えます。さらに、スピードを下げます。', { hits: 2, weaken: { haste: lv(.75, -.03) }, turns: 3, req: { skyfall: 2 } }),
  tornado: P('dual', 'ツイントルネード', 'foes', 'wind', 3, [1.5, .2], [33, 4], '2つの竜巻を呼び、敵全体に特大の風ダメージを2回ずつ与えます。', { hits: 2, req: { mirage: 2 } }),
  zephyr: P('dual', 'ゼファー', 'foes', 'wind', 3, [.88, .12], [58, 6], '風そのものとなって駆け巡り、敵全体に風ダメージを6回ずつ与えます。使った後は、自分のスピードと回避率が大きく上がります。', { hits: 6, self: { haste: 1.4, evade: .35 }, span: 3, req: { tornado: 2, galeforce: 2 } }),
  // 血華：裂傷と吸血
  gashcut: P('dual', 'ブラッドエッジ', 'foe', 'cut', 5, [1.3, .13], [5, .75], '敵1体に斬撃ダメージを与えます。高確率で出血させます。', { ail: { bleed: lv(.6, .07) } }),
  bloodmist: P('dual', 'ブラッドミスト', 'foes', 'cut', 5, [.78, .08], [9, 1], '敵全体に斬撃ダメージを与えます。一定確率で出血させます。', { ail: { bleed: lv(.4, .06) }, req: { gashcut: 2 } }),
  bloodscent: own('dual', 'ブラッドハンター', 5, { fx: { vbleed: lv(10, 6) }, req: { gashcut: 1 } }, '出血の敵に与えるダメージが増えます。'),
  leechblade: P('dual', 'ドレインエッジ', 'foe', 'cut', 5, [.88, .09], [10, 1], '敵1体に斬撃ダメージを2回与えます。与えたダメージの一部で、自分のHPを回復します。', { hits: 2, leech: lv(.25, .04), req: { bloodmist: 2 } }),
  hemorrhage: own('dual', 'ディープカット', 5, { fx: { bleedmul: lv(25, 15) }, req: { bloodscent: 2 } }, '自分が与えた出血のダメージが、大きく増えます。'),
  nightfang: P('dual', 'ナイトファング', 'foe', 'dark', 5, [.72, .07], [12, 1], '闇にまぎれて襲いかかり、敵1体に闇ダメージを3回与えます。一定確率で暗闇にします。', { hits: 3, ail: { blind: lv(.18, .03) }, req: { leechblade: 1 } }),
  bloodrose: P('dual', 'ブラッドローズ', 'foe', 'cut', 5, [2.1, .19], [16, 1.5], '敵1体に、大きな斬撃ダメージを与えます。出血の敵には、出血を消す代わりに威力が2倍になります。', { versus: { ail: 'bleed', mul: 2 }, consume: true, req: { leechblade: 2, hemorrhage: 2 } }),
  bloodpact: own('dual', 'ヴァンパイア', 5, { fx: { leech: lv(1.5, .7) }, req: { nightfang: 2 } }, '与えたダメージの一部で、自分のHPを回復します。'),
  crimsonmoon: P('dual', 'クリムゾンムーン', 'foes', 'cut', 3, [1.35, .18], [32, 4], '紅い月の下で斬り裂き、敵全体に斬撃ダメージを2回ずつ与えます。出血の敵には威力が1.4倍になります。', { hits: 2, versus: { ail: 'bleed', mul: 1.4 }, ail: { bleed: lv(.6, .1) }, req: { bloodrose: 3 } }),
  asura: P('dual', 'アシュラ', 'foes', 'dark', 3, [.85, .11], [58, 6], '修羅と化して斬り続け、敵全体に闇ダメージを6回ずつ与えます。与えたダメージの一部で、自分のHPを回復します。', { hits: 6, versus: { ail: 'bleed', mul: 1.3 }, leech: lv(.06, .02), req: { crimsonmoon: 2, bloodpact: 2 } }),

  /* ==== リーパー ==== */
  scythelore: own('reaper', 'サイスマスタリー', 5, { value: lv(.05, .04) }, '物理攻撃で与えるダメージが増えます。'),
  graveborn: own('reaper', 'タフボディ', 5, { fx: { hpp: lv(4, 3) } }, '最大HPが上がります。'),
  soulharvest: own('reaper', 'ソウルハーベスト', 5, { fx: { killtp: lv(2, 1), killhp: lv(4, 2) }, req: { scythelore: 3 } }, '敵を倒すたびに、自分のHPとTPを回復します。'),
  deathtouch: own('reaper', 'デスオーラ', 5, { fx: { pdark: lv(6, 4), pcut: lv(4, 2) }, req: { graveborn: 3 } }, '闇属性と斬属性で与えるダメージが増えます。'),
  // 断罪：弱った敵へのとどめ
  reap: P('reaper', 'リーパーエッジ', 'foe', 'cut', 5, [1.6, .16], [4, .75], '敵1体に斬撃ダメージを与えます。HPが4割以下の敵には威力が1.6倍になります。', { execute: { at: .4, mul: 1.6 } }),
  crescentcut: P('reaper', 'クレセントムーン', 'foes', 'cut', 5, [.95, .1], [8, 1], '大鎌を大きく振り抜き、敵全体に斬撃ダメージを与えます。', { req: { reap: 2 } }),
  coldeye: own('reaper', 'デスアイ', 5, { fx: { finish: lv(10, 6) }, req: { reap: 1 } }, 'HPが半分以下の敵に与えるダメージが増えます。'),
  guillotine: P('reaper', 'ギロチン', 'foe', 'cut', 5, [2.1, .21], [11, 1], '頭上から刃を落とし、敵1体に斬撃ダメージを与えます。HPが4割以下の敵には威力が1.6倍になります。', { execute: { at: .4, mul: 1.6 }, crit: 15, req: { crescentcut: 2 } }),
  nemesis: own('reaper', 'ボスキラー', 5, { fx: { boss: lv(8, 5) }, req: { coldeye: 2 } }, '強敵とボスに与えるダメージが増えます。'),
  gravedigger: P('reaper', 'グレイブストーン', 'foe', 'earth', 5, [1.9, .19], [11, 1], '地面から墓標を突き上げ、敵1体に地属性ダメージを与えます。さらに、攻撃力を下げます。', { weaken: { might: lv(.85, -.03) }, turns: 3, req: { guillotine: 1 } }),
  soulsever: P('reaper', 'ソウルスラッシュ', 'foe', 'dark', 5, [2.6, .24], [16, 1.5], '魂を直接斬り裂き、敵1体に大きな闇ダメージを与えます。防御力を無視します。', { pierce: 1, req: { guillotine: 2, nemesis: 2 } }),
  verdict: aid('reaper', 'デスカウント', 'debuff', 'foe', 3, [20, -2], { elem: 'dark', ail: { doom: lv(.8, .1) }, req: { gravedigger: 2 } }, '敵1体に死を宣告します。3ターン後に、敵は倒れます。強敵とボスには、代わりに特大の闇ダメージを与えます。'),
  execution: P('reaper', 'デスブリンガー', 'foe', 'cut', 3, [5.2, .7], [32, 4], '巨大な鎌を振り下ろし、敵1体に特大の斬撃ダメージを与えます。HPが4割以下の敵には威力が1.8倍になります。', { execute: { at: .4, mul: 1.8 }, req: { soulsever: 3 } }),
  apocalypse: P('reaper', 'グリムリーパー', 'foes', 'dark', 3, [4.4, .55], [60, 6], '死神を招き、敵全体に特大の闇ダメージを与えます。HPが4割以下の敵には威力が1.8倍になります。', { execute: { at: .4, mul: 1.8 }, pierce: .5, req: { execution: 2, verdict: 1 } }),
  // 呪詛：呪いと弱体
  hex: P('reaper', 'カースバインド', 'foe', 'dark', 5, [1.4, .14], [5, .75], '敵1体に闇ダメージを与えます。高確率で呪いにします。', { ail: { curse: lv(.6, .07) } }),
  terror: aid('reaper', 'テラーウェーブ', 'debuff', 'foes', 5, [9, 1], { elem: 'dark', weaken: { might: lv(.85, -.025), haste: lv(.9, -.03) }, turns: 4, req: { hex: 2 } }, '敵全体の攻撃力とスピードを下げます。'),
  malice: own('reaper', 'カースマスタリー', 5, { fx: { cursemul: lv(25, 15), vcurse: lv(6, 4) }, req: { hex: 1 } }, '自分が与えた呪いのダメージと、呪いの敵に与えるダメージが増えます。'),
  soulrot: P('reaper', 'ソウルポイズン', 'foe', 'dark', 5, [1.6, .16], [10, 1], '敵1体に闇ダメージを与えます。さらに、防御力を下げ、一定確率で毒にします。', { weaken: { aegis: lv(1.22, .03) }, turns: 3, ail: { poison: lv(.5, .07) }, req: { terror: 2 } }),
  misery: own('reaper', 'ペインチェイン', 5, { fx: { perail: lv(5, 3) }, req: { malice: 2 } }, '敵の状態異常が多いほど、与えるダメージが増えます。'),
  phantom: P('reaper', 'ゴーストハンド', 'foes', 'dark', 5, [1.15, .12], [13, 1], '地面から亡霊の手を呼び、敵全体に闇ダメージを与えます。一定確率でマヒさせます。', { ail: { stun: lv(.2, .04) }, req: { soulrot: 1 } }),
  requiem: P('reaper', 'レクイエム', 'foes', 'dark', 5, [1.35, .14], [19, 1.5], '死者の歌を響かせ、敵全体に闇ダメージを与えます。敵の状態異常が多いほど、威力が上がります。', { perail: lv(.35, .05), req: { soulrot: 2, misery: 2 } }),
  veilnight: aid('reaper', 'ナイトベール', 'debuff', 'foes', 5, [18, 1.5], { elem: 'dark', ail: { blind: lv(.6, .07), curse: lv(.5, .07) }, weaken: { aegis: lv(1.15, .03) }, turns: 4, req: { phantom: 2 } }, '敵全体を夜の闇で包み、防御力を下げます。さらに、一定確率で暗闇と呪いにします。'),
  pandemonium: P('reaper', 'パンデモニウム', 'foes', 'dark', 3, [1.02, .13], [32, 4], '亡霊の行列を呼び、敵全体に闇ダメージを3回ずつ与えます。一定確率で呪いにします。', { hits: 3, ail: { curse: lv(.4, .08) }, perail: lv(.15, .05), req: { requiem: 3 } }),
  styx: P('reaper', 'デッドリバー', 'foes', 'dark', 3, [3.6, .45], [58, 6], '死者の川へ沈め、敵全体に特大の闇ダメージを与えます。敵の状態異常が多いほど、威力が大きく上がります。', { perail: lv(.4, .05), weaken: { might: lv(.75, -.05) }, turns: 3, req: { pandemonium: 2, veilnight: 2 } }),
  // 冥血：HPを力に変える
  bloodscythe: P('reaper', 'ブラッドスラッシュ', 'foe', 'cut', 5, [2.05, .21], [3, .5], '自分のHPの一部を消費し、敵1体に強力な斬撃ダメージを与えます。', { hpcost: lv(.08, 0) }),
  drainsoul: P('reaper', 'ソウルドレイン', 'foe', 'dark', 5, [1.4, .14], [7, .75], '敵1体に闇ダメージを与えます。与えたダメージの一部で、自分のHPを回復します。', { leech: lv(.4, .06), req: { bloodscythe: 2 } }),
  thirst: own('reaper', 'ブラッドサースト', 5, { fx: { leech: lv(1.5, .8) }, req: { bloodscythe: 1 } }, '与えたダメージの一部で、自分のHPを回復します。'),
  bloodtide: P('reaper', 'ブラッドウェーブ', 'foes', 'cut', 5, [1.4, .14], [8, .75], '自分のHPの一部を消費し、敵全体に斬撃ダメージを与えます。一定確率で出血させます。', { hpcost: lv(.1, 0), ail: { bleed: lv(.3, .05) }, req: { drainsoul: 2 } }),
  pain: own('reaper', 'ペインパワー', 5, { fx: { rage: lv(12, 7) }, req: { thirst: 2 } }, '自分のHPが半分以下のときに、与えるダメージが増えます。'),
  bloodfeast: P('reaper', 'ブラッドフィースト', 'foes', 'dark', 5, [1.05, .11], [14, 1.25], '敵全体に闇ダメージを与えます。与えたダメージの一部で、味方全員のHPを回復します。', { drain: lv(.4, .06), req: { bloodtide: 1 } }),
  undying: aid('reaper', 'イモータル', 'buff', 'self', 3, [14, 1], { mods: { deathless: lv(1, 0), might: lv(1.2, .06) }, turns: 3, req: { bloodtide: 2, pain: 2 } }, '3ターンの間、自分のHPが1より減らなくなります。さらに、攻撃力を上げます。'),
  crimsonarc: P('reaper', 'クリムゾンスラッシュ', 'foe', 'cut', 5, [3.1, .3], [12, 1], '自分のHPの一部を消費し、敵1体に大きな斬撃ダメージを与えます。自分のHPが減っているほど、威力が上がります。', { hpcost: lv(.12, 0), vengeance: lv(.5, .08), req: { bloodfeast: 2 } }),
  lifereaver: P('reaper', 'ライフスティール', 'foe', 'cut', 3, [5.6, .75], [26, 3], '自分のHPの一部を消費し、敵1体に特大の斬撃ダメージを与えます。与えたダメージの一部で、自分のHPを回復します。', { hpcost: lv(.18, 0), leech: lv(.2, .05), req: { undying: 2 } }),
  hadeslord: P('reaper', 'ハーデス', 'foes', 'dark', 3, [4.3, .55], [54, 5], '死の王の力を身に宿し、敵全体に特大の闇ダメージを与えます。自分のHPが減っているほど威力が上がり、与えたダメージの一部で自分のHPを回復します。', { vengeance: lv(.6, .1), leech: lv(.12, .03), req: { lifereaver: 2, crimsonarc: 2 } }),
};

export const MORE_PATHS = {
  archer: [
    { name: 'スナイプ', color: '#f2c85c', leaf: 'gold', text: '1体を確実に射抜く道', ids: ['aimshot', 'pierceshot', 'precision', 'markprey', 'steady', 'legshot', 'snipe', 'holdbreath', 'starshot', 'horizon'] },
    { name: 'エレメント', color: '#b49aff', leaf: 'volt', text: '属性を宿した矢を操る道', ids: ['firearrow', 'icearrow', 'voltarrow', 'windarrow', 'elemlore', 'lightarrow', 'sevenarrow', 'runebow', 'elemstorm', 'rainbow'] },
    { name: 'ハンター', color: '#8fe06a', leaf: 'wind', text: '連射とワナで追い詰める道', ids: ['doubleshot', 'arrowrain', 'forage', 'snare', 'venomtrap', 'scattershot', 'falcon', 'blastrap', 'arrowstorm', 'wildhunt'] },
  ],
  summoner: [
    { name: 'スピリット', color: '#6fe0c0', leaf: 'wind', text: '四大の精霊と契約する道', ids: ['salamander', 'undine', 'sylph', 'gnome', 'spiritlore', 'command', 'fusion', 'twinpact', 'elementalking', 'gaia'] },
    { name: 'ビースト', color: '#ff9a5c', leaf: 'fire', text: '獣と竜を従える道', ids: ['carbuncle', 'fenrir', 'beastlore', 'griffon', 'beastheart', 'stampede', 'behemoth', 'release', 'leviathan', 'bahamut'] },
    { name: 'カオス', color: '#f4dc8c', leaf: 'light', text: '光と闇の力を束ねる道', ids: ['lightorb', 'shadowbind', 'duallore', 'angel', 'imp', 'eclipse', 'seraph', 'abyss', 'valkyrie', 'armageddon'] },
  ],
  dual: [
    { name: 'ダンス', color: '#ff9cc0', leaf: 'pink', text: '手数とクリティカルで圧倒する道', ids: ['crossslash', 'bladedance', 'keenedge', 'whirldance', 'afterblade', 'crescendo', 'hundred', 'frenzy', 'thousand', 'infinity'] },
    { name: 'ウィンド', color: '#8cdc94', leaf: 'wind', text: '風をまとい、攻撃をかわす道', ids: ['gustslash', 'airdance', 'windwalk', 'cyclone', 'counterstep', 'skyfall', 'mirage', 'galeforce', 'tornado', 'zephyr'] },
    { name: 'ブラッド', color: '#f0506a', leaf: 'blood', text: '出血と吸血で戦い抜く道', ids: ['gashcut', 'bloodmist', 'bloodscent', 'leechblade', 'hemorrhage', 'nightfang', 'bloodrose', 'bloodpact', 'crimsonmoon', 'asura'] },
  ],
  reaper: [
    { name: 'フィニッシュ', color: '#a8c0f0', leaf: 'sky', text: '弱った敵にとどめを刺す道', ids: ['reap', 'crescentcut', 'coldeye', 'guillotine', 'nemesis', 'gravedigger', 'soulsever', 'verdict', 'execution', 'apocalypse'] },
    { name: 'カース', color: '#b878f0', leaf: 'dark', text: '呪いと弱体で敵を蝕む道', ids: ['hex', 'terror', 'malice', 'soulrot', 'misery', 'phantom', 'requiem', 'veilnight', 'pandemonium', 'styx'] },
    { name: 'サクリファイス', color: '#f0506a', leaf: 'blood', text: '自分のHPを力に変える道', ids: ['bloodscythe', 'drainsoul', 'thirst', 'bloodtide', 'pain', 'bloodfeast', 'undying', 'crimsonarc', 'lifereaver', 'hadeslord'] },
  ],
};
export const MORE_COMMON = { archer: ['fletch', 'eagle', 'windstep', 'quiver'], summoner: ['pact', 'attune', 'resonance', 'soulguard'], dual: ['ambi', 'nimble', 'flurry', 'feint'], reaper: ['scythelore', 'graveborn', 'soulharvest', 'deathtouch'] };
