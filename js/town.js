// 町と施設
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, key, sec, enter, hover, scene, paint, tabs, long, toast, deny, notice, ask, fade } from './ui.js';
import { se, orElse, lootSound } from './sound.js';
import { bgm } from './music.js';
import { icon, slot, gearSlot, emptySlot, itemSlot, skillSlot, ITEM_TINT } from './icons.js';
import { npcFace, charFace, foeFace, questSlot } from './faces.js';
import { portrait, LOOKS, loadBack } from './gfx.js';
import { drawTown, drawRoom, spotOf } from './townscape.js';
import { FACILITIES, AREAS, ENEMIES, FLOORS, RARITY, JOBS, PATHS, SKILLS, ITEMS, GEAR, MATERIALS, QUESTS, SLOTS } from './data.js';
import { REAR } from './skills-rear.js';
import { FRONT } from './rules.js';
import { GOODS } from './goods.js';
import * as S from './state.js';
import { gearName, gearColor, sellPrice, plainGear, canEquip } from './items.js';
import { stall, stallPrice, buyStall, mysteryPrice, buyMystery } from './market.js';
import { sheet, partyStrip, seating, gearCard, changeList, lootCard, gearRank, stars, statTable } from './panels.js';
import { openMenu } from './menu.js';

const NAMES = ['アオイ', 'レン', 'ナギ', 'ソラ', 'ミオ', 'カイ', 'ユズ', 'トウヤ', 'シオン', 'リク', 'ハル', 'イツキ', 'サクヤ', 'アキ', 'ルイ', 'コハク', 'ヒナタ', 'ツバサ', 'マコト', 'ユウキ', 'カエデ', 'スバル', 'ホタル', 'ミナト', 'チハヤ', 'アサヒ', 'シズク', 'ヒスイ', 'タマキ', 'ハヤテ', 'ミヤビ', 'イブキ', 'カナデ', 'ツムギ', 'ヨルカ', 'セツナ'];
const freeName = () => { const used = app.g.roster.map((c) => c.name); return app.rng.pick(NAMES.filter((n) => !used.includes(n))) || '冒険者'; };

