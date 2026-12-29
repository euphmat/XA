// スキルの節目。習得レベルが指定の値に達すると、威力の上昇に加えて、攻撃回数、範囲、付随する効果が変化する。
// 変更点の書式は、固有効果（powers.js の apply）と共通。固有効果は、節目を反映した後の内容に対して加算される。
//
// 主な項目: hits（攻撃回数）, power（1回の威力の倍率）, blast（周囲の敵への威力の割合）, chain（連鎖）, target（対象の拡大）, reach（後衛の味方にも効果）, pry（弱点でなくてもシールドを減らす量）,
//           turns（期間）, gain（使用者のBPの回復）, boon（対象のBPの回復）, fx（常時発動の能力）
import { SKILLS } from './skills.js';

/** 攻撃回数を1回増やす。n は増加前の回数。1回あたりの威力を調整し、合計の威力を約25%増加させる */
const more = (n = 1, k = 1.25) => ({ hits: 1, power: +((n * k) / (n + 1)).toFixed(3) });
const near = (v) => ({ blast: v }), wide = { target: 'foes' }, team = { target: 'allies' }, reach = { reach: true }, longer = (n = 1) => ({ turns: n }), fx = (o) => ({ fx: o });

export const GROWTH = {
  /* ---- 剣士 ---- */
  power: { 3: more(), 5: near(.4) }, guardbreak: { 3: { pry: 1 }, 5: more() }, charge: { 2: { self: { crit: 15 }, span: 2 }, 3: { gain: 1 } }, cleave: { 3: more(), 5: near(.5) }, heaven: { 2: near(.4), 3: more() },
  rend: { 3: more(), 5: near(.5) }, bossbane: { 3: { pry: 1 }, 5: more() }, voidblade: { 2: near(.5), 3: more() }, twinslash: { 3: more(2), 5: more(3) }, whirl: { 3: more(), 5: more(2) }, swallow: { 3: more(3), 5: more(4) },
  swift: { 2: longer(), 3: { mods: { crit: 15 } } }, blossom: { 3: { hits: 1 }, 5: { hits: 1 } }, shadowless: { 2: more(3), 3: more(4) }, windblade: { 3: more(), 5: { pierce: .3 } }, tempest: { 2: { hits: 1 }, 3: { hits: 1 } },
  flame: { 3: more(), 5: near(.4) }, flamewave: { 3: more(), 5: { ail: { burn: .35 } } }, aura: { 2: longer(), 3: { rouse: { might: 1.12 }, span: 3 } }, phoenix: { 3: more(), 5: near(.5) }, inferno: { 2: more(), 3: { pierce: .3 } },
  flamespin: { 3: { hits: 1 }, 5: { hits: 1 } }, ragnarok: { 2: more(), 3: more(2) },
  blade: { 5: fx({ crit: 4 }) }, footwork: { 5: fx({ evade: 4 }) }, vital: { 5: fx({ critd: 10 }) }, deathblow: { 5: fx({ killtp: 3 }) }, windlore: { 5: fx({ weakp: 6 }) }, ember: { 5: fx({ burnmul: 15 }) }, blaze: { 5: fx({ crit: 4 }) }, scorch: { 5: fx({ burn: 10 }) },
  zeal: { 5: fx({ tpp: 6 }) }, parry: { 5: fx({ defp: 6 }) }, chase: { 5: fx({ crit: 4 }) },

  /* ---- 盾兵 ---- */
  cover: { 3: { self: { aegis: .85 }, span: 2 }, 5: { rally: .06 } }, ward: { 3: { mods: { regen: .04 } }, 5: team }, prayer: { 3: longer(), 5: reach }, fortress: { 3: { rally: .05 }, 5: { self: { aegis: .8 }, span: 2 } }, sanctuary: { 2: longer(), 3: reach },
  flashshield: { 3: more(), 5: near(.5) }, purelight: { 3: longer(), 5: reach }, yggward: { 2: longer(), 3: reach }, taunt: { 2: { mods: { aegis: .85 } }, 3: { gain: 1 } }, revenge: { 3: more(), 5: near(.5) }, diamond: { 2: longer(), 3: { mods: { thorn: .3 } } },
  titan: { 2: more(), 3: { pry: 1 } }, spikes: { 3: longer(), 5: { mods: { aegis: .88 } } }, atlas: { 2: longer(), 3: { rouse: { aegis: .85 }, span: 3 } }, smash: { 3: more(), 5: near(.4) }, armbreak: { 3: more(), 5: { pry: 1 } },
  quake: { 3: more(), 5: { ail: { stun: .15 } } }, meteor: { 3: more(), 5: near(.5) }, mountain: { 2: { hits: 1 }, 3: { pry: 1 } }, rockfall: { 3: more(), 5: more(2) }, cataclysm: { 2: more(), 3: { pry: 2 } },
  armor: { 5: fx({ hpp: 6 }) }, stamina: { 5: fx({ defp: 6 }) }, bastion: { 5: fx({ regen: 1 }) }, sturdy: { 5: fx({ hpp: 5 }) }, spellward: { 5: fx({ ward: 10 }) }, oath: { 5: fx({ regen: 1 }) }, counter: { 5: fx({ thorn: 10 }) }, endure: { 3: fx({ hpp: 5 }) },
  resolve: { 5: fx({ defp: 6 }) }, vitality: { 5: fx({ healr: 10 }) }, macelore: { 5: fx({ weakp: 6 }) }, concuss: { 5: fx({ critd: 10 }) }, earthlore: { 5: fx({ weakp: 6 }) },

  /* ---- 術師 ---- */
  fire: { 3: more(), 5: near(.4) }, firestorm: { 3: more(), 5: more(2) }, explosion: { 3: near(.4), 5: more() }, meteorfire: { 3: { hits: 1 }, 5: { hits: 1 } }, sun: { 2: more(), 3: more(2) }, embersoul: { 3: longer(), 5: reach }, supernova: { 2: more(), 3: more(2) },
  ice: { 3: more(), 5: more(2) }, icelance: { 3: more(), 5: more(2) }, icewall: { 3: longer(), 5: reach }, blizzard: { 3: more(), 5: more(2) }, absolute: { 2: more(), 3: { pry: 2 } }, waterfall: { 3: more(), 5: more(2) }, icicle: { 3: more(), 5: near(.5) }, iceage: { 2: more(3), 3: more(4) },
  volt: { 3: more(), 5: near(.4) }, chain: { 3: { chain: 1 }, 5: { chain: 1 } }, haste: { 3: longer(), 5: reach }, barrage: { 3: { hits: 1 }, 5: { hits: 1 } }, thor: { 2: more(), 3: near(.5) }, magnet: { 3: more(), 5: { pry: 1 } }, overload: { 3: { gain: 1 } }, ragebolt: { 2: { hits: 1 }, 3: { hits: 1 } },
  lore: { 5: fx({ crit: 4 }) }, calm: { 5: fx({ costp: 5 }) }, insight: { 5: fx({ weakp: 6 }) }, manafont: { 5: fx({ costp: 5 }) }, kindling: { 5: fx({ burnmul: 15 }) }, pyre: { 5: fx({ critd: 10 }) }, burnlore: { 5: fx({ pfire: 6 }) }, frost: { 5: fx({ pice: 5 }) }, icelore: { 5: fx({ critd: 10 }) }, amp: { 5: fx({ pvolt: 5 }) }, voltlore: { 5: fx({ critd: 10 }) },

  /* ---- 薬師 ---- */
  heal: { 3: { splash: .3 }, 5: { splash: .2 } }, healall: { 3: { mods: { regen: .03 }, turns: 2 }, 5: reach }, revive: { 2: { cost: .7 }, 3: { boon: 2 } }, purify: { 3: { cost: .7 }, 5: reach }, rain: { 3: longer(), 5: reach }, miracle: { 2: { cost: .8 }, 3: { mods: { aegis: .85 }, turns: 3 } },
  judgment: { 3: more(), 5: near(.5) }, bloomveil: { 3: longer(), 5: { mods: { aegis: .85 } } }, genesis: { 2: longer(), 3: { boon: 1 } }, venom: { 3: more(), 5: near(.4) }, miasma: { 3: more(), 5: { weaken: { might: .9 }, turns: 3 } }, acid: { 3: more(), 5: wide },
  plague: { 3: more(), 5: more(2) }, nether: { 2: more(), 3: { ail: { curse: .5 } } }, hexflask: { 3: more(), 5: wide }, outbreak: { 3: more(), 5: more(2) }, pandora: { 2: more(), 3: { weaken: { aegis: 1.2 }, turns: 3 } }, cheer: { 3: longer(), 5: reach }, swiftherb: { 3: { mods: { evade: .1 } }, 5: team },
  vigor: { 3: { boon: 1 }, 5: { boon: 1 } }, awaken: { 3: longer(), 5: { boon: 1 } }, utopia: { 2: longer(), 3: reach }, focusherb: { 3: longer(), 5: team }, hourglass: { 2: { cost: .75 }, 3: { boon: 1 } }, ambrosia: { 2: longer(), 3: reach },
  care: { 5: fx({ regen: 1 }) }, mind: { 5: fx({ costp: 5 }) }, prelude: { 5: fx({ pheal: 6 }) }, antibody: { 5: fx({ hpp: 5 }) }, grace: { 5: fx({ costp: 5 }) }, toxin: { 5: fx({ pbash: 6 }) }, venomlore: { 5: fx({ toxin: 15 }) }, brewing: { 5: fx({ thrifty: 15 }) }, lasting: { 2: fx({ costp: 4 }) },

  /* ---- アーチャー ---- */
  aimshot: { 3: more(), 5: { pierce: .3 } }, pierceshot: { 3: near(.35), 5: more() }, markprey: { 3: longer(), 5: wide }, legshot: { 3: more(), 5: { pry: 1 } }, snipe: { 3: more(), 5: { pierce: .4 } }, holdbreath: { 2: longer(), 3: { gain: 1 } }, starshot: { 2: near(.4), 3: more() }, horizon: { 2: near(.5), 3: more() },
  firearrow: { 3: more(), 5: near(.4) }, icearrow: { 3: more(), 5: near(.4) }, voltarrow: { 3: more(), 5: more(2) }, windarrow: { 3: more(), 5: more(2) }, lightarrow: { 3: more(), 5: near(.5) }, sevenarrow: { 3: { hits: 1 }, 5: { hits: 1 } }, runebow: { 2: longer(), 3: { rouse: { might: 1.12 }, span: 3 } }, elemstorm: { 2: more(3), 3: more(4) }, rainbow: { 2: { hits: 1 }, 3: { hits: 1 } },
  doubleshot: { 3: more(2), 5: more(3) }, arrowrain: { 3: more(), 5: more(2) }, snare: { 3: more(), 5: { pry: 1 } }, venomtrap: { 3: more(), 5: { weaken: { might: .85 } } }, scattershot: { 3: { hits: 1 }, 5: { hits: 1 } }, falcon: { 3: more(2), 5: near(.4) }, blastrap: { 3: more(), 5: { pry: 1 } }, arrowstorm: { 2: { hits: 1 }, 3: { hits: 1 } }, wildhunt: { 2: { hits: 1 }, 3: { hits: 1 } },
  fletch: { 5: fx({ crit: 4 }) }, eagle: { 5: fx({ critd: 10 }) }, windstep: { 5: fx({ flee: 10 }) }, quiver: { 5: fx({ tpp: 6 }) }, precision: { 5: fx({ crit: 4 }) }, steady: { 5: fx({ crittp: 1 }) }, elemlore: { 5: fx({ weakp: 6 }) }, forage: { 5: fx({ killhp: 4 }) },

  /* ---- サモナー ---- */
  salamander: { 3: more(), 5: near(.5) }, undine: { 3: more(), 5: longer() }, sylph: { 3: more(), 5: longer() }, gnome: { 3: more(), 5: near(.5) }, command: { 3: { cost: .7 }, 5: { gain: 1 } }, fusion: { 3: { hits: 1 }, 5: near(.4) }, elementalking: { 2: { hits: 1 }, 3: { hits: 1 } }, gaia: { 2: { hits: 1 }, 3: { rouse: { aegis: .85 } } },
  carbuncle: { 3: longer(), 5: { rally: .06 } }, fenrir: { 3: more(2), 5: more(3) }, griffon: { 3: more(), 5: longer() }, beastheart: { 3: longer(), 5: reach }, stampede: { 3: { hits: 1 }, 5: { hits: 1 } }, behemoth: { 3: more(), 5: near(.5) }, release: { 3: more(), 5: { cost: .7 } }, leviathan: { 2: more(), 3: { rally: .08 } }, bahamut: { 2: more(), 3: longer() },
  lightorb: { 3: more(), 5: near(.4) }, shadowbind: { 3: more(), 5: wide }, angel: { 3: longer(), 5: { cure: true } }, imp: { 3: more(), 5: near(.4) }, eclipse: { 3: more(), 5: more(2) }, seraph: { 3: more(), 5: near(.5) }, abyss: { 3: more(), 5: more(2) }, valkyrie: { 2: more(3), 3: more(4) }, armageddon: { 2: { hits: 1, power: .8 }, 3: { pry: 2 } },
  pact: { 5: fx({ crit: 4 }) }, attune: { 5: fx({ costp: 5 }) }, resonance: { 5: fx({ matp: 5 }) }, soulguard: { 5: fx({ hpp: 5 }) }, spiritlore: { 5: fx({ weakp: 6 }) }, twinpact: {}, beastlore: { 5: fx({ matp: 5 }) }, duallore: { 5: fx({ weakp: 6 }) },

  /* ---- 双剣士 ---- */
  crossslash: { 3: more(2), 5: more(3) }, bladedance: { 3: { hits: 1 }, 5: { hits: 1 } }, whirldance: { 3: more(2), 5: more(3) }, crescendo: { 2: longer(), 3: { gain: 1 } }, hundred: { 3: { hits: 1 }, 5: { hits: 1 } }, thousand: { 2: { hits: 1 }, 3: { hits: 1 } }, infinity: { 2: { hits: 2 }, 3: { hits: 2 } },
  gustslash: { 3: more(), 5: near(.4) }, airdance: { 3: longer(), 5: { gain: 1 } }, cyclone: { 3: more(), 5: more(2) }, skyfall: { 3: more(), 5: near(.5) }, mirage: { 2: longer(), 3: { mods: { evade: .15 } } }, galeforce: { 3: more(2), 5: more(3) }, tornado: { 2: more(2), 3: more(3) }, zephyr: { 2: { hits: 1 }, 3: { hits: 1 } },
  gashcut: { 3: more(), 5: near(.4) }, bloodmist: { 3: more(), 5: more(2) }, leechblade: { 3: more(2), 5: near(.4) }, nightfang: { 3: more(3), 5: more(4) }, bloodrose: { 3: more(), 5: near(.5) }, crimsonmoon: { 2: more(2), 3: more(3) }, asura: { 2: { hits: 1 }, 3: { hits: 1 } },
  ambi: { 5: fx({ crit: 4 }) }, nimble: { 5: fx({ evade: 4 }) }, flurry: { 5: fx({ crit: 4 }) }, feint: { 5: fx({ agip: 5 }) }, keenedge: { 5: fx({ weakp: 6 }) }, afterblade: { 5: fx({ critd: 10 }) }, frenzy: { 5: fx({ crit: 4 }) }, windwalk: { 5: fx({ agip: 4 }) }, counterstep: { 5: fx({ evade: 4 }) }, bloodscent: { 5: fx({ bleedmul: 15 }) }, hemorrhage: { 5: fx({ pcut: 5 }) }, bloodpact: { 5: fx({ hpp: 5 }) },

  /* ---- リーパー ---- */
  reap: { 3: more(), 5: near(.4) }, crescentcut: { 3: more(), 5: more(2) }, guillotine: { 3: more(), 5: near(.5) }, gravedigger: { 3: more(), 5: { pry: 1 } }, soulsever: { 3: more(), 5: near(.5) }, verdict: { 2: { cost: .7 }, 3: wide }, execution: { 2: near(.4), 3: more() }, apocalypse: { 2: more(), 3: more(2) },
  hex: { 3: more(), 5: near(.4) }, terror: { 3: longer(), 5: { weaken: { aegis: 1.12 } } }, soulrot: { 3: more(), 5: near(.4) }, phantom: { 3: more(), 5: more(2) }, requiem: { 3: more(), 5: more(2) }, veilnight: { 3: longer(), 5: { weaken: { might: .88 } } }, pandemonium: { 2: more(3), 3: more(4) }, styx: { 2: more(), 3: { pry: 2 } },
  bloodscythe: { 3: more(), 5: near(.4) }, drainsoul: { 3: more(), 5: near(.4) }, bloodtide: { 3: more(), 5: more(2) }, bloodfeast: { 3: more(), 5: more(2) }, undying: { 2: longer(), 3: { gain: 1 } }, crimsonarc: { 3: more(), 5: near(.5) }, lifereaver: { 2: near(.4), 3: more() }, hadeslord: { 2: more(), 3: more(2) },
  scythelore: { 5: fx({ crit: 4 }) }, graveborn: { 5: fx({ ward: 10 }) }, soulharvest: { 5: fx({ mf: 5 }) }, deathtouch: { 5: fx({ weakp: 6 }) }, coldeye: { 5: fx({ crit: 4 }) }, nemesis: { 5: fx({ critd: 10 }) }, malice: { 5: fx({ hex: 10 }) }, misery: { 5: fx({ toxin: 15 }) }, thirst: { 5: fx({ hpp: 5 }) }, pain: { 5: fx({ defp: 6 }) },
};

/** 習得レベル lv までに達した節目の一覧。[[レベル, 変更点], ...] */
export const reached = (id, lv) => Object.entries(GROWTH[id] || {}).map(([n, a]) => [+n, a]).filter(([n]) => n <= lv);
/** 次の節目。ない場合は undefined */
export const upcoming = (id, lv) => Object.entries(GROWTH[id] || {}).map(([n, a]) => [+n, a]).find(([n]) => n > lv);
/** 常時発動のスキルの、節目による能力の追加 */
export const growFx = (id, lv) => reached(id, lv).flatMap(([, a]) => Object.entries(a.fx || {}));
/** 節目がないスキル。検査に使用する */
export const ungrown = () => Object.keys(SKILLS).filter((id) => !GROWTH[id] && SKILLS[id].max > 1);
