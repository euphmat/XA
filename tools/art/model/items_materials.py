# 素材のアイコン。敵から入手する品を、領域ごとに定義する。色は、その敵の絵（foes_*.py）に合わせる
import math
import numpy as np
from kit3 import *
from item import shape, item, Sub, Clay
from gear_parts import flat, edge_blade, crescent, leaf, star, disc, ringx, drop, horn, wing, flame

GOLD, WHITE = '#e8b84a', '#ffffff'
def plain(main, edge=None, dark=None): return Sub(main, edge or (main[0], mix(main[1], WHITE, .5)), dark=dark)
def glint(s, x, z, r, y=-7, col=WHITE): star(s, (x, z), r, col, y, 4, .26)
def shine(s, x, z, h, y=-5.4, w=.6): s.ball((x, y, z), w, WHITE, 'glow', 8, (1, .5, h))
def band(s, r, z, col=GOLD, w=.7, mat='gold', c=(0, 0, 0), up=(0, 0, 1)): s.lathe([(r * .9, z - w), (r + w * .7, z), (r * .9, z + w)], col, mat, c, up)
def gems(s, L, y=0):
    """結晶。L は (x, z, 太さ, 高さ, 傾き, 色[, y]) の並び"""
    for x, z, r, h, a, c, *q in L: s.gem((x, q[0] if q else y, z), r, h, c, (math.sin(math.radians(a)), -.1, math.cos(math.radians(a))), 6)
def rock(s, c, r, col, seed=0, mat='stone', sq=(1, .8, .8), n=9):
    """角ばった岩"""
    R = np.random.RandomState(seed); c = V3(*c); P = []
    for z, w in ((-.72, .62), (-.2, 1), (.36, .84), (.76, .4)): P.append([(math.cos(a) * r * w * sq[0] * R.uniform(.84, 1.1), math.sin(a) * r * w * sq[1] * R.uniform(.84, 1.1), z * r * sq[2]) for a in np.linspace(0, 2 * math.pi, n, endpoint=False) + R.uniform(-.1, .1, n)])
    P = np.array(P); T = np.array(rgb(col)); V, C = [], []
    def tri(a, b, d): V.extend([a + c, b + c, d + c]); C.extend([np.clip(T * R.uniform(.88, 1.1), 0, 1)] * 3)
    for k in range(3):
        for i in range(n): j = (i + 1) % n; tri(P[k, i], P[k, j], P[k + 1, j]); tri(P[k, i], P[k + 1, j], P[k + 1, i])
    top = P[3].mean(0) + V3(0, 0, r * .06)
    for i in range(n): tri(P[3, i], P[3, (i + 1) % n], top)
    s.add(np.array(V), np.arange(len(V)).reshape(-1, 3), np.array(C), mat, smooth=False)
def roots(s, L, col='#8a6040', mat='wood'):
    for P, r in L: s.tube(P, list(np.linspace(r, r * .3, len(P))), col, mat, 8, 4)
HIDE = [(0, 8.4), (-2.2, 7.4), (-3, 5), (-7.6, 6.2), (-8.4, 3.4), (-4.8, 1.2), (-4.6, -2.4), (-8, -5), (-6.6, -7.8), (-2.6, -5.8), (0, -6.6), (2.6, -5.8), (6.6, -7.8), (8, -5), (4.6, -2.4), (4.8, 1.2), (8.4, 3.4), (7.6, 6.2), (3, 5), (2.2, 7.4)]
def hide(s, col, inner, mat='fur', y=0, P=HIDE, k=.8):
    """広げた毛皮。内側に明るい色を重ねる"""
    flat(s, (0, y, 0), P, col, mat, .8, .1, .8); flat(s, (0, y - .9, 0), [(x * k * .86, z * k) for x, z in P], inner, mat, .4, .1, 1.1)
def feather(s, w, cols, z0=-3.4, z1=9, bend=1.4, n=14, lean=3.2, notch=(4, 9), quill='#fff6e0', y=0):
    """1枚の大きな羽根。羽枝を斜めの帯として並べる。cols は根元から先端への帯の色、notch は切れ込みの位置"""
    R = lambda t: V3(bend * math.sin(t * 2.6), y, z0 + t * (z1 - z0)); V, C, F = [], [], []
    for d in (-1, 1):
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; W = lambda t: w * (math.sin(min(1, t * .82 + .2) * math.pi) ** .62) * (.82 if d > 0 else 1); k = .72 if i in notch else 1; a, b = R(t0), R(t1); u = lean * (1 - t0 * .3); q = len(V)
            V += [a, b, b + V3(d * W(t1) * k, .5, u), a + V3(d * W(t0) * k, .5, u)]; C += [np.clip(np.array(rgb(cols[min(len(cols) - 1, int(i * len(cols) / n))])) * (1 if d < 0 else .9), 0, 1)] * 4; F.append((q, q + 1, q + 2, q + 3))
    s.add(np.array(V), np.array(F), np.array(C), 'leaf', smooth=False); s.tube([R(-.55), R(-.2), R(.3), R(.8)], [.75, .7, .5, .2], quill, 'bone', 8, 3)
# ==== 翠の回廊 ====
@shape
def snakeskin(s, m):
    """S字に垂れた、蛇の抜け殻"""
    Q = [(5.4, 0, 7.5), (-1, 0, 7.8), (-5.4, 0, 4.4), (-1.6, 0, .8), (4.2, 0, -1), (5, 0, -5), (-.6, 0, -7.2), (-6.6, 0, -6.8)]; s.tube(Q, [2.3, 2.6, 2.7, 2.8, 2.8, 2.6, 2, .5], m.main[1], 'scale', 12, 6)
    from clay import curve as cv
    C, _ = cv(Q, 1, 4)
    for i in range(1, len(C) - 2, 2): s.gem(C[i] + V3(0, -3.1, -1.3), 1, 2.6, m.edge[1] if i % 4 == 1 else '#e8dc6c', (0, 0, 1), 4, 'scale')
    s.lathe([(1.5, -.4), (2.7, .2), (2.5, 1.2), (1.6, .9), (0, .3, '#24402c')], m.edge[1], 'scale', (5.2, -.4, 7.5), (1, -.75, .1), 14)
@shape
def mantis(s, m):
    """蟷螂の鎌。節の付いた腕と、棘のある刃"""
    s.tube([(-7, 0, -7.6), (-5.2, 0, -2), (-3.4, 0, 3.4)], [1.5, 2.5, 1.8], m.main[1], 'shell', 12, 5); s.ball((-3, -.4, 4.4), 2.1, m.edge[1], 'shell', 14)
    edge_blade(s, [(-3, 4.8), (1.4, 7.4), (6, 5.6), (8, .4), (6.6, -5.6)], [1.4, 2.2, 2.4, 1.7, .1], .9, m, both=False, mat='shell')
    for x, z, a in ((1.4, 6.4, 262), (5, 5, 225), (7, 1, 192)): a = math.radians(a); d, n = V3(math.cos(a), 0, math.sin(a)), V3(-math.sin(a), 0, math.cos(a)); flat(s, (x, .1, z), [((n * 1.2 - d)[0], (n * 1.2 - d)[2]), ((-n * 1.2 - d)[0], (-n * 1.2 - d)[2]), (d[0] * 4.6, d[2] * 4.6)], m.edge[1], 'shell', .5)
    for z, x in ((-4.6, -4.8), (-.6, -3.4)): flat(s, (x, .1, z), [(-.6, -1.1), (3.8, .8), (-.6, 1.1)], m.edge[1], 'shell', .5)
@shape
def tusk(s, m):
    """根の絡む、太い牙"""
    horn(s, [(-5.4, -5.6), (-.4, -6), (4, -3), (6.2, 2), (5.4, 8)], 3.5, m.main[1], WHITE, n=14)
    roots(s, [([(-7.6, -1, -8.4), (-6, -3.4, -5), (-3, -4, -3.4), (1, -3, -1)], 1.2), ([(-8.4, -1, -3), (-5.2, -3.6, -5.6), (-1.4, -3.8, -7.4), (2.4, -2.6, -7)], 1.1), ([(-8.6, 0, -5.4), (-6.8, 0, -.8), (-8, 0, 2.4)], 1)], m.dark[1]); leaf(s, (-7.4, 1.4), 60, 5, 1.8, '#6cc058', -1.6); leaf(s, (-7.6, 1.2), 125, 4, 1.5, '#4c9c50', -1.8)
@shape
def spiritnut(s, m):
    """顔のある木の実"""
    s.lathe([(0, -7.8), (1, -7), (4.6, -4.4), (6, -.8), (5.6, 2.4), (0, 2.5)], m.main[1], 'bone'); s.lathe([(6.4, 1.2), (7, 2.4), (6, 4.8), (3.2, 6.6), (0, 7.2)], m.dark[1], 'bark'); s.tube([(0, 0, 6.6), (.4, 0, 8.6), (1.8, 0, 9.8)], [.9, .7, .5], '#7a5a38', 'wood', 8, 3)
    for x in (-2.2, 2.2): s.ball((x, -5.3, -1.4), .95, '#2c3c34', 'dark', 10, (1, .5, 1.35))
    s.ball((0, -5.2, -4), .7, '#2c3c34', 'dark', 10, (1.1, .5, .8)); leaf(s, (1.4, 8.6), 10, 6, 2, '#7ccc54', -1); leaf(s, (1, 8.4), 160, 4.6, 1.6, '#4ca44c', -1); [s.ball((x, -3, z), .8, '#c8ffb0', 'glow', 8) for x, z in ((-7.8, 3.6), (7.4, -4.4), (-6.8, -5.4))]
