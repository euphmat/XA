# 町の全景。世界樹、段丘、石畳、草木を組み立て、描画の素材（EXR）を書き出す
# 例: python scene.py -- 出力先.exr 倍率(%) サンプル数 dusk 再利用用の保存先.blend（後ろの2つは省略可。色調は dusk または day）
import sys, math, time, json, os
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
import bpy
import numpy as np
from scipy.spatial import Voronoi
import kit, parts
from kit import *
from parts import *

bpy.ops.wm.read_factory_settings(use_empty=True); standard()
CAM, D0, W0, HZ = (0, -60, 16), 60, 40, 145 / 400
def px(p): # 基準画素（320×400）での位置
    d = p[1] - CAM[1]; k = 320 * D0 / W0 / d; return 160 + p[0] * k, HZ * 400 + (CAM[2] - p[2]) * k

# ---- 地形：手前の広場（0）、中段（4.5）、樹海の入口（6.6） ----
edge1 = lambda x: 1.2 + 1.3 * np.sin(np.asarray(x) * .22 + .6) + .02 * np.asarray(x) ** 2
edge2 = lambda x: 11.5 + .5 * np.sin(np.asarray(x) * .5) + .06 * np.asarray(x) ** 2
def ground(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); s = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    e1 = np.where(np.abs(x) < 3.3, 6.4, edge1(x)); e2 = np.where(np.abs(x) < 3, 14.6, edge2(x)) # 階段の下は掘り下げる
    z = 4.5 * s((y - e1) / .35 + .5) + 2.1 * s((y - e2) / .5 + .5) * (np.abs(x) < 11) + .05 * np.clip(y - 20, 0, 60)
    z += .45 * s((np.abs(x) - 10.5 - .25 * np.abs(y + 10)) / 6) * (y < 0) + .10 * (noise3(np.stack([x * .5, y * .5, x * 0], -1), 3) - .5); return z
def path(x, y): # 石畳の濃さ（1以上で石畳）
    x, y = np.asarray(x, float), np.asarray(y, float); n = (noise3(np.stack([x * .9, y * .9, x * 0], -1), 9) - .5) * .5
    p = np.maximum.reduce([1 + (3.0 - np.abs(x + .5 * np.sin(y * .25))) * .5, 1 + (7.2 - np.hypot(x, (y + 8) * 1.25)) * .5]) * (y < 1.6)
    def seg(a, b, w): d = np.array(b, float) - a; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d @ d), 0, 1); return 1 + (w - np.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t)) * .6
    for a, b, w in (((0, -9), (-8, -13.5), 1.5), ((0, -10), (9.5, -13.5), 1.5)): p = np.maximum(p, seg(np.array(a, float), b, w))
    for a, b, w in (((0, 6.5), (0, 12), 2.8), ((0, 6.6), (-10.5, 5.2), 1.25), ((0, 6.6), (10, 5.2), 1.25), ((0, 14), (0, 18), 2.6)): p = np.where(y > 1.6, np.maximum(p, seg(np.array(a, float), b, w)), p)
    return p + n

def terrain():
    m = Mesh('terrain'); xs = np.linspace(-34, 34, 230); ys = np.concatenate([np.linspace(-36, -2, 120), np.linspace(-1.8, 14, 150), np.linspace(14.5, 70, 40)]); X, Y = np.meshgrid(xs, ys); Z = ground(X, Y); V = np.stack([X, Y, Z], -1).reshape(-1, 3); w = len(xs); P = path(X, Y); G = noise3(np.stack([X * .35, Y * .35, X * 0], -1), 5) * .7 + noise3(np.stack([X * 1.7, Y * 1.7, X * 0], -1), 6) * .3
    F, cc = [], []; a, b, d = np.array(rgb('#2f6a38')), np.array(rgb('#74ad48')), np.array(rgb('#6d6a4e'))
    for j in range(len(ys) - 1):
        for i in range(w - 1):
            F.append((j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i)); t = np.clip((G[j, i] - .25) * 1.9, 0, 1); c = a * (1 - t) + b * t; q = np.clip((P[j, i] - .75) * 3, 0, 1); cc.append(c * (1 - q) + d * q)
    m.add(V, F, 'ground', np.array(cc), smooth=True); m.build()

