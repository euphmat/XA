// 地図の検査：全階層の外周が閉じていること、必要な場所すべてに到達できること、仕掛けと強敵が想定どおりに動くこと
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, DEEPEST, ENEMIES, QUESTS, MATERIALS, ITEMS, GEAR } from '../js/data.js';
import { cellAt, isWall, isFloor, isOpen, DIRS, FLOW, LEDGE, GATHER, foePos, foeAt, lairOf, inView, watched, step, reveal, facing, interact, beat, lampsLeft, wardenAt, retreat } from '../js/dungeon.js';
import * as S from '../js/state.js';
import { derive } from '../js/chars.js';
import { makeRng } from '../js/rng.js';
import { calm, landings, party, survey } from './survey.js';

const all = Object.keys(FLOORS).map(Number), start = (n = 1) => { const g = party(); S.startRun(g, n); return g; };
const empty = (n) => { const g = start(n); g.run.foes.forEach((f) => { f.alive = false; }); return g; }; // 強敵がいない状態
const cells = (n, fn) => FLOORS[n].map.forEach((r, y) => [...r].forEach((c, x) => fn(c, x, y))), count = (n, c) => FLOORS[n].map.join('').split(c).length - 1;
const at = (g, x, y, dir) => { Object.assign(g.run, { x, y, dir }); return g; }, heal = (g) => { for (const c of S.party(g)) c.hp = derive(c).hp; };
/** 記号 c の隣にある、歩ける場所と、c への向き */
const beside = (n, c, on = '.,') => { const l = []; cells(n, (v, x, y) => { if (c.includes(v)) DIRS.forEach(([a, b], d) => { if (on.includes(FLOORS[n].map[y - b]?.[x - a] ?? '#')) l.push({ x: x - a, y: y - b, d, X: x, Y: y, c: v }); }); }); return l; };

test('領域は5階ごとに分かれ、階ごとに固有の強敵が、各領域の最終階に主がいる', () => {
  assert.equal(DEEPEST, 25); const seen = new Set();
  for (const n of all) {
    const f = FLOORS[n], own = f.foes.map((d) => d.enemy); assert.equal(f.area, Math.ceil(n / 5)); assert.ok(own.length, `地下${n}階の強敵`); for (const id of new Set(own)) { assert.ok(!seen.has(id), `${id} が複数の階に出現`); seen.add(id); assert.ok(ENEMIES[id].boss && !ENEMIES[id].lord); } assert.equal(!!f.boss, n % 5 === 0, `地下${n}階の主`); if (f.boss) assert.ok(ENEMIES[f.boss].lord && f.relic);
    for (const k of ['sub', 'desc', 'advice']) assert.ok(f[k], `地下${n}階 ${k}`); if (n > 1) assert.ok(f.level > FLOORS[n - 1].level);
  }
});

test('全階層の外周は、階段を除いて壁で閉じている', () => {
  for (const n of all) { const { map } = FLOORS[n], w = map[0].length, h = map.length; map.forEach((r, y) => assert.equal(r.length, w, `地下${n}階 ${y}行目の幅`)); cells(n, (c, x, y) => { if (y === 0 || x === 0 || y === h - 1 || x === w - 1) assert.ok('#%<>'.includes(c), `地下${n}階 (${x},${y}) = ${c}`); }); }
});

test('全階層で、すべての場所へ到達でき、どこからでも上り口へ戻れる', () => {
  for (const n of all) {
    const f = FLOORS[n], first = survey(n, { from: landings(n), play: false }), { g, at: go, trap } = survey(n, { from: landings(n) }); assert.deepEqual(first.trap, [], `地下${n}階（攻略前）`); assert.deepEqual(trap, [], `地下${n}階（攻略後）`);
    const near = (x, y) => DIRS.some(([a, b]) => go.has(`${x + a},${y + b}`)); cells(n, (c, x, y) => { if (c in FLOW || '#%~T=!'.includes(c)) return; if ('.,*:'.includes(c)) assert.ok(go.has(`${x},${y}`), `地下${n}階：歩けない床 (${x},${y})`); else assert.ok(go.has(`${x},${y}`) || near(x, y), `地下${n}階：到達不可 (${x},${y}) = ${c}`); });
    assert.equal(S.mapRate(g, n), 100, `地下${n}階の踏破率`); for (const [p, key] of [[f.start, '<'], [f.back, '>']]) assert.equal(DIRS.filter(([a, b]) => f.map[p.y + b]?.[p.x + a] === key).length, 1, `地下${n}階：階段の隣ではない ${key}`);
  }
});

