// 死神と冥王の立体。原点は衣の裾の中央。+z が手前、体は turn の向きへ回す
import { V, clamp, smin, smax, ball, egg, rod, box, hoop, part, put, turned, under, facing } from './solid.js';
import { scythe, skull } from './scythe.js';

const TAU = Math.PI * 2, wave = (a, s = 0) => Math.sin(a * 3 + s) * .5 + Math.sin(a * 7 + s * 2.3) * .3 + Math.sin(a * 13 + s * .7) * .2, noise = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
/** 衣の裾の破れ。角度ごとの切れ込みの深さ（0〜1） */
const torn = (a, n, s = 0) => { const q = ((a / TAU + 1) % 1) * n, i = Math.floor(q), k = q - i, h = .3 + noise(i + s) * .7; return h * (1 - Math.abs(k * 2 - 1)) ** .8; };
/** 肩 s から手首 w へ、2本の骨を曲げる。hint は、肘を向ける方向 */
function elbow(s, w, a, b, hint) { const d = V.sub(w, s), L = Math.min(V.len(d), a + b - .5), u = V.unit(d), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = V.unit(V.sub(hint, V.mul(u, V.dot(hint, u)))); return V.add(V.add(s, u, x), p, h); }
/** 柄の向き up と、刃の向き to から、大鎌の向きを求める */
export const aimed = (up, to) => { const y = V.unit(up), b = V.unit(V.sub(to, V.mul(y, V.dot(to, y)))), x = V.mul(b, -1); return [x, y, V.cross(x, y)]; };

/** 骨の手で柄を握る。p は柄の位置、d は柄の向き、w は手首 */
function grip(list, id, p, d, w, m = 'bone', k = 1) {
  const out = V.unit(V.sub(V.sub(w, p), V.mul(d, V.dot(V.sub(w, p), d)))), side = V.cross(d, out), at = (a, r, y) => V.add(V.add(V.add(p, out, Math.cos(a) * r), side, Math.sin(a) * r), d, y), palm = V.add(p, out, 4.4 * k);
  part(list, id, palm, 9 * k, (x, y, z) => { const q = V.sub([x, y, z], palm); return egg(V.dot(q, side), V.dot(q, d), V.dot(q, out), 3.1 * k, 5.2 * k, 2.4 * k) ; }, m);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { if (s < 0 && i > 0) continue; const y = (i - 1.5) * 2.7 * k * (s > 0 ? 1 : 0) + (s < 0 ? 5 * k : 0), a = [.5, 1.5, 2.5].map((v) => at(s * v, 4.3 * k, y + (s < 0 ? (v - .5) * 1.1 : 0))); part(list, id + 1, V.add(p, d, y), 8 * k, (x, Y, z) => Math.min(rod(x, Y, z, a[0], a[1], 1.45 * k, 1.3 * k), rod(x, Y, z, a[1], a[2], 1.3 * k, .9 * k)), m); }
}
/** 開いた手。n は手のひらの向き、d は指の向き、curl は指の曲がり（0〜1） */
function palm(list, id, p, d, n, curl, m = 'bone', k = 1) {
  d = V.unit(d); n = V.unit(V.sub(n, V.mul(d, V.dot(n, d)))); const s = V.cross(d, n), c = V.add(p, d, 4 * k); part(list, id, c, 9 * k, (x, y, z) => { const q = V.sub([x, y, z], c); return egg(V.dot(q, s), V.dot(q, d), V.dot(q, n), 4.6 * k, 5.2 * k, 2 * k); }, m);
  for (let i = 0; i < 5; i++) { const t = i === 4, a = t ? -1.15 : (i - 1.5) * .27, u = V.unit(V.add(V.mul(d, Math.cos(a)), s, Math.sin(a))); let q = V.add(V.add(p, d, t ? 2.6 * k : 8 * k), s, (t ? -3.4 : (i - 1.5) * 2.5) * k), bend = curl * .5; const L = (t ? 5 : 6.4 - Math.abs(i - 1.5) * .5) * k, P = [q]; for (let j = 0; j < 3; j++) { bend += curl * .55 + .1; q = V.add(V.add(q, u, Math.cos(bend) * L), n, Math.sin(bend) * L); P.push(q); }
    part(list, id + 1, V.mix(P[0], P[3], .5), L * 2.2 + 3, (x, y, z) => Math.min(rod(x, y, z, P[0], P[1], 1.5 * k, 1.3 * k), rod(x, y, z, P[1], P[2], 1.3 * k, 1.1 * k), rod(x, y, z, P[2], P[3], 1.1 * k, .35 * k)), m); }
}

