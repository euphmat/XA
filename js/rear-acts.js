// 後衛スキルの処理。戦闘の計算（battle.js）が、きっかけとなる出来事をここへ伝える。定義は skills-rear.js、演出は rear-moves.js が担当する。
// きっかけは待ち行列に記録し、行動が終わった時点で、記録した順に発動する（多段攻撃の途中には割り込まない）。後衛スキルが、別の後衛スキルのきっかけになる場合もある。
// 1回の行動の間に、同じ者の同じスキルは1度だけ発動するため、連鎖は必ず終わる
import { SKILLS, INFUSE } from './data.js';
import { skillLevel, healPower } from './chars.js';
import { skillOf } from './powers.js';
import { keepOf } from './skills-rear.js';
import { FRONT, isFront, matchup } from './rules.js';
import { mateOf, frontOf, rearOf } from './battle.js';

/** 後衛スキルによる攻撃の定義。通常攻撃ともスキルとも異なるため、装備による通常攻撃の追加ダメージは発生しない */
const REAR_ACT = { target: 'foe', multi: true };
/** 後衛スキルの習得レベル。未習得の場合は 0 */
export const rearLevel = (a, id) => (SKILLS[id].job === a.d.job ? skillLevel(a.ref, id, a.d) : 0);
/** 蓄えている値の一覧。[[スキルの id, 値, 上限], ...]。画面の表示に使用する */
export const stored = (a) => Object.entries(a.store || {}).filter(([id, v]) => v && rearLevel(a, id)).map(([id, v]) => [id, id === 'backlash' ? Math.max(1, Math.round(v * 100)) : v, keepOf(SKILLS[id], rearLevel(a, id))]);

