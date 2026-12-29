// 迷宮内の移動と出来事。画面には依存しない。
import { FLOORS, ENEMIES, ITEMS, MATERIALS } from './data.js';
import { rollGear } from './items.js';
import { findItem, scentOf } from './goods.js';
import { gainLoot, luckOf, nextUid, party, floorState } from './state.js';
import { derive } from './chars.js';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 北・東・南・西
/** 水流の向き。DIRS の番号 */
export const FLOW = { '↑': 0, '→': 1, '↓': 2, '←': 3 };
const key = (x, y) => `${x},${y}`;
/** 探索ごとの記録（宝箱、採取場所など）に使用する名前。1階だけは、従来の保存データに合わせて階の番号を付けない */
export const spot = (g, x, y) => (g.run.floor === 1 ? key(x, y) : `${g.run.floor}:${key(x, y)}`);
const here = (g) => FLOORS[g.run.floor];
const raw = (g, x, y) => here(g).map[y]?.[x] ?? '#';

/** その場所の現在の状態。開いた扉や、いなくなった番人の場所は、石畳として扱う */
export function cellAt(g, x, y) {
  const c = raw(g, x, y);
  if (c === 'S' || c === 'H') return floorState(g).open[key(x, y)] ? ',' : c;
  if (c === 'G') return floorState(g).beaten[key(x, y)] ? ',' : c;
  if (c === 'B') return floorState(g).beaten[key(x, y)] && g.run.used[spot(g, x, y)] ? ',' : c;
  return c;
}
/** 視界を遮るもの */
export const isWall = (c) => c === '#' || c === '%' || c === 'D' || c === 'x' || c === 'S' || c === 'H';
const isPad = (c) => c >= '1' && c <= '9';
/** 立ち入ることのできる床 */
export const isFloor = (c) => c === '.' || c === ',' || c === '*' || c in FLOW || isPad(c);
const walkable = (g, x, y) => isFloor(cellAt(g, x, y));
export const isOpen = (g, x, y) => !!floorState(g).open[key(x, y)];
export const isLit = (g, x, y) => !!floorState(g).lit[key(x, y)];
export const isTaken = (g, x, y) => !!floorState(g).taken[key(x, y)];
/** 番人、または階層の主がいる場所。いない場合は null */
export function wardenAt(g, x, y) { const c = cellAt(g, x, y); return c === 'G' ? here(g).guard : c === 'B' && !floorState(g).beaten[key(x, y)] ? here(g).boss : null; }

/* ---- 強敵 ---- */
const span = (route) => route.reduce((s, [x, y], k) => { const [X, Y] = route[(k + 1) % route.length]; return s + Math.abs(X - x) + Math.abs(Y - y); }, 0);
/** 強敵の現在位置 */
export function foePos(g, i) {
  const d = here(g).foes[i], f = g.run.foes[i]; if (d.gaze) return { x: d.gaze[0], y: d.gaze[1] }; if (d.hunt) return { x: f.x ?? d.hunt[0], y: f.y ?? d.hunt[1] };
  const r = d.route; let n = f.at;
  for (let k = 0; ; k = (k + 1) % r.length) {
    const [x, y] = r[k], [X, Y] = r[(k + 1) % r.length], len = Math.abs(X - x) + Math.abs(Y - y);
    if (n < len) return { x: x + Math.sign(X - x) * n, y: y + Math.sign(Y - y) * n };
    n -= len;
  }
}
export const foeAt = (g, x, y) => g.run.foes.findIndex((f, i) => { if (!f.alive) return false; const p = foePos(g, i); return p.x === x && p.y === y; });
const SIGHT = 3;
/** 巨像が監視している場所の一覧。足を踏み入れると、戦闘になる */
export function watched(g) {
  const out = new Map();
  here(g).foes.forEach((d, i) => {
    const f = g.run.foes[i]; if (!d.gaze || !f.alive || f.calm) return; const [dx, dy] = DIRS[f.look ?? d.look];
    for (let n = 1; n <= SIGHT; n++) { const x = d.gaze[0] + dx * n, y = d.gaze[1] + dy * n; if (!walkable(g, x, y)) break; out.set(key(x, y), i); }
  });
  return out;
}
/** 大型の獣が通れる床だけを使い、最短の道のりを求める。戻り値は [次の位置, 歩数]。到達できない場合は null */
function track(g, from, to, limit) {
  const free = (x, y) => { const c = cellAt(g, x, y); return c === '.' || c === ','; }; if (!free(to.x, to.y)) return null;
  const seen = new Set([key(from.x, from.y)]); let edge = [[from.x, from.y, null]];
  for (let n = 1; n <= limit && edge.length; n++) {
    const next = []; for (const [x, y, first] of edge) for (const [dx, dy] of DIRS) { const X = x + dx, Y = y + dy, k = key(X, Y); if (seen.has(k) || !free(X, Y)) continue; seen.add(k); const s = first || { x: X, y: Y }; if (X === to.x && Y === to.y) return [s, n]; next.push([X, Y, s]); }
    edge = next;
  }
  return null;
}
/** 強敵を進める。接触した場合は、その番号を返す */
function moveFoes(g, from) {
  let hit = -1; const r = g.run, met = (a, b) => (b.x === r.x && b.y === r.y) || (a.x === r.x && a.y === r.y && b.x === from.x && b.y === from.y);
  r.foes.forEach((f, i) => {
    if (!f.alive || hit >= 0) return; const d = here(g).foes[i];
    if (d.gaze) { if (f.calm) f.calm--; f.look = ((f.look ?? d.look) + 1) % 4; return; }
    if (d.hunt) {
      const a = foePos(g, i), way = f.calm ? null : track(g, a, r, f.hot ? d.tire : d.sense), was = f.hot; f.hot = !!way; if (f.calm) f.calm--; f.roused = f.hot && !was;
      const back = way || track(g, a, { x: d.hunt[0], y: d.hunt[1] }, 400); if (!back) return; const [b] = back; f.x = b.x; f.y = b.y; if (met(a, b)) hit = i; return;
    }
    for (let n = 0; n < (d.pace || 1) && hit < 0; n++) { const a = foePos(g, i); f.at = (f.at + 1) % span(d.route); if (met(a, foePos(g, i))) hit = i; }
  });
  return hit;
}
/** 強敵から逃走した後に、すぐに接触しない位置まで離す */
export function retreat(g, i) { const d = here(g).foes[i], f = g.run.foes[i]; if (d.route) f.at = (f.at + Math.round(span(d.route) * .35)) % span(d.route); else { f.calm = 8; f.hot = false; if (d.hunt) [f.x, f.y] = d.hunt; } }

