// 町と探索中の両方で使用する部品（メンバーの状態、装備の詳細、能力値、作業画面の枠）
import { app } from './app.js';
import { h, btn, plate, coins, bar, tips, open, close, paint, enter } from './ui.js';
import { icon, slot, gearSlot, skillSlot } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, AFFIXES, AILS, RARITY, MODS, isGood } from './data.js';
import { stageOf } from './buffs.js';
import { effectOf, touches } from './arcana.js';
import { GROUPS } from './affixes.js';
import { STAR_MAX } from './gear.js';
import { derive, expToNext, MAX_LEVEL } from './chars.js';
import { gearName, gearColor, rarityName, affixText, markText, effectRange, qualityOf, isTop, starOf, canEquip, BASE_LABEL } from './items.js';
import { line } from './state.js';
import { BP, FRONT, PARTY_MAX, isFront } from './rules.js';

/** 状態異常の印。short は、幅が足りない場合に絵だけを表示する */
export const ails = (c, short = false) => Object.keys(c.ail || {}).map((k) => h('span', { class: `tag ail mark ${short ? 'slim' : ''}`, title: `${AILS[k].name}：${AILS[k].text}` }, icon(`s_${k}`), short ? null : AILS[k].name));

/** 受けている強化と弱体の一覧。u は戦闘中の1体（buff を持つ）。残りのターン数が決まっている効果には、その数を添える */
export const effects = (u) => Object.entries(u.buff).filter(([k]) => MODS[k]).map(([k, b]) => { const good = isGood(k, b.v); return h('span', { class: `fx1 ${good ? 'up' : 'down'}` }, `${good ? '▲' : '▼'}${good ? MODS[k].up : MODS[k].down || MODS[k].up}${stageOf(b) > 1 ? '×2' : ''}`, Number.isFinite(b.turns) && h('small', { text: `あと${b.turns}ターン` })); });

/** 2種以上にかかっている場合は、名称を省き、印だけを並べる */
const many = (c) => Object.keys(c.ail || {}).length > 1;

