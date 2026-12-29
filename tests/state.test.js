// 進行状況の検査：全滅時の没収、帰還時の保持、売買、納品、依頼、保存
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/state.js';
import { makeRng } from '../js/rng.js';
import { rollGear, sellPrice } from '../js/items.js';
import { makeBattle } from '../js/battle.js';
import { round } from './round.js';
import { derive, gainExp, learn, forget } from '../js/chars.js';
import { skillsOf, QUESTS, GEAR, REAR } from '../js/data.js';

const store = {}; globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const start = () => { const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); return g; };
const rng = makeRng(3);

test('全滅時は、その探索で獲得した品だけを失う', () => {
  const g = start(), before = rollGear(rng, 1, 3); g.gear.push(before); g.mats.fang = 2; const gold = g.gold; S.startRun(g);
  S.gainLoot(g, { gold: 500, mats: { fang: 3 }, gear: [rollGear(rng, 2, 0)], items: {} }); assert.equal(g.gold, gold + 500);
  const lv = g.roster.map((c) => c.exp = 5); S.loseRun(g);
  assert.equal(g.gold, gold); assert.equal(g.mats.fang, 2); assert.deepEqual(g.gear.map((x) => x.uid), [before.uid]); assert.equal(g.run, null); assert.deepEqual(g.roster.map((c) => c.exp), lv);
});

test('全滅時は、探索中に身に付けた獲得品も失う', () => {
  const g = start(), it = Object.assign(rollGear(rng, 1, 1)); S.startRun(g); S.gainLoot(g, { gold: 0, mats: {}, gear: [it], items: {} });
  const c = g.roster.find((x) => S.equip(g, x, GEAR[it.base].slot, it.uid) || Object.values(x.equip).some((e) => e?.uid === it.uid)); S.loseRun(g);
  assert.ok(!g.gear.some((x) => x.uid === it.uid)); assert.ok(!g.roster.some((x) => Object.values(x.equip).some((e) => e?.uid === it.uid)), c?.name);
});

test('探索中に売却・使用した場合でも、所持数は負にならない', () => {
  const g = start(); S.startRun(g); S.gainLoot(g, { gold: 50, mats: { fang: 1 }, gear: [], items: {} }); g.gold = 10; g.mats.fang = 0; S.loseRun(g); assert.ok(g.gold >= 0 && (g.mats.fang || 0) >= 0);
});

test('帰還した場合は、獲得品を保持する', () => { const g = start(), gold = g.gold; S.startRun(g); S.gainLoot(g, { gold: 80, mats: { fang: 1 }, gear: [rollGear(rng, 1, 1)], items: {} }); S.endRun(g); assert.equal(g.gold, gold + 80); assert.equal(g.gear.length, 1); assert.equal(g.run, null); });

test('保存と読み込みで、内容が一致する', () => { const g = start(); S.startRun(g); S.save(g); assert.deepEqual(JSON.parse(JSON.stringify(S.load())), JSON.parse(JSON.stringify(g))); store['xa-save-1'] = '{壊れた内容'; assert.equal(S.load(), null); });

test('購入より高い価格では売却できない', () => { for (const id of Object.keys(GEAR)) assert.ok(sellPrice({ ...rollGear(rng, 1, 0), base: id, rarity: 0, affixes: [], stats: {} }) < (GEAR[id].price || 1e9), id); });

test('依頼は、受注、達成、報告の順に進み、二重に報告できない', () => {
  const g = start(); const id = Object.keys(QUESTS).find((k) => QUESTS[k].kind === 'mat'), q = QUESTS[id]; S.acceptQuest(g, id); assert.ok(!S.reportQuest(g, id, rng)); g.mats[q.mat] = q.need; const gold = g.gold; assert.ok(S.reportQuest(g, id, rng)); assert.equal(g.gold, gold + q.gold); assert.ok(!S.reportQuest(g, id, rng)); assert.equal(g.mats[q.mat] || 0, 0);
});

test('スキルの習得とやり直しで、SPの総量は変わらず、最初の後衛スキルは残る', () => { const g = start(), c = g.roster[0]; gainExp(c, 2000); const { sp } = c, own = { ...c.skills }; assert.deepEqual(own, { [REAR[c.job][0]]: 1 }); for (let i = 0; i < 20; i++) for (const id of skillsOf(c.job)) learn(c, id); assert.equal(c.sp, 0); forget(c); assert.equal(c.sp, sp); assert.deepEqual(c.skills, own); });

test('戦闘は必ず終了し、体力は範囲内に収まる', () => {
  for (let n = 0; n < 60; n++) {
    const g = start(), P = S.party(g), r = makeRng(n), B = makeBattle(P, ['wolf', 'beetle', 'moth'].slice(0, 1 + n % 3), r); let t = 0;
    while (!B.over && t++ < 200) { const ev = round(B, () => ({ type: 'attack', target: 0 }), r, g.bag); assert.ok(ev.length); for (const c of P) { const d = derive(c); assert.ok(c.hp >= 0 && c.hp <= d.hp && c.tp >= 0 && c.tp <= d.tp); } }
    assert.ok(B.over, `未終了 ${n}`);
  }
});

