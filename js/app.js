// 画面間で共有する状態
import { makeRng } from './rng.js';
import { save } from './state.js';
import { toast } from './ui.js';

export const app = { g: null, rng: makeRng(), view: null, draw: null, go: {} };
let warned = false;
export function store() { if (!save(app.g) && !warned) { warned = true; toast('この環境では、進行状況を保存できません。'); } }
