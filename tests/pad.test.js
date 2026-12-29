// コントローラー入力の検査：ボタンの対応、スティックの向き、押し続けた場合の繰り返し
import test from 'node:test';
import assert from 'node:assert/strict';
import { faceButtons, stickDir, readPad, makeTracker } from '../js/pad.js';

const PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)';
const pad = (id, on = [], axes = [0, 0, 0, 0]) => ({ id, axes, buttons: Array.from({ length: 18 }, (_, i) => ({ pressed: on.includes(i) })) });

test('刻印の A が決定、B が取消になる', () => {
  assert.deepEqual(readPad(pad(PRO, [1]), {}), ['Enter']);
  assert.deepEqual(readPad(pad(PRO, [0]), {}), ['Escape']);
  assert.deepEqual(readPad(pad('Pro Controller Extended Gamepad', [0]), { safari: true }), ['Enter'], 'Safari は刻印の順で通知する');
  assert.deepEqual(readPad(pad(XBOX, [0]), {}), ['Enter']);
  assert.deepEqual(readPad(pad(PRO, [0]), { swap: true }), ['Enter'], '入れ替えの設定');
  assert.deepEqual(faceButtons(PRO), [1, 0, 3, 2]);
});

test('十字ボタンとスティックは、同じ操作になる', () => {
  assert.deepEqual(readPad(pad(PRO, [12]), {}), ['ArrowUp']);
  assert.deepEqual(readPad(pad(PRO, [], [0, -1, 0, 0]), {}), ['ArrowUp']);
  assert.equal(stickDir(.2, .2, null), null, '中央付近のずれは無視する');
  assert.equal(stickDir(.7, .72, 'ArrowRight'), 'ArrowRight', '斜めでは直前の向きを保つ');
  assert.equal(stickDir(.4, 0, 'ArrowRight'), 'ArrowRight'); assert.equal(stickDir(.4, 0, null), null);
});

test('押し続けた場合は、一定時間後に繰り返す', () => {
  const log = [], a = {}, t = makeTracker((c, r) => log.push([c, r]), () => a), up = new Set(['ArrowUp']);
  t.update(up, 0); t.update(up, 200); assert.deepEqual(log, [['ArrowUp', false]]);
  t.update(up, 300); t.update(up, 350); t.update(up, 400); assert.equal(log.length, 3); assert.deepEqual(log[2], ['ArrowUp', true]);
  t.update(new Set(), 410); t.update(new Set(), 900); assert.equal(log.length, 3);
  t.update(new Set(['Enter']), 1000); t.update(new Set(['Enter']), 2000); assert.equal(log.length, 4, '決定は繰り返さない');
});

test('画面が切り替わった場合は、押し直すまで繰り返さない', () => {
  const log = []; let on = { hold: true }; const t = makeTracker((c) => log.push(c), () => on), up = new Set(['ArrowUp']);
  t.update(up, 0); t.update(up, 301); t.update(up, 302); assert.equal(log.length, 3, '探索中は間隔を空けない');
  on = {}; t.update(up, 303); t.update(up, 2000); assert.equal(log.length, 3);
  t.update(new Set(), 2100); t.update(up, 2200); assert.equal(log.length, 4);
});

test('前進を保ったまま方向転換した後は、前進を続ける', () => {
  const log = [], on = { hold: true }, t = makeTracker((c, r) => log.push(`${c}${r ? '*' : ''}`), () => on);
  t.update(new Set(['ArrowUp']), 0); t.update(new Set(['ArrowUp', 'ArrowRight']), 50); t.update(new Set(['ArrowUp']), 100);
  assert.deepEqual(log, ['ArrowUp', 'ArrowRight', 'ArrowUp*']);
});

test('選択中の表示は、:focus に依存しない（ウィンドウが前面にない間も、コントローラーで操作するため）', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../css/', import.meta.url);
  for (const f of readdirSync(dir)) assert.deepEqual(readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[^]*?\*\//g, '').match(/[^{};]*:focus(?!-visible)[^{]*\{(?! outline: none; \})/g), null, `${f}: 選択中の項目には .sel を使用してください`);
});

test('−ボタンは専用の操作として通知し、処理しない画面では Y に読み替える', () => { assert.deepEqual([8, 9].map((b) => readPad(pad(PRO, [b]), {})[0]), ['PadMinus', 'PadX']); });

test('L と R、ZL と ZR は別の操作として通知し、処理しない画面では L と R に読み替える', async () => {
  assert.deepEqual([4, 5, 6, 7].map((b) => readPad(pad(PRO, [b]), {})[0]), ['KeyQ', 'KeyE', 'PadZL', 'PadZR']);
  const { readFileSync } = await import('node:fs'), read = (f) => readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8');
  assert.match(read('ui.js'), /TRIGGER = \{ PadZL: 'KeyQ', PadZR: 'KeyE', PadMinus: 'PadY' \}/); assert.match(read('command.js'), /'PadZR' \|\| e\.code === 'KeyC'/, '戦闘では、ZR で交代する');
});