@shape
def queensting(s, m):
    """女王蜂の針"""
    s.lathe([(0, 9.2), (3.2, 8.4), (4.6, 6.2)], '#f0c040', 'shell'); s.lathe([(4.6, 6.2), (4.9, 4.4)], '#3c2c28', 'shell'); s.lathe([(4.9, 4.4), (4.4, 2.6)], '#f0c040', 'shell'); s.lathe([(4.4, 2.6), (3.4, 1)], '#3c2c28', 'shell'); band(s, 3.2, .7)
    s.lathe([(2.5, .6), (2.1, -2), (1.1, -6.6), (0, -11.4)], m.main[1], 'gem', n=8, smooth=False)
    for d in (-1, 1): leaf(s, (d * 3.4, 5.2), 90 - d * 66, 9.4, 2.4, '#dff6ff', -.4, 'wing', .1); leaf(s, (d * 3.4, 4), 90 - d * 112, 7, 1.9, '#b4e4f4', .2, 'wing', .1)
@shape
def mossback(s, m):
    """苔の生えた、厚い背の毛皮"""
    c = Clay(.3, .9); c.ball((0, 0, -1.4), (8, 5, 5.6), m.main[1], mat='fur'); c.ball((-5, 0, -4.6), (3.4, 4, 3), m.main[1], mat='fur'); c.ball((5, 0, -4.6), (3.4, 4, 3), m.main[1], mat='fur'); s.clay(c)
    for i, (x, z) in enumerate(((-7, -7), (-4.4, -7.8), (-1.6, -6.6), (1.6, -6.6), (4.4, -7.8), (7, -7))): s.gem((x, -2.6, z + 2.6), 1.7, 4.4, mix(m.main[1], '#000000', .16 * (i % 2)), (0, 0, -1), 5, 'fur')
    c = Clay(.3, .7); [c.ball((x, y, z), r, col, mat='leaf') for x, y, z, r, col in ((-4.4, -2, 2.4, (3.4, 3.4, 2.4), m.edge[1]), (.4, -2, 4, (4, 3.6, 2.8), m.edge[1]), (5, -1.8, 2.2, (3, 3.2, 2.2), m.edge[1]), (-1.6, -4, 1, (2.4, 2, 1.8), m.edge[1]))]; s.clay(c)
    for x, z, k in ((-3, 5.2, 1), (1.6, 7, 1.3)): s.lathe([(.7 * k, 0), (.6 * k, 2 * k)], '#f4ead0', 'bone', (x, -2.6, z - .6)); s.lathe([(1.9 * k, 1.6 * k), (1.5 * k, 2.7 * k), (0, 3.3 * k)], '#e8644c', 'shell', (x, -2.6, z - .6))
    s.ball((5, -4.6, 3.4), 1, '#fff0a0', 'glow', 8)
@shape
def twinfang(s, m):
    """毒の滴る、一対の牙"""
    c = Clay(.3, 1.); c.ball((-3.6, 0, 5.2), (3.6, 3, 2.7), m.dark[1], mat='slime'); c.ball((3.6, 0, 5.2), (3.6, 3, 2.7), m.dark[1], mat='slime'); s.clay(c)
    for d in (-1, 1): horn(s, [(d * 3.6, 5), (d * 5, 1), (d * 4.4, -3.4), (d * 2, -7.4)], 2.3, m.main[1], m.edge[1], -1.2, 12)
    drop(s, (-1.8, -9.6), 1.2, '#b45ce8', -1.4); drop(s, (4.6, -9), .9, '#b45ce8', -1.4); s.ball((-4.6, -2.8, 6.4), .7, WHITE, 'glow', 8, (1.5, .5, .7))
@shape
def jadefang(s, m):
    """翡翠の剣牙。根元に金の環"""
    edge_blade(s, [(-1.4, 5.2), (1.4, 0), (1.6, -5), (-2.6, -10.4)], [3, 2.8, 2.1, .1], 1.5, m, mat='gem'); s.lathe([(0, 9.4), (2.4, 9), (3.3, 7.2), (3.1, 5.2)], '#f4e4c0', 'bone', (-1.6, 0, 0), (-.35, 0, 1)); band(s, 3.1, 5.2, w=.9, c=(-1.6, 0, 0), up=(-.35, 0, 1)); s.gem((-3.4, -3.6, 4), 1.1, 2.8, '#ff6c54'); glint(s, 3.4, 1.4, 2)
@shape
def kingbark(s, m):
    """枝の冠"""
    s.lathe([(6.6, -6), (7.2, -5.6), (7.4, -2.6), (6.8, -2.2)], m.main[1], 'bark'); s.lathe([(7.1, -4.8), (7.8, -4.1), (7.1, -3.4)], GOLD, 'gold')
    for x, h, b in ((-6.4, 5.2, -1.6), (-3.2, 7.4, -.6), (0, 9.4, 0), (3.2, 7.4, .6), (6.4, 5.2, 1.6)): y = -math.sqrt(max(0, 48 - x * x)); s.tube([(x, y, -3), (x + b * .4, y, h * .4), (x + b, y, h)], [1.35, 1, .35], m.main[1], 'bark', 8, 4); s.tube([(x + b * .4, y, h * .4), (x + b * .4 + (1.6 if x <= 0 else -1.6), y - .4, h * .4 + 2)], [.7, .25], m.main[1], 'bark', 6, 2)
    for x, z, a in ((-7.8, 5.4, 120), (-3.8, 7.6, 60), (0, 9.2, 95), (3.8, 7.4, 120), (7.8, 5.2, 60), (-5, 1, 150), (5.2, 1, 30)): leaf(s, (x, z), a, 3.8, 1.5, m.edge[1] if z > 5 else '#4c9c48', -8)
    s.gem((0, -8, -6.6), 1.9, 5, '#ffb030')

for id, fn, sub, o in (
    ('snakeskin', snakeskin, plain(('scale', '#4ca04c'), ('scale', '#a4d85c')), {}),
    ('scythe', mantis, plain(('shell', '#3c9cc0'), ('shell', '#b4f0f4')), {}),
    ('tusk', tusk, plain(('bone', '#f0dcb0'), dark=('wood', '#80563a')), {}),
    ('spiritnut', spiritnut, plain(('bone', '#e4f0c8'), dark=('bark', '#8c6844')), {}),
    ('queensting', queensting, plain(('gem', '#38c088')), dict(tilt=40)),
    ('mossback', mossback, plain(('fur', '#7c6450'), ('leaf', '#84b83c')), {}),
    ('twinfang', twinfang, plain(('bone', '#f4ecd0'), dark=('slime', '#8c4cb0')), {}),
    ('jadefang', jadefang, plain(('gem', '#34b888'), ('gem', '#b0f8d8')), dict(tilt=-32)),
    ('kingbark', kingbark, plain(('bark', '#94683c'), ('leaf', '#8ccc50')), dict(pitch=8)),
): item(id, fn, sub, **{**dict(tilt=0), **o})

# ==== 霧雨の水郷 ====
@shape
def reeds(s, m):
    """穂の付いた、霧葦の束"""
    for x, t, h, y in ((-2, -5.4, 6.6, 1), (2, 5.6, 5.8, 1), (0, .4, 9.4, -1)): s.tube([(x * .6, y, -9), (x, y, -3), (t * .7, y, h * .5), (t, y, h)], [.8, .75, .65, .45], m.main[1], 'leaf', 8, 4); a = unit(V3(t * .3, 0, h * .5)); q = V3(t, y - .1, h); s.tube([q - a * 5.2, q - a * 4.4, q - a * 1.2, q - a * .4], [.6, 1.6, 1.6, .5], '#a87850', 'fur', 12, 3); s.tube([q - a * .6, q + a * 1.8], [.4, .15], '#e8dcb0', 'leaf', 6, 2)
    for x, a, L, y in ((-1, 128, 12, -.4), (1.4, 48, 11, -.6), (-.6, 152, 7, -1.6), (1, 30, 7, -1.6)): leaf(s, (x, -6.4), a, L, 1.5, m.edge[1] if y < -1 else '#58b490', y, fold=.4)
    band(s, 2.2, -5.6, '#d8f4ff', .9, 'cloth'); [s.ball((x, -2.6, z), r, '#eefaff', 'cloth', 12, (1.5, .6, .8)) for x, z, r in ((-6, -8, 2), (-2.4, -8.8, 1.9), (2, -8.8, 2.1), (6, -8, 2))]
@shape
def crabshell(s, m):
    """棘のある、横に広い甲"""
    c = Clay(.3, .8); c.ball((0, 0, 0), (8.2, 4.6, 5.4), m.main[1], mat='shell'); c.ball((0, .4, -3), (5.4, 4, 3.4), m.main[1], mat='shell'); s.clay(c)
    for d in (-1, 1):
        for x, z, a in ((7.4, 2, 62), (8, -.8, 96), (6.6, -3.4, 126)): s.gem((d * (x - 1), -.4, z), 1.4, 4, m.edge[1], (d * math.sin(math.radians(a)), 0, math.cos(math.radians(a))), 5, 'shell')
        s.ball((d * 3.2, -4.3, -1), 1.1, m.edge[1], 'shell', 10, (1, .5, 1.2)); s.tube([(d * 2.2, -1.6, 4.4), (d * 2.6, -2.2, 6.4)], .7, m.edge[1], 'shell', 8, 2); s.ball((d * 2.6, -2.4, 7.2), 1.2, '#2c3440', 'dark', 10)
    c = Clay(.3, .6); [c.ball(p, r, '#7cc05c', mat='leaf') for p, r in (((-3.8, -2.4, 3.2), (2.8, 2.4, 1.8)), ((-.8, -2.6, 4), (2.6, 2.4, 1.6)), ((-6, -1.6, 1.4), (1.8, 2, 1.5)))]; s.clay(c); s.ball((4.6, -4, 2), .8, WHITE, 'glow', 8, (1.6, .5, .7))
