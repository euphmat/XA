// 大技の連続した絵（assets/epic）の読み込み。使用する技の絵だけを、戦闘と技の実演の前に読み込む
import { load } from './gfx.js';

/** 読み込んだ絵。epic.fist など */
export const epic = {};
/** 技ごとに使用する絵の組 */
export const NEED = {
  titan: ['fist', 'rocks'], mountain: ['maul', 'rocks'], cataclysm: ['rocks'], atlas: ['golem', 'rocks'], sanctuary: ['shield'], yggward: ['ygg'],
  ragebolt: ['raijin'], thor: ['thunder', 'rocks'], iceage: ['mammoth', 'berg'], absolute: ['berg'], ragnarok: ['surtr', 'rocks'],
  wildhunt: ['rider', 'hunter'], starshot: ['rocks'],
  elementalking: ['spiritking', 'rocks'], gaia: ['peak', 'rocks'], leviathan: ['leviathan'], bahamut: ['bahamut', 'rocks'], valkyrie: ['valkyrie', 'rocks'],
  miracle: ['holy', 'dew'], genesis: ['goddess'], utopia: ['sakura', 'censer'], ambrosia: ['chalice'],
  asura: ['asura', 'rocks'], meteor: ['rocks'], quake: ['rocks'], rockfall: ['rocks'], armbreak: ['rocks'], meteorfire: ['rocks'], acid: ['rocks'], awaken: ['rocks'],
  gnome: ['rocks'], behemoth: ['rocks'], fusion: ['rocks'], stampede: ['rocks'], armageddon: ['rocks'],
  falcon: ['rocks'], firearrow: ['rocks'], arrowstorm: ['rocks'], blastrap: ['rocks'],
};
const jobs = {};
/** 技の一覧 ids に必要な絵を読み込む。失敗した絵は表示を省き、次の機会に読み込み直す */
export const loadEpic = (ids) => Promise.all([...new Set(ids.flatMap((id) => NEED[id] || []))].map((k) => (jobs[k] ||= load(`epic/${k}`).then((i) => { epic[k] = i; }).catch(() => { delete jobs[k]; }))));
