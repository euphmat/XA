// 真価（MAXブースト専用効果）の検査：全種の内容、発動の条件、割合の上限、BPと再行動の制限、強すぎる組み合わせ
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBattle, startTurn, takeTurn, alive } from '../js/battle.js';
import * as State from '../js/state.js';
import { SKILLS, JOBS } from '../js/data.js';
import { APEX } from '../js/apex.js';
import { mastered, sumOf } from '../js/rite.js';
import { derive } from '../js/chars.js';
import { apexText } from '../js/skill-text.js';
import { makeRng } from '../js/rng.js';

const USED = Object.keys(SKILLS).filter((id) => !['passive', 'rear'].includes(SKILLS[id].type));
/** 使用者が先頭に立つ戦闘。skills に [id, Lv] を指定した場合は、そのLvとする */
function setup(id, { ids = ['stag'], seed = 1, tough = 1e7, lv = SKILLS[id].max, boost = 3, more = {} } = {}) {
  const g = State.newGame(), job = SKILLS[id].job; [job, ...Object.keys(JOBS).filter((j) => j !== job)].forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed);
  for (const c of P) { c.lv = 50; c.skills = {}; c.drill = true; } Object.assign(P[0].skills, more); if (SKILLS[id].fuse) for (const k of SKILLS[id].fuse) P[0].skills[k] = SKILLS[k].max; else P[0].skills[id] = lv; for (const c of P) { const d = derive(c); c.hp = d.hp; c.tp = 999; }
  const B = makeBattle(P, ids, rng), a = B.allies[0], s = SKILLS[id]; B.foes.forEach((f) => { f.hp = f.max = tough; f.shield = f.guardMax = 99; f.e = { ...f.e, mod: {} }; }); const first = () => { B.queue = [a, ...B.queue.filter((x) => x !== a)]; };
  if (s.release || s.type === 'command') { a.bp = 0; P[0].skills.salamander ||= 1; first(); takeTurn(B, { type: 'skill', id: 'salamander', target: 0 }, rng, {}); } if (s.target === 'dead') B.allies[1].ref.hp = 0;
  const act = (n = boost) => { a.bp = Math.max(3, n); a.ref.tp = 999; first(); return startTurn(B, rng) || takeTurn(B, { type: 'skill', id, target: ['ally', 'dead'].includes(s.target) ? 1 : 0, boost: n }, rng, {}); };
  /** 罠が作動するまで進める */
  const until = () => { const ev = []; for (let k = 0; k < 40 && B.traps.length && !B.over; k++) { const u = B.queue[0]; ev.push(...(startTurn(B, rng) || takeTurn(B, u.side === 'a' ? { type: 'guard' } : null, rng, {}))); } return ev; };
  return { B, P, a, rng, act, until };
}
const peaks = (ev) => ev.filter((e) => e.apex), laid = (id) => SKILLS[id].type === 'trap' || !!SKILLS[id].snap;

