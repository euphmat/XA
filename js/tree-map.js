// スキル画面の構成。系統ごとの頁と、頁の中の札の位置、前提となるスキルを結ぶ線を定義する。画面は tree.js
import { SKILLS, PATHS, TIERS, skillsOf } from './data.js';
import { fusesOf } from './skills.js';

/** 系統の10種の位置。[列, 段]。並びは PATHS の ids と同じで、前提を結ぶ線が交差しない配置とする */
const SEAT = [[1, 0], [0, 0], [2, 0], [1, 1], [2, 1], [0, 1], [1.5, 2], [0, 2], [1.5, 3], [.75, 4]];
/**
 * 職業の頁の一覧。1頁の札は10枚以下とし、縦の移動がなくても全体を閲覧できるようにする
 *   key、name、color  頁の名前と基調色。cols は列の数
 *   rows   段の見出し [名称, 補足]
 *   cards  札の一覧 { id, x, y, part }。part は、合体技の条件となるスキル
 *   links  結ぶ線 { from, to, need }
 */
const cache = {};
export function pagesOf(job) {
  if (cache[job]) return cache[job]; const all = skillsOf(job), tiers = Object.values(TIERS).map((t) => [t.name, `Lv${t.lv}`]), common = all.filter((id) => SKILLS[id].path === -1), rear = all.filter((id) => SKILLS[id].path === -2), arts = fusesOf(job);
  const links = (cards) => cards.flatMap((k) => Object.entries(SKILLS[k.id].req || {}).filter(([from]) => cards.some((x) => x.id === from)).map(([from, need]) => ({ from, to: k.id, need })));
  const page = (key, name, color, cols, rows, cards, more) => ({ key, name, color, cols, rows, cards, links: more || links(cards) });
  return (cache[job] = [
    ...PATHS[job].map((p, i) => page(`p${i}`, p.name, p.color, 3, tiers, p.ids.map((id, n) => ({ id, x: SEAT[n][0], y: SEAT[n][1] })))),
    page('base', '共通・後衛', '#8fd0c0', 2, [['共通', '初級'], ['共通', '中級'], ['後衛', ''], ['後衛', '']], [...common, ...rear].map((id, n) => ({ id, x: n % 2, y: n >> 1 }))),
    page('fuse', '合体技', '#ffcf58', 2, arts.map(() => ['', '']), arts.flatMap((id, y) => [...SKILLS[id].fuse.map((k, n) => ({ id: k, x: 0, y: y + (n ? .22 : -.22), part: true })), { id, x: 1, y }]), arts.flatMap((id) => SKILLS[id].fuse.map((k) => ({ from: k, to: id, need: SKILLS[k].max })))),
  ]);
}
/** スキルを掲載している頁の番号 */
export const pageOf = (job, id) => pagesOf(job).findIndex((p) => p.cards.some((k) => k.id === id && !k.part));
/** 線の経路。縦、横、縦の順に、直線だけで結ぶ。座標は百分率 */
export function wire(page, l) {
  const at = (id) => { const k = page.cards.find((x) => x.id === id); return [(k.x + .5) / page.cols * 100, (k.y + .5) / page.rows.length * 100]; }, [x, y] = at(l.from), [X, Y] = at(l.to), n = (v) => +v.toFixed(2);
  if (page.key === 'fuse') return `M${n(x)} ${n(y)}H${n((x + X) / 2)}V${n(Y)}H${n(X)}`;
  const turn = Y - 50 / page.rows.length; return y === Y ? `M${n(x)} ${n(y)}H${n(X)}` : `M${n(x)} ${n(y)}V${n(turn)}H${n(X)}V${n(Y)}`;
}
