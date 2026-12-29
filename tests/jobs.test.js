// 新しい職業の仕組みの検査：召喚獣、罠、死の宣告、HPを消費する技、とどめの技など
import test from 'node:test';
import assert from 'node:assert/strict';
import * as State from '../js/state.js';
import { SKILLS, JOBS, ENEMIES } from '../js/data.js';
import { SPIRITS } from '../js/spirits.js';
import { derive } from '../js/chars.js';
import { makeBattle, takeTurn } from '../js/battle.js';
import { makeRng } from '../js/rng.js';

/** job の1人と3人の仲間の戦闘。skills は習得させるスキル */
function setup(job, skills, ids = ['wolf', 'beetle'], seed = 3) {
  const g = State.newGame(); [job, 'swordsman', 'guard', 'healer'].forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed);
  for (const c of P) { c.lv = 40; c.skills = {}; } Object.assign(P[0].skills, skills); for (const c of P) { const d = derive(c); c.hp = d.hp; c.tp = 9999; }
  const B = makeBattle(P, ids, rng); B.foes.forEach((f) => { f.hp = f.max = 1e6; f.e = { ...f.e, mod: {} }; });
  /** 先頭の1人が行動する。next は、その後に控える者 */
  const go = (cmd, next = [B.allies[1]]) => { B.queue = [B.allies[0], ...next]; return takeTurn(B, cmd, rng, {}); }, use = (id, target = 0, next) => go({ type: 'skill', id, target }, next);
  const foe = (act, i = 0) => { const f = B.foes[i]; f.e = { ...f.e, acts: [[act, 1]], atk: 60 }; f.acts = null; B.queue = [f, B.allies[1]]; return takeTurn(B, null, rng, {}); };
  /** 全員が何もせずに1ターンを終える */
  const pass = () => { B.queue = [B.allies[1]]; return takeTurn(B, { type: 'guard' }, rng, {}); };
  return { P, B, me: P[0], a: B.allies[0], rng, go, use, foe, pass };
}
const of = (ev, t) => ev.filter((e) => e.t === t), sum = (ev, side = 'f') => of(ev, 'dmg').filter((e) => e.side === side && !e.dot).reduce((n, e) => n + e.val, 0);

