// 新職業（アーチャー、サモナー、双剣士、リーパー）向けの固有効果。指定方法は arcana.js の冒頭を参照
const each = (ids, a) => Object.fromEntries(ids.map((k) => [k, a]));

export const MORE_ARCANA = {
  /* ==== アーチャー ==== */
  hawkeye: { name: 'ホークスコープ', slots: 'wh', job: 'archer', floor: 1, tint: '#f2c85c', art: 'bow3', alter: { aimshot: { crit: 25, refund: .5 } }, text: 'エイムショットのクリティカル率が25%上がり、クリティカルが出ると、消費したTPの半分が戻ります。' },
  splitarrow: { name: 'スプリットアロー', slots: 'wa', job: 'archer', floor: 1, tint: '#a8e070', art: 'bow2', alter: { doubleshot: { hits: 2, power: .7 } }, text: 'ダブルショットが、4連射に変わります（1本の威力は70%）。' },
  embertip: { name: 'ファイアチップ', slots: 'wr', job: 'archer', floor: 1, tint: '#ff8a3c', art: 'bow4', alter: { firearrow: { target: 'foes', power: .7 } }, text: 'ファイアアローの対象が、敵全体に変わります（威力は70%）。' },
  downpour: { name: 'ヘビーレイン', slots: 'wa', job: 'archer', floor: 4, tint: '#7cc8e8', art: 'bow5', alter: { arrowrain: { repeat: 2, power: .75 } }, text: 'アローレインが、続けて2回発動します（威力は75%）。' },
  trapper: { name: 'トラップマスター', slots: 'afr', job: 'archer', floor: 6, tint: '#c8a060', art: 'glove5', alter: { snare: { target: 'foes', power: .7, ail: { stun: -.25 } } }, text: 'スネアトラップの対象が、敵全体に変わります（威力は70%、マヒの確率は25%低下）。' },
  breathless: { name: 'サイレントショット', slots: 'bf', job: 'archer', floor: 8, tint: '#a0b8d8', art: 'cloth6', alter: { holdbreath: { after: { id: 'aimshot', k: 1 } } }, text: 'ホールドブレスの直後に、エイムショットが自動で発動します（TPは消費しません）。' },
  falconer: { name: 'ファルコナー', slots: 'hr', job: 'archer', floor: 11, tint: '#8cdc94', art: 'cap6', alter: { falcon: { hits: 1, versus: { ail: 'bleed', mul: 1.8 } } }, text: 'ファルコンダイブが3連撃に変わり、出血の敵に対する威力が1.8倍になります。' },
  prismarrow: { name: 'レインボーシャワー', slots: 'wr', job: 'archer', floor: 14, tint: '#d8a8ff', art: 'bow8', alter: { sevenarrow: { hits: 3 } }, text: 'レインボーアローの回数が、3回増えます。' },
  dragonbow: { name: 'ドラゴンアロー', slots: 'wr', from: ['dragon'], job: 'archer', floor: 25, tint: '#ffb83c', art: 'bow10', grant: { starshot: 1 }, alter: { starshot: { target: 'foes', power: .7 } }, text: '覚えていなくても、シューティングスターを使えます。シューティングスターの対象が、敵全体に変わります（威力は70%）。' },
  /* ==== サモナー ==== */
  firepact: { name: 'ファイアパクト', slots: 'wa', job: 'summoner', floor: 1, tint: '#ff8a4c', art: 'tome3', alter: { salamander: { turns: 2, power: 1.2 } }, text: 'サラマンダーの効果が2ターン長くなり、威力が20%上がります。' },
  rubyeye: { name: 'ルビーアイ', slots: 'hr', job: 'summoner', floor: 1, tint: '#ff6a80', art: 'charm6', alter: { carbuncle: { turns: 2, rally: .1 } }, text: 'カーバンクルの効果が2ターン長くなり、使うと、味方全員のHPがさらに10%回復します。' },
  chiaroscuro: { name: 'ライト＆シャドウ', slots: 'wr', job: 'summoner', floor: 4, tint: '#e8dca8', art: 'tome4', alter: { lightorb: { after: { id: 'shadowbind', k: .5 } }, shadowbind: { after: { id: 'lightorb', k: .5 } } }, text: 'ライトオーブにはシャドウバインド、シャドウバインドにはライトオーブが、続けて発動します（威力は50%、TPは消費しません）。' },
  wellpact: { name: 'ウォーターパクト', slots: 'br', job: 'summoner', floor: 4, tint: '#68b8f0', art: 'cloth5', alter: { undine: { turns: 2, cost: .6 } }, text: 'ウンディーネの効果が2ターン長くなり、消費TPが40%減ります。' },
  conductor: { name: 'コンダクター', slots: 'hr', job: 'summoner', floor: 6, tint: '#f0d078', art: 'cap8', alter: { command: { cost: .5 } }, text: 'サモンオーダーの消費TPが半分になります。' },
  packleader: { name: 'パックリーダー', slots: 'wa', job: 'summoner', floor: 8, tint: '#a8dcff', art: 'tome6', alter: { fenrir: { hits: 1 } }, text: 'フェンリルの攻撃が、3連撃に変わります。' },
  returning: { name: 'リターンライト', slots: 'br', job: 'summoner', floor: 11, tint: '#fff0b0', art: 'cloth8', alter: { release: { power: 1.25, cost: .5 } }, text: 'ソウルリリースの威力が25%上がり、消費TPが半分になります。' },
  blacksun: { name: 'ブラックサン', slots: 'wa', job: 'summoner', floor: 16, tint: '#b090e8', art: 'tome8', alter: { eclipse: { weaken: { aegis: 1.15 }, turns: 3 } }, text: 'エクリプスが当たった敵は、3ターンの間、受けるダメージが15%増えます。' },
  dragontome: { name: 'ドラゴンスペル', slots: 'wr', from: ['dragon'], job: 'summoner', floor: 25, tint: '#ffb83c', art: 'tome10', grant: { bahamut: 1 }, alter: { bahamut: { turns: 2 } }, text: '覚えていなくても、バハムートを使えます。バハムートの効果が2ターン長くなります。' },
  /* ==== 双剣士 ==== */
  crossblade: { name: 'クロスブレード', slots: 'wa', job: 'dual', floor: 1, tint: '#ff9cc0', art: 'twin3', alter: { crossslash: { hits: 2, power: .7 } }, text: 'クロススラッシュが、4連撃に変わります（1段の威力は70%）。' },
  galestep: { name: 'ウィンドステップ', slots: 'wf', job: 'dual', floor: 1, tint: '#8cdc94', art: 'twin4', alter: { gustslash: { target: 'foes', power: .7 } }, text: 'ウィンドスラッシュの対象が、敵全体に変わります（威力は70%）。' },
  dancer: { name: 'ダンサー', slots: 'hf', job: 'dual', floor: 4, tint: '#ffb0e0', art: 'shoes6', alter: { bladedance: { hits: 3 } }, text: 'ソードダンスの回数が、3回増えます。' },
  bloodstain: { name: 'ブラッドマスター', slots: 'wa', job: 'dual', floor: 4, tint: '#f0506a', art: 'twin6', alter: each(['gashcut', 'bloodmist'], { ail: { bleed: .25 } }), on: { vbleed: 15 }, text: 'ブラッドエッジとブラッドミストの、出血の確率が25%上がります。出血の敵へのダメージが15%増えます。' },
  cicada: { name: 'シャドウコート', slots: 'bf', job: 'dual', floor: 6, tint: '#b8e8c0', art: 'cloth4', alter: { airdance: { turns: 2, after: { id: 'gustslash', k: .8 } } }, text: 'エアステップの効果が2ターン長くなり、使うと、続けてウィンドスラッシュが発動します（威力は80%）。' },
  riposte: { name: 'カウンターエッジ', slots: 'ar', job: 'dual', floor: 8, tint: '#c0e0ff', art: 'glove7', grant: { counterstep: 1 }, alter: { counterstep: { value: .2 } }, on: { evade: 8 }, text: '覚えていなくても、カウンターステップが発生します。確率が20%、物理攻撃の回避率が8%上がります。' },
  rondo: { name: 'ロンド', slots: 'wa', job: 'dual', floor: 11, tint: '#ffd0a0', art: 'twin7', alter: { whirldance: { repeat: 2, power: .7 } }, text: 'ブレードワルツが、続けて2回発動します（威力は70%）。' },
  rosethorn: { name: 'ローズスパイク', slots: 'wr', job: 'dual', floor: 16, tint: '#ff5a78', art: 'twin8', alter: { bloodrose: { crit: 30, refund: .5 } }, text: 'ブラッドローズのクリティカル率が30%上がり、クリティカルが出ると、消費したTPの半分が戻ります。' },
  dragontwin: { name: 'ドラゴンツイン', slots: 'wr', from: ['dragon'], job: 'dual', floor: 25, tint: '#ffb83c', art: 'twin10', grant: { infinity: 1 }, alter: { infinity: { cost: .6 } }, text: '覚えていなくても、インフィニティエッジを使えます。消費TPは40%減ります。' },
  /* ==== リーパー ==== */
  harvester: { name: 'ハーベスター', slots: 'wa', job: 'reaper', floor: 1, tint: '#a8c0f0', art: 'scythe3', alter: { reap: { target: 'foes', power: .7 } }, text: 'リーパーエッジの対象が、敵全体に変わります（威力は70%）。' },
  hexmark: { name: 'カースマーク', slots: 'hr', job: 'reaper', floor: 1, tint: '#b878f0', art: 'charm8', alter: { hex: { target: 'foes', power: .7 } }, text: 'カースバインドの対象が、敵全体に変わります（威力は70%）。' },
  bloodoath: { name: 'ブラッドオース', slots: 'br', job: 'reaper', floor: 4, tint: '#f0506a', art: 'mail4', alter: each(['bloodscythe', 'bloodtide', 'crimsonarc', 'lifereaver'], { hpcost: .5 }), text: 'ブラッドスラッシュ、ブラッドウェーブ、クリムゾンスラッシュ、ライフスティールで消費するHPが半分になります。' },
  waxingmoon: { name: 'フルムーン', slots: 'wa', job: 'reaper', floor: 6, tint: '#c8d8ff', art: 'scythe5', alter: { crescentcut: { repeat: 2, power: .7 } }, text: 'クレセントムーンが、続けて2回発動します（威力は70%）。' },
  soulcup: { name: 'ソウルカップ', slots: 'bh', job: 'reaper', floor: 8, tint: '#90e0d0', art: 'mail6', alter: { drainsoul: { power: 1.4, cost: .7 } }, text: 'ソウルドレインの威力が40%上がり、消費TPが30%減ります。' },
  headsman: { name: 'ギロチンマスター', slots: 'wa', job: 'reaper', floor: 11, tint: '#e0a0a0', art: 'scythe7', alter: { guillotine: { crit: 25, refund: .5 } }, text: 'ギロチンのクリティカル率が25%上がり、クリティカルが出ると、消費したTPの半分が戻ります。' },
  deathknell: { name: 'デスベル', slots: 'wr', job: 'reaper', floor: 16, tint: '#9a80d0', art: 'scythe8', alter: { requiem: { ail: { curse: .3 }, cost: .7 } }, text: 'レクイエムが、当たった敵を30%の確率で呪いにします。レクイエムの消費TPが30%減ります。' },
  netherking: { name: 'アンダーワールド', slots: 'hr', from: ['reaper'], job: 'reaper', floor: 17, tint: '#8a6ae0', art: 'helm7', grant: { undying: 1 }, alter: { undying: { turns: 1 } }, text: '覚えていなくても、イモータルを使えます。イモータルの効果が1ターン長くなります。' },
  dragonscythe: { name: 'ドラゴンリーパー', slots: 'wr', from: ['dragon'], job: 'reaper', floor: 25, tint: '#ffb83c', art: 'scythe10', grant: { execution: 1 }, alter: { execution: { target: 'foes', power: .7 } }, text: '覚えていなくても、デスブリンガーを使えます。デスブリンガーの対象が、敵全体に変わります（威力は70%）。' },
};
