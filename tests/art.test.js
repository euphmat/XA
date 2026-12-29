// 人物、敵、武器の絵の寸法が、画面側の想定と一致することを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JOBS, ENEMIES, GEAR, SKILLS } from '../js/data.js';
import { POSES, HANDS } from '../js/hero-map.js';
import { WEAPON_ROW } from '../js/weapon-map.js';
import * as REAPER from '../js/reaper-frames.js';
import { EPIC } from '../js/epic-frames.js';

globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }; const { LOOKS } = await import('../js/gfx.js'), { NEED } = await import('../js/epic.js'), { EPIC_MOVES } = await import('../js/epic-moves.js');
const size = (path) => { const f = new URL(`../assets/${path}.png`, import.meta.url); if (!existsSync(f)) return null; const b = readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test('全職業に、全姿勢と外見の絵、手の位置がある', () => {
  for (const k in JOBS) { const art = JOBS[k].art || k; assert.deepEqual(size(`heroes/${art}`), [POSES.length * 64, LOOKS * 64], k); for (const p of POSES) assert.equal(HANDS[art][p]?.length, 2, `${k} ${p}`); }
});
test('全ての敵に、枠の大きさと一致する絵と、頭の位置がある', () => {
  for (const [k, e] of Object.entries(ENEMIES)) {
    const n = (e.size || 48) * 2, s = size(`foes/${k}`); assert.ok(s, `${k} の絵がない`); assert.equal(s[1], n, k); assert.ok([1, 6, 9].includes(s[0] / n), `${k} の枚数`);
    assert.ok(e.head?.every((v) => v > 0 && v < n / 2), `${k} の頭の位置`);
  }
});
test('全ての武器に、手に持つ絵がある', () => {
  const rows = size('weapons')[1] / 64, all = [...Object.keys(GEAR).filter((k) => GEAR[k].slot === 'weapon')]; assert.ok(all.length > 80); assert.deepEqual(all.filter((k) => !(WEAPON_ROW[k] < rows)), []);
});
test('大技の連続した絵が、画像の範囲に収まり、互いに重ならない', () => {
  for (const [path, k, set] of [...Object.entries(REAPER).map(([k, set]) => [`reaper/${k.toLowerCase()}`, k, set]), ...Object.entries(EPIC).map(([k, set]) => [`epic/${k}`, k, set])]) {
    const s = size(path), all = Object.entries(set).flatMap(([n, f]) => (f.p || []).filter(Boolean).map(([x, y, w, h]) => ({ n, x, y, w, h }))); assert.ok(s, `${k} の絵がない`); assert.ok(all.length >= 4, k);
    for (const a of all) assert.ok(a.x >= 0 && a.y >= 0 && a.w > 0 && a.h > 0 && a.x + a.w <= s[0] && a.y + a.h <= s[1], `${k} ${a.n}`);
    all.forEach((a, i) => { for (const b of all.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${k} ${a.n} ${b.n}`); });
  }
});
test('大技の絵の組は、いずれかの技で使用し、すべての大技に動きがある', () => {
  assert.deepEqual([...new Set(Object.values(NEED).flat())].sort(), Object.keys(EPIC).sort()); for (const id of Object.keys(NEED)) { assert.ok(SKILLS[id], id); assert.equal(typeof EPIC_MOVES[id], 'function', id); }
});