/* ---- 町 ---- */
/** 上端の見出し。町と施設で共通に使用する */
const crown = (over, name, chips) => h('div', { class: 'crown' }, h('div', null, h('div', { class: 'sub', text: over }), h('div', { class: 'big', text: name })), chips);
/** 見出しの右側に並べる、日数、所持金、メニューのボタン */
const purse = (box = h('div', { class: 'chips' }), kb = 'Esc') => { box.replaceChildren(h('div', { text: `${app.g.day}日目` }), h('div', null, coins(app.g.gold)), menuBtn(kb)); return box; };
/** sel は、最初に選択する施設の id */
export function town(sel = 'gate') {
  const g = app.g; store(); bgm('town');
  app.draw = (x, t) => drawTown(x, t, cur.id, S.party(g));
  const all = FACILITIES, first = Math.max(0, all.findIndex((f) => f.id === sel)), text = (f) => f.desc || (g.depth > 1 ? `樹海の探索に出発します。地下${g.depth}階まで到達しています。` : '地下1階「エメラルドフォレスト」の探索に出発します。');
  const label = h('span'), pin = h('div', { class: 'pin' }, label), about = h('div', { class: 'about' });
  let cur = all[first]; const state = () => JSON.stringify([g.party, g.gold, g.bag, S.party(g).map((c) => [c.hp, c.tp, c.sp]), hurt()]), was = state();
  const see = (f) => { const [x, y] = spotOf(f.id).mark; cur = f; label.textContent = f.name; pin.style.left = `${x * 4}px`; pin.style.top = `${y * 4}px`; about.replaceChildren(h('b', { text: f.name }), h('span', { text: text(f) }), h('span', { class: 'r', text: news(f.id).join('　') })); };
  const go = (i) => { if (all[i].id === 'gate') depart(); else { se('door'); fade(() => facility(all[i])); } };
  const box = h('div', { class: 'places' }, all.map((f, i) => plate(f.short || f.name, () => go(i), { icon: `m_${f.id}`, c: THEME[f.id], badge: alertOf(f.id), sub: brief(f.id), k: f.id, onsee: () => see(f), first: i === first })));
  scene(h('div', null,
    all.map((f, i) => { const [x, y, w, z] = spotOf(f.id).box; return h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-hidden': 'true', style: `left:${x * 4}px;top:${y * 4}px;width:${w * 4}px;height:${z * 4}px`, onpointerenter: hover(() => { const b = box.querySelectorAll('button')[i]; if (b !== document.activeElement) { b.focus(); se('move'); } }), onclick: () => orElse('ok', () => go(i)) }); }),
    pin, crown('大樹の根元に広がる、冒険者の町', 'ルートタウン', purse()),
    h('div', { class: 'deck low' }, about, enter(box)), partyStrip()), { back: menu, keys: menuKey, resume: () => { if (state() !== was) town(cur.id); } });
  see(all[first]); box.querySelectorAll('button')[first].focus();
}
/* 施設ごとの基調色、現在の状況、注意を促す印 */
const THEME = { guild: '#4676bc', shop: '#c4503c', inn: '#5a5aa8', tavern: '#c08030', gate: '#4a9048' };
const ready = () => Object.keys(QUESTS).filter((k) => app.g.quests[k]?.state === 'active' && S.questProgress(app.g, k) >= QUESTS[k].need).length;
const hurt = () => roster().filter((c) => c.hp <= 0).length, owned = () => Object.values(app.g.mats).reduce((a, b) => a + b, 0), learnable = () => S.party(app.g).filter((c) => c.sp > 0).length;
function news(id) {
  const g = app.g, bill = S.innBill(g), active = Object.values(g.quests).filter((q) => q.state === 'active').length;
  return { guild: [`登録 ${roster().length}/${S.ROSTER_MAX}人`, `編成中 ${S.party(g).length}/${S.PARTY_MAX}人`], shop: [`納品できる素材 ${owned()}個`], inn: [`宿泊費 ${bill.total}G`, bill.down.length && `治療が必要 ${bill.down.length}人`], tavern: [`受注中 ${active}件`, ready() && `報告可 ${ready()}件`], gate: [`地下${g.depth}階`, `探索率 ${S.mapRate(g, g.depth)}%`] }[id].filter(Boolean);
}
/** 札に表示する、短い現況 */
const brief = (id) => ({ guild: `登録 ${roster().length}人`, shop: `素材 ${owned()}個`, inn: `宿泊費 ${S.innBill(app.g).total}G`, tavern: ready() ? `報告可 ${ready()}件` : `受注中 ${Object.values(app.g.quests).filter((q) => q.state === 'active').length}件`, gate: `地下${app.g.depth}階　${S.mapRate(app.g, app.g.depth)}%` })[id];
const alertOf = (id) => (id === 'guild' ? !S.party(app.g).length : id === 'inn' ? hurt() || null : id === 'tavern' ? ready() || null : null);
/** 町と施設で開く、共通のメニュー。＋ボタン、画面上の「メニュー」、町では X と Esc、施設では M でも開く */
const menu = () => openMenu({ list: ordered() });
const menuKey = (e) => { if (e.code !== 'PadX' && e.code !== 'KeyM') return false; menu(); return true; };
/** マウス用のボタン。キーボードとコントローラーでは、専用のキーで開く */
const menuBtn = (kb) => btn([icon('m_bag', 1), 'メニュー', key(kb, '＋'), learnable() > 0 && h('span', { class: 'badge', text: learnable() })], menu, { class: 'tab', skip: true, se: null });
async function depart() {
  const g = app.g, P = S.party(g);
  if (!P.length) return deny('ギルドでメンバーを編成してください。');
  if (P.every((c) => c.hp <= 0)) return deny('宿屋に宿泊して、治療を受けてください。');
  if (P.length < S.PARTY_MAX && !(await ask(`メンバーは${P.length}人です。このまま出発しますか？`, '出発する', '町に残る', null))) return;
  if (P.some((c) => c.hp <= 0) && !(await ask('戦闘不能の仲間がいます。このまま出発しますか？', '出発する', '町に残る', null))) return;
  const go = (n) => { se('depart'); S.startRun(g, n); fade(() => app.go.explore(true)); };
  if (g.depth < 2) return go(1);
  se('open'); floorSheet(go);
}
/** 領域ごとの基調色と、背景の絵 */
const AREA_TINT = { 1: '#4a9048', 2: '#3a8aa0', 3: '#b8602c', 4: '#4a5ab0', 5: '#c8a040' };
/** 出発する階を選択する。領域ごとに切り替え、右側に、選択中の階の情報を表示する */
function floorSheet(go) {
  let area = FLOORS[app.g.depth].area;
  const { end } = sheet('出発する階の選択', (redraw) => {
    const g = app.g, P = S.party(g), lv = Math.round(P.reduce((s, c) => s + c.lv, 0) / P.length), { name, from, to } = AREAS[area], info = h('div', { class: 'box scroll', style: 'padding:0' }), open = Object.keys(AREAS).filter((k) => AREAS[k].from <= g.depth).map(Number), list = Array.from({ length: to - from + 1 }, (_, i) => from + i), last = Math.min(to, g.depth);
    const show = (n) => {
      const f = FLOORS[n], c = h('canvas', { width: 640, height: 210, class: 'px', style: 'display:block;width:100%', 'aria-hidden': 'true' }), x = c.getContext('2d'); loadBack(area).then((pic) => x.drawImage(pic, 0, 210, 640, 210, 0, 0, 640, 210), () => {}); const [low, high] = f.advice.split('〜').map(Number);
      const foes = [...new Set([f.guard, ...f.foes.map((d) => d.enemy), f.boss].filter(Boolean))];
      paint(info, [c, h('div', { style: 'padding:14px 18px;display:grid;gap:10px' }, h('div', null, h('div', { class: 'sub', text: `地下${n}階　${name}` }), h('h2', { text: f.sub })), h('p', { text: f.desc }),
        h('div', { class: 'row sp' }, h('span', { text: `推奨レベル　${f.advice}` }), h('span', { class: lv < low ? 'bad' : lv > high ? 'sub' : 'good', text: `メンバーの平均 Lv${lv}` })), h('div', { class: 'row', style: 'gap:12px' }, h('span', { class: 'sub', text: '探索率' }), h('div', { class: 'grow' }, bar(S.mapRate(g, n), 100, 'exp')), h('span', { class: 'gold', text: `${S.mapRate(g, n)}%` })),
        sec('強敵とエリアボス'), h('div', { class: 'list', style: 'gap:6px' }, foes.map((id) => h('div', { class: 'row', style: 'gap:12px' }, slot(foeFace(id), { color: ENEMIES[id].lord ? '#d8a03c' : '#c8503c' }), h('span', { class: 'grow', text: ENEMIES[id].name }), h('span', { class: g.kills[id] ? 'good' : 'sub', text: g.kills[id] ? `討伐 ${g.kills[id]}回` : '未討伐' })))))]);
    };
    show(last);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 520px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs(open.map((k) => [k, AREAS[k].name]), area, (k) => { area = k; redraw(); })),
      h('div', { class: 'list scroll' }, list.map((n) => (n > g.depth
        ? plate(`地下${n}階　？？？`, null, { icon: 'm_stairs', c: '#5c6460', skip: true, off: 'この階へ続く階段を、まだ発見していません。', sub: '未到達' })
        : plate(`地下${n}階　${FLOORS[n].sub}`, () => { end(); go(n); }, { icon: 'm_stairs', c: AREA_TINT[area], se: null, k: `f${n}`, first: n === last, onsee: () => show(n), sub: `推奨レベル ${FLOORS[n].advice}`, right: h('span', { class: 'sub', text: `探索率 ${S.mapRate(g, n)}%` }) })))), info);
  }, { pic: 'm_stairs' });
}

