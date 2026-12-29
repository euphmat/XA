// 属性と状態異常の検査：定義の過不足、装備の付加性能への反映、状態異常ごとの効果
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ELEMENT, ELEMENTS, INFUSE, AIL_FX } from '../js/elements.js';
import { AILS } from '../js/ails.js';
import { ENEMIES, JOBS, SKILLS } from '../js/data.js';
import { MAP } from '../js/icon-map.js';
import { SOUNDS } from '../js/sounds.js';
import { makeBattle, startTurn, takeTurn } from '../js/battle.js';
import { FX } from '../js/skill-text.js';
import { makeRng } from '../js/rng.js';
import * as State from '../js/state.js';

globalThis.document ||= { createElement: () => ({ getContext: () => ({}), style: {} }) };
const { RAMP } = await import('../js/effects.js'), { INK, HUE } = await import('../js/numbers.js'), { ELEM_FX, AIL_GRAIN } = await import('../js/elem-fx.js');
const text = readFileSync(new URL('../js/effects.js', import.meta.url), 'utf8');

function setup(ids = ['stag'], seed = 1) {
  const g = State.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed), B = makeBattle(P, ids, rng);
  Object.assign(B.allies[2].ref.skills, { fire: 1, ice: 1, volt: 1 });
  for (const a of B.allies) { a.ref.tp = a.d.tp = 999; a.d.fx = { ...a.d.fx }; a.d.crit = -99; }
  const act = (u, cmd, r = rng) => { B.queue = [u, ...B.queue.filter((x) => x !== u)]; return startTurn(B, r) || takeTurn(B, cmd, r, {}); };
  return { B, rng, act };
}
const of = (ev, t) => ev.filter((e) => e.t === t), steady = (o = {}) => ({ ...makeRng(1), range: () => 1, chance: () => false, ...o });

