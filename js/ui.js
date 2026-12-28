// 画面部品と、キーボード操作の共通処理
const $ = (id) => document.getElementById(id);
export function h(tag, p, ...kids) {
  const e = document.createElement(tag);
  for (const k in p || {}) {
    const v = p[k]; if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'data') Object.assign(e.dataset, v); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

/* ---- 重ね合わせの管理。操作できるのは、常に最前面だけ ---- */
const stack = [];
const top = () => stack[stack.length - 1];
const isFocusable = (e) => !e.disabled && e.offsetParent !== null && !e.closest('[inert]');
const focusables = (n) => [...n.querySelectorAll('button, input')].filter(isFocusable);
export function focusFirst(n = top()?.node) { if (!n) return; const l = focusables(n), t = n.querySelector('[data-first]'); (t && isFocusable(t) ? t : l.find((b) => !b.classList.contains('tab') && !b.classList.contains('pad')) || l[0])?.focus({ preventScroll: true }); }
/** 最前面へ重ねる。opts: back（取消時の処理）, keys（独自のキー処理。処理した場合は true） */
export function open(node, opts = {}) {
  const layer = h('div', { class: 'layer' }, node), last = top();
  if (last) { last.focus = document.activeElement; last.node.inert = true; }
  $('ui').append(layer); stack.push({ node: layer, ...opts }); focusFirst(layer);
  return layer;
}
export function close(n = 1) {
  while (n-- > 0 && stack.length) stack.pop().node.remove();
  const t = top(); if (t) { t.node.inert = false; if (t.focus?.isConnected && isFocusable(t.focus)) t.focus.focus({ preventScroll: true }); else focusFirst(t.node); }
}
/** すべて閉じて、新しい画面に切り替える */
export function scene(node, opts) { while (stack.length) stack.pop().node.remove(); return open(node, opts); }
export const depth = () => stack.length;
/** 中身を描き直す。選択位置は data-k で引き継ぐ */
export function paint(box, kids) {
  const a = document.activeElement, inside = box.contains(a), k = inside ? a.dataset.k : null, sc = [...box.querySelectorAll('.scroll')].map((e) => e.scrollTop), old = inside ? focusables(box).indexOf(a) : -1;
  box.replaceChildren(...[kids].flat(9).filter(Boolean)); [...box.querySelectorAll('.scroll')].forEach((e, i) => { e.scrollTop = sc[i] || 0; });
  if (!inside && a !== document.body) return;
  const t = k && [...box.querySelectorAll('[data-k]')].find((e) => e.dataset.k === k);
  if (t && isFocusable(t)) t.focus({ preventScroll: true }); else { const l = focusables(box); (l[Math.min(Math.max(old, 0), l.length - 1)] || l[0])?.focus({ preventScroll: true }); }
}

/** 選択肢。onpick は決定時、onsee は選択時に呼ばれる */
export function btn(label, onpick, o = {}) {
  return h('button', { type: 'button', class: o.class, data: { ...(o.k ? { k: o.k } : {}), ...(o.first ? { first: 1 } : {}) }, 'aria-disabled': o.off ? 'true' : null, 'aria-pressed': o.pressed === undefined ? null : String(o.pressed), 'aria-selected': o.selected === undefined ? null : String(o.selected), 'aria-label': o.aria, style: o.style, onclick: () => { if (o.off) { if (typeof o.off === 'string') toast(o.off); return; } onpick?.(); }, onfocus: o.onsee, onpointerenter: (e) => { if (e.pointerType === 'mouse') e.currentTarget.focus({ preventScroll: true }); } }, label, o.right !== undefined ? h('span', { class: 'r' }, o.right) : null);
}
export const tabs = (list, cur, pick) => h('div', { class: 'row', role: 'tablist' }, list.map(([k, n]) => btn(n, () => pick(k), { class: 'tab', k: `tab-${k}`, selected: k === cur })));
export const bar = (v, m, cls = '') => h('div', { class: `bar ${cls} ${!cls && v / m < .3 ? 'low' : ''}` }, h('i', { style: `width:${Math.max(0, Math.min(100, v / m * 100))}%` }));
export const pips = (n, m) => h('span', { class: 'pips' }, '●'.repeat(n), h('s', null, '○'.repeat(Math.max(0, m - n))));

let tt = 0;
export function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
/** 文章を表示し、確認を待つ */
export function notice(kids, { title, ok = '確認', width = 640, left = (1280 - width) / 2 } = {}) {
  return new Promise((done) => { const end = () => { close(); done(); }; open(h('div', { class: 'win', style: `left:${left}px;width:${width}px;top:50%;translate:0 -50%;max-height:660px;gap:10px` }, title && h('h2', { text: title }), h('div', { class: 'scroll' }, typeof kids === 'string' ? h('p', { text: kids }) : kids), btn(ok, end)), { back: end }); });
}
export function ask(text, yes = 'はい', no = 'いいえ') {
  return new Promise((done) => { const end = (v) => { close(); done(v); }; open(h('div', { class: 'win', style: 'left:340px;width:600px;top:50%;translate:0 -50%;gap:10px' }, h('p', { text }), btn(no, () => end(false), { first: true }), btn(yes, () => end(true))), { back: () => end(false) }); });
}
export async function fade(fn, flash) { const f = $('fade'); if (flash) { f.classList.add('flash'); await new Promise((r) => setTimeout(r, 70)); f.classList.remove('flash'); } f.classList.add('on'); await new Promise((r) => setTimeout(r, 230)); await fn(); await new Promise((r) => setTimeout(r, 40)); f.classList.remove('on'); }

/* ---- キーボード ---- */
const ARROW = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
function move([dx, dy]) {
  const t = top(); if (!t) return; const l = focusables(t.node), a = document.activeElement; if (!l.includes(a)) return focusFirst(t.node);
  const c = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; }, A = c(a); let best = null, bs = 1e9, wrap = null, ws = -1e9;
  for (const e of l) {
    if (e === a) continue; const B = c(e), along = (B.x - A.x) * dx + (B.y - A.y) * dy, off = dx ? Math.max(0, B.r.top - A.r.bottom, A.r.top - B.r.bottom) * 4 + Math.abs(B.y - A.y) : Math.max(0, B.r.left - A.r.right, A.r.left - B.r.right) * 4 + Math.abs(B.x - A.x) * .3;
    if (along > 4) { const s = along + off * 1.4; if (s < bs) { bs = s; best = e; } } else if (dy && along < -4 && off < 80) { const s = -along - off; if (s > ws) { ws = s; wrap = e; } }
  }
  const n = best || wrap; if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
}
export function initKeys() {
  addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; const t = top(); if (!t) return;
    const typing = document.activeElement?.tagName === 'INPUT';
    if (typing) { if (e.code === 'Escape') { e.preventDefault(); t.back?.(); } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); move(ARROW[e.code]); } return; }
    if (t.keys?.(e)) { e.preventDefault(); return; }
    if (ARROW[e.code]) { e.preventDefault(); move(ARROW[e.code]); } else if (e.code === 'Escape' || e.code === 'KeyX' || e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) t.back?.(); } else if (e.code === 'KeyZ' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (e.repeat) return; if (t.node.contains(document.activeElement)) document.activeElement.click(); else focusFirst(t.node); }
  });
  $('stage').addEventListener('contextmenu', (e) => { e.preventDefault(); top()?.back?.(); });
  // 余白を押しても、選択位置を失わないようにする
  $('stage').addEventListener('mousedown', (e) => { if (!e.target.closest('button, input, .scroll')) e.preventDefault(); });
}