@shape
def longplume(s, m):
    """長くしなる蓑羽"""
    for k, (b, L, c) in enumerate(((-5.4, 14, '#8cb0d4'), (3.2, 15, m.dark[1]), (-1.2, 18, m.main[1]))):
        Q = np.array([(b * math.sin(t * 2.1) ** 1.3 * (1.25 if t > .5 else 1.1), -k * 1.4, -8.6 + t * L) for t in np.linspace(0, 1, 20)]); T = unit(np.gradient(Q, axis=0)); s.tube(Q[::3], list(np.linspace(.5, .2, 7)), WHITE, 'bone', 6, 2)
        for d in (-1, 1):
            for i in range(5, 20): e = unit(V3(T[i][2], 0, -T[i][0]) * d * .55 + T[i] * .3 + V3(0, 0, -.45)); s.cards(np.array([Q[i] + V3(0, -.04 * i, 0)]), np.array([(0, -1., .1)]), np.array([e]), 3.1 - abs(i - 11) * .12, .75, c if i < 16 else m.edge[1], 'leaf', fold=.1, shape='feather')
    band(s, 1, -8.2, GOLD, .7)
@shape
def voltfin(s, m):
    """棘条の通った、電気を帯びたひれ"""
    A = np.radians((8, 34, 60, 86, 112)); L = (12.4, 14.6, 15.4, 14, 10.6); o = (-5, -6.4); P = [o]
    for i, (a, l) in enumerate(zip(A, L)):
        P.append((o[0] + math.cos(a) * l, o[1] + math.sin(a) * l))
        if i < 4: b = (a + A[i + 1]) / 2; P.append((o[0] + math.cos(b) * l * .82, o[1] + math.sin(b) * l * .82))
    P.append((o[0] - 1.6, o[1])); M = (sum(p[0] for p in P) / len(P) - 1, sum(p[1] for p in P) / len(P) - 1); flat(s, (M[0], 0, M[1]), [(x - M[0], z - M[1]) for x, z in P], m.main[1], 'wing', .4, .16, 1.35)
    for a, l in zip(A, L): s.tube([(o[0], -.7, o[1]), (o[0] + math.cos(a) * l * .5, -1, o[1] + math.sin(a) * l * .5), (o[0] + math.cos(a) * (l + 1), -.6, o[1] + math.sin(a) * (l + 1))], [1, .7, .25], m.edge[1], 'horn', 8, 3)
    s.ball((*o[:1], -.6, o[1]), 2.8, m.dark[1], 'scale', 16, (1.1, .8, 1))
    s.slab([(x * .9 + 5.6, -2.4, z * .9 - 5) for x, z in ((-.4, -4.6), (2.8, .8), (.6, .6), (1.6, 4.4), (-2.4, -.6), (-.2, -.4))], .4, '#fff27c', 'glow', bevel=.1)
@shape
def lotusshell(s, m):
    """花の咲いた、亀の甲羅"""
    s.lathe([(8.2, -4.6), (8.8, -3.8), (8, -2.8)], m.edge[1], 'shell'); s.lathe([(8, -3), (7.4, -.4), (5.6, 2.4), (3, 4), (0, 4.6)], m.main[1], 'shell'); s.lathe([(0, -5), (7.8, -4.8), (8.2, -4.4)], '#e8dcb0', 'bone')
    for a, u, r in ((-90, .36, 2.5), (-148, .62, 1.9), (-32, .62, 1.9), (-116, .86, 1.5), (-64, .86, 1.5)):
        c = math.radians(a); z = 4.6 * math.cos(u * 1.35) - 1.4; q = 7.8 * math.sin(u * 1.45); s.lathe([(0, .9), (r * .74, .7), (r * .78, .5), (r, .3, m.dark[1]), (r * 1.1, -.4, m.dark[1])], m.edge[1], 'shell', (math.cos(c) * q, math.sin(c) * q, z + .3), (math.cos(c) * u, math.sin(c) * u, .8), 6)
    for n, r, h, col, o in ((7, 3.8, 6, '#f08cb8', 0), (5, 1.8, 6, '#ffd4e4', .4)): A = np.linspace(0, 2 * math.pi, n, endpoint=False) + o; s.cards(np.array([(math.cos(a) * .8, math.sin(a) * .8 - .6, 4.4) for a in A]), np.array([(-math.cos(a), -math.sin(a), 1.2) for a in A]), np.array([(math.cos(a) * r / 3, math.sin(a) * r / 3, 1.1) for a in A]), h, 2.2, col, 'silk', fold=.3, tip=1.1)
    s.ball((0, -.8, 6.4), 1.1, '#ffd84c', 'glow', 10)
@shape
def mistorb(s, m):
    """渦巻く霧を閉じ込めた玉"""
    s.ball((0, 0, 0), 6.4, m.main[1], 'gem', 24)
    for R, a0, a1, w, y in ((4.4, 150, 330, .95, -5), (2.6, -20, 170, .9, -6), (1, 160, 330, .8, -6.4)): ringx(s, (0, 0), R, w, WHITE, 'glow', y, a0, a1, taper=True)
    c = Clay(.3, .7); [c.ball((x, y, z), r, m.edge[1], mat='cloth') for x, y, z, r in ((-6.6, -3, -5, 2.6), (-3.4, -4.2, -6.6, 2.8), (.6, -4.6, -7, 3), (4.4, -4, -6.2, 2.7), (7, -2.6, -4.6, 2.3))]; s.clay(c); shine(s, -3.2, 3.6, 1.4, -5)
    for x, z, r in ((6.8, 5.6, 1.3), (-7.2, 3.4, 1), (4.4, 8.4, .8)): s.ball((x, -1, z), r, '#c8f4ff', 'gem', 10)
@shape
def cloudfin(s, m):
    """縁が雲になった、大きなひれ"""
    edge_blade(s, [(-6.4, -4.4), (-3.4, 1), (2, 4.4), (5.6, 7), (6, 10.6)], [4, 5, 4.4, 2.6, .1], 1, m, mat='skin', part=.24, cols=(m.edge[1], m.main[1], m.main[1], m.dark[1]))
    for a, b in (((-4.6, -1.6), (4, 5.6)), ((-2.6, -2.4), (4.6, 3))): s.tube([(a[0], -1.4, a[1]), ((a[0] + b[0]) / 2 - .4, -1.8, (a[1] + b[1]) / 2 + .6), (b[0], -1.2, b[1])], [.7, .5, .15], '#c4e4ff', 'glow', 6, 4)
    c = Clay(.3, .7); [c.ball((x, -.6, z), r, WHITE, mat='cloth') for x, z, r in ((-6.8, -7, 2.4), (-3, -6.6, 2.9), (1, -4.8, 3), (4.2, -1.8, 2.7), (6.6, 1.2, 2.1), (7.6, 4.2, 1.5))]; s.clay(c)
    for x, z in ((-3.8, .8), (-.2, 3.4), (3, 5.6)): s.ball((x, -1.2, z), .8, '#ffe89c', 'glow', 8)
@shape
def towershell(s, m):
    """塔のように巻いた貝殻。窓に灯がともる"""
    z, k, L = -7.4, 0, [(0, -7.8)]
    for r, h in ((5.6, 4.4), (4.4, 3.8), (3.2, 3.2), (2.1, 2.6), (1.2, 2.4)): c = m.main[1] if k % 2 == 0 else m.edge[1]; L += [(r * .72, z, c), (r, z + h * .42, c), (r * .78, z + h * .96, c)]; z += h; k += 1
    L.append((0, z + .8, m.main[1])); s.lathe(L, m.main[1], 'shell', (0, 0, 0), (.12, 0, 1)); s.lathe([(0, 0), (2.9, .2), (2.7, 1), (2, .8)], '#ffe8d0', 'bone', (-1.4, -4.2, -5.4), (-.2, -1, .1)); s.ball((-1.4, -4.6, -5.4), 1.9, '#5c3448', 'dark', 12, (1, .5, 1.05))
    for x, y, z in ((1.6, -4, -1.4), (.6, -3, 2.4)): s.ball((x, y, z), 1, '#ffe27c', 'glow', 8, (.8, .5, 1.2))
    s.tube([(2, 0, 9.4), (2, 0, 12)], .3, '#805040', 'wood', 6, 2); s.slab([(2, -.2, 12), (5.6, -.2, 11), (2, -.2, 9.8)], .3, '#58b8d8', 'cloth', bevel=.02)
@shape
def mirrorhoof(s, m):
    """鏡のように磨かれた蹄"""
    A = np.radians(np.linspace(-62, 242, 19)); P = [(7 * math.cos(a), 7.8 * math.sin(a) + .4) for a in A]; edge_blade(s, P, [1.9] + [2.6] * 17 + [1.9], 1.4, m, 1, mat='steel', part=.3, cols=(WHITE, m.main[1], m.main[1], m.dark[1]))
    for i in (2, 5, 8, 10, 13, 16): s.ball((P[i][0], -1.8, P[i][1]), .85, GOLD, 'gold', 10)
    for d in (-1, 1): s.ball((d * 3.6, -.4, -7), 1.9, m.edge[1], 'steel', 12)
    gems(s, ((0, -3.4, 2.4, 7, 0, '#8cdcff'),), -1); glint(s, 5, 6.6, 2.6, -3); glint(s, -6.4, .6, 1.5, -3)
