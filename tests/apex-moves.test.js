// 合体技と真価の再生の検査：3段階のブーストで使用し、敵の数と体力を変えて、最後まで再生できることを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBattle, startTurn, takeTurn } from '../js/battle.js';
import { SKILLS } from '../js/data.js';
import { derive } from '../js/chars.js';
import { APEX } from '../js/apex.js';
import { makeRng } from '../js/rng.js';

const { team, start, replay, MOVES } = await import('./replay.js'), { LOOKS } = await import('../js/apex-moves.js');
const FIELDS = [[['wolf', 'beetle', 'mask'], 60], [['stag'], 60], [['wolf', 'moth'], .3]];

test('真価の型は、すべて定義済みで、少なくとも3種のスキルが使用する', () => { const n = {}; for (const id in APEX) { assert.ok(LOOKS[APEX[id].look], `${id}：${APEX[id].look}`); n[APEX[id].look] = (n[APEX[id].look] || 0) + 1; } for (const k in LOOKS) assert.ok(n[k] >= 3, k); assert.ok(MOVES.apex); });
test('合体技24種と真価214種を、最後まで再生できる', async () => {
  let at = 0; for (const id in APEX) {
    const s = SKILLS[id]; for (const [foes, tough] of s.fuse ? FIELDS : [FIELDS[at++ % 3]]) {
      const P = team(30, s.job), me = P.findIndex((c) => c.job === s.job), mate = (me + 1) % 4, rng = makeRng(11), B = makeBattle(P, foes, rng), a = B.allies[me]; B.foes.forEach((f) => { f.hp = f.max = Math.max(1, Math.round(f.max * tough)); }); P.forEach((c, i) => { if (i !== me) c.hp = Math.ceil(c.hp / 3); }); if (s.type === 'miracle' || s.target === 'dead') P[mate].hp = 0; P[me].tp = 999;
      if (s.release || s.type === 'command') { const was = B.foes.map((f) => f.hp); B.queue = [a]; takeTurn(B, { type: 'skill', id: 'undine', target: 0 }, rng, {}); B.over = null; B.foes.forEach((f, i) => { f.hp = was[i]; f.ail = {}; }); }
      P[me].tp = Math.max(P[me].tp, derive(P[me]).tp); a.bp = 3; B.queue = [a]; const before = start(P, B), ev = startTurn(B, rng) || takeTurn(B, { type: 'skill', id, target: ['foe', 'foes'].includes(s.target) ? 0 : mate, boost: 3 }, rng, {}); assert.equal(ev.find((e) => e.t === 'act').skill, id);
      try { await replay(P, B, ev, before); } catch (e) { e.message = `${id}（敵${foes.length}体）：${e.message}`; throw e; }
    }
  }
});
