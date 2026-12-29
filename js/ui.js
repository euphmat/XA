// 画面部品と、キーボードおよびコントローラー操作の共通処理
import { icon, slot } from './icons.js';
import { se, orElse } from './sound.js';
import { rich, HEADS } from './text.js';

const $ = (id) => document.getElementById(id);
/** 要素を作成する。text は文字列をそのまま、rich は、意味ごとの色とアイコンを付けて表示する */
export function h(tag, p, ...kids) {
  const e = document.createElement(tag);
  for (const k in p || {}) {
    const v = p[k]; if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k === 'data') Object.assign(e.dataset, v); else if (k === 'text') e.textContent = v; else if (k === 'rich') e.append(...rich(v)); else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

/* ---- 重ね合わせの管理。操作できるのは、常に最前面だけ ---- */
const stack = [];
const top = () => stack[stack.length - 1];
const isFocusable = (e) => !e.disabled && e.tabIndex >= 0 && e.offsetParent !== null && !e.closest('[inert]');
const focusables = (n) => [...n.querySelectorAll('button, input')].filter(isFocusable);
export function focusFirst(n = top()?.node) { if (!n) return; const l = focusables(n), t = n.querySelector('[data-first]'); (t && isFocusable(t) ? t : l.find((b) => !b.classList.contains('tab') && !b.classList.contains('pad')) || l[0])?.focus({ preventScroll: true }); }
/** 最前面へ重ねる。opts: back（取消時の処理）, keys（独自のキー処理。処理した場合は true）, hold（押し続けた場合に、間隔を空けずに繰り返す）, resume（上に重ねた画面が閉じた後の処理） */
export function open(node, opts = {}) {
  const layer = h('div', { class: 'layer' }, node), last = top();
  if (last) { last.focus = document.activeElement; last.node.inert = true; }
  $('ui').append(layer); stack.push({ node: layer, ...opts }); focusFirst(layer);
  return layer;
}
export function close(n = 1) {
  while (n-- > 0 && stack.length) stack.pop().node.remove();
  const t = top(); if (t) { t.node.inert = false; if (t.focus?.isConnected && isFocusable(t.focus)) t.focus.focus({ preventScroll: true }); else focusFirst(t.node); t.resume?.(); }
}
/** すべて閉じて、新しい画面に切り替える */
export function scene(node, opts) { while (stack.length) stack.pop().node.remove(); $('stage')?.style.removeProperty('--low'); return open(node, opts); }
export const depth = () => stack.length;
export const layer = top;
/** 中身を描き直す。選択位置は data-k で引き継ぐ */
export function paint(box, kids) {
  const a = document.activeElement, inside = box.contains(a), k = inside ? a.dataset.k : null, sc = [...box.querySelectorAll('.scroll')].map((e) => e.scrollTop), old = inside ? focusables(box).indexOf(a) : -1;
  box.replaceChildren(...[kids].flat(9).filter(Boolean)); [...box.querySelectorAll('.scroll')].forEach((e, i) => { e.scrollTop = sc[i] || 0; });
  if (!inside && a !== document.body) return;
  const t = k && [...box.querySelectorAll('[data-k]')].find((e) => e.dataset.k === k);
  if (t && isFocusable(t)) t.focus({ preventScroll: true }); else { const l = focusables(box); (l[Math.min(Math.max(old, 0), l.length - 1)] || l[0])?.focus({ preventScroll: true }); }
}

/** 件数の多い一覧で、一度に描画する件数 */
const STEP = 60;
/**
 * 件数の多い一覧。先頭の STEP 件だけを描画し、末尾に近づいた時点で続きを加える。row(項目) は、1件分の要素を返す。
 * shown は、描き直した後も同じ件数を維持するための記録 { n } で、呼び出し側が保持する
 */
export function long(items, row, shown = {}) {
  const box = h('div', { class: 'list scroll' }); let n = 0;
  const add = (to) => { box.append(...items.slice(n, to).flatMap((x) => row(x) || [])); n = shown.n = Math.min(items.length, Math.max(n, to)); };
  const more = () => { if (n < items.length) add(n + STEP); };
  box.addEventListener('scroll', () => { if (box.scrollTop + box.clientHeight > box.scrollHeight - 900) more(); });
  box.addEventListener('focusin', (e) => { let i = 0, x = box.lastElementChild; while (x && i++ < 12) { if (x.contains(e.target)) return more(); x = x.previousElementSibling; } });
  add(Math.max(STEP, shown.n || 0)); return box;
}

/* ---- 選択位置の表示 ----
 * 選択中の項目に .sel を付ける。別のウィンドウを操作している間は、ブラウザーが :focus の適用と focus の通知を止めるため、
 * どちらにも頼らず、document.activeElement の変化を毎フレーム確認する。通知（btn の onsee）は、代わりにここで行う */
let marked = null;
export function mark() {
  const a = document.activeElement, e = $('ui').contains(a) ? a : null; if (e === marked) return;
  marked?.classList.remove('sel'); marked = e; if (!e) return; e.classList.add('sel');
  if (!document.hasFocus()) e.dispatchEvent(new FocusEvent('focus'));
}

/* ---- マウス ---- */
let px = -1, py = -1;
function moved(e) { const m = e.clientX !== px || e.clientY !== py; px = e.clientX; py = e.clientY; if (m) padMode(false); return m; }
/** マウスを重ねて選択する */
function pointAt(e) { if (document.activeElement === e) return; e.focus({ preventScroll: true }); if (document.activeElement === e) se('move'); }
/** 重なった際の処理。静止したマウスの下に画面が現れた場合は、選択位置を奪わないよう無視する */
export const hover = (fn) => (e) => { if (moved(e)) fn(e); };
/** 操作の案内（キー名、ボタン名）を、使用中の機器に合わせて切り替える */
export function padMode(on) { $('stage').classList.toggle('use-pad', on); }
export const key = (kb, pad) => h('span', { class: 'key' }, h('span', { class: 'on-kb', text: kb }), h('span', { class: 'on-pad', text: pad }));

/** 操作の案内を並べる。項目は [キー名, ボタン名, 説明] */
export const tips = (...l) => h('div', { class: 'tips' }, l.filter(Boolean).map(([kb, pad, t]) => h('span', null, key(kb, pad), t)));
/** 見出しの帯。right は右端の補足、id はアイコン。省略した場合は、見出しの文字に対応するアイコン（text.js の HEADS）を使用する */
export const sec = (text, right, id = HEADS[text]) => h('div', { class: 'sec' }, id && icon(id, id.startsWith('s_') ? 2 : 1), text, right !== undefined && h('span', { class: 'r' }, typeof right === 'string' ? rich(right) : right));

/**
 * 選択肢。onpick は決定時、onsee は選択時に呼ばれる。skip は、方向キーによる選択の対象外とする。
 * se は決定時の効果音（null は無音）。onpick の中で別の効果音を鳴らした場合は、そちらを優先する
 */
export function btn(label, onpick, o = {}) {
  return h('button', { type: 'button', class: o.class, data: { ...(o.k ? { k: o.k } : {}), ...(o.first ? { first: 1 } : {}) }, 'aria-disabled': o.off ? 'true' : null, 'aria-pressed': o.pressed === undefined ? null : String(o.pressed), 'aria-selected': o.selected === undefined ? null : String(o.selected), 'aria-label': o.aria, tabindex: o.skip ? -1 : null, style: o.style, onclick: (e) => { if (o.off) { if (typeof o.off === 'string') deny(o.off); return; } if (o.burst) burst(e.currentTarget); orElse(o.se === undefined ? (o.selected ?? o.pressed) === undefined ? 'ok' : 'tab' : o.se, onpick); }, onfocus: o.onsee, onpointerenter: hover((e) => { if (e.pointerType === 'mouse') pointAt(e.currentTarget); }) }, label, o.right !== undefined ? h('span', { class: 'r' }, o.right) : null);
}
/**
 * アイコン付きの札。o には btn の項目のほか、次を指定できる。
 * icon（名前または要素）, sub（補足）, c（基調色）, kind（'tile' 縦長、'slim' 一覧用）, badge（注意を促す印）, z（アイコンの大きさ）
 */
export function plate(label, onpick, o = {}) {
  const kind = o.kind || '', tile = kind.includes('tile'), pic = typeof o.icon === 'string' ? (tile ? icon(o.icon, o.z || 4) : slot(o.icon, { color: o.c, z: o.z })) : o.icon;
  return btn([pic, h('span', { class: 't' }, h('span', { class: 'n' }, label), o.sub ? h('span', { class: 'sub' }, typeof o.sub === 'string' ? rich(o.sub) : o.sub) : null), o.badge ? h('span', { class: 'badge' }, o.badge === true ? '!' : o.badge) : null], onpick, { burst: true, ...o, class: `plate ${kind} ${o.class || ''}`, style: `${o.c ? `--c:${o.c};` : ''}${o.style || ''}` });
}
export const coins = (n, cls = '') => h('span', { class: `coins ${cls}` }, icon('s_gold', 2, 'gl'), h('b', { text: n.toLocaleString('en-US') }), 'G');
export const tabs = (list, cur, pick) => h('div', { class: 'row', role: 'tablist' }, list.map(([k, n, i]) => btn([i && icon(i, 1), n], () => pick(k), { class: 'tab', k: `tab-${k}`, selected: k === cur })));
/** 残量。lag を渡すと、直前の値との差を帯で示す */
export const bar = (v, m, cls = '', lag = v) => { const w = (x) => `width:${Math.max(0, Math.min(100, x / m * 100))}%`; return h('div', { class: `bar ${cls} ${cls ? '' : v / m <= .25 ? 'low' : v / m <= .5 ? 'mid' : ''}` }, h('s', { style: w(lag) }), h('i', { style: w(v) })); };
/** 決定した札から、光の粒を散らす */
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function burst(e, n = 14) {
  if (still() || !e.animate) return; const st = $('stage'), S = st.getBoundingClientRect(), k = S.width / 1280, r = e.getBoundingClientRect(), box = h('div', { class: 'motes', style: `left:${(r.left - S.left) / k}px;top:${(r.top - S.top) / k}px;width:${r.width / k}px;height:${r.height / k}px` }), c = getComputedStyle(e).getPropertyValue('--c') || '#ffd873';
  box.append(h('u')); box.firstChild.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
  for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = 50 + Math.cos(a) * 50, y = 50 + Math.sin(a) * 50, d = 26 + (i * 37 % 40), m = h('i', { style: `left:${x}%;top:${y}%;background:${['#fffbe0', '#ffd873', c][i % 3]}` }); box.append(m); m.animate([{ transform: 'translate(0,0) scale(1.4)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d - 14}px) scale(.3)`, opacity: .2 }], { duration: 380 + i % 4 * 60, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }); }
  st.append(box); setTimeout(() => box.remove(), 640);
}
/** 開いた直後だけ、項目を順に登場させる */
export function enter(e) { if (still()) return e; [...e.children].forEach((x, i) => x.style.setProperty('--i', i)); e.classList.add('enter'); setTimeout(() => e.classList.remove('enter'), 700); return e; }

let tt = 0;
export function toast(text) { const t = $('toast'); t.replaceChildren(...rich(text)); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); }
/** 操作を受け付けられない理由を知らせる */
export function deny(text) { se('no'); toast(text); }
/** 文章を表示し、確認を待つ */
export function notice(kids, { title, ok = '確認', width = 700, left = (1280 - width) / 2, pic } = {}) {
  return new Promise((done) => { const end = () => { close(); done(); }; open(h('div', { class: 'win', style: `left:${left}px;width:${width}px;top:50%;translate:0 -50%;max-height:calc(var(--sh) - 160px);gap:16px` }, title && h('h2', { class: 'cap' }, pic && icon(pic), title), h('div', { class: 'scroll' }, typeof kids === 'string' ? h('p', { rich: kids }) : kids), plate(ok, end, { icon: 'm_ok', c: '#4fa060', kind: 'slim', style: 'width:260px;align-self:center' })), { back: end }); });
}
/** 確認を求める。sound は、承諾した際の効果音 */
export function ask(text, yes = 'はい', no = 'いいえ', sound = 'ok') {
  return new Promise((done) => { const end = (v) => { close(); done(v); }; open(h('div', { class: 'win', style: 'left:320px;width:640px;top:50%;translate:0 -50%;gap:12px' }, h('p', { rich: text }), plate(no, () => end(false), { first: true, icon: 'm_prev', c: '#6c84a8', kind: 'slim', se: 'back' }), plate(yes, () => end(true), { icon: 'm_ok', c: '#4fa060', kind: 'slim', se: sound })), { back: () => end(false) }); });
}
/** 3つ以上の選択肢から1つを選ぶ。list は [表示名, 値, plate の指定]。取消した場合は null */
export function choose(text, list) {
  return new Promise((done) => { const end = (v) => { close(); done(v); }; open(h('div', { class: 'win', style: 'left:320px;width:640px;top:50%;translate:0 -50%;gap:12px' }, h('p', { rich: text }), list.map(([label, v, o], i) => plate(label, () => end(v), { kind: 'slim', first: !i, ...o }))), { back: () => end(null) }); });
}
export async function fade(fn, flash) { const f = $('fade'); if (flash) { f.classList.add('flash'); await new Promise((r) => setTimeout(r, 70)); f.classList.remove('flash'); } f.classList.add('on'); await new Promise((r) => setTimeout(r, 230)); await fn(); await new Promise((r) => setTimeout(r, 40)); f.classList.remove('on'); }

/* ---- キーボードとコントローラー ---- */
const ARROW = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
function move([dx, dy]) {
  const t = top(); if (!t) return; const l = focusables(t.node), a = document.activeElement; if (!l.includes(a)) return focusFirst(t.node);
  const c = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r }; }, A = c(a); let best = null, bs = 1e9, wrap = null, ws = -1e9;
  for (const e of l) {
    if (e === a) continue; const B = c(e), along = (B.x - A.x) * dx + (B.y - A.y) * dy, off = dx ? Math.max(0, B.r.top - A.r.bottom, A.r.top - B.r.bottom) * 4 + Math.abs(B.y - A.y) : Math.max(0, B.r.left - A.r.right, A.r.left - B.r.right) * 4 + Math.abs(B.x - A.x) * .3;
    if (along > 4) { const s = along + off * 1.4; if (s < bs) { bs = s; best = e; } } else if (dy && along < -4 && off < 80) { const s = -along - off; if (s > ws) { ws = s; wrap = e; } }
  }
  const n = best || wrap; if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); se('move'); }
}
/** 仲間や分類の一覧を、前後に切り替える */
function cycle(d) {
  const find = () => { const l = [...(top().node.querySelector('[role=tablist], [data-cycle]')?.querySelectorAll('button') || [])]; return [l, l.findIndex((b) => b.matches('[aria-selected=true], [aria-pressed=true]'))]; };
  const [l, i] = find(); if (l.length < 2 || i < 0) return;
  l[(i + d + l.length) % l.length].click(); const [m, j] = find(); m[j]?.scrollIntoView({ block: 'nearest' });
}
/** 選択位置を含まない説明欄を優先して、上下に動かす */
export function scrollPanel(dy) {
  const l = [...(top()?.node.querySelectorAll('.scroll') || [])].filter((e) => e.scrollHeight > e.clientHeight + 1);
  (l.find((e) => !e.contains(document.activeElement)) || l[0])?.scrollBy(0, dy);
}
const TRIGGER = { PadZL: 'KeyQ', PadZR: 'KeyE', PadMinus: 'PadY' };
/** 取消。back が false を返した場合は、戻る先がないものとして音を鳴らさない */
const goBack = (t) => { if (t?.back) orElse('back', t.back); };
/** キーボードとコントローラーに共通の操作。処理した場合は true を返す */
export function press(code, repeat = false, pad = false) {
  const t = top(); if (!t) return false; const a = document.activeElement, typing = a?.tagName === 'INPUT';
  if (typing && !pad) { if (code === 'Escape') goBack(t); else if (code === 'ArrowUp' || code === 'ArrowDown') move(ARROW[code]); else return false; return true; }
  const enter = code === 'KeyZ' || code === 'Enter' || code === 'Space';
  if ($('fade').classList.contains('on')) return enter; // 画面の切り替え中は、二重に決定しない
  if (t.keys?.({ code, repeat })) return true;
  if (ARROW[code]) move(ARROW[code]);
  else if (code === 'Escape' || code === 'KeyX' || code === 'Backspace') { if (!repeat) goBack(t); }
  else if (enter) { if (repeat) return true; if (!t.node.contains(a)) focusFirst(t.node); else if (typing) kanaBoard(a); else a.click(); }
  else if (code === 'KeyQ' || code === 'KeyE') { if (!repeat) cycle(code === 'KeyQ' ? -1 : 1); }
  else if (TRIGGER[code]) return press(TRIGGER[code], repeat, pad); // 戦闘中の交代など、専用の用途がない画面では、L と R、Y と同じ操作になる
  else return false;
  return true;
}
export function initKeys() {
  addEventListener('keydown', (e) => { if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) { if (press('Undo', e.repeat)) e.preventDefault(); return; } if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return; padMode(false); if (press(e.code, e.repeat)) e.preventDefault(); });
  addEventListener('pointermove', moved, true);
  $('stage').addEventListener('contextmenu', (e) => { e.preventDefault(); goBack(top()); });
  // 余白を押しても、選択位置を失わないようにする
  $('stage').addEventListener('mousedown', (e) => { if (!e.target.closest('button, input, .scroll')) e.preventDefault(); });
}