@shape
def toadoil(s, m):
    """蝦蟇の形をした油壺"""
    s.lathe([(0, -7.4), (4.6, -7.2), (7.2, -4), (7.2, -.8), (5, 2.4), (3.4, 3)], m.dark[1], 'bone'); s.lathe([(3.4, 2.8), (4.2, 3.6), (4, 4.4), (3.2, 4.2), (0, 3.9, m.main[1])], m.dark[1], 'bone')
    for d in (-1, 1): s.ball((d * 4.2, -3.6, 1.8), 2.1, m.dark[1], 'bone', 14); s.ball((d * 4.3, -5.2, 2), 1.5, '#ffe470', 'glow', 12, (1, .5, 1)); s.ball((d * 4.3, -6, 2), .7, '#2c2c30', 'dark', 8, (1.3, .5, .7))
    s.tube([(-5.2, -4.8, -1.4), (-2, -7, -2.6), (2, -7, -2.6), (5.2, -4.8, -1.4)], [.4, .6, .6, .4], '#3c4c34', 'dark', 8, 4)
    s.lathe([(0, -2.8), (1.2, -2.6), (1.7, -1), (1.3, .6), (.5, 2.4), (0, 3)], m.main[1], 'gem', (1.4, -7.4, -5.4)); s.ball((-3.4, -5.6, -5), .9, '#a8c870', 'bone', 8); s.ball((-5.6, -4, -3.8), .7, '#a8c870', 'bone', 8)
    s.tube([(0, -1, 4.2), (0, -1, 6.8), (1.4, -1, 9)], [1.3, .9, .2], m.edge[1], 'fire', 10, 4)
@shape
def waterveil(s, m):
    """留め具から流れ落ちる、水の衣"""
    n = 41; A = np.linspace(-1, 1, n); Z = np.linspace(0, 1, 15); V, C = [], []; a, b, d = (np.array(rgb(c)) for c in (m.edge[1], m.main[1], m.dark[1]))
    for t in Z:
        for u in A: w = 2 + 6.6 * t ** .75; f = math.sin(u * 13); V.append((u * w + t * t * 1.4 * math.sin(u * 3), -1.6 * f * (.25 + t) - 1, 6 - t * 14 - .9 * t * math.cos(u * 13))); k = a * (1 - t) + b * t if t < .84 else np.array(rgb(WHITE)); C.append(k if f > -.45 else k * .55 + d * .45)
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(14) for i in range(n - 1)]; s.add(np.array(V), np.array(F), np.clip(np.array(C), 0, 1), 'silk')
    for d2 in (-1, 1): s.tube([(d2 * 1, -1, 6.4), (d2 * 5, -1, 7.6), (d2 * 7.6, -1, 4.4), (d2 * 7, -1, .6)], [.7, .9, .7, .15], m.edge[1], 'silk', 8, 4)
    disc(s, (0, 6.4), 2.5, GOLD, -2.6, 'gold'); s.gem((0, -3.6, 4.4), 1.5, 4, '#3c9cf0'); [s.ball((x, -3.6, z), .7, WHITE, 'glow', 8) for x, z in ((-4.4, -3.6), (1.4, -1.6), (4.8, -5))]

for id, fn, sub, o in (
    ('reed', reeds, plain(('leaf', '#8cb878'), ('leaf', '#a0e0b8')), {}),
    ('crabshell', crabshell, plain(('shell', '#e0744c'), ('shell', '#ffc89c')), {}),
    ('heronquill', longplume, plain(('leaf', '#eef6ff'), ('leaf', '#4c6c9c'), ('leaf', '#b4d0ec')), dict(tilt=32)),
    ('voltfin', voltfin, plain(('wing', '#3c74d0'), ('horn', '#ffe45c')), {}),
    ('lotusshell', lotusshell, plain(('shell', '#4c9c88'), ('shell', '#8cd8b4'), ('shell', '#2f7468')), dict(pitch=24)),
    ('mistdrop', mistorb, plain(('gem', '#70c4e8'), ('cloth', '#e4f4fc')), {}),
    ('cloudfin', cloudfin, plain(('skin', '#5870c0'), ('skin', '#98b8f0')), {}),
    ('towershell', towershell, plain(('shell', '#f4dcc4'), ('shell', '#e08c80')), dict(tilt=8)),
    ('mirrorhoof', mirrorhoof, plain(('steel', '#9cc0ec'), ('steel', '#e4f4ff'), ('steel', '#6488c0')), {}),
    ('toadoil', toadoil, plain(('gem', '#f0b428'), ('fire', '#ffd864'), ('bone', '#74904c')), dict(pitch=10)),
    ('queenveil', waterveil, plain(('silk', '#4cb4e0'), ('silk', '#c4f0ff'), ('silk', '#2468b0')), {}),
): item(id, fn, sub, **{**dict(tilt=0), **o})

# ==== 朽葉の根窟 ====
@shape
def amberore(s, m):
    """琥珀の結晶が覗く、根の張った鉱石"""
    rock(s, (0, 0, -2), 7.6, m.main[1], 3, sq=(1.06, .7, .72)); am = m.edge[1]
    gems(s, ((-2.6, -1.6, 2.1, 9.6, -16, am), (1.6, -1, 2.6, 11, 12, '#ffd060'), (5, -2.4, 1.6, 6.6, 36, '#f08c28'), (-5.4, -2.6, 1.5, 6, -42, '#ffd060')), -3)
    gems(s, ((-3.6, -5.6, 1.1, 3.4, -20, '#ffd060'), (3.4, -6, 1.2, 3.8, 24, am)), -5.6); roots(s, [([(-7.8, -2, .4), (-5.6, -5, -2.4), (-1.6, -5.8, -3.4), (1.6, -5.6, -6.6)], .8), ([(7.4, -3, -2), (5.4, -5.4, -4), (6, -4.4, -7.4)], .7)], '#7c5438')
def batmembrane(s, o, tips, col, bone, mid=.74, y=0, claw='#f0e0c0', w=.75):
    """指の骨の間に膜を張った翼。o は手首、tips は指先"""
    P = [o]
    for i, t in enumerate(tips):
        P.append(t)
        if i < len(tips) - 1: q = tips[i + 1]; P.append((o[0] + ((t[0] + q[0]) / 2 - o[0]) * mid, o[1] + ((t[1] + q[1]) / 2 - o[1]) * mid))
    M = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); L = [(x - M[0], z - M[1]) for x, z in P]; L = L if sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(L, L[1:] + L[:1])) > 0 else L[::-1]; flat(s, (M[0], y, M[1]), L, col, 'wing', .4, .1, 1.3)
    for t in tips: b = V3(o[0], y - .7, o[1]); e = V3(t[0], y - .5, t[1]); h = .07 * (t is not tips[0]); q = (b + e) / 2 + V3((o[1] - t[1]) * h, -.3, (t[0] - o[0]) * h); s.tube([b, q, e], [w * 1.25, w, w * .45], bone, 'skin', 8, 4)
    s.ball((o[0], y - .8, o[1]), w * 1.7, bone, 'skin', 12); s.gem((o[0], y - .9, o[1]), w * 1.1, w * 5, claw, (0, 0, 1), 6, 'bone')
@shape
def batwing1(s, m):
    """片翼の、赤銅色の皮膜"""
    batmembrane(s, (5, 6), [(8, -7), (.6, -8.8), (-6.4, -5), (-9.4, 3)], m.main[1], m.dark[1], .8, w=.58); [flat(s, (x, -.6, z), [(-1, -.5), (.6, -.9), (1, .5), (-.4, .8)], m.edge[1], 'wing', .2) for x, z in ((-4.4, .6), (.2, -3.6), (4.6, -3.4))]
@shape
def digclaw(s, m):
    """土を掘る、幅の広い爪"""
    c = Clay(.3, 1.); c.ball((0, 0, 4), (6.4, 3.8, 3.8), m.dark[1], mat='fur'); c.ball((0, 0, 7), (4.2, 3.4, 2.8), m.dark[1], mat='fur'); [c.ball((x, -.8, 1.6 - abs(x) * .06), (1.9, 2.2, 2), '#e89c94', mat='skin') for x in (-5.4, -1.9, 1.9, 5.4)]; s.clay(c)
    for x, L, b in ((-5.4, 7.4, -1.5), (-1.9, 9.6, -.4), (1.9, 9.6, .4), (5.4, 7.4, 1.5)): horn(s, [(x, 1), (x + b * .8, 1 - L * .5), (x + b * .5, 1 - L)], 1.8, m.main[1], m.edge[1], -1.6, 10)
    s.ball((0, -3.8, 5), 1.9, '#e89c94', 'skin', 12, (1.3, .5, .9))
@shape
def stinger(s, m):
    """節の連なる尾と、紅い毒針"""
    for x, z, k in ((-6.6, -6.4, 2.3), (-7.4, -2.4, 2.5), (-6.2, 1.6, 2.7), (-3, 4.8, 3)): s.ball((x, 0, z), k, m.main[1], 'shell', 14, (1, .9, .86)); s.ball((x + .3, -k * .82, z + .5), k * .4, m.edge[1], 'shell', 8, (1.5, .4, .6))
    s.ball((1.8, -.4, 5.4), 3.6, m.main[1], 'shell', 18, (1.15, 1, 1)); s.ball((.8, -3.5, 6.6), 1.1, m.edge[1], 'shell', 8, (1.5, .5, .7))
    horn(s, [(4.4, 5), (7.8, 2.6), (8.4, -1.8), (5.6, -6)], 2, '#ff4c50', '#ffd0a8', -.6, 12); drop(s, (4.8, -9.4), 1, '#c46cf0', -.8)
