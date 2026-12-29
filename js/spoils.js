// 勝利後の画面。経験値、所持金、獲得品と、メンバーの成長を表示する
import { h, plate, sec, bar, open, close, burst } from './ui.js';
import { se } from './sound.js';
import { slot, gearSlot, itemSlot } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, ITEMS, MATERIALS } from './data.js';
import { derive, expToNext, MAX_LEVEL } from './chars.js';
import { gearName, gearColor } from './items.js';
import { isFine, lootCard, stars } from './panels.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** ms の間、毎フレーム fn(0〜1) を呼ぶ。動きを抑える設定では、最後の値だけを渡す。el が画面から外れた時点で止まる */
function run(el, ms, delay, fn) {
  if (still()) return fn(1); const t0 = performance.now() + delay; fn(0);
  const step = () => { if (!el.isConnected) return; const k = Math.max(0, Math.min(1, (performance.now() - t0) / ms)); fn(1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const count = (n, delay) => { const e = h('b', { text: '0' }); run(e, 700, delay, (k) => { e.textContent = Math.round(n * k).toLocaleString('en-US'); }); return e; };

/** 獲得した経験値。was は戦闘前のレベルと経験値 */
const gained = (c, was) => { let n = c.exp - was.exp; for (let l = was.lv; l < c.lv; l++) n += expToNext(l); return Math.max(0, n); };
/** メンバー1人の成長。経験値の帯を戦闘前の値から伸ばし、レベルが上がった時点で知らせる。onup は、その際に一度だけ呼ばれる */
function growth(c, was, delay, onup) {
  const total = gained(c, was), up = c.lv - was.lv, lv = h('b'), line = bar(0, 1, 'exp'), fill = line.querySelector('i'), rest = h('small'), a = up && derive({ ...c, lv: was.lv }), b = up && derive(c);
  const gains = up ? h('div', { class: 'gains' }, [['HP', b.hp - a.hp], ['TP', b.tp - a.tp], ['SP', up]].filter(([, n]) => n > 0).map(([k, n]) => h('span', null, k, h('b', { text: `+${n}` })))) : null;
  const e = h('div', { class: `grow1 ${c.hp > 0 ? '' : 'ko'}` }, h('div', { class: 'face' }, slot(charFace(c, 4, c.hp > 0 ? 'win' : 'down'), { z: 4, color: '#6f8a62' }), h('span', { class: 'job', text: JOBS[c.job].name })),
    h('div', { class: 'grow' }, h('div', { class: 'nm' }, h('span', { text: c.name }), h('span', { class: 'lv' }, 'Lv', lv)), h('div', { class: 'row sp got' }, h('span', { class: 'sub', text: c.hp > 0 ? '経験値' : '戦闘不能' }), h('span', { class: 'gold', text: total ? `+${total.toLocaleString('en-US')}` : '－' })), line, gains || h('div', { class: 'gains' }, rest)), up > 0 && h('div', { class: 'rise', text: 'レベル上昇' }));
  let shown = was.lv;
  run(e, 900 + Math.min(3, up) * 350, delay, (k) => {
    let l = was.lv, x = was.exp + total * k; while (l < c.lv && x >= expToNext(l) - 1e-6) { x -= expToNext(l); l++; }
    const top = l >= MAX_LEVEL; lv.textContent = l; fill.style.width = `${top ? 100 : Math.min(100, x / expToNext(l) * 100)}%`; rest.textContent = top ? 'レベルは上限に達しています。' : `次のレベルまで ${Math.max(0, Math.round(expToNext(l) - x))}`;
    if (l > shown) { shown = l; if (!e.classList.contains('up')) { e.classList.add('up'); if (e.isConnected) { burst(e, 22); onup(); } } }
  });
  return e;
}
/** 獲得品1種。i は登場の順番 */
const piece = (pic, name, i, color) => h('div', { class: 'piece', style: `--d:${260 + i * 70}ms` }, pic, h('span', { style: color ? `color:${color}` : '' }, name));

/** 結果を表示し、確認を待つ。r は battleRewards の結果 */
export function showSpoils(P, r) {
  return new Promise((ok) => {
    const end = () => { close(); ok(); }, mats = Object.entries(r.mats), bag = Object.entries(r.bag || {}), fine = r.gear.filter(isFine).sort((a, b) => !!b.effect - !!a.effect || b.rarity - a.rarity), plain = r.gear.filter((it) => !isFine(it));
    let rung = false; const ring = () => { if (!rung) { rung = true; se('levelup'); } };
    const z = r.gear.length + bag.length + mats.length <= 5 && !fine.length ? 4 : 3;
    const all = [...plain.map((it) => [gearSlot(it, z), [gearName(it), stars(it, true)], gearColor(it)]), ...bag.map(([k, n]) => [itemSlot(k, { z, count: n }), ITEMS[k].name]), ...mats.map(([k, n]) => [slot(k, { z, color: '#a08850', count: n }), MATERIALS[k].name])];
    const kinds = all.length + fine.length, tally = (id, name, n, d) => h('div', { class: 'tally' }, slot(id, { z: 3, color: id === 'm_exp' ? '#3f78c4' : '#b88a34' }), h('div', { class: 'grow' }, h('div', { class: 'sub', text: name }), h('div', { class: 'v' }, count(n, d), id === 'm_gold' && h('small', { text: 'G' }))));
    const notes = [r.ups.length > 0 && 'SPを獲得しました。メニューの「スキル」で習得できます。', r.sold > 0 && `所持数が上限に達しているため、価値の低い装備${r.sold}点を自動で売却しました。`].filter(Boolean);
    open(h('div', { class: 'spoils' }, h('div', { class: 'rays', 'aria-hidden': 'true' }), h('h2', { class: 'won' }, h('span', { text: '勝利' })),
      h('div', { class: 'haul' },
        h('div', { class: 'split' }, h('div', { class: 'pane' }, sec('報酬'), tally('m_exp', '経験値', r.exp, 150), tally('m_gold', '所持金', r.gold, 300)),
          h('div', { class: 'pane' }, sec('獲得品', kinds ? `${kinds}種` : ''), all.length ? h('div', { class: `pieces scroll ${z > 3 ? 'big' : ''}` }, all.map(([pic, name, color], i) => piece(pic, name, i, color))) : h('p', { class: 'sub', style: 'padding:8px 12px', text: fine.length ? '良質な装備を獲得しました。' : '今回の戦闘では、獲得品はありませんでした。' }))),
        fine.length > 0 && h('div', { class: 'fine scroll', style: `grid-template-columns:repeat(${Math.min(3, fine.length)},minmax(0,1fr))` }, fine.map((it, i) => lootCard(it, i + 2))),
        h('div', { class: 'row', style: 'gap:20px;flex:none' }, h('div', { class: 'grow' }, notes.map((t) => h('p', { class: 'sub', text: t }))), plate('確認', end, { icon: 'm_ok', c: '#4fa060', kind: 'slim', style: 'width:260px', first: true }))),
      h('div', { class: 'grown' }, P.map((c, i) => growth(c, r.was[i], 450 + i * 90, ring)))), { back: end });
    se('tally', { delay: .1 });
  });
}
