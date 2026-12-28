// 開拓者の能力計算と成長
import { JOBS, SKILLS, STATS, UNIQUES, skillsOf } from './data.js';

export const MAX_LEVEL = 20;
export const expToNext = (lv) => Math.round(34 * lv ** 1.55);

export function newChar(id, name, job, look = 0) {
  const c = { id, name, job, look, lv: 1, exp: 0, sp: 3, skills: {}, equip: { weapon: null, head: null, body: null, acc: null }, hp: 1, tp: 1, ail: {} };
  const d = derive(c);
  c.hp = d.hp; c.tp = d.tp;
  return c;
}

/** 装備を含めた能力値。affix は同種を合算する */
export function derive(c) {
  const j = JOBS[c.job], s = {}, fx = {}, plus = {}, effects = new Set(), add = { atk: 0, mat: 0, def: 0, mdf: 0, hp: 0, tp: 0 };
  for (const k of Object.keys(STATS)) s[k] = j.base[k] + j.grow[k] * (c.lv - 1);
  for (const it of Object.values(c.equip)) {
    if (!it) continue;
    for (const k in it.stats) add[k] += it.stats[k];
    for (const a of it.affixes) {
      if (a.id === 'skill') plus[a.skill] = (plus[a.skill] || 0) + a.v;
      else if (a.id in s) s[a.id] += a.v;
      else fx[a.id] = (fx[a.id] || 0) + a.v;
    }
    if (it.unique) effects.add(UNIQUES[it.unique].effect);
  }
  for (const k in s) s[k] = Math.floor(s[k]);
  const pct = (v, p) => Math.round(v * (1 + (p || 0) / 100));
  return {
    ...s, fx, plus, effects,
    hp: pct(j.base.hp + j.grow.hp * (c.lv - 1) + s.vit * 1.2 + add.hp, fx.hpp),
    tp: Math.round(j.base.tp + j.grow.tp * (c.lv - 1) + add.tp + (fx.tpf || 0)),
    atk: pct(s.str + add.atk, fx.atkp), mat: pct(s.int + add.mat, fx.matp),
    def: pct(s.vit * .7 + add.def, fx.defp), mdf: pct(s.int * .35 + s.vit * .25 + add.mdf, fx.defp),
    crit: 3 + s.luk * .3 + (fx.crit || 0),
  };
}

/** 装備の加算を含めた習得レベル。未習得の技は、加算があっても使用できない */
export function skillLevel(c, id, d = derive(c)) {
  const base = c.skills[id] || 0;
  return base ? base + (d.plus[id] || 0) : 0;
}
export const usableSkills = (c) => skillsOf(c.job).filter((k) => SKILLS[k].type !== 'passive' && c.skills[k]);
export function canLearn(c, id) {
  const s = SKILLS[id];
  return c.sp > 0 && s.job === c.job && (c.skills[id] || 0) < s.max && Object.entries(s.req || {}).every(([k, v]) => (c.skills[k] || 0) >= v);
}
export function learn(c, id) {
  if (!canLearn(c, id)) return false;
  c.skills[id] = (c.skills[id] || 0) + 1; c.sp--;
  return true;
}
/** 習得をやり直す */
export function forget(c) { c.sp += Object.values(c.skills).reduce((a, b) => a + b, 0); c.skills = {}; }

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
