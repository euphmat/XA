// 戦闘の再生の検査：命中ごとの分割、数字の色、全スキルと敵の全技の再生
import test from 'node:test';
import assert from 'node:assert/strict';
import { group, inkOf } from '../js/beats.js';
import { makeBattle, startTurn, takeTurn, trade, canTrade } from '../js/battle.js';
import { skillOf } from '../js/powers.js';
import { round } from './round.js';
import * as State from '../js/state.js';
import { SPIRITS } from '../js/spirits.js';
import { SKILLS, ENEMIES, ENEMY_ACTS, ITEMS, JOBS, skillsOf } from '../js/data.js';
import { derive, restore, usableSkills } from '../js/chars.js';
import { makeRng } from '../js/rng.js';
import { listen } from '../js/sound.js';

/* ---- 画面の代用品。描画の命令は受け流す ---- */
const CALLS = { getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }) };
const context = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : CALLS[k] || (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
const element = () => { const g = context(); return { width: 0, height: 0, dataset: {}, style: {}, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, append() {}, getContext: () => g }; };
globalThis.document = { createElement: element, getElementById: element, fonts: { check: () => true } }; globalThis.matchMedia = () => ({ matches: false });
const { app } = await import('../js/app.js'), { makeDemo } = await import('../js/demo.js'), { img } = await import('../js/gfx.js'), { makeArena } = await import('../js/arena.js'), { playTurn, MOVES } = await import('../js/moves.js');
const sheet = (w, h) => ({ width: w, height: h }); Object.assign(img, { weapons: sheet(192, 4096), back: { battle_1: sheet(640, 600) }, hero: Object.fromEntries(Object.keys(JOBS).map((k) => [k, sheet(2048, 192)])), foe: Object.fromEntries(Object.entries({ ...ENEMIES, ...SPIRITS }).map(([k, e]) => [k, sheet((e.size || 48) * 18, (e.size || 48) * 2)])) });

const team = (lv = 8, first) => {
  const g = State.newGame(), jobs = ['swordsman', 'guard', 'mage', 'healer']; (first && !jobs.includes(first) ? [first, ...jobs.slice(0, 3)] : jobs).forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g);
  for (const c of P) { c.lv = lv; for (const k in SKILLS) if (SKILLS[k].job === c.job) c.skills[k] = SKILLS[k].max; const d = derive(c); c.hp = d.hp; c.tp = d.tp; } return P;
};
/** 発動した際に、行動として再生するスキル。味方を守る後衛スキルと弱点解析は、行動ではなく、ダメージや敵の印として表示する */
const QUIET = ['shelter', 'aegisvow', 'standin', 'analyze'], moving = (id) => SKILLS[id].type !== 'passive' && !QUIET.includes(id);
const dmg = (ev) => ev.filter((e) => e.t === 'dmg');

test('多段攻撃は、1段ごとに命中が分かれる', () => {
  const act = { t: 'act', side: 'f', i: 0, kind: 'attack' }, b = group([act, { t: 'dmg', side: 'a', i: 1, val: 5, hit: 0 }, { t: 'ail', side: 'a', i: 1, kind: 'poison' }, { t: 'dmg', side: 'a', i: 1, val: 6, hit: 1 }, { t: 'die', side: 'a', i: 1 }, { t: 'dmg', side: 'f', i: 0, val: 3, dot: 'poison' }, { t: 'end' }]);
  assert.equal(b.length, 2); assert.deepEqual(b[0].beats.map((x) => x.events.map((e) => e.t)), [['dmg', 'ail'], ['dmg', 'die']]); assert.ok(b[1].tick && !b[1].act, '毒のダメージは、行動とは別に扱う');
});

test('スキルに hits を指定すると、段数分の命中になる', () => {
  SKILLS.power.hits = 3; const { hits } = skillOf(derive(team()[0]), 'power', SKILLS.power.max); assert.ok(hits > 3, '習得レベルの節目でも、段数が増える');
  try { const P = team(), rng = makeRng(1), B = makeBattle(P, ['stag'], rng), ev = round(B, [{ type: 'skill', id: 'power', target: 0 }], rng), seg = group(ev).find((s) => s.act?.skill === 'power'); assert.deepEqual(seg.beats.map((b) => b.hit), Array.from({ length: hits }, (_, n) => n)); } finally { delete SKILLS.power.hits; }
});

