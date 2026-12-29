// 戦闘の選択画面（行動、交代、ブースト、スキル、アイテム、対象）
// 選択肢は、操作中の味方のすぐ上に開く。敵は舞台の上で、味方は画面下端の札で、直接選ぶ
import { app } from './app.js';
import { h, btn, key, open, close, enter, deny } from './ui.js';
import { se, orElse } from './sound.js';
import { icon, elem, weaponIcon } from './icons.js';
import { rich } from './text.js';
import { alive, fleeRate, trade, mateOf } from './battle.js';
import { ITEMS, SKILLS } from './data.js';
import { BP, PARTY_MAX, isFront } from './rules.js';
import { usableSkills, costOf } from './chars.js';
import { skillOf } from './powers.js';
import { ails, effects, pips, ranks } from './panels.js';
import { stored } from './rear-acts.js';
import { boostText, gearNotes, apexText } from './skill-text.js';
import { mastered } from './rite.js';

/** ブーストを1段階上げるごとの効果音。段階が上がるほど、高く、重くなる */
const CHARGE = ['boost1', 'boost2', 'boost3'];
/** 操作中の味方のそばの表示の大きさ（css/battle.css の .near と揃える）。幅は、最も右の敵と、最も左の味方の間（fight.js の SPOT と SUITE）に収まる値とする */
const NEAR = { w: 136, h: 124 };
const cost = (n) => h('span', { class: 'cost w w-tp' }, icon('s_tp', 2, 'gl'), String(n));
/** 選択肢の1行。pic はアイコンの名前または要素、sub は名前の後に添える補足 */
const opt = (name, onpick, { pic, sub, ...o } = {}) => btn([typeof pic === 'string' ? icon(pic, o.z || 2) : pic, h('span', { class: 't' }, name), sub], onpick, { ...o, class: `opt ${o.class || ''}` });
const weakTag = () => h('span', { class: 'hit', text: '弱点' });

