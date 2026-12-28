// 町と施設
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, enter, hover, scene, open, close, paint, tabs, toast, deny, notice, ask, fade, choose } from './ui.js';
import { se, orElse } from './sound.js';
import { volumeSheet } from './volume.js';
import { icon, slot, gearSlot, itemSlot, weaponIcon, ITEM_TINT } from './icons.js';
import { npcFace, charFace, questSlot } from './faces.js';
import { img, shade, drawChar, portrait, LOOKS } from './gfx.js';
import { FACILITIES, FLOORS, RARITY, JOBS, ITEMS, GEAR, MATERIALS, QUESTS, SLOTS } from './data.js';
import * as S from './state.js';
import { gearName, gearColor, gearPrice, rarityName, sellPrice, plainGear } from './items.js';
import { sheet, equipSheet, itemSheet, gearCard, statTable } from './panels.js';
import { skillSheet } from './tree.js';
import { swapped, toggleSwap } from './pad.js';

const NAMES = ['アオイ', 'レン', 'ナギ', 'ソラ', 'ミオ', 'カイ', 'ユズ', 'トウヤ', 'シオン', 'リク', 'ハル', 'イツキ', 'サクヤ', 'アキ', 'ルイ', 'コハク', 'ヒナタ', 'ツバサ', 'マコト', 'ユウキ', 'カエデ', 'スバル', 'ホタル', 'ミナト', 'チハヤ', 'アサヒ', 'シズク', 'ヒスイ', 'タマキ', 'ハヤテ', 'ミヤビ', 'イブキ', 'カナデ', 'ツムギ', 'ヨルカ', 'セツナ'];
const freeName = () => { const used = app.g.roster.map((c) => c.name); return app.rng.pick(NAMES.filter((n) => !used.includes(n))) || '冒険者'; };
const queue = (g, x, y, t) => S.party(app.g).forEach((c, i) => { const X = x + i * 19, Y = y + (i % 2) * 5; shade(g, X + 8, Y - 1, 7); drawChar(g, c, c.hp > 0 ? 'idle' : 'kneel', X, Y, (Math.floor(t / 280) + i) % 4 > 1); });

