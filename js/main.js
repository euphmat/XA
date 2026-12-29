// 起動、タイトル画面、描画の繰り返し
import { app, store } from './app.js';
import { h, plate, enter, scene, initKeys, mark, ask, fade, notice, close, open } from './ui.js';
import { loadImages, screen, setHeight, W, H, H_MIN, H_MAX } from './gfx.js';
import { MATERIALS, FLOORS } from './data.js';
import { ATLAS } from './icon-map.js';
import * as S from './state.js';
import { drawTown } from './townscape.js';
import { town } from './town.js';
import { explore } from './explore.js';
import { battle } from './fight.js';
import { initPad, pollPad } from './pad.js';
import { se, initSound } from './sound.js';
import { bgm, initMusic, playing } from './music.js';

const stage = document.getElementById('stage');
/**
 * 画面の寸法を決める。幅は1280px、高さは窓の縦横比に応じて1280〜1600px とし、全体を拡大縮小する。横長の窓では、中央に表示する。
 * 画素が均等になるよう、画面の実画素に対する整数倍を優先する。余白が大きくなる場合は、高精細の画面に限り、端数の倍率も使用する
 */
function fit() {
  const d = devicePixelRatio || 1, m = Math.min(innerWidth * d / W, innerHeight * d / H_MIN), whole = Math.floor(m), n = m < 3 || (d >= 1.5 && whole / m < .97) ? Math.floor(m * W) / W : whole;
  const old = H, rows = Math.max(H_MIN, Math.min(H_MAX, Math.floor(innerHeight * d / n))), w = n * W / d, k = w / 1280; setHeight(rows);
  stage.style.height = `${rows * 4}px`; stage.style.setProperty('--sh', `${rows * 4}px`);
  stage.style.transform = `translate(${Math.round((innerWidth - w) / 2 * d) / d}px, ${Math.max(0, Math.round((innerHeight - n * rows / d) / 2 * d) / d)}px) scale(${k})`;
  // アイコンの1単位（2ドット）の大きさ。画面の実画素の偶数倍に丸め、ドットの大きさを揃える。揃えられない寸法では、滑らかに拡大縮小する（--i）
  const unit = (z, v) => { const n = Math.max(1, v); stage.style.setProperty(`--p${z}`, `${n / (k * d)}px`); stage.style.setProperty(`--i${z}`, n % 2 ? 'auto' : 'pixelated'); };
  for (const z of [1, 2, 3, 4]) { const v = z * k * d; unit(z, v < 1.6 ? Math.round(v) : Math.round(v / 2) * 2); }
  unit('2s', Math.floor(2 * k * d)); // 縦の余裕が少ない場所で --p2 の代わりに使用する、切り捨ての値
  // 文字は12×12ドットの書体のため、1ドットを画面の実画素の整数倍に丸める。--q は、丸めた後の大きさの、本来の大きさに対する比率。本来の大きさとの差が大きくなる寸法では、丸めずに表示する
  let crisp = true; for (const [i, t] of [36, 27, 24, 18, 16].entries()) { const u = 12 / (k * d), n = Math.max(1, Math.round(t / u)), ok = Math.abs(n * u / t - 1) <= .13; if (!ok) crisp = false; stage.style.setProperty(`--t${i + 1}`, `${ok ? n * u : t}px`); stage.style.setProperty(`--q${i + 1}`, ok ? n * u / t : 1); }
  stage.classList.toggle('crisp', crisp);
  stage.style.setProperty('--aw', ATLAS[0]);
  if (old !== H) { if (app.view) app.view = screen(document.getElementById('view')); dispatchEvent(new Event('stagechange')); }
}

