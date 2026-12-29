// ショップの「掘り出し物」。宿泊で日が替わるたびに入れ替わる品と、購入後に性能が決まる未鑑定品を扱う
import { GEAR } from './data.js';
import { rollGear, gearPrice, rankOdds, inUse } from './items.js';
import { nextUid, jobsOf, discover, STASH_MAX } from './state.js';

/** 並べる品の条件。先頭は、固有効果の付いた「本日の目玉」 */
const STOCK = [{ minRarity: 2, unique: 1 }, { minRarity: 3, unique: .05 }, { minRarity: 3, unique: .05 }, { minRarity: 2, unique: .03 }, { minRarity: 2, unique: .03 }, { minRarity: 2, unique: .03 }];
/** 序盤の品の価格の下限と、素材の順番に応じた割増（1番目は3倍、10番目は1.5倍）。各階の収入で、数点を購入できる程度とする */
const FLOOR = 800, dear = (d) => Math.max(d.price, FLOOR) * (3 - (d.rank - 1) / 6);
/** 上位2桁までの、切りのよい金額にする */
const neat = (n) => { const u = 10 ** Math.max(1, Math.floor(Math.log10(n)) - 1); return Math.round(n / u) * u; };
export const stallPrice = (it) => neat(gearPrice(it) / GEAR[it.base].price * dear(GEAR[it.base]));

/** 本日の品。日が替わっている場合は、到達した階に応じた品に入れ替える */
export function stall(g, rng) {
  if (g.market?.day !== g.day) {
    const roll = (o) => { let it; for (let k = 0; k < 30; k++) { it = rollGear(rng, 0, { level: g.depth, luck: 40, jobs: jobsOf(g), ...o }); if (o.unique < 1 || it.effect) break; } return it; };
    g.market = { day: g.day, list: STOCK.map((o) => ({ ...roll(o), uid: nextUid(g) })) };
  }
  return g.market.list;
}
export function buyStall(g, uid) {
  const l = g.market.list, i = l.findIndex((x) => x.uid === uid), p = i < 0 ? Infinity : stallPrice(l[i]); if (g.gold < p || g.gear.length >= STASH_MAX) return null;
  g.gold -= p; const [it] = l.splice(i, 1); g.gear.push(it); discover(g, it); return it;
}

/** 未鑑定品の価格。到達した階で出現する品の、部位ごとの平均の6割とする */
export function mysteryPrice(g, slot) {
  const l = Object.values(GEAR).filter((d) => d.slot === slot && inUse(d)); let sum = 0, all = 0;
  for (const [rank, w] of rankOdds(g.depth)) { const k = l.filter((d) => d.rank === rank); if (!k.length) continue; sum += w * k.reduce((a, d) => a + dear(d), 0) / k.length; all += w; }
  return neat(sum / all * .6);
}
/** 未鑑定品を購入する。レア度は「良」以上で、固有効果が付く場合もある */
export function buyMystery(g, slot, rng) {
  const p = mysteryPrice(g, slot); if (g.gold < p || g.gear.length >= STASH_MAX) return null;
  g.gold -= p; const it = rollGear(rng, nextUid(g), { level: g.depth, minRarity: 1, luck: 80, unique: .06, jobs: jobsOf(g), slot }); g.gear.push(it); discover(g, it); return it;
}
