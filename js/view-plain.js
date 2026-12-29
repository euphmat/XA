// 立体表示（maze/view.js）を使用できない環境のための、簡易な迷宮表示。1列ずつ光線を飛ばし、64x64 の質感を引き伸ばして描く
import { img, load, W, H as FULL, DECK, DOT, drawFoe, noise } from './gfx.js';
import { DIRS, FLOW, LEDGE, cellAt, isWall, isOpen, isLit, isTaken, foePos, spot, wardenAt, watched } from './dungeon.js';
import { AREAS, ENEMIES, FLOORS } from './data.js';
import { floorState } from './state.js';

// assets/dungeon.png は、横に質感、縦に領域を並べた 64×64 の一覧。仕掛けの質感（EXTRA）は、既存の質感から作成する
const T = { forest: [0, 1, 2], ruin: [3, 4], door: 5, gap: 6, grass: 7, paved: 8, canopy: 9, gate: 10, water: 11, flow: 12, thorn: 13, warp: 14 }, TILES = 15, EXTRA = { blue: 15, gold: 16, slide: 17, crack: 18, dark: 19, ledge: 20 };
const OBJ = { chest: 0, chest_open: 1, herb: 2, herb_used: 3, spring: 4, spring_used: 5, down: 6, up: 7, lamp: 8, lamp_lit: 9, echo: 10, lotus: 11, lotus_used: 12, ore: 13, ore_used: 14 };
const PLANE = .8, PROJ = W / 2 / PLANE, BACK = .32;
// 表示する行数、地平線の位置、描画先。画面の寸法が変わった場合に作り直す
let tex = null, buf = null, H = 0, HZ = 0, pane = null;
function fit() { if (H === FULL - DECK) return; H = FULL - DECK; HZ = Math.round(H * .45); const c = document.createElement('canvas'); c.width = W; c.height = H; pane = c.getContext('2d'); pane.imageSmoothingEnabled = false; buf = pane.createImageData(W, H); }
function prepare() {
  const c = document.createElement('canvas'); c.width = img.dungeon.width; c.height = img.dungeon.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.dungeon, 0, 0);
  tex = {}; for (const n in AREAS) {
    const set = tex[n] = Array.from({ length: TILES }, (_, i) => x.getImageData(i * 64, (n - 1) * 64, 64, 64).data);
    /** 質感に色を重ねる。paint は、線などを描き加える処理 */
    const mixed = (base, color, a, paint) => { const m = document.createElement('canvas'); m.width = m.height = 64; const q = m.getContext('2d', { willReadFrequently: true }); q.drawImage(c, base * 64, (n - 1) * 64, 64, 64, 0, 0, 64, 64); q.globalAlpha = a; q.fillStyle = color; q.fillRect(0, 0, 64, 64); q.globalAlpha = 1; paint?.(q); return q.getImageData(0, 0, 64, 64).data; };
    const zig = (q, color, w, l) => { q.strokeStyle = color; q.lineWidth = w; for (const p of l) { q.beginPath(); p.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b))); q.stroke(); } }, cracks = [[[4, 30], [20, 26], [30, 36], [46, 30], [62, 38]], [[30, 36], [26, 50], [34, 62]], [[20, 26], [24, 10], [16, 2]], [[46, 30], [52, 14], [48, 4]]];
    set[EXTRA.blue] = mixed(T.gate, '#4aa8ff', .38); set[EXTRA.gold] = mixed(T.gate, '#ffb838', .38); set[EXTRA.dark] = mixed(T.paved, '#04040c', .72); set[EXTRA.ledge] = mixed(T.paved, '#000000', .12, (q) => { q.fillStyle = 'rgba(8,12,16,.65)'; q.fillRect(0, 0, 64, 12); q.fillStyle = 'rgba(255,255,235,.5)'; q.fillRect(0, 12, 64, 3); });
    set[EXTRA.slide] = mixed(T.paved, '#bfe4ff', .5, (q) => zig(q, 'rgba(255,255,255,.75)', 2, [[[4, 26], [26, 4]], [[30, 60], [60, 30]], [[40, 62], [62, 40]]])); set[EXTRA.crack] = mixed(T.paved, '#3a1c10', .22, (q) => { zig(q, '#120a08', 3, cracks); zig(q, 'rgba(255,220,170,.35)', 1, cracks.map((p) => p.map(([a, b]) => [a + 2, b + 2]))); });
  }
}
// 遠くほど、領域ごとの霧の色へ溶け込ませる（8段階）。[近くの色, 遠くの色]
const MIST = { 1: [[44, 98, 84], [168, 212, 164]], 2: [[44, 100, 116], [184, 220, 226]], 3: [[84, 40, 26], [236, 162, 88]], 4: [[20, 26, 64], [104, 130, 206]], 5: [[136, 132, 92], [250, 242, 200]] };
const FOG = Object.fromEntries(Object.entries(MIST).map(([n, [a, b]]) => [n, Array.from({ length: 9 }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / 8))]));
const fogStep = (d) => Math.max(0, Math.min(8, Math.floor((d - 1) * 1.35)));
const FA = Array.from({ length: 9 }, (_, i) => Math.min(.94, i * .118));
const pick = (list, x, y) => list[Math.floor(noise(x * 3 + 1, y * 5 + 2) * list.length)];
/** 置物の下の床。隣の床に合わせる */
const ground = (game, x, y) => (DIRS.some(([a, b]) => ',G'.includes(cellAt(game, x + a, y + b))) ? T.paved : T.grass);
const floorTile = (game, x, y, c) => (c === '.' ? T.grass : c === ',' ? T.paved : c === '=' ? EXTRA.slide : c === '!' ? EXTRA.crack : c === ':' ? EXTRA.dark : c in LEDGE ? EXTRA.ledge : c === '~' ? T.water : c === '*' ? T.thorn : c in FLOW ? T.flow : c >= '1' && c <= '9' ? T.warp : ground(game, x, y));
const wallTile = (c, x, y) => (c === 'D' ? T.door : c === 'x' ? T.gap : c === 'S' || c === 'H' ? T.gate : c === 'a' ? EXTRA.blue : c === 'b' ? EXTRA.gold : c === '%' ? pick(T.ruin, x, y) : pick(T.forest, x, y));

