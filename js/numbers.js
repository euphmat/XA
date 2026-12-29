// 戦闘中に表示する数字と短い文字。字形、色、種類ごとの動き、重ならない配置を、このファイルで決める。
// 数字は、塗りの色と左のアイコンで属性を、縁の色、大きさ、動きで種類（弱点、会心、耐性、受けたダメージ、回復など）を表す。
import { clamp, mix, quarter, ease, glow, picture, drawPic, TINTS } from './effects.js';
import { MAP } from './icon-map.js';

/**
 * 短い文字の書体。先頭から順に、読み込み済みの書体を使用する。画面全体の書体を変更する場合は、この一覧に追加する。
 * cell は全角1文字の点の数、high は行の点の数、base は基線の位置、size は1点の大きさ（基準の画素数。札、通常、2文字以下、強調の順）
 */
const FACES = [{ name: /maru\s*minya/i, cell: 12, high: 13, base: 11, size: [.5, .5, .75, 1] }, { name: /dotgothic/i, cell: 16, high: 18, base: 15, size: [.5, .5, .5, .75] }];
let FACE = { ...FACES[1], family: 'DotGothic16' };
/** 数字の字形。太い丸みのある線で、1点は0.5画素。1行を16進数3桁で表し、0〜9と「+」の順に並べる。size は、点の幅と高さ */
const SHAPES = {
  M: { w: 12, h: 18, rows: '1f87fe7fef9ff0ff0ff0ff0ff0ff0ff0ff0ff0ff0ff9f7fe7fe1f8 0700f03f07f07f07f00f00f00f00f00f00f00f00f00f07fe7fe7fe 1f87fe7fef9ff0ff0f60f01f03e07e0fc1f83f07e0fc00fe0fe0fe 1f87fe7fef9ff0f60f01f0fe0fc0fe01f00f60ff0ff9f7fe7fe1f8 03c07c07c0fc0fc1fc1fc3bc3bc73c73c0fe0fe0fe03c03c03c03c 7fe7fe7fe780780f00f70ffcffefbfe0f00f60ff0ff9f7fe7fe1f8 03c0fc1f83e07c0780f70ffcffefbff0ff0ff0ff0ff9f7fe7fe1f8 0fe0fe0fef0ff1f61e03e03c07c0780780f80f00f00f00f00f00f0 1f87fe7fef9ff0ff0ff9f7fe3fc7fef9ff0ff0ff0ff9f7fe7fe1f8 1f87fe7fef9ff0ff0ff0ff0ffdf7ff3ff0ff01e03e07c1f83f03c0 0000000000000000f00f00f07fe7fe7fe0f00f00f0000000000000' },
  S: { w: 9, h: 13, rows: '07c0fe1ef1c71c71c71c71c71c71c71ef0fe07c 0180780f80f80380380380380380380380fe0fe 07c0fe1ef1c708700e01e03c0780f01e01ff1ff 07c0fe1cf08700e03e03c03e00f0871cf0fe07c 00e01e01e03e03e06e06e0ce1ff1ff00e00e00e 1fe1fe1c01c01d81fc1fe1cf0070871cf0fe07c 01c07c0f00e01c01d81fc1fe1ef1c71ef0fe07c 1ff1ff1c71ce08e01c01c038038038038038038 07c0fe1ef1c71ef0fe0fe1ef1c71c71ef0fe07c 07c0fe1ef1c71c71ef0ff07f03700e01e07c070 0000000000380380ff0ff038038000000000000' },
};
for (const f of Object.values(SHAPES)) f.rows = f.rows.split(' ').map((s) => s.match(/.../g).map((v) => parseInt(v, 16)));
const DOT = .5, DARK = '#0b0912';
/** 種類ごとの色。[明, 主, 暗]。弱点=赤、耐性=青、会心=黄 */
export const INK = { normal: ['#ffffff', '#f4f8f2', '#c3d2d0'], weak: ['#ffe2cc', '#ff7a4a', '#e8361c'], resist: ['#dfeaff', '#8fb0e4', '#4c6cac'], crit: ['#fffde0', '#ffe45a', '#ffb41e'], heal: ['#f4ffe0', '#a4f58c', '#3cc060'], tp: ['#f0ffff', '#8ce4ff', '#38a0f0'], poison: ['#f6dcff', '#cf80f4', '#9440cc'], volt: ['#fffbd0', '#ffe04a', '#e09a20'], burn: ['#ffe8b0', '#ff9a3c', '#e2502c'], freeze: ['#ffffff', '#9ce0ff', '#4c98e0'], bleed: ['#ffd0c8', '#ff5a5a', '#c01830'], wet: ['#e8f8ff', '#6cb8ff', '#2c6cd8'], blind: ['#e0d0f8', '#9880c8', '#58448c'], curse: ['#ffd8ff', '#e060e0', '#9020a0'], up: ['#ffffff', '#ffe08a', '#f0a83c'], down: ['#e8d8ff', '#a890e8', '#6c50b8'] };
/** 属性ごとのダメージの色。[明, 主, 暗, 縁]。明暗の差が大きく、どの背景でも読み取れる色とする。none は、属性のない攻撃 */
export const HUE = {
  cut: ['#ffffff', '#c4fff0', '#3cccaa', '#0e5a52'], stab: ['#ffffff', '#dbe6ff', '#86a2e4', '#30457c'], bash: ['#ffffff', '#ffeab0', '#eaa634', '#7a4410'], fire: ['#fff6c0', '#ffa63c', '#f0401c', '#7c1410'],
  ice: ['#ffffff', '#ccf4ff', '#54bcf4', '#1c5298'], volt: ['#ffffff', '#fff38c', '#ffc81e', '#6432b4'], water: ['#f0fbff', '#8cccff', '#2c78f0', '#10307c'], wind: ['#ffffff', '#d4ffbc', '#62d450', '#17613a'],
  earth: ['#fff2d8', '#e4b678', '#a86a34', '#4a2a14'], light: ['#ffffff', '#fffde0', '#ffe878', '#a06c10'], dark: ['#fbe6ff', '#cc84f8', '#7c30cc', '#2c0c54'], none: ['#ffffff', '#eef2f0', '#aab8b8', '#38424c'],
};

