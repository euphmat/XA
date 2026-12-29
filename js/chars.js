// 冒険者の能力計算と成長
import { JOBS, SKILLS, STATS, SLOTS, GEAR, TIERS, PATHS, skillsOf, fusesOf } from './data.js';
import { sourcesOf } from './arcana.js';
import { convert, fxKey } from './gear-fx.js';
import { skillOf } from './powers.js';
import { growFx } from './growth.js';

export const MAX_LEVEL = 70;
export const expToNext = (lv) => Math.round(34 * lv ** 1.55);

export function newChar(id, name, job, look = 0) {
  const c = { id, name, job, look, lv: 1, exp: 0, sp: 3, skills: {}, equip: Object.fromEntries(Object.keys(SLOTS).map((k) => [k, null])), hp: 1, tp: 1, ail: {} };
  const d = derive(c);
  c.hp = d.hp; c.tp = d.tp;
  return c;
}

/* ---- 習得レベル。c.skills は、SPを使用して習得したレベルだけを保存する。前提の判定と使用には、装備の加算を含めたレベルを使用する ---- */
/** 装備による習得レベルの加算（特定のスキル、系統、全スキル）。{ スキル: 加算 }。未習得のスキルへの加算も含む */
export function plusOf(c) {
  const plus = {}, put = (id, v) => { plus[id] = (plus[id] || 0) + v; };
  const affix = (a) => { if (a.id === 'skill') put(a.skill, a.v); else if (a.id === 'path') { if (a.job === c.job) for (const id of PATHS[a.job][a.path].ids) put(id, a.v); } else if (a.id === 'allsk') for (const id of skillsOf(c.job)) put(id, a.v); };
  for (const it of Object.values(c.equip)) { if (!it) continue; it.affixes.forEach(affix); const { mark } = GEAR[it.base]; if (mark) affix(mark); }
  return plus;
}
/**
 * 習得済みのスキルの、装備の加算を含めたレベル。{ スキル: レベル }。未習得のスキルは含まない。
 * 装備を外したことなどにより前提を満たさなくなったスキルは 0 とする。習得した内容とSPは変化せず、再び前提を満たすと、元のレベルに戻る。
 * 前提となるスキルも使用できることを条件とするため、使用できない状態は、その先のスキルにも及ぶ。c.drill は、前提を問わない場合（技の実演）
 */
export function levelsOf(c, plus = plusOf(c)) {
  const out = {}, level = (id) => { if (id in out) return out[id]; const n = c.skills[id]; if (!n) return 0; return (out[id] = c.drill || Object.entries(SKILLS[id].req || {}).every(([k, need]) => level(k) >= need) ? n + (plus[id] || 0) : 0); };
  for (const id in c.skills) if (SKILLS[id]) level(id); return out;
}
/** 合体技の条件となる2つのスキルと、その進み具合。前提と同じく、装備の加算を含める。[{ id, need, now, ok }] */
export const parts = (c, id, has = levelsOf(c)) => SKILLS[id].fuse.map((k) => { const need = SKILLS[k].max, now = has[k] || 0; return { id: k, need, now, ok: now >= need }; });
/** 合体技を使用できるかどうか。スキルの習得と装備から毎回求めるため、保存データには含めない */
export const fused = (c, id, has) => parts(c, id, has).every((x) => x.ok);
/** 習得済みのスキルと合体技のうち、使用できるもの */
export const readyOf = (c) => { const has = levelsOf(c); return [...Object.keys(has).filter((k) => has[k]), ...fusesOf(c.job).filter((k) => fused(c, k, has))]; };
/**
 * 装備を含めた能力値。付加性能は同種を合算する。
 * alter、grant、open は、固有効果によるスキルの変化、未習得でも使用できるスキル、戦闘開始時の強化（内容は arcana.js）。has は levelsOf の結果
 */
