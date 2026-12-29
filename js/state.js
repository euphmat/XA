// 進行状況と、その操作。画面には依存しない。
import { ENEMIES, FLOORS, GEAR, ITEMS, JOBS, MATERIALS, QUESTS, SKILLS } from './data.js';
import { REAR_SKILLS, REAR_RENAMED } from './skills-rear.js';
import { derive, gainExp, newChar, restore, skillLevel, clampVitals } from './chars.js';
import { canEquip, inUse, plainGear, rollGear, sellPrice } from './items.js';
import { BAG_MAX, findItem, scentOf } from './goods.js';
import { migrateGear } from './gear-migrate.js';
import { total } from './gear-fx.js';
import { FRONT, PARTY_MAX } from './rules.js';

export { FRONT, PARTY_MAX };

const KEY = 'xa-save-1';
export const ROSTER_MAX = 30, STASH_MAX = 200;

export function newGame() {
  return {
    v: 1, gearV: 2, mapV: 2, lineV: 3, gold: 300, day: 1, uid: 1, roster: [], party: Array(PARTY_MAX).fill(null), bag: { potion: 4, antidote: 1, bell: 1 }, gear: [], mats: {}, given: {}, arcana: {}, seenShop: {},
    quests: {}, kills: {}, flags: {}, floors: {}, depth: 1, run: null, last: {},
  };
}
export function save(g) { try { localStorage.setItem(KEY, JSON.stringify(g)); return true; } catch { return false; } }
export function load() { try { const g = JSON.parse(localStorage.getItem(KEY)); return g && g.v === 1 ? migrate(g) : null; } catch { return null; } }
/** 以前の版で保存した進行状況を、現在の形に変換する。変換済みの内容には影響しない */
export function migrate(g) {
  if (!g.floors) { // 地下1階だけだった版。階ごとの記録に改める
    const { seen = {}, walked = {}, shortcut, special } = g.floor || {}; g.floors = { 1: { ...blank(), seen, walked } }; delete g.floor;
    if (shortcut) g.floors[1].open['18,7'] = 1; if (special) g.floors[1].beaten['3,17'] = 1; if (g.flags.special) g.floors[1].taken['2,17'] = 1; delete g.flags.special;
  }
  g.depth ||= g.flags.stairs ? 2 : 1; // 発見済みの階段の先から出発できる
  if (g.run) { g.run.past ||= {}; g.run.here ??= g.run.steps; }
  if ((g.mapV || 1) < 2) deepen(g);
  if ((g.lineV || 1) < 2) widen(g);
  if (g.lineV < 3) relearn(g);
  migrateGear(g);
  if (!g.arcana) { g.arcana = {}; for (const it of [...g.gear, ...g.roster.flatMap((c) => Object.values(c.equip))]) if (it) discover(g, it); }
  return g;
}
/** 5階までの版で保存した進行状況を、25階の版に移す。以前の2〜5階の地図は、各領域に移設した階の記録として引き継ぐ。到達した階の番号は変わらない */
const MOVED = { 2: 6, 3: 11, 4: 16, 5: 25 };
function deepen(g) {
  g.mapV = 2; const old = g.floors, { run } = g, deep = (g.depth || 1) > 1; g.floors = old[1] ? { 1: old[1] } : {};
  for (const n in MOVED) { if (old[n]) g.floors[MOVED[n]] = old[n]; if (g.flags[`stairs${n}`]) g.flags[`stairs${MOVED[n]}`] = 1; }
  for (const n in MOVED) if (!Object.values(MOVED).includes(+n)) delete g.flags[`stairs${n}`];
  if (run) { // 1階の探索は、そのまま再開できる。2階以降の探索は、獲得品を保持したまま終了する
    run.past = {}; for (const k of ['opened', 'used']) run[k] = Object.fromEntries(Object.entries(run[k] || {}).filter(([at]) => !at.includes(':'))); if (run.floor > 1) g.run = null;
  }
  if (deep) g.flags.news25 = run && !g.run ? 2 : 1; // 初回の再開時に表示する案内。2=探索を終了した場合
}
/** 4人編成の版で保存した進行状況を、前衛4人と後衛4人の版に移す。編成中の仲間は、全員が前衛となる */
function widen(g) {
  g.lineV = 2; const was = (g.party || []).filter(Boolean); g.party = Array.from({ length: PARTY_MAX }, (_, i) => was[i] ?? null);
  if (g.roster.length) g.flags.news8 = 1; // 初回の再開時に表示する案内
}
/** 後衛スキルの作り直しに伴い、習得済みの後衛スキルを外し、習得レベルと同じ数のSPを返還する。初めから習得していた分も含むため、SPが減ることはない。装備の付加性能は、同じ位置の新しいスキルに変換する */
function relearn(g) {
  g.lineV = 3; let back = 0; const ids = [...Object.keys(REAR_SKILLS), ...Object.keys(REAR_RENAMED)];
  for (const c of g.roster) for (const id of ids) if (c.skills[id]) { c.sp += c.skills[id]; back += c.skills[id]; delete c.skills[id]; }
  for (const it of [...g.gear, ...g.roster.flatMap((c) => Object.values(c.equip))]) for (const a of it?.affixes || []) if (a.id === 'skill' && REAR_RENAMED[a.skill]) a.skill = REAR_RENAMED[a.skill];
  if (back) g.flags.newsrear = 1; // 初回の再開時に表示する案内
}
const blank = () => ({ seen: {}, walked: {}, open: {}, lit: {}, beaten: {}, taken: {} });
/** 階ごとの記録。seen=地図、walked=歩いた場所、open=開いた扉と抜け道、lit=灯籠、beaten=倒した番人と主、taken=特別な宝箱 */
export const floorState = (g, n = g.run.floor) => (g.floors[n] ||= blank());
/** 保存領域を使用できるか */
export function canSave() { try { localStorage.setItem(`${KEY}-test`, '1'); localStorage.removeItem(`${KEY}-test`); return true; } catch { return false; } }
export function wipeSave() { try { localStorage.removeItem(KEY); } catch { /* 保存領域を使用できない環境 */ } }

