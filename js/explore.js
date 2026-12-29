// 迷宮の探索画面
import { app, store } from './app.js';
import { h, btn, coins, bar, key, sec, scene, open, close, toast, notice, ask, choose, fade, depth } from './ui.js';
import { icon, slot } from './icons.js';
import { renderView, prepareView, easeView, drawMap, MARK } from './view3d.js';
import * as D from './dungeon.js';
import * as S from './state.js';
import { FLOORS, ENEMIES, QUESTS } from './data.js';
import { partyStrip, lootCard } from './panels.js';
import { openMenu } from './menu.js';
import { battle } from './fight.js';
import { se, orElse, lootSound } from './sound.js';
import { bgm, battleTrack, fieldMusic } from './music.js';

let cam = null, busy = false, anim = null, ui = null, dirty = true, last = -1, slow = 0;
/** 移動中に、描画の間隔が長い状態（1秒に25回未満）が続いた場合は、迷宮の細かさを下げる */
function pace(gap) { if (gap > 400) return; slow = gap > 40 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45) { slow = -Infinity; easeView(); } }
const angle = (d) => d * Math.PI / 2;

/** 探索画面を表示する。迷宮の部品の準備が済むと完了する */
export function explore(first = false) {
  const g = app.g, r = g.run, f = FLOORS[r.floor]; fieldMusic(r.floor, first);
  D.reveal(g); store(); cam = { x: r.x, y: r.y, a: angle(r.dir) }; busy = false; anim = null; dirty = true;
  app.draw = (x, t) => {
    if (!g.run) return; // 帰還または全滅の直後。画面が切り替わるまで、直前の描画を保つ
    if (anim) { const k = Math.min(1, (t - anim.t) / anim.ms), e = anim.steady ? k : k * (2 - k); cam.x = anim.a.x + (anim.b.x - anim.a.x) * e; cam.y = anim.a.y + (anim.b.y - anim.a.y) * e; cam.a = anim.a.a + (anim.b.a - anim.a.a) * e; cam.z = anim.bob ? -Math.sin(k * Math.PI) * anim.bob : 0; cam.foes = anim.f0?.map((p, i) => ({ x: p.x + (anim.f1[i].x - p.x) * e, y: p.y + (anim.f1[i].y - p.y) * e })); dirty = true; if (k >= 1) { const d = anim.done; anim = null; cam.foes = null; cam.z = 0; d(); } }
    if (dirty || t - last > (depth() > 1 ? 150 : 30)) { if (anim) pace(t - last); if (renderView(x, g, cam, t)) dirty = false; last = t; }
  };
  const chart = h('canvas', { width: CHART[0] * 2, height: CHART[1] * 2, class: 'px', style: `width:${CHART[0]}px;height:${CHART[1]}px` }), mv = (t, fn, aria) => btn(t, fn, { class: 'pad', aria, se: null, skip: true });
  ui = { chart, log: h('div', { class: 'log', style: 'display:none' }), diary: h('ul', { class: 'journal' }), strip: h('div'), prompt: h('div'), chips: h('div', { class: 'chips' }), rate: h('span'), quests: h('div', { class: 'list', style: 'gap:7px' }), loot: h('div', { class: 'list', style: 'gap:6px' }), timer: 0 };
  scene(h('div', null,
    h('div', { class: 'crown' }, h('div', null, h('div', { class: 'sub', text: `${f.title}　推奨レベル ${f.advice}` }), h('div', { class: 'big', text: `地下${r.floor}階　${f.sub}` }), h('div', { class: 'rule' })), ui.chips),
    ui.log, ui.prompt,
    h('div', { class: 'deck' }, h('div', { class: 'main', style: 'grid-template-columns:352px minmax(0,1fr) 336px' },
      h('div', { class: 'pane' }, h('div', { class: 'sec' }, '地図', h('span', { class: 'r row', style: 'gap:8px' }, ui.rate, key('M', 'Y'))), h('div', { class: 'chart', onclick: () => orElse('open', bigMap) }, chart)),
      h('div', { class: 'pane' }, sec('探索の記録'), ui.diary, sec('受注中の依頼'), ui.quests),
      h('div', { class: 'pane' }, sec('今回の獲得品'), ui.loot, h('div', { class: 'pad', style: 'margin-top:auto' }, mv(icon('m_turnl', 1), () => rotate(-1), '左を向く'), mv(icon('m_fwd', 1), () => walk(0), '前へ進む'), mv(icon('m_turnr', 1), () => rotate(1), '右を向く'), mv(icon('m_lft', 1), () => walk(3), '左へ平行移動する'), mv(icon('m_bwd', 1), () => walk(2), '後ろへ下がる'), mv(icon('m_rgt', 1), () => walk(1), '右へ平行移動する')),
        h('div', { class: 'row', style: 'gap:6px' }, btn([icon('m_map', 1), '地図'], bigMap, { class: 'pad wide', style: 'flex:1', skip: true }), btn([icon('m_bag', 1), 'メニュー', key('Esc', '＋')], camp, { class: 'pad wide', style: 'flex:1.6', skip: true })))), ui.strip)), { back: camp, keys, hold: true });
  hud(); if (first) say(`地下${r.floor}階「${f.sub}」に到着しました。`); else record(); return prepareView(f.area);
}
/** 情報欄に表示する地図の大きさ */
const CHART = [340, 240];
/** 探索の記録。直近の出来事を、新しいものから順に表示する */
let diary = [];
const record = () => ui.diary.replaceChildren(...diary.slice(-6).reverse().map((t) => h('li', { text: t })));
const KEYS = { ArrowUp: () => walk(0), KeyW: () => walk(0), ArrowDown: () => walk(2), KeyS: () => walk(2), ArrowLeft: () => rotate(-1), KeyA: () => rotate(-1), ArrowRight: () => rotate(1), KeyD: () => rotate(1), KeyQ: () => walk(3), KeyE: () => walk(1), KeyM: () => bigMap(), PadX: () => camp(), PadY: () => bigMap(), Enter: (e) => !e.repeat && act(), KeyZ: (e) => !e.repeat && act(), Space: (e) => !e.repeat && act() };
function keys(e) { if (depth() > 1) return false; const f = KEYS[e.code]; if (!f) return false; if (!busy) f(e); return true; }

