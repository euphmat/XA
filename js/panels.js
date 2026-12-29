// 町と探索中の両方で使用する部品（メンバーの状態、装備の詳細、能力値、作業画面の枠）
import { app } from './app.js';
import { h, btn, coins, bar, tips, open, close, paint } from './ui.js';
import { icon } from './icons.js';
import { charFace } from './faces.js';
import { SKILLS, ITEMS, AILS, MODS, isGood } from './data.js';
import { stageOf } from './buffs.js';
import { derive, expToNext, MAX_LEVEL } from './chars.js';
import { line } from './state.js';
import { BP, FRONT, PARTY_MAX, isFront } from './rules.js';

/** 状態異常の印。short は、幅が足りない場合に絵だけを表示する */
export const ails = (c, short = false) => Object.keys(c.ail || {}).map((k) => h('span', { class: `tag ail mark ${short ? 'slim' : ''}`, title: `${AILS[k].name}：${AILS[k].text}` }, icon(`s_${k}`), short ? null : AILS[k].name));

/** 受けている強化と弱体の一覧。u は戦闘中の1体（buff を持つ）。残りのターン数が決まっている効果には、その数を添える */
export const effects = (u) => Object.entries(u.buff).filter(([k]) => MODS[k]).map(([k, b]) => { const good = isGood(k, b.v); return h('span', { class: `fx1 ${good ? 'up' : 'down'}` }, `${good ? '▲' : '▼'}${good ? MODS[k].up : MODS[k].down || MODS[k].up}${stageOf(b) > 1 ? '×2' : ''}`, Number.isFinite(b.turns) && h('small', { text: `あと${b.turns}ターン` })); });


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
/** 1行に収めた残量。名称、帯、数値の順に並べる */
function meter(c, key, v, max, cls) {
  const num = h('b', { class: cls ? '' : thin(v, max) }), line = bar(v, max, cls); flow(c, key, v, max, num, line);
  return h('div', { class: 'meter' }, h('em', { text: cls ? 'TP' : 'HP' }), line, num);
}
/** BPの印。n は現在の値、use はこれから消費する分。dry は、次のターンにBPが増加しないことを示し、次に増加するはずの印に斜線を引く */
export const pips = (n, use = 0, dry = false) => { const halt = dry && n - use < BP.max, note = `BP ${n}${use ? `（${use}を消費）` : ''}${halt ? '。次のターンは増えません' : ''}`; return h('span', { class: `bp${use ? ` lv${use}` : ''}`, role: 'img', 'aria-label': note, title: note }, Array.from({ length: BP.max }, (_, i) => h('i', { class: i >= n ? (halt && i === n ? 'halt' : '') : i >= n - use ? 'use' : 'on' }))); };
/** 後衛スキルが蓄えている値の印。[スキルの id, 値, 上限] */
const keepChip = ([id, v, top]) => { const text = `${SKILLS[id].keep[1]} ${id === 'backlash' ? `${v}%` : `${v}/${top}`}`; return h('span', { class: `chip keep ${v >= top ? 'full' : ''}`, title: `${SKILLS[id].name}　${text}`, 'aria-label': text }, icon(id), String(v)); };
/**
 * 味方の状態。上段が前衛、下段が後衛で、上下に並ぶ2人が交代の組になる。on は操作中の仲間。
 * view(仲間) は、戦闘で再生中の値（hp、tp、ail、bp、use、dry、keep）を返す。省略した場合は現在の値を使用し、BPの代わりにLvを添える。
 * keep は、後衛スキルが蓄えている値（rear-acts.js の stored）。
 * pick(仲間) を渡すと、対象を選ぶための札になる。{ onpick, onsee, first, off } を返す
 */