/* ---- 町 ---- */
/** sel は、最初に選択する施設の id */
export function town(sel = 'gate') {
  const g = app.g; store();
  app.draw = (x, t) => { x.drawImage(img.bg_town, 0, 0); queue(x, 128, 126, t); };
  const pin = h('div', { class: 'pin' }), hero = h('div', { class: 'win hero', style: 'left:510px;right:24px;top:20px;height:124px' });
  const show = (id, name, desc) => hero.replaceChildren(slot(`m_${id}`, { z: 3, color: THEME[id] }), h('div', { class: 'grow' }, h('div', { class: 'big', text: name }), h('p', { class: 'sub', style: 'color:var(--ink)', text: desc })), h('div', { class: 'gold', style: 'text-align:right;font-size:21px;line-height:1.5;white-space:nowrap' }, news(id).map((x) => h('div', { text: x }))));
  const all = FACILITIES, first = Math.max(0, all.findIndex((f) => f.id === sel)), about = (f) => f.desc || (g.depth > 1 ? `樹海の探索に出発します。地下${g.depth}階まで到達しています。` : '地下1階「翠の回廊」の探索に出発します。');
  let cur = all[first]; const state = () => `${hurt()}/${learnable() > 0}`, was = state();
  const see = (f) => { cur = f; pin.style.left = `${f.mark[0] * 4 - 16}px`; pin.style.top = `${f.mark[1] * 4 - 26}px`; show(f.id, f.name, about(f)); };
  const go = (i) => { if (all[i].id === 'gate') depart(); else { se('door'); fade(() => facility(all[i])); } };
  scene([
    h('div', { class: 'win hero', style: 'left:24px;width:462px;top:20px;height:124px' }, icon('m_title', 3), h('div', { class: 'grow' }, h('div', { class: 'big', text: '根方の町' }), h('div', { class: 'row', style: 'gap:18px;white-space:nowrap' }, h('span', { class: 'sub', text: `${g.day}日目` }), coins(g.gold))), menuBtn()), hero,
    all.map((f, i) => h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-hidden': 'true', style: `left:${f.mark[0] * 4 - 80}px;top:${f.mark[1] * 4}px;width:160px;height:190px`, onpointerenter: hover(() => { const b = box.querySelectorAll('button')[i]; if (b !== document.activeElement) { b.focus(); se('move'); } }), onclick: () => orElse('ok', () => go(i)) })),
    pin,
  ].flat().reduce((w, e) => { w.append(e); return w; }, h('div')), { back: menu, keys: menuKey, resume: () => { if (state() !== was) town(cur.id); } });
  const box = h('div', { class: 'win places', style: 'left:24px;right:24px;bottom:20px' }, all.map((f, i) => plate(f.short || f.name, () => go(i), { kind: 'tile', icon: `m_${f.id}`, c: THEME[f.id], badge: alertOf(f.id), k: f.id, onsee: () => see(f), first: i === first })));
  document.querySelector('#ui .layer > div').append(enter(box)); see(all[first]); box.querySelectorAll('button')[first].focus();
}
/* 施設ごとの基調色、現在の状況、注意を促す印 */
const THEME = { guild: '#4676bc', shop: '#c4503c', inn: '#5a5aa8', tavern: '#c08030', gate: '#4a9048' };
const ready = () => Object.keys(QUESTS).filter((k) => app.g.quests[k]?.state === 'active' && S.questProgress(app.g, k) >= QUESTS[k].need).length;
const hurt = () => roster().filter((c) => c.hp <= 0).length, owned = () => Object.values(app.g.mats).reduce((a, b) => a + b, 0), learnable = () => S.party(app.g).filter((c) => c.sp > 0).length;
function news(id) {
  const g = app.g, bill = S.innBill(g), active = Object.values(g.quests).filter((q) => q.state === 'active').length;
  return { guild: [`登録 ${roster().length}/${S.ROSTER_MAX}人`, `編成中 ${S.party(g).length}/${S.PARTY_MAX}人`], shop: [`納品できる素材 ${owned()}個`], inn: [`宿泊費 ${bill.total}G`, bill.down.length && `治療が必要 ${bill.down.length}人`], tavern: [`受注中 ${active}件`, ready() && `報告可 ${ready()}件`], gate: [`地下${g.depth}階`, `踏破率 ${S.mapRate(g, g.depth)}%`] }[id].filter(Boolean);
}
const alertOf = (id) => (id === 'guild' ? !S.party(app.g).length : id === 'inn' ? hurt() || null : id === 'tavern' ? ready() || null : null);
/** 町と施設の共通メニュー。＋ボタン、画面上の「メニュー」、町では X と Esc でも開く */
function menu() {
  const l = ordered(), n = learnable(), go = (fn) => need(() => { close(); fn(l); });
  se('open'); open(h('div', { class: 'win', style: 'left:370px;width:540px;top:86px;gap:10px' }, h('h2', { class: 'cap' }, icon('m_bag'), 'メニュー'), h('p', { class: 'sub', text: '進行状況は、行動のたびに自動で保存されます。' }), enter(h('div', { class: 'list', style: 'gap:8px' }, plate('アイテム', () => { close(); itemSheet(); }, { icon: 'm_bag', c: '#d0963c' }), plate('装備', go(equipSheet), { icon: 'm_equip', c: '#5f9a4c' }), plate('スキル', go(skillSheet), { icon: 'm_skill', c: '#4c78d0', sub: n ? h('span', { class: 'gold', text: `SPの残るメンバーが${n}人います。` }) : null, badge: n || null }), plate('音量の設定', volumeSheet, { icon: 'm_sound', c: '#c08030' }), plate('操作説明', help, { icon: 'm_help', c: '#6c7cb0' }), plate('タイトル画面へ戻る', () => { store(); fade(() => app.go.title()); }, { icon: 'm_title', c: '#4fa060' })))), { back: () => close(), keys: (e) => { if (e.code !== 'PadX') return false; close(); se('back'); return true; } });
}
const menuKey = (e) => { if (e.code !== 'PadX') return false; menu(); return true; };
/** マウス用のボタン。キーボードとコントローラーでは、専用のキーで開く */
const menuBtn = () => btn([icon('m_bag', 1), 'メニュー', learnable() > 0 && h('span', { class: 'gold', text: '!' })], menu, { class: 'tab', skip: true, se: null, style: 'flex:none;margin-left:auto;padding:5px 12px;gap:6px;font-size:21px' });
export function help() {
  const keys = (s) => h('td', { style: 'text-align:left' }, s.split(' ').map((k) => [h('span', { class: 'key', text: k }), ' '])), K = (t, kb, pad) => h('tr', null, h('td', { text: t }), keys(kb), keys(pad));
  const state = () => `AとBの入れ替え：${swapped() ? 'あり' : 'なし'}`, swap = btn(state(), () => { toggleSwap(); swap.textContent = state(); }, { class: 'tab', se: 'tab' });
  notice([h('table', null, h('tr', { class: 'sub' }, ['操作', 'キーボード', 'コントローラー'].map((t) => h('td', { text: t, style: 'text-align:left' }))),
    K('選択、探索中の移動と方向転換', '↑ ↓ ← → WASD', '十字ボタン Lスティック'), K('決定、正面を調べる', 'Enter Z Space', 'A'), K('取消', 'Esc X', 'B'), K('町と探索中のメニュー', 'Esc X', 'X ＋'), K('探索中の地図', 'M', 'Y －'), K('探索中の左右への平行移動', 'Q E', 'L R'), K('仲間と分類の切り替え', 'Q E', 'L R'), K('戦闘で前回と同じ行動、技の実演', 'R', 'Y'), K('説明欄のスクロール', 'ホイール', 'Rスティック')),
  h('p', { class: 'sub', style: 'margin:6px 0', text: 'すべての操作は、マウスでも行えます。コントローラーのAとBの働きが逆の場合は、次の設定を切り替えてください。' }), swap], { title: '操作説明', width: 960, pic: 'm_help' });
}
async function depart() {
  const g = app.g, P = S.party(g);
  if (!P.length) return deny('ギルドでメンバーを編成してください。');
  if (P.every((c) => c.hp <= 0)) return deny('宿屋に宿泊して、治療を受けてください。');
  if (P.length < S.PARTY_MAX && !(await ask(`メンバーは${P.length}人です。このまま出発しますか？`, '出発する', '町に残る', null))) return;
  if (P.some((c) => c.hp <= 0) && !(await ask('戦闘不能の仲間がいます。このまま出発しますか？', '出発する', '町に残る', null))) return;
  const go = (n) => { se('depart'); S.startRun(g, n); fade(() => app.go.explore(true)); };
  if (g.depth < 2) return go(1);
  se('open'); const lv = Math.round(P.reduce((s, c) => s + c.lv, 0) / P.length), n = await choose(`どの階から探索しますか？　メンバーの平均はLv${lv}です。`, [...Array.from({ length: g.depth }, (_, i) => g.depth - i).map((k) => [FLOORS[k].name, k, { icon: 'm_stairs', c: FLOOR_TINT[k], se: null, sub: `推奨レベル ${FLOORS[k].advice}`, right: h('span', { class: 'sub', text: `踏破率 ${S.mapRate(g, k)}%` }) }]), ['町に残る', null, { icon: 'm_prev', c: '#6c84a8', se: 'back' }]]);
  if (n) go(n);
}
/** 階ごとの基調色 */
const FLOOR_TINT = { 1: '#4a9048', 2: '#3a8aa0', 3: '#b8602c', 4: '#4a5ab0', 5: '#c8a040' };

/* ---- 施設 ---- */
function facility(f) {
  const g = app.g, bg = img[`bg_${f.id}`]; store();
  app.draw = (x, t) => { x.drawImage(bg, 0, 0); x.save(); x.beginPath(); x.rect(0, 0, 320, 112); x.clip(); x.drawImage(img.npcs, f.npc * 16, 0, 16, 24, f.stand, 98 - (Math.floor(t / 420) % 3 === 2 ? 1 : 0), 16, 24); x.restore(); queue(x, 128, 134, t); };
  const say = h('p', { text: f.hello, style: 'font-size:25px' }), cmds = h('div', { class: 'list', style: 'gap:5px' }), money = h('span');
  const leave = () => { se('door'); fade(() => town(f.id)); };
  const redraw = () => { money.replaceChildren(coins(g.gold)); paint(cmds, [...MENU[f.id](redraw, (t) => { say.textContent = t; }), plate('町へ戻る', leave, { k: 'leave', icon: 'm_leave', c: '#6c84a8' })]); store(); };
  scene(h('div', null, h('div', { class: 'win hero', style: 'left:24px;top:20px;padding:10px 26px 10px 16px' }, slot(`m_${f.id}`, { z: 3, color: THEME[f.id] }), h('div', null, h('div', { class: 'big', text: f.name }), money), menuBtn()), h('div', { class: 'win', style: 'left:836px;right:24px;top:20px;padding:12px 16px' }, cmds), h('div', { class: 'win hero', style: 'left:24px;right:24px;bottom:20px;height:116px' }, slot(npcFace(f.npc), { color: THEME[f.id] }), h('div', { class: 'grow' }, h('p', { class: 'gold', text: { guild: 'ギルドマスター', shop: '店主', inn: '女将', tavern: '酒場の主人' }[f.id] }), say))), { back: leave, keys: menuKey, resume: redraw });
  redraw(); enter(cmds);
}
const roster = () => app.g.roster;
const need = (fn) => () => (roster().length ? fn() : deny('先に冒険者を登録してください。'));
const ordered = () => [...S.party(app.g), ...roster().filter((c) => !app.g.party.includes(c.id))];
const MENU = {
  guild: (redraw) => [
    plate('メンバーの編成', need(() => formation(redraw)), { k: 'form', icon: 'm_form', c: '#c4503c', sub: 'メンバーと並び順を決めます。' }), plate('冒険者の登録', () => register(redraw), { k: 'reg', icon: 'm_reg', c: '#d0963c', sub: `仲間を登録します（${roster().length}/${S.ROSTER_MAX}人）。`, off: roster().length >= S.ROSTER_MAX ? `登録は${S.ROSTER_MAX}人までです。` : false })],
  shop: (redraw) => [plate('アイテムを購入する', () => buyItems(redraw), { k: 'item', icon: 'potion', c: '#c4503c', sub: '回復薬などを取り扱っています。' }), plate('装備を購入する', () => buyGear(redraw), { k: 'gear', icon: 'm_equip', c: '#5f9a4c', sub: '武器、防具、装飾品です。' }), plate('装備を売却する', () => sellSheet(redraw), { k: 'sell', icon: 'm_sell', c: '#d0963c', sub: `所持数 ${app.g.gear.length}/${S.STASH_MAX}点` }), plate('素材を納品する', () => deliverSheet(redraw), { k: 'mat', icon: 'm_deliver', c: '#8a6a44', sub: '品揃えが増えます。', right: `${owned()}個` })],
  inn: (redraw, say) => {
    const g = app.g, { base, cure, total, down } = S.innBill(g), stay = async () => {
      const b = S.innBill(g), left = b.down.length - b.able.length; if (g.gold < b.base) { se('no'); say('申し訳ございません。お代が足りないようです。'); return; }
      if (left && !(await ask(`所持金が不足しているため、${b.down.length}人のうち${b.able.length}人だけを治療します。料金は${b.pay}Gです。宿泊しますか？`, '宿泊する', 'やめる', null))) return;
      S.stayInn(g); se('rest'); fade(() => { redraw(); say(left ? `おはようございます。${left}人の方は、まだ治療が必要なご様子です。` : b.able.length ? 'おはようございます。お怪我をされた方も、すっかりお元気になられましたよ。' : 'おはようございます。皆さま、すっかり回復されましたね。'); });
    };
    return [plate('宿泊する', stay, { k: 'stay', icon: 'm_stay', c: '#5a5ab8', sub: down.length ? '全員が回復し、負傷者を治療します。' : '全員のHPとTPが回復します。', right: coins(total), off: roster().length ? false : '先に冒険者を登録してください。' }),
      down.length > 0 && h('div', { class: 'box', style: 'font-size:21px' }, h('div', { class: 'row sp' }, '宿泊費', coins(base)), h('div', { class: 'row sp' }, `治療費（${down.length}人）`, coins(cure)), h('p', { class: 'sub', style: 'margin-top:4px', text: down.map((c) => c.name).join('、') }))].filter(Boolean);
  },
  tavern: (redraw) => [plate('依頼を確認する', () => questSheet(redraw), { k: 'quest', icon: 'm_quest', c: '#c08030', sub: ready() ? h('span', { class: 'gold', text: `報告できる依頼が${ready()}件あります。` }) : '受注と報告を行います。', badge: ready() || null })],
};

/* ---- ギルド ---- */
function formation(done) {
  let held = null;
  sheet('メンバーの編成', (redraw) => {
    const g = app.g, P = S.party(g), rest = roster().filter((c) => !g.party.includes(c.id)), info = h('div', { class: 'box' }), show = (c) => paint(info, c ? [h('h2', { text: c.name }), h('p', { class: 'sub', text: `${JOBS[c.job].name}　Lv${c.lv}` }), statTable(c)] : h('p', { class: 'sub', text: '空きの枠です。' }));
    const swap = (a, b) => { // a, b は {slot} または {id}
      const p = g.party, i = a.slot ?? p.indexOf(a.id), j = b.slot ?? p.indexOf(b.id);
      if (i >= 0 && j >= 0) { [p[i], p[j]] = [p[j], p[i]]; g.party = p.filter(Boolean); } else { const s = i >= 0 ? i : j, id = i >= 0 ? b.id : a.id; if (s >= 0 && id) p[Math.min(s, p.length)] = id; }
      store();
    };
    const pick = (me) => { if (!held) { held = me; } else { const same = held.slot === me.slot && held.id === me.id; if (!same) { swap(held, me); se('swap'); } held = null; } redraw(); };
    const cell = (c, me, k) => plate(c ? c.name : '（空き）', () => pick(me), { icon: c ? slot(charFace(c, 3)) : slot('m_form', { cls: 'void' }), c: held ? '#c8862c' : '#4c78c0', burst: false, sub: c ? `${JOBS[c.job].name} Lv${c.lv}` : '', right: c ? icon(weaponIcon(c)) : undefined, k, pressed: !!held && held.slot === me.slot && held.id === me.id, onsee: () => show(c) });
    show(P[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:1fr 1fr 430px;grid-column:1/-1' }, h('div', { class: 'list' }, [0, 1, 2, 3].map((i) => [i % 2 === 0 && h('p', { class: 'sub', text: i ? '後列（受ける物理の損害と、与える物理の損害が低下）' : '前列（敵に狙われやすい）' }), cell(P[i], { slot: i }, `p${i}`)])),
      h('div', { class: 'list scroll' }, h('p', { class: 'sub', text: `待機中（登録 ${roster().length}/${S.ROSTER_MAX}）` }), rest.map((c) => cell(c, { id: c.id }, `r${c.id}`)), !rest.length && h('p', { class: 'sub', text: 'いません。' })),
      h('div', { class: 'list' }, h('p', { class: 'sub', text: held ? '入れ替える相手を選択してください。' : '1人目を選択し、続けて入れ替え先を選択します。' }), info, held && (held.id || P[held.slot]) ? [held.slot !== undefined && plate('メンバーから外す', () => { g.party.splice(held.slot, 1); held = null; store(); redraw(); }, { icon: 'm_leave', c: '#6c84a8', kind: 'slim', k: 'out', se: 'part' }), plate('登録を抹消する', async () => { const c = held.id ? roster().find((x) => x.id === held.id) : P[held.slot]; if (await ask(`${c.name}の登録を抹消します。元に戻すことはできません。よろしいですか？`, 'はい', 'いいえ', 'part')) { S.removeChar(g, c.id); held = null; store(); redraw(); } }, { icon: 'm_close', c: '#a04c4c', kind: 'slim', k: 'del' })] : null));
  }, { back: done, pic: 'm_form' });
}
function register(done) {
  let job = 'swordsman', look = 0, name = freeName();
  const s = sheet('冒険者の登録', (redraw) => {
    const field = h('input', { type: 'text', id: 'name', maxlength: 8, value: name, 'aria-label': '名前', autocomplete: 'off', data: { k: 'name' }, oninput: (e) => { name = e.target.value; } });
    return h('div', { style: 'grid-column:1/-1;display:flex;flex-direction:column;gap:14px' }, h('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:12px' }, Object.entries(JOBS).map(([k, j]) => btn([portrait({ job: k, look: k === job ? look : 0, equip: {} }, 'idle', 5), h('span', { class: 'row', style: 'font-size:28px;gap:8px' }, icon(`${j.weapon}1`), j.name), h('span', { class: 'sub', text: j.desc })], () => { job = k; look = 0; redraw(); }, { class: 'card', k, pressed: k === job, style: 'justify-content:flex-start' }))),
      h('div', { class: 'row' }, h('span', { text: '外見' }), LOOKS[job].map((_, i) => btn(portrait({ job, look: i, equip: {} }, 'idle', 3), () => { look = i; redraw(); }, { class: 'card', k: `l${i}`, pressed: i === look, aria: `外見${i + 1}` })), h('span', { text: '名前', style: 'margin-left:24px' }), field, btn('別の名前', () => { name = freeName(); redraw(); }, { class: 'tab', k: 'rand', se: 'tab' })),
      h('div', { class: 'row', style: 'margin-top:auto' }, plate('この内容で登録する', () => { const n = name.trim(); if (!n) return deny('名前を入力してください。'); const c = S.addChar(app.g, n, job, look); if (!c) return deny('これ以上は登録できません。'); store(); s.end(); se('join'); toast(`${c.name}を登録しました。${app.g.party.includes(c.id) ? 'メンバーに加わりました。' : '待機中です。'}`); }, { k: 'ok', icon: 'm_ok', c: '#4fa060', style: 'width:360px' })));
  }, { back: done, pic: 'm_reg' });
}

/* ---- ショップ ---- */
const needs = (d) => h('div', { class: 'need' }, Object.entries(d.unlock).map(([m, n]) => { const v = Math.min(n, app.g.given[m] || 0); return h('span', { class: v >= n ? 'good' : '' }, icon(m, 1), `${MATERIALS[m].name} ${v}/${n}`); }));
const lockRow = (d) => h('li', { class: 'lock' }, slot(d.id, { cls: 'plain' }), h('div', { class: 'grow' }, h('div', { style: 'color:var(--sub)', text: d.name }), needs(d)));
const lockHead = () => h('li', { class: 'row', style: 'gap:8px;color:#fff3cf' }, icon('m_deliver', 1), '納品後に並ぶ品');
/** 納品後に並ぶ品の一覧。未発見の素材を必要とする品は、件数だけを表示する */
function lockList(lock) {
  if (!lock.length) return null; const seen = lock.filter((d) => S.hinted(app.g, d)), rest = lock.length - seen.length;
  return h('ul', { style: 'margin-top:10px' }, lockHead(), seen.map(lockRow), rest > 0 && h('li', { class: 'lock sub', text: `${seen.length ? 'このほかに、' : ''}未発見の素材を必要とする品が${rest}点あります。` }));
}
function buyItems(done) {
  sheet('アイテムの購入', (redraw) => { const g = app.g, lock = S.lockedGoods(g).filter((d) => ITEMS[d.id]); return h('div', { class: 'list scroll', style: 'grid-column:1/-1' }, S.shopItems(g).map((id) => { const it = ITEMS[id]; return plate(it.name, () => { if (S.buyItem(g, id)) { se('coin'); store(); redraw(); } }, { icon: itemSlot(id), c: ITEM_TINT[id], sub: it.desc, k: id, right: h('span', { class: 'row', style: 'gap:24px' }, h('span', { class: 'sub', text: `所持 ${g.bag[id] || 0}` }), coins(it.price, 'big')), off: g.gold < it.price ? '所持金が不足しています。' : (g.bag[id] || 0) >= 20 ? 'これ以上は所持できません。' : false }); }), lockList(lock)); }, { back: done, pic: 'potion' });
}
function buyGear(done) {
  let tab = 'weapon';
  sheet('装備の購入', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), ids = S.shopGear(g).filter((k) => GEAR[k].slot === tab), lock = S.lockedGoods(g).filter((d) => d.slot === tab);
    const show = (id) => { const it = plainGear(id, 0), gd = GEAR[id], P = S.party(g).filter((c) => (gd.slot === 'weapon' ? JOBS[c.job].weapon === gd.kind : gd.kind === 'any' || JOBS[c.job].armor.includes(gd.kind))); paint(info, [gearCard(it), P.map((c) => h('div', { class: 'box', style: 'margin-top:8px' }, h('p', { text: c.name }), gearCard(it, c).pop() || h('p', { class: 'sub', text: '変化はありません。' }))), !P.length && h('p', { class: 'sub', text: '装備できるメンバーがいません。' })]); };
    if (ids[0]) show(ids[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs(Object.entries(SLOTS).map(([k, n]) => [k, n, { weapon: 'sword1', head: 'helm3', body: 'mail1', acc: 'charm3' }[k]]), tab, (k) => { tab = k; redraw(); })), h('div', { class: 'list scroll' }, ids.map((id) => plate(GEAR[id].name, () => { if (S.buyGear(g, id)) { se('coin'); store(); redraw(); toast(`${GEAR[id].name}を購入しました。メニューの「装備」で装備できます。`); } }, { icon: gearSlot(plainGear(id, 0)), kind: 'slim', k: id, onsee: () => show(id), right: coins(GEAR[id].price), off: g.gold < GEAR[id].price ? '所持金が不足しています。' : g.gear.length >= S.STASH_MAX ? '装備の所持数が上限に達しています。' : false })), lockList(lock)), info);
  }, { back: done, pic: 'm_equip' });
}
function sellSheet(done) {
  sheet('装備の売却', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), list = [...g.gear].sort((a, b) => a.rarity - b.rarity || gearPrice(a) - gearPrice(b)), show = (it) => paint(info, it ? [gearCard(it), h('p', { class: 'gold', style: 'margin-top:8px', text: `売却額 ${sellPrice(it)}G` }), it.lock && h('p', { class: 'hot', text: '保護中のため、売却できません。' })] : h('p', { class: 'sub', text: '売却できる装備を所持していません。' }));
    const bulk = async (r, name) => { const l = g.gear.filter((x) => x.rarity <= r && !x.lock && !x.unique), sum = l.reduce((s, x) => s + sellPrice(x), 0); if (!l.length) return deny('対象の装備はありません。'); if (await ask(`等級「${name}」以下の装備${l.length}点を、合計${sum}Gで売却します。よろしいですか？`, 'はい', 'いいえ', 'sell')) { l.forEach((x) => S.sellGear(g, x.uid)); store(); redraw(); toast(`${sum}Gを受け取りました。`); } };
    show(list[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'row', style: 'grid-column:1/-1' }, btn('「並」をまとめて売却', () => bulk(0, '並'), { class: 'tab', k: 'b0' }), btn('「良」以下をまとめて売却', () => bulk(1, '良'), { class: 'tab', k: 'b1' }), h('span', { class: 'sub', text: `所持 ${g.gear.length}/${S.STASH_MAX}` })),
      h('div', { class: 'list scroll' }, list.map((it) => h('div', { class: 'row' }, h('div', { class: 'grow' }, plate([it.lock && icon('s_lock'), h('span', { style: `color:${gearColor(it)}`, text: gearName(it) })], async () => { if (it.rarity < 2) se('sell'); else if (!(await ask(`${gearName(it)}を${sellPrice(it)}Gで売却します。よろしいですか？`, 'はい', 'いいえ', 'sell'))) return; S.sellGear(g, it.uid); store(); redraw(); }, { icon: gearSlot(it), kind: 'slim', k: `g${it.uid}`, style: 'width:100%', onsee: () => show(it), sub: rarityName(it), right: coins(sellPrice(it)), off: it.lock ? '保護中のため、売却できません。' : false })), btn(it.lock ? '解除' : '保護', () => { it.lock = !it.lock; store(); redraw(); }, { class: 'tab', k: `l${it.uid}`, se: 'lock' })))), info);
  }, { back: done, pic: 'm_sell' });
}
function deliverSheet(done) {
  const go = (redraw, ids) => { const g = app.g; let gold = 0, fresh = []; for (const id of ids) { const r = S.deliver(g, id); gold += r.gold; fresh.push(...r.fresh); } store(); redraw(); if (!gold) return; se('sell'); fresh = [...new Set(fresh)].filter((k) => S.unlocked(g, ITEMS[k] || GEAR[k])); if (fresh.length) se('unlock', { delay: .45 }); if (fresh.length) notice([h('p', { text: `代金として${gold}Gを受け取りました。次の品が、新たにショップへ並びます。` }), h('div', { class: 'stuff', style: 'margin-top:10px' }, fresh.map((k) => h('div', { class: 'gold' }, ITEMS[k] ? itemSlot(k) : gearSlot(plainGear(k, 0)), (ITEMS[k] || GEAR[k]).name)))], { title: '品揃えの追加', pic: 'm_shop' }); else toast(`代金として${gold}Gを受け取りました。`); };
  sheet('素材の納品', (redraw) => {
    const g = app.g, ids = Object.keys(MATERIALS).filter((k) => g.mats[k] > 0), keep = Object.keys(QUESTS).filter((k) => QUESTS[k].kind === 'mat' && g.quests[k]?.state === 'active').map((k) => MATERIALS[QUESTS[k].mat].name);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 520px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'list scroll' }, h('p', { class: 'sub', text: '納品すると代金を受け取り、累計に応じて品揃えが増えます。' }), keep.length ? h('p', { class: 'hot', text: `${keep.join('、')}は、受注中の依頼でも必要です。` }) : null, ids.map((id) => plate(MATERIALS[id].name, () => go(redraw, [id]), { icon: slot(id, { color: '#a08850', count: g.mats[id] }), c: '#8a6a44', kind: 'slim', k: id, right: coins(MATERIALS[id].price * g.mats[id]) })), ids.length > 1 && plate('すべて納品する', () => go(redraw, ids), { icon: 'm_deliver', c: '#4fa060', kind: 'slim', k: 'all', right: coins(ids.reduce((s, k) => s + MATERIALS[k].price * g.mats[k], 0)) }), !ids.length && h('p', { class: 'sub', style: 'padding:8px 12px', text: '納品できる素材を所持していません。' })), h('div', { class: 'box scroll' }, h('h2', { class: 'cap', text: '納品後に並ぶ品' }), h('ul', null, S.lockedGoods(g).map(lockRow))));
  }, { back: done, pic: 'm_deliver' });
}

