// 合体技の検査：組み合わせ、習得の条件、譜面の緩急、威力の範囲、段ごとの効果、罠
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBattle, startTurn, takeTurn, alive } from '../js/battle.js';
import * as State from '../js/state.js';
import { SKILLS, PATHS, JOBS, TIERS } from '../js/data.js';
import { fusesOf } from '../js/skills.js';
import { derive, fused, parts, learn, forget, usableSkills, costOf } from '../js/chars.js';
import { sumOf } from '../js/rite.js';
import { fuseText, figures, apexText } from '../js/skill-text.js';
import { makeRng } from '../js/rng.js';

const ARTS = Object.keys(SKILLS).filter((id) => SKILLS[id].fuse);
const hero = (job, lv = 60) => { const g = State.newGame(); State.addChar(g, '隊員', job, 0); const c = g.roster[0]; c.lv = lv; c.sp = 2 + lv; return c; };
/** 前提のスキルも含めて習得する */
const master = (c, id, n = SKILLS[id].max) => { for (const [k, v] of Object.entries(SKILLS[id].req || {})) if ((c.skills[k] || 0) < v) master(c, k, v); while ((c.skills[id] || 0) < n) assert.ok(learn(c, id), `${id}を習得できない`); };
/** 合体技の使用者が先頭に立つ戦闘。敵の体力とシールドは、途中で尽きない値とする */
function setup(id, ids = ['stag'], seed = 1, tough = 1e7) {
  const g = State.newGame(), job = SKILLS[id].job; [job, ...Object.keys(JOBS).filter((j) => j !== job)].forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed);
  for (const c of P) { c.lv = 50; c.skills = {}; c.drill = true; } for (const k of SKILLS[id].fuse) P[0].skills[k] = SKILLS[k].max; for (const c of P) { const d = derive(c); c.hp = d.hp; c.tp = 999; }
  const B = makeBattle(P, ids, rng), a = B.allies[0]; B.foes.forEach((f) => { f.hp = f.max = tough; f.shield = f.guardMax = 99; f.e = { ...f.e, mod: {} }; });
  const act = (cmd = {}) => { a.bp = 5; a.ref.tp = 999; B.queue = [a, ...B.queue.filter((x) => x !== a)]; return startTurn(B, rng) || takeTurn(B, { type: 'skill', id, target: 0, ...cmd }, rng, {}); };
  return { B, P, a, rng, act };
}
const of = (ev, t) => ev.filter((e) => e.t === t), hits = (ev) => of(ev, 'dmg').filter((e) => e.side === 'f' && e.note !== undefined);

