// 戦闘画面。行動順に従って1人ずつ、行動の入力、計算、再生（moves.js）を繰り返す。
import { app, store } from './app.js';
import { h, scene } from './ui.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, startTurn, takeTurn } from './battle.js';
import { img } from './gfx.js';
import { ENEMIES } from './data.js';
import { party, battleRewards, isBoss } from './state.js';
import { partyStrip } from './panels.js';
import { commands, showResult } from './command.js';
import { makeTimeline } from './timeline.js';
import { se } from './sound.js';

const SPOT = { 1: [[84, 112]], 2: [[94, 104], [44, 122]], 3: [[98, 110], [36, 126], [52, 92]] };

/** 強敵とボスの位置。絵の大きさごと */
const BIG = { 32: [84, 108], 64: [60, 116], 96: [30, 126] };

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export function battle(ids) {
  return new Promise((finish) => {
    const g = app.g, P = party(g), B = makeBattle(P, ids, app.rng, { canFlee: !ENEMIES[ids[0]].hold }), spots = ids.length === 1 && isBoss(ids[0]) ? [BIG[ENEMIES[ids[0]].size || 32]] : SPOT[ids.length], { floor } = g.run;
    const S = makeArena(P, B, spots, ENEMIES[ids[0]].lord ? img.bg_battle_boss : img[`bg_battle_${floor}`]), line = makeTimeline(B);
    const node = h('div'), banner = h('div', { class: 'win banner', style: 'display:none' }), strip = h('div'), cmd = h('div');
    node.append(S.view, line.node, banner, strip, cmd);
    const status = (on) => strip.replaceChildren(partyStrip(P, on, S.A));
    const say = (t) => { banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; };
    app.draw = (_, now) => S.frame(now);

    /* ---- 再生 ---- */
    async function play(ev) {
      await playTurn(S, ev, { say, status, fall: line.fall, nameOf: (u) => (u.side === 'a' ? P : B.foes)[u.i].name });
      S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = { ...P[i].ail }; }); S.F.forEach((f, i) => { f.hp = B.foes[i].hp; f.ail = { ...B.foes[i].ail }; }); S.modify(); status(-1); await S.wait(120);
    }

    /* ---- 入力 ---- */
    const input = commands({
      B, box: cmd, onpoint: line.mark,
      place: (u) => { const s = (u.side === 'a' ? S.A : S.F)[u.i]; return u.side === 'a' ? { x: s.x + s.dx - 2, y: s.y, w: 20, t: 24 } : { x: s.x + s.dx, y: s.y, w: s.w, t: s.tall }; },
      onturn: (i) => { status(i); S.A.forEach((s, n) => { s.dx = n === i ? -8 : 0; }); },
    });
    node.append(input.aim);

    /* ---- 進行 ---- */
    async function run() {
      await S.wait(650); say('');
      while (!B.over) {
        const u = B.queue[0]; line.show(); const lost = startTurn(B, app.rng);
        if (lost) { await play(lost); continue; }
        if (u.side === 'f') await S.wait(220); // 行動順の表示が切り替わるのを待つ
        await play(takeTurn(B, u.side === 'a' ? await input.ask(u) : null, app.rng, g.bag));
      }
      line.hide();
      if (B.over === 'win') { se('win'); S.A.forEach((s, i) => { if (P[i].hp > 0) { s.pose = 'win'; s.cheer = true; } }); const r = battleRewards(g, B, app.rng); store(); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = {}; }); status(-1); await S.wait(380); await showResult(P, r); } else await S.wait(500);
      finish(B.over);
    }
    scene(node, { back: () => false, keys: input.keys });
    status(-1); say(ids.length > 1 ? '魔物の群れが現れました。' : `${B.foes[0].name}が現れました。`); line.show(); run();
  });
}
