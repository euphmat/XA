// 町の全景と施設の内観。灯りの揺らぎ、滝、煙、光の粒、選択中の建物の強調を重ねて描く
import { img, W, H, DECK, DECK_TOWN, shade, drawChar, noise } from './gfx.js';
import { SPOTS, LAMPS, SMOKE, SPORES, FALLS, ROOM_LAMPS } from './townscape-map.js';

const FULL = 400, TAU = Math.PI * 2; // 絵の高さ（基準画素）。画面が低い場合は、上側を切り取る
const wave = (t, i, ms) => Math.sin(t / ms * TAU + i * 2.399);
const half = (v) => Math.round(v * 2) / 2;

/* ---- 灯りのにじみ。色ごとに1度だけ作成する ---- */
const halos = {};
function halo(color) {
  if (halos[color]) return halos[color];
  const c = document.createElement('canvas'), n = c.width = c.height = 48, x = c.getContext('2d'); x.fillStyle = color;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = Math.hypot(i - 23.5, j - 23.5) / 24; if (d < 1) { x.globalAlpha = Math.floor((1 - d) ** 2 * 10) / 10; x.fillRect(i, j, 1, 1); } }
  return (halos[color] = c);
}
function glow(g, x, y, r, color, a) { g.globalAlpha = a; g.drawImage(halo(color), half(x - r), half(y - r), r * 2, r * 2); }
function lamps(g, list, t, a = .34) {
  g.save(); g.globalCompositeOperation = 'screen';
  list.forEach(([x, y, s, c], i) => glow(g, x, H - y, 11 * s + 3, c, a * (.82 + .12 * wave(t, i, 2300) + .06 * wave(t, i * 3, 370))));
  g.restore();
}

