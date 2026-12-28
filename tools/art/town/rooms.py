# 施設の内観。帳場、棚、暖炉などを組み立て、描画の素材（EXR）を書き出す
# 例: python rooms.py -- guild 出力先.exr 倍率(%) サンプル数
import sys, math, time
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
import bpy
import numpy as np
from kit import *
from parts import *
import parts

bpy.ops.wm.read_factory_settings(use_empty=True); standard()
CAM, D0, W0, HZ = (0, -16, 2.9), 16, 17, 200 / 400
def px(p): d = p[1] - CAM[1]; k = 320 * D0 / W0 / d; return 160 + p[0] * k, HZ * 400 + (CAM[2] - p[2]) * k
GL = ['#e2483c', '#38b6e8', '#63cf5a', '#b46ae6', '#ffc53a', '#ff7ab0']
def bottle(m, x, y, z, s=1., c=None):
    k = R.randint(3); m.push(x, y, z, sc=s); m.lathe([[(.10, 0), (.16, .11), (.14, .2), (.05, .28), (.05, .37)], [(.09, 0), (.09, .26), (.04, .33), (.04, .42)], [(.13, 0), (.13, .16), (.05, .22), (.06, .3)]][k], 'glass', C(c or GL[R.randint(6)], .1), 10); m.cyl((0, 0, (.37, .42, .3)[k]), (0, 0, (.42, .47, .35)[k]), .045, .045, 'wood', C(PALE), 6); m.pop()
def books(m, x0, x1, y, z, h=.42):
    x = x0
    while x < x1 - .08: w = R.uniform(.06, .12); q = h * R.uniform(.7, 1); m.box(x, x + w - .01, y - .28, y, z, z + q, 'cloth', C(['#8c3a34', '#355a8c', '#8a642c', '#3c7a4c', '#6a4a86', '#c0a070'][R.randint(6)], .1)); x += w
def scrolls(m, x0, x1, y, z):
    for x in np.arange(x0 + .1, x1, .17): m.cyl((x, y - .3, z + .08), (x, y, z + .08), .075, .075, 'cloth', C('#e8d8ac', .1), 8)
def shelf(m, x0, x1, y, zs, fill, d=.42, back='#4a3228', frame=OAK):
    """棚。zs は段の高さ、fill は段ごとに置く品を並べる関数"""
    m.box(x0, x1, y - .04, y, zs[0], zs[-1], 'wood', C(back)); [m.box(x - .07, x + .07, y - d, y, zs[0] - .05, zs[-1] + .1, 'wood', C(frame, .06)) for x in (x0, x1)]
    for i, z in enumerate(zs): m.box(x0 - .1, x1 + .1, y - d - .03, y, z - .07, z, 'wood', C(PALE if i else frame, .06)); (i < len(zs) - 1) and fill(m, x0 + .12, x1 - .12, y - .06, z, i)
def bottles(m, x0, x1, y, z, i=0):
    for x in np.arange(x0 + .12, x1, .33): bottle(m, x + R.uniform(-.03, .03), y - .18, z, R.uniform(.95, 1.3))
def mixed(m, x0, x1, y, z, i=0):
    x = x0
    while x < x1 - .5:
        w = R.uniform(.5, .9); k = R.randint(4); e = min(x + w, x1)
        if k == 0: books(m, x, e, y, z)
        elif k == 1: scrolls(m, x, e, y, z); scrolls(m, x + .08, e - .1, y, z + .14)
        elif k == 2: bottles(m, x, e, y, z)
        else: m.box(x + .05, e - .05, y - .32, y, z, z + .26, 'wood', C(PALE, .15))
        x = e + .05
def counter(m, x0, x1, y, h=.78, col='#8a5a38', top=PALE, panel='#6e442c', trim='#e0b050'):
    m.box(x0, x1, y, y + .9, 0, h, 'wood', C(col)); m.box(x0 - .1, x1 + .1, y - .12, y + 1, h, h + .09, 'wood', C(top)); m.box(x0 - .04, x1 + .04, y - .06, y, 0, .12, 'wood', C(DARK)); n = max(2, round((x1 - x0) / .85)); w = (x1 - x0) / n
    for i in range(n): a = x0 + w * i; m.box(a + .07, a + w - .07, y - .05, y, .17, h - .08, 'wood', C(panel, .08)); m.box(a + .15, a + w - .15, y - .08, y - .05, .25, h - .16, 'wood', C(col, .08)); m.push(a + w / 2, y - .09, h * .52); m.add([(0, 0, .11), (-.09, 0, 0), (0, 0, -.11), (.09, 0, 0)], [(0, 1, 2, 3)], 'gold', C(trim)); m.pop()
def floor(m, cols, x0=-10, x1=10, y0=-14.8, y1=5.2):
    for x in np.arange(x0, x1, .46):
        y = y0 - R.rand() * 2
        while y < y1: l = R.uniform(1.8, 3.2); m.box(x + .012, x + .448, y + .012, min(y + l, y1) - .012, -.2, R.uniform(-.012, .012), 'wood', C(cols[R.randint(len(cols))], .10), uv=None); y += l
    m.box(x0, x1, y0, y1, -.4, -.05, 'void', C('#140e12'))
