// 町と探索中の両方で使用する画面（隊の状態、装備、スキル、道具）
import { app, store } from './app.js';
import { h, btn, bar, tabs, open, close, paint, pips, toast, ask } from './ui.js';
import { portrait } from './gfx.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, ELEMENTS, UNIQUES, RARITY, skillsOf } from './data.js';
import { derive, skillLevel, canLearn, learn, forget, expToNext, MAX_LEVEL } from './chars.js';
import { gearName, gearColor, rarityName, affixText, canEquip, sellPrice, BASE_LABEL } from './items.js';
import { party, equip } from './state.js';
import { skillCost } from './battle.js';

const AIL = { poison: '毒', stun: '麻痺' };
export const ails = (c) => Object.keys(c.ail || {}).map((k) => h('span', { class: 'tag ail', text: AIL[k] }));
export function partyStrip(list = party(app.g), on = -1, over = null) {
  return h('div', { class: 'win party', style: 'left:20px;right:20px;bottom:14px;height:108px' }, list.map((c, i) => {
    const d = derive(c), hp = over ? over[i].hp : c.hp, tp = over ? over[i].tp : c.tp;
    return h('div', null, h('div', { class: `n ${i === on ? 'on' : ''} ${hp <= 0 ? 'ko' : ''}` }, h('span', { text: c.name }), hp <= 0 ? h('span', { class: 'tag', text: '戦闘不能' }) : ails(c).length ? h('span', null, ails(c)) : h('span', { class: 'sub', text: `Lv${c.lv}` })),
      h('div', { class: 'v' }, 'HP', bar(hp, d.hp), h('b', { text: `${hp}/${d.hp}` })), h('div', { class: 'v' }, 'TP', bar(tp, d.tp, 'tp'), h('b', { text: `${tp}/${d.tp}` })));
  }));
}

const diff = (a, b) => (a === b ? '' : h('span', { class: a > b ? 'good' : 'bad', text: `${a > b ? '▲' : '▼'}${Math.abs(a - b)}` }));
/** 装備の詳細。c を渡すと、現在の装備との差を表示する */
export function gearCard(it, c, slot) {
  const g = GEAR[it.base], rows = [];
  if (c && canEquip(c.job, it)) {
    const now = derive(c), then = derive({ ...c, equip: { ...c.equip, [slot || g.slot]: it } });
    for (const [k, n] of [['atk', '攻撃力'], ['mat', '術攻撃力'], ['def', '防御力'], ['mdf', '術防御力'], ['hp', '最大HP'], ['tp', '最大TP'], ['agi', '速']]) if (now[k] !== then[k]) rows.push(h('tr', null, h('td', { text: n }), h('td', { text: `${now[k]} → ${then[k]}` }), h('td', null, diff(then[k], now[k]))));
  }
  return [h('div', { style: `color:${gearColor(it)};font-size:26px;line-height:1.35`, text: gearName(it) }), h('div', { class: 'row wrap' }, h('span', { class: 'tag', text: rarityName(it) }), h('span', { class: 'tag', text: SLOTS[g.slot] }), h('span', { class: 'tag', text: g.slot === 'weapon' ? `${Object.values(JOBS).find((j) => j.weapon === g.kind).name}専用` : g.kind === 'heavy' ? '剣士・盾兵用' : '全職業' })),
    h('ul', null, Object.entries(it.stats).map(([k, v]) => h('li', { text: `${BASE_LABEL[k]} ${v}` })), it.affixes.map((a) => h('li', { style: 'color:#bfe6ff', text: `◆ ${affixText(a, it.unique ? 0 : g.tier)}` })), it.unique && h('li', { style: 'color:#ffb9a5', text: `★ ${UNIQUES[it.unique].text}` })),
    rows.length ? h('div', { class: 'box' }, h('table', null, rows)) : null];
}

