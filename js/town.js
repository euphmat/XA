// 町と施設
import { app, store } from './app.js';
import { h, btn, hover, scene, open, close, paint, tabs, toast, notice, ask, fade } from './ui.js';
import { img, shade, drawChar, portrait, LOOKS } from './gfx.js';
import { FACILITIES, JOBS, ITEMS, GEAR, MATERIALS, QUESTS, SLOTS } from './data.js';
import * as S from './state.js';
import { gearName, gearColor, gearPrice, rarityName, sellPrice, plainGear } from './items.js';
import { sheet, equipSheet, skillSheet, itemSheet, gearCard, statTable } from './panels.js';
import { swapped, toggleSwap } from './pad.js';

const NAMES = ['アオイ', 'レン', 'ナギ', 'ソラ', 'ミオ', 'カイ', 'ユズ', 'トウヤ', 'シオン', 'リク', 'ハル', 'イツキ', 'サクヤ', 'アキ', 'ルイ', 'コハク'];
const freeName = () => { const used = app.g.roster.map((c) => c.name); return app.rng.pick(NAMES.filter((n) => !used.includes(n))) || '開拓者'; };
const queue = (g, x, y, t) => S.party(app.g).forEach((c, i) => { const X = x + i * 19, Y = y + (i % 2) * 5; shade(g, X + 8, Y - 1, 7); drawChar(g, c, c.hp > 0 ? 'idle' : 'kneel', X, Y, (Math.floor(t / 280) + i) % 4 > 1); });

