// 迷宮の探索画面
import { app, store } from './app.js';
import { h, btn, plate, coins, bar, key, scene, open, close, toast, notice, ask, choose, fade, depth, enter } from './ui.js';
import { icon, slot } from './icons.js';
import { questSlot } from './faces.js';
import { renderView, drawMap, MARK } from './view3d.js';
import * as D from './dungeon.js';
import * as S from './state.js';
import { FLOORS, ENEMIES, QUESTS } from './data.js';
import { partyStrip, equipSheet, itemSheet, gearCard } from './panels.js';
import { skillSheet } from './tree.js';
import { battle } from './fight.js';
import { help } from './town.js';
import { se, orElse, lootSound } from './sound.js';
import { volumeSheet } from './volume.js';

let cam = null, busy = false, anim = null, ui = null, dirty = true, last = -1;
const angle = (d) => d * Math.PI / 2;

export function explore(first = false) {
  const g = app.g, r = g.run, f = FLOORS[r.floor];
  D.reveal(g); store(); cam = { x: r.x, y: r.y, a: angle(r.dir) }; busy = false; anim = null; dirty = true;
  app.draw = (x, t) => {
    if (!g.run) return; // 帰還または全滅の直後。画面が切り替わるまで、直前の描画を保つ
    if (anim) { const k = Math.min(1, (t - anim.t) / anim.ms), e = anim.steady ? k : k * (2 - k); cam.x = anim.a.x + (anim.b.x - anim.a.x) * e; cam.y = anim.a.y + (anim.b.y - anim.a.y) * e; cam.a = anim.a.a + (anim.b.a - anim.a.a) * e; cam.foes = anim.f0?.map((p, i) => ({ x: p.x + (anim.f1[i].x - p.x) * e, y: p.y + (anim.f1[i].y - p.y) * e })); dirty = true; if (k >= 1) { const d = anim.done; anim = null; cam.foes = null; d(); } }
    if (dirty || t - last > (f.map.some((l) => l.includes('~')) ? 70 : 140)) { renderView(x, g, cam, t); last = t; dirty = false; }
  };
  const mini = h('canvas', { width: 176, height: 144, class: 'px', style: 'width:176px;height:144px' });
  const mv = (t, fn, aria) => btn(t, fn, { class: 'pad', aria, se: null });
  ui = {
    mini, log: h('div', { class: 'log', style: 'display:none' }), strip: h('div'), prompt: h('div'), danger: h('div', { class: 'danger' }), rate: h('span', { class: 'sub' }), timer: 0,
  };
  scene(h('div', null,
    h('div', { class: 'win', style: 'left:24px;top:20px;padding:8px 20px' }, h('div', { class: 'row' }, ui.danger, h('span', { text: f.name }), ui.rate)),
    h('div', { class: 'win', style: 'right:24px;top:20px;padding:8px' }, mini),
    h('div', { class: 'row', style: 'position:absolute;right:16px;top:206px;width:248px;gap:8px' }, btn([icon('m_map', 1), '地図'], bigMap, { class: 'pad wide', style: 'flex:4;gap:4px' }), btn([icon('m_bag', 1), 'メニュー'], camp, { class: 'pad wide', style: 'flex:5;gap:4px' })),
    h('div', { class: 'pad', style: 'right:24px;bottom:164px' }, mv('↶', () => rotate(-1), '左を向く'), mv('↑', () => walk(0), '前へ進む'), mv('↷', () => rotate(1), '右を向く'), mv('←', () => walk(3), '左へ平行移動する'), mv('↓', () => walk(2), '後ろへ下がる'), mv('→', () => walk(1), '右へ平行移動する')),
    ui.prompt, ui.log, ui.strip), { back: camp, keys, hold: true });
  hud(); if (first) say(`${f.name}に到着しました。`);
}
const KEYS = { ArrowUp: () => walk(0), KeyW: () => walk(0), ArrowDown: () => walk(2), KeyS: () => walk(2), ArrowLeft: () => rotate(-1), KeyA: () => rotate(-1), ArrowRight: () => rotate(1), KeyD: () => rotate(1), KeyQ: () => walk(3), KeyE: () => walk(1), KeyM: () => bigMap(), PadX: () => camp(), PadY: () => bigMap(), Enter: (e) => !e.repeat && act(), KeyZ: (e) => !e.repeat && act(), Space: (e) => !e.repeat && act() };
function keys(e) { if (depth() > 1) return false; const f = KEYS[e.code]; if (!f) return false; if (!busy) f(e); return true; }

