// 迷宮の探索画面
import { app, store } from './app.js';
import { h, btn, key, scene, open, close, toast, notice, ask, fade, depth } from './ui.js';
import { renderView, drawMap } from './view3d.js';
import * as D from './dungeon.js';
import * as S from './state.js';
import { FLOORS, ENEMIES, QUESTS } from './data.js';
import { partyStrip, equipSheet, skillSheet, itemSheet, gearCard } from './panels.js';
import { battle } from './fight.js';
import { help } from './town.js';

let cam = null, busy = false, anim = null, ui = null, dirty = true, last = -1;
const angle = (d) => d * Math.PI / 2;

export function explore(first = false) {
  const g = app.g, r = g.run, f = FLOORS[r.floor];
  D.reveal(g); store(); cam = { x: r.x, y: r.y, a: angle(r.dir) }; busy = false; anim = null; dirty = true;
  app.draw = (x, t) => {
    if (!g.run) return; // 帰還または全滅の直後。画面が切り替わるまで、直前の描画を保つ
    if (anim) { const k = Math.min(1, (t - anim.t) / anim.ms), e = k * (2 - k); cam.x = anim.a.x + (anim.b.x - anim.a.x) * e; cam.y = anim.a.y + (anim.b.y - anim.a.y) * e; cam.a = anim.a.a + (anim.b.a - anim.a.a) * e; cam.foes = anim.f0?.map((p, i) => ({ x: p.x + (anim.f1[i].x - p.x) * e, y: p.y + (anim.f1[i].y - p.y) * e })); dirty = true; if (k >= 1) { const d = anim.done; anim = null; cam.foes = null; d(); } }
    if (dirty || t - last > 140) { renderView(x, g, cam, t); last = t; dirty = false; }
  };
  const mini = h('canvas', { width: 176, height: 144, class: 'px', style: 'width:176px;height:144px' });
  const mv = (t, fn, aria) => btn(t, fn, { class: 'pad', aria });
  ui = {
    mini, log: h('div', { class: 'log', style: 'display:none' }), strip: h('div'), prompt: h('div'), danger: h('div', { class: 'danger' }), rate: h('span', { class: 'sub' }), timer: 0,
  };
  scene(h('div', null,
    h('div', { class: 'win', style: 'left:20px;top:16px;padding:8px 20px' }, h('div', { class: 'row' }, ui.danger, h('span', { text: f.name }), ui.rate)),
    h('div', { class: 'win', style: 'right:20px;top:16px;padding:8px' }, mini),
    h('div', { class: 'row', style: 'position:absolute;right:20px;top:196px;width:200px;gap:8px' }, btn('地図', bigMap, { class: 'pad wide', style: 'flex:2' }), btn('メニュー', camp, { class: 'pad wide', style: 'flex:3' })),
    h('div', { class: 'pad', style: 'right:24px;bottom:138px' }, mv('↶', () => rotate(-1), '左を向く'), mv('↑', () => walk(0), '前へ進む'), mv('↷', () => rotate(1), '右を向く'), mv('←', () => walk(3), '左へ平行移動する'), mv('↓', () => walk(2), '後ろへ下がる'), mv('→', () => walk(1), '右へ平行移動する')),
    ui.prompt, ui.log, ui.strip), { back: camp, keys, hold: true });
  hud(); if (first) say(`${f.name}に到着しました。`);
}
const KEYS = { ArrowUp: () => walk(0), KeyW: () => walk(0), ArrowDown: () => walk(2), KeyS: () => walk(2), ArrowLeft: () => rotate(-1), KeyA: () => rotate(-1), ArrowRight: () => rotate(1), KeyD: () => rotate(1), KeyQ: () => walk(3), KeyE: () => walk(1), KeyM: () => bigMap(), PadX: () => camp(), PadY: () => bigMap(), Enter: (e) => !e.repeat && act(), KeyZ: (e) => !e.repeat && act(), Space: (e) => !e.repeat && act() };
function keys(e) { if (depth() > 1) return false; const f = KEYS[e.code]; if (!f) return false; if (!busy) f(e); return true; }

