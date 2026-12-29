// 技の実演。隊の写しと練習用の敵を配置し、戦闘と同じ計算と動きで1度だけ使用する。実際のHPやTPには影響しない
import { app } from './app.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, takeTurn, trade } from './battle.js';
import { newChar, derive } from './chars.js';
import { JOBS, SKILLS, ELEMENTS } from './data.js';
import { keepOf } from './skills-rear.js';
import { skillOf } from './powers.js';
import { party } from './state.js';
import { FRONT, BP } from './rules.js';
import { SPIRITS } from './spirits.js';
import { loadFoes, loadReaper } from './gfx.js';
import { loadEpic } from './epic.js';
import { makeRng } from './rng.js';

const FOES = ['wolf', 'beetle', 'mask'], SPOTS = [[122, 112], [62, 130], [70, 94]], rng = makeRng();
/** 実演で前衛に立つ4人。c を必ず含める。不足する場合は、見本の仲間で補う */
export function troupe(c) {
  const all = party(app.g), mates = all.filter((x) => x !== c).slice(0, FRONT - 1), l = all.filter((x) => x === c || mates.includes(x)); if (!l.includes(c)) l.unshift(c);
  for (const job in JOBS) if (l.length < FRONT && !l.some((x) => x.job === job)) l.push(newChar(-1 - l.length, '仲間', job)); while (l.length < FRONT) l.push(newChar(-1 - l.length, '仲間', 'guard'));
  return l;
}
/** 実演の対象となるスキル。常時発動のスキルは、動きがないため対象外 */
export const playable = (s) => s.type !== 'passive';
/** 実演の準備。size は舞台の行数と下端（arena.js の makeArena を参照）。view は表示する canvas、frame(時刻) は毎回の描画、play() は1度の実演。peak を指定すると、最大まで習得し、3段階のブーストで使用した場合（真価）を表示する */
export function makeDemo(c, id, size, peak = false) {
  if (SKILLS[id].type === 'rear') return rearDemo(c, id, size);
  const base = SKILLS[id], lv = peak ? base.max : Math.max(1, c.skills[id] || 0), known = base.fuse ? Object.fromEntries(base.fuse.map((k) => [k, SKILLS[k].max])) : { [id]: lv }, s = skillOf(derive(c), id, lv), cast = troupe(c), me = cast.indexOf(c), down = s.type === 'revive' || s.type === 'miracle';
  const P = cast.map((x, i) => { const t = structuredClone(x), d = derive(t); return { ...t, ail: {}, tp: i === me ? 999 : Math.floor(d.tp * .3), hp: i === me ? Math.ceil(d.hp * .8) : down && i !== (me ? 0 : 1) ? 0 : Math.ceil(d.hp * (s.type === 'heal' ? .3 : .7)), skills: i === me ? { ...t.skills, ...known } : t.skills, drill: i === me }; });
  const B = makeBattle(P, FOES, rng, {}); for (const f of B.foes) { f.hp = f.max = 99999; f.e = { ...f.e, mod: {} }; } // 弱点と耐性は、実演では明かさない
  B.queue = [B.allies[me]]; if (peak) B.allies[me].bp = BP.max; const S = makeArena(P, B, SPOTS, undefined, size); for (const u of [...S.A, ...S.F]) u.ox = 0;
  const target = s.target === 'foe' ? 0 : s.target === 'dead' || s.other ? P.findIndex((x, i) => i !== me && (x.hp <= 0) === (s.target === 'dead')) : me;
  const mute = { say() {}, status() {}, nameOf: () => '' }, cut = (ev) => { const i = ev.findIndex((e, n) => n && e.t === 'act'); return i < 0 ? ev : ev.slice(0, i); };
  /** 召喚獣を利用する術では、習得済みの召喚獣（未習得の場合は火と水の精霊）を、あらかじめ2体とどめておく */
  function muster() {
    const own = Object.keys(SKILLS).filter((k) => SKILLS[k].spirit && c.skills[k]).slice(-2), ref = P[me]; for (const k of ['salamander', 'undine']) if (own.length < 2 && !own.includes(k)) own.push(k);
    const lvs = ref.skills; ref.skills = { ...lvs, twinpact: 1 }; for (const k of own) { ref.skills[k] ||= 1; B.queue = [B.allies[me]]; for (const e of takeTurn(B, { type: 'skill', id: k, target: 0 }, rng, {})) if (e.t === 'join') S.enlist(e).ox = 0; }
    ref.skills = { ...lvs, twinpact: 1 }; S.gather(); B.queue = [B.allies[me]];
  }
  return { view: S.view, frame: S.frame, wait: S.wait, async play() {
    if (c.job === 'summoner') await loadFoes(Object.keys(SPIRITS)); if (c.job === 'reaper') await loadReaper(); await loadEpic([id]); if (s.release || s.perspirit || s.type === 'command') muster(); await S.wait(350);
    await playTurn(S, takeTurn(B, { type: 'skill', id, target, boost: peak ? BP.most : 0 }, rng, {}), mute);
    // 罠は敵の行動で作動し、召喚獣はとどまっている間に行動する。いずれも、その場面まで続けて表示する
    const next = s.type === 'trap' ? B.foes[0] : s.type === 'summon' ? B.spirits.at(-1) : null; if (next) { await S.wait(260); B.queue = [next]; await playTurn(S, cut(takeTurn(B, null, rng, {})), mute); }
    await S.wait(450);
  } };
}
/**
 * 後衛スキルの実演の場面。きっかけとなる出来事を1度だけ再現する。k は { B, u（実演する者）, mate（同じ列の味方）, foe, atk（攻撃）, bite（敵の攻撃）, swap（交代） } など。
 * hp: 前の味方のHPの割合、job: 前の味方の職業（きっかけに必要な場合のみ）、weak: 敵の弱点を突ける状態、lead: 実演する者が前衛から始める場合、spirit: 召喚獣をとどめておく場合、luck: これ以上の確率は必ず成功する
 */
