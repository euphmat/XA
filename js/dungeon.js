// 迷宮内の移動と出来事。画面には依存しない。
import { FLOORS, ITEMS, MATERIALS } from './data.js';
import { rollGear } from './items.js';
import { gainLoot, nextUid, party } from './state.js';
import { derive } from './chars.js';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 北・東・南・西
const key = (x, y) => `${x},${y}`;
export const cellAt = (g, x, y) => FLOORS[g.run.floor].map[y]?.[x] ?? '#';
export const isWall = (c) => c === '#' || c === '%' || c === 'D' || c === 'x';
const isObject = (c) => '<>cCgf'.includes(c);

/** 番人が残っているか */
export const guardAlive = (g) => !g.floor.special;
export const guardHere = (g, x, y) => cellAt(g, x, y) === 'G' && guardAlive(g);
const walkable = (g, x, y) => { const c = cellAt(g, x, y); return c === '.' || c === ',' || (c === 'G' && !guardAlive(g)); };

/** 強敵の現在位置 */
export function foePos(g, i) {
  const r = FLOORS[g.run.floor].foes[i].route, f = g.run.foes[i]; let n = f.at;
  for (let k = 0; ; k = (k + 1) % r.length) {
    const [x, y] = r[k], [X, Y] = r[(k + 1) % r.length], len = Math.abs(X - x) + Math.abs(Y - y);
    if (n < len) return { x: x + Math.sign(X - x) * n, y: y + Math.sign(Y - y) * n };
    n -= len;
  }
}
const routeLen = (g, i) => { const r = FLOORS[g.run.floor].foes[i].route; return r.reduce((s, [x, y], k) => { const [X, Y] = r[(k + 1) % r.length]; return s + Math.abs(X - x) + Math.abs(Y - y); }, 0); };
export const foeAt = (g, x, y) => g.run.foes.findIndex((f, i) => { if (!f.alive) return false; const p = foePos(g, i); return p.x === x && p.y === y; });

/** 現在地から見える範囲を地図へ記録する */
export function reveal(g) {
  const { x, y, dir } = g.run, s = g.floor.seen;
  if (walkable(g, x, y)) g.floor.walked[key(x, y)] = 1;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s[key(x + i, y + j)] = 1;
  const [dx, dy] = DIRS[dir];
  for (let n = 1; n <= 4; n++) {
    const X = x + dx * n, Y = y + dy * n; s[key(X, Y)] = 1; s[key(X + dy, Y + dx)] = 1; s[key(X - dy, Y - dx)] = 1;
    if (!walkable(g, X, Y)) break;
  }
}
export function turn(g, d) { g.run.dir = (g.run.dir + d + 4) % 4; reveal(g); }

/** 強敵を1マス進める。接触した場合は、その番号を返す */
function moveFoes(g, from) {
  let hit = -1;
  g.run.foes.forEach((f, i) => {
    if (!f.alive) return;
    const a = foePos(g, i); f.at = (f.at + 1) % routeLen(g, i); const b = foePos(g, i);
    if ((b.x === g.run.x && b.y === g.run.y) || (a.x === g.run.x && a.y === g.run.y && b.x === from.x && b.y === from.y)) hit = i;
  });
  return hit;
}

/**
 * 1歩進む。side は向きに対する移動方向（0=前、1=右、2=後、3=左）。
 * 戻り値 {moved, bump, door, battle:{ids,foe}, text}
 */
export function step(g, side, rng) {
  const r = g.run, from = { x: r.x, y: r.y }, [dx, dy] = DIRS[(r.dir + side) % 4], c = cellAt(g, r.x + dx, r.y + dy);
  let nx = r.x + dx, ny = r.y + dy, door = false;
  if (c === 'x' && !g.floor.shortcut) {
    if (dy < 0) return { bump: true, text: '茂みの奥に、細い抜け道が見えます。反対側からであれば、開けそうです。' };
    g.floor.shortcut = true; return { bump: true, opened: true, text: '茂みを切り開き、抜け道を開通しました。以後は、両側から通行できます。' };
  }
  if (c === 'D' || c === 'x') { nx += dx; ny += dy; door = true; }
  if (guardHere(g, nx, ny)) return { bump: true, battle: { ids: ['guardian'], guard: true } };
  if (!walkable(g, nx, ny)) return { bump: true };
  const at = foeAt(g, nx, ny);
  if (at >= 0) return { bump: true, battle: { ids: [r.foes[at].enemy], foe: at } };
  r.x = nx; r.y = ny; r.steps++;
  const hit = moveFoes(g, from); reveal(g);
  if (hit >= 0) return { moved: true, door, battle: { ids: [r.foes[hit].enemy], foe: hit } };
  r.danger += rng.range(4, 11);
  if (r.danger >= 100 || (r.danger > 60 && rng.chance((r.danger - 60) / 260))) { r.danger = 0; return { moved: true, door, battle: { ids: pickGroup(g, rng) } }; }
  return { moved: true, door };
}
export function pickGroup(g, rng) {
  const P = party(g), lv = P.reduce((s, c) => s + c.lv, 0) / P.length, near = g.run.y >= 14 && g.run.steps < 25;
  return rng.weighted(FLOORS[g.run.floor].groups.filter((o) => o.min <= (near ? 0 : lv >= 3 ? 2 : 1)).map((o) => o.list));
}

