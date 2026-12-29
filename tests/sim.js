// 難易度の確認用（自動検査の対象外）。簡易な判断で、地下1階から最下層の主までを通しで進め、各階の到達レベル、全滅の回数、強敵の勝率を集計する。
// 使用方法: node tests/sim.js [試行回数] [踏破の割合（1=すべての床を探索、.6=寄り道が少ない場合）] [何階まで進めるか] [編成（職業を「,」で区切る。先頭の4人が前衛、続く4人が、その真後ろの後衛。薬師を1人以上含める）] [最初の乱数の種] [1=合体技の条件を優先して習得する]
import { makeBattle, alive, skillCost, trade, canTrade, mateOf, frontOf } from '../js/battle.js';
import { BP, BOOST, BREAK, matchup } from '../js/rules.js';
import { round } from './round.js';
import * as S from '../js/state.js';
import { SKILLS, DEEPEST, FLOORS, ENEMIES, ENEMY_ACTS, GEAR, QUESTS, ITEMS, SLOTS, JOBS, REAR } from '../js/data.js';
import { derive, learn, restore, usableSkills } from '../js/chars.js';
import { fusesOf } from '../js/skills.js';
import { APEX } from '../js/apex.js';
import { mastered, sumOf } from '../js/rite.js';
import { skillOf } from '../js/powers.js';
import { GATHER, pickGroup } from '../js/dungeon.js';
import { rollGear, canEquip, sellPrice, plainGear } from '../js/items.js';
import { makeRng } from '../js/rng.js';

