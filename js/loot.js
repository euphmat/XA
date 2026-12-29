// 勝利した際に、敵が落とした装備を舞台の上に表示する。良い装備ほど、強い光の柱が立つ
import { ease, clamp, mix, glow, ring, rays, pillar } from './effects.js';
import { img } from './gfx.js';
import { MAP } from './icon-map.js';
import { gearIcon } from './icons.js';
import { RARITY } from './data.js';
import { isFine } from './gear-view.js';
import { se, lootSound } from './sound.js';

/** 装備1点の色。明るい順 */
const rampOf = (it) => (it.effect ? ['#fffaf0', '#ffd0b8', '#ff8f7a', '#c03a2c'] : ['#ffffff', RARITY[it.rarity].color, RARITY[it.rarity].color, '#2c4038']);

/** 品物の絵。敵の足元から跳ね上がり、床に落ちて静止する */
const item = (it, to) => (g, x, y, t, o, s) => {
  const k = clamp(s / 420), hop = s < 420 ? Math.sin(Math.PI * k) * 30 : s < 560 ? Math.sin(Math.PI * (s - 420) / 140) * 5 : 0, [u, v] = MAP[gearIcon(it)] || MAP.m_equip, X = Math.round(mix(x, to, ease.out(k)) * 2) / 2, Y = Math.round((y - 9 - hop) * 2) / 2;
  g.drawImage(img.icons, u * 2, v * 2, 48, 48, X - 12, Y - 12, 24, 24);
};

/** 敵が落とした装備を表示し、見せ場が終わるまで待つ。r は battleRewards の結果。獲得音は、最も良い装備に合わせる */
export async function dropLoot(S, r) {
  if (!r.gear.length) return S.wait(380);
  const top = r.gear.filter(isFine).sort((a, b) => !!b.effect - !!a.effect || b.rarity - a.rarity)[0], each = {}, best = Math.max(...r.gear.map((it) => (it.effect ? 5 : it.rarity))), stay = best >= 3 ? 1500 : best >= 2 ? 1050 : 760;
  r.gear.forEach((it, n) => {
    const u = S.F[r.at[n]], i = each[r.at[n]] = (each[r.at[n]] ?? -1) + 1, x = u.cx + (i ? (i % 2 ? 22 : -22) * Math.ceil(i / 2) : 0), ramp = rampOf(it), lv = it.effect ? 5 : it.rarity, d = n * 90;
    S.show(item(it, x), [u.cx, u.fy], stay + 1800 - d, { delay: d });
    if (!isFine(it)) return;
    S.show((g, X, Y, t, o, s) => glow(g, X, Y - 4, 22 + Math.sin(s / 130) * 3, ramp[2], .55 * clamp(t * 6)), [x, u.fy], stay + 1800 - d - 380, { delay: d + 380, under: true });
    S.show(ring, [x, u.fy - 1], 460, { r: 20 + lv * 3, flat: .36, ramp, delay: d + 400, under: true });
    if (lv < 3) return;
    S.show(pillar, [x, u.fy], stay + 1200, { w: 7 + lv * 1.6, ramp, delay: d + 400, under: true }); S.show(rays, [x, u.fy - 10], 520, { r: 24 + lv * 4, ramp, delay: d + 400 });
    S.wait(d + 400).then(() => { if (it === top) S.light(ramp[1], .1 + lv * .02, 260); S.during(stay, () => { if (Math.random() < .4) S.grain({ kind: 'plus', x: x + (Math.random() - .5) * 22, y: u.fy - Math.random() * 6, vy: -28 - Math.random() * 34, size: 3, ms: 760, ramp }); }); });
  });
  se('drop', { delay: .38 }); if (top) se(lootSound(top), { delay: .42 });
  await S.wait(stay);
}
