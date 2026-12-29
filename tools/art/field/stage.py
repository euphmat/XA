# 戦闘背景の共通部分。視点、地面、大樹、草木、遺跡の部品。町の絵の部品（../town/kit.py）を使用する
# 座標は、x が右、y が奥（視点は y=0、高さ 4.5）、z が上。味方と敵が立つのは y=13〜25 の範囲
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../town'))
import bpy
import numpy as np
from scipy.spatial import Voronoi
import kit
from kit import *

CAM, D0, W0, HZ = (0, 0, 4.5), 18, 19.2, 165 / 300 # 基準画素では、距離 d の1単位が 300/d 画素、地平線は上から165
def px(p): d = max(.1, p[1]); return 160 + p[0] * 300 / d, 165 + (4.5 - p[2]) * 300 / d
LAMPS, SPORES = [], []
def lamp(p, s, c): LAMPS.append((np.array(p, float), s, c))
def n2(x, y, f=1., seed=0): x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); return noise3(np.stack([x * f, y * f, x * 0], -1), seed)
PATH = lambda y: .9 * np.sin(np.asarray(y, float) * .09) # 道の中央
def onpath(x, y, w=3.1): return 1 + (w - np.abs(np.asarray(x) - PATH(y))) * .6 + (n2(x, y, .8, 9) - .5) * .9
def height(x, y): x, y = np.asarray(x, float), np.asarray(y, float); return .16 * (n2(x, y, .35, 3) - .5) + np.clip(np.abs(x) - 9 - y * .16, 0, 30) * .16 * (n2(x, y, .2, 5) + .3) + np.clip(y - 60, 0, 90) * .03

def ground(a, b, dirt, w=3.1, mat='ground', h=height, low=None):
    """地面。a と b は草の暗い色と明るい色、dirt は道の土"""
    m = Mesh('ground'); xs = np.linspace(-46, 46, 240); ys = np.concatenate([np.linspace(5, 34, 150), np.linspace(34.5, 130, 60)]); X, Y = np.meshgrid(xs, ys); Z = h(X, Y); V = np.stack([X, Y, Z], -1).reshape(-1, 3); k = len(xs); P = onpath(X, Y, w); G = n2(X, Y, .5, 11) * .6 + n2(X, Y, 1.7, 12) * .4; a, b, d = (np.array(rgb(q)) for q in (a, b, dirt)); F, cc = [], []
    for j in range(len(ys) - 1):
        for i in range(k - 1): F.append((j * k + i, j * k + i + 1, j * k + k + i + 1, j * k + k + i)); t = np.clip((G[j, i] - .25) * 1.9, 0, 1); q = np.clip((P[j, i] - .75) * 3, 0, 1); cc.append((a * (1 - t) + b * t) * (1 - q) + d * q)
    m.add(V, F, mat, np.array(cc), smooth=True); m.build()