/* ---- 施設 ---- */
const WHO = { guild: 'ギルドマスター', shop: '店主', inn: 'おかみ', tavern: '酒場の主人' };
function facility(f) {
  const g = app.g; store();
  app.draw = (x, t) => drawRoom(x, f.id, t, f.npc, S.party(g));
  const say = h('p', { text: f.hello }), cmds = h('div', { class: 'list orders' }), info = h('div', { class: 'pane grow', style: 'overflow:hidden' }), strip = h('div'), money = purse(undefined, 'M');
  const leave = () => { se('door'); fade(() => town(f.id)); };
  const redraw = () => { purse(money, 'M'); paint(cmds, [...MENU[f.id](redraw, (t) => { say.textContent = t; }), plate('町へ戻る', leave, { k: 'leave', icon: 'm_leave', c: '#6c84a8' })]); info.replaceChildren(...INFO[f.id]().flat().filter(Boolean)); strip.replaceChildren(partyStrip()); store(); };
  scene(h('div', null, crown('ルートタウン', f.name, money),
    h('div', { class: 'deck room' }, h('div', { class: 'main', style: 'grid-template-columns:400px minmax(0,1fr);gap:32px' }, cmds,
      h('div', { class: 'pane' }, h('div', { class: 'talk' }, slot(npcFace(f.npc), { color: THEME[f.id] }), h('div', { class: 'grow' }, h('div', { class: 'who-is', text: WHO[f.id] }), say)), info))), strip), { back: leave, keys: menuKey, resume: redraw });
  redraw(); enter(cmds);
}
/** 施設ごとの詳しい情報 */
const line = (a, b, cls = '') => h('div', { class: 'row sp fact-line' }, h('span', { text: a }), h('span', { class: cls }, b));
const INFO = {
  guild: () => { const l = roster(), P = S.party(app.g); return [sec('登録している冒険者', `${l.length}/${S.ROSTER_MAX}人　編成中 ${P.length}人`), h('div', { class: 'faces' }, l.map((c) => h('div', { class: P.includes(c) ? 'in' : '', title: c.name }, slot(charFace(c, 2, c.hp > 0 ? 'idle' : 'down'), { color: P.includes(c) ? '#f2c65c' : '#6f8a62' }), h('small', { text: `Lv${c.lv}` }))), !l.length && h('p', { class: 'sub', text: '登録している冒険者はいません。' }))]; },
  shop: () => { const g = app.g, m = Object.entries(g.mats).filter(([, n]) => n > 0), next = S.lockedGoods(g).filter((d) => S.hinted(g, d)).slice(0, 2); return [sec('納品できる素材', m.length ? `合計 ${m.reduce((a, [k, n]) => a + MATERIALS[k].price * n, 0)}G` : ''), m.length ? h('div', { class: 'row', style: 'gap:6px;flex:none;height:38px;overflow:hidden;padding:0 4px' }, m.slice(0, 15).map(([k, n]) => slot(k, { z: 1, color: '#a08850', count: n })), m.length > 15 && h('span', { class: 'sub', text: `ほか${m.length - 15}種` })) : h('p', { class: 'sub', style: 'padding:4px 8px;height:44px', text: '素材を所持していません。' }), sec('まもなく並ぶ品'), next.length ? h('ul', { class: 'grid2', style: 'flex:none;gap:4px' }, next.map(lockRow)) : h('p', { class: 'sub', style: 'padding:4px 8px', text: '新しい素材を発見すると、品揃えが増えます。' })]; },
  inn: () => { const g = app.g, b = S.innBill(g); return [sec('ご請求の内訳'), h('div', { class: 'list', style: 'gap:2px;padding:0 10px' }, line('宿泊費', coins(b.base)), line(b.down.length ? `治療費　${b.down.map((c) => c.name).join('、')}` : '治療費　該当者なし', coins(b.cure)), line('合計', coins(b.total), 'total')), line('宿泊後のゴールド', g.gold < b.base ? '不足しています' : coins(g.gold - b.pay), g.gold < b.total ? 'hot' : '')]; },
  tavern: () => { const g = app.g, l = Object.keys(g.quests).filter((k) => g.quests[k].state === 'active'), done = Object.values(g.quests).filter((q) => q.state === 'done').length; return [sec('受注中のクエスト', `達成済み ${done}/${Object.keys(QUESTS).length}件`), l.length ? h('div', { class: 'list', style: 'gap:8px;padding:2px 8px' }, l.slice(0, 5).map((k) => { const q = QUESTS[k], v = S.questProgress(g, k); return h('div', { class: 'row', style: 'gap:14px;font-size: var(--t4)' }, h('span', { style: 'width:300px', text: q.name }), h('div', { class: 'grow' }, bar(v, q.need, 'exp')), h('span', { class: v >= q.need ? 'gold' : 'sub', style: 'width:76px;text-align:right', text: v >= q.need ? '報告可' : `${v}/${q.need}${q.kind === 'map' ? '%' : ''}` })); })) : h('p', { class: 'sub', style: 'padding:4px 8px', text: '受注中のクエストはありません。掲示板から選択してください。' })]; },
};
const roster = () => app.g.roster;
const need = (fn) => () => (roster().length ? fn() : deny('先に冒険者を登録してください。'));
const ordered = () => [...S.party(app.g), ...roster().filter((c) => !app.g.party.includes(c.id))];
const MENU = {
  guild: (redraw) => [
    plate('メンバーの編成', need(() => formation(redraw)), { k: 'form', icon: 'm_form', c: '#c4503c', sub: '前衛と後衛のメンバーを決めます。' }), plate('冒険者の登録', () => register(redraw), { k: 'reg', icon: 'm_reg', c: '#d0963c', sub: `仲間を登録します（${roster().length}/${S.ROSTER_MAX}人）。`, off: roster().length >= S.ROSTER_MAX ? `登録は${S.ROSTER_MAX}人までです。` : false })],
  shop: (redraw) => [plate('アイテムを購入する', () => buyItems(redraw), { k: 'item', icon: 'potion', c: '#c4503c', sub: '回復薬などを取り扱っています。' }), plate('装備を購入する', () => buyGear(redraw), { k: 'gear', icon: 'm_equip', c: '#5f9a4c', sub: '武器、防具、装飾品です。' }), plate('掘り出し物を確認する', () => stallSheet(redraw), { k: 'stall', icon: 'm_chest', c: '#a8503c', sub: '日替わりの逸品と、未鑑定の装備です。', right: `${stall(app.g, app.rng).length}点` }), plate('装備を売却する', () => sellSheet(redraw), { k: 'sell', icon: 'm_sell', c: '#d0963c', sub: '不要な装備を売却します。', right: `${app.g.gear.length}点` }), plate('素材を納品する', () => deliverSheet(redraw), { k: 'mat', icon: 'm_deliver', c: '#8a6a44', sub: '品揃えが増えます。', right: `${owned()}個` })],
  inn: (redraw, say) => {
    const g = app.g, { total, down } = S.innBill(g), stay = async () => {
      const b = S.innBill(g), left = b.down.length - b.able.length; if (g.gold < b.base) { se('no'); say('申し訳ございません。お代が足りないようです。'); return; }
      if (left && !(await ask(`ゴールドが不足しているため、${b.down.length}人のうち${b.able.length}人だけを治します。料金は${b.pay}Gです。宿泊しますか？`, '宿泊する', 'やめる', null))) return;
      S.stayInn(g); se('rest'); fade(() => { redraw(); say(left ? `おはようございます。${left}人の方は、まだ治療が必要なご様子です。` : b.able.length ? 'おはようございます。お怪我をされた方も、すっかりお元気になられましたよ。' : 'おはようございます。皆さま、すっかり回復されましたね。'); });
    };
    return [plate('宿泊する', stay, { k: 'stay', icon: 'm_stay', c: '#5a5ab8', sub: down.length ? '全員の回復と治療' : 'HPとTPの回復', right: coins(total), off: roster().length ? false : '先に冒険者を登録してください。' })];
  },
  tavern: (redraw) => [plate('クエストを確認する', () => questSheet(redraw), { k: 'quest', icon: 'm_quest', c: '#c08030', sub: ready() ? h('span', { class: 'gold', text: `報告できるクエストが${ready()}件あります。` }) : '受注と報告を行います。', badge: ready() || null })],
};

