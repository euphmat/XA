// 掘り出し物、固有効果の図鑑、装備の所持と売却の検査
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/state.js';
import { stall, stallPrice, buyStall, mysteryPrice, buyMystery } from '../js/market.js';
import { codexOf, ARCANA } from '../js/arcana.js';
import { GEAR, SLOTS } from '../js/data.js';
import { sellPrice, starOf, rollGear, plainGear } from '../js/items.js';
import { makeRng } from '../js/rng.js';

const game = (depth = 1) => { const g = S.newGame(); for (const [n, j] of [['剣', 'swordsman'], ['盾', 'guard'], ['術', 'mage'], ['薬', 'healer']]) S.addChar(g, n, j, 0); g.depth = depth; return g; };

test('掘り出し物は、日が替わるまで変わらず、宿泊すると入れ替わる', () => {
  const g = game(5), rng = makeRng(3), a = structuredClone(stall(g, rng)); assert.equal(a.length, 6); assert.deepEqual(stall(g, rng), a); assert.ok(a[0].effect); assert.ok(a.every((it) => it.rarity >= 2 || it.effect));
  g.gold = 1e6; S.stayInn(g); assert.notDeepEqual(stall(g, rng), a);
});

test('掘り出し物は、購入すると所持品に加わり、所持金が不足している場合は購入できない', () => {
  const g = game(10), rng = makeRng(4), it = stall(g, rng)[0], p = stallPrice(it); g.gold = p - 1; assert.equal(buyStall(g, it.uid), null);
  g.gold = p; assert.equal(buyStall(g, it.uid), it); assert.equal(g.gold, 0); assert.ok(g.gear.includes(it)); assert.equal(stall(g, rng).length, 5); assert.equal(g.arcana[it.effect.id], it.uid); g.gold = 1e9; assert.equal(buyStall(g, it.uid), null);
});

test('未鑑定品は、指定した部位の「良」以上の品になる。価格は、到達した階が深いほど高い', () => {
  for (const slot of Object.keys(SLOTS)) {
    let last = 0; for (const depth of [1, 8, 16, 25]) {
      const g = game(depth), rng = makeRng(depth), p = mysteryPrice(g, slot); assert.ok(p > last, `${slot} ${depth}`); last = p; g.gold = p * 40;
      for (let k = 0; k < 40; k++) { const it = buyMystery(g, slot, rng); assert.equal(GEAR[it.base].slot, slot); assert.ok(it.rarity >= 1); assert.ok(starOf(it) <= 5); } assert.equal(g.gold, 0); assert.equal(buyMystery(g, slot, rng), null);
    }
  }
});

test('購入した品を売却しても、利益は生じない', () => {
  for (const depth of [1, 5, 12, 25]) { const g = game(depth), rng = makeRng(depth); for (let d = 0; d < 40; d++) { g.day++; for (const it of stall(g, rng)) assert.ok(sellPrice(it) < stallPrice(it) * .5); } let back = 0; const p = mysteryPrice(g, 'weapon'); g.gold = p * 100; for (let k = 0; k < 100; k++) back += sellPrice(buyMystery(g, 'weapon', rng)); assert.ok(back < p * 100 * .6, `${depth}階: ${back / p / 100}`); }
});

test('装備の所持数に上限はなく、獲得、購入、保存、再開のいずれでも失われない', () => {
  const g = game(10), rng = makeRng(1), few = g.gear.length; S.startRun(g, 10);
  for (let i = 0; i < 3000; i++) S.gainLoot(g, { gear: [rollGear(rng, S.nextUid(g), { level: 10 })] });
  assert.equal(g.gear.length, few + 3000); assert.equal(g.run.loot.gear.length, 3000);
  g.gold = 1e9; assert.ok(S.buyGear(g, 'sword1')); assert.ok(buyStall(g, stall(g, rng)[0].uid)); assert.ok(buyMystery(g, 'head', rng)); assert.equal(g.gear.length, few + 3003);
  const mem = {}; globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } };
  try { assert.equal(S.hasSave(), false); assert.ok(S.save(g)); assert.ok(S.hasSave()); assert.equal(S.load().gear.length, few + 3003); globalThis.localStorage.setItem = () => { throw new Error('容量の不足'); }; assert.equal(S.save(g), false); assert.ok(S.hasSave()); } finally { delete globalThis.localStorage; }
});

test('まとめて売却すると、保護中の品を除いて代金を受け取る', () => {
  const g = game(), rng = makeRng(2), l = Array.from({ length: 50 }, () => rollGear(rng, S.nextUid(g), { level: 5 })); g.gear.push(...l); l[0].lock = true; g.gold = 0;
  const kept = g.gear.filter((x) => !l.includes(x) || x === l[0]), sum = l.slice(1).reduce((s, x) => s + sellPrice(x), 0); assert.equal(S.sellAll(g, l), sum); assert.equal(g.gold, sum); assert.deepEqual(g.gear, kept);
});

test('以前の保存データからは、所持している固有効果を図鑑に登録する', () => {
  const g = game(), it = rollGear(makeRng(2), S.nextUid(g), { level: 5, unique: 1 }); it.effect ||= { id: 'gale' }; g.gear.push(it); delete g.arcana; S.migrate(g); assert.deepEqual(g.arcana, { [it.effect.id]: it.uid });
});

test('図鑑の説明は、すべての固有効果で表示できる', () => {
  for (const k in ARCANA) { const a = codexOf(k); assert.ok(a.name && a.art && a.slots.length, k); assert.match(a.text, /。$/, k); assert.doesNotMatch(a.text, /undefined|NaN|null/, k); assert.ok(!ARCANA[k].at || a.range.length === 2, k); if (ARCANA[k].of) assert.match(a.text, /特定の/, k); }
});
