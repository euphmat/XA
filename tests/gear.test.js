// 装備の生成、以前の版からの変換、固有効果、スキルの挙動の変化の検証
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GEAR, AFFIXES, SKILLS, JOBS, ENEMIES, MATERIALS, SLOTS } from '../js/data.js';
import { STAR_CAP, STAR_MAX } from '../js/gear.js';
import { affixRange } from '../js/affixes.js';
import { ARCANA, arcanaRange, effectOf, fits, touches } from '../js/arcana.js';
import { convertGear, migrateGear } from '../js/gear-migrate.js';
import { WEAPON_ROW } from '../js/weapon-map.js';
import { MAP } from '../js/icon-map.js';
import { STAND_IN } from '../js/icons.js';
import { STAT, affixArt } from '../js/gear-art.js';
import { affixPool, affixText, gearName, gearPrice, inUse, isTop, makeEffect, makeGear, markText, pickEffect, plainGear, qualityOf, rangeOf, rankOf, rollGear, starOf } from '../js/items.js';
import { costOf, derive, newChar, skillLevel, usableSkills } from '../js/chars.js';
import { skillOf } from '../js/powers.js';
import { figures, gearNotes } from '../js/skill-text.js';
import { alive, makeBattle, startTurn, takeTurn } from '../js/battle.js';
import { makeRng } from '../js/rng.js';
import * as S from '../js/state.js';

/** 固有効果 key の付いた装備を、空いている部位に身に着ける */
const wear = (c, key, o = {}) => {
  const ok = Object.keys(GEAR).filter((k) => fits(key, GEAR[k])), base = ok.find((k) => !c.equip[GEAR[k].slot]) || ok[0], g = GEAR[base], rng = makeRng(7); c.equip[g.slot] = { uid: 1, base, rarity: 0, stats: {}, affixes: [], effect: makeEffect(rng, key, g, 1, [c.job]), ...o }; return c;
};
/** 指定した職業の1人と、固有効果による戦闘。会心と乱数の幅を除くため、判定は chance で指定する */
const fight = (job, keys, foes = ['wolf', 'wolf', 'wolf'], { skills = {}, chance = () => false, mates = [] } = {}) => {
  const c = newChar(1, 'あ', job); c.lv = 30; c.skills = skills; c.drill = true; for (const k of [keys].flat()) wear(c, k); const all = [c, ...mates], rng = { ...makeRng(3), chance };
  for (const x of all) { const d = derive(x); x.hp = d.hp; x.tp = d.tp; } const B = makeBattle(all, foes, rng); B.queue = [B.allies[0], ...B.queue.filter((u) => u !== B.allies[0])]; return { c, B, rng, act: (cmd, bag) => takeTurn(B, cmd, rng, bag) };
};
const acts = (ev) => ev.filter((e) => e.t === 'act'), hits = (ev) => ev.filter((e) => e.t === 'dmg');

