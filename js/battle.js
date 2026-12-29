// 戦闘の計算。画面には依存せず、1人分の行動の結果を、出来事の列として返す。
// 1ターンは、参加者全員が1度ずつ行動するまでの区切り。行動順は「速」を基に決め、次のターンの分も先に決めておく。
// 味方は前衛4人と後衛4人に分かれる。行動し、攻撃の対象になるのは前衛だけで、後衛は毎ターン回復し、後衛スキルで支援する。基本の数値は rules.js
import { ENEMIES, ENEMY_ACTS, SKILLS, REAR, ITEMS, JOBS, ELEMENT, INFUSE, AILS } from './data.js';
import { SPIRITS, LINGER, makeSpirit } from './spirits.js';
import { sourcesOf } from './arcana.js';
import { boost, capped, each, fitElem, lure, pierceOf, taken } from './gear-fx.js';
import { derive, skillLevel, healPower, costOf } from './chars.js';
import { skillOf } from './powers.js';
import { laid, stageOf } from './buffs.js';
import { FRONT, PARTY_MAX, BP, BREAK, REST, BOOST, STAGES, matchup, isFront, across } from './rules.js';

/**
 * queue は現在のターンで行動を終えていない者（先頭が、行動中の者）、next は次のターンの行動順（戦闘不能の者を含む）。
 * spirits はとどまっている召喚獣（1人につき最大2体。攻撃の対象にはならない）、traps は設置中の罠（先頭から順に作動する）。
 * party は編成の枠の順（0〜3が前衛、4〜7が後衛）。空いている枠は null とする。味方の i は、空いている枠を除いた番号、slot は現在の枠。
 * from は、現在の番を開始した味方（交代した場合は、行動する者と異なる）、aim は、列ごとの、前衛が最後に攻撃した敵
 */
