// 海竜。海面から体を起こして咆哮し、弧を描いて敵へ飛び込む。原点は、敵の足元で、海面の高さは 0
import { trail, wyrm } from '../wyrm.js';
import { TIDE } from '../mats.js';

const WAY = trail([[104, -150, -34], [100, -80, -34], [98, -10, -34], [116, 46, -28], [112, 96, -18], [78, 134, -4], [34, 142, 10], [-8, 124, 22], [-36, 80, 26], [-46, 26, 22], [-46, -40, 14], [-40, -130, 6]]), LEN = 330, frames = {}, box = [-150, -6, 180, 196];
const pose = (h, o) => (list) => { const e = wyrm(list, WAY, h, { len: LEN, r: 15, kind: 'sea', start: 100, end: WAY.len - 70, legs: [], ...o }); return { ...e, box }; };
/* 頭が、海面から上がる位置と、敵へ届く位置 */
const UP = 150, TOP = 352, HIT = WAY.len - 100;
for (let i = 0; i < 8; i++) { const k = i / 7; frames[`rise${i}`] = pose(UP + (TOP - UP) * (1 - (1 - k) ** 1.6), { open: .1 + k * .3, wave: i / 8 }); }
for (let i = 0; i < 4; i++) frames[`roar${i}`] = pose(TOP + [-10, -16, -12, -6][i], { open: [.7, 1.35, 1.5, 1.2][i], wave: i / 4 });
for (let i = 0; i < 13; i++) { const k = i / 12; frames[`dive${i}`] = pose(TOP + (HIT + LEN + 6 - TOP) * k ** 1.15, { open: i < 5 ? 1.5 : .6, wave: i / 6 }); }
export default { leviathan: { mats: TIDE, frames, light: [-.5, .7, .5] } };
