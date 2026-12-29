// 戦闘の舞台の仕上げ。効果の光のにじみと、周囲への照り返し、領域ごとに空中を漂う粒子
import { W, noise } from './gfx.js';
import { glow, dot, quarter, TAU } from './effects.js';

const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); return { c, g }; };
/**
 * 効果を描く前後の画面を縮小して比較し、増えた光だけを取り出して、ぼかして重ねる。
 * mark で描く前の画面を控え、take で増えた光を集め、cast で画面へ重ねる
 */
export function makeGlare(view) {
  let h = 0, a, b, sum, L, inv, lit = false;
  const fit = () => { const n = Math.max(1, Math.round(view.height / 8)); if (n === h) return; h = n; const w = W / 2; [a, b, sum] = [0, 1, 2].map(() => make(w, h)); L = [2, 4, 8].map((q) => make(Math.ceil(w / q), Math.ceil(h / q))); inv = make(L[2].c.width, L[2].c.height); lit = false; }, copy = (s, from, op = 'copy') => { s.g.globalCompositeOperation = op; s.g.globalAlpha = 1; s.g.imageSmoothingEnabled = true; s.g.drawImage(from, 0, 0, s.c.width, s.c.height); };
  return {
    mark() { fit(); copy(a, view); },
    take() { copy(b, view); copy(a, b.c, 'difference'); copy(a, b.c, 'multiply'); copy(sum, a.c, lit ? 'lighter' : 'copy'); lit = true; },
    cast(g, top, rows, k = 1) {
      if (!lit) return; lit = false; let from = sum.c; for (const s of L) { copy(s, from); from = s.c; }
      inv.g.globalCompositeOperation = 'copy'; inv.g.fillStyle = '#ffffff'; inv.g.fillRect(0, 0, inv.c.width, inv.c.height); copy(inv, L[2].c, 'difference'); for (const s of L) copy(s, inv.c, 'multiply'); // すでに広く明るい場所は、重ねる光を弱めて白く飛ばないようにする
      const o = g.globalCompositeOperation, m = g.imageSmoothingEnabled, al = g.globalAlpha; g.imageSmoothingEnabled = true;
      g.globalCompositeOperation = 'color-dodge'; g.globalAlpha = .34 * k; g.drawImage(L[2].c, 0, top, W, rows); // 照り返し。もとの色を保ったまま明るくする
      g.globalCompositeOperation = 'screen'; for (const [i, q] of [[0, .20], [1, .24], [2, .34]]) { g.globalAlpha = q * k; g.drawImage(L[i].c, 0, top, W, rows); } g.globalCompositeOperation = o; g.globalAlpha = al; g.imageSmoothingEnabled = m;
    },
  };
}

/** 領域ごとの漂うもの。[種類, 数, 色1, 色2] */
const AIR = { 1: [['fly', 16, '#fff6b8', '#b8ff9c'], ['leaf', 6, '#8cc850', '#4c8a3c']], 2: [['rain', 34, '#c8f0f8', '#8ad0dc'], ['fly', 8, '#c8ffff', '#6ae8ff']], 3: [['leaf', 16, '#ff9c3c', '#d8482c'], ['fly', 10, '#ffd070', '#ff8a3c']], 4: [['fly', 20, '#dfe8ff', '#8ab8ff'], ['fall', 14, '#ffffff', '#b8c8ff']], 5: [['leaf', 14, '#ffe07a', '#f0a830'], ['fly', 16, '#fff3b0', '#ffc850']] };
/** 空中を漂うものを描く。near が true の場合は手前の少数だけ、false の場合は奥の残りを描く */
export function drift(g, area, now, top, foot, near) {
  const s = now / 1000, H = foot - top; for (const [kind, n, a, b] of AIR[area] || []) for (let i = 0; i < n; i++) {
    if ((i % 4 === 0) !== near) continue; const p = (k) => noise(i * 7 + k, n), wrap = (v, m) => ((v % m) + m) % m, c = i % 2 ? a : b, z = near ? 1.5 : .6 + p(1) * .5;
    if (kind === 'fly') { const x = wrap(p(2) * W + Math.sin(s * .31 + i) * 22 + s * (p(3) - .5) * 5, W), y = top + H * (.12 + p(4) * .82) + Math.sin(s * .7 + i * 2) * 8, k = Math.max(0, Math.sin(s * (.7 + p(5)) + i * 3)) ** .7; if (k > .05) { glow(g, x, y, 5 * z, c, .5 * k); dot(g, x, y, near ? 1 : .75, k > .5 ? a : c); } } else if (kind === 'rain') { const v = 190 + p(2) * 90, y = top + wrap(p(3) * H + s * v, H + 24) - 12, x = wrap(p(4) * W - s * 14, W), o = g.globalAlpha; g.globalAlpha = near ? .42 : .26; g.fillStyle = c; g.fillRect(quarter(x), quarter(y), near ? .75 : .5, 7 * z); g.globalAlpha = o; if (y > foot - 60 + p(5) * 50) { /* 地面に近い位置では、短いしぶきを添える */ dot(g, x - 1, y + 7, .5, a); dot(g, x + 1, y + 6.5, .5, a); } } else {
      const v = kind === 'leaf' ? 11 + p(2) * 9 : 6 + p(2) * 5, y = top + wrap(p(3) * H + s * v, H + 16) - 8, q = Math.sin(s * 1.3 + i * 2), x = wrap(p(4) * W - s * (kind === 'leaf' ? 7 : 2) + q * 9, W + 12) - 6; if (kind === 'fall') { dot(g, x, y, z, c); continue; }
      const t = Math.cos(s * 2.1 + i * 1.7), w = (Math.abs(t) * 2.2 + .6) * z; g.save(); g.translate(quarter(x), quarter(y)); g.rotate(q * .8 + i); g.fillStyle = t > 0 ? a : b; g.fillRect(-w, -.5 * z, w * 2, z); g.fillRect(-w * .55, -z, w * 1.1, z * 2); g.restore(); }
  }
}