def rug(m, x0, x1, y0, y1, c, trim='#f0cc70', runner=False):
    m.box(x0, x1, y0, y1, .0, .05, 'cloth', C(c)); [m.box(*q, .05, .058, 'cloth', C(trim)) for q in ((x0 + .12, x0 + .24, y0 + .12, y1 - .12), (x1 - .24, x1 - .12, y0 + .12, y1 - .12), (x0 + .12, x1 - .12, y0 + .12, y0 + .24), (x0 + .12, x1 - .12, y1 - .24, y1 - .12))]
    for i in range(int((y1 - y0) / .9)): y = y0 + .55 + i * .9; x = (x0 + x1) / 2; m.add([(x - .32, y, .06), (x, y - .3, .06), (x + .32, y, .06), (x, y + .3, .06)], [(0, 1, 2, 3)], 'cloth', C(trim))
def hang(m, x, y, z, top=16., s=1., glow='#ffc060'): m.cyl((x, y, z + .5), (x, y, top), .022, .022, 'iron', C('#2a2426'), 6); lantern(m, x, y, z, s, glow=glow)
def chandelier(m, x, y, z, r, n=8, top=16., tiers=1):
    m.cyl((x, y, z), (x, y, top), .04, .04, 'iron', C('#2a2426'), 6)
    for t in range(tiers):
        q, Z = r * (1 - .42 * t), z + t * .75; m.tube([(x + q * math.cos(a), y + q * math.sin(a), Z) for a in np.linspace(0, 2 * math.pi, 25)], .075, 'wood', C(OAK), 8, 2); m.beam((x - q, y, Z), (x + q, y, Z), .1, 'wood', C(OAK)); m.beam((x, y - q, Z), (x, y + q, Z), .1, 'wood', C(OAK))
        for i in range(n - 2 * t): a = 2 * math.pi * (i + .3) / (n - 2 * t); X, Y = x + q * math.cos(a), y + q * math.sin(a); m.cyl((X, Y, Z), (X, Y, Z + .24), .06, .06, 'cloth', C('#fff0d0'), 8); m.lathe([(.01, Z + .24), (.055, Z + .3), (.01, Z + .46)], 'lamp', C('#ffc050'), 8, c=(X, Y))
        for a in (.7, 2.3, 3.9, 5.5): m.cyl((x + q * math.cos(a), y + q * math.sin(a), Z), (x, y, z + tiers * .75 + .9), .018, .018, 'iron', C('#2a2426'), 5)
    LAMPS.append((np.array((x, y - .2, z - .3)), 1.9, '#ffbc60'))
def tallwin(m, x, y, z, w, h, frame, glow, bars=(2, 5), stone=None):
    window(m, x, y, z, w, h, frame, glow, arch=True, bars=bars, sill=False)
    if stone:
        P = [(x + w / 2 + .2, z)] + [(x + (w / 2 + .2) * math.cos(a), z + h - w / 2 + (w / 2 + .2) * math.sin(a)) for a in np.linspace(0, math.pi, 11)] + [(x - w / 2 - .2, z)]
        for a, b in zip(P[:-1], P[1:]): m.beam((a[0], y - .12, a[1]), (b[0], y - .12, b[1]), .3, 'block', C(stone, .07), .4, up=(0, 1, 0))
        m.box(x - w / 2 - .4, x + w / 2 + .4, y - .4, y, z - .25, z, 'block', C(stone))
def trusses(m, col=OAK, z=8.6, ys=(4.6, 1.2, -2.2, -5.6), rise=4.6, w=8.2):
    for y in ys:
        m.beam((-w, y, z), (w, y, z), .42, 'wood', C(col, .06), .46); m.beam((0, y, z), (0, y, z + rise), .32, 'wood', C(col, .06))
        for s in (-1, 1): m.beam((s * w, y, z), (0, y, z + rise), .36, 'wood', C(col, .06), .4); m.beam((s * w * .5, y, z), (0, y, z + rise * .45), .24, 'wood', C(col, .06)); m.beam((s * (w - .1), y, z - 2), (s * (w - 1.9), y, z - .1), .28, 'wood', C(col, .06))
    for s in (-1, 1):
        for k in range(1, 5): q = k / 5; m.beam((s * w * (1 - q), ys[-1] - 2, z + rise * q + .3), (s * w * (1 - q), 5, z + rise * q + .3), .22, 'wood', C(col, .06))
        m.add([(s * w, -9, z + .35), (s * w, 5.2, z + .35), (0, 5.2, z + rise + .5), (0, -9, z + rise + .5)], [(0, 1, 2, 3)[::s]], 'wood', C(DARK))
def shell(m, mat, col, side=None, post=OAK, h=13.5, x=7.9, base=None):
    m.box(-x - .4, x + .4, 5, 5.4, 0, h, mat, C(col)); [m.box(*((-x - .4, -x) if s < 0 else (x, x + .4)), -11, 5.2, 0, h, mat, C(side or col)) for s in (-1, 1)]
    if base: m.box(-x, x, 4.88, 5, 0, 1.25, 'wood', C(base)); m.box(-x, x, 4.82, 5, 1.25, 1.38, 'wood', C(post)); [m.box(*((-x, -x + .12) if s < 0 else (x - .12, x)), -11, 5, 0, 1.25, 'wood', C(base)) for s in (-1, 1)]; [m.box(X - .05, X + .05, 4.84, 4.9, 0, 1.25, 'wood', C(DARK)) for X in np.arange(-x, x, .62)]
    for X in (-x + .2, -2.75, 2.75, x - .2): m.box(X - .24, X + .24, 4.62, 5, 0, h, 'wood', C(post, .05)); m.box(X - .32, X + .32, 4.54, 5, 0, .4, 'block', C('#8a8a80'))
    for Y in (1.2, -2.2, -5.6): [m.box(s * x - .22, s * x + .22, Y - .24, Y + .24, 0, h, 'wood', C(post, .05)) for s in (-1, 1)]