test('次の階への階段は、番人や強敵を倒さなくても到達できる。各領域の最終階だけは、主の討伐が必要', () => {
  for (const n of all) {
    const f = FLOORS[n], still = f.foes.filter((d) => d.post || d.gaze).map((d) => lairOf(d).join()), open = structuredClone(f.gaps), go = survey(n, { wall: still, play: !f.boss && !f.guard }); assert.equal(go.goal < Infinity, !f.boss, `地下${n}階`); assert.deepEqual(f.gaps, open);
  }
});

test('強敵の経路と巣は、通れる場所にある。巡回の経路は、隣接して続く', () => {
  for (const n of all) FLOORS[n].foes.forEach((d, k) => {
    const g = start(n), ok = (p) => { const c = cellAt(g, p.x, p.y); assert.ok('.,'.includes(c) || d.over?.includes(c), `地下${n}階：通れない場所 (${p.x},${p.y}) = ${c}`); }; if (!d.route) return ok(foePos(g, k));
    const pts = []; for (let i = 0; i < 90; i++) { g.run.foes[k].at = i; pts.push(foePos(g, k)); } pts.forEach((p, i) => { ok(p); if (i) assert.equal(Math.abs(p.x - pts[i - 1].x) + Math.abs(p.y - pts[i - 1].y), 1, `地下${n}階：経路が不連続 ${i}`); });
  });
});

test('全階層で、無作為に6千歩進んでも、壁に入らず、処理も停止しない', () => {
  for (const n of all) {
    const g = start(n), rng = makeRng(7 + n); reveal(g); let fights = 0, strong = 0;
    for (let i = 0; i < 6000; i++) {
      if (i % 300 === 299) { const l = beside(n, '#%~'), p = l[rng.int(0, l.length - 1)]; at(g, p.x, p.y, p.d); if (foeAt(g, p.x, p.y) >= 0) at(g, ...Object.values(FLOORS[n].start)); } if (facing(g)?.kind === 'lever' && rng.chance(.3)) interact(g, rng);
      const r = step(g, rng.int(0, 3), rng); assert.ok(isFloor(cellAt(g, g.run.x, g.run.y)), `地下${n}階 (${g.run.x},${g.run.y})`); if (r.fall) at(g, ...Object.values(FLOORS[n].start)); heal(g);
      if (r.battle) { if (r.battle.foe !== undefined) { strong++; retreat(g, r.battle.foe); } else fights++; r.battle.ids.forEach((id) => assert.ok(ENEMIES[id], id)); }
    }
    assert.ok(fights > 60, `地下${n}階：遭遇 ${fights}回`); if (!FLOORS[n].foes.every((d) => d.post)) assert.ok(strong > 0, `地下${n}階：強敵と接触しない`); assert.ok(S.mapRate(g, n) > 25, `地下${n}階：踏破率 ${S.mapRate(g, n)}`);
  }
});

test('水流に乗ると、岸に着くまで流される', () => { const g = empty(6); at(g, 4, 3, 1); const r = step(g, 0, calm); assert.ok(r.flow.length > 5); assert.ok(!(cellAt(g, g.run.x, g.run.y) in FLOW)); assert.equal(g.run.y, 3); assert.ok(g.run.x > 15); });

test('転移の陣は、同じ紋様の陣へ往復できる', () => {
  let pads = 0; for (const n of all) { const by = {}; cells(n, (c, x, y) => { if (/[1-9]/.test(c)) (by[c] ||= []).push([x, y]); });
    for (const c in by) { pads++; assert.equal(by[c].length, 2, `地下${n}階 陣${c}`); by[c].forEach(([x, y], i) => { const g = empty(n), d = DIRS.findIndex(([a, b]) => ',.'.includes(FLOORS[n].map[y - b][x - a])), [a, b] = DIRS[d]; at(g, x - a, y - b, d); assert.ok(step(g, 0, calm).warp); assert.deepEqual([g.run.x, g.run.y], by[c][1 - i]); }); } } assert.ok(pads > 6);
});

