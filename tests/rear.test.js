// 後衛スキル32種の検査。きっかけと効果を、職業ごとに確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { startTurn, takeTurn, trade, alive } from '../js/battle.js';
import * as S from '../js/state.js';
import { SKILLS, REAR, JOBS } from '../js/data.js';
import { stored } from '../js/rear-acts.js';
import { REAR_SKILLS, REAR_RENAMED, keepOf } from '../js/skills-rear.js';
import { figures } from '../js/skill-text.js';
import { learn, forget, derive } from '../js/chars.js';
import { makeRng } from '../js/rng.js';
import { of, sum, steady, setup, HIT } from './battle-kit.js';

const lucky = steady({ chance: (p) => p > 0 }), acts = (ev, id) => of(ev, 'act').filter((e) => e.skill === id), names = (ev) => of(ev, 'act').filter((e) => e.rear).map((e) => e.skill);
/** 前衛 front の真後ろに、id だけを習得した味方を置く。lv は習得レベル。more は、ほかの前衛の職業 */
function duo(front, id, lv = 1, { rng, foes = ['stag'], more = [], skills = {}, hp, mod = {}, shield = 9 } = {}) {
  const { job } = SKILLS[id], s = setup([front, more[0] ?? null, more[1] ?? null, null, job, null, null, null], { ...skills, [job]: { ...skills[job], [id]: lv } }, foes, rng, { hp });
  for (const f of s.B.foes) { f.e = { ...f.e, mod }; f.shield = f.guardMax = shield; } const a = s.B.allies[0], m = s.B.allies.find((x) => x.slot === 4); for (const x of s.B.allies) x.ref.hp = x.d.hp;
  /** 同じターンのまま、続けて行動する */
  const go = (who, cmd = HIT) => { s.B.queue = [who, s.B.foes.find(alive) || s.B.foes[0]]; return startTurn(s.B, s.rng) || takeTurn(s.B, cmd, s.rng, { potion: 9, iceflask: 9 }); };
  /** 前の味方と交代してから行動する */
  const swap = (cmd = HIT) => { s.B.queue = [s.B.allies.find((x) => x.slot === 0), s.B.foes.find(alive)]; startTurn(s.B, s.rng); trade(s.B); return takeTurn(s.B, cmd, s.rng, { potion: 9 }); };
  return { ...s, a, m, f: s.B.foes[0], go, swap, act: (cmd = HIT) => go(a, cmd) };
}
const arte = (id) => ({ type: 'skill', id, target: 0 }), WEAKCUT = { cut: 1.3 };

