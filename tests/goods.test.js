// アイテムの検査：入手の範囲、店の品揃え、香の効果、町や探索中の使用
import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, MATERIALS } from '../js/data.js';
import { GOODS, findItem, scentOf } from '../js/goods.js';
import * as S from '../js/state.js';
import * as D from '../js/dungeon.js';
import { makeRng } from '../js/rng.js';

const setup = () => { const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); return g; };

test('すべてのアイテムに、分類、対象、説明、入手方法がある', () => {
  for (const [k, x] of Object.entries(ITEMS)) { assert.ok(GOODS[x.group], k); assert.ok(x.field || x.target, k); assert.match(x.desc, /。$/, k); assert.ok(x.price || x.find, k); for (const m in x.unlock || {}) assert.ok(MATERIALS[m], `${k}: ${m}`); }
});
test('どの階でも、その階に合うアイテムが選ばれる', () => {
  const rng = makeRng(3); for (let lv = 1; lv <= 25; lv++) for (let i = 0; i < 60; i++) { const { find } = ITEMS[findItem(rng, lv)]; assert.ok(lv >= find[0] && lv <= find[1]); }
});
test('店では価格のある品だけを扱い、アイテムは所持金がある限り購入できる', () => {
  const g = setup(); g.gold = 1e6; for (const m in MATERIALS) g.given[m] = 99; const l = S.shopItems(g); assert.ok(!l.includes('worlddew') && !l.includes('goldscent') && l.includes('darkjar')); assert.ok(!S.lockedGoods(setup()).some((d) => d.id === 'worlddew'));
  g.gold = ITEMS.smoke.price * 500 + 1; while (S.buyItem(g, 'smoke')); assert.equal(g.bag.smoke, 500); assert.equal(g.gold, 1);
  S.startRun(g, 1); S.gainLoot(g, { bag: { smoke: 700 } }); assert.equal(g.bag.smoke, 1200); assert.equal(g.run.loot.bag.smoke, 700);
});
test('香は歩数に応じて効果が切れ、遭遇率と発見率を変更する', () => {
  const g = setup(), rng = makeRng(4); S.startRun(g, 1); const base = S.luckOf(g); g.run.scent = { id: 'lurescent', left: 2 }; assert.equal(S.luckOf(g), base + 40); assert.equal(scentOf(g.run).rate, 2.2);
  let faded, n = 0; while (!faded && n++ < 40) { const r = D.step(g, n % 2 ? 0 : 2, rng); faded = r.faded; if (r.battle) g.run.danger = 0; } assert.equal(faded, ITEMS.lurescent.name); assert.equal(g.run.scent, undefined); assert.equal(S.luckOf(g), base);
});
