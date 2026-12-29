// 敵の足元の下側の表示。シールドの残り、HPバー、弱点の属性を、舞台の最も手前に描く
import { img } from './gfx.js';
import { MAP } from './icon-map.js';
import { ELEMENT } from './elements.js';
import { digit, drawPic, glow, quarter } from './effects.js';

/** 寸法（基準の画素数）。盾の幅、弱点の枠の一辺と間隔、HPバーの太さ、全体の高さ */
const SHIELD = 14, TILE = 9.5, GAP = .75, BAR = 2.5, HIGH = 14;
/** 盾の数字1文字の送り幅 */
const STEP = 5.25;
/** HPバーの幅の下限。通常の敵、強敵、階層の主 */
const WIDE = [30, 50, 68];

/** 弱点の属性。並びは敵の定義に合わせる */
export const weaksOf = (e) => Object.entries(e.mod || {}).filter(([, v]) => v > 1).map(([k]) => k);
/**
 * 表示の状態。weak は弱点の属性、known は判明した属性、found と struck は、判明した時刻と、最後に突いた時刻。
 * 実演などで相性を渡さない場合（weak が null）は、シールドが減少した敵のシールドだけを表示する。
 */
export const newHud = (weak = null, known = []) => ({ weak, known: new Set(known), found: {}, struck: {}, veil: 0, shown: null });

const wide = (u) => (u.hud.weak ? Math.max(u.hud.weak.length * (TILE + GAP) - GAP, WIDE[u.huge ? 2 : u.big ? 1 : 0]) : 0);
/** 表示の範囲 { x, y, w, h }。敵が動いても、定位置の足元から動かない。画面の左右と下端（foot）からは、はみ出さない */
export function hudBox(u, foot) {
  const w = SHIELD + (u.hud.weak ? 1 + wide(u) : 0), mid = u.x + u.w / 2;
  return { x: Math.max(2, Math.min(318 - w, u.hud.weak ? mid - w / 2 : mid - Math.min(u.w, 90) * .5 - w / 2)), y: Math.min(u.y + 3.5, foot - HIGH - 1.5), w, h: HIGH };
}

const cache = {}, clamp = (v) => Math.max(0, Math.min(1, v));
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
/** 小さなアイコン（24ドット）を、k 倍に拡大した絵。整数倍でない場合は、大きく描いてから滑らかに縮める */
const picture = (id, k) => (cache[`${id}${k}`] ||= (() => {
  const [x, y] = MAP[id], up = k % 1 ? Math.ceil(k) * 2 : k, big = sheet(24 * up, 24 * up, (q) => { q.imageSmoothingEnabled = false; q.drawImage(img.icons, x * 2, y * 2, 24, 24, 0, 0, 24 * up, 24 * up); });
  return up === k ? big : sheet(24 * k, 24 * k, (q) => { q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, 24 * k, 24 * k); });
})());
/** 弱点1つ分の枠。el を渡さない場合は「？」を表示する */
const tile = (el) => (cache[`tile${el}`] ||= sheet(38, 38, (q) => {
  const tint = el ? ELEMENT[el].tint : '#76808a', f = q.createLinearGradient(0, 3, 0, 35); f.addColorStop(0, el ? '#2b323a' : '#23282e'); f.addColorStop(1, '#0c1014');
  const box = (color, x, y, w, h, a = 1) => { q.globalAlpha = a; q.fillStyle = color; q.fillRect(x, y, w, h); }, a = el ? .95 : .7;
  box('#05080b', 1, 0, 36, 38); box('#05080b', 0, 1, 38, 36); box(tint, 2, 1, 34, 36, a); box(tint, 1, 2, 36, 34, a); box(f, 3, 3, 32, 32); if (el) box(tint, 3, 3, 32, 32, .26);
  q.globalAlpha = el ? 1 : .8; q.drawImage(picture(el ? `s_${el}` : 's_unknown', 1.5), 1, 1); q.globalAlpha = 1;
}));

