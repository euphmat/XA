// 行動順の表示。画面の上端に、行動中の者、現在のターンの残り、次のターンの順で、左から並べる
import { h } from './ui.js';
import { drawToken } from './faces.js';
import { alive } from './battle.js';

/** 顔の大きさと、並べる間隔（px）。行動中の者ほど大きく、次のターンは小さく表示する */
const SIZE = { now: 72, wait: 54, next: 36 }, STEP = { wait: 60, next: 41 };
const LEFT = 24, MID = 52, GAP = 14, LABEL = 96;

export function makeTimeline(B) {
  const label = h('span', { class: 'then', 'aria-hidden': 'true', text: '次のターン' }), node = h('div', { class: 'line', role: 'list', 'aria-label': '行動順' }, label);
  let items = [];

  function layout() {
    const seat = { now: 0, wait: 0, next: 0 }, rest = items.filter((x) => x.zone === 'wait').length, from = LEFT + SIZE.now + GAP, end = from + rest * STEP.wait + (rest ? GAP - 6 : 0);
    label.style.left = `${end}px`;
    for (const x of items) { const d = SIZE[x.zone], n = seat[x.zone]++; x.el.style.cssText = `width:${d}px;height:${d}px;top:${MID - d / 2}px;left:${{ now: LEFT, wait: from + n * STEP.wait, next: end + LABEL + n * STEP.next }[x.zone]}px`; }
  }
  function drop(x, how) { x.el.classList.add(how); setTimeout(() => x.el.remove(), 420); }
  /** 同種の敵を区別する文字。名前の末尾に付いている場合だけ表示する */
  const letter = (u) => u.side === 'f' && /[A-H]$/.test(u.name) && h('i', { text: u.name.at(-1) });

  /** 現在の行動順に合わせて表示を更新する。行動を終えた者は左へ去り、残りの者が順に詰める */
  function show() {
    const list = [...B.queue.map((u, n) => [B.queue.includes(u, n + 1) ? `${B.turn}+` : B.turn, u, n ? 'wait' : 'now']), // 追加の行動（＋）と、本来の行動を区別する
      ...B.next.filter(alive).map((u) => [B.turn + 1, u, 'next'])], old = new Map(items.map((x) => [x.key, x]));
    items = list.map(([turn, u, zone]) => {
      const key = `${turn}${u.side}${u.i}`, x = old.get(key) || { key, u, face: h('canvas') }; old.delete(key); x.el ||= h('div', { class: 'token', role: 'listitem', 'aria-label': u.name }, x.face, letter(u));
      if (x.zone !== zone) { if (!x.zone || zone === 'now') drawToken(x.face, u, zone === 'now'); x.zone = zone; x.el.classList.toggle('on', zone === 'now'); x.el.classList.toggle('next', zone === 'next'); } x.el.classList.toggle('broken', u.broken > 0); if (!x.el.isConnected) node.append(x.el); return x;
    });
    for (const x of old.values()) drop(x, 'done'); layout();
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
