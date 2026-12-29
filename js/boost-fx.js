// ブーストの演出。段階を選択している間の闘気（charge、drawAura、drawFront）と、行動の開始時に力を解き放つ動き（unleash）
import { RAMP, glow, pillar, quarter, rays, ring } from './effects.js';
import { fbm, lit, paint, tones } from './paint.js';
import { snd, rnd } from './motion.js';

/** 段階ごとの色。金、朱、紅の順に強まる。ramp は明るい色から暗い色、halo は周囲の光 */
const TONE = [null,
  { ramp: ['#fffbe4', '#ffe08a', '#e8a030', '#7a4410'], halo: '#ffcf6a' },
  { ramp: ['#ffedcc', '#ff9c44', '#ea4a12', '#7c1a0a'], halo: '#ff7426' },
  { ramp: ['#ffffff', '#ffc4a8', '#ff3a48', '#8a0a3c'], halo: '#ff3c50' }];
/** 選択中の背景の暗さ、浮き上がる高さ */
const DIM = [0, .16, .27, .4], LIFT = [0, 0, 0, 3];
const POSE = [null, 'ready', 'ready', 'rise'];
/** 闘気の高さ。少し浮く間は地面に残し、高く跳んだ時は体に追従する */
const up = (alt, f) => Math.max(alt * f, alt - 9);
/** 闘気の強さ（0〜3）を、段階に向けて滑らかに変える。描画の前に、毎フレーム呼び出す */
export function warm(u, dt) { const to = u.hp > 0 && !u.hide ? u.boost : 0; if (to) u.tier = to; u.heat = (u.heat || 0) + (to - (u.heat || 0)) * (1 - Math.exp(-dt / (to ? 60 : 110))); if (!to && u.heat < .03) u.heat = 0; }

