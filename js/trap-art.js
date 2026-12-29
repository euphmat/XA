// アーチャーが仕掛けた罠の絵。作動するまで、敵と味方の間の地面に表示する
import { glow, quarter, disc, dot } from './effects.js';

/** 文字1つが1ドット（基準の画素の半分）。空白は透明 */
const ART = {
  snare: { tint: { k: '#1c1a26', s: '#8c98b0', l: '#dce6f4', d: '#525c78', r: '#a83c34', g: '#e8c25a' }, rows: ['     kl   kl   kl   kl   kl     ', '    klsk klsk klsk klsk klsk    ', '  kkssdkkssdkkssdkkssdkkssdkkk  ', ' kldddddddddddddddddddddddddddk ', 'klsk        kkkkkkkk        klsk', 'ksdk      kkrrrrrrrrkk      ksdk', 'ksdk      krrggggggrrk      ksdk', 'klsk        kkkkkkkk        klsk', ' kssl kl   kl   kl   kl   klssk ', '  kksklsk klsk klsk klsk klskkk ', '    kssdkkssdkkssdkkssdkkssdk   ', '     kkkkkkkkkkkkkkkkkkkkkkk    '] },
  blastrap: { tint: { k: '#1c1420', r: '#b83a2c', o: '#f07a3c', y: '#ffe07a', s: '#7c8498', l: '#c8d4e4', d: '#6c2430' }, rows: ['           kkkkkk           ', '         kkooooookk         ', '        krroyyyyorrk        ', '       kkrroooooorrkk       ', '      kslkkrrrrrrkkslk      ', '     kddslllllllllssddk     ', '     krrddssssssssddrrk     ', '    krrrorrddddddrrorrrk    ', '    kddrrrrrrrrrrrrrrddk    ', '     kkddddrrrrrrddddkk     ', '       kkkkddddddkkkk       ', '           kkkkkk           '] },
};
const made = {};
/** 罠の絵を作成する。作成済みの場合は、それを返す */
function sheet(id) {
  if (made[id]) return made[id]; const { tint, rows } = ART[id], c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (tint[ch]) { g.fillStyle = tint[ch]; g.fillRect(x, y, 1, 1); } })); return (made[id] = c);
}
/** 地面の罠を描く。t は { id, x, y }、age は設置からの時間（ミリ秒） */
export function drawTrap(g, t, now, age) {
  const k = Math.min(1, age / 160), y = t.y - (1 - k) * 6; g.globalAlpha = k;
  if (t.id === 'venomtrap') {
    for (const [r, h, c] of [[15, 5, '#1c1030'], [13.5, 4.2, '#5a2484'], [11, 3, '#8c3cc0']]) { g.fillStyle = c; for (let j = -h; j <= h; j += .5) { const w = Math.round(r * k * Math.sqrt(1 - (j / h) ** 2 * .98) * 2) / 2; g.fillRect(quarter(t.x - w), quarter(y + j), w * 2, .5); } }
    for (let i = 0; i < 5; i++) { const p = (now / 900 + i * .37) % 1, x = t.x + Math.sin(i * 2.4) * 9; disc(g, x, y - 1 + Math.cos(i * 3) * 1.6 - p * 4, 1 + p * 1.2, p > .82 ? '#e8b4ff' : '#b860e8'); dot(g, x - .5, y - 1.8 + Math.cos(i * 3) * 1.6 - p * 4, .5, '#ffffff'); }
  } else {
    const c = sheet(t.id), w = c.width / 2, h = c.height / 2; g.fillStyle = 'rgba(4,14,14,.45)'; g.fillRect(quarter(t.x - w * .45), quarter(y + h * .3), w * .9, 1.5); g.drawImage(c, quarter(t.x - w / 2), quarter(y - h / 2), w, h);
    if (t.id === 'blastrap') { const q = .5 + .5 * Math.sin(now / 130); glow(g, t.x, y - h * .3, 7 + q * 4, '#ff8a3c', .5 + q * .4); } else if (now % 1900 < 120) glow(g, t.x + 4, y - 2, 4, '#dce6f4', .8);
  }
  g.globalAlpha = 1;
}
