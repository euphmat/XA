// 効果音の再生。音は sounds.js の定義から合成し、作成済みの波形を使い回す。
// 後日BGMを追加する際は、start() の bus と同じ形で、BGM用の音量を別に設ける。
import { SOUNDS } from './sounds.js';
import { render, echo, RATE } from './synth.js';

const KEY = 'xa-volume', MASTER = 1.5, VOICES = 28;
export const LEVELS = 10;
let level = 7;
try { const v = parseInt(localStorage.getItem(KEY), 10); if (v >= 0 && v <= LEVELS) level = v; } catch { /* 保存領域を使用できない環境 */ }
const gainOf = (n) => MASTER * (n / LEVELS) ** 1.7;

let ctx = null, bus = null, room = null, voices = 0, count = 0, ear = null;
const made = new Map(), last = new Map();

/** 音声機能を準備する。使用できない環境では null */
function start() {
  if (ctx || !globalThis.AudioContext) return ctx;
  try {
    ctx = new AudioContext({ latencyHint: 'interactive' }); bus = ctx.createGain(); bus.gain.value = gainOf(level);
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.knee.value = 6; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .12; // 音が重なった際の音割れを防ぐ
    bus.connect(limit).connect(ctx.destination);
    const wave = echo(ctx.sampleRate), b = new AudioBuffer({ numberOfChannels: 2, length: wave[0].length, sampleRate: ctx.sampleRate }); wave.forEach((x, i) => b.copyToChannel(x, i)); room = ctx.createConvolver(); room.buffer = b; room.connect(bus);
  } catch { ctx = null; }
  return ctx;
}
function buffer(name, kind = 0) {
  const k = `${name}/${kind}`; let b = made.get(k);
  if (!b) { const x = render(SOUNDS[name], kind + 1); b = new AudioBuffer({ numberOfChannels: 1, length: x.length, sampleRate: RATE }); b.copyToChannel(x, 0); made.set(k, b); }
  return b;
}
/** 操作の合間に、すべての音を1つずつ合成しておく。間に合わなかった音は、再生時に合成する */
export function prepare() {
  if (!globalThis.AudioBuffer) return; const idle = globalThis.requestIdleCallback || ((f) => setTimeout(f, 30)), list = Object.entries(SOUNDS).flatMap(([k, s]) => Array.from({ length: s.kinds || 1 }, (_, i) => [k, i]));
  const next = () => { const a = list.shift(); if (a) { buffer(...a); idle(next); } }; idle(next);
}

/* ---- 再生の許可。ブラウザーは、利用者が操作するまで音の再生を認めない ---- */
const active = () => navigator.userActivation?.hasBeenActive ?? true;
/** 再生を開始できる状態にする。できない場合は false（1秒以内に判定する） */
export function wake() {
  if (!level || !start() || ctx.state === 'running') return Promise.resolve(true);
  return Promise.race([ctx.resume().then(() => ctx.state === 'running', () => false), new Promise((r) => setTimeout(r, 1000, false))]);
}
export function initSound() { for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, () => { if (ctx?.state !== 'running') wake(); }, true); prepare(); }

/* ---- 再生 ---- */
/** 効果音を鳴らす。x: 画面上の横位置（0〜320。左右の聞こえ方に反映） ／ v: 大きさの倍率 ／ rate: 高さの倍率 ／ delay: 開始までの秒数 */
export function se(name, o = {}) {
  count++; ear?.(name, o); if (!SOUNDS[name]) { console.warn(`未定義の効果音: ${name}`); return; }
  if (!level || (ctx && ctx.state !== 'running' && !active()) || !start()) return;
  if (ctx.state === 'running') { ring(name, o); return; }
  const t = performance.now(); wake().then((ok) => { if (ok && performance.now() - t < 300) ring(name, o); }); // 遅れて許可された場合に、過去の音がまとめて鳴るのを防ぐ
}
function ring(name, { x = 160, v = 1, rate = 1, delay = 0 }) {
  const s = SOUNDS[name], now = performance.now() + delay * 1000; if (Math.abs(now - (last.get(name) ?? -1e9)) < (s.gap ?? 24) || voices >= VOICES) return; last.set(name, now);
  const src = ctx.createBufferSource(), g = ctx.createGain(), pan = ctx.createStereoPanner(), nodes = [src, g, pan]; src.buffer = buffer(name, Math.floor(Math.random() * (s.kinds || 1))); src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * (s.vary || 0)); g.gain.value = v; pan.pan.value = Math.max(-1, Math.min(1, (x - 160) / 160)) * .5;
  src.connect(g).connect(pan).connect(bus); if (s.wet) { const send = ctx.createGain(); send.gain.value = s.wet; pan.connect(send).connect(room); nodes.push(send); }
  voices++; src.onended = () => { voices--; nodes.forEach((n) => n.disconnect()); }; src.start(ctx.currentTime + delay);
}
/** fn を実行し、その中で別の効果音が鳴らなかった場合だけ、name を鳴らす。fn が false を返した場合は、何も起きなかったものとして鳴らさない */
export function orElse(name, fn) { const n = count, r = fn?.(); if (name && count === n && r !== false) se(name); return r; }
/** 鳴らした音の通知を受け取る（検査用） */
export const listen = (fn) => { ear = fn; };

/* ---- 音量（0〜10） ---- */
export const volume = () => level;
export function setVolume(n) {
  level = Math.max(0, Math.min(LEVELS, n)); try { localStorage.setItem(KEY, String(level)); } catch { /* 今回の表示中のみ有効 */ }
  if (bus) bus.gain.setTargetAtTime(gainOf(level), ctx.currentTime, .015);
}

/** 装備の等級に応じた、獲得時の音 */
export const lootSound = (it) => (it.unique || it.rarity >= 4 ? 'loot3' : ['loot0', 'loot1', 'loot1', 'loot2'][it.rarity]);