test('茨を通ると傷を負うが、戦闘不能にはならない', () => { const g = empty(11), p = beside(11, '*', '.')[0]; for (let i = 0; i < 60; i++) { at(g, p.x, p.y, p.d); assert.ok(step(g, 0, calm).thorn >= 0); } for (const c of S.party(g)) assert.equal(c.hp, 1); });

test('段差は、矢印の向きにだけ飛び降りることができる', () => {
  let n = 0; for (const f of all) for (const p of beside(f, '▲▶▼◀')) { const g = empty(f); at(g, p.x, p.y, p.d); const r = step(g, 0, calm); if (LEDGE[p.c] === p.d) { assert.ok(r.hop && r.moved, `地下${f}階 (${p.X},${p.Y})`); n++; } else assert.ok(r.bump && r.text, `地下${f}階 (${p.X},${p.Y}) 向き${p.d}`); } assert.ok(n > 6);
});

test('台座を操作すると、青と金の扉の開閉が入れ替わり、次の探索にも引き継がれる', () => {
  let used = 0; for (const n of all) { const p = beside(n, 'V', '.,=*')[0]; if (!p) continue; used++; const g = empty(n), gate = (c) => { let v = null; cells(n, (k, x, y) => { if (k === c) v = !isWall(cellAt(g, x, y)); }); return v; }; at(g, p.x, p.y, p.d);
    for (const flip of [1, 0, 1]) { assert.ok(interact(g, calm).lever); assert.equal(!!S.floorState(g).flip, !!flip); if (gate('a') !== null) assert.equal(gate('a'), !flip); if (gate('b') !== null) assert.equal(gate('b'), !!flip); } S.endRun(g); S.startRun(g, n); assert.ok(S.floorState(g).flip); } assert.ok(used >= 4);
});

test('鏡面の床では、壁に当たるか、普通の床に着くまで滑る', () => {
  let n = 0; for (const f of all) for (const p of beside(f, '=')) { const g = empty(f); at(g, p.x, p.y, p.d); const r = step(g, 0, calm), [a, b] = DIRS[p.d]; assert.ok(r.slide); n++; if (cellAt(g, g.run.x, g.run.y) === '=') assert.ok(!isFloor(cellAt(g, g.run.x + a, g.run.y + b)), `地下${f}階 (${g.run.x},${g.run.y})`); } assert.ok(n > 6);
});

test('崩れる床に乗ると、下の階の決められた場所へ落ちる', () => {
  let n = 0; for (const f of all) for (const p of beside(f, '!')) { const g = empty(f); at(g, p.x, p.y, p.d); const r = step(g, 0, calm); assert.ok(r.fall, `地下${f}階 (${p.X},${p.Y})`); S.moveFloor(g, f + 1, r.fall); assert.deepEqual([g.run.floor, g.run.x, g.run.y, g.run.dir], [f + 1, r.fall.x, r.fall.y, r.fall.dir]); assert.ok('.,'.includes(cellAt(g, g.run.x, g.run.y))); n++; } assert.ok(n > 4);
});

test('闇の床は、歩いても地図に記録されない', () => { let n = 0; for (const f of all) for (const p of beside(f, ':')) { const g = empty(f); at(g, p.x, p.y, p.d); step(g, 0, calm); n++; assert.ok(!S.floorState(g).seen[`${p.X},${p.Y}`]); } assert.ok(n > 3); });

test('採取場所では、その領域の素材を入手できる', () => {
  const got = new Set(); for (const n of all) for (const p of beside(n, 'glmrkh')) { const g = empty(n); at(g, p.x, p.y, p.d); const r = interact(g, calm), k = GATHER[p.c].list[0][0]; assert.ok(!g.mats[k], '確率が0の場合は入手しない'); at(g, p.x, p.y, p.d); g.run.used = {}; interact(g, { ...calm, chance: (v) => v > .2 }); assert.ok(g.mats[k] > 0, `${p.c}：${k}`); got.add(k); assert.ok(r.text); } assert.equal(got.size, 6);
});