/* ---- 育成。[スキル, 目標のレベル] の順に習得する ---- */
const PLAN = {
  swordsman: [['power', 2], ['flame', 1], ['blade', 2], ['twinslash', 2], ['whirl', 1], ['power', 5], ['blade', 5], ['vital', 2], ['guardbreak', 2], ['charge', 2], ['deathblow', 2], ['cleave', 5], ['whirl', 2], ['heaven', 3], ['deathblow', 5], ['vital', 5], ['rend', 2], ['bossbane', 5], ['voidblade', 3], ['zeal', 5], ['chase', 5], ['footwork', 3], ['parry', 3]],
  guard: [['taunt', 1], ['smash', 1], ['armor', 3], ['cover', 3], ['armor', 5], ['endure', 1], ['ward', 2], ['cover', 5], ['spellward', 5], ['prayer', 2], ['oath', 5], ['fortress', 3], ['stamina', 5], ['sanctuary', 3], ['bastion', 5], ['resolve', 3], ['sturdy', 5], ['flashshield', 2], ['purelight', 2], ['yggward', 3]],
  mage: [['fire', 1], ['volt', 1], ['ice', 1], ['calm', 1], ['lore', 2], ['fire', 2], ['firestorm', 2], ['volt', 2], ['icelance', 1], ['lore', 5], ['kindling', 2], ['explosion', 2], ['pyre', 5], ['chain', 2], ['calm', 3], ['meteorfire', 3], ['sun', 3], ['explosion', 5], ['manafont', 3], ['meteorfire', 5], ['embersoul', 2], ['burnlore', 2], ['supernova', 3], ['insight', 5], ['calm', 5], ['chain', 5]],
  healer: [['heal', 3], ['healall', 1], ['revive', 1], ['care', 2], ['healall', 3], ['cheer', 1], ['mind', 3], ['purify', 2], ['grace', 5], ['rain', 3], ['healall', 5], ['care', 5], ['miracle', 3], ['cheer', 3], ['rain', 5], ['mind', 5], ['revive', 2], ['antibody', 3], ['judgment', 2], ['bloomveil', 2], ['genesis', 3], ['cheer', 5]],
  archer: [['aimshot', 2], ['doubleshot', 2], ['arrowrain', 2], ['fletch', 3], ['pierceshot', 2], ['precision', 2], ['arrowrain', 5], ['eagle', 3], ['pierceshot', 5], ['markprey', 2], ['steady', 2], ['snipe', 3], ['legshot', 2], ['starshot', 3], ['snipe', 5], ['holdbreath', 2], ['fletch', 5], ['horizon', 3], ['steady', 5], ['precision', 5], ['eagle', 5], ['windstep', 5]],
  summoner: [['salamander', 2], ['pact', 2], ['sylph', 2], ['undine', 2], ['pact', 5], ['sylph', 5], ['gnome', 3], ['spiritlore', 3], ['command', 2], ['fusion', 3], ['twinpact', 1], ['resonance', 3], ['elementalking', 3], ['attune', 5], ['spiritlore', 5], ['gaia', 3], ['resonance', 5], ['fusion', 5], ['gnome', 5], ['salamander', 5]],
  dual: [['crossslash', 2], ['bladedance', 2], ['ambi', 3], ['keenedge', 2], ['bladedance', 5], ['whirldance', 2], ['afterblade', 3], ['ambi', 5], ['flurry', 2], ['hundred', 3], ['crescendo', 2], ['frenzy', 2], ['thousand', 3], ['hundred', 5], ['keenedge', 5], ['infinity', 3], ['frenzy', 5], ['nimble', 5], ['whirldance', 5], ['afterblade', 5]],
  reaper: [['reap', 2], ['crescentcut', 2], ['scythelore', 3], ['coldeye', 2], ['crescentcut', 5], ['guillotine', 2], ['nemesis', 2], ['scythelore', 5], ['soulsever', 3], ['gravedigger', 2], ['nemesis', 5], ['execution', 3], ['verdict', 2], ['soulsever', 5], ['coldeye', 5], ['apocalypse', 3], ['graveborn', 5], ['guillotine', 5]],
};
const magical = (job) => !!JOBS[job].plain?.magic, caster = (job) => job === 'mage' || magical(job), striker = (job) => job === 'swordsman' || (!magical(job) && !['guard', 'healer', 'mage'].includes(job));
/** 後衛スキルは、通常のスキルの合間に習得する */
for (const j in PLAN) { const [a, b, c, d] = REAR[j]; [[4, a, 2], [8, b, 1], [11, a, 3], [13, c, 1], [15, d, 1], [18, b, 3], [21, a, 5], [23, c, 3], [25, d, 3]].reverse().forEach(([at, id, n]) => PLAN[j].splice(at, 0, [id, Math.min(n, SKILLS[id].max)])); }
/** 合体技を優先する場合は、条件となる2つのスキルを、前提も含めて先に習得する */
const RUSH = {}; for (const j in PLAN) { const l = [], need = (id, n) => { for (const [k, v] of Object.entries(SKILLS[id].req || {})) need(k, v); l.push([id, n]); }; for (const f of fusesOf(j)) for (const id of SKILLS[f].fuse) need(id, SKILLS[id].max); RUSH[j] = [...PLAN[j].slice(0, 6), ...l, ...PLAN[j]]; }
const plans = process.argv[7] === '1' ? RUSH : PLAN;
export function spend(c) { for (const [k, n] of plans[c.job]) while (c.sp && (c.skills[k] || 0) < n && learn(c, k)); }
const score = (c) => { const d = derive(c), main = striker(c.job) ? d.atk * 2.4 : c.job === 'guard' ? d.atk * .7 : d.mat * 2.2; return main + d.def * 1.7 + d.mdf * 1.4 + d.hp * .4 + d.tp * .4 + d.agi * .4 + d.crit + Object.values(d.fx).reduce((s, v) => s + Math.min(20, +v || 0) * .5, 0) + Object.keys(d.alter).length * 4; };
/** 所持品から、評価の高い装備を身に付け、残りを売却する */
export function dress(g) {
  for (const c of S.party(g)) for (const slot of Object.keys(SLOTS)) {
    let best = null, top = score(c); const was = c.equip[slot]; for (const it of g.gear) if (GEAR[it.base].slot === slot && canEquip(c.job, it)) { c.equip[slot] = it; const v = score(c); if (v > top) { top = v; best = it; } } c.equip[slot] = was; if (best) S.equip(g, c, slot, best.uid);
  }
  for (const it of [...g.gear]) S.sellGear(g, it.uid);
}