/** 周囲を回る菱形。消費するBPの数だけ並べ、奥にある間は体の後ろに描く */
function gems(g, u, now, near) {
  const n = u.tier, r = 12 + n * 1.5, tone = TONE[n], k = Math.min(1, u.heat);
  for (let i = 0; i < n; i++) {
    const a = now / 420 + i * Math.PI * 2 / n, s = Math.sin(a); if ((s > 0) !== near) continue; const x = quarter(u.cx + Math.cos(a) * r), y = quarter(u.fy - 6 - up(u.alt, .5) + s * r * .3), h = (2.6 + s * .5) * k;
    lit(g, () => glow(g, x, y, 6, tone.halo, .8 * k)); for (const [m, c] of [[1.35, '#2a0c08'], [1, tone.ramp[1]], [.5, '#ffffff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - h * m * 1.35); g.lineTo(x + h * m, y); g.lineTo(x, y + h * m * 1.35); g.lineTo(x - h * m, y); g.fill(); }
  }
}
/** 炎の形の闘気。縁が明るく、内側は透ける。front は、体の手前で裾だけを薄く重ねる */
function plume(g, u, now, front) {
  const { heat } = u, k = Math.min(1, heat), high = 30 + heat * 8, tall = front ? 13 + heat * 2 : high, half = 10 + heat * 2.4, { ramp } = TONE[u.tier], t = now / 1000, seed = u.i * 3.7;
  lit(g, () => paint(g, u.cx - half, u.fy + 4 - up(u.alt, .4) - tall, half * 2, tall, tones(ramp, { steps: 7, fade: .42, top: front ? .5 : .8 }), (X, Y) => {
    const x = Math.abs(X - half) / half, y = (tall - Y) / high, big = fbm(X / 9 + seed, y * high / 17 + t * 1.9), fine = fbm(X / 4 + seed + 9, y * high / 8 + t * 3.4), base = Math.min(1, y * high / 7);
    const wide = Math.sqrt(1 - (1 - base) ** 2) * (.96 - y * .2), d = wide * (.42 + .95 * big) - x - Math.max(0, y - .42) * 1.25 * (1.35 - big) - Math.max(0, y - .78) * 3.4; if (d <= 0) return 0;
    const v = (d < .13 ? d / .13 : Math.max(.3, 1 - (d - .13) * 1.9)) * (.62 + .6 * fine) * (1 - y * .35) * k; return Math.min(1, front ? v * (1 - Math.min(1, y * high / tall)) * 1.1 : v);
  }));
}
/** 体の後ろの闘気。地面を照らす光、炎、奥側の菱形 */
export function drawAura(g, u, now) {
  if (!(u.heat > .02)) return; const { heat } = u, tone = TONE[u.tier], beat = 1 + .07 * Math.sin(now / 95);
  g.save(); g.translate(u.cx, u.fy); g.scale(1, .34); lit(g, () => glow(g, 0, 0, (17 + heat * 6) * beat, tone.halo, .22 + heat * .1)); g.restore();
  lit(g, () => glow(g, u.cx, u.my - 2, (17 + heat * 6) * beat, tone.halo, .1 + heat * .06)); plume(g, u, now, false); gems(g, u, now, false);
}
/** 体の手前の闘気。足元の炎と、手前側の菱形 */
export function drawFront(g, u, now) { if (!(u.heat > .02)) return; plume(g, u, now, true); gems(g, u, now, true); }
/** 立ち上る光の筋。1粒分を返す */
export const spark = (u) => ({ kind: 'streak', len: 5 + u.tier * 2.5, x: u.cx + (Math.random() < .5 ? -1 : 1) * rnd(6, 11 + u.tier), y: u.fy - rnd(4, 16), vy: rnd(-74, -38) - u.tier * 16, size: rnd(.6, 1.1), ms: rnd(240, 440), ramp: TONE[u.tier].ramp.slice(1).concat('#3a0a10') });

/** 選択中の段階を n に替える。上げた場合は力が集まり、0に戻した場合は闘気が消える */
export function charge(S, u, n) {
  const was = u.boost; if (n === was) return; u.boost = n; S.to(S, { dim: DIM[n] }, n ? 170 : 220); S.to(u, { alt: LIFT[n] }, 160); if (n || Object.values(POSE).includes(u.pose)) u.pose = POSE[n]; if (n < was) return;
  const { ramp, halo } = TONE[n], from = 24 + n * 5;
  for (let i = 0; i < 7 + n * 5; i++) { const a = rnd(0, Math.PI * 2), ms = rnd(150, 260); S.grain({ kind: 'streak', len: 6, x: u.cx + Math.cos(a) * from, y: u.my + Math.sin(a) * from * .8, vx: -Math.cos(a) * from * 900 / ms, vy: -Math.sin(a) * from * 720 / ms, size: rnd(1, 1.7), ms, ramp }); }
  for (let i = 0; i < n; i++) S.show(ring, u, 340, { r: 17 + i * 8, flat: .34, foot: true, under: true, w: 2.5, ramp, delay: 70 + i * 55 });
  S.show(pillar, u, 300, { foot: true, under: true, w: 6 + n * 3.5, ramp, delay: 50 }); S.burst(u.cx, u.fy - 1, 4 + n * 5, { a: -90, fan: 60 + n * 20, v: [50, 100 + n * 35], kind: 'streak', len: 6, ramp }); u.flashTone = ramp[1]; u.flash = .55 + n * .12; S.to(u, { flash: 0 }, 240);
  if (n > 2) { S.show(rays, u, 300, { r: 34, ramp: ramp.slice(1), under: true, delay: 50 }); S.shake(1.7); S.light(halo, .16, 200); }
}

/** 行動の開始時。溜めた力を解き放つ。3段階の場合は、画面全体を揺らす衝撃が加わる */
export async function unleash(S, u, n) {
  const peak = n > 2, { ramp, halo } = TONE[n]; u.boost = u.tier = n; u.heat = Math.max(u.heat || 0, n * .8); u.pose = POSE[n]; snd(peak ? 'boostmax' : 'boostgo', u, peak ? {} : { rate: .92 + n * .08 });
  if (peak) { S.to(S, { dim: .5 }, 90); S.to(u, { alt: 6 }, 130); await S.wait(130); } else S.to(S, { dim: DIM[n] }, 60);
  u.pose = 'rise'; S.num(u, peak ? 'MAXブースト' : `ブースト${n}`, { tone: peak ? 'weak' : 'up', icon: 'bp', lift: 15 }); u.flashTone = peak ? '#ffffff' : ramp[1]; u.flash = .8; S.to(u, { flash: 0 }, 190);
  for (let i = 0; i < n + 1; i++) S.show(ring, u, 360 + i * 40, { r: 22 + i * (peak ? 17 : 11), flat: .34, foot: true, under: true, w: 3 + (peak ? 1.5 : 0), ramp, delay: i * 50 });
  S.show(pillar, u, peak ? 560 : 420, { foot: true, under: true, w: 9 + n * 5, ramp }); S.burst(u.cx, u.fy, 9 + n * 9, { a: -90, fan: 90, v: [70, 150 + n * 45], kind: 'streak', len: 8, ramp }); S.dust(u.cx, u.fy, 4 + n * 3, { v: [20, 40 + n * 20] });
  if (peak) { S.show(rays, u, 460, { r: 62, ramp, under: true }); S.show(ring, u, 420, { r: 58, w: 4, ramp: RAMP.gold, under: true }); S.shake(4); S.light('#fff2d8', .3, 150); S.light(halo, .13, 420); S.stop(60); }
  await S.wait([0, 230, 270, 330][n]); S.to(S, { dim: 0 }, 240); S.to(u, { alt: 0 }, 110); await S.wait(peak ? 120 : 80); if (u.pose === 'rise') u.pose = null;
}