/* ---- 選択中の建物。元の絵から切り抜き、輪郭と明るさを加える ---- */
const IDS = ['gate', 'guild', 'shop', 'inn', 'tavern'];
let cuts = null;
function cut(id) {
  if (!cuts) {
    const w = img.bg_town_mask.width, h = img.bg_town_mask.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img.bg_town_mask, 0, 0); const d = x.getImageData(0, 0, w, h).data; cuts = {};
    IDS.forEach((k, n) => {
      const v = (n + 1) * 40, s = SPOTS[k], X = Math.max(0, Math.floor(s.x * 2) - 6), Y = Math.max(0, Math.floor((FULL - s.y) * 2) - 6), cw = Math.min(w - X, s.w * 2 + 12), ch = Math.min(h - Y, s.h * 2 + 12), is = (i, j) => i >= 0 && j >= 0 && i < w && j < h && Math.abs(d[(j * w + i) * 4] - v) < 20;
      const make = () => { const e = document.createElement('canvas'); e.width = cw; e.height = ch; return [e, e.getContext('2d')]; }, [face, f] = make(), [edge, e] = make();
      for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
        const a = X + i, b = Y + j; if (is(a, b)) { f.fillRect(i, j, 1, 1); continue; }
        const near = (r) => { for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) if (Math.abs(p) + Math.abs(q) <= r && is(a + p, b + q)) return true; return false; };
        const r = near(1) ? 1 : near(2) ? 2 : near(4) ? 4 : 0; if (r) { e.fillStyle = r === 1 ? '#fffbe0' : r === 2 ? '#ffd873' : 'rgba(255,180,72,.45)'; e.fillRect(i, j, 1, 1); }
      }
      f.globalCompositeOperation = 'source-in'; f.drawImage(img.bg_town, -X, -Y); cuts[k] = { face, edge, x: X / 2, y: Y / 2, w: cw / 2, h: ch / 2 };
    });
  }
  return cuts[id];
}
function pick(g, id, t, since) {
  const c = cut(id), y = H - FULL + c.y, k = Math.min(1, since / 180), p = .5 + .5 * Math.sin(t / 420);
  g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = k * (.26 + .10 * p); g.drawImage(c.face, c.x, y, c.w, c.h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = k * (.62 + .38 * p); g.drawImage(c.edge, c.x, y, c.w, c.h); g.restore();
}

/* ---- 町を漂うもの ---- */
function falls(g, t) {
  g.save(); g.fillStyle = '#f4ffff';
  FALLS.forEach(([x, y, w, h], k) => { for (let i = 0; i < 16; i++) { const u = (t / (620 + 260 * noise(i, k)) + noise(i, 7 + k)) % 1; g.globalAlpha = .5 * Math.sin(Math.PI * u); g.fillRect(half(x + 2 + noise(i, 3 + k) * (w - 4)), half(H - y + 4 + u * (h - 16)), .5, 3 + noise(i, 9) * 4); } for (let i = 0; i < 6; i++) { const u = (t / 900 + i / 6) % 1; g.globalAlpha = .3 * (1 - u); const r = 1 + u * 3; g.fillRect(half(x + w * noise(i, 21 + k) - r), half(H - y + h - 6 - u * 4), r * 2, 1); } });
  g.restore();
}
function smoke(g, t) {
  g.save(); g.fillStyle = '#e8d4e4';
  SMOKE.forEach(([x, y], k) => { for (let i = 0; i < 6; i++) { const u = (t / 6200 + i / 6 + k * .37) % 1, r = 1.2 + u * 4.2, X = x + u * u * 13 + Math.sin(u * 7 + k) * 1.6, Y = H - y - u * 30; g.globalAlpha = .34 * Math.min(1, u * 6) * (1 - u); for (let j = -2; j <= 2; j++) { const q = r * Math.sqrt(1 - (j / 2.6) ** 2); g.fillRect(half(X - q), half(Y + j * r / 2.6), half(q * 2), half(r / 2.6) || .5); } } });
  g.restore();
}
/** 舞い上がる光の粒と、枝先で瞬く花 */
function motes(g, t, n = 44, base = 90) {
  g.save(); g.globalCompositeOperation = 'screen'; const tall = H - base;
  for (let i = 0; i < n; i++) { const u = (t / (15000 + 9000 * noise(i, 1)) + noise(i, 2)) % 1, x = (noise(i, 3) * 340 - 10 + 9 * Math.sin(t / 2600 + i) + u * 16) % W, y = H - base - u * tall, a = Math.sin(Math.PI * u) * (.55 + .45 * wave(t, i, 1900)), c = i % 3 ? '#d8ffa8' : '#ffe6a0'; glow(g, x, y, 3.5, c, a * .6); g.globalAlpha = a; g.fillStyle = '#fffff0'; g.fillRect(half(x) - .5, half(y) - .5, 1, 1); }
  g.restore();
}
function spores(g, t) { g.save(); g.globalCompositeOperation = 'screen'; SPORES.forEach(([x, y], i) => { if (H - y > -6) glow(g, x, H - y, 5, i % 3 ? '#c8ff9a' : '#8affe0', .28 + .28 * wave(t, i, 3100)); }); g.restore(); }
const LEAF = ['#7cc254', '#c8e66e', '#4c9a50', '#ffd27a'];
function leaves(g, t) {
  for (let i = 0; i < 9; i++) { const u = (t / (11000 + 5000 * noise(i, 31)) + noise(i, 32)) % 1, x = noise(i, 33) * 360 - 40 + u * 46 + 9 * Math.sin(u * 15 + i), y = -6 + u * (H - 60), f = Math.sin(t / 170 + i * 2); g.globalAlpha = Math.min(1, (1 - u) * 5); g.fillStyle = LEAF[i % 4]; g.fillRect(half(x), half(y), Math.abs(f) > .4 ? 1.5 : 1, Math.abs(f) > .4 ? 1 : 1.5); }
  g.globalAlpha = 1;
}

/* ---- 画面ごとの描画 ---- */
const under = (g, id) => g.drawImage(img[`bg_${id}`], 0, H - FULL, W, FULL);
/** メンバーの整列。x は先頭の左端、y は足元 */
function line(g, party, x, y, t) { party.forEach((c, i) => { const X = x + i * 18, Y = y + (i % 2) * 4; shade(g, X + 8, Y - 1, 7); drawChar(g, c, c.hp > 0 ? 'idle' : 'kneel', X, Y, (Math.floor(t / 280) + i) % 4 > 1); }); }
let held = null, from = 0;
/** 町の全景。sel は選択中の施設（省略可）、party は広場に並ぶメンバー */
export function drawTown(g, t, sel = null, party = []) {
  if (sel !== held) { held = sel; from = t; }
  under(g, 'town'); falls(g, t); smoke(g, t); if (sel) pick(g, sel, t, t - from);
  lamps(g, LAMPS, t); const s = SPOTS.gate; g.save(); g.globalCompositeOperation = 'screen'; glow(g, s.x + s.w / 2, H - s.y + s.h * .62, 42 + 3 * wave(t, 0, 3600), '#4affa8', .34 + .12 * wave(t, 0, 3600)); g.restore();
  spores(g, t); line(g, party, W / 2 - 9 * party.length + 1, H - DECK_TOWN - 7, t); leaves(g, t); motes(g, t);
}
/** 印を付ける位置と、マウスの当たり判定。画面の左上を原点とする基準画素 */
export function spotOf(id) { const s = SPOTS[id]; return { mark: [s.top, Math.max(46, H - s.y - 3)], box: [s.x, H - s.y, s.w, s.h] }; }

const DESK = 163; // 帳場の天板の高さ（絵の下端から）
/** 施設の内観。npc は店員の番号、party は来店中のメンバー */
export function drawRoom(g, id, t, npc = 0, party = []) {
  under(g, id); const top = H - DESK; g.save(); g.beginPath(); g.rect(0, 0, W, top); g.clip(); g.drawImage(img.npcs, npc * 16, 0, 16, 24, 72, top - 19 - (Math.floor(t / 420) % 3 === 2 ? 1 : 0), 16, 24); g.restore();
  line(g, party, 136, H - DECK - 6, t); lamps(g, ROOM_LAMPS[id] || [], t, .3);
  if (id === 'inn') { const [x, y] = ROOM_LAMPS.inn.reduce((a, b) => (b[2] > a[2] ? b : a)); g.save(); g.globalCompositeOperation = 'screen'; glow(g, x, H - y, 46, '#ff8a3c', .22 + .08 * wave(t, 1, 300) + .06 * wave(t, 2, 170)); g.fillStyle = '#ffd070'; for (let i = 0; i < 7; i++) { const u = (t / (900 + 500 * noise(i, 5)) + noise(i, 6)) % 1; g.globalAlpha = (1 - u) * .9; g.fillRect(half(x - 7 + noise(i, 8) * 14 + Math.sin(u * 9 + i)), half(H - y + 4 - u * 20), .5, .5); } g.restore(); }
  motes(g, t, 16, DECK);
}
