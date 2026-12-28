// 戦闘画面。行動の入力を受け付け、計算結果（出来事の列）を moves.js で再生する。
import { app, store } from './app.js';
import { h, scene } from './ui.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, resolveTurn } from './battle.js';
import { party, battleRewards, isBoss } from './state.js';
import { partyStrip } from './panels.js';
import { commands, showResult } from './command.js';
import { se } from './sound.js';

const SPOT = { 1: [[84, 112]], 2: [[94, 104], [44, 122]], 3: [[98, 110], [36, 126], [52, 92]] };

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export function battle(ids) {
  return new Promise((finish) => {
    const g = app.g, P = party(g), B = makeBattle(P, ids, { canFlee: ids[0] !== 'guardian' }), spots = ids.length === 1 && isBoss(ids[0]) ? [ids[0] === 'stag' ? [60, 116] : [84, 108]] : SPOT[ids.length];
    const S = makeArena(P, B, spots);
    const node = h('div'), banner = h('div', { class: 'win banner', style: 'display:none' }), strip = h('div'), cmd = h('div');
    node.append(S.view, banner, strip, cmd);
    const status = (on) => strip.replaceChildren(partyStrip(P, on, S.A));
    const say = (t) => { banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; };
    app.draw = (_, now) => S.frame(now);

    /* ---- 再生 ---- */
    async function play(ev) {
      await playTurn(S, ev, { say, status, nameOf: (u) => (u.side === 'a' ? P : B.foes)[u.i].name });
      S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = { ...P[i].ail }; }); S.F.forEach((f, i) => { f.hp = B.foes[i].hp; f.ail = { ...B.foes[i].ail }; }); status(-1); await S.wait(120);
    }

    /* ---- 入力 ---- */
    const input = commands({
      P, B, box: cmd, done: go,
      place: (u) => { const s = (u.side === 'a' ? S.A : S.F)[u.i]; return u.side === 'a' ? { x: s.x + s.dx - 2, y: s.y, w: 20, t: 24 } : { x: s.x + s.dx, y: s.y, w: s.w, t: s.tall }; },
      onturn: (i) => { status(i); S.A.forEach((s, n) => { s.dx = n === i ? -8 : 0; }); },
    });
    async function go(cmds) {
      await play(resolveTurn(B, cmds, app.rng, g.bag));
      if (!B.over) return input.ask();
      if (B.over === 'win') { se('win'); S.A.forEach((s, i) => { if (P[i].hp > 0) { s.pose = 'win'; s.cheer = true; } }); const r = battleRewards(g, B, app.rng); store(); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = {}; }); status(-1); await S.wait(380); await showResult(P, r); } else await S.wait(500);
      finish(B.over);
    }
    node.append(input.aim);
    scene(node, { back: input.back, keys: input.keys });
    status(-1); say(ids.length > 1 ? '魔物の群れが現れました。' : `${B.foes[0].name}が現れました。`); S.wait(650).then(() => { say(''); input.ask(); });
  });
}
