// 画像の読み込みと、人物・敵の描画
import { JOBS, ENEMIES, AREAS } from './data.js';
import { SPIRITS } from './spirits.js';
import { WEAPON_ROW } from './weapon-map.js';
import { POSES, HANDS } from './hero-map.js';

/** 基準の画素数。幅は固定。高さ H は、窓の縦横比に応じて H_MIN〜H_MAX の間で変わる（読み込んだ側の H も自動で更新される） */
export const W = 320, H_MIN = 320, H_MAX = 400;
export let H = H_MIN;
/** 画面の下側を占める情報欄の高さ（基準の画素数）。DECK_WAR は戦闘で、舞台を広く取るため最も低い。町は施設の札とメンバーの状態だけのため低い */
export const DECK = 124, DECK_WAR = 52, DECK_TOWN = 90, DECK_ROOM = 132;
/** 戦闘の背景の、上端より上に続く樹冠の行数 */
export const CROWN = 120;
/** 絵の細かさ。基準の画素1つにつき、2ドット */
export const DOT = 2;
const FILES = ['weapons', 'bg_town', 'bg_town_mask', 'bg_guild', 'bg_shop', 'bg_inn', 'bg_tavern', 'icons'];
const NPCS = 5;
/** 読み込んだ画像。人物は img.hero[職業]、敵は img.foe[id]、町の人は img.npc[番号]、戦闘の背景は img.back['battle_1']、リーパーの大鎌と死神は img.reaper.death など */
export const img = { hero: {}, foe: {}, npc: [], back: {}, reaper: {} };
export const load = (path) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error(`画像を読み込めませんでした: ${path}`)); i.src = `assets/${path}.png`; });
export function loadImages(onProgress) {
  const jobs = [...FILES.map((f) => [f, (i) => { img[f] = i; }]), ...Object.keys(JOBS).map((k) => [`heroes/${JOBS[k].art || k}`, (i) => { img.hero[k] = i; }]), ...Array.from({ length: NPCS }, (_, n) => [`heroes/npc${n}`, (i) => { img.npc[n] = i; }])]; let done = 0;
  return Promise.all(jobs.map(([f, set]) => load(f).then((i) => { set(i); onProgress?.(++done / jobs.length); }))).then(() => { loadReaper().then(() => loadFoes([...Object.keys(ENEMIES), ...Object.keys(SPIRITS)])).then(() => Promise.all(Object.keys(AREAS).flatMap((a) => [loadBack(a), loadBack(a, true)]))).catch(() => {}); });
}
/** リーパーの大鎌、死神、冥王の連続した絵を読み込む。起動後に読み込み、リーパーが戦闘に参加する場合と、技の実演では、揃うのを待つ。失敗した絵は表示を省き、次の機会に読み込み直す */
const REAPER = {};
export const loadReaper = () => Promise.all(['death', 'king', 'moon', 'blood', 'spin'].map((k) => (REAPER[k] ||= load(`reaper/${k}`).then((i) => { img.reaper[k] = i; }).catch(() => { delete REAPER[k]; }))));
/** 領域（1〜5）の戦闘の背景を読み込む。boss は、領域の主との戦闘で使用する背景 */
const backs = {};
export const loadBack = (area, boss = false) => { const k = `${boss ? 'boss' : 'battle'}_${area}`; return backs[k] ||= load(`bg_${k}`).then((i) => (img.back[k] = i)).catch((e) => { delete backs[k]; throw e; }); };
/** 敵の体の大きさ（基準の画素）。待機の1枚目の、透明ではない範囲から求める。w は幅、h は高さ、low は足元の下の余白 */
export const foeBox = {};
function bounds(i) {
  const n = i.height, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let l = n, r = 0, t = n, b = 0;
  for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) if (d[(y * n + k) * 4 + 3]) { if (k < l) l = k; if (k > r) r = k; if (y < t) t = y; b = y; } return r < l ? null : { low: Math.max(0, (n - 1 - b) / DOT - 1), w: Math.min(n, 2 * Math.max(n / 2 - l, r - n / 2)) / DOT, h: (b + 1 - t) / DOT };
}
/** 敵、または召喚獣の定義 */
export const beastOf = (id) => ENEMIES[id] || SPIRITS[id];
export const lowOf = (id) => foeBox[id]?.low || 0;
const waits = {};
const pathOf = (id) => (SPIRITS[id] ? `spirits/${id.slice(7)}` : `foes/${id}`);
/** 敵と召喚獣の絵を読み込む。起動後に順次読み込み、戦闘の開始時に、使用する分が揃うのを待つ */
export const loadFoes = (ids) => Promise.all(ids.map((id) => (waits[id] ||= load(pathOf(id)).then((i) => { img.foe[id] = i; foeBox[id] = bounds(i); }).catch((e) => { delete waits[id]; throw e; }))));

