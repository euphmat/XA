// 戦闘画面。計算結果（出来事の列）を、順に再生する。
import { app, store } from './app.js';
import { h, btn, key, hover, scene, open, close, toast, notice, bar } from './ui.js';
import { img, drawChar, drawFoe, shade, FX, TONE } from './gfx.js';
import { makeBattle, resolveTurn, alive, skillCost } from './battle.js';
import { SKILLS, ITEMS, ELEMENTS, MATERIALS } from './data.js';
import { derive, usableSkills, expToNext } from './chars.js';
import { party, battleRewards, isBoss } from './state.js';
import { partyStrip, gearCard } from './panels.js';
import { gearName, gearColor, rarityName } from './items.js';

const HX = [222, 237, 252, 267], HY = [76, 92, 108, 124];
const SPOT = { 1: [[84, 112]], 2: [[94, 104], [44, 122]], 3: [[98, 110], [36, 126], [52, 92]] };
const SPEEDS = [1, 2, 4];
const wait = (S, ms) => new Promise((r) => S.waits.push([S.T + ms, r]));

/** 戦闘を行い、'win' / 'lose' / 'flee' を返す */
export function battle(ids) {
  return new Promise((finish) => {
    const g = app.g, P = party(g), B = makeBattle(P, ids, { canFlee: ids[0] !== 'guardian' }), spots = ids.length === 1 && isBoss(ids[0]) ? [ids[0] === 'stag' ? [60, 116] : [84, 108]] : SPOT[ids.length];
    const S = { T: 0, last: 0, waits: [], fx: [], A: P.map((c) => ({ hp: c.hp, tp: c.tp, dx: 0, pose: null })), F: B.foes.map((f, i) => ({ hp: f.hp, x: spots[i][0], y: spots[i][1], dx: 0 })), aim: -1, speed: g.speed || 1 };
    const node = h('div'), banner = h('div', { class: 'win banner', style: 'display:none' }), strip = h('div'), cmd = h('div'), aim = h('div', { class: 'aim', style: 'display:none' }), speed = btn('', () => { S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % 3]; g.speed = S.speed; label(); }, { class: 'tab', k: 'speed', skip: true, style: 'position:absolute;right:20px;top:18px;background:rgba(15,45,39,.85)' });
    const label = () => { speed.replaceChildren(`速度 ×${S.speed} `, key('F', 'X')); }; label();
    node.append(banner, strip, cmd, aim, speed);
    const status = (on) => strip.replaceChildren(partyStrip(P, on, S.A));
    const say = (t) => { banner.style.display = t ? '' : 'none'; banner.textContent = t || ''; };
    const mid = (u) => (u.side === 'a' ? [HX[u.i] + 8 + S.A[u.i].dx, HY[u.i] - 12] : (() => { const f = S.F[u.i], s = B.foes[u.i].e.size || 32; return [f.x + s * .55 + f.dx, f.y - s * .5]; })());
    const num = (u, text, cls = '', small) => { const [x, y] = mid(u), e = h('div', { class: `num ${cls} ${u.side === 'a' ? 'ally' : ''}`, style: `left:${x * 4}px;top:${(y - 6) * 4}px;--t:${.95 / S.speed}s` }, String(text), small && h('small', { text: small })); document.getElementById('fx').append(e); setTimeout(() => e.remove(), 1000 / S.speed); };
    const fx = (kind, u, tone, ms, wide) => { const [x, y] = mid(u); S.fx.push({ kind, x, y: y + (wide || 0), tone: TONE[tone] || TONE.cut, t: S.T, ms }); };

    app.draw = (x, now) => {
      const dt = Math.min(60, now - (S.last || now)) * S.speed; S.last = now; S.T += dt;
      for (const w of S.waits.filter((q) => q[0] <= S.T)) { S.waits.splice(S.waits.indexOf(w), 1); w[1](); }
      x.fillStyle = '#0a1a1c'; x.fillRect(0, 0, 320, 180); x.drawImage(img.bg_battle, 0, 0, 320, 132, 0, 0, 320, 132); x.drawImage(img.bg_battle, 0, 124, 320, 8, 0, 132, 320, 14);
      const beat = Math.floor(now / 260);
      B.foes.map((f, i) => [f, S.F[i], i]).sort((a, b) => a[1].y - b[1].y).forEach(([f, s, i]) => { if (s.hide) return; const sz = f.e.size || 32, bob = f.e.float ? [0, 1, 2, 1][(beat + i) % 4] : 0; shade(x, s.x + sz / 2 + s.dx, f.e.float ? s.y + 4 : s.y - 1, Math.round(sz * .42 * (1 - (s.gone || 0) * .9))); drawFoe(x, f.id, s.x + s.dx, s.y - bob, { white: s.white, gone: s.gone, tint: f.ail.poison && beat % 4 === 0 }); });
      P.forEach((c, i) => { const s = S.A[i], pose = s.pose || (s.hp <= 0 ? 'down' : s.hp < derive(c).hp * .25 || c.ail.stun ? 'kneel' : 'idle'); shade(x, HX[i] + s.dx + (pose === 'down' ? 2 : 8), HY[i] - 1, pose === 'down' ? 11 : 7); drawChar(x, c, pose, HX[i] + s.dx, HY[i], pose === 'idle' && (beat + i) % 4 > 1); });
      S.fx = S.fx.filter((e) => S.T - e.t < e.ms); for (const e of S.fx) if (S.T >= e.t) FX[e.kind](x, e.x, e.y, (S.T - e.t) / e.ms, e.tone);
      for (const t of S.tw || []) { const k = Math.min(1, (S.T - t.t) / t.ms); t.o[t.p] = t.a + (t.b - t.a) * k; t.end = k >= 1; } S.tw = (S.tw || []).filter((t) => !t.end);
    };
    const to = (o, p, b, ms) => { (S.tw ||= []).push({ o, p, a: o[p] || 0, b, ms, t: S.T }); return wait(S, ms); };

    /* ---- 再生 ---- */
    async function play(ev) {
      cmd.replaceChildren(); aim.style.display = 'none'; let cur = null, act = null;
      const back = async () => { if (!cur) return; const s = cur.side === 'a' ? S.A[cur.i] : S.F[cur.i]; s.pose = null; if (s.dx) await to(s, 'dx', 0, 130); cur = null; };
      for (let n = 0; n < ev.length; n++) {
        const e = ev[n], s = e.side === 'a' ? S.A[e.i] : e.side === 'f' ? S.F[e.i] : null;
        if (e.t === 'act') {
          await back(); cur = e; act = e; say(`${(e.side === 'a' ? P[e.i] : B.foes[e.i]).name}　${e.name}`); if (e.tp !== undefined) s.tp = e.tp;
          if (e.side === 'a') {
            status(e.i);
            if (e.kind === 'attack') { await to(s, 'dx', -22, 170); s.pose = 'ready'; await wait(S, 190); s.pose = 'strike'; await wait(S, 70); }
            else if (e.kind === 'cast') { s.pose = 'cast'; fx('ring', e, e.support ? (SKILLS[e.skill].type === 'guard' || SKILLS[e.skill].type === 'taunt' ? 'guard' : 'heal') : e.elem, 620, 11); await wait(S, 640); }
            else if (e.kind === 'item') { s.pose = 'cast'; await wait(S, 330); } else if (e.kind === 'guard') { fx('shield', e, 'guard', 380); await wait(S, 260); } else await wait(S, 320);
          } else if (e.kind === 'attack') { await to(s, 'dx', 24, 200); } else if (e.kind === 'magic') { for (let k = 0; k < 2; k++) { s.white = 1; await wait(S, 80); s.white = 0; await wait(S, 110); } } else await wait(S, 300);
        } else if (e.t === 'dmg') {
          const kind = e.poison ? null : e.elem === 'fire' ? 'flame' : e.elem === 'ice' ? 'ice' : e.elem === 'volt' ? 'bolt' : e.elem === 'cut' && e.side === 'f' ? 'slash' : 'spark';
          if (kind) fx(kind, e, e.elem && e.elem !== 'cut' ? e.elem : e.side === 'a' ? 'hit' : 'cut', kind === 'slash' || kind === 'spark' ? 300 : 480);
          if (kind && kind !== 'slash' && kind !== 'spark') await wait(S, 150);
          s.hp = e.hp; num(e, e.val, `${e.crit ? 'crit' : ''} ${e.poison ? 'poison' : ''}`, e.crit ? '会心' : e.weak ? '弱点' : e.resist ? '耐性' : e.endure ? '不屈' : ''); if (e.side === 'a') { s.pose = 'hurt'; status(e.i); }
          s.white = e.side === 'f' ? 1 : 0; await wait(S, 90); s.white = 0; await wait(S, act?.all && ev[n + 1]?.t === 'dmg' ? 60 : e.extra ? 160 : 260); if (e.side === 'a') s.pose = null;
        } else if (e.t === 'heal') { fx('rise', e, 'heal', 560); s.hp = e.hp; num(e, e.val, 'heal'); status(e.i); await wait(S, ev[n + 1]?.t === 'heal' ? 90 : 420); } else if (e.t === 'tp') { fx('rise', e, 'ice', 560); s.tp = e.tp; num(e, `TP ${e.val}`, 'heal txt'); status(e.i); await wait(S, 420); } else if (e.t === 'revive') { s.hp = e.hp; fx('rise', e, 'heal', 700); num(e, '復帰', 'heal txt'); status(e.i); await wait(S, 500); } else if (e.t === 'ail') { num(e, e.kind === 'poison' ? '毒' : '麻痺', 'poison txt'); await wait(S, 300); } else if (e.t === 'cure') { fx('rise', e, 'ice', 500); num(e, '治療', 'heal txt'); await wait(S, 300); }
        else if (e.t === 'buff') { if (e.all) P.forEach((c, i) => S.A[i].hp > 0 && fx('shield', { side: 'a', i }, 'guard', 650)); else fx('shield', e, 'guard', 500); say(e.text); await wait(S, 560); } else if (e.t === 'msg') { say(e.text); await wait(S, 620); } else if (e.t === 'die') { if (e.side === 'f') { to(s, 'gone', 1.05, 620).then(() => { s.hide = true; }); await wait(S, ev[n + 1]?.t === 'dmg' ? 60 : 320); } else { status(e.i); await wait(S, 260); } } else if (e.t === 'flee') { say(e.ok ? '戦闘から離脱しました。' : '逃走に失敗しました。'); if (e.ok) S.A.forEach((a) => to(a, 'dx', 90, 420)); await wait(S, 640); }
      }
      await back(); say('');
      S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; }); S.F.forEach((f, i) => { f.hp = B.foes[i].hp; }); status(-1); await wait(S, 160);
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
      if (B.over === 'win') { S.A.forEach((s, i) => { if (P[i].hp > 0) s.pose = 'win'; }); const r = battleRewards(g, B, app.rng); store(); S.A.forEach((a, i) => { a.hp = P[i].hp; a.tp = P[i].tp; }); status(-1); await wait(S, 380); await result(r); } else await wait(S, 500);
      finish(B.over);
    }
    async function result(r) {
      const mats = Object.entries(r.mats).map(([k, n]) => `${MATERIALS[k].name}×${n}`).join('、');
      await notice([h('p', null, `経験値 ${r.exp}　`, h('span', { class: 'gold', text: `${r.gold}G` })), mats && h('p', { text: mats }), h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:4px 20px;margin:6px 0' }, P.map((c) => { const up = r.ups.find((u) => u.c === c); return h('div', null, h('div', { class: 'row sp' }, `${c.name}　Lv${c.lv}`, up && h('span', { class: 'gold', text: 'レベル上昇' })), h('div', { class: 'bar exp' }, h('i', { style: `width:${c.exp / expToNext(c.lv) * 100}%` }))); })),
        r.ups.length ? h('p', { class: 'sub', text: 'SPを獲得しました。スキルの画面で習得できます。' }) : null, r.gear.map((it) => (it.rarity >= 2 || it.unique ? h('div', { class: 'box', style: 'margin-top:6px' }, gearCard(it)) : h('p', { style: `color:${gearColor(it)}`, text: `【${rarityName(it)}】${gearName(it)}` })))], { title: '戦闘に勝利しました', width: 700, left: 120 });
    }
    scene(node, { back: () => input.prev?.(), keys: (e) => { if ((e.code === 'KeyF' || e.code === 'PadX') && !e.repeat) { speed.click(); return true; } if ((e.code === 'KeyR' || e.code === 'PadY') && !e.repeat && input.repeat) { input.repeat(); return true; } return false; } });
    status(-1); say(ids.length > 1 ? '魔物の群れが現れました。' : `${B.foes[0].name}が現れました。`); wait(S, 650).then(() => { say(''); ask(); });
  });
}
