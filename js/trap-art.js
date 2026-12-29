// アーチャーが仕掛けた罠の絵。作動するまで、敵と味方の間の地面に表示する
import { glow, quarter, disc, dot, RAMP } from './effects.js';
import { arrow } from './arts-hunt.js';

/** 文字1つが1ドット（基準の画素の半分）。空白は透明 */
const ART = {
  snare: { tint: { k: '#1c1a26', s: '#8c98b0', l: '#dce6f4', d: '#525c78', r: '#a83c34', g: '#e8c25a' }, rows: ['     kl   kl   kl   kl   kl     ', '    klsk klsk klsk klsk klsk    ', '  kkssdkkssdkkssdkkssdkkssdkkk  ', ' kldddddddddddddddddddddddddddk ', 'klsk        kkkkkkkk        klsk', 'ksdk      kkrrrrrrrrkk      ksdk', 'ksdk      krrggggggrrk      ksdk', 'klsk        kkkkkkkk        klsk', ' kssl kl   kl   kl   kl   klssk ', '  kksklsk klsk klsk klsk klskkk ', '    kssdkkssdkkssdkkssdkkssdk   ', '     kkkkkkkkkkkkkkkkkkkkkkk    '] },
  blastrap: { tint: { k: '#1c1016', r: '#a8542c', o: '#d8843c', y: '#ffe07a', w: '#ffffff', s: '#5c6480', l: '#b8c4dc', d: '#6c3020', f: '#e8dcc0' }, rows: ['         yy     ', '        ff      ', '        f       ', '    kkkkfkkk    ', '  kkoooooooookk ', ' krroooooooooork', ' kllllllllllllsk', 'krrooooooooooork', 'krrooyyyyyyooork', 'krroyykkkkyyoork', 'krroykwkkwkyoork', 'krroykkkkkkyoork', 'krrooykwwkyooork', 'krrooyykkyyooork', 'kllllllllllllssk', ' krrooooooooork ', ' kdrrrrrrrrrrdk ', '  kkddddddddkk  ', '    kkkkkkkk    '] },
};
const made = {};
/** 罠の絵を作成する。作成済みの場合は、それを返す */
function sheet(id) {
  if (made[id]) return made[id]; const { tint, rows } = ART[id], c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (tint[ch]) { g.fillStyle = tint[ch]; g.fillRect(x, y, 1, 1); } })); return (made[id] = c);
}
/** 彩矢の陣の5本の矢の位置と色。最後の1本が中心に立つ */
export const STAKES = { ramps: ['fire', 'ice', 'volt', 'wind', 'light'].map((e) => RAMP[e]), at: (x, y) => [[13, 6], [-13, 6], [-13, -6], [13, -6], [0, 0]].map(([dx, dy]) => [x + dx * 1.35, y + dy]) };
/** 地面の罠を描く。t は { id, x, y }、age は設置からの時間（ミリ秒） */
export function drawTrap(g, t, now, age) {
  const k = Math.min(1, age / 160), y = t.y - (1 - k) * 6; g.globalAlpha = k;
  if (t.id === 'arrowgarden') {
    const at = STAKES.at(t.x, t.y), lit = Math.floor(now / 420) % 5; for (const i of [2, 3, 4, 1, 0]) { const [x, Y] = at[i], r = STAKES.ramps[i]; g.fillStyle = 'rgba(4,14,14,.4)'; g.fillRect(quarter(x - 3), quarter(Y - .5), 6, 1.5); glow(g, x, Y - 4, i === lit ? 8 : 5, r[2], i === lit ? .7 : .4); arrow(g, x - 2, Y - 3, .4, { a: 112, len: 13, tail: 0, ramp: r }, now); }
  } else if (t.id === 'venomtrap') {
    for (const [r, h, c] of [[15, 5, '#1c1030'], [13.5, 4.2, '#5a2484'], [11, 3, '#8c3cc0']]) { g.fillStyle = c; for (let j = -h; j <= h; j += .5) { const w = Math.round(r * k * Math.sqrt(1 - (j / h) ** 2 * .98) * 2) / 2; g.fillRect(quarter(t.x - w), quarter(y + j), w * 2, .5); } }
    for (let i = 0; i < 5; i++) { const p = (now / 900 + i * .37) % 1, x = t.x + Math.sin(i * 2.4) * 9; disc(g, x, y - 1 + Math.cos(i * 3) * 1.6 - p * 4, 1 + p * 1.2, p > .82 ? '#e8b4ff' : '#b860e8'); dot(g, x - .5, y - 1.8 + Math.cos(i * 3) * 1.6 - p * 4, .5, '#ffffff'); }
  } else {
    const c = sheet(t.id), z = t.id === 'blastrap' ? .8 : .75, w = c.width * z, h = c.height * z; g.fillStyle = 'rgba(4,14,14,.45)'; g.fillRect(quarter(t.x - w * .45), quarter(y + h * .3), w * .9, 1.5); g.drawImage(c, quarter(t.x - w / 2), quarter(y - h / 2), w, h);
    if (t.id === 'blastrap') { const q = .5 + .5 * Math.sin(now / 60); glow(g, t.x + 1.5, y - h * .5, 5 + q * 4, '#ff8a3c', .7 + q * .3); dot(g, t.x + 1.5, y - h * .5, 1 + q, '#fff3b0'); } else if (now % 1900 < 120) glow(g, t.x + 4, y - 2, 4, '#dce6f4', .8);
  }
  g.globalAlpha = 1;
}