const ICON = { chest: 'm_chest', special: 'm_chest', spring: 'tonic', exit: 'm_leave', up: 'm_stairs', stairs: 'm_stairs', door: 'm_leave', gap: 'mossfur', lamp: 'soulember', seal: 'm_leave', guard: 'relic', echo: 'amberheart' }, GATHER = { g: 'herb', l: 'lotus', m: 'moonstone' };
function hud() {
  const g = app.g, r = g.run; if (!r) return;
  const x = ui.mini.getContext('2d'); x.fillStyle = '#0a211b'; x.fillRect(0, 0, 176, 144); drawMap(x, g, 0, 0, 16, { x0: r.x - 5, y0: r.y - 4, x1: r.x + 5, y1: r.y + 4 });
  ui.danger.style.background = r.danger < 35 ? '#4fa3e0' : r.danger < 65 ? '#8fdc6a' : r.danger < 82 ? '#ffd873' : '#ff5a3c'; ui.danger.title = '敵と遭遇する危険度';
  ui.rate.textContent = `踏破率 ${S.mapRate(g, r.floor)}%`;
  const f = D.facing(g); ui.prompt.replaceChildren(...(f && !busy ? [btn([icon(ICON[f.kind] || GATHER[D.cellAt(g, f.x, f.y)]), f.label, key('Enter', 'A')], act, { class: 'prompt' })] : []));
  ui.strip.replaceChildren(partyStrip()); dirty = true;
}
function say(text) { ui.log.textContent = text; ui.log.style.display = ''; clearTimeout(ui.timer); const l = ui.log; ui.timer = setTimeout(() => { l.style.display = 'none'; }, 4200); }
const foes = () => app.g.run.foes.map((_, i) => D.foePos(app.g, i));
function tween(b, ms, f0, steady = false) { return new Promise((done) => { anim = { t: performance.now(), ms, steady, a: { x: cam.x, y: cam.y, a: cam.a }, b, f0, f1: foes(), done }; }); }

async function rotate(d) { if (busy) return; busy = true; se('turn'); D.turn(app.g, d); await tween({ x: cam.x, y: cam.y, a: cam.a + d * Math.PI / 2 }, 170); cam.a = angle(app.g.run.dir); busy = false; hud(); store(); }
async function walk(side) {
  if (busy) return; busy = true;
  const g = app.g, r = g.run, from = { x: r.x, y: r.y }, [dx, dy] = D.DIRS[(r.dir + side) % 4], next = D.cellAt(g, r.x + dx, r.y + dy), f0 = foes(), res = D.step(g, side, app.rng), first = { x: from.x + dx * (res.door ? 2 : 1), y: from.y + dy * (res.door ? 2 : 1) }, a = cam.a;
  if (res.moved) { if (res.door) se(next === 'D' ? 'slab' : 'bush'); else se(next in D.FLOW ? 'splash' : next === '.' || next === '*' ? 'grass' : 'stone', { delay: .06, x: r.steps % 2 ? 140 : 180 }); } else if (res.opened) se('bush'); else if (!res.battle) se('bump');
  if (res.moved) {
    if (res.door) await fade(() => { cam.x = first.x; cam.y = first.y; dirty = true; hud(); }); else await tween({ ...first, a }, 190, res.flow ? undefined : f0);
    for (const [i, p] of (res.flow || []).entries()) { if (i % 3 === 1) se('splash', { v: .5, rate: 1.1 }); await tween({ ...p, a }, 105, undefined, true); }
    if (res.thorn !== undefined) { se('sting'); flash('#d8304c', .3); }
    if (res.warp) { se('warp'); await fade(() => { cam.x = r.x; cam.y = r.y; dirty = true; hud(); }); }
  } else if (res.bump && !res.text && !res.battle) { const o = { x: cam.x, y: cam.y }; await tween({ x: o.x + dx * .1, y: o.y + dy * .1, a }, 60); await tween({ ...o, a }, 70); }
  busy = false; hud(); if (res.text) say(res.text); else if (res.thorn) say('茨が、メンバーの足を傷つけました。'); store();
  if (res.stare) { se('stare'); say('巨像の視線に捉えられました。'); }
  if (res.battle) return meet(res.battle);
  warn();
}
/** 画面を短く色付ける */
function flash(color, v) { const e = h('div', { 'aria-hidden': 'true', style: `position:absolute;inset:0;background:${color};opacity:${v};pointer-events:none;transition:opacity .35s` }); ui.log.after(e); requestAnimationFrame(() => { e.style.opacity = 0; }); setTimeout(() => e.remove(), 400); }
/** 強敵が近い場合に知らせる */
let warned = false;
function warn() {
  const g = app.g, r = g.run, prey = r.foes.find((f) => f.alive && f.roused); if (prey) { se('growl', { rate: .7, v: 1.4 }); say(`${ENEMIES[prey.enemy].name}が、こちらに気付きました。追ってきます。`); }
  const near = r.foes.some((f, i) => { if (!f.alive) return false; const p = D.foePos(g, i); return Math.abs(p.x - r.x) + Math.abs(p.y - r.y) <= 4; });
  if (near && !warned && !prey) { const still = FLOORS[r.floor].foes.some((d) => d.gaze); se(still ? 'stare' : 'steps'); say(still ? '石の巨像が、周囲を見張っています。' : '重い足音が聞こえます。強敵が近くにいます。'); } warned = near;
}

