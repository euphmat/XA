// 検査用：画面の代用品を使用して、戦闘の出来事を最後まで再生し、計算の結果と一致することを確認する
import assert from 'node:assert/strict';
import * as State from '../js/state.js';
import { SPIRITS } from '../js/spirits.js';
import { SKILLS, ENEMIES, JOBS } from '../js/data.js';
import { derive } from '../js/chars.js';
import { listen } from '../js/sound.js';
import { SOUNDS } from '../js/sounds.js';

/* ---- 画面の代用品。描画の命令は受け流す ---- */
const CALLS = { getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }) };
const context = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : CALLS[k] || (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
const element = () => { const g = context(); return { width: 0, height: 0, dataset: {}, style: {}, setAttribute(k, v) { this[k] = v; }, addEventListener() {}, append() {}, getContext: () => g }; };
globalThis.document = { createElement: element, getElementById: element, fonts: { check: () => true } }; globalThis.matchMedia = () => ({ matches: false });
export const { app } = await import('../js/app.js'), { makeDemo } = await import('../js/demo.js'), { img } = await import('../js/gfx.js'), { makeArena } = await import('../js/arena.js'), { playTurn, MOVES } = await import('../js/moves.js');
export const sheet = (w, h) => ({ width: w, height: h }); Object.assign(img, { weapons: sheet(192, 4096), back: { battle_1: sheet(640, 600) }, hero: Object.fromEntries(Object.keys(JOBS).map((k) => [k, sheet(2048, 192)])), foe: Object.fromEntries(Object.entries({ ...ENEMIES, ...SPIRITS }).map(([k, e]) => [k, sheet((e.size || 48) * 18, (e.size || 48) * 2)])) });

export const team = (lv = 8, first) => {
  const g = State.newGame(), jobs = ['swordsman', 'guard', 'mage', 'healer']; (first && !jobs.includes(first) ? [first, ...jobs.slice(0, 3)] : jobs).forEach((j, i) => State.addChar(g, `隊員${i}`, j, 0)); const P = State.party(g);
  for (const c of P) { c.lv = lv; for (const k in SKILLS) if (SKILLS[k].job === c.job) c.skills[k] = SKILLS[k].max; const d = derive(c); c.hp = d.hp; c.tp = d.tp; } return P;
};
export const dmg = (ev) => ev.filter((e) => e.t === 'dmg');

/** 出来事の列を、毎秒60枚の間隔で最後まで再生する */
export async function run(P, B, ev, before) {
  const S = makeArena(P, B, B.foes.map((_, i) => [40 + i * 30, 110])), shown = []; for (const z of before.z) S.enlist(z); for (const id of before.traps) S.lay(id); S.A.forEach((a, i) => { const { slot, ...o } = before.a[i]; Object.assign(a, o); S.seat(a, slot, 0); }); S.F.forEach((f, i) => Object.assign(f, before.f[i], { hide: before.f[i].hp <= 0 })); const num = S.num; S.num = (u, v, o) => { if (typeof v === 'number') shown.push(v); num(u, v, o); };
  const heard = []; listen((n) => heard.push(n)); let end = false, fail = null, t = 1000; playTurn(S, ev, { say() {}, status() {}, nameOf: () => '' }).then(() => { end = true; }, (e) => { fail = e; });
  for (let n = 0; n < 6000 && !end && !fail; n++) { S.frame(t += 1000 / 60); await null; await null; await null; await null; } if (fail) throw fail; assert.ok(end, '再生が終了しない');
  for (let n = 0; n < 60; n++) { S.frame(t += 1000 / 60); await null; await null; } listen(null); assert.deepEqual([...new Set(heard)].filter((n) => !SOUNDS[n]), [], '未定義の効果音'); return { S, shown, heard };
}
export const start = (P, B) => ({ a: P.map((c, i) => ({ hp: c.hp, bp: B.allies[i].bp, slot: B.allies[i].slot, ail: { ...c.ail } })), f: B.foes.map((f) => ({ hp: f.hp, shield: f.shield, broken: !!f.broken, ail: { ...f.ail } })), z: B.spirits.map((z) => ({ ...z })), traps: B.traps.map((t) => t.id) });

/** 再生した結果が、計算した結果と一致することを確認する */
export async function replay(P, B, ev, before) {
  const { S, shown, heard } = await run(P, B, ev, before), want = ev.filter((e) => ['dmg', 'heal', 'tp'].includes(e.t)).map((e) => e.val);
  assert.deepEqual([...shown].sort((a, b) => a - b), [...want].sort((a, b) => a - b), '数字の過不足');
  const times = (n) => heard.filter((x) => x === n).length, all = dmg(ev); assert.equal(times('crit'), all.filter((e) => e.crit).length, '会心の音'); assert.ok(times('seep') >= all.filter((e) => e.poison).length, '毒の音'); assert.equal(times('vanish') + times('collapse'), ev.filter((e) => e.t === 'die').length, '倒れる音'); assert.ok(heard.length >= all.length + ev.filter((e) => e.t === 'act').length, '無音の行動');
  S.A.forEach((a, i) => { assert.equal(a.hp, P[i].hp); if (a.hp > 0) { assert.ok(Math.abs(a.ax) + Math.abs(a.ay) + a.alt < .01, `味方${i}が定位置に戻らない`); assert.equal(a.pose, null); assert.deepEqual(Object.keys(a.ail).sort(), Object.keys(P[i].ail).sort()); } });
  S.F.forEach((f, i) => { assert.equal(f.hp, B.foes[i].hp); assert.deepEqual(Object.keys(f.ail).sort(), Object.keys(B.foes[i].ail).sort()); if (f.hp > 0) assert.ok(Math.abs(f.ax) + Math.abs(f.ay) + f.alt < .01, `敵${i}が定位置に戻らない`); else assert.ok(f.hide); });
  const zs = S.Z.filter((z) => z && !z.leaving); assert.deepEqual(zs.map((z) => z.src.id).sort(), B.spirits.map((z) => z.id).sort(), '召喚獣の過不足'); for (const z of zs) assert.ok(!z.hide && Math.abs(z.ax) + Math.abs(z.ay) + z.alt < .01, `${z.src.id}が定位置に戻らない`); assert.deepEqual(S.traps.map((t) => t.id).sort(), B.traps.map((t) => t.id).sort(), '罠の過不足');
  assert.ok(S.dim < .01, '画面が暗いまま'); return S;
}
