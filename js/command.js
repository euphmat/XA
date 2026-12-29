// 戦闘の選択画面（行動、交代、ブースト、スキル、アイテム、対象）
import { app } from './app.js';
import { h, plate, key, hover, open, close, bar, enter, deny } from './ui.js';
import { se, orElse } from './sound.js';
import { icon, slot, elem, itemSlot, skillSlot, skillTint, weaponIcon, ITEM_TINT } from './icons.js';
import { charFace, foeFace } from './faces.js';
import { alive, fleeRate, trade, mateOf } from './battle.js';
import { ITEMS, SKILLS } from './data.js';
import { BP, PARTY_MAX, isFront } from './rules.js';
import { usableSkills, costOf } from './chars.js';
import { skillOf } from './powers.js';
import { allyPlate, pips, seating } from './panels.js';
import { boostText, gearNotes, apexText } from './skill-text.js';
import { mastered } from './rite.js';

const TINT = { attack: '#c84c3c', skill: '#4c78d0', guard: '#3f9c94', item: '#d0963c', flee: '#6f8a78', again: '#a87c2c', swap: '#2f8f86' };
/** ブーストを1段階上げるごとの効果音。段階が上がるほど、高く、重くなる */
const CHARGE = ['boost1', 'boost2', 'boost3'];
const cost = (n) => h('span', { class: 'row', style: 'gap:5px;font-size:21px' }, icon('s_tp'), String(n));

