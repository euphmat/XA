// 固有効果の定義。通常の装備に、ごく稀に付与される。スキルの挙動を変化させるものと、常に働くものがある。
import { SKILLS, PATHS } from './skills.js';
import { ELEMENTS, JOBS, GEAR } from './data.js';
import { MORE_ARCANA } from './arcana-more.js';

/**
 * name 効果の名称（装備の名称の後に「」で表示する）、slots 付く部位（w=武器、h=頭、b=体、a=腕、f=足、r=装飾）、job 主に効果を発揮する職業（武器の場合は、その職業の武器だけに付く）
 * floor 出現する最も浅い階、from 特定の敵の戦利品だけに付く場合の、敵の id、tint 基調色、art 発動時に表示する絵、w 出やすさ（既定は1）、phys 杖と魔典には付かない効果
 *
 * 効果は、次の4種類を組み合わせて指定する。
 * alter  スキルの挙動の変化。{ スキルの id: 変更点 }。attack は通常攻撃。変更点の意味は powers.js を参照
 * grant  未習得でも使用できるスキル。{ スキルの id: レベル }
 * on     常に働く効果。付加性能と同じ形で合算する。固有効果だけの項目は、下の一覧のとおり
 * open   戦闘開始時の強化。{ 強化の種類: [値, ターン数] }
 *
 * 値が装備ごとに変わる効果は、at（★1）と to（★5）に [最小, 最大] を指定し、make に値から効果を求める関数、text に値から説明を求める関数を指定する。
 * of は、装備の生成時に決まる対象。magic=斬突打以外の属性、path=系統、skill=攻撃を伴うスキル
 *
 * on の項目: immune 状態異常の無効, burst 火傷の敵が倒れた際の爆発, spread 毒の敵が倒れた際の拡散, shatter 凍結の敵が倒れた際の氷片, echo スキルの再発動の確率, freecast TPを消費しない確率,
 *   again 敵を倒した際の再行動, rebirth 復帰時のHPの割合, rise 不屈の発動時に回復するHPの割合, lifeline HPが3割以下になった際の回復（%）, itemall アイテムの全体化, thrifty アイテムを消費しない確率,
 *   blood 消費TPの半減と引き換えに失うHPの割合, chase 追い討ちの連続, adapt 通常攻撃が弱点の属性に変化, execute 通常の敵を倒せる残りHPの割合（%）, momentum 敵が倒れるたびのダメージの加算（最大5回）,
 *   avenge 味方が倒れた際のダメージの加算, perail 敵の状態異常1種ごとの加算, perbuff 自分の強化1種ごとの加算, reckless ダメージの加算と、受けるダメージの12%増加, crittp 会心時のTP回復, critweak 会心時の守りの低下（%）,
 *   guardtp 防御した際のTP回復, bulwark 防御した際の、味方全員のダメージの軽減（%）, mirror 術のダメージの反射（%）, campfire 味方全員のターンごとのHP回復（%）, wellspring 味方全員のターンごとのTP回復,
 *   def2atk / hp2atk 防御力、最大HPの攻撃力への変換（%）, tp2mat 最大TPの術攻撃力への変換（%）, agi2crit 「速」10ごとの会心率, both 攻撃力と術攻撃力の低い方を、高い方の割合（%）まで引き上げる, s+属性 命中時の追撃の確率（%）, n+属性 ターン終了時のダメージ（%）
 */