/* ---- 町 ---- */
export function town(sel = 0) {
  const g = app.g; store();
  app.draw = (x, t) => { x.drawImage(img.bg_town, 0, 0); queue(x, 128, 140, t); };
  const pin = h('div', { class: 'pin' }), desc = h('span', { class: 'sub', style: 'margin-left:20px;color:var(--ink)' });
  const all = [...FACILITIES, { id: 'gate', name: '樹海へ', mark: [160, 80], desc: g.run ? '' : '地下1階「翠の回廊」の探索に出発します。' }];
  const see = (f) => { pin.style.left = `${f.mark[0] * 4 - 16}px`; pin.style.top = `${f.mark[1] * 4 - 26}px`; desc.textContent = f.desc; };
  const go = (i) => (all[i].id === 'gate' ? depart() : fade(() => facility(all[i], i)));
  scene([
    h('div', { class: 'win', style: 'left:20px;top:16px;padding:8px 20px' }, h('div', { class: 'row' }, h('span', { text: '根方の町' }), h('span', { class: 'sub', text: `${g.day}日目` }), h('span', { class: 'gold', text: `${g.gold}G` }), desc)),
    all.map((f, i) => h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-hidden': 'true', style: `left:${f.mark[0] * 4 - 80}px;top:${f.mark[1] * 4}px;width:160px;height:190px`, onpointerenter: hover(() => box.querySelectorAll('button')[i].focus()), onclick: () => go(i) })),
    pin,
  ].flat().reduce((w, e) => { w.append(e); return w; }, h('div')), { back: menu, keys: (e) => { if (e.code !== 'PadX') return false; menu(); return true; } });
  const box = h('div', { class: 'win places', style: 'left:20px;right:20px;bottom:14px' }, all.map((f, i) => btn(f.name, () => go(i), { k: f.id, onsee: () => see(f), first: i === sel })), btn('記録・設定', menu, { k: 'menu', onsee: () => { desc.textContent = '進行状況の確認や、題名画面への移動を行います。'; } }));
  document.querySelector('#ui .layer > div').append(box); see(all[sel]); box.querySelectorAll('button')[sel].focus();
}
function menu() {
  open(h('div', { class: 'win', style: 'left:400px;width:480px;top:220px;gap:4px' }, h('h2', { text: '記録・設定' }), h('p', { class: 'sub', text: '進行状況は、行動のたびに自動で保存されます。' }), btn('道具と所持品', () => { close(); itemSheet(); }), btn('操作説明', help), btn('題名画面へ戻る', () => { store(); fade(() => app.go.title()); }), btn('閉じる', () => close())), { back: () => close(), keys: (e) => { if (e.code !== 'PadX') return false; close(); return true; } });
}
export function help() {
  const keys = (s) => h('td', { style: 'text-align:left' }, s.split(' ').map((k) => [h('span', { class: 'key', text: k }), ' '])), K = (t, kb, pad) => h('tr', null, h('td', { text: t }), keys(kb), keys(pad));
  const state = () => `AとBの入れ替え：${swapped() ? 'あり' : 'なし'}`, swap = btn(state(), () => { toggleSwap(); swap.textContent = state(); }, { class: 'tab' });
  notice([h('table', null, h('tr', { class: 'sub' }, ['操作', 'キーボード', 'コントローラー'].map((t) => h('td', { text: t, style: 'text-align:left' }))),
    K('選択、探索中の移動と方向転換', '↑ ↓ ← → WASD', '十字ボタン Lスティック'), K('決定、正面を調べる', 'Enter Z Space', 'A'), K('取消', 'Esc X', 'B'), K('町と探索中のメニュー', 'Esc X', 'X ＋'), K('探索中の地図', 'M', 'Y －'), K('探索中の左右への平行移動', 'Q E', 'L R'), K('仲間と分類の切り替え', 'Q E', 'L R'), K('戦闘で前回と同じ行動', 'R', 'Y'), K('戦闘の速度の切り替え', 'F', 'X'), K('説明欄のスクロール', 'ホイール', 'Rスティック')),
  h('p', { class: 'sub', style: 'margin:6px 0', text: 'すべての操作は、マウスでも行えます。コントローラーのAとBの働きが逆の場合は、次の設定を切り替えてください。' }), swap], { title: '操作説明', width: 960 });
}
async function depart() {
  const g = app.g, P = S.party(g);
  if (!P.length) return toast('組合で隊を編成してください。');
  if (P.every((c) => c.hp <= 0)) return toast('施療院で治療を受けてください。');
  if (P.length < S.PARTY_MAX && !(await ask(`隊は${P.length}人です。このまま出発しますか？`, '出発する', '町に残る'))) return;
  if (P.some((c) => c.hp <= 0) && !(await ask('戦闘不能の仲間がいます。このまま出発しますか？', '出発する', '町に残る'))) return;
  S.startRun(g); fade(() => app.go.explore(true));
}

/* ---- 施設 ---- */
function facility(f, index) {
  const g = app.g, bg = img[`bg_${f.id}`]; store();
  app.draw = (x, t) => { x.drawImage(bg, 0, 0); x.save(); x.beginPath(); x.rect(0, 0, 320, 112); x.clip(); x.drawImage(img.npcs, f.npc * 16, 0, 16, 24, f.stand, 98 - (Math.floor(t / 420) % 3 === 2 ? 1 : 0), 16, 24); x.restore(); queue(x, 128, 134, t); };
  const say = h('p', { text: f.hello }), cmds = h('div', { class: 'list' }), money = h('span', { class: 'gold' });
  const leave = () => fade(() => town(index));
  const redraw = () => { money.textContent = `${g.gold}G`; paint(cmds, [...MENU[f.id](redraw, (t) => { say.textContent = t; }), btn('町へ戻る', leave, { k: 'leave' })]); store(); };
  scene(h('div', null, h('div', { class: 'win', style: 'left:20px;top:16px;padding:8px 20px' }, h('div', { class: 'row' }, h('span', { text: f.name }), money)), h('div', { class: 'win', style: 'left:900px;right:20px;top:120px;gap:4px' }, cmds), h('div', { class: 'win', style: 'left:20px;right:20px;bottom:14px;height:130px' }, h('p', { class: 'sub', text: { guild: '組合長', shop: '店主', inn: '女将', clinic: '施療師', tavern: '酒場の主人' }[f.id] }), say)), { back: leave });
  redraw();
}
const roster = () => app.g.roster;
const need = (fn) => () => (roster().length ? fn() : toast('先に開拓者を登録してください。'));
const ordered = () => [...S.party(app.g), ...roster().filter((c) => !app.g.party.includes(c.id))];
const MENU = {
  guild: (redraw, say) => [
    btn('隊の編成', need(() => formation(redraw)), { k: 'form' }), btn('開拓者の登録', () => register(redraw), { k: 'reg', off: roster().length >= S.ROSTER_MAX ? `登録は${S.ROSTER_MAX}人までです。` : false }), btn('スキルの習得', need(() => skillSheet(ordered())), { k: 'skill' }), btn('装備の変更', need(() => equipSheet(ordered())), { k: 'equip' }),
    btn('話を聞く', () => say(app.rng.pick(['前列は打撃を受けやすく、後列は物理攻撃の威力が落ちる。並び順は大切だ。', '回廊を歩き回る大鹿には、今は近づくな。1歩動けば、奴も1歩動く。', '全滅すれば、その探索で得た品はすべて失う。引き際を見極めろ。', '樹海の奥には、町の近くへ抜ける近道があるらしい。'])), { k: 'talk' })],
  shop: (redraw, say) => [btn('道具を購入する', () => buyItems(redraw), { k: 'item' }), btn('装備を購入する', () => buyGear(redraw), { k: 'gear' }), btn('装備を売却する', () => sellSheet(redraw), { k: 'sell' }), btn('素材を納品する', () => deliverSheet(redraw), { k: 'mat', right: `${Object.values(app.g.mats).reduce((a, b) => a + b, 0)}個` })],
  inn: (redraw, say) => { const c = S.innCost(app.g); return [btn('宿泊する', () => { if (!S.stayInn(app.g)) return say('申し訳ございません。お代が足りないようです。'); fade(() => { redraw(); say('おはようございます。皆さま、すっかり回復されましたね。'); }); }, { k: 'stay', right: `${c}G`, off: roster().length ? false : '先に開拓者を登録してください。' }), btn('装備の変更', need(() => equipSheet(ordered())), { k: 'equip' }), btn('スキルの習得', need(() => skillSheet(ordered())), { k: 'skill' })]; },
  clinic: (redraw, say) => { const l = roster().filter((c) => c.hp <= 0); return [...l.map((c) => btn(`${c.name}を治療する`, () => { if (S.cureChar(app.g, c)) { say(`${c.name}さんは、もう大丈夫です。無理はなさらないでください。`); redraw(); } else say('治療費が不足しているようです。'); }, { k: `c${c.id}`, right: `${S.cureCost(c)}G` })), !l.length && h('p', { class: 'sub', style: 'padding:8px 14px', text: '治療が必要な仲間はいません。' })].filter(Boolean); },
  tavern: (redraw) => [btn('依頼を確認する', () => questSheet(redraw), { k: 'quest', right: (() => { const n = Object.keys(QUESTS).filter((k) => app.g.quests[k]?.state === 'active' && S.questProgress(app.g, k) >= QUESTS[k].need).length; return n ? h('span', { class: 'hot', text: `報告可 ${n}件` }) : ''; })() })],
};

/* ---- 組合 ---- */
function formation(done) {
  let held = null;
  sheet('隊の編成', (redraw) => {
    const g = app.g, P = S.party(g), rest = roster().filter((c) => !g.party.includes(c.id)), info = h('div', { class: 'box' }), show = (c) => paint(info, c ? [h('h2', { text: c.name }), h('p', { class: 'sub', text: `${JOBS[c.job].name}　Lv${c.lv}` }), statTable(c)] : h('p', { class: 'sub', text: '空きの枠です。' }));
    const swap = (a, b) => { // a, b は {slot} または {id}
      const p = g.party, i = a.slot ?? p.indexOf(a.id), j = b.slot ?? p.indexOf(b.id);
      if (i >= 0 && j >= 0) { [p[i], p[j]] = [p[j], p[i]]; g.party = p.filter(Boolean); } else { const s = i >= 0 ? i : j, id = i >= 0 ? b.id : a.id; if (s >= 0 && id) p[Math.min(s, p.length)] = id; }
      store();
    };
    const pick = (me) => { if (!held) { held = me; } else { const same = held.slot === me.slot && held.id === me.id; if (!same) swap(held, me); held = null; } redraw(); };
    const cell = (c, me, k) => btn([c ? portrait(c, 'idle', 2.5) : h('span', { style: 'width:60px' }), h('span', null, h('div', { text: c ? c.name : '（空き）' }), h('div', { class: 'sub', text: c ? `${JOBS[c.job].name} Lv${c.lv}` : '' }))], () => pick(me), { class: 'card', style: 'flex-direction:row;justify-content:flex-start;text-align:left;padding:4px 12px;min-height:76px', k, pressed: !!held && held.slot === me.slot && held.id === me.id, onsee: () => show(c) });
    show(P[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:1fr 1fr 430px;grid-column:1/-1' }, h('div', { class: 'list' }, [0, 1, 2, 3].map((i) => [i % 2 === 0 && h('p', { class: 'sub', text: i ? '後列（受ける物理の損害と、与える物理の損害が低下）' : '前列（敵に狙われやすい）' }), cell(P[i], { slot: i }, `p${i}`)])),
      h('div', { class: 'list scroll' }, h('p', { class: 'sub', text: `待機中（登録 ${roster().length}/${S.ROSTER_MAX}）` }), rest.map((c) => cell(c, { id: c.id }, `r${c.id}`)), !rest.length && h('p', { class: 'sub', text: 'いません。' })),
      h('div', { class: 'list' }, h('p', { class: 'sub', text: held ? '入れ替える相手を選択してください。' : '1人目を選択し、続けて入れ替え先を選択します。' }), info, held && (held.id || P[held.slot]) ? [held.slot !== undefined && btn('隊から外す', () => { g.party.splice(held.slot, 1); held = null; store(); redraw(); }, { k: 'out' }), btn('登録を抹消する', async () => { const c = held.id ? roster().find((x) => x.id === held.id) : P[held.slot]; if (await ask(`${c.name}の登録を抹消します。元に戻すことはできません。よろしいですか？`)) { S.removeChar(g, c.id); held = null; store(); redraw(); } }, { k: 'del' })] : null));
  }, { back: done });
}
function register(done) {
  let job = 'swordsman', look = 0, name = freeName();
  const s = sheet('開拓者の登録', (redraw) => {
    const field = h('input', { type: 'text', id: 'name', maxlength: 8, value: name, 'aria-label': '名前', autocomplete: 'off', data: { k: 'name' }, oninput: (e) => { name = e.target.value; } });
    return h('div', { style: 'grid-column:1/-1;display:flex;flex-direction:column;gap:14px' }, h('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:12px' }, Object.entries(JOBS).map(([k, j]) => btn([portrait({ job: k, look: k === job ? look : 0, equip: {} }, 'idle', 5), h('span', { style: 'font-size:28px', text: j.name }), h('span', { class: 'sub', text: j.desc })], () => { job = k; look = 0; redraw(); }, { class: 'card', k, pressed: k === job, style: 'justify-content:flex-start' }))),
      h('div', { class: 'row' }, h('span', { text: '外見' }), LOOKS[job].map((_, i) => btn(portrait({ job, look: i, equip: {} }, 'idle', 3), () => { look = i; redraw(); }, { class: 'card', k: `l${i}`, pressed: i === look, aria: `外見${i + 1}` })), h('span', { text: '名前', style: 'margin-left:24px' }), field, btn('別の名前', () => { name = freeName(); redraw(); }, { class: 'tab', k: 'rand' })),
      h('div', { class: 'row', style: 'margin-top:auto' }, btn('この内容で登録する', () => { const n = name.trim(); if (!n) return toast('名前を入力してください。'); const c = S.addChar(app.g, n, job, look); if (!c) return toast('これ以上は登録できません。'); store(); s.end(); toast(`${c.name}を登録しました。${app.g.party.includes(c.id) ? '隊に加わりました。' : '待機中です。'}`); }, { k: 'ok', class: 'card', style: 'padding:10px 40px' })));
  }, { back: done });
}

/* ---- 商店 ---- */
const lockRow = (d) => h('li', { class: 'sub', style: 'padding:2px 12px', text: `${d.name}　必要な納品：${Object.entries(d.unlock).map(([m, n]) => `${MATERIALS[m].name} ${Math.min(n, app.g.given[m] || 0)}/${n}`).join('、')}` });
function buyItems(done) {
  sheet('道具の購入', (redraw) => { const g = app.g, lock = S.lockedGoods(g).filter((d) => ITEMS[d.id]); return h('div', { class: 'list scroll', style: 'grid-column:1/-1' }, S.shopItems(g).map((id) => { const it = ITEMS[id]; return btn(h('span', null, it.name, h('span', { class: 'sub', text: `　${it.desc}` })), () => { if (S.buyItem(g, id)) { store(); redraw(); } }, { k: id, right: [h('span', { class: 'sub', text: `所持 ${g.bag[id] || 0}　` }), `${it.price}G`], off: g.gold < it.price ? '所持金が不足しています。' : (g.bag[id] || 0) >= 20 ? 'これ以上は所持できません。' : false }); }), lock.length ? h('ul', { style: 'margin-top:10px' }, h('li', { text: '納品後に並ぶ品' }), lock.map(lockRow)) : null); }, { back: done });
}
function buyGear(done) {
  let tab = 'weapon';
  sheet('装備の購入', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), ids = S.shopGear(g).filter((k) => GEAR[k].slot === tab), lock = S.lockedGoods(g).filter((d) => d.slot === tab);
    const show = (id) => { const it = plainGear(id, 0), gd = GEAR[id], P = S.party(g).filter((c) => (gd.slot === 'weapon' ? JOBS[c.job].weapon === gd.kind : gd.kind === 'any' || JOBS[c.job].armor.includes(gd.kind))); paint(info, [gearCard(it), P.map((c) => h('div', { class: 'box', style: 'margin-top:8px' }, h('p', { text: c.name }), gearCard(it, c).pop() || h('p', { class: 'sub', text: '変化はありません。' }))), !P.length && h('p', { class: 'sub', text: '装備できる隊員がいません。' })]); };
    if (ids[0]) show(ids[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { style: 'grid-column:1/-1' }, tabs(Object.entries(SLOTS), tab, (k) => { tab = k; redraw(); })), h('div', { class: 'list scroll' }, ids.map((id) => btn(GEAR[id].name, () => { if (S.buyGear(g, id)) { store(); redraw(); toast(`${GEAR[id].name}を購入しました。「装備の変更」で装備できます。`); } }, { k: id, onsee: () => show(id), right: `${GEAR[id].price}G`, off: g.gold < GEAR[id].price ? '所持金が不足しています。' : g.gear.length >= S.STASH_MAX ? '所持品がいっぱいです。' : false })), lock.length ? h('ul', { style: 'margin-top:10px' }, h('li', { text: '納品後に並ぶ品' }), lock.map(lockRow)) : null), info);
  }, { back: done });
}
function sellSheet(done) {
  sheet('装備の売却', (redraw) => {
    const g = app.g, info = h('div', { class: 'box scroll' }), list = [...g.gear].sort((a, b) => a.rarity - b.rarity || gearPrice(a) - gearPrice(b)), show = (it) => paint(info, it ? [gearCard(it), h('p', { class: 'gold', style: 'margin-top:8px', text: `売却額 ${sellPrice(it)}G` }), it.lock && h('p', { class: 'hot', text: '保護中のため、売却できません。' })] : h('p', { class: 'sub', text: '売却できる装備を所持していません。' }));
    const bulk = async (r, name) => { const l = g.gear.filter((x) => x.rarity <= r && !x.lock && !x.unique), sum = l.reduce((s, x) => s + sellPrice(x), 0); if (!l.length) return toast('対象の装備はありません。'); if (await ask(`等級「${name}」以下の装備${l.length}点を、合計${sum}Gで売却します。よろしいですか？`)) { l.forEach((x) => S.sellGear(g, x.uid)); store(); redraw(); toast(`${sum}Gを受け取りました。`); } };
    show(list[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'row', style: 'grid-column:1/-1' }, btn('「並」をまとめて売却', () => bulk(0, '並'), { class: 'tab', k: 'b0' }), btn('「良」以下をまとめて売却', () => bulk(1, '良'), { class: 'tab', k: 'b1' }), h('span', { class: 'sub', text: `所持 ${g.gear.length}/${S.STASH_MAX}` })),
      h('div', { class: 'list scroll' }, list.map((it) => h('div', { class: 'row' }, h('div', { class: 'grow' }, btn(h('span', { style: `color:${gearColor(it)}`, text: `${it.lock ? '【保護】' : ''}${gearName(it)}` }), async () => { if (it.rarity >= 2 && !(await ask(`${gearName(it)}を${sellPrice(it)}Gで売却します。よろしいですか？`))) return; S.sellGear(g, it.uid); store(); redraw(); }, { k: `g${it.uid}`, style: 'width:100%', onsee: () => show(it), right: `${rarityName(it)}　${sellPrice(it)}G`, off: it.lock ? '保護中のため、売却できません。' : false })), btn(it.lock ? '解除' : '保護', () => { it.lock = !it.lock; store(); redraw(); }, { class: 'tab', k: `l${it.uid}` })))), info);
  }, { back: done });
}
function deliverSheet(done) {
  const go = (redraw, ids) => { const g = app.g; let gold = 0, fresh = []; for (const id of ids) { const r = S.deliver(g, id); gold += r.gold; fresh.push(...r.fresh); } store(); redraw(); if (!gold) return; fresh = [...new Set(fresh)].filter((k) => S.unlocked(g, ITEMS[k] || GEAR[k])); if (fresh.length) notice([h('p', { text: `代金として${gold}Gを受け取りました。次の品が、新たに店へ並びます。` }), h('ul', { class: 'gold' }, fresh.map((k) => h('li', { text: `・${(ITEMS[k] || GEAR[k]).name}` })))], { title: '品揃えの追加' }); else toast(`代金として${gold}Gを受け取りました。`); };
  sheet('素材の納品', (redraw) => {
    const g = app.g, ids = Object.keys(MATERIALS).filter((k) => g.mats[k] > 0), keep = Object.keys(QUESTS).filter((k) => QUESTS[k].kind === 'mat' && g.quests[k]?.state === 'active').map((k) => MATERIALS[QUESTS[k].mat].name);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 520px;grid-template-rows:minmax(0,1fr);grid-column:1/-1' }, h('div', { class: 'list scroll' }, h('p', { class: 'sub', text: '納品すると代金を受け取り、累計に応じて品揃えが増えます。' }), keep.length ? h('p', { class: 'hot', text: `${keep.join('、')}は、受注中の依頼でも必要です。` }) : null, ids.map((id) => btn(MATERIALS[id].name, () => go(redraw, [id]), { k: id, right: [h('span', { class: 'sub', text: `×${g.mats[id]}　` }), `${MATERIALS[id].price * g.mats[id]}G`] })), ids.length > 1 && btn('すべて納品する', () => go(redraw, ids), { k: 'all' }), !ids.length && h('p', { class: 'sub', style: 'padding:8px 12px', text: '納品できる素材を所持していません。' })), h('div', { class: 'box scroll' }, h('h2', { text: '納品後に並ぶ品' }), h('ul', null, S.lockedGoods(g).map((d) => h('li', { style: 'margin-top:6px' }, h('div', { text: d.name }), Object.entries(d.unlock).map(([m, n]) => h('div', { class: (g.given[m] || 0) >= n ? 'good' : 'sub', style: 'font-size:20px;line-height:1.35;padding-left:14px', text: `${MATERIALS[m].name} ${Math.min(n, g.given[m] || 0)}/${n}` })))))));
  }, { back: done });
}