/* ---- 戦闘の判断 ---- */
const HEAL = ['potion4', 'potion3', 'potion2', 'potion'];
/** a が使用できる攻撃のうち、評価の最も高いもの。[評価, 行動]。評価は、与えるダメージに、シールドを減らす価値を加え、BPの消費と、使用した次のターンに増加しない分を差し引いた値 */
function bestHit(B, a) {
  const foes = B.foes.filter(alive), boss = foes.some((f) => f.e.boss), d = a.d, tp = a.ref.tp, rich = boss || tp > d.tp * .45 || foes.length > 1, plain = JOBS[a.ref.job], magicPlain = magical(a.ref.job);
  const base = (f, magic) => Math.max(3, (magic ? d.mat : d.atk) * .95 - (magic ? f.e.mdf : f.e.def) * .5), out = [0, { type: 'guard' }];
  const worth = (f, p, elem, magic, hits) => { const m = matchup(f.e.mod, elem), one = base(f, magic), dmg = one * p * m * (f.broken ? BREAK.mul : 1) * (1 + (d.fx[`p${elem}`] || 0) / 100); return Math.min(f.hp, dmg) + (m > 1 && !f.broken && dmg < f.hp ? Math.min(hits, f.shield) * one * .3 + (hits >= f.shield ? one * 1.5 : 0) : 0); };
  const put = (v, n, f, cmd) => { const lose = n && a.bp < BP.max ? BP.gain : 0, cost = (n + lose) * base(f, magicPlain) * (f.broken || a.bp >= BP.max ? .15 : boss ? .75 : .4); if (v - cost > out[0] * 1.02) { out[0] = v - cost; out[1] = { ...cmd, boost: n }; } };
  const s0 = skillOf(d, 'attack'), top = Math.min(BP.most, a.bp), able = usableSkills(a.ref, d);
  for (let n = 0; n <= top; n++) {
    for (const f of foes) put(worth(f, (s0.power?.(1) ?? 1) * (s0.hits || 1) * (1 + n), plain.elem, magicPlain, (s0.hits || 1) * (1 + n)), n, f, { type: 'attack', target: f.i });
    if (rich) for (const id of able) {
      const s = skillOf(d, id), lv = s.fuse ? 1 : a.ref.skills[id]; if (!lv || !['phys', 'magic'].includes(s.type) || tp < skillCost(SKILLS[id], lv)) continue;
      const peak = n >= BP.most && mastered(a.ref, id) ? (APEX[id].h || []).reduce((t, v) => t + v, 0) / 100 : 0, hits = (s.fuse ? s.score.filter((x) => x.p).length : s.hits || s.chain || 1), p = (s.fuse ? sumOf(s) / (s.target === 'foes' && s.score.some((x) => x.brand || x.to === 'any') ? foes.length : 1) : s.power(lv) * hits) * (1 + BOOST.power * n) * (1 + peak), magic = s.type === 'magic', el = s.elems ? s.elems[0] : s.elem;
      if (s.target === 'foes') put(foes.reduce((t, f) => t + worth(f, p, el, magic, hits), 0) * .95, n, foes[0], { type: 'skill', id, target: 0 }); else for (const f of foes) put((worth(f, p, el, magic, hits) + (s.blast ? foes.filter((x) => x !== f).reduce((t, x) => t + Math.min(x.hp, base(x, magic) * p * s.blast), 0) : 0)) * .95, n, f, { type: 'skill', id, target: f.i });
    }
  }
  return out;
}
/** 番を迎えた味方の行動を決める。必要に応じて、真後ろの後衛と交代する */
export function choose(B, u, bag) {
  const foes = B.foes.filter(alive), boss = foes.some((f) => f.e.boss), big = foes.some((f) => f.plan && !f.broken && ENEMY_ACTS[f.plan].target === 'all'), line = frontOf(B), low = [...line].sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp), hurt = line.filter((x) => x.ref.hp < x.d.hp * .6), dead = B.allies.find((x) => !alive(x));
  const can = (x, id) => x.ref.skills[id] && x.ref.tp >= skillCost(SKILLS[id], x.ref.skills[id]), sk = (id, target, boost = 0) => ({ type: 'skill', id, target, boost }), item = (id, target) => ({ type: 'item', id, target });
  const care = (a) => { // 薬師の役割
    if (a.ref.job !== 'healer') return null; if (dead && can(a, 'revive')) return sk('revive', dead.i); const n = Math.min(a.bp, 3);
    for (const id of ['miracle', 'rain', 'healall']) if (hurt.length > (id === 'miracle' ? 2 : 1) && can(a, id) && (id !== 'miracle' || line.filter((x) => x.ref.hp < x.d.hp * .4).length > 1)) return sk(id, undefined, low[0].ref.hp < low[0].d.hp * .35 ? n : 0); if (hurt.length && can(a, 'heal')) return sk('heal', low[0].i); if (boss && can(a, 'cheer') && !line.some((x) => x.buff.might) && !big) return sk('cheer', undefined, a.bp > 2 ? n : 0); return null;
  };
  const shield = (a) => { // 盾兵の役割
    if (a.ref.job !== 'guard') return null; if (boss && (big || B.turn % 3 === 0) && can(a, 'cover')) return sk('cover', undefined, big ? Math.min(a.bp, 2) : 0); if (boss && !a.taunt && !big && a.ref.hp > a.d.hp * .5 && can(a, 'taunt')) return sk('taunt'); return null;
  };
  const call = (a) => { // 召喚獣がとどまっていない場合は、召喚を優先する
    if (a.ref.job !== 'summoner' || !boss && a.ref.tp < a.d.tp * .45) return null; const mine = B.spirits.filter((x) => x.owner === a), most = a.ref.skills.twinpact ? 2 : 1, pick = Object.keys(a.ref.skills).filter((id) => SKILLS[id].spirit && can(a, id) && !mine.some((x) => x.id === SKILLS[id].spirit)).sort((x, y) => a.ref.skills[y] * SKILLS[y].tier - a.ref.skills[x] * SKILLS[x].tier)[0];
    return mine.length < most && pick ? sk(pick, foes[0].i, Math.min(a.bp, foes[0].broken ? 3 : 1)) : null;
  };
  let a = u; const m = canTrade(B, u) ? mateOf(B, u) : null, swap = () => { a = trade(B); };
  if (m) {
    const ratio = (x) => x.ref.hp / x.d.hp;
    if (u.numb) swap(); else if (care(m) && (hurt.length > 1 || dead || !boss)) swap(); else if (big && shield(m)) swap(); else if (ratio(u) < .4 && ratio(m) > ratio(u) + .2) swap();
    else if (!care(u) && !(boss && shield(u)) && ratio(m) > .5) { const [v] = bestHit(B, u), [w] = bestHit(B, m); if (w > v * 1.1 || call(m) && !call(u) && boss) swap(); }
  }
  const act = care(a) || shield(a) || (big ? null : call(a)); if (act) return act; if (big && !foes.some((f) => f.plan && f.shield <= 2)) return { type: 'guard' }; // 大技の予告を受けて、守りを固める
  if (dead && boss && bag.salts > 0 && !B.allies.some((x) => alive(x) && can(x, 'revive'))) return item('salts', dead.i); const dose = HEAL.find((k) => bag[k] > 0); if (boss && dose && low[0].ref.hp < low[0].d.hp * .3 && ['guard', 'healer'].includes(a.ref.job)) return item(dose, low[0].i);
  const tonic = ['tonic2', 'tonic'].find((k) => bag[k] > 0), dry = boss && tonic && a.ref.job === 'healer' && line.find((x) => x.ref.tp < x.d.tp * .12); if (dry) return item(tonic, dry.i);
  return bestHit(B, a)[1];
}
export const tally = { breaks: 0, boosts: 0, rear: 0, all: 0, by: {} }; // by は、後衛スキルごとの [発動回数, 与えたダメージ, 強敵との戦闘での発動回数, 同じくダメージ]
export function fight(P, ids, rng, bag = {}) {
  const B = makeBattle(P, ids, rng), note = (ev) => { for (const e of ev) { if (e.t === 'break') tally.breaks++; if (e.t === 'boost') tally.boosts++; if (e.t === 'act') { tally.from = e.rear && e.skill; if (e.rear) { const b = tally.by[e.skill] ||= [0, 0, 0, 0]; b[0]++; if (B.foes.some((f) => f.e.boss)) b[2]++; } } if (e.t === 'dmg' && e.side === 'f') { tally.all += e.val; if (tally.from) { tally.rear += e.val; const b = tally.by[tally.from]; b[1] += e.val; if (B.foes.some((f) => f.e.boss)) b[3] += e.val; } } } };
  while (!B.over && B.turn <= 90) note(round(B, (a) => choose(B, a, bag), rng, bag)); return B;
}