/** 相性が判明しているか。討伐したことのある敵はすべて、それ以外の敵は、命中させた属性だけが判明する */
export const known = (f, el) => (app.g.kills[f.id] || 0) > 0 || !!app.g.tried?.[f.id]?.includes(el);
/** 敵に命中させた属性を記録する */
export function learn(id, el) { const l = (app.g.tried ||= {})[id] ||= []; if (!l.includes(el)) l.push(el); }
/** 判明している耐性の属性 */
export const resists = (f) => Object.entries(f.e.mod).filter(([k, v]) => v < 1 && known(f, k)).map(([k]) => k);
/** 弱点と耐性。未判明の弱点は、数だけを「？」で示す */
export function affinity(f) {
  const w = Object.entries(f.e.mod), veil = () => { const e = icon('s_unknown'); e.removeAttribute('aria-hidden'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', 'まだわからない弱点'); e.title = 'まだわからない弱点'; return e; };
  const set = (l, t) => l.length > 0 && h('span', { class: 'kin' }, h('small', { text: t }), l), a = [set(w.filter(([, v]) => v > 1).map(([k]) => (known(f, k) ? elem(k) : veil())), '弱点'), set(resists(f).map((k) => elem(k)), '耐性')].filter(Boolean);
  return a.length ? a : [h('span', { class: 'kin' }, h('small', { text: '弱点なし' }))];
}

/**
 * 行動の入力。ask(味方1人) は、決定した行動を返す。真後ろの後衛と交代した場合は、交代後の味方の行動になる。
 * place(u) は、味方または敵の表示位置（320×180 の座標。x, y は足元の左端、w, t は幅と高さ）を返す。
 * onturn(i) は、入力の開始時に味方の番号、終了時に -1 を渡して呼ばれる。onpoint(u) は、対象の選択位置が替わった際に呼ばれる（選択の終了時は null）。tell(内容) は、説明欄に表示する。
 * onkeen(el) は、選択中の行動の属性が変わった際に呼ばれる（属性のない行動では null）。敵の足元で、該当する弱点を光らせる。
 * near は、操作中の味方のそばに置く表示。残りのBPと、あと何回ブーストできるかを示し、マウスでの増減も受け付ける。follow() を毎コマ呼び出すと、味方の動きに追従する。
 * note は、選択中の項目の説明を置く要素。選択肢の下に表示する。onbrief() は、戦況の一覧を求められた際に呼ばれる。
 * onboost(i, n) は、消費するBPの数が変わった際に、ontrade(退いた味方, 前に出た味方) は、交代した際に呼ばれる。
 */
export function commands({ B, box, place, note, onturn, onpoint, onkeen, onboost, ontrade, onbrief, tell }) {
  const g = app.g, aim = h('div', { class: 'aim', style: 'display:none' }), near = h('div', { class: 'near', style: 'display:none' });
  /** 入力中の味方の操作。{ who, raise(増減), swap(), repeat() } */
  let hot = null;
  /** ブーストの操作。スキルや対象の一覧を開いている間も受け付ける */
  const boosting = (e) => { const d = { KeyE: 1, KeyQ: -1 }[e.code]; if (!hot || !d) return false; if (!e.repeat) hot.raise(d); return true; };
  const foes = () => B.foes.filter(alive);
  const follow = () => { if (!hot || near.style.display) return; const p = place(hot.who); near.style.left = `${p.x * 4 - 8 - NEAR.w}px`; near.style.top = `${(p.y - p.t * .5) * 4 - NEAR.h / 2}px`; };

  function point(u) {
    onpoint(u); aim.style.display = u ? '' : 'none'; if (!u) return; const p = place(u);
    aim.style.cssText = `left:${p.x * 4 - 10}px;top:${(p.y - p.t) * 4 - 6}px;width:${p.w * 4 + 20}px;height:${p.t * 4 + 14}px`;
  }
  const weakTo = (el) => el && foes().some((f) => known(f, el) && f.e.mod[el] > 1);

  const face = () => h('span', { class: 'back' }, key('Esc', 'B'), '戻る');
  /** 選択肢と同じ位置に、一覧と説明を重ねて開く。extra は、舞台や画面下端に重ねる札 */
  function panel(title, list, info, { extra = [], wide = false } = {}) {
    const back = () => { point(null); close(); }, leave = btn(face(), () => { se('back'); back(); }, { class: 'leave', skip: true, se: null });
    open(h('div', { class: 'war cw' }, extra, h('div', { class: `cmds ${wide ? 'wide' : ''}` }, h('div', { class: 'who' }, h('span', { class: 'nm', text: title }), leave), list.length > 0 && enter(h('div', { class: 'opts scroll' }, list)), info)), { back, keys: (e) => e.code === 'PadZR' || boosting(e) });
  }
  /** 敵の選択。舞台の上の敵を、方向キーまたはマウスで直接選ぶ */
  function target(name, ok) {
    if (foes().length === 1) return ok(foes()[0].i);
    const pick = (f) => { point(null); close(); ok(f.i); }, info = h('div', { class: 'telling tall' });
    const see = (f) => { point(f); const now = [...ails(f), ...effects(f)]; info.replaceChildren(h('div', { class: 'aimed', text: f.name }), h('div', { class: 'kins' }, affinity(f)), ...(now.length ? [h('div', { class: 'kins' }, now)] : [])); };
    panel(`${name}の対象`, [], info, { extra: foes().map((f) => { const p = place(f); return btn(null, () => pick(f), { class: 'spot', aria: f.name, first: f.i === (g.last.aim ?? -1), onsee: () => see(f), style: `left:${p.x * 4}px;top:${(p.y - p.t) * 4}px;width:${p.w * 4}px;height:${p.t * 4 + 56}px` }); }) });
  }
  /** 味方の選択。画面下端の札を、選ぶための札に替える */
  function ally(name, desc, ok, pick) {
    const seats = Array.from({ length: PARTY_MAX }, (_, n) => B.allies.find((a) => a.slot === n)), of = (c) => B.allies.find((a) => a.ref === c), first = seats.find((a) => a && ok(a));
    const cards = ranks(seats.map((a) => a?.ref), { view: (c) => { const a = of(c); return { hp: c.hp, tp: c.tp, ail: c.ail, bp: a.bp, use: 0, dry: a.spent, keep: stored(a) }; }, pick: (c) => { const a = of(c); return { onpick: () => { point(null); close(); pick(a.i); }, first: a === first, off: ok(a) ? false : '対象にできません。', onsee: () => point(a) }; } });
    panel(`${name}の対象`, [], h('div', { class: 'telling tall' }, h('div', { rich: desc })), { extra: h('div', { class: 'crewbar' }, cards) });
  }

  const skill = (a, x) => (x.type === 'skill' ? skillOf(a.d, x.id) : null);
  /** スキル s を、a が現在使用できない場合は、その理由を返す */
  const lack = (a, s, cost) => (a.ref.tp < cost ? 'TPが不足しています。' : (s.release || s.type === 'command') && !B.spirits.some((z) => z.owner === a) ? '召喚獣がいません。' : false);
  /** スキル s の対象として、味方 u を選択できるか。再行動は、番のある前衛だけが対象になる */
  const fits = (a, s, u) => !!u && (s.target === 'dead') !== alive(u) && !(s.other && u === a) && !(s.type === 'again' && (u.sped || !isFront(u.slot)));
  /** 直前の行動 x を、a が現在も取れない場合は、その理由を返す */
  function blocked(a, x) {
    const c = a.ref, s = skill(a, x), t = B.allies[x.target];
    if (x.type === 'skill') return !usableSkills(c, a.d).includes(x.id) ? c.skills[x.id] || s.fuse ? '条件を満たしていないため、使えません。' : '習得していないスキルです。' : lack(a, s, costOf(c, x.id, a.d)) || (['ally', 'dead'].includes(s.target) && !fits(a, s, t) ? '対象にできません。' : false);
    if (x.type === 'item') { const it = ITEMS[x.id]; return !(g.bag[x.id] > 0) ? 'アイテムが残っていません。' : it.escape && !B.canFlee ? 'この戦闘からは逃げられません。' : ['ally', 'dead'].includes(it.target) && (!t || alive(t) === !!it.revive) ? '対象にできません。' : false; }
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
  const stuck = (a) => { const m = mateOf(B, a); return !m ? null : !alive(m) ? '後衛の仲間が戦闘不能です。' : m.numb ? '後衛の仲間がマヒで動けません。' : false; };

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
    const effect = (s) => boost > 0 && h('div', { class: `boost-note lv${boost}` }, s ? [h('b', { text: `ブースト${boost}` }), boostText(s, boost), h('span', { class: 'halted', text: '次のターンはBPが増えません。' })] : 'ブーストは、攻撃とスキルだけに適用されます。');
    const free = (text) => () => h('div', null, rich(text), effect(null));
    /** 真価の説明。最大まで習得したスキルに表示し、3段階のブーストを選択すると、内容を示す */
    const peak = (id) => { if (!mastered(c, id)) return null; const x = apexText(id), on = boost >= BP.most; return h('div', { class: `peak-note${on ? ' on' : ''}`, rich: on ? `MAXボーナス「${x.name}」：${x.text}` : `ブースト${BP.most}で、MAXボーナス「${x.name}」が発動します。` }); };

    const skills = () => {
      const info = h('div', { class: 'telling tall' });
      const pick = (id, s) => { const put = (t) => set({ type: 'skill', id, target: t }, 1); if (s.target === 'foe') target(s.name, put); else if (s.target === 'ally' || s.target === 'dead') ally(s.name, s.desc, (u) => fits(a, s, u), put); else set({ type: 'skill', id }, 1); };
      const about = (id, s) => look(() => info.replaceChildren(h('div', { class: 'lead1' }, s.elem && elem(s.elem), h('span', { rich: s.desc })), ...[effect(s), peak(id), ...gearNotes(c, a.d, id).map((x) => h('div', { class: 'uniq-note', rich: `ユニーク効果「${x.name}」：${x.text}` }))].filter(Boolean)), s.elem);
      panel(`${c.name}のスキル`, able.map((id) => { const s = skillOf(a.d, id), n = costOf(c, id, a.d); return opt([s.name, s.fuse && h('i', { class: 'gem duo', title: '合体技' }), s.gear.length > 0 && h('i', { class: 'gem star', title: 'ユニーク効果あり' })], () => pick(id, s), { pic: icon(id, 1), sub: weakTo(s.elem) && weakTag(), right: cost(n), off: lack(a, s, n), onsee: about(id, s) }); }), info, { wide: able.length > 7 });
    };
    const items = () => {
      const info = h('div', { class: 'telling tall' });
      const pick = (id) => { const it = ITEMS[id], put = (t) => set({ type: 'item', id, target: t }, 1); if (it.target === 'foe') target(it.name, put); else if (it.target === 'ally' || it.target === 'dead') ally(it.name, it.desc, (u) => !!it.revive !== alive(u), put); else set({ type: 'item', id }, 1); };
      panel('アイテム', stock.map((id) => { const it = ITEMS[id]; return opt(it.name, () => pick(id), { pic: icon(id, 1), right: h('span', { class: 'cost' }, h('small', { text: '残り' }), String(g.bag[id])), sub: weakTo(it.elem) && weakTag(), off: it.escape && !B.canFlee ? 'この戦闘からは逃げられません。' : false, onsee: look(() => info.replaceChildren(h('div', { class: 'lead1' }, it.elem && elem(it.elem), h('span', { rich: it.desc })), ...[effect(null)].filter(Boolean)), it.elem) }); }), info, { wide: stock.length > 7 });
    };
    /** 真後ろの後衛と交代し、前に出た味方の入力に替わる。番は消費しない */
    const swap = () => { const why = stuck(a); if (why !== false) return deny(why || '後衛に仲間がいません。'); if (boost) onboost(a.i, 0); const m = trade(B); hot = null; se('swap'); ontrade(a, m); turn(m, done); };

    /* 操作中の味方のそばの表示。上段が、あと何回ブーストできるか、下段が残りのBP。＋と−は、マウスでの操作にも使用する */
    const arm = skillOf(a.d, 'attack'), times = h('span', { class: 'times' }), step = (t, d, name, kb, pad) => h('button', { type: 'button', class: 'step', tabindex: -1, 'aria-label': name, onmousedown: (e) => e.preventDefault(), onclick: () => hot?.raise(d) }, key(kb, pad), t), minus = step('−', -1, 'ブーストを減らす', 'Q', 'L'), plus = step('＋', 1, 'ブーストを増やす', 'E', 'R');
    const paint = () => {
      const left = Math.min(BP.most, a.bp) - boost; near.className = `near${boost ? ` lv${boost}` : ''}`; times.textContent = boost ? `${(arm.hits || 1) * (1 + boost)}回` : '';
      near.replaceChildren(h('div', { class: 'left' }, boost >= BP.most ? h('strong', { text: 'MAX' }) : boost || left ? h('span', { text: `ブースト${boost || ''}` }) : 'BP不足', left > 0 && h('span', null, 'あと', h('b', { text: left }), '回')), pips(a.bp, boost, boost > 0), h('div', { class: 'steps' }, minus, plus)); minus.classList.toggle('dim', !boost); plus.classList.toggle('dim', left <= 0);
    };
    const raise = (d) => {
      if (a.numb) return deny('マヒで行動できません。'); const n = boost + d, most = Math.min(BP.most, a.bp); if (n < 0) return; if (n > most) return deny(most < BP.most ? 'BPが不足しています。' : `ブーストは${BP.most}段階までです。`);
      boost = n; se(d > 0 ? CHARGE[n - 1] : 'boostoff'); onboost(a.i, n); paint(); seen?.();
    };

    const last = g.last.cmds?.[c.id], again = !a.numb && repeatable(last) && { ...recall(a, last), off: blocked(a, last) }, rate = Math.round(fleeRate(B) * 100), mate = mateOf(B, a);
    const main = a.numb ? [opt('様子を見る', () => finish({ type: 'guard' }), { pic: 'm_guard', k: 'guard', onsee: see(() => h('div', null, rich('マヒで動けないため、この番の行動を見送ります。'))) })] : [
      opt(['攻撃', times], () => target('攻撃', (t) => set({ type: 'attack', target: t })), { pic: weaponIcon(c), k: 'attack', sub: weakTo(arm.elem) && weakTag(), onsee: see(() => h('div', null, rich('武器で敵1体を攻撃します。'), effect(arm)), arm.elem) }),
      opt('スキル', skills, { pic: 'm_spell', k: 'skill', off: able.length ? false : '使用できるスキルを習得していません。', onsee: see(() => h('div', null, rich('TPを消費して、習得した技を使います。'), boost > 0 && h('div', { class: `boost-note lv${boost}` }, h('b', { text: `ブースト${boost}` }), 'スキルを強化して発動します。', h('span', { class: 'halted', text: '次のターンはBPが増えません。' })))) }),
      opt('アイテム', items, { pic: 'm_bag', k: 'item', off: stock.length ? false : '使用できるアイテムを所持していません。', onsee: see(free('回復などのアイテムを使います。')) }),
      opt('防御', () => set({ type: 'guard' }), { pic: 'm_guard', k: 'guard', onsee: see(free('次に自分の番が来るまで、受けるダメージを半分にします。')) })];
    /* 補助の操作。番を消費しない交代、直前と同じ行動、逃走 */
    const more = [
      mate && opt('交代', swap, { class: 'aide', sub: key('C', 'ZR'), k: 'swap', se: null, off: stuck(a), onsee: see(free(`真後ろの${mate.name}と交代します。番は消費しません。`)) }),
      again && opt('前回', () => set(again.cmd), { class: 'aide', sub: key('R', 'Y'), k: 'again', off: again.off, onsee: see(() => h('div', null, rich(`直前と同じ行動を取ります。${again.text}`))) }),
      !a.numb && opt('逃げる', () => set({ type: 'flee' }), { class: 'aide', k: 'flee', off: B.canFlee ? false : 'この戦闘からは逃げられません。', onsee: see(free(`メンバー全員で逃げ出します。成功率は${rate}%です。`)) }),
    ].filter(Boolean);
    hot = { who: a, raise, swap, repeat: again ? () => (again.off ? deny(again.off) : orElse('ok', () => set(again.cmd))) : null };
    paint(); near.style.display = a.numb ? 'none' : ''; onturn(a.i); follow();
    box.replaceChildren(h('div', { class: 'cmds' }, h('div', { class: 'who' }, h('span', { class: 'nm', text: c.name }), btn(['状況', key('F', 'X')], () => onbrief?.(), { class: 'leave', skip: true })), enter(h('div', { class: 'opts' }, main)), more.length > 0 && h('div', { class: 'minis' }, more), note)); main[0].focus({ preventScroll: true });
  }
  return {
    aim, near, follow, ask,
    /** 一覧を開いていない間の操作。交代、戦況の一覧、前回と同じ行動、ブースト。処理した場合は true を返す */
    keys: (e) => {
      if (e.code === 'PadZR' || e.code === 'KeyC') { if (!e.repeat) hot?.swap(); return true; } // ZR は、入力の対象外の間も、他の操作に読み替えない
      if ((e.code === 'KeyF' || e.code === 'PadX') && hot) { if (!e.repeat) onbrief?.(); return true; }
      if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat && hot?.repeat) { hot.repeat(); return true; } return boosting(e);
    },
  };
}
