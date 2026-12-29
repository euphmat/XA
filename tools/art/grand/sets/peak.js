// 敵の足元から育つ山々と、火を噴く山。原点は、地面の中央
import { V, clamp, smin, smax, part, rod, ball, grain, chance, vein, D } from '../shape.js';
import { PEAK } from '../mats.js';

/** 山。x、z は頂の位置、h は高さ、w は裾の広さ。稜線を刻み、頂に雪を載せる */
function mount(list, id, x0, z0, h, w, seed, { snow = .62, hole = 0, hot = 0 } = {}) {
  if (h < 3) return; const ridge = (a, r) => Math.sin(a * 3 + seed) * .5 + Math.sin(a * 7 + seed * 2.3 + r * .06) * .28 + Math.sin(a * 13 + seed * 1.7 - r * .1) * .14;
  part(list, id, [x0, h * .4, z0], Math.hypot(h * .6, w) + 4, (x, y, z) => { const X = x - x0, Z = z - z0, r = Math.hypot(X, Z), a = Math.atan2(Z, X), k = clamp(y / h), R = w * ((1 - k) ** 1.22 * .92 + .03 + (hole ? .1 : 0)) * (1 + ridge(a, y) * .42 * (1 - k * .4)); let d = (r - R) * .62; d = Math.max(d, y - h, -y - 6); if (hole) d = smax(d, -(Math.hypot(X, Z) - w * .13 * hole - Math.max(0, y - h * .8) * .5) * .7 - Math.max(0, h * .7 - y), 1.5); return d * .8; }, (x, y, z) => {
    const X = x - x0, Z = z - z0, a = Math.atan2(Z, X), k = y / h, rr = ridge(a, y); if (hot) { const s = Math.sin(a * 5 + seed) * .5 + .5, run = hot * (.5 + s * .6); if (k > 1 - run && Math.abs(Math.sin(a * 5 + Math.sin(y * .12 + seed) * .7)) < .34 + k * .2) return k > .7 ? 'lava2' : 'lava'; if (hole && k > .86) return 'lava2'; }
    return !hole && k > snow + rr * .16 ? 'snow' : k < .2 + grain(x * .2, y * .2, z * .2) * .08 ? 'wood' : rr < -.12 ? 'rock2' : 'rock'; });
}
const range = (k, hot = 0) => (list) => { const u = (d) => { const q = clamp(k * 1.6 - d); return q * q * (3 - 2 * q); }; mount(list, 1, 4, -8, 112 * u(0), 62, 1.3, { hole: hot || k > 1 ? 1 : 0, hot }); mount(list, 2, -52, 2, 74 * u(.22), 46, 4.1); mount(list, 3, 56, 0, 66 * u(.34), 44, 6.7); mount(list, 4, -22, 18, 46 * u(.4), 28, 2.9, { snow: .8 }); mount(list, 5, 30, 20, 40 * u(.5), 26, 8.3, { snow: .82 }); mount(list, 6, -86, 12, 40 * u(.55), 24, 5.2, { snow: .8 }); mount(list, 7, 88, 12, 38 * u(.6), 24, 9.4, { snow: .8 }); return { top: [4, 116 * u(0), -8], box: [-124, -4, 124, 130] }; };
const F = {}; [.16, .34, .54, .76, 1].forEach((k, i) => { F[`grow${i}`] = range(k); }); [.25, .55, .9, 1.1].forEach((h, i) => { F[`burn${i}`] = range(1.01, h); });
export default { peak: { mats: PEAK, tilt: 13, light: [-.55, .62, .55], frames: F } };