test('素体は、部位と種類ごとに★1〜★5がそろい、★10までの等級を扱える', () => {
  assert.equal(STAR_MAX, 10); assert.equal(STAR_CAP, 5); for (const [k, g] of Object.entries(GEAR)) { assert.ok(SLOTS[g.slot] && g.star >= 1 && g.star <= STAR_CAP && g.price > 0, k); for (const m of [g.mark].filter(Boolean)) assert.ok(AFFIXES[m.id] && !markText({ base: k }).includes('undefined'), k); }
  for (const set of new Set(Object.values(GEAR).map((g) => g.set))) assert.equal(new Set(Object.values(GEAR).filter((g) => g.set === set).map((g) => g.star)).size, STAR_CAP, set);
  const names = Object.values(GEAR).map((g) => g.name); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []); assert.equal(starOf({ base: 'sword1', rank: 20 }), 10);
});
test('付加性能の範囲は、等級とともに広がる', () => { for (const k in AFFIXES) { let was = [0, 0]; for (let s = 1; s <= STAR_MAX; s++) { const r = affixRange(k, s); assert.ok(r[0] >= 1 && r[0] <= r[1] && r[0] >= was[0] && r[1] >= was[1], `${k} ★${s} ${r}`); was = r; } } });
test('固有効果の定義が、存在するスキルを参照し、付けられる素体がある', () => {
  assert.ok(Object.keys(ARCANA).length > 100);
  for (const [key, a] of Object.entries(ARCANA)) {
    const base = Object.keys(GEAR).filter((k) => fits(key, GEAR[k])); assert.ok(base.length, `${key} の素体`); const e = effectOf({ base: base[0], effect: makeEffect(makeRng(1), key, GEAR[base[0]], 3) });
    assert.ok(e.text.endsWith('。') && !e.text.includes('undefined') && !e.name.includes('undefined') && e.tint && a.floor >= 1 && a.floor <= 25, key); assert.ok(e.alter || e.grant || e.on || e.open, `${key} の効果`); for (const id of touches(e)) assert.ok(SKILLS[id], `${key} の ${id}`); if (a.job) assert.ok(JOBS[a.job]);
    if (a.at) for (let s = 1; s <= STAR_CAP; s++) { const [lo, hi] = arcanaRange(key, s); assert.ok(lo >= 1 && lo <= hi, `${key} ★${s}`); }
  }
});
test('武器には、戦闘中に手に持つ絵がある', () => {
  const png = readFileSync(new URL('../assets/weapons.png', import.meta.url)), rows = png.readUInt32BE(20) / 32; assert.deepEqual(Object.keys(GEAR).filter((k) => GEAR[k].slot === 'weapon' && inUse(GEAR[k]) && !(WEAPON_ROW[k] < rows)), []);
});
test('深い階層ほど高い等級の装備が出現し、付加性能は範囲内に収まる', () => {
  const rng = makeRng(11), mean = [], open = new Set();
  for (let level = 1; level <= 27; level += 2) {
    let sum = 0; for (let i = 0; i < 300; i++) {
      const it = rollGear(rng, i, { level, unique: .1, jobs: i % 2 ? ['mage', 'guard'] : undefined }), g = GEAR[it.base]; sum += rankOf(it); assert.ok(starOf(it) <= STAR_CAP && gearPrice(it) > 0 && inUse(g) && !gearName(it).includes('undefined')); const q = qualityOf(it); assert.ok(q === null || (q >= 0 && q <= 100));
      for (const a of it.affixes) { open.add(a.id); const r = affixRange(a.id, g.star); if (a.up) assert.ok(a.v > r[1]); else if (a.id !== 'onhit') assert.ok(a.v >= r[0] && a.v <= r[1], `${it.base} ${a.id} ${a.v} ${r}`); if (!a.up && rangeOf(it, a)) assert.equal(isTop(it, a), r[1] > r[0] && a.v === r[1]); assert.ok(!affixText(a, it).includes('undefined') && !affixText(a, it).includes('{}'), a.id); assert.ok(affixPool(g, g.star).some(([k]) => k === a.id)); }
    }
    mean.push(sum / 300);
  }
  for (let i = 1; i < mean.length; i++) assert.ok(mean[i] > mean[i - 1] - .2, mean.join()); assert.ok(mean[0] < 2 && mean.at(-1) > 9); assert.deepEqual(Object.keys(AFFIXES).filter((k) => AFFIXES[k].w !== 0 && !open.has(k)), []);
});
test('固有効果は、通常の装備にごく稀に付与される', () => {
  const rng = makeRng(8), n = 12000; let got = 0; for (let i = 0; i < n; i++) if (rollGear(rng, i, { level: 5, unique: .015 }).effect) got++; assert.ok(got / n > .01 && got / n < .03, String(got / n)); for (let i = 0; i < 500; i++) assert.ok(!rollGear(rng, i, { level: 5 }).effect);
});
test('特定の敵に由来する固有効果は、その敵の戦利品だけに付く', () => {
  const rng = makeRng(5), of = (level, from) => new Set(Array.from({ length: 500 }, () => pickEffect(rng, level, from))); assert.ok([...of(1, 'chest')].every((k) => !ARCANA[k].from && ARCANA[k].floor === 1));
  const boss = of(27, 'dragon'); for (const k of ['dragonfang', 'dragonhorn', 'dragoneye', 'dragonclaw', 'rebirth']) assert.ok(boss.has(k)); assert.ok(![...of(27, 'lion')].some((k) => ARCANA[k].from?.includes('dragon')));
});
test('以前の版の装備は、性能を保ったまま変換される', () => {
  const gale = convertGear({ uid: 3, base: 'sword2', rarity: 4, stats: { atk: 22 }, affixes: [{ id: 'agi', v: 4 }, { id: 'atkp', v: 12 }, { id: 'efire', v: 9 }], unique: 'gale', tier: 6, lock: true }), c = newChar(1, 'あ', 'swordsman'); c.equip.weapon = gale; c.skills = { whirl: 1 };
  assert.deepEqual(gale, { uid: 3, base: 'sword4', rarity: 4, stats: { atk: 22 }, affixes: [{ id: 'agi', v: 4 }, { id: 'atkp', v: 12 }, { id: 'flat', v: 9, el: 'fire' }], lock: true, rank: 7, effect: { id: 'gale' } }); assert.equal(gearName(gale), 'ミスリルソード「ダブルスピン」'); assert.equal(starOf(gale), 4); assert.equal(skillOf(derive(c), 'whirl').repeat, 2);
  const g = S.migrate({ v: 1, flags: {}, floors: {}, depth: 1, gear: [{ uid: 1, base: 'charm10', rarity: 2, stats: { hp: 40 }, affixes: [{ id: 'vstun', v: 9 }] }, { uid: 2, base: 'helm4', rarity: 4, stats: { def: 15 }, affixes: [], unique: 'riches' }], roster: [{ ...newChar(1, 'あ', 'guard'), equip: { weapon: { uid: 4, base: 'mace5', rarity: 0, stats: { atk: 39 }, affixes: [] }, head: null, body: null, acc: null } }] });
  assert.deepEqual(g.gear.map((x) => x.base), ['charm19', 'riches']); assert.deepEqual(g.gear[0].affixes, [{ id: 'vs', v: 9, ail: 'stun' }]); assert.equal(g.roster[0].equip.weapon.base, 'mace7'); assert.equal(g.roster[0].equip.hand, null); const once = JSON.stringify(g); assert.equal(JSON.stringify(migrateGear(g)), once, '2度目の変換は行わない');
  for (const k of Object.keys(ARCANA)) if (GEAR[k]) assert.ok(GEAR[k].odd, k);
});
test('同じ固有効果は重複せず、値の大きい方だけが働く', () => {
  const c = newChar(1, 'あ', 'swordsman'), put = (slot, base, v) => { c.equip[slot] = { uid: 1, base, rarity: 0, stats: {}, affixes: [], effect: { id: 'momentum', v } }; }; put('weapon', 'sword1', 8); put('foot', 'shoes1', 11); assert.equal(derive(c).fx.momentum, 11);
});
test('変わり種と、装備できる職業がいない武器は、店に並ばない', () => { const g = S.newGame(); for (const m in MATERIALS) g.given[m] = 99; const l = S.shopGear(g); assert.ok(l.length > 50 && l.every((k) => !GEAR[k].odd && inUse(GEAR[k]))); });
test('未発見の素材を必要とする品は、店の一覧に品名を表示しない', () => {
  const g = S.newGame(), all = S.lockedGoods(g), deep = all.filter((d) => (d.rank || 1) > 2); assert.ok(all.every((d) => Object.keys(d.unlock).every((m) => MATERIALS[m]))); assert.ok(deep.length && deep.every((d) => !S.hinted(g, d)));
  g.mats[Object.keys(deep[0].unlock)[0]] = 1; assert.ok(S.hinted(g, deep[0]));
});