test('地下1階だけだった版の保存データを引き継げる', () => {
  const g = start(), old = JSON.parse(JSON.stringify(g)); delete old.floors; delete old.depth; old.floor = { seen: { '9,17': 1 }, walked: { '9,17': 1, '9,16': 1 }, shortcut: 1, special: 1 }; old.flags = { stairs: 1, special: 1 }; old.kills = { stag: 1 }; old.quests = { map: { state: 'active', base: 0 } };
  store['xa-save-1'] = JSON.stringify(old); const h = S.load(); assert.deepEqual(h.floors[1], { seen: { '9,17': 1 }, walked: { '9,17': 1, '9,16': 1 }, open: { '18,7': 1 }, lit: {}, beaten: { '3,17': 1 }, taken: { '2,17': 1 } });
  assert.equal(h.depth, 2); assert.equal(h.floor, undefined); assert.equal(h.flags.special, undefined); assert.deepEqual(h.roster, old.roster); assert.ok(S.questProgress(h, 'map') > 0); assert.ok(S.openQuests(h).includes('hornet') && !S.openQuests(h).includes('ape')); assert.deepEqual(S.migrate(structuredClone(h)), h); S.startRun(h, 2); assert.equal(h.run.floor, 2);
});

test('5階までだった版の保存データを、25階の版へ引き継げる', () => {
  const g = start(), rec = (k) => ({ seen: { [`${k},1`]: 1 }, walked: { [`${k},1`]: 1 }, open: { [`${k},2`]: 1 }, lit: {}, beaten: { [`${k},3`]: 1 }, taken: {} }); S.startRun(g); S.endRun(g); const old = JSON.parse(JSON.stringify(g)); delete old.mapV;
  Object.assign(old, { depth: 5, floors: { 1: rec(1), 2: rec(2), 3: rec(3), 4: rec(4), 5: rec(5) }, flags: { ...old.flags, stairs1: 1, stairs2: 1, stairs3: 1, stairs4: 1 }, kills: { croc: 2, dragon: 1 }, mats: { lotus: 3 }, quests: { map2: { state: 'active', base: 0 }, dragon: { state: 'done' } } });
  const h = S.migrate(structuredClone(old)); assert.equal(h.depth, 5); assert.deepEqual(Object.keys(h.floors), ['1', '6', '11', '16', '25']); assert.deepEqual([h.floors[1], h.floors[6], h.floors[11], h.floors[16], h.floors[25]], [1, 2, 3, 4, 5].map((n) => old.floors[n])); assert.deepEqual([1, 2, 3, 4, 5, 6, 11, 16].map((n) => +!!h.flags[`stairs${n}`]), [1, 0, 0, 0, 0, 1, 1, 1]);
  for (const k of ['kills', 'mats', 'gold', 'roster', 'quests']) assert.deepEqual(h[k], old[k], k); assert.equal(h.flags.news25, 1); assert.ok(S.openQuests(h).includes('map2')); assert.deepEqual(S.migrate(structuredClone(h)), h); for (let n = 1; n <= 5; n++) { S.startRun(h, n); assert.equal(h.run.floor, n); S.endRun(h); }
  const inside = structuredClone(old), run = (n) => { S.startRun(inside, 1); inside.run = { ...inside.run, floor: n, loot: { gold: 50, bag: {}, mats: {}, gear: [] } }; delete inside.mapV; return S.migrate(structuredClone(inside)); }; assert.equal(run(1).run.floor, 1); const out = run(4); assert.equal(out.run, null); assert.equal(out.flags.news25, 2);
});

test('探索の途中で保存したデータも、そのまま再開できる', () => {
  const g = start(); S.startRun(g); g.run.foes[0].at = 9; const old = JSON.parse(JSON.stringify(g)); old.floor = { seen: {}, walked: {} }; delete old.floors; delete old.depth; delete old.run.past; delete old.run.here; old.run.steps = 31; delete old.run.floor; old.run.floor = 1;
  store['xa-save-1'] = JSON.stringify(old); const h = S.load(); assert.equal(h.depth, 1); assert.equal(h.run.here, 31); assert.equal(h.run.foes[0].at, 9); S.moveFloor(h, 2); S.moveFloor(h, 1); assert.equal(h.run.foes[0].at, 9);
});

test('冒険者は30人まで登録でき、編成は8人までとなる', () => {
  const g = S.newGame(); for (let i = 0; i < 30; i++) assert.ok(S.addChar(g, `冒険者${i}`, 'mage', 0)); assert.equal(S.addChar(g, '31人目', 'mage', 0), null); assert.equal(g.roster.length, 30); assert.equal(g.party.length, 8); assert.equal(S.party(g).length, 8);
});

test('宿泊費には、戦闘不能の仲間の治療費が加わる', () => {
  const g = start(); g.gold = 1000; const plain = S.innBill(g); assert.equal(plain.cure, 0); assert.equal(plain.total, plain.base); S.addChar(g, '待機', 'mage', 0);
  const [a, b] = [g.roster[1], g.roster[4]]; a.hp = b.hp = 0; a.ail = { poison: 1 }; g.roster[0].hp = 1; const bill = S.innBill(g); assert.equal(bill.base, plain.base); assert.equal(bill.total, plain.base + S.cureCost(a) + S.cureCost(b)); assert.deepEqual(bill.down, [a, b]);
  assert.ok(S.stayInn(g)); assert.equal(g.gold, 1000 - bill.total); for (const c of g.roster) { assert.equal(c.hp, derive(c).hp); assert.deepEqual(c.ail, {}); } assert.equal(S.innBill(g).cure, 0);
});

test('治療費が不足する場合は、編成中の仲間から順に、支払える人数だけを治療する', () => {
  const g = start(); S.addChar(g, '待機', 'mage', 0); g.roster[4].hp = 0; g.roster[2].hp = 0; g.gold = S.innBill(g).base + S.cureCost(g.roster[2]); const b = S.innBill(g); assert.ok(b.total > g.gold); assert.deepEqual(b.able, [g.roster[2]]);
  assert.ok(S.stayInn(g)); assert.equal(g.gold, 0); assert.ok(g.roster[2].hp > 0); assert.equal(g.roster[4].hp, 0); const day = g.day; assert.equal(S.stayInn(g), false); assert.equal(g.day, day);
});
