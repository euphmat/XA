// 迷宮の立体部品を組み立てる道具。座標は、x が横、y が奥（壁の内側へ向かって正）、z が上。1マスの幅が1
const TAU = Math.PI * 2;
/** 材質の番号。塗り方は shaders.js の paint に記述する */
export const M = { plain: 0, bark: 1, stone: 2, leaf: 3, grass: 4, ground: 5, water: 6, gold: 7, glow: 8, crystal: 9, cloth: 10, soft: 11, polish: 12, shadow: 13, rune: 14, void: 15, flow: 16, stare: 17, mirror: 18, rock: 19, wood: 20, fall: 21 };
export const STRIDE = 32;
export const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
export function random(seed) { let a = seed * 2654435761 >>> 0 || 1; const f = () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return Object.assign(f, { u: (p, q) => p + (q - p) * f(), pick: (l) => l[Math.floor(f() * l.length)], n: () => (f() + f() + f() - 1.5) * 1.15 }); }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 滑らかな乱れ（0〜1）。形の凹凸に使用する */
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function wob(x, y, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), e = (t) => t * t * (3 - 2 * t), a = e(x - X), b = e(y - Y), c = e(z - Z), q = (i, j, k) => hash(X + i, Y + j, Z + k); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), a), mix(q(0, 1, 0), q(1, 1, 0), a), b), mix(mix(q(0, 0, 1), q(1, 0, 1), a), mix(q(0, 1, 1), q(1, 1, 1), a), b), c); }

