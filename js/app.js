// 画面間で共有する状態
import { makeRng } from './rng.js';
import { save, hasSave } from './state.js';
import { toast } from './ui.js';

export const app = { g: null, rng: makeRng(), view: null, draw: null, go: {} };
let warned = false;
/** 進行状況を保存する。失敗した場合は、一度だけ理由を知らせる。保存済みの内容がある場合は、容量の不足とみなす */
export function store() {
  if (save(app.g)) { warned = false; return; } if (warned) return; warned = true;
  toast(hasSave() ? '保存できる容量を超えたため、進行状況を保存できません。装備を売却してください。' : 'この環境では、進行状況を保存できません。');
}
