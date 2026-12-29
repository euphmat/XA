// 戦闘画面。行動順に従って1人ずつ、行動の入力、計算、再生（moves.js）を繰り返す。
import { app, store } from './app.js';
import { h, scene } from './ui.js';
import { elem, slot } from './icons.js';
import { charFace, foeFace } from './faces.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, startTurn, takeTurn } from './battle.js';
import { stored } from './rear-acts.js';
import { stageOf } from './buffs.js';
import { H, DECK_WAR, loadFoes, loadBack, loadReaper } from './gfx.js';
import { loadEpic } from './epic.js';
import { usableSkills } from './chars.js';
import { ENEMIES, FLOORS, MODS, SKILLS, isGood } from './data.js';
import { SPIRITS } from './spirits.js';
import { line as seatsOf, party, battleRewards } from './state.js';
import { partyStrip, ails, isFine } from './panels.js';
import { commands, known, learn, resists } from './command.js';
import { charge } from './boost-fx.js';
import { showSpoils } from './spoils.js';
import { makeTimeline } from './timeline.js';
import { se } from './sound.js';
import { bgm } from './music.js';
import { dropLoot } from './loot.js';

/** 敵の数ごとの、足元の中央の位置。足元の下側の表示（foe-hud.js）が互いに重ならないように、手前と奥の2列に並べる */
const SPOT = { 1: [[100, 126]], 2: [[130, 112], [62, 135]], 3: [[142, 112], [90, 137], [38, 112]], 4: [[140, 106], [102, 138], [62, 106], [24, 138]], 5: [[152, 106], [122, 138], [90, 106], [60, 138], [28, 106]] };
/** 強敵とボスの位置。絵の枠の大きさごと */
const BIG = [[100, 126], [94, 133], [86, 143]];
/** 手下の位置。先頭の敵の右側に、手前と奥に並べる */
const SUITE = [[141, 138], [162, 84], [30, 141]];
/** 敵の配置。先頭が強敵かボスで、手下を伴う場合は、先頭の敵を左へ寄せる */
export function spotsFor(ids) {
  const e = ENEMIES[ids[0]]; if (!e.boss) return SPOT[ids.length]; const [x, y] = BIG[e.lord ? 2 : (e.size || 48) < 80 ? 0 : 1];
  return [ids.length > 1 ? [x - 18, y - 2] : [x, y], ...SUITE].slice(0, ids.length);
}
/** 戦闘の画面の下端に当たる、舞台の座標 */
const FOOT = 154, rows = () => H - DECK_WAR;

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export async function battle(ids) {
  const { area } = FLOORS[app.g.run.floor], [back] = await Promise.all([loadBack(area, !!ENEMIES[ids[0]].lord), loadFoes(party(app.g).some((c) => c.job === 'summoner') ? [...ids, ...Object.keys(SPIRITS)] : ids), party(app.g).some((c) => c.job === 'reaper') && loadReaper(), loadEpic(party(app.g).flatMap((c) => usableSkills(c)))]); return new Promise((finish) => {
    const g = app.g, B = makeBattle(seatsOf(g), ids, app.rng, { canFlee: !ENEMIES[ids[0]].hold }), P = B.allies.map((a) => a.ref), spots = spotsFor(ids), { floor } = g.run;
    const S = makeArena(P, B, spots, back, { rows: rows(), foot: FOOT, area, known }), line = makeTimeline(B);
    const banner = h('div', { class: 'banner', style: 'display:none' }), strip = h('div', { style: 'margin-top:auto' }), cmd = h('div'), pets = h('div', { class: 'row wrap', style: 'gap:4px 6px' }), foes = h('div', { class: `foes ${ids.length > 3 ? 'tight' : ''}`, style: `--cols:${Math.max(3, ids.length)}` }), hint = h('div', { class: 'note' }), log = h('ul', { class: 'journal' }), acting = h('div', { class: 'acting' });
    const node = h('div', null, h('div', { class: 'field' }, S.view), line.node, banner, h('div', { class: 'deck war' }, strip), h('div', { class: 'sidebox' }, h('div', { class: 'sec' }, '敵の状況', h('span', { class: 'r', text: `地下${floor}階　${FLOORS[floor].title}` })), foes, pets, hint, log), acting, cmd);
    const resize = () => S.fit(rows()); addEventListener('stagechange', resize);
    /** 味方の状態。戦闘中の隊列（交代の結果）に合わせて並べる */
    const lineup = (on) => { const seats = []; S.A.forEach((a, i) => { seats[a.slot] = P[i]; }); return partyStrip(seats, { on: P[on], view: (c) => { const a = S.A[P.indexOf(c)]; return { hp: a.hp, tp: a.tp, ail: a.ail, bp: a.bp, use: a.dry ? 0 : a.boost, dry: a.dry, keep: a.keep }; } }); };
    const status = (on) => { strip.replaceChildren(lineup(on)); foes.replaceChildren(...S.F.map((f, i) => foeCard(B.foes[i], f))); pets.replaceChildren(...S.Z.filter((z) => z && z.hp > 0).map((z) => h('span', { class: 'chip res', text: `${z.src.name}　残り${z.hp}ターン` })), ...S.traps.map((t) => h('span', { class: 'chip', text: `罠　${SKILLS[t.id].name}` }))); };
    /** 敵1体の状態。HP、シールド、弱点は敵の足元に表示するため（foe-hud.js）、ここには、耐性と、受けている効果を示す。表示中の値（f）を優先する */
    function foeCard(u, f) {
      const mods = Object.entries(u.buff).filter(([k]) => MODS[k]), proof = resists(u);
      return h('div', { class: f.hp > 0 ? '' : 'dead' }, slot(foeFace(u.id), { color: '#c8503c' }), h('div', { class: 'grow' }, h('div', { class: 'n' }, h('span', { text: u.name }), u.e.boss && h('small', { text: u.e.lord ? '領域の主' : '強敵' })), h('div', { class: 'state' },
        f.broken && h('span', { class: 'chip crack', title: '行動できず、受けるダメージが増加します', text: 'ブレイク' }), proof.length > 0 && h('span', { class: 'chip res' }, h('span', { class: 'lbl', text: '耐性' }), proof.map((k) => elem(k))), ails(f, true), f.lore ? h('span', { class: 'chip lore', title: `弱点から受けるダメージ＋${Math.round(u.lore.n * u.lore.v * 100)}%`, text: `解析${f.lore}` }) : null, f.brand ? h('span', { class: 'chip brand', title: '3つ揃うと、リーパーの「死の刻限」が発動します', text: `刻印${f.brand}` }) : null, mods.map(([k, b]) => { const good = isGood(k, b.v); return h('span', { class: `chip ${good ? 'res' : ''}`, text: `${good ? MODS[k].up : MODS[k].down || MODS[k].up}${stageOf(b) > 1 ? '×2' : ''}` }); }))));
    }
    const tell = (t) => { hint.replaceChildren(...[t].flat().filter(Boolean)); };
    /** 行動中の者。再生中、選択肢の代わりに左側へ表示する */
    let actor = null;
    const showActor = (u, text = '') => { actor = u; if (!u) return acting.replaceChildren(); const ally = u.side === 'a', beast = u.side === 's', who = beast ? u : (ally ? P : B.foes)[u.i]; acting.replaceChildren(h('div', { class: 'sec' }, `第${B.turn}ターン`), h('div', { class: 'row' }, slot(ally ? charFace(who, 4, S.A[u.i].hp > 0 ? 'idle' : 'down') : foeFace(who.id, 3), { color: ally ? '#4c78c0' : beast ? SPIRITS[who.id].tint : '#c8503c' }), h('div', { class: 'grow' }, h('div', { class: 'sub', text: ally ? '味方の行動' : beast ? '召喚獣の行動' : '敵の行動' }), h('div', { class: 'n', text: who.name }))), h('p', { text })); };
    const say = (t) => { if (t && actor) showActor(actor, t.replace(`${actor.name}　`, '')); banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; if (t) { log.prepend(h('li', { text: t })); while (log.children.length > 5) log.lastChild.remove(); } };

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
      B, box: cmd, tell,
      /** 選択中の対象と、選択中の行動の属性を、敵の足元の表示に反映する */
      onpoint: (u) => { S.aimed = u?.side === 'f' ? S.F[u.i] : null; line.mark(u); }, onkeen: (el) => { S.keen = el; },
      place: (u) => { const s = (u.side === 'a' ? S.A : S.F)[u.i]; return u.side === 'a' ? { x: s.x + s.dx - 2, y: s.y - S.top, w: 20, t: 24 } : { x: s.x + s.dx, y: s.y - S.top, w: s.w, t: s.tall }; },
      onturn: (i) => { status(i); S.A.forEach((s, n) => { s.dx = n === i ? -8 : 0; }); },
      onboost: (i, n) => { charge(S, S.A[i], n); status(i); },
      /** 交代。2人の移動は、入力を待たせずに続ける */
      ontrade: (from, to) => { for (const u of [from, to]) S.seat(S.A[u.i], u.slot); line.show(); showActor(to); },
    });
    node.append(input.near, input.aim); app.draw = (_, now) => { S.frame(now); input.follow(); };

    /* ---- 進行 ---- */
    async function run() {
      await S.wait(650); say('');
      while (!B.over) {
        const u = B.queue[0]; line.show(); showActor(u); const lost = startTurn(B, app.rng);
        if (lost) { await play(lost); continue; }
        if (u.side === 'f') await S.wait(220); // 行動順の表示が切り替わるのを待つ
        const order = u.side === 'a' ? await input.ask(u) : null; tell(null); await play(takeTurn(B, order, app.rng, g.bag));
      }
      line.hide(); showActor(null);
      if (B.over === 'win') { // 良い装備が落ちた場合は、その演出の後に、勝利の旋律を鳴らす
        const r = battleRewards(g, B, app.rng), good = r.gear.some(isFine), shown = dropLoot(S, r); store(); if (good) await shown;
        se('win'); bgm('win', { delay: 1.25, fade: .3 }); // 曲は、勝利の効果音に続けて始める
        S.A.forEach((s, i) => { if (P[i].hp > 0) { s.pose = 'win'; s.cheer = true; } }); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = {}; }); status(-1); await (good ? S.wait(380) : shown); await showSpoils(P, r);
      } else await S.wait(500);
      removeEventListener('stagechange', resize); finish(B.over);
    }
    scene(node, { back: () => false, keys: input.keys });
    status(-1); say(ids.length > 1 && !B.foes[0].e.boss ? '魔物の群れが現れました。' : `${B.foes[0].name}が現れました。`); line.show(); tell(h('span', { class: 'sub', text: '敵の足元に、シールド、HP、弱点を表示しています。弱点を突くと、シールドが減少します。' })); run();
  });
}
