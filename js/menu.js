// 町と探索中の共通メニュー。左側で項目を選び、右側で内容を操作する
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, tips, sec, long, open, close, paint, deny, toast, focusFirst } from './ui.js';
import { se } from './sound.js';
import { icon, slot, gearSlot, emptySlot, itemSlot, skillSlot, skillTint, ITEM_TINT } from './icons.js';
import { charFace } from './faces.js';
import { portrait } from './gfx.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, PATHS, FLOORS, AREAS, QUESTS, ENEMIES, RARITY } from './data.js';
import { derive, expToNext, skillLevel, costOf, usableSkills, readyOf, healPower, spentOn, titleOf, MAX_LEVEL } from './chars.js';
import { skillOf } from './powers.js';
import { rankOf, canEquip } from './items.js';
import { effectOf, sourcesOf } from './arcana.js';
import * as S from './state.js';
import { isFront } from './rules.js';
import { pickAlly, useItem, ails } from './panels.js';
import { gearCard, gearTitle, gearLine, gearRank, gearGain, affixRows, powerTable, powerScale } from './gear-view.js';
import { skillSheet } from './tree.js';
import { changeText } from './skill-text.js';
import { codexSheet, codexCount } from './codex.js';
import { volumeRow } from './volume.js';
import { swapped, toggleSwap } from './pad.js';
import { rich, term } from './text.js';
import { powerBars, statRadar, ring } from './charts.js';

const ITEMS_OF = [
  ['item', 'アイテム', 'm_bag', '#d0963c', '回復薬などの使用と、所持している素材の確認を行います。'],
  ['equip', '装備', 'm_equip', '#5f9a4c', '武器、防具、アクセサリーを付け替えます。'],
  ['skill', 'スキル', 'm_skill', '#4c78d0', 'SPを使って、スキルを習得します。'],
  ['status', 'ステータス', 'm_reg', '#b0604c', 'ステータス、装備の効果、習得済みのスキルを確認します。'],
  ['record', '記録・設定', 'm_record', '#5c7a86', '冒険の記録の確認と、音量や操作の設定を行います。'],
];
/** 装備の一覧の並び順。[名称, 比較の基準となる値（大きい順）] */
const basic = (it) => { const s = it.stats; return (s.atk || 0) + (s.mat || 0) + (s.def || 0) + (s.mdf || 0) + (s.agi || 0) + (s.hp || 0) * .3 + (s.tp || 0) * .5; };
const ORDER = [['ランク', (it) => rankOf(it) * 100 + (it.effect ? 50 : 0) + it.rarity], ['レア度', (it) => (it.effect ? 1e4 : 0) + it.rarity * 100 + rankOf(it)], ['基本性能', basic], ['新着', (it) => it.uid]];
/** 装備の一覧の絞り込み。[名称, 条件] */
const SIFT = [['すべて', () => true], [`${RARITY[2].name}以上`, (it) => it.rarity >= 2 || it.effect], [`${RARITY[3].name}以上`, (it) => it.rarity >= 3 || it.effect], ['ユニーク効果', (it) => it.effect]];
/** 並び順と絞り込みの設定。画面を閉じても、次に開くまで維持する */
const view = { order: 0, sift: 0 };
const none = (text) => h('p', { class: 'sub', style: 'padding:8px 12px', text });

/**
 * メニューを開く。list は対象とする仲間、field は探索中か。
 * home は、帰路の鈴を使用した際の処理（探索中のみ）、onclose は、閉じた後の処理
 */
