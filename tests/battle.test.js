// 行動順の検査：表示した順番のとおりに行動すること、効果の続く期間、戦闘不能と復帰、逃走
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBattle, startTurn, takeTurn, fleeRate, alive } from '../js/battle.js';
import * as State from '../js/state.js';
import { SKILLS } from '../js/data.js';
import { derive } from '../js/chars.js';
import { makeRng } from '../js/rng.js';

const HIT = { type: 'attack', target: 0 };
function setup(ids, seed = 1, lv = 8) {
  const g = State.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed);
  for (const c of P) { c.lv = lv; c.drill = true; for (const k in SKILLS) if (SKILLS[k].job === c.job) c.skills[k] = 1; const d = derive(c); c.hp = d.hp; c.tp = d.tp; }
  const B = makeBattle(P, ids, rng); return { P, B, rng, step: (cmd = HIT) => startTurn(B, rng) || takeTurn(B, cmd, rng, { potion: 9 }) };
}
/** 行動順を指定した戦闘を用意する。敵は、行動してもダメージを与えない */
function fixed(order, next = order, ids = ['stag']) { const x = setup(ids), unit = (k) => (k[0] === 'a' ? x.B.allies : x.B.foes)[+k[1]]; x.B.foes.forEach((f) => { f.e = { ...f.e, acts: [['bloom', 1]] }; }); x.B.queue = order.map(unit); x.B.next = next.map(unit); return x; }
const name = (u) => u.side + u.i;

test('予告した順番のとおりに、全員が1ターンに1度ずつ行動する', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { B, step } = setup([['wolf', 'moth', 'beetle'], ['mask', 'mask'], ['stag'], ['guardian']][seed % 4], seed);
    for (let n = 0; n < 6 && !B.over; n++) {
      const plan = B.queue.map(name), next = B.next.slice(), turn = B.turn, done = [], fell = new Set(); assert.equal(new Set(plan).size, B.allies.filter(alive).length + B.foes.filter((f) => alive(f) && !f.broken).length);
      while (!B.over && B.turn === turn) { done.push(name(B.queue[0])); for (const e of step()) if (e.t === 'die' || e.t === 'break') fell.add(e.side + e.i); } // ブレイクした敵は、行動できない
      assert.deepEqual(done, plan.filter((k) => done.includes(k)), '順番の入れ替わり'); if (B.over) break;
      assert.deepEqual(plan.filter((k) => !done.includes(k) && !fell.has(k)), [], '行動していない者がいる'); assert.deepEqual(B.queue.map(name), next.filter((u) => alive(u) && !u.broken).map(name), '次のターンの予告と異なる');
    }
  }
});

test('「速」が高いほど、先に行動する', () => {
  let first = 0; for (let seed = 0; seed < 200; seed++) { const { B } = setup(['beetle'], seed); if (B.queue.findIndex((u) => u.i === 0 && u.side === 'a') < B.queue.findIndex((u) => u.side === 'f')) first++; } assert.ok(first > 195, `${first}`);
});

test('防御と全体防御は、次に自分の番が来るまで続く', () => {
  const { B, step } = fixed(['a1', 'f0', 'a0'], ['f0', 'a1', 'a0']), [a0, a1] = B.allies;
  step({ type: 'skill', id: 'cover' }); assert.ok(a1.cover > 0); step(); step({ type: 'guard' }); assert.equal(B.turn, 2); assert.equal(a0.guard, 1);
  step(); assert.ok(a1.cover > 0, 'ターンが変わっても続く'); step(); assert.equal(a1.cover, 0); assert.equal(a0.guard, 1); step(); assert.equal(a0.guard, 0);
});

test('挑発は、使用した本人の番を基準に、指定の回数だけ続く', () => {
  const { B, step } = fixed(['f0', 'a1']), a = B.allies[1], n = Math.round(SKILLS.taunt.turns(1)); step(); step({ type: 'skill', id: 'taunt' });
  for (let k = 0; k < n; k++) { assert.ok(a.taunt > 0, `${k + 1}回目の敵の番`); step(); if (B.turn - 2 !== k) assert.fail('番のずれ'); B.next = [B.foes[0], a]; step(); } assert.equal(a.taunt, 0);
});

test('倒れた者は行動順から外れ、復帰した者は次のターンから加わる', () => {
  const { B, step } = fixed(['a0', 'a3', 'a2', 'f0'], ['a2', 'a0', 'a3', 'f0']); B.allies[2].ref.hp = 0; B.queue = B.queue.filter(alive);
  step(); step({ type: 'skill', id: 'revive', target: 2 }); assert.ok(alive(B.allies[2])); assert.deepEqual(B.queue.map(name), ['f0'], '復帰したターンには行動しない'); step(); assert.deepEqual(B.queue.map(name), ['a2', 'a0', 'a3', 'f0']);
  const y = fixed(['a0', 'f0', 'a1', 'f1'], undefined, ['wolf', 'wolf']); y.B.foes[0].hp = 1; y.step(); assert.deepEqual(y.B.queue.map(name), ['a1', 'f1']);
});

test('逃走の失敗では、本人の番だけを失う。逃走できない戦闘では、必ず失敗する', () => {
  let ok = 0; for (let seed = 0; seed < 400; seed++) { const { B, step } = setup(['wolf'], seed); B.queue = B.allies.slice(); const p = fleeRate(B); assert.ok(p >= .2 && p <= .8); const ev = step({ type: 'flee' }); if (ev.find((e) => e.t === 'flee').ok) { ok++; assert.equal(B.over, 'flee'); } else assert.deepEqual(B.queue.map(name), ['a1', 'a2', 'a3']); } assert.ok(ok > 80 && ok < 320, `${ok}`);
  const { B, step } = setup(['guardian']); B.canFlee = false; B.queue = B.allies.slice(); assert.equal(fleeRate(B), 0); step({ type: 'flee' }); assert.equal(B.over, null);
});