/** 画面いっぱいの作業画面 */
export function sheet(title, build, { back } = {}) {
  const body = h('div', { class: 'cols', style: 'grid-template-rows:minmax(0,1fr)' }), head = h('div', { class: 'row sp' }), box = h('div', { class: 'win', style: 'left:16px;right:16px;top:12px;bottom:10px;padding:18px 24px;gap:12px' }, head, body);
  const end = () => { close(); back?.(); };
  const redraw = () => { paint(head, [h('h2', { text: title }), h('div', { class: 'row' }, h('span', { class: 'gold', text: `${app.g.gold}G` }), btn('戻る', end, { class: 'tab', k: 'back' }))]); paint(body, build(redraw)); };
  const layer = open(box, { back: end }); redraw(); layer.querySelector('.cols button:not([disabled])')?.focus({ preventScroll: true });
  return { redraw, end };
}
const charTabs = (list, cur, pick) => h('div', { class: 'list', data: { cycle: 1 } }, list.map((c) => btn([portrait(c, 'idle', 2), h('span', null, h('div', { text: c.name }), h('div', { class: 'sub', text: `${JOBS[c.job].name} Lv${c.lv}` }))], () => pick(c), { k: `c${c.id}`, pressed: c === cur, class: 'card', style: 'flex-direction:row;justify-content:flex-start;text-align:left;padding:4px 10px' })));
export function statTable(c) {
  const d = derive(c), r = (a, b, x, y) => h('tr', null, h('td', { text: a }), h('td', { text: b }), h('td', { text: x, style: 'text-align:left;padding-left:24px' }), h('td', { text: y }));
  return h('table', null, r('HP', `${c.hp}/${d.hp}`, 'TP', `${c.tp}/${d.tp}`), r('攻撃力', d.atk, '防御力', d.def), r('術攻撃力', d.mat, '術防御力', d.mdf), r('力', d.str, '体', d.vit), r('知', d.int, '速', d.agi), r('運', d.luk, '会心率', `${Math.round(d.crit)}%`), r('次のLvまで', c.lv >= MAX_LEVEL ? '—' : expToNext(c.lv) - c.exp, 'SP', c.sp));
}

/* ---- 装備 ---- */
export function equipSheet(list) {
  let c = list[0], slot = 'weapon', see = null;
  sheet('装備の変更', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), show = (it) => { see = it?.uid; paint(info, it ? gearCard(it, c, slot) : statTable(c)); };
    const stock = g.gear.filter((x) => GEAR[x.base].slot === slot && canEquip(c.job, x)).sort((a, b) => GEAR[b.base].tier - GEAR[a.base].tier || b.rarity - a.rarity), put = (uid) => { equip(g, c, slot, uid); store(); redraw(); };
    const left = h('div', { class: 'scroll' }, charTabs(list, c, (x) => { c = x; redraw(); }));
    const mid = h('div', { class: 'list' }, Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return btn([h('span', { class: 'sub', style: 'width:52px', text: n }), h('span', { style: it ? `color:${gearColor(it)}` : 'color:#7f9c8e', text: it ? gearName(it) : 'なし' })], () => { slot = k; redraw(); }, { k: `s${k}`, pressed: k === slot, class: 'card', style: 'flex-direction:row;justify-content:flex-start;text-align:left;padding:4px 12px', onsee: () => show(it) }); }),
      h('div', { class: 'sub', style: 'margin-top:8px', text: `${SLOTS[slot]}の所持品（${stock.length}）` }), h('div', { class: 'scroll list grow' }, stock.map((it) => btn(h('span', { style: `color:${gearColor(it)}`, text: gearName(it) }), () => put(it.uid), { k: `g${it.uid}`, onsee: () => show(it), right: rarityName(it) })), c.equip[slot] && btn('装備を外す', () => put(null), { k: 'off' }), !stock.length && h('p', { class: 'sub', style: 'padding:6px 12px', text: '装備できる品を所持していません。' })));
    mid.style.minHeight = 0; paint(info, statTable(c));
    const w = h('div', { class: 'cols', style: 'grid-template-columns:250px minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr)' }, left, mid, info); w.style.gridColumn = '1/-1'; return w;
  });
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
    const info = h('div', { class: 'box' }), show = (id) => { const s = SKILLS[id], n = c.skills[id] || 0; paint(info, [h('h2', { text: s.name }), h('p', { text: s.desc }), h('div', { class: 'row wrap' }, h('span', { class: 'tag', text: s.type === 'passive' ? '常時発動' : '使用' }), s.elem && h('span', { class: 'tag', text: `${ELEMENTS[s.elem]}属性` })), n ? h('p', { text: `現在　Lv${n}　${skillFigures(id, n)}` }) : null, n < s.max ? h('p', { class: 'good', text: `次　　Lv${n + 1}　${skillFigures(id, n + 1)}` }) : h('p', { class: 'gold', text: '最大まで習得済みです。' }), s.req && !n ? h('p', { class: 'sub', text: `習得条件：${REQ(s)}` }) : null]); };
    const first = skillsOf(c.job)[0]; queueMicrotask(() => { if (!info.childNodes.length) show(first); });
    const w = h('div', { class: 'cols', style: 'grid-template-columns:250px minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'scroll' }, charTabs(list, c, (x) => { c = x; redraw(); })),
      h('div', { class: 'list' }, h('p', null, '残りSP ', h('span', { class: 'gold', text: c.sp }), h('span', { class: 'sub', text: '　レベル上昇ごとに1獲得' })), skillsOf(c.job).map((id) => { const s = SKILLS[id], n = c.skills[id] || 0, ok = canLearn(c, id); return btn([h('span', { text: s.name }), h('span', { class: 'r row' }, pips(n, s.max))], () => { learn(c, id); store(); redraw(); show(id); }, { k: id, onsee: () => show(id), off: ok ? false : n >= s.max ? '最大まで習得済みです。' : c.sp <= 0 ? 'SPが不足しています。' : `習得条件：${REQ(s)}` }); }),
        !field && btn('習得をやり直す', async () => { if (await ask(`${c.name}のスキルをすべて忘れ、SPに戻します。よろしいですか？`)) { forget(c); store(); redraw(); } }, { k: 'reset', off: Object.keys(c.skills).length ? false : '習得済みのスキルはありません。' })), info);
    return w;
  });
}

