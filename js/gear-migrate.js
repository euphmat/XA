// 以前の版（段階1〜6、固有装備あり）で入手した装備を、現在の形に変換する。基本性能と付加性能の値は変更しない
import { GEAR } from './data.js';

/** 変換の版。g.gearV がこの値の場合は、変換済み */
const VERSION = 2;
/** 旧段階と同じ強さになる、素材の順番 */
const RANK = [0, 1, 2, 3, 4, 5, 7];
/** 素体の対応。種類ごとに、旧番号の順 */
const TO = { sword: [1, 2, 3, 5, 7, 9], cloth: [1, 2, 3, 4, 7, 9], mail: [1, 2, 3, 4, 8, 10], cap: [1, 2, 4, 5, 8, 9], helm: [1, 2, 3, 5, 7, 9], charm: [1, 3, 4, 5, 7, 9, 13, 14, 17, 19] };
for (const k of ['mace', 'staff', 'knife']) TO[k] = TO.sword;
const CHARM_TIER = [1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
/** 旧固有装備の絵を引き継いだ素体。記載のないものは、同じ id の「変わり種」になる */
const HEIR = {
  gale: 'sword4', crimson: 'sword6', crag: 'sword8', dragonfang: 'sword10', jaws: 'mace4', payback: 'mace6', moonbreak: 'mace8', dragonhorn: 'mace10', sleet: 'staff4', firefly: 'staff6', witchlight: 'staff8', dragoneye: 'staff10',
  dew: 'knife4', mercy: 'knife6', requiem: 'knife8', dragonclaw: 'knife10', censer: 'cloth5', emberrobe: 'cloth6', starcloak: 'cloth8', mistveil: 'cloth10', brier: 'mail5', flamemail: 'mail6', moonshell: 'mail7', whiteguard: 'mail9',
  wreath: 'cap3', rime: 'cap10', tailwind: 'helm4', roar: 'helm6', vow: 'helm8', alchemy: 'charm6', swiftband: 'charm8', redclaws: 'charm11', bloodpact: 'charm15', relicring: 'charm16', prairie: 'charm18',
};
const FLAT = { efire: 'fire', eice: 'ice', evolt: 'volt' }, FOE = { vstun: 'stun', vpoison: 'poison' };
const affix = (a) => (FLAT[a.id] ? { id: 'flat', v: a.v, el: FLAT[a.id] } : FOE[a.id] ? { id: 'vs', v: a.v, ail: FOE[a.id] } : a);

/** 装備1点の変換 */
export function convertGear(it) {
  const [, kind, n] = it.base.match(/^([a-z]+)(\d+)$/), tier = it.tier || (kind === 'charm' ? CHARM_TIER[n - 1] : +n), base = it.unique ? HEIR[it.unique] || it.unique : kind + TO[kind][n - 1], { unique, tier: _, ...rest } = it;
  const out = { ...rest, base, affixes: it.affixes.map(affix) }; if (GEAR[base].rank !== RANK[tier]) out.rank = RANK[tier]; if (unique) out.effect = { id: unique }; return out;
}
/** 進行状況に含まれる装備を、一度だけ変換する。部位の追加に伴い、空の装備欄も補う */
export function migrateGear(g) {
  const old = g.gearV !== VERSION; if (old) g.gear = g.gear.map(convertGear);
  for (const c of g.roster) { if (old) for (const s in c.equip) if (c.equip[s]) c.equip[s] = convertGear(c.equip[s]); for (const s of ['hand', 'foot']) c.equip[s] ??= null; } g.gearV = VERSION; return g;
}
