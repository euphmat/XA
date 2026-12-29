// 行動ごとの動きと効果音。出来事の列を「行動」と「命中」に分け、命中の瞬間に数字と反応を表示し、命中音を鳴らす。
import { group, inkOf } from './beats.js';
import { MODS, AILS, ELEMENT, SKILLS, isGood } from './data.js';
import { HIT, WEAPON } from './hit-sounds.js';
import { lookOf } from './arcana.js';
import { elemHit, elemSound, onsetFx, tickFx } from './elem-fx.js';
import { clock } from './arts-grand.js';
import { RAMP, ease, dot, glow, arc, cut, thrust, star, ring, rays, fangs, circle, orb, flame, spikes, bolt, cloud, pillar, barrier, beam, whirl, gust, crackle, drawPic } from './effects.js';
import { isFront } from './rules.js';
import { ARTS, PARTY } from './skill-moves.js';
import { GRAND } from './grand-moves.js';
import { EPIC_MOVES } from './epic-moves.js';
import { ARCHER, bowPlain } from './archer-moves.js';
import { SUMMONER, SPIRIT_MOVES, tomePlain } from './spirit-moves.js';
import { DUAL, twinPlain } from './dual-moves.js';
import { REAPER, scythePlain } from './reaper-moves.js';
import { REAR_MOVES, KEEPS, VOWS, sacrifice } from './rear-moves.js';
import { FOE_MOVES } from './foe-moves.js';
import { KIT_MOVES, soundOf } from './foe-kit.js';
import { GEAR_MOVES, flare, reborn } from './gear-moves.js';
import { ITEM_MOVES } from './item-moves.js';
import { FUSE_MOVES } from './fuse-moves.js';
import { FUSE_HUNT } from './fuse-hunt-moves.js';
import { FUSE_EDGE } from './fuse-edge-moves.js';
import { APEX_MOVES } from './apex-moves.js';
import { snd, rnd, pic, reach, go, jump, rush, home, swing, aim, chant, release, lift, toss, soothe } from './motion.js';

let serial = 0;
/** 残りのHPとTPを反映する。命中は敵の並び順などで前後するため、計算上の順番（e.n）が新しい場合だけ更新する */
const gauge = (u, e, k) => { const seen = u.seen ||= {}; if (e.n < seen[k]) return; seen[k] = e.n; u[k] = e[k]; };
/** 1人分の行動を再生する。ui: say（上部の文字）、status（隊の状態の更新）、nameOf、fall（誰かが倒れた際の処理。省略可） */
export async function playTurn(S, ev, ui) {
  const list = group(ev); for (const e of ev) e.n = ++serial;
  for (let n = 0; n < list.length; n++) {
    const seg = list[n]; if (seg.flee) { await flee(S, seg.flee, ui); continue; }
    if (seg.alone?.t === 'step') { // 前衛への進み出。同時に複数の前衛が倒れた場合は、まとめて移動する
      const steps = [seg.alone]; while (list[n + 1]?.alone?.t === 'step') steps.push(list[++n].alone); ui.say(`${steps.map(ui.nameOf).join('、')}が前に出ました。`);
      await Promise.all(steps.map(async (e, k) => { await S.wait(k * 80); await alone(S, e, ui); })); continue;
    }
    if (seg.alone) { await alone(S, seg.alone, ui); continue; }
    if (!seg.act) { await aftermath(S, seg, ui); continue; }
    const crew = [seg]; while (seg.act.rear && list[n + 1]?.act?.rear && !crew.some((s) => s.act.i === list[n + 1].act.i)) crew.push(list[++n]); // 別々の者による後衛スキルは、少しずつ重ねて再生する
    if (crew.length > 1) await Promise.all(crew.map(async (s, k) => { await S.wait(k * 240); await perform(S, s, null, null, ui); })); else await perform(S, seg, list[n - 1]?.act, list[n + 1]?.act, ui);
  }
  await S.settle(); ui.say('');
}
const same = (a, b) => a && b && a.side === b.side && a.i === b.i && a.kind === 'attack' && b.kind === 'attack' && !a.rear && !b.rear;
/** 1つの行動を再生する。prev と next は、前後の行動 */
async function perform(S, seg, prev, next, ui) {
  const act = seg.act, u = S.unit(act); let done = 0;
  ui.say(`${ui.nameOf(act)}　${act.name}${act.gear?.length && act.move !== 'halo' ? `　${act.gear.map((k) => `「${lookOf(u.src, k).name}」`).join('')}` : ''}`); if (act.tp !== undefined) gauge(u, act, 'tp'); if (act.hp !== undefined) gauge(u, act, 'hp'); if (act.gear?.length) flare(S, u, act.gear); if (act.side === 'a') ui.status(act.i);
  const c = {
    S, u, act, ui, beats: seg.beats, count: seg.beats.length, chain: same(prev, act), target: (i = 0) => (seg.beats[i]?.side ? S.unit(seg.beats[i]) : act.target ? S.unit(act.target) : null),
    /** i 番目の命中を反映する */
    hit(i = 0, o = {}) { const b = seg.beats[i]; if (!b || b.done) return; b.done = true; done++; if (u.side !== 'a' && u.pose === 'wind') u.pose = 'hit'; applyBeat(S, b, u, act, ui, o); },
  };
  u.front = true; if (u.side !== 'a' && act.kind !== 'wait' && act.kind !== 'stun') u.pose = 'wind'; await (MOVES[act.skill || act.move] || MOVES[act.kind] || MOVES.wait)(c);
  for (let i = 0; done < seg.beats.length && i < seg.beats.length; i++) if (!seg.beats[i].done) { c.hit(i); await S.wait(260); } // 動きの側で扱わなかった分も、必ず表示する
  if (!same(act, next)) { home(S, u); u.boost = 0; } await S.wait(act.rear ? 60 : 130); u.front = false; await S.settle(same(act, next) || act.rear ? 260 : 60);
}

/* ---- 単独で表示する出来事 ---- */
async function alone(S, e, ui) {
  if (e.t === 'boost') { // ブースト。力を解き放ち、体を金の闘気で包む
    const u = S.unit(e), n = e.val; u.boost = n; gauge(u, e, 'bp'); ui.status(e.i); snd('raise', u, { rate: .9 + n * .12 }); if (n > 2) snd('focus', u); u.pose = 'win'; S.num(u, `ブースト${n}`, { tone: 'up' }); for (let i = 0; i < n; i++) S.show(ring, u, 380, { r: 20 + i * 9, flat: .36, foot: true, under: true, w: 3, ramp: RAMP.gold, delay: i * 60 });
    S.show(pillar, u, 460, { foot: true, w: 9 + n * 4, ramp: RAMP.gold }); S.burst(u.cx, u.fy, 8 + n * 7, { a: -90, fan: 70, v: [60, 130 + n * 30], kind: 'streak', len: 7, ramp: RAMP.gold }); u.flashTone = '#ffe08a'; u.flash = .8; S.to(u, { flash: 0 }, 320); if (n > 2) { S.shake(2); S.light('#fff0a0', .22, 200); } await S.wait(330); if (u.pose === 'win') u.pose = null; return;
  }
  if (e.t === 'rest') { // ターンの開始時の、後衛の回復とBPの増加
    for (const x of e.list) { const u = S.A[x.i], y = { ...x, n: e.n }, more = x.hp > u.hp || x.tp > u.tp; for (const k of ['hp', 'tp', 'bp']) gauge(u, y, k); if (more && !isFront(u.slot)) S.during(260, () => { if (Math.random() < .3) S.grain({ kind: 'plus', x: u.cx + rnd(-7, 7), y: u.fy - rnd(0, 10), vy: rnd(-38, -16), size: rnd(2, 3), end: 1, ms: rnd(360, 600), ramp: RAMP.heal }); }); if (x.luck) S.num(u, 'BP増加', { tone: 'crit' }); } ui.status(-1); return S.wait(130);
  }
  if (e.t === 'step') { // 前衛への進み出
    const u = S.unit(e); snd('dash', u); S.dust(u.cx, u.fy, 6); if (e.with !== undefined) S.seat(S.A[e.with], e.slot + 4, 260); await S.seat(u, e.slot, 230); S.show(ring, u, 320, { r: 18, flat: .36, foot: true, under: true, ramp: RAMP.jade }); ui.status(-1); return S.wait(160);
  }
  react(S, e, null, null, ui, {}); await S.settle(); // シールドの回復
}