test('弱点は赤、耐性は青、会心は黄で表示し、重なった場合も判別できる', () => {
  assert.equal(inkOf({ weak: true }).tone, 'weak'); assert.equal(inkOf({ resist: true }).tone, 'resist'); assert.equal(inkOf({ crit: true }).tone, 'crit'); assert.equal(inkOf({}).tone, 'normal');
  const both = inkOf({ crit: true, weak: true }); assert.equal(both.tone, 'crit'); assert.equal(both.rim, 'weak'); assert.deepEqual(both.labels.map(([t]) => t), ['会心', '弱点']);
});

test('追加の属性ダメージにも、弱点と耐性の区別が付く', () => {
  const P = team(); P[0].equip.weapon.affixes = [{ id: 'efire', v: 9 }]; const rng = makeRng(2), B = makeBattle(P, ['stag'], rng), ev = round(B, [{ type: 'attack', target: 0 }], rng), x = dmg(ev).find((e) => e.extra);
  assert.equal(x.elem, 'fire'); assert.equal(x.weak, true);
});

/** 出来事の列を、毎秒60枚の間隔で最後まで再生する */
async function run(P, B, ev, before) {
  const S = makeArena(P, B, B.foes.map((_, i) => [40 + i * 30, 110])), shown = []; for (const z of before.z) S.enlist(z); for (const id of before.traps) S.lay(id); S.A.forEach((a, i) => { const { slot, ...o } = before.a[i]; Object.assign(a, o); S.seat(a, slot, 0); }); S.F.forEach((f, i) => Object.assign(f, before.f[i], { hide: before.f[i].hp <= 0 })); const num = S.num; S.num = (u, v, o) => { if (typeof v === 'number') shown.push(v); num(u, v, o); };
  const heard = []; listen((n) => heard.push(n)); let end = false, fail = null, t = 1000; playTurn(S, ev, { say() {}, status() {}, nameOf: () => '' }).then(() => { end = true; }, (e) => { fail = e; });
  for (let n = 0; n < 6000 && !end && !fail; n++) { S.frame(t += 1000 / 60); await null; await null; await null; await null; } if (fail) throw fail; assert.ok(end, '再生が終了しない');
  for (let n = 0; n < 60; n++) { S.frame(t += 1000 / 60); await null; await null; } listen(null); return { S, shown, heard };
}
const start = (P, B) => ({ a: P.map((c, i) => ({ hp: c.hp, bp: B.allies[i].bp, slot: B.allies[i].slot, ail: { ...c.ail } })), f: B.foes.map((f) => ({ hp: f.hp, shield: f.shield, broken: !!f.broken, ail: { ...f.ail } })), z: B.spirits.map((z) => ({ ...z })), traps: B.traps.map((t) => t.id) });

/** 再生した結果が、計算した結果と一致することを確認する */
async function replay(P, B, ev, before) {
  const { S, shown, heard } = await run(P, B, ev, before), want = ev.filter((e) => ['dmg', 'heal', 'tp'].includes(e.t)).map((e) => e.val);
  assert.deepEqual([...shown].sort((a, b) => a - b), [...want].sort((a, b) => a - b), '数字の過不足');
  const times = (n) => heard.filter((x) => x === n).length, all = dmg(ev); assert.equal(times('crit'), all.filter((e) => e.crit).length, '会心の音'); assert.ok(times('seep') >= all.filter((e) => e.poison).length, '毒の音'); assert.equal(times('vanish') + times('collapse'), ev.filter((e) => e.t === 'die').length, '倒れる音'); assert.ok(heard.length >= all.length + ev.filter((e) => e.t === 'act').length, '無音の行動');
  S.A.forEach((a, i) => { assert.equal(a.hp, P[i].hp); if (a.hp > 0) { assert.ok(Math.abs(a.ax) + Math.abs(a.ay) + a.alt < .01, `味方${i}が定位置に戻らない`); assert.equal(a.pose, null); assert.deepEqual(Object.keys(a.ail).sort(), Object.keys(P[i].ail).sort()); } });
  S.F.forEach((f, i) => { assert.equal(f.hp, B.foes[i].hp); assert.deepEqual(Object.keys(f.ail).sort(), Object.keys(B.foes[i].ail).sort()); if (f.hp > 0) assert.ok(Math.abs(f.ax) + Math.abs(f.ay) + f.alt < .01, `敵${i}が定位置に戻らない`); else assert.ok(f.hide); });
  const zs = S.Z.filter((z) => z && !z.leaving); assert.deepEqual(zs.map((z) => z.src.id).sort(), B.spirits.map((z) => z.id).sort(), '召喚獣の過不足'); for (const z of zs) assert.ok(!z.hide && Math.abs(z.ax) + Math.abs(z.ay) + z.alt < .01, `${z.src.id}が定位置に戻らない`); assert.deepEqual(S.traps.map((t) => t.id).sort(), B.traps.map((t) => t.id).sort(), '罠の過不足');
  assert.ok(S.dim < .01, '画面が暗いまま'); return S;
}

