// 後衛スキルの動き。後衛の定位置から素早く手を貸すため、いずれも短い動きにまとめる。書き方の規則は skill-moves.js と同じ
import { RAMP, ease, mix, glow, arc, cut, star, ring, circle, orb, pillar, barrier } from './effects.js';
import { emblem, gloom, ribbon } from './arts.js';
import { elemHit } from './elem-fx.js';
import { crossed } from './arts-hunt.js';
import { SOUL, scythe, wisp } from './arts-soul.js';
import { draw, loose, fly, thunk, stick } from './archer-moves.js';
import { snd, rnd, go, jump, rush, swing, aim, toss, soothe } from './motion.js';

const PINK = RAMP.pink, DARK = RAMP.dark;
/** 術の構え。手元に光を集めてから、前へ放つ */
async function cast(c, ramp, ms = 170) {
  const { S, u } = c; u.pose = 'cast'; S.to(u, { ax: -7 }, 90); S.show(circle, u, ms + 260, { ramp, foot: true, under: true, r: 12 }); S.show((g, x, y, k) => { const [X, Y] = S.hand(u, 6); glow(g, X, Y, 5 + k * 9, ramp[2], .9); }, u, ms);
  S.during(ms, () => { const [x, y] = S.hand(u, 6), a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * 15, y: y + Math.sin(a) * 15, vx: -Math.cos(a) * 60, vy: -Math.sin(a) * 60, ms: 220, size: 1.75, ramp }); }); await S.wait(ms); u.pose = 'strike'; return S.hand(u, 6);
}
/** 光の筋が、相手のもとへ流れる */
const stream = (S, from, t, ramp, i = 0) => S.show(ribbon, from, 420, { x1: t.cx, y1: t.my, amp: 7, w: 4.5, ramp, phase: i * 1.7, bend: 14 });

