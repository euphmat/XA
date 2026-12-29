// 合体技と真価の計算。戦闘の計算（battle.js）から呼び出し、命中の時刻を並べた譜面に沿って、段ごとに対象、属性、効果を変化させる。
// 出来事には、段の番号（note）を付ける。動きの側は、同じ番号の出来事を、譜面の時刻に合わせて表示する。
import { SKILLS, ELEMENT, JOBS } from './data.js';
import { APEX } from './apex.js';
import { BP, BOOST, STAGES } from './rules.js';

const fixed = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, () => v]));
/** 合体技の、1体に与える威力の合計。無作為の段は、対象が1体だけの場合の値になる */
export const sumOf = (s) => s.score.concat(s.snap || []).reduce((n, x) => n + (!x.p || x.to === 'rest' || x.to === 'sick' || x.when ? 0 : x.p * (x.to === 'brand' ? s.score.filter((y) => y.brand).length : 1)), 0);
/** 真価の割合の基準となる、元のスキルの威力。対象が毎回変わるスキルは、半分を1体分とする */
export const baseOf = (s, lv) => (s.score ? sumOf(s) * (s.score.some((x) => x.brand) ? .5 : 1) : ['phys', 'magic', 'summon', 'trap'].includes(s.type) && s.target !== 'allies' && s.power ? s.power(lv) * (s.chain ? s.chain * .5 : (s.hits || 1) * (s.scatter ? .5 : 1)) : 1);
/** 真価を発動できるかどうか。装備による Lv+ は含めない。合体技は、元の2つが最大の場合だけ使用できるため、常に満たす */
export const mastered = (c, id) => !!APEX[id] && (!!SKILLS[id].fuse || (c.skills[id] || 0) >= SKILLS[id].max);

