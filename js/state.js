// 進行状況と、その操作。画面には依存しない。
import { ENEMIES, FLOORS, GEAR, ITEMS, MATERIALS, QUESTS, SKILLS } from './data.js';
import { derive, gainExp, newChar, restore, skillLevel, clampVitals } from './chars.js';
import { canEquip, plainGear, rollGear, sellPrice } from './items.js';

const KEY = 'xa-save-1';
export const PARTY_MAX = 4, ROSTER_MAX = 8, STASH_MAX = 100;

export function newGame() {
  return {
    v: 1, gold: 300, day: 1, uid: 1, roster: [], party: [], bag: { potion: 4, antidote: 1, bell: 1 }, gear: [], mats: {}, given: {}, seenShop: {},
    quests: {}, kills: {}, flags: {}, floor: { seen: {}, walked: {}, shortcut: false, special: false }, run: null, last: {},
  };
}
export function save(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); return true; } catch { return false; } }
export function load() { try { const g = JSON.parse(localStorage.getItem(KEY)); return g && g.v === 1 ? g : null; } catch { return null; } }
/** 保存領域を使用できるか */
export function canSave() { try { localStorage.setItem(`${KEY}-test`, '1'); localStorage.removeItem(`${KEY}-test`); return true; } catch { return false; } }
export function wipeSave() { try { localStorage.removeItem(KEY); } catch { /* 保存領域を使用できない環境 */ } }

export const party = (g) => g.party.map((id) => g.roster.find((c) => c.id === id)).filter(Boolean);
export const nextUid = (g) => g.uid++;

export function addChar(g, name, job, look) {
  if (g.roster.length >= ROSTER_MAX) return null;
  const c = newChar(nextUid(g), name, job, look);
  const start = { swordsman: ['sword1', 'mail1'], guard: ['mace1', 'mail1'], mage: ['staff1', 'cloth1'], healer: ['knife1', 'cloth1'] }[job];
  for (const id of start) c.equip[GEAR[id].slot] = plainGear(id, nextUid(g));
  restore(c); g.roster.push(c);
  if (g.party.length < PARTY_MAX) g.party.push(c.id);
  return c;
}
export function removeChar(g, id) {
  const c = g.roster.find((x) => x.id === id); if (!c) return;
  for (const s in c.equip) if (c.equip[s]) g.gear.push(c.equip[s]);
  g.roster = g.roster.filter((x) => x.id !== id); g.party = g.party.filter((x) => x !== id);
}
export function equip(g, c, slot, uid) {
  const i = g.gear.findIndex((x) => x.uid === uid), it = g.gear[i], old = c.equip[slot];
  if (uid && (!it || GEAR[it.base].slot !== slot || !canEquip(c.job, it))) return false;
  if (uid) g.gear.splice(i, 1);
  c.equip[slot] = uid ? it : null;
  if (old) g.gear.push(old);
  clampVitals(c);
  return true;
}

