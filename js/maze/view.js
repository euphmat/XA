// 迷宮の立体表示（WebGL2）。見えるマスを求め、部品を並べて描画する
import { img, W, DOT, lowOf, foeBox } from '../gfx.js';
import { DIRS, FLOW, LEDGE, cellAt, isWall, isLit, isTaken, foePos, spot, wardenAt, watched, isOpen } from '../dungeon.js';
import { ENEMIES, FLOORS } from '../data.js';
import { floorState } from '../state.js';
import { STRIDE, rgb, random } from './mesh.js';
import * as SH from './shaders.js';
import { areaSet, moodOf } from './areas.js';
import { shadow, stare as gaze, PADS } from './things.js';

const PLANE = .8, PROJ = W / 2 / PLANE, BACK = .32, EYE = .5, REACH = 13;
let SS = 2;
let gl = null, cv = null, prog = {}, quad = null, noise = null, fb = {}, size = [0, 0], motes = null;
const lin = ([h, k = 1]) => rgb(h).map((v) => (v / 255) ** 2.2 * k), raw = (h) => rgb(h).map((v) => v / 255);

/* ---- 準備 ---- */
function program([v, f], name) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s.trim()); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(o)}`); gl.attachShader(p, o); }
  ['aP', 'aN', 'aM', 'aC', 'aX', 'aU', 'iA', 'iB', 'iC'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name: k } = gl.getActiveUniform(p, i), key = k.replace('[0]', ''); u[key] = gl.getUniformLocation(p, k); } return { p, u };
}
const buffer = (data, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW); return b; };
function texture(w, h, o = {}) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, o.depth ? gl.DEPTH_COMPONENT24 : gl.RGBA8, w, h, 0, o.depth ? gl.DEPTH_COMPONENT : gl.RGBA, o.depth ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE, null); const f = o.depth ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
function target(w, h, depth) { const f = gl.createFramebuffer(), t = texture(w, h), d = depth && texture(w, h, { depth: true }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return { f, t, d, w, h }; }
function start() {
  cv = document.createElement('canvas'); gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 を使用できません');
  for (const k of ['SCENE', 'SPRITE', 'MOTE', 'SKY', 'RESOLVE', 'BLOOM', 'FINAL']) prog[k] = program(SH[k], k);
  quad = gl.createVertexArray(); gl.bindVertexArray(quad); buffer(new Float32Array([-.5, 0, 0, .5, 0, 0, -.5, 0, 1, .5, 0, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); const r = random(5); motes = buffer(new Float32Array(Array.from({ length: 480 }, r))); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(6, 1); gl.bindVertexArray(null);
  const n = 32, d = new Uint8Array(n ** 3 * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 256; noise = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, noise); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, n, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; fb = {}; size = [0, 0]; prog = {}; for (const k in sheets) delete sheets[k]; age++; });
}
let age = 0;
function resize(w, h) { if (size[0] === w && size[1] === h) return; size = [w, h]; cv.width = w; cv.height = h; for (const k in fb) { gl.deleteFramebuffer(fb[k].f); gl.deleteTexture(fb[k].t); if (fb[k].d) gl.deleteTexture(fb[k].d); } fb = { scene: target(w * SS, h * SS, true), flat: target(w, h), b0: target(w >> 2, h >> 2), b1: target(w >> 2, h >> 2), c0: target(w >> 3, h >> 3), c1: target(w >> 3, h >> 3) }; }
/** 部品を描画用に登録する。複数の場所へ、まとめて描く */
function vao(m) {
  if (m.vao && m.age === age) return m; m.age = age; m.vao = gl.createVertexArray(); gl.bindVertexArray(m.vao); buffer(m.data); const at = (i, n, t, norm, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, STRIDE, off); }; at(0, 3, gl.FLOAT, false, 0); at(1, 3, gl.BYTE, true, 12); at(2, 1, gl.UNSIGNED_BYTE, false, 15); at(3, 4, gl.UNSIGNED_BYTE, true, 16); at(4, 4, gl.UNSIGNED_BYTE, true, 20); at(5, 2, gl.FLOAT, false, 24);
  m.inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(6 + i); gl.vertexAttribPointer(6 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(6 + i, 1); } buffer(m.index, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return m;
}
const sheets = {};
function sheet(id) { const src = img.foe[id]; if (!src) return null; const s = sheets[id]; if (s?.src === src) return s; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_MAX_LEVEL, 2], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return (sheets[id] = { t, src, n: src.height, all: src.width / src.height }); }

/* ---- 見えるマス ---- */
const pick = (n, x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return Math.floor((s - Math.floor(s)) * n); };
function visible(map, blocked, px, py, fx, fy) {
  const seen = new Map(), mw = map[0].length, mh = map.length, N = 90;
  for (let i = 0; i < N; i++) {
    const q = ((i + .5) / N * 2 - 1) * PLANE * 1.12, dx = fx - fy * q, dy = fy + fx * q; let x = Math.floor(px), y = Math.floor(py); const ax = Math.abs(1 / (dx || 1e-9)), ay = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1; let tx = (dx < 0 ? px - x : x + 1 - px) * ax, ty = (dy < 0 ? py - y : y + 1 - py) * ay;
    for (let n = 0; n < 30; n++) { if (x < 0 || y < 0 || x >= mw || y >= mh || blocked[y * mw + x]) break; seen.set(y * mw + x, [x, y]); if (Math.min(tx, ty) > REACH) break; if (tx < ty) { tx += ax; x += sx; } else { ty += ay; y += sy; } }
  } return seen;
}

/** 描画の準備と、領域の部品の組み立てを済ませる */
export function warm(area) { if (!gl) start(); const s = areaSet(area); for (const l of [...Object.values(s), ...Object.values(s.kit)].flat(2)) if (l?.index) vao(l); }
/** 描画が遅い環境のために、細かさを下げる */
export function ease() { if (SS > 1) { SS = 1; size = [0, 0]; } }
/** cam: {x, y, a, z}。a は北を0とする時計回りの角度。z は目の高さの変化 */
export function renderView(out, game, cam, time, rows) {
  if (!gl) start(); const H = rows, HZ = Math.round(H * .45); resize(W * DOT, H * DOT);
  const { map, area, mood: own } = FLOORS[game.run.floor], S = areaSet(area), mood = moodOf(game.run.floor, area, own), mw = map[0].length, mh = map.length, fx = Math.sin(cam.a), fy = -Math.cos(cam.a), px = cam.x + .5 - fx * BACK, py = cam.y + .5 - fy * BACK;
  const cells = new Array(mw * mh), blocked = new Uint8Array(mw * mh); for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) { const c = cells[y * mw + x] = cellAt(game, x, y); blocked[y * mw + x] = isWall(c) ? 1 : 0; }
  const at = (x, y) => (x < 0 || y < 0 || x >= mw || y >= mh ? '#' : cells[y * mw + x]), wall = (x, y) => isWall(at(x, y)), seen = visible(map, blocked, px, py, fx, fy), stare = watched(game);

  /* 部品を並べる */
  const base = new Map(), solid = new Map(), lights = [], emits = [], foes = []; let water = false;
  const add = (set, m, x, y, dir = 0, o = {}) => { if (!m) return; let l = set.get(m); if (!l) set.set(m, l = []); const [dx, dy] = Array.isArray(dir) ? dir : DIRS[dir], t = o.tint || [1, 1, 1], s = o.s || 1, mir = o.mirror ? -1 : 1; l.push(x, y, o.z || 0, o.seed ?? 0, dx, dy, mir, s, t[0], t[1], t[2], o.seed ?? 0); for (const L of m.lights) { const X = L.p[0] * mir * s, Y = L.p[1] * s; lights.push({ p: [x - dy * X + dx * Y, y + dx * X + dy * Y, (o.z || 0) + L.p[2] * s], r: L.r * s, c: L.c }); } };
  const any = (l, x, y, k) => l[pick(l.length, x, y, k)], posts = new Set(), ruin = (c) => c !== '#' && c !== 'x';
  const put = (m, x, y, o) => { add(solid, m, x, y, o?.dir ?? 0, o); }, glint = (x, y, z, s, a, b, n) => emits.push({ p: [x, y, z], s, a, b, n }), run = game.run, solidGround = (x, y) => ',G'.includes(at(x, y));
  for (const [x, y] of seen.values()) {
    const c = at(x, y), X = x + .5, Y = y + .5, seed = pick(97, x, y, 1) / 97, K = S.kit, k = spot(game, x, y), used = !!run.used[k], face = (() => { for (const d of [2, 1, 3, 0]) if (!wall(x + DIRS[d][0], y + DIRS[d][1]) && at(x + DIRS[d][0], y + DIRS[d][1]) !== '~') return (d + 2) % 4; return 0; })();
    /* 床 */
    const stone = solidGround(x, y) || !'.,~*=!:'.includes(c) && !(c in FLOW) && !(c in LEDGE) && DIRS.some(([a, b]) => solidGround(x + a, y + b));
    if (c === '~') { water = true; add(base, K.water, X, Y, 0, { seed }); if (pick(3, x, y, 11) < 2) add(solid, any(K.lilies, x, y, 12), X, Y, pick(4, x, y, 13)); }
    else if (c in FLOW) { water = true; add(base, K.flow, X, Y, FLOW[c], { seed }); }
    else if (c === '=') { water = true; add(base, K.mirror, X, Y, 0, { seed }); } else if (c === ':') { add(base, K.dark, X, Y, 0, { seed }); glint(X, Y, 0, .9, '#5a3c8c', '#2c2050', 16); } else if (c === '!') { add(base, K.crackBase, X, Y, 0, { seed }); put(K.crack, X, Y, { dir: pick(4, x, y, 4), seed }); }
    else if (c in LEDGE) { add(base, any(S.soil, x, y, 2), X, Y, 0, { seed }); put(K.ledge, X, Y, { dir: LEDGE[c], seed }); }
    else if (c !== '>') { add(base, any(stone ? S.bed : S.soil, x, y, 2), X, Y, 0, { seed }); if (stone) add(solid, any(S.paved, x, y, 3), X, Y, 0, { seed }); else if (c !== '<') add(solid, any(S.grass, x, y, 3), X, Y, pick(4, x, y, 4), { seed }); }
    if ('~'.includes(c) || c in FLOW) for (let d = 0; d < 4; d++) { const n = at(x + DIRS[d][0], y + DIRS[d][1]); if (!isWall(n) && n !== '~' && !(n in FLOW)) add(solid, any(K.bank, x + d, y, 14), X + DIRS[d][0] * .5, Y + DIRS[d][1] * .5, d, { seed }); }
    if (stare.has(`${x},${y}`)) add(base, gaze, X, Y);
    /* 置物 */
    const o = { dir: face, seed }, item = (m, a, b, z = .1, s = .3) => { put(m, X, Y, o); add(base, shadow, X, Y, 0, { s: .8, z: .02 }); if (a) glint(X, Y, z, s, a, b); };
    if (c === 'c') item(run.opened[k] ? K.chestOpen : K.chest); else if (c === 'C') { const t = isTaken(game, x, y); item(t ? K.prizeOpen : K.prize, !t && '#fff3b0', '#ffc850', .2, .4); }
    else if (c === 'g') item(used ? K.herbUsed : K.herb, !used && '#ffd0e8', '#fff4c0'); else if (c === 'l') item(used ? K.lotusUsed : K.lotus, !used && '#ffffff', '#ff9cc0'); else if (c === 'm') item(used ? K.moonUsed : K.moon, !used && '#ffffff', '#8ad8ff'); else if (c === 'k') item(used ? K.amberUsed : K.amber, !used && '#fff3b0', '#ffb040'); else if (c === 'r') item(used ? K.reedUsed : K.reed, !used && '#f0ffc0', '#b8e870'); else if (c === 'h') item(used ? K.fruitUsed : K.fruit, !used && '#fff3b0', '#ffc850', .2);
    else if (c === 'f') item(used ? K.springUsed : K.spring, !used && '#e8ffff', '#8ae8ff', .2, .45); else if (c === '<') put(K.up, X, Y, o); else if (c === '>') { put(K.down, X, Y, o); glint(X, Y, -.1, .6, '#a8d0ff', '#ffffff'); } else if (c === 'T') put(any(S.pillar, x, y, 15), X, Y, { dir: pick(4, x, y, 16), seed });
    else if (c === 'L') { const on = isLit(game, x, y); item(on ? K.lampLit : K.lamp, on && '#ffe07a', '#ff9a3c', .5, .3); } else if (c === 'V') { const t = floorState(game).flip ? 1 : 0; item(K.lever[t], t ? '#fff3b0' : '#dff0ff', t ? '#ffc850' : '#5fb0ff', .5, .35); }
    else if (c >= '1' && c <= '9') { put(K.warp[c] || K.warp[1], X, Y, o); glint(X, Y, 0, .7, '#ffffff', PADS[c] || PADS[1], 24); } else if (c === '*') put(any(K.thorn, x, y, 17), X, Y, { dir: pick(4, x, y, 4), seed });
    else if (wardenAt(game, x, y)) foes.push({ x, y, id: wardenAt(game, x, y) }); else if (c === 'B') item(K.relic, '#fff3b0', '#ffb040', .3, .5);
    if (S.beam && !pick(2, x, y, 20)) { if (wall(x - 1, y) && wall(x + 1, y)) add(solid, S.beam, X, Y, 0, { seed }); else if (wall(x, y - 1) && wall(x, y + 1)) add(solid, S.beam, X, Y, 1, { seed }); }
    if (mood.decor && (c === '.' || c === ',') && pick(10, x, y, 21) < 3) for (let i = 0, d = pick(4, x, y, 22); i < 4; i++, d = (d + 1) % 4) if (wall(x + DIRS[d][0], y + DIRS[d][1]) && !(at(x + DIRS[d][0], y + DIRS[d][1]) in SPECIAL)) { const D = DIRS[d], q = (pick(3, x, y, 23) - 1) * .22; add(solid, K.decor[any(mood.decor, x, y, 24)], X + D[0] * .36 - D[1] * q, Y + D[1] * .36 + D[0] * q, d, { seed }); break; }
    if (S.roof) add(solid, any(S.roof, x, y, 5), X, Y, pick(4, x, y, 6), { seed });
    for (let d = 0; d < 4; d++) { const [dx, dy] = DIRS[d], w = at(x + dx, y + dy); if (!isWall(w)) continue; const ex = X + dx * .5, ey = Y + dy * .5; if ((ex - px) * dx + (ey - py) * dy < -.3) continue; const r = ruin(w), sp = SPECIAL[w], l = sp ? (sp === 'gap' && isOpen(game, x + dx, y + dy) ? [S.kit.gap] : [S.kit[sp]]) : r ? S.ruin : S.wall; add(solid, any(l, ex * 2, ey * 2, d), ex, ey, d, { seed, mirror: !r && pick(2, ex, ey, 7) }); }
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const gx = x + i, gy = y + j, k = gy * 99 + gx; if (posts.has(k)) continue; posts.add(k); const q = [[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([a, b]) => [a + .5, b + .5, at(gx + a, gy + b)]), ws = q.filter((e) => isWall(e[2])); if (!ws.length || ws.length === 4 || ws.length === 2 && (ws[0][0] === ws[1][0] || ws[0][1] === ws[1][1]) && ruin(ws[0][2]) === ruin(ws[1][2])) continue;
      const mx = ws.reduce((s, e) => s + e[0], 0), my = ws.reduce((s, e) => s + e[1], 0), n = ws.length === 2 ? 0 : 1, st = ws.some((e) => ruin(e[2])); add(solid, any(st ? S.ruinCorner : S.corner, gx, gy, 8), gx + mx * .2 * n, gy + my * .2 * n, pick(4, gx, gy, 9), { seed });
    }
  }
  const g = gl, warden = []; game.run.foes.forEach((f, i) => { if (f.alive) { const p = cam.foes?.[i] || foePos(game, i); foes.push({ ...p, id: f.enemy }); } });
  for (const f of foes) { const n = ENEMIES[f.id].size || 48, d = (f.x + .5 - px) * fx + (f.y + .5 - py) * fy; f.d = d; add(base, shadow, f.x + .5, f.y + .5, 0, { s: (n > 100 ? 1.5 : n > 60 ? .95 : .8) * (foeBox[f.id]?.w / n || .8), z: .021 }); } foes.sort((a, b) => b.d - a.d);
  draw(H, HZ, mood, { px, py, pz: EYE + (cam.z || 0), fx, fy, time, base, solid, lights, emits, foes, water });
  out.drawImage(cv, 0, 0, W, H); return { tris: stat };
}
let stat = 0;
const SPECIAL = { D: 'door', x: 'gap', S: 'seal', H: 'seal', a: 'blue', b: 'gold' };

/* ---- 描画 ---- */
function draw(H, HZ, mood, o) {
  const g = gl, { px, py, pz, fx, fy, time } = o, t = time / 1000 % 3600; stat = 0;
  const sun = mood.sun, sl = Math.hypot(...sun), glow = raw(mood.glow[0]), common = (P) => {
    const { u } = P; g.useProgram(P.p); g.uniform1i(u.uNoise, 0); g.uniform3f(u.uCam, px, py, pz); g.uniform4f(u.uDir, fx, fy, 0, 0); g.uniform4f(u.uProj, 1 / PLANE, 1 - 2 * HZ / H, 2 * PROJ / H, 0); g.uniform1f(u.uTime, t); g.uniform3f(u.uSun, sun[0] / sl, sun[1] / sl, sun[2] / sl); g.uniform4f(u.uCookie, ...mood.cookie);
    if (u.uSunC) g.uniform3f(u.uSunC, ...lin(mood.sunC)); if (u.uSky) g.uniform3f(u.uSky, ...lin(mood.sky)); if (u.uGnd) g.uniform3f(u.uGnd, ...lin(mood.ground)); if (u.uLamp) g.uniform3f(u.uLamp, ...lin(mood.lamp)); if (u.uFogA) g.uniform3f(u.uFogA, ...raw(mood.fog[0])); if (u.uFogB) g.uniform3f(u.uFogB, ...raw(mood.fog[1])); if (u.uFog) g.uniform4f(u.uFog, ...mood.haze); if (u.uGlow) g.uniform4f(u.uGlow, ...glow, mood.glow[1]);
    if (u.uLP) { const l = o.lights, a = new Float32Array(32), b = new Float32Array(24); l.slice(0, 8).forEach((e, i) => { a.set([...e.p, e.r], i * 4); b.set(e.c, i * 3); }); g.uniform4fv(u.uLP, a); g.uniform3fv(u.uLC, b); } return u;
  };
  o.lights.forEach((l) => { const dx = l.p[0] - px, dy = l.p[1] - py; l.d = Math.hypot(dx, dy) + (dx * fx + dy * fy < -l.r ? 99 : 0); }); o.lights.sort((a, b) => a.d - b.d);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_3D, noise); g.bindFramebuffer(g.FRAMEBUFFER, fb.scene.f); g.viewport(0, 0, fb.scene.w, fb.scene.h); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.depthMask(true); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT);
  g.disable(g.DEPTH_TEST); g.bindVertexArray(quad); { const u = common(prog.SKY); g.uniform1f(u.uSkyKind, mood.stars ? 1 : 0); g.uniform3f(u.uHigh, ...raw(mood.high)); g.uniform3f(u.uLow, ...raw(mood.low)); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL);
  const parts = (set, flip, ground) => { const u = common(prog.SCENE); g.uniform1f(u.uBase, ground ? 1 : 0); g.uniform1f(u.uFlip, flip ? -1 : 1); g.uniform1f(u.uLevel, 0); g.uniform3f(u.uMoss, ...lin([mood.moss[0]])); g.uniform4f(u.uWet, ...mood.wet, 0, mood.moss[1]); g.uniform3f(u.uDeep, ...lin([mood.deep])); for (const [m, l] of set) { vao(m); g.bindVertexArray(m.vao); g.bindBuffer(g.ARRAY_BUFFER, m.inst); g.bufferData(g.ARRAY_BUFFER, new Float32Array(l), g.STREAM_DRAW); g.drawElementsInstanced(g.TRIANGLES, m.index.length, g.UNSIGNED_INT, 0, l.length / 12); stat += m.tris * l.length / 12; } };
  const mirror = mood.wet[0] || mood.wet[1] || o.water; if (mirror) { parts(o.solid, true); sprites(true); }
  g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE_MINUS_SRC_ALPHA); parts(o.base, false, true); g.disable(g.BLEND); parts(o.solid, false); sprites(false);
  function sprites(flip) {
    if (!o.foes.length) return; const u = common(prog.SPRITE); g.uniform1f(u.uFlip, flip ? -1 : 1); g.uniform1f(u.uLevel, 0); g.uniform1i(u.uTex, 1); g.activeTexture(g.TEXTURE1); g.bindVertexArray(quad);
    for (const s of o.foes) { const X = s.x + .5, Y = s.y + .5, z = (X - px) * fx + (Y - py) * fy; if (z < .2 || z > 12) continue; const T = sheet(s.id), e = ENEMIES[s.id], n = e.size || 48; if (!T) continue; g.bindTexture(g.TEXTURE_2D, T.t); const lift = e.float ? .16 + Math.sin(time / 500) * .03 : 0; let k = n > 100 ? 1.95 : n > 60 ? 1.3 : 1.1; if (n > 100) k = Math.min(k, (HZ + PROJ / z * (EYE - lift) + 4) * z / PROJ); const f = T.all >= 6 ? Math.floor(time / (150 + n)) % 6 : 0, pad = .5 / T.n / T.all; g.uniform4f(u.uAt, X, Y, 0, 0); g.uniform4f(u.uBox, k, lift - lowOf(s.id) / n * k, k, 0); g.uniform4f(u.uUV, f / T.all + pad, 0, (f + 1) / T.all - pad, 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
    g.activeTexture(g.TEXTURE0);
  }
  g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); g.depthMask(false); { const u = common(prog.MOTE); g.bindVertexArray(quad); const show = ([k, n, s, a, b], e) => { g.uniform1f(u.uKind, k); g.uniform1f(u.uSize, s); g.uniform3f(u.uC1, ...raw(a)); g.uniform3f(u.uC2, ...raw(b)); g.uniform4f(u.uEmit, ...(e || [0, 0, 0, 0])); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); }; for (const m of mood.motes) show(m); for (const e of o.emits) show([4, e.n || 14, .02, e.a, e.b], [...e.p, e.s]); } g.depthMask(true); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);

  /* 仕上げ */
  const pass = (P, to, tex) => { g.bindFramebuffer(g.FRAMEBUFFER, to ? to.f : null); g.viewport(0, 0, to ? to.w : size[0], to ? to.h : size[1]); g.useProgram(P.p); tex.forEach((x, i) => { g.activeTexture(g.TEXTURE1 + i); g.bindTexture(g.TEXTURE_2D, x); }); g.activeTexture(g.TEXTURE0); return P.u; }, go = () => g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.bindVertexArray(quad);
  { common(prog.RESOLVE); const u = pass(prog.RESOLVE, fb.flat, [fb.scene.t, fb.scene.d]); g.uniform1i(u.uTex, 1); g.uniform1i(u.uDepth, 2); g.uniform2f(u.uPix, 1 / size[0], 1 / size[1]); g.uniform4f(u.uRay, ...raw(mood.ray[0]), mood.ray[1]); g.uniform2f(u.uFar, 9, 0); go(); }
  const blur = (from, to, x, y, k = 0) => { const u = pass(prog.BLOOM, to, [from.t]); g.uniform1i(u.uTex, 1); g.uniform2f(u.uStep, x, y); g.uniform1f(u.uPick, k); go(); };
  blur(fb.flat, fb.b0, 1 / size[0], 1 / size[1], 1); blur(fb.b0, fb.b1, 1 / fb.b0.w, 0); blur(fb.b1, fb.b0, 0, 1 / fb.b0.h); blur(fb.b0, fb.c0, 1.6 / fb.c0.w, 0); blur(fb.c0, fb.c1, 0, 1.6 / fb.c0.h); blur(fb.c1, fb.c0, 2.4 / fb.c0.w, 0); blur(fb.c0, fb.c1, 0, 2.4 / fb.c0.h);
  { const u = pass(prog.FINAL, null, [fb.flat.t, fb.scene.d, fb.b0.t, fb.c1.t]); g.uniform1i(u.uTex, 1); g.uniform1i(u.uDepth, 2); g.uniform1i(u.uB1, 3); g.uniform1i(u.uB2, 4); g.uniform2f(u.uPix, 1 / size[0], 1 / size[1]); g.uniform4f(u.uGrade, mood.grade[0], mood.grade[1], mood.grade[2], 26); g.uniform4f(u.uTop, ...raw(mood.top[0]), mood.top[1]); { const q = mood.tint ? raw(mood.tint) : [1, 1, 1], m = (q[0] + q[1] + q[2]) / 3; g.uniform3f(u.uTint, ...q.map((v) => .45 + .55 * v / m)); } g.uniform4f(u.uBlur, 4.5, 5, 2.2, 2.6); go(); }
}
