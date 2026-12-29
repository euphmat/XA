// 長い体の竜。道に沿って泳ぐ胴、たてがみ、ひげ、爪を、1コマごとに組み立てる。座標の決まりは shape.js と同じ
import { V, clamp, smin, smax, ball, egg, rod, box, part, put, facing, hand, lock, grain, D, TAU } from './shape.js';

/** 点を滑らかに結んだ道。長さを指定して、位置と進む向きを求める */
export function trail(P, n = 26) {
  const A = [], G = (i) => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)]; A.push([0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } A.push(P.at(-1));
  const L = [0]; for (let i = 1; i < A.length; i++) L.push(L[i - 1] + V.len(V.sub(A[i], A[i - 1]))); const len = L.at(-1), pos = (s) => { if (s <= 0) return V.add(A[0], V.unit(V.sub(A[1], A[0])), s); if (s >= len) return V.add(A.at(-1), V.unit(V.sub(A.at(-1), A.at(-2))), s - len); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (L[m] <= s) a = m; else b = m; } return V.mix(A[a], A[b], (s - L[a]) / (L[b] - L[a] || 1)); };
  return { len, pos, dir: (s) => V.unit(V.sub(pos(s + 3), pos(s - 3))) };
}
/** 背の向き。上を基準とし、縦に進む間は手前へ向ける */
const spine = (t, ref) => V.unit(V.sub(ref, V.mul(t, V.dot(ref, t))));
/** 竜の頭。x は横、y は頭の上、z は鼻先の向き。kind は、天の竜（sky）と海の竜（sea） */
export function dragonHead(list, id, o, { open = .2, kind = 'sky', wave = 0 } = {}) {
  const J = open * 34 * D, c = Math.cos(J), s = Math.sin(J), sea = kind === 'sea', low = (y, z) => [y * c + z * s, z * c - y * s];
  part(list, id, [0, 1, 6], 24, (x, y, z) => { const X = Math.abs(x); let d = egg(X, y - 2, z + 1, 8, 7.4, 9.6); d = smin(d, box(x, y - .6 + (z - 12) * .08, z - 13, 4.6 - (z - 8) * .06, 2.8, 9, 2.2), 3); d = smin(d, egg(X - 2.4, y - 3.4, z - 20.4, 2.5, 2.2, 2.6), 1.2); d = smin(d, rod(X, y, z, [2.4, 5, 11], [7, 7.6, 2], 1.7, 1.9), 1); d = smax(d, -egg(X - 5.6, y - 4, z - 7.6, 2.4, 1.5, 2.8), .6); return smax(d, -(y + 2.2 + Math.max(0, 6 - z) * .5), .5) * .85; }, (x, y, z) => (y < -1.4 && Math.abs(x) < 3.8 && z > 4 ? 'maw' : y < 0 && z > 6 ? 'belly' : grain(x * .5, y * .5, z * .4) > .5 ? 'scale2' : 'scale'), o);
  part(list, id + 1, [0, -5, 6], 22, (x, y, z) => { const [u, w] = low(y + 2.4, z - 1); let d = box(x, u + 2, w - 9, 4 - w * .04, 1.8, 10.5, 1.6); d = smin(d, egg(x, u + 1, w - 1, 5.6, 4, 5), 2); return Math.max(d, u - .3) * .85; }, (x, y, z) => (low(y + 2.4, z - 1)[0] > -.7 ? 'maw' : 'belly'), o);
  for (const q of [1, -1]) {
    part(list, id + 2, [q * 5.8, 4, 7.4], 3, (x, y, z) => egg(x - q * 5.4, y - 4, z - 7.4, 1.9, 1.5, 2.1), 'eye', o);
    for (const [z0, l] of [[20, 4.4], [15, 2.6], [11, 2.6]]) part(list, id + 3, [q * 3.6, -3, z0], 6, (x, y, z) => rod(x, y, z, [q * 3.6, -1, z0], [q * 3.8, -1.6 - l, z0 + .6], 1, .1), 'fang', o); for (const [z0, l] of [[18, 3.4], [13, 2]]) { const a = [q * 3.2, -1.6, z0], y0 = -2.4 + a[1] * c - (z0 - 1) * s + 1.4 * c, z1 = 1 + (z0 - 1) * c, b = [a[0], y0, z1]; part(list, id + 3, b, 6, (x, y, z) => rod(x, y, z, b, [a[0], y0 + l * c, z1 + l * s], .95, .1), 'fang', o); }
    if (sea) { for (let i = 0; i < 4; i++) { const a = [q * 6, 5 - i * 3, -1], b = [q * (15 + i * 2), 13 - i * 7 + wave * 2, -13 - (i % 2) * 3]; part(list, id + 4, V.mix(a, b, .5), 13, (x, y, z) => { const p = [x, y, z], v = V.sub(b, a), k = clamp(V.dot(V.sub(p, a), v) / V.dot(v, v)), m = V.sub(p, V.add(a, v, k)); return Math.max(Math.hypot(m[0] * 1.6, m[1] * .55, m[2]) - 1.9 * (1 - k * .6), -9); }, 'fin', o); } part(list, id + 5, [0, 13, -3], 18, (x, y, z) => Math.max(Math.abs(x) - .9, egg(x, y - 9, z + 4, 9, 13 - z * .3, 10.5)) * .8, (x, y, z) => (Math.abs(Math.sin(Math.atan2(y - 2, -z) * 9)) > .75 ? 'scale2' : 'fin'), o); }
    else { const a = [q * 4.6, 7, 0], b = [q * 8.4, 14, -11], e = [q * 7, 18, -25], f = [q * 13, 22, -14]; part(list, id + 4, b, 20, (x, y, z) => Math.min(smin(rod(x, y, z, a, b, 2.2, 1.7), rod(x, y, z, b, e, 1.7, .2), .8), rod(x, y, z, V.mix(a, b, .7), f, 1.3, .2)), 'horn', o); }
    // 鼻先から流れるひげ
    lock(list, id + 6, [q * 4.4, 1, 20], [q * 15, 9 + wave * 5, 12], [q * 17, 4 - wave * 7, -16], 1.35, 'whisk', o, wave * 3 + q);
  }
  if (!sea) for (let i = 0; i < 11; i++) { const a = (-120 + i * 24) * D, x = Math.sin(a), y = Math.cos(a), l = 20 + 7 * Math.abs(Math.sin(i * 2.7)); lock(list, id + 7 + i % 2, [x * 6, 1 + y * 5.4, -4], [x * 13, 2 + y * 12, -11], [x * 12 + wave * 3, 3 + y * 11 + wave * 2, -11 - l], 4.2, i % 3 ? 'mane' : 'mane2', o, i * 1.9 + wave * 3); }
}
/**
 * 竜の全身。way は trail の道、h は頭の付け根の位置（道の始まりからの長さ）。len は体の長さ、r は太さ。
 * end を過ぎた部分は描かず、start より手前も描かない。戻り値は、口、目、頭の位置
 */