/** 相性が判明しているか。討伐したことのある敵はすべて、それ以外の敵は、命中させた属性だけが判明する */
export const known = (f, el) => (app.g.kills[f.id] || 0) > 0 || !!app.g.tried?.[f.id]?.includes(el);
/** 敵に命中させた属性を記録する */
export function learn(id, el) { const l = (app.g.tried ||= {})[id] ||= []; if (!l.includes(el)) l.push(el); }
/** 判明している耐性の属性 */
export const resists = (f) => Object.entries(f.e.mod).filter(([k, v]) => v < 1 && known(f, k)).map(([k]) => k);
/** 弱点と耐性。未判明の弱点は、数だけを「？」で示す */
function affinity(f) {
  const w = Object.entries(f.e.mod), veil = () => { const e = icon('s_unknown'); e.removeAttribute('aria-hidden'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', '未判明の弱点'); e.title = '未判明の弱点'; return e; };
  const chip = (l, t, c) => l.length > 0 && h('span', { class: `chip ${c}` }, h('span', { class: 'lbl', text: t }), l), a = [chip(w.filter(([, v]) => v > 1).map(([k]) => (known(f, k) ? elem(k) : veil())), '弱点', 'weak'), chip(resists(f).map((k) => elem(k)), '耐性', 'res')].filter(Boolean);
  return a.length ? a : h('span', { class: 'chip none', text: '弱点なし' });
}

/**
 * 行動の入力。ask(味方1人) は、決定した行動を返す。真後ろの後衛と交代した場合は、交代後の味方の行動になる。
 * place(u) は、味方または敵の表示位置（320×180 の座標。x, y は足元の左端、w, t は幅と高さ）を返す。
 * onturn(i) は、入力の開始時に味方の番号、終了時に -1 を渡して呼ばれる。onpoint(u) は、対象の選択位置が替わった際に呼ばれる（選択の終了時は null）。tell(内容) は、説明欄に表示する。
 * onkeen(el) は、選択中の行動の属性が変わった際に呼ばれる（属性のない行動では null）。敵の足元で、該当する弱点を光らせる。
 * near は、操作中の味方のそばに置く表示。残りのBPと、あと何回ブーストできるかを示す。follow() を毎コマ呼び出すと、味方の動きに追従する。
 * onboost(i, n) は、消費するBPの数が変わった際に、ontrade(退いた味方, 前に出た味方) は、交代した際に呼ばれる。
 */
export function commands({ B, box, place, onturn, onpoint, onkeen, onboost, ontrade, tell }) {
  const g = app.g, aim = h('div', { class: 'aim', style: 'display:none' }), near = h('div', { class: 'near', style: 'display:none' });
  /** 入力中の味方の操作。{ who, raise(増減), swap(), repeat() } */
  let hot = null;
  /** ブーストの操作。スキルや対象の一覧を開いている間も受け付ける */
  const boosting = (e) => { const d = { KeyE: 1, KeyQ: -1 }[e.code]; if (!hot || !d) return false; if (!e.repeat) hot.raise(d); return true; };
  const foes = () => B.foes.filter(alive);
  const follow = () => { if (!hot || near.style.display) return; const p = place(hot.who); near.style.left = `${p.x * 4 - 26}px`; near.style.top = `${(p.y - p.t * .8) * 4}px`; };

  function point(u) {
    onpoint(u); aim.style.display = u ? '' : 'none'; if (!u) return; const p = place(u);
    aim.style.cssText = `left:${p.x * 4 - 10}px;top:${(p.y - p.t) * 4 - 6}px;width:${p.w * 4 + 20}px;height:${p.t * 4 + 14}px`;
  }
  const weakTo = (el) => el && foes().some((f) => known(f, el) && f.e.mod[el] > 1);

  /** 一覧と説明欄を、敵の状況に重ねて開く。cols は横に並べる数 */
  function panel(title, pic, list, info, { extra = [], cols = 2 } = {}) {
    const back = () => { point(null); close(); };
    open(h('div', { class: 'cw' }, extra, h('div', { class: 'sidebox over' }, h('div', { class: 'who' }, pic, title, h('span', { class: 'r row', style: 'margin-left:auto;gap:8px;font-size:16px' }, key('Esc', 'B'), '戻る')), enter(h('div', { class: 'lot scroll', style: `--cols:${cols}` }, list)), info && h('div', { class: 'note' }, info))), { back, keys: (e) => e.code === 'PadZR' || boosting(e) });
  }
  function target(ok) {
    if (foes().length === 1) return ok(foes()[0].i);
    const pick = (f) => { point(null); close(); ok(f.i); }, info = h('div', { class: 'row wrap', style: 'gap:6px 10px' });
    const spots = foes().map((f) => { const p = place(f); return h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-label': f.name, style: `left:${p.x * 4}px;top:${(p.y - p.t) * 4}px;width:${p.w * 4}px;height:${p.t * 4}px`, onpointerenter: hover(() => { point(f); se('move'); }), onclick: () => orElse('ok', () => pick(f)) }); });
    panel('対象の選択', icon('s_cut'), foes().map((f) => plate(f.name, () => pick(f), { icon: slot(foeFace(f.id), { color: '#c8503c' }), c: '#a8443c', sub: h('span', { style: 'display:block;padding:3px 0 2px' }, bar(f.hp, f.max, 'foe')), onsee: () => { point(f); info.replaceChildren(...[h('span', { text: f.name }), affinity(f)].flat()); }, first: f.i === (g.last.aim ?? -1) })), info, { extra: spots, cols: 2 });
  }
  function ally(name, pic, ok, pick) {
    const seats = Array.from({ length: PARTY_MAX }, (_, n) => B.allies.find((a) => a.slot === n)), first = seats.find((a) => a && ok(a));
    panel(name, pic, seating(seats, (a) => allyPlate(a.ref, () => { point(null); close(); pick(a.i); }, { first: a === first, off: ok(a) ? false : '対象にできません。', onsee: () => point(a) })), null, { cols: 1 });
  }

  const skill = (a, x) => (x.type === 'skill' ? skillOf(a.d, x.id) : null);
  /** スキル s を、a が現在使用できない場合は、その理由を返す */
  const lack = (a, s, cost) => (a.ref.tp < cost ? 'TPが不足しています。' : (s.release || s.type === 'command') && !B.spirits.some((z) => z.owner === a) ? '召喚獣がいません。' : false);
  /** スキル s の対象として、味方 u を選択できるか。再行動は、番のある前衛だけが対象になる */
  const fits = (a, s, u) => !!u && (s.target === 'dead') !== alive(u) && !(s.other && u === a) && !(s.type === 'again' && (u.sped || !isFront(u.slot)));
  /** 直前の行動 x を、a が現在も取れない場合は、その理由を返す */
  function blocked(a, x) {
    const c = a.ref, s = skill(a, x), t = B.allies[x.target];
    if (x.type === 'skill') return !usableSkills(c, a.d).includes(x.id) ? '習得していないスキルです。' : lack(a, s, costOf(c, x.id, a.d)) || (['ally', 'dead'].includes(s.target) && !fits(a, s, t) ? '対象にできません。' : false);
    if (x.type === 'item') { const it = ITEMS[x.id]; return !(g.bag[x.id] > 0) ? 'アイテムが残っていません。' : it.escape && !B.canFlee ? 'この戦闘からは逃走できません。' : ['ally', 'dead'].includes(it.target) && (!t || alive(t) === !!it.revive) ? '対象にできません。' : false; }
    return false;
  }
  /** 行動 x を、「前回」として選び直せるか。逃走と、現在の版に存在しないスキルやアイテムは対象外とする */
  const repeatable = (x) => !!x && (['attack', 'guard'].includes(x.type) || (x.type === 'skill' && !!SKILLS[x.id]) || (x.type === 'item' && !!ITEMS[x.id]));
  /** 直前の行動の説明。対象の敵が倒れている場合は、別の敵へ向ける */
  function recall(a, x) {
    const s = skill(a, x), one = x.type === 'attack' || (s || ITEMS[x.id])?.target === 'foe', foe = one && (B.foes[x.target] && alive(B.foes[x.target]) ? B.foes[x.target] : foes()[0]), u = foe || (x.target !== undefined && B.allies[x.target]);
    return { cmd: foe ? { ...x, target: foe.i } : x, text: `${{ attack: '攻撃', guard: '防御' }[x.type] || s?.name || ITEMS[x.id].name}${u ? `（${u.name}）` : ''}` };
  }

  /** 交代できない理由。後衛に仲間がいない場合は、選択肢を表示しないため null を返す */
  const stuck = (a) => { const m = mateOf(B, a); return !m ? null : !alive(m) ? '後衛の仲間が戦闘不能です。' : m.numb ? '後衛の仲間が麻痺で動けません。' : false; };

  const ask = (a) => new Promise((done) => turn(a, done));
  function turn(a, done) {
    let boost = 0, seen = null;
    const c = a.ref, finish = (x) => { hot = null; point(null); onkeen(null); near.style.display = 'none'; box.replaceChildren(); onturn(-1); done(x); };
    /** 行動を決定する。ブーストは、攻撃とスキルだけに適用する */
    const set = (x, layers = 0) => {
      if (layers) close(layers); if (x.target !== undefined && (x.type === 'attack' || (skill(a, x) || ITEMS[x.id])?.target === 'foe')) g.last.aim = x.target; if (repeatable(x)) (g.last.cmds ||= {})[c.id] = x;
      const use = ['attack', 'skill'].includes(x.type) ? boost : 0; if (!use && boost) onboost(a.i, 0); finish(use ? { ...x, boost: use } : x);
    };
    const stock = Object.keys(ITEMS).filter((id) => !ITEMS[id].field && g.bag[id] > 0), able = usableSkills(c, a.d);
    /** 選択中の項目の説明を表示する。ブーストの段数が変わった際は、同じ説明を更新する */
    const look = (fn, el = null) => () => { seen = fn; onkeen(el); fn(); }, see = (fn, el) => look(() => tell(fn()), el);
    /** ブーストの効果と代償。s を渡さない場合は、ブーストの対象外の行動として、その旨を示す */
    const effect = (s) => boost > 0 && h('div', { class: `boost-note lv${boost}` }, s ? [h('b', { text: `ブースト${boost}` }), boostText(s, boost), h('span', { class: 'halted', text: '次のターンはBPが増加しません。' })] : 'ブーストは、攻撃とスキルだけに適用されます。');
    const free = (text) => () => h('div', null, text, effect(null));
    /** 真価の説明。最大まで習得したスキルに表示し、3段階のブーストを選択すると、内容を示す */
    const peak = (id) => { if (!mastered(c, id)) return null; const x = apexText(id), on = boost >= BP.most; return h('div', { class: `peak-note${on ? ' on' : ''}`, text: on ? `真価「${x.name}」：${x.text}` : `ブースト${BP.most}で、真価「${x.name}」が発動します。` }); };

    const skills = () => {
      const info = h('div', { class: 'row', style: 'gap:12px' });
      const pick = (id, s) => { if (s.target === 'foe') target((t) => set({ type: 'skill', id, target: t }, 1)); else if (s.target === 'ally' || s.target === 'dead') ally(`${s.name}の対象`, icon(id, 1), (u) => fits(a, s, u), (t) => set({ type: 'skill', id, target: t }, 1)); else set({ type: 'skill', id }, 1); };
      panel(`${c.name}のスキル`, icon('m_spell', 1), able.map((id) => { const s = skillOf(a.d, id), n = costOf(c, id, a.d), weak = weakTo(s.elem) && h('span', { class: 'chip', text: '弱点' }); return plate([s.name, s.fuse && h('i', { class: 'gem duo', title: '合体技' }), s.gear.length > 0 && h('i', { class: 'gem star', title: '固有効果あり' })], () => pick(id, s), { kind: 'slim', sub: weak, icon: skillSlot(id, s), c: skillTint(s), right: cost(n), off: lack(a, s, n), onsee: look(() => info.replaceChildren(...[s.elem && elem(s.elem), h('div', null, h('div', { text: s.desc }), effect(s), peak(id), gearNotes(c, a.d, id).map((x) => h('div', { class: 'uniq-note', text: `固有効果「${x.name}」：${x.text}` })))].filter(Boolean)), s.elem) }); }), info, { cols: 3 });
    };
    const items = () => {
      const info = h('div', { class: 'row', style: 'gap:12px' });
      const pick = (id) => { const it = ITEMS[id], put = (t) => set({ type: 'item', id, target: t }, 1); if (it.target === 'foe') target(put); else if (it.target === 'ally' || it.target === 'dead') ally(`${it.name}の対象`, icon(id, 1), (u) => !!it.revive !== alive(u), put); else set({ type: 'item', id }, 1); };
      panel('アイテム', icon('m_bag', 1), stock.map((id) => { const it = ITEMS[id]; return plate(it.name, () => pick(id), { icon: itemSlot(id), c: ITEM_TINT[id], right: h('b', { class: 'many' }, '×', h('span', { text: g.bag[id] })), kind: 'slim', sub: weakTo(it.elem) && h('span', { class: 'chip', text: '弱点' }), off: it.escape && !B.canFlee ? 'この戦闘からは逃走できません。' : false, onsee: look(() => info.replaceChildren(...[it.elem && elem(it.elem), h('div', null, it.desc, effect(null))].filter(Boolean)), it.elem) }); }), info, { cols: stock.length > 12 ? 3 : 2 });
    };
    /** 真後ろの後衛と交代し、前に出た味方の入力に替わる。番は消費しない */
    const swap = () => { const why = stuck(a); if (why !== false) return deny(why || '後衛に仲間がいません。'); if (boost) onboost(a.i, 0); const m = trade(B); hot = null; se('swap'); ontrade(a, m); turn(m, done); };

    /* 見出し。ブーストを選択すると、名前の代わりに段階を示す。＋と−は、マウスで操作する場合に使用する。残りのBPは、操作中の味方のそばに示す */
    const head = h('div', { class: 'who boosts' }), step = (t, d, name) => h('button', { type: 'button', class: 'pad', tabindex: -1, 'aria-label': name, onmousedown: (e) => e.preventDefault(), onclick: () => hot?.raise(d) }, t);
    const arm = skillOf(a.d, 'attack'), minus = step('−', -1, 'ブーストを減らす'), plus = step('＋', 1, 'ブーストを増やす'), times = h('span', { class: 'times' });
    const paint = () => { head.className = `who boosts${boost ? ` lv${boost}` : ''}`; head.replaceChildren(h('span', { class: 'nm', text: boost ? (boost >= BP.most ? 'MAX' : `ブースト${boost}`) : c.name }), minus, plus); const left = Math.min(BP.most, a.bp) - boost; near.className = `near${boost ? ` lv${boost}` : ''}`; near.replaceChildren(h('div', { class: 'left' }, left > 0 && key('E', 'R'), left > 0 ? ['あと', h('b', { text: left }), '回'] : boost >= BP.most ? 'MAX' : boost ? `ブースト${boost}` : 'BP不足'), pips(a.bp, boost, boost > 0)); minus.classList.toggle('dim', !boost); plus.classList.toggle('dim', boost >= Math.min(BP.most, a.bp)); times.textContent = boost ? `${(arm.hits || 1) * (1 + boost)}回` : ''; };
    const raise = (d) => {
      if (a.numb) return deny('麻痺で行動できません。'); const n = boost + d, most = Math.min(BP.most, a.bp); if (n < 0) return; if (n > most) return deny(most < BP.most ? 'BPが不足しています。' : `ブーストは${BP.most}段階までです。`);
      boost = n; se(d > 0 ? CHARGE[n - 1] : 'boostoff'); onboost(a.i, n); paint(); seen?.();
    };

    const last = g.last.cmds?.[c.id], again = !a.numb && repeatable(last) && { ...recall(a, last), off: blocked(a, last) }, rate = Math.round(fleeRate(B) * 100), mate = mateOf(B, a), half = 'half';
    const list = [
      ...(a.numb ? [plate('様子を見る', () => finish({ type: 'guard' }), { icon: 'm_guard', c: TINT.guard, k: 'guard', onsee: see(() => '麻痺で動けないため、この番の行動を見送ります。') })] : [
        plate(['攻撃', times, weakTo(arm.elem) && h('span', { class: 'chip', text: '弱点' })], () => target((t) => set({ type: 'attack', target: t })), { icon: weaponIcon(c), c: TINT.attack, k: 'attack', onsee: see(() => h('div', null, '武器で敵1体を攻撃します。', effect(arm) || h('div', { class: 'sub row', style: 'gap:6px' }, key('E', 'R'), 'でBPを消費し、行動を強化できます。使用した次のターンは、BPが増加しません。')), arm.elem) }),
        plate('スキル', skills, { icon: 'm_spell', c: TINT.skill, k: 'skill', off: able.length ? false : '使用できるスキルを習得していません。', onsee: see(() => h('div', null, 'TPを消費して、習得した技を使用します。', boost > 0 && h('div', { class: `boost-note lv${boost}` }, h('b', { text: `ブースト${boost}` }), 'スキルを強化して発動します。', h('span', { class: 'halted', text: '次のターンはBPが増加しません。' })))) }),
        plate('アイテム', items, { kind: half, icon: 'm_bag', c: TINT.item, k: 'item', off: stock.length ? false : '使用できるアイテムを所持していません。', onsee: see(free('回復などのアイテムを使用します。')) }),
        plate('防御', () => set({ type: 'guard' }), { kind: half, icon: 'm_guard', c: TINT.guard, k: 'guard', onsee: see(free('次に自分の番が来るまで、受けるダメージを半減します。')) })]),
      mate && plate(['交代', h('span', { class: 'to', text: mate.name })], swap, { right: key('C', 'ZR'), icon: slot(charFace(mate.ref, 2, alive(mate) ? 'idle' : 'down'), { color: '#4f9c94', z: 2 }), c: TINT.swap, k: 'swap', se: null, off: stuck(a), onsee: see(() => `真後ろの${mate.name}と交代します。番は消費しません。`) }),
      ...(a.numb ? [] : [
        plate('逃走', () => set({ type: 'flee' }), { kind: again ? half : '', icon: 'm_flee', c: TINT.flee, k: 'flee', off: B.canFlee ? false : 'この戦闘からは逃走できません。', onsee: see(free(`メンバー全員で離脱を試みます。成功率は${rate}%です。`)) }),
        again && plate('前回', () => set(again.cmd), { right: key('R', 'Y'), kind: half, icon: 'm_again', c: TINT.again, k: 'again', off: again.off, onsee: see(() => `直前と同じ行動を取ります。${again.text}`) })]),
    ].filter(Boolean);
    hot = { who: a, raise, swap, repeat: again ? () => (again.off ? deny(again.off) : orElse('ok', () => set(again.cmd))) : null };
    paint(); near.style.display = a.numb ? 'none' : ''; onturn(a.i); follow(); box.replaceChildren(h('div', { class: 'cmds' }, head, enter(h('div', { class: 'list' }, list)))); list[0].focus({ preventScroll: true });
  }
  return {
    aim, near, follow, ask,
    /** 一覧を開いていない間の操作。交代、ブースト、前回と同じ行動。処理した場合は true を返す */
    keys: (e) => {
      if (e.code === 'PadZR' || e.code === 'KeyC') { if (!e.repeat) hot?.swap(); return true; } // ZR は、入力の対象外の間も、他の操作に読み替えない
      if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat && hot?.repeat) { hot.repeat(); return true; } return boosting(e);
    },
  };
}