/* ---- 絵の作成。文字と色の組み合わせごとに、1回だけ作成する ---- */
const made = {}, parts = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16));
const blend = (a, b, t) => { const p = parts(a), q = parts(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const sheet = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
/** 点ごとの色（at(i, j)。色がない場合は null）を、横に続く同じ色をまとめて塗る */
function fill(x, w, h, at) { for (let j = 0; j < h; j++) for (let i = 0, k; i < w; i = k) { const c = at(i, j); for (k = i + 1; k < w && at(k, j) === c; k++); if (c) { x.fillStyle = c; x.fillRect(i, j, k - i, 1); } } }
/**
 * 点の配置（on）から、縁（back）と塗り（face）の絵を作成する。隣の文字の縁が塗りに重ならないように、2枚に分ける。
 * tone は上から下への3色、lines は内側から順に [幅, 色]。上の辺を明るく、下の辺を暗くして、厚みを付ける
 */
function ink(w, h, on, tone, lines) {
  const m = lines.reduce((a, [n]) => a + n, 0), W = w + m * 2, H = h + m * 2 + 1, map = Array(W * H).fill(null), cells = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (on(i, j)) cells.push([i + m, j + m]);
  let r = m; for (const [n, k] of [...lines].reverse()) { const low = r === m ? 1 : 0; for (const [i, j] of cells) for (let b = -r; b <= r + low; b++) for (let a = -r; a <= r; a++) if (a * a + (b > 0 ? b - low : b) ** 2 <= r * r + r * .6) map[(j + b) * W + i + a] = k; r -= n; }
  const color = (j) => { const u = Math.round(clamp((j + .5) / h) * 6) / 6; return u < .5 ? blend(tone[0], tone[1], u * 2) : blend(tone[1], tone[2], u * 2 - 1); };
  return { m, back: sheet(W, H, (x) => fill(x, W, H, (i, j) => map[j * W + i])), face: sheet(w, h, (x) => fill(x, w, h, (i, j) => (!on(i, j) ? null : j && on(i, j - 1) ? j < h - 1 && on(i, j + 1) ? color(j) : blend(color(j), lines[0][1], .3) : blend(color(j), '#ffffff', .6)))) };
}
/** 数字の配色。縁は、属性の暗い色、種類の色（弱点=オレンジ、会心=金、受けたダメージ=赤）、黒の順に重ねる */
function skin(kind, elem, rim, got) {
  const tone = HUE[elem] || INK[kind] || INK.normal, deep = tone[3] || blend(tone[2], DARK, .66); if (kind === 'resist') { const dull = tone.slice(0, 3).map((k) => blend(k, '#7c8898', .5)); return [dull, [[1, blend(deep, '#2a3038', .5)], [1, DARK]]]; }
  const ring = [...(kind === 'crit' ? [[1, '#ffcf3a']] : []), ...(kind === 'weak' || rim === 'weak' ? [[1, '#ff5a1c']] : []), ...(rim === 'resist' ? [[1, '#6c94dc']] : []), ...(got ? [[1, '#e02c40']] : [])]; return [tone, [[ring.length ? 1 : 2, deep], ...ring, [1, DARK]]];
}
/** 数字1文字。[通常の絵, 光った瞬間の絵] */
function figure(n, size, kind, elem, rim, got) {
  return (made[`${n}|${size}|${kind}|${elem}|${rim}|${got}`] ||= (() => { const { w, h, rows } = SHAPES[size], on = (i, j) => rows[n][j] >> (w - 1 - i) & 1, [tone, lines] = skin(kind, elem, rim, got); return [ink(w, h, on, tone, lines), ink(w, h, on, ['#ffffff', '#ffffff', '#ffffff'], [[lines[0][0], tone[1]], ...lines.slice(1)])]; })());
}
/** 盾の残りなど、画面に固定して表示する数字1文字。1点は0.5画素 */
export const digit = (n, tone) => (made[`d${n}${tone}`] ||= (() => { const { back, face, m } = figure(n, 'M', tone, null, null, false)[0]; return sheet(back.width, back.height, (x) => { x.drawImage(back, 0, 0); x.drawImage(face, m, m); }); })());

/** 能力の上昇と低下の矢印（13×13）。上昇は能力ごとの色、低下は紫とする。1点は0.5画素 */
const arrow = (name) => (made[`a${name}`] ||= (() => { const [way, key] = name.split('_'), N = 13, tint = TINTS[key], on = (i, j) => { const q = way === 'up' ? j : N - 1 - j, d = Math.abs(i - 6); return q < 7 ? d <= q : d <= 2; }, tone = way === 'up' ? [blend(tint, '#ffffff', .75), tint, blend(tint, DARK, .25)] : INK.down, { back, face, m } = ink(N, N, on, tone, [[1, blend(tone[2], DARK, .6)], [1, DARK]]); return sheet(back.width, back.height, (x) => { x.drawImage(back, 0, 0); x.drawImage(face, m, m); }); })());

let cells = {}; const ready = () => document.fonts.check(`${FACE.cell}px ${FACE.family}`), keep = (key, make) => made[key] || (ready() ? (made[key] = make()) : make()); // 書体の読み込みが終わるまでは、作成した絵を残さない
/** 文字を点の配置に変換する。8倍の大きさで描き、点の中心が最もよく揃う位置で読み取る */
function dots(ch) {
  if (cells[ch]) return cells[ch]; const N = 8, { cell, high, base, family } = FACE, c = document.createElement('canvas'); c.width = cell * N + N; c.height = high * N + N; const x = c.getContext('2d', { willReadFrequently: true }); x.font = `${cell * N}px ${family}, DotGothic16, sans-serif`; x.fillText(ch, N / 2, base * N);
  const d = x.getImageData(0, 0, c.width, c.height).data, at = (i, j) => d[(j * c.width + i) * 4 + 3] / 255; let best = null;
  for (let oy = 0; oy < N; oy++) for (let ox = 0; ox < N; ox++) { let clear = 0; const m = []; for (let j = 0; j < high; j++) for (let i = 0; i < cell; i++) { const X = ox + i * N, Y = oy + j * N, v = (at(X + 2, Y + 2) + at(X + 5, Y + 2) + at(X + 2, Y + 5) + at(X + 5, Y + 5)) / 4; clear += Math.abs(v - .5); m.push(v > .5); } if (!best || clear > best.clear) best = { clear, m }; }
  if (ready()) cells[ch] = best.m; return best.m;
}
/** 文字列の点の配置。半角の文字は、幅を半分にして詰める。前後の空白の列は取り除く */
function lay(text) {
  const { cell, high } = FACE, cols = [...text].flatMap((ch) => { const m = ch === ' ' ? null : dots(ch), n = /[ -~]/.test(ch) ? cell / 2 : cell; return Array.from({ length: n + 1 }, (_, i) => (m && i < n ? [m, i] : null)); }), full = (c) => c && Array.from({ length: high }, (_, j) => c[0][j * cell + c[1]]).some(Boolean);
  while (cols.length > 1 && !full(cols[0])) cols.shift(); while (cols.length > 1 && !full(cols.at(-1))) cols.pop(); return { w: cols.length, h: high, on: (i, j) => j >= 0 && j < high && cols[i]?.[0][j * cell + cols[i][1]] };
}
/** 使用する書体を決める。変わった場合は、作成済みの文字の絵を作り直す */
function choose() {
  const fonts = document.fonts[Symbol.iterator] ? [...document.fonts] : [], found = FACES.map((f) => [f, fonts.find((d) => f.name.test(d.family) && d.status === 'loaded')]).find(([, d]) => d); if (!found) return;
  const family = found[1].family.replace(/["']/g, ''); if (family === FACE.family) return; FACE = { ...found[0], family }; cells = {}; for (const k in made) if (/^[wt]/.test(k)) delete made[k];
}
/** 書体を決め、戦闘中の遅れを防ぐため、使用する文字を先に点の配置へ変換する */
export function prime(texts) { choose(); for (const ch of new Set(texts.join(''))) if (ch !== ' ') dots(ch); }
/** 縁の付いた文字。loud の場合は、線を太くして（漢字を含む場合を除く）、金の縁を加える */
const word = (text, tone, loud) => keep(`w${text}|${tone}|${loud}`, () => {
  const { w, h, on } = lay(text), T = INK[tone], deep = blend(T[2], DARK, .76), b = loud && !/[\u3400-\u9fff]/.test(text) ? 1 : 0, bold = (i, j) => on(i, j) || on(i - 1, j) || on(i, j - 1) || on(i - 1, j - 1);
  const { back, face, m } = ink(w + b, h + b, b ? bold : on, loud ? ['#ffffff', T[0], T[1]] : ['#ffffff', T[0], blend(T[0], T[1], .7)], loud ? [[1, deep], [1, T[2]], [1, DARK]] : [[2, deep], [1, DARK]]); return sheet(back.width, back.height, (x) => { x.drawImage(back, 0, 0); x.drawImage(face, m, m); });
});
/** 弱点、会心などの札。角を落とした枠に、文字を収める */
const tag = (text, tone) => keep(`t${text}|${tone}`, () => { const { w, h, on } = lay(text), T = INK[tone], X = 3, Y = 2, W = w + X * 2, H = h + Y * 2, base = [blend(T[2], DARK, .5), blend(T[2], DARK, .78)]; return sheet(W + 2, H + 2, (x) => fill(x, W + 2, H + 2, (i, j) => { const e = Math.min(i, j, W + 1 - i, H + 1 - j), cut = Math.min(i, W + 1 - i) + Math.min(j, H + 1 - j); return cut < 2 ? null : e === 0 || cut === 2 ? DARK : e === 1 || cut === 3 ? T[1] : on(i - X - 1, j - Y - 1) ? T[0] : on(i - X - 1, j - Y - 2) ? DARK : base[j > H / 2 ? 1 : 0]; })); });

/* ---- 種類ごとの動き ---- */
/** 表示の長さ（ミリ秒）と、消える際の長さ */
export const LIFE = 880, LEAVE = 170;
const HIT = new Set(['normal', 'weak', 'resist', 'crit']), bump = (t) => (t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0);
/**
 * i 番目の文字の状態。s は、表示からの経過時間（ミリ秒）。戻り値は、位置のずれ x、y、倍率 k、文字の間隔の倍率 span、濃さ a、光の強さ hot。
 *   normal 跳ね上がって弾む　weak 大きく弾む　crit 拡大した状態から叩き付け、光が走る　resist 弾まずに沈む　got 上から落ちて弾む（受けたダメージ）
 *   heal、tp 柔らかく浮かぶ　dot 揺らめきながら昇る（状態異常）　word 下から現れる　slam 叩き付けて震える（ブレイクなど）
 */
export function motion(kind, s, i, quiet = false) {
  const o = { x: 0, y: 0, k: 1, span: 1, a: 1, hot: 0 }; if (quiet) return { ...o, y: mix(2, 0, ease.out(clamp(s / 120))), a: clamp(s / 80) };
  const late = { normal: 20, weak: 20, resist: 10, got: 16, heal: 32, tp: 32, dot: 16 }[kind] || 0, d = s - i * late, u = (ms, from = 0) => clamp((d - from) / ms); if (d < 0) return { ...o, a: 0 };
  if (kind === 'normal' || kind === 'weak') { const big = kind === 'weak'; o.k = mix(big ? 2.1 : 1.6, 1, ease.back(u(150))); o.y = -bump(d / 240) * (big ? 11 : 8) - bump((d - 240) / 130) * 3; o.hot = 1 - u(big ? 150 : 90); }
  else if (kind === 'crit' || kind === 'slam') { o.k = o.span = d < 95 ? mix(2.1, .88, ease.in(u(95))) : mix(.88, 1, ease.out(u(100, 95))); o.a = clamp(.25 + d / 60); o.x = Math.sin(d * .9 + i * 2.1) * 1.5 * (1 - u(170, 95)) * (d > 95 ? 1 : 0); o.hot = d < 220 ? 1 - u(120, 95) : bump((d - 330 - i * 42) / 130) * .9; }
  else if (kind === 'resist') { o.k = mix(1.2, 1, ease.out(u(90))); o.y = mix(-3, 1.5, ease.out(u(220))); }
  else if (kind === 'got') { o.k = mix(1.45, 1, ease.out(u(120))); o.y = d < 110 ? mix(-14, 0, ease.in(u(110))) : -bump((d - 110) / 130) * 3.5; o.x = d > 110 ? Math.sin(d * .8 + i) * (1 - u(140, 110)) : 0; o.hot = 1 - u(110, 60); }
  else if (kind === 'heal' || kind === 'tp') { o.k = mix(.5, 1, ease.back(u(220))); o.y = mix(7, 0, ease.out3(u(320))) - bump(d / 300) * 2.5 - s * .0035; o.a = u(90); o.hot = .8 * (1 - u(200)); }
  else if (kind === 'dot') { o.k = mix(1.35, 1, ease.out(u(130))); o.x = Math.sin(s / 85 + i * 1.1) * .8 * (1 - clamp(s / 800)); o.y = mix(4, -3, ease.out(u(460))); o.a = u(70); }
  else { o.y = mix(6, 0, ease.back(u(180))); o.a = u(70); } return o;
}

/* ---- 配置と描画 ---- */
/**
 * 数字の一覧を扱う。S は舞台、wide は舞台の幅。S.nums に、表示中の数字と文字を保持する。
 * push の lead は左に置くアイコンの名称（属性、状態異常、icon-map.js、強化と弱体の印）、got は受けたダメージ、floor は表示できる最も高い位置
 */
export function makeNumbers(S, wide) {
  S.nums = [];
  /** 新しい数字を対象のすぐ上に置き、重なる古い数字を上へ押し上げる。別の対象の数字は、持ち主が分からなくなるほど離さない（最大12画素）。舞台の上端を超える数字は、早めに消す */
  function settle(n) {
    const placed = [n], over = (m, p, gap) => Math.abs(m.x - p.x) < (m.w + p.w) / 2 - gap && m.y + m.low > p.y - p.up && m.y - m.up < p.y + p.low, above = (m, l) => Math.min(...l.map((p) => p.y - p.up)) - m.low - .25;
    for (const m of S.nums.filter((m) => !m.still && m.end - S.R > 90).sort((a, b) => b.y - a.y)) {
      for (let i = 0; i < 9; i++) { const own = placed.filter((p) => p.u === m.u && over(m, p, 0)); if (own.length) { m.y = above(m, own); continue; } const rest = placed.filter((p) => p.u !== m.u && over(m, p, 4)); if (!rest.length) break; const y = above(m, rest); if (m.gave + m.y - y > 12) break; m.gave += m.y - y; m.y = y; }
      if (m.y - m.up < S.top + 2) m.end = Math.min(m.end, S.R + 90); else placed.push(m);
    }
  }
  function push(u, val, { x, y, floor, kind, tone, rim = null, elem = null, lead = null, labels = [], big = false, got = false, still = false }) {
    const n = { t: S.R, end: S.R + LIFE, u, x, kind: got && kind !== 'resist' ? 'got' : kind, lead, tone, hop: 1, tags: [], pop: S.R, gave: 0 }, older = S.nums.filter((m) => m.u === u && !m.still && m.end - S.R > 90), last = older.at(-1);
    if (typeof val === 'number') {
      const list = [...(kind === 'heal' || kind === 'tp' ? [10] : []), ...[...String(val)].map(Number)], size = kind === 'resist' || kind === 'dot' ? 'S' : 'M', k = big && list.length < 7 ? 1.5 : 1, { w, h } = SHAPES[size];
      Object.assign(n, { k, w0: w, h0: h, step: (w + 2) * DOT, figs: list.map((v) => figure(v, size, tone, elem, rim, got)), box: size === 'S' || u.side === 'a' ? 9 : 12, slim: list[0] === 10 ? 2 : 0, tone: HUE[elem] || INK[tone] }); n.w = (list.length * n.step - n.slim + (lead ? n.box + .5 : 0)) * k; n.up = n.low = (h * DOT / 2 + 1.5) * k;
    } else { const loud = kind === 'slam', c = word(val, tone, loud), z = FACE.size[loud ? 3 : val.length < 3 ? 2 : 1]; Object.assign(n, { k: 1, text: c, z, box: loud ? 18 : 12, tone: INK[tone] }); n.w = c.width * z + (lead ? n.box : 0); n.up = n.low = c.height * z / 2 - .5; }
    n.sign = labels.map(([t]) => t).join(); n.tags = labels.map(([t, k]) => tag(t, k)); if (n.tags.length) { n.up += n.tags[0].height * FACE.size[0] - 1.5; n.w = Math.max(n.w, n.tags.reduce((a, c) => a + c.width * FACE.size[0], 0)); }
    const side = n.w / 2 + 2; n.x = clamp(x, side, Math.max(side, wide - side)); n.y = n.at = Math.max(floor, y);
    if (still) n.still = true; else { // 続けて命中した場合は、札を最新の数字だけに付け、古い数字を順に早めに消す
      if (last) { n.hop = .45; if (last.sign && last.sign === n.sign) n.pop = last.pop; } for (const m of older) if (m.tags.length) { m.up = m.low; m.tags = []; } older.slice(0, -2).forEach((m) => { m.end = Math.min(m.end, S.R + 260); }); settle(n);
    }
    S.nums.push(n);
  }
  const put = (g, c, x, y, z) => g.drawImage(c, quarter(x - c.width * z / 2), quarter(y - c.height * z / 2), c.width * z, c.height * z);
  /** 左に置くアイコン */
  function badge(g, n, x, y, k) { const [way, key] = n.lead.split('_'); if (/^(up|down)$/.test(way)) { if (TINTS[key]) put(g, arrow(n.lead), x, y, n.box / 12 * DOT * k); else drawPic(g, n.lead, x, y, 0, k * 1.25); return; } if (n.lead === 'none') { const c = tag('無', 'normal'), z = n.box / 12 * .5 * k; put(g, c, x, y, z); return; } const c = picture(MAP[`s_${n.lead}`] ? `s_${n.lead}` : n.lead, n.box / 6); put(g, c, x, y, .25 * k); }
  /** 十字に光る粒 */
  function gleam(g, x, y, r, color) { if (r < .3) return; g.fillStyle = color; g.fillRect(quarter(x - r), quarter(y - .25), quarter(r * 2), .5); g.fillRect(quarter(x - .25), quarter(y - r), .5, quarter(r * 2)); if (r > 1.5) { g.fillStyle = '#ffffff'; g.fillRect(quarter(x - .5), quarter(y - .5), 1, 1); } }
  function one(g, n) {
    const s = S.R - n.t, e = 1 - clamp((n.end - S.R) / LEAVE), quiet = S.quiet, rise = quiet ? 0 : -5 * ease.in(e), fade = 1 - e, K = n.k * (n.kind === 'crit' && !quiet ? 1 + e * .15 : 1), at = (i) => { const q = motion(n.kind, s, i, quiet); if (q.y < 0) q.y *= n.hop; return q; }, left = n.x - (n.figs ? n.figs.length * n.step - n.slim + (n.lead ? n.box + .5 : 0) : n.text.width * n.z + (n.lead ? n.box : 0)) * n.k / 2, ox = (x, q) => n.x + (x - n.x) * q.span + q.x, y = n.at + rise;
    if (!quiet && s < 260 && n.kind !== 'resist') glow(g, n.x, n.at, 8 + n.w * .55, n.tone[2], .55 * (1 - s / 260));
    if (n.lead) { const q = at(0), x = ox(left + n.box * n.k / 2, q); g.globalAlpha = q.a * fade; if (HUE[n.lead] && n.lead !== 'none') glow(g, x, y + q.y, n.box * .85 * n.k, n.tone[2], .5); badge(g, n, x, y + q.y, K * q.k); }
    const from = left + (n.lead ? n.box + (n.figs ? .5 : 0) : 0) * n.k;
    if (n.figs) {
      const l = n.figs.map((c, i) => { const q = at(i + (n.lead ? 1 : 0)); return { c, q, x: ox(from + ((i + .5) * n.step - n.slim * (i ? 1 : .5)) * n.k, q), y: y + q.y, z: DOT * K * q.k }; });
      for (const { c, q, x, y: Y, z } of l) { g.globalAlpha = q.a * fade; put(g, c[q.hot > .5 ? 1 : 0].back, x, Y + z / 2, z); } for (const { c, q, x, y: Y, z } of l) { g.globalAlpha = q.a * fade; put(g, c[0].face, x, Y, z); if (q.hot > .02) { g.globalAlpha *= clamp(q.hot); put(g, c[1].face, x, Y, z); } }
    } else { const q = at(0), z = n.z * q.k; g.globalAlpha = q.a * fade; put(g, n.text, ox(from + n.text.width * n.z / 2, q), y + q.y, z); }
    if (n.tags.length) { const z = FACE.size[0], q = clamp((S.R - n.pop - 70) / 120), w = n.tags.reduce((a, c) => a + c.width * z, 0), mid = at(n.figs ? n.figs.length >> 1 : 0); let x = n.x - w / 2; g.globalAlpha = q * fade; const Y = y + Math.min(0, mid.y) - (n.figs ? n.h0 * DOT / 2 * n.k + 1 : n.text.height * n.z / 2) - n.tags[0].height * z / 2 + (quiet ? 0 : mix(4, 0, ease.back(q))); for (const c of n.tags) { put(g, c, x + c.width * z / 2, Y, z); x += c.width * z; } }
    if (!quiet && (n.kind === 'crit' || n.kind === 'heal' || n.kind === 'tp')) for (let i = 0; i < 4; i++) { const p = (s - 140 - i * 90) / 300; if (p > 0 && p < 1) { g.globalAlpha = fade; gleam(g, n.x + [-.52, .5, -.2, .3][i] * n.w, n.at + [-.5, .3, .62, -.62][i] * n.low * 1.3 - (n.kind === 'crit' ? 0 : p * 7), bump(p) * (n.kind === 'crit' ? 4 : 2.5), n.tone[1]); } }
    g.globalAlpha = 1;
  }
  let then = 0; return { push, draw(g) { const near = 1 - Math.exp((then - S.R) / 30); then = S.R; S.nums = S.nums.filter((n) => S.R < n.end); for (const n of S.nums) { n.at += (n.y - n.at) * near; one(g, n); } } };
}
/** 数字の種類。文字の場合は word または slam */
export const kindOf = (val, tone, big) => (typeof val === 'string' ? (big ? 'slam' : 'word') : HIT.has(tone) || tone === 'heal' || tone === 'tp' ? tone : 'dot');