test('スキルの挙動が、固有効果によって変化する', () => {
  const s = (job, key, id) => { const c = wear(newChar(1, 'あ', job), key); return skillOf(derive(c), id); };
  assert.equal(s('swordsman', 'wildfire', 'flame').target, 'foes'); assert.equal(s('swordsman', 'moonrise', 'twinslash').hits, 4); assert.equal(s('swordsman', 'crimson', 'whirl').elem, 'fire'); assert.equal(s('guard', 'jaws', 'armbreak').hits, 2); assert.equal(s('mage', 'distant', 'chain').chain, SKILLS.chain.chain + 3); assert.equal(s('mage', 'sleet', 'icelance').hits, 4);
  assert.ok(s('swordsman', 'crimson', 'whirl').ail.burn(1) >= .2); assert.equal(SKILLS.twinslash.hits, 2, '元の定義は変化しない');
  const c = wear(newChar(1, 'あ', 'swordsman'), 'moonrise'), d = derive(c); assert.deepEqual(gearNotes(c, d, 'twinslash').map((x) => x.name), ['クアトロスラッシュ']); assert.ok(figures('twinslash', 1, skillOf(d, 'twinslash')).some(([, v]) => v.includes('×4回')));
});
test('未習得のスキルを使用できる固有効果は、該当する職業だけに働く', () => {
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
test('新職業の罠、召喚獣、HPの消費、見切り返しが、固有効果によって変化する', () => {
  const tough = (r) => { for (const f of r.B.foes) f.hp = f.max = 99999; return r; };
  let r = tough(fight('archer', 'trapper', ['wolf', 'wolf', 'wolf'], { skills: { snare: 1 } })); r.act({ type: 'skill', id: 'snare' }); assert.equal(r.B.traps.length, 1); r.B.queue = [r.B.foes[0], r.B.allies[0]]; let ev = takeTurn(r.B, null, r.rng); assert.equal(new Set(ev.filter((e) => e.t === 'dmg' && e.side === 'f').map((e) => e.i)).size, 3);
  r = tough(fight('archer', 'breathless', ['wolf'], { skills: { holdbreath: 1 } })); ev = r.act({ type: 'skill', id: 'holdbreath' }); assert.deepEqual(acts(ev).map((e) => e.skill), ['holdbreath', 'aimshot']);
  r = tough(fight('summoner', 'firepact', ['wolf'], { skills: { salamander: 1 } })); r.act({ type: 'skill', id: 'salamander', target: 0 }); assert.equal(r.B.spirits[0].hp, SKILLS.salamander.turns + 2);
  r = tough(fight('summoner', 'rubyeye', ['wolf'], { skills: { carbuncle: 1 } })); const plain = tough(fight('summoner', 'conductor', ['wolf'], { skills: { carbuncle: 1 } })); r.c.hp = plain.c.hp = 1; r.act({ type: 'skill', id: 'carbuncle' }); plain.act({ type: 'skill', id: 'carbuncle' }); assert.ok(r.c.hp - plain.c.hp >= Math.floor(r.B.allies[0].d.hp * .09));
  r = tough(fight('reaper', 'bloodoath', ['wolf'], { skills: { bloodscythe: 1 } })); const hp = r.c.hp; r.act({ type: 'skill', id: 'bloodscythe', target: 0 }); assert.equal(hp - r.c.hp, Math.round(r.B.allies[0].d.hp * .04));
  r = fight('dual', 'riposte', ['wolf'], { chance: () => true }); r.B.queue = [r.B.foes[0], r.B.allies[0]]; ev = takeTurn(r.B, null, r.rng); assert.ok(acts(ev).some((e) => e.name === 'カウンターステップ' && e.gear.includes('riposte')));
  assert.ok(usableSkills(wear(newChar(1, 'あ', 'reaper'), 'netherking')).includes('undying')); assert.equal(skillLevel(wear(newChar(1, 'あ', 'dual'), 'riposte'), 'counterstep'), 1);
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
test('防御、アイテム、攻撃の命中、ターンの終了に働く固有効果', () => {
  let r = fight('guard', ['stillness', 'bulwark']); r.c.tp = 0; let ev = r.act({ type: 'guard' }); assert.ok(r.c.tp > 0 && r.B.allies[0].cover >= .1 && acts(ev)[0].gear.length === 2);
  r = fight('healer', 'toadsage', undefined, { chance: () => true }); r.c.hp = 1; const bag = { potion: 1 }; ev = r.act({ type: 'item', id: 'potion', target: 0 }, bag); assert.equal(bag.potion, 1); assert.ok(ev.find((e) => e.t === 'heal').val >= 70);
  r = fight('swordsman', 'execute', ['wolf', 'wolf']); r.B.foes[0].max = 9999; r.B.foes[0].hp = 400; ev = r.act({ type: 'attack', target: 0 }); assert.ok(!alive(r.B.foes[0]) && ev.some((e) => e.slain === 'execute'));
  const c = wear(newChar(1, 'あ', 'mage'), 'aurora'), rng = makeRng(4); c.lv = 20; c.hp = derive(c).hp; const B = makeBattle([c], ['mask'], rng); B.foes[0].hp = B.foes[0].max = 9999; let all = []; while (B.turn < 2 && !B.over) { B.allies[0].ref.hp = B.allies[0].d.hp; all.push(...(startTurn(B, rng) || takeTurn(B, B.queue[0].side === 'f' ? null : { type: 'guard' }, rng))); } assert.ok(all.some((e) => e.move === 'halo') && B.foes[0].hp < 9999);
});
test('全種類の固有効果を身に着けて、戦闘を最後まで進められる', () => {
  const rng = makeRng(21), jobs = Object.keys(JOBS), foes = Object.keys(ENEMIES), seen = new Set();
  for (const key of Object.keys(ARCANA)) for (let n = 0; n < 6 || (n < 30 && ARCANA[key].alter && !seen.has(key)); n++) { // 発生が確率による効果は、発生するまで戦闘を追加する（最大30回）
    const team = Array.from({ length: 4 }, (_, i) => jobs[(i + n) % jobs.length]), must = ARCANA[key].job; if (must && !team.includes(must)) team[n % 4] = must; // 職業を限定する固有効果では、その職業を必ず編成する
    let mine = []; const P = team.map((j, i) => {
      const c = newChar(i + 1, j, j); c.lv = 60; for (const id in SKILLS) if (SKILLS[id].job === j) c.skills[id] = rng.int(0, SKILLS[id].max);
      const base = Object.keys(GEAR).filter((k) => fits(key, GEAR[k]) && (GEAR[k].slot === 'weapon' ? JOBS[j].weapon === GEAR[k].kind : GEAR[k].kind === 'any' || JOBS[j].armor.includes(GEAR[k].kind)));
      if (base.length) { const id = rng.pick(base), it = makeGear(rng, 9, id, { rarity: 2, effect: key, jobs: [j] }); c.equip[GEAR[id].slot] = it; mine.push(...touches(effectOf(it))); } const d = derive(c); c.hp = d.hp; c.tp = d.tp; return c; });
    const B = makeBattle(P, [rng.pick(foes), rng.pick(foes), rng.pick(foes)], rng), bag = { potion: 9 };
    for (let t = 0; t < 500 && !B.over; t++) {
      const a = B.queue[0]; let ev = startTurn(B, rng);
      if (!ev) {
        const able = a.side === 'a' ? usableSkills(a.ref, a.d).filter((id) => a.ref.tp >= costOf(a.ref, id, a.d) && (!(SKILLS[id].type === 'command' || SKILLS[id].release) || B.spirits.some((sp) => sp.owner === a))) : [], own = able.filter((id) => mine.includes(id)), id = rng.chance(.25) ? null : rng.pick(own.length && rng.chance(.7) ? own : able.length ? able : [null]), s = id && skillOf(a.d, id), tgt = s?.target === 'dead' ? B.allies.findIndex((x) => !alive(x)) : s?.other ? B.allies.findIndex((x) => x !== a && alive(x)) : s?.target === 'ally' ? a.i : 0;
        ev = takeTurn(B, a.side === 'f' ? null : rng.chance(.1) ? { type: 'item', id: 'potion', target: a.i } : rng.chance(.08) ? { type: 'guard' } : id && tgt >= 0 ? { type: 'skill', id, target: tgt } : { type: 'attack', target: 0 }, rng, bag);
      }
      for (const e of ev) { assert.ok(!('val' in e) || Number.isFinite(e.val), `${key} ${JSON.stringify(e)}`); for (const k of [e.gear, e.slain].flat()) if (k) { assert.ok(ARCANA[k], `${key} ${k}`); seen.add(k); } if (e.gear) assert.ok([e.gear].flat().every(Boolean), key); } for (const x of B.allies) assert.ok(x.ref.hp >= 0 && x.ref.hp <= x.d.hp && x.ref.tp >= 0 && x.ref.tp <= x.d.tp, key);
    }
    assert.ok(B.over, `${key} の戦闘が終了しない`);
  }
  assert.deepEqual(Object.keys(ARCANA).filter((k) => ARCANA[k].alter && !seen.has(k)), [], '演出が発生しない固有効果');
});
test('装備の表示に使用するアイコンが、全ての能力値、付加性能、特性、固有効果にある', () => {
  const rng = makeRng(23), miss = new Set(), seen = new Set(), check = (id) => { if (!MAP[id] && !MAP[STAND_IN[id]]) miss.add(id); };
  for (const [id] of Object.values(STAT)) check(id); for (const g of Object.values(GEAR)) if (g.mark) check(affixArt(g.mark));
  for (let i = 0; i < 9000; i++) { const it = rollGear(rng, i, { level: 1 + (i % 27), unique: .3, luck: 100 }); for (const a of it.affixes) { seen.add(a.id); check(affixArt(a)); } if (it.effect) check(effectOf(it).art); }
  assert.deepEqual([...miss], []); assert.deepEqual(Object.keys(AFFIXES).filter((k) => AFFIXES[k].w !== 0 && !seen.has(k)), []);
});
