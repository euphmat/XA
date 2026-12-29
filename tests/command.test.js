// 戦闘の選択画面の検査：「前回」の選択肢。逃走の後や、現在の版に存在しない行動の記録があっても、入力を続けられることを確認する
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, steady } from './battle-kit.js';
import { startTurn, takeTurn } from '../js/battle.js';
import * as State from '../js/state.js';

/* ---- 画面の代用品。選択肢の構成と、決定の操作だけを扱う ---- */
const CALLS = { getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }) };
const context = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : CALLS[k] || (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
class Node {
  constructor() { Object.assign(this, { children: [], dataset: {}, attrs: {}, on: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, text: '' }); }
  setAttribute(k, v) { this.attrs[k] = v; } removeAttribute(k) { delete this.attrs[k]; } addEventListener(k, fn) { this.on[k] = fn; } focus() {} getContext() { return this.g ||= context(); }
  append(...l) { this.children.push(...l); } replaceChildren(...l) { this.children = l; }
  set textContent(t) { this.children = [String(t)]; } get textContent() { return this.children.map((x) => (typeof x === 'string' ? x : x.textContent ?? String(x))).join(''); }
  /** 子孫のうち、選択肢（data-k）を名前で引けるようにする */
  picks(all = {}) { for (const x of this.children) if (x instanceof Node) { if (x.dataset.k) all[x.dataset.k] = x; x.picks(all); } return all; }
}
const toast = new Node();
globalThis.document = { createElement: () => new Node(), getElementById: () => toast, fonts: { check: () => true } }; globalThis.matchMedia = () => ({ matches: true });
const { app } = await import('../js/app.js'), { commands } = await import('../js/command.js');

/** 剣士1人と敵1体の戦闘を、選択画面から操作する。last は、保存データに残っている直前の行動 */
function screen(last, rng = steady()) {
  const { B, line: [c] } = setup(['swordsman'], { swordsman: { power: 1 } }, ['stag'], rng), g = app.g = State.newGame(), box = new Node(); let told = null;
  if (last) g.last = { cmds: { [c.id]: last } }; g.bag = { potion: 3 };
  const input = commands({ B, box, place: () => ({ x: 0, y: 0, w: 1, t: 1 }), onturn() {}, onpoint() {}, onkeen() {}, onboost() {}, ontrade() {}, tell: (t) => { told = t; } });
  return { B, c, g, input,
    /** 味方の番の入力。k の選択肢を決定し、行動を返す。k がない場合は、選択肢だけを返す */
    async turn(k) { B.queue = [B.allies[0], B.foes[0]]; startTurn(B, rng); const order = input.ask(B.allies[0]), list = box.picks(); if (!k) return Promise.race([order, list]); list[k].on.click({ currentTarget: list[k] }); const cmd = await order; takeTurn(B, cmd, rng, g.bag); return cmd; },
    /** 「前回」の説明 */
    told: (list) => { list.again.on.focus(); return told; } };
}

test('逃走に失敗した後の番も、行動を選択できる', async () => {
  const s = screen(null, steady({ chance: () => false })); assert.deepEqual(await s.turn('attack'), { type: 'attack', target: 0 });
  assert.equal((await s.turn('flee')).type, 'flee'); assert.ok(!s.B.over, '逃走に失敗する');
  const list = await s.turn(); assert.ok(list.attack && list.flee); assert.match(s.told(list), /攻撃（/, '「前回」は、逃走の前の行動を示す');
  assert.deepEqual(await s.turn('again'), { type: 'attack', target: 0 });
});

test('最初の行動で逃走した場合は、「前回」を表示しない', async () => {
  const s = screen(null, steady({ chance: () => false })); await s.turn('flee'); assert.equal((await s.turn()).again, undefined);
});

test('逃走に成功した後の、次の戦闘でも行動を選択できる', async () => {
  const s = screen(null, steady({ chance: () => true })); await s.turn('flee'); assert.equal(s.B.over, 'flee');
  const next = screen(); next.g.last = { cmds: { [next.c.id]: s.g.last.cmds?.[s.c.id] } }; assert.ok((await next.turn()).attack);
});

test('保存データに、選び直せない行動が残っていても、行動を選択できる', async () => {
  for (const last of [{ type: 'flee' }, { type: 'skill', id: 'removed', target: 0 }, { type: 'item', id: 'removed', target: 0 }, { type: 'item' }, {}]) {
    const s = screen(JSON.parse(JSON.stringify(last))), list = await s.turn(), name = JSON.stringify(last); assert.ok(list.attack && list.flee, name); assert.equal(list.again, undefined, name);
    await s.turn('attack'); assert.match(s.told(await s.turn()), /攻撃（/, `${name}：次の行動から、記録し直す`);
  }
});

test('攻撃、防御、スキル、アイテムは、「前回」から選び直せる', async () => {
  for (const [last, text] of [[{ type: 'attack', target: 0 }, /攻撃（/], [{ type: 'guard' }, /防御$/], [{ type: 'skill', id: 'power', target: 0 }, /強撃（/], [{ type: 'item', id: 'potion', target: 0 }, /（swordsman0）/]]) {
    const s = screen(last); s.c.hp = 1; const list = await s.turn(); assert.match(s.told(list), text); assert.deepEqual(await s.turn('again'), last);
  }
});

test('操作中の味方のそばに、残りのBPと、あと何回ブーストできるかを表示する', async () => {
  const at = async (bp) => { const s = screen(); s.B.allies[0].bp = bp; await s.turn(); return s.input; }, left = (i) => i.near.children[0].textContent, press = (i, code) => i.keys({ code }), lit = (i) => i.near.children[1].children[1].children.length;
  const i = await at(2); assert.match(left(i), /あと2回$/); assert.ok(lit(i) >= 5); press(i, 'KeyE'); assert.match(left(i), /あと1回$/); press(i, 'KeyE'); assert.equal(left(i), 'ブースト2'); press(i, 'KeyE'); assert.equal(left(i), 'ブースト2', 'BPを超えて使用しない'); press(i, 'KeyQ'); assert.match(left(i), /あと1回$/);
  const m = await at(5); assert.match(left(m), /あと3回$/); for (let k = 0; k < 3; k++) press(m, 'KeyE'); assert.equal(left(m), 'MAX');
});
test('敵の状況の欄は、該当する状態がない場合、名前だけを表示する', async () => {
  const { foeCard } = await import('../js/fight.js'), { B } = setup(['swordsman'], {}, ['stag'], steady()), u = B.foes[0]; app.g = State.newGame(); const card = (f) => foeCard(u, { hp: 1, ail: {}, ...f }).textContent;
  const plain = card({ broken: 0, lore: 0, brand: 0 }); assert.match(plain, new RegExp(`^\\D*${u.name}`)); assert.doesNotMatch(plain, /[0-9]|ブレイク/); assert.match(card({ broken: 2 }), /ブレイク$/);
});
