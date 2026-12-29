// 隊列、BP、ブースト、シールド、ブレイク、後衛スキルの検査
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBattle, opening, startTurn, takeTurn, trade, canTrade, mateOf, frontOf, rearOf, modOf, alive } from '../js/battle.js';
import * as S from '../js/state.js';
import { SKILLS, REAR, JOBS, ENEMIES, ELEMENT } from '../js/data.js';
import { skillOf } from '../js/powers.js';
import { GROWTH } from '../js/growth.js';
import { figures, growthText, boostText } from '../js/skill-text.js';
import { FRONT, PARTY_MAX, BP, BREAK, REST, WEAK, isFront, across, matchup } from '../js/rules.js';
import { derive, learn, restore } from '../js/chars.js';
import { makeRng } from '../js/rng.js';

const of = (ev, t) => ev.filter((e) => e.t === t), sum = (ev) => of(ev, 'dmg').reduce((n, e) => n + e.val, 0);
/** 乱数の幅と、会心や回避などの偶然をなくす */
const steady = (o = {}) => ({ ...makeRng(1), range: () => 1, chance: (p) => p >= 1, next: () => .5, ...o });
/** jobs は枠の順（null は空き枠）。skills は、職業ごとの習得レベル */
function setup(jobs, skills = {}, ids = ['stag'], rng = steady(), { hp = 1e6 } = {}) {
  const line = jobs.map((job, i) => { if (!job) return null; const g = S.newGame(), c = S.addChar(g, `${job}${i}`, job, 0); c.lv = 30; c.skills = { ...skills[job] }; for (const k in c.equip) c.equip[k] = null; restore(c); c.tp = 999; return c; });
  const B = makeBattle(line, ids, rng); if (hp) B.foes.forEach((f) => { f.hp = f.max = hp; });
  return { B, rng, line, act: (a, cmd) => { B.queue = [a, ...B.foes.filter(alive)]; return startTurn(B, rng) || takeTurn(B, cmd, rng, { potion: 9 }); }, foe: (id) => { const f = B.foes[0]; f.e = { ...f.e, acts: [[id, 1]] }; B.queue = [f, ...frontOf(B)]; return startTurn(B, rng) || takeTurn(B, null, rng, {}); },
    /** 全員が防御し、次のターンへ進む */
    pass: () => { const ev = [], t = B.turn; B.queue = [B.queue[0]?.side === 'a' ? B.queue[0] : frontOf(B)[0]]; while (B.turn === t && !B.over) ev.push(...(startTurn(B, rng) || takeTurn(B, { type: 'guard' }, rng, {}))); return ev; } };
}
const EIGHT = ['swordsman', 'guard', 'dual', 'reaper', 'archer', 'healer', 'mage', 'summoner'], HIT = { type: 'attack', target: 0 };

/* ---- 編成 ---- */
test('初めから開始すると、8つの職業が1人ずつ、前衛4人と後衛4人に並ぶ', () => {
  const g = S.newGame(); S.enroll(g); assert.equal(g.roster.length, 8); assert.equal(S.party(g).length, PARTY_MAX); assert.deepEqual(new Set(g.roster.map((c) => c.job)), new Set(Object.keys(JOBS))); assert.equal(new Set(g.roster.map((c) => c.name)).size, 8);
  for (const c of g.roster) { const [first] = REAR[c.job]; assert.equal(c.skills[first], 1, `${c.job}は、最初の後衛スキルを習得している`); assert.equal(c.hp, derive(c).hp); }
});
test('編成は枠を指定して入れ替えられ、空いている枠を含めて保存される', () => {
  const g = S.newGame(); S.enroll(g); const [a, b] = [g.roster[0], g.roster[4]]; assert.equal(S.slotOf(g, a), 0); assert.equal(S.slotOf(g, b), 4); S.assign(g, 0, b); assert.equal(S.slotOf(g, b), 0); assert.equal(S.slotOf(g, a), 4, '相手と入れ替わる');
  S.assign(g, 6, null); assert.equal(S.party(g).length, 7); assert.equal(S.line(g)[6], null); assert.equal(S.vacancy(g), 6); const h = S.migrate(JSON.parse(JSON.stringify(g))); assert.deepEqual(S.line(h).map((c) => c?.name), S.line(g).map((c) => c?.name));
});
test('4人までの編成で保存したデータは、4人が前衛に入り、後衛は空いた状態で再開できる', () => {
  const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer', 'archer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); const old = JSON.parse(JSON.stringify(g)); old.party = old.party.slice(0, 4); for (const c of old.roster) { c.skills = {}; c.sp = 3; } delete old.lineV; delete old.tried; delete old.flags.news8;
  const h = S.migrate(old); assert.deepEqual(S.line(h).map((c) => c?.name ?? null), ['隊員0', '隊員1', '隊員2', '隊員3', null, null, null, null]); for (const c of h.roster) { assert.equal(c.skills[REAR[c.job][0]], 1); assert.equal(c.sp, 3); } assert.ok(h.flags.news8); assert.deepEqual(S.migrate(JSON.parse(JSON.stringify(h))), h, '2度目の変換では変化しない');
});

