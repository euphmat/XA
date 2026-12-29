// 大技に使用する巨大なものの、連続した絵を出力する。使い方: node tools/art/grand/bake.js [組の名前 ...]
// assets/epic/ に絵を、js/epic-frames.js に、各コマの切り出し位置と、目や拳などの座標を書き出す。組の名前を指定した場合は、その組だけを差し替える
import { writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { trace, cel, seen } from '../reaper/solid.js';
import { png } from '../reaper/png.js';

/* 絵の組。sets/ の各ファイルが { 名前: { frames: { コマ: (list) => 座標 }, mats, tilt, split, light, back, zoom（全体の縮小） } } を公開する */
const SETS = {}; for (const f of readdirSync(new URL('sets/', import.meta.url)).sort()) Object.assign(SETS, (await import(`./sets/${f}`)).default);
const SHEET = 1536, half = (v) => Math.round(v * 2) / 2, flat = (v) => Array.isArray(v[0]);

/** 1コマを描き、余白を除いて返す。split の組は、番号が split 以上の部品を、別の層に分ける */
function shot(set, name) {
  const { frames, mats, tilt = 0, split, light, back, zoom: z = 1 } = SETS[set], raw = [], e = frames[name](raw) || {}, box = [1e3, 1e3, -1e3, -1e3], list = z === 1 ? raw : raw.map((g) => ({ ...g, x: g.x * z, y: g.y * z, z: g.z * z, r: g.r * z, f: (a, b, c) => g.f(a / z, b / z, c / z) * z, mat: (a, b, c, n) => g.mat(a / z, b / z, c / z, n) }));
  for (const g of list) { const [x, y] = seen([g.x, g.y, g.z], tilt); box[0] = Math.min(box[0], x - g.r); box[1] = Math.min(box[1], y - g.r); box[2] = Math.max(box[2], x + g.r); box[3] = Math.max(box[3], y + g.r); } const lim = e.box || [-190, -190, 190, 230]; for (const i of [0, 1]) { box[i] = Math.max(lim[i], Math.floor(box[i]) - 2); box[i + 2] = Math.min(lim[i + 2], Math.ceil(box[i + 2]) + 2); }
  const L = light ? { light } : {}, o = trace(list, box, { tilt, ...L }), c = cel(o, mats, back ? { ...L, back } : L), point = (v) => { const [x, y] = seen(v.map((q) => q * z), tilt); return [half(x), half(-y)]; };
  const cut = (keep) => { let [l, t, r, b] = [o.W, o.H, -1, -1]; for (let j = 0; j < o.H; j++) for (let i = 0; i < o.W; i++) { const k = j * o.W + i; if (c[k * 4 + 3] && keep(o.id[k])) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); } } if (r < 0) return null; const w = r - l + 1, h = b - t + 1, d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (t + j) * o.W + l + i; if (c[k * 4 + 3] && keep(o.id[k])) d.set(c.subarray(k * 4, k * 4 + 4), (j * w + i) * 4); } return { w, h, d, x: l + box[0] * 2, y: t - box[3] * 2 }; };
  const at = {}; for (const [k, v] of Object.entries(e)) if (k !== 'box' && v) at[k] = flat(v) ? v.map(point) : point(v); return { set, name, parts: split ? [cut((id) => id < split), cut((id) => id >= split)] : [cut(() => true)], at };
}

if (isMainThread) {
  const t0 = Date.now(), only = process.argv.slice(2), root = new URL('../../../', import.meta.url), names = Object.keys(SETS).filter((k) => !only.length || only.includes(k)), jobs = names.flatMap((k) => Object.keys(SETS[k].frames).map((n) => [k, n])), all = [];
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, () => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } }; w.on('message', (r) => { all.push(r); next(); }); w.on('error', no); next(); })));
  mkdirSync(new URL('assets/epic/', root), { recursive: true }); const map = { ...(await import(new URL('js/epic-frames.js', root)).then((m) => m.EPIC).catch(() => ({}))) };
  for (const set of names) {
    const got = Object.keys(SETS[set].frames).map((n) => all.find((r) => r.set === set && r.name === n)), tiles = got.flatMap((r) => r.parts.filter(Boolean)).sort((a, b) => b.h - a.h); let x = 0, y = 0, line = 0, W = 0; for (const t of tiles) { if (x + t.w > SHEET) { x = 0; y += line + 1; line = 0; } t.sx = x; t.sy = y; x += t.w + 1; W = Math.max(W, x); line = Math.max(line, t.h); }
    const H = y + line, out = new Uint8Array(W * H * 4); for (const t of tiles) for (let j = 0; j < t.h; j++) out.set(t.d.subarray(j * t.w * 4, (j + 1) * t.w * 4), ((t.sy + j) * W + t.sx) * 4); const file = png(W, H, out); writeFileSync(new URL(`assets/epic/${set}.png`, root), file); console.log(set, got.length, 'コマ', W, 'x', H, Math.round(file.length / 1024), 'KB');
    map[set] = Object.fromEntries(got.map((r) => [r.name, { p: r.parts.map((t) => (t ? [t.sx, t.sy, t.w, t.h, t.x, t.y] : null)), ...r.at }]));
  }
  writeFileSync(new URL('js/epic-frames.js', root), `// 大技の絵の、切り出し位置と座標。tools/art/grand/bake.js が出力するため、手で書き換えない\n// p は [左, 上, 幅, 高さ, 原点からの横, 原点からの縦]（ドット）の並び。2つある場合は、奥と手前の層。ほかは、目や拳などの座標（基準の画素）\nexport const EPIC = {\n${Object.keys(SETS).filter((k) => map[k]).map((k) => `  ${k}: {\n${Object.entries(map[k]).map(([n, f]) => `    ${n}: ${JSON.stringify(f).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')},`).join('\n')}\n  },`).join('\n')}\n};\n`);
  console.log(Math.round((Date.now() - t0) / 1000), '秒');
} else parentPort.on('message', ([set, name]) => parentPort.postMessage(shot(set, name)));