test('すべての属性に、色、アイコン、命中の効果、命中音、接頭辞がある', () => {
  assert.ok(Object.keys(ELEMENT).length >= 11); for (const k of ['light', 'dark', 'water', 'wind', 'earth']) assert.ok(ELEMENTS[k], k);
  for (const [k, e] of Object.entries(ELEMENT)) {
    assert.ok(e.name && e.prefix && ['arms', 'nature', 'aether'].includes(e.kind), k); assert.match(e.tint, /^#[0-9a-f]{6}$/); assert.ok(e.ramp.length >= 4 && RAMP[k] === e.ramp, k); assert.ok(MAP[`s_${k}`], k); assert.equal(HUE[k]?.length, 4, k); assert.ok(ELEM_FX[k], k); assert.ok(SOUNDS[e.sound], k);
    assert.ok(FX[`p${k}`], k); if (e.kind !== 'arms') assert.ok(e.tone, k); if (e.ail) { assert.ok(AILS[e.ail[0]], k); assert.ok(FX[e.ail[1]], k); assert.equal(AIL_FX[e.ail[1]], e.ail[0]); }
  }
  for (const j in JOBS) assert.ok(ELEMENT[JOBS[j].elem], j); for (const k in SKILLS) if (SKILLS[k].elem) assert.ok(ELEMENT[SKILLS[k].elem], k);
  for (const k in ENEMIES) for (const el in ENEMIES[k].mod) assert.ok(ELEMENT[el], `${k}.${el}`);
});

test('すべての状態異常に、説明、アイコン、色、音、頭上の印がある', () => {
  for (const [k, a] of Object.entries(AILS)) {
    assert.ok(a.name && a.text.endsWith('。') && a.turns > 0, k); assert.ok(MAP[`s_${k}`], k); assert.ok(RAMP[a.ramp] && INK[a.tone], k); assert.ok(SOUNDS[a.sound] && (!a.tick || SOUNDS[a.tick]), k); assert.equal(a.tint.length, 4); assert.ok(AIL_GRAIN[k], k); assert.ok(new RegExp(`\\n  ${k}: \\[\\[`).test(text), k);
  }
});

test('通常攻撃に、すべての属性の追加ダメージを加えられる', () => {
  for (const el of INFUSE) { const { B, act } = setup(), a = B.allies[0]; a.d.fx[`e${el}`] = 20; B.foes[0].e = { ...B.foes[0].e, mod: { [el]: 1.5 } }; const [, more] = of(act(a, { type: 'attack', target: 0 }, steady()), 'dmg'); assert.equal(more.elem, el); assert.equal(more.val, 26); assert.ok(more.extra && more.weak); }
});

test('濡れている間は、雷と氷のダメージが増え、火傷を負わない', () => {
  const hit = (wet, id) => { const { B, act } = setup(); B.allies[2].d.mat = 300; if (wet) B.foes[0].ail.wet = 3; return of(act(B.allies[2], { type: 'skill', id, target: 0 }, steady()), 'dmg')[0].val; };
  for (const id of ['volt', 'ice']) assert.ok(Math.abs(hit(true, id) / hit(false, id) - 1.3) < .03, id); assert.equal(hit(true, 'fire'), hit(false, 'fire'));
  const { B, act } = setup(['wolf']), sure = steady({ chance: (p) => p > 0 }), f = B.foes[0]; f.hp = f.max = 9999; B.allies[2].d.fx.burn = 100; f.ail.wet = 3; act(B.allies[2], { type: 'skill', id: 'fire', target: 0 }, sure); assert.ok(!f.ail.burn);
  delete f.ail.wet; act(B.allies[2], { type: 'skill', id: 'fire', target: 0 }, sure); assert.ok(f.ail.burn); const old = SKILLS.volt.elem; SKILLS.volt.elem = 'water'; B.allies[2].d.fx.soak = 100;
  try { const ev = act(B.allies[2], { type: 'skill', id: 'volt', target: 0 }, sure), e = of(ev, 'ail').find((x) => x.kind === 'wet'); assert.deepEqual(e.wash, ['burn']); assert.ok(f.ail.wet && !f.ail.burn); } finally { SKILLS.volt.elem = old; }
});

test('暗闇では物理攻撃だけが外れる', () => {
  const { B, act } = setup(['stag']), blur = steady({ chance: (p) => p === .45 }), a = B.allies[0]; a.ref.ail.blind = 3;
  const ev = act(a, { type: 'attack', target: 0 }, blur); assert.ok(of(ev, 'miss')[0].blind); assert.equal(of(ev, 'dmg').length, 0); B.allies[2].ref.ail.blind = 3; assert.ok(of(act(B.allies[2], { type: 'skill', id: 'fire', target: 0 }, blur), 'dmg').length);
  const f = B.foes[0]; f.ail.blind = 3; f.acts = [['gore', 1]]; assert.ok(of(act(f, null, blur), 'miss').every((e) => e.blind));
});

test('裂傷は行動のたびに、呪いはダメージを与えた際に、本人がダメージを受ける', () => {
  const { B, act } = setup(['stag']), f = B.foes[0], a = B.allies[0]; f.acts = [['gore', 1]]; f.ail.bleed = 3; f.dot = { bleed: 25 }; let own = of(act(f, null, steady()), 'dmg').filter((e) => e.side === 'f'); assert.deepEqual(own.map((e) => [e.dot, e.val]), [['bleed', 25]]);
  delete f.ail.bleed; f.ail.curse = 3; f.dot = { curse: 5 }; for (const x of B.allies) x.ref.hp = x.d.hp = 500; const ev = act(f, null, steady()), given = of(ev, 'dmg').filter((e) => e.side === 'a').reduce((n, e) => n + e.val, 0); own = of(ev, 'dmg').filter((e) => e.side === 'f'); assert.equal(own[0].dot, 'curse'); assert.equal(own[0].val, Math.round(given * .5));
  a.ref.ail.curse = 3; const back = of(act(a, { type: 'attack', target: 0 }, steady()), 'dmg').filter((e) => e.side === 'a'); assert.equal(back[0].dot, 'curse'); assert.ok(back[0].val <= 60); assert.ok(!of(act(a, { type: 'guard' }, steady()), 'dmg').length, 'ダメージを与えない行動では、呪いは働かない');
});