/* ---- 前衛と後衛、交代 ---- */
test('行動するのは前衛と敵だけで、後衛は行動順に加わらない', () => {
  const { B } = setup(EIGHT); assert.deepEqual(frontOf(B).map((a) => a.slot), [0, 1, 2, 3]); assert.deepEqual(rearOf(B).map((a) => a.slot), [4, 5, 6, 7]); for (const l of [B.queue, B.next]) { assert.equal(l.length, FRONT + 1); assert.ok(l.every((u) => u.side === 'f' || isFront(u.slot))); }
});
test('敵の攻撃は、単体も全体も、後衛には届かない', () => {
  for (const id of ['bite', 'stomp', 'flash'].filter((k) => k)) for (let seed = 1; seed < 25; seed++) { const s = setup(EIGHT, {}, ['stag'], makeRng(seed)), ev = s.foe(['bite', 'stomp'].includes(id) ? id : 'stomp'), hit = [...of(ev, 'dmg'), ...of(ev, 'miss')].filter((e) => e.side === 'a'); assert.ok(hit.length); assert.ok(hit.every((e) => isFront(s.B.allies[e.i].slot))); }
});
test('番を迎えた味方は、真後ろの後衛と何度でも交代でき、番は前に出た味方が引き継ぐ', () => {
  const { B, rng } = setup(EIGHT), a = B.allies[2], b = B.allies[6]; B.queue = [a, B.foes[0]]; assert.equal(startTurn(B, rng), null); assert.equal(mateOf(B, a), b); assert.ok(canTrade(B)); assert.equal(trade(B), b); assert.equal(B.queue[0], b); assert.deepEqual([a.slot, b.slot], [6, 2]); assert.ok(B.next.includes(b) && !B.next.includes(a));
  assert.equal(trade(B), a); assert.deepEqual([a.slot, b.slot], [2, 6]); trade(B); const turn = B.turn, ev = takeTurn(B, HIT, rng, {}); assert.equal(ev.find((e) => e.t === 'act' && !e.rear).i, b.i); assert.equal(B.turn, turn, '交代では、番を消費しない'); assert.equal(B.queue[0], B.foes[0]);
});
test('後衛が空いている列と、戦闘不能の仲間とは、交代できない', () => {
  const { B } = setup(['swordsman', 'guard', null, null, 'mage', null, null, null]); B.queue = [B.allies[1]]; assert.equal(canTrade(B), false); assert.equal(trade(B), null); B.allies[2].ref.hp = 0; B.queue = [B.allies[0]]; assert.equal(trade(B), null);
});
test('麻痺で動けない場合でも、真後ろの後衛と交代すれば行動できる', () => {
  const { B, rng } = setup(EIGHT, {}, ['stag'], steady({ chance: (p) => p >= .6 })), a = B.allies[0]; a.ref.ail.stun = 2; B.queue = [a, B.foes[0]]; assert.equal(startTurn(B, rng), null); assert.ok(a.numb); const b = trade(B); assert.ok(of(takeTurn(B, HIT, rng, {}), 'dmg').length); assert.equal(b.slot, 0);
  const s = setup(EIGHT, {}, ['stag'], steady({ chance: (p) => p >= .6 })); s.B.allies[0].ref.ail.stun = 2; const ev = s.act(s.B.allies[0], HIT); assert.equal(ev[0].kind, 'stun'); assert.equal(of(ev, 'dmg').length, 0);
});
test('前衛が倒れると、真後ろの後衛が前に出て、次のターンから行動する。全員が倒れると敗北する', () => {
  const s = setup(EIGHT); s.B.allies[0].ref.hp = 1; s.B.allies[0].taunt = 99; s.B.allies.slice(1, 4).forEach((a) => { a.buff.veil = { v: 9, turns: 9 }; }); let ev = []; for (let n = 0; n < 30 && alive(s.B.allies[0]); n++) { s.rng.next = () => (n % 10) / 10; ev = s.foe('bite'); } assert.ok(!alive(s.B.allies[0])); const e = of(ev, 'step')[0]; assert.deepEqual([e.i, e.slot, e.with], [4, 0, 0]); assert.equal(s.B.allies[4].slot, 0); assert.equal(s.B.allies[0].slot, 4); assert.ok(s.B.next.includes(s.B.allies[4]) && !s.B.queue.includes(s.B.allies[4])); assert.equal(s.B.over, null);
  const t = setup(['mage', null, null, null, 'healer', null, null, null]); t.B.allies.forEach((a) => { a.ref.hp = 1; }); for (let n = 0; n < 4 && !t.B.over; n++) t.foe('stomp'); assert.equal(t.B.over, 'lose');
});
test('戦闘の開始時に前衛が空いているか、戦闘不能の場合は、後衛が前に出る', () => {
  const line = setup(EIGHT).line; line[1].hp = 0; line[2] = null; const B = makeBattle(line, ['wolf'], makeRng(1)); assert.deepEqual(frontOf(B).map((a) => a.ref.job).sort(), ['healer', 'mage', 'reaper', 'swordsman']); assert.equal(B.queue.length, 5);
});