const ICON = { chest: 'm_chest', special: 'm_chest', spring: 'tonic', exit: 'm_leave', up: 'm_stairs', stairs: 'm_stairs', door: 'm_leave', gap: 'mossfur', lamp: 'soulember', seal: 'm_leave', guard: 'relic', echo: 'amberheart', lever: 'relicring' }, GATHER = { g: 'herb', l: 'lotus', m: 'moonstone', r: 'reed', k: 'ore', h: 'goldfruit' };
/** 敵と遭遇する危険度。[上限, 表示名, 色] */
const RISK = [[35, '安全', '#5fb4f0'], [65, '注意', '#8fdc6a'], [82, '警戒', '#ffd152'], [Infinity, '危険', '#ff5a3c']];
function hud() {
  const g = app.g, r = g.run; if (!r) return; const { map } = FLOORS[r.floor], w = map[0].length, n = map.length, [cw, ch] = CHART.map((v) => v * 2), s = Math.floor(Math.min(cw / w, ch / n));
  const x = ui.chart.getContext('2d'); x.clearRect(0, 0, cw, ch); drawMap(x, g, Math.floor((cw - w * s) / 2), Math.floor((ch - n * s) / 2), s);
  const [, risk, c] = RISK.find(([v]) => r.danger < v), chip = (...l) => h('div', null, l);
  ui.chips.replaceChildren(chip(h('span', { class: 'needle', style: `rotate:${r.dir * 90}deg` }), `${'北東南西'[r.dir]}向き`), chip(h('span', { class: 'danger', style: `--c:${c}` }), risk), r.scent ? chip(icon(r.scent.id, 1), `残り${r.scent.left}歩`) : chip(`${g.day}日目`), chip(coins(g.gold)));
  ui.rate.textContent = `踏破率 ${S.mapRate(g, r.floor)}%`;
  const jobs = Object.keys(g.quests).filter((k) => g.quests[k].state === 'active'), l = r.loot, mats = Object.entries(l.mats);
  ui.quests.replaceChildren(...(jobs.length ? jobs.slice(0, 3).map((k) => { const q = QUESTS[k], v = S.questProgress(g, k), u = q.kind === 'map' ? '%' : ''; return h('div', { style: 'padding:0 6px' }, h('div', { class: 'row sp', style: 'font-size:17px;line-height:1.5' }, q.name, h('span', { class: v >= q.need ? 'gold' : 'sub', style: 'font-size:16px', text: v >= q.need ? '報告可' : `${v}/${q.need}${u}` })), bar(v, q.need, 'exp')); }) : [h('p', { class: 'sub', style: 'padding:0 6px', text: '受注中の依頼はありません。' })]));
  ui.loot.replaceChildren(h('div', { class: 'row sp', style: 'padding:0 6px' }, coins(l.gold), h('span', { class: 'row', style: 'gap:6px' }, icon('m_equip', 1), `装備 ${l.gear.length}点`)), h('div', { class: 'row', style: 'gap:6px;padding:0 6px;height:42px;overflow:hidden' }, mats.length ? mats.slice(-6).map(([k, v]) => slot(k, { z: 1, color: '#a08850', count: v })) : h('span', { class: 'sub', text: '素材はありません。' }), mats.length > 6 && h('span', { class: 'sub', text: `ほか${mats.length - 6}種` })));
  const f = D.facing(g); ui.prompt.replaceChildren(...(f && !busy ? [btn([icon(ICON[f.kind] || GATHER[D.cellAt(g, f.x, f.y)], 1), f.label, key('Enter', 'A')], () => act(), { class: 'prompt' })] : []));
  ui.strip.replaceChildren(partyStrip()); dirty = true;
}
function say(text) { diary.push(text); if (diary.length > 30) diary.shift(); record(); ui.log.textContent = text; ui.log.style.display = ''; clearTimeout(ui.timer); const l = ui.log; ui.timer = setTimeout(() => { l.style.display = 'none'; }, 3600); }
const foes = () => app.g.run.foes.map((_, i) => D.foePos(app.g, i));
function tween(b, ms, f0, steady = false, bob = 0) { return new Promise((done) => { anim = { t: performance.now(), ms, steady, bob, a: { x: cam.x, y: cam.y, a: cam.a }, b, f0, f1: foes(), done }; }); }