const each = (ids, a) => Object.fromEntries(ids.map((k) => [k, a]));
export const ARCANA = {
  /* ==== 剣士 ==== */
  gale: { name: 'ダブルスピン', slots: 'wa', job: 'swordsman', floor: 1, tint: '#58d0a0', art: 'sword4', alter: { whirl: { repeat: 2 } }, text: 'スピンスラッシュが、続けて2回発動します。' },
  crag: { name: 'ディフェンスブレイク', slots: 'wr', job: 'swordsman', floor: 1, tint: '#d8b070', art: 'sword8', alter: { power: { pierce: .5, weaken: { aegis: 1.15 }, turns: 3 } }, text: 'パワースラッシュが敵の防御力の半分を無視し、3ターンの間、敵が受けるダメージを15%増やします。' },
  moonrise: { name: 'クアトロスラッシュ', slots: 'wa', job: 'swordsman', floor: 4, tint: '#a8c8ff', art: 'moonrise', alter: { twinslash: { hits: 2, power: .75 } }, text: 'ダブルスラッシュが、4連撃に変わります（1段の威力は75%）。' },
  wildfire: { name: 'ワイルドファイア', slots: 'wr', job: 'swordsman', floor: 4, tint: '#ff8a3c', art: 'wildfire', alter: { flame: { target: 'foes', power: .75 }, flamewave: { cost: .5 } }, text: 'フレイムソードの対象が、敵全体に変わります（威力は75%）。フレイムウェーブの消費TPが半分になります。' },
  crimson: { name: 'クリムゾンリーフ', slots: 'wa', from: ['bear'], job: 'swordsman', floor: 11, tint: '#ff5a48', art: 'sword6', alter: each(['twinslash', 'whirl', 'swallow', 'blossom'], { elem: 'fire', ail: { burn: .2 } }), text: 'ダブルスラッシュ、スピンスラッシュ、トリプルスラッシュ、チェリーブロッサムが炎属性に変わり、当たった敵を20%の確率でやけどにします。' },
  jadehorn: { name: 'ディアステップ', slots: 'waf', from: ['lion'], job: 'swordsman', floor: 21, tint: '#4ce0a0', art: 'jadehorn', alter: { swallow: { hits: 2 } }, open: { haste: [1.3, 2] }, text: 'トリプルスラッシュが、5連撃に変わります。戦闘開始時に2ターンの間、スピードが30%上がります。' },
  dragonfang: { name: 'ドラゴンファング', slots: 'wr', from: ['dragon'], job: 'swordsman', floor: 25, tint: '#ffb83c', art: 'sword10', grant: { cleave: 1 }, alter: { cleave: { repeat: 2, power: .8 } }, text: '覚えていなくても、エアスラッシュを使えます。エアスラッシュが、続けて2回発動します（威力は80%）。' },
  tailwind: { name: 'テイルウィンド', slots: 'hfr', job: 'swordsman', floor: 6, tint: '#70e8c0', art: 'helm4', grant: { chase: 1 }, alter: { chase: { value: .15 } }, on: { chase: 1 }, text: '覚えていなくても、チェイスアタックが発生します。確率が15%上がり、発生する限り、最大5回まで繰り返します。' },
  roar: { name: 'バトルハウル', slots: 'hb', from: ['bear'], job: 'swordsman', floor: 11, tint: '#ff7038', art: 'helm6', alter: { charge: { after: { id: 'power', k: 1 } } }, text: 'チャージの直後に、パワースラッシュが自動で発動します（TPは消費しません）。' },
  flamemail: { name: 'フレイムメイル', slots: 'bh', job: 'swordsman', floor: 11, tint: '#ff6a30', art: 'mail6', alter: { aura: { turns: 3, mods: { aegis: .75 } } }, text: 'フレイムオーラの効果が3ターン長くなり、効果中は、受けるダメージが25%減ります。' },
  firebird: { name: 'ファイアバード', slots: 'wr', job: 'swordsman', floor: 16, tint: '#ff9a4c', art: 'sword6', alter: { phoenix: { target: 'foes', power: .7 } }, text: 'フェニックスエッジの対象が、敵全体に変わります（威力は70%）。' },
  /* ==== 盾兵 ==== */
  warden: { name: 'フォレストキーパー', slots: 'wa', job: 'guard', floor: 1, tint: '#e0844c', art: 'warden', alter: { cover: { rally: .08 } }, text: 'オールガードを使うと、味方全員のHPが8%回復します。' },
  thunderous: { name: 'サンダーバッシュ', slots: 'wa', job: 'guard', floor: 1, tint: '#f0c050', art: 'thunderous', alter: { smash: { target: 'foes', power: .7 } }, text: 'シールドバッシュの対象が、敵全体に変わります（威力は70%）。' },
  jaws: { name: 'クロコダイルファング', slots: 'wa', from: ['croc'], job: 'guard', floor: 6, tint: '#58b8a0', art: 'mace4', alter: { armbreak: { hits: 1, power: .75, drain: .3 } }, text: 'アームクラッシュが2連撃に変わり（1段の威力は75%）、与えたダメージの30%に相当するHPを、味方全員に配分して回復します。' },
  payback: { name: 'ペイバック', slots: 'wba', job: 'guard', floor: 6, tint: '#d85060', art: 'mace6', grant: { counter: 1 }, alter: { counter: { value: .15, as: 'revenge' } }, text: '覚えていなくても、カウンターが発生します。確率が15%上がり、反撃がリベンジメイスに変わります（TPは消費しません）。' },
  moonbreak: { name: 'ムーンブレイク', slots: 'wr', from: ['golem'], job: 'guard', floor: 16, tint: '#88a8f8', art: 'mace8', alter: { quake: { repeat: 2, power: .75, ail: { stun: .2 } } }, text: 'アースクエイクが、続けて2回発動し（威力は75%）、当たった敵を20%の確率でマヒさせます。' },
  dragonhorn: { name: 'ドラゴンホーン', slots: 'wr', from: ['dragon'], job: 'guard', floor: 25, tint: '#ffb83c', art: 'mace10', grant: { meteor: 1 }, alter: { meteor: { target: 'foes', power: .8 } }, text: '覚えていなくても、メテオクラッシュを使えます。メテオクラッシュの対象が、敵全体に変わります（威力は80%）。' },
  vow: { name: 'ガーディアンオース', slots: 'hr', job: 'guard', floor: 6, tint: '#80b0ff', art: 'helm8', alter: { ward: { target: 'allies' } }, text: 'プロテクトの対象が、味方全員に変わります。' },
  verdure: { name: 'フォレストガード', slots: 'bh', job: 'guard', floor: 1, tint: '#90c850', art: 'verdure', alter: { taunt: { turns: 2, mods: { regen: .07 } } }, text: 'タウントの効果が2ターン長くなり、効果中は、ターンごとにHPが7%回復します。' },
  moonshell: { name: 'ムーンシェル', slots: 'ba', from: ['golem'], job: 'guard', floor: 16, tint: '#a8b8ff', art: 'mail7', alter: { cover: { value: .12, self: { counter: 1 }, span: 2 } }, text: 'オールガードのカット率が12%上がり、使った後は次の番まで、狙われた物理攻撃に必ず反撃します。' },
  whiteguard: { name: 'ホワイトガード', slots: 'bh', job: 'guard', floor: 18, tint: '#fff0c0', art: 'mail9', grant: { fortress: 1 }, alter: { fortress: { rally: .1 } }, text: '覚えていなくても、フォートレスを使えます。フォートレスを使うと、味方全員のHPが10%回復します。' },
  unbowed: { name: 'ネバーギブアップ', slots: 'rb', job: 'guard', floor: 1, tint: '#ff7060', art: 'unbowed', grant: { endure: 1 }, on: { rise: .5 }, text: '覚えていなくても、ガッツが発動します。発動すると、HPが半分まで回復します。' },
  /* ==== 術師 ==== */
  firefly: { name: 'ワイドファイア', slots: 'wa', job: 'mage', floor: 1, tint: '#ffb040', art: 'staff6', alter: { fire: { target: 'foes', power: .7 } }, text: 'ファイアボールの対象が、敵全体に変わります（威力は70%）。' },
  sleet: { name: 'アイスレイン', slots: 'wa', job: 'mage', floor: 1, tint: '#8cd8ff', art: 'staff4', alter: { icelance: { hits: 3, scatter: true, target: 'foes', power: .45 } }, text: 'アイスランスが、ランダムな敵への4回の攻撃に変わります（1回の威力は45%）。' },
  distant: { name: 'ロングサンダー', slots: 'wa', job: 'mage', floor: 4, tint: '#c49aff', art: 'distant', alter: { chain: { chain: 3 } }, text: 'チェインボルトの連鎖の回数が、3回増えます。' },
  triad: { name: 'トリプルマジック', slots: 'wr', job: 'mage', floor: 8, tint: '#ff9cd0', art: 'triad', alter: { fire: { after: { id: 'ice', k: .5 } }, ice: { after: { id: 'volt', k: .5 } }, volt: { after: { id: 'fire', k: .5 } } }, text: 'ファイアボールにはアイスウェーブ、アイスウェーブにはサンダーボルト、サンダーボルトにはファイアボールが、続けて発動します（威力は50%、TPは消費しません）。' },
  witchlight: { name: 'ウィルオウィスプ', slots: 'wa', job: 'mage', floor: 11, tint: '#70e8d8', art: 'staff8', alter: { explosion: { target: 'foes', power: .65 } }, on: { burnmul: 60 }, text: 'エクスプロージョンの対象が、敵全体に変わります（威力は65%）。やけどのダメージが60%増えます。' },
  dragoneye: { name: 'ドラゴンアイ', slots: 'wr', from: ['dragon'], job: 'mage', floor: 25, tint: '#ffb83c', art: 'staff10', grant: { meteorfire: 1 }, alter: { meteorfire: { hits: 3 } }, text: '覚えていなくても、メテオレインを使えます。メテオレインの星が、3つ増えます。' },
  rime: { name: 'ダイヤモンドダスト', slots: 'hw', job: 'mage', floor: 4, tint: '#b0f0ff', art: 'cap10', alter: each(['ice', 'icelance', 'blizzard'], { ail: { freeze: .2 } }), on: { shatter: 1 }, text: 'アイスウェーブ、アイスランス、ブリザードの凍結の確率が20%上がります。凍結した敵が倒れると、ほかの敵に氷属性のダメージを与えます。' },
  emberrobe: { name: 'フレイムローブ', slots: 'ba', job: 'mage', floor: 1, tint: '#ff9050', art: 'cloth6', alter: each(['fire', 'firestorm'], { versus: { ail: 'burn', mul: 1.35 } }), on: { burnmul: 60, burn: 12 }, text: 'やけどのダメージが60%増え、炎のスキルによるやけどの確率が12%上がります。やけどの敵には、ファイアボールとファイアストームの威力が1.35倍になります。' },
  starcloak: { name: 'スターゲイザー', slots: 'bh', job: 'mage', floor: 18, tint: '#90a0ff', art: 'cloth8', grant: { barrage: 1 }, alter: { barrage: { cost: .7 } }, text: '覚えていなくても、サンダーストームを使えます。消費TPは30%減ります。' },
  stormeye: { name: 'ストームアイ', slots: 'rh', job: 'mage', floor: 8, tint: '#ffe860', art: 'stormeye', alter: each(['volt', 'chain'], { crit: 25, refund: .5 }), text: 'サンダーボルトとチェインボルトのクリティカル率が25%上がり、クリティカルが出ると、消費したTPの半分が戻ります。' },
  snowbound: { name: 'スノーガード', slots: 'bf', job: 'mage', floor: 11, tint: '#a8dcff', art: 'staff4', alter: { icewall: { turns: 2, after: { id: 'ice', k: .8 } } }, text: 'アイスウォールの効果が2ターン長くなり、使うと、続けてアイスウェーブが発動します（威力は80%）。' },
  /* ==== 薬師 ==== */
  dew: { name: 'キュアヒール', slots: 'wa', job: 'healer', floor: 1, tint: '#68b8f0', art: 'knife4', alter: { heal: { cure: true } }, text: 'ヒールを使うと、状態異常も治します。' },
  viper: { name: 'バイパーファング', slots: 'wa', job: 'healer', floor: 1, tint: '#b060e0', art: 'viper', alter: { venom: { versus: { ail: 'poison', mul: 2.6 } } }, text: '毒の敵に対する、ポイズンボトルの威力が2.6倍になります。' },
  mercy: { name: 'ヒールアタック', slots: 'w', job: 'healer', floor: 4, tint: '#ff90b0', art: 'knife6', alter: { attack: { hits: 1, power: .8, drain: .6 } }, text: '通常攻撃が2連撃に変わり（1段の威力は80%）、与えたダメージの60%に相当するHPを、味方全員に配分して回復します。' },
  requiem: { name: 'ポイズンレクイエム', slots: 'wr', job: 'healer', floor: 8, tint: '#d070d8', art: 'knife8', alter: { miasma: { power: 1.8 } }, on: { spread: 1 }, text: '毒の敵が倒れると、敵全体を毒にします。ポイズンミストの威力が1.8倍になります。' },
  dragonclaw: { name: 'ドラゴンブレス', slots: 'wr', from: ['dragon'], job: 'healer', floor: 25, tint: '#ffb83c', art: 'knife10', grant: { rain: 1 }, alter: { rain: { cost: .6 } }, text: '覚えていなくても、ヒーリングレインを使えます。消費TPは40%減ります。' },
  wreath: { name: 'フラワーリース', slots: 'hr', job: 'healer', floor: 1, tint: '#a8e070', art: 'wreath', alter: { heal: { splash: .4 } }, text: 'ヒールを使うと、ほかの味方全員のHPも、回復量の40%だけ回復します。' },
  censer: { name: 'アロママスター', slots: 'bf', job: 'healer', floor: 4, tint: '#ffb0d0', art: 'cloth5', alter: { swiftherb: { target: 'allies' }, cheer: { turns: 2 } }, text: 'スピードポーションの対象が、味方全員に変わります。チアアップの効果が2ターン長くなります。' },
  springrain: { name: 'スプリングレイン', slots: 'hb', job: 'healer', floor: 11, tint: '#9ce8c0', art: 'cloth5', alter: { healall: { cost: .6, mods: { regen: .05 }, turns: 3 } }, text: 'オールヒールの消費TPが40%減り、3ターンの間、ターンごとにHPが5%回復する効果を加えます。' },

  /* ==== 全職業。特定の敵の戦利品に付くもの ==== */
  pure: { name: 'ピュアボディ', slots: 'hr', from: ['guardian'], floor: 1, tint: '#f0f0e0', art: 'pure', on: { immune: 1 }, text: '毒、マヒ、やけど、凍結などの状態異常を、すべて無効にします。' },
  relicring: { name: 'エンシェントアイ', slots: 'rw', from: ['guardian'], floor: 1, tint: '#60e8f0', art: 'charm16', on: { weakp: 30 }, text: '弱点を突いたときのダメージが、30%増えます。' },
  crown: { name: 'ファーストインパクト', slots: 'rh', from: ['stag'], floor: 1, tint: '#c8e878', art: 'crown', on: { first: 45 }, text: '戦闘の1ターン目に与えるダメージが、45%増えます。' },
  queenwing: { name: 'クイーンウィング', slots: 'fr', from: ['hornet'], floor: 2, tint: '#a0f0b0', art: 'shoes3', on: { evade: 10 }, open: { haste: [1.25, 2] }, text: '物理攻撃の回避率が10%上がり、戦闘開始時に2ターンの間、スピードが25%上がります。' },
  greatape: { phys: true, name: 'コングアーム', slots: 'aw', from: ['ape'], floor: 3, tint: '#b0a060', art: 'gaunt2', on: { atkn: 45, double: 15 }, text: '通常攻撃のダメージが45%増え、15%の確率で、続けてもう一度発動します。' },
  twofang: { phys: true, name: 'ツインポイズン', slots: 'wr', from: ['amphis'], floor: 4, tint: '#a0d050', art: 'viper', on: { hpoison: 25, vpoison: 25 }, text: '通常攻撃が当たった敵を、25%の確率で毒にします。毒の敵へのダメージが、25%増えます。' },
  sabertooth: { name: 'サーベルファング', slots: 'fa', from: ['tiger'], floor: 5, tint: '#50d890', art: 'charm3', on: { first: 35, crit: 10 }, text: '戦闘の1ターン目に与えるダメージが35%増え、クリティカル率が10%上がります。' },
  kingtree: { name: 'キングツリー', slots: 'hb', from: ['treelord'], floor: 5, tint: '#80d860', art: 'crown', on: { campfire: 3 }, text: '味方全員のHPが、ターンごとに3%回復します。' },
  kingroot: { name: 'キングルート', slots: 'war', from: ['treelord'], floor: 5, tint: '#a8c050', art: 'warden', on: { nearth: 45, thorn: 40 }, text: 'ターンの終了時に、敵全体に地属性のダメージ（攻撃力か魔法攻撃力の高い方の45%）を与えます。受けた物理ダメージの40%を反射します。' },
  mistveil: { name: 'ミストベール', slots: 'bf', from: ['croc'], floor: 6, tint: '#a0d8e0', art: 'cloth10', open: { evade: [.4, 3] }, text: '戦闘開始時に3ターンの間、敵の攻撃を40%の確率で回避します。' },
  cloudfin: { name: 'クラウドフィン', slots: 'fb', from: ['manta'], floor: 7, tint: '#a8c8f0', art: 'shoes4', on: { hide: 40, evade: 12 }, text: '敵に狙われる確率が40%下がり、物理攻撃の回避率が12%上がります。' },
  towerwall: { name: 'タワーウォール', slots: 'ba', from: ['hermit'], floor: 8, tint: '#90a8a8', art: 'mail4', on: { def2atk: 35, dmgr: 5 }, text: '防御力の35%を攻撃力に加えます。受けるダメージが5%減ります。' },
  mirrorhoof: { name: 'ミラーケルピー', slots: 'fh', from: ['kelpie'], floor: 9, tint: '#90e0f0', art: 'greave4', on: { mirror: 80 }, text: '受けた魔法のダメージの80%を、使った敵に反射します。' },
  toadsage: { name: 'トードセージ', slots: 'ra', from: ['toad'], floor: 10, tint: '#b0c060', art: 'charm10', on: { itemp: 60, thrifty: 35 }, text: '自分が使うアイテムの効果が60%上がり、35%の確率でアイテムを消費しません。' },
  seaqueen: { name: 'ミストクイーン', slots: 'br', from: ['jellyqueen'], floor: 10, tint: '#80e8f0', art: 'charm7', open: { veil: [2, 99] }, text: '戦闘の開始後、敵の攻撃を2回まで無効にします。' },
  tidecall: { name: 'アクアチェイス', slots: 'wa', from: ['jellyqueen'], floor: 10, tint: '#58b8f0', art: 'staff4', on: { swater: 25, pwater: 20 }, text: '攻撃が当たると、25%の確率で水属性の追撃が発生します。水属性のダメージが20%増えます。' },
  redclaws: { name: 'レッドクロー', slots: 'ra', from: ['bear'], floor: 11, tint: '#ff5038', art: 'charm11', on: { critd: 60 }, text: 'クリティカル時のダメージが、60%増えます。' },
  quicksand: { phys: true, name: 'スロウサンド', slots: 'aw', from: ['antlion'], floor: 12, tint: '#d8b070', art: 'gaunt5', alter: { attack: { weaken: { haste: .7 }, turns: 2 } }, text: '通常攻撃が当たった敵のスピードを、2ターンの間、30%下げます。' },
  nightking: { name: 'ナイトキング', slots: 'wr', from: ['vampbat'], floor: 13, tint: '#e04058', art: 'charm15', on: { leech: 9, rage: 20 }, text: '与えたダメージの9%をHPとして吸収します。自分のHPが半分以下のとき、ダメージが20%増えます。' },
  amberarmor: { name: 'アンバーアーマー', slots: 'hb', from: ['scorpking'], floor: 14, tint: '#f0a040', art: 'mail5', on: { block: 20, guardtp: 10 }, text: '20%の確率で、受けるダメージを半分にします。防御すると、TPが10回復します。' },
  rooteater: { name: 'ソウルイーター', slots: 'fw', from: ['rootworm'], floor: 15, tint: '#b08050', art: 'greave5', on: { execute: 15, killhp: 10 }, text: 'HPが15%以下になった通常の敵を、すぐに倒します。敵が倒れるたびに、HPが10%回復します。' },
  weaver: { name: 'ゴールドスレッド', slots: 'br', from: ['arachne'], floor: 15, tint: '#ffd860', art: 'charm12', on: { last: 1, costp: 12 }, text: '自分が与える強化と弱体の効果が1ターン長くなり、スキルの消費TPが12%減ります。' },
  webspinner: { name: 'スパイダーウェブ', slots: 'wa', from: ['arachne'], floor: 15, tint: '#e8c890', art: 'charm12', on: { perail: 14, hpoison: 20, hstun: 8 }, text: '敵の状態異常1種ごとに、ダメージが14%増えます。通常攻撃が当たった敵を、20%の確率で毒、8%の確率でマヒにします。' },
  reaperhood: { name: 'ナイトリーパー', slots: 'hw', from: ['reaper'], floor: 17, tint: '#9080c8', art: 'charm15', on: { finish: 30, execute: 12 }, text: 'HPが半分以下の敵へのダメージが30%増え、HPが12%以下になった通常の敵を、すぐに倒します。' },
  twohound: { phys: true, name: 'ツインハウンド', slots: 'fa', from: ['twinhound'], floor: 18, tint: '#a0a8e8', art: 'shoes7', on: { double: 40 }, text: '通常攻撃が、40%の確率で、続けてもう一度発動します。' },
  riddle: { name: 'リドルマジック', slots: 'hr', from: ['sphinx'], floor: 19, tint: '#c8c0f0', art: 'charm16', on: { tp2mat: 30, tpreg: 3 }, text: '最大TPの30%を魔法攻撃力に加えます。TPが、ターンごとに3回復します。' },
  nightmarch: { name: 'ナイトマーチ', slots: 'fr', from: ['nightmare'], floor: 20, tint: '#6070c8', art: 'shoes7', on: { momentum: 12, rush: 40 }, text: '敵が倒れるたびに、戦闘の終了までダメージが12%増えます（最大5回）。1ターン目のスピードが40%上がります。' },
  eclipse: { name: 'ムーンエクリプス', slots: 'rh', from: ['moonpriest'], floor: 20, tint: '#a878e8', art: 'charm13', on: { echo: 18, pdark: 20 }, text: 'スキルを使うと、18%の確率で、もう一度発動します（TPは消費しません）。闇属性のダメージが20%増えます。' },
  moontide: { name: 'ムーンフェイズ', slots: 'wa', from: ['moonpriest'], floor: 20, tint: '#b0b8f8', art: 'sword7', on: { ndark: 60, crittp: 4 }, text: 'ターンの終了時に、敵全体に闇属性のダメージ（攻撃力か魔法攻撃力の高い方の60%）を与えます。クリティカルが出ると、TPが4回復します。' },
  mane: { name: 'ライオンキング', slots: 'rf', from: ['lion'], floor: 21, tint: '#ffc848', art: 'mane', on: { again: 1 }, text: '自分の行動で敵を倒すと、続けてもう一度行動できます（1ターンに1度）。' },
  firewing: { name: 'ファイアウィング', slots: 'br', from: ['phoenix'], floor: 22, tint: '#ff9040', art: 'charm9', on: { lifeline: 50, pfire: 25 }, text: '戦闘ごとに1度、HPが3割以下になると、すぐに50%回復します。炎属性のダメージが25%増えます。' },
  greatguard: { name: 'グレートガード', slots: 'ab', from: ['colossus'], floor: 23, tint: '#f0e8d0', art: 'mail9', on: { bulwark: 25, guardhp: 12 }, text: '防御すると、次に自分の番が来るまで、味方全員が受けるダメージを25%減らし、自分のHPが12%回復します。' },
  hydra: { name: 'ヒドラヘッド', slots: 'wh', from: ['hydra'], floor: 24, tint: '#80d8f0', art: 'helm10', on: { sice: 18, sfire: 18, svolt: 18 }, text: '攻撃が当たると、炎、氷、雷属性の追撃が、それぞれ18%の確率で発生します。' },
  seraph: { name: 'エンジェルハイロゥ', slots: 'rb', from: ['seraph'], floor: 25, tint: '#fff0b0', art: 'charm18', on: { wellspring: 3, pheal: 30 }, text: '味方全員のTPが、ターンごとに3回復します。スキルによるHPの回復量が30%増えます。' },
  rebirth: { name: 'リボーン', slots: 'rb', from: ['dragon'], floor: 25, tint: '#ffb040', art: 'rebirth', on: { rebirth: .5 }, text: '戦闘ごとに1度、戦闘不能になると、すぐにHPの半分で復活します。' },

  /* ==== 全職業。どの敵や宝箱からも入手できるもの ==== */
  riches: { name: 'ゴールドラッシュ', slots: 'hr', floor: 3, tint: '#ffd850', art: 'riches', on: { goldp: 100 }, text: '戦闘で手に入るゴールドが、2倍になります。' },
  sage: { name: 'セージ', slots: 'hb', floor: 8, tint: '#c8a8ff', art: 'sage', on: { costp: 25 }, text: 'スキルの消費TPが、25%減ります。' },
  brier: { name: 'スパイクボディ', slots: 'ba', floor: 3, tint: '#70a848', art: 'mail5', on: { thorn: 150 }, text: '受けた物理ダメージの1.5倍を、攻撃した敵に与えます。' },
  hunter: { name: 'ハンター', slots: 'rf', floor: 1, tint: '#e8c890', art: 'hunter', on: { killtp: 6 }, text: '敵が倒れるたびに、自分のTPが6回復します。' },
  alchemy: { name: 'アルケミスト', slots: 'ra', floor: 1, tint: '#70e0a0', art: 'charm6', on: { itemall: 1 }, text: '戦闘中に自分が使う回復のアイテムの対象が、味方全員に変わります。' },
  swiftband: { name: 'スプリンター', slots: 'fr', floor: 4, tint: '#80f0c8', art: 'charm8', open: { haste: [1.4, 3] }, text: '戦闘開始時に3ターンの間、スピードが40%上がります。' },
  prairie: { name: 'バーンチェイン', slots: 'ra', floor: 6, tint: '#ff7a2c', art: 'charm18', on: { burst: 1 }, text: 'やけどの敵が倒れると、ほかの敵に炎属性のダメージを与え、やけどにします。' },
  bloodpact: { name: 'ブラッドパクト', slots: 'rb', floor: 8, tint: '#d83048', art: 'charm15', on: { blood: .04 }, text: 'スキルの消費TPが半分になる代わりに、使うたびに最大HPの4%を失います。' },
  twins: { name: 'ツインズ', slots: 'rh', floor: 8, tint: '#ffa8e8', art: 'twins', at: [8, 12], to: [14, 22], make: (v) => ({ on: { echo: v } }), text: (v) => `スキルを使うと、${v}%の確率で、もう一度発動します（TPは消費しません）。` },
  pursuit: { name: 'エレメントチェイス', of: 'magic', slots: 'wa', floor: 1, tint: '#ffd8a0', art: 's', at: [10, 16], to: [20, 32], w: 2.4, make: (v, o) => ({ on: { [`s${o.el}`]: v } }), text: (v, o) => `攻撃が当たると、${v}%の確率で${ELEMENTS[o.el]}属性の追撃が発生します。` },
  aurora: { name: 'オーロラ', of: 'magic', slots: 'br', floor: 4, tint: '#d8e8ff', art: 's', at: [22, 36], to: [44, 72], w: 2, make: (v, o) => ({ on: { [`n${o.el}`]: v } }), text: (v, o) => `ターンの終了時に、敵全体に${ELEMENTS[o.el]}属性のダメージ（攻撃力か魔法攻撃力の高い方の${v}%）を与えます。` },
  mastery: { name: 'マスタースキル', of: 'path', slots: 'whr', floor: 3, tint: '#ffe08a', art: 's', at: [12, 20], to: [26, 42], w: 3, make: (v, o) => ({ alter: each(PATHS[o.job][o.path].ids.filter((k) => SKILLS[k].type !== 'passive'), { power: 1 + v / 100, cost: .85 }) }), text: (v, o) => `「${PATHS[o.job][o.path].name}」の系統のスキルの威力と回復量が${v}%上がり、消費TPが15%減ります。` },
  twofold: { name: 'ダブルアクション', of: 'skill', slots: 'wa', floor: 4, tint: '#ffb8a0', art: 's', at: [55, 65], to: [68, 84], w: 2.4, make: (v, o) => ({ alter: { [o.skill]: { repeat: 2, power: v / 100 } } }), text: (v, o) => `「${SKILLS[o.skill].name}」が、続けて2回発動します（威力は${v}%）。` },
  thrift: { name: 'エコノミー', of: 'skill', slots: 'hr', floor: 2, tint: '#a0d8ff', art: 's', at: [35, 45], to: [50, 70], w: 1.6, make: (v, o) => ({ alter: { [o.skill]: { cost: 1 - v / 100, power: 1.1 } } }), text: (v, o) => `「${SKILLS[o.skill].name}」の消費TPが${v}%減り、威力が10%上がります。` },
  momentum: { name: 'ウィニングラン', slots: 'wf', floor: 3, tint: '#ff9860', art: 'sword5', at: [6, 10], to: [12, 18], make: (v) => ({ on: { momentum: v } }), text: (v) => `敵が倒れるたびに、戦闘の終了までダメージが${v}%増えます（最大5回）。` },
  execute: { name: 'フィニッシャー', slots: 'wa', floor: 6, tint: '#e06060', art: 'mace6', at: [8, 11], to: [14, 20], make: (v) => ({ on: { execute: v } }), text: (v) => `HPが${v}%以下になった通常の敵を、すぐに倒します。` },
  plaguebear: { name: 'ウィークハンター', slots: 'war', floor: 5, tint: '#a878d0', art: 'viper', at: [7, 11], to: [13, 20], make: (v) => ({ on: { perail: v } }), text: (v) => `敵の状態異常1種ごとに、ダメージが${v}%増えます。` },
  festival: { name: 'フェスティバル', slots: 'hr', floor: 5, tint: '#ffc0d8', art: 'wreath', at: [4, 7], to: [8, 13], make: (v) => ({ on: { perbuff: v } }), text: (v) => `自分にかかっている強化1種ごとに、ダメージが${v}%増えます。` },
  prismatic: { phys: true, name: 'プリズマチック', slots: 'w', floor: 4, tint: '#c0f0e8', art: 'triad', at: [10, 18], to: [24, 38], make: (v) => ({ on: { adapt: 1, atkn: v } }), text: (v) => `通常攻撃が、対象の最も弱い属性に変わり、ダメージが${v}%増えます。` },
  ironbody: { name: 'アイアンパワー', slots: 'bh', floor: 4, tint: '#a0b0c8', art: 'mail8', at: [15, 22], to: [28, 42], make: (v) => ({ on: { def2atk: v } }), text: (v) => `防御力の${v}%を、攻撃力に加えます。` },
  overflow: { name: 'オーバーフロー', slots: 'hb', floor: 4, tint: '#80c8ff', art: 'charm7', at: [12, 18], to: [22, 34], make: (v) => ({ on: { tp2mat: v } }), text: (v) => `最大TPの${v}%を、魔法攻撃力に加えます。` },
  giant: { name: 'ジャイアント', slots: 'b', floor: 6, tint: '#c89870', art: 'mail8', at: [2, 3], to: [4, 6], make: (v) => ({ on: { hp2atk: v } }), text: (v) => `最大HPの${v}%を、攻撃力に加えます。` },
  godspeed: { name: 'スピードスター', slots: 'f', floor: 3, tint: '#90f0d8', art: 'shoes9', at: [1, 2], to: [2, 3], make: (v) => ({ on: { agi2crit: v } }), text: (v) => `スピード10ごとに、クリティカル率が${v}%上がります。` },
  spellblade: { name: 'スペルブレード', slots: 'wr', floor: 6, tint: '#d090f0', art: 'sword7', at: [60, 70], to: [80, 95], make: (v) => ({ on: { both: v } }), text: (v) => `攻撃力と魔法攻撃力の低い方を、高い方の${v}%まで引き上げます。` },
  clarity: { name: 'クリアマインド', slots: 'war', floor: 2, tint: '#a0e8ff', art: 'charm13', at: [2, 3], to: [4, 7], make: (v) => ({ on: { crittp: v } }), text: (v) => `クリティカルが出ると、TPが${v}回復します。` },
  fracture: { name: 'クラック', slots: 'wa', floor: 5, tint: '#e8b090', art: 'sword8', at: [10, 14], to: [18, 26], make: (v) => ({ on: { critweak: v } }), text: (v) => `クリティカルが出ると、3ターンの間、敵が受けるダメージを${v}%増やします。` },
  lifeline: { name: 'ライフライン', slots: 'brf', floor: 2, tint: '#90f090', art: 'charm1', at: [22, 32], to: [40, 60], make: (v) => ({ on: { lifeline: v } }), text: (v) => `戦闘ごとに1度、HPが3割以下になると、すぐに${v}%回復します。` },
  stillness: { name: 'サイレンス', slots: 'ab', floor: 1, tint: '#a0b8f0', art: 'gaunt3', at: [4, 6], to: [9, 15], make: (v) => ({ on: { guardtp: v } }), text: (v) => `防御すると、TPが${v}回復します。` },
  bulwark: { name: 'グレートウォール', slots: 'ah', floor: 6, tint: '#88a0d8', art: 'gaunt8', at: [10, 15], to: [18, 28], make: (v) => ({ on: { bulwark: v } }), text: (v) => `防御すると、次に自分の番が来るまで、味方全員が受けるダメージを${v}%減らします。` },
  requital: { name: 'リベンジャー', slots: 'hr', floor: 4, tint: '#c08898', art: 'charm15', at: [25, 35], to: [45, 70], make: (v) => ({ on: { avenge: v } }), text: (v) => `味方が戦闘不能になるたびに、戦闘の終了までダメージが${v}%増えます。` },
  sunlight: { name: 'サンライト', slots: 'br', floor: 5, tint: '#ffe890', art: 'charm18', at: [1, 2], to: [2, 4], make: (v) => ({ on: { campfire: v } }), text: (v) => `味方全員のHPが、ターンごとに${v}%回復します。` },
  wellspring: { name: 'スプリング', slots: 'hr', floor: 7, tint: '#90d8ff', art: 'charm7', at: [1, 1], to: [2, 3], make: (v) => ({ on: { wellspring: v } }), text: (v) => `味方全員のTPが、ターンごとに${v}回復します。` },
  thrifty: { name: 'リサイクル', slots: 'ar', floor: 2, tint: '#c8e0a0', art: 'charm10', at: [25, 35], to: [45, 65], make: (v) => ({ on: { thrifty: v } }), text: (v) => `戦闘中に使ったアイテムが、${v}%の確率でなくなりません。` },
  freecast: { name: 'フリースペル', slots: 'hr', floor: 6, tint: '#b8c8ff', art: 'sage', at: [8, 12], to: [16, 26], make: (v) => ({ on: { freecast: v } }), text: (v) => `スキルを使うと、${v}%の確率でTPを消費しません。` },
  reckless: { name: 'ノーガード', slots: 'wab', floor: 3, tint: '#ff6848', art: 'charm9', at: [16, 22], to: [30, 45], make: (v) => ({ on: { reckless: v } }), text: (v) => `与えるダメージが${v}%増える代わりに、受けるダメージが12%増えます。` },
  looking: { name: 'リフレクション', slots: 'bh', floor: 7, tint: '#c0e0f8', art: 'charm16', at: [35, 50], to: [70, 110], make: (v) => ({ on: { mirror: v } }), text: (v) => `受けた魔法のダメージの${v}%を、使った敵に反射します。` },
  fortune: { name: 'フォーチュン', slots: 'rh', floor: 2, tint: '#fff080', art: 'riches', at: [30, 45], to: [60, 100], make: (v) => ({ on: { mf: v } }), text: (v) => `良い装備の発見率が、${v}%上がります。` },
  guardian: { name: 'ガーディアン', slots: 'br', floor: 5, tint: '#f8f0c8', art: 'charm14', open: { veil: [1, 99] }, text: '戦闘の開始後、敵の攻撃を1回だけ無効にします。' },
  /* ==== アーチャー、サモナー、双剣士、リーパー（arcana-more.js） ==== */
  ...MORE_ARCANA,
};