def rail(m, x0, x1, y, z, col=OAK, step=.36): m.beam((x0, y, z + .95), (x1, y, z + .95), .13, 'wood', C(PALE)); [m.lathe([(.05, z), (.085, z + .3), (.045, z + .55), (.06, z + .92)], 'wood', C(col, .08), 8, c=(x, y)) for x in np.arange(x0 + .1, x1, step)]
def loft(m, x0, x1, z, d=1.5, col=PALE): # 中二階
    m.box(x0, x1, 5 - d, 5, z - .22, z, 'wood', C(col)); m.beam((x0, 5 - d, z - .2), (x1, 5 - d, z - .2), .3, 'wood', C(OAK), .34); rail(m, x0, x1, 5 - d, z); [m.beam((x, 4.95, z - 1.1), (x, 5 - d + .15, z - .3), .18, 'wood', C(OAK)) for x in np.arange(x0 + .3, x1, 1.7)]
def table(m, x, y, r=.7, h=.72, food=True):
    m.lathe([(.32, 0), (.1, .15), (.09, h - .06)], 'wood', C(OAK), 10, c=(x, y)); m.cyl((x, y, h - .06), (x, y, h + .04), r, r, 'wood', C(PALE), 22)
    for q in (.6, 2.6, 4.6): X, Y = x + (r + .42) * math.cos(q), y + (r + .3) * math.sin(q); m.cyl((X, Y, 0), (X, Y, .42), .19, .22, 'wood', C(OAK, .1), 10)
    if food:
        mug(m, x - .3, y - .15, h + .04); mug(m, x + .28, y + .1, h + .04); m.cyl((x, y - .25, h + .04), (x, y - .25, h + .07), .2, .22, 'cloth', C('#f0e8d8'), 12); m.ball(x, y - .25, h + .13, .13, 'block', C('#c87a3a'), 8, .7)
def mug(m, x, y, z): m.cyl((x, y, z), (x, y, z + .2), .085, .085, 'glass', C('#f0a83a'), 10); m.ball(x, y, z + .21, .09, 'foam', C('#fff6e0'), 8, .7); m.tube([(x + .08, y, z + .16), (x + .15, y, z + .12), (x + .08, y, z + .04)], .02, 'wood', C(PALE), 5, 3)
def rack(m, x, y, z, w, arms, rz=0): # 武器の棚
    m.push(x, y, z, rz=rz); [m.beam((-w / 2, 0, q), (w / 2, 0, q), .11, 'wood', C(OAK)) for q in (.35, 1.25)]; [m.beam((s * w / 2, 0, 0), (s * w / 2, 0, 1.6), .12, 'wood', C(OAK)) for s in (-1, 1)]
    for i, k in enumerate(arms):
        X = -w / 2 + (i + .5) * w / len(arms)
        if k == 's': m.beam((X, -.12, .25), (X, -.12, 1.35), .11, 'iron', C('#dfe8ee', .04), .03, up=(0, 1, 0)); m.beam((X - .17, -.13, 1.35), (X + .17, -.13, 1.35), .06, 'gold', C('#e8bc58')); m.beam((X, -.13, 1.35), (X, -.13, 1.65), .06, 'wood', C(DARK), up=(0, 1, 0)); m.ball(X, -.13, 1.68, .05, 'gold', C('#e8bc58'), 6)
        elif k == 'p': m.beam((X, -.12, .05), (X, -.12, 2.1), .06, 'wood', C(PALE), up=(0, 1, 0)); m.push(X, -.12, 2.1); m.add([(0, 0, .4), (-.1, 0, .05), (0, 0, -.06), (.1, 0, .05)], [(0, 1, 2, 3)], 'iron', C('#e6eef2')); m.pop()
        elif k == 'a': m.beam((X, -.12, .1), (X, -.12, 1.6), .07, 'wood', C(PALE), up=(0, 1, 0)); m.push(X, -.15, 1.35); m.add([(-.03, 0, .2), (-.32, 0, .32), (-.38, 0, 0), (-.32, 0, -.3), (-.03, 0, -.16)], [(0, 1, 2, 3, 4)], 'iron', C('#cfdae0')); m.add([(.03, 0, .2), (.32, 0, .32), (.38, 0, 0), (.32, 0, -.3), (.03, 0, -.16)], [(4, 3, 2, 1, 0)], 'iron', C('#cfdae0')); m.pop()
        elif k == 't': m.beam((X, -.12, .1), (X, -.12, 1.7), .07, 'wood', C('#7a5030'), up=(0, 1, 0)); m.push(X, -.14, 1.88); m.lathe([(.01, -.2), (.13, 0), (.01, .24)], 'rune', C(GL[i % 5]), 6, smooth=False); m.pop()
    m.pop()
def shield(m, x, y, z, s, c, c2='#f0cc70'):
    V = [(0, 0, -1.0), (.62, 0, -.35), (.72, 0, .62), (0, 0, .82), (-.72, 0, .62), (-.62, 0, -.35)]; m.push(x, y, z, sc=s); m.add([(a * 1.14, .03, q * 1.12) for a, b, q in V], [(5, 4, 3, 2, 1, 0)[::-1]], 'gold', C(c2)); m.add([(a, 0, q) for a, b, q in V], [(0, 1, 2, 3, 4, 5)], 'cloth', C(c)); m.add([(0, -.03, .5), (-.3, -.03, 0), (0, -.03, -.5), (.3, -.03, 0)], [(0, 1, 2, 3)], 'gold', C(c2)); m.pop()