async function rotate(d) { if (busy) return; busy = true; se('turn'); D.turn(app.g, d); await tween({ x: cam.x, y: cam.y, a: cam.a + d * Math.PI / 2 }, 170); cam.a = angle(app.g.run.dir); busy = false; hud(); store(); }
async function walk(side) {
  if (busy) return; busy = true;
  const g = app.g, r = g.run, from = { x: r.x, y: r.y }, [dx, dy] = D.DIRS[(r.dir + side) % 4], next = D.cellAt(g, r.x + dx, r.y + dy), f0 = foes(), res = D.step(g, side, app.rng), far = res.door || res.hop ? 2 : 1, first = { x: from.x + dx * far, y: from.y + dy * far }, a = cam.a;
  if (res.moved) { if (res.door) se(next === 'D' ? 'slab' : 'bush'); else if (res.hop) { se('leap'); se('collapse', { delay: .26, v: .5 }); } else if (next === '=') se('levitate', { v: .7, rate: 1.3 }); else se(next in D.FLOW ? 'splash' : next === '.' || next === '*' ? 'grass' : 'stone', { delay: .06, x: r.steps % 2 ? 140 : 180 }); } else if (res.opened) se('bush'); else if (!res.battle) se('bump');
  if (res.moved) {
    if (res.door) await fade(() => { cam.x = first.x; cam.y = first.y; dirty = true; hud(); }); else await tween({ ...first, a }, res.hop ? 300 : 190, res.flow ? undefined : f0, false, res.hop ? -.16 : .014);
    for (const [i, p] of (res.flow || []).entries()) { if (i % 3 === 1 && !res.slide) se('splash', { v: .5, rate: 1.1 }); await tween({ ...p, a }, res.slide ? 80 : 105, undefined, true); }
    if (res.fall) { se('quake'); se('rock', { delay: .15 }); await tween({ x: cam.x, y: cam.y, a: a + .06 }, 90); await tween({ x: cam.x, y: cam.y, a: a - .06 }, 90); return travel(r.floor + 1, res.fall); }
    if (res.thorn !== undefined) { se('sting'); flash('#d8304c', .3); }
    if (res.warp) { se('warp'); await fade(() => { cam.x = r.x; cam.y = r.y; dirty = true; hud(); }); }
  } else if (res.bump && !res.text && !res.battle) { const o = { x: cam.x, y: cam.y }; await tween({ x: o.x + dx * .1, y: o.y + dy * .1, a }, 60); await tween({ ...o, a }, 70); }
  busy = false; hud(); if (res.text) say(res.text); else if (res.faded) say(`${res.faded}の効果が切れました。`); else if (res.thorn) say('茨が、メンバーの足を傷つけました。'); store();
  if (res.stare) { se('stare'); say(`${ENEMIES[res.battle.ids[0]].name}に発見されました。`); }
  if (res.battle) return meet(res.battle);
  warn();
}
/** 画面を短く色付ける */
function flash(color, v) { const e = h('div', { 'aria-hidden': 'true', style: `position:absolute;inset:0;background:${color};opacity:${v};pointer-events:none;transition:opacity .35s` }); ui.log.before(e); requestAnimationFrame(() => { e.style.opacity = 0; }); setTimeout(() => e.remove(), 400); }
/** 強敵が近い場合に知らせる。文面は、強敵の動き方に応じて変える */
let warned = false;
const NEAR = {
  gaze: (n) => `${n}が、周囲を見張っています。光る床に入ると、戦闘になります。`, dash: (n) => `${n}が、正面の通路を見張っています。光る床に入ると、突進してきます。`,
  shy: () => '何者かの気配がします。視界の外にいる間に、近づいてくるようです。', post: (n) => `${n}が、通路を塞いでいます。`, float: () => '大きな羽ばたきが聞こえます。強敵が近くにいます。', walk: () => '重い足音が聞こえます。強敵が近くにいます。',
};
const FOUND = { dash: (n) => `${n}が、こちらに気付きました。突進してきます。`, shy: (n) => `${n}が、忍び寄っています。`, hunt: (n) => `${n}が、こちらに気付きました。追ってきます。` };
function warn() {
  const g = app.g, r = g.run, defs = FLOORS[r.floor].foes, way = (d, l) => l.find((k) => d[k]), at = r.foes.findIndex((f) => f.alive && f.roused), prey = at >= 0;
  if (prey) { se('growl', { rate: .7, v: 1.4 }); say(FOUND[way(defs[at], ['dash', 'shy']) || 'hunt'](ENEMIES[defs[at].enemy].name)); }
  const i = r.foes.findIndex((f, k) => { if (!f.alive) return false; const p = D.foePos(g, k); return Math.abs(p.x - r.x) + Math.abs(p.y - r.y) <= 4; });
  if (i >= 0 && !warned && !prey) { const d = defs[i], e = ENEMIES[d.enemy], kind = way(d, ['gaze', 'dash', 'shy', 'post']) || (e.float ? 'float' : 'walk'); se(d.gaze || d.dash ? 'stare' : e.float ? 'wings' : 'steps'); say(NEAR[kind](e.name)); } warned = i >= 0;
}