test('全スキル、敵の全技に専用の動きがあり、すべてのダメージを表示して定位置へ戻る', async () => {
  for (const id in SKILLS) if (moving(id)) assert.ok(MOVES[id], id); for (const id in ENEMY_ACTS) assert.ok(MOVES[id], id);
  const seen = new Set(), used = {};
  const plan = { swordsman: ['power', 'whirl', 'flame', null], guard: ['taunt', 'cover', 'smash', 'guard'], mage: ['fire', 'ice', 'volt', null], healer: ['heal', 'healall', 'venom', 'item'] };
  for (let n = 0; n < 16; n++) {
    const P = team(), rng = makeRng(n + 1), B = makeBattle(P, [['wolf', 'beetle', 'mask'], ['moth', 'moth', 'wolf'], ['guardian'], ['stag']][n % 4], rng), bag = { potion: 9 }; if (n < 8) B.foes.forEach((f) => { f.hp *= 5; f.max *= 5; });
    for (let k = 0; k < 4 && !B.over; k++) {
      if (n < 8) B.foes.forEach((f) => { const { acts } = ENEMIES[f.id]; f.e = { ...f.e, acts: [acts[k % acts.length]] }; }); // 敵の全技を確認するため、前半は長く戦わせ、技を順に使用させる
      const cmds = P.map((c, i) => { const id = plan[c.job][(k + n) % 4]; return c.hp <= 0 ? null : !id ? { type: 'attack', target: 0 } : id === 'guard' ? { type: 'guard' } : id === 'item' ? { type: 'item', id: 'potion', target: 1 } : { type: 'skill', id, target: SKILLS[id].target === 'ally' ? (i + 1) % 4 : 0 }; });
      const before = start(P, B), ev = round(B, cmds, rng, bag); ev.forEach((e) => { if (e.t === 'act') { seen.add(e.skill || e.move || e.kind); used[e.kind] = 1; } }); await replay(P, B, ev, before);
    }
  }
  for (const id of ['power', 'whirl', 'flame', 'smash', 'taunt', 'cover', 'fire', 'ice', 'volt', 'venom', 'heal', 'healall', 'attack', 'item', 'guard']) assert.ok(seen.has(id), `未確認の行動: ${id}`);
});

/** 敵の番を1つ処理し、再生まで確認する。使用した技の名称を返す */
async function foeTurn(P, B, rng, i = 0) { B.queue = [B.foes[i]]; const before = start(P, B), ev = startTurn(B, rng) || takeTurn(B, null, rng, {}); try { await replay(P, B, ev, before); } catch (e) { e.message = `${B.foes[i].id}：${ev[0].move || ev[0].kind}：${e.message}`; throw e; } return ev[0].move || ev[0].kind; }

