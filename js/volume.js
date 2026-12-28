// 音量の設定。メニューの「記録・設定」に表示する
import { h, btn, paint } from './ui.js';
import { se, volume, setVolume, LEVELS } from './sound.js';

/** 音量の行。keys は、行が選択されている間に、左右の操作を処理した場合に true を返す */
export function volumeRow() {
  const row = h('div', { class: 'row vol' });
  const step = (d) => { const n = volume(); setVolume(n + d); if (volume() !== n) draw(); se(volume() !== n ? 'ok' : 'move'); };
  const draw = () => paint(row, [
    btn('－', () => step(-1), { class: 'pad', skip: true, aria: '効果音を小さくする' }),
    btn([h('span', { text: '効果音' }), h('span', { class: 'cells' }, Array.from({ length: LEVELS }, (_, i) => h('i', { class: i < volume() ? 'on' : '' }))), h('b', { text: volume() || '消音' })], () => {}, { k: 'se', class: 'gauge', aria: `効果音の音量 ${volume()}` }),
    btn('＋', () => step(1), { class: 'pad', skip: true, aria: '効果音を大きくする' })]);
  draw();
  return { node: row, keys: (e) => { const d = ['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : ['ArrowRight', 'KeyD'].includes(e.code) ? 1 : 0; if (!d || !row.contains(document.activeElement)) return false; step(d); return true; } };
}
