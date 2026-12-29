// サモナーの動きと、召喚獣の行動。召喚の儀式は「魔典を開く → 召喚獣の登場」の順に再生し、直後に召喚獣が行動する。
// 召喚獣の行動は、spirits.js の id と同じ名称で登録する。書き方の規則は skill-moves.js と同じ
import { RAMP, ease, glow, ring, flame, beam } from './effects.js';
import { blast, sun } from './arts.js';
import { sigil, pages } from './arts-hunt.js';
import { beastOf, lowOf } from './gfx.js';
import { snd, rnd, lift } from './motion.js';
import { marks, center, each, gather } from './skill-moves.js';

const right = (l) => [...l].sort((a, b) => b.cx - a.cx);
/** 召喚獣の口（技の起点）。左向きに反転して表示しているため、左右を入れ替える */
export const mouth = (u, p = beastOf(u.src.id).mouth) => [u.cx + (u.size / 2 - p[0]) * (u.flip < 0 ? 1 : -1), u.fy - u.alt - u.size + p[1] + lowOf(u.src.id)];
/** 魔典の位置 */
export const book = (u) => [u.cx - 7, u.fy - u.alt - 13];
/** 魔典を開き、力を集める */
export async function open(c, ramp, ms, { dim = .4, pose = 'cast', rate = 1 } = {}) {
  const { S, u } = c; S.to(S, { dim }, 220); u.pose = pose; S.to(u, { ax: -9 }, 140); snd('chant', u, { rate }); S.show(sigil, u, ms + 420, { foot: true, under: true, r: 21, ramp }); S.show(pages, book(u), ms + 380, { ramp }); S.show((g, x, y, k) => glow(g, ...book(u), 8 + k * 10, ramp[2], .8), u, ms); gather(S, () => book(u), ms, ramp, 26, .7); await S.wait(ms);
}
/** 召喚の共通部分。古い契約の解除を反映し、新しい召喚獣を、まだ見えない状態で舞台に加えて返す */
export async function call(c, ramp, ms = 460, o = {}) {
  const { S, u } = c; let k = 0; for (; k < c.count && c.beats[k].events[0].t !== 'join'; k++) c.hit(k); if (k) await S.wait(320); if (k >= c.count) return null;
  await open(c, ramp, ms, { pose: 'summon', dim: .55, ...o }); const z = S.enlist(c.beats[k].events[0], false); snd('summon', z); S.show(sigil, [z.cx, z.fy], o.stay || 900, { r: Math.max(26, z.size * .42), ramp, under: true }); S.show(ring, [z.cx, z.fy], 420, { r: z.size * .7, flat: .36, under: true, ramp }); z.enter = () => c.hit(k); z.ox = 0; return z;
}
/** 召喚獣を白い影から実体に変える */
export const appear = (S, z, tone = '#ffffff', ms = 380) => { z.hide = false; z.flashTone = tone; z.flash = 1; S.to(z, { flash: 0 }, ms, ease.in); z.enter(); };

export const SPIRIT_MOVES = {
  /** 顎に太陽を灯し、地平を薙ぎ払う */
  async 'spirit.bahamut'(c) {
    const { S, u } = c, l = right(marks(c)), [mx, my] = center(l), R = RAMP.fire, at = () => mouth(u); S.to(S, { dim: .72 }, 240); snd('gather', u, { rate: .6 }); S.to(u, { lean: .08 }, 420); gather(S, at, 620, R, 74, 1); S.show((g, x, y, k, o, s) => sun(g, ...at(), k, { r: 15 }, s), u, 700); S.during(620, (k) => S.shake(.4 + k * 1.6)); await S.wait(660); u.pose = 'hit'; S.to(u, { lean: -.08, ax: 7 }, 90); snd('beam', u, { rate: .5, v: 1.3 }); S.light('#fff0c0', .6, 200); const p = { x: l[0].cx + 46, y: my + 16 }, T = 560; S.show((g, x, y, k, o, s) => { const a = at(); beam(g, ...a, k, { x1: p.x, y1: p.y, w: 13, ramp: R }, s); S.grain({ x: p.x + rnd(-8, 8), y: p.y, vx: rnd(-80, 80), vy: rnd(-190, -60), gy: 280, size: rnd(2, 5), ms: 460, ramp: R }); }, u, T); S.to(p, { x: l.at(-1).cx - 50 }, T - 120, ease.line); S.during(T, () => S.shake(3)); let n = 0; S.during(T - 100, () => { if (n++ % 4 === 0) S.show(flame, [p.x, p.y], 760, { h: 46, w: 11, lit: .2 }); }); await S.wait(T - 60);
    S.stop(120); S.shake(9); S.light('#ffffff', .8, 260); snd('blast', { cx: mx }, { rate: .55, v: 1.3 }); S.show(blast, [mx, my - 8], 860, { r: 74 }); for (let i = 0; i < 3; i++) S.show(ring, [mx, my + 6], 760, { r: 92 + i * 36, flat: .32, w: 7, under: true, ramp: R, delay: i * 70 }); for (let i = 0; i < 7; i++) S.show(flame, [mx + (i - 3) * 28, my + rnd(-8, 14)], 860, { h: 70 + rnd(0, 34), w: 14, lit: .16, delay: Math.abs(i - 3) * 50 }); await each(c, 45, (t, i) => c.hit(i, { heavy: 2.4, toss: 20 })); S.burst(mx, my, 34, { a: -90, fan: 170, v: [80, 260], gy: 220, size: [2, 5], ms: [500, 1000], ramp: R }); await S.wait(620); lift(S);
  },
};