/** 質感と置物の絵を読み込む。この表示を使用する場合にだけ必要になる */
export const loadPlain = () => Promise.all(['objects', 'dungeon'].map((f) => load(f).then((i) => { img[f] = i; })));
/** cam: {x, y, a}。a は北を0とする時計回りの角度 */
export function renderPlain(out, game, cam, time) {
  if (!tex) prepare(); fit(); const g = pane;
  const { map, area } = FLOORS[game.run.floor], mw = map[0].length, mh = map.length, set = tex[area], fog = FOG[area], wall = new Int8Array(mw * mh), base = new Int8Array(mw * mh), way = new Int8Array(mw * mh).fill(-1), stare = watched(game);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const c = cellAt(game, x, y), i = y * mw + x; if (isWall(c)) wall[i] = wallTile(c, x, y) + 1; else { base[i] = floorTile(game, x, y, c); if (c in FLOW) way[i] = FLOW[c]; if (c in LEDGE) way[i] = LEDGE[c] + 4; if (stare.has(`${x},${y}`)) way[i] = 9; } }
  const o = buf.data, sin = Math.sin(cam.a), cos = Math.cos(cam.a), fx = sin, fy = -cos, rx = cos, ry = sin, px = cam.x + .5 - fx * BACK, py = cam.y + .5 - fy * BACK, zb = new Float32Array(W), run = time / 900, wave = time / 700, hot = .34 + Math.sin(time / 260) * .1;
  const put = (i, t, k, s, f) => { const F = fog[f], a = FA[f], l = (1 - a) * s; o[i] = t[k] * l + F[0] * a; o[i + 1] = t[k + 1] * l + F[1] * a; o[i + 2] = t[k + 2] * l + F[2] * a; o[i + 3] = 255; };
  for (let c = 0; c < W; c++) {
    const q = (c + .5) / W * 2 - 1, dx = fx + rx * q * PLANE, dy = fy + ry * q * PLANE;
    let mx = Math.floor(px), my = Math.floor(py), side = 0, d = 0, w = T.forest[0] + 1;
    const ax = Math.abs(1 / (dx || 1e-9)), ay = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
    let tx = (dx < 0 ? px - mx : mx + 1 - px) * ax, ty = (dy < 0 ? py - my : my + 1 - py) * ay;
    for (let n = 0; n < 26; n++) { if (tx < ty) { d = tx; tx += ax; mx += sx; side = 1; } else { d = ty; ty += ay; my += sy; side = 0; } w = mx < 0 || my < 0 || mx >= mw || my >= mh ? 1 : wall[my * mw + mx]; if (w) break; }
    d = Math.max(.06, d); zb[c] = d;
    let u = side ? py + dy * d : px + dx * d; u -= Math.floor(u); if (side ? dx < 0 : dy > 0) u = 1 - u;
    const t = set[(w || 1) - 1], h = PROJ / d, top = HZ - h * .5, bot = HZ + h * .5, f = fogStep(d), s = side ? .8 : 1, U = Math.min(63, u * 64 | 0);
    for (let y = 0; y < H; y++) {
      const i = (y * W + c) * 4;
      if (y >= top && y < bot) put(i, t, (Math.min(63, (y - top) / h * 64 | 0) * 64 + U) * 4, s, f);
      else {
        const e = Math.abs(y + .5 - HZ) || .5, D = PROJ * .5 / e, X = px + dx * D, Y = py + dy * D, cx = Math.floor(X), cy = Math.floor(Y), F = fogStep(D); let a = X - cx, b = Y - cy;
        if (y < HZ) { put(i, set[T.canopy], ((b * 64 & 63) * 64 + (a * 64 & 63)) * 4, .78, F); continue; }
        const j = cx < 0 || cy < 0 || cx >= mw || cy >= mh ? -1 : cy * mw + cx, tile = j < 0 || wall[j] ? T.grass : base[j], v = j < 0 ? -1 : way[j];
        if (v >= 0 && v < 4) [a, b] = v === 0 ? [a, b + run] : v === 1 ? [b, 1 - a + run] : v === 2 ? [1 - a, 1 - b + run] : [1 - b, a + run]; else if (v > 3 && v < 8) [a, b] = v === 4 ? [a, b] : v === 5 ? [b, 1 - a] : v === 6 ? [1 - a, 1 - b] : [1 - b, a]; else if (tile === T.water) { a += Math.sin(Y * 3 + wave) * .05; b += Math.sin(X * 2.4 + wave * .8) * .05 + wave * .04; }
        put(i, set[tile], ((b * 64 & 63) * 64 + (a * 64 & 63)) * 4, 1, F);
        if (v === 9) { const m = hot * (1 - FA[F] * .6); o[i] += (255 - o[i]) * m; o[i + 1] += (196 - o[i + 1]) * m; o[i + 2] += (96 - o[i + 2]) * m; } // 巨像の視線
      }
    }
  }
  g.putImageData(buf, 0, 0);

  /* 置物と強敵 */
  const list = [], r = game.run, put2 = (x, y, o, glow) => list.push({ x, y, o, glow });
  for (let y = Math.max(0, Math.floor(py) - 9); y <= Math.min(mh - 1, py + 9); y++) for (let x = Math.max(0, Math.floor(px) - 9); x <= Math.min(mw - 1, px + 9); x++) {
    const c = cellAt(game, x, y); if (isWall(c) || '.,~*=!:'.includes(c) || c in LEDGE) continue; const k = spot(game, x, y), used = !!r.used[k];
    if (c === 'c') put2(x, y, r.opened[k] ? OBJ.chest_open : OBJ.chest); else if (c === 'C') put2(x, y, isTaken(game, x, y) ? OBJ.chest_open : OBJ.chest, !isTaken(game, x, y) && ['#fff3b0', '#ffc850']);
    else if (c === 'g') put2(x, y, used ? OBJ.herb_used : OBJ.herb, !used); else if (c === 'l') put2(x, y, used ? OBJ.lotus_used : OBJ.lotus, !used && ['#ffffff', '#ff9cc0']); else if (c === 'm') put2(x, y, used ? OBJ.ore_used : OBJ.ore, !used && ['#ffffff', '#8ad8ff']);
    else if (c === 'r') list.push({ x, y, o: used ? OBJ.herb_used : OBJ.herb, hue: 60, glow: !used }); else if (c === 'k') list.push({ x, y, o: used ? OBJ.ore_used : OBJ.ore, hue: 180, glow: !used && ['#fff3b0', '#ffb040'] }); else if (c === 'h') list.push({ x, y, o: used ? OBJ.herb_used : OBJ.herb, hue: -60, glow: !used && ['#fff3b0', '#ffc850'] });
    else if (c === 'T') put2(x, y, OBJ.ore_used); else if (c === 'V') { const gold = floorState(game).flip; list.push({ x, y, o: OBJ.lamp_lit, hue: gold ? 0 : 180, glow: gold ? ['#fff3b0', '#ffc850'] : ['#dff0ff', '#5fb0ff'] }); }
    else if (c === 'f') put2(x, y, used ? OBJ.spring_used : OBJ.spring, !used); else if (c === '<') put2(x, y, OBJ.up); else if (c === '>') put2(x, y, OBJ.down);
    else if (c === 'L') put2(x, y, isLit(game, x, y) ? OBJ.lamp_lit : OBJ.lamp, isLit(game, x, y) && ['#ffe07a', '#ff9a3c']); else if (c >= '1' && c <= '9') list.push({ x, y, glow: ['#ffffff', '#b8d8ff'] });
    else if (wardenAt(game, x, y)) list.push({ x, y, foe: wardenAt(game, x, y) }); else if (c === 'B') put2(x, y, OBJ.echo, ['#fff3b0', '#ffb040']);
  }
  r.foes.forEach((f, i) => { if (f.alive) { const p = cam.foes?.[i] || foePos(game, i); list.push({ ...p, foe: f.enemy }); } });
  for (const s of list) { const X = s.x + .5 - px, Y = s.y + .5 - py; s.z = X * fx + Y * fy; s.h = X * rx + Y * ry; }
  list.filter((s) => s.z > .25 && s.z < 11).sort((a, b) => b.z - a.z).forEach((s) => sprite(g, s, zb, time, fog));
  out.drawImage(g.canvas, 0, 0);
}
const sc = document.createElement('canvas'), sg = sc.getContext('2d', { willReadFrequently: true });
function sprite(g, s, zb, time, fog) {
  const m = s.foe ? ENEMIES[s.foe].size || 48 : 64, n = s.foe ? m * DOT : 64; let size = 1, lift = 0; if (sc.width !== n) sc.width = sc.height = n; else sg.clearRect(0, 0, n, n); sg.imageSmoothingEnabled = false;
  if (s.foe) { sg.save(); sg.scale(DOT, DOT); drawFoe(sg, s.foe, 0, m, { t: time }); sg.restore(); size = m > 100 ? 1.95 : m > 60 ? 1.3 : 1.1; lift = ENEMIES[s.foe].float ? .16 + Math.sin(time / 500) * .03 : 0; } else if (s.o !== undefined) { sg.filter = s.hue ? `hue-rotate(${s.hue}deg)` : 'none'; sg.drawImage(img.objects, s.o * 64, 0, 64, 64, 0, 0, 64, 64); sg.filter = 'none'; }
  const f = fogStep(s.z); if (f) { sg.globalCompositeOperation = 'source-atop'; sg.fillStyle = `rgba(${fog[f].map(Math.round)},${FA[f]})`; sg.fillRect(0, 0, n, n); sg.globalCompositeOperation = 'source-over'; }
  const cx = W / 2 + s.h / s.z * PROJ, by = HZ + PROJ / s.z * (.5 - lift), full = PROJ / s.z * size, p = m > 100 ? Math.min(full, by + 4) : full, /* 領域の主は、近づいても頭部が画面に収まる大きさにする */ x0 = Math.round(cx - p / 2), w = Math.round(p);
  if (s.foe || s.o !== undefined) for (let c = Math.max(0, x0); c < Math.min(W, x0 + w); c++) if (zb[c] > s.z - .3) g.drawImage(sc, Math.min(n - 1, Math.floor((c - x0) / w * n)), 0, 1, n, c, Math.round(by - p), 1, Math.round(p));
  const tones = s.glow === true ? ['#a9f0c0', '#fffbe0'] : s.glow;
  if (tones) for (let i = 0; i < 7; i++) { const t = (time / 1700 + noise(i)) % 1; if (t < .85) { g.fillStyle = tones[i % 2]; const m = Math.max(1, Math.round(p / 90)), X = Math.round(cx + (noise(i, 3) - .5) * p * .5); if (zb[Math.max(0, Math.min(W - 1, X))] > s.z - .3) g.fillRect(X, Math.round(by - p * (.1 + t * .5)), m, m); } }
}