test('すべての敵の、すべての技を最後まで再生できる', async () => {
  const seen = new Set();
  for (const id in ENEMIES) {
    const acts = new Set([ENEMIES[id].acts, ...(ENEMIES[id].phases || []).map((p) => p.acts)].flat().map(([k]) => k));
    for (const act of acts) for (const n of ENEMIES[id].boss ? [1] : [1, 3]) {
      const P = team(30), rng = makeRng(n + 3), B = makeBattle(P, Array(n).fill(id), rng); if (n > 1) P[1].hp = 0; if (n > 1) B.foes[1].hp = Math.ceil(B.foes[1].max * .3); B.foes[0].acts = [[act, 1]]; seen.add(await foeTurn(P, B, rng));
      if (ENEMY_ACTS[act].type === 'charge') { assert.equal(B.foes[0].plan, ENEMY_ACTS[act].next); for (const a of P) a.hp = Math.max(a.hp, 1); const next = await foeTurn(P, B, rng); assert.equal(next, ENEMY_ACTS[act].next); assert.ok(!B.foes[0].plan && !B.foes[0].buff.charge); seen.add(next); }
    }
  }
  for (const id in ENEMY_ACTS) assert.ok(seen.has(id), `未確認の技: ${id}`);
});

test('強敵とボスは、HPの減少に応じて段階が変化し、行動と能力が変わる', async () => {
  for (const id in ENEMIES) for (const [n, p] of (ENEMIES[id].phases || []).entries()) {
    const P = team(30), rng = makeRng(8), B = makeBattle(P, [id], rng), f = B.foes[0]; f.stage = n; f.hp = Math.floor(f.max * p.at); assert.equal(await foeTurn(P, B, rng), 'awaken'); assert.equal(f.acts, p.acts); for (const k in p.mods) assert.equal(f.buff[k].v, p.mods[k]);
    assert.notEqual(await foeTurn(P, B, rng), 'awaken', '同じ段階の変化を繰り返さない');
  }
});

test('麻痺させると、溜めていた力が失われる', async () => {
  const P = team(30), rng = { ...makeRng(3), chance: () => true }, B = makeBattle(P, ['golem'], makeRng(3)), f = B.foes[0]; f.acts = [['moongather', 1]]; await foeTurn(P, B, rng); assert.ok(f.plan && f.buff.charge); f.ail.stun = 2; assert.equal(await foeTurn(P, B, rng), 'stun'); assert.ok(!f.plan && !f.buff.charge && !f.buff.aegis);
});

test('使用するスキルを1種類ずつ、敵の数を変えて最後まで再生できる', async () => {
  for (const id in SKILLS) {
    const s = SKILLS[id]; if (['passive', 'rear'].includes(s.type)) continue;
    for (const [foes, tough] of [[['wolf', 'beetle', 'mask'], 40], [['wolf', 'moth'], .01], [['stag'], 1]]) {
      const P = team(8, s.job), me = P.findIndex((c) => c.job === s.job), mate = (me + 1) % 4, rng = makeRng(7), B = makeBattle(P, foes, rng); B.foes.forEach((f) => { f.hp = f.max = Math.max(1, Math.round(f.max * tough)); });
      P.forEach((c, i) => { if (i !== me) { c.tp = 0; c.hp = Math.ceil(c.hp / 3); c.ail = { poison: 2 }; } }); if (s.type === 'miracle' || s.target === 'dead') P[mate].hp = 0; P[me].tp = 999; for (const c of P) if (c.hp <= 0) c.ail = {};
      if (s.release || s.type === 'command') for (const x of ['undine', 'griffon']) { const alone = B.foes.map((f) => f.hp); B.queue = [B.allies[me]]; takeTurn(B, { type: 'skill', id: x, target: 0 }, rng, {}); B.over = null; B.foes.forEach((f, i) => { f.hp = alone[i]; f.ail = {}; }); }
      B.queue = [B.allies[me]]; const before = start(P, B), ev = startTurn(B, rng) || takeTurn(B, { type: 'skill', id, target: ['foe', 'foes'].includes(s.target) ? 0 : mate }, rng, {});
      assert.equal(ev[0].skill, id); assert.ok(!ev.some((e) => e.t === 'msg'), `${id}：使用できない`); try { await replay(P, B, ev, before); } catch (e) { e.message = `${id}（敵${foes.length}体）：${e.message}`; throw e; }
    }
  }
});