def guild(m):
    """石造りの大広間。世界樹の飾り窓と地図、武具の棚"""
    floor(m, ['#6e4a36', '#7c553c', '#8a6044']); shell(m, 'stone', '#98a0a0', post='#5e4032', base='#6a4634'); trusses(m)
    rug(m, -1.6, 2.2, -12.5, 1.3, '#28508c')
    # 飾り窓
    tallwin(m, 0, 4.98, 3.2, 4.0, 6.9, '#3a3f4a', '#6ab4e0', (3, 6), '#c8cabc'); Y = 4.86
    G = lambda pts, c, w=.16: [m.beam((a[0], Y, a[1]), (b[0], Y, b[1]), w, 'window', C(c), .03, up=(0, 1, 0)) for a, b in zip(pts[:-1], pts[1:])]
    G([(0, 3.4), (0, 6.4)], '#e8a850', .42); [G([(0, 5.3 + k * .4), (s * (.7 + k * .25), 6.1 + k * .5)], '#e8a850', .16) for s in (-1, 1) for k in (0, 1)]; [G([(0, 3.8), (s * .9, 3.35)], '#e8a850', .2) for s in (-1, 1)]
    for _ in range(90): a, r = R.rand() * 6.28, math.sqrt(R.rand()); X, Z = 1.55 * r * math.cos(a), 7.5 + 1.75 * r * math.sin(a); s = R.uniform(.16, .3); m.push(X, Y - .02 - R.rand() * .02, Z); m.add([(0, 0, s), (-s, 0, 0), (0, 0, -s), (s, 0, 0)], [(0, 1, 2, 3)], 'window', C(['#58c070', '#8ee07a', '#d8f090', '#3a9a68'][R.randint(4)], .08)); m.pop()
    for x in (-3.5, 3.5): banner(m, x * 1.06, 4.7, 7.6, 1.15, 3.5, '#2c5aa6' if x < 0 else '#a8323a')
    counter(m, -7.2, -2.6, 0); shelf(m, -7.4, -3.2, 5, [1.5, 2.15, 2.8, 3.45], mixed); shield(m, -5.3, 4.8, 4.6, .62, '#a8323a'); [m.beam((-5.3 - s * .8, 4.74, 4), (-5.3 + s * .8, 4.74, 5.3), .1, 'iron', C('#e6eef0'), .04, up=(0, 1, 0)) for s in (-1, 1)]
    books(m, -6.9, -6.2, .7, .87, .34); m.box(-3.9, -3.1, .15, .65, .87, .89, 'cloth', C('#f4e8c4')); m.beam((-3.2, .5, .9), (-3.0, .7, 1.25), .03, 'petal', C('#f8f8ff')); lantern(m, -2.95, .5, .87, .75)
    # 地図の掲示と武具
    m.box(3.3, 7.2, 4.86, 4.98, 2.0, 4.6, 'wood', C(OAK)); m.box(3.42, 7.08, 4.82, 4.87, 2.12, 4.48, 'cloth', C('#e6d2a0')); [m.ball(*(lambda a, r: (5.2 + 1.4 * r * math.cos(a), 4.82, 3.3 + .85 * r * math.sin(a)))(R.rand() * 6.28, R.rand() ** .5), R.uniform(.1, .24), 'cloth', C(['#7aa860', '#8fb870', '#5f9058'][R.randint(3)], .08), 8, .8) for _ in range(46)]
    Q = [(3.8, 2.5), (4.3, 3.0), (4.7, 2.8), (5.2, 3.4), (5.9, 3.2), (6.4, 3.9)]; [m.beam((a[0], 4.58, a[1]), (b[0], 4.58, b[1]), .07, 'cloth', C('#c03a30'), .03, up=(0, 1, 0)) for a, b in zip(Q[:-1], Q[1:])]; [m.ball(a, 4.56, b, .1, 'gold', C('#f4d06a'), 8) for a, b in Q]
    rack(m, 5.3, 4.5, 0, 3.4, 'spsapst'); m.push(7.1, 1.7); m.lathe([(.3, 0), (.08, .1), (.07, .7), (.3, .8), (.42, 1.3), (.36, 1.6), (.12, 1.7)], 'iron', C('#c0ccd8'), 14); m.ball(0, 0, 1.92, .22, 'iron', C('#c0ccd8'), 12); m.beam((0, -.1, 2.1), (0, .25, 2.4), .1, 'cloth', C('#c8323a')); m.pop()
    for x, z in ((-7.6, 5.2), (7.6, 5.2)): lantern(m, x, 3.4, z, 1.3)
    chandelier(m, 0, .8, 6.3, 1.5, 10, 10, 2); [lantern(m, s * 2.75, 4.35, 2.7, 1.0) for s in (-1, 1)]
    crate(m, 6.6, -.6, .7, rz=10); barrel(m, 7.2, -1.7, .4, .95); pot(m, 3.1, 4.1, .3, '#5a7a9c', plant='#fff6fb')
