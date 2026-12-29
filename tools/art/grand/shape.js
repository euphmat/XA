// 大技に登場する巨大なものの、共通の部品。岩、手、筋肉のある体。座標の決まりは ../reaper/solid.js と同じ（x は右、y は上、z は手前。単位は基準の画素）
import { V, clamp, smin, smax, ball, egg, rod, box, hoop, part, put, turned, under, facing } from '../reaper/solid.js';

export const TAU = Math.PI * 2, D = Math.PI / 180;
/** 番号から決まる、0〜1の値 */
export const chance = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** 位置から決まる、滑らかなむら（-1〜1） */
export const grain = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 1.3 + 1.1) * 1.9 + z * .6) * .5 + Math.sin(y * 2.1 + Math.sin(z * 1.9 + .4) * 1.7 + x * .8) * .5;
/** 亀裂。0 に近いほど、割れ目に近い */
export const vein = (x, y, z, f = 1) => { x *= f; y *= f; z *= f; const a = Math.abs(Math.sin(x + Math.sin(y * .9 + z * .7) * 1.6 + Math.sin(z * 1.7) * .6)), b = Math.abs(Math.sin(y * 1.1 + Math.sin(x * .8 - z * .5) * 1.7 + 2)); return Math.min(a, b); };
const spots = new Map();
/** 角張った岩。平らな面で削った塊。r は大きさ、[a, b, c] は軸ごとの伸び */
export function rock(seed, r = 1, [a, b, c] = [1, 1, 1], n = 15) {
  const key = `${seed}/${n}`; let P = spots.get(key); if (!P) { P = []; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), t = i * 2.39996 + seed * 1.7; const v = V.unit([Math.cos(t) * q + (chance(seed * 31 + i) - .5) * .5, y + (chance(seed * 17 + i * 3) - .5) * .5, Math.sin(t) * q + (chance(seed * 7 + i * 5) - .5) * .5]); P.push([...v, .74 + chance(seed * 13 + i * 7) * .22]); } spots.set(key, P); }
  const k = Math.min(a, b, c); return (x, y, z) => { x /= a * r; y /= b * r; z /= c * r; let d = -1e3; for (const p of P) { const q = x * p[0] + y * p[1] + z * p[2] - p[3]; if (q > d) d = q; } return d * r * k; };
}
/** 尖った結晶。原点から +y へ伸びる六角柱で、先端は尖る。len は長さ、w は太さ */
export const crystal = (len, w, sharp = .42) => (x, y, z) => { const a = Math.abs(x), b = Math.abs(z), h = Math.max(b * .866 + a * .5, a), t = len * (1 - sharp), k = y > t ? w * (1 - (y - t) / (len - t)) : w * (.72 + .28 * clamp(y / t)); return Math.max((h - k) * .8, -y - w * .3, (y - len) * .9); };

/* ---- 手 ---- */
/** 曲げた指の関節の位置。q は付け根、bend は [付け根, 中, 先] の曲げの角度（度） */
const joints = (q, L, bend, side = 0) => { const P = [q]; let a = 0; for (let i = 0; i < 3; i++) { a += bend[i] * D; q = [q[0] + Math.sin(side) * L[i] * Math.cos(a), q[1] + Math.cos(side) * L[i] * Math.cos(a), q[2] + L[i] * Math.sin(a)]; P.push(q); } return P; };
/**
 * 手。o の座標で、原点は手首、+y は指の向き、+z は手のひらの向き。side は親指のある側（+1 で +x）。
 * curl は指の曲げ（0 で開き、1 で握り拳）。4本を別々にする場合は配列。plate は、籠手の鋼板の指
 */