def cobbles(pal, w=3.1, y1=62, s=.95, gap=.90, miss=.1, mats=('block', 'mblock'), lift=.12, h=height, keep=None):
    """石畳。miss は石の欠けた割合"""
    m = Mesh('cobbles'); g = np.stack(np.meshgrid(np.arange(-14, 14, s), np.arange(5, y1, s * .86)), -1); g[1::2, :, 0] += s / 2; g = g.reshape(-1, 2) + R.uniform(-.22, .22, (g.size // 2, 2)) * s; ok = (keep(g[:, 0], g[:, 1]) if keep else onpath(g[:, 0], g[:, 1], w)); g = g[ok > .8]; v = Voronoi(g)
    for i, r in enumerate(v.point_region):
        q = v.regions[r]
        if not q or -1 in q: continue
        c = v.vertices[q]; ctr = g[i]; e = float((keep or (lambda x, y: onpath(x, y, w)))(*ctr))
        if np.max(np.hypot(*(c - ctr).T)) > s * 1.4 or e < 1 or R.rand() < miss: continue
        c = ctr + (c - ctr) * gap; z = float(h(*ctr)); t = lift * (.6 + .8 * R.rand()); n = len(c); A, B = c[1] - c[0], c[2] - c[1]; c = c[::-1] if A[0] * B[1] - A[1] * B[0] < 0 else c; top = ctr + (c - ctr) * .86; V = [(*p, z - .08) for p in c] + [(*p, z + t * .65) for p in c] + [(*p, z + t) for p in top]
        m.add(V, [tuple(range(2 * n, 3 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [(n + k, n + (k + 1) % n, 2 * n + (k + 1) % n, 2 * n + k) for k in range(n)], mats[1] if e < 1.7 or R.rand() < .25 else mats[0], C(pal[R.randint(len(pal))], .09))
    m.build()

def bark(a, b): return lambda p: C(mix(rgb(a), rgb(b), float(np.clip(noise3(np.array(p) * (1.1, 1.1, .3), 31) * 1.5 - .25, 0, 1))))
def trunk(m, x, y, r, top=26, lean=0., cols=('#5a4434', '#a88058'), mat='bark', roots=6, seed=0, flare=1.7, front=True):
    """大樹の幹と根。front=False の場合、手前へ伸びる根を省く"""
    q = np.random.RandomState(seed + int(x * 7 + y * 13) % 9999); z0 = float(height(x, y)); k = bark(*cols); far = y > 36; pts = [(x, y, z0 - .6), (x + lean * .1, y, z0 + top * .12), (x + lean * .5 + q.uniform(-.3, .3), y, z0 + top * .5), (x + lean, y, z0 + top)]
    m.tube(pts, [r * flare, r * 1.08, r * .92, r * .86], mat, None, 12 if far else 22, 5 if far else 9, .16 if far else .24, seed, cols=k)
    for i in range(roots):
        a = i / roots * 2 * math.pi + q.uniform(-.4, .4); L = r * q.uniform(2.4, 4.2)
        if not front and math.sin(a) < -.62: continue
        e = (x + math.cos(a) * L, y + math.sin(a) * L); g = (x + math.cos(a) * L * .55, y + math.sin(a) * L * .55); m.tube([(x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, z0 + r * 1.5), (x + math.cos(a) * r * 1.15, y + math.sin(a) * r * 1.15, z0 + r * .62), (*g, float(height(*g)) + r * .16), (*e, float(height(*e)) - .12)], [r * .42, r * .36, r * .24, r * .08], mat, None, 9, 4, .2, i, cols=k)
def branch(m, pts, r0, r1, cols=('#5a4434', '#a88058'), mat='bark', n=9): m.tube(pts, np.linspace(r0, r1, len(pts)), mat, None, n, 5, .2, 3, cols=bark(*cols))
def canopy(m, spots, cols, size=.55, dens=46):
    """樹冠。spots は (x, y, z, 半径) の並び"""
    for x, y, z, r in spots: m.leaves((x, y, z), (r * 1.35, r, r * .72), int(dens * r ** 1.6), size, cols, droop=r * .3)
def grass(n, cols, skip=lambda x, y: onpath(x, y) > .9, h=(.16, .42), x1=20, y0=8, y1=50, mat='leaf', z=height):
    m = Mesh('grass')
    for _ in range(n):
        y = y0 + (y1 - y0) * R.rand() ** 1.5; x = R.uniform(-1, 1) * min(x1, 2 + y * .66)
        if skip(x, y): continue
        b = float(z(x, y)); c = cols[min(len(cols) - 1, int(n2(x, y, .5, 5) * len(cols) * .8 + R.rand() * len(cols) * .4))]; k = 1 + max(0, y - 24) * .03
        for _ in range(4): a = R.uniform(-.4, .4); q = R.uniform(*h) * k; X = x + R.uniform(-.16, .16) * k; m.add([(X - .045 * k, y, b), (X + .045 * k, y, b), (X + a * q, y - .05, b + q)], [(0, 1, 2)], mat, C(c, .1), nrm=[(0, -.5, .85)] * 3)
    m.build()
def fern(m, x, y, s, cols, n=9, z=None, mat='leaf'):
    """羊歯の株"""
    z = float(height(x, y)) if z is None else z
    for i in range(n):
        a = i / n * 2 * math.pi + R.uniform(-.3, .3); L = s * R.uniform(.75, 1.2); c = C(cols[R.randint(len(cols))], .08); P = [np.array([x + math.cos(a) * L * t, y + math.sin(a) * L * t * .8, z + L * (1.25 * t - 1.25 * t * t)]) for t in np.linspace(0, 1, 8)]
        for j in range(1, 8):
            d = P[j] - P[j - 1]; d /= np.linalg.norm(d) + 1e-9; u = np.cross(d, (0, 0, 1.)); u /= np.linalg.norm(u) + 1e-9; w = L * .26 * math.sin(math.pi * (j / 8.6)) + .02
            for q in (-1, 1): e = P[j] + u * w * q + d * w * .5 - (0, 0, w * .25); m.add([P[j - 1], P[j - 1] * .4 + P[j] * .6, e], [(0, 1, 2)], mat, c, nrm=[(0, -.3, .95)] * 3)
def flowers(m, n, cols, x1=14, y0=9, y1=34, r=.09, mat='petal', z=height, skip=lambda x, y: onpath(x, y) > .8, clump=7):
    for _ in range(n):
        y = R.uniform(y0, y1); x = R.uniform(-1, 1) * min(x1, 1 + y * .6); c = cols[R.randint(len(cols))]
        for _ in range(clump):
            X, Y = x + R.randn() * .55, y + R.randn() * .55
            if not skip(X, Y): m.ball(X, Y, float(z(X, Y)) + R.uniform(.12, .4), r * R.uniform(.7, 1.3), mat, C(c, .08), 6, .7)
def shroom(m, x, y, s, col, glow=None, z=None):
    z = float(height(x, y)) if z is None else z; m.tube([(x, y, z), (x + .05 * s, y, z + .5 * s), (x, y, z + .95 * s)], [.10 * s, .08 * s, .07 * s], 'plaster', C('#e8e0cc'), 8, 3); m.push(x, y, z + .85 * s); m.lathe([(.001, .42 * s), (.24 * s, .36 * s), (.46 * s, .16 * s), (.52 * s, 0), (.3 * s, .04 * s), (.001, .06 * s)], 'spore' if glow else 'cloth', C(col), 14); m.pop()
    if glow: lamp((x, y - .3, z + .6 * s), .35 * s, col)
def column(m, x, y, r, h, col='#a8ae9e', mat='mstone', cap=True, broken=False, flute=0, z=None, base='#8d978e'):
    """石柱"""
    z = float(height(x, y)) if z is None else z; m.push(x, y, z); m.box(-r * 1.5, r * 1.5, -r * 1.5, r * 1.5, -.4, r * .55, 'mblock', C(base, .05), .06); m.lathe([(r * 1.32, r * .55), (r * 1.36, r * .8), (r * 1.1, r * 1.05), (r, r * 1.2)], 'mblock', C(col), 20); m.cyl((0, 0, r * 1.2), (0, 0, h), r, r * .9, mat, C(col), 22, cap=False)
    for i in range(flute): a = i / flute * 2 * math.pi; m.cyl((math.cos(a) * r * .95, math.sin(a) * r * .95, r * 1.3), (math.cos(a) * r * .86, math.sin(a) * r * .86, h), r * .10, r * .09, 'mblock', C(col, .04), 6, cap=False)
    if broken:
        for _ in range(7): a = R.uniform(0, 6.28); q = R.uniform(.2, .8) * r; b = r * R.uniform(.25, .5); m.push(math.cos(a) * q, math.sin(a) * q, h - .1, rz=R.uniform(0, 90), rx=R.uniform(-14, 14)); m.box(-b, b, -b, b, -.4, b * R.uniform(.5, 1.6), 'mblock', C(col, .08), .05); m.pop()
    elif cap: m.lathe([(r * .9, h - .1), (r * 1.15, h + r * .1), (r * 1.1, h + r * .35), (r * 1.5, h + r * .7)], 'mblock', C(col), 20); m.box(-r * 1.7, r * 1.7, -r * 1.7, r * 1.7, h + r * .7, h + r * 1.2, 'mblock', C(col, .05), .05)
    m.pop()
def arch(m, x, y, w, h, d, r, col='#a8ae9e', mat='mstone', z=None, rz=0, trim=None, n=15, legs=True, miss=()):
    """石の拱門。w は内側の半分の幅、h は起拱点の高さ、r は石の厚み"""
    z = float(height(x, y)) if z is None else z; m.push(x, y, z, rz=rz)
    if legs:
        for s in (-1, 1): m.box(min(s * w, s * (w + r)), max(s * w, s * (w + r)), -d, d, -.4, h, mat, C(col)); m.box(min(s * (w - .15), s * (w + r + .2)), max(s * (w - .15), s * (w + r + .2)), -d - .18, d + .18, h - .3, h + .12, 'mblock', C(col, .04), .04); m.box(min(s * (w - .2), s * (w + r + .25)), max(s * (w - .2), s * (w + r + .25)), -d - .22, d + .22, -.4, .7, 'mblock', C(col, .04), .06)
    for i in range(n):
        if i in miss: continue
        a0, a1 = math.pi * i / n + .012, math.pi * (i + 1) / n - .012; e = .18 if i == n // 2 else 0; P = [(math.cos(a) * q, h + math.sin(a) * q) for a, q in ((a0, w), (a0, w + r + e), (a1, w + r + e), (a1, w))]; V = [(p[0], -d - e * .6, p[1]) for p in P] + [(p[0], d, p[1]) for p in P]; m.add(V, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'mblock', C(col if not trim or i % 2 else trim, .07))
    m.pop()
def rubble(m, x, y, n, s, cols, spread=1.6, mat='mblock'):
    for _ in range(n): X, Y = x + R.randn() * spread, y + R.randn() * spread; b = s * R.uniform(.35, 1.1); m.push(X, Y, float(height(X, Y)) - b * .2, rz=R.uniform(0, 90), rx=R.uniform(-22, 22), ry=R.uniform(-22, 22)); m.box(-b, b, -b * .7, b * .7, 0, b * R.uniform(.6, 1.2), mat, C(cols[R.randint(len(cols))], .08), b * .1); m.pop()
def vines(m, x, y, z, L, n, cols, w=2., mat='leaf'):
    """垂れ下がる蔦"""
    for _ in range(n):
        X = x + R.uniform(-w, w); l = L * R.uniform(.4, 1.); Y = y + R.uniform(-.4, .4)
        for k in range(int(l * 4)): t = k / 4; c = C(cols[R.randint(len(cols))], .1); s = R.uniform(.16, .28); X2 = X + math.sin(t * 1.7 + X) * .16; a = R.uniform(-1, 1); m.add([(X2, Y, z - t), (X2 + s * a, Y - .1, z - t - .1), (X2 + s * a * .7, Y - .05, z - t - s * 1.3), (X2 - s * .2, Y, z - t - s * .8)], [(0, 1, 2, 3)], mat, c, nrm=[(0, -.8, .5)] * 4)
def water(col, z=0, mat='water', x=60, y0=4, y1=140): m = Mesh('water', 9); m.add([(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)], [(0, 1, 2, 3)], mat, C(col)); m.build()
def go(out, pct, spp, sun=(), fill=(1., '#8494ff', (-.8, .45, -.35)), sky=('#6476d8', '#c894cc', .5), lampk=60):
    for e, c, d, a in sun: light('SUN', (0, 0, 0), e, c, a, d)
    if fill: light('SUN', (0, 0, 0), fill[0], fill[1], .4, fill[2])
    for p, s, c in LAMPS: light('POINT', tuple(p), lampk * s * s, c, .3)
    world(*sky); setup(1280, 1200, spp, CAM, (D0, W0), HZ, pct); render(out)