def shop(m):
    """天井まで続く薬瓶の棚と、武具の陳列"""
    floor(m, ['#7a5238', '#8a6042', '#986c4c']); shell(m, 'plaster', '#d8b888', post=OAK, base='#7a4c34'); trusses(m, '#74503a')
    rug(m, -1.4, 2.3, -12.5, 1.2, '#a83c34'); counter(m, -7.2, -2.6, 0, col='#94603c', panel='#3f7a62')
    shelf(m, -7.5, -3.1, 5, [1.45, 2.2, 2.95, 3.7, 4.45, 5.2, 5.95, 6.7], lambda m, a, b, y, z, i: bottles(m, a, b, y, z) if i % 3 != 2 else mixed(m, a, b, y, z)); m.beam((-3.6, 3.7, 0), (-3.9, 4.55, 6.6), .09, 'wood', C(PALE)); m.beam((-3.0, 3.7, 0), (-3.3, 4.55, 6.6), .09, 'wood', C(PALE)); [m.beam((-3.6 - .3 * q, 3.7 + .85 * q, 6.6 * q), (-3.0 - .3 * q, 3.7 + .85 * q, 6.6 * q), .07, 'wood', C(PALE)) for q in np.linspace(.06, .97, 15)]
    # 丸窓と吊り下げた薬草
    roundwin(m, 0, 4.98, 5.6, 1.7, OAK, '#ffb878'); [m.beam((1.7 * math.cos(a), 4.85, 5.6 + 1.7 * math.sin(a)), (.6 * math.cos(a), 4.85, 5.6 + .6 * math.sin(a)), .08, 'wood', C(OAK), .08, up=(0, 1, 0)) for a in np.linspace(.4, 5.9, 7)]; roundwin(m, 0, 4.92, 5.6, .6, OAK, '#ffe0a0', False)
    m.beam((-2.6, 3.4, 7.7), (2.6, 3.4, 7.7), .1, 'wood', C(DARK))
    for x in np.linspace(-2.3, 2.3, 8): c = [['#3f7d3c', '#6fae4c', '#a4cf62'], ['#7a4a9a', '#a874c8', '#d8b0f0'], ['#a8542c', '#e08a3c', '#ffd070']][R.randint(3)]; L = R.uniform(.5, 1.0); m.cyl((x, 3.4, 7.7), (x, 3.4, 7.4), .02, .02, 'cloth', C('#d8c090'), 5); m.leaves((x, 3.4, 7.4 - L / 2), (.17, .17, L / 2), 90, .13, c)
    # 秤、瓶、かご
    m.push(-3.5, .45, .87); m.lathe([(.2, 0), (.05, .06), (.04, .55)], 'gold', C('#e8bc58'), 10); m.beam((-.4, 0, .52), (.4, 0, .52), .04, 'gold', C('#e8bc58')); [(m.cyl((s * .4, 0, .52), (s * .4, 0, .24), .01, .01, 'iron', C('#c0a050'), 5), m.lathe([(.02, .2), (.17, .25)], 'gold', C('#e8bc58'), 12, c=(s * .4, 0))) for s in (-1, 1)]; m.pop(); [bottle(m, x, .4, .87, 1.25, c) for x, c in ((-6.9, '#e2483c'), (-6.55, '#38b6e8'), (-6.2, '#63cf5a'))]; lantern(m, -2.85, .6, .87, .7)
    # 武具の陳列
    m.box(3.2, 7.4, 4.8, 4.98, 1.5, 6.4, 'wood', C('#6a4634')); [m.box(3.1, 7.5, 4.7, 5, z - .08, z + .08, 'wood', C(PALE)) for z in (1.5, 6.4)]
    for x, z, c in ((4.0, 5.4, '#355a9c'), (5.3, 5.5, '#a8323a'), (6.6, 5.4, '#3f7a62')): shield(m, x, 4.7, z, .55, c)
    for i, x in enumerate(np.linspace(3.7, 6.9, 5)): m.beam((x, 4.66, 2.3), (x, 4.66, 3.8), .13, 'iron', C('#e2eaf0' if i % 2 else '#d8c890'), .03, up=(0, 1, 0)); m.beam((x - .22, 4.62, 3.8), (x + .22, 4.62, 3.8), .08, 'gold', C('#e8bc58')); m.beam((x, 4.62, 3.8), (x, 4.62, 4.2), .07, 'wood', C(['#8c3a34', '#355a8c', '#5a3a6a'][i % 3]), up=(0, 1, 0))
    counter(m, 3.4, 7.4, 3.6, .7, col='#8a5a38', panel='#6e442c'); [(m.box(x - .3, x + .3, 3.75, 4.25, .79, .85, 'cloth', C('#6a2a4a')), m.lathe([(.01, -.16), (.15, 0), (.01, .2)], 'glass', C(c), 6, smooth=False, c=(x, 4))) if 0 else (m.box(x - .3, x + .3, 3.7, 4.3, .79, .9, 'cloth', C('#7a2a4a')), m.push(x, 4, 1.06), m.lathe([(.01, -.16), (.15, 0), (.01, .2)], 'rune', C(c), 6, smooth=False), m.pop()) for x, c in ((4.1, '#5ac8ff'), (5.4, '#ff6a5a'), (6.7, '#8affa0'))]
    hang(m, -4.6, 1.8, 5.4, 9, 1.2); hang(m, 4.6, 1.6, 5.6, 9, 1.2, '#ff9a5a'); hang(m, 1.7, 2.4, 5.0, 9, .9, '#6ae0d0'); hang(m, -1.7, 2.6, 5.6, 9, .9, '#ffd070')
    for x, y, c in ((6.7, -.4, '#e8542e'), (6.0, -1.0, '#8fc83c'), (7.1, -1.4, '#f0b23a')): crate(m, x, y, .62, rz=R.uniform(-12, 12)); [m.ball(x + R.uniform(-.2, .2), y + R.uniform(-.2, .2), .66 + R.rand() * .1, .12, 'block', C(c, .12), 8) for _ in range(14)]
    barrel(m, 3.2, 4.2, .33, .85); [m.beam((3.2 + R.uniform(-.15, .15), 4.2, .7), (3.2 + R.uniform(-.35, .35), 4.2, 1.7), .06, 'wood', C(PALE, .1)) for _ in range(5)]
