// 連続技で使用する、太刀筋と衝撃の絵。1撃ごとに形が変わるように、弧、直線、渦、突き、打撃を描き分ける。書き方の規則は effects.js と同じ
import { RAMP, TAU, RAD, clamp, mix, ease, glow, line, dot } from './effects.js';
import { fbm, tones, paint, aimed } from './paint.js';

const wrap = (a, mid) => { while (a - mid > 180) a -= 360; while (a - mid < -180) a += 360; return a; };
/**
 * 大きな太刀筋。from から to（度）まで刃が走り、内側に筋の入った尾を引いて、端からちぎれて消える。
 * r は刃先までの半径、w は幅、flat は奥行き方向のつぶれ、turn は全体の傾き（度）
 */
export function fang(g, x, y, t, { r = 40, from = -100, to = 100, w = .55, flat = 1, turn = 0, ramp = RAMP.cut, seed = 0 }) {
  const dir = Math.sign(to - from), head = mix(from, to, ease.out3(clamp(t * 2.4))), tail = mix(from, to, ease.both(clamp(t * 1.35 - .25)) * .92), span = Math.abs(head - tail), gone = clamp(t * 1.9 - .9); if (span < 3 || gone >= 1) return;
  const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD), mid = (head + tail) / 2, R = r + 3, W = r * w, nib = Math.min(.62, 66 / span), hx = Math.cos(head * RAD) * (r - W * .2), hy = Math.sin(head * RAD) * (r - W * .2) * flat;
  glow(g, x, y, r * 1.35, ramp[2], .3 * (1 - gone)); if (t < .5) { glow(g, x + hx * c - hy * s, y + hx * s + hy * c, W * .9 + 6, ramp[1], .9 * (1 - t * 2)); }
  paint(g, x - R, y - R, R * 2, R * 2, tones(ramp, { steps: 9, fade: .34 }), (px, py) => {
    const i = px - R, j = py - R, u = i * c + j * s, v = (j * c - i * s) / flat, d2 = u * u + v * v; if (d2 > (r + 1.6) ** 2) return 0; const d = Math.sqrt(d2), a = wrap(Math.atan2(v, u) / RAD, mid), p = (a - tail) * dir / span; if (p < 0 || p > 1.02) return 0;
    const thick = W * Math.sin(Math.PI * Math.min(1, p * .62 + .02)) ** 1.15, e = (r - d) / Math.max(.6, thick); if (e > 1 || p > 1 - Math.max(0, e) ** .55 * nib) return 0; if (e < 0) return .5 * (1 + (r - d) / 1.6) * p;
    const n = fbm(d * .42 + seed, a * dir * .021 + seed * 3), edge = Math.min(1, 1.6 / thick), body = e < edge ? 1 : e < edge * 2.4 ? .62 : (.86 - e * .62) * (.42 + .95 * n) * (.45 + .6 * p);
    return body - Math.max(0, gone * 1.7 - n * .9) - Math.max(0, .34 - p) * (1.5 - n * 1.8);
  });
}
/** 細長い一閃。a は角度（度）、len は長さ。光が走り抜けた後、上下に裂けて消える */
export function rip(g, x, y, t, { a = 0, len = 120, w = 5, ramp = RAMP.cut, split = 3 }) {
  const h = ease.out3(clamp(t * 4)), k = clamp(t * 1.7 - .7), W = w + split + 5, A = a * RAD, o = split * ease.out(clamp(t * 2 - .5)), q0 = w * (1 - k) ** 1.4; if (k >= 1) return; glow(g, x, y, len * .5, ramp[2], .5 * (1 - k)); if (t < .3) glow(g, x + Math.cos(A) * (h - .5) * len, y + Math.sin(A) * (h - .5) * len, w * 5, ramp[0], .9);
  aimed(g, x, y, A, () => paint(g, -len / 2, -W, len, W * 2, tones(ramp, { steps: 8, fade: .44 }), (u, v) => { const p = u / len; if (p > h) return 0; const thin = Math.sin(Math.PI * p) ** 1.3, q = q0 * thin * (.8 + .4 * fbm(u * .09, 3)) + .2, d = Math.abs(Math.abs(v - W) - o * thin); if (d < q * .55) return 1; return .82 * (1 - (d - q * .55) / (q * 1.5 + 1.2)) * (.45 + .8 * fbm(u * .06 - t * 3, v * .6)) - k * .3; }));
}
/** 突きの光。a の向き（度）へ、先の尖った光が伸びる。芯の周囲に、輪が2つ開く */
export function pierce(g, x, y, t, { a = 180, len = 64, w = 6, ramp = RAMP.cut, rings = 2 }) {
  const h = ease.out3(clamp(t * 3.4)), k = clamp(t * 1.6 - .6), A = a * RAD, W = w * 2.4; if (k >= 1) return; glow(g, x, y, len * .5, ramp[2], .5 * (1 - k)); glow(g, x + Math.cos(A) * len * (h - .5), y + Math.sin(A) * len * (h - .5), w * 2.6, ramp[0], .9 * (1 - t));
  aimed(g, x, y, A, () => { paint(g, -len / 2, -W, len, W * 2, tones(ramp, { steps: 8, fade: .4 }), (u, v) => { const p = u / len; if (p > h || p < k * .9) return 0; const q = w * (p ** .7) * (1 - (p / h) ** 9) * (1 - k * .7) + .2, d = Math.abs(v - W); if (d < q * .4) return 1; return .8 * (1 - (d - q * .4) / (q * .8 + .8)) * (.35 + fbm(u * .08 - t * 9, v * .8 + 5)); });
    for (let i = 0; i < rings; i++) { const q = clamp(t * 2.2 - i * .22); if (q <= 0 || q >= 1) continue; const X = len * (.28 - i * .3), R = (w * 1.6 + i * 3) * ease.out(q) * 1.5; g.save(); g.translate(X, 0); g.scale(.34, 1); const al = g.globalAlpha; g.globalAlpha = al * (1 - q); g.strokeStyle = ramp[1]; g.lineWidth = 1.6 * (1 - q) + .5; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.globalAlpha = al; g.restore(); } });
}
/** 打撃の閃光。a の向きへ偏った、不ぞろいな棘が開く。墨の縁で形を引き締める */
export function clout(g, x, y, t, { r = 26, a = 180, n = 11, ramp = RAMP.bash, ink = '#1a1420', bias = .55, seed = 1 }) {
  const q = ease.out3(clamp(t * 3.6)), k = clamp(t * 1.8 - .5); if (k >= 1) return; const near = r * .8 * ease.in(clamp(t * 1.5 - .15)), al = g.globalAlpha; glow(g, x, y, r * 1.5, ramp[2], .55 * (1 - k)); if (t < .4) glow(g, x, y, r * .7, ramp[0], 1 - t * 2.5); g.globalAlpha = al * (1 - k * k);
  for (const [z, c, f] of [[1.1, ink, 1.5], [1, ramp[2], 1.1], [.84, ramp[1], .8], [.62, ramp[0], .5]]) { g.fillStyle = c; for (let i = 0; i < n; i++) { const m = ((i * 37 + seed * 17) % 11) / 11, b = (i / n) * TAU + (m - .5) * .34, R = r * (.55 + .6 * m) * (1 - bias + bias * (.5 + .5 * Math.cos(b - a * RAD)) * 1.5) * q * z, o = Math.max(0, near - (1 - z) * -4); if (R <= o + 1) continue; const c1 = Math.cos(b), s1 = Math.sin(b), M = o + (R - o) * .26, w = r * .115 * f * (1 - t * .5); g.beginPath(); g.moveTo(x + c1 * o, y + s1 * o); g.lineTo(x + c1 * M - s1 * w, y + s1 * M + c1 * w); g.lineTo(x + c1 * R, y + s1 * R); g.lineTo(x + c1 * M + s1 * w, y + s1 * M - c1 * w); g.fill(); } }
  if (t < .34) dot(g, x, y, r * .26 * (1 - t * 2), ramp[0]); g.globalAlpha = al;
}
/** 立ち上る螺旋。打ち上げや回転斬りの軌跡。h は高さ、r は太さ、n は巻き数 */
export function coil(g, x, y, t, { r = 22, h = 70, n = 2.2, w = 7, flat = .3, ramp = RAMP.cut, spin = 1, front = null }) {
  const head = ease.out(clamp(t * 1.7)), tail = ease.in(clamp(t * 1.5 - .5)); if (tail >= 1) return; const N = 44; glow(g, x, y - h * head * .5, h * .5, ramp[2], .3 * (1 - tail));
  for (const [m, c, o] of [[1, 2, .75], [.62, 1, .95], [.24, 0, 1]]) { const al = g.globalAlpha; g.globalAlpha = al * o; let P = null; for (let i = 0; i <= N; i++) { const p = mix(tail, head, i / N), a = spin * (p * n * TAU + t * 3), z = Math.sin(a), near = z > 0; const R = r * (1.1 - p * .45), X = x + Math.cos(a) * R, Y = y - p * h + z * R * flat; if (P && (front === null || front === near)) line(g, P[0], P[1], X, Y, Math.max(.4, w * m * Math.sin(Math.PI * i / N) ** .7 * (.55 + .45 * z)), ramp[c]); P = [X, Y]; } g.globalAlpha = al; }
}
/** 駆け抜けた跡。(x, y) から (x1, y1) まで、炎のように揺らぐ帯が残り、細くなって消える */
export function wake(g, x, y, t, { x1, y1, w = 9, ramp = RAMP.cut }) {
  const L = Math.hypot(x1 - x, y1 - y), h = ease.out3(clamp(t * 3)), k = ease.both(clamp(t * 1.5 - .5)), W = w * 1.3; if (L < 4 || k >= 1) return;
  aimed(g, x, y, Math.atan2(y1 - y, x1 - x), () => paint(g, 0, -W, L, W * 2, tones(ramp, { steps: 7, fade: .5, top: .92 }), (u, v) => { const p = u / L; if (p > h || p < k) return 0; const n = fbm(u * .06 - t * 5, v * .34 + 2), q = w * Math.sin(Math.PI * Math.min(1, p ** 1.5 * .93 + .03)) ** .75 * (1 - k * .8) * (.4 + .75 * n), d = Math.abs(v - W); return d < q ? (1 - d / q) ** .6 * (.55 + .5 * p) : 0; }));
}
/** 地面に走る裂け目の光。(x, y) から a の向き（度）へ、折れ曲がりながら伸びる */
export function scar(g, x, y, t, { a = 180, len = 90, w = 5, ramp = RAMP.bash, flat = .4, seed = 3 }) {
  const h = ease.out3(clamp(t * 2.6)), k = clamp(t * 1.4 - .4), N = 14, A = a * RAD, at = (i) => { const p = i / N, m = (((i * 57 + seed * 29) % 13) / 13 - .5) * 15 * (i && i < N ? 1 : 0) * (1 - p * .4); return [x + Math.cos(A) * len * p - Math.sin(A) * m, y + (Math.sin(A) * len * p + Math.cos(A) * m) * flat]; };
  for (const [m, c, o] of [[1.9, '#140c10', .8], [1, ramp[2], 1 - k], [.5, ramp[0], 1 - k * 1.4]]) { if (o <= 0) continue; const al = g.globalAlpha; g.globalAlpha = al * o * (1 - k * .8); for (let i = 0; i < N * h; i++) { const p = at(i), q = at(i + 1); line(g, ...p, ...q, Math.max(.4, w * m * (1 - i / N) ** .7), c); } g.globalAlpha = al; }
}
/** 画面の端から端へ流れる線。突進や急降下の速さを示す。a は流れる向き（度） */
export function hurry(g, x, y, t, { a = 180, n = 26, color = '#ffffff', r = 200, w = 1.6, clear = 26 }) {
  const A = a * RAD, c = Math.cos(A), s = Math.sin(A), al = g.globalAlpha; for (let i = 0; i < n; i++) { const o = ((i * 61) % n / n - .5) * r * 1.5, f = ((i * 37) % 17) / 17, p = ((t * 2.4 + f) % 1 - .5) * r * 2; if (Math.abs(o) < clear * (.6 + f)) continue; const L = 30 + f * 60; g.globalAlpha = al * Math.min(1, t * 8, (1 - t) * 4) * (.25 + f * .5); line(g, x + c * p - s * o, y + s * p + c * o, x + c * (p + L) - s * o, y + s * (p + L) + c * o, w * (.4 + f), color); } g.globalAlpha = al;
}
/** 闘気の大剣。(x, y) から (x1, y1) の向きへ、len の長さの光の刃が伸びる。wild は縁の揺らぎ */
export function saber(g, x, y, t, { x1, y1, len = 70, w = 8, ramp = RAMP.cut, wild = 1 }, s = 0) {
  const A = Math.atan2(y1 - y, x1 - x), h = ease.out3(clamp(t * 5)) * (1 - ease.in(clamp(t * 6 - 5))), W = w * 2.2, L = len * h; if (h < .05) return; glow(g, x + Math.cos(A) * L * .5, y + Math.sin(A) * L * .5, L * .55 + 6, ramp[2], .5 * h);
  aimed(g, x, y, A, () => paint(g, 0, -W, L, W * 2, tones(ramp, { steps: 9, fade: .34 }), (u, v) => { const p = u / L, d = Math.abs(v - W), n = fbm(u * .07 - s / 90, v * .3 + 4), q = w * Math.min(1, p * 9) * (1 - p ** 5) * (.82 + .1 * Math.sin(u * .2)) * h; if (d < q * .42) return 1; return .84 * (1 - (d - q * .42) / (q * .55 + wild * 3.4 * n)) * (.5 + .7 * n) + .08; }));
}
/** 燕の形の光。a の向き（度）へ飛ぶ。翼は弓なりに反り、尾は二つに分かれる */
export function martin(g, x, y, t, { size = 20, a = 180, ramp = RAMP.sky, flap = 0 }) {
  const c = Math.cos(a * RAD), s = Math.sin(a * RAD), al = g.globalAlpha, o = Math.min(1, t * 6, (1 - t) * 4), P = (u, v) => [x + (u * c - v * s) * size, y + (u * s + v * c) * size], f = 1 + .16 * Math.sin(flap); if (o <= 0) return; glow(g, x, y, size * 1.5, ramp[2], .55 * o); g.globalAlpha = al * o;
  for (const [z, k] of [[1.16, 3], [1, 2], [.72, 1], [.4, 0]]) { g.fillStyle = ramp[k]; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(...P(.62 * z, 0)); g.quadraticCurveTo(...P(.42 * z, d * .5 * f), ...P(-.42 * z, d * 1.25 * z * f)); g.quadraticCurveTo(...P(-.02, d * .46 * f), ...P(-.18, d * .1)); g.quadraticCurveTo(...P(-.6, d * .14), ...P(-1.12 * z, d * .42 * z)); g.quadraticCurveTo(...P(-.66, d * .06), ...P(-.36, 0)); g.closePath(); g.fill(); } } g.globalAlpha = al;
}
