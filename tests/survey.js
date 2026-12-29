// 迷宮の検査。実際の移動の処理を使用し、到達できる範囲、戻れない場所、階段までの歩数を求める
import { FLOORS } from '../js/data.js';
import * as D from '../js/dungeon.js';
import * as S from '../js/state.js';

/** 敵と遭遇しない乱数 */
export const calm = { range: () => 0, int: (a) => a, chance: () => false, weighted: (l) => l[0][0], pick: (l) => l[0] };
export const party = () => { const g = S.newGame(); ['swordsman', 'guard', 'mage', 'healer'].forEach((j, i) => S.addChar(g, `隊員${i}`, j, 0)); return g; };
/** 上の階の崩れる床から落ちた先 */
export const landings = (n) => Object.values(FLOORS[n - 1]?.falls || {}).map((p) => [p.x, p.y]);

/**
 * n 階を調べる。from は、上り口のほかに、探索を始める場所。play=false の場合は、灯籠と番人を処理しない。wall は、通れないものとして扱う場所
 * 状態は、位置と台座の向きの組み合わせ。戻り値 {g, at: 到達できる場所, trap: 上り口へ戻れない場所, goal: 下り階段の前までの手数}
 */
export function survey(n, { from = [], play = true, wall = [] } = {}) {
  const f = FLOORS[n], g = party(), shut = new Set(wall); S.startRun(g, n); g.run.foes.forEach((x) => { x.alive = false; }); const st = S.floorState(g); let nodes, edges;
  for (let again = true; again;) {
    again = false; nodes = new Map(); edges = new Map(); const q = [[f.start.x, f.start.y], ...from].map(([x, y]) => [x, y, 0]); q.forEach(([x, y, k]) => nodes.set(`${x},${y}|${k}`, 0));
    while (q.length && !again) {
      const [x, y, k] = q.shift(), id = `${x},${y}|${k}`, far = nodes.get(id), out = []; edges.set(id, out); const put = (X, Y, K) => { if (shut.has(`${X},${Y}`)) return; const t = `${X},${Y}|${K}`; out.push(t); if (!nodes.has(t)) { nodes.set(t, far + 1); q.push([X, Y, K]); } };
      for (let d = 0; d < 4; d++) {
        st.flip = k; Object.assign(g.run, { x, y, dir: d }); const F = D.facing(g);
        if (play && F?.kind === 'lamp') { D.interact(g, calm); again = true; } if (play && F?.kind === 'guard') { D.beat(g, [F.x, F.y]); again = true; } if (F?.kind === 'lever') put(x, y, k ? 0 : 1);
        const r = D.step(g, 0, calm); if (r.opened) { again = true; continue; }
        if (r.fall) { out.push('fall'); nodes.set(`${g.run.x},${g.run.y}|${k}`, far + 1); continue; } if (r.moved) put(g.run.x, g.run.y, k);
      }
    }
  }
  const back = new Map(); for (const [a, l] of edges) for (const b of l) back.set(b, [...(back.get(b) || []), a]);
  const ok = new Set(['fall', ...[0, 1].map((k) => `${f.start.x},${f.start.y}|${k}`)]), q = [...ok]; while (q.length) for (const p of back.get(q.pop()) || []) if (!ok.has(p)) { ok.add(p); q.push(p); }
  return { g, at: new Set([...nodes.keys()].map((k) => k.split('|')[0])), trap: [...edges.keys()].filter((k) => !ok.has(k)), goal: Math.min(...[0, 1].map((k) => nodes.get(`${f.back.x},${f.back.y}|${k}`) ?? Infinity)) };
}
