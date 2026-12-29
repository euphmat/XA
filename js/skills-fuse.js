// 合体技。元になる2つのスキルを、両方とも最大まで習得している間だけ使用できる。SPは不要で、習得レベルは持たない。
// 技の内容は、命中の時刻を並べた譜面（score）で定義する。戦闘の計算（rite.js）と動き（fuse-moves.js）は、同じ譜面を使用する。

/*
 * score の1段の項目
 *   t       命中の時刻（ミリ秒）。最初の段を 0 とする
 *   p       威力。省略した段は、敵を攻撃しない
 *   to      対象。省略時は選択した敵（倒れている場合は、残っている敵）。foes 全体、rest 選択した敵以外、any 毎回無作為、turn 拍（g）ごとに次の敵、
 *           brand 印を付けた敵（威力は印の数に比例）、sick 状態異常の敵
 *           sick には over を指定できる。状態異常の数が over を超える敵だけを対象とする
 *   gap     全体への攻撃を、敵ごとにずらす間隔（ミリ秒）
 *   el      属性（省略時は、技の属性）
 *   pry     弱点を突かなくても減らすシールド。keen は、弱点を突いた場合に追加で減らすシールド
 *   pierce、crit、sure、versus、execute、vengeance、leech  スキルの同名の項目と同じ
 *   ail     [種類, 確率]。weaken は { 種類: 値 }、eat は、対象から取り除く状態異常
 *           eat で取り除いた場合は、aid の効果が bonus 倍になる
 *   feast   与えたダメージのうち、前衛で分け合って回復する割合。leech は、使用者だけが回復する割合
 *   lay     この段で、矢などの罠を設置する。罠の作動時の譜面は、技の snap に定義する
 *   brand   当たった敵に、印を付ける。when は、その段が発生する条件（broken 対象がブレイク中、low 自分のHPが半分以下）
 *   delay   対象の行動を、このターンの最後へ遅らせる（ボスを除く）。doom は、死の宣告を早めるターン数
 *   aid     味方への効果。{ to: 'self' | 'low' | 'front' | 'all', heal（回復の威力）, hp（最大HPに対する割合）, mods, turns, cure, bp }
 *   serve   とどまっている召喚獣が、続いて行動する際の威力の倍率
 *   big     大きく見せる段の強さ（1〜3）
 * ready は、最初の命中までの構え、rest は、最後の命中の後の余韻（いずれもミリ秒）
 */
const fuse = (job, id, name, from, type, target, elem, cost, [ready, rest], desc, score, o = {}) => [id, { job, name, fuse: from, type, target, elem, max: 1, cost: () => cost, ready, rest, desc, score, ...o }];
/** 同じ内容の段を、時刻だけ変えて並べる */
const at = (times, o) => times.map((t, i) => ({ t, ...(typeof o === 'function' ? o(i) : o) }));

