// 戦闘画面。行動順に従って1人ずつ、行動の入力、計算、再生（moves.js）を繰り返す。
import { rich } from './text.js';
import { app, store } from './app.js';
import { h, btn, key, open, close, scene } from './ui.js';
import { se } from './sound.js';
import { charFace, foeFace } from './faces.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, startTurn, takeTurn } from './battle.js';
import { stored } from './rear-acts.js';
import { H, DECK_WAR, CROWN, loadFoes, loadBack, loadReaper } from './gfx.js';
import { loadEpic } from './epic.js';
import { usableSkills } from './chars.js';
import { ENEMIES, FLOORS, SKILLS } from './data.js';
import { SPIRITS } from './spirits.js';
import { line as seatsOf, party, battleRewards } from './state.js';
import { ranks, ails, effects } from './panels.js';
import { isFine } from './gear-view.js';
import { commands, known, learn, affinity } from './command.js';
import { charge } from './boost-fx.js';
import { showSpoils } from './spoils.js';
import { makeTimeline } from './timeline.js';
import { bgm } from './music.js';
import { dropLoot } from './loot.js';

/** 戦況の一覧に示す、敵1体の状態。HPとシールドは敵の足元に表示するため（foe-hud.js）、ここには、相性と、受けている効果を示す。表示中の値（f）を優先する */
export function foeCard(u, f) {
  return h('div', { class: `brief1 ${f.hp > 0 ? '' : 'dead'}` }, foeFace(u.id), h('div', { class: 'grow' }, h('div', { class: 'name' }, h('span', { text: u.name }), u.e.boss && h('small', { text: u.e.lord ? 'エリアボス' : '強敵' })), f.hp > 0 && h('div', { class: 'kins' }, u.shown !== false && affinity(u), ails(f), effects(u),
    f.lore > 0 && h('span', { class: 'fx1 down', text: `アナライズ${f.lore}　弱点のダメージ＋${Math.round(u.lore.n * u.lore.v * 100)}%` }), f.brand > 0 && h('span', { class: 'fx1 down', text: `マーク${f.brand}　3つで「デスマーク」が発動` }), f.broken > 0 && h('span', { class: 'fx1 crack', text: 'ブレイク' }))));
}

/** 敵の数ごとの、足元の中央の位置。足元の下側の表示（foe-hud.js）が互いに重ならないように、手前と奥の2列に並べる */
const SPOT = { 1: [[100, 126]], 2: [[130, 112], [62, 135]], 3: [[142, 112], [90, 137], [38, 112]], 4: [[140, 106], [102, 138], [62, 106], [24, 138]], 5: [[146, 106], [117, 138], [87, 106], [57, 138], [28, 106]] };
/** 強敵とボスの位置。絵の枠の大きさごと */
const BIG = [[100, 126], [94, 133], [86, 143]];
/** 手下の位置。先頭の敵の右側に、手前と奥に並べる。右端は、操作中の味方のそばの表示（command.js の NEAR）の手前までとする */
const SUITE = [[141, 138], [142, 80], [30, 141]];
/** 敵の配置。先頭が強敵かボスで、手下を伴う場合は、先頭の敵を左へ寄せる */
export function spotsFor(ids) {
  const e = ENEMIES[ids[0]]; if (!e.boss) return SPOT[ids.length]; const [x, y] = BIG[e.lord ? 2 : (e.size || 48) < 80 ? 0 : 1];
  return [ids.length > 1 ? [x - 18, y - 2] : [x, y], ...SUITE].slice(0, ids.length);
}
/**
 * 舞台の広さ。foot は下端の座標、rows は表示する行数（h は画面全体の行数）。敵の足元の表示が収まる高さを確保し、残りを上へ広げる。
 * 背景の絵が届かない分の余白は、画面の下端の、味方の状態の欄に回す
 */
