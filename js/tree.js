// スキル画面。系統ごとの頁に、10枚以下の札を階級の順に並べる。頁の構成は tree-map.js、技の実演は demo.js
import { app, store } from './app.js';
import { h, btn, key, tips, open, close, paint, ask, deny, toast, burst } from './ui.js';
import { se } from './sound.js';
import { icon, elem, slot } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, ELEMENTS, TIERS, PATHS } from './data.js';
import { canLearn, learn, lower, undo, leaning, forget, needs, parts, fused, titleOf, derive } from './chars.js';
import { fusesOf } from './skills.js';
import { mastered } from './rite.js';
import { APEX } from './apex.js';
import { skillOf } from './powers.js';
import { figures, growthText, apexText, fuseText, gearNotes, needText, lockText } from './skill-text.js';
import { GROWTH } from './growth.js';
import { pagesOf, pageOf, wire } from './tree-map.js';
import { makeDemo, playable } from './demo.js';
import { voice } from './motion.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 習得の状況。off=条件が不足, can=習得可能, on=習得済み, max=最大 */
export const stateOf = (c, id) => { if (SKILLS[id].fuse) return fused(c, id) ? 'max' : 'off'; const n = c.skills[id] || 0; return n >= SKILLS[id].max ? 'max' : n ? 'on' : needs(c, id).every((x) => x.ok) ? 'can' : 'off'; };
/** 札と見出しの格。階級が上がるほど、枠、光、アイコンの大きさが豪華になる。文字の量は、どの格も同じとする（tree.css） */
export const rankOf = (id) => (SKILLS[id].fuse ? 'rk6' : `rk${SKILLS[id].tier}`);
/** 見出しのアイコンの枠。品物の等級と同じ金具を使用する（鉄、銅、銀と青、金、金と赤） */
const METAL = ['t0', 't1', 't2', 't4', 't5', 't5'];
/** 習得レベルの目盛り */
const pips = (n, max) => h('span', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' })));

const NOTHING = '取り消せる操作は、ありません。';
/** list は、切り替えの対象とする仲間。field は探索中（習得のやり直しは不可） */
export function skillSheet(list, field = false, who) {
  let c = who || list.find((x) => x.sp > 0) || list[0], at = 0, cur = PATHS[c.job][0].ids[0], demo = null, big = null, turn = 0, touched = null;
  const last = {}, stage = document.getElementById('stage'), head = h('div', { class: 'sk-head' }), tabs = h('div', { class: 'sk-tabs', role: 'tablist' }), map = h('div', { class: 'sk-map' }), side = h('div', { class: 'sk-info' }), before = app.draw;
  const pages = () => pagesOf(c.job), page = () => pages()[at], cardOf = (k) => map.querySelector(`[data-k="${k}"]`), focus = (k) => (cardOf(k) || cardOf(`part-${k}`))?.focus({ preventScroll: true });
  const end = () => { turn++; voice.on = true; app.draw = before; close(); }, frame = (_, now) => (big || demo)?.frame(now);

  /* ---- 説明と実演 ---- */
  /** 現在と次の性能を、項目の名前で突き合わせる。節目により、項目が増える場合がある。[[項目, 現在, 次], ...] */
  function rows(now, next) { const m = new Map(); for (const [l, i] of [[now, 1], [next, 2]]) for (const [k, v] of l || []) { if (!m.has(k)) m.set(k, [k, '', '']); m.get(k)[i] = v; } return [...m.values()]; }
  /** 節目と真価の一覧 */
  function steps(id, n) {
    const s = SKILLS[id], x = apexText(id), done = s.fuse ? fused(c, id) : n >= s.max, l = Object.entries(GROWTH[id] || {}).map(([k, a]) => [`Lv${k}`, growthText(id, a).join('。'), n >= +k]); if (x) l.push(['真価', [h('b', { text: x.name }), `　${x.text}`], done, 'apex']);
    return l.length > 0 && h('div', { class: 'steps' }, l.map(([k, t, ok, cls]) => h('div', { class: `${ok ? 'ok' : ''} ${cls || ''}` }, h('em', { text: k }), h('span', { class: 'grow' }, t))), x && h('p', { class: 'small', text: `真価は、${s.fuse ? '' : `Lv${s.max}のスキルを`}3段階のブーストで使用すると発動します。` }));
  }
  /** この先の技。前提となるスキルと、合体技 */
  function ahead(id, n) {
    const l = [...PATHS[c.job].flatMap((x) => x.ids).filter((k) => SKILLS[k].req?.[id]).map((k) => [k, SKILLS[k].req[id]]), ...fusesOf(c.job).filter((k) => SKILLS[k].fuse.includes(id)).map((k) => [k, SKILLS[id].max, true])];
    return l.length > 0 && h('div', { class: 'ahead' }, h('h3', { text: 'この先の技' }), l.map(([k, need, art]) => h('div', { class: n >= need ? 'ok' : '' }, icon(k, 1), h('span', { class: 'grow', text: SKILLS[k].name }), art && h('span', { class: 'art', text: '合体技' }), h('span', { text: `Lv${need}` }))));
  }
  function show(id) {
    const fresh = cur !== id || !side.childNodes.length; cur = id; if (cardOf(id)) last[page().key] = id; for (const e of map.querySelectorAll('path')) e.classList.toggle('to', e.dataset.to === id); const s0 = SKILLS[id], art = !!s0.fuse, d = derive(c), n = art ? 1 : c.skills[id] || 0, s = skillOf(d, id, n), notes = gearNotes(c, d, id), rear = s.type === 'rear';
    const now = n ? figures(id, n, s) : null, next = !art && n < s.max ? figures(id, n + 1, skillOf(d, id, n + 1)) : null, box = playable(s) ? (!fresh && side.querySelector('.mini')) || h('div', { class: 'mini', onclick: () => play() }) : null, wait = art ? [] : needs(c, id), lock = art ? fuseText(parts(c, id)) : lockText(c, id), ready = !art && canLearn(c, id);
    paint(side, [
      h('div', { class: `top ${rankOf(id)}` }, slot(id, { color: page().color, cls: METAL[rankOf(id)[2] - 1] }), h('div', { class: 'grow' }, h('h2', { text: s.name }), h('div', { class: 'kind' }, art ? '合体技' : `${TIERS[s.tier].name}　${rear ? '後衛で発動' : s.type === 'passive' ? '常時発動' : '使用'}`, s.elem && s.type !== 'passive' && h('span', null, elem(s.elem), ELEMENTS[s.elem]))), !art && h('div', { class: 'now' }, h('b', { text: n }), `/${s.max}`)),
      box, rear && h('p', { class: 'when' }, h('b', { text: 'きっかけ' }), s.when, s.once ? '（1ターンに1度）' : ''), h('p', { class: 'desc', text: s.desc }), notes.map((x) => h('p', { class: 'uniq-note', text: `固有効果「${x.name}」：${x.text}` })),
      h('table', { class: 'fig' }, !art && h('tr', null, h('td'), h('td', { text: n ? `Lv${n}` : '' }), h('td', { text: next ? `Lv${n + 1}` : '' })), rows(now, next).map(([k, a, b]) => h('tr', null, h('td', { text: k }), h('td', { text: a }), h('td', { class: next && a !== b ? 'good' : '', text: b })))),
      steps(id, n), ahead(id, n),
      h('div', { class: 'act' }, !art && n > 0 && btn(['Lvを1つ下げる', key('−', '−')], () => drop(id), { class: 'less', k: 'less', skip: true, se: null, off: held(id) }), !n && wait.some((x) => !x.ok) ? h('p', null, h('b', { text: '習得の条件' }), wait.filter((x) => !x.ok).map((x) => h('span', { class: 'bad', text: `${needText(x)}（現在 ${x.now}）` })))
        : art ? h('p', null, h('b', { text: lock ? '習得の条件' : '習得済み' }), h('span', { class: lock ? 'bad' : '', text: lock || '元のスキルが最大の間、SPなしで使用できます。' }))
          : ready ? btn([n ? '強化する' : '習得する', h('small', { text: 'SP 1' })], () => gain(id), { class: 'go', skip: true, se: null }) : h('p', null, h('span', { text: lock }))),
    ]);
    // 高さが不足する場合は、この先の技、小さな実演の順に省く
    side.classList.remove('fold', 'fold2'); for (const k of ['fold', 'fold2']) { const e = side.lastElementChild; if (e.offsetTop + e.offsetHeight > side.clientHeight - 14) side.classList.add(k); }
    if (fresh) preview();
  }
  /** 小さな実演。選択が落ち着いてから始め、音を鳴らさずに繰り返す。真価を使用できる場合は、交互に表示する */
  async function preview() {
    const mine = ++turn, box = side.querySelector('.mini'), id = cur; demo = null; if (!box) return; box.replaceChildren(h('span', { class: 'cue' }, '実演', key('R', 'Y'))); if (still()) return;
    await new Promise((r) => setTimeout(r, 380)); const here = c;
    for (let i = 0; mine === turn && here === c; i++) { const peak = i % 2 === 1 && mastered(c, id) && (!SKILLS[id].fuse || fused(c, id)), d = makeDemo(c, id, { rows: 220, foot: 160 }, peak); d.frame(performance.now()); demo = d; box.querySelector('.arena')?.remove(); box.prepend(d.view); voice.on = false; await d.play(); }
  }
  /** 画面全体での実演。peak は、3段階のブーストと真価の実演から始める場合 */
  function play(peak = false) {
    const id = cur, s = SKILLS[id]; if (!playable(s)) { deny('常時発動のスキルのため、実演はありません。'); return; }
    // 下端の説明欄を除いた範囲を、舞台とする。背景は最大 300 行のため、余りは説明欄に充てる
    const all = Math.round(stage.clientHeight / 4), rows = Math.min(300, all - 34), deck = all - rows, x = apexText(id);
    turn++; demo = null; voice.on = true; let busy = false; const view = h('div', { class: 'field', style: `bottom:${deck * 4}px` }), box = h('div', { class: 'demo' }, view), leave = () => { big = null; voice.on = true; close(); preview(); };
    const run = async (up) => { if (busy) return; busy = true; const d = makeDemo(c, id, { rows, foot: rows - 120 }, up); d.frame(performance.now()); big = d; view.replaceChildren(d.view); await d.play(); busy = false; };
    box.append(h('div', { class: 'deck', style: `height:${deck * 4}px` }, icon(id, 2), h('div', { class: 'grow' }, h('h2', { text: `技の実演　${s.name}` }), h('div', { class: 'sub', text: x ? `真価「${x.name}」は、最大まで習得したスキルを、3段階のブーストで使用すると発動します。` : s.desc })), h('div', { class: 'row', style: 'flex:none' }, btn(['もう一度', key('R', 'Y')], () => run(false), { class: 'tab', first: true, se: null }), x && btn(['真価を表示', key('F', 'X')], () => run(true), { class: 'tab', se: null }), btn(['戻る', key('Esc', 'B')], leave, { class: 'tab', se: 'back' }))));
    open(box, { back: leave, keys: (e) => { const k = { KeyR: 0, PadY: 0, KeyF: 1, PadX: 1 }[e.code]; if (k === undefined || e.repeat || k && !x) return false; run(!!k); return true; } }); run(peak);
  }

  /* ---- 習得 ---- */
  async function gain(id) {
    const had = fusesOf(c.job).filter((k) => fused(c, k)); if (!learn(c, id)) { deny(lockText(c, id) || '習得できません。'); focus(id); return; }
    se('learn'); store(); redraw(); focus(id); const e = cardOf(id); if (e) { e.classList.add('bloom'); burst(e); }
    const art = fusesOf(c.job).find((k) => !had.includes(k) && fused(c, k)), top = (c.skills[id] || 0) >= SKILLS[id].max;
    if (art) { se('levelup'); if (await ask(`${SKILLS[art].fuse.map((k) => `「${SKILLS[k].name}」`).join('と')}を最大まで習得し、合体技「${SKILLS[art].name}」を使用できるようになりました。技の実演を表示しますか？`, '表示する', '閉じる')) { turnTo(pageOf(c.job, art), art); play(); } }
    else if (top && APEX[id]) toast(`真価「${APEX[id].name}」が、3段階のブーストで発動するようになりました。`);
  }
  /** 前提となっているため、Lvを下げられない理由。下げられる場合は false */
  const held = (id) => { const l = leaning(c, id).map((k) => `「${SKILLS[k].name}」`); return l.length > 0 && `${l.join('と')}の習得の条件となっているため、下げられません。`; };
  /** 使用できなくなった合体技を含めて、結果を表示する。had は、操作の前に使用できた合体技 */
  function report(text, had) { const off = had.filter((k) => !fused(c, k)).map((k) => `「${SKILLS[k].name}」`), on = fusesOf(c.job).filter((k) => fused(c, k) && !had.includes(k)).map((k) => `「${SKILLS[k].name}」`); toast(`${text}${off.length ? `合体技${off.join('')}は、使用できなくなりました。` : on.length ? `合体技${on.join('')}を、再び使用できます。` : ''}`); }
  const level = (id) => { const n = c.skills[id] || 0; return n ? `「${SKILLS[id].name}」をLv${n}に戻しました。` : `「${SKILLS[id].name}」を未習得に戻しました。`; };
  /** 直前の操作を1つ取り消し、対象のスキルを表示する */
  function back() {
    const had = fusesOf(c.job).filter((k) => fused(c, k)), r = undo(c); if (!r) { deny(NOTHING); redraw(); return; }
    se('undo'); store(); const stay = document.activeElement?.dataset.k === 'undo', aim = (id) => (stay ? head.querySelector('[data-k=undo]').focus() : focus(id)); // ボタンから操作した場合は、続けて取り消せるよう、選択位置を維持する
    if (r.all) { redraw(); aim(cur); report('やり直す前の習得状況に戻しました。', had); return; }
    const i = pageOf(c.job, r.id); if (i !== at) turnTo(i, r.id); else { if (cur !== r.id) show(r.id); redraw(r.id); } aim(r.id); cardOf(r.id)?.classList.add('bloom'); report(level(r.id), had);
  }
  /** 選択中のスキルのLvを1つ下げる */
  function drop(id) {
    const s = SKILLS[id]; if (s.fuse) { deny('合体技のLvは、変更できません。'); return; } if (!c.skills[id]) { deny('習得していないスキルです。'); return; } const why = held(id); if (why) { deny(why); return; }
    const had = fusesOf(c.job).filter((k) => fused(c, k)); lower(c, id); se('undo'); store(); redraw(id); focus(id); report(c.skills[id] ? `「${s.name}」をLv${c.skills[id]}に下げました。` : level(id), had);
  }
  /** 札を決定した場合の処理。指で触れた場合は、1度目は選択だけとし、選択中の札に再度触れると習得する */
  function pick(k) {
    const tap = touched; touched = null; if (tap && tap !== k.id) { focus(k.id); show(k.id); se('move'); return; }
    if (k.part) { se('tab'); turnTo(pageOf(c.job, k.id), k.id); } else if (!SKILLS[k.id].fuse) gain(k.id); else if (fused(c, k.id)) { se('ok'); play(); } else deny(fuseText(parts(c, k.id)));
  }

  /* ---- 画面の構成 ---- */
  /** 頁を切り替える。id は選択するスキル */
  function turnTo(i, id) { at = i; const p = page(), k = id || last[p.key] || p.cards.find((x) => !x.part).id; side.replaceChildren(); redraw(k); focus(k); }
  /** 左右の端から、隣の頁へ移る。同じ高さの札を選択する */
  function edge(dir) {
    const e = document.activeElement; if (!map.contains(e)) return false; const spot = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.height]; }, [x, y, size] = spot(e), beside = [...map.querySelectorAll('.node')].some((o) => { const [X, Y] = spot(o); return (X - x) * dir > size * .3 && Math.abs(Y - y) < size * 1.4; });
    if (beside) return false; const to = at + dir, p = pages()[to]; if (!p) return true; const now = page(), k = now.cards.find((o) => (o.part ? `part-${o.id}` : o.id) === e.dataset.k), v = (k.y + .5) / now.rows.length, l = p.cards.filter((o) => !o.part), gap = (o) => Math.abs((o.y + .5) / p.rows.length - v);
    const best = l.reduce((a, o) => (gap(o) < gap(a) - .01 || Math.abs(gap(o) - gap(a)) < .01 && (o.x - a.x) * dir < 0 ? o : a)); se('tab'); turnTo(to, best.id); return true;
  }
  const spots = (p) => p.cards.filter((k) => !k.part && !SKILLS[k.id].fuse && canLearn(c, k.id)).length;
  function card(p, k) {
    const { id } = k, s = SKILLS[id], st = stateOf(c, id), n = c.skills[id] || 0, lv = s.fuse ? '' : ` 習得レベル ${n}／${s.max}`, l = s.fuse && parts(c, id), note = s.fuse ? (st === 'max' ? '使用できます' : `条件 ${l.filter((x) => x.ok).length}/2`) : p.key === 'base' && s.type === 'rear' ? s.when : '';
    const rank = k.part ? 'rk1' : rankOf(id), grand = rank > 'rk4';
    return btn([icon(id, rank > 'rk3' ? 3 : 2), grand && h('i', { class: 'crest', 'aria-hidden': 'true' }), h('span', { class: 'tx' }, h('span', { class: 'nm', text: s.name }), note && h('small', { text: note }), !s.fuse && pips(n, s.max)), s.elem && s.type !== 'passive' && elem(s.elem), !k.part && gearNotes(c, derive(c), id).length > 0 && h('i', { class: 'gem star', title: '固有効果あり' })], () => pick(k),
      { class: `node ${rank} ${st} ${k.part ? 'part' : ''} ${s.fuse ? 'art' : ''} ${!s.fuse && canLearn(c, id) ? 'ready' : ''}`, k: k.part ? `part-${id}` : id, first: id === cur && !k.part, se: null, style: `--x:${(k.x + .5) / p.cols * 100}%;--y:${(k.y + .5) / p.rows.length * 100}%`, aria: `${s.name}${lv}${st === 'off' ? ' 条件が不足' : ''}`, onsee: () => { if (cur !== id || !side.childNodes.length) show(id); } });
  }
  function redraw(id = cur) {
    const rank = titleOf(c), wide = list.length > 5, p = page(), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    for (const l of p.links) { const e = document.createElementNS(NS, 'path'), n = c.skills[l.from] || 0; e.setAttribute('d', wire(p, l)); e.setAttribute('class', n >= l.need ? 'lit' : ''); e.dataset.to = l.to; svg.append(e); }
    paint(head, [
      h('div', { class: 'sk-bar' }, list.length > 1 && key('Q', 'L'), h('div', { class: 'row crew', data: { cycle: 1 } }, list.map((x) => btn([slot(charFace(x, 2), { color: x === c ? '#f2c65c' : undefined }), (!wide || x === c) && h('span', { text: x.name }), x.sp > 0 && x !== c && h('i', { class: 'dot', title: '残りSPあり' })], () => { c = x; for (const k in last) delete last[k]; cur = pages()[at].cards.find((k) => !k.part).id; side.replaceChildren(); redraw(); show(cur); }, { class: 'tab', k: `c${x.id}`, pressed: x === c, aria: `${x.name} ${JOBS[x.job].name} Lv${x.lv} 残りSP ${x.sp}` }))), list.length > 1 && key('E', 'R'), h('span', { class: 'grow' }), btn('戻る', end, { class: 'tab', k: 'back', se: 'back' })),
      h('div', { class: 'sk-bar' }, h('span', { text: `${JOBS[c.job].name}　Lv${c.lv}` }), h('span', { style: `color:${rank ? rank.path.color : 'var(--sub)'}`, text: rank ? rank.text : '駆け出し' }), h('span', { class: 'grow' }), btn(['元に戻す', key('U', 'X')], back, { class: 'tab', k: 'undo', se: null, off: c.log?.length ? false : NOTHING }), !field && btn('習得をやり直す', async () => { if (await ask(`${c.name}のスキルをすべて忘れ、SPに戻します。合体技も使用できなくなります。「元に戻す」で、忘れる前の状態に戻せます。よろしいですか？`, 'はい', 'いいえ', 'forget')) { forget(c); store(); side.replaceChildren(); redraw(); show(cur); } }, { class: 'tab', k: 'reset', off: Object.values(c.skills).reduce((t, n) => t + n, 0) > 0 ? false : 'SPを使用して習得したスキルはありません。' }), h('span', { class: `sp ${c.sp ? 'on' : ''}` }, '残りSP', h('b', { text: c.sp }))),
    ]);
    paint(tabs, pages().map((x, i) => { const n = x.key === 'fuse' ? 0 : spots(x), got = x.key === 'fuse' && x.cards.filter((k) => !k.part && fused(c, k.id)).length; return btn([x.name, x.key === 'fuse' && h('small', { text: `${got}/${x.cards.length / 3}` }), n > 0 && h('i', { class: 'dot', title: '習得できるスキルあり' })], () => turnTo(i), { class: 'sk-tab', k: `tab-${x.key}`, selected: i === at, style: `--c:${x.color}` }); }));
    cur = id; map.style.setProperty('--c', p.color); map.style.setProperty('--cols', p.cols); map.dataset.page = p.key;
    paint(map, [...p.rows.map(([a, b], i) => h('div', { class: 'tier', style: `top:${i / p.rows.length * 100}%;height:${100 / p.rows.length}%` }, a && h('span', null, a, h('small', { text: b })))), h('div', { class: 'plot' }, svg, p.cards.map((k) => card(p, k)))]);
    if (side.childNodes.length || document.activeElement === document.body) show(cur);
  }
  const UNDO = ['Undo', 'KeyU', 'PadX'], LESS = ['Minus', 'NumpadSubtract', 'PadMinus'], DIR = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  function keys(e) {
    if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat) { play(); return true; }
    if (UNDO.includes(e.code)) { if (!e.repeat) back(); return true; } if (LESS.includes(e.code)) { if (!e.repeat) drop(cur); return true; }
    if (DIR[e.code]) return edge(DIR[e.code]); if (e.code === 'PadZL' || e.code === 'PadZR') { if (!e.repeat) { const to = at + (e.code === 'PadZL' ? -1 : 1); if (pages()[to]) { se('tab'); turnTo(to); } } return true; }
    const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (n && !e.repeat) { se('tab'); turnTo(n[1] - 1); return true; } return false;
  }
  map.addEventListener('pointerdown', (e) => { touched = e.pointerType === 'mouse' ? null : cur; }, true);
  const node = h('div', { class: 'skills' }, head, tabs, map, side, tips(['Enter', 'A', '習得'], ['R', 'Y', '技の実演'], ['1〜5', 'ZL ZR', '系統の切り替え'], ['Esc', 'B', '戻る']));
  redraw(); app.draw = frame; open(node, { back: end, keys }); show(cur); focus(cur);
}
