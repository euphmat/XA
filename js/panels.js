// 町と探索中の両方で使用する画面（隊の状態、装備、スキル、道具）
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, tabs, open, close, paint, pips, toast, deny, ask, enter } from './ui.js';
import { se } from './sound.js';
import { icon, slot, elem, gearSlot, emptySlot, itemSlot, skillSlot, skillTint, gearTint, ITEM_TINT } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, ELEMENTS, UNIQUES, RARITY, skillsOf } from './data.js';
import { derive, skillLevel, canLearn, learn, forget, expToNext, MAX_LEVEL } from './chars.js';
import { gearName, gearColor, rarityName, affixText, canEquip, sellPrice, BASE_LABEL } from './items.js';
import { party, equip } from './state.js';
import { skillCost } from './battle.js';

const AIL = { poison: '毒', stun: '麻痺' };
const AIL_ICON = { poison: 's_poison', stun: 's_stun' };
/** 状態異常の印。short は、幅が足りない場合に絵だけを表示する */
export const ails = (c, short = false) => Object.keys(c.ail || {}).map((k) => h('span', { class: 'tag ail mark', title: AIL[k] }, icon(AIL_ICON[k]), short ? null : AIL[k]));

/* ---- 隊の状態。数値の増減は、連続的に変化させて表示する ---- */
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
/** 隊の状態。over を渡すと、戦闘の再生中の値（hp、tp、ail）を優先する */
export function partyStrip(list = party(app.g), on = -1, over = null) {
  return h('div', { class: 'party' }, list.map((c, i) => {
    const d = derive(c), hp = over ? over[i].hp : c.hp, tp = over ? over[i].tp : c.tp, low = hp > 0 && hp <= d.hp * .25, short = c.name.length > 4;
    return h('div', { class: `pc ${i === on ? 'on' : ''} ${hp <= 0 ? 'ko' : low ? 'low' : ''}` },
      h('div', { class: 'face' }, slot(charFace(c, 4, hp <= 0 ? 'down' : 'idle'), { color: hp <= 0 ? '#5a6078' : low ? '#d8503c' : i === on ? '#f2c65c' : '#4f8a74' }), h('span', { class: 'lv', text: `Lv${c.lv}` })),
      h('div', null, h('div', { class: 'n' }, h('span', { text: c.name }), h('span', { class: 'row', style: 'gap:4px;flex:none' }, hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : ails(over?.[i].ail ? over[i] : c, short))), gauge(c, 'hp', hp, d.hp, ''), gauge(c, 'tp', tp, d.tp, 'tp')));
  }));
}
/** 仲間を選ぶための札 */
export function allyPlate(c, onpick, o = {}) {
  const d = derive(c), row = (id, v, m, cls) => h('span', { class: 'row', style: 'gap:6px;font-size:19px;line-height:1.2' }, icon(id), h('span', { class: 'grow' }, bar(v, m, cls)), h('span', { style: 'width:86px;text-align:right', text: `${v}/${m}` }));
  const short = c.name.length > 4;
  return plate([h('span', { text: c.name }), c.hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko'), short ? null : '戦闘不能') : ails(c, short)], onpick, { class: 'ally', icon: slot(charFace(c, 3, c.hp > 0 ? 'idle' : 'down')), c: '#4c78c0', sub: [row('s_hp', c.hp, d.hp, ''), row('s_tp', c.tp, d.tp, 'tp')], ...o });
}

const diff = (a, b) => (a === b ? '' : h('span', { class: a > b ? 'good' : 'bad', text: `${a > b ? '▲' : '▼'}${Math.abs(a - b)}` }));
/** 装備の詳細。c を渡すと、現在の装備との差を表示する */
export function gearCard(it, c, slot) {
  const g = GEAR[it.base], rows = [];
  if (c && canEquip(c.job, it)) {
    const now = derive(c), then = derive({ ...c, equip: { ...c.equip, [slot || g.slot]: it } });
    for (const [k, n] of [['atk', '攻撃力'], ['mat', '術攻撃力'], ['def', '防御力'], ['mdf', '術防御力'], ['hp', '最大HP'], ['tp', '最大TP'], ['agi', '速']]) if (now[k] !== then[k]) rows.push(h('tr', null, h('td', { text: n }), h('td', { text: `${now[k]} → ${then[k]}` }), h('td', null, diff(then[k], now[k]))));
  }
  return [h('div', { class: 'row', style: 'gap:14px;margin-bottom:8px' }, gearSlot(it, 3), h('div', { class: 'grow' }, h('div', { style: `color:${gearColor(it)};font-size:26px;line-height:1.3`, text: gearName(it) }), h('div', { class: 'row wrap', style: 'gap:4px 8px;margin-top:4px' }, h('span', { class: 'tag', style: `background:${gearTint(it)};color:#10201c`, text: rarityName(it) }), h('span', { class: 'tag', text: SLOTS[g.slot] }), h('span', { class: 'tag', text: g.slot === 'weapon' ? `${Object.values(JOBS).find((j) => j.weapon === g.kind).name}専用` : g.kind === 'heavy' ? '剣士・盾兵用' : '全職業' })))),
    h('ul', null, Object.entries(it.stats).map(([k, v]) => h('li', { text: `${BASE_LABEL[k]} ${v}` })), it.affixes.map((a) => h('li', { style: 'color:#bfe6ff', text: `◆ ${affixText(a, it.unique ? 0 : g.tier)}` })), it.unique && h('li', { style: 'color:#ffb9a5', text: `★ ${UNIQUES[it.unique].text}` })),
    rows.length ? h('div', { class: 'box' }, h('table', null, rows)) : null];
}

/** 画面いっぱいの作業画面 */
export function sheet(title, build, { back, pic } = {}) {
  const body = h('div', { class: 'cols', style: 'grid-template-rows:minmax(0,1fr)' }), head = h('div', { class: 'row sp' }), box = h('div', { class: 'win', style: 'left:22px;right:22px;top:20px;bottom:20px;padding:12px 22px 16px;gap:12px' }, head, body);
  const end = () => { close(); back?.(); };
  const redraw = () => { paint(head, [h('h2', { class: 'cap', style: 'font-size:32px' }, pic && icon(pic), title), h('div', { class: 'row', style: 'gap:20px;margin-right:14px' }, coins(app.g.gold, 'big'), btn('戻る', end, { class: 'tab', k: 'back', se: 'back' }))]); paint(body, build(redraw)); };
  const layer = open(box, { back: end }); redraw(); layer.querySelector('.cols button:not([disabled])')?.focus({ preventScroll: true });
  return { redraw, end };
}
const charTabs = (list, cur, pick) => h('div', { class: 'list', data: { cycle: 1 } }, list.map((c) => plate(c.name, () => pick(c), { icon: slot(charFace(c, 3), { color: c === cur ? '#f2c65c' : undefined }), c: c === cur ? '#4c78c0' : '#3f6a5c', kind: 'slim', sub: `${JOBS[c.job].name} Lv${c.lv}`, right: c.sp > 0 ? h('span', { class: 'chip', style: 'color:#ffe08a;padding:0 5px 0 2px', title: '残りSP' }, icon('s_sp'), String(c.sp)) : undefined, k: `c${c.id}`, pressed: c === cur, burst: false })));
export function statTable(c) {
  const d = derive(c), r = (a, b, x, y) => h('tr', null, h('td', { text: a }), h('td', { text: b }), h('td', { text: x, style: 'text-align:left;padding-left:24px' }), h('td', { text: y }));
  return h('table', null, r('HP', `${c.hp}/${d.hp}`, 'TP', `${c.tp}/${d.tp}`), r('攻撃力', d.atk, '防御力', d.def), r('術攻撃力', d.mat, '術防御力', d.mdf), r('力', d.str, '体', d.vit), r('知', d.int, '速', d.agi), r('運', d.luk, '会心率', `${Math.round(d.crit)}%`), r('次のLvまで', c.lv >= MAX_LEVEL ? '—' : expToNext(c.lv) - c.exp, 'SP', c.sp));
}

/* ---- 装備 ---- */
export function equipSheet(list) {
  let c = list[0], part = 'weapon', see = null;
  sheet('装備の変更', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), show = (it) => { see = it?.uid; paint(info, it ? gearCard(it, c, part) : statTable(c)); };
    const stock = g.gear.filter((x) => GEAR[x.base].slot === part && canEquip(c.job, x)).sort((a, b) => GEAR[b.base].tier - GEAR[a.base].tier || b.rarity - a.rarity), put = (uid) => { se(uid ? 'equip' : 'strip'); equip(g, c, part, uid); store(); redraw(); };
    const left = h('div', { class: 'scroll', style: 'padding:4px' }, charTabs(list, c, (x) => { c = x; redraw(); }));
    const mid = h('div', { class: 'list' }, Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return plate(h('span', { style: it ? `color:${gearColor(it)}` : 'color:#8aa598', text: it ? gearName(it) : 'なし' }), () => { part = k; redraw(); }, { icon: it ? gearSlot(it) : emptySlot(k), c: k === part ? '#4c78c0' : '#3f6a5c', kind: 'slim', sub: n, k: `s${k}`, pressed: k === part, burst: false, onsee: () => show(it) }); }),
      h('div', { class: 'sub', style: 'margin-top:8px', text: `${SLOTS[part]}の所持品（${stock.length}）` }), h('div', { class: 'scroll list grow' }, stock.map((it) => plate(h('span', { style: `color:${gearColor(it)}`, text: gearName(it) }), () => put(it.uid), { icon: gearSlot(it), kind: 'slim', k: `g${it.uid}`, onsee: () => show(it), right: rarityName(it) })), c.equip[part] && plate('装備を外す', () => put(null), { icon: 'm_close', c: '#8a5a5a', kind: 'slim', k: 'off' }), !stock.length && h('p', { class: 'sub', style: 'padding:6px 12px', text: '装備できる品を所持していません。' })));
    mid.style.minHeight = 0; paint(info, statTable(c));
    const w = h('div', { class: 'cols', style: 'grid-template-columns:240px minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr)' }, left, mid, info); w.style.gridColumn = '1/-1'; return w;
  }, { pic: 'm_equip' });
}