export function wyrm(list, way, h, { len = 250, r = 9, kind = 'sky', open = .3, wave = 0, ref = [0, 1, .5], start = -1e3, end = 1e4, step = 5, legs = [.2, .56], grow = null, head = true } = {}) {
  const n = Math.round(len / step), sea = kind === 'sea', thick = (k) => r * (grow ? grow(k) : k < .12 ? .8 + k * 2 : 1.04 * Math.pow(1 - (k - .12) / .88, .62) + .06), N = Array.from({ length: n + 1 }, (_, i) => { const s = h - i * step, p = way.pos(s), t = way.dir(s), u = spine(t, ref); return { s, p, t, u, x: V.cross(u, t), r: thick(i / n), k: i / n }; });
  for (let i = 0; i < n; i++) {
    const a = N[i], b = N[i + 1]; if (a.s > end || b.s < start) continue; const seg = 30 + (i % 2), v = V.sub(b.p, a.p), vv = V.dot(v, v);
    part(list, 30, V.mix(a.p, b.p, .5), a.r + step * .5 + .5, (x, y, z) => rod(x, y, z, a.p, b.p, a.r, b.r), (x, y, z) => { const q = V.sub([x, y, z], a.p), m = clamp(V.dot(q, v) / vv), w = V.sub(q, V.mul(v, m)), U = V.dot(w, a.u) / a.r, X = V.dot(w, a.x) / a.r, l = (h - a.s) + m * step; if (U < -.34) return ((l / 4.6) % 1 + 1) % 1 < .24 ? 'belly2' : 'belly'; const an = Math.atan2(X, U) * a.r / 4.4, row = Math.floor(l / 4.4), e = ((an + (row % 2) * .5) % 1 + 1) % 1, f = ((l / 4.4) % 1 + 1) % 1; return (e - .5) ** 2 + (f - .35) ** 2 > .27 ? 'scale2' : U > .8 && !sea ? 'mane2' : 'scale'; });
    // 背のたてがみ、または背びれ
    if (i > 1 && i < n - 3) { const k = a.r / r, w = Math.sin(i * .7 + wave * TAU) * .3; if (!sea) lock(list, 32 + i % 2, V.add(a.p, a.u, a.r * .7), V.add(V.add(a.p, a.u, a.r + 6 * k), a.t, -4), V.add(V.add(V.add(a.p, a.u, a.r + (9 + 4 * Math.abs(Math.sin(i * 1.3))) * k), a.t, -13 * k), a.x, w * 10), 3.6 * k + .5, i % 3 ? 'mane' : 'mane2', undefined, i + wave * 4); else if (i % 3 === 0) { const f = r * (1.05 + .3 * Math.sin(i * 1.7)) * k, q = V.add(a.p, a.u, a.r * .5), e = V.add(V.add(a.p, a.u, a.r + f), a.t, -f * .9); part(list, 32, V.mix(q, e, .5), f + 5, (x, y, z) => { const p = V.sub([x, y, z], q), d = V.sub(e, q), m = clamp(V.dot(p, d) / V.dot(d, d)), g = V.sub(p, V.mul(d, m)); return (Math.hypot(V.dot(g, a.x) * 3, V.dot(g, a.t) * .8, V.dot(g, a.u) * .8) - r * .42 * k * (1 - m * .9) - .2) * .6; }, 'fin'); } }
  }
  // 爪のある足
  for (const [j, k] of legs.entries()) { const i = Math.round(k * n), a = N[i]; if (!a || a.s > end || a.s < start) continue; for (const q of [1, -1]) { const z = a.r / 9, S = V.add(V.add(a.p, a.x, q * a.r * .8), a.u, -a.r * .3), sw = Math.sin(wave * TAU + j * 2 + (q > 0 ? 0 : 2)) * 5, e = V.add(V.add(V.add(S, a.x, q * 7 * z), a.u, -6 * z), a.t, (-8 + sw) * z), w = V.add(V.add(e, a.t, (11 + sw * .4) * z), a.u, -8 * z); part(list, 40 + j * 12 + (q > 0 ? 6 : 0), V.mix(S, w, .5), 17 * z, (x, y, z2) => smin(rod(x, y, z2, S, e, 4.6 * z, 3 * z), rod(x, y, z2, e, w, 3 * z, 2 * z), 1.4), 'scale'); hand(list, 41 + j * 12 + (q > 0 ? 6 : 0), { at: w, R: facing(V.add(a.t, a.u, -.6), V.mul(a.u, -1)), s: .86 * z }, { curl: .34, side: q, spread: .5, mat: 'scale', nail: 'fang', thumb: .2 }); } }
  // 尾の先の房、または尾びれ
  { const a = N[n]; if (a.s > start && a.s < end) for (let i = 0; i < 5; i++) { const d = (i - 2) / 2; lock(list, 60 + i % 2, a.p, V.add(V.add(a.p, a.t, -10), a.u, d * 9), V.add(V.add(a.p, a.t, -24 + Math.abs(d) * 5), a.u, d * (sea ? 20 : 12) + wave * 3), sea ? 3.4 : 3.2, sea ? 'fin' : i % 2 ? 'mane2' : 'mane', undefined, i * 2 + wave * 3); } }
  const a = N[0]; if (!head || a.s > end) return { head: a.p, neck: a.p }; const o = { at: V.add(a.p, a.t, 4), R: [a.x, a.u, a.t], s: r / 9 * 1.12 }; dragonHead(list, 1, o, { open, kind, wave: Math.sin(wave * TAU) });
  return { mouth: put(o.at, o.R, [0, -3, 18], o.s), eye: put(o.at, o.R, [0, 4, 8], o.s), head: a.p };
}
