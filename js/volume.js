// 音量の設定。メニューの「記録・設定」に表示する
import { h, btn, paint } from './ui.js';
import { se, volume, setVolume, LEVELS } from './sound.js';
import { sync, playable } from './music.js';

/** 音量の行。k は se（効果音）または bgm。keys は、行が選択されている間に、左右の操作を処理した場合に true を返す */
export function volumeRow(k = 'se') {
  const name = k === 'se' ? '効果音' : 'BGM', none = k === 'bgm' && !playable(), row = h('div', { class: 'row vol' });
  const step = (d) => { const n = volume(k); setVolume(n + d, k); const moved = volume(k) !== n; if (moved) { draw(); if (k === 'bgm') sync(); } se(moved ? 'ok' : 'move'); };
  const draw = () => paint(row, [
    btn('－', () => step(-1), { class: 'pad', skip: true, aria: `${name}を小さくする` }),
    btn([h('span', { style: 'min-width:3.2em', text: name }), h('span', { class: 'cells' }, Array.from({ length: LEVELS }, (_, i) => h('i', { class: i < volume(k) ? 'on' : '' }))), h('b', { text: none ? '非対応' : volume(k) || '消音' })], () => {}, { k, class: 'gauge', aria: none ? 'このブラウザーは、BGMの音声形式に対応していません' : `${name}の音量 ${volume(k)}` }),
    btn('＋', () => step(1), { class: 'pad', skip: true, aria: `${name}を大きくする` })]);
  draw();
  return { node: row, keys: (e) => { const d = ['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : ['ArrowRight', 'KeyD'].includes(e.code) ? 1 : 0; if (!d || !row.contains(document.activeElement)) return false; step(d); return true; } };
}
