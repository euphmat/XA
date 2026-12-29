// 雷の竜。雲から現れて舞台を巡り、敵へ飛び込む。原点は、敵の足元
import { trail, wyrm } from '../wyrm.js';
import { BOLT } from '../mats.js';

const WAY = trail([[-230, 150, -60], [-176, 176, -50], [-124, 146, -40], [-78, 100, -30], [-24, 96, -18], [30, 118, -4], [78, 104, 8], [120, 92, 14], [152, 118, 6], [140, 162, -16], [92, 180, -30], [44, 160, -26], [4, 172, -20], [-30, 150, -8], [-22, 112, 6], [6, 84, 10], [6, 44, 8], [0, 4, 0]]), LEN = 300, N = 26, frames = {};
/** 頭が道を進む。最後の7コマは、頭が敵に届いた後、胴が敵へ流れ込む */
for (let i = 0; i < N; i++) { const h = 154 + i * (WAY.len - 172) / (N - 8), end = WAY.len - 8; frames[`fly${i}`] = (list) => { const e = wyrm(list, WAY, h, { len: LEN, r: 12, open: i > 13 ? 1.2 : i > 3 && i < 8 ? .8 : .2, wave: i / 8, end, start: 0 }); return { ...e, box: [-190, -30, 190, 214] }; }; }
export default { thunder: { mats: BOLT, frames } };
