// 人物、敵、武器の絵の寸法が、画面側の想定と一致することを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { JOBS, ENEMIES, GEAR, UNIQUES } from '../js/data.js';
import { POSES, HANDS } from '../js/hero-map.js';
import { WEAPON_ROW } from '../js/weapon-map.js';

globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }; const { LOOKS } = await import('../js/gfx.js');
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
  const rows = size('weapons')[1] / 64, all = [...Object.keys(GEAR).filter((k) => GEAR[k].slot === 'weapon'), ...Object.keys(UNIQUES).filter((k) => GEAR[UNIQUES[k].base]?.slot === 'weapon')]; assert.ok(all.length > 20); assert.deepEqual(all.filter((k) => !(WEAPON_ROW[k] < rows)), []);
});