/* ---- 回復とBP ---- */
test('後衛は毎ターン、HPとTPが回復する。BPは、前衛と後衛の全員が1ずつ得る', () => {
  const s = setup(EIGHT); for (const a of s.B.allies) { a.ref.hp = 10; a.ref.tp = 0; assert.equal(a.bp, BP.start); } const ev = s.pass(); assert.equal(of(ev, 'rest').length, 1);
  for (const a of s.B.allies) { assert.equal(a.bp, BP.start + BP.gain, a.name); if (isFront(a.slot)) assert.equal(a.ref.hp, 10); else { assert.equal(a.ref.hp, 10 + Math.round(a.d.hp * REST.hp)); assert.equal(a.ref.tp, Math.max(1, Math.round(a.d.tp * REST.tp))); } }
  for (let n = 0; n < 8; n++) s.pass(); assert.ok(s.B.allies.every((a) => a.bp === BP.max), '上限を超えない');
});
test('後衛にいる間は、毒と火傷のダメージを受けない', () => {
  const s = setup(EIGHT); for (const a of s.B.allies) a.ref.ail = { poison: 3, burn: 3 }; const ev = s.pass(), hurt = of(ev, 'dmg').filter((e) => e.side === 'a'); assert.equal(hurt.length, 8); assert.ok(hurt.every((e) => isFront(s.B.allies[e.i].slot))); assert.ok(s.B.allies.every((a) => a.ref.ail.poison === 2), '残りの期間は、後衛でも減少する');
});

