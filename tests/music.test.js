// BGMの検査：曲と音声ファイルの過不足、繰り返す区間、場面と曲の対応、音量の設定
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { TRACKS } from '../js/tracks.js';
import { battleTrack, bgm, playing } from '../js/music.js';
import { ENEMIES, FLOORS } from '../js/data.js';
import { volume, setVolume, LEVELS } from '../js/sound.js';

const dir = new URL('../assets/bgm/', import.meta.url), js = new URL('../js/', import.meta.url), code = readdirSync(js, { recursive: true }).filter((f) => f.endsWith('.js') && f !== 'tracks.js').map((f) => readFileSync(new URL(f, js), 'utf8')).join('\n');
/** Ogg Opus の内容。[チャンネル数, 長さ（秒）] */
function opus(b) { const h = b.indexOf('OpusHead'), end = b.lastIndexOf('OggS'); assert.ok(h > 0 && end > h, 'Ogg Opus ではない'); return [b[h + 9], (Number(b.readBigInt64LE(end + 6)) - b.readUInt16LE(h + 10)) / 48000]; }

test('すべての曲に音声ファイルがあり、使用しないファイルも残っていない', () => { assert.deepEqual(readdirSync(dir).sort(), Object.keys(TRACKS).map((k) => `${k}.ogg`).sort()); });

test('音声ファイルはステレオで、繰り返す区間と版の符号が内容に一致する', () => {
  for (const [k, t] of Object.entries(TRACKS)) {
    const b = readFileSync(new URL(`${k}.ogg`, dir)), [channels, length] = opus(b); assert.equal(channels, 2, k); assert.ok(b.length < 4e6, `${k}: ${b.length}`);
    assert.ok(t.name && t.from > 0 && t.to - t.from > 30 && length > t.to + .3 && length < t.to + 1, `${k}: ${length}`); assert.equal(t.v, createHash('sha256').update(b).digest('hex').slice(0, 8), k);
  }
});

test('すべての階と敵に、対応する曲がある', () => {
  for (const f of Object.values(FLOORS)) assert.ok(TRACKS[`area${f.area}`], `領域${f.area}`);
  const used = new Set(); for (const n of Object.keys(FLOORS)) for (const k of Object.keys(ENEMIES)) used.add(battleTrack([k], Number(n))); for (const k of used) assert.ok(TRACKS[k], k);
  const lord = Object.keys(ENEMIES).find((k) => ENEMIES[k].lord), last = Math.max(...Object.keys(FLOORS)); assert.equal(battleTrack([lord], 5), 'lord'); assert.equal(battleTrack([lord], last), 'last');
  for (const [, k] of code.matchAll(/\bbgm\('(\w+)'/g)) { assert.ok(TRACKS[k], k); used.add(k); } for (const f of Object.values(FLOORS)) used.add(`area${f.area}`); assert.deepEqual([...used].sort(), Object.keys(TRACKS).sort());
});

test('BGMと効果音の音量は、別に設定できる', () => {
  const was = volume(); setVolume(99, 'bgm'); assert.equal(volume('bgm'), LEVELS); assert.equal(volume(), was); setVolume(-1, 'bgm'); assert.equal(volume('bgm'), 0); setVolume(3); assert.equal(volume(), 3); assert.equal(volume('bgm'), 0); setVolume(was); setVolume(7, 'bgm');
});

test('音声を再生できない環境でも、曲の切り替えは停止しない', () => { bgm('title'); bgm('town', { resume: true }); bgm(null); assert.equal(playing(), null); });