/* ---- 全体 ---- */
test('各職業に後衛スキルが4つずつあり、発動のきっかけは、32種すべてで異なる', () => {
  const ids = Object.keys(REAR_SKILLS); assert.equal(ids.length, 32); assert.equal(new Set(ids.map((id) => REAR_SKILLS[id].when)).size, 32); assert.ok(ids.every((id) => !/ターンの(開始|終了)/.test(REAR_SKILLS[id].when + REAR_SKILLS[id].desc)));
  for (const job in JOBS) { assert.equal(REAR[job].length, 4); for (const id of REAR[job]) { const s = SKILLS[id]; assert.equal(s.job, job); assert.ok(s.desc.endsWith('。'), id); assert.ok(s.when.length <= 16, `${id}のきっかけは短く示す`); for (const n of [1, s.max]) { const l = figures(id, n); assert.ok(l.length, id); assert.ok(l.every(([k, v]) => k && v && !/undefined|NaN/.test(k + v)), id); } } }
});
test('習得レベルを上げると、後衛スキルの数値は必ず向上する', () => {
  for (const id in REAR_SKILLS) { const s = SKILLS[id], keys = Object.keys(s).filter((k) => typeof s[k] === 'function'), at = (n) => [...keys.map((k) => s[k](n)), ...Object.values(s.ail || {}).map((f) => f(n)), ...(s.keep ? [-keepOf(s, n)] : [])]; for (let n = 2; n <= s.max; n++) { const [x, y] = [at(n - 1), at(n)]; assert.ok(y.every((v, i) => v >= x[i] - 1e-9) && y.some((v, i) => v > x[i]), `${id}のLv${n}`); } }
});
test('冒険者は、登録した時点でスキルを1つも習得しておらず、後衛スキルもSPで習得する', () => {
  for (const job in JOBS) { const g = S.newGame(), c = S.addChar(g, '新人', job, 0), first = REAR[job][0], { sp } = c; assert.deepEqual(c.skills, {}); assert.ok(sp > 0); assert.ok(learn(c, first)); assert.equal(c.sp, sp - 1); assert.equal(c.skills[first], 1); forget(c); assert.deepEqual(c.skills, {}); assert.equal(c.sp, sp); }
});
test('前衛にいる間、戦闘不能の間、麻痺している間は、発動しない', () => {
  const s = setup(['archer', 'guard', null, null, null, null, null, null], { archer: { coverfire: 5 } }); assert.deepEqual(names(s.act(s.B.allies[0], HIT)), []); assert.deepEqual(names(s.act(s.B.allies[1], HIT)), []);
  const t = duo('guard', 'coverfire', 5); assert.deepEqual(names(t.act()), ['coverfire']); t.m.ref.ail.stun = 3; assert.deepEqual(names(t.act()), []); t.m.ref.ail = {}; t.m.ref.hp = 0; assert.deepEqual(names(t.act()), []);
});
test('ほかの列の前衛には、前の味方を対象とする後衛スキルが働かない', () => {
  const s = duo('guard', 'coverfire', 5, { more: ['swordsman'] }); assert.deepEqual(names(s.go(s.B.allies[1])), []); const t = duo('guard', 'farpact', 5, { more: ['swordsman'], mod: WEAKCUT, skills: { summoner: { salamander: 1 } } }); t.go(t.m); assert.deepEqual(names(t.go(t.B.allies[1])), []);
});
test('以前の版で習得した後衛スキルは外れ、使用したSPと、初めから習得していた分が返還される', () => {
  for (const lineV of [1, 2]) { const g = S.newGame(), c = S.addChar(g, '古参', 'archer', 0), d = S.addChar(g, '相棒', 'mage', 0); c.skills = { coverfire: 3, linkshot: 2, doubleshot: 1 }; c.sp = 1; d.skills = {}; d.sp = 4; g.gear.push({ base: 'sword1', affixes: [{ id: 'skill', skill: 'linkshot', v: 1 }] }); g.lineV = lineV; if (lineV < 2) delete g.lineV;
    const h = S.migrate(JSON.parse(JSON.stringify(g))), [x, y] = h.roster; assert.deepEqual(x.skills, { doubleshot: 1 }); assert.equal(x.sp, 6); assert.equal(y.sp, 4); assert.equal(h.gear.at(-1).affixes[0].skill, 'intercept'); assert.equal(h.flags.newsrear, 1); assert.equal(h.lineV, 3);
    const k = S.migrate(JSON.parse(JSON.stringify(h))); assert.equal(k.roster[0].sp, 6, '返還は1度だけ'); }
  for (const id of Object.values(REAR_RENAMED)) assert.ok(REAR_SKILLS[id], id); const g = S.newGame(); S.enroll(g); assert.equal(S.migrate(JSON.parse(JSON.stringify(g))).flags.newsrear, undefined, '新しいデータには、案内を表示しない');
});
test('すべての後衛スキルを習得した戦闘でも、連鎖は必ず終わり、数値と隊列に異常がない', () => {
  const all = Object.fromEntries(Object.keys(JOBS).map((job) => [job, Object.fromEntries(REAR[job].map((id) => [id, SKILLS[id].max]))])), seen = new Set(); all.summoner.salamander = 1; all.swordsman.power = 1; all.mage.fire = 1;
  for (let seed = 1; seed <= 40; seed++) {
    const rng = makeRng(seed), jobs = Object.keys(JOBS), s = setup([...jobs.slice(seed % 8), ...jobs.slice(0, seed % 8)], all, ['wolf', 'boar', 'vinesnake'], rng, { hp: 4000 }); for (const a of s.B.allies) a.ref.hp = a.d.hp;
    for (let n = 0; n < 160 && !s.B.over; n++) { const wait = startTurn(s.B, rng); if (wait) continue; const a = s.B.queue[0]; let cmd = null; if (a.side === 'a') { if (rng.chance(.3)) trade(s.B); const id = Object.keys(s.B.queue[0].ref.skills).find((k) => ['salamander', 'power', 'fire'].includes(k)), foe = s.B.foes.findIndex(alive); cmd = rng.chance(.15) ? { type: 'guard' } : id && rng.chance(.5) ? { type: 'skill', id, target: foe, boost: rng.int?.(0, 3) || 0 } : { type: 'attack', target: foe, boost: rng.chance(.4) ? 2 : 0 }; }
      const ev = takeTurn(s.B, cmd, rng, { potion: 9 }); assert.ok(ev.length < 400); for (const e of ev) { if (e.rear) seen.add(e.skill); for (const k of ['val', 'hp', 'tp']) if (k in e) assert.ok(Number.isFinite(e[k]), `${e.t} ${k}`); }
      assert.equal(new Set(s.B.allies.map((x) => x.slot)).size, 8); for (const x of s.B.allies) assert.ok(x.ref.hp >= 0 && x.ref.hp <= x.d.hp && x.bp >= 0 && x.bp <= 5); }
  }
  assert.ok(seen.size >= 22, `発動した種類: ${seen.size}`);
});