/* ---- 対象の選択 ---- */
export function pickAlly(title, ok, done, back) {
  const list = party(app.g);
  open(h('div', { class: 'win', style: 'left:360px;width:560px;top:50%;translate:0 -50%;gap:4px' }, h('h2', { text: title }), list.map((c, i) => { const d = derive(c); return btn([h('span', { text: c.name }), ails(c)], () => { close(); done(i, c); }, { off: ok(c) ? false : '対象にできません。', right: c.hp > 0 ? `HP ${c.hp}/${d.hp}　TP ${c.tp}/${d.tp}` : '戦闘不能' }); })), { back: () => { close(); back?.(); } });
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
    const use = (id) => { const it = ITEMS[id]; if (it.field === 'return') { if (!onReturn) return toast('探索中に使用する道具です。'); s.end(); onReturn(); return; } pickAlly(`${it.name}を使用する相手`, (c) => (it.revive ? c.hp <= 0 : c.hp > 0), (_, c) => { const e = useItem(id, c); if (e) toast(e); else { toast(`${c.name}に${it.name}を使用しました。`); store(); } redraw(); }); };
    const cast = (c, id) => { const sk = SKILLS[id], lv = skillLevel(c, id), d = derive(c), cost = skillCost(sk, c.skills[id]), go = (list) => { c.tp -= cost; for (const t of list) { const m = derive(t).hp; if (sk.type === 'revive') t.hp = Math.max(1, Math.round(m * sk.value(lv))); else { t.hp = Math.min(m, t.hp + Math.round((d.mat * 1.15 + 8) * sk.power(lv))); if (id === 'heal' && d.effects.has('healcure')) t.ail = {}; } } toast(`${c.name}が${sk.name}を使用しました。`); store(); redraw(); };
      if (sk.target === 'allies') go(P.filter((x) => x.hp > 0)); else pickAlly(`${sk.name}の対象`, (t) => (sk.type === 'revive' ? t.hp <= 0 : t.hp > 0 && t.hp < derive(t).hp), (_, t) => go([t])); };
    const mats = Object.entries(g.mats).filter(([, n]) => n > 0);
    paint(info, [h('h2', { text: '素材' }), mats.length ? h('table', null, mats.map(([k, n]) => h('tr', null, h('td', { text: app.names.mats[k] }), h('td', { text: `×${n}` })))) : h('p', { class: 'sub', text: '所持していません。' }), h('p', { class: 'sub', style: 'margin-top:10px', text: '素材は、町の商店へ納品できます。' })]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 420px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'scroll list' }, h('p', { class: 'sub', text: '道具' }), ids.map((id) => btn([h('span', null, ITEMS[id].name, h('span', { class: 'sub', text: `　${ITEMS[id].desc}` }))], () => use(id), { k: id, right: `×${g.bag[id]}` })), !ids.length && h('p', { class: 'sub', text: '所持していません。' }), casters.length ? h('p', { class: 'sub', style: 'margin-top:8px', text: 'スキル' }) : null, casters.map(([c, k]) => { const cost = skillCost(SKILLS[k], c.skills[k]); return btn([h('span', null, `${SKILLS[k].name}`, h('span', { class: 'sub', text: `　${c.name}（残りTP ${c.tp}）` }))], () => cast(c, k), { k: `${c.id}${k}`, right: `TP ${cost}`, off: c.hp <= 0 ? '戦闘不能のため、使用できません。' : c.tp < cost ? 'TPが不足しています。' : false }); })), info);
  });
}
export { RARITY, sellPrice, tabs };
