// 命中音の割り当て。技（スキル、敵の技、召喚獣の行動、罠）ごとの、[効果音の名称, 高さ]。高さの既定値は1
// 命中ごとに属性が変わるスキル（elems）と、登録のない後衛スキル（後方からの詠唱、精霊の遣い）は、属性の音（elements.js の sound）を使用するため、登録は不要
export const HIT = {
  rend: ['gash', .9], bossbane: ['slash', .75], voidblade: ['shatter', .7], windblade: ['slice'], tempest: ['slice', 1.15], flamespin: ['flare', 1.1], ragnarok: ['blast', .62],
  flashshield: ['gleam'], rockfall: ['rock', .7], cataclysm: ['quake', .72], supernova: ['blast', .55], waterfall: ['splash', .8], icicle: ['shatter', .95], iceage: ['shatter', .85],
  magnet: ['zap', .9], ragebolt: ['thunder', .9], judgment: ['gleam', .85], hexflask: ['gloom'], outbreak: ['gloom', 1.2], pandora: ['gloom', .75], thorns: ['cut', .8], burst: ['blast', 1.2],
  shatter: ['freeze', 1.25], power: ['slash'], whirl: ['cut'], flame: ['cut', .9], smash: ['smash'], fire: ['blast'], ice: ['freeze'], volt: ['thunder'], venom: ['glass'], bite: ['bite'],
  twin: ['bite', 1.1], horn: ['gore', 1.18], gore: ['gore', .9], pebble: ['rock', .85], gaze: ['zap', .8], flap: ['slap'], powder: ['slap', .8], ray: ['zap'], crush: ['quake'],
  stomp: ['hurt', .85], guardbreak: ['smash', 1.1], cleave: ['slash', 1.1], heaven: ['quake', 1.15], twinslash: ['cut', 1.08], swallow: ['cut', 1.15], blossom: ['cut', 1.2],
  shadowless: ['cut', 1.3], flamewave: ['flare', .9], phoenix: ['blast', 1.12], inferno: ['blast', .85], revenge: ['smash', .82], titan: ['quake', .85], armbreak: ['smash', 1.18],
  quake: ['rock', .8], meteor: ['quake', 1.05], mountain: ['smash', .95], firestorm: ['flare'], explosion: ['blast', .9], meteorfire: ['blast', 1.18], sun: ['blast', .72],
  icelance: ['freeze', 1.12], blizzard: ['freeze', .92], absolute: ['shatter', .8], chain: ['zap', 1.15], barrage: ['thunder', 1.15], thor: ['thunder', .78], miasma: ['seep'],
  acid: ['glass', .9], plague: ['seep', .8], nether: ['ray', .75], tongue: ['slap', 1.25], mudspit: ['splash', .8], tentacle: ['zap', 1.2], dive: ['cut', 1.15], devour: ['bite', .7],
  tailsweep: ['hurt', .8], ambush: ['gore', .75], dissolve: ['glass', .8], vine: ['slap', 1.1], venomfang: ['bite', 1.25], web: ['slap', .7], mallet: ['gore', .85], rend: ['slash', .9],
  bearhug: ['smash', .75], leafstorm: ['cut', .9], ghostfire: ['flare', .8], lanterns: ['flare', 1.15], talon: ['cut', 1.05], feathers: ['cut', 1.4], frostwind: ['freeze', 1.2],
  spear: ['slash', 1.25], fist: ['quake', 1.1], tremor: ['rock', .75], moonray: ['zap', .7], lance: ['slash', 1.15], crystalfang: ['shatter', 1.1], icebreath: ['freeze', .95],
  thunderbolt: ['thunder', 1.1], constrict: ['bash', .8], pounce: ['slash', 1.05], volley: ['zap', 1.1], goldroar: ['hurt', .7], dragonclaw: ['slash', .72], roots: ['gore', 1.1],
  amberbreath: ['blast', .9], rotmist: ['seep', .9], worldfall: ['quake', .8],
  /* ---- アーチャー ---- */
  aimshot: ['pierce'], pierceshot: ['pierce', .85], legshot: ['pierce', 1.2], snipe: ['pierce', .75], starshot: ['pierce', .65], horizon: ['blast', .7], firearrow: ['flare', 1.2], icearrow: ['freeze', 1.15], voltarrow: ['zap', 1.05], windarrow: ['slice', 1.1], lightarrow: ['gleam', 1.2], elemstorm: ['blast', 1.1], doubleshot: ['pierce', 1.25], arrowrain: ['pierce', 1.35], scattershot: ['pierce', 1.4], falcon: ['gash', 1.25], arrowstorm: ['pierce', 1.3], wildhunt: ['pierce', 1.15], snare_go: ['bite', .8], venomtrap_go: ['splash', .75], blastrap_go: ['blast', .95],
  /* ---- サモナーと召喚獣 ---- */
  stampede: ['hoof', .9], release: ['gleam', .75], leviathan: ['splash', .7], lightorb: ['gleam', 1.3], shadowbind: ['gloom', 1.2], eclipse: ['gloom', .85], seraph: ['gleam', .7], abyss: ['gloom', .7], valkyrie: ['pierce', .9],
  'spirit.salamander': ['flare', 1.05], 'spirit.undine': ['splash', 1.2], 'spirit.sylph': ['slice', 1.25], 'spirit.gnome': ['quake', 1.2], 'spirit.fenrir': ['gash', 1.1], 'spirit.griffon': ['thunder', 1.15], 'spirit.behemoth': ['gore', .7], 'spirit.bahamut': ['blast', .6], 'spirit.angel': ['gleam', 1.05], 'spirit.imp': ['gloom', 1.35],
  /* ---- 双剣士 ---- */
  crossslash: ['cut', 1.1], bladedance: ['cut', 1.25], whirldance: ['cut', 1.18], hundred: ['cut', 1.35], thousand: ['cut', 1.32], infinity: ['cut', 1.4], gustslash: ['slice', 1.05], cyclone: ['slice', .95], skyfall: ['slash', 1.2], galeforce: ['slice', 1.2], tornado: ['slice', .8], zephyr: ['slice', 1.3], gashcut: ['gash', 1.1], bloodmist: ['gash', 1.25], leechblade: ['pierce', 1.3], nightfang: ['bite', 1.15], bloodrose: ['gash', .8], crimsonmoon: ['gash', 1.15], asura: ['gash', 1.05],
  /* ---- 後衛スキル ---- */
  assist: ['slash', 1.05], iaido: ['cut', .85], avenge: ['slash', .8], backlash: ['smash', .85], coverfire: ['pierce', 1.3], intercept: ['pierce', 1.5], deadeye: ['pierce', .7], sunder: ['pierce', 1.1], shadowrun: ['cut', 1.4], entryblade: ['cut', 1.15], distance: ['gash', 1.25], deathgaze: ['gloom', 1.2], deathmark: ['slash', .6],
  /* ---- リーパー ---- */
  reap: ['slash', 1.15], crescentcut: ['slash', 1.3], guillotine: ['slash', .85], gravedigger: ['quake', 1.1], soulsever: ['shatter', 1.2], execution: ['slash', .65], apocalypse: ['gloom', .6], hex: ['gloom', 1.3], soulrot: ['seep', 1.1], phantom: ['gloom', 1.15], requiem: ['shatter', .9], pandemonium: ['gash', .8], styx: ['splash', .6], bloodscythe: ['gash', .85], drainsoul: ['gloom', 1.1], bloodtide: ['splash', .85], bloodfeast: ['gash', .95], crimsonarc: ['gash', .75], lifereaver: ['slash', .6], hadeslord: ['blast', .58],
};
/** 専用の命中音がない場合に使用する、武器ごとの音 */
export const WEAPON = { swordsman: ['cut'], guard: ['bash'], mage: ['bash', 1.3], healer: ['cut', 1.3], archer: ['pierce', 1.1], summoner: ['gleam', 1.5], dual: ['cut', 1.25], reaper: ['slash', 1.25] };