test('召喚獣は、呼び出した直後に行動し、期間が終わるまで毎ターン行動する', () => {
  const { B, use, pass } = setup('summoner', { salamander: 1 }), ev = use('salamander'), acts = of(ev, 'act'); assert.deepEqual(acts.map((e) => e.side), ['a', 's']); assert.equal(of(ev, 'join').length, 1); assert.ok(sum(ev) > 0);
  const [z] = B.spirits; assert.equal(z.hp, SKILLS.salamander.turns); assert.ok(B.next.includes(z), '次のターンから、行動順に加わる'); let turns = 0, left = false;
  for (let i = 0; i < 9 && !left; i++) { const e = pass(); left = of(e, 'leave').length > 0; turns++; } assert.equal(turns, SKILLS.salamander.turns); assert.equal(B.spirits.length, 0); assert.ok(!B.queue.includes(z) && !B.next.includes(z));
});
test('同時に従えられる召喚獣は1体で、「二重契約」を習得すると2体になる', () => {
  for (const [learnt, most] of [[{}, 1], [{ twinpact: 1 }, 2]]) { const { B, use } = setup('summoner', { salamander: 1, undine: 1, sylph: 1, ...learnt }); for (const id of ['salamander', 'undine', 'sylph']) use(id); assert.equal(B.spirits.length, most); assert.equal(B.spirits.at(-1).id, 'spirit.sylph'); use('sylph'); assert.equal(B.spirits.filter((z) => z.id === 'spirit.sylph').length, 1, '同じ召喚獣は重複しない'); }
});
test('召喚した者が倒れると、召喚獣も去る', () => {
  const { B, me, use } = setup('summoner', { fenrir: 1 }); use('fenrir'); assert.equal(B.spirits.length, 1); me.hp = 1; B.allies.slice(1).forEach((x) => { x.ref.hp = 0; }); B.queue = []; const f = B.foes[0]; f.e = { ...f.e, acts: [['bite', 1]], atk: 9999 }; B.queue = [f]; const ev = takeTurn(B, null, makeRng(1), {}); if (me.hp <= 0) { assert.equal(B.spirits.length, 0); assert.equal(of(ev, 'leave').length, 1); } else assert.fail('倒れていない');
});
test('召喚獣がいない間は、号令と解放を使用できず、TPも消費しない', () => {
  for (const id of ['command', 'release']) { const { me, use } = setup('summoner', { [id]: 1 }), tp = me.tp, ev = use(id); assert.equal(ev[0].kind, 'fail'); assert.equal(me.tp, tp); }
  const { B, use } = setup('summoner', { command: 1, release: 1, gnome: 1 }); use('gnome'); assert.equal(of(use('command'), 'act').length, 2); assert.ok(sum(use('release')) > 0); assert.equal(B.spirits.length, 0);
});
test('罠は、次に行動する敵に1度だけ作動する', () => {
  for (const id of ['snare', 'venomtrap', 'blastrap']) { const { B, use, foe } = setup('archer', { [id]: 1 }); use(id); use(id); assert.equal(B.traps.length, 1, '同じ罠は重複しない'); const ev = foe('bite', 1); assert.equal(ev[0].sprung, id); assert.equal(ev[0].target.i, 1); assert.ok(sum(ev) > 0); assert.equal(B.traps.length, 0); assert.equal(new Set(of(ev, 'dmg').filter((e) => e.side === 'f').map((e) => e.i)).size, SKILLS[id].target === 'foes' ? 2 : 1); }
});
test('死の宣告は、3ターン後に敵を倒し、強敵には代わりにダメージを与える', () => {
  const run = (ids) => { for (let seed = 1; seed < 40; seed++) { const s = setup('reaper', { verdict: 3 }, ids, seed); s.use('verdict'); if (s.B.foes[0].ail.doom) return s; } return null; };
  const s = run(['wolf']); let n = 0; while (s.B.foes[0].hp > 0 && n < 9) { s.pass(); n++; } assert.equal(n, 3); assert.equal(s.B.over, 'win');
  const boss = run(['stag']); assert.ok(ENEMIES.stag.boss); let hit = 0; for (let i = 0; i < 4; i++) hit += of(boss.pass(), 'dmg').filter((e) => e.dot === 'doom').reduce((k, e) => k + e.val, 0); assert.ok(hit > 0 && boss.B.foes[0].hp > 0); assert.ok(!boss.B.foes[0].ail.doom);
});
test('とどめの技は、HPが4割以下の敵に対して威力が上昇する', () => {
  const hit = (share) => { let n = 0; for (let seed = 1; seed < 30; seed++) { const s = setup('reaper', { reap: 1 }, ['wolf'], seed); s.B.foes[0].hp = 1e6 * share; n += sum(s.use('reap')); } return n; }; const k = hit(.3) / hit(1); assert.ok(Math.abs(k - 1.6) < .01, String(k));
});
test('HPを消費する技では倒れず、減少したHPに応じて威力が上昇する', () => {
  const s = setup('reaper', { crimsonarc: 1 }), full = s.me.hp; s.use('crimsonarc'); assert.ok(s.me.hp < full); s.me.hp = 1; s.use('crimsonarc'); assert.ok(s.me.hp >= 1);
  const hit = (share) => { let n = 0; for (let seed = 1; seed < 30; seed++) { const x = setup('reaper', { crimsonarc: 1 }, ['wolf'], seed); x.me.hp = Math.max(1, Math.round(x.me.hp * share)); n += sum(x.use('crimsonarc')); } return n; }; assert.ok(hit(.2) > hit(1) * 1.2);
});
test('不死の契約の間は、HPが1より減少しない', () => {
  const { me, use, B } = setup('reaper', { undying: 1 }); use('undying'); B.allies.slice(1).forEach((x) => { x.buff.veil = { v: 99, turns: 9 }; x.taunt = 0; }); for (let i = 0; i < 6; i++) { B.foes[0].e = { ...B.foes[0].e, atk: 9999 }; me.hp = 5; B.queue = [B.foes[0], B.allies[1]]; B.foes[0].e.acts = [['bite', 1]]; takeTurn(B, null, makeRng(i), {}); assert.ok(me.hp >= 1); }
});
test('裂傷を消費する技は、威力が2倍になり、裂傷を取り除く', () => {
  const hit = (bleed) => { const s = setup('dual', { bloodrose: 1 }, ['wolf'], 5); if (bleed) { s.B.foes[0].ail.bleed = 3; s.B.foes[0].dot = { bleed: 1 }; } const n = sum(s.use('bloodrose')); assert.ok(!s.B.foes[0].ail.bleed); return n; }; assert.ok(Math.abs(hit(true) / hit(false) - 2) < .02);
});
test('双剣士の通常攻撃は2回、アーチャーは後列でも威力が下がらない', () => {
  assert.equal(of(setup('dual', {}).go({ type: 'attack', target: 0 }), 'dmg').filter((e) => !e.extra).length, 2);
  const hit = (job, row) => { let n = 0; for (let seed = 1; seed < 30; seed++) { const s = setup(job, {}, ['wolf'], seed); s.a.row = row; n += sum(s.go({ type: 'attack', target: 0 })); } return n; }; assert.equal(hit('archer', 1), hit('archer', 0)); assert.ok(hit('dual', 1) < hit('dual', 0));
});
test('敵の攻撃を回避した双剣士は、見切り返しで反撃する', () => {
  let n = 0; for (let seed = 1; seed < 40; seed++) { const s = setup('dual', { counterstep: 5 }, ['wolf'], seed); s.a.buff.evade = { v: 1, turns: 9 }; s.a.taunt = 9; const ev = s.foe('bite'); if (of(ev, 'act').some((e) => e.name === '見切り返し')) { n++; assert.ok(sum(ev) > 0); } } assert.ok(n > 10, String(n));
});
test('召喚獣の定義に、名称、絵の寸法、行動名があり、対応するスキルがある', () => {
  for (const [id, s] of Object.entries(SPIRITS)) { assert.ok(s.name && s.size && s.move && s.mouth && s.head, id); assert.ok(Object.values(SKILLS).some((k) => k.spirit === id), id); } assert.equal(Object.keys(JOBS).length, 8);
});