export function hand(list, id, o, { curl = 0, side = 1, spread = .1, thumb = null, mat = 'skin', nail = null, plate = false, joint = 'dark', back = null, inner = null } = {}) {
  const c = Array.isArray(curl) ? curl : [curl, curl, curl, curl], t = thumb ?? c[1], palm = (x, y, z) => { let d = box(x, y - 4.4, z, 4.3 - Math.max(0, 3 - y) * .32, 4.6, 1.75, 1.5); d = smin(d, egg(x - side * 2.7, y - 2.9, z - 1.2, 2.3, 3.4, 1.9), 1); return smin(d, rod(x, y, z, [0, -3, 0], [0, 1, 0], 2.7, 2.7), 1.4); };
  part(list, id, [0, 3.6, 0], 8.6, palm, inner || mat, o);
  if (plate) { part(list, id + 1, [0, 4.6, -1.6], 7.4, (x, y, z) => Math.max(box(x, y - 4.8, z + 1.5 + x * x * .035, 4.6, 4.3, 1.2, .7), -box(Math.abs(x) - 2.3, y - 4.8, z + 2.8, .22, 3.5, .5)), back || mat, o); }
  for (let i = 0; i < 4; i++) {
    const u = (1.5 - i) * side, q = [u * 2.12, 8.6 - Math.abs(i - 1.2) * .42, -.1], k = c[i], L = [4.3, 3, 2.3].map((v) => v * [.96, 1.06, 1, .84][i]), P = joints(q, L, [k * 84 + 3, k * 98 + 5, k * 62 + 4], u * spread * (1 - k)), w = [1.02, 1.08, 1.04, .92][i];
    if (!plate) { part(list, id + 2 + i, V.mix(P[0], P[2], .5), 9, (x, y, z) => smin(smin(rod(x, y, z, P[0], P[1], 1.2 * w, 1.08 * w), rod(x, y, z, P[1], P[2], 1.1 * w, .98 * w), .3), rod(x, y, z, P[2], P[3], .98 * w, .78 * w), .3), nail ? (x, y, z) => (V.len(V.sub([x, y, z], P[3])) < 1.3 * w ? nail : mat) : mat, o); continue; }
    for (let j = 0; j < 3; j++) { const a = P[j], b = P[j + 1], d = V.unit(V.sub(b, a)), l = V.len(V.sub(b, a)), nz = V.unit(V.cross([1, 0, 0], d)), m = V.mix(a, b, .5), r = (1.24 - j * .12) * w; part(list, id + 2 + i, m, l * .5 + 2.4, (x, y, z) => { const p = V.sub([x, y, z], m), X = p[0], Y = V.dot(p, d), Z = V.dot(p, nz), k2 = Y / l; return Math.max(box(X, Y, Z, r * (1.04 - k2 * .16), l * .5 + (j === 2 ? .5 : -.05), r * (1 - k2 * .2), .45), j === 2 ? (Y - l * .5) * .7 + Math.abs(X) * .5 - .5 : -9); }, (x, y, z) => { const p = V.sub([x, y, z], m), Y = V.dot(p, d) / l; return Y > (j === 2 ? .9 : .3) && j < 2 ? back || mat : mat; }, o); part(list, id + 6, a, 2.6, (x, y, z) => ball(x - a[0], y - a[1], z - a[2], r * (j ? 1 : 1.34)), j ? joint : back || mat, o); }
  }
  // 親指。手のひらの前へ回り込む
  const T = [[side * 3.2, 2.4, .6], [side * (5.4 - t * 1.2), 4.8 + t * .8, 1.3 + t * 1.8], [side * (6.9 - t * 4.2), 7.4 - t * .2, 1.9 + t * 2.9], [side * (7.7 - t * 7.4), 9.7 - t * 2.4, 2.1 + t * 3]];
  part(list, id + 8, V.mix(T[0], T[3], .5), 7.6, (x, y, z) => smin(smin(rod(x, y, z, T[0], T[1], 1.5, 1.32), rod(x, y, z, T[1], T[2], 1.32, 1.15), .4), rod(x, y, z, T[2], T[3], 1.15, .8), .3), nail ? (x, y, z) => (V.len(V.sub([x, y, z], T[3])) < 1.4 ? nail : mat) : mat, o);
}
/** 棒を握る手の、手首の位置と向き。p は握る位置、d は棒の向き（親指の側）、from は肩の位置 */
export function gripped(p, d, from, side, k = 1) { d = V.unit(d); const w = V.sub(p, from), y = V.unit(V.sub(w, V.mul(d, V.dot(w, d)))), x = V.mul(d, side), z = V.cross(x, y), R = [x, y, z]; return { R, at: V.sub(p, put([0, 0, 0], R, [0, 8.4, 3], k)), s: k }; }