export function derive(c) {
  const j = JOBS[c.job], s = {}, fx = {}, plus = plusOf(c), has = levelsOf(c, plus), alter = {}, grant = {}, open = {}, add = { atk: 0, mat: 0, def: 0, mdf: 0, hp: 0, tp: 0, agi: 0 };
  const put = (k, v) => { fx[k] = (fx[k] || 0) + v; };
  const affix = (a) => {
    if (['skill', 'path', 'allsk'].includes(a.id)) return; // 習得レベルの加算は plusOf で求める
    if (a.id === 'allst') for (const k in s) s[k] += a.v; else if (a.id in s) s[a.id] += a.v; else put(fxKey(a), a.v);
  };
  for (const k of Object.keys(STATS)) s[k] = j.base[k] + j.grow[k] * (c.lv - 1);
  for (const it of Object.values(c.equip)) {
    if (!it) continue;
    for (const k in it.stats) add[k] += it.stats[k];
    it.affixes.forEach(affix); const { mark } = GEAR[it.base]; if (mark) affix(mark);
  }
  for (const u of sourcesOf(c)) {
    for (const k in u.on) put(k, u.on[k]);
    for (const id in u.alter) (alter[id] ||= []).push({ key: u.key, a: u.alter[id] });
    for (const id in u.grant) if (SKILLS[id].job === c.job) { const g = grant[id] ||= { lv: 0, by: [] }; g.lv = Math.max(g.lv, u.grant[id]); g.by.push(u.key); }
    for (const k in u.open) if (!open[k] || open[k][0] < u.open[k][0]) open[k] = [...u.open[k], u.key];
  }
  for (const id of fusesOf(c.job)) if (fused(c, id, has)) grant[id] = { lv: 1, by: [] };
  for (const id in has) if (has[id] && SKILLS[id].fx) for (const k in SKILLS[id].fx) put(k, SKILLS[id].fx[k](has[id])); // 常時発動のスキル
  const rank = {}; for (const id of new Set([...Object.keys(has), ...Object.keys(grant)])) { const n = Math.max(has[id] || 0, grant[id] ? grant[id].lv + (plus[id] || 0) : 0); if (!n) continue; rank[id] = n; if (SKILLS[id].type === 'passive') for (const [k, v] of growFx(id, rank[id])) put(k, v); } // rank は装備の加算を含めた習得レベル
  s.agi = (s.agi + add.agi) * (1 + (fx.agip || 0) / 100);
  for (const k in s) s[k] = Math.floor(s[k]);
  const pct = (v, p) => Math.round(v * (1 + (p || 0) / 100));
  return convert({
    ...s, job: c.job, fx, plus, has, rank, alter, grant, open,
    hp: pct(j.base.hp + j.grow.hp * (c.lv - 1) + s.vit * 1.2 + add.hp, fx.hpp),
    tp: pct(j.base.tp + j.grow.tp * (c.lv - 1) + add.tp + (fx.tpf || 0), fx.tpp),
    atk: pct(s.str + add.atk, fx.atkp), mat: pct(s.int + add.mat, fx.matp),
    def: pct(s.vit * .7 + add.def, fx.defp), mdf: pct(s.int * .35 + s.vit * .25 + add.mdf, fx.defp),
    crit: 3 + s.luk * .3 + (fx.crit || 0),
  });
}

/** 装備の加算を含めた習得レベル。未習得の技と、前提を満たさなくなった技は、装備による Lv+ があっても使用できない（固有効果の grant を除く） */
export function skillLevel(c, id, d = derive(c)) {
  const base = Math.max(d.has[id] === 0 ? 0 : c.skills[id] || 0, d.grant[id]?.lv || 0);
  return base ? base + (d.plus[id] || 0) : 0;
}
export const usableSkills = (c, d = derive(c)) => [...skillsOf(c.job).filter((k) => !['passive', 'rear'].includes(SKILLS[k].type) && (c.skills[k] && d.has[k] !== 0 || d.grant[k])), ...fusesOf(c.job).filter((k) => d.grant[k])];
/** 消費TP。装備による Lv+ では増加しない */
export const costOf = (c, id, d = derive(c)) => Math.max(1, Math.round(skillOf(d, id).cost(c.skills[id] || 1)));
/** スキルによる回復量。乱数は含まない */
export const healPower = (d, s, lv) => (d.mat * 1.15 + 8) * s.power(lv) * (1 + (d.fx.pheal || 0) / 100);
/** 習得の条件と、それぞれを満たしているか。前提となるスキルのLvには、装備の加算を含める。gear は、装備の加算によって満たしている場合。[{ lv | id, need, now, ok, gear }] */
export function needs(c, id, has = levelsOf(c)) {
  const s = SKILLS[id], lv = TIERS[s.tier].lv, out = lv > 1 ? [{ lv: true, need: lv, now: c.lv, ok: c.lv >= lv }] : [];
  for (const [k, n] of Object.entries(s.req || {})) { const now = has[k] || 0; out.push({ id: k, need: n, now, ok: now >= n, gear: now >= n && c.skills[k] < n }); }
  return out;
}
export const canLearn = (c, id) => c.sp > 0 && SKILLS[id].job === c.job && (c.skills[id] || 0) < SKILLS[id].max && needs(c, id).every((x) => x.ok);
/** 系統に使用した SP の合計 */
export const spentOn = (c, path) => path.ids.reduce((n, id) => n + (c.skills[id] || 0), 0);
/** 最も深く進んだ系統の称号。どの系統にも進んでいない場合は null */
export function titleOf(c) {
  const [path, n] = PATHS[c.job].map((p) => [p, spentOn(c, p)]).sort((a, b) => b[1] - a[1])[0]; if (n < 3) return null;
  return { path, text: `${path.name}${c.skills[path.ids[9]] ? 'チャンピオン' : c.skills[path.ids[8]] ? 'グランドマスター' : n >= 18 ? 'マスター' : n >= 9 ? 'エキスパート' : 'ルーキー'}` };
}
export function learn(c, id) {
  if (!canLearn(c, id)) return false;
  c.skills[id] = (c.skills[id] || 0) + 1; c.sp--; note(c, id);
  return true;
}
/** 習得をやり直す。習得したスキルをすべてSPに戻す */
export function forget(c) { const was = c.skills; note(c, { all: was }); c.sp += total(was); c.skills = {}; clampVitals(c); }

