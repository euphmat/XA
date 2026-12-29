// 文章の色付けの検査：文字の欠落がないこと、意味ごとの分類、アイコンの有無を確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, TERM, HEADS } from '../js/text.js';
import { SKILLS, ITEMS, FLOORS, JOBS, QUESTS } from '../js/data.js';
import { ARCANA } from '../js/arcana.js';
import { MAP } from '../js/icon-map.js';

const LINES = [...Object.values(SKILLS).flatMap((s) => [s.desc, s.when]), ...Object.values(ITEMS).map((i) => i.desc), ...Object.values(FLOORS).flatMap((f) => [f.desc, f.arrive]), ...Object.values(JOBS).map((j) => j.desc), ...Object.values(QUESTS).map((q) => q.text), ...Object.values(ARCANA).map((a) => a.text)].filter((t) => typeof t === 'string');
const word = (x) => (typeof x === 'string' ? x : x.text ?? x[0]);

test('色付けの前後で、説明文の文字が変わらない', () => { assert.ok(LINES.length > 300); for (const t of LINES) assert.equal(parse(t).map(word).join(''), t); });
test('アイコンは、すべて絵が用意されている', () => { for (const id of [...Object.values(TERM).map((t) => t[0]).filter(Boolean), ...Object.values(HEADS)]) assert.ok(MAP[id], id); });