export function openMenu({ list, field = false, home, onclose }) {
  const g = app.g; let cur = 'item', inside = false, at = '', who = list[0], part = 'weapon', stage = null;
  const nav = h('div', { class: 'list', style: 'gap:8px' }), crew = h('div', { class: 'list', style: 'gap:8px' }), body = h('div', { class: 'body mbody' }), hint = h('span'), foot = h('div', { class: 'tips' }), purse = h('div', { class: 'row', style: 'gap:22px' });
  const vols = [volumeRow('bgm'), volumeRow()], tell = (t) => () => { hint.replaceChildren(...rich(t)); };
  const end = () => { close(); onclose?.(); };

  /** 右側へ移る、または左側へ戻る */
  function enter(on, quiet) {
    inside = on; nav.querySelectorAll('.plate').forEach((e) => e.classList.toggle('cur', e.dataset.k === cur)); nav.inert = on; body.inert = !on; box.classList.toggle('inside', on);
    if (on) { focusFirst(body); if (!body.contains(document.activeElement)) { inside = false; nav.inert = false; body.inert = true; box.classList.remove('inside'); if (!quiet) deny('選択できる項目がありません。'); } }
    if (!inside) { nav.querySelector(`[data-k="${cur}"]`)?.focus({ preventScroll: true }); tell(ITEMS_OF.find(([k]) => k === cur)[4])(); } guide();
  }
  const guide = () => foot.replaceChildren(...tips(['equip', 'status'].includes(cur) && list.length > 1 && ['Q E', 'L R', '仲間の切り替え'], ['Enter', 'A', '決定'], ['Esc', 'B', inside ? '項目へ戻る' : '閉じる']).children);
  /** 冒険者が1人も登録されていないため、内容を表示できない項目か */
  const blank = (k) => !list.length && ['equip', 'skill', 'status'].includes(k);
  function draw() {
    paint(body, blank(cur) ? [sec(ITEMS_OF.find(([k]) => k === cur)[1]), none('ギルドで冒険者を登録すると、ここに表示されます。')] : PANE[cur]()); body.querySelector('.crewtabs [aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    purse.replaceChildren(h('span', { class: 'sub', text: field ? `地下${g.run.floor}階　${FLOORS[g.run.floor].title}` : 'ルートタウン' }), term('day', `${g.day}日目`), coins(g.gold, 'big'));
    crew.replaceChildren(...S.line(g).map((c, i) => {
      if (!c) return null; const d = derive(c), line = (n, v, m, cls) => h('div', null, h('b', null, term(cls || 'hp', n), h('span', { text: v })), bar(v, m, cls)), sick = Object.keys(c.ail || {}).length;
      return h('div', { class: `mate ${c.hp > 0 ? '' : 'ko'} ${isFront(i) ? '' : 'rear'}` }, h('div', { class: 'who1' }, charFace(c, 2, c.hp > 0 ? 'idle' : 'down')), h('div', { class: 'grow' }, h('div', { class: 'nm' }, h('span', { text: c.name }), c.hp <= 0 ? h('span', { class: 'tag mark', title: '戦闘不能' }, icon('s_ko')) : sick ? h('span', { class: 'row', style: 'gap:2px' }, ails(c, true)) : h('small', { text: `Lv${c.lv}` })), h('div', { class: 'two' }, line('HP', c.hp, d.hp, ''), line('TP', c.tp, d.tp, 'tp'))));
    }).filter(Boolean));
  }
  const see = (k) => { if (cur === k && body.childNodes.length) return; cur = k; stage = null; draw(); tell(ITEMS_OF.find(([x]) => x === k)[4])(); guide(); };
  const save = () => { store(); draw(); };
  /** 仲間の切り替え */
  const people = () => h('div', { class: 'crewtabs', role: 'tablist' }, list.map((c) => btn(c.name, () => { who = c; stage = null; draw(); }, { class: 'tab', k: `c${c.id}`, selected: c === who })));

  /* ---- アイテム ---- */
  function use(id) {
    const it = ITEMS[id]; if (it.field === 'return') { if (!home) return deny('探索中に使うアイテムです。'); end(); home(); return; }
    if (it.group === 'attack' || it.group === 'aid') return deny('戦闘中に使うアイテムです。');
    if (it.scent) { if (!field) return deny('探索中に使うアイテムです。'); g.run.scent = { id, left: it.scent.steps }; g.bag[id]--; se('incense'); toast(`${it.name}を使用しました。効果は${it.scent.steps}歩の間、続きます。`); save(); return; }
    const give = (l, name) => { const e = useItem(id, l); if (e) deny(e); else { se(it.revive ? 'revive' : l.length > 1 ? 'soothe' : it.cure && !it.full ? 'purge' : 'heal'); toast(`${name}に${it.name}を使用しました。`); } save(); };
    if (it.target === 'allies') give(S.party(g), 'メンバー全員'); else pickAlly(`${it.name}を使う相手`, (c) => (it.revive ? c.hp <= 0 : c.hp > 0), (c) => give([c], c.name));
  }
  function cast(c, id) {
    const P = S.party(g), d = derive(c), sk = skillOf(d, id), lv = skillLevel(c, id, d), cost = costOf(c, id, d);
    const go = (l) => {
      if (sk.splash) l = [...l, ...P.filter((x) => x.hp > 0 && !l.includes(x))]; const main = l[0];
      se(sk.type === 'revive' || sk.type === 'miracle' ? 'revive' : l.length > 1 ? 'soothe' : 'heal'); c.tp -= cost;
      for (const t of l) { const m = derive(t).hp; if (t.hp <= 0) t.hp = Math.max(1, Math.round(m * sk.value(lv))); else t.hp = Math.min(m, t.hp + Math.round(healPower(d, sk, lv) * (sk.splash && t !== main ? sk.splash : 1))); if (sk.type === 'miracle' || (sk.cure && (t === main || sk.target === 'allies'))) t.ail = {}; }
      toast(`${c.name}が${sk.name}を使用しました。`); save();
    };
    if (sk.target === 'allies') go(P.filter((x) => x.hp > 0 || sk.type === 'miracle')); else pickAlly(`${sk.name}の対象`, (t) => (sk.type === 'revive' ? t.hp <= 0 : t.hp > 0 && t.hp < derive(t).hp), (t) => go([t]));
  }
  function itemPane() {
    const ids = Object.keys(ITEMS).filter((k) => g.bag[k] > 0), P = S.party(g), casters = P.flatMap((c) => usableSkills(c).filter((k) => SKILLS[k].field).map((k) => [c, k])), mats = Object.entries(g.mats).filter(([, n]) => n > 0);
    return [
      h('div', { class: 'cols', style: 'grid-template-columns:1.12fr 1fr;grid-template-rows:minmax(0,1fr)' },
        h('div', { class: 'pane' }, sec('アイテム', `${ids.reduce((a, k) => a + g.bag[k], 0)}個`), h('div', { class: 'list scroll' }, ids.map((id) => plate(ITEMS[id].name, () => use(id), { icon: itemSlot(id), c: ITEM_TINT[id], sub: ITEMS[id].desc, k: id, right: h('b', { class: 'many' }, '×', h('span', { text: g.bag[id] })) })), !ids.length && none('アイテムを所持していません。'))),
        h('div', { class: 'pane' }, sec('探索中に使用できるスキル'), h('div', { class: 'list scroll' }, casters.map(([c, k]) => { const cost = costOf(c, k); return plate(SKILLS[k].name, () => cast(c, k), { icon: skillSlot(k, SKILLS[k]), c: skillTint(SKILLS[k]), sub: `${c.name}　残りTP ${c.tp}`, k: `${c.id}${k}`, right: h('span', { class: 'row', style: 'gap:5px' }, icon('s_tp'), String(cost)), off: c.hp <= 0 ? '戦闘不能のため、使えません。' : c.tp < cost ? 'TPが不足しています。' : false }); }), !casters.length && none('回復のスキルを習得すると、ここから使えます。')))),
      h('div', { class: 'pane', style: 'flex:1.1' }, sec('素材', mats.length ? `${mats.length}種　${mats.reduce((a, [, n]) => a + n, 0)}個` : ''), mats.length ? h('div', { class: 'goods scroll', style: 'grid-template-columns:repeat(3,1fr);align-content:start' }, mats.map(([k, n]) => h('div', null, slot(k), h('span', { class: 'grow', text: app.names.mats[k] }), h('b', { class: 'many' }, '×', n)))) : none('素材を所持していません。素材は、樹海での採取と戦闘で入手し、町のショップへ納品できます。')),
    ];
  }

  /* ---- 装備。欄を選ぶと、装備できる品の一覧へ移る ---- */
  const boons = (c) => { const l = sourcesOf(c); return l.length ? l.map((e) => h('div', { style: `--c:${e.tint}` }, icon(e.art, e.art.startsWith('s_') ? 2 : 1), h('p', null, h('b', { text: e.name }), rich(e.text)))) : none('ユニーク効果の付いた装備は、ありません。'); };
  /** ステータスの画面から、選択した欄の装備の変更へ移る */
  const change = (k) => { part = k; see('equip'); enter(true); body.querySelector(`[data-k="s${k}"]`)?.focus({ preventScroll: true }); };
  function equipPane() {
    const c = who, detail = h('div', { class: 'scroll grow' }), stock = h('div', { class: 'pane' }), graph = h('div', { class: 'grow' }), pos = S.slotOf(g, c), max = powerScale(list);
    /** 品の詳細と、装備した場合のステータスを表示する。next が null の場合は、装備を外した場合のステータスを示す */
    const show = (it, next = it || undefined) => { paint(detail, it ? gearCard(it, c, part) : none(`${SLOTS[part]}を装備していません。`)); paint(graph, powerTable(c, max, part, next)); };
    const put = (uid) => { const had = readyOf(c); se(uid ? 'equip' : 'strip'); S.equip(g, c, part, uid); const news = changeText(c, had); if (news) toast(news); stage = null; save(); body.querySelector(`[data-k="s${part}"]`)?.focus({ preventScroll: true }); };
    const goods = () => {
      const [name, by] = ORDER[view.order], [only, ok] = SIFT[view.sift], all = g.gear.filter((x) => GEAR[x.base].slot === part && canEquip(c.job, x)), l = all.filter(ok).sort((a, b) => by(b) - by(a) || rankOf(b) - rankOf(a)), onsee = () => { stage = 'stock'; };
      const list = long(l, (it) => plate(gearTitle(it), () => put(it.uid), { icon: gearSlot(it), k: `g${it.uid}`, sub: gearLine(it, { was: c.equip[part] || null }), onsee: () => { onsee(); show(it); } })); list.classList.add('stock');
      if (!l.length) list.append(none(all.length ? '条件に合う品を所持していません。' : '付け替えられる品を所持していません。'));
      paint(stock, [sec(`装備できる${SLOTS[part]}`, l.length < all.length ? `${l.length}点 / ${all.length}点` : `${l.length}点`), h('div', { class: 'row', style: 'gap:8px;padding:0 2px' }, btn(['並び順', h('b', { text: name })], () => { view.order = (view.order + 1) % ORDER.length; goods(); }, { class: 'tab sort', k: 'order', se: 'tab', onsee }), btn(['絞り込み', h('b', { text: only })], () => { view.sift = (view.sift + 1) % SIFT.length; goods(); }, { class: 'tab sort', k: 'sift', se: 'tab', onsee }), c.equip[part] && btn('装備を外す', () => put(null), { class: 'tab sort', k: 'off', onsee: () => { onsee(); show(c.equip[part], null); } })), list]);
      list.scrollTop = 0;
    };
    const slots = Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return plate(it ? gearTitle(it) : h('span', { class: 'sub', style: 'font-size:inherit', text: 'なし' }), () => { part = k; goods(); const f = stock.querySelector('.stock button'); if (f) f.focus({ preventScroll: true }); else deny('付け替えられる品を所持していません。'); }, { icon: it ? gearSlot(it) : emptySlot(k), c: '#5f9a4c', sub: it ? gearLine(it, { label: n, marks: false }) : n, k: `s${k}`, first: k === part, burst: false, onsee: () => { stage = null; if (part !== k) { part = k; goods(); } show(c.equip[k]); } }); });
    goods(); show(c.equip[part]);
    return [people(),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:1fr 1fr' },
        h('div', { class: 'pane' }, sec('現在の装備', `${JOBS[c.job].name}　${pos < 0 ? '待機中' : isFront(pos) ? '前衛' : '後衛'}`), h('div', { class: 'list', style: 'gap:5px' }, slots)),
        h('div', { class: 'pane' }, sec('ステータス'), h('div', { class: 'row tight', style: 'align-items:stretch' }, h('div', { class: 'pose' }, portrait(c, 'idle', 5)), graph), sec('発動中のユニーク効果'), h('div', { class: 'scroll list boons' }, boons(c)))),
      h('div', { class: 'cols grow', style: 'grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr)' }, stock, h('div', { class: 'pane' }, sec('性能と、現在の装備との差'), h('div', { class: 'box pane grow' }, detail))),
    ];
  }

  /* ---- スキル。仲間を選ぶと、スキルツリーを開く ---- */
  function skillPane() {
    return [sec('スキルを習得する仲間', '決定すると、スキルツリーを表示します。'), h('div', { class: 'scroll cards' }, list.map((c) => {
      const t = titleOf(c);
      return btn([h('div', { class: 'row', style: 'gap:12px;width:100%' }, slot(charFace(c, 3)), h('div', { class: 'grow', style: 'text-align:left;white-space:nowrap' }, h('div', { style: 'font-size: var(--t3);line-height:1.3' }, c.name, h('span', { class: 'sub', style: 'margin-left:10px', text: `Lv${c.lv}` })), h('div', { class: 'sub', style: 'font-size: var(--t5)', text: `${JOBS[c.job].name} ${t ? t.text : 'ビギナー'}` })), h('div', { class: c.sp ? 'spare on' : 'spare' }, term('sp', '残りSP'), h('b', { text: c.sp }))),
        PATHS[c.job].map((p) => { const max = p.ids.reduce((a, id) => a + SKILLS[id].max, 0), n = spentOn(c, p); return h('div', { class: 'row road', style: `--c:${p.color}` }, h('span', { text: p.name }), h('div', { class: 'grow' }, h('div', { class: 'bar' }, h('i', { style: `width:${n / max * 100}%` }))), h('small', { text: `${n}/${max}` })); })],
      () => skillSheet(list, field, c), { class: 'card', k: `k${c.id}`, first: c === who, se: 'open', onsee: () => { who = c; hint.textContent = `${c.name}のスキルツリーを表示します。`; } });
    }))];
  }

  /* ---- ステータス ---- */
  function statusPane() {
    const c = who, d = derive(c), t = titleOf(c), max = c.lv >= MAX_LEVEL, l = Object.keys(c.skills).filter((k) => c.skills[k]), pos = S.slotOf(g, c), sick = ails(c);
    const gauge = (n, v, m, cls) => h('div', { class: 'vital' }, h('div', { class: 'row sp' }, term(cls || 'hp', n), h('span', null, h('b', { text: v }), h('small', { text: ` / ${m}` }))), bar(v, m, cls));
    return [people(),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:270px minmax(0,1fr)' }, h('div', { class: 'figure' }, portrait(c, c.hp > 0 ? 'idle' : 'down', 9)),
        h('div', { class: 'pane', style: 'gap:12px' }, h('div', { class: 'row sp' }, h('div', null, h('div', { style: 'font-size: var(--t1);line-height:1.2;color:#fff', text: c.name }), h('div', { class: 'sub', text: `${JOBS[c.job].name}　${t ? t.text : 'ビギナー'}` })), h('div', { style: 'text-align:right' }, h('div', { style: 'font-size: var(--t1);line-height:1.2;color:#fff', text: `Lv ${c.lv}` }), h('div', { class: 'sub', text: pos < 0 ? '待機中' : isFront(pos) ? '編成中　前衛' : '編成中　後衛' }))),
          h('p', { class: 'sub', rich: JOBS[c.job].desc }), gauge('HP', c.hp, d.hp, ''), gauge('TP', c.tp, d.tp, 'tp'), h('div', { class: 'vital' }, h('div', { class: 'row sp' }, term('exp', '経験値'), h('small', { text: max ? 'レベルは最大です。' : `次のレベルまで ${expToNext(c.lv) - c.exp}` })), bar(max ? 1 : c.exp, max ? 1 : expToNext(c.lv), 'exp')),
          h('div', { class: 'row', style: 'gap:8px;min-height:28px' }, h('span', { class: 'sub', text: '状態' }), c.hp <= 0 ? h('span', { class: 'tag mark' }, icon('s_ko'), '戦闘不能') : sick.length ? sick : h('span', { class: 'good', style: 'font-size: var(--t4)', text: '良好' }), h('span', { style: 'margin-left:20px' }, term('sp', '残りSP')), h('span', { class: 'gold', text: c.sp })))),
      h('div', { class: 'cols grow', style: 'grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(0,1fr)' },
        h('div', { class: 'pane' }, sec('ステータス'), h('div', { class: 'stats' }, statRadar(c, list, 64), powerBars(c, list, 'slim'))),
        h('div', { class: 'pane', style: 'grid-row:1/3;grid-column:2' }, sec('装備と追加効果'), h('div', { class: 'scroll list', style: 'gap:8px' }, Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return btn([it ? gearSlot(it) : emptySlot(k), h('div', { class: 'grow' }, it ? h('div', null, gearTitle(it)) : h('div', { class: 'sub', style: 'font-size:inherit', text: 'なし' }), h('div', { class: 'gv-rank sub' }, n, it && gearRank(it, false), it && gearGain(it)), it && h('div', { class: 'gv-brief' }, affixRows(it, false), effectOf(it) && h('p', { class: 'gv-note', style: `--c:${effectOf(it).tint}` }, h('b', { text: effectOf(it).name }), rich(effectOf(it).text))))], () => change(k), { class: 'worn', k: `w${k}`, onsee: tell(`決定すると、${c.name}の「${n}」の装備を変更します。`) }); }))),
        h('div', { class: 'pane' }, sec('習得済みのスキル', `${l.length}種`), l.length ? h('div', { class: 'scroll goods known' }, l.map((id) => h('div', null, skillSlot(id, SKILLS[id], { z: 1 }), h('span', { class: SKILLS[id].name.length > 7 ? 'grow long' : 'grow', text: SKILLS[id].name }), skillLevel(c, id, d) ? h('span', { class: 'gold', text: `Lv${skillLevel(c, id, d)}` }) : h('span', { class: 'sub', style: 'font-size:inherit', text: '不可' })))) : none('習得済みのスキルはありません。'))),
    ];
  }

  /* ---- 記録・設定 ---- */
  function recordPane() {
    const done = Object.values(g.quests).filter((q) => q.state === 'done').length, all = Object.keys(QUESTS).length, kills = Object.values(g.kills).reduce((a, b) => a + b, 0), big = Object.keys(ENEMIES).filter((k) => ENEMIES[k].boss || ENEMIES[k].lord);
    const cell = (id, n, v) => h('div', { class: 'fact' }, icon(id, id.startsWith('s_') ? 2 : 1), h('span', { class: 'sub grow', text: n }), h('b', null, v));
    const slain = big.filter((k) => g.kills[k]).length, found = codexCount(g), walked = Math.round(Array.from({ length: g.depth }, (_, i) => S.mapRate(g, i + 1)).reduce((a, b) => a + b, 0) / g.depth);
    const part = (n, v, max, color, note) => h('div', null, ring(Math.round(v / max * 100), { d: 92, color }), h('div', null, h('span', { text: n }), h('small', { class: 'sub', text: note })));
    const swap = btn([h('span', { class: 'grow', text: 'コントローラーのAとBの入れ替え' }), h('b', { class: 'gold', text: swapped() ? 'あり' : 'なし' })], () => { toggleSwap(); draw(); }, { class: 'gauge', k: 'swap', se: 'tab', onsee: tell('AとBの働きが逆になる場合に、切り替えてください。') });
    return [
      sec('冒険の記録'), h('div', { class: 'facts' }, cell('s_day', '経過日数', `${g.day}日目`), cell('m_gold', 'ゴールド', h('span', { class: 'gold', text: `${g.gold.toLocaleString('en-US')}G` })), cell('m_stairs', '到達した階', `地下${g.depth}階`), cell('s_men', '登録した冒険者', `${g.roster.length}/${S.ROSTER_MAX}人`), cell('m_equip', '所持している装備', `${g.gear.length}点`), cell('s_ko', '倒したモンスター', `${kills}体`)),
      h('div', { class: 'rings' }, part('地図の探索率', walked, 100, '#5cc8b4', `地下1階〜地下${g.depth}階`), part('達成したクエスト', done, all, '#e8b84c', `${done}/${all}件`), part('討伐した強敵', slain, big.length, '#f0705a', `${slain}/${big.length}種`), part('発見した効果', found[0], found[1], '#b48cf0', `${found.join('/')}種`)),
      plate('ユニーク効果の図鑑', () => codexSheet(), { icon: 'm_record', c: '#a8503c', kind: 'slim', k: 'codex', se: 'open', sub: '発見した効果の内容と、未発見の効果の手がかりを確認します。', right: h('span', { class: 'gold', text: `${found.join('/')}種` }), onsee: tell('装備に付くユニーク効果のうち、これまでに発見したものを一覧で表示します。') }),
      sec('地図の探索率'), h('div', { class: 'list', style: 'gap:12px;padding:4px 10px' }, Object.values(AREAS).filter((a) => a.from <= g.depth).map((a) => h('div', { class: 'row', style: 'font-size: var(--t4);gap:14px' }, h('span', { style: 'flex:none;width:10.2em', text: a.name }), h('div', { class: 'grow', style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:12px' }, Array.from({ length: 5 }, (_, i) => a.from + i).map((n) => { const v = n <= g.depth ? S.mapRate(g, n) : 0; return h('div', { style: n <= g.depth ? '' : 'opacity:.4' }, h('div', { class: 'row sp', style: 'font-size: var(--t5);line-height:1.4' }, `地下${n}階`, h('span', { class: 'sub', text: n <= g.depth ? `${v}%` : '－' })), bar(v, 100, 'exp')); }))))),
      sec('設定'), h('div', { class: 'list vol', style: 'gap:10px;justify-content:start' }, ...vols.map((v) => v.node), swap),
      h('p', { class: 'sub', style: 'padding:0 10px' }, S.canSave() ? '進行状況は、行動のたびに自動で保存されます。ブラウザーを閉じても、続きから再開できます。' : 'この環境では、進行状況を保存できません。画面を閉じると、内容は失われます。'),
    ];
  }
  const PANE = { item: itemPane, equip: equipPane, skill: skillPane, status: statusPane, record: recordPane };

  const sp = S.party(g).filter((c) => c.sp > 0).length;
  const box = h('div', { class: 'page menu' }, h('div', { class: 'head' }, h('h2', { class: 'cap' }, icon('m_bag'), 'メニュー'), purse),
    // マウスでは、重ねた側をそのまま操作できるようにする
    h('div', { class: 'mcols', onpointermove: (e) => { if (e.pointerType !== 'mouse' || at === `${e.clientX},${e.clientY}`) return; at = `${e.clientX},${e.clientY}`; const r = body.getBoundingClientRect(), over = e.clientX >= r.left && e.clientX <= r.right; if (over !== inside && !(over && blank(cur))) enter(over, true); else { const t = e.target.closest('button:not([tabindex])'); if (t && t !== document.activeElement) { t.focus({ preventScroll: true }); se('move'); } } } }, h('div', { class: 'mside' }, nav, h('div', { class: 'crewbox' }, sec('メンバー'), crew)), body), h('div', { class: 'foot-bar' }, hint, foot));
  nav.append(...ITEMS_OF.map(([k, n, id, c]) => plate(n, () => (blank(k) ? deny('先に、ギルドで冒険者を登録してください。') : enter(true)), { icon: id, c, k, badge: k === 'skill' && sp ? sp : null, burst: false, onsee: () => { if (!inside) see(k); } })));
  se('open');
  open(box, {
    back: () => { if (!inside) return end(); if (stage === 'stock') { stage = null; body.querySelector(`[data-k="s${part}"]`)?.focus({ preventScroll: true }); return; } enter(false); },
    resume: () => { store(); draw(); },
    keys: (e) => { if (e.code === 'PadX') { end(); se('back'); return true; } if (inside && cur === 'record' && vols.some((v) => v.keys(e))) return true; if (!inside && (e.code === 'ArrowRight' || e.code === 'KeyD') && !e.repeat) { nav.querySelector(`[data-k="${cur}"]`)?.click(); return true; } return false; },
  });
  see('item'); draw(); enter(false);
}
