// 行動順の表示。画面の上部に、行動中の者、現在のターンの残り、次のターンの順で、左から並べる
import { h } from './ui.js';
import { drawToken, TOKEN } from './faces.js';
import { alive } from './battle.js';

// 配置。STEP は間隔で、[顔の絵のドット数, 上限の px]。画面の倍率によってドットの大きさが変わるため、上限を設けて画面内に収める
const LEFT = 12, REST = 356, LABEL = 80, MID = 60, Z = { now: 4, wait: 3, next: 2 }, STEP = { wait: [23, 74], next: [21, 51] };
const step = (zone, n) => `${n} * min(${STEP[zone][0]} * var(--p${Z[zone]}), ${STEP[zone][1]}px)`;

export function makeTimeline(B) {
  const who = h('div', { class: 'now' }), soon = h('div', { class: 'flag soon', 'aria-hidden': 'true', text: '次' }), label = h('div', { class: 'flag', 'aria-hidden': 'true' }, h('span', { text: '次の' }), h('span', { text: 'ターン' })), node = h('div', { class: 'line', role: 'list', 'aria-label': '行動順' }, who, soon, label);
  let items = [], actor = null;

  function layout() {
    const seat = { now: 0, wait: 0, next: 0 }, rest = items.filter((x) => x.zone === 'wait').length, end = rest ? `${REST + 10}px + ${step('wait', rest)} + 4 * var(--p3)` : `${REST - 40}px`;
    who.style.left = `calc(${LEFT + 8}px + ${TOKEN.w} * var(--p${Z.now}))`; soon.style.opacity = rest ? 1 : 0; label.style.left = `calc(${end})`;
    for (const x of items) {
      const p = `var(--p${Z[x.zone]})`, n = seat[x.zone]++; x.el.style.cssText = `width:calc(${TOKEN.w} * ${p});height:calc(${TOKEN.h} * ${p});image-rendering:var(--i${Z[x.zone]});top:calc(${MID}px - 13 * ${p});left:${x.zone === 'now' ? `${LEFT}px` : x.zone === 'wait' ? `calc(${REST}px + ${step('wait', n)})` : `calc(${end} + ${LABEL}px + ${step('next', n)})`}`;
    }
  }
  function drop(x, how) { x.el.classList.add(how); setTimeout(() => x.el.remove(), 420); }

  /** 現在の行動順に合わせて表示を更新する。行動を終えた者は左へ去り、残りの者が順に詰める */
  function show() {
    const list = [...B.queue.map((u, n) => [B.queue.includes(u, n + 1) ? `${B.turn}+` : B.turn, u, n ? 'wait' : 'now']), // 追加の行動（＋）と、本来の行動を区別する
      ...B.next.filter(alive).map((u) => [B.turn + 1, u, 'next'])], old = new Map(items.map((x) => [x.key, x]));
    items = list.map(([turn, u, zone]) => {
      const key = `${turn}${u.side}${u.i}`, x = old.get(key) || { key, u, el: h('canvas', { class: 'token new', role: 'listitem', 'aria-label': u.name }) }; old.delete(key);
      if (x.zone !== zone) { if (!x.zone || zone === 'now') drawToken(x.el, u, zone === 'now'); x.zone = zone; x.el.classList.toggle('on', zone === 'now'); } x.el.classList.toggle('broken', u.broken > 0); if (!x.el.isConnected) node.append(x.el); return x;
    });
    for (const x of old.values()) drop(x, 'done'); layout();
    actor = B.queue[0]; who.className = `now ${actor.side}`; who.replaceChildren(h('div', { class: 'sub', text: { a: '味方の番', s: '召喚獣の番' }[actor.side] || '敵の番' }), h('div', { class: 'n', text: actor.name }));
  }
  return {
    node, show,
    /** 倒れた者を、行動順から取り除く */
    fall({ side, i }) { items = items.filter((x) => { const hit = x.zone !== 'now' && x.u.side === side && x.u.i === i; if (hit) drop(x, 'fell'); return !hit; }); layout(); },
    /** 選択中の対象を、行動順の中でも強調する。該当者がない場合は null を渡す */
    mark(u) { for (const x of items) x.el.classList.toggle('mark', x.u === u); },
    hide() { node.classList.add('off'); },
  };
}
