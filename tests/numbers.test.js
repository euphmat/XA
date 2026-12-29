// 戦闘中の数字の検査：属性と種類の見分けやすさ、種類ごとの動き、続けて表示した数字の配置
import test from 'node:test';
import assert from 'node:assert/strict';
import { ELEMENT } from '../js/elements.js';
import { AILS, MODS } from '../js/data.js';
import { MAP } from '../js/icon-map.js';

const noop = () => {}, context = () => new Proxy({}, { get: (t, k) => t[k] ?? (k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop: noop })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ||= { createElement: () => { const g = context(); return { width: 0, height: 0, style: {}, getContext: () => g }; }, fonts: { check: () => true } }; globalThis.matchMedia ||= () => ({ matches: false });
const { HUE, INK, LIFE, motion, makeNumbers, kindOf } = await import('../js/numbers.js'), { inkOf } = await import('../js/beats.js'), { drawPic } = await import('../js/effects.js');
const KINDS = ['normal', 'weak', 'crit', 'resist', 'got', 'heal', 'tp', 'dot', 'word', 'slam'], rgb = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16));

test('属性ごとの色は、すべての属性にあり、互いに見分けられる', () => {
  for (const k in ELEMENT) assert.ok(HUE[k], k); for (const l of [...Object.values(HUE), ...Object.values(INK)]) for (const k of l) assert.match(k, /^#[0-9a-f]{6}$/);
  const l = Object.entries(HUE); l.forEach(([a, p], i) => l.slice(i + 1).forEach(([b, q]) => { const far = [1, 2].reduce((n, j) => n + Math.hypot(...rgb(p[j]).map((v, c) => v - rgb(q[j])[c])), 0); assert.ok(far > 60, `${a}と${b}の色が近い（${far.toFixed()}）`); }));
});
test('与えたダメージと受けたダメージの両方で、属性を示す', () => {
  for (const k in ELEMENT) { assert.equal(inkOf({ elem: k }).elem, k); assert.equal(inkOf({ elem: k, weak: true, crit: true }).elem, k); assert.ok(MAP[`s_${k}`], k); }
  assert.equal(inkOf({}).elem, 'none', '属性のない攻撃'); assert.equal(inkOf({ slain: 'execute' }).elem, null, '装備の効果による即死');
  for (const k in AILS) { const o = inkOf({ dot: k, elem: 'fire' }); assert.equal(o.elem, null, k); assert.equal(o.icon, k); assert.ok(MAP[`s_${k}`], k); }
});
test('強化と弱体の印は、すべて絵が用意されている', () => {
  for (const [k, m] of Object.entries(MODS)) for (const [way, name] of [['up', m.up], ['down', m.down]]) { let drawn = 0; if (!name || k === 'enchant' || (m.bad && way === 'up')) continue; drawPic(new Proxy({}, { get: () => () => { drawn++; }, set: () => true }), `${way}_${k}`, 9, 9); assert.ok(drawn, `${way}_${k}`); }
});
test('種類ごとの動きは、有限の値で終わり、最後は元の位置と大きさに落ち着く', () => {
  for (const kind of KINDS) for (const quiet of [false, true]) for (let i = 0; i < 7; i++) for (let s = 0; s <= LIFE; s += 8) { const o = motion(kind, s, i, quiet); for (const k in o) assert.ok(Number.isFinite(o[k]), `${kind}.${k}`); assert.ok(o.a >= 0 && o.a <= 1 && o.k > 0 && o.k < 2.6 && Math.abs(o.x) < 6 && Math.abs(o.y) < 16, `${kind} ${s}`); if (s > 700) assert.ok(Math.abs(o.k - 1) < .01 && Math.abs(o.x) < .5 && Math.abs(o.y) < 4 && o.a === 1, `${kind} ${s} ${JSON.stringify(o)}`); }
});
test('揺れを抑える設定では、横揺れ、拡大、点滅を行わない', () => { for (const kind of KINDS) for (let s = 0; s < LIFE; s += 8) { const o = motion(kind, s, 2, true); assert.equal(o.x, 0); assert.equal(o.k, 1); assert.equal(o.hot, 0); } });
test('種類は、値、色、大きさから決まる', () => { assert.deepEqual([[12, 'crit'], [12, 'heal'], [12, 'tp'], [12, 'poison'], ['毒', 'poison'], ['ブレイク', 'crit', true]].map((a) => kindOf(...a)), ['crit', 'heal', 'tp', 'dot', 'word', 'slam']); });

const stage = () => { const S = { R: 0, top: 0, quiet: false }, N = makeNumbers(S, 320); return { S, N, hit: (u, val, o = {}) => N.push(u, val, { x: u.x, y: u.y, floor: 14, kind: kindOf(val, o.tone || 'normal', o.big), tone: 'normal', elem: 'fire', lead: 'fire', ...o }), wait: (ms) => { for (let t = 0; t < ms; t += 16) { S.R += 16; N.draw(context()); } } }; };
const cross = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && a.y + a.low > b.y - b.up && a.y - a.up < b.y + b.low;
test('同じ対象に続けて命中しても、数字は重ならず、最新の数字が対象の最も近くに残る', () => {
  for (const gap of [32, 70, 130, 260]) for (const o of [{}, { tone: 'weak', labels: [['弱点', 'weak']] }, { tone: 'crit', big: true, labels: [['クリティカル', 'crit'], ['弱点', 'weak']] }]) {
    const { S, hit, wait } = stage(), u = { side: 'f', x: 90, y: 96 }; for (let i = 0; i < 12; i++) { hit(u, 1234 + i * 777, { ...o, x: 90 + [0, 4, -4][i % 3] }); wait(gap); const l = S.nums.filter((n) => n.end - S.R > 260); assert.equal(l.at(-1)?.y ?? 96, 96); l.forEach((a, j) => l.slice(j + 1).forEach((b) => assert.ok(!cross(a, b), `間隔${gap}`))); assert.ok(l.filter((n) => n.tags.length).length <= 1); }
  }
});
test('数字は舞台の左右からはみ出さず、別の対象の数字によって大きく移動しない', () => {
  const { S, hit } = stage(), l = Array.from({ length: 8 }, (_, i) => ({ side: 'a', x: [214, 224, 234, 244, 246, 256, 266, 276][i], y: 40 + (i % 4) * 16 })); for (const u of l) hit(u, 240, { tone: 'heal', elem: null, lead: 'hp' }); S.nums.forEach((n, i) => assert.ok(l[i].y - n.y <= 12 && l[i].y >= n.y));
  for (const x of [0, 6, 316, 320]) { hit({ side: 'f', x, y: 90 }, 99999, { tone: 'crit', big: true }); const n = S.nums.at(-1); assert.ok(n.x - n.w / 2 >= 0 && n.x + n.w / 2 <= 320); }
});
