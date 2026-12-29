// スキルの検査：階級とレベル、前提スキル、効果、強化と弱体、ツリーの配置
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { makeBattle, startTurn, takeTurn, modOf, alive, frontOf } from '../js/battle.js';
import * as State from '../js/state.js';
import { SKILLS, PATHS, COMMON, REAR, TIERS, JOBS, skillsOf } from '../js/data.js';
import { derive, learn, canLearn, lower, undo, leaning, fused, forget, needs, readyOf, skillLevel, spentOn, titleOf, usableSkills, MAX_LEVEL } from '../js/chars.js';
import { fusesOf } from '../js/skills.js';
import { changeText, figures, lockText } from '../js/skill-text.js';
import { makeRng } from '../js/rng.js';

globalThis.document ||= { createElement: () => ({ getContext: () => ({}), style: {} }) };
const { zonesOf, zoneOf, wire, sizeOf, BANDS, bandAt, ZONE, CARD } = await import('../js/tree-map.js');

const hero = (job, lv = 1) => { const g = State.newGame(); State.addChar(g, '隊員', job, 0); const c = g.roster[0]; c.lv = lv; c.sp = 2 + lv; return c; };
/** 8つの職業が1人ずつ参加する戦闘。前衛は、剣士、盾兵、術師、薬師。後衛スキルは習得せず、敵のシールドも減らないようにする */
function setup(ids = ['stag'], seed = 1) {
  const g = State.newGame(); Object.keys(JOBS).forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g), rng = makeRng(seed);
  for (const c of P) { c.lv = 30; c.skills = {}; c.drill = true; for (const id of skillsOf(c.job)) if (!['passive', 'rear'].includes(SKILLS[id].type)) c.skills[id] = 1; const d = derive(c); c.hp = d.hp; c.tp = 999; }
  const B = makeBattle(P, ids, rng); B.foes.forEach((f) => { f.hp = f.max = 1e6; f.shield = f.guardMax = 1e6; });
  /** i 番目の味方が、id を使用する */
  const use = (i, id, target = 0) => { B.queue = [B.allies[i], B.foes[0]]; return startTurn(B, rng) || takeTurn(B, { type: 'skill', id, target }, rng, {}); };
  const foe = (act) => { const f = B.foes[0]; f.e = { ...f.e, acts: [[act, 1]] }; B.queue = [f, B.allies[0]]; return startTurn(B, rng) || takeTurn(B, null, rng, {}); };
  return { P, B, rng, use, foe };
}
const of = (ev, t) => ev.filter((e) => e.t === t), sum = (ev) => of(ev, 'dmg').reduce((n, e) => n + e.val, 0);

test('各職業に、3つの系統、共通、後衛のスキルを合わせて38種がある', () => {
  for (const job in JOBS) { assert.equal(skillsOf(job).length, 38); assert.deepEqual([...PATHS[job].flatMap((p) => p.ids), ...COMMON[job], ...REAR[job]].sort(), skillsOf(job).sort()); assert.equal(REAR[job].length, 4); assert.ok(REAR[job].every((id) => SKILLS[id].type === 'rear'));  assert.ok(PATHS[job].every((p) => p.ids.length === 10)); assert.equal(COMMON[job].length, 4); }
});
test('前提スキルは同じ系統の下位にあり、必要なレベルは上限の範囲内にある', () => {
  for (const id in SKILLS) for (const [k, n] of Object.entries(SKILLS[id].req || {})) { assert.equal(SKILLS[k].path, SKILLS[id].path, id); assert.ok(SKILLS[k].tier <= SKILLS[id].tier && n <= SKILLS[k].max, id); }
});
test('中級、上級、奥義は、必要なレベルに達するまで習得できない', () => {
  for (const job in JOBS) for (const p of PATHS[job]) {
    const c = hero(job, MAX_LEVEL); c.sp = 99; for (const id of p.ids) { const { lv } = TIERS[SKILLS[id].tier]; for (const k in SKILLS[id].req) while (c.skills[k] < SKILLS[id].req[k]) assert.ok(learn(c, k)); if (lv > 1) { c.lv = lv - 1; assert.equal(canLearn(c, id), false, id); assert.match(lockText(c, id), new RegExp(`レベル${lv}`)); c.lv = lv; } assert.ok(learn(c, id), id); c.lv = MAX_LEVEL; }
    assert.match(titleOf(c).text, /チャンピオン$/);
  }
});
test('レベルの上限までに得られるSPで、1つの系統をすべて極められる', () => { for (const job in JOBS) for (const p of PATHS[job]) assert.ok(p.ids.reduce((n, id) => n + SKILLS[id].max, 0) <= 2 + MAX_LEVEL); });
test('以前の版で習得したスキルとSPは、そのまま引き継がれる', () => {
  const old = { swordsman: { blade: 2, power: 5, whirl: 1, flame: 1, chase: 1 }, guard: { armor: 3, taunt: 1, cover: 2, smash: 1, endure: 1 }, mage: { fire: 3, ice: 2, volt: 1, lore: 1, calm: 1 }, healer: { heal: 5, healall: 1, venom: 1, revive: 1, care: 1 } };
  for (const job in old) { const c = hero(job, 6); c.skills = { ...old[job] }; c.sp = 1; const total = Object.values(c.skills).reduce((a, b) => a + b, 0); for (const id in c.skills) { assert.ok(SKILLS[id].job === job && c.skills[id] <= SKILLS[id].max && SKILLS[id].tier === 1, id); assert.ok(figures(id, c.skills[id]).length); } derive(c); assert.ok(PATHS[job].some((p) => spentOn(c, p))); forget(c); assert.equal(c.sp, total + 1); }
});
test('性能の説明に、不明な値がない', () => { for (const id in SKILLS) for (const n of [1, SKILLS[id].max]) for (const [k, v] of figures(id, n)) assert.ok(k && v && !/undefined|NaN|Infinity/.test(k + v), id); });