async function act() {
  if (busy) return; const g = app.g, kind = D.facing(g)?.kind, res = D.interact(g, app.rng); if (!res) return;
  if (res.step) return walk(0);
  if (res.exit) { se('ok'); if (await ask('獲得品を保持したまま、町へ戻りますか？', '町へ戻る', '探索を続ける', null)) { se('depart'); home(); } return; }
  if (res.up) { se('ok'); const to = await choose('上り階段です。町へ戻ることもできます。', [['探索を続ける', null, { icon: 'm_prev', c: '#6c84a8', se: 'back' }], [`地下${res.up}階へ上がる`, 'up', { icon: 'm_stairs', c: '#4c78c0', se: null }], ['獲得品を保持したまま、町へ戻る', 'home', { icon: 'm_leave', c: '#4fa060', se: null }]]); if (to) se('depart'); if (to === 'home') home(); else if (to) travel(res.up); return; }
  if (res.down) { if (res.first) { se('clear'); await notice(`地下${g.run.floor}階の踏破を記録しました。次回からは、地下${res.down}階から探索を開始できます。`, { title: `地下${g.run.floor}階　踏破`, pic: 'm_stairs' }); } se('depart'); return travel(res.down); }
  hud(); store();
  if (kind === 'chest' || kind === 'special') { se('chest'); busy = true; await new Promise((ok) => setTimeout(ok, 420)); busy = false; se(res.gear.length ? lootSound(res.gear[0]) : 'item'); } // 蓋が開いてから、中身を表示する
  else if (res.lamp) { se('kindle'); flash('#ffb648', .3); if (res.unsealed) se('slab', { delay: .7 }); } else if (res.lever) { se('lock'); se('slab', { delay: .35 }); flash(S.floorState(g).flip ? '#ffc850' : '#5fb0ff', .25); } else if (!res.battle) se(kind === 'gather' ? 'pluck' : kind === 'spring' ? 'spring' : kind === 'seal' ? 'bump' : res.first ? 'clear' : 'ok');
  if (res.text && !res.first) say(res.text);
  if (res.gear?.length) await notice(res.gear.map(lootCard), { title: '装備を獲得しました', pic: 'm_chest' });
  if (res.first) await notice(res.text, { title: `地下${g.run.floor}階　踏破`, pic: 'm_stairs' });
  if (res.battle) meet(res.battle);
}
/** 別の階へ移る。at は、床が崩れて落ちた場合の到着位置 */
function travel(n, at) { busy = true; const first = S.moveFloor(app.g, n, at), f = FLOORS[n]; store(); fade(() => { const done = explore(true); if (at) say(`床が崩れ、地下${n}階へ落ちました。`); if (first) setTimeout(() => arrive(f), 500); return done; }); }
/** 初めて到達した階の案内 */
export function arrive(f) { notice([h('p', { text: f.desc }), f.arrive && h('p', { class: 'gold', style: 'margin-top:10px', text: f.arrive }), h('p', { class: 'sub', style: 'margin-top:10px', text: `推奨レベル　${f.advice}` })], { title: `${f.name}「${f.sub}」`, pic: 'm_stairs' }); }
function home() { const g = app.g, l = g.run.loot; S.endRun(g); store(); fade(() => { app.go.town('gate'); toast(`町へ戻りました。今回の収入は${l.gold}G、装備${l.gear.length}点です。`); }); }