/* ---- 命中と、その反応 ---- */
function applyBeat(S, b, by, act, ui, o) {
  let delay = 0;
  b.events.forEach((e, n) => {
    if (!n) return react(S, e, by, act, ui, o); if (e.t === 'dmg') delay += 130; else if (e.t !== 'die') delay += 90;
    const run = () => react(S, e, by, act, ui, { ...o, extra: true }); if (!delay) run(); else { S.keep(delay + 200); S.wait(delay).then(run); }
  });
}
function react(S, e, by, act, ui, o) {
  const u = e.side ? S.unit(e) : null;
  if (e.t === 'dmg') { if (!o.mute) impact(S, u, e, by, act, o); damage(S, u, e, by, act, o); } else if (e.t === 'heal') { if (o.extra) snd('heal', u, { v: .5, rate: 1.26 }); gauge(u, e, 'hp'); S.num(u, e.val, { tone: 'heal' }); if (o.extra) S.burst(u.cx, u.my, 8, { v: [6, 24], gy: -50, ramp: RAMP.heal, ms: [300, 600] }); } else if (e.t === 'tp') { gauge(u, e, 'tp'); S.num(u, e.val, { tone: 'heal', labels: [['TP', 'heal']] }); } else if (e.t === 'revive') { gauge(u, e, 'hp'); S.num(u, '復帰', { tone: 'heal' }); if (e.gear) { flare(S, u, [e.gear]); reborn(S, u); } } else if (e.t === 'again') { S.keep(420); if (e.gear) flare(S, u, [e.gear]); S.num(u, '再行動', { tone: 'up' }); S.show(ring, u, 420, { r: 24, flat: .36, foot: true, under: true, ramp: RAMP.gold }); } else if (e.t === 'ail') { if (u.hp <= 0) return; u.ail[e.kind] = true; for (const k of e.wash || []) delete u.ail[k]; onset(S, u, e.kind); } else if (e.t === 'cure') { u.ail = {}; purify(S, u); } else if (e.t === 'mod') modify(S, u, e.mods, e.el, e.stage); else if (e.t === 'miss') dodge(S, u, e, by); else if (e.t === 'join') arrive(S, e); else if (e.t === 'leave') { if (u && !u.hide && !u.leaving) snd('hush', u, { rate: 1.7, v: .6 }); S.dismiss(u); } else if (e.t === 'trap') S.lay(e.id); else if (e.t === 'buff' || e.t === 'msg') { ui.say(e.text); S.keep(420); } else if (e.t === 'die') { ui.fall?.(e); perish(S, u); } else if (e.t === 'recover') { snd('purge', u, { v: .6 }); delete u.ail[e.kind]; S.num(u, `${AILS[e.kind].name}${e.eaten ? 'を消費' : '解除'}`, { tone: e.eaten ? 'down' : 'heal' }); S.burst(u.cx, u.my, 6, { v: [6, 20], gy: -60, ramp: RAMP.heal }); } else if (GUARDS[e.t]) GUARDS[e.t](S, u, e, ui);
  if (e.side) ui.status(by?.side === 'a' ? by.i : -1);
}
/* ---- シールド、ブレイク、BP ---- */
const GUARDS = {
  /** 後衛スキルが蓄える値の増加（闘気、解析、刻印） */
  store(S, u, e) { S.keep(420); S.num(u, `${SKILLS[e.id].keep[1]}${e.val}`, { tone: u.side === 'a' ? 'up' : 'down', below: u.side !== 'a' }); KEEPS[e.id]?.(S, u, e); },
  /** 身代わりになった召喚獣。とどまる期間が減少する */
  wane(S, u, e) { u.hp = e.hp; S.keep(420); sacrifice(S, u); if (e.hp > 0) S.num(u, `残り${e.hp}`, { tone: 'down' }); },
  shield(S, u, e) { if (e.n < (u.seen ||= {}).shield) return; u.seen.shield = e.n; u.shield = e.val; u.guardMax = e.max; u.chipped = S.R; snd('clang', u, { rate: 1.6, v: .45, delay: .03 }); S.burst(u.cx - Math.min(u.w, 90) * .4, u.fy - 3, 6, { a: -110, fan: 120, v: [30, 90], gy: 160, size: [1.5, 2.5], ramp: RAMP.guard }); },
  /** 盾が砕け散り、体勢を崩す */
  break(S, u) {
    u.broken = true; u.shield = 0; u.pose = null; S.keep(720); snd('shatter', u, { rate: .72, v: 1.3 }); snd('smash', u, { rate: .8 }); S.num(u, 'ブレイク', { tone: 'crit', big: true }); S.stop(150); S.shake(6); S.light('#e8f0ff', .42, 260);
    const r = Math.min(64, 22 + u.w * .4); S.show(rays, u, 420, { r: r * 1.25, ramp: RAMP.guard }); S.show(star, u, 340, { r, turn: .3, ramp: RAMP.guard }); for (let i = 0; i < 2; i++) S.show(ring, u, 460, { r: r + i * 22, w: 5, ramp: i ? RAMP.sky : RAMP.guard, delay: i * 70 }); S.burst(u.cx, u.my, 30, { v: [70, 210], gy: 220, size: [1.5, 4], ms: [420, 820], ramp: RAMP.guard }); S.burst(u.cx, u.my, 14, { v: [90, 220], kind: 'streak', len: 10, ramp: RAMP.sky }); u.flashTone = '#ffffff'; u.flash = 1; S.to(u, { flash: 0 }, 260);
  },
  restore(S, u, e, ui) { u.broken = false; u.shield = e.val; u.guardMax = e.max; u.chipped = S.R; if (u.hp <= 0) return; S.keep(360); ui.say(`${ui.nameOf(e)}が体勢を立て直しました。`); snd('ward', u, { rate: .8, v: .8 }); S.show(barrier, u, 420, { r: Math.min(60, u.w * .5 + 6) }); S.show(ring, u, 380, { r: Math.min(70, u.w * .6 + 8), ramp: RAMP.guard }); },
  /** 行動の順番が、このターンの最後になる */
  late(S, u) { snd('lower', u, { rate: .8, v: .7 }); S.num(u, '行動遅延', { tone: 'down' }); S.show(clock, u, 520, { r: Math.min(26, 12 + u.w * .2), spin: -1.5, ramp: RAMP.nether }); },
  /** 死の宣告が早まる */
  omen(S, u, e) { u.ail.doom = true; snd('toll', u, { rate: 1.3, v: .7 }); S.num(u, `宣告 残り${e.val}`, { tone: 'down' }); S.show(ring, u, 460, { r: 24, ramp: RAMP.dark }); },
  /** ブレイクが続く */
  hold(S, u) { snd('shatter', u, { rate: .9, v: .6 }); S.num(u, 'ブレイク延長', { tone: 'crit' }); S.show(rays, u, 360, { r: Math.min(60, 20 + u.w * .4), ramp: RAMP.guard }); },
  /** 召喚獣の滞在が延びる */
  stay(S, u, e) { if (!u) return; u.hp = e.hp; snd('raise', u, { v: .6 }); S.num(u, '滞在延長', { tone: 'up' }); S.show(ring, u, 420, { r: 20, flat: .36, foot: true, under: true, ramp: RAMP.gold }); },
  bp(S, u, e) { gauge(u, e, 'bp'); S.num(u, 'BP増加', { tone: 'crit' }); S.burst(u.cx, u.my, 6, { v: [10, 36], gy: -50, ramp: RAMP.gold }); },
};
/** 命中音。弱点、耐性、会心、防御の音を重ねる */
function impact(S, u, e, by, act, o = {}) {
  if (e.dot) return snd(AILS[e.dot].tick, u); if (e.extra || act?.move === 'halo' || act?.move === 'fling') return elemSound(e.elem || 'cut', u, { v: .8 }); if (act?.infuse) elemSound(act.infuse, u, { v: .7 });
  if (e.vow) snd('ward', u, { v: .8 }); const [name, rate = 1] = act?.score ? [ELEMENT[e.elem]?.sound || 'hurt', o.rate] : ((SKILLS[act?.skill]?.elems || (SKILLS[act?.skill]?.type === 'rear' && !HIT[act.skill])) && ELEMENT[e.elem] && [ELEMENT[e.elem].sound]) || HIT[act?.skill || act?.move] || soundOf(act?.move) || WEAPON[by?.src.job] || ['hurt'], shield = e.shield; snd(name, u, { rate, v: e.resist ? .5 : shield ? .7 : 1 });
  if (act?.skill === 'flame') snd('flare', u); if (act?.move === 'pebble') snd('hurt', u, { v: .6 }); if (e.resist) snd('dull', u); if (e.weak) snd('weak', u, { delay: .03 }); if (e.crit) snd('crit', u); if (shield) snd('block', u); if (e.endure) snd('ward', u, { delay: .12 });
}
function damage(S, u, e, by, act, o) {
  const heavy = o.heavy || 0, away = u.side === 'a' ? 1 : -1; gauge(u, e, 'hp'); S.num(u, e.val, { ...inkOf(e), dx: e.borne ? -22 : 0 }); // 引き受けた分は、味方のダメージと重ならない位置に表示する
  if (e.dot) { if (AILS[e.dot].fate) delete u.ail[e.dot]; tickFx(S, u, e.dot); u.flash = .8; S.to(u, { flash: 0 }, 260); wince(S, u, 2, away); return; }
  if (e.borne) { S.show(star, [u.cx - 9, u.my], 240, { r: 11, ramp: RAMP.guard }); u.flash = .5; S.to(u, { flash: 0 }, 140); return; }
  if (e.extra) { elemHit(S, u, e.elem, .7); u.flash = .7; S.to(u, { flash: 0 }, 140); return; }
  if (e.vow) VOWS[e.vow]?.(S, u, S.A[e.by], e); if (e.crit) { S.show(rays, u, 340, { r: 34 + heavy * 6 }); S.light('#fff3b0', .2, 150); } if (e.weak) S.burst(u.cx, u.my, 12, { v: [60, 150], ramp: RAMP.fire, kind: 'streak', len: 7 });
  if (e.broken) S.burst(u.cx, u.my, 8 + heavy * 6, { v: [80, 200], kind: 'streak', len: 9, ramp: RAMP.gold });
  if (act?.infuse) elemHit(S, u, act.infuse); const { shield } = e; if (shield) S.show(barrier, u, 300, { r: 15, ox: -7 });
  u.flashTone = '#ffffff'; u.flash = .9; S.to(u, { flash: 0 }, 110); S.shake((e.crit ? 2.6 : e.resist ? .5 : 1.3) + heavy * 1.6); S.stop(((e.crit ? 95 : e.resist ? 25 : 48) + heavy * 24) * (o.stop ?? 1)); wince(S, u, (e.resist || shield ? 3 : 6) + heavy * 4, away, o.toss);
}
/** 召喚獣の登場。演出の側で先に舞台へ加えた場合は、表示だけを行う */
function arrive(S, e) {
  const z = S.Z[e.i]?.src.id === e.id && !S.Z[e.i].leaving ? S.Z[e.i] : S.enlist(e); z.hide = false; z.hp = e.hp; S.keep(300); S.num(z, e.name, { tone: 'up' }); return z;
}
/** のけぞり */
async function wince(S, u, n, away, toss = 0) {
  const id = u.wince = (u.wince || 0) + 1, small = u.big ? .4 : 1; u.shake = Math.min(1.5, n * .2); if (u.side === 'a' || !u.front) u.pose = 'hurt'; S.to(u, { dx: away * n * small, lean: -.09 * small, sx: .94, sy: 1.05 }, 45); if (toss) S.to(u, { alt: toss }, 150).then(() => S.to(u, { alt: 0 }, 190, ease.in));
  await S.wait(150); if (u.wince !== id) return; u.shake = 0; S.to(u, { lean: 0, sx: 1, sy: 1 }, 130); await S.wait(110); if (u.wince !== id) return; S.to(u, { dx: 0 }, 160); if (u.pose === 'hurt') u.pose = null;
}
/** 強化と弱体。名称を表示し、上向き（下向き）の光を走らせる */
function modify(S, u, mods, el = 'fire', stage = {}) {
  const l = Object.keys(mods), good = isGood(l[0], mods[l[0]]), ramp = good ? RAMP.gold : RAMP.nether; for (const k of l) { u.mods[k] = isGood(k, mods[k]); u.stage[k] = stage[k] || 1; } const full = l.some((k) => stage[k] > 1); if (mods.enchant) u.infuse = el; S.keep(420); snd(good ? 'raise' : 'lower', u);
  for (const text of l.length > 2 ? ['能力上昇'] : l.map((k) => (k === 'enchant' ? `${ELEMENT[el].name}属性付与` : isGood(k, mods[k]) ? MODS[k].up : MODS[k].down))) S.num(u, text, { tone: good ? 'up' : 'down', labels: full ? [['最大', good ? 'up' : 'down']] : [] });
  S.show(ring, u, 420, { r: good ? 17 : 21, flat: .36, foot: true, under: true, ramp }); S.during(360, () => { if (Math.random() < .6) S.grain({ kind: 'streak', len: 7, x: u.cx + rnd(-.45, .45) * u.w, y: good ? u.fy - rnd(0, 6) : u.my - u.tall * .5, vy: good ? rnd(-95, -50) : rnd(45, 90), size: 1.25, ms: rnd(240, 400), ramp }); }); u.flashTone = good ? '#ffe08a' : '#7a50c0'; u.flash = .6; S.to(u, { flash: 0 }, 320);
}
/** 回避と、聖樹の盾による無効化 */
function dodge(S, u, e, by) {
  S.keep(420); if (e.veil) { snd('ward', u); S.num(u, '無効', { tone: 'up' }); S.show(barrier, u, 420, { r: 18, ramp: RAMP.gold }); S.show(star, [u.cx - 9, u.my], 240, { r: 12, ramp: RAMP.gold }); S.burst(u.cx - 8, u.my, 12, { v: [30, 90], ramp: RAMP.gold }); return; }
  if (e.blind) { snd('evade', u, { rate: .8 }); S.num(u, '外れ', { tone: 'blind' }); S.show(gust, u, 260, { ramp: RAMP.dark }); return; }
  snd('evade', u); S.num(u, '回避', { tone: 'up' }); u.trail = true; const id = u.wince = (u.wince || 0) + 1, y = by ? 1 : 0; if (u.pose === 'hurt') u.pose = null; u.shake = 0; S.to(u, { dx: u.side === 'a' ? 13 : -13, alt: 5 + y, lean: 0, sx: 1, sy: 1 }, 90).then(async () => { await S.wait(130); u.trail = false; S.to(u, u.wince === id ? { dx: 0, alt: 0 } : { alt: 0 }, 150); }); S.dust(u.cx - 4, u.fy, 4); S.show(gust, u, 260, { ramp: RAMP.jade });
}
async function perish(S, u) {
  if (u.side === 'f') { S.keep(420); u.pose = 'hurt'; u.wince = (u.wince || 0) + 1; await S.wait(110); snd('vanish', u, { rate: u.big || S.B.foes[u.i].e.boss ? .7 : 1 }); u.ail = {}; S.to(u, { gone: 1.06 }, 560, ease.line).then(() => { u.hide = true; }); S.during(420, (t) => { if (Math.random() < .7) S.grain({ x: u.cx + rnd(-.4, .4) * u.w, y: u.fy - u.tall * (1 - t) + rnd(-4, 4), vx: rnd(-8, 8), vy: rnd(-46, -14), size: rnd(1, 2.5), ms: rnd(300, 620), ramp: RAMP.jade }); }); return; }
  S.keep(520); snd('collapse', u); u.wince = (u.wince || 0) + 1; u.shake = 0; u.pose = 'hurt'; await S.wait(170); u.pose = 'kneel'; await S.wait(190); u.ail = {}; u.pose = null; S.to(u, { dx: 0, lean: 0, sx: 1, sy: 1 }, 100); S.dust(u.cx, u.fy, 7); S.shake(1);
}
/** 状態異常にかかった瞬間 */
function onset(S, u, kind) {
  const { name, tone, sound } = AILS[kind]; S.keep(460); S.num(u, name, { tone }); snd(sound, u, { delay: .05 }); onsetFx(S, u, kind); u.flash = .9; S.to(u, { flash: 0 }, 380, ease.in);
}
function purify(S, u) { S.keep(320); snd('purge', u); S.num(u, '治療', { tone: 'heal' }); S.show(ring, u, 420, { r: 20, ramp: RAMP.ice }); S.show(pillar, u, 460, { w: 9, ramp: RAMP.ice, foot: true }); S.burst(u.cx, u.fy, 12, { a: -90, fan: 70, v: [20, 60], ramp: RAMP.ice, kind: 'plus', size: [2, 4] }); }