@shape
def emberskin(s, m):
    """熾火の斑が光る、黒い皮"""
    P = [(0, 8.6), (-2.6, 7.4), (-3.4, 4.6), (-8, 5), (-7.6, 2), (-4.4, 1), (-4.4, -3), (-7.4, -5.8), (-4.8, -7), (-2.2, -5.2), (-1.2, -9), (1.2, -9), (2.2, -5.2), (4.8, -7), (7.4, -5.8), (4.4, -3), (4.4, 1), (7.6, 2), (8, 5), (3.4, 4.6), (2.6, 7.4)]; hide(s, m.dark[1], m.main[1], 'skin', 0, P, .84)
    for x, z, r in ((0, 5.4, 1.5), (-2, 2, 1.2), (2.1, 1.4, 1.5), (-.6, -1.4, 1.7), (2, -3.6, 1.1), (-2.4, -3.8, 1), (-5.6, 3.4, .9), (5.8, 3.4, .9), (0, -6.4, .9)): s.ball((x, -1.5, z), r, m.edge[1], 'fire', 10, (1.1, .35, .9)); s.ball((x, -2, z), r * .5, '#fff0a0', 'glow', 8, (1.1, .35, .9))
@shape
def legplate(s, m):
    """百足の、重なる節甲"""
    for i, z in enumerate((5, 0, -5)):
        w = 6.2 - abs(i - 1) * .5
        for d in (-1, 1): s.tube([(d * w * .7, .6, z), (d * (w + 1.8), 0, z + .6), (d * (w + 3), 0, z - 2.6)], [.95, .8, .2], m.edge[1], 'shell', 8, 4)
        flat(s, (0, -i * .7 - .5, z), [(-w, 1.6), (-w * .94, -1.4), (-w * .5, -3), (0, -3.4), (w * .5, -3), (w * .94, -1.4), (w, 1.6), (w * .6, 3), (0, 3.4), (-w * .6, 3)], m.main[1], 'shell', .9, .2, 1.35); s.slab([(-.8, -i * .7 - 1.7, z - 2), (.8, -i * .7 - 1.7, z - 2), (.8, -i * .7 - 1.7, z + 2), (-.8, -i * .7 - 1.7, z + 2)], .3, m.dark[1], 'shell', bevel=.02)
    for d in (-1, 1): s.ball((d * 2.6, -1.7, 5.4), .8, '#ffd84c', 'glow', 8)
@shape
def sandjaw(s, m):
    """噛み合う、一対の大顎"""
    for d in (-1, 1):
        edge_blade(s, [(d * 1.8, -6.4), (d * 6.8, -3.4), (d * 7.4, 2.4), (d * 3.6, 7), (-d * .6, 8.4)], [2, 2.6, 2.3, 1.5, .1], 1.4, m, mat='horn', y=-.3 * d)
        for x, z, a in ((4.9, -1.4, 178), (5.2, 2.2, 190), (3.4, 4.8, 220)): a = math.radians(a); e = V3(math.cos(a), 0, math.sin(a)); n = V3(-e[2], 0, e[0]); flat(s, (d * x, -.2, z), [(d * q[0], q[2]) for q in (n * 1.1 - e, -n * 1.1 - e, e * 3.4)][::d], m.edge[1], 'horn', .6)
    c = Clay(.3, .9); c.ball((0, 0, -6.6), (4.2, 3.4, 2.7), m.dark[1], mat='shell'); s.clay(c); [s.ball((d * 1.7, -3, -6), .85, '#ff9c3c', 'glow', 8) for d in (-1, 1)]
@shape
def nightwings(s, m):
    """紅玉を抱く、一対の紅い翼"""
    for d in (-1, 1): batmembrane(s, (d * 5.6, 6.2), [(d * 10.4, -3), (d * 6, -6.6), (d * 1.6, -5)], m.main[1], m.dark[1], .8, claw=GOLD, w=.5)
    for d in (-1, 1): s.tube([(0, -.6, .6), (d * 3, -.8, 1.8), (d * 5.6, -.8, 6.2)], [1.1, .9, .8], m.dark[1], 'skin', 8, 4)
    s.lathe([(0, .7), (2.5, .6), (2.9, 0), (2.5, -.6)], GOLD, 'gold', (0, -1, -.4), (0, -1, 0), 20); s.gem((0, -2.2, -3), 1.7, 5.2, m.edge[1])
@shape
def amberplate(s, m):
    """琥珀色に透ける、大きな甲の板"""
    P = [(-7.4, 5.6), (-6.8, -1.2), (-3.8, -6), (0, -8.8), (3.8, -6), (6.8, -1.2), (7.4, 5.6), (3.4, 7.6), (0, 6.6), (-3.4, 7.6)]; flat(s, (0, 0, 0), P, m.dark[1], 'gem', .9, .12, 1.3); flat(s, (0, -1.1, 0), [(x * .74, z * .74) for x, z in P], m.main[1], 'gem', .7, .22, 1.35); flat(s, (0, -2, .4), [(x * .4, z * .42) for x, z in P], m.edge[1], 'gem', .6, .3, 1.2)
    for d in (-1, 1): s.gem((d * 6, -.6, 5), 1.6, 5.6, m.main[1], (d * .7, 0, 1), 6)
    s.slab([(-4.8, -2.3, 3.6), (-3, -2.3, 4.2), (-3.6, -2.3, -.8), (-4.6, -2.3, .4)], .2, WHITE, 'glow', bevel=.02)
@shape
def rootcore(s, m):
    """根に包まれて脈打つ核"""
    s.ball((0, 0, 0), 5, m.main[1], 'glow', 24); s.ball((-.6, -3.4, .6), 2.8, m.edge[1], 'glow', 16, (1, .6, 1))
    roots(s, [([(-7.8, 0, 6.6), (-5, -3.4, 3), (-3.6, -4.4, -1.4), (-1.4, -4.4, -5.4), (-3.4, -2, -8.8)], 1.5), ([(7.4, 0, 7.4), (4.6, -3.2, 3.8), (4.4, -4.2, -.6), (3, -4, -4.4), (5.8, -2, -8)], 1.5), ([(-1, 0, 9), (.6, -3.4, 5), (4, -4, 3.4)], 1.2), ([(-8.6, 0, -3), (-5, -3, -3), (0, -5.2, -4.4), (5.4, -3, -3.4), (8.6, 0, -4.6)], 1.3)], m.dark[1], 'bark')
    ringx(s, (0, 0), 5.7, 1, m.dark[1], 'bark', .6); leaf(s, (-7.4, 6.4), 100, 3.6, 1.5, '#d8a03c', -.6); leaf(s, (7.2, 7), 60, 3.6, 1.5, '#e0642c', -.6)
@shape
def skein(s, m):
    """束ねた金糸の綛"""
    for d in (-1, 1):
        for k, (R, y) in enumerate(((4.4, 0), (3.4, -.7), (2.5, -1.2))): ringx(s, (d * 4.6, 0), R, 1, m.main[1] if k != 1 else m.edge[1], 'silk', y, sub=1)
    s.lathe([(2.2, -2.4), (2.7, -1.4), (2.7, 1.4), (2.2, 2.4)], m.dark[1], 'silk', (0, -.6, 0)); band(s, 2.6, 0, '#fff0b8', .6, c=(0, -.6, 0)); s.tube([(1, -2.8, -1.8), (2, -3, -5), (.4, -3, -6.8), (2.6, -3, -8.8)], [.5, .5, .45, .3], m.main[1], 'silk', 8, 5)
    s.ball((0, -3.6, 0), 1.5, '#8c4c7c', 'gem', 12, (1, .7, 1.2)); s.ball((0, -3.4, 1.9), .9, '#8c4c7c', 'gem', 10); glint(s, -6.2, 4.6, 1.8, -3)

for id, fn, sub, o in (
    ('ore', amberore, plain(('stone', '#907868'), ('gem', '#ffa82c')), {}),
    ('copperwing', batwing1, plain(('wing', '#c8683c'), ('wing', '#f0a064'), ('skin', '#7c3c34')), {}),
    ('digclaw', digclaw, plain(('bone', '#ecdcb4'), ('bone', '#fff8e4'), ('fur', '#6c5058')), {}),
    ('stinger', stinger, plain(('shell', '#a43c48'), ('shell', '#f09080')), {}),
    ('emberskin', emberskin, plain(('skin', '#5c4c5c'), ('fire', '#ff7c28'), ('skin', '#3c3040')), {}),
    ('legplate', legplate, plain(('shell', '#8c3c34'), ('shell', '#f0a83c'), ('shell', '#5c2834')), {}),
    ('sandjaw', sandjaw, plain(('horn', '#d8b06c'), ('horn', '#fff0c8'), ('shell', '#8c6848')), {}),
    ('crimsonwing', nightwings, plain(('wing', '#d8304c'), ('gem', '#ff5c70'), ('skin', '#4c2440')), {}),
    ('amberplate', amberplate, plain(('gem', '#f09828'), ('gem', '#ffe078'), ('gem', '#a8541c')), {}),
    ('rootcore', rootcore, plain(('glow', '#ff8c30'), ('glow', '#ffec90'), ('bark', '#704c3c')), {}),
    ('goldsilk', skein, plain(('silk', '#f0b830'), ('silk', '#ffe484'), ('silk', '#b8782c')), {}),
): item(id, fn, sub, **{**dict(tilt=0), **o})

