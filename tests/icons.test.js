// すべての品物、技、施設に、アイコンが用意されていることを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ATLAS, MAP } from '../js/icon-map.js';
import { STAND_IN } from '../js/icons.js';
import { ITEMS, MATERIALS, GEAR, SKILLS, FACILITIES, ELEMENTS } from '../js/data.js';
import { inUse } from '../js/items.js';

test('品物、技、施設、属性に、対応するアイコンがある', () => {
  const need = [...[ITEMS, MATERIALS, SKILLS].flatMap(Object.keys), ...Object.keys(GEAR).filter((k) => inUse(GEAR[k])), ...FACILITIES.map((f) => `m_${f.id}`), ...Object.keys(ELEMENTS).map((k) => `s_${k}`)];
  assert.deepEqual(need.filter((k) => !MAP[k] && !MAP[STAND_IN[k]]), []);
});
test('画面で名前を指定しているアイコンが、対応表にある', () => {
  const files = ['ui', 'icons', 'main', 'town', 'panels', 'explore', 'command', 'tree', 'demo'], used = files.flatMap((f) => [...readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8').matchAll(/'([ms]_[a-z]+)'/g)].map((m) => m[1]));
  assert.ok(used.length > 40); assert.deepEqual([...new Set(used)].filter((k) => !MAP[k]), []);
});
test('アイコンの位置が、画像の範囲に収まる', () => {
  const png = readFileSync(new URL('../assets/icons.png', import.meta.url)); assert.deepEqual([png.readUInt32BE(16) / 2, png.readUInt32BE(20) / 2], ATLAS); // 画像は、1単位を2ドットで描いている
  for (const [k, [x, y]] of Object.entries(MAP)) { const n = k.startsWith('s_') ? 12 : 24; assert.ok(x + n <= ATLAS[0] && y + n <= ATLAS[1], k); }
});
test('アイコンの名前を共有する id が、種類をまたいで重複していない', () => {
  const all = [ITEMS, MATERIALS, GEAR, SKILLS].flatMap(Object.keys); assert.deepEqual(all.filter((k, i) => all.indexOf(k) !== i), []);
});
