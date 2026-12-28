// 音量の設定画面
import { h, btn, plate, key, open, close, paint, enter } from './ui.js';
import { icon } from './icons.js';
import { se, volume, setVolume, LEVELS } from './sound.js';

export function volumeSheet() {
  const row = h('div', { class: 'row vol' });
  const step = (d) => { const n = volume(); setVolume(n + d); if (volume() !== n) draw(); se(volume() !== n ? 'ok' : 'move'); };
  const draw = () => paint(row, [
    btn('－', () => step(-1), { class: 'pad', skip: true, aria: '効果音を小さくする' }),
    btn([h('span', { text: '効果音' }), h('span', { class: 'cells' }, Array.from({ length: LEVELS }, (_, i) => h('i', { class: i < volume() ? 'on' : '' }))), h('b', { text: volume() || '消音' })], () => {}, { k: 'se', class: 'gauge', aria: `効果音の音量 ${volume()}` }),
    btn('＋', () => step(1), { class: 'pad', skip: true, aria: '効果音を大きくする' })]);
  const end = () => close(), LEFT = ['ArrowLeft', 'KeyA'], RIGHT = ['ArrowRight', 'KeyD'];
  open(h('div', { class: 'win', style: 'left:330px;width:620px;top:50%;translate:0 -50%;gap:14px' }, h('h2', { class: 'cap' }, icon('m_sound'), '音量の設定'), row,
    h('p', { class: 'sub' }, key('← →', '十字ボタン左右'), '　音量を変更します。　', key('Enter', 'A'), '　音を確認します。'), enter(plate('閉じる', end, { icon: 'm_prev', c: '#6c84a8', kind: 'slim', style: 'width:260px;align-self:center', se: 'back' }))),
  { back: end, keys: (e) => { const d = LEFT.includes(e.code) ? -1 : RIGHT.includes(e.code) ? 1 : 0; if (!d || !row.contains(document.activeElement)) return false; step(d); return true; } });
  draw(); row.querySelector('.gauge').focus({ preventScroll: true });
}