/* ---- 弱点、シールド、ブレイク ---- */
test('すべての敵に、シールドと、1つ以上の弱点がある', () => { for (const [id, e] of Object.entries(ENEMIES)) { assert.ok(Number.isInteger(e.shield) && e.shield >= 1 && e.shield <= 20, id); const weak = Object.keys(e.mod).filter((k) => e.mod[k] > 1); assert.ok(weak.length >= 2, id); assert.ok(weak.some((k) => ELEMENT[k].kind === 'arms') || weak.length > 1, id); for (const p of e.phases || []) if (p.mod) assert.ok(Object.values(p.mod).some((v) => v > 1), `${id}の段階`); } });
test('弱点を突くとダメージが1.3倍になり、1回の命中ごとにシールドを1減らす', () => {
  const hit = (v) => { const s = setup(EIGHT); s.B.foes[0].e = { ...s.B.foes[0].e, mod: { cut: v } }; s.B.foes[0].shield = 9; return [of(s.act(s.B.allies[0], HIT), 'dmg')[0], s.B.foes[0].shield]; }; const [plain, keep] = hit(1), [weak, less] = hit(1.8); assert.equal(keep, 9); assert.equal(less, 8); assert.ok(weak.weak && Math.abs(weak.val / plain.val - WEAK) < .02); assert.equal(matchup({ fire: 2 }, 'fire'), WEAK); assert.equal(matchup({ fire: .5 }, 'fire'), .5);
  const s = setup(EIGHT); s.B.foes[0].e = { ...s.B.foes[0].e, mod: { cut: 1.3 } }; s.B.foes[0].shield = 9; assert.equal(of(s.act(s.B.allies[2], HIT), 'dmg').length, 2); assert.equal(s.B.foes[0].shield, 7, '双剣士は2回命中する');
});
test('シールドが0になるとブレイクし、そのターンと次のターンは行動できず、受けるダメージが増える', () => {
  const s = setup(EIGHT), f = s.B.foes[0]; f.e = { ...f.e, mod: { cut: 1.3 } }; f.shield = 1; f.plan = 'gore'; f.brace = []; f.buff.charge = { v: 1, turns: 9 }; const [a, b] = s.B.allies; s.B.queue = [a, f, b]; s.B.next = [a, f, b]; startTurn(s.B, s.rng); const ev = takeTurn(s.B, HIT, s.rng, {});
  assert.equal(of(ev, 'break').length, 1); assert.equal(f.broken, BREAK.turns); assert.ok(!f.plan && !f.buff.charge, '溜めていた力を失う'); assert.ok(!s.B.queue.includes(f)); f.e.mod = {}; const more = of(s.act(a, HIT), 'dmg')[0].val, turns = f.broken; f.broken = 0; const plain = of(s.act(a, HIT), 'dmg')[0].val; f.broken = turns; assert.ok(Math.abs(more / plain - BREAK.mul) < .02);
  s.B.next = [a, f, b]; const t = s.B.turn; s.B.queue = [b]; s.pass(); assert.equal(s.B.turn, t + 1); assert.ok(!s.B.queue.includes(f), '次のターンも行動できない'); s.pass(); assert.ok(s.B.queue.includes(f), '2ターン後には行動する'); assert.equal(f.shield, f.guardMax); assert.equal(f.broken, 0);
});

/* ---- ブースト ---- */
test('ブーストはBPを消費し、通常攻撃は回数が、スキルは威力が増える', () => {
  const total = (cmd, boost, bp = 5) => { const s = setup(EIGHT, { swordsman: { power: 1 } }); s.B.foes[0].e = { ...s.B.foes[0].e, mod: {} }; s.B.allies[0].bp = bp; const ev = s.act(s.B.allies[0], { ...cmd, boost }); return { n: of(ev, 'dmg').length, v: sum(ev), bp: s.B.allies[0].bp }; }, base = total(HIT, 0);
  for (const n of [1, 2, 3]) { const x = total(HIT, n); assert.equal(x.n, 1 + n); assert.equal(x.bp, 5 - n); assert.ok(Math.abs(x.v / base.v - (1 + n)) < .02); } assert.equal(total(HIT, 3, 1).n, 2, '所持するBPまで'); const skill = { type: 'skill', id: 'power', target: 0 }, one = total(skill, 0), max = total(skill, 3); assert.equal(max.n, one.n); assert.ok(max.v / one.v > 3 && max.v / one.v < 3.8);
});
test('ブーストすると、強化の期間が延び、最大では2段階分の効果になる', () => {
  const s = setup(['healer', 'swordsman', null, null, null, null, null, null], { healer: { cheer: 1 } }), [a, b] = s.B.allies, n = SKILLS.cheer.turns, v = SKILLS.cheer.mods.might(1); a.bp = 5; s.act(a, { type: 'skill', id: 'cheer', boost: 1 }); assert.equal(b.buff.might.turns, n + 1); assert.ok(Math.abs(b.buff.might.v - v) < 1e-9);
  const t = setup(['healer', 'swordsman', null, null, null, null, null, null], { healer: { cheer: 1 } }); t.B.allies[0].bp = 5; t.act(t.B.allies[0], { type: 'skill', id: 'cheer', boost: 3 }); const top = modOf(t.B.allies[1], 'might', 1); assert.equal(t.B.allies[1].buff.might.turns, n + 3); assert.ok(top > v); for (let k = 0; k < 3; k++) { t.act(t.B.allies[0], { type: 'skill', id: 'cheer' }); assert.ok(Math.abs(modOf(t.B.allies[1], 'might', 1) - top) < 1e-9, '2段階を超えない'); }
});
test('発動しなかった場合と、防御や道具では、BPを消費しない', () => {
  const s = setup(EIGHT, { swordsman: { power: 1 } }), a = s.B.allies[0]; a.bp = 4; a.ref.tp = 0; s.act(a, { type: 'skill', id: 'power', target: 0, boost: 2 }); assert.equal(a.bp, 4); for (const cmd of [{ type: 'guard', boost: 3 }, { type: 'item', id: 'potion', target: 0, boost: 3 }]) { s.act(a, cmd); assert.equal(a.bp, 4, cmd.type); }
});

