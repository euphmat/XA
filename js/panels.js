// 町と探索中の両方で使用する部品（メンバーの状態、装備の詳細、能力値、作業画面の枠）
import { app } from './app.js';
import { h, btn, plate, coins, bar, tips, open, close, paint, enter } from './ui.js';
import { icon, slot, gearSlot, skillSlot, gearTint } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, UNIQUES, AILS, touches } from './data.js';
import { derive, expToNext, MAX_LEVEL } from './chars.js';
import { gearName, gearColor, rarityName, affixText, isTop, tierOf, canEquip, BASE_LABEL } from './items.js';
import { party } from './state.js';

/** 状態異常の印。short は、幅が足りない場合に絵だけを表示する */
export const ails = (c, short = false) => Object.keys(c.ail || {}).map((k) => h('span', { class: `tag ail mark ${short ? 'slim' : ''}`, title: `${AILS[k].name}：${AILS[k].text}` }, icon(`s_${k}`), short ? null : AILS[k].name));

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
/** 残量の行（数値と帯） */
function gauge(c, key, v, max, cls) {
  const tr = track(c, key, v), num = h('b', { class: cls ? '' : v / max <= .25 ? 'low' : v / max <= .5 ? 'mid' : '' }), line = bar(v, max, cls), [lag, fill] = line.children;
  const put = () => { const x = tr.value(), w = (n) => `${Math.max(0, Math.min(100, n / max * 100))}%`; num.textContent = Math.round(x); fill.style.width = w(x); lag.style.width = w(tr.lag()); };
  put(); if (!tr.done()) { if (!watch.length) requestAnimationFrame(animate); watch.push(() => { if (!num.isConnected) return false; put(); return !tr.done(); }); }
  return [h('div', { class: `q ${cls ? 't' : ''}` }, icon(cls ? 's_tp' : 's_hp'), h('em', { text: cls ? 'TP' : 'HP' }), num, h('small', { text: `/${max}` })), line];
}
/** メンバーの状態。over を渡すと、戦闘の再生中の値（hp、tp、ail）を優先する */
export function partyStrip(list = party(app.g), on = -1, over = null) {
  return h('div', { class: 'party' }, list.map((c, i) => {
    const d = derive(c), hp = over ? over[i].hp : c.hp, tp = over ? over[i].tp : c.tp, low = hp > 0 && hp <= d.hp * .25, short = c.name.length > 4, sick = over?.[i].ail ? over[i] : c, state = ails(sick, short || many(sick));
    return h('div', { class: `pc ${i === on ? 'on' : ''} ${hp <= 0 ? 'ko' : low ? 'low' : ''}` },
      h('div', { class: 'face' }, slot(charFace(c, 4, hp <= 0 ? 'down' : 'idle'), { color: hp <= 0 ? '#5a6078' : low ? '#d8503c' : i === on ? '#f2c65c' : '#6f8a62' }), h('span', { class: 'lv', text: `Lv${c.lv}` }), h('span', { class: 'job', text: JOBS[c.job].name })),
      h('div', null, h('div', { class: 'n' }, h('span', { text: c.name }), h('span', { class: 'row', style: 'gap:4px;flex:none' }, hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : state.length ? state : c.sp > 0 && !over ? h('span', { class: 'chip', style: 'color:#ffe08a', title: '残りSP' }, icon('s_sp'), String(c.sp)) : null)),
        gauge(c, 'hp', hp, d.hp, ''), gauge(c, 'tp', tp, d.tp, 'tp'), bar(c.lv >= MAX_LEVEL ? 1 : c.exp, c.lv >= MAX_LEVEL ? 1 : expToNext(c.lv), 'exp')));
  }), Array.from({ length: Math.max(0, 4 - list.length) }, () => h('div', { class: 'pc', style: 'opacity:.45;grid-template-columns:1fr;justify-items:center' }, h('span', { class: 'sub', text: '空き' }))));
}
/** 仲間を選ぶための札 */
export function allyPlate(c, onpick, o = {}) {
  const d = derive(c), row = (id, v, m, cls) => h('span', { class: 'row', style: 'gap:6px;font-size:19px;line-height:1.2' }, icon(id), h('span', { class: 'grow' }, bar(v, m, cls)), h('span', { style: 'width:86px;text-align:right', text: `${v}/${m}` }));
  const short = c.name.length > 4;
  return plate([h('span', { text: c.name }), c.hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : ails(c, short || many(c))], onpick, { class: 'ally', icon: slot(charFace(c, 3, c.hp > 0 ? 'idle' : 'down')), c: '#4c78c0', sub: [row('s_hp', c.hp, d.hp, ''), row('s_tp', c.tp, d.tp, 'tp')], ...o });
}

