// リーパーの大技に使用する、死神、冥王、大鎌の絵を出力する。使い方: node tools/art/reaper/bake.js
// assets/reaper/ に絵を、js/reaper-frames.js に、各コマの切り出し位置と、刃や目の座標を書き出す
import { writeFileSync, mkdirSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { trace, cel, seen } from './solid.js';
import { png } from './png.js';
import { figure } from './figure.js';
import { scythe } from './scythe.js';
import { CROWN } from './kits.js';
import * as MATS from './mats.js';
import * as POSES from './poses.js';

/* 絵の組。tilt は、見下ろす角度 */
const SETS = { death: { poses: POSES.DEATH, mats: MATS.GOD, kit: { heart: 'soul' }, tilt: 14 }, king: { poses: POSES.KING, mats: MATS.KING, kit: CROWN, tilt: 14 }, moon: { poses: POSES.MOON, mats: MATS.MOON }, blood: { poses: POSES.BLOOD, mats: MATS.BLOOD }, spin: { poses: POSES.SPIN, mats: MATS.KING } }, SHEET = 1536;
const tenth = (v) => Math.round(v * 2) / 2;

/** 1コマを描き、余白を除いて返す */
function shot(set, name) {
  const { poses, mats, kit, tilt = 0 } = SETS[set], pose = poses[name], list = []; let e; if (kit) e = figure(list, pose, kit); else { const r = scythe(list, 100, pose, { bend: pose.bend || 0 }), g = (v) => [0, 1, 2].map((i) => pose.at[i] + (pose.R[0][i] * v[0] + pose.R[1][i] * v[1] + pose.R[2][i] * v[2]) * pose.s); e = { root: g(r.root), mid: g(r.mid), tip: g(r.tip) }; }
  const box = [1e3, 1e3, -1e3, -1e3]; for (const g of list) { const [x, y] = seen([g.x, g.y, g.z], tilt); box[0] = Math.min(box[0], x - g.r); box[1] = Math.min(box[1], y - g.r); box[2] = Math.max(box[2], x + g.r); box[3] = Math.max(box[3], y + g.r); } for (const i of [0, 1]) { box[i] = Math.floor(box[i]) - 2; box[i + 2] = Math.ceil(box[i + 2]) + 2; }
  const o = trace(list, box, { tilt }), c = cel(o, mats), point = (v) => { const [x, y] = seen(v, tilt); return [tenth(x), tenth(-y)]; }, cut = (keep) => {
    let [l, t, r, b] = [o.W, o.H, -1, -1]; for (let j = 0; j < o.H; j++) for (let i = 0; i < o.W; i++) { const k = j * o.W + i; if (c[k * 4 + 3] && keep(o.id[k])) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); b = Math.max(b, j); } } if (r < 0) return null; const w = r - l + 1, h = b - t + 1, d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (t + j) * o.W + l + i; if (c[k * 4 + 3] && keep(o.id[k])) d.set(c.subarray(k * 4, k * 4 + 4), (j * w + i) * 4); } return { w, h, d, x: l + box[0] * 2, y: t - box[3] * 2 };
  };
  const at = {}; for (const k of ['root', 'mid', 'tip', 'heart', 'right', 'left']) if (e[k]) at[k] = point(e[k]); if (e.eye) at.eye = e.eye.map(point); return { set, name, parts: pose.split ? [cut((id) => id < 100), cut((id) => id >= 100)] : [cut(() => true)], at };
}

if (isMainThread) {
  const t0 = Date.now(), only = process.argv.slice(2), jobs = Object.entries(SETS).filter(([k]) => !only.length || only.includes(k)).flatMap(([k, s]) => Object.keys(s.poses).map((n) => [k, n])), all = [], root = new URL('../../../', import.meta.url);
  await Promise.all([0, 1, 2, 3].map(() => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)), next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } }; w.on('message', (r) => { all.push(r); next(); }); w.on('error', no); next(); })));
  mkdirSync(new URL('assets/reaper/', root), { recursive: true }); const map = {};
  for (const set of Object.keys(SETS)) {
    const names = Object.keys(SETS[set].poses), got = names.map((n) => all.find((r) => r.set === set && r.name === n)); if (!got[0]) continue; const tiles = got.flatMap((r) => r.parts.filter(Boolean)).sort((a, b) => b.h - a.h); let x = 0, y = 0, line = 0, W = 0; for (const t of tiles) { if (x + t.w > SHEET) { x = 0; y += line + 1; line = 0; } t.sx = x; t.sy = y; x += t.w + 1; W = Math.max(W, x); line = Math.max(line, t.h); }
    const H = y + line, out = new Uint8Array(W * H * 4); for (const t of tiles) for (let j = 0; j < t.h; j++) out.set(t.d.subarray(j * t.w * 4, (j + 1) * t.w * 4), ((t.sy + j) * W + t.sx) * 4); const file = png(W, H, out); writeFileSync(new URL(`assets/reaper/${set}.png`, root), file); console.log(set, names.length, 'コマ', W, 'x', H, Math.round(file.length / 1024), 'KB');
    map[set] = Object.fromEntries(got.map((r) => [r.name, { p: r.parts.map((t) => (t ? [t.sx, t.sy, t.w, t.h, t.x, t.y] : null)), ...r.at }]));
  }
  if (!only.length) writeFileSync(new URL('js/reaper-frames.js', root), `// リーパーの大技の絵の、切り出し位置と座標。tools/art/reaper/bake.js が出力するため、手で書き換えない\n// p は [左, 上, 幅, 高さ, 原点からの横, 原点からの縦]（ドット）の並び。2つある場合は、体と大鎌。root、mid、tip は刃の付け根、中ほど、刃先（基準の画素）\n${Object.entries(map).map(([k, v]) => `export const ${k.toUpperCase()} = {\n${Object.entries(v).map(([n, f]) => `  ${n}: ${JSON.stringify(f).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ')},`).join('\n')}\n};`).join('\n')}\n`);
  console.log(Math.round((Date.now() - t0) / 1000), '秒');
} else parentPort.on('message', ([set, name]) => parentPort.postMessage(shot(set, name)));