/* ---- 習得の取り消し。c.log に、習得は 'id'、Lvを下げた操作は '-id'、やり直しは { all: 直前の習得状況 } として、古い順に記録する ---- */
const LOG_MAX = 200, total = (skills) => Object.values(skills).reduce((a, b) => a + b, 0);
function note(c, what) { (c.log ||= []).push(what); if (c.log.length > LOG_MAX) c.log.shift(); }
const shift = (c, id, by) => { const n = (c.skills[id] || 0) + by; if (n > 0) c.skills[id] = n; else delete c.skills[id]; c.sp -= by; clampVitals(c); };
/** Lvを1つ下げると前提を満たさなくなる、使用中のスキルの一覧。既に使用できないスキルは含まない */
export function leaning(c, id) { const plus = plusOf(c), now = levelsOf(c, plus), then = levelsOf({ ...c, skills: { ...c.skills, [id]: (c.skills[id] || 0) - 1 } }, plus); return skillsOf(c.job).filter((k) => SKILLS[k].req?.[id] && now[k] && !then[k]); }
/** スキルのLvを1つ下げ、SPを1戻す。使用中のスキルの前提となっている場合は、下げられない */
export function lower(c, id) { if (!c.skills[id] || leaning(c, id).length) return false; shift(c, id, -1); note(c, `-${id}`); return true; }
/** 直前の操作を取り消す。{ id, by }（by は、取り消しによるLvの増減）を返す。やり直しを取り消した場合は { all: true }、取り消せない場合は null を返す。習得後に装備を変更した場合も、必ず直前の習得状況に戻す（前提を満たさなくなったスキルは、使用できない状態になる） */
export function undo(c) {
  const what = c.log?.pop(); if (!what) return null;
  if (what.all) { const need = total(what.all) - total(c.skills); if (need > c.sp) { c.log = []; return null; } c.sp -= need; c.skills = what.all; clampVitals(c); return { all: true }; }
  const by = what[0] === '-' ? 1 : -1, id = by > 0 ? what.slice(1) : what; if (by > 0 ? !(c.sp > 0 && SKILLS[id]) : !c.skills[id]) { c.log = []; return null; } // 記録と習得状況が一致しない場合
  shift(c, id, by); return { id, by };
}

export function gainExp(c, amount) {
  if (c.lv >= MAX_LEVEL) return 0;
  c.exp += amount;
  let up = 0;
  while (c.lv < MAX_LEVEL && c.exp >= expToNext(c.lv)) {
    const before = derive(c);
    c.exp -= expToNext(c.lv); c.lv++; c.sp++; up++;
    const after = derive(c);
    if (c.hp > 0) c.hp += after.hp - before.hp;
    c.tp += after.tp - before.tp;
  }
  return up;
}
export function clampVitals(c) { const d = derive(c); c.hp = Math.min(c.hp, d.hp); c.tp = Math.min(c.tp, d.tp); }
export function restore(c) { const d = derive(c); if (c.hp > 0) { c.hp = d.hp; c.tp = d.tp; c.ail = {}; } }
