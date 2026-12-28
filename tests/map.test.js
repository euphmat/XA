// 地図の検査：外周が閉じていること、必要な場所すべてに到達できること、強敵の経路が通れること
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, ENEMIES, QUESTS, MATERIALS, ITEMS, GEAR } from '../js/data.js';
import { cellAt, isWall, DIRS, foePos, step, reveal } from '../js/dungeon.js';
import * as S from '../js/state.js';
import { makeRng } from '../js/rng.js';

const start = () => { const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); S.startRun(g); return g; };
const f = FLOORS[1];

test('外周は、入口を除いて壁で閉じている', () => {
  const w = f.map[0].length; f.map.forEach((r, y) => assert.equal(r.length, w, `${y}行目の幅`));
  for (let y = 0; y < f.map.length; y++) for (let x = 0; x < w; x++) if (y === 0 || x === 0 || y === f.map.length - 1 || x === w - 1) assert.ok(['#', '%', 'B', 'U'].includes(f.map[y][x]) , `(${x},${y}) = ${f.map[y][x]}`);
});

const reach = () => {
  const key = (x, y) => `${x},${y}`, q = [[f.start.x, f.start.y]], seen = new Set([key(...q[0])]);
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy, c = f.map[Y]?.[X]; if (c === undefined || !'.,DxG'.includes(c) || seen.has(key(X, Y))) continue; seen.add(key(X, Y)); q.push([X, Y]); } }
  return seen;
};

test('歩いて全ての場所へ到達できる', () => {
  const seen = reach();
  const near = (x, y) => seen.has(`${x},${y}`) || DIRS.some(([a, b]) => seen.has(`${x + a},${y + b}`));
  f.map.forEach((r, y) => [...r].forEach((c, x) => { if (!isWall(c)) assert.ok(near(x, y), `到達不可 (${x},${y}) = ${c}`); }));
});

test('すべての床を歩くと、踏破率は100%になる', () => { const g = start(); for (const k of reach()) { const [x, y] = k.split(',').map(Number); if (!isWall(f.map[y][x])) g.floor.walked[k] = 1; } assert.equal(S.mapRate(g), 100); });

test('強敵の経路は、壁を通らず隣接して続く', () => {
  const g = start(), pts = []; for (let i = 0; i < 60; i++) { g.run.foes[0].at = i; pts.push(foePos(g, 0)); }
  pts.forEach((p, i) => { assert.ok(!isWall(cellAt(g, p.x, p.y)), `壁の中 (${p.x},${p.y})`); if (i) { const d = Math.abs(p.x - pts[i - 1].x) + Math.abs(p.y - pts[i - 1].y); assert.equal(d, 1, `経路が不連続 ${i}`); } });
});

test('無作為に1万歩進んでも、壁に入らず、処理も停止しない', () => {
  const g = start(), rng = makeRng(7); reveal(g); let fights = 0;
  for (let i = 0; i < 10000; i++) { const r = step(g, rng.int(0, 3), rng); assert.ok(!isWall(cellAt(g, g.run.x, g.run.y))); if (r.battle) { fights++; r.battle.ids.forEach((id) => assert.ok(ENEMIES[id], id)); } }
  assert.ok(fights > 100, `遭遇 ${fights}回`); assert.ok(S.mapRate(g) > 30, `踏破率 ${S.mapRate(g)}`);
});

test('データの参照先がすべて存在する', () => {
  for (const d of [...Object.values(ITEMS), ...Object.values(GEAR).filter((x) => x.tier <= 2)]) for (const m of Object.keys(d.unlock || {})) assert.ok(MATERIALS[m], m); // 段階3以上の品は、素材が未実装の間は店に表示しない（gear.test.js で確認）
  for (const q of Object.values(QUESTS)) { if (q.mat) assert.ok(MATERIALS[q.mat]); if (q.enemy) assert.ok(ENEMIES[q.enemy]); for (const k of Object.keys(q.items || {})) assert.ok(ITEMS[k], k); }
});