/* ---- 地図の記録 ---- */
/** 現在地から見える範囲を地図へ記録する */
export function reveal(g) {
  const { x, y, dir } = g.run, st = floorState(g), s = st.seen;
  if (walkable(g, x, y)) st.walked[key(x, y)] = 1;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s[key(x + i, y + j)] = 1;
  const [dx, dy] = DIRS[dir];
  for (let n = 1; n <= 4; n++) {
    const X = x + dx * n, Y = y + dy * n; s[key(X, Y)] = 1; s[key(X + dy, Y + dx)] = 1; s[key(X - dy, Y - dx)] = 1;
    if (!walkable(g, X, Y) && cellAt(g, X, Y) !== '~') break;
  }
}
export function turn(g, d) { g.run.dir = (g.run.dir + d + 4) % 4; reveal(g); }

/* ---- 移動 ---- */
/** 茨による傷の割合 */
const THORN = .05;
/**
 * 1歩進む。side は向きに対する移動方向（0=前、1=右、2=後、3=左）。
 * 戻り値 {moved, bump, door, flow:[通過した位置], warp, thorn, opened, battle:{ids,foe,spot}, text}
 */
export function step(g, side, rng) {
  const r = g.run, st = floorState(g), from = { x: r.x, y: r.y }, d = (r.dir + side) % 4, [dx, dy] = DIRS[d], c = cellAt(g, r.x + dx, r.y + dy);
  let nx = r.x + dx, ny = r.y + dy, door = false;
  if (c === 'x' && !isOpen(g, nx, ny)) {
    if (here(g).gaps[key(nx, ny)] !== d) return { bump: true, text: '茂みの奥に、細い抜け道が見えます。反対側からであれば、開けそうです。' };
    st.open[key(nx, ny)] = 1; return { bump: true, opened: true, text: '茂みを切り開き、抜け道を開通しました。以後は、両側から通行できます。' };
  }
  if (c === 'D' || c === 'x') { nx += dx; ny += dy; door = true; }
  const warden = wardenAt(g, nx, ny); if (warden) return { bump: true, battle: { ids: [warden], spot: [nx, ny] } };
  if (!walkable(g, nx, ny)) return { bump: true };
  const fight = (i, o) => ({ ...o, battle: { ids: [r.foes[i].enemy], foe: i } });
  const at = foeAt(g, nx, ny); if (at >= 0) return fight(at, { bump: true });
  const stare = watched(g).get(key(nx, ny));
  r.x = nx; r.y = ny; r.steps++; r.here = (r.here || 0) + 1; const out = { moved: true, door };
  if (stare !== undefined) { reveal(g); return fight(stare, { ...out, stare: true }); }

  /* 床の仕掛け */
  let now = cellAt(g, r.x, r.y);
  if (now in FLOW) { // 岸に着くか、行き止まりになるまで流される
    out.flow = [];
    for (let n = 0; n < 60 && now in FLOW; n++) {
      const [fx, fy] = DIRS[FLOW[now]], X = r.x + fx, Y = r.y + fy; if (!walkable(g, X, Y)) break; const i = foeAt(g, X, Y); reveal(g); if (i >= 0) return fight(i, out);
      r.x = X; r.y = Y; now = cellAt(g, X, Y); out.flow.push({ x: X, y: Y });
    }
  }
  if (isPad(now)) { reveal(g); here(g).map.some((row, y) => [...row].some((v, x) => { if (v !== now || (x === r.x && y === r.y)) return false; r.x = x; r.y = y; out.warp = true; return true; })); }
  if (now === '*') { out.thorn = 0; for (const p of party(g)) if (p.hp > 1) { const v = Math.min(p.hp - 1, Math.max(1, Math.round(derive(p).hp * THORN))); p.hp -= v; out.thorn += v; } }

  const hit = moveFoes(g, out.flow || out.warp ? { x: -1, y: -1 } : from); reveal(g);
  if (hit >= 0) return fight(hit, out);
  r.danger += rng.range(4, 11) * (scentOf(r)?.rate ?? 1); if (r.scent && --r.scent.left <= 0) { out.faded = ITEMS[r.scent.id].name; delete r.scent; }
  if (r.danger >= 100 || (r.danger > 60 && rng.chance((r.danger - 60) / 260))) { r.danger = 0; out.battle = { ids: pickGroup(g, rng) }; }
  return out;
}
/** 遭遇する敵の組み合わせ。入口付近と、隊のレベルが低い間は、少数の敵だけが現れる */
export function pickGroup(g, rng) {
  const P = party(g), lv = P.reduce((s, c) => s + c.lv, 0) / P.length, f = here(g), calm = f.near ? g.run.y >= f.near && (g.run.here ?? g.run.steps) < 25 : (g.run.here || 0) < 12;
  return rng.weighted(f.groups.filter((o) => o.min <= (calm ? 0 : lv >= f.brave ? 2 : 1)).map((o) => o.list));
}