test('召喚獣の行動、期間の終了、罠の作動、死の宣告も、最後まで再生できる', async () => {
  for (const id of skillsOf('summoner').filter((k) => SKILLS[k].type === 'summon')) for (const foes of [['wolf', 'beetle', 'mask'], ['stag']]) {
    const P = team(8, 'summoner'), rng = makeRng(5), B = makeBattle(P, foes, rng); P.forEach((c) => { c.tp = 999; c.hp = Math.ceil(c.hp / 2); }); B.foes.forEach((f) => { f.hp = f.max = 1e6; }); B.queue = [B.allies[0], B.allies[1]]; takeTurn(B, { type: 'skill', id, target: 0 }, rng, {}); const [z] = B.spirits; assert.ok(z, id);
    for (const last of [false, true]) { B.queue = [z]; if (last) z.hp = 1; const before = start(P, B), ev = takeTurn(B, null, rng, {}); assert.equal(ev[0].move, z.id); assert.equal(ev.some((e) => e.t === 'leave'), last); await replay(P, B, ev, before); }
  }
  for (const id of ['snare', 'venomtrap', 'blastrap']) for (const seed of [1, 2, 3, 4]) {
    const P = team(8, 'archer'), rng = makeRng(seed), B = makeBattle(P, ['wolf', 'beetle', 'mask'], rng); P[0].tp = 999; B.foes.forEach((f) => { f.hp = f.max = seed === 4 ? 1 : 1e6; }); B.queue = [B.allies[0], B.foes[0], B.allies[1]]; takeTurn(B, { type: 'skill', id }, rng, {}); assert.equal(B.traps.length, 1);
    const before = start(P, B), ev = takeTurn(B, null, rng, {}); assert.equal(ev[0].move, `${id}_go`); assert.equal(B.traps.length, 0); await replay(P, B, ev, before);
  }
  for (const foes of [['wolf', 'beetle'], ['stag']]) { const P = team(8, 'reaper'), rng = makeRng(3), B = makeBattle(P, foes, rng); B.foes[0].ail.doom = 1; B.foes[0].dot = { doom: 50 }; B.queue = [B.allies[1]]; const before = start(P, B), ev = takeTurn(B, { type: 'guard' }, rng, {}); assert.ok(ev.some((e) => e.dot === 'doom')); await replay(P, B, ev, before); }
});

test('蘇生と逃走も、最後まで再生できる', async () => {
  const P = team(); P[0].hp = 0; const rng = makeRng(4), B = makeBattle(P, ['wolf'], rng), before = start(P, B), ev = round(B, [null, null, null, { type: 'skill', id: 'revive', target: 0 }], rng), { S } = await run(P, B, ev, before); assert.equal(S.A[0].hp, P[0].hp);
  for (const seed of [1, 2, 3, 4, 5, 6]) { const Q = team(), r = makeRng(seed), C = makeBattle(Q, ['beetle'], r), b = start(Q, C); await run(Q, C, round(C, () => ({ type: 'flee' }), r), b); }
});


test('戦闘で使用するすべてのアイテムを、最後まで再生できる', async () => {
  for (const id in ITEMS) {
    const it = ITEMS[id]; if (it.field) continue;
    for (const foes of [['wolf', 'beetle', 'mask'], ['wolf']]) {
      const P = team(), rng = makeRng(5), B = makeBattle(P, foes, rng), a = B.allies[0], bag = { [id]: 1 }; P[1].hp = it.revive ? 0 : 5; P[1].tp = 1; P[2].hp = 9; if (it.cure) P[1].ail = { poison: 3 };
      if (foes.length > 1) B.foes[1].hp = 1; B.queue = [a]; const before = start(P, B), ev = startTurn(B, rng) || takeTurn(B, { type: 'item', id, target: it.target === 'foe' ? 0 : 1 }, rng, bag);
      assert.equal(bag[id], 0, id); assert.equal(ev[0].item, id); try { if (it.escape) assert.equal(B.over, 'flee'); else await replay(P, B, ev, before); } catch (e) { e.message = `${id}：${e.message}`; throw e; }
      if (it.revive) assert.ok(P[1].hp > 0); if (it.group === 'attack') assert.equal(new Set(dmg(ev).map((e) => e.i)).size, it.target === 'foes' ? foes.length : 1, id); if (it.mods) assert.ok(Object.keys(it.mods).every((k) => B.allies[1].buff[k]), id);
    }
  }
});