export function ranks(seats, { on = null, view = (c) => c, pick = null } = {}) {
  return h('div', { class: `ranks ${pick ? 'picking' : ''}` }, Array.from({ length: PARTY_MAX }, (_, i) => {
    const c = seats[i], front = isFront(i), row = front ? 'front' : 'rear'; if (!c) return h('div', { class: `member void ${row}`, text: '空き' });
    const d = derive(c), v = view(c), { hp, tp } = v, down = hp <= 0, marks = [...(down ? [h('span', { class: 'state', text: '戦闘不能' })] : [...(v.keep || []).map(keepChip), ...ails(v, true)])];
    const kids = [h('div', { class: 'who1' }, charFace(c, front ? 3 : 2, down ? 'down' : 'idle')), h('div', { class: 'vitals' }, h('div', { class: 'name' }, h('span', { text: c.name }), marks, v.bp === undefined ? h('small', { class: 'lv', text: `Lv${c.lv}` }) : !down && pips(v.bp, v.use, !!(v.dry || v.use))), h('div', { class: 'meters' }, meter(c, 'hp', hp, d.hp, ''), meter(c, 'tp', tp, d.tp, 'tp')))];
    const cls = `member ${row} ${c === on ? 'on' : ''} ${down ? 'ko' : ''}`; if (!pick) return h('div', { class: cls }, kids);
    const { onpick, ...o } = pick(c); return btn(kids, onpick, { ...o, class: cls, aria: `${c.name}　HP ${hp}/${d.hp}　TP ${tp}/${d.tp}` });
  }));
}
/** 町と探索で、下端に表示するメンバーの状態。位置と見た目は、戦闘中と同じにする */
export const partyStrip = (seats = line(app.g)) => h('div', { class: 'crewbar' }, ranks(seats));

/** 画面いっぱいの作業画面。hint は下端に表示する説明、rows は行の高さの配分 */
export function sheet(title, build, { back, pic, hint = '', rows = 'minmax(0,1fr)' } = {}) {
  const body = h('div', { class: 'cols body', style: `grid-template-rows:${rows}` }), head = h('div', { class: 'head' }), foot = h('div', { class: 'foot-bar' }), box = h('div', { class: 'page' }, head, body, foot);
  const end = () => { close(); back?.(); };
  const redraw = () => { paint(head, [h('h2', { class: 'cap' }, pic && icon(pic), title), h('div', { class: 'row', style: 'gap:24px' }, coins(app.g.gold, 'big'), btn('戻る', end, { class: 'tab', k: 'back', se: 'back', skip: true }))]); paint(body, build(redraw)); foot.replaceChildren(h('span', { text: hint }), tips(body.querySelector('[role=tablist], [data-cycle]') && ['Q E', 'L R', '切り替え'], ['Enter', 'A', '決定'], ['Esc', 'B', '戻る'])); };
  const layer = open(box, { back: end }); redraw(); (layer.querySelector('.cols button[data-first]') || layer.querySelector('.cols button:not([disabled], .tab)') || layer.querySelector('.cols button'))?.focus({ preventScroll: true });
  return { redraw, end };
}
/** 能力値の表。full を false にすると、別の欄で表示する項目（HP、TP、次のレベルまで、SP）を省く */
export function statTable(c, full = true) {
  const d = derive(c), r = (a, b, x, y) => h('tr', null, h('td', { text: a }), h('td', { text: b }), h('td', { text: x, style: 'text-align:left;padding-left:24px' }), h('td', { text: y }));
  return h('table', { class: 'stats' }, full && r('HP', `${c.hp}/${d.hp}`, 'TP', `${c.tp}/${d.tp}`), r('攻撃力', d.atk, '防御力', d.def), r('魔法攻撃力', d.mat, '魔法防御力', d.mdf), r('パワー', d.str, 'タフネス', d.vit), r('マジック', d.int, 'スピード', d.agi), r('ラック', d.luk, 'クリティカル率', `${Math.round(d.crit)}%`), full && r('次のLvまで', c.lv >= MAX_LEVEL ? '—' : expToNext(c.lv) - c.exp, 'SP', c.sp));
}

/* ---- 対象の選択 ---- */
/** 仲間の札を、前衛と後衛の2段に並べる。card(仲間, 枠) は札を返す。open を指定すると、空いている枠も card で作成する */
export const seating = (seats, card, open = false) => h('div', { class: 'seating' }, ['前衛', '後衛'].flatMap((t, r) => [h('span', { class: 'rank', text: t }), ...Array.from({ length: FRONT }, (_, i) => { const n = r * FRONT + i, c = seats[n]; return c || open ? card(c, n) : h('span', { class: 'vacant', text: '空き' }); })]));
export function pickAlly(title, ok, done, back) {
  open(h('div', { class: 'win who-win' }, h('h2', { text: title }), ranks(line(app.g), { pick: (c) => ({ onpick: () => { close(); done(c); }, off: ok(c) ? false : '対象にできません。' }) })), { back: () => { close(); back?.(); } });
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
