// 効果音の検査：定義の過不足、波形の品質、合成の再現性
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SOUNDS, hz } from '../js/sounds.js';
import { render, loudness, RATE } from '../js/synth.js';
import { SKILLS, ENEMY_ACTS, RARITY, JOBS } from '../js/data.js';
import { SPIRITS } from '../js/spirits.js';
import { HIT, WEAPON } from '../js/hit-sounds.js';
import { se, orElse, listen, lootSound } from '../js/sound.js';

const dir = new URL('../js/', import.meta.url), code = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'sounds.js').map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('音名から、正しい周波数を求める', () => { assert.equal(hz('A4'), 440); assert.ok(Math.abs(hz('C4') - 261.626) < .01); assert.ok(Math.abs(hz('Eb4') - 311.127) < .01); });

test('画面で指定している効果音は、すべて定義済みで、使用しない定義も残っていない', () => {
  const direct = [...code.matchAll(/\b(?:se|snd|orElse|later)\([^()]*?'([a-z]+\d?)'/g), ...code.matchAll(/\b(?:se|snd)\([^()',]*\? '[a-z]+\d?' : '([a-z]+\d?)'/g), ...code.matchAll(/\bse: '([a-z]+)'/g)].map((m) => m[1]); assert.ok(direct.length > 80);
  assert.deepEqual([...new Set(direct)].filter((k) => !SOUNDS[k]), []);
  assert.deepEqual(Object.keys(SOUNDS).filter((k) => !new RegExp(`'${k}'`).test(code)), []);
});

test('すべての音に、途切れ、音割れ、無音がなく、指定した大きさになる', () => {
  for (const [k, s] of Object.entries(SOUNDS)) for (let i = 1; i <= (s.kinds || 1); i++) {
    const x = render(s, i), peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0), at = x.findIndex((v) => Math.abs(v) > peak * .1) / RATE;
    assert.ok(Number.isFinite(peak) && x.every(Number.isFinite), `${k}: 数値の異常`); assert.ok(peak > .01 && peak < .98, `${k}: 最大値 ${peak}`); assert.ok(Math.abs(loudness(x) - s.db) < 1, `${k}: 大きさ ${loudness(x)}`);
    assert.ok(Math.abs(x[0]) < .05 && Math.abs(x[x.length - 1]) < .01, `${k}: 端の雑音`); assert.ok(x.length / RATE < 2.7, `${k}: 長さ`); assert.ok(at < .12, `${k}: 立ち上がりの遅れ ${at}`);
  }
});

test('同じ指定からは、同じ波形ができる', () => { assert.deepEqual(render(SOUNDS.cut, 2), render(SOUNDS.cut, 2)); assert.notDeepEqual(render(SOUNDS.grass, 1), render(SOUNDS.grass, 2)); });

test('専用の音が鳴った場合は、決定音を重ねない', () => {
  const heard = []; listen((n) => heard.push(n));
  orElse('ok', () => se('coin')); orElse('ok', () => {}); orElse('back', () => false); orElse(null, () => {}); listen(null); assert.deepEqual(heard, ['coin', 'ok']);
});

test('装備の等級が高いほど、獲得時の音が大きい', () => {
  const l = RARITY.map((_, rarity) => lootSound({ rarity })); assert.ok(l.every((k) => SOUNDS[k])); for (let i = 1; i < l.length; i++) assert.ok(SOUNDS[l[i]].db >= SOUNDS[l[i - 1]].db); assert.equal(lootSound({ rarity: 0, effect: { id: 'gale' } }), 'loot3');
});

test('攻撃を伴う技には、専用の命中音がある', async () => {
  globalThis.document ||= { createElement: () => ({ getContext: () => ({}) }) }; const { soundOf } = await import('../js/foe-kit.js');
  for (const [k, [n]] of Object.entries(HIT)) assert.ok(SOUNDS[n], k); for (const j in JOBS) assert.ok(SOUNDS[WEAPON[j]?.[0]], j); for (const k in SPIRITS) assert.ok(HIT[k] || k === 'spirit.carbuncle', k);
  for (const [k, s] of [...Object.entries(SKILLS), ...Object.entries(ENEMY_ACTS)]) if (['phys', 'magic'].includes(s.type)) assert.ok(HIT[k] || s.elems || s.score || SOUNDS[soundOf(k)?.[0]], k); // 合体技は、段ごとの属性の音を使用する
});
