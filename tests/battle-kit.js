// 戦闘の検査に使用する、共通の準備。偶然の要素を取り除いた戦闘を作成する
import { makeBattle, startTurn, takeTurn, frontOf, alive } from '../js/battle.js';
import * as S from '../js/state.js';
import { restore } from '../js/chars.js';
import { makeRng } from '../js/rng.js';

export const of = (ev, t) => ev.filter((e) => e.t === t), sum = (ev) => of(ev, 'dmg').reduce((n, e) => n + e.val, 0);
/** 乱数の幅と、会心や回避などの偶然をなくす */
export const steady = (o = {}) => ({ ...makeRng(1), range: () => 1, chance: (p) => p >= 1, next: () => .5, ...o });
/** jobs は枠の順（null は空き枠）。skills は、職業ごとの習得レベル */
export function setup(jobs, skills = {}, ids = ['stag'], rng = steady(), { hp = 1e6 } = {}) {
  const line = jobs.map((job, i) => { if (!job) return null; const g = S.newGame(), c = S.addChar(g, `${job}${i}`, job, 0); c.lv = 30; c.skills = { ...skills[job] }; c.drill = true; for (const k in c.equip) c.equip[k] = null; restore(c); c.tp = 999; return c; });
  const B = makeBattle(line, ids, rng); if (hp) B.foes.forEach((f) => { f.hp = f.max = hp; });
  return { B, rng, line, act: (a, cmd) => { B.queue = [a, ...B.foes.filter(alive)]; return startTurn(B, rng) || takeTurn(B, cmd, rng, { potion: 9 }); }, foe: (id) => { const f = B.foes[0]; f.e = { ...f.e, acts: [[id, 1]] }; B.queue = [f, ...frontOf(B)]; return startTurn(B, rng) || takeTurn(B, null, rng, {}); },
    /** 全員が防御し、次のターンへ進む */
    pass: () => { const ev = [], t = B.turn; B.queue = [B.queue[0]?.side === 'a' ? B.queue[0] : frontOf(B)[0]]; while (B.turn === t && !B.over) ev.push(...(startTurn(B, rng) || takeTurn(B, { type: 'guard' }, rng, {}))); return ev; } };
}
export const EIGHT = ['swordsman', 'guard', 'dual', 'reaper', 'archer', 'healer', 'mage', 'summoner'], HIT = { type: 'attack', target: 0 };