function title() {
  bgm('title');
  const old = S.load();
  app.draw = (x, t) => { drawTown(x, t); const v = x.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(8,14,10,.5)'); v.addColorStop(.45, 'rgba(8,14,10,.12)'); v.addColorStop(1, 'rgba(6,9,7,.72)'); x.fillStyle = v; x.fillRect(0, 0, W, H); };
  const resume = () => { se('start'); app.g = S.load(); fade(() => { const done = app.g.run ? explore() : town(); news(); return done; }); };
  const fresh = async () => { if (old && !(await ask('保存済みの進行状況を消去し、最初から始めます。よろしいですか？', 'はい', 'いいえ', null))) return; se('open'); S.wipeSave(); app.g = S.newGame(); intro(); };
  scene(h('div', { class: 'title' }, h('h1', { text: '樹海遺跡 XA' }), h('div', { class: 'lead', text: '大樹の根に眠る、太古の迷宮へ' }),
    enter(h('div', { class: 'list', style: 'position:absolute;left:350px;width:580px;top:62%;gap:10px' }, old && plate(old.run ? '探索を再開する' : '続きから始める', resume, { icon: 'm_load', c: '#d0963c', sub: `${old.day}日目　仲間${old.roster.length}人　${old.gold}G　${old.run ? FLOORS[old.run.floor].name : `到達 地下${old.depth}階`}` }), plate('最初から始める', fresh, { icon: 'm_new', c: '#4fa060' }))),
    !S.canSave() && h('p', { class: 'win', style: 'left:200px;right:200px;bottom:30px;text-align:center', text: 'この環境では、進行状況を保存できません。画面を閉じると、内容は失われます。' })));
}
/** 以前の版の進行状況を引き継いだ際の、一度だけ表示する案内 */
function news() {
  const { news25: kind, news8, newsrear } = app.g.flags; if (!kind && !news8 && !newsrear) return; for (const k of ['news25', 'news8', 'newsrear']) delete app.g.flags[k]; store();
  if (newsrear) { setTimeout(() => notice([h('p', { text: '後衛スキル32種を、職業ごとに固有のきっかけで発動する内容に刷新しました。' }), h('p', { text: '習得済みの後衛スキルは一度外し、使ったスキルポイントを全て返還しています。初めから習得していた分も、スキルポイントとして加えています。' }), h('p', { class: 'gold', text: 'メニューの「スキル」で、新しい後衛スキルを習得してください。' })], { title: '後衛スキルの刷新', pic: 'm_skill' }), 500); return; }
  const spare = app.g.roster.length > S.party(app.g).length, seats = () => news8 && notice([h('p', { text: 'メンバーを、前衛4人と後衛4人の、合計8人まで編成できるようになりました。これまでのメンバーは、全員が前衛に入っています。' }), h('p', { text: '後衛の仲間は敵に狙われず、毎ターン、HPとTPが回復します。戦闘中は、前衛の仲間の番が来たときに、真後ろの後衛と自由に交代できます。' }), h('p', { text: '敵の弱点を突いてシールドを0にすると、敵がブレイクします。毎ターン蓄積されるBPを消費して、攻撃やスキルをブーストすることもできます。' }), h('p', { class: 'gold', text: spare ? '後衛の4つの枠が空いています。町のギルドの「メンバーの編成」で、待機中の仲間を配置してください。' : '後衛の4つの枠が空いています。町のギルドで冒険者を登録し、編成に加えてください。' })], { title: '前衛と後衛の編成', pic: 'm_form' });
  if (!kind) { setTimeout(seats, 500); return; }
  setTimeout(() => notice([h('p', { text: '樹海の階層が、5階から25階に増えました。エリアは5階ごとに変わり、各エリアの一番深い階に、エリアボスがいます。' }), h('p', { text: '以前の地下2階から地下5階までの地図は、地下6階、11階、16階、25階の記録として引き継いでいます。到達した階の番号、装備、素材、クエストの記録は変わりません。' }), kind === 2 && h('p', { class: 'gold', text: '階層の変更に伴い、探索の途中だったメンバーは町へ戻りました。戦利品は、すべて持ち帰っています。' })], { title: '樹海の拡張', pic: 'm_stairs' }).then(seats), 500);
}
function intro() {
  const auto = () => { se('start'); S.enroll(app.g); store(); close(); fade(() => { town('guild'); notice([h('p', { text: '8つの職業の冒険者を、1人ずつ登録しました。前衛は、ソードマン、ホプリタイ、ブレードダンサー、リーパーの4人、後衛は、アーチャー、ヒーラー、ウィザード、サモナーの4人です。' }), h('p', { text: '出発の前に、メニューの「スキル」で、1人につき3つのスキルを習得できます。後衛スキルを習得すると、後衛にいる間も、職業ごとのきっかけで自動的に戦闘を支援します。' }), h('p', { class: 'sub', text: '配置は、ギルドの「メンバーの編成」で、いつでも変更できます。' })], { title: 'メンバーの編成' }); }); };
  const own = () => { se('start'); store(); close(); fade(() => { town('guild'); notice('ギルドの「冒険者の登録」で、仲間を登録してください。メンバーは、前衛4人と後衛4人の、合計8人まで編成できます。', { title: 'メンバーの編成' }); }); };
  open(h('div', { class: 'win', style: 'left:230px;width:820px;top:60%;translate:0 -50%;gap:14px' }, h('h2', { class: 'cap', text: 'ルートタウンへようこそ' }), h('p', { text: '大樹の根元に、太古の遺跡へ続く樹海が見つかりました。あなたは冒険者たちを率いて、樹海の一番奥を目指します。' }), h('p', { class: 'sub', text: '町で準備を整え、迷宮で素材と装備を集め、町へ持ち帰る。この繰り返しで、メンバーを強化します。' }), plate('おすすめの8人で始める', auto, { icon: 'm_form', c: '#4c78c0', sub: '8つの職業を1人ずつ、すぐに登録して編成します。' }), plate('自分で仲間を登録する', own, { icon: 'm_reg', c: '#d0963c', sub: 'ギルドで、名前、職業、外見を決めて登録します。' })), { back: () => close() });
}

async function boot() {
  fit(); addEventListener('resize', fit); initKeys(); initPad(); initSound(); initMusic();
  app.view = screen(document.getElementById('view')); const word = Promise.all([document.fonts.load('24px MaruMinyaM', '弱点'), document.fonts.load('16px DotGothic16', '弱点')]); // 戦闘中の文字の遅れを防ぐ
  try { await loadImages((p) => { const g = app.view, y = H / 2; g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H); g.fillStyle = '#6d5529'; g.fillRect(100, y, 120, 1); g.fillStyle = '#fbe7b4'; g.fillRect(100, y, Math.round(120 * p), 1); }); await word.catch(() => {}); } catch (e) { document.getElementById('ui').textContent = e.message; return; }
  app.names = { mats: Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.name])) };
  app.go = { town, explore, title };
  if (location.hash === '#debug') globalThis.xa = { app, S, explore, town, battle, playing };
  title();
  const tick = (t) => { requestAnimationFrame(tick); pollPad(t); mark(); app.draw?.(app.view, t); mark(); }; requestAnimationFrame(tick);
}
boot();
