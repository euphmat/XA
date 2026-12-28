// 地図の検査：全階層の外周が閉じていること、必要な場所すべてに到達できること、仕掛けと強敵が想定どおりに動くこと
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, DEEPEST, ENEMIES, QUESTS, MATERIALS, ITEMS, GEAR } from '../js/data.js';
import { cellAt, isWall, isFloor, isOpen, DIRS, FLOW, foePos, foeAt, watched, step, reveal, facing, interact, beat, lampsLeft, wardenAt, retreat } from '../js/dungeon.js';
import * as S from '../js/state.js';
import { derive } from '../js/chars.js';
import { makeRng } from '../js/rng.js';

const all = Object.keys(FLOORS).map(Number), calm = { range: () => 0, int: (a) => a, chance: () => false, weighted: (l) => l[0][0] }; // calm は、敵と遭遇しない乱数
const start = (n = 1) => { const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); S.startRun(g, n); return g; };
const empty = (n) => { const g = start(n); g.run.foes.forEach((f) => { f.alive = false; }); return g; }; // 強敵がいない状態
const cells = (n, fn) => FLOORS[n].map.forEach((r, y) => [...r].forEach((c, x) => fn(c, x, y)));
const at = (g, x, y, dir) => { Object.assign(g.run, { x, y, dir }); return g; };

/** 実際の移動の処理を使用し、start から移動できる範囲を求める。戻り値は、場所ごとの移動先 */
function explore(g, from = FLOORS[g.run.floor].start) {
  const go = new Map(), q = [[from.x, from.y]];
  while (q.length) { const [x, y] = q.pop(), k = `${x},${y}`; if (go.has(k)) continue; const to = []; go.set(k, to); for (let d = 0; d < 4; d++) { let r = step(at(g, x, y, d), 0, calm); if (r.opened) r = step(g, 0, calm); if (r.moved) { to.push(`${g.run.x},${g.run.y}`); q.push([g.run.x, g.run.y]); } } }
  return go;
}
/** 灯籠、番人、主を順に処理し、最終的に移動できる範囲を求める */
function clear(g) {
  let go = explore(g);
  for (let changed = true; changed;) {
    changed = false;
    for (const k of go.keys()) { const [x, y] = k.split(',').map(Number); for (let d = 0; d < 4; d++) { const f = facing(at(g, x, y, d)); if (f?.kind === 'lamp') { interact(g, calm); changed = true; } if (f?.kind === 'guard') { beat(g, [f.x, f.y]); changed = true; } } }
    if (changed) go = explore(g);
  }
  return go;
}
/** すべての場所から goal へ戻れることを確認する */
function noTrap(go, goal, name) {
  const back = new Map(); for (const [a, l] of go) for (const b of l) back.set(b, [...(back.get(b) || []), a]);
  const ok = new Set([goal]), q = [goal]; while (q.length) for (const p of back.get(q.pop()) || []) if (!ok.has(p)) { ok.add(p); q.push(p); }
  for (const k of go.keys()) assert.ok(ok.has(k), `${name}：(${k}) から戻れない`);
}

test('全階層の外周は、階段を除いて壁で閉じている', () => {
  assert.equal(DEEPEST, 5);
  for (const n of all) { const { map } = FLOORS[n], w = map[0].length, h = map.length; map.forEach((r, y) => assert.equal(r.length, w, `地下${n}階 ${y}行目の幅`)); cells(n, (c, x, y) => { if (y === 0 || x === 0 || y === h - 1 || x === w - 1) assert.ok('#%<>'.includes(c), `地下${n}階 (${x},${y}) = ${c}`); }); }
});

test('全階層で、すべての場所へ到達でき、どこからでも上り口へ戻れる', () => {
  for (const n of all) {
    const g = empty(n), { start: s, back } = FLOORS[n], home = `${s.x},${s.y}`; noTrap(explore(g), home, `地下${n}階（攻略前）`); const go = clear(g); noTrap(go, home, `地下${n}階（攻略後）`);
    cells(n, (c, x, y) => { if (c in FLOW || '#%~'.includes(c)) return; assert.ok(go.has(`${x},${y}`) || DIRS.some(([a, b]) => go.has(`${x + a},${y + b}`)), `地下${n}階：到達不可 (${x},${y}) = ${c}`); if (/[.,*1-9]/.test(c)) assert.ok(go.has(`${x},${y}`) || /[1-9]/.test(c), `地下${n}階：歩けない床 (${x},${y})`); });
    assert.ok(go.has(`${back.x},${back.y}`), `地下${n}階：戻る位置`); assert.equal(S.mapRate(g, n), 100, `地下${n}階の踏破率`);
    for (const [p, key] of [[s, '<'], [back, '>']]) { let seen = 0; for (let d = 0; d < 4; d++) { const [a, b] = DIRS[d]; if (FLOORS[n].map[p.y + b][p.x + a] === key) seen++; } assert.equal(seen, 1, `地下${n}階：階段の隣ではない ${key}`); }
  }
});