/* ---- 剣士 ---- */
test('助太刀は、敵がブレイクした際に、その敵を攻撃する', () => {
  const s = duo('guard', 'assist', 1, { mod: { bash: 1.3 }, shield: 1 }), ev = s.act(), i = ev.findIndex((e) => e.t === 'break'); assert.ok(i >= 0 && ev.findIndex((e) => e.skill === 'assist') > i); assert.deepEqual(names(s.act()), [], 'ブレイク中の敵への攻撃では、発動しない');
});
test('居合の構えは、敵が攻撃以外の行動を取った際に斬り、弱点でなくてもシールドを減らす', () => {
  const s = duo('guard', 'iaido', 5); assert.deepEqual(names(s.foe('bite')), []); const ev = s.foe('harden'); assert.deepEqual(names(ev), ['iaido']); assert.equal(s.f.shield, 9 - SKILLS.iaido.pry(5)); assert.ok(sum(ev) > 0);
});
test('闘気の継承は、前の味方が消費したBPを蓄え、前に出た最初の攻撃の威力を高める', () => {
  const s = duo('guard', 'warcry', 5), plain = of(duo('guard', 'warcry', 5).swap(), 'dmg')[0].val; s.a.bp = 5; s.act({ ...HIT, boost: 2 }); assert.deepEqual(stored(s.m), [['warcry', 2, 3]]); s.act({ ...HIT, boost: 3 }); assert.deepEqual(stored(s.m), [['warcry', 3, 3]], '上限は3');
  const ev = s.swap(), v = of(ev, 'dmg')[0].val; assert.ok(Math.abs(v / plain - (1 + 3 * SKILLS.warcry.fervor(5))) < .02); assert.deepEqual(stored(s.m), []); assert.ok(Math.abs(of(s.go(s.m), 'dmg')[0].val / plain - 1) < .02, '1度で使い切る');
});
test('仇討ちは、前の味方が倒れた際に、前へ出て、倒した敵へ反撃し、BPを得る', () => {
  const s = duo('mage', 'avenge'); s.a.ref.hp = 1; const { bp } = s.m, ev = s.foe('stomp'); assert.ok(ev.findIndex((e) => e.t === 'step') < ev.findIndex((e) => e.skill === 'avenge')); assert.equal(s.m.slot, 0); assert.ok(sum(ev.filter((e) => e.side === 'f')) > 0); assert.ok(s.m.bp > bp);
});