/** 1回の行動の間だけ使用する、後衛スキルの窓口を作成する。c は、戦闘の計算の部品 */
export function makeSupport(B, c) {
  const { push, at, actor, rng, foes, allies, alive, ailOf } = c, pend = [], done = new Set(); let busy = false, spare = 0; const reach = new Set(); // reach は、行動した者がこの番に攻撃した敵
  /** 後衛にいて、麻痺していない場合に限り、発動できる */
  const ready = (m) => !!m && alive(m) && !isFront(m.slot) && !ailOf(m).stun;
  /** 前衛 u の真後ろにいる、id を習得した味方。[味方, 習得レベル]。いない場合は null */
  const behind = (u, id) => { if (u?.side !== 'a' || !isFront(u.slot)) return null; const m = mateOf(B, u), n = ready(m) ? rearLevel(m, id) : 0; return n ? [m, n] : null; };
  /** 後衛にいる、id を習得した全員 */
  const every = (id) => rearOf(B).filter(ready).map((m) => [m, rearLevel(m, id)]).filter(([, n]) => n);
  const spentOut = (m, id) => SKILLS[id].once && m.used[id] === B.turn, use = (m, id) => { if (SKILLS[id].once) m.used[id] = B.turn; };
  /** 行動が終わった時点で発動するよう、記録する。key は、対象ごとに発動するスキルの区別、o.front は前衛でも発動する場合、o.calm は敵がいなくても発動する場合 */
  const reserve = (who, id, fn, o = {}) => { if (!who) return; const [m, n] = who, k = `${m.i} ${id} ${o.key ?? ''}`; if (done.has(k) || spentOut(m, id)) return; done.add(k); pend.push({ m, n, id, fn, ...o }); };
  const flush = () => {
    if (busy) return; share(); busy = true;
    for (let p; (p = pend.shift());) { const { m, n, id, fn, front, calm } = p; if (!alive(m) || ailOf(m).stun || !front && isFront(m.slot) || !calm && !foes().length || spentOut(m, id)) continue; if (fn(m, n, SKILLS[id]) !== false) use(m, id); }
    busy = false;
  };
  const note = (m, id, o) => push('act', { ...at(m), kind: 'cast', name: SKILLS[id].name, skill: id, support: true, rear: true, ...o });
  /** 後衛スキルによる攻撃。list の全員に、hits 回ずつ攻撃する */
  const shoot = (m, n, id, list, { elem = SKILLS[id].elem, magic = false, k = 1, pry = 0, keen, ...more } = {}) => {
    list = list.filter((f) => f && alive(f)); if (!list.length) return false; const s = SKILLS[id];
    push('act', { ...at(m), kind: magic ? 'cast' : 'attack', name: s.name, skill: id, elem, target: at(list[0]), rear: true, ...(more.all ? { all: true } : {}), ...(more.tint ? { tint: more.tint } : {}) });
    for (let hit = 0; hit < (s.shots?.(n) || 1); hit++) for (const f of list) if (alive(f) && c.strike(m, f, { power: s.power(n) * k, elem, magic, s: REAR_ACT, lv: n, hit, auto: true, keen, pry: hit ? 0 : pry })) for (const x in s.ail) c.inflict(f, x, s.ail[x](n), m);
  };
  /** 後衛スキルで狙う敵。同じ列の前衛が攻撃した敵、ブレイク中の敵、弱点を突ける敵の順に優先する */
  const prey = (m, elem) => { const aim = B.foes[B.aim[m.slot % FRONT]], worth = (f) => (f === aim ? 1.5 : 0) + (f.broken ? 1 : 0) + matchup(f.e.mod, elem) + rng.next() * .1; return foes().map((f) => [f, worth(f)]).sort((x, y) => y[1] - x[1])[0]?.[0]; };
  const rate = (u) => u.ref.hp / u.d.hp, frail = (l) => [...l].sort((x, y) => rate(x) - rate(y))[0];
  /** 蓄える値を増やす。上限に達した場合は true を返す */
  const save = (m, n, id, v) => { const top = keepOf(SKILLS[id], n); m.store[id] = Math.min(top, (m.store[id] || 0) + v); return m.store[id] >= top; };
  const mark = (f, id, val) => push('store', { ...at(f), id, val, max: 3 });
  const dark = (m) => ({ magic: m.d.mat > m.d.atk });
  /** 恵みの余滴。回復の超過分を分配する */
  const share = () => { const over = spare; spare = 0; if (over < 1) return; const who = every('blessing').sort((x, y) => y[1] - x[1])[0]; reserve(who, 'blessing', (m, n, s) => { const u = frail(B.allies.filter((x) => alive(x) && x.ref.hp < x.d.hp)); if (!u) return false; note(m, 'blessing', { target: at(u) }); c.heal(u, over * s.share(n)); }, { calm: true }); };
  /** 死の刻限。刻印を1つ刻む */
  const brand = (f) => { const who = every('deathmark').sort((x, y) => y[1] - x[1])[0]; if (!who || !alive(f)) return; f.brand = Math.min(3, (f.brand || 0) + 1); mark(f, 'deathmark', f.brand); if (f.brand >= 3) reserve(who, 'deathmark', (m, n) => { f.brand = 0; return shoot(m, n, 'deathmark', [f], dark(m)); }, { key: f.i }); };

  return {
    flush, busy: () => busy, waiting: () => pend.length > 0,
    /** ターンが変わる際に、発動の記録を消す */
    renew() { done.clear(); },

    /* ---- 番と交代 ---- */
    /** a が交代して前に出て、m が後衛へ下がった */
    swapped(a, m) {
      for (const u of [a, m]) { const n = rearLevel(u, 'entryblade'); if (n) reserve([u, n], 'entryblade', (x, lv, s) => shoot(x, lv, 'entryblade', [prey(x, s.elem)]), { front: true }); }
      this.burst(a);
      const n = ready(m) && rearLevel(m, 'possess'), sp = n && c.spiritsOf(m)[0]; if (sp) reserve([m, n], 'possess', (x, lv, s) => { const el = skillOf(x.d, sp.skill).elem || 'light'; note(x, 'possess', { target: at(a), spirit: sp.i, elem: el }); c.bless(a, { enchant: s.imbue }, lv, s.turns, el); });
    },
    /** 前衛の戦闘不能に伴い、a が前に出た */
    stepped(a) {
      const n = rearLevel(a, 'avenge'); if (n) reserve([a, n], 'avenge', (m, lv, s) => { c.gainBp(m, s.bpup(lv)); shoot(m, lv, 'avenge', [actor.side === 'f' && alive(actor) ? actor : foes()[0]]); }, { front: true });
      this.burst(a);
    },
    /** 盾の反攻。前に出た瞬間に、蓄えた衝撃を打ち返す */
    burst(a) { const n = rearLevel(a, 'backlash'); if (n && a.store.backlash) reserve([a, n], 'backlash', (m, lv, s) => { const k = Math.min(1, m.store.backlash); m.store.backlash = 0; return shoot(m, lv, 'backlash', [prey(m, s.elem)], { k, pry: s.pry(lv) }); }, { front: true }); },
    /** 前衛 a が行動を終えた */
    turned(a) {
      const all = [...reach], last = B.prior; if (all.length) B.prior = { by: a.i, foes: all.map((f) => f.i) };
      const f = last && last.by !== a.i && all.find((x) => alive(x) && last.foes.includes(x.i)); if (f) reserve(behind(a, 'shadowrun'), 'shadowrun', (m, n) => shoot(m, n, 'shadowrun', [f]));
      reserve(behind(a, 'coverfire'), 'coverfire', (m, n, s) => shoot(m, n, 'coverfire', [prey(m, s.elem)]));
    },

    /* ---- 前衛の行動 ---- */
    /** a がBPを up 消費した */
    boosted(a, up) { const who = behind(a, 'warcry'); if (who) { save(...who, 'warcry', up); push('store', { ...at(who[0]), id: 'warcry', val: who[0].store.warcry, max: 3 }); } },
    /** 闘気の解放。前衛 a がこれから行う攻撃の、威力の倍率を返す */
    release(a, cmd) {
      const n = a.store.warcry && isFront(a.slot) ? rearLevel(a, 'warcry') : 0, s = cmd.type === 'skill' && SKILLS[cmd.id]; if (!n || cmd.type !== 'attack' && !(s && ['phys', 'magic'].includes(s.type) && a.ref.tp >= c.costOf(a, cmd.id))) return 1;
      const v = a.store.warcry; a.store.warcry = 0; note(a, 'warcry', { val: v }); return 1 + SKILLS.warcry.fervor(n) * v;
    },
    /** a がスキルを使用した。cost は消費したTP */
    cast(a, cost) {
      for (const who of every('circulate')) if (save(...who, 'circulate', 1)) reserve(who, 'circulate', (m, n) => { m.store.circulate = 0; const sum = (el) => foes().reduce((v, f) => v + matchup(f.e.mod, el), rng.next() * .1); shoot(m, n, 'circulate', foes(), { elem: INFUSE.map((el) => [el, sum(el)]).sort((x, y) => y[1] - x[1])[0][0], magic: true, all: true }); });
      if (cost > 0) reserve(behind(a, 'bloodtithe'), 'bloodtithe', (m, n, s) => { if (rate(m) <= .3 || !alive(a) || a.ref.tp >= a.d.tp) return false; m.ref.hp = Math.max(1, m.ref.hp - Math.round(m.d.hp * s.toll(n))); note(m, 'bloodtithe', { hp: m.ref.hp, target: at(a) }); c.gainTp(a, Math.max(1, cost * s.backtp(n))); }, { calm: true });
    },
    /** a が「防御」した */
    guarded(a) { reserve(behind(a, 'spreadguard'), 'spreadguard', (m, n, s) => { note(m, 'spreadguard'); for (const u of allies()) c.bless(u, { aegis: () => +(1 - s.cutp(n)).toFixed(3) }, n, s.turns); }); },
    /** アイテム it を、味方 list に使用した。more は効果の倍率、last は期間の延長 */
    shared(it, list, more, last) {
      const u0 = every('sharedose').sort((x, y) => y[1] - x[1])[0], rest = B.allies.filter((x) => alive(x) && !list.includes(x)); if (!u0 || !rest.length) return;
      reserve(u0, 'sharedose', (m, n, s) => {
        const ill = (x) => (Object.keys(x.ref.ail).length ? 1 : 0), dry = (x) => 1 - x.ref.tp / x.d.tp, worth = (x) => (it.heal || it.full ? (1 - rate(x)) * 2 : 0) + (it.tp || it.full ? dry(x) : 0) + (it.cure ? ill(x) : 0) + (isFront(x.slot) ? .05 : 0) + (it.mods && isFront(x.slot) ? 1 : 0);
        const u = rest.filter(alive).map((x) => [x, worth(x)]).filter(([, v]) => v > .06).sort((x, y) => y[1] - x[1])[0]?.[0]; if (!u) return false; const k = s.share(n);
        note(m, 'sharedose', { target: at(u) }); if (it.heal || it.full) c.heal(u, (it.full ? u.d.hp : it.heal * more) * k); if (it.tp || it.full) c.gainTp(u, (it.full ? u.d.tp : it.tp * more) * k); if (it.cure && ill(u)) { u.ref.ail = {}; push('cure', at(u)); }
        if (it.mods) c.bless(u, Object.fromEntries(Object.entries(it.mods).map(([x, v]) => [x, () => v])), 1, it.turns + last);
      }, { calm: true });
    },

    /* ---- 敵への攻撃 ---- */
    /** 敵 f のHPが、was から hp に減少した。hand は攻撃した味方（後衛スキルと継続するダメージの場合は null）、o はダメージの詳細 */
    wound(f, was, hp, hand, o) {
      for (const th of [.5, .25]) if (hp && was > f.max * th && hp <= f.max * th) for (const who of every('deathgaze')) { const key = `${f.i} ${th}`, seen = who[0].seen ||= new Set(); if (!seen.has(key)) { seen.add(key); reserve(who, 'deathgaze', (m, n) => shoot(m, n, 'deathgaze', [f], dark(m)), { key }); } }
      if (o.dot || !o.elem) return;
      if (f.met?.turn !== B.turn) f.met = { turn: B.turn, els: new Set() }; f.met.els.add(o.elem); if (f.met.els.size >= 3) { const elem = o.elem; for (const who of every('trichain')) reserve(who, 'trichain', (m, n) => shoot(m, n, 'trichain', foes(), { elem, magic: true, all: true })); }
      if (!hand || busy || !isFront(hand.slot)) return; if (hand === actor) reach.add(f);
      if (!o.extra) for (const who of every('tempo')) if (save(...who, 'tempo', 1)) reserve(who, 'tempo', (m, n, s) => { m.store.tempo = 0; const u = mateOf(B, m), to = u && alive(u) && u.bp < c.bpMax ? u : m; note(m, 'tempo', { target: at(to) }); c.gainBp(to, s.bpup(n)); }, { calm: true });
      if (INFUSE.includes(o.elem)) { const { elem } = o; reserve(behind(hand, 'backcast'), 'backcast', (m, n) => shoot(m, n, 'backcast', [alive(f) ? f : prey(m, elem)], { elem, magic: true })); }
      if (o.weak) {
        const who = every('analyze').sort((x, y) => y[1] - x[1])[0]; if (who && hp && !done.has(`lore ${f.i}`) && (f.lore?.n || 0) < 3) { done.add(`lore ${f.i}`); f.lore = { n: (f.lore?.n || 0) + 1, v: Math.max(f.lore?.v || 0, SKILLS.analyze.expose(who[1])) }; mark(f, 'analyze', f.lore.n); }
        const call = behind(hand, 'farpact'); if (call && c.spiritsOf(call[0]).length) reserve(call, 'farpact', (m, n, s) => { const sp = c.spiritsOf(m)[0]; if (!sp) return false; note(m, 'farpact', { spirit: sp.i }); c.serve(sp, s.k(n) * c.lingering(sp)); });
      }
    },
    /** 弱点解析による、弱点から受けるダメージの倍率 */
    insight: (f) => (f.lore ? 1 + f.lore.n * f.lore.v : 1),
    /** 敵 f がブレイクした */
    broke(f) { for (const who of every('assist')) reserve(who, 'assist', (m, n) => shoot(m, n, 'assist', [f]), { key: f.i }); brand(f); },
    /** 敵 f のシールドが、残り1になった */
    thin(f) { for (const who of every('sunder')) reserve(who, 'sunder', (m, n, s) => { if (!alive(f) || f.broken || f.shield !== 1 || !rng.chance(s.rate(n))) return false; return shoot(m, n, 'sunder', [f], { pry: s.pry(n) }); }, { key: f.i }); },
    /** 罠が、敵 f に対して作動した */
    sprung(f) { for (const who of every('deadeye')) reserve(who, 'deadeye', (m, n) => shoot(m, n, 'deadeye', [f], { keen: true }), { key: f.i }); },
    /** 敵が倒れた */
    fell() { for (const who of every('reapgift')) reserve(who, 'reapgift', (m, n, s) => { note(m, 'reapgift'); for (const u of [m, mateOf(B, m)]) if (u && alive(u)) { if (u.ref.hp < u.d.hp) c.heal(u, u.d.hp * s.hpp(n)); c.gainTp(u, u.d.tp * s.tpp(n)); } c.gainBp(m, s.bpup(n)); }, { calm: true }); },

    /* ---- 敵の行動 ---- */
    /** 敵 f が、攻撃以外の行動を取った */
    idle(f) { for (const who of every('iaido')) reserve(who, 'iaido', (m, n, s) => shoot(m, n, 'iaido', [f], { pry: s.pry(n) })); },
    /** 敵 f が、味方 u を狙って攻撃する直前。攻撃の威力の倍率を返す。阻止した場合は 0 を返す */
    intercept(f, u) { const who = behind(u, 'intercept'); if (!who || !rng.chance(SKILLS.intercept.rate(who[1]))) return 1; busy = true; shoot(...who, 'intercept', [f]); busy = false; return !alive(f) || f.broken ? 0 : 1 - SKILLS.intercept.dampen(who[1]); },
    /** 残像の誘いによる、前衛 u の回避率 */
    mirage(u) { const who = behind(u, 'distance'); return who ? SKILLS.distance.evadep(who[1]) : 0; },
    /** 味方 u が、敵 f の攻撃を回避した */
    dodged(u, f) { reserve(behind(u, 'distance'), 'distance', (m, n) => shoot(m, n, 'distance', [f])); },
    /** 味方 u が受けるダメージ val の一部を、真後ろの後衛が防ぐ。{ k: 倍率, m: 防いだ味方, id, pay: ダメージの処理の後に行う処理 } を返す */
    absorb(u, val) {
      let who = val >= u.d.hp * .25 && behind(u, 'standin'); const sp = who && !spentOut(who[0], 'standin') && c.spiritsOf(who[0])[0];
      if (sp) { use(who[0], 'standin'); return { k: 1 - SKILLS.standin.cutp(who[1]), m: who[0], id: 'standin', pay: () => { push('wane', { ...at(sp), hp: sp.hp - 1 }); if (--sp.hp <= 0) c.leave(sp); } }; }
      who = rate(u) <= .5 && behind(u, 'shelter'); if (!who || who[0].ref.hp <= 1) return null; const [m, n] = who, k = SKILLS.shelter.share(n);
      return { k: 1 - k, m, id: 'shelter', pay: (got) => { const v = Math.min(m.ref.hp - 1, Math.round(got / (1 - k) * k * .5)); if (v > 0) { m.ref.hp -= v; push('dmg', { ...at(m), val: v, hp: m.ref.hp, extra: true, borne: true }); } } };
    },
    /** 庇護の誓い。致命傷を受けた前衛 u を守る味方を返す */
    rescue(u) { const who = isFront(u.slot) && mateOf(B, u), n = who && alive(who) ? rearLevel(who, 'aegisvow') : 0; if (!n || who.saves >= SKILLS.aegisvow.times(n)) return null; who.saves++; return who; },
    /** 味方 u のHPが、was から hp に減少した */
    pain(u, was, hp, o) {
      if (!isFront(u.slot)) return; const store = !o.dot && behind(u, 'backlash'); if (store) store[0].store.backlash = Math.min(1, (store[0].store.backlash || 0) + (was - hp) / u.d.hp);
      if (hp && was > u.d.hp * .5 && hp <= u.d.hp * .5) reserve(behind(u, 'backheal'), 'backheal', (m, n, s) => { if (!alive(u)) return false; note(m, 'backheal', { target: at(u) }); c.heal(u, healPower(m.d, s, n)); }, { calm: true });
    },
    /** u が、状態異常 kind を受けた */
    ailed(u, kind) {
      if (u.side === 'f') { brand(u); if (kind === 'stun' || kind === 'freeze') this.sprung(u); return; }
      if (actor.side !== 'f' || !isFront(u.slot)) return; const f = actor, who = every('purifier')[0];
      reserve(who, 'purifier', (m, n, s) => { if (!alive(u) || !u.ref.ail[kind] || !rng.chance(s.rate(n))) return false; note(m, 'purifier', { target: at(u), ...(alive(f) ? { from: at(f) } : {}), ail: kind }); delete u.ref.ail[kind]; push('recover', { ...at(u), kind, taken: true }); if (alive(f)) c.inflict(f, kind === 'doom' ? 'curse' : kind, s.giveback(n), m); });
    },

    /* ---- 召喚獣と回復 ---- */
    /** 召喚獣 sp が去った */
    left(sp) {
      const m = sp.owner, n = ready(m) && rearLevel(m, 'farewell'); if (!n) return; const own = skillOf(m.d, sp.skill), kind = own.target === 'allies';
      reserve([m, n], 'farewell', (x, lv, s) => { if (!kind) return shoot(x, lv, 'farewell', foes(), { elem: own.elem || 'light', magic: true, all: true, tint: sp.id }); note(x, 'farewell', { tint: sp.id }); for (const u of allies()) if (u.ref.hp < u.d.hp) c.heal(u, healPower(x.d, s, lv)); }, { key: sp.i });
    },
    /** 回復のうち、最大HPを超えた量 */
    spill(over) { if (!busy && over > 0 && actor.side !== 'f') spare += over; },
  };
}
