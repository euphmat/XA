// 掘り出し物、固有効果の図鑑、所持数の上限の検査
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

test('所持数の上限に達している場合は、価値の低い品を売却し、良い品と保護中の品を残す', () => {
  const g = game(), rng = makeRng(1); while (g.gear.length < S.STASH_MAX) g.gear.push(plainGear('sword1', S.nextUid(g))); g.gear[0].lock = true; S.startRun(g, 1);
  const good = rollGear(rng, S.nextUid(g), { level: 3, minRarity: 3, unique: 1 }), kept = g.gear[0], l = { gear: [good] }; S.gainLoot(g, l); assert.equal(g.gear.length, S.STASH_MAX); assert.ok(g.gear.includes(good) && g.gear.includes(kept)); assert.equal(l.sold, 1);
  const poor = { ...plainGear('sword1', S.nextUid(g)), stats: { atk: 1 } }; g.gear.filter((x) => x !== kept && x !== good).forEach((x) => { x.rarity = 4; }); const l2 = { gear: [poor] }; S.gainLoot(g, l2); assert.ok(!g.gear.includes(poor)); assert.equal(l2.sold, 1);
});

test('以前の保存データからは、所持している固有効果を図鑑に登録する', () => {
  const g = game(), it = rollGear(makeRng(2), S.nextUid(g), { level: 5, unique: 1 }); it.effect ||= { id: 'gale' }; g.gear.push(it); delete g.arcana; S.migrate(g); assert.deepEqual(g.arcana, { [it.effect.id]: it.uid });
});

test('図鑑の説明は、すべての固有効果で表示できる', () => {
  for (const k in ARCANA) { const a = codexOf(k); assert.ok(a.name && a.art && a.slots.length, k); assert.match(a.text, /。$/, k); assert.doesNotMatch(a.text, /undefined|NaN|null/, k); assert.ok(!ARCANA[k].at || a.range.length === 2, k); if (ARCANA[k].of) assert.match(a.text, /特定の/, k); }
});
