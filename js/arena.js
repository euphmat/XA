// 戦闘の舞台。人物、効果、数字を、時間を基準に描く（画面の更新ごとに1枚。毎秒60枚の画面では、毎秒60枚）。
// 動きが滑らかになるよう、基準の画素の4倍の細かさで描画する。
import { h } from './ui.js';
import { img, W, CROWN, drawChar, drawFoe, handOf, shade } from './gfx.js';
import { RAMP, ease, quarter, crackle, grain, drawPic, digit, word } from './effects.js';
import { derive } from './chars.js';
import { MODS, isGood } from './data.js';

const FINE = 4, MARGIN = 8;
const HX = [220, 236, 252, 268], HY = [82, 99, 116, 133];
const TRAIL = { swordsman: '#7fe0c4', guard: '#8fb0f0', mage: '#c79bf0', healer: '#a4f58c' };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches; // 揺れと閃光を抑える設定
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = (v) => (Array.isArray(v) ? rnd(v[0], v[1]) : v);

/** 1体分の表示の状態。x、y は定位置、dx は立ち位置のずれ（滑らかに追従）、ax、ay、alt は演出による移動と高さ */
class Unit {
  constructor(side, i, src, x, y, w, max) {
    Object.assign(this, { side, i, src, x, y, w, max, tall: side === 'a' ? 24 : w, float: false, dx: 0, ox: side === 'a' ? 46 : -46, ax: 0, ay: 0, alt: 0, sx: 1, sy: 1, lean: 0, turn: 0, flip: 1, wa: undefined, pose: null, flash: 0, flashTone: '#ffffff', shake: 0, gone: 0, hide: false, front: false, trail: false, ghosts: [], ail: {}, mods: {}, next: {}, count: 0, last: -1e9 });
  }
  /** 足元の中央 */
  get cx() { return this.x + this.ox + this.ax + this.w / 2; }
  get fy() { return this.y + this.ay; }
  /** 体の中央 */
  get my() { return this.fy - this.alt - this.tall * (this.side === 'a' ? .45 : .48); }
  get top() { return this.fy - this.alt - (this.side === 'f' ? this.tall : this.hp <= 0 ? 12 : this.low ? 18 : 24); }
}

const marks = (buff) => Object.fromEntries(Object.entries(buff).filter(([k]) => MODS[k]).map(([k, b]) => [k, isGood(k, b.v)]));
/**
 * 戦闘の舞台を作成する。縦の座標は、地平線が約70、最も手前の足元が約135。
 * rows は表示する行数、foot は下端の座標（基準の画素数）。上端の座標は foot - rows になり、負の範囲には樹冠を描く
 */
