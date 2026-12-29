import { AILS } from './ails.js';

// 戦闘の再生に使用する、画面に依存しない計算。出来事の列を行動と命中に分け、ダメージの数字の色を決める。

/** 行動とは別に、単独で表示する出来事（ブースト、ターンの開始時の回復、前衛への進み出） */
const ALONE = ['boost', 'rest', 'step'];
/**
 * 出来事の列を、行動ごとにまとめる。beats は命中（または効果）の単位で、多段攻撃では段と対象ごとに分かれる。
 * 行動を伴わない出来事（ターン終了時の毒、火傷、再生など）は、act を持たないまとまりになる。単独の出来事は、alone に入れる。
 */
export function group(ev) {
  const out = []; let cur = null;
  for (const e of ev) {
    if (e.t === 'end') continue;
    if (e.t === 'act') { out.push(cur = { act: e, beats: [] }); continue; }
    if (e.t === 'flee') { out.push({ flee: e, beats: [] }); cur = null; continue; }
    if (ALONE.includes(e.t) || e.t === 'restore' && !cur?.beats.length) { out.push({ alone: e, beats: [] }); cur = null; continue; }
    const tick = (e.dot || e.tick || e.t === 'recover' && !e.taken) && e.note === undefined; /* taken は、後衛スキルが取り除いた場合 */ if (tick && !cur?.tick) out.push(cur = { tick: true, beats: [] });
    if (!cur) out.push(cur = { beats: [] });
    const last = cur.beats[cur.beats.length - 1], a = cur.act, attack = a && !a.support && (['attack', 'magic', 'cast'].includes(a.kind) || a.move === 'fling');
    const join = last && (a?.score && e.note !== undefined ? last.note === e.note && !(['dmg', 'miss'].includes(e.t) && !e.extra) && (last.side === e.side && last.i === e.i || ['die', 'shield', 'break', 'restore', 'leave'].includes(e.t)) : attack ? !['dmg', 'miss'].includes(e.t) || e.extra : ['die', 'shield', 'break', 'bp', 'restore', 'store', 'wane'].includes(e.t) || ['cure', 'mod'].includes(e.t) && last.i === e.i);
    if (join) last.events.push(e); else cur.beats.push({ side: e.side, i: e.i, hit: e.hit || 0, ...(e.note === undefined ? {} : { note: e.note }), events: [e] });
  }
  return out;
}

/** 後衛の仲間がダメージを防いだ際の表示 */
const VOW = { aegisvow: 'ラストガード', shelter: '身代わり', standin: '身代わり' };
/**
 * ダメージの表示。tone と rim は種類（会心と弱点、耐性が重なった場合は rim に弱点、耐性）を表す。
 * elem は、数字の色とアイコンで示す属性。属性のない攻撃は none（「無」の表示）、状態異常は代わりに icon（状態異常のアイコン）、装備の効果による即死はなし
 */
export function inkOf(e) {
  const side = e.dot === 'burn' ? null : e.weak ? 'weak' : e.resist ? 'resist' : null, labels = []; if (e.crit) labels.push(['クリティカル', 'crit']); if (side) labels.push([side === 'weak' ? '弱点' : '耐性', side]); if (e.endure && !e.vow) labels.push(['不屈', 'crit']); if (e.parry) labels.push(['パリィ', 'resist']); if (e.vow) labels.push([VOW[e.vow], 'crit']);
  return { tone: e.dot ? AILS[e.dot].tone : e.crit ? 'crit' : side || 'normal', rim: e.crit ? side : null, labels, big: !!e.crit || !!e.broken, elem: e.dot || e.slain && !e.elem ? null : e.elem || 'none', icon: e.dot || null };
}
