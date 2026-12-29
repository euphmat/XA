// 効果の絵を、半画素（0.5）の升目ごとに濃淡を計算して描く道具。炎、煙、水、光などの、揺らぎのある形に使用する。
// 座標は画面基準（幅320）。背景と人物の絵も1画素に2ドットを割り当てているため、効果の細かさが絵とそろう。
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---- 揺らぎ。上下左右がつながる模様を、最初の使用時に作成する ---- */
const N = 512, CELL = 8; let field = null;
function bake() {
  const f = new Float32Array(N * N), rnd = new Float32Array(4096); let s = 9301; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; rnd[i] = s / 2147483647; }
  for (const [m, w, o] of [[1, .55, 0], [2, .30, 700], [4, .15, 1900]]) { const n = N / CELL * m, q = CELL / m; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x / q, Y = y / q, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (p, r) => rnd[((p % n) * 131 + (r % n) * 1777 + o) & 4095]; f[y * N + x] += w * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); } }
  let lo = 1, hi = 0; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < f.length; i++) f[i] = (f[i] - lo) / (hi - lo); return f;
}
/** なだらかな揺らぎ（0〜1、平均は約0.5）。x、y が1進むと、模様のまとまりが1つ進む */
export const fbm = (x, y) => (field ||= bake())[((y * CELL) & (N - 1)) * N + ((x * CELL) & (N - 1))];

/* ---- 色 ---- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), tables = {};
/**
 * 濃淡（0〜1）を色に変える表。ramp の暗い色から明るい色へ、steps 段階で移る
 * fade: 縁が透けて消える範囲、top: 最も濃い部分の不透明度
 */
export function tones(ramp, { steps = 10, fade = .3, top = 1 } = {}) {
  const key = `${ramp.slice(0, 4)}|${steps}|${fade}|${top}`; if (tables[key]) return tables[key]; const C = ramp.slice(0, 4).map(rgb), t = new Uint32Array(65);
  for (let i = 1; i <= 64; i++) { const v = Math.min(1, Math.floor(i / 64 * steps + .5) / steps), p = (1 - v) * (C.length - 1), k = Math.min(C.length - 2, Math.floor(p)), f = p - k, c = C[k].map((a, j) => Math.round(a + (C[k + 1][j] - a) * f)), a = Math.round(255 * top * clamp(i / 64 / fade) ** 1.2); t[i] = (a << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; }
  return (tables[key] = t);
}
/** 複数の色を、順に滑らかにつなぐ表。値0が最初の色、1が最後の色になる */
export function bands(colors, top = 1) {
  const key = `b${colors}|${top}`; if (tables[key]) return tables[key]; const C = colors.map(rgb), t = new Uint32Array(65);
  for (let i = 1; i <= 64; i++) { const p = (i - 1) / 63 * (C.length - 1), k = Math.min(C.length - 2, Math.floor(p)), c = C[k].map((a, j) => Math.round(a + (C[k + 1][j] - a) * (p - k))); t[i] = (Math.round(255 * top) << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; } return (tables[key] = t);
}

/* ---- 描画 ---- */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v / 16 - .47) * .075), pool = []; let turn = 0;
/**
 * 左上が (x, y)、大きさが w × h の範囲を塗る。fn(u, v) は、左上からの位置を受け取り、濃淡（0〜1。0以下は透明）を返す。
 * table は tones か bands の戻り値。面積が大きい場合は、升目を自動的に粗くする。fine を true にすると、粗くしない
 */
export function paint(g, x, y, w, h, table, fn, fine = false) {
  if (w <= 0 || h <= 0) return; const step = w * h > 14000 && !fine ? 1 : .5, W = Math.ceil(w / step), H = Math.ceil(h / step); if (W < 1 || H < 1) return;
  const s = (pool[turn = (turn + 1) % 24] ||= { c: document.createElement('canvas') }); if (!s.g || s.c.width < W || s.c.height < H) { s.c.width = Math.max(s.c.width || 0, 64, Math.ceil(W / 64) * 64); s.c.height = Math.max(s.c.height || 0, 64, Math.ceil(H / 64) * 64); s.g = s.c.getContext('2d', { willReadFrequently: true }); s.d = null; }
  if (!s.d || s.d.width !== W || s.d.height !== H) { s.d = s.g.createImageData(W, H); if (!s.d) return; s.p = new Uint32Array(s.d.data.buffer); } const p = s.p; let n = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = fn((i + .5) * step, (j + .5) * step); p[n++] = v > .02 ? table[Math.max(0, Math.min(64, (v + BAYER[(j & 3) << 2 | i & 3]) * 64 | 0))] : 0; }
  s.g.putImageData(s.d, 0, 0); const m = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(s.c, 0, 0, W, H, Math.round(x * 4) / 4, Math.round(y * 4) / 4, W * step, H * step); g.imageSmoothingEnabled = m;
}
/** 光を足す重ね方で描く */
export function lit(g, draw) { const o = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; draw(); g.globalCompositeOperation = o; }
/** (x, y) を原点とし、a（ラジアン）だけ回転した座標で描く */
export function aimed(g, x, y, a, draw) { g.save(); g.translate(x, y); g.rotate(a); draw(); g.restore(); }
const sheets = []; let next = 0;
/** 線や面で描く絵を、半画素の升目にそろえる。draw(q) は、(x, y) を原点とする座標で q に描く。left、top、right、bottom は原点からの範囲 */
export function dotted(g, x, y, [left, top, right, bottom], draw) {
  const W = Math.ceil((left + right) * 2), H = Math.ceil((top + bottom) * 2); if (W < 2 || H < 2) return; const s = (sheets[next = (next + 1) % 8] ||= document.createElement('canvas')), q = s.getContext('2d'); if (s.width < W || s.height < H) { s.width = Math.max(s.width || 0, Math.ceil(W / 64) * 64); s.height = Math.max(s.height || 0, Math.ceil(H / 64) * 64); }
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.setTransform(2, 0, 0, 2, left * 2, top * 2); q.imageSmoothingEnabled = false; q.lineCap = q.lineJoin = 'round'; draw(q);
  const m = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, W, H, Math.round((x - left) * 4) / 4, Math.round((y - top) * 4) / 4, W / 2, H / 2); g.imageSmoothingEnabled = m;
}
