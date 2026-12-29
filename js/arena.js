// 戦闘の舞台。人物、効果、数字を、時間を基準に描く（画面の更新ごとに1枚。毎秒60枚の画面では、毎秒60枚）。
// 動きが滑らかになるよう、基準の画素の4倍の細かさで描画する。
import { h } from './ui.js';
import { img, W, CROWN, DOT, drawChar, drawFoe, foeBox, handOf, angleOf, shade } from './gfx.js';
import { RAMP, ease, quarter, crackle, grain, drawPic, digit, word } from './effects.js';
import { isFront } from './rules.js';
import { stageOf } from './buffs.js';
import { derive } from './chars.js';
import { MODS, AILS, isGood } from './data.js';
import { AIL_GRAIN } from './elem-fx.js';
import { makeGlare, drift } from './glare.js';
import { SPIRITS } from './spirits.js';
import { drawTrap } from './trap-art.js';
import { newHud, weaksOf, hudBox, drawHud } from './foe-hud.js';
import { drawAura, drawFront, spark, warm } from './boost-fx.js';

const FINE = 4, MARGIN = 8;
/** 味方の定位置。枠の番号ごとの、体の左端と足元。前衛（0〜3）が左、後衛（4〜7）が右に並ぶ */
const SEAT = [...[211, 226, 241, 256], ...[243, 258, 273, 288]].map((x, i) => [x, [82, 99, 116, 133][i % 4]]);
const TRAIL = { swordsman: '#7fe0c4', guard: '#8fb0f0', mage: '#c79bf0', healer: '#a4f58c', archer: '#f0d880', summoner: '#d8a8ff', dual: '#ff9cb4', reaper: '#b088e8' };
/** 召喚獣の足元の位置。前側から順に使用する。大型の召喚獣は、味方の後ろに立つ */
const CAMP = [[190, 111], [212, 141], [184, 86], [196, 146]], REAR = [[262, 86], [206, 88]];
/** 罠を置く位置。種類ごとに決まっている */
export const LAIR = { snare: [178, 122], venomtrap: [166, 100], blastrap: [172, 140], arrowgarden: [192, 110] };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches; // 揺れと閃光を抑える設定
const rnd = (a, b) => a + (b - a) * Math.random();
const pick = (v) => (Array.isArray(v) ? rnd(v[0], v[1]) : v);

/** 1体分の表示の状態。x、y は定位置（体の左端と足元）、w と tall は体の幅と高さ、size は絵の枠の一辺、dx は立ち位置のずれ（滑らかに追従）、ax、ay、alt は演出による移動と高さ */
class Unit {
  constructor(side, i, src, x, y, w, max, size = w, tall = 24) {
    Object.assign(this, { side, i, src, x, y, w, max, size, tall, float: false, dx: 0, ox: { a: 46, f: -46 }[side] || 0, ax: 0, ay: 0, alt: 0, sx: 1, sy: 1, lean: 0, turn: 0, flip: 1, wa: undefined, pose: null, flash: 0, flashTone: '#ffffff', shake: 0, gone: 0, hide: false, front: false, trail: false, ghosts: [], ail: {}, mods: {}, stage: {}, next: {}, count: 0, last: -1e9, boost: 0, tier: 0, heat: 0, broken: false });
  }
  /** 足元の中央 */
  get cx() { return this.x + this.ox + this.ax + this.w / 2; }
  get fy() { return this.y + this.ay; }
  /** 体の中央 */
  get my() { return this.fy - this.alt - this.tall * (this.side === 'a' ? .45 : .48); }
  /** 強敵（FOE）以上か。huge は階層の主 */
  get big() { return this.side === 'f' && (!!this.src.e.boss || this.size > 84); }
  get huge() { return this.side === 'f' && (!!this.src.e.lord || this.size > 130); }
  get top() { return this.fy - this.alt - (this.side !== 'a' ? this.tall : this.hp <= 0 ? 12 : this.low ? 19 : 25); }
}