/* ---- メンバーの状態。数値の増減は、連続的に変化させて表示する ---- */
const shown = new WeakMap(), ease = (k) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
const at = (from, to, t, wait, ms) => from + (to - from) * ease((performance.now() - t - wait) / ms);
/** 表示中の値を求める。値が変化した場合は、その時点の表示値から新しい値へ向かう。lag は、遅れて追い付く帯の値 */
function track(c, key, to) {
  const all = shown.get(c) || {}; shown.set(c, all); const s = all[key] ||= { from: to, lag: to, to, t: -1e4 };
  const value = () => at(s.from, s.to, s.t, 0, 320), lag = () => Math.max(s.to, at(s.lag, s.to, s.t, 260, 520));
  if (s.to !== to) { const v = value(), l = lag(); Object.assign(s, { from: v, lag: l, to, t: performance.now() }); }
  return { value, lag, done: () => performance.now() - s.t > 800 };
}
let watch = [];
function animate() { watch = watch.filter((w) => w()); if (watch.length) requestAnimationFrame(animate); }
/** 値の変化を、数値 num と帯 line に滑らかに反映する */
function flow(c, key, v, max, num, line) {
  const tr = track(c, key, v), [lag, fill] = line.children;
  const put = () => { const x = tr.value(), w = (n) => `${Math.max(0, Math.min(100, n / max * 100))}%`; num.textContent = Math.round(x); fill.style.width = w(x); lag.style.width = w(tr.lag()); };
  put(); if (!tr.done()) { if (!watch.length) requestAnimationFrame(animate); watch.push(() => { if (!num.isConnected) return false; put(); return !tr.done(); }); }
}
const thin = (v, max) => (v / max <= .25 ? 'low' : v / max <= .5 ? 'mid' : '');
/** 残量の行（数値と帯） */
function gauge(c, key, v, max, cls) {
  const num = h('b', { class: cls ? '' : thin(v, max) }), line = bar(v, max, cls); flow(c, key, v, max, num, line);
  return [h('div', { class: `q ${cls ? 't' : ''}` }, icon(cls ? 's_tp' : 's_hp'), h('em', { text: cls ? 'TP' : 'HP' }), num, h('small', { text: `/${max}` })), line];
}
/** 1行に収めた残量。名称、帯、数値の順に並べる */
function meter(c, key, v, max, cls) {
  const num = h('b', { class: cls ? '' : thin(v, max) }), line = bar(v, max, cls); flow(c, key, v, max, num, line);
  return h('div', { class: 'meter' }, h('em', { text: cls ? 'TP' : 'HP' }), line, num);
}
/** BPの印。n は現在の値、use はこれから消費する分。dry は、次のターンにBPが増加しないことを示し、次に増加するはずの印に斜線を引く */
export const pips = (n, use = 0, dry = false) => { const halt = dry && n - use < BP.max, note = `BP ${n}${use ? `（${use}を消費）` : ''}${halt ? '。次のターンは増加しません' : ''}`; return h('span', { class: `bp${use ? ` lv${use}` : ''}`, role: 'img', 'aria-label': note, title: note }, Array.from({ length: BP.max }, (_, i) => h('i', { class: i >= n ? (halt && i === n ? 'halt' : '') : i >= n - use ? 'use' : 'on' }))); };
/** 後衛スキルが蓄えている値の印。[スキルの id, 値, 上限] */
const keepChip = ([id, v, top]) => { const text = `${SKILLS[id].keep[1]} ${id === 'backlash' ? `${v}%` : `${v}/${top}`}`; return h('span', { class: `chip keep ${v >= top ? 'full' : ''}`, title: `${SKILLS[id].name}　${text}`, 'aria-label': text }, icon(id), String(v)); };
/** メンバーの状態。上段が前衛、下段が後衛で、上下に並ぶ2人が交代の組になる。seats は8つの枠（空いている枠は null） */
export function partyStrip(seats = line(app.g)) {
  return h('div', { class: 'party' }, Array.from({ length: PARTY_MAX }, (_, i) => {
    const c = seats[i], front = isFront(i); if (!c) return h('div', { class: `pc void ${front ? '' : 'rear'}` }, h('span', { class: 'sub', text: front ? '前衛　空き' : '後衛　空き' }));
    const d = derive(c), { hp, tp } = c, low = hp > 0 && hp <= d.hp * .25, short = !front || c.name.length > 4, state = ails(c, short || many(c)), color = hp <= 0 ? '#5a6078' : low ? '#d8503c' : front ? '#6f8a62' : '#4f7c8c';
    const face = slot(charFace(c, front ? 3 : 2, hp <= 0 ? 'down' : 'idle'), { color, z: front ? 3 : 2 }), extra = hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : state.length ? state : c.sp > 0 ? h('span', { class: 'chip', style: 'color:#ffe08a', title: '残りSP' }, icon('s_sp'), String(c.sp)) : null;
    const name = h('span', { text: c.name }), state_ = h('span', { class: 'row', style: 'gap:3px;flex:none' }, extra), cls = `pc ${hp <= 0 ? 'ko' : low ? 'low' : ''}`;
    if (front) return h('div', { class: cls }, h('div', { class: 'face' }, face, h('span', { class: 'lv', text: `Lv${c.lv}` }), h('span', { class: 'job', text: JOBS[c.job].name })),
      h('div', null, h('div', { class: 'n' }, name, state_), gauge(c, 'hp', hp, d.hp, ''), gauge(c, 'tp', tp, d.tp, 'tp'), bar(c.lv >= MAX_LEVEL ? 1 : c.exp, c.lv >= MAX_LEVEL ? 1 : expToNext(c.lv), 'exp')));
    return h('div', { class: `${cls} rear` }, h('div', { class: 'face' }, face), h('div', null, h('div', { class: 'n' }, name, state_, h('span', { class: 'job', title: JOBS[c.job].name, text: `Lv${c.lv}` })), h('div', { class: 'two' }, h('div', null, gauge(c, 'hp', hp, d.hp, '')), h('div', null, gauge(c, 'tp', tp, d.tp, 'tp')))));
  }));
}
/**
 * 戦闘中の味方の状態。上段が前衛、下段が後衛で、上下に並ぶ2人が交代の組になる。on は操作中の仲間。
 * view(仲間) は、再生中の値（hp、tp、ail、bp、use、dry、keep）を返す。keep は、後衛スキルが蓄えている値（rear-acts.js の stored）。
 * pick(仲間) を渡すと、対象を選ぶための札になる。{ onpick, onsee, first, off } を返す
 */
