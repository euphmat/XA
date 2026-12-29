// 戦闘の選択画面（行動、スキル、アイテム、対象）と、勝利後の結果の表示
import { app } from './app.js';
import { h, plate, key, hover, open, close, bar, enter, deny } from './ui.js';
import { se, orElse } from './sound.js';
import { icon, slot, elem, itemSlot, skillSlot, skillTint, gearSlot, weaponIcon, ITEM_TINT } from './icons.js';
import { foeFace, charFace } from './faces.js';
import { alive, fleeRate } from './battle.js';
import { ITEMS, MATERIALS } from './data.js';
import { usableSkills, costOf, expToNext } from './chars.js';
import { skillOf } from './powers.js';
import { allyPlate, lootCard, isFine, stars } from './panels.js';
import { gearName, gearColor } from './items.js';
import { gearNotes } from './skill-text.js';

const TINT = { attack: '#c84c3c', skill: '#4c78d0', guard: '#3f9c94', item: '#d0963c', flee: '#6f8a78', again: '#a87c2c' };
const cost = (n) => h('span', { class: 'row', style: 'gap:5px;font-size:21px' }, icon('s_tp'), String(n));

/** 討伐したことのある敵だけ、属性の相性を表示する */
const known = (f) => (app.g.kills[f.id] || 0) > 0;
export function affinity(f) {
  if (!known(f)) return h('span', { class: 'chip none', text: '属性は不明' });
  const w = Object.entries(f.e.mod), chip = (l, t, c) => l.length > 0 && h('span', { class: `chip ${c}` }, l.map(([k]) => elem(k)), t), a = [chip(w.filter(([, v]) => v > 1), '弱点', ''), chip(w.filter(([, v]) => v < 1), '耐性', 'res')].filter(Boolean);
  return a.length ? a : h('span', { class: 'chip none', text: '弱点なし' });
}

/**
 * 行動の入力。ask(味方1人) は、決定した行動を返す。
 * place(u) は、味方または敵の表示位置（320×180 の座標。x, y は足元の左端、w, t は幅と高さ）を返す。
 * onturn(i) は、入力の開始時に味方の番号、終了時に -1 を渡して呼ばれる。onpoint(u) は、対象の選択位置が替わった際に呼ばれる（選択の終了時は null）。tell(内容) は、説明欄に表示する。
 */