test('次の階への階段は、番人や強敵を倒さなくても到達できる。5階だけは、主の討伐が必要', () => {
  for (const n of all) { const g = empty(n), { back } = FLOORS[n], has = explore(g).has(`${back.x},${back.y}`); assert.equal(has, n < 5, `地下${n}階`); }
});

test('巡回する強敵の経路は、壁を通らず隣接して続く', () => {
  for (const n of all) FLOORS[n].foes.forEach((d, k) => {
    const g = start(n); if (!d.route) { const p = foePos(g, k); assert.ok(isFloor(cellAt(g, p.x, p.y)), `地下${n}階 強敵${k}`); return; }
    const pts = []; for (let i = 0; i < 80; i++) { g.run.foes[k].at = i; pts.push(foePos(g, k)); }
    pts.forEach((p, i) => { const c = cellAt(g, p.x, p.y); assert.ok(isFloor(c) || (d.enemy === 'croc' && c === '~'), `地下${n}階：通れない場所 (${p.x},${p.y}) = ${c}`); if (i) assert.equal(Math.abs(p.x - pts[i - 1].x) + Math.abs(p.y - pts[i - 1].y), 1, `経路が不連続 ${i}`); });
  });
});

test('全階層で、無作為に6千歩進んでも、壁に入らず、処理も停止しない', () => {
  for (const n of all) {
    const g = start(n), rng = makeRng(7 + n); reveal(g); let fights = 0, strong = 0;
    for (let i = 0; i < 6000; i++) { const r = step(g, rng.int(0, 3), rng); assert.ok(!isWall(cellAt(g, g.run.x, g.run.y)) && isFloor(cellAt(g, g.run.x, g.run.y)), `地下${n}階 (${g.run.x},${g.run.y})`); for (const c of S.party(g)) c.hp = derive(c).hp; if (r.battle) { if (r.battle.foe !== undefined) { strong++; retreat(g, r.battle.foe); } else fights++; r.battle.ids.forEach((id) => assert.ok(ENEMIES[id], id)); } }
    assert.ok(fights > 60, `地下${n}階：遭遇 ${fights}回`); assert.ok(strong > 0, `地下${n}階：強敵と接触しない`); assert.ok(S.mapRate(g, n) > 25, `地下${n}階：踏破率 ${S.mapRate(g, n)}`);
  }
});

test('水流に乗ると、岸に着くまで流される', () => { const g = empty(2); at(g, 4, 3, 1); const r = step(g, 0, calm); assert.ok(r.flow.length > 5); assert.ok(!(cellAt(g, g.run.x, g.run.y) in FLOW)); assert.equal(g.run.y, 3); assert.ok(g.run.x > 15); });

test('転移の陣は、同じ紋様の陣へ往復できる', () => {
  for (const n of [4, 5]) { const by = {}; cells(n, (c, x, y) => { if (/[1-9]/.test(c)) (by[c] ||= []).push([x, y]); });
    for (const c in by) { assert.equal(by[c].length, 2, `地下${n}階 陣${c}`); by[c].forEach(([x, y], i) => { const g = empty(n), d = DIRS.findIndex(([a, b]) => ',.'.includes(FLOORS[n].map[y - b][x - a])), [a, b] = DIRS[d]; at(g, x - a, y - b, d); assert.ok(step(g, 0, calm).warp); assert.deepEqual([g.run.x, g.run.y], by[c][1 - i]); }); } }
});

test('茨を通ると傷を負うが、戦闘不能にはならない', () => { const g = empty(3); let p; cells(3, (c, x, y) => { if (c === '*' && !p) p = [x, y]; }); const d = DIRS.findIndex(([a, b]) => FLOORS[3].map[p[1] - b][p[0] - a] === '.'), [a, b] = DIRS[d]; for (let i = 0; i < 60; i++) { at(g, p[0] - a, p[1] - b, d); assert.ok(step(g, 0, calm).thorn >= 0); } for (const c of S.party(g)) assert.equal(c.hp, 1); });