/* ---- 商店 ---- */
export const unlocked = (g, def) => Object.entries(def.unlock || {}).every(([m, n]) => (g.given[m] || 0) >= n);
export const shopItems = (g) => Object.keys(ITEMS).filter((k) => unlocked(g, ITEMS[k]));
export const shopGear = (g) => Object.keys(GEAR).filter((k) => unlocked(g, GEAR[k]));
/** 納品後に並ぶ品。素材が未実装の品は含まない */
export const lockedGoods = (g) => [...Object.entries(ITEMS), ...Object.entries(GEAR)].filter(([, d]) => !unlocked(g, d) && Object.keys(d.unlock).every((m) => MATERIALS[m])).map(([id, d]) => ({ id, ...d }));
/** 店の一覧に、品名と納品の条件を表示するか。深い階層の品は、素材を1種類でも入手した後に表示する */
export const hinted = (g, d) => (d.tier || 1) <= 2 || Object.keys(d.unlock).some((m) => g.mats[m] !== undefined || g.given[m]);
export function buyItem(g, id) { if (g.gold < ITEMS[id].price || (g.bag[id] || 0) >= 20) return false; g.gold -= ITEMS[id].price; g.bag[id] = (g.bag[id] || 0) + 1; return true; }
export function buyGear(g, id) { if (g.gold < GEAR[id].price || g.gear.length >= STASH_MAX) return false; g.gold -= GEAR[id].price; g.gear.push(plainGear(id, nextUid(g))); return true; }
export function sellGear(g, uid) { const i = g.gear.findIndex((x) => x.uid === uid); if (i < 0 || g.gear[i].lock) return 0; const p = sellPrice(g.gear[i]); g.gear.splice(i, 1); g.gold += p; return p; }
/** 素材を納品する。代金を受け取り、累計に応じて品揃えが増える。新しく並んだ品を返す */
export function deliver(g, id, n = g.mats[id] || 0) {
  n = Math.min(n, g.mats[id] || 0); if (!n) return { gold: 0, fresh: [] };
  const before = new Set(lockedGoods(g).map((d) => d.id));
  g.mats[id] -= n; g.given[id] = (g.given[id] || 0) + n;
  const gold = MATERIALS[id].price * n; g.gold += gold;
  const after = new Set(lockedGoods(g).map((d) => d.id));
  return { gold, fresh: [...before].filter((k) => !after.has(k)) };
}

/* ---- 宿と施療院 ---- */
export const innCost = (g) => { const p = party(g); return p.length ? Math.round(6 + 4 * p.reduce((s, c) => s + c.lv, 0) / p.length) : 0; };
export function stayInn(g) { const c = innCost(g); if (g.gold < c) return false; g.gold -= c; g.roster.forEach(restore); g.day++; return true; }
export const cureCost = (c) => 15 + 12 * c.lv;
export function cureChar(g, c) { const p = cureCost(c); if (c.hp > 0 || g.gold < p) return false; g.gold -= p; c.hp = 1; restore(c); return true; }

/* ---- 依頼 ---- */
export function questProgress(g, id) {
  const q = QUESTS[id], s = g.quests[id];
  if (!s) return 0;
  if (q.kind === 'kill') return Math.min(q.need, (g.kills[q.enemy] || 0) - s.base);
  if (q.kind === 'mat') return Math.min(q.need, g.mats[q.mat] || 0);
  if (q.kind === 'map') return Math.min(q.need, mapRate(g));
  return g.flags[q.flag] ? 1 : 0;
}
export function acceptQuest(g, id) { if (!g.quests[id]) g.quests[id] = { state: 'active', base: QUESTS[id].kind === 'kill' ? g.kills[QUESTS[id].enemy] || 0 : 0 }; }
export function reportQuest(g, id, rng) {
  const q = QUESTS[id], s = g.quests[id];
  if (!s || s.state !== 'active' || questProgress(g, id) < q.need) return null;
  if (q.kind === 'mat') g.mats[q.mat] -= q.need;
  s.state = 'done'; g.gold += q.gold;
  for (const k in q.items || {}) g.bag[k] = (g.bag[k] || 0) + q.items[k];
  let gear = null;
  if (q.gear) { gear = rollGear(rng, nextUid(g), { level: 2, minRarity: q.gear }); g.gear.push(gear); }
  return { gold: q.gold, items: q.items || {}, gear };
}