/* ---- ギルド ---- */
/** 編成。上段が前衛、下段が後衛。1人目を選び、続けて入れ替え先（空いている枠を含む）を選ぶ */
function formation(done) {
  let held = null; // {slot} または {id}
  sheet('メンバーの編成', (redraw) => {
    const g = app.g, seats = S.line(g), rest = roster().filter((c) => !g.party.includes(c.id)), info = h('div', { class: 'pane' }), who = (me) => (me.id ? roster().find((c) => c.id === me.id) : seats[me.slot]);
    const rear = (c) => { const l = REAR[c.job].filter((id) => c.skills[id]); return [sec('後衛スキル', '後衛にいる間、きっかけに応じて発動します'), h('div', { class: 'goods' }, l.map((id) => h('div', null, skillSlot(id, SKILLS[id], { z: 1 }), h('span', { class: 'grow' }, SKILLS[id].name, h('small', { class: 'sub', style: 'display:block;font-size: var(--t5);line-height:1.25', text: SKILLS[id].when })), h('span', { class: 'gold', text: `Lv${c.skills[id]}` }))), !l.length && h('p', { class: 'sub', style: 'grid-column:1/-1', text: '習得している後衛スキルはありません。' }))]; };
    const show = (c, i) => paint(info, c ? [sec(c.name, `${JOBS[c.job].name}　Lv${c.lv}`), h('div', { class: 'row', style: 'gap:18px;align-items:center' }, h('div', { class: 'pose' }, portrait(c, c.hp > 0 ? 'idle' : 'down', 6)), h('div', { class: 'grow' }, statTable(c))), h('div', { class: 'goods' }, Object.keys(SLOTS).map((k) => { const it = c.equip[k]; return h('div', null, it ? gearSlot(it, 1) : emptySlot(k, 1), h('span', { style: `color:${it ? gearColor(it) : 'var(--sub)'}`, text: it ? gearName(it) : `${SLOTS[k]}　なし` })); })), rear(c)] : [sec('空きの枠', i < FRONT ? '前衛' : '後衛'), h('p', { class: 'sub', style: 'padding:4px 10px', text: 'この枠と仲間を続けて選択すると、仲間がこの枠に移ります。' })]);
    const swap = (a, b) => { if (a.id && b.id) return false; if (a.id || b.id) return S.assign(g, a.slot ?? b.slot, who(a.id ? a : b)); const p = g.party; [p[a.slot], p[b.slot]] = [p[b.slot] ?? null, p[a.slot] ?? null]; return true; };
    const same = (a, b) => a.slot === b.slot && a.id === b.id;
    const pick = (me) => { if (!held) held = me; else if (same(held, me)) held = null; else if (swap(held, me)) { se('swap'); held = null; store(); } else held = me; redraw(); };
    const cell = (c, me, k) => plate(c ? c.name : '空き', () => pick(me), { class: 'ally', icon: c ? slot(charFace(c, 3, c.hp > 0 ? 'idle' : 'down')) : slot('m_form', { cls: 'void' }), c: held ? '#c8862c' : me.slot >= FRONT ? '#3f7f8c' : '#4c78c0', sub: c ? `${JOBS[c.job].name}　Lv${c.lv}` : me.slot < FRONT ? '前衛の枠' : '後衛の枠', k, pressed: !!held && same(held, me), onsee: () => show(c, me.slot) });
    const c = held && who(held); show(c || seats.find(Boolean), 0);
    const remove = async () => { if (!(await ask(`${c.name}の登録を解除します。元に戻すことはできません。よろしいですか？`, 'はい', 'いいえ', 'part'))) return; S.removeChar(g, c.id); held = null; store(); redraw(); };
    const out = () => { if (!S.assign(g, held.slot, null)) return deny('編成には、1人以上のメンバーが必要です。'); se('part'); held = null; store(); redraw(); };
    return [h('div', { class: 'pane', style: 'grid-column:1/-1;gap:10px' }, seating(seats, (x, i) => cell(x, { slot: i }, `p${i}`), true),
      h('div', { class: 'row', style: 'gap:14px;min-height:52px;padding:0 4px' }, h('p', { class: 'grow sub', style: 'font-size: var(--t4);line-height:1.45' }, c ? `${c.name}の入れ替え先を選択してください。空いている枠も選択できます。` : ['前衛は、行動と攻撃を担当します。後衛は敵に狙われず、毎ターン、HPとTPが回復します。', h('br'), '戦闘中は、上下に並ぶ2人が自由に交代できます。']),
        c && held.slot !== undefined && plate('外す', out, { icon: 'm_leave', c: '#6c84a8', kind: 'slim', k: 'out', se: null, style: 'width:150px' }), c && plate('登録を解除する', remove, { icon: 'm_close', c: '#a04c4c', kind: 'slim', k: 'del', style: 'width:270px' }))),
    h('div', { class: 'cols', style: 'grid-template-columns:1.16fr 1fr;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, info,
      h('div', { class: 'pane' }, sec('待機中', `編成中 ${S.party(g).length}/${S.PARTY_MAX}人　登録 ${roster().length}/${S.ROSTER_MAX}人`), h('div', { class: 'scroll grid2', style: 'flex:1;align-content:start;padding:3px 6px 3px 3px' }, rest.map((x) => cell(x, { id: x.id }, `r${x.id}`)), !rest.length && h('p', { class: 'sub', style: 'padding:4px 10px;grid-column:1/-1', text: '待機中の冒険者はいません。' }))))];
  }, { back: done, pic: 'm_form', rows: 'auto minmax(0,1fr)', hint: '2人を続けて選択すると、配置を入れ替えます。' });
}
/** 職業の説明に表示する能力値と、棒の長さの基準 */
const TRAIT = [['hp', 'HP', 76], ['tp', 'TP', 40], ['str', 'パワー', 15], ['vit', 'タフネス', 15], ['int', 'マジック', 15], ['agi', 'スピード', 15], ['luk', 'ラック', 15]];
function register(done) {
  let job = 'swordsman', look = 0, name = freeName(); const low = document.getElementById('stage').clientHeight < 1400; // 横長のウィンドウでは、舞台が低くなるため、職業の絵を小さく表示する
  const s = sheet('冒険者の登録', (redraw) => {
    const field = h('input', { type: 'text', id: 'name', maxlength: 8, value: name, 'aria-label': '名前', autocomplete: 'off', data: { k: 'name' }, oninput: (e) => { name = e.target.value; } }), j = JOBS[job];
    return h('div', { class: 'pane', style: `grid-column:1/-1;gap:${low ? 5 : 16}px` }, sec('職業'), h('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px 12px' }, Object.entries(JOBS).map(([k, x]) => btn([portrait({ job: k, look: k === job ? look : 0, equip: {} }, 'idle', low ? 4 : 6), h('span', { style: 'font-size: var(--t3);line-height:1.3', text: x.name })], () => { job = k; look = 0; redraw(); }, { class: 'card', k, pressed: k === job }))),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:1fr 1.5fr' },
        h('div', { class: 'pane' }, sec(j.name, `登録済み ${roster().filter((c) => c.job === job).length}人`), h('p', { class: 'sub', style: 'min-height:78px', text: j.desc }), TRAIT.map(([k, n, max]) => h('div', { class: 'row', style: `gap:12px;font-size: var(--t4);line-height:${low ? 1.2 : 1.35}` }, h('span', { style: 'flex:none;width:4.2em', text: n }), h('div', { class: 'grow' }, bar(j.base[k], max, k === 'tp' ? 'tp' : 'exp')), h('span', { style: 'width:34px;text-align:right', text: j.base[k] })))),
        h('div', { class: 'pane' }, sec('極められる3つの道'), PATHS[job].map((p) => h('div', { class: 'path', style: `--c:${p.color}` }, h('div', { class: 'row sp' }, h('b', { text: `${p.name}の道` }), h('span', { class: 'sub', text: p.text })), h('p', { class: 'sub', text: `${p.ids.slice(0, 4).map((id) => SKILLS[id].name).join('、')} など` }))),
          h('div', { class: 'path', style: '--c:#8fd0c0' }, h('div', { class: 'row sp' }, h('b', { text: '後衛スキル' }), h('span', { class: 'sub', text: '後衛で、きっかけに応じて発動' })), h('p', { class: 'sub', text: REAR[job].map((id) => SKILLS[id].name).join('、') })))),
      h('div', { class: 'cols', style: 'flex:none;grid-template-columns:1fr 1.5fr' }, h('div', { class: 'pane' }, sec('外見'), h('div', { class: 'row' }, Array.from({ length: LOOKS }, (_, i) => btn(portrait({ job, look: i, equip: {} }, 'idle', 4), () => { look = i; redraw(); }, { class: 'card', k: `l${i}`, pressed: i === look, aria: `外見${i + 1}` })))),
        h('div', { class: 'pane' }, sec('名前'), h('div', { class: 'row' }, field, btn('別の名前', () => { name = freeName(); redraw(); }, { class: 'tab', k: 'rand', se: 'tab' })),
          plate('この内容で登録する', () => { const n = name.trim(); if (!n) return deny('名前を入力してください。'); const c = S.addChar(app.g, n, job, look); if (!c) return deny('これ以上は登録できません。'); store(); s.end(); se('join'); toast(`${c.name}を登録しました。${app.g.party.includes(c.id) ? 'メンバーに加わりました。' : '待機中です。'}`); }, { k: 'ok', icon: 'm_ok', c: '#4fa060', style: 'width:420px;margin-top:6px' }))));
  }, { back: done, pic: 'm_reg' });
}

