// 文章の色付け。説明文に含まれる語を意味ごとに分類し、色とアイコンを付ける。色は css/deco.css の .w-（分類の名前）が決める
// 画面に固定で表示する名称（攻撃力、経験値など）も、同じ対応表（TERM）を使用する
import { icon, ELEM_TINT, ITEM_TINT } from './icons.js';
import { ELEMENT, AIL, ITEMS, ENEMIES, AREAS } from './data.js';

/**
 * 語の分類ごとの、アイコンと色の分類。{ 名前: [アイコン, 分類] }
 * HP 赤、TP 水色、BP と攻撃 オレンジ、魔法 紫、防御 青、スピード 緑、クリティカルと所持金 金、回復 緑、復活 桃、上昇 黄、低下 藤、敵 赤、味方 青
 */
export const TERM = {
  hp: ['s_hp', 'hp'], tp: ['s_tp', 'tp'], bp: ['s_bp', 'bp'], sp: ['s_sp', 'sp'], lv: ['s_up', 'up'], exp: ['s_exp', 'exp'], gold: ['s_gold', 'gold'],
  atk: ['s_atk', 'atk'], mat: ['s_matk', 'mat'], def: ['s_def', 'def'], mdf: ['s_mdef', 'mdf'], agi: ['s_agi', 'agi'], crit: ['s_crit', 'crit'],
  str: ['s_str', 'atk'], vit: ['s_vit', 'def'], int: ['s_int', 'mat'], luk: ['s_luk', 'crit'],
  heal: ['s_heal', 'heal'], revive: ['s_revive', 'revive'], up: ['s_up', 'up'], down: ['s_down', 'down'], guard: ['s_shield', 'def'], hurt: ['s_atk', 'atk'], crack: ['s_crack', 'crack'],
  turn: ['s_turn', 'turn'], odds: ['s_dice', 'odds'], ko: ['s_ko', 'ko'], ail: [null, 'ail'], foe: [null, 'foe'], ally: [null, 'ally'], all: ['s_men', 'ally'], summon: [null, 'summon'], trap: [null, 'trap'], num: [null, 'num'], name: [null, 'name'],
  floor: ['s_floor', 'place'], map: ['s_map', 'place'], place: [null, 'place'], stuff: ['s_mat', 'stuff'], day: ['s_day', 'day'], men: ['s_men', 'ally'],
};

