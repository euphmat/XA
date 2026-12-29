// ゲームパッドの入力。機種とブラウザーの差を吸収し、キーボードと同じ操作名（code）に変換する
import { press, layer, scrollPanel, padMode, toast } from './ui.js';
import { wake } from './sound.js';

const NINTENDO = /nintendo|pro controller|joy-?con|057e/i;
const DIRS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const REPEAT = [...DIRS, 'KeyQ', 'KeyE', 'PadZL', 'PadZR'];
const DELAY = 300, INTERVAL = 100; // 押し続けた場合に、繰り返しを始めるまでの時間と間隔（ミリ秒）

/**
 * 刻印 A、B、X、Y に対応するボタン番号。
 * 任天堂の配置（右が A、下が B）を、Chrome と Firefox は位置の順（下、右、左、上）で、Safari は刻印の順（A、B、X、Y）で通知する。
 */
export function faceButtons(id, { safari = false, swap = false } = {}) {
  return (NINTENDO.test(id) && !safari) !== swap ? [1, 0, 3, 2] : [0, 1, 2, 3];
}
/** スティックの向き。斜めに倒した際に向きが細かく入れ替わらないよう、直前の向きを優先する */
export function stickDir(x, y, last) {
  const v = { ArrowUp: -y, ArrowDown: y, ArrowLeft: -x, ArrowRight: x }, best = DIRS.reduce((a, b) => (v[b] > v[a] ? b : a));
  if (last && v[last] > .35 && v[last] > v[best] * .75) return last;
  return v[best] > .5 ? best : null;
}
/** 押されているボタンを、操作名の一覧に変換する。ZL と ZR は、画面の側で扱わない場合に、L と R として扱う。−ボタンも同様に、Y として扱う（ui.js） */
export function readPad(pad, opts, last) {
  const [a, b, x, y] = faceButtons(pad.id, opts), on = (i) => !!pad.buttons[i]?.pressed;
  const map = [[a, 'Enter'], [b, 'Escape'], [x, 'PadX'], [y, 'PadY'], [4, 'KeyQ'], [6, 'PadZL'], [5, 'KeyE'], [7, 'PadZR'], [8, 'PadMinus'], [9, 'PadX'], ...DIRS.map((d, i) => [12 + i, d])];
  return [...map.filter(([i]) => on(i)).map(([, c]) => c), stickDir(pad.axes[0] || 0, pad.axes[1] || 0, last)].filter(Boolean);
}
/** 押した瞬間と、押し続けた場合の繰り返しを判定する。画面が切り替わった場合は、押し直すまで繰り返さない */
export function makeTracker(send, current) {
  let prev = new Set(), held = null;
  return {
    /** 現在の状態を、押し始めとして扱わずに記録する */
    sync(now) { prev = now; held = null; },
    update(now, t) {
      const fresh = [...now].filter((c) => !prev.has(c)); prev = now;
      if (held && held.on !== current()) held = null;
      if (held && !now.has(held.code)) { const code = REPEAT.find((c) => now.has(c) && !fresh.includes(c)); held = code ? { ...held, code, next: t } : null; }
      for (const code of fresh) { const on = current(); if (REPEAT.includes(code)) held = { code, next: t + DELAY, on }; send(code, false); }
      if (held && !fresh.length && t >= held.next && held.on === current()) { held.next = t + (held.on?.hold ? 0 : INTERVAL); send(held.code, true); }
    },
  };
}

/* ---- 設定 ---- */
const KEY = 'xa-pad-swap';
let swap = false, resync = false;
try { swap = localStorage.getItem(KEY) === '1'; } catch { /* 保存領域を使用できない環境 */ }
export const swapped = () => swap;
export function toggleSwap() { swap = !swap; resync = true; try { localStorage.setItem(KEY, swap ? '1' : '0'); } catch { /* 今回の表示中のみ有効 */ } }

/* ---- 監視 ---- */
let mute = 0;
/** ブラウザーによっては、コントローラーの操作だけでは音の再生を認めない。続けて失敗した場合に、1度だけ案内する */
function sound() { if (mute < 3) wake().then((ok) => { if (!ok && ++mute === 3) toast('音を鳴らすには、画面を1度クリックするか、キーボードのキーを1度押してください。'); }); }
const tracker = makeTracker((code, repeat) => {
  padMode(true); if (!repeat) sound(); press(code, repeat, true);
}, layer);
const dirs = new Map(); // 接続中のパッドの番号と、スティックの直前の向き
export function initPad() {
  addEventListener('gamepadconnected', () => toast('コントローラーを認識しました。A：決定　B：取消'));
  document.addEventListener('visibilitychange', () => { resync = true; }); // 画面が隠れている間は入力が届かない。再び表示した時点で押されていたボタンは、押し始めとして扱わない
  addEventListener('gamepaddisconnected', () => toast('コントローラーの接続が解除されました。'));
}
/** 毎フレーム呼び出す。別のウィンドウを操作中でも、画面の一部が見えていれば動作する（ウィンドウを前面に出す処理は、行わない）。複数のパッドは、1つの入力としてまとめて扱う */
export function pollPad(t) {
  let pads; try { pads = [...(navigator.getGamepads?.() || [])].filter((p) => p?.connected); } catch { return; } // 埋め込み先が使用を禁止している環境
  const now = new Set(), safari = /Apple/.test(navigator.vendor); let look = 0;
  for (const p of pads) {
    if (!dirs.has(p.index)) { dirs.set(p.index, null); resync = true; }
    const codes = readPad(p, { safari, swap }, dirs.get(p.index)); dirs.set(p.index, stickDir(p.axes[0] || 0, p.axes[1] || 0, dirs.get(p.index)));
    codes.forEach((c) => now.add(c)); if (Math.abs(p.axes[3] || 0) > .25) look = p.axes[3];
  }
  for (const i of dirs.keys()) if (!pads.some((p) => p.index === i)) dirs.delete(i);
  if (resync) { resync = false; tracker.sync(now); return; }
  tracker.update(now, t); if (look) scrollPanel(look * 14);
}