/* ---- 盾兵 ---- */
test('身代わりの盾は、前の味方のHPが半分以下の間だけ、ダメージの一部を引き受ける', () => {
  const s = duo('mage', 'shelter', 5), hurt = () => { s.a.guard = false; const ev = s.foe('stomp'); return [of(ev, 'dmg').find((e) => e.i === s.a.i).val, of(ev, 'dmg').find((e) => e.borne)]; }; s.a.d.hp = 9999; s.a.ref.hp = 9000; const [full, none] = hurt(); assert.ok(!none); s.a.ref.hp = 4000; const [cut, borne] = hurt();
  assert.ok(Math.abs(cut / full - (1 - SKILLS.shelter.share(5))) < .03); assert.equal(borne.i, s.m.i); assert.ok(borne.val < full - cut, '引き受けた量より少ない'); s.m.ref.hp = 2; hurt(); assert.equal(s.m.ref.hp, 1, '戦闘不能にはならない'); hurt(); assert.equal(s.m.ref.hp, 1);
});
test('守りの連携は、前の味方が防御した際に、前衛の全員が受けるダメージを減らす', () => {
  const s = duo('mage', 'spreadguard', 3, { more: ['healer'] }), h = s.B.allies[1]; const hurt = () => of(s.foe('stomp'), 'dmg').find((e) => e.i === h.i).val, before = hurt(); h.ref.hp = h.d.hp; assert.deepEqual(names(s.act({ type: 'guard' })), ['spreadguard']); assert.ok(hurt() < before);
});
test('盾の反攻は、前の味方が受けたダメージを蓄え、前に出た瞬間に打ち返す', () => {
  const s = duo('mage', 'backlash', 3); s.a.d.hp = 1000; s.a.ref.hp = 1000; s.foe('stomp'); const [[id, v]] = stored(s.m); assert.equal(id, 'backlash'); assert.ok(v > 0); const small = sum(s.swap({ type: 'guard' }).filter((e) => e.side === 'f')); assert.ok(small > 0); assert.deepEqual(stored(s.m), []); assert.equal(s.f.shield, 8);
  const t = duo('mage', 'backlash', 3); t.m.store.backlash = 1; assert.ok(sum(t.swap({ type: 'guard' })) > small * 2, '蓄えた量に比例する');
});
test('庇護の誓いは、前の味方の戦闘不能を、決められた回数だけ防ぐ', () => {
  const s = duo('mage', 'aegisvow'); s.a.ref.hp = 1; const ev = s.foe('stomp'); assert.equal(s.a.ref.hp, 1); assert.ok(of(ev, 'dmg')[0].endure); s.foe('stomp'); assert.equal(s.a.ref.hp, 0); assert.equal(s.m.slot, 0);
});

/* ---- 術師 ---- */
test('残響詠唱は、前の味方の魔法属性の攻撃に、同じ属性の術を重ねる', () => {
  const s = duo('mage', 'backcast', 1, { skills: { mage: { fire: 1 } } }); const ev = s.act(arte('fire')); assert.deepEqual(names(ev), ['backcast']); assert.equal(acts(ev, 'backcast')[0].elem, 'fire'); assert.deepEqual(names(s.act()), [], '武器の属性では、発動しない');
});
test('魔力炉は、前衛のスキル使用で満ちると、敵全体の弱点に合わせた属性で攻撃する', () => {
  const s = duo('swordsman', 'circulate', 4, { foes: ['wolf', 'wolf'], skills: { swordsman: { power: 1 } }, mod: { ice: 1.5 } }), n = keepOf(SKILLS.circulate, 4); for (let i = 1; i < n; i++) { assert.deepEqual(names(s.act(arte('power'))), []); assert.deepEqual(stored(s.m), [['circulate', i, n]]); }
  const [e] = acts(s.act(arte('power')), 'circulate'); assert.equal(e.elem, 'ice'); assert.ok(e.all); assert.deepEqual(stored(s.m), []); s.act(); assert.deepEqual(stored(s.m), [], '通常攻撃では、蓄えない');
});
test('弱点解析は、1回の行動で1段階ずつ、最大3段階まで進み、弱点から受けるダメージを増やす', () => {
  const s = duo('swordsman', 'analyze', 5, { mod: WEAKCUT, shield: 99 }), hits = []; for (let i = 0; i < 6; i++) { const ev = s.act(); hits.push(of(ev, 'dmg')[0].val); assert.equal(of(ev, 'store').length, i < 3 ? 1 : 0); } assert.equal(s.f.lore.n, 3); assert.ok(hits[1] > hits[0] && hits[3] > hits[2]); assert.equal(hits[4], hits[5]); assert.ok(Math.abs(hits[4] / hits[0] - (1 + 3 * SKILLS.analyze.expose(5))) < .03);
});
test('元素連鎖は、同じターンに1体へ3種の属性が命中すると、敵全体を攻撃する', () => {
  const s = duo('swordsman', 'trichain', 1, { foes: ['wolf', 'wolf'], more: ['guard', 'archer'] }), [x, y, z] = [s.a, s.B.allies[1], s.B.allies[2]]; assert.deepEqual([...names(s.go(x)), ...names(s.go(y))], []); const ev = s.go(z), [e] = acts(ev, 'trichain'); assert.ok(e.all); assert.equal(e.elem, 'stab'); assert.deepEqual(names(s.go(x)), [], '1ターンに1度');
});

