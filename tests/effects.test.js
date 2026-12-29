// 効果の絵の検査：すべての効果を、実際の画素の計算を含めて描き、誤った座標や色が渡されないことを確認する
import test from 'node:test';
import assert from 'node:assert/strict';

const wrong = [], HEX = /^(#[0-9a-f]{3,8}|rgba?\(.+\))$/i; let name = '', painted = 0;
const bad = (k, v) => wrong.push(`${name}：${k}(${v.map(String).join(', ')})`);
const CALLS = {
  createImageData: (w, h) => { if (!(w > 0 && h > 0)) bad('createImageData', [w, h]); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
  getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: (d) => { if (d.data.some((v) => v)) painted++; },
};
const gradient = (...a) => { if (a.some((v) => !Number.isFinite(v))) bad('gradient', a); return { addColorStop(p, c) { if (!(p >= 0 && p <= 1) || !HEX.test(c)) bad('addColorStop', [p, c]); } }; };
const context = () => new Proxy({ globalAlpha: 1 }, {
  get: (t, k) => (k in t ? t[k] : CALLS[k] || (/Gradient$/.test(String(k)) ? gradient : (...a) => { if (a.some((v) => typeof v === 'number' && !Number.isFinite(v)) || (k === 'arc' && a[2] < 0)) bad(String(k), a); })),
  set: (t, k, v) => { if ((/Style$/.test(String(k)) && typeof v === 'string' && !HEX.test(v)) || v === undefined || Number.isNaN(v)) bad(String(k), [v]); t[k] = v; return true; },
});
const element = () => { const g = context(); return { width: 0, height: 0, style: {}, getContext: () => g }; };
globalThis.document = { createElement: element, getElementById: element }; globalThis.matchMedia = () => ({ matches: false });

const { img } = await import('../js/gfx.js'); Object.assign(img, { icons: { width: 832, height: 832 } });
const E = await import('../js/effects.js'), { MAP } = await import('../js/icon-map.js'), { tones, fbm, paint } = await import('../js/paint.js');
// 引数が (g, x, y, t, ...) の形ではない補助の関数
const HELPERS = new Set(['clamp', 'mix', 'quarter', 'dot', 'disc', 'glow', 'line', 'jag', 'streak', 'puffs', 'grain', 'digit', 'word', 'drawPic', 'crackle', 'elemFx']);
const OPTIONS = { prop: { id: Object.keys(MAP)[0] }, orbits: { ramps: [E.RAMP.fire, E.RAMP.ice, E.RAMP.volt] }, rainbow: { x1: 90, y1: 70, ramps: [E.RAMP.fire, E.RAMP.ice, E.RAMP.volt] }, arrow: { ramp: E.RAMP.gold }, guillotine: { floor: 150 } };

for (const file of ['effects', 'arts', 'arts-grand', 'elem-fx', 'arts-hunt', 'arts-soul']) test(`${file}.js の効果は、始まりから終わりまで正しく描ける`, async () => {
  const mod = await import(`../js/${file}.js`); let n = 0; wrong.length = 0;
  for (const [k, draw] of Object.entries(mod)) {
    if (typeof draw !== 'function' || HELPERS.has(k) || !/^function \w+\(g, x, y, t/.test(String(draw))) continue; n++; name = k;
    for (const t of [0, .06, .3, .62, .9, 1]) draw(context(), 160, 90, t, { x1: 60, y1: 80, ...OPTIONS[k] }, t * 700);
  }
  assert.ok(n > 6, `検査した効果が少なすぎる（${n}）`); assert.deepEqual([...new Set(wrong)].slice(0, 5), []);
});

test('濃淡の計算で、実際に色が付く', () => { painted = 0; name = 'paint'; paint(context(), 0, 0, 8, 8, tones(E.RAMP.fire), () => .8); assert.equal(painted, 1); });
test('揺らぎは0〜1に収まり、上下左右がつながる', () => { for (let i = 0; i < 400; i++) { const v = fbm(i * .37 - 60, i * .21); assert.ok(v >= 0 && v <= 1); } assert.equal(fbm(3.5, 9), fbm(3.5 + 64, 9 - 64)); });