/* ---- 8人編成、交代、ブレイク、ブースト ---- */
/** 8つの職業が1人ずつ参加する編成。後衛スキルは、上限まで習得する */
const crew = (turn, lv = 30) => { const g = State.newGame(), jobs = Object.keys(JOBS), l = [...jobs.slice(turn), ...jobs.slice(0, turn)]; for (const j of l) { const c = State.addChar(g, j, j, 0); c.lv = lv; for (const k in SKILLS) if (SKILLS[k].job === j) c.skills[k] = SKILLS[k].max; restore(c); } return State.party(g); };

test('交代、ブースト、ブレイク、後衛スキルを含む戦闘を、最後まで再生できる', async () => {
  const seen = new Set();
  for (let seed = 1; seed <= 16; seed++) {
    const P = crew(seed % 8), rng = makeRng(seed); if (seed % 2) P[1].ail = { poison: 3 };
    const B = makeBattle(P, [['wolf', 'beetle', 'mask'], ['stag'], ['centipede', 'treant'], ['golem']][seed % 4], rng), bag = { potion: 9 }; B.foes.forEach((f) => { f.hp = f.max *= seed % 3 ? 3 : 1 }); if (seed % 5 === 0) for (const a of B.allies) if (a.slot < 4) a.ref.hp = 1 + seed; // 前衛が倒れ、後衛が前に出る場合も含める
    const note = (ev) => { for (const e of ev) { seen.add(e.t === 'act' && e.rear ? e.skill : e.t); if (e.vow || e.t === 'store') seen.add(e.vow || e.id); } };
    for (let n = 0; n < 14 && !B.over; n++) {
      const before = start(P, B); let go = startTurn(B, rng), u = B.queue[0];
      if (!go) { if (u.side === 'a' && canTrade(B, u) && (u.numb || rng.chance(.45))) { u = trade(B); before.a.forEach((x, i) => { x.slot = B.allies[i].slot; }); seen.add('swap'); } const l = u.side === 'a' && usableSkills(u.ref).filter((k) => SKILLS[k].target !== 'dead'); go = takeTurn(B, u.side !== 'a' ? null : rng.chance(.5) ? { type: 'skill', id: rng.pick(l), target: rng.int(0, 3), boost: rng.int(0, 3) } : { type: 'attack', target: rng.int(0, 2), boost: rng.int(0, 3) }, rng, bag); }
      note(go); const { A, F } = await replay(P, B, go, before); A.forEach((a, i) => { assert.equal(a.slot, B.allies[i].slot, `味方${i}の枠`); assert.equal(a.bp, B.allies[i].bp, `味方${i}のBP`); }); F.forEach((f, i) => { if (f.hp > 0) { assert.equal(f.shield, B.foes[i].shield, `敵${i}のシールド`); assert.equal(!!f.broken, !!B.foes[i].broken, `敵${i}のブレイク`); } });
    }
  }
  for (const t of ['swap', 'step', 'rest', 'boost', 'shield', 'break', 'restore', 'store']) assert.ok(seen.has(t), `未確認の出来事: ${t}`); 
});

test('後衛スキルの実演は、全種類で、きっかけとなる場面から発動までを再生できる', async () => {
  globalThis.Image = class { constructor() { Object.assign(this, sheet(18 * 56, 112)); } set src(v) { queueMicrotask(() => this.onload()); } }; const g = State.newGame(); app.g = g; for (const j in JOBS) State.addChar(g, j, j, 0);
  for (const id in SKILLS) if (SKILLS[id].type === 'rear') for (const lv of [0, SKILLS[id].max]) for (const deep of [1, 40]) {
    const c = State.party(g).find((x) => x.job === SKILLS[id].job); c.lv = deep; c.skills = lv ? { [id]: lv } : {}; const demo = makeDemo(c, id, { rows: 220, foot: 160 }); let end = false, fail = null, t = 1000; demo.play().then(() => { end = true; }, (e) => { fail = e; });
    for (let n = 0; n < 4000 && !end && !fail; n++) { demo.frame(t += 1000 / 60); await null; await null; await null; await null; } if (fail) throw fail; assert.ok(end, `${id}の実演が終了しない`);
    assert.ok(demo.seen.some((e) => (e.t === 'act' && e.rear && e.skill === id) || e.vow === id || (e.t === 'store' && e.id === id)), `${id}が発動しない（Lv${deep}）`);
  }
});