/** 腕。骨の前腕と、広がった袖 */
function arm(list, id, s, w, hint, kit, sag) {
  const e = elbow(s, w, 29, 31, hint), u = V.unit(V.sub(w, e)), L = V.len(V.sub(w, e)), m = V.add(e, u, L * .56), side = V.unit(V.cross(u, [0, 1, 0])), nm = V.cross(side, u);
  part(list, id, V.mix(s, e, .5), 24, (x, y, z) => { const d = rod(x, y, z, s, e, 9, 7.6), q = V.sub([x, y, z], s), t = V.dot(q, V.unit(V.sub(e, s))); return (d - Math.sin(t * .55 + Math.atan2(V.dot(q, side), V.dot(q, nm)) * 2) * .55) * .8; }, 'robe');
  // 袖口は筒状に開き、下側が長く垂れる
  part(list, id + 1, V.mix(e, m, .6), 30, (x, y, z) => { const q = V.sub([x, y, z], e), t = V.dot(q, u), a = V.dot(q, side), b = V.dot(q, nm), h = Math.atan2(a, -b), k = clamp(t / (L * .56), -.4, 1.3), r = 7.4 + Math.max(0, k) ** 1.6 * 5.4, low = Math.max(0, Math.cos(h)), drop = low * low * Math.max(0, k) ** 2 * sag, R = Math.hypot(a, b) - r - drop - wave(h, 2) * .8 * Math.max(0, k), end = t - L * .56 - low * low * 7 + torn(h + 3.14, 9, id) * 5 * (.3 + low); return Math.max(Math.abs(R + .5) - .9, end, -t - 6) * .62; }, (x, y, z) => { const q = V.sub([x, y, z], e), t = V.dot(q, u), a = V.dot(q, side), b = V.dot(q, nm), h = Math.atan2(a, -b), k = clamp(t / (L * .56), -.4, 1.3), low = Math.max(0, Math.cos(h)), R = Math.hypot(a, b) - (7.4 + Math.max(0, k) ** 1.6 * 5.4) - low * low * Math.max(0, k) ** 2 * sag - wave(h, 2) * .8 * Math.max(0, k); return R < -.7 ? 'lining' : t > L * .56 - 2.6 + low * low * 7 - torn(h + 3.14, 9, id) * 5 * (.3 + low) ? 'trim' : 'robe'; });
  part(list, id + 2, V.mix(m, w, .4), L * .5 + 5, (x, y, z) => { const a = V.add(m, side, 1.7), b = V.add(m, side, -1.7), c = V.add(w, side, 1.4), d = V.add(w, side, -1.4); return Math.min(rod(x, y, z, a, c, 1.35, 1.7), rod(x, y, z, b, d, 1.35, 1.7), ball(x - w[0], y - w[1], z - w[2], 2.5)); }, kit.hand || 'bone');
  if (kit.guard) part(list, id + 3, V.mix(m, w, .5), 14, (x, y, z) => { const q = V.sub([x, y, z], m), t = V.dot(q, u) / L, a = V.dot(q, side), b = V.dot(q, nm); return Math.max(Math.abs(Math.hypot(a, b) - 4.4 - t * 2) - .8, Math.abs(t - .13) * L - 5.6) * .8; }, (x, y, z) => { const t = V.dot(V.sub([x, y, z], m), u) / L; return Math.abs(Math.abs(t - .13) * L - 5) < 1.2 ? 'gold' : 'plate'; });
  return e;
}

/**
 * 体を組み立てる。pose は次の値を持つ。
 * hip: 腰の位置、turn: 体の向き [左右, 前後, 傾き]、head: 頭の向き（体に対して）、jaw: 口の開き、wind: 裾のなびき [x, z]、flare: 裾の広がり、
 * scythe: { at: 柄の中央, up: 柄の向き, to: 刃の向き, bend, s }、right / left: 手。数値は柄の位置、{ at, d, n, curl } は開いた手
 */