/**
 * 編成の8つの枠。0〜3 が前衛、4〜7 が後衛で、i と i + 4 が同じ列となる。空いている枠は null
 */
export const line = (g) => Array.from({ length: PARTY_MAX }, (_, i) => g.roster.find((c) => c.id === g.party[i]) || null);
/** 編成中の仲間。空いている枠は含まない */
export const party = (g) => line(g).filter(Boolean);
/** 仲間 c の枠の番号。編成に含まれない場合は -1 */
export const slotOf = (g, c) => g.party.indexOf(c.id);
/** 枠 i に仲間 c を配置する。c が別の枠にいた場合は、元の仲間と入れ替える。編成の最後の1人は外せない */
export function assign(g, i, c) {
  if (!c) { if (g.party[i] && party(g).length < 2) return false; g.party[i] = null; return true; }
  const from = slotOf(g, c); if (from >= 0) g.party[from] = g.party[i] ?? null; g.party[i] = c.id; return true;
}
/** 前衛から順に探した、最初の空き枠。満員の場合は -1 */
export const vacancy = (g) => g.party.findIndex((id) => !id);
export const nextUid = (g) => g.uid++;

export function addChar(g, name, job, look) {
  if (g.roster.length >= ROSTER_MAX) return null;
  const c = newChar(nextUid(g), name, job, look);
  const { weapon, armor } = JOBS[job], start = [`${weapon}1`, armor.includes('heavy') ? 'mail1' : 'cloth1'];
  for (const id of start) c.equip[GEAR[id].slot] = plainGear(id, nextUid(g));
  restore(c); g.roster.push(c);
  const at = vacancy(g); if (at >= 0) g.party[at] = c.id;
  return c;
}
/** 推奨の8人。先頭の4人が前衛、続く4人が後衛となる */
export const STARTERS = [['アオイ', 'swordsman'], ['レン', 'guard'], ['ミオ', 'dual'], ['カイ', 'reaper'], ['ユズ', 'archer'], ['ソラ', 'healer'], ['ナギ', 'mage'], ['トウヤ', 'summoner']];
export const enroll = (g) => STARTERS.map(([name, job]) => addChar(g, name, job, 0));
export function removeChar(g, id) {
  const c = g.roster.find((x) => x.id === id); if (!c) return;
  for (const s in c.equip) if (c.equip[s]) g.gear.push(c.equip[s]);
  g.roster = g.roster.filter((x) => x.id !== id); g.party = g.party.map((x) => (x === id ? null : x));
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
export const shopItems = (g) => Object.keys(ITEMS).filter((k) => ITEMS[k].price && unlocked(g, ITEMS[k]));
/** 店で扱う装備か。変わり種と、装備できる職業がいない武器は扱わない */
const sold = (d) => !d.odd && inUse(d);
export const shopGear = (g) => Object.keys(GEAR).filter((k) => sold(GEAR[k]) && unlocked(g, GEAR[k]));
/** 納品後に並ぶ品。素材が未実装の品は含まない */
export const lockedGoods = (g) => [...Object.entries(ITEMS), ...Object.entries(GEAR).filter(([, d]) => sold(d))].filter(([, d]) => !unlocked(g, d) && Object.keys(d.unlock).every((m) => MATERIALS[m])).map(([id, d]) => ({ id, ...d }));
/** 店の一覧に、品名と納品の条件を表示するか。深い階層の品は、素材を1種類でも入手した後に表示する */
export const hinted = (g, d) => (d.rank || 1) <= 2 || Object.keys(d.unlock).some((m) => g.mats[m] !== undefined || g.given[m]);
export function buyItem(g, id) { if (g.gold < ITEMS[id].price || (g.bag[id] || 0) >= BAG_MAX) return false; g.gold -= ITEMS[id].price; g.bag[id] = (g.bag[id] || 0) + 1; return true; }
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

/* ---- 宿屋。戦闘不能の仲間がいる場合は、治療費を宿泊費に上乗せする ---- */
export const cureCost = (c) => 15 + 12 * c.lv;
/**
 * 宿泊の料金。base=宿泊費, cure=治療費, total=合計, down=戦闘不能の仲間。
 * able は、所持金で治療できる仲間。不足する場合は、編成中の仲間から順に支払える範囲とし、pay をその場合の合計とする
 */
export function innBill(g) {
  const p = party(g), base = p.length ? Math.round(6 + 4 * p.reduce((s, c) => s + c.lv, 0) / p.length) : 0, down = [...p, ...g.roster.filter((c) => !p.includes(c))].filter((c) => c.hp <= 0), able = []; let pay = base;
  for (const c of down) if (pay + cureCost(c) <= g.gold) { pay += cureCost(c); able.push(c); }
  const cure = down.reduce((s, c) => s + cureCost(c), 0); return { base, cure, total: base + cure, down, able, pay };
}
/** 宿泊する。支払える範囲で治療したうえで、全員を回復する。宿泊費が不足している場合は false */
export function stayInn(g) { const b = innBill(g); if (g.gold < b.base) return false; g.gold -= b.pay; for (const c of b.able) c.hp = 1; g.roster.forEach(restore); g.day++; return true; }

/** 編成中の職業 */
export const jobsOf = (g) => party(g).map((c) => c.job);

/* ---- 依頼 ---- */
export function questProgress(g, id) {
  const q = QUESTS[id], s = g.quests[id];
  if (!s) return 0;
  if (q.kind === 'kill') return Math.min(q.need, (g.kills[q.enemy] || 0) - s.base);
  if (q.kind === 'mat') return Math.min(q.need, g.mats[q.mat] || 0);
  if (q.kind === 'map') return Math.min(q.need, mapRate(g, q.floor));
  return g.flags[q.flag] ? 1 : 0;
}
/** 掲示板に並ぶ依頼。到達した階に応じて増える */
export const openQuests = (g) => Object.keys(QUESTS).filter((id) => (QUESTS[id].floor || 1) <= g.depth || g.quests[id]);
export function acceptQuest(g, id) { if (!g.quests[id]) g.quests[id] = { state: 'active', base: QUESTS[id].kind === 'kill' ? g.kills[QUESTS[id].enemy] || 0 : 0 }; }
export function reportQuest(g, id, rng) {
  const q = QUESTS[id], s = g.quests[id];
  if (!s || s.state !== 'active' || questProgress(g, id) < q.need) return null;
  if (q.kind === 'mat') g.mats[q.mat] -= q.need;
  s.state = 'done'; g.gold += q.gold;
  for (const k in q.items || {}) g.bag[k] = (g.bag[k] || 0) + q.items[k];
  let gear = null;
  if (q.gear) { gear = rollGear(rng, nextUid(g), { level: (q.floor || 1) + 1, minRarity: q.gear, jobs: jobsOf(g) }); g.gear.push(gear); discover(g, gear); }
  return { gold: q.gold, items: q.items || {}, gear };
}

/* ---- 探索 ---- */
const rooms = {}, ROOM = /[.,*↑→↓←1-9]/;
/** 踏破率。立ち入ることのできる床のうち、歩いた場所の割合。滑る床と崩れる床は、すべてを歩くことが難しいため、対象外とする */
export function mapRate(g, floor = 1) {
  const { map } = FLOORS[floor], all = (rooms[floor] ||= [...map.join('')].filter((c) => ROOM.test(c)).length);
  return Math.min(100, Math.floor(Object.keys(g.floors[floor]?.walked || {}).filter((k) => { const [x, y] = k.split(','); return ROOM.test(map[y]?.[x]); }).length / all * 100));
}
const spawn = (n) => FLOORS[n].foes.map((x) => ({ enemy: x.enemy, at: x.at || 0, alive: true }));
/** 探索を開始する。floor は出発する階 */
export function startRun(g, floor = 1) {
  g.run = { floor, ...FLOORS[floor].start, steps: 0, here: 0, danger: 0, foes: spawn(floor), past: {}, opened: {}, used: {}, loot: { gold: 0, mats: {}, bag: {}, gear: [] } };
  g.depth = Math.max(g.depth || 1, floor);
}
/** 階段で別の階へ移る。探索の獲得品と、各階の強敵の状態は引き継ぐ。at は、床が崩れて落ちた場合の到着位置 {x, y, dir}。初めて到達した階の場合は true を返す */
export function moveFloor(g, n, at) {
  const r = g.run, up = n < r.floor; r.past[r.floor] = r.foes; Object.assign(r, { floor: n, ...(at || FLOORS[n][up ? 'back' : 'start']), here: 0, danger: 0, foes: r.past[n] || spawn(n) });
  const first = n > g.depth; g.depth = Math.max(g.depth, n); return first;
}
export function gainLoot(g, l) {
  const r = g.run.loot;
  if (l.gold) { g.gold += l.gold; r.gold += l.gold; }
  for (const k in l.mats || {}) { g.mats[k] = (g.mats[k] || 0) + l.mats[k]; r.mats[k] = (r.mats[k] || 0) + l.mats[k]; }
  for (const k in l.bag || {}) { const n = Math.max(0, Math.min(l.bag[k], BAG_MAX - (g.bag[k] || 0))); g.bag[k] = (g.bag[k] || 0) + n; r.bag[k] = (r.bag[k] || 0) + n; }
  l.sold = 0; for (const it of l.gear || []) { discover(g, it); stow(g, r, it, l); }
}
/** 固有効果の図鑑に登録する。最初に獲得した装備の uid を記録し、獲得時の「新発見」の表示に使用する */
export function discover(g, it) { if (it.effect) (g.arcana ||= {})[it.effect.id] ??= it.uid; }
/** 装備を所持品に加える。上限に達している場合は、価値の低い方を自動で売却する。保護中の品と、固有効果の付いた品は、売却の対象としない */
function stow(g, r, it, l) {
  const worth = (x) => (x.effect ? 1e9 : 0) + sellPrice(x);
  if (g.gear.length >= STASH_MAX) {
    const low = g.gear.filter((x) => !x.lock && !x.effect).sort((a, b) => worth(a) - worth(b))[0], out = low && worth(low) < worth(it) ? low : it, p = sellPrice(out); g.gold += p; l.sold++; if (out === it || r.gear.includes(out.uid)) r.gold += p; if (out === it) return;
    g.gear.splice(g.gear.indexOf(out), 1);
  }
  g.gear.push(it); r.gear.push(it.uid);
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

/** 報酬と探索に関する効果は、値の高い順に4人分を合算する */
export const topFour = (all, k) => total([...all].sort((a, b) => (b.fx[k] || 0) - (a.fx[k] || 0)).slice(0, FRONT), k);
/** 良い装備の発見率の加算（%）。使用中の香の効果を含む */
export const luckOf = (g) => topFour(party(g).map((c) => derive(c)), 'mf') + (scentOf(g.run)?.mf || 0);
/** 勝利時の報酬 */
export function battleRewards(g, B, rng) {
  const P = party(g), live = P.filter((c) => c.hp > 0), all = P.map((c) => derive(c)), sum = (k) => topFour(all, k), jobs = jobsOf(g);
  const { floor } = g.run, parts = 1 + sum('drop') / 100, out = { exp: 0, gold: 0, mats: {}, bag: {}, gear: [], at: [], ups: [], was: P.map((c) => ({ lv: c.lv, exp: c.exp })) }, luck = luckOf(g);
  for (const [i, f] of B.foes.entries()) { // at は、装備を落とした敵の番号
    const e = f.e; out.exp += e.exp; out.gold += Math.round(e.gold * rng.range(.8, 1.2)); g.kills[f.id] = (g.kills[f.id] || 0) + 1;
    for (const [m, p] of e.mats) if (rng.chance(p * parts)) out.mats[m] = (out.mats[m] || 0) + 1;
    if (rng.chance(e.boss ? .6 : .05)) { const k = findItem(rng, floor); out.bag[k] = (out.bag[k] || 0) + 1; }
    if (e.drop) out.gear.push(rollGear(rng, nextUid(g), { level: floor + (e.lord ? 2 : 1), minRarity: e.drop.rarity, luck, unique: e.drop.unique, from: f.id, jobs }));
    else if (rng.chance(.17)) out.gear.push(rollGear(rng, nextUid(g), { level: floor, luck, unique: .015, from: f.id, jobs }));
    while (out.at.length < out.gear.length) out.at.push(i);
  }
  out.gold = Math.round(out.gold * (1 + sum('goldp') / 100)); gainLoot(g, out);
  for (const c of live) {
    const d = derive(c), up = gainExp(c, Math.round(out.exp * (1 + (d.fx.xp || 0) / 100)));
    if (up) out.ups.push({ c, up });
    const calm = skillLevel(c, 'calm', d); c.tp = Math.min(derive(c).tp, c.tp + (d.fx.tpr || 0) + (calm ? SKILLS.calm.value(calm) : 0)); if (d.fx.winhp) c.hp = Math.min(derive(c).hp, c.hp + Math.round(d.hp * d.fx.winhp / 100));
  }
  const care = Math.max(0, ...live.map((c) => skillLevel(c, 'care')));
  if (care) for (const c of live) { const d = derive(c); c.hp = Math.min(d.hp, c.hp + Math.round(d.hp * SKILLS.care.value(care))); }
  for (const c of live) c.ail = {};
  return out;
}
export const isBoss = (id) => !!ENEMIES[id].boss;