/** 区画の高さ（px）。画面の高さが最小（1280）の場合。css/tree.css の寸法から求める */
const css = fs.readFileSync(new URL('../css/tree.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), px = (re) => { const m = re.exec(css); assert.ok(m, `${re}`); return +m[1]; };
const MAP = 1280 - px(/\.sk-map \{[^}]*top: (\d+)px/) - px(/bottom: calc\(var\(--info\) \+ (\d+)px/) - px(/--info: calc\((\d+)px/), HEAD = px(/\.zone h3 \{[^}]*height: (\d+)px/), tallOf = (z, l) => (z.key[0] === 'p' ? MAP - HEAD : (MAP - 12 - HEAD * 3) * z.grow / l.slice(3).reduce((n, x) => n + x.grow, 0));
test('スキル画面は、1画面に全スキルを1度ずつ掲載し、札は区画に収まり、互いに重ならない', () => {
  assert.ok(new RegExp(`repeat\\(4, ${ZONE}px\\)`).test(css), '区画の幅は、CSS と一致する');
  for (const job in JOBS) {
    const l = zonesOf(job); assert.deepEqual(l.flatMap((z) => z.cards.map((k) => k.id)).sort(), [...skillsOf(job), ...fusesOf(job)].sort()); assert.deepEqual(l.map((z) => z.cards.length), [10, 10, 10, 4, 4, 3]); for (const id of [...skillsOf(job), ...fusesOf(job)]) assert.ok(l[zoneOf(job, id)].cards.some((k) => k.id === id));
    for (const z of l) {
      const H = tallOf(z, l), box = z.cards.map((k) => { const [w, t] = sizeOf(k.id); return { id: k.id, l: k.x - w / 2, r: k.x + w / 2, t: k.y * H - t / 2, b: k.y * H + t / 2 }; });
      for (const a of box) { assert.ok(a.l >= 4 && a.r <= ZONE - 4 && a.t >= 2 && a.b <= H - 2, `${a.id} が、${z.name}の区画を超えています ${JSON.stringify(a)} ${H}`); for (const b of box) if (a !== b) assert.ok(a.r + 8 <= b.l || b.r + 8 <= a.l || a.b + 8 <= b.t || b.b + 8 <= a.t, `${a.id} と ${b.id} の間隔が不足しています`); }
    }
  }
});
test('前提となるスキルは必ず上に位置し、同じ階級は同じ帯に並ぶ。線は前提と一致し、交差せず、ほかの札の裏を通らない', () => {
  for (const job in JOBS) { const l = zonesOf(job); for (const z of l) {
    const H = tallOf(z, l), at = Object.fromEntries(z.cards.map((k) => [k.id, k]));
    for (const k of z.cards) { const s = SKILLS[k.id]; if (s.path >= 0 && !s.fuse) { const [top, h] = bandAt(BANDS[s.tier - 1]); assert.ok(k.y > top && k.y < top + h, `${k.id} の帯`); } assert.deepEqual(z.links.filter((x) => x.to === k.id).map((x) => [x.from, x.need]).sort(), Object.entries(s.req || {}).sort()); for (const r in s.req) assert.ok(at[r].y < at[k.id].y, `${r} は、${k.id} より上に位置する`); }
    const lines = z.links.map((x) => { const n = wire(z, x).match(/[MHV][\d. ]+/g), seg = []; let [a, b] = n[0].slice(1).split(' ').map(Number); const from = [a, b]; for (const c of n.slice(1)) { const v = +c.slice(1), [A, B] = c[0] === 'H' ? [v, b] : [a, v]; assert.ok(B >= b, '線は、上へ戻らない'); seg.push([Math.min(a, A) * ZONE / 100, Math.min(b, B) * H / 100, Math.max(a, A) * ZONE / 100, Math.max(b, B) * H / 100]); [a, b] = [A, B]; } return { ...x, seg, a: from, b: [a, b] }; });
    for (const x of lines) {
      for (const [id, [X, Y]] of [[x.from, x.a], [x.to, x.b]]) { assert.ok(Math.abs(X * ZONE / 100 - at[id].x) < sizeOf(id)[0] / 2 - 8 && Math.abs(Y / 100 - at[id].y) < .001, `${x.from} から ${x.to} への線の端`); }
      for (const k of z.cards) if (k.id !== x.from && k.id !== x.to) { const [w, t] = sizeOf(k.id); for (const [a, b, A, B] of x.seg) assert.ok(A < k.x - w / 2 || a > k.x + w / 2 || B < k.y * H - t / 2 || b > k.y * H + t / 2, `${x.from} から ${x.to} への線が、${k.id} の裏を通ります`); }
      for (const y of lines) if (x.from !== y.from && x !== y) for (const [a, b, A, B] of x.seg) for (const [c, d, C, D] of y.seg) assert.ok(A + 6 < c || C + 6 < a || B < d || D < b || (B === d || D === b) || x.to === y.to && Math.abs(B - D) < 1 && Math.min(Math.abs(a - c), Math.abs(A - C)) >= 6, `${x.from}→${x.to} と ${y.from}→${y.to} の線が重なります`);
    }
  } }
});

test('強化は、対象と期間のとおりに働き、終了すると元に戻る', () => {
  const { B, use } = setup(), a = B.allies[0]; use(3, 'cheer'); assert.ok(frontOf(B).length === 4 && B.allies.every((x) => modOf(x, 'might', 1) > 1 === frontOf(B).includes(x)), '前衛だけに働く'); use(3, 'awaken', 0); assert.ok(modOf(a, 'might', 1) >= 1.4); assert.equal(modOf(B.allies[1], 'crit', 0), 0);
  for (const u of [...B.allies]) for (const k in u.buff) u.buff[k].turns = 1; B.foes[0].e = { ...B.foes[0].e, acts: [['bloom', 1]] }; B.queue = [B.foes[0]]; takeTurn(B, null, makeRng(1), {}); assert.equal(modOf(a, 'might', 1), 1);
});
test('気合溜めは、次の物理攻撃の1度だけに働く', () => { const { B, use } = setup(); let plain = 0, strong = 0; for (let n = 0; n < 30; n++) plain += sum(use(0, 'power')); for (let n = 0; n < 30; n++) { use(0, 'charge'); assert.ok(B.allies[0].buff.charge); strong += sum(use(0, 'power')); assert.ok(!B.allies[0].buff.charge); } assert.ok(strong / plain > 1.7 && strong / plain < 2.5, `${strong / plain}`); });
test('段数、連鎖、無作為の攻撃は、定義した回数だけ命中する', () => { const { use } = setup(['wolf', 'wolf', 'wolf']); assert.equal(of(use(0, 'swallow'), 'dmg').length, 3); assert.equal(of(use(0, 'blossom'), 'dmg').length, 6); assert.equal(of(use(0, 'shadowless'), 'dmg').length, 9); assert.equal(of(use(2, 'barrage'), 'dmg').length, 7); const l = of(use(2, 'chain'), 'dmg'); assert.equal(l.length, 3); assert.ok(l[0].i !== l[1].i && l[1].i !== l[2].i, '同じ敵へは続けて連鎖しない'); });
test('聖樹の大盾は、1人につき1度だけ攻撃を防ぐ', () => { const { B, use, foe } = setup(); use(1, 'sanctuary'); assert.ok(frontOf(B).every((a) => a.buff.veil)); const one = foe('stomp'); assert.equal(of(one, 'miss').filter((e) => e.veil).length, 4); assert.equal(of(one, 'dmg').length, 0); assert.ok(frontOf(B).every((a) => !a.buff.veil)); assert.equal(of(foe('stomp'), 'dmg').length, 4); });
test('火傷と凍結は、ターンの経過で終わり、火傷はダメージを与える', () => {
  const { B, use, rng } = setup(['wolf']); for (let n = 0; n < 30 && !B.foes[0].ail.burn; n++) use(0, 'inferno'); assert.ok(B.foes[0].ail.burn); let burnt = 0; for (let n = 0; n < 4; n++) { B.foes[0].e = { ...B.foes[0].e, acts: [['bite', 1]] }; B.allies.forEach((a) => { a.ref.hp = a.d.hp; }); B.queue = [B.foes[0]]; burnt += of(startTurn(B, rng) || takeTurn(B, null, rng, {}), 'dmg').filter((e) => e.dot === 'burn').length; } assert.equal(burnt, 3); assert.ok(!B.foes[0].ail.burn);
});
test('世界樹の雫は、戦闘不能の者も復帰させる。活力の薬は、自分には使用できない', () => {
  const { B, use } = setup(); B.allies[0].ref.hp = 0; B.allies[2].ref.hp = 5; B.allies[2].ref.ail = { poison: 3 }; use(3, 'miracle'); assert.ok(B.allies.every(alive)); assert.deepEqual(B.allies[2].ref.ail, {}); assert.ok(B.allies[2].ref.hp > 5);
  const tp = B.allies[3].ref.tp; assert.equal(of(use(3, 'vigor', 3), 'msg').length, 1); assert.equal(B.allies[3].ref.tp, tp); B.allies[2].ref.tp = 0; use(3, 'vigor', 2); assert.equal(B.allies[2].ref.tp, SKILLS.vigor.power(1));
});

/* ---- 階層の拡大に合わせて追加したスキル ---- */
test('巨大な敵への威力の上昇と、状態異常の種類に応じた威力の上昇が働く', () => {
  const avg = (id, i, prep) => { const { B, use } = setup(['wolf'], 5); let n = 0; for (let k = 0; k < 40; k++) { prep?.(B); n += sum(use(i, id)); } return n / 40; };
  const big = (B) => { B.foes[0].e = { ...B.foes[0].e, boss: true }; }; assert.ok(Math.abs(avg('bossbane', 0, big) / avg('bossbane', 0) - 1.5) < .2);
  const sick = (B) => { B.foes[0].ail = { poison: 9, burn: 9, blind: 9 }; }; assert.ok(avg('outbreak', 3, sick) > avg('outbreak', 3) * 1.4);
});
test('魔力充填は次の術の1回だけに働き、属性の付与は物理攻撃に追加ダメージを与える', () => {
  const { B, use } = setup(['wolf']); let plain = 0, strong = 0; for (let n = 0; n < 30; n++) plain += sum(use(2, 'fire')); for (let n = 0; n < 30; n++) { use(2, 'overload'); assert.ok(B.allies[2].buff.surge); strong += sum(use(2, 'fire')); assert.ok(!B.allies[2].buff.surge); } assert.ok(strong / plain > 1.5);
  use(2, 'embersoul'); const hits = of(use(0, 'power'), 'dmg'); assert.equal(hits.length, 2); assert.equal(hits[1].elem, 'fire');
});
test('返し棘は物理攻撃のダメージを反射し、朝露の備えは戦闘の開始時に働く', () => {
  const { B, use, foe } = setup(['wolf']); use(1, 'spikes'); B.allies.forEach((a, i) => { if (i !== 1) a.ref.hp = 0; }); const ev = foe('bite'); assert.ok(ev.some((e) => e.t === 'act' && e.name === 'スパイクアーマー') && ev.some((e) => e.t === 'dmg' && e.side === 'f'));
  const g = State.newGame(); Object.keys(JOBS).slice(0, 4).forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g); Object.assign(P[3].skills, { care: 3, prelude: 1 }); const N = makeBattle(P, ['wolf'], makeRng(1)); assert.ok(N.allies.every((a) => a.buff.regen?.turns === 3));
});
test('時の砂時計は、仲間を直ちに行動させ、1ターンに1回だけ使用できる', () => {
  const { B, use } = setup(['wolf']); const ev = use(3, 'hourglass', 0); assert.equal(of(ev, 'again').length, 1); assert.equal(B.queue[0], B.allies[0]); assert.equal(of(use(3, 'hourglass', 0), 'msg').length, 1);
});

test('スキル画面のクラス名は、ほかの画面の配置の指定と重複しない', () => {
  const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8'), DEMO = ['demo', 'deck', 'field'];
  const used = new Set([...read('../js/tree.js').matchAll(/class: ['`]([^'`$]*)/g)].flatMap((m) => m[1].split(/\s+/)).filter((n) => n && !DEMO.includes(n))); assert.ok(used.size > 20 && used.has('sk-bar'));
  for (const file of ['style', 'menu', 'kit']) for (const [, sel, body] of read(`../css/${file}.css`).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/position: *(absolute|fixed)|pointer-events: *none|display: *none/.test(body)) continue;
    for (const s of sel.split(',')) { const m = /^\.([\w-]+)$/.exec(s.trim()); assert.ok(!m || !used.has(m[1]), `${file}.css の .${m?.[1]} が、スキル画面の配置に影響します`); }
  }
});

/* ---- 習得の取り消し ---- */
const copy = (x) => JSON.parse(JSON.stringify(x)), grown = (job, lv, seed) => { const c = hero(job, lv), rng = makeRng(seed), ids = skillsOf(job), steps = [[copy(c.skills), c.sp]]; return { c, rng, ids, steps, mark: () => steps.push([copy(c.skills), c.sp]) }; };
const sound = (c, sum) => { assert.equal(c.sp + Object.values(c.skills).reduce((a, b) => a + b, 0), sum); assert.ok(c.sp >= 0); for (const id in c.skills) { assert.ok(c.skills[id] > 0 && c.skills[id] <= SKILLS[id].max, id); for (const [k, n] of Object.entries(SKILLS[id].req || {})) assert.ok((c.skills[k] || 0) >= n, `${id} の前提 ${k}`); } };

test('習得、Lvを下げる操作、やり直しは、順に1つずつ取り消すことができ、各時点の習得状況とSPに戻る', () => {
  for (const job in JOBS) for (const seed of [1, 2, 3]) {
    const { c, rng, ids, steps, mark } = grown(job, 60, seed), sum = c.sp, pickOf = (l) => l[Math.floor(rng.next() * l.length)];
    for (let i = 0; i < 90; i++) { const r = rng.next(); if (r < .02 && Object.keys(c.skills).length) { forget(c); mark(); } else if (r < .25) { const l = ids.filter((k) => c.skills[k] && !leaning(c, k).length); if (l.length) { assert.ok(lower(c, pickOf(l))); mark(); } } else { const l = ids.filter((k) => canLearn(c, k)); if (l.length) { assert.ok(learn(c, pickOf(l))); mark(); } } sound(c, sum); }
    assert.ok(steps.length > 60); const again = copy(c); // 保存と読み込みの後も、取り消しを継続できる
    for (const who of [c, again]) { for (let i = steps.length - 2; i >= 0; i--) { assert.ok(undo(who), `${job} ${i}`); assert.deepEqual([who.skills, who.sp], steps[i]); sound(who, sum); } assert.equal(undo(who), null); }
  }
});

test('習得済みのスキルの前提となっているスキルは、条件を下回るLvには下げられない', () => {
  let seen = 0; for (const job in JOBS) for (const id of skillsOf(job)) for (const [k, need] of Object.entries(SKILLS[id].req || {})) {
    const c = hero(job, 80), give = (x, n) => { for (const [y, m] of Object.entries(SKILLS[x].req || {})) give(y, m); while ((c.skills[x] || 0) < n) assert.ok(learn(c, x), x); }; c.sp = 200; give(id, 1); const have = c.skills[k];
    for (let i = have; i > need; i--) if (!leaning(c, k).length) assert.ok(lower(c, k)); if (c.skills[k] === need) { assert.ok(leaning(c, k).includes(id)); const was = copy(c); assert.equal(lower(c, k), false); assert.deepEqual(copy(c), was); seen++; }
  }
  assert.ok(seen > 60, `${seen}`);
});

test('合体技の元のスキルのLvを下げると使用できなくなり、取り消すと再び使用できる。記録がない仲間と、記録が一致しない仲間は、取り消せない', () => {
  const c = hero('swordsman', 60), [art] = fusesOf('swordsman'), [a, b] = SKILLS[art].fuse; c.sp = 99; const give = (x, n) => { for (const [y, m] of Object.entries(SKILLS[x].req || {})) give(y, m); while ((c.skills[x] || 0) < n) learn(c, x); }; give(a, SKILLS[a].max); give(b, SKILLS[b].max);
  assert.ok(fused(c, art)); assert.ok(lower(c, a)); assert.ok(!fused(c, art)); assert.deepEqual(undo(c), { id: a, by: 1 }); assert.ok(fused(c, art)); forget(c); assert.ok(!fused(c, art)); assert.deepEqual(undo(c), { all: true }); assert.ok(fused(c, art));
  const old = hero('mage', 5); assert.equal(undo(old), null); const [first] = PATHS.mage[0].ids; learn(old, first); old.skills = {}; assert.equal(undo(old), null); assert.deepEqual(old.log, []); assert.equal(lower(old, first), false);
  const long = hero('mage', 5), root = first; for (let i = 0; i < 300; i++) { learn(long, root); lower(long, root); } assert.equal(long.log.length, 200, '記録の件数には上限がある');
});

test('スキル画面の札は、階級が上がるほど大きくなり、常に動く札は、習得できる札、秘奥義、合体技に限る', () => {
  const area = [1, 2, 3, 4, 5].map((t) => CARD[t][0] * CARD[t][1]); assert.ok(area.every((v, i) => !i || v >= area[i - 1]) && area[4] > area[3] && area[3] > area[2] && area[2] > area[0], area.join(' ')); assert.ok(CARD.art[0] * CARD.art[1] > area[3]);
  assert.ok(!/url\(/.test(css), '装飾の画像は使用しない');
  // 光の対象と、動きを抑える設定での停止
  const moving = [...css.matchAll(/([^{}]+)\{[^{}]*animation: [^;]*infinite/g)].map((m) => m[1].trim()); assert.deepEqual(moving, ['.node.can.ready::after', '.node:is(.rk5, .rk6):is(.on, .max)::before']); assert.match(css, /prefers-reduced-motion: reduce\) \{[^}]*\.node::before, \.node::after \{ animation: none !important/);
});

/* ---- 装備によるスキルのLvの加算 ---- */
/** 前提となるスキルを含めて習得する */
const give = (c, id, n) => { for (const [k, m] of Object.entries(SKILLS[id].req || {})) give(c, k, m); while ((c.skills[id] || 0) < n) assert.ok(learn(c, id), id); };
const lift = (c, id, v) => { c.equip.acc = { ...(c.equip.acc || { uid: 900, base: 'charm1', rarity: 3 }), affixes: [{ id: 'skill', skill: id, v }] }; }, bare = (c) => { c.equip.acc = null; };
/** 前提のLvが2以上のスキル。[職業, スキル, 前提, 必要なLv] */
const PAIRS = Object.keys(JOBS).flatMap((job) => skillsOf(job).flatMap((id) => Object.entries(SKILLS[id].req || {}).filter(([, n]) => n > 1).map(([k, n]) => [job, id, k, n])));
/** id の前提のうち、key だけをLv1にとどめた冒険者 */
const short = (job, id, key) => { const c = hero(job, 80); c.sp = 300; for (const [k, m] of Object.entries(SKILLS[id].req)) if (k !== key) give(c, k, m); give(c, key, 1); return c; };

test('装備によるLvの加算は、習得済みのスキルだけに働き、習得の条件にも含まれる', () => {
  assert.ok(PAIRS.length > 60);
  for (const [job, id, key, need] of PAIRS) {
    const c = short(job, id, key); if (c.skills[key] >= need) continue; // ほかの前提の条件として、既に習得している場合
    const lack = need - c.skills[key], sum = c.sp + Object.values(c.skills).reduce((a, b) => a + b, 0); assert.equal(canLearn(c, id), false, `${id}：加算なし`);
    if (lack > 1) { lift(c, key, lack - 1); assert.equal(canLearn(c, id), false, `${id}：加算が1不足`); }
    lift(c, key, lack); assert.deepEqual(needs(c, id).filter((x) => x.gear).map((x) => [x.id, x.now]), [[key, need]]); assert.ok(learn(c, id), `${id}：加算あり`); assert.ok(readyOf(c).includes(id)); assert.equal(skillLevel(c, id), 1);
    // 装備を外すと使用できなくなり、習得した内容とSPは変わらない。再び装着すると使用できる
    const was = copy([c.skills, c.sp]), had = readyOf(c); bare(c); assert.ok(!readyOf(c).includes(id) && !usableSkills(c).includes(id)); assert.equal(skillLevel(c, id), 0); assert.equal(derive(c).rank[id] || 0, 0); assert.match(changeText(c, had), /使用できません。$/); assert.equal(canLearn(c, id), false); assert.deepEqual(copy([c.skills, c.sp]), was);
    const less = readyOf(c); lift(c, key, lack); assert.ok(readyOf(c).includes(id)); assert.match(changeText(c, less), /使用できます。$/); assert.equal(c.sp + Object.values(c.skills).reduce((a, b) => a + b, 0), sum);
    // SPで条件を満たした後は、装備を外しても使用できる
    while (c.skills[key] < need) assert.ok(learn(c, key)); bare(c); assert.ok(readyOf(c).includes(id));
  }
  const c = hero('swordsman', 80), [root, next] = PATHS.swordsman[0].ids; lift(c, root, 5); assert.equal(skillLevel(c, root), 0, '未習得のスキルには加算しない'); assert.equal(canLearn(c, next), false); assert.ok(learn(c, root)); assert.equal(skillLevel(c, root), 6); assert.ok(canLearn(c, next));
});

test('前提を満たさなくなると、その先のスキルも連鎖して使用できなくなり、常時発動の効果、後衛、合体技の条件からも外れる', () => {
  let deep = 0, fx = 0; for (const job in JOBS) for (const p of PATHS[job]) {
    const c = hero(job, 80); c.sp = 300; for (const id of p.ids) give(c, id, SKILLS[id].max); const [root] = p.ids, all = readyOf(c); assert.ok(p.ids.every((id) => all.includes(id)));
    c.skills[root] = 1; const kids = p.ids.filter((id) => (SKILLS[id].req?.[root] || 0) > 1), line = new Set(kids); if (!kids.length) continue; for (let n = 0; n < 9; n++) for (const id of p.ids) if (Object.keys(SKILLS[id].req || {}).some((k) => line.has(k))) line.add(id);
    const now = readyOf(c), d = derive(c); for (const id of p.ids) assert.equal(now.includes(id), !line.has(id), `${root} の先の ${id}`); if (line.size > kids.length) deep++;
    for (const id of line) if (SKILLS[id].type === 'passive') { assert.ok(!d.rank[id], id); fx++; }
    lift(c, root, 9); assert.deepEqual(readyOf(c).sort(), all.sort(), '加算により、すべて復帰する');
  }
  assert.ok(deep > 8 && fx > 4, `${deep} ${fx}`);
});

test('装備の加算で習得したスキルがある場合も、Lvを下げる操作と取り消しで、SPと習得状況が失われない', () => {
  let held = 0, dead = 0; for (const [job, id, key, need] of PAIRS) {
    const c = short(job, id, key); if (c.skills[key] >= need) continue; const sum = c.sp + Object.values(c.skills).reduce((a, b) => a + b, 0), total = () => c.sp + Object.values(c.skills).reduce((a, b) => a + b, 0), start = copy([c.skills, c.sp]);
    lift(c, key, need - c.skills[key]); assert.ok(learn(c, id)); assert.ok(leaning(c, key).includes(id), '使用中のスキルの前提は、下げられない'); assert.equal(lower(c, key), false); held++;
    lift(c, key, need); while (c.skills[key] < SKILLS[key].max) learn(c, key); assert.ok(!leaning(c, key).includes(id), '余裕がある場合は、下げられる'); while (c.log.length && c.skills[key] > start[0][key]) assert.ok(undo(c));
    bare(c); assert.ok(!readyOf(c).includes(id)); assert.ok(!leaning(c, key).includes(id), '使用できないスキルは、前提を固定しない'); dead++;
    const again = copy(c); assert.ok(lower(c, id), '使用できないスキルのSPは、回収できる'); assert.equal(total(), sum); assert.deepEqual([c.skills, c.sp], start); // Lvを下げて回収した場合
    assert.ok(undo(again)); assert.deepEqual([again.skills, again.sp], start); // 装備を外した後に取り消した場合
  }
  assert.ok(held > 40 && dead > 40, `${held} ${dead}`);
});