/** K は、battle.js の1回の行動の中で使用する処理の一式。tag は、以降の出来事に付ける段の番号を設定する */
export function makeRite(K) {
  const { B, rng, push, tag, at, alive, foes, allies, crew, strike, heal, cure, bless, inflict, chip, gainBp, gainTp, serve, lingering, spiritsOf, passive, foeTarget, mateOf, rearOf, healPower, matchup, relay } = K;
  const lowest = (l) => [...l].sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0];
  const lasting = (a) => passive(a, 'lasting') + (a.d.fx.last || 0);
  /** 行動の順番を、このターンの最後にする */
  const postpone = (f) => { if (f.e.boss || !alive(f) || !B.queue.includes(f) || B.queue[B.queue.length - 1] === f) return; B.queue = [...B.queue.filter((x) => x !== f), f]; push('late', at(f)); };
  /** 死の宣告の残りのターン数を減らす。直ちに倒れることはない */
  const hasten = (f, n) => { if (!alive(f) || !(f.ail.doom > 1)) return; f.ail.doom = Math.max(1, f.ail.doom - n); push('omen', { ...at(f), val: f.ail.doom }); };
  /** 状態異常を取り除く。取り除いた場合は true */
  const eat = (f, kind) => { if (!alive(f) || !f.ail[kind]) return false; delete f.ail[kind]; push('recover', { ...at(f), kind, eaten: true }); return true; };
  const linger = (f) => { if (!alive(f) || !f.broken || f.held) return; f.held = true; f.broken++; push('hold', at(f)); };
  /** 属性ごとの固有効果による状態異常 */
  const taint = (a, f, el) => { const own = ELEMENT[el]?.ail; if (own && a.d.fx[own[1]]) inflict(f, own[0], a.d.fx[own[1]] / 100, a); };
  const sick = (f) => Object.keys(f.ail).length;

  /** 味方1人への効果 */
  const care = (a, u, x, { up = 0, turns = x.turns || 2, mul = 1 } = {}) => {
    if (!alive(u)) return; const mend = 1 + BOOST.heal * up;
    if (x.heal) heal(u, healPower(a.d, { power: () => x.heal * mul }, 1) * mend * rng.range(.95, 1.05)); if (x.hp && u.ref.hp < u.d.hp) heal(u, u.d.hp * x.hp); if (x.cure) cure(u); if (x.tp) gainTp(u, u.d.tp * x.tp);
    if (x.mods) bless(u, fixed(x.mods), 1, turns + lasting(a), undefined, x.stages || 1); if (x.bp) gainBp(u, x.bp);
  };
  const teamOf = (a, to, one) => { const m = mateOf(a); return { self: () => [a], mate: () => (m && alive(m) ? [m] : [a]), low: () => [lowest(allies())], one: () => [one && alive(one) ? one : a], front: allies, rear: () => rearOf(), all: crew }[to]().filter(Boolean); };

  /** 譜面に沿って、1段ずつ処理する。k は威力の倍率。攻撃の結果（印の数、取り除いた状態異常など）は、後の段に影響する */
  const play = (a, s, score, { main, k, lv = 1, up = 0, spent = 0 }) => {
    const magic = s.type === 'magic', marks = new Map(), order = foes(), first = Math.max(0, order.indexOf(main)), low = a.ref.hp <= a.d.hp * .5, stages = up >= BP.most ? STAGES : 1; let cur = main, eaten = false, broke = false;
    score.forEach((n, i) => {
      if (!alive(a)) return; tag(i); broke ||= !!main.broken; if (cur && !alive(cur)) cur = foes()[0];
      if (n.when === 'low' && !low || n.when === 'broken' && !broke) return;
      let sum = 0; const el = n.el || s.elem;
      if (n.p && foes().length) {
        const alives = order.filter(alive), list = n.to === 'foes' ? foes() : n.to === 'rest' ? foes().filter((f) => f !== main) : n.to === 'any' ? [rng.pick(foes())] : n.to === 'turn' ? [alives[(first + n.g) % alives.length]] : n.to === 'brand' ? foes().filter((f) => marks.has(f)) : n.to === 'sick' ? foes().filter((f) => sick(f) > n.over) : [cur];
        for (const f of list) {
          if (!f || !alive(f)) continue;
          const got = strike(a, f, { power: n.p * k * (n.to === 'brand' ? marks.get(f) : 1), elem: el, magic, s: { target: s.target, sure: n.sure, pierce: n.pierce, crit: n.crit, versus: n.versus, execute: n.execute, vengeance: n.vengeance && (() => n.vengeance) }, lv, hit: i, spent, pry: n.pry || 0 }); if (!got) continue; sum += got;
          if (n.brand) marks.set(f, (marks.get(f) || 0) + 1); if (n.keen && matchup(f.e.mod, el) > 1) chip(f, n.keen); if (n.ail) inflict(f, n.ail[0], n.ail[1] + BOOST.ail * up, a); taint(a, f, el);
          if (n.weaken) bless(f, fixed(n.weaken), 1, (n.turns || 2) + lasting(a) + up, undefined, stages); if (n.eat && eat(f, n.eat)) eaten = true; if (n.delay) postpone(f); if (n.doom) hasten(f, n.doom);
        }
        if (n.leech && sum && a.ref.hp < a.d.hp) heal(a, sum * n.leech); if (n.feast && sum) { const l = allies().filter((u) => u.ref.hp < u.d.hp); for (const u of l) heal(u, sum * n.feast / Math.max(1, l.length)); }
      }
      if (n.lay) push('trap', { ...at(a), id: s.id, text: '矢の陣を仕掛けました。' });
      if (n.aid && (!n.p || sum || n.to)) for (const u of teamOf(a, n.aid.to)) care(a, u, n.aid, { up, turns: (n.aid.turns || 2) + up, mul: eaten && n.aid.bonus ? n.aid.bonus : 1 });
    });
    tag();
  };

  /** 合体技を発動する。target は対象の敵の番号 */
  const fuse = (a, s, target, { k, lv, up, spent, more }) => {
    const main = foeTarget(target); if (!main) return;
    push('act', { ...at(a), kind: s.type === 'magic' ? 'cast' : 'attack', ...more, elem: s.elem, all: s.target === 'foes', target: at(main), tp: a.ref.tp, hp: a.ref.hp, score: true });
    play(a, s, s.score, { main, k, lv, up, spent }); if (alive(main)) relay(a, main);
    if (s.snap && alive(a)) B.traps = [...B.traps.filter((t) => t.id !== s.id), { a, id: s.id, lv, up, apex: up >= BP.most }];
    const call = s.score.find((n) => n.serve)?.serve; if (call) for (const sp of spiritsOf(a)) if (foes().length) serve(sp, lingering(sp) * call * (1 + BOOST.power * up));
  };

  /** 真価の内容に、条件を満たした場合の内容を加える */
  const gather = (a, x, main) => {
    const [cond, more] = x.x || [], wide = foes(), ok = { broken: () => main?.broken, sick: () => (x.to === 'foes' ? wide.some(sick) : main && sick(main)), low: () => a.ref.hp <= a.d.hp * .5, doom: () => wide.some((f) => f.ail.doom), trap: () => B.traps.length, spirit: () => spiritsOf(a).length };
    if (!cond || !ok[cond]()) return x; return { ...x, ...more, h: [...x.h || [], ...more.h || []], aid: [...x.aid || [], ...more.aid || []], met: cond };
  };
  /** 真価を発動する。s は元のスキル、target は敵の番号、one は対象の味方、k は威力の倍率 */
  const apex = (a, id, s, { target, one, k, lv, up }) => {
    if (!foes().length || !alive(a)) return; const base = baseOf(s, lv) * k, whole = s.target === 'foes', plan = APEX[id], to = plan.to || (whole ? 'foes' : 'foe');
    const main = whole && to === 'foe' ? [...foes()].sort((p, q) => q.hp - p.hp)[0] : foeTarget(target), x = gather(a, plan, main), hits = x.h || [], magic = ['magic', 'summon'].includes(s.type) || !s.power && a.d.mat > a.d.atk, elem = x.cycle?.[0] || x.el || s.elem || JOBS[a.d.job].elem;
    const pick = () => { if (to === 'foes') return foes(); if (to === 'any') return [rng.pick(foes())]; if (to === 'rest') { const l = foes().filter((f) => f !== main); return l.length ? l : [main].filter(alive); } return [alive(main) ? main : foes()[0]]; };
    push('act', { ...at(a), kind: 'cast', move: 'apex', apex: id, look: x.look, name: `MAXボーナス「${x.name}」`, elem, all: to === 'foes', score: true, steps: hits.length, ...(x.cycle ? { cycle: x.cycle } : {}), ...(hits.length || x.weaken ? { target: at(main) } : { support: true }) });
    const seen = new Set(), stats = { target: to === 'foes' ? 'foes' : 'foe', pierce: x.pierce, crit: x.crit, execute: x.execute }; let sum = 0;
    const blow = (f, pct, el, hit) => strike(a, f, { power: base * pct / 100, elem: el, magic, s: stats, lv, hit });
    hits.forEach((pct, i) => { tag(i); const el = x.cycle ? x.cycle[i % x.cycle.length] : x.el || s.elem || JOBS[a.d.job].elem; if (foes().length) for (const f of pick()) if (f && alive(f)) { const got = blow(f, pct, el, i); if (got) { sum += got; seen.add(f); taint(a, f, el); } } });
    const last = Math.max(0, hits.length - 1), touched = (hits.length ? [...seen] : x.weaken || x.pry || x.delay ? pick() : []).filter(alive); tag(last);
    for (const f of touched) {
      if (x.pry) chip(f, x.pry); for (const n in x.ail) inflict(f, n, x.ail[n], a); if (x.weaken) bless(f, fixed(x.weaken), 1, (x.turns || 2) + lasting(a)); if (x.delay) postpone(f); if (x.hold) linger(f);
    }
    if (x.doom) for (const f of foes()) hasten(f, x.doom);
    if (x.leech && sum && a.ref.hp < a.d.hp) heal(a, sum * x.leech);
    tag(hits.length);
    if (x.spread) for (const f of touched) for (const g of foes()) if (g !== f) for (const n of Object.keys(f.ail)) if (n !== 'doom') inflict(g, n, x.spread, a);
    if (x.burst) for (const f of touched) if (eat(f, x.burst[0])) blow(f, x.burst[1], elem, hits.length);
    for (const [who, o] of x.aid || []) for (const u of teamOf(a, who, one)) care(a, u, o);
    if (x.stay) for (const sp of spiritsOf(a)) { sp.hp += x.stay; sp.max = Math.max(sp.max, sp.hp); push('stay', { ...at(sp), hp: sp.hp, max: sp.max }); }
    if (x.again && !a.sped && alive(a) && foes().length) { a.sped = a.extra = true; B.queue.splice(1, 0, a); push('again', at(a)); }
    tag();
    if (x.serve) for (const sp of spiritsOf(a)) if (foes().length) serve(sp, lingering(sp) * x.serve);
    const m = mateOf(a), f = alive(main) ? main : foes()[0]; if (x.mate && m && alive(m) && f) { push('act', { ...at(m), kind: 'attack', name: 'MAXボーナスの連携', target: at(f), rear: true }); strike(m, f, { power: x.mate, elem: JOBS[m.d.job].elem, magic: m.d.mat > m.d.atk, auto: true }); }
    if (x.spring && B.traps.length && foes().length) K.spring(alive(main) ? main : foes()[0]);
  };
  return { fuse, apex, play };
}
