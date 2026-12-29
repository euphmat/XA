// 迷宮の表示の窓口と、地図の描画。立体の表示は maze/、WebGL2 を使用できない環境での表示は view-plain.js
import { H, DECK } from './gfx.js';
import { DIRS, FLOW, LEDGE, cellAt, isOpen, isLit, isTaken, foePos, spot, wardenAt, watched } from './dungeon.js';
import { FLOORS } from './data.js';
import { floorState } from './state.js';

let draw = null, waiting = null;
/** 迷宮の表示を準備する。area を渡すと、その領域の部品も組み立てる */
export function prepareView(area) {
  return waiting ||= import('./maze/view.js').then(async (V) => { V.warm(area); draw = V; }).catch(async (e) => { console.warn(`迷宮の簡易表示を使用します: ${e.message}`); const { loadPlain, renderPlain } = await import('./view-plain.js'); await loadPlain(); draw = { renderView: renderPlain, warm() {} }; }).finally(() => { waiting = null; });
}
/** 準備が済んでいる場合だけ描画し、描画の有無を返す。cam: {x, y, z, a}。a は北を0とする時計回りの角度 */
export function renderView(out, game, cam, time) { if (!draw) { prepareView(FLOORS[game.run.floor].area); return false; } draw.renderView(out, game, cam, time, H - DECK); return true; }
/** 描画が遅い環境のために、細かさを下げる */
export const easeView = () => draw?.ease?.();

