// 効果音を、確認用の WAV ファイルとして書き出す。使い方: node tools/sound/wav.js [出力先] [音の名前…]
import { mkdirSync, writeFileSync } from 'node:fs';
import { SOUNDS } from '../../js/sounds.js';
import { render, RATE } from '../../js/synth.js';

const [dir = '/tmp/xa-se', ...names] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
for (const k of names.length ? names : Object.keys(SOUNDS)) {
  const x = render(SOUNDS[k]), b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2)); writeFileSync(`${dir}/${k}.wav`, b);
}
console.log(`${dir} に書き出しました。`);