/* ---- 酒場 ---- */
const prizes = (q) => h('div', { class: 'stuff', style: 'margin:8px 0' }, h('div', null, coins(q.gold, 'big')), Object.entries(q.items || {}).map(([k, n]) => h('div', null, itemSlot(k, { count: n }), ITEMS[k].name)), q.gear && h('div', null, slot('m_chest', { color: RARITY[q.gear].color }), `等級「${RARITY[q.gear].name}」以上の装備`));
const reward = (q) => [`${q.gold}G`, ...Object.entries(q.items || {}).map(([k, n]) => `${ITEMS[k].name}×${n}`), ...(q.gear ? [`等級「${['並', '良', '優', '稀', '極'][q.gear]}」以上の装備`] : [])].join('、');
function questSheet(done) {
  sheet('依頼の掲示板', (redraw) => {
    const g = app.g, info = h('div', { class: 'box' }), st = (id) => { const q = g.quests[id]; return !q ? '未受注' : q.state === 'done' ? '達成済み' : S.questProgress(g, id) >= QUESTS[id].need ? '報告可' : `${S.questProgress(g, id)}/${QUESTS[id].need}${QUESTS[id].kind === 'map' ? '%' : ''}`; };
    const rank = (id) => { const q = g.quests[id]; return q?.state === 'done' ? 100 : (q ? 0 : 50) - (QUESTS[id].floor || 1); }; // 受注中、未受注、達成済みの順。深い階の依頼を先に並べる
    const show = (id) => { const q = QUESTS[id]; paint(info, [h('div', { class: 'row', style: 'gap:16px;margin-bottom:10px' }, questSlot(id), h('div', null, h('h2', { text: q.name }), h('p', { class: 'sub', text: `依頼主：${q.from}` }))), h('p', { text: q.text }), h('p', { class: 'gold', style: 'margin-top:12px', text: '報酬' }), prizes(q), h('p', { class: 'sub', style: 'margin-top:8px', text: `状況：${st(id)}` }), g.quests[id]?.state === 'active' && bar(S.questProgress(g, id), q.need, 'exp')]); };
    const act = (id) => { const q = g.quests[id]; if (!q) { S.acceptQuest(g, id); se('accept'); toast(`「${QUESTS[id].name}」を受注しました。`); } else if (q.state === 'active') { const r = S.reportQuest(g, id, app.rng); if (!r) return deny('まだ条件を満たしていません。'); se('reward'); notice([h('p', { text: `報酬として、${reward(QUESTS[id])}を受け取りました。` }), r.gear && gearCard(r.gear)], { title: '依頼の達成' }); } store(); redraw(); show(id); };
    const ids = S.openQuests(g).sort((a, b) => rank(a) - rank(b)); show(ids[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 480px;grid-column:1/-1' }, h('div', { class: 'list scroll', style: 'gap:5px' }, ids.map((id) => plate(QUESTS[id].name, () => act(id), { kind: 'slim', icon: questSlot(id), c: st(id) === '報告可' ? '#d8a03c' : g.quests[id] ? '#5a8a5c' : '#8a6a44', badge: st(id) === '報告可', sub: `依頼主：${QUESTS[id].from}`, k: id, onsee: () => show(id), right: h('span', { class: st(id) === '報告可' ? 'hot' : st(id) === '達成済み' ? 'good' : 'sub', text: st(id) }), off: g.quests[id]?.state === 'done' ? '達成済みの依頼です。' : false })), h('p', { class: 'sub', style: 'margin-top:6px', text: '選択すると受注し、達成後にもう一度選択すると報告します。' })), info);
  }, { back: done, pic: 'm_quest' });
}
