// 重騎士の大技の武具。崩山の神槌と、聖樹の大盾
import { V, clamp, smin, smax, box, ball, egg, rod, hoop, part, put, turned, under, D } from '../shape.js';
import { aimed } from '../../reaper/figure.js';
import { DIVINE } from '../mats.js';

/** 神槌。柄は y 軸に沿い、上端の頭は x 軸の両側へ張り出す。原点は柄の中央 */
function maul(list, id, o, bend = 0) {
  const up = 58, low = -52, off = (y) => bend * clamp((y - low) / (up - low)) ** 2 * 12, X0 = off(up);
  part(list, id, [X0 / 2, 0, 0], 62 + Math.abs(bend) * 10, (x, y, z) => { const Y = clamp(y, low, up), q = Math.hypot(x - off(Y), z); return Math.hypot(Math.max(0, q - 1.95), y - Y) - (q < 1.95 ? .2 : 0); }, (x, y) => ((y > -30 && y < -6) || (y > 10 && y < 30) ? ((y + 90) % 3 < 1 ? 'deep' : 'cloth') : 'wood'), o);
  for (const y of [low + 2, -32, -4, 8, 32, 44]) part(list, id + 1, [off(y), y, 0], 4.6, (a, b, c) => hoop(a - off(y), (b - y) * .6, c, 2.2, 1.1), 'gold', o);
  part(list, id + 2, [off(low), low - 5, 0], 9, (x, y, z) => smin(egg(x - off(low), y - low + 1, z, 3.4, 3.6, 3.4), rod(x, y, z, [off(low), low - 3, 0], [off(low), low - 12, 0], 2.2, .2), 1), 'gold', o);
  // 頭。両端が広がる石の塊を、金の帯で締める
  const h = { at: put(o.at, o.R, [X0, up + 4, 0], o.s || 1), R: under(o.R, turned(0, 0, -bend * 14)), s: o.s || 1 }, wide = (a) => 11.4 + Math.max(0, a - 9) * .42 - Math.max(0, a - 21) * 1.1;
  part(list, id + 3, [0, 0, 0], 32, (x, y, z) => { const a = Math.abs(x), w = wide(a); return Math.max(box(x, y, z, 25, w, w * .92, 1.6), (Math.abs(y) + Math.abs(z) - w * 1.52) * .7) * .86; }, (x, y, z) => { const a = Math.abs(x); if (a > 21.6) return 'gold'; if (Math.abs(a - 9) < 1.5) return 'gold'; if (Math.abs(a - 9) < 2.1 || a > 20.9) return 'deep'; if (a < 7.4) { const r = Math.hypot(x, y); if (z > 5 || z < -5) { if (r < 3) return 'gem'; if (r < 4.6) return 'gold'; } return Math.abs(Math.abs(y) - 6.4) < .7 ? 'gold' : 'plate'; } const s = a - 15.6, t = Math.abs(z) > Math.abs(y) * .9 ? y : z; return Math.abs(Math.hypot(s, t) - 3.4) < .5 || (Math.abs(s) < .5 && Math.abs(t) < 6.4) || (Math.abs(t) < .5 && Math.abs(s) < 3.4) ? 'rune' : 'stone'; }, h);
  for (const s of [1, -1]) { part(list, id + 4, [s * 27, 0, 0], 11, (x, y, z) => { const X = (x - s * 24) * s, r = Math.max(Math.abs(y), Math.abs(z), (Math.abs(y) + Math.abs(z)) * .72); return Math.max(X - 3.4 + r * .3, -X, r - 9.6) * .8; }, (x, y, z) => (Math.max(Math.abs(y), Math.abs(z)) < 3.4 ? 'gold' : 'plate'), h); }
  part(list, id + 5, [0, 15, 0], 10, (x, y, z) => smin(egg(x, y - 11, z, 4.4, 4, 4.4), rod(x, y, z, [0, 12, 0], [0, 23, 0], 2.8, .2), 1.4), 'gold', h); part(list, id + 5, [0, -13, 0], 7, (x, y, z) => egg(x, y + 12, z, 4.6, 4.6, 4.6), 'gold', h);
  const g = (x, y) => put(h.at, h.R, [x, y, 0], h.s); return { root: g(-4, 0), mid: g(-24, 12), tip: g(-27, 0), low: g(-24, -12), butt: put(o.at, o.R, [off(low), low - 10, 0], o.s || 1) };
}
const polar = (a, z = 0) => [Math.cos(a * D), Math.sin(a * D), z];
/** 握る位置を原点とした、振りの1コマ。a は柄の指す角度（0 が右、90 が真上）、face は打つ面の向き */
const swing = (a, face, { s = 1, bend = 0, hand = -36, z = 0 } = {}) => (list) => { const R = aimed(polar(a, z), polar(face)); return maul(list, 1, { at: put([0, 0, 0], R, [0, -hand, 0], s), R, s }, bend); };
const over = [[18, .5], [34, .7], [52, .3], [72, -.6], [94, -1.2], [116, -1.5], [138, -1.5], [160, -1.2], [180, -.7], [200, 0]], sweep = [[-44, .4], [-66, .1], [-88, -.8], [-112, -1.4], [-136, -1.6], [-160, -1.4], [-184, -1], [-210, -.5], [-236, .2], [-252, .5]];
const MAUL = { ...Object.fromEntries(over.map(([a, b], i) => [`over${i}`, swing(a, a + 90, { bend: b * .55, s: .94 })])), ...Object.fromEntries(sweep.map(([a, b], i) => [`rise${i}`, swing(a, a - 90, { bend: b * .55, s: 1.12 })])), hold0: swing(64, 154, { z: .1, s: 1.12 }), hold1: swing(72, 162, { z: .1, s: 1.12 }) };

