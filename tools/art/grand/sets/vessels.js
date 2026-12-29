// 桃源の香炉と、神々の酒杯
import { V, clamp, smin, ball, egg, rod, part, put, turned, lock, D, TAU } from '../shape.js';
import { CELADON, NECTAR } from '../mats.js';

/** 三本の足を持つ香炉。lid は蓋の持ち上がり、w は炎の揺れ */
const censer = (lid, w = 0) => (list) => {
  part(list, 10, [0, 46, 0], 44, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), belly = egg(x, y - 44, z, 39, 23, 39) + Math.cos(a * 12) * .5; return Math.max(smin(belly, Math.max(r - 30, Math.abs(y - 62) - 4), 4), y - 65, -(Math.max(r - 27, 52 - y))) * .7; }, (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z); if (y > 61.4) return r < 27.6 ? 'dark' : 'gold'; if (Math.abs(y - 44) < 2.2 || Math.abs(y - 57.4) < 1.1) return 'gold'; const p = ((a / TAU * 6 + 6.5) % 1 - .5) * TAU / 6 * 38, q = Math.hypot(p, y - 34); const k = Math.atan2(y - 34, p); return y < 41 && q < 5.4 + 2.2 * Math.abs(Math.cos(k * 2.5)) ? (q < 2 ? 'gold' : 'pink') : y < 41 ? 'jade2' : 'jade'; });
  for (let i = 0; i < 3; i++) { const a = (i / 3 * 360 + 26) * D, s = Math.sin(a), c = Math.cos(a), A = [s * 24, 30, c * 24], B = [s * 37, 16, c * 37], C = [s * 31, 2, c * 31]; part(list, 12, B, 26, (x, y, z) => smin(smin(rod(x, y, z, A, B, 8.4, 5.4), rod(x, y, z, B, C, 5.4, 4), 2), egg(x - C[0] - s * 3, y - 1.6, z - C[2] - c * 3, 6, 3.4, 6), 1.6), (x, y) => (y < 7 || Math.abs(y - 20) < 1.6 ? 'gold' : 'jade2')); }
  for (const s of [1, -1]) { const P = Array.from({ length: 9 }, (_, i) => { const a = (-70 + i * 25) * D; return [s * (37 + Math.cos(a) * 13), 58 + Math.sin(a) * 16, 0]; }); part(list, 14, [s * 42, 58, 0], 26, (x, y, z) => { let d = 1e3; for (let i = 0; i < 8; i++) d = Math.min(d, rod(x, y, z, P[i], P[i + 1], 3.4 - Math.abs(i - 3.5) * .3, 3.4 - Math.abs(i - 2.5) * .3)); return d; }, 'gold'); }
  if (lid > .02) part(list, 20, [0, 60, 0], 27, (x, y, z) => egg(x, y - 57, z, 25, 5 + 3 * Math.sin(w), 25), 'ember');
  const o = { at: [-lid * 12, 65 + lid * 40, -lid * 6], R: turned(0, 0, lid * -14) };
  part(list, 30, [0, 9, 0], 34, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), d = Math.max(egg(x, y + 2, z, 32, 21, 32), -y), hole = Math.hypot(((a / TAU * 8 + 8.5) % 1 - .5) * TAU / 8 * r, (y - 8) * 1.1) - 4.2; return Math.max(d, r > 14 ? -hole : -9) * .62; }, (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z), hole = Math.hypot(((a / TAU * 8 + 8.5) % 1 - .5) * TAU / 8 * r, (y - 8) * 1.1); return y < 2.4 || r > 14 && hole < 5.8 || Math.abs(y - 15.4) < .8 ? 'gold' : 'jade'; }, o);
  if (lid <= .3) part(list, 31, [0, 8, 0], 26, (x, y, z) => egg(x, y - 2, z, 27, 15, 27), 'ember', o);
  // 蓋のつまみ。蓮のつぼみ
  part(list, 32, [0, 24, 0], 13, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), k = clamp((y - 18) / 15); return Math.max(r - 7.6 * Math.sin(Math.PI * clamp(k * .9 + .1)) ** .8 * (1 + .1 * Math.cos(a * 6)), Math.abs(y - 26) - 9) * .6; }, (x, y, z) => (y < 20.4 ? 'gold' : 'pink'), o);
  return { mouth: [0, 68, 0], lid: put(o.at, o.R, [0, 20, 0]), box: [-66, -20, 66, 160] };
};
/** 二つの取っ手を持つ杯。tilt は傾き（度。正で左へ注ぐ） */
const chalice = (tilt, w = 0) => (list) => {
  const o = { at: [0, 56, 0], R: turned(0, 0, tilt) }, prof = (y) => { const k = clamp((y + 4) / 40); return 6 + 23 * Math.sin(k * 1.52) ** .74 + (y > 30 ? (y - 30) * .5 : 0); };
  part(list, 10, [0, 14, 0], 38, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z), R = prof(y) + (y < 14 ? Math.abs(Math.cos(a * 6)) * 1.5 : 0); return Math.max(Math.abs(r - R + 1.4) - 1.4, y - 36, -y - 4) * .5; }, (x, y, z) => { const a = Math.atan2(x, z); if (y > 32.6) return 'gold'; if (y > 18 && y < 28) { const p = ((a / TAU * 8 + 8.5) % 1 - .5) * TAU / 8 * 28, i = Math.floor((a / TAU * 8 + 8.5)) % 2; if (Math.hypot(p, y - 23) < 3.6) return i ? 'ruby' : 'blue'; if (Math.hypot(p, y - 23) < 5) return 'gold'; return 'gold2'; } return Math.abs(y - 16) < 1.6 || Math.abs(y - 30) < 1.2 ? 'gold' : 'gold'; }, o);
  part(list, 11, [0, 28, 0], 34, (x, y, z) => { const q = put([0, 0, 0], [0, 1, 2].map((i) => [o.R[0][i], o.R[1][i], o.R[2][i]]), [0, 1, 0]), lev = 30 - Math.abs(tilt) * .1 - (x * q[0] + z * q[2]) / Math.max(.25, q[1]) * -.9 + Math.sin(x * .2 + w * 3) * .7; return Math.max(Math.hypot(x, z) - prof(y) + 2.2, Math.abs(y - lev) - 1.4, y - 36.4) * .5; }, 'wine', o);
  part(list, 12, [0, -22, 0], 40, (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(x, z); let d = rod(x, y, z, [0, -2, 0], [0, -44, 0], 4, 3.4); d = smin(d, egg(x, y + 20, z, 8, 5.4, 8), 2); return smin(d, Math.max(r - 8 - 15 * clamp((-38 - y) / 12) ** 1.6 - Math.cos(a * 8) * .7, -52 - y, y + 36), 3) * .7; }, (x, y) => (Math.abs(y + 20) < 1.5 ? 'ruby' : y < -47.4 ? 'gold' : y < -40 ? 'gold2' : 'gold'), o);
  for (const s of [1, -1]) { const P = Array.from({ length: 11 }, (_, i) => { const k = i / 10, a = (84 - k * 196) * D, r = 13 + 3 * Math.sin(k * 3.1); return [s * (27 - k * 5 + Math.cos(a) * r), 17 + Math.sin(a) * r * 1.02, 0]; }); part(list, 14, [s * 34, 16, 0], 26, (x, y, z) => { let d = 1e3; for (let i = 0; i < 10; i++) d = Math.min(d, rod(x, y, z, P[i], P[i + 1], 2.7, 2.7)); return Math.min(d, ball(x - P[0][0], y - P[0][1], z, 3.8)); }, 'gold', o); }
  return { lip: put(o.at, o.R, [-31, 36, 0]), cup: put(o.at, o.R, [0, 30, 0]), box: [-84, -10, 84, 120] };
};
export default {
  censer: { mats: CELADON, tilt: 16, light: [-.46, .64, .6], frames: { shut: censer(0), open0: censer(.2, .4), open1: censer(.62, 1.2), open2: censer(1, 2) } },
  chalice: { mats: NECTAR, tilt: 14, light: [-.46, .64, .6], frames: { up: chalice(0), tip0: chalice(14, .6), tip1: chalice(34, 1.4), tip2: chalice(56, 2.2), tip3: chalice(74, 3) } },
};