/* ---- 文字盤。コントローラーで名前を入力する際に使用する ---- */
const KANA = ['あかさたなはまやらわがざだばぱぁゃ', 'いきしちにひみ　り　ぎじぢびぴぃゅ', 'うくすつぬふむゆるをぐずづぶぷぅょ', 'えけせてねへめ　れ　げぜでべぺぇっ', 'おこそとのほもよろんごぞどぼぽぉー'];
const toKata = (s) => s.replace(/[ぁ-ん]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 96));
function kanaBoard(input) {
  let text = input.value, kind = 'kata'; const max = input.maxLength;
  const box = h('div', { class: 'win', style: 'left:70px;width:1140px;top:50%;translate:0 -50%;gap:16px' });
  const add = (c) => { if (text.length >= max) return deny(`名前は${max}文字までです。`); text += c; draw(); }, del = () => { text = text.slice(0, -1); draw(); };
  const done = () => { input.value = text; input.dispatchEvent(new Event('input')); close(); }, back = () => (text ? del() : close());
  const draw = () => paint(box, [
    h('div', { class: 'row sp' }, h('h2', { text: `名前　${text}${'＿'.repeat(max - text.length)}` }), tabs([['kata', 'カタカナ'], ['hira', 'ひらがな']], kind, (k) => { kind = k; draw(); })),
    h('div', { class: 'kana' }, KANA.map((r) => [...(kind === 'kata' ? toKata(r) : r)].map((c, i) => (c === '　' ? h('span') : btn(c, () => add(c), { class: 'pad', k: `${r[0]}${i}`, se: 'tab' }))))),
    h('div', { class: 'row' }, btn(['1文字消す', key('Esc', 'B')], back, { k: 'del', se: 'back' }), btn(['決定する', h('span', { class: 'key on-pad', text: 'X' })], done, { k: 'ok' })),
  ]);
  open(box, { back, keys: (e) => { if (e.code !== 'PadX') return false; done(); se('ok'); return true; } }); draw(); box.querySelector('.kana button').focus({ preventScroll: true });
}