/* ---- 地図 ---- */
/** 地図の記号の色。凡例でも使用する */
export const MARK = { '<': '#ffffff', '>': '#1b2a5a', c: '#f2c65c', C: '#ff8f5a', g: '#f08ab4', l: '#ff9cc0', m: '#8ad8ff', f: '#4fd0e8', D: '#c98f5a', x: '#c3f0a0', '~': '#23688c', '→': '#58c4e8', '*': '#b0405c', 1: '#b88cf4', L: '#ffb648', S: '#e8dca0', B: '#e8432c', a: '#4a9cf0', b: '#f0b040', V: '#d8f0ff', '=': '#c4e6ff', '!': '#8a4a30', '▲': '#e8f0c0', r: '#b8d870', k: '#ffb030', h: '#ffd860', T: '#5c6c66', foe: '#ff5a3c', stare: '#ffc860' };
const FADED = { r: '#5a7a5a', k: '#6f6450', h: '#7a7450', c: '#6b5a3c', C: '#6b5a3c', g: '#5a7a5a', l: '#5a7a5a', m: '#5f7488', f: '#5a7a8a' }, PADS = { 1: '#b88cf4', 2: '#f0a0d8', 3: '#8cd0ff', 4: '#ffd873', 5: '#9cf0b0' };
export function drawMap(g, game, ox, oy, s, view = null) {
  const st = floorState(game), { seen } = st, r = game.run, { map } = FLOORS[r.floor], R = view || { x0: 0, y0: 0, x1: map[0].length - 1, y1: map.length - 1 }, stare = watched(game);
  const B = (x, y, a, b, w, h, k) => { g.fillStyle = k; g.fillRect(ox + (x - R.x0) * s + a, oy + (y - R.y0) * s + b, w, h); };
  for (let y = R.y0; y <= R.y1; y++) for (let x = R.x0; x <= R.x1; x++) {
    const at = `${x},${y}`; if (!seen[at]) continue; const c = cellAt(game, x, y), k = spot(game, x, y), m = Math.floor(s / 4), n = s - m * 2, box = (color) => B(x, y, m, m, n, n, color);
    if (c === '#' || c === '%') { B(x, y, 0, 0, s, s, c === '%' ? '#4a5a5e' : '#1c4a3c'); continue; } if (c === '~') { B(x, y, 0, 0, s, s, MARK['~']); continue; }
    B(x, y, 0, 0, s, s, st.walked[at] ? '#8fcfa8' : '#5f9f86');
    if (c === 'D') { B(x, y, 0, 0, s, s, '#4a5a5e'); box(MARK.D); } else if (c === 'x') { B(x, y, 0, 0, s, s, '#1c4a3c'); box(isOpen(game, x, y) ? MARK.x : '#3f7d5a'); } else if (c === 'S' || c === 'H') { B(x, y, 0, 0, s, s, '#4a5a5e'); box(MARK.S); }
    else if (c === 'a' || c === 'b') { B(x, y, 0, 0, s, s, '#4a5a5e'); box(MARK[c]); } else if (c === 'T') B(x, y, 0, 0, s, s, MARK.T); else if (c === 'V') { box('#17242a'); B(x, y, m + 1, m + 1, n - 2, n - 2, st.flip ? MARK.b : MARK.a); }
    else if (c === '=') { B(x, y, 0, 0, s, s, st.walked[at] ? '#d8f0ff' : '#a8cce4'); g.fillStyle = '#ffffff'; B(x, y, m, m, Math.max(2, m), Math.max(1, Math.floor(m / 2)), '#ffffff'); } else if (c === '!') { B(x, y, 0, 0, s, s, '#8a6a50'); box('#3a1c14'); }
    else if (c in LEDGE) { const [dx, dy] = DIRS[LEDGE[c]]; B(x, y, 0, 0, s, s, '#3f7358'); g.fillStyle = MARK['▲']; tri(g, ox + (x - R.x0 + .5) * s, oy + (y - R.y0 + .5) * s, dx, dy, s * .3); }
    else if (c in FLOW) { const [dx, dy] = DIRS[FLOW[c]]; B(x, y, 0, 0, s, s, '#2f86ac'); g.fillStyle = '#c8f4ff'; tri(g, ox + (x - R.x0 + .5) * s, oy + (y - R.y0 + .5) * s, dx, dy, s * .3); }
    else if (c === '*') { const d = Math.max(2, Math.round(s / 7)); for (const [a, b] of [[.2, .2], [.6, .3], [.35, .6], [.7, .72]]) B(x, y, Math.round(a * s), Math.round(b * s), d, d, MARK['*']); }
    else if (c >= '1' && c <= '9') { box('#3a2a5a'); B(x, y, m + 1, m + 1, n - 2, n - 2, PADS[c]); } else if (c === 'L') box(isLit(game, x, y) ? MARK.L : '#6b5a4c');
    else if (wardenAt(game, x, y)) box(MARK.B); else if (c === 'B') box('#ffb040'); else if (MARK[c]) box((c === 'c' ? r.opened[k] : c === 'C' ? isTaken(game, x, y) : r.used[k]) ? FADED[c] : MARK[c]);
    if (stare.has(at)) { g.globalAlpha = .55; B(x, y, 0, 0, s, s, MARK.stare); g.globalAlpha = 1; }
  }
  r.foes.forEach((f, i) => { if (!f.alive) return; const p = foePos(game, i); if (p.x < R.x0 || p.x > R.x1 || p.y < R.y0 || p.y > R.y1 || !seen[`${p.x},${p.y}`]) return; const m = Math.max(1, Math.floor(s / 8)); B(p.x, p.y, m, m, s - m * 2, s - m * 2, '#5a1420'); B(p.x, p.y, m + 1, m + 1, s - m * 2 - 2, s - m * 2 - 2, MARK.foe); });
  const cx = ox + (r.x - R.x0 + .5) * s, cy = oy + (r.y - R.y0 + .5) * s, [dx, dy] = DIRS[r.dir], q = s * .42;
  g.fillStyle = '#17121f'; tri(g, cx, cy, dx, dy, q + 1.6); g.fillStyle = '#ffffff'; tri(g, cx, cy, dx, dy, q);
}
function tri(g, x, y, dx, dy, q) { g.beginPath(); g.moveTo(x + dx * q, y + dy * q); g.lineTo(x - dx * q * .8 - dy * q * .85, y - dy * q * .8 + dx * q * .85); g.lineTo(x - dx * q * .8 + dy * q * .85, y - dy * q * .8 - dx * q * .85); g.fill(); }
