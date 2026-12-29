// スキル画面。1職業の全スキルを、1画面のスキルツリーに並べる。区画と札の位置は tree-map.js、技の実演は demo.js
import { app, store } from './app.js';
import { h, btn, key, tips, open, close, paint, ask, deny, toast, burst, hover } from './ui.js';
import { se } from './sound.js';
import { icon, elem, slot } from './icons.js';
import { charFace } from './faces.js';
import { JOBS, SKILLS, ELEMENTS, TIERS, PATHS } from './data.js';
import { canLearn, learn, lower, undo, leaning, forget, needs, parts, fused, titleOf, derive, levelsOf, readyOf } from './chars.js';
import { fusesOf } from './skills.js';
import { mastered } from './rite.js';
import { APEX } from './apex.js';
import { skillOf } from './powers.js';
import { figures, growthText, apexText, fuseText, gearNotes, lockText, changeText } from './skill-text.js';
import { GROWTH } from './growth.js';
import { zonesOf, zoneOf, wire, sizeOf, BANDS, bandAt } from './tree-map.js';
import { rich } from './text.js';
import { makeDemo, playable } from './demo.js';
import { voice } from './motion.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 習得の状況。off=条件が不足, can=習得可能, on=習得済み, max=最大, dead=習得済みで、条件を満たさなくなったため使用できない */
export function stateOf(c, id, has = levelsOf(c)) {
  if (SKILLS[id].fuse) return fused(c, id, has) ? 'max' : 'off'; const n = c.skills[id] || 0;
  return n && !has[id] ? 'dead' : n >= SKILLS[id].max ? 'max' : n ? 'on' : needs(c, id, has).every((x) => x.ok) ? 'can' : 'off';
}
/** 札と見出しの格。階級が上がるほど、札とアイコンが大きく、色が深くなる（tree.css） */
export const rankOf = (id) => (SKILLS[id].fuse ? 'rk6' : `rk${SKILLS[id].tier}`);
/** 習得レベルの目盛り。plus は、装備による加算 */
const pips = (n, max, plus = 0) => h('span', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: max + plus }, (_, i) => h('i', { class: i >= max ? 'gear' : i < n ? 'on' : '' })));
/** 文字の幅の合計。英数字は、全角の半分として数える。長い名称を、札の幅に収めるために使用する */
const emOf = (t) => [...t].reduce((n, x) => n + (x < '\u0100' ? .5 : 1), 0);
const NOTHING = '取り消せる操作は、ありません。', NS = 'http://www.w3.org/2000/svg';