def inn(m):
    """大樹の内側。螺旋階段と暖炉"""
    floor(m, ['#7a4e3a', '#8a5a42', '#96664a'])
    n, h = 260, 60; A0 = np.linspace(math.radians(-32), math.radians(212), n + 1); V, uv, F = [], [], []
    for j in range(h + 1):
        z = 19 * j / h
        for a in A0: q = 1 + .022 * math.cos(a * 31 + z * .35 + 1.5 * math.sin(z * .4)) + .014 * math.cos(a * 53 - z * .5) + .10 * math.exp(-z / .7); V.append((8.5 * q ** -1 * math.cos(a), -2.6 + 7.9 * q ** -1 * math.sin(a), z)); uv.append((a * 8, z))
    k = n + 1; m.add(V, [(j * k + i + 1, j * k + i, j * k + k + i, j * k + k + i + 1) for j in range(h) for i in range(n)], 'barkdry', [mix(rgb('#6e4630'), rgb('#c4925e'), float(np.clip(noise3(np.array((A0[i] * 14, z0 * .28, 0)), 3) * .8 + noise3(np.array((A0[i] * 40, z0 * .5, 0)), 4) * .5 - .15, 0, 1))) for z0 in np.arange(h) * 19 / h for i in range(n)], uv=uv, smooth=True)
    P = lambda a, r=1.: (8.45 * r * math.sin(math.radians(a)), -2.6 + 7.85 * r * math.cos(math.radians(a)))
    rug(m, -1.5, 2.2, -12.5, 1.3, '#5a3c80', '#ffd08a'); counter(m, -7.0, -2.6, 0, col='#8a5644', panel='#6a3c50')
    # 壁に沿う階段と、上階の客室
    for i in range(30):
        a = 62 - i * 3.6; x, y = P(a, .97); u, w = P(a, .80); z = 3.55 + i * .235; b = 62 - (i + 1) * 3.6; x2, y2 = P(b, .97); u2, w2 = P(b, .80); m.add([(u, w, z), (u2, w2, z), (x2, y2, z), (x, y, z), (u, w, z - .2), (u2, w2, z - .2), (x2, y2, z - .2), (x, y, z - .2)], [(0, 1, 2, 3)[::-1], (4, 5, 1, 0)[::-1], (4, 7, 6, 5)[::-1], (1, 5, 6, 2)[::-1], (0, 3, 7, 4)[::-1]], 'wood', C(PALE, .08)); m.beam((u, w, z), (u, w, z + .95), .07, 'wood', C(OAK, .08)); m.beam((u, w, z + .95), (u2, w2, z + 1.18), .11, 'wood', C('#c8925c'))
    for a, z, c in ((-25, 1.2, None),): pass
    for a, z in ((20, 6.6), (-6, 8.3)): x, y = P(a, .985); m.push(x, y, z, rz=-a); door(m, 0, 0, 1.25, 1.9, '#7a4258', 0); lantern(m, .95, -.25, 1.35, .7); m.pop()
    for a, z, r in ((-6, 4.7, .85), (-28, 5.6, .7), (-48, 6.6, .6), (40, 9.2, .6), (-20, 9.8, .6)): x, y = P(a, .975); m.push(x, y, 0, rz=-a); roundwin(m, 0, 0, z, r, OAK, '#c89ae8' if z > 5 else '#e0a8d8'); m.pop()
    # 鍵の棚
    m.push(-4.7, 3.9, rz=14); m.box(-1.7, 1.7, -.1, .05, 1.5, 3.5, 'wood', C('#5a3a30')); [m.box(-1.8, 1.8, -.3, .05, z, z + .1, 'wood', C(PALE)) for z in (1.45, 2.45, 3.5)]
    for i, x in enumerate(np.linspace(-1.4, 1.4, 7)): m.cyl((x, -.13, 3.25), (x, -.2, 3.25), .03, .03, 'gold', C('#e8bc58'), 6); m.beam((x, -.18, 3.2), (x, -.18, 2.8), .05, 'gold', C('#f0cc70'), up=(0, 1, 0)); m.ball(x, -.18, 2.76, .08, 'gold', C('#f0cc70'), 8); m.box(x - .08, x + .08, -.17, -.12, 2.55, 2.7, 'cloth', C(GL[i % 6]))
    bottles(m, -1.5, -.3, -.02, 1.55); books(m, -.2, 1.5, -.02, 1.55, .6); m.pop()
    m.push(-6.7, .5, .87); m.box(-.3, .3, -.2, .2, 0, .06, 'cloth', C('#8c3a4c')); m.box(-.27, .27, -.17, .17, .06, .1, 'cloth', C('#f4ead0')); m.pop(); m.push(-3.6, .45, .87); m.lathe([(.16, 0), (.16, .03), (.13, .11), (.05, .17), (.02, .2)], 'gold', C('#f4d06a'), 12); m.pop(); m.push(-3.0, .5, .87); m.lathe([(.1, 0), (.14, .15), (.08, .3), (.1, .34)], 'block', C('#7ab0c8'), 12); m.leaves((0, 0, .5), (.24, .24, .2), 60, .1, ['#3f7d3c', '#6fae4c', '#a4cf62']); [m.ball(*(R.randn(2) * .12), .5 + R.rand() * .2, .06, 'petal', C('#ff9ac0', .1), 6) for _ in range(9)]; m.pop()
    # 暖炉
    x, y = P(38, .93); m.push(x, y, 0, rz=-34); m.box(-1.75, 1.75, -.5, .8, 0, 2.6, 'stone', C('#a89a90')); m.box(-1.95, 1.95, -.75, .8, 2.6, 2.85, 'wood', C(PALE)); m.box(-1.1, 1.1, -.4, .8, 2.85, 7.5, 'stone', C('#a89a90'), taper=.25)
    A = [(.95 * math.cos(a), -.52, 1.05 + .95 * math.sin(a)) for a in np.linspace(0, math.pi, 13)]; m.add([(.95, -.52, .12)] + A + [(-.95, -.52, .12)], [tuple(range(15))[::-1]], 'void', C('#2a100c'))
    for a, r, h, c in ((0, .5, 1.15, '#e8481c'), (-.35, .3, .8, '#f06c24'), (.38, .3, .85, '#f06c24'), (0, .33, .8, '#ffa030'), (-.2, .2, .5, '#ffd860'), (.18, .18, .45, '#ffe88a')): m.push(a, -.62 - .02 * (c > '#ff'), .3); m.add([(-r, 0, 0), (r, 0, 0), (r * .8, 0, h * .4), (r * .15, 0, h), (-r * .3, 0, h * .55), (-r * .85, 0, h * .45)], [(0, 1, 2, 3, 4, 5)], 'window', C(c)); m.pop()
    m.cyl((-.7, -.7, .2), (.7, -.7, .25), .13, .12, 'wood', C(DARK), 8); m.cyl((-.6, -.72, .36), (.62, -.68, .3), .11, .11, 'wood', C(OAK), 8); [m.box(-1.3 + .0, 1.3, -1.0, -.85, z, z + .05, 'iron', C('#3a3436')) for z in (.35,)]; LAMPS.append((np.array(m.T[-1] @ Vector((0, -1.3, .8)))[:3], 3.0, '#ff8a3c'))
    [m.lathe([(.1, 2.85), (.15, 3.0), (.07, 3.2), (.1, 3.25)], 'block', C(c), 10, c=(a, -.45)) for a, c in ((-1.3, '#5a8cb0'), (1.35, '#b05a7a'))]; m.push(0, -.35, 3.75); m.lathe([(.55, 0), (.6, .05)], 'gold', C('#e8bc58'), 20) if 0 else m.leaves((0, -.25, 0), (.75, .16, .5), 260, .16, ['#2c5a34', '#4a8a42', '#7ab552']); [m.ball(.62 * math.cos(q), -.42, .4 * math.sin(q), .08, 'petal', C('#ff8a9a', .1), 6) for q in np.linspace(0, 6, 10)]; m.pop(); m.pop()
    # 長椅子
    m.push(6.2, -.9, 0, rz=-62); m.box(-1.0, 1.0, -.4, .4, .12, .48, 'cloth', C('#8a4a78')); m.box(-1.0, 1.0, .25, .5, .4, 1.15, 'cloth', C('#7a3e6a')); [m.box(s * 1.05 - .14, s * 1.05 + .14, -.45, .5, .1, .72, 'cloth', C('#7a3e6a')) for s in (-1, 1)]; m.box(-.5, 0, -.1, .22, .48, .85, 'cloth', C('#ffd08a')); m.pop()
    hang(m, 0, 1.5, 5.6, 15, 1.4, '#ffc070'); hang(m, -2.2, 2.2, 6.6, 15, 1.1, '#ffb0e0'); hang(m, 2.4, 1.8, 6.9, 15, 1.1, '#c8a0ff'); hang(m, -5.2, 1.4, 5.0, 15, 1.1); hang(m, 4.4, .6, 7.6, 15, 1.1, '#ffd890')
    pot(m, -2.1, 3.9, .34, '#8a7ab0', plant='#e6a0ff'); pot(m, 2.1, 4.0, .34, '#8a7ab0', plant='#ffd0e0')
