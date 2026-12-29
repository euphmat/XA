// 町と探索中の共通メニュー。左側で項目を選び、右側で内容を操作する
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, tips, sec, open, close, paint, deny, toast, focusFirst } from './ui.js';
import { se } from './sound.js';
import { icon, slot, gearSlot, emptySlot, itemSlot, skillSlot, skillTint, ITEM_TINT } from './icons.js';
import { charFace } from './faces.js';
import { portrait } from './gfx.js';
import { JOBS, SKILLS, SLOTS, GEAR, ITEMS, PATHS, FLOORS, AREAS, QUESTS, ENEMIES } from './data.js';
import { derive, expToNext, skillLevel, costOf, usableSkills, healPower, spentOn, titleOf, MAX_LEVEL } from './chars.js';
import { skillOf } from './powers.js';
import { gearName, gearColor, markText, rankOf, canEquip } from './items.js';
import { effectOf, sourcesOf } from './arcana.js';
import * as S from './state.js';
import { isFront } from './rules.js';
import { gearCard, gearRank, affixRows, statTable, pickAlly, useItem, ails } from './panels.js';
import { skillSheet } from './tree.js';
import { codexSheet, codexCount } from './codex.js';
import { volumeRow } from './volume.js';
import { swapped, toggleSwap } from './pad.js';

const ITEMS_OF = [
  ['item', 'アイテム', 'm_bag', '#d0963c', '回復薬などの使用と、所持している素材の確認を行います。'],
  ['equip', '装備', 'm_equip', '#5f9a4c', '武器、防具、装飾品を付け替えます。'],
  ['skill', 'スキル', 'm_skill', '#4c78d0', 'SPを使用して、スキルを習得します。'],
  ['status', 'ステータス', 'm_reg', '#b0604c', '能力値、装備の効果、習得済みのスキルを確認します。'],
  ['record', '記録・設定', 'm_record', '#5c7a86', '冒険の記録の確認と、音量や操作の設定を行います。'],
];
/** 装備の一覧の並び順。[名称, 比較の基準となる値（大きい順）] */
const basic = (it) => { const s = it.stats; return (s.atk || 0) + (s.mat || 0) + (s.def || 0) + (s.mdf || 0) + (s.agi || 0) + (s.hp || 0) * .3 + (s.tp || 0) * .5; };
const ORDER = [['等級', (it) => rankOf(it) * 100 + (it.effect ? 50 : 0) + it.rarity], ['レア度', (it) => (it.effect ? 1e4 : 0) + it.rarity * 100 + rankOf(it)], ['基本性能', basic], ['新着', (it) => it.uid]];
/** 並び順と絞り込みの設定。画面を閉じても、次に開くまで維持する */
const view = { order: 0, rare: false };
const none = (text) => h('p', { class: 'sub', style: 'padding:8px 12px', text });

/**
 * メニューを開く。list は対象とする仲間、field は探索中か。
 * home は、帰路の鈴を使用した際の処理（探索中のみ）、onclose は、閉じた後の処理
 */