test('使用するスキル190種と合体技24種のすべてに、固有の名称と内容の真価がある', () => {
  assert.equal(USED.length, 214); assert.deepEqual(Object.keys(APEX).sort(), [...USED].sort()); const names = USED.map((id) => apexText(id).name), kept = USED.map((id) => JSON.stringify({ ...APEX[id], name: 0 }));
  assert.equal(new Set(names).size, 214, `名称の重複：${names.filter((n, i) => names.indexOf(n) !== i)}`); assert.equal(new Set(kept).size, 214, `内容の重複：${USED.filter((id, i) => kept.indexOf(kept[i]) !== i)}`);
  for (const id of USED) { const { text } = apexText(id); assert.ok(text && text.length <= 90 && !/undefined|NaN|null|\[object/.test(text), `${id}：${text}`); }
});
test('真価は、最大まで習得したスキルを3段階のブーストで使用した場合だけ、1度発動する', () => {
  for (const id of USED) {
    const s = SKILLS[id], count = (o, n) => { const x = setup(id, o); const ev = x.act(n); return peaks(laid(id) ? ev.concat(x.until()) : ev); };
    const l = count({}, 3); assert.equal(l.length, 1, `${id}：${l.length}回`); assert.equal(l[0].apex, id); for (const n of [0, 1, 2]) assert.equal(count({}, n).length, 0, `${id}：ブースト${n}`); if (!s.fuse && s.max > 1) assert.equal(count({ lv: s.max - 1 }, 3).length, 0, `${id}：Lv不足`);
  }
});
test('装備による習得レベルの上昇は、真価の条件に含めない', () => { const c = { job: 'swordsman', skills: { power: SKILLS.power.max - 1 } }; assert.ok(!mastered(c, 'power')); c.skills.power++; assert.ok(mastered(c, 'power')); assert.ok(!mastered(c, 'attack')); });
test('追撃の割合は、本体の威力の延長に収まる', () => {
  const rate = []; for (const id of USED) for (const ids of [['stag'], ['wolf', 'beetle', 'mask']]) {
    let main = 0, more = 0; for (let q = 1; q <= 5; q++) { const x = setup(id, { ids, seed: q }); let ev = x.act(); if (laid(id)) ev = ev.concat(x.until()); let on = ''; for (const e of ev) { if (e.t === 'act') on = e.apex ? 'more' : e.skill === id || e.sprung === id || (SKILLS[id].spirit && SKILLS[id].spirit === e.move) ? 'main' : ''; else if (e.t === 'dmg' && e.side === 'f') { if (on === 'main') main += e.val; if (on === 'more') more += e.val; } } }
    if (main) { rate.push(more / main); assert.ok(more / main <= .95, `${id}（敵${ids.length}体）${(more / main).toFixed(2)}`); }
  }
  const mean = rate.reduce((a, b) => a + b, 0) / rate.length; assert.ok(mean > .1 && mean < .45, `平均 ${mean.toFixed(2)}`);
});
test('BPの回復は、消費した量を上回らず、再行動は1ターンに1度までとする', () => {
  for (const id of USED) { const { act, a } = setup(id), ev = act(); const own = ev.filter((e) => e.t === 'bp' && e.side === 'a' && e.i === a.i && e.val > 0).reduce((n, e) => n + (e.gain || 0), 0); assert.ok(a.bp <= 2, `${id}：使用後のBP ${a.bp}（回復 ${own}）`); }
  for (const id of USED.filter((k) => APEX[k].again || APEX[k].x?.[1]?.again)) { const { act, B, a } = setup(id); if (laid(id)) continue; act(); const n = B.queue.filter((x) => x === a).length; assert.ok(n <= 1, `${id} ${n}`); a.bp = 3; const ev = act(); assert.ok(!ev.some((e) => e.t === 'again') || !a.sped || B.queue.filter((x) => x === a).length <= 1, `${id}：2度目の再行動`); }
});
test('ブレイクの延長は、1回のブレイクにつき1度までとする', () => {
  const l = USED.filter((id) => APEX[id].hold || APEX[id].x?.[1]?.hold); assert.ok(l.length >= 3); for (const id of l) { const { B, act } = setup(id), f = B.foes[0]; f.broken = 2; act(); const once = f.broken; f.held = true; act(); act(); assert.ok(f.broken <= once && once <= 3, `${id} ${once} → ${f.broken}`); }
});
test('真価で敵を倒した場合も、戦闘は正しく終了する', () => { for (const id of USED) for (const tough of [1, 400]) { const { B, act, until } = setup(id, { ids: ['wolf', 'moth'], tough }); act(); if (laid(id)) until(); assert.ok(B.over === 'win' || B.foes.some(alive), id); } });
test('気合溜め、ブレイク、弱点、MAXブーストを重ねても、合体技が元のスキルから大きく離れない', () => {
  const most = (id) => { const s = SKILLS[id]; let sum = 0; for (let q = 1; q <= 6; q++) { const x = setup(id, { seed: q }), f = x.B.foes[0]; f.broken = 2; f.e = { ...f.e, mod: { [s.elem]: 1.5 } }; let ev = x.act(); if (laid(id)) ev = ev.concat(x.until()); sum += ev.filter((e) => e.t === 'dmg' && e.side === 'f').reduce((n, e) => n + e.val, 0); } return sum / 6; };
  for (const job in JOBS) { const own = USED.filter((id) => SKILLS[id].job === job && ['phys', 'magic'].includes(SKILLS[id].type) && !SKILLS[id].release), plain = Math.max(...own.filter((id) => !SKILLS[id].fuse).map(most)), arts = own.filter((id) => SKILLS[id].fuse); for (const id of arts) { const v = most(id) / plain; assert.ok(v < 1.8, `${id}は、${job}の最大の技の${v.toFixed(2)}倍`); assert.ok(sumOf(SKILLS[id]) > 1); } }
});