const stages = (buff) => Object.fromEntries(Object.entries(buff).map(([k, b]) => [k, stageOf(b)]));
const marks = (buff) => Object.fromEntries(Object.entries(buff).filter(([k]) => MODS[k]).map(([k, b]) => [k, isGood(k, b.v)]));
/**
 * 戦闘の舞台を作成する。spots は、敵ごとの [足元の中央の x, y]。縦の座標は、地平線が約70、最も手前の足元が約135。
 * rows は表示する行数、foot は下端の座標（基準の画素数）。上端の座標は foot - rows になり、負の範囲には樹冠を描く
 * known(敵, 属性) は、相性が判明しているかを返す。渡さない場合は、弱点とHPを表示しない
 */
export function makeArena(P, B, spots, bg = img.back.battle_1, { rows = 180, foot = 180, area = 0, known = null } = {}) {
  const view = h('canvas', { width: W * FINE, height: rows * FINE, class: 'arena', 'aria-hidden': 'true' }), g = view.getContext('2d', { alpha: false }), quiet = calm(), glare = makeGlare(view);
  // 背景。画面の揺れに備えて、周囲を MARGIN だけ広げる
  const back = h('canvas', { width: W + MARGIN * 2, height: CROWN + 180 + MARGIN * 2 }), b = back.getContext('2d'); back.width *= DOT; back.height *= DOT; b.imageSmoothingEnabled = false; b.scale(DOT, DOT); { const n = CROWN + 180, M = MARGIN; const f = bg.width / W, w = W + M * 2, B_ = back; b.drawImage(bg, 0, 0, 1, bg.height, 0, M, M, n); b.drawImage(bg, bg.width - 1, 0, 1, bg.height, W + M, M, M, n); b.drawImage(bg, 0, 0, W * f, n * f, M, M, W, n); b.drawImage(B_, 0, M * DOT, w * DOT, 1, 0, 0, w, M); b.drawImage(B_, 0, (n + M) * DOT - 1, w * DOT, 1, 0, n + M, w, M); }

  const learned = (f) => weaksOf(f.e).filter((el) => known(f, el));
  const figure = (i, f, [x, y]) => { const size = f.e.size || 48, { w, h: tall } = foeBox[f.id] || { w: size * .8, h: size * .8 }; return new Unit('f', i, f, x - w / 2, y, w, f.max, size, tall); };
  const S = {
    B, view, T: 0, R: 0, last: 0, hold: 0, busy: 0, dim: 0, shakes: 0, punch: 0, cam: { z: 1, x: 160, y: 110 }, Z: [], traps: [], flashes: [], waits: [], tweens: [], fx: [], grains: [], nums: [], ticks: [], top: foot - rows, quiet, // quiet は、揺れと閃光を抑える設定
    A: B.allies.map(({ slot, bp }, i) => Object.assign(new Unit('a', i, P[i], ...SEAT[slot], 16, derive(P[i]).hp), { slot, bp, hp: P[i].hp, tp: P[i].tp, ail: { ...P[i].ail } })),
    F: B.foes.map((f, i) => Object.assign(figure(i, f, spots[i]), { hp: f.hp, float: !!f.e.float, shield: f.shield, guardMax: f.guardMax, broken: f.broken > 0, hud: known ? newHud(weaksOf(f.e), learned(f)) : newHud() })),
  };
  /** 強化と弱体の表示を、戦闘の状態に合わせる。mods は { 種類: 有利なら true } */
  S.modify = () => { S.A.forEach((a, i) => { a.mods = marks(B.allies[i].buff); a.stage = stages(B.allies[i].buff); }); S.F.forEach((f, i) => { f.mods = marks(B.foes[i].buff); f.stage = stages(B.foes[i].buff); }); };
  /** 敵 u に属性 el が命中した瞬間の、弱点の表示。同じ種類の敵は、同時に判明する */
  S.strike = (u, el) => { if (!u.hud?.weak?.includes(el)) return; u.hud.struck[el] = S.R; for (const f of S.F) if (f.src.id === u.src.id) unveil(f.hud, el); };
  const unveil = (o, el) => { if (o.weak.includes(el) && !o.known.has(el)) { o.known.add(el); o.found[el] = S.R; } };
  /** 弱点の表示を、戦闘の状態に合わせる。姿の変化で弱点が替わった場合と、討伐で相性が判明した場合に更新する */
  S.survey = () => { if (known) S.F.forEach((f, i) => { f.hud.weak = weaksOf(B.foes[i].e); for (const el of learned(B.foes[i])) unveil(f.hud, el); }); };
  /** 味方 u を、枠 slot の定位置へ移す。ms が0の場合は、直ちに移す */
  S.seat = (u, slot, ms = 230) => { u.slot = slot; const [x, y] = SEAT[slot]; if (!ms) return Object.assign(u, { x, y }); u.pose = 'run'; u.trail = isFront(slot); return S.to(u, { x, y }, ms, ease.both).then(() => { u.trail = false; if (u.pose === 'run') u.pose = null; }); };
  /** 前衛の味方 */
  S.front = () => S.A.filter((a) => isFront(a.slot));
  /** 敵の足元の表示の範囲 */
  S.badge = (u) => hudBox(u, foot);
  /** 表示する行数と、下端の座標を変更する */
  S.fit = (n, low = foot) => { if (n === rows && low === foot) return; rows = n; foot = low; S.top = low - n; view.height = n * FINE; };
  S.unit = (r) => (r.side === 'a' ? S.A : r.side === 's' ? S.Z : S.F)[r.i];
  /** 召喚獣を舞台に加える。src は battle.js の召喚獣。show が false の場合は、演出の側で hide を解除するまで表示しない */
  S.enlist = (src, show = true) => {
    const { size = 48, float } = SPIRITS[src.id], { w, h: tall } = foeBox[src.id] || { w: size * .8, h: size * .8 }, big = size > 100, place = (big ? REAR : CAMP)[src.i % (big ? 2 : 4)], z = Object.assign(new Unit('s', src.i, { id: src.id, name: src.name }, place[0] - w / 2, place[1], w, src.max, size, tall), { hp: src.hp, float: !!float, flip: -1, hide: !show, trailTone: SPIRITS[src.id].tint });
    return (S.Z[src.i] = z);
  };
  /** 召喚獣が光の粒となって去る */
  S.dismiss = (z) => { if (!z || z.hide || z.leaving) return; z.leaving = true; z.hp = 0; S.to(z, { gone: 1.06, alt: 8 }, 480, ease.line).then(() => { z.hide = true; if (S.Z[z.i] === z) S.Z[z.i] = null; }); S.during(420, () => { if (Math.random() < .8) S.grain({ x: z.cx + rnd(-.4, .4) * z.w, y: z.fy - rnd(0, z.tall), vy: rnd(-50, -16), size: rnd(1, 2.5), ms: rnd(320, 640), ramp: RAMP.jade }); }); };
  /** 召喚獣と罠の表示を、戦闘の状態に合わせる */
  S.gather = () => { for (const z of S.Z) if (z && !B.spirits.some((s) => s.i === z.i && s.id === z.src.id)) S.dismiss(z); for (const s of B.spirits) (S.Z[s.i]?.src.id === s.id && !S.Z[s.i].leaving ? S.Z[s.i] : S.enlist(s)).hp = s.hp; S.traps = S.traps.filter((t) => B.traps.some((b) => b.id === t.id)); for (const { id } of B.traps) S.lay(id); };
  /** 罠を地面に置く。すでにある場合は、何もしない */
  S.lay = (id) => { if (S.traps.some((t) => t.id === id)) return; const [x, y] = LAIR[id] || [178, 118]; S.traps.push({ id, x, y, t: S.T }); };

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
  S.shake = (n) => { if (quiet) return; S.shakes = Math.max(S.shakes, n); if (n > 2.5) S.punch = Math.max(S.punch, Math.min(.045, n * .007)); }; // 強い衝撃では、画面をわずかに拡大する
  /** 画面を (x, y) へ寄せる。z は倍率で、1に戻すと全体の表示になる。行動の終わりには、自動的に元へ戻る */
  S.near = (x, y, z = 1.18, ms = 180, e = ease.out) => { if (quiet) return S.wait(0); if (S.cam.z < 1.005) Object.assign(S.cam, { x, y }); return S.to(S.cam, { x, y, z }, ms, e); };
  /** 命中の瞬間に、動きを一瞬止める */
  S.stop = (ms) => { S.hold = Math.max(S.hold, ms); };
  S.light = (color, a, ms) => { S.flashes.push({ color, a: quiet ? a * .3 : a, ms, t: S.R }); };

  /* ---- 数字と文字 ---- */
  /** 対象の頭上に、数字または文字を跳ね上げる。短い間隔で続く場合は、重ならない位置へずらす */
  S.num = (u, val, { tone = 'normal', rim = null, labels = [], big = false, dx = 0, lift = 0, below = false } = {}) => {
    if (below) { u.under = S.T - (u.lastUnder ?? -9e3) < 620 ? u.under + 1 : 0; u.lastUnder = S.T; S.nums.push({ t: S.R, x: Math.max(18, Math.min(W - 18, u.cx)), y: Math.min(u.fy - 7, u.my + 13) - u.under % 3 * 9, digits: null, text: word(val, tone), fine: .5, labels: [], k: 1, ms: 880 }); return; } // ダメージの数字と重ならないように、足元の近くに表示する
    u.count = S.T - u.last < 620 ? u.count + 1 : 0; u.last = S.T; const n = u.count;
    S.nums.push({ t: S.R, x: Math.max(18, Math.min(W - 18, u.cx + dx + [0, 13, -13, 8, -8][n % 5])), y: Math.max(S.top + (S.top ? 40 : 26), u.my - 2 - lift - Math.min(4, n) * 7), digits: typeof val === 'number' ? [...String(val)].map((d) => digit(+d, tone, rim)) : null, text: typeof val === 'string' ? word(val, tone) : null, fine: val.length > 2 ? .5 : .75, labels: labels.map(([t, k]) => word(t, k)), k: big ? 1.5 : 1, ms: 880 });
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
  /** 体の一部の位置。武器の先端は len に柄からの長さを渡す */
  S.hand = (u, len = 0, i = 0) => { const pose = poseOf(u), p = handOf(u.src, pose, i, S.T) || [-6, -10], a = (angleOf(pose, u.wa) ?? 45) * Math.PI / 180; return [u.cx + p[0] + Math.sin(a) * len, u.fy - u.alt + p[1] - Math.cos(a) * len]; };
  function body(u, pose, tone, t, wa) {
    if (u.side === 'a') drawChar(g, u.src, pose, 0, 0, { tone, t, angle: wa, angle2: u.wa2, bare: u.bare }); else drawFoe(g, u.src.id, -u.size / 2, 0, { tone, t, pose, gone: tone ? 0 : u.gone });
  }
  /** 敵の姿勢。行動中は溜めから始まり、前へ踏み込むか、攻撃が命中すると、攻撃の姿勢へ移る */
  function act(u, dt) { const v = (u.ax - (u.was || 0)) / dt * (u.side === 's' ? -1 : 1); u.was = u.ax; if (u.pose === 'wind' && (v > .11 || u.lean > .07)) u.pose = 'hit'; }
  function place(x, y, u, lean = u.lean) { g.save(); g.translate(quarter(x), quarter(y)); if (u.turn) { g.translate(0, -u.tall * .45); g.rotate(u.turn * Math.PI / 180); g.translate(0, u.tall * .45); } g.transform(u.sx * u.flip, 0, lean * (u.side === 'f' ? -1 : 1), u.sy, 0, 0); }
  function drawUnit(u, now) {
    if (u.hide) return; const live = u.hp > 0, stun = u.ail.stun && live, base = poseOf(u), pose = u.side === 'a' ? base : u.pose || (u.broken && live ? 'hurt' : null), rest = !u.pose && live, still = stun || u.ail.freeze || !live || u.broken && !u.pose, t = still ? 0 : now + u.i * 410, k = now / 1000 + u.i * 1.7 + (u.side === 'f' ? .8 : 0);
    u.low = base === 'kneel'; const twitch = stun && !quiet && (now + u.i * 330) % 900 < 190 ? (Math.floor(now / 33) % 2 ? .75 : -.75) : 0, hover = u.float && !stun ? Math.sin(k * 2.6) * 1.75 + 1.75 : 0;
    const sway = u.ail.poison && live && rest ? Math.sin(k * 2.1) * .055 : 0, cheer = u.pose === 'win' && u.cheer ? Math.abs(Math.sin(k * 5)) * 3 : 0, x = u.cx + twitch + (u.shake ? Math.sin(now / 11) * u.shake : 0), y = u.fy - u.alt - hover - cheer;
    drawAura(g, u, now);
    for (const t of u.ghosts) { const a = 1 - (S.T - t.t) / 190; if (a <= 0) continue; g.globalAlpha = a * .42; place(t.x, t.y, u); body(u, t.pose, u.side === 'a' ? TRAIL[u.src.job] || '#c8dcd0' : u.trailTone || '#a4b2a8', t.at, t.wa); g.restore(); } g.globalAlpha = 1;
    place(x, y, u, u.lean + sway); body(u, pose, null, t, u.wa);
    const tint = (tone, a) => { if (a > 0) { g.globalAlpha = Math.min(1, a); body(u, pose, tone, t, u.wa); g.globalAlpha = 1; } };
    if (!u.gone) { if (live) for (const n in u.ail) { const [tone, base, amp, speed] = AILS[n].tint; tint(tone, n === 'stun' && twitch ? .42 : base + amp * Math.sin(k * speed)); } if (live && u.broken) tint('#1c1238', .42 + .06 * Math.sin(k * 3)); if (u.side === 'a' && !isFront(u.slot)) tint('#0a1a18', .2); tint(u.flashTone, u.flash); }
    g.restore(); drawFront(g, u, now);
  }
  function shadow(u) { if (u.hide) return; const w = u.side === 'a' ? (poseOf(u) === 'down' ? 12 : 7.5) : Math.round(u.w * .42 * (1 - u.gone * .9)), s = Math.max(2, w * (1 - Math.min(.55, u.alt / 90))); if (u.gone < 1) shade(g, u.cx, u.fy + (u.float ? 4 : -1), s); }

  /* ---- 状態異常。継続中は、体の周囲と頭上に常に表示する ---- */
  const every = (u, key, ms, fn) => { if (S.R >= (u.next[key] || 0)) { u.next[key] = S.R + ms * rnd(.7, 1.3); fn(); } };
  function ailing(u) {
    if (u.hp <= 0 || u.hide || u.gone) return; const wide = u.side === 'a' ? 7 : u.w * .34, low = u.fy - u.alt;
    for (const k in u.ail) { const [big, small, make] = AIL_GRAIN[k] || []; if (make) every(u, k, u.big ? big : small, () => S.grain(make(u, wide, low))); }
    if (u.boost) every(u, 'boost', 74 / u.boost, () => S.grain(spark(u)));
    if (u.broken) every(u, 'broken', 160, () => S.grain({ x: u.cx + rnd(-.4, .4) * u.w, y: u.top + rnd(0, u.tall * .5), vy: rnd(8, 26), gy: 60, size: rnd(1, 2), ms: rnd(300, 560), ramp: RAMP.guard }));
    if (u.mods.charge) every(u, 'charge', 80, () => S.grain({ x: u.cx + rnd(-9, 9), y: u.fy + rnd(-2, 3), vy: rnd(-60, -30), size: rnd(1, 2.5), ms: rnd(260, 480), ramp: RAMP.gold }));
    if (u.mods.enchant) every(u, 'enchant', 90, () => { const [x, y] = S.hand(u, rnd(3, 14)); S.grain({ x, y, vy: rnd(-34, -14), size: rnd(1.5, 3), end: .5, ms: rnd(180, 340), ramp: RAMP[u.infuse || 'fire'] }); });
    if (u.mods.haste || u.mods.evade) every(u, 'haste', 150, () => S.grain({ kind: 'streak', len: 6, x: u.cx + rnd(4, 11), y: low - rnd(2, 20), vx: rnd(30, 60), vy: rnd(-4, 4), size: .75, ms: rnd(160, 300), ramp: RAMP.jade }));
  }
  /** 強化と弱体の印。前衛は頭の右側に縦に、敵は頭上の状態異常の上に並べる。2段階まで重なった効果は、印を二重にする。後衛の分は、戦況の一覧（fight.js の brief）で確認する */
  function drawMods(u, now) {
    const l = Object.keys(u.mods), foe = u.side === 'f'; if (!l.length || u.hp <= 0 || u.hide || u.gone || (!foe && !isFront(u.slot))) return; const high = Object.keys(u.ail).length || u.broken;
    l.forEach((k, i) => {
      const up = u.mods[k], name = `${up ? 'up' : 'down'}_${k}`, y0 = Math.sin(now / 300 + i * .8) * (up ? -.75 : .75), x = foe ? u.cx - (l.length - 1) * 4 + i * 8 : u.cx + 11 + Math.floor(i / 3) * 8, y = foe ? u.top - (high ? 17 : 7) : u.top + 2 + (i % 3) * 8;
      if (u.stage[k] > 1) drawPic(g, name, x, y + y0 + (up ? 3 : -3)); drawPic(g, name, x, y + y0);
    });
  }
  /** 召喚獣がとどまる残りのターン数。頭上に、小さな灯りを並べる */
  function drawTerm(u, now) { if (u.hide || u.leaving || u.gone) return; const n = u.hp, y = quarter(u.top - 5); for (let i = 0; i < n; i++) { const x = quarter(u.cx + (i - (n - 1) / 2) * 5), k = .75 + .25 * Math.sin(now / 300 - i); g.fillStyle = '#0a2420'; g.fillRect(x - 1.5, y - 1.5, 3, 3); g.globalAlpha = k; g.fillStyle = '#8cffe0'; g.fillRect(x - .75, y - .75, 1.5, 1.5); g.globalAlpha = 1; } }
  function drawAil(u, now) {
    if (u.hp <= 0 || u.hide || u.gone) return; const l = Object.keys(AILS).filter((a) => u.ail[a]); if (!l.length) return; const wide = u.side === 'a' ? 17 : u.w * .8;
    if (u.ail.stun) { const seed = Math.floor(now / 75) + u.i * 13; if ((now + u.i * 330) % 900 < 420) crackle(g, u.cx, u.my, wide, u.tall * .75, seed, RAMP.volt, u.big ? 4 : 2); }
    l.forEach((a, i) => { const x = u.cx + (i - (l.length - 1) / 2) * 11, y = u.top - 7 + Math.sin(now / 260 + i) * 1.5 + (u.side === 'f' ? u.w * .06 : 0); drawPic(g, a, x, y, a === 'stun' && now % 900 < 150 ? Math.sin(now / 20) * .22 : 0); });
  }

  /* ---- 1枚分の描画 ---- */
  S.frame = (now) => {
    const dt = Math.min(50, now - (S.last || now)), held = Math.min(S.hold, dt); S.last = now; S.hold -= held; S.R += dt; const step = dt - held * .94; S.T += step;
    for (const t of S.tweens) { const k = Math.min(1, (S.T - t.t) / t.ms); t.o[t.p] = t.a + (t.b - t.a) * t.e(k); t.end = k >= 1; } S.tweens = S.tweens.filter((t) => !t.end);
    const due = S.waits.filter((q) => q[0] <= S.T); S.waits = S.waits.filter((q) => q[0] > S.T); for (const q of due) q[1]();
    for (const t of S.ticks) if (S.T <= t.end) t.fn((S.T - t.t) / (t.end - t.t), step); S.ticks = S.ticks.filter((t) => S.T <= t.end);
    const units = [...S.F, ...S.A, ...S.Z.filter(Boolean)];
    for (const u of units) {
      u.ox += (u.dx - u.ox) * (1 - Math.exp(-dt / 55)); if (Math.abs(u.dx - u.ox) < .1) u.ox = u.dx; if (u.side !== 'a' && step) act(u, step); warm(u, dt); ailing(u);
      if (u.trail && S.T - (u.mark || 0) > 26) { u.mark = S.T; u.ghosts.push({ x: u.cx, y: u.fy - u.alt, pose: u.side === 'a' ? poseOf(u) : u.pose, wa: u.wa, at: now + u.i * 410, t: S.T }); } u.ghosts = u.ghosts.filter((t) => S.T - t.t < 190);
    }
    for (const p of S.grains) { const s = step / 1000; p.vy += p.gy * s; const d = Math.exp(-p.drag * s); p.vx *= d; p.vy *= d; p.x += p.vx * s + (p.wave ? Math.sin((S.T - p.t) / 130 + p.ms) * p.wave * s : 0); p.y += p.vy * s; }
    S.grains = S.grains.filter((p) => S.T - p.t < p.ms); S.fx = S.fx.filter((e) => S.T - e.t < e.ms); S.nums = S.nums.filter((n) => S.R - n.t < n.ms); S.flashes = S.flashes.filter((f) => S.R - f.t < f.ms); S.shakes *= Math.exp(-dt / 75); S.punch *= Math.exp(-dt / 110);

    const a = S.shakes > .2 ? S.shakes : 0, sx = quarter(Math.sin(now / 13) * a), sy = quarter(Math.cos(now / 17) * a * .8);
    g.setTransform(FINE, 0, 0, FINE, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; if (S.punch > .002) { const z = 1 + S.punch, X = W * .42, Y = rows * .62; g.translate(X, Y); g.scale(z, z); g.translate(-X, -Y); } if (S.cam.z > 1.001) { const { x, y, z } = S.cam, X = Math.max(0, Math.min(W, x)), Y = Math.max(0, Math.min(rows, y - S.top)); g.translate(X, Y); g.scale(z, z); g.translate(-X, -Y); } g.translate(sx, sy - S.top); g.drawImage(back, -MARGIN, -CROWN - MARGIN, W + MARGIN * 2, CROWN + 180 + MARGIN * 2);
    if (S.dim > .01) { g.globalAlpha = S.dim; g.fillStyle = '#040a12'; g.fillRect(-MARGIN, S.top - MARGIN, W + 16, rows + 16); g.globalAlpha = 1; }
    const effect = (e) => { const s = S.T - e.t; if (s < 0) return; const [x, y] = e.at instanceof Unit ? [e.at.cx + (e.o.ox || 0), (e.o.foot ? e.at.fy : e.at.my) + (e.o.oy || 0)] : e.at; const A = g.globalAlpha; e.draw(g, x, y, s / e.ms, e.o, s); g.globalAlpha = A; };
    if (area && !quiet) drift(g, area, now, S.top, foot, false); for (const t of S.traps) drawTrap(g, t, now, S.T - t.t); for (const u of units) shadow(u); const on = S.fx.length || S.grains.length;
    if (on) glare.mark(); for (const e of S.fx) if (e.o.under) effect(e); for (const p of S.grains) if (p.under) grain(g, p, (S.T - p.t) / p.ms); if (on) glare.take();
    units.sort((p, q) => (p.front ? 1 : 0) - (q.front ? 1 : 0) || p.fy - q.fy); for (const u of units) drawUnit(u, now); if (area && !quiet) drift(g, area, now, S.top, foot, true);
    if (on) glare.mark(); for (const p of S.grains) if (!p.under) grain(g, p, (S.T - p.t) / p.ms); for (const e of S.fx) if (!e.o.under) effect(e); if (on) { glare.take(); g.save(); g.setTransform(FINE, 0, 0, FINE, 0, 0); glare.cast(g, 0, rows, quiet ? .5 : 1); g.restore(); }
    for (const u of units) if (u.side === 's') drawTerm(u, now); else { drawAil(u, now); drawMods(u, now); }
    for (const u of units) if (u.side === 'f') drawHud(g, S, u, foot, now, dt);
    for (const f of S.flashes) { g.globalAlpha = f.a * (1 - (S.R - f.t) / f.ms); g.fillStyle = f.color; g.fillRect(-MARGIN, S.top - MARGIN, W + 16, rows + 16); } g.globalAlpha = 1;
    for (const n of S.nums) drawNum(n);
  };
  for (const [t, k] of [['弱点', 'weak'], ['耐性', 'resist'], ['会心', 'crit'], ['不屈', 'crit'], ['TP', 'heal'], ['治療', 'heal'], ['復帰', 'heal'], ['外れ', 'blind'], ...Object.values(AILS).flatMap((a) => [[a.name, a.tone], [`${a.name}解除`, 'heal'], [`${a.name}を消費`, 'down']]), ['回避', 'up'], ['再行動', 'up'], ['無効', 'up'], ['全能力上昇', 'up'], ['ブレイク', 'crit'], ['真価', 'crit'], ['ブレイク延長', 'crit'], ['滞在延長', 'up'], ['行動遅延', 'down'], ['ブースト1', 'up'], ['ブースト2', 'up'], ['MAXブースト', 'weak'], ['庇護', 'crit'], ['身代わり', 'crit'], ...['闘気', '解析', '刻印'].flatMap((k) => [1, 2, 3].map((n) => [`${k}${n}`, k === '闘気' ? 'up' : 'down'])), ['最大', 'up'], ['最大', 'down'], ...Object.values(MODS).flatMap((m) => [[m.up, 'up'], ...(m.down ? [[m.down, 'down']] : [])])]) word(t, k); // 戦闘中の遅れを防ぐため、使用する文字を先に作成する
  S.modify(); return S;
}
