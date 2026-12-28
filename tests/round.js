// 検査用：1ターン分（全員が1度ずつ行動するまで）をまとめて進め、出来事の列を返す
import { startTurn, takeTurn } from '../js/battle.js';

/** cmdOf は、味方1人の行動を返す関数、または並び順の配列 */
export function round(B, cmdOf, rng, bag) {
  const ev = [], turn = B.turn, pick = typeof cmdOf === 'function' ? cmdOf : (a) => cmdOf[a.i];
  while (!B.over && B.turn === turn) { const u = B.queue[0]; ev.push(...(startTurn(B, rng) || takeTurn(B, u.side === 'a' ? pick(u) : null, rng, bag))); }
  return ev;
}