export function ranks(seats, { on = null, view, pick = null }) {
  return h('div', { class: `ranks ${pick ? 'picking' : ''}` }, Array.from({ length: PARTY_MAX }, (_, i) => {
    const c = seats[i], front = isFront(i), row = front ? 'front' : 'rear'; if (!c) return h('div', { class: `member void ${row}`, text: '空き' });
    const d = derive(c), v = view(c), { hp, tp } = v, down = hp <= 0, marks = [...(down ? [h('span', { class: 'state', text: '戦闘不能' })] : [...(v.keep || []).map(keepChip), ...ails(v, true)])];
    const kids = [h('div', { class: 'who1' }, charFace(c, front ? 3 : 2, down ? 'down' : 'idle')), h('div', { class: 'vitals' }, h('div', { class: 'name' }, h('span', { text: c.name }), marks, !down && pips(v.bp, v.use, !!(v.dry || v.use))), h('div', { class: 'meters' }, meter(c, 'hp', hp, d.hp, ''), meter(c, 'tp', tp, d.tp, 'tp')))];
    const cls = `member ${row} ${c === on ? 'on' : ''} ${down ? 'ko' : ''}`; if (!pick) return h('div', { class: cls }, kids);
    const { onpick, ...o } = pick(c); return btn(kids, onpick, { ...o, class: cls, aria: `${c.name}　HP ${hp}/${d.hp}　TP ${tp}/${d.tp}` });
  }));
}
/** 仲間を選ぶための札 */
export function allyPlate(c, onpick, o = {}) {
  const d = derive(c), row = (id, v, m, cls) => h('span', { class: 'gauge' }, icon(id), h('span', { class: 'grow' }, bar(v, m, cls)), h('b', { text: v }));
  const short = true;
  return plate([h('span', { text: c.name }), c.hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : ails(c, short || many(c))], onpick, { class: 'ally', icon: slot(charFace(c, 3, c.hp > 0 ? 'idle' : 'down')), c: '#4c78c0', sub: [row('s_hp', c.hp, d.hp, ''), row('s_tp', c.tp, d.tp, 'tp')], ...o });
}

const diff = (a, b) => (a === b ? '' : h('span', { class: a > b ? 'good' : 'bad', text: `${a > b ? '▲' : '▼'}${Math.abs(a - b)}` }));
/** 等級。黄色い星の数で表す。short は、一覧に使用する短い表記 */
export const stars = (it, short = false) => { const n = starOf(it); return h('span', { class: 'stars', role: 'img', 'aria-label': `等級${n}`, title: `等級${n}（最大${STAR_MAX}）` }, short ? `★${n}` : [h('i', { text: '★'.repeat(n) }), h('s', { text: '★'.repeat(STAR_MAX - n) })]); };
/** 一覧の右側に添える、等級とレア度 */
export const gearRank = (it) => h('span', { class: 'row', style: 'gap:10px' }, stars(it, true), h('span', { class: 'sub', text: rarityName(it) }));
/** 装備できる職業の表記 */
const wearers = (g) => { const l = Object.keys(JOBS).filter((j) => (g.slot === 'weapon' ? JOBS[j].weapon === g.kind : g.kind === 'any' || JOBS[j].armor.includes(g.kind))); return l.length === Object.keys(JOBS).length ? '全職業' : `${l.map((j) => JOBS[j].name).join('・')}${g.slot === 'weapon' ? '専用' : '用'}`; };
/** 値の範囲の表記が、途中で折り返されないようにする */
const ranged = (s) => { const i = s.indexOf('['); return i < 0 ? [s] : [s.slice(0, i), h('span', { style: 'white-space:nowrap', text: s.slice(i) })]; };
/** 付加性能の一覧。印の色は、性能の分類を表す */
export const affixRows = (it, full = true) => it.affixes.map((a) => { const top = !a.up && isTop(it, a); return h(full ? 'li' : 'div', { class: `affix ${a.up ? 'up' : top ? 'top' : ''}` }, h('i', { class: 'gem', style: `--c:${GROUPS[AFFIXES[a.id].g].color}` }), h('span', null, ...ranged(affixText(a, full ? it : null))), a.up ? h('b', { class: 'max wake', text: '覚醒' }) : top && h('b', { class: 'max', text: '最高値' })); });