async function act() {
  if (busy) return; const g = app.g, kind = D.facing(g)?.kind, res = D.interact(g, app.rng); if (!res) return;
  if (res.step) return walk(0);
  if (res.exit) { se('ok'); if (await ask('獲得品を保持したまま、町へ戻りますか？', '町へ戻る', '探索を続ける', null)) { se('depart'); home(); } return; }
  if (res.up) { se('ok'); const to = await choose('上り階段です。町へ戻ることもできます。', [['探索を続ける', null, { icon: 'm_prev', c: '#6c84a8', se: 'back' }], [`地下${res.up}階へ上がる`, 'up', { icon: 'm_stairs', c: '#4c78c0', se: null }], ['獲得品を保持したまま、町へ戻る', 'home', { icon: 'm_leave', c: '#4fa060', se: null }]]); if (to) se('depart'); if (to === 'home') home(); else if (to) travel(res.up); return; }
  if (res.down) { if (res.first) { se('clear'); await notice(`地下${g.run.floor}階の踏破を記録しました。次回からは、地下${res.down}階から探索を開始できます。`, { title: `地下${g.run.floor}階　踏破`, pic: 'm_stairs' }); } se('depart'); return travel(res.down); }
  hud(); store();
  if (kind === 'chest' || kind === 'special') { se('chest'); busy = true; await new Promise((ok) => setTimeout(ok, 420)); busy = false; se(res.gear.length ? lootSound(res.gear[0]) : 'item'); } // 蓋が開いてから、中身を表示する
  else if (res.lamp) { se('kindle'); flash('#ffb648', .3); if (res.unsealed) se('slab', { delay: .7 }); } else if (!res.battle) se(kind === 'gather' ? 'pluck' : kind === 'spring' ? 'spring' : kind === 'seal' ? 'bump' : res.first ? 'clear' : 'ok');
  if (res.text && !res.first) say(res.text);
  if (res.gear?.length) await notice(res.gear.map((it) => gearCard(it)), { title: '装備を獲得しました', pic: 'm_chest' });
  if (res.first) await notice(res.text, { title: `地下${g.run.floor}階　踏破`, pic: 'm_stairs' });
  if (res.battle) meet(res.battle);
}
/** 別の階へ移る */
function travel(n) { busy = true; const first = S.moveFloor(app.g, n), f = FLOORS[n]; store(); fade(() => { explore(true); if (first) setTimeout(() => arrive(f), 500); }); }
/** 初めて到達した階の案内 */
export function arrive(f) { notice([h('p', { text: f.desc }), f.arrive && h('p', { class: 'gold', style: 'margin-top:10px', text: f.arrive }), h('p', { class: 'sub', style: 'margin-top:10px', text: `推奨レベル　${f.advice}` })], { title: f.name, pic: 'm_stairs' }); }
function home() { const g = app.g, l = g.run.loot; S.endRun(g); store(); fade(() => { app.go.town('gate'); toast(`町へ戻りました。今回の収入は${l.gold}G、装備${l.gear.length}点です。`); }); }