/* ---- 正面のもの ---- */
const lamps = (g) => { const l = []; here(g).map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'L') l.push(key(x, y)); })); return l; };
/** まだ火のともっていない灯籠の数 */
export const lampsLeft = (g) => lamps(g).filter((k) => !floorState(g).lit[k]).length;
/** 正面にあるもの。{kind, x, y, k, label} */
export function facing(g) {
  const [dx, dy] = DIRS[g.run.dir], x = g.run.x + dx, y = g.run.y + dy, c = cellAt(g, x, y), k = spot(g, x, y), r = g.run, n = r.floor, it = (kind, label) => ({ kind, x, y, k, label });
  if (c === 'c') return r.opened[k] ? null : it('chest', '宝箱を開ける');
  if (c === 'C') return isTaken(g, x, y) ? null : it('special', '宝箱を開ける');
  if ('glm'.includes(c)) return r.used[k] ? null : it('gather', { g: '採取する', l: '水蓮の実を採取する', m: '月長石を採掘する' }[c]);
  if (c === 'f') return r.used[k] ? null : it('spring', '泉の水を飲む');
  if (c === '<') return n === 1 ? it('exit', '町へ戻る') : it('up', '上り階段を調べる');
  if (c === '>') return it('stairs', FLOORS[n + 1] ? `地下${n + 1}階へ下りる` : '階段を調べる');
  if (c === 'D') return it('door', '扉を開けて進む');
  if (c === 'x') return it('gap', isOpen(g, x, y) ? '抜け道を通る' : '茂みを調べる');
  if (c === 'L') return isLit(g, x, y) ? null : it('lamp', '灯籠に火をともす');
  if (c === 'S') return it('seal', '封印の扉を調べる'); if (c === 'H') return it('seal', '扉を調べる');
  const w = wardenAt(g, x, y); if (w) return it('guard', c === 'B' ? `${ENEMIES[w].name}に挑む（ボス）` : '仮面に近づく（強敵）');
  if (c === 'B') return it('echo', '残された琥珀に触れる（再戦）');
  return null;
}
/** 採取できるもの。[素材, 最少, 最多, 確率] */
const GATHER = { g: [['herb', 2, 3, 1], ['resin', 1, 1, .5]], l: [['lotus', 1, 2, 1], ['herb', 1, 1, .5]], m: [['moonstone', 1, 2, 1], ['resin', 1, 1, .4]] };

