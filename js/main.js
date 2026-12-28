// 起動、タイトル画面、描画の繰り返し
import { app, store } from './app.js';
import { h, plate, enter, scene, initKeys, mark, ask, fade, notice, close, open } from './ui.js';
import { loadImages, screen, img, W, H } from './gfx.js';
import { MATERIALS } from './data.js';
import { ATLAS } from './icon-map.js';
import * as S from './state.js';
import { town, help } from './town.js';
import { explore } from './explore.js';
import { initPad, pollPad } from './pad.js';
import { se, initSound } from './sound.js';

const stage = document.getElementById('stage');
/** 画素が均等になるよう、画面の実画素に対する整数倍で拡大する。小さな画面では、全体が収まる倍率とする */
function fit() {
  const d = devicePixelRatio || 1, m = Math.min(innerWidth * d / W, innerHeight * d / H), n = m >= 3 ? Math.floor(m) : m, w = n * W / d, k = w / 1280;
  stage.style.transform = `translate(${Math.round((innerWidth - w) / 2 * d) / d}px, ${Math.round((innerHeight - n * H / d) / 2 * d) / d}px) scale(${k})`;
  // アイコン1ドットの大きさ。画面の実画素の整数倍に丸め、ドットの大きさを揃える
  for (const z of [1, 2, 3, 4]) stage.style.setProperty(`--p${z}`, `${Math.max(1, Math.round(z * k * d)) / (k * d)}px`);
  stage.style.setProperty('--p2s', `${Math.max(1, Math.floor(2 * k * d)) / (k * d)}px`); // 縦の余裕が少ない場所で --p2 の代わりに使用する、切り捨ての値
  stage.style.setProperty('--aw', ATLAS[0]);
}

function title() {
  const old = S.load();
  app.draw = (x, t) => { x.drawImage(img.bg_town, 0, 0); x.fillStyle = 'rgba(8,24,20,.25)'; x.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const a = i * 97.3, u = (t / 9000 + i * .137) % 1; x.fillStyle = i % 3 ? '#e6ffd0' : '#fffbe0'; x.fillRect(Math.round((a * 7.1) % 320 + Math.sin(t / 900 + i) * 6), Math.round(180 - u * 170), 1, 1); } };
  const resume = () => { se('start'); app.g = S.load(); fade(() => (app.g.run ? explore() : town())); };
  const fresh = async () => { if (old && !(await ask('保存済みの進行状況を消去し、最初から始めます。よろしいですか？', 'はい', 'いいえ', null))) return; se('open'); S.wipeSave(); app.g = S.newGame(); intro(); };
  scene(h('div', { class: 'title' }, h('h1', { text: '樹海遺跡 XA' }),
    enter(h('div', { class: 'win list', style: 'left:440px;width:400px;top:372px;gap:10px;padding:18px' }, old && plate(old.run ? '探索を再開する' : '続きから始める', resume, { icon: 'm_load', c: '#d0963c', sub: `${old.day}日目　仲間${old.roster.length}人　${old.gold}G` }), plate('最初から始める', fresh, { icon: 'm_new', c: '#4fa060' }), plate('操作説明', help, { icon: 'm_help', c: '#6c7cb0' }))),
    !S.canSave() && h('p', { class: 'win', style: 'left:240px;right:240px;bottom:20px;text-align:center', text: 'この環境では、進行状況を保存できません。画面を閉じると、内容は失われます。' })));
}
function intro() {
  const auto = () => { se('start'); for (const [n, j] of [['アオイ', 'swordsman'], ['レン', 'guard'], ['ナギ', 'mage'], ['ソラ', 'healer']]) S.addChar(app.g, n, j, 0); store(); close(); fade(() => { town('guild'); notice([h('p', { text: '剣士、盾兵、術師、薬師の4人を登録しました。' }), h('p', { text: '出発の前に、メニューの「スキル」で、1人につき3つのスキルを習得できます。' })], { title: 'メンバーの編成' }); }); };
  const own = () => { se('start'); store(); close(); fade(() => { town('guild'); notice('ギルドの「冒険者の登録」で、仲間を登録してください。メンバーは4人まで編成できます。', { title: 'メンバーの編成' }); }); };
  open(h('div', { class: 'win', style: 'left:250px;width:780px;top:130px;gap:12px' }, h('h2', { text: '根方の町へようこそ' }), h('p', { text: '大樹の根元に、太古の遺跡へ続く樹海が見つかりました。あなたは冒険者たちを率いて、樹海の踏破を目指します。' }), h('p', { class: 'sub', text: '町で準備を整え、迷宮で素材と装備を集め、町へ持ち帰る。この繰り返しで、メンバーを強化します。' }), plate('推奨の4人で始める', auto, { icon: 'm_form', c: '#4c78c0', sub: '剣士、盾兵、術師、薬師の4人を、すぐに登録して編成します。' }), plate('自分で仲間を登録する', own, { icon: 'm_reg', c: '#d0963c', sub: 'ギルドで、名前、職業、外見を決めて登録します。' })), { back: () => close() });
}

async function boot() {
  fit(); addEventListener('resize', fit); initKeys(); initPad(); initSound();
  const g = screen(document.getElementById('view'));
  try { await loadImages((p) => { g.fillStyle = '#0a1a1c'; g.fillRect(0, 0, W, H); g.fillStyle = '#e9f3e6'; g.fillRect(100, 88, 120, 4); g.fillStyle = '#ff8468'; g.fillRect(101, 89, Math.round(118 * p), 2); }); } catch (e) { document.getElementById('ui').textContent = e.message; return; }
  app.view = g; app.names = { mats: Object.fromEntries(Object.entries(MATERIALS).map(([k, m]) => [k, m.name])) };
  app.go = { town, explore, title };
  if (location.hash === '#debug') globalThis.xa = { app, S, explore, town };
  title();
  const tick = (t) => { requestAnimationFrame(tick); pollPad(t); mark(); app.draw?.(g, t); mark(); }; requestAnimationFrame(tick);
}
boot();
