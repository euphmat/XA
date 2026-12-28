// 戦闘の計算。画面には依存せず、1人分の行動の結果を、出来事の列として返す。
// 1ターンは、参加者全員が1度ずつ行動するまでの区切り。行動順は「速」を基に決め、次のターンの分も先に決めておく。
import { ENEMIES, ENEMY_ACTS, SKILLS, ITEMS, MODS, isGood } from './data.js';
import { derive, skillLevel, healPower } from './chars.js';

/** queue は現在のターンで行動を終えていない者（先頭が、行動中の者）、next は次のターンの行動順（戦闘不能の者を含む） */
export function makeBattle(party, enemyIds, rng, { canFlee = true } = {}) {
  const count = {}, total = {};
  enemyIds.forEach((id) => { total[id] = (total[id] || 0) + 1; });
  const B = {
    turn: 1, canFlee, over: null,
    allies: party.map((c, i) => ({ side: 'a', i, ref: c, name: c.name, d: derive(c), row: i < 2 ? 0 : 1, taunt: 0, guard: 0, cover: 0, safe: false, endured: false, buff: {} })),
    foes: enemyIds.map((id, i) => {
      const e = ENEMIES[id], n = count[id] = (count[id] || 0) + 1;
      return { side: 'f', i, id, e, name: e.name + (total[id] > 1 ? 'ABCD'[n - 1] : ''), hp: e.hp, max: e.hp, ail: {}, buff: {} };
    }),
  };
  B.queue = rollOrder(B, rng).filter(alive); B.next = rollOrder(B, rng);
  return B;
}
/** 強化、弱体の値。かかっていない場合は or を返す */
export const modOf = (u, k, or) => u.buff[k]?.v ?? or;
const agiOf = (u) => (u.side === 'a' ? u.d.agi : u.e.agi) * modOf(u, 'haste', 1) * (ailOf(u).freeze ? .6 : 1);
/** 1ターン分の行動順を決める */
const rollOrder = (B, rng) => inOrder([...B.allies, ...B.foes].map((u) => { u.roll = rng.range(.85, 1.15); return u; }));
const inOrder = (l) => l.map((u) => [u, agiOf(u) * u.roll]).sort((x, y) => y[1] - x[1]).map(([u]) => u);
const hpOf = (u) => (u.side === 'a' ? u.ref.hp : u.hp);
const setHp = (u, v) => { if (u.side === 'a') u.ref.hp = v; else u.hp = v; };
const ailOf = (u) => (u.side === 'a' ? u.ref.ail : u.ail);
export const alive = (u) => hpOf(u) > 0;
export const skillCost = (s, lv) => Math.round(s.cost(lv));

/** 逃走の成功率。1人の行動ごとに判定する */
export function fleeRate(B) {
  if (!B.canFlee) return 0; const avg = (l) => l.reduce((n, u) => n + agiOf(u), 0) / l.length;
  return Math.min(.8, Math.max(.2, .35 + (avg(B.allies.filter(alive)) - avg(B.foes.filter(alive))) * .02));
}

/**
 * 先頭の者の番を始める。前回の行動による防御などの効果は、ここで終了する。
 * 麻痺で動けない場合は、番を終えて出来事の列を返す。行動できる場合は null を返すため、続けて takeTurn を呼ぶ。
 */