/* ---- 通しの進行 ---- */
const lvOf = (g) => S.party(g).reduce((s, c) => s + c.lv, 0) / S.party(g).length;
/** 町での準備：納品、宿、買い物、装備、スキルの習得 */
function prepare(g, rng) {
  for (const id of S.openQuests(g)) { S.acceptQuest(g, id); S.reportQuest(g, id, rng); }
  for (const m in g.mats) S.deliver(g, m); dress(g); S.stayInn(g);
  for (const c of S.party(g)) for (const slot of Object.keys(SLOTS)) { // 所持金の範囲で、店の品のうち評価の高いものを購入する
    const was = c.equip[slot], base = score(c); let best = null, top = base * 1.02; for (const id of S.shopGear(g)) { const e = GEAR[id]; if (e.slot !== slot || e.price > g.gold * .5 || !canEquip(c.job, { base: id })) continue; c.equip[slot] = plainGear(id, 0); const v = score(c); if (v > top) { top = v; best = id; } } c.equip[slot] = was; if (best && S.buyGear(g, best)) S.equip(g, c, slot, g.gear.at(-1).uid);
  }
  dress(g); for (const [id, n] of [['potion', 4], ['bell', 1], ['potion2', 5], ['potion3', 5], ['potion4', 5], ['salts', 2], ['tonic', 3], ['tonic2', 3]]) if (S.unlocked(g, ITEMS[id])) while ((g.bag[id] || 0) < n && g.gold > ITEMS[id].price * 3) S.buyItem(g, id);
  for (const c of S.party(g)) { spend(c); restore(c); }
}
const troopOf = (id) => [id, ...(ENEMIES[id].suite || [])];
/** 現在の隊が、万全の状態で強敵に挑んだ場合の勝率 */
export function odds(g, id, n = 24) { let w = 0, t = 0; for (let k = 0; k < n; k++) { const P = structuredClone(S.line(g)); P.forEach((c) => c && restore(c)); const B = fight(P, troopOf(id), makeRng(k * 77 + 5), { ...g.bag }); if (B.over === 'win') { w++; t += B.turn; } } return [w / n, t / (w || 1)]; }