/* ---- 薬師 ---- */
test('応急手当は、前の味方のHPが半分を割った時だけ、回復する', () => {
  const s = duo('mage', 'backheal', 3); s.a.d.hp = 1000; s.a.ref.hp = 1000; assert.deepEqual(names(s.foe('stomp')), []); s.a.ref.hp = 501; const ev = s.foe('stomp'); assert.deepEqual(names(ev), ['backheal']); assert.ok(of(ev, 'heal')[0].val > 0); s.B.turn++; s.a.ref.hp = 300; assert.deepEqual(names(s.foe('stomp')), [], '割り込むのは、半分を下回った瞬間のみ');
});
test('調合の分配は、前衛がアイテムを使うと、別の味方にも効果を与える', () => {
  const s = duo('swordsman', 'sharedose', 1, { more: ['mage'] }), h = s.B.allies[1]; s.a.ref.hp = 1; h.ref.hp = 5; const ev = s.act({ type: 'item', id: 'potion', target: s.a.i }), [p, q] = of(ev, 'heal'); assert.deepEqual([p.i, q.i], [s.a.i, h.i]); assert.ok(q.val < p.val);
});
test('毒返しは、前衛が受けた状態異常を取り除き、敵へ投げ返す', () => {
  const s = duo('mage', 'purifier', 5, { rng: lucky }), ev = s.foe('venomfang'); assert.deepEqual(names(ev), ['purifier']); assert.deepEqual(s.a.ref.ail, {}); assert.ok(s.f.ail.poison > 0);
});
test('恵みの余滴は、超過した回復を、最も傷ついた味方へ分け与える', () => {
  const s = duo('mage', 'blessing', 5, { more: ['guard'] }), g = s.B.allies[1]; s.a.ref.hp = s.a.d.hp - 1; g.ref.hp = 10; const ev = s.act({ type: 'item', id: 'potion', target: s.a.i }); assert.deepEqual(names(ev), ['blessing']); assert.ok(g.ref.hp > 10);
});

/* ---- アーチャー ---- */
test('援護射撃は、前の味方が行動するたびに、必ず発動する', () => {
  for (let seed = 1; seed < 12; seed++) for (const [n, shots] of [[1, 1], [3, 2], [5, 3]]) { const s = duo('guard', 'coverfire', n, { rng: makeRng(seed), foes: ['wolf', 'wolf'] }); for (const cmd of [{ type: 'attack', target: 1 }, { type: 'guard' }, { type: 'item', id: 'potion', target: 0 }]) { const ev = s.act(cmd), [e, ...rest] = acts(ev, 'coverfire'); assert.ok(e && !rest.length); if (cmd.type === 'attack') assert.equal(e.target.i, 1, '味方が攻撃した敵を狙う'); const own = ev.slice(ev.indexOf(e)); assert.equal(own.filter((x) => ['dmg', 'miss'].includes(x.t) && !x.dot).length, shots); } }
  const t = duo('guard', 'coverfire', 1, { rng: steady({ chance: (p) => p >= .6 }) }); t.a.ref.ail.stun = 2; assert.deepEqual(names(t.act()), ['coverfire'], '麻痺で動けない場合');
});
test('迎撃の矢は、前の味方1人を狙う攻撃の威力を下げ、敵をブレイクさせると攻撃を阻止する', () => {
  const s = duo('mage', 'intercept', 5, { rng: lucky }), t = duo('mage', 'intercept', 5); for (const x of [s, t]) { x.a.d.hp = 9999; x.a.ref.hp = 9999; x.a.d.eva = 0; } const [ev, plain] = [s.foe('bite'), t.foe('bite')], own = (l) => of(l, 'dmg').find((e) => e.side === 'a')?.val; assert.deepEqual(names(ev), ['intercept']); assert.deepEqual(names(plain), []); if (own(ev)) assert.ok(own(ev) < own(plain) * 1.6);
  const u = duo('mage', 'intercept', 5, { rng: lucky, mod: { stab: 1.3 }, shield: 1 }), hp = u.a.ref.hp, w = u.foe('bite'); assert.ok(of(w, 'break').length); assert.equal(u.a.ref.hp, hp, '攻撃は届かない'); assert.deepEqual(names(duo('mage', 'intercept', 5, { rng: lucky }).foe('stomp')), [], '全体への攻撃には、反応しない');
});
test('足止めの狙撃は、凍結した敵を、必ず会心で狙撃する', () => {
  const s = duo('mage', 'deadeye', 1, { rng: lucky }); const ev = s.act({ type: 'item', id: 'iceflask', target: 0 }); assert.ok(s.f.ail.freeze); const i = ev.findIndex((e) => e.skill === 'deadeye'); assert.ok(i > 0); assert.ok(ev.slice(i).find((e) => e.t === 'dmg').crit);
});
test('崩しの一矢は、シールドが残り1になった敵を、ブレイクさせる', () => {
  const s = duo('swordsman', 'sunder', 5, { mod: WEAKCUT, shield: 3 }); assert.deepEqual(names(s.act()), []); const ev = s.act(); assert.deepEqual(names(ev), ['sunder']); assert.equal(of(ev, 'break').length, 1); assert.ok(s.f.broken);
});