export function startTurn(B, rng) {
  const u = B.queue[0]; if (u.side === 'a') { u.guard = 0; u.cover = 0; u.safe = false; if (u.taunt) u.taunt--; }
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
  const at = (u) => ({ side: u.side, i: u.i });

  const kill = (u) => {
    const ail = ailOf(u); for (const k in ail) delete ail[k]; u.buff = {}; if (u.side === 'a') { u.guard = u.cover = u.taunt = 0; u.safe = false; }
    B.queue = B.queue.filter((x) => x !== u); push('die', at(u)); // 復帰した場合は、次のターンから行動する
  };
  const hurt = (u, val, o = {}) => {
    val = Math.max(1, Math.round(val));
    let hp = Math.max(0, hpOf(u) - val);
    if (!hp && u.side === 'a' && !u.endured) {
      const lv = skillLevel(u.ref, 'endure', u.d);
      if (lv && rng.chance(SKILLS.endure.value(lv))) { hp = 1; u.endured = true; o.endure = true; }
    }
    setHp(u, hp); push('dmg', { ...at(u), val, hp, ...o });
    if (!hp) kill(u);
    return val;
  };
  const heal = (u, val, o) => {
    const max = u.side === 'a' ? u.d.hp : u.max, v = Math.min(max - hpOf(u), Math.round(val));
    setHp(u, hpOf(u) + v); push('heal', { ...at(u), val: v, hp: hpOf(u), ...o });
  };
  const cure = (u) => { if (Object.keys(u.ref.ail).length) { u.ref.ail = {}; push('cure', at(u)); } };
  /** 常時発動のスキルの値。未習得の場合は 0 */
  const passive = (a, id) => { const n = skillLevel(a.ref, id, a.d); return n ? SKILLS[id].value(n) : 0; };
  const best = (id) => Math.max(0, ...allies().map((a) => passive(a, id)));
  /** 強化または弱体を与える。同じ向きの効果が残っている場合は、大きい方の値と、長い方の期間を採用する */
  const bless = (u, mods, lv, turns = Infinity) => {
    if (!alive(u)) return; const got = {};
    for (const k in mods) {
      const v = mods[k](lv), old = u.buff[k], span = k === 'veil' ? Infinity : turns, same = old && isGood(k, old.v) === isGood(k, v); got[k] = v;
      u.buff[k] = same ? { v: MODS[k].down && v < 1 ? Math.min(old.v, v) : Math.max(old.v, v), turns: Math.max(old.turns, span) } : { v, turns: span };
    }
    push('mod', { ...at(u), mods: got }); if (mods.haste) B.next = inOrder(B.next); // 次のターンの行動順にも、直ちに反映する
  };
  /** 状態異常。a を渡すと、毒と火傷の損害に、使用した者の能力を反映する */
  const inflict = (u, kind, p, a) => {
    if (!alive(u) || ailOf(u)[kind]) return;
    if (u.side === 'a') { if (B.allies.some((x) => x.safe)) return; p *= 1 - Math.min(90, u.d.fx.ward || 0) / 100; }
    if (u.side === 'f' && u.e.boss) p *= kind === 'stun' ? u.e.stun : .7;
    if (!rng.chance(p)) return;
    ailOf(u)[kind] = { stun: 2, poison: 4, burn: 3, freeze: 3 }[kind]; if (a) (u.dot ||= {})[kind] = kind === 'burn' ? Math.max(a.d.mat, a.d.atk) * .45 : { cap: Math.max(40, a.d.mat + 20), mul: 1 + (a.d.fx.toxin || 0) / 100 };
    push('ail', { ...at(u), kind }); if (kind === 'freeze') B.next = inOrder(B.next);
  };
  /** 味方から敵への損害。s はスキルの定義、lv は習得レベル、hit は、多段攻撃の何段目かを表す（0 から）。与えた損害を返す */
  const strike = (a, f, { power, elem, magic, s, lv, hit = 0 }) => {
    const d = a.d, { fx } = d, ail = f.ail, def = (magic ? f.e.mdf : f.e.def) * modOf(f, 'def', 1) * (1 - (s?.pierce || 0));
    let mul = power * modOf(a, 'might', 1) * modOf(f, 'aegis', 1) * (1 + ((fx[`p${elem}`] || 0) + (f.hp <= f.max * .5 ? fx.finish || 0 : 0) + (ail.stun ? fx.vstun || 0 : 0) + (ail.poison ? fx.vpoison || 0 : 0)) / 100);
    if (s?.versus && ail[s.versus.ail]) mul *= s.versus.mul; if (s?.vengeance) mul *= 1 + s.vengeance(lv) * (1 - a.ref.hp / d.hp);
    if (magic) mul *= 1 + passive(a, 'lore'); else { mul *= (1 + passive(a, 'blade')) * modOf(a, 'charge', 1); if (a.row) mul *= .75; }
    let val = Math.max(3, (magic ? d.mat : d.atk) * .95 - def * .5) * mul * rng.range(.93, 1.07);
    const m = f.e.mod[elem] ?? 1, crit = rng.chance((d.crit + modOf(a, 'crit', 0) + (s?.crit || 0)) / 100), base = val;
    if (crit) val *= 1.5;
    val = hurt(f, val * m, { crit, weak: m > 1, resist: m < 1, elem, magic, hit });
    const more = (el, n) => { const w = f.e.mod[el] ?? 1; val += hurt(f, n * w, { elem: el, extra: true, weak: w > 1, resist: w < 1, hit }); };
    if (!s) for (const [k, el] of [['efire', 'fire'], ['eice', 'ice'], ['evolt', 'volt']]) if (fx[k] && alive(f)) more(el, fx[k]);
    if (!magic && a.buff.enchant && alive(f)) more('fire', base * a.buff.enchant.v);
    if (fx.leech && alive(a) && a.ref.hp < d.hp) heal(a, Math.max(1, val * fx.leech / 100));
    return val;
  };
  /** 攻撃を伴うスキル。enemies は対象、k は威力の倍率 */
  const barrage = (a, s, lv, enemies, k = 1) => {
    const magic = s.type === 'magic', own = { fire: ['burn', 'burn'], ice: ['freeze', 'freeze'], volt: ['stun', 'shock'] }[s.elem]; let sum = 0;
    const land = (f, hit, m = 1) => { sum += strike(a, f, { power: s.power(lv) * k * m, elem: s.elem, magic, s, lv, hit }); for (const x in s.ail) inflict(f, x, s.ail[x](lv), a); if (own && a.d.fx[own[1]]) inflict(f, own[0], a.d.fx[own[1]] / 100, a); };
    if (s.scatter) { for (let hit = 0; hit < s.hits && foes().length; hit++) land(rng.pick(foes()), hit); } else if (s.chain) { for (let hit = 0, f = enemies[0]; hit < s.chain && f; hit++) { land(f, hit, .85 ** hit); const l = foes().filter((x) => x !== f); f = l.length ? rng.pick(l) : null; } } else for (let hit = 0; hit < (s.hits || 1); hit++) for (const f of enemies) if (alive(f)) land(f, hit);
    if (s.weaken) for (const f of enemies) bless(f, s.weaken, lv, s.turns);
    if (s.drain) { const l = allies(); for (const u of l) heal(u, sum * s.drain(lv) / l.length); }
  };
  const foeTarget = (i) => { const f = B.foes[i]; return f && alive(f) ? f : foes().length ? rng.pick(foes()) : null; };

  const allyAct = (a, c) => {
    const d = a.d;
    if (c.type === 'attack') {
      const f = foeTarget(c.target); if (!f) return;
      const elem = a.ref.job === 'swordsman' || a.ref.job === 'healer' ? 'cut' : 'bash';
      push('act', { ...at(a), kind: 'attack', name: '攻撃', target: at(f) });
      strike(a, f, { power: 1, elem });
      delete a.buff.charge; const more = passive(a, 'chase');
      if (more && rng.chance(more)) { const g = foeTarget(c.target); if (g) { push('act', { ...at(a), kind: 'attack', name: '追い討ち', target: at(g) }); strike(a, g, { power: .8, elem }); } }
    } else if (c.type === 'skill') {
      const s = SKILLS[c.id], lv = skillLevel(a.ref, c.id, d), cost = skillCost(s, a.ref.skills[c.id] || 1);
      if (!lv || a.ref.tp < cost) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: 'TPが不足しています。' }); return; }
      const need = s.target === 'ally' || s.target === 'dead' ? B.allies[c.target] : null, turns = s.turns && s.type !== 'taunt' ? s.turns + passive(a, 'lasting') : undefined;
      if (s.target === 'dead' && (!need || alive(need)) || s.other && (!need || need === a || !alive(need))) { push('act', { ...at(a), kind: 'fail', name: s.name }); push('msg', { text: '対象がいません。' }); return; }
      a.ref.tp -= cost;
      const magic = s.type === 'magic', fireAll = c.id === 'fire' && d.effects.has('fireall'), all = s.target === 'foes' || fireAll;
      if (s.type === 'phys' || magic) {
        const times = c.id === 'whirl' && d.effects.has('whirl2') ? 2 : 1;
        for (let n = 0; n < times; n++) {
          const list = all ? foes() : [foeTarget(c.target)].filter(Boolean); if (!list.length) return;
          push('act', { ...at(a), kind: magic ? 'cast' : 'attack', name: s.name, skill: c.id, elem: s.elem, all, target: at(list[0]), tp: a.ref.tp });
          barrage(a, s, lv, list, fireAll ? .7 : 1);
        }
        if (!magic) delete a.buff.charge;
      } else {
        push('act', { ...at(a), kind: 'cast', name: s.name, skill: c.id, support: true, tp: a.ref.tp });
        if (s.type === 'heal') for (const u of s.target === 'allies' ? allies() : [need && alive(need) ? need : allies().sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0]]) {
          heal(u, healPower(d, s, lv) * rng.range(.95, 1.05)); if (s.cure || c.id === 'heal' && d.effects.has('healcure')) cure(u); if (s.mods) bless(u, s.mods, lv, turns);
        }
        if (s.type === 'miracle') for (const u of B.allies) if (alive(u)) { heal(u, healPower(d, s, lv) * rng.range(.95, 1.05)); cure(u); } else { setHp(u, Math.max(1, Math.round(u.d.hp * s.value(lv)))); push('revive', { ...at(u), hp: u.ref.hp }); }
        if (s.type === 'buff') { for (const u of s.target === 'allies' ? allies() : [s.target === 'ally' && need && alive(need) ? need : a]) bless(u, s.mods, lv, turns); if (s.taunt) a.taunt = s.taunt; }
        if (s.type === 'tp') { const v = Math.max(0, Math.min(need.d.tp - need.ref.tp, Math.round(s.power(lv)))); need.ref.tp += v; push('tp', { ...at(need), val: v, tp: need.ref.tp }); }
        if (s.type === 'revive') { setHp(need, Math.max(1, Math.round(need.d.hp * s.value(lv)))); push('revive', { ...at(need), hp: need.ref.hp }); }
        if (s.type === 'taunt') { a.taunt = Math.round(s.turns(lv)); push('buff', { ...at(a), text: '敵の注意を引き付けました。' }); }
        if (s.type === 'guard') { a.cover = s.value(lv); a.safe = !!s.safe; push('buff', { ...at(a), all: true, text: s.safe ? '堅固な陣を敷き、状態異常も防ぎます。' : '味方全員の守りを固めました。' }); if (d.effects.has('coverheal')) for (const u of allies()) heal(u, u.d.hp * .08); }
      }
    } else if (c.type === 'item') {
      const it = ITEMS[c.id], u = B.allies[c.target];
      push('act', { ...at(a), kind: 'item', name: it.name });
      if (!(bag[c.id] > 0)) { push('msg', { text: '道具が残っていません。' }); return; }
      if (it.revive ? alive(u) : !alive(u)) { push('msg', { text: '効果がありませんでした。' }); return; }
      bag[c.id]--;
      const more = 1 + passive(a, 'brewing');
      if (it.heal) heal(u, it.heal * more);
      if (it.tp) { const v = Math.round(it.tp * more); u.ref.tp = Math.min(u.d.tp, u.ref.tp + v); push('tp', { ...at(u), val: v, tp: u.ref.tp }); }
      if (it.cure) { u.ref.ail = {}; push('cure', at(u)); }
      if (it.revive) { setHp(u, Math.max(1, Math.round(u.d.hp * it.revive))); push('revive', { ...at(u), hp: u.ref.hp }); }
    } else if (c.type === 'guard') { a.guard = 1; push('act', { ...at(a), kind: 'guard', name: '防御' }); } else if (c.type === 'flee') {
      const ok = rng.chance(fleeRate(B)); push('flee', { ok }); if (ok) B.over = 'flee';
    }
  };

  const foeAct = (f) => {
    const id = rng.weighted(f.e.acts), s = ENEMY_ACTS[id];
    if (s.type === 'buff') { push('act', { ...at(f), kind: 'buff', name: s.name, move: id }); f.buff[s.stat] = { v: s.value, turns: s.turns }; push('buff', { ...at(f), text: '守りを固めました。' }); return; }
    if (s.type === 'selfheal') { push('act', { ...at(f), kind: 'buff', name: s.name, move: id }); heal(f, f.max * s.value); return; }
    const pickOne = () => rng.weighted(allies().map((a) => [a, (a.row ? 1 : 1.9) * (a.taunt ? 7 : 1)]));
    const one = s.target === 'one' ? pickOne() : null, magic = s.type === 'magic', cover = Math.max(...B.allies.map((a) => a.cover)), spell = magic ? best('spellward') : 0, oath = best('oath');
    push('act', { ...at(f), kind: magic ? 'magic' : 'attack', name: s.name, move: id, all: !one, target: one ? at(one) : null, elem: s.elem });
    for (let n = 0; n < (s.hits || 1); n++) for (const a of one ? [one] : allies()) {
      if (!alive(a)) continue;
      if (a.buff.veil) { if (--a.buff.veil.v <= 0) delete a.buff.veil; push('miss', { ...at(a), hit: n, veil: true }); continue; }
      if (a.buff.evade && rng.chance(a.buff.evade.v)) { push('miss', { ...at(a), hit: n }); continue; }
      let val = Math.max(2, (magic ? f.e.mat : f.e.atk) * 1.5 - (magic ? a.d.mdf : a.d.def) * .85) * s.power * rng.range(.9, 1.1);
      if (!magic && a.row) val *= .75;
      if (a.guard) val *= .5;
      val *= 1 - Math.min(.5, passive(a, 'armor'));
      if (cover) val *= 1 - Math.min(.7, cover);
      val *= modOf(f, 'might', 1) * modOf(a, 'aegis', 1) * (f.ail.freeze ? .75 : 1) * (1 - spell) * (a.ref.hp <= a.d.hp * .5 ? 1 - oath : 1) * (a.taunt ? 1 - passive(a, 'resolve') : 1);
      hurt(a, val, { elem: s.elem, magic, hit: n, shield: !!(a.guard || cover) });
      if (s.ail) inflict(a, s.ail[0], s.ail[1]);
    }
    const p = one && !magic && alive(one) && !one.ref.ail.stun ? (one.buff.counter ? 1 : passive(one, 'counter')) : 0;
    if (p && rng.chance(p)) { push('act', { ...at(one), kind: 'attack', name: '反撃', target: at(f), counter: true }); strike(one, f, { power: .9, elem: 'bash' }); }
  };

  if (cmd?.type === 'stun') { push('act', { ...at(actor), kind: 'stun', name: '麻痺' }); push('msg', { text: `${actor.name}は麻痺して動けません。` }); } else if (actor.side === 'f') foeAct(actor); else if (cmd) allyAct(actor, cmd);
  if (B.over === 'flee') { push('end', { result: 'flee' }); return ev; }
  if (B.queue[0] === actor) B.queue.shift();
  if (!B.queue.length && foes().length && allies().length) nextRound();
  if (!foes().length) { B.over = 'win'; push('end', { result: 'win' }); } else if (!allies().length) { B.over = 'lose'; push('end', { result: 'lose' }); }
  return ev;

  /** 全員が行動を終えた後の処理。毒の損害と、効果の残り期間を反映し、次のターンへ進む */
  function nextRound() {
    for (const u of [...B.allies, ...B.foes]) {
      if (!alive(u) || !foes().length) continue;
      const ail = ailOf(u);
      if (ail.poison) { const max = u.side === 'a' ? u.d.hp : u.max, { cap = 40, mul = 1 } = u.dot?.poison || {}; hurt(u, Math.min(max * .06 + 2, cap) * mul, { poison: true }); }
      if (ail.burn && alive(u)) { const m = u.e?.mod.fire ?? 1; hurt(u, (u.dot?.burn || 12) * m, { burn: true, elem: 'fire', weak: m > 1, resist: m < 1 }); }
      if (u.buff.regen && alive(u) && u.ref.hp < u.d.hp) heal(u, u.d.hp * u.buff.regen.v, { tick: true });
      for (const k in ail) if (--ail[k] <= 0) { delete ail[k]; push('recover', { ...at(u), kind: k }); }
      for (const k in u.buff) if (--u.buff[k].turns <= 0) delete u.buff[k];
    }
    B.turn++; B.queue = B.next.filter(alive); B.next = rollOrder(B, rng);
  }
}