const SLOT = { w: 'weapon', h: 'head', b: 'body', a: 'hand', f: 'foot', r: 'acc' };
/** 装備の素体 g に付くことのある効果か */
export function fits(key, g) {
  const a = ARCANA[key]; if (![...a.slots].some((c) => SLOT[c] === g.slot) || (a.phys && ['staff', 'tome'].includes(g.kind))) return false; const j = a.job && JOBS[a.job]; if (a.job && !j) return false;
  return !j || (g.slot === 'weapon' ? j.weapon === g.kind : g.kind === 'any' || j.armor.includes(g.kind));
}
/** 値の範囲。値が決まっている効果は null */
export function arcanaRange(key, star) { const { at, to } = ARCANA[key]; return at ? at.map((v, i) => Math.round(v + (to[i] - v) * (star - 1) / 4)) : null; }

const seen = new WeakMap();
/** 装備に付いている固有効果の内容。{ key, name, tint, art, job, text, alter, grant, on, open, v }。付いていない場合は null */
export function effectOf(it) {
  const e = it?.effect; if (!e || !ARCANA[e.id]) return null; if (seen.has(e)) return seen.get(e);
  const a = ARCANA[e.id], more = a.make ? a.make(e.v, e) : {}, sub = e.el ? `（${ELEMENTS[e.el]}）` : e.skill ? `（${SKILLS[e.skill].name}）` : e.job ? `（${PATHS[e.job][e.path].name}）` : '';
  const art = a.art !== 's' ? a.art : e.skill || (e.job ? PATHS[e.job][e.path].ids[0] : `s_${e.el}`), job = a.job || (e.skill ? SKILLS[e.skill].job : e.job);
  const out = { key: e.id, name: a.name + sub, tint: a.tint, art, job, alter: a.alter, grant: a.grant, on: a.on, open: a.open, ...more, text: typeof a.text === 'function' ? a.text(e.v, e) : a.text, v: e.v }; seen.set(e, out); return out;
}
/** 身に着けている装備の固有効果の一覧。同じ効果は重複せず、値の大きい方だけが働く */
export function sourcesOf(c) {
  const all = new Map();
  for (const it of Object.values(c.equip)) {
    const e = effectOf(it); if (!e) continue; const { el, skill, job, path } = it.effect, k = [e.key, el, skill, job, path].join(), was = all.get(k); if (!was || (e.v || 0) > (was.v || 0)) all.set(k, e);
  }
  return [...all.values()];
}
/** 演出と説明に使用する、固有効果の内容。c が身に着けていない場合は、定義から求める */
export const lookOf = (c, key) => (c?.equip && sourcesOf(c).find((x) => x.key === key)) || { key, name: ARCANA[key].name, tint: ARCANA[key].tint, art: ARCANA[key].art === 's' ? 's_sp' : ARCANA[key].art, text: typeof ARCANA[key].text === 'string' ? ARCANA[key].text : '' };
/** 固有効果が影響するスキルの id（通常攻撃は含まない） */
export const touches = (e) => [...new Set([...Object.keys(e.alter || {}), ...Object.values(e.alter || {}).flatMap((a) => [a.as, a.after?.id]), ...Object.keys(e.grant || {})])].filter((k) => k && k !== 'attack');
/** 図鑑に掲載する内容。値は★1の下限から★5の上限まで、対象が装備ごとに決まる効果は、総称で表す */
export function codexOf(key) {
  const a = ARCANA[key], job = Object.keys(JOBS)[0], o = { el: 'fire', job, path: 0, skill: PATHS[job][0].ids[0] }, v = a.at && `${a.at[0]}〜${a.to[1]}`, name = { magic: `${ELEMENTS.fire}属性`, path: `「${PATHS[job][0].name}」の系統`, skill: `「${SKILLS[o.skill].name}」` }[a.of], text = typeof a.text === 'function' ? a.text(v, o) : a.text;
  return { key, name: a.name, tint: a.tint, art: a.art === 's' ? { magic: 's_fire', path: 's_buff', skill: 's_sp' }[a.of] : a.art, job: a.job, from: a.from, floor: a.floor, slots: Object.keys(SLOT).filter((c) => a.slots.includes(c)).map((c) => SLOT[c]), text: name ? text.replace(name, { magic: '特定の属性', path: '特定の系統', skill: '特定の攻撃スキル' }[a.of]) : text, note: a.of ? `対象となる${{ magic: '属性', path: '系統', skill: 'スキル' }[a.of]}は、装備ごとに異なります。` : '', range: arcanaRange(key, 1) && [1, 5].map((s) => { const [x, y] = arcanaRange(key, s); return `★${s}　${x}〜${y}`; }), alter: a.alter, grant: a.grant };
}