# ==== 月影の祭殿 ====
@shape
def shardglass(s, m):
    """割れた鏡の破片"""
    for c, P, y in (((-1.4, 0, .6), [(-4.6, -5.4), (1.4, -8.4), (4.6, -1.4), (3.4, 5), (-.6, 8), (-5.2, 2.4)], 0), ((5.6, 0, -5), [(-2.4, -2.4), (1, -4), (3, .4), (.4, 3.6)], -.6), ((6.4, 0, 5.4), [(-1.8, -1.6), (1.4, -2), (.6, 2.8)], -.6)): flat(s, (c[0], y, c[2]), P, m.main[1], 'steel', .7, .16, 1.3)
    s.slab([(-4.6, -1, -2), (-1.6, -1, -4), (1.4, -1, 4.6), (-1, -1, 6)], .15, m.edge[1], 'glow', bevel=.02); s.slab([(.4, -1, -5), (1.4, -1, -5.6), (2.6, -1, -.6), (2.2, -1, .8)], .15, m.edge[1], 'glow', bevel=.02)
    crescent(s, (-1.6, -.8), 2.6, 1, Sub(('gold', '#f0d078'), ('gold', '#fff4c0')), 70, 290, 9, .5, -1.8); glint(s, 3.6, 7.2, 2.2, -3); glint(s, -7, 6, 1.4, -3)
@shape
def stonewing(s, m):
    """欠けた石の翼"""
    for i, (a, L) in enumerate(((78, 15), (56, 14.4), (34, 12.6), (12, 10), (-10, 7.4))): b = math.radians(a); d, n = V3(math.cos(b), 0, math.sin(b)), V3(-math.sin(b), 0, math.cos(b)); o = V3(-5.4, i * -.55, -4); w = 1.9; s.slab([o - n * w * .7, o + d * L * .82 - n * w, o + d * L + n * .3, o + d * L * .8 + n * w, o + n * w * .7], .7, mix(m.main[1], '#404860', .09 * i), 'stone', bevel=.16)
    rock(s, (-5.2, -3.4, -4.6), 3.6, m.dark[1], 4); s.tube([(-5.4, -7, -3.4), (-4.4, -7, -4.8), (-5.6, -7, -6.2)], .4, m.edge[1], 'glow', 6, 2); s.ball((-3.4, -6.6, -3.6), .6, m.edge[1], 'glow', 8)
    for P in (((-.6, 1.2), (1, 2.6), (.8, 4.4)), ((2, -2), (3.6, -1), (4.8, -1.6))): s.tube([(x, -3.6, z) for x, z in P], .32, m.edge[1], 'glow', 6, 2)
@shape
def starhide(s, m):
    """星の斑が浮かぶ、宵色の毛皮"""
    s.tube([(0, .4, -6), (1.4, .4, -9), (5, .4, -10), (7, .4, -8.6)], [1.5, 1.4, 1.2, .5], m.dark[1], 'fur', 10, 5); hide(s, m.dark[1], m.main[1], 'fur', 0, k=.82)
    for x, z, r in ((0, 4.6, 1.7), (-2.4, .4, 1.3), (2.4, 1, 1.3), (0, -2.4, 1.5), (-4.6, -4.8, 1.1), (4.6, -4.8, 1.1), (-5.6, 3.6, 1.1), (5.6, 3.6, 1.1)): star(s, (x, z), r, m.edge[1], -1.8, 4, .4)
@shape
def moonclothes(s, m):
    """月の紋の入った、影色の布"""
    c = Clay(.3, .7); c.ball((-5, 0, -5), (3.4, 4.4, 2.2), m.dark[1], mat='cloth'); c.ball((0, 0, -5.4), (5, 4.6, 2.2), m.dark[1], mat='cloth'); c.ball((5, 0, -5), (3.4, 4.4, 2.2), m.dark[1], mat='cloth'); s.clay(c)
    n = 25; V, C, F = [], [], []; a, b = np.array(rgb(m.main[1])), np.array(rgb(m.dark[1]))
    for t in np.linspace(0, 1, 9):
        for u in np.linspace(-1, 1, n): f = math.sin(u * 9 + t * 1.4); V.append((u * (6.6 + t * .8) - .8 * t, -2 - 3 * math.sin(t * 1.5) - f * .7 * t, 7.4 - t * 13.4 + math.cos(u * 2) * .8 * t + f * .5 * t)); C.append(np.array(rgb(m.edge[1])) if t > .87 or abs(u) > .93 else a if f > -.5 else a * .5 + b * .5)
    F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + i + 1, j * n + i + 1) for j in range(8) for i in range(n - 1)]; s.add(np.array(V), np.array(F), np.array(C), 'cloth')
    s.tube([(-7.6, -1.6, 7.6), (7.6, -1.6, 7.6)], 1.1, m.main[1], 'cloth', 10, 2); [s.ball((d * 8, -1.6, 7.6), 1.4, m.edge[1], 'gold', 10) for d in (-1, 1)]
    crescent(s, (0, 1), 3, 1.2, Sub(('gold', '#f4dc8c'), ('gold', '#fff8d0')), 40, 320, 9, .5, -6.8); star(s, (1.6, 1), 1.3, '#fff8d0', -7, 4, .4)
@shape
def brokenplate(s, m):
    """縁が欠けた、古い鎧の板"""
    P = [(-6.6, 6.4), (-7.2, 0), (-5, -5.4), (-1.8, -6.6), (-.8, -4), (1, -8), (4.4, -5.2), (4, -2.6), (7.2, -.6), (6.6, 6.4), (2.4, 5.2), (0, 7.4), (-2.4, 5.2)]; flat(s, (0, 0, 0), P, m.main[1], 'steel', .9, .16, 1.35)
    s.slab([(-1, -1.4, -4.6), (1, -1.4, -6), (1, -1.4, 5.8), (-1, -1.4, 5.8)], .4, m.edge[1], 'steel', bevel=.2)
    for x, z in ((-5, 4.6), (5, 4.6), (-5.2, .2), (5.2, .4)): s.ball((x, -1, z), .95, GOLD, 'gold', 10)
    for x, z, r in ((-3.4, -3, 1.3), (3, -3.2, 1.1), (3.4, 2.6, 1.2)): flat(s, (x, -.95, z), [(-r, -.4 * r), (.3 * r, -.8 * r), (r, .2 * r), (-.2 * r, .9 * r)], '#a8644c', 'stone', .2)
    s.tube([(-4.4, -1.1, 2.6), (-2.8, -1.1, 1), (-3.4, -1.1, -.8)], .35, '#34405c', 'dark', 6, 2); s.ball((0, -2, 1.8), 1.5, '#78b8ff', 'gem', 12, (1, .6, 1.3))
@shape
def sickle(s, m):
    """柄の折れた、大鎌の刃"""
    edge_blade(s, [(-6.4, 3.4), (-1.6, 7.6), (4.4, 6.4), (7.6, 1), (6.8, -5.8)], [2.3, 3, 2.8, 2, .1], .9, m, both=False, mat='steel')
    s.tube([(-6.8, 0, 6.4), (-6.2, 0, .4), (-5.4, 0, -6)], [1.2, 1.2, 1.1], '#5c4450', 'wood', 10, 3); [s.gem((-5.4 + x, 0, -5.6), .6, h, '#c8a088', (x * .2, 0, -1), 4, 'wood') for x, h in ((-.7, 2), (.2, 3.4), (.8, 1.6))]
    s.lathe([(1.2, -1.2), (2, -.6), (2, .6), (1.2, 1.2)], GOLD, 'gold', (-6.5, 0, 3.4), (-.1, 0, 1)); s.gem((-6.4, -2.2, 1.6), 1.1, 3.6, '#c884ff'); [s.ball((x, -1, z), r, '#c884ff', 'glow', 8) for x, z, r in ((1.2, .4, .9), (3.6, -3.4, .7), (-1.6, -3.4, .6))]
@shape
def moonfang(s, m):
    """三日月の形をした牙"""
    crescent(s, (0, 0), 6.4, 2.9, m, -62, 200, 13, 1.7, mat='bone', part=.5, cols=(m.edge[1], m.main[1], m.main[1], '#b8b4d0'))
    c = Clay(.3, .7); [c.ball((x, 0, z), r, m.dark[1], mat='fur') for x, z, r in ((-6.2, .2, 2.6), (-6, -2.4, 2), (-4.6, 2.2, 2))]; s.clay(c); s.lathe([(2.4, -.8), (3.2, 0), (2.4, .8)], GOLD, 'gold', (-4, 0, 4.4), (.72, 0, .7)); star(s, (.6, -.6), 2.6, '#c4e0ff', -1, 4, .3)
@shape
def riddlestone(s, m):
    """目の刻まれた、謎かけの石碑"""
    s.slab([(-7.6, 0, -8.4), (7.6, 0, -8.4), (7, 0, -5.6), (-7, 0, -5.6)], 2.4, m.dark[1], 'stone', bevel=.12); flat(s, (0, 0, 0), [(-5.8, -5.6), (5.8, -5.6), (4.8, 3.4), (0, 9), (-4.8, 3.4)], m.main[1], 'stone', 1.7, .14, 1.25)
    flat(s, (0, -1.9, 0), [(-3.8, 0), (-1.8, -1.7), (1.8, -1.7), (3.8, 0), (1.8, 1.7), (-1.8, 1.7)], '#fff6d8', 'bone', .3); s.ball((0, -2.4, 0), 1.35, m.edge[1], 'glow', 12, (1, .5, 1)); s.ball((0, -3.1, 0), .6, '#203050', 'dark', 8, (1, .5, 1.3))
    s.tube([(-4, -2, 2.2), (0, -2, 3.8), (4, -2, 2.2)], .45, GOLD, 'gold', 6, 3); s.gem((0, -2, 4.6), .9, 2.8, m.edge[1])
    for x, z in ((-3, -3.6), (0, -3.6), (3, -3.6)): s.tube([(x - .9, -2, z - .7), (x, -2, z + .7), (x + .9, -2, z - .7)], .38, m.dark[1], 'stone', 6, 1)
