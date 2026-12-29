// 戦闘の計算。画面には依存せず、1人分の行動の結果を、出来事の列として返す。
// 1ターンは、参加者全員が1度ずつ行動するまでの区切り。行動順は「速」を基に決め、次のターンの分も先に決めておく。
import { ENEMIES, ENEMY_ACTS, SKILLS, ITEMS, JOBS, MODS, ELEMENT, INFUSE, AILS, isGood } from './data.js';
import { SPIRITS, LINGER, makeSpirit } from './spirits.js';
import { sourcesOf } from './arcana.js';
import { boost, capped, each, fitElem, lure, pierceOf, taken } from './gear-fx.js';
import { derive, skillLevel, healPower, costOf } from './chars.js';
import { skillOf } from './powers.js';

/**
 * queue は現在のターンで行動を終えていない者（先頭が、行動中の者）、next は次のターンの行動順（戦闘不能の者を含む）。
 * spirits はとどまっている召喚獣（1人につき最大2体。攻撃の対象にはならない）、traps は設置中の罠（先頭から順に作動する）
 */
export function makeBattle(party, enemyIds, rng, { canFlee = true } = {}) {
  const count = {}, total = {};
  enemyIds.forEach((id) => { total[id] = (total[id] || 0) + 1; });
  const B = {
    turn: 1, canFlee, over: null, spirits: [], traps: [],
    allies: party.map((c, i) => ({ side: 'a', i, ref: c, name: c.name, d: derive(c), row: i < 2 ? 0 : 1, taunt: 0, guard: 0, cover: 0, safe: false, endured: false, reborn: false, again: false, buff: {} })),
    foes: enemyIds.map((id, i) => {
      const e = ENEMIES[id], n = count[id] = (count[id] || 0) + 1;
      return { side: 'f', i, id, e, name: e.name + (total[id] > 1 ? 'ABCD'[n - 1] : ''), hp: e.hp, max: e.hp, ail: {}, buff: {} };
    }),
  };
  for (const a of B.allies) if (alive(a)) { for (const k in a.d.open) a.buff[k] = { v: a.d.open[k][0], turns: a.d.open[k][1] }; if (a.d.fx.rush) a.buff.haste = { v: (a.buff.haste?.v || 1) + a.d.fx.rush / 100, turns: a.buff.haste?.turns || 1 }; } // 装備による、戦闘開始時の強化
  const dew = Math.max(0, ...B.allies.filter(alive).map((a) => { const n = skillLevel(a.ref, 'prelude', a.d); return n ? skillOf(a.d, 'prelude').value(n) : 0; })); // 朝露の備え
  if (dew) for (const a of B.allies) if (alive(a) && !(a.buff.regen?.v > dew)) a.buff.regen = { v: dew, turns: 3 };
  B.queue = rollOrder(B, rng).filter(alive); B.next = rollOrder(B, rng);
  return B;
}
/** 強化、弱体の値。かかっていない場合は or を返す */
export const modOf = (u, k, or) => u.buff[k]?.v ?? or;
const agiOf = (u) => (u.side === 'a' ? u.d.agi : u.e.agi) * modOf(u, 'haste', 1) * (ailOf(u).freeze ? .6 : 1);
/** 1ターン分の行動順を決める */
const rollOrder = (B, rng) => inOrder([...B.allies, ...B.foes, ...B.spirits].map((u) => { u.roll = rng.range(.85, 1.15); return u; }));
const inOrder = (l) => l.map((u) => [u, agiOf(u) * u.roll]).sort((x, y) => y[1] - x[1]).map(([u]) => u);
const hpOf = (u) => (u.side === 'a' ? u.ref.hp : u.hp);
const setHp = (u, v) => { if (u.side === 'a') u.ref.hp = v; else u.hp = v; };
const ailOf = (u) => (u.side === 'a' ? u.ref.ail : u.ail);
/** 状態異常により、属性 el のダメージが増加する倍率（濡れている場合の雷と氷など） */
const soaked = (ail, el) => { let n = 1; for (const k in ail) n *= AILS[k]?.takes?.[el] ?? 1; return n; };
/** 状態異常により、物理攻撃が外れる確率 */
const blur = (u) => { let n = 0; for (const k in ailOf(u)) n = Math.max(n, AILS[k]?.miss || 0); return n; };
/** 味方が与えた状態異常の強さ。使用した者の能力と、付加性能（〜mul）を反映する */
const DOSE = {
  poison: ({ d }) => ({ cap: Math.max(40, d.mat + 20), mul: 1 + (d.fx.toxin || 0) / 100 }),
  burn: ({ d }) => Math.max(d.mat, d.atk) * .45 * (1 + (d.fx.burnmul || 0) / 100),
  bleed: ({ d }) => Math.max(d.mat, d.atk) * .4 * (1 + (d.fx.bleedmul || 0) / 100),
  curse: ({ d }) => Math.max(d.mat, d.atk) * .35 * (1 + (d.fx.cursemul || 0) / 100),
  doom: ({ d }) => Math.max(d.mat, d.atk) * 6 * (1 + (d.fx.pdark || 0) / 100),
};
/** 職業ごとの、与えるダメージを増加させる「心得」。[物理, 術] */
const MASTER = [['blade', 'fletch', 'ambi', 'scythelore'], ['lore', 'pact']];
export const alive = (u) => hpOf(u) > 0;
export const skillCost = (s, lv) => Math.round(s.cost(lv));

/** 逃走の成功率。1人の行動ごとに判定する */
export function fleeRate(B) {
  if (!B.canFlee) return 0; const avg = (l) => l.reduce((n, u) => n + agiOf(u), 0) / l.length;
  return Math.min(.95, Math.max(.2, .35 + (avg(B.allies.filter(alive)) - avg(B.foes.filter(alive))) * .02) + Math.max(0, ...B.allies.filter(alive).map((a) => a.d.fx.flee || 0)) / 100);
}

/**
 * 先頭の者の番を始める。前回の行動による防御などの効果は、ここで終了する。
 * 麻痺で動けない場合は、番を終えて出来事の列を返す。行動できる場合は null を返すため、続けて takeTurn を呼ぶ。
 */