/** 正面のものを調べる。戻り値 {text, gear, battle, exit, up, down, first} */
export function interact(g, rng) {
  const f = facing(g); if (!f) return null;
  const r = g.run, st = floorState(g), at = key(f.x, f.y), luck = luckOf(g), { level, gear: grade = level } = here(g), jobs = party(g).map((c) => c.job);
  const names = (l) => [...Object.entries(l.mats || {}).map(([k, n]) => `${MATERIALS[k].name}×${n}`), ...Object.entries(l.bag || {}).map(([k, n]) => `${ITEMS[k].name}×${n}`), ...(l.gold ? [`${l.gold}G`] : [])].join('、');
  if (f.kind === 'chest') {
    r.opened[f.k] = 1; const l = { gear: [], bag: {}, gold: 0 };
    if (rng.chance(.72)) l.gear.push(rollGear(rng, nextUid(g), { level: grade, minRarity: rng.chance(.7) ? 1 : 0, luck, unique: .03, from: 'chest', jobs }));
    else { const k = findItem(rng, grade); l.bag[k] = ITEMS[k].price > 200 || !ITEMS[k].price ? 1 : rng.int(1, 2); }
    l.gold = Math.round(rng.int(20, 60) * (.5 + level * .5)); gainLoot(g, l); return { text: `宝箱を開け、${names(l)}を獲得しました。`, gear: l.gear };
  }
  if (f.kind === 'special') { st.taken[at] = 1; const gold = 300 * level, l = { gear: [rollGear(rng, nextUid(g), { level: grade + 1, minRarity: 3, luck, unique: .4, from: 'chest', jobs })], gold }; gainLoot(g, l); return { text: `特別な宝箱を開け、${gold}Gと装備を獲得しました。`, gear: l.gear }; }
  if (f.kind === 'gather') {
    r.used[f.k] = 1; if (rng.chance(.12)) return { text: '採取の最中に、魔物が現れました。', battle: { ids: pickGroup(g, rng) } };
    const l = { mats: {} }; for (const [m, a, b, p] of GATHER[cellAt(g, f.x, f.y)]) if (rng.chance(p)) l.mats[m] = rng.int(a, b); gainLoot(g, l); return { text: `${names(l)}を採取しました。` };
  }
  if (f.kind === 'spring') { r.used[f.k] = 1; for (const c of party(g)) if (c.hp > 0) { const d = derive(c); c.hp = Math.min(d.hp, c.hp + Math.round(d.hp * .6)); c.tp = Math.min(d.tp, c.tp + Math.round(d.tp * .5)); c.ail = {}; } return { text: '澄んだ泉の水を飲み、HPとTPが回復しました。' }; }
  if (f.kind === 'lamp') {
    st.lit[at] = 1; const left = lampsLeft(g); if (left) return { lamp: true, text: `灯籠に火をともしました。残りは${left}つです。` };
    here(g).map.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'S') st.open[key(x, y)] = 1; })); return { lamp: true, unsealed: true, text: 'すべての灯籠に火がともりました。遠くで、重い扉の開く音がします。' };
  }
  if (f.kind === 'seal') return { text: cellAt(g, f.x, f.y) === 'S' ? `固く閉ざされた扉です。火のともっていない灯籠が、あと${lampsLeft(g)}つあります。` : '大樹の根が、扉を閉ざしています。この場の主を倒すまで、開きそうにありません。' };
  if (f.kind === 'echo') return { battle: { ids: [here(g).boss], spot: [f.x, f.y], echo: true } };
  if (f.kind === 'exit') return { exit: true };
  if (f.kind === 'up') return { up: r.floor - 1 };
  if (f.kind === 'stairs') {
    const flag = r.floor === 1 ? 'stairs' : `stairs${r.floor}`, first = !g.flags[flag], next = FLOORS[r.floor + 1]; g.flags[flag] = 1;
    return next ? { down: r.floor + 1, first } : { first, text: `地下${r.floor + 1}階へ続く階段です。${first ? `地下${r.floor}階までの踏破を記録しました。` : ''}この先は、今後の更新で実装します。` };
  }
  return { step: true };
}
/** 番人または階層の主に勝利した際の処理。初めて倒した場合は true */
export function beat(g, [x, y]) {
  const st = floorState(g), first = !st.beaten[key(x, y)]; st.beaten[key(x, y)] = 1; g.run.used[spot(g, x, y)] = 1;
  if (raw(g, x, y) === 'B') here(g).map.forEach((row, Y) => [...row].forEach((c, X) => { if (c === 'H') st.open[key(X, Y)] = 1; }));
  return first;
}