/* ---- スキル ---- */
const REQ = (s) => Object.entries(s.req || {}).map(([k, v]) => `${SKILLS[k].name} Lv${v}`).join('、');
const num = (f, n) => (typeof f === 'function' ? f(n) : f);
function skillFigures(id, n) {
  const s = SKILLS[id], o = [];
  if (s.power) o.push(`威力 ${Math.round(num(s.power, n) * 100)}%`); if (s.value) { const v = num(s.value, n); o.push(id === 'calm' ? `TP回復 ${v}` : `効果 ${Math.round(v * 100)}%`); } if (s.turns) o.push(`${num(s.turns, n)}ターン`); if (s.ail) for (const k in s.ail) o.push(`${AIL[k]} ${Math.round(s.ail[k](n) * 100)}%`); if (s.cost) o.push(`TP ${skillCost(s, n)}`);
  return o.join('／');
}
export function skillSheet(list, field = false) {
  let c = list[0];
  sheet('スキルの習得', (redraw) => {
    const info = h('div', { class: 'box' }), show = (id) => { const s = SKILLS[id], n = c.skills[id] || 0; paint(info, [h('div', { class: 'row', style: 'gap:16px;margin-bottom:8px' }, skillSlot(id, s, { z: 4 }), h('div', null, h('h2', { style: 'font-size:32px', text: s.name }), h('div', { class: 'row wrap', style: 'gap:6px;margin-top:6px' }, h('span', { class: 'tag', text: s.type === 'passive' ? '常時発動' : '使用' }), s.elem && h('span', { class: 'chip', style: 'color:#e8f6ee' }, elem(s.elem), `${ELEMENTS[s.elem]}属性`)))), h('p', { text: s.desc }), n ? h('p', { text: `現在　Lv${n}　${skillFigures(id, n)}` }) : null, n < s.max ? h('p', { class: 'good', text: `次　　Lv${n + 1}　${skillFigures(id, n + 1)}` }) : h('p', { class: 'gold', text: '最大まで習得済みです。' }), s.req && !n ? h('p', { class: 'sub', text: `習得条件：${REQ(s)}` }) : null]); };
    const first = skillsOf(c.job)[0]; queueMicrotask(() => { if (!info.childNodes.length) show(first); });
    const w = h('div', { class: 'cols', style: 'grid-template-columns:240px minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'scroll', style: 'padding:4px' }, charTabs(list, c, (x) => { c = x; redraw(); })),
      h('div', { class: 'list' }, h('p', { class: 'row', style: 'gap:8px' }, icon('s_sp'), '残りSP', h('span', { class: 'gold', style: 'font-size:32px;line-height:1.2', text: c.sp }), h('span', { class: 'sub', text: 'レベル上昇ごとに1獲得' })), skillsOf(c.job).map((id) => { const s = SKILLS[id], n = c.skills[id] || 0, ok = canLearn(c, id); return plate(s.name, () => { if (learn(c, id)) se('learn'); store(); redraw(); show(id); }, { icon: skillSlot(id, s, { cls: n || ok ? '' : 'faint' }), c: n || ok ? skillTint(s) : '#4a6058', right: pips(n, s.max), sub: s.type === 'passive' ? '常時発動' : `TP ${skillCost(s, n || 1)}`, k: id, onsee: () => show(id), off: ok ? false : n >= s.max ? '最大まで習得済みです。' : c.sp <= 0 ? 'SPが不足しています。' : `習得条件：${REQ(s)}` }); }),
        !field && plate('習得をやり直す', async () => { if (await ask(`${c.name}のスキルをすべて忘れ、SPに戻します。よろしいですか？`, 'はい', 'いいえ', 'forget')) { forget(c); store(); redraw(); } }, { icon: 'm_again', c: '#6c84a8', kind: 'slim', k: 'reset', off: Object.keys(c.skills).length ? false : '習得済みのスキルはありません。' })), info);
    return w;
  }, { pic: 'm_skill' });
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
export function itemSheet(onReturn) {
  const s = sheet('道具と所持品', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), ids = Object.keys(g.bag).filter((k) => g.bag[k] > 0), P = party(g), casters = P.flatMap((c) => skillsOf(c.job).filter((k) => SKILLS[k].field && c.skills[k]).map((k) => [c, k]));
    const use = (id) => { const it = ITEMS[id]; if (it.field === 'return') { if (!onReturn) return deny('探索中に使用する道具です。'); s.end(); onReturn(); return; } pickAlly(`${it.name}を使用する相手`, (c) => (it.revive ? c.hp <= 0 : c.hp > 0), (_, c) => { const e = useItem(id, c); if (e) deny(e); else { se(it.revive ? 'revive' : it.heal || it.tp ? 'heal' : 'purge'); toast(`${c.name}に${it.name}を使用しました。`); store(); } redraw(); }); };
    const cast = (c, id) => { const sk = SKILLS[id], lv = skillLevel(c, id), d = derive(c), cost = skillCost(sk, c.skills[id]), go = (list) => { se(sk.type === 'revive' ? 'revive' : list.length > 1 ? 'soothe' : 'heal'); c.tp -= cost; for (const t of list) { const m = derive(t).hp; if (sk.type === 'revive') t.hp = Math.max(1, Math.round(m * sk.value(lv))); else { t.hp = Math.min(m, t.hp + Math.round((d.mat * 1.15 + 8) * sk.power(lv))); if (id === 'heal' && d.effects.has('healcure')) t.ail = {}; } } toast(`${c.name}が${sk.name}を使用しました。`); store(); redraw(); };
      if (sk.target === 'allies') go(P.filter((x) => x.hp > 0)); else pickAlly(`${sk.name}の対象`, (t) => (sk.type === 'revive' ? t.hp <= 0 : t.hp > 0 && t.hp < derive(t).hp), (_, t) => go([t])); };
    const mats = Object.entries(g.mats).filter(([, n]) => n > 0), head = (id, text) => h('p', { class: 'row', style: 'gap:8px;color:#fff3cf' }, icon(id, 1), text);
    paint(info, [h('h2', { class: 'cap', style: 'margin-bottom:10px' }, icon('m_deliver'), '素材'), mats.length ? h('div', { class: 'goods' }, mats.map(([k, n]) => h('div', null, slot(k, { color: '#a08850', count: n }), h('span', { text: app.names.mats[k] })))) : h('p', { class: 'sub', text: '所持していません。' }), h('p', { class: 'sub', style: 'margin-top:12px', text: '素材は、町の商店へ納品できます。' })]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'scroll list' }, head('m_bag', '道具'), ids.map((id) => plate(ITEMS[id].name, () => use(id), { icon: itemSlot(id), c: ITEM_TINT[id], sub: ITEMS[id].desc, k: id, right: h('b', { class: 'many' }, '×', h('span', { text: g.bag[id] })) })), !ids.length && h('p', { class: 'sub', text: '所持していません。' }), casters.length ? h('div', { style: 'margin-top:6px' }, head('m_spell', 'スキル')) : null, casters.map(([c, k]) => { const cost = skillCost(SKILLS[k], c.skills[k]); return plate(SKILLS[k].name, () => cast(c, k), { icon: skillSlot(k, SKILLS[k]), c: skillTint(SKILLS[k]), sub: `${c.name}（残りTP ${c.tp}）`, k: `${c.id}${k}`, right: h('span', { class: 'row', style: 'gap:5px' }, icon('s_tp'), String(cost)), off: c.hp <= 0 ? '戦闘不能のため、使用できません。' : c.tp < cost ? 'TPが不足しています。' : false }); })), info);
  }, { pic: 'm_bag' });
}
export { RARITY, sellPrice, tabs };