/* ---- ショップ ---- */
const needs = (d) => h('div', { class: 'need' }, Object.entries(d.unlock).map(([m, n]) => { const v = Math.min(n, app.g.given[m] || 0); return h('span', { class: v >= n ? 'good' : '' }, icon(m, 1), `${MATERIALS[m].name} ${v}/${n}`); }));
const lockRow = (d) => h('li', { class: 'lock' }, slot(d.id, { cls: 'plain' }), h('div', { class: 'grow' }, h('div', { style: 'color:var(--sub)', text: d.name }), needs(d)));
const lockHead = () => h('li', { class: 'row', style: 'gap:8px' }, icon('m_deliver', 1), '納品後に並ぶ品');
/** 納品後に並ぶ品の一覧。未発見の素材を必要とする品は、件数だけを表示する */
function lockList(lock) {
  if (!lock.length) return null; const seen = lock.filter((d) => S.hinted(app.g, d)), rest = lock.length - seen.length;
  return h('ul', { style: 'margin-top:10px' }, lockHead(), seen.map(lockRow), rest > 0 && h('li', { class: 'lock sub', text: `${seen.length ? 'このほかに、' : ''}未発見の素材を必要とする品が${rest}点あります。` }));
}
function buyItems(done) {
  let tab = 'heal';
  sheet('アイテムの購入', (redraw) => {
    const g = app.g, lock = S.lockedGoods(g).filter((d) => ITEMS[d.id] && ITEMS[d.id].group === tab), ids = S.shopItems(g).filter((k) => ITEMS[k].group === tab);
    return [h('div', { class: 'cols', style: `grid-template-columns:minmax(0,1.6fr)${lock.length ? ' minmax(0,1fr)' : ''};grid-template-rows:auto minmax(0,1fr);grid-column:1/-1` }, h('div', { style: 'grid-column:1/-1' }, tabs(Object.entries(GOODS).map(([k, n]) => [k, n, { heal: 'potion', attack: 'fireflask', aid: 'mightpill', field: 'bell' }[k]]), tab, (k) => { tab = k; redraw(); })),
      h('div', { class: 'list scroll' }, ids.map((id) => { const it = ITEMS[id], n = g.bag[id] || 0; return plate(it.name, () => { if (S.buyItem(g, id)) { se('coin'); store(); redraw(); } }, { icon: itemSlot(id), c: ITEM_TINT[id], sub: it.desc, k: id, right: h('span', { class: 'row', style: 'gap:18px' }, h('span', { class: 'sub', text: `所持 ${n}` }), coins(it.price)), off: g.gold < it.price ? 'ゴールドが不足しています。' : false }); }), !ids.length && h('p', { class: 'sub', style: 'padding:10px 14px', text: 'この分類の品は、まだ並んでいません。素材を納品すると、品揃えが増えます。' }), tab === 'attack' && ids.length > 0 && h('p', { class: 'sub', style: 'padding:10px 14px', text: 'ダメージは、使用者のレベルに応じて増えます。' })),
      lock.length > 0 && h('div', { class: 'box scroll' }, lockList(lock)))];
  }, { back: done, pic: 'potion' });
}
function buyGear(done) {
  let tab = 'weapon';
  sheet('装備の購入', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), all = S.shopGear(g).filter((k) => GEAR[k].slot === tab), mine = all.filter((k) => S.party(g).some((c) => canEquip(c.job, { base: k }))), ids = [...mine, ...all.filter((k) => !mine.includes(k))], lock = S.lockedGoods(g).filter((d) => d.slot === tab);
    const show = (id) => { const it = plainGear(id, 0), gd = GEAR[id], P = S.party(g).filter((c) => (gd.slot === 'weapon' ? JOBS[c.job].weapon === gd.kind : gd.kind === 'any' || JOBS[c.job].armor.includes(gd.kind))); paint(info, [gearCard(it), changeList(it, P)]); };
    if (ids[0]) show(ids[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs(Object.entries(SLOTS).map(([k, n]) => [k, n, PIC[k]]), tab, (k) => { tab = k; redraw(); })), h('div', { class: 'list scroll' }, ids.map((id, i) => [mine.length < ids.length && (i === 0 && mine.length ? sec('メンバーが装備できる品') : i === mine.length && sec(i ? 'そのほかの品' : 'メンバーが装備できない品')), plate(GEAR[id].name, () => { if (S.buyGear(g, id)) { se('coin'); store(); redraw(); toast(`${GEAR[id].name}を購入しました。メニューの「装備」で装備できます。`); } }, { icon: gearSlot(plainGear(id, 0)), kind: 'slim', k: id, onsee: () => show(id), right: h('span', { class: 'row', style: 'gap:16px' }, stars(plainGear(id, 0), true), coins(GEAR[id].price)), off: g.gold < GEAR[id].price ? 'ゴールドが不足しています。' : false })]), lockList(lock)), info);
  }, { back: done, pic: 'm_equip' });
}
/** 掘り出し物。日替わりの品と、購入後に性能が決まる未鑑定品 */
const PIC = { weapon: 'sword1', head: 'helm3', body: 'mail1', hand: 'gaunt1', foot: 'shoes1', acc: 'charm4' };
function stallSheet(done) {
  const show = (it, title) => { store(); se('coin'); se(lootSound(it), { delay: .25 }); notice(lootCard(it), { title, pic: 'm_chest', width: 560 }); };
  sheet('掘り出し物', (redraw) => {
    const g = app.g, list = stall(g, app.rng), info = h('div', { class: 'box scroll' }), dear = (p) => (g.gold < p ? 'ゴールドが不足しています。' : false);
    const see = (it) => paint(info, [gearCard(it), changeList(it, S.party(g).filter((c) => canEquip(c.job, it)))]);
    const about = (k) => paint(info, [h('div', { class: 'row', style: 'gap:14px;margin-bottom:8px' }, slot(PIC[k], { z: 3, cls: 'void unknown' }), h('div', { class: 'grow' }, h('div', { style: 'font-size: var(--t2);line-height:1.3', text: `未鑑定の${SLOTS[k]}` }), h('span', { class: 'sub', text: `ゴールド ${g.gold}G` }))), h('p', { text: '購入すると鑑定が行われ、品名と性能が決まります。' }), h('ul', { style: 'margin-top:8px' }, h('li', { text: 'レア度は「グッド」以上です。' }), h('li', { text: 'ユニーク効果が付く場合もあります。' }), h('li', { text: `性能と価格は、到達した階（地下${g.depth}階）に応じて変わります。` }))]);
    const take = async (it) => { const p = stallPrice(it); if (!(await ask(`${gearName(it)}を${p.toLocaleString('en-US')}Gで購入します。よろしいですか？`, '購入する', 'やめる', null))) return; const got = buyStall(g, it.uid); if (!got) return; redraw(); show(got, '装備を購入しました'); };
    const draw = (k) => { const it = buyMystery(g, k, app.rng); if (!it) return; redraw(); show(it, `未鑑定の${SLOTS[k]}を鑑定しました`); };
    if (list[0]) see(list[0]); else about('weapon');
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 470px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'list scroll', style: 'gap:8px' },
      sec('本日の品', '宿泊して日が替わると、入れ替わります'), list.map((it, i) => plate(h('span', { style: `color:${gearColor(it)}`, text: gearName(it) }), () => take(it), { icon: gearSlot(it), k: `s${it.uid}`, se: null, sub: gearRank(it), badge: it.effect && !g.arcana?.[it.effect.id] ? '未発見' : null, right: coins(stallPrice(it)), off: dear(stallPrice(it)), onsee: () => see(it) })), !list.length && h('p', { class: 'sub', style: 'padding:10px 14px', text: '本日の品は、すべて売り切れました。' }),
      sec('未鑑定の装備', '購入後に、性能が決まります'), h('div', { class: 'grid2' }, Object.entries(SLOTS).map(([k, n]) => { const p = mysteryPrice(g, k); return plate(`未鑑定の${n}`, () => draw(k), { icon: slot(PIC[k], { cls: 'void unknown' }), c: '#8a6ab0', k: `u${k}`, se: null, sub: coins(p), off: dear(p), onsee: () => about(k) }); }))), info);
  }, { back: done, pic: 'm_chest' });
}
/** 売却の一覧の並び順 */
const SELL = [['価値の低い順', (a, b) => a.rarity - b.rarity || sellPrice(a) - sellPrice(b)], ['売却額の高い順', (a, b) => sellPrice(b) - sellPrice(a)], ['新着順', (a, b) => b.uid - a.uid]];
function sellSheet(done) {
  let part = 'all', order = 0, shown = {}, box;
  sheet('装備の売却', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), here = g.gear.filter((x) => part === 'all' || GEAR[x.base].slot === part), list = [...here].sort(SELL[order][1]), show = (it) => paint(info, it ? [gearCard(it), h('p', { class: 'gold', style: 'margin-top:8px', text: `売却額 ${sellPrice(it)}G` }), it.lock && h('p', { class: 'hot', text: '保護中のため、売却できません。' })] : h('p', { class: 'sub', text: '売却できる装備を所持していません。' }));
    const bulk = async (r) => { const l = here.filter((x) => x.rarity <= r && !x.lock && !x.effect), sum = l.reduce((s, x) => s + sellPrice(x), 0); if (!l.length) return deny('対象の装備はありません。'); if (await ask(`${part === 'all' ? '' : `${SLOTS[part]}のうち、`}レア度「${RARITY[r].name}」以下で、ユニーク効果のない装備${l.length}点を、合計${sum.toLocaleString('en-US')}Gで売却します。よろしいですか？`, 'はい', 'いいえ', 'sell')) { S.sellAll(g, l); shown = {}; store(); redraw(); toast(`${sum.toLocaleString('en-US')}Gを受け取りました。`); } };
    const fresh = (fn) => () => { fn(); shown = {}; box.scrollTop = 0; redraw(); };
    const row = (it) => h('div', { class: 'row' }, h('div', { class: 'grow' }, plate([it.lock && icon('s_lock'), h('span', { style: `color:${gearColor(it)}`, text: gearName(it) })], async () => { if (it.rarity < 2) se('sell'); else if (!(await ask(`${gearName(it)}を${sellPrice(it)}Gで売却します。よろしいですか？`, 'はい', 'いいえ', 'sell'))) return; S.sellGear(g, it.uid); store(); redraw(); }, { icon: gearSlot(it), kind: 'slim', k: `g${it.uid}`, style: 'width:100%', onsee: () => show(it), sub: gearRank(it), right: coins(sellPrice(it)), off: it.lock ? '保護中のため、売却できません。' : false })), btn(it.lock ? '解除' : '保護', () => { it.lock = !it.lock; store(); redraw(); }, { class: 'tab', k: `l${it.uid}`, se: 'lock' }));
    show(list[0]); box = long(list, row, shown);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs([['all', 'すべて', 'm_equip'], ...Object.entries(SLOTS).map(([k, n]) => [k, n, PIC[k]])], part, (k) => fresh(() => { part = k; })())),
      h('div', { class: 'row', style: 'grid-column:1/-1;gap:8px' }, btn(['並び順', h('b', { text: SELL[order][0] })], fresh(() => { order = (order + 1) % SELL.length; }), { class: 'tab sort', k: 'order', se: 'tab' }), [0, 1, 2].map((r) => btn([`「${RARITY[r].name}」${r ? '以下' : ''}をまとめて売却`], () => bulk(r), { class: 'tab sort', k: `b${r}` })), h('span', { class: 'sub', style: 'margin-left:auto', text: part === 'all' ? `${g.gear.length}点` : `${here.length}点 / 合計 ${g.gear.length}点` })),
      box, info);
  }, { back: done, pic: 'm_sell' });
}
function deliverSheet(done) {
  const go = (redraw, ids) => { const g = app.g; let gold = 0, fresh = []; for (const id of ids) { const r = S.deliver(g, id); gold += r.gold; fresh.push(...r.fresh); } store(); redraw(); if (!gold) return; se('sell'); fresh = [...new Set(fresh)].filter((k) => S.unlocked(g, ITEMS[k] || GEAR[k])); if (fresh.length) se('unlock', { delay: .45 }); if (fresh.length) notice([h('p', { text: `代金として${gold}Gを受け取りました。次の品が、新たにショップへ並びます。` }), h('div', { class: 'stuff', style: 'margin-top:10px' }, fresh.map((k) => h('div', { class: 'gold' }, ITEMS[k] ? itemSlot(k) : gearSlot(plainGear(k, 0)), (ITEMS[k] || GEAR[k]).name)))], { title: '品揃えの追加', pic: 'm_shop' }); else toast(`代金として${gold}Gを受け取りました。`); };
  sheet('素材の納品', (redraw) => {
    const g = app.g, ids = Object.keys(MATERIALS).filter((k) => g.mats[k] > 0), keep = Object.keys(QUESTS).filter((k) => QUESTS[k].kind === 'mat' && g.quests[k]?.state === 'active').map((k) => MATERIALS[QUESTS[k].mat].name);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 520px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'list scroll' }, h('p', { class: 'sub', text: '納品すると代金を受け取り、累計に応じて品揃えが増えます。' }), keep.length ? h('p', { class: 'hot', text: `${keep.join('、')}は、受注中のクエストでも必要です。` }) : null, ids.map((id) => plate(MATERIALS[id].name, () => go(redraw, [id]), { icon: slot(id, { color: '#a08850', count: g.mats[id] }), c: '#8a6a44', kind: 'slim', k: id, right: coins(MATERIALS[id].price * g.mats[id]) })), ids.length > 1 && plate('すべて納品する', () => go(redraw, ids), { icon: 'm_deliver', c: '#4fa060', kind: 'slim', k: 'all', right: coins(ids.reduce((s, k) => s + MATERIALS[k].price * g.mats[k], 0)) }), !ids.length && h('p', { class: 'sub', style: 'padding:8px 12px', text: '納品できる素材を所持していません。' })), h('div', { class: 'box scroll' }, h('h2', { class: 'cap', text: '納品後に並ぶ品' }), h('ul', null, S.lockedGoods(g).map(lockRow))));
  }, { back: done, pic: 'm_deliver' });
}