/* ---- 強敵の動き ---- */
test('監視する強敵は、正面の床だけを見張り、足を踏み入れると戦闘になる', () => {
  for (const n of all.filter((k) => FLOORS[k].foes.some((d) => d.gaze))) {
    const g = start(n), { foes } = FLOORS[n]; let caught = 0;
    for (let t = 0; t < 4; t++) {
      for (const [k, i] of watched(g)) { const [x, y] = k.split(',').map(Number), p = foePos(g, i); assert.ok(x === p.x || y === p.y); assert.ok(isFloor(cellAt(g, x, y))); for (let d = 0; d < 4; d++) { const [a, b] = DIRS[d]; if (!'.,'.includes(cellAt(g, x - a, y - b)) || foeAt(g, x - a, y - b) >= 0) continue; const h = structuredClone(g); at(h, x - a, y - b, d); assert.equal(step(h, 0, calm).battle?.foe, i); caught++; } }
      g.run.foes.forEach((f, i) => { f.look = ((f.look ?? foes[i].look) + 1) % 4; });
    } assert.ok(caught > 0, `地下${n}階`);
  }
});

test('突進する強敵は、正面の直線に入った者へ向かって走り、逃れると直線の先で止まる', () => {
  for (const n of all.filter((k) => FLOORS[k].foes.some((d) => d.dash))) {
    const g = start(n), i = FLOORS[n].foes.findIndex((d) => d.dash), own = [...watched(g)].filter(([, v]) => v === i); assert.ok(own.length >= 3, `地下${n}階：見張る床 ${own.length}`); const [k] = own.at(-1), [x, y] = k.split(',').map(Number), d = [0, 1, 2, 3].find((v) => { const [a, b] = DIRS[v]; return isFloor(cellAt(g, x - a, y - b)); }), [a, b] = DIRS[d]; at(g, x - a, y - b, d);
    let r = step(g, 0, calm), hit = r.battle?.foe; assert.ok(g.run.foes[i].rush || hit === i, `地下${n}階：突進しない`); for (let t = 0; t < 8 && hit === undefined; t++) { const o = { x: g.run.x, y: g.run.y }; r = step(g, t % 2 ? 0 : 2, calm); if (o.x === g.run.x && o.y === g.run.y && !r.battle) at(g, x, y, d); hit = r.battle?.foe; } assert.equal(hit, i, `地下${n}階：直線に留まると接触する`); retreat(g, i); assert.deepEqual(foePos(g, i), { x: FLOORS[n].foes[i].dash[0], y: FLOORS[n].foes[i].dash[1] });
  }
});

test('忍び寄る強敵は、視界に入っている間は動かない', () => {
  for (const n of all.filter((k) => FLOORS[k].foes.some((d) => d.shy))) {
    const g = start(n), rng = makeRng(n), i = FLOORS[n].foes.findIndex((d) => d.shy); let still = 0, came = 0; g.run.foes.forEach((f, k) => { if (k !== i) f.alive = false; });
    for (let t = 0; t < 1500; t++) { if (t % 60 === 0) { const l = beside(n, '#%', '.,:').filter((p) => { const q = lairOf(FLOORS[n].foes[i]), m = Math.abs(p.x - q[0]) + Math.abs(p.y - q[1]); return m > 1 && m < 6; }), p = rng.pick(l); at(g, p.x, p.y, rng.int(0, 3)); retreat(g, i); g.run.foes[i].calm = 0; } const a = foePos(g, i), r = step(g, rng.int(0, 3), calm), b = foePos(g, i), moved = a.x !== b.x || a.y !== b.y; if (r.fall) at(g, ...Object.values(FLOORS[n].start)); if (r.moved && !r.warp && inView(g, a)) { assert.ok(!moved, `地下${n}階：視界の中で動いた`); still++; } else if (moved && g.run.foes[i].hot) came++; if (r.battle) retreat(g, i); heal(g); }
    assert.ok(still > 5 && came > 5, `地下${n}階：静止 ${still}、接近 ${came}`);
  }
});

test('紅葉熊は、近づくと追跡し、茨の床には入らない。離れると巣へ戻る', () => {
  const g = start(11), rng = makeRng(5); let roused = 0, hit = 0; at(g, 8, 12, 0);
  for (let i = 0; i < 4000; i++) { const r = step(g, rng.int(0, 3), calm), p = foePos(g, 0); assert.ok('.,'.includes(cellAt(g, p.x, p.y)), `熊の位置 (${p.x},${p.y})`); if (g.run.foes[0].roused) roused++; if (r.battle) { hit++; retreat(g, 0); } heal(g); } assert.ok(roused && hit);
  at(g, ...Object.values(FLOORS[11].start)); for (let i = 0; i < 60; i++) { at(g, i % 2 ? 2 : 1, 1, i % 2 ? 3 : 1); step(g, 0, calm); } const [x, y] = FLOORS[11].foes[0].hunt; assert.deepEqual(foePos(g, 0), { x, y });
});