async function meet(b) {
  busy = true; const g = app.g, foe = ENEMIES[b.ids[0]];
  const words = b.echo ? [`${FLOORS[g.run.floor].relic}に、力が残っています。もう一度、${foe.name}と戦いますか？`, '戦う'] : foe.lord ? [`この先に、${foe.name}がいます。戦闘からは逃走できません。挑みますか？`, '挑む'] : [`${foe.name}が行く手を阻んでいます。戦いますか？`, '戦う'];
  if (b.spot && !((se('stare'), await ask(...words, '引き返す', null)))) { busy = false; return; }
  let result = null, first = false;
  se(foe.boss ? 'menace' : 'encounter'); bgm(battleTrack(b.ids, g.run.floor), { fade: .25 }); await fade(() => {}, true); result = await battle(b.ids);
  if (result === 'win') { if (b.foe !== undefined) g.run.foes[b.foe].alive = false; if (b.spot) first = D.beat(g, b.spot); }
  if (result === 'lose') { se('lose'); bgm(null, { fade: 1 }); const l = S.loseRun(g); store(); await notice([h('p', { text: 'メンバーは全滅し、救助されて町へ戻りました。' }), h('p', { class: 'bad', text: `今回の獲得品（${l.gold}G、装備${l.gear}点、素材${l.mats}個）は、すべて失われました。` }), h('p', { class: 'sub', text: '経験値と地図の記録は、失われません。' })], { title: '全滅' }); fade(() => app.go.town('inn')); return; }
  if (result === 'flee' && b.foe !== undefined) D.retreat(g, b.foe);
  store(); fade(() => { const done = explore(); if (first && foe.lord) setTimeout(() => { se('clear'); notice([h('p', { text: `${FLOORS[g.run.floor].title}の主、${foe.name}を討伐しました。奥の扉が開いています。` }), h('p', { class: 'sub', style: 'margin-top:10px', text: `次回以降の探索では、${FLOORS[g.run.floor].relic}に触れると、再び戦うことができます。` })], { title: `${foe.name}　討伐`, pic: foe.loot }); }, 500); return done; });
}