/* ---- 酒場 ---- */
const prizes = (q) => h('div', { class: 'stuff', style: 'margin:8px 0' }, h('div', null, coins(q.gold, 'big')), Object.entries(q.items || {}).map(([k, n]) => h('div', null, itemSlot(k, { count: n }), ITEMS[k].name)), q.gear && h('div', null, slot('m_chest', { color: RARITY[q.gear].color }), `レア度「${RARITY[q.gear].name}」以上の装備`));
const reward = (q) => [`${q.gold}G`, ...Object.entries(q.items || {}).map(([k, n]) => `${ITEMS[k].name}×${n}`), ...(q.gear ? [`レア度「${RARITY[q.gear].name}」以上の装備`] : [])].join('、');
function questSheet(done) {
  const area = (id) => FLOORS[QUESTS[id].floor].area; let tab = ready() || Object.values(app.g.quests).some((q) => q.state === 'active') ? 'mine' : FLOORS[app.g.depth].area;
  sheet('クエスト掲示板', (redraw) => {
    const g = app.g, info = h('div', { class: 'box' }), st = (id) => { const q = g.quests[id]; return !q ? '未受注' : q.state === 'done' ? '達成済み' : S.questProgress(g, id) >= QUESTS[id].need ? '報告可' : `${S.questProgress(g, id)}/${QUESTS[id].need}${QUESTS[id].kind === 'map' ? '%' : ''}`; };
    const rank = (id) => ({ 報告可: 0, 未受注: 200, 達成済み: 300 }[st(id)] ?? 100) - QUESTS[id].floor; // 報告可、受注中、未受注、達成済みの順。深い階の依頼を先に並べる
    const show = (id) => { const q = QUESTS[id]; paint(info, [h('div', { class: 'row', style: 'gap:16px;margin-bottom:10px' }, questSlot(id), h('div', null, h('h2', { text: q.name }), h('p', { class: 'sub', text: `依頼主：${q.from}　地下${q.floor}階　${FLOORS[q.floor].title}` }))), h('p', { text: q.text }), h('p', { class: 'gold', style: 'margin-top:12px', text: '報酬' }), prizes(q), h('p', { class: 'sub', style: 'margin-top:8px', text: `状況：${st(id)}` }), g.quests[id]?.state === 'active' && bar(S.questProgress(g, id), q.need, 'exp')]); };
    const act = (id) => { const q = g.quests[id]; if (!q) { S.acceptQuest(g, id); se('accept'); toast(`「${QUESTS[id].name}」を受注しました。`); } else if (q.state === 'active') { const r = S.reportQuest(g, id, app.rng); if (!r) return deny('まだ条件を満たしていません。'); se('reward'); notice([h('p', { text: `報酬として、${reward(QUESTS[id])}を受け取りました。` }), r.gear && gearCard(r.gear)], { title: 'クエスト達成' }); } store(); redraw(); if (st(id) !== '達成済み' || tab !== 'mine') show(id); };
    const all = S.openQuests(g), groups = [['mine', `受注中 ${all.filter((k) => g.quests[k]?.state === 'active').length}件`], ...Object.keys(AREAS).filter((k) => all.some((id) => area(id) === +k)).map((k) => [+k, AREAS[k].name])], ids = all.filter((id) => (tab === 'mine' ? g.quests[id]?.state === 'active' : area(id) === tab)).sort((a, b) => rank(a) - rank(b));
    if (ids[0]) show(ids[0]); else info.append(h('p', { class: 'sub', text: '受注中のクエストはありません。エリアを選択すると、掲示されているクエストを確認できます。' }));
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 480px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs(groups, tab, (k) => { tab = k; redraw(); })), h('div', { class: 'list scroll', style: 'gap:5px' }, ids.map((id) => plate(QUESTS[id].name, () => act(id), { kind: 'slim', icon: questSlot(id), c: st(id) === '報告可' ? '#d8a03c' : g.quests[id] ? '#5a8a5c' : '#8a6a44', badge: st(id) === '報告可', sub: `地下${QUESTS[id].floor}階　依頼主：${QUESTS[id].from}`, k: id, onsee: () => show(id), right: h('span', { class: st(id) === '報告可' ? 'hot' : st(id) === '達成済み' ? 'good' : 'sub', text: st(id) }), off: g.quests[id]?.state === 'done' ? '達成済みのクエストです。' : false })), h('p', { class: 'sub', style: 'margin-top:6px', text: '選択すると受注し、達成後にもう一度選択すると報告します。' })), info);
  }, { back: done, pic: 'm_quest' });
}