test('主には、付き従う敵とともに挑む。倒すと奥の扉が開き、次の探索から再戦できる', () => {
  for (const n of [5, 10, 15, 20, 25]) {
    const g = empty(n); let boss; cells(n, (c, x, y) => { if (c === 'B') boss = [x, y]; if (c === 'L') S.floorState(g).lit[`${x},${y}`] = 1; if (c === 'S') S.floorState(g).open[`${x},${y}`] = 1; }); const id = FLOORS[n].boss, d = DIRS.findIndex(([a, b]) => isFloor(cellAt(g, boss[0] - a, boss[1] - b))), [a, b] = DIRS[d], stand = (h) => at(h, boss[0] - a, boss[1] - b, d);
    stand(g); assert.equal(wardenAt(g, ...boss), id); assert.equal(facing(g).kind, 'guard'); assert.deepEqual(step(g, 0, calm).battle.ids, [id, ...(ENEMIES[id].suite || [])]); assert.ok(beat(g, boss)); cells(n, (c, x, y) => { if (c === 'H') assert.ok(isOpen(g, x, y)); });
    S.endRun(g); S.startRun(g, n); stand(g); assert.equal(facing(g).kind, 'echo', `地下${n}階`); const r = interact(g, calm); assert.ok(r.battle.echo); assert.equal(r.battle.ids[0], id); assert.ok(!beat(g, boss));
  }
});

test('最下層では、3つの灯籠をともすと封印が解ける', () => { const g = empty(25); assert.equal(lampsLeft(g), 3); for (const p of beside(25, 'L', '.,*1')) { at(g, p.x, p.y, p.d); if (facing(g)) interact(g, calm); } assert.equal(lampsLeft(g), 0); cells(25, (c, x, y) => { if (c === 'S') assert.ok(isOpen(g, x, y)); }); });

test('階段で移動すると、獲得品と各階の強敵の状態を引き継ぐ', () => {
  const g = start(1); g.run.foes[0].alive = false; S.gainLoot(g, { gold: 10 }); assert.equal(S.moveFloor(g, 2), true); assert.equal(g.depth, 2); assert.equal(S.moveFloor(g, 1), false); assert.equal(g.run.foes[0].alive, false); assert.deepEqual([g.run.x, g.run.y], [FLOORS[1].back.x, FLOORS[1].back.y]); assert.equal(g.run.loot.gold, 10); assert.equal(S.moveFloor(g, 2), false);
});

test('データの参照先がすべて存在する', () => {
  for (const d of [...Object.values(ITEMS), ...Object.values(GEAR)]) for (const m of Object.keys(d.unlock || {})) assert.ok(MATERIALS[m], m);
  const foes = (n) => [...FLOORS[n].groups.flatMap((o) => o.list[0]), ...FLOORS[n].foes.map((f) => f.enemy), FLOORS[n].guard, FLOORS[n].boss, ...(ENEMIES[FLOORS[n].boss]?.suite || [])];
  for (const [id, q] of Object.entries(QUESTS)) { if (q.mat) assert.ok(MATERIALS[q.mat], id); if (q.enemy) assert.ok(foes(q.floor).includes(q.enemy), `${id}：地下${q.floor}階に出現しない敵`); assert.ok(q.gold > 0 && FLOORS[q.floor], id); for (const k of Object.keys(q.items || {})) assert.ok(ITEMS[k], k); }
  for (const e of Object.values(ENEMIES)) for (const [m] of e.mats) assert.ok(MATERIALS[m], m);
  const met = new Set(all.flatMap(foes)); for (const id in ENEMIES) assert.ok(met.has(id), `出現しない敵: ${id}`); const drops = new Set([...Object.values(ENEMIES).flatMap((e) => e.mats.map(([m]) => m)), ...Object.values(GATHER).flatMap((v) => v.list.map(([m]) => m))]); for (const m in MATERIALS) assert.ok(drops.has(m), `入手できない素材: ${m}`);
});