/** ターン終了時の処理（毒のダメージ、自然回復）。対象ごとに少しずらして表示する */
async function aftermath(S, seg, ui) { for (const b of seg.beats) { applyBeat(S, b, null, null, ui, {}); await S.wait(140); } await S.settle(); }

/* ---- 味方の通常攻撃。職業ごとに動きが異なる ---- */
const PLAIN = {
  async swordsman(c, i, rise) { const { S, u } = c, t = c.target(i), [x, y] = aim(u, t); await swing(S, u, { back: 70, rise }); S.show(arc, [x + 8, y], 250, { r: 25, from: rise ? 100 : -65, to: rise ? 285 : -235, w: 10, delay: -80 }); S.show(cut, [x - 6, y], 210, { a: rise ? 48 : 128, len: 42, delay: -30 }); S.burst(x - 5, y, 9, { a: rise ? -130 : 140, fan: 80, v: [50, 130], kind: 'streak', len: 6 }); c.hit(i); },
  async guard(c, i, rise) { const { S, u } = c, t = c.target(i), [x, y] = aim(u, t); S.to(u, { alt: 15 }, 110).then(() => S.to(u, { alt: 0 }, 70, ease.in)); await swing(S, u, { back: 120, down: 64, rise }); S.show(star, [x - 4, y - 2], 260, { r: 17, delay: -50 }); S.show(ring, [x - 4, t.fy], 300, { r: 24, flat: .3, under: true, ramp: RAMP.dust }); S.dust(x - 4, t.fy, 8); S.burst(x - 4, y, 9, { v: [50, 120], ramp: RAMP.bash }); c.hit(i, { heavy: .5 }); },
  async mage(c, i, rise) { const { S, u } = c, t = c.target(i), [x, y] = aim(u, t); await swing(S, u, { back: 90, down: 70, rise }); S.show(star, [x - 3, y - 4], 220, { r: 11, points: 6, delay: -40 }); S.show(arc, [x + 7, y - 2], 220, { r: 19, w: 6, ramp: RAMP.volt, delay: -60 }); S.burst(x - 3, y - 4, 7, { v: [30, 90], ramp: RAMP.volt }); c.hit(i); },
  async healer(c, i) { const { S, u } = c, t = c.target(i), [x, y] = aim(u, t), a = u.ax; u.pose = 'ready'; u.wa = -90; await S.to(u, { ax: a + 6, lean: -.1 }, 80); snd('swing', u, { rate: 1.3 }); u.pose = 'strike'; S.to(u, { ax: a - 6, lean: .2 }, 55); await S.wait(38); S.show(thrust, [x - 4, y], 210, { delay: -40 }); S.show(cut, [x - 4, y], 190, { a: 100, len: 22, w: 2, delay: -40 }); S.burst(x - 6, y, 8, { a: 180, fan: 60, v: [60, 140], kind: 'streak', len: 5 }); c.hit(i); S.to(u, { ax: a }, 120); },
};
Object.assign(PLAIN, { dual: twinPlain, reaper: scythePlain });
/** 遠くから攻撃する職業 */
const FAR = { archer: bowPlain, summoner: tomePlain };
/* ---- 行動の一覧。スキル、敵の技の名称ごと。該当がない場合は、種類ごとの動きを使用する ---- */
export const MOVES = {
  /** 通常攻撃と、専用の動きがない物理攻撃。chain は、同じ人物の連続攻撃（追い討ち） */
  async attack(c) {
    const { S, u } = c; if (u.side === 'f') return MOVES.flap(c); const t = c.target(); if (!t) return;
    if (u.src.job in FAR) { for (let i = 0; i < c.count; i++) { await FAR[u.src.job](c, i); await S.wait(i < c.count - 1 ? 60 : 200); } return; }
    if (c.chain) { const [x, y] = reach(u, t); S.show(star, [u.cx - 4, u.my - 6], 180, { r: 8, points: 4 }); if (Math.hypot(x - u.cx, y - u.fy) > 24) await rush(S, u, t, { ms: 170 }); else { u.pose = 'ready'; await S.to(u, { ax: u.ax + 9 }, 70); u.trail = true; await S.to(u, { ax: u.ax - 9 }, 60, ease.in); u.trail = false; } } else await rush(S, u, t);
    for (let i = 0; i < c.count; i++) { await PLAIN[u.src.job](c, i, (i + (c.chain ? 1 : 0)) % 2 === 1); await S.wait(i < c.count - 1 ? 100 : 150); }
  },
  async power(c) {
    const { S, u } = c, t = c.target(); snd('focus', u); u.pose = 'ready'; u.wa = 45; S.to(u, { ax: -8, sy: .92, sx: 1.05 }, 120); S.show(circle, u, 320, { foot: true, under: true, ramp: RAMP.cut, r: 14 });
    S.during(230, () => { const [x, y] = S.hand(u, 12), a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18, vx: -Math.cos(a) * 85, vy: -Math.sin(a) * 85, ms: 200, size: 2 }); }); S.show((g, x, y, k) => { const [X, Y] = S.hand(u, 14); star(g, X, Y, k, { r: 9, points: 4, ramp: RAMP.cut }); }, u, 260, { delay: 130 }); await S.wait(290);
    const [x0, y0] = reach(u, t, -1); u.trail = true; u.sy = 1; u.sx = 1; u.pose = 'win'; u.wa = 30; S.to(u, { wa: 62, lean: -.12 }, 200); snd('leap', u); snd('sweep', u, { delay: .13 }); await jump(S, u, x0, y0, 250, 34, ease.both); u.trail = false;
    for (let i = 0; i < c.count; i++) { const [x, y] = aim(u, c.target(i)); if (i) await swing(S, u, { back: 60, rise: i % 2 === 1 }); else { S.to(u, { wa: -128, lean: .22 }, 80); u.pose = 'strike'; await S.wait(26); } S.show(arc, [x + 9, y - 2], 330, { r: 34, from: -95, to: -260, w: 15, delay: -110 }); S.show(cut, [x - 5, y], 300, { a: 118, len: 64, w: 5, delay: -40 }); S.show(ring, [x - 5, t.fy], 340, { r: 32, flat: .3, under: true, ramp: RAMP.cut }); S.dust(x - 5, t.fy, 12); S.burst(x - 5, y, 18, { v: [70, 190], kind: 'streak', len: 9 }); S.light('#eafff6', .22, 130); c.hit(i, { heavy: 1.2 }); await S.wait(i < c.count - 1 ? 90 : 230); }
  },
  /** 敵の間を回転しながら駆け抜け、触れた順に命中させる */
  async whirl(c) {
    const { S, u } = c, first = c.target(); if (!first) return; const span = 105 * c.count + 330; if (!c.chain) { await rush(S, u, first, { ms: 210, gap: 5 }); u.pose = 'ready'; u.wa = 70; await S.to(u, { sy: .9, lean: -.12 }, 90); }
    u.pose = 'strike'; u.wa = -90; u.lean = 0; u.sy = 1; u.trail = true; const fast = S.R; snd('spin', u, { rate: 620 / span }); S.show(whirl, u, span, { r: 25 }); S.during(span - 90, () => { u.flip = Math.cos((S.R - fast) / 26) >= 0 ? 1 : -1; if (Math.random() < .5) S.burst(u.cx, u.my + 4, 1, { r: 18, v: [20, 60], kind: 'streak', len: 6 }); if (Math.random() < .35) S.dust(u.cx, u.fy, 1); });
    for (let i = 0; i < c.count; i++) { const t = c.target(i); await go(S, u, t.cx + 7, t.fy + 2, 95, ease.both); S.show(cut, [t.cx, t.my], 210, { a: 170 + i * 25, len: 46, w: 3.5, delay: -40 }); S.burst(t.cx, t.my, 9, { v: [60, 140], kind: 'streak', len: 6 }); c.hit(i, { heavy: .3 }); await S.wait(28); }
    await go(S, u, u.cx - 8, u.fy, 140, ease.out); u.flip = 1; u.trail = false; S.dust(u.cx - 4, u.fy, 6); await S.wait(120);
  },
  async flame(c) {
    const { S, u } = c, t = c.target(); u.pose = 'ready'; u.wa = 45; snd('kindle', u); S.to(u, { ax: -8 }, 120); S.to(S, { dim: .25 }, 160);
    S.during(760, () => { const [x, y] = S.hand(u, rnd(3, 15)); for (let i = 0; i < 2; i++) S.grain({ x: x + rnd(-1, 1), y, vx: rnd(-6, 16), vy: rnd(-46, -14), size: rnd(2, 4), end: .5, ms: rnd(160, 340), ramp: RAMP.fire }); }); S.show((g) => { const [x, y] = S.hand(u, 10); glow(g, x, y, 17, '#e2502c', .7); }, u, 760); await S.wait(270);
    await rush(S, u, t, { ms: 210 });
    for (let i = 0; i < c.count; i++) { const v = c.target(i), [x, y] = aim(u, v); if (i && v !== c.target(i - 1)) await rush(S, u, v, { ms: 150 }); await swing(S, u, { back: 70, rise: i % 2 === 1 }); S.show(arc, [x + 8, y], 310, { r: 28, w: 13, ramp: RAMP.fire, delay: -100 }); S.show(flame, [x - 5, v.fy + 1], 520, { h: v.tall * .8 + 18, w: 13 }); S.burst(x - 5, y, 18, { a: -90, fan: 200, v: [40, 130], gy: 60, ms: [320, 640], ramp: RAMP.fire }); S.light('#ff9a3c', .2, 180); c.hit(i, { heavy: .7 }); await S.wait(i < c.count - 1 ? 90 : 210); } lift(S);
  },
  /** 盾を構えて体当たりする */
  async smash(c) {
    const { S, u } = c, t = c.target(); u.pose = 'ready'; await S.to(u, { ax: 6, lean: -.1, sy: .94 }, 130); u.sy = 1; await rush(S, u, t, { ms: 210, gap: 9 }); u.pose = 'strike'; u.bare = true; u.trail = true; snd('swing', u, { rate: .7 }); await S.to(u, { ax: u.ax - 12, lean: .26 }, 62, ease.in); u.trail = false;
    for (let i = 0; i < c.count; i++) { const v = c.target(i), [x, y] = aim(u, v); if (i && v !== t) { if (i === 1) { S.show(ring, [t.cx, t.fy], 460, { r: 96, flat: .34, under: true, w: 6, ramp: RAMP.bash }); S.shake(3); } const [a, b] = [t.cx, t.fy - 6]; for (let k = 0; k < 5; k++) S.dust(a + (v.cx - a) * k / 5, b + (v.fy - b) * k / 5 + 5, 2); await S.wait(80); S.show(star, [v.cx, v.my], 300, { r: 19, turn: .4 }); S.burst(v.cx, v.my, 12, { v: [60, 150], ramp: RAMP.bash, kind: 'streak', len: 7 }); c.hit(i, { heavy: .7 }); await S.wait(i < c.count - 1 ? 30 : 200); continue; } if (i) { await S.to(u, { ax: u.ax + 10 }, 70); await S.to(u, { ax: u.ax - 10 }, 55, ease.in); } S.show(barrier, [x + 3, y], 260, { r: 17 }); S.show(star, [x - 3, y], 320, { r: 23, turn: .4, delay: -60 }); S.show(ring, [x - 3, y], 340, { r: 29, w: 4 }); S.burst(x - 3, y, 14, { a: 180, fan: 150, v: [70, 170], ramp: RAMP.bash, kind: 'streak', len: 8 }); S.dust(u.cx + 4, u.fy, 8); c.hit(i, { heavy: 1.1 }); await S.wait(i < c.count - 1 ? 90 : 190); } u.bare = false;
  },
  async fire(c) {
    const { S, u } = c, n = c.count; await chant(c, RAMP.fire, 260); const from = S.hand(u, 16); S.show(orb, from, 260, { r: 6 }); await S.wait(250); release(S, u);
    await Promise.all(c.beats.map(async (_, i) => { await S.wait(i * 105); const t = c.target(i), to = [t.cx, t.my]; snd('shot', u); await toss(S, [from[0] - 6, from[1] + 8], to, 250, 16, (g, x, y, k, s) => { orb(g, x, y, 1, { r: 4.5 }, s); for (let j = 0; j < 2; j++) S.grain({ x: x + rnd(-2, 2), y: y + rnd(-2, 2), vx: rnd(10, 50), vy: rnd(-22, 12), size: rnd(2, 4), end: .5, ms: rnd(160, 340), ramp: RAMP.fire }); }); S.show(flame, [t.cx, t.fy + 1], 620, { h: t.tall * .8 + 24, w: t.w * .28 + 8 }); S.show(ring, to, 320, { r: 26, ramp: RAMP.fire }); S.burst(...to, 20, { v: [40, 150], gy: 90, ms: [320, 680], ramp: RAMP.fire }); S.light('#ff8a3c', n > 1 ? .12 : .24, 200); c.hit(i, { heavy: .6 }); })); lift(S); await S.wait(300);
  },
  async ice(c) {
    const { S, u } = c; await chant(c, RAMP.ice, 380); release(S, u); S.light('#bfe6ff', .16, 260); S.during(480, () => { for (let j = 0; j < 2; j++) S.grain({ kind: 'puff', x: rnd(20, 200), y: rnd(98, 134), vx: rnd(-70, -30), size: rnd(2, 4.5), ms: rnd(260, 520), ramp: RAMP.ice, under: true }); }); await S.wait(120);
    for (let i = 0; i < c.count; i++) { const t = c.target(i); S.show(spikes, [t.cx, t.fy], 620, { h: t.tall * .7 + 14, w: t.w * .42, n: t.big ? 10 : 6 }); S.dust(t.cx, t.fy, 5, { ramp: RAMP.ice }); await S.wait(75); c.hit(i, { heavy: .4 }); S.wait(360).then(() => { snd('shatter', t); S.burst(t.cx, t.my + 4, 18, { v: [30, 110], gy: 190, ms: [300, 620], ramp: RAMP.ice, size: [1.5, 3.5] }); }); await S.wait(95); } lift(S); await S.wait(300);
  },
  async volt(c) {
    const { S, u } = c, t = c.target(); await chant(c, RAMP.volt, 330, .62); snd('spark', t, { v: .7 }); S.show((g, x, y, k, o, s) => crackle(g, x, y, t.w, 8, Math.floor(s / 50), RAMP.volt, 3), [t.cx, t.fy - 2], 190); release(S, u); await S.wait(170);
    for (let i = 0; i < c.count; i++) { const v = c.target(i); S.show(bolt, [v.cx, v.fy], 520, { w: 4 }); S.show(ring, [v.cx, v.fy], 380, { r: 36, flat: .3, under: true, ramp: RAMP.volt }); S.show((g, x, y, k, o, s) => crackle(g, x, y, v.w * 1.2, v.tall, Math.floor(s / 45), RAMP.volt, 4), v, 420, { delay: 120 }); S.burst(v.cx, v.fy - 2, 16, { a: -90, fan: 170, v: [60, 170], gy: 160, ramp: RAMP.volt, kind: 'streak', len: 7 }); S.light('#fff8d0', .34, 220); c.hit(i, { heavy: 1.3 }); await S.wait(i < c.count - 1 ? 130 : 330); } lift(S); await S.wait(80);
  },
  async venom(c) {
    const { S, u } = c, t = c.target(); u.bare = true; u.pose = 'ready'; await S.to(u, { ax: -8, lean: -.12 }, 200); snd('cork', u); S.show(pic, [u.cx + 6, u.my - 8], 120, { name: 'bottle' }); await S.wait(110); u.pose = 'strike'; snd('swing', u, { rate: .85 }); S.to(u, { lean: .18, ax: -16 }, 90);
    await toss(S, [u.cx - 9, u.my], [t.cx, t.my], 340, 34, (g, x, y, k) => { drawPic(g, 'bottle', x, y, -k * 9); if (Math.random() < .5) S.grain({ x, y, vy: rnd(5, 20), size: 1.5, ms: 260, ramp: RAMP.poison }); }); S.burst(t.cx, t.my, 14, { v: [40, 130], gy: 220, ramp: RAMP.guard, size: [1, 2] }); S.show(cloud, [t.cx, t.my + 3], 760, { r: t.w * .5 }); S.burst(t.cx, t.my, 12, { kind: 'bubble', v: [12, 46], drag: 2, gy: -30, size: [1, 3], ms: [420, 860], ramp: RAMP.poison }); c.hit(0); await S.wait(260); u.bare = false;
  },
  async heal(c) { const { S, u } = c, t = c.target() || u; await chant(c, RAMP.heal, 330, .2); snd('heal', t); soothe(S, t, true); await S.wait(210); c.hit(0); for (let i = 1; i < c.count; i++) { const v = c.target(i); S.wait(i * 70).then(async () => { await toss(S, [t.cx, t.my], [v.cx, v.my], 190, 12, (g, x, y) => { glow(g, x, y, 8, '#8fe06a', .8); S.grain({ kind: 'leaf', x, y, vy: rnd(5, 20), size: 3.5, end: 1.5, ms: 320, ramp: RAMP.heal }); }); soothe(S, v); c.hit(i); }); } await S.wait(260 + (c.count > 1 ? 190 + c.count * 70 : 0)); lift(S); },
  async healall(c) { const { S, u } = c; await chant(c, RAMP.heal, 400, .28); snd('soothe', u); S.show(ring, PARTY, 520, { r: 58, flat: .8, ramp: RAMP.heal, w: 4 }); S.light('#d8ffb0', .14, 320); for (let i = 0; i < c.count; i++) { soothe(S, c.target(i)); S.wait(190).then(() => c.hit(i)); await S.wait(85); } await S.wait(380); lift(S); },
  async revive(c) {
    const { S, u } = c, t = c.target(); await chant(c, RAMP.holy, 380, .5); snd('revive', t); S.show(pillar, t, 960, { foot: true, w: 17, ramp: RAMP.holy }); S.show(circle, t, 960, { foot: true, under: true, r: 18, ramp: RAMP.holy }); S.during(700, () => { if (Math.random() < .4) S.grain({ kind: 'leaf', x: t.cx + rnd(-13, 13), y: t.fy - rnd(44, 80), vx: rnd(-6, 6), vy: rnd(26, 50), wave: 16, size: 4, end: 2, ms: rnd(600, 900), ramp: RAMP.holy }); }); await S.wait(420);
    S.light('#fffbe0', .26, 320); c.hit(0); t.pose = 'kneel'; S.to(t, { alt: 7 }, 260).then(() => { t.pose = null; S.to(t, { alt: 0 }, 220, ease.in); }); await S.wait(420); lift(S);
  },
  async taunt(c) {
    const { S, u } = c; u.pose = 'run'; await S.to(u, { ax: -20 }, 170); u.pose = 'win'; u.wa = 0;
    for (let i = 0; i < 2; i++) { await S.to(u, { sy: 1.05, alt: 4 }, 70); S.to(u, { sy: .94, alt: 0 }, 60); await S.wait(60); snd('clang', u, { rate: 1 + i * .06 }); S.show(ring, [u.cx - 3, u.my], 380, { r: 34 + i * 14, w: 3.5, ramp: RAMP.bash }); S.show(star, [u.cx - 7, u.my], 200, { r: 10 }); S.dust(u.cx, u.fy, 5); S.shake(1.2); await S.wait(70); }
    u.sy = 1; snd('rouse', S.F.find((f) => f.hp > 0)); for (const f of S.F) if (f.hp > 0) { S.show(pic, [f.cx + f.w * .15, f.top - 6], 560, { name: 'notice', pop: true }); S.to(f, { alt: 4 }, 80).then(() => S.to(f, { alt: 0 }, 90, ease.in)); } c.hit(0); await S.wait(420);
  },
  async cover(c) {
    const { S, u } = c; u.pose = 'run'; await S.to(u, { ax: -16 }, 150); u.pose = 'cast'; snd('ward', u); S.show(circle, u, 720, { foot: true, under: true, ramp: RAMP.guard }); S.show(ring, u, 420, { r: 54, ramp: RAMP.guard }); S.light('#8fb0f0', .15, 260); await S.wait(160);
    for (const a of S.front()) if (a.hp > 0) { S.show(barrier, a, 760, { r: 17 }); S.burst(a.cx, a.my, 5, { r: 12, v: [5, 24], ramp: RAMP.guard }); await S.wait(55); } c.hit(0); await S.wait(330); for (let i = 1; i < c.count; i++) { soothe(S, c.target(i)); c.hit(i); await S.wait(80); }
  },
  async guard({ S, u }) { snd('brace', u); S.to(u, { sy: .92, sx: 1.05 }, 80); S.show(barrier, u, 460, { r: 15, ox: -6 }); S.burst(u.cx - 7, u.my, 6, { v: [12, 40], ramp: RAMP.guard }); await S.wait(260); S.to(u, { sy: 1, sx: 1 }, 110); },
  /** 麻痺して動けない */
  async stun(c) { const { S, u } = c; snd('spark', u); if (u.gone > 0 && u.hp > 0) S.to(u, { gone: 0 }, 200); u.shake = 1.5; S.show((g, x, y, t, o, s) => crackle(g, x, y, u.w * 1.2, u.tall, Math.floor(s / 45), RAMP.volt, 5), u, 480); S.show(ring, u, 380, { r: 21, ramp: RAMP.volt }); S.burst(u.cx, u.my, 12, { v: [40, 110], ramp: RAMP.volt, kind: 'streak', len: 6 }); u.flashTone = '#ffe04a'; u.flash = .8; S.to(u, { flash: 0 }, 420); S.num(u, '麻痺', { tone: 'volt' }); c.hit(0); await S.wait(440); u.shake = 0; },
  async fail(c) { const { S, u } = c; u.pose = 'cast'; await S.wait(180); snd('fizzle', u); S.burst(u.cx - 6, u.my - 8, 6, { v: [10, 30], ramp: RAMP.stone, kind: 'puff' }); u.pose = null; c.hit(0); await S.wait(380); },
  async wait(c) { await c.S.wait(200); },

  /* ---- 敵の技 ---- */
  /** 1段ごとに飛びかかり、噛みつく。連続噛みは2度繰り返す */
  async bite(c) {
    const { S, u } = c; u.trailTone = '#7fa88a'; snd('growl', u);
    for (let i = 0; i < c.count; i++) { const t = c.target(i), [x, y] = reach(u, t, -3); if (i) { await S.to(u, { ax: u.ax - 16, alt: 5, sy: .94 }, 95); S.to(u, { alt: 0 }, 50); } else await S.to(u, { ax: -7, sy: .86, sx: 1.08, lean: -.08 }, 140); u.sy = 1; u.sx = 1; u.trail = true; u.lean = .14; snd('leap', u, { rate: i ? 1.6 : 1.25, v: .8 }); S.dust(u.cx - 8, u.fy, 5); S.show(fangs, [t.cx - 1, t.my], 270, { delay: i ? 0 : 95, size: .9 }); await jump(S, u, x, y, i ? 95 : 190, i ? 7 : 20, ease.both); u.trail = false; S.burst(t.cx, t.my, 8, { v: [40, 110], ramp: RAMP.bash, kind: 'streak', len: 5 }); c.hit(i); S.to(u, { lean: 0 }, 90); await S.wait(i < c.count - 1 ? 95 : 150); }
  },
  twin: (c) => MOVES.bite(c),
  async horn(c) {
    const { S, u } = c, t = c.target(), big = u.big, [x, y] = reach(u, t, big ? 2 : -2); u.trailTone = big ? '#d6dcc0' : '#5fe0a8'; for (let i = 0; i < 2; i++) { S.to(u, { ax: -6 - i * 3, lean: .1 }, 90); snd('hoof', u, { rate: big ? .8 : 1.2 }); S.dust(u.cx - u.w * .3, u.fy, big ? 6 : 3); await S.wait(105); }
    u.trail = true; snd('dash', u, { rate: big ? .7 : 1 }); S.during(200, () => S.dust(u.cx - u.w * .3, u.fy, 1)); await go(S, u, x, y, 215, ease.in); u.trail = false; S.to(u, { lean: -.16, turn: big ? -7 : -11 }, 80); S.show(arc, [t.cx - 2, t.my - 2], 270, { r: big ? 28 : 21, from: 110, to: -70, w: big ? 11 : 8, ramp: RAMP.bash, delay: -90 }); S.show(star, [t.cx, t.my], 230, { r: big ? 18 : 12 }); S.burst(t.cx, t.my, 10, { a: -90, fan: 120, v: [50, 140], ramp: RAMP.bash }); c.hit(0, { heavy: big ? 1.3 : .4, toss: big ? 30 : 11 }); await S.wait(120); S.to(u, { lean: 0, turn: 0 }, 140); await S.wait(150);
  },
  gore: (c) => MOVES.horn(c),
  async harden(c) { const { S, u } = c; snd('shell', u); await S.to(u, { sy: .82, sx: 1.08 }, 130); u.flashTone = '#c8ffe0'; u.flash = .7; S.to(u, { flash: 0 }, 420); S.show(barrier, u, 620, { r: u.w * .62, ramp: RAMP.jade }); S.burst(u.cx, u.my, 10, { r: 14, v: [5, 28], ramp: RAMP.jade }); c.hit(0); await S.wait(380); S.to(u, { sy: 1, sx: 1 }, 160); },
  /** 石を浮かべ、続けて撃ち出す。最後の石でダメージを表示する */
  async pebble(c) {
    const { S, u } = c, t = c.target(), p = [[-13, -30], [2, -38], [16, -29]].map(([a, b]) => [u.cx + a * u.w / 32, u.fy + b]); snd('levitate', u); S.to(u, { alt: 4 }, 200); S.show(circle, u, 420, { foot: true, under: true, ramp: RAMP.stone, oy: 4 });
    p.forEach((q, i) => S.show((g, x, y, k) => drawPic(g, 'rock', x, y + (1 - ease.out(Math.min(1, k * 1.8))) * 30, k * 3), q, 300 + i * 70)); S.dust(u.cx, u.fy + 4, 8, { ramp: RAMP.stone }); await S.wait(300);
    await Promise.all(p.map(async (q, i) => { await S.wait(i * 70); snd('swing', u, { rate: 1.3 + i * .1, v: .6 }); await toss(S, q, [t.cx, t.my], 170, 5, (g, x, y, k) => { drawPic(g, 'rock', x, y, k * 7); S.grain({ x, y, size: 1.5, ms: 160, ramp: RAMP.stone }); }); S.burst(t.cx, t.my, 7, { v: [30, 100], gy: 180, ramp: RAMP.stone }); if (i < 2) { S.shake(.6); snd('rock', t, { v: .7 }); } else { S.show(star, [t.cx, t.my], 220, { r: 13 }); c.hit(0); } })); S.to(u, { alt: 0 }, 180); await S.wait(170);
  },
  async gaze(c) {
    const { S, u } = c, t = c.target(), eye = [u.cx + 3, u.my - 1]; snd('stare', u); S.to(S, { dim: .45 }, 180); S.show((g, x, y, k, o, s) => { for (const d of [-4, 5]) { glow(g, x + d, y, 5 + Math.sin(s / 40) * 2 + k * 5, '#5fe0a8', 1); dot(g, x + d, y, 2, '#ffffff'); } }, eye, 620); await S.wait(300);
    snd('beam', u); S.show(beam, eye, 330, { x1: t.cx, y1: t.my - 3, w: 4 }); await S.wait(110); t.flashTone = '#a4b2a8'; S.show(ring, t, 300, { r: 18, ramp: RAMP.jade }); c.hit(0); t.flashTone = '#a4b2a8'; await S.wait(260); lift(S);
  },
  async flap(c) {
    const { S, u } = c, t = c.target(); if (!t) return; const [x, y] = reach(u, t, 2); u.trailTone = '#c79bf0'; snd('wings', u); S.during(620, (k) => { u.sx = 1 - Math.abs(Math.sin(k * 24)) * .3; }); await S.to(u, { alt: 20, ax: -8 }, 200); u.trail = true; u.lean = .2; S.to(u, { alt: 3 }, 200, ease.in); await go(S, u, x, y, 210, ease.in); u.trail = false; S.show(gust, [t.cx - 3, t.my], 340, {}); S.burst(t.cx - 4, t.my, 12, { a: 0, fan: 100, v: [30, 110], ramp: RAMP.scale }); c.hit(0); S.to(u, { lean: 0 }, 120); await S.wait(200); u.sx = 1; S.to(u, { alt: 0 }, 120);
  },
  /** 燐粉を右へ流し、届いた順に命中させる */
  async powder(c) {
    const { S, u } = c; snd('wings', u, { v: .8 }); snd('powder', u, { delay: .1 }); S.to(u, { ax: 34, ay: -8, alt: 16 }, 260); S.during(760, (k) => { u.sx = 1 - Math.abs(Math.sin(k * 26)) * .3; for (let i = 0; i < 2; i++) S.grain({ x: u.cx + rnd(-6, 12), y: u.my + rnd(-14, 14), vx: rnd(120, 230), vy: rnd(-22, 32), wave: 26, size: rnd(1.5, 3.5), end: 1, ms: rnd(520, 900), ramp: RAMP.scale }); if (Math.random() < .22) S.grain({ kind: 'puff', x: u.cx + 14, y: u.my + rnd(-12, 22), vx: rnd(120, 200), size: rnd(3, 6), ms: 720, ramp: RAMP.poison }); }); await S.wait(480);
    for (let i = 0; i < c.count; i++) { const t = c.target(i); S.show(cloud, t, 460, { r: 10, n: 6 }); c.hit(i); await S.wait(95); } await S.wait(170); u.sx = 1; S.to(u, { alt: 0 }, 160);
  },
  /** 光線で、隊の端から端までを薙ぎ払う */
  async ray(c) {
    const { S, u } = c, eye = () => [u.cx + 7, u.my + 5]; snd('gather', u); S.to(S, { dim: .55 }, 240); S.to(u, { alt: 9 }, 260); S.during(400, () => { const [x, y] = eye(), a = rnd(0, 6.28); S.grain({ x: x + Math.cos(a) * 26, y: y + Math.sin(a) * 26, vx: -Math.cos(a) * 95, vy: -Math.sin(a) * 95, ms: 260, size: 2, ramp: RAMP.jade }); }); S.show((g, x, y, k, o, s) => orb(g, ...eye(), k, { r: 6, ramp: RAMP.jade }, s), u, 430); await S.wait(420);
    const f = c.target(0), p = { x: f.cx - 4, y: f.my - 26 }, ms = 170 + c.count * 95; snd('ray', u); S.show((g, x, y, k, o, s) => { beam(g, ...eye(), k, { x1: p.x, y1: p.y, w: 7 }, s); S.grain({ x: p.x, y: p.y, vx: rnd(-50, 70), vy: rnd(-90, -10), gy: 160, size: 2, ms: 300, ramp: RAMP.jade }); }, u, ms); S.light('#c8ffe0', .2, 240); await S.to(p, { y: f.my }, 100, ease.line);
    for (let i = 0; i < c.count; i++) { const t = c.target(i); if (i) await S.to(p, { x: t.cx - 4, y: t.my }, 85, ease.line); S.show(star, [t.cx, t.my], 240, { r: 13, ramp: RAMP.jade }); c.hit(i, { heavy: .2 }); } S.to(p, { y: p.y + 30 }, 120); await S.wait(200); lift(S); S.to(u, { alt: 0 }, 200);
  },
  /** 対象の頭上へ跳び、押し潰す */
  async crush(c) {
    const { S, u } = c, t = c.target(); u.trailTone = '#a4b2a8'; await S.to(u, { sy: .86, sx: 1.08 }, 130); snd('leap', u, { rate: .75, v: 1.3 }); u.sy = 1; u.sx = 1; u.trail = true; S.to(u, { alt: 62 }, 250); await go(S, u, t.cx, t.fy + 1, 270, ease.both); snd('sweep', u, { rate: .9 }); await S.wait(90); await S.to(u, { alt: 6 }, 95, ease.in3); u.trail = false;
    S.show(ring, [t.cx, t.fy], 420, { r: 44, flat: .3, under: true, ramp: RAMP.dust, w: 4 }); S.show(star, [t.cx, t.my], 260, { r: 22, delay: -50 }); S.dust(t.cx, t.fy, 16, { v: [20, 70] }); c.hit(0, { heavy: 1.6 }); t.sy = .7; await S.wait(170); S.to(u, { alt: 18 }, 140); await S.wait(110);
  },
  /** 前脚を振り上げて踏み下ろし、地を走る衝撃を順に届かせる */
  async stomp(c) {
    const { S, u } = c; snd('sweep', u, { rate: .7, v: .8 }); S.to(u, { turn: -15, alt: 9 }, 270); await S.wait(330); await S.to(u, { turn: 3, alt: 0 }, 85, ease.in3); const x = u.cx + u.w * .3, y = u.fy; snd('quake', u); S.shake(5); S.stop(60); S.show(ring, [x, y], 520, { r: 74, flat: .26, under: true, ramp: RAMP.dust, w: 5 }); S.show(ring, [x, y], 420, { r: 46, flat: .26, under: true, ramp: RAMP.bash, w: 4 }); S.dust(x, y, 16, { v: [20, 80] }); S.to(u, { turn: 0 }, 160);
    S.during(330, (k) => { const X = x + (285 - x) * k; for (const h of [84, 104, 126]) if (Math.random() < .6) S.dust(X + rnd(-6, 6), h + rnd(-4, 4), 2, { v: [20, 60], ramp: Math.random() < .5 ? RAMP.dust : RAMP.stone }); }); await S.wait(200); for (let i = 0; i < c.count; i++) { S.dust(c.target(i).cx, c.target(i).fy, 7, { v: [20, 60] }); c.hit(i, { heavy: .4, toss: 10 }); await S.wait(70); } await S.wait(170);
  },
  async bloom(c) { const { S, u } = c; snd('bloom', u); S.to(S, { dim: .22 }, 200); S.during(620, () => { const a = S.R / 170 + rnd(-.4, .4); S.grain({ kind: 'leaf', x: u.cx + Math.cos(a) * u.w * .55, y: u.my + Math.sin(a) * 12, vy: rnd(-46, -18), size: 5, end: 2, ms: 560, ramp: RAMP.heal }); }); S.show(pillar, u, 760, { foot: true, w: u.w * .5 }); S.show(circle, u, 760, { foot: true, under: true, r: u.w * .55, ramp: RAMP.heal }); await S.wait(400); c.hit(0); await S.wait(300); lift(S); },
  /** 専用の動きがない敵の術 */
  async magic(c) { const { S, u } = c; snd('hex', u); S.show(circle, u, 420, { foot: true, under: true, ramp: RAMP.jade }); await S.wait(320); for (let i = 0; i < c.count; i++) { S.show(star, c.target(i), 260, { ramp: RAMP[c.act.elem] || RAMP.bash }); c.hit(i); await S.wait(110); } await S.wait(140); },
  async buff(c) { snd('ward', c.u, { v: .8 }); c.S.show(ring, c.u, 420, { ramp: RAMP.guard }); await c.S.wait(180); c.hit(0); await c.S.wait(240); },
};
MOVES.cast = MOVES.fire;
Object.assign(MOVES, KIT_MOVES, FOE_MOVES, ARTS, GRAND, ARCHER, SUMMONER, SPIRIT_MOVES, DUAL, REAPER, EPIC_MOVES, GEAR_MOVES, ITEM_MOVES, REAR_MOVES, FUSE_MOVES, FUSE_HUNT, FUSE_EDGE, APEX_MOVES);

/** 逃走。右を向いて走り去る。失敗した場合は、途中で転び、元の位置へ戻る */
async function flee(S, e, ui) {
  const l = S.A.filter((a) => a.hp > 0); snd('flee', l[0], e.ok ? {} : { rate: 1.3 }); l.forEach((a) => { a.pose = 'run'; a.bare = true; a.flip = -1; a.lean = .14; S.to(a, { ax: e.ok ? 110 : 26 }, e.ok ? 620 : 260, ease.in); }); S.during(e.ok ? 480 : 220, () => { const a = l[Math.floor(Math.random() * l.length)]; S.dust(a.cx, a.fy, 1); }); await S.wait(e.ok ? 380 : 270); ui.say(e.ok ? '戦闘から離脱しました。' : '逃走に失敗しました。');
  if (e.ok) return S.wait(420); snd('trip', l[0]); l.forEach((a) => { a.pose = 'kneel'; a.lean = 0; S.dust(a.cx, a.fy, 4); }); await S.wait(300); l.forEach((a) => { a.flip = 1; a.bare = false; home(S, a); }); await S.wait(240);
}
