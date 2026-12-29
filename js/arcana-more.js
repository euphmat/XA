// 新職業（アーチャー、サモナー、双剣士、リーパー）向けの固有効果。指定方法は arcana.js の冒頭を参照
const each = (ids, a) => Object.fromEntries(ids.map((k) => [k, a]));

export const MORE_ARCANA = {
  /* ==== アーチャー ==== */
  hawkeye: { name: '鷹眼', slots: 'wh', job: 'archer', floor: 1, tint: '#f2c85c', art: 'bow3', alter: { aimshot: { crit: 25, refund: .5 } }, text: '狙い撃ちの会心率が25%上昇し、会心が発生すると、消費したTPの半分が戻ります。' },
  splitarrow: { name: '分かれ矢', slots: 'wa', job: 'archer', floor: 1, tint: '#a8e070', art: 'bow2', alter: { doubleshot: { hits: 2, power: .7 } }, text: '二連射が、4連射に変化します（1本の威力は70%）。' },
  embertip: { name: '火種の矢じり', slots: 'wr', job: 'archer', floor: 1, tint: '#ff8a3c', art: 'bow4', alter: { firearrow: { target: 'foes', power: .7 } }, text: '火矢の対象が、敵全体に変化します（威力は70%）。' },
  downpour: { name: '篠突く雨', slots: 'wa', job: 'archer', floor: 4, tint: '#7cc8e8', art: 'bow5', alter: { arrowrain: { repeat: 2, power: .75 } }, text: '矢の雨が、続けて2回発動します（威力は75%）。' },
  trapper: { name: '罠師', slots: 'afr', job: 'archer', floor: 6, tint: '#c8a060', art: 'glove5', alter: { snare: { target: 'foes', power: .7, ail: { stun: -.25 } } }, text: 'とらばさみの対象が、敵全体に変化します（威力は70%、麻痺の発生率は25%低下）。' },
  breathless: { name: '無音', slots: 'bf', job: 'archer', floor: 8, tint: '#a0b8d8', art: 'cloth6', alter: { holdbreath: { after: { id: 'aimshot', k: 1 } } }, text: '息を止めるの直後に、狙い撃ちが自動で発動します（TPは消費しません）。' },
  falconer: { name: '鷹匠', slots: 'hr', job: 'archer', floor: 11, tint: '#8cdc94', art: 'cap6', alter: { falcon: { hits: 1, versus: { ail: 'bleed', mul: 1.8 } } }, text: '鷹の急襲が3連撃に変化し、裂傷の敵に対する威力が1.8倍になります。' },
  prismarrow: { name: '虹矢', slots: 'wr', job: 'archer', floor: 14, tint: '#d8a8ff', art: 'bow8', alter: { sevenarrow: { hits: 3 } }, text: '七彩の矢の回数が、3回増加します。' },
  dragonbow: { name: '古竜の弦', slots: 'wr', from: ['dragon'], job: 'archer', floor: 25, tint: '#ffb83c', art: 'bow10', grant: { starshot: 1 }, alter: { starshot: { target: 'foes', power: .7 } }, text: '未習得でも、流星一矢を使用できます。流星一矢の対象が、敵全体に変化します（威力は70%）。' },
  /* ==== サモナー ==== */
  firepact: { name: '火の盟約', slots: 'wa', job: 'summoner', floor: 1, tint: '#ff8a4c', art: 'tome3', alter: { salamander: { turns: 2, power: 1.2 } }, text: '火精召喚の期間が2ターン延び、威力が20%上昇します。' },
  rubyeye: { name: '紅玉の瞳', slots: 'hr', job: 'summoner', floor: 1, tint: '#ff6a80', art: 'charm6', alter: { carbuncle: { turns: 2, rally: .1 } }, text: '紅玉獣召喚の期間が2ターン延び、使用時に、味方全員のHPがさらに10%回復します。' },
  chiaroscuro: { name: '明暗', slots: 'wr', job: 'summoner', floor: 4, tint: '#e8dca8', art: 'tome4', alter: { lightorb: { after: { id: 'shadowbind', k: .5 } }, shadowbind: { after: { id: 'lightorb', k: .5 } } }, text: '光霊の矢には影縛り、影縛りには光霊の矢が、続けて発動します（威力は50%、TPは消費しません）。' },
  wellpact: { name: '水の盟約', slots: 'br', job: 'summoner', floor: 4, tint: '#68b8f0', art: 'cloth5', alter: { undine: { turns: 2, cost: .6 } }, text: '水精召喚の期間が2ターン延び、消費TPが40%減少します。' },
  conductor: { name: '指揮者', slots: 'hr', job: 'summoner', floor: 6, tint: '#f0d078', art: 'cap8', alter: { command: { cost: .5 } }, text: '召喚獣への号令の消費TPが半減します。' },
  packleader: { name: '群れの長', slots: 'wa', job: 'summoner', floor: 8, tint: '#a8dcff', art: 'tome6', alter: { fenrir: { hits: 1 } }, text: '魔狼召喚の攻撃が、3連撃に変化します。' },
  returning: { name: '帰還の光', slots: 'br', job: 'summoner', floor: 11, tint: '#fff0b0', art: 'cloth8', alter: { release: { power: 1.25, cost: .5 } }, text: '還霊の輝きの威力が25%上昇し、消費TPが半減します。' },
  blacksun: { name: '黒い太陽', slots: 'wa', job: 'summoner', floor: 16, tint: '#b090e8', art: 'tome8', alter: { eclipse: { weaken: { aegis: 1.15 }, turns: 3 } }, text: '日蝕が命中した敵は、3ターンの間、受けるダメージが15%増加します。' },
  dragontome: { name: '古竜の書', slots: 'wr', from: ['dragon'], job: 'summoner', floor: 25, tint: '#ffb83c', art: 'tome10', grant: { bahamut: 1 }, alter: { bahamut: { turns: 2 } }, text: '未習得でも、竜王召喚を使用できます。竜王召喚の期間が2ターン延びます。' },
  /* ==== 双剣士 ==== */
  crossblade: { name: '交刃', slots: 'wa', job: 'dual', floor: 1, tint: '#ff9cc0', art: 'twin3', alter: { crossslash: { hits: 2, power: .7 } }, text: '十文字斬りが、4連撃に変化します（1段の威力は70%）。' },
  galestep: { name: '一陣', slots: 'wf', job: 'dual', floor: 1, tint: '#8cdc94', art: 'twin4', alter: { gustslash: { target: 'foes', power: .7 } }, text: '疾風刃の対象が、敵全体に変化します（威力は70%）。' },
  dancer: { name: '舞姫', slots: 'hf', job: 'dual', floor: 4, tint: '#ffb0e0', art: 'shoes6', alter: { bladedance: { hits: 3 } }, text: '剣の舞の回数が、3回増加します。' },
  bloodstain: { name: '血染め', slots: 'wa', job: 'dual', floor: 4, tint: '#f0506a', art: 'twin6', alter: each(['gashcut', 'bloodmist'], { ail: { bleed: .25 } }), on: { vbleed: 15 }, text: '裂き斬りと血霧の、裂傷の発生率が25%上昇します。裂傷の敵へのダメージが15%増加します。' },
  cicada: { name: '蝉衣', slots: 'bf', job: 'dual', floor: 6, tint: '#b8e8c0', art: 'cloth4', alter: { airdance: { turns: 2, after: { id: 'gustslash', k: .8 } } }, text: '空蝉の期間が2ターン延び、使用時に、続けて疾風刃が発動します（威力は80%）。' },
  riposte: { name: '返し刃', slots: 'ar', job: 'dual', floor: 8, tint: '#c0e0ff', art: 'glove7', grant: { counterstep: 1 }, alter: { counterstep: { value: .2 } }, on: { evade: 8 }, text: '未習得でも、見切り返しが発生します。発生率が20%、物理攻撃の回避率が8%上昇します。' },
  rondo: { name: '輪舞曲', slots: 'wa', job: 'dual', floor: 11, tint: '#ffd0a0', art: 'twin7', alter: { whirldance: { repeat: 2, power: .7 } }, text: '円舞が、続けて2回発動します（威力は70%）。' },
  rosethorn: { name: '薔薇の棘', slots: 'wr', job: 'dual', floor: 16, tint: '#ff5a78', art: 'twin8', alter: { bloodrose: { crit: 30, refund: .5 } }, text: '血の薔薇の会心率が30%上昇し、会心が発生すると、消費したTPの半分が戻ります。' },
  dragontwin: { name: '古竜の双牙', slots: 'wr', from: ['dragon'], job: 'dual', floor: 25, tint: '#ffb83c', art: 'twin10', grant: { infinity: 1 }, alter: { infinity: { cost: .6 } }, text: '未習得でも、無限刃・終曲を使用できます。消費TPは40%減少します。' },
  /* ==== リーパー ==== */
  harvester: { name: '刈り入れ', slots: 'wa', job: 'reaper', floor: 1, tint: '#a8c0f0', art: 'scythe3', alter: { reap: { target: 'foes', power: .7 } }, text: '刈り取りの対象が、敵全体に変化します（威力は70%）。' },
  hexmark: { name: '呪印', slots: 'hr', job: 'reaper', floor: 1, tint: '#b878f0', art: 'charm8', alter: { hex: { target: 'foes', power: .7 } }, text: '呪縛の対象が、敵全体に変化します（威力は70%）。' },
  bloodoath: { name: '血の誓い', slots: 'br', job: 'reaper', floor: 4, tint: '#f0506a', art: 'mail4', alter: each(['bloodscythe', 'bloodtide', 'crimsonarc', 'lifereaver'], { hpcost: .5 }), text: '血刃、血潮の薙ぎ、紅の大鎌、命脈断ちで消費するHPが、半減します。' },
  waxingmoon: { name: '満ちる月', slots: 'wa', job: 'reaper', floor: 6, tint: '#c8d8ff', art: 'scythe5', alter: { crescentcut: { repeat: 2, power: .7 } }, text: '三日月狩りが、続けて2回発動します（威力は70%）。' },
  soulcup: { name: '魂の器', slots: 'bh', job: 'reaper', floor: 8, tint: '#90e0d0', art: 'mail6', alter: { drainsoul: { power: 1.4, cost: .7 } }, text: '生命吸収の威力が40%上昇し、消費TPが30%減少します。' },
  headsman: { name: '処刑人', slots: 'wa', job: 'reaper', floor: 11, tint: '#e0a0a0', art: 'scythe7', alter: { guillotine: { crit: 25, refund: .5 } }, text: '断頭台の会心率が25%上昇し、会心が発生すると、消費したTPの半分が戻ります。' },
  deathknell: { name: '弔鐘', slots: 'wr', job: 'reaper', floor: 16, tint: '#9a80d0', art: 'scythe8', alter: { requiem: { ail: { curse: .3 }, cost: .7 } }, text: '鎮魂歌が、命中した敵を30%の確率で呪いの状態にします。鎮魂歌の消費TPが30%減少します。' },
  netherking: { name: '冥府の冠', slots: 'hr', from: ['reaper'], job: 'reaper', floor: 17, tint: '#8a6ae0', art: 'helm7', grant: { undying: 1 }, alter: { undying: { turns: 1 } }, text: '未習得でも、不死の契約を使用できます。不死の契約の期間が1ターン延びます。' },
  dragonscythe: { name: '古竜の顎', slots: 'wr', from: ['dragon'], job: 'reaper', floor: 25, tint: '#ffb83c', art: 'scythe10', grant: { execution: 1 }, alter: { execution: { target: 'foes', power: .7 } }, text: '未習得でも、終焉の大鎌を使用できます。終焉の大鎌の対象が、敵全体に変化します（威力は70%）。' },
};