/* ---- 酒場 ---- */
const reward = (q) => [`${q.gold}G`, ...Object.entries(q.items || {}).map(([k, n]) => `${ITEMS[k].name}×${n}`), ...(q.gear ? [`等級「${['並', '良', '優', '稀', '極'][q.gear]}」以上の装備`] : [])].join('、');
function questSheet(done) {
  sheet('依頼の掲示板', (redraw) => {
    const g = app.g, info = h('div', { class: 'box' }), st = (id) => { const q = g.quests[id]; return !q ? '未受注' : q.state === 'done' ? '達成済み' : S.questProgress(g, id) >= QUESTS[id].need ? '報告可' : `${S.questProgress(g, id)}/${QUESTS[id].need}${QUESTS[id].kind === 'map' ? '%' : ''}`; };
    const show = (id) => { const q = QUESTS[id]; paint(info, [h('h2', { text: q.name }), h('p', { class: 'sub', text: `依頼主：${q.from}` }), h('p', { text: q.text }), h('p', { class: 'gold', text: `報酬：${reward(q)}` }), h('p', { class: 'sub', text: `状況：${st(id)}` })]); };
    const act = (id) => { const q = g.quests[id]; if (!q) { S.acceptQuest(g, id); toast(`「${QUESTS[id].name}」を受注しました。`); } else if (q.state === 'active') { const r = S.reportQuest(g, id, app.rng); if (!r) return toast('まだ条件を満たしていません。'); notice([h('p', { text: `報酬として、${reward(QUESTS[id])}を受け取りました。` }), r.gear && gearCard(r.gear)], { title: '依頼の達成' }); } store(); redraw(); show(id); };
    const ids = Object.keys(QUESTS); show(ids[0]);
    return h('div', { class: 'cols', style: 'grid-template-columns:minmax(0,1fr) 480px;grid-column:1/-1' }, h('div', { class: 'list' }, ids.map((id) => btn(QUESTS[id].name, () => act(id), { k: id, onsee: () => show(id), right: h('span', { class: st(id) === '報告可' ? 'hot' : st(id) === '達成済み' ? 'good' : 'sub', text: st(id) }), off: g.quests[id]?.state === 'done' ? '達成済みの依頼です。' : false })), h('p', { class: 'sub', style: 'margin-top:10px', text: '選択すると受注します。条件を満たした依頼は、もう一度選択すると報告します。' })), info);
  }, { back: done });
}
