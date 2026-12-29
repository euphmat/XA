// スキルツリーの画面。上から下へ、階級が上がる。背景の樹は tree-art.js、技の実演は demo.js
import { app, store } from './app.js';
import { h, btn, key, open, close, paint, ask, deny } from './ui.js';
import { se } from './sound.js';
import { icon, elem, skillSlot, slot } from './icons.js';
import { charFace } from './faces.js';
import { statTable } from './panels.js';
import { JOBS, SKILLS, ELEMENTS, TIERS, PATHS } from './data.js';
import { canLearn, learn, forget, needs, spentOn, titleOf, derive } from './chars.js';
import { skillOf } from './powers.js';
import { figures, growthText, gearNotes, needText, lockText } from './skill-text.js';
import { GROWTH } from './growth.js';
import { TW, WH, TAU, REAR_SIGN, view, bands, signs, places, limbs, along, flowOf, route, paintTree, paintMist, leafAt, rampOf } from './tree-art.js';
import { glow, ring, rays, clamp, ease } from './effects.js';
import { noise } from './gfx.js';
import { makeDemo, playable } from './demo.js';
import { voice } from './motion.js';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- スキルの枠。階級ごとに形が異なる。アイコン（24×24）は、必ず枠の内側に収まる ---- */
const SIZE = { 1: 35, 2: 37, 3: 43, 4: 49, 5: 61 }, art = new Map(), rgb = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t));
const SHAPE = {
  1: (x, y) => [Math.max(x, y, (x + y) * .6), 17], 2: (x, y) => [Math.max(x, y * .95, (x * .5 + y) * .8), 17], 3: (x, y) => [Math.min(Math.max(x, y) * 1.1, (x + y) * .81), 17],
  4: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) / (Math.PI / 8), n = Math.round(a), len = n % 2 ? 21.6 : 24.4; return [r <= 19 ? r : r <= 19 + (len - 19) * (1 - Math.abs(a - n) * 2.6) ? 18.9 : 99, 19]; }, // 円の周囲に、光芒を16本置く
  5: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) / (Math.PI / 12), n = Math.round(a), len = n % 6 === 0 ? 30.4 : n % 3 === 0 ? 28.4 : 26; return [r <= 20 ? r : r <= 21.6 ? 99 : r <= 24 ? 19.4 : r <= 24 + (len - 24) * (1 - Math.abs(a - n) * 2.3) ? 18.9 : 99, 20]; }, // 二重の円環に、光芒を24本置く
};
function frameArt(tier, state, color) {
  const id = `${tier}${state}${color}`, n = SIZE[tier], mid = (n - 1) / 2; let d = art.get(id);
  if (!d) {
    d = new ImageData(n, n); const tone = state === 'off' ? blend(rgb(color), [62, 84, 82], .68) : rgb(state === 'max' ? '#ffcf58' : color), lit = blend(tone, [255, 255, 240], state === 'off' ? .15 : .62), deep = blend(tone, [6, 16, 18], .62), body = blend(rgb(color), [8, 20, 24], { off: .84, can: .62 }[state] || .3), dark = [5, 13, 15];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i - mid, y = j - mid, [m, R] = SHAPE[tier](Math.abs(x), Math.abs(y)); if (m > R + .4) continue; const e = R - m, far = Math.hypot(x, y), ray = tier === 4 ? far > 19.5 : tier === 5 && far > 20.5;
      const k = ray ? (tier === 5 ? (far > 25 ? (far > 28.6 ? deep : lit) : x + y < -4 ? lit : x + y > 14 ? deep : tone) : far > 23 ? dark : (x + y < 0 ? lit : tone)) : e < .6 ? dark : e < 2.4 ? (x + y < -2 ? lit : x + y > 12 ? deep : tone) : e < 3.2 ? dark : blend(body, dark, .15 + Math.hypot(x, y + 4) / R * .75), p = (j * n + i) * 4;
      d.data[p] = k[0]; d.data[p + 1] = k[1]; d.data[p + 2] = k[2]; d.data[p + 3] = 255;
    }
    art.set(id, d);
  }
  const c = h('canvas', { width: n, height: n, class: 'fr px', 'aria-hidden': 'true', style: `width:calc(${n} * var(--pt));height:calc(${n} * var(--pt))` }); c.getContext('2d').putImageData(d, 0, 0); return c;
}
/** 系統の習得レベルの合計の上限 */
const full = (p) => p.ids.reduce((a, id) => a + SKILLS[id].max, 0);
/** 習得の状況。off=条件が不足, can=習得可能, on=習得済み, max=最大 */
export const stateOf = (c, id) => { const n = c.skills[id] || 0; return n >= SKILLS[id].max ? 'max' : n ? 'on' : needs(c, id).every((x) => x.ok) ? 'can' : 'off'; };