/** 固有効果の説明。変化するスキルを並べ、c を渡すと、未習得のスキルを区別する */
function effectBox(it, c) {
  const u = effectOf(it), ids = touches(u), only = u.job && JOBS[u.job].name, range = effectRange(it), many = ids.length > 6;
  return h('div', { class: 'uniq-box', style: `--c:${u.tint}` }, h('div', { class: 'row sp' }, h('b', null, h('i', { class: 'gem' }), `固有効果「${u.name}」`), only && h('span', { class: `tag ${c && c.job !== u.job ? 'ail' : ''}`, text: `${only}向け` })), h('p', null, u.text, range && h('small', { class: 'sub', text: `　${range}` })),
    ids.length > 0 && h('div', { class: many ? 'touch many' : 'touch' }, ids.map((k) => { const s = SKILLS[k], lost = c && s.job === c.job && !c.skills[k] && !u.grant?.[k]; return h('span', { class: lost ? 'lost' : '', title: s.name }, skillSlot(k, s, many ? { z: 1 } : {}), !many && h('span', null, s.name, lost && h('small', { text: '未習得' }))); })));
}
/** 装備の詳細。c を渡すと、現在の装備との差を表示する */
export function gearCard(it, c, slot) {
  const g = GEAR[it.base], rows = [], fx = effectOf(it), q = qualityOf(it), mark = markText(it);
  if (c && canEquip(c.job, it)) {
    const now = derive(c), then = derive({ ...c, equip: { ...c.equip, [slot || g.slot]: it } }); now.crit = Math.round(now.crit); then.crit = Math.round(then.crit);
    for (const [k, n] of [['atk', '攻撃力'], ['mat', '術攻撃力'], ['def', '防御力'], ['mdf', '術防御力'], ['hp', '最大HP'], ['tp', '最大TP'], ['agi', '速'], ['crit', '会心率']]) if (now[k] !== then[k]) rows.push(h('tr', null, h('td', { text: n }), h('td', { text: `${now[k]} → ${then[k]}` }), h('td', null, diff(then[k], now[k]))));
  }
  return [h('div', { class: 'row', style: 'gap:14px;margin-bottom:8px' }, gearSlot(it, 3), h('div', { class: 'grow' }, h('div', { style: `color:${gearColor(it)};font-size:26px;line-height:1.3`, text: gearName(it) }), stars(it), h('div', { class: 'row wrap', style: 'gap:4px 8px;margin-top:4px' }, h('span', { class: 'tag', style: `background:${RARITY[it.rarity].color};color:#10201c`, text: rarityName(it) }), h('span', { class: 'tag', text: SLOTS[g.slot] }), h('span', { class: 'tag', text: wearers(g) }), q !== null && h('span', { class: `tag ${q >= 80 ? 'fine' : ''}`, title: '付加性能と固有効果の値の、範囲の中での位置', text: `品質 ${q}%` })))),
    h('ul', null, h('li', { class: 'basics' }, Object.entries(it.stats).map(([k, v]) => h('span', null, `${BASE_LABEL[k]} `, h('b', { text: v })))), mark && h('li', { class: 'affix trait' }, h('i', { class: 'gem' }), h('span', { text: mark }), h('small', { text: '特性' })), affixRows(it)), fx && effectBox(it, c),
    rows.length ? h('div', { class: 'box' }, h('table', null, rows)) : null];
}

/** 獲得時に、光の演出と効果音の対象とする品か */
export const isFine = (it) => !!it.effect || it.rarity >= 2;
/** 獲得した装備の詳細。レア度「稀」以上の品と、固有効果の付いた品には、光の柱を添える。i は登場の順番 */
export function lootCard(it, i = 0) {
  const fresh = it.effect && app.g.arcana?.[it.effect.id] === it.uid;
  return h('div', { class: `box loot ${it.effect || it.rarity >= 3 ? 'glow' : ''}`, style: `--c:${gearColor(it)};--d:${i * 160}ms` }, h('div', { class: 'beam', 'aria-hidden': 'true' }), fresh && h('p', { class: 'fresh' }, h('b', { text: '新発見' }), '固有効果を図鑑に登録しました。'), gearCard(it));
}

