// スキル画面の構成。1職業の全スキルを、1画面に収める。区画と札の位置、前提となるスキルを結ぶ線を定義する。画面は tree.js
import { SKILLS, PATHS, TIERS, skillsOf } from './data.js';
import { fusesOf } from './skills.js';

/**
 * 系統の10種の位置。[列, 段]。並びは PATHS の ids と同じ。列は 0〜1 で、.5 は中央。
 * どのスキルも前提より下の段に置き、同じ階級は同じ帯に揃える。線は、交差せず、ほかの札の裏も通らない
 */
const SEAT = [[.5, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0, 3], [1, 4], [0, 4], [1, 5], [.5, 6]];
/** 系統の段の高さの比率。階級が上がるほど札が大きくなるため、下の段を高くする */
const STEPS = [.95, .95, .97, .97, 1, 1.03, 1.13];
/** 階級の帯。段の数は、初級から順に 2、2、1、1、1 */
export const BANDS = [2, 2, 1, 1, 1].map((span, i, l) => { const from = l.slice(0, i).reduce((a, b) => a + b, 0); return { ...TIERS[i + 1], tier: i + 1, from, span }; });
const TOTAL = STEPS.reduce((a, b) => a + b, 0), upTo = (n) => STEPS.slice(0, n).reduce((a, b) => a + b, 0) / TOTAL;
/** 帯の上端と高さ（系統の区画に対する割合） */
export const bandAt = (b) => [upTo(b.from), upTo(b.from + b.span) - upTo(b.from)];

/** 寸法（px）。区画の幅と、階級ごとの札の幅と高さ。0 は共通と後衛、art は合体技 */
export const ZONE = 296, CARD = { 1: [140, 82], 2: [140, 82], 3: [140, 86], 4: [206, 94], 5: [286, 104], art: [282, 90] };
/** 札の寸法 */
export const sizeOf = (id) => { const s = SKILLS[id]; return s.fuse ? CARD.art : s.path < 0 ? CARD[1] : CARD[s.tier]; };

const cache = {};
/**
 * 職業の区画の一覧。系統の3つは縦長で左側に、共通、後衛、合体技は右側に縦に並べる
 *   key、name、color  区画の名前と基調色。grow は高さの比率（段の数）
 *   cards  札の一覧 { id, x, y }。x は区画の左端からの px、y は区画の高さに対する割合で、いずれも札の中心
 *   links  結ぶ線 { from, to, need }
 */
export function zonesOf(job) {
  if (cache[job]) return cache[job]; const all = skillsOf(job), of = (path) => all.filter((id) => SKILLS[id].path === path);
  const col = (x, w) => (x === .5 ? ZONE / 2 : x ? ZONE - 4 - w / 2 : 4 + w / 2);
  const zone = (key, name, color, grow, cards) => ({ key, name, color, grow, cards, links: cards.flatMap((k) => Object.entries(SKILLS[k.id].req || {}).map(([from, need]) => ({ from, to: k.id, need }))) });
  const pair = (ids) => ids.map((id, n) => ({ id, x: col(n % 2, sizeOf(id)[0]), y: ((n >> 1) + .5) / 2 }));
  return (cache[job] = [
    ...PATHS[job].map((p, i) => zone(`p${i}`, p.name, p.color, 7, p.ids.map((id, n) => ({ id, x: col(SEAT[n][0], sizeOf(id)[0]), y: (upTo(SEAT[n][1]) + upTo(SEAT[n][1] + 1)) / 2 })))),
    zone('base', '共通', '#8fd0c0', 2, pair(of(-1))),
    zone('rear', '後衛', '#8ab4f0', 2, pair(of(-2))),
    zone('fuse', '合体技', '#ffcf58', 3, fusesOf(job).map((id, n, l) => ({ id, x: ZONE / 2, y: (n + .5) / l.length }))),
  ]);
}
/** スキルを掲載している区画の番号 */
export const zoneOf = (job, id) => zonesOf(job).findIndex((z) => z.cards.some((k) => k.id === id));
/** 列の中心。線は、札の中心ではなく列の中心を通り、大きな札へも真っすぐに入る */
const LANE = [4 + CARD[1][0] / 2, ZONE - 4 - CARD[1][0] / 2];
/** 線の経路。縦、横、縦の順に、直線だけで結ぶ。横は区画の幅を 100、縦は区画の高さを 100 とする座標 */
export function wire(zone, l) {
  const at = (id) => zone.cards.find((x) => x.id === id), a = at(l.from), b = at(l.to), n = (v) => +v.toFixed(2), px = (v) => n(v / ZONE * 100), lane = (v) => LANE.reduce((p, q) => (Math.abs(q - v) < Math.abs(p - v) ? q : p));
  // 出る位置は、中央の札では中心、ほかの札では列の中心。通常より広い札へは、前提の札から真下に入る
  const x = a.x === ZONE / 2 ? a.x : lane(a.x), X = sizeOf(b.id)[0] > CARD[1][0] ? x : b.x; if (Math.abs(x - X) < 1) return `M${px(x)} ${n(a.y * 100)}V${n(b.y * 100)}`;
  // 曲がる位置は、前提の札のすぐ下の段の境目。2つの前提を持つ札へは、線が重ならないよう、左右にずらして入る
  const row = SEAT.map((s) => s[1]), i = zone.cards.indexOf(a), turn = upTo(row[i] + 1) * 100, both = zone.links.filter((o) => o.to === l.to).length > 1 ? Math.sign(x - X) * 16 : 0;
  return `M${px(x)} ${n(a.y * 100)}V${n(turn)}H${px(X + both)}V${n(b.y * 100)}`;
}