test('合体技は、各職業に3種あり、2つの系統の組み合わせをすべて含む', () => {
  assert.equal(ARTS.length, 24); assert.equal(new Set(ARTS.map((id) => SKILLS[id].name)).size, 24); assert.equal(new Set(ARTS.map((id) => SKILLS[id].desc)).size, 24);
  for (const job in JOBS) {
    const l = fusesOf(job); assert.equal(l.length, 3); assert.deepEqual(l.map((id) => SKILLS[id].fuse.map((k) => SKILLS[k].path).sort().join('')).sort(), ['01', '02', '12'], job);
    for (const id of l) for (const k of SKILLS[id].fuse) { assert.equal(SKILLS[k].job, job); assert.ok(!['passive', 'rear'].includes(SKILLS[k].type), `${id}の元は、使用するスキルとする`); }
    assert.equal(new Set(l.flatMap((id) => SKILLS[id].fuse)).size, 6, `${job}は、同じスキルを2度使用しない`);
  }
});
test('合体技に必要なSPは、職業の間で大きく偏らない', () => {
  const cost = (id) => { const c = hero(SKILLS[id].job); c.sp = 99; c.lv = 99; for (const k of SKILLS[id].fuse) master(c, k); return Object.values(c.skills).reduce((a, b) => a + b, 0); }, by = [[], [], []]; for (const job in JOBS) fusesOf(job).map(cost).sort((a, b) => a - b).forEach((n, i) => by[i].push(n));
  for (const [l, lo, hi] of [[by[0], 10, 20], [by[1], 18, 31], [by[2], 28, 33]]) assert.ok(Math.min(...l) >= lo && Math.max(...l) <= hi, `${l}`);
});
test('元の2つのスキルを両方とも最大まで習得した間だけ使用でき、やり直すと使用できなくなる', () => {
  for (const id of ARTS) {
    const [x, y] = SKILLS[id].fuse, c = hero(SKILLS[id].job, 99); c.sp = 99; const has = () => fused(c, id) && usableSkills(c, derive(c)).includes(id); assert.ok(!has()); master(c, x); assert.ok(!has(), `${id}：片方だけ`); const p = parts(c, id); assert.deepEqual(p.map((q) => q.ok), [true, false]); assert.ok(fuseText(p));
    master(c, y, SKILLS[y].max - 1); assert.ok(!has(), `${id}：Lvが1不足`); // 装備の加算は、合体技の条件にも含める。外すと使用できなくなる
    c.equip.acc = { uid: 900, base: 'charm1', rarity: 3, affixes: [{ id: 'skill', skill: y, v: 1 }] }; assert.equal(has(), SKILLS[y].max > 1, `${id}：装備の加算`); c.equip.acc = null; assert.ok(!has(), `${id}：装備を外した後`); master(c, y); assert.ok(has(), id); assert.equal(fuseText(parts(c, id)), null);
    assert.ok(!(id in c.skills), '保存する内容には含めない'); forget(c); assert.ok(!has(), `${id}：やり直し後`); master(c, x); master(c, y); assert.ok(has(), `${id}：再度の習得`);
  }
});
test('譜面は、3段以上の命中を緩急のある間隔で並べ、長さが使用の負担にならない', () => {
  for (const id of ARTS) for (const [score, name] of [[SKILLS[id].score, id], ...(SKILLS[id].snap ? [[SKILLS[id].snap, `${id}の作動`]] : [])]) {
    const s = SKILLS[id], t = score.map((n) => n.t), blows = score.filter((n) => n.p || n.aid), total = s.ready + t.at(-1) + s.rest; assert.equal(t[0], 0, `${name}は、初撃を0とする`); assert.ok(t.every((v, i) => !i || v > t[i - 1]), `${name}の順序`); assert.ok(blows.length >= 3, `${name}の段数`);
    const gap = t.slice(1).map((v, i) => v - t[i]).filter((v) => v > 40); assert.ok(Math.max(...gap) / Math.min(...gap) >= 1.7, `${name}の間隔が一定に近い：${gap}`); assert.ok(new Set(gap.map((v) => Math.round(v / 20))).size >= 2, name); assert.ok(total >= 1200 && total <= 3300, `${name}の長さ ${total}`);
    assert.ok(t.some((v, i) => i > 1 && v >= t.at(-1) * .5 && v - t[i - 1] >= 240 && v - t[i - 1] >= 1.3 * Math.min(t[i - 1] - t[i - 2], (t[i + 1] ?? Infinity) - v)), `${name}は、後半の一撃または連撃の前に、前後の刻みより長い溜めを置く`);
  }
  assert.equal(new Set(ARTS.map((id) => SKILLS[id].score.map((n) => n.t).join())).size, 24, '同じ刻みの技はない');
});
test('威力の合計は、元のスキルの延長に収まり、消費TPは、元の2つより多い', () => {
  for (const id of ARTS) {
    const s = SKILLS[id], one = s.fuse.map((k) => { const x = SKILLS[k]; return ['phys', 'magic'].includes(x.type) ? x.power(x.max) * (x.hits || 1) : 0; }), v = sumOf(s) * (s.score.some((n) => n.brand) ? .5 : 1), top = Math.max(...one);
    assert.ok(v >= 2 && v <= 15, `${id} ${v.toFixed(2)}`); if (top > 0) assert.ok(v < top * 3.4 + 2.2, `${id} ${v.toFixed(2)} 元 ${one.map((x) => x.toFixed(2))}`);
    const c = hero(s.job, 60), d = derive(c), cost = costOf(c, id, d); assert.ok(cost > 0 && cost >= Math.min(...s.fuse.map((k) => costOf(c, k, d) || 0)), `${id}の消費TP ${cost}`); const biggest = Math.max(...s.score.filter((n) => n.p).map((n) => n.p)); assert.ok(biggest < v * .95 || s.score.some((n) => n.brand), `${id}は、1段だけに威力が偏らない`);
  }
});
test('命中の出来事には段の番号が付き、段ごとの属性は、譜面と一致する', () => {
  for (const id of ARTS) for (const foes of [['stag'], ['wolf', 'beetle', 'mask']]) {
    const { act } = setup(id, foes), ev = act(), s = SKILLS[id]; assert.equal(ev.find((e) => e.t === 'act').skill, id); const l = hits(ev).filter((e) => !e.extra && !e.dot); assert.ok(l.length >= 1, id); let last = 0;
    for (const e of l) { const n = s.score[e.note]; if (!n) continue; assert.ok(e.note >= last, `${id}の順序`); last = e.note; if (!e.rear) assert.equal(e.elem, n.el || s.elem, `${id}の${e.note}段`); }
  }
});
test('対象が途中で倒れても、残りの段は、ほかの敵へ続く', () => {
  for (const id of ARTS) { const { B, act } = setup(id, ['wolf', 'beetle', 'mask'], 3); B.foes[0].hp = 1; const ev = act(); assert.ok(!alive(B.foes[0]) || !of(ev, 'dmg').some((e) => e.side === 'f' && e.i === 0), id); if (SKILLS[id].target === 'foe' && SKILLS[id].score.filter((n) => n.p).length > 2) assert.ok(of(ev, 'dmg').some((e) => e.side === 'f' && e.i !== 0), `${id}：残りの段`); }
  for (const id of ARTS) { const { B, act } = setup(id, ['wolf'], 3, 1); act(); assert.equal(B.over === 'win' || SKILLS[id].snap !== undefined, true, id); }
});
test('彩矢の陣は、敵の行動の直前に作動し、1度で消える', () => {
  const { B, act, rng } = setup('arrowgarden', ['wolf', 'beetle']); act(); assert.deepEqual(B.traps.map((t) => t.id), ['arrowgarden']); let ev = []; for (let n = 0; n < 24 && B.traps.length; n++) { const u = B.queue[0]; ev.push(...(startTurn(B, rng) || takeTurn(B, u.side === 'a' ? { type: 'guard' } : null, rng, {}))); }
  assert.equal(B.traps.length, 0); const i = ev.findIndex((e) => e.sprung === 'arrowgarden'); assert.ok(i >= 0); assert.ok(ev.slice(i).some((e) => e.t === 'dmg' && e.side === 'f')); assert.equal(ev.filter((e) => e.sprung === 'arrowgarden').length, 1);
});
test('段の効果は、条件を満たした場合だけ働く', () => {
  { const { B, act } = setup('swallowfall', ['wolf', 'beetle']); assert.ok(!hits(act()).some((e) => e.note === 4)); B.foes[0].broken = 2; assert.ok(hits(act()).some((e) => e.note === 4 && e.i === 1), 'ブレイク中は、ほかの敵にも届く'); }
  { const { B, act } = setup('phantomrose'); B.foes[0].ail = { bleed: 3 }; act(); assert.ok(!B.foes[0].ail.bleed, '出血を取り除く'); }
  { const { a, act } = setup('lifereap'), n = (ev) => hits(ev).filter((e) => [5, 6].includes(e.note)).length; a.ref.hp = a.d.hp; assert.equal(n(act()), 0); a.ref.hp = Math.round(a.d.hp * .3); assert.ok(n(act()) > 0, 'HPが半分以下の場合は、段が増える'); assert.ok(alive(a)); }
  { const { B, act } = setup('swallowfall'); const was = B.foes[0].shield; act(); assert.ok(B.foes[0].shield < was, '弱点でなくても、シールドが減る'); }
});
test('合体技の説明に、不明な値がない', () => { for (const id of ARTS) { assert.ok(SKILLS[id].desc.length > 20); for (const [k, v] of figures(id, 1)) assert.ok(k && v && !/undefined|NaN/.test(k + v), id); assert.ok(apexText(id).text); assert.ok(TIERS); assert.ok(PATHS[SKILLS[id].job]); } });
