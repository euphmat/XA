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
    enter(h('div', { class: 'list', style: 'position:absolute;left:400px;width:480px;top:62%;gap:12px' }, old && plate(old.run ? '探索を再開する' : '続きから始める', resume, { icon: 'm_load', c: '#d0963c', sub: `${old.day}日目　仲間${old.roster.length}人　${old.gold}G　${old.run ? FLOORS[old.run.floor].name : `到達 地下${old.depth}階`}` }), plate('最初から始める', fresh, { icon: 'm_new', c: '#4fa060' }))),
    !S.canSave() && h('p', { class: 'win', style: 'left:200px;right:200px;bottom:30px;text-align:center', text: 'この環境では、進行状況を保存できません。画面を閉じると、内容は失われます。' })));
}
/** 以前の版の進行状況を引き継いだ際の、一度だけ表示する案内 */
function news() {
  const kind = app.g.flags.news25; if (!kind) return; delete app.g.flags.news25; store();
  setTimeout(() => notice([h('p', { text: '樹海の階層が、5階から25階に増えました。領域は5階ごとに変わり、各領域の最も深い階に、領域の主がいます。' }), h('p', { text: '以前の地下2階から地下5階までの地図は、地下6階、11階、16階、25階の記録として引き継いでいます。到達した階の番号、装備、素材、依頼の記録は変わりません。' }), kind === 2 && h('p', { class: 'gold', text: '階層の変更に伴い、探索の途中だったメンバーは町へ戻りました。獲得品は、すべて保持しています。' })], { title: '樹海の拡張', pic: 'm_stairs' }), 500);
}
function intro() {
  const auto = () => { se('start'); for (const [n, j] of [['アオイ', 'swordsman'], ['レン', 'guard'], ['ナギ', 'mage'], ['ソラ', 'healer']]) S.addChar(app.g, n, j, 0); store(); close(); fade(() => { town('guild'); notice([h('p', { text: '剣士、盾兵、術師、薬師の4人を登録しました。' }), h('p', { text: '出発の前に、メニューの「スキル」で、1人につき3つのスキルを習得できます。' })], { title: 'メンバーの編成' }); }); };
  const own = () => { se('start'); store(); close(); fade(() => { town('guild'); notice('ギルドの「冒険者の登録」で、仲間を登録してください。メンバーは4人まで編成できます。', { title: 'メンバーの編成' }); }); };
  open(h('div', { class: 'win', style: 'left:230px;width:820px;top:60%;translate:0 -50%;gap:14px' }, h('h2', { class: 'cap', text: '根方の町へようこそ' }), h('p', { text: '大樹の根元に、太古の遺跡へ続く樹海が見つかりました。あなたは冒険者たちを率いて、樹海の踏破を目指します。' }), h('p', { class: 'sub', text: '町で準備を整え、迷宮で素材と装備を集め、町へ持ち帰る。この繰り返しで、メンバーを強化します。' }), plate('推奨の4人で始める', auto, { icon: 'm_form', c: '#4c78c0', sub: '剣士、盾兵、術師、薬師の4人を、すぐに登録して編成します。' }), plate('自分で仲間を登録する', own, { icon: 'm_reg', c: '#d0963c', sub: 'ギルドで、名前、職業、外見を決めて登録します。' })), { back: () => close() });
}

async function boot() {
  fit(); addEventListener('resize', fit); initKeys(); initPad(); initSound(); initMusic();
  app.view = screen(document.getElementById('view')); const word = document.fonts.load('16px DotGothic16', '弱点'); // 戦闘中の文字の遅れを防ぐ
  try { await loadImages((p) => { const g = app.view, y = H / 2; g.fillStyle = '#0b100d'; g.fillRect(0, 0, W, H); g.fillStyle = '#6d5529'; g.fillRect(100, y, 120, 1); g.fillStyle = '#fbe7b4'; g.fillRect(100, y, Math.round(120 * p), 1); }); await word.catch(() => {}); } catch (e) { document.getElementById('ui').textContent = e.message; return; }
  app.names = { mats: Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.name])) };
  app.go = { town, explore, title };
  if (location.hash === '#debug') globalThis.xa = { app, S, explore, town, battle, playing };
  title();
  const tick = (t) => { requestAnimationFrame(tick); pollPad(t); mark(); app.draw?.(app.view, t); mark(); }; requestAnimationFrame(tick);
}
boot();