/** 大盾。+z を向き、原点は下の尖端。中央に聖樹の浮き彫り。power は、紋様に通う光の量（0〜1） */
function aegis(list, o, power = 1) {
  const H = 88, half = (y) => { const k = clamp(y / H); return k < .62 ? 34 * Math.sin((k / .62) ** .74 * Math.PI / 2) : 34 - (k - .62) * 16; }, top = (x) => H - 9 + 9 * Math.exp(-((x / 9) ** 2)) + Math.abs(x) * .12 - Math.max(0, Math.abs(x) - 24) * .5, cy = 48;
  const rimd = (x, y) => Math.max((Math.abs(x) - half(clamp(y, 0, H))) * .8, y - top(x), -y), dome = (x, y) => 5.4 - (x / 34) ** 2 * 7.6 - ((y - cy) / 50) ** 2 * 2.4;
  const tree = (x, y) => { const X = Math.abs(x), t = y - 26; let d = X - 1.9 - Math.max(0, 5 - t) * .5 - Math.max(0, t - 18) * .1; if (t < -4 || t > 26) d = 9; for (const [a, b, c, e, w] of [[0, 8, 11, 19, 1.3], [0, 14, 8, 28, 1.2], [0, 4, 15, 9, 1.1], [11, 19, 17, 23, .8], [11, 19, 13, 29, .8], [8, 28, 5, 34, .7], [0, 24, 0, 35, 1.1], [0, 0, 9, -5, 1.2], [0, -1, 4, -9, 1]]) { const h = clamp(((X - a) * (c - a) + (t - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)); d = Math.min(d, Math.hypot(X - a - (c - a) * h, t - b - (e - b) * h) - w * (1 - h * .4)); } return d; };
  const leaf = (x, y) => { const X = Math.abs(x), t = y - 26; let d = 9; for (const [a, b] of [[17, 23], [13.4, 29.5], [5.2, 34.5], [16, 10], [0, 36.4], [10, 24], [19, 16], [8.6, 33]]) d = Math.min(d, Math.hypot((X - a) * 1, (t - b)) - 2.1); return d; };
  part(list, 1, [0, 44, 1], 58, (x, y, z) => { const r = rimd(x, y), f = dome(x, y), t = tree(x, y), u = leaf(x, y), relief = r < -5 ? Math.max(t < 0 ? 1.1 : 0, u < 0 ? 1.5 : 0) : 0, th = r > -4.6 ? 2.9 - Math.abs(r + 2.3) * .3 : 1.5 + relief; return Math.max(r, Math.abs(z - f) - (z > f ? th : 1.3)) * .62; }, (x, y, z) => {
    const r = rimd(x, y); if (z < dome(x, y) - .4) return r > -4.6 ? 'gold' : Math.abs((y % 12) - 6) < 1 ? 'deep' : 'dark'; if (r > -4.6) return Math.abs(r + 2.3) < .4 ? 'deep' : 'gold'; if (r > -5.4) return 'deep'; if (r > -7.6) return power > .5 && ((Math.atan2(x, y - cy) * 13 + 90) % 1.5) < .85 ? 'rune' : 'plate'; if (r > -8.3) return 'gold'; if (leaf(x, y) < 0) return power > .2 ? 'gem' : 'gold'; if (tree(x, y) < 0) return 'gold'; const q = Math.hypot(x, y - cy - 1); return power > .7 && Math.abs(q - 23) < .5 && r < -9 ? 'rune' : 'stone';
  }, o);
  // 頂の飾り、左右の翼、中央の宝玉
  part(list, 3, [0, H + 3, 3], 12, (x, y, z) => smin(egg(x, y - H + 1, z - 3.4, 5, 5, 3.6), rod(x, y, z, [0, H, 3], [0, H + 12, 3], 2.6, .2), 1.6), 'gold', o); part(list, 4, [0, H - 1, 6.6], 4, (x, y, z) => egg(x, y - H + 1, z - 6.4, 2.6, 2.6, 1.6), 'gem', o);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const p = [s * 29, 72 - i * 7.6, -1], e = [s * (51 - i * 4.4), 88 - i * 11, -5]; part(list, 5, V.mix(p, e, .5), 17, (x, y, z) => { const a = rod(x, y, z * 1.5, p, [e[0], e[1], e[2] * 1.5], 3.3, .2); return a * .8; }, i % 2 ? 'plate' : 'gold', o); }
  return { mid: put(o.at, o.R, [0, cy, 6]), top: put(o.at, o.R, [0, H + 8, 3]) };
}
const turnedShield = (yaw, power, pitch = 0) => (list) => aegis(list, { at: [0, 0, 0], R: turned(yaw, pitch) }, power);
const SHIELD = { ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`spin${i}`, turnedShield(i * 30, .3)])), lit0: turnedShield(-14, .3), lit1: turnedShield(-14, .6), lit2: turnedShield(-14, 1) };
export default { maul: { mats: DIVINE, frames: MAUL }, shield: { mats: DIVINE, tilt: 6, frames: SHIELD } };