@shape
def mane(s, m):
    """銀の環で束ねた、夜色の鬣"""
    for i in range(7): # 首筋に沿った列から、毛束が右下へ流れる
        t = i / 6; o = V3(-6.6 + 2.2 * math.sin(t * 2.6), 0, 7.4 - t * 11.4); L = 1 - abs(t - .4) * .5; e = V3(8.8 * L - 1.4 * t, 0, -6.4 * L + (i % 2) * 1.2); y = -i * .5; c = (m.main[1], m.edge[1], m.dark[1])[i % 3]; s.tube([o + V3(0, y, 0), o + e * .34 + V3(0, y - .5, 2.4), o + e * .72 + V3(0, y - .5, 1), o + e + V3(0, y, -.6), o + e * 1.16 + V3(1.4, y, .8)], [1, 1.75, 1.6, .9, .1], [c, c, c, '#58c8ff'], 'hair', 10, 5)
    s.tube([V3(-6.6 + 2.2 * math.sin(t * 2.6) - .8, -1.4 - t * 3, 8.2 - t * 13) for t in np.linspace(0, 1, 7)], 1.15, '#dce6f4', 'metal', 10, 2); [s.ball((-6.6 + 2.2 * math.sin(t * 2.6) - .8, -2.5 - t * 3, 8.2 - t * 13), .75, '#f8e47c', 'gem', 8) for t in (.12, .5, .88)]
    for x, z, q in ((4.4, 6.6, 1.9), (7.4, 3.4, 1.1), (1, 9, 1)): star(s, (x, z), q, '#fff6c0', -4.4, 4, .35)
@shape
def eclipsecrown(s, m):
    """月蝕の環を戴く冠"""
    s.lathe([(6.6, -7), (7.2, -6.6), (7.4, -3.8), (6.8, -3.4)], m.main[1], 'metal'); s.lathe([(7.1, -5.6), (7.7, -5.2), (7.1, -4.8)], GOLD, 'gold')
    for x, h in ((-6.6, 2.4), (-4.4, .4), (4.4, .4), (6.6, 2.4)): y = -math.sqrt(max(0, 50 - x * x)); s.gem((x, y, -5), 1.3, h + 6.4, m.main[1], (x * .03, 0, 1), 6, 'metal')
    for k in range(12): a = math.radians(k * 30); s.gem((math.cos(a) * 4.6, -6.6, 2.4 + math.sin(a) * 4.6), .8, 2.8 if k % 2 else 3.8, '#fff0b0', (math.cos(a), 0, math.sin(a)), 5, 'glow')
    disc(s, (0, 2.4), 5, '#fff0b0', -7, 'glow'); disc(s, (.5, 2.2), 4, m.dark[1], -7.8, 'dark'); crescent(s, (.3, 2.3), 4, .9, Sub(('glow', '#ff9c5c'), ('glow', '#ffe0a0')), 110, 260, 9, .3, -8.4); s.gem((0, -8, -7), 1.4, 3.6, '#b06cff')

# ==== 樹心の聖域 ====
@shape
def goldfruit(s, m):
    """聖樹に実る、金色の果実"""
    c = Clay(.3, 1.2); c.ball((-2.4, 0, -.6), (5, 4.8, 5.4), m.main[1], mat='gold'); c.ball((2.4, 0, -.6), (5, 4.8, 5.4), m.main[1], mat='gold'); c.ball((0, 0, -3.4), (4.4, 4.2, 3.8), m.main[1], mat='gold'); s.clay(c); s.lathe([(1.8, 0), (.6, -.9), (0, -1)], m.dark[1], 'gold', (0, -1, 4.6)); s.tube([(0, -.4, 3.4), (.2, -.4, 6.4), (1.6, -.4, 8.8)], [.6, .6, .8], '#f0ead8', 'wood', 8, 3)
    leaf(s, (.6, 6.6), 12, 8, 2.5, '#5cc45c', -1.4); leaf(s, (.2, 6.2), 158, 6, 2, '#3c9c54', -1); s.ball((-3.6, -4.4, 1.6), 1.2, WHITE, 'glow', 10, (.8, .4, 1.5)); glint(s, 5.8, -5, 2, -6); glint(s, -7.4, -5.6, 1.4, -5)
@shape
def ambercluster(s, m):
    """寄り集まった琥珀の結晶"""
    gems(s, ((0, -7.4, 3.4, 17, 2, m.main[1], -1.4), (-3.6, -7, 2.5, 11.6, -24, m.dark[1], -.6), (3.8, -7, 2.6, 12.4, 26, m.dark[1], -.6), (-5.4, -6.6, 1.7, 7.4, -48, m.edge[1], -2.4), (5.6, -6.6, 1.7, 7, 52, m.edge[1], -2.4), (-1.8, -7.6, 1.5, 6.6, -14, m.edge[1], -4.2), (2.2, -7.6, 1.4, 5.4, 18, '#ffb040', -4.4)))
    s.ball((.1, -4.6, .8), 1.1, '#fffbe0', 'glow', 10, (.8, .4, 1.2)); leaf(s, (-.4, -7), 200, 5, 1.7, '#58bc5c', -4.6); leaf(s, (.6, -7), -18, 5, 1.7, '#7cd46c', -4.8)
@shape
def sunplume(s, m):
    """陽光色の、幅の広い羽根"""
    feather(s, 6, ('#fffaf0', '#fff0b8', m.main[1], m.main[1], '#ee8a3c', m.main[1], '#ee8a3c')); [s.ball((x, -.8, z), 1.3, '#fffaf0', 'fur', 10) for x, z in ((-1.8, -4), (1.4, -4.2), (-.2, -4.8))]
    for k in range(8): a = math.radians(k * 45 + 10); s.gem((-6.2 + math.cos(a) * 1.8, -1, -1.6 + math.sin(a) * 1.8), .5, 1.5, '#ffdc5c', (math.cos(a), 0, math.sin(a)), 5, 'glow')
    s.ball((-6.2, -1, -1.6), 1.3, '#fff4b0', 'glow', 12)
@shape
def spiralhorn(s, m):
    """蔓の巻いた、白い螺旋の角"""
    s.lathe([(0, -8), (2.6, -8), (2.2, -4), (1.2, 4), (0, 11)], m.main[1], 'horn', n=16)
    A = np.linspace(0, 6.6 * math.pi, 44); s.tube([(math.cos(a) * (2.5 - 2.3 * i / 43), math.sin(a) * (2.5 - 2.3 * i / 43), -7.4 + 16.6 * i / 43) for i, a in enumerate(A)], list(np.linspace(.75, .25, 44)), m.edge[1], 'horn', 8, 1)
    band(s, 2.7, -7.6, w=1); s.ball((0, -3.2, -7.6), 1, '#58e0a0', 'gem', 10); leaf(s, (2, -4.6), 20, 4.4, 1.6, '#5cc45c', -1.4); leaf(s, (-1.8, -5.4), 165, 4, 1.5, '#3c9c54', -1.4)
    for k, a in enumerate(np.linspace(0, 2 * math.pi, 5, endpoint=False)): s.ball((-1.8 + math.cos(a) * 1.2, -3.6, -3.6 + math.sin(a) * 1.2), .85, '#ffa8cc', 'silk', 8, (1, .5, 1))
    s.ball((-1.8, -4.2, -3.6), .7, '#ffe070', 'glow', 8); glint(s, 2.6, 9, 2.2, -3)
@shape
def petals(s, m):
    """歌の宿る、大きな花弁"""
    for (x, z, a, L, w), c, y in (((-1.4, -7.4, 122, 14.4, 3.9), m.dark[1], .4), ((.6, -7.6, 60, 15, 4.1), m.main[1], -.8), ((-.4, -7.8, 92, 12.4, 3.5), m.edge[1], -2.2)):
        a = math.radians(a); d, q = V3(math.cos(a), 0, math.sin(a)), V3(-math.sin(a), 0, math.cos(a)); o = V3(x, y, z); flat(s, tuple(o + d * L * .55), [((d * L * u + q * w * v)[0], (d * L * u + q * w * v)[2]) for u, v in ((-.55, -.2), (-.25, -.7), (.05, -1), (.28, -.86), (.42, -.3), (.36, 0), (.42, .3), (.28, .86), (.05, 1), (-.25, .7), (-.55, .2))], c, 'silk', .3, .18, 1.2); s.tube([o + d * 1.4 + V3(0, -.7, 0), o + d * L * .6 + V3(0, -.7, 0)], [.45, .12], WHITE, 'silk', 6, 1)
    s.ball((-.4, -3.4, -7.6), 1.5, '#ffd84c', 'glow', 10); q = V3(5.4, -4, -5.4); s.ball(q, 1.5, GOLD, 'gold', 12, (1.25, .7, .95)); s.tube([q + V3(1.4, 0, 0), q + V3(1.4, 0, 6)], .5, GOLD, 'gold', 6, 2); s.tube([q + V3(1.4, 0, 6), q + V3(3.4, 0, 4.8), q + V3(3.2, 0, 2.8)], [.8, .7, .2], GOLD, 'gold', 6, 3)