export function makeArena(P, B, spots, bg = img.bg_battle, { rows = 180, foot = 180 } = {}) {
  const view = h('canvas', { width: W * FINE, height: rows * FINE, class: 'arena', 'aria-hidden': 'true' }), g = view.getContext('2d', { alpha: false }), quiet = calm();
  // 背景。画面の揺れに備えて、周囲を MARGIN だけ広げる
  const back = h('canvas', { width: W + MARGIN * 2, height: CROWN + 180 + MARGIN * 2 }), b = back.getContext('2d'); { const n = CROWN + 180, M = MARGIN; b.drawImage(bg, 0, 0, 1, n, 0, M, M, n); b.drawImage(bg, W - 1, 0, 1, n, W + M, M, M, n); b.drawImage(back, 0, M, W + M * 2, 1, 0, 0, W + M * 2, M); b.drawImage(bg, M, M); b.drawImage(back, 0, n + M - 1, W + M * 2, 1, 0, n + M, W + M * 2, M); }

  const S = {
    B, view, T: 0, R: 0, last: 0, hold: 0, busy: 0, dim: 0, shakes: 0, flashes: [], waits: [], tweens: [], fx: [], grains: [], nums: [], ticks: [], top: foot - rows,
    A: P.map((c, i) => Object.assign(new Unit('a', i, c, HX[i], HY[i], 16, derive(c).hp), { hp: c.hp, tp: c.tp, ail: { ...c.ail } })),
    F: B.foes.map((f, i) => Object.assign(new Unit('f', i, f, spots[i][0], spots[i][1], f.e.size || 32, f.max), { hp: f.hp, float: !!f.e.float })),
  };
  /** 強化と弱体の表示を、戦闘の状態に合わせる。mods は { 種類: 有利なら true } */
  S.modify = () => { S.A.forEach((a, i) => { a.mods = marks(B.allies[i].buff); }); S.F.forEach((f, i) => { f.mods = marks(B.foes[i].buff); }); };
  /** 表示する行数を変更する */
  S.fit = (n) => { if (n === rows) return; rows = n; S.top = foot - n; view.height = n * FINE; };
  S.unit = (r) => (r.side === 'a' ? S.A : S.F)[r.i];

  /* ---- 時間 ---- */
  S.wait = (ms) => new Promise((r) => S.waits.push([S.T + ms, r]));
  /** 値を滑らかに変化させる。同じ項目の変化が進行中の場合は、置き換える */
  S.to = (o, to, ms, e = ease.out) => { S.tweens = S.tweens.filter((t) => t.o !== o || !(t.p in to)); for (const p in to) S.tweens.push({ o, p, a: o[p] ?? 0, b: to[p], ms, e, t: S.T }); return S.wait(ms); };
  /** 次の行動へ移る前に、少なくとも ms の間は待つ */
  S.keep = (ms) => { S.busy = Math.max(S.busy, S.T + ms); };
  S.settle = (early = 0) => S.wait(Math.max(0, S.busy - S.T - early));

  /* ---- 効果 ---- */
  /** 絵を ms の間表示する。at は座標、または追従する対象。o.under は人物の背後、o.delay は開始までの時間（負の値は、途中から表示する） */
  S.show = (draw, at, ms, o = {}) => { S.fx.push({ draw, at, ms, o, t: S.T + (o.delay || 0) }); };
  /** ms の間、毎フレーム処理する */
  S.during = (ms, fn) => { S.ticks.push({ fn, t: S.T, end: S.T + ms }); };
  S.grain = (p) => { if (S.grains.length < 420) S.grains.push({ kind: 'dot', vx: 0, vy: 0, gy: 0, drag: 0, size: 2, ms: 400, ramp: RAMP.cut, t: S.T, ...p }); };
  /** 粒を放射状に散らす。a は中心の角度、fan は広がり（度） */
  S.burst = (x, y, n, { a = 0, fan = 360, v = [30, 90], ms = [220, 460], size = [1, 2.5], r = 0, ...o } = {}) => { for (let i = 0; i < n; i++) { const q = (a + rnd(-fan / 2, fan / 2)) * Math.PI / 180, s = pick(v), d = pick(r); S.grain({ x: x + Math.cos(q) * d, y: y + Math.sin(q) * d, vx: Math.cos(q) * s, vy: Math.sin(q) * s, ms: pick(ms), size: pick(size), ...o }); } };
  S.dust = (x, y, n = 8, o) => S.burst(x, y, n, { a: -90, fan: 170, v: [8, 38], ms: [260, 520], size: [1.5, 3.5], ramp: RAMP.dust, kind: 'puff', drag: 3, under: true, ...o });
  S.shake = (n) => { if (!quiet) S.shakes = Math.max(S.shakes, n); };
  /** 命中の瞬間に、動きを一瞬止める */
  S.stop = (ms) => { S.hold = Math.max(S.hold, ms); };
  S.light = (color, a, ms) => { S.flashes.push({ color, a: quiet ? a * .3 : a, ms, t: S.R }); };

  /* ---- 数字と文字 ---- */
  /** 対象の頭上に、数字または文字を跳ね上げる。短い間隔で続く場合は、重ならない位置へずらす */
  S.num = (u, val, { tone = 'normal', rim = null, labels = [], big = false } = {}) => {
    u.count = S.T - u.last < 620 ? u.count + 1 : 0; u.last = S.T; const n = u.count;
    S.nums.push({ t: S.R, x: Math.max(18, Math.min(W - 18, u.cx + [0, 13, -13, 8, -8][n % 5])), y: Math.max(S.top + (S.top ? 40 : 26), u.my - 2 - Math.min(4, n) * 7), digits: typeof val === 'number' ? [...String(val)].map((d) => digit(+d, tone, rim)) : null, text: typeof val === 'string' ? word(val, tone) : null, fine: val.length > 2 ? .5 : .75, labels: labels.map(([t, k]) => word(t, k)), k: big ? 1.5 : 1, ms: 880 });
    S.keep(340);
  };
  function drawNum(n) {
    const s = S.R - n.t, u = s / n.ms, fade = u > .8 ? (1 - u) / .2 : 1; g.globalAlpha = Math.max(0, fade);
    const pop = n.k * (n.k > 1 ? 1 + .45 * Math.max(0, 1 - s / 110) : 1), hop = (d) => { const q = s - d; return q < 0 ? 5 : q < 260 ? -Math.sin(q / 260 * Math.PI) * 10 : q < 390 ? -Math.sin((q - 260) / 130 * Math.PI) * 3.5 : 0; };
    if (n.digits) { const step = 7 * pop, w = (n.digits.length - 1) * step; n.digits.forEach((c, i) => { if (s >= i * 24) g.drawImage(c, quarter(n.x - w / 2 + i * step - c.width * pop / 2), quarter(n.y + hop(i * 24) - c.height * pop / 2), c.width * pop, c.height * pop); }); } else if (n.text) g.drawImage(n.text, quarter(n.x - n.text.width * n.fine / 2), quarter(n.y + hop(0) * .7 - n.text.height * n.fine / 2), n.text.width * n.fine, n.text.height * n.fine);
    if (n.labels.length) { const w = n.labels.reduce((a, c) => a + c.width / 2 - 1, 0), top = n.y - 7 * n.k - 6 + Math.min(0, hop(12)); let x = n.x - w / 2; for (const c of n.labels) { g.drawImage(c, quarter(x), quarter(top - c.height / 4), c.width / 2, c.height / 2); x += c.width / 2 - 1; } }
    g.globalAlpha = 1;
  }

  /* ---- 人物 ---- */
  const poseOf = (u) => u.pose || (u.hp <= 0 ? 'down' : u.hp < u.max * .25 || u.ail.stun ? 'kneel' : 'idle');
  const frameOf = (u, p) => (p === 'run' ? (Math.floor(S.T / 72) % 2 ? 'run2' : 'run1') : p);
  /** 体の一部の位置。武器の先端は len に柄からの長さを渡す */
  S.hand = (u, len = 0) => { const p = handOf(u.src, frameOf(u, poseOf(u))) || [2, 14], a = (u.wa ?? 45) * Math.PI / 180; return [u.cx - 8 + p[0] + Math.sin(a) * len, u.fy - u.alt - 24 + p[1] - Math.cos(a) * len]; };
  function body(u, pose, tone, breath, wa) {
    if (u.side === 'a') { drawChar(g, u.src, pose, -8, 0, breath, { tone, angle: wa, bare: u.bare }); return; }
    drawFoe(g, u.src.id, -u.w / 2, 0, { tone, breath, gone: tone ? 0 : u.gone });
  }
  function place(x, y, u, lean = u.lean) { g.save(); g.translate(quarter(x), quarter(y)); if (u.turn) { g.translate(0, -u.tall * .45); g.rotate(u.turn * Math.PI / 180); g.translate(0, u.tall * .45); } g.transform(u.sx * u.flip, 0, lean * (u.side === 'a' ? 1 : -1), u.sy, 0, 0); }
  function drawUnit(u, now) {
    if (u.hide) return; const live = u.hp > 0, stun = u.ail.stun && live, base = poseOf(u), pose = frameOf(u, base), rest = !u.pose && live, k = now / 1000 + u.i * 1.7 + (u.side === 'f' ? .8 : 0);
    u.low = base === 'kneel'; const twitch = stun && !quiet && (now + u.i * 330) % 900 < 190 ? (Math.floor(now / 33) % 2 ? .75 : -.75) : 0, hover = u.float && !stun ? Math.sin(k * 2.6) * 1.75 + 1.75 : 0;
    const sway = u.ail.poison && live && rest ? Math.sin(k * 2.1) * .055 : 0, cheer = u.pose === 'win' && u.cheer ? Math.abs(Math.sin(k * 5)) * 3 : 0, x = u.cx + twitch + (u.shake ? Math.sin(now / 11) * u.shake : 0), y = u.fy - u.alt - hover - cheer, breath = (rest && base === 'idle' || u.side === 'f' && live) && !stun && !u.ail.freeze ? quarter((Math.sin(k * (u.side === 'f' ? 2.9 : 3.3)) + 1) / 2) : 0;
    for (const t of u.ghosts) { const a = 1 - (S.T - t.t) / 190; if (a <= 0) continue; g.globalAlpha = a * .42; place(t.x, t.y, u); body(u, t.pose, u.side === 'a' ? TRAIL[u.src.job] : u.trailTone || '#a4b2a8', 0, t.wa); g.restore(); } g.globalAlpha = 1;
    place(x, y, u, u.lean + sway); body(u, pose, null, breath, u.wa);
    const tint = (tone, a) => { if (a > 0) { g.globalAlpha = Math.min(1, a); body(u, pose, tone, breath, u.wa); g.globalAlpha = 1; } };
    if (!u.gone) { if (u.ail.poison && live) tint('#8a2fc0', .2 + .16 * Math.sin(k * 4)); if (u.ail.freeze && live) tint('#7cc4ff', .42 + .06 * Math.sin(k * 3)); if (u.ail.burn && live) tint('#ff6a28', .16 + .14 * Math.sin(k * 11)); if (stun) tint('#ffe04a', twitch ? .42 : .08); tint(u.flashTone, u.flash); }
    g.restore();
  }
  function shadow(u) { if (u.hide) return; const w = u.side === 'a' ? (poseOf(u) === 'down' ? 11 : 7) : Math.round(u.w * .42 * (1 - u.gone * .9)), s = Math.max(2, w * (1 - Math.min(.55, u.alt / 90))); if (u.gone < 1) shade(g, u.cx - (poseOf(u) === 'down' ? 6 : 0), u.fy + (u.float ? 4 : -1), s); }

  /* ---- 状態異常。継続中は、体の周囲と頭上に常に表示する ---- */
  const every = (u, key, ms, fn) => { if (S.R >= (u.next[key] || 0)) { u.next[key] = S.R + ms * rnd(.7, 1.3); fn(); } };
  function ailing(u) {
    if (u.hp <= 0 || u.hide || u.gone) return; const wide = u.side === 'a' ? 7 : u.w * .34, low = u.fy - u.alt;
    if (u.ail.poison) every(u, 'poison', u.w > 40 ? 110 : 210, () => S.grain({ kind: 'bubble', x: u.cx + rnd(-wide, wide), y: low - rnd(2, u.tall * .55), vx: rnd(-3, 3), vy: rnd(-20, -11), size: rnd(1, 2.6), ms: rnd(620, 1000), ramp: RAMP.poison, wave: 5 }));
    if (u.ail.burn) every(u, 'burn', u.w > 40 ? 60 : 95, () => S.grain({ x: u.cx + rnd(-wide, wide), y: low - rnd(0, u.tall * .6), vx: rnd(-5, 5), vy: rnd(-46, -22), size: rnd(1.5, 3.5), end: .5, ms: rnd(260, 520), ramp: RAMP.fire, wave: 7 }));
    if (u.ail.freeze) every(u, 'freeze', 170, () => S.grain({ kind: Math.random() < .3 ? 'puff' : 'plus', x: u.cx + rnd(-wide, wide), y: low - rnd(3, u.tall * .85), vx: rnd(-6, 6), vy: rnd(4, 16), size: rnd(1.5, 3), ms: rnd(420, 800), ramp: RAMP.ice }));
    if (u.mods.charge) every(u, 'charge', 80, () => S.grain({ x: u.cx + rnd(-9, 9), y: u.fy + rnd(-2, 3), vy: rnd(-60, -30), size: rnd(1, 2.5), ms: rnd(260, 480), ramp: RAMP.gold }));
    if (u.mods.enchant) every(u, 'enchant', 90, () => { const [x, y] = S.hand(u, rnd(3, 14)); S.grain({ x, y, vy: rnd(-34, -14), size: rnd(1.5, 3), end: .5, ms: rnd(180, 340), ramp: RAMP.fire }); });
    if (u.mods.haste || u.mods.evade) every(u, 'haste', 150, () => S.grain({ kind: 'streak', len: 6, x: u.cx + rnd(4, 11), y: low - rnd(2, 20), vx: rnd(30, 60), vy: rnd(-4, 4), size: .75, ms: rnd(160, 300), ramp: RAMP.jade }));
    if (u.ail.stun) every(u, 'stun', 130, () => S.grain({ kind: 'streak', len: 4, x: u.cx + rnd(-wide, wide), y: low - rnd(3, u.tall * .8), vx: rnd(-46, 46), vy: rnd(-46, 20), size: 1, ms: rnd(110, 200), ramp: RAMP.volt }));
  }
  /** 強化と弱体の印。味方は頭の右側、敵は頭上の状態異常の上に並べる */
  function drawMods(u, now) { const l = Object.keys(u.mods); if (!l.length || u.hp <= 0 || u.hide || u.gone) return; const foe = u.side === 'f', x = foe ? u.cx - (l.length - 1) * 4 : u.cx + 12, y = foe ? u.top - (Object.keys(u.ail).length ? 17 : 7) : u.top + 3; l.forEach((k, i) => drawPic(g, `${u.mods[k] ? 'up' : 'down'}_${k}`, x + i * 8, y + Math.sin(now / 300 + i * .8) * (u.mods[k] ? -.75 : .75))); }
  function drawAil(u, now) {
    if (u.hp <= 0 || u.hide || u.gone) return; const l = ['poison', 'burn', 'freeze', 'stun'].filter((a) => u.ail[a]); if (!l.length) return; const wide = u.side === 'a' ? 17 : u.w * .8;
    if (u.ail.stun) { const seed = Math.floor(now / 75) + u.i * 13; if ((now + u.i * 330) % 900 < 420) crackle(g, u.cx, u.my, wide, u.tall * .75, seed, RAMP.volt, u.w > 40 ? 4 : 2); }
    l.forEach((a, i) => { const x = u.cx + (i - (l.length - 1) / 2) * 11, y = u.top - 7 + Math.sin(now / 260 + i) * 1.5 + (u.side === 'f' ? u.w * .06 : 0); drawPic(g, a, x, y, a === 'stun' && now % 900 < 150 ? Math.sin(now / 20) * .22 : 0); });
  }

  /* ---- 1枚分の描画 ---- */
  S.frame = (now) => {
    const dt = Math.min(50, now - (S.last || now)), held = Math.min(S.hold, dt); S.last = now; S.hold -= held; S.R += dt; const step = dt - held * .94; S.T += step;
    for (const t of S.tweens) { const k = Math.min(1, (S.T - t.t) / t.ms); t.o[t.p] = t.a + (t.b - t.a) * t.e(k); t.end = k >= 1; } S.tweens = S.tweens.filter((t) => !t.end);
    const due = S.waits.filter((q) => q[0] <= S.T); S.waits = S.waits.filter((q) => q[0] > S.T); for (const q of due) q[1]();
    for (const t of S.ticks) if (S.T <= t.end) t.fn((S.T - t.t) / (t.end - t.t), step); S.ticks = S.ticks.filter((t) => S.T <= t.end);
    const units = [...S.F, ...S.A];
    for (const u of units) {
      u.ox += (u.dx - u.ox) * (1 - Math.exp(-dt / 55)); if (Math.abs(u.dx - u.ox) < .1) u.ox = u.dx; ailing(u);
      if (u.trail && S.T - (u.mark || 0) > 26) { u.mark = S.T; u.ghosts.push({ x: u.cx, y: u.fy - u.alt, pose: frameOf(u, poseOf(u)), wa: u.wa, t: S.T }); } u.ghosts = u.ghosts.filter((t) => S.T - t.t < 190);
    }
    for (const p of S.grains) { const s = step / 1000; p.vy += p.gy * s; const d = Math.exp(-p.drag * s); p.vx *= d; p.vy *= d; p.x += p.vx * s + (p.wave ? Math.sin((S.T - p.t) / 130 + p.ms) * p.wave * s : 0); p.y += p.vy * s; }
    S.grains = S.grains.filter((p) => S.T - p.t < p.ms); S.fx = S.fx.filter((e) => S.T - e.t < e.ms); S.nums = S.nums.filter((n) => S.R - n.t < n.ms); S.flashes = S.flashes.filter((f) => S.R - f.t < f.ms); S.shakes *= Math.exp(-dt / 75);

    const a = S.shakes > .2 ? S.shakes : 0, sx = quarter(Math.sin(now / 13) * a), sy = quarter(Math.cos(now / 17) * a * .8);
    g.setTransform(FINE, 0, 0, FINE, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.translate(sx, sy - S.top); g.drawImage(back, -MARGIN, -CROWN - MARGIN);
    if (S.dim > .01) { g.globalAlpha = S.dim; g.fillStyle = '#040a12'; g.fillRect(-MARGIN, S.top - MARGIN, W + 16, rows + 16); g.globalAlpha = 1; }
    const effect = (e) => { const s = S.T - e.t; if (s < 0) return; const [x, y] = e.at instanceof Unit ? [e.at.cx + (e.o.ox || 0), (e.o.foot ? e.at.fy : e.at.my) + (e.o.oy || 0)] : e.at; e.draw(g, x, y, s / e.ms, e.o, s); };
    for (const u of units) shadow(u);
    for (const e of S.fx) if (e.o.under) effect(e); for (const p of S.grains) if (p.under) grain(g, p, (S.T - p.t) / p.ms);
    units.sort((p, q) => (p.front ? 1 : 0) - (q.front ? 1 : 0) || p.fy - q.fy); for (const u of units) drawUnit(u, now);
    for (const p of S.grains) if (!p.under) grain(g, p, (S.T - p.t) / p.ms); for (const e of S.fx) if (!e.o.under) effect(e);
    for (const u of units) { drawAil(u, now); drawMods(u, now); }
    for (const f of S.flashes) { g.globalAlpha = f.a * (1 - (S.R - f.t) / f.ms); g.fillStyle = f.color; g.fillRect(-MARGIN, S.top - MARGIN, W + 16, rows + 16); } g.globalAlpha = 1;
    for (const n of S.nums) drawNum(n);
  };
  for (const [t, k] of [['弱点', 'weak'], ['耐性', 'resist'], ['会心', 'crit'], ['不屈', 'crit'], ['毒', 'poison'], ['麻痺', 'volt'], ['TP', 'heal'], ['治療', 'heal'], ['復帰', 'heal'], ['毒解除', 'heal'], ['麻痺解除', 'heal'], ['火傷', 'burn'], ['凍結', 'freeze'], ['火傷解除', 'heal'], ['凍結解除', 'heal'], ['回避', 'up'], ['再行動', 'up'], ['無効', 'up'], ['全能力上昇', 'up'], ...Object.values(MODS).flatMap((m) => [[m.up, 'up'], ...(m.down ? [[m.down, 'down']] : [])])]) word(t, k); // 戦闘中の遅れを防ぐため、使用する文字を先に作成する
  S.modify(); return S;
}