function hud() {
  const g = app.g, r = g.run; if (!r) return;
  const x = ui.mini.getContext('2d'); x.fillStyle = '#0a211b'; x.fillRect(0, 0, 176, 144); drawMap(x, g, 0, 0, 16, { x0: r.x - 5, y0: r.y - 4, x1: r.x + 5, y1: r.y + 4 });
  ui.danger.style.background = r.danger < 35 ? '#4fa3e0' : r.danger < 65 ? '#8fdc6a' : r.danger < 82 ? '#ffd873' : '#ff5a3c'; ui.danger.title = '敵と遭遇する危険度';
  ui.rate.textContent = `踏破率 ${S.mapRate(g)}%`;
  const f = D.facing(g); ui.prompt.replaceChildren(...(f && !busy ? [btn([f.label, key('Enter', 'A')], act, { class: 'prompt' })] : []));
  ui.strip.replaceChildren(partyStrip()); dirty = true;
}
function say(text) { ui.log.textContent = text; ui.log.style.display = ''; clearTimeout(ui.timer); const l = ui.log; ui.timer = setTimeout(() => { l.style.display = 'none'; }, 4200); }
const foes = () => app.g.run.foes.map((_, i) => D.foePos(app.g, i));
function tween(b, ms, f0) { return new Promise((done) => { anim = { t: performance.now(), ms, a: { x: cam.x, y: cam.y, a: cam.a }, b, f0, f1: foes(), done }; }); }

async function rotate(d) { if (busy) return; busy = true; D.turn(app.g, d); await tween({ x: cam.x, y: cam.y, a: cam.a + d * Math.PI / 2 }, 170); cam.a = angle(app.g.run.dir); busy = false; hud(); store(); }
async function walk(side) {
  if (busy) return; busy = true;
  const g = app.g, r = g.run, f0 = foes(), res = D.step(g, side, app.rng), to = { x: r.x, y: r.y, a: cam.a };
  if (res.moved) { if (res.door) await fade(() => { cam.x = r.x; cam.y = r.y; dirty = true; hud(); }); else await tween(to, 190, f0); } else if (res.bump && !res.text && !res.battle) { const [dx, dy] = D.DIRS[(r.dir + side) % 4], o = { x: cam.x, y: cam.y }; await tween({ x: o.x + dx * .1, y: o.y + dy * .1, a: cam.a }, 60); await tween({ ...o, a: cam.a }, 70); }
  busy = false; hud(); if (res.text) say(res.text); store();
  if (res.battle) return meet(res.battle);
  warn();
}
/** 強敵が近い場合に知らせる */
let warned = false;
function warn() { const g = app.g, near = g.run.foes.some((f, i) => { if (!f.alive) return false; const p = D.foePos(g, i); return Math.abs(p.x - g.run.x) + Math.abs(p.y - g.run.y) <= 4; }); if (near && !warned) say('重い足音が聞こえます。強敵が近くにいます。'); warned = near; }

async function act() {
  if (busy) return; const g = app.g, res = D.interact(g, app.rng); if (!res) return;
  if (res.step) return walk(0);
  if (res.exit) { if (await ask('獲得品を保持したまま、町へ戻りますか？', '町へ戻る', '探索を続ける')) home(); return; }
  hud(); store(); if (res.text && !res.first) say(res.text);
  if (res.gear?.length) await notice(res.gear.map((it) => gearCard(it)), { title: '装備を獲得しました' });
  if (res.first) await notice(res.text, { title: '地下1階　踏破' });
  if (res.battle) meet(res.battle);
}
function home() { const g = app.g, l = g.run.loot; S.endRun(g); store(); fade(() => { app.go.town(5); toast(`町へ戻りました。今回の収入は${l.gold}G、装備${l.gear.length}点です。`); }); }