export const stageFit = (h = H) => { const foot = Math.min(180, Math.max(160, h - DECK_WAR - CROWN)); return { foot, rows: Math.min(h - DECK_WAR, foot + CROWN) }; };

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export async function battle(ids) {
  const { area } = FLOORS[app.g.run.floor], [back] = await Promise.all([loadBack(area, !!ENEMIES[ids[0]].lord), loadFoes(party(app.g).some((c) => c.job === 'summoner') ? [...ids, ...Object.keys(SPIRITS)] : ids), party(app.g).some((c) => c.job === 'reaper') && loadReaper(), loadEpic(party(app.g).flatMap((c) => usableSkills(c)))]); return new Promise((finish) => {
    const g = app.g, B = makeBattle(seatsOf(g), ids, app.rng, { canFlee: !ENEMIES[ids[0]].hold }), P = B.allies.map((a) => a.ref), spots = spotsFor(ids), { floor } = g.run;
    const S = makeArena(P, B, spots, back, { ...stageFit(), area, known }), line = makeTimeline(B);
    const banner = h('div', { class: 'banner', style: 'display:none' }), strip = h('div', { class: 'crewbar' }), cmd = h('div'), note = h('div', { class: 'telling' }), log = [];
    const node = h('div', { class: 'war' }, h('div', { class: 'field' }, S.view), line.node, banner, strip, cmd);
    /** 画面の高さに合わせて、舞台と欄の境界を決める。--low は下端の欄の高さ、--rest は選択肢の下端の位置（先頭の味方の頭上） */
    const resize = () => { const { foot, rows } = stageFit(); S.fit(rows, foot); node.style.setProperty('--low', `${(H - rows) * 4}px`); node.parentNode?.parentNode.style.setProperty('--rest', `${(H - (56 - S.top)) * 4 + 26}px`); node.parentNode?.parentNode.style.setProperty('--low', `${(H - rows) * 4}px`); }; addEventListener('stagechange', resize);
    /** 味方の状態。戦闘中の隊列（交代の結果）に合わせて並べる */
    const status = (on) => { const seats = []; S.A.forEach((a, i) => { seats[a.slot] = P[i]; }); strip.replaceChildren(ranks(seats, { on: P[on], view: (c) => { const a = S.A[P.indexOf(c)]; return { hp: a.hp, tp: a.tp, ail: a.ail, bp: a.bp, use: a.dry ? 0 : a.boost, dry: a.dry, keep: a.keep }; } })); };
    const tell = (t) => { note.replaceChildren(...[t].flat().filter(Boolean).map((x) => (typeof x === 'string' ? h('div', null, rich(x)) : x))); };
    const say = (t) => { banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; if (t) { log.unshift(t); log.length = Math.min(log.length, 8); } };
    /** 戦況の一覧。常に表示する必要のない情報（相性、効果、召喚獣、罠、直前の経過）を、求められた時だけまとめて示す */
    function brief() {
      const part = (title, ...kids) => { const l = kids.flat().filter(Boolean); return l.length > 0 && h('section', null, h('h3', { text: title }), l); }, back = () => close();
      const crew = B.allies.filter((a) => a.ref.hp > 0).map((a) => { const l = [...ails(a.ref), ...effects(a)]; return l.length > 0 && h('div', { class: 'brief1' }, charFace(a.ref, 2), h('div', { class: 'grow' }, h('div', { class: 'name' }, h('span', { text: a.name })), h('div', { class: 'kins' }, l))); });
      const aid = [...S.Z.filter((z) => z && z.hp > 0).map((z) => h('p', { text: `召喚獣　${z.src.name}　あと${z.hp}ターン` })), ...S.traps.map((t) => h('p', { text: `ワナ　${SKILLS[t.id].name}` }))];
      open(h('div', { class: 'war cw' }, h('div', { class: 'brief' }, h('div', { class: 'who' }, h('span', { class: 'nm', text: `第${B.turn}ターンの状況` }), h('small', { text: `地下${floor}階　${FLOORS[floor].title}` }), btn([key('Esc', 'B'), '戻る'], () => { se('back'); back(); }, { class: 'leave', se: null })),
        h('div', { class: 'scroll' }, part('敵', S.F.map((f, i) => foeCard(B.foes[i], f))), part('味方が受けている効果', crew.some(Boolean) && h('div', { class: 'pair' }, crew)), part('召喚獣とワナ', aid), part('直前の記録', log.map((t) => h('p', { text: t }))), h('p', { class: 'tip', text: '敵の足元の盾の数字は、シールドの残りです。弱点を突くと1減り、0になると「ブレイク」して行動できなくなり、受けるダメージが増えます。' })))), { back, keys: (e) => { if (!['KeyF', 'PadX'].includes(e.code)) return false; if (!e.repeat) { se('back'); back(); } return true; } });
    }

    /* ---- 再生 ---- */
    let due = 0, last = -1;
    /** 再生中の更新。連続した命中では、1コマに1度だけ描き直す */
    const later = (on) => { last = on; due ||= requestAnimationFrame(() => { due = 0; status(last); }); };
    async function play(ev) {
      for (const e of ev) if (e.t === 'dmg' && e.side === 'f' && e.elem) learn(B.foes[e.i].id, e.elem); // 命中させた属性は、相性が判明する
      await playTurn(S, ev, { say, status: later, fall: line.fall, nameOf: (u) => (u.side === 's' ? S.unit(u).src : (u.side === 'a' ? P : B.foes)[u.i]).name });
      S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = { ...P[i].ail }; a.bp = B.allies[i].bp; a.dry = B.allies[i].spent; charge(S, a, 0); a.keep = stored(B.allies[i]); if (a.slot !== B.allies[i].slot) S.seat(a, B.allies[i].slot, 0); });
      S.F.forEach((f, i) => { const u = B.foes[i]; f.hp = u.hp; f.ail = { ...u.ail }; f.shield = u.shield; f.guardMax = u.guardMax; f.broken = u.broken; f.lore = u.lore?.n || 0; f.brand = u.brand || 0; }); S.gather(); S.modify(); S.survey(); cancelAnimationFrame(due); due = 0; status(-1); await S.wait(120);
    }

    /* ---- 入力 ---- */
    const input = commands({
      B, box: cmd, note, tell, onbrief: () => { se('ok'); brief(); },
      /** 選択中の対象と、選択中の行動の属性を、敵の足元の表示に反映する */
      onpoint: (u) => { S.aimed = u?.side === 'f' ? S.F[u.i] : null; line.mark(u); }, onkeen: (el) => { S.keen = el; },
      place: (u) => { const s = (u.side === 'a' ? S.A : S.F)[u.i]; return u.side === 'a' ? { x: s.x + s.dx - 2, y: s.y - S.top, w: 20, t: 24 } : { x: s.x + s.dx, y: s.y - S.top, w: s.w, t: s.tall }; },
      onturn: (i) => { status(i); S.A.forEach((s, n) => { s.dx = n === i ? -8 : 0; }); },
      onboost: (i, n) => { charge(S, S.A[i], n); status(i); },
      /** 交代。2人の移動は、入力を待たせずに続ける */
      ontrade: (from, to) => { for (const u of [from, to]) S.seat(S.A[u.i], u.slot); line.show(); },
    });
    node.append(input.near, input.aim); app.draw = (_, now) => { S.frame(now); input.follow(); };

    /* ---- 進行 ---- */
    async function run() {
      await S.wait(650); say('');
      while (!B.over) {
        const u = B.queue[0]; line.show(); const lost = startTurn(B, app.rng);
        if (lost) { await play(lost); continue; }
        if (u.side === 'f') await S.wait(220); // 行動順の表示が切り替わるのを待つ
        const order = u.side === 'a' ? await input.ask(u) : null; tell(null); await play(takeTurn(B, order, app.rng, g.bag));
      }
      line.hide();
      if (B.over === 'win') { // 良い装備が落ちた場合は、その演出の後に、勝利の旋律を鳴らす
        const r = battleRewards(g, B, app.rng), good = r.gear.some(isFine), shown = dropLoot(S, r); store(); if (good) await shown;
        se('win'); bgm('win', { delay: 1.25, fade: .3 }); // 曲は、勝利の効果音に続けて始める
        S.A.forEach((s, i) => { if (P[i].hp > 0) { s.pose = 'win'; s.cheer = true; } }); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = {}; }); status(-1); await (good ? S.wait(380) : shown); await showSpoils(P, r);
      } else await S.wait(500);
      removeEventListener('stagechange', resize); finish(B.over);
    }
    scene(node, { back: () => false, keys: input.keys }); resize();
    status(-1); say(ids.length > 1 && !B.foes[0].e.boss ? 'モンスターの群れが現れました。' : `${B.foes[0].name}が現れました。`); line.show(); run();
  });
}