/** 外見の数。色と髪型は、assets/heroes の各画像に、縦に並べて収録している */
export const LOOKS = 3;

/** 画像の輪郭を保ち、単色で塗りつぶした複製。閃光、残像、状態異常の色付けに使用する */
const tones = new Map();
/** src の (sx, sy) から w×h ドットを切り出し、単色にする */
function toned(src, color, sx, sy, w, h = w) {
  let m = tones.get(src); if (!m) tones.set(src, m = {}); const key = `${color}${sx},${sy}`; if (m[key]) return m[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'); x.drawImage(src, sx, sy, w, h, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return (m[key] = c);
}

/* ---- 人物。1枚の枠は 32×32（基準の画素）で、足元の中央が (16, 28) に当たる ---- */
const CELL = 32, FOOT = 28, COLUMN = Object.fromEntries(POSES.map((k, i) => [k, i]));
/** 動きのある姿勢と、1枚あたりの時間（ミリ秒） */
const CYCLE = { idle: [4, 270], run: [6, 62], cast: [2, 130] };
/** 姿勢の名前と時刻から、枠の名前を求める */
export function frameOf(pose, t = 0) { const c = CYCLE[pose]; if (!c) return pose in COLUMN ? pose : 'idle0'; const k = Math.floor(t / c[1]) % c[0]; return pose === 'cast' ? (k ? 'cast1' : 'cast') : `${pose}${k}`; }
const artOf = (c) => JOBS[c.job].art || c.job;
/** 武器を持つ手の位置。足元の中央が原点。i は 0=右手、1=左手 */
export const handOf = (c, pose, i = 0, t = 0) => HANDS[artOf(c)]?.[frameOf(pose, t)]?.[i];
/** 姿勢ごとの、武器の角度の既定値（0=真上、45=斜め後ろ、-90=前方）。武器を見せない姿勢は含めない */
const ANGLE = { ready: 45, mid: 0, strike: -90, win: 0, run: 45, guard: 45, reap: 60, harvest: -100, leap: 45, cross: -45, slash2: -120, aim: -90, loose: -90, summon: 0, rise: 0 };
export function shade(g, x, y, w) {
  g.fillStyle = 'rgba(4,14,14,.5)'; const X = Math.round(x * 2) / 2, Y = Math.round(y * 2) / 2;
  for (let j = -5; j <= 5; j++) { const u = Math.round(w * 2 * Math.sqrt(1 - (j / 5.5) ** 2)) / 2; g.fillRect(X - u, Y + j / 2, u * 2, .5); }
}
function drawArm(g, c, p, a, tone) {
  const w = c.equip?.weapon, row = w && WEAPON_ROW[w.base]; if (row == null || !p) return;
  const still = { 45: 0, [-90]: 1, 0: 2 }[a], n = 32 * DOT, sx = (still ?? 2) * n, sy = row * n, src = tone ? toned(img.weapons, tone, sx, sy, n) : img.weapons, [x, y] = tone ? [0, 0] : [sx, sy];
  if (still !== undefined) g.drawImage(src, x, y, n, n, p[0] - 16, p[1] - 16, 32, 32);
  else { g.save(); g.translate(p[0], p[1]); g.rotate(a * Math.PI / 180); g.drawImage(src, x, y, n, n, -16, -16, 32, 32); g.restore(); }
}
/** 武器の角度の既定値。渡した角度を優先する */
export const angleOf = (pose, wa) => wa ?? ANGLE[pose];
/**
 * 人物を描く。(x, y) は足元の中央。左向き。o.t は時刻（待機や走る姿勢の動きに使用する）。
 * o.angle を渡すと、武器を任意の角度で描く（0=真上、45=斜め後ろ、-90=前方）。o.angle2 は左手の武器。o.tone を渡すと、単色の影絵になる。o.bare は武器を描かない
 * 職業の grip は、main（右手。体の後ろに描く）、off（左手。体の手前に描く）、both（両手に1本ずつ）
 */
export function drawChar(g, c, pose, x, y, o = {}) {
  const src = img.hero[c.job]; if (!src) return; const f = frameOf(pose, o.t), n = CELL * DOT, sx = COLUMN[f] * n, sy = Math.min(c.look || 0, LOOKS - 1) * n, H_ = HANDS[artOf(c)]?.[f] || [], grip = JOBS[c.job].grip || 'main', a = o.angle ?? ANGLE[pose], show = a !== undefined && !o.bare;
  g.save(); g.translate(x, y); if (show && grip !== 'off') drawArm(g, c, H_[0], a, o.tone);
  if (o.tone) g.drawImage(toned(src, o.tone, sx, sy, n), -CELL / 2, -FOOT, CELL, CELL); else g.drawImage(src, sx, sy, n, n, -CELL / 2, -FOOT, CELL, CELL);
  // 弓は、弦が顔に重ならないよう、少し前に描く
  if (show && grip !== 'main' && H_[1]) drawArm(g, c, grip === 'off' ? [H_[1][0] - 3, H_[1][1]] : H_[1], o.angle2 ?? a, o.tone); g.restore();
}
export const NPC_T = 340;
/** 町の人を描く。(x, y) は足元の中央。右向き */
export function drawNpc(g, i, x, y, t = 0) { const s = img.npc[i], n = CELL * DOT; if (s) g.drawImage(s, Math.floor(t / NPC_T) % (s.width / n) * n, 0, n, n, x - CELL / 2, y - FOOT, CELL, CELL); }

const tmp = document.createElement('canvas'), tq = tmp.getContext('2d', { willReadFrequently: true });
const noise = (i, j = 0) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
export { noise };
/* ---- 敵。正方形の枠を横に並べた画像。先頭の6枚が待機、続いて溜め、攻撃、負傷（1枚だけの画像も可） ---- */
const IDLE = 6, ACT = { wind: 6, hit: 7, hurt: 8 };
/** 敵を描く。(x, y) は足元の左端。o.t は時刻、o.pose は wind（溜め）、hit（攻撃）、hurt（負傷）。o.gone（0〜1）は消滅の進み、o.tone は単色の影絵 */
export function drawFoe(g, id, x, y, o = {}) {
  const src = img.foe[id], s = beastOf(id).size || 48; if (!src) return; const n = src.height, all = src.width / n, pace = 150 + s, k = o.pose in ACT && all > ACT[o.pose] ? ACT[o.pose] : all >= IDLE ? Math.floor((o.t || 0) / pace) % IDLE : 0; y += lowOf(id) - s;
  if (o.gone) {
    if (tmp.width !== n) tmp.width = tmp.height = n; tq.clearRect(0, 0, n, n); tq.drawImage(src, k * n, 0, n, n, 0, 0, n, n); const d = tq.getImageData(0, 0, n, n), a = d.data;
    for (let p = 0; p < n * n; p++) {
      if (!a[p * 4 + 3]) continue; const r = noise(p % n >> 1, (p / n | 0) >> 1) * .75 + (1 - (p / n | 0) / n) * .25;
      if (r < o.gone) a[p * 4 + 3] = 0; else if (r < o.gone + .14) { a[p * 4] = 200; a[p * 4 + 1] = 255; a[p * 4 + 2] = 190; }
    }
    tq.putImageData(d, 0, 0); g.drawImage(tmp, 0, 0, n, n, x, y, s, s); return;
  }
  if (o.tone) g.drawImage(toned(src, o.tone, k * n, 0, n), x, y, s, s); else g.drawImage(src, k * n, 0, n, n, x, y, s, s);
}

/* ---- 画素の粗さを合わせた描画先 ---- */
/** 町の背景などの細かい絵のため、内部の解像度は2倍とする。座標は基準の画素のまま指定できる */
export function screen(canvas) { canvas.width = W * 2; canvas.height = H * 2; const g = canvas.getContext('2d', { alpha: false }); g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; return g; }
export function setHeight(n) { H = n; }
/** 一覧用の立ち姿。scale は基準の画素1つの大きさ（px） */
export function portrait(c, pose = 'idle', scale = 4) {
  const e = document.createElement('canvas'), w = pose === 'down' ? 32 : 26; e.width = w * DOT; e.height = 29 * DOT; e.className = 'px'; e.style.width = `${w * scale}px`; e.style.height = `${29 * scale}px`; e.setAttribute('aria-hidden', 'true');
  const g = e.getContext('2d'); g.scale(DOT, DOT); g.imageSmoothingEnabled = false; shade(g, w / 2, 26, pose === 'down' ? 12 : 7); drawChar(g, c, pose, w / 2, 27); return e;
}