async function meet(b) {
  busy = true; const g = app.g, foe = ENEMIES[b.ids[0]];
  const words = b.echo ? [`残された琥珀が、かすかに脈打っています。${foe.name}の残響と戦いますか？`, '戦う'] : foe.lord ? [`${foe.name}が、静かにこちらを見据えています。戦闘からは逃走できません。挑みますか？`, '挑む'] : [`${foe.name}が行く手を阻んでいます。戦いますか？`, '戦う'];
  if (b.spot && !((se('stare'), await ask(...words, '引き返す', null)))) { busy = false; return; }
  let result = null, first = false;
  se(foe.boss ? 'menace' : 'encounter'); await fade(() => {}, true); result = await battle(b.ids);
  if (result === 'win') { if (b.foe !== undefined) g.run.foes[b.foe].alive = false; if (b.spot) first = D.beat(g, b.spot); }
  if (result === 'lose') { se('lose'); const l = S.loseRun(g); store(); await notice([h('p', { text: 'メンバーは全滅し、救助されて町へ戻りました。' }), h('p', { class: 'bad', text: `今回の獲得品（${l.gold}G、装備${l.gear}点、素材${l.mats}個）は、すべて失われました。` }), h('p', { class: 'sub', text: '経験値と地図の記録は、失われません。' })], { title: '全滅' }); fade(() => app.go.town('inn')); return; }
  if (result === 'flee' && b.foe !== undefined) D.retreat(g, b.foe);
  store(); fade(() => { explore(); if (first && foe.lord) setTimeout(() => { se('clear'); notice([h('p', { text: `${foe.name}を討ち果たしました。聖域を覆っていた根がほどけ、奥の扉が開いています。` }), h('p', { class: 'sub', style: 'margin-top:10px', text: '次回以降の探索では、残された琥珀に触れると、再び戦うことができます。' })], { title: '樹心の古竜　討伐', pic: 'amberheart' }); }, 500); });
}

