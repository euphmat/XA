// 迷宮の立体表示の検査：部品の過不足と形の整合、階ごとの雰囲気の設定
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS } from '../js/data.js';
import { WEATHER, areaSet, moodOf } from '../js/maze/areas.js';

const KIT = { c: ['chest', 'chestOpen'], C: ['prize', 'prizeOpen'], g: ['herb', 'herbUsed'], l: ['lotus', 'lotusUsed'], m: ['moon', 'moonUsed'], k: ['amber', 'amberUsed'], r: ['reed', 'reedUsed'], h: ['fruit', 'fruitUsed'], f: ['spring', 'springUsed'], '<': ['up'], '>': ['down'], L: ['lamp', 'lampLit'], V: ['lever'], '*': ['thorn'], '!': ['crack', 'crackBase'], ':': ['dark'], '=': ['mirror'], '~': ['water', 'lilies', 'bank'], B: ['relic'], D: ['door'], x: ['gap'], S: ['seal'], H: ['seal'], a: ['blue'], b: ['gold'] };
const meshes = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v?.index ? [[p + k, v]] : v && typeof v === 'object' ? meshes(v, `${p}${k}.`) : []));

test('すべての階の記号に、対応する立体の部品がある', () => {
  for (const [n, f] of Object.entries(FLOORS)) { const S = areaSet(f.area); for (const c of new Set(f.map.join(''))) { for (const k of KIT[c] || []) assert.ok(S.kit[k], `地下${n}階 ${c}: ${k}`); if (c >= '1' && c <= '9') assert.ok(S.kit.warp[c], `地下${n}階 ${c}`); if (c === 'T') assert.ok(S.pillar.length); } }
});

test('部品の形に、数値の誤りや欠けた頂点がない', () => {
  for (const a of [1, 2, 3, 4, 5]) { const list = meshes(areaSet(a)); assert.ok(list.length > 70, `領域${a}: ${list.length}`); for (const [k, m] of list) { const n = m.data.byteLength / 32, F = new Float32Array(m.data.buffer || m.data); let top = 0; for (const i of m.index) top = Math.max(top, i); assert.ok(m.index.length && m.index.length % 3 === 0 && top < n, `領域${a} ${k}`); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(F[i * 8 + j]) < 9, `領域${a} ${k}: ${F[i * 8 + j]}`); } }
});

test('階ごとの雰囲気は、定義済みの項目だけを使用する', () => {
  const keys = ['fog', 'haze', 'tint', 'sky', 'light', 'weather', 'decor'];
  for (const [n, f] of Object.entries(FLOORS)) { const o = f.mood; if (!o) continue; for (const k in o) assert.ok(keys.includes(k), `地下${n}階: ${k}`); for (const k of o.weather || []) assert.ok(WEATHER[k], `地下${n}階: ${k}`); for (const k of o.decor || []) assert.ok(areaSet(f.area).kit.decor[k], `地下${n}階: ${k}`); }
  const base = structuredClone(moodOf(1, 1)), m = moodOf(1, 1, { haze: 1, light: .5, weather: ['petals'], tint: '#ffe0e8' }); assert.deepEqual(moodOf(1, 1), base); assert.ok(m.haze[1] > base.haze[1] && m.sunC[1] < base.sunC[1]); assert.deepEqual(m.motes, [WEATHER.petals]);
});