export function commands({ B, box, place, onturn, onpoint, tell }) {
  const g = app.g, aim = h('div', { class: 'aim', style: 'display:none' });
  let repeat = null;
  const foes = () => B.foes.filter(alive);

  function point(u) {
    onpoint(u); aim.style.display = u ? '' : 'none'; if (!u) return; const p = place(u);
    aim.style.cssText = `left:${p.x * 4 - 10}px;top:${(p.y - p.t) * 4 - 6}px;width:${p.w * 4 + 20}px;height:${p.t * 4 + 14}px`;
  }
  const weakTo = (el) => el && foes().some((f) => known(f) && f.e.mod[el] > 1);

  /** 一覧と説明欄を、敵の状況に重ねて開く。cols は横に並べる数 */
  function panel(title, pic, list, info, { extra = [], cols = 2 } = {}) {
    const back = () => { point(null); close(); };
    open(h('div', { class: 'cw' }, extra, h('div', { class: 'sidebox over' }, h('div', { class: 'who' }, pic, title, h('span', { class: 'r row', style: 'margin-left:auto;gap:8px;font-size:16px' }, key('Esc', 'B'), '戻る')), enter(h('div', { class: 'lot scroll', style: `--cols:${cols}` }, list)), info && h('div', { class: 'note' }, info))), { back });
  }
  function target(ok) {
    if (foes().length === 1) return ok(foes()[0].i);
    const pick = (f) => { point(null); close(); ok(f.i); }, info = h('div', { class: 'row wrap', style: 'gap:6px 10px' });
    const spots = foes().map((f) => { const p = place(f); return h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-label': f.name, style: `left:${p.x * 4}px;top:${(p.y - p.t) * 4}px;width:${p.w * 4}px;height:${p.t * 4}px`, onpointerenter: hover(() => { point(f); se('move'); }), onclick: () => orElse('ok', () => pick(f)) }); });
    panel('対象の選択', icon('s_cut'), foes().map((f) => plate(f.name, () => pick(f), { icon: slot(foeFace(f.id), { color: '#c8503c' }), c: '#a8443c', sub: h('span', { style: 'display:block;padding:3px 0 2px' }, bar(f.hp, f.max, 'foe')), onsee: () => { point(f); info.replaceChildren(...[h('span', { text: f.name }), affinity(f)].flat()); }, first: f.i === (g.last.aim ?? -1) })), info, { extra: spots, cols: 2 });
  }
  function ally(name, pic, ok, pick) {
    const first = B.allies.find(ok);
    panel(name, pic, B.allies.map((a) => allyPlate(a.ref, () => { point(null); close(); pick(a.i); }, { first: a === first, off: ok(a) ? false : '対象にできません。', onsee: () => point(a) })), null);
  }

  const skill = (a, x) => (x.type === 'skill' ? skillOf(a.d, x.id) : null);
  /** スキル s を、a が現在使用できない場合は、その理由を返す */
  const lack = (a, s, cost) => (a.ref.tp < cost ? 'TPが不足しています。' : (s.release || s.type === 'command') && !B.spirits.some((z) => z.owner === a) ? '召喚獣がいません。' : false);
  /** 直前の行動 x を、a が現在も取れない場合は、その理由を返す */
  function blocked(a, x) {
    const c = a.ref, s = skill(a, x), t = B.allies[x.target], fits = (dead) => !!t && alive(t) !== dead;
    if (x.type === 'skill') return !usableSkills(c, a.d).includes(x.id) ? '習得していないスキルです。' : lack(a, s, costOf(c, x.id, a.d)) || ((s.target === 'ally' || s.target === 'dead') && (!fits(s.target === 'dead') || (s.other && t.ref === c) || (s.type === 'again' && t.sped)) ? '対象にできません。' : false);
    if (x.type === 'item') { const it = ITEMS[x.id]; return !(g.bag[x.id] > 0) ? 'アイテムが残っていません。' : it.escape && !B.canFlee ? 'この戦闘からは逃走できません。' : ['ally', 'dead'].includes(it.target) && !fits(!!it.revive) ? '対象にできません。' : false; }
    return false;
  }
  /** 直前の行動の説明。対象の敵が倒れている場合は、別の敵へ向ける */
  function recall(a, x) {
    const s = skill(a, x), one = x.type === 'attack' || (s || ITEMS[x.id])?.target === 'foe', foe = one && (B.foes[x.target] && alive(B.foes[x.target]) ? B.foes[x.target] : foes()[0]), u = foe || (x.target !== undefined && B.allies[x.target]);
    return { cmd: foe ? { ...x, target: foe.i } : x, text: `${{ attack: '攻撃', guard: '防御' }[x.type] || s?.name || ITEMS[x.id].name}${u ? `（${u.name}）` : ''}` };
  }

  const ask = (a) => new Promise((done) => {
    const c = a.ref, finish = (x) => { repeat = null; point(null); box.replaceChildren(); onturn(-1); done(x); };
    const set = (x, layers = 0) => { if (layers) close(layers); if (x.target !== undefined && (x.type === 'attack' || (skill(a, x) || ITEMS[x.id])?.target === 'foe')) g.last.aim = x.target; (g.last.cmds ||= {})[c.id] = x; finish(x); };
    const stock = Object.keys(ITEMS).filter((id) => !ITEMS[id].field && g.bag[id] > 0), able = usableSkills(c, a.d);

    const skills = () => {
      const info = h('div', { class: 'row', style: 'gap:12px' });
      const pick = (id, s) => { if (s.target === 'foe') target((t) => set({ type: 'skill', id, target: t }, 1)); else if (s.target === 'ally' || s.target === 'dead') ally(`${s.name}の対象`, icon(id, 1), (u) => (s.target === 'dead') === (u.ref.hp <= 0) && !(s.other && u === a) && !(s.type === 'again' && u.sped), (t) => set({ type: 'skill', id, target: t }, 1)); else set({ type: 'skill', id }, 1); };
      panel(`${c.name}のスキル`, icon('m_spell', 1), able.map((id) => { const s = skillOf(a.d, id), n = costOf(c, id, a.d), weak = weakTo(s.elem) && h('span', { class: 'chip', text: '弱点' }); return plate([s.name, s.gear.length > 0 && h('i', { class: 'gem star', title: '固有効果あり' })], () => pick(id, s), { kind: 'slim', sub: weak, icon: skillSlot(id, s), c: skillTint(s), right: cost(n), off: lack(a, s, n), onsee: () => info.replaceChildren(...[s.elem && elem(s.elem), h('div', null, h('div', { text: s.desc }), gearNotes(c, a.d, id).map((x) => h('div', { class: 'uniq-note', text: `固有効果「${x.name}」：${x.text}` })))].filter(Boolean)) }); }), info, { cols: 3 });
    };
    const items = () => {
      const info = h('div', { class: 'row', style: 'gap:12px' });
      const pick = (id) => { const it = ITEMS[id], put = (t) => set({ type: 'item', id, target: t }, 1); if (it.target === 'foe') target(put); else if (it.target === 'ally' || it.target === 'dead') ally(`${it.name}の対象`, icon(id, 1), (u) => !!it.revive === (u.ref.hp <= 0), put); else set({ type: 'item', id }, 1); };
      panel('アイテム', icon('m_bag', 1), stock.map((id) => { const it = ITEMS[id]; return plate(it.name, () => pick(id), { icon: itemSlot(id), c: ITEM_TINT[id], right: h('b', { class: 'many' }, '×', h('span', { text: g.bag[id] })), kind: 'slim', sub: weakTo(it.elem) && h('span', { class: 'chip', text: '弱点' }), off: it.escape && !B.canFlee ? 'この戦闘からは逃走できません。' : false, onsee: () => info.replaceChildren(...[it.elem && elem(it.elem), h('div', { text: it.desc })].filter(Boolean)) }); }), info, { cols: stock.length > 12 ? 3 : 2 });
    };

    const last = g.last.cmds?.[c.id], again = last && { ...recall(a, last), off: blocked(a, last) }, rate = Math.round(fleeRate(B) * 100), see = (t) => () => tell(t);
    const list = [
      plate('攻撃', () => target((t) => set({ type: 'attack', target: t })), { icon: weaponIcon(c), c: TINT.attack, first: true, k: 'attack', onsee: see('武器で敵1体を攻撃します。') }),
      plate('スキル', skills, { icon: 'm_spell', c: TINT.skill, k: 'skill', off: able.length ? false : '使用できるスキルを習得していません。', onsee: see('TPを消費して、習得した技を使用します。') }),
      plate('防御', () => set({ type: 'guard' }), { icon: 'm_guard', c: TINT.guard, k: 'guard', onsee: see('次に自分の番が来るまで、受けるダメージを半減します。') }),
      plate('アイテム', items, { icon: 'm_bag', c: TINT.item, k: 'item', off: stock.length ? false : '使用できるアイテムを所持していません。', onsee: see('回復などのアイテムを使用します。') }),
      plate('逃走', () => finish({ type: 'flee' }), { icon: 'm_flee', c: TINT.flee, k: 'flee', off: B.canFlee ? false : 'この戦闘からは逃走できません。', onsee: see(`メンバー全員で離脱を試みます。成功率は${rate}%です。`) }),
      again && plate(['前回と同じ', key('R', 'Y')], () => set(again.cmd), { icon: 'm_again', c: TINT.again, k: 'again', off: again.off, onsee: see(`直前と同じ行動を取ります。${again.text}`) }),
    ].filter(Boolean);
    onturn(a.i); box.replaceChildren(h('div', { class: 'cmds' }, h('div', { class: 'who' }, icon(weaponIcon(c), 1), `${c.name}の行動`), enter(h('div', { class: 'list', style: 'gap:4px' }, list)))); list[0].focus({ preventScroll: true });
    repeat = again ? () => (again.off ? deny(again.off) : orElse('ok', () => set(again.cmd))) : null;
  });
  return {
    aim, ask,
    /** 「前回と同じ」の操作。処理した場合は true を返す */
    keys: (e) => { if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat && repeat) { repeat(); return true; } return false; },
  };
}

/** 勝利後の結果を表示し、確認を待つ */
export function showResult(P, r) {
  return new Promise((ok) => {
    const end = () => { close(); ok(); }, count = (n) => { const e = h('b', { text: n }), t0 = performance.now(), run = () => { const k = Math.min(1, (performance.now() - t0) / 600); e.textContent = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(run); }; if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(run); return e; };
    const mats = Object.entries(r.mats), bag = Object.entries(r.bag || {}), plain = r.gear.filter((it) => !isFine(it)), fine = r.gear.filter(isFine).sort((a, b) => !!b.effect - !!a.effect || b.rarity - a.rarity);
    const grown = P.map((c) => { const up = r.ups.some((u) => u.c === c); return h('div', null, slot(charFace(c, 3, c.hp > 0 ? 'win' : 'down'), { color: up ? '#f2c65c' : '#4f8a74' }), h('div', null, h('div', { style: 'font-size:22px;line-height:1.4' }, fine.length ? null : `${c.name}　`, up && fine.length ? h('span', { class: 'up', title: 'レベル上昇', text: `Lv${c.lv} ▲` }) : `Lv${c.lv}`), h('div', { class: 'row', style: 'gap:10px' }, h('div', { class: 'grow' }, bar(c.exp, expToNext(c.lv), 'exp')), up && !fine.length && h('span', { class: 'up', text: 'レベル上昇' })))); });
    const body = h('div', { class: 'scroll list', style: 'gap:8px' },
      h('div', { class: 'prize' }, h('div', null, icon('m_exp'), '経験値', count(r.exp)), h('div', null, icon('m_gold'), '所持金', h('span', { class: 'gold', style: 'margin-left:auto' }, count(r.gold), 'G'))), h('div', { class: fine.length ? 'grown row4' : 'grown' }, grown),
      mats.length || plain.length || bag.length ? h('div', { class: 'stuff' }, mats.map(([k, n]) => h('div', null, slot(k, { color: '#a08850', count: n }), MATERIALS[k].name)), bag.map(([k, n]) => h('div', { class: ITEMS[k].price ? '' : 'gold' }, itemSlot(k, { count: n }), ITEMS[k].name)), plain.map((it) => h('div', { style: `color:${gearColor(it)}` }, gearSlot(it), h('span', { class: 'grow', text: gearName(it) }), stars(it, true)))) : null,
      fine.length ? h('div', { style: `display:grid;gap:10px;grid-template-columns:repeat(${Math.min(3, fine.length)},minmax(0,1fr))` }, fine.map(lootCard)) : null, r.sold ? h('p', { class: 'sub', text: `所持数が上限に達しているため、価値の低い装備${r.sold}点を自動で売却しました。` }) : null, r.ups.length ? h('p', { class: 'sub', text: 'SPを獲得しました。メニューの「スキル」で習得できます。' }) : null);
    const layer = open(h('div', { class: 'win', style: `left:${fine.length > 2 ? 30 : 150}px;width:${fine.length > 2 ? 1220 : 980}px;top:44%;translate:0 -50%;max-height:1100px;gap:14px` }, h('h2', { class: 'cap', style: 'font-size:34px;justify-content:center' }, icon('s_sp'), '戦闘に勝利しました', icon('s_sp')), body, plate('確認', end, { icon: 'm_ok', c: '#4fa060', kind: 'slim', style: 'width:260px;align-self:center', first: true })), { back: end });
    // 勝利の旋律に続けて、レベルの上昇を知らせる。先に画面を閉じた場合は鳴らさない
    const later = (ms, name) => setTimeout(() => { if (layer.isConnected) se(name); }, ms);
    se('tally', { delay: .1 }); if (r.ups.length) later(1300, 'levelup');
  });
}