/** 地図の凡例。その階にあるものだけを表示する */
const LEGEND = [['<', () => (app.g.run.floor === 1 ? '入口' : '上り階段')], ['>', '下り階段'], ['cC', '宝箱'], ['glm', '採取場所'], ['f', '泉'], ['D', '扉'], ['→←↓↑', '水流'], ['~', '深い水'], ['*', '茨'], ['1', '転移の陣'], ['L', '灯籠'], ['S', '封印の扉'], ['B', '階層の主']];
function bigMap() {
  if (busy) return; se('open'); const r = app.g.run, f = FLOORS[r.floor], w = f.map[0].length, H = f.map.length, s = Math.floor(Math.min(588 / w, 560 / H)), c = h('canvas', { width: 588, height: 560, class: 'px', style: 'width:588px;height:560px' }), x = c.getContext('2d'); x.fillStyle = '#0a211b'; x.fillRect(0, 0, 588, 560); drawMap(x, app.g, Math.floor((588 - w * s) / 2), Math.floor((560 - H * s) / 2), s);
  const L = (k, t) => h('div', { class: 'row', style: 'font-size:21px' }, h('span', { style: `width:20px;height:20px;background:${k};border:2px solid #17121f` }), t), end = () => close(), all = f.map.join(''), has = (l) => [...l].find((k) => all.includes(k));
  open(h('div', { class: 'win', style: 'left:150px;right:150px;top:50px;bottom:50px' }, h('div', { class: 'row', style: 'align-items:stretch;gap:24px;flex:1' }, c, h('div', { class: 'list grow', style: 'gap:6px' }, h('p', { class: 'sub', text: `地下${r.floor}階` }), h('h2', { text: f.title }), h('p', { class: 'gold', text: `踏破率 ${S.mapRate(app.g, r.floor)}%` }), h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:7px 10px;margin-top:4px' }, LEGEND.filter(([l]) => has(l)).map(([l, t]) => L(MARK[has(l)] || MARK['→'], typeof t === 'function' ? t() : t)), L(MARK.foe, '強敵'), f.foes.some((d) => d.gaze) && L(MARK.stare, '巨像の視線')), h('p', { class: 'sub', style: 'margin-top:8px', text: `歩いた場所は、自動的に記録されます。${has('1') ? '転移の陣は、同じ色の陣へつながっています。' : ''}` }), h('div', { style: 'margin-top:auto' }, plate('閉じる', end, { icon: 'm_prev', c: '#6c84a8', se: 'back' }))))), { back: end, keys: (e) => { if (e.code === 'KeyM' || e.code === 'PadY') { end(); se('back'); return true; } return false; } });
}
function camp() {
  if (busy) return false; se('open'); const g = app.g, end = () => { close(); hud(); }, P = S.party(g), act = Object.keys(g.quests).filter((k) => g.quests[k].state === 'active'), l = g.run.loot, mats = Object.values(l.mats).reduce((a, b) => a + b, 0), sp = P.filter((c) => c.sp > 0).length;
  const big = (t, icon, c, fn, o = {}) => plate(t, fn, { kind: 'tile', icon, c, ...o }), got = (id, t, c) => h('div', { class: 'row', style: 'gap:10px' }, slot(id, { color: c }), t);
  open(h('div', { class: 'win', style: 'left:190px;width:900px;top:20px;gap:14px;padding:14px 24px 20px' }, h('h2', { class: 'cap', style: 'font-size:32px' }, icon('m_walk'), '探索メニュー'),
    enter(h('div', { class: 'camp' }, big('アイテム', 'm_bag', '#d0963c', () => itemSheet(() => { se('bell'); g.bag.bell--; close(); home(); }), { first: true }), big('装備', 'm_equip', '#5f9a4c', () => equipSheet(P)), big('スキル', 'm_skill', '#4c78d0', () => skillSheet(P, true), { badge: sp || null }), big('地図', 'm_map', '#a8804c', bigMap))),
    enter(h('div', { class: 'camp' }, plate('音量設定', volumeSheet, { icon: 'm_sound', c: '#c08030' }), plate('操作説明', help, { icon: 'm_help', c: '#6c7cb0' }), plate('中断する', () => { store(); fade(() => app.go.title()); }, { icon: 'm_suspend', c: '#8a6ab0' }), plate('戻る', end, { icon: 'm_walk', c: '#4fa060', se: 'back' }))),
    h('div', { class: 'cols', style: 'grid-template-columns:330px 1fr' }, h('div', { class: 'box list', style: 'gap:6px' }, h('p', { style: 'color:#fff3cf', text: '今回の獲得品' }), got('m_gold', coins(l.gold), '#d0963c'), got('m_equip', `装備 ${l.gear.length}点`, '#5f9a4c'), got('m_deliver', `素材 ${mats}個`, '#a08850')),
      h('div', { class: 'box list', style: 'gap:6px' }, h('p', { style: 'color:#fff3cf', text: '受注中の依頼' }), act.length ? act.slice(0, 3).map((k) => { const q = QUESTS[k], n = S.questProgress(g, k), u = q.kind === 'map' ? '%' : ''; return h('div', { class: 'row' }, questSlot(k), h('div', { class: 'grow' }, h('div', { class: 'row sp', style: 'font-size:21px;line-height:1.4' }, q.name, h('span', { class: n >= q.need ? 'gold' : 'sub', text: n >= q.need ? '報告可' : `${n}/${q.need}${u}` })), bar(n, q.need, 'exp'))); }) : h('p', { class: 'sub', text: 'ありません。' }), act.length > 3 && h('p', { class: 'sub', text: `ほか${act.length - 3}件` })))), { back: end, keys: (e) => { if (e.code !== 'PadX') return false; end(); se('back'); return true; } });
}
