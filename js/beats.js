import { AILS } from './ails.js';

// 戦闘の再生に使用する、画面に依存しない計算。出来事の列を行動と命中に分け、ダメージの数字の色を決める。

/**
 * 出来事の列を、行動ごとにまとめる。beats は命中（または効果）の単位で、多段攻撃では段と対象ごとに分かれる。
 * 行動を伴わない出来事（ターン終了時の毒、火傷、再生など）は、act を持たないまとまりになる。
 */
export function group(ev) {
  const out = []; let cur = null;
  for (const e of ev) {
    if (e.t === 'end') continue;
    if (e.t === 'act') { out.push(cur = { act: e, beats: [] }); continue; }
    if (e.t === 'flee') { out.push({ flee: e, beats: [] }); cur = null; continue; }
    const tick = e.dot || e.tick || e.t === 'recover'; if (tick && !cur?.tick) out.push(cur = { tick: true, beats: [] });
    if (!cur) out.push(cur = { beats: [] });
    const last = cur.beats[cur.beats.length - 1], a = cur.act, attack = a && !a.support && (['attack', 'magic', 'cast'].includes(a.kind) || a.move === 'fling');
    const join = last && (attack ? !['dmg', 'miss'].includes(e.t) || e.extra : e.t === 'die' || ['cure', 'mod'].includes(e.t) && last.i === e.i);
    if (join) last.events.push(e); else cur.beats.push({ side: e.side, i: e.i, hit: e.hit || 0, events: [e] });
  }
  return out;
}

/** ダメージの表示。弱点は赤、耐性は青、会心は黄。会心と弱点（耐性）が重なった場合は、黄の数字に赤（青）の縁を付ける */
export function inkOf(e) {
  const side = e.dot === 'burn' ? null : e.weak ? 'weak' : e.resist ? 'resist' : null, labels = []; if (e.crit) labels.push(['会心', 'crit']); if (side) labels.push([side === 'weak' ? '弱点' : '耐性', side]); if (e.endure) labels.push(['不屈', 'crit']); if (e.parry) labels.push(['受け流し', 'resist']);
  return { tone: e.dot ? AILS[e.dot].tone : e.crit ? 'crit' : side || 'normal', rim: e.crit ? side : null, labels, big: !!e.crit };
}