/** 敵 u の表示を描く。S は舞台、foot は画面の下端の座標、dt は前回の描画からの経過時間 */
export function drawHud(g, S, u, foot, now, dt) {
  const o = u.hud, live = u.hp > 0 && !u.hide && !u.gone; o.veil = clamp(o.veil + dt / (live ? 160 : -260)); if (!o.veil) return;
  /** t から ms の間に、1から0へ減る値 */
  const since = (t, ms) => clamp(1 - (S.R - (t ?? -1e5)) / ms);
  if (o.shown === null) o.shown = o.trail = o.hp = u.hp; if (u.hp !== o.hp) { if (u.hp < o.hp) o.hurt = S.R; o.hp = u.hp; }
  const near = !S.aimed || S.aimed === u, lit = S.aimed === u, { x, y, w } = hudBox(u, foot), left = x + SHIELD + 1, long = w - SHIELD - 1, jolt = S.quiet ? 0 : Math.sin(now / 14) * since(o.hurt, 160) * 1.2;
  g.save(); g.translate(quarter(jolt), 0); g.globalAlpha = o.veil * (near ? 1 : .6) * (1 - clamp((S.dim - .5) * 3) * .7);
  if (o.weak) { gauge(); o.weak.forEach(chip); } if (u.guardMax && (o.weak || u.broken || u.shield < u.guardMax)) guard(); g.restore();
  if (u.broken && live) { const r = Math.min(20, 6 + u.w * .12); for (let i = 0; i < 4; i++) { const a = now / 260 + i * Math.PI / 2; drawPic(g, 'dizzy', u.cx + Math.cos(a) * r, Math.max(S.top + 5, u.top - 4) + Math.sin(a) * r * .3); } }

  /** HPバー。減少した分は明るい帯で残し、少し遅れて縮める */
  function gauge() {
    o.shown += (u.hp - o.shown) * (1 - Math.exp(-dt / 45)); if (o.trail < o.shown) o.trail = o.shown; else if (!since(o.hurt, 380)) o.trail += (o.shown - o.trail) * (1 - Math.exp(-dt / 130));
    const px = left + .5, py = y + .5, part = (v) => (v > .4 ? Math.max(.5, quarter((long - 1) * clamp(v / u.max))) : 0), fill = (color, dx, dy, dw, dh) => { g.fillStyle = color; g.fillRect(dx, dy, dw, dh); };
    fill('#05080b', left - .25, y - .25, long + .5, BAR + 1.5); fill(u.broken ? '#ffd46a' : lit ? '#ffe9ae' : '#a8926a', left, y, long, BAR + 1); fill('#1c0d0e', px, py, long - 1, BAR); fill('#ffe7b0', px, py, part(o.trail), BAR);
    const [a, b, c] = u.hp <= u.max * .25 ? ['#ffb070', '#f0641e', '#8c2a0c'] : ['#ff9a86', '#dc3a30', '#7e1620'], n = part(o.shown); fill(b, px, py, n, BAR); fill(a, px, py, n, .75); fill(c, px, py + BAR - .75, n, .75);
  }
  /** 弱点。判明した際は裏返り、突いた際は弾む。選択中の行動の属性と一致する場合は、光って知らせる */
  function chip(el, i) {
    const know = o.known.has(el), found = since(o.found[el], 360), hit = since(o.struck[el], 240), keen = know && near && S.keen === el, row = o.weak.length * (TILE + GAP) - GAP, flip = found ? Math.abs(found - .5) * 2 : 1, k = 1 + hit * .32 + Math.sin(found * Math.PI) * .25;
    const cx = left + (u.big ? 0 : (long - row) / 2) + i * (TILE + GAP) + TILE / 2, cy = y + BAR + 2 + TILE / 2 - (keen && !S.quiet ? Math.abs(Math.sin(now / 230)) * 1.1 : 0), W = TILE * k * flip, T = TILE * k;
    if (keen) glow(g, cx, cy, 11, ELEMENT[el].tint, .55 + .25 * Math.sin(now / 160)); if (hit || found) glow(g, cx, cy, 15, '#fff0c0', Math.max(hit, found) * .9);
    g.drawImage(tile(know && found <= .5 ? el : ''), cx - W / 2, cy - T / 2, W, T); if (keen) { g.strokeStyle = '#fff6d8'; g.lineWidth = .5; g.strokeRect(cx - TILE / 2 + .25, cy - TILE / 2 + .25, TILE - .5, TILE - .5); }
  }
  /** シールド。残りが1の場合は脈打ち、ブレイク中は割れた盾に替わる */
  function guard() {
    const hit = since(u.chipped, 200), last = !u.broken && u.shield === 1, beat = Math.sin(now / 150), k = 1 + hit * .4 + (last ? .05 * beat : 0), cx = x + SHIELD / 2 - .25, cy = y + HIGH / 2 - .25;
    if (u.broken) glow(g, cx, cy, 15, '#ffb030', .6 + beat * .2); else if (last) glow(g, cx, cy, 13, '#ff7a4a', .4 + .3 * beat); if (hit) glow(g, cx, cy, 17, '#bcd8ff', hit);
    g.drawImage(picture(u.broken ? 's_crack' : 's_shield', 3), cx - 9 * k, cy - 9 * k, 18 * k, 18 * k); if (u.broken) return;
    const d = [...String(u.shield)].map((v) => digit(+v, last ? 'weak' : 'normal')), q = (d.length > 1 ? .82 : 1) * k; d.forEach((c, i) => g.drawImage(c, quarter(cx + (i - (d.length - 1) / 2) * STEP * q - c.width * q / 2), quarter(cy - .5 - c.height * q / 2), c.width * q, c.height * q));
  }
}