def cobbles():
    """石畳。ボロノイ分割した石を1つずつ並べる"""
    m = Mesh('cobbles'); pal = ['#8f9a92', '#a8ae9e', '#c2c2a8', '#7c8a8a', '#b4aa90', '#98a49a']
    for x0, x1, y0, y1, s in ((-16, 16, -34, 1.2, .62), (-13, 13, 5.2, 18, .62)):
        g = np.stack(np.meshgrid(np.arange(x0, x1, s), np.arange(y0, y1, s * .86)), -1); g[1::2, :, 0] += s / 2; g = g.reshape(-1, 2) + R.uniform(-.2, .2, (g.size // 2, 2)) * s; g = g[path(g[:, 0], g[:, 1]) > .8]; v = Voronoi(g)
        for i, r in enumerate(v.point_region):
            q = v.regions[r]
            if not q or -1 in q: continue
            c = v.vertices[q]; ctr = g[i]
            if np.max(np.hypot(*(c - ctr).T)) > s * 1.3 or path(*ctr) < 1: continue
            c = ctr + (c - ctr) * .90; z = float(ground(*ctr)); h = .07 + .06 * R.rand(); n = len(c)
            e, f = c[1] - c[0], c[2] - c[1]; c = c[::-1] if e[0] * f[1] - e[1] * f[0] < 0 else c
            top = ctr + (c - ctr) * .84; V = [(*p, z - .05) for p in c] + [(*p, z + h * .7) for p in c] + [(*p, z + h) for p in top]; col = C(pal[R.randint(6)], .09)
            m.add(V, [tuple(range(2 * n, 3 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [(n + k, n + (k + 1) % n, 2 * n + (k + 1) % n, 2 * n + k) for k in range(n)], 'mblock' if path(*ctr) < 1.5 else 'block', col)
    m.build()

def walls():
    """段丘の石垣、大階段、滝と水路"""
    m = Mesh('walls'); pal = ['#8d978e', '#a4aa9c', '#767f80', '#b8b6a0']
    for ed, z0, z1, xr, gap in ((edge1, 0, 4.5, 24, 3.6), (edge2, 4.5, 6.6, 9.6, 3.3)):
        z, k = z0 - .1, 0
        while z < z1 + .1:
            h = R.uniform(.5, .72); x = -xr + (k % 2) * .5
            while x < xr:
                w = R.uniform(.7, 1.35); c = x + w / 2; x += w
                if abs(c) < gap: continue
                y = float(ed(c)); t = (z - z0) / (z1 - z0); m.push(c, y - .55 + .35 * t, 0, rz=math.degrees(math.atan(float(ed(c + .1) - ed(c - .1)) / .2)), rx=0); e = R.uniform(-.06, .1); m.box(-w / 2 + .025, w / 2 - .025, -e, 1, z, min(z + h - .04, z1 + .12), 'mblock', C(pal[R.randint(4)], .1), taper=.03); m.pop()
            z += h; k += 1
        x = -xr
        while x < xr: # 笠石
            w = R.uniform(1.0, 1.5); c = x + w / 2; x += w
            if abs(c) < gap: continue
            m.push(c, float(ed(c)) - .2, z1, rz=math.degrees(math.atan(float(ed(c + .1) - ed(c - .1)) / .2))); m.box(-w / 2 + .03, w / 2 - .03, -.5, .55, .02, .3, 'mblock', C('#c2c4b0', .08), taper=.05); m.pop()
    steps(m, 0, 5.4, 6.2, 18, 4.5 / 18, .46, '#b4b8a4'); steps(m, 0, 4.4, 14.4, 9, 2.1 / 9, .42, '#b4b8a4', z=4.5)
    for s in (-1, 1): # 階段の袖石と灯籠
        for i in range(5): y = 5.6 - i * 1.75; z = 4.5 - i * .95; m.box(s * 3.35 - .42, s * 3.35 + .42, y - 1.75, y + .1, -.2, z + .55, 'mstone', C('#a4aa9c', .05)); m.box(s * 3.35 - .5, s * 3.35 + .5, y - 1.8, y + .1, z + .55, z + .75, 'mblock', C('#ccccb6', .06), taper=.05)
        for y, z in ((5.3, 5.25), (-2.2, 1.45)): m.box(s * 3.35 - .3, s * 3.35 + .3, y - .6, y, z, z + .5, 'block', C('#c2c4b0')); lantern(m, s * 3.35, y - .3, z + .5, 1.7, glow='#ffc860')
        lantern(m, s * 2.95, 14.6, 8, 1.3, post=6.6)
        # 滝と水路
        x = s * 5.1; m.box(x - .85, x + .85, .4, 6, 4.35, 4.62, 'water', C('#4fc4d4')); n = 12; V = []
        for k in range(n + 1): t = k / n; V += [(x - .72, float(edge1(x)) - .75 - .5 * math.sqrt(t) - .1 * math.sin(k), 4.6 * (1 - t * t * .55 - t * .45)), (x + .72, float(edge1(x)) - .75 - .5 * math.sqrt(t) + .1 * math.sin(k * 1.7), 4.6 * (1 - t * t * .55 - t * .45))]
        W = Mesh('fall', 7); W.add(V, [(2 * k + 2, 2 * k + 3, 2 * k + 1, 2 * k) for k in range(n)], 'foam', np.array([C('#9fe6ee', .12) for _ in range(n)]))
        for k in range(9): xx = x - .68 + 1.36 * k / 8; W.tube([(xx, float(edge1(x)) - .85, 4.62), (xx, float(edge1(x)) - 1.25, 3), (xx + R.uniform(-.05, .05), float(edge1(x)) - 1.4, .2)], [.05, .09, .07], 'foam', C('#e6fbff', .04), 6, 4)
        for _ in range(26): W.ball(x + R.uniform(-.95, .95), float(edge1(x)) - 1.5 + R.uniform(-.35, .35), R.uniform(.05, .3), R.uniform(.1, .24), 'foam', C('#f0fdff'), 7)
        W.build(); y = float(edge1(x)) - 1.9; m.push(x, y - .1); m.lathe([(1.75, 0), (1.75, .42), (1.4, .42), (1.35, .1)], 'mblock', C('#a8ae9e'), 20); m.lathe([(1.4, .26), (.01, .27)], 'water', C('#46b6cc'), 20); m.pop()
    m.build()

def fountain(m, x, y):
    """広場の泉。世界樹の若木を祀る"""
    m.push(x, y, .05); m.lathe([(2.5, -.1), (2.5, .5), (2.62, .6), (2.62, .74), (2.2, .74), (2.15, .3)], 'mblock', C('#b8bca8'), 28); m.lathe([(2.2, .55), (.01, .56)], 'water', C('#3fb8cc'), 28); m.lathe([(.55, .3), (.4, 1.1), (.95, 1.45), (1.05, 1.62), (.85, 1.62), (.4, 1.5), (.01, 1.5)], 'block', C('#c8c8b2'), 18)
    m.tube([(0, 0, 1.4), (.06, 0, 2), (-.04, 0, 2.6)], [.2, .13, .07], 'barkdry', C('#8a6a4c'), 8); m.leaves((0, 0, 2.95), (.85, .85, .7), 260, .2, ['#2f8a5a', '#54b86a', '#98e08a', '#dcffb0']); [m.ball(*(R.randn(3) * (.45, .45, .35) + (0, -.25, 2.9)), .075, 'spore', C('#e6ffb0'), 6) for _ in range(9)]
    for k in range(14): a = 2 * math.pi * k / 14; m.tube([(.95 * math.cos(a), .95 * math.sin(a), 1.6), (1.25 * math.cos(a), 1.25 * math.sin(a), 1.4), (1.45 * math.cos(a), 1.45 * math.sin(a), .56)], .045, 'foam', C('#d8f8ff'), 5, 4)
    m.pop()

# ---- 世界樹 ----
TX, TY, TR = 0, 29, 8.2
def trunkr(a, z):
    q = np.stack([np.cos(a) * 2.6, np.sin(a) * 2.6, z * .06], -1); g = noise3(q * 1.6 + 5, 11); f = noise3(np.stack([np.cos(a) * 11, np.sin(a) * 11, z * .10], -1), 12); f2 = noise3(np.stack([np.cos(a) * 26, np.sin(a) * 26, z * .22], -1), 13)
    lobe = .5 + .5 * np.cos(a * 7 + 1.2 * np.sin(a * 3) + .5); fl = 7.5 * np.exp(-(z - 5) / 3.4) * (.30 + .85 * lobe ** 1.5) + 2.6 * np.exp(-np.clip(30 - z, 0, 99) / 7) * (.6 + .4 * np.cos(a * 4))
    return TR * (1 + .18 * (g - .5)) + fl + 1.5 * (np.abs(f - .5) * 2) ** .7 + .45 * f2 - .8
def tree():
    m = Mesh('tree', 6); n, h = 620, 230; A = np.linspace(0, 2 * np.pi, n + 1); zz = np.linspace(4, 38, h + 1); V = []
    for z in zz: tw = A + .012 * (z - 5); r = trunkr(tw, np.full(n + 1, z)); V.append(np.stack([TX + r * np.cos(A), TY + r * np.sin(A), np.full(n + 1, z)], -1))
    V = np.concatenate(V); w = n + 1; keep = lambda i: math.sin((i + .5) / n * 2 * math.pi) < .35; F = [(j * w + i, j * w + i + 1, j * w + w + i + 1, j * w + w + i) for j in range(h) for i in range(n) if keep(i)]; a, b = np.array(rgb('#6e5040')), np.array(rgb('#c89c6c'))
    ctr = np.array([V[f[0]] for f in F]); q = noise3(ctr * (1.2, 1.2, .25), 21); cc = a + (b - a) * np.clip(q[:, None] * 1.5 - .25, 0, 1); m.add(V, F, 'bark', cc, smooth=True); m.build()
    m = Mesh('veins', 6)
    for a0 in (-2.55, -2.32, -2.12, -1.95, -1.83, -1.33, -1.2, -1.02, -.84, -.6):
        Z = np.linspace(8.5, R.uniform(22, 30), 34); a = a0 + .035 * np.sin(Z * .4 + a0 * 9) + .012 * np.sin(Z * 1.7 + a0 * 5); r = trunkr(a, Z) + .02; m.tube(np.stack([TX + r * np.cos(a), TY + r * np.sin(a), Z], -1), np.linspace(.08, .03, 34), 'vein', None, 6, 2, cols=lambda p, z0=Z[0], z1=Z[-1]: mix(rgb('#5a4030'), rgb('#a4ffb0'), max(0, math.sin(math.pi * np.clip((p[2] - z0) / (z1 - z0), 0, 1))) ** 1.3 * (.55 + .45 * float(noise3(np.array((p[2] * .8, a0 * 9, 0)), 4)))))
    m.build()
    BK = lambda p: C(mix(rgb('#6e5040'), rgb('#bc9064'), float(np.clip(noise3(np.array(p) * .8, 31) * 1.4 - .2, 0, 1))))
    m = Mesh('limbs', 6)
    for s in (-1, 1): # 大枝
        for pts, r0 in (([(3, 27, 22), (9, 24, 27.5), (17, 20, 30.5), (27, 16, 34)], 3.6), ([(5, 24, 18.5), (12, 19, 22), (19, 14, 23.4), (27, 10, 26)], 2.3), ([(2, 25, 30), (6, 20, 35), (10, 14, 39)], 3.0), ([(13, 19, 22.2), (17, 13, 22.4), (20, 6, 23.8)], 1.1), ([(9, 24, 27.2), (12, 14, 28), (13, 6, 29)], 1.3)): m.tube([(x * s + R.uniform(-.6, .6), y, z + R.uniform(-.5, .5)) for x, y, z in pts], np.linspace(r0, r0 * .32, len(pts)), 'bark', None, 34, 22, .22, 41 + s, cols=BK)
        # 町を抱く根
        for pts, r0 in (([(7, 24, 9), (14, 19, 9.5), (20, 14, 10), (24, 9, 7.5), (26, 4, 3)], 2.5), ([(6, 22, 8), (9.6, 17.5, 8.6), (11.8, 14, 7), (13.4, 11.5, 4.5)], 1.6), ([(3.9, 21, 9), (5.6, 17.6, 9.2), (6.7, 14.6, 7.4), (7.6, 12.2, 5.2), (8.8, 10.8, 3.6)], 1.25), ([(7, 27, 11), (14, 25, 15.5), (21, 21, 16), (28, 14, 12.5), (32, 4, 5)], 2.5)): m.tube([(x * s, y, z) for x, y, z in pts], np.linspace(r0, r0 * .5, len(pts)), 'bark', None, 34, 24, .2, 51 + s, cols=BK)
    m.build()
    # 樹冠
    m = Mesh('canopy', 6); LF = ['#0f3b36', '#17544a', '#227a50', '#3d9c50', '#7cc254', '#c8e66e', '#f2f7a4']; pts = []
    for s in (-1, 1):
        for x, y, z, r in ((21, 12, 27.5, 4.6), (27, 8, 25, 5), (16, 14, 31, 4.6), (24, 14, 33, 6), (11, 12, 34.5, 4.6), (18, 6, 28.5, 3.4), (22, 3, 24.6, 3.3), (26, 0, 27, 4), (13, 5, 32.5, 3.4), (30, 16, 30, 6), (17, 18, 37, 6), (5, 12, 38, 4.6), (9, 5, 37, 3.6), (28, 22, 38, 7), (10, 20, 41, 6), (21, -4, 30.5, 3.2), (15.5, -4, 34, 3.2), (9, -4, 35.6, 3), (3, 8, 34.5, 3.6), (4, 2, 38, 3.6), (1.5, 14, 37, 4)): pts.append((x * s + R.uniform(-1.2, 1.2), y + R.uniform(-1, 1), z - 2.2 + R.uniform(-.8, .8), r * R.uniform(.9, 1.12)))
    for x, y, z, r in pts:
        m.leaves((x, y, z), (r, r, r * .52), int(150 * r ** 1.5), .42, LF, droop=.7)
        for _ in range(4): a = R.rand() * 6.28; m.leaves((x + r * .8 * math.cos(a), y + r * .8 * math.sin(a), z - r * .12 + R.uniform(-.5, .5)), (r * .48, r * .48, r * .27), int(70 * r ** 1.2), .4, LF, droop=.5)
    o = m.build(); o.visible_shadow = False
    # 垂れる蔓と光る花
    m = Mesh('vines', 6)
    for x, y, z, r in pts:
        for _ in range(int(r * 1.5)):
            a = R.rand() * 6.28; X, Y, L = x + r * .9 * math.cos(a), y - abs(r * .7 * math.sin(a)), R.uniform(1.2, 4.6); Q = [(X + .15 * math.sin(t * 5), Y, z - r * .2 - L * t) for t in np.linspace(0, 1, 6)]; m.tube(Q, .045, 'leaf', C('#2f6a40'), 4, 1)
            for k in range(int(L * 5)): t = R.rand(); m.leaves((X + .15 * math.sin(t * 5), Y - .05, z - r * .2 - L * t), .16, 3, .2, LF[2:6], shell=.2)
            if R.rand() < .55: m.ball(X + .15 * math.sin(5), Y - .1, z - r * .2 - L, .12, 'spore', C(['#dfffa0', '#a0ffe0', '#fff0b0'][R.randint(3)]), 7); SPORES.append((X, Y - .1, z - r * .2 - L))
    m.build()
SPORES = []

def gate(m):
    """樹海の入口。幹の洞に組まれた石の門"""
    y = 17.4; z = 6.6; m.push(0, y, z)
    GL = [rgb(c) for c in ('#0a2628', '#0e4440', '#167058', '#2cae7c', '#74e8a4', '#e0ffd8')]
    for i in range(16):
        q = i / 15; r = 2.35 * (1 - q * .86); e = r / 2.35; k = q * 4.99; c = mix(GL[int(k)], GL[int(k) + 1], k % 1); A = np.linspace(0, math.pi, 17); V = [(r, .5 - i * .03, -.1)] + [(r * math.cos(a), .5 - i * .03, 2.75 * e ** 1.3 + r * 1.12 * math.sin(a)) for a in A] + [(-r, .5 - i * .03, -.1)]; m.add(V, [tuple(range(len(V)))[::-1]], 'void' if i == 0 else 'window', c)
    for i in range(15): # 迫石
        a = math.pi * i / 14; m.push(2.8 * math.cos(a), 0, 2.75 + 2.8 * 1.1 * math.sin(a), ry=-math.degrees(a)); m.box(-.55, .55, -.55, .9, -.33, .33, 'mblock', C('#b4baa6', .08), taper=.04)
        if i % 2 == 0: m.box(-.16, .16, -.60, -.5, -.13, .13, 'rune', C('#7dffc0'))
        m.pop()
    for s in (-1, 1):
        Z = -.2
        while Z < 2.7: h = R.uniform(.5, .7); w = R.uniform(.5, .62); m.box(s * 2.8 - w, s * 2.8 + w, -.6, .9, Z, min(Z + h, 2.8) - .04, 'mblock', C('#b4baa6', .09), taper=.03); Z += h
        # 結晶を頂く石柱
        X = s * 4.5; m.box(X - .7, X + .7, -1.9, -.5, -.3, .5, 'mblock', C('#a4aa9c'), taper=.06); m.box(X - .46, X + .46, -1.66, -.74, .5, 3.4, 'mblock', C('#bcc0ac'), taper=.1); m.box(X - .6, X + .6, -1.8, -.6, 3.4, 3.75, 'mblock', C('#ccccb6'), taper=.05)
        for q in (1.1, 1.8, 2.5): m.box(X - .13, X + .13, -1.66 + q * .03, -1.4, q, q + .34, 'rune', C('#7dffc0'))
        m.push(X, -1.2, 4.75); m.lathe([(.01, -.75), (.42, 0), (.01, 1.0)], 'rune', C('#8affd8'), 6, smooth=False); m.pop(); LAMPS.append((np.array(m.T[-1] @ Vector((X, -2.2, 4.8)))[:3], 2.2, '#6affc0'))
    m.push(0, -.62, 6.45); m.add([(0, -.05, .75), (-.55, -.05, .1), (0, -.05, -.6), (.55, -.05, .1)], [(0, 1, 2, 3)], 'rune', C('#b0ffd8')); m.add([(0, 0, 1.0), (-.78, 0, .1), (0, 0, -.85), (.78, 0, .1)], [(0, 1, 2, 3)], 'gold', C('#f4d06a')); m.pop()
    for s in (-1, 1): m.tube([(s * 3.2, .4, 5.6), (s * 3.7, -.3, 3.6), (s * 3.4, -.75, 1.6), (s * 3.9, -.6, -.2)], [.32, .27, .2, .14], 'bark', C('#8a6646'), 10, 6, .15); m.leaves((s * 2.6, -.5, 5.7), (1.1, .4, .45), 170, .24, ['#1f5a3a', '#3a8a48', '#74ba54', '#b8de70'], droop=.9)
    LAMPS.append((np.array(m.T[-1] @ Vector((0, -2.4, 1.8)))[:3], 3.2, '#70ffb8')); m.pop()

def cottage(m, x, y, z, s, cols, rz=0):
    """根や枝の上に建つ、背景の民家"""
    m.push(x, y, z, rz=rz, sc=s); w = R.uniform(1.5, 2); h = R.uniform(1.8, 2.6); m.box(-w, w, 0, 3, -1.5, h, 'plaster', C('#e8d8b8', .06)); gablewall(m, -w, w, 0, h, h + 2.4, 'plaster', C('#e8d8b8'), .3); gable(m, -w, w, 0, 3, h, h + 2.5, cols, over=.35, side=.5, flare=.3, tw=.55, th=.5)
    for q in (-w, w): m.beam((q, -.03, 0), (q, -.03, h), .24, 'wood', C(OAK))
    m.beam((-w, -.05, h), (w, -.05, h), .22, 'wood', C(OAK), up=(0, 1, 0)); window(m, -.65, 0, .7, .7, .95); window(m, .65, 0, .7, .7, .95); roundwin(m, 0, 0, h + .95, .36); m.pop()

def nature():
    """草、花、茂み、木立"""
    m = Mesh('grass'); G = ['#2c6234', '#3f8040', '#62a048', '#98c65a']
    for _ in range(9000):
        x, y = R.uniform(-24, 24), R.uniform(-33, 14)
        if path(x, y) > .93 or abs(y - float(edge1(x))) < .9 or (y > 9 and abs(y - float(edge2(x))) < .9): continue
        z = float(ground(x, y)); c = G[min(3, int(noise3(np.array([x * .4, y * .4, 0]), 5) * 2.4 + R.rand() * 1.8))]
        for _ in range(3): a = R.uniform(-.35, .35); h = R.uniform(.2, .42); X = x + R.uniform(-.14, .14); m.add([(X - .05, y, z), (X + .05, y, z), (X + a * h, y - .05, z + h)], [(0, 1, 2)], 'leaf', C(c, .1), nrm=[(0, -.5, .85)] * 3)
    FL = ['#ff8ab0', '#ffe06a', '#fff6fb', '#a8b4ff', '#ff9a5a', '#d09aff']
    for _ in range(46):
        cx, cy = R.uniform(-22, 22), R.uniform(-31, 12); c = FL[R.randint(6)]
        for _ in range(R.randint(5, 12)):
            x, y = cx + R.randn() * .7, cy + R.randn() * .7
            if path(x, y) > .9: continue
            z = float(ground(x, y)); m.ball(x, y, z + R.uniform(.2, .38), R.uniform(.08, .13), 'petal', C(c, .08), 6, .7)
    m.build(); m = Mesh('bushes'); LF = ['#17402f', '#22603a', '#3a8544', '#6cb050', '#aad468']
    def bush(x, y, r, fl=None):
        z = float(ground(x, y)); m.leaves((x, y, z + r * .5), (r, r * .8, r * .72), int(190 * r ** 1.4), .24, LF)
        if fl: [m.ball(x + R.uniform(-.8, .8) * r, y - R.uniform(.3, .85) * r, z + r * R.uniform(.35, 1.1), .1, 'petal', C(fl, .08), 6) for _ in range(int(12 * r))]
    for x, y, r, f in ((-15.5, -14, 1.5, None), (-14.8, -17, 1.1, FL[0]), (15.6, -15, 1.4, FL[1]), (16, -11, 1.7, None), (-4.6, -14.9, .7, FL[2]), (5.2, -15.5, .7, FL[0]), (-15.5, -7, 1.8, None), (15.8, -6, 1.8, FL[3]), (-6.4, -2.2, .9, FL[1]), (6.5, -2.2, .9, FL[5]), (-12.5, -1.4, 1.1, None), (12.6, -1.6, 1.1, None), (-4.4, 8.2, .7, FL[0]), (4.4, 8.4, .7, FL[1]), (-17.5, 6, 1.6, None), (18, 7, 1.7, None), (-9.5, -20, 1.2, FL[2]), (10, -20.5, 1.2, FL[4]), (-9, -25, 1.6, FL[0]), (9.4, -25.5, 1.6, FL[3]), (-7.2, -29, 1.3, None), (7.4, -29.4, 1.3, None)): bush(x, y, r, f)
    def treelet(x, y, h, r, pal=LF): z = float(ground(x, y)); m.tube([(x, y, z - .2), (x + R.uniform(-.2, .2), y, z + h * .5), (x, y, z + h)], [.28, .2, .12], 'barkdry', C('#7a5a40'), 8); m.leaves((x, y, z + h + r * .3), (r, r, r * .9), int(210 * r ** 1.5), .3, pal); m.leaves((x + r * .5, y - .2, z + h - r * .1), (r * .6, r * .6, r * .5), int(120 * r ** 1.4), .28, pal)
    AU = ['#1a5a50', '#2a8a68', '#5cb87a', '#a4e08c', '#e0f8b0']; treelet(-17.5, 0, 3.4, 2.2); treelet(18, -1, 3.6, 2.3, AU); treelet(-18.5, 11, 4, 2.6, AU); treelet(19.5, 12, 4, 2.6); treelet(-16.8, -10.5, 3, 1.7, AU); treelet(17.4, -13.5, 3, 1.8)
    m.build()

def town():
    t = time.time(); say = lambda k: print(f'{k}: {time.time() - t:.1f}s', flush=True)
    terrain(); say('terrain'); cobbles(); say('cobbles'); walls(); say('walls'); tree(); say('tree')
    for i, (k, x, y, rz, sc) in enumerate((('guild', -11.4, 6.2, 13, .82), ('shop', -9.6, -14.2, 16, .92), ('inn', 11.6, 6.6, -13, .80), ('tavern', 9.9, -14.2, -14, .92))): m = Mesh(k, i + 2); m.push(x, y, 4.5 if y > 0 else .05, rz=rz, sc=sc); globals()[k](m); m.build()
    m = Mesh('gate', 1); gate(m); m.build(); say('buildings')
    m = Mesh('cottages', 6); RO = (['#5a7a9a', '#6c90ae', '#48647f'], ['#a85c48', '#c07458', '#8c4a3c'], ['#6c8a54', '#84a464', '#547044'], ['#8a70a4', '#a088ba', '#6c5688'])
    for x, y, z, s, k, rz in ((-20, 14.4, 11.4, .8, 0, 10), (-15.4, 18.6, 11.4, .8, 1, 6), (20.4, 14.4, 11.4, .8, 2, -10), (15.4, 18.8, 11.4, .8, 0, -6), (-25.4, 18, 17.6, .8, 3, 8), (25.6, 17.6, 17.6, .8, 1, -8), (-19, 21, 33.2, .7, 2, 0), (17, 13.6, 25.6, .62, 3, 0), (-17, 13.6, 25.6, .62, 1, 0)): cottage(m, x, y, z, s, RO[k], rz)
    m.build(); say('cottages')
    m = Mesh('props'); fountain(m, 0, -7.6)
    for s in (-1, 1): lantern(m, s * 4.1, -16.6, 3.0, 1.3, post=0); lantern(m, s * 3.9, -24, 2.3, 1.3, post=0); lantern(m, s * 5.6, 3.6, 7.2, 1.2, post=4.5)
    m.build(); nature(); say('nature')

if __name__ == '__main__':
    out, pct, spp, mood = A[0], int(A[1]), int(A[2]), (A + ['dusk'])[3] if len(A) > 3 else 'dusk'; cache = A[4] if len(A) > 4 else None # cache を指定すると、組み立て済みの立体を再利用する
    if cache and os.path.exists(cache): bpy.ops.wm.open_mainfile(filepath=cache); LAMPS[:], SMOKE[:], SPORES[:] = [[(np.array(p), s, c) for p, s, c in v] if k == 0 else [np.array(p) for p in v] for k, v in enumerate(json.load(open(cache + '.json')))]
    else:
        town()
        if cache: json.dump([[(list(map(float, p)), s, c) for p, s, c in LAMPS], [list(map(float, p)) for p in SMOKE], [list(map(float, p)) for p in SPORES]], open(cache + '.json', 'w')); bpy.ops.wm.save_as_mainfile(filepath=cache)
    M = dict(day=((4.6, '#ffd8a0', (.66, .55, -.62)), (1.0, '#86b4ff'), ('#6fb0dc', '#b4a4e4', .8), 26, 9000, '#d8ffb0'), dusk=((3.7, '#ffac70', (.78, .52, -.40)), (1.0, '#8494ff'), ('#6476d8', '#c894cc', .72), 100, 13000, '#a8ffd0'))[mood]
    for p, s, c in LAMPS: light('POINT', tuple(p), M[3] * s * s, c, .25)
    setup(1280, 1600, spp, CAM, (D0, W0), HZ, pct)
    light('SUN', (0, 0, 0), M[0][0], M[0][1], .025, M[0][2]); light('SUN', (0, 0, 0), M[1][0], M[1][1], .3, (-.8, .45, -.35)); world(*M[2]); light('AREA', (0, 30, 60), M[4], M[5], 30, (0, -.25, -1))
    json.dump(dict(lamps=[[*map(float, px(p)), float(s), c] for p, s, c in LAMPS], smoke=[list(map(float, px(p))) for p in SMOKE], spores=[list(map(float, px(p))) for p in SPORES]), open(out + '.json', 'w'))
    t = time.time(); render(out); print('render', time.time() - t)
