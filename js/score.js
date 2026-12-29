// 譜面の進行役。合体技と真価の命中を、あらかじめ定めた時刻に合わせて表示する。
// 命中の時刻は、譜面（skills-fuse.js の score など）が決める。動きの側は、時刻を待って体と光を動かすだけにとどめ、命中の時刻をずらさない。
import { RAMP } from './effects.js';
import { snd } from './motion.js';

/** 段の重さ（big の 0〜3）ごとの、画面の揺れとのけぞり、時間の停止、音の高さ、画面の光の強さ */
const HEAVY = [.15, .8, 1.6, 2.7], STOP = [.5, .9, 1.15, 1.5], PITCH = [1, .9, .78, .64], FLASH = [0, .06, .16, .34];
/** 右側の対象から順に並べる（味方は右に立つため、近い敵から届く） */
const near = (l, unit) => [...l].sort((p, q) => unit(q).cx - unit(p).cx);

/**
 * 譜面の再生を始める。戻り値 k の使い方
 *   k.at(i, 前)   段 i の「前」ミリ秒前まで待つ。段 i と、その後の段がすべて省かれている場合（敵を倒し終えた場合など）は、待たずに false を返す
 *   k.has(i)      段 i に、表示する内容があるか
 *   k.t(i)        段 i の対象。k.all(i) は、段 i の対象の一覧
 *   k.on(i, fn)   段 i の命中の瞬間に、fn(対象, 対象の一覧) を実行する。i を省くと、すべての段が対象になる
 *   k.set(i, o)   段 i の反応の調整。toss（浮き上がる高さ）、gap（対象ごとの時間差）、quiet（音を鳴らさない）
 *   k.done(余韻)  残りの段を待ち、余韻の後に、画面の明るさを戻す
 */
export function perform(c, { score, ready = 300, rest = 300, ramp } = {}) {
  const { S, u } = c, slots = score.map(() => []), hooks = [], tune = {}; c.beats.forEach((b, i) => { if (b.note !== undefined && slots[b.note]) slots[b.note].push(i); });
  const t0 = S.T + ready, unit = (i) => c.target(i), last = slots.reduce((m, l, i) => (l.length ? i : m), -1), main = c.act.target ? S.unit(c.act.target) : u, until = (T) => (T > S.T ? S.wait(T - S.T) : null);
  let run = 0; const jobs = [];
  const pitch = slots.map((l, i) => { const big = score[i].big || 0; run = big || (i && score[i].t - score[i - 1].t > 260) ? 0 : run + 1; return PITCH[big] * (1 + Math.min(8, run) * .045); });
  const strike = async (i) => {
    const n = score[i], big = n.big || 0, o = tune[i] || {}, foes = near(slots[i].filter((b) => unit(b)?.side === 'f'), unit), mates = slots[i].filter((b) => unit(b)?.side !== 'f'), gap = o.gap ?? n.gap ?? (foes.length > 1 ? 24 : 0);
    const l = (foes.length ? foes : mates).map(unit), t = l[0] || main; for (const [j, fn] of hooks) if (j === undefined || j === i) fn(t, l, i);
    if (big > 1) S.shake(big * 2.4); if (FLASH[big] && ramp !== null) S.light((ramp || RAMP[n.el || c.act.elem] || RAMP.cut)[1], FLASH[big], 120 + big * 50);
    for (const [k, b] of foes.entries()) { if (k && gap) await S.wait(gap); c.hit(b, { heavy: HEAVY[big] * (foes.length > 3 ? .7 : 1), stop: k ? .25 : STOP[big], rate: pitch[i] * (1 + k * .03), toss: o.toss, mute: o.quiet }); }
    if (foes.length && mates.length) await S.wait(110); for (const [k, b] of mates.entries()) { if (k) await S.wait(45); c.hit(b, {}); }
  };
  slots.forEach((l, i) => { if (l.length) jobs.push((async () => { await until(t0 + score[i].t); await strike(i); })()); });
  const k = {
    S, u, main, score, last, start: t0, has: (i) => !!slots[i]?.length, t: (i) => { const l = near(slots[i] || [], unit).map(unit); return l.find((x) => x?.side === 'f') || l[0] || main; }, all: (i) => near(slots[i] || [], unit).map(unit).filter((x) => x?.side === 'f'), mates: (i) => (slots[i] || []).map(unit).filter((x) => x && x.side !== 'f'),
    on(i, fn) { hooks.push([i, fn]); return k; }, set(i, o) { tune[i] = { ...tune[i], ...o }; return k; },
    async at(i, before = 0) { if (last < i) return false; await until(t0 + score[i].t - before); return true; },
    /** 段 i の対象のうち、画面に残っている敵。段がない場合は、残っているすべての敵 */
    async done(ms = rest) { await Promise.all(jobs); await S.wait(ms); S.to(S, { dim: 0 }, 240); },
  };
  return k;
}
/** 重い段に添える、低い衝撃音 */
export const thud = (t, big = 2) => { snd('smash', t, { rate: 1 - big * .13, v: .7 + big * .15 }); if (big > 1) snd('quake', t, { rate: 1.1 - big * .12, v: .6 + big * .12 }); };