test('巨像は、正面の床だけを監視し、足を踏み入れると戦闘になる', () => {
  const g = start(4); let caught = 0; for (let t = 0; t < 8; t++) { for (const [k, i] of watched(g)) { const [x, y] = k.split(',').map(Number), p = foePos(g, i); assert.ok(x === p.x || y === p.y); assert.ok(isFloor(cellAt(g, x, y))); } g.run.foes.forEach((f, i) => { f.look = ((f.look ?? FLOORS[4].foes[i].look) + 1) % 4; }); }
  for (const [k, i] of watched(g)) { const [x, y] = k.split(',').map(Number); for (let d = 0; d < 4; d++) { const [a, b] = DIRS[d]; if (!isFloor(cellAt(g, x - a, y - b)) || foeAt(g, x - a, y - b) >= 0) continue; const h = structuredClone(g); at(h, x - a, y - b, d); const r = step(h, 0, calm); assert.equal(r.battle?.foe, i); caught++; } } assert.ok(caught > 0);
});

test('紅葉熊は、近づくと追跡し、茨の床には入らない。離れると巣へ戻る', () => {
  const g = start(3), rng = makeRng(5); let roused = 0, hit = 0; at(g, 8, 12, 0);
  for (let i = 0; i < 4000; i++) { const r = step(g, rng.int(0, 3), calm), p = foePos(g, 0); assert.ok('.,'.includes(cellAt(g, p.x, p.y)), `熊の位置 (${p.x},${p.y})`); if (g.run.foes[0].roused) roused++; if (r.battle) { hit++; retreat(g, 0); } for (const c of S.party(g)) c.hp = derive(c).hp; } assert.ok(roused && hit);
  at(g, ...Object.values(FLOORS[3].start)); for (let i = 0; i < 60; i++) { at(g, i % 2 ? 2 : 1, 1, i % 2 ? 3 : 1); step(g, 0, calm); } const [x, y] = FLOORS[3].foes[0].hunt; assert.deepEqual(foePos(g, 0), { x, y });
});

test('3つの灯籠をともすと封印が解け、主を倒すと奥の扉が開く。主とは再戦できる', () => {
  const g = empty(5); assert.equal(lampsLeft(g), 3); let boss; cells(5, (c, x, y) => { if (c === 'B') boss = [x, y]; }); assert.ok(![...explore(g).keys()].includes(`${boss[0]},${boss[1] + 1}`)); clear(g); assert.equal(lampsLeft(g), 0);
  const h = empty(5); cells(5, (c, x, y) => { if (c === 'L') S.floorState(h).lit[`${x},${y}`] = 1; if (c === 'S') S.floorState(h).open[`${x},${y}`] = 1; }); at(h, boss[0], boss[1] + 1, 0); assert.equal(wardenAt(h, ...boss), 'dragon'); assert.equal(facing(h).kind, 'guard'); assert.deepEqual(step(h, 0, calm).battle.ids, ['dragon']);
  assert.ok(beat(h, boss)); cells(5, (c, x, y) => { if (c === 'H') assert.ok(isOpen(h, x, y)); }); S.endRun(h); S.startRun(h, 5); at(h, boss[0], boss[1] + 1, 0); assert.equal(facing(h).kind, 'echo'); assert.ok(interact(h, calm).battle.echo); assert.ok(!beat(h, boss));
});

test('階段で移動すると、獲得品と各階の強敵の状態を引き継ぐ', () => {
  const g = start(1); g.run.foes[0].alive = false; S.gainLoot(g, { gold: 10 }); assert.equal(S.moveFloor(g, 2), true); assert.equal(g.depth, 2); assert.equal(S.moveFloor(g, 1), false); assert.equal(g.run.foes[0].alive, false); assert.deepEqual([g.run.x, g.run.y], [FLOORS[1].back.x, FLOORS[1].back.y]); assert.equal(g.run.loot.gold, 10); assert.equal(S.moveFloor(g, 2), false);
});

test('データの参照先がすべて存在する', () => {
  for (const d of [...Object.values(ITEMS), ...Object.values(GEAR)]) for (const m of Object.keys(d.unlock || {})) assert.ok(MATERIALS[m], m);
  for (const q of Object.values(QUESTS)) { if (q.mat) assert.ok(MATERIALS[q.mat]); if (q.enemy) assert.ok(ENEMIES[q.enemy]); if (q.floor) assert.ok(FLOORS[q.floor]); for (const k of Object.keys(q.items || {})) assert.ok(ITEMS[k], k); }
  for (const e of Object.values(ENEMIES)) for (const [m] of e.mats) assert.ok(MATERIALS[m], m);
  const met = new Set(all.flatMap((n) => [...FLOORS[n].groups.flatMap((o) => o.list[0]), ...FLOORS[n].foes.map((f) => f.enemy), FLOORS[n].guard, FLOORS[n].boss])); for (const id in ENEMIES) assert.ok(met.has(id), `出現しない敵: ${id}`);
});