export class Mesh {
  constructor(seed = 1) { this.v = []; this.i = []; this.r = random(seed); this.t = [[1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]]; this.lights = []; }
  /** 以後の部品を、移動、回転（度）、拡大する。fn の間だけ有効 */
  at(o, fn) {
    const { x = 0, y = 0, z = 0, rz = 0, rx = 0, ry = 0, s = 1 } = o, R = Math.PI / 180, [a, b, c, d, e, f] = [Math.cos(rz * R), Math.sin(rz * R), Math.cos(rx * R), Math.sin(rx * R), Math.cos(ry * R), Math.sin(ry * R)], p = this.t[this.t.length - 1];
    const m = [a * e - b * d * f, -b * c, a * f + b * d * e, b * e + a * d * f, a * c, b * f - a * d * e, -c * f, d, c * e], n = new Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) n[i * 3 + j] = (p[i * 3] * m[j] + p[i * 3 + 1] * m[3 + j] + p[i * 3 + 2] * m[6 + j]) * s; n[9 + i] = p[i * 3] * x + p[i * 3 + 1] * y + p[i * 3 + 2] * z + p[9 + i]; }
    this.t.push(n); fn(this); this.t.pop(); return this;
  }
  put(p) { const t = this.t[this.t.length - 1]; return [t[0] * p[0] + t[1] * p[1] + t[2] * p[2] + t[9], t[3] * p[0] + t[4] * p[1] + t[5] * p[2] + t[10], t[6] * p[0] + t[7] * p[1] + t[8] * p[2] + t[11]]; }
  dir(n) { const t = this.t[this.t.length - 1]; return unit([t[0] * n[0] + t[1] * n[1] + t[2] * n[2], t[3] * n[0] + t[4] * n[1] + t[5] * n[2], t[6] * n[0] + t[7] * n[1] + t[8] * n[2]]); }
  /** 頂点を加え、番号を返す。o.sway は揺れの大きさ、o.glow は発光の強さ（0〜1） */
  vert(p, n, c, m, uv = [0, 0], sway = 0, glow = 0) { this.v.push([...this.put(p), ...this.dir(n), c[0], c[1], c[2], m, uv[0], uv[1], sway, glow, 1]); return this.v.length - 1; }
  /** 色を hex から求める。k は明るさのばらつき */
  c(h, k = 0) { const c = typeof h === 'string' ? rgb(h) : h, q = 1 + (this.r() * 2 - 1) * k; return [c[0] * q, c[1] * q, c[2] * q]; }
  /** 多角形。法線は、指定がなければ面の向き */
  poly(P, m, c, { n, sway = 0, glow = 0, uv } = {}) { const N = n || unit(cross(sub(P[1], P[0]), sub(P[2], P[0]))), k = P.map((p, i) => this.vert(p, Array.isArray(N[0]) ? N[i] : N, c, m, uv?.[i], Array.isArray(sway) ? sway[i] : sway, glow)); for (let i = 1; i < P.length - 1; i++) this.i.push(k[0], k[i], k[i + 1]); }
  /** 折れ線を滑らかにつないだ管。rad は各点の太さ、col は (点, 進み) から色を求める関数、または色 */
  tube(pts, rad, m, col, { n = 9, seg = 4, bump = 0, seed = 0, sway = 0, cap = false, glow = 0, tw = 1 } = {}) {
    const P = [], L = pts.length; for (let i = 0; i < L - 1; i++) for (let k = 0; k < seg + (i === L - 2 ? 1 : 0); k++) { const t = k / seg, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(L - 1, i + 2)], h = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); P.push([[h(0), h(1), h(2)], mix(rad[i], rad[i + 1], t * t * (3 - 2 * t)), (i + t) / (L - 1)]); }
    let u = null, len = 0; const base = this.v.length; P.forEach(([p, r, t], j) => {
      const d = unit(sub((P[j + 1] || P[j])[0], (P[j - 1] || P[j])[0])); if (!u) u = unit(cross(d, Math.abs(d[2]) > .8 ? [0, 1, 0] : [0, 0, 1])); u = unit(sub(u, d.map((v) => v * (u[0] * d[0] + u[1] * d[1] + u[2] * d[2])))); const w = cross(d, u); if (j) len += Math.hypot(...sub(p, P[j - 1][0]));
      for (let i = 0; i <= n; i++) { const a = i % n / n * TAU, co = Math.cos(a), si = Math.sin(a), q = r * (1 + bump * (wob(co * 1.7 + seed + 9, si * 1.7 + seed * 3 + 9, len / Math.max(.05, rad[0]) * .5) * 2 - 1)), N = [u[0] * co + w[0] * si, u[1] * co + w[1] * si, u[2] * co + w[2] * si]; this.vert([p[0] + N[0] * q, p[1] + N[1] * q, p[2] + N[2] * q], N, typeof col === 'function' ? col(p, t) : col, m, [i / n * Math.max(1, Math.round(rad[0] * 26)) * tw, len], sway * t, glow); }
    });
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
    if (cap) { const e = P[P.length - 1][0], k = base + (P.length - 1) * (n + 1), s = this.vert(e, [0, 0, 1], typeof col === 'function' ? col(e, 1) : col, m); for (let i = 0; i < n; i++) this.i.push(k + i, k + i + 1, s); } return P.map((p) => p[0]);
  }
  /** 角を落とした箱。skip には、描かない面を 'x-' 'x+' 'y-' 'y+' 'z-' 'z+' で指定する */
  box(x0, x1, y0, y1, z0, z1, m, c, { b = .012, skip = '', jit = 0, glow = 0 } = {}) {
    const X = [x0, x1], Y = [y0, y1], Z = [z0, z1], J = [...Array(8)].map(() => [(this.r() - .5) * jit, (this.r() - .5) * jit, (this.r() - .5) * jit]), cor = (i, j, k, ax) => { const o = J[i + j * 2 + k * 4], g = (a, t) => (ax === a || skip.includes('xyz'[a] + (t ? '+' : '-')) ? 0 : t ? -b : b); return [X[i] + g(0, i) + o[0], Y[j] + g(1, j) + o[1], Z[k] + g(2, k) + o[2]]; };
    const no = (f) => skip.includes(f), Q = (P, n) => this.poly(P, m, c, { n, glow, uv: P.map((p) => [(p[0] + p[1]) * (m === M.bark || m === M.wood ? 30 : 1), p[2]]) }), e = .7071;
    if (!no('y-')) Q([cor(0, 0, 0, 1), cor(1, 0, 0, 1), cor(1, 0, 1, 1), cor(0, 0, 1, 1)], [0, -1, 0]); if (!no('y+')) Q([cor(1, 1, 0, 1), cor(0, 1, 0, 1), cor(0, 1, 1, 1), cor(1, 1, 1, 1)], [0, 1, 0]); if (!no('x-')) Q([cor(0, 1, 0, 0), cor(0, 0, 0, 0), cor(0, 0, 1, 0), cor(0, 1, 1, 0)], [-1, 0, 0]); if (!no('x+')) Q([cor(1, 0, 0, 0), cor(1, 1, 0, 0), cor(1, 1, 1, 0), cor(1, 0, 1, 0)], [1, 0, 0]); if (!no('z+')) Q([cor(0, 0, 1, 2), cor(1, 0, 1, 2), cor(1, 1, 1, 2), cor(0, 1, 1, 2)], [0, 0, 1]); if (!no('z-')) Q([cor(0, 1, 0, 2), cor(1, 1, 0, 2), cor(1, 0, 0, 2), cor(0, 0, 0, 2)], [0, 0, -1]);
    if (b <= 0) return; const E = (on, a1, a2, i1, i2, n) => { if (on) Q([cor(...i1, a1), cor(...i2, a1), cor(...i2, a2), cor(...i1, a2)], n); };
    for (const s of [0, 1]) { const g = s ? e : -e, sx = s ? 'x+' : 'x-', sz = s ? 'z+' : 'z-'; for (const j of [0, 1]) { const h = j ? e : -e; E(!no(sx) && !no(j ? 'y+' : 'y-'), 0, 1, [s, j, 0], [s, j, 1], [g, h, 0]); E(!no(sz) && !no(j ? 'y+' : 'y-'), 2, 1, [0, j, s], [1, j, s], [0, h, g]); E(!no(sz) && !no(j ? 'x+' : 'x-'), 2, 0, [j, 0, s], [j, 1, s], [h, 0, g]); } }
    for (let k = 0; k < 8; k++) { const i = [k & 1, k >> 1 & 1, k >> 2]; if (i.some((v, a) => no('xyz'[a] + (v ? '+' : '-')))) continue; Q([cor(...i, 0), cor(...i, 1), cor(...i, 2)], i.map((v) => (v ? .577 : -.577))); }
  }
  /** 回転体。prof は [半径, 高さ] の並び。flat を指定すると、面を角張らせる */
  lathe(prof, m, col, { n = 12, flat = false, glow = 0, sway = 0 } = {}) {
    const ring = (r, z, k) => Array.from({ length: n + 1 }, (_, i) => { const a = (i % n + k) / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z]; });
    if (flat) { for (let j = 0; j < prof.length - 1; j++) { const A = ring(...prof[j], 0), B = ring(...prof[j + 1], 0); for (let i = 0; i < n; i++) this.poly([A[i], A[i + 1], B[i + 1], B[i]], m, typeof col === 'function' ? col(j / prof.length) : this.c(col, .06), { glow, sway, n: unit(cross(sub(prof[j][0] > .002 ? A[i + 1] : B[i + 1], prof[j][0] > .002 ? A[i] : B[i]), sub(B[i], A[i]))) }); } return; }
    const base = this.v.length; prof.forEach(([r, z], j) => { const p = prof[Math.max(0, j - 1)], q = prof[Math.min(prof.length - 1, j + 1)], d = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...d) || 1; ring(r, z, 0).forEach((v, i) => { const a = i % n / n * TAU; this.vert(v, [Math.cos(a) * d[0] / l, Math.sin(a) * d[0] / l, d[1] / l], typeof col === 'function' ? col(j / prof.length) : rgb(col), m, [i / n * 4, z], sway, glow); }); });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  ball(x, y, z, r, m, c, { n = 8, sq = 1, glow = 0, sway = 0, bump = 0 } = {}) { const base = this.v.length, h = Math.max(4, n >> 1), s = this.r() * 9; for (let j = 0; j <= h; j++) for (let i = 0; i <= n; i++) { const a = i % n / n * TAU, b = j / h * Math.PI, N = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), -Math.cos(b)], q = r * (1 + bump * (wob(N[0] * 1.6 + s, N[1] * 1.6 + 7, N[2] * 1.6 + 7) * 2 - 1)); this.vert([x + N[0] * q, y + N[1] * q, z + N[2] * q * sq], N, c, m, [i / n, j / h], sway, glow); } for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + n + 1; this.i.push(a, a + 1, b, a + 1, b + 1, b); } }
  /** 葉の塊。[x, y, z] を中心に、半径 R の範囲へ num 枚の葉を散らす */
  leaves([x, y, z], [a, b, c], num, size, cols, { droop = 0, sway = .5, m = M.leaf, keep } = {}) {
    const { r } = this; for (let k = 0; k < num; k++) {
      const t = r() * TAU, h = r() * 2 - 1, q = Math.cbrt(r.u(.25, 1)), s = Math.sqrt(1 - h * h), N = [Math.cos(t) * s, Math.sin(t) * s, h], p = [x + N[0] * a * q, y + N[1] * b * q, z + h * c * q - droop * (N[0] ** 2 + N[1] ** 2) * q]; if (keep && !keep(p)) continue;
      const L = size * r.u(.65, 1.4), u = unit([r.n(), r.n(), r.n() * .7 - .25]), w = unit(cross(u, [N[0] + r.n() * .8, N[1] + r.n() * .8, N[2] + .4 + r.n() * .8])), l = Math.min(cols.length - 1, Math.max(0, (h * .5 + .5) * .55 * cols.length + q * .3 * cols.length + r.n() * .9 - .5)), C = this.c(cols[Math.floor(l)], .1);
      this.poly([[p[0], p[1], p[2]], [p[0] + u[0] * L * .42 + w[0] * L * .25, p[1] + u[1] * L * .42 + w[1] * L * .25, p[2] + u[2] * L * .42 + w[2] * L * .25], [p[0] + u[0] * L, p[1] + u[1] * L, p[2] + u[2] * L], [p[0] + u[0] * L * .42 - w[0] * L * .25, p[1] + u[1] * L * .42 - w[1] * L * .25, p[2] + u[2] * L * .42 - w[2] * L * .25]], m, C, { n: unit([N[0] * .8, N[1] * .8, N[2] * .6 + .5]), sway });
    }
  }
  /** 草の株。f(x, y) が false の場所には生やさない */
  tuft(x, y, n, h, cols, { w = .012, spread = .07, m = M.grass, lean = .5, z = 0 } = {}) { const { r } = this; for (let k = 0; k < n; k++) { const a = r() * TAU, q = r() * spread, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q, H = h * r.u(.55, 1.2), L = H * lean * r.u(.2, 1), d = [Math.cos(a) * L, Math.sin(a) * L], c = this.c(r.pick(cols), .12), t = r() * Math.PI, e = [Math.cos(t) * w, Math.sin(t) * w], N = unit([d[0] * .6, d[1] * .6 - .1, 1]); this.poly([[X - e[0], Y - e[1], z], [X + e[0], Y + e[1], z], [X + d[0] * .45 + e[0] * .7, Y + d[1] * .45 + e[1] * .7, z + H * .62], [X + d[0], Y + d[1], z + H], [X + d[0] * .45 - e[0] * .7, Y + d[1] * .45 - e[1] * .7, z + H * .62]], m, c, { n: N, sway: [0, 0, .35, 1, .35], uv: [[0, 0], [1, 0], [1, .6], [.5, 1], [0, .6]] }); } }
  /** 羊歯 */
  fern(x, y, z, s, cols, n = 8, half = false) { const { r } = this; for (let i = 0; i < n; i++) { const a = half ? -Math.PI * (i + .5) / n + r.u(-.2, .2) : i / n * TAU + r.u(-.3, .3), L = s * r.u(.75, 1.2), c = this.c(r.pick(cols), .1), P = Array.from({ length: 8 }, (_, k) => { const t = k / 7; return [x + Math.cos(a) * L * t, y + Math.sin(a) * L * t * .8, z + L * (1.35 * t - 1.2 * t * t)]; }); for (let j = 1; j < 8; j++) { const d = unit(sub(P[j], P[j - 1])), u = unit(cross(d, [0, 0, 1])), w = L * .27 * Math.sin(Math.PI * j / 8.6) + .004; for (const q of [-1, 1]) this.poly([P[j - 1], P[j - 1].map((v, e) => mix(v, P[j][e], .7)), P[j].map((v, e) => v + u[e] * w * q + d[e] * w * .5 - (e === 2 ? w * .25 : 0))], M.leaf, c, { n: unit([u[0] * q * .3, u[1] * q * .3 - .2, .95]), sway: j / 14 }); } } }
  /** 垂れ下がる蔦 */
  vine(x, y, z, L, cols, { s = .030, sway = .8, flower } = {}) { const { r } = this, ph = r() * 9; for (let t = 0; t < L; t += s * .42) { const X = x + Math.sin(t * 7 + ph) * .02, S = s * r.u(.7, 1.3), c = this.c(flower && r() < .16 ? flower : r.pick(cols), .12), q = sway * t / L; const b = r() * TAU, C = Math.cos(b), D = Math.sin(b) * .8 - .3, e = S * (.6 + r() * .5); this.poly([[X, y, z - t], [X + (C - D * .45) * e * .55, y + (D + C * .45) * e * .55, z - t - S * .30], [X + C * e, y + D * e, z - t - S * .95], [X + (C + D * .45) * e * .55, y + (D - C * .45) * e * .55, z - t - S * .50]], M.leaf, c, { n: unit([C * .5, D * .5 - .3, .6]), sway: q }); } }
  shroom(x, y, z, s, col, glow = 0) { this.at({ x, y, z, rx: this.r.u(-8, 8), ry: this.r.u(-10, 10), s }, () => { this.tube([[0, 0, -.1], [.04, 0, .5], [0, 0, .95]], [.12, .09, .08], M.soft, rgb('#e8e0cc'), { n: 7, seg: 2 }); this.at({ z: .85 }, () => this.lathe([[.001, .42], [.24, .36], [.46, .16], [.52, 0], [.3, .04], [.001, .06]], glow ? M.glow : M.soft, col, { n: 11, glow: glow * .3 })); }); if (glow) this.light([x, y, z + s * .8], .32 + s, col, .7); }
  /** 光源。描画の際に、近いものから順に使用する */
  light(p, r, c, k = 1) { this.lights.push({ p: this.put(p), r, c: rgb(c).map((v) => (v / 255) ** 2.2 * k) }); }
  /** 頂点ごとの陰り。粗い升目で、周囲の物に遮られる割合を求める */
  shade({ cell = .07, k = 1, floor = true, back = false } = {}) {
    const { v, i } = this, H = new Set(), key = (x, y, z) => (Math.floor(x / cell) + 64) * 40000 + (Math.floor(y / cell) + 64) * 200 + Math.floor(z / cell) + 20; if (!v.length) return this;
    for (let t = 0; t < i.length; t += 3) { const [a, b, c] = [v[i[t]], v[i[t + 1]], v[i[t + 2]]], w = Math.max(1, Math.min(6, Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])) / cell))); for (let p = 0; p <= w; p++) for (let q = 0; q <= w - p; q++) { const e = p / w, f = q / w, g = 1 - e - f; H.add(key(a[0] * g + b[0] * e + c[0] * f, a[1] * g + b[1] * e + c[1] * f, a[2] * g + b[2] * e + c[2] * f)); } }
    const D = []; for (let n = 0; n < 14; n++) { const h = 1 - 2 * (n + .5) / 14, a = n * 2.39996, s = Math.sqrt(1 - h * h); D.push([Math.cos(a) * s, Math.sin(a) * s, h]); }
    for (const p of v) { let o = 0, w = 0; for (const d of D) { const f = d[0] * p[3] + d[1] * p[4] + d[2] * p[5]; if (f < .1) continue; w += f; for (let n = 1; n < 6; n++) { const e = cell * (.7 + n * 1.05), x = p[0] + d[0] * e + p[3] * cell * .5, y = p[1] + d[1] * e + p[4] * cell * .5, z = p[2] + d[2] * e + p[5] * cell * .5; if (floor && z < 0 || back && y > .3 || H.has(key(x, y, z))) { o += f * (1.1 - n * .14); break; } } } p[14] = Math.max(.12, 1 - Math.min(1, o / (w || 1)) * k); } return this;
  }
  /** 描画用のデータへ変換する */
  pack() { const n = this.v.length, b = new ArrayBuffer(n * STRIDE), F = new Float32Array(b), I = new Int8Array(b), U = new Uint8Array(b), q = (x) => Math.max(0, Math.min(255, Math.round(x))); this.v.forEach((v, k) => { const f = k * 8, u = k * STRIDE; F[f] = v[0]; F[f + 1] = v[1]; F[f + 2] = v[2]; I[u + 12] = v[3] * 127; I[u + 13] = v[4] * 127; I[u + 14] = v[5] * 127; U[u + 15] = v[9]; U[u + 16] = q(v[6]); U[u + 17] = q(v[7]); U[u + 18] = q(v[8]); U[u + 19] = q(v[14] * 255); U[u + 20] = q(v[12] * 255); U[u + 21] = q(v[13] * 255); F[f + 6] = v[10]; F[f + 7] = v[11]; }); return { data: b, index: new Uint32Array(this.i), lights: this.lights, tris: this.i.length / 3 }; }
}