export function openMenu({ list, field = false, home, onclose }) {
  const g = app.g; let cur = 'item', inside = false, at = '', who = list[0], part = 'weapon', stage = null;
  const nav = h('div', { class: 'list', style: 'gap:8px' }), crew = h('div', { class: 'list', style: 'gap:8px' }), body = h('div', { class: 'body mbody' }), hint = h('span'), foot = h('div', { class: 'tips' }), purse = h('div', { class: 'row', style: 'gap:22px' });
  const vols = [volumeRow('bgm'), volumeRow()], tell = (t) => () => { hint.textContent = t; };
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
    purse.replaceChildren(h('span', { class: 'sub', text: field ? `地下${g.run.floor}階　${FLOORS[g.run.floor].title}` : '根方の町' }), h('span', { class: 'sub', text: `${g.day}日目` }), coins(g.gold, 'big'));
    crew.replaceChildren(...S.line(g).map((c, i) => { if (!c) return null; const d = derive(c), line = (n, v, m, cls) => h('div', { class: 'gauge' }, h('em', { text: n }), h('span', { class: 'grow' }, bar(v, m, cls)), h('b', { text: v })); return h('div', { class: `mate ${c.hp > 0 ? '' : 'ko'} ${isFront(i) ? '' : 'rear'}` }, slot(charFace(c, 2, c.hp > 0 ? 'idle' : 'down'), { color: c.hp <= 0 ? '#5a6078' : isFront(i) ? '#6f8a62' : '#4f7c8c' }), h('div', { class: 'grow' }, h('div', { class: 'row sp nm' }, h('span', { text: c.name }), c.hp <= 0 ? h('span', { class: 'tag mark' }, icon('s_ko')) : Object.keys(c.ail || {}).length ? h('span', { class: 'row', style: 'gap:2px' }, ails(c, true)) : h('small', { text: `Lv${c.lv}` })), line('HP', c.hp, d.hp, ''), line('TP', c.tp, d.tp, 'tp'))); }).filter(Boolean));
  }
  const see = (k) => { if (cur === k && body.childNodes.length) return; cur = k; stage = null; draw(); tell(ITEMS_OF.find(([x]) => x === k)[4])(); guide(); };
  const save = () => { store(); draw(); };
  /** 仲間の切り替え */
  const people = () => h('div', { class: 'crewtabs', role: 'tablist' }, list.map((c) => btn([slot(charFace(c, 2), { color: c === who ? '#f2c65c' : '#6f8a62' }), h('span', { class: 'grow', text: c.name }), h('span', { style: 'font-size:15px', text: `Lv${c.lv}` })], () => { who = c; stage = null; draw(); }, { class: 'tab', k: `c${c.id}`, selected: c === who })));

  /* ---- アイテム ---- */
  function use(id) {
    const it = ITEMS[id]; if (it.field === 'return') { if (!home) return deny('探索中に使用するアイテムです。'); end(); home(); return; }
    if (it.group === 'attack' || it.group === 'aid') return deny('戦闘中に使用するアイテムです。');
    if (it.scent) { if (!field) return deny('探索中に使用するアイテムです。'); g.run.scent = { id, left: it.scent.steps }; g.bag[id]--; se('incense'); toast(`${it.name}を使用しました。効果は${it.scent.steps}歩の間、続きます。`); save(); return; }
    const give = (l, name) => { const e = useItem(id, l); if (e) deny(e); else { se(it.revive ? 'revive' : l.length > 1 ? 'soothe' : it.cure && !it.full ? 'purge' : 'heal'); toast(`${name}に${it.name}を使用しました。`); } save(); };
    if (it.target === 'allies') give(S.party(g), 'メンバー全員'); else pickAlly(`${it.name}を使用する相手`, (c) => (it.revive ? c.hp <= 0 : c.hp > 0), (c) => give([c], c.name));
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
        h('div', { class: 'pane' }, sec('探索中に使用できるスキル'), h('div', { class: 'list scroll' }, casters.map(([c, k]) => { const cost = costOf(c, k); return plate(SKILLS[k].name, () => cast(c, k), { icon: skillSlot(k, SKILLS[k]), c: skillTint(SKILLS[k]), sub: `${c.name}　残りTP ${c.tp}`, k: `${c.id}${k}`, right: h('span', { class: 'row', style: 'gap:5px' }, icon('s_tp'), String(cost)), off: c.hp <= 0 ? '戦闘不能のため、使用できません。' : c.tp < cost ? 'TPが不足しています。' : false }); }), !casters.length && none('回復のスキルを習得すると、ここから使用できます。')))),
      h('div', { class: 'pane', style: 'flex:1.1' }, sec('素材', mats.length ? `${mats.length}種　${mats.reduce((a, [, n]) => a + n, 0)}個` : ''), mats.length ? h('div', { class: 'goods scroll', style: 'grid-template-columns:repeat(3,1fr);align-content:start' }, mats.map(([k, n]) => h('div', null, slot(k, { color: '#a08850' }), h('span', { class: 'grow', text: app.names.mats[k] }), h('b', { class: 'many' }, '×', n)))) : none('素材を所持していません。素材は、樹海での採取と戦闘で入手し、町のショップへ納品できます。')),
    ];
  }

  /* ---- 装備。欄を選ぶと、装備できる品の一覧へ移る ---- */
  const boons = (c) => { const l = sourcesOf(c); return l.length ? l.map((e) => h('div', { style: `--c:${e.tint}` }, h('b', { text: e.name }), e.text)) : none('固有効果の付いた装備は、ありません。'); };
  /** ステータスの画面から、選択した欄の装備の変更へ移る */
  const change = (k) => { part = k; see('equip'); enter(true); body.querySelector(`[data-k="s${k}"]`)?.focus({ preventScroll: true }); };
  function equipPane() {
    const c = who, detail = h('div', { class: 'scroll grow' }), stock = h('div', { class: 'pane' }), pos = S.slotOf(g, c);
    const show = (it) => paint(detail, it ? gearCard(it, c, part) : none(`${SLOTS[part]}を装備していません。`));
    const put = (uid) => { se(uid ? 'equip' : 'strip'); S.equip(g, c, part, uid); stage = null; save(); body.querySelector(`[data-k="s${part}"]`)?.focus({ preventScroll: true }); };
    const goods = () => {
      const [name, by] = ORDER[view.order], l = g.gear.filter((x) => GEAR[x.base].slot === part && canEquip(c.job, x) && (!view.rare || x.effect)).sort((a, b) => by(b) - by(a) || rankOf(b) - rankOf(a));
      paint(stock, [sec(`装備できる${SLOTS[part]}`, `${l.length}点`), h('div', { class: 'row', style: 'gap:8px;padding:0 2px' }, btn(['並び順', h('b', { class: 'gold', text: name })], () => { view.order = (view.order + 1) % ORDER.length; goods(); }, { class: 'tab sort', k: 'order', se: 'tab', onsee: () => { stage = 'stock'; } }), btn(['固有効果のみ', h('b', { class: 'gold', text: view.rare ? 'オン' : 'オフ' })], () => { view.rare = !view.rare; goods(); }, { class: 'tab sort', k: 'rare', se: 'tab', onsee: () => { stage = 'stock'; } })), h('div', { class: 'list scroll stock' }, l.map((it) => plate(h('span', { style: `color:${gearColor(it)}`, text: gearName(it) }), () => put(it.uid), { icon: gearSlot(it), kind: 'slim', k: `g${it.uid}`, onsee: () => { stage = 'stock'; show(it); }, right: gearRank(it) })), c.equip[part] && plate('装備を外す', () => put(null), { icon: 'm_close', c: '#8a5a5a', kind: 'slim', k: 'off', onsee: () => { stage = 'stock'; } }), !l.length && none(view.rare ? '固有効果の付いた品を所持していません。' : '付け替えられる品を所持していません。'))]);
    };
    const slots = Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return plate(h('span', { style: it ? `color:${gearColor(it)}` : 'color:var(--sub)', text: it ? gearName(it) : 'なし' }), () => { part = k; goods(); const f = stock.querySelector('.stock button'); if (f) f.focus({ preventScroll: true }); else deny('付け替えられる品を所持していません。'); }, { icon: it ? gearSlot(it) : emptySlot(k), c: '#5f9a4c', sub: n, k: `s${k}`, first: k === part, burst: false, onsee: () => { stage = null; if (part !== k) { part = k; goods(); } show(c.equip[k]); } }); });
    goods(); show(c.equip[part]);
    return [people(),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:1fr 1fr' },
        h('div', { class: 'pane' }, sec('現在の装備', `${JOBS[c.job].name}　${pos < 0 ? '待機中' : isFront(pos) ? '前衛' : '後衛'}`), h('div', { class: 'list', style: 'gap:5px' }, slots)),
        h('div', { class: 'pane' }, sec('能力値'), h('div', { class: 'row tight', style: 'align-items:stretch' }, h('div', { class: 'pose' }, portrait(c, 'idle', 5)), h('div', { class: 'grow' }, statTable(c))), sec('発揮している固有効果'), h('div', { class: 'scroll list boons' }, boons(c)))),
      h('div', { class: 'cols grow', style: 'grid-template-columns:1fr 1fr;grid-template-rows:minmax(0,1fr)' }, stock, h('div', { class: 'pane' }, sec('性能と、現在の装備との差'), h('div', { class: 'box pane grow' }, detail))),
    ];
  }

  /* ---- スキル。仲間を選ぶと、スキルツリーを開く ---- */
  function skillPane() {
    return [sec('スキルを習得する仲間', '決定すると、スキルツリーを表示します。'), h('div', { class: 'scroll cards' }, list.map((c) => {
      const t = titleOf(c), l = Object.keys(c.skills).filter((k) => c.skills[k]);
      return btn([h('div', { class: 'row', style: 'gap:16px;width:100%' }, slot(charFace(c, 3), { color: '#6f8a62' }), h('div', { class: 'grow', style: 'text-align:left' }, h('div', { style: 'font-size:24px;line-height:1.3', text: c.name }), h('div', { class: 'sub', text: `${JOBS[c.job].name}　Lv${c.lv}　${t ? t.text : '駆け出し'}` })), h('div', { class: c.sp ? 'sp on' : 'sp' }, h('small', { text: '残りSP' }), h('b', { text: c.sp }))),
        PATHS[c.job].map((p) => { const max = p.ids.reduce((a, id) => a + SKILLS[id].max, 0), n = spentOn(c, p); return h('div', { class: 'row road', style: `--c:${p.color}` }, h('span', { text: `${p.name}の道` }), h('div', { class: 'grow' }, h('div', { class: 'bar' }, h('i', { style: `width:${n / max * 100}%` }))), h('small', { text: `${n}/${max}` })); }),
        h('div', { class: 'row', style: 'gap:5px;height:40px;width:100%;overflow:hidden' }, l.length ? l.slice(0, 10).map((id) => skillSlot(id, SKILLS[id], { z: 1 })) : h('span', { class: 'sub', text: '習得済みのスキルはありません。' }), l.length > 10 && h('span', { class: 'sub', text: `＋${l.length - 10}` }))],
      () => skillSheet(list, field, c), { class: 'card', k: `k${c.id}`, first: c === who, se: 'open', onsee: () => { who = c; hint.textContent = `${c.name}のスキルツリーを表示します。`; } });
    }))];
  }

  /* ---- ステータス ---- */
  function statusPane() {
    const c = who, d = derive(c), t = titleOf(c), max = c.lv >= MAX_LEVEL, l = Object.keys(c.skills).filter((k) => c.skills[k]), pos = S.slotOf(g, c), sick = ails(c);
    const gauge = (n, v, m, cls) => h('div', { class: 'vital' }, h('div', { class: 'row sp' }, h('em', { text: n }), h('span', null, h('b', { text: v }), h('small', { text: ` / ${m}` }))), bar(v, m, cls));
    return [people(),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:270px minmax(0,1fr)' }, h('div', { class: 'figure' }, portrait(c, c.hp > 0 ? 'idle' : 'down', 9)),
        h('div', { class: 'pane', style: 'gap:12px' }, h('div', { class: 'row sp' }, h('div', null, h('div', { style: 'font-size:36px;line-height:1.2;color:#fff3d4;letter-spacing:.08em', text: c.name }), h('div', { class: 'gold', text: `${JOBS[c.job].name}　${t ? t.text : '駆け出し'}` })), h('div', { style: 'text-align:right' }, h('div', { class: 'gold', style: 'font-size:34px;line-height:1.2', text: `Lv ${c.lv}` }), h('div', { class: 'sub', text: pos < 0 ? '待機中' : isFront(pos) ? '編成中　前衛' : '編成中　後衛' }))),
          h('p', { class: 'sub', text: JOBS[c.job].desc }), gauge('HP', c.hp, d.hp, ''), gauge('TP', c.tp, d.tp, 'tp'), h('div', { class: 'vital' }, h('div', { class: 'row sp' }, h('em', { text: '経験値' }), h('small', { text: max ? 'レベルは上限に達しています。' : `次のレベルまで ${expToNext(c.lv) - c.exp}` })), bar(max ? 1 : c.exp, max ? 1 : expToNext(c.lv), 'exp')),
          h('div', { class: 'row', style: 'gap:8px;min-height:28px' }, h('span', { class: 'sub', text: '状態' }), c.hp <= 0 ? h('span', { class: 'tag mark' }, icon('s_ko'), '戦闘不能') : sick.length ? sick : h('span', { class: 'good', style: 'font-size:18px', text: '良好' }), h('span', { class: 'sub', style: 'margin-left:20px', text: '残りSP' }), h('span', { class: 'gold', text: c.sp })))),
      h('div', { class: 'cols grow', style: 'grid-template-columns:1fr 1fr;grid-template-rows:auto minmax(0,1fr)' },
        h('div', { class: 'pane' }, sec('能力値'), statTable(c)),
        h('div', { class: 'pane', style: 'grid-row:1/3;grid-column:2' }, sec('装備と付加性能'), h('div', { class: 'scroll list', style: 'gap:8px' }, Object.entries(SLOTS).map(([k, n]) => { const it = c.equip[k]; return btn([it ? gearSlot(it) : emptySlot(k), h('div', { class: 'grow' }, h('div', { style: `color:${it ? gearColor(it) : 'var(--sub)'}`, text: it ? gearName(it) : 'なし' }), h('div', { class: 'row sub', style: 'font-size:15px;gap:10px' }, n, it && gearRank(it)), it && h('div', { style: 'font-size:16px;line-height:1.4' }, markText(it) && h('div', { class: 'affix trait' }, h('i', { class: 'gem' }), h('span', { text: markText(it) })), affixRows(it, false), effectOf(it) && h('div', { class: 'uniq-note', style: 'font-size:16px', text: effectOf(it).text })))], () => change(k), { class: 'worn', k: `w${k}`, onsee: tell(`決定すると、${c.name}の「${n}」の装備を変更します。`) }); }))),
        h('div', { class: 'pane' }, sec('習得済みのスキル', `${l.length}種`), l.length ? h('div', { class: 'scroll goods' }, l.map((id) => h('div', null, skillSlot(id, SKILLS[id], { z: 1 }), h('span', { class: 'grow', text: SKILLS[id].name }), h('span', { class: 'gold', text: `Lv${skillLevel(c, id, d)}` })))) : none('習得済みのスキルはありません。'))),
    ];
  }

  /* ---- 記録・設定 ---- */
  function recordPane() {
    const done = Object.values(g.quests).filter((q) => q.state === 'done').length, all = Object.keys(QUESTS).length, kills = Object.values(g.kills).reduce((a, b) => a + b, 0), big = Object.keys(ENEMIES).filter((k) => ENEMIES[k].boss || ENEMIES[k].lord);
    const cell = (id, n, v) => h('div', { class: 'fact' }, icon(id, id[0] === 's' ? 2 : 1), h('span', { class: 'sub', text: n }), h('b', null, v));
    const swap = btn([h('span', { class: 'grow', text: 'コントローラーのAとBの入れ替え' }), h('b', { class: 'gold', text: swapped() ? 'あり' : 'なし' })], () => { toggleSwap(); draw(); }, { class: 'gauge', k: 'swap', se: 'tab', onsee: tell('AとBの働きが逆になる場合に、切り替えてください。') });
    return [
      sec('冒険の記録'), h('div', { class: 'facts' }, cell('m_title', '経過日数', `${g.day}日目`), cell('m_gold', '所持金', `${g.gold}G`), cell('m_stairs', '到達した階', `地下${g.depth}階`), cell('m_reg', '登録した冒険者', `${g.roster.length}/${S.ROSTER_MAX}人`), cell('m_quest', '達成した依頼', `${done}/${all}件`), cell('m_equip', '所持している装備', `${g.gear.length}/${S.STASH_MAX}点`), cell('s_cut', '倒した魔物', `${kills}体`), cell('s_ko', '討伐した強敵', `${big.filter((k) => g.kills[k]).length}/${big.length}種`)),
      plate('固有効果の図鑑', () => codexSheet(), { icon: 'm_record', c: '#a8503c', kind: 'slim', k: 'codex', se: 'open', sub: '発見した効果の内容と、未発見の効果の手がかりを確認します。', right: h('span', { class: 'gold', text: `${codexCount(g).join('/')}種` }), onsee: tell('装備に付く固有効果のうち、これまでに発見したものを一覧で表示します。') }),
      sec('地図の踏破率'), h('div', { class: 'list', style: 'gap:12px;padding:4px 10px' }, Object.values(AREAS).filter((a) => a.from <= g.depth).map((a) => h('div', { class: 'row', style: 'font-size:18px;gap:14px' }, h('span', { style: 'width:150px', text: a.name }), h('div', { class: 'grow', style: 'display:grid;grid-template-columns:repeat(5,1fr);gap:12px' }, Array.from({ length: 5 }, (_, i) => a.from + i).map((n) => { const v = n <= g.depth ? S.mapRate(g, n) : 0; return h('div', { style: n <= g.depth ? '' : 'opacity:.4' }, h('div', { class: 'row sp', style: 'font-size:15px;line-height:1.4' }, `地下${n}階`, h('span', { class: 'gold', text: n <= g.depth ? `${v}%` : '－' })), bar(v, 100, 'exp')); }))))),
      sec('設定'), h('div', { class: 'list vol', style: 'gap:10px;justify-content:start' }, ...vols.map((v) => v.node), swap),
      h('p', { class: 'sub', style: 'padding:0 10px' }, S.canSave() ? '進行状況は、行動のたびに自動で保存されます。ブラウザーを閉じても、続きから再開できます。' : 'この環境では、進行状況を保存できません。画面を閉じると、内容は失われます。'),
    ];
  }
  const PANE = { item: itemPane, equip: equipPane, skill: skillPane, status: statusPane, record: recordPane };

  const sp = S.party(g).filter((c) => c.sp > 0).length;
  const box = h('div', { class: 'page menu' }, h('div', { class: 'head' }, h('h2', { class: 'cap', text: 'メニュー' }), purse),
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