/** 既定の編成。先頭の4人が前衛、続く4人が後衛 */
const TEAM = ['swordsman', 'guard', 'dual', 'reaper', 'archer', 'healer', 'mage', 'summoner'];
export function campaign(seed, rate = 1, last = DEEPEST, log = () => {}, team = TEAM) {
  const rng = makeRng(seed), g = S.newGame(), out = []; for (const j of team) S.addChar(g, JOBS[j].name.slice(0, 1), j, 0); prepare(g, rng);
  for (const n of Object.keys(FLOORS).map(Number).filter((k) => k <= last)) {
    const f = FLOORS[n], text = f.map.join(''), cells = text.replace(/[^.,*1-9]/g, '').length, chests = (text.match(/c/g) || []).length, picks = Object.keys(GATHER).flatMap((k) => Array(text.split(k).length - 1).fill(GATHER[k].list[0][0])), need = cells * 2.1 * rate, strong = [f.guard, ...new Set(f.foes.map((x) => x.enemy)), f.boss].filter(Boolean);
    let done = 0, sorties = 0, wipes = 0, fights = 0, turns = 0, got = 0; const row = { floor: n, from: lvOf(g), bosses: {} };
    const sortie = (goal) => { // 1回の探索。消耗したら、鈴で町へ戻る
      sorties++; S.startRun(g, n); g.run.steps = g.run.here = 0; if (n === 1) g.run.y = f.start.y; let left = Math.min(done, cells) * .25, spring = text.includes('f'); let step = 0;
      for (;;) {
        const go = rng.int(9, 13); step += go; g.run.steps += go; g.run.here += go; if (step > 25) g.run.y = 5; if (left > 0) left -= go; else done += go;
        while (got < chests && done / need > (got + 1) / (chests + 1)) { // 宝箱と採取
          got++; if (rng.chance(.72)) S.gainLoot(g, { gear: [rollGear(rng, S.nextUid(g), { level: n, minRarity: rng.chance(.7) ? 1 : 0, unique: .03, from: 'chest', jobs: S.jobsOf(g) })] }); S.gainLoot(g, { gold: Math.round(rng.int(20, 60) * (.8 + f.level * .22 + f.level * f.level * .012)), bag: { potion2: 1 } });
          for (let k = 0; k < Math.ceil(picks.length / chests); k++) S.gainLoot(g, { mats: { [rng.pick(picks)]: 2 } });
        }
        const P = S.party(g), B = fight(S.line(g), pickGroup(g, rng), rng, g.bag); fights++; turns += B.turn;
        if (B.over !== 'win') { wipes++; S.loseRun(g); prepare(g, rng); return; }
        S.battleRewards(g, B, rng); P.forEach(spend); const live = P.filter((c) => c.hp > 0), weak = live.some((c) => c.hp < derive(c).hp * .45), h = P.find((c) => c.job === 'healer'), hd = derive(h);
        if (weak && h.hp > 0) for (let k = 0; k < 4 && h.skills.healall && h.tp > hd.tp * .2; k++) { h.tp -= skillCost(SKILLS.healall, h.skills.healall); for (const c of live) c.hp = Math.min(derive(c).hp, c.hp + (hd.mat * 1.15 + 8) * SKILLS.healall.power(h.skills.healall)); }
        if (spring && done > need * .4 && live.some((c) => c.hp < derive(c).hp * .5)) { spring = false; for (const c of live) { const d = derive(c); c.hp = Math.min(d.hp, c.hp + d.hp * .6); c.tp = Math.min(d.tp, c.tp + d.tp * .5); } }
        if (done >= goal || live.length < P.length || live.some((c) => c.hp < derive(c).hp * .4) || h.tp < hd.tp * .15 || P.filter((c) => c.tp < derive(c).tp * .1).length > 2) break;
      }
      S.endRun(g); prepare(g, rng);
    };
    while (done < need) sortie(need); row.to = lvOf(g);
    for (const id of strong) { // 強敵。勝率が5割に満たない場合は、その階で鍛えてから挑む
      const o = odds(g, id), first = { lv: lvOf(g), rate: o[0], turns: o[1] }; let p = o[0], extra = 0; while (p < .5 && extra < 40) { sortie(done + 60); extra++; p = odds(g, id, 16)[0]; }
      row.bosses[id] = { ...first, at: lvOf(g), extra }; S.startRun(g, n); for (let k = 0; k < 9; k++) { const P = S.party(g), B = fight(S.line(g), troopOf(id), rng, g.bag); if (B.over === 'win') { S.battleRewards(g, B, rng); break; } for (const c of P) { c.hp = 1; restore(c); } } S.endRun(g); prepare(g, rng);
    }
    Object.assign(row, { sorties, wipes, fights, turns: turns / fights, gold: g.gold, leave: lvOf(g) }); out.push(row); log(row, g);
  }
  return { out, g };
}