export function makeBattle(party, enemyIds, rng, { canFlee = true } = {}) {
  const count = {}, total = {};
  enemyIds.forEach((id) => { total[id] = (total[id] || 0) + 1; });
  const B = {
    turn: 1, canFlee, over: null, spirits: [], traps: [], from: null, aim: [],
    allies: party.map((c, slot) => [c, slot]).filter(([c]) => c).map(([c, slot], i) => ({ side: 'a', i, slot, ref: c, name: c.name, d: derive(c), bp: BP.start, wait: 0, saves: 0, edge: null, numb: false, taunt: 0, guard: 0, cover: 0, safe: false, endured: false, reborn: false, again: false, buff: {} })),
    foes: enemyIds.map((id, i) => {
      const e = ENEMIES[id], n = count[id] = (count[id] || 0) + 1;
      return { side: 'f', i, id, e, name: e.name + (total[id] > 1 ? 'ABCD'[n - 1] : ''), hp: e.hp, max: e.hp, ail: {}, buff: {}, shield: e.shield, guardMax: e.shield, broken: 0 };
    }),
  };
  advance(B); // 前衛が空いているか、戦闘不能の場合は、後衛が前へ出る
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
const rollOrder = (B, rng) => inOrder([...B.allies.filter((a) => isFront(a.slot)), ...B.foes, ...B.spirits].map((u) => { u.roll = rng.range(.85, 1.15); return u; }));
const inOrder = (l) => l.map((u) => [u, agiOf(u) * u.roll]).sort((x, y) => y[1] - x[1]).map(([u]) => u);
/* ---- 隊列 ---- */
/** 同じ列の、もう一方の味方。いない場合は undefined */
export const mateOf = (B, u) => (u.side === 'a' ? B.allies.find((x) => x.slot === across(u.slot)) : undefined);
export const frontOf = (B) => B.allies.filter((a) => isFront(a.slot) && alive(a));
export const rearOf = (B) => B.allies.filter((a) => !isFront(a.slot) && alive(a)).sort((x, y) => x.slot - y.slot);
/** 前衛の u が、真後ろの後衛と交代できるか。戦闘不能の者と、麻痺でこの番に動けない者とは、交代できない */
export const canTrade = (B, u = B.queue[0]) => { const m = u?.side === 'a' && isFront(u.slot) && mateOf(B, u); return !!m && alive(m) && !m.numb; };
/** 2人の枠を入れ替える。前衛を離れる者の、構えや挑発は終了する */
function shuffle(B, out, into) {
  const slot = into.slot; into.slot = out ? out.slot : across(slot); if (out) { out.slot = slot; out.guard = out.cover = out.taunt = 0; out.safe = false; out.edge = null; }
  into.roll = out?.roll ?? 1; B.next = inOrder([...B.next.filter((x) => x !== out && x !== into), into]);
}
/**
 * 番を迎えている味方と、真後ろの後衛が交代する。番は、前に出た味方が引き継ぐ。行動を決定するまでは、何度でも元に戻せる。
 * 前に出た味方を返す。交代できない場合は null を返す。交代に伴う後衛スキルは、takeTurn で行動を決定した時点で発動する
 */
export function trade(B) {
  const u = B.queue[0]; if (!canTrade(B, u)) return null; const m = mateOf(B, u), { again, extra } = u;
  shuffle(B, u, m); u.again = u.extra = false; m.again = again; m.extra = extra; B.queue = B.queue.map((x) => (x === u ? m : x)); return m;
}
/** 前衛が空いているか、戦闘不能の列で、後衛を前へ出す。前に出た味方の一覧を返す。行動は、次のターンから行う */
function advance(B) {
  const out = []; for (const m of B.allies) if (!isFront(m.slot) && alive(m)) { const f = mateOf(B, m); if (!f || !alive(f)) { if (B.next) shuffle(B, f, m); else { const { slot } = m; m.slot = across(slot); if (f) f.slot = slot; } out.push([m, f]); } }
  return out;
}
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
/** 後衛スキルによる攻撃の定義。通常攻撃ともスキルとも異なるため、装備による通常攻撃の追加ダメージは発生しない */
const REAR_ACT = { target: 'foe', multi: true };
/** 職業ごとの、与えるダメージを増加させる「心得」。[物理, 術] */
const MASTER = [['blade', 'fletch', 'ambi', 'scythelore'], ['lore', 'pact']];
export const alive = (u) => hpOf(u) > 0;
export const skillCost = (s, lv) => Math.round(s.cost(lv));

/** 逃走の成功率。1人の行動ごとに判定する */
export function fleeRate(B) {
  if (!B.canFlee) return 0; const avg = (l) => l.reduce((n, u) => n + agiOf(u), 0) / l.length;
  return Math.min(.95, Math.max(.2, .35 + (avg(frontOf(B)) - avg(B.foes.filter(alive))) * .02) + Math.max(0, ...B.allies.filter(alive).map((a) => a.d.fx.flee || 0)) / 100);
}

/** 戦闘の開始直後に、1度だけ呼び出す。1ターン目の、後衛スキルによる支援を行い、出来事の列を返す */
export const opening = (B, rng) => perform(B, B.queue[0], { type: 'open' }, rng);
/**
 * 先頭の者の番を始める。前回の行動による防御などの効果は、ここで終了する。
 * 麻痺で動けない場合は、番を終えて出来事の列を返す。行動できる場合は null を返すため、続けて takeTurn を呼ぶ。
 * 味方が麻痺で動けない場合でも、真後ろの後衛と交代できるときは null を返す。この場合、先頭の者の numb が true になる
 */
export function startTurn(B, rng) {
  const u = B.queue[0], numb = (x) => !!ailOf(x).stun && rng.chance(.6); if (u.side !== 'a') return numb(u) ? perform(B, u, { type: 'stun' }, rng) : null;
  if (!u.again && !u.extra) { u.guard = 0; u.cover = 0; u.safe = false; u.edge = null; if (u.taunt) u.taunt--; } // 再行動では、効果を継続する
  const m = mateOf(B, u); B.from = u; u.numb = numb(u); if (m) m.numb = alive(m) && numb(m);
  return u.numb && !canTrade(B, u) ? perform(B, u, { type: 'stun' }, rng) : null;
}
/**
 * 先頭の者の行動を処理し、番を終える。敵の行動は自動で決まる。cmd は味方の行動：
 * {type:'attack',target,boost} / {type:'skill',id,target,boost} / {type:'guard'} / {type:'item',id,target} / {type:'flee'}
 * boost は消費するBP（0〜3）。通常攻撃とスキルだけに有効
 * bag は道具の所持数（使用した分を減らす）。
 */
export const takeTurn = (B, cmd, rng, bag = {}) => perform(B, B.queue[0], cmd, rng, bag);

function perform(B, actor, cmd, rng, bag) {
  const ev = [], push = (t, o) => ev.push({ t, ...o });
  const foes = () => B.foes.filter(alive), allies = () => frontOf(B), crew = () => B.allies.filter(alive); // allies は前衛、crew は後衛を含む全員
  let dealt = 0; // 行動した者が、この番に相手へ与えたダメージ。呪いのダメージの計算に使用する
  const at = (u) => ({ side: u.side, i: u.i }), fallen = []; // fallen は、この行動で倒れた敵と、その時点の状態異常

  const kill = (u) => {
    const ail = ailOf(u); if (u.side === 'f') fallen.push({ u, ail: { ...ail } }); for (const k in ail) delete ail[k]; u.buff = {}; if (u.side === 'a') { u.guard = u.cover = u.taunt = 0; u.safe = false; u.edge = null; for (const x of crew()) if (x !== u && x.d.fx.avenge) x.gain = (x.gain || 0) + x.d.fx.avenge; }
    B.queue = B.queue.filter((x) => x !== u); push('die', at(u)); // 復帰した場合は、次のターンから行動する
    if (u.side === 'a') for (const sp of spiritsOf(u)) leave(sp);
  };
  const spiritsOf = (a) => B.spirits.filter((sp) => sp.owner === a);
  /** 召喚獣が去る */
  const leave = (sp, tick) => { sp.hp = 0; for (const k of ['spirits', 'queue', 'next']) B[k] = B[k].filter((x) => x !== sp); push('leave', { ...at(sp), ...(tick ? { tick } : {}) }); };
  const hurt = (u, val, o = {}) => {
    val = Math.max(1, Math.round(val * (u.broken ? BREAK.mul : 1))); if (u.broken) o.broken = true;
    let hp = Math.max(u.buff.deathless ? 1 : 0, hpOf(u) - val); if (u.side !== actor.side) dealt += val;
    if (!hp && u.side === 'a' && !u.endured) {
      const lv = skillLevel(u.ref, 'endure', u.d);
      if (lv && rng.chance(SKILLS.endure.value(lv))) { hp = Math.max(1, Math.round(u.d.hp * (u.d.fx.rise || 0))); u.endured = true; o.endure = true; }
    }
    if (!hp && u.side === 'a' && isFront(u.slot) && !o.dot) { const m = mateOf(B, u), n = m && alive(m) ? rear(m, 'aegisvow') : 0; if (n && m.saves < SKILLS.aegisvow.times(n)) { m.saves++; hp = 1; o.endure = true; o.by = m.i; o.vow = 'aegisvow'; } } // 庇護の誓い
    setHp(u, hp); push('dmg', { ...at(u), val, hp, ...o });
    if (!hp && u.side === 'a' && u.d.fx.rebirth && !u.reborn) { u.reborn = true; u.ref.ail = {}; setHp(u, Math.max(1, Math.round(u.d.hp * u.d.fx.rebirth))); push('revive', { ...at(u), hp: u.ref.hp, gear: gearOf(u, 'rebirth') }); } else if (!hp && u.side === 'f' && u.e.rise && !u.risen) { u.risen = true; u.ail = {}; u.hp = Math.round(u.max * u.e.rise.hp); push('revive', { ...at(u), hp: u.hp }); restore(u); push('buff', { ...at(u), text: u.e.rise.say }); } else if (!hp) kill(u);
    if (hp && u.side === 'a' && u.d.fx.lifeline && !u.saved && hp <= u.d.hp * .3) { u.saved = true; heal(u, u.d.hp * u.d.fx.lifeline / 100, { gear: gearOf(u, 'lifeline') }); }
    return val;
  };
  const heal = (u, val, o) => {
    const max = u.side === 'a' ? u.d.hp : u.max, v = Math.min(max - hpOf(u), Math.round(val * (u.side === 'a' ? 1 + (u.d.fx.healr || 0) / 100 : 1)));
    setHp(u, hpOf(u) + v); push('heal', { ...at(u), val: v, hp: hpOf(u), ...o });
  };
  const cure = (u) => { if (Object.keys(u.ref.ail).length) { u.ref.ail = {}; push('cure', at(u)); } };
  const gainTp = (u, v) => { v = Math.min(u.d.tp - u.ref.tp, Math.round(v)); if (v > 0) { u.ref.tp += v; push('tp', { ...at(u), val: v, tp: u.ref.tp }); } };
  const gainBp = (u, n) => { const v = Math.min(BP.max - u.bp, n); if (v > 0 && alive(u)) { u.bp += v; push('bp', { ...at(u), val: v, bp: u.bp }); } };
  /** シールドを n 減らす。0になると、ブレイクする */
  const chip = (f, n = 1) => { if (f.side !== 'f' || !alive(f) || f.broken || !(f.shield > 0)) return; f.shield = Math.max(0, f.shield - n); push('shield', { ...at(f), val: f.shield, max: f.guardMax }); if (!f.shield) shatter(f); };
  /** ブレイク。溜めていた力を失い、このターンと次のターンは行動できない */
  const shatter = (f) => { f.broken = BREAK.turns; if (f.plan) relax(f); B.queue = B.queue.filter((x) => x !== f); push('break', at(f)); };
  const restore = (f) => { if (!f.guardMax || !f.broken && f.shield === f.guardMax) return; f.broken = 0; f.shield = f.guardMax; push('restore', { ...at(f), val: f.shield, max: f.guardMax }); };
  /** 後衛スキルの習得レベル。未習得の場合は 0 */
  const rear = (a, id) => (SKILLS[id].job === a.d.job ? skillLevel(a.ref, id, a.d) : 0);
  /** 種類 kind の後衛スキル。[[スキル, 習得レベル, id], ...] */
  const skills = (a, kind) => REAR[a.d.job].map((id) => [SKILLS[id], rear(a, id), id]).filter(([s, n]) => n && s.rear === kind);
  /** 後衛の全員のうち、最も大きい値。kind は後衛スキルの種類、k は項目 */
  const support = (kind, k) => Math.max(0, ...rearOf(B).flatMap((a) => skills(a, kind).map(([s, n]) => s[k]?.(n) || 0)));
  /** u の真後ろの後衛による値 */
  const backing = (u, k) => { const m = u.side === 'a' && isFront(u.slot) && mateOf(B, u); return m && alive(m) ? skills(m, 'mate').reduce((v, [s, n]) => v + (s[k]?.(n) || 0), 0) : 0; };
  /** 常時発動のスキルの値。未習得の場合は 0 */
  const passive = (a, id) => { const n = skillLevel(a.ref, id, a.d); return n ? skillOf(a.d, id).value(n) : 0; };
  /** 常に働く固有効果 k の id。演出に使用する */
  const gearOf = (a, k) => sourcesOf(a.ref).find((x) => x.on?.[k])?.key;
  const best = (id) => Math.max(0, ...allies().map((a) => passive(a, id)));
  /** 強化または弱体を与える。同じ向きの効果は、2段階まで重なる。stages は、1度に重ねる段階 */
  const bless = (u, mods, lv, turns = Infinity, el, stages = 1) => {
    if (!alive(u)) return; const got = {}, stage = {};
    for (const k in mods) { const v = got[k] = mods[k](lv); for (let n = 0; n < stages; n++) u.buff[k] = laid(u.buff[k], k, v, k === 'veil' ? Infinity : turns, el); stage[k] = stageOf(u.buff[k]); }
    push('mod', { ...at(u), mods: got, stage, ...(el && got.enchant ? { el } : {}) }); if (mods.haste) B.next = inOrder(B.next); // 次のターンの行動順にも、直ちに反映する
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
  /**
   * 味方から敵へのダメージ。s はスキルの定義、lv は習得レベル、hit は、多段攻撃の何段目かを表す（0 から）。与えたダメージを返す。
   * pry は、弱点を突かなくても減らすシールド、auto は、後衛スキルによる攻撃（シールドは、最初の1段だけで減らす）
   */
  const strike = (a, f, { power, elem, magic, s, lv, hit = 0, spent = 0, pry = 0, auto = false }) => {
    if (!magic && !s?.sure && blur(a) && rng.chance(blur(a))) { push('miss', { ...at(f), hit, blind: true }); return 0; }
    if (!magic && !s?.sure && f.buff.evade && rng.chance(f.buff.evade.v)) { push('miss', { ...at(f), hit }); return 0; }
    const d = a.d, { fx } = d, ail = f.ail, plain = !s || !!s.plain, wide = s?.target === 'foes'; if (plain) elem = fitElem(a, f, elem); const weakTo = (f.e.mod[elem] ?? 1) > 1, def = (magic ? f.e.mdf : f.e.def) * modOf(f, 'def', 1) * (1 - pierceOf(a, s?.pierce)) * (magic ? 1 - passive(a, 'insight') : 1);
    let mul = power * modOf(a, 'might', 1) * modOf(f, 'aegis', 1) * (1 + boost(B, a, f, { elem, plain, wide, weak: weakTo }) / 100);
    mul *= soaked(ail, elem); if (s?.versus && ail[s.versus.ail]) mul *= s.versus.mul; if (s?.vengeance) mul *= 1 + s.vengeance(lv) * (1 - a.ref.hp / d.hp);
    if (s?.giant && f.e.boss) mul *= s.giant; if (s?.perail) mul *= 1 + s.perail(lv) * Object.keys(ail).length;
    if (s?.execute && f.hp <= f.max * s.execute.at) mul *= s.execute.mul; const calls = magic ? spiritsOf(a).length : 0; if (calls) mul *= (1 + passive(a, 'resonance')) * (1 + (s?.perspirit || 0) * calls);
    mul *= 1 + MASTER[magic ? 1 : 0].reduce((n, id) => (SKILLS[id].job === d.job ? n + passive(a, id) : n), 0); mul *= auto ? 1 : modOf(a, magic ? 'surge' : 'charge', 1);
    const edge = a === actor && a.edge || {}, front = isFront(a.slot) && !auto, weary = f.broken || Object.keys(ail).length; mul *= 1 + ((magic ? edge.magicp : edge.physp) || 0) + (f.broken && edge.brokenp || 0) + (front ? support('aura', magic ? 'magicp' : 'physp') + (weary ? support('aura', 'ailp') : 0) : 0); // 後衛スキル
    let val = Math.max(3, (magic ? d.mat : d.atk) * .95 - def * .5) * mul * rng.range(.93, 1.07);
    const m = matchup(f.e.mod, elem), crit = rng.chance((d.crit + (edge.critp || 0) + modOf(a, 'crit', 0) + modOf(f, 'mark', 0) + (s?.crit || 0)) / 100), base = val;
    if (crit) val *= 1.5 + (fx.critd || 0) / 100;
    val = hurt(f, val * m, { crit, weak: m > 1, resist: m < 1, elem, magic, hit });
    let hits = m > 1; const more = (el, n) => { const w = matchup(f.e.mod, el); hits ||= w > 1; val += hurt(f, n * w * soaked(ail, el), { elem: el, extra: true, weak: w > 1, resist: w < 1, hit }); };
    if (plain) for (const [el, n] of each(fx, 'e', INFUSE)) if (alive(f)) more(el, (s?.multi ?? s?.hits > 1) ? n * .6 : n);
    for (const [el, n] of each(fx, 's', INFUSE)) if (alive(f) && rng.chance(n / 100)) more(el, Math.max(d.atk, d.mat) * .4 * (1 + (fx[`p${el}`] || 0) / 100)); // 固有効果による追撃
    if (!magic && a.buff.enchant && alive(f)) more(a.buff.enchant.el || 'fire', base * a.buff.enchant.v);
    if (!auto || !hit) { const n = (hits ? 1 + (front && rng.chance(support('aura', 'pryp')) ? 1 : 0) : 0) + pry; if (n) chip(f, n); }
    if (fx.leech && alive(a) && a.ref.hp < d.hp) heal(a, Math.max(1, val * fx.leech / 100));
    if (crit && s?.refund && spent && !a.refunded) { a.refunded = true; gainTp(a, spent * s.refund); }
    if (crit && fx.crittp) gainTp(a, fx.crittp); if (plain && fx.drink && !hit) gainTp(a, fx.drink); if (crit && fx.critweak) bless(f, { aegis: () => 1 + fx.critweak / 100 }, 1, 3);
    if (plain) for (const [k, n] of each(fx, 'h', Object.keys(AILS))) inflict(f, k, n / 100, a);
    if (fx.execute && alive(f) && !f.e.boss && f.hp <= f.max * fx.execute / 100) { push('dmg', { ...at(f), val: f.hp, hp: 0, crit: true, extra: true, hit, slain: gearOf(a, 'execute') }); f.hp = 0; kill(f); }
    return val;
  };
  /** 攻撃を伴うスキル。enemies は対象、k は威力の倍率 */
  const barrage = (a, s, lv, enemies, k = 1, spent = 0, up = 0) => {
    const magic = s.type === 'magic' || s.type === 'summon', pried = new Set(); let sum = 0; a.refunded = false; // up はブーストの段階
    const taint = (f, elem) => { const own = ELEMENT[elem].ail; for (const x in s.ail) if (!s.elems || own?.[0] === x) inflict(f, x, s.ail[x](lv) + BOOST.ail * up, a); if (own && a.d.fx[own[1]]) inflict(f, own[0], a.d.fx[own[1]] / 100, a); };
    const land = (f, hit, m = 1) => { const elem = s.elems ? s.elems[hit % s.elems.length] : s.elem, pry = pried.has(f) ? 0 : s.pry || 0, got = strike(a, f, { power: s.power(lv) * k * m, elem, magic, s, lv, hit, spent, pry }); if (!got) return; pried.add(f); sum += got; taint(f, elem); };
    if (s.scatter) { for (let hit = 0; hit < s.hits && foes().length; hit++) land(rng.pick(foes()), hit); } else if (s.chain) { for (let hit = 0, f = enemies[0]; hit < s.chain && f; hit++) { land(f, hit, .85 ** hit); const l = foes().filter((x) => x !== f); f = l.length ? rng.pick(l) : null; } } else for (let hit = 0; hit < (s.hits || 1); hit++) for (const f of enemies) if (alive(f)) land(f, hit);
    if (s.blast && enemies[0]) { const hit = (s.hits || 1) - 1; for (const f of foes()) if (f !== enemies[0]) land(f, hit, s.blast * (s.hits || 1)); } // 周囲の敵への威力
    if (s.consume) for (const f of enemies) if (alive(f) && f.ail[s.versus.ail]) { delete f.ail[s.versus.ail]; push('recover', { ...at(f), kind: s.versus.ail }); }
    if (s.weaken) for (const f of enemies) bless(f, s.weaken, lv, (s.wane || s.turns) + (a.d.fx.last || 0) + up, undefined, up >= BP.most ? STAGES : 1);
    if (s.leech && sum && alive(a) && a.ref.hp < a.d.hp) heal(a, sum * s.leech(lv));
    if (s.drain) { const l = allies(); for (const u of l) if (u.ref.hp < u.d.hp) heal(u, sum * s.drain(lv) / l.length); }
  };
  /** 召喚獣の行動。呼び出した直後と、とどまっている間の毎ターンに行う。k は威力の倍率 */
  const serve = (sp, k, up = 0) => {
    const a = sp.owner, s = skillOf(a.d, sp.skill), { lv } = sp, tend = s.target === 'allies' ? s.power : s.tend, hit = s.target === 'allies' ? s.smite && { ...s, power: s.smite, target: 'foe', weaken: undefined } : s;
    const list = !hit ? [] : hit.target === 'foes' ? foes() : [foes().map((f) => [f, modOf(f, 'mark', 0) + (f.e.mod[hit.elem] ?? 1) + (f.broken ? .6 : 0) + rng.next() * .2]).sort((x, y) => y[1] - x[1])[0]?.[0]].filter(Boolean); if (hit && !list.length && !tend) return;
    push('act', { ...at(sp), kind: 'cast', move: sp.id, name: SPIRITS[sp.id].move, elem: s.elem, all: hit?.target === 'foes', support: !hit, ...(list[0] ? { target: at(list[0]) } : {}) });
    if (list.length) barrage(a, hit, lv, list, k, 0, up);
    if (tend) for (const u of allies()) { heal(u, healPower(a.d, { power: tend }, lv) * k); if (s.cure) cure(u); }
    if (s.mods) for (const u of allies()) bless(u, s.mods, lv, s.span);
  };
  /** とどまっている間の、召喚獣の威力の倍率 */
  const lingering = (sp) => (skillOf(sp.owner.d, sp.skill).linger ?? LINGER) * (1 + passive(sp.owner, 'beastlore')) * (sp.zeal || 1) * (1 + pact(sp, 'spiritp'));
  /** 後衛にいる召喚者の、召喚獣を強化する後衛スキル */
  const pact = (sp, k) => (isFront(sp.owner.slot) || !alive(sp.owner) ? 0 : skills(sp.owner, 'spirit').reduce((v, [s, n]) => v + (s[k]?.(n) || 0), 0));
  /** 罠の作動。f は行動しようとした敵。行動を阻止した場合は true を返す */
  const spring = (f) => {
    const { a, id, lv, up = 0 } = B.traps.shift(), s = skillOf(a.d, id), all = s.target === 'foes', was = !!f.ail.stun; push('act', { ...at(a), kind: 'cast', move: `${id}_go`, name: `${s.name}が作動`, elem: s.elem, all, target: at(f), counter: true, sprung: id });
    barrage(a, { ...s, type: 'phys' }, lv, all ? foes() : [f], up ? 1 + BOOST.power * up : 1, 0, up); if (!alive(f)) return true; if (was || !f.ail.stun) return false; push('msg', { text: `${f.name}は罠にかかり、行動できません。` }); if (f.plan) relax(f); return true;
  };
  const foeTarget = (i) => { const f = B.foes[i]; return f && alive(f) ? f : foes().length ? rng.pick(foes()) : null; };

  /** ブーストによる、次の威力（集中と魔力充填）の増加 */
  const hold = (mods, up) => (up && (mods.charge || mods.surge) ? Object.fromEntries(Object.entries(mods).map(([k, f]) => [k, k === 'charge' || k === 'surge' ? (n) => +(f(n) * (1 + BOOST.hold * up)).toFixed(3) : f])) : mods);
  /**
   * スキルを発動する。up はブーストの段階、free は、固有効果などによってTPを消費せずに発動した場合、k は威力の倍率、name は表示名の置き換え。
   * gear は、発動のきっかけとなった固有効果
   */
  const useSkill = (a, id, target, { lv = Math.max(1, skillLevel(a.ref, id, a.d)), free = false, k = 1, name, gear, counter, up = 0 } = {}) => {
    const d = a.d, s = skillOf(d, id), spent = free ? 0 : costOf(a.ref, id, d), need = s.target === 'ally' || s.target === 'dead' ? B.allies[target] : null, turns = s.turns && s.type !== 'taunt' ? s.turns + passive(a, 'lasting') + (d.fx.last || 0) + up : undefined, stages = up >= BP.most ? STAGES : 1, team = () => (s.reach ? crew() : allies()), mend = 1 + BOOST.heal * up;
    if (s.hpcost && !free) a.ref.hp = Math.max(1, a.ref.hp - Math.round(d.hp * s.hpcost(lv)));
    const from = gear || s.gear.length ? { gear: gear ? [gear] : s.gear } : {}, more = { name: name || s.name, skill: id, ...from, ...(counter ? { counter } : {}) };
    if (s.type === 'phys' || s.type === 'magic') {
      const magic = s.type === 'magic', all = s.target === 'foes';
      const calls = s.release ? spiritsOf(a) : []; if (calls.length > 1) k *= 1.8; k *= 1 + BOOST.power * up;
      for (let n = 0; n < (s.repeat || 1); n++) {
        const list = all ? foes() : [foeTarget(target)].filter(Boolean); if (!list.length) break;
        push('act', { ...at(a), kind: magic ? 'cast' : 'attack', ...more, elem: s.elem, all, target: at(list[0]), tp: a.ref.tp, hp: a.ref.hp, ...(s.infuse ? { infuse: s.infuse } : {}) });
        barrage(a, s, lv, list, k, spent, up);
        if (list.length && !counter) B.aim[a.slot % FRONT] = list[0].i;
      }
      delete a.buff[magic ? 'surge' : 'charge']; for (const sp of calls) leave(sp);
    } else {
      const marks = s.type !== 'debuff' ? [] : s.target === 'foes' ? foes() : [foeTarget(target)].filter(Boolean); push('act', { ...at(a), kind: 'cast', ...more, support: true, elem: s.elem, tp: a.ref.tp, hp: a.ref.hp, ...(marks.length ? { target: at(marks[0]), all: s.target === 'foes' } : {}) });
      for (const f of marks) { if (s.weaken) bless(f, s.weaken, lv, s.turns + (d.fx.last || 0) + up, undefined, stages); for (const x in s.ail) { inflict(f, x, s.ail[x](lv) + BOOST.ail * up, a); if (x === 'doom' && !f.ail.doom) push('miss', at(f)); } }
      if (s.type === 'trap') { B.traps = [...B.traps.filter((t) => t.id !== id), { a, id, lv, up }]; push('trap', { ...at(a), id, text: '罠を仕掛けました。' }); }
      if (s.type === 'summon') { const most = Math.max(1, passive(a, 'twinpact')), same = spiritsOf(a).find((sp) => sp.id === s.spirit); if (same) leave(same); while (spiritsOf(a).length >= most) leave(spiritsOf(a)[0]); const sp = makeSpirit(a, s.spirit, id, lv, s.turns + up, [0, 1, 2, 3, 4, 5, 6, 7].find((i) => !B.spirits.some((x) => x.i === i))); sp.roll = rng.range(.85, 1.15); sp.zeal = 1 + BOOST.spirit * up; B.spirits.push(sp); B.next = inOrder([...B.next, sp]); push('join', { ...at(sp), id: sp.id, name: sp.name, hp: sp.hp, max: sp.max }); serve(sp, k * (1 + BOOST.power * up), up); }
      if (s.type === 'command') for (const sp of spiritsOf(a)) if (foes().length) serve(sp, s.boost(lv) * (1 + BOOST.power * up));
      if (s.type === 'heal') {
        const main = need && alive(need) ? need : allies().sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0], list = s.target === 'allies' ? team() : s.splash ? [main, ...allies().filter((u) => u !== main)] : [main];
        for (const u of list) { heal(u, healPower(d, s, lv) * mend * rng.range(.95, 1.05) * (s.splash && u !== main ? s.splash : 1)); if (s.cure && (u === main || s.target === 'allies')) cure(u); if (s.mods) bless(u, s.mods, lv, turns, undefined, stages); }
      }
      if (s.type === 'miracle') for (const u of B.allies) if (alive(u)) { heal(u, healPower(d, s, lv) * mend * rng.range(.95, 1.05)); cure(u); } else { setHp(u, Math.max(1, Math.round(u.d.hp * Math.min(1, s.value(lv) * mend)))); push('revive', { ...at(u), hp: u.ref.hp }); }
      if (s.type === 'miracle' && s.mods) for (const u of crew()) bless(u, s.mods, lv, turns, undefined, stages);
      if (s.type === 'buff') { for (const u of s.target === 'allies' ? team() : [s.target === 'ally' && need && alive(need) ? need : a]) { if (s.cure) cure(u); bless(u, hold(s.mods, up), lv, turns, s.imbue || (s.mods.enchant && s.elem), stages); if (s.tpall && u !== a) gainTp(u, s.tpall(lv)); } if (s.taunt) a.taunt = s.taunt; }
      if (s.type === 'again' && !need.sped) { need.sped = need.extra = true; B.queue.splice(1, 0, need); push('again', at(need)); gainBp(need, up); }
      if (s.type === 'tp') { const v = Math.max(0, Math.min(need.d.tp - need.ref.tp, Math.round(s.power(lv) * mend))); need.ref.tp += v; push('tp', { ...at(need), val: v, tp: need.ref.tp }); }
      if (s.type === 'revive') { setHp(need, Math.max(1, Math.round(need.d.hp * Math.min(1, s.value(lv) * mend)))); push('revive', { ...at(need), hp: need.ref.hp }); }
      if (s.type === 'taunt') { a.taunt = Math.round(s.turns(lv)) + up; push('buff', { ...at(a), text: '敵の注意を引き付けました。' }); if (s.mods) bless(a, s.mods, lv, a.taunt, undefined, stages); }
      if (s.type === 'guard') { a.cover = s.value(lv) + BOOST.guard * up; a.safe = !!s.safe; push('buff', { ...at(a), all: true, text: s.safe ? '味方全員が受けるダメージを大幅に軽減し、状態異常を防ぎます。' : '味方全員が受けるダメージを軽減します。' }); }
      if (s.boon) for (const u of s.target === 'allies' ? team() : [need || a]) gainBp(u, s.boon);
    }
    if (s.rally) for (const u of team()) if (u.ref.hp < u.d.hp) heal(u, u.d.hp * s.rally * mend); if (s.gain && !free) gainBp(a, s.gain);
    if (s.self && alive(a)) bless(a, Object.fromEntries(Object.entries(s.self).map(([m, v]) => [m, () => v])), lv, s.span); if (s.rouse) for (const u of allies()) bless(u, Object.fromEntries(Object.entries(s.rouse).map(([m, v]) => [m, () => v])), lv, s.span);
    if (free || !alive(a)) return;
    const { after } = s; if (after && (SKILLS[after.id].type !== 'magic' && SKILLS[after.id].type !== 'phys' || foes().length)) useSkill(a, after.id, SKILLS[after.id].target === 'foe' ? target ?? 0 : target, { free: true, k: after.k, gear: s.by.after, up });
    if (d.fx.echo && s.type !== 'again' && rng.chance(d.fx.echo / 100) && (need ? alive(need) !== (s.target === 'dead') : s.type !== 'phys' && s.type !== 'magic' || foes().length)) useSkill(a, id, target, { free: true, gear: gearOf(a, 'echo') });
  };

  const allyAct = (a, c, up = 0) => {
    const d = a.d;
    if (c.type === 'attack') {
      const s = skillOf(d, 'attack'), many = up ? { ...s, multi: s.hits > 1, hits: (s.hits || 1) * (1 + up) } : s, hitOne = (name, k, i, gear = s.gear, n = 0) => { const f = foeTarget(i); if (!f) return false; push('act', { ...at(a), kind: 'attack', name, target: at(f), ...(gear.length ? { gear } : {}) }); barrage(a, n ? many : s, 1, [f], k, 0, n); delete a.buff.charge; B.aim[a.slot % FRONT] = f.i; return true; };
      if (!hitOne(s.name, 1, c.target, s.gear, up)) return;
      if (d.fx.double && rng.chance(capped(d.fx, 'double') / 100)) hitOne('連続攻撃', 1, c.target, [gearOf(a, 'double')].filter(Boolean));
      const [id, name] = d.job === 'dual' ? ['flurry', '連刃'] : ['chase', '追い討ち'], more = passive(a, id); for (let n = 0; n < (d.fx.chase ? 5 : 1) && more && rng.chance(more) && hitOne(name, .8, c.target, skillOf(d, id).gear); n++); if (alive(a)) gainTp(a, passive(a, 'zeal'));
    } else if (c.type === 'skill') {
      const s = skillOf(d, c.id), lv = skillLevel(a.ref, c.id, d), cost = lv ? costOf(a.ref, c.id, d) : 0;
      if (!lv || a.ref.tp < cost) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: 'TPが不足しています。' }); return; }
      const need = s.target === 'ally' || s.target === 'dead' ? B.allies[c.target] : null;
      if (s.target === 'dead' && (!need || alive(need)) || s.other && (!need || need === a || !alive(need)) || s.type === 'again' && (need.sped || !isFront(need.slot))) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: '対象がいません。' }); return; }
      if ((s.release || s.type === 'command') && !spiritsOf(a).length) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: '召喚獣がいません。' }); return; }
      if (!(d.fx.freecast && rng.chance(d.fx.freecast / 100))) a.ref.tp -= cost; if (d.fx.blood) a.ref.hp = Math.max(1, a.ref.hp - Math.round(d.hp * d.fx.blood)); useSkill(a, c.id, c.target, { lv, up }); if (a.edge?.backtp && ['magic', 'summon'].includes(s.type) && alive(a)) gainTp(a, cost * a.edge.backtp);
    } else if (c.type === 'item') {
      const it = ITEMS[c.id], hostile = it.target === 'foe' || it.target === 'foes', u = B.allies[c.target] || a, one = it.target === 'ally' || it.target === 'dead', list = hostile ? (it.target === 'foes' ? foes() : [foeTarget(c.target)].filter(Boolean)) : [];
      push('act', { ...at(a), kind: 'item', name: it.name, item: c.id, ...(it.escape ? { move: 'smoke' } : hostile ? { move: 'fling', elem: it.elem, all: it.target === 'foes', target: list[0] && at(list[0]) } : {}) }); const act = ev[ev.length - 1];
      if (!(bag[c.id] > 0)) { push('msg', { text: 'アイテムが残っていません。' }); return; }
      if (it.escape ? !B.canFlee : hostile ? !list.length : one && (it.revive ? alive(u) : !alive(u))) { push('msg', { text: '効果がありませんでした。' }); return; }
      if (d.fx.thrifty && rng.chance(d.fx.thrifty / 100)) act.gear = [gearOf(a, 'thrifty')].filter(Boolean); else bag[c.id]--;
      if (it.escape) { push('flee', { ok: true }); B.over = 'flee'; return; }
      const more = 1 + passive(a, 'brewing') + (d.fx.itemp || 0) / 100, wide = d.fx.itemall && one && !it.revive && allies().length > 1; if (wide) (act.gear ||= []).push(gearOf(a, 'itemall'));
      for (const f of list) {
        const m = matchup(f.e.mod, it.elem); hurt(f, (it.dmg[0] + it.dmg[1] * a.ref.lv) * more * m * (1 + (d.fx[`p${it.elem}`] || 0) / 100) * soaked(f.ail, it.elem) * modOf(f, 'aegis', 1) * rng.range(.93, 1.07), { elem: it.elem, weak: m > 1, resist: m < 1, magic: true }); if (m > 1) chip(f);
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
    const p = phases[n - 1]; if (f.plan) relax(f); f.stage = n; f.acts = p.acts; if (p.mod) f.e = { ...f.e, mod: p.mod }; restore(f); push('act', { ...at(f), kind: 'buff', name: f.e.lord ? '変容' : '激昂', move: 'awaken' }); push('buff', { ...at(f), text: p.say });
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
    let sum = 0; const pickOne = () => rng.weighted(allies().map((a) => [a, (s.cull ? 1 + 3 * (1 - a.ref.hp / a.d.hp) : 1) * (a.taunt ? 7 : a.edge?.lure ? 4 : 1) * lure(a)]));
    const one = s.target === 'one' ? pickOne() : null, magic = s.type === 'magic', cover = Math.max(...B.allies.map((a) => a.cover)), spell = magic ? best('spellward') : 0, oath = best('oath');
    push('act', { ...at(f), kind: magic ? 'magic' : 'attack', name: s.name, move: id, all: !one, target: one ? at(one) : null, elem: s.elem });
    const back = [], swift = new Set(), soul = Math.max(0, ...B.spirits.map((sp) => passive(sp.owner, 'soulguard'))); // back は茨や術の反射で、攻撃した敵に返すダメージ。swift は攻撃を回避した者
    for (let n = 0; n < (s.hits || 1); n++) for (const a of one ? [one] : allies()) {
      if (!alive(a) || f.broken) continue; // 反撃などでブレイクした場合は、残りの攻撃を中断する
      if (a.buff.veil) { if (--a.buff.veil.v <= 0) delete a.buff.veil; push('miss', { ...at(a), hit: n, veil: true }); continue; }
      if (!magic && blur(f) && rng.chance(blur(f))) { push('miss', { ...at(a), hit: n, blind: true }); continue; }
      if ((a.buff.evade && rng.chance(a.buff.evade.v)) || (!magic && a.d.fx.evade && rng.chance(capped(a.d.fx, 'evade') / 100)) || (!magic && backing(a, 'evadep') && rng.chance(backing(a, 'evadep')))) { push('miss', { ...at(a), hit: n }); swift.add(a); continue; }
      let val = Math.max(2, (magic ? f.e.mat : f.e.atk) * 1.5 - (magic ? a.d.mdf : a.d.def) * .85 * (1 - (s.pierce || 0))) * s.power * rng.range(.9, 1.1);
      val *= (1 - backing(a, 'cutp')) * (1 - (a.edge?.cutp || 0)); val *= soaked(a.ref.ail, s.elem);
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

  if (cmd?.type === 'open') { volley(); return finish(); }
  if (cmd && actor.numb) cmd = { type: 'stun' }; actor.numb = false; const entered = cmd && B.from && B.from !== actor && isFront(actor.slot) ? B.from : null; if (entered) enter(actor, entered); B.from = null;
  if (cmd?.type === 'stun') { push('act', { ...at(actor), kind: 'stun', name: '麻痺' }); push('msg', { text: actor.plan ? `${actor.name}は麻痺し、溜めていた力を失いました。` : `${actor.name}は麻痺して動けません。` }); if (actor.plan) relax(actor); } else if (actor.side === 'f') { if (!B.traps.length || !spring(actor)) foeAct(actor); } else if (actor.side === 's') serve(actor, lingering(actor)); else if (cmd && foes().length) {
    const up = ['attack', 'skill'].includes(cmd.type) ? Math.max(0, Math.min(cmd.boost || 0, BP.most, actor.bp)) : 0, had = ev.length; if (up) { actor.bp -= up; push('boost', { ...at(actor), val: up, bp: actor.bp }); }
    allyAct(actor, cmd, up); const acts = ev.slice(had); if (up && acts.some((e) => e.t === 'act' && e.kind === 'fail')) { actor.bp += up; ev.splice(had, 1); } // 発動しなかった場合は、BPを戻す
    if (['attack', 'skill'].includes(cmd.type) && acts.some((e) => e.t === 'dmg' && e.side === 'f')) follow(actor);
  }
  if (actor.edge) actor.edge = actor.edge.cutp || actor.edge.lure ? { cutp: actor.edge.cutp, lure: actor.edge.lure } : null; // 攻撃の強化は、この番だけに適用する
  if (B.over === 'flee') { push('end', { result: 'flee' }); return ev; }
  if (cmd?.type !== 'stun' && cmd?.type !== 'flee') suffer(actor);
  const down = fallen.length; step(); ripple(); const more = actor.side === 'a' && alive(actor) && isFront(actor.slot) && down && actor.d.fx.again && !actor.again && foes().length;
  if (more) { actor.again = true; push('again', { ...at(actor), gear: gearOf(actor, 'again') }); } else { if (B.queue[0] === actor) B.queue.shift(); actor.extra = false; }
  while (!B.queue.length && foes().length && allies().length) nextRound();
  return finish();

  function finish() {
    if (!foes().length) { B.over = 'win'; push('end', { result: 'win' }); } else if (!crew().length) { B.over = 'lose'; push('end', { result: 'lose' }); }
    return ev;
  }
  /** 交代して前に出た a と、後衛へ下がった m の、後衛スキル */
  function enter(a, m) {
    const edge = {}; for (const [s, n] of skills(a, 'enter')) for (const k of ['physp', 'magicp', 'critp', 'brokenp', 'cutp', 'backtp']) if (s[k]) edge[k] = (edge[k] || 0) + s[k](n) * (s.stack ? Math.min(s.stack, a.wait) : 1);
    if (skills(a, 'enter').some(([s]) => s.lure)) edge.lure = true; a.edge = edge; a.wait = m.wait = 0;
    for (const [s, n, id] of skills(m, 'swap')) {
      push('act', { ...at(m), kind: 'cast', name: s.name, skill: id, support: true, rear: true });
      if (s.aegisp) bless(a, { aegis: () => +(1 - s.aegisp(n)).toFixed(3) }, n, s.turns); if (s.hpp) for (const u of [a, m]) if (u.ref.hp < u.d.hp) heal(u, u.d.hp * s.hpp(n));
    }
    for (const [s, n, id] of skills(a, 'enter')) if (s.power && foes().length && !a.numb) volleyAt(a, s, n, id, prey(a, s.elem));
  }
  /** 後衛スキルで狙う敵。同じ列の前衛が攻撃した敵、ブレイク中の敵、弱点を突ける敵の順に優先する */
  function prey(a, elem) { const aim = B.foes[B.aim[a.slot % FRONT]], worth = (f) => (f === aim ? 1.5 : 0) + (f.broken ? 1 : 0) + matchup(f.e.mod, elem) + rng.next() * .1; return foes().map((f) => [f, worth(f)]).sort((x, y) => y[1] - x[1])[0]?.[0]; }
  /** 後衛スキルによる攻撃 */
  function volleyAt(a, s, n, id, f, { elem = s.elem, magic = false, auto = false } = {}) {
    if (!f) return; push('act', { ...at(a), kind: magic ? 'cast' : 'attack', name: s.name, skill: id, elem, target: at(f), rear: true });
    for (let hit = 0; hit < (s.shots?.(n) || 1) && alive(f); hit++) if (strike(a, f, { power: s.power(n), elem, magic, s: REAR_ACT, lv: n, hit, auto })) for (const x in s.ail) inflict(f, x, s.ail[x](n), a);
  }
  /** 前衛 a の攻撃に続く、真後ろの後衛の追撃 */
  function follow(a) {
    const m = mateOf(B, a); if (!m || !alive(m) || ailOf(m).stun) return;
    for (const [s, n, id] of skills(m, 'follow')) if (foes().length && rng.chance(s.rate(n))) { const f = B.foes[B.aim[a.slot % FRONT]]; volleyAt(m, s, n, id, f && alive(f) ? f : prey(m, s.elem), { auto: true }); }
  }
  /** ターンの開始時に行う、後衛の支援 */
  function volley() {
    for (const a of rearOf(B)) for (const [s, n, id] of skills(a, 'turn')) {
      if (!foes().length || ailOf(a).stun) break; const note = (o) => push('act', { ...at(a), kind: 'cast', name: s.name, skill: id, support: true, rear: true, ...o });
      if (s.act === 'shot') volleyAt(a, s, n, id, prey(a, s.elem), { auto: true });
      if (s.act === 'spirit') { const elem = rng.pick(['fire', 'water', 'wind', 'earth']); volleyAt(a, s, n, id, prey(a, elem), { elem, magic: true, auto: true }); }
      if (s.act === 'cast') { const [f, elem] = foes().flatMap((f) => ['fire', 'ice', 'volt'].map((el) => [f, el, matchup(f.e.mod, el) + (f.broken ? .4 : 0) + rng.next() * .1])).sort((x, y) => y[2] - x[2])[0]; volleyAt(a, s, n, id, f, { elem, magic: true, auto: true }); }
      if (s.act === 'gaze') volleyAt(a, s, n, id, foes().sort((x, y) => x.hp / x.max - y.hp / y.max)[0], { magic: a.d.mat > a.d.atk, auto: true });
      if (s.act === 'heal') { const u = allies().sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0]; if (u && u.ref.hp < u.d.hp * .95) { note(); heal(u, healPower(a.d, s, n)); } }
      if (s.act === 'cure') { const u = allies().find((x) => Object.keys(x.ref.ail).length); if (u && rng.chance(s.rate(n))) { note(); cure(u); } }
      if (s.act === 'tp') { const l = allies().filter((u) => u.ref.tp < u.d.tp); if (l.length) { note(); for (const u of l) gainTp(u, u.d.tp * s.tpp(n)); } }
    }
    step(); ripple();
  }
  /** ターンの開始時の、後衛の回復と、全員のBPの増加 */
  function rest() {
    const hpp = REST.hp + support('rest', 'hpp'), tpp = REST.tp + support('rest', 'tpp'), list = crew().map((u) => {
      const out = !isFront(u.slot); if (out) { u.ref.hp = Math.min(u.d.hp, u.ref.hp + Math.round(u.d.hp * hpp)); u.ref.tp = Math.min(u.d.tp, u.ref.tp + Math.max(1, Math.round(u.d.tp * tpp))); }
      const luck = out && skills(u, 'rest').some(([s, n]) => s.bpp && rng.chance(s.bpp(n))) ? 1 : 0; u.bp = Math.min(BP.max, u.bp + BP.gain + luck); return { i: u.i, hp: u.ref.hp, tp: u.ref.tp, bp: u.bp, ...(luck ? { luck } : {}) };
    });
    push('rest', { list });
  }
  /** 前衛が倒れた列で、真後ろの後衛が前へ出る。仇討ちを習得している場合は、直ちに反撃する */
  function step() {
    for (const [a, f] of advance(B)) {
      push('step', { ...at(a), slot: a.slot, ...(f ? { with: f.i } : {}) }); if (!f) continue; a.wait = 0;
      for (const [s, n, id] of skills(a, 'avenge')) { gainBp(a, s.bpup(n)); const t = actor.side === 'f' && alive(actor) ? actor : foes()[0]; if (t && !ailOf(a).stun) volleyAt(a, s, n, id, t); }
    }
  }
  /** 裂傷と呪い。行動を終えた者が、自分の状態異常からダメージを受ける */
  function suffer(u) {
    const ail = ailOf(u), own = u.side === 'a', dose = u.dot || {}, back = dealt; if (!alive(u)) return;
    if (ail.bleed) hurt(u, own ? u.d.hp * .05 + 2 : dose.bleed || 12, { dot: 'bleed' });
    if (ail.curse && back && alive(u)) hurt(u, own ? Math.min(back * .3, u.d.hp * .12) : Math.max(back * .5, dose.curse || 0), { dot: 'curse' });
  }
  /** 敵が倒れた後の固有効果。倒れた敵の状態異常に応じて、ほかの敵へ広がる。連鎖する場合がある */
  function ripple() {
    for (let n = 0; n < fallen.length; n++) {
      if (actor.side === 'a') for (const m of rearOf(B)) for (const [s, lv, id] of skills(m, 'kill')) { const t = mateOf(B, m); push('act', { ...at(m), kind: 'cast', name: s.name, skill: id, support: true, rear: true }); for (const x of [m, t]) if (x && alive(x) && x.ref.hp < x.d.hp) heal(x, x.d.hp * s.hpp(lv)); gainBp(m, s.bpup(lv)); } // 魂の分け前
      const { u, ail } = fallen[n]; for (const a of allies()) { const { killtp, killhp, momentum } = a.d.fx; if (killtp) gainTp(a, killtp); if (killhp && a.ref.hp < a.d.hp) heal(a, a.d.hp * killhp / 100); if (momentum && (a.streak || 0) < 5) { a.streak = (a.streak || 0) + 1; a.gain = (a.gain || 0) + momentum; } }
      const chain = (k, need, move, name, elem, fn) => { const a = ail[need] && foes().length && allies().find((x) => x.d.fx[k]); if (!a) return; push('act', { ...at(a), kind: 'cast', move, name, all: true, elem, from: at(u), target: at(foes()[0]), gear: [gearOf(a, k)] }); for (const f of foes()) fn(a, f); };
      const blow = (el, k) => (a, f) => { const m = matchup(f.e.mod, el); hurt(f, Math.max(a.d.mat, a.d.atk) * k * m * modOf(f, 'aegis', 1) * (1 + (a.d.fx[`p${el}`] || 0) / 100) * rng.range(.93, 1.07), { elem: el, weak: m > 1, resist: m < 1, magic: true }); if (m > 1) chip(f); if (el === 'fire') inflict(f, 'burn', 1, a); };
      chain('burst', 'burn', 'burst', '延焼', 'fire', blow('fire', .9)); chain('shatter', 'freeze', 'shatter', '砕氷', 'ice', blow('ice', 1)); chain('spread', 'poison', 'spread', '毒の拡散', 'bash', (a, f) => inflict(f, 'poison', 1, a));
    }
    fallen.length = 0;
  }
  /** 全員が行動を終えた後の処理。毒のダメージと、効果の残り期間を反映し、次のターンへ進む */
  function nextRound() {
    for (const a of allies()) for (const [el, n] of each(a.d.fx, 'n', INFUSE)) { // 固有効果による、ターン終了時のダメージ
      if (!foes().length) break; const src = sourcesOf(a.ref).find((x) => x.on?.[`n${el}`]); push('act', { ...at(a), kind: 'cast', move: 'halo', name: src?.name || '光環', all: true, elem: el, target: at(foes()[0]), gear: src ? [src.key] : [] });
      for (const f of foes()) { const m = matchup(f.e.mod, el); hurt(f, Math.max(a.d.mat, a.d.atk) * n / 100 * m * modOf(f, 'aegis', 1) * soaked(f.ail, el) * (1 + (a.d.fx[`p${el}`] || 0) / 100) * rng.range(.93, 1.07), { elem: el, weak: m > 1, resist: m < 1, magic: true }); if (m > 1) chip(f); }
    }
    const top = (k) => Math.max(0, ...allies().map((a) => a.d.fx[k] || 0)), warm = top('campfire') / 100, flow = top('wellspring');
    for (const u of [...B.allies, ...B.foes]) {
      if (!alive(u) || !foes().length) continue;
      const ail = ailOf(u), away = u.side === 'a' && !isFront(u.slot); // 後衛では、毒と火傷のダメージを受けない
      if (ail.poison && !away) { const max = u.side === 'a' ? u.d.hp : u.max, { cap = 40, mul = 1 } = u.dot?.poison || {}; hurt(u, Math.min(max * .06 + 2, cap) * mul, { dot: 'poison' }); }
      if (ail.burn && !away && alive(u)) { const m = u.e ? matchup(u.e.mod, 'fire') : 1; hurt(u, (u.dot?.burn || (u.side === 'a' ? u.d.hp * .05 + 2 : 12)) * m, { dot: 'burn', elem: 'fire', weak: m > 1, resist: m < 1 }); }
      const grow = u.side === 'a' ? modOf(u, 'regen', 0) + (u.d.fx.regen || 0) / 100 + warm : 0; if (grow && alive(u) && u.ref.hp < u.d.hp) heal(u, u.d.hp * grow, { tick: true }); if (u.side === 'a' && alive(u)) gainTp(u, (u.d.fx.tpreg || 0) + flow);
      for (const k in ail) if (--ail[k] <= 0) { delete ail[k]; if (!AILS[k].fate) push('recover', { ...at(u), kind: k }); else { hurt(u, u.side === 'a' ? u.d.hp * .6 : u.e.boss ? u.dot?.[k] || 1 : u.hp, { dot: k, elem: 'dark' }); if (!alive(u)) break; } }
      for (const k in u.buff) if (--u.buff[k].turns <= 0) delete u.buff[k];
    }
    ripple(); for (const a of B.allies) { a.again = a.sped = false; if (!isFront(a.slot)) a.wait++; } for (const sp of [...B.spirits]) { const keep = sp.hp && pact(sp, 'stay'); if (keep && rng.chance(keep)) continue; if (--sp.hp <= 0) leave(sp, true); }
    B.turn++; B.from = null; step(); for (const f of foes()) if (f.broken && !--f.broken) restore(f);
    if (foes().length && crew().length) { rest(); volley(); }
    B.queue = B.next.filter((u) => alive(u) && !u.broken); B.next = rollOrder(B, rng);
  }
}