const diff = (a, b) => (a === b ? '' : h('span', { class: a > b ? 'good' : 'bad', text: `${a > b ? '▲' : '▼'}${Math.abs(a - b)}` }));
/** 固有効果の説明。変化するスキルを並べ、c を渡すと、未習得のスキルを区別する */
function effectBox(it, c) {
  const u = UNIQUES[it.unique], ids = touches(it.unique), only = u.job && JOBS[u.job].name;
  return h('div', { class: 'uniq-box', style: `--c:${u.tint}` }, h('div', { class: 'row sp' }, h('b', { text: '★ 固有効果' }), only && h('span', { class: `tag ${c && c.job !== u.job ? 'ail' : ''}`, text: `${only}向け` })), h('p', { text: u.text }),
    ids.length > 0 && h('div', { class: 'touch' }, ids.map((k) => { const s = SKILLS[k], lost = c && s.job === c.job && !c.skills[k] && !u.grant?.[k]; return h('span', { class: lost ? 'lost' : '' }, skillSlot(k, s), h('span', null, s.name, lost && h('small', { text: '未習得' }))); })));
}
/** 装備の詳細。c を渡すと、現在の装備との差を表示する */
export function gearCard(it, c, slot) {
  const g = GEAR[it.base], rows = [];
  if (c && canEquip(c.job, it)) {
    const now = derive(c), then = derive({ ...c, equip: { ...c.equip, [slot || g.slot]: it } });
    for (const [k, n] of [['atk', '攻撃力'], ['mat', '術攻撃力'], ['def', '防御力'], ['mdf', '術防御力'], ['hp', '最大HP'], ['tp', '最大TP'], ['agi', '速']]) if (now[k] !== then[k]) rows.push(h('tr', null, h('td', { text: n }), h('td', { text: `${now[k]} → ${then[k]}` }), h('td', null, diff(then[k], now[k]))));
  }
  return [h('div', { class: 'row', style: 'gap:14px;margin-bottom:8px' }, gearSlot(it, 3), h('div', { class: 'grow' }, h('div', { style: `color:${gearColor(it)};font-size:26px;line-height:1.3`, text: gearName(it) }), h('div', { class: 'row wrap', style: 'gap:4px 8px;margin-top:4px' }, h('span', { class: 'tag', style: `background:${gearTint(it)};color:#10201c`, text: rarityName(it) }), h('span', { class: 'tag', text: `段階${tierOf(it)}` }), h('span', { class: 'tag', text: SLOTS[g.slot] }), h('span', { class: 'tag', text: g.slot === 'weapon' ? `${Object.values(JOBS).find((j) => j.weapon === g.kind).name}専用` : g.kind === 'heavy' ? '剣士・盾兵用' : '全職業' })))),
    h('ul', null, Object.entries(it.stats).map(([k, v]) => h('li', { text: `${BASE_LABEL[k]} ${v}` })), it.affixes.map((a) => h('li', { class: isTop(it, a) ? 'affix top' : 'affix' }, `◆ ${affixText(a, it)}`, isTop(it, a) && h('span', { class: 'max', text: '最高値' })))), it.unique && effectBox(it, c),
    rows.length ? h('div', { class: 'box' }, h('table', null, rows)) : null];
}

/** 画面いっぱいの作業画面。hint は下端に表示する説明、rows は行の高さの配分 */
export function sheet(title, build, { back, pic, hint = '', rows = 'minmax(0,1fr)' } = {}) {
  const body = h('div', { class: 'cols body', style: `grid-template-rows:${rows}` }), head = h('div', { class: 'head' }), foot = h('div', { class: 'foot-bar' }), box = h('div', { class: 'page' }, head, body, foot);
  const end = () => { close(); back?.(); };
  const redraw = () => { paint(head, [h('h2', { class: 'cap' }, pic && icon(pic), title), h('div', { class: 'row', style: 'gap:24px' }, coins(app.g.gold, 'big'), btn('戻る', end, { class: 'tab', k: 'back', se: 'back', skip: true }))]); paint(body, build(redraw)); foot.replaceChildren(h('span', { text: hint }), tips(body.querySelector('[role=tablist], [data-cycle]') && ['Q E', 'L R', '切り替え'], ['Enter', 'A', '決定'], ['Esc', 'B', '戻る'])); };
  const layer = open(box, { back: end }); redraw(); (layer.querySelector('.cols button:not([disabled], .tab)') || layer.querySelector('.cols button'))?.focus({ preventScroll: true });
  return { redraw, end };
}
export function statTable(c) {
  const d = derive(c), r = (a, b, x, y) => h('tr', null, h('td', { text: a }), h('td', { text: b }), h('td', { text: x, style: 'text-align:left;padding-left:24px' }), h('td', { text: y }));
  return h('table', { class: 'stats' }, r('HP', `${c.hp}/${d.hp}`, 'TP', `${c.tp}/${d.tp}`), r('攻撃力', d.atk, '防御力', d.def), r('術攻撃力', d.mat, '術防御力', d.mdf), r('力', d.str, '体', d.vit), r('知', d.int, '速', d.agi), r('運', d.luk, '会心率', `${Math.round(d.crit)}%`), r('次のLvまで', c.lv >= MAX_LEVEL ? '—' : expToNext(c.lv) - c.exp, 'SP', c.sp));
}

/* ---- 対象の選択 ---- */
export function pickAlly(title, ok, done, back) {
  open(enter(h('div', { class: 'win list', style: 'left:380px;width:520px;top:50%;translate:0 -50%;gap:8px' }, h('h2', { text: title }), party(app.g).map((c, i) => allyPlate(c, () => { close(); done(i, c); }, { off: ok(c) ? false : '対象にできません。' })))), { back: () => { close(); back?.(); } });
}
export function useItem(id, c) {
  const g = app.g, it = ITEMS[id], d = derive(c);
  if (it.heal) { if (c.hp <= 0 || c.hp >= d.hp) return '効果がありません。'; c.hp = Math.min(d.hp, c.hp + it.heal); }
  if (it.tp) { if (c.hp <= 0 || c.tp >= d.tp) return '効果がありません。'; c.tp = Math.min(d.tp, c.tp + it.tp); }
  if (it.cure) { if (!Object.keys(c.ail).length) return '効果がありません。'; c.ail = {}; }
  if (it.revive) { if (c.hp > 0) return '効果がありません。'; c.hp = Math.max(1, Math.round(d.hp * it.revive)); }
  g.bag[id]--; return null;
}