export function startTurn(B, rng) {
  const u = B.queue[0]; if (u.side === 'a' && !u.again && !u.extra) { u.guard = 0; u.cover = 0; u.safe = false; if (u.taunt) u.taunt--; } // 再行動では、効果を継続する
  return ailOf(u).stun && rng.chance(.6) ? perform(B, u, { type: 'stun' }, rng) : null;
}
/**
 * 先頭の者の行動を処理し、番を終える。敵の行動は自動で決まる。cmd は味方の行動：
 * {type:'attack',target} / {type:'skill',id,target} / {type:'guard'} / {type:'item',id,target} / {type:'flee'}
 * bag は道具の所持数（使用した分を減らす）。
 */
export const takeTurn = (B, cmd, rng, bag = {}) => perform(B, B.queue[0], cmd, rng, bag);

function perform(B, actor, cmd, rng, bag) {
  const ev = [], push = (t, o) => ev.push({ t, ...o });
  const foes = () => B.foes.filter(alive), allies = () => B.allies.filter(alive);
  let dealt = 0; // 行動した者が、この番に相手へ与えたダメージ。呪いのダメージの計算に使用する
  const at = (u) => ({ side: u.side, i: u.i }), fallen = []; // fallen は、この行動で倒れた敵と、その時点の状態異常

  const kill = (u) => {
    const ail = ailOf(u); if (u.side === 'f') fallen.push({ u, ail: { ...ail } }); for (const k in ail) delete ail[k]; u.buff = {}; if (u.side === 'a') { u.guard = u.cover = u.taunt = 0; u.safe = false; for (const x of allies()) if (x !== u && x.d.fx.avenge) x.gain = (x.gain || 0) + x.d.fx.avenge; }
    B.queue = B.queue.filter((x) => x !== u); push('die', at(u)); // 復帰した場合は、次のターンから行動する
    if (u.side === 'a') for (const sp of spiritsOf(u)) leave(sp);
  };
  const spiritsOf = (a) => B.spirits.filter((sp) => sp.owner === a);
  /** 召喚獣が去る */
  const leave = (sp, tick) => { sp.hp = 0; for (const k of ['spirits', 'queue', 'next']) B[k] = B[k].filter((x) => x !== sp); push('leave', { ...at(sp), ...(tick ? { tick } : {}) }); };
  const hurt = (u, val, o = {}) => {
    val = Math.max(1, Math.round(val));
    let hp = Math.max(u.buff.deathless ? 1 : 0, hpOf(u) - val); if (u.side !== actor.side) dealt += val;
    if (!hp && u.side === 'a' && !u.endured) {
      const lv = skillLevel(u.ref, 'endure', u.d);
      if (lv && rng.chance(SKILLS.endure.value(lv))) { hp = Math.max(1, Math.round(u.d.hp * (u.d.fx.rise || 0))); u.endured = true; o.endure = true; }
    }
    setHp(u, hp); push('dmg', { ...at(u), val, hp, ...o });
    if (!hp && u.side === 'a' && u.d.fx.rebirth && !u.reborn) { u.reborn = true; u.ref.ail = {}; setHp(u, Math.max(1, Math.round(u.d.hp * u.d.fx.rebirth))); push('revive', { ...at(u), hp: u.ref.hp, gear: gearOf(u, 'rebirth') }); } else if (!hp && u.side === 'f' && u.e.rise && !u.risen) { u.risen = true; u.ail = {}; u.hp = Math.round(u.max * u.e.rise.hp); push('revive', { ...at(u), hp: u.hp }); push('buff', { ...at(u), text: u.e.rise.say }); } else if (!hp) kill(u);
    if (hp && u.side === 'a' && u.d.fx.lifeline && !u.saved && hp <= u.d.hp * .3) { u.saved = true; heal(u, u.d.hp * u.d.fx.lifeline / 100, { gear: gearOf(u, 'lifeline') }); }
    return val;
  };
  const heal = (u, val, o) => {
    const max = u.side === 'a' ? u.d.hp : u.max, v = Math.min(max - hpOf(u), Math.round(val * (u.side === 'a' ? 1 + (u.d.fx.healr || 0) / 100 : 1)));
    setHp(u, hpOf(u) + v); push('heal', { ...at(u), val: v, hp: hpOf(u), ...o });
  };
  const cure = (u) => { if (Object.keys(u.ref.ail).length) { u.ref.ail = {}; push('cure', at(u)); } };
  const gainTp = (u, v) => { v = Math.min(u.d.tp - u.ref.tp, Math.round(v)); if (v > 0) { u.ref.tp += v; push('tp', { ...at(u), val: v, tp: u.ref.tp }); } };
  /** 常時発動のスキルの値。未習得の場合は 0 */
  const passive = (a, id) => { const n = skillLevel(a.ref, id, a.d); return n ? skillOf(a.d, id).value(n) : 0; };
  /** 常に働く固有効果 k の id。演出に使用する */
  const gearOf = (a, k) => sourcesOf(a.ref).find((x) => x.on?.[k])?.key;
  const best = (id) => Math.max(0, ...allies().map((a) => passive(a, id)));
  /** 強化または弱体を与える。同じ向きの効果が残っている場合は、大きい方の値と、長い方の期間を採用する */
  const bless = (u, mods, lv, turns = Infinity, el) => {
    if (!alive(u)) return; const got = {};
    for (const k in mods) {
      const v = mods[k](lv), old = u.buff[k], span = k === 'veil' ? Infinity : turns, same = old && isGood(k, old.v) === isGood(k, v) && (k !== 'enchant' || old.el === el); got[k] = v;
      u.buff[k] = same ? { v: MODS[k].down && v < 1 ? Math.min(old.v, v) : Math.max(old.v, v), turns: Math.max(old.turns, span) } : { v, turns: span }; if (k === 'enchant') u.buff[k].el = el;
    }
    push('mod', { ...at(u), mods: got, ...(el && got.enchant ? { el } : {}) }); if (mods.haste) B.next = inOrder(B.next); // 次のターンの行動順にも、直ちに反映する
  };
  /** 状態異常。a を渡すと、継続するダメージに、使用した者の能力を反映する */
  const inflict = (u, kind, p, a) => {
    if (!alive(u) || ailOf(u)[kind]) return;
    if (u.side === 'a') { if (B.allies.some((x) => x.safe) || u.d.fx.immune) return; p *= 1 - Math.min(90, u.d.fx.ward || 0) / 100; }
    const ail = ailOf(u), { turns, boss, clears = [] } = AILS[kind]; for (const k in ail) p *= AILS[k]?.aids?.[kind] ?? 1;
    if (u.side === 'f' && u.e.boss) p *= kind === 'stun' ? u.e.stun : boss;
    if (!rng.chance(p)) return;
    ail[kind] = turns; if (a && DOSE[kind]) (u.dot ||= {})[kind] = DOSE[kind](a); const wash = clears.filter((k) => ail[k]); for (const k of wash) delete ail[k];
    push('ail', { ...at(u), kind, ...(wash.length ? { wash } : {}) }); if (kind === 'freeze') B.next = inOrder(B.next);
  };
  /** 味方から敵へのダメージ。s はスキルの定義、lv は習得レベル、hit は、多段攻撃の何段目かを表す（0 から）。与えたダメージを返す */
  const strike = (a, f, { power, elem, magic, s, lv, hit = 0, spent = 0 }) => {
    if (!magic && !s?.sure && blur(a) && rng.chance(blur(a))) { push('miss', { ...at(f), hit, blind: true }); return 0; }
    if (!magic && !s?.sure && f.buff.evade && rng.chance(f.buff.evade.v)) { push('miss', { ...at(f), hit }); return 0; }
    const d = a.d, { fx } = d, ail = f.ail, plain = !s || !!s.plain, wide = s?.target === 'foes'; if (plain) elem = fitElem(a, f, elem); const weakTo = (f.e.mod[elem] ?? 1) > 1, def = (magic ? f.e.mdf : f.e.def) * modOf(f, 'def', 1) * (1 - pierceOf(a, s?.pierce)) * (magic ? 1 - passive(a, 'insight') : 1);
    let mul = power * modOf(a, 'might', 1) * modOf(f, 'aegis', 1) * (1 + boost(B, a, f, { elem, plain, wide, weak: weakTo }) / 100);
    mul *= soaked(ail, elem); if (s?.versus && ail[s.versus.ail]) mul *= s.versus.mul; if (s?.vengeance) mul *= 1 + s.vengeance(lv) * (1 - a.ref.hp / d.hp);
    if (s?.giant && f.e.boss) mul *= s.giant; if (s?.perail) mul *= 1 + s.perail(lv) * Object.keys(ail).length;
    if (s?.execute && f.hp <= f.max * s.execute.at) mul *= s.execute.mul; const calls = magic ? spiritsOf(a).length : 0; if (calls) mul *= (1 + passive(a, 'resonance')) * (1 + (s?.perspirit || 0) * calls);
    mul *= 1 + MASTER[magic ? 1 : 0].reduce((n, id) => (SKILLS[id].job === d.job ? n + passive(a, id) : n), 0); if (magic) mul *= modOf(a, 'surge', 1); else { mul *= modOf(a, 'charge', 1); if (a.row && !JOBS[d.job].ranged) mul *= .75; }
    let val = Math.max(3, (magic ? d.mat : d.atk) * .95 - def * .5) * mul * rng.range(.93, 1.07);
    const m = f.e.mod[elem] ?? 1, crit = rng.chance((d.crit + modOf(a, 'crit', 0) + modOf(f, 'mark', 0) + (s?.crit || 0)) / 100), base = val;
    if (crit) val *= 1.5 + (fx.critd || 0) / 100;
    val = hurt(f, val * m, { crit, weak: m > 1, resist: m < 1, elem, magic, hit });
    const more = (el, n) => { const w = f.e.mod[el] ?? 1; val += hurt(f, n * w * soaked(ail, el), { elem: el, extra: true, weak: w > 1, resist: w < 1, hit }); };
    if (plain) for (const [el, n] of each(fx, 'e', INFUSE)) if (alive(f)) more(el, s?.hits > 1 ? n * .6 : n);
    for (const [el, n] of each(fx, 's', INFUSE)) if (alive(f) && rng.chance(n / 100)) more(el, Math.max(d.atk, d.mat) * .4 * (1 + (fx[`p${el}`] || 0) / 100)); // 固有効果による追撃
    if (!magic && a.buff.enchant && alive(f)) more(a.buff.enchant.el || 'fire', base * a.buff.enchant.v);
    if (fx.leech && alive(a) && a.ref.hp < d.hp) heal(a, Math.max(1, val * fx.leech / 100));
    if (crit && s?.refund && spent && !a.refunded) { a.refunded = true; gainTp(a, spent * s.refund); }
    if (crit && fx.crittp) gainTp(a, fx.crittp); if (plain && fx.drink && !hit) gainTp(a, fx.drink); if (crit && fx.critweak) bless(f, { aegis: () => 1 + fx.critweak / 100 }, 1, 3);
    if (plain) for (const [k, n] of each(fx, 'h', Object.keys(AILS))) inflict(f, k, n / 100, a);
    if (fx.execute && alive(f) && !f.e.boss && f.hp <= f.max * fx.execute / 100) { push('dmg', { ...at(f), val: f.hp, hp: 0, crit: true, extra: true, hit, slain: gearOf(a, 'execute') }); f.hp = 0; kill(f); }
    return val;
  };
  /** 攻撃を伴うスキル。enemies は対象、k は威力の倍率 */
  const barrage = (a, s, lv, enemies, k = 1, spent = 0) => {
    const magic = s.type === 'magic' || s.type === 'summon'; let sum = 0; a.refunded = false;
    const land = (f, hit, m = 1) => { const elem = s.elems ? s.elems[hit % s.elems.length] : s.elem, own = ELEMENT[elem].ail, got = strike(a, f, { power: s.power(lv) * k * m, elem, magic, s, lv, hit, spent }); if (!got) return; sum += got; for (const x in s.ail) if (!s.elems || own?.[0] === x) inflict(f, x, s.ail[x](lv), a); if (own && a.d.fx[own[1]]) inflict(f, own[0], a.d.fx[own[1]] / 100, a); };
    if (s.scatter) { for (let hit = 0; hit < s.hits && foes().length; hit++) land(rng.pick(foes()), hit); } else if (s.chain) { for (let hit = 0, f = enemies[0]; hit < s.chain && f; hit++) { land(f, hit, .85 ** hit); const l = foes().filter((x) => x !== f); f = l.length ? rng.pick(l) : null; } } else for (let hit = 0; hit < (s.hits || 1); hit++) for (const f of enemies) if (alive(f)) land(f, hit);
    if (s.consume) for (const f of enemies) if (alive(f) && f.ail[s.versus.ail]) { delete f.ail[s.versus.ail]; push('recover', { ...at(f), kind: s.versus.ail }); }
    if (s.weaken) for (const f of enemies) bless(f, s.weaken, lv, (s.wane || s.turns) + (a.d.fx.last || 0));
    if (s.leech && sum && alive(a) && a.ref.hp < a.d.hp) heal(a, sum * s.leech(lv));
    if (s.drain) { const l = allies(); for (const u of l) if (u.ref.hp < u.d.hp) heal(u, sum * s.drain(lv) / l.length); }
  };
  /** 召喚獣の行動。呼び出した直後と、とどまっている間の毎ターンに行う。k は威力の倍率 */
  const serve = (sp, k) => {
    const a = sp.owner, s = skillOf(a.d, sp.skill), { lv } = sp, tend = s.target === 'allies' ? s.power : s.tend, hit = s.target === 'allies' ? s.smite && { ...s, power: s.smite, target: 'foe', weaken: undefined } : s;
    const list = !hit ? [] : hit.target === 'foes' ? foes() : [foes().map((f) => [f, modOf(f, 'mark', 0) + (f.e.mod[hit.elem] ?? 1) + rng.next() * .2]).sort((x, y) => y[1] - x[1])[0]?.[0]].filter(Boolean); if (hit && !list.length && !tend) return;
    push('act', { ...at(sp), kind: 'cast', move: sp.id, name: SPIRITS[sp.id].move, elem: s.elem, all: hit?.target === 'foes', support: !hit, ...(list[0] ? { target: at(list[0]) } : {}) });
    if (list.length) barrage(a, hit, lv, list, k);
    if (tend) for (const u of allies()) { heal(u, healPower(a.d, { power: tend }, lv) * k); if (s.cure) cure(u); }
    if (s.mods) for (const u of allies()) bless(u, s.mods, lv, s.span);
  };
  /** とどまっている間の、召喚獣の威力の倍率 */
  const lingering = (sp) => (skillOf(sp.owner.d, sp.skill).linger ?? LINGER) * (1 + passive(sp.owner, 'beastlore'));
  /** 罠の作動。f は行動しようとした敵。行動を阻止した場合は true を返す */
  const spring = (f) => {
    const { a, id, lv } = B.traps.shift(), s = skillOf(a.d, id), all = s.target === 'foes', was = !!f.ail.stun; push('act', { ...at(a), kind: 'cast', move: `${id}_go`, name: `${s.name}が作動`, elem: s.elem, all, target: at(f), counter: true, sprung: id });
    barrage(a, { ...s, type: 'phys' }, lv, all ? foes() : [f]); if (!alive(f)) return true; if (was || !f.ail.stun) return false; push('msg', { text: `${f.name}は罠にかかり、行動できません。` }); if (f.plan) relax(f); return true;
  };
  const foeTarget = (i) => { const f = B.foes[i]; return f && alive(f) ? f : foes().length ? rng.pick(foes()) : null; };

  /**
   * スキルを発動する。free は、固有効果などによってTPを消費せずに発動した場合、k は威力の倍率、name は表示名の置き換え。
   * gear は、発動のきっかけとなった固有効果
   */
  const useSkill = (a, id, target, { lv = Math.max(1, skillLevel(a.ref, id, a.d)), free = false, k = 1, name, gear, counter } = {}) => {
    const d = a.d, s = skillOf(d, id), spent = free ? 0 : costOf(a.ref, id, d), need = s.target === 'ally' || s.target === 'dead' ? B.allies[target] : null, turns = s.turns && s.type !== 'taunt' ? s.turns + passive(a, 'lasting') + (d.fx.last || 0) : undefined;
    if (s.hpcost && !free) a.ref.hp = Math.max(1, a.ref.hp - Math.round(d.hp * s.hpcost(lv)));
    const from = gear || s.gear.length ? { gear: gear ? [gear] : s.gear } : {}, more = { name: name || s.name, skill: id, ...from, ...(counter ? { counter } : {}) };
    if (s.type === 'phys' || s.type === 'magic') {
      const magic = s.type === 'magic', all = s.target === 'foes';
      const calls = s.release ? spiritsOf(a) : []; if (calls.length > 1) k *= 1.8;
      for (let n = 0; n < (s.repeat || 1); n++) {
        const list = all ? foes() : [foeTarget(target)].filter(Boolean); if (!list.length) break;
        push('act', { ...at(a), kind: magic ? 'cast' : 'attack', ...more, elem: s.elem, all, target: at(list[0]), tp: a.ref.tp, hp: a.ref.hp, ...(s.infuse ? { infuse: s.infuse } : {}) });
        barrage(a, s, lv, list, k, spent);
      }
      delete a.buff[magic ? 'surge' : 'charge']; for (const sp of calls) leave(sp);
    } else {
      const marks = s.type !== 'debuff' ? [] : s.target === 'foes' ? foes() : [foeTarget(target)].filter(Boolean); push('act', { ...at(a), kind: 'cast', ...more, support: true, elem: s.elem, tp: a.ref.tp, hp: a.ref.hp, ...(marks.length ? { target: at(marks[0]), all: s.target === 'foes' } : {}) });
      for (const f of marks) { if (s.weaken) bless(f, s.weaken, lv, s.turns + (d.fx.last || 0)); for (const x in s.ail) { inflict(f, x, s.ail[x](lv), a); if (x === 'doom' && !f.ail.doom) push('miss', at(f)); } }
      if (s.type === 'trap') { B.traps = [...B.traps.filter((t) => t.id !== id), { a, id, lv }]; push('trap', { ...at(a), id, text: '罠を仕掛けました。' }); }
      if (s.type === 'summon') { const most = Math.max(1, passive(a, 'twinpact')), same = spiritsOf(a).find((sp) => sp.id === s.spirit); if (same) leave(same); while (spiritsOf(a).length >= most) leave(spiritsOf(a)[0]); const sp = makeSpirit(a, s.spirit, id, lv, s.turns, [0, 1, 2, 3, 4, 5, 6, 7].find((i) => !B.spirits.some((x) => x.i === i))); sp.roll = rng.range(.85, 1.15); B.spirits.push(sp); B.next = inOrder([...B.next, sp]); push('join', { ...at(sp), id: sp.id, name: sp.name, hp: sp.hp, max: sp.max }); serve(sp, k); }
      if (s.type === 'command') for (const sp of spiritsOf(a)) if (foes().length) serve(sp, s.boost(lv));
      if (s.type === 'heal') {
        const main = need && alive(need) ? need : allies().sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0], list = s.target === 'allies' ? allies() : s.splash ? [main, ...allies().filter((u) => u !== main)] : [main];
        for (const u of list) { heal(u, healPower(d, s, lv) * rng.range(.95, 1.05) * (s.splash && u !== main ? s.splash : 1)); if (s.cure && (u === main || s.target === 'allies')) cure(u); if (s.mods) bless(u, s.mods, lv, turns); }
      }
      if (s.type === 'miracle') for (const u of B.allies) if (alive(u)) { heal(u, healPower(d, s, lv) * rng.range(.95, 1.05)); cure(u); } else { setHp(u, Math.max(1, Math.round(u.d.hp * s.value(lv)))); push('revive', { ...at(u), hp: u.ref.hp }); }
      if (s.type === 'miracle' && s.mods) for (const u of allies()) bless(u, s.mods, lv, turns);
      if (s.type === 'buff') { for (const u of s.target === 'allies' ? allies() : [s.target === 'ally' && need && alive(need) ? need : a]) { if (s.cure) cure(u); bless(u, s.mods, lv, turns, s.imbue || (s.mods.enchant && s.elem)); if (s.tpall && u !== a) gainTp(u, s.tpall(lv)); } if (s.taunt) a.taunt = s.taunt; }
      if (s.type === 'again' && !need.sped) { need.sped = need.extra = true; B.queue.splice(1, 0, need); push('again', at(need)); }
      if (s.type === 'tp') { const v = Math.max(0, Math.min(need.d.tp - need.ref.tp, Math.round(s.power(lv)))); need.ref.tp += v; push('tp', { ...at(need), val: v, tp: need.ref.tp }); }
      if (s.type === 'revive') { setHp(need, Math.max(1, Math.round(need.d.hp * s.value(lv)))); push('revive', { ...at(need), hp: need.ref.hp }); }
      if (s.type === 'taunt') { a.taunt = Math.round(s.turns(lv)); push('buff', { ...at(a), text: '敵の注意を引き付けました。' }); if (s.mods) bless(a, s.mods, lv, a.taunt); }
      if (s.type === 'guard') { a.cover = s.value(lv); a.safe = !!s.safe; push('buff', { ...at(a), all: true, text: s.safe ? '味方全員が受けるダメージを大幅に軽減し、状態異常を防ぎます。' : '味方全員が受けるダメージを軽減します。' }); }
      if (s.rally) for (const u of allies()) if (u.ref.hp < u.d.hp) heal(u, u.d.hp * s.rally);
    }
    if (s.self && alive(a)) bless(a, Object.fromEntries(Object.entries(s.self).map(([m, v]) => [m, () => v])), lv, s.span); if (s.rouse) for (const u of allies()) bless(u, Object.fromEntries(Object.entries(s.rouse).map(([m, v]) => [m, () => v])), lv, s.span);
    if (free || !alive(a)) return;
    const { after } = s; if (after && (SKILLS[after.id].type !== 'magic' && SKILLS[after.id].type !== 'phys' || foes().length)) useSkill(a, after.id, SKILLS[after.id].target === 'foe' ? target ?? 0 : target, { free: true, k: after.k, gear: s.by.after });
    if (d.fx.echo && s.type !== 'again' && rng.chance(d.fx.echo / 100) && (need ? alive(need) !== (s.target === 'dead') : s.type !== 'phys' && s.type !== 'magic' || foes().length)) useSkill(a, id, target, { free: true, gear: gearOf(a, 'echo') });
  };

  const allyAct = (a, c) => {
    const d = a.d;
    if (c.type === 'attack') {
      const s = skillOf(d, 'attack'), hitOne = (name, k, i, gear = s.gear) => { const f = foeTarget(i); if (!f) return false; push('act', { ...at(a), kind: 'attack', name, target: at(f), ...(gear.length ? { gear } : {}) }); barrage(a, s, 1, [f], k); delete a.buff.charge; return true; };
      if (!hitOne(s.name, 1, c.target)) return;
      if (d.fx.double && rng.chance(capped(d.fx, 'double') / 100)) hitOne('連続攻撃', 1, c.target, [gearOf(a, 'double')].filter(Boolean));
      const [id, name] = d.job === 'dual' ? ['flurry', '連刃'] : ['chase', '追い討ち'], more = passive(a, id); for (let n = 0; n < (d.fx.chase ? 5 : 1) && more && rng.chance(more) && hitOne(name, .8, c.target, skillOf(d, id).gear); n++); if (alive(a)) gainTp(a, passive(a, 'zeal'));
    } else if (c.type === 'skill') {
      const s = skillOf(d, c.id), lv = skillLevel(a.ref, c.id, d), cost = lv ? costOf(a.ref, c.id, d) : 0;
      if (!lv || a.ref.tp < cost) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: 'TPが不足しています。' }); return; }
      const need = s.target === 'ally' || s.target === 'dead' ? B.allies[c.target] : null;
      if (s.target === 'dead' && (!need || alive(need)) || s.other && (!need || need === a || !alive(need)) || s.type === 'again' && need.sped) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: '対象がいません。' }); return; }
      if ((s.release || s.type === 'command') && !spiritsOf(a).length) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: '召喚獣がいません。' }); return; }
      if (!(d.fx.freecast && rng.chance(d.fx.freecast / 100))) a.ref.tp -= cost; if (d.fx.blood) a.ref.hp = Math.max(1, a.ref.hp - Math.round(d.hp * d.fx.blood)); useSkill(a, c.id, c.target, { lv });
    } else if (c.type === 'item') {
      const it = ITEMS[c.id], hostile = it.target === 'foe' || it.target === 'foes', u = B.allies[c.target] || a, one = it.target === 'ally' || it.target === 'dead', list = hostile ? (it.target === 'foes' ? foes() : [foeTarget(c.target)].filter(Boolean)) : [];
      push('act', { ...at(a), kind: 'item', name: it.name, item: c.id, ...(it.escape ? { move: 'smoke' } : hostile ? { move: 'fling', elem: it.elem, all: it.target === 'foes', target: list[0] && at(list[0]) } : {}) }); const act = ev[ev.length - 1];
      if (!(bag[c.id] > 0)) { push('msg', { text: 'アイテムが残っていません。' }); return; }
      if (it.escape ? !B.canFlee : hostile ? !list.length : one && (it.revive ? alive(u) : !alive(u))) { push('msg', { text: '効果がありませんでした。' }); return; }
      if (d.fx.thrifty && rng.chance(d.fx.thrifty / 100)) act.gear = [gearOf(a, 'thrifty')]; else bag[c.id]--;
      if (it.escape) { push('flee', { ok: true }); B.over = 'flee'; return; }
      const more = 1 + passive(a, 'brewing') + (d.fx.itemp || 0) / 100, wide = d.fx.itemall && one && !it.revive && allies().length > 1; if (wide) (act.gear ||= []).push(gearOf(a, 'itemall'));
      for (const f of list) {
        const m = f.e.mod[it.elem] ?? 1; hurt(f, (it.dmg[0] + it.dmg[1] * a.ref.lv) * more * m * (1 + (d.fx[`p${it.elem}`] || 0) / 100) * soaked(f.ail, it.elem) * modOf(f, 'aegis', 1) * rng.range(.93, 1.07), { elem: it.elem, weak: m > 1, resist: m < 1, magic: true });
        for (const k in it.ail) inflict(f, k, it.ail[k], a);
      }
      if (hostile) return;
      if (it.revive) { setHp(u, Math.max(1, Math.round(u.d.hp * it.revive))); push('revive', { ...at(u), hp: u.ref.hp }); return; }
      for (const x of !one || wide ? [u, ...allies()].filter((y, n, l) => alive(y) && l.indexOf(y) === n) : [u]) {
        if (it.heal || it.full) heal(x, it.full ? x.d.hp : it.heal * more);
        if (it.tp || it.full) { const v = Math.max(0, Math.min(x.d.tp - x.ref.tp, it.full ? x.d.tp : Math.round(it.tp * more))); x.ref.tp += v; push('tp', { ...at(x), val: v, tp: x.ref.tp }); }
        if (it.cure) { x.ref.ail = {}; push('cure', at(x)); }
        if (it.mods) bless(x, Object.fromEntries(Object.entries(it.mods).map(([k, v]) => [k, () => v])), 1, it.turns + (d.fx.last || 0));
      }
    } else if (c.type === 'guard') {
      const keys = ['bulwark', 'guardtp', 'guardhp'].map((k) => gearOf(a, k)).filter(Boolean), rest = passive(a, 'bastion'), hp = d.hp * ((d.fx.guardhp || 0) / 100 + rest), tp = (d.fx.guardtp || 0) + d.tp * rest; a.guard = 1; if (d.fx.bulwark) a.cover = Math.max(a.cover, d.fx.bulwark / 100);
      push('act', { ...at(a), kind: 'guard', name: '防御', ...(keys.length ? { gear: [...new Set(keys)] } : {}) }); if (hp && a.ref.hp < d.hp) heal(a, hp); if (tp) gainTp(a, tp);
    } else if (c.type === 'flee') {
      const ok = rng.chance(fleeRate(B)); push('flee', { ok }); if (ok) B.over = 'flee';
    }
  };

  /** 溜めていた力を解く */
  const relax = (f) => { f.plan = null; for (const k of ['charge', ...f.brace]) delete f.buff[k]; };
  /** HPの減少に応じて、敵の行動と能力を変化させる。変化した場合は、その番を終える */
  const shift = (f) => {
    const { phases = [] } = f.e, was = f.stage || 0; let n = was; while (phases[n] && f.hp <= f.max * phases[n].at) n++; if (n === was) return false;
    const p = phases[n - 1]; if (f.plan) relax(f); f.stage = n; f.acts = p.acts; if (p.mod) f.e = { ...f.e, mod: p.mod }; push('act', { ...at(f), kind: 'buff', name: f.e.lord ? '変容' : '激昂', move: 'awaken' }); push('buff', { ...at(f), text: p.say });
    bless(f, Object.fromEntries(Object.entries(p.mods).map(([k, v]) => [k, () => v])), 1); return true;
  };
  const foeAct = (f) => {
    if (shift(f)) return;
    const list = f.acts || f.e.acts, ready = list.filter(([k]) => { const { need, type } = ENEMY_ACTS[k]; return !need || (type === 'mend' ? foes() : [f]).some((u) => u.hp < u.max * need); }), plan = f.plan, id = plan || rng.weighted(ready.length ? ready : list), s = ENEMY_ACTS[id], mods = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, () => v]));
    if (plan) relax(f);
    if (['buff', 'selfheal', 'rally', 'mend', 'charge'].includes(s.type)) { // 攻撃を伴わない行動
      push('act', { ...at(f), kind: 'buff', name: s.name, move: id });
      if (s.stat) f.buff[s.stat] = { v: s.value, turns: s.turns }; if (s.type === 'buff' || s.type === 'charge') push('buff', { ...at(f), text: s.text || '防御力を上昇させました。' });
      if (s.type === 'selfheal') heal(f, f.max * s.value); if (s.type === 'mend') for (const u of foes()) if (u.hp < u.max) heal(u, u.max * s.value * (u.e.boss ? .1 : 1));
      if (s.type === 'charge') { f.plan = s.next; f.brace = Object.keys(s.mods || {}); bless(f, { charge: () => 1, ...mods(s.mods || {}) }, 1); } else if (s.mods) for (const u of s.type === 'rally' ? foes() : [f]) bless(u, mods(s.mods), 1, s.turns);
      return;
    }
    let sum = 0; const pickOne = () => rng.weighted(allies().map((a) => [a, (!a.row === !s.back ? 1.9 : 1) * (a.taunt ? 7 : 1) * lure(a)]));
    const one = s.target === 'one' ? pickOne() : null, magic = s.type === 'magic', cover = Math.max(...B.allies.map((a) => a.cover)), spell = magic ? best('spellward') : 0, oath = best('oath');
    push('act', { ...at(f), kind: magic ? 'magic' : 'attack', name: s.name, move: id, all: !one, target: one ? at(one) : null, elem: s.elem });
    const back = [], swift = new Set(), soul = Math.max(0, ...B.spirits.map((sp) => passive(sp.owner, 'soulguard'))); // back は茨や術の反射で、攻撃した敵に返すダメージ。swift は攻撃を回避した者
    for (let n = 0; n < (s.hits || 1); n++) for (const a of one ? [one] : allies()) {
      if (!alive(a)) continue;
      if (a.buff.veil) { if (--a.buff.veil.v <= 0) delete a.buff.veil; push('miss', { ...at(a), hit: n, veil: true }); continue; }
      if (!magic && blur(f) && rng.chance(blur(f))) { push('miss', { ...at(a), hit: n, blind: true }); continue; }
      if ((a.buff.evade && rng.chance(a.buff.evade.v)) || (!magic && a.d.fx.evade && rng.chance(capped(a.d.fx, 'evade') / 100))) { push('miss', { ...at(a), hit: n }); swift.add(a); continue; }
      let val = Math.max(2, (magic ? f.e.mat : f.e.atk) * 1.5 - (magic ? a.d.mdf : a.d.def) * .85 * (1 - (s.pierce || 0))) * s.power * rng.range(.9, 1.1);
      if (!magic && a.row) val *= .75; val *= soaked(a.ref.ail, s.elem);
      if (a.guard) val *= .5;
      val *= 1 - Math.min(.5, passive(a, 'armor'));
      if (cover) val *= 1 - Math.min(.7, cover);
      val *= modOf(f, 'might', 1) * modOf(a, 'aegis', 1) * (f.ail.freeze ? .75 : 1) * (1 - spell) * (1 - soul) * (a.ref.hp <= a.d.hp * .5 ? 1 - oath : 1) * (a.taunt ? 1 - passive(a, 'resolve') : 1);
      const o = { elem: s.elem, magic }, parry = !magic && rng.chance(passive(a, 'parry')); val *= taken(a, o, rng) * (parry ? .5 : 1); const echo = ((magic ? a.d.fx.mirror : a.d.fx.thorn) || 0) / 100 + (magic ? 0 : modOf(a, 'thorn', 0)); if (echo) back.push([a, val * echo]);
      sum += hurt(a, val, { elem: s.elem, magic, hit: n, shield: !!(a.guard || cover || o.block), ...(parry ? { parry } : {}) });
      if (s.ail) inflict(a, s.ail[0], s.ail[1]);
      if (s.mods && !n && alive(a) && !B.allies.some((x) => x.safe) && !rng.chance(Math.min(90, a.d.fx.immune ? 90 : a.d.fx.ward || 0) / 100)) bless(a, mods(s.mods), 1, s.turns);
    }
    if (s.drain && sum && f.hp < f.max) heal(f, sum * s.drain);
    const p = one && !magic && alive(one) && !one.ref.ail.stun ? (one.buff.counter ? 1 : passive(one, 'counter') + capped(one.d.fx, 'riposte') / 100) : 0;
    for (const a of new Set(back.map(([x]) => x))) if (alive(a) && alive(f)) { push('act', { ...at(a), kind: 'cast', move: 'thorns', name: magic ? '術の反射' : a.buff.thorn ? '返し棘' : '茨の反射', target: at(f), counter: true, gear: [gearOf(a, magic ? 'mirror' : 'thorn')].filter(Boolean) }); hurt(f, back.reduce((sum, [x, v]) => (x === a ? sum + v : sum), 0)); }
    if (p && alive(f) && rng.chance(p)) { const as = skillOf(one.d, 'counter').as; if (as) useSkill(one, as, f.i, { free: true, name: '反撃', gear: skillOf(one.d, 'counter').by.as, counter: true }); else { push('act', { ...at(one), kind: 'attack', name: '反撃', target: at(f), counter: true }); strike(one, f, { power: .9, elem: JOBS[one.d.job].elem }); } }
    for (const a of swift) if (alive(a) && alive(f) && !a.ref.ail.stun && rng.chance(passive(a, 'counterstep'))) { const by = skillOf(a.d, 'counterstep').gear; push('act', { ...at(a), kind: 'attack', name: '見切り返し', target: at(f), counter: true, ...(by.length ? { gear: by } : {}) }); for (let hit = 0; hit < 2 && alive(f); hit++) strike(a, f, { power: .6, elem: JOBS[a.d.job].elem, hit }); }
  };

  if (cmd?.type === 'stun') { push('act', { ...at(actor), kind: 'stun', name: '麻痺' }); push('msg', { text: actor.plan ? `${actor.name}は麻痺し、溜めていた力を失いました。` : `${actor.name}は麻痺して動けません。` }); if (actor.plan) relax(actor); } else if (actor.side === 'f') { if (!B.traps.length || !spring(actor)) foeAct(actor); } else if (actor.side === 's') serve(actor, lingering(actor)); else if (cmd) allyAct(actor, cmd);
  if (B.over === 'flee') { push('end', { result: 'flee' }); return ev; }
  if (cmd?.type !== 'stun' && cmd?.type !== 'flee') suffer(actor);
  const down = fallen.length; ripple(); const more = actor.side === 'a' && alive(actor) && down && actor.d.fx.again && !actor.again && foes().length;
  if (more) { actor.again = true; push('again', { ...at(actor), gear: gearOf(actor, 'again') }); } else { if (B.queue[0] === actor) B.queue.shift(); actor.extra = false; }
  if (!B.queue.length && foes().length && allies().length) nextRound();
  if (!foes().length) { B.over = 'win'; push('end', { result: 'win' }); } else if (!allies().length) { B.over = 'lose'; push('end', { result: 'lose' }); }
  return ev;

  /** 裂傷と呪い。行動を終えた者が、自分の状態異常からダメージを受ける */
  function suffer(u) {
    const ail = ailOf(u), own = u.side === 'a', dose = u.dot || {}, back = dealt; if (!alive(u)) return;
    if (ail.bleed) hurt(u, own ? u.d.hp * .05 + 2 : dose.bleed || 12, { dot: 'bleed' });
    if (ail.curse && back && alive(u)) hurt(u, own ? Math.min(back * .3, u.d.hp * .12) : Math.max(back * .5, dose.curse || 0), { dot: 'curse' });
  }
  /** 敵が倒れた後の固有効果。倒れた敵の状態異常に応じて、ほかの敵へ広がる。連鎖する場合がある */
  function ripple() {
    for (let n = 0; n < fallen.length; n++) {
      const { u, ail } = fallen[n]; for (const a of allies()) { const { killtp, killhp, momentum } = a.d.fx; if (killtp) gainTp(a, killtp); if (killhp && a.ref.hp < a.d.hp) heal(a, a.d.hp * killhp / 100); if (momentum && (a.streak || 0) < 5) { a.streak = (a.streak || 0) + 1; a.gain = (a.gain || 0) + momentum; } }
      const chain = (k, need, move, name, elem, fn) => { const a = ail[need] && foes().length && allies().find((x) => x.d.fx[k]); if (!a) return; push('act', { ...at(a), kind: 'cast', move, name, all: true, elem, from: at(u), target: at(foes()[0]), gear: [gearOf(a, k)] }); for (const f of foes()) fn(a, f); };
      const blow = (el, k) => (a, f) => { const m = f.e.mod[el] ?? 1; hurt(f, Math.max(a.d.mat, a.d.atk) * k * m * modOf(f, 'aegis', 1) * (1 + (a.d.fx[`p${el}`] || 0) / 100) * rng.range(.93, 1.07), { elem: el, weak: m > 1, resist: m < 1, magic: true }); if (el === 'fire') inflict(f, 'burn', 1, a); };
      chain('burst', 'burn', 'burst', '延焼', 'fire', blow('fire', .9)); chain('shatter', 'freeze', 'shatter', '砕氷', 'ice', blow('ice', 1)); chain('spread', 'poison', 'spread', '毒の拡散', 'bash', (a, f) => inflict(f, 'poison', 1, a));
    }
    fallen.length = 0;
  }
  /** 全員が行動を終えた後の処理。毒のダメージと、効果の残り期間を反映し、次のターンへ進む */
  function nextRound() {
    for (const a of allies()) for (const [el, n] of each(a.d.fx, 'n', INFUSE)) { // 固有効果による、ターン終了時のダメージ
      if (!foes().length) break; const src = sourcesOf(a.ref).find((x) => x.on?.[`n${el}`]); push('act', { ...at(a), kind: 'cast', move: 'halo', name: src?.name || '光環', all: true, elem: el, target: at(foes()[0]), gear: src ? [src.key] : [] });
      for (const f of foes()) { const m = f.e.mod[el] ?? 1; hurt(f, Math.max(a.d.mat, a.d.atk) * n / 100 * m * modOf(f, 'aegis', 1) * soaked(f.ail, el) * (1 + (a.d.fx[`p${el}`] || 0) / 100) * rng.range(.93, 1.07), { elem: el, weak: m > 1, resist: m < 1, magic: true }); }
    }
    const top = (k) => Math.max(0, ...allies().map((a) => a.d.fx[k] || 0)), warm = top('campfire') / 100, flow = top('wellspring');
    for (const u of [...B.allies, ...B.foes]) {
      if (!alive(u) || !foes().length) continue;
      const ail = ailOf(u);
      if (ail.poison) { const max = u.side === 'a' ? u.d.hp : u.max, { cap = 40, mul = 1 } = u.dot?.poison || {}; hurt(u, Math.min(max * .06 + 2, cap) * mul, { dot: 'poison' }); }
      if (ail.burn && alive(u)) { const m = u.e?.mod.fire ?? 1; hurt(u, (u.dot?.burn || (u.side === 'a' ? u.d.hp * .05 + 2 : 12)) * m, { dot: 'burn', elem: 'fire', weak: m > 1, resist: m < 1 }); }
      const grow = u.side === 'a' ? modOf(u, 'regen', 0) + (u.d.fx.regen || 0) / 100 + warm : 0; if (grow && alive(u) && u.ref.hp < u.d.hp) heal(u, u.d.hp * grow, { tick: true }); if (u.side === 'a' && alive(u)) gainTp(u, (u.d.fx.tpreg || 0) + flow);
      for (const k in ail) if (--ail[k] <= 0) { delete ail[k]; if (!AILS[k].fate) push('recover', { ...at(u), kind: k }); else { hurt(u, u.side === 'a' ? u.d.hp * .6 : u.e.boss ? u.dot?.[k] || 1 : u.hp, { dot: k, elem: 'dark' }); if (!alive(u)) break; } }
      for (const k in u.buff) if (--u.buff[k].turns <= 0) delete u.buff[k];
    }
    ripple(); for (const a of B.allies) a.again = a.sped = false; for (const sp of [...B.spirits]) if (--sp.hp <= 0) leave(sp, true);
    B.turn++; B.queue = B.next.filter(alive); B.next = rollOrder(B, rng);
  }
}