/** 正面にあるもの */
export function facing(g) {
  const [dx, dy] = DIRS[g.run.dir], x = g.run.x + dx, y = g.run.y + dy, c = cellAt(g, x, y), k = key(x, y), r = g.run;
  if (c === 'c') return r.opened[k] ? null : { kind: 'chest', k, label: '宝箱を開ける' };
  if (c === 'C') return g.flags.special ? null : { kind: 'special', k, label: '宝箱を開ける' };
  if (c === 'g') return r.used[k] ? null : { kind: 'gather', k, label: '採取する' };
  if (c === 'f') return r.used[k] ? null : { kind: 'spring', k, label: '泉の水を飲む' };
  if (c === '<') return { kind: 'exit', k, label: '町へ戻る' };
  if (c === '>') return { kind: 'stairs', k, label: '階段を調べる' };
  if (c === 'D') return { kind: 'door', k, label: '扉を開けて進む' };
  if (c === 'x') return { kind: 'gap', k, label: g.floor.shortcut ? '抜け道を通る' : '茂みを調べる' };
  if (guardHere(g, x, y)) return { kind: 'guard', k, label: '仮面に近づく（強敵）' };
  return null;
}

/** 正面のものを調べる。戻り値 {text, gear, battle, exit} */
export function interact(g, rng) {
  const f = facing(g); if (!f) return null;
  const r = g.run, luck = party(g).reduce((s, c) => s + (derive(c).fx.mf || 0), 0), level = FLOORS[r.floor].level;
  const names = (l) => [...Object.entries(l.mats || {}).map(([k, n]) => `${MATERIALS[k].name}×${n}`), ...Object.entries(l.bag || {}).map(([k, n]) => `${ITEMS[k].name}×${n}`), ...(l.gold ? [`${l.gold}G`] : [])].join('、');
  if (f.kind === 'chest') {
    r.opened[f.k] = 1; const l = { gear: [], bag: {}, gold: 0 };
    if (rng.chance(.72)) l.gear.push(rollGear(rng, nextUid(g), { level, minRarity: rng.chance(.7) ? 1 : 0, luck, unique: .05, from: 'chest' }));
    else l.bag[rng.weighted([['potion', 5], ['potion2', 2], ['tonic', 2], ['salts', 1]])] = rng.int(1, 2);
    l.gold = rng.int(20, 60); gainLoot(g, l); return { text: `宝箱を開け、${names(l)}を獲得しました。`, gear: l.gear };
  }
  if (f.kind === 'special') { g.flags.special = 1; const l = { gear: [rollGear(rng, nextUid(g), { level: level + 1, minRarity: 3, luck, unique: .5, from: 'chest' })], gold: 300 }; gainLoot(g, l); return { text: '番人の宝箱を開け、300Gと装備を獲得しました。', gear: l.gear }; }
  if (f.kind === 'gather') {
    r.used[f.k] = 1; if (rng.chance(.12)) return { text: '採取の最中に、魔物が現れました。', battle: { ids: pickGroup(g, rng) } };
    const l = { mats: { herb: rng.int(2, 3) } }; if (rng.chance(.5)) l.mats.resin = 1; gainLoot(g, l); return { text: `${names(l)}を採取しました。` };
  }
  if (f.kind === 'spring') { r.used[f.k] = 1; for (const c of party(g)) if (c.hp > 0) { const d = derive(c); c.hp = Math.min(d.hp, c.hp + Math.round(d.hp * .6)); c.tp = Math.min(d.tp, c.tp + Math.round(d.tp * .5)); c.ail = {}; } return { text: '澄んだ泉の水を飲み、HPとTPが回復しました。' }; }
  if (f.kind === 'exit') return { exit: true };
  if (f.kind === 'stairs') { const first = !g.flags.stairs; g.flags.stairs = 1; return { text: `地下2階へ続く階段です。${first ? '地下1階の踏破を記録しました。' : ''}この先は、今後の更新で実装します。`, first }; }
  return { step: true };
}
export { isObject };