export function figure(list, pose, kit = {}) {
  const { hip = [0, 46, 0], turn = [-42, 0, 0], head = [0, 0, 0], jaw = .25, wind = [0, 0], flare = 1, phase = 0 } = pose, B = turned(...turn), at = (p) => put(hip, B, p), o = { at: hip, R: B }, out = {};
  /* 大鎌 */
  let hold = null; if (pose.scythe) { const q = pose.scythe, R = aimed(q.up, q.to), s = q.s || 1, w = { at: q.at, R, s }, r = scythe(list, 100, w, { bend: q.bend || 0, span: 78, ...kit.scythe }), g = (v) => put(q.at, R, v, s); out.root = g(r.root); out.mid = g(r.mid); out.tip = g(r.tip); hold = (y) => ({ p: g([(q.bend || 0) * clamp((y + 70) / 146) ** 2 * 14, y, 0]), d: R[1] }); }
  /* 衣。腰から裾へ広がり、ひだと破れがある */
  const low = -hip[1] + (pose.sink || 0), high = 42, lean = (y) => { const k = clamp((8 - y) / 60) ** 1.5; return [wind[0] * k, wind[1] * k]; }, body = (x, y, z) => { const a = Math.atan2(x, z), k = clamp((high - y) / (high - low)), f = k * k; return { a, k, r: 12 + 6 * Math.sin(clamp(1 - y / 38) * 1.2) + f * 26 * flare + wave(a, phase) * (1.2 + 8 * f) }; };
  part(list, 10, [wind[0] * .3, -8, wind[1] * .3], 78, (X, y, Z) => { const [u, v] = lean(y), x = X - u, z = (Z - v) * 1.18, { a, r } = body(x, y, z), d = Math.hypot(x, z) - r, open = Math.abs(X) - 1 - Math.max(0, y + 34) * .155; let q = Math.abs(d + .6) - 1; q = Math.max(q, y - high, low + 2 + torn(a, 17) * 24 - y); if (Z > 0) q = smax(q, -open, .8); return q * .55; }, (X, y, Z) => { const [u, v] = lean(y), x = X - u, z = (Z - v) * 1.18, { a, r } = body(x, y, z), d = Math.hypot(x, z) - r; return d < -.8 ? 'lining' : Z > 0 && Math.abs(X) < 3.4 + Math.max(0, y + 34) * .155 ? 'trim' : y < low + 5 + torn(a, 17) * 24 ? 'trim' : 'robe'; }, o);
  part(list, 12, [wind[0] * .2, -10, 0], 62, (X, y, Z) => { const [u, v] = lean(y), x = X - u, z = (Z - v) * 1.18, { r } = body(x, y, z); return Math.max(Math.hypot(x, z) - r + 4, y - 20, low + 8 - y) * .6; }, 'hollow', o);
  /* 背のマント。左右へ張り出し、風を受ける */
  const cape = (x, y, z) => { const k = clamp((46 - y) / 100), w = 23 + 34 * k * flare, u = x - wind[0] * k * k * 1.6, a = u / w, d = z + 9 + 9 * k - (1 - a * a) * -6 - wind[1] * k - Math.sin(a * 9 + phase) * (1 + 3.4 * k); return [Math.max(Math.abs(d) - 1, Math.abs(u) - w, y - 46, low + 2 + torn(a * 1.6 + 2, 17, 5) * 34 - y), d]; };
  part(list, 14, [wind[0] * .6, -8, -14], 96, (x, y, z) => cape(x, y, z)[0] * .5, (x, y, z) => (cape(x, y, z)[1] > 0 ? 'cape' : 'robe'), o);
  /* 肋骨と、胸に宿る魂の炎 */
  part(list, 16, [0, 22, 0], 24, (x, y, z) => Math.max(egg(x, y - 24, z - 1, 10.6, 17, 7.4), -y + 6) * .9, 'hollow', o);
  for (let i = 0; i < 5; i++) { const y0 = 35 - i * 5.4, w = 11.4 - Math.abs(i - 1.4) * .8; part(list, 17, [0, y0 - 1, 1], 16, (x, y, z) => { const X = Math.abs(x), t = Math.atan2(X, z), q = Math.hypot(x / w, (z - 1) / 9.4) - 1; return Math.max(Math.hypot(q * 9, y - y0 + 3.4 * Math.cos(t) * .8) - 1.25, .8 - X) * .7; }, 'bone', o); }
  part(list, 18, [0, 26, 9], 13, (x, y, z) => Math.max(box(x, y - 26, z - 9.6, 1.4 + (y - 26) * .05, 10.5, .9, .6), 0) || box(x, y - 26, z - 9.6, 1.4, 10.5, .9, .6), 'bone', o);
  if (kit.heart) part(list, 19, [0, 25, 8], 7, (x, y, z) => egg(x, y - 24 - x * x * .1, z - 7, 5, 8, 4) * .8, kit.heart, o);
  /* 頭 */
  const H = under(B, turned(...head)), neck = at([0, 47, 4]), h = put(neck, H, [0, 15, 6]), so = { at: h, R: H, s: kit.big || 1.2 }; part(list, 20, V.mix(neck, h, .3), 12, (x, y, z) => rod(x, y, z, at([0, 38, 0]), V.mix(neck, h, .5), 3, 3), 'bone'); skull(list, 21, so, { jaw, eye: 'eye' });
  if (kit.crown) kit.crown(list, 60, so); else {
    const hood = (x, y, z) => { const X = Math.abs(x); let d = egg(x, y - 1.5, z + 3.4, 13.2, 15, 15.4); d = smin(d, rod(x, y, z, [0, 12, -8], [0, 19, -23], 7.4, .8), 7); d = smin(d, rod(X, y, z, [8.4, -9, -2], [13, -21, -3], 6, 7.4), 5); d = smin(d, rod(x, y, z, [0, 12.4, 5], [0, 13.4, 12.4], 3.2, 1.4), 4); return d - Math.sin(Math.atan2(X, y) * 9 + z * .3) * .32; }, inner = (x, y, z) => Math.min(egg(x, y - .4, z + 1, 10.6, 12.6, 13), rod(Math.abs(x), y, z, [5, -10, 3], [6, -24, 6], 6, 8)), mouth = (x, y, z) => { const w = 9.8 - Math.max(0, y - 2) * .52; return Math.max(Math.abs(x) - w, 1.5 - z + Math.max(0, y) * .3, y - 13.4); };
    part(list, 24, [0, 0, -4], 34, (x, y, z) => smax(Math.max(hood(x, y, z), -inner(x, y, z)), -mouth(x, y, z), 1.4) * .7, (x, y, z) => (inner(x, y, z) < .7 ? 'lining' : mouth(x, y, z) < 2.3 && z > 1 ? 'trim' : 'robe'), so);
  }
  /* 肩を覆う短い外套 */
  if (!kit.pauldron) { const shawl = (x, y, z) => { const a = Math.atan2(x, z * 1.3), k = clamp((49 - y) / 26), r = 8 + 23 * Math.sin(k * 1.5) ** .9 + wave(a * 1.3, 4) * 2.2 * k; return { a, k, d: Math.hypot(x, z * 1.32) - r }; }; part(list, 26, [0, 34, 0], 40, (x, y, z) => { const { a, d } = shawl(x, y, z), gap = z > 0 ? Math.abs(x) - 2.6 - (46 - y) * .24 : 9; return Math.max(Math.abs(d + .7) - 1.1, y - 49, 23 + torn(a, 13, 9) * 9 + Math.abs(x) * .12 - y, -gap) * .55; }, (x, y, z) => { const { a, d } = shawl(x, y, z), gap = z > 0 ? Math.abs(x) - 2.6 - (46 - y) * .24 : 9; return d < -1 ? 'lining' : gap < 2 || y < 26.4 + torn(a, 13, 9) * 9 + Math.abs(x) * .12 ? 'trim' : 'robe'; }, o);
    for (const s of [1, -1]) part(list, 28, [s * 6.4, 41, 12], 6, (x, y, z) => egg(x - s * 6.4, y - 41, z - 12, 3, 3, 1.6), 'gold', o); part(list, 28, [0, 38, 14], 12, (x, y, z) => Math.hypot(Math.hypot(x, (y - 42) * 1.3) - 6.4, z - 13.4) * .8 - .75 + Math.max(0, y - 42) * 2, 'gold', o); } else kit.pauldron(list, 26, o, at);
  /* 腕と手 */
  for (const [side, s] of [['right', -1], ['left', 1]]) { const q = pose[side]; if (q === undefined) continue; const S = at([s * 20, 42, 0]), id = side === 'right' ? 40 : 50, hint = q.hint ? q.hint : V.add([0, -1, -.2], B[0], s * .7); let w, d; if (typeof q === 'number' || q.on !== undefined) { const g = hold(typeof q === 'number' ? q : q.on), n = V.unit(V.sub(V.sub(S, g.p), V.mul(g.d, V.dot(V.sub(S, g.p), g.d)))); w = V.add(g.p, n, 8.4); const e = V.sub(w, S); if (V.len(e) > 59) w = V.add(S, V.unit(e), 59); d = g; grip(list, id + 5, g.p, g.d, w, kit.hand || 'bone', kit.fist || 1.15); } else { w = q.at; palm(list, id + 5, w, q.d, q.n, q.curl ?? .3, kit.hand || 'bone', kit.fist || 1.25); out[side] = w; } arm(list, id, S, w, hint, kit, pose.sag ?? 9); }
  out.eye = [put(h, H, [3.7, -1.9, 7], so.s), put(h, H, [-3.7, -1.9, 7], so.s)]; out.heart = at([0, 25, 9]); return out;
}
