// 戦闘画面。行動の入力を受け付け、計算結果（出来事の列）を moves.js で再生する。
import { app, store } from './app.js';
import { h, btn, key, hover, scene, open, close, toast, notice, bar } from './ui.js';
import { makeArena } from './arena.js';
import { playTurn } from './moves.js';
import { makeBattle, resolveTurn, alive, skillCost } from './battle.js';
import { SKILLS, ITEMS, ELEMENTS, MATERIALS } from './data.js';
import { usableSkills, expToNext } from './chars.js';
import { party, battleRewards, isBoss } from './state.js';
import { partyStrip, gearCard } from './panels.js';
import { gearName, gearColor, rarityName } from './items.js';

const SPOT = { 1: [[84, 112]], 2: [[94, 104], [44, 122]], 3: [[98, 110], [36, 126], [52, 92]] };

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export function battle(ids) {
  return new Promise((finish) => {
    const g = app.g, P = party(g), B = makeBattle(P, ids, { canFlee: ids[0] !== 'guardian' }), spots = ids.length === 1 && isBoss(ids[0]) ? [ids[0] === 'stag' ? [60, 116] : [84, 108]] : SPOT[ids.length];
    const S = makeArena(P, B, spots);
    const node = h('div'), banner = h('div', { class: 'win banner', style: 'display:none' }), strip = h('div'), cmd = h('div'), aim = h('div', { class: 'aim', style: 'display:none' });
    node.append(S.view, banner, strip, cmd, aim);
    const status = (on) => strip.replaceChildren(partyStrip(P, on, S.A));
    const say = (t) => { banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; };
    app.draw = (_, now) => S.frame(now);

    /* ---- 再生 ---- */
    async function play(ev) {
      cmd.replaceChildren(); aim.style.display = 'none';
      await playTurn(S, ev, { say, status, nameOf: (u) => (u.side === 'a' ? P : B.foes)[u.i].name });
      S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; a.ail = { ...P[i].ail }; }); S.F.forEach((f, i) => { f.hp = B.foes[i].hp; f.ail = { ...B.foes[i].ail }; }); status(-1); await S.wait(120);
    }

    /* ---- 入力 ---- */
    let cmds = [];
    const live = () => B.allies.filter(alive), foes = () => B.foes.filter(alive);
    const win = (style, kids) => h('div', { class: 'win cw', style: `${style};padding:10px 14px;gap:2px` }, kids);
    function point(i) { S.aim = i; if (i < 0) { aim.style.display = 'none'; return; } const f = S.F[i], s = B.foes[i].e.size || 32; aim.style.display = ''; aim.style.left = `${(f.x + s / 2) * 4}px`; aim.style.top = `${Math.max(8, f.y - s - 10) * 4}px`; }
    const known = (f) => { const k = g.kills[f.id] || 0; if (!k) return '属性は不明'; const w = Object.entries(f.e.mod), a = w.filter(([, v]) => v > 1).map(([e]) => ELEMENTS[e]).join(''), b = w.filter(([, v]) => v < 1).map(([e]) => ELEMENTS[e]).join(''); return [a && `弱点 ${a}`, b && `耐性 ${b}`].filter(Boolean).join('　') || '弱点なし'; };
    function target(done) {
      if (foes().length === 1) return done(foes()[0].i);
      const end = () => { close(); point(-1); };
      const info = h('p', { class: 'sub', style: 'font-size:19px;padding-top:4px' });
      open(h('div', null, win('left:548px;width:276px;bottom:138px', [h('p', { class: 'gold', text: '対象の選択' }), foes().map((f) => btn(h('span', { style: 'width:100%' }, h('div', { text: f.name }), bar(f.hp, f.max)), () => { end(); done(f.i); }, { onsee: () => { point(f.i); info.textContent = known(f); }, first: f.i === (g.last.aim ?? -1) })), info]),
        foes().map((f) => { const s = S.F[f.i], z = f.e.size || 32; return h('button', { type: 'button', class: 'spot', tabindex: -1, 'aria-label': f.name, style: `left:${s.x * 4}px;top:${(s.y - z) * 4}px;width:${z * 4}px;height:${z * 4}px`, onpointerenter: hover(() => point(f.i)), onclick: () => { end(); done(f.i); } }); })), { back: end });
    }
    function ally(title, ok, done) { open(win('left:424px;width:400px;bottom:138px', [h('p', { class: 'sub', text: title, style: 'font-size:19px' }), B.allies.map((a) => btn(a.name, () => { close(); done(a.i); }, { first: a === B.allies.find(ok), right: a.ref.hp > 0 ? `HP ${a.ref.hp}/${a.d.hp}` : '戦闘不能', off: ok(a) ? false : '対象にできません。' }))]), { back: () => close() }); }
    function ask(k = 0) {
      const order = live(); while (k < order.length && !order[k]) k++;
      if (k >= order.length) return go();
      const a = order[k], c = a.ref, set = (x, layers = 0) => { if (layers) close(layers); if (x.target !== undefined && (x.type === 'attack' || SKILLS[x.id]?.target === 'foe')) g.last.aim = x.target; cmds[a.i] = x; ask(k + 1); }, prev = () => { if (k) ask(k - 1); };
      const skills = () => { const info = h('p', { class: 'sub', style: 'min-height:62px' }), l = usableSkills(c); if (!l.length) return toast('使用できるスキルを習得していません。');
        open(win('left:424px;width:400px;bottom:138px', [l.map((id) => { const s = SKILLS[id], cost = skillCost(s, c.skills[id]); return btn(s.name, () => { if (s.target === 'foe' && !(id === 'fire' && a.d.effects.has('fireall'))) target((t) => set({ type: 'skill', id, target: t }, 1)); else if (s.target === 'ally' || s.target === 'dead') ally(`${s.name}の対象を選択してください。`, (u) => (s.target === 'dead') === (u.ref.hp <= 0), (t) => set({ type: 'skill', id, target: t }, 1)); else set({ type: 'skill', id }, 1); }, { right: `TP ${cost}`, off: c.tp < cost ? 'TPが不足しています。' : false, onsee: () => { info.textContent = s.desc; } }); }), info]), { back: () => close() }); };
      const items = () => { const used = {}; cmds.forEach((x, i) => { if (x?.type === 'item' && i !== a.i) used[x.id] = (used[x.id] || 0) + 1; }); const l = Object.keys(g.bag).filter((id) => !ITEMS[id].field && g.bag[id] - (used[id] || 0) > 0); if (!l.length) return toast('使用できる道具を所持していません。'); const info = h('p', { class: 'sub', style: 'min-height:62px' }); open(win('left:424px;width:400px;bottom:138px', [l.map((id) => btn(ITEMS[id].name, () => ally(`${ITEMS[id].name}を使用する相手を選択してください。`, (u) => !!ITEMS[id].revive === (u.ref.hp <= 0), (t) => set({ type: 'item', id, target: t }, 1)), { right: `×${g.bag[id] - (used[id] || 0)}`, onsee: () => { info.textContent = ITEMS[id].desc; } })), info]), { back: () => close() }); };
      const repeatable = g.last.cmds && order.every((u) => g.last.cmds[u.ref.id]);
      const box = win('left:548px;width:276px;bottom:138px', [h('p', { class: 'gold', text: c.name }), btn('攻撃', () => target((t) => set({ type: 'attack', target: t })), { first: true }), btn('スキル', skills), btn('防御', () => set({ type: 'guard' })), btn('道具', items), k === 0 ? btn('逃走', () => { cmds = P.map(() => ({ type: 'flee' })); go(); }, { off: B.canFlee ? false : 'この戦闘からは逃走できません。' }) : btn('前の人へ戻る', prev), k === 0 && repeatable ? btn(['前回と同じ', key('R', 'Y')], repeat) : null]);
      status(a.i); cmd.replaceChildren(box); box.querySelector('[data-first]').focus({ preventScroll: true }); input = { prev, repeat: k === 0 && repeatable ? repeat : null }; S.A.forEach((s, i) => { s.dx = i === a.i ? -8 : 0; });
    }
    let input = {};
    function repeat() { cmds = P.map((c) => g.last.cmds?.[c.id] || { type: 'attack', target: 0 }); go(); }
    async function go() {
      input = {}; point(-1); S.A.forEach((s) => { s.dx = 0; });
      if (!cmds.some((c) => c?.type === 'flee')) { g.last.cmds ||= {}; cmds.forEach((c, i) => { if (c) g.last.cmds[P[i].id] = c; }); }
      const ev = resolveTurn(B, cmds, app.rng, g.bag); cmds = []; await play(ev);
      if (!B.over) return ask();
      if (B.over === 'win') { S.A.forEach((s, i) => { if (P[i].hp > 0) { s.pose = 'win'; s.cheer = true; } }); const r = battleRewards(g, B, app.rng); store(); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; }); status(-1); await S.wait(380); await result(r); } else await S.wait(500);
      finish(B.over);
    }
    async function result(r) {
      const mats = Object.entries(r.mats).map(([k, n]) => `${MATERIALS[k].name}×${n}`).join('、');
      await notice([h('p', null, `経験値 ${r.exp}　`, h('span', { class: 'gold', text: `${r.gold}G` })), mats && h('p', { text: mats }), h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;margin:6px 0' }, P.map((c) => { const up = r.ups.find((u) => u.c === c); return h('div', null, h('div', { class: 'row sp' }, `${c.name}　Lv${c.lv}`, up && h('span', { class: 'gold', text: 'レベル上昇' })), h('div', { class: 'bar exp' }, h('i', { style: `width:${c.exp / expToNext(c.lv) * 100}%` }))); })),
        r.ups.length ? h('p', { class: 'sub', text: 'SPを獲得しました。スキルの画面で習得できます。' }) : null, r.gear.map((it) => (it.rarity >= 2 || it.unique ? h('div', { class: 'box', style: 'margin-top:6px' }, gearCard(it)) : h('p', { style: `color:${gearColor(it)}`, text: `【${rarityName(it)}】${gearName(it)}` })))], { title: '戦闘に勝利しました', width: 700, left: 120 });
    }
    scene(node, { back: () => input.prev?.(), keys: (e) => { if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat && input.repeat) { input.repeat(); return true; } return false; } });
    status(-1); say(ids.length > 1 ? '魔物の群れが現れました。' : `${B.foes[0].name}が現れました。`); S.wait(650).then(() => { say(''); ask(); });
  });
}
