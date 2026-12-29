// BGMの再生。場面に応じて曲を切り替え、曲ごとに決めた区間を途切れなく繰り返す。曲の一覧は tracks.js、作成方法は tools/music/README.md を参照。
import { ENEMIES, FLOORS } from './data.js';
import { music, whenAwake, volume } from './sound.js';
import { TRACKS } from './tracks.js';

/** 展開した状態で残す曲の数。1曲につき20〜60MBの記憶領域を使用する */
const KEEP = 3;
/** 指定された曲、再生中の曲、展開した曲、中断した位置（秒） */
let want = null, now = null; const waves = new Map(), left = new Map();

/** このブラウザーで曲を再生できるか。音声形式（Ogg Opus）に対応していない場合は、BGMだけを鳴らさない */
export const playable = () => { try { return !!new Audio().canPlayType('audio/ogg; codecs="opus"'); } catch { return false; } };

/** 曲を読み込み、展開する。展開には音声機能が必要なため、利用者が最初に操作するまで待つ */
function wave(id) {
  let p = waves.get(id); waves.delete(id);
  p ||= fetch(`assets/bgm/${id}.ogg?v=${TRACKS[id].v}`, { cache: 'force-cache' }).then((r) => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.arrayBuffer(); })
    .then(async (b) => { await whenAwake(); return music().ctx.decodeAudioData(b); }).catch((e) => { waves.delete(id); throw e; });
  waves.set(id, p); for (const k of [...waves.keys()]) if (waves.size > KEEP && k !== now?.id && k !== id) waves.delete(k); // 使用した時期が古い曲から手放す
  return p;
}

/** 曲を切り替える。id が null の場合は止める。delay: 開始までの秒数 ／ fade: 直前の曲を消すまでの秒数 ／ resume: 前回中断した位置から続ける */
export function bgm(id, { delay = .35, fade = .6, resume = false } = {}) {
  if (id && !TRACKS[id]) { console.warn(`未定義の曲: ${id}`); return; }
  if ((want?.id ?? null) === id) return;
  stop(fade); want = id && { id, at: performance.now() + delay * 1000, pos: resume ? left.get(id) || 0 : 0 }; sync();
}
/** 使用する曲を、指定した順に、先に読み込む */
export async function ready(...ids) { if (volume('bgm') && playable()) for (const id of ids) await wave(id).catch(() => {}); }
/** 再生中の曲と位置（検査用） */
export const playing = () => now && { id: now.id, pos: place(now) };

/** 指定された曲と、再生中の曲を一致させる。音量を0にした場合は、読み込みも行わない */
export async function sync() {
  const w = want; if (!volume('bgm') || !playable()) { stop(.2); return; } if (!w || w.busy || now?.of === w) return;
  w.busy = true; let b = null; try { b = await wave(w.id); } catch (e) { console.warn('BGMを再生できませんでした。', e); } w.busy = false;
  if (!b || want !== w || now || !volume('bgm')) return;
  const { ctx, out } = music(), t = TRACKS[w.id], src = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime + Math.max(.03, (w.at - performance.now()) / 1000);
  src.buffer = b; src.loop = true; src.loopStart = t.from; src.loopEnd = t.to; src.connect(g).connect(out);
  if (w.pos) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 1.2); } src.start(at, w.pos); now = { of: w, id: w.id, src, g, ctx, at, pos: w.pos };
}
/** 曲の中の、現在の位置（秒） */
function place({ id, ctx, at, pos }) { const { from, to } = TRACKS[id], p = pos + Math.max(0, ctx.currentTime - at); return p < to ? p : from + (p - from) % (to - from); }
function stop(fade) {
  if (!now) return; const { of, id, src, g, ctx } = now, t = ctx.currentTime; of.pos = place(now); left.set(id, of.pos); of.at = 0; now = null;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); src.onended = () => { src.disconnect(); g.disconnect(); }; src.stop(t + fade + .05);
}

/** 敵の組み合わせと階に応じた、戦闘の曲 */
export function battleTrack(ids, floor) {
  const e = ENEMIES[ids[0]], { area } = FLOORS[floor]; if (e.lord) return floor >= Math.max(...Object.keys(FLOORS)) ? 'last' : 'lord';
  return e.boss ? 'strong' : area < 3 ? 'battle1' : 'battle2';
}
/** 探索中の曲。戦闘から戻った場合は、中断した位置から続ける。続けて、その階の戦闘の曲を読み込む */
export function fieldMusic(floor, first) { const { area } = FLOORS[floor]; bgm(`area${area}`, { resume: !first }); ready(`area${area}`, area < 3 ? 'battle1' : 'battle2'); }

/** 画面が隠れている間は、音を止める */
export function initMusic() {
  whenAwake().then(sync);
  document.addEventListener('visibilitychange', () => { const m = music(); if (m) (document.hidden ? m.ctx.suspend() : m.ctx.resume()).catch(() => {}); });
}