async function meet(b) {
  busy = true; const g = app.g;
  if (b.guard && !(await ask(`${ENEMIES.guardian.name}が行く手を阻んでいます。戦いますか？`, '戦う', '引き返す'))) { busy = false; return; }
  let result = null;
  await fade(() => {}, true); result = await battle(b.ids);
  if (result === 'win') { if (b.foe !== undefined) g.run.foes[b.foe].alive = false; if (b.guard) g.floor.special = true; }
  if (result === 'lose') { const l = S.loseRun(g); store(); await notice([h('p', { text: '隊は全滅し、救助されて町へ戻りました。' }), h('p', { class: 'bad', text: `今回の獲得品（${l.gold}G、装備${l.gear}点、素材${l.mats}個）は、すべて失われました。` }), h('p', { class: 'sub', text: '経験値と地図の記録は、失われません。' })], { title: '全滅' }); fade(() => app.go.town(2)); return; }
  if (result === 'flee' && b.foe !== undefined) retreat(b.foe);
  store(); fade(() => explore());
}
/** 強敵から逃走した場合は、接触を避けられる位置まで強敵を離す */
function retreat(i) { const f = app.g.run.foes[i]; f.at = (f.at + 12) % 34; }

function bigMap() {
  if (busy) return; const c = h('canvas', { width: 588, height: 560, class: 'px', style: 'width:588px;height:560px' }), x = c.getContext('2d'); x.fillStyle = '#0a211b'; x.fillRect(0, 0, 588, 560); drawMap(x, app.g, 0, 0, 28);
  const L = (k, t) => h('div', { class: 'row' }, h('span', { style: `width:22px;height:22px;background:${k};border:2px solid #17121f` }), t), end = () => close();
  open(h('div', { class: 'win', style: 'left:180px;right:180px;top:50px;bottom:50px' }, h('div', { class: 'row', style: 'align-items:stretch;gap:24px;flex:1' }, c, h('div', { class: 'list grow' }, h('h2', { text: FLOORS[app.g.run.floor].name }), h('p', { class: 'gold', text: `踏破率 ${S.mapRate(app.g)}%` }), L('#ffffff', '入口'), L('#1b2a5a', '下り階段'), L('#f2c65c', '宝箱'), L('#f08ab4', '採取場所'), L('#4fd0e8', '泉'), L('#c98f5a', '扉'), L('#ff5a3c', '強敵'), h('p', { class: 'sub', style: 'margin-top:8px', text: '歩いた場所は、自動的に記録されます。' }), h('div', { style: 'margin-top:auto' }, btn('閉じる', end))))), { back: end, keys: (e) => { if (e.code === 'KeyM' || e.code === 'PadY') { end(); return true; } return false; } });
}
function camp() {
  if (busy) return; const g = app.g, sub = (fn) => () => { fn(); }, end = () => { close(); hud(); }, P = S.party(g), act = Object.keys(g.quests).filter((k) => g.quests[k].state === 'active'), l = g.run.loot;
  open(h('div', { class: 'win', style: 'left:300px;width:680px;top:70px;gap:12px' }, h('h2', { text: '探索メニュー' }), h('div', { class: 'cols', style: 'grid-template-columns:270px 1fr' }, h('div', { class: 'list' }, btn('道具・回復', sub(() => itemSheet(() => { g.bag.bell--; close(); home(); }))), btn('装備', sub(() => equipSheet(P))), btn('スキル', sub(() => skillSheet(P, true))), btn('地図', bigMap), btn('操作説明', help), btn('中断する', () => { store(); fade(() => app.go.title()); }), btn('探索に戻る', end)),
    h('div', { class: 'box' }, h('p', { text: '今回の獲得品' }), h('p', { class: 'sub', text: `${l.gold}G　装備${l.gear.length}点　素材${Object.values(l.mats).reduce((a, b) => a + b, 0)}個` }), h('p', { style: 'margin-top:8px', text: '受注中の依頼' }), act.length ? act.map((k) => h('p', { class: 'sub', text: `・${QUESTS[k].name}　${S.questProgress(g, k)}/${QUESTS[k].need}${QUESTS[k].kind === 'map' ? '%' : ''}` })) : h('p', { class: 'sub', text: 'ありません。' })))), { back: end, keys: (e) => { if (e.code !== 'PadX') return false; end(); return true; } });
}
