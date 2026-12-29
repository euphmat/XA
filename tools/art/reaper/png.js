// 色数を抑えた PNG の書き出し
import { deflateSync } from 'node:zlib';
const TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = TABLE[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
/** RGBA の配列を PNG にする。256色以下に限る */
export function png(W, H, rgba) {
  const seen = new Map([[0, 0]]), idx = Buffer.alloc((W + 1) * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, v = rgba[k + 3] ? (255 << 24 | rgba[k + 2] << 16 | rgba[k + 1] << 8 | rgba[k]) >>> 0 : 0; let n = seen.get(v); if (n === undefined) { n = seen.size; if (n > 255) throw new Error('色が256を超えています'); seen.set(v, n); } idx[j * (W + 1) + 1 + i] = n; }
  const pal = Buffer.alloc(seen.size * 3), alpha = Buffer.from([0]); for (const [v, n] of seen) { pal[n * 3] = v & 255; pal[n * 3 + 1] = v >> 8 & 255; pal[n * 3 + 2] = v >> 16 & 255; } const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', pal), chunk('tRNS', alpha), chunk('IDAT', deflateSync(idx, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