/* ---- 語の一覧 ---- */
const KIND = { 斬撃: 'cut', 斬: 'cut', 突き: 'stab', 突: 'stab', 打撃: 'bash', 打: 'bash', ...Object.fromEntries(Object.entries(ELEMENT).filter(([, e]) => e.kind !== 'arms').map(([k, e]) => [e.name, k])) };
const any = (l) => `(?:${[...l].sort((a, b) => b.length - a.length).join('|')})`, EL = any(Object.keys(KIND)), SIZE = '(?:の?(?:特大の|大きな|追加|連続))*の?', N = '(?:\\d[\\d,]*(?:\\.\\d+)?)', BIG = '(?:特大の|大きな|強力な|強い)?', MUCH = `(?:(?:大きく|少し|中程度|さらに|完全に|すべて|全)?(?:${N}(?:%|倍)?)?)`;
const AILMENT = Object.fromEntries(Object.entries(AIL).map(([k, n]) => [n, k])), FOE = new Set(Object.values(ENEMIES).map((e) => e.name)), ITEM = Object.fromEntries(Object.entries(ITEMS).map(([k, x]) => [x.name, k])), AREA = new Set(Object.values(AREAS).map((a) => a.name));
/** 語の前後の文字による除外。kata は長いカタカナ語の一部、lone は熟語の一部を対象外とし、after は直前に置ける文字を限定する */
const KATA = /[ァ-ヶー]/, HAN = /[\u4e00-\u9fff々]/, GROW = /[をがもはくに度常%\d、。　]/;
/** [正規表現, TERM の名前または関数, 除外の条件]。上にあるものを優先する */
const RULES = [
  ['「[^」]*」', 'name'],
  [any(Object.keys(ITEM)), (t) => ({ icon: ITEM[t], tint: ITEM_TINT[ITEM[t]] }), 'kata'],
  [any(FOE), 'foe', 'kata'], [any(AREA), 'place', 'kata'],
  [`受ける(?:[^、。]{0,6})ダメージを[^、。]{0,6}減ら(?:します|し|す)`, 'guard'],
  [`${BIG}${EL}(?:属性)?${SIZE}ダメージ|${EL}属性|${EL}(?=(?:属性)?(?:[、と・]${EL}(?:属性)?)*(?:以外）?)?${SIZE}(?:ダメージ|属性|魔法|矢|力))`, (t) => { const k = KIND[t.match(EL_AT)[0]]; return { icon: `s_${k}`, tint: ELEM_TINT[k] }; }, 'lone'],
  [any(Object.keys(AILMENT)), (t) => ({ icon: `s_${AILMENT[t]}`, tone: `ail-${AILMENT[t]}` })],
  ['状態異常', 'ail'], ['戦闘不能', 'ko'],
  [`${MUCH}回復(?:量|力|薬)?|治療|治(?:します|[しすりる])`, 'heal'], ['復活|よみがえ', 'revive'],
  ['最大HP|HP', 'hp'], ['最大TP|TP', 'tp'], ['BP|MAXブースト|ブースト', 'bp'], ['SP|スキルポイント', 'sp'],
  ['魔法攻撃力|マジック', 'mat', 'kata'], ['魔法防御力', 'mdf'], ['攻撃力|パワー', 'atk', 'kata'], ['防御力|タフネス', 'def', 'kata'], ['スピード|回避率|命中率', 'agi', 'kata'], ['クリティカル率?|ラック', 'crit', 'kata'],
  [`${MUCH}(?:上が(?:ります|り|る)|上げ(?:ます|る)?|増え(?:ます|る)?|増や(?:します|し)?|高め(?:ます|る)?|高まり(?:ます)?|アップ)`, 'up', 'after'],
  [`${MUCH}(?:下が(?:ります|り|る)|下げ(?:ます|る)?|減ら(?:します|し)?|減り(?:ます)?)`, 'down', 'after'],
  [`(?:${N}%の|一定|高)確率`, 'odds'], [`(?:次の)?${N}?ターン(?:の間|後|ごと)?`, 'turn', 'kata'],
  ['シールド', 'guard', 'kata'], ['ブレイク', 'crack', 'kata'],
  ['物理攻撃|通常攻撃|反撃|カウンター|追撃|追い打ち|威力|無視', 'hurt', 'kata'], ['(?:与える)?(?:特大の|大きな|強力な|追加|連続)?ダメージ', 'hurt'], ['魔法', 'mat'],
  ['味方全員|前衛全員|後衛全員|全員', 'all'], ['味方1人|味方|仲間|自分|前衛|後衛', 'ally'], ['敵全体|敵1体|強敵|ボス|敵', 'foe', 'kata lone'], ['召喚獣|精霊|幻獣', 'summon'], ['ワナ', 'trap', 'kata'],
  ['経験値', 'exp'], [`${N}G|所持金|ゴールド`, 'gold', 'kata'], [`地下${N}階|${N}階`, 'floor'], ['地図', 'map'], ['素材', 'stuff'],
  [`${N}(?:%|倍|回ずつ|回|体|人|つ|個|割|本|連続|歩|枚|種|件|点|段階)?`, 'num'],
];
const EL_AT = new RegExp(EL), ALL = new RegExp(RULES.map(([r]) => `(${r})`).join('|'), 'g');
/** 語として扱わない場合は true */
function skip(rule = '', s, at, t) {
  const a = s[at - 1] || '', b = s[at + t.length] || '';
  return (rule.includes('kata') && ((KATA.test(a) && KATA.test(t[0])) || (KATA.test(b) && KATA.test(t[t.length - 1])))) || (rule.includes('lone') && HAN.test(a)) || (rule.includes('after') && !/^[\d大少中さ完す全]/.test(t) && a !== '' && (!GROW.test(a) || (/^下が/.test(t) && a === 'に')));
}
const memo = new Map();
/** 文章を、[文字, { icon, tone, tint } または null] の並びに分ける。文字をすべてつなぐと、元の文章に戻る */
export function parse(s) {
  let l = memo.get(s); if (l) return l; l = []; let last = 0;
  const plain = (to) => { if (to > last) l.push([s.slice(last, to), null]); };
  for (const m of s.matchAll(ALL)) {
    const t = m[0], [, kind, rule] = RULES[m.findIndex((x, i) => i && x !== undefined) - 1]; if (!t || skip(rule, s, m.index, t)) continue;
    plain(m.index); last = m.index + t.length; const w = typeof kind === 'function' ? kind(t) : { icon: TERM[kind][0], tone: TERM[kind][1] }; l.push([t, w]);
  }
  plain(s.length); memo.set(s, l); return l;
}