export const FUSE_SKILLS = Object.fromEntries([
  /* ---- 剣士 ---- */
  fuse('swordsman', 'swallowfall', 'スワローダイブ', ['power', 'swallow'], 'phys', 'foe', 'cut', 15, [330, 420], 'すばやい3連続の斬り上げで敵を浮かせ、強烈な一撃で叩き落とします。最後の一撃は、弱点でなくてもシールドを1減らします。ブレイク中の敵に決めると、ほかの敵にも衝撃が届きます。', [
    { t: 0, p: .65 }, { t: 95, p: .7 }, { t: 185, p: .85 }, { t: 690, p: 3, pry: 1, crit: 10, big: 2 }, { t: 860, p: .9, to: 'rest', when: 'broken', big: 1 },
  ]),
  fuse('swordsman', 'emberbloom', 'フレイムブロッサム', ['blossom', 'flamespin'], 'phys', 'foes', 'fire', 28, [380, 460], '敵の間を舞いながら7回斬り、斬った場所に炎の種を残します。最後にすべての種が一斉に爆発し、種が多い敵ほど大きなダメージを受けます。', [
    ...at([0, 150, 270, 365, 440, 500, 550], { p: .72, to: 'any', brand: true }), { t: 1190, p: .52, to: 'brand', ail: ['burn', .5], big: 2 },
  ]),
  fuse('swordsman', 'hellcleave', 'ヘルズスラッシュ', ['heaven', 'inferno'], 'phys', 'foe', 'fire', 48, [420, 640], '3本の火柱で敵全体を焼き、すべての炎を剣に集めて振り下ろします。最後の一撃は防御力の半分を無視し、やけどの敵には威力が30%アップします。', [
    { t: 0, p: .7, to: 'foes', ail: ['burn', .35] }, { t: 230, p: .7, to: 'foes', ail: ['burn', .35] }, { t: 410, p: .8, to: 'foes', ail: ['burn', .35], big: 1 },
    { t: 1480, p: 4.4, el: 'cut', pierce: .5, crit: 20, versus: { ail: 'burn', mul: 1.3 }, big: 3 }, { t: 1870, p: .9 }, { t: 1950, p: .9, big: 1 },
  ]),
  /* ---- 盾兵 ---- */
  fuse('guard', 'glarecounter', 'フラッシュリベンジ', ['flashshield', 'revenge'], 'phys', 'foe', 'light', 16, [340, 400], '盾の光で敵全体の目をくらませ、盾の強打からメイスの一撃につなげます。自分のHPが減っているほど、メイスの威力が上がります。使った後は、反撃の構えを取ります。', [
    { t: 0, p: .4, to: 'foes', ail: ['blind', .3] }, { t: 260, p: .4, to: 'foes', ail: ['blind', .3] }, { t: 440, p: .5, to: 'foes', ail: ['blind', .3] },
    { t: 760, p: 1.1, el: 'bash', delay: true }, { t: 1180, p: 2.4, el: 'bash', vengeance: .6, big: 2, aid: { to: 'self', mods: { counter: 1 }, turns: 2 } },
  ]),
  fuse('guard', 'crystaljail', 'ダイヤプリズン', ['diamond', 'rockfall'], 'phys', 'foes', 'earth', 27, [420, 420], '左右から岩をぶつけて敵をはさみ、ダイヤモンドの牢に閉じ込めて、端から順に砕きます。閉じ込めた敵の行動は、このターンの最後になります。自分もダイヤモンドをまとい、受けるダメージを減らします。', [
    { t: 0, p: .75, to: 'foes' }, { t: 130, p: .75, to: 'foes', delay: true, big: 1, aid: { to: 'self', mods: { aegis: .75 }, turns: 2 } }, { t: 900, p: 2, to: 'foes', gap: 150, el: 'bash', pry: 1, big: 2 },
  ]),
  fuse('guard', 'treefall', 'ホーリークラッシュ', ['sanctuary', 'mountain'], 'phys', 'foe', 'earth', 46, [430, 620], '聖なる木の根で突き上げ、だんだん速くなる4連続のメイスで打ちのめします。メイスが当たるたびに前衛のHPが回復し、最後に、HPが最も少ない味方へ攻撃を防ぐ盾を授けます。', [
    { t: 0, p: 1, big: 1 }, ...at([420, 680, 880, 1020], (i) => ({ p: 1.05 + i * .05, el: 'bash', aid: { to: 'front', hp: .035 } })), { t: 1720, p: 3, big: 3 }, { t: 1800, p: 1.4, to: 'rest', aid: { to: 'low', mods: { veil: 1 } } },
  ]),
  /* ---- 術師 ---- */
  fuse('mage', 'steamburst', 'スチームバースト', ['explosion', 'icelance'], 'magic', 'foe', 'fire', 20, [360, 420], '氷の槍と火の玉を交互に撃ち込み、熱と冷気を重ねます。最後に両方がぶつかり、蒸気の大爆発がまわりの敵も巻き込みます。', [
    { t: 0, p: .75, el: 'ice', ail: ['freeze', .15] }, { t: 210, p: .75 }, { t: 380, p: .75, el: 'ice', ail: ['freeze', .15] }, { t: 510, p: .75, ail: ['burn', .25] }, { t: 930, p: 2.2, el: 'water', pry: 1, big: 2 }, { t: 960, p: 1, to: 'rest', el: 'water' },
  ]),
  fuse('mage', 'mirrorstorm', 'ミラーストーム', ['waterfall', 'barrage'], 'magic', 'foes', 'volt', 34, [420, 480], '敵の足元に水の鏡を広げ、雷を次々に落とします。最後に水面を雷が走り、ずぶ濡れの敵すべてに伝わります。', [
    { t: 0, p: .5, to: 'foes', el: 'water', ail: ['wet', 1] }, ...at([430, 610, 680, 960, 1040, 1100], { p: .8, to: 'any' }), { t: 1560, p: 1.5, to: 'foes', ail: ['stun', .25], big: 2 },
  ]),
  fuse('mage', 'solarbolt', 'ソーラーボルト', ['sun', 'thor'], 'magic', 'foe', 'light', 60, [480, 680], '太陽の炎と神の雷を交互に浴びせた後、太陽を一点に縮めます。一瞬の静けさの後、白い光が敵を貫き、遅れて衝撃の輪が広がります。', [
    { t: 0, p: .6, to: 'foes', el: 'fire' }, { t: 190, p: .9, el: 'volt' }, { t: 370, p: .6, to: 'foes', el: 'fire' }, { t: 500, p: 1, el: 'volt' }, { t: 670, p: .75, to: 'foes', el: 'fire', big: 1 },
    { t: 1640, p: 5, pierce: .4, pry: 1, crit: 15, big: 3 }, { t: 1800, p: .9, to: 'rest', big: 1 },
  ]),
  /* ---- 薬師 ---- */
  fuse('healer', 'antivenin', 'ポイズンドレイン', ['heal', 'acid'], 'magic', 'foe', 'dark', 16, [340, 460], '酸の小びんを2本投げて毒をまわし、その毒を抜き取ります。抜き取った毒は薬に変わり、前衛全員のHPを回復します。毒を抜き取れた場合は、回復量が増えます。', [
    { t: 0, p: .9, ail: ['poison', .9] }, { t: 170, p: .9, ail: ['poison', .9], weaken: { aegis: 1.15 }, turns: 3 }, { t: 700, p: 2, el: 'light', versus: { ail: 'poison', mul: 1.35 }, eat: 'poison', big: 1 }, { t: 1080, aid: { to: 'front', heal: .85, bonus: 1.7 } },
  ]),
  fuse('healer', 'cleardrop', 'クリアドロップ', ['plague', 'focusherb'], 'magic', 'foe', 'dark', 28, [420, 460], '毒の霧で敵全体を包んだ後、霧を集めて澄んだしずくに変えます。5つのしずくは敵の守りを溶かし、最後の1滴は必ずクリティカルになります。味方のクリティカル率も上がります。', [
    { t: 0, p: .55, to: 'foes', ail: ['poison', .4] }, { t: 360, p: .55, to: 'foes', ail: ['poison', .4], aid: { to: 'front', mods: { crit: 12 }, turns: 3 } },
    ...at([900, 1120, 1230, 1480, 1550], { p: .75, el: 'water' }), { t: 2060, p: 1.7, el: 'light', crit: 100, pierce: .5, weaken: { mark: 15 }, turns: 3, big: 2 },
  ]),
  fuse('healer', 'paradisetear', 'パラダイスティア', ['miracle', 'utopia'], 'magic', 'foes', 'light', 58, [460, 640], '奇跡のしずくを3つ、順番に落とします。1つ目は治療、2つ目は守り、3つ目は力とBPを、後衛を含む味方全員に与えます。残ったしずくは光に変わり、敵へ降り注ぎます。', [
    { t: 0, aid: { to: 'all', heal: 1.7, cure: true } }, { t: 520, aid: { to: 'all', mods: { aegis: .8, regen: .06 }, turns: 3 } }, { t: 900, aid: { to: 'all', mods: { might: 1.2, haste: 1.15 }, turns: 3, bp: 1 }, big: 1 },
    ...at([1420, 1500, 1690], { p: 1.1, to: 'any' }), { t: 1990, p: 1.5, to: 'foes', big: 2 },
  ]),
  /* ---- アーチャー ---- */
  fuse('archer', 'helixshot', 'スパイラルアロー', ['pierceshot', 'windarrow'], 'phys', 'foe', 'wind', 17, [320, 420], '風の矢を5本、だんだん速く放ち、敵のまわりに渦を作ります。渦の中心を通した最後の矢は、防御力の半分を無視して敵を貫き、後ろの敵にも届きます。', [
    ...at([0, 130, 240, 330, 400], { p: .5 }), { t: 930, p: 2.6, el: 'stab', pierce: .5, sure: true, big: 2 }, { t: 1000, p: 1.1, to: 'rest', el: 'stab', pierce: .5 },
  ]),
  fuse('archer', 'arrowgarden', 'アローガーデン', ['snare', 'sevenarrow'], 'phys', 'foes', 'light', 26, [360, 380], '属性の異なる5本の矢を、敵のまわりに突き立てます。次に敵が行動しようとした瞬間、矢が順番に爆発し、敵をマヒさせることがあります。', [
    { t: 0, p: .65, to: 'any', el: 'fire' }, { t: 120, p: .65, to: 'any', el: 'ice' }, { t: 330, p: .65, to: 'any', el: 'volt' }, { t: 440, p: .65, to: 'any', el: 'wind' }, { t: 700, p: .65, to: 'any', el: 'light', lay: true },
  ], { snap: [{ t: 0, p: .6, el: 'fire' }, { t: 160, p: .6, el: 'ice' }, { t: 280, p: .6, el: 'volt', ail: ['stun', .6] }, { t: 370, p: .6, el: 'wind' }, { t: 640, p: 1, to: 'foes', el: 'light', pry: 1, big: 2 }] }),
  fuse('archer', 'starfall', 'スターフォール', ['starshot', 'arrowstorm'], 'phys', 'foe', 'light', 48, [760, 620], '最初の1本を空のかなたへ放ち、続けて矢の雨を降らせます。雨がやんで静けさが戻ったころ、最初の1本が星になって落ちてきます。', [
    ...at([0, 170, 310, 430, 530, 610, 680], { p: .42, to: 'foes', el: 'stab' }), { t: 1580, p: 5.4, pierce: .3, crit: 30, pry: 1, big: 3 }, { t: 1690, p: 1.3, to: 'rest', big: 1 },
  ]),
  /* ---- サモナー ---- */
  fuse('summoner', 'duofang', 'ツインファング', ['salamander', 'fenrir'], 'magic', 'foe', 'fire', 18, [420, 440], '炎の精霊と氷の狼が左右から交互に襲いかかり、最後に同時にかみつきます。場にいる召喚獣も、続けて行動します。', [
    { t: 0, p: .8 }, { t: 240, p: .8, el: 'ice' }, { t: 420, p: .8 }, { t: 550, p: .8, el: 'ice' }, { t: 1000, p: 1.1, ail: ['burn', .3], big: 1 }, { t: 1020, p: 1.1, el: 'ice', ail: ['freeze', .3], pry: 1, big: 1, serve: .6 },
  ]),
  fuse('summoner', 'colossalance', 'ビーストランス', ['behemoth', 'seraph'], 'magic', 'foe', 'light', 33, [480, 480], 'ベヒーモスが重い爪で敵を押さえ込み、逃げ場を失った敵に、天から3本の聖なる槍を続けて落とします。最後に、4本目の槍が急所を貫きます。', [
    { t: 0, p: 1.2, el: 'earth', delay: true, big: 2 }, { t: 560, p: 1.2, el: 'earth', big: 2 }, { t: 1080, p: .85 }, { t: 1170, p: .85 }, { t: 1250, p: .95 }, { t: 1720, p: 2, crit: 40, pry: 1, big: 2 },
  ]),
  fuse('summoner', 'elementline', 'カルテットランス', ['elementalking', 'valkyrie'], 'magic', 'foe', 'light', 61, [480, 600], '炎、水、風、地のヴァルキリーが次々に敵全体へ斬り込み、最後に一斉に光の槍を放ちます。弱点を突いた攻撃は、シールドをさらに1減らします。', [
    { t: 0, p: .72, to: 'foes', el: 'fire', keen: 1 }, { t: 210, p: .72, to: 'foes', el: 'water', keen: 1 }, { t: 330, p: .72, to: 'foes', el: 'wind', keen: 1 }, { t: 680, p: .8, to: 'foes', el: 'earth', keen: 1, big: 1 },
    ...at([1420, 1475, 1525, 1570], (i) => ({ p: 1.25 + i * .1, keen: i ? 0 : 1, big: i > 2 ? 2 : 0 })),
  ]),
  /* ---- 双剣士 ---- */
  fuse('dual', 'skycross', 'スカイクロス', ['crossslash', 'skyfall'], 'phys', 'foe', 'cut', 15, [280, 380], '2本の剣で斬り上げて空へ舞い、風をまとった4回転で斬り刻みます。着地と同時に、大きな十字の斬撃を放ちます。使った後は、回避率が上がります。', [
    { t: 0, p: .5 }, { t: 70, p: .5 }, ...at([430, 500, 565, 625], { p: .45, el: 'wind' }), { t: 1050, p: 1.25, big: 1 }, { t: 1085, p: 1.25, pry: 1, big: 2, aid: { to: 'self', mods: { evade: .25 }, turns: 2 } },
  ]),
  fuse('dual', 'phantomrose', 'ファントムローズ', ['mirage', 'bloodrose'], 'phys', 'foe', 'cut', 27, [340, 460], '3体の分身と一緒に、不規則なタイミングで6回斬ります。飛び散った血が花びらになって敵を包み、出血を力に変えて大きなバラを咲かせます。与えたダメージの一部で、自分のHPを回復します。', [
    ...at([0, 65, 250, 390, 430, 640], { p: .52, ail: ['bleed', .4] }), { t: 1290, p: 2.2, versus: { ail: 'bleed', mul: 1.4 }, eat: 'bleed', leech: .3, big: 2 },
  ]),
  fuse('dual', 'crimsonthousand', 'クリムゾンエッジ', ['thousand', 'crimsonmoon'], 'phys', 'foes', 'cut', 48, [340, 560], '3回、3回、2回、1回のリズムで、敵を次々に変えながら9回斬ります。最後の一撃で赤い月が割れ、敵全体の血を吸い上げます。', [
    ...at([0, 60, 120], { p: .8, to: 'turn', g: 0 }), ...at([360, 420, 480], { p: .8, to: 'turn', g: 1 }), ...at([720, 780], { p: .88, to: 'turn', g: 2 }), { t: 1000, p: 1.1, to: 'turn', g: 3, big: 1 }, { t: 1640, p: 2.2, to: 'foes', leech: .25, big: 2 },
  ]),
  /* ---- リーパー ---- */
  fuse('reaper', 'deadscaffold', 'デッドギロチン', ['guillotine', 'phantom'], 'phys', 'foe', 'dark', 18, [380, 480], '地面から伸びる亡霊の手が、敵全体を4回つかみます。最後に落ちる刃は、HPが40%以下の敵に威力が60%アップします。死の宣告を受けている敵は、倒れるまでの時間が1ターン短くなります。', [
    ...at([0, 200, 340, 430], { p: .36, to: 'foes' }), { t: 1180, p: 3, el: 'cut', execute: { at: .4, mul: 1.6 }, doom: 1, big: 3 },
  ]),
  fuse('reaper', 'bloodrequiem', 'ブラッドレクイエム', ['requiem', 'bloodfeast'], 'phys', 'foes', 'dark', 30, [400, 500], '鐘を3回鳴らし、そのたびに敵の血で前衛を回復します。その後、状態異常の敵には、状態異常の数だけ追加の刃が襲いかかります（最大4回）。', [
    { t: 0, p: .85, to: 'foes', feast: .16, big: 1 }, { t: 580, p: .85, to: 'foes', feast: .16, big: 1 }, { t: 980, p: 1, to: 'foes', ail: ['bleed', .35], feast: .16, big: 2 }, ...at([1400, 1490, 1570, 1640], (i) => ({ p: .55, to: 'sick', over: i, el: 'cut' })),
  ]),
  fuse('reaper', 'lifereap', 'ライフハーベスト', ['execution', 'lifereaver'], 'phys', 'foe', 'cut', 40, [420, 640], 'HPを削って大鎌に血をまとわせ、大振りの2回から、目にも止まらない3回へと加速します。HPが半分以下のときは、さらに2回増えます。最後の一撃は、HPが30%以下の敵に威力が50%アップします。', [
    { t: 0, p: 1.3, big: 1 }, { t: 460, p: 1.3, big: 1 }, { t: 830, p: .8, el: 'dark' }, { t: 900, p: .8, el: 'dark' }, { t: 965, p: .8, el: 'dark' }, { t: 1025, p: .7, el: 'dark', when: 'low' }, { t: 1080, p: .7, el: 'dark', when: 'low' },
    { t: 1700, p: 3.4, execute: { at: .3, mul: 1.5 }, leech: .2, big: 3 },
  ], { hpcost: () => .12 }),
]);