/** list は、切り替えの対象とする仲間。field は探索中（習得のやり直しは不可） */
export function skillSheet(list, field = false, who) {
  let c = who || list.find((x) => x.sp > 0) || list[0], cur = null, demo = null, big = null, turn = 0, touched = null, has = {}, d = null;
  const last = {}, stage = document.getElementById('stage'), head = h('div', { class: 'sk-head' }), map = h('div', { class: 'sk-map' }), side = h('div', { class: 'sk-info' }), before = app.draw;
  const zones = () => zonesOf(c.job), cardOf = (k) => map.querySelector(`[data-k="${k}"]`), focus = (k) => cardOf(k)?.focus({ preventScroll: true });
  const end = () => { turn++; voice.on = true; app.draw = before; close(); }, frame = (_, now) => (big || demo)?.frame(now);
  /** 習得または強化できるスキル。区画ごとに、上の段から順に並べる */
  const learnable = () => zones().flatMap((z) => z.cards).filter((k) => !SKILLS[k.id].fuse && canLearn(c, k.id)).map((k) => k.id);
  /** 最初に選択するスキル。習得できるものを優先する */
  const start = () => learnable()[0] || PATHS[c.job][0].ids[0];

  /* ---- 説明と実演 ---- */
  /** 現在と次の性能を、項目の名前で突き合わせる。節目により、項目が増える場合がある。[[項目, 現在, 次], ...] */
  function rows(now, next) { const m = new Map(); for (const [l, i] of [[now, 1], [next, 2]]) for (const [k, v] of l || []) { if (!m.has(k)) m.set(k, [k, '', '']); m.get(k)[i] = v; } return [...m.values()]; }
  /** 節目とMAXボーナスの一覧。lv は、装備の加算を含めたレベル。MAXボーナスは、SPで最大まで習得した場合だけ発動する */
  function steps(id, lv) {
    const s = SKILLS[id], x = apexText(id), l = Object.entries(GROWTH[id] || {}).map(([k, a]) => [`Lv${k}`, rich(growthText(id, a).join('。')), lv >= +k]); if (x) l.push(['MAX', [h('b', { text: x.name }), '　', rich(x.text)], s.fuse ? fused(c, id, has) : mastered(c, id), 'apex']);
    return l.length > 0 && h('div', { class: 'steps' }, l.map(([k, t, ok, cls]) => h('div', { class: `${ok ? 'ok' : ''} ${cls || ''}` }, h('em', { text: k }), h('span', { class: 'grow' }, t))), x && h('p', { class: 'small', text: `条件：${s.fuse ? '' : `SPでLv${s.max}まで習得、`}3段階のブースト` }));
  }
  /** この先の技と、必要なLv。名称は、ツリーの点線の縁の札で確認できるため、アイコンだけを1行に並べる */
  function ahead(id) {
    const n = has[id] || 0, l = [...PATHS[c.job].flatMap((x) => x.ids).filter((k) => SKILLS[k].req?.[id]).map((k) => [k, SKILLS[k].req[id]]), ...fusesOf(c.job).filter((k) => SKILLS[k].fuse.includes(id)).map((k) => [k, SKILLS[id].max, true])];
    return l.length > 0 && h('div', { class: 'ahead' }, h('h3', { text: 'この先の技' }), l.map(([k, need, art]) => h('span', { class: `${n >= need ? 'ok' : ''} ${art ? 'art' : ''}`, title: SKILLS[k].name, 'aria-label': `${SKILLS[k].name} Lv${need}` }, icon(k, 1), `Lv${need}`)));
  }
  /** 習得の条件の一覧。現在のLvと必要なLvを並べる。装備の加算によって満たしている条件は、色で区別する */
  const terms = (l) => h('ul', { class: 'terms' }, l.map((x) => h('li', { class: x.ok ? (x.gear ? 'gear' : 'ok') : 'bad' }, icon(x.id || 'm_exp', 1), h('span', { class: 'grow', text: x.id ? SKILLS[x.id].name : '冒険者のレベル' }), h('span', { text: `${x.now}/${x.need}` }))));
  function show(id) {
    const fresh = cur !== id || !side.childNodes.length; cur = id; last[zones()[zoneOf(c.job, id)].key] = id; trace(id);
    const s0 = SKILLS[id], art = !!s0.fuse, n = art ? 1 : c.skills[id] || 0, plus = art ? 0 : d.plus[id] || 0, at = (k) => k + plus, s = skillOf(d, id, at(n)), st = stateOf(c, id, has), notes = gearNotes(c, d, id), rear = s.type === 'rear', wait = art ? parts(c, id, has) : needs(c, id, has), ready = !art && canLearn(c, id), byGear = wait.some((x) => x.gear);
    const now = n ? figures(id, at(n), s, n) : null, next = !art && n < s.max ? figures(id, at(n + 1), skillOf(d, id, at(n + 1)), n + 1) : null, box = playable(s) ? (!fresh && side.querySelector('.mini')) || h('div', { class: 'mini', onclick: () => play() }) : null, lv = (k) => `Lv${k}${plus ? `＋${plus}` : ''}`;
    const word = st === 'dead' ? '前提のスキルのLvが不足しているため、使えません。習得した内容は保持しています。' : art ? (st === 'max' ? '条件を満たしている間、SPなしで使えます。' : '') : byGear ? '装備の加算で条件を満たしています。装備を外すと、使用できなくなります。' : '', shut = st !== 'dead' && !ready && !art && lockText(c, id);
    paint(side, [
      h('div', { class: 'who' }, h('div', { class: `top ${rankOf(id)}` }, icon(id, 2), h('div', { class: 'grow' }, h('h2', { text: s.name }), h('div', { class: 'kind' }, art ? '合体技' : `${TIERS[s.tier].name}　${rear ? '後衛で発動' : s.type === 'passive' ? '常時発動' : '使用'}`, s.elem && s.type !== 'passive' && h('span', null, elem(s.elem), ELEMENTS[s.elem])))), box || h('div', { class: 'calm' }, icon(id, 4))),
      h('div', { class: 'what' }, h('p', { class: 'desc', rich: s.desc }), rear && h('p', { class: 'when' }, h('b', { text: 'きっかけ' }), rich(s.when), s.once ? '（1ターンに1度）' : ''), notes.map((x) => h('p', { class: 'uniq-note', rich: `ユニーク効果「${x.name}」：${x.text}` })),
        h('table', { class: 'fig' }, !art && h('tr', null, h('td'), h('td', { text: n ? lv(n) : '' }), h('td', { text: next ? lv(n + 1) : '' })), rows(now, next).map(([k, a, b]) => h('tr', null, h('td', { text: k }), h('td', { text: a }), h('td', { class: next && a !== b ? 'good' : '', text: b }))))),
      h('div', { class: 'plan' }, [steps(id, st === 'dead' ? 0 : has[id] || 0), ahead(id)].filter(Boolean)),
      h('div', { class: 'act' }, !art && h('div', { class: `now ${st}` }, h('span', null, 'Lv', h('b', { text: n }), plus > 0 && n > 0 && h('i', { text: `＋${plus}` }), h('small', { text: `/${s.max}` })), pips(n, s.max, n ? plus : 0)),
        wait.length > 0 && terms(wait), word && h('p', { class: st === 'dead' ? 'bad' : byGear ? 'gear' : '', text: word }), shut && !(wait.some((x) => !x.ok)) && h('p', { text: shut }), h('span', { class: 'grow' }),
        ready && btn([n ? '強化する' : '習得する', h('small', { text: 'SP 1' })], () => gain(id), { class: 'go', skip: true, se: null }), !art && n > 0 && btn(['Lvを1つ下げる', key('−', '−')], () => drop(id), { class: 'less', skip: true, se: null, off: held(id) })),
    ]);
    for (const e of side.children) { e.classList.remove('tight'); if (e.scrollHeight > e.clientHeight + 1) e.classList.add('tight'); }
    if (fresh) preview();
  }
  /** 選択中のスキルの前提と、この先の技を、線と札の縁で示す */
  function trace(id) {
    const s = SKILLS[id], up = s.fuse || Object.keys(s.req || {}); for (const e of map.querySelectorAll('path')) { e.classList.toggle('to', e.dataset.to === id); e.classList.toggle('from', e.dataset.from === id); }
    for (const e of map.querySelectorAll('.node')) { const k = e.dataset.k; e.classList.toggle('root', up.includes(k)); e.classList.toggle('next', !!(SKILLS[k].req?.[id] || SKILLS[k].fuse?.includes(id))); }
  }
  /** 小さな実演。選択が落ち着いてから始め、音を鳴らさずに繰り返す。MAXボーナスを使用できる場合は、交互に表示する */
  async function preview() {
    const mine = ++turn, box = side.querySelector('.mini'), id = cur; demo = null; if (!box) return; box.replaceChildren(h('span', { class: 'cue' }, '実演', key('R', 'Y'))); if (still()) return;
    await new Promise((r) => setTimeout(r, 380)); const here = c;
    for (let i = 0; mine === turn && here === c; i++) { const peak = i % 2 === 1 && mastered(c, id) && (!SKILLS[id].fuse || fused(c, id)), v = makeDemo(c, id, { rows: 220, foot: 160 }, peak); v.frame(performance.now()); demo = v; box.querySelector('.arena')?.remove(); box.prepend(v.view); voice.on = false; await v.play(); }
  }
  /** 画面全体での実演。peak は、3段階のブーストとMAXボーナスの実演から始める場合 */
  function play(peak = false) {
    const id = cur, s = SKILLS[id]; if (!playable(s)) { deny('常時発動のスキルのため、実演はありません。'); return; }
    // 下端の説明欄を除いた範囲を、舞台とする。背景は最大 300 行のため、余りは説明欄に充てる
    const all = Math.round(stage.clientHeight / 4), rows = Math.min(300, all - 34), deck = all - rows, x = apexText(id);
    turn++; demo = null; voice.on = true; let busy = false; const view = h('div', { class: 'field', style: `bottom:${deck * 4}px` }), box = h('div', { class: 'demo' }, view), leave = () => { big = null; voice.on = true; close(); preview(); };
    const run = async (up) => { if (busy) return; busy = true; const v = makeDemo(c, id, { rows, foot: rows - 120 }, up); v.frame(performance.now()); big = v; view.replaceChildren(v.view); await v.play(); busy = false; };
    box.append(h('div', { class: 'deck', style: `height:${deck * 4}px` }, icon(id, 2), h('div', { class: 'grow' }, h('h2', { text: `技の実演　${s.name}` }), h('div', { class: 'sub', text: x ? `MAXボーナス「${x.name}」は、最大まで習得したスキルを、3段階のブーストで使うと発動します。` : s.desc })), h('div', { class: 'row', style: 'flex:none' }, btn(['もう一度', key('R', 'Y')], () => run(false), { class: 'tab', first: true, se: null }), x && btn(['MAXボーナスを表示', key('F', 'X')], () => run(true), { class: 'tab', se: null }), btn(['戻る', key('Esc', 'B')], leave, { class: 'tab', se: 'back' }))));
    open(box, { back: leave, keys: (e) => { const k = { KeyR: 0, PadY: 0, KeyF: 1, PadX: 1 }[e.code]; if (k === undefined || e.repeat || k && !x) return false; run(!!k); return true; } }); run(peak);
  }

  /* ---- 習得 ---- */
  async function gain(id) {
    const had = readyOf(c), could = learnable(); if (!learn(c, id)) { deny(lockText(c, id) || '習得できません。'); focus(id); return; }
    se('learn'); store(); redraw(id); focus(id); const e = cardOf(id); if (e) { e.classList.add('bloom'); burst(e); }
    for (const k of learnable()) if (!could.includes(k)) cardOf(k)?.classList.add('fresh'); // 新たに習得できるようになったスキルを知らせる
    const art = fusesOf(c.job).find((k) => !had.includes(k) && fused(c, k)), top = (c.skills[id] || 0) >= SKILLS[id].max;
    if (art) { se('levelup'); if (await ask(`${SKILLS[art].fuse.map((k) => `「${SKILLS[k].name}」`).join('と')}の条件を満たし、合体技「${SKILLS[art].name}」を使用できるようになりました。技の実演を表示しますか？`, '表示する', '閉じる')) { go(art); play(); } }
    else { const text = changeText(c, had, id) || (top && APEX[id] ? `MAXボーナス「${APEX[id].name}」が、3段階のブーストで発動するようになりました。` : ''); if (text) toast(text); }
  }
  /** 前提となっているため、Lvを下げられない理由。下げられる場合は false */
  const held = (id) => { const l = leaning(c, id).map((k) => `「${SKILLS[k].name}」`); return l.length > 0 && `${l.join('と')}の習得の条件となっているため、下げられません。`; };
  const level = (id) => { const n = c.skills[id] || 0; return n ? `「${SKILLS[id].name}」をLv${n}に戻しました。` : `「${SKILLS[id].name}」を未習得に戻しました。`; };
  /** 直前の操作を1つ取り消し、対象のスキルを表示する */
  function back() {
    const had = readyOf(c), r = undo(c); if (!r) { deny(NOTHING); redraw(); return; }
    se('undo'); store(); const stay = document.activeElement?.dataset.k === 'undo', id = r.all ? cur : r.id; redraw(id); // ボタンから操作した場合は、続けて取り消せるよう、選択位置を維持する
    if (stay) head.querySelector('[data-k=undo]').focus(); else focus(id); if (!r.all) cardOf(id)?.classList.add('bloom'); toast(r.all ? 'やり直す前の習得状況に戻しました。' : `${level(id)}${changeText(c, had, id)}`);
  }
  /** 選択中のスキルのLvを1つ下げる */
  function drop(id) {
    const s = SKILLS[id]; if (s.fuse) { deny('合体技のLvは、変更できません。'); return; } if (!c.skills[id]) { deny('習得していないスキルです。'); return; } const why = held(id); if (why) { deny(why); return; }
    const had = readyOf(c); lower(c, id); se('undo'); store(); redraw(id); focus(id); toast(`${c.skills[id] ? `「${s.name}」をLv${c.skills[id]}に下げました。` : level(id)}${changeText(c, had, id)}`);
  }
  /** 札を決定した場合の処理。指で触れた場合は、1度目は選択だけとし、選択中の札に再度触れると習得する */
  function pick(id) {
    const tap = touched; touched = null; if (tap && tap !== id) { focus(id); show(id); se('move'); return; }
    if (cur !== id) go(id); if (!SKILLS[id].fuse) gain(id); else if (fused(c, id)) { se('ok'); play(); } else deny(fuseText(parts(c, id)));
  }

  /* ---- 移動 ---- */
  /** スキルを選択する */
  function go(id) { show(id); focus(id); }
  /** 前後の、習得できるスキルを選択する */
  function leap(dir) {
    const l = learnable(); if (!l.length) { deny(c.sp ? '現在、習得できるスキルはありません。' : 'SPが不足しています。レベルが上がると獲得できます。'); return; }
    const i = l.indexOf(cur), all = zones().flatMap((z) => z.cards.map((k) => k.id)), at = all.indexOf(cur), to = i >= 0 ? l[(i + dir + l.length) % l.length] : dir > 0 ? l.find((k) => all.indexOf(k) > at) || l[0] : l.findLast((k) => all.indexOf(k) < at) || l.at(-1); se('tab'); go(to);
  }
  /** 区画の、直前に選択していたスキルを選択する */
  function jump(i) { const z = zones()[i]; if (!z) return; se('tab'); go(last[z.key] || z.cards[0].id); }

  /* ---- 画面の構成 ---- */
  function card(k) {
    const { id } = k, s = SKILLS[id], [w, t] = sizeOf(id), st = stateOf(c, id, has), n = c.skills[id] || 0, plus = n && st !== 'dead' ? d.plus[id] || 0 : 0, ready = !s.fuse && canLearn(c, id), low = !s.fuse && needs(c, id, has).find((x) => x.lv && !x.ok), rank = rankOf(id), large = rank > 'rk4';
    const mark = st === 'dead' ? h('span', { class: 'st dead', text: '使用不可' }) : s.fuse ? h('span', { class: `st ${st === 'max' ? 'full' : ''}`, text: st === 'max' ? '使用可' : `条件 ${parts(c, id, has).filter((x) => x.ok).length}/2` }) : st === 'can' && ready ? h('span', { class: 'st can', text: '習得可' }) : low ? h('span', { class: 'st wait' }, icon('s_lock', 1), `Lv${low.need}`) : h('span', { class: `st ${st === 'max' ? 'full' : ''}` }, st === 'max' ? 'MAX' : [h('b', { text: n }), !plus && `/${s.max}`], plus > 0 && h('i', { text: `＋${plus}` }));
    const feet = s.fuse ? h('span', { class: 'from' }, parts(c, id, has).map((x) => h('span', { class: x.ok ? 'ok' : '' }, icon(x.id, 1), `${x.now}/${x.need}`))) : pips(n, s.max, plus);
    const aria = `${s.name}${s.fuse ? '' : ` 習得レベル ${n}／${s.max}${plus ? `、装備により＋${plus}` : ''}`}${st === 'dead' ? ' 使えません' : ready ? (n ? ' 強化できます' : ' 習得できます') : st === 'off' ? ' 条件が不足' : ''}`;
    return btn([icon(id, large ? 3 : 2), h('span', { class: 'nm' }, h('span', { style: `--w:${emOf(s.name)}`, text: s.name })), mark, feet, s.elem && s.type !== 'passive' && elem(s.elem), n > 0 && ready && h('i', { class: 'up', title: '強化できます' }), gearNotes(c, d, id).length > 0 && h('i', { class: 'gem star', title: 'ユニーク効果あり' })], () => pick(id),
      { class: `node ${rank} ${st} ${ready ? 'ready' : ''}`, k: id, first: id === cur, se: null, style: `left:${k.x}px;top:${+(k.y * 100).toFixed(2)}%;width:${w}px;height:${t}px`, aria, onsee: () => { if (cur !== id || !side.childNodes.length) show(id); } });
  }
  function links(z) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    // 条件を満たした線を、上に重ねる
    for (const [l, cls] of z.links.map((l) => [l, (has[l.from] || 0) < l.need ? '' : c.skills[l.from] < l.need ? 'lit gear' : 'lit']).sort((a, b) => a[1].length - b[1].length)) { const e = document.createElementNS(NS, 'path'); e.setAttribute('d', wire(z, l)); e.setAttribute('class', cls); e.dataset.from = l.from; e.dataset.to = l.to; svg.append(e); }
    return svg;
  }
  function zone(z, i) {
    const all = z.cards.filter((k) => !SKILLS[k.id].fuse), got = z.key === 'fuse' ? z.cards.filter((k) => fused(c, k.id, has)).length : all.filter((k) => c.skills[k.id]).length;
    return h('section', { class: 'zone', data: { zone: z.key }, style: `--c:${z.color};--grow:${z.grow}` }, h('h3', null, h('span', { text: z.name }), h('small', { text: `${got}/${z.cards.length}` })), h('div', { class: 'plot' }, i < 3 && BANDS.map((b) => { const [t, r] = bandAt(b); return h('i', { class: `band ${c.lv < b.lv ? 'shut' : ''}`, style: `top:${t * 100}%;height:${r * 100}%` }); }), z.links.length > 0 && links(z), z.cards.map(card)));
  }
  function redraw(id = cur) {
    d = derive(c); has = d.has; const rank = titleOf(c), wide = list.length > 5, n = learnable().length;
    paint(head, [
      h('div', { class: 'sk-bar' }, list.length > 1 && key('Q', 'L'), h('div', { class: 'row crew', data: { cycle: 1 } }, list.map((x) => btn([slot(charFace(x, 2), { color: x === c ? '#f2c65c' : undefined }), (!wide || x === c) && h('span', { text: x.name }), x.sp > 0 && x !== c && h('i', { class: 'dot', title: '残りSPあり' })], () => { c = x; for (const k in last) delete last[k]; side.replaceChildren(); redraw(start()); show(cur); }, { class: 'tab', k: `c${x.id}`, pressed: x === c, aria: `${x.name} ${JOBS[x.job].name} Lv${x.lv} 残りSP ${x.sp}` }))), list.length > 1 && key('E', 'R'), h('span', { class: 'grow' }), btn('戻る', end, { class: 'tab', k: 'back', se: 'back' })),
      h('div', { class: 'sk-bar' }, h('span', { text: `${JOBS[c.job].name}　Lv${c.lv}` }), h('span', { style: `color:${rank ? rank.path.color : 'var(--sub)'}`, text: rank ? rank.text : 'ビギナー' }), h('span', { class: 'grow' }), btn(['元に戻す', key('U', 'X')], back, { class: 'tab', k: 'undo', se: null, off: c.log?.length ? false : NOTHING }), !field && btn('習得をやり直す', async () => { if (await ask(`${c.name}のスキルをすべて忘れ、SPに戻します。合体技も使用できなくなります。「元に戻す」で、忘れる前の状態に戻せます。よろしいですか？`, 'はい', 'いいえ', 'forget')) { forget(c); store(); side.replaceChildren(); redraw(); show(cur); } }, { class: 'tab', k: 'reset', off: Object.values(c.skills).reduce((t, v) => t + v, 0) > 0 ? false : 'SPを使って習得したスキルはありません。' }),
        btn(['習得・強化', h('b', { text: n }), key('C', 'ZR')], () => leap(1), { class: `tab count ${n ? 'on' : ''}`, k: 'leap', se: null, aria: `習得または強化できるスキル ${n}種。次の候補を選択します` }), h('span', { class: `sp ${c.sp ? 'on' : ''}` }, icon('s_sp'), '残りSP', h('b', { text: c.sp }))),
    ]);
    cur = id; paint(map, [h('div', { class: 'tiers' }, BANDS.map((b) => { const [t, r] = bandAt(b), shut = c.lv < b.lv; return h('div', { class: shut ? 'shut' : '', style: `top:${t * 100}%;height:${r * 100}%` }, h('span', { text: b.name }), b.lv > 1 && h('small', { text: `Lv${b.lv}` }), shut && icon('s_lock', 1)); })), zones().slice(0, 3).map(zone), h('div', { class: 'extra' }, zones().slice(3).map((z, i) => zone(z, i + 3)))]);
    trace(cur); if (side.childNodes.length || document.activeElement === document.body) show(cur);
  }
  const UNDO = ['Undo', 'KeyU', 'PadX'], LESS = ['Minus', 'NumpadSubtract', 'PadMinus'], LEAP = { PadZL: -1, PadZR: 1, KeyC: 1, KeyV: -1 };
  function keys(e) {
    if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat) { play(); return true; }
    if (UNDO.includes(e.code)) { if (!e.repeat) back(); return true; } if (LESS.includes(e.code)) { if (!e.repeat) drop(cur); return true; } if (LEAP[e.code]) { if (!e.repeat) leap(LEAP[e.code]); return true; }
    const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n && !e.repeat) { jump(n[1] - 1); return true; } return false;
  }
  // 札に重ねたマウスが、短い間とどまった場合に選択する。説明欄のボタンへ移動する途中で、通過した札に選択が移らないようにする
  let dwell = 0; map.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !e.target.matches?.('.node')) return; e.stopImmediatePropagation(); const n = e.target;
    hover(() => { clearTimeout(dwell); dwell = setTimeout(() => { if (n.isConnected && n.matches(':hover') && document.activeElement !== n) { n.focus({ preventScroll: true }); se('move'); } }, 130); })(e);
  }, true);
  map.addEventListener('pointerdown', (e) => { touched = e.pointerType === 'mouse' ? null : cur; }, true);
  const node = h('div', { class: 'skills' }, head, map, side, tips(['Enter', 'A', '習得'], ['C', 'ZL ZR', '習得できるスキルへ移動'], ['R', 'Y', '技の実演'], ['−', '−', 'Lvを下げる'], ['U', 'X', '元に戻す'], ['Esc', 'B', '戻る']));
  cur = start(); redraw(); app.draw = frame; open(node, { back: end, keys }); show(cur); focus(cur);
}
