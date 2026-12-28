// 装備の生成と、固有装備の効果を確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GEAR, AFFIXES, UNIQUES, SKILLS, JOBS, TIER_MAX, ENEMIES, MATERIALS, touches } from '../js/data.js';
import { derive, newChar, skillLevel, usableSkills, costOf } from '../js/chars.js';
import { skillOf } from '../js/powers.js';
import { affixPool, affixText, gearName, gearPrice, isTop, makeUnique, pickUnique, rangeOf, rollGear, tierOf } from '../js/items.js';
import { alive, makeBattle, startTurn, takeTurn } from '../js/battle.js';
import { figures, gearNotes } from '../js/skill-text.js';
import { WEAPON_ROW } from '../js/weapon-map.js';
import { makeRng } from '../js/rng.js';
import * as S from '../js/state.js';

const wear = (c, key, o = {}) => { const u = UNIQUES[key], it = { uid: 1, base: u.base, rarity: 4, stats: {}, affixes: [], unique: key, ...o }; c.equip[GEAR[u.base].slot] = it; return c; };
/** 指定した職業の1人と、固有装備による戦闘。会心と乱数の幅を除くため、判定は chance で指定する */
const fight = (job, keys, foes = ['wolf', 'wolf', 'wolf'], { skills = {}, chance = () => false, mates = [] } = {}) => {
  const c = newChar(1, 'あ', job); c.lv = 30; c.skills = skills; for (const k of [keys].flat()) wear(c, k); const all = [c, ...mates], rng = { ...makeRng(3), chance };
  for (const x of all) { const d = derive(x); x.hp = d.hp; x.tp = d.tp; } const B = makeBattle(all, foes, rng); B.queue = [B.allies[0], ...B.queue.filter((u) => u !== B.allies[0])]; return { c, B, rng, act: (cmd, bag) => takeTurn(B, cmd, rng, bag) };
};
const acts = (ev) => ev.filter((e) => e.t === 'act'), hits = (ev) => ev.filter((e) => e.t === 'dmg');

test('固有装備の定義が、存在する装備、付加性能、スキルを参照している', () => {
  for (const [key, u] of Object.entries(UNIQUES)) {
    assert.ok(GEAR[u.base], `${key} の元の装備`); assert.ok(u.text.endsWith('。') && u.tint && u.floor >= 1 && u.floor <= 5, key); assert.ok(u.alter || u.grant || u.on || u.open, `${key} の効果`);
    for (const [id, lo, hi] of u.fixed) { assert.ok(AFFIXES[id], `${key} の ${id}`); assert.ok(lo <= hi); }
    for (const id of touches(key)) assert.ok(SKILLS[id], `${key} の ${id}`); if (u.job) assert.ok(JOBS[u.job]);
  }
});
test('武器には、戦闘中に手に持つ絵がある', () => {
  const png = readFileSync(new URL('../assets/weapons.png', import.meta.url)), rows = png.readUInt32BE(20) / 32, need = [...Object.keys(GEAR).filter((k) => GEAR[k].slot === 'weapon'), ...Object.keys(UNIQUES).filter((k) => GEAR[UNIQUES[k].base].slot === 'weapon')];
  assert.deepEqual(need.filter((k) => !(WEAPON_ROW[k] < rows)), []);
});
test('深い階層ほど高い段階の装備が出現し、付加性能は範囲内に収まる', () => {
  const rng = makeRng(11), mean = [];
  for (let level = 1; level <= 7; level++) {
    let sum = 0; for (let i = 0; i < 300; i++) { const it = rollGear(rng, i, { level, unique: .1 }), g = GEAR[it.base]; sum += tierOf(it); assert.ok(tierOf(it) <= TIER_MAX && gearPrice(it) > 0 && gearName(it).length);
      for (const a of it.affixes) { const r = rangeOf(it, a); assert.ok(a.v >= r[0] && a.v <= r[1], `${it.base} ${a.id} ${a.v} ${r}`); assert.equal(isTop(it, a), r[1] > r[0] && a.v === r[1]); assert.ok(!affixText(a, it).includes('undefined')); if (!it.unique) assert.ok(affixPool(g, g.tier).some(([k]) => k === a.id)); } }
    mean.push(sum / 300);
  }
  for (let i = 1; i < mean.length; i++) assert.ok(mean[i] > mean[i - 1], mean.join()); assert.ok(mean[0] < 2 && mean[6] > 5);
});
test('特定の敵だけが落とす固有装備は、その敵からのみ入手できる', () => {
  const rng = makeRng(5), of = (level, from) => new Set(Array.from({ length: 400 }, () => pickUnique(rng, level, from)));
  assert.ok([...of(1, 'chest')].every((k) => !UNIQUES[k].from && UNIQUES[k].floor === 1)); const boss = of(7, 'dragon'); for (const k of ['dragonfang', 'dragonhorn', 'dragoneye', 'dragonclaw', 'rebirth']) assert.ok(boss.has(k)); assert.ok(![...of(7, 'lion')].some((k) => UNIQUES[k].from?.includes('dragon')));
});
test('段階の記録がない以前の固有装備も、そのまま使用できる', () => {
  const old = { uid: 3, base: 'sword2', rarity: 4, stats: { atk: 22 }, affixes: [{ id: 'agi', v: 4 }, { id: 'atkp', v: 12 }], unique: 'gale' }, c = newChar(1, 'あ', 'swordsman'); c.equip.weapon = old; c.skills = { whirl: 1 };
  assert.equal(tierOf(old), 2); assert.equal(gearName(old), '翠嵐（狼牙の剣）'); assert.ok(gearPrice(old) > 0); assert.ok(affixText(old.affixes[0], old).startsWith('速 +4')); assert.equal(skillOf(derive(c), 'whirl').repeat, 2);
});
test('未発見の素材を必要とする品は、店の一覧に品名を表示しない', () => {
  const g = S.newGame(), all = S.lockedGoods(g), deep = all.filter((d) => (d.tier || 1) > 2); assert.ok(all.every((d) => Object.keys(d.unlock).every((m) => MATERIALS[m]))); assert.ok(deep.length && deep.every((d) => !S.hinted(g, d)));
  g.mats[Object.keys(deep[0].unlock)[0]] = 1; assert.ok(S.hinted(g, deep[0]));
});

