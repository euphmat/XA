// 連続した絵で作り直した大技の動きの一覧。職業ごとのファイルにあり、moves.js で元の動きを置き換える
import { EPIC_GUARD } from './epic-guard.js';
import { EPIC_MAGE } from './epic-mage.js';
import { EPIC_SWORD } from './epic-sword.js';

export const EPIC_MOVES = { ...EPIC_GUARD, ...EPIC_MAGE, ...EPIC_SWORD };
