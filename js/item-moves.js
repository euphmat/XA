// アイテムの使用の動き。絵は、使用するアイテムのアイコンを縮小して表示する
import { MAP } from './icon-map.js';
import { ITEMS } from './goods.js';
import { img, DOT } from './gfx.js';
import { RAMP, ease, dot, glow, star, ring, circle, quarter } from './effects.js';
import { snd, rnd, toss, soothe } from './motion.js';
import { elemHit } from './elem-fx.js';

const N = 24;
/** アイテムの絵を (x, y) を中心に描く。w は表示する大きさ（基準の画素）、turn は回転 */
export function stamp(g, id, x, y, w, turn = 0) {
  const [ix, iy] = MAP[id] || MAP.potion; g.save(); g.translate(quarter(x), quarter(y)); if (turn) g.rotate(turn); g.drawImage(img.icons, ix * DOT, iy * DOT, N * DOT, N * DOT, -w / 2, -w / 2, w, w); g.restore();
}
/** 取り出して、頭上に掲げる */
async function present(c, ms = 230) {
  const { S, u } = c, id = c.act.item || 'potion', { tint } = ITEMS[id]; u.bare = true; u.pose = 'cast'; snd('cork', u); S.to(u, { ax: -7 }, 110);
  S.show((g, x, y, k) => { glow(g, x, y, 13, tint, .7); stamp(g, id, x, y - ease.out(Math.min(1, k * 2)) * 3, 13 * ease.back(Math.min(1, k * 4))); }, [u.cx - 14, u.my - 10], ms + 30); await S.wait(ms); return [id, tint];
}
/** 掲げたアイテムを、放物線を描いて投げる */
const lob = (S, u, id, [x, y], ms = 270, h = 26) => { u.pose = 'win'; snd('swing', u, { rate: 1.2, v: .6 }); return toss(S, [u.cx - 8, u.my - 9], [x, y], ms, h, (g, X, Y, k) => stamp(g, id, X, Y, 12, -k * 9)); };
const SOUND = { heal: 'heal', tp: 'heal', revive: 'revive', cure: 'purge', mod: 'raise' };

export const ITEM_MOVES = {
  /** 回復と強化。対象が複数の場合は、香りや光が順に広がる */
  async item(c) {
    const { S, u } = c, t = c.target(), [id, tint] = await present(c); if (!t || t.side !== 'a') { u.bare = false; return; }
    const ramp = ['#ffffff', tint, tint, '#2c4a3c'], wide = ITEMS[id].target === 'allies', boost = !!ITEMS[id].mods; if (wide) { S.show(ring, [u.cx, u.fy], 620, { r: 90, flat: .34, under: true, ramp, w: 5 }); S.during(420, () => S.grain({ kind: 'puff', x: u.cx + rnd(-40, 40), y: u.my + rnd(-24, 24), vy: rnd(-22, -6), size: rnd(2, 4.5), ms: rnd(320, 620), ramp })); await S.wait(130); } else if (t !== u) await lob(S, u, id, [t.cx, t.my - 4]);
    const land = (v) => { S.burst(v.cx, v.my - 3, 12, { v: [20, 80], gy: 80, ramp }); if (boost) { S.show(circle, v, 620, { foot: true, under: true, ramp, r: 15 }); S.show(ring, v, 380, { r: 24, ramp }); } else soothe(S, v); }, got = SOUND[c.beats[0]?.events[0].t]; if (got) snd(got, t); land(t); await S.wait(130);
    const was = t.hp; c.hit(0); if (was <= 0 && t.hp > 0) { t.pose = 'kneel'; S.wait(300).then(() => { t.pose = null; }); } for (let i = 1, last = t; i < c.count; i++) { const v = c.target(i) || t; if (v !== last) { await S.wait(70); land(v); last = v; } c.hit(i); } await S.wait(260); u.bare = false;
  },
  /** 攻撃。投げた瓶や壺が割れ、中の力が弾ける */
  async fling(c) {
    const { S, u, act } = c, l = [...new Set(c.beats.map((_, i) => c.target(i)))].filter(Boolean), t = c.target(), [id, tint] = await present(c, 200); if (!t) { u.bare = false; return; }
    const el = act.elem, ramp = RAMP[el] || ['#ffffff', tint, tint, tint], x = act.all ? l.reduce((n, f) => n + f.cx, 0) / l.length : t.cx, y = act.all ? l.reduce((n, f) => n + f.my, 0) / l.length : t.my, fy = act.all ? y + 14 : t.fy;
    await lob(S, u, id, [x, y], act.all ? 380 : 310, act.all ? 44 : 30); snd('glass', { cx: x }, { rate: act.all ? .8 : 1.1 }); S.light(tint, act.all ? .32 : .16, 220); S.shake(act.all ? 4 : 1.6); S.show(star, [x, y], 260, { r: act.all ? 30 : 17, points: 8, ramp }); S.burst(x, y, act.all ? 34 : 18, { v: [50, act.all ? 210 : 130], gy: 150, ms: [300, 700], size: [1.5, 3.5], ramp });
    if (act.all) { snd('blast', { cx: x }, { v: .7 }); S.show(ring, [x, fy], 560, { r: 96, flat: .34, under: true, ramp, w: 6 }); await S.wait(70); }
    await Promise.all(c.beats.map(async (_, i) => { const f = c.target(i); if (!f) return; await S.wait(i * 60); elemHit(S, f, el, act.all ? 1.15 : 1); c.hit(i, { heavy: act.all ? .7 : .4 }); })); await S.wait(260); u.bare = false;
  },
  /** 煙玉。足元で弾け、煙が一行を包む */
  async smoke(c) {
    const { S, u } = c, [id] = await present(c, 180), x = S.A.reduce((n, a) => n + a.cx, 0) / S.A.length, y = Math.max(...S.A.map((a) => a.fy)) - 14, ramp = ['#ffffff', '#d4dce4', '#9aa6b4', '#5c6878'];
    await lob(S, u, id, [x, y], 210, 16); snd('gale', { cx: x }, { rate: .7, v: .8 }); S.show(ring, [x, y], 480, { r: 80, flat: .4, ramp, w: 5 }); S.during(520, () => { for (let j = 0; j < 4; j++) S.grain({ kind: 'puff', x: x + rnd(-46, 46), y: y + rnd(-30, 14), vx: rnd(-26, 26), vy: rnd(-26, -4), size: rnd(5, 11), ms: rnd(420, 820), ramp }); }); await S.wait(420); u.bare = false;
  },
};