/** 画面いっぱいの作業画面。hint は下端に表示する説明、rows は行の高さの配分 */
export function sheet(title, build, { back, pic, hint = '', rows = 'minmax(0,1fr)' } = {}) {
  const body = h('div', { class: 'cols body', style: `grid-template-rows:${rows}` }), head = h('div', { class: 'head' }), foot = h('div', { class: 'foot-bar' }), box = h('div', { class: 'page' }, head, body, foot);
  const end = () => { close(); back?.(); };
  const redraw = () => { paint(head, [h('h2', { class: 'cap' }, pic && icon(pic), title), h('div', { class: 'row', style: 'gap:24px' }, coins(app.g.gold, 'big'), btn('戻る', end, { class: 'tab', k: 'back', se: 'back', skip: true }))]); paint(body, build(redraw)); foot.replaceChildren(h('span', { text: hint }), tips(body.querySelector('[role=tablist], [data-cycle]') && ['Q E', 'L R', '切り替え'], ['Enter', 'A', '決定'], ['Esc', 'B', '戻る'])); };
  const layer = open(box, { back: end }); redraw(); (layer.querySelector('.cols button[data-first]') || layer.querySelector('.cols button:not([disabled], .tab)') || layer.querySelector('.cols button'))?.focus({ preventScroll: true });
  return { redraw, end };
}
export function statTable(c) {
  const d = derive(c), r = (a, b, x, y) => h('tr', null, h('td', { text: a }), h('td', { text: b }), h('td', { text: x, style: 'text-align:left;padding-left:24px' }), h('td', { text: y }));
  return h('table', { class: 'stats' }, r('HP', `${c.hp}/${d.hp}`, 'TP', `${c.tp}/${d.tp}`), r('攻撃力', d.atk, '防御力', d.def), r('術攻撃力', d.mat, '術防御力', d.mdf), r('力', d.str, '体', d.vit), r('知', d.int, '速', d.agi), r('運', d.luk, '会心率', `${Math.round(d.crit)}%`), r('次のLvまで', c.lv >= MAX_LEVEL ? '—' : expToNext(c.lv) - c.exp, 'SP', c.sp));
}

/* ---- 対象の選択 ---- */
/** 仲間の札を、前衛と後衛の2段に並べる。card(仲間, 枠) は札を返す。open を指定すると、空いている枠も card で作成する */
export const seating = (seats, card, open = false) => h('div', { class: 'seating' }, ['前衛', '後衛'].flatMap((t, r) => [h('span', { class: 'rank', text: t }), ...Array.from({ length: FRONT }, (_, i) => { const n = r * FRONT + i, c = seats[n]; return c || open ? card(c, n) : h('span', { class: 'vacant', text: '空き' }); })]));
export function pickAlly(title, ok, done, back) {
  open(enter(h('div', { class: 'win list', style: 'left:90px;width:1100px;top:50%;translate:0 -50%;gap:14px' }, h('h2', { text: title }), seating(line(app.g), (c) => allyPlate(c, () => { close(); done(c); }, { off: ok(c) ? false : '対象にできません。' })))), { back: () => { close(); back?.(); } });
}
/** アイテムを、戦闘以外で使用する。効果がない場合は、その理由を返す。l は対象の一覧 */
export function useItem(id, l) {
  const g = app.g, it = ITEMS[id]; let done = false;
  for (const c of l) {
    const d = derive(c), was = JSON.stringify([c.hp, c.tp, c.ail]); if (it.revive ? c.hp > 0 : c.hp <= 0) continue;
    if (it.heal || it.full) c.hp = it.full ? d.hp : Math.min(d.hp, c.hp + it.heal); if (it.tp || it.full) c.tp = it.full ? d.tp : Math.min(d.tp, c.tp + it.tp); if (it.cure) c.ail = {};
    if (it.revive) c.hp = Math.max(1, Math.round(d.hp * it.revive)); done ||= was !== JSON.stringify([c.hp, c.tp, c.ail]);
  }
  if (!done) return '効果がありません。'; g.bag[id]--; return null;
}