test('スキルの挙動が、固有装備によって変化する', () => {
  const s = (job, key, id) => { const c = wear(newChar(1, 'あ', job), key); return skillOf(derive(c), id); };
  assert.equal(s('swordsman', 'wildfire', 'flame').target, 'foes'); assert.equal(s('swordsman', 'moonrise', 'twinslash').hits, 4); assert.equal(s('swordsman', 'crimson', 'whirl').elem, 'fire'); assert.equal(s('guard', 'jaws', 'armbreak').hits, 2); assert.equal(s('mage', 'distant', 'chain').chain, SKILLS.chain.chain + 3); assert.equal(s('mage', 'sleet', 'icelance').hits, 4);
  assert.ok(s('swordsman', 'crimson', 'whirl').ail.burn(1) >= .2); assert.equal(SKILLS.twinslash.hits, 2, '元の定義は変化しない');
  const c = wear(newChar(1, 'あ', 'swordsman'), 'moonrise'), d = derive(c); assert.deepEqual(gearNotes(d, 'twinslash').map((x) => x.name), ['残月']); assert.ok(figures('twinslash', 1, skillOf(d, 'twinslash')).some(([, v]) => v.includes('×4回')));
});
test('未習得のスキルを使用できる固有装備は、該当する職業だけに働く', () => {
  const c = wear(newChar(1, 'あ', 'swordsman'), 'dragonfang'); assert.ok(usableSkills(c).includes('cleave')); assert.equal(skillLevel(c, 'cleave'), 1); assert.ok(!usableSkills(wear(newChar(2, 'い', 'mage'), 'whiteguard')).includes('fortress'));
});
test('消費TPを減らす効果は、上限の範囲で重複する', () => {
  const c = newChar(1, 'あ', 'mage'), n = costOf(c, 'firestorm'); wear(c, 'sage'); assert.equal(costOf(c, 'firestorm'), Math.round(n * .75)); wear(c, 'bloodpact'); assert.ok(costOf(c, 'firestorm') <= Math.ceil(n * .38)); assert.ok(costOf(c, 'firestorm') >= 1);
});
test('全体化、連続発動、続けて発動するスキル', () => {
  let r = fight('mage', 'firefly', undefined, { skills: { fire: 1 } }), ev = r.act({ type: 'skill', id: 'fire', target: 0 }); assert.equal(new Set(hits(ev).map((e) => e.i)).size, 3); assert.deepEqual(acts(ev)[0].gear, ['firefly']);
  r = fight('swordsman', 'gale', ['mask', 'mask'], { skills: { whirl: 1 } }); for (const f of r.B.foes) f.hp = f.max = 9999; ev = r.act({ type: 'skill', id: 'whirl' }); assert.equal(acts(ev).length, 2); assert.equal(hits(ev).length, 4);
  r = fight('mage', 'triad', ['mask'], { skills: { fire: 1 } }); r.B.foes[0].hp = r.B.foes[0].max = 9999; const tp = r.c.tp, cost = costOf(r.c, 'fire'); ev = r.act({ type: 'skill', id: 'fire', target: 0 }); assert.deepEqual(acts(ev).map((e) => e.skill), ['fire', 'ice']); assert.equal(r.c.tp, tp - cost);
  r = fight('swordsman', 'roar', ['mask'], { skills: { charge: 1 } }); r.B.foes[0].hp = r.B.foes[0].max = 9999; ev = r.act({ type: 'skill', id: 'charge' }); assert.deepEqual(acts(ev).map((e) => e.skill), ['charge', 'power']); assert.equal(r.B.allies[0].buff.charge, undefined);
});
test('敵が倒れた際の効果が、ほかの敵へ連鎖する', () => {
  const { B, act } = fight('mage', 'prairie', ['wolf', 'wolf', 'wolf'], { skills: { fire: 5 }, chance: (p) => p >= 1 }); B.foes[0].hp = 1; B.foes[0].ail.burn = 2; B.foes[1].hp = 1; B.foes[1].ail.burn = 2; B.foes[2].hp = B.foes[2].max = 9999; const ev = act({ type: 'skill', id: 'fire', target: 0 });
  assert.equal(acts(ev).filter((e) => e.move === 'burst').length, 2); assert.ok(!alive(B.foes[1]) && B.foes[2].ail.burn);
});
test('敵を倒した際の再行動は、1ターンに1度だけ発動する', () => {
  const { B, act } = fight('swordsman', 'mane'); for (const f of B.foes) f.hp = 1; let ev = act({ type: 'attack', target: 0 }); assert.ok(ev.some((e) => e.t === 'again')); assert.equal(B.queue[0], B.allies[0]); ev = act({ type: 'attack', target: 1 }); assert.ok(!ev.some((e) => e.t === 'again')); assert.notEqual(B.queue[0], B.allies[0]);
});
test('復帰、反射、状態異常の無効、開始時の強化', () => {
  let { c, B, rng } = fight('guard', ['rebirth', 'brier'], ['wolf'], { chance: () => false }); B.queue = [B.foes[0], B.allies[0]]; c.hp = 1; let ev = takeTurn(B, null, rng); assert.equal(ev.find((e) => e.t === 'revive' && e.gear === 'rebirth').hp, Math.round(derive(c).hp * .5)); assert.ok(ev.some((e) => e.move === 'thorns') && ev.some((e) => e.t === 'dmg' && e.side === 'f'));
  B.queue = [B.foes[0], B.allies[0]]; c.hp = 1; if (alive(B.foes[0])) { ev = takeTurn(B, null, rng); assert.ok(!alive(B.allies[0]), '復帰は、戦闘ごとに1度'); }
  assert.deepEqual(fight('mage', 'swiftband').B.allies[0].buff.haste, { v: 1.4, turns: 3 });
  ({ c, B, rng } = fight('healer', 'pure', ['mushroom'].filter((k) => ENEMIES[k]).concat('wolf').slice(0, 1), { chance: () => true })); for (let i = 0; i < 6 && !B.over; i++) { B.queue = [B.foes[0], B.allies[0]]; c.hp = 999; takeTurn(B, null, rng); assert.deepEqual(c.ail, {}); }
});
test('全種類の固有装備を身に着けて、戦闘を最後まで進められる', () => {
  const rng = makeRng(21), jobs = Object.keys(JOBS), foes = Object.keys(ENEMIES); let seen = new Set();
  for (const key of Object.keys(UNIQUES)) for (let n = 0; n < 10; n++) {
    const u = UNIQUES[key], kind = GEAR[u.base].kind, P = jobs.map((j, i) => { const c = newChar(i + 1, j, j); c.lv = 24; for (const id in SKILLS) if (SKILLS[id].job === j) c.skills[id] = rng.int(0, SKILLS[id].max); if (GEAR[u.base].slot !== 'weapon' ? kind === 'any' || JOBS[j].armor.includes(kind) : JOBS[j].weapon === kind) c.equip[GEAR[u.base].slot] = makeUnique(rng, 9, key, 5); const d = derive(c); c.hp = d.hp; c.tp = d.tp; return c; });
    const B = makeBattle(P, [rng.pick(foes), rng.pick(foes), rng.pick(foes)], rng), bag = { potion: 9 };
    for (let t = 0; t < 400 && !B.over; t++) {
      const a = B.queue[0]; let ev = startTurn(B, rng); if (!ev) { const able = a.side === 'a' ? usableSkills(a.ref, a.d).filter((id) => a.ref.tp >= costOf(a.ref, id, a.d)) : [], mine = able.filter((id) => touches(key).includes(id)), id = rng.pick(mine.length && rng.chance(.6) ? mine : able.length ? able : [null]), s = id && skillOf(a.d, id), tgt = s?.target === 'dead' ? B.allies.findIndex((x) => !alive(x)) : s?.other ? B.allies.findIndex((x) => x !== a && alive(x)) : rng.int(0, 2);
        ev = takeTurn(B, a.side === 'f' ? null : rng.chance(.1) ? { type: 'item', id: 'potion', target: a.i } : id && tgt >= 0 ? { type: 'skill', id, target: tgt } : { type: 'attack', target: 0 }, rng, bag); }
      for (const e of ev) { assert.ok(!('val' in e) || Number.isFinite(e.val), `${key} ${JSON.stringify(e)}`); for (const k of [e.gear].flat()) if (k) { assert.ok(UNIQUES[k]); seen.add(k); } } for (const x of B.allies) assert.ok(x.ref.hp >= 0 && x.ref.hp <= x.d.hp && x.ref.tp >= 0, key);
    }
    assert.ok(B.over, `${key} の戦闘が終了しない`);
  }
  assert.deepEqual(Object.keys(UNIQUES).filter((k) => UNIQUES[k].alter && !seen.has(k)), [], '演出が発生しない固有装備');
});
