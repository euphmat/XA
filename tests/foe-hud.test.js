// 敵の足元の表示の検査：弱点の並びと、表示の位置。敵の数や大きさにかかわらず、互いに重ならず、画面に収まることを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMIES } from '../js/data.js';
import { ELEMENT } from '../js/elements.js';
const noop = () => {}, context = () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop: noop, data: [] })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document ||= { createElement: () => ({ getContext: context, style: {} }), fonts: { check: () => true } }; globalThis.matchMedia ||= () => ({ matches: true });
const { weaksOf, newHud, hudBox } = await import('../js/foe-hud.js'), { spotsFor, stageFit } = await import('../js/fight.js');

const FOOT = stageFit(320).foot, ids = Object.keys(ENEMIES);
/** 敵 id を足元の中央 [cx, cy] に置いた場合の、表示の範囲 */
const boxOf = (id, [cx, cy]) => { const e = ENEMIES[id], w = e.size || 48; return hudBox({ x: cx - w / 2, y: cy, w, big: !!e.boss, huge: !!e.lord, hud: newHud(weaksOf(e)) }, FOOT); };

test('弱点は、倍率が1を超える属性だけを、定義の順に示す', () => {
  assert.deepEqual(weaksOf({ mod: { cut: 1.3, ice: .5, fire: 1.5, dark: 1 } }), ['cut', 'fire']); assert.deepEqual(weaksOf({}), []);
  for (const id of ids) for (const el of weaksOf(ENEMIES[id])) assert.ok(ELEMENT[el], `${id}の${el}`);
});
test('敵の足元の表示は、画面からはみ出さず、1体から5体まで互いに重ならない', () => {
  const small = ids.filter((id) => !ENEMIES[id].boss), most = small.reduce((a, b) => (weaksOf(ENEMIES[b]).length > weaksOf(ENEMIES[a]).length ? b : a));
  const groups = [...small.map((id) => [id]), ...[2, 3, 4, 5].map((n) => Array(n).fill(most)), ...ids.filter((id) => ENEMIES[id].boss).map((id) => [id])];
  for (const l of groups) { const boxes = spotsFor(l).map((s, i) => boxOf(l[i], s)); boxes.forEach((a, i) => { assert.ok(a.x >= 0 && a.x + a.w <= 320 && a.y + a.h <= FOOT, `${l} ${i}`); for (const b of boxes.slice(i + 1)) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${l}の${i}体目`); }); }
});

test('戦闘の画面の配置は、メニューなど他の画面の部品と、クラス名が重ならない', async () => {
  const { readFile } = await import('node:fs/promises'), read = (f) => readFile(new URL(`../css/${f}.css`, import.meta.url), 'utf8');
  const names = (css) => new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',').map((s) => s.trim())).filter((s) => /^\.[\w-]+$/.test(s))), own = names(await read('battle'));
  for (const f of ['menu', 'tree', 'kit']) assert.deepEqual([...names(await read(f))].filter((n) => own.has(n)), [], `css/${f}.css`);
});