/* ---- 後衛スキル ---- */
test('各職業に後衛スキルが4つずつあり、説明と数値がそろい、後衛にいる間だけ働く', () => {
  const kinds = ['turn', 'follow', 'enter', 'swap', 'mate', 'aura', 'rest', 'spirit', 'kill', 'avenge', 'save']; for (const job in JOBS) for (const id of REAR[job]) { const s = SKILLS[id]; assert.equal(s.job, job); assert.ok(kinds.includes(s.rear), id); assert.ok(s.desc.endsWith('。'), id); for (const n of [1, s.max]) { const l = figures(id, n); assert.ok(l.length, id); assert.ok(l.every(([k, v]) => k && v && !/undefined|NaN/.test(k + v)), id); } }
  const s = setup(['archer', 'guard', null, null, null, null, null, null], { archer: { coverfire: 5 } }); assert.equal(of(opening(s.B, s.rng), 'act').length, 0, '前衛にいるアーチャーは、援護射撃を行わない');
});
test('援護射撃は、アーチャーが後衛にいれば、毎ターン必ず発動する', () => {
  for (let seed = 1; seed < 12; seed++) for (const [n, shots] of [[1, 1], [3, 2], [5, 3]]) { const s = setup(EIGHT, { archer: { coverfire: n } }, ['stag'], makeRng(seed)); for (const ev of [opening(s.B, s.rng), s.pass(), s.pass()]) { const a = of(ev, 'act').filter((e) => e.skill === 'coverfire'); assert.equal(a.length, 1); assert.ok(a[0].rear); assert.equal(ev.filter((e) => (e.t === 'dmg' || e.t === 'miss') && e.side === 'f' && !e.dot).length, shots); } }
});
test('追撃は、前の味方が攻撃した敵を狙い、シールドは1度だけ減らす', () => {
  const s = setup(EIGHT, { archer: { linkshot: 5 } }, ['wolf', 'wolf'], steady({ chance: (p) => p >= .75 })); s.B.foes.forEach((f) => { f.e = { ...f.e, mod: { stab: 1.3 } }; f.shield = 9; }); const ev = s.act(s.B.allies[0], { type: 'attack', target: 1 }), l = of(ev, 'act').filter((e) => e.skill === 'linkshot'); assert.equal(l.length, 1); assert.equal(l[0].target.i, 1); assert.deepEqual(s.B.foes.map((f) => f.shield), [9, 8]);
  const none = s.act(s.B.allies[1], { type: 'attack', target: 1 }); assert.ok(!none.some((e) => e.skill === 'linkshot'), 'ほかの列の攻撃には続かない');
});
test('交代に伴う後衛スキルは、交代して行動を決定した場合だけに、1度働く', () => {
  const s = setup(['healer', 'guard', null, null, 'dual', null, null, null], { healer: { lifehand: 3 }, dual: { entryblade: 3 } }), [h, , d] = s.B.allies; h.ref.hp = d.ref.hp = 20; s.B.queue = [h, s.B.foes[0]]; startTurn(s.B, s.rng); trade(s.B); trade(s.B); let ev = takeTurn(s.B, { type: 'guard' }, s.rng, {}); assert.equal(ev.filter((e) => e.rear).length, 0, '元に戻した場合は、発動しない');
  s.B.queue = [h, s.B.foes[0]]; startTurn(s.B, s.rng); trade(s.B); ev = takeTurn(s.B, { type: 'guard' }, s.rng, {}); assert.deepEqual(ev.filter((e) => e.rear).map((e) => e.skill), ['lifehand', 'entryblade']); assert.ok(h.ref.hp > 20 && d.ref.hp > 20);
  const x = (id, job, magic) => { const hit = (swap) => { const t = setup([swap ? 'guard' : job, null, null, null, swap ? job : null, null, null, null], { [job]: { [id]: 5, ...(magic ? { fire: 1 } : {}) } }); for (const a of t.B.allies) a.wait = 3; t.B.queue = [t.B.allies[0], t.B.foes[0]]; startTurn(t.B, t.rng); if (swap) trade(t.B); return of(takeTurn(t.B, magic ? { type: 'skill', id: 'fire', target: 0 } : HIT, t.rng, {}), 'dmg')[0].val; }; return hit(true) / hit(false); }; assert.ok(x('iaido', 'swordsman') > 1.3); assert.ok(x('accumulate', 'mage', true) > 1.6);
});
test('庇護の誓いは、前の味方の戦闘不能を、決められた回数だけ防ぐ', () => {
  const s = setup(['mage', null, null, null, 'guard', null, null, null], { guard: { aegisvow: 1 } }), a = s.B.allies[0]; a.ref.hp = 1; let ev = s.foe('stomp'); assert.equal(a.ref.hp, 1); assert.ok(of(ev, 'dmg')[0].endure); ev = s.foe('stomp'); assert.equal(a.ref.hp, 0); assert.equal(s.B.allies[1].slot, 0);
});
test('仇討ちは、前の味方が倒れた際に、前へ出て反撃し、BPを得る', () => {
  const s = setup(['mage', null, null, null, 'swordsman', null, null, null], { swordsman: { avenge: 1 } }); s.B.allies[0].ref.hp = 1; const ev = s.foe('stomp'); assert.ok(ev.findIndex((e) => e.t === 'step') < ev.findIndex((e) => e.skill === 'avenge')); assert.ok(sum(ev.filter((e) => e.side === 'f')) > 0); assert.ok(of(ev, 'bp').some((e) => e.i === 1));
});
test('前衛の全員に働く後衛スキルは、同じ効果が重複しない', () => {
  const hit = (n) => { const s = setup(['reaper', 'guard', null, null, ...Array.from({ length: 4 }, (_, i) => (i < n ? 'swordsman' : null))], { swordsman: { warcry: 5 } }); return of(s.act(s.B.allies[0], HIT), 'dmg')[0].val; }; assert.ok(hit(1) > hit(0) * 1.08); assert.equal(hit(2), hit(1));
});