/* ---- サモナー ---- */
const PACT = { summoner: { salamander: 1 } };
/** 召喚獣をとどめた状態にする */
const called = (id, lv, o = {}) => { const s = duo('swordsman', id, lv, { skills: PACT, ...o }); s.B.queue = [s.m, s.f]; takeTurn(s.B, arte('salamander'), s.rng, {}); assert.equal(s.B.spirits.length, 1); return s; };
test('置き土産は、召喚獣が去る際に、敵全体へその属性のダメージを与える', () => {
  const s = called('farewell', 1, { foes: ['wolf', 'wolf'] }), [sp] = s.B.spirits; sp.hp = 1; s.B.queue = [sp]; const ev = takeTurn(s.B, null, s.rng, {}), [e] = acts(ev, 'farewell'); assert.ok(e && e.all); assert.equal(e.elem, 'fire'); assert.equal(s.B.spirits.filter(alive).length, 0);
});
test('共鳴の号令は、前の味方が弱点を突くと、召喚獣を追加で行動させる', () => {
  const s = called('farpact', 1, { mod: WEAKCUT, shield: 99 }), ev = s.act(); assert.deepEqual(names(ev), ['farpact']); assert.ok(of(ev, 'act').some((e) => e.side === 's' || e.spirit)); assert.deepEqual(names(s.act()), [], '1ターンに1度'); const t = called('farpact', 1); assert.deepEqual(names(t.act()), [], '弱点でない場合');
});
test('身代わりの契約は、大きな一撃を軽減し、召喚獣がとどまる期間を減らす', () => {
  const s = called('standin', 1), [sp] = s.B.spirits, { hp } = sp; s.f.e = { ...s.f.e, atk: 3000 }; s.a.d.hp = 5000; s.a.ref.hp = 5000; s.a.d.eva = 0; const one = of(s.foe('stomp'), 'dmg').find((e) => e.i === s.a.i).val; assert.equal(sp.hp, hp - 1); s.a.ref.hp = 5000; const two = of(s.foe('stomp'), 'dmg').find((e) => e.i === s.a.i).val; assert.equal(sp.hp, hp - 1, '1ターンに1度'); assert.ok(Math.abs(one / two - (1 - SKILLS.standin.cutp(1))) < .03);
});
test('精霊の宿りは、後衛に下がる際に、前に出た味方の武器へ、召喚獣の属性を付与する', () => {
  const s = setup(['summoner', null, null, null, 'swordsman', null, null, null], { summoner: { salamander: 1, possess: 1 } }), [m, a] = s.B.allies; s.act(m, arte('salamander')); s.B.queue = [m, s.B.foes[0]]; startTurn(s.B, s.rng); trade(s.B); const ev = takeTurn(s.B, HIT, s.rng, {}); assert.deepEqual(names(ev), ['possess']); assert.ok(a.buff.enchant); const after = s.act(a, HIT); assert.ok(of(after, 'dmg').some((e) => e.elem === 'fire'));
});