/** 見出しの文字に対応するアイコン */
export const HEADS = {
  ステータス: 's_up', 現在の装備: 'm_equip', 装備と追加効果: 'm_equip', 発動中のユニーク効果: 's_buff', '性能と、現在の装備との差': 's_up', 装備した場合の変化: 's_up', メンバーが装備できる品: 'm_equip', そのほかの品: 'm_equip', メンバーが装備できない品: 'm_equip', 未鑑定の装備: 'm_help',
  スキルを習得する仲間: 'm_skill', 習得済みのスキル: 'm_skill', 探索中に使用できるスキル: 'm_spell', 後衛スキル: 'm_swap', 極められる3つの道: 'm_skill', アイテム: 'm_bag', 素材: 's_mat', 納品できる素材: 's_mat', まもなく並ぶ品: 'm_deliver', 本日の品: 'm_chest',
  冒険の記録: 'm_record', 地図の探索率: 's_map', 地図: 's_map', 探索の記録: 'm_record', 設定: 'm_sound', メンバー: 's_men', 待機中: 's_men', 登録している冒険者: 's_men', 職業: 'm_reg', 外見: 'm_form', 名前: 'm_talk',
  ご請求の内訳: 's_gold', 受注中のクエスト: 'm_quest', 強敵とエリアボス: 's_ko', 報酬: 'm_gold', 戦利品: 'm_chest', 今回の戦利品: 'm_chest',
};

/* ---- 表示 ---- */
const span = (cls, text, style) => { const e = document.createElement('span'); e.className = cls; if (style) e.style.cssText = style; if (text !== undefined) e.textContent = text; return e; };
/** 文字の高さに揃えたアイコン */
export const glyph = (id) => icon(id, id.startsWith('s_') ? 2 : 1, 'gl');
/** 説明文に、色とアイコンを付ける。アイコンは、文中で最初に現れた語だけに添える。icons を false にすると、色だけを付ける */
export function rich(s, { icons = true } = {}) {
  const seen = new Set();
  return parse(String(s ?? '')).map(([t, w]) => {
    if (!w) return t; const e = span(`w ${w.tone ? `w-${w.tone}` : ''} ${t.length < 9 ? 'nb' : ''}`, undefined, w.tint && `--w:${w.tint}`);
    if (icons && w.icon && !seen.has(w.icon)) { seen.add(w.icon); e.append(glyph(w.icon)); } e.append(t); return e;
  });
}
/** 名称に、対応するアイコンと色を付ける。id は TERM の名前 */
export function term(id, text) { const [i, tone] = TERM[id], e = span(`term w w-${tone}`); if (i) e.append(glyph(i)); e.append(text); return e; }