/* ---- 筋肉のある体 ---- */
/** 肩 s から手首 w へ、2本の骨を曲げる。hint は、肘を向ける方向 */
export function elbow(s, w, a, b, hint) { const d = V.sub(w, s), L = Math.min(V.len(d), a + b - .3), u = V.unit(d), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = V.unit(V.sub(hint, V.mul(u, V.dot(hint, u)))); return V.add(V.add(s, u, x), p, h); }
/**
 * 巨人の体。原点は足元の中央。pose は次の値を持つ。
 * hip: 腰の位置、turn: 腰の向き [左右, 前後, 傾き]、chest: 胸のひねり、head: 頭の向き、
 * arms: [{ side, at, d, n, curl, hint } または { side, on（武器の柄の位置）, hint }]、feet: [右足, 左足]（省略すると足を描かない）、weapon: { at, R, s }
 * kit は装い。{ mat, head(list, id, o, pose), torso(list, id, o, pose), arm(list, id, 腕の座標), weapon(list, id, o), fist, bulk }
 */
export function giant(list, pose, kit) {
  const { hip = [0, 58, 0], turn = [0, 0, 0], chest = [0, 0, 0], head = [0, 0, 0] } = pose, mat = kit.mat || 'skin', A = turned(...turn), C = under(A, turned(...chest)), waist = put(hip, A, [0, 14, 0]), a = { at: hip, R: A }, o = { at: waist, R: C }, at = (p) => put(waist, C, p), out = {}, bulk = kit.bulk || 1;
  /* 胴。胸板、脇腹、腹筋 */
  part(list, 10, [0, 14, 0], 36, (x, y, z) => {
    const X = Math.abs(x); let d = egg(x, y - 17, z + .5, 18.4 * bulk, 14.5, 11.4 * bulk); d = smin(d, egg(x, y - 1, z, 12.6 * bulk, 13, 9.4 * bulk), 5); d = smin(d, egg(X - 8, y - 20.4, z - 8 * bulk, 8.6, 6.4, 4.6), 1.1); d = smin(d, egg(X - 14.6 * bulk, y - 14, z + 3, 5.4, 11, 7), 3); d = smin(d, rod(X, y, z, [2, 31, -1], [18 * bulk, 24.6, -1], 4.4, 5.4), 4);
    const abs = z > 0 ? Math.max(0, 1 - Math.abs(X - 3.7) / 3.6) * Math.max(0, 1 - Math.abs(y - 2) / 11) * (.55 + .45 * Math.cos((y + 1) * TAU / 6.6)) * 1.5 : 0, cut = z > 0 && y < 13 ? Math.max(0, 1 - X / .9) * .8 : z > 0 ? Math.max(0, 1 - X / .8) * 1.3 : 0; return (d - abs + cut) * .72;
  }, kit.skin || mat, o);
  part(list, 12, [0, 2, 0], 17, (x, y, z) => smin(egg(x, y - 1, z, 13 * bulk, 10, 9.6 * bulk), egg(x, y + 7, z, 11 * bulk, 7, 8.6), 3), kit.skin || mat, a);
  /* 首と頭 */
  const N = at([0, 30, 1.5]), H = under(C, turned(...head)), h = { at: put(N, H, [0, 12, 4.5]), R: H, s: kit.big || 1 }; part(list, 14, V.mix(N, h.at, .4), 12, (x, y, z) => rod(x, y, z, at([0, 27, 0]), V.mix(N, h.at, .62), 6.6 * bulk, 5), kit.skin || mat); kit.head(list, 20, h, pose);
  if (kit.torso) kit.torso(list, 70, { chest: o, hip: a, at }, pose);
  /* 武器 */
  let hold = null; if (pose.weapon) { const w = pose.weapon; Object.assign(out, kit.weapon(list, 100, w, pose) || {}); hold = (y, x = 0) => ({ p: put(w.at, w.R, [x, y, 0], w.s || 1), d: w.R[1] }); }
  /* 腕 */
  const [la, lb] = kit.reach || [26, 25]; (pose.arms || []).forEach((q, i) => {
    const s = q.side, S = at([s * (21.5 * bulk - (q.row || 0) * 1.5), 24.4 - (q.row || 0) * 7.4, -(q.row || 0) * 4 - .5]), id = 40 + i * 9, k = kit.fist || 1.2, hint = q.hint || V.add([0, -1, -.35], C[0], s * .8), m = q.mat || mat; let g; if (q.on !== undefined) { const p = hold(q.on, q.off || 0); g = gripped(p.p, V.mul(p.d, q.flip || 1), S, s, k); hand(list, id + 200, g, { curl: .92, side: s, mat: kit.hand || m, thumb: .9 }); } else { const d = V.unit(q.d), n = V.unit(V.sub(q.n, V.mul(d, V.dot(q.n, d)))); g = { at: q.at, R: [V.cross(d, n), d, n], s: k }; hand(list, id + 200, g, { curl: q.curl ?? .2, side: q.thumb ?? s * (q.turn || 1), spread: q.spread ?? .14, mat: kit.hand || m, thumb: q.thumbs }); }
    let w = g.at; const v = V.sub(w, S); if (V.len(v) > la + lb - .4) w = V.add(S, V.unit(v), la + lb - .4); const e = elbow(S, w, la, lb, hint), u = V.unit(V.sub(e, S)), f = V.unit(V.sub(w, e));
    part(list, id, S, 12.5 * bulk, (x, y, z) => egg(x - S[0], y - S[1], z - S[2], 9 * bulk, 9.6 * bulk, 9 * bulk), kit.skin || m); const b1 = V.add(S, u, la * .5), b2 = V.add(e, f, lb * .3), side = V.unit(V.cross(u, f)), bi = V.cross(side, u);
    part(list, id, V.mix(S, e, .5), la * .5 + 9, (x, y, z) => { const q2 = [x, y, z]; let d = rod(x, y, z, S, e, 6.6 * bulk, 5 * bulk); d = smin(d, ball(...V.sub(q2, V.add(b1, bi, 1.9)), 5.9 * bulk), 2.4); return smin(d, ball(...V.sub(q2, V.add(b1, bi, -1.8)), 5.5 * bulk), 2.4) * .92; }, kit.skin || m); part(list, id + 1, V.mix(e, w, .5), lb * .5 + 8, (x, y, z) => smin(rod(x, y, z, e, w, 4.9 * bulk, 3.1 * bulk), ball(...V.sub([x, y, z], b2), 5.9 * bulk), 3), kit.skin || m); if (kit.arm) kit.arm(list, id + 3, { S, e, w, u, f, lb, side: s, R: facing(f, side), i }, pose); out[s < 0 ? 'right' : 'left'] ??= w;
  });
  /* 脚 */
  if (pose.feet) pose.feet.forEach((F, i) => { const s = i ? 1 : -1, J = put(hip, A, [s * 8.4, -7, 0]), ank = V.add(F, [0, 5, 0]), k = elbow(J, ank, 28, 28, V.add([0, .3, 1], A[0], s * .5)), id = 90 + i * 4, m = kit.leg || kit.skin || mat; part(list, id, V.mix(J, k, .5), 24, (x, y, z) => smin(rod(x, y, z, J, k, 9.4 * bulk, 6.4 * bulk), ball(...V.sub([x, y, z], k), 6.6 * bulk), 1.5), m); part(list, id + 1, V.mix(k, ank, .5), 23, (x, y, z) => smin(rod(x, y, z, k, ank, 6 * bulk, 4 * bulk), ball(...V.sub([x, y, z], V.add(V.mix(k, ank, .3), [0, 0, -2])), 6.8 * bulk), 3), m); part(list, id + 2, V.add(F, [s * 1.4, 2.6, 5]), 12, (x, y, z) => smin(box(x - F[0] - s * 1.4, y - F[1] - 2.4, z - F[2] - 5, 5.4, 2.8, 9, 2.4), ball(x - ank[0], y - ank[1], z - ank[2], 5), 2), kit.foot || m); });
  out.eye = [put(h.at, H, [3.4, .4, 9], h.s), put(h.at, H, [-3.4, .4, 9], h.s)]; out.mouth = put(h.at, H, [0, -5.6, 9], h.s); out.heart = at([0, 18, 12]); out.top = put(h.at, H, [0, 14, 0], h.s); return out;
}
/** 顔の土台。原点は頭の中央で、+z を向く。brow は眉の険しさ、open は口の開き。目と口の位置の材質も決める */
export function visage(list, id, o, { mat = 'skin', eye = 'eye', dark = 'dark', open = .2, brow = 1, ears = true, wide = 1, fang = null } = {}) {
  const J = open * 3.4; part(list, id, [0, -.6, 0], 15, (x, y, z) => {
    const X = Math.abs(x); let d = egg(x, y - 2, z + 1, 8.6 * wide, 9.4, 9.4); d = smin(d, box(x, y + 6 + J * .5, z - 3, 5 * wide, 3.6 + J * .5, 4.2, 2.4), 2.6); d = smin(d, rod(x, y, z, [0, 2.4, 8.6], [0, -2.4, 11], 1.1, 1.75), .9); d = smin(d, rod(X, y, z, [1, 2.6 - brow * .5, 9.4], [6.6, 4 + brow * .7, 6.4], 1.5, 1.3), .7); d = smin(d, egg(X - 5, y + 2.4, z - 6.6, 2.6, 2.2, 2.4), 1); d = smax(d, -egg(X - 3.5, y - .6, z - 9.6, 2.5, 1.5, 2.6), .4); d = smax(d, -egg(x, y + 6 + J * .4, z - 9.4, 3.4, .7 + J * .62, 4), .3);
    if (ears) d = smin(d, egg(X - 9.4 * wide, y - .6, z + .6, 1.4, 3, 2.2), .5); return d * .9;
  }, (x, y, z) => (Math.hypot(x / 3.6, (y + 6 + J * .4) / (.8 + J * .66)) < 1 && z > 4 && z < 8.8 ? dark : Math.hypot((Math.abs(x) - 3.5) / 2.6, (y - .6) / 1.6) < 1 && z > 6 && z < 9 ? dark : typeof mat === 'function' ? mat(x, y, z) : mat), o);
  for (const s of [1, -1]) { part(list, id + 1, [s * 3.5, .5, 8], 2, (x, y, z) => egg(x - s * 3.5, y - .5 - (x * s - 3.5) * .22 * brow, z - 7.5, 1.8, .95, 1), eye, o); if (fang) part(list, id + 2, [s * 2.4, -4, 9], 4, (x, y, z) => rod(x, y, z, [s * 2.4, -6.6 - J * .8, 8.2], [s * 2.8, -3.4 - J * .6, 9.6], .75, .1), fang, o); }
}
/** 流れる髪や髭、炎の房。from から to へ、幅 w で先細りになり、波打つ。n は房の数 */
export function lock(list, id, from, mid, to, w, mat, o, bend = 0) { const P = Array.from({ length: 7 }, (_, i) => { const k = i / 6, a = V.mix(from, mid, k), b = V.mix(mid, to, k), p = V.mix(a, b, k); return V.add(p, [Math.sin(k * 5 + bend) * w * .5 * k, 0, 0]); }), c = V.mix(from, to, .5), r = Math.max(...P.map((p) => V.len(V.sub(p, c)))) + w + 1; part(list, id, c, r, (x, y, z) => { let d = 1e3; for (let i = 0; i < 6; i++) { const k = i / 6, j = (i + 1) / 6; d = Math.min(d, rod(x, y, z, P[i], P[i + 1], w * (1 - k ** 1.7) + .12, w * (1 - j ** 1.7) + .12)); } return d; }, mat, o); }
export { V, clamp, smin, smax, ball, egg, rod, box, hoop, part, put, turned, under, facing };