const hitOnce = (k) => k.atk(k.mate), bitten = (k) => k.bite(), SCENES = {
  assist: { weak: true, prep: (k) => { k.foe.shield = 1; }, run: hitOnce }, iaido: { prep: (k) => { k.foe.e.acts = [['boar.paw', 1]]; }, run: bitten },
  warcry: { prep: (k) => { k.mate.bp = 3; }, async run(k) { await k.go(k.mate, { type: 'attack', target: 0, boost: 3 }); await k.swap(); await k.atk(k.u); } }, avenge: { hp: 0, run: bitten },
  shelter: { hp: .48, run: bitten }, spreadguard: { run: (k) => k.go(k.mate, { type: 'guard' }) }, backlash: { hp: 1, prep: (k) => { k.u.store.backlash = .8; }, async run(k) { await k.bite(); await k.swap(); await k.atk(k.u); } }, aegisvow: { hp: .1, run: bitten },
  backcast: { job: 'mage', run: (k) => k.arte() }, circulate: { job: 'swordsman', prep: (k) => { k.u.store.circulate = keepOf(k.s, k.lv) - 1; }, run: (k) => k.arte() }, analyze: { weak: true, run: hitOnce }, trichain: { prep: (k) => { k.foe.met = { turn: k.B.turn, els: new Set(['cut', 'ice', 'volt']) }; }, run: hitOnce },
  backheal: { hp: .52, run: bitten }, sharedose: { hp: .4, run: (k) => k.go(k.mate, { type: 'item', id: 'potion', target: k.mate.i }) }, purifier: { job: 'guard', prep: (k) => { k.foe.e.acts = [['venomfang', 1]]; }, run: bitten }, blessing: { hp: .98, run: (k) => k.go(k.mate, { type: 'item', id: 'potion', target: k.mate.i }) },
  coverfire: { run: hitOnce }, intercept: { run: bitten }, deadeye: { luck: .15, run: (k) => k.go(k.mate, { type: 'item', id: 'iceflask', target: 0 }) }, sunder: { weak: true, prep: (k) => { k.foe.shield = 2; }, run: hitOnce },
  farewell: { spirit: true, prep: (k) => { k.B.spirits[0].hp = 1; }, run: (k) => k.go(k.B.spirits[0], null, true) }, farpact: { spirit: true, weak: true, run: hitOnce }, standin: { spirit: true, hp: 1, force: .5, run: bitten }, possess: { spirit: true, lead: true, async run(k) { await k.swap(); await k.atk(k.mate); } },
  shadowrun: { async run(k) { await k.atk(k.B.allies[1]); await k.atk(k.mate); } }, entryblade: { async run(k) { await k.swap(); await k.atk(k.u); } }, distance: { luck: 0, run: bitten }, tempo: { prep: (k) => { k.u.store.tempo = keepOf(k.s, k.lv) - 1; }, run: hitOnce },
  deathgaze: { prep: (k) => { k.foe.hp = Math.floor(k.foe.max / 2) + 1; }, run: hitOnce }, reapgift: { hp: .4, prep: (k) => { k.foe.hp = 1; }, run: hitOnce }, bloodtithe: { job: 'swordsman', run: (k) => k.arte() }, deathmark: { weak: true, prep: (k) => { k.foe.shield = 1; k.foe.brand = 2; }, run: hitOnce },
};
/** 後衛スキルの実演。c と同じ列に味方を1人置き、きっかけとなる場面を再現する */
function rearDemo(c, id, size) {
  const o = SCENES[id], s = SKILLS[id], lv = Math.max(1, c.skills[id] || 0), sure = { ...rng, chance: (p) => p > (o.luck ?? .3) || rng.chance(p) }, hold = [];
  const front = [...troupe(c).filter((x) => x !== c), newChar(-9, '仲間', 'guard')].slice(0, FRONT); if (o.job && front[0].job !== o.job) front[0] = newChar(-10, '仲間', o.job); if (id === 'distance') front[0] = { ...front[0], equip: {} };
  const own = o.spirit ? Object.keys(SKILLS).filter((k) => SKILLS[k].spirit && c.skills[k]).at(-1) || 'salamander' : null, arte = Object.keys(SKILLS).find((k) => SKILLS[k].job === front[0].job && ['phys', 'magic'].includes(SKILLS[k].type) && SKILLS[k].target === 'foe');
  const calm = (x) => Object.fromEntries(Object.entries(x.skills).filter(([k]) => SKILLS[k].type !== 'rear')), P = [...front, c].map((x, i) => { const t = structuredClone(x), d = derive(t); return { ...t, ail: {}, tp: i === FRONT ? 999 : Math.floor(d.tp * .6), hp: Math.max(1, Math.ceil(d.hp * (i ? .7 : o.hp ?? .8))), skills: i === FRONT ? { ...calm(t), [id]: lv, ...(own ? { [own]: Math.max(1, t.skills[own] || 0) } : {}) } : i ? {} : { [arte]: 1 }, drill: true }; });
  if (o.lead) P.unshift(P.pop()), P.push(P.splice(1, 1)[0]);
  const B = makeBattle(P, FOES, rng, {}), u = B.allies[o.lead ? 0 : FRONT], mate = B.allies[o.lead ? FRONT : 0], [foe] = B.foes, k = { B, u, mate, foe, s, lv }; sure.weighted = (l) => (l.some(([x]) => x === mate) ? mate : rng.weighted(l));
  for (const f of B.foes) { f.hp = f.max = 99999; f.e = { ...f.e, mod: o.weak ? Object.fromEntries(Object.keys(ELEMENTS).map((el) => [el, 1.3])) : {} }; } foe.e.acts = [['bite', 1]]; foe.e.atk = mate.d.def * .57 + mate.d.hp * (o.force ?? .22); // 能力の差にかかわらず、場面が伝わる大きさのダメージにする
  if (own) { B.queue = [u, B.allies[1]]; hold.push(...takeTurn(B, { type: 'skill', id: own, target: 0 }, rng, {}).filter((e) => e.t === 'join')); for (const f of B.foes) f.hp = f.max; } B.from = mate; o.prep?.(k);
  const S = makeArena(P, B, SPOTS, undefined, size); for (const e of hold) S.enlist(e); for (const x of [...S.A, ...S.F, ...S.Z]) if (x) x.ox = 0; if (own) S.gather(); S.modify();
  const seen = [], mute = { say() {}, status() {}, nameOf: () => '' }; k.go = (who, cmd, ends) => { B.queue = ends ? [who] : [who, B.allies[1]]; const ev = takeTurn(B, cmd, sure, { potion: 1, iceflask: 1 }); seen.push(...ev); return playTurn(S, ev, mute); }; k.atk = (who) => k.go(who, { type: 'attack', target: 0 }); k.bite = () => k.go(foe, null); k.arte = () => k.go(mate, { type: 'skill', id: arte, target: 0 });
  k.swap = async () => { await S.wait(160); B.queue = [B.allies.find((x) => x.slot === 0), B.allies[1]]; [B.from] = B.queue; trade(B); await Promise.all([u, mate].map((x) => S.seat(S.A[x.i], x.slot))); await S.wait(120); };
  return { view: S.view, frame: S.frame, wait: S.wait, seen, async play() { if (c.job === 'summoner') await loadFoes(Object.keys(SPIRITS)); await S.wait(350); await o.run(k); await S.wait(450); } };
}
