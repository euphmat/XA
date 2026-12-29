// 立体の下描き。形を「表面までの距離」の関数で表し、画面の1ドットごとに、部品の番号、材質、面の向き、奥行きを求める。
// 追加の導入は不要で、Node だけで動作する。座標は基準の画素（x は右、y は上、z は手前）
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(...a), unit: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
};
const D = Math.PI / 180;
/** 向き。3本の軸（右、上、手前）を並べた配列。yaw は左右、pitch は上下、roll は傾き（度） */
export function turned(yaw = 0, pitch = 0, roll = 0) {
  const [a, b, c] = [yaw * D, pitch * D, roll * D], Y = (v) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)], P = (v) => [v[0], v[1] * Math.cos(b) - v[2] * Math.sin(b), v[1] * Math.sin(b) + v[2] * Math.cos(b)], R = (v) => [v[0] * Math.cos(c) - v[1] * Math.sin(c), v[0] * Math.sin(c) + v[1] * Math.cos(c), v[2]];
  return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => Y(P(R(v))));
}
/** 上向き up と、おおよその手前 out から、向きを求める */
export const facing = (up, out) => { const y = V.unit(up), x = V.unit(V.cross(y, out)); return [x, y, V.cross(x, y)]; };
/** 部品の座標での位置を、全体の座標へ移す */
export const put = (o, R, p, s = 1) => [0, 1, 2].map((i) => o[i] + (R[0][i] * p[0] + R[1][i] * p[1] + R[2][i] * p[2]) * s);
/** 向き R を、親の向き B に重ねる */
export const under = (B, R) => R.map((v) => [0, 1, 2].map((i) => B[0][i] * v[0] + B[1][i] * v[1] + B[2][i] * v[2]));

/* ---- 基本の形。いずれも (x, y, z) から表面までの距離を返す ---- */
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ball = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
export const egg = (x, y, z, a, b, c) => { const X = x / a, Y = y / b, Z = z / c, k = Math.sqrt(X * X + Y * Y + Z * Z), X2 = X / a, Y2 = Y / b, Z2 = Z / c, m = Math.sqrt(X2 * X2 + Y2 * Y2 + Z2 * Z2); return m < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / m; };
/** 両端の太さが異なる棒 */
export function rod(x, y, z, a, b, r, q = r) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], h = clamp((X * dx + Y * dy + Z * dz) / (dx * dx + dy * dy + dz * dz)), u = X - dx * h, v = Y - dy * h, w = Z - dz * h; return Math.sqrt(u * u + v * v + w * w) - (r + (q - r) * h); }
export const box = (x, y, z, a, b, c, r = 0) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return Math.sqrt(Math.max(X, 0) ** 2 + Math.max(Y, 0) ** 2 + Math.max(Z, 0) ** 2) + Math.min(Math.max(X, Y, Z), 0) - r; };
/** 輪。y 軸を囲む */
export const hoop = (x, y, z, R, r) => { const q = Math.sqrt(x * x + z * z) - R; return Math.sqrt(q * q + y * y) - r; };

/* ---- 部品の集まり ---- */
/** 部品を1つ加える。center と reach は、部品全体を含む球。f は部品の座標での距離、mat は材質の名前、または位置から材質を返す関数 */
export function part(list, id, center, reach, f, mat, { at = [0, 0, 0], R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], s = 1 } = {}) {
  const [X, Y, Z] = R, [ox, oy, oz] = at, local = (x, y, z) => { x = (x - ox) / s; y = (y - oy) / s; z = (z - oz) / s; return [X[0] * x + X[1] * y + X[2] * z, Y[0] * x + Y[1] * y + Y[2] * z, Z[0] * x + Z[1] * y + Z[2] * z]; };
  const c = put(at, R, center, s); list.push({ id, x: c[0], y: c[1], z: c[2], r: reach * s, f: (x, y, z) => { x = (x - ox) / s; y = (y - oy) / s; z = (z - oz) / s; return f(X[0] * x + X[1] * y + X[2] * z, Y[0] * x + Y[1] * y + Y[2] * z, Z[0] * x + Z[1] * y + Z[2] * z) * s; }, mat: typeof mat === 'function' ? (x, y, z, n) => mat(...local(x, y, z), n) : () => mat });
}
/**
 * 部品の集まりを、正面から見た絵に写す。box は [左, 下, 右, 上]（基準の画素）。1画素は2ドット。tilt は、見下ろす角度。
 * 戻り値は、ドットごとの部品の番号（0は何もない）、材質、面の向き、奥行き、影
 */