/* ---- 双剣士 ---- */
test('挟撃は、別の味方が直前に攻撃した敵を、前の味方が続けて攻撃した場合に発動する', () => {
  const s = duo('swordsman', 'shadowrun', 1, { more: ['guard'], foes: ['wolf', 'wolf'] }), g = s.B.allies[1]; s.go(g); const ev = s.act(); assert.deepEqual(names(ev), ['shadowrun']); assert.deepEqual(names(s.act()), [], '自分が続けて攻撃した場合'); s.go(g, { type: 'attack', target: 1 }); assert.deepEqual(names(s.act()), [], '別の敵の場合');
});
test('入れ替わりの刃は、前に出る時にも、後衛に下がる時にも発動し、元に戻した場合は発動しない', () => {
  const s = duo('guard', 'entryblade', 3); assert.deepEqual(names(s.swap()), ['entryblade']); assert.equal(s.m.slot, 0); assert.deepEqual(names(s.swap()), ['entryblade']); assert.equal(s.m.slot, 4);
  s.B.queue = [s.a, s.f]; startTurn(s.B, s.rng); trade(s.B); trade(s.B); assert.deepEqual(names(takeTurn(s.B, HIT, s.rng, {})), []);
});
test('残像の誘いは、前の味方の回避率を高め、回避した際に反撃する', () => {
  const s = duo('mage', 'distance', 5, { rng: lucky }), ev = s.foe('bite'); assert.ok(of(ev, 'miss').some((e) => e.i === s.a.i && e.side === 'a')); assert.deepEqual(names(ev), ['distance']); assert.ok(sum(ev.filter((e) => e.side === 'f')) > 0);
});
test('連撃の拍子は、前衛の命中数が一定に達すると、前の味方にBPを与える', () => {
  const s = duo('swordsman', 'tempo', 5), n = keepOf(SKILLS.tempo, 5); s.a.bp = 0; for (let i = 1; i < n; i++) s.act(); assert.equal(s.a.bp, 0); assert.deepEqual(stored(s.m), [['tempo', n - 1, n]]); assert.deepEqual(names(s.act()), ['tempo']); assert.equal(s.a.bp, 1); s.a.bp = 5; const { bp } = s.m; s.m.store.tempo = n - 1; s.act(); assert.equal(s.m.bp, Math.min(5, bp + 1), '上限の場合は、自分が得る');
});

/* ---- リーパー ---- */
test('死神の眼差しは、敵のHPが半分と4分の1を割った瞬間に、それぞれ1度だけ発動する', () => {
  const s = duo('swordsman', 'deathgaze', 1); s.f.hp = s.f.max / 2 + 1; assert.deepEqual(names(s.act()), ['deathgaze']); assert.deepEqual(names(s.act()), []); s.f.hp = s.f.max; s.f.hp = s.f.max / 2 + 1; assert.deepEqual(names(s.act()), [], '回復した後も、同じ段階では発動しない'); s.f.hp = s.f.max / 4 + 1; assert.deepEqual(names(s.act()), ['deathgaze']);
});
test('魂の分け前は、敵を倒すたびに、自分と前の味方のHPとTPを回復し、BPを得る', () => {
  const s = duo('swordsman', 'reapgift', 1, { foes: ['wolf', 'wolf'] }); s.f.hp = 1; s.a.ref.hp = s.m.ref.hp = 20; s.a.ref.tp = s.m.ref.tp = 0; const { bp } = s.m; s.B.queue = [s.a, s.B.foes[1]]; const ev = takeTurn(s.B, HIT, s.rng, {}); assert.deepEqual(names(ev), ['reapgift']); assert.ok(s.a.ref.hp > 20 && s.m.ref.hp > 20 && s.a.ref.tp > 0 && s.m.ref.tp > 0); assert.equal(s.m.bp, bp + 1);
});
test('血の代償は、自分のHPを使い、前の味方が消費したTPの一部を返還する。HPが少ない場合は発動しない', () => {
  const s = duo('swordsman', 'bloodtithe', 5, { skills: { swordsman: { power: 1 } } }); s.a.ref.tp = 30; const { hp } = s.m.ref; assert.deepEqual(names(s.act(arte('power'))), ['bloodtithe']); assert.ok(s.a.ref.tp < 30 && s.m.ref.hp < hp); s.m.ref.hp = Math.floor(s.m.d.hp * .3); assert.deepEqual(names(s.act(arte('power'))), []);
});
test('死の刻限は、状態異常とブレイクで刻印を刻み、3つ揃うと大きなダメージを与える', () => {
  const s = duo('swordsman', 'deathmark', 1, { mod: WEAKCUT, shield: 1 }); s.f.brand = 1; assert.deepEqual(names(s.act()), []); assert.equal(s.f.brand, 2, 'ブレイク'); const t = duo('mage', 'deathmark', 1, { rng: lucky }); t.f.brand = 2; const ev = t.act({ type: 'item', id: 'iceflask', target: 0 }); assert.deepEqual(names(ev), ['deathmark']); assert.equal(t.f.brand, 0); assert.ok(sum(ev.slice(ev.findIndex((e) => e.skill === 'deathmark'))) > 0);
});