/* ---- 探索 ---- */
export function mapRate(g, floor = 1) {
  const m = FLOORS[floor].map; let all = 0;
  m.forEach((r) => { for (const c of r) if ('.,'.includes(c)) all++; });
  return Math.floor(Object.keys(g.floor.walked).length / all * 100);
}
export function startRun(g, floor = 1) {
  const f = FLOORS[floor];
  g.run = { floor, ...f.start, steps: 0, danger: 0, foes: f.foes.map((x) => ({ enemy: x.enemy, at: x.at, alive: true })), opened: {}, used: {}, loot: { gold: 0, mats: {}, bag: {}, gear: [] } };
}
export function gainLoot(g, l) {
  const r = g.run.loot;
  if (l.gold) { g.gold += l.gold; r.gold += l.gold; }
  for (const k in l.mats || {}) { g.mats[k] = (g.mats[k] || 0) + l.mats[k]; r.mats[k] = (r.mats[k] || 0) + l.mats[k]; }
  for (const k in l.bag || {}) { g.bag[k] = (g.bag[k] || 0) + l.bag[k]; r.bag[k] = (r.bag[k] || 0) + l.bag[k]; }
  for (const it of l.gear || []) if (g.gear.length < STASH_MAX) { g.gear.push(it); r.gear.push(it.uid); } else { const p = sellPrice(it); g.gold += p; r.gold += p; }
}
/** 町へ帰還する。獲得品は保持する */
export function endRun(g) { g.run = null; }
/** 全滅。その探索での獲得品をすべて失う（装備中の品も含む）。経験値と地図は失わない */
export function loseRun(g) {
  const l = g.run.loot, uids = new Set(l.gear);
  g.gold = Math.max(0, g.gold - l.gold);
  for (const k in l.mats) g.mats[k] = Math.max(0, (g.mats[k] || 0) - l.mats[k]);
  for (const k in l.bag) g.bag[k] = Math.max(0, (g.bag[k] || 0) - l.bag[k]);
  g.gear = g.gear.filter((x) => !uids.has(x.uid));
  for (const c of g.roster) for (const s in c.equip) if (c.equip[s] && uids.has(c.equip[s].uid)) c.equip[s] = null;
  for (const c of party(g)) { c.ail = {}; c.hp = 1; c.tp = 0; clampVitals(c); }
  g.run = null;
  return { gold: l.gold, gear: uids.size, mats: Object.values(l.mats).reduce((a, b) => a + b, 0) };
}

/** 勝利時の報酬 */
export function battleRewards(g, B, rng) {
  const P = party(g), live = P.filter((c) => c.hp > 0), sum = (k) => P.reduce((s, c) => s + (derive(c).fx[k] || 0), 0);
  const level = FLOORS[g.run.floor].level, out = { exp: 0, gold: 0, mats: {}, gear: [], ups: [] };
  for (const f of B.foes) {
    const e = f.e; out.exp += e.exp; out.gold += Math.round(e.gold * rng.range(.8, 1.2)); g.kills[f.id] = (g.kills[f.id] || 0) + 1;
    for (const [m, p] of e.mats) if (rng.chance(p)) out.mats[m] = (out.mats[m] || 0) + 1;
    if (e.drop) out.gear.push(rollGear(rng, nextUid(g), { level: level + 1, minRarity: e.drop.rarity, luck: sum('mf'), unique: e.drop.unique, from: f.id }));
    else if (rng.chance(.17)) out.gear.push(rollGear(rng, nextUid(g), { level, luck: sum('mf'), unique: .02, from: f.id }));
  }
  out.gold = Math.round(out.gold * (1 + sum('goldp') / 100)); gainLoot(g, out);
  for (const c of live) {
    const d = derive(c), up = gainExp(c, Math.round(out.exp * (1 + (d.fx.xp || 0) / 100)));
    if (up) out.ups.push({ c, up });
    const calm = skillLevel(c, 'calm', d); c.tp = Math.min(derive(c).tp, c.tp + (d.fx.tpr || 0) + (calm ? SKILLS.calm.value(calm) : 0));
  }
  const care = Math.max(0, ...live.map((c) => skillLevel(c, 'care')));
  if (care) for (const c of live) { const d = derive(c); c.hp = Math.min(d.hp, c.hp + Math.round(d.hp * SKILLS.care.value(care))); }
  for (const c of live) c.ail = {};
  return out;
}
export const isBoss = (id) => !!ENEMIES[id].boss;
