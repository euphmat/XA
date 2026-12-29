// 死神の大鎌。柄は y 軸に沿い、刃は上端から -x の方向へ伸びる。原点は柄の中央
import { V, clamp, smin, smax, ball, egg, rod, box, hoop, part, put, turned } from './solid.js';

/** 3点を通る円 [中心x, 中心y, 半径] */
function circle([ax, ay], [bx, by], [cx, cy]) { const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), a = ax * ax + ay * ay, b = bx * bx + by * by, c = cx * cx + cy * cy, x = (a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d, y = (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d; return [x, y, Math.hypot(ax - x, ay - y)]; }

/** 髑髏。+z を向き、原点は頭の中央。頭の半径は約9。jaw は口の開き（0〜1） */
export function skull(list, id, o, { jaw = .2, teeth = true, eye = 'eye' } = {}) {
  const face = (x, y, z) => {
    const X = Math.abs(x); let d = egg(x, y - 2, z + 2.5, 8.4, 8.8, 10); d = smin(d, egg(x, y + 5.5, z - 3.4, 5.4, 5.6, 5.4), 2.4); d = smin(d, rod(X, y, z, [6.9, 2.4, 4.6], [1.2, -.4, 8.2], 1.7, 1.5), 1.1); d = smin(d, rod(X, y, z, [7.2, -2.6, 2.4], [3.8, -5.6, 7], 1.5, 1.4), 1.2); d = smin(d, box(x, y + 8.6, z - 5.4, 3.7, 2.3, 3.1, 1.6), 1.2);
    d = smax(d, -egg(X - 3.7, y + 1.9, z - 8.4, 2.9, 2.5, 5.2), .5); d = smax(d, -rod(X, y, z, [0, -4.4, 9.6], [1.1, -6.6, 9.4], .7, .8), .35); return smax(d, -egg(X - 10.4, y - .5, z - 2, 3, 4.4, 4.6), 1.4);
  };
  part(list, id, [0, -1.5, 1], 15, face, (x, y, z) => (Math.hypot((Math.abs(x) - 3.7) / 3.1, (y + 1.9) / 2.7) < 1 && z < 7.6 ? 'hollow' : Math.abs(x) < 2.2 && y < -4 && y > -7.6 && z < 8.6 && z > 6 ? 'hollow' : teeth && y < -8.6 && z > 4.6 && Math.abs(x) < 3.9 && Math.abs(((x + 20) % 1.5) - .75) > .5 ? 'hollow' : 'bone'), o);
  const a = -jaw * 26, R = turned(0, a), M = (p) => { const q = V.sub(p, [0, -4.5, -1]); return V.add([0, -4.5, -1], put([0, 0, 0], R, q)); }, [p, q, r] = [M([6.2, -5.6, 0]), M([5.2, -11.6, 2.6]), M([1.6, -13.6, 7.6])], T = M([0, -11.6, 6.6]);
  part(list, id + 1, [0, -11, 4], 13, (x, y, z) => { const X = Math.abs(x); return smin(smin(rod(X, y, z, p, q, 1.4, 1.5), rod(X, y, z, q, r, 1.5, 1.6), .8), rod(X, y, z, r, [0, r[1], r[2] + .4], 1.6), .8); }, (x, y, z) => (teeth && y > r[1] + .5 && z > 4 && Math.abs(((x + 20) % 1.5) - .75) > .5 ? 'hollow' : 'bone'), o);
  part(list, id + 2, [0, -5, 2], 8, (x, y, z) => egg(x, y + 6, z - 2, 4, 5, 3.4), 'hollow', o);
  if (eye) for (const s of [1, -1]) part(list, id + 3, [s * 3.7, -1.9, 6.4], 1.8, (x, y, z) => egg(x - s * 3.7, y + 1.9 - s * x * 0, z - 6.4, 1.5, 1.15, 1), eye, o);
}

/**
 * 大鎌。bend は柄のしなり（正の値で、刃が遅れて後ろへ残る）、span は刃の長さ。
 * 戻り値は、刃の付け根、刃の中ほど、刃先の座標
 */
export function scythe(list, id, o, { bend = 0, span = 78, up = 76, low = -70, metal = 'steel', edge = 'edge', rune = 'rune', ring = 'gold', wood = 'wood' } = {}) {
  const off = (y) => { const k = clamp((y - low) / (up - low)); return bend * k * k * 14 + Math.sin(k * Math.PI * 2) * 1.6; }, B = span, tilt = bend * .32, [ct, st] = [Math.cos(tilt), Math.sin(tilt)], x0 = off(up), blade = (x, y) => { const X = x - x0, Y = y - up; return [X * ct + Y * st, -X * st + Y * ct]; };
  part(list, id, [x0 / 2, (up + low) / 2, 0], (up - low) / 2 + 6 + Math.abs(bend) * 8, (x, y, z) => { const Y = clamp(y, low, up), X = x - off(Y), q = Math.hypot(X, z), r = 1.75 + (Y > 40 || Y < -46 ? .35 : 0); return Math.hypot(Math.max(0, q - r), y - Y) * (q < r ? 1 : 1) - (q < r ? Math.min(r - q, .2) : 0); }, (x, y, z) => { const wrap = (y > -34 && y < -8) || (y > 14 && y < 36); return wrap ? (((y + Math.atan2(z, x - off(y)) * .5 + 100) % 3) < 1 ? 'cord2' : 'cord') : wood; }, o);
  for (const y of [low + 3, -36, -6, 12, 38, up - 16]) part(list, id + 1, [off(y), y, 0], 4.4, (a, b, c) => hoop(a - off(y), (b - y) * .62, c, 2, 1), ring, o);
  part(list, id + 2, [off(low), low - 6, 0], 12, (x, y, z) => { const X = x - off(low); return smin(egg(X, y - low, z, 2.9, 3.4, 2.9), rod(X, y, z, [0, low - 2, 0], [0, low - 15, 0], 1.9, .2), 1); }, ring, o);
  // 刃。外側の弧と内側の弧に挟まれた三日月
  const tip = [-B, -23], [ax, ay, ar] = circle([5, 7], [-B * .46, 17.5], tip), [bx, by, br] = circle([3, -10], [-B * .43, 1.5], tip), inner = (x, y) => Math.hypot(x - bx, y - by) - br, flat = (x, y) => Math.max(Math.hypot(x - ax, y - ay) - ar, -inner(x, y), x - 4);
  part(list, id + 3, [x0 - B * .48, up - 2, 0], B * .56 + 6, (x, y, z) => { const [X, Y] = blade(x, y), e = inner(X, Y), th = clamp(e * .24, .12, 1.9); return Math.max(flat(X, Y) * .92, (Math.abs(z) - th) * .9) * .86; }, (x, y) => { const [X, Y] = blade(x, y), e = inner(X, Y), w = Math.max(.1, e - (Math.hypot(X - ax, Y - ay) - ar)), k = e / w, s = X / -B; if (k < .3) return edge; if (s > .06 && s < .8 && Math.abs(k - .62) < .05) return rune; if (s > .1 && s < .72 && k > .4 && k < .6) { const q = (s * 34) % 2; if (q < .42 && (Math.floor(s * 17) % 3 || k > .5)) return rune; } return k > .86 ? 'back' : metal; }, o);
  // 峰の棘と、反対側の爪
  const at = (s, h) => { const a0 = Math.atan2(7 - ay, 5 - ax), a1 = Math.atan2(tip[1] - ay, tip[0] - ax) + (Math.atan2(tip[1] - ay, tip[0] - ax) < a0 ? Math.PI * 2 : 0), a = a0 + (a1 - a0) * s, X = ax + Math.cos(a) * (ar + h), Y = ay + Math.sin(a) * (ar + h); return [x0 + X * ct - Y * st, up + X * st + Y * ct, 0]; };
  for (const [s, h, q] of [[.13, 11, .02], [.27, 8.5, .15], [.4, 6, .29]]) { const a = at(s, -2), b = at(q, h); part(list, id + 4, V.mix(a, b, .5), 10, (x, y, z) => rod(x, y, z * 1.6, a, b, 2.8, .15) * .7, 'back', o); }
  const claw = [[x0 + 2, up + 1, 0], [x0 + 14, up + 5, 0], [x0 + 24, up - 1, 0]]; part(list, id + 4, [x0 + 13, up + 2, 0], 15, (x, y, z) => smin(rod(x, y, z * 1.5, claw[0], claw[1], 3.4, 2.1), rod(x, y, z * 1.5, claw[1], claw[2], 2.1, .15), .8) * .72, metal, o);
  // 付け根の髑髏と角
  part(list, id + 5, [x0, up - 1, 0], 9, (x, y, z) => egg(x - x0, y - up + 1, z, 4.6, 7.4, 3.8), ring, o); const T = o?.at || [0, 0, 0], R = o?.R || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], k = o?.s || 1; for (const f of [1, -1]) skull(list, id + 6 + (f < 0 ? 4 : 0), { at: put(T, R, [x0 - .5, up + 1.5, f * 4.4], k), R: [V.mul(R[0], f), R[1], V.mul(R[2], f)], s: .52 * k }, { teeth: false, jaw: .1 });
  return { root: at(.02, -8), mid: at(.5, -5), tip: at(1, 0), top: [x0, up, 0], heel: [x0, up - 10, 0] };
}