/* ---- 習得レベルの節目 ---- */
test('習得レベルの節目では、段数や範囲などが増え、説明に表示される', () => {
  const line = setup(EIGHT).B.allies, d = (job) => line.find((a) => a.ref.job === job).d; let hits = 0, wide = 0, blast = 0;
  for (const [id, steps] of Object.entries(GROWTH)) {
    const s = SKILLS[id]; assert.ok(s, id); for (const [n, o] of Object.entries(steps)) { assert.ok(+n > 1 && +n <= s.max, `${id}のLv${n}`); assert.ok(!/undefined|NaN/.test([].concat(growthText(id, o)).join('')) && [].concat(growthText(id, o)).join(''), id); if (o.hits) hits++; if (o.target) wide++; if (o.blast) blast++; }
    const low = skillOf(d(s.job), id, 1), top = skillOf(d(s.job), id, s.max), last = Object.values(steps).at(-1) || {}; if (last.hits) assert.ok(top.hits > (low.hits || 1), id); if (last.target) assert.notEqual(top.target, low.target, id);
  }
  assert.ok(hits > 100 && wide >= 8 && blast > 20, `段数${hits} 範囲${wide} 周囲${blast}`); for (const id in SKILLS) { const s = SKILLS[id]; if (s.type === 'rear') continue; assert.ok(GROWTH[id], `${id}の節目`); if (s.type !== 'passive') for (const n of [1, 2, 3]) assert.doesNotMatch(boostText(skillOf(d(s.job), id, s.max), n), /変化はありません|undefined|NaN/, `${id}のブースト`); }
});
test('段数が増えた攻撃は、総威力も増える', () => {
  for (const id in GROWTH) { const s = SKILLS[id]; if (!['phys', 'magic'].includes(s.type) || s.chain) continue; const { d } = setup([s.job, null, null, null, null, null, null, null]).B.allies[0]; let last = 0; for (let n = 1; n <= s.max; n++) { const x = skillOf(d, id, n), v = x.power(n) * (x.hits || 1) * (x.repeat || 1); assert.ok(v > last, `${id} Lv${n}`); last = v; } }
});
