// 技の実演。隊の写しと練習用の敵を配置し、戦闘と同じ計算と動きで1度だけ使用する。実際のHPやTPには影響しない
import { app } from './app.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, takeTurn } from './battle.js';
import { newChar, derive } from './chars.js';
import { JOBS, SKILLS } from './data.js';
import { skillOf } from './powers.js';
import { party } from './state.js';
import { SPIRITS } from './spirits.js';
import { loadFoes } from './gfx.js';
import { makeRng } from './rng.js';

const FOES = ['wolf', 'beetle', 'mask'], SPOTS = [[122, 112], [62, 130], [70, 94]], rng = makeRng();
/** 実演を行う4人。c を必ず含める。不足する場合は、見本の仲間で補う */
export function troupe(c) {
  const l = party(app.g); if (!l.includes(c)) { l.unshift(c); l.length = Math.min(l.length, 4); }
  for (const job in JOBS) if (l.length < 4 && !l.some((x) => x.job === job)) l.push(newChar(-1 - l.length, '仲間', job)); while (l.length < 4) l.push(newChar(-1 - l.length, '仲間', 'guard'));
  return l;
}
/** 実演の準備。size は舞台の行数と下端（arena.js の makeArena を参照）。view は表示する canvas、frame(時刻) は毎回の描画、play() は1度の実演 */
export function makeDemo(c, id, size) {
  const s = skillOf(derive(c), id), cast = troupe(c), me = cast.indexOf(c), down = s.type === 'revive' || s.type === 'miracle';
  const P = cast.map((x, i) => { const t = structuredClone(x), d = derive(t); return { ...t, ail: {}, tp: i === me ? 999 : Math.floor(d.tp * .3), hp: i === me ? Math.ceil(d.hp * .8) : down && i !== (me ? 0 : 1) ? 0 : Math.ceil(d.hp * (s.type === 'heal' ? .3 : .7)), skills: i === me ? { ...t.skills, [id]: Math.max(1, t.skills[id] || 0) } : t.skills }; });
  const B = makeBattle(P, FOES, rng, {}); for (const f of B.foes) { f.hp = f.max = 99999; f.e = { ...f.e, mod: {} }; } // 弱点と耐性は、実演では明かさない
  B.queue = [B.allies[me]]; const S = makeArena(P, B, SPOTS, undefined, size); for (const u of [...S.A, ...S.F]) u.ox = 0;
  const target = s.target === 'foe' ? 0 : s.target === 'dead' || s.other ? P.findIndex((x, i) => i !== me && (x.hp <= 0) === (s.target === 'dead')) : me;
  const mute = { say() {}, status() {}, nameOf: () => '' }, cut = (ev) => { const i = ev.findIndex((e, n) => n && e.t === 'act'); return i < 0 ? ev : ev.slice(0, i); };
  /** 召喚獣を利用する術では、習得済みの召喚獣（未習得の場合は火と水の精霊）を、あらかじめ2体とどめておく */
  function muster() {
    const own = Object.keys(SKILLS).filter((k) => SKILLS[k].spirit && c.skills[k]).slice(-2), ref = P[me]; for (const k of ['salamander', 'undine']) if (own.length < 2 && !own.includes(k)) own.push(k);
    const lvs = ref.skills; ref.skills = { ...lvs, twinpact: 1 }; for (const k of own) { ref.skills[k] ||= 1; B.queue = [B.allies[me]]; for (const e of takeTurn(B, { type: 'skill', id: k, target: 0 }, rng, {})) if (e.t === 'join') S.enlist(e).ox = 0; }
    ref.skills = { ...lvs, twinpact: 1 }; S.gather(); B.queue = [B.allies[me]];
  }
  return { view: S.view, frame: S.frame, wait: S.wait, async play() {
    if (c.job === 'summoner') await loadFoes(Object.keys(SPIRITS)); if (s.release || s.perspirit || s.type === 'command') muster(); await S.wait(350);
    await playTurn(S, takeTurn(B, { type: 'skill', id, target }, rng, {}), mute);
    // 罠は敵の行動で作動し、召喚獣はとどまっている間に行動する。いずれも、その場面まで続けて表示する
    const next = s.type === 'trap' ? B.foes[0] : s.type === 'summon' ? B.spirits.at(-1) : null; if (next) { await S.wait(260); B.queue = [next]; await playTurn(S, cut(takeTurn(B, null, rng, {})), mute); }
    await S.wait(450);
  } };
}