if (process.argv[1]?.endsWith('sim.js')) {
  const N = +process.argv[2] || 6, rate = +process.argv[3] || 1, runs = []; const from = +process.argv[6] || 1; for (let s = from; s < from + N; s++) runs.push(campaign(s, rate, +process.argv[4] || DEEPEST, undefined, process.argv[5]?.length > 1 ? process.argv[5].split(',') : undefined).out);
  const avg = (fn) => runs.reduce((t, r) => t + fn(r), 0) / N, f1 = (v) => v.toFixed(1);
  console.log(`試行 ${N}回、踏破の割合 ${rate}`);
  for (let i = 0; i < runs[0].length; i++) {
    console.log(`地下${i + 1}階: 到達 Lv${f1(avg((r) => r[i].from))}（目安 ${FLOORS[i + 1].level}） → 探索後 Lv${f1(avg((r) => r[i].to))}　探索 ${f1(avg((r) => r[i].sorties))}回　戦闘 ${f1(avg((r) => r[i].fights))}回（平均${f1(avg((r) => r[i].turns))}ターン）　全滅 ${f1(avg((r) => r[i].wipes))}回　所持金 ${Math.round(avg((r) => r[i].gold))}G`);
    for (const id in runs[0][i].bosses) { const b = (k) => avg((r) => r[i].bosses[id][k]); console.log(`　　${ENEMIES[id].name}: 初回の勝率 ${Math.round(b('rate') * 100)}%（Lv${f1(b('lv'))}、${f1(b('turns'))}ターン）　追加の鍛錬 ${f1(b('extra'))}回 → 挑戦時 Lv${f1(b('at'))}`); }
  }
}