export const REAR_MOVES = {
  /* ---- 剣士 ---- */
  /** 後ろから駆けつけ、すれ違うように斬る */
  async assist(c) {
    const { S, u } = c, t = c.target(); await rush(S, u, t, { ms: 200 }); const [x, y] = aim(u, t); await swing(S, u, { back: 40, down: 50 }); S.show(arc, [x + 8, y], 240, { r: 26, from: -70, to: -245, w: 10, delay: -70 }); S.show(cut, [x - 6, y], 220, { a: 138, len: 46, w: 3.5, delay: -30 }); S.burst(x - 5, y, 9, { a: 150, fan: 80, v: [60, 140], kind: 'streak', len: 7 }); c.hit(0, { heavy: .2 }); await S.wait(110);
  },
  /** 倒れた仲間の仇へ跳び、渾身の一太刀を浴びせる */
  async avenge(c) {
    const { S, u } = c, t = c.target(), R = RAMP.blood; snd('focus', u, { rate: .8 }); u.pose = 'ready'; u.wa = 60; S.show(ring, u, 360, { r: 28, ramp: R, w: 4 }); S.light('#ff8a6a', .22, 220); S.during(220, () => S.grain({ kind: 'streak', len: 9, x: u.cx + rnd(-9, 9), y: u.fy, vy: rnd(-120, -60), size: 1.5, ms: 320, ramp: R })); await S.wait(230);
    const x0 = t.cx + t.w * .3 + 10; u.trail = true; snd('leap', u); await jump(S, u, x0, t.fy + 1, 210, 30, ease.both); u.trail = false; const [x, y] = aim(u, t); await swing(S, u, { back: 30, down: 46 }); S.show(arc, [x + 9, y - 2], 320, { r: 34, from: -95, to: -260, w: 15, ramp: R, delay: -90 }); S.show(cut, [x - 5, y], 300, { a: 120, len: 66, w: 5, ramp: R, delay: -40 }); S.dust(x - 5, t.fy, 10); S.burst(x - 5, y, 18, { v: [70, 190], kind: 'streak', len: 9, ramp: R }); c.hit(0, { heavy: 1.2 }); await S.wait(220);
  },
  /* ---- 盾兵 ---- */
  /** 前に出る仲間へ、盾の紋を託す */
  async handover(c) {
    const { S, u } = c, t = c.target() || u; u.pose = 'cast'; snd('ward', u, { v: .8 }); S.show(emblem, u, 300, { r: 12, turn: .4 }); await S.wait(110); await toss(S, [u.cx - 4, u.my], [t.cx, t.my], 150, 8, (g, x, y, k, s) => emblem(g, x, y, .4, { r: 9 }, s)); S.show(emblem, t, 560, { r: 16, turn: .6 }); S.show(barrier, t, 460, { r: 17, ramp: RAMP.guard }); S.burst(t.cx, t.my, 8, { r: 10, v: [10, 40], ramp: RAMP.sky }); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(150);
  },
  /* ---- 術師 ---- */
  /** 詠唱を終えた術が、前衛の頭上を越えて敵へ届く */
  async backcast(c) {
    const { S, u } = c, t = c.target(), ramp = RAMP[c.act.elem] || RAMP.fire; snd('chant', u, { v: .5, rate: 1.3 }); const from = await cast(c, ramp, 190); snd('shot', u, { v: .8, rate: 1.1 });
    await toss(S, from, [t.cx, t.my], 230, 34, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 4.4, ramp }, s); S.grain({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(10, 46), vy: rnd(-16, 16), size: rnd(1.5, 3), end: .5, ms: 260, ramp }); }); S.show(ring, [t.cx, t.my], 300, { r: 22, ramp }); elemHit(S, t, c.act.elem || 'fire', .7); c.hit(0); await S.wait(110);
  },
  /** 青い魔力の流れが、前衛の全員を巡る */
  async circulate(c) {
    const { S, u } = c, ramp = RAMP.water; snd('focus', u, { rate: 1.25, v: .6 }); const from = await cast(c, ramp, 130); for (let i = 0; i < c.count; i++) { const t = c.target(i); stream(S, from, t, ramp, i); S.wait(190 + i * 40).then(() => { S.show(ring, t, 320, { r: 15, flat: .36, foot: true, under: true, ramp }); c.hit(i); }); } await S.wait(230 + c.count * 40);
  },
  /* ---- 薬師 ---- */
  /** 手のひらの癒やしの光を、傷ついた仲間へ送る */
  async backheal(c) {
    const { S, u } = c, t = c.target() || u; u.bare = true; const from = await cast(c, RAMP.heal, 130); if (t !== u) await toss(S, from, [t.cx, t.my], 190, 18, (g, x, y) => { glow(g, x, y, 9, '#8fe06a', .9); S.grain({ kind: 'leaf', x, y, vy: rnd(5, 20), size: 3.5, end: 1.5, ms: 320, ramp: RAMP.heal }); }); snd('heal', t, { v: .7, rate: 1.1 }); soothe(S, t); c.hit(0); await S.wait(140); u.bare = false;
  },
  /** 交代する2人を、若葉の光が包む */
  async lifehand(c) {
    const { S, u } = c; snd('soothe', u, { v: .7, rate: 1.2 }); u.bare = true; await cast(c, RAMP.heal, 100); for (let i = 0; i < c.count; i++) { soothe(S, c.target(i)); c.hit(i); await S.wait(60); } await S.wait(120); u.bare = false;
  },
  /** 祈りの光が、毒や呪いを洗い流す */
  async purifier(c) {
    const { S, u } = c, t = c.target() || u; u.bare = true; u.pose = 'kneel'; snd('toll', u, { v: .5, rate: 1.5 }); S.show(circle, u, 420, { ramp: RAMP.holy, foot: true, under: true, r: 12 }); await S.wait(160); S.show(pillar, t, 480, { w: 12, ramp: RAMP.holy, foot: true }); c.hit(0); await S.wait(170); u.bare = false;
  },
  /* ---- アーチャー ---- */
  /** 前衛の頭上を越える、山なりの援護射撃。段数に応じて、続けざまに放つ */
  async coverfire(c) {
    const { S, u } = c, R = RAMP.gold; S.to(u, { ax: -5 }, 80); await draw(c, 170, { a: 205, rate: 1.25 });
    await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 85); const t = c.target(i), to = [t.cx + 3 + (i % 2 ? 5 : 0), t.my + (i % 3) * 3 - 2], from = loose(c, { ramp: R, kick: i ? 0 : 3, rate: 1 + i * .08 }); await fly(S, from, to, 230, 36, { tail: 14, ramp: R, w: 1.5 }); thunk(S, t, ...to, { n: 7, a: 210, ramp: R }); stick(S, t, to[0] - t.cx, to[1] - t.my, 145, 260); c.hit(i); })); await S.wait(90);
  },
  /** 仲間の攻撃に合わせて、素早く矢を重ねる */
  async linkshot(c) {
    const { S, u } = c, t = c.target(), to = [t.cx + 3, t.my + rnd(-3, 3)]; S.to(u, { ax: -5 }, 60); await draw(c, 90, { rate: 1.5 }); const from = loose(c, { rate: 1.2 }); await fly(S, from, to, 130, 12, { tail: 12, w: 1.25 }); thunk(S, t, ...to, { n: 8 }); stick(S, t, 3, to[1] - t.my, 172, 260); c.hit(0); await S.wait(80);
  },
  /* ---- サモナー ---- */
  /** 小さな精霊が、尾を引いて敵へ飛び込む */
  async sprite(c) {
    const { S, u } = c, t = c.target(), ramp = RAMP[c.act.elem] || RAMP.wind; snd('summon', u, { v: .5, rate: 1.6 }); const [x0, y0] = await cast(c, ramp, 150), x1 = t.cx, y1 = t.my; S.show((g, x, y, k, o, s) => { const q = ease.both(k); wisp(g, mix(x0, x1, q), mix(y0, y1, q) - Math.sin(k * Math.PI) * 30 + Math.sin(s / 34) * 5, .5, { size: 1.05, ramp: [...ramp, ramp[3]], tail: [1, .2] }, s); }, [0, 0], 300);
    await S.wait(290); S.show(star, [x1, y1], 240, { r: 13, points: 6, ramp }); elemHit(S, t, c.act.elem || 'wind', .7); c.hit(0); await S.wait(110);
  },
  /* ---- 双剣士 ---- */
  /** 影を引いて駆け抜け、行きと帰りに1度ずつ斬る */
  async shadowrun(c) {
    const { S, u } = c, t = c.target(); u.pose = 'run'; u.trail = true; snd('dash', u, { rate: 1.3 }); await go(S, u, t.cx + t.w * .36 + 14, t.fy + 1, 150);
    for (let i = 0; i < c.count; i++) { const side = i % 2 ? 1 : -1; u.pose = 'strike'; u.wa = -96; u.wa2 = -84; u.flip = side > 0 ? -1 : 1; snd('swing', u, { rate: 1.5 + i * .15 }); await go(S, u, t.cx + side * (t.w * .36 + 14), t.fy + 1, 85); S.show(cut, [t.cx, t.my], 230, { a: i % 2 ? 40 : 146, len: 50, w: 3.5, ramp: PINK, delay: -40 }); S.burst(t.cx, t.my, 7, { v: [60, 150], kind: 'streak', len: 7, ramp: PINK }); c.hit(i); await S.wait(30); } u.trail = false; u.flip = 1; await S.wait(50);
  },
  /** 前に出る勢いのまま跳び込み、左右の刃を交差させる */
  async entryblade(c) {
    const { S, u } = c, t = c.target(); u.trail = true; snd('leap', u, { rate: 1.3 }); await jump(S, u, t.cx + t.w * .3 + 10, t.fy + 1, 170, 22, ease.both); u.trail = false; u.pose = 'strike'; u.wa = -110; u.wa2 = -100; snd('swing', u, { rate: 1.4 }); S.show(crossed, [t.cx, t.my], 320, { len: 54, w: 5, ramp: PINK });
    for (let i = 0; i < c.count; i++) { S.burst(t.cx, t.my, 8, { v: [60, 160], kind: 'streak', len: 7, ramp: PINK }); c.hit(i, { heavy: .2 }); await S.wait(70); } await S.wait(90);
  },
  /* ---- リーパー ---- */
  /** 弱った敵の背後に、死神の鎌が現れる */
  async deathgaze(c) {
    const { S, u } = c, t = c.target(); u.pose = 'cast'; snd('stare', u, { v: .8 }); S.show((g, x, y, k) => { for (const d of [-2, 3]) glow(g, u.cx - 2 + d, u.my - 5, 3 + k * 3, '#ff5ad0', 1); }, u, 330); S.show(gloom, [t.cx, t.my], 520, { r: 20 }); await S.wait(170); S.show(scythe, [t.cx + 6, t.my + 6], 380, { len: Math.min(64, 34 + t.tall * .4), a: -60 }); snd('reave', t, { v: .7, rate: 1.2 }); await S.wait(150);
    S.show(cut, [t.cx, t.my], 260, { a: 154, len: 56, w: 4, ramp: DARK, delay: -30 }); S.burst(t.cx, t.my, 10, { kind: 'puff', v: [20, 80], size: [2, 4], drag: 2, ramp: DARK }); for (let i = 0; i < c.count; i++) c.hit(i); await S.wait(130);
  },
  /** 刈り取られた魂が、2人のもとへ流れ込む */
  async reapgift(c) {
    const { S, u } = c, x0 = 110, y0 = 78; u.pose = 'cast'; snd('seep', u, { v: .6, rate: 1.3 }); const seen = new Set();
    for (let i = 0; i < c.count; i++) { const t = c.target(i) || u, first = !seen.has(t); seen.add(t); if (first) S.show((g, x, y, k, o, s) => { const q = ease.both(k); wisp(g, mix(x0, t.cx, q), mix(y0, t.my, q) - Math.sin(k * Math.PI) * 26, k, { size: .9, ramp: SOUL, tail: [-1, .3] }, s); }, [0, 0], 340); S.wait(320 + i * 30).then(() => { if (first) S.show(ring, t, 320, { r: 16, ramp: SOUL }); c.hit(i); }); } await S.wait(400);
  },
};