def tavern(m):
    """樽の壁と、依頼の掲示板"""
    floor(m, ['#6e4430', '#7e5038', '#8c5c40']); shell(m, 'wood', '#8a5838', post='#5a3a2c', base='#5e3c2c'); trusses(m, '#6a4634')
    rug(m, -1.4, 2.2, -12.5, 1.2, '#8a5a24', '#ffe09a'); counter(m, -7.2, -2.6, 0, col='#8a5430', panel='#70401f')
    def cask(x, y, z, r, L=1.6):
        m.push(x, y, z); k = 16; [m.cyl((0, L * q0, 0), (0, L * q1, 0), r * a, r * b, 'wood', C('#a8683a', .08), k * 2, cap=False) for q0, q1, a, b in ((0, .5, .9, 1), (.5, 1, 1, .9))]
        for i in range(9): x0, x1 = -.84 * r + 1.68 * r * i / 9, -.84 * r + 1.68 * r * (i + 1) / 9; w = lambda q: math.sqrt(max(.001, (.84 * r) ** 2 - q * q)); m.add([(x0 + .01, .08, -w(x0)), (x1 - .01, .08, -w(x1)), (x1 - .01, .08, w(x1)), (x0 + .01, .08, w(x0))], [(0, 1, 2, 3)], 'wood', C('#c08048', .12))
        [m.cyl((0, L * q - .05, 0), (0, L * q + .05, 0), r * (.9 + .2 * q) + .02, r * (.9 + .2 * q) + .02, 'gold', C('#b8683a'), 28, cap=False) for q in (.05, .28)]; m.cyl((0, .05, -r * .42), (0, -.18, -r * .42), .05, .05, 'gold', C('#f0cc70'), 8); m.beam((0, -.14, -r * .42), (0, -.14, -r * .24), .05, 'gold', C('#f0cc70'), up=(0, 1, 0)); m.pop()
    for i in range(4): cask(-6.85 + i * 1.15, 3.6, 1.85, .55)
    for i in range(3): cask(-6.28 + i * 1.15, 3.6, 2.85, .55)
    m.box(-7.6, -2.9, 3.6, 5, 1.1, 1.28, 'wood', C(OAK)); shelf(m, -7.5, -3.1, 5, [4.1, 4.85, 5.6, 6.35], bottles)
    # 掲示板
    m.box(3.15, 7.45, 4.8, 4.98, 1.9, 5.0, 'wood', C('#7a5030')); [m.beam(a, b, .22, 'wood', C(PALE), .2, up=(0, 1, 0)) for a, b in (((3.15, 4.75, 1.9), (7.45, 4.75, 1.9)), ((3.15, 4.75, 5.0), (7.45, 4.75, 5.0)), ((3.15, 4.75, 1.8), (3.15, 4.75, 5.1)), ((7.45, 4.75, 1.8), (7.45, 4.75, 5.1)))]
    m.add([(2.95, 4.5, 5.2), (7.65, 4.5, 5.2), (7.65, 4.95, 5.7), (2.95, 4.95, 5.7)], [(0, 1, 2, 3)], 'tile', C('#c8842c'))
    for x, z, w, h in ((3.6, 3.9, .75, .8), (4.55, 3.75, .6, .95), (5.35, 4.0, .85, .65), (6.4, 3.8, .7, .9), (3.55, 2.75, .65, .85), (4.4, 2.45, .85, .95), (5.45, 2.7, .65, .95), (6.35, 2.3, .8, 1.1)):
        t = R.uniform(-.04, .04); m.add([(x, 4.74, z), (x + w, 4.74, z + t), (x + w - t, 4.72, z + h), (x - t, 4.72, z + h - t)], [(0, 1, 2, 3)], 'cloth', C('#f4e6bc', .06)); [m.box(x + .1, x + w - R.uniform(.1, .3), 4.70, 4.72, z + h - .2 - k * .14, z + h - .16 - k * .14, 'cloth', C('#9a8058')) for k in range(int(h / .16) - 1)]; m.ball(x + w / 2, 4.68, z + h - .06, .055, 'petal', C(GL[R.randint(5)]), 8)
    # 大きな窓と飾り
    tallwin(m, 0, 4.98, 3.4, 3.4, 4.6, OAK, '#ff9a6a', (3, 4)); m.tube([(x, 4.3, 7.9 - .5 * math.cos(x * 1.6) ** 2) for x in np.linspace(-7.4, 7.4, 26)], .03, 'iron', C('#3a3030'), 5, 1)
    for i, x in enumerate(np.linspace(-7, 7, 22)): m.ball(x, 4.25, 7.76 - .5 * math.cos(x * 1.6) ** 2, .13, 'lamp', C(['#ffc04a', '#ff8a4a', '#ffe07a'][i % 3]), 8)
    [mug(m, x, .45, .87) for x in (-6.9, -6.55, -3.5)]; m.push(-3.0, .5, .87); m.cyl((0, 0, 0), (0, 0, .05), .3, .32, 'wood', C(PALE), 14); m.ball(0, 0, .16, .2, 'block', C('#b8642c'), 10, .7); m.pop(); [m.cyl((x, -.75, 0), (x, -.75, .5), .17, .2, 'wood', C(OAK, .1), 10) for x in (-6.4, -5.2, -4.0)]
    table(m, 5.9, 1.6, .85); table(m, 6.4, -1.7, .8); chandelier(m, 0, 1, 6.1, 1.45, 8, 9.5); hang(m, -4.9, 1.8, 4.6, 9, 1.0); hang(m, 5, 2, 6.0, 9, 1.1, '#ff9a4a'); [lantern(m, s * 2.75, 4.35, 2.9, 1.0) for s in (-1, 1)]
    for x, z in ((3.4, .33),): barrel(m, x, 4.1, .36, .9)
FILL = dict(guild=('#8494d8', '#c0a8c0', .9, '#a8c8ff'), shop=('#a08cc0', '#d8b090', .9, '#ffc890'), inn=('#8878c0', '#c89ab0', .9, '#d8a8ff'), tavern=('#9078a8', '#d8a078', .85, '#ffa070'))
if __name__ == '__main__':
    k, out, pct, spp = A[0], A[1], int(A[2]), int(A[3]); t = time.time(); m = Mesh(k, 1); globals()[k](m); m.build(); print('build', time.time() - t); a, b, s, w = FILL[k]
    for p, q, c in LAMPS: light('POINT', tuple(p), 85 * q * q, c, .2)
    setup(1280, 1600, spp, CAM, (D0, W0), HZ, pct); world(a, b, s); light('AREA', (0, 4.2, 6.5), 700, w, 3.2, (0, -.8, -.55)); light('AREA', (-4, -12, 8), 1000, '#ffd0a0', 5, (.2, .8, -.30))
    import json; json.dump([[*map(float, px(p)), float(q), c] for p, q, c in LAMPS], open(out + '.json', 'w')); t = time.time(); render(out); print('render', time.time() - t)