/** 地図の凡例。その階にあるものだけを表示する */
const LEGEND = [['<', () => (app.g.run.floor === 1 ? '入口' : '上り階段')], ['>', '下り階段'], ['cC', '宝箱'], ['glmrkh', '採取場所'], ['f', '泉'], ['D', '扉'], ['→←↓↑', '水流'], ['~', '深い水'], ['▲▶▼◀', '段差（矢印の向きへ飛び降りる）'], ['=', '滑る床'], ['!', '崩れる床'], ['T', '通れない障害物'], ['V', '仕掛けの台座'], ['a', '青の扉'], ['b', '金の扉'], ['*', '茨'], ['123456789', '転移の陣'], ['L', '灯籠'], ['S', '封印の扉'], ['B', '領域の主']];
function bigMap() {
  if (busy) return; se('open'); const r = app.g.run, f = FLOORS[r.floor], w = f.map[0].length, H = f.map.length, s = Math.floor(Math.min(1060 / w, 860 / H)), c = h('canvas', { width: w * s, height: H * s, class: 'px', style: `width:${w * s}px;height:${H * s}px` }); drawMap(c.getContext('2d'), app.g, 0, 0, s);
  const L = (k, t) => h('div', { class: 'row', style: 'font-size:19px;gap:10px' }, h('span', { style: `width:16px;height:16px;background:${k};box-shadow:0 0 0 1px #0a0d0b,0 0 0 2px #a58548` }), t), end = () => close(), all = f.map.join(''), has = (l) => [...l].find((k) => all.includes(k));
  open(h('div', { class: 'win', style: 'left:60px;width:1160px;top:50%;translate:0 -50%;gap:14px' }, h('div', { class: 'row sp' }, h('h2', { class: 'cap' }, icon('m_map'), `${f.name}「${f.sub}」`), h('span', { class: 'gold', text: `踏破率 ${S.mapRate(app.g, r.floor)}%` })), h('div', { class: 'chart', style: 'padding:16px;cursor:default' }, c),
    h('div', { style: 'display:grid;grid-template-columns:repeat(6,auto);gap:8px 20px;justify-content:start' }, LEGEND.filter(([l]) => has(l)).map(([l, t]) => L(MARK[has(l)] || MARK[l[0]], typeof t === 'function' ? t() : t)), L(MARK.foe, '強敵'), f.foes.some((d) => d.gaze || d.dash) && L(MARK.stare, '強敵が見張る床')),
    h('div', { class: 'row sp' }, h('p', { class: 'sub', text: `歩いた場所は、自動的に記録されます。${has('123456789') ? '転移の陣は、同じ色の陣へつながっています。' : ''}${has(':') ? '闇に覆われた区画は、記録されません。' : ''}${has('V') ? '台座を操作すると、青の扉と金の扉の開閉が入れ替わります。' : ''}` }), btn(['戻る', key('Esc', 'B')], end, { class: 'tab', se: 'back' }))), { back: end, keys: (e) => { if (e.code === 'KeyM' || e.code === 'PadY') { end(); se('back'); return true; } return false; } });
}
function camp() {
  if (busy) return false; const g = app.g;
  openMenu({ list: S.party(g), field: true, onclose: hud, home: () => { se('bell'); g.bag.bell--; home(); } });
}
addEventListener('stagechange', () => { dirty = true; });