@shape
def halo(s, m):
    """小さな翼の付いた、光の環"""
    s.ring((0, 0, 1.4), 7, 1.15, m.main[1], 'gold', (.12, -.62, 1)) if hasattr(s, 'ring') else s.tube([(7 * math.cos(a), 5.2 * math.sin(a), 1.4 + 3.6 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 33)], 1.15, m.main[1], 'gold', 12, 1)
    for d in (-1, 1): wing(s, (d * 6.4, 1.4), 90 - d * 34, 6.6, WHITE, 4, d, -1.6, 1.4, 26, 'wing')
    for k in range(5): a = math.radians(-90 + (k - 2) * 26); s.gem((7 * math.cos(a), -5.6, 1.4 + 3.6 * math.sin(a) - 1), .75, 3.4 + (k == 2) * 1.6, m.edge[1], (math.cos(a) * .5, 0, -1), 5, 'glow')
    s.gem((0, -6.6, -3.6), 1.2, 3.6, '#7ce0ff'); glint(s, 0, 7.4, 2.6, -2); glint(s, -4.4, 7.8, 1.2, -2); glint(s, 4.4, 7.8, 1.2, -2)
@shape
def fireplume(s, m):
    """燃え立つ、霊鳥の尾羽"""
    P = [(0, -9), (3, -4.6), (5.6, 0), (4.6, 2.4), (6, 5.6), (3.2, 5.2), (3, 8.6), (.4, 6.8), (-1, 11.4), (-2.4, 7), (-5, 7.6), (-4, 3.8), (-6, 1.6), (-4.4, -1.2), (-3, -4.8)]
    for k, (z, c, dz) in enumerate(((1, '#e8402c', 0), (.76, '#ff8c2c', -.9), (.5, '#ffd850', -1.4))): flat(s, (0, -k * .7, dz + .6), [(x * z, q * z) for x, q in P], c, 'fire', .4)
    s.tube([(-.4, -2.4, -11), (0, -2.6, -4), (-.3, -2.6, 2)], [.7, .55, .3], '#fff6dc', 'bone', 8, 3); s.ball((-.3, -2.8, 2.2), 2, '#38b0b8', 'gem', 14, (1, .5, 1.25)); s.ball((-.3, -3.7, 2), .95, '#28346c', 'dark', 10, (1, .5, 1.25)); s.ball((-.8, -4.2, 2.8), .4, WHITE, 'glow', 6)
    for x, z, r in ((7, -3.6, .7), (-6.8, -3, .8), (6.4, 9, .6)): s.ball((x, -1, z), r, '#ffd850', 'fire', 8)
@shape
def guardcore(s, m):
    """翠玉の核を収めた、白亜の石"""
    for k in range(4): a = math.radians(45 + k * 90); d = V3(math.cos(a), 0, math.sin(a)); n = V3(-d[2], 0, d[0]); s.slab([d * 3.2 - n * 4.4, d * 7.2 - n * 3, d * 8.6, d * 7.2 + n * 3, d * 3.2 + n * 4.4], 1.8, m.main[1], 'stone', bevel=.16)
    ringx(s, (0, 0), 5, .95, GOLD, 'gold', -2); s.ball((0, -1.4, 0), 4.2, m.edge[1], 'glow', 20, (1, .7, 1)); s.gem((0, -4.6, -2.8), 2, 5.8, '#e0fff0')
    for k in range(4): a = math.radians(k * 90); s.gem((math.cos(a) * 5.4, -2, math.sin(a) * 5.4), 1, 3.4, GOLD, (math.cos(a), 0, math.sin(a)), 5, 'gold')
    s.tube([(-6.8, -2.2, -5.6), (-4.6, -2.6, -6.6), (-3.4, -2.2, -8.6)], .45, '#58a858', 'leaf', 6, 3); leaf(s, (-5, -6.4), 210, 3.4, 1.5, '#7ccc5c', -3); leaf(s, (6, 6), 40, 3.6, 1.5, '#58b858', -2.6)
@shape
def crystalhorn(s, m):
    """竜の頭に生える、晶角"""
    Q = [(-4.6, -5), (-3.4, -.6), (-.4, 3.2), (3.6, 6), (8.4, 7.2)]; q2 = [(1.6, -5.4), (4, -2.6), (6.6, -.8), (9.6, -.6)]
    for P, r in ((Q, 2.8), (q2, 1.9)):
        for i in range(len(P) - 1): a, b = V3(P[i][0], 0, P[i][1]), V3(P[i + 1][0], 0, P[i + 1][1]); L = np.linalg.norm(b - a); s.gem(a - (b - a) * .12, r * (1 - i / len(P)) + .3, L * 1.45, (m.main[1], m.edge[1])[i % 2], b - a, 6)
    c = Clay(.3, .8); c.ball((-2.4, 0, -6.4), (6, 3.6, 2.8), m.dark[1], mat='scale'); s.clay(c); [flat(s, (x, -3.4, z), [(-1.3, .8), (-1, -.8), (0, -1.5), (1, -.8), (1.3, .8)], '#5cc0c8', 'scale', .3, .2) for x, z in ((-5.4, -6), (-2.4, -5.8), (.6, -6), (-3.9, -7.6), (-.9, -7.6))]; glint(s, -4.8, 6, 2, -2)
@shape
def leafwing(s, m):
    """若葉の羽根が並ぶ、聖なる翼"""
    for n, L0, w, c0, c1, y in ((6, 14.6, 2.7, '#3ca45c', '#f0c84c', .6), (5, 9.4, 2.4, '#84d468', '#fff0a0', -1)):
        for i in range(n): t = i / (n - 1); a = math.radians(56 - t * 112); L = L0 * (1 - t * .3); o = V3(-5.2 + t * .6, y - i * .16, 4.6 - t * 7); d, q = V3(math.cos(a), 0, math.sin(a)), V3(-math.sin(a), 0, math.cos(a)); flat(s, tuple(o + d * L * .5), [((d * L * u + q * w * v)[0], (d * L * u + q * w * v)[2]) for u, v in ((-.5, -.3), (-.1, -1), (.22, -.8), (.5, 0), (.22, .8), (-.1, 1), (-.5, .3))], mix(c0, c1, t * .8), 'leaf', .25, .2, 1.22); s.tube([o - V3(0, .4, 0), o + d * L * .8 - V3(0, .4, 0)], [.3, .12], mix(mix(c0, c1, t * .8), '#1c5030', .4), 'leaf', 6, 1)
    s.tube([(-5.6, -2.6, -6), (-6.8, -3, -1), (-5.6, -3.2, 3.6), (-1.4, -3, 7.4), (3.4, -2.6, 8.8)], [.9, 1.5, 1.7, 1.2, .3], m.main[1], 'bone', 10, 4); s.gem((-5.6, -5, 1.4), 1.4, 4.2, '#58f0b0'); s.lathe([(1.5, -.5), (2.1, 0), (1.5, .5)], GOLD, 'gold', (-6.6, -3, -2.4), (.1, 0, 1)); glint(s, 6.6, 4.8, 1.8, -4)

for id, fn, sub, o in (
    ('moonglass', shardglass, plain(('steel', '#7c9cd8'), ('glow', '#dcecff')), {}),
    ('gargstone', stonewing, plain(('stone', '#98a0b4'), ('glow', '#7cd0ff'), ('stone', '#6c7488')), {}),
    ('nightfur', starhide, plain(('fur', '#4c5098'), ('glow', '#ffe48c'), ('fur', '#2c2c60')), {}),
    ('shadowcloth', moonclothes, plain(('cloth', '#6c4c9c'), ('gold', '#dcb868'), ('cloth', '#3c2c64')), {}),
    ('oldplate', brokenplate, plain(('steel', '#7c8cac'), ('steel', '#b8c8e0')), {}),
    ('reapersickle', sickle, plain(('steel', '#6c6498'), ('steel', '#dcd4ff')), {}),
    ('crescentfang', moonfang, plain(('bone', '#f0ecdc'), ('bone', '#ffffff'), ('fur', '#4c64a8')), {}),
    ('riddlestone', riddlestone, plain(('stone', '#d8b478'), ('glow', '#58c8f0'), ('stone', '#a07c54')), {}),
    ('nightmane', mane, plain(('hair', '#4c5cb0'), ('hair', '#7c8ce0'), ('hair', '#2c3474')), {}),
    ('eclipsecrown', eclipsecrown, plain(('metal', '#b4bcd8'), ('metal', '#e8f0ff'), ('dark', '#2c2444')), dict(pitch=6)),
    ('goldfruit', goldfruit, plain(('gold', '#f4c03c'), ('gold', '#ffe88c'), ('gold', '#b87828')), {}),
    ('ambercrystal', ambercluster, plain(('gem', '#ffb43c'), ('gem', '#ffe07c'), ('gem', '#e07c24')), {}),
    ('sunfeather', sunplume, plain(('leaf', '#ffc840'), ('leaf', '#fff0b0')), dict(tilt=24)),
    ('whitehorn', spiralhorn, plain(('horn', '#f4ecdc'), ('horn', '#e4d4b4')), dict(tilt=34)),
    ('songpetal', petals, plain(('silk', '#f478ac'), ('silk', '#ffc4dc'), ('silk', '#cc4c88')), {}),
    ('goldhalo', halo, plain(('gold', '#f4c848'), ('glow', '#fff4b8')), {}),
    ('flameplume', fireplume, plain(('fire', '#e8402c')), dict(tilt=22)),
    ('whitecore', guardcore, plain(('stone', '#f0ece0'), ('glow', '#3cdc98')), {}),
    ('hydrahorn', crystalhorn, plain(('gem', '#a08ce0'), ('gem', '#b8e4f4'), ('scale', '#2c7c9c')), {}),
    ('seraphwing', leafwing, plain(('bone', '#fbf6e4')), {}),
): item(id, fn, sub, **{**dict(tilt=0), **o})
