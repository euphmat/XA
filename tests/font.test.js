// 画面に表示する文字が、書体（Zen Antique Soft）に収録されているかを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');

test('使用しているすべての漢字と仮名が、書体に収録されている', () => {
  const euc = new TextDecoder('euc-jp'), have = new Set(read('tools/font/extra.txt').trim());
  for (const k of [4, 5, ...Array.from({ length: 32 }, (_, i) => 16 + i)]) for (let t = 1; t < 95; t++) have.add(euc.decode(new Uint8Array([0xA0 + k, 0xA0 + t]))); // 仮名と、第一水準の漢字
  const text = readdirSync(new URL('js/', root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => read(`js/${f}`)).join('') + read('index.html'), lost = new Set([...text].filter((c) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c) && !'々〆〇'.includes(c) && !have.has(c)));
  assert.equal([...lost].join(''), '', '収録されていない文字があります。tools/font/subset.py を実行してください。');
});