export const seen = ([x, y, z], tilt = 0) => { const c = Math.cos(tilt * D), s = Math.sin(tilt * D); return [x, y * c - z * s, y * s + z * c]; };
export function trace(list, [l, b, r, t], { light = [-.5, .66, .56], reach = 26, near = 260, far = -260, tilt = 0 } = {}) {
  const W = Math.round((r - l) * 2), H = Math.round((t - b) * 2), o = { W, H, id: new Int16Array(W * H), mat: new Array(W * H), n: new Float32Array(W * H * 3), z: new Float32Array(W * H).fill(-1e6), shade: new Float32Array(W * H) }, [ca, sa] = [Math.cos(tilt * D), Math.sin(tilt * D)], back = ([x, y, z]) => [x, y * ca + z * sa, -y * sa + z * ca], [Lx, Ly, Lz] = back(V.unit(light)), eyes = list.map((g) => { const [x, y] = seen([g.x, g.y, g.z], tilt); return [x, y, g.r * g.r]; }); let hit = null;
  const map = (x, y, z, skip = null) => { let d = 1e6; for (let i = 0; i < list.length; i++) { const g = list[i]; if (g === skip) continue; const u = x - g.x, v = y - g.y, w = z - g.z, q = Math.sqrt(u * u + v * v + w * w) - g.r; if (q >= d) continue; if (q > 5) { d = q; hit = g; continue; } const e = g.f(x, y, z); if (e < d) { d = e; hit = g; } } return d; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const X = l + (i + .5) / 2, Y = t - (j + .5) / 2, x = X; let Z = near, d = 0, any = false; for (const [u, v, w] of eyes) if ((X - u) ** 2 + (Y - v) ** 2 < w) { any = true; break; } if (!any) continue; let y = 0, z = 0;
    for (let n = 0; n < 240; n++) { y = Y * ca + Z * sa; z = -Y * sa + Z * ca; d = map(x, y, z); if (d < .04) break; Z -= d * .9; if (Z < far) break; } if (d >= .12 || Z < far) continue;
    const g = hit, e = .12, f = g.f, n = V.unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]), k = j * W + i, m = seen(n, tilt); o.id[k] = g.id; o.mat[k] = g.mat(x, y, z, n); o.n[k * 3] = m[0]; o.n[k * 3 + 1] = m[1]; o.n[k * 3 + 2] = m[2]; o.z[k] = Z;
    let q = 1.2, dark = 1; for (let m = 0; m < 26 && q < reach; m++) { const a = map(x + n[0] * .5 + Lx * q, y + n[1] * .5 + Ly * q, z + n[2] * .5 + Lz * q); if (a < .1) { dark = 0; break; } q += Math.max(.5, a); } o.shade[k] = dark;
  }
  return o;
}

/* ---- 塗り ---- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/**
 * 影、地、明の少ない色で塗り分け、輪郭線を加える。mats は { 材質: { c: [輪郭, 深い影, 影, 地, 明, 照り], cut: [しきい値4つ], glow, rim } }。
 * 戻り値は RGBA の配列
 */
export function cel(o, mats, { light = [-.5, .66, .56], back = [.72, .3, -.62], step = 1.7 } = {}) {
  const { W, H } = o, out = new Uint8Array(W * H * 4), L = V.unit(light), B = V.unit(back), cache = {}, colorOf = (h) => (cache[h] ||= rgb(h));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, id = o.id[k]; if (!id) continue; const m = mats[o.mat[k]]; if (!m) throw new Error(`材質がありません: ${o.mat[k]}`); const n = [o.n[k * 3], o.n[k * 3 + 1], o.n[k * 3 + 2]], cut = m.cut || [.2, .46, .8, .965]; let c;
    if (m.glow) c = m.c[n[2] > .8 ? 4 : n[2] > .4 ? 3 : 2]; else {
      const ndl = V.dot(n, L), v = (.5 + .5 * ndl) * (o.shade[k] ? 1 : .52), q = v < cut[0] ? 1 : v < cut[1] ? 2 : v < cut[2] ? 3 : v < cut[3] ? 4 : 5; c = m.c[q] || m.c[4]; if (m.rim && V.dot(n, B) > .52 && n[2] < .62) c = m.rim;
    }
    let edge = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue; const q = y * W + x; if (!o.id[q] || o.z[q] > o.z[k] + (o.id[q] !== id ? step : step * 3)) { edge = true; break; } }
    if (edge && !m.glow) c = m.c[0]; const [R, G, Bl] = colorOf(c); out[k * 4] = R; out[k * 4 + 1] = G; out[k * 4 + 2] = Bl; out[k * 4 + 3] = 255;
  }
  // 1ドットだけ飛び離れた部分を除く
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = (j * W + i) * 4; if (!out[k + 3]) continue; let n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (out[((j + b) * W + i + a) * 4 + 3]) n++; if (n < 3) out[k + 3] = 0; }
  return out;
}