/** list は、切り替えの対象とする仲間。field は探索中（習得のやり直しは不可） */
export function skillSheet(list, field = false, who) {
  let c = who || list.find((x) => x.sp > 0) || list[0], cur = PATHS[c.job][0].ids[0], fx = [], demo = null, big = null, turn = 0, leaves = [], cam = 0, goal = 0, last = 0, follow = true;
  const stage = document.getElementById('stage'), back = h('canvas', { width: TW, height: 1, class: 'px tree-bg', 'aria-hidden': 'true' }), g = back.getContext('2d', { alpha: false }), base = h('canvas', { width: TW, height: WH }), B = base.getContext('2d', { alpha: false });
  const head = h('div', { class: 'thead' }), nodes = h('div', { class: 'nodes', style: `height:${WH * 2}px` }), rail = h('div', { class: 'rail', 'aria-hidden': 'true' }), side = h('div', { class: 'win tinfo' }), before = app.draw;
  const tint = (id) => (SKILLS[id].path === -2 ? '#62d8c8' : SKILLS[id].path < 0 ? '#f0d890' : PATHS[c.job][SKILLS[id].path].color), leafOf = (id) => (SKILLS[id].path === -2 ? 'rear' : SKILLS[id].path < 0 ? 'gold' : PATHS[c.job][SKILLS[id].path].leaf);
  const end = () => { turn++; voice.on = true; app.draw = before; removeEventListener('stagechange', refit); close(); };
  /** 画面の高さに合わせて、描画の範囲と、スキルの枠の1ドットの大きさ（実画素の整数倍）を決める */
  function fit() {
    view.h = Math.round(stage.clientHeight / 2); back.height = view.h; g.imageSmoothingEnabled = B.imageSmoothingEnabled = false;
    const q = stage.getBoundingClientRect().width / 1280 * (devicePixelRatio || 1); nodes.style.setProperty('--pt', `${Math.max(1, Math.floor(3 * q)) / q}px`);
  }
  const refit = () => { fit(); redraw(); seek(true); };
  /** 見える範囲を、選択中のスキルに合わせる。マウスの場合は、端に隠れるときだけ動かし、行き過ぎを防ぐ */
  const clampY = (y) => Math.max(0, Math.min(WH - view.h, y));
  function seek(now = false) { const y = places(c.job)[cur][1], pad = 96; goal = clampY(follow ? y - view.h * .5 : y - goal < pad ? y - pad : y - goal > view.h - pad ? y - view.h + pad : goal); if (now || still()) cam = goal; }
  /** 見える範囲を動かし、階級の目盛りに反映する */
  function pan(now) {
    const dt = Math.min(60, now - last); last = now; cam += (goal - cam) * (1 - Math.exp(-dt / 95)); if (Math.abs(goal - cam) < .5) cam = goal; const y = Math.round(cam); nodes.style.transform = `translateY(${-y * 2}px)`; rail.style.setProperty('--y', `${y / WH * 100}%`); rail.style.setProperty('--v', `${view.h / WH * 100}%`); return y;
  }

  /* ---- 動く部分の描画 ---- */
  function frame(now) {
    big?.frame(now); if (big) return; demo?.frame(now); const calm = still(), at = places(c.job), top = pan(now); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(base, 0, top, TW, view.h, 0, 0, TW, view.h); g.setTransform(1, 0, 0, 1, 0, -top);
    paintMist(g, c, calm ? 0 : now); const all = limbs(c.job);
    for (const id in at) { const n = c.skills[id] || 0, [x, y] = at[id], k = calm ? .5 : .5 + .5 * Math.sin(now / 520 + x); if (n) glow(g, x, y, 34 + SKILLS[id].tier * 7 + k * 4, tint(id), .22 + n / SKILLS[id].max * .4); else if (canLearn(c, id)) glow(g, x, y, 32 + k * 8, tint(id), .16 + k * .3); else if (SKILLS[id].tier > 3) glow(g, x, y, SKILLS[id].tier * 14 - 6 + k * 6, tint(id), .1 + k * .12); }
    if (!calm) {
      for (const l of all) if (flowOf(c, l) === 2) for (let i = 0; i < 2; i++) { const t = (now / (l.from ? 1500 : 2200) + i / 2 + noise(l.c[6], l.c[7])) % 1, [x, y] = along(l.c, t); glow(g, x, y, 5, tint(l.to), .9); g.fillStyle = '#fffbe4'; g.fillRect(Math.round(x), Math.round(y), 2, 2); }
      drift(now);
    }
    // 選択中のスキルまでの道筋
    if (cur) for (const l of route(c.job, cur)) for (let i = 0; i < 9; i++) { const t = (i + (calm ? 0 : (now / 260) % 1)) / 9, [x, y] = along(l.c, t); g.globalAlpha = .85; g.fillStyle = flowOf(c, l) === 2 ? '#fffbe4' : flowOf(c, l) ? '#ffe890' : '#8fb0a8'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2); } g.globalAlpha = 1;
    fx = fx.filter((f) => grow(f, now));
  }
  /** 習得した根から舞い落ちる葉 */
  function drift(now) {
    const spent = PATHS[c.job].flatMap((p) => p.ids).filter((id) => c.skills[id]); if (spent.length && leaves.length < Math.min(26, 5 + spent.length * 2) && Math.random() < .06) { const id = spent[Math.floor(Math.random() * spent.length)], [x, y] = places(c.job)[id]; leaves.push({ x: x + (Math.random() - .5) * 50, y: y + Math.random() * 20, k: leafOf(id), t: now, s: Math.random() * 9 }); }
    leaves = leaves.filter((l) => { const s = (now - l.t) / 1000, y = l.y + s * 13; if (y > WH) return false; g.globalAlpha = Math.min(1, s * 2); leafAt(g, l.k, l.x + Math.sin(s * 1.6 + l.s) * 11 - s * 4, y, 3, Math.sin(s * 3 + l.s) > 0 ? 1 : -1); g.globalAlpha = 1; return true; });
    for (let i = 0; i < 40; i++) { const s = now / 1000 + i * 37, x = (noise(i, 4) * 470 + Math.sin(s * .4) * 22 + 10), y = WH * (.09 + noise(i, 5) * .88) + Math.sin(s * .7 + i) * 9, k = .5 + .5 * Math.sin(s * 1.9); const deep = y > WH * .85 ? 2 : y > WH * .5 ? 1 : 0; glow(g, x, y, 5, ['#c8f088', '#a8a0ff', '#ffc878'][deep], k * .5); if (k > .4) { g.fillStyle = ['#f0ffc0', '#f0ecff', '#fff4d0'][deep]; g.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  }
  /** 習得した瞬間。幹から光が根を伝い、届いた先で葉が広がる */
  function grow(f, now) {
    f.t ??= now; const run = 70 * f.way.length + 160, t = (now - f.t) / run, R = rampOf(leafOf(f.id)), grand = SKILLS[f.id].tier === 5, top = grand || SKILLS[f.id].tier === 4, at = places(c.job)[f.id];
    if (t < 1) { const u = ease.both(t) * f.way.length, l = f.way[Math.min(f.way.length - 1, Math.floor(u))]; for (let i = 0; i < 7; i++) { const v = u - i * .07; if (v < 0) break; const m = f.way[Math.min(f.way.length - 1, Math.floor(v))], [x, y] = along(m.c, v % 1); glow(g, x, y, 15 - i * 1.6, tint(f.id), .9 - i * .1); g.fillStyle = i ? R[3] : '#ffffff'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); } return !!l; }
    if (!f.done) { f.done = true; paintTree(B, c); nodes.querySelector(`[data-k="${f.id}"]`)?.classList.add('bloom'); }
    const s = (now - f.t - run) / (grand ? 2300 : top ? 1500 : 800); if (s >= 1) return false; const k = 1 - s, wide = grand ? 2.6 : top ? 1.9 : 1;
    if (top) { g.globalAlpha = k * .5; g.fillStyle = R[2]; if (s < .12) g.fillRect(0, 0, TW, WH); g.globalAlpha = 1; rays(g, ...at, s, { r: grand ? 210 : 130, ramp: [R[4], R[3], R[2], R[1]] }); if (grand) for (const n of [.18, .36]) if (s > n) ring(g, ...at, clamp((s - n) * 1.4), { r: 190 - n * 160, w: 3, ramp: ['#fffbe0', '#ffe08a', R[3], R[2]] }); }
    glow(g, ...at, (30 + s * 40) * wide, tint(f.id), k); ring(g, ...at, s, { r: 46 * wide, w: 3, ramp: [R[4], R[3], R[2], R[1]] }); ring(g, ...at, clamp(s * 1.5), { r: 30 * wide, w: 2, ramp: [R[4], R[4], R[3], R[2]] });
    for (let i = 0; i < (grand ? 170 : top ? 90 : 34); i++) { const a = noise(i, 3) * TAU, d = ease.out3(clamp(s * 1.3)) * (22 + noise(i, 4) * 52) * wide; g.globalAlpha = clamp(k * 2); leafAt(g, leafOf(f.id), at[0] + Math.cos(a) * d, at[1] + Math.sin(a) * d * .8 + s * s * 34, 2 + (i % 3), i % 2 ? 1 : -1); } g.globalAlpha = 1; return true;
  }

  /* ---- 説明と実演 ---- */
  /** 現在と次の性能を、項目の名前で突き合わせる。節目により、項目が増える場合がある。[[項目, 現在, 次], ...] */
  function rows(now, next) { const m = new Map(); for (const [l, i] of [[now, 1], [next, 2]]) for (const [k, v] of l || []) { if (!m.has(k)) m.set(k, [k, '', '']); m.get(k)[i] = v; } return [...m.values()]; }
  /** 節目の一覧。習得レベルが達すると、攻撃回数や範囲などが変化する */
  const steps = (id, n) => { const l = Object.entries(GROWTH[id] || {}); return l.length > 0 && h('div', { class: 'opens steps' }, h('div', { class: 'sec', text: '習得レベルによる変化' }), l.map(([k, a]) => h('div', { class: n >= +k ? 'good' : '' }, h('b', { text: `Lv${k}` }), h('span', { class: 'grow', text: growthText(id, a).join('。') }), n >= +k && h('span', { text: '✓' })))); };
  function show(id) {
    const fresh = cur !== id || !side.childNodes.length; cur = id; seek(); const d = derive(c), s = skillOf(d, id, c.skills[id] || 0), notes = gearNotes(c, d, id), n = c.skills[id] || 0, now = n ? figures(id, n, s) : null, next = n < s.max ? figures(id, n + 1, skillOf(d, id, n + 1)) : null, rear = s.type === 'rear', active = playable(s), p = PATHS[c.job][s.path], after = PATHS[c.job].flatMap((x) => x.ids).filter((k) => SKILLS[k].req?.[id]);
    const stageBox = active ? (!fresh && side.querySelector('.mini')) || h('div', { class: 'mini', onclick: () => play() }) : null, wait = needs(c, id), lock = lockText(c, id);
    side.classList.toggle('tight', notes.length > 0); // 固有効果の説明を表示する分、実演の表示を低くする
    paint(side, [
      h('div', { class: 'row', style: 'gap:14px' }, skillSlot(id, s), h('div', { class: 'grow' }, h('h2', { text: s.name }), h('div', { class: 'row wrap', style: 'gap:4px 6px;margin-top:5px' }, h('span', { class: `tag tier t${s.tier}`, text: TIERS[s.tier].name }), h('span', { class: 'tag', text: rear ? '後衛で発動' : s.type === 'passive' ? '常時発動' : '使用' }), s.elem && s.type !== 'passive' && h('span', { class: 'chip', style: 'color:#e8f6ee' }, elem(s.elem), `${ELEMENTS[s.elem]}属性`)))),
      stageBox, rear && h('p', { class: 'when' }, h('b', { text: 'きっかけ' }), h('span', { class: 'grow', text: s.when }), s.once && h('small', { text: '1ターンに1度' })), h('p', { class: 'desc', text: s.desc }), notes.map((x) => h('p', { class: 'uniq-note', text: `固有効果「${x.name}」：${x.text}` })),
      h('table', { class: 'fig' }, h('tr', { class: 'sub' }, h('td', { text: '性能' }), h('td', { text: n ? `現在 Lv${n}` : '' }), h('td', null, next ? h('span', { class: 'good', text: n ? `次 Lv${n + 1}` : 'Lv1' }) : h('span', { class: 'gold', text: '最大' }))), rows(now, next).map(([k, a, b]) => h('tr', null, h('td', { text: k }), h('td', { text: a }), h('td', { class: now && next && a !== b ? 'good' : '', text: b })))),
      steps(id, n),
      !n && wait.length ? h('div', { class: 'cond' }, h('span', { class: 'sub', text: '条件' }), h('div', null, wait.map((x) => h('div', { class: x.ok ? 'good' : 'bad', text: `${x.ok ? '✓' : '×'} ${needText(x)}（現在 ${x.now}）` })))) : null,
      after.length > 0 && h('div', { class: 'opens' }, h('div', { class: 'sec', text: 'この先の技' }), after.map((k) => h('div', { class: c.skills[k] ? 'good' : '' }, icon(k, 1), h('span', { class: 'grow', text: SKILLS[k].name }), h('span', { class: n >= SKILLS[k].req[id] ? 'good' : 'sub', text: n >= SKILLS[k].req[id] ? '✓ 開放済み' : `Lv${SKILLS[k].req[id]}で開放` })))),
      p && h('div', { class: 'way', style: `--c:${p.color}` }, h('b', { text: `${p.name}の道` }), h('p', { text: p.text }), h('div', { class: 'row', style: 'gap:8px' }, h('i', null, h('s', { style: `width:${spentOn(c, p) / full(p) * 100}%` })), h('span', { class: 'sub', text: `${spentOn(c, p)}/${full(p)}` }))),
      h('div', { class: 'body' }, h('div', { class: 'sec', text: `${c.name}の能力` }), statTable(c)),
      lock && !n && wait.length ? null : h('p', { class: `foot ${lock ? 'sub' : 'gold'}` }, lock ? (n >= s.max ? '最大まで習得済みです。' : p || rear ? lock : `職業共通のスキルです。${lock}`) : [icon('s_sp'), h('span', { text: '決定で習得します（SPを1使用）。' })]),
    ]);
    // 高さが不足する場合は、系統の説明、能力の末尾の行の順に省く
    side.classList.remove('fold', 'fold2'); for (const k of ['fold', 'fold2']) { const last = side.lastElementChild; if (last.offsetTop + last.offsetHeight > side.clientHeight - 14) side.classList.add(k); }
    if (fresh) preview();
  }
  /** 小さな実演。選択が落ち着いてから始め、音を鳴らさずに繰り返す */
  async function preview() {
    const mine = ++turn, box = side.querySelector('.mini'), id = cur; demo = null; if (!box) return; box.replaceChildren(h('span', { class: 'big-ic' }, icon(id, 3)), h('span', { class: 'cue' }, '技の実演', key('R', 'Y'))); if (still()) return;
    await new Promise((r) => setTimeout(r, 380)); if (mine !== turn) return; const here = c;
    while (mine === turn && here === c) { const d = makeDemo(c, id, { rows: 220, foot: 160 }); d.frame(performance.now()); demo = d; box.querySelector('.arena')?.remove(); box.querySelector('.big-ic')?.remove(); box.prepend(d.view); voice.on = false; await d.play(); }
  }
  /** 画面全体での実演 */
  function play() {
    const id = cur, s = SKILLS[id]; if (!playable(s)) { deny('常時発動のスキルのため、実演はありません。'); return; }
    // 下端の説明欄を除いた範囲を、舞台とする。背景は最大 300 行のため、余りは説明欄に充てる
    const all = Math.round(stage.clientHeight / 4), rows = Math.min(300, all - 34), deck = all - rows;
    turn++; demo = null; voice.on = true; let busy = false; const field = h('div', { class: 'field', style: `bottom:${deck * 4}px` }), box = h('div', { class: 'demo' }, field), leave = () => { big = null; voice.on = true; close(); preview(); };
    const run = async () => { if (busy) return; busy = true; const d = makeDemo(c, id, { rows, foot: rows - 120 }); d.frame(performance.now()); big = d; field.replaceChildren(d.view); await d.play(); busy = false; };
    box.append(h('div', { class: 'deck', style: `height:${deck * 4}px` }, skillSlot(id, s), h('div', { class: 'grow' }, h('h2', { text: `技の実演　${s.name}` }), h('div', { class: 'sub', text: `${s.desc}（実際のHPやTPは減少しません。）` })), h('div', { class: 'row', style: 'flex:none' }, btn(['もう一度', key('R', 'Y')], run, { class: 'tab', first: true, se: null }), btn(['戻る', key('Esc', 'B')], leave, { class: 'tab', se: 'back' }))));
    open(box, { back: leave, keys: (e) => { if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat) { run(); return true; } return false; } }); run();
  }

  /* ---- 画面の構成 ---- */
  /** later は、葉の描き直しを光が届くまで待つ場合に指定する */
  function redraw(later = false) {
    const at = places(c.job), B4 = bands(), sign = signs(), rank = titleOf(c), wide = list.length > 5, d = derive(c);
    paint(head, [h('div', { class: 'row', style: 'gap:6px;flex:0 1 auto' }, list.length > 1 && key('Q', 'L'), h('div', { class: 'row crew', data: { cycle: 1 } }, list.map((x) => btn([slot(charFace(x, 2), { color: x === c ? '#f2c65c' : undefined }), (!wide || x === c) && h('span', { text: x.name }), x.sp > 0 && h('span', { class: 'chip', style: 'color:#ffe08a', title: '残りSP' }, !wide && icon('s_sp'), String(x.sp))], () => { c = x; leaves = []; fx = []; cur = PATHS[c.job][0].ids[0]; follow = true; side.replaceChildren(); redraw(); }, { class: 'tab', k: `c${x.id}`, pressed: x === c, aria: `${x.name} ${JOBS[x.job].name} Lv${x.lv}` }))), list.length > 1 && key('E', 'R')),
      h('div', { class: 'row', style: 'gap:8px;flex:none' }, !field && btn('習得をやり直す', async () => { if (await ask(`${c.name}のスキルをすべて忘れ、SPに戻します。よろしいですか？`, 'はい', 'いいえ', 'forget')) { forget(c); store(); side.replaceChildren(); redraw(); } }, { class: 'tab', k: 'reset', off: Object.values(c.skills).reduce((t, n) => t + n, 0) > 0 ? false : 'SPを使用して習得したスキルはありません。' }), btn('戻る', end, { class: 'tab', k: 'back', se: 'back' }))]);
    paint(nodes, [
      h('div', { class: 'self' }, h('div', { text: `${JOBS[c.job].name}　Lv${c.lv}` }), h('div', { class: 'title-of', style: rank ? `color:${rank.path.color}` : 'color:var(--sub)', text: rank ? rank.text : '駆け出し' }), h('div', { class: 'pts' }, icon('s_sp', 2), h('b', { text: c.sp }), h('span', { class: 'sub', text: '残りSP' }))),
      [2, 3, 4, 5].map((t) => h('div', { class: `band t${t} ${c.lv >= TIERS[t].lv ? 'open' : ''}`, style: `top:${B4[t][0] * 2}px` }, h('span', null, TIERS[t].name, h('small', { text: `Lv${TIERS[t].lv}` })))),
      PATHS[c.job].map((p, n) => { const s = spentOn(c, p), m = full(p); return h('div', { class: 'sign', style: `left:${sign[n][0] * 2}px;top:${sign[n][1] * 2}px;--c:${p.color}` }, h('span', { text: `${p.name}の道` }), h('i', null, h('s', { style: `width:${s / m * 100}%` }))); }),
      h('div', { class: 'sign rear', style: `left:${REAR_SIGN[0] * 2}px;top:${REAR_SIGN[1] * 2}px`, text: '後衛スキル' }),
      Object.keys(at).map((id) => {
        const s = SKILLS[id], n = c.skills[id] || 0, st = stateOf(c, id), high = c.lv < TIERS[s.tier].lv, lock = lockText(c, id), [x, y] = at[id];
        return btn([h('span', { class: 'pic' }, frameArt(s.tier, st, tint(id)), icon(id, 't'), skillOf(d, id, n).gear.length > 0 && h('i', { class: 'gem star', title: '固有効果あり' })), h('span', { class: 'lv', text: high ? `Lv${TIERS[s.tier].lv}` : `${n}/${s.max}` }), h('span', { class: 'nm', text: s.name })], () => { if (!learn(c, id)) return; se('learn'); store(); if (still()) redraw(); else { fx.push({ id, way: route(c.job, id) }); redraw(true); } }, { class: `node t${s.tier} ${st} ${!lock ? 'ready' : ''}`, k: id, off: lock || false, style: `left:${x * 2}px;top:${y * 2}px;--n:${SIZE[s.tier]};--c:${tint(id)}`, onsee: () => show(id), first: id === cur, aria: `${s.name} ${n}/${s.max}` });
      }),
    ]);
    paint(rail, [h('i'), [1, 2, 3, 4, 5].map((t) => h('b', { class: `t${t} ${c.lv >= TIERS[t].lv ? 'open' : ''}`, style: `top:${(B4[t][0] + B4[t][1]) / 2 / WH * 100}%` }))]);
    if (!later) paintTree(B, c); show(cur);
  }
  app.draw = (_, now) => frame(now); addEventListener('stagechange', refit); fit();
  const roll = (e) => { follow = false; goal = clampY(goal + Math.sign(e.deltaY) * Math.min(90, Math.abs(e.deltaY)) * .7); };
  open(h('div', { class: 'tree', onpointermove: (e) => { if (e.movementX || e.movementY) follow = false; } }, back, h('div', { class: 'world', onwheel: roll }, nodes), rail, head, side), { back: end, keys: (e) => { follow = true; if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat) { play(); return true; } return false; } });
  redraw(); seek(true); nodes.querySelector(`[data-k="${cur}"]`)?.focus({ preventScroll: true });
}
