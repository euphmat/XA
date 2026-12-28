// 難易度の確認用。簡易な判断で戦わせ、勝率と消耗を集計する。
import { makeBattle, resolveTurn, alive, skillCost } from '../js/battle.js';
import { newGame, addChar, party, startRun, battleRewards } from '../js/state.js';
import { SKILLS, ENEMIES } from '../js/data.js';
import { derive, learn, skillLevel, gainExp, expToNext } from '../js/chars.js';
import { pickGroup } from '../js/dungeon.js';
import { rollGear, canEquip } from '../js/items.js';
import { GEAR } from '../js/data.js';
import { makeRng } from '../js/rng.js';

const PLAN = { swordsman: ['power', 'power', 'flame', 'whirl', 'blade', 'flame', 'power', 'chase', 'blade', 'whirl', 'flame', 'power'], guard: ['taunt', 'smash', 'armor', 'cover', 'armor', 'cover', 'smash', 'endure', 'cover', 'armor'], mage: ['fire', 'ice', 'fire', 'volt', 'lore', 'volt', 'calm', 'ice', 'volt', 'lore'], healer: ['heal', 'heal', 'care', 'heal', 'healall', 'revive', 'healall', 'care', 'heal'] };
export function spend(c) { for (const k of PLAN[c.job]) { if (!c.sp) return; const want = PLAN[c.job].filter((x) => x === k).length; if ((c.skills[k] || 0) < want) learn(c, k); } for (const k in SKILLS) while (c.sp && learn(c, k)); }
export function choose(B, bag) {
  const foes = B.foes.filter(alive), weak = foes.reduce((a, b) => (a.hp < b.hp ? a : b)), boss = foes.some((f) => f.e.boss);
  return B.allies.map((a) => {
    if (!alive(a)) return null;
    const can = (id) => a.ref.skills[id] && a.ref.tp >= skillCost(SKILLS[id], a.ref.skills[id]), T = weak.i, m = weak.e.mod, sk = (id, target = T) => ({ type: 'skill', id, target }), need = boss || foes.length > 1 || a.ref.tp > a.d.tp * .6;
    const hurtOnes = B.allies.filter((x) => alive(x) && x.ref.hp < x.d.hp * .55), low = B.allies.filter(alive).sort((x, y) => x.ref.hp / x.d.hp - y.ref.hp / y.d.hp)[0], dead = B.allies.find((x) => !alive(x));
    if (a.ref.job === 'healer') { if (dead && can('revive')) return sk('revive', dead.i); if (hurtOnes.length > 1 && can('healall')) return sk('healall'); if (hurtOnes.length && can('heal')) return sk('heal', low.i); if (hurtOnes.length && bag.potion) return { type: 'item', id: 'potion', target: low.i }; }
    if (a.ref.job === 'guard') { if (boss && !a.taunt && can('taunt')) return sk('taunt'); if (boss && can('cover') && B.turn % 2) return sk('cover'); if (need && can('smash')) return sk('smash'); }
    if (a.ref.job === 'mage' && need) { if (foes.length > 2 && can('ice')) return sk('ice'); if ((m.volt || 1) >= (m.fire || 1) && can('volt')) return sk('volt'); if (can('fire')) return sk('fire'); }
    if (a.ref.job === 'swordsman' && need) { if (foes.length > 2 && can('whirl')) return sk('whirl'); if ((m.fire || 1) > (m.cut || 1) && can('flame')) return sk('flame'); if (can('power')) return sk('power'); }
    return { type: 'attack', target: T };
  });
}
export function fight(P, ids, rng, bag = {}) { const B = makeBattle(P, ids); let n = 0; while (!B.over && n++ < 80) resolveTurn(B, choose(B, bag), rng, bag); return B; }
export function team(lv, rng, gearLv = 1, minRarity = 0) {
  const g = newGame(); for (const [n, j] of [['剣', 'swordsman'], ['盾', 'guard'], ['術', 'mage'], ['薬', 'healer']]) addChar(g, n, j, 0);
  startRun(g);
  for (const c of party(g)) { while (c.lv < lv) gainExp(c, expToNext(c.lv)); spend(c); if (gearLv > 1) for (const s of ['weapon', 'head', 'body', 'acc']) { let it; do it = rollGear(rng, 1, { level: gearLv, minRarity }); while (GEAR[it.base].slot !== s || !canEquip(c.job, it) || GEAR[it.base].tier < Math.min(gearLv, 2)); c.equip[s] = it; } const d = derive(c); c.hp = d.hp; c.tp = d.tp; }
  return g;
}
if (process.argv[1]?.endsWith('sim.js')) {
  // 連戦で何回持つか
  for (const [lv, gl] of [[1, 1], [2, 1], [3, 1], [4, 2], [5, 2]]) {
    let fights = 0, first = 0, turns = 0, N = 300, lvls = 0;
    for (let s = 0; s < N; s++) { const rng = makeRng(s + 1), g = team(lv, rng, gl), P = party(g); g.run.steps = 40; g.run.y = 5; let n = 0; const bag = { potion: 4 };
      while (n < 40) { const B = fight(P, pickGroup(g, rng), rng, bag); turns += B.turn - 1; if (B.over !== 'win') break; battleRewards(g, B, rng); P.forEach(spend); n++; if (n === 1) first++; if (P.filter((c) => c.hp > 0).length < 3) break; }
      fights += n; lvls += P[0].lv; }
    console.log(`Lv${lv} 装備${gl}: 平均連戦 ${(fights / N).toFixed(1)} 初戦勝率 ${(first / N * 100).toFixed(0)}% 平均ターン ${(turns / (fights + N)).toFixed(1)} 終了時Lv ${(lvls / N).toFixed(1)}`);
  }
  for (const id of ['guardian', 'stag']) for (const [lv, gl, r] of [[3, 1, 0], [4, 2, 0], [5, 2, 1], [6, 2, 1], [7, 2, 1], [8, 3, 2], [10, 3, 2]]) { let w = 0, t = 0; for (let s = 0; s < 200; s++) { const rng = makeRng(s + 9), g = team(lv, rng, gl, r), B = fight(party(g), [id], rng, { potion: 8 }); if (B.over === 'win') { w++; t += B.turn - 1; } } console.log(ENEMIES[id].name, `Lv${lv} 装備${gl}: 勝率 ${(w / 2).toFixed(0)}% 平均ターン ${(t / (w || 1)).toFixed(1)}`); }
}
